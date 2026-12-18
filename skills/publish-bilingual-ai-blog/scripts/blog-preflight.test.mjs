import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { inspect, inventory, validatePair } from './blog-preflight.mjs';

const article = {
  title: 'Example', description: 'A test', category: 'Creator Tools',
  tldr: ['One takeaway'], audience: ['Readers'], tags: ['AI'],
  image: '/blog/99-example/title_image.webp',
};

test('allocates numerically across article and asset names and catches ambiguous routes', () => {
  assert.equal(inventory(['99-z.md', '100-a.mdx'], ['102-reserved']).next, '103');
  assert.equal(inventory(['99-z.md', '100-a.mdx'], []).next, '101');
  assert.match(inventory(['99-z.md', '099-another.md'], []).errors.join(), /Duplicate/);
  assert.match(inventory(['99-z.md', '99-z.mdx'], []).errors.join(), /Duplicate/);
});

test('accepts standalone articles and checks complete matching topic paths including zero order', () => {
  assert.deepEqual(validatePair(article, article, true), []);
  const guide = { ...article, cluster: 'ai-agent', clusterRole: 'pillar', clusterOrder: 0 };
  assert.deepEqual(validatePair(guide, guide, true), []);
  for (const delta of [{ category: 'Unknown' }, { cluster: 'missing' }, { clusterRole: 'wrong' },
    { clusterOrder: -1 }, { clusterOrder: 0.5 }]) {
    const bad = { ...guide, ...delta };
    assert.ok(validatePair(bad, bad, true).length);
  }
  assert.match(validatePair(article, { ...article, clusterRole: 'case' }, true).join(), /incomplete/);
  assert.match(validatePair(guide, { ...guide, clusterOrder: 2 }, true).join(), /mismatch/);
});

test('rejects empty, malformed and oversized summaries while respecting legacy omissions', () => {
  for (const key of ['tldr', 'audience']) {
    for (const value of ['string', [], [null], ['  '], Array(5).fill('line')]) {
      assert.match(validatePair(article, { ...article, [key]: value }, true).join(), new RegExp(key));
    }
    const legacy = { ...article };
    delete legacy[key];
    assert.deepEqual(validatePair(legacy, legacy, false), []);
    assert.ok(validatePair(legacy, legacy, true).length);
  }
});

test('checks both directories, decision numbers, selected covers and ambiguous input', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-check-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, 'src/content/blog');
  fs.mkdirSync(path.join(dir, 'en'), { recursive: true });
  fs.mkdirSync(path.join(root, 'public/blog/101-reserved'), { recursive: true });
  function write(locale, name) {
    const fields = Object.entries({ ...article, decisionNumber: 1 })
      .map(([key, value]) => key + ': ' + JSON.stringify(value)).join('\n');
    fs.writeFileSync(path.join(dir, locale, name), '---\n' + fields + '\n---\nText');
  }
  write('en', '99-example.md');
  assert.match((await inspect(root)).errors.join(), /99-example.md/);
  write('', '99-example.md');
  const result = await inspect(root);
  assert.deepEqual(result.errors, []);
  assert.equal(result.next, '102');
  assert.match((await inspect(root, ['99'])).errors.join(), /title_image.webp/);
  assert.match((await inspect(root, ['99', '99-example'])).errors.join(), /repeated/);
  assert.match((await inspect(root, ['99-ex'])).errors.join(), /Unknown/);
  for (const locale of ['', 'en']) write(locale, '100-other.mdx');
  assert.match((await inspect(root)).errors.join(), /duplicate decisionNumber/);
});
