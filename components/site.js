/*
  Site-wide facts, in one place.

  Everything here reflects Gaurav Suryavanshi's latest SDET + AI systems résumé.
  When the résumé changes, change it here and in components/rag/corpus.js.
*/

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.gauravspace.com').replace(/\/$/, '');

export const PERSON = {
  name: 'Gaurav Suryavanshi',
  role: 'Software Development Engineer in Test (SDET)',
  shortRole: 'SDET',
  city: 'Pune',
  country: 'India',
  phone: '+91 90752 59103',
  email: 'gauravsuryvanshi06@gmail.com',
  github: 'https://github.com/suryavanshi-cmd',
  resume: '/Gaurav-Suryavanshi-Resume.pdf',
  employer: 'Bajaj Finserv Health Limited',
};

export const SITE = {
  title: 'Gaurav Suryavanshi — SDET & AI Systems Engineer',
  description:
    'SDET with full-stack development and test automation experience across enterprise insurance systems — building reusable Playwright, Java 17/REST Assured frameworks, RAG evals, and multi-agent QA systems.',
  keywords: [
    'Gaurav Suryavanshi',
    'SDET',
    'Playwright',
    'Selenium',
    'Java 17',
    'TestNG',
    'JUnit',
    'REST Assured',
    'Postman',
    'Spring Boot',
    'Node.js',
    'NestJS',
    'Express',
    'FastAPI',
    'Kafka',
    'Oracle',
    'MongoDB',
    'PostgreSQL',
    'LangGraph',
    'Langfuse',
    'RAG',
    'LLM evaluation',
    'AI-Cortex',
    'ClaimLens',
    'Pune',
  ],
};

/* Skills exactly as grouped on the résumé. */
export const SKILLS = [
  {
    group: 'QA and automation',
    items: [
      'Playwright',
      'Selenium',
      'Java 17',
      'TestNG',
      'JUnit',
      'REST Assured',
      'Postman',
      'UI & API testing',
      'Contract & regression',
      'End-to-end testing',
    ],
  },
  {
    group: 'Languages and frontend',
    items: ['Java', 'Python', 'C++', 'JavaScript', 'TypeScript', 'HTML', 'CSS', 'SQL', 'PL/SQL'],
  },
  {
    group: 'Backend',
    items: ['Spring Boot', 'Node.js', 'NestJS', 'Express', 'FastAPI', 'REST', 'SSE', 'Kafka'],
  },
  {
    group: 'Databases',
    items: ['Oracle', 'MongoDB', 'PostgreSQL'],
  },
  {
    group: 'AI and agents',
    items: ['LangGraph', 'Langfuse', 'RAG', 'LLM evaluation', 'Tool calling', 'Multi-agent workflows'],
  },
  {
    group: 'Engineering tools',
    items: ['Git', 'GitHub Actions', 'Azure DevOps', 'Maven', 'Docker', 'ELK', 'Agile/Scrum', 'CI/CD'],
  },
];

export const TIMELINE = [
  {
    when: 'Mar 2025 – Present',
    title: 'Software Development Engineer in Test (SDET) | Associate',
    where: 'Bajaj Finserv Health Limited · Pune, India',
    points: [
      'Build and maintain Java 17, TestNG and REST Assured frameworks across 200+ microservices and 2,000+ APIs for claims, pre-authorization, enrollment and insurer integrations.',
      'Automate 190+ partner integration regression cases; verify API contracts, business calculations, workflow states, error responses and Oracle database records.',
      'Build scalable self-healing Playwright UI automation and end-to-end tests that verify frontend actions, backend APIs and stored data together.',
      'Run parallel and data-driven regression suites in CI/CD; analyze logs, network traces and SQL to identify defects, retest fixes and support UAT and release checks.',
    ],
  },
  {
    when: '2024 – Mar 2025',
    title: 'Backend Automation Test Intern',
    where: 'Bajaj Finserv Health Limited · Pune, India',
    points: [
      'Developed a reusable API automation service that converts ELK request logs into executable cURL tests.',
      'Migrated the backend from Node.js to NestJS for maintainability and scalability.',
    ],
  },
  {
    when: '2024',
    title: 'Backend Developer Intern',
    where: 'Esenceweb IT Solutions',
    points: [
      'Developed Node.js and Express APIs with MongoDB, JWT authentication, Socket.io messaging and Dialogflow integration.',
    ],
  },
  {
    when: '2020 – 2024',
    title: 'B.E. Computer Engineering',
    where: 'Pimpri Chinchwad College of Engineering and Research (PCCOER), Pune',
    points: [
      'CGPA: 8.96/10.',
      'Honours project: Wildlife Conservation Analysis (copyright-registered).',
    ],
  },
];

export const CERTIFICATES = [
  'Introduction to Generative AI — Udemy',
  'Introduction to Machine Learning — Coursera',
  'C++ Certified Entry-level Programmer (CPE)',
  'Copyright: Wildlife Conservation and Analysis Using Machine Learning',
];

export const TICKER = [
  'Playwright',
  'Java 17',
  'TestNG',
  'REST Assured',
  'LangGraph',
  'Langfuse',
  'RAG',
  'Oracle SQL',
  'Spring Boot',
  'Node.js',
  'NestJS',
  'FastAPI',
  'Kafka',
  'PostgreSQL',
  'MongoDB',
  'Docker',
  'GitHub Actions',
  'Azure DevOps',
  'ELK',
];
