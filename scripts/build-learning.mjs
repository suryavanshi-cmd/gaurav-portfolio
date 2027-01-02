/* Turns the daily practice notes (day-YYYY-MM-DD.md) into the data behind
   /learning. Run: node scripts/build-learning.mjs <folder-with-day-files>
   Only the question, short answer, key points and closing line are kept. Work
   stories and behavioural questions are personal, so they never leave the notes. */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PRIVATE = /vidal|bajaj|esenceweb|ticketsense|evalgate|my work/i;
const clean = (s) => s.replace(/\*\*|`/g, '').replace(/(^|\s)\*([^*]+)\*/g, '$1$2').replace(/\s+/g, ' ').trim().replace(/:$/, '.');

function topicOf(raw) {
  if (/behav/i.test(raw)) return null;
  if (/team/i.test(raw)) return 'Framework';
  if (/llm|ai test/i.test(raw)) return 'AI testing';
  if (/framework|^ci$|agile/i.test(raw) && !/testng/i.test(raw)) return 'Framework';
  for (const t of ['Selenium', 'Playwright', 'TestNG', 'Java', 'API', 'SQL']) if (new RegExp(t, 'i').test(raw)) return t;
  return 'Framework';
}

function parseQuestion(block) {
  const head = block.match(/^## \d+\. \(([^)]+)\) (.+)/);
  if (!head) return null;
  const topic = topicOf(head[1]);
  if (!topic) return null;
  const body = block.replace(/```[\s\S]*?```/g, '');
  const answer = body.match(/\*\*(?:Short|Direct) answer[^*]*\*\*\s*([\s\S]*?)(?=\n\s*\n|\n- |\n\*\*)/);
  const closing = body.match(/\*\*Closing line:\*\*\s*(.+)/);
  const points = [];
  let skip = false;
  for (const line of body.split('\n')) {
    if (/^\*\*/.test(line)) skip = /example|follow-up|closing|sample|story/i.test(line);
    const li = line.match(/^(?:-|\d+\.) (.+)/);
    if (li && !skip && !PRIVATE.test(li[1])) points.push(clean(li[1]));
  }
  return {
    topic,
    q: clean(head[2]),
    a: clean(answer?.[1] ?? ''),
    points: points.slice(0, 6),
    end: clean(closing?.[1] ?? '').replace(/^["“]|["”]$/g, ''),
  };
}

const dir = process.argv[2];
if (!dir) throw new Error('Pass the folder that holds the day-*.md files');
const days = readdirSync(dir).filter((f) => /^day-\d{4}-\d\d-\d\d\.md$/.test(f)).sort().map((file) => {
  const text = readFileSync(join(dir, file), 'utf8').replace(/\r/g, '');
  return {
    n: Number(text.match(/Day (\d+)/)[1]),
    date: file.slice(4, 14),
    items: text.split(/\n(?=## \d+\. )/).slice(1).map(parseQuestion).filter(Boolean),
  };
});
writeFileSync(new URL('../components/learning/days.json', import.meta.url), `${JSON.stringify(days, null, 1)}\n`);
for (const d of days) for (const i of d.items) if (!i.a || !i.end || i.points.length < 2) console.log(`Day ${d.n}: ${i.a ? '' : '[no answer] '}${i.end ? '' : '[no end] '}${i.points.length} points: ${i.q}`);
console.log(days.length, 'days', days.reduce((s, d) => s + d.items.length, 0), 'questions');
