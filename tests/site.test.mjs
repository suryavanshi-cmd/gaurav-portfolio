import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { LAB } from '../components/lab/registry.js';
import { posts } from '../components/posts.js';
import { projects } from '../components/projects.js';
import { visitorIp } from '../lib/visitor-ip.mjs';

/* next/og fetches a glyph from a CDN, at build time, for any character its
   built-in font lacks. This is the set known to need no download. */
const SAFE = /^[\u0020-\u007e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2026]*$/;

test('social cards only use characters the built-in font has', () => {
  const text = [
    ...projects.flatMap((p) => [p.title, ...p.stack.slice(0, 3)]),
    ...LAB.flatMap((t) => [t.title, ...t.tags]),
    ...posts.map((p) => p.title),
    ...[...readFileSync(new URL('../app/opengraph-image.jsx', import.meta.url), 'utf8').matchAll(/(?:eyebrow|title|footer): '([^']*)'/g)].map((m) => m[1]),
  ];
  for (const line of text) assert.match(line, SAFE);
});

test('the rate limit ignores addresses the visitor can make up', () => {
  const spoofed = new Headers({ 'x-forwarded-for': '1.1.1.1', 'x-real-ip': '2.2.2.2', 'cf-connecting-ip': '3.3.3.3' });
  assert.equal(visitorIp(spoofed, false), '3.3.3.3');
  assert.equal(visitorIp(spoofed, true), '2.2.2.2');
  assert.equal(visitorIp(new Headers({ 'x-forwarded-for': '1.1.1.1' }), false), 'unknown');
});
