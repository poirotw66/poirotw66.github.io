import type { CollectionEntry } from 'astro:content';
import type { Lang } from '../i18n/ui';
import { getHtmlLang, toLocalizedPath } from '../i18n/utils.ts';
import { blogSlug } from './blogLocale.ts';
import { baseSlug, isEnglishEntry, resolveEntriesForLang } from './contentLocale.ts';
import { sortByPubDate } from './sort.ts';

interface Feed {
  path: string;
  channelPath: string;
  title: Record<Lang, string>;
  description: Record<Lang, string>;
}

const BLOG_FEED: Feed = {
  path: '/feed.xml',
  channelPath: '/blog/',
  title: {
    en: 'Bloss0m: AI Engineering Updates',
    zh: 'Bloss0m：AI Engineering 更新',
  },
  description: {
    en: 'Enterprise AI, agents, RAG, and public engineering updates from Bloss0m.',
    zh: 'Bloss0m 的企業 AI、Agent、RAG 與公開工程進度。',
  },
};

export const PAPER_READING_FEED: Feed = {
  path: '/paper-reading/feed.xml',
  channelPath: '/paper-reading/',
  title: {
    en: 'Bloss0m: Paper Reading',
    zh: 'Bloss0m：論文精讀',
  },
  description: {
    en: 'Engineering-focused readings of AI agent, RAG, and LLM papers from Bloss0m.',
    zh: 'Bloss0m 從工程視角精讀 AI Agent、RAG 與 LLM 論文的筆記。',
  },
};

type Entry = Pick<CollectionEntry<'blog'>, 'id'> & {
  data: Pick<CollectionEntry<'blog'>['data'], 'title' | 'description' | 'pubDate'>;
};

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function renderRss<T extends Entry>(
  posts: T[],
  lang: Lang,
  site: URL,
  feed: Feed,
  getSlug: (post: T) => string,
): string {
  const siteUrl = site.toString().replace(/\/$/, '');
  const channelUrl = `${siteUrl}${toLocalizedPath(feed.channelPath, lang)}`;
  const feedUrl = `${siteUrl}${toLocalizedPath(feed.path, lang)}`;
  const items = sortByPubDate(posts)
    .slice(0, 50)
    .map((post) => {
      const url = `${siteUrl}${toLocalizedPath(`${feed.channelPath}${getSlug(post)}/`, lang)}`;
      return [
        '<item>',
        `<title>${escapeXml(post.data.title)}</title>`,
        `<link>${escapeXml(url)}</link>`,
        `<guid isPermaLink="true">${escapeXml(url)}</guid>`,
        `<description>${escapeXml(post.data.description)}</description>`,
        `<pubDate>${post.data.pubDate.toUTCString()}</pubDate>`,
        '</item>',
      ].join('');
    })
    .join('');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '<channel>',
    `<title>${escapeXml(feed.title[lang])}</title>`,
    `<link>${escapeXml(channelUrl)}</link>`,
    `<description>${escapeXml(feed.description[lang])}</description>`,
    `<language>${getHtmlLang(lang)}</language>`,
    `<atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    items,
    '</channel>',
    '</rss>',
  ].join('');
}

export function renderBlogRss(posts: CollectionEntry<'blog'>[], lang: Lang, site: URL): string {
  return renderRss(posts, lang, site, BLOG_FEED, blogSlug);
}

export function renderPaperReadingRss(
  posts: Array<Entry & Pick<CollectionEntry<'paperReading'>, 'collection'>>,
  lang: Lang,
  site: URL,
): string {
  const localized = resolveEntriesForLang(posts, lang)
    .filter((post) => isEnglishEntry(post) === (lang === 'en'));

  return renderRss(localized, lang, site, PAPER_READING_FEED, baseSlug);
}
