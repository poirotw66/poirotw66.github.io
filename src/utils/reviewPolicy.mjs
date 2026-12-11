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

export function day(value) {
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
