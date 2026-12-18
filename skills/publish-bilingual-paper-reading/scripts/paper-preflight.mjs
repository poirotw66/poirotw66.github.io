import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { validPaperId } from './paper-id.mjs';

// Preserve the four published routes. A third use of either number still fails.
const publishedAliases = new Set([
  '100-dirtflow-minecraft-world-editing', '100-librarian-agents-anticipatory-workspaces',
  '101-degradis-visual-retrieval-robustness', '101-truthinsightbench-evidence-grounded-discovery',
]);

export function inventory(slugs) {
  const used = new Map();
  const errors = [];
  let highest = 0;
  for (const slug of new Set(slugs)) {
    const prefix = slug.match(/^(\d+)-/)?.[1];
    if (!prefix) continue;
    const number = Number(prefix);
    if (!Number.isSafeInteger(number)) throw Error('Invalid paper number: ' + slug);
    highest = Math.max(highest, number);
    const previous = used.get(number);
    if (previous && !(publishedAliases.has(slug) && publishedAliases.has(previous))) {
      errors.push('Duplicate paper number: ' + previous + ', ' + slug);
    }
    used.set(number, slug);
  }
  return { next: String(highest + 1).padStart(2, '0'), errors };
}

export async function inspect(root, requested = [], dataRoot = root) {
  // Resolve site code and locked dependencies in the checkout even for a personal skill.
  const load = (file) => import(pathToFileURL(path.join(root, file)).href);
  const { PAPER_READING_TOPIC_IDS } = await load('src/data/paperReadingTopics.mjs');
  const { PAPER_READING_PATHS } = await load('src/data/paperReadingPaths.ts');
  const { extractPaperEssence } = await load('src/utils/paperEssence.ts');
  const { parse } = createRequire(path.join(root, 'package.json'))('yaml');
  const content = path.join(dataRoot, 'src/content/paperReading');
  const dirs = [content, path.join(content, 'en')];
  const slugs = new Set(dirs.flatMap(dir => fs.readdirSync(dir)
    .filter(name => name.endsWith('.md')).map(name => name.slice(0, -3))));
  const paths = PAPER_READING_PATHS.flatMap(p => p.slugs);
  const assets = fs.readdirSync(path.join(dataRoot, 'public/paperReading'), { withFileTypes: true })
    .filter(entry => entry.isDirectory()).map(entry => entry.name);
  const { errors } = inventory(slugs);
  const { next } = inventory([...slugs, ...paths, ...assets]);
  for (const slug of requested) {
    if (!validPaperId(slug) || !slugs.has(slug)) errors.push('Unknown paper: ' + slug);
  }
  for (const slug of slugs) {
    if (paths.filter(s => s === slug.toLowerCase()).length !== 1) errors.push(slug + ': assign exactly one reading path');
    let zhTopics;
    for (const dir of dirs) {
      const file = path.join(dir, slug + '.md');
      try {
        const raw = fs.readFileSync(file, 'utf8');
        const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
        if (!match) throw Error('Missing frontmatter');
        const { topics, essence } = parse(match[1]);
        if (!Array.isArray(topics) || topics.length < 1 || topics.length > 3 ||
            topics.some(t => !PAPER_READING_TOPIC_IDS.includes(t))) {
          errors.push(file + ': invalid topics ' + JSON.stringify(topics));
        }
        if (dir === content) zhTopics = topics;
        else if (JSON.stringify(zhTopics) !== JSON.stringify(topics)) errors.push(slug + ': topic order differs');
        if (essence !== undefined || requested.includes(slug)) {
          if (!Array.isArray(essence) || essence.length !== 4 || essence.some(pair =>
            !Array.isArray(pair) || pair.length !== 2 || pair.some(v => typeof v !== 'string' || !v.trim()))) {
            throw Error('Expected four [label, text] pairs in essence');
          }
        }
        if (extractPaperEssence(raw.slice(match[0].length), essence).length !== 4) {
          throw Error('Incomplete discovery preview: add four essence points');
        }
      } catch (error) {
        errors.push(file + ': ' + error.message);
      }
    }
  }
  return { next, errors, count: slugs.size };
}

async function main([mode, ...ids]) {
  if (mode === '--publish' ? !ids.length || !ids.every(validPaperId) || new Set(ids).size !== ids.length
    : !['--all', '--next'].includes(mode) || ids.length) {
    throw Error('Use --all, --next or --publish <basename> [...]');
  }
  const { next, errors, count } = await inspect(process.cwd(), ids);
  if (errors.length) throw Error(errors.join('\n'));
  if (mode === '--next') return console.log(next);
  console.log('Paper preflight passed for ' + count + ' bilingual pairs.');
  if (mode !== '--publish') return;
  for (const [task, ...args] of [
    ['check:paper-figures:new', ...ids],
    ['audit:paper-pair', '--strict', '--new', ...ids],
    ['audit:paper-comprehension', '--strict', ...ids],
    ['check:editorial'], ['slides:build'], ['build'], ['test:discovery:browser'],
  ]) {
    const result = spawnSync(process.execPath, [process.env.npm_execpath, 'run', task,
      ...(args.length ? ['--', ...args] : [])], { stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) throw Error('Paper publication blocked at ' + task);
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
