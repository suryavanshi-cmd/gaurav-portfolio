import { projects } from '../projects.js';
import { posts } from '../posts.js';
import { LAB_LEARN, LAB_TOOLS } from '../lab/registry.js';

/*
  The corpus the assistant answers from.

  Everything here is derived from content already on the site — the résumé
  facts, the project write-ups, the articles — so the assistant can only ever
  repeat something Gaurav has actually published. Retrieval always comes
  first; the optional Gemini step (app/api/ask) only rephrases the retrieved
  passages, and every answer is still shown with a
  link to where it came from.

  Chunking is per-idea rather than per-document. A whole article is a poor unit
  of retrieval: it matches many queries weakly and answers none of them
  precisely. A paragraph or a single résumé fact matches fewer queries and
  answers them exactly.

  `href` is where a passage came from, and it is what makes a citation a
  destination rather than a label: the page, and where on it, so a visitor can
  check the claim against its source in situ. Since the site became several
  pages, it is a path rather than a bare fragment — the assistant can be open
  anywhere, so "#skills" would have meant nothing on four pages out of five.
  A citation whose path is the page already open scrolls instead of reloading.
*/

/* Résumé facts, taken from public/Gaurav-Suryavanshi-Resume.pdf and the
   summary section of this page. `weight` lifts the handful of documents that
   answer a question directly, so "how do I reach you" ranks the contact card
   above an article mentioning email. */
