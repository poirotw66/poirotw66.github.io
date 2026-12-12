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
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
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

async function checkArticleChapterPicker(page, route) {
  const inline = '.article-toc--mobile';
  const button = '.article-chapter-picker-button';
  const panel = '#article-chapters';
  await page.setViewport({ width: 320, height: 568, hasTouch: true, isMobile: true });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  // Switching to touch emulation can reload the document. Stabilize the text
  // layout and keep the tap target clear of the sticky navigation.
  await page.evaluate(() => document.fonts.ready);
  await page.$eval(`${inline} summary`, (summary) => summary.scrollIntoView({ block: 'center', behavior: 'instant' }));
  assert.equal(await page.$eval(button, (element) => element.getBoundingClientRect().width), 0, `${route} shows the picker before reaching the article`);
  await page.tap(`${inline} summary`);
  await page.waitForSelector(`${inline} details[open]`);
  assert.equal(await page.$eval(`${inline} details`, (details) => details.open), true, `${route} inline TOC cannot be opened`);
  await page.tap(`${inline} summary`);
  await page.waitForSelector(`${inline} details:not([open])`);

  const chapters = await page.$$eval(`${panel} a`, (links) => links.map((link) => decodeURIComponent(link.hash.slice(1))));
  const current = chapters.at(-1);
  await page.evaluate((id) => {
    const heading = document.getElementById(id);
    const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    window.scrollTo({ top: heading.getBoundingClientRect().top + window.scrollY - offset, behavior: 'instant' });
  }, current);
  await page.waitForSelector(button, { visible: true });
  const header = await page.$eval('.nav-inner', (nav) => Array.from(nav.querySelectorAll('.nav-logo img, .article-chapter-picker-button, .theme-btn, .lang-switcher a, .nav-menu-toggle'))
    .map((control) => {
      const { left, right, width } = control.getBoundingClientRect();
      return { left, right, width };
    }).filter((rect) => rect.width > 0));
  assert.equal(header.length, 5, `${route} has a missing mobile header action`);
  assert.ok(header.every((rect, i) => rect.left >= (i ? header[i - 1].right - 1 : 0) && rect.right <= 320), `${route} has overlapping or clipped header actions`);
  assert.equal(await page.$eval(button, (element) => element.textContent.trim()), route.startsWith('/en/') ? 'Chapters' : '章節');

  await page.$eval(button, (element) => element.focus({ preventScroll: true }));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.activeElement.matches('#article-chapters [aria-current="location"]'));
  const active = await page.$eval(`${panel} [aria-current="location"]`, (link) => {
    const row = link.getBoundingClientRect();
    const panel = link.closest('[popover]').getBoundingClientRect();
    return { id: decodeURIComponent(link.hash.slice(1)), visible: row.top >= panel.top && row.bottom <= panel.bottom };
  });
  assert.deepEqual(active, { id: current, visible: true }, `${route} does not reveal the current chapter when opened`);
  await page.keyboard.press('Escape');
  assert.equal(await page.$eval(panel, (element) => element.matches(':popover-open')), false);
  assert.equal(await page.$eval(button, (element) => element === document.activeElement), true);

  await page.tap(button);
  await page.waitForSelector(`${panel}:popover-open`);
  await page.tap(`${panel} li:nth-child(2) a`);
  const destination = await page.evaluate((id) => ({
    hash: decodeURIComponent(location.hash),
    focused: document.activeElement.id,
    open: document.querySelector('#article-chapters').matches(':popover-open'),
    top: document.getElementById(id).getBoundingClientRect().top,
    headerBottom: document.querySelector('.nav').getBoundingClientRect().bottom,
  }), chapters[1]);
  assert.equal(destination.hash, `#${chapters[1]}`);
  assert.equal(destination.focused, chapters[1]);
  assert.equal(destination.open, false);
  assert.ok(destination.top >= destination.headerBottom && destination.top < destination.headerBottom + 80, `${route} chapter jump missed the reading position`);

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForSelector(button, { hidden: true });
  await page.emulateMediaFeatures([]);
  await page.setViewport({ width: 390, height: 844 });
}

