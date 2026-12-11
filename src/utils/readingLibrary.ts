export interface ReadingEntry {
  path: string;
  visited: number;
  progress: number;
  saved: boolean;
  complete: boolean;
}

export const libraryKey = 'bloss0m:library:v1';
export const maxImportBytes = 512 * 1024;
const legacyPrefix = 'bloss0m:reading-resume:v1:';

// Both translations represent the same work. Learn steps may point at a chapter.
export function readingPath(href: string): string {
  return href.split(/[?#]/)[0].toLowerCase().replace(/^\/en\//, '/').replace(/\/?$/, '/');
}

export function decodeLibrary(raw: string, catalog?: ReadonlySet<string>): ReadingEntry[] {
  const data = JSON.parse(raw);
  const paths = new Set<string>();
  if (data?.version !== 1 || !Array.isArray(data.items) || data.items.length > 2000) {
    throw new Error('Invalid reading library');
  }
  return data.items.map((item: ReadingEntry) => {
    const { path, visited, progress, saved, complete } = item;
    if (typeof path !== 'string' || !/^\/(?:blog|paper-reading|projects)\/[a-z0-9][a-z0-9_.-]*\/$/.test(path)
        || paths.has(path) || (catalog && !catalog.has(path))
        || !Number.isSafeInteger(visited) || visited < 0 || visited > 8640000000000000
        || !Number.isInteger(progress) || progress < 0 || progress > 100
        || typeof saved !== 'boolean' || typeof complete !== 'boolean') {
      throw new Error('Invalid reading entry');
    }
    paths.add(path);
    return { path, visited, progress, saved, complete };
  });
}

export function mergeEntries(current: ReadingEntry[], incoming: ReadingEntry[]): ReadingEntry[] {
  const records = new Map(current.map(item => [item.path, item]));
  for (const item of incoming) {
    const existing = records.get(item.path);
    if (!existing || existing.visited < item.visited) records.set(item.path, item);
  }
  return [...records.values()].sort((a, b) => b.visited - a.visited);
}

export function encodeLibrary(items: ReadingEntry[]) {
  return JSON.stringify({ version: 1, items });
}

export function loadLibrary(): ReadingEntry[] {
  const raw = localStorage.getItem(libraryKey);
  return raw === null ? [] : decodeLibrary(raw);
}

export function storeLibrary(items: ReadingEntry[]) {
  localStorage.setItem(libraryKey, encodeLibrary(items));
}

export function editEntry(path: string, fields: Partial<Pick<ReadingEntry, 'saved' | 'complete' | 'progress'>>, visit = false) {
  const entries = loadLibrary();
  let item = entries.find(record => record.path === path);
  if (!item) {
    item = { path, visited: Date.now(), saved: false, complete: false, progress: 0 };
    entries.unshift(item);
  }
  if (visit) item.visited = Date.now();
  Object.assign(item, fields);
  storeLibrary(entries);
  return item;
}

export function clearLibrary() {
  for (let index = localStorage.length - 1; index >= 0; index--) {
    const key = localStorage.key(index);
    if (key?.startsWith(legacyPrefix)) localStorage.removeItem(key);
  }
  localStorage.removeItem(libraryKey);
}

export function readingMetric(event: 'reading_saved' | 'reading_resumed') {
  document.dispatchEvent(new CustomEvent('blossom:metric', { detail: { event } }));
}
