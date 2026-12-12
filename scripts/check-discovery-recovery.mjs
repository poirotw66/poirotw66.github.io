import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import puppeteer from 'puppeteer-core';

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
    const body = await readFile(path);
    const compressed = path.endsWith('.json') && /gzip/.test(request.headers['accept-encoding'] ?? '');
    response.writeHead(200, { 'Content-Type': mime(path), ...(compressed ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' } : {}) });
    response.end(compressed ? gzipSync(body) : body);
  } catch {
    response.writeHead(404);
    response.end('Not found');
  }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));

const browser = await puppeteer.launch({ headless: true, executablePath: chrome, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const base = `http://127.0.0.1:${server.address().port}`;
const timings = [];

const setFilter = (page, selector, value, event = 'input') => page.$eval(selector, (control, newValue, eventName) => {
  control.value = newValue;
  control.dispatchEvent(new Event(eventName, { bubbles: true }));
}, value, event);

const archiveLinks = (page, selector) => page.$$eval(selector, (links) => links.map((link) => link.pathname));

const visiblePaperRows = '#paper-reading-list > li:not([style*="display: none"]) .blog-list-title a';
const paperPagination = '#paper-library .archive-pagination';
const paperSettled = (page) => page.waitForFunction(() => (
  document.querySelector('#paper-reading-list').getAttribute('aria-busy') === 'false'
));

async function assertPaperCounts(page, prefix, total, mode, expected) {
  const state = await page.evaluate(({ rows, pagination }) => ({
    count: document.querySelectorAll(rows).length,
    header: document.querySelector('#paper-reading-summary').textContent,
    footer: document.querySelector('#paper-list-status').textContent,
    pagination: getComputedStyle(document.querySelector(pagination)).display !== 'none',
    more: getComputedStyle(document.querySelector('#paper-list-more')).display !== 'none',
    retry: !document.querySelector('#paper-list-error').hidden,
  }), { rows: visiblePaperRows, pagination: paperPagination });
  const { count } = state;
  const en = prefix === '/en';
  if (expected !== undefined) assert.equal(count, expected);
  assert.equal(state.pagination, mode === 'browse');
  assert.equal(state.more, mode === 'browse' && count < total);
  assert.equal(state.retry, mode === 'partial');
  if (mode === 'browse') {
    assert.equal(state.header, en ? `${total} notes; ${count} shown` : `${total} 篇精讀，目前顯示 ${count} 篇`);
    assert.equal(state.footer, en ? `Showing ${count} of ${total} notes` : `已顯示 ${count} / ${total} 篇精讀`);
  } else {
    const results = en ? `${count} ${count === 1 ? 'result' : 'results'}` : `${count} 筆結果`;
    assert.ok(state.header.includes(results), state.header);
    assert.ok(state.footer.includes(results), state.footer);
  }
}

async function checkBlogSearch(prefix) {
  const page = await browser.newPage();
  const route = `${prefix}/blog/`;
  const rows = '#blog-list .blog-list-body > a';
  const query = '#blog-filter-query';
  const results = () => archiveLinks(page, rows);
  const settled = () => page.waitForFunction(() => !document.querySelector('#blog-list').hasAttribute('aria-busy'));
  let pageRequests = 0;
  await page.setRequestInterception(true);
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith(`${route}data/`)) pageRequests += 1;
    return url.origin === base ? request.continue() : request.abort();
  });
  try {
    await page.goto(`${base}${route}`, { waitUntil: 'networkidle0' });
    await page.waitForSelector('#blog-list-more:not([hidden])');
    const initial = await results();
    assert.equal(pageRequests, 0, `${route} must defer later pages`);
    await page.click('#blog-list-more');
    await settled();
    const next = await results();
    assert.equal(pageRequests, 1);
    assert.ok(next.length > initial.length);
    assert.deepEqual(next.slice(0, initial.length), initial);

    await setFilter(page, query, '評估　檢索增強');
    await settled();
    const ranked = await results();
    const titleMatch = `${route}84-trec-rag-2026-agent-first-evaluation/`;
    const tagMatch = `${route}101-unified-knowledge-graph-rag/`;
    assert.ok(ranked.includes(titleMatch) && ranked.includes(tagMatch));
    assert.ok(ranked.indexOf(titleMatch) < ranked.indexOf(tagMatch), `${route} must rank title matches above tag matches`);

    await setFilter(page, query, 'RAG evaluation');
    await settled();
    assert.deepEqual(await results(), ranked, `${route} must accept aliases in either query order`);

    await page.click('.blog-filter-more > summary');
    await page.click('#blog-filter-lane [data-lane="starter"]');
    await setFilter(page, '#blog-filter-category', 'Enterprise AI', 'change');
    await setFilter(page, '#blog-filter-tag', 'Evaluation', 'change');
    await settled();
    const filtered = await results();
    assert.equal(await page.$eval('#blog-filter-more-count', (count) => count.innerText), route.startsWith('/en/') ? '3 active' : '已啟用 3 項');
    assert.ok(filtered.includes(`${route}65-enterprise-rag-guide/`));
    assert.ok(filtered.length < ranked.length && filtered.every((href) => ranked.includes(href)));
    await page.click('#blog-filter-reset');
    assert.equal(await page.$eval('#blog-filter-more-count', (count) => count.hidden), true);
    assert.deepEqual(await results(), initial, `${route} must restore the initial archive order and limit`);
  } finally {
    await page.close();
  }
}

