// Social card images (1200×630), rendered at build time with resvg.
//   /og/home.zh.png, /og/notes/<topic>/<slug>.<lang>.png

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import type { APIRoute, GetStaticPaths } from 'astro';
import { cv } from '../../lib/data';
import { displayTitle, getNotes, topicOf } from '../../lib/notes';
import type { Lang } from '../../i18n';

const FONT_DIRS = [
  path.join(os.homedir(), 'Library/Fonts'),
  '/Library/Fonts',
  '/usr/share/fonts/opentype/noto',
  '/usr/share/fonts/truetype/noto',
  '/usr/share/fonts/noto-cjk',
];
const fontFiles = FONT_DIRS.flatMap((dir) => {
  try {
    return fs
      .readdirSync(dir)
      .filter((f) => /^NotoSerifCJK(sc)?-(Regular|SemiBold|Bold)\.(otf|ttc)$/i.test(f))
      .map((f) => path.join(dir, f));
  } catch {
    return [];
  }
});

type Card = { kicker: string; title: string; lang: Lang };

export const getStaticPaths = (async () => {
  const cards: { params: { path: string }; props: Card }[] = [];
  for (const lang of ['zh', 'en'] as Lang[]) {
    cards.push({
      params: { path: `home.${lang}` },
      props: {
        lang,
        kicker: cv.basics.tagline,
        title:
          lang === 'zh'
            ? 'Agentic RL、Agent Harness、RL Infra 与 RSI · 论文、项目与 AI 笔记'
            : 'Agentic RL, agent harnesses, RL infra & RSI · papers, projects and AI notes',
      },
    });
    for (const note of await getNotes(lang)) {
      const topic = topicOf(note.data.topic);
      cards.push({
        params: { path: `notes/${note.data.topic}/${note.data.slug}.${lang}` },
        props: { lang, kicker: `${topic?.name[lang] ?? ''} · ${lang === 'zh' ? 'AI 笔记' : 'AI notes'}`, title: displayTitle(note) },
      });
    }
  }
  return cards;
}) satisfies GetStaticPaths;

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Rough advance width in em, good enough for line breaking. */
function charWidth(ch: string): number {
  if (/[⺀-鿿豈-﫿＀-￯　-〿]/.test(ch)) return 1;
  if (/[A-Z]/.test(ch)) return 0.66;
  if (/[a-z0-9]/.test(ch)) return 0.54;
  if (ch === ' ') return 0.26;
  return 0.36;
}

function wrap(text: string, size: number, maxWidth: number): string[] {
  // tokens: a Latin word (with trailing space) or a single CJK char
  const raw = text.match(/[⺀-鿿豈-﫿＀-￯　-〿]|[^\s⺀-鿿豈-﫿＀-￯　-〿]+\s*|\s+/g) ?? [];
  // an opening bracket never ends a line: glue it to the token after it
  const tokens: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    if (/^[（「『《(]$/.test(raw[i]) && i + 1 < raw.length) tokens.push(raw[i] + raw[++i]);
    else tokens.push(raw[i]);
  }
  const lines: string[] = [];
  let line = '';
  let width = 0;
  for (const tok of tokens) {
    const w = [...tok].reduce((a, c) => a + charWidth(c), 0) * size;
    // keep closing punctuation on the current line
    const isClosing = /^[，。、：；！？）」』》,.:;!?)]$/.test(tok);
    if (width + w > maxWidth && line && !isClosing) {
      lines.push(line.trimEnd());
      line = tok.trimStart();
      width = [...line].reduce((a, c) => a + charWidth(c), 0) * size;
    } else {
      line += tok;
      width += w;
    }
  }
  if (line.trim()) lines.push(line.trimEnd());
  return lines;
}

export const GET: APIRoute = ({ props }) => {
  const { kicker, title, lang } = props as Card;
  let size = 64;
  let lines = wrap(title, size, 1040);
  while (lines.length > 3 && size > 44) {
    size -= 4;
    lines = wrap(title, size, 1040);
  }
  if (lines.length > 4) lines = [...lines.slice(0, 3), `${lines[3].slice(0, -1)}…`];
  const lineHeight = size * 1.32;
  const top = 250 - ((lines.length - 1) * lineHeight) / 2;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#FBFBF9"/>
  <rect x="80" y="80" width="56" height="4" fill="#1F3A5F"/>
  <text x="80" y="140" font-family="Noto Serif CJK SC" font-size="28" fill="#76756F">${escape(kicker)}</text>
  ${lines
    .map(
      (l, i) =>
        `<text x="80" y="${top + i * lineHeight + size}" font-family="Noto Serif CJK SC" font-weight="700" font-size="${size}" fill="#1B1B1A">${escape(l)}</text>`,
    )
    .join('\n  ')}
  <line x1="80" y1="520" x2="1120" y2="520" stroke="#E6E4DE" stroke-width="1.5"/>
  <text x="80" y="570" font-family="Noto Serif CJK SC" font-weight="700" font-size="30" fill="#1B1B1A">${escape(cv.basics.name)}</text>
  <text x="1120" y="570" text-anchor="end" font-family="Noto Serif CJK SC" font-size="26" fill="#76756F">pandengyao.github.io</text>
</svg>`;

  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
    font: { fontFiles, loadSystemFonts: fontFiles.length === 0, defaultFontFamily: 'Noto Serif CJK SC' },
  })
    .render()
    .asPng();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
