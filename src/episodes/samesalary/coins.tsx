// SAME SALARY. TWO COUPLES.  COINS (agent COINS). All in lane-local coords (1080x800), pure functions of t.
// The money is BIG GOLD COINS (diameter ~24-28 px): the pile inside the glass, the pour streams from the sack mouth, the leak arcs
// from the holes into their targets, the BILLS tap trickle, the FIX overflow cascade + floor pile, and EARN's last rolling coin.
// Particles are computed analytically from their emission time (slots in [t - life, t], accepted by hash), no state, no Math.random.
import React from "react";
import { hash } from "../../kit/core";
import {
  BILLS, BUCKET, CAP, COIN, COIN_DK, FLOOR_Y, GOLD, HOLES, HoleId, LABEL_POP, LaneId, POURS, POUR_MOUTH, SANS,
  billsK, dMoney, halfW, holeX, leakK, levelY, loopT, moneyAt, sm,
} from "./tl";

const G = 1.6; // px / frame^2 (streams)
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const hs = (i: number, k: number) => hash(i * 1.618 + k * 97.31 + 0.5);
const f1 = (x: number) => x.toFixed(1);
const f3 = (x: number) => x.toFixed(3);
const HOLE_IDS: HoleId[] = ["takeout", "apps", "just5", "car"];

/** last-coin floor contacts (EARN, silence) for the audio: "keng ... keng" */
export const LAST_COIN_BOUNCES = [443, 457] as const;

// ---------------------------------------------------------------- defs: coin symbols (unit radius 10)
export const CoinsDefs: React.FC = () => (
  <defs>
    <radialGradient id="ss-cg-face" cx="36%" cy="30%" r="78%">
      <stop offset="0" stopColor="#fff7d6" />
      <stop offset="0.3" stopColor={GOLD} />
      <stop offset="0.78" stopColor={COIN} />
      <stop offset="1" stopColor="#c48618" />
    </radialGradient>
    <radialGradient id="ss-cg-back" cx="60%" cy="65%" r="80%">
      <stop offset="0" stopColor="#ffe08a" />
      <stop offset="0.6" stopColor={COIN} />
      <stop offset="1" stopColor="#b9790f" />
    </radialGradient>
    <linearGradient id="ss-cg-pa" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#fff1b8" /><stop offset="0.45" stopColor={GOLD} /><stop offset="1" stopColor={COIN} />
    </linearGradient>
    <linearGradient id="ss-cg-pb" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#ffdf7a" /><stop offset="0.5" stopColor={COIN} /><stop offset="1" stopColor="#c98a1a" />
    </linearGradient>
    <linearGradient id="ss-cg-pc" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#f0b941" /><stop offset="0.55" stopColor="#cf921f" /><stop offset="1" stopColor="#a8741a" />
    </linearGradient>
    <linearGradient id="ss-cg-body" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#e8a52a" /><stop offset="0.5" stopColor="#c58719" /><stop offset="1" stopColor="#8a5a10" />
    </linearGradient>
    <radialGradient id="ss-cg-flash" cx="50%" cy="50%" r="50%">
      <stop offset="0" stopColor="#fffbe6" stopOpacity="1" /><stop offset="0.4" stopColor={GOLD} stopOpacity="0.8" />
      <stop offset="1" stopColor={GOLD} stopOpacity="0" />
    </radialGradient>
    {/* flying coin, face side ($) */}
    <g id="ss-cf">
      <circle r={10} fill={COIN_DK} />
      <circle r={8.9} fill="url(#ss-cg-face)" />
      <circle r={6.8} fill="none" stroke="#b47a17" strokeWidth={0.9} opacity={0.75} />
      <text y={3.7} textAnchor="middle" fontSize={10.5} fontWeight={900} fontFamily={SANS} fill="#9a6a12">$</text>
      <ellipse cx={-3.6} cy={-4.7} rx={3} ry={1.3} transform="rotate(-38 -3.6 -4.7)" fill="#fff" opacity={0.85} />
    </g>
    {/* flying coin, back side (ridged ring + boss) */}
    <g id="ss-cb">
      <circle r={10} fill={COIN_DK} />
      <circle r={8.9} fill="url(#ss-cg-back)" />
      <circle r={7} fill="none" stroke="#a8741a" strokeWidth={1.4} strokeDasharray="1.2 1.1" opacity={0.8} />
      <circle r={3} fill="#e9a92a" stroke="#a8741a" strokeWidth={0.8} />
      <ellipse cx={3.2} cy={-4.6} rx={2.2} ry={1} transform="rotate(30 3.2 -4.6)" fill="#fff" opacity={0.55} />
    </g>
    {/* pile coins: lying flat, seen from slightly above (top face + edge band), 3 brightness levels */}
    {(["a", "b", "c"] as const).map((v) => (
      <g key={v} id={`ss-p${v}`}>
        <ellipse cy={2.7} rx={10} ry={4.2} fill={COIN_DK} />
        <rect x={-10} y={0} width={20} height={2.7} fill={COIN_DK} />
        <ellipse rx={10} ry={4.2} fill={`url(#ss-cg-p${v})`} stroke="#9c6a14" strokeWidth={0.6} />
        <ellipse rx={6.4} ry={2.6} fill="none" stroke="#b9801a" strokeWidth={0.7} opacity={0.7} />
        {v !== "c" && <ellipse cx={-3.6} cy={-1.5} rx={2.6} ry={0.8} fill="#fff" opacity={v === "a" ? 0.8 : 0.5} />}
      </g>
    ))}
    <path id="ss-spark" d="M0 -7 L1.3 -1.3 L7 0 L1.3 1.3 L0 7 L-1.3 1.3 L-7 0 L-1.3 -1.3Z" fill="#fffbe8" />
    {/* the floor pile texture (static) */}
    <CoinPattern id="ss-cpat-floor" y={0} />
  </defs>
);

