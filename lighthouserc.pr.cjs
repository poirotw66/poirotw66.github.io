const { existsSync } = require('node:fs');
const { join } = require('node:path');
const mobileConfig = require('./lighthouserc.mobile.cjs');
const { routeBudget } = require('./lighthouserc.budgets.cjs');

const routes = JSON.parse(process.env.LIGHTHOUSE_ROUTES ?? 'null');
const scoped = routes === null ? null : routes.map((route) => {
  const match = /^\/(?:en\/)?(blog|paper-reading|projects)\/(?:([a-z0-9-]+)\/)?$/.exec(route);
  if (!match || !existsSync(join(mobileConfig.ci.collect.staticDistDir, route, 'index.html'))) {
    throw new Error(`Missing or invalid Lighthouse route: ${route}`);
  }
  const [, collection, slug] = match;
  return {
    url: `http://localhost${route}`,
    budget: routeBudget(`https?://[^/]+${route}$`, slug ? (collection === 'paper-reading' ? 'paper' : 'article') : 'archive'),
  };
});

if (scoped?.length === 0) throw new Error('Skip Lighthouse when there are no affected routes');

const fullUrls = [
  'http://localhost/',
  'http://localhost/blog/',
  'http://localhost/projects/',
  'http://localhost/learn/',
  'http://localhost/lab/ai/',
  'http://localhost/library/',
  'http://localhost/glossary/',
  'http://localhost/about/',
  'http://localhost/notes/',
  'http://localhost/graph/',
  'http://localhost/journey/',
  'http://localhost/talks/',
  'http://localhost/blog/decisions/',
  'http://localhost/en/blog/',
  'http://localhost/paper-reading/',
  'http://localhost/blog/64-ai-agent-guide/',
  'http://localhost/blog/100-gemini-3-8-flash-coding-agent-workflow/',
  'http://localhost/blog/159-ocr-field-normalization/',
];
const fullBudgets = [
  ...mobileConfig.ci.assert.assertMatrix,
  routeBudget('https?://[^/]+/en/blog/$', 'archive'),
  routeBudget('https?://[^/]+/blog/100-gemini-3-8-flash-coding-agent-workflow/$', 'article'),
  routeBudget('https?://[^/]+/blog/159-ocr-field-normalization/$', 'article'),
];

// CI splits the routes across parallel jobs: LIGHTHOUSE_SHARD="2/4" audits every
// fourth route starting with the second. Each route keeps its full budget.
const shard = process.env.LIGHTHOUSE_SHARD ? /^(\d+)\/(\d+)$/.exec(process.env.LIGHTHOUSE_SHARD) : ['', '1', '1'];
const [index, total] = (shard ?? []).slice(1).map(Number);
if (!shard || !(total >= 1 && index >= 1 && index <= total)) {
  throw new Error(`Invalid LIGHTHOUSE_SHARD: ${process.env.LIGHTHOUSE_SHARD}`);
}
const allUrls = scoped?.map(({ url }) => url) ?? fullUrls;
const urls = allUrls.filter((_, position) => position % total === index - 1);
if (urls.length === 0) throw new Error(`Lighthouse shard ${index}/${total} has no routes`);
const budgets = (scoped?.map(({ budget }) => budget) ?? fullBudgets)
  .filter(({ matchingUrlPattern }) => urls.some((url) => new RegExp(matchingUrlPattern).test(url)));

module.exports = {
  ci: {
    ...mobileConfig.ci,
    collect: {
      ...mobileConfig.ci.collect,
      url: urls,
      // PR runners share CPU with other jobs. Use three samples so a single
      // scheduling spike cannot fail an otherwise healthy TBT budget.
      numberOfRuns: 3,
    },
    assert: {
      ...mobileConfig.ci.assert,
      assertMatrix: budgets,
    },
  },
};
