import { readSearchState, writeSearchState } from '/js/search-state.js';
import {
  createSearchIndex,
  suggestQuery,
  searchItems,
  searchHighlights,
  groupSearchResults,
} from '/js/search-match.js';

export function mountSearch({ lang, typeLabels, pageSize, indexUrl }) {
  const input = document.getElementById('site-search-input');
  const typeSelect = document.getElementById('site-search-type');
  const resetButton = document.getElementById('site-search-reset');
  const resultList = document.getElementById('site-search-results');
  const summary = document.getElementById('site-search-summary');
  const moreButton = document.getElementById('site-search-more');
  const emptyState = document.getElementById('site-search-empty');
  const emptyQuery = document.getElementById('site-search-empty-query');
  const emptyResetButton = document.getElementById('site-search-empty-reset');
  const suggestions = document.getElementById('site-search-suggestions');
  const recent = document.getElementById('recent-searches');
  const historyItems = document.getElementById('search-history-items');
  const historyKey = 'bloss0m:recent-searches:v1';
  let emptyTimer;
  const locale = lang === 'en' ? 'en-US' : 'zh-TW';
  const PAGE_SIZE = pageSize;
  let visibleCount = PAGE_SIZE;
  let searchIndex = [];
  let indexPromise;

  const persistState = (mode = 'replaceState') => {
    const url = writeSearchState(window.location.href, {
      query: input?.value ?? '',
      type: typeSelect?.value ?? 'all',
      page: visibleCount / PAGE_SIZE,
    });
    if (url.href !== window.location.href) window.history[mode](window.history.state, '', url);
    document.querySelectorAll('.lang-switcher a').forEach((link) => {
      const target = new URL(link.href);
      link.href = `${target.pathname}${url.search}${url.hash}`;
    });
  };

  const restoreState = () => {
    const state = readSearchState(window.location.href);
    if (input) input.value = state.query;
    if (typeSelect) typeSelect.value = state.type;
    visibleCount = state.page * PAGE_SIZE;
    persistState();
    return state;
  };

  const loadItems = () => {
    indexPromise ??= fetch(indexUrl, { cache: 'force-cache' })
      .then((response) => {
        if (!response.ok) throw new Error(`Search index request failed: ${response.status}`);
        return response.json();
      })
      .then(async (data) => {
        const { decodeSearchItems } = await import('/js/search-index-codec.js');
        searchIndex = createSearchIndex(decodeSearchItems(data));
      })
      .catch((error) => {
        indexPromise = undefined;
        throw error;
      });
    return indexPromise;
  };

  const formatDate = (iso) =>
    new Date(iso).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });

  // Activity only breaks relevance ties. Never include it in URLs or analytics.
  const recentVisits = () => {
    const times = new Map();
    try {
      const { items, activity } = JSON.parse(localStorage.getItem('bloss0m:library:v1') || '{}');
      const add = (key, stamp) => {
        if (Number.isFinite(stamp)) times.set(key, stamp);
      };
      for (const item of items ?? []) add(item.path, item.visited);
      for (const slide of activity?.slides ?? []) add('/slides/' + slide.id + '/', slide.visited);
      for (const lab of activity?.labs ?? []) add('/lab/ai/#' + lab.id, lab.visited);
    } catch {
      /* Search remains available without history. */
    }
    return times;
  };
  const render = () => {
    const query = input?.value.trim() ?? '';
    const selectedType = typeSelect?.value ?? 'all';
    const visits = recentVisits();
    let matched = searchItems(searchIndex, query, selectedType, visits);
    const suggestion = matched.length ? query : suggestQuery(query);
    if (suggestion !== query) matched = searchItems(searchIndex, suggestion, selectedType, visits);
    visibleCount = Math.min(
      visibleCount,
      Math.max(PAGE_SIZE, Math.ceil(matched.length / PAGE_SIZE) * PAGE_SIZE),
    );
    persistState();
    const grouped = query && selectedType === 'all';
    const groups = grouped
      ? groupSearchResults(matched, visibleCount)
      : [{ items: matched.slice(0, visibleCount) }];
    const visibleItems = groups.flatMap((group) => group.items);
    const options = query ? [...new Set(matched.slice(0, 5).map((item) => item.title))] : [];
    suggestions.replaceChildren(...options.map((value) => new Option(value, value)));

    if (summary) {
      if (lang === 'en') {
        summary.textContent =
          matched.length > visibleItems.length
            ? `${matched.length} result(s), showing ${visibleItems.length}`
            : `${matched.length} result(s)`;
      } else {
        summary.textContent =
          matched.length > visibleItems.length
            ? `共 ${matched.length} 筆結果，目前顯示 ${visibleItems.length} 筆`
            : `共 ${matched.length} 筆結果`;
      }
    }

    if (summary && suggestion !== query && matched.length) {
      summary.textContent +=
        (lang === 'en' ? ' · Results for ' : ' · 顯示相近詞結果「') +
        suggestion +
        (lang === 'en' ? '' : '」');
    }
    if (!resultList) {
      return;
    }

    const hasResults = matched.length > 0;
    resultList.hidden = !hasResults;
    if (emptyState) {
      emptyState.hidden = hasResults;
    }
    if (moreButton) {
      moreButton.hidden = !hasResults || visibleItems.length >= matched.length;
    }
    if (emptyQuery) {
      if (lang === 'en') {
        emptyQuery.textContent = query
          ? `Current keyword: “${input?.value.trim() ?? ''}”`
          : 'No content is available under the selected type.';
      } else {
        emptyQuery.textContent = query
          ? `目前關鍵字：「${input?.value.trim() ?? ''}」`
          : '目前選擇的內容類型沒有可顯示的項目。';
      }
    }

    if (!hasResults) {
      resultList.replaceChildren();
      if (query)
        emptyTimer = setTimeout(() => {
          document.dispatchEvent(
            new CustomEvent('blossom:metric', { detail: { event: 'search_no_results' } }),
          );
        }, 750);
      return;
    }

    const escapeHtml = (value) =>
      String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');

    const split = searchHighlights(suggestion);
    const highlight = (text) =>
      split(text)
        .map((part, index) => (index % 2 ? '<mark>' + escapeHtml(part) + '</mark>' : escapeHtml(part)))
        .join('');
    resultList.innerHTML = groups
      .flatMap((group) =>
        group.items.map((item, i) => {
          const heading =
            grouped && !i
              ? '<h2 class="result-heading">' +
                typeLabels[item.type] +
                ' · ' +
                group.items.length +
                ' / ' +
                group.total +
                '</h2>'
              : '';
          const meta = [
            ...new Set(
              [typeLabels[item.type], item.category, item.date && formatDate(item.date)].filter(Boolean),
            ),
          ];
          const tags = (item.tags ?? [])
            .slice(0, 4)
            .map((tag) => `<li><span class="tag-pill">${highlight(tag)}</span></li>`)
            .join('');
          const tagsHtml = tags ? `<ul class="post-tags">${tags}</ul>` : '';
          return `
          <li class="blog-list-item">
            <div class="blog-list-body">
              ${heading}
              <a href="${escapeHtml(item.url)}">${highlight(item.title)}</a>
              <div class="meta">${highlight(meta.join(' · '))}</div>
              <p class="blog-list-desc">${highlight(item.description)}</p>
              ${tagsHtml}
            </div>
          </li>
        `;
        }),
      )
      .join('');
  };

  let revision = 0;
  const updateResults = async () => {
    const current = ++revision;
    clearTimeout(emptyTimer);
    if (summary) summary.textContent = lang === 'en' ? 'Searching…' : '搜尋中…';
    try {
      await loadItems();
      if (current === revision) render();
    } catch {
      if (summary)
        summary.textContent =
          lang === 'en'
            ? 'Search is temporarily unavailable. Please try again.'
            : '搜尋暫時無法使用，請稍後重試。';
    }
  };

  // Keep only intentional searches, never partial keystrokes or URL visits.
  const readHistory = () => {
    try {
      const list = JSON.parse(localStorage.getItem(historyKey) || '[]');
      return list.filter((text) => typeof text === 'string' && text.length && text.length <= 100).slice(0, 5);
    } catch {
      return [];
    }
  };
  const showHistory = () => {
    const list = readHistory();
    recent.hidden = !list.length;
    historyItems.replaceChildren(
      ...list.map((query) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = query;
        button.addEventListener('click', () => {
          input.value = query;
          typeSelect.value = 'all';
          input.dispatchEvent(new Event('input'));
          input.focus();
        });
        return button;
      }),
    );
  };
  const remember = () => {
    const query = input.value.trim();
    if (!query || query.length > 100) return;
    const list = [query, ...readHistory().filter((value) => value !== query)].slice(0, 5);
    try {
      localStorage.setItem(historyKey, JSON.stringify(list));
    } catch {
      return;
    }
    showHistory();
  };
  document.getElementById('clear-search-history').addEventListener('click', () => {
    try {
      localStorage.removeItem(historyKey);
    } catch {
      return;
    }
    showHistory();
    input.focus();
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing) remember();
  });
  resultList.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      remember();
      if (input.value.trim())
        document.dispatchEvent(
          new CustomEvent('blossom:metric', { detail: { event: 'search_result_open' } }),
        );
    }
  });
  showHistory();
  if (location.hash === '#site-search-input') input.focus();

  input?.addEventListener('input', () => {
    visibleCount = PAGE_SIZE;
    persistState();
    updateResults();
  });
  typeSelect?.addEventListener('change', () => {
    visibleCount = PAGE_SIZE;
    persistState('pushState');
    updateResults();
  });
  resetButton?.addEventListener('click', () => {
    if (input) input.value = '';
    if (typeSelect) typeSelect.value = 'all';
    visibleCount = PAGE_SIZE;
    persistState('pushState');
    updateResults();
  });
  emptyResetButton?.addEventListener('click', () => {
    if (input) input.value = '';
    if (typeSelect) typeSelect.value = 'all';
    visibleCount = PAGE_SIZE;
    persistState('pushState');
    updateResults();
    input?.focus();
  });
  moreButton?.addEventListener('click', () => {
    visibleCount += PAGE_SIZE;
    persistState('pushState');
    updateResults();
  });

  window.addEventListener('popstate', () => {
    restoreState();
    updateResults();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      showHistory();
      restoreState();
      updateResults();
    }
  });
  const initialState = restoreState();
  if (initialState.query || initialState.type !== 'all' || initialState.page > 1) updateResults();
}