/** stacked coin edges seen through the glass (body of a pile) */
const CoinPattern: React.FC<{ id: string; y: number }> = ({ id, y }) => (
  <pattern id={id} width={26} height={11} patternUnits="userSpaceOnUse" patternTransform={`translate(0 ${f1(y)})`}>
    {[[13, 5.5], [0, 0], [26, 0], [0, 11], [26, 11]].map(([x, yy], i) => (
      <g key={i}>
        <ellipse cx={x} cy={yy + 1.6} rx={12.4} ry={4.2} fill="#8f5f12" />
        <ellipse cx={x} cy={yy} rx={12.4} ry={4.2} fill={i === 0 ? "#e2a52c" : "#d39522"} stroke="#87580f" strokeWidth={0.8} />
        <ellipse cx={x - 4} cy={yy - 1.4} rx={3} ry={0.8} fill="#fff1c0" opacity={0.45} />
      </g>
    ))}
  </pattern>
);

// ---------------------------------------------------------------- drawing helpers
/** a spinning coin (flip = ellipse width follows cos of the spin phase; face / back by its sign) */
const fly = (k: string, x: number, y: number, r: number, ph: number, rot: number, op = 1) => {
  const c = Math.cos(ph), sx = Math.max(0.14, Math.abs(c)), s = r / 10;
  return (
    <use key={k} href={c >= 0 ? "#ss-cf" : "#ss-cb"}
      transform={`translate(${f1(x)} ${f1(y)}) rotate(${rot.toFixed(0)}) scale(${f3(s * sx)} ${f3(s)})`}
      opacity={op < 0.999 ? op.toFixed(2) : undefined} />
  );
};
/** a coin lying flat (pile / floor) */
const flat = (k: string, x: number, y: number, r: number, rot: number, v: number, op = 1) => (
  <use key={k} href={`#ss-p${"abc"[Math.max(0, Math.min(2, v))]}`}
    transform={`translate(${f1(x)} ${f1(y)}) rotate(${rot.toFixed(0)}) scale(${f3(r / 10)})`}
    opacity={op < 0.999 ? op.toFixed(2) : undefined} />
);
const spark = (k: string, x: number, y: number, s: number, op: number, rot = 0) =>
  op <= 0.02 || s <= 0.02 ? null : (
    <use key={k} href="#ss-spark" transform={`translate(${f1(x)} ${f1(y)}) rotate(${rot.toFixed(0)}) scale(${f3(s)})`} opacity={op.toFixed(2)} />
  );
const flash = (k: string, x: number, y: number, r: number, op: number) =>
  op <= 0.02 ? null : <circle key={k} cx={f1(x)} cy={f1(y)} r={f1(r)} fill="url(#ss-cg-flash)" opacity={op.toFixed(2)} />;

