import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { classifyChangedFiles, classifySiteChanges, isPureProseEdit, lighthouseShards } from './classify-site-changes.mjs';

const header = '---\ntitle: Demo\nupdatedDate: 2026-10-20\n---\n';
const article = `${header}## Mechanism\n\nA small explanation.\n\n[Source](https://example.org/paper)\n`;
const contentPath = 'src/content/paperReading/example.md';

function repository(t, files = { [contentPath]: article }) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'site-change-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '-q');
  const write = (name, value) => {
    const target = path.join(cwd, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, value);
  };
  const commit = () => {
    git('add', '-A');
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.org', 'commit', '-qm', 'Fixture');
    return git('rev-parse', 'HEAD');
  };
  for (const [name, value] of Object.entries(files)) write(name, value);
  return { cwd, write, git, commit, base: commit() };
}

test('plain bilingual prose may change while existing protected code, math and links stay identical', () => {
  for (const text of ['A small explanation.', '這是一段方法說明。']) {
    const before = `${header}## Heading\n\n${text}\n\n\`\`\`text\ncode content\n\`\`\`\n\n$$\nx + y\n$$\n\n[Paper](https://example.org/paper)\n`;
    assert.equal(isPureProseEdit(before, before.replace(text, 'A clearer method explanation.')), true);
  }
});

test('metadata, rendering syntax, protected blocks and large prose growth retain Lighthouse', () => {
  for (const changed of [
    article.replace('2026-10-20', '2026-10-30'),
    article.replace('## Mechanism', '## Evidence'),
    article.replace('A small explanation.', '**A clearer explanation.**'),
    article.replace('https://example.org/paper', 'https://example.org/revision'),
    article.replace('A small explanation.', '![Evidence](/figure.webp)'),
    article.replace('A small explanation.', '$x + y$'),
    article.replace('A small explanation.', '| Metric | Value |\n| --- | --- |'),
    article.replace('A small explanation.', 'A small explanation.\nAnother paragraph.'),
    article.replace('A small explanation.', 'Long explanation '.repeat(100)),
  ]) assert.equal(isPureProseEdit(article, changed), false, changed);
  for (const body of [
    '```text\nplain code\n```',
    '$$\nplain math\n$$',
    'A **bold** token and plain explanation.',
    'An address: person@example.org',
    'A link: www.example.org',
    'A setext heading\n====',
    '<script>\nplain code\n</script>',
  ]) {
    assert.equal(isPureProseEdit(header + body, header + body.replace('plain', 'changed').replace('person', 'other').replace('example.org', 'example.net').replace('A setext', 'Another setext')), false, body);
  }
});

test('prose preserves other gate decisions while Lighthouse targets the article and archive', () => {
  const result = classifyChangedFiles([
    { status: 'M', file: contentPath, before: article, after: article.replace('small', 'clearer') },
    { status: 'A', file: 'docs/review.md' },
    { status: 'M', file: 'ops/editorial/paper-radar/ledger.json' },
  ]);
  assert.deepEqual(result, { performance: false, homepage: false, proseOnly: [contentPath], fallback: false, lighthouseRoutes: ['/paper-reading/', '/paper-reading/example/'] });
  for (const file of ['src/pages/en/index.astro', 'public/css/home.css', 'src/data/homeRoadmap.ts']) {
    assert.deepEqual(classifyChangedFiles([{ status: 'M', file }]), { performance: true, homepage: true, proseOnly: [], fallback: false, lighthouseRoutes: null });
  }
  for (const file of ['public/cover.webp', 'src/styles/article.css', 'src/utils/render.ts', 'new-config.ini', 'scripts/generate-body-images.mjs']) {
    assert.equal(classifyChangedFiles([{ status: 'M', file }]).performance, true, file);
  }
});

test('new, deleted, type-changed, renamed and malformed content changes cannot become prose-only skips', () => {
  for (const status of ['A', 'D', 'T']) {
    assert.equal(classifyChangedFiles([{ status, file: contentPath, before: article, after: article.replace('small', 'clearer') }]).performance, true, status);
  }
  assert.equal(classifyChangedFiles([{ status: 'D', file: contentPath }, { status: 'A', file: 'src/content/paperReading/renamed.md', after: article }]).performance, true);
  assert.equal(classifyChangedFiles([{ status: 'M', file: contentPath }]).performance, true);
  assert.equal(classifyChangedFiles([{ status: 'unexpected', file: contentPath }]).fallback, true);
});