const facts = [
  {
    id: 'role',
    title: 'Current role',
    category: 'profile',
    text: 'Gaurav Suryavanshi is a Software Development Engineer in Test (SDET) | Associate at Bajaj Finserv Health Limited in Pune, India (Mar 2025 – Present). He builds and maintains Java 17, TestNG and REST Assured frameworks across 200+ microservices and 2,000+ APIs for claims, pre-authorization, enrollment and insurer integrations.',
    keywords: ['now', 'current', 'today', 'employer', 'company', 'sdet', 'bajaj', 'associate'],
    weight: 1.25,
    href: '/about#path-title',
    hrefLabel: 'See the timeline',
  },
  {
    id: 'ai-work',
    title: 'AI and LLM engineering',
    category: 'AI-LLM work',
    text: 'Gaurav built the TinyLLM Inference Engine (a from-scratch GPT server with a KV cache and continuous batching). At work he built Claude-based agents that use RAG and semantic search to generate API tests. He also builds AI-assisted QA and multi-agent systems including AI-Cortex (using LangGraph and Langfuse to analyze code changes, plan tests, coordinate frontend and backend agents, and review results — with a live 100-message autonomous agent studio at /port) and ClaimLens (hybrid BM25 and pgvector RAG over health-policy clauses, with a 36-case evaluation set for citations and abstention).',
    keywords: ['llm', 'ai', 'claude', 'inference', 'tinyllm', 'agent', 'agentic', 'genai', 'rag', 'eval', 'grounding', 'guardrail', 'langgraph', 'langfuse', 'cortex', 'claimlens', 'prompt', 'model', 'build', 'port', 'studio', 'autopilot'],
    weight: 1.3,
    href: '/projects/ai-cortex',
    hrefLabel: 'See AI-Cortex',
  },
  {
    id: 'experience',
    title: 'Experience',
    category: 'experience',
    text: 'Gaurav is an SDET Associate at Bajaj Finserv Health Limited (Mar 2025 – Present) in Pune, India. Previously he was a Backend Automation Test Intern at Bajaj Finserv Health (2024 – Mar 2025) and a Backend Developer Intern at Esenceweb IT Solutions (2024).',
    keywords: ['years', 'senior', 'long', 'history', 'career', 'intern'],
    weight: 1.25,
    href: '/about#path-title',
    hrefLabel: 'See the timeline',
  },
  {
    id: 'scale',
    title: 'Automation at scale',
    category: 'engineering achievements',
    text: 'He builds Java 17, TestNG and REST Assured frameworks across 200+ microservices and 2,000+ APIs, and automates 190+ partner integration regression cases verifying API contracts, business calculations, workflow states, error responses and Oracle database records. He also builds scalable self-healing Playwright UI automation verifying frontend actions, backend APIs and stored data together.',
    keywords: ['190', '200', '2000', 'regression', 'suite', 'parallel', 'ci', 'scale', 'impact', 'many', 'count', 'number', 'cases', 'automated', 'playwright'],
    weight: 1.1,
    href: '/projects/claims-api-test-framework',
    hrefLabel: 'See the framework',
  },
  {
    id: 'backend',
    title: 'Backend development',
    category: 'engineering',
    text: 'As a Backend Developer Intern at Esenceweb IT Solutions he built services in Node.js and Express with MongoDB, JWT auth and real-time messaging over Socket.io, plus a Dialogflow chatbot for automated responses. At Bajaj Finserv Health he built a microservice that generated and executed curl commands from HTTPS response logs pulled off the ELK stack, then migrated it from Node.js to NestJS for better performance and scalability.',
    keywords: ['developer', 'build', 'services', 'node', 'nestjs', 'express', 'mongodb', 'socket', 'microservice'],
    weight: 1.15,
    href: '/projects/realtime-chat-backend',
    hrefLabel: 'See the service',
  },
  {
    id: 'skills',
    title: 'Technical skills',
    category: 'skills',
    text: 'Machine learning: PyTorch, NumPy, transformers, RNN and LSTM, Q-learning, DQN, REINFORCE. LLM systems: KV cache, continuous batching, sampling, hybrid RAG (BM25 + pgvector), tool calling, Claude-based agents, LLM evaluation, LangGraph, Langfuse. QA and automation: Playwright, Selenium, Java 17, TestNG, JUnit, REST Assured, Postman; UI, API, integration, contract, regression and end-to-end testing. Languages and frontend: Java, Python, C++, JavaScript, TypeScript, HTML, CSS, SQL, PL/SQL. Backend: Spring Boot, Node.js, NestJS, Express, FastAPI, REST, SSE, JWT, Redis, Kafka. Databases: Oracle, PostgreSQL / pgvector, Supabase, MongoDB. Engineering tools: Git, GitHub Actions, Azure DevOps, Maven, Docker, ELK, Agile/Scrum, CI/CD.',
    keywords: ['tech', 'stack', 'languages', 'tools', 'java', 'python', 'sql', 'docker', 'know', 'playwright', 'kafka', 'langgraph', 'langfuse'],
    weight: 1.2,
    href: '/about#skills-title',
    hrefLabel: 'See the full list',
  },
  {
    id: 'ml',
    title: 'Machine learning work',
    category: 'projects',
    text: 'He wrote NeuralNet From Scratch (MLP, RNN and LSTM in NumPy with hand-derived backprop) and RL Agent Lab (Q-learning, DQN and REINFORCE agents). His Wildlife Conservation Analysis project is a computer-vision pipeline in Python using YOLOv5 and Inception V3. It counts wildlife populations from images and video and classifies species against IUCN Red List criteria. It is registered as a copyright: Wildlife Conservation and Analysis Using Machine Learning. He also holds certificates in Introduction to Generative AI (Udemy) and Introduction to Machine Learning (Coursera).',
    keywords: ['neural', 'network', 'deep', 'learning', 'reinforcement', 'pytorch', 'vision', 'yolo', 'python', 'copyright', 'wildlife', 'certificate', 'ml', 'machine'],
    weight: 1.15,
    href: '/projects/wildlife-conservation',
    hrefLabel: 'See the project',
  },
  {
    id: 'education',
    title: 'Education',
    category: 'education',
    text: 'B.E. Computer Engineering from Pimpri Chinchwad College of Engineering and Research (PCCOER), Pune (2020 – 2024), CGPA: 8.96/10. Certifications: Introduction to Generative AI (Udemy), Introduction to Machine Learning (Coursera), C++ Certified Entry-level Programmer (CPE).',
    keywords: ['degree', 'college', 'university', 'cgpa', 'graduate', 'studied', 'school', 'pccoer'],
    weight: 1.2,
    href: '/about#path-title',
    hrefLabel: 'See the timeline',
  },
  /* Deliberately two documents rather than one. Merged, the list of roles he
     wants sat inside the card that answers "how do I reach him" — and since
     that card is weighted to win contact questions, the weight travelled with
     the role list and made it a strong hit for any question about LLM work or
     testing. It would then be quoted as a supporting passage under an answer
     it had nothing to add to. Split, each is found by the question it actually
     answers. */
  {
    id: 'contact',
    title: 'Getting in touch',
    category: 'profile',
    text: 'The fastest way to reach Gaurav is email at gauravsuryvanshi06@gmail.com or phone at +91 90752 59103. His code is on GitHub at github.com/suryavanshi-cmd, his site is gauravspace.com, and his résumé PDF is downloadable from this site.',
    keywords: ['email', 'phone', 'reach', 'hire', 'hiring', 'contact', 'touch', 'cv', 'resume', 'github', 'linkedin'],
    weight: 1.35,
    href: 'mailto:gauravsuryvanshi06@gmail.com',
    hrefLabel: 'Email Gaurav',
  },
  {
    id: 'interests',
    title: 'What he is looking for',
    category: 'career interests',
    text: 'Gaurav is open to AI engineering, LLM systems, full-stack, AI evaluation and testing, and SDET / API automation roles. He is most interested in problems where a system has to be proved correct as well as built — agent pipelines, grounded retrieval, and the evaluation that keeps either honest.',
    keywords: ['looking', 'open', 'available', 'roles', 'opportunity', 'interested', 'want', 'next'],
    href: '/#contact',
    hrefLabel: 'Get in touch',
  },
  {
    id: 'assistant',
    title: 'How this assistant works',
    category: 'architecture',
    text: 'This assistant searches the résumé facts, project write-ups and articles on this site with BM25 and finds the passages that match your question. Retrieval decides what may be said: if nothing matches well enough it says so instead of guessing. When AI answers are on, Gemini phrases a short reply from those passages only; otherwise the best passage is shown as-is. Either way the answer links to the page it came from.',
    keywords: ['bot', 'chatbot', 'assistant', 'rag', 'work', 'built', 'you', 'yourself', 'retrieval', 'bm25', 'llm', 'ai', 'gemini'],
    weight: 1.1,
    href: '/ask',
    hrefLabel: 'Open the assistant',
  },
];

