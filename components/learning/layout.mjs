/* Pure geometry for the learning diagrams: text wrapping, three layouts, and
   the projection that draws one layout either flat or as solid blocks.
   No DOM here, so it runs on the server and in the tests. */

const CHAR = 7.9;   /* a safe average width for 15px Inter */
const LINE = 20;

export function wrapText(text, width) {
  const max = Math.max(8, Math.floor(width / CHAR));
  const lines = [''];
  for (const word of String(text).split(' ')) {
    let rest = word;
    while (rest.length > max) {
      if (lines.at(-1)) lines.push('');
      lines[lines.length - 1] = rest.slice(0, max);
      rest = rest.slice(max);
      lines.push('');
    }
    const last = lines.at(-1);
    if (last && last.length + 1 + rest.length > max) lines.push(rest);
    else lines[lines.length - 1] = last ? `${last} ${rest}` : rest;
  }
  return lines.filter(Boolean);
}

function box(id, kind, text, x, top, w, extra = {}) {
  const pad = kind === 'check' ? 30 : 16;
  const lines = wrapText(text, w - pad * 2);
  const h = Math.max(48, lines.length * LINE + 26 + (extra.tag ? 18 : 0));
  return { id, kind, text, lines, x, y: top + h / 2, w, h, z: 0, ...extra };
}

const bottom = (n) => n.y + n.h / 2;
const top = (n) => n.y - n.h / 2;

export function parseFlow(flow) {
  return flow.map((line) => {
    const [head, ...opts] = line.split(' | ');
    const [, kind, text] = head.match(/^(start|step|check|end): (.+)$/);
    const opt = Object.fromEntries(opts.map((o) => { const i = o.indexOf(': '); return [o.slice(0, i), o.slice(i + 2)]; }));
    return { kind, text, no: opt.no, back: opt.back === undefined ? undefined : Number(opt.back), labels: (opt.labels ?? 'yes,no').split(',') };
  });
}

/* A main column going down, with each "no" answer in a box on the right. */
export function flowLayout(flow) {
  const steps = parseFlow(flow);
  const W = 244;
  const SW = 172;
  const SX = 262;
  const nodes = [];
  const edges = [];
  let y = 0;
  const main = steps.map((s, i) => {
    const node = box(`m${i}`, s.kind, s.text, 0, y, W, { z: i * 15 });
    let height = node.h;
    if (s.no) {
      const side = box(`s${i}`, s.back === undefined ? 'stop' : 'loop', s.no, SX, y, SW, { z: i * 15 });
      height = Math.max(node.h, side.h);
      node.y = y + height / 2;
      side.y = y + height / 2;
      nodes.push(side);
      edges.push({ from: node.id, to: side.id, label: s.labels[1], bad: true, pts: [[W / 2, node.y, node.z], [SX - SW / 2, side.y, side.z]] });
    }
    nodes.push(node);
    y += height + 42;
    return node;
  });
  for (let i = 1; i < main.length; i += 1) {
    const a = main[i - 1];
    const b = main[i];
    edges.push({ from: a.id, to: b.id, label: steps[i - 1].kind === 'check' ? steps[i - 1].labels[0] : '', pts: [[0, bottom(a), a.z], [0, top(b), b.z]] });
  }
  /* Loops run up a lane on the right, one lane per loop so they never overlap. */
  let lane = 0;
  steps.forEach((s, i) => {
    if (s.back === undefined) return;
    const side = nodes.find((n) => n.id === `s${i}`);
    const target = main[s.back];
    const x = SX + SW / 2 + 16 + lane * 12;
    const ty = target.y - (steps[s.back].no ? target.h / 2 - 9 : 0) + (steps[s.back].no ? 0 : lane * 7);
    lane += 1;
    edges.push({
      from: side.id, to: target.id, loop: true, label: '',
      pts: [[SX + SW / 2, side.y, side.z], [x, side.y, side.z], [x, ty, target.z], [W / 2, ty, target.z]],
    });
  });
  return { nodes, edges, order: main.map((n) => n.id) };
}

/* The same chart for a phone: each "no" box sits under its question, so the
   text stays big enough to read. The "yes" line passes it on the left. */
