'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CopyEmail } from './ui';
import { openAssistant } from './SiteNav';

const SECTION_LINKS = [
  { href: '#architecture', label: '01 Architecture' },
  { href: '#experience', label: '02 Experience' },
  { href: '#projects', label: '03 Projects' },
  { href: '#skills', label: '04 Skills' },
  { href: '#principles', label: '05 Principles' },
  { href: '#writing', label: '06 Writing' },
  { href: '#education', label: '07 Education' },
  { href: '#contact', label: '08 Contact' },
];

const IMPACT_METRICS = [
  {
    value: '200+',
    label: 'Microservices Covered',
    detail: 'Claims, pre-authorization, enrollment & insurer integrations',
  },
  {
    value: '2,000+',
    label: 'Production APIs',
    detail: 'Automated via Java 17, TestNG & REST Assured',
  },
  {
    value: '190+',
    label: 'Partner Regression Cases',
    detail: 'Contracts, business calculations & Oracle DB checks',
  },
  {
    value: '36-Case',
    label: 'RAG & LLM Eval Suite',
    detail: 'Retrieval quality, citations & safe abstention checks',
  },
];

const ARCH_MODES = [
  {
    id: 'enterprise',
    tab: 'Enterprise QA Grid',
    kicker: 'PRODUCTION VERIFICATION PIPELINE',
    title: 'Bajaj Finserv Health — Full-Stack Regression Architecture',
    status: 'CI/CD Automated',
    stages: [
      {
        num: '01',
        title: 'UI & API Ingestion',
        sub: '200+ microservices across claims, pre-authorization, and enrollment workflows.',
      },
      {
        num: '02',
        title: 'Execution Layer',
        sub: 'Parallel Java 17, TestNG, REST Assured, and self-healing Playwright suites.',
      },
      {
        num: '03',
        title: 'Contract & Logic Checks',
        sub: '190+ partner regression cases validating schemas, calculations, and errors.',
      },
      {
        num: '04',
        title: 'Data Integrity Gate',
        sub: 'Oracle SQL verification, network traces, logs, and release sign-off checks.',
      },
    ],
    specs: [
      ['Primary Frameworks', 'Java 17 · TestNG · REST Assured · Playwright'],
      ['Verification Scope', 'Frontend UI · REST Contracts · Oracle Records'],
      ['Release Cadence', 'Parallel CI/CD regression & UAT support'],
    ],
    summary:
      'A unified verification pipeline that validates user interface actions, backend API contracts, business calculations, and stored Oracle database records in parallel across every release cycle.',
    href: '/projects/claims-api-test-framework',
    hrefLabel: 'Read Framework Case Study →',
  },
  {
    id: 'cortex',
    tab: 'AI-Cortex Multi-Agent QA',
    kicker: 'AGENTIC ENGINEERING WORKFLOW',
    title: 'AI-Cortex — Code Change to Trace-Verified Tests',
    status: 'LangGraph + Langfuse',
    stages: [
      {
        num: '01',
        title: 'Change Analysis',
        sub: 'Inspects incoming code diffs to identify impacted UI, API, and data paths.',
      },
      {
        num: '02',
        title: 'Test Plan Routing',
        sub: 'LangGraph orchestrator produces a structured, risk-prioritized execution plan.',
      },
      {
        num: '03',
        title: 'Coordinated Agents',
        sub: 'Frontend and backend agents execute checks under bounded retry policies.',
      },
      {
        num: '04',
        title: 'Trace Evaluation',
        sub: 'Langfuse records every step, latency, and result for disciplined review.',
      },
    ],
    specs: [
      ['Orchestration', 'LangGraph state-machine workflows'],
      ['Observability', 'Langfuse traces & evaluation scoring'],
      ['Interactive Demo', '100-message automated studio (/port)'],
    ],
    summary:
      'An AI-assisted engineering and testing workflow designed to analyze code changes, plan targeted tests, coordinate specialized frontend and backend agents, and review test results objectively.',
    href: '/port',
    hrefLabel: 'Open AI-Cortex Autopilot Studio →',
  },
  {
    id: 'claimlens',
    tab: 'ClaimLens RAG Eval',
    kicker: 'GROUNDED LLM EVALUATION',
    title: 'ClaimLens — Retrieval, Citation & Abstention Harness',
    status: '36-Case Benchmark',
    stages: [
      {
        num: '01',
        title: 'Policy Query Set',
        sub: '36 curated evaluation prompts spanning answerable and unanswerable cases.',
      },
      {
        num: '02',
        title: 'Retrieval Comparison',
        sub: 'Evaluates retrieval methods side by side to isolate recall and precision.',
      },
      {
        num: '03',
        title: 'Citation Verification',
        sub: 'Checks that every factual claim maps directly to source policy evidence.',
      },
      {
        num: '04',
        title: 'Abstention Gate',
        sub: 'Confirms the model declines cleanly when retrieved evidence is insufficient.',
      },
    ],
    specs: [
      ['Evaluation Dataset', '36 structured test & abstention cases'],
      ['Core Method', 'Source-evidence grounding & comparison'],
      ['Interactive Lab', 'Try live threshold testing (/lab/eval-gate)'],
    ],
    summary:
      'A disciplined evaluation framework built to verify retrieval relevance, exact policy citations, and safe abstention behavior so language models remain accountable to their source documents.',
    href: '/lab/eval-gate',
    hrefLabel: 'Open Evaluation Gate Lab →',
  },
];

