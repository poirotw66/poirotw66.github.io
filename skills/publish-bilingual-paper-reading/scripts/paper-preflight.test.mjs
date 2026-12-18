import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { inspect, inventory } from './paper-preflight.mjs';
import { pathToFileURL } from 'node:url';

const { PAPER_READING_PATHS } = await import(pathToFileURL(path.resolve('src/data/paperReadingPaths.ts')).href);

test('numeric allocation counts bilingual pairs once and protects published aliases', () => {
  const a = '100-dirtflow-minecraft-world-editing';
  const b = '100-librarian-agents-anticipatory-workspaces';
  assert.deepEqual(inventory(['99-old', a, b, a, '107-last']), { next: '108', errors: [] });
  assert.equal(inventory([a, b, '0100-other']).errors.length, 1);
  assert.equal(inventory(['999-note', '1000-new']).next, '1001');
  assert.equal(inventory(['108-first', '108-second']).errors.length, 1);
});

test('checks real taxonomy, path membership and both localized discovery previews', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'paper-preflight-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, 'src/content/paperReading');
  fs.mkdirSync(path.join(dir, 'en'), { recursive: true });
  fs.mkdirSync(path.join(root, 'public/paperReading/9999-reserved'), { recursive: true });
  const slug = PAPER_READING_PATHS[0].slugs[0];
  const preview = 'essence: [["a","one"],["b","two"],["c","three"],["d","four"]]';
  function write(name, locale, topic, points) {
    fs.writeFileSync(path.join(dir, locale, name + '.md'),
      '---\ntopics:\n  - ' + topic + '\n' + points + '\n---\n');
  }
  const check = () => inspect(process.cwd(), [slug], root);
  write(slug, '', 'retrieval-rag', preview);
  write(slug, 'en', 'retrieval-rag', preview);
  assert.deepEqual(await check(), { next: '10000', errors: [], count: 1 });
  write(slug, 'en', 'generative-ai', '');
  const errors = (await check()).errors.join('\n');
  assert.match(errors, /invalid topics/);
  assert.match(errors, /topic order differs/);
  assert.match(errors, /four .*essence/);
  write(slug, 'en', 'retrieval-rag', preview.replace('four', '**'));
  assert.match((await check()).errors.join('\n'), /non-empty/);
  const legacy = '## The paper in 90 seconds\n' + '- **Point** Answer\n'.repeat(4);
  write(slug, 'en', 'retrieval-rag', '');
  fs.appendFileSync(path.join(dir, 'en', slug + '.md'), legacy);
  assert.deepEqual((await inspect(process.cwd(), [], root)).errors, []);
  assert.match((await check()).errors.join('\n'), /four .*essence/);
  write('9998-unassigned', '', 'retrieval-rag', preview);
  assert.match((await check()).errors.join('\n'), /assign exactly one reading path/);
});
