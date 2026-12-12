import { completedPaths, type LibraryCatalog, type LibraryState } from '../../utils/readingLibrary';

interface Deck { id: string; name: string; total: number }
interface Lab { id: string; name: string }

export function learningPanel(container: HTMLElement, articles: ReadonlySet<string>, en: boolean) {
  const prefix = en ? '/en' : '';
  const paths: Record<string, string[]> = JSON.parse(container.dataset.learningPaths!);
  const decks: Deck[] = JSON.parse(container.dataset.decks!);
  const labs: Lab[] = JSON.parse(container.dataset.labs!);
  const catalog: LibraryCatalog = {
    articles,
    slides: new Map(decks.map(deck => [deck.id, deck.total])),
    labs: new Set(labs.map(lab => lab.id)),
  };
  const slidePanel = container.querySelector('[data-slides]')!;
  const labPanel = container.querySelector('[data-experiments]')!;
  const date = new Intl.DateTimeFormat(en ? 'en' : 'zh-TW', { dateStyle: 'medium' });
  function link(href: string, label: string, detail: string) {
    const row = document.createElement('div');
    const anchor = document.createElement('a');
    const caption = document.createElement('small');
    anchor.href = prefix + href;
    anchor.textContent = label;
    caption.textContent = detail;
    row.append(anchor, caption);
    return row;
  }

  function render({ items, activity }: LibraryState) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - 6);
    const now = Date.now();
    const stats: Record<string, string> = {
      week: String(items.filter(item => item.visited >= start.getTime() && item.visited <= now).length),
      complete: String(items.filter(item => item.complete).length),
      paths: completedPaths(items, paths).length + ' / ' + Object.keys(paths).length,
      slides: activity.slides.filter(deck => deck.seen.length === deck.total).length + ' / ' + decks.length,
    };
    for (const el of container.querySelectorAll<HTMLElement>('[data-stat]')) {
      el.textContent = stats[el.dataset.stat!];
    }
    slidePanel.replaceChildren(...activity.slides.sort((a, b) => b.visited - a.visited).map(slide => {
      const name = decks.find(deck => deck.id === slide.id)!.name;
      const label = slide.seen.length === slide.total ? (en ? 'Finished' : '已看完') : (en ? 'Resume' : '繼續看');
      return link('/slides/' + slide.id + '/#' + slide.page, name, label + ' · ' + slide.page + ' / ' + slide.total);
    }));
    labPanel.replaceChildren(...activity.labs.sort((a, b) => b.visited - a.visited).map(lab =>
      link('/lab/ai/#' + lab.id, labs.find(tool => tool.id === lab.id)!.name, date.format(lab.visited))));
  }
  return { catalog, render };
}
