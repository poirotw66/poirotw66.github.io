import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { preview } from 'astro';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

// Compare rendered pixels, not PNG metadata. Retain the previous image and
// a mask for review whenever more than 0.5% of the viewport changes.
const out=process.argv[2]||'.cache/reader-views';
const current=join(out,'current');
const previous=join(out,'baseline');
const changes=join(out,'changes');
for(const path of [current,changes]) mkdirSync(path,{recursive:true});
const report=[];
async function capture(page,file) {
  const path=join(current,file);
  const old=join(previous,file);
  await page.screenshot({path});
  if (!existsSync(old)) return report.push({file,state:'new'});
  const [a,b]=await Promise.all([old,path].map(p=>sharp(p).removeAlpha().raw().toBuffer({resolveWithObject:true})));
  assert.equal(a.info.width,b.info.width);
  assert.equal(a.info.height,b.info.height);
  const mask=Buffer.alloc(a.info.width*a.info.height);
  let count=0;
  for(let i=0;i<mask.length;i++){
    for(let c=0;c<3;c++) if(Math.abs(a.data[i*3+c]-b.data[i*3+c])>32) {
      mask[i]=255;
      count++;
      break;
    }
  }
  const fraction=count/mask.length;
  report.push({file,state:fraction>.005?'review':'stable',fraction});
  if(fraction>.005) {
    copyFileSync(old,join(changes,'before-'+file));
    await sharp(mask,{raw:{width:a.info.width,height:a.info.height,channels:1}}).png().toFile(join(changes,'mask-'+file));
  }
}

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
  const routes=['','projects/','projects/teams-agent/','projects/teams-backoffice/','projects/agentic-rag/','blog/','blog/decisions/','blog/77-kimi-k3-enterprise-deployment-cost/','paper-reading/','learn/','library/','glossary/','about/','lab/ai/','notes/','graph/','journey/','talks/','search/'];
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
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.$eval('dialog output',o=>o.value),'2 / 3');
      await page.click('[data-next]');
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
