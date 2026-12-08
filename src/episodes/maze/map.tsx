// MAP agent: the chalk line (the method AND the map), the chalk X's on dead ends, wet footprints, the paper-route overlay
// and the glowing top-down map at the REVEAL. Pure function of t.
// Model: the chalk line is a 3D polyline at hand height (Z_HIP above the ground) hugging the hedge on his RIGHT, built as
// the right-hand offset (O px) of his cell-centre route (AT_KEYS): right turns cut the inner corner, left turns round the
// outer corner, a U-turn out of a dead end wraps round the end wall. Each piece is drawn in the MapRow of the cell row it
// sits in, so later rows' hedges hide it exactly like they hide him. In the REVEAL the height goes to 0 (flat map).
// Assumption: hedge half-thickness ~14 px (world.tsx); the line sits ~4 px in front of the hedge face.
import React from "react";
import { clamp, ease, hash, lerp } from "../../kit/core";
import { CELL, CHALK, GOLD, MAZE_X0, MAZE_Y0, RED, WORDS, revealAt, tiltAt } from "./tl";
import { AT_KEYS, MAZE_H, P_KEYS, P_PAPER, X_MARKS } from "./mazeData";

type V2 = [number, number];
const HT = 15;                    // hedge half thickness (world.tsx TH = 30)
const LEAN_CX = 540;              // world.tsx perspective lean: at height z, x -> CX + (x - CX) * (1 + 0.1 z / 150)
const lean = (x: number, z: number) => LEAN_CX + (x - LEAN_CX) * (1 + (0.1 * z) / 150);
const SOUTH_H = 44;               // world.tsx: the south border is a low box hedge
const O = CELL / 2 - HT - 4;      // chalk offset from the path centre line = 47
const Z_HIP = 80;                 // hand height of the chalk on the hedge (world px, 3/4 view)
const Z_X = 100;                  // centre height of an X on a hedge face
const XS = 26;                    // X half size
const CHALK_FROM = 150, CHALK_END = 504;
const PULSE: V2 = [648, 694];     // the reveal pulse runs START -> EXIT along the whole route
const TRACE_END = 504;
const fadeAll = (t: number) => (t < 715 ? 1 : clamp(1 - (t - 715) / 28)); // back to a clean maze for the loop
const bump = (x: number) => Math.exp(-x * x);

