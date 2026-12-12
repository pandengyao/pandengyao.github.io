export type Lang = 'zh' | 'en';
export const langs: Lang[] = ['zh', 'en'];

/** A value that exists in both languages. */
export type L10n<T = string> = { zh: T; en: T };

export const t = {
  siteName: { zh: 'Pandeng Yao', en: 'Pandeng Yao' },
  /** Research directions after the name in the home page title (browser tab, search results, share cards). */
  siteKeywords: { zh: 'Agentic RL、Agent Harness、RL Infra、RSI', en: 'Agentic RL, Agent Harness, RL Infra, RSI' },
  nav: {
    notes: { zh: '笔记', en: 'Notes' },
    projects: { zh: '项目', en: 'Projects' },
    about: { zh: '关于', en: 'About' },
    cv: { zh: '简历', en: 'CV' },
  },
  search: { zh: '搜索', en: 'Search' },
  searchPlaceholder: { zh: '搜索笔记…', en: 'Search notes…' },
  searchEmpty: { zh: '没有找到相关内容', en: 'No results' },
  switchLang: { zh: 'English', en: '中文' },
  switchLangShort: { zh: 'EN', en: '中' },
  theme: { zh: '切换亮暗模式', en: 'Toggle theme' },
  papers: { zh: '论文', en: 'Papers' },
  highlights: { zh: '代表工作', en: 'Highlights' },
  experience: { zh: '经历', en: 'Experience' },
  openSource: { zh: '开源贡献', en: 'Open source' },
  fullCv: { zh: '完整简历', en: 'Full CV' },
  viewCv: { zh: '查看简历', en: 'View CV' },
  emailMe: { zh: '邮件联系', en: 'Email me' },
  allNotes: { zh: '全部笔记', en: 'All notes' },
  glance: {
    now: { zh: '现在', en: 'Now' },
    focus: { zh: '方向', en: 'Focus' },
    openSource: { zh: '开源', en: 'Open source' },
    education: { zh: '教育', en: 'Education' },
    based: { zh: '所在地', en: 'Based in' },
  },
  projects: { zh: '项目', en: 'Projects' },
  recentNotes: { zh: '最近笔记', en: 'Recent notes' },
  all: { zh: '全部', en: 'All' },
  topics: { zh: '主题', en: 'Topics' },
  notesCount: { zh: (n: number) => `${n} 篇`, en: (n: number) => `${n} ${n === 1 ? 'note' : 'notes'}` },
  minutes: { zh: (n: number) => `约 ${n} 分钟`, en: (n: number) => `${n} min read` },
  published: { zh: '原文发布', en: 'Published' },
  source: { zh: '原文', en: 'Source' },
  onGitHub: { zh: '在 GitHub 查看', en: 'View on GitHub' },
  toc: { zh: '目录', en: 'Contents' },
  partOf: { zh: '所属', en: 'Part of' },
  backToTopic: { zh: '返回主题', en: 'Back to topic' },
  prev: { zh: '上一篇', en: 'Previous' },
  next: { zh: '下一篇', en: 'Next' },
  chapters: { zh: '分章', en: 'Chapters' },
  notesIntro: {
    zh: '对 AI 的调研、阅读与思考。每篇都有中英两个版本，开头注明来源和日期。',
    en: 'Research, reading and thinking about AI. Every note comes in Chinese and English, with its source and date up front.',
  },
  notesSource: {
    zh: '笔记源自 GitHub 仓库 ai-garden，内容采用 CC BY 4.0。',
    en: 'Notes come from the ai-garden repo on GitHub, licensed CC BY 4.0.',
  },
  builtWith: { zh: '用 Astro 构建', en: 'Built with Astro' },
  notFound: { zh: '页面不存在', en: 'Page not found' },
  notFoundBody: {
    zh: '这个地址没有内容。可能是链接写错了，或者页面已经移走。',
    en: 'Nothing lives at this address. The link may be wrong, or the page has moved.',
  },
  backHome: { zh: '回到首页', en: 'Back home' },
  copy: { zh: '复制', en: 'Copy' },
  copied: { zh: '已复制', en: 'Copied' },
} as const;

/**
 * URL of `path` (written without a language prefix, e.g. `/notes/`) in `lang`.
 * English is the main site at the root; Chinese lives under `/zh/`.
 */
export function localePath(lang: Lang, path = '/'): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return lang === 'en' ? clean : `/zh${clean}`;
}

/** Strips the `/zh` prefix. */
export function basePath(pathname: string): string {
  return pathname.replace(/^\/zh(?=\/|$)/, '') || '/';
}

export function formatDate(date: string | undefined, lang: Lang, style: 'full' | 'short' = 'full'): string {
  if (!date) return '';
  const [y, m, d] = date.split('-');
  if (style === 'short') return `${m}-${d}`;
  if (lang === 'zh') return `${y}-${m}-${d}`;
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
