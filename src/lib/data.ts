import { load } from 'js-yaml';
import cvRaw from '../data/cv.yaml?raw';
import projectsRaw from '../data/projects.yaml?raw';
import highlightsRaw from '../data/highlights.yaml?raw';
import notesIndex from '../data/notes-index.json';
import type { L10n, Lang } from '../i18n';

export type Text = string | L10n;
export type Bullet = L10n & { cv?: boolean };
export type Link = { label: Text; url: string; cv?: boolean };

export interface Experience {
  org: L10n;
  /** Official site of the company, linked on the website only. */
  url?: Text;
  dept: L10n;
  role: L10n;
  start: string;
  end: string | null;
  intro?: L10n;
  bullets?: Bullet[];
  projects?: { name: L10n; role?: Text; link?: string; bullets: Bullet[] }[];
}

export interface Paper {
  id: string;
  title: string;
  authors: string[];
  collapse?: boolean;
  venue: string;
  year: number;
  note?: L10n;
  links: Link[];
  bibtex: string;
  /** Illustration shown under the paper on the site (not in the PDF). */
  media?: {
    src: string;
    /** Static frame for visitors who prefer reduced motion. */
    still?: string;
    width: number;
    height: number;
    /** How the thumbnail fills its 16:10 frame on wide screens (default: contain). */
    fit?: 'cover' | 'contain';
    /** CSS object-position for the thumbnail, e.g. `left center`. */
    position?: string;
    alt: L10n;
    caption: L10n;
    credit?: { label: string; url: string; license: string };
  };
}

export interface CV {
  basics: {
    name: string;
    title: L10n;
    specialty: L10n;
    tagline: string;
    focus: L10n;
    location: L10n;
    email: string;
    website: string;
    github: string;
    linkedin: string;
    x: string;
  };
  summary: L10n;
  experience: Experience[];
  papers: Paper[];
  opensource: { repo: string; name: string; pr: number; status: 'merged' | 'open' | 'closed'; title: L10n }[];
  awards: { year: number; title: L10n; detail?: L10n; url?: string; cv?: boolean }[];
  education: {
    school: L10n;
    /** Official site of the university, linked on the website only. */
    url?: Text;
    /** `dept` reads "college · major"; this links the college part, on the website only. */
    dept: L10n;
    deptUrl?: Text;
    degree: L10n;
    start: string;
    end: string;
    bullets?: Bullet[];
  }[];
  skills: { label: L10n; items: L10n }[];
}

export interface Project {
  name: string;
  repo?: string;
  role?: L10n;
  year: number;
  featured: boolean;
  desc: L10n;
  tags: string[];
  links: Link[];
}

/** A card in the home page's highlights. */
export interface Highlight {
  title: Text;
  kind: L10n;
  role?: Text;
  desc: L10n;
  /** A fixed `value`, or `stars` to show the repo's live GitHub star count; `note` is a smaller second line. */
  metrics?: (({ value: string } | { stars: string }) & { label: L10n; note?: L10n })[];
  links?: Link[];
}

export const cv = load(cvRaw) as CV;
export const projects = load(projectsRaw) as Project[];
export const highlights = load(highlightsRaw) as Highlight[];
export { notesIndex };

/** Picks the right language from a `{ zh, en }` value; plain strings pass through. */
export function tx(value: Text | undefined, lang: Lang): string {
  if (value == null) return '';
  return typeof value === 'string' ? value : value[lang];
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Inline markdown used in the data files: **bold**, `code` and [text](url). */
export function inline(value: Text | undefined, lang: Lang): string {
  return escapeHtml(tx(value, lang))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, url) => {
      const ext = /^https?:/.test(url);
      return `<a href="${url}"${ext ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
    });
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** `2025.03` stays as is in Chinese and becomes `Mar 2025` in English. */
export function month(value: string, lang: Lang): string {
  const m = /^(\d{4})\.(\d{2})$/.exec(String(value));
  return m && lang === 'en' ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : String(value);
}

export function period(start: string, end: string | null, lang: Lang): string {
  return `${month(start, lang)} – ${end ? month(end, lang) : lang === 'zh' ? '至今' : 'Present'}`;
}

const starCache = new Map<string, number | null>();

/** Live GitHub star count, fetched once per build. Returns null when offline or rate-limited. */
export async function stars(repo: string | undefined): Promise<number | null> {
  if (!repo) return null;
  if (starCache.has(repo)) return starCache.get(repo)!;
  let count: number | null = null;
  try {
    const headers: Record<string, string> = { Accept: 'application/vnd.github+json' };
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    const res = await fetch(`https://api.github.com/repos/${repo}`, { headers, signal: AbortSignal.timeout(5000) });
    if (res.ok) count = (await res.json()).stargazers_count ?? null;
  } catch {
    count = null;
  }
  starCache.set(repo, count);
  return count;
}

export function formatStars(n: number | null): string {
  if (n == null) return '';
  return n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(n);
}