// ---------------------------------------------------------------- pour emitters (one per sack; loop pre-roll merged)
type Em = { a: number; b: number; mx: number; my: number; big: boolean; seed: number };
const buildEms = (lane: LaneId): Em[] => {
  const base = POURS[lane].map((p) => ({ ...p }));
  const ps = base.filter((p) => p.a < 600);
  for (const p of base) if (p.a >= 600) {
    // the pre-roll (640..674) replayed in loop time (-20..14): merge with the first pour so 659 -> 0 is seamless
    const q = { ...p, a: p.a - 660, b: p.b - 660 };
    const o = ps.find((x) => Math.abs(x.b - q.b) < 2);
    if (o) o.a = Math.min(o.a, q.a); else ps.push(q);
    ps.push({ ...p, a: o ? o.a + 660 : p.a }); // raw pre-roll, same relative start -> identical particles
  }
  const out: Em[] = [];
  for (const p of ps) p.sacks.forEach((s, si) => out.push({
    a: p.a, b: p.b, mx: POUR_MOUTH[0] + (si ? -34 : 0), my: POUR_MOUTH[1] + (si ? -10 : 0),
    big: s === "second", seed: p.month * 10 + si,
  }));
  return out;
};
const EMS: Record<LaneId, Em[]> = { earn: buildEms("earn"), fix: buildEms("fix") };
const emEnv = (em: Em, e: number) => (e < em.a - 2 || e > em.b ? 0 : sm(em.a - 2, em.a + 1, e) * (1 - sm(em.b - 4, em.b, e)));
const POUR_LIFE = 30;
const fallT = (y0: number, vy0: number, y1: number) => (-vy0 + Math.sqrt(Math.max(0, vy0 * vy0 + 2 * G * (y1 - y0)))) / G;

// ---------------------------------------------------------------- pile state + surface
const INNER = 9;
const inHW = (y: number) => halfW(Math.max(BUCKET.rimY, Math.min(BUCKET.innerBottomY, y))) - INNER;
type PS = {
  tt: number; m: number; ly: number; dome: number; lift: number; act: number;
  mounds: [number, number, number][]; dims: [number, number][];
};
const pileState = (lane: LaneId, t: number): PS => {
  const tt = loopT(t), m = moneyAt(lane, t), f = m / CAP, ly = levelY(m);
  const mounds: [number, number, number][] = [];
  let pourAct = 0;
  for (const em of EMS[lane]) {
    if (tt < em.a - 2 || tt > em.b + 24) continue;
    const vx = em.big ? 1.6 : 1.4, T = fallT(em.my, 3.6, ly - 10), px = em.mx + vx * T;
    const env = emEnv(em, tt - T * 0.8);
    if (env <= 0) continue;
    mounds.push([px, (em.big ? 26 : 17) * env, em.big ? 56 : 40]);
    pourAct = Math.max(pourAct, env);
  }
  const thick = cl((BUCKET.innerBottomY - ly) / 40);
  const dims: [number, number][] = [];
  for (const h of HOLE_IDS) {
    const k = leakK(lane, h, t);
    if (k > 0) dims.push([HOLES[h].side, (5 + 7 * k) * thick]);
  }
  const dome = 7 * cl(f / 0.3) + 9 * sm(0.93, 1.0, f);
  const lift = lane === "fix" ? 10 * sm(478, 484, tt) * (1 - 0.6 * sm(530, 590, tt)) : 0;
  const spillAct = lane === "fix" ? sm(478, 482, tt) * (1 - sm(540, 556, tt)) : 0;
  const act = Math.min(1.2, cl(Math.abs(dMoney(lane, t)) / 45) + pourAct * 0.6 + spillAct);
  return { tt, m, ly, dome, lift, act, mounds, dims };
};
const surfY = (ps: PS, x: number) => {
  const xn = (x - BUCKET.cx) / inHW(ps.ly);
  let y = ps.ly - ps.dome * Math.max(0, 1 - xn * xn) - ps.lift;
  for (const [px, A, w] of ps.mounds) y -= A * Math.exp(-(((x - px) / w) ** 2));
  for (const [side, D] of ps.dims) { const q = Math.max(0, side * xn); y += D * q * q; }
  return y;
};