// ---------------------------------------------------------------- the trace (plan coords + time)
type Node = { c: V2; tIn: number; tOut: number };
const nodesOf = (keys: [number, number, number][]): Node[] => {
  const out: Node[] = [];
  for (const [f, x, y] of keys) {
    const l = out[out.length - 1];
    if (l && l.c[0] === x && l.c[1] === y) l.tOut = f; else out.push({ c: [x, y], tIn: f, tOut: f });
  }
  return out;
};
const ctr = (c: V2): V2 => [(c[0] + 0.5) * CELL, (c[1] + 0.5) * CELL];
const rgt = (d: V2): V2 => [-d[1], d[0]];
const dirOf = (a: Node, b: Node): V2 => [Math.sign(b.c[0] - a.c[0]), Math.sign(b.c[1] - a.c[1])];
type TP = { x: number; y: number; t: number };
const buildTrace = (): TP[] => {
  const ns = nodesOf(AT_KEYS);
  ns.push({ c: [3, -1], tIn: 506, tOut: 506 }); // he goes out north through the gate
  const pts: TP[] = [];
  const push = (p: V2, t: number) => pts.push({ x: p[0], y: p[1], t });
  // start at the centre of the start circle (only seen in the reveal; the real chalk starts at 150)
  {
    const c0 = ctr(ns[0].c), r0 = rgt(dirOf(ns[0], ns[1]));
    push(c0, ns[0].tOut - 4);
    push([c0[0] + O * r0[0], c0[1] + O * r0[1]], ns[0].tOut);
  }
  for (let i = 1; i < ns.length - 1; i++) {
    const n = ns[i], c = ctr(n.c), d1 = dirOf(ns[i - 1], n), d2 = dirOf(n, ns[i + 1]), r1 = rgt(d1), r2 = rgt(d2);
    if (d1[0] === d2[0] && d1[1] === d2[1]) {
      push([c[0] + O * r1[0], c[1] + O * r1[1]], n.tIn);
      if (n.tOut > n.tIn) push([c[0] + O * r1[0], c[1] + O * r1[1]], n.tOut);
    } else if (d1[0] === -d2[0] && d1[1] === -d2[1]) {
      // dead end: the line wraps round the end wall (right-hand rule)
      const tw = n.tIn + 0.45 * Math.max(4, n.tOut - n.tIn);
      push([c[0] + O * r1[0] + O * d1[0], c[1] + O * r1[1] + O * d1[1]], n.tIn);
      push([c[0] - O * r1[0] + O * d1[0], c[1] - O * r1[1] + O * d1[1]], tw);
      if (n.tOut > tw) push([c[0] - O * r1[0] + O * d1[0], c[1] - O * r1[1] + O * d1[1]], n.tOut);
    } else {
      push([c[0] + O * (r1[0] + r2[0]), c[1] + O * (r1[1] + r2[1])], n.tIn);
      if (n.tOut > n.tIn) push([c[0] + O * (r1[0] + r2[0]), c[1] + O * (r1[1] + r2[1])], n.tOut);
    }
  }
  const last = ctr(ns[ns.length - 2].c);
  push([last[0] + O, -8], TRACE_END); // ends between the gate posts
  return pts;
};
type Seg = { ax: number; ay: number; bx: number; by: number; ja: number; jb: number; t0: number; t1: number; row: number };
const wob = (x: number, y: number) => (hash(Math.round(x) * 0.37 + Math.round(y) * 1.91) - 0.5) * 2.4;
const buildSegs = (pts: TP[]): Seg[] => {
  const segs: Seg[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 0.01) continue;
    // cut points: grid-line crossings in y + a ~14 px subdivision (hand wobble)
    const us = new Set<number>([0, 1]);
    const n = Math.ceil(len / 14);
    for (let k = 1; k < n; k++) us.add(k / n);
    if (b.y !== a.y) {
      const lo = Math.min(a.y, b.y), hi = Math.max(a.y, b.y);
      for (let L = Math.ceil(lo / CELL); L * CELL < hi; L++) if (L * CELL > lo) us.add((L * CELL - a.y) / (b.y - a.y));
    }
    const u = [...us].sort((p, q) => p - q);
    for (let k = 0; k < u.length - 1; k++) {
      const ax = lerp(a.x, b.x, u[k]), ay = lerp(a.y, b.y, u[k]), bx = lerp(a.x, b.x, u[k + 1]), by = lerp(a.y, b.y, u[k + 1]);
      segs.push({ ax, ay, bx, by, ja: wob(ax, ay), jb: wob(bx, by), t0: lerp(a.t, b.t, u[k]), t1: lerp(a.t, b.t, u[k + 1]),
        row: Math.min(MAZE_H - 1, Math.max(0, Math.floor((ay + by) / 2 / CELL))) });
    }
  }
  return segs;
};
const SEGS = buildSegs(buildTrace());
const SEGS_BY_ROW: Seg[][] = Array.from({ length: MAZE_H }, (_, r) => SEGS.filter((s) => s.row === r));

type View = { rv: number; tl: number; zf: number };
const viewAt = (t: number): View => { const rv = revealAt(t); return { rv, tl: tiltAt(t), zf: 1 - rv }; };
const prj = (v: View, x: number, y: number, j: number): V2 => [lean(MAZE_X0 + x, v.zf * Z_HIP), MAZE_Y0 + y * v.tl - v.zf * Z_HIP + j * (1 - 0.7 * v.rv)];
const f1 = (n: number) => n.toFixed(1);