const PROJECT_FILTERS = [
  { key: 'all', label: 'All Projects' },
  { key: 'ai', label: 'AI & Agents' },
  { key: 'qa', label: 'QA & Automation' },
  { key: 'systems', label: 'Systems From Scratch' },
];

const PROJECTS = [
  {
    slug: 'tinyllm-inference-engine',
    category: 'ai',
    area: 'LLM Inference',
    metric: '4.1–4.5x Batched',
    title: 'TinyLLM Inference Engine',
    summary:
      'An LLM serving engine written from scratch: a 1.8M-parameter GPT with hand-written attention, a per-sequence KV cache, continuous batching, and an OpenAI-style API that streams tokens.',
    flow: ['Prompt', 'Prefill', 'Batched decode', 'SSE stream'],
    stack: 'PyTorch · FastAPI · KV Cache',
  },
  {
    slug: 'neuralnet-from-scratch',
    category: 'ai',
    area: 'Deep Learning',
    metric: 'Gradients to 1.3e-9',
    title: 'NeuralNet From Scratch',
    summary:
      'MLP, RNN, and LSTM networks in plain NumPy with hand-derived backpropagation through time and Adam. Every gradient is checked against finite differences.',
    flow: ['Input', 'Forward', 'Loss', 'Backprop'],
    stack: 'NumPy · FastAPI · LSTM',
  },
  {
    slug: 'rl-agent-lab',
    category: 'ai',
    area: 'Reinforcement Learning',
    metric: '500 on 100/100',
    title: 'RL Agent Lab',
    summary:
      'Q-learning, Double DQN, and REINFORCE agents without an ML framework. The DQN checkpoint scores the maximum return on all 100 held-out CartPole episodes.',
    flow: ['State', 'Policy', 'Action', 'Reward'],
    stack: 'NumPy · FastAPI · SSE',
  },
  {
    slug: 'ai-cortex',
    category: 'ai',
    area: 'Multi-Agent Orchestration',
    metric: 'LangGraph · Langfuse',
    title: 'AI-Cortex',
    summary:
      'An AI-assisted engineering and testing workflow that analyzes code changes, plans tests, coordinates frontend and backend agents, and reviews results with full Langfuse trace evaluation.',
    flow: ['Code diff', 'Test plan', 'FE + BE agents', 'Langfuse review'],
    stack: 'LangGraph · Langfuse · Python · TypeScript',
    liveHref: '/port',
    liveLabel: 'Open Studio →',
  },
  {
    slug: 'self-healing-playwright-har',
    category: 'qa',
    area: 'Web & API Automation',
    metric: 'UI → Chained API',
    title: 'Self-Healing Playwright & HAR-to-JSON',
    summary:
      'Reusable UI automation with self-healing strategies paired with a browser network-capture framework that converts user journeys into repeatable API tests with dynamic values, chained requests, and assertions.',
    flow: ['User journey', 'Self-heal locator', 'HAR capture', 'Chained API suite'],
    stack: 'Playwright · Java 17 · Node.js · REST Assured',
    liveHref: '/lab/json-journey',
    liveLabel: 'Live Demo →',
  },
  {
    slug: 'claimlens',
    category: 'ai',
    area: 'RAG & LLM Testing',
    metric: '36-Case Eval Set',
    title: 'ClaimLens',
    summary:
      'Hybrid BM25 and pgvector retrieval over 94 health-policy clauses, with cited verdicts and a 36-case evaluation set that also tests when the model should abstain.',
    flow: ['Policy query', 'Retrieval compare', 'Source citation', 'Abstention check'],
    stack: 'Python · FastAPI · Supabase pgvector',
    liveHref: '/lab/eval-gate',
    liveLabel: 'Eval Gate Lab →',
  },
  {
    slug: 'querylite',
    category: 'systems',
    area: 'Database Engine',
    metric: '22,000 Rows Live',
    title: 'QueryLite SQL Engine',
    summary:
      'A relational database engine implemented from scratch featuring a recursive-descent SQL parser, B+ tree indexes, a cost-aware query planner, three join algorithms, and undo-log transactions.',
    flow: ['SQL text', 'Parser', 'Planner', 'B+ tree / Join'],
    stack: 'JavaScript · B+ Tree · Query Planner · node:test',
    liveHref: '/lab/querylite',
    liveLabel: 'Run SQL Live →',
  },
  {
    slug: 'raft-consensus',
    category: 'systems',
    area: 'Distributed Systems',
    metric: '40/40 Fault Runs',
    title: 'Raft Consensus Simulator',
    summary:
      'An interactive implementation of leader election, log replication, and majority commit rules verified across 40 randomized crash, restart, and network-partition scenarios with zero safety violations.',
    flow: ['Election', 'RequestVote', 'AppendEntries', 'Commit'],
    stack: 'JavaScript · Discrete-Event Sim · SVG',
    liveHref: '/lab/raft',
    liveLabel: 'Open Simulator →',
  },
  {
    slug: 'crdt-editor',
    category: 'systems',
    area: 'Real-Time Collaboration',
    metric: '60/60 Converge',
    title: 'CRDT Collaborative Editor',
    summary:
      'A serverless collaborative text editor powered by an RGA CRDT with Lamport identifiers and tombstones, guaranteeing identical convergence across browser tabs even after offline, reordered edits.',
    flow: ['Keystroke', 'Lamport ID', 'Broadcast', 'RGA merge'],
    stack: 'JavaScript · RGA CRDT · BroadcastChannel',
    liveHref: '/lab/crdt-editor',
    liveLabel: 'Open Editor →',
  },
];

