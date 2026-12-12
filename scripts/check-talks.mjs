import assert from 'node:assert/strict';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createComparison } from './compare-view.mjs';
import { preview } from 'astro';
import puppeteer from 'puppeteer-core';

const out=process.argv[2] || '.cache/reader-views';
const {capture,report}=createComparison(out);
const ids=readdirSync('slides').filter(id=>existsSync(join('slides',id,'index.tsx')));
assert.ok(ids.length);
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
const server = process.env.SLIDE_PREVIEW ? null : await preview({ server: { host: '127.0.0.1', port: 0, open: false }, logLevel: 'error' });
const base = process.env.SLIDE_PREVIEW || 'http://127.0.0.1:' + server.port;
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
  await page.evaluateOnNewDocument(() => {
    window.slideEvents=[];
    document.addEventListener('blossom:metric', ({detail}) => {
      if (detail?.event?.startsWith('slide_')) window.slideEvents.push(detail);
    });
  });
  async function inspect(file) {
    const issues=await page.evaluate(async()=>{
      await document.fonts.ready;
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const results=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});
      return results.violations.map(v=>[v.id,v.nodes[0].target,v.nodes[0].failureSummary]);
    });
    assert.deepEqual(issues,[],file+' '+JSON.stringify(issues));
    await capture(page,file);
  }
  await page.setViewport({ width: 320, height: 680 });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  async function next(step) {
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(step=>document.querySelector('footer span')?.textContent.includes(step+' / '),{},step);
  }
  const click = (n) => page.$$eval('.stage button', (buttons, i) => buttons[i].click(), n);
  const value = (selector) => page.$eval(selector, (el) => el.textContent);
  for (const prefix of ['', '/en']) {
    await page.goto(base+prefix+'/talks/');
    for(const id of ids) assert.ok(await page.$('.talks a[href="'+prefix+'/slides/'+id+'/"]'));
    await page.goto(base + prefix + '/lab/');
    for (const id of ids) {
      const path = prefix + '/slides/' + id + '/';
      assert.ok(await page.$('a[href="' + path + '"]'), path);
    }
    for (const id of ids) {
      const path = prefix + '/slides/' + id + '/';
      const lang=prefix?'en':'zh';
      await page.goto(base + path+'?text=1');
      await page.waitForSelector('.transcript li',{timeout:6000});
      const total=await page.$$eval('.transcript li',items=>items.length);
      assert.ok(total>0);
      assert.equal(await page.$('.player'),null);
      assert.ok(await page.$('link[rel="canonical"][href$="'+path+'"]'));
      assert.ok(await page.$('meta[property="og:image"][content]'));
      assert.equal((await page.$$('link[hreflang]')).length,3);
      assert.equal(await page.$eval('script[type="application/ld+json"]',script=>JSON.parse(script.textContent).hasPart.length),total);
      await page.goto(base + path);
      await page.waitForSelector('.stage', { timeout: 5000 });
      const article = await page.$eval('.player a', (a) => a.href);
      await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
      for (let i = 0; i < total; i++) {
        if (i) await next(i+1);
        assert.match(await value('footer'), new RegExp(i + 1 + ' / '+total));
        assert.equal(await value('.player h1'),await value('.transcript li:nth-child('+(i+1)+') h2'));
        assert.equal(await page.$eval('[data-language]',a=>a.pathname+a.hash),(prefix?'':'/en')+'/slides/'+id+'/#'+(i+1));
        assert.ok(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          path + i,
        );
        if (id === 'teams') {
          await click(1);
          await page.waitForSelector('.network .node:nth-of-type(3).lit');
          assert.match(await value('.network .destination'), i === 3 ? /通過|Pass/ : /填表|Form/);
        }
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
            await page.focus('.player main');
          }
          if (i === 3) assert.match(await value('.metric'), /0.644/);
        }
        if (id === 'line') {
          await click([1, 2, 4, 4][i]);
          if (i === 2 || i === 3) assert.equal((await page.$$('.bubble')).length, i === 2 ? 5 : 1);
        }
        await inspect('slides-'+lang+'-'+id+'-'+(i+1)+'-320.png');
      }
      await page.waitForFunction(()=>window.slideEvents.some(e=>e.event==='slide_complete'));
      const events=await page.evaluate(()=>window.slideEvents);
      assert.deepEqual(events.map(e=>e.event),['slide_open',...Array(total).fill('slide_view'),'slide_complete']);
      assert.ok(events.every(e=>e.deck===id&&Number.isInteger(e.step)&&Object.keys(e).length===3));
      const queued = await page.evaluate(() => (window.dataLayer || [])
        .filter(item => item[0] === 'event' && item[1]?.startsWith('slide_'))
        .map(item => [item[1], item[2]]));
      assert.deepEqual(queued, events.map(({ event, deck, step }) => [
        event, { deck, step, page_path: path, page_location: base + path },
      ]), path + ' must enqueue every slide event without leaking inputs or fragments');
      await page.setViewport({width:1280,height:820});
      await page.click('[data-theme-toggle]');
      await inspect('slides-'+lang+'-'+id+'-1280.png');
      await page.setViewport({width:320,height:680});
      await page.goto(article);
      assert.ok(await page.$('a[href="' + path + '"]'), article);
    }
  }
  await page.goto(base+'/slides/ocr/');
  await page.waitForSelector('.resume');
  await page.click('.resume');
  assert.match(await value('footer'), /4 \/ 4/);
  await page.setViewport({ width: 1280, height: 720 });
  await page.evaluate(() => localStorage.setItem('theme', 'dark'));
  await page.goto(base + '/slides/ocr/#2');
  await page.waitForSelector('.stage');
  assert.match(await value('footer'), /2 \/ 4/);
  const background = () => page.$eval('.talk', (el) => getComputedStyle(el).backgroundColor);
  const dark = await background();
  await page.click('[data-theme-toggle]');
  assert.notEqual(await background(), dark);
  if (await page.evaluate(() => document.fullscreenEnabled)) {
    await page.click('[data-fullscreen]');
    await page.waitForFunction(() => !!document.fullscreenElement);
    await page.evaluate(() => document.exitFullscreen());
  }
  await page.keyboard.press('ArrowLeft');
  assert.match(await value('footer'), /1 \/ 4/);
  assert.deepEqual(errors, []);
  await page.setJavaScriptEnabled(false);
  await page.goto(base+'/slides/rag/');
  assert.ok(await page.$('.transcript h1'));
  assert.equal((await page.$$('.transcript li')).length,4);
  const diff=report.filter(item=>item.state==='review');
  if(diff.length)console.warn('::warning::Review slide screenshot changes',diff);
  if(process.env.STRICT_SCREENSHOTS==='1')assert.ok(report.every(item=>item.state==='stable'));
  console.log('Both locales passed for '+ids.length+' decks. Captured '+report.length+' interactive states.');
} finally {
  await browser?.close();
  await server?.stop();
  writeFileSync(join(out,'slide-results.json'),JSON.stringify({report},null,2));
}