// ---------------------------------------------------------------- POUR streams (drawn with the pile, BEHIND the front glass + plate)
const pourStreams = (lane: LaneId, ps: PS): React.ReactNode[] => {
  const tt = ps.tt, out: React.ReactNode[] = [];
  for (const em of EMS[lane]) {
    const a0 = em.a - 2;
    if (tt < a0 || tt > em.b + POUR_LIFE) continue;
    const R = em.big ? 7 : 5.2, sp = em.big ? 1.6 : 1, rs = em.big ? 1.12 : 1;
    const j0 = Math.max(0, Math.floor((tt - POUR_LIFE - a0) * R)), j1 = Math.floor((Math.min(tt, em.b) - a0) * R);
    for (let j = j0; j <= j1; j++) {
      const sd = em.seed * 1000 + j;
      const e = a0 + (j + hs(sd, 1)) / R;
      if (e > tt || e > em.b) continue;
      if (hs(sd, 2) > emEnv(em, e)) continue;
      const tau = tt - e;
      const x0 = em.mx + (hs(sd, 3) - 0.5) * 18 * sp, y0 = em.my + (hs(sd, 4) - 0.5) * 6;
      const vx = 1.4 + (hs(sd, 5) - 0.5) * 2.8 * sp, vy0 = 2.4 + 2.4 * hs(sd, 6);
      const r = (12 + 2.6 * hs(sd, 7)) * rs;
      const ph0 = hs(sd, 8) * 6.28, om = (hs(sd, 9) < 0.5 ? -1 : 1) * (0.3 + 0.45 * hs(sd, 10));
      // landing on the heap (2 refinements)
      let Tl = fallT(y0, vy0, surfY(ps, x0 + vx * 14));
      Tl = fallT(y0, vy0, surfY(ps, x0 + vx * Tl) - 3);
      if (tau < Tl) {
        const sIn = cl(0.55 + tau / 5);
        out.push(fly(`w${sd}`, x0 + vx * tau, y0 + vy0 * tau + 0.5 * G * tau * tau, r * sIn, ph0 + om * tau, vx * 5, cl(tau / 1.5)));
      } else if (tau < Tl + 6) {
        // a small hop on the heap, then it is part of the pile
        const d = tau - Tl, xl = x0 + vx * Tl, dir = hs(sd, 11) < 0.5 ? -1 : 1;
        const x = xl + dir * 1.8 * d, y = surfY(ps, x) - 3 - 9 * Math.sin((Math.PI * d) / 6) * (1 - d / 8);
        out.push(flat(`w${sd}`, x, y, r, dir * 25 * (1 - d / 6), 0, 1 - sm(3.5, 6, d)));
      }
    }
  }

  return out;
};

// ---------------------------------------------------------------- CoinPile (inside the glass, between BucketBack and BucketFront)
export const CoinPile: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const ps = pileState(lane, t);
  const streams = pourStreams(lane, ps);
  if (ps.m < 15 && ps.mounds.length === 0) return <g>{streams}</g>;
  const { cx, innerBottomY: yb, rimY } = BUCKET;
  const clipId = `ss-pileclip-${lane}`, patId = `ss-cpat-${lane}`;
  const wb = inHW(yb), wr = inHW(rimY);
  const clip = `M${cx - wb} ${yb + 1} L${cx - wr} ${rimY} L${cx - wr} 250 L${cx + wr} 250 L${cx + wr} ${rimY} L${cx + wb} ${yb + 1}Z`;
  // body
  const pts: string[] = [];
  for (let x = cx - 180; x <= cx + 180; x += 10) pts.push(`L${x} ${f1(Math.min(yb + 2, surfY(ps, x) + 4))}`);
  const body = `M${cx - 180} ${yb + 2} ${pts.join(" ")} L${cx + 180} ${yb + 2}Z`;
  // surface rows of coins
  const coins: React.ReactNode[] = [];
  const tt = ps.tt;
  for (let r = 0; r < 3; r++) for (let j = 0; j <= 22; j++) {
    const x = cx - 176 + j * 16 + (r % 2) * 8 + (hs(j, r) - 0.5) * 5;
    const sy = surfY(ps, x);
    let y = sy + r * 6.5 + (hs(j, r + 7) - 0.5) * 2.5;
    if (y > yb + 1) continue;
    if (Math.abs(x - cx) > inHW(y) + 8) continue;
    const slope = (Math.atan2(surfY(ps, x + 5) - surfY(ps, x - 5), 10) * 180) / Math.PI;
    let rot = slope * 0.8 + (hs(j, r + 13) - 0.5) * 34;
    y += ps.act * 1.7 * Math.sin(tt * 1.3 + j * 2.1 + r * 1.7);
    rot += ps.act * 9 * Math.sin(tt * 0.9 + j * 1.3 + r);
    const v = r === 0 ? (hs(j, 21) < 0.55 ? 0 : 1) : r === 1 ? (hs(j, 22) < 0.4 ? 0 : hs(j, 22) < 0.8 ? 1 : 2) : (hs(j, 23) < 0.5 ? 1 : 2);
    coins.push(flat(`p${r}-${j}`, x, y, 12 + 2.6 * hs(j, r + 31), rot, v));
  }
  // glints on the top (more when it is full)
  const f = ps.m / CAP;
  const sparks: React.ReactNode[] = [];
  if (f > 0.12) for (let k = 0; k < 5; k++) {
    const x = cx + (hs(k, 41) - 0.5) * 1.6 * inHW(ps.ly), y = surfY(ps, x) - 2;
    const w = Math.max(0, Math.sin(tt * 0.33 + k * 2.4 + hs(k, 42) * 6)) ** 8;
    sparks.push(spark(`ps${k}`, x, y, (0.6 + 0.6 * f) * w, w, tt * 3));
  }
  return (
    <g>
      <defs>
        <clipPath id={clipId}><path d={clip} /></clipPath>
        <CoinPattern id={patId} y={ps.ly} />
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <path d={body} fill="url(#ss-cg-body)" />
        <path d={body} fill={`url(#${patId})`} opacity={0.75} />
        {coins}
      </g>
      {sparks}
      {streams}
    </g>
  );
};

