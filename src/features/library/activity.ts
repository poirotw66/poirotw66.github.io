import { loadState, storeState, type Activity } from '../../utils/readingLibrary.ts';

export function loadActivity(): Activity {
  try {
    return loadState().activity;
  } catch {
    return { slides: [], labs: [], lists: [] };
  }
}

export function slideResume(id: string, total: number) {
  const last = loadActivity().slides.find(slide => slide.id === id);
  return last ? Math.min(total, last.page) : 1;
}

// Keep a set of pages actually visited. A shared link straight to the last
// page should not mark the whole deck as read.
export function recordSlide(id: string, page: number, total: number) {
  try {
    const state = loadState();
    const entry = state.activity.slides.find(slide => slide.id === id);
    const seen = new Set(entry?.total === total ? entry.seen : []);
    seen.add(page);
    state.activity.slides = state.activity.slides.filter(slide => slide.id !== id);
    state.activity.slides.unshift({ id, page, total, seen: [...seen], visited: Date.now() });
    storeState(state);
  } catch { /* Slides work even with blocked or full local storage. */ }
}

export function recordExperiment(id: string) {
  try {
    const state = loadState();
    const last = state.activity.labs[0];
    const visited = Date.now();
    if (last?.id === id && visited - last.visited < 1000) return;
    state.activity.labs = state.activity.labs.filter(lab => lab.id !== id);
    state.activity.labs.unshift({ id, visited });
    storeState(state);
  } catch { /* Never block a lab interaction. */ }
}
