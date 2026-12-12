/** Article reader: reading progress, resume links, and code-block copy controls. */
(function () {
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }

    return new Promise(function (resolve, reject) {
      var textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        if (!document.execCommand('copy')) throw new Error('Clipboard copy failed');
        resolve();
      } catch (error) {
        reject(error);
      } finally {
        textarea.remove();
      }
    });
  }

  function languageLabel(pre, code) {
    var explicit = pre.dataset.language || code.dataset.language;
    if (explicit) return explicit;
    var className = (pre.className || '') + ' ' + (code.className || '');
    var match = className.match(/(?:language-|lang-)([\w-]+)/i);
    return match ? match[1] : 'code';
  }

  function enhanceCodeBlocks(root) {
    var copyLabel = root.dataset.copyLabel || 'Copy';
    var copiedLabel = root.dataset.copiedLabel || 'Copied';
    var copyFailedLabel = root.dataset.copyFailedLabel || 'Copy failed';

    root.querySelectorAll('.article-content pre').forEach(function (pre) {
      if (pre.closest('.code-block-shell')) return;
      var code = pre.querySelector('code');
      if (!code) return;
      var languageId = languageLabel(pre, code).toLowerCase();
      // Mermaid source is replaced by a rendered SVG and should never be
      // wrapped in the copy-code toolbar.
      if (languageId === 'mermaid') return;

      var shell = document.createElement('div');
      shell.className = 'code-block-shell';
      var toolbar = document.createElement('div');
      toolbar.className = 'code-block-toolbar';

      var language = document.createElement('span');
      language.className = 'code-block-language';
      language.textContent = languageId;

      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'code-copy-button';
      button.textContent = copyLabel;
      button.setAttribute('aria-label', copyLabel);
      button.setAttribute('aria-live', 'polite');

      button.addEventListener('click', function () {
        copyText(code.textContent || '').then(function () {
          return true;
        }, function () {
          return false;
        }).then(function (copied) {
          var label = copied ? copiedLabel : copyFailedLabel;
          button.textContent = label;
          button.setAttribute('aria-label', label);
          button.classList.toggle('is-copied', copied);
          window.setTimeout(function () {
            button.textContent = copyLabel;
            button.setAttribute('aria-label', copyLabel);
            button.classList.remove('is-copied');
          }, 1800);
        });
      });

      toolbar.append(language, button);
      pre.parentNode.insertBefore(shell, pre);
      shell.append(toolbar, pre);
    });
  }

  function initProgress(root) {
    var content = root.querySelector('.article-content');
    var progress = root.querySelector('[data-reading-progress]');
    var fill = root.querySelector('[data-reading-progress-fill]');
    if (!content || !progress || !fill) return;

    var ticking = false;
    function update() {
      var rect = content.getBoundingClientRect();
      var start = window.scrollY + rect.top - window.innerHeight * 0.2;
      var readableDistance = Math.max(content.scrollHeight - window.innerHeight * 0.55, 1);
      var value = Math.min(1, Math.max(0, (window.scrollY - start) / readableDistance));
      var percent = Math.round(value * 100);
      fill.style.transform = 'scaleX(' + value + ')';
      progress.setAttribute('aria-valuenow', String(percent));
      ticking = false;
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    // Let the browser batch layout after the code toolbars have been inserted.
    requestUpdate();
  }

  function initResume(root) {
    var prompt = root.querySelector('[data-reading-resume]');
    if (!prompt) return;
    var content = root.querySelector('.article-content');
    var chapters = Array.from(content.querySelectorAll(':scope > h2[id]')).filter(function (heading) {
      return heading.id && document.getElementById(heading.id) === heading;
    });
    if (chapters.length < 2) return;

    var key = 'bloss0m:reading-resume:v1:' + window.location.pathname.replace(/\/$/, '');
    var storage;
    var saved;
    try {
      storage = window.localStorage;
      saved = storage.getItem(key);
    } catch (_error) {
      return;
    }

    var navigation = window.performance.getEntriesByType('navigation')[0];
    // An edited chapter can keep its former fragment on a child anchor.
    var savedTarget = saved && document.getElementById(saved);
    var chapter = savedTarget && chapters.find(function (heading) {
      return heading === savedTarget || heading === savedTarget.parentElement;
    });
    // Restored pages retain their original layout and scroll position.
    if (chapter && !window.location.hash && (!navigation || navigation.type === 'navigate')) {
      prompt.querySelector('[data-reading-resume-link]').href = '#' + encodeURIComponent(chapter.id);
      prompt.querySelector('[data-reading-resume-title]').textContent = chapter.textContent.trim();
      prompt.hidden = false;
    }

    var lastScrollY = window.scrollY;
    var frame = null;
    var readingInset;
    var finished = false;

    function measureInset() {
      var padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      var margin = parseFloat(getComputedStyle(chapters[0]).scrollMarginTop) || 0;
      readingInset = padding + margin + 8;
    }

    function savePosition() {
      if (finished || !storage || window.scrollY === lastScrollY) return;
      lastScrollY = window.scrollY;

      if (content.getBoundingClientRect().bottom <= window.innerHeight) {
        finished = true;
        prompt.hidden = true;
        try {
          storage.removeItem(key);
        } catch (_error) {}
        return;
      }

      if (readingInset === undefined) measureInset();
      var readingLine = Math.min(window.innerHeight - 1, Math.max(window.innerHeight / 4, readingInset));
      var start = 0;
      var end = chapters.length;
      while (start < end) {
        var middle = Math.floor((start + end) / 2);
        if (chapters[middle].getBoundingClientRect().top <= readingLine) start = middle + 1;
        else end = middle;
      }
      if (!start || chapters[start - 1].id === saved) return;

      try {
        saved = chapters[start - 1].id;
        storage.setItem(key, saved);
      } catch (_error) {
        storage = null;
      }
    }

    function updateOnScroll() {
      if (finished || !storage || frame !== null) return;
      frame = window.requestAnimationFrame(function () {
        frame = null;
        savePosition();
      });
    }

    window.addEventListener('resize', function () { readingInset = undefined; });
    window.addEventListener('scroll', updateOnScroll, { passive: true });
    window.addEventListener('pagehide', function () {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      savePosition();
    });
  }

  function init() {
    document.querySelectorAll('[data-article-reader]').forEach(function (root) {
      enhanceCodeBlocks(root);
      initProgress(root);
      initResume(root);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
