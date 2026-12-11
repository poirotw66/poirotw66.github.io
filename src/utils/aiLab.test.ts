import assert from 'node:assert/strict';
import test from 'node:test';
import { accuracy, cost, ranking, retrieve, route } from './aiLab.ts';

test('retrieval chunks within documents, filters before ranking and caps the returned list', () => {
  const base = { en: true, question: 0, chunk: 1, weight: 0.4, threshold: 0.1, rerank: false, k: 3 };
  const initial = retrieve(base);
  assert.equal(initial.total, 12);
  assert.equal(initial.hits.length, 3);
  assert.equal(initial.hits[0].id, 'A2');
  assert.equal(retrieve({ ...base, chunk: 3 }).total, 4);
  assert.equal(retrieve({ ...base, k: 1 }).hits.length, 1);
  assert.equal(retrieve({ ...base, threshold: 1 }).qualified, 0);
  assert.notEqual(retrieve({ ...base, rerank: true }).hits[0].id, initial.hits[0].id);
  assert.equal(retrieve({ ...base, en: false, question: 2, weight: 0 }).hits[0].id, 'C2');
});

test('routing deduplicates repeated intents, preserves multiple tasks and clarifies unknowns', () => {
  assert.deepEqual(route('密碼和密碼，還有網路'), ['password', 'network']);
  assert.deepEqual(route('Install apps, request access'), ['software', 'access']);
  assert.deepEqual(route('What now?'), ['clarify']);
});

test('partial credit affects weighted accuracy only', () => {
  assert.deepEqual(accuracy(96, 4, 0, .5), { count: 100, strict: .96, weighted: .98 });
  assert.equal(accuracy(0, 0, 0, .5), null);
});

test('rankings average per-query scores including misses and penalize late hits', () => {
  const metrics = ranking('A B C | B C\nD E F | G')!;
  assert.equal(metrics.precision, 1 / 3);
  assert.equal(metrics.recall, .5);
  assert.equal(metrics.f1, .4);
  assert.equal(metrics.mrr, .25);
  assert.ok(metrics.ndcg < ranking('B C A | B C\nD E F | G')!.ndcg);
  assert.equal(ranking('A B | A B C')!.ndcg, 1);
  for (const bad of ['a', 'A a | A', '|', '', 'A | A | A', 'A | A A']) assert.equal(ranking(bad), null);
});

test('cache discounts apply only to the specified input share', () => {
  const fees = { input: 2, cached: .5, output: 8 };
  assert.deepEqual(cost(1e6, 1e6, .5, 4, 30, fees), { perRequest: 9.25, daily: 37, monthly: 1110, saved: 90 });
  assert.equal(cost(1e6, 0, 0, 1, 30, fees).saved, 0);
});