/** screen path of the trace pieces inside the time window [wa, wb]; returns the path and the growing tip (if inside) */
const tracePath = (segs: Seg[], v: View, wa: number, wb: number): { d: string; tip: V2 | null } => {
  let d = "", lx = NaN, ly = NaN, tip: V2 | null = null;
  for (const s of segs) {
    if (s.t1 <= wa || s.t0 >= wb) continue;
    const ua = clamp((wa - s.t0) / (s.t1 - s.t0)), ub = clamp((wb - s.t0) / (s.t1 - s.t0));
    if (ub <= ua) continue;
    const ax = lerp(s.ax, s.bx, ua), ay = lerp(s.ay, s.by, ua), bx = lerp(s.ax, s.bx, ub), by = lerp(s.ay, s.by, ub);
    const [px, py] = prj(v, ax, ay, lerp(s.ja, s.jb, ua)), [qx, qy] = prj(v, bx, by, lerp(s.ja, s.jb, ub));
    if (!(Math.abs(px - lx) < 0.05 && Math.abs(py - ly) < 0.05)) d += `M${f1(px)} ${f1(py)}`;
    d += `L${f1(qx)} ${f1(qy)}`;
    lx = qx; ly = qy;
    if (ub < 1) tip = [qx, qy];
  }
  return { d, tip };
};

// ---------------------------------------------------------------- chalk style
const Chalk: React.FC<{ d: string; w?: number; glow?: number; o?: number }> = ({ d, w = 5, glow = 0, o = 1 }) => (
  <g opacity={o} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke={glow > 0.01 ? "#fff3cf" : CHALK} strokeWidth={w * (3.2 + 2 * glow)} opacity={0.12 + 0.3 * glow} />
    <path d={d} stroke={CHALK} strokeWidth={w * 1.45} strokeDasharray="1.2 3.1 2.4 4.6 0.8 2.7" opacity={0.32} />
    <path d={d} stroke={CHALK} strokeWidth={w} opacity={0.9} />
    <path d={d} stroke="#a9a4bb" strokeWidth={w * 0.8} strokeDasharray="2.1 4.3 1.0 6.2 3.3 3.9" opacity={0.5} />
    <path d={d} stroke="#ffffff" strokeWidth={w * 0.3} opacity={0.95} />
  </g>
);

// ---------------------------------------------------------------- X marks
type XM = { f: number; c: V2; d1: V2; slot: number; order: number };
const XMS: XM[] = X_MARKS.map(([f, cx, cy], order) => {
  // the direction he walked INTO the dead end -> its end wall
  let i = 0;
  for (let k = 0; k < AT_KEYS.length; k++) if (AT_KEYS[k][0] <= f) i = k;
  let j = i;
  while (j > 0 && AT_KEYS[j][1] === cx && AT_KEYS[j][2] === cy) j--;
  const d1: V2 = [Math.sign(cx - AT_KEYS[j][1]), Math.sign(cy - AT_KEYS[j][2])];
  const endN = d1[1] === -1;
  // an end wall facing the camera gets the X on its face; otherwise the dead end's front hedge (its south side) carries it
  return { f, c: [cx, cy], d1, slot: endN ? cy : cy + 1, order };
});
const pulseTimeOf = (f: number) => lerp(PULSE[0], PULSE[1], f / TRACE_END);
const XMark: React.FC<{ t: number; x: XM; v: View }> = ({ t, x, v }) => {
  const q = t - x.f;
  if (q < 0) return null;
  const low = x.slot >= MAZE_H, zx = (low ? SOUTH_H / 2 : Z_X) * v.zf;
  const fx = lean(MAZE_X0 + (x.c[0] + 0.5) * CELL, zx), fy = MAZE_Y0 + (x.slot * CELL + HT) * v.tl - zx;
  const gx = MAZE_X0 + (x.c[0] + 0.5 + 0.12 * x.d1[0]) * CELL, gy = MAZE_Y0 + (x.c[1] + 0.5 + 0.12 * x.d1[1]) * CELL * v.tl;
  const e = ease.inOut(v.rv);
  const cx = lerp(fx, gx, e), cy = lerp(fy, gy, e);
  const pb = bump((t - pulseTimeOf(x.f)) / 5);
  const s = lerp(low ? 19 : XS, 30, e) * (1 + 0.45 * pb);
  const p1 = ease.out(q / 3.5), p2 = ease.out((q - 3.5) / 3.5);
  const a: V2 = [-s, -0.86 * s], b: V2 = [s * 1.04, 0.9 * s], c: V2 = [s * 0.98, -0.92 * s], dd: V2 = [-s * 0.96, 0.84 * s];
  let d = `M${f1(a[0])} ${f1(a[1])}L${f1(lerp(a[0], b[0], p1))} ${f1(lerp(a[1], b[1], p1))}`;
  if (p2 > 0) d += `M${f1(c[0])} ${f1(c[1])}L${f1(lerp(c[0], dd[0], p2))} ${f1(lerp(c[1], dd[1], p2))}`;
  const fresh = bump((q - 7) / 6); // a short flash as it is finished
  return (
    <g transform={`translate(${f1(cx)} ${f1(cy)})`}>
      {pb > 0.02 && <circle r={s * 1.6} fill="url(#mzXGlow)" opacity={pb} />}
      <Chalk d={d} w={6.2 * (1 + 0.25 * pb)} glow={Math.max(0.35 * fresh, pb, 0.6 * v.rv)} />
    </g>
  );
};