export function flowNarrow(flow) {
  const steps = parseFlow(flow);
  const W = 306;
  const SW = 236;
  const SX = (W - SW) / 2;
  const YES = -W / 2 + 24;
  const nodes = [];
  const edges = [];
  const main = [];
  let y = 0;
  let z = 0;
  let lane = 0;
  steps.forEach((s, i) => {
    const node = box(`m${i}`, s.kind, s.text, 0, y, W, { z });
    if (i) {
      const before = main[i - 1];
      const x = steps[i - 1].no ? YES : 0;
      edges.push({ from: before.id, to: node.id, label: steps[i - 1].no ? steps[i - 1].labels[0] : '', pts: [[x, bottom(before), before.z], [x, top(node), z]] });
    }
    main.push(node);
    nodes.push(node);
    y = bottom(node) + 38;
    z += 10;
    if (!s.no) return;
    const side = box(`s${i}`, s.back === undefined ? 'stop' : 'loop', s.no, SX, y, SW, { z });
    nodes.push(side);
    edges.push({ from: node.id, to: side.id, label: s.labels[1], bad: true, down: true, pts: [[SX, bottom(node), node.z], [SX, top(side), z]] });
    if (s.back !== undefined) {
      const to = main[s.back];
      const x = W / 2 + 14 + lane * 9;
      const ty = to.y + (to.kind === 'check' ? 0 : lane * 7);
      lane += 1;
      edges.push({ from: side.id, to: to.id, loop: true, label: '', pts: [[W / 2, side.y, z], [x, side.y, z], [x, ty, to.z], [W / 2, ty, to.z]] });
    }
    y = bottom(side) + 30;
    z += 10;
  });
  return { nodes, edges, order: main.map((n) => n.id) };
}

/* Short answer, then points hanging off one spine (they are a list,
   not a sequence), then the closing line. */
export function answerLayout({ a, points, end }, narrow = false) {
  const W = narrow ? 322 : 420;
  const PW = W - (narrow ? 34 : 44);
  const left = -W / 2 + 14;
  const nodes = [];
  const edges = [];
  const say = box('a', 'step', `Say first: ${a}`, 0, 0, W, { z: 16 });
  nodes.push(say);
  let y = bottom(say) + 30;
  let z = 16;
  points.forEach((p, i) => {
    z += 10;
    const node = box(`p${i}`, 'point', p, (W - PW) / 2, y, PW, { z });
    nodes.push(node);
    edges.push({ from: 'a', to: node.id, pts: [[left, bottom(say), 16], [left, node.y, z], [node.x - PW / 2, node.y, z]] });
    y = bottom(node) + 16;
  });
  const last = box('e', 'end', `Finish with: ${end}`, 0, y + 24, W, { z: z + 14 });
  nodes.push(last);
  edges.push({ from: 'a', to: 'e', pts: [[left, bottom(say), 16], [left, top(last), last.z]] });
  return { nodes, edges, order: nodes.map((n) => n.id) };
}

/* Wide: a centre with branches on both sides. Narrow: a centre on top with
   branches down a spine, for phones. */
export function mindLayout({ centre, branches }, narrow) {
  const nodes = [];
  const edges = [];
  if (narrow) {
    const root = box('c', 'start', centre, 0, 0, 330);
    nodes.push(root);
    let y = bottom(root) + 26;
    branches.forEach((b, i) => {
      const z = 10 + (i % 2) * 16;
      const node = box(`b${i}`, 'branch', b.text, 20, y, 290, { z, tag: b.topic, href: b.href });
      nodes.push(node);
      edges.push({ from: 'c', to: node.id, pts: [[-150, bottom(root), 0], [-150, node.y, z], [node.x - 145, node.y, z]] });
      y = bottom(node) + 30;
    });
    return { nodes, edges, order: nodes.map((n) => n.id) };
  }
  const half = Math.ceil(branches.length / 2);
  const columns = [branches.slice(0, half), branches.slice(half)].map((list, c) => {
    let y = 0;
    const made = list.map((b, i) => {
      const t = list.length > 1 ? (i / (list.length - 1)) * 2 - 1 : 0;
      const node = box(`b${c * half + i}`, 'branch', b.text, (c ? 1 : -1) * (292 - t * t * 46), y, 236, { z: (1 - t * t) * 36 + (i % 2) * 16 - 20, tag: b.topic, href: b.href });
      y = bottom(node) + 40;
      return node;
    });
    return { made, height: y - 40 };
  });
  const tall = Math.max(...columns.map((c) => c.height));
  const root = box('c', 'start', centre, 0, 0, 168, { z: 40 });
  root.y = tall / 2;
  nodes.push(root);
  columns.forEach(({ made, height }, c) => {
    for (const node of made) {
      node.y += (tall - height) / 2;
      nodes.push(node);
      const sx = c ? 84 : -84;
      const ex = node.x + (c ? -118 : 118);
      const pts = [];
      for (let k = 0; k <= 10; k += 1) {
        const u = k / 10;
        const s = u * u * (3 - 2 * u);
        pts.push([sx + (ex - sx) * u, root.y + (node.y - root.y) * s, 40 + (node.z - 40) * u]);
      }
      edges.push({ from: 'c', to: node.id, pts });
    }
  });
  return { nodes, edges, order: nodes.map((n) => n.id) };
}

