import { getCollection } from 'astro:content';
import { renderPaperReadingRss } from '../../../utils/rss';
import { withNonIndexHeaders } from '../../../utils/nonIndexHeaders';

export const prerender = true;

export async function GET({ site }: { site?: URL }) {
  const posts = await getCollection('paperReading');
  return new Response(renderPaperReadingRss(posts, 'en', site ?? new URL('https://www.bloss0m.com')), {
    headers: withNonIndexHeaders({
      'Content-Type': 'application/rss+xml; charset=utf-8',
    }),
  });
}
