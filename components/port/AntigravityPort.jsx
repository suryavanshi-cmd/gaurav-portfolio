'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AGENT_ROLES,
  MAX_MESSAGES,
  buildNextPrompt,
  clampMessageLimit,
  exportTranscriptMarkdown,
  generateAutonomousMessage,
  getPhaseForStep,
  getRoleForStep,
  runOllamaStep,
} from './agentEngine';

const TECH_BADGES = [
  { name: 'React', short: 'RC' },
  { name: 'Next.js', short: 'NX' },
  { name: 'Node.js', short: 'ND' },
  { name: 'Python', short: 'PY' },
  { name: 'Docker', short: 'DK' },
  { name: 'Cloudflare', short: 'CF' },
  { name: 'RAG / LLM', short: 'AI' },
  { name: 'Kubernetes', short: 'K8' },
];

function RevealHeading({ as: Tag = 'h2', text, className = '', blink = false }) {
  const chars = useMemo(() => [...text], [text]);
  return (
    <Tag
      aria-label={text}
      className={`port-heading ${blink ? 'port-cursor-active' : ''} ${className}`.trim()}
    >
      {chars.map((char, index) => (
        <span
          key={`${text}-${index}`}
          aria-hidden="true"
          className="port-reveal-char"
          style={{ transitionDelay: `${index * 24}ms` }}
        >
          {char === ' ' ? '\u00A0' : char}
        </span>
      ))}
    </Tag>
  );
}

