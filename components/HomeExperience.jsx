'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CopyEmail } from './ui';
import { openAssistant } from './SiteNav';

const ARCH_MODES = [
  {
    id: 'enterprise',
    tab: 'Enterprise QA',
    kicker: 'PRODUCTION VERIFICATION PIPELINE',
    title: 'Bajaj Finserv Health — Full-Stack Regression',
    status: 'CI/CD GREEN',
    nodes: [
      { label: '200+ Services', sub: 'Claims · Pre-Auth', color: '#2563eb' },
      { label: '2,000+ APIs', sub: 'Java 17 · REST Assured', color: '#7c3aed' },
      { label: '190+ Suites', sub: 'Contracts · Playwright', color: '#0891b2' },
      { label: 'Oracle SQL', sub: 'State & Data Integrity', color: '#059669' },
    ],
    metrics: [
      ['Coverage', '200+ microservices'],
      ['Contracts', '2,000+ APIs'],
      ['UI + API', 'Self-healing E2E'],
    ],
    summary:
      'Parallel, data-driven TestNG and self-healing Playwright suites verify frontend actions, API contracts, business calculations, and Oracle database records together.',
    href: '/projects/claims-api-test-framework',
    hrefLabel: 'Read framework case study →',
  },
  {
    id: 'cortex',
    tab: 'AI-Cortex',
    kicker: 'MULTI-AGENT QA ORCHESTRATION',
    title: 'AI-Cortex — Code Change to Verified Tests',
    status: 'TRACE LIVE',
    nodes: [
      { label: 'Code Diff', sub: 'Risk & Scope Scan', color: '#7c3aed' },
      { label: 'LangGraph', sub: 'Test Plan Router', color: '#2563eb' },
      { label: 'FE + BE Agents', sub: 'Coordinated Runs', color: '#0d9488' },
      { label: 'Langfuse Eval', sub: 'Traces & Review', color: '#ea580c' },
    ],
    metrics: [
      ['Orchestrator', 'LangGraph DAG'],
      ['Observability', 'Langfuse traces'],
      ['Loop Mode', '100-msg Autopilot'],
    ],
    summary:
      'Analyzes incoming code changes, plans targeted tests, coordinates specialized frontend and backend agents, and reviews outcomes with full Langfuse trace observability.',
    href: '/port',
    hrefLabel: 'Launch 100-msg Autopilot Studio →',
  },
  {
    id: 'claimlens',
    tab: 'ClaimLens RAG',
    kicker: 'GROUNDED LLM EVALUATION',
    title: 'ClaimLens — Retrieval, Citations & Abstention',
    status: '36/36 BENCH',
    nodes: [
      { label: 'Policy Query', sub: 'Health Insurance', color: '#ea580c' },
      { label: 'Hybrid Search', sub: 'BM25 + Vectors', color: '#7c3aed' },
      { label: 'Citations', sub: 'Source Evidence', color: '#2563eb' },
      { label: 'Abstain Gate', sub: 'No Hallucination', color: '#059669' },
    ],
    metrics: [
      ['Eval Set', '36 curated cases'],
      ['Checks', 'Retrieval + citation'],
      ['Safety', 'Abstention verified'],
    ],
    summary:
      'Evaluates retrieval strategies side by side, verifies every claim against exact policy evidence, and tests when the model must abstain instead of guessing.',
    href: '/lab/eval-gate',
    hrefLabel: 'Try the Eval Gate lab →',
  },
];

const IMPACT_STATS = [
  { value: '200+', label: 'Microservices Verified', sub: 'Claims, pre-auth & enrollment' },
  { value: '2,000+', label: 'Production APIs', sub: 'Java 17 · TestNG · REST Assured' },
  { value: '190+', label: 'Partner Regressions', sub: 'Contracts, calcs & Oracle DB' },
  { value: '36-Case', label: 'RAG & LLM Eval Set', sub: 'Retrieval, citations & abstention' },
];

