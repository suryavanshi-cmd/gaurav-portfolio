'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { REST, answerLayout, bounds, camera, edgePoints, flowLayout, flowNarrow, mindLayout, solid } from './layout.mjs';

const LINE = 20;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

/* The point a fraction u along a projected line. */
function along(pts, u) {
  const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let left = u * len.reduce((a, b) => a + b, 0);
  for (let i = 0; i < len.length; i += 1) {
    if (left <= len[i] || i === len.length - 1) {
      const k = len[i] ? Math.min(1, left / len[i]) : 0;
      return [mix(pts[i][0], pts[i + 1][0], k), mix(pts[i][1], pts[i + 1][1], k)];
    }
    left -= len[i];
  }
  return pts[0];
}

/* One diagram that is either flat (2D) or solid (3D). Both views are the same
   boxes, and the switch turns one into the other. */
function Canvas({ layout, view, turn, title, active, ball, links, onTurn }) {
  const cam = camera(view, turn.yaw, turn.pitch);
  const frame = useMemo(() => {
    const flat = bounds(layout, camera(0));
    return { flat, deep: bounds(layout, camera(1)) };
  }, [layout]);
  const box = frame.flat.map((n, i) => mix(n, frame.deep[i], view));
  const drag = useRef(null);
  const shapes = layout.nodes.map((n) => ({ n, s: solid(n, cam) })).sort((a, b) => a.s.depth - b.s.depth);

  const down = (e) => {
    if (view < 1 || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag.current = { x: e.clientX, y: e.clientY, ...turn };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    if (!e.buttons) { drag.current = null; return; }
    const dy = e.pointerType === 'mouse' ? e.clientY - d.y : 0;
    if (Math.abs(e.clientX - d.x) + Math.abs(dy) > 4) e.currentTarget.setPointerCapture(e.pointerId);
    onTurn({ yaw: clamp(d.yaw + (e.clientX - d.x) / 220, -0.95, 0.95), pitch: clamp(d.pitch + dy / 260, 0, 0.9) });
  };
  const up = () => { drag.current = null; };

  let ballAt = null;
  if (ball) {
    const edge = layout.edges.find((e) => e.to === ball.to && !e.loop);
    if (edge) ballAt = along(edgePoints(edge, cam), ball.u);
  }

  return (
    <svg
      className={`ld-svg${view === 1 ? ' is-3d' : ''}`}
      viewBox={box.join(' ')}
      style={{ aspectRatio: `${frame.flat[2]} / ${frame.flat[3]}`, maxWidth: frame.flat[2] * 1.06 }}
      role={links ? 'group' : 'img'}
      aria-label={title}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      {layout.edges.map((e) => {
        const pts = edgePoints(e, cam);
        const [a, b] = pts.slice(-2);
        const angle = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
        const mid = e.label ? along(pts, 0.46) : null;
        const side = e.bad && !e.down;
        return (
          <g key={`${e.from}-${e.to}-${e.loop ? 'l' : ''}`} className={`ld-edge${e.loop ? ' is-loop' : ''}${e.bad ? ' is-no' : ''}`}>
            <polyline points={pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')} />
            <path d="M0 0L-9 -5L-9 5Z" transform={`translate(${b[0].toFixed(1)} ${b[1].toFixed(1)}) rotate(${angle.toFixed(1)})`} />
            {mid ? <text x={mid[0] + (side ? 0 : 9)} y={mid[1] + (side ? -7 : 5)} textAnchor={side ? 'middle' : 'start'}>{e.label}</text> : null}
          </g>
        );
      })}
      {shapes.map(({ n, s }) => {
        const extra = n.tag ? 18 : 0;
        const y0 = -((n.lines.length * LINE + extra) / 2) + 15;
        const body = (
          <>
            {s.sides ? <path className="ld-side" d={s.sides} /> : null}
            <path className="ld-front" d={s.front} />
            <g transform={`matrix(${s.matrix})`}>
              {n.tag ? <text className="ld-tag" y={y0 - 1} textAnchor="middle">{n.tag}</text> : null}
              {n.lines.map((line, i) => <text key={i} y={y0 + extra + i * LINE} textAnchor="middle">{line}</text>)}
            </g>
          </>
        );
        const cls = `ld-node k-${n.kind}${n.tag ? ` t-${n.tag.toLowerCase().replace(/\W+/g, '-')}` : ''}${active === n.id ? ' is-active' : ''}${active && active !== n.id ? ' is-dim' : ''}`;
        return links && n.href
          ? <a key={n.id} href={n.href} className={cls} aria-label={`${n.tag}: ${n.text}`}>{body}</a>
          : <g key={n.id} className={cls}>{body}</g>;
      })}
      {ballAt ? <circle className="ld-ball" cx={ballAt[0]} cy={ballAt[1]} r="8" /> : null}
    </svg>
  );
}

const MAKE = { flow: (d) => flowLayout(d), answer: (d) => answerLayout(d), mind: (d) => mindLayout(d, false) };
const MAKE_NARROW = { flow: (d) => flowNarrow(d), answer: (d) => answerLayout(d, true), mind: (d) => mindLayout(d, true) };

export default function Diagram({ type, data, title, start3d = false }) {
  const wide = useMemo(() => MAKE[type](data), [type, data]);
  const narrow = useMemo(() => MAKE_NARROW[type](data), [type, data]);
  const [solidOn, setSolidOn] = useState(start3d);
  const [view, setView] = useState(start3d ? 1 : 0);
  const [turn, setTurn] = useState(REST);
  const [step, setStep] = useState(-1);
  const [ball, setBall] = useState(null);
  const [playing, setPlaying] = useState(false);
  const raf = useRef(0);
  const viewRef = useRef(view);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const show = (on) => {
    setSolidOn(on);
    setTurn(REST);
    cancelAnimationFrame(raf.current);
    const from = viewRef.current;
    const to = on ? 1 : 0;
    const set = (v) => { viewRef.current = v; setView(v); };
    if (reduced()) { set(to); return; }
    const t0 = performance.now();
    const tick = (now) => {
      const u = clamp((now - t0) / 650, 0, 1);
      set(u === 1 ? to : mix(from, to, 1 - (1 - u) ** 3));
      if (u < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  const order = wide.order;
  /* Each step: the ball rolls in, then the box stays lit long enough to read. */
  useEffect(() => {
    if (!playing) return undefined;
    if (step >= order.length) { setPlaying(false); setStep(-1); setBall(null); return undefined; }
    const node = wide.nodes.find((n) => n.id === order[step]);
    const hold = 1100 + node.text.length * 38;
    let frame = 0;
    const t0 = performance.now();
    if (!reduced() && step > 0) {
      const roll = (now) => {
        const u = clamp((now - t0) / 550, 0, 1);
        setBall(u < 1 ? { to: node.id, u } : null);
        if (u < 1) frame = requestAnimationFrame(roll);
      };
      frame = requestAnimationFrame(roll);
    }
    const timer = setTimeout(() => setStep((s) => s + 1), hold);
    return () => { clearTimeout(timer); cancelAnimationFrame(frame); };
  }, [playing, step, order, wide]);

  const play = () => {
    setBall(null);
    if (playing) { setPlaying(false); setStep(-1); return; }
    setStep(0);
    setPlaying(true);
  };

  const active = playing ? order[step] : null;
  const shared = { view, turn, title, onTurn: setTurn, active, ball };
  const nudge = (by) => setTurn((t) => ({ ...t, yaw: clamp(t.yaw + by, -0.95, 0.95) }));

  return (
    <div className="ld">
      <div className="ld-bar">
        <div className="ld-switch" role="group" aria-label={`View: ${title}`}>
          <button type="button" aria-pressed={!solidOn} onClick={() => show(false)}>2D</button>
          <button type="button" aria-pressed={solidOn} onClick={() => show(true)}>3D</button>
        </div>
        {type === 'mind' ? null : (
          <button type="button" className="ld-btn" onClick={play}>{playing ? 'Stop' : 'Play steps'}</button>
        )}
        {solidOn ? (
          <>
            <button type="button" className="ld-btn" aria-label="Turn left" onClick={() => nudge(-0.25)}>←</button>
            <button type="button" className="ld-btn" aria-label="Turn right" onClick={() => nudge(0.25)}>→</button>
            <span className="ld-hint">Drag to turn</span>
          </>
        ) : null}
      </div>
      <div className="ld-wide"><Canvas layout={wide} links={type === 'mind'} {...shared} /></div>
      <div className="ld-narrow"><Canvas layout={narrow} links={type === 'mind'} {...shared} /></div>
      {type === 'mind' ? null : (
        <ol className="sr-only">
          {wide.order.map((id) => {
            const side = wide.nodes.find((n) => n.id === id.replace('m', 's') && id.startsWith('m'));
            return <li key={id}>{wide.nodes.find((n) => n.id === id).text}{side ? ` If no: ${side.text}` : ''}</li>;
          })}
        </ol>
      )}
    </div>
  );
}
