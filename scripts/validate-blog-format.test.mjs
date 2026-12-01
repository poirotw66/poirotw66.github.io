import test from 'node:test';
import assert from 'node:assert/strict';
import { validateBlogDocument } from './validate-blog-format.mjs';

const frontmatter = `---
title: Test
showToc: true
---
`;

test('accepts localized Huahua callouts and localized English links', () => {
  const source = `${frontmatter}
> **Huahua's engineering note**
>
> Keep the production boundary explicit.

[Related](/en/blog/64-ai-agent-guide/)
`;
  assert.deepEqual(validateBlogDocument(source, 'en'), []);
});

test('rejects unstable legacy formatting outside code fences', () => {
  const source = `${frontmatter}
---
> [!TIP]
> Advice
> **花花的一句話**：Legacy text
<img src="/x.webp" style="width:40%">
[Related](/blog/64-ai-agent-guide/)
## 🚀 Decorative heading
`;
  const errors = validateBlogDocument(source, 'en');
  assert.equal(errors.length, 7);
});

test('ignores examples inside fenced code blocks', () => {
  const source = `${frontmatter}
\`\`\`markdown
---
> [!NOTE]
### Example heading
\`\`\`
`;
  assert.deepEqual(validateBlogDocument(source, 'zh'), []);
});

test('reports the source line of a TOC heading before the first chapter', () => {
  const source = `${frontmatter}
### Missing chapter

## Chapter
`;
  assert.deepEqual(validateBlogDocument(source, 'en', 'article.md'), [
    'article.md:6: H3 skips H2 before the first article chapter',
  ]);
});

test('does not require a chapter before subsections when the TOC is disabled', () => {
  const source = `${frontmatter.replace('showToc: true', 'showToc: false')}
### Section
`;
  assert.deepEqual(validateBlogDocument(source, 'en'), []);
});

test('accepts sections and nested subsections beneath the article title', () => {
  const source = `${frontmatter}
## Chapter

### Subsection

#### Example

## Next chapter
`;
  assert.deepEqual(validateBlogDocument(source, 'en'), []);
});

test('rejects unescaped currency dollars outside code fences', () => {
  const source = `${frontmatter}
| Model | Price |
| --- | --- |
| Sol | US$5 / NT$160 |
`;
  const errors = validateBlogDocument(source, 'en');
  assert.equal(errors.length, 1);
  assert.match(errors[0], /unescaped currency dollar/);
});

test('accepts escaped currency dollars', () => {
  const source = `${frontmatter}
| Model | Price |
| --- | --- |
| Sol | US\\$5 / NT\\$160 |
`;
  assert.deepEqual(validateBlogDocument(source, 'en'), []);
});
