import { getCollection } from 'astro:content';
import type { Lang } from '../../i18n/ui';
import { toLocalizedPath } from '../../i18n/utils';
import { sortByPubDate } from '../../utils/sort';
import { blogSlug, resolveBlogPostsForLang } from '../../utils/blogLocale';
import { baseSlug, resolveEntriesForLang } from '../../utils/contentLocale';
import { glossary } from '../../data/glossary';
import { experiments } from '../../features/ai-lab/registry';
import { projectConnections } from '../../data/projectConnections';
import { journey } from '../../data/engineeringJourney';
import { learningPaths } from '../../data/learningPaths';
import { talks } from '../../data/talks';
import { TOPIC_CLUSTERS } from '../../utils/topicClusters';
import { labs, neighbors } from '../../data/topicGraph';
import { createRegistry, resourceId, type Resource as SearchItem } from './model';
import { notes } from '../../data/engineeringNotes';

async function buildRegistry(lang: Lang) {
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

  const t = (zh: string, en: string) => (isEn ? en : zh);
  // Evergreen destinations have no publication date. Keep them after dated posts
  // for the unfiltered initial view without presenting a synthetic date.
  const page = (
    type: SearchItem['type'],
    url: string,
    title: string,
    description: string,
    tags: string[] = [],
  ): SearchItem => ({
    type,
    title,
    description,
    tags,
    category: '',
    date: '',
    url: toLocalizedPath(url, lang),
  });
  const paths = learningPaths(lang);
  const tools = experiments(lang);
  const destinations = [
    page(
      'paths',
      '/graph/',
      t('AI 工程知識圖譜', 'AI engineering topic graph'),
      t('從相鄰概念探索論文、實驗與專案。', 'Find related concepts, papers, experiments and projects.'),
      ['Knowledge graph'],
    ),
    page(
      'pages',
      '/journey/',
      t('技術成長歷程', 'Engineering journey'),
      t('追蹤專案的演進。', 'Trace the evolution of the projects.'),
    ),
    page(
      'pages',
      '/notes/',
      t('工程開發日誌', 'Engineering notes'),
      t('從一個小問題出發，記下一個能重做的測試。', 'One question and a repeatable test.'),
    ),
    ...notes.map((note) =>
      page('notes', '/notes/#' + note.id, note[lang][0], note.topic, ['Notes', note.topic]),
    ),
    ...tools.map(({ id, name, hint }) => page('experiments', '/lab/ai/#' + id, name, hint, [id, 'AI Lab'])),
    ...journey.map((item) => page('pages', '/journey/#' + item.id, item.heading[lang], item.title)),
    ...talks.flatMap((deck) => [
      page('slides', '/slides/' + deck.id + '/', deck[lang], deck.summary[lang], [
        ...deck.topics,
        deck.id,
        'Slides',
      ]),
      ...deck.pages.map((slide, index) =>
        page(
          'slides',
          '/slides/' + deck.id + '/#' + (index + 1),
          deck[lang] + ' · ' + (index + 1) + ' · ' + slide.title[lang],
          slide.text[lang],
          [deck.id, 'Slides'],
        ),
      ),
    ]),
    page(
      'pages',
      '/talks/',
      t('技術分享與簡報', 'Talks & presentations'),
      t('從示範案例讀回工程決策。', 'Trace a demo back to its design decisions.'),
      ['Slides'],
    ),
    page(
      'paths',
      '/learn/',
      t('AI 工程知識地圖', 'AI engineering learning paths'),
      t('從實作問題走到論文與工程案例。', 'Follow an engineering question from paper to working project.'),
      ['Learn'],
    ),
    ...paths.map((path) => page('paths', '/learn/#' + path.id, path.name, path.question)),
    page(
      'decisions',
      '/blog/decisions/',
      t('工程決策紀錄', 'Engineering decision records'),
      t('比較架構選擇、代價與驗證方式。', 'Compare design choices, costs and validation.'),
      ['ADR'],
    ),
    page(
      'glossary',
      '/glossary/',
      t('AI 工程術語庫', 'AI engineering glossary'),
      t('查閱技術名詞與實例。', 'Look up technical terms and examples.'),
    ),
    ...glossary.map((term) => page('glossary', '/glossary/#' + term.id, term.name, term[lang])),
    page(
      'pages',
      '/lab/ai/',
      t('AI 工程實驗室', 'AI engineering lab'),
      t('動手比較檢索、路由、評測與模型成本。', 'Explore retrieval, routing, evaluation and model cost.'),
      ['RAG', 'Agent', 'Token'],
    ),
    page(
      'pages',
      '/about/',
      t('關於 Justin', 'About Justin'),
      t('我的工程旅程與設計原則。', 'My engineering journey and design principles.'),
    ),
    page(
      'pages',
      '/library/',
      t('我的閱讀空間', 'My library'),
      t('繼續閱讀或查看稍後閱讀清單。', 'Resume reading or revisit saved items.'),
    ),
  ];
  const registry = createRegistry(
    [...blog, ...paperReading, ...projects, ...destinations].sort((a, b) => b.date.localeCompare(a.date)),
  );
  const { connect } = registry;
  const post = (slug: string) => '/blog/' + slug + '/';
  const paper = (slug: string) => '/paper-reading/' + slug + '/';
  const project = (slug: string) => '/projects/' + slug + '/';
  const experiment = (id: string) => '/lab/ai/#' + id;
  const term = (id: string) => '/glossary/#' + id;
  // Additional case comparisons for projects outside the AI learning paths.
  for (const [left, right] of [
    ['clubhouse-games', 'fake-uber-eats'],
    ['bloom-picker', 'bloom-render'],
    ['property-management-system', 'teams-backoffice'],
    ['square-couplets-master', 'bloom-render'],
    ['text2podcast', 'realtime-voice-ai-project'],
  ])
    connect(project(left), project(right), 'peer');
  for (const item of talks) {
    const deck = '/slides/' + item.id + '/';
    connect(deck, post(item.slug), 'article');
    connect(deck, project(item.project), 'project');
    connect(deck, experiment(item.lab), 'experiment');
    item.pages.forEach((_, i) => connect(deck, deck + '#' + (i + 1), 'slide'));
  }
  for (const link of projectConnections)
    connect(
      project(link.project),
      link.kind === 'blog' ? post(link.slug) : paper(link.slug),
      link.kind === 'blog' ? 'article' : 'paper',
    );
  for (const item of tools) {
    connect(experiment(item.id), post(item.blog), 'article');
    connect(experiment(item.id), project(item.project), 'project');
  }
  for (const item of glossary) {
    const key = term(item.id);
    connect(key, post(item.blog), 'article');
    connect(key, paper(item.paper), 'paper');
    connect(key, project(item.project), 'project');
    connect(key, experiment(labs[item.id] ?? item.lab), 'experiment');
    for (const peer of neighbors[item.id]) connect(key, term(peer), 'neighbor');
  }
  for (const item of notes) {
    const key = '/notes/#' + item.id;
    connect(key, post(item.article), 'article');
    connect(key, project(item.project), 'project');
    connect(key, term(item.term), 'term');
  }
  for (const path of paths)
    for (const [url] of path.steps) connect('/learn/#' + path.id, url.split('#')[0], 'step');
  for (const cluster of TOPIC_CLUSTERS) {
    const key = '/learn/#' + cluster.id;
    for (const slug of [cluster.coreSlug, ...cluster.childSlugs]) connect(key, post(slug), 'topic');
    connect(key, project(cluster.caseStudy.slug), 'project');
  }
  for (const item of journey) {
    const key = '/journey/#' + item.id;
    connect(key, post(item.article), 'article');
    connect(key, post(item.decision), 'article');
    connect(key, project(item.project), 'project');
    connect(key, paper(item.paper), 'paper');
    connect(key, experiment(item.lab), 'experiment');
  }
  for (const entry of resolveBlogPostsForLang(blogEntries, lang)) {
    const source = post(blogSlug(entry));
    for (const match of (entry.body ?? '').matchAll(/\]\((\/[^)\s#?]+)/g)) {
      const target = resourceId(match[1]);
      if (target !== source && registry.nodes.has(target)) connect(source, target, 'citation');
    }
  }
  return registry;
}
const cache = new Map<Lang, ReturnType<typeof buildRegistry>>();
export function contentRegistry(lang: Lang) {
  if (import.meta.env.DEV) return buildRegistry(lang);
  if (!cache.has(lang)) cache.set(lang, buildRegistry(lang));
  return cache.get(lang)!;
}
