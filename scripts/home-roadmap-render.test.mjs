import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const puppeteer = require('puppeteer-core');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');

const VIEWPORTS = [
  { name: 'narrow', width: 320, height: 720 },
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 844 },
];
const LOCALES = [
  { path: '/', expectedTitle: '最新文章' },
  { path: '/en/', expectedTitle: 'Latest writing' },
];
const THEMES = ['warm', 'dark'];

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
  '/snap/bin/chromium',
];

function contentTypeFor(filePath) {
  if (filePath.endsWith('.html')) return 'text/html; charset=utf-8';
  if (filePath.endsWith('.css')) return 'text/css; charset=utf-8';
  if (filePath.endsWith('.js')) return 'text/javascript; charset=utf-8';
  if (filePath.endsWith('.svg')) return 'image/svg+xml';
  if (filePath.endsWith('.webp')) return 'image/webp';
  if (filePath.endsWith('.png')) return 'image/png';
  if (filePath.endsWith('.jpg') || filePath.endsWith('.jpeg')) return 'image/jpeg';
  if (filePath.endsWith('.woff2')) return 'font/woff2';
  return 'application/octet-stream';
}

export function isPathInside(parentDir, candidatePath) {
  const relative = path.relative(parentDir, candidatePath);
  return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
}

export function resolveDistFile(urlPath, rootDir = distDir) {
  let cleaned;
  try {
    cleaned = decodeURIComponent((urlPath ?? '/').split('?')[0].split('#')[0]);
  } catch {
    return null;
  }

  const relative = cleaned === '/' ? 'index.html' : cleaned.replace(/^\//, '').replace(/\/$/, '/index.html');
  const candidate = path.normalize(path.join(rootDir, relative));
  if (!isPathInside(rootDir, candidate)) {
    return null;
  }
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }
  const htmlSibling = `${candidate}.html`;
  if (fs.existsSync(htmlSibling) && fs.statSync(htmlSibling).isFile()) {
    return htmlSibling;
  }
  return null;
}

export function resolveChromeExecutable(
  env = process.env,
  existsSync = fs.existsSync,
  candidates = CHROME_CANDIDATES,
) {
  const fromEnv = env.CHROME_PATH ?? env.LHCI_CHROME_PATH;
  if (fromEnv) {
    if (!existsSync(fromEnv)) {
      throw new Error(`Chrome executable not found at ${fromEnv}`);
    }
    return fromEnv;
  }

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error('Set CHROME_PATH or LHCI_CHROME_PATH to a Chrome executable for Roadmap render checks');
}

function startStaticServer() {
  const server = http.createServer((req, res) => {
    const filePath = resolveDistFile(req.url ?? '/');
    if (!filePath) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentTypeFor(filePath) });
    fs.createReadStream(filePath).pipe(res);
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        reject(new Error('Failed to bind static preview server'));
        return;
      }
      resolve({ server, baseUrl: `http://127.0.0.1:${address.port}` });
    });
  });
}

function isVisibleBox(box, viewport) {
  return (
    box.width > 0 &&
    box.height > 0 &&
    box.bottom > 0 &&
    box.right > 0 &&
    box.top < viewport.height &&
    box.left < viewport.width
  );
}

test('resolveDistFile rejects path escapes and malformed encoding', () => {
  assert.equal(resolveDistFile('/../dist-private/secret.txt'), null);
  assert.equal(resolveDistFile('/%2e%2e/dist-private/secret.txt'), null);
  assert.equal(resolveDistFile('/%'), null);
  assert.equal(isPathInside(distDir, path.join(distDir, 'index.html')), true);
  assert.equal(isPathInside(distDir, path.join(root, 'dist-private', 'secret.txt')), false);
});

test('resolveChromeExecutable prefers env, then portable OS candidates', () => {
  const fakeEnvPath = path.join(root, 'fake-chrome');
  assert.equal(
    resolveChromeExecutable({ CHROME_PATH: fakeEnvPath }, (candidate) => candidate === fakeEnvPath),
    fakeEnvPath,
  );
  assert.equal(
    resolveChromeExecutable({}, (candidate) => candidate === '/usr/bin/google-chrome-stable'),
    '/usr/bin/google-chrome-stable',
  );
  assert.equal(
    resolveChromeExecutable({}, (candidate) => candidate.endsWith('chrome.exe')),
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  );
  assert.throws(() => resolveChromeExecutable({}, () => false), /CHROME_PATH|LHCI_CHROME_PATH/);
});

