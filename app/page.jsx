import Link from 'next/link';
import { PERSON, TIMELINE, SKILLS } from '../components/site';
import './minimal.css';

export const metadata = { title: 'AI Full-Stack Engineer', description: 'Gaurav Suryavanshi builds LLM inference engines, agents, RAG and reliable backend automation.', alternates: { canonical: '/' } };
const projects = [
  {
    "title": "TinyLLM Inference Engine",
    "area": "LLM systems",
    "color": "violet",
    "stack": "PyTorch / FastAPI",
    "slug": "tinyllm-inference-engine",
    "nodes": [
      "Prompt",
      "GPT decoder",
      "KV cache + batch",
      "SSE tokens"
    ],
    "desc": "1.8M-parameter GPT-style decoder built and trained on CPU. Per-sequence KV caching, continuous batching and live latency metrics.",
    "proof": "4.1–4.5×",
    "proofLabel": "decode throughput with 8 requests",
    "detail": "~1,000 vs ~230 tokens/s on 4 vCPUs; greedy output matches the baseline token for token."
  },
  {
    "title": "NeuralNet From Scratch",
    "area": "Deep learning",
    "color": "blue",
    "stack": "NumPy / FastAPI",
    "slug": "neuralnet-from-scratch",
    "nodes": [
      "Input",
      "Forward pass",
      "Loss",
      "Backprop + Adam"
    ],
    "desc": "Dense layers, MLPs, vanilla RNNs and LSTMs with hand-derived gradients, clipping and live training visualizations.",
    "proof": "1.3e−9",
    "proofLabel": "max relative gradient error",
    "detail": "100% validation accuracy on the 3-class spiral task; LSTM loss fell from 2.91 to 1.04 nats/char."
  },
  {
    "title": "RL Agent Lab",
    "area": "Reinforcement learning",
    "color": "green",
    "stack": "NumPy / FastAPI",
    "slug": "rl-agent-lab",
    "nodes": [
      "State",
      "Policy / DQN",
      "Action",
      "Reward ↺"
    ],
    "desc": "CartPole and GridWorld, tabular Q-learning, Double DQN and REINFORCE with a learned baseline; no ML frameworks.",
    "proof": "100/100",
    "proofLabel": "held-out episodes at max return",
    "detail": "DQN scored 500 in every held-out episode; REINFORCE averaged 195 by episode 343."
  },
  {
    "title": "ClaimLens",
    "area": "Retrieval-augmented generation",
    "color": "orange",
    "stack": "Python / FastAPI / pgvector",
    "nodes": [
      "Policy query",
      "BM25 + vectors",
      "Rank fusion",
      "Cited verdict"
    ],
    "desc": "Health-policy adjudication with hybrid retrieval, reciprocal rank fusion, forced tool calls, citations and abstention checks.",
    "proof": "94",
    "proofLabel": "policy clauses indexed",
    "detail": "36-case evaluation set and offline retrieval ablations."
  }
];
const impact = [['200+','Microservices'],['2,000+','APIs'],['190+','E2E journeys'],['~90%','Manual testing replaced']];
function Flow({ nodes }) {
  return <ol className="mini-flow" aria-label="Architecture">{nodes.map((node,i)=><li key={node}><span>{node}</span>{i<nodes.length-1 && <b aria-hidden="true">→</b>}</li>)}</ol>;
}
export default function Home(){
 return <main id="main" className="mini-portfolio">
  <div className="mini-shell">
   <header className="mini-hero">
    <div><p className="mini-kicker"><span/> PUNE, INDIA · ENGINEERING PORTFOLIO</p>
     <h1>Hi, I’m Gaurav<span>.</span></h1>
     <h2>AI systems, built from first principles.</h2>
     <p className="mini-intro">AI full-stack engineer and SDET. I build LLM inference engines, learning algorithms, retrieval systems and reliable backend automation — from model internals to production-facing APIs.</p>
     <div className="mini-actions"><a className="mini-primary" href={PERSON.resume} download>Download résumé ↓</a><a className="mini-secondary" href={PERSON.github}>GitHub ↗</a><a className="mini-secondary" href="#work">Explore work ↓</a></div>
    </div>
    <div className="mini-system"><p className="mini-kicker">FROM MODEL TO SYSTEM</p><Flow nodes={['Data','Model','API','Users']}/><svg viewBox="0 0 300 100" role="img" aria-label="Connected layers of a neural network"><g stroke="currentColor" opacity=".28" fill="none">{[20,50,80].flatMap((y)=>[20,50,80].map(z=><path key={y+'-'+z} d={'M 25 '+y+' L 115 '+z+' L 200 '+y+' L 275 50'}/>))}</g>{[[25,'#7c3aed'],[115,'#2563eb'],[200,'#059669'],[275,'#ea580c']].map(([x,c],i)=><g key={x} fill={c}>{(i===3?[50]:[20,50,80]).map(y=><circle key={y} cx={x} cy={y} r={i===3?10:7}/>)}</g>)}</svg><p>Understand → build → measure → improve</p></div>
   </header>
   <section className="mini-section" aria-labelledby="impact-heading"><div className="mini-heading"><div><p className="mini-kicker">01 / PROFESSIONAL IMPACT</p><h2 id="impact-heading">Engineering at scale.</h2></div><p>Health-insurance claims and pre-authorisation</p></div><div className="mini-metrics">{impact.map(([v,l])=><div key={l}><strong>{v}</strong><span>{l}</span></div>)}</div><p className="mini-note">Framework coverage and manual-testing replacement, as reported in my résumé; includes 10+ portals.</p></section>
   <section id="work" className="mini-section" aria-labelledby="work-heading"><div className="mini-heading"><div><p className="mini-kicker">02 / SELECTED PERSONAL PROJECTS</p><h2 id="work-heading">Things I’ve built.</h2></div><Link href="/projects">More projects ↗</Link></div><div className="mini-grid">{projects.map(p=><article className={'mini-card '+p.color} key={p.title}><p className="mini-kicker">{p.area}</p><h3>{p.title}</h3><p>{p.desc}</p><Flow nodes={p.nodes}/><div className="mini-proof"><strong>{p.proof}</strong><span>{p.proofLabel}</span></div><p className="mini-detail">{p.detail}</p><div className="mini-card-footer"><span>{p.stack}</span>{p.slug&&<a href={PERSON.github+'/'+p.slug} target="_blank" rel="noopener noreferrer">Source ↗</a>}</div></article>)}</div><p className="mini-note">Personal-project benchmark results from the résumé; not independently audited or general production performance claims.</p></section>
   <section className="mini-section"><div className="mini-heading"><div><p className="mini-kicker">03 / EXPERIENCE</p><h2>My journey.</h2></div><Link href="/about">Full experience ↗</Link></div><ol className="mini-timeline">{TIMELINE.map(t=><li key={t.title}><time>{t.when}</time><div><h3>{t.title}</h3><p className="mini-org">{t.where}</p><p>{t.points.slice(0,2).join(' ')}</p></div></li>)}</ol></section>
   <section className="mini-section"><div className="mini-heading"><div><p className="mini-kicker">04 / TOOLKIT</p><h2>What I work with.</h2></div></div><div className="mini-skills">{SKILLS.map(s=><div key={s.group}><h3>{s.group}</h3><p>{s.items.join(' · ')}</p></div>)}</div></section>
   <section className="mini-contact" id="contact"><p className="mini-kicker">05 / SAY HELLO</p><h2>Let’s build something useful.</h2><a href={'mailto:'+PERSON.email}>{PERSON.email} ↗</a><div className="mini-extra"><Link href="/lab">Interactive lab</Link><Link href="/writing">Writing</Link><Link href="/ask">Ask my portfolio</Link><Link href="/story">Personal story</Link></div></section>
  </div>
 </main>
}