function buildProjectDocs() {
  return projects.map((project) => ({
    id: `project:${project.title}`,
    title: project.title,
    category: 'case studies',
    text: [project.note, project.problem, project.outcome, `Built with ${project.stack.join(', ')}.`]
      .filter(Boolean)
      .join(' '),
    keywords: [...project.stack, project.category, 'project', project.kind === 'work' ? 'work' : 'built'],
    source: 'Project',
    href: `/projects/${project.slug}`,
    hrefLabel: 'See the project',
  }));
}

function buildPostDocs() {
  const docs = [];
  for (const post of posts) {
    docs.push({
      id: `post:${post.slug}`,
      title: post.title,
      category: 'writing',
      text: [post.summary, ...(post.points || [])].join(' '),
      keywords: [...(post.tags || []), 'article', 'wrote', 'writing'],
      source: 'Writing',
      href: `/blog/${post.slug}`,
      hrefLabel: 'Read the post',
    });
    /* Body paragraphs are indexed separately: a specific question is usually
       answered by one paragraph, and retrieving the whole article would bury
       it. Very short ones are skipped — they are transitions, not answers. */
    post.body
      .filter((block) => block.type === 'p' && block.text.length > 110)
      .forEach((block, i) => {
        docs.push({
          id: `post:${post.slug}:${i}`,
          title: post.title,
          category: 'writing',
          text: block.text,
          keywords: post.tags || [],
          source: 'Writing',
          href: `/blog/${post.slug}`,
          hrefLabel: 'Read the post',
        });
      });
  }
  return docs;
}

/* One passage naming every tool and game, from the same list the Tools page
   uses — so "what can I try here?" has a direct answer. */
function buildToolDocs() {
  return [
    {
      id: 'tools',
      title: 'Free tools and games on this site',
      text: `Free everyday tools anyone can use, right in the browser with no sign-up: ${LAB_TOOLS.map((t) => t.title).join(', ')}. And games that make tech simple by letting you play: ${LAB_LEARN.slice(0, 4).map((t) => t.title).join(', ')}, and more.`,
      keywords: ['tools', 'tool', 'free', 'games', 'game', 'try', 'play', 'calculator', 'emi', 'sip', 'split', 'password', 'timer', 'langgraph', 'langfuse', 'demo', 'demos'],
      weight: 1.3,
      source: 'Tools and games',
      href: '/lab',
      hrefLabel: 'Open the tools',
    },
  ];
}

export function buildCorpus() {
  return [
    ...buildToolDocs(),
    ...facts.map((fact) => ({ ...fact, source: fact.source || 'Résumé' })),
    ...buildProjectDocs(),
    ...buildPostDocs(),
  ];
}

/* Openers. Each one is checked by test/answer.test.js against the real corpus:
   a suggested question that the index cannot answer would hand a visitor a
   refusal on their first click, which is worse than offering nothing. */
export const SUGGESTIONS = [
  'What does Gaurav work on right now?',
  'What has he built with LLMs and agents?',
  'What is his tech stack?',
  'How does he test LLM systems?',
  'What does his API automation framework do?',
  'What free tools are on this site?',
  'What has he written about?',
  'What did he study?',
  'How do I contact him?',
];
