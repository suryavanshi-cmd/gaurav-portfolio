import { buildIndex, expand, search, tokenize } from '../rag/retriever.js';
import { THRESHOLDS, coverage } from '../rag/answer.js';

/*
  The agent loop behind /port.

  Four roles take turns over the site's own corpus, and each does the work it
  reports: the orchestrator picks a question, the retriever runs BM25, the
  builder writes a note from what came back, and the critic checks that note
  against the passages and may reject it. Nothing here is a made-up metric —
  every score, count and duration in a message was computed for that message.

  Only the builder can be handed to a language model. The critic stays in code
  so that a model never marks its own work.

  A run's state is its message history and nothing else, which is what lets it
  pause, resume and export without a second copy to keep in step.
*/

export const MAX_MESSAGES = 100;

export const AGENT_ROLES = ['ORCHESTRATOR', 'RETRIEVER', 'BUILDER', 'CRITIC'];

export const DEFAULT_TOPIC = 'How does Gaurav test LLM and multi-agent systems?';

/* Share of a model's words that must appear in the passages it was given.
   Rephrasing needs some room; a note that is mostly new words is not a
   rephrasing. */
export const MIN_SUPPORT = 0.6;

const HITS = 5;

export function clampMessageLimit(raw, fallback = MAX_MESSAGES) {
  const parsed = Number.parseInt(String(raw ?? ''), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.min(MAX_MESSAGES, parsed));
}

export function getRoleForStep(step) {
  return AGENT_ROLES[Math.max(0, step - 1) % AGENT_ROLES.length];
}

export function getCycleForStep(step) {
  return Math.floor(Math.max(0, step - 1) / AGENT_ROLES.length) + 1;
}

export function createSession(documents) {
  return { index: buildIndex(documents) };
}

/* ---- Roles ---- */

function plan({ session, topic, history }) {
  if (!history.length) {
    return {
      output: `Starting with the seed question: "${topic}"`,
      data: { query: topic, target: null },
    };
  }

  const used = new Set(history.flatMap((m) => [m.data.target, m.data.cited?.title]).filter(Boolean));

  /* Follow the strongest lead an earlier search turned up but nobody used. */
  let lead = null;
  for (const message of history) {
    if (message.role !== 'RETRIEVER') continue;
    for (const hit of message.data.hits) {
      if (!used.has(hit.title) && (!lead || hit.score > lead.score)) lead = hit;
    }
  }
  if (lead) {
    return {
      output: `Next: "${lead.title}". It came up in an earlier search (BM25 ${lead.score.toFixed(1)}) and has not been used yet.`,
      data: { query: lead.title, target: lead.title },
    };
  }

  const unread = session.index.docs.find((doc) => !used.has(doc.title));
  if (!unread) return null;
  return {
    output: `No unused leads left from earlier searches, so widening to an unread source: "${unread.title}".`,
    data: { query: unread.title, target: unread.title },
  };
}

function retrieve({ session, history }) {
  const { query } = lastOf(history, 'ORCHESTRATOR').data;
  const hits = search(session.index, query, HITS).map(({ doc, score, matched }) => ({
    title: doc.title,
    href: doc.href,
    text: doc.text,
    score,
    matched,
  }));
  return {
    output: hits.length
      ? `BM25 over ${session.index.size} passages returned ${hits.length}:\n${hits
          .map((hit, i) => `${i + 1}. ${hit.title} (${hit.score.toFixed(1)})`)
          .join('\n')}`
      : `BM25 over ${session.index.size} passages returned nothing for "${query}".`,
    data: { hits },
    refs: uniqueRefs(hits),
  };
}

function pickHit(history) {
  const { target } = lastOf(history, 'ORCHESTRATOR').data;
  const { hits } = lastOf(history, 'RETRIEVER').data;
  const cited = new Set(history.map((m) => m.data.cited?.title).filter(Boolean));
  return hits.find((hit) => hit.title === target)
    || hits.find((hit) => !cited.has(hit.title))
    || hits[0]
    || null;
}

function sentences(text) {
  const parts = text.split(/(?<=[.!?])\s+(?=[A-Z0-9])/).filter((part) => part.length > 40);
  return parts.length ? parts : [text];
}

