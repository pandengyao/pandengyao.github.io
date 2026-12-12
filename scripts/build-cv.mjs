// Builds the PDF CV in Chinese and English from src/data/cv.yaml with Tectonic (XeLaTeX).
//
//   npm run cv            -> public/cv/pandeng-yao-cv-{zh,en}.pdf
//
// Items marked `cv: false` in cv.yaml stay on the website only.
// Needs `tectonic` and the Noto Serif CJK SC font (fonts-noto-cjk on Ubuntu,
// font-noto-serif-cjk-sc on Homebrew).

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import * as yaml from 'js-yaml';

const ROOT = path.resolve(import.meta.dirname, '..');
const BUILD = path.join(ROOT, 'cv/build');
const OUT = path.join(ROOT, 'public/cv');
const cv = yaml.load(fs.readFileSync(path.join(ROOT, 'src/data/cv.yaml'), 'utf8'));

// ---------------------------------------------------------------- text helpers

const pick = (v, lang) => (v == null ? '' : typeof v === 'string' ? v : v[lang]);
const inCv = (item) => item.cv !== false;

const ESC = { '\\': '\\textbackslash{}', '{': '\\{', '}': '\\}', $: '\\$', '&': '\\&', '#': '\\#', '^': '\\^{}', _: '\\_', '%': '\\%', '~': '\\textasciitilde{}' };
const escape = (s) => s.replace(/[\\{}$&#^_%~]/g, (c) => ESC[c]);
const escapeUrl = (u) => u.replace(/[\\#%&_~{}]/g, (c) => `\\${c}`);

/** Escapes text for LaTeX and turns **bold**, `code` and [text](url) into LaTeX. */
function tex(value, lang) {
  const links = [];
  let s = pick(value, lang).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, url) => {
    links.push({ text, url });
    return `\u0000${links.length - 1}\u0000`;
  });
  s = escape(s)
    .replace(/\*\*(.+?)\*\*/g, '\\textbf{$1}')
    .replace(/`([^`]+)`/g, '\\texttt{$1}');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `\\href{${escapeUrl(links[i].url)}}{${escape(links[i].text)}}`);
}

const SEP = '\\enspace{\\color{rulec}·}\\enspace ';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** `2025.03` stays as is in Chinese and becomes `Mar 2025` in English (same as src/lib/data.ts). */
const month = (value, lang) => {
  const m = /^(\d{4})\.(\d{2})$/.exec(String(value));
  return m && lang === 'en' ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : String(value);
};
const period = (start, end, lang) =>
  `${month(start, lang)} -- ${end ? month(end, lang) : lang === 'zh' ? '至今' : 'Present'}`;

// ---------------------------------------------------------------- template

function preamble(lang) {
  const zh = lang === 'zh';
  return String.raw`\documentclass[10pt${zh ? ',fontset=none' : ''}]{${zh ? 'ctexart' : 'article'}}
\usepackage[a4paper,left=1.7cm,right=1.7cm,top=1.2cm,bottom=1.3cm,footskip=0.65cm]{geometry}
\usepackage{fontspec}
\usepackage{xcolor}
\usepackage{enumitem}
\usepackage[hidelinks]{hyperref}
\usepackage{microtype}
\usepackage{fancyhdr}
\usepackage{lastpage}

\setmainfont{SourceSerifPro}[Extension=.otf, UprightFont=*-Regular, BoldFont=*-Semibold, ItalicFont=*-RegularIt, BoldItalicFont=*-SemiboldIt]
\setsansfont{SourceSansPro}[Extension=.otf, UprightFont=*-Regular, BoldFont=*-Semibold, ItalicFont=*-RegularIt]
${
  zh
    ? String.raw`\setCJKmainfont{Noto Serif CJK SC}[BoldFont={Noto Serif CJK SC Bold}]
\setCJKsansfont{Noto Sans CJK SC}[BoldFont={Noto Sans CJK SC Bold}]
\linespread{1.23}`
    : String.raw`\linespread{1.11}`
}

\definecolor{ink}{HTML}{1F3A5F}
\definecolor{muted}{HTML}{66655F}
\definecolor{rulec}{HTML}{CFCCC4}
\hypersetup{pdftitle={${zh ? 'Pandeng Yao · 简历' : 'Pandeng Yao · CV'}}, pdfauthor={Pandeng Yao}, pdfsubject={CV}}

\pagestyle{fancy}
\fancyhf{}
\renewcommand{\headrulewidth}{0pt}
\fancyfoot[L]{\sffamily\scriptsize\color{rulec}${zh ? 'Pandeng Yao · 简历' : 'Pandeng Yao · CV'}}
\fancyfoot[R]{\sffamily\scriptsize\color{rulec}${zh ? '更新于' : 'Updated'} ${new Date().toISOString().slice(0, 7)}\enspace·\enspace\thepage/\pageref*{LastPage}}
\setlength{\parindent}{0pt}
\setlength{\parskip}{0pt}
\frenchspacing
\setlist[itemize]{leftmargin=1.05em, labelsep=0.45em, itemsep=${zh ? '1.6pt' : '1pt'}, parsep=0pt, topsep=2pt, label={\textcolor{muted}{\raisebox{0.15ex}{\scriptsize\textbullet}}}}

\newcommand{\cvsection}[1]{%
  \vspace{${zh ? '11pt' : '8.5pt'}}%
  {\sffamily\bfseries\color{ink}${zh ? '#1' : '\\addfontfeatures{LetterSpace=8}\\MakeUppercase{#1}'}}%
  \hspace{0.6em}{\color{rulec}\leaders\hrule height 0.45pt depth 0pt\hfill\kern0pt}%
  \par\vspace{${zh ? '5pt' : '4pt'}}}
\newcommand{\cvorg}[3]{% organisation, role, dates
  \vspace{5pt}{\bfseries #1}\enspace{\color{muted}#2}\hfill{\sffamily\small\color{muted}#3}\par}
\newcommand{\cvintro}[1]{{\color{muted}\small #1}\par}
\newcommand{\cvproject}[2]{\vspace{3pt}{\bfseries\color{ink}#1}\ifx&#2&\else\enspace{\sffamily\footnotesize\color{muted}#2}\fi\par}
`;
}

function header(lang) {
  const b = cv.basics;
  const zh = lang === 'zh';
  const site = b.website.replace(/^https?:\/\//, '');
  const contact = [
    `\\href{mailto:${b.email}}{${escape(b.email)}}`,
    `\\href{${b.website}}{${escape(site)}}`,
    `\\href{https://github.com/${b.github}}{github.com/${b.github}}`,
    `\\href{https://www.linkedin.com/in/${b.linkedin}/}{LinkedIn}`,
  ].join('\\quad{\\color{rulec}|}\\quad ');
  return String.raw`
{\fontsize{23}{28}\selectfont\bfseries ${escape(b.name)}}\hfill
% The location sits in the empty space right of the name.
{\sffamily\small\color{muted}${escape(pick(b.location, lang))}}%
\par
\vspace{3pt}
{\color{ink}${escape(pick(b.title, lang))}\enspace{\color{rulec}·}\enspace ${escape(pick(b.specialty, lang))}}\enspace{\color{muted}\itshape ${escape(b.tagline)}}\par
\vspace{4pt}
{\sffamily\small\color{muted}${contact}}\par
`;
}

function bullets(list, lang) {
  const items = (list ?? []).filter(inCv);
  if (!items.length) return '';
  return `\\begin{itemize}\n${items.map((b) => `  \\item ${tex(b, lang)}`).join('\n')}\n\\end{itemize}\n`;
}

function body(lang) {
  const zh = lang === 'zh';
  const L = (z, e) => (zh ? z : e);
  let out = '';

  out += `\\cvsection{${L('个人简介', 'Summary')}}\n${tex(cv.summary, lang).replace(/\\href\{[^}]*\}\{([^}]*)\}/g, '$1')}\\par\n`;

  out += `\\cvsection{${L('工作经历', 'Experience')}}\n`;
  for (const job of cv.experience) {
    if (job.earlier) out += `\\newpage\n\\cvsection{${L('早期经历', 'Earlier experience')}}\n`;
    out += `\\cvorg{${tex(job.org, lang)}}{${tex(job.role, lang)}${SEP}${tex(job.dept, lang)}}{${period(job.start, job.end, lang)}}\n`;
    if (job.intro) out += `\\cvintro{${tex(job.intro, lang)}}\n`;
    out += bullets(job.bullets, lang);
    for (const p of job.projects ?? []) {
      const items = p.bullets.filter(inCv);
      if (!items.length) continue;
      const name = p.link ? `\\href{${escapeUrl(p.link)}}{${tex(p.name, lang)}}` : tex(p.name, lang);
      out += `\\cvproject{${name}}{${tex(p.role, lang)}}\n${bullets(items, lang)}`;
    }
  }

  out += `\\cvsection{${L('论文', 'Publications')}}\n`;
  for (const p of cv.papers) {
    const authors = p.collapse
      ? L(`LoongSage Team（${p.authors.length - 1} 位作者，含 \\textbf{Pandeng Yao}）`, `LoongSage Team (${p.authors.length - 1} authors, incl.\\ \\textbf{Pandeng Yao})`)
      : p.authors
          .map((a) => {
            const [first, ...rest] = a.split(' ');
            const short = `${first[0]}.~${rest.join(' ')}`;
            return a === 'Pandeng Yao' ? `\\textbf{${short}}` : short;
          })
          .join(', ');
    // The PDF keeps the primary link plus the code link; the site shows them all.
    const links = p.links
      .filter((l, i) => l.cv !== false && (i === 0 || pick(l.label, 'en') === 'Code'))
      .map((l) => `\\href{${escapeUrl(l.url)}}{${escape(pick(l.label, lang))}}`)
      .join(SEP);
    out += `\\vspace{4pt}{\\raggedright\\bfseries ${escape(p.title)}\\par}\n`;
    out += `{\\small ${authors}. \\textit{${escape(p.venue)}}, ${p.year}${p.note ? `. ${tex(p.note, lang)}` : ''}.\\enspace{\\sffamily\\color{ink}${links}}}\\par\n`;
    out += `\\textbf{${L('核心思路', 'Key idea')}}\\enspace ${tex(p.idea, lang)}\\par\n\\textbf{${L('我的贡献', 'My contribution')}}\\enspace ${tex(p.contribution, lang)}\\par\n`;
  }

  // Distinguish direct merges from changes that other authors incorporated.
  const prLinks = (status) =>
    cv.opensource
      .filter((pr) => pr.status === status)
      .map((pr) => `\\href{https://github.com/${pr.repo}/pull/${pr.pr}}{${escape(pr.name ?? pr.repo.split('/')[1])}}`);
  const listEn = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
  const [merged, open] = [prLinks('merged'), prLinks('open')];
  out += `\\cvsection{${L('开源贡献', 'Open Source')}}\n`;
  out += zh
    ? `向上游提交过修复：${merged.join('、')}（已合并）${open.length ? `，${open.join('、')}（审阅中）` : ''}。\\par\n`
    : `Upstream fixes to ${listEn(merged)} (merged)${open.length ? ` and ${listEn(open)} (in review)` : ''}.\\par\n`;
  for (const pr of cv.opensource.filter((p) => p.adoptedBy?.length)) {
    const base = `https://github.com/${pr.repo}/pull/`;
    const source = `\\href{${base}${pr.pr}}{${escape(pr.name)} \\#${pr.pr}}`;
    const refs = pr.adoptedBy.map((r) => `\\href{${base}${r.pr}\\#issuecomment-${r.comment}}{\\#${r.pr}}`).join(L('、', ' and '));
    out += L(`${source} 的部分改动被已合并的 ${refs} 采用。`, `Merged PRs ${refs} incorporated changes from my ${source}.`) + '\\par\n';
  }

  out += `\\cvsection{${L('教育经历', 'Education')}}\n`;
  for (const e of cv.education) {
    out += `\\cvorg{${tex(e.school, lang)}}{${tex(e.degree, lang)}}{${period(e.start, e.end, lang)}}\n\\cvintro{${tex(e.dept, lang)}}\n`;
    out += bullets(e.bullets, lang);
  }

  const awards = cv.awards.filter(inCv);
  out += `\\cvsection{${L('竞赛获奖', 'Awards')}}\n\\begin{itemize}\n`;
  for (const a of awards) {
    const title = a.url ? `\\href{${escapeUrl(a.url)}}{${tex(a.title, lang)}}` : tex(a.title, lang);
    out += `  \\item ${title}${a.detail ? `（${tex(a.detail, lang)}）` : ''}\\hfill{\\sffamily\\small\\color{muted}${a.year}}\n`;
  }
  out += '\\end{itemize}\n';
  if (!zh) out = out.replace(/（([^）]*)）\\hfill/g, ' ($1)\\hfill');

  out += `\\cvsection{${L('专业技能', 'Skills')}}\n\\begin{itemize}\n`;
  for (const s of cv.skills) out += `  \\item \\textbf{${tex(s.label, lang)}}${L('：', ': ')}${tex(s.items, lang)}\n`;
  out += '\\end{itemize}\n';

  return out;
}

function documentFor(lang) {
  return `${preamble(lang)}
\\begin{document}
${header(lang)}
${body(lang)}
\\end{document}
`;
}

// ---------------------------------------------------------------- build

fs.mkdirSync(BUILD, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });
for (const lang of ['zh', 'en']) {
  const name = `pandeng-yao-cv-${lang}`;
  fs.writeFileSync(path.join(BUILD, `${name}.tex`), documentFor(lang));
  const log = execFileSync('tectonic', ['--chatter', 'minimal', '--outdir', BUILD, path.join(BUILD, `${name}.tex`)], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (log.trim()) console.log(log.trim());
  fs.copyFileSync(path.join(BUILD, `${name}.pdf`), path.join(OUT, `${name}.pdf`));
  console.log(`[cv] public/cv/${name}.pdf`);
}
