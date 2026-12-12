import { readFileSync } from 'node:fs';
import { decodeSearchItems } from '../public/js/search-index-codec.js';

export function auditRegistry(root = 'dist', read = readFileSync) {
  const errors = [],
    coverage = [],
    missing = [];
  const locales = ['', '/en'].map((prefix) => {
    const items = decodeSearchItems(JSON.parse(read(root + prefix + '/search/data.json', 'utf8')));
    const ids = new Set(),
      slides = new Set();
    const html = new Map();
    let articles = 0,
      linked = 0;
    for (const { type, url } of items) {
      const id = type + ' ' + url.slice(prefix.length);
      if (!url.startsWith(prefix + '/') || ids.has(id))
        errors.push({ route: url, issues: ['locale or duplicate'] });
      ids.add(id);
      const [route, fragment] = url.split('#');
      const page = html.get(route) ?? read(root + route + 'index.html', 'utf8');
      if (fragment || type === 'slides') html.set(route, page);
      if (type === 'slides') {
        if (!slides.has(route)) {
          slides.add(route);
          const deck = JSON.parse(
            page.match(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)?.[1] ?? '{}',
          );
          const count = Number(page.match(/data-count="(\d+)"/)?.[1]);
          if (
            deck['@type'] !== 'PresentationDigitalDocument' ||
            !deck.url?.endsWith(route) ||
            !deck.name ||
            !deck.description ||
            !deck.author?.name ||
            !deck.image ||
            !count ||
            deck.hasPart?.length !== count ||
            !deck.hasPart.every(
              (part, i) =>
                part.position === i + 1 &&
                part.text &&
                part.url === deck.url + '#' + (i + 1) &&
                items.some((row) => row.url === route + '#' + (i + 1)),
            )
          )
            errors.push({ route, issues: ['slide metadata or indexing'] });
        }
        if (
          fragment &&
          !(
            Number.isInteger(+fragment) &&
            +fragment > 0 &&
            +fragment <= Number(page.match(/data-count="(\d+)"/)?.[1])
          )
        )
          errors.push({ route: url, issues: ['slide position'] });
      } else if (fragment && !page.includes('id="' + fragment + '"'))
        errors.push({ route: url, issues: ['missing anchor'] });
      if (
        /^\/(?:en\/)?(?:blog|paper-reading|projects)\/[^/]+\/$/.test(route) &&
        route !== prefix + '/blog/decisions/'
      ) {
        articles++;
        if (page.includes('data-study=')) linked++;
        else missing.push(route);
      }
    }
    coverage.push({
      locale: prefix ? 'en' : 'zh',
      resources: ids.size,
      decks: slides.size,
      articles,
      linked,
    });
    return ids;
  });
  for (const id of new Set([...locales[0], ...locales[1]])) {
    if (!locales.every((ids) => ids.has(id)))
      errors.push({ route: id, issues: ['missing localized resource'] });
  }
  return { errors, coverage, missing };
}
