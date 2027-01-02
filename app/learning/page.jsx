import './learning.css';
import ChartCard from '../../components/learning/ChartCard';
import Diagram from '../../components/learning/Diagram';
import { DAY32, TOPICS } from '../../components/learning/charts';
import days from '../../components/learning/days.json';
import { dayLabel } from '../../components/learning/format';

export const metadata = {
  title: 'Learning: test automation in pictures',
  description: 'Selenium, Playwright, TestNG, API, SQL and AI testing as simple flow charts and mind maps, in 2D and 3D.',
  alternates: { canonical: '/learning' },
  robots: { index: false, follow: true },
};

const branch = (c) => ({ text: c.short, topic: c.topic, href: `#${c.id}` });

export default function LearningPage() {
  return (
    <main id="main" className="learn-page">
      <section className="page-head">
        <div className="wrap">
          <h1 className="display">Test automation in pictures</h1>
          <p className="lede">Flow charts and mind maps in simple English. Switch any picture between 2D and 3D, or press Play to follow it step by step.</p>
          <nav className="jump" aria-label="On this page">
            <a href="#day-32">Day 32 <b>{DAY32.length}</b></a>
            <a href="#topics">Main topics <b>{TOPICS.length}</b></a>
            <a href="#days">All days <b>{days.length}</b></a>
          </nav>
        </div>
      </section>

      <section id="day-32" className="solid learn-sec" aria-labelledby="day-32-title">
        <div className="wrap">
          <h2 id="day-32-title" className="headline">Day 32</h2>
          <p>2 January 2027. Ten questions on one map. Pick a box to open its flow chart.</p>
          <Diagram type="mind" data={{ centre: 'Day 32', branches: DAY32.map(branch) }} title="Mind map: Day 32" start3d />
        </div>
        <div className="wrap" style={{ marginTop: 48 }}>
          {DAY32.map((c, i) => <ChartCard key={c.id} chart={c} n={i + 1} />)}
        </div>
      </section>

      <section id="topics" className="solid learn-sec" aria-labelledby="topics-title">
        <div className="wrap">
          <h2 id="topics-title" className="headline">Main topics</h2>
          <p>The ideas that come up in almost every interview.</p>
          <Diagram type="mind" data={{ centre: 'Test automation', branches: TOPICS.map(branch) }} title="Mind map: main topics" />
        </div>
        <div className="wrap" style={{ marginTop: 48 }}>
          {TOPICS.map((c) => <ChartCard key={c.id} chart={c} />)}
        </div>
      </section>

      <section id="days" className="solid learn-sec" aria-labelledby="days-title">
        <div className="wrap">
          <h2 id="days-title" className="headline">All days</h2>
          <p>Each day has its own mind map, and a picture of how to answer every question.</p>
          <ol className="day-list" reversed>
            {[...days].reverse().map((d) => (
              <li key={d.n}><a href={`/learning/day/${d.n}`}><b>Day {d.n}</b><span>{dayLabel(d.date)}</span></a></li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  );
}
