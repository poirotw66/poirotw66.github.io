import { getCollection } from 'astro:content';
import type { Lang } from '../i18n/ui';
import { toLocalizedPath } from '../i18n/utils';
import { sortByPubDate } from './sort';
import { blogSlug, resolveBlogPostsForLang } from './blogLocale';
import { baseSlug, resolveEntriesForLang } from './contentLocale';
import { glossary } from '../data/glossary';
import { advancedLabs } from '../data/advancedLabs';
import { notes } from '../data/engineeringNotes';

export interface SearchItem {
  type: 'blog' | 'paperReading' | 'projects' | 'paths' | 'decisions' | 'glossary' | 'pages';
  title: string;
  description: string;
  url: string;
  date: string;
  tags: string[];
  category: string;
}

export async function getSearchItems(lang: Lang): Promise<SearchItem[]> {
  const isEn = lang === 'en';
  const [blogEntries, paperEntries, projectEntries] = await Promise.all([
    getCollection('blog'),
    getCollection('paperReading'),
    getCollection('projects'),
  ]);
  const blog = sortByPubDate(resolveBlogPostsForLang(blogEntries, lang)).map((entry): SearchItem => ({
    type: entry.data.decisionNumber ? 'decisions' : 'blog',
    title: entry.data.decisionNumber
      ? `ADR-${String(entry.data.decisionNumber).padStart(3, '0')} · ${entry.data.title}`
      : entry.data.title,
    description: entry.data.description,
    url: toLocalizedPath(`/blog/${blogSlug(entry)}/`, lang),
    date: entry.data.pubDate.toISOString(),
    tags: entry.data.tags ?? [],
    category: entry.data.category,
  }));
  const paperReading = sortByPubDate(resolveEntriesForLang(paperEntries, lang)).map((entry): SearchItem => ({
    type: 'paperReading',
    title: entry.data.title,
    description: entry.data.description,
    url: toLocalizedPath(`/paper-reading/${baseSlug(entry)}/`, lang),
    date: entry.data.pubDate.toISOString(),
    tags: entry.data.tags ?? [],
    category: entry.data.field ?? (isEn ? 'Paper Reading' : '論文精讀'),
  }));
  const projects = sortByPubDate(resolveEntriesForLang(projectEntries, lang)).map((entry): SearchItem => ({
    type: 'projects',
    title: entry.data.title,
    description: entry.data.description,
    url: toLocalizedPath(`/projects/${baseSlug(entry)}/`, lang),
    date: entry.data.pubDate.toISOString(),
    tags: entry.data.metrics ?? [],
    category: isEn ? 'Project' : '專案',
  }));

  const t = (zh: string, en: string) => isEn ? en : zh;
  // Evergreen destinations have no publication date. Keep them after dated posts
  // for the unfiltered initial view without presenting a synthetic date.
  const page = (type: SearchItem['type'], url: string, title: string, description: string, tags: string[] = []): SearchItem => ({
    type, title, description, tags, category: '', date: '', url: toLocalizedPath(url, lang),
  });
  const destinations = [
    page('paths','/graph/',t('AI 工程知識圖譜','AI engineering topic graph'),t('從相鄰概念探索論文、實驗與專案。','Find related concepts, papers, experiments and projects.'),['Knowledge graph']),
    page('pages','/journey/',t('技術成長歷程','Engineering journey'),t('追蹤專案的演進。','Trace the evolution of the projects.')),
    page('pages','/notes/',t('工程開發日誌','Engineering notes'),t('從一個小問題出發，記下一個能重做的測試。','One question and a repeatable test.')),
    ...notes.map(note => page('pages','/notes/#'+note.id,note[lang][0],note.topic,['Notes',note.topic])),
    ...advancedLabs(isEn).map(({id,name,hint})=>page('pages','/lab/ai/#'+id,name,hint)),
    page('pages','/talks/',t('技術分享與簡報','Talks & presentations'),t('從示範案例讀回工程決策。','Trace a demo back to its design decisions.'),['Slides']),
    page('paths', '/learn/', t('AI 工程知識地圖', 'AI engineering learning paths'), t('從實作問題走到論文與工程案例。', 'Follow an engineering question from paper to working project.'), ['Learn']),
    page('paths', '/learn/#ai-agent', 'AI Agent', t('工具、MCP、評測與任務分派。', 'Tools, MCP, evaluation and task routing.')),
    page('paths', '/learn/#enterprise-rag', 'Enterprise RAG', t('檢索、失敗歸因與評測。', 'Retrieval, failure attribution and evaluation.')),
    page('paths', '/learn/#ai-platform-governance', t('AI 平台治理', 'AI platform governance'), t('授權、稽核與執行紀錄。', 'Permissions, audits and execution traces.')),
    page('paths', '/learn/#document-intelligence', t('文件智能', 'Document intelligence'), t('OCR、圖表與文件檢索。', 'OCR, figures and document retrieval.')),
    page('decisions', '/blog/decisions/', t('工程決策紀錄', 'Engineering decision records'), t('比較架構選擇、代價與驗證方式。', 'Compare design choices, costs and validation.'), ['ADR']),
    page('glossary', '/glossary/', t('AI 工程術語庫', 'AI engineering glossary'), t('查閱技術名詞與實例。', 'Look up technical terms and examples.')),
    ...glossary.map(term => page('glossary', '/glossary/#' + term.id, term.name, term[lang])),
    page('pages', '/lab/ai/', t('AI 工程實驗室', 'AI engineering lab'), t('動手比較檢索、路由、評測與模型成本。', 'Explore retrieval, routing, evaluation and model cost.'), ['RAG', 'Agent', 'Token']),
    page('pages', '/lab/ai/#retrieval', t('RAG 檢索實驗', 'RAG retrieval playground'), t('比較不同檢索設定的結果。', 'Compare results across retrieval settings.'), ['Chunking', 'Top-K']),
    page('pages', '/lab/ai/#routing', t('Agent 路由模擬', 'Agent routing simulator'), t('查看問題會分派到哪個流程。', 'Follow a question through the routing process.')),
    page('pages', '/lab/ai/#evaluation', t('RAG 評測計算機', 'RAG evaluation calculator'), t('試算不同的檢索評測指標。', 'Calculate retrieval metrics.'), ['Precision', 'Recall', 'MRR', 'NDCG']),
    page('pages', '/lab/ai/#cost', t('Token 成本計算機', 'Token cost calculator'), t('依照模型單價估算用量成本。', 'Estimate usage costs from model prices.')),
    page('pages', '/about/', t('關於 Justin', 'About Justin'), t('我的工程旅程與設計原則。', 'My engineering journey and design principles.')),
    page('pages', '/library/', t('我的閱讀空間', 'My library'), t('繼續閱讀或查看稍後閱讀清單。', 'Resume reading or revisit saved items.')),
  ];
  return [...blog, ...paperReading, ...projects, ...destinations].sort((a, b) => b.date.localeCompare(a.date));
}
