import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { preview } from 'astro';
import puppeteer from 'puppeteer-core';

const chrome = [
  process.env.CHROME_PATH, process.env.LHCI_CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome-stable', '/usr/bin/google-chrome', '/usr/bin/chromium-browser',
  '/usr/bin/chromium', '/snap/bin/chromium',
].find(path => path && existsSync(path));
assert.ok(chrome, 'Install Chrome or set CHROME_PATH');
const server = await preview({ server: { host: '127.0.0.1', port: 0, open: false }, logLevel: 'error' });
const base = 'http://127.0.0.1:' + server.port;
let browser;
try {
  browser = await puppeteer.launch({ headless: true, executablePath: chrome });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.setRequestInterception(true);
  page.on('request', req => req.url().startsWith(base + '/') || req.url().startsWith('data:') ? req.continue() : req.abort());
  const visible = '.replay [data-result]:not([hidden])';
  const result = () => page.$eval(visible, el => el.dataset.result);
  for (const prefix of ['', '/en']) {
    for (const slug of ['agentic-rag', 'teams-agent', 'teams-backoffice']) {
      const path = prefix + '/projects/' + slug + '/';
      await page.setViewport({ width: 320, height: 700 });
      const response = await page.goto(base + path, { waitUntil: 'load' });
      assert.equal(response.status(), 200, path);
      await page.waitForSelector('#case-replay');
      await page.evaluate(() => document.fonts.ready);
      if (slug === 'agentic-rag') {
        await page.waitForFunction(() => {
          const panels = Array.from(document.querySelectorAll('.article-content :is(table, .case-architecture)'));
          const overflowing = panels.filter(node => node.scrollWidth > node.clientWidth);
          return overflowing.length > 0 && overflowing.every(node => node.tabIndex === 0);
        }, { timeout: 3000 });
      }
      for (const id of ['case-replay', 'case-tradeoffs', 'case-timeline']) {
        assert.equal(await page.$$eval('#' + id, items => items.length), 1, path + id);
      }
      await page.focus('.replay input[name=stage]');
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.$eval('#stage-1', note => note.offsetHeight > 0), true);
      assert.equal(await page.$eval('#stage-0', note => note.offsetHeight), 0);
      const options = await page.$$eval('#replay-select option', opts => opts.map(o => o.value));
      await page.click('.replay .report summary');
      assert.equal(await page.$$eval('.replay .report > div', rows => rows.length), options.length);
      for (const key of options) {
        await page.select('#replay-select', key);
        assert.equal(await result(), key === 'form' ? 'verified' : key);
        if (slug === 'teams-agent') {
          assert.ok((await page.$eval(visible + ' small:last-of-type', el => el.textContent)).endsWith(key === 'created' ? '1' : '0'));
        }
        assert.ok(await page.$eval('.replay', el => el.scrollWidth <= el.clientWidth + 1), path + ' overflow in ' + key);
      }
      if (slug === 'teams-agent') {
        for (const decision of ['created', 'cancelled']) {
          await page.select('#replay-select', 'confirm');
          await page.click('[data-answer=' + decision + ']');
          assert.equal(await result(), decision);
          assert.equal(new URL(page.url()).searchParams.get('replay'), decision);
        }
      }
      await page.setViewport({ width: 1280, height: 840 });
      await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
      await page.click('.replay .map label:last-of-type');
      assert.ok(await page.$eval('#stage-3', el => el.offsetHeight > 0));
      await page.select('#replay-select', 'index');
      const href = await page.$eval(visible + ' a', el => el.getAttribute('href'));
      assert.equal(href, prefix + '/projects/' + (slug === 'teams-agent' ? 'teams-backoffice' : 'teams-agent') + '/?replay=index#case-replay');
      await page.goto(base + href, { waitUntil: 'load' });
      await page.waitForSelector('.replay [data-result=index]:not([hidden])');
      assert.equal(await result(), 'index', 'preserve stale-index fixture across projects');
    }
  }
  assert.deepEqual(errors, []);
  console.log('Passed architecture, replay, handoff, and cross-project checks in both languages.');
} finally {
  await browser?.close();
  await server?.stop();
}
