import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep, extname } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import puppeteer from 'puppeteer-core';

const chrome = [
  process.env.CHROME_PATH, process.env.LHCI_CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/snap/bin/chromium',
].find(path => path && existsSync(path));
assert.ok(chrome, 'Set CHROME_PATH before testing the reading library.');
const dist = resolve('dist');
assert.ok(process.env.LIBRARY_PREVIEW || existsSync(join(dist, 'library', 'index.html')), 'Build the site first.');
const origin = process.env.LIBRARY_PREVIEW || 'http://localhost';
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const browser = await puppeteer.launch({headless: true, executablePath: chrome, args: ['--no-sandbox']});
const downloads = await mkdtemp(join(tmpdir(), 'bloss0m-reading-'));

try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewport({width: 320, height: 640});
  await page.emulateMediaFeatures([{name: 'prefers-reduced-motion', value: 'reduce'}]);
  // Serve the actual static build in isolation, including its hashed module imports.
  await page.setRequestInterception(true);
  page.on('request', async request => {
    const url = new URL(request.url());
    if (url.origin !== origin) return request.abort();
    if (process.env.LIBRARY_PREVIEW) return request.continue();
    const path = resolve(dist, '.' + decodeURIComponent(url.pathname) + (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (!path.startsWith(dist + sep)) return request.abort();
    const body = await readFile(path).catch(() => undefined);
    await request.respond({status: body ? 200 : 404, contentType: types[extname(path)] || 'application/octet-stream', body});
  });
  const cdp = await page.createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads });
  async function open(path) {
    const response = await page.goto(origin + path);
    assert.equal(response.status(), 200, path);
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), path + ' overflows');
  }

  const article = '/blog/64-ai-agent-guide/';
  await open(article);
  await page.click('[data-reading-controls] [data-save]');
  assert.equal(await page.$$eval('[data-save][aria-pressed="true"]', nodes => nodes.length), 2);
  await page.evaluate(() => {
    const content = document.querySelector('.article-content');
    window.scrollTo({top: content.getBoundingClientRect().top + scrollY + content.scrollHeight * .38, behavior: 'instant'});
  });
  await page.waitForFunction(() => +document.querySelector('[data-reading-progress]').getAttribute('aria-valuenow') > 30);
  await open('/library/');
  assert.equal(await page.$eval('[data-title]', el => el.pathname), article);
  await page.click('[data-shelf="saved"]');
  assert.equal(await page.$eval('[data-title]', el => el.pathname), article);
  await page.click('[data-shelf="continue"]');
  await Promise.all([page.waitForNavigation(), page.click('[data-continue]')]);
  await page.waitForFunction(() => +document.querySelector('[data-reading-progress]').getAttribute('aria-valuenow') > 30);
  await page.click('.article-footer [data-done]');
  await open('/en/learn/');
  assert.equal(await page.$eval('#ai-agent progress', el => el.value), 1);
  await open('/slides/rag/#3');
  await page.waitForFunction(() => document.querySelector('#talk-root footer')?.textContent.includes('3 / 4'));
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('bloss0m:library:v1')).activity.slides.length===1);
  await open('/lab/ai/#routing');
  await page.type('#routing [name=message]', 'privateInput');
  await open('/en/library/');
  assert.equal(await page.$eval('[data-slides] a', a=>a.pathname+a.hash), '/en/slides/rag/#3');
  assert.equal(await page.$eval('[data-experiments] a', a=>a.pathname+a.hash), '/en/lab/ai/#routing');
  assert.equal(await page.$eval('[data-stat=slides]', el=>el.textContent.split(' ')[0]), '0');
  await page.click('[data-new]');
  await page.type('[data-name]', 'Study');
  await page.click('[data-list-editor] button[type=submit]');
  await page.click('[data-membership] summary');
  await page.waitForSelector('[data-choices] input', { visible: true });
  await page.click('[data-choices] input');
  await page.select('[data-collection]', 'Study');
  assert.equal(await page.$$eval('[data-title]', rows=>rows.length), 1);
  await page.click('[data-rename]');
  await page.type('[data-name]', 'Team');
  await page.click('[data-list-editor] button[type=submit]');
  assert.equal(await page.$eval('[data-collection]', select=>select.value), 'Team');
  await page.click('[data-shelf="complete"]');
  assert.equal(await page.$eval('[data-title]', el => el.pathname), '/en' + article);
  await page.click('[data-manage] summary');
  await page.click('[data-export]');
  const backup = join(downloads, 'bloss0m-library.json');
  for (let i = 0; !existsSync(backup) && i < 50; i++) await delay(100);
  const data = JSON.parse(await readFile(backup, 'utf8'));
  assert.equal(data.items[0].path, article);
  assert.equal(data.activity.slides[0].page, 3);
  assert.equal(data.activity.labs[0].id, 'routing');
  assert.ok(!JSON.stringify(data).includes('privateInput'));
  assert.deepEqual(data.activity.lists, [{name:'Team',paths:[article]}]);
  assert.ok(data.items[0].saved && data.items[0].complete);
  page.once('dialog', dialog => dialog.accept());
  await page.focus('[data-clear]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('[data-empty]', { visible: true });
  assert.equal(await page.$eval('.path progress', el => el.value), 0);
  assert.equal(await page.$('[data-slides] a'), null);
  assert.equal(await page.$('[data-experiments] a'), null);
  const input = await page.$('[data-file]');
  await input.uploadFile(backup);
  await page.waitForSelector('[data-title]');
  assert.equal(await page.$eval('[data-slides] a', a=>a.pathname+a.hash), '/en/slides/rag/#3');
  assert.equal(await page.$eval('.path progress', el => el.value), 1);
  data.items[0].path = 'https://example.com/';
  const invalid = join(downloads, 'invalid.json');
  await writeFile(invalid, JSON.stringify(data));
  await input.uploadFile(invalid);
  await page.waitForFunction(() => document.querySelector('[data-backup-status]').textContent.includes('valid backup'));
  assert.equal(await page.$eval('[data-title]', el => el.pathname), '/en' + article);
  await open('/paper-reading/03-rag-anything/');
  await open('/projects/agentic-rag/');
  await open('/library/');
  assert.deepEqual(await page.$$eval('[data-title]', links => links.map(link => link.pathname)), [
    '/projects/agentic-rag/', '/paper-reading/03-rag-anything/', article,
  ]);
  await page.select('[data-collection]', 'Team');
  assert.deepEqual(await page.$$eval('[data-title]', links => links.map(link => link.pathname)), [article]);
  page.once('dialog', dialog=>dialog.accept());
  await page.click('[data-delete]');
  assert.equal(await page.$$eval('[data-title]',links=>links.length),3);
  // The final mark, in either locale, records one completed path and no article metadata.
  for(const url of ['/blog/34-model-context-protocol-mcp/','/en/paper-reading/83-agents-are-systems-not-models-agentic-evaluation/','/projects/agentic-ai-platform/']){
    await open(url);
    await page.evaluate(()=>{
      window.completed=[];
      document.addEventListener('blossom:metric',event=>{if(event.detail.event==='path_complete') window.completed.push(event.detail)});
    });
    await page.click('.article-footer [data-done]');
    assert.deepEqual(await page.evaluate(()=>window.completed),url.startsWith('/projects/')?[{event:'path_complete',path:'ai-agent'}]:[]);
  }
  await open('/library/');
  assert.equal(await page.$eval('.path progress',el=>el.value),4);
  assert.equal(await page.$eval('[data-stat=paths]',el=>el.textContent),'1 / 4');
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } });
  });
  await open(article + '#tools');
  assert.equal(await page.$eval('[data-save]', button => button.disabled), true);
  assert.ok(await page.$eval('.article-content', el => el.textContent.trim().length > 0));
  await open('/library/');
  assert.ok(await page.$eval('[data-message]', message => message.textContent.length > 0));
  assert.deepEqual(errors, []);
  console.log('Library passed: bookmarks, slide resume, private lab history, path completion, custom lists, bilingual backup and restore.');
} finally {
  await browser.close();
  await rm(downloads, { recursive: true, force: true });
}
