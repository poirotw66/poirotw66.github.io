import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkMath from 'remark-math';
import { visit, EXIT } from 'unist-util-visit';

const parser = unified().use(remarkParse).use(remarkMath);

export function hasMathContent(body: string): boolean {
  if (!body.includes('$') && !body.includes('math')) return false;
  let found = false;
  visit(parser.parse(body), ['inlineMath', 'math', 'code'], node => {
    if (node.type === 'code' && node.lang !== 'math') return;
    found = true;
    return EXIT;
  });
  return found;
}
