import { onCLS, onINP, onLCP, type Metric } from 'web-vitals';
import { hasReachedArticleRead75 } from '../utils/articleReadingProgress';

type Gtag = (
  command: 'event',
  eventName: string,
  params?: Record<string, string | number | boolean>,
) => void;

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: Gtag;
  }
}

window.dataLayer = window.dataLayer || [];
window.gtag = window.gtag || function gtag(...args) {
  window.dataLayer.push(args);
};

const isSearch = /^\/(?:en\/)?search\/?$/.test(location.pathname);
const pendingSearch = { search_no_results: 'bloss0m:empty-search', search_result_open: 'bloss0m:search-open' };

function track(
  eventName: string,
  params: Record<string, string | number | boolean> = {},
) {
  if (isSearch) return;
  const debugMode = new URLSearchParams(window.location.search).get('analytics_debug') === '1';
  window.gtag('event', eventName, {
    page_path: window.location.pathname,
    page_location: location.origin + location.pathname,
    ...(debugMode ? { debug_mode: true } : {}),
    ...params,
  });
}

// Count each type of search interaction once, on the next non-search page in this tab.
// No query, result label, form field or library contents cross this boundary.
window.addEventListener('blossom:analytics-ready', () => {
  try {
    for (const [name, key] of Object.entries(pendingSearch)) {
      const pending = sessionStorage.getItem(key);
      sessionStorage.removeItem(key);
      if (pending === '/search/' || pending === '/en/search/') {
        track(name, { page_path: pending, page_location: location.origin + pending });
      }
    }
  } catch { /* Session storage may be disabled. */ }
}, { once: true });

document.addEventListener('blossom:metric', event => {
  if (!(event instanceof CustomEvent)) return;
  const { event: name, tool, path, deck, step } = event.detail ?? {};
  if ((name === 'search_no_results' || name === 'search_result_open') && isSearch) {
    try { sessionStorage.setItem(pendingSearch[name as keyof typeof pendingSearch], location.pathname); } catch { /* Optional telemetry. */ }
  } else if (name === 'path_complete' && ['ai-agent', 'enterprise-rag', 'ai-platform-governance', 'document-intelligence'].includes(path)) {
    track(name, { path_id: path });
  } else if (['slide_open', 'slide_view', 'slide_complete'].includes(name)
    && typeof deck === 'string' && /^[a-z0-9-]+$/.test(deck)
    && location.pathname.replace('/en/', '/') === '/slides/' + deck + '/'
    && Number.isSafeInteger(step) && step > 0 && step <= 10000) {
    track(name, { deck, step });
  } else if (name === 'reading_saved' || name === 'reading_resumed') {
    track(name);
  } else if (name === 'lab_experiment' && [
    'retrieval', 'routing', 'evaluation', 'cost', 'vector', 'hybrid', 'reranker', 'context', 'workflow', 'hallucination',
  ].includes(tool)) {
    track(name, { tool });
  }
});

document.addEventListener('change', ({ target }) => {
  if (target instanceof HTMLInputElement && target.matches('.scenarios input[name="workflow"]:checked')) {
    const choices = [...document.querySelectorAll('.scenarios input[name="workflow"]')];
    track('project_scenario_select', { scenario: choices.indexOf(target) + 1 });
  }
});

