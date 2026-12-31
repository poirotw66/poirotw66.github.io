import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const mobile = require('../lighthouserc.mobile.cjs');
const pr = require('../lighthouserc.pr.cjs');
const { routeBudget } = require('../lighthouserc.budgets.cjs');

function assertionsFor(config, url) {
  const matches = config.ci.assert.assertMatrix.filter(({ matchingUrlPattern }) => new RegExp(matchingUrlPattern).test(url));
  assert.equal(matches.length, 1, `${url} must have exactly one route budget`);
  return matches[0].assertions;
}

for (const [name, config] of [['mobile', mobile], ['PR', pr]]) {
  test(`${name} audit routes have exactly one budget and retain quality assertions`, () => {
    for (const path of ['lab/ai','library','glossary','about','graph','journey','notes','talks']) {
      assert.ok(config.ci.collect.url.includes('http://localhost/'+path+'/'));
    }
    assert.equal(assertionsFor(config,'http://localhost/library/')['categories:seo'],undefined);
    for (const url of config.ci.collect.url) {
      const assertions = assertionsFor(config, url);
      assert.equal(assertions['categories:performance'][1].minScore, 0.95);
      assert.equal(assertions['categories:accessibility'][1].minScore, 1);
      assert.equal(assertions['largest-contentful-paint'][1].maxNumericValue, 3000);
    }
  });
}

test('PR blog articles use the article transfer budget, independently of archive budgets', () => {
  for (const slug of ['64-ai-agent-guide', '100-gemini-3-8-flash-coding-agent-workflow', '159-ocr-field-normalization']) {
    assert.ok(pr.ci.collect.url.includes(`http://localhost/blog/${slug}/`));
    assert.equal(assertionsFor(pr, `http://localhost/blog/${slug}/`)['total-byte-weight'][1].maxNumericValue, 400 * 1024);
  }
  for (const route of ['/blog/', '/en/blog/', '/paper-reading/']) {
    assert.equal(assertionsFor(pr, `http://localhost${route}`)['total-byte-weight'][1].maxNumericValue, 850 * 1024);
  }
});

test('search and error pages stay exempt from indexing assertions', () => {
  for (const route of ['/search/', '/404.html']) {
    assert.equal(assertionsFor(mobile, `http://localhost${route}`)['categories:seo'], undefined);
  }
});

test('unknown named budgets fail instead of silently disabling assertions', () => {
  assert.throws(() => routeBudget('.*', 'missing'), /Unknown mobile budget/);
});

test('scoped CI keeps three samples and applies the right budget to each affected route', (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'lighthouse-routes-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const routes = ['/blog/', '/blog/164-example/', '/en/paper-reading/', '/en/paper-reading/123-example/'];
  for (const route of routes) {
    const directory = path.join(cwd, 'dist', route);
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, 'index.html'), '');
  }
  const configPath = fileURLToPath(new URL('../lighthouserc.pr.cjs', import.meta.url));
  const loadConfig = (selected, shard) => JSON.parse(execFileSync(process.execPath,
    ['-p', 'JSON.stringify(require(process.argv[1]))', configPath],
    { cwd, env: { ...process.env, LIGHTHOUSE_ROUTES: JSON.stringify(selected), ...(shard ? { LIGHTHOUSE_SHARD: shard } : {}) }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }));

  const config = loadConfig(routes);
  assert.equal(config.ci.collect.numberOfRuns, 3);
  assert.deepEqual(config.ci.collect.url, routes.map((route) => 'http://localhost' + route));
  assert.deepEqual(config.ci.collect.url.map((url) => assertionsFor(config, url)['total-byte-weight'][1].maxNumericValue),
    [850, 400, 850, 500].map((size) => size * 1024));
  assert.equal(loadConfig(null).ci.collect.url.length, 18);
  assert.throws(() => loadConfig(['/blog/missing/']), /Missing or invalid Lighthouse route/);
});

test('parallel Lighthouse shards cover every route exactly once with its own budget and three samples', (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'lighthouse-shards-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const configPath = fileURLToPath(new URL('../lighthouserc.pr.cjs', import.meta.url));
  const load = (shard) => JSON.parse(execFileSync(process.execPath,
    ['-p', 'JSON.stringify(require(process.argv[1]))', configPath],
    { cwd, env: { ...process.env, LIGHTHOUSE_ROUTES: 'null', LIGHTHOUSE_SHARD: shard }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }));
  const seen = [];
  for (const shard of ['1/4', '2/4', '3/4', '4/4']) {
    const config = load(shard);
    assert.equal(config.ci.collect.numberOfRuns, 3);
    for (const url of config.ci.collect.url) {
      const full = assertionsFor(pr, url);
      assert.deepEqual(assertionsFor(config, url), full, url);
    }
    assert.equal(config.ci.assert.assertMatrix.length, config.ci.collect.url.length);
    seen.push(...config.ci.collect.url);
  }
  assert.deepEqual(seen.sort(), [...pr.ci.collect.url].sort());
  for (const shard of ['0/4', '5/4', 'x', '1/0']) assert.throws(() => load(shard), /Invalid LIGHTHOUSE_SHARD/, shard);
});
