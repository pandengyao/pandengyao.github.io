// Reads the ai-garden repo and writes the notes the site renders.
//
// ai-garden stays the single source of truth. This script never writes to it.
// It turns each `notes/<topic>/X.md` (zh) and `X_en.md` (en) into
// `src/content/notes/<topic>/<slug>.<lang>.md` with frontmatter, and copies
// each topic's `img/` folder next to them so Astro can optimise the images.
//
//   AI_GARDEN_DIR   path to an ai-garden checkout (default: .ai-garden,
//                   cloned automatically when missing)

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import * as yaml from 'js-yaml';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.resolve(ROOT, process.env.AI_GARDEN_DIR || '.ai-garden');
const OUT = path.join(ROOT, 'src/content/notes');
const INDEX_OUT = path.join(ROOT, 'src/data/notes-index.json');
const REPO_URL = 'https://github.com/pandengyao/ai-garden';

// ---------------------------------------------------------------- checkout

if (!fs.existsSync(path.join(SRC, 'notes'))) {
  console.log(`[notes] cloning ${REPO_URL} into ${path.relative(ROOT, SRC)}`);
  execFileSync('git', ['clone', '--quiet', `${REPO_URL}.git`, SRC], { stdio: 'inherit' });
}

const git = (...args) => {
  try {
    return execFileSync('git', ['-C', SRC, ...args], { encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
};
const head = git('rev-parse', 'HEAD');

// ---------------------------------------------------------------- helpers

const read = (p) => fs.readFileSync(p, 'utf8');
const DATE = /\d{4}-\d{2}-\d{2}/;
const slugOf = (file) => file.replace(/_en$/, '').toLowerCase();

/** Collects `- [Title](./File.md) · date` entries (+ indented summary) from a topic index. */
function parseTopicIndex(file) {
  if (!fs.existsSync(file)) return { title: '', entries: [] };
  const lines = read(file).split('\n');
  const title = (lines.find((l) => l.startsWith('# ')) || '').slice(2).trim();
  const entries = [];
  let section = '';
  let sectionIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith('## ')) {
      section = line.slice(3).trim();
      sectionIndex++;
      continue;
    }
    const m = line.match(/^- \[(.+)\]\(\.\/([^)\s]+?)\.md\)\s*·\s*(\d{4}-\d{2}-\d{2})/);
    if (!m) continue;
    const summary = [];
    while (lines[i + 1] && /^\s{2,}- /.test(lines[i + 1])) {
      summary.push(lines[++i].replace(/^\s+- /, '').trim());
    }
    entries.push({
      title: m[1],
      file: m[2],
      date: m[3],
      // shown as plain text inside a link, so drop markdown links and emphasis
      summary: summary
        .join(' ')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1'),
      section,
      sectionIndex: Math.max(sectionIndex, 0),
      order: entries.length,
    });
  }
  return { title, entries };
}

/** Topic table on the ai-garden home page: | [Name](./notes/<topic>/README*.md) | description | */
function parseHomeTopics(file) {
  const topics = new Map();
  for (const line of read(file).split('\n')) {
    const m = line.match(/^\| \[(.+?)\]\(\.\/notes\/([a-z_]+)\/README(?:_zh)?\.md\) \| (.+?) \|$/);
    if (m) topics.set(m[2], { name: m[1], desc: m[3].trim() });
  }
  return topics;
}

