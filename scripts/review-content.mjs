import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseFrontmatter } from '@astrojs/markdown-remark';

const policyDays = { pricing: 30, api: 60, tool: 90, architecture: 180 };
const checks = {
  pricing: '核對計費幣別、單位、模型版本與費率來源',
  api: '重跑最小範例，核對 SDK 版本與官方文件',
  tool: '核對安裝、介面與操作步驟',
  architecture: '核對架構假設、案例和評測限制',
  event: '有新版本、勘誤或重大變更時核對原始證據',
};
export function policyFor(collection, data, slug) {
  if (collection !== 'blog') return 'event';
  if (data.reviewPolicy) return data.reviewPolicy;
  if (data.decisionNumber || data.category === 'Industry Pulse') return 'event';
  const text = data.title + ' ' + slug;
  if (/定價|費率|計費|報價|pricing|deployment-cost|inference-cost/i.test(text)) return 'pricing';
  if (/\b(api|sdk|cli)\b/i.test(text)) return 'api';
  if (/教學|操作手冊|安裝|怎麼用|使用指南|入門|tooling|setup/i.test(text) || data.category === 'Creator Tools') return 'tool';
  return data.kind === 'guide' || data.cluster || /架構|architecture/i.test(text) ? 'architecture' : 'event';
}

function day(value) {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.getTime())) throw Error('Invalid date: ' + value);
  const iso = date.toISOString().slice(0,10);
  if (typeof value === 'string' && iso !== value.slice(0,10)) throw Error('Invalid date: ' + value);
  return iso;
}

export function reviewItem(collection, data, slug, asOf, changed = false) {
  const policy = policyFor(collection, data, slug);
  const days = policyDays[policy];
  const reviewed = data.reviewedDate ? day(data.reviewedDate) : null;
  const baseline = reviewed ?? day(data.updatedDate ?? data.pubDate);
  const due = days ? day(new Date(Date.parse(baseline) + days * 86400000)) : null;
  return { collection, slug, title: data.title, policy, reviewed, baseline, due,
    state: changed ? 'changed' : !due ? 'event' : due <= asOf ? 'due' : 'scheduled',
    check: checks[policy] };
}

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
