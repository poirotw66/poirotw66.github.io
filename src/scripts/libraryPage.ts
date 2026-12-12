import { clearLibrary, currentState, decodeState, editEntry, encodeLibrary, libraryKey, loadState, maxImportBytes, mergeState, readingMetric, storeState, type LibraryState, type ReadingEntry } from '../utils/readingLibrary';
import { setupLists } from '../features/library/lists';
import { learningPanel } from '../features/library/learningPanel';

const en = document.documentElement.lang === 'en';
const t = (zh: string, english: string) => en ? english : zh;
const root = document.querySelector<HTMLElement>('[data-library]')!;
const catalog: Record<string, string> = JSON.parse(root.dataset.catalog!);
const panel = learningPanel(document.querySelector<HTMLElement>('.library')!, new Set(Object.keys(catalog)), en);
const list = root.querySelector('[data-list]')!;
const template = root.querySelector('template')!;
const message = root.querySelector<HTMLElement>('[data-message]')!;
const backupStatus = document.querySelector<HTMLElement>('[data-backup-status]')!;
const filters = [...root.querySelectorAll<HTMLButtonElement>('[data-shelf]')];
const fileInput = document.querySelector<HTMLInputElement>('[data-file]')!;
const date = new Intl.DateTimeFormat(en ? 'en' : 'zh-TW', { dateStyle: 'medium' });
const unavailable = t('無法存取閱讀紀錄，請檢查瀏覽器儲存空間。', 'Unable to access reading history. Check your browser storage.');
const customLists = setupLists(root, render, message, t, unavailable);
const help = root.querySelector<HTMLElement>('[data-empty-help]')!;
const defaultHelp = help.textContent;
let shelf = 'recent';

function records() {
  const state = currentState(loadState(), panel.catalog);
  state.items.sort((a, b) => b.visited - a.visited);
  return state;
}

function canResume(item: ReadingEntry) {
  return !item.complete && item.progress > 0 && item.progress < 100;
}

function row(item: ReadingEntry, index: number) {
  const li = template.content.firstElementChild!.cloneNode(true) as HTMLElement;
  const title = li.querySelector<HTMLAnchorElement>('[data-title]')!;
  const resume = li.querySelector<HTMLAnchorElement>('[data-continue]')!;
  const save = li.querySelector<HTMLButtonElement>('[data-save]')!;
  const done = li.querySelector<HTMLButtonElement>('[data-done]')!;
  const path = (en ? '/en' : '') + item.path;
  title.href = path;
  title.textContent = catalog[item.path];
  title.id = 'reading-' + index;
  li.setAttribute('aria-labelledby', title.id);
  resume.href = path + '#resume-reading';
  resume.hidden = !canResume(item);
  const category = item.path.startsWith('/blog/') ? t('部落格', 'Blog')
    : item.path.startsWith('/projects/') ? t('專案', 'Project') : t('論文', 'Paper');
  const progress = item.complete ? t('已讀', 'Read') : item.progress + '%';
  li.querySelector('[data-meta]')!.textContent = [category, date.format(item.visited), progress].join(' · ');
  for (const [button, key] of [[save, 'saved'], [done, 'complete']] as const) {
    button.setAttribute('aria-pressed', String(item[key]));
    button.setAttribute('aria-describedby', title.id);
    button.addEventListener('click', () => {
      try {
        editEntry(item.path, { [key]: !item[key] });
        if (key === 'saved' && !item.saved) readingMetric('reading_saved');
        render();
        const next = list.children[index] ?? list.lastElementChild;
        const target = next?.querySelector<HTMLButtonElement>(key === 'saved' ? '[data-save]' : '[data-done]');
        (target ?? filters.find(button => button.dataset.shelf === shelf))?.focus({ preventScroll: true });
      } catch {
        message.textContent = unavailable;
      }
    });
  }
  customLists.choices(li, item.path, title.id);
  return li;
}

function render() {
  try {
    const state = records();
    panel.render(state);
    const recent = customLists.refresh(state.activity.lists, state.items);
    const shelves: Record<string, ReadingEntry[]> = {
      recent,
      continue: recent.filter(canResume),
      saved: recent.filter(item => item.saved),
      complete: recent.filter(item => item.complete),
    };
    for (const filter of filters) {
      filter.setAttribute('aria-pressed', String(filter.dataset.shelf === shelf));
      filter.querySelector('small')!.textContent = String(shelves[filter.dataset.shelf!].length);
    }
    list.replaceChildren(...shelves[shelf].map(row));
    const empty = root.querySelector<HTMLElement>('[data-empty]')!;
    help.textContent = customLists.isFiltered()
      ? t('試試「最近閱讀」，或回到「全部文章」將文章加入這份清單。', 'Try Recent, or switch to All articles to add items to this list.')
      : defaultHelp;
    empty.hidden = Boolean(shelves[shelf].length);
    empty.removeAttribute('data-pending');
    message.textContent = '';
    document.dispatchEvent(new Event('library:change'));
  } catch {
    message.textContent = unavailable;
  }
}

for (const filter of filters) {
  filter.addEventListener('click', () => {
    shelf = filter.dataset.shelf!;
    render();
  });
}

document.querySelector('[data-export]')!.addEventListener('click', () => {
  try {
    const { items, activity } = records();
    const file = new Blob([encodeLibrary(items, activity)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'bloss0m-library.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    backupStatus.textContent = t('已建立備份檔。', 'Backup created.');
  } catch {
    backupStatus.textContent = unavailable;
  }
});

document.querySelector('[data-import]')!.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  fileInput.value = '';
  let imported: LibraryState;
  try {
    if (file.size > maxImportBytes) throw new Error('File too large');
    imported = currentState(decodeState(await file.text(), panel.catalog), panel.catalog);
  } catch {
    backupStatus.textContent = t('無法匯入。請選擇 512 KB 以內、內容仍在站上的學習備份。', 'Use a valid backup of up to 512 KB containing current resources.');
    return;
  }
  try {
    storeState(mergeState(records(), imported));
    backupStatus.textContent = t('已合併閱讀紀錄。', 'History merged.');
    render();
  } catch {
    backupStatus.textContent = unavailable;
  }
});

document.querySelector('[data-clear]')!.addEventListener('click', () => {
  if (!window.confirm(t('確定要清除閱讀紀錄、收藏、自訂清單、簡報進度及實驗紀錄嗎？清除後無法復原。', 'Clear all reading history, saves, lists, slide progress and lab history? This cannot be undone.'))) return;
  try {
    clearLibrary();
    shelf = 'recent';
    root.querySelector<HTMLFormElement>('[data-list-editor]')!.hidden = true;
    root.querySelector<HTMLFormElement>('[data-list-editor]')!.reset();
    backupStatus.textContent = t('已清除閱讀資料。', 'Reading data cleared.');
    render();
  } catch {
    backupStatus.textContent = unavailable;
  }
});

render();
window.addEventListener('pageshow', event => { if (event.persisted) render(); });
window.addEventListener('storage', event => { if (!event.key || event.key === libraryKey) render(); });