/* The sentence sharing the most terms with the question; the first wins ties. */
function bestSentence(text, query) {
  const wanted = expand(tokenize(query));
  let best = { text: '', overlap: -1 };
  for (const sentence of sentences(text)) {
    const terms = new Set(tokenize(sentence));
    const overlap = wanted.filter((term) => terms.has(term)).length;
    if (overlap > best.overlap) best = { text: sentence, overlap };
  }
  return best.text;
}

export function buildModelPrompt(query, hits) {
  return [
    'Answer the question in one or two sentences, using only the passages below.',
    'Do not add any fact, name or number that is not in them.',
    '',
    `Question: ${query}`,
    '',
    ...hits.map((hit) => `Passage (${hit.title}): ${hit.text}`),
  ].join('\n');
}

async function build({ history, model, signal }) {
  const { query } = lastOf(history, 'ORCHESTRATOR').data;
  const { hits } = lastOf(history, 'RETRIEVER').data;
  const hit = pickHit(history);
  if (!hit) {
    return { output: 'No passages to work from, so no note was written.', data: { note: '', cited: null } };
  }

  const cited = { title: hit.title, href: hit.href };
  let modelError;
  if (model) {
    try {
      const reply = await model.complete(buildModelPrompt(query, hits), signal);
      const note = reply.replace(/\s*\[\d+\]/g, '').trim();
      if (!note) throw new Error('empty response');
      return { output: note, data: { note, cited, byModel: true }, refs: uniqueRefs(hits), mode: model.name };
    } catch (err) {
      if (signal?.aborted) throw err;
      modelError = err?.message || 'request failed';
    }
  }

  const note = bestSentence(hit.text, query);
  return { output: note, data: { note, cited, byModel: false }, refs: [cited], modelError };
}

function numbersIn(text) {
  return (text.match(/\d(?:[\d,.]*\d)?/g) || []).map((n) => n.replace(/,/g, ''));
}

/**
 * Whether the passages back a note up. A verbatim quote always passes. Any
 * other wording needs most of its terms, and every one of its numbers, to be
 * in the passages: a wrong figure is the most damaging thing a model can add.
 */
export function checkGrounding(note, passages) {
  const source = passages.join('\n');
  if (source.includes(note)) return { ok: true, support: 1, strayNumbers: [], verbatim: true };
  const known = new Set(tokenize(source));
  const terms = [...new Set(tokenize(note))];
  const support = terms.length ? terms.filter((term) => known.has(term)).length / terms.length : 0;
  const sourceNumbers = new Set(numbersIn(source));
  const strayNumbers = [...new Set(numbersIn(note))].filter((n) => !sourceNumbers.has(n));
  return { ok: support >= MIN_SUPPORT && !strayNumbers.length, support, strayNumbers, verbatim: false };
}

function critique({ history }) {
  const { query } = lastOf(history, 'ORCHESTRATOR').data;
  const { hits } = lastOf(history, 'RETRIEVER').data;
  const { note, cited, byModel } = lastOf(history, 'BUILDER').data;

  if (!note) {
    return {
      output: 'Rejected: the site has nothing on this, and no answer is better than an invented one.',
      data: { accepted: false },
    };
  }

  const problems = [];
  const hit = hits.find((h) => h.title === cited.title);
  const covered = coverage(tokenize(query), hit.matched);
  if (hit.score < THRESHOLDS.FLOOR || covered < THRESHOLDS.MIN_COVERAGE) {
    problems.push(`"${cited.title}" covers only ${percent(covered)} of the question's terms (BM25 ${hit.score.toFixed(1)})`);
  }

  const passages = (byModel ? hits : [hit]).flatMap((h) => [h.title, h.text]);
  const grounding = checkGrounding(note, passages);
  if (grounding.strayNumbers.length) {
    problems.push(`the passages do not contain ${grounding.strayNumbers.join(', ')}`);
  }
  if (grounding.support < MIN_SUPPORT) {
    problems.push(`only ${percent(grounding.support)} of its terms appear in the passages`);
  }
  if (acceptedNotes(history).some((previous) => previous.note === note)) {
    problems.push('it repeats an accepted note');
  }

  const evidence = grounding.verbatim
    ? 'quoted word for word from its source'
    : `${percent(grounding.support)} of its terms and all of its numbers are in the passages`;
  return {
    output: problems.length
      ? `Rejected: ${problems.join('; ')}.`
      : `Accepted: ${evidence}, and it covers ${percent(covered)} of the question's terms.`,
    data: { accepted: !problems.length },
    refs: [cited],
  };
}

