/**
 * Article TOC: scroll to headings with offset for sticky site nav + TOC sidebar.
 */
(function () {
  function anchorOffset() {
    var styles = getComputedStyle(document.documentElement);
    var paddingTop = parseFloat(styles.scrollPaddingTop);
    if (!Number.isNaN(paddingTop) && paddingTop > 0) return paddingTop;

    var custom = styles.getPropertyValue('--article-anchor-offset').trim();
    if (custom.endsWith('rem')) {
      var rootSize = parseFloat(styles.fontSize) || 16;
      return parseFloat(custom) * rootSize;
    }
    if (custom.endsWith('px')) return parseFloat(custom);
    return 108;
  }

  function scrollToTarget(target, updateHash) {
    if (!target) return;
    var top = window.scrollY + target.getBoundingClientRect().top - anchorOffset();
    var behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    window.scrollTo({ top: Math.max(0, top), behavior: behavior });
    if (updateHash && target.id) {
      history.replaceState(null, '', '#' + target.id);
    }
  }

  function targetFromHash(hash) {
    if (!hash || hash.length < 2 || hash.charAt(0) !== '#') return null;
    var id = hash.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch (_error) {
      // Keep the raw Markdown-generated id when the hash is not URI encoded.
    }
    return document.getElementById(id);
  }

  function tocEntries(root) {
    return Array.from(root.querySelectorAll('.article-toc-list a[href^="#"]')).map(function (link) {
      return { link: link, target: targetFromHash(link.getAttribute('href')) };
    }).filter(function (entry) {
      return Boolean(entry.target);
    });
  }

  function markCurrent(entries, current) {
    entries.forEach(function (entry) {
      var active = Boolean(current && entry.target === current.target);
      entry.link.classList.toggle('is-active', active);
      if (active) entry.link.setAttribute('aria-current', 'location');
      else entry.link.removeAttribute('aria-current');
    });
  }

  function chapterPicker(root) {
    var panel = document.getElementById('article-chapters');
    if (!panel || typeof panel.showPopover !== 'function') return null;

    var picker = panel.closest('[data-article-chapter-picker]');
    if (!picker) return null;
    var nav = picker.closest('.nav');
    var inlineToc = root.querySelector('.article-toc--mobile');
    var body = root.querySelector('.article-content');
    var media = window.matchMedia('(max-width: 900px)');
    var chapters = tocEntries(panel);
    if (!nav || !inlineToc || !body || chapters.length < 2) return null;

    function positionPanel(navBottom) {
      panel.style.setProperty('--chapter-picker-top', (navBottom + 8) + 'px');
    }

    panel.addEventListener('beforetoggle', function (event) {
      if (event.newState === 'open') positionPanel(nav.getBoundingClientRect().bottom);
    });
    panel.addEventListener('toggle', function (event) {
      if (event.newState !== 'open') return;
      var link = panel.querySelector('[aria-current="location"]') || chapters[0].link;
      link.focus({ preventScroll: true });
      panel.scrollTop += link.getBoundingClientRect().top - panel.getBoundingClientRect().top - 8;
    });

    chapters.forEach(function (entry) {
      entry.link.addEventListener('click', function (event) {
        if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        panel.hidePopover();
        if (!entry.target.hasAttribute('tabindex')) {
          entry.target.setAttribute('tabindex', '-1');
          entry.target.addEventListener('blur', function () {
            entry.target.removeAttribute('tabindex');
          }, { once: true });
        }
        entry.target.focus({ preventScroll: true });
        scrollToTarget(entry.target, true);
      });
    });

    var activeChapter;
    return function updatePicker(offset) {
      var navBottom = nav.getBoundingClientRect().bottom;
      var available = media.matches && inlineToc.getBoundingClientRect().bottom <= navBottom
        && body.getBoundingClientRect().bottom > navBottom;
      if (!available) {
        if (panel.matches(':popover-open')) panel.hidePopover();
        if (!picker.hidden) picker.hidden = true;
        return;
      }
      var current = null;
      chapters.forEach(function (entry) {
        if (entry.target.getBoundingClientRect().top <= offset) current = entry;
      });
      if (picker.hidden) picker.hidden = false;
      if (activeChapter !== current) {
        markCurrent(chapters, current);
        activeChapter = current;
      }
      if (panel.matches(':popover-open')) positionPanel(navBottom);
    };
  }

  function initToc(root) {
    var entries = tocEntries(root);
    entries.forEach(function (entry) {
      entry.link.addEventListener('click', function (event) {
        event.preventDefault();
        scrollToTarget(entry.target, true);
      });
    });

    if (entries.length === 0) return;
    var updatePicker = chapterPicker(root);
    var compact = Boolean(root.querySelector('.article-toc-list--chapters'));
    var activeEntry;
    var ticking = false;
    function updateCurrent() {
      ticking = false;
      var offset = anchorOffset() + 24;
      var current = compact ? null : entries[0];
      entries.forEach(function (entry) {
        if (entry.target.getBoundingClientRect().top <= offset) current = entry;
      });
      if (updatePicker) updatePicker(offset);
      if (activeEntry === current) return;
      activeEntry = current;
      markCurrent(entries, current);
      if (compact) {
        var currentHash = current && current.link.getAttribute('href');
        root.querySelectorAll('.article-toc-chapter-details').forEach(function (details) {
          var chapter = details.closest('.article-toc-chapter');
          details.open = Boolean(currentHash && chapter && Array.from(chapter.querySelectorAll('a')).some(function (link) {
            return link.getAttribute('href') === currentHash;
          }));
        });
      }
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(updateCurrent);
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    requestUpdate();
  }

  function scrollInitialHash() {
    var hash = window.location.hash;
    if (!hash || hash.length < 2) return;
    var navigation = window.performance.getEntriesByType('navigation')[0];
    if (navigation && navigation.type !== 'navigate') return;
    var target = targetFromHash(hash);
    if (!target) return;
    requestAnimationFrame(function () {
      scrollToTarget(target, false);
    });
  }

  function init() {
    document.querySelectorAll('.article-layout--with-toc').forEach(initToc);
    scrollInitialHash();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
