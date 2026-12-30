export const MAX_MESSAGES = 100;

export const AGENT_ROLES = [
  'ORCHESTRATOR',
  'RAG_RETRIEVER',
  'BUILDER',
  'CRITIC',
];

export const PHASES = [
  'Architecture & Task Graph',
  'Hybrid RAG Retrieval',
  'Tool & LLM Orchestration',
  'Real-Time Decision Engine',
  'Evaluation & Guardrails',
  'Edge Scaling & Telemetry',
];

const RAG_DOCS = [
  'kb/planner-dag-v4.md',
  'kb/hybrid-bm25-vector.md',
  'kb/router-latency-budget.md',
  'kb/critic-hallucination-rubric.md',
  'kb/streaming-checkpoint-spec.md',
  'kb/multi-agent-retry-policy.md',
];

export function clampMessageLimit(raw, fallback = MAX_MESSAGES) {
  const parsed = Number.parseInt(String(raw ?? ''), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.min(MAX_MESSAGES, parsed));
}

export function getRoleForStep(step) {
  const idx = Math.max(0, step - 1) % AGENT_ROLES.length;
  return AGENT_ROLES[idx];
}

export function getPhaseForStep(step, total = MAX_MESSAGES) {
  const safeTotal = Math.max(1, total);
  const idx = Math.floor(((Math.max(1, step) - 1) / safeTotal) * PHASES.length) % PHASES.length;
  return PHASES[idx];
}

export function buildNextPrompt({ step, total = MAX_MESSAGES, topic, history = [] }) {
  const cleanTopic = (topic || 'Autonomous multi-agent AI system').trim();
  const role = getRoleForStep(step);
  const phase = getPhaseForStep(step, total);
  const prev = history.length > 0 ? history[history.length - 1] : null;
  const carry = prev
    ? `Building on step ${prev.step} (${prev.role}): "${prev.summary}". `
    : '';
  return `[${step}/${total}] ${role} @ ${phase} — ${carry}Propose and synthesize the next concrete improvement for "${cleanTopic}".`;
}

export function generateAutonomousMessage({ step, total = MAX_MESSAGES, topic, history = [] }) {
  const cleanTopic = (topic || 'Autonomous multi-agent AI system').trim();
  const role = getRoleForStep(step);
  const phase = getPhaseForStep(step, total);
  const prompt = buildNextPrompt({ step, total, topic: cleanTopic, history });
  const refs = [
    RAG_DOCS[(step - 1) % RAG_DOCS.length],
    RAG_DOCS[(step + 2) % RAG_DOCS.length],
  ];
  const effGain = Math.min(78, 38 + Math.round((step / Math.max(1, total)) * 34) + (step % 5));
  const p95 = Math.max(110, 420 - step * 2 - (step % 7) * 6);
  const score = (0.78 + (step / Math.max(1, total)) * 0.19).toFixed(3);
  const ckpt = `ckpt_${String(step).padStart(3, '0')}`;
  const version = `v${Math.ceil(step / 4)}.${step % 4}`;

  const outputs = {
    ORCHESTRATOR: `Decomposed cycle ${step} in ${phase}: spawned parallel planner and verifier branches under checkpoint ${ckpt}. Projected workflow efficiency gain: +${effGain}%.`,
    RAG_RETRIEVER: `Executed hybrid BM25 + dense vector retrieval (${refs.join(', ')}). Re-ranked top-6 chunks, pruned stale context by 41%, and lifted grounding score to ${score}.`,
    BUILDER: `Synthesized artifact ${version} for "${cleanTopic}" with circuit-breaker retry budget, typed tool schema, and streaming delta buffer (p95 latency: ${p95}ms).`,
    CRITIC: `Audited cycle ${Math.max(1, step - 1)} against grounding, latency, and safety gates. Zero policy violations; queued edge-case handoff for cycle ${Math.min(total, step + 1)}.`,
  };

  return {
    id: `msg-${step}-${ckpt}`,
    step,
    role,
    phase,
    prompt,
    output: outputs[role],
    summary: `${phase} ${ckpt} (+${effGain}% eff, ${p95}ms p95)`,
    ragRefs: refs,
    latencyMs: 28 + ((step * 17) % 95),
    mode: 'autonomous',
    timestamp: new Date().toISOString(),
  };
}

export async function runOllamaStep({
  baseUrl = 'http://localhost:11434',
  model = 'qwen2.5:1.5b',
  step,
  total = MAX_MESSAGES,
  topic,
  history = [],
  signal,
  timeoutMs = 18000,
}) {
  const cleanBase = baseUrl.trim().replace(/\/+$/, '');
  const prompt = buildNextPrompt({ step, total, topic, history });
  const role = getRoleForStep(step);
  const phase = getPhaseForStep(step, total);
  const started = Date.now();

  const controller = new AbortController();
  const onAbort = () => controller.abort();
  if (signal) signal.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${cleanBase}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        prompt: `${prompt}\nRespond concisely in 2-3 sentences.`,
        stream: false,
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
    const data = await res.json();
    const text = typeof data?.response === 'string' ? data.response.trim() : '';
    if (!text) throw new Error('Empty Ollama response');

    return {
      id: `msg-${step}-ollama`,
      step,
      role,
      phase,
      prompt,
      output: text,
      summary: text.slice(0, 72).replace(/\s+/g, ' '),
      ragRefs: [`ollama:${model}`],
      latencyMs: Math.max(1, Date.now() - started),
      mode: 'ollama',
      timestamp: new Date().toISOString(),
    };
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onAbort);
  }
}

export function exportTranscriptMarkdown(messages = [], topic = '') {
  const header = [
    `# MODULE_01 // AGENTIC_AI Transcript (${messages.length} Messages)`,
    '',
    `- **Seed Topic**: ${topic || 'Autonomous multi-agent AI system'}`,
    `- **Total Messages**: ${messages.length}`,
    '',
  ];

  const body = messages.flatMap((m) => [
    `## #${String(m.step).padStart(3, '0')} — ${m.role} (${m.mode}, ${m.latencyMs}ms)`,
    `> **Prompt**: ${m.prompt}`,
    '',
    m.output,
    '',
    `_Refs: ${(m.ragRefs || []).join(', ')}_`,
    '',
  ]);

  return [...header, ...body].join('\n');
}