// ---------------------------------------------------------------- leak timing (hook: first coin reaches its target at LABEL_POP)
/** flight time of a leak coin: launched almost sideways (small upward kick U, less when the pressure k is high = flatter, faster jet) */
const Tk = (h: HoleId, k: number) => {
  const dy = HOLES[h].target[1] - HOLES[h].y, U = Math.min(6, Math.max(1.2, 3.2 / (k + 0.25)));
  return (U + Math.sqrt(U * U + 2 * G * Math.max(0, dy))) / G;
};
type Hook = { es: number; s0: number; lp: number; from: number; to: number; car: boolean };
const hookParams = (lane: LaneId, h: HoleId): Hook | null => {
  const car = h === "car", from = car ? 266 : -10, to = car ? 300 : 60;
  let e0 = NaN;
  for (let e = from; e < to; e += 0.05) if (leakK(lane, h, e) > 0) { e0 = e; break; }
  if (isNaN(e0)) return null;
  const lp = LABEL_POP[h], k0 = leakK(lane, h, e0);
  if (e0 + Tk(h, k0) >= lp) return { es: e0, s0: (lp - e0) / Tk(h, k0), lp, from, to, car };
  let es = e0;
  while (es < to && es + Tk(h, leakK(lane, h, es)) < lp) es += 0.05;
  return { es, s0: 1, lp, from, to, car };
};
const HOOKS: Record<LaneId, Partial<Record<HoleId, Hook | null>>> = { earn: {}, fix: {} };
for (const lane of ["earn", "fix"] as LaneId[]) for (const h of HOLE_IDS) HOOKS[lane][h] = hookParams(lane, h);
const flightT = (lane: LaneId, h: HoleId, e: number, k: number) => {
  const hk = HOOKS[lane][h];
  if (hk && e >= hk.from && e < hk.to) {
    const s = hk.car ? lerp(hk.s0, 1, sm(hk.lp - 6, hk.lp + 14, e)) : hk.s0;
    return Math.max(s * Tk(h, k), hk.lp - e);
  }
  return Tk(h, k);
};
const gated = (lane: LaneId, h: HoleId, e: number) => {
  const hk = HOOKS[lane][h];
  return !!hk && e >= hk.from && e < hk.to && e < hk.es;
};

// ---------------------------------------------------------------- spill particle (overflow cascade + the teetering coin)
const FIX_FLOOR = (tt: number) => (tt < 0 ? 0 : 46 * sm(488, 562, tt) * (1 - sm(628, 644, tt)));
const floorTop = (x: number, tt: number) => {
  const H = FIX_FLOOR(tt);
  return FLOOR_Y - H * (Math.exp(-(((x - 405) / 64) ** 2)) + Math.exp(-(((x - 795) / 64) ** 2)) + 0.18 * Math.exp(-(((x - 600) / 110) ** 2)));
};
const spill = (k: string, e: number, tt: number, x0: number, y0: number, vx: number, vy0: number, r: number, ph0: number, om: number, keep = false) => {
  const tau = tt - e;
  if (tau < 0) return null;
  const Ta = fallT(y0, vy0, FLOOR_Y - 4), xl = x0 + vx * Ta;
  const FY = floorTop(xl, e + Ta) - 4, T1 = fallT(y0, vy0, FY);
  const sIn = cl(0.55 + tau / 5), op0 = cl(tau / 1.5);
  if (tau < T1) return fly(k, x0 + vx * tau, y0 + vy0 * tau + 0.5 * G * tau * tau, r * sIn, ph0 + om * tau, vx * 6, op0);
  const v1 = vy0 + G * T1, vb = 0.3 * v1, Tb = (2 * vb) / G;
  const xb = x0 + vx * T1;
  if (tau < T1 + Tb) {
    const d = tau - T1;
    return fly(k, xb + vx * d, FY - (vb * d - 0.5 * G * d * d), r, ph0 + om * T1 + om * 0.5 * d, vx * 8);
  }
  const d = tau - T1 - Tb, xs = xb + vx * Tb + (vx * 0.8 * (1 - Math.exp(-0.3 * d))) / 0.3;
  const op = keep ? 1 : 1 - sm(5, 13, d);
  if (op <= 0.01) return null;
  return flat(k, xs, FY + 2.5, r, (hs(e * 7, 3) - 0.5) * 30, hs(e * 7, 4) < 0.5 ? 0 : 1, op);
};