/** GitHub math (`$`x`$`, ```math) -> remark-math (`$$x$$`, $$ block). Leaves code fences alone. */
function convertMath(lines) {
  const out = [];
  let fence = null; // { marker, math, indent }
  for (const line of lines) {
    const open = line.match(/^(\s*)(`{3,}|~{3,})\s*([\w-]*)/);
    if (!fence && open) {
      const [, indent, marker, lang] = open;
      if (lang === 'math') {
        fence = { marker, math: true, indent };
        out.push(`${indent}$$`);
      } else {
        fence = { marker, math: false, indent };
        out.push(line);
      }
      continue;
    }
    if (fence) {
      const close = line.match(/^(\s*)(`{3,}|~{3,})\s*$/);
      if (close && close[2][0] === fence.marker[0] && close[2].length >= fence.marker.length) {
        out.push(fence.math ? `${fence.indent}$$` : line);
        fence = null;
      } else {
        out.push(line);
      }
      continue;
    }
    out.push(line.replace(/\$`([^`]+?)`\$/g, (_, tex) => `$$${tex}$$`));
  }
  return out;
}

/** Maps a link target found in `notes/<topic>/<file>.md` to its URL on the site. */
function rewriteTarget(target, fromDir) {
  if (/^(?:[a-z]+:|#|\/)/i.test(target)) return target;
  const [rawPath, anchor = ''] = target.split('#');
  if (!rawPath || rawPath.startsWith('img/') || rawPath.startsWith('./img/')) return target;
  const resolved = path.posix.normalize(path.posix.join(fromDir, decodeURI(rawPath)));
  const hash = anchor ? `#${anchor}` : '';
  let m;
  // English is served at the root, Chinese under /zh/ (see localePath in src/i18n.ts).
  if (resolved === 'README.md') return `/notes/${hash}`;
  if (resolved === 'README_zh.md') return `/zh/notes/${hash}`;
  if ((m = resolved.match(/^notes\/([a-z_]+)\/README(_zh)?\.md$/))) {
    return `${m[2] ? '/zh' : ''}/notes/${m[1]}/${hash}`;
  }
  if ((m = resolved.match(/^notes\/([a-z_]+)\/([^/]+)\.md$/))) {
    const en = m[2].endsWith('_en');
    return `${en ? '' : '/zh'}/notes/${m[1]}/${slugOf(m[2])}/${hash}`;
  }
  if (resolved.startsWith('notes/') && resolved.includes('/img/')) return target;
  return `${REPO_URL}/blob/main/${resolved}${hash}`;
}

function rewriteLinks(text, fromDir) {
  return text
    .replace(/(!?)\[([^\]]*)\]\(([^)\s]+)(\s+"[^"]*")?\)/g, (m, bang, label, target, title = '') =>
      bang ? m : `[${label}](${rewriteTarget(target, fromDir)}${title})`,
    )
    // Reference definitions `[name]: target`. Footnote definitions `[^n]: text` are prose, not targets.
    .replace(/^(\s*\[(?!\^)[^\]]+\]:\s*)([^\s[]\S*)/gm, (_, pre, target) => pre + rewriteTarget(target, fromDir));
}

const META_KEYS = {
  date: ['发布日期', 'Published', '调研日期', 'Research date', '整理日期', 'Compiled'],
  source: ['原文链接', 'Source', '官方发布', 'Official announcement', '论文', 'Paper', '原文', 'Original sources'],
};

/** The metadata list right under the switcher line: `- **Key**: value`. */
function parseMeta(lines) {
  let i = 0;
  while (i < lines.length && !lines[i].trim()) i++;
  const items = [];
  while (i < lines.length && (lines[i].startsWith('- ') || /^\s{2,}\S/.test(lines[i]))) {
    if (lines[i].startsWith('- ')) {
      // `**Key**: value`, `**Key：** value` and `**Key: value**` all occur
      const raw = lines[i].slice(2).replace(/\*\*/g, '');
      const m = raw.match(/^([^：:\[\]()]{1,30}?)\s*[：:]\s*(.*)$/);
      items.push(m ? { key: m[1].trim(), value: m[2].trim() } : { key: '', value: raw.trim() });
    }
    i++;
  }
  const find = (keys) => items.find((it) => keys.includes(it.key));
  const dateItem = find(META_KEYS.date) || items.find((it) => DATE.test(it.value));
  const sourceItem = find(META_KEYS.source);
  return {
    items,
    date: dateItem?.value.match(DATE)?.[0],
    source: sourceItem?.value.match(/\]\((https?:[^)\s]+)\)/)?.[1] || sourceItem?.value.match(/https?:\/\/\S+/)?.[0],
  };
}

