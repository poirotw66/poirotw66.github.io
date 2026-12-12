import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { preview } from 'astro';
import puppeteer from 'puppeteer-core';

const full = process.argv.includes('--full');
const out = process.env.LAYOUT_REPORT || '.cache/site-health';
const chrome = [process.env.CHROME_PATH, process.env.LHCI_CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && existsSync(p));
if (!chrome) throw Error('Set CHROME_PATH to a Chrome executable');

const routes = [];
const issues = [];
const candidates = [];
const seen = new Set();
for (const file of readdirSync('dist', { recursive: true }).sort()) {
  if (!file.endsWith('.html') || seen.has(file.toLowerCase())) continue;
  seen.add(file.toLowerCase());
  const html = readFileSync('dist/' + file, 'utf8');
  if (/<meta[^>]+http-equiv=["']?refresh/i.test(html)) continue;
  const path = '/' + file.replaceAll('\\','/').replace(/(^|\/)index\.html$/, '$1');
  if (html.includes('class="katex"')) {
    for (const css of ['katex.min.css', 'article-math.css']) {
      if (!html.includes('/css/' + css)) issues.push({ path, reason: 'missing ' + css });
    }
  }
  if (full || /^\/(en\/)?($|graph\/$|blog\/(03|56|69|72|77|160)-|paper-reading\/94-|projects\/(teams-agent\/|fake-uber-eats\/06-architecture.html)$)/.test(path)) routes.push(path);
}
if (routes.length < 10) throw Error('Unexpectedly few pages. Build the site first.');

function inspect() {
  const problems = [];
  const rect = el => el.getBoundingClientRect();
  const width = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > width + 1) problems.push('document');
  for (const el of document.querySelectorAll(
    '.article-content :is(p,li,h2,h3), .article-brief-summary, .topic-next strong, .related-reading strong, .blog-list-title, .guide h3, .rag-scenario-name, .home-case-study-copy h3'
  )) {
    if (!el.getClientRects().length || el.closest('pre,table,.katex,.case-architecture,[hidden]')) continue;
    if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflowX === 'visible' ||
        rect(el).right > width + 2 || rect(el).left < -2) {
      problems.push(el.scrollWidth + '/' + el.clientWidth + 'px ' + (el.className || el.tagName) + ' ' + el.textContent.trim().slice(0,38));
    }
  }
  const overlaps = (a,b) => {
    const x = document.querySelector(a), y = document.querySelector(b);
    if (!x?.offsetWidth || !y?.offsetWidth) return false;
    const l = rect(x), r = rect(y);
    return l.bottom > r.top && r.bottom > l.top && l.right > r.left && r.right > l.left;
  };
  if (overlaps('.article-fact-date','.article-fact-reading')) problems.push('date overlaps duration');
  if ((overlaps('.nav-logo img','.article-chapter-picker-button') || overlaps('.nav-logo span','.article-chapter-picker-button'))) problems.push('chapter picker overlaps brand');
  return problems;
}

