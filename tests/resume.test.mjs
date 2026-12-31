import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PERSON, SKILLS, TIMELINE } from '../components/site.js';
import { projects } from '../components/projects.js';
import { buildCorpus } from '../components/rag/corpus.js';

/* The résumé PDF is the source of truth. These are the facts the site has
   got wrong before, so each place that repeats them is held to it. */

test('jobs and degree match the résumé', () => {
  assert.deepEqual(
    TIMELINE.map(({ when, title }) => [when, title]),
    [
      ['2024 – Present', 'Software Development Engineer in Test (SDET)'],
      ['2024', 'Backend Automation Test Intern'],
      ['2024', 'Backend Developer Intern'],
      ['Aug 2020 – May 2024', 'B.E. Computer Science Engineering'],
    ],
  );
  assert.equal(PERSON.employer, 'Bajaj Finserv Health');
});

test('old facts are gone from every place that repeats them', () => {
  const facts = JSON.stringify([
    PERSON, SKILLS, TIMELINE,
    projects.filter((p) => p.kind === 'work'),
    buildCorpus().filter((d) => d.source === 'Résumé'),
    readFileSync(new URL('../components/HomeExperience.jsx', import.meta.url), 'utf8'),
    readFileSync(new URL('../app/about/page.jsx', import.meta.url), 'utf8'),
    readFileSync(new URL('../components/port/AntigravityPort.jsx', import.meta.url), 'utf8'),
  ]);
  for (const old of ['Mar 2025', 'Associate', 'Health Limited', 'B.E. Computer Engineering', 'partner integration regression', 'TestNG', 'Kafka', 'Selenium']) {
    assert.ok(!facts.includes(old), `"${old}" is not on the résumé`);
  }
});
