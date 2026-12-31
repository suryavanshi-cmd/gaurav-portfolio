'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CopyEmail } from './ui';
import { openAssistant } from './SiteNav';

const SECTION_LINKS = [
  { href: '#projects', label: '01 Projects' },
  { href: '#experience', label: '02 Experience' },
  { href: '#architecture', label: '03 How it works' },
  { href: '#skills', label: '04 Skills' },
  { href: '#principles', label: '05 How I think' },
  { href: '#writing', label: '06 Writing' },
  { href: '#education', label: '07 Education' },
  { href: '#contact', label: '08 Contact' },
];

const IMPACT_METRICS = [
  {
    value: '190+',
    label: 'User journeys tested',
    detail: 'Claims and pre-authorisation, start to finish',
  },
  {
    value: '2,000+',
    label: 'APIs covered',
    detail: 'Across 200+ microservices and 10+ portals',
  },
  {
    value: '~90%',
    label: 'Manual testing replaced',
    detail: 'With one reusable test framework',
  },
  {
    value: '4.1–4.5x',
    label: 'Faster LLM server',
    detail: 'TinyLLM, running 8 requests together',
  },
];

const ARCH_MODES = [
  {
    id: 'tinyllm',
    tab: 'TinyLLM',
    kicker: 'LLM SERVER',
    title: 'TinyLLM: how a prompt becomes an answer',
    status: 'PyTorch + FastAPI',
    stages: [
      { num: '01', title: 'Request comes in', sub: 'It waits in a line until there is enough memory for it.' },
      { num: '02', title: 'Read the prompt', sub: 'The model reads the whole prompt once and saves its work in a KV cache.' },
      { num: '03', title: 'Write tokens together', sub: 'All running requests write one token at a time, in one batch.' },
      { num: '04', title: 'Stream the answer', sub: 'Each token is sent as soon as it is ready. A finished request makes room for the next.' },
    ],
    specs: [
      ['KV cache', '2.1x faster'],
      ['8 requests together', '4.1–4.5x faster'],
      ['Speed', '~1,000 tokens/s on 4 vCPUs'],
    ],
    summary:
      'Tests show that the fast version writes the same text as the simple version, token for token.',
    href: '/projects/tinyllm-inference-engine',
    hrefLabel: 'Read about TinyLLM →',
  },
  {
    id: 'claimlens',
    tab: 'ClaimLens',
    kicker: 'AI ANSWERS WITH SOURCES',
    title: 'ClaimLens: how it answers a policy question',
    status: '36 test cases',
    stages: [
      { num: '01', title: 'Ask a question', sub: 'For example: does this policy cover a treatment?' },
      { num: '02', title: 'Search two ways', sub: 'By exact words (BM25) and by meaning (pgvector), over 94 policy clauses.' },
      { num: '03', title: 'Answer with a source', sub: 'Every verdict shows the id of the clause it came from.' },
      { num: '04', title: 'Say no if unsure', sub: 'If the policy does not cover it, the system should say it does not know.' },
    ],
    specs: [
      ['Search', 'BM25 + pgvector + RRF'],
      ['Policy clauses', '94'],
      ['Try it', 'Answer checker in the lab'],
    ],
    summary:
      'For insurance, sounding right is not enough. The answer has to point to the exact clause.',
    href: '/lab/eval-gate',
    hrefLabel: 'Try the answer checker →',
  },
  {
    id: 'enterprise',
    tab: 'Claims testing',
    kicker: 'MY DAY JOB',
    title: 'Claims testing at Bajaj Finserv Health',
    status: '~90% less manual testing',
    stages: [
      { num: '01', title: 'Start a journey', sub: 'For example, a new claim or a hospital pre-authorisation.' },
      { num: '02', title: 'Use it like a user', sub: 'Playwright uses the portals. Rest-Assured calls the APIs.' },
      { num: '03', title: 'Check the answers', sub: 'Responses and insurer data must match the agreed rules.' },
      { num: '04', title: 'Check the database', sub: 'Oracle SQL confirms that the right data was saved.' },
    ],
    specs: [
      ['Tools', 'Java 17 · Rest-Assured · Playwright'],
      ['Size', '200+ microservices · 2,000+ APIs'],
      ['Covers', '190+ journeys · 10+ portals'],
    ],
    summary:
      'One claim passes through many services. The framework checks the full path: the screen, the API and the database.',
    href: '/projects/claims-api-test-framework',
    hrefLabel: 'Read about the framework →',
  },
];

