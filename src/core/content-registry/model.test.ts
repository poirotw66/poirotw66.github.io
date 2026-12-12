import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry, type Resource } from './model.ts';
function item(url: string, type: Resource['type'] = 'blog'): Resource {
  return { url, type, title: url, date: '', description: '', tags: [], category: '' };
}
test('canonical IDs reject duplicates and missing nodes', () => {
  assert.throws(() => createRegistry([item('/a/'), item('/en/a/')]), /duplicate/);
  const catalog = createRegistry([item('/a/')]);
  assert.throws(() => catalog.connect('/a/', '/b/', 'article'), /Invalid/);
  assert.throws(() => catalog.connect('/a/', '/a/', 'article'), /Invalid/);
});
test('curated order, backlinks and one-hop recommendations are stable', () => {
  const c = createRegistry([
    item('/en/a/'),
    item('/en/p/', 'projects'),
    item('/en/s/', 'slides'),
    item('/en/e/', 'experiments'),
  ]);
  c.connect('/s/', '/a/', 'article');
  c.connect('/s/', '/e/', 'experiment');
  c.connect('/p/', '/a/', 'article');
  c.connect('/p/', '/a/', 'article');
  assert.equal(c.related('/a/', 'article').length, 0);
  assert.deepEqual(
    c.next('/a/').map((r) => r.url),
    ['/en/s/', '/en/e/', '/en/p/'],
  );
});

test('isolated readings prefer specific shared tags and never self-link', () => {
  const source = { ...item('/a/'), tags: ['common', 'specific'] };
  const broad = { ...item('/b/'), tags: ['common'] };
  const focused = { ...item('/c/', 'paperReading'), tags: ['specific'] };
  const c = createRegistry([source, broad, focused, { ...broad, url: '/d/' }]);
  assert.deepEqual(c.next('/a/'), [focused]);
  assert.deepEqual(createRegistry([source]).next('/a/'), []);
});