const server = await preview({server:{host:'127.0.0.1',port:0,open:false},logLevel:'error'});
const base = 'http://127.0.0.1:' + server.port;
const widths = [320,390,768,1280];
let browser;
let checked = 0;
try {
  browser = await puppeteer.launch({ executablePath:chrome, headless:true });
  const queue = [...routes];
  await Promise.all(Array.from({length:4}, async () => {
    const page = await browser.newPage();
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
    await page.setRequestInterception(true);
    page.on('request', r => r.url().startsWith(base + '/') || r.url().startsWith('data:') ? r.continue() : r.abort());
    while (queue.length) {
      const path = queue.shift();
      const response = await page.goto(base + path, {waitUntil:'domcontentloaded'});
      if (!response.ok() && !path.includes('404')) issues.push({path,reason:response.status()});
      await page.addStyleTag({content:'*{transition:none!important;animation:none!important;scroll-behavior:auto!important}'});
      await page.evaluate(() => document.fonts.ready.then(() => true));
      const info = await page.evaluate(() => ({
        length: document.querySelector('.article-content')?.innerText.replace(/\s/g,'').length,
        articles: document.querySelectorAll('.guide article').length,
      }));
      if (info.length !== undefined && info.length < (path.startsWith('/en/') ? 1800 : 700))
        candidates.push({path,reason:'短篇待複查 · ' + info.length});
      if (path.includes('/paper-reading/series/') && info.articles < 2)
        candidates.push({path,reason:'系列缺少對照閱讀'});
      for (const width of widths) {
        await page.setViewport({width,height:844});
        await page.evaluate(() => {
          const toc = document.querySelector('.article-toc--mobile');
          const bottom = toc?.offsetHeight ? toc.getBoundingClientRect().bottom + scrollY : 0;
          window.scrollTo(0, Math.max(1100, bottom + 60));
          window.dispatchEvent(new Event('scroll'));
        });
        await page.evaluate(() => document.fonts.ready.then(() => true));
        let errors = await page.evaluate(inspect);
        if (errors.length) {
          // Recheck after late font swaps and responsive navigation updates.
          await new Promise(resolve => setTimeout(resolve, 250));
          errors = await page.evaluate(inspect);
        }
        for (const reason of errors.slice(0,3)) issues.push({path,width,reason});
        checked++;
      }
      if (checked % 400 === 0) console.log('Checked',checked);
    }
  }));
} finally {
  await browser?.close();
  await server.stop();
}
mkdirSync(out,{recursive:true});
// The weekly workflow also produces editorial signals for the same build.
const editorial = [];
if (full && existsSync(out + '/report.json')) {
  const { review, similar, registry } = JSON.parse(readFileSync(out + '/report.json', 'utf8'));
  const paths = new Map(review.rows.map(({slug,collection}) =>
    [slug, '/' + (collection === 'paperReading' ? 'paper-reading' : collection) + '/' + slug + '/']));
  for (const {slug,check} of review.priorities) editorial.push({path:paths.get(slug),reason:'編輯複查 · ' + check});
  for (const {a,b} of similar) editorial.push({path:paths.get(a), reason:'標題相近 · ' + b});
  for (const path of registry.missing) editorial.push({path, reason:'待補延伸學習'});
}
const rows = [...issues, ...candidates, ...editorial];
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
writeFileSync(out+'/layout.json',JSON.stringify({checked,issues,candidates,editorial},null,2));
writeFileSync(out+'/layout.html', `<!doctype html><html lang="zh-Hant"><meta charset="utf-8">
<meta name="viewport" content="width=device-width"><title>Bloss0m 閱讀檢查</title>
<style>body{max-width:64rem;margin:auto;padding:1rem;font:1rem/1.7 system-ui;background:#fffaf2;color:#30251f}li{padding:.6rem;border-bottom:1px solid #ccc;overflow-wrap:anywhere}a{color:#86431a}</style>
<h1>Bloss0m 閱讀檢查</h1><p>${checked} 個檢查畫面，${issues.length} 項異常，${candidates.length} 個短篇或系列複查候選，${editorial.length} 項編輯提示。短篇依去除空白後的字元數篩選，需人工判讀。</p>
<label>篩選網址、寬度或原因 <input type="search"></label><ol>
${rows.map(r=>'<li>'+ (r.width ?? '')+' '+escape(r.reason)+' <a href="https://www.bloss0m.com'+escape(r.path)+'">'+escape(r.path)+'</a></li>').join('')}
</ol><script>document.querySelector('input').oninput=e=>document.querySelectorAll('li').forEach(li=>li.hidden=!li.textContent.includes(e.target.value))</script></html>`);
console.log({checked,issues:issues.length,candidates:candidates.length},issues.slice(0,5));
if (issues.length) process.exitCode = 1;