async function checkThemeStorage(prefix) {
  const cases = [
    { name: 'normal storage', stored: 'dark' },
    { name: 'denied storage', stored: 'warm', denyRead: true, denyWrite: true },
    { name: 'read-only warm preference', stored: 'warm', denyWrite: true },
    { name: 'read-only dark preference', stored: 'dark', denyWrite: true },
  ];
  for (const storage of cases) {
    const context = await browser.createBrowserContext();
    try {
      const page = await context.newPage();
      await page.setViewport({ width: 1280, height: 900 });
      await page.evaluateOnNewDocument(({ stored, denyRead, denyWrite }) => {
        localStorage.setItem('theme', stored);
        const getItem = Storage.prototype.getItem;
        const setItem = Storage.prototype.setItem;
        Storage.prototype.getItem = function (key) {
          if (key === 'theme' && denyRead) throw new DOMException('Storage denied', 'SecurityError');
          return getItem.call(this, key);
        };
        Storage.prototype.setItem = function (key, value) {
          if (key === 'theme' && denyWrite) throw new DOMException('Storage full', 'QuotaExceededError');
          return setItem.call(this, key, value);
        };
        document.addEventListener('site-theme-change', (event) => { window.themeTestEvent = event.detail.theme; });
      }, storage);
      await page.setRequestInterception(true);
      page.on('request', (request) => {
        if (request.url() === 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs') {
          return request.respond({
            status: 200,
            contentType: 'text/javascript',
            headers: { 'Access-Control-Allow-Origin': '*' },
            body: `let theme;
              export default {
                initialize(config) { theme = config.theme; window.themeTestConfig = theme; },
                render() {
                  window.themeTestRender = (window.themeTestRender ?? 0) + 1;
                  return Promise.resolve({ svg: '<svg viewBox="0 0 100 40" data-test-theme="' + theme + '" data-test-render="' + window.themeTestRender + '"><text x="0" y="20">Diagram</text></svg>' });
                }
              };`,
          });
        }
        return new URL(request.url()).origin === base ? request.continue() : request.abort();
      });
      await page.goto(`${base}${prefix}/blog/101-unified-knowledge-graph-rag/`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('.mermaid-rendered svg[data-test-theme]');
      const assertTheme = async (expected) => {
        const actual = await page.evaluate(() => ({
          theme: document.documentElement.dataset.theme,
          pressed: [...document.querySelectorAll('[data-theme-btn][aria-pressed="true"]')].map((button) => button.dataset.themeBtn),
          active: [...document.querySelectorAll('[data-theme-btn].theme-btn-active')].map((button) => button.dataset.themeBtn),
          event: window.themeTestEvent,
          configuredDiagramTheme: window.themeTestConfig,
          renderedDiagramThemes: [...document.querySelectorAll('.mermaid svg')].map((svg) => svg.dataset.testTheme),
        }));
        assert.deepEqual(actual, {
          theme: expected,
          pressed: [expected],
          active: [expected],
          event: expected,
          configuredDiagramTheme: expected === 'dark' ? 'dark' : 'base',
          renderedDiagramThemes: actual.renderedDiagramThemes.map(() => expected === 'dark' ? 'dark' : 'base'),
        }, `${prefix || '/'} ${storage.name} must apply ${expected} consistently`);
        assert.ok(actual.renderedDiagramThemes.length > 0, 'The article must render at least one diagram');
      };
      const initial = storage.denyRead ? 'warm' : storage.stored;
      await assertTheme(initial);
      for (const theme of [initial === 'dark' ? 'warm' : 'dark', initial]) {
        const previousRender = await page.evaluate(() => window.themeTestRender);
        await page.click(`[data-theme-btn="${theme}"]`);
        await page.waitForFunction((previous) => {
          const diagrams = [...document.querySelectorAll('.mermaid svg[data-test-render]')];
          return diagrams.length > 0 && diagrams.every((svg) => Number(svg.dataset.testRender) > previous);
        }, {}, previousRender);
        await assertTheme(theme);
      }
    } finally {
      await context.close();
    }
  }
}
try {
  for (const prefix of ['', '/en']) {
    await checkThemeStorage(prefix);
    await checkBlogSearch(prefix);
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844 });
    let failPage = true;
    let failEssence = true;
    let releasePage;
    const firstFailure = new Promise((resolve) => { releasePage = resolve; });
    const calls = new Map();
    await page.setRequestInterception(true);
    page.on('request', async (request) => {
      const url = new URL(request.url());
      if (url.pathname === `${prefix}/paper-reading/data/3.json`) {
        calls.set(url.pathname, (calls.get(url.pathname) ?? 0) + 1);
        if (failPage) {
          await firstFailure;
          return request.respond({ status: 404, contentType: 'application/json', body: '{}' });
        }
      } else if (/\/paper-reading\/data\/\d+\.json$/.test(url.pathname)) calls.set(url.pathname, (calls.get(url.pathname) ?? 0) + 1);
      if (url.pathname.includes('/data/essence/') && failEssence) return request.respond({ status: 500, body: '{}' });
      return url.origin === base ? request.continue() : request.abort();
    });
    const route = `${prefix}/paper-reading/`;
    const defaultSuffix = '?campaign=fixture#paper-library';
    await page.goto(`${base}${route}${defaultSuffix}`, { waitUntil: 'networkidle0' });
    const rows = '#paper-reading-list .blog-list-title a';
    const initial = await archiveLinks(page, rows);
    assert.equal(calls.size, 0, `${route} must defer later pages`);
    const total = await page.$eval('#paper-list-more', (el) => Number(el.dataset.totalCount));
    await assertPaperCounts(page, prefix, total, 'browse', initial.length);
    const started = performance.now();
    const initialHistory = await page.evaluate(() => history.length);
    await page.click('#paper-list-more');
    await page.type('#filter-query', 'RAGSieve');
    await page.waitForFunction(() => /Searching|搜尋中/.test(document.querySelector('#paper-reading-summary').textContent));
    await assertPaperCounts(page, prefix, total, 'searching');
    assert.equal(await page.evaluate(() => history.length), initialHistory + 1, 'One keyword edit should create one history entry');
    releasePage();
    await page.waitForFunction(() => document.querySelector('#paper-reading-list').getAttribute('aria-busy') === 'false' && !document.querySelector('#paper-list-error').hidden);
    const partial = await page.evaluate(() => ({
      count: document.querySelectorAll('[data-paper-reading-item="1"]').length,
      text: document.querySelector('#paper-reading-summary').textContent,
    }));
    assert.equal(partial.count, total - initial.length);
    assert.match(partial.text, /Partial results|部分結果/);
    await assertPaperCounts(page, prefix, total, 'partial');
    failPage = false;
    await page.click('#paper-list-retry');
    await paperSettled(page);
    assert.equal(await page.$$eval('[data-paper-reading-item="1"]', (els) => new Set(els.map((el) => el.querySelector('details').dataset.paperEssence)).size), total);
    assert.equal(calls.get(`${prefix}/paper-reading/data/3.json`), 2);
    for (const [url, count] of calls) if (!url.endsWith('/3.json')) assert.equal(count, 1, url);
    const finalText = await page.$eval('#paper-reading-summary', (el) => el.textContent);
    assert.match(finalText, /results? across|筆結果，已搜尋/);
    await assertPaperCounts(page, prefix, total, 'filtered');
    timings.push({ route: `${prefix}/paper-reading/`, searchAndFailedRetryMs: Math.round(performance.now() - started) });
    await setFilter(page, '#filter-query', '評估 檢索增強');
    const ranked = await archiveLinks(page, visiblePaperRows);
    const titleMatch = `${prefix}/paper-reading/70-rat-unified-bayesian-rag-evaluation/`;
    const tagMatch = `${prefix}/paper-reading/78-stale-document-poisoning/`;
    assert.ok(ranked.includes(titleMatch) && ranked.includes(tagMatch));
    assert.ok(ranked.indexOf(titleMatch) < ranked.indexOf(tagMatch), 'The original paper title must contribute to title relevance');
    await setFilter(page, '#filter-query', 'RAG evaluation');
    assert.deepEqual(await archiveLinks(page, visiblePaperRows), ranked);
    await page.click('#paper-filter-toggle');
    await setFilter(page, '#filter-field', 'Information Retrieval', 'change');
    await setFilter(page, '#filter-difficulty', 'advanced', 'change');
    await setFilter(page, '#filter-year', '2026', 'change');
    await setFilter(page, '#filter-query', '檢索增強 RAGSieve');
    const filtered = await archiveLinks(page, visiblePaperRows);
    assert.ok(filtered.includes(`${route}55-ragsieve-rag-poison-detection/`));
    assert.ok(await page.$$eval(visiblePaperRows, (links) => links.every((link) => {
      const { field, difficulty, year } = link.closest('li').dataset;
      return field === 'Information Retrieval' && difficulty === 'advanced' && year === '2026';
    })));
    await assertPaperCounts(page, prefix, total, 'filtered', filtered.length);
    const sharedUrl = new URL(page.url());
    assert.deepEqual(Object.fromEntries(sharedUrl.searchParams), {
      campaign: 'fixture', q: '檢索增強 RAGSieve', field: 'Information Retrieval', difficulty: 'advanced', year: '2026',
    });
    assert.equal(sharedUrl.hash, '#paper-library');
    await page.click('#filter-reset');
    assert.equal(page.url(), `${base}${route}${defaultSuffix}`);
    await assertPaperCounts(page, prefix, total, 'browse', initial.length * 2);
    const browsed = await archiveLinks(page, visiblePaperRows);
    assert.deepEqual(browsed.slice(0, initial.length), initial, 'Reset must restore the chronological browse order');
    await page.goBack();
    await paperSettled(page);
    assert.equal(page.url(), sharedUrl.href);
    assert.deepEqual(await archiveLinks(page, visiblePaperRows), filtered);
    assert.deepEqual(await page.$$eval('#filter-query, #filter-field, #filter-difficulty, #filter-year', (controls) => controls.map((control) => control.value)), [
      '檢索增強 RAGSieve', 'Information Retrieval', 'advanced', '2026',
    ]);
    await page.goForward();
    await paperSettled(page);
    assert.equal(page.url(), `${base}${route}${defaultSuffix}`);
    assert.deepEqual(await archiveLinks(page, visiblePaperRows), browsed);
    await page.click('#paper-list-more');
    await paperSettled(page);
    await assertPaperCounts(page, prefix, total, 'browse', initial.length * 3);
    assert.equal(calls.get(`${route}data/3.json`), 2, 'Browse should reuse pages loaded by the filter');
    await page.click('.paper-essence summary');
    await page.waitForSelector('[data-essence-error]');
    failEssence = false;
    await page.click('.paper-essence summary');
    await page.click('.paper-essence summary');
    await page.waitForSelector('.paper-essence dl');
    assert.equal(await page.$$eval('[data-essence-error]', (els) => els.length), 0);
    const requests = [...calls.values()].reduce((sum, value) => sum + value, 0);
    await page.type('#filter-query', 'no-match-zzzz');
    await page.waitForFunction(() => /0 result|0 筆/.test(document.querySelector('#paper-reading-summary').textContent));
    await assertPaperCounts(page, prefix, total, 'filtered', 0);
    assert.equal([...calls.values()].reduce((sum, value) => sum + value, 0), requests);

    await page.goto(sharedUrl.href, { waitUntil: 'networkidle0' });
    assert.match(await page.$eval('#paper-filter-toggle', button => button.innerText), /3/);
    await assertPaperCounts(page, prefix, total, 'filtered', filtered.length);
    assert.deepEqual(await archiveLinks(page, visiblePaperRows), filtered);
    await page.reload({ waitUntil: 'networkidle0' });
    assert.deepEqual(await archiveLinks(page, visiblePaperRows), filtered);
    const alternate = `${prefix ? '' : '/en'}/paper-reading/`;
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle0' }),
      page.click(`.lang-switcher a[href^="${alternate}?"]`),
    ]);
    assert.equal(page.url(), `${base}${alternate}${sharedUrl.search}${sharedUrl.hash}`);
    assert.ok((await archiveLinks(page, visiblePaperRows)).includes(`${alternate}55-ragsieve-rag-poison-detection/`));

    const callsBeforeInvalid = [...calls.values()].reduce((sum, count) => sum + count, 0);
    await page.goto(`${base}${route}?q=%20&field=unknown&difficulty=none&year=9999&campaign=fixture#paper-library`, { waitUntil: 'networkidle0' });
    assert.equal(page.url(), `${base}${route}${defaultSuffix}`);
    await assertPaperCounts(page, prefix, total, 'browse', initial.length);
    assert.equal([...calls.values()].reduce((sum, count) => sum + count, 0), callsBeforeInvalid, 'Invalid filters should leave the default archive lazy');

    await page.setJavaScriptEnabled(false);
    await page.goto(sharedUrl.href, { waitUntil: 'networkidle0' });
    assert.equal(await page.$eval('#filter-query', (el) => el.getBoundingClientRect().height), 0);
    assert.equal(await page.$eval('#paper-filter-toggle', (el) => el.getBoundingClientRect().height), 0);
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle0' }),
      page.click(`${paperPagination} a[rel="next"]`),
    ]);
    assert.equal(page.url(), `${base}${route}page/2/`);
    assert.equal((await archiveLinks(page, rows)).length, initial.length);
    await page.close();
    const search = await browser.newPage();
    let failSearch = true;
    let searchRequests = 0;
    await search.setRequestInterception(true);
    search.on('request', (request) => {
      if (new URL(request.url()).pathname === `${prefix}/search/data.json`) {
        searchRequests += 1;
        if (failSearch) return request.respond({ status: 500, contentType: 'application/json', body: '{}' });
      }
      return request.continue();
    });
    await search.goto(`${base}${prefix}/search/`, { waitUntil: 'networkidle0' });
    await search.type('#site-search-input', 'B');
    await search.waitForFunction(() => /temporarily unavailable|暫時無法使用/.test(document.querySelector('#site-search-summary').textContent));
    failSearch = false;
    const searchStarted = performance.now();
    await search.type('#site-search-input', 'enchling');
    await search.waitForFunction(() => document.querySelector('#site-search-results').textContent.includes('Benchling'));
    assert.equal(searchRequests, 2);
    timings.push({ route: `${prefix}/search/`, compactSearchRetryMs: Math.round(performance.now() - searchStarted) });
    await search.close();
    const coldContext = await browser.createBrowserContext();
    const cold = await coldContext.newPage();
    await cold.goto(`${base}${prefix}/search/`, { waitUntil: 'networkidle0' });
    const coldStarted = performance.now();
    await cold.type('#site-search-input', 'Benchling');
    await cold.waitForFunction(() => document.querySelector('#site-search-results').textContent.includes('Benchling'));
    const transfer = await cold.evaluate(() => {
      const entry = performance.getEntriesByType('resource').find((item) => item.name.endsWith('/search/data.json'));
      return { encodedBodyBytes: entry.encodedBodySize, decodedBodyBytes: entry.decodedBodySize, transferBytes: entry.transferSize };
    });
    assert.ok(transfer.encodedBodyBytes < transfer.decodedBodyBytes);
    assert.ok(transfer.transferBytes > 0, 'Cold search must transfer data over the test server');
    timings.push({ route: `${prefix}/search/`, coldFirstSearchMs: Math.round(performance.now() - coldStarted), localGzipTransfer: transfer });
    await coldContext.close();
  }
  console.log('Bilingual browser checks passed for archive relevance, filters, URL state, pagination, lazy loading, retries, paper summaries, and theme consistency when storage is unavailable.');
  console.log(JSON.stringify(timings));
} finally {
  await browser.close();
  await new Promise((done) => server.close(done));
}
