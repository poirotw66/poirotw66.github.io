import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateReadingMinutes } from './readingTime.ts';

test('counts prose between two Markdown thematic breaks', () => {
  const body = `Intro\n\n---\n\n${'word '.repeat(210)}\n\n---\n\nConclusion`;

  assert.equal(estimateReadingMinutes(body), 2);
});