const WORKERS = { ORCHESTRATOR: plan, RETRIEVER: retrieve, BUILDER: build, CRITIC: critique };

/**
 * Runs the next step after `history`. Resolves to null once every source has
 * been used, so a run ends rather than padding itself out.
 */
export async function runStep({ session, topic, history = [], model = null, signal }) {
  const step = history.length + 1;
  const role = getRoleForStep(step);
  const started = performance.now();
  const result = await WORKERS[role]({
    session,
    topic: (topic || '').trim() || DEFAULT_TOPIC,
    history,
    model,
    signal,
  });
  if (!result) return null;
  return {
    id: `msg-${step}`,
    step,
    cycle: getCycleForStep(step),
    role,
    mode: 'in-browser',
    refs: [],
    ...result,
    ms: performance.now() - started,
    timestamp: new Date().toISOString(),
  };
}

/** The run's result: every note that survived the critic, with its source. */
export function acceptedNotes(history) {
  return history
    .filter((m) => m.role === 'CRITIC' && m.data.accepted)
    .map((m) => history[m.step - 2].data)
    .map(({ note, cited }) => ({ note, ...cited }));
}

/* ---- Models ---- */

async function postJson(url, body, { headers, signal, timeoutMs }) {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  if (signal?.aborted) onAbort();
  signal?.addEventListener('abort', onAbort, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    throw timedOut ? new Error(`no reply within ${timeoutMs / 1000}s`) : err;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

export function ollamaModel({ baseUrl, model, timeoutMs = 18000 }) {
  return {
    name: model,
    async complete(prompt, signal) {
      const url = `${baseUrl.trim().replace(/\/+$/, '')}/api/generate`;
      const data = await postJson(url, { model, prompt, stream: false }, { signal, timeoutMs });
      return String(data?.response ?? '');
    },
  };
}

export function openAiModel({ url, model, apiKey = '', timeoutMs = 18000 }) {
  const key = apiKey.trim();
  return {
    name: model,
    async complete(prompt, signal) {
      const data = await postJson(
        url.trim(),
        { model, messages: [{ role: 'user', content: prompt }], max_tokens: 180 },
        { headers: key ? { Authorization: `Bearer ${key}` } : {}, signal, timeoutMs }
      );
      return String(data?.choices?.[0]?.message?.content ?? '');
    },
  };
}

/* ---- Export ---- */

export function exportTranscriptMarkdown(messages, topic) {
  const notes = acceptedNotes(messages);
  return [
    '# Agent loop transcript',
    '',
    `- **Seed question**: ${topic}`,
    `- **Messages**: ${messages.length}`,
    `- **Accepted notes**: ${notes.length}`,
    '',
    '## Accepted notes',
    '',
    ...notes.map((n) => `- ${n.note} (${n.title}: ${n.href})`),
    '',
    '## Messages',
    '',
    ...messages.flatMap((m) => [
      `### ${m.step}. ${m.role} (cycle ${m.cycle}, ${m.mode}, ${formatMs(m.ms)})`,
      '',
      m.output,
      '',
    ]),
  ].join('\n');
}

/* ---- Helpers ---- */

export function formatMs(ms) {
  return ms < 10 ? `${ms.toFixed(1)}ms` : `${Math.round(ms)}ms`;
}

function percent(share) {
  return `${Math.round(share * 100)}%`;
}

function lastOf(history, role) {
  return history.findLast((m) => m.role === role);
}

function uniqueRefs(hits) {
  return hits
    .filter((hit, i) => hits.findIndex((h) => h.title === hit.title) === i)
    .map(({ title, href }) => ({ title, href }));
}
