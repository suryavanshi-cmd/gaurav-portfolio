/*
  Site-wide facts, in one place.

  Everything here comes from public/Gaurav-Suryavanshi-Resume.pdf, which is the
  source of truth for the whole site. When the résumé changes, change it here
  and in the about-page timeline — nothing else restates these.
*/

/*
  The canonical origin, and the one fact here that is not from the résumé.

  Every absolute URL the site emits is built from this: the canonical link, the
  sitemap, robots.txt, and the OpenGraph and Twitter image URLs. So a wrong
  value here is not cosmetic — a `rel="canonical"` pointing at another host
  tells search engines to index that host instead of this one, and link
  previews fetch their images from it.

  `NEXT_PUBLIC_SITE_URL` overrides it, and being a NEXT_PUBLIC_ name it is
  inlined when the site is compiled rather than read at runtime: on Cloudflare
  it has to be a Workers Builds *build* variable, not a runtime secret. The
  fallback is the live domain so that a build which forgets to set it is still
  correct rather than quietly advertising somewhere else.
*/
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.gauravspace.com').replace(/\/$/, '');

export const PERSON = {
  name: 'Gaurav Suryavanshi',
  role: 'Software Development Engineer in Test (SDET)',
  shortRole: 'SDET',
  city: 'Pune',
  country: 'India',
  email: 'gauravsuryvanshi06@gmail.com',
  github: 'https://github.com/suryavanshi-cmd',
  resume: '/Gaurav-Suryavanshi-Resume.pdf',
  employer: 'Bajaj Finserv Health',
};

export const SITE = {
  title: 'Gaurav Suryavanshi — AI Full-Stack Engineer',
  description: 'AI full-stack engineer and SDET in Pune, building LLM inference, neural networks, reinforcement learning, RAG and backend automation.',
  keywords: [
    'Gaurav Suryavanshi',
    'SDET',
    'API test automation',
    'Rest-Assured',
    'TestNG',
    'Java 17',
    'Node.js',
    'NestJS',
    'Oracle SQL',
    'LLM testing',
    'RAG',
    'System design',
    'Pune',
  ],
};

/* Skills exactly as grouped on the résumé. */
export const SKILLS = [
 {group:'ML / Deep learning',items:['PyTorch','NumPy','MLP','RNN / LSTM','Backprop / BPTT','Adam','Transformers','Q-learning','DQN','REINFORCE']},
 {group:'LLM systems',items:['KV cache','Prefill / decode','Continuous batching','Top-k / top-p','SSE streaming','Hybrid RAG','BM25','pgvector','RRF','Tool calling','Claude agents','LLM evaluation']},
 {group:'Backend',items:['Python','FastAPI','Java 17','Spring Boot','Node.js','NestJS','Express','REST','SSE','JWT','Microservices','Redis']},
 {group:'Data & tools',items:['Oracle SQL / PLSQL','PostgreSQL / pgvector','Supabase','MongoDB','Docker','Git','CI/CD','ELK','Maven']},
 {group:'Test automation',items:['Rest-Assured','Playwright','API regression','Data validation','Blue-green deployment','EBR']}
];

export const TIMELINE = [
  {
    when: '2024 — now',
    title: 'SDET',
    where: 'Bajaj Finserv Health, Pune',
    points: [
      'Built Claude-based agents using RAG and semantic search to generate API and microservice tests.',
      'Scaled Java 17, Rest-Assured and Playwright automation across 190+ journeys, 10+ portals, 200+ microservices and 2,000+ APIs; replaced ~90% of manual testing.',
      'Verified distributed scheduler locking with Redis/Redisson and validated insurer payloads against data dictionaries.',
      'Tested database migrations, blue-green deploys and real-time (SSE) claim flows.',
    ],
  },
  {
    when: '2024',
    title: 'Backend Automation Test Intern',
    where: 'Bajaj Finserv Health',
    points: [
      'Built a microservice that turned HTTPS logs from the ELK stack into curl commands and ran them as tests.',
      'Moved it from Node.js to NestJS for better speed and scale.',
    ],
  },
  {
    when: '2024',
    title: 'Backend Developer Intern',
    where: 'Esenceweb IT Solutions',
    points: [
      'Built Node.js / Express services with MongoDB and JWT auth.',
      'Added real-time messaging with Socket.io and a Dialogflow chatbot.',
    ],
  },
  {
    when: '2020 — 2024',
    title: 'B.E. Computer Science',
    where: 'PCCOER, Pune',
    points: ['CGPA 8.96 / 10.', 'Honours project: Wildlife Conservation Analysis (copyright-registered).'],
  },
];

export const CERTIFICATES = [
  'Introduction to Generative AI — Udemy',
  'Introduction to Machine Learning — Coursera',
  'C++ Certified Entry-level Programmer (CPE)',
  'Copyright: Wildlife Conservation and Analysis Using Machine Learning',
];

/* Résumé tools only. */
export const TICKER = [
  'Java 17', 'TestNG', 'Rest-Assured', 'JUnit', 'Selenium', 'Postman', 'Bruno', 'Oracle SQL',
  'Spring Boot', 'Node.js', 'NestJS', 'Express', 'MongoDB', 'Docker', 'Maven', 'Python',
  'YOLOv5', 'SSE', 'ELK',
];