/* ----- Projection ---------------------------------------------------------- */

export const REST = { yaw: 0.5, pitch: 0.36 };
const DEPTH = 24;

/* Parallel projection. A flat face stays a parallelogram, so its text can be
   placed with one SVG matrix and stays sharp at any angle. t runs 0 (flat) to
   1 (solid). */
export function camera(t, yaw = REST.yaw, pitch = REST.pitch) {
  const ct = Math.cos(yaw * t);
  const st = Math.sin(yaw * t);
  const cp = Math.cos(pitch * t);
  const sp = Math.sin(pitch * t);
  const point = ([x, y, z]) => {
    const zz = z * t;
    const fwd = -x * st + zz * ct;
    return [x * ct + zz * st, y * cp + fwd * sp, fwd * cp - y * sp];
  };
  return { t, point, matrix: [ct, -st * sp, 0, cp], depth: DEPTH * t };
}

/* A line meets its box on the face you can see, so the arrow is never hidden
   inside the block. */
export function edgePoints(edge, cam) {
  const [a, b] = edge.pts.slice(-2);
  const sideways = a[1] === b[1];
  const leftFace = b[0] > a[0];
  const front = sideways && leftFace !== (cam.matrix[1] <= 0);
  const dz = cam.t ? (front ? DEPTH : -DEPTH) / 2 : 0;
  return edge.pts.map(([x, y, z]) => cam.point([x, y, z + dz]).slice(0, 2));
}

function outline(node) {
  const w = node.w / 2;
  const h = node.h / 2;
  if (node.kind === 'check') return [[-w, 0], [-w + 20, -h], [w - 20, -h], [w, 0], [w - 20, h], [-w + 20, h]];
  const r = node.kind === 'start' || node.kind === 'end' ? Math.min(h, 24) : 10;
  const pts = [];
  for (const [cx, cy, a] of [[w - r, -h + r, -90], [w - r, h - r, 0], [-w + r, h - r, 90], [-w + r, -h + r, 180]]) {
    for (let k = 0; k <= 4; k += 1) {
      const q = ((a + k * 22.5) * Math.PI) / 180;
      pts.push([cx + r * Math.cos(q), cy + r * Math.sin(q)]);
    }
  }
  return pts;
}

const fix = (n) => Math.round(n * 10) / 10;
const path = (pts) => `M${pts.map((p) => `${fix(p[0])} ${fix(p[1])}`).join('L')}Z`;

export function solid(node, cam) {
  const shape = outline(node);
  const at = (p, dz) => cam.point([node.x + p[0], node.y + p[1], node.z + (cam.t ? dz / cam.t : 0)]);
  const front = shape.map((p) => at(p, cam.depth / 2));
  const sides = [];
  if (cam.t > 0.01) {
    const back = shape.map((p) => at(p, -cam.depth / 2));
    shape.forEach((_, i) => {
      const j = (i + 1) % shape.length;
      const quad = [front[i], front[j], back[j], back[i]];
      const area = quad.reduce((s, p, k) => { const n = quad[(k + 1) % 4]; return s + p[0] * n[1] - n[0] * p[1]; }, 0);
      if (area < 0) sides.push(path(quad));
    });
  }
  const o = at([0, 0], cam.depth / 2);
  return { front: path(front), sides: sides.join(''), matrix: [...cam.matrix, o[0], o[1]].map((n) => Math.round(n * 1000) / 1000).join(' '), depth: o[2], pts: front };
}

export function bounds(layout, cam) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  const add = ([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  for (const n of layout.nodes) for (const dx of [-1, 1]) for (const dy of [-1, 1]) for (const dz of [-1, 1]) add(cam.point([n.x + (dx * n.w) / 2, n.y + (dy * n.h) / 2, n.z + (dz * DEPTH) / 2]));
  for (const e of layout.edges) for (const p of e.pts) add(cam.point(p));
  const pad = 12;
  return [x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2].map(fix);
}
