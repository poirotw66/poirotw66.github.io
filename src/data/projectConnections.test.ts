import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import { ENGINEERING_CASE_STUDY_SLUGS } from './engineeringCaseStudies.ts';
import { connectionsFor, projectConnections, type PageKind } from './projectConnections.ts';

function entries(kind: PageKind) {
  const root = new URL(`../content/${kind}/`, import.meta.url);
  return new Set(['', 'en/'].flatMap(prefix => readdirSync(new URL(prefix, root))
    .filter(file => /\.mdx?$/.test(file))
    .map(file => prefix + file.replace(/\.mdx?$/, '').toLowerCase())));
}

test('each curated relationship has two localized destinations and a reverse route', () => {
  const pages = { blog: entries('blog'), paperReading: entries('paperReading'), projects: entries('projects') };
  for (const { project, kind, slug, question, section } of projectConnections) {
    if (section) assert.ok(ENGINEERING_CASE_STUDY_SLUGS.some(value => project === value), project);
    for (const lang of ['zh', 'en'] as const) {
      const prefix = lang === 'en' ? '/en' : '';
      const hash = section ? '#' + section : '';
      const articlePath = kind === 'blog' ? 'blog' : 'paper-reading';
      const article = connectionsFor('projects', project, lang)
        .filter(link => link.href === `${prefix}/${articlePath}/${slug}/`);
      const projectPage = connectionsFor(kind, slug, lang)
        .filter(link => link.href === `${prefix}/projects/${project}/${hash}`);
      assert.equal(article.length, 1, slug);
      assert.equal(projectPage.length, 1, project);
      for (const link of [...article, ...projectPage]) {
        assert.ok(pages[link.collection].has(link.id), link.href);
        assert.ok(link.question.trim());
        assert.equal(link.question, question[lang]);
      }
    }
  }
});

test('flagship cases connect to both engineering notes and research', () => {
  for (const project of ENGINEERING_CASE_STUDY_SLUGS) {
    const kinds = connectionsFor('projects', project, 'en').map(link => link.collection);
    assert.deepEqual(new Set(kinds), new Set(['blog', 'paperReading']), project);
  }
});

test('only exact inline destinations are suppressed, including localized links', () => {
  const body = '[Decision](/en/blog/160-teams-knowledge-publishing/)';
  const reading = connectionsFor('projects', 'teams-backoffice', 'en', body);
  assert.ok(reading.some(link => link.collection === 'paperReading'));
  assert.ok(reading.every(link => !link.href.includes('/160-')));
  const projects = connectionsFor('blog', '160-teams-knowledge-publishing', 'zh', '[後台](/projects/teams-backoffice/)');
  assert.deepEqual(projects.map(link => link.href), ['/projects/teams-agent/']);
  assert.deepEqual(connectionsFor('paperReading', 'no-match', 'en'), []);
});