const PROJECT_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'ai', label: 'AI' },
  { key: 'qa', label: 'Testing' },
  { key: 'systems', label: 'Systems' },
];

const PROJECTS = [
  {
    slug: 'tinyllm-inference-engine',
    category: 'ai',
    area: 'LLM server',
    metric: '4.1–4.5x faster',
    title: 'TinyLLM Inference Engine',
    summary:
      'A small GPT model and the server that runs it, both written from scratch. It remembers past work, handles many requests together, and streams the answer.',
    flow: ['Prompt', 'Read', 'Write in a batch', 'Stream'],
    stack: 'PyTorch · FastAPI · KV cache',
  },
  {
    slug: 'neuralnet-from-scratch',
    category: 'ai',
    area: 'Deep learning',
    metric: '100% in 0.5 s',
    title: 'NeuralNet From Scratch',
    summary:
      'Neural networks written with only NumPy, including RNN and LSTM. I worked out the learning maths by hand and checked every step.',
    flow: ['Input', 'Guess', 'Error', 'Learn'],
    stack: 'NumPy · FastAPI · LSTM',
  },
  {
    slug: 'rl-agent-lab',
    category: 'ai',
    area: 'Learning agents',
    metric: 'Top score, 100/100',
    title: 'RL Agent Lab',
    summary:
      'Agents that learn by trial and error. The best one balances a pole for the full 500 steps in all 100 test runs.',
    flow: ['State', 'Action', 'Reward', 'Learn'],
    stack: 'NumPy · FastAPI · DQN',
  },
  {
    slug: 'claimlens',
    category: 'ai',
    area: 'RAG',
    metric: '36 test cases',
    title: 'ClaimLens',
    summary:
      'Answers health-insurance questions from 94 policy clauses. It shows the clause behind each answer, and is tested on when to say “I don’t know”.',
    flow: ['Question', 'Search', 'Answer + source', 'Check'],
    stack: 'Python · FastAPI · Supabase pgvector',
    liveHref: '/lab/eval-gate',
    liveLabel: 'Try the checker →',
  },
  {
    slug: 'ai-cortex',
    category: 'ai',
    area: 'AI agents',
    metric: 'LangGraph · Langfuse',
    title: 'AI-Cortex',
    summary:
      'AI agents that read a code change, plan the tests, run them and review the results. Every step is saved, so you can see what each agent did.',
    flow: ['Code change', 'Plan', 'Agents run', 'Review'],
    stack: 'LangGraph · Langfuse · Python · TypeScript',
    liveHref: '/port',
    liveLabel: 'Open studio →',
  },
  {
    slug: 'self-healing-playwright-har',
    category: 'qa',
    area: 'Test automation',
    metric: 'Browser → API tests',
    title: 'Self-Healing Playwright & HAR-to-JSON',
    summary:
      'Browser tests that keep working when a page changes a little, and a tool that turns a recorded browser session into API tests.',
    flow: ['Use the site', 'Record', 'Link the calls', 'Test'],
    stack: 'Playwright · Java 17 · Node.js · Rest-Assured',
    liveHref: '/lab/json-journey',
    liveLabel: 'Live demo →',
  },
  {
    slug: 'querylite',
    category: 'systems',
    area: 'Database',
    metric: '22,000 rows live',
    title: 'QueryLite SQL Database',
    summary:
      'A small SQL database written from scratch. It reads your query, picks the fastest way to run it, and shows you the plan.',
    flow: ['SQL', 'Read it', 'Plan', 'Result'],
    stack: 'JavaScript · B+ tree · Query planner',
    liveHref: '/lab/querylite',
    liveLabel: 'Run SQL live →',
  },
  {
    slug: 'raft-consensus',
    category: 'systems',
    area: 'Distributed systems',
    metric: '40/40 failure runs',
    title: 'Raft Consensus Simulator',
    summary:
      'Shows how a group of servers stays in agreement, even when some crash. Tested on 40 random failure runs with no safety errors.',
    flow: ['Pick a leader', 'Copy the data', 'Agree', 'Save'],
    stack: 'JavaScript · Raft · SVG',
    liveHref: '/lab/raft',
    liveLabel: 'Open simulator →',
  },
  {
    slug: 'crdt-editor',
    category: 'systems',
    area: 'Live editing',
    metric: '60/60 runs match',
    title: 'Shared Text Editor (CRDT)',
    summary:
      'A shared text editor that needs no server. Two people can type at once, even offline, and both end up with the same text.',
    flow: ['Type', 'Send', 'Merge', 'Same text'],
    stack: 'JavaScript · RGA CRDT · BroadcastChannel',
    liveHref: '/lab/crdt-editor',
    liveLabel: 'Open editor →',
  },
];

