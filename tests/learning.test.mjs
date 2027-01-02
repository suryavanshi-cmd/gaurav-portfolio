import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DAY32, TOPICS } from '../components/learning/charts.js';
import { answerLayout, flowLayout, flowNarrow, mindLayout, parseFlow, wrapText } from '../components/learning/layout.mjs';

const days = JSON.parse(readFileSync(new URL('../components/learning/days.json', import.meta.url), 'utf8'));
const charts = [...DAY32, ...TOPICS];

function noOverlap({ nodes }, name) {
  for (const a of nodes) {
    for (const b of nodes) {
      if (a.id >= b.id) continue;
      const apart = Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2;
      assert.ok(apart, `${name}: ${a.id} covers ${b.id}`);
    }
  }
}

test('boxes never cover each other', () => {
  for (const c of charts) for (const make of [flowLayout, flowNarrow]) noOverlap(make(c.flow), c.id);
  for (const d of days) {
    for (const item of d.items) for (const narrow of [true, false]) noOverlap(answerLayout(item, narrow), `day ${d.n}`);
    const mind = { centre: 'Day', branches: d.items.map((i) => ({ text: i.q, topic: i.topic, href: '#' })) };
    for (const narrow of [true, false]) noOverlap(mindLayout(mind, narrow), `day ${d.n} map`);
  }
});

test('every chart starts, ends and loops back to a real earlier step', () => {
  assert.equal(new Set(charts.map((c) => c.id)).size, charts.length);
  for (const c of charts) {
    const steps = parseFlow(c.flow);
    assert.equal(steps[0].kind, 'start', c.id);
    assert.equal(steps.at(-1).kind, 'end', c.id);
    steps.forEach((s, i) => {
      assert.equal(s.kind === 'check', Boolean(s.no), `${c.id}: line ${i}`);
      if (s.back !== undefined) assert.ok(s.back < i, `${c.id}: line ${i}`);
    });
  }
});

test('wrapping keeps every word', () => {
  for (const c of charts) for (const s of parseFlow(c.flow)) assert.equal(wrapText(s.text, 200).join(' '), s.text);
});

test('the public data holds no employer names', () => {
  assert.doesNotMatch(JSON.stringify(days) + JSON.stringify(charts), /vidal|bajaj|esenceweb/i);
});
