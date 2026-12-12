import { readFileSync, readdirSync } from 'node:fs';
import { posix } from 'node:path';
import ts from 'typescript';

const files = (dir) =>
  readdirSync(dir, { recursive: true }).map((name) => dir + '/' + name.replaceAll('\\', '/'));
const sources = new Set(
  ['src', 'slides', 'public/js']
    .flatMap(files)
    .filter((file) => /\.(?:jsx?|tsx?|astro)$/.test(file) && !/\.(?:test|d)\.ts$/.test(file)),
);
const client = new Set();
const graph = new Map();
const code = new Map();
for (const file of sources) {
  let source = readFileSync(file, 'utf8');
  if (file.endsWith('.astro')) {
    const scripts = [...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    if (scripts.length) {
      code.set(file + '.client.js', scripts.join('\n'));
    }
    source = source.split(/^---\s*$/m)[1] ?? '';
  }
  code.set(file, source);
}

for (const [file, source] of code) {
  if (/^(?:public\/js\/|src\/scripts\/|slides\/player\.tsx)/.test(file) || file.endsWith('.client.js'))
    client.add(file);
  const deps = ts.preProcessFile(source, true, true).importedFiles.map(({ fileName: id }) => {
    if (!id.startsWith('.') && !id.startsWith('/js/')) return id;
    const path = id.startsWith('/') ? 'public' + id : posix.join(posix.dirname(file), id);
    return (
      ['', '.ts', '.tsx', '.js', '/index.ts', '/index.tsx']
        .map((ext) => path + ext)
        .find((p) => sources.has(p)) ?? path
    );
  });
  graph.set(file, deps);
}
const visited = new Set();
function visit(file, chain = []) {
  if (chain.includes(file)) throw Error('Circular import ' + [...chain, file].join(' → '));
  if (visited.has(file)) return;
  visited.add(file);
  for (const dep of graph.get(file) ?? []) visit(dep, [...chain, file]);
}
for (const file of graph.keys()) visit(file);
for (const file of client) {
  for (const dep of graph.get(file) ?? []) {
    if (/^(?:astro:content|node:|src\/core\/content-registry\/index)/.test(dep))
      throw Error(file + ' imports server dependency ' + dep);
    if (
      file !== 'src/pages/[...talkPath].astro.client.js' &&
      !file.startsWith('slides/') &&
      /^(?:react(?:-dom)?(?:\/|$)|@open-slide\/|slides\/)/.test(dep)
    )
      throw Error(file + ' imports player dependency ' + dep);
    client.add(dep);
  }
}

// Follow emitted imports and module preloads too, including shared chunks.
const bundles = new Map();
for (const file of files('dist/_astro').filter((f) => f.endsWith('.js'))) {
  const js = readFileSync(file, 'utf8');
  bundles.set(file, {
    player: /react\.transitional\.element|Minified React error|react-dom\/client/.test(js),
    imports: ts
      .preProcessFile(js, true, true)
      .importedFiles.map(({ fileName: id }) =>
        id.startsWith('/') ? 'dist' + id : posix.join(posix.dirname(file), id),
      ),
  });
}
const player = new Set([...bundles].filter(([, v]) => v.player).map(([k]) => k));
if (!player.size) throw Error('Could not identify production player runtime');
let size;
do {
  size = player.size;
  for (const [name, data] of bundles) if (data.imports.some((id) => player.has(id))) player.add(name);
} while (player.size !== size);
let count = 0;
for (const file of files('dist').filter((f) => f.endsWith('.html') && !/^dist\/(?:en\/)?slides\//.test(f))) {
  const html = readFileSync(file, 'utf8');
  for (const match of html.matchAll(/["'](\/_astro\/[^"']+\.js)["']/g)) {
    if (player.has('dist' + match[1])) throw Error(file + ' loads ' + match[1]);
  }
  count++;
}
console.log('Verified ' + graph.size + ' source modules and ' + count + ' non-player pages.');
