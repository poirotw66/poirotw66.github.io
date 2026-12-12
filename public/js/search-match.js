/** Small, explicit concept groups shared by both language versions of site search. */
const CONCEPTS = [
  ['rag', 'retrieval augmented generation', '檢索增強生成', '檢索增強', '检索增强生成', '检索增强'],
  ['agent', 'agents', 'ai agent', 'ai agents', 'agentic', '智能體', '智能体', '智慧代理', '智能代理'],
  ['llm', 'llms', 'large language model', 'large language models', '大型語言模型', '大語言模型', '大型语言模型', '大语言模型'],
  ['mcp', 'model context protocol', '模型上下文協定', '模型上下文协议', '模型情境協定'],
  ['retrieval', '檢索', '检索'],
  ['evaluation', 'evaluations', 'eval', 'evals', '評測', '評估', '评测', '评估'],
  ['enterprise', '企業', '企业'],
  ['governance', '治理'],
  ['ocr', 'optical character recognition', '光學字元辨識', '文字辨識', '文字识别'],
  ['adr', 'architecture decision record', 'engineering decision records', '工程決策紀錄', '工程决策记录', '架構決策紀錄'],
  ['learning paths', 'learning path', 'knowledge map', '知識地圖', '知识地图', '學習路線'],
  ['glossary', '術語庫', '术语库', '術語', '术语'],
  ['library', '閱讀空間', '稍後閱讀', '阅读空间', '稍后阅读'],
  ['lab', 'labs', 'experiment', 'experiments', '實驗室', '實驗', '实验室', '实验'],
  ['slides', 'slide', 'talks', 'presentation', '簡報', '投影片', '简报'],
  ['hybrid search', 'hybrid retrieval', '混合搜尋', '混合檢索', '混合检索'],
  ['vector', '向量'],
  ['workflow', '工作流', '工作流程'],
  ['hallucination', '幻覺', '幻觉'],
  ['about', '關於', '关于'],
  ['document intelligence', '文件智能', '文档智能'],
  ['platform', '平台'],
  ['routing', '路由', '分流'],
  ['embedding', 'embeddings', '嵌入向量', '向量嵌入'],
  ['rerank', 'reranking', '重排', '重新排序'],
];

