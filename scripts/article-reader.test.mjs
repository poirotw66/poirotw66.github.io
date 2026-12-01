import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../public/js/article-reader.js', import.meta.url), 'utf8');
const codeText = 'const title = "Bloss0m";\n';
const english = { copyLabel: 'Copy code', copiedLabel: 'Copied', copyFailedLabel: 'Copy failed' };
const chinese = { copyLabel: '複製程式碼', copiedLabel: '已複製', copyFailedLabel: '複製失敗' };

function reader({ clipboard, execCommand = () => true, labels = english } = {}) {
  const elements = [];
  const textareas = new Set();
  const timers = [];
  let selectedText;
  function element(tag) {
    const attributes = new Map();
    const classes = new Set();
    const handlers = new Map();
    const node = {
      tag, dataset: {}, style: {}, textContent: '',
      classList: {
        add: (name) => classes.add(name),
        remove: (name) => classes.delete(name),
        contains: (name) => classes.has(name),
        toggle: (name, enabled) => enabled ? classes.add(name) : classes.delete(name),
      },
      setAttribute: (name, value) => attributes.set(name, value),
      getAttribute: (name) => attributes.get(name),
      addEventListener: (name, handler) => handlers.set(name, handler),
      click: () => handlers.get('click')(),
      append() {},
      select() { selectedText = node.value; },
      remove() { textareas.delete(node); },
    };
    elements.push(node);
    return node;
  }
  const pre = {
    dataset: {}, className: 'language-js', closest: () => null,
    querySelector: () => ({ dataset: {}, textContent: codeText }),
    parentNode: { insertBefore() {} },
  };
  const root = {
    dataset: labels,
    querySelectorAll: () => [pre],
    querySelector: () => null,
  };
  vm.runInNewContext(source, {
    navigator: { clipboard },
    document: {
      readyState: 'complete',
      querySelectorAll: () => [root],
      createElement: element,
      body: { appendChild: (node) => textareas.add(node) },
      execCommand: (command) => execCommand(command, selectedText),
    },
    window: { isSecureContext: true, setTimeout: (callback, delay) => timers.push({ callback, delay }) },
  });
  const button = elements.find((node) => node.tag === 'button');
  return {
    button, textareas,
    async click() {
      button.click();
      await new Promise((resolve) => setImmediate(resolve));
    },
    reset() {
      for (const timer of timers.splice(0)) {
        assert.equal(timer.delay, 1800);
        timer.callback();
      }
    },
  };
}

function assertFeedback(control, label, copied) {
  assert.equal(control.button.textContent, label);
  assert.equal(control.button.getAttribute('aria-label'), label);
  assert.equal(control.button.classList.contains('is-copied'), copied);
}

test('successful Clipboard API copy reports success and resets its visible and accessible labels', async () => {
  const writes = [];
  const control = reader({ clipboard: { writeText: async (text) => writes.push(text) } });
  await control.click();
  assert.deepEqual(writes, [codeText]);
  assertFeedback(control, english.copiedLabel, true);
  control.reset();
  assertFeedback(control, english.copyLabel, false);
});

test('Clipboard API denial reports localized failure without attempting the legacy path', async () => {
  let fallbackCalls = 0;
  const control = reader({
    labels: chinese,
    clipboard: { writeText: async () => { throw new Error('Clipboard permission denied'); } },
    execCommand: () => { fallbackCalls += 1; return true; },
  });
  await control.click();
  assertFeedback(control, chinese.copyFailedLabel, false);
  assert.equal(fallbackCalls, 0);
  control.reset();
  assertFeedback(control, chinese.copyLabel, false);
});

for (const result of [false, 'throw']) {
  test(`legacy copy ${result === false ? 'returning false' : 'throwing'} reports failure and removes its textarea`, async () => {
    const control = reader({ execCommand: () => {
      if (result === 'throw') throw new Error('Legacy copy unavailable');
      return result;
    } });
    await control.click();
    assertFeedback(control, english.copyFailedLabel, false);
    assert.equal(control.textareas.size, 0);
    control.reset();
    assertFeedback(control, english.copyLabel, false);
  });
}

test('successful legacy copy sends the exact code and removes its textarea', async () => {
  const commands = [];
  const control = reader({ execCommand: (command, text) => { commands.push({ command, text }); return true; } });
  await control.click();
  assert.deepEqual(commands, [{ command: 'copy', text: codeText }]);
  assertFeedback(control, english.copiedLabel, true);
  assert.equal(control.textareas.size, 0);
});

test('copy can succeed when retried after a rejected Clipboard API write', async () => {
  let calls = 0;
  const control = reader({ clipboard: { writeText: async () => {
    calls += 1;
    if (calls === 1) throw new Error('Clipboard permission denied');
  } } });
  await control.click();
  assertFeedback(control, english.copyFailedLabel, false);
  control.reset();
  await control.click();
  assertFeedback(control, english.copiedLabel, true);
  assert.equal(calls, 2);
});

const chapterIds = ['intro', '1-方法', '2-evidence'];
const resumeKey = 'bloss0m:reading-resume:v1:/blog/route';