const PRINCIPLES = [
  {
    num: '01',
    title: 'Build to break, break to prove.',
    body: 'I think like both a backend engineer and an adversary. When a feature crosses UI, API, and Oracle state, a green HTTP 200 is only the start of verification — real proof lives in contracts, edge cases, and stored rows.',
    tag: 'SYSTEMS MINDSET',
  },
  {
    num: '02',
    title: 'Determinism for APIs, grounding for LLMs.',
    body: 'Traditional services earn trust through schema assertions and reproducible suites. Agentic systems earn trust through trace-level evals, source citations, and explicit abstention gates when evidence falls short.',
    tag: 'QUALITY ARCHITECTURE',
  },
  {
    num: '03',
    title: 'Turn production reality into automated tests.',
    body: 'Hand-authored scripts lag behind real user behavior. Converting ELK logs and browser HAR journeys into repeatable, chained API tests keeps regression suites anchored to what actually runs in production.',
    tag: 'PRAGMATIC AUTOMATION',
  },
];

const SHOWCASE_FILTERS = [
  { key: 'all', label: 'All Work' },
  { key: 'ai', label: 'AI & Agents' },
  { key: 'qa', label: 'QA & Automation' },
  { key: 'systems', label: 'Systems From Scratch' },
];

const SHOWCASE_PROJECTS = [
  {
    slug: 'ai-cortex',
    category: 'ai',
    hue: 'violet',
    area: 'Multi-Agent Orchestration',
    title: 'AI-Cortex',
    desc: 'AI-assisted engineering and testing workflow that analyzes code changes, plans tests, coordinates frontend and backend agents, and reviews results with LangGraph and Langfuse.',
    flow: ['Code diff', 'LangGraph', 'FE + BE agents', 'Langfuse eval'],
    proof: 'LangGraph',
    proofLabel: 'trace-evaluated multi-agent QA',
    stack: 'LangGraph · Langfuse · Python · TypeScript',
    liveHref: '/port',
    liveLabel: 'Open Studio →',
  },
  {
    slug: 'self-healing-playwright-har',
    category: 'qa',
    hue: 'cyan',
    area: 'Web & API Automation',
    title: 'Self-Healing Playwright & HAR-to-JSON',
    desc: 'Reusable UI automation with self-healing locators paired with a browser network-capture framework that converts user journeys into dynamic, chained API regression tests.',
    flow: ['Browser UI', 'Self-heal', 'HAR capture', 'Chained API tests'],
    proof: 'FE → API',
    proofLabel: 'dynamic correlation & assertions',
    stack: 'Playwright · Java 17 · Node.js · REST Assured',
    liveHref: '/lab/json-journey',
    liveLabel: 'Live Demo →',
  },
  {
    slug: 'claimlens',
    category: 'ai',
    hue: 'orange',
    area: 'RAG & LLM Testing',
    title: 'ClaimLens',
    desc: '36-case evaluation harness built to test retrieval methods, exact policy citations, and safe abstention behavior against grounded source evidence.',
    flow: ['Policy query', 'Retrieval compare', 'Citations', 'Abstain check'],
    proof: '36 Cases',
    proofLabel: 'grounded retrieval & citation evals',
    stack: 'Python · FastAPI · RAG · PostgreSQL',
    liveHref: '/lab/eval-gate',
    liveLabel: 'Try Eval Gate →',
  },
  {
    slug: 'querylite',
    category: 'systems',
    hue: 'blue',
    area: 'Database Engine',
    title: 'QueryLite SQL Engine',
    desc: 'A relational database built from scratch with a recursive-descent parser, B+ tree indexes, cost-aware query planner, three join strategies, and undo-log transactions.',
    flow: ['SQL text', 'Parser', 'Planner', 'B+ tree / Join'],
    proof: '22,000',
    proofLabel: 'rows queried live in browser',
    stack: 'JavaScript · B+ Tree · Query Planner · node:test',
    liveHref: '/lab/querylite',
    liveLabel: 'Run SQL Live →',
  },
  {
    slug: 'raft-consensus',
    category: 'systems',
    hue: 'green',
    area: 'Distributed Systems',
    title: 'Raft Consensus Simulator',
    desc: 'Interactive Raft leader election, log replication, and majority commit simulation verified across 40 randomized crash and network-partition scenarios.',
    flow: ['Election', 'RequestVote', 'AppendEntries', 'Commit'],
    proof: '40 / 40',
    proofLabel: 'fault scenarios, zero safety bugs',
    stack: 'JavaScript · Discrete-event sim · SVG',
    liveHref: '/lab/raft',
    liveLabel: 'Crash Nodes →',
  },
  {
    slug: 'crdt-editor',
    category: 'systems',
    hue: 'rose',
    area: 'Real-Time Collaboration',
    title: 'CRDT Collaborative Editor',
    desc: 'Serverless Google-Docs-style live text collaboration powered by an RGA CRDT with Lamport IDs, tombstones, and out-of-order convergence.',
    flow: ['Edit', 'Lamport ID', 'Broadcast', 'RGA merge'],
    proof: '60 / 60',
    proofLabel: 'random offline sessions converge',
    stack: 'JavaScript · RGA CRDT · BroadcastChannel',
    liveHref: '/lab/crdt-editor',
    liveLabel: 'Edit Live →',
  },
];