const PRINCIPLES = [
  {
    num: '01',
    title: 'Build the system to prove the system.',
    body: 'Strong quality engineering requires thinking like both a builder and an adversary. When a workflow spans a user interface, multiple microservices, and an Oracle database, a successful HTTP status code is only the starting point — confidence comes from verifying contracts, business rules, and persisted state together.',
  },
  {
    num: '02',
    title: 'Determinism for APIs, grounding for LLMs.',
    body: 'Conventional software earns trust through schema validation, deterministic assertions, and reproducible CI/CD runs. AI-assisted and agentic workflows require a parallel discipline: trace observability, citation verification against source evidence, and explicit abstention checks when context is insufficient.',
  },
  {
    num: '03',
    title: 'Anchor automation to production reality.',
    body: 'Hand-maintained scripts quickly drift from real usage. Transforming ELK request logs and captured browser HAR journeys into repeatable, parameterized API suites keeps regression coverage aligned with actual customer and partner traffic.',
  },
];

function formatDateLabel(iso) {
  try {
    return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });
  } catch {
    return iso;
  }
}

export default function HomeExperience({
  featuredPosts,
  person,
  timeline,
  skills,
  certificates,
}) {
  const [archId, setArchId] = useState('enterprise');
  const [projectFilter, setProjectFilter] = useState('all');
  const [skillFilter, setSkillFilter] = useState('All');

  const activeArch = useMemo(
    () => ARCH_MODES.find((m) => m.id === archId) || ARCH_MODES[0],
    [archId]
  );

  const visibleProjects = useMemo(
    () => (projectFilter === 'all' ? PROJECTS : PROJECTS.filter((p) => p.category === projectFilter)),
    [projectFilter]
  );

  const skillTabs = useMemo(() => ['All', ...skills.map((s) => s.group)], [skills]);

  const visibleSkills = useMemo(
    () => (skillFilter === 'All' ? skills : skills.filter((s) => s.group === skillFilter)),
    [skillFilter, skills]
  );

  const workHistory = useMemo(
    () => timeline.filter((entry) => !entry.title.startsWith('B.E.')),
    [timeline]
  );

  const educationEntry = useMemo(
    () => timeline.find((entry) => entry.title.startsWith('B.E.')),
    [timeline]
  );

  const handleArchKeyDown = (event, currentIndex) => {
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % ARCH_MODES.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + ARCH_MODES.length) % ARCH_MODES.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = ARCH_MODES.length - 1;
    else return;

    event.preventDefault();
    const nextMode = ARCH_MODES[nextIndex];
    setArchId(nextMode.id);
    document.getElementById(`arch-tab-${nextMode.id}`)?.focus();
  };

  return (
    <main id="main" className="gx-home">
      <div className="gx-shell">
        {/* FORMAL EXECUTIVE HEADER */}
        <header className="gx-hero" id="overview">
          <div className="gx-hero-eyebrow">
            <span className="gx-status-dot" aria-hidden="true" />
            <span>{person.role} · {person.city}, {person.country}</span>
          </div>

          <h1 className="gx-title">{person.name}</h1>

          <p className="gx-subtitle">
            {person.headline}
          </p>

          <p className="gx-opening">
            I have spent 2+ years on health-insurance claims platforms, building the automation that
            covers 200+ microservices and 2,000+ APIs. Now I also build AI systems from first
            principles: transformer inference with KV caching and continuous batching, neural
            networks with hand-written backprop, reinforcement-learning agents, and RAG that cites
            its sources.
          </p>

          <dl className="gx-credentials">
            <div>
              <dt>Current Role</dt>
              <dd>Associate SDET, Bajaj Finserv Health Limited (Mar 2025 – Present)</dd>
            </div>
            <div>
              <dt>Education</dt>
              <dd>B.E. Computer Engineering, PCCOER Pune (CGPA: 8.96/10)</dd>
            </div>
            <div>
              <dt>Direct Contact</dt>
              <dd>
                <a href={`mailto:${person.email}`}>{person.email}</a>
                {' · '}
                <a href={`tel:${person.phone.replace(/\s+/g, '')}`}>{person.phone}</a>
              </dd>
            </div>
          </dl>

          <div className="gx-actions">
            <a href={person.resume} className="gx-btn gx-btn-primary" download>
              Download Résumé (PDF)
            </a>
            <a href="#projects" className="gx-btn">
              Explore Projects
            </a>
            <Link href="/port" className="gx-btn gx-btn-accent">
              AI-Cortex Studio
            </Link>
            <button type="button" className="gx-btn" onClick={openAssistant}>
              Ask My Portfolio <kbd>⌘K</kbd>
            </button>
            <a
              href={person.github}
              target="_blank"
              rel="noopener noreferrer"
              className="gx-btn"
            >
              GitHub ↗
            </a>
          </div>

          {/* 4-COLUMN KEY METRICS STRIP */}
          <div className="gx-metrics" aria-label="Enterprise engineering metrics">
            {IMPACT_METRICS.map((item) => (
              <div className="gx-metric" key={item.label}>
                <strong>{item.value}</strong>
                <span className="gx-metric-label">{item.label}</span>
                <span className="gx-metric-detail">{item.detail}</span>
              </div>
            ))}
          </div>
        </header>

        {/* SEQUENTIAL SECTION JUMP BAR */}
        <nav className="gx-jumpbar" aria-label="Page sections">
          {SECTION_LINKS.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>

        {/* 01 / CORE SYSTEM ARCHITECTURE */}
        <section id="architecture" className="gx-section" aria-labelledby="arch-heading">
          <div className="gx-section-head">
            <p className="gx-sec-index">01 / Core System Architecture</p>
            <h2 id="arch-heading">Structured Blueprints of Systems I Build and Verify</h2>
            <p className="gx-sec-desc">
              Select a blueprint below to inspect the sequential flow across enterprise API testing,
              multi-agent orchestration, and grounded retrieval evaluation.
            </p>
          </div>

          <div className="gx-arch-panel">
            <div className="gx-arch-bar">
              <div className="gx-tablist" role="tablist" aria-label="Architecture blueprints">
                {ARCH_MODES.map((mode, index) => {
                  const selected = mode.id === archId;
                  return (
                    <button
                      key={mode.id}
                      id={`arch-tab-${mode.id}`}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-controls="arch-tabpanel"
                      tabIndex={selected ? 0 : -1}
                      className={`gx-tab ${selected ? 'is-active' : ''}`}
                      onClick={() => setArchId(mode.id)}
                      onKeyDown={(e) => handleArchKeyDown(e, index)}
                    >
                      {mode.tab}
                    </button>
                  );
                })}
              </div>
              <span className="gx-status-badge">{activeArch.status}</span>
            </div>

            <div
              id="arch-tabpanel"
              className="gx-arch-body"
              role="tabpanel"
              aria-labelledby={`arch-tab-${activeArch.id}`}
            >
              <p className="gx-small-kicker">{activeArch.kicker}</p>
              <h3>{activeArch.title}</h3>

              <ol className="gx-stage-grid" aria-label="Sequential architecture stages">
                {activeArch.stages.map((stage) => (
                  <li className="gx-stage" key={stage.num}>
                    <span className="gx-stage-num">STAGE {stage.num}</span>
                    <strong>{stage.title}</strong>
                    <p>{stage.sub}</p>
                  </li>
                ))}
              </ol>

              <p className="gx-arch-summary">{activeArch.summary}</p>

              <dl className="gx-spec-row">
                {activeArch.specs.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>

              <div className="gx-arch-foot">
                <Link href={activeArch.href} className="gx-link">
                  {activeArch.hrefLabel}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 02 / PROFESSIONAL EXPERIENCE */}
        <section id="experience" className="gx-section" aria-labelledby="exp-heading">
          <div className="gx-section-head">
            <p className="gx-sec-index">02 / Professional Experience</p>
            <h2 id="exp-heading">Chronological Career Summary</h2>
            <p className="gx-sec-desc">
              Enterprise insurance test automation, microservice log-to-test tooling, and backend API development.
            </p>
          </div>

          <div className="gx-exp-list">
            {workHistory.map((role, index) => (
              <article className={`gx-exp-card ${index === 0 ? 'is-current' : ''}`} key={`${role.title}-${role.when}`}>
                <div className="gx-exp-head">
                  <div>
                    <div className="gx-exp-title-row">
                      <h3>{role.title}</h3>
                      {index === 0 ? <span className="gx-current-pill">Current</span> : null}
                    </div>
                    <p className="gx-exp-org">{role.where}</p>
                  </div>
                  <time className="gx-exp-time">{role.when}</time>
                </div>
                <ul className="gx-bullets">
                  {role.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        {/* 03 / SELECTED ENGINEERING PROJECTS */}
        <section id="projects" className="gx-section" aria-labelledby="proj-heading">
          <div className="gx-section-head gx-section-head-split">
            <div>
              <p className="gx-sec-index">03 / Selected Engineering Projects</p>
              <h2 id="proj-heading">Flagship Systems &amp; Interactive Implementations</h2>
              <p className="gx-sec-desc">
                Filter projects by focus area. Each card links to its write-up, and to a live demo where there is one.
              </p>
            </div>
            <div className="gx-filters" role="group" aria-label="Filter projects by category">
              {PROJECT_FILTERS.map((filter) => (
                <button
                  key={filter.key}
                  type="button"
                  aria-pressed={projectFilter === filter.key}
                  className={`gx-filter-btn ${projectFilter === filter.key ? 'is-active' : ''}`}
                  onClick={() => setProjectFilter(filter.key)}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          <div className="gx-project-grid">
            {visibleProjects.map((project) => (
              <article className="gx-proj-card" key={project.slug}>
                <div className="gx-proj-top">
                  <span className="gx-small-kicker">{project.area}</span>
                  <span className="gx-metric-pill">{project.metric}</span>
                </div>
                <h3>{project.title}</h3>
                <p className="gx-proj-summary">{project.summary}</p>
                <ol className="gx-chip-flow" aria-label="Workflow">
                  {project.flow.map((step, i) => (
                    <li key={step}>
                      <span>{step}</span>
                      {i < project.flow.length - 1 ? <b aria-hidden="true">→</b> : null}
                    </li>
                  ))}
                </ol>
                <div className="gx-proj-foot">
                  <span className="gx-proj-stack">{project.stack}</span>
                  <div className="gx-proj-links">
                    <Link href={`/projects/${project.slug}`} className="gx-link">
                      Case Study
                    </Link>
                    {project.liveHref ? (
                      <Link href={project.liveHref} className="gx-link">
                        {project.liveLabel}
                      </Link>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="gx-more-row">
            <Link href="/projects" className="gx-link">View All Projects →</Link>
            <Link href="/lab" className="gx-link">Explore Interactive Lab &amp; Games →</Link>
          </div>
        </section>

        {/* 04 / TECHNICAL SKILLS MATRIX */}
        <section id="skills" className="gx-section" aria-labelledby="skills-heading">
          <div className="gx-section-head gx-section-head-split">
            <div>
              <p className="gx-sec-index">04 / Technical Skills Matrix</p>
              <h2 id="skills-heading">Tools, Languages &amp; Engineering Domains</h2>
              <p className="gx-sec-desc">
                Organized cleanly according to my résumé across QA, backend engineering, databases, and AI systems.
              </p>
            </div>
            <div className="gx-filters" role="group" aria-label="Filter skills by group">
              {skillTabs.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  aria-pressed={skillFilter === tab}
                  className={`gx-filter-btn ${skillFilter === tab ? 'is-active' : ''}`}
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
                <ul className="gx-tag-list">
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* 05 / ENGINEERING PRINCIPLES */}
        <section id="principles" className="gx-section" aria-labelledby="prin-heading">
          <div className="gx-section-head">
            <p className="gx-sec-index">05 / Engineering Principles</p>
            <h2 id="prin-heading">For Readers &amp; Thinkers</h2>
            <p className="gx-sec-desc">
              Three guiding perspectives that shape how I design automation frameworks and evaluate intelligent systems.
            </p>
          </div>

          <div className="gx-principles">
            {PRINCIPLES.map((item) => (
              <article className="gx-principle-card" key={item.num}>
                <span className="gx-prin-num">{item.num}</span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 06 / SELECTED WRITING */}
        <section id="writing" className="gx-section" aria-labelledby="write-heading">
          <div className="gx-section-head gx-section-head-split">
            <div>
              <p className="gx-sec-index">06 / Selected Writing</p>
              <h2 id="write-heading">Essays &amp; Engineering Notes</h2>
              <p className="gx-sec-desc">
                Practical essays on LLM evaluation, agent orchestration, API architecture, and software reliability.
              </p>
            </div>
            <Link href="/writing" className="gx-link">Read All Essays →</Link>
          </div>

          <div className="gx-writing-grid">
            {featuredPosts.map((post) => (
              <Link href={`/blog/${post.slug}`} className="gx-post-card" key={post.slug}>
                <div className="gx-post-meta">
                  <time dateTime={post.date}>{formatDateLabel(post.date)}</time>
                  <span>·</span>
                  <span>{post.readingMinutes} min read</span>
                </div>
                <h3>{post.title}</h3>
                <p>{post.summary}</p>
                <div className="gx-post-tags">
                  {(post.tags || []).slice(0, 3).map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 07 / EDUCATION & CERTIFICATIONS */}
        <section id="education" className="gx-section" aria-labelledby="edu-heading">
          <div className="gx-section-head">
            <p className="gx-sec-index">07 / Education &amp; Credentials</p>
            <h2 id="edu-heading">Academic Foundation &amp; Certifications</h2>
          </div>

          <div className="gx-edu-grid">
            {educationEntry ? (
              <article className="gx-edu-card">
                <span className="gx-small-kicker">Academic Degree · {educationEntry.when}</span>
                <h3>{educationEntry.title}</h3>
                <p className="gx-exp-org">{educationEntry.where}</p>
                <div className="gx-cgpa-box">
                  <strong>8.96 / 10</strong>
                  <span>Cumulative Grade Point Average (CGPA)</span>
                </div>
                <p className="gx-edu-copy">
                  Honours Project: <em>Wildlife Conservation and Analysis Using Machine Learning</em>{' '}
                  (copyright-registered computer vision pipeline built with YOLOv5 and Inception V3).
                </p>
                <Link href="/projects/wildlife-conservation" className="gx-link">
                  View Honours Project →
                </Link>
              </article>
            ) : null}

            <article className="gx-edu-card">
              <span className="gx-small-kicker">Certifications &amp; Registrations</span>
              <h3>Continuous Learning</h3>
              <ul className="gx-bullets">
                {certificates.map((cert) => (
                  <li key={cert}>{cert}</li>
                ))}
              </ul>
              <a href={person.resume} className="gx-link" download>
                Download Complete Résumé (PDF) ↓
              </a>
            </article>
          </div>
        </section>

        {/* 08 / CONTACT & DIRECTORY */}
        <section id="contact" className="gx-contact" aria-labelledby="contact-heading">
          <div className="gx-contact-box">
            <div>
              <p className="gx-sec-index">08 / Contact</p>
              <h2 id="contact-heading">Professional Inquiries</h2>
              <p className="gx-contact-copy">
                I welcome conversations about AI engineering, LLM systems, AI evaluation, full-stack,
                and SDET roles.
              </p>
            </div>

            <div className="gx-contact-actions">
              <a href={`mailto:${person.email}`} className="gx-btn gx-btn-primary">
                {person.email}
              </a>
              <CopyEmail email={person.email} className="gx-btn">
                Copy Email
              </CopyEmail>
              <a href={`tel:${person.phone.replace(/\s+/g, '')}`} className="gx-btn">
                {person.phone}
              </a>
              <a
                href={person.github}
                target="_blank"
                rel="noopener noreferrer"
                className="gx-btn"
              >
                GitHub ↗
              </a>
            </div>
          </div>

          <div className="gx-directory" aria-label="Site directory">
            <Link href="/port">AI-Cortex Studio</Link>
            <Link href="/lab">Interactive Lab</Link>
            <Link href="/projects">All Projects</Link>
            <Link href="/writing">Writing</Link>
            <Link href="/ask">Ask My Portfolio</Link>
            <Link href="/about">About</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
