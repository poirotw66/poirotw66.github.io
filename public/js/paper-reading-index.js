import { createPaperArchiveLoader } from './paper-archive-loader.js';
import { createSearchIndex, searchItems } from './search-match.js';

const list = document.getElementById('paper-reading-list');
const summary = document.getElementById('paper-reading-summary');
const moreBtn = document.getElementById('paper-list-more');
const statusEl = document.getElementById('paper-list-status');
if (list) {
  const queryEl = document.getElementById('filter-query');
  const controls = {
    q: queryEl,
    field: document.getElementById('filter-field'),
    difficulty: document.getElementById('filter-difficulty'),
    year: document.getElementById('filter-year'),
  };
  const filterControls = Object.entries(controls);
  const filterToggle = document.getElementById('paper-filter-toggle');
  const filterCount = document.getElementById('paper-filter-count');
  const resetEl = document.getElementById('filter-reset');
  const staticPagination = document.querySelector('#paper-library .archive-pagination');
  const languageLinks = document.querySelectorAll('.lang-switcher a');
  const isEn = document.documentElement.lang === 'en';

  const initialItems = [...list.querySelectorAll('[data-paper-reading-item="1"]')];
  const cardsByPage = new Map([[1, initialItems]]);
  let searchIndex;
  const totalPages = Number(moreBtn?.getAttribute('data-total-pages') ?? '1');
  const totalCount = Number(moreBtn?.getAttribute('data-total-count') ?? initialItems.length);
  const errorEl = document.getElementById('paper-list-error');
  const retryBtn = document.getElementById('paper-list-retry');
  let browsePage = 1;
  let browseLoading = false;
  let browseFailed = false;
  let searchAttempted = false;
  let searchRequest;
  let editingQuery = false;
  let archive;

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  const createPaperCard = (raw) => {
    const item = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, typeof value === 'string' ? escapeHtml(value) : value]));
    if (raw.series) item.series = Object.fromEntries(Object.entries(raw.series).map(([key, value]) => [key, escapeHtml(value)]));
    const li = document.createElement('li');
    li.className = 'blog-list-item';
    li.setAttribute('data-paper-reading-item', '1');
    li.setAttribute('data-year', raw.year);
    li.setAttribute('data-field', raw.field);
    li.setAttribute('data-difficulty', raw.difficulty);
    li.setAttribute('data-search-text', raw.searchText);
    if (raw.paperTitle !== undefined) li.dataset.paperTitle = raw.paperTitle;
    if (raw.tags !== undefined) li.dataset.paperTags = JSON.stringify(raw.tags);

    let thumbHtml = '';
    if (item.image) {
      thumbHtml = `<a href="${item.href}" class="blog-list-thumb" aria-hidden="true" tabindex="-1"><img src="${item.image}" alt="" class="blog-list-thumb-img" width="200" height="125" loading="lazy" decoding="async" /></a>`;
    }

    let seriesHtml = '';
    if (item.series) {
      const seriesHref = isEn ? `/en/paper-reading/series/${item.series.id}/` : `/paper-reading/series/${item.series.id}/`;
      seriesHtml = `<a class="series-chip" href="${seriesHref}">${item.series.title}: Part ${item.series.part}</a><span class="meta-sep">,</span>`;
    }

    let diffHtml = '';
    if (item.difficulty) {
      diffHtml = `<span class="difficulty difficulty-${item.difficulty}">${item.difficultyLabel}</span>`;
    }

    let pathHtml = '';
    if (item.readingPathTitle) {
      pathHtml = `<span class="reading-path-chip">${item.readingPathTitle}</span>`;
    }

    let fieldHtml = '';
    if (item.field) {
      fieldHtml = `<span class="meta-sep">,</span><span>${item.field}</span>`;
    }

    const noteLabel = isEn ? 'Note' : '筆記';
    const paperLabel = isEn ? 'Paper' : '論文';
    const essenceSummary = isEn ? 'Understand it in 90 seconds' : '90 秒掌握這篇論文';
    const readFull = isEn ? 'Read the full deep dive' : '進入完整精讀';

    li.innerHTML = `
      ${thumbHtml}
      <div class="blog-list-body">
        <h3 class="blog-list-title"><a href="${item.href}">${item.title}</a></h3>
        <div class="paper-list-labels">
          ${diffHtml}
          ${pathHtml}
        </div>
        <div class="meta">
          ${seriesHtml}
          <span>${noteLabel}: ${item.formattedDate}</span>
          <span class="meta-sep">,</span>
          <span>${paperLabel}: ${item.year}</span>
          ${fieldHtml}
        </div>
        <p class="blog-list-desc">${item.description}</p>
        <details class="paper-essence" data-paper-essence="${item.slug}">
          <summary>${essenceSummary}</summary>
          <div class="paper-essence-content" data-essence-content>
            <a href="${item.href}" class="paper-essence-read" data-paper-next="essence">
              ${readFull} <span aria-hidden="true">→</span>
            </a>
          </div>
        </details>
      </div>
    `;
    return li;
  };

  const readFilters = () => Object.fromEntries(filterControls.map(([key, control]) => [key, control?.value.trim() ?? '']));
  const hasFilters = () => Object.values(readFilters()).some(Boolean);

  const apply = () => {
    const { q: query, field, difficulty, year } = readFilters();
    const filtering = Boolean(query || field || difficulty || year);
    const pages = [...cardsByPage].sort(([a], [b]) => a - b);
    const archiveCards = pages.flatMap(([, cards]) => cards);
    let candidates = filtering ? archiveCards : pages.filter(([page]) => page <= browsePage).flatMap(([, cards]) => cards);
    if (query) {
      searchIndex ??= createSearchIndex(archiveCards.map((card) => ({
        card,
        title: card.querySelector('.blog-list-title a')?.textContent,
        alternateTitles: [card.dataset.paperTitle],
        tags: JSON.parse(card.dataset.paperTags ?? '[]'),
        category: card.dataset.field,
        description: card.dataset.paperTitle === undefined
          ? card.dataset.searchText
          : [card.querySelector('.blog-list-desc')?.textContent, card.dataset.difficulty].join(' '),
      })));
      candidates = searchItems(searchIndex, query).map(({ card }) => card);
    }
    const matches = candidates.filter(({ dataset }) => (!field || dataset.field === field)
      && (!difficulty || dataset.difficulty === difficulty)
      && (!year || dataset.year === year));
    const visibleCount = matches.length;
    const visibleCards = new Set(matches);
    for (const card of archiveCards) card.style.display = visibleCards.has(card) ? '' : 'none';

    const orderedCards = query ? [...matches, ...archiveCards.filter((card) => !visibleCards.has(card))] : archiveCards;
    let nextCard = list.firstElementChild;
    for (const card of orderedCards) {
      if (card === nextCard) nextCard = nextCard.nextElementSibling;
      else if (list.moveBefore) list.moveBefore(card, nextCard);
      else list.insertBefore(card, nextCard);
    }

    const state = archive.snapshot();
    const { loading, failed, complete } = filtering ? state : {
      loading: browseLoading,
      failed: browseFailed && !cardsByPage.has(browsePage + 1),
      complete: browsePage === totalPages,
    };
    const resultsLabel = isEn ? `${visibleCount} ${visibleCount === 1 ? 'result' : 'results'}` : `${visibleCount} 筆結果`;
    let summaryText = isEn ? `${totalCount} notes; ${visibleCount} shown` : `${totalCount} 篇精讀，目前顯示 ${visibleCount} 篇`;
    let statusText = isEn ? `Showing ${visibleCount} of ${totalCount} notes` : `已顯示 ${visibleCount} / ${totalCount} 篇精讀`;
    if (filtering && complete) {
      summaryText = isEn ? `${resultsLabel} across ${totalCount} notes` : `共 ${resultsLabel}，已搜尋 ${totalCount} 篇精讀`;
      statusText = isEn ? `Showing ${resultsLabel}` : `已顯示 ${resultsLabel}`;
    } else if (filtering) {
      const progress = isEn ? `${state.loadedCount} of ${totalCount} notes searched` : `已搜尋 ${state.loadedCount} / ${totalCount} 篇`;
      summaryText = loading
        ? (isEn ? `Searching… ${resultsLabel} so far. ${progress}.` : `搜尋中…目前有 ${resultsLabel}，${progress}。`)
        : (isEn ? `Partial results: ${resultsLabel}. ${progress}.` : `部分結果：${resultsLabel}，${progress}。`);
      statusText = isEn ? `Showing ${resultsLabel} so far` : `目前顯示 ${resultsLabel}`;
    }
    if (summary && summary.textContent !== summaryText) summary.textContent = summaryText;
    if (statusEl && statusEl.textContent !== statusText) statusEl.textContent = statusText;
    if (staticPagination) staticPagination.hidden = filtering;
    if (moreBtn) {
      moreBtn.disabled = loading;
      moreBtn.style.display = filtering || complete ? 'none' : '';
    }
    if (errorEl) errorEl.hidden = !failed;
    if (retryBtn) retryBtn.disabled = loading;
    list.setAttribute('aria-busy', String(loading));
  };

  archive = createPaperArchiveLoader({
    totalPages,
    totalCount,
    initialSlugs: initialItems.map((item) => item.querySelector('[data-paper-essence]')?.dataset.paperEssence),
    pageSize: initialItems.length,
    fetchPage: async (page) => {
      const url = `${isEn ? '/en' : ''}/paper-reading/data/${page}.json`;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Paper page ${page}: HTTP ${response.status}`);
      const items = await response.json();
      const localUrl = (value) => typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !/[\\\x00-\x20]/.test(value);
      if (!Array.isArray(items) || items.some((item) => !item || typeof item.slug !== 'string' || !localUrl(item.href) || (item.image && !localUrl(item.image)) || !['title', 'description', 'searchText', 'formattedDate', 'year', 'field', 'difficulty'].every((key) => typeof item[key] === 'string') || (item.series && (typeof item.series.id !== 'string' || !/^[a-z0-9-]+$/.test(item.series.id))))) throw new Error('Invalid paper page');
      if (items.some(({ paperTitle, tags }) => (paperTitle !== undefined && typeof paperTitle !== 'string')
        || (tags !== undefined && (!Array.isArray(tags) || tags.some((tag) => typeof tag !== 'string'))))) {
        throw new Error('Invalid paper search fields');
      }
      return items;
    },
    onChange: (state) => {
      for (const [page, items] of state.pages) {
        if (cardsByPage.has(page)) continue;
        const fragment = document.createDocumentFragment();
        const cards = items.map(createPaperCard);
        cards.forEach((card) => fragment.appendChild(card));
        cardsByPage.set(page, cards);
        list.appendChild(fragment);
        searchIndex = undefined;
      }
      apply();
    },
  });

  const loadSearch = () => {
    if (searchRequest) return searchRequest;
    searchAttempted = true;
    searchRequest = archive.loadAll().catch(apply).finally(() => {
      searchRequest = undefined;
    });
    return searchRequest;
  };
  const load = async () => {
    if (hasFilters()) return loadSearch();
    if (browseLoading || browsePage >= totalPages) return;

    browseLoading = true;
    apply();
    try {
      if (!cardsByPage.has(browsePage + 1)) await archive.loadNext();
      browsePage += 1;
      browseFailed = false;
    } catch {
      browseFailed = true;
    } finally {
      browseLoading = false;
      apply();
    }
  };

  const refreshFilters = () => {
    if (filterCount) {
      const count = [controls.field, controls.difficulty, controls.year].filter(control => control?.value).length;
      filterCount.textContent = count ? (isEn ? `(${count} active)` : `（已啟用 ${count} 項）`) : '';
    }
    const state = archive.snapshot();
    if (hasFilters() && !state.complete && (!searchAttempted || !state.failed)) loadSearch();
    apply();
  };

  const syncLanguageLinks = (url) => {
    for (const link of languageLinks) {
      const target = new URL(link.href);
      link.href = `${target.pathname}${url.search}${url.hash}`;
    }
  };

  const persistFilters = (mode) => {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(readFilters())) {
      const current = url.searchParams.getAll(key);
      if (value && (current.length !== 1 || current[0] !== value)) {
        url.searchParams.set(key, value);
      } else if (!value && current.length) {
        url.searchParams.delete(key);
      }
    }
    syncLanguageLinks(url);
    if (url.href === window.location.href) return false;
    window.history[mode](window.history.state, '', url);
    return true;
  };

  const restoreFilters = () => {
    editingQuery = false;
    const params = new URL(window.location.href).searchParams;
    for (const [key, control] of filterControls) {
      if (!control) continue;
      control.value = key === 'q' ? (params.get(key) ?? '').trim() : params.get(key) ?? '';
      if (control instanceof HTMLSelectElement && control.selectedIndex < 0) control.value = '';
    }
    persistFilters('replaceState');
    refreshFilters();
  };

  const updateQuery = (event) => {
    if (event.isComposing) return;
    if (persistFilters(editingQuery ? 'replaceState' : 'pushState')) editingQuery = true;
    refreshFilters();
  };
  const commitFilters = () => {
    editingQuery = false;
    persistFilters('pushState');
    refreshFilters();
  };

  moreBtn?.addEventListener('click', load);
  filterToggle?.addEventListener('click', () => {
    filterToggle.setAttribute('aria-expanded', String(filterToggle.getAttribute('aria-expanded') !== 'true'));
  });
  retryBtn?.addEventListener('click', load);
  queryEl?.addEventListener('input', updateQuery);
  queryEl?.addEventListener('compositionend', updateQuery);
  queryEl?.addEventListener('blur', () => { editingQuery = false; });
  queryEl?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing) editingQuery = false;
  });
  for (const control of [controls.field, controls.difficulty, controls.year]) {
    control?.addEventListener('change', commitFilters);
  }
  resetEl?.addEventListener('click', () => {
    for (const [, control] of filterControls) if (control) control.value = '';
    commitFilters();
  });
  window.addEventListener('popstate', restoreFilters);
  window.addEventListener('hashchange', () => {
    editingQuery = false;
    syncLanguageLinks(new URL(window.location.href));
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) restoreFilters();
  });

  const essenceRequests = new Map();
  const loadEssence = (slug) => {
    if (!essenceRequests.has(slug)) {
      const request = fetch(`${isEn ? '/en' : ''}/paper-reading/data/essence/${encodeURIComponent(slug)}.json`)
        .then((response) => {
          if (!response.ok) throw new Error('Failed to load paper summary');
          return response.json();
        })
        .then((points) => {
          if (!Array.isArray(points) || points.some((point) => !Array.isArray(point) || point.length !== 2 || point.some((value) => typeof value !== 'string'))) throw new Error('Invalid paper summary');
          return points;
        })
        .catch((error) => { essenceRequests.delete(slug); throw error; });
      essenceRequests.set(slug, request);
    }
    return essenceRequests.get(slug);
  };

  list.addEventListener('toggle', (event) => {
    const details = event.target;
    if (!details || !details.matches || !details.matches('details.paper-essence') || !details.open) return;
    const content = details.querySelector('[data-essence-content]');
    if (!content || content.querySelector('dl')) return;

    const slug = details.getAttribute('data-paper-essence');
    if (!slug) return;

    loadEssence(slug)
      .then((points) => {
        if (content.querySelector('dl')) return;
        content.querySelector('[data-essence-error]')?.remove();
        if (points && points.length > 0) {
          const dl = document.createElement('dl');
          points.forEach(([label, text]) => {
            const div = document.createElement('div');
            const dt = document.createElement('dt');
            dt.textContent = label;
            const dd = document.createElement('dd');
            dd.textContent = text;
            div.appendChild(dt);
            div.appendChild(dd);
            dl.appendChild(div);
          });
          const readLink = content.querySelector('.paper-essence-read');
          if (readLink) {
            content.insertBefore(dl, readLink);
          } else {
            content.appendChild(dl);
          }
        }
      })
      .catch(() => {
        let message = content.querySelector('[data-essence-error]');
        if (!message) {
          message = document.createElement('p');
          message.dataset.essenceError = '';
          message.setAttribute('role', 'status');
          content.prepend(message);
        }
        message.textContent = isEn ? 'Summary unavailable. Close and reopen to retry, or read the full note.' : '摘要暫時無法載入。可收合後重新展開重試，或進入完整精讀。';
      });
  }, true);

  restoreFilters();
}
