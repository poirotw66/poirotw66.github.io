import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewItem } from './review-content.mjs';

test('review reminder dates are not treated as factual verification', () => {
  const data = { title:'API pricing', pubDate:'2026-01-01', updatedDate:'2026-01-02' };
  const record = reviewItem('blog',data,'api','2026-02-01');
  assert.equal(record.reviewed, null);
  assert.equal(record.due,'2026-02-01');
  assert.equal(record.state,'due');
  const checked = reviewItem('blog',{...data,reviewPolicy:'api',reviewedDate:'2026-01-01'},'api','2026-02-01');
  assert.equal(checked.due,'2026-03-02');
  assert.equal(checked.state,'scheduled');
});

test('papers and projects only enter the queue on a supplied change', () => {
  for (const collection of ['paperReading','projects']) {
    const args = [collection,{title:'SDK',pubDate:'2025-01-01'},'sample','2026-02-01'];
    assert.equal(reviewItem(...args).state,'event');
    assert.equal(reviewItem(...args,true).state,'changed');
  }
});
