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

function track(
  eventName: string,
  params: Record<string, string | number | boolean> = {},
) {
  const debugMode = new URLSearchParams(window.location.search).get('analytics_debug') === '1';
  window.gtag('event', eventName, {
    page_path: window.location.pathname,
    ...(debugMode ? { debug_mode: true } : {}),
    ...params,
  });
}

function linkLabel(link: HTMLAnchorElement): string {
  return (link.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
}

document.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const link = target.closest<HTMLAnchorElement>('a[href]');
  if (!link) return;

  const href = link.getAttribute('href') ?? '';
  const params = {
    link_url: link.href,
    link_text: linkLabel(link),
  };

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
    if (sent75) return;
    const rect = article.getBoundingClientRect();
    if (hasReachedArticleRead75(rect.top, rect.height, window.innerHeight)) {
      sent75 = true;
      track('article_read_75', {
        article_title: document.querySelector('h1')?.textContent?.trim() ?? '',
      });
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
