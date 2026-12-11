import { editEntry, libraryKey, loadLibrary, readingMetric, readingPath, type ReadingEntry } from '../utils/readingLibrary';

function initialize() {
  const path = readingPath(location.pathname);
  const en = document.documentElement.lang === 'en';
  const content = document.querySelector<HTMLElement>('.article-content')!;
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-reading-controls] :is([data-save], [data-done])');
  const resume = document.querySelector<HTMLButtonElement>('[data-reading-controls] [data-continue]')!;
  const chapter = document.querySelector<HTMLElement>('[data-reading-resume]');
  const legacyLink = chapter?.querySelector<HTMLAnchorElement>('a');
  const bar = document.querySelector('[data-reading-progress]');
  let timer: number | undefined;
  let progress = 0;
  let complete = false;

  function unavailable() {
    buttons.forEach(button => { button.disabled = true; });
    document.querySelectorAll('[data-reading-controls] [role=status]').forEach(status => {
      status.textContent = en ? 'Browser storage is unavailable.' : '目前無法使用瀏覽器儲存空間。';
    });
    window.removeEventListener('scroll', schedule);
    window.clearTimeout(timer);
    timer = undefined;
  }

  function reflect(item?: ReadingEntry) {
    complete = Boolean(item?.complete);
    buttons.forEach(button => {
      button.setAttribute('aria-pressed', String(button.hasAttribute('data-save') ? Boolean(item?.saved) : complete));
    });
    progress = item?.progress ?? 0;
    if (item?.complete || !item) {
      resume.hidden = true;
      if (chapter) chapter.hidden = true;
    }
  }

  try {
    reflect(editEntry(path, {}, true));
  } catch {
    unavailable();
    return;
  }

  for (const button of buttons) {
    const key = button.hasAttribute('data-save') ? 'saved' : 'complete';
    button.addEventListener('click', () => {
      const active = button.getAttribute('aria-pressed') !== 'true';
      try {
        reflect(editEntry(path, { [key]: active }));
        if (key === 'saved' && active) readingMetric('reading_saved');
      } catch {
        unavailable();
      }
    });
  }

  function persist() {
    if (timer === undefined) return;
    window.clearTimeout(timer);
    timer = undefined;
    // A return to the masthead should not erase a bookmark.
    const percent = Number(bar?.getAttribute('aria-valuenow'));
    if (percent <= 0 || percent === progress) return;
    try {
      progress = editEntry(path, { progress: percent }, true).progress;
    } catch {
      unavailable();
    }
  }

  function schedule() {
    window.clearTimeout(timer);
    timer = window.setTimeout(persist, 400);
  }

  function refresh() {
    window.clearTimeout(timer);
    timer = undefined;
    try {
      reflect(loadLibrary().find(item => item.path === path));
    } catch {
      unavailable();
    }
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('pagehide', persist);
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  window.addEventListener('storage', event => { if (!event.key || event.key === libraryKey) refresh(); });
  legacyLink?.addEventListener('click', () => readingMetric('reading_resumed'));

  // Mirror article-reader.js's progress calculation, including after a language switch.
  const saved = progress;
  function continueReading() {
    const distance = Math.max(content.scrollHeight - innerHeight * .55, 1);
    const top = scrollY + content.getBoundingClientRect().top - innerHeight * .2 + saved / 100 * distance;
    content.tabIndex = -1;
    content.focus({ preventScroll: true });
    window.scrollTo({ top, behavior: 'instant' });
    readingMetric('reading_resumed');
  }
  function onLoad() {
    if (complete) {
      if (chapter) chapter.hidden = true;
      return;
    }
    if (!saved || saved >= 100) return;
    if (location.hash === '#resume-reading') {
      history.replaceState(history.state, '', location.pathname + location.search);
      continueReading();
    } else if (!location.hash && (!chapter || chapter.hidden)
        && (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming)?.type === 'navigate') {
      resume.textContent = (en ? 'Continue at ' : '從這裡繼續讀 · ') + saved + '%';
      resume.hidden = false;
      resume.addEventListener('click', continueReading);
    }
  }
  if (document.readyState === 'complete') onLoad();
  else window.addEventListener('load', onLoad, { once: true });
}

initialize();
