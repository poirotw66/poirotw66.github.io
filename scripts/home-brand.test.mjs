import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getTrustMetrics, projectResults } from '../src/data/projectEvidence.ts';
import { HOME_CASE_STUDY_SLUGS, HOME_FEATURED_BLOG_SLUGS, HOME_READER_PICKS, homeCaseStudyDetails } from '../src/data/homeBrand.ts';
import { journey, journeySource } from '../src/data/engineeringJourney.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readRepo = (...parts) => fs.readFileSync(path.join(root, ...parts), 'utf8');

test('homepage case studies keep a matched bilingual problem, method, and outcome', () => {
  assert.deepEqual(HOME_CASE_STUDY_SLUGS, ['agentic-rag', 'ocr-automation', 'agentic-ai-platform']);
  for (const lang of ['zh', 'en']) for (const slug of HOME_CASE_STUDY_SLUGS) {
    const detail = homeCaseStudyDetails[lang][slug];
    for (const field of ['problem', 'solution', 'result']) assert.ok(detail[field].trim(), `${lang}.${slug}.${field}`);
  }
});

test('homepage moves from current work and case studies to the timeline, lab and latest writing', () => {
  const source = readRepo('src', 'components', 'pages', 'HomePageContent.astro');
  const positions = [
    source.indexOf('id="hero"'), source.indexOf('class="home-current-work"'),
    source.indexOf('id="showcase"'), source.indexOf('<HomeJourney'),
    source.indexOf('id="ai-lab"'), source.indexOf('<HomeLatestUpdates'), source.indexOf('<HomeReadingPicks'),
    source.indexOf('<HomePlayableNow'), source.indexOf('<FollowWriting'),
  ];
  assert.ok(positions.every((value) => value !== -1));
  assert.deepEqual([...positions].sort((a, b) => a - b), positions);
  assert.doesNotMatch(source, /<HomeRoadmap|id="writing"|home-thesis/);
  assert.match(source, /const latestWriting = allBlogPosts\.slice\(0, 3\)/);
});

test('each milestone links to bilingual evidence and keeps private source code private', () => {
  const dates = journey.filter(stage => stage.date).map(stage => stage.date);
  assert.deepEqual(dates, [...dates].sort());
  assert.equal(journey.at(-1).date, null);
  assert.equal(new Set(journey.map(stage => stage.id)).size, journey.length);
  assert.deepEqual(journey.map(stage => stage.project), ['ocr-automation', 'agentic-rag', 'teams-agent', 'teams-backoffice', 'agentic-ai-platform']);
  for (const stage of journey) for (const lang of ['zh', 'en']) {
    const dir = lang === 'en' ? 'en' : '';
    for (const field of ['heading', 'story', 'exercise']) assert.ok(stage[field][lang].trim());
    for (const [collection, slug] of [['projects', stage.project], ['blog', stage.article], ['blog', stage.decision], ['paperReading', stage.paper]]) {
      const md = readRepo('src', 'content', collection, dir, slug + '.md');
      if (slug === stage.decision) assert.match(md, /^decisionNumber:/m);
    }
    const source = new URL(journeySource(stage, lang));
    assert.equal(source.hostname, 'github.com');
    if (stage.project !== 'ocr-automation') assert.ok(source.pathname.startsWith('/poirotw66/poirotw66.github.io/blob/'));
  }
});

test('engineering curation keeps the platform trilogy and reader picks resolve in both languages', () => {
  assert.deepEqual(HOME_FEATURED_BLOG_SLUGS, [
    '38-financial-genai-platform-engineering',
    '39-enterprise-agentic-ai-governance',
    '93-agentic-ai-platform-contract',
  ]);
  for (const slug of [...HOME_FEATURED_BLOG_SLUGS, ...HOME_READER_PICKS.map((pick) => pick.slug)]) {
    assert.ok(fs.existsSync(path.join(root, 'src', 'content', 'blog', `${slug}.md`)));
    assert.ok(fs.existsSync(path.join(root, 'src', 'content', 'blog', 'en', `${slug}.md`)));
  }
});

test('hero opens projects and latest writing and the showcase preserves its three proof signals', () => {
  const source = readRepo('src', 'components', 'pages', 'HomePageContent.astro');
  assert.match(source, /getTrustMetrics\(lang\)/);
  for (const lang of ['zh', 'en']) {
    const metrics = getTrustMetrics(lang);
    assert.deepEqual(metrics.map(item => item.value), ['98.0%', '19', '5+']);
    for (const item of metrics) {
      assert.ok(homeCaseStudyDetails[lang][item.projectSlug].result.includes(item.value));
    }
    assert.ok(homeCaseStudyDetails[lang]['agentic-rag'].result.includes(projectResults.latency.value));
  }
  assert.match(source, /href="#showcase" class="btn btn-primary"/);
  assert.match(source, /href="#updates"/);
  assert.match(source, /href="#start-here"/);
  assert.match(source, /home-author-note/);
  assert.match(source, /id="showcase"[\s\S]*<HomeTrustBar/);
});

test('case studies preserve the interactive flagship plus compact layouts', () => {
  const page = readRepo('src', 'components', 'pages', 'HomePageContent.astro');
  const card = readRepo('src', 'components', 'HomeCaseStudy.astro');
  assert.match(page, /const \[featuredProject, \.\.\.secondaryProjects\] = projects/);
  assert.match(page, /<HomeRagExplorer lang=\{lang\}/);
  assert.match(page, /variant="compact"/);
  assert.doesNotMatch(card, /detail\.role|detail\.evidence/);
});

test('the reusable collaboration component offers three concrete formats', () => {
  const source = readRepo('src', 'components', 'HomeCollaborationCta.astro');
  assert.match(source, /Technical talks/);
  assert.match(source, /Architecture exchange/);
  assert.match(source, /Research collaboration/);
  assert.match(source, /技術演講/);
  assert.equal((source.match(/class="btn btn-primary"/g) || []).length, 1);
});
