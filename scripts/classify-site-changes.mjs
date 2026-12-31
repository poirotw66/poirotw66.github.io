import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CONTENT_MARKDOWN = /^src\/content\/(?:blog|paperReading|projects)\/(?:en\/)?[^/]+\.md$/;
const HOMEPAGE = /^(?:public\/(?:css\/home\.css|js\/home-[^/]+\.js)|scripts\/home-[^/]+\.mjs|src\/components\/Home[^/]*\.astro|src\/components\/pages\/HomePageContent\.astro|src\/data\/home(?:Brand|Roadmap)\.ts|src\/pages\/(?:en\/)?index\.astro)$/;
const DOCUMENTATION = /^(?:docs\/|ops\/editorial\/|(?:README|AGENTS)\.md$|LICENSE(?:\.md)?$)/;
const ARTICLE = /^src\/content\/(blog|paperReading|projects)\/(en\/)?([a-z0-9-]+)\.mdx?$/i;
const ARTICLE_ASSET = /^public\/(blog|paperReading|paper-reading|projects)\/([a-z0-9-]+)\/[^\r\n]+\.(?:avif|gif|jpe?g|png|svg|webp|pdf|mp4|webm)$/i;
const PAPER_PATHS = 'src/data/paperReadingPaths.ts';
const PATH_SLUG = /^\s*'([a-z0-9-]+)',?\s*$/;
// Each Lighthouse job rebuilds the site once (~2 min), then audits its share of
// routes three times. A few routes per job keeps every job near the browser-test
// job's length without spending a build on a single route.
const ROUTES_PER_SHARD = 3;
const MAX_SHARDS = 4;

/** Reading-path edits that only add or remove slugs change the paper archives and those papers. */
function pathMembershipSlugs({ status, before, after }) {
  if (status !== 'M' || typeof before !== 'string' || typeof after !== 'string') return null;
  const counts = new Map();
  for (const line of before.split(/\r?\n/)) counts.set(line, (counts.get(line) ?? 0) + 1);
  for (const line of after.split(/\r?\n/)) counts.set(line, (counts.get(line) ?? 0) - 1);
  const slugs = new Set();
  for (const [line, count] of counts) {
    if (count === 0) continue;
    const slug = line.match(PATH_SLUG)?.[1];
    if (!slug) return null;
    slugs.add(slug);
  }
  return slugs.size ? [...slugs] : null;
}

// Null selects the full suite. An empty array skips the Lighthouse step.
function articleRoutes(changes, knownArticles) {
  const routes = new Set();
  const removed = new Set();
  for (const change of changes) {
    const { status, file } = change;
    if (DOCUMENTATION.test(file)) continue;
    if (file === PAPER_PATHS) {
      const slugs = pathMembershipSlugs(change);
      if (!slugs) return null;
      for (const locale of ['', '/en']) {
        routes.add(`${locale}/paper-reading/`);
        for (const slug of slugs) routes.add(`${locale}/paper-reading/${slug}/`);
      }
      continue;
    }
    const article = file.match(ARTICLE);
    const asset = file.match(ARTICLE_ASSET);
    if ((!article && !asset) || !/^[AMD]$/.test(status)) return null;

    const collection = (article ?? asset)[1].replace('paperReading', 'paper-reading');
    const slug = (article?.[3] ?? asset[2]).toLowerCase();
    if (asset && !knownArticles.has(`${collection}/${slug}`)) return null;
    for (const locale of article ? [article[2] ? '/en' : ''] : ['', '/en']) {
      const archive = `${locale}/${collection}/`;
      const route = `${archive}${slug}/`;
      routes.add(archive);
      if (article && status === 'D') removed.add(route);
      else routes.add(route);
    }
  }
  return [...routes].filter((route) => !removed.has(route)).sort();
}

/** Matrix shards for the Lighthouse job: null routes is the full suite, [] skips it. */
export function lighthouseShards(routes) {
  const count = routes === null ? MAX_SHARDS : Math.min(MAX_SHARDS, Math.ceil(routes.length / ROUTES_PER_SHARD));
  return Array.from({ length: count }, (_, index) => `${index + 1}/${count}`);
}