test('homepage updates render without overflow across viewport, locale, and theme matrix', async (t) => {
  assert.equal(fs.existsSync(distDir), true, 'dist/ is required; run npm run build first');

  const { server, baseUrl } = await startStaticServer();
  let browser;
  t.after(async () => {
    const errors = [];
    if (browser) {
      try {
        await browser.close();
      } catch (error) {
        errors.push(error);
      }
    }
    try {
      await new Promise((resolve, reject) => {
        server.close((closeError) => (closeError ? reject(closeError) : resolve()));
      });
    } catch (error) {
      errors.push(error);
    }
    if (errors.length === 1) {
      throw errors[0];
    }
    if (errors.length > 1) {
      throw new AggregateError(errors, 'Failed to clean up Roadmap render resources');
    }
  });

  browser = await puppeteer.launch({
    headless: true,
    executablePath: resolveChromeExecutable(),
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);

  for (const locale of LOCALES) {
    for (const viewport of VIEWPORTS) {
      for (const theme of THEMES) {
        await page.setViewport({ width: viewport.width, height: viewport.height, deviceScaleFactor: 1 });
        await page.goto(`${baseUrl}${locale.path}`, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('#updates');
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate((nextTheme) => {
          document.documentElement.setAttribute('data-theme', nextTheme);
          document.documentElement.style.scrollBehavior = 'auto';
          const roadmap = document.querySelector('#updates');
          if (!roadmap) {
            throw new Error('#updates missing after waitForSelector');
          }
          roadmap.scrollIntoView({ block: 'start' });
        }, theme);
        await page.waitForFunction(() => {
          const roadmap = document.querySelector('#updates');
          if (!roadmap) {
            return false;
          }
          if (Number(window.getComputedStyle(roadmap).opacity) <= 0) {
            return false;
          }
          const box = roadmap.getBoundingClientRect();
          return (
            box.width > 0 &&
            box.height > 0 &&
            box.bottom > 0 &&
            box.right > 0 &&
            box.top < window.innerHeight &&
            box.left < window.innerWidth
          );
        });

        const result = await page.evaluate(
          ({ expectedTitle, viewportHeight, viewportWidth }) => {
            const roadmap = document.querySelector('#updates');
            if (!roadmap) {
              return { ok: false, reason: 'missing #updates' };
            }

            const heading = roadmap.querySelector('h2');
            const cards = [...roadmap.querySelectorAll('.home-latest-posts article')];
            const lead = cards[0];
            const title = lead?.querySelector('h3');
            const media = lead?.querySelector('.home-featured-post-media');
            const docEl = document.documentElement;
            const roadmapStyle = window.getComputedStyle(roadmap);
            const roadmapBox = roadmap.getBoundingClientRect();

            const clippedCards = cards.filter((card) => {
              const box = card.getBoundingClientRect();
              return box.right > roadmapBox.right + 1 || box.left < roadmapBox.left - 1;
            }).length;

            return {
              ok: true,
              heading: heading?.textContent?.trim() ?? '',
              expectedTitle,
              cardCount: cards.length,
              titleBox: title?.getBoundingClientRect().toJSON(),
              titleFirst: Boolean(title && lead.firstElementChild?.firstElementChild === title),
              mediaTop: media?.getBoundingClientRect().top,
              secondaryMediaLeft: cards.slice(1).every((card) => {
                const thumbnail = card.querySelector('.home-featured-post-media').getBoundingClientRect();
                return thumbnail.right < card.querySelector('h3').getBoundingClientRect().left;
              }),
              titleHref: title?.querySelector('a')?.getAttribute('href'),
              mediaHref: media?.getAttribute('href'),
              ctaHref: lead?.querySelector('.section-cta')?.getAttribute('href'),
              archiveHref: roadmap.querySelector('.home-all-writing-link')?.getAttribute('href'),
              feedHref: roadmap.querySelector('a[type="application/rss+xml"]')?.getAttribute('href'),
              scrollWidth: docEl.scrollWidth,
              clientWidth: docEl.clientWidth,
              theme: docEl.getAttribute('data-theme'),
              roadmapDisplay: roadmapStyle.display,
              roadmapVisibility: roadmapStyle.visibility,
              roadmapOpacity: roadmapStyle.opacity,
              roadmapBox: {
                top: roadmapBox.top,
                left: roadmapBox.left,
                right: roadmapBox.right,
                bottom: roadmapBox.bottom,
                width: roadmapBox.width,
                height: roadmapBox.height,
              },
              viewport: { width: viewportWidth, height: viewportHeight },
              clippedCards,
            };
          },
          {
            expectedTitle: locale.expectedTitle,
            viewportHeight: viewport.height,
            viewportWidth: viewport.width,
          },
        );

        const label = `${locale.path} ${viewport.name} ${theme}`;
        const routes = await page.evaluate(() => ({
          sections: [...document.querySelectorAll('main .home-scroll-anchor')].map(section => section.id),
          current: [...document.querySelectorAll('.home-current-work')].map(a => a.pathname),
          timeline: [...document.querySelectorAll('.home-journey a')].map(a => a.getAttribute('href')),
          papers: [...document.querySelectorAll('.home-recent-papers a')].map(a => a.pathname),
          labs: [...document.querySelectorAll('.home-lab-links a')].map(a => a.getAttribute('href')),
        }));
        assert.deepEqual(routes.sections, ['hero', 'showcase', 'journey', 'ai-lab', 'updates', 'start-here', 'playable', 'cta'], label);
        assert.deepEqual(routes.current, ['teams-agent','teams-backoffice'].map(slug => locale.path + 'projects/' + slug + '/'), label);
        assert.deepEqual(routes.timeline, ['documents','retrieval','dialogue','publishing','platform'].map(id => locale.path + 'journey/#' + id), label);
        assert.deepEqual(routes.labs, ['#hybrid','#workflow',''].map(id => locale.path + 'lab/ai/' + id), label);
        assert.equal(routes.papers.length, 2, label);
        assert.ok(routes.papers.every(path => path.startsWith(locale.path + 'paper-reading/')), label);
        const accessibility = await page.evaluate(() => {
          const luminance = (color) => {
            const channels = color.match(/[\d.]+/g).slice(0, 3).map(Number).map((value) => {
              const channel = value / 255;
              return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
            });
            return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
          };
          const lead = document.querySelector('#updates .home-featured-post--lead');
          const title = lead.querySelector('h3 a');
          const foreground = luminance(getComputedStyle(title).color);
          const background = luminance(getComputedStyle(lead).backgroundColor);
          const links = [...document.querySelectorAll('.home-playable-open')];
          return {
            contrast: (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05),
            linkCount: links.length,
            namesIncludeLabels: links.every((link) => link.getAttribute('aria-label')?.includes(link.textContent.trim())),
          };
        });
        assert.ok(accessibility.contrast >= 4.5, `${label}: lead title contrast ${accessibility.contrast} < 4.5`);
        assert.ok(accessibility.linkCount > 0, `${label}: playable links must exist`);
        assert.equal(accessibility.namesIncludeLabels, true, `${label}: accessible link names must include visible labels`);
        assert.equal(result.ok, true, `${label}: ${result.reason}`);
        assert.equal(result.heading, locale.expectedTitle, `${label}: heading`);
        assert.equal(result.cardCount, 3, `${label}: latest article count`);
        assert.ok(result.titleFirst, `${label}: the lead headline must be the first content in its card`);
        assert.ok(result.titleBox.bottom < result.mediaTop, `${label}: lead headline must render above its cover`);
        if (viewport.name === 'desktop') {
          assert.ok(isVisibleBox(result.titleBox, result.viewport), `${label}: lead headline must be visible at page load`);
          assert.ok(result.titleBox.bottom <= viewport.height, `${label}: the entire lead headline must fit in the first viewport`);
        }
        assert.ok(result.secondaryMediaLeft, `${label}: secondary cards must retain their left thumbnails`);
        assert.ok(result.titleHref?.startsWith(`${locale.path}blog/`), `${label}: the lead headline must link to the localized article`);
        assert.equal(result.mediaHref, result.titleHref, `${label}: cover target`);
        assert.equal(result.ctaHref, result.titleHref, `${label}: read article target`);
        assert.equal(result.archiveHref, `${locale.path}blog/`, `${label}: archive target`);
        assert.equal(result.feedHref, `${locale.path}feed.xml`, `${label}: RSS target`);
        assert.equal(result.theme, theme, `${label}: theme`);
        assert.notEqual(result.roadmapDisplay, 'none', `${label}: roadmap display`);
        assert.notEqual(result.roadmapVisibility, 'hidden', `${label}: roadmap visibility`);
        assert.ok(Number(result.roadmapOpacity) > 0, `${label}: roadmap opacity`);
        assert.ok(
          isVisibleBox(result.roadmapBox, result.viewport),
          `${label}: roadmap must intersect the viewport`,
        );
        assert.equal(result.clippedCards, 0, `${label}: roadmap cards must not clip outside the section`);
        assert.ok(
          result.scrollWidth <= result.clientWidth + 1,
          `${label}: horizontal overflow ${result.scrollWidth} > ${result.clientWidth}`,
        );

        await page.focus('#updates .home-featured-post--lead h3 a');
        const activeIsTitle = await page.evaluate(() => {
          const link = document.querySelector('#updates .home-featured-post--lead h3 a');
          return document.activeElement === link;
        });
        assert.equal(activeIsTitle, true, `${label}: title link must accept keyboard focus`);
        await page.goto(baseUrl + routes.timeline[2], { waitUntil: 'domcontentloaded' });
        await page.evaluate(nextTheme => {
          document.documentElement.dataset.theme = nextTheme;
          document.querySelectorAll('.history summary').forEach(summary => summary.click());
        }, theme);
        const journey = await page.evaluate(() => ({
          anchor: document.querySelector('li:target')?.id,
          links: [...document.querySelectorAll('.history li')].map(row => [...row.querySelectorAll('a')].map(a => ({
            path: a.getAttribute('href'), title: a.textContent.trim(), visible: a.getBoundingClientRect().height > 0,
          }))),
          overflow: document.documentElement.scrollWidth - innerWidth,
        }));
        assert.equal(journey.anchor, 'dialogue', label);
        assert.equal(journey.links.length, routes.timeline.length, label);
        for (const links of journey.links) {
          assert.equal(links.length, 6, label);
          assert.ok(links.every(link => link.title && link.visible), label);
          assert.equal(links.filter(link => link.path.startsWith(locale.path)).length, 5, label);
        }
        assert.ok(journey.overflow <= 1, label);
      }
    }
  }
});
