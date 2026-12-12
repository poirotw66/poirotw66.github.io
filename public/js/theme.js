/**
 * Site shell: theme switcher (dark / warm) and mobile nav toggle.
 */
(function () {
  var STORAGE_KEY = 'theme';
  var DEFAULT_THEME = 'warm';

  function getTheme() {
    try {
      var stored = localStorage.getItem(STORAGE_KEY);
      return stored === 'warm' || stored === 'dark' ? stored : DEFAULT_THEME;
    } catch (e) {
      return DEFAULT_THEME;
    }
  }

  function setTheme(theme) {
    if (theme !== 'dark' && theme !== 'warm') theme = DEFAULT_THEME;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {}
    document.documentElement.setAttribute('data-theme', theme);
    updateThemeButtons();
    document.dispatchEvent(
      new CustomEvent('site-theme-change', { detail: { theme: theme } })
    );
  }

  function updateThemeButtons() {
    var theme = document.documentElement.getAttribute('data-theme');
    document.querySelectorAll('[data-theme-btn]').forEach(function (btn) {
      var value = btn.getAttribute('data-theme-btn');
      if (value === theme) {
        btn.setAttribute('aria-pressed', 'true');
        btn.classList.add('theme-btn-active');
      } else {
        btn.setAttribute('aria-pressed', 'false');
        btn.classList.remove('theme-btn-active');
      }
    });
  }

  function initSwitcher() {
    setTheme(getTheme());
    document.querySelectorAll('[data-theme-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var theme = this.getAttribute('data-theme-btn');
        if (theme) setTheme(theme);
      });
    });
  }

  function initNav() {
    const nav = document.querySelector('.nav');
    const btn = nav?.querySelector('.nav-menu-toggle');
    const panel = document.getElementById('primary-nav-menu');
    if (!btn || !panel) return;

    const groups = [...panel.querySelectorAll('details')];
    const mobile = window.matchMedia('(max-width: 900px)');
    function closeGroups(except) {
      for (const group of groups) if (group !== except) group.open = false;
    }

    function setNavOpen(open) {
      nav.classList.toggle('nav-is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      if (!open) closeGroups();
    }

    btn.addEventListener('click', () => setNavOpen(!nav.classList.contains('nav-is-open')));
    panel.addEventListener('click', event => {
      if (event.target.closest('a')) setNavOpen(false);
      const summary = event.target.closest('summary');
      if (summary) closeGroups(summary.parentElement);
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      const group = groups.find(group => group.open);
      if (group) {
        group.open = false;
        group.querySelector('summary').focus();
      } else if (nav.classList.contains('nav-is-open')) {
        setNavOpen(false);
        btn.focus();
      }
    });

    document.addEventListener('focusin', event => {
      if (!panel.contains(event.target)) {
        if (event.target !== btn) setNavOpen(false);
      } else {
        closeGroups(event.target.closest('details'));
      }
    });
    document.addEventListener('pointerdown', event => {
      if (!panel.contains(event.target) && !btn.contains(event.target)) setNavOpen(false);
    });
    mobile.addEventListener('change', () => setNavOpen(false));
    window.addEventListener('pageshow', () => setNavOpen(false));
  }

  function boot() {
    initSwitcher();
    initNav();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
