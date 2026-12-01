import assert from 'node:assert/strict';
import test from 'node:test';
import { renderBlogRss, renderPaperReadingRss } from '../src/utils/rss.ts';

const site = new URL('https://www.bloss0m.com');

function paper(id, title, date, description = 'Summary') {
  return {
    collection: 'paperReading',
    id,
    data: { title, description, pubDate: new Date(date) },
  };
}

function items(xml) {
  return [...xml.matchAll(/<item>(.*?)<\/item>/g)].map(([, item]) => item);
}

test('paper feeds publish only local-language editions on their canonical URLs', () => {
  const papers = [
    paper('older', '較早的筆記', '2026-01-01'),
    paper('newer', '最新精讀', '2026-02-02'),
    paper('en/older', 'Earlier note', '2026-01-01'),
    paper('en/newer', 'Agent & retrieval', '2026-02-02', '<evidence> & "notes"'),
    paper('en/no-route', 'No canonical paper reading route', '2026-03-03'),
    paper('untranslated', '尚未翻譯', '2026-03-01'),
  ];

  const zh = renderPaperReadingRss(papers, 'zh', site);
  const en = renderPaperReadingRss(papers, 'en', site);

  assert.ok(zh.startsWith('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"'));
  assert.match(zh, /<title>Bloss0m：論文精讀<\/title>/);
  assert.match(zh, /<language>zh-Hant<\/language>/);
  assert.match(zh, /<atom:link href="https:\/\/www\.bloss0m\.com\/paper-reading\/feed\.xml" rel="self"/);
  const zhItems = items(zh);
  assert.deepEqual(zhItems.map((item) => item.match(/<title>(.*?)<\/title>/)[1]), ['尚未翻譯', '最新精讀', '較早的筆記']);
  assert.match(zhItems[1], /<link>https:\/\/www\.bloss0m\.com\/paper-reading\/newer\/<\/link>/);

  assert.match(en, /<title>Bloss0m: Paper Reading<\/title>/);
  assert.match(en, /<language>en<\/language>/);
  assert.match(en, /<atom:link href="https:\/\/www\.bloss0m\.com\/en\/paper-reading\/feed\.xml" rel="self"/);
  const enItems = items(en);
  assert.deepEqual(enItems.map((item) => item.match(/<title>(.*?)<\/title>/)[1]), ['Agent &amp; retrieval', 'Earlier note']);
  assert.match(enItems[0], /<link>https:\/\/www\.bloss0m\.com\/en\/paper-reading\/newer\/<\/link>/);
  assert.match(enItems[0], /<guid isPermaLink="true">https:\/\/www\.bloss0m\.com\/en\/paper-reading\/newer\/<\/guid>/);
  assert.match(enItems[0], /<description>&lt;evidence&gt; &amp; &quot;notes&quot;<\/description>/);
  assert.match(enItems[0], /<pubDate>Mon, 02 Feb 2026 00:00:00 GMT<\/pubDate>/);
});

test('the existing blog feed retains its own channel, permalink, and title', () => {
  const blog = {
    collection: 'blog',
    id: 'en/a-post',
    data: { title: 'Blog & updates', description: 'Summary', pubDate: new Date('2026-02-02') },
  };
  const xml = renderBlogRss([blog], 'en', site);

  assert.match(xml, /<title>Bloss0m: AI Engineering Updates<\/title><link>https:\/\/www\.bloss0m\.com\/en\/blog\/<\/link>/);
  assert.match(xml, /<atom:link href="https:\/\/www\.bloss0m\.com\/en\/feed\.xml" rel="self"/);
  assert.match(items(xml)[0], /<link>https:\/\/www\.bloss0m\.com\/en\/blog\/a-post\/<\/link>/);
  assert.match(items(xml)[0], /<title>Blog &amp; updates<\/title>/);
});