try {
  for (const prefix of ['', '/en']) {
    const route = prefix + '/learn/';
    await page.setViewport({ width: 320, height: 568 });
    const response = await page.goto(base + route, { waitUntil: 'load' });
    assert.equal(response.status(), 200, route);
    const paths = await page.$$eval('#paths a', links => links.map(link =>
      Array.from(document.querySelectorAll(link.hash + ' ol a'), step => step.pathname)));
    assert.equal(paths.length, 4);
    for (const steps of paths) {
      assert.equal(steps.length, 4);
      assert.ok(steps.every(path => path.startsWith('/en/') === Boolean(prefix)), route);
      assert.ok(steps.some(path => path.startsWith(prefix + '/paper-reading/')), route);
      assert.ok(steps.at(-1).startsWith(prefix + '/projects/'), route);
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route);

    const projects = prefix + '/projects/';
    await page.goto(base + projects + '?topic=rag', { waitUntil: 'load' });
    assert.equal(await page.$eval('[data-filter="rag"]', el => el.getAttribute('aria-pressed')), 'true');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), projects);
    const shown = await page.$$eval('[data-topics]', cards => cards.filter(card => card.offsetHeight).map(card => card.dataset.topics));
    assert.ok(shown.length && shown.every(tags => tags.split(' ').includes('rag')));
    await page.click('[data-filter="all"]');
    assert.equal(await page.$$eval('#recent [data-topics]', cards => cards.filter(card => card.offsetHeight).length), 2);
    await page.goto(base + prefix + '/blog/decisions/', { waitUntil: 'load' });
    assert.ok(await page.$$eval('.decisions li', items => items.length >= 4));
    for (const slug of ['agentic-rag', 'agentic-ai-platform', 'ocr-automation']) {
      await page.goto(base + projects + slug + '/', { waitUntil: 'load' });
      const scenarios = await page.$$('.scenarios input');
      assert.ok(scenarios.length >= 2, slug);
      for (const choice of scenarios) {
        await choice.click();
        const visible = await page.$$eval('.scenarios .trace', traces => traces.filter(trace => trace.offsetHeight).map(trace => trace.id));
        assert.deepEqual(visible, [await choice.evaluate(input => input.getAttribute('aria-controls'))], slug);
      }
    }
  }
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

      const picksLink = '.blog-picks-link';
      const picksDestination = '#blog-picks';
      await page.setViewport({ width: 320, height: 568, hasTouch: true, isMobile: true });
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      const entry = await page.$eval(picksLink, (link) => {
        const { top, bottom, height } = link.getBoundingClientRect();
        const labelRange = document.createRange();
        labelRange.selectNodeContents(link);
        return {
          visible: top >= 0 && bottom <= innerHeight && height >= 44,
          label: link.textContent.trim(),
          clearOfStatus: labelRange.getBoundingClientRect().bottom <= document.getElementById('blog-filter-summary').getBoundingClientRect().top,
        };
      });
      assert.ok(entry.visible, `${route} should show a 44px touch target for starter picks`);
      assert.equal(entry.label, route.startsWith('/en/') ? 'Starter picks' : '第一次來？看精選');
      assert.ok(entry.clearOfStatus, `${route} should keep the starter picks label above the article count`);
      await page.$eval(picksLink, (link) => link.focus({ preventScroll: true }));
      await page.keyboard.press('Enter');
      await page.waitForFunction((id) => location.hash === id && document.activeElement.matches(id), {}, picksDestination);
      const picks = await page.$$eval('.blog-lane-nav-recent a', (links) => links.map((link) => ({
        href: link.pathname,
        shown: link.getBoundingClientRect().height > 0,
      })));
      assert.ok(picks.length > 0 && picks.every(({ href, shown }) => shown && href.startsWith(route)), `${route} should reveal localized starter articles in each reading path`);
      assert.ok(await page.$eval(picksDestination, (heading) => {
        const top = heading.getBoundingClientRect().top;
        return top >= document.querySelector('.nav').getBoundingClientRect().bottom && top < innerHeight;
      }), `${route} should scroll to the starter picks heading beneath the sticky navigation`);
      await page.keyboard.press('Tab');
      assert.ok(await page.$eval(picksDestination, (heading) => heading.closest('details').contains(document.activeElement)));
      await page.goBack();
      await page.waitForFunction((link) => !location.hash && document.activeElement.matches(link) && scrollY === 0, {}, picksLink);

      await page.setJavaScriptEnabled(false);
      try {
        await page.reload();
        await page.tap(picksLink);
        assert.ok(await page.$eval(picksDestination, (heading) => location.hash === `#${heading.id}` && heading.closest('details').open), `${route} should reveal starter picks with JavaScript disabled`);
      } finally {
        await page.setJavaScriptEnabled(true);
        await page.setViewport({ width: 390, height: 844 });
        await page.emulateMediaFeatures([]);
        await page.goto(`${base}${route}`);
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
      assert.ok(await page.$eval('#paper-reading-list .blog-list-thumb-img', image =>
        image.getBoundingClientRect().width >= 96), `${route} thumbnail is too small for its grid column`);
      assert.ok(result.pathTargets.length > 0, `${route} has reading-path links`);
      for (const target of result.pathTargets) assert.ok(target.width >= 24 && target.height >= 24, `${route} reading-path target too small: ${JSON.stringify(target)}`);
      const firstTitle = await page.$eval('#paper-reading-list .blog-list-title', (title) => {
        const { top, bottom, height } = title.getBoundingClientRect();
        return height > 0 && top >= 0 && bottom <= innerHeight;
      });
      assert.ok(firstTitle, `${route} first paper title falls outside the first viewport`);
      const toggle = '#paper-filter-toggle';
      const filters = '#paper-reading-filters';
      await page.waitForSelector(filters, { hidden: true });
      await page.click(toggle);
      await page.waitForSelector(filters, { visible: true });
      await page.select('#filter-difficulty', 'advanced');
      await page.click(toggle);
      await page.waitForSelector(filters, { hidden: true });
      assert.match(await page.$eval(toggle, button => button.innerText), /1/);
      await page.click(toggle);
      await page.click('#filter-reset');
      assert.equal(await page.$eval('#paper-filter-count', count => count.textContent), '');
      await page.click(toggle);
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
      await checkArticleChapterPicker(page, route);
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
      chapterPicker: Boolean(document.querySelector('.article-chapter-picker-button')?.getBoundingClientRect().width),
    }));
    // The wide-prose token is 84ch; pixel width varies slightly with font metrics (e.g. ~794px).
    assert.ok(widths.prose >= 780 && widths.prose <= 900, `${route} prose width ${widths.prose}`);
    assert.ok(widths.header > widths.prose, `${route} masthead is not wider than prose`);
    assert.equal(widths.chapterPicker, false, `${route} mobile chapter control appears on desktop`);
    if (widths.table) assert.ok(widths.table <= widths.prose + 1, `${route} table exceeds the prose column`);
  }

  for (const route of ['/search/', '/en/search/']) {
    await page.goto(`${base}${route}`, { waitUntil: 'networkidle0' });
    await page.type('#site-search-input', 'Benchling');
    await page.waitForFunction(() => document.querySelector('#site-search-results')?.textContent?.includes('Benchling'));
    assert.ok((await page.$eval('#site-search-results', (item) => item.textContent)).includes('Benchling'));
  }

  for (const prefix of ['', '/en']) {
    await page.setViewport({ width: 320, height: 568 });
    await page.goto(`${base}${prefix}/blog/tag/ai-agent/`);
    const picks = await page.$$eval('.tag-reading-paths li', (cards) => cards.map((card) => ({
      path: card.querySelector('a').pathname,
      visible: card.getBoundingClientRect().width > 0 && card.getBoundingClientRect().right <= window.innerWidth,
      minutes: /\d/.test(card.querySelector('span').textContent),
    })));
    const archiveLinks = await page.$$eval('.blog-list li > a', (links) => links.map((link) => link.pathname));
    assert.equal(new Set(picks.map((pick) => pick.path)).size, 3, 'the AI Agent tag should offer three distinct starting points');
    assert.ok(picks.every((pick) => pick.visible && pick.minutes && pick.path.startsWith(`${prefix}/blog/`) && archiveLinks.includes(pick.path)));

    for (const slug of [
      '156-antigravity-swarm-codex-parallel-agents',
      '39-enterprise-agentic-ai-governance',
      '64-ai-agent-guide',
      '65-enterprise-rag-guide',
    ]) {
      const route = `${prefix}/blog/${slug}/`;
      await page.goto(base + route);
      await page.evaluate(() => document.fonts.ready);
      const answer = await page.$eval('.article-mobile-lead', (lead) => {
        const title = document.querySelector('main h1').getBoundingClientRect();
        const bounds = lead.getBoundingClientRect();
        const facts = document.querySelector('.article-facts').getBoundingClientRect();
        return {
          text: lead.textContent.trim(),
          inFirstScreen: bounds.height > 0 && bounds.top >= title.bottom - 1
            && bounds.bottom <= Math.min(innerHeight, facts.top + 1),
        };
      });
      if (slug.startsWith('156-')) assert.match(answer.text, /Codex/i);
      assert.ok(answer.text && answer.inFirstScreen, `${route} must show the full answer below the mobile title`);
    }

    await page.goto(`${base}${prefix}/blog/152-pstack-poteto-mode-usage-guide/`);
    const revision = '.article-revision';
    await page.focus(`${revision} summary`);
    await page.keyboard.press('Enter');
    const targets = await page.$$eval(`${revision} a`, (links) => links.map((link) => {
      const heading = document.getElementById(decodeURIComponent(link.hash.slice(1)));
      return heading && link.textContent.trim() === heading.textContent.trim();
    }));
    assert.deepEqual(targets, [true, true], 'the PSTACK revision should link to both updated comparison sections');
    await page.click(`${revision} a`);
    await page.waitForFunction(() => {
      const id = decodeURIComponent(location.hash.slice(1));
      const heading = document.getElementById(id);
      return heading && heading.getBoundingClientRect().top >= document.querySelector('.nav').getBoundingClientRect().bottom - 1
        && heading.getBoundingClientRect().top < innerHeight / 2;
    });
    const comparisons = await page.$$eval('.article-content table', (tables) => tables.map((table) => {
      const cards = [...table.nextElementSibling.querySelectorAll('.role-comparison-card')];
      const rows = [...table.tBodies[0].rows];
      const headers = [...table.tHead.rows[0].cells].slice(1);
      return table.getBoundingClientRect().width === 0 && cards.length === rows.length && rows.every((row, i) => {
        const card = cards[i];
        return Math.abs(card.getBoundingClientRect().width - card.parentElement.clientWidth) <= 1
          && card.getBoundingClientRect().width > 0 && card.scrollWidth <= card.clientWidth + 1
          && card.querySelector('.role-comparison-card-title').textContent === row.cells[0].textContent
          && headers.every((header, j) => {
            const label = card.querySelectorAll('dt')[j];
            return label?.textContent === header.textContent && label.nextElementSibling.textContent === row.cells[j + 1].textContent;
          });
      });
    }));
    assert.deepEqual(comparisons, [true, true], `${prefix}/blog/152 mobile rows must preserve both comparison tables`);

    await page.goto(`${base}${prefix}/blog/154-gemini-decisions-api/`);
    const slider = '[data-decisions-threshold] input[type="range"]';
    await page.waitForSelector(slider, { visible: true });
    const result = () => page.$eval('[data-threshold-outcome]', (el) => el.textContent.trim());
    const review = prefix ? 'Send to human review' : '轉人工覆核';
    assert.equal(await page.$eval(slider, (el) => el.valueAsNumber), 0.85);
    assert.equal(await result(), review);
    await page.focus(slider);
    for (let value = 85; value > 78; value--) await page.keyboard.press('ArrowLeft');
    assert.match(await result(), /network/, 'a score equal to the threshold should pass');
    await page.keyboard.press('ArrowRight');
    assert.equal(await result(), review, 'a queue score below the threshold requires review');
  }

  console.log('Mobile layout, article navigation, comparisons, threshold exercise, paper discovery, and search checks passed.');
} finally {
  await browser.close();
  server.close();
}
