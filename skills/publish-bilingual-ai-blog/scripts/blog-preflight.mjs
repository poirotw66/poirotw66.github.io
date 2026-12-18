import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

// Both installed and project copies use the active checkout's schema and dependencies.
const root = process.cwd();
const requireSite = createRequire(path.join(root, 'package.json'));
const { parseFrontmatter } = await import(pathToFileURL(requireSite.resolve('@astrojs/markdown-remark')).href);
const { BLOG_CATEGORIES, BLOG_CLUSTER_IDS, BLOG_CLUSTER_ROLES } =
  await import(pathToFileURL(path.join(root, 'src/data/blogTaxonomy.mjs')).href);
const clusterFields = ['cluster', 'clusterRole', 'clusterOrder'];
const visible = value => typeof value === 'string' && value.trim().length > 0;
const slugOf = name => name.replace(/\.mdx?$/, '');

export function inventory(files, assets) {
  const errors = [];
  const numbers = new Map();
  let highest = 0;
  for (const name of files) {
    const slug = slugOf(name);
    if (!/^\d{2,}-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) errors.push('Invalid Blog slug: ' + slug);
    const number = Number(slug.split('-')[0]);
    if (!Number.isSafeInteger(number) || number < 1) throw Error('Invalid Blog number: ' + name);
    if (numbers.has(number)) errors.push('Duplicate Blog number: ' + numbers.get(number) + ', ' + name);
    numbers.set(number, name);
    highest = Math.max(highest, number);
  }
  for (const asset of assets) {
    const number = Number(asset.match(/^(\d+)-/)?.[1]);
    if (Number.isSafeInteger(number)) highest = Math.max(highest, number);
  }
  return { next: String(highest + 1).padStart(2, '0'), errors };
}

export function validatePair(zh, en, strict) {
  const errors = [];
  for (const [locale, data] of [['zh', zh], ['en', en]]) {
    if (!BLOG_CATEGORIES.includes(data.category)) errors.push(locale + ': invalid category');
    if (clusterFields.some(key => key in data) &&
        (!BLOG_CLUSTER_IDS.includes(data.cluster) || !BLOG_CLUSTER_ROLES.includes(data.clusterRole) ||
         !Number.isInteger(data.clusterOrder) || data.clusterOrder < 0)) {
      errors.push(locale + ': invalid or incomplete cluster, clusterRole and clusterOrder');
    }
    for (const key of ['tldr', 'audience']) {
      const list = data[key];
      if (list === undefined && !strict) continue;
      if (!Array.isArray(list) || !list.length || list.length > 4 || !list.every(visible)) {
        errors.push(locale + ': ' + key + ' requires 1–4 nonempty strings');
      }
    }
    if (strict && (!Array.isArray(data.tags) || !data.tags.length || !data.tags.every(visible))) {
      errors.push(locale + ': missing or blank tags');
    }
    if (strict && (!visible(data.title) || !visible(data.description))) errors.push(locale + ': blank title or description');
  }
  for (const key of [...clusterFields, 'decisionNumber', 'category', 'image']) {
    if (zh[key] !== en[key]) errors.push('Bilingual mismatch: ' + key);
  }
  return errors;
}

export async function inspect(checkout, requested = []) {
  const content = path.join(checkout, 'src/content/blog');
  const list = dir => fs.readdirSync(dir, { withFileTypes: true })
    .filter(entry => entry.isFile() && /\.mdx?$/.test(entry.name)).map(entry => entry.name);
  const files = new Set([...list(content), ...list(path.join(content, 'en'))]);
  const assets = fs.readdirSync(path.join(checkout, 'public/blog'), { withFileTypes: true })
    .filter(entry => entry.isDirectory()).map(entry => entry.name);
  const { next, errors } = inventory(files, assets);
  const decisions = new Map();
  const selected = new Set();
  for (const id of requested) {
    const matches = [...files].filter(name => slugOf(name) === id || (/^\d+$/.test(id) && name.startsWith(id + '-')));
    if (matches.length !== 1 || selected.has(matches[0])) errors.push('Unknown, ambiguous or repeated Blog: ' + id);
    else selected.add(matches[0]);
  }
  for (const name of files) {
    try {
      const [zh, en] = ['', 'en'].map(locale =>
        parseFrontmatter(fs.readFileSync(path.join(content, locale, name), 'utf8')).frontmatter);
      for (const error of validatePair(zh, en, selected.has(name))) errors.push(name + ': ' + error);
      if (zh.decisionNumber !== undefined) {
        const number = zh.decisionNumber;
        if (!Number.isSafeInteger(number) || number < 1) errors.push(name + ': invalid decisionNumber');
        if (decisions.has(number)) errors.push(name + ': duplicate decisionNumber with ' + decisions.get(number));
        decisions.set(number, name);
      }
      if (selected.has(name)) {
        if (!visible(zh.image) || !/^\/(blog|projects)\/[\w-]+\/title_image\.webp$/.test(zh.image)) {
          throw Error('Expected a local Blog or Project title_image.webp');
        }
        const image = await requireSite('sharp')(path.join(checkout, 'public', zh.image)).metadata();
        if (image.format !== 'webp' || (zh.image === '/blog/' + slugOf(name) + '/title_image.webp' &&
            (image.width !== 1200 || image.height !== 750))) throw Error('Expected a 1200 × 750 WebP Blog cover');
      }
    } catch (error) {
      errors.push(name + ': ' + error.message);
    }
  }
  return { next, errors, count: files.size, ids: [...selected].map(slugOf) };
}

async function main([mode, ...ids]) {
  if (mode === '--publish' ? !ids.length : !['--next', '--all'].includes(mode) || ids.length) {
    throw Error('Use --next, --all or --publish <number-or-basename> [...]');
  }
  const report = await inspect(root, ids);
  if (report.errors.length) throw Error(report.errors.join('\n'));
  if (mode === '--next') return console.log(report.next);
  console.log('Blog preflight passed for ' + report.count + ' bilingual pairs.');
  if (mode !== '--publish') return;
  for (const [task, ...args] of [
    ['audit:blog-pair', '--mode=new', ...report.ids],
    ['check:editorial'], ['slides:build'], ['build'], ['check:blog-health'],
    ['test:discovery:browser'], ['test:mobile-layout'],
  ]) {
    const result = spawnSync(process.execPath, [process.env.npm_execpath, 'run', task,
      ...(args.length ? ['--', ...args] : [])], { stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) throw Error('Blog publication blocked at ' + task);
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