// ---------------------------------------------------------------- CoinStreams
export const CoinStreams: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const ps = pileState(lane, t), tt = ps.tt;
  const out: React.ReactNode[] = [];

  // b) LEAK arcs into the targets
  for (const h of HOLE_IDS) {
    const H = HOLES[h], R = 4 * (H.r / 12), LIFE = 44;
    const hx = holeX(h) + H.side * 3;
    const j0 = Math.floor((tt - LIFE) * R), j1 = Math.floor(tt * R);
    for (let j = j0; j <= j1; j++) {
      const sd = (HOLE_IDS.indexOf(h) + 1) * 100003 + j;
      const e = (j + hs(sd, 1)) / R;
      if (e > tt || gated(lane, h, e)) continue;
      const k = leakK(lane, h, e);
      // density: Torricelli (deeper = more), the roar (k > 1.2) doubles it; the car crack gushes (its window is short)
      const carGush = h === "car" && e < 290;
      if (k <= 0 || hs(sd, 2) > (carGush ? 0.95 : cl(0.08 + 0.22 * k + 0.35 * Math.max(0, k - 1.2)))) continue;
      const T = flightT(lane, h, e, k) * (1 + (carGush ? 0.9 : 0.08) * hs(sd, 3)), tau = tt - e;
      if (tau > T + 5) continue;
      const spr = 16 + 22 * Math.max(0, k - 1), tx = H.target[0] + (hs(sd, 4) - 0.5) * spr, ty = H.target[1] + (hs(sd, 5) - 0.5) * (6 + spr * 0.3);
      const x0 = hx, y0 = H.y + (hs(sd, 6) - 0.5) * H.r * 0.9;
      const vx = (tx - x0) / T, vy0 = (ty - y0 - 0.5 * G * T * T) / T;
      const r = 11.5 + 2.6 * hs(sd, 7), ph0 = hs(sd, 8) * 6.28, om = (hs(sd, 9) < 0.5 ? -1 : 1) * (0.35 + 0.4 * hs(sd, 10));
      if (tau < T) {
        const sIn = cl(0.45 + tau / 3);
        out.push(fly(`l${sd}`, x0 + vx * tau, y0 + vy0 * tau + 0.5 * G * tau * tau, r * sIn, ph0 + om * tau, vx * 2, cl(tau / 1.2)));
      } else {
        const d = tau - T, u = d / 5;
        if (hs(sd, 11) < 0.45) out.push(flash(`lf${sd}`, tx, ty - 4, 6 + 14 * u, 0.9 * (1 - u)));
        out.push(fly(`l${sd}`, tx, ty - 7 * Math.sin(Math.PI * u), r * (1 - 0.85 * u), ph0 + om * T + d * 0.6, 0, 1 - u * u));
      }
    }
  }

  // c) BILLS tap trickle into the crate
  {
    const R = 1.3, LIFE = 9;
    for (let j = Math.floor((tt - LIFE) * R); j <= Math.floor(tt * R); j++) {
      const sd = 700001 + j, e = (j + hs(sd, 1)) / R;
      if (e > tt || hs(sd, 2) > billsK(lane, e)) continue;
      const tau = tt - e, y = BILLS.tapY + 1 + 0.5 * G * tau * tau;
      if (y > 684) continue;
      out.push(fly(`b${sd}`, BILLS.tapX + (hs(sd, 3) - 0.5) * 4, y, 9.5 * cl(0.5 + tau / 3), hs(sd, 4) * 6 + tau * 0.5, 0, 1 - sm(672, 684, y)));
    }
  }

  // FIX: the teetering coin, the overflow cascade and the floor pile
  if (lane === "fix") out.push(...fixOverflow(ps));
  // EARN: the last coin
  if (lane === "earn") out.push(...lastCoin(tt));

  return <g>{out}</g>;
};

