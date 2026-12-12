import assert from 'node:assert/strict';
import test from 'node:test';
import { hasMathContent } from './mathContent.ts';

test('loads styles for each rendered math form', () => {
  for (const body of ['Compare $x$ with y', '$$\nx\n$$', '~~~math\nx\n~~~'])
    assert.equal(hasMathContent(body), true);
});

test('prices and snippets do not load formula styles', () => {
  for (const body of ['\\$12 and \\$30', '`$x$`', '~~~sh\necho "$HOME $USER"\n~~~'])
    assert.equal(hasMathContent(body), false);
});
