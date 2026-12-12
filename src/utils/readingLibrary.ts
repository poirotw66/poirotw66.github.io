export interface ReadingEntry {
  path: string;
  visited: number;
  progress: number;
  saved: boolean;
  complete: boolean;
}

export interface SlideVisit { id: string; visited: number; page: number; total: number; seen: number[] }
export interface LabVisit { id: string; visited: number }
export interface ReadingList { name: string; paths: string[] }
export interface Activity { slides: SlideVisit[]; labs: LabVisit[]; lists: ReadingList[] }
export interface LibraryState { items: ReadingEntry[]; activity: Activity }
export interface LibraryCatalog {
  articles: ReadonlySet<string>;
  slides: ReadonlyMap<string, number>;
  labs: ReadonlySet<string>;
}

export const libraryKey = 'bloss0m:library:v1';
export const maxImportBytes = 512 * 1024;
export const maxLists = 24;
const legacyPrefix = 'bloss0m:reading-resume:v1:';
const emptyActivity = (): Activity => ({ slides: [], labs: [], lists: [] });

// Both translations represent the same work. Learn steps may point at a chapter.
export function readingPath(href: string): string {
  return href.split(/[?#]/)[0].toLowerCase().replace(/^\/en\//, '/').replace(/\/?$/, '/');
}

function valid(condition: unknown): asserts condition {
  if (!condition) throw new Error('Invalid library data');
}

export function listName(value: string) {
  const name = value.trim().normalize('NFC');
  valid(name && name.length <= 40 && !/[\u0000-\u001F\u007F]/.test(name));
  return name;
}

const timestamp = (value: number) => Number.isSafeInteger(value) && value >= 0 && value <= 8640000000000000;

// Validate untrusted backups before touching storage. Only IDs and catalog routes,
// never imported labels or arbitrary URLs, resolve to navigable destinations.
export function decodeState(raw: string, catalog?: LibraryCatalog): LibraryState {
  const data = JSON.parse(raw);
  valid(data?.version === 1 && Array.isArray(data.items) && data.items.length <= 2000);
  const paths = new Set<string>();
  const items = data.items.map(({ path, visited, progress, saved, complete }: ReadingEntry) => {
    valid(typeof path === 'string' && /^\/(?:blog|paper-reading|projects)\/[a-z0-9][a-z0-9_.-]*\/$/.test(path)
      && !paths.has(path) && (!catalog || catalog.articles.has(path))
      && timestamp(visited) && Number.isInteger(progress) && progress >= 0 && progress <= 100
      && typeof saved === 'boolean' && typeof complete === 'boolean');
    paths.add(path);
    return { path, visited, progress, saved, complete };
  });
  // Existing v1 exports have no activity section.
  if (data.activity === undefined) return { items, activity: emptyActivity() };
  const activity: Activity = data.activity;
  for (const rows of [activity.slides, activity.labs]) {
    valid(Array.isArray(rows) && rows.length <= 1000);
    const ids = new Set<string>();
    for (const { id, visited } of rows) {
      valid(typeof id === 'string' && /^[a-z0-9][a-z0-9_-]{0,79}$/.test(id) && !ids.has(id) && timestamp(visited));
      ids.add(id);
    }
  }
  const slides = activity.slides.map(({ id, page, total, visited, seen }) => {
    valid(Number.isInteger(total) && total > 0 && total <= 2000
      && (!catalog || catalog.slides.has(id))
      && Array.isArray(seen) && seen.includes(page) && new Set(seen).size === seen.length
      && seen.every(n => Number.isInteger(n) && n >= 1 && n <= total));
    return { id, page, total, seen, visited };
  });
  const labs = activity.labs.map(({ id, visited }) => {
    valid(!catalog || catalog.labs.has(id));
    return { id, visited };
  });
  valid(Array.isArray(activity.lists) && activity.lists.length <= maxLists);
  const names = new Set<string>();
  const lists = activity.lists.map(list => {
    const name = listName(list.name);
    valid(!names.has(name.toLowerCase()) && Array.isArray(list.paths)
      && new Set(list.paths).size === list.paths.length && list.paths.every(path => paths.has(path)));
    names.add(name.toLowerCase());
    return { name, paths: list.paths };
  });
  return { items, activity: { slides, labs, lists } };
}

export function decodeLibrary(raw: string, catalog?: ReadonlySet<string>): ReadingEntry[] {
  const { items } = decodeState(raw);
  if (catalog) valid(items.every(item => catalog.has(item.path)));
  return items;
}

export function mergeEntries(current: ReadingEntry[], incoming: ReadingEntry[]): ReadingEntry[] {
  const records = new Map(current.map(item => [item.path, item]));
  for (const item of incoming) {
    const existing = records.get(item.path);
    if (!existing || existing.visited < item.visited) records.set(item.path, item);
  }
  return [...records.values()].sort((a, b) => b.visited - a.visited);
}

// A removed work must not invalidate the next exported backup. If a deck
// changes length, keep a valid page but reset the obsolete completion claim.
export function currentState(state: LibraryState, catalog: LibraryCatalog): LibraryState {
  const items = state.items.filter(item => catalog.articles.has(item.path));
  const paths = new Set(items.map(item => item.path));
  const slides = state.activity.slides.flatMap(entry => {
    const total = catalog.slides.get(entry.id);
    if (!total) return [];
    const page = Math.min(entry.page, total);
    return [entry.total === total ? entry : { ...entry, total, page, seen: [page] }];
  });
  const labs = state.activity.labs.filter(entry => catalog.labs.has(entry.id));
  const lists = state.activity.lists.map(list => ({ ...list, paths: list.paths.filter(path => paths.has(path)) }));
  return { items, activity: { slides, labs, lists } };
}

export function mergeState(current: LibraryState, incoming: LibraryState): LibraryState {
  const items = mergeEntries(current.items, incoming.items);
  const slides = new Map(current.activity.slides.map(slide => [slide.id, slide]));
  for (const slide of incoming.activity.slides) {
    const old = slides.get(slide.id);
    const latest = old && old.visited >= slide.visited ? old : slide;
    const seen = old?.total === slide.total ? [...new Set([...old.seen, ...slide.seen])] : latest.seen;
    slides.set(slide.id, { ...latest, seen });
  }
  const labs = new Map(current.activity.labs.map(lab => [lab.id, lab]));
  for (const lab of incoming.activity.labs) {
    if ((labs.get(lab.id)?.visited ?? -1) < lab.visited) labs.set(lab.id, lab);
  }
  const lists = new Map(current.activity.lists.map(list => [list.name.toLowerCase(), list]));
  for (const list of incoming.activity.lists) {
    const key = list.name.toLowerCase();
    const old = lists.get(key);
    lists.set(key, old ? { ...old, paths: [...new Set([...old.paths, ...list.paths])] } : list);
  }
  valid(lists.size <= maxLists);
  return { items, activity: { slides: [...slides.values()], labs: [...labs.values()], lists: [...lists.values()] } };
}

export function encodeLibrary(items: ReadingEntry[], activity?: Activity) {
  return JSON.stringify({ version: 1, items, activity });
}

export function loadState(): LibraryState {
  const raw = localStorage.getItem(libraryKey);
  return raw === null ? { items: [], activity: emptyActivity() } : decodeState(raw);
}

export function loadLibrary(): ReadingEntry[] {
  return loadState().items;
}

// A single write avoids leaving the history and custom lists out of sync.
export function storeState({ items, activity }: LibraryState) {
  const raw = encodeLibrary(items, activity);
  valid(new TextEncoder().encode(raw).length <= maxImportBytes);
  decodeState(raw);
  localStorage.setItem(libraryKey, raw);
}

export function completedPaths(items: ReadingEntry[], paths: Record<string, string[]>) {
  const done = new Set(items.filter(item => item.complete).map(item => item.path));
  return Object.keys(paths).filter(id => paths[id].length && paths[id].every(href => done.has(readingPath(href))));
}

export function editEntry(path: string, fields: Partial<Pick<ReadingEntry, 'saved' | 'complete' | 'progress'>>, visit = false) {
  const state = loadState();
  let item = state.items.find(record => record.path === path);
  if (!item) {
    item = { path, visited: Date.now(), saved: false, complete: false, progress: 0 };
    state.items.unshift(item);
  }
  const newlyRead = fields.complete && !item.complete;
  if (visit) item.visited = Date.now();
  Object.assign(item, fields);
  storeState(state);
  if (newlyRead && typeof document !== 'undefined') {
    const data = document.querySelector<HTMLElement>('[data-learning-paths]')?.dataset.learningPaths;
    if (data) {
      const paths: Record<string, string[]> = JSON.parse(data);
      for (const id of completedPaths(state.items, paths)) {
        if (paths[id].some(href => readingPath(href) === path)) {
          document.dispatchEvent(new CustomEvent('blossom:metric', { detail: { event: 'path_complete', path: id } }));
        }
      }
    }
  }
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
