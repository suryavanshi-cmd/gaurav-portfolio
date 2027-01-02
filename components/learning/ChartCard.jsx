import Diagram from './Diagram';

const slug = (s) => s.toLowerCase().replace(/\W+/g, '-');

/* One question: what to say on the left, the chart on the right. */
export default function ChartCard({ chart, n }) {
  return (
    <article id={chart.id} className="lc" aria-labelledby={`${chart.id}-title`}>
      <div className="lc-text">
        <p className={`lc-topic t-${slug(chart.topic)}`}>{n ? `${n}. ` : ''}{chart.topic}</p>
        <h3 id={`${chart.id}-title`}>{chart.q}</h3>
        <p className="lc-say"><b>Say this first</b>{chart.say}</p>
        <p className="lc-remember"><b>Remember</b>{chart.remember}</p>
        {chart.code ? (
          <details className="lc-code">
            <summary>Show the key code</summary>
            <pre tabIndex={0} aria-label={`Code: ${chart.short}`}><code>{chart.code}</code></pre>
          </details>
        ) : null}
      </div>
      <Diagram type="flow" data={chart.flow} title={`Flow chart: ${chart.short}`} />
    </article>
  );
}
