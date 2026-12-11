import { getCollection, type CollectionEntry } from 'astro:content';
import { localePath, type Lang } from '../i18n';
import { notesIndex } from './data';

export type Note = CollectionEntry<'notes'>;
export type Topic = (typeof notesIndex.topics)[number];

export const topics = notesIndex.topics as Topic[];

export function topicOf(slug: string): Topic | undefined {
  return topics.find((t) => t.slug === slug);
}

export function noteUrl(note: Note | { data: { lang: Lang; topic: string; slug: string } }, lang: Lang = note.data.lang): string {
  return localePath(lang, `/notes/${note.data.topic}/${note.data.slug}/`);
}

export function topicUrl(topic: string, lang: Lang): string {
  return localePath(lang, `/notes/${topic}/`);
}

export function displayTitle(note: Note): string {
  return note.data.listTitle || note.data.title;
}

export async function getNotes(lang: Lang): Promise<Note[]> {
  return getCollection('notes', (e) => e.data.lang === lang);
}

/** Listed notes of a topic in index order (section, then newest first). */
export function topicNotes(notes: Note[], topic: string): Note[] {
  return notes
    .filter((n) => n.data.topic === topic && n.data.listed)
    .sort((a, b) => (a.data.sectionIndex ?? 0) - (b.data.sectionIndex ?? 0) || (a.data.order ?? 0) - (b.data.order ?? 0));
}

/** Listed notes, most recently added first (the date the note entered ai-garden). */
export function recentNotes(notes: Note[], limit?: number): Note[] {
  const sorted = notes
    .filter((n) => n.data.listed)
    .sort(
      (a, b) =>
        (b.data.added ?? '').localeCompare(a.data.added ?? '') || (b.data.date ?? '').localeCompare(a.data.date ?? ''),
    );
  return limit ? sorted.slice(0, limit) : sorted;
}
