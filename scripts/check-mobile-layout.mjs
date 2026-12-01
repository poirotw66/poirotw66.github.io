import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import puppeteer from 'puppeteer-core';
import { PAPER_READING_PATHS } from '../src/data/paperReadingPaths.ts';

const dist = resolve('dist');
const chrome = [
  process.env.CHROME_PATH,
  process.env.LHCI_CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
  '/snap/bin/chromium',
].find((candidate) => candidate && existsSync(candidate));
assert.ok(chrome, 'Chrome is required for the mobile layout check');

const mime = (path) => path.endsWith('.css') ? 'text/css'
  : path.endsWith('.js') ? 'text/javascript'
    : path.endsWith('.json') ? 'application/json'
      : path.endsWith('.webp') ? 'image/webp'
        : path.endsWith('.svg') ? 'image/svg+xml'
          : 'text/html';

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    let path = resolve(dist, `.${pathname}`);
    assert.ok(path === dist || path.startsWith(`${dist}${sep}`));
    if ((await stat(path)).isDirectory()) path = join(path, 'index.html');
    response.writeHead(200, { 'Content-Type': mime(path) });
    response.end(await readFile(path));
  } catch {
    response.writeHead(404);
    response.end('Not found');
  }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));

const browser = await puppeteer.launch({ headless: true, executablePath: chrome, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const base = `http://127.0.0.1:${server.address().port}`;
const page = await browser.newPage();

try {
  await page.setViewport({ width: 390, height: 844 });
  for (const route of [
    '/blog/',
    '/en/blog/',
    '/paper-reading/',
    '/en/paper-reading/',
    '/blog/100-gemini-3-8-flash-coding-agent-workflow/',
    '/en/blog/100-gemini-3-8-flash-coding-agent-workflow/',
    '/blog/117-benchling-agentcore-multitenant-code-execution/',
    '/search/',
    '/en/search/',
  ]) {
    const response = await page.goto(`${base}${route}`, { waitUntil: 'networkidle0' });
    assert.equal(response.status(), 200, route);
    const result = await page.evaluate(() => {
      const facts = document.querySelector('.article-facts');
      const date = facts?.querySelector('.article-fact-date');
      const reading = facts?.querySelector('.article-fact-reading');
      const chapters = [...document.querySelectorAll('.article-toc--mobile .article-toc-chapter > a')];
      return {
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        currentNav: document.querySelector('.nav-links a[aria-current="page"]')?.getAttribute('href'),
        sections: [...document.querySelectorAll('.hub-section')].slice(0, 3).map((item) => item.id),
        searchTop: document.querySelector('#filter-query')?.getBoundingClientRect().top,
        compactFacts: Boolean(facts?.classList.contains('article-facts--compact')),
        sameDateRow: date && reading ? Math.abs(date.getBoundingClientRect().top - reading.getBoundingClientRect().top) < 4 : null,
        roleCards: [...document.querySelectorAll('.role-comparison-card')].filter((item) => getComputedStyle(item).display !== 'none').length,
        summaryPoints: document.querySelectorAll('.article-brief-tldr--mobile > ul > li').length,
        chapterCount: chapters.length,
        firstChapter: chapters[0]?.textContent?.trim(),
        validChapterTargets: chapters.every((link) => document.getElementById(decodeURIComponent(link.hash.slice(1)))),
        pathTargets: [...document.querySelectorAll('.reading-path-preview a')].map((link) => {
          const { width, height } = link.getBoundingClientRect();
          return { href: link.getAttribute('href'), width, height };
        }),
        paperThumbnails: [...document.querySelectorAll('#paper-reading-list .blog-list-thumb-img')].slice(0, 8).every((image) => image.getAttribute('src')?.endsWith('-thumb.webp')),
      };
    });
    assert.equal(result.overflow, false, `${route} overflows at 390px`);
    if (route === '/blog/' || route === '/en/blog/') {
      assert.equal(result.currentNav, route);
      for (const viewport of [{ width: 320, height: 568 }, { width: 375, height: 667 }, { width: 390, height: 844 }]) {
        await page.setViewport(viewport);
        const firstArticle = await page.$eval('#blog-list > li:first-child .blog-list-body', (body) => {
          const title = body.querySelector(':scope > a');
          const summary = body.querySelector('.blog-list-desc');
          const sentence = new Intl.Segmenter(document.documentElement.lang, { granularity: 'sentence' })
            .segment(summary.textContent).containing(0).segment.trimEnd();
          function visibleText(element, end) {
            const range = document.createRange();
            range.selectNodeContents(element);
            if (end !== undefined) range.setEnd(element.firstChild, end);
            const text = range.getBoundingClientRect();
            const box = element.getBoundingClientRect();
            return text.height > 0 && text.top >= 0 && text.bottom <= innerHeight
              && text.bottom <= box.bottom + 1 && text.left >= 0 && text.right <= innerWidth;
          }
          return { title: visibleText(title), summary: visibleText(summary, sentence.length) };
        });
        assert.ok(firstArticle.title, `${route} at ${viewport.width}×${viewport.height}: first title must be fully visible before scrolling`);
        assert.ok(firstArticle.summary, `${route} at ${viewport.width}×${viewport.height}: first summary sentence must be fully visible before scrolling`);
      }
      await page.click('#recent-revisions > summary');
      const revisions = await page.$$eval('#recent-revisions li', (rows) => rows.map((row) => ({
        date: row.querySelector('time').dateTime,
        href: row.querySelector('a').pathname,
        summary: row.querySelector('p').innerText.trim(),
      })));
      assert.ok(revisions.length > 0 && revisions.length <= 3);
      assert.deepEqual(revisions.map(({ date }) => date), revisions.map(({ date }) => date).sort().reverse());
      assert.ok(revisions.every(({ href, summary }) => href.startsWith(route) && summary.length > 0));
    }
    if (route.includes('/paper-reading/')) {
      assert.deepEqual(result.sections, ['paper-library', 'research-topics', 'reading-paths']);
      assert.ok(result.searchTop < 844, `${route} search falls below the first viewport`);
      assert.equal(result.paperThumbnails, true, `${route} uses full-size list covers`);
      assert.ok(result.pathTargets.length > 0, `${route} has reading-path links`);
      for (const target of result.pathTargets) assert.ok(target.width >= 24 && target.height >= 24, `${route} reading-path target too small: ${JSON.stringify(target)}`);
      await page.type('#filter-query', 'RAGSieve');
      // Search spans the paginated archive and loads later pages asynchronously.
      // Wait for the archive fetch to finish before asserting the final results.
      await page.waitForFunction(() => {
        const more = document.querySelector('#paper-list-more');
        if (!more) return true;
        const loaded = document.querySelectorAll('[data-paper-reading-item="1"]').length;
        return more.style.display === 'none' && loaded === Number(more.dataset.totalCount);
      });
      const search = await page.evaluate(() => {
        const items = [...document.querySelectorAll('[data-paper-reading-item="1"]')];
        const visible = items.filter((item) => item.style.display !== 'none');
        return {
          total: items.length,
          matched: visible.length,
          allMatch: visible.every((item) => item.getAttribute('data-search-text')?.toLowerCase().includes('ragsieve')),
        };
      });
      assert.ok(search.matched >= 1 && search.matched < search.total, `${route} search did not narrow the library`);
      assert.equal(search.allMatch, true, `${route} search returned unrelated papers`);
    }
    if (route.includes('/blog/100-') || route.includes('/blog/117-')) {
      assert.equal(result.compactFacts, true);
      assert.equal(result.sameDateRow, true);
    }
    if (route.includes('/blog/100-')) {
      assert.equal(result.roleCards, 3);
      assert.equal(result.summaryPoints, 3);
      assert.ok(result.chapterCount >= 5, `${route} TOC chapter count: ${result.chapterCount}`);
      assert.equal(result.validChapterTargets, true, `${route} has broken TOC chapter anchor targets`);
      assert.ok(result.firstChapter && result.firstChapter.length > 0, `${route} first chapter title is missing`);
    }
    await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${route} overflows in dark mode`);
  }

  const pathBoundaries = PAPER_READING_PATHS.flatMap((readingPath) => {
    assert.ok(readingPath.slugs.length > 0, `${readingPath.id} has no reading entries`);
    const boundaryIndices = [...new Set([0, readingPath.slugs.length - 1])];
    return boundaryIndices.map((index) => ({
      pathId: readingPath.id,
      slug: readingPath.slugs[index],
      previous: readingPath.slugs[index - 1] ?? null,
      next: readingPath.slugs[index + 1] ?? null,
    }));
  });
  for (const prefix of ['', '/en']) {
    for (const boundary of pathBoundaries) {
      const route = `${prefix}/paper-reading/${boundary.slug}/`;
      const response = await page.goto(`${base}${route}`, { waitUntil: 'networkidle0' });
      assert.equal(response.status(), 200, route);
      const navigation = await page.evaluate(() => {
        const previous = document.querySelector('[data-paper-previous="path"]');
        const next = document.querySelector('.reading-path-next');
        const links = [...document.querySelectorAll('.reading-path-links a')];
        return {
          previous: previous?.getAttribute('href') ?? null,
          next: next?.getAttribute('href'),
          nextKind: next?.getAttribute('data-paper-next'),
          pathIds: links.map((link) => link.getAttribute('data-paper-path-link')),
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
          usableTargets: links.length > 0 && links.every((link) => {
            const rect = link.getBoundingClientRect();
            return rect.width >= 44 && rect.height >= 44 && rect.left >= 0 && rect.right <= innerWidth + 1;
          }),
        };
      });
      assert.equal(navigation.previous, boundary.previous ? `${prefix}/paper-reading/${boundary.previous}/` : null, `${route} previous link`);
      assert.equal(navigation.next, boundary.next ? `${prefix}/paper-reading/${boundary.next}/` : `${prefix}/paper-reading/#reading-paths`, `${route} next link`);
      assert.equal(navigation.nextKind, boundary.next ? 'path' : 'path-complete');
      assert.ok(navigation.pathIds.every((pathId) => pathId === boundary.pathId), `${route} links belong to another reading path`);
      assert.equal(navigation.overflow, false, `${route} overflows at 390px`);
      assert.equal(navigation.usableTargets, true, `${route} reading targets are clipped or too small`);
      for (const href of [navigation.previous, navigation.next].filter(Boolean)) {
        const destination = await fetch(`${base}${href}`);
        assert.equal(destination.status, 200, `${route} has a broken reading target: ${href}`);
      }
    }
  }

  await page.setViewport({ width: 1280, height: 850 });
  for (const route of [
    '/blog/100-gemini-3-8-flash-coding-agent-workflow/',
    '/blog/117-benchling-agentcore-multitenant-code-execution/',
    '/paper-reading/59-hype-hypothetical-prompt-embeddings/',
  ]) {
    await page.goto(`${base}${route}`, { waitUntil: 'networkidle0' });
    const widths = await page.evaluate(() => ({
      prose: document.querySelector('.article-content').getBoundingClientRect().width,
      header: document.querySelector('.article-header').getBoundingClientRect().width,
      table: document.querySelector('.article-content table')?.getBoundingClientRect().width,
    }));
    // The wide-prose token is 84ch; pixel width varies slightly with font metrics (e.g. ~794px).
    assert.ok(widths.prose >= 780 && widths.prose <= 900, `${route} prose width ${widths.prose}`);
    assert.ok(widths.header > widths.prose, `${route} masthead is not wider than prose`);
    if (widths.table) assert.ok(widths.table <= widths.prose + 1, `${route} table exceeds the prose column`);
  }

  for (const route of ['/search/', '/en/search/']) {
    await page.goto(`${base}${route}`, { waitUntil: 'networkidle0' });
    await page.type('#site-search-input', 'Benchling');
    await page.waitForFunction(() => document.querySelector('#site-search-results')?.textContent?.includes('Benchling'));
    assert.ok((await page.$eval('#site-search-results', (item) => item.textContent)).includes('Benchling'));
  }

  console.log('Mobile layout, article width, navigation, paper discovery, and search checks passed.');
} finally {
  await browser.close();
  server.close();
}
