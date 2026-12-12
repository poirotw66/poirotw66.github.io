import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { preview } from 'astro';
import puppeteer from 'puppeteer-core';

const chrome = [
  process.env.CHROME_PATH,process.env.LHCI_CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome-stable','/usr/bin/google-chrome','/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find(path => path && existsSync(path));
assert.ok(chrome, 'Install Chrome or set CHROME_PATH');
const server = process.env.NAV_DEV ? null : await preview({ server: { host:'127.0.0.1', port:0, open:false }, logLevel:'error' });
const base = process.env.NAV_DEV || 'http://127.0.0.1:'+server.port;
let browser;
try {
  browser = await puppeteer.launch({ headless:true, executablePath:chrome });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.setRequestInterception(true);
  page.on('request', req => req.url().startsWith(base+'/') || req.url().startsWith('data:') ? req.continue() : req.abort());
  const groups = '.nav-links details';
  const toggle = '.nav-menu-toggle';
  for (const prefix of ['/','/en/']) {
    const url = base+prefix+'contact/';
    const response = await page.goto(url,{waitUntil:'load'});
    assert.equal(response.status(),200);
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.$$eval(groups,rows=>rows.length),5);
    assert.equal(await page.$eval('.nav-links [aria-current]',a=>a.pathname),prefix+'contact/');
    assert.equal(await page.$$eval('.kit-copy-btn',buttons=>buttons.length),2);
    assert.equal(await page.$$eval('#speaking .speaking-year',items=>items.length)>0,true);
    assert.ok(await page.$$eval('.nav-options a',links=>links.every(a=>a.pathname.startsWith(document.documentElement.lang==='en'?'/en/':'/') && (document.documentElement.lang==='en'||!a.pathname.startsWith('/en/')))));
    for(const width of [1280,1024,901,900,641,390,320]) {
      const mobile=width<=900;
      await page.setViewport({width,height:568});
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      await page.evaluate(dark=>{document.documentElement.dataset.theme=dark?'dark':'warm'},mobile);
      const label = prefix+' '+width;
      assert.ok(await page.$eval('.nav-inner',node=>node.scrollWidth<=node.clientWidth+1), label+' nav overflow');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+' document overflow');
      if(mobile) await page.click(toggle);
      const summaries=await page.$$(groups+' summary');
      for(const summary of summaries) {
        await summary.focus();
        await page.keyboard.press('Enter');
        assert.equal(await page.$$eval(groups+'[open]',nodes=>nodes.length),1,label);
        await page.keyboard.press('Tab');
        assert.ok(await page.evaluate(()=>{
          const link=document.activeElement;
          const rect=link.getBoundingClientRect();
          return link.matches('.nav-options a') && rect.left>=0 && rect.right<=innerWidth && rect.height>=43;
        }),label+' focus '+await page.evaluate(()=>document.activeElement.outerHTML.slice(0,150)));
        await page.keyboard.press('Escape');
        assert.ok(await summary.evaluate(node=>node===document.activeElement&&!node.parentElement.open));
      }
      if(mobile){
        await page.keyboard.press('Escape');
        assert.ok(await page.$eval(toggle,btn=>btn===document.activeElement&&btn.getAttribute('aria-expanded')==='false'));
      }
    }
    if(server) {
      assert.ok(!existsSync('dist'+prefix+'design-system/index.html'));
      continue;
    }
    await page.goto(base+prefix+'design-system/',{waitUntil:'load'});
    await page.waitForSelector('[role=tab]',{visible:true});
    await page.focus('[role=tab]');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.$eval('[role=tab][aria-selected=true]',node=>node.id),'typography-tab-code');
    await page.click('[data-ui-dialog]');
    await page.waitForSelector('#example[open]',{visible:true});
    await page.keyboard.press('Escape');
    await page.waitForSelector('#example',{hidden:true});
    await page.click('#demo-filters button:nth-child(2)');
    assert.equal(await page.$$eval('#demo-results span:not([hidden])',nodes=>nodes.length),1);
  }
  assert.deepEqual(errors,[]);
  console.log('Grouped navigation, responsive focus, localized links, speaker kit and design-system visibility passed.');
} finally {
  await browser?.close();
  await server?.stop();
}
