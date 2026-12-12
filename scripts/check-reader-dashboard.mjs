import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const chrome = [
  process.env.CHROME_PATH, process.env.LHCI_CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/snap/bin/chromium',
].find(path => path && existsSync(path));
assert.ok(chrome, 'Set CHROME_PATH before testing the reader dashboard.');
const browser = await puppeteer.launch({headless: true, executablePath: chrome, args: ['--no-sandbox']});
try {
  const page = await browser.newPage();
  const errors = [];
  const url = new URL('../ops/site-health/reader-dashboard.html', import.meta.url).href;
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (request.url() !== url) errors.push(request.url()); });
  await page.goto(url);
  const upload = (id, csv) => page.$eval('#' + id, async (input, contents) => {
    const data = new DataTransfer();
    data.items.add(new File([contents], 'test.csv', {type: 'text/csv'}));
    input.files = data.files;
    await input.onchange();
    return document.querySelector('#status').textContent;
  }, csv);
  const report = () => page.$eval('#report', el => el.textContent);
  const rows = () => page.$$eval('tbody tr', trs => trs.map(tr => [...tr.cells].map(cell => cell.textContent)));
  assert.match(await upload('file','\ufeff# GA4\r\nEvent name,Event count,deck\r\nslide_open,10,rag\r\nslide_open,1,rag\r\nslide_complete,5,rag\r\npage_view,"1,200",/secret\r\nsearch_no_results,0,\r\nunknown,10,secret'), /已匯入/);
  assert.match(await upload('before-events','事件名稱,事件計數,deck\nslide_open,10,rag\nslide_complete,8,rag'), /已匯入/);
  assert.match(await upload('now-users','Total users,Returning users\n100,35'), /已匯入/);
  assert.match(await upload('before-users','總使用者人數,回訪使用者\n80,20'), /已匯入/);
  assert.match(await upload('now-pages','Top pages,Clicks,Impressions,CTR,Position\nhttps://www.bloss0m.com/blog/b/?secret=abc,2,300,1%,8.4\n/en/blog/a/,18,100,18%,3'), /已匯入/);
  assert.match(await upload('before-pages','熱門網頁,點擊次數,曝光次數,平均排名\n/blog/b/,7,350,5.2'), /已匯入/);
  const data = await rows();
  const row = label => data.find(cells => cells[0].endsWith(label));
  assert.deepEqual(row('slide_open rag'), ['slide_open rag','11','+1']);
  assert.deepEqual(row('回訪占比'), ['回訪占比','35%','25%','—']);
  assert.deepEqual(row('點閱率'), ['點閱率','5%','2%','+3 個百分點']);
  assert.equal(row('page_view')[2], '1,200');
  assert.equal(row('search_no_results')[2], '0');
  assert.equal(row('search_no_results')[3], '—');
  assert.equal(row('/blog/b/').at(-1), '-5');
  assert.match(await report(), /簡報開啟次數持平或增加/);
  assert.match(await report(), /較前期少了 5 次點擊/);
  assert.doesNotMatch(await report(), /secret|unknown/);
  await page.setViewport({width: 320, height: 780});
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.match(await upload('now-pages','Page,Clicks,Impressions\nhttps://example.org/blog/,1,10'), /只接受本站/);
  assert.match(await upload('file','Event name,Event count\npage_view,-1'), /非負整數/);
  assert.doesNotMatch(await report(), /1,200/);
  assert.match(await report(), /35%/);
  assert.match(await upload('now-users','Total users,Returning users\n10,20'), /不應多於/);
  assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
  await page.click('#clear');
  assert.equal(await page.$$eval('input', inputs => inputs.every(input => !input.files.length)), true);
  assert.doesNotMatch(await report(), /回訪占比|自然搜尋表現|互動明細/);
  assert.deepEqual(errors, []);
  console.log('Offline reader dashboard passed GA4, Search Console, comparison, privacy and mobile tests.');
} finally {
  await browser.close();
}