function formatShortDate(iso) {
  try {
    return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });
  } catch {
    return iso;
  }
}

function FlowStrip({ nodes }) {
  return (
    <ol className="gx-flow" aria-label="Architecture flow">
      {nodes.map((node, index) => (
        <li key={node}>
          <span>{node}</span>
          {index < nodes.length - 1 ? <b aria-hidden="true">→</b> : null}
        </li>
      ))}
    </ol>
  );
}

export default function HomeExperience({ featuredPosts, person, timeline, skills }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);

  const [archId, setArchId] = useState('enterprise');
  const [projectFilter, setProjectFilter] = useState('all');
  const [skillFilter, setSkillFilter] = useState('All');

  const activeArch = useMemo(
    () => ARCH_MODES.find((m) => m.id === archId) || ARCH_MODES[0],
    [archId]
  );

  const visibleProjects = useMemo(
    () => (projectFilter === 'all' ? SHOWCASE_PROJECTS : SHOWCASE_PROJECTS.filter((p) => p.category === projectFilter)),
    [projectFilter]
  );

  const skillTabs = useMemo(() => ['All', ...skills.map((s) => s.group)], [skills]);

  const visibleSkills = useMemo(
    () => (skillFilter === 'All' ? skills : skills.filter((s) => s.group === skillFilter)),
    [skillFilter, skills]
  );

  const workTimeline = useMemo(() => timeline.filter((t) => !t.title.startsWith('B.E.')), [timeline]);
  const educationEntry = useMemo(() => timeline.find((t) => t.title.startsWith('B.E.')), [timeline]);

  // Subtle interactive constellation field + pointer spotlight
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = rootRef.current;
    if (!canvas || !host) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const resolveDark = () => {
      const t = document.documentElement.dataset.theme;
      if (t === 'dark') return true;
      if (t === 'light') return false;
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    };

    let isDark = resolveDark();
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = Math.min(window.innerHeight * 1.15, 1000));
    let pointerX = width * 0.65;
    let pointerY = height * 0.35;
    let raf = 0;

    const nodes = Array.from({ length: 46 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      r: 1.4 + (i % 3) * 0.7,
    }));

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = Math.min(window.innerHeight * 1.15, 1000);
    };

    const onMove = (e) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      host.style.setProperty('--mx', `${e.clientX}px`);
      host.style.setProperty('--my', `${e.clientY}px`);
    };

    const observer = new MutationObserver(() => {
      isDark = resolveDark();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      const dotColor = isDark ? 'rgba(96, 165, 250, 0.55)' : 'rgba(37, 99, 235, 0.32)';
      const lineBase = isDark ? [125, 211, 252] : [37, 99, 235];

      for (const n of nodes) {
        if (!reduced) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0 || n.x > width) n.vx *= -1;
          if (n.y < 0 || n.y > height) n.vy *= -1;
        }
      }

      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        const distPointer = Math.hypot(a.x - pointerX, a.y - pointerY);
        if (distPointer < 190) {
          const alpha = (1 - distPointer / 190) * (isDark ? 0.24 : 0.14);
          ctx.strokeStyle = `rgba(${lineBase[0]}, ${lineBase[1]}, ${lineBase[2]}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(pointerX, pointerY);
          ctx.stroke();
        }
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 135) {
            const alpha = (1 - d / 135) * (isDark ? 0.14 : 0.08);
            ctx.strokeStyle = `rgba(${lineBase[0]}, ${lineBase[1]}, ${lineBase[2]}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduced) raf = window.requestAnimationFrame(tick);
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('mousemove', onMove, { passive: true });
    raf = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mousemove', onMove);
      observer.disconnect();
    };
  }, []);

  return (
    <main id="main" ref={rootRef} className="gx-home">
      <div className="gx-spotlight" aria-hidden="true" />
      <canvas ref={canvasRef} className="gx-canvas" aria-hidden="true" />

      <div className="gx-shell">
        {/* HERO */}
        <header className="gx-hero">
          <div className="gx-hero-copy">
            <p className="gx-status">
              <span className="gx-status-dot" aria-hidden="true" />
              PUNE, INDIA · SDET @ BAJAJ FINSERV HEALTH · 200+ MICROSERVICES
            </p>

            <h1 className="gx-display">
              Prove the system.
              <br />
              <span className="gx-gradient-text">Ship without fear.</span>
            </h1>

            <p className="gx-identity">
              <strong>{person.name}</strong> — {person.role}
            </p>

            <p className="gx-summary">
              SDET with full-stack development and test automation experience across enterprise insurance systems.
              I build reusable frontend, backend and database test frameworks, self-healing Playwright automation,
              and multi-agent AI evaluation workflows.
            </p>

            <div className="gx-cta-row">
              <a href="#work" className="gx-btn gx-btn-primary">Explore Work ↓</a>
              <Link href="/port" className="gx-btn gx-btn-accent">AI-Cortex Studio →</Link>
              <button type="button" className="gx-btn gx-btn-ghost" onClick={openAssistant}>
                Ask My Portfolio <kbd>⌘K</kbd>
              </button>
              <a href={person.resume} className="gx-btn gx-btn-ghost" download>
                Download Résumé ↓
              </a>
            </div>
          </div>

          {/* Interactive 3-Mode Live System Architecture Console */}
          <aside className="gx-console" aria-label="Interactive system architecture preview">
            <div className="gx-console-top">
              <div className="gx-console-tabs" role="tablist" aria-label="Architecture mode">
                {ARCH_MODES.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    role="tab"
                    aria-selected={mode.id === archId}
                    className={`gx-tab ${mode.id === archId ? 'is-active' : ''}`}
                    onClick={() => setArchId(mode.id)}
                  >
                    {mode.tab}
                  </button>
                ))}
              </div>
              <span className="gx-live-badge">{activeArch.status}</span>
            </div>

            <div className="gx-console-body" role="tabpanel">
              <p className="gx-kicker">{activeArch.kicker}</p>
              <h2 className="gx-console-title">{activeArch.title}</h2>

              <svg
                className="gx-schematic"
                viewBox="0 0 420 128"
                role="img"
                aria-label={`${activeArch.title} signal flow`}
              >
                <defs>
                  <linearGradient id="gxSignalGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#3b82f6" />
                    <stop offset="50%" stopColor="#8b5cf6" />
                    <stop offset="100%" stopColor="#10b981" />
                  </linearGradient>
                </defs>
                {/* Connecting paths */}
                <path
                  d="M 52 54 C 95 54, 108 54, 152 54 C 195 54, 212 54, 258 54 C 300 54, 318 54, 368 54"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.16"
                  strokeWidth="2"
                />
                <path
                  className="gx-signal-line"
                  d="M 52 54 L 368 54"
                  fill="none"
                  stroke="url(#gxSignalGrad)"
                  strokeWidth="2.4"
                  strokeDasharray="10 12"
                />
                {activeArch.nodes.map((node, i) => {
                  const x = 52 + i * 105;
                  return (
                    <g key={node.label}>
                      <circle cx={x} cy="54" r="18" fill={node.color} fillOpacity="0.14" />
                      <circle cx={x} cy="54" r="8" fill={node.color} />
                      <text x={x} y="92" textAnchor="middle" className="gx-svg-label">
                        {node.label}
                      </text>
                      <text x={x} y="109" textAnchor="middle" className="gx-svg-sub">
                        {node.sub}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <p className="gx-console-desc">{activeArch.summary}</p>

              <div className="gx-console-metrics">
                {activeArch.metrics.map(([k, v]) => (
                  <div key={k}>
                    <span>{k}</span>
                    <strong>{v}</strong>
                  </div>
                ))}
              </div>

              <div className="gx-console-foot">
                <Link href={activeArch.href} className="gx-link">
                  {activeArch.hrefLabel}
                </Link>
              </div>
            </div>
          </aside>
        </header>

        {/* SECTION 01: SCALE PROOF */}
        <section className="gx-section" aria-labelledby="impact-heading">
          <div className="gx-sec-head">
            <div>
              <p className="gx-kicker">01 / ENTERPRISE SCALE</p>
              <h2 id="impact-heading">Proof measured in systems, not slogans.</h2>
            </div>
            <p className="gx-sec-note">Bajaj Finserv Health Limited · Insurance claims, pre-auth &amp; partner integrations</p>
          </div>

          <div className="gx-metrics-grid">
            {IMPACT_STATS.map((stat) => (
              <div className="gx-metric-card" key={stat.label}>
                <strong>{stat.value}</strong>
                <span className="gx-metric-title">{stat.label}</span>
                <span className="gx-metric-sub">{stat.sub}</span>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 02: FOR READERS & THINKERS */}
        <section className="gx-section" aria-labelledby="principles-heading">
          <div className="gx-sec-head">
            <div>
              <p className="gx-kicker">02 / ENGINEERING PHILOSOPHY</p>
              <h2 id="principles-heading">Built for readers and thinkers.</h2>
            </div>
            <p className="gx-sec-note">How I reason about software quality, reliability &amp; AI systems</p>
          </div>

          <div className="gx-principles-grid">
            {PRINCIPLES.map((item) => (
              <article className="gx-principle" key={item.num}>
                <div className="gx-principle-top">
                  <span className="gx-pnum">{item.num}</span>
                  <span className="gx-ptag">{item.tag}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* SECTION 03: FLAGSHIP BENTO SHOWCASE */}
        <section id="work" className="gx-section" aria-labelledby="work-heading">
          <div className="gx-sec-head gx-sec-head-wrap">
            <div>
              <p className="gx-kicker">03 / FLAGSHIP ENGINEERING</p>
              <h2 id="work-heading">Systems built &amp; verified end to end.</h2>
            </div>
            <div className="gx-filter-row" role="group" aria-label="Filter projects">
              {SHOWCASE_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`gx-pill-btn ${projectFilter === f.key ? 'is-active' : ''}`}
                  onClick={() => setProjectFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="gx-bento">
            {visibleProjects.map((project) => (
              <article className={`gx-card gx-hue-${project.hue}`} key={project.slug}>
                <div className="gx-card-top">
                  <span className="gx-kicker gx-kicker-tight">{project.area}</span>
                  <span className="gx-proof-chip">{project.proof}</span>
                </div>
                <h3>{project.title}</h3>
                <p className="gx-card-desc">{project.desc}</p>
                <FlowStrip nodes={project.flow} />
                <p className="gx-proof-caption">{project.proofLabel}</p>
                <div className="gx-card-foot">
                  <span className="gx-stack">{project.stack}</span>
                  <div className="gx-card-links">
                    <Link href={`/projects/${project.slug}`} className="gx-link">Details</Link>
                    <Link href={project.liveHref} className="gx-link gx-link-strong">{project.liveLabel}</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="gx-inline-cta">
            <Link href="/projects" className="gx-link">View all projects &amp; architectures →</Link>
            <Link href="/lab" className="gx-link">Explore 20+ interactive labs &amp; games →</Link>
          </div>
        </section>

        {/* SECTION 04: FOR READERS — ESSAYS */}
        <section className="gx-section" aria-labelledby="writing-heading">
          <div className="gx-sec-head">
            <div>
              <p className="gx-kicker">04 / FOR READERS</p>
              <h2 id="writing-heading">Essays &amp; engineering notes.</h2>
            </div>
            <Link href="/writing" className="gx-link">All writing →</Link>
          </div>

          <div className="gx-essays">
            {featuredPosts.map((post) => (
              <Link href={`/blog/${post.slug}`} className="gx-essay" key={post.slug}>
                <div className="gx-essay-meta">
                  <time dateTime={post.date}>{formatShortDate(post.date)}</time>
                  <span>·</span>
                  <span>{post.readingMinutes} min read</span>
                </div>
                <h3>{post.title}</h3>
                <p>{post.summary}</p>
                <div className="gx-essay-tags">
                  {(post.tags || []).slice(0, 3).map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* SECTION 05: EXPERIENCE & EDUCATION */}
        <section className="gx-section" aria-labelledby="exp-heading">
          <div className="gx-sec-head">
            <div>
              <p className="gx-kicker">05 / CAREER &amp; EDUCATION</p>
              <h2 id="exp-heading">The path so far.</h2>
            </div>
            <Link href="/about" className="gx-link">Full résumé view →</Link>
          </div>

          <div className="gx-exp-layout">
            <ol className="gx-timeline">
              {workTimeline.map((entry, idx) => (
                <li key={`${entry.title}-${entry.when}`} className={idx === 0 ? 'is-current' : ''}>
                  <div className="gx-tl-meta">
                    <time>{entry.when}</time>
                    {idx === 0 ? <span className="gx-current-badge">CURRENT</span> : null}
                  </div>
                  <h3>{entry.title}</h3>
                  <p className="gx-tl-org">{entry.where}</p>
                  <ul>
                    {entry.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>

            {educationEntry ? (
              <aside className="gx-edu-card">
                <p className="gx-kicker">EDUCATION</p>
                <h3>{educationEntry.title}</h3>
                <p className="gx-tl-org">{educationEntry.where}</p>
                <div className="gx-cgpa">
                  <strong>8.96</strong>
                  <span>/ 10 CGPA · {educationEntry.when}</span>
                </div>
                <p className="gx-edu-note">
                  Honours project: <em>Wildlife Conservation and Analysis Using Machine Learning</em> (copyright-registered).
                </p>
                <div className="gx-edu-links">
                  <Link href="/projects/wildlife-conservation" className="gx-link">View honours project →</Link>
                  <a href={person.resume} className="gx-link" download>Download full PDF résumé ↓</a>
                </div>
              </aside>
            ) : null}
          </div>
        </section>

        {/* SECTION 06: INTERACTIVE TOOLKIT */}
        <section className="gx-section" aria-labelledby="skills-heading">
          <div className="gx-sec-head gx-sec-head-wrap">
            <div>
              <p className="gx-kicker">06 / TECHNICAL TOOLKIT</p>
              <h2 id="skills-heading">Stack built across QA, backend &amp; AI.</h2>
            </div>
            <div className="gx-filter-row" role="group" aria-label="Filter skills">
              {skillTabs.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={`gx-pill-btn ${skillFilter === tab ? 'is-active' : ''}`}
                  onClick={() => setSkillFilter(tab)}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="gx-skills-grid">
            {visibleSkills.map((group) => (
              <div className="gx-skill-card" key={group.group}>
                <h3>{group.group}</h3>
                <div className="gx-chip-wrap">
                  {group.items.map((item) => (
                    <span className="gx-skill-chip" key={item}>
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 07: CONTACT & PORTALS */}
        <section className="gx-contact" id="contact" aria-labelledby="contact-heading">
          <p className="gx-kicker">07 / CONNECT</p>
          <h2 id="contact-heading">Let’s build reliable software together.</h2>
          <p className="gx-contact-sub">
            Open to SDET, AI evaluation, multi-agent QA, and backend automation conversations.
          </p>

          <div className="gx-contact-actions">
            <a href={`mailto:${person.email}`} className="gx-btn gx-btn-primary">
              {person.email} ↗
            </a>
            <CopyEmail email={person.email} className="gx-btn gx-btn-ghost">
              Copy Email
            </CopyEmail>
            <a href={`tel:${person.phone.replace(/\s+/g, '')}`} className="gx-btn gx-btn-ghost">
              {person.phone}
            </a>
            <a href={person.github} target="_blank" rel="noopener noreferrer" className="gx-btn gx-btn-ghost">
              GitHub ↗
            </a>
          </div>

          <div className="gx-portal-links">
            <Link href="/port">Antigravity Studio</Link>
            <Link href="/lab">Interactive Lab</Link>
            <Link href="/projects">All Projects</Link>
            <Link href="/writing">Essays</Link>
            <Link href="/ask">Ask My Portfolio</Link>
            <Link href="/about">About &amp; Timeline</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
