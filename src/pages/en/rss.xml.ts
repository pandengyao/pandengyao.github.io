import type { APIContext } from 'astro';
import { notesFeed } from '../../lib/rss';

export const GET = (context: APIContext) => notesFeed(context, 'en');