function downloadText(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export default function AntigravityPort() {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const feedRef = useRef(null);
  const studioRef = useRef(null);

  const runningRef = useRef(false);
  const pausedRef = useRef(false);
  const messagesRef = useRef([]);
  const cancelSleepRef = useRef(null);
  const abortRef = useRef(null);
  const startedAtRef = useRef(0);
  const elapsedBeforePauseRef = useRef(0);
  const ollamaFallbackRef = useRef(false);

  const [visibleSections, setVisibleSections] = useState({ hero: true });
  const [cursorDone, setCursorDone] = useState(false);

  const [topic, setTopic] = useState('Autonomous multi-agent RAG orchestrator with real-time decision engine');
  const [engineMode, setEngineMode] = useState('AUTONOMOUS_ENGINE');
  const [targetLimit, setTargetLimit] = useState(MAX_MESSAGES);
  const [targetLimitInput, setTargetLimitInput] = useState(String(MAX_MESSAGES));
  const [speedMs, setSpeedMs] = useState(280);

  const [ollamaUrl, setOllamaUrl] = useState('http://localhost:11434');
  const [ollamaModels, setOllamaModels] = useState(['qwen2.5:1.5b']);
  const [ollamaModel, setOllamaModel] = useState('qwen2.5:1.5b');

  const [apiBaseUrl, setApiBaseUrl] = useState('');
  const [apiModel, setApiModel] = useState('gpt-4o-mini');
  const [apiKey, setApiKey] = useState('');

  const [messages, setMessages] = useState([]);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [activeRole, setActiveRole] = useState(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [notice, setNotice] = useState('');

  // Reveal hero cursor off after initial typing animation
  useEffect(() => {
    const timer = window.setTimeout(() => setCursorDone(true), 2200);
    return () => window.clearTimeout(timer);
  }, []);

  // Section reveal via IntersectionObserver
  useEffect(() => {
    const host = rootRef.current;
    if (!host) return undefined;
    const sections = host.querySelectorAll('[data-port-section]');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const allVisible = {};
      sections.forEach((s) => {
        const id = s.getAttribute('data-port-section');
        if (id) allVisible[id] = true;
      });
      setVisibleSections(allVisible);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute('data-port-section');
          if (id) setVisibleSections((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.01 }
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  // Pointer glow + 2D-projected 3D particle canvas synced to SiteNav theme
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = rootRef.current;
    if (!canvas || !host) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const darkColors = ['#00f2ff', '#a78bfa', '#ffffff', '#00ff9c'];
    const lightColors = ['#1a73e8', '#9334e6', '#5f6368', '#0d9488'];

    const resolveDark = () => {
      const attr = document.documentElement.dataset.theme;
      if (attr === 'dark') return true;
      if (attr === 'light') return false;
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    };

    let isDark = resolveDark();
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let px = width / 2;
    let py = height / 2;
    let rafId = 0;

    const count = 90;
    const stars = Array.from({ length: count }, (_, i) => ({
      x: (Math.random() - 0.5) * 1800,
      y: (Math.random() - 0.5) * 1200,
      z: Math.random() * 900 + 120,
      colorIndex: i % 4,
      radius: 1.2 + Math.random() * 1.8,
    }));

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const onMove = (event) => {
      px = event.clientX;
      py = event.clientY;
      host.style.setProperty('--px', `${event.clientX}px`);
      host.style.setProperty('--py', `${event.clientY}px`);
    };

    const colorSchemeQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const onThemeChange = () => {
      isDark = resolveDark();
      if (prefersReduced) draw(0);
    };
    const themeObserver = new MutationObserver(onThemeChange);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    colorSchemeQuery.addEventListener('change', onThemeChange);

    const draw = (time) => {
      ctx.clearRect(0, 0, width, height);
      const palette = isDark ? darkColors : lightColors;
      const offsetX = (px - width / 2) * 0.08;
      const offsetY = (py - height / 2) * 0.08;
      const cx = width / 2;
      const cy = height / 2;

      for (const s of stars) {
        const wobbleX = prefersReduced ? 0 : Math.sin(time * 0.0005 + s.y * 0.01) * 18;
        const wobbleY = prefersReduced ? 0 : Math.cos(time * 0.0004 + s.x * 0.01) * 18;
        const scale = 380 / s.z;
        const x = cx + (s.x + wobbleX - offsetX) * scale;
        const y = cy + (s.y + wobbleY - offsetY) * scale;
        const r = Math.max(0.8, s.radius * scale);

        if (x < -10 || x > width + 10 || y < -10 || y > height + 10) continue;

        ctx.beginPath();
        ctx.globalAlpha = isDark ? Math.min(0.85, 0.28 + scale * 0.45) : Math.min(0.6, 0.16 + scale * 0.35);
        ctx.fillStyle = palette[s.colorIndex];
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('mousemove', onMove, { passive: true });
    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mousemove', onMove);
      colorSchemeQuery.removeEventListener('change', onThemeChange);
      themeObserver.disconnect();
    };
  }, []);

  // Auto-scroll feed when new messages arrive
  useEffect(() => {
    const el = feedRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const cancelPendingSleep = useCallback(() => {
    if (cancelSleepRef.current) {
      cancelSleepRef.current();
      cancelSleepRef.current = null;
    }
  }, []);

  // Cleanup timers on unmount
  useEffect(() => () => {
    runningRef.current = false;
    cancelPendingSleep();
    if (abortRef.current) abortRef.current.abort();
  }, [cancelPendingSleep]);

  const syncElapsed = useCallback(() => {
    const active = runningRef.current && !pausedRef.current ? Date.now() - startedAtRef.current : 0;
    setElapsedSec((elapsedBeforePauseRef.current + active) / 1000);
  }, []);

  const probeOllama = useCallback(async () => {
    const base = ollamaUrl.trim().replace(/\/+$/, '');
    try {
      const ctrl = new AbortController();
      const timeout = window.setTimeout(() => ctrl.abort(), 3500);
      const res = await fetch(`${base}/api/tags`, { signal: ctrl.signal });
      window.clearTimeout(timeout);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const names = (data.models || []).map((m) => m.name).filter(Boolean);
      if (!names.length) throw new Error('No models installed');
      ollamaFallbackRef.current = false;
      setOllamaModels(names);
      setOllamaModel(names.includes('qwen2.5:1.5b') ? 'qwen2.5:1.5b' : names[0]);
      setNotice(`Connected to Ollama at ${base} (${names.length} models ready).`);
    } catch {
      setNotice('Ollama unreachable or CORS blocked — auto-fallback to Autonomous Engine enabled. Set OLLAMA_ORIGINS=* for direct Mac Mini access.');
    }
  }, [ollamaUrl]);

  const executeStep = useCallback(
    async (step, total) => {
      const history = messagesRef.current;
      const cleanTopic = topic.trim() || 'Autonomous multi-agent AI system';

      if (engineMode === 'LOCAL_OLLAMA' && !ollamaFallbackRef.current) {
        try {
          const ctrl = new AbortController();
          abortRef.current = ctrl;
          return await runOllamaStep({
            baseUrl: ollamaUrl,
            model: ollamaModel,
            step,
            total,
            topic: cleanTopic,
            history,
            signal: ctrl.signal,
          });
        } catch (err) {
          if (err?.name === 'AbortError' && (!runningRef.current || pausedRef.current)) throw err;
          ollamaFallbackRef.current = true;
          setNotice('CORS/offline — switched to Autonomous Engine; set OLLAMA_ORIGINS=* for direct browser access.');
        }
      }

      if (engineMode === 'CUSTOM_API' && apiBaseUrl.trim()) {
        const started = Date.now();
        const ctrl = new AbortController();
        abortRef.current = ctrl;
        const timeout = window.setTimeout(() => ctrl.abort(), 18000);
        try {
          const headers = { 'Content-Type': 'application/json' };
          if (apiKey.trim()) headers.Authorization = `Bearer ${apiKey.trim()}`;
          const role = getRoleForStep(step);
          const prompt = buildNextPrompt({ step, total, topic: cleanTopic, history });
          const res = await fetch(apiBaseUrl.trim(), {
            method: 'POST',
            headers,
            body: JSON.stringify({
              model: apiModel.trim() || 'gpt-4o-mini',
              messages: [
                { role: 'system', content: `You are ${role} in a 100-message autonomous agentic loop. Reply concisely in 2 sentences.` },
                { role: 'user', content: prompt },
              ],
              max_tokens: 180,
            }),
            signal: ctrl.signal,
          });
          if (!res.ok) throw new Error(`API HTTP ${res.status}`);
          const data = await res.json();
          const text = data?.choices?.[0]?.message?.content?.trim();
          if (!text) throw new Error('Empty API response');
          return {
            id: `msg-${step}-api`,
            step,
            role,
            phase: getPhaseForStep(step, total),
            prompt,
            output: text,
            summary: text.slice(0, 72).replace(/\s+/g, ' '),
            ragRefs: [`api:${apiModel.trim() || 'custom'}`],
            latencyMs: Math.max(1, Date.now() - started),
            mode: 'custom_api',
            timestamp: new Date().toISOString(),
          };
        } catch (err) {
          if (err?.name === 'AbortError' && (!runningRef.current || pausedRef.current)) throw err;
          setNotice(`Custom API fallback (${err?.name === 'AbortError' ? 'timeout' : err?.message || 'error'}) — continuing via Autonomous Engine.`);
        } finally {
          window.clearTimeout(timeout);
        }
      }

      return generateAutonomousMessage({ step, total, topic: cleanTopic, history });
    },
    [apiBaseUrl, apiKey, apiModel, engineMode, ollamaModel, ollamaUrl, topic]
  );

  const runLoop = useCallback(async (overrideTotal) => {
    const total = clampMessageLimit(overrideTotal ?? targetLimit);
    while (runningRef.current && !pausedRef.current && messagesRef.current.length < total) {
      const nextStep = messagesRef.current.length + 1;
      setActiveRole(getRoleForStep(nextStep));
      try {
        const msg = await executeStep(nextStep, total);
        if (!runningRef.current || pausedRef.current) break;
        const nextList = [...messagesRef.current, msg];
        messagesRef.current = nextList;
        setMessages(nextList);
        syncElapsed();
      } catch {
        break;
      }
      if (messagesRef.current.length >= total || !runningRef.current || pausedRef.current) break;
      await new Promise((resolve) => {
        const id = window.setTimeout(() => {
          cancelSleepRef.current = null;
          resolve();
        }, speedMs);
        cancelSleepRef.current = () => {
          window.clearTimeout(id);
          resolve();
        };
      });
    }

    if (messagesRef.current.length >= total) {
      if (runningRef.current && !pausedRef.current) {
        elapsedBeforePauseRef.current += Date.now() - startedAtRef.current;
      }
      runningRef.current = false;
      pausedRef.current = false;
      setRunning(false);
      setPaused(false);
      setActiveRole(null);
      syncElapsed();
    }
  }, [executeStep, speedMs, syncElapsed, targetLimit]);

  const handleStart = () => {
    const total = clampMessageLimit(targetLimitInput, MAX_MESSAGES);
    setTargetLimit(total);
    setTargetLimitInput(String(total));
    if (messagesRef.current.length >= total) {
      messagesRef.current = [];
      setMessages([]);
      elapsedBeforePauseRef.current = 0;
      setElapsedSec(0);
    }
    ollamaFallbackRef.current = false;
    runningRef.current = true;
    pausedRef.current = false;
    startedAtRef.current = Date.now();
    setRunning(true);
    setPaused(false);
    runLoop(total);
  };

  const handlePauseToggle = () => {
    if (!runningRef.current) return;
    if (!pausedRef.current) {
      pausedRef.current = true;
      elapsedBeforePauseRef.current += Date.now() - startedAtRef.current;
      cancelPendingSleep();
      if (abortRef.current) abortRef.current.abort();
      setPaused(true);
      setActiveRole(null);
      syncElapsed();
    } else {
      pausedRef.current = false;
      startedAtRef.current = Date.now();
      setPaused(false);
      runLoop(targetLimit);
    }
  };

  const handleReset = () => {
    runningRef.current = false;
    pausedRef.current = false;
    ollamaFallbackRef.current = false;
    cancelPendingSleep();
    if (abortRef.current) abortRef.current.abort();
    messagesRef.current = [];
    elapsedBeforePauseRef.current = 0;
    setMessages([]);
    setRunning(false);
    setPaused(false);
    setActiveRole(null);
    setElapsedSec(0);
    setNotice('');
  };

  const handleJumpToStudio = () => {
    studioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const safeTotal = clampMessageLimit(targetLimit);
  const progressPct = Math.min(100, (messages.length / safeTotal) * 100);
  const avgLatency = messages.length
    ? Math.round(messages.reduce((sum, m) => sum + m.latencyMs, 0) / messages.length)
    : 0;

  return (
    <main id="main" ref={rootRef} className="port-root">
      <div className="port-cursor-glow" aria-hidden="true" />
      <canvas ref={canvasRef} className="port-canvas" aria-hidden="true" />

      <div className="port-shell">
        {/* Hero */}
        <section
          data-port-section="hero"
          className={`port-section port-hero ${visibleSections.hero ? 'is-visible' : ''}`}
        >
          <span className="port-label">ANTIGRAVITY // VERSION_2026</span>
          <RevealHeading as="h1" text="EXPERIENCE_GAURAV_PORTFOLIO." blink={!cursorDone} />
          <p className="port-lead">
            Software Engineer &amp; AI Systems Architect designing autonomous multi-agent platforms,
            RAG pipelines, real-time cloud infrastructure, and fluid digital interfaces at scale.
          </p>
          <div className="port-btn-row">
            <a href="#core-systems" className="port-btn">INITIALIZE_VIEW</a>
            <button type="button" className="port-btn port-btn-accent" onClick={handleJumpToStudio}>
              LAUNCH_100_MSG_AUTOPILOT
            </button>
            <Link href="/ask" className="port-btn port-btn-ghost">ASK_AI_ABOUT_ME</Link>
          </div>

          <div className="port-marquee" aria-label="Core stack">
            <div className="port-marquee-track">
              {TECH_BADGES.map((item) => (
                <div className="port-badge" key={item.name} title={item.name}>
                  <span>{item.short}</span>
                </div>
              ))}
              {TECH_BADGES.map((item) => (
                <div className="port-badge" key={`${item.name}-dup`} title={item.name} aria-hidden="true">
                  <span>{item.short}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Core Systems */}
        <section
          id="core-systems"
          data-port-section="work"
          className={`port-section ${visibleSections.work ? 'is-visible' : ''}`}
        >
          <span className="port-label">DEPLOYED_MODULES</span>
          <RevealHeading as="h2" text="CORE_SYSTEMS." />

          <div className="port-grid">
            <article className="port-card port-card-featured">
              <div className="port-card-top">
                <span className="port-label port-label-tight">MODULE_01</span>
                <span className="port-pill">
                  AUTOPILOT // {String(messages.length).padStart(2, '0')}/{safeTotal}
                </span>
              </div>
              <h3>AGENTIC_AI</h3>
              <p>
                Designed autonomous multi-agent AI systems using LLM orchestration, RAG pipelines,
                and real-time decision engines improving workflow efficiency by 60%+.
              </p>
              <button type="button" className="port-card-cta" onClick={handleJumpToStudio}>
                OPEN_100_MSG_STUDIO &rarr;
              </button>
            </article>

            <article className="port-card">
              <span className="port-label port-label-tight">MODULE_02</span>
              <h3>CLOUD_INFRA</h3>
              <p>
                Built distributed cloud architectures processing millions of events per second with
                fault-tolerant pipelines and zero-downtime deployments.
              </p>
            </article>

            <article className="port-card">
              <span className="port-label port-label-tight">MODULE_03</span>
              <h3>GAME_LOGIC</h3>
              <p>
                Developed high-performance simulation engines with optimized physics, AI pathfinding,
                and real-time rendering pipelines.
              </p>
            </article>
          </div>
        </section>

        {/* Embedded MODULE_01 100-Message Autopilot Studio */}
        <section
          id="agent-studio"
          ref={studioRef}
          data-port-section="studio"
          className={`port-section ${visibleSections.studio ? 'is-visible' : ''}`}
        >
          <span className="port-label">INTERACTIVE_AUTOPILOT</span>
          <RevealHeading as="h2" text="AGENTIC_LOOP_100." />

          <div className="port-studio">
            <div className="port-studio-header">
              <div>
                <div className="port-studio-title">
                  <span className={`port-dot ${running && !paused ? 'is-running' : ''}`} />
                  MODULE_01 // SELF-FEEDING PROMPT &rarr; CREATION ENGINE
                </div>
                <div className="port-studio-sub">
                  Runs non-stop across ORCHESTRATOR, RAG_RETRIEVER, BUILDER, and CRITIC up to 100 messages.
                </div>
              </div>
              <div className="port-studio-stats">
                <span>PROGRESS: <strong>{messages.length} / {safeTotal}</strong></span>
                <span>ELAPSED: <strong>{elapsedSec.toFixed(1)}s</strong></span>
                <span>AVG: <strong>{avgLatency}ms</strong></span>
              </div>
            </div>

            <div className="port-studio-controls">
              <label className="port-field port-field-wide">
                <span>Seed Topic</span>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
              </label>

              <label className="port-field">
                <span>Engine Mode</span>
                <select
                  value={engineMode}
                  onChange={(e) => {
                    const next = e.target.value;
                    setEngineMode(next);
                    ollamaFallbackRef.current = false;
                    setNotice('');
                    if (next === 'LOCAL_OLLAMA') probeOllama();
                  }}
                >
                  <option value="AUTONOMOUS_ENGINE">AUTONOMOUS_ENGINE (Default)</option>
                  <option value="LOCAL_OLLAMA">LOCAL_OLLAMA (Mac Mini / LAN)</option>
                  <option value="CUSTOM_API">CUSTOM_API (OpenAI-Compatible)</option>
                </select>
              </label>

              <label className="port-field">
                <span>Target (1–100)</span>
                <input
                  type="number"
                  min={1}
                  max={MAX_MESSAGES}
                  value={targetLimitInput}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setTargetLimitInput(raw);
                    if (raw.trim() !== '') {
                      setTargetLimit(clampMessageLimit(raw, MAX_MESSAGES));
                    }
                  }}
                  onBlur={() => {
                    const clamped = clampMessageLimit(targetLimitInput, MAX_MESSAGES);
                    setTargetLimit(clamped);
                    setTargetLimitInput(String(clamped));
                  }}
                />
              </label>

              <label className="port-field">
                <span>Speed</span>
                <select value={speedMs} onChange={(e) => setSpeedMs(Number(e.target.value))}>
                  <option value={80}>TURBO (80ms)</option>
                  <option value={280}>NORMAL (280ms)</option>
                  <option value={850}>DETAILED (850ms)</option>
                </select>
              </label>
            </div>

            {engineMode === 'LOCAL_OLLAMA' ? (
              <div className="port-engine-extra">
                <label className="port-field">
                  <span>Ollama Base URL</span>
                  <input type="text" value={ollamaUrl} onChange={(e) => setOllamaUrl(e.target.value)} />
                </label>
                <label className="port-field">
                  <span>Model</span>
                  <select value={ollamaModel} onChange={(e) => setOllamaModel(e.target.value)}>
                    {ollamaModels.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </label>
                <div className="port-field port-field-end">
                  <button type="button" className="port-sbtn" onClick={probeOllama}>
                    Detect Models
                  </button>
                </div>
              </div>
            ) : null}

            {engineMode === 'CUSTOM_API' ? (
              <div className="port-engine-extra">
                <label className="port-field">
                  <span>Endpoint URL</span>
                  <input
                    type="text"
                    placeholder="http://localhost:8000/v1/chat/completions"
                    value={apiBaseUrl}
                    onChange={(e) => setApiBaseUrl(e.target.value)}
                  />
                </label>
                <label className="port-field">
                  <span>Model</span>
                  <input type="text" value={apiModel} onChange={(e) => setApiModel(e.target.value)} />
                </label>
                <label className="port-field">
                  <span>Bearer Key (in-memory)</span>
                  <input
                    type="password"
                    autoComplete="off"
                    placeholder="Optional"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                  />
                </label>
              </div>
            ) : null}

            <div className="port-studio-actions">
              <div className="port-action-group">
                <button
                  type="button"
                  className="port-sbtn port-sbtn-primary"
                  onClick={handleStart}
                  disabled={running}
                >
                  START_LOOP
                </button>
                <button
                  type="button"
                  className="port-sbtn"
                  onClick={handlePauseToggle}
                  disabled={!running}
                >
                  {paused ? 'RESUME' : 'PAUSE'}
                </button>
                <button type="button" className="port-sbtn" onClick={handleReset}>
                  RESET
                </button>
              </div>
              <div className="port-action-group">
                <button
                  type="button"
                  className="port-sbtn"
                  disabled={!messages.length}
                  onClick={() => downloadText(
                    `agentic-ai-${messages.length}-msgs.md`,
                    exportTranscriptMarkdown(messages, topic),
                    'text/markdown'
                  )}
                >
                  EXPORT .MD
                </button>
                <button
                  type="button"
                  className="port-sbtn"
                  disabled={!messages.length}
                  onClick={() => downloadText(
                    `agentic-ai-${messages.length}-msgs.json`,
                    JSON.stringify({ topic, count: messages.length, messages }, null, 2),
                    'application/json'
                  )}
                >
                  EXPORT .JSON
                </button>
              </div>
            </div>

            <div className="port-progress">
              <div className="port-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>

            {notice ? <div className="port-notice">{notice}</div> : null}

            <div className="port-role-strip">
              <span className="port-label port-label-tight">PIPELINE:</span>
              {AGENT_ROLES.map((role) => (
                <span key={role} className={`port-role-chip ${activeRole === role ? 'is-active' : ''}`}>
                  {role}
                </span>
              ))}
            </div>

            <div className="port-feed" ref={feedRef} role="log" aria-live="polite" aria-label="Autonomous agent messages">
              {messages.length === 0 ? (
                <div className="port-feed-empty">
                  Ready. Press <strong>START_LOOP</strong> to run a non-stop automated 100-message prompt &rarr; creation chain.
                </div>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className="port-msg">
                    <div className="port-msg-meta">
                      <div className="port-msg-badges">
                        <span className="port-msg-step">#{String(m.step).padStart(3, '0')}</span>
                        <span className="port-msg-role">{m.role}</span>
                        <span className="port-msg-mode">{m.mode.toUpperCase()}</span>
                      </div>
                      <span>{m.latencyMs}ms</span>
                    </div>
                    <div className="port-msg-prompt">PROMPT &gt; {m.prompt}</div>
                    <div className="port-msg-output">{m.output}</div>
                    <div className="port-msg-refs">REFS: {(m.ragRefs || []).join(' · ')}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* About */}
        <section
          id="about-port"
          data-port-section="about"
          className={`port-section ${visibleSections.about ? 'is-visible' : ''}`}
        >
          <span className="port-label">TERMINAL_ABOUT</span>
          <RevealHeading as="h2" text="BUILD_THINGS." />
          <p className="port-about-copy">
            I engineer scalable systems where performance meets design — optimizing latency,
            building autonomous multi-agent intelligence, and crafting interfaces that feel fluid,
            fast, and alive.
          </p>
        </section>
      </div>
    </main>
  );
}
