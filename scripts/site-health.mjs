import { auditRegistry } from './audit-registry.mjs';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { report } from './review-content.mjs';
import { validateI18nPairing } from './validate-i18n.mjs';

export function checkSchema(html, route, kind) {
  const errors = [];
  const items = [];
  for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const obj = JSON.parse(match[1]);
      if (obj['@context'] !== 'https://schema.org') errors.push('context');
      items.push(...(obj['@graph'] ?? [obj]));
    } catch { errors.push('invalid JSON-LD'); }
  }
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (!canonical || !canonical.endsWith(route)) errors.push('canonical');
  for (const type of ['WebSite','Person','Organization']) {
    if (!items.some(item=>item['@type']===type && item['@id'] && item.name)) errors.push(type);
  }
  if (kind) {
    const article = items.find(item=>item['@type']===kind);
    if (!article || !(article.headline || article.name) || !article.description || !article.image ||
        !article.author?.['@id'] || !article.datePublished || !article.dateModified ||
        article.mainEntityOfPage?.['@id'] !== canonical) errors.push(kind);
    const crumbs = items.find(item=>item['@type']==='BreadcrumbList')?.itemListElement;
    if (!crumbs?.length || crumbs.at(-1).item !== canonical) errors.push('breadcrumbs');
  }
  return errors;
}

// Compare titles in the same language. Word and CJK bigram sets reduce punctuation noise.
export function overlap(rows) {
  const terms = rows.map(({title})=>{
    const parts = title.toLowerCase().match(/[a-z0-9]+|[\p{Script=Han}]+/gu) ?? [];
    return new Set(parts.flatMap(p=>/^[a-z0-9]/.test(p)?[p]:Array.from(p.slice(1),(_,i)=>p.slice(i,i+2))));
  });
  const results=[];
  for (const [i,a] of terms.entries()) for(let j=0;j<i;j++) {
    const b=terms[j];
    const common=[...a].filter(word=>b.has(word));
    const similarity=common.length/(a.size+b.size-common.length);
    if (similarity>=.32 && (common.length>=3 || similarity===1))
      results.push({a:rows[i].slug,b:rows[j].slug,similarity,common});
  }
  return results.sort((a,b)=>b.similarity-a.similarity);
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const folder=process.argv[2] || '.cache/site-health';
  const archive = JSON.parse(execFileSync(process.execPath,['skills/bloss0m-content-refresh/scripts/audit-archive.mjs','--dist=dist','--format=json'],{encoding:'utf8'}));
  const review=report(process.argv.slice(3));
  const pairs=validateI18nPairing();
  const registry=auditRegistry();
  const errors=[...registry.errors];
  let checked=0;
  function inspect(route,kind) {
    try {
      const issues=checkSchema(readFileSync('dist'+route+'index.html','utf8'),route,kind);
      if (issues.length) errors.push({route,issues});
      checked++;
    } catch (e) { errors.push({route,issues:[e.message]}); }
  }
  for (const lang of ['/','/en/']) {
    for (const {collection,slug} of review.rows) {
      inspect(lang+(collection==='paperReading'?'paper-reading':collection)+'/'+slug+'/',collection==='projects'?'CreativeWork':'Article');
    }
    for(const page of ['','notes/','graph/','learn/','library/','glossary/','lab/ai/','journey/','talks/','about/','projects/','blog/','paper-reading/']) inspect(lang+page);
  }
  const similar=overlap(review.rows);
  const summary=[
    '# Bloss0m · '+review.asOf,
    '雙語待複查 '+review.pendingCount+' 組，文章正文沒有其他文章連入 '+archive.inboundIsolatedCount+' 份，其中只有導覽或集合頁入口 '+archive.navigationOrHubOnlyCount+' 份。',
    '結構化資料共檢查 '+checked+' 頁，異常 '+errors.length+' 頁。配對檢查錯誤 '+pairs.errors.length+' 項。',
    ...registry.coverage.map(c=>c.locale+' 索引 '+c.resources+' 個項目，含 '+c.decks+' 份簡報。延伸學習覆蓋 '+c.linked+' / '+c.articles+' 篇。'),
    '## 待補延伸學習的文章',
    ...registry.missing.slice(0,10).map(url=>'- '+url),
    '## 優先複查',
    ...review.priorities.map(item=>'- '+item.slug+' · '+item.due+' · '+item.check),
    '## 標題重疊候選',
    ...similar.slice(0,10).map(item=>'- '+item.a+' ↔ '+item.b+' · '+item.common.join('、')),
    '標題相近和缺乏內文連結只供人工複核。先對照兩篇的讀者問題和證據，再決定是否補充交叉連結。到期不代表內容有誤。'
  ].join('\n');
  mkdirSync(folder,{recursive:true});
  writeFileSync(folder+'/summary.md',summary);
  writeFileSync(folder+'/report.json', JSON.stringify({review,similar,archive,pairs,checked,errors,registry},null,2));
  console.log(summary);
  if (errors.length || !pairs.ok || archive.missingRenderedCount || archive.postCount!==review.rows.length*2) {
    console.error(errors.slice(0,5),pairs.errors.slice(0,5),archive.missingRenderedCount);
    process.exitCode=1;
  }
}
