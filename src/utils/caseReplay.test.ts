import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { replay, replayProjects, runChecks, start } from './caseReplay.ts';

test('every project builds a non-empty set of verified fixture records', () => {
  for (const project of replayProjects) {
    const records = runChecks(project);
    assert.ok(records.length >= 3);
    assert.ok(records.every(({ actual, expected }) => actual.outcome === expected));
  }
});

test('a stale index affects only the older wording, a stale release affects both', () => {
  for (const request of ['where', 'form'] as const) {
    const stale = replay({ ...start, request, fault: 'job' });
    assert.equal(stale.published, 'v1');
    assert.equal(stale.citation, 'v1');
    assert.equal(stale.answer, 'email');
    const hit = replay({ ...start, request, fault: 'index' });
    assert.equal(hit.published, 'v2');
    assert.equal(hit.citation, request === 'where' ? 'v1' : 'v2');
    assert.equal(hit.route, request === 'where' ? 'hybrid' : 'faq');
    const retained = replay({ ...start, request, fault: 'history' });
    assert.equal(retained.citation, 'v2');
    assert.equal(retained.answer, 'email');
    assert.equal(replay({ ...start, request }).answer, 'online');
  }
});

test('clarification skips retrieval and a handoff requires both a miss and consent', () => {
  for (const request of ['vague', 'where', 'form', 'unknown'] as const) {
    for (const consent of ['pending', 'no', 'yes'] as const) {
      const result = replay({ ...start, request, consent });
      assert.equal(result.tickets, Number(request === 'unknown' && consent === 'yes'));
      if (request === 'vague' || request === 'unknown') {
        assert.equal(result.citation, null);
        assert.equal(result.answer, null);
      }
      if (request === 'vague') assert.equal(result.route, 'clarify');
    }
  }
});
