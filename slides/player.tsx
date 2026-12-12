import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import type { SlideModule } from '@open-slide/core';
import { Language } from './frame';
import { recordSlide, slideResume } from '../src/features/library/activity';

const decks = import.meta.glob<SlideModule>('./*/index.tsx');
const root = document.querySelector<HTMLElement>('#talk-root')!;
const transcript = document.querySelector<HTMLElement>('[data-transcript]')!;
const { deck, article, lang, hub, alternate } = root.dataset;
const en = lang === 'en';
const t = (zh:string, english:string) => en ? english : zh;

function metric(event: 'slide_open' | 'slide_view' | 'slide_complete', step:number) {
  document.dispatchEvent(new CustomEvent('blossom:metric', { detail: {event, deck, step} }));
}

function Player({ pages }: { pages: SlideModule['default'] }) {
  const read = () => /^#[1-9]\d*$/.test(location.hash)
    ? Math.min(pages.length, Number(location.hash.slice(1))) - 1 : 0;
  const [index, show] = useState(read);
  const [dark, toggle] = useState(() => {
    try { return localStorage.getItem('theme') !== 'warm'; } catch { return true; }
  });
  const [resume, setResume] = useState(() => !location.hash ? slideResume(deck!,pages.length) : 1);
  const [full, expand] = useState(false);
  const main = useRef<HTMLElement>(null);
  const seen = useRef(new Set<number>());
  const go = (n: number) => {
    if (n < 0 || n >= pages.length) return;
    history.replaceState(null, '', '#' + (n + 1));
    main.current?.style.setProperty('--enter-x', n > index ? '2.4cqw' : '-2.4cqw');
    setResume(1);
    show(n);
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };

  useLayoutEffect(() => {
    transcript.hidden=true;
    window.scrollTo(0,0);
  }, []);
  useEffect(() => {
    const step=index+1;
    if(!(resume>1 && step===1)) recordSlide(deck!,step,pages.length);
    if(seen.current.has(step)) return;
    if(!seen.current.size) metric('slide_open',step);
    metric('slide_view',step);
    seen.current.add(step);
    if(seen.current.size===pages.length) metric('slide_complete',step);
  }, [index, resume, pages.length]);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (e.target instanceof HTMLElement && e.target.closest('textarea,input,select,[contenteditable],dialog')) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        go(index + (e.key === 'ArrowRight' ? 1 : -1));
      }
    };
    const sync = () => expand(!!document.fullscreenElement);
    const hash = () => { setResume(1); show(read()); };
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
  return (
    <Language.Provider value={en}>
      <div data-theme={dark ? 'dark' : 'warm'}>
        <div className="player">
          <nav aria-label={t('簡報工具','Presentation tools')}>
            <a href={article}>← {t('文章', 'Article')}</a>
            <a href={hub}>{t('簡報中心','All talks')}</a>
            <a href={'?text=1#'+(index+1)}>{t('文字版','Text')}</a>
            <a data-language href={alternate+'#'+(index+1)} hrefLang={en?'zh-Hant':'en'}>{en?'繁中':'English'}</a>
            <button data-theme-toggle onClick={() => toggle(!dark)}>{dark ? t('暖色', 'Warm') : t('深色', 'Dark')}</button>
            {document.fullscreenEnabled && (
              <button
                data-fullscreen
                onClick={() =>
                  (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => expand(!!document.fullscreenElement))
                }
              >
                {full ? t('退出全螢幕', 'Exit') : t('全螢幕', 'Fullscreen')}
              </button>
            )}
          </nav>
          <main tabIndex={-1} ref={main}>
            {resume>1 && <button className="resume" onClick={()=>go(resume-1)}>
              {t('接續上次進度','Resume')} · {resume} / {pages.length} →
            </button>}
            <Page />
          </main>
          <footer>
            <div
              className="progress"
              aria-hidden="true"
              style={{ transform: 'scaleX(' + (index + 1) / pages.length + ')' }}
            />
            <nav aria-label={t('換頁','Slide navigation')}>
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

function showTranscript() {
  root.hidden=true;
  transcript.hidden=false;
  transcript.querySelector<HTMLElement>('[data-slide-error]')!.hidden=false;
}
async function start() {
  const load=decks['./'+deck+'/index.tsx'];
  if(!load) throw Error('Missing presentation');
  const {default: pages, notes}=await load();
  if(pages.length!==Number(root.dataset.count) || notes?.length!==pages.length)
    throw Error('Presentation text and slide counts differ');
  createRoot(root,{onUncaughtError:showTranscript}).render(<Player pages={pages} />);
}
start().catch(showTranscript);
