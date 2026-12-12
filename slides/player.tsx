import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import type { SlideModule } from '@open-slide/core';
import { Language } from './frame';

const decks: Record<string, () => Promise<SlideModule>> = {
  ocr: () => import('./ocr'),
  rag: () => import('./rag'),
  line: () => import('./line'),
};

function Player({ pages, article, en }: { pages: SlideModule['default']; article: string; en: boolean }) {
  const read = () => Math.max(0, Math.min(pages.length - 1, (Number(location.hash.slice(1)) | 0) - 1));
  const [index, show] = useState(read);
  const [dark, toggle] = useState(true);
  const [full, expand] = useState(false);
  const main = useRef<HTMLElement>(null);
  const go = (n: number) => {
    if (n < 0 || n >= pages.length) return;
    history.replaceState(null, '', '#' + (n + 1));
    main.current?.style.setProperty('--enter-x', n > index ? '2.4cqw' : '-2.4cqw');
    show(n);
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowRight') go(index + 1);
      if (e.key === 'ArrowLeft') go(index - 1);
    };
    const sync = () => expand(!!document.fullscreenElement);
    const hash = () => show(read());
    window.addEventListener('hashchange', hash);
    window.addEventListener('keydown', keys);
    document.addEventListener('fullscreenchange', sync);
    return () => {
      window.removeEventListener('keydown', keys);
      window.removeEventListener('hashchange', hash);
      document.removeEventListener('fullscreenchange', sync);
    };
  }, [index]);
  const Page = pages[index]!;
  const t = (zh: string, english: string) => (en ? english : zh);
  return (
    <Language.Provider value={en}>
      <div data-theme={dark ? 'dark' : 'warm'}>
        <div className="player">
          <nav>
            <a href={article}>← {t('閱讀文章', 'Article')}</a>
            <button onClick={() => toggle(!dark)}>{dark ? t('暖色', 'Warm') : t('深色', 'Dark')}</button>
            {document.fullscreenEnabled && (
              <button
                onClick={() =>
                  full ? document.exitFullscreen() : document.documentElement.requestFullscreen()
                }
              >
                {full ? t('退出全螢幕', 'Exit') : t('全螢幕', 'Fullscreen')}
              </button>
            )}
          </nav>
          <main tabIndex={-1} ref={main}>
            <Page />
          </main>
          <footer>
            <div
              className="progress"
              aria-hidden="true"
              style={{ transform: 'scaleX(' + (index + 1) / pages.length + ')' }}
            />
            <nav>
              <span aria-live="polite">
                Bloss0m　{index + 1} / {pages.length}
              </span>
              {index > 0 && <button onClick={() => go(index - 1)}>← {t('上頁', 'Prev')}</button>}
              {index === pages.length - 1 ? (
                <a href={article}>{t('讀全文', 'Read more')} →</a>
              ) : (
                <button className="next" onClick={() => go(index + 1)}>
                  {t('下頁', 'Next')} →
                </button>
              )}
            </nav>
          </footer>
        </div>
      </div>
    </Language.Provider>
  );
}

const root = document.querySelector<HTMLElement>('#talk-root')!;
decks[root.dataset.deck!]!().then((module) =>
  createRoot(root).render(
    <Player pages={module.default} article={root.dataset.article!} en={root.dataset.lang === 'en'} />,
  ),
);