function readingMinutes(text, lang) {
  const plain = text.replace(/```[\s\S]*?```/g, '').replace(/\$\$[\s\S]*?\$\$/g, '');
  if (lang === 'zh') {
    const cjk = (plain.match(/[一-鿿]/g) || []).length;
    const words = (plain.replace(/[一-鿿]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
    return Math.max(1, Math.round(cjk / 400 + words / 220));
  }
  return Math.max(1, Math.round((plain.match(/\S+/g) || []).length / 220));
}

// ---------------------------------------------------------------- build

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const homeZh = parseHomeTopics(path.join(SRC, 'README_zh.md'));
const homeEn = parseHomeTopics(path.join(SRC, 'README.md'));
const topicDirs = fs
  .readdirSync(path.join(SRC, 'notes'), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort((a, b) => [...homeEn.keys()].indexOf(a) - [...homeEn.keys()].indexOf(b));

const index = { source: REPO_URL, commit: head, topics: [] };
let noteCount = 0;

for (const topic of topicDirs) {
  const dir = path.join(SRC, 'notes', topic);
  const zhIndex = parseTopicIndex(path.join(dir, 'README_zh.md'));
  const enIndex = parseTopicIndex(path.join(dir, 'README.md'));
  const listed = new Map(zhIndex.entries.map((e) => [e.file, e]));
  const listedEn = new Map(enIndex.entries.map((e) => [e.file, e]));

  const outDir = path.join(OUT, topic);
  fs.mkdirSync(outDir, { recursive: true });
  if (fs.existsSync(path.join(dir, 'img'))) {
    fs.cpSync(path.join(dir, 'img'), path.join(outDir, 'img'), { recursive: true });
  }

  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md') && !f.startsWith('README'))
    .map((f) => f.slice(0, -3));
  const zhFiles = files.filter((f) => !f.endsWith('_en'));
  const sections = new Map();

  for (const file of zhFiles) {
    const slug = slugOf(file);
    const entry = listed.get(file);
    // Chapter files (e.g. `X-Ch04`) are not in the index; they hang off their main note.
    const parent = entry ? undefined : zhFiles.find((f) => f !== file && listed.has(f) && file.startsWith(`${f}-`));

    for (const lang of ['zh', 'en']) {
      const name = lang === 'zh' ? file : `${file}_en`;
      const srcPath = path.join(dir, `${name}.md`);
      if (!fs.existsSync(srcPath)) {
        console.warn(`[notes] missing twin: notes/${topic}/${name}.md`);
        continue;
      }
      const lines = read(srcPath).split('\n');
      const h1 = lines.findIndex((l) => l.startsWith('# '));
      const title = lines[h1].slice(2).trim();
      let body = lines.slice(h1 + 1);
      const sw = body.findIndex((l) => /^(中文 \| \[English\]|\[中文\]\(.+\) \| English)/.test(l.trim()));
      if (sw !== -1 && sw < 4) body.splice(sw, 1);
      const meta = parseMeta(body);
      body = convertMath(body);
      const text = rewriteLinks(body.join('\n').replace(/^\n+/, ''), `notes/${topic}`);

      const idx = lang === 'zh' ? entry : listedEn.get(`${file}_en`);
      const repoPath = `notes/${topic}/${name}.md`;
      const history = git('log', '--follow', '--format=%cs', '--', repoPath).split('\n').filter(Boolean);

      const fm = {
        title,
        lang,
        topic,
        slug,
        listTitle: idx?.title,
        summary: idx?.summary || undefined,
        section: idx?.section || undefined,
        sectionIndex: idx ? idx.sectionIndex : undefined,
        order: idx ? idx.order : undefined,
        listed: Boolean(entry),
        parent: parent ? slugOf(parent) : undefined,
        date: idx?.date || meta.date,
        added: history.at(-1),
        updated: history[0],
        source: meta.source,
        repoPath,
        readingMinutes: readingMinutes(text, lang),
      };
      for (const k of Object.keys(fm)) if (fm[k] === undefined) delete fm[k];

      fs.writeFileSync(path.join(outDir, `${slug}.${lang}.md`), `---\n${yaml.dump(fm, { lineWidth: -1 })}---\n\n${text}`);
      noteCount++;
    }

    if (entry) {
      const key = entry.sectionIndex;
      if (!sections.has(key)) {
        const en = enIndex.entries.find((e) => e.sectionIndex === key);
        sections.set(key, { zh: entry.section, en: en?.section || entry.section });
      }
    }
  }

  index.topics.push({
    slug: topic,
    name: { zh: homeZh.get(topic)?.name || zhIndex.title, en: homeEn.get(topic)?.name || enIndex.title },
    desc: { zh: homeZh.get(topic)?.desc || '', en: homeEn.get(topic)?.desc || '' },
    sections: [...sections.entries()].sort((a, b) => a[0] - b[0]).map(([, s]) => s),
    count: zhIndex.entries.length,
    files: zhFiles.length,
  });
}

fs.mkdirSync(path.dirname(INDEX_OUT), { recursive: true });
fs.writeFileSync(INDEX_OUT, `${JSON.stringify(index, null, 2)}\n`);
console.log(
  `[notes] ${noteCount} pages from ${index.topics.length} topics (ai-garden ${head.slice(0, 7) || 'unknown'})`,
);