// ---------------------------------------------------------------- FIX: teeter (461-480), DROP spill (480-548), floor pile
const fixOverflow = (ps: PS): React.ReactNode[] => {
  const tt = ps.tt, out: React.ReactNode[] = [];
  const { cx, rimY, rimHalfW } = BUCKET;
  // floor pile (behind the falling coins)
  const H = FIX_FLOOR(tt);
  if (H > 0.4) {
    const pts: string[] = [];
    for (let x = 300; x <= 900; x += 8) pts.push(`L${x} ${f1(Math.min(FLOOR_Y + 3, floorTop(x, tt) + 3))}`);
    const d = `M300 ${FLOOR_Y + 3} ${pts.join(" ")} L900 ${FLOOR_Y + 3}Z`;
    out.push(<path key="fp-b" d={d} fill="url(#ss-cg-body)" />);
    out.push(<path key="fp-p" d={d} fill="url(#ss-cpat-floor)" opacity={0.75} />);
    for (let r = 0; r < 2; r++) for (let j = 0; j < 40; j++) {
      const x = 302 + j * 15 + (r % 2) * 7.5 + (hs(j, 51 + r) - 0.5) * 5;
      const ht = FLOOR_Y - floorTop(x, tt);
      if (ht < 5 + r * 6) continue;
      const y = floorTop(x, tt) + 2 + r * 6.5;
      const slope = (Math.atan2(floorTop(x + 5, tt) - floorTop(x - 5, tt), 10) * 180) / Math.PI;
      out.push(flat(`fp${r}-${j}`, x, y, 12 + 2.4 * hs(j, 53 + r), slope * 0.8 + (hs(j, 55 + r) - 0.5) * 30, r === 0 ? (hs(j, 57) < 0.6 ? 0 : 1) : 1));
    }
    // glitter
    for (let k = 0; k < 9; k++) {
      const side = k % 2 ? 1 : -1, x = 600 + side * (150 + hs(k, 71) * 120);
      const w = Math.max(0, Math.sin(tt * 0.3 + k * 2.1 + hs(k, 72) * 6)) ** 8;
      out.push(spark(`fg${k}`, x, floorTop(x, tt) - 1, 0.9 * w * (H / 46), w, tt * 4));
    }
  }
  // scattered coins on the floor around the mounds
  for (let k = 0; k < 12; k++) {
    const a = 492 + hs(k, 61) * 60;
    if (tt < a || tt >= 645) continue;
    const side = k % 2 ? 1 : -1, x = 600 + side * (215 + hs(k, 62) * 140), y = FLOOR_Y - 1 + hs(k, 63) * 4;
    out.push(flat(`fs${k}`, x, y, 12 + 2 * hs(k, 64), (hs(k, 65) - 0.5) * 40, hs(k, 66) < 0.5 ? 0 : 1, cl((tt - a) / 3) * (1 - sm(628, 644, tt))));
  }
  // the teetering coin: lands with the last pour, rocks on the top of the heap, tips over at the DROP
  if (tt >= 459 && tt < 540) {
    const xp = 592, r = 13.5;
    const top = surfY(ps, xp);
    if (tt < 480) {
      const drop = 1 - sm(459, 465, tt), bounce = Math.abs(Math.sin(((tt - 459) / 6) * Math.PI)) * 10 * (1 - sm(462, 468, tt));
      const A = (5 + 19 * sm(463, 478, tt)) * (1 - sm(477.5, 479, tt));
      let th = A * Math.sin(((tt - 463) / 8.5) * 2 * Math.PI);
      th += 90 * sm(478, 480, tt); // tips over to the right
      const rad = (th * Math.PI) / 180;
      // pivot = the bottom contact point; disc centre r above it, rotated
      const px = xp, py = top - 1 - drop * 26 - bounce;
      const ccx = px + r * Math.sin(rad), ccy = py - r * Math.cos(rad);
      out.push(<use key="teeter" href="#ss-cf" transform={`translate(${f1(ccx)} ${f1(ccy)}) rotate(${th.toFixed(1)}) scale(${f3(r / 10)})`} opacity={cl((tt - 459) / 1.5).toFixed(2)} />);
      if (tt > 468) out.push(spark("tsp", ccx - 4, ccy - 6, 0.7 * Math.max(0, Math.sin(tt * 0.9)) ** 4, 0.9));
    } else if (tt < 487) {
      // slides down the right side of the heap to the rim
      const u = sm(480, 487, tt), x = lerp(xp + r, cx + rimHalfW + 2, u * u);
      const y = Math.min(surfY(ps, Math.min(x, cx + inHW(rimY))) - 4, rimY - 4);
      out.push(<use key="teeter" href="#ss-cf" transform={`translate(${f1(x)} ${f1(y)}) rotate(${(90 + 260 * u).toFixed(0)}) scale(${f3(r / 10)} ${f3((r / 10) * 0.45)})`} />);
    } else {
      out.push(spill("teeter", 487, tt, cx + rimHalfW + 2, rimY - 4, 2.2, -0.4, r, 0.3, 0.5));
    }
  }
  // the cascade over both rims
  const A = 481, B = 548, R = 2.7, LIFE = 46;
  if (tt >= A && tt < B + LIFE) for (const s of [-1, 1]) {
    const j0 = Math.max(0, Math.floor((tt - LIFE - A) * R)), j1 = Math.floor((Math.min(tt, B) - A) * R);
    for (let j = j0; j <= j1; j++) {
      const sd = (s < 0 ? 500000 : 600000) + j, e = A + (j + hs(sd, 1)) / R;
      if (e > tt || e > B) continue;
      const env = sm(A, A + 5, e) * (1 - sm(520, B, e));
      if (hs(sd, 2) > env) continue;
      out.push(spill(`s${sd}`, e, tt, cx + s * (rimHalfW - 6 + hs(sd, 3) * 10), rimY - 5 - hs(sd, 5) * 9,
        s * (0.5 + 2.9 * hs(sd, 4)), -0.6 - 1.8 * hs(sd, 6), 11.5 + 2.6 * hs(sd, 7), hs(sd, 8) * 6.28, (hs(sd, 9) < 0.5 ? -1 : 1) * (0.3 + 0.35 * hs(sd, 10))));
    }
  }
  return out;
};