document.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const summary = target.closest<HTMLElement>('.scenarios .trace summary');
  const trace = summary?.closest('.trace');
  if (trace && summary && !summary.closest('details')?.open) {
    track('project_step_open', {
      scenario: [...document.querySelectorAll('.scenarios .trace')].indexOf(trace) + 1,
      step: [...trace.querySelectorAll('summary')].indexOf(summary) + 1,
    });
  }
  const filter = target.closest<HTMLButtonElement>('[data-portfolio] button[data-filter]');
  if (filter && filter.dataset.filter) track('project_filter_change', { topic: filter.dataset.filter });
  const link = target.closest<HTMLAnchorElement>('a[href]');
  if (!link) return;

  const href = link.getAttribute('href') ?? '';
  const params = {
    link_url: link.protocol === 'mailto:' ? 'mailto:' : link.origin + link.pathname,
  };

  if (link.hostname === 'github.com') track('github_click', params);
  if (link.origin === location.origin && /^\/(?:en\/)?slides\//.test(link.pathname)) track('slide_click', params);
  if (link.matches('[data-study]')) track('study_click', params);
  if (link.matches('[data-project-connection]')) track('project_connection_click', params);
  if (link.closest('.case-metrics, .case-links') || link.hash === '#case-evaluation') {
    track('project_evidence_click', params);
  }
  if (link.closest('.decisions li') || link.pathname.endsWith('/blog/decisions/')) {
    track('decision_record_click', params);
  }
  if (link.matches('[data-paper-next]')) {
    track('paper_reading_next_click', {
      ...params,
      next_kind: link.dataset.paperNext ?? 'unknown',
      path_id: link.dataset.paperPathLink ?? '',
    });
  } else if (link.matches('[data-paper-path-link]')) {
    track('paper_reading_path_click', {
      ...params,
      path_id: link.dataset.paperPathLink ?? '',
    });
  } else if (link.matches('[data-related-article]')) {
    track('related_article_click', params);
  } else if (link.closest('.topic-path')) {
    track('topic_path_click', params);
  } else if (link.closest('.lang-switcher')) {
    track('language_switch', params);
  } else if (href.startsWith('mailto:')) {
    const isNewsletter = /newsletter|電子報/i.test(href);
    track(
      isNewsletter ? 'newsletter_intent' : 'contact_intent',
      {
        ...params,
        contact_channel: 'email',
        contact_action: 'mailto_click',
        contact_stage: 'click_only',
        contact_context: link.dataset.analyticsContact ?? (isNewsletter ? 'newsletter_pilot' : 'speaking_invitation'),
      },
    );
  } else if (link.origin === window.location.origin && /^\/(?:en\/)?(?:paper-reading\/)?feed\.xml$/.test(link.pathname)) {
    track('rss_follow', params);
  } else if (
    link.origin === window.location.origin
    && /\/(?:en\/)?projects\//.test(link.pathname)
  ) {
    track('project_click', params);
  } else if (
    link.origin === window.location.origin
    && /\/(?:en\/)?blog\//.test(link.pathname)
    && /\/(?:en\/)?blog\//.test(window.location.pathname)
  ) {
    track('article_internal_click', params);
  } else if (link.origin !== window.location.origin && /^https?:/.test(link.href)) {
    track('outbound_click', params);
  }
}, { passive: true });

const reportedEssences = new WeakSet<HTMLDetailsElement>();
document.addEventListener('toggle', (event) => {
  const details = event.target;
  if (!(details instanceof HTMLDetailsElement)
    || !details.matches('[data-paper-essence]')
    || !details.open
    || reportedEssences.has(details)) return;
  reportedEssences.add(details);
  track('paper_essence_open', {
    paper_slug: details.dataset.paperEssence ?? '',
  });
}, { capture: true });

const article = document.querySelector<HTMLElement>('[data-article-reader]');
if (article) {
  let sent75 = false;
  const reportDepth = () => {
    const rect = article.getBoundingClientRect();
    if (!sent75 && hasReachedArticleRead75(rect.top, rect.height, window.innerHeight)) {
      sent75 = true;
      track('article_read_75', {
        article_title: document.querySelector('h1')?.textContent?.trim() ?? '',
      });
    }
    if (sent75 && rect.bottom <= window.innerHeight + 1) {
      track('article_complete');
      window.removeEventListener('scroll', reportDepth);
      window.removeEventListener('resize', reportDepth);
    }
  };
  window.addEventListener('scroll', reportDepth, { passive: true });
  window.addEventListener('resize', reportDepth);
  reportDepth();
}

function reportWebVital(metric: Metric) {
  track('web_vital', {
    metric_name: metric.name,
    metric_value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
    metric_id: metric.id,
    metric_rating: metric.rating,
  });
}

onCLS(reportWebVital);
onINP(reportWebVital);
onLCP(reportWebVital);