// ---------------------------------------------------------------- footprints
type FP = { x: number; y: number; a: number; t: number; row: number };
const buildPrints = (keys: [number, number, number][], off: V2, seed: number): FP[] => {
  const out: FP[] = [];
  const SP = 22;
  let carry = SP * 0.5, side = 1, k = 0;
  for (let i = 0; i < keys.length - 1; i++) {
    const [fa, xa, ya] = keys[i], [fb, xb, yb] = keys[i + 1];
    if (xa === xb && ya === yb) continue;
    const A = ctr([xa, ya]), B = ctr([xb, yb]), len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const ux = (B[0] - A[0]) / len, uy = (B[1] - A[1]) / len;
    let s = carry;
    for (; s < len; s += SP) {
      const u = s / len, j = (hash(seed + k++ * 3.7) - 0.5) * 2.5;
      const x = A[0] + ux * s - uy * 5 * side + off[0] + j, y = A[1] + uy * s + ux * 5 * side + off[1];
      out.push({ x, y, a: (Math.atan2(uy, ux) * 180) / Math.PI, t: lerp(fa, fb, u), row: Math.min(MAZE_H - 1, Math.max(0, Math.floor(y / CELL))) });
      side = -side;
    }
    carry = s - len;
  }
  return out;
};
const PRINTS_AT = buildPrints(AT_KEYS, [-3, -3], 11);
const PRINTS_P = buildPrints(P_KEYS, [6, 5], 29);
const byRow = (a: FP[]) => Array.from({ length: MAZE_H }, (_, r) => a.filter((p) => p.row === r));
const PR_AT = byRow(PRINTS_AT), PR_P = byRow(PRINTS_P);
const Prints: React.FC<{ t: number; ps: FP[]; v: View; col: string; base: number }> = ({ t, ps, v, col, base }) => (
  <g fill={col}>
    {ps.map((p, i) => {
      const age = t - p.t;
      if (age <= 0) return null;
      const o = lerp(base * (0.38 + 0.62 * Math.exp(-age / 170)) * clamp(age / 3), base * 1.45, v.rv);
      if (o < 0.01) return null;
      const x = MAZE_X0 + p.x, y = MAZE_Y0 + p.y * v.tl;
      return (
        <g key={i} transform={`translate(${f1(x)} ${f1(y)}) scale(1 ${v.tl.toFixed(3)}) rotate(${p.a.toFixed(0)})`} opacity={o}>
          <ellipse cx={1.2} rx={3.6} ry={2.3} />
          <ellipse cx={-3.4} rx={1.9} ry={1.7} />
        </g>
      );
    })}
  </g>
);

// ---------------------------------------------------------------- exports
export const MapDefs: React.FC = () => (
  <defs>
    <radialGradient id="mzXGlow">
      <stop offset="0" stopColor="#fff6d8" stopOpacity={0.75} />
      <stop offset="0.5" stopColor={GOLD} stopOpacity={0.25} />
      <stop offset="1" stopColor={GOLD} stopOpacity={0} />
    </radialGradient>
    <radialGradient id="mzTip">
      <stop offset="0" stopColor="#ffffff" stopOpacity={1} />
      <stop offset="0.35" stopColor={CHALK} stopOpacity={0.55} />
      <stop offset="1" stopColor={CHALK} stopOpacity={0} />
    </radialGradient>
    <filter id="mzMapBlur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="7" /></filter>
  </defs>
);

