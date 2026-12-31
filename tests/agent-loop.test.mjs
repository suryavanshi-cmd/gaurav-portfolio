import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AGENT_ROLES,
  DEFAULT_TOPIC,
  MAX_MESSAGES,
  acceptedNotes,
  buildModelPrompt,
  checkGrounding,
  clampMessageLimit,
  createSession,
  exportTranscriptMarkdown,
  getCycleForStep,
  getRoleForStep,
  ollamaModel,
  openAiModel,
  runStep,
} from '../components/port/agentEngine.js';
import { buildCorpus } from '../components/rag/corpus.js';

const corpus = buildCorpus();
const session = createSession(corpus);

async function run({ topic = DEFAULT_TOPIC, total = MAX_MESSAGES, model, on = session } = {}) {
  const history = [];
  while (history.length < total) {
    const message = await runStep({ session: on, topic, history, model });
    if (!message) break;
    history.push(message);
  }
  return history;
}

const saying = (text) => ({ name: 'stub', complete: async () => text });

async function withFetch(stub, body) {
  const original = globalThis.fetch;
  globalThis.fetch = stub;
  try {
    await body();
  } finally {
    globalThis.fetch = original;
  }
}

test('clampMessageLimit enforces 1..100 bounds and fallbacks', () => {
  assert.equal(clampMessageLimit(0), 1);
  assert.equal(clampMessageLimit(-5), 1);
  assert.equal(clampMessageLimit(42), 42);
  assert.equal(clampMessageLimit(250), MAX_MESSAGES);
  assert.equal(clampMessageLimit('abc'), MAX_MESSAGES);
  assert.equal(clampMessageLimit('', 25), 25);
  assert.equal(clampMessageLimit(null, 10), 10);
});

test('steps cycle through the four roles', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(getRoleForStep), [...AGENT_ROLES, AGENT_ROLES[0]]);
  assert.deepEqual([1, 4, 5, 100].map(getCycleForStep), [1, 1, 2, 25]);
});

test('a full run reaches 100 messages without reusing a source', async () => {
  const history = await run();
  assert.equal(history.length, MAX_MESSAGES);
  const titles = acceptedNotes(history).map((n) => n.title);
  assert.equal(titles.length, 25);
  assert.equal(new Set(titles).size, titles.length);
});

test('every accepted note without a model is a quote from its cited source', async () => {
  const notes = acceptedNotes(await run());
  for (const { note, title, href } of notes) {
    assert.ok(
      corpus.some((doc) => doc.title === title && doc.href === href && doc.text.includes(note)),
      `not found in "${title}": ${note}`
    );
  }
});

test('the critic rejects a seed the site cannot answer', async () => {
  for (const topic of ['best pasta recipe in Rome', 'zzz qqq']) {
    const history = await run({ topic, total: 4 });
    assert.equal(history[3].data.accepted, false, topic);
    assert.match(history[3].output, /^Rejected/);
    assert.deepEqual(acceptedNotes(history), []);
  }
});

test('the run ends once every source has been used', async () => {
  const small = createSession([
    { title: 'Playwright suite', text: 'The Playwright suite checks the browser journey end to end.', href: '/a' },
    { title: 'Oracle checks', text: 'Oracle checks compare stored records with the API response.', href: '/b' },
  ]);
  const history = await run({ on: small, topic: 'Playwright suite' });
  assert.equal(history.length, 8);
  assert.deepEqual(history.filter((m) => m.role === 'BUILDER').map((m) => m.data.cited.href), ['/a', '/b']);
});

test('checkGrounding allows rephrasing but not new numbers or new claims', () => {
  const passages = ['He automates 190+ partner regression cases across 2,000+ APIs.'];
  assert.equal(checkGrounding('He automates 190+ partner regression cases', passages).verbatim, true);
  assert.equal(checkGrounding('Across 2000 APIs, 190 partner regression cases are automated.', passages).ok, true);
  assert.deepEqual(checkGrounding('He automates 500 partner regression cases.', passages).strayNumbers, ['500']);
  assert.equal(checkGrounding('He leads a robotics team in Berlin.', passages).ok, false);
});