function resumeReader({
  saved = null,
  type = 'navigate',
  hash = '',
  pathname = '/blog/route/',
  storageBlocked = false,
  writesBlocked = false,
  viewportHeight = 800,
} = {}) {
  const events = new Map();
  const writes = [];
  const removals = [];
  const link = {};
  const title = {};
  const prompt = {
    hidden: true,
    querySelector: (selector) => selector === '[data-reading-resume-link]' ? link : title,
  };
  const window = {
    location: { pathname, hash },
    performance: { getEntriesByType: () => [{ type }] },
    scrollY: 0,
    innerHeight: viewportHeight,
    get localStorage() {
      if (storageBlocked) throw new Error('Storage blocked');
      return {
        getItem: () => saved,
        setItem: (key, value) => {
          if (writesBlocked) throw new Error('Storage quota exceeded');
          writes.push({ key, value });
        },
        removeItem: (key) => removals.push(key),
      };
    },
    addEventListener: (event, callback) => events.set(event, callback),
    removeEventListener: (event) => events.delete(event),
    requestAnimationFrame: (callback) => { events.set('frame', callback); return 1; },
    cancelAnimationFrame: () => events.delete('frame'),
  };
  const headings = chapterIds.map((id, index) => ({
    id, textContent: ' ' + id + ' ',
    getBoundingClientRect: () => ({ top: 600 + index * 800 - window.scrollY }),
  }));
  const formerAnchor = { id: 'former-methods', parentElement: headings[1] };
  const content = {
    querySelectorAll: () => headings,
    getBoundingClientRect: () => ({ bottom: 3000 - window.scrollY }),
  };
  const root = {
    dataset: english,
    querySelectorAll: () => [],
    querySelector: (selector) => ({
      '[data-reading-resume]': prompt,
      '.article-content': content,
    })[selector],
  };
  vm.runInNewContext(source, {
    document: {
      readyState: 'complete',
      querySelectorAll: () => [root],
      getElementById: (id) => [...headings, formerAnchor].find((element) => element.id === id),
    },
    window,
    getComputedStyle: () => ({ scrollPaddingTop: '108px', scrollMarginTop: '108px' }),
  });
  return {
    prompt, link, title, writes, removals,
    scrollTo(top) {
      window.scrollY = top;
      events.get('scroll')?.();
    },
    nextFrame() {
      const callback = events.get('frame');
      events.delete('frame');
      callback?.();
    },
    leave: () => events.get('pagehide')?.(),
  };
}

test('a normal revisit offers the saved chapter as a native link', () => {
  const reader = resumeReader({ saved: chapterIds[1] });
  assert.equal(reader.prompt.hidden, false);
  assert.equal(reader.link.href, '#' + encodeURIComponent(chapterIds[1]));
  assert.equal(reader.title.textContent, chapterIds[1]);
  assert.deepEqual(reader.writes, []);
});

test('resume is hidden for deep links, restored pages and stale anchors', () => {
  for (const options of [
    { hash: '#explicit-link' }, { type: 'back_forward' }, { type: 'reload' },
    { saved: 'old-heading' }, { storageBlocked: true },
  ]) {
    const reader = resumeReader({ saved: chapterIds[1], ...options });
    assert.equal(reader.prompt.hidden, true);
    assert.equal(reader.link.href, undefined);
  }
});

test('a bookmark from before a chapter was renamed resumes at its current heading', () => {
  const reader = resumeReader({ saved: 'former-methods' });
  assert.equal(reader.prompt.hidden, false);
  assert.equal(reader.link.href, '#' + encodeURIComponent(chapterIds[1]));
  assert.equal(reader.title.textContent, chapterIds[1]);
});

test('scrolling saves changes to the current chapter and flushes the last pending scroll on navigation', () => {
  const reader = resumeReader({ pathname: '/en/paper-reading/route/' });
  reader.scrollTo(100);
  reader.nextFrame();
  assert.deepEqual(reader.writes, []);
  reader.scrollTo(1220);
  reader.nextFrame();
  reader.scrollTo(1320);
  reader.nextFrame();
  reader.scrollTo(600);
  reader.nextFrame();
  reader.scrollTo(2090);
  reader.leave();
  const key = 'bloss0m:reading-resume:v1:/en/paper-reading/route';
  assert.deepEqual(reader.writes, [
    { key, value: chapterIds[1] }, { key, value: chapterIds[0] }, { key, value: chapterIds[2] },
  ]);
  assert.equal(reader.prompt.hidden, true);
});

test('the reader continues to function when storage writes fail', () => {
  const reader = resumeReader({ writesBlocked: true });
  reader.scrollTo(1320);
  reader.nextFrame();
  reader.leave();
  assert.deepEqual(reader.writes, []);
  assert.equal(reader.prompt.hidden, true);
});

test('seeing the body end clears the bookmark even before the last heading reaches the reading line', () => {
  const reader = resumeReader({ saved: chapterIds[1], viewportHeight: 1200 });
  assert.equal(reader.prompt.hidden, false);
  reader.scrollTo(1800);
  reader.nextFrame();
  assert.deepEqual(reader.removals, [resumeKey]);
  assert.equal(reader.prompt.hidden, true);
  reader.scrollTo(1500);
  reader.nextFrame();
  assert.deepEqual(reader.writes, []);
});
