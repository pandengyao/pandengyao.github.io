import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { displayTitle, getNotes, noteUrl, recentNotes, topicOf } from './notes';
import { t, type Lang } from '../i18n';

export async function notesFeed(context: APIContext, lang: Lang) {
  const notes = recentNotes(await getNotes(lang));
  return rss({
    title: lang === 'zh' ? 'Pandeng Yao 的 AI 笔记' : "Pandeng Yao's AI notes",
    description: t.notesIntro[lang],
    site: context.site!,
    customData: `<language>${lang === 'zh' ? 'zh-cn' : 'en'}</language>`,
    items: notes.map((n) => ({
      title: displayTitle(n),
      link: noteUrl(n),
      pubDate: new Date(`${n.data.added ?? n.data.date}T00:00:00Z`),
      description: n.data.summary,
      categories: [topicOf(n.data.topic)?.name[lang] ?? n.data.topic],
    })),
  });
}
