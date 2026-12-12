import assert from 'node:assert/strict';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { preview } from 'astro';
import puppeteer from 'puppeteer-core';
import { createComparison } from './compare-view.mjs';

const out=process.argv[2]||'.cache/reader-views';
const {capture,report}=createComparison(out);

const chrome=[process.env.CHROME_PATH,process.env.LHCI_CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&existsSync(p));
assert.ok(chrome,'Set CHROME_PATH');
const server=await preview({server:{host:'127.0.0.1',port:0,open:false},logLevel:'error'});
const base='http://127.0.0.1:'+server.port;
let browser;
const failures=[];
try {
  browser=await puppeteer.launch({headless:true,executablePath:chrome});
  const page=await browser.newPage();
  page.on('pageerror', e=>failures.push(e.message));
  await page.setRequestInterception(true);
  // Apply swap before first paint in these screenshots only. Optional faces
  // may otherwise be skipped for the entire page on a slow first request.
  const fonts=readFileSync('dist/css/fonts.css','utf8').replace(/font-display:\s*optional/g,'font-display:swap');
  page.on('request',r=>{
    if(r.url()===base+'/css/fonts.css') return r.respond({status:200,contentType:'text/css',body:fonts});
    return r.url().startsWith(base+'/')||r.url().startsWith('data:')?r.continue():r.abort();
  });
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  await page.evaluateOnNewDocument(()=>{try{localStorage.clear()}catch{}});
  const routes=['','projects/','projects/teams-agent/','projects/teams-backoffice/','projects/agentic-rag/','blog/','blog/decisions/','blog/77-kimi-k3-enterprise-deployment-cost/','paper-reading/','paper-reading/series/claim-safe-closed-loop-evaluation/','blog/160-teams-knowledge-publishing/','learn/','library/','glossary/','about/','lab/ai/','notes/','graph/','journey/','talks/','search/'];
  for(const prefix of ['/','/en/']) for(const path of routes){
    const route=prefix+path;

    await page.setViewport({width:1280,height:860});
    const response=await page.goto(base+route,{waitUntil:'load'});
    assert.equal(response.status(),200,route);
    await page.addStyleTag({content:'*,*::before,*::after { transition:none!important; animation:none!important; scroll-behavior:auto!important; }'});
    await page.evaluate(async()=>{
      await Promise.all([...document.fonts].filter(face=>face.display==='swap').map(face=>face.load()));
      await document.fonts.ready;
    });
    await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
    for(const [width,theme] of [[1280,'warm'],[320,'dark']]){
      await page.setViewport({width,height:860});
      const issues=await page.evaluate(async mode=>{
        document.documentElement.dataset.theme=mode;
        await document.fonts.ready;
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const issues=[];
        if(document.documentElement.scrollWidth>innerWidth+1) issues.push('horizontal overflow');
        if(!document.querySelector('main h1')) issues.push('missing heading');
        const result=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});
        for(const v of result.violations) issues.push([v.id,v.nodes[0].target,v.nodes[0].failureSummary]);
        return issues;
      },theme);
      if(issues.length) failures.push({route,width,issues});
      await capture(page,(route.slice(1).replaceAll('/','-')||'home-')+width+'-'+theme+'.png');
    }
    if(path==='graph/'){
      // A slide stylesheet once stretched the connector to 150% of the viewport.
      // Check every branch, including long names near the desktop breakpoint.
      for (const width of [320, 768, 1140]) {
        await page.setViewport({width,height:860});
        const problems=await page.evaluate(async()=>{
          const picker=document.querySelector('[data-topic]');
          const errors=[];
          for (const {value} of picker.options) {
            location.hash=value;
            await new Promise(resolve=>requestAnimationFrame(resolve));
            const active=document.getElementById(value);
            const bounds=active.getBoundingClientRect();
            const links=[...active.querySelectorAll('nav a')];
            const details=active.querySelector('details');
            details.open=true;
            if(!bounds.width || document.documentElement.scrollWidth>innerWidth+1 ||
              !details.querySelector('p')?.innerText.trim() || links.length!==3 ||
              links.some(link=>{
                const rect=link.getBoundingClientRect();
                return !link.querySelector('span')?.innerText.trim() || rect.width<1 ||
                  rect.right>bounds.right+1 || rect.left<bounds.left-1;
              })) errors.push(value);
            details.open=false;
          }
          return errors;
        });
        assert.deepEqual(problems,[],route+' at '+width);
      }
      await page.setViewport({width:320,height:860});
      await page.select('[data-topic]','embedding');
      await page.waitForSelector('#embedding',{visible:true});
      assert.equal(await page.$$eval('#embedding li a',a=>a.length),5);
      await page.click('#embedding nav a');
      await page.waitForSelector('#bm25',{visible:true});
      await page.goBack();
      await page.waitForSelector('#embedding',{visible:true});
      assert.equal(await page.$eval('[data-topic]',s=>s.value),'embedding');
    }
    if(path==='notes/') assert.ok((await page.$$('main article[id]')).length>=4);
    if(path==='talks/') {
      await page.click('[data-present]');
      await page.waitForSelector('dialog[open] summary',{visible:true});
      await page.keyboard.press('Enter');
      await page.waitForSelector('dialog details[open] p',{visible:true});
      const count=await page.$$eval('.talks > article',articles=>articles.length);
      assert.ok(count>=3);
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.$eval('dialog output',o=>o.value),'2 / '+count);
      for(let i=2;i<count;i++) await page.click('[data-next]');
      assert.equal(await page.$eval('dialog [data-next]',b=>b.disabled),true);
      await page.keyboard.press('Escape');
      await page.waitForSelector('dialog',{hidden:true});
      await page.click('main > .talks > article summary');
      await page.waitForSelector('.talks > article details[open] p',{visible:true});
    }
    if(path.startsWith('blog/77-')) {
      const {due,visible,today}=await page.$eval('[data-review-due]',element=>({
        due:element.dataset.reviewDue, visible:element.getClientRects().length>0,
        today:new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'})
      }));
      assert.equal(visible,due<=today);
    }
    console.log(route,failures.length);
  }
} finally {
  await browser?.close();
  await server.stop();
  writeFileSync(join(out,'results.json'),JSON.stringify({report,failures},null,2));
}
const diff=report.filter(r=>r.state==='review');
console.log(report.length+' views, '+diff.length+' screenshot changes requiring review',diff);
if(diff.length) console.warn('::warning::See reader views for visual changes');
assert.deepEqual(failures,[]);
if(process.env.STRICT_SCREENSHOTS==='1') assert.ok(report.every(r=>r.state==='stable'));
