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
  await page.setViewport({ width: 320, height: 568 });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  const press = async (selector, key) => {
    await page.focus(selector);
    await page.keyboard.press(key);
  };
  const replace = async (name, value) => {
    const selector = 'form[data-tool] [name="' + name + '"]';
    await page.$eval(selector, input => { input.focus(); input.select(); });
    await page.keyboard.type(value);
  };
  const rows = id => page.$$eval('#' + id + ' .metric strong', items => items.map(x => x.textContent));
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  for (const prefix of ['', '/en']) {
    const route = base + prefix + '/lab/ai/';
    const response = await page.goto(route, { waitUntil: 'load' });
    assert.equal(response.status(), 200);
    await page.evaluate(async () => {
      await document.fonts.ready;
      window.labActions = [];
      document.addEventListener('blossom:metric', event => {
        if (event.detail.event === 'lab_experiment') window.labActions.push(event.detail);
      });
    });
    assert.ok(await fits(), route);
    assert.equal(await page.$$eval('#retrieval .hit', hits => hits.length), 3);
    await press('#retrieval [name=chunk]', 'End');
    assert.match((await rows('retrieval'))[0], /\/ 4$/);
    await press('#retrieval [name=threshold]', 'End');
    assert.equal(await page.$$eval('#retrieval .hit', hits => hits.length), 0);
    await press('#retrieval button[type=reset]', 'Enter');
    await page.waitForFunction(() => document.querySelectorAll('#retrieval .hit').length === 3);
    await press('.ai-lab nav a[href="#routing"]', 'Enter');
    assert.equal(new URL(page.url()).hash, '#routing');
    assert.equal((await rows('routing'))[0], '2');
    await replace('message', 'Unknown');
    assert.equal((await rows('routing'))[0], '0');
    await press('#routing [data-message]', 'Enter');
    assert.equal((await rows('routing'))[0], '1');
    assert.equal((await rows('evaluation'))[2], '98%');
    await replace('credit', '25');
    assert.equal((await rows('evaluation'))[2], '97%');
    await replace('ranking', 'B A | B');
    assert.equal((await rows('evaluation')).at(-1), '1.000');
    await replace('ranking', 'B B | B');
    assert.equal((await rows('evaluation')).length, 3);
    await replace('requests', '0');
    assert.equal((await rows('cost'))[0], '$0.00');
    await replace('cached', '101');
    assert.equal((await rows('cost')).length, 0);
    await replace('cached', '50');
    assert.equal((await rows('cost')).length, 9);
    const firstDoc = id => page.$eval('#' + id + ' .hit .metric span', element => element.textContent.split(' · ')[1]);
    assert.equal(await firstDoc('vector'), 'B');
    await press('#vector [name=x]', 'Home');
    await press('#vector [name=y]', 'Home');
    assert.equal(await page.$$eval('#vector .hit', hits => hits.length), 0);
    await press('#vector [data-coordinates="10,1"]', 'Enter');
    assert.equal(await firstDoc('vector'), 'C');
    assert.equal(await firstDoc('hybrid'), 'B');
    await press('#hybrid [name=words]', 'End');
    assert.equal(await firstDoc('hybrid'), 'A');
    assert.equal(await firstDoc('reranker'), 'B');
    await press('#reranker [name=pool]', 'Home');
    assert.equal(await firstDoc('reranker'), 'A');
    assert.equal((await rows('context'))[1], '128 / 1024');
    await page.select('#context [name=priority]', 'history');
    assert.equal((await rows('context'))[1], '1024 / 1024');
    await press('#context [name=capacity]', 'Home');
    await press('#context [name=reserve]', 'End');
    assert.deepEqual(await rows('context'), []);
    const active = () => page.$eval('#workflow [aria-current=step]', step => step.textContent);
    for (let i = 0; i < 3; i++) await press('#workflow [data-move="1"]', 'Enter');
    assert.equal((await rows('workflow'))[0], '4 / 4');
    assert.doesNotMatch(await active(), /DEMO-01/);
    await page.select('#workflow [name=reply]', 'yes');
    assert.match(await active(), /DEMO-01/);
    await page.select('#workflow [name=scenario]', 'unclear');
    assert.equal((await rows('workflow'))[0], '1 / 2');
    assert.ok(await page.$eval('#workflow [name=reply]', input => input.disabled));
    await press('#workflow [type=reset]', 'Enter');
    await page.waitForFunction(() => document.querySelector('#workflow .metric strong').textContent === '1 / 4');
    assert.equal((await rows('hallucination'))[0], '33.33%');
    await page.select('#hallucination [name=answer]', '1');
    assert.equal((await rows('hallucination'))[0], '100%');
    await press('#hallucination [value=A]', 'Space');
    assert.equal((await rows('hallucination'))[0], '50%');
    assert.equal(await page.$$eval('.ai-lab section', sections => sections.filter(section =>
      section.querySelector('details') && section.querySelector('a[href*="/projects/"]') &&
      section.querySelector('a[href*="/blog/"]')).length), 10);
    assert.ok(await fits(), route);
    assert.deepEqual(await page.evaluate(() => window.labActions),
      ['retrieval', 'routing', 'evaluation', 'cost', 'vector', 'hybrid', 'reranker', 'context', 'workflow', 'hallucination']
        .map(tool => ({ event: 'lab_experiment', tool })));
  }
  assert.deepEqual(errors, []);
  console.log('AI lab: bilingual keyboard controls, local metrics, invalid data, reset and 320px layouts passed.');
} finally {
  await browser?.close();
  await server.stop();
}
