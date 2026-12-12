import type { DeckMetadata } from '../../slides/metadata';

export type Talk = DeckMetadata & { id: string };

// Build a lightweight catalog without importing the decks or React. The
// browser player resolves the same directory keys lazily when opened.
const files = import.meta.glob<DeckMetadata>('../../slides/*/metadata.ts', {
  eager: true, import: 'default',
});
// Check file pairing without importing the player and its CSS into content pages.
const modules = import.meta.glob('../../slides/*/index.tsx', { query: '?raw' });
const slugs = new Set<string>();

export const talks: Talk[] = Object.entries(files).map(([file, data]) => {
  const id = file.split('/').at(-2)!;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || !modules[file.replace(/metadata\.ts$/, 'index.tsx')])
    throw Error('Missing player module or invalid slide ID: ' + file);
  if (slugs.has(data.slug)) throw Error('Duplicate presentation article: ' + data.slug);
  slugs.add(data.slug);
  const copy = [data, data.prompt, data.answer, data.summary, ...data.pages.flatMap(p => [p.title, p.text])];
  if (!data.pages.length || copy.some(c => !c.zh?.trim() || !c.en?.trim()))
    throw Error('Missing bilingual slide text: ' + file);
  return { ...data, id };
}).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

if (!talks.length || Object.keys(modules).length !== talks.length)
  throw Error('Each slides/<id>/index.tsx needs a metadata.ts');