// ---------------------------------------------------------------- EARN: the last coin (432-479): out of the "JUST $5" hole,
// falls, bounces on the floor at 443 ("keng"), lands again at 457 ("keng"), rolls in a curve and spins down flat.
const lastCoin = (tt: number): React.ReactNode[] => {
  if (tt < 432) return [];
  const fade = 1 - sm(628, 644, tt);
  if (fade <= 0.01) return [];
  const out: React.ReactNode[] = [];
  const r = 13, hx = holeX("just5"), hy = HOLES.just5.y, FY = FLOOR_Y - r;
  const xA = hx + 8, xB = xA + 1.6 * 9, xC = xB + 1.0 * 14;
  // roll path: speed falling off, heading curving from +x toward the viewer and back left
  const rollAt = (u: number) => {
    let x = xC, y = FY;
    const N = 16;
    for (let i = 0; i < N; i++) {
      const v = (i + 0.5) / N;
      if (v > u) break;
      const th = 150 * v * v * (Math.PI / 180), ds = (26 / N) * (1.3 - v);
      x += Math.cos(th) * ds * 0.8; y += Math.sin(th) * ds * 0.45;
    }
    return { x, y, th: 150 * u * u * (Math.PI / 180) };
  };
  if (tt < 434) {
    const u = (tt - 432) / 2;
    out.push(<use key="lc" href="#ss-cf" transform={`translate(${f1(hx - 5 + 13 * u)} ${f1(hy)}) rotate(${(15 * u).toFixed(0)}) scale(${f3((0.42 * r) / 10)} ${f3(r / 10)})`} opacity={fade.toFixed(2)} />);
  } else if (tt < 443) {
    const d = tt - 434;
    out.push(fly("lc", xA + 1.6 * d, hy + 0.95 * d * d, r, 1.15 + 0.45 * d, 10 * d, fade));
  } else if (tt < 457) {
    const d = tt - 443, v = 0.95 * 14;
    out.push(fly("lc", xB + 1.0 * d, FY - (v * d - 0.95 * d * d), r, 5.2 + 0.32 * d, 90 + 8 * d, fade));
  } else if (tt < 468) {
    const p = rollAt((tt - 457) / 11);
    out.push(<use key="lc" href="#ss-cf" transform={`translate(${f1(p.x)} ${f1(p.y)}) rotate(${(6 * Math.sin(tt)).toFixed(1)}) scale(${f3((Math.max(0.14, Math.abs(Math.cos(p.th))) * r) / 10)} ${f3(r / 10)})`} opacity={fade.toFixed(2)} />);
  } else {
    const p = rollAt(1), u = cl((tt - 468) / 11), w = u ** 1.3;
    const psi = 2 * Math.PI * (2.2 * u + 4.5 * u * u) + p.th;
    const sx = lerp(Math.max(0.14, Math.abs(Math.cos(psi))), 1, w), sy = lerp(1, 0.4, w);
    const y = lerp(p.y, FLOOR_Y - 3, w);
    out.push(<use key="lc" href={Math.cos(psi) >= 0 || w > 0.8 ? "#ss-cf" : "#ss-cb"} transform={`translate(${f1(p.x)} ${f1(y)}) rotate(${(12 * (1 - w) * Math.sin(psi)).toFixed(1)}) scale(${f3((sx * r) / 10)} ${f3((sy * r) / 10)})`} opacity={fade.toFixed(2)} />);
  }
  // contact flashes ("keng")
  LAST_COIN_BOUNCES.forEach((b, i) => {
    const d = tt - b;
    if (d >= 0 && d < 6) {
      const x = i === 0 ? xB : xC, u = d / 6;
      out.push(flash(`lcf${i}`, x, FLOOR_Y - 2, 8 + 18 * u, 0.9 * (1 - u)));
      out.push(spark(`lcs${i}`, x, FLOOR_Y - 4, 1.1 * (1 - u), 1 - u, 20 * d));
    }
  });
  return out;
};
