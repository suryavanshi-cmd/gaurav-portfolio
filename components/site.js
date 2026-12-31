/*
  Site-wide facts, in one place.

  Everything here reflects Gaurav Suryavanshi's latest AI engineer résumé.
  When the résumé changes, change it here and in components/rag/corpus.js.
*/

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.gauravspace.com').replace(/\/$/, '');

export const PERSON = {
  name: 'Gaurav Suryavanshi',
  role: 'Software Development Engineer in Test (SDET)',
  shortRole: 'AI Engineer & SDET',
  headline: 'AI Full-Stack Engineer: LLM Inference, Agents & Automation',
  city: 'Pune',
  country: 'India',
  phone: '+91 90752 59103',
  email: 'gauravsuryvanshi06@gmail.com',
  github: 'https://github.com/suryavanshi-cmd',
  resume: '/Gaurav-Suryavanshi-Resume.pdf',
  employer: 'Bajaj Finserv Health',
};

export const SITE = {
  title: 'Gaurav Suryavanshi — AI Full-Stack Engineer & SDET',
  description:
    'AI full-stack engineer and SDET in Pune. Builds LLM engines, RAG and AI agents from scratch, and tests large health-insurance systems.',
  keywords: [
    'Gaurav Suryavanshi',
    'AI engineer',
    'AI full-stack engineer',
    'LLM inference',
    'KV cache',
    'RAG',
    'LLM evaluation',
    'AI agents',
    'PyTorch',
    'FastAPI',
    'Java 17',
    'Spring Boot',
    'Node.js',
    'NestJS',
    'SDET',
    'Playwright',
    'Rest-Assured',
    'TinyLLM',
    'ClaimLens',
    'Pune',
  ],
};

/* The résumé's skills. Testing tools come from its experience section. */
export const SKILLS = [
  {
    group: 'Machine learning',
    items: ['PyTorch', 'NumPy', 'MLP', 'RNN / LSTM', 'Backprop & BPTT', 'Adam', 'Transformers', 'Multi-head attention', 'Q-learning', 'DQN', 'REINFORCE'],
  },
  {
    group: 'LLM systems',
    items: ['KV cache', 'Prefill / decode', 'Continuous batching', 'Top-k / top-p sampling', 'SSE streaming', 'RAG (BM25 + pgvector)', 'Rank fusion (RRF)', 'Tool calling', 'Claude-based agents', 'LLM evaluation'],
  },
  {
    group: 'Backend',
    items: ['Python', 'FastAPI', 'Java 17', 'Spring Boot', 'Node.js', 'NestJS', 'Express', 'REST', 'SSE', 'JWT', 'Microservices', 'Redis'],
  },
  {
    group: 'Data and tools',
    items: ['Oracle SQL / PLSQL', 'PostgreSQL / pgvector', 'Supabase', 'MongoDB', 'Docker', 'Git', 'CI/CD', 'ELK', 'Maven'],
  },
  {
    group: 'Testing',
    items: ['Playwright', 'Rest-Assured', 'API testing', 'End-to-end testing', 'Data validation'],
  },
];

export const TIMELINE = [
  {
    when: '2024 – Present',
    title: 'Software Development Engineer in Test (SDET)',
    where: 'Bajaj Finserv Health · Pune, India',
    points: [
      'Built Claude-based AI agents that search our code with RAG and write tests for APIs and microservices.',
      'Built one reusable test framework (Java 17, Rest-Assured, Playwright). It covers 190+ end-to-end claims and pre-authorisation journeys across 10+ portals, 200+ microservices and 2,000+ APIs, and replaced about 90% of manual testing.',
      'Worked inside the Java / Spring Boot service that connects to partners (Redis, Oracle). Checked that its lock stops two scheduled jobs from running at the same time.',
      'Tested live claim updates (SSE), and checked insurer data against the agreed data dictionaries.',
      'Built Oracle SQL and Java checks for data. Tested database migrations (EBR) and blue-green deployments.',
    ],
  },
  {
    when: '2024',
    title: 'Backend Automation Test Intern',
    where: 'Bajaj Finserv Health · Pune, India',
    points: [
      'Built a microservice that reads HTTPS response logs from ELK, turns them into curl commands and runs them.',
      'Moved it from Node.js to NestJS.',
    ],
  },
  {
    when: '2024',
    title: 'Backend Developer Intern',
    where: 'Esenceweb IT Solutions',
    points: [
      'Built Node.js / Express and MongoDB services with JWT login, live messaging (Socket.io) and a Dialogflow chatbot.',
    ],
  },
  {
    when: 'Aug 2020 – May 2024',
    title: 'B.E. Computer Science Engineering',
    where: 'PCCOER, Pune',
    points: [
      'CGPA: 8.96/10.',
      'Honours project: Wildlife Conservation Analysis (copyright registered).',
    ],
  },
];

export const CERTIFICATES = [
  'Introduction to Generative AI — Udemy',
  'Introduction to Machine Learning — Coursera',
  'C++ Certified Entry-level Programmer (CPE)',
  'Copyright: Wildlife Conservation and Analysis Using Machine Learning',
];
