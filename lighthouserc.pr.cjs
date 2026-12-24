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

module.exports = {
  ci: {
    ...mobileConfig.ci,
    collect: {
      ...mobileConfig.ci.collect,
      url: scoped?.map(({ url }) => url) ?? [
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
      ],
      // PR runners share CPU with other jobs. Use three samples so a single
      // scheduling spike cannot fail an otherwise healthy TBT budget.
      numberOfRuns: 3,
    },
    assert: {
      ...mobileConfig.ci.assert,
      assertMatrix: scoped?.map(({ budget }) => budget) ?? [
        ...mobileConfig.ci.assert.assertMatrix,
        routeBudget('https?://[^/]+/en/blog/$', 'archive'),
        routeBudget('https?://[^/]+/blog/100-gemini-3-8-flash-coding-agent-workflow/$', 'article'),
        routeBudget('https?://[^/]+/blog/159-ocr-field-normalization/$', 'article'),
      ],
    },
  },
};
