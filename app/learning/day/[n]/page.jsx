import '../../learning.css';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Diagram from '../../../../components/learning/Diagram';
import days from '../../../../components/learning/days.json';
import { dayLabel } from '../../../../components/learning/format';

export const dynamicParams = false;
export const generateStaticParams = () => days.map((d) => ({ n: String(d.n) }));

const find = async (params) => {
  const { n } = await params;
  return days.find((d) => String(d.n) === n);
};

export async function generateMetadata({ params }) {
  const day = await find(params);
  if (!day) return {};
  return {
    title: `Day ${day.n}: questions in pictures`,
    description: `Day ${day.n} of SDET practice: ${day.items.length} questions as a mind map and simple answer charts.`,
    alternates: { canonical: `/learning/day/${day.n}` },
    robots: { index: false, follow: true },
  };
}

/* A short label for the map: whole words, up to a readable length. */
function brief(q) {
  if (q.length <= 62) return q;
  return `${q.slice(0, 60).replace(/\s+\S*$/, '').replace(/[,.:;]$/, '')}…`;
}

export default async function DayPage({ params }) {
  const day = await find(params);
  if (!day) notFound();
  const branches = day.items.map((item, i) => ({ text: brief(item.q), topic: item.topic, href: `#q${i + 1}` }));

  return (
    <main id="main" className="learn-page">
      <section className="page-head">
        <div className="wrap">
          <p className="eyebrow"><Link href="/learning">Learning</Link></p>
          <h1 className="display">Day {day.n}</h1>
          <p className="lede">{dayLabel(day.date)}. Pick a box on the map to see how to answer that question.</p>
        </div>
      </section>
      <section className="solid learn-sec" aria-label={`Day ${day.n} questions`}>
        <div className="wrap">
          <Diagram type="mind" data={{ centre: `Day ${day.n}`, branches }} title={`Mind map: Day ${day.n}`} />
        </div>
        <div className="wrap" style={{ marginTop: 48 }}>
          {day.items.map((item, i) => (
            <article key={item.q} id={`q${i + 1}`} className="da" aria-labelledby={`q${i + 1}-title`}>
              <p className={`lc-topic t-${item.topic.toLowerCase().replace(/\W+/g, '-')}`}>{i + 1}. {item.topic}</p>
              <h2 id={`q${i + 1}-title`}>{item.q}</h2>
              <Diagram type="answer" data={item} title={`How to answer: ${item.q}`} />
            </article>
          ))}
          <nav className="day-nav" aria-label="Other days">
            {day.n > 1 ? <Link href={`/learning/day/${day.n - 1}`}>← Day {day.n - 1}</Link> : <span />}
            <Link href="/learning">All days</Link>
            {day.n < days.length ? <Link href={`/learning/day/${day.n + 1}`}>Day {day.n + 1} →</Link> : <span />}
          </nav>
        </div>
      </section>
    </main>
  );
}
