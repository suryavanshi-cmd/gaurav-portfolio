import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AGENT_ROLES,
  MAX_MESSAGES,
  PHASES,
  buildNextPrompt,
  clampMessageLimit,
  exportTranscriptMarkdown,
  generateAutonomousMessage,
  getPhaseForStep,
  getRoleForStep,
  runOllamaStep,
} from '../components/port/agentEngine.js';

test('clampMessageLimit enforces 1..100 bounds and fallbacks', () => {
  assert.equal(clampMessageLimit(0), 1);
  assert.equal(clampMessageLimit(-5), 1);
  assert.equal(clampMessageLimit(42), 42);
  assert.equal(clampMessageLimit(250), MAX_MESSAGES);
  assert.equal(clampMessageLimit('abc'), MAX_MESSAGES);
  assert.equal(clampMessageLimit('', 25), 25);
  assert.equal(clampMessageLimit(null, 10), 10);
});

test('getRoleForStep and getPhaseForStep handle boundaries safely', () => {
  assert.equal(getRoleForStep(1), AGENT_ROLES[0]);
  assert.equal(getRoleForStep(0), AGENT_ROLES[0]);
  assert.equal(getRoleForStep(5), AGENT_ROLES[0]);
  assert.equal(getPhaseForStep(1, 100), PHASES[0]);
  assert.equal(getPhaseForStep(100, 100), PHASES[PHASES.length - 1]);
  assert.equal(getPhaseForStep(1, 0), PHASES[0]);
});

test('buildNextPrompt evolves across steps using prior history', () => {
  const topic = 'Multi-agent RAG orchestrator';
  const first = buildNextPrompt({ step: 1, total: 100, topic, history: [] });
  assert.match(first, /^\[1\/100\] ORCHESTRATOR/);
  assert.match(first, /Multi-agent RAG orchestrator/);

  const m1 = generateAutonomousMessage({ step: 1, total: 100, topic, history: [] });
  const second = buildNextPrompt({ step: 2, total: 100, topic, history: [m1] });
  assert.match(second, /^\[2\/100\] RAG_RETRIEVER/);
  assert.match(second, /Building on step 1 \(ORCHESTRATOR\)/);
});

test('100-message autonomous loop creates 100 unique messages cycling all roles', () => {
  const topic = 'Autonomous multi-agent AI system';
  const messages = [];
  for (let step = 1; step <= MAX_MESSAGES; step += 1) {
    messages.push(generateAutonomousMessage({ step, total: MAX_MESSAGES, topic, history: messages }));
  }

  assert.equal(messages.length, 100);
  const uniqueIds = new Set(messages.map((m) => m.id));
  const uniquePrompts = new Set(messages.map((m) => m.prompt));
  assert.equal(uniqueIds.size, 100);
  assert.equal(uniquePrompts.size, 100);

  const seenRoles = new Set(messages.map((m) => m.role));
  assert.deepEqual([...seenRoles].sort(), [...AGENT_ROLES].sort());
});

test('exportTranscriptMarkdown renders complete Markdown report', () => {
  const topic = 'Agentic Studio Test';
  const history = [
    generateAutonomousMessage({ step: 1, total: 2, topic, history: [] }),
  ];
  history.push(generateAutonomousMessage({ step: 2, total: 2, topic, history }));

  const md = exportTranscriptMarkdown(history, topic);
  assert.match(md, /# MODULE_01 \/\/ AGENTIC_AI Transcript \(2 Messages\)/);
  assert.match(md, /## #001 — ORCHESTRATOR/);
  assert.match(md, /## #002 — RAG_RETRIEVER/);
  assert.match(md, /Seed Topic\*\*: Agentic Studio Test/);
});

test('runOllamaStep handles successful generation and failure cases', async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async (url, init) => {
      assert.equal(url, 'http://localhost:11434/api/generate');
      assert.equal(init.method, 'POST');
      return {
        ok: true,
        async json() {
          return { response: 'Synthesized step response from local model.' };
        },
      };
    };

    const msg = await runOllamaStep({
      baseUrl: 'http://localhost:11434/',
      model: 'qwen2.5:1.5b',
      step: 1,
      total: 10,
      topic: 'RAG Test',
      history: [],
    });
    assert.equal(msg.mode, 'ollama');
    assert.equal(msg.role, 'ORCHESTRATOR');
    assert.equal(msg.output, 'Synthesized step response from local model.');
    assert.deepEqual(msg.ragRefs, ['ollama:qwen2.5:1.5b']);

    globalThis.fetch = async () => ({ ok: false, status: 502 });
    await assert.rejects(
      () => runOllamaStep({ step: 1, total: 10, topic: 'RAG Test' }),
      /Ollama HTTP 502/,
    );

    globalThis.fetch = async () => ({
      ok: true,
      async json() {
        return { response: '   ' };
      },
    });
    await assert.rejects(
      () => runOllamaStep({ step: 1, total: 10, topic: 'RAG Test' }),
      /Empty Ollama response/,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
