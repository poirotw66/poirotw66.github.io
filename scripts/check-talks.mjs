import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { preview } from 'astro';
import puppeteer from 'puppeteer-core';

const chrome = [
  process.env.CHROME_PATH,
  process.env.LHCI_CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
  '/snap/bin/chromium',
].find((path) => path && existsSync(path));
assert.ok(chrome, 'Install Chrome or set CHROME_PATH');
const server = await preview({ server: { host: '127.0.0.1', port: 0, open: false }, logLevel: 'error' });
const base = 'http://127.0.0.1:' + server.port;
let browser;
try {
  browser = await puppeteer.launch({ headless: true, executablePath: chrome });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.setRequestInterception(true);
  page.on('request', (req) =>
    req.url().startsWith(base + '/') || req.url().startsWith('data:') ? req.continue() : req.abort(),
  );
  await page.setViewport({ width: 320, height: 568 });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  async function next() {
    await page.keyboard.press('ArrowRight');
    await page.waitForSelector('.stage');
  }
  const click = (n) => page.$$eval('.stage button', (buttons, i) => buttons[i].click(), n);
  const value = (selector) => page.$eval(selector, (el) => el.textContent);
  for (const prefix of ['', '/en']) {
    await page.goto(base + prefix + '/lab/');
    for (const id of ['ocr', 'rag', 'line']) {
      const path = prefix + '/slides/' + id + '/';
      assert.ok(await page.$('a[href="' + path + '"]'), path);
    }
    for (const id of ['ocr', 'rag', 'line']) {
      const path = prefix + '/slides/' + id + '/';
      await page.goto(base + path);
      await page.waitForSelector('.stage', { timeout: 5000 });
      const article = await page.$eval('.player a', (a) => a.href);
      for (let i = 0; i < 4; i++) {
        if (i) await next();
        assert.match(await value('footer'), new RegExp(i + 1 + ' / 4'));
        assert.ok(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          path + i,
        );
        if (id === 'ocr') {
          await click([0, 1, 2, 2][i]);
          if (i === 0) assert.ok(await page.$('.scan'));
          if (i === 2) assert.match(await value('pre'), /receivedAmount/);
          if (i === 1 || i === 3) assert.match(await value('pre'), /300/);
          if (i === 3) {
            await click(4);
            assert.match(await value('pre'), /500/);
          }
        }
        if (id === 'rag') {
          await click(1);
          if (i === 1) await click(3);
          if (i === 1 || i === 2) assert.doesNotMatch(await value('.flow'), /FAQ/);
          if (i === 2) {
            await page.$eval('textarea', (input) => input.select());
            await page.keyboard.type('How to reset my password?');
            await page.keyboard.press('ArrowLeft');
            assert.match(await value('.flow'), /FAQ/);
            await page.focus('main');
          }
          if (i === 3) assert.match(await value('.metric'), /0.644/);
        }
        if (id === 'line') {
          await click([1, 2, 4, 4][i]);
          if (i === 2 || i === 3) assert.equal((await page.$$('.bubble')).length, i === 2 ? 5 : 1);
        }
      }
      await page.goto(article);
      assert.ok(await page.$('a[href="' + path + '"]'), article);
    }
  }
  await page.setViewport({ width: 1280, height: 720 });
  await page.evaluate(() => localStorage.setItem('theme', 'dark'));
  await page.goto(base + '/slides/ocr/#2');
  await page.waitForSelector('.stage');
  assert.match(await value('footer'), /2 \/ 4/);
  const background = () => page.$eval('.talk', (el) => getComputedStyle(el).backgroundColor);
  const dark = await background();
  await page.click('.player nav button');
  assert.notEqual(await background(), dark);
  if (await page.evaluate(() => document.fullscreenEnabled)) {
    await page.click('.player nav button:nth-child(3)');
    await page.waitForFunction(() => !!document.fullscreenElement);
    await page.evaluate(() => document.exitFullscreen());
  }
  await page.keyboard.press('ArrowLeft');
  assert.match(await value('footer'), /1 \/ 4/);
  assert.deepEqual(errors, []);
  console.log('Both locales passed: Lab and article links, 24 slides, keyboard, controls and 320px layout.');
} finally {
  await browser?.close();
  await server.stop();
}