test('workflow CLI emits GitHub output using committed Unicode paths without reading dirty edits', (t) => {
  const name = 'src/content/blog/en/unicode-測試.md';
  const repo = repository(t, { [name]: article });
  repo.write(name, article.replace('small', 'clearer'));
  const head = repo.commit();
  repo.write(name, article.replace('A small explanation.', '<script>dirty edit</script>'));
  const output = path.join(repo.cwd, 'output');
  execFileSync(process.execPath, [fileURLToPath(new URL('./classify-site-changes.mjs', import.meta.url))], {
    cwd: repo.cwd,
    env: { ...process.env, BASE_SHA: repo.base, HEAD_SHA: head, GITHUB_OUTPUT: output },
  });
  assert.equal(fs.readFileSync(output, 'utf8'), 'performance=false\nhomepage=false\nlighthouse_routes=null\nlighthouse_shards=["1/4","2/4","3/4","4/4"]\n');
  for (const base of [undefined, '0'.repeat(40), 'f'.repeat(40), 'HEAD']) {
    assert.deepEqual(classifySiteChanges({ cwd: repo.cwd, base, head }), { performance: true, homepage: true, proseOnly: [], fallback: true, lighthouseRoutes: null });
  }
  assert.equal(classifySiteChanges({ cwd: path.join(repo.cwd, 'missing'), base: repo.base, head }).fallback, true);
  assert.deepEqual(classifySiteChanges({ cwd: repo.cwd, base: head, head }), { performance: false, homepage: false, proseOnly: [], fallback: false, lighthouseRoutes: [] });
});

test('bilingual article and cover additions audit only the pair and its archive entrances', (t) => {
  const repo = repository(t);
  const files = [
    'src/content/blog/164-example.md',
    'src/content/blog/en/164-example.md',
    'public/blog/164-example/title_image.webp',
  ];
  files.forEach((file) => repo.write(file, article));
  const head = repo.commit();
  const expected = ['/blog/', '/blog/164-example/', '/en/blog/', '/en/blog/164-example/'];
  assert.deepEqual(classifySiteChanges({ cwd: repo.cwd, base: repo.base, head }).lighthouseRoutes, expected);

  repo.write(files[2], 'New cover');
  const replacement = repo.commit();
  assert.deepEqual(classifySiteChanges({ cwd: repo.cwd, base: head, head: replacement }).lighthouseRoutes, expected);

  files.forEach((file) => fs.unlinkSync(path.join(repo.cwd, file)));
  const removed = repo.commit();
  assert.deepEqual(classifySiteChanges({ cwd: repo.cwd, base: replacement, head: removed }).lighthouseRoutes, ['/blog/', '/en/blog/']);
});

test('an asset pipeline or shared layout change retains the full suite with article changes', () => {
  const articleChange = { status: 'A', file: 'src/content/blog/new.md' };
  for (const file of ['src/layouts/Layout.astro', 'scripts/generate-responsive-covers.mjs', 'public/css/article.css']) {
    assert.equal(classifyChangedFiles([articleChange, { status: 'M', file }]).lighthouseRoutes, null);
  }
  assert.deepEqual(classifyChangedFiles([{ status: 'M', file: 'docs/notes.md' }]).lighthouseRoutes, []);
});

test('reading-path slug additions audit the paper archives and the listed papers only', (t) => {
  const pathsFile = 'src/data/paperReadingPaths.ts';
  const paths = "export const PATHS = [\n  {\n    id: 'retrieval-systems',\n    slugs: [\n      '101-degradis',\n    ],\n  },\n];\n";
  const paper = 'src/content/paperReading/108-agentic-rag.md';
  const repo = repository(t, { [pathsFile]: paths, [contentPath]: article });
  repo.write(paper, article);
  repo.write(paper.replace('paperReading/', 'paperReading/en/'), article);
  repo.write(pathsFile, paths.replace("'101-degradis',\n", "'101-degradis',\n      '108-agentic-rag',\n"));
  const head = repo.commit();
  const expected = ['/en/paper-reading/', '/en/paper-reading/108-agentic-rag/', '/paper-reading/', '/paper-reading/108-agentic-rag/'];
  assert.deepEqual(classifySiteChanges({ cwd: repo.cwd, base: repo.base, head }).lighthouseRoutes, expected);

  for (const edited of [paths.replace("id: 'retrieval-systems'", "id: 'agent-systems'"), paths.replace('slugs: [', 'slugs: [\n      // note')]) {
    assert.equal(classifyChangedFiles([{ status: 'M', file: pathsFile, before: paths, after: edited }]).lighthouseRoutes, null, edited);
  }
  assert.equal(classifyChangedFiles([{ status: 'M', file: pathsFile }]).lighthouseRoutes, null);
  assert.equal(classifyChangedFiles([{ status: 'A', file: pathsFile, after: paths }]).lighthouseRoutes, null);
});

test('Lighthouse shards spread a few routes per parallel job and skip when nothing changed', () => {
  assert.deepEqual(lighthouseShards(null), ['1/4', '2/4', '3/4', '4/4']);
  assert.deepEqual(lighthouseShards([]), []);
  assert.deepEqual(lighthouseShards(['/blog/', '/blog/a/']), ['1/1']);
  assert.deepEqual(lighthouseShards(['/a/', '/b/', '/c/', '/d/']), ['1/2', '2/2']);
  assert.equal(lighthouseShards(Array.from({ length: 40 }, (_, i) => `/blog/${i}/`)).length, 4);
});