const PRINCIPLES = [
  {
    num: '01',
    title: 'Build it, then prove it works.',
    body: 'A “200 OK” reply does not mean the job is done. I also check the screen, the business rules and what was saved in the database.',
  },
  {
    num: '02',
    title: 'AI must show its source.',
    body: 'An AI answer can sound right and be wrong. It should point to where the answer came from, and say “I don’t know” when it is not sure.',
  },
  {
    num: '03',
    title: 'Test what people really do.',
    body: 'Made-up tests go out of date. Real logs and recorded browser sessions make better tests, because they show how the system is really used.',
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
  const [archId, setArchId] = useState('tinyllm');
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
            I have worked on health-insurance claims software for 2+ years. Now I also build AI
            from scratch: a small LLM and its server, neural networks, agents that learn by trial
            and error, and AI search that shows its sources. I build services in Python / FastAPI
            and Java / Spring Boot.
          </p>

          <dl className="gx-credentials">
            <div>
              <dt>Now</dt>
              <dd>SDET at Bajaj Finserv Health (2024 – Present)</dd>
            </div>
            <div>
              <dt>Education</dt>
              <dd>B.E. Computer Science Engineering, PCCOER Pune (CGPA 8.96/10)</dd>
            </div>
            <div>
              <dt>Contact</dt>
              <dd>
                <a href={`mailto:${person.email}`}>{person.email}</a>
                {' · '}
                <a href={`tel:${person.phone.replace(/\s+/g, '')}`}>{person.phone}</a>
              </dd>
            </div>
          </dl>

          <div className="gx-actions">
            <a href={person.resume} className="gx-btn gx-btn-primary" download>
              Download résumé (PDF)
            </a>
            <a href="#projects" className="gx-btn">
              See projects
            </a>
            <Link href="/port" className="gx-btn gx-btn-accent">
              Try AI-Cortex
            </Link>
            <button type="button" className="gx-btn" onClick={openAssistant}>
              Ask about me <kbd>⌘K</kbd>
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
          <div className="gx-metrics" aria-label="Key numbers">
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

        {/* 01 / PROJECTS */}
        <section id="projects" className="gx-section" aria-labelledby="proj-heading">
          <div className="gx-section-head gx-section-head-split">
            <div>
              <p className="gx-sec-index">01 / Projects</p>
              <h2 id="proj-heading">Things I have built</h2>
              <p className="gx-sec-desc">
                Open a card to read how it works. Some have a live demo you can try.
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
                      Read more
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
            <Link href="/projects" className="gx-link">See all projects →</Link>
            <Link href="/lab" className="gx-link">Try the tools and games →</Link>
          </div>
        </section>

        {/* 02 / PROFESSIONAL EXPERIENCE */}
        <section id="experience" className="gx-section" aria-labelledby="exp-heading">
          <div className="gx-section-head">
            <p className="gx-sec-index">02 / Experience</p>
            <h2 id="exp-heading">Where I have worked</h2>
            <p className="gx-sec-desc">
              Test automation, AI agents and backend development.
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

        {/* 03 / HOW IT WORKS */}
        <section id="architecture" className="gx-section" aria-labelledby="arch-heading">
          <div className="gx-section-head">
            <p className="gx-sec-index">03 / How it works</p>
            <h2 id="arch-heading">Three systems, step by step</h2>
            <p className="gx-sec-desc">
              Pick one to see how it works, from start to finish.
            </p>
          </div>

          <div className="gx-arch-panel">
            <div className="gx-arch-bar">
              <div className="gx-tablist" role="tablist" aria-label="Systems">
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

              <ol className="gx-stage-grid" aria-label="Steps">
                {activeArch.stages.map((stage) => (
                  <li className="gx-stage" key={stage.num}>
                    <span className="gx-stage-num">STEP {stage.num}</span>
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

        {/* 04 / TECHNICAL SKILLS MATRIX */}
        <section id="skills" className="gx-section" aria-labelledby="skills-heading">
          <div className="gx-section-head gx-section-head-split">
            <div>
              <p className="gx-sec-index">04 / Skills</p>
              <h2 id="skills-heading">What I work with</h2>
              <p className="gx-sec-desc">
                The same skills as on my résumé.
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
            <p className="gx-sec-index">05 / How I think</p>
            <h2 id="prin-heading">Three things I believe</h2>
            <p className="gx-sec-desc">
              They guide how I build and test software.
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
              <p className="gx-sec-index">06 / Writing</p>
              <h2 id="write-heading">Notes and articles</h2>
              <p className="gx-sec-desc">
                Simple articles about AI, testing, APIs and reliable software.
              </p>
            </div>
            <Link href="/writing" className="gx-link">Read all →</Link>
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
            <p className="gx-sec-index">07 / Education</p>
            <h2 id="edu-heading">Degree and certificates</h2>
          </div>

          <div className="gx-edu-grid">
            {educationEntry ? (
              <article className="gx-edu-card">
                <span className="gx-small-kicker">Degree · {educationEntry.when}</span>
                <h3>{educationEntry.title}</h3>
                <p className="gx-exp-org">{educationEntry.where}</p>
                <div className="gx-cgpa-box">
                  <strong>8.96 / 10</strong>
                  <span>CGPA</span>
                </div>
                <p className="gx-edu-copy">
                  Honours Project: <em>Wildlife Conservation and Analysis Using Machine Learning</em>{' '}
                  (copyright registered). It counts animals in photos and video.
                </p>
                <Link href="/projects/wildlife-conservation" className="gx-link">
                  See the project →
                </Link>
              </article>
            ) : null}

            <article className="gx-edu-card">
              <span className="gx-small-kicker">Certificates</span>
              <h3>Courses and copyright</h3>
              <ul className="gx-bullets">
                {certificates.map((cert) => (
                  <li key={cert}>{cert}</li>
                ))}
              </ul>
              <a href={person.resume} className="gx-link" download>
                Download résumé (PDF) ↓
              </a>
            </article>
          </div>
        </section>

        {/* 08 / CONTACT & DIRECTORY */}
        <section id="contact" className="gx-contact" aria-labelledby="contact-heading">
          <div className="gx-contact-box">
            <div>
              <p className="gx-sec-index">08 / Contact</p>
              <h2 id="contact-heading">Let’s talk</h2>
              <p className="gx-contact-copy">
                I am open to AI engineer, LLM, full-stack and SDET roles. Email is the fastest way
                to reach me.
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