test('a model writes the note but the critic still rejects invented facts', async () => {
  const invented = await run({ total: 4, model: saying('Gaurav improved efficiency by 73% using LangGraph.') });
  assert.equal(invented[2].mode, 'stub');
  assert.equal(invented[3].data.accepted, false);
  assert.match(invented[3].output, /do not contain 73/);

  const faithful = await run({
    total: 4,
    model: saying('Gaurav builds multi-agent systems including AI-Cortex, using LangGraph and Langfuse [1].'),
  });
  assert.equal(faithful[3].data.accepted, true);
  assert.doesNotMatch(faithful[2].output, /\[1\]/);
});

test('a failing model falls back to a quote and says so', async () => {
  for (const complete of [async () => { throw new Error('HTTP 502'); }, async () => '   ']) {
    const history = await run({ total: 4, model: { name: 'stub', complete } });
    assert.match(history[2].modelError, /HTTP 502|empty response/);
    assert.equal(history[2].mode, 'in-browser');
    assert.equal(history[3].data.accepted, true);
  }
});

test('aborting a model call stops the step instead of falling back', async () => {
  const history = await run({ total: 2 });
  const controller = new AbortController();
  const hanging = (url, { signal }) => new Promise((_, reject) => {
    const fail = () => reject(new DOMException('Aborted', 'AbortError'));
    if (signal.aborted) fail();
    signal.addEventListener('abort', fail);
  });
  await withFetch(hanging, async () => {
    const model = ollamaModel({ baseUrl: 'http://localhost:11434', model: 'm' });
    const step = runStep({ session, topic: DEFAULT_TOPIC, history, model, signal: controller.signal });
    controller.abort();
    await assert.rejects(step, { name: 'AbortError' });

    const slow = ollamaModel({ baseUrl: 'http://localhost:11434', model: 'm', timeoutMs: 20 });
    await assert.rejects(slow.complete('hi'), /no reply within/);
  });
});

test('model clients send the request their API expects', async () => {
  const calls = [];
  const reply = { response: 'from ollama', choices: [{ message: { content: 'from api' } }] };
  const stub = async (url, init) => {
    calls.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    return { ok: true, json: async () => reply };
  };
  await withFetch(stub, async () => {
    assert.equal(await ollamaModel({ baseUrl: 'http://localhost:11434/', model: 'q' }).complete('hi'), 'from ollama');
    assert.equal(await openAiModel({ url: 'http://x/v1', model: 'g', apiKey: ' k ' }).complete('hi'), 'from api');
    await openAiModel({ url: 'http://x/v1', model: 'g' }).complete('hi');
  });
  assert.equal(calls[0].url, 'http://localhost:11434/api/generate');
  assert.equal(calls[0].body.stream, false);
  assert.equal(calls[1].headers.Authorization, 'Bearer k');
  assert.equal(calls[1].body.messages[0].content, 'hi');
  assert.equal('Authorization' in calls[2].headers, false);

  await withFetch(async () => ({ ok: false, status: 502 }), async () => {
    await assert.rejects(ollamaModel({ baseUrl: 'http://x', model: 'q' }).complete('hi'), /HTTP 502/);
  });
});

test('the model prompt carries the passages, and the export carries the notes', async () => {
  const history = await run({ total: 8 });
  const { hits } = history[1].data;
  const prompt = buildModelPrompt(DEFAULT_TOPIC, hits);
  assert.ok(hits.every((hit) => prompt.includes(hit.text)));

  const md = exportTranscriptMarkdown(history, DEFAULT_TOPIC);
  assert.match(md, /\*\*Accepted notes\*\*: 2/);
  assert.match(md, /### 8\. CRITIC \(cycle 2/);
  for (const { note } of acceptedNotes(history)) assert.ok(md.includes(note));
});
