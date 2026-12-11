import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseFrontmatter } from '@astrojs/markdown-remark';

import { reviewItem, day } from '../src/utils/reviewPolicy.mjs';
export { reviewItem, policyFor } from '../src/utils/reviewPolicy.mjs';

export function report(args) {
  const arg = key => args.find(value => value.startsWith('--' + key + '='))?.split('=')[1];
  const asOf = day(arg('as-of') ?? new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' }));
  const changed = new Set((arg('changed') || '').split(',').filter(Boolean));
  const rows = [];
  for (const collection of ['blog','paperReading','projects']) {
    const dir = resolve('src/content', collection);
    for (const file of readdirSync(dir).filter(f => /\.mdx?$/.test(f))) {
      const slug = file.replace(/\.mdx?$/, '').toLowerCase();
      const data = parseFrontmatter(readFileSync(resolve(dir, file), 'utf8')).frontmatter;
      const item = reviewItem(collection, data, slug, asOf, changed.delete(slug));
      rows.push({...item, files: [collection + '/' + file, collection + '/en/' + file]});
    }
  }
  if (changed.size) throw Error('Unknown slug: ' + [...changed].join(', '));
  const pending = rows.filter(row => ['changed','due'].includes(row.state))
    .sort((a,b) => a.state.localeCompare(b.state) || (a.due ?? '').localeCompare(b.due ?? '') || a.slug.localeCompare(b.slug));
  return { asOf, pendingCount: pending.length, priorities: pending.slice(0,15), rows };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = report(process.argv.slice(2));
  if (process.argv.includes('--json')) console.log(JSON.stringify(result,null,2));
  else {
    console.log(result.asOf, '待人工複查', result.pendingCount, '組，最多顯示 15 組。到期不代表內容錯誤。');
    for (const entry of result.priorities) console.log(entry.state === 'changed' ? '版本變動' : entry.due, entry.slug, entry.check, entry.reviewed ? '查核紀錄 ' + entry.reviewed : '尚無獨立查核日期');
  }
}