/** chalk line + X marks + footprints belonging to row `row` (drawn right after that row's hedges) */
export const MapRow: React.FC<{ t: number; row: number }> = ({ t, row }) => {
  const m = fadeAll(t);
  if (m <= 0 || t <= 0) return null;
  const v = viewAt(t);
  const tp = t < CHALK_FROM ? null : tracePath(SEGS_BY_ROW[row], v, CHALK_FROM, Math.min(t, CHALK_END));
  const growing = t > CHALK_FROM && t < CHALK_END;
  return (
    <g opacity={m}>
      <Prints t={t} ps={PR_AT[row]} v={v} col="#eef3ff" base={0.32} />
      <Prints t={t} ps={PR_P[row]} v={v} col="#a7adb8" base={0.36} />
      {tp && tp.d && <Chalk d={tp.d} glow={0.25 * v.rv} />}
      {growing && tp && tp.tip && (
        <g transform={`translate(${f1(tp.tip[0])} ${f1(tp.tip[1])})`}>
          <circle r={11} fill="url(#mzTip)" />
          <circle r={2.6} fill="#ffffff" />
        </g>
      )}
      {XMS.filter((x) => x.slot === row).map((x) => <XMark key={x.order} t={t} x={x} v={v} />)}
    </g>
  );
};