function normalize(value) {
  return String(value ?? '').normalize('NFKC').toLowerCase()
    .replace(/[^\p{L}\p{N}+#]+/gu, ' ').trim().replace(/\s+/g, ' ');
}

function escapePattern(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function aliasPattern(value) {
  // Latin aliases are words, so RAG does not accidentally match storage or fragment.
  const start = /^[a-z0-9]/.test(value) ? '(?<![a-z0-9])' : '';
  const end = /[a-z0-9]$/.test(value) ? '(?![a-z0-9])' : '';
  return start + escapePattern(value) + end;
}

const concepts = CONCEPTS.map((aliases) => {
  const values = [...new Set(aliases.map(normalize))];
  return { key: values[0], values, patterns: values.map((value) => new RegExp(aliasPattern(value), 'u')) };
});
const conceptByAlias = new Map(concepts.flatMap((concept) => concept.values.map((value) => [value, concept])));
const aliasMatcher = new RegExp([...conceptByAlias.keys()]
  .sort((a, b) => b.length - a.length).map(aliasPattern).join('|'), 'gu');

function queryTerms(query) {
  const text = normalize(query).replace(/\badr\s*0*(\d{1,3})\b/g, (_, n) => 'adr ' + n.padStart(3, '0'));
  const terms = new Map();
  const addLiteral = (value) => {
    for (const token of value.match(/[\p{L}\p{N}+#]+/gu) ?? []) {
      terms.set(`text:${token}`, { matches: (field) => field.includes(token), highlights: [escapePattern(token)] });
    }
  };
  let offset = 0;
  // Find complete aliases first: English phrases stay together and Chinese aliases
  // can be recognized beside other terms even when the reader omits spaces.
  for (const match of text.matchAll(aliasMatcher)) {
    addLiteral(text.slice(offset, match.index));
    const concept = conceptByAlias.get(match[0]);
    terms.set(`concept:${concept.key}`, {
      matches: (field) => concept.patterns.some((pattern) => pattern.test(field)),
      highlights: concept.values.map(aliasPattern),
    });
    offset = match.index + match[0].length;
  }
  addLiteral(text.slice(offset));
  return [...terms.values()];
}

/** The caller renders text nodes and <mark> elements, never user-supplied HTML. */
export function searchHighlights(query) {
  const patterns = queryTerms(query).flatMap(term => term.highlights);
  if (patterns.length === 0) return text => [text];
  const pattern = patterns.sort((a, b) => b.length - a.length).join('|').replaceAll(' ', '[^\\p{L}\\p{N}+#]+');
  const matcher = new RegExp('(' + pattern + ')', 'giu');
  return text => text.split(matcher);
}

/** Share each page across matching types without burying rare types under a long list of posts. */
export function groupSearchResults(matches, limit) {
  const groups = new Map();
  for (const item of matches) {
    if (!groups.has(item.type)) groups.set(item.type, { type: item.type, items: [], count: 0 });
    groups.get(item.type).items.push(item);
  }
  const ordered = [...groups.values()].sort((a, b) => Number(b.type === 'paths') - Number(a.type === 'paths'));
  let remaining = Math.min(limit, matches.length);
  while (remaining > 0) {
    for (const group of ordered) {
      if (remaining && group.count < group.items.length) {
        group.count++;
        remaining--;
      }
    }
  }
  return ordered.filter(group => group.count).map(({ type, items, count }) => ({
    type, total: items.length, items: items.slice(0, count),
  }));
}

/** Normalize each field once when the lazily fetched search index arrives. */
export function createSearchIndex(items) {
  return items.map((item, position) => ({
    item, position,
    titles: [item.title, ...(item.alternateTitles ?? [])].map(normalize),
    tags: (item.tags ?? []).map(normalize),
    category: normalize(item.category),
    description: normalize(item.description),
  }));
}

/** AND between query concepts, OR between a concept's bilingual aliases. */
export function searchItems(index, query = '', selectedType = 'all', recent = new Map()) {
  const terms = queryTerms(query);
  const candidates = index.filter(({ item }) => selectedType === 'all' || item.type === selectedType);
  if (terms.length === 0) return candidates.map(({ item }) => item);

  return candidates.flatMap((entry) => {
    let title = 0;
    let tags = 0;
    let category = 0;
    let description = 0;
    for (const term of terms) {
      if (entry.titles.some(term.matches)) title += 1;
      else if (entry.tags.some(term.matches)) tags += 1;
      else if (term.matches(entry.category)) category += 1;
      else if (term.matches(entry.description)) description += 1;
      else return [];
    }
    return [{ entry, title, tags, category, description }];
  }).sort((a, b) => b.title - a.title || b.tags - a.tags
    || b.category - a.category || b.description - a.description
    || (recent.get(b.entry.item.url?.replace(/^\/en\//,'/')) ?? 0) - (recent.get(a.entry.item.url?.replace(/^\/en\//,'/')) ?? 0)
    || a.entry.position - b.entry.position).map(({ entry }) => entry.item);
}

// Only suggest unambiguous, single-edit technical terms after exact matching fails.
export function suggestQuery(query) {
  const dictionary=[...conceptByAlias.keys()].filter(s=>/^[a-z]{5,30}$/.test(s));
  const near=(a,b)=>{
    if(Math.abs(a.length-b.length)>1) return false;
    let i=0;
    while(i<a.length && a[i]===b[i]) i++;
    if(a.length!==b.length) return a.slice(i+Number(a.length>b.length))===b.slice(i+Number(b.length>a.length));
    return a.slice(i+1)===b.slice(i+1) ||
      (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
  };
  return query.replace(/\b[a-z]{5,30}\b/gi, word=>{
    const key=word.toLowerCase();
    if(conceptByAlias.has(key)) return word;
    const matches=dictionary.filter(candidate=>near(key,candidate));
    return matches.length===1 ? matches[0] : word;
  });
}
