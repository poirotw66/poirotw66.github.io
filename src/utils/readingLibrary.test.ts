import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeLibrary, encodeLibrary, mergeEntries, readingPath } from './readingLibrary.ts';

const entry = { path: '/blog/64-ai-agent-guide/', visited: 100, progress: 58, saved: true, complete: false };
const catalog = new Set([entry.path]);

test('reading status is shared across translations and chapter links', () => {
  for (const url of ['/en/blog/64-ai-agent-guide/#tools', entry.path, '/blog/64-AI-agent-guide?x=1']) {
    assert.equal(readingPath(url), entry.path);
  }
});

test('reading backups round-trip and merge once per work using the latest visit', () => {
  const current = decodeLibrary(encodeLibrary([entry]), catalog);
  assert.deepEqual(current, [entry]);
  const newer = { ...entry, visited: 101, complete: true };
  assert.deepEqual(mergeEntries(current, [newer]), [newer]);
  assert.deepEqual(mergeEntries([newer], current), [newer]);
});

test('invalid and unrecognized backup destinations never reach the library', () => {
  for (const path of ['https://example.com/', '//example.com/', '/blog/../', '/blog/unknown/', '/blog/abc/?q=1', '/en/blog/abc/']) {
    assert.throws(() => decodeLibrary(encodeLibrary([{ ...entry, path }]), catalog));
  }
  for (const invalid of [{ saved: 1 }, { visited: -1 }, { progress: 101 }, { complete: 'false' }]) {
    assert.throws(() => decodeLibrary(JSON.stringify({ version: 1, items: [{ ...entry, ...invalid }] })));
  }
  assert.throws(() => decodeLibrary(encodeLibrary([entry, entry])));
  assert.throws(() => decodeLibrary('{"version":2,"items":[]}'));
});
