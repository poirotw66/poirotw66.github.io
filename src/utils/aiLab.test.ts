import assert from 'node:assert/strict';
import test from 'node:test';
import { accuracy, allocateContext, cosine, cost, hybrid, ranking, rerank, retrieve, route, verifyClaims, workflow } from './aiLab.ts';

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

test('cosine compares directions and skips undefined zero vectors', () => {
  assert.equal(cosine([3, 4], [6, 8]), 1);
  assert.equal(cosine([10, 0], [0, 2]), 0);
  assert.equal(cosine([0, 0], [1, 2]), null);
  assert.deepEqual(hybrid(true, 0, 0, [0, 0]), []);
});

test('hybrid search shifts the first match between topic and exact title', () => {
  for (const en of [true, false]) {
    assert.equal(hybrid(en, 0, 0)[0].id, 'B');
    assert.equal(hybrid(en, 0, 1)[0].id, 'A');
    assert.equal(hybrid(en, 1, 0)[0].id, 'C');
    assert.equal(hybrid(en, 2, 0)[0].id, 'D');
  }
});

test('reranking favors selected editions but never injects missing candidates', () => {
  for (const en of [true, false]) {
    const ranked = rerank(en, 0, 3, true, .6);
    assert.equal(ranked[0].id, 'B');
    assert.equal(ranked[0].rank, 2);
    assert.equal(rerank(en, 0, 3, false, .6)[0].id, 'A');
    assert.deepEqual(rerank(en, 0, 1, true, 1).map(d => d.id), ['A']);
    assert.deepEqual(rerank(en, 0, 4, true, 0).map(d => d.rank), [1, 2, 3, 4]);
  }
});

test('context allocation preserves priority, accounts for overhead and handles impossible reserves', () => {
  assert.deepEqual(allocateContext(2048, 512, 1024, 1280, false),
    { fixed: 128, keptHistory: 128, keptEvidence: 1280, dropped: 896, free: 0 });
  assert.deepEqual(allocateContext(2048, 512, 1024, 1280, true),
    { fixed: 128, keptHistory: 1024, keptEvidence: 384, dropped: 896, free: 0 });
  assert.equal(allocateContext(1024, 1024, 0, 0, true), null);
  assert.equal(allocateContext(1024, 128, 0, 0, false)?.free, 768);
});

test('workflow reaches a mock ticket only with a clear request, miss and explicit consent', () => {
  assert.deepEqual(workflow('miss', 'yes'), ['receive', 'search', 'ask', 'ticket']);
  assert.equal(workflow('miss', 'no').at(-1), 'stop');
  assert.equal(workflow('miss', 'wait').at(-1), 'wait');
  assert.equal(workflow('unclear', 'yes').at(-1), 'clarify');
  assert.equal(workflow('match', 'yes').at(-1), 'cite');
});

test('citation checks distinguish contradictions from absent evidence', () => {
  for (const en of [true, false]) {
    const statuses = (answer: number, citations: string[]) => verifyClaims(en, answer, citations).map(c => c.status);
    assert.deepEqual(statuses(0, ['A', 'B']), ['contradicted', 'supported', 'missing']);
    assert.deepEqual(statuses(0, ['B']), ['missing', 'supported', 'missing']);
    assert.deepEqual(statuses(1, ['A', 'B']), ['supported', 'supported']);
    assert.deepEqual(statuses(2, []), ['missing', 'missing', 'missing']);
  }
});
