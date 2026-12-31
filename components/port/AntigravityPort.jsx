'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AGENT_ROLES,
  DEFAULT_TOPIC,
  MAX_MESSAGES,
  acceptedNotes,
  clampMessageLimit,
  createSession,
  exportTranscriptMarkdown,
  formatMs,
  getRoleForStep,
  ollamaModel as createOllamaModel,
  openAiModel,
  runStep,
} from './agentEngine';

const TECH_BADGES = [
  { name: 'React', short: 'RC' },
  { name: 'Next.js', short: 'NX' },
  { name: 'Node.js', short: 'ND' },
  { name: 'Python', short: 'PY' },
  { name: 'Docker', short: 'DK' },
  { name: 'Cloudflare', short: 'CF' },
  { name: 'RAG / LLM', short: 'AI' },
  { name: 'Playwright', short: 'PW' },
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

  /* Bumped by start, pause, resume and reset. A loop stops as soon as the
     number it was started with is no longer current, so an old loop that is
     still waiting on a model can never write into a newer run. */
  const runIdRef = useRef(0);
  const sessionRef = useRef(null);
  const modelRef = useRef(null);
  const messagesRef = useRef([]);
  const cancelSleepRef = useRef(null);
  const abortRef = useRef(null);
  const startedAtRef = useRef(0);
  const elapsedBeforePauseRef = useRef(0);

  const [visibleSections, setVisibleSections] = useState({ hero: true });
  const [cursorDone, setCursorDone] = useState(false);

  const [topic, setTopic] = useState(DEFAULT_TOPIC);
  const [engineMode, setEngineMode] = useState('IN_BROWSER');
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
  const [status, setStatus] = useState('');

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

  // Follow new messages, unless the reader has scrolled up to read one
  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    const last = el.lastElementChild;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distance < (last?.offsetHeight || 0) + 80) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const stopLoop = useCallback(() => {
    runIdRef.current += 1;
    cancelSleepRef.current?.();
    cancelSleepRef.current = null;
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  useEffect(() => stopLoop, [stopLoop]);

  const probeOllama = useCallback(async () => {
    const base = ollamaUrl.trim().replace(/\/+$/, '');
    try {
      const res = await fetch(`${base}/api/tags`, { signal: AbortSignal.timeout(3500) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const names = (data.models || []).map((m) => m.name).filter(Boolean);
      if (!names.length) throw new Error('No models installed');
      setOllamaModels(names);
      setOllamaModel((current) => (names.includes(current) ? current : names[0]));
      setNotice(`Connected to Ollama at ${base} (${names.length} models ready).`);
    } catch {
      setNotice(`Could not reach Ollama at ${base}. If it is running, allow this site only: OLLAMA_ORIGINS=${window.location.origin}`);
    }
  }, [ollamaUrl]);

  const selectModel = () => {
    if (engineMode === 'LOCAL_OLLAMA') return createOllamaModel({ baseUrl: ollamaUrl, model: ollamaModel });
    if (engineMode === 'CUSTOM_API' && apiBaseUrl.trim()) {
      return openAiModel({ url: apiBaseUrl, model: apiModel.trim() || 'gpt-4o-mini', apiKey });
    }
    return null;
  };

  const finish = (text) => {
    runIdRef.current += 1;
    elapsedBeforePauseRef.current += Date.now() - startedAtRef.current;
    setElapsedSec(elapsedBeforePauseRef.current / 1000);
    setRunning(false);
    setPaused(false);
    setActiveRole(null);
    setStatus(text);
  };

  const runLoop = async (total) => {
    const runId = runIdRef.current;
    const isCurrent = () => runIdRef.current === runId;
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      if (!sessionRef.current) {
        // Loaded on first start, so visitors who never run it never download it
        const { buildCorpus } = await import('../rag/corpus');
        if (!isCurrent()) return;
        sessionRef.current = createSession(buildCorpus());
      }

      while (messagesRef.current.length < total) {
        setActiveRole(getRoleForStep(messagesRef.current.length + 1));
        const msg = await runStep({
          session: sessionRef.current,
          topic,
          history: messagesRef.current,
          model: modelRef.current,
          signal: ctrl.signal,
        });
        if (!isCurrent()) return;
        if (!msg) {
          finish(`Finished early after ${messagesRef.current.length} messages: every source has been used.`);
          return;
        }
        if (msg.modelError) {
          modelRef.current = null;
          setNotice(`Model unavailable (${msg.modelError}). The rest of this run quotes the passages instead.`);
        }

        messagesRef.current = [...messagesRef.current, msg];
        setMessages(messagesRef.current);
        setElapsedSec((elapsedBeforePauseRef.current + Date.now() - startedAtRef.current) / 1000);

        if (messagesRef.current.length < total) {
          await new Promise((resolve) => {
            const id = window.setTimeout(resolve, speedMs);
            cancelSleepRef.current = () => {
              window.clearTimeout(id);
              resolve();
            };
          });
          if (!isCurrent()) return;
        }
      }
      finish(`Finished ${total} messages with ${acceptedNotes(messagesRef.current).length} accepted notes.`);
    } catch (err) {
      if (!isCurrent()) return;
      finish('The run stopped because of an error.');
      setNotice(`The run stopped: ${err?.message || 'unknown error'}. Reset and start again.`);
    }
  };

  const handleStart = () => {
    const total = clampMessageLimit(targetLimitInput, MAX_MESSAGES);
    setTargetLimit(total);
    setTargetLimitInput(String(total));
    stopLoop();
    messagesRef.current = [];
    elapsedBeforePauseRef.current = 0;
    startedAtRef.current = Date.now();
    modelRef.current = selectModel();
    setMessages([]);
    setElapsedSec(0);
    setNotice(engineMode === 'CUSTOM_API' && !modelRef.current
      ? 'No endpoint URL set, so this run quotes the passages instead of calling a model.'
      : '');
    setRunning(true);
    setPaused(false);
    setStatus('Agent loop started.');
    runLoop(total);
  };

  const handlePauseToggle = () => {
    if (!running) return;
    if (paused) {
      startedAtRef.current = Date.now();
      setPaused(false);
      setStatus('Agent loop resumed.');
      runLoop(targetLimit);
      return;
    }
    stopLoop();
    elapsedBeforePauseRef.current += Date.now() - startedAtRef.current;
    setElapsedSec(elapsedBeforePauseRef.current / 1000);
    setPaused(true);
    setActiveRole(null);
    setStatus(`Paused after ${messagesRef.current.length} messages.`);
  };

  const handleReset = () => {
    stopLoop();
    messagesRef.current = [];
    elapsedBeforePauseRef.current = 0;
    setMessages([]);
    setRunning(false);
    setPaused(false);
    setActiveRole(null);
    setElapsedSec(0);
    setNotice('');
    setStatus('Agent loop reset.');
  };

  const handleJumpToStudio = () => {
    studioRef.current?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  const safeTotal = clampMessageLimit(targetLimit);
  const progressPct = Math.min(100, (messages.length / safeTotal) * 100);
  const accepted = acceptedNotes(messages).length;
  const reviewed = messages.filter((m) => m.role === 'CRITIC').length;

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
            AI Engineer and SDET building test automation for insurance systems, along with RAG
            evaluation and AI agents for testing.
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
                AI-Cortex analyzes code changes, plans tests and coordinates agents with LangGraph and
                Langfuse. The studio below runs a small agent loop you can inspect step by step.
              </p>
              <button type="button" className="port-card-cta" onClick={handleJumpToStudio}>
                OPEN_100_MSG_STUDIO &rarr;
              </button>
            </article>

            <article className="port-card">
              <span className="port-label port-label-tight">MODULE_02</span>
              <h3>API_AUTOMATION</h3>
              <p>
                One reusable Java 17, Rest-Assured and Playwright test framework for health-insurance
                claims: 190+ full journeys across 200+ microservices and 2,000+ APIs.
              </p>
              <Link href="/projects/claims-api-test-framework" className="port-card-cta">
                VIEW_PROJECT &rarr;
              </Link>
            </article>

            <article className="port-card">
              <span className="port-label port-label-tight">MODULE_03</span>
              <h3>GAME_LOGIC</h3>
              <p>
                Browser games that explain LangGraph, Langfuse and LLM guardrails by letting you play
                with them.
              </p>
              <Link href="/lab" className="port-card-cta">OPEN_LAB &rarr;</Link>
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
                  MODULE_01 // PLAN &rarr; RETRIEVE &rarr; WRITE &rarr; CHECK
                </div>
                <div className="port-studio-sub">
                  Searches this site&apos;s own content. The critic rejects any note its sources do not back up.
                </div>
              </div>
              <div className="port-studio-stats">
                <span>PROGRESS: <strong>{messages.length} / {safeTotal}</strong></span>
                <span>ELAPSED: <strong>{elapsedSec.toFixed(1)}s</strong></span>
                <span>ACCEPTED: <strong>{accepted} / {reviewed}</strong></span>
              </div>
            </div>

            <div className="port-studio-controls">
              <label className="port-field port-field-wide">
                <span>Seed Question</span>
                <input
                  type="text"
                  value={topic}
                  disabled={running}
                  onChange={(e) => setTopic(e.target.value)}
                />
              </label>

              <label className="port-field">
                <span>Engine Mode</span>
                <select
                  value={engineMode}
                  disabled={running}
                  onChange={(e) => {
                    const next = e.target.value;
                    setEngineMode(next);
                    setNotice('');
                    if (next === 'LOCAL_OLLAMA') probeOllama();
                  }}
                >
                  <option value="IN_BROWSER">IN_BROWSER (No model)</option>
                  <option value="LOCAL_OLLAMA">LOCAL_OLLAMA (Model writes notes)</option>
                  <option value="CUSTOM_API">CUSTOM_API (OpenAI-compatible)</option>
                </select>
              </label>

              <label className="port-field">
                <span>Target (1–100)</span>
                <input
                  type="number"
                  min={1}
                  max={MAX_MESSAGES}
                  value={targetLimitInput}
                  disabled={running}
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
                <select value={speedMs} disabled={running && !paused} onChange={(e) => setSpeedMs(Number(e.target.value))}>
                  <option value={80}>TURBO (80ms)</option>
                  <option value={280}>NORMAL (280ms)</option>
                  <option value={850}>DETAILED (850ms)</option>
                </select>
              </label>
            </div>

            {engineMode === 'LOCAL_OLLAMA' ? (
              <fieldset className="port-engine-extra" disabled={running}>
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
              </fieldset>
            ) : null}

            {engineMode === 'CUSTOM_API' ? (
              <fieldset className="port-engine-extra" disabled={running}>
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
              </fieldset>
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
                    JSON.stringify({ topic, acceptedNotes: acceptedNotes(messages), messages }, null, 2),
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

            {notice ? <div className="port-notice" role="status">{notice}</div> : null}
            <p className="sr-only" role="status">{status}</p>

            <div className="port-role-strip">
              <span className="port-label port-label-tight">PIPELINE:</span>
              {AGENT_ROLES.map((role) => (
                <span key={role} className={`port-role-chip ${activeRole === role ? 'is-active' : ''}`}>
                  {role}
                </span>
              ))}
            </div>

            {/* A log region would read out every message at up to 12 a second, so
                the status line above announces start, pause and finish instead. */}
            <div className="port-feed" ref={feedRef} role="region" aria-label="Agent messages" tabIndex={0}>
              {messages.length === 0 ? (
                <div className="port-feed-empty">
                  Press <strong>START_LOOP</strong> to have four agents research the seed question using this site.
                </div>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className="port-msg">
                    <div className="port-msg-meta">
                      <div className="port-msg-badges">
                        <span className="port-msg-step">#{String(m.step).padStart(3, '0')}</span>
                        <span className="port-msg-role">{m.role}</span>
                        <span className="port-msg-mode">{m.mode}</span>
                        {m.role === 'CRITIC' ? (
                          <span className={`port-msg-verdict ${m.data.accepted ? '' : 'is-rejected'}`.trim()}>
                            {m.data.accepted ? 'ACCEPTED' : 'REJECTED'}
                          </span>
                        ) : null}
                      </div>
                      <span>{formatMs(m.ms)}</span>
                    </div>
                    <div className="port-msg-output">{m.output}</div>
                    {m.refs.length ? (
                      <div className="port-msg-refs">
                        SOURCES:{' '}
                        {m.refs.map((ref, i) => (
                          <span key={ref.title}>
                            {i ? ' · ' : ''}
                            {ref.href.startsWith('/')
                              ? <Link href={ref.href} prefetch={false}>{ref.title}</Link>
                              : <a href={ref.href}>{ref.title}</a>}
                          </span>
                        ))}
                      </div>
                    ) : null}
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
