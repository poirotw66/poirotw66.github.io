/**
 * Historical URL → current URL map for GitHub Pages.
 *
 * Astro static redirects emit a 200 HTML page with noindex + canonical + meta
 * refresh. That is the best this host can do (no real HTTP 301). Google then
 * treats the old URL as an alternate of the destination instead of a 404.
 *
 * Keys must use a trailing slash; Astro treats `/path` and `/path/` as one route.
 */

/** Explicit moves, renames, and typos that are not recoverable from filenames. */
export const CONTENT_MOVES = {
  '/blog/11-harness-enginnering/': '/blog/11-harness-engineering/',
  '/blog/37-meta-muse-spark/': '/blog/61-meta-muse-spark/',
  '/blog/38-meta-muse-image/': '/blog/62-meta-muse-image/',
  '/blog/39-langchain-openwiki/': '/blog/63-langchain-openwiki/',
  '/blog/54-eks-multitenant-ai-agent-sandbox-bitocloud/': '/blog/54-eks-multitenant-ai-agent-sandbox-bitoclaw/',
  '/blog/56-aws-hoyabit-bedrock-agent-core/': '/blog/56-aws-hoyabit-bedrock-agentcore/',
  '/blog/58-ecloudvalley-omifin-maya-governance/': '/blog/58-ecloudvalley-omifin-maiah-governance/',
  '/blog/60-aws-super8-ora-multi-agent/': '/blog/60-aws-super8-orra-multi-agent/',
  '/blog/81-cloudflare-open-agentic-internet/': '/blog/86-cloudflare-open-agentic-internet/',
  '/blog/line-sticker-quick-launch/': '/blog/03-line-sticker-quick-launch/',
  '/blog/03-line-sticker/': '/blog/03-line-sticker-quick-launch/',
  '/blog/09-harness-design/': '/blog/09-harness-design-long-running-apps/',
  '/blog/10-effective-harnesses/': '/blog/10-effective-harnesses-for-long-running-agents/',
  '/blog/07-alexnet-paper-reading-part-1/': '/paper-reading/01-alexnet-paper-reading-part-1/',
  '/paper-reading/05_RAG-without-Forgetting/': '/paper-reading/05-rag-without-forgetting/',
  '/paper-reading/06_Beyond RAG for Agent/': '/paper-reading/06-beyond-rag-for-agent/',
  '/paper-reading/07_GraphRAG vs RAG/': '/paper-reading/07-graphrag-vs-rag/',
  '/paper-reading/07-graph-rag-vs-rag/': '/paper-reading/07-graphrag-vs-rag/',
  '/paper-reading/18-agentic-configuration-management/': '/paper-reading/74-agentic-configuration-management/',
  '/paper-reading/65-agentic-rag-causal-failure-attribution/': '/paper-reading/57-agentic-rag-causal-failure-attribution/',
  '/projects/realtime-voice-ai/': '/projects/realtime-voice-ai-project/',
};

/** Duplicate each Chinese path as `/en/...` → `/en/...`. */
export function withLocalizedPairs(redirects) {
  const out = { ...redirects };
  for (const [from, to] of Object.entries(redirects)) {
    if (from.startsWith('/en/') || to.startsWith('/en/')) continue;
    out[`/en${from}`] = `/en${to}`;
  }
  return out;
}

// Preserve both spellings of retired archives, in one hop.
const retiredTags = new Map([
  ['/blog/02-bloom-render/', 'ai-photo-editing portrait-photo travel-photo virtual-try-on id-photo'],
  ['/blog/03-line-sticker-quick-launch/', 'line-stickers'],
  ['/blog/05-labor-market-impacts-of-ai/', 'labor-market economics-research automation-risk employment'],
  ['/blog/06-reasoning-cot-controllability/', 'cot-monitoring chain-of-thought'],
  ['/blog/08-efficient-paper-reading-three-pass/', 'research-methods graduate-student academic-writing literature-review'],
  ['/blog/12-the-founders-playbook/', 'startup founders-playbook'],
  ['/blog/tag/rag/', 'retrieval retrieval-system hybrid-retrieval vector-database multi-hop-reasoning'],
  ['/blog/tag/machine-learning/', 'deep-learning continual-learning explainable-ai'],
  ['/blog/tag/ai-agent/', 'long-term-memory tool-selection reasoning-model llm-function-calling workflow'],
  ['/blog/tag/productivity/', 'time-management'],
  ['/blog/tag/data-engineering/', 'metadata'],
  ['/blog/tag/harness-engineering/', 'prompt-bloat'],
  ['/paper-reading/', 'paper-deep-dive paper-reading'],
  ['/paper-reading/01-alexnet-paper-reading-part-1/', 'convolutional-neural-network'],
].flatMap(([target, tags]) => tags.split(' ').map(tag => [tag, target])));

export function redirectsFromTagMap(tagSlugMap) {
  const redirects = {};
  for (const [label, slug] of Object.entries(tagSlugMap)) {
    const from = `/blog/tag/${label}/`;
    const to = `/blog/tag/${slug}/`;
    const target = retiredTags.get(slug) ?? to;
    if (from !== target) redirects[from] = target;
    if (to !== target) redirects[to] = target;
  }
  return redirects;
}

/**
 * Filenames that Astro slugifies to lowercase still 404 at the original casing
 * on GitHub Pages (Linux, case-sensitive).
 */
export function redirectsFromMixedCaseFilenames(names, prefix) {
  const redirects = {};
  for (const name of names) {
    const slug = name.replace(/\.mdx?$/i, '');
    const lower = slug.toLowerCase();
    if (slug !== lower) {
      redirects[`${prefix}${slug}/`] = `${prefix}${lower}/`;
    }
  }
  return redirects;
}

/** Merge every source and reject identity / colliding rules. */
export function buildLegacyRedirects({ tagSlugMap = {}, paperFilenames = [] } = {}) {
  const merged = withLocalizedPairs({
    ...CONTENT_MOVES,
    ...redirectsFromTagMap(tagSlugMap),
    ...redirectsFromMixedCaseFilenames(paperFilenames, '/paper-reading/'),
  });

  for (const [from, to] of Object.entries(merged)) {
    if (from === to) {
      throw new Error(`Redirect ${from} points at itself`);
    }
    if (merged[to]) {
      throw new Error(`Redirect destination ${to} is itself a redirect source`);
    }
  }

  return merged;
}