// ---------------------------------------------------------------- MapTop: paper overlay + the reveal
const paperCorners = (): V2[] => {
  const out: V2[] = [];
  for (let i = 0; i < P_PAPER.length; i++) {
    const p = P_PAPER[i], a = P_PAPER[i - 1], b = P_PAPER[i + 1];
    if (a && b && b[0] - p[0] === p[0] - a[0] && b[1] - p[1] === p[1] - a[1]) continue; // collinear
    out.push(ctr(p));
  }
  // his page says: keep going (west) -> straight into the hedge
  const l = P_PAPER[P_PAPER.length - 1], pl = P_PAPER[P_PAPER.length - 2];
  const dx = Math.sign(l[0] - pl[0]), dy = Math.sign(l[1] - pl[1]);
  const c = ctr(l);
  out.push([c[0] + dx * (CELL / 2 - HT - 3), c[1] + dy * (CELL / 2 - HT - 3)]);
  return out;
};
const PAPER = paperCorners();
const PaperOverlay: React.FC<{ t: number; v: View }> = ({ t, v }) => {
  const [a, b] = WORDS.PAPER_OVERLAY;
  if (t < a || t > b) return null;
  const o = clamp((t - a) / 3) * clamp((b - t) / 6);
  const q = ease.inOut((t - a - 1) / 12);
  const pts = PAPER.map(([x, y]) => [MAZE_X0 + x, MAZE_Y0 + y * v.tl] as V2);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${f1(p[0])} ${f1(p[1])}`).join("");
  const x0 = MAZE_X0, x1 = MAZE_X0 + 7 * CELL, y0 = MAZE_Y0, y1 = MAZE_Y0 + MAZE_H * CELL * v.tl;
  let grid = "";
  for (let x = x0; x <= x1 + 0.1; x += CELL / 4) grid += `M${f1(x)} ${f1(y0)}V${f1(y1)}`;
  for (let y = 0; y <= MAZE_H * CELL + 0.1; y += CELL / 4) grid += `M${f1(x0)} ${f1(y0 + y * v.tl)}H${f1(x1)}`;
  const end = pts[pts.length - 1], prev = pts[pts.length - 2];
  const ang = (Math.atan2(end[1] - prev[1], end[0] - prev[0]) * 180) / Math.PI;
  const hit = clamp((t - a - 12) / 3);
  const blue = "#3f86ff";
  const dash = `${q.toFixed(4)} 2`;
  return (
    <g opacity={o}>
      <rect x={x0 - 10} y={y0 - 10} width={x1 - x0 + 20} height={y1 - y0 + 20} fill="#e9f0ff" opacity={0.08} rx={6} />
      <path d={grid} stroke="#9cc0ff" strokeWidth={0.9} opacity={0.16} fill="none" />
      <path d={d} pathLength={1} strokeDasharray={dash} stroke="#bcd6ff" strokeWidth={12} opacity={0.3} fill="none" strokeLinejoin="round" />
      <path d={d} pathLength={1} strokeDasharray={dash} stroke={blue} strokeWidth={4.6} fill="none" strokeLinejoin="miter" strokeLinecap="butt" />
      <path d={d} pathLength={1} strokeDasharray={dash} stroke="#d8e7ff" strokeWidth={1.2} opacity={0.7} fill="none" transform="translate(0.8 -0.8)" />
      {pts.slice(0, -1).map((p, i) => (i / (pts.length - 1) <= q ? <circle key={i} cx={p[0]} cy={p[1]} r={4.2} fill={blue} stroke="#e8f1ff" strokeWidth={1.4} /> : null))}
      {hit > 0 && (
        <g transform={`translate(${f1(end[0])} ${f1(end[1])}) rotate(${ang.toFixed(1)})`}>
          <path d="M-16 -11L0 0L-16 11" stroke={blue} strokeWidth={4.6} fill="none" strokeLinejoin="miter" />
          <g stroke={RED} strokeWidth={3.4} strokeLinecap="round" opacity={hit}>
            {[-130, -160, 160, 130].map((r, i) => {
              const L = 8 + 8 * hit, rr = (r * Math.PI) / 180, c0 = Math.cos(rr), s0 = Math.sin(rr);
              return <path key={i} d={`M${f1(6 * c0)} ${f1(6 * s0)}L${f1((6 + L) * c0)} ${f1((6 + L) * s0)}`} />;
            })}
          </g>
        </g>
      )}
    </g>
  );
};

const Reveal: React.FC<{ t: number; v: View; m: number }> = ({ t, v, m }) => {
  const g = ease.inOut(clamp((v.rv - 0.3) / 0.55)) * m;
  if (g <= 0.005) return null;
  const all = tracePath(SEGS, v, -10, TRACE_END + 1).d;
  const tau = lerp(-4, TRACE_END, clamp((t - PULSE[0]) / (PULSE[1] - PULSE[0])));
  const pulse = t > PULSE[0] && t < PULSE[1] + 6 ? tracePath(SEGS, v, tau - 60, tau).d : "";
  const [sx, sy] = prj(v, SEGS[0].ax, SEGS[0].ay, 0);
  const lastS = SEGS[SEGS.length - 1], [ex, ey] = prj(v, lastS.bx, lastS.by, 0);
  return (
    <g opacity={g} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={all} stroke={GOLD} strokeWidth={22} opacity={0.4} filter="url(#mzMapBlur)" />
      <path d={all} stroke="#fff1c8" strokeWidth={10} opacity={0.35} />
      <Chalk d={all} w={5} glow={0.8} />
      {pulse && (
        <g>
          <path d={pulse} stroke={GOLD} strokeWidth={30} opacity={0.55} filter="url(#mzMapBlur)" />
          <path d={pulse} stroke="#ffffff" strokeWidth={8} opacity={0.95} />
        </g>
      )}
      <circle cx={sx} cy={sy} r={30} fill="url(#mzXGlow)" />
      <circle cx={sx} cy={sy} r={7} fill="#fffaf0" />
      <circle cx={ex} cy={ey} r={44} fill="url(#mzXGlow)" opacity={0.6 + 0.4 * bump((t - PULSE[1]) / 8)} />
    </g>
  );
};

/** overlays above the whole maze: the paper-route overlay (420-446), the glowing full map during the REVEAL */
export const MapTop: React.FC<{ t: number }> = ({ t }) => {
  const m = fadeAll(t);
  if (t <= 0) return null;
  const v = viewAt(t);
  return (
    <g>
      {m > 0 && <g opacity={m}>{XMS.filter((x) => x.slot >= MAZE_H).map((x) => <XMark key={x.order} t={t} x={x} v={v} />)}</g>}
      <PaperOverlay t={t} v={v} />
      <Reveal t={t} v={v} m={m} />
    </g>
  );
};