function proseEnvelope(body) {
  // Raw HTML can contain scripts, attributes or multiline embeds. Do not guess.
  if (/<!--|<\/?[A-Za-z]/.test(body) || /\\[[(]/.test(body) || /^ {0,3}(?:=+|-+)\s*$/m.test(body)) return null;
  let fence = null;
  return body.split(/\r?\n/).map((line) => {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,}|\${2,})(.*)$/);
    if (fence) {
      if (marker && marker[1][0] === fence.character && marker[1].length >= fence.length && !marker[2].trim()) fence = null;
      return [0, line];
    }
    if (marker) {
      // A one-line math block is complete without opening a multiline fence.
      if (!(marker[1][0] === '$' && marker[2].trimEnd().endsWith(marker[1]))) {
        fence = { character: marker[1][0], length: marker[1].length };
      }
      return [0, line];
    }
    const plain = line.trim() && !/^(?: {4}|\t|\s*[-+>:]|\s*\d+[.)]\s)/.test(line)
      && !/[<>\[\]!`$\\*_{}|#=~@]/.test(line) && !/(?:https?:\/\/|www\.)/i.test(line);
    return plain ? [1] : [0, line];
  });
}

/** Existing prose lines may change only when metadata and rendering structure stay fixed. */
export function isPureProseEdit(before, after) {
  if (typeof before !== 'string' || typeof after !== 'string' || before === after) return false;
  const frontmatter = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/;
  const oldHeader = before.match(frontmatter)?.[0];
  const newHeader = after.match(frontmatter)?.[0];
  if (!oldHeader || oldHeader !== newHeader) return false;
  const oldBody = before.slice(oldHeader.length);
  const newBody = after.slice(newHeader.length);
  const growth = Math.abs(Buffer.byteLength(newBody) - Buffer.byteLength(oldBody));
  if (growth > Math.max(512, Buffer.byteLength(oldBody) * 0.1)) return false;
  const oldEnvelope = proseEnvelope(oldBody);
  const newEnvelope = proseEnvelope(newBody);
  return oldEnvelope !== null && newEnvelope !== null && JSON.stringify(oldEnvelope) === JSON.stringify(newEnvelope);
}

/** Classify explicit changed files independently of Git and the working tree. */
export function classifyChangedFiles(changes, knownArticles = new Set()) {
  let performance = false;
  let homepage = false;
  const proseOnly = [];
  for (const { status, file, before, after } of changes) {
    if (!/^[ACDMRT]$/.test(status) || typeof file !== 'string' || !file) {
      return { performance: true, homepage: true, proseOnly: [], fallback: true, lighthouseRoutes: null };
    }
    if (HOMEPAGE.test(file)) homepage = true;
    if (DOCUMENTATION.test(file)) continue;
    if (status === 'M' && CONTENT_MARKDOWN.test(file) && isPureProseEdit(before, after)) {
      proseOnly.push(file);
      continue;
    }
    performance = true;
  }
  return { performance, homepage, proseOnly, fallback: false, lighthouseRoutes: articleRoutes(changes, knownArticles) };
}

/** Missing refs, failed Git commands and unknown paths retain conservative coverage. */
export function classifySiteChanges({ cwd = process.cwd(), base, head } = {}) {
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    if (![base, head].every((sha) => /^[a-f0-9]{40,64}$/i.test(sha ?? '') && !/^0+$/.test(sha))) throw new Error('Missing comparison refs');
    for (const sha of [base, head]) git('cat-file', '-e', `${sha}^{commit}`);
    const fields = git('diff', '--name-status', '-z', '--no-renames', '--diff-filter=ACDMRT', base, head, '--').split('\0');
    if (fields.pop() !== '' || fields.length % 2) throw new Error('Unexpected Git diff format');
    const changes = [];
    for (let index = 0; index < fields.length; index += 2) {
      const [status, file] = fields.slice(index, index + 2);
      changes.push({ status, file, ...(status === 'M' && (CONTENT_MARKDOWN.test(file) || file === PAPER_PATHS)
        ? { before: git('show', `${base}:${file}`), after: git('show', `${head}:${file}`) } : {}) });
    }
    const knownArticles = new Set();
    if (changes.some(({ file }) => ARTICLE_ASSET.test(file))) {
      for (const ref of [base, head]) {
        for (const file of git('ls-tree', '-rz', '--name-only', ref, '--', 'src/content').split('\0')) {
          const match = file.match(ARTICLE);
          if (match) knownArticles.add(`${match[1].replace('paperReading', 'paper-reading')}/${match[3].toLowerCase()}`);
        }
      }
    }
    return classifyChangedFiles(changes, knownArticles);
  } catch {
    return { performance: true, homepage: true, proseOnly: [], fallback: true, lighthouseRoutes: null };
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = classifySiteChanges({ base: process.env.BASE_SHA, head: process.env.HEAD_SHA });
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `performance=${result.performance}\nhomepage=${result.homepage}\nlighthouse_routes=${JSON.stringify(result.lighthouseRoutes)}\nlighthouse_shards=${JSON.stringify(lighthouseShards(result.lighthouseRoutes))}\n`);
  console.log(`Site change coverage: ${JSON.stringify(result)}`);
}
