const mobileConfig = require('./lighthouserc.mobile.cjs');
const { routeBudget } = require('./lighthouserc.budgets.cjs');

module.exports = {
  ci: {
    ...mobileConfig.ci,
    collect: {
      ...mobileConfig.ci.collect,
      url: [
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
      assertMatrix: [
        ...mobileConfig.ci.assert.assertMatrix,
        routeBudget('https?://[^/]+/en/blog/$', 'archive'),
        routeBudget('https?://[^/]+/blog/100-gemini-3-8-flash-coding-agent-workflow/$', 'article'),
        routeBudget('https?://[^/]+/blog/159-ocr-field-normalization/$', 'article'),
      ],
    },
  },
};
