// FIREFX (firemoney): the campfire (glow, flames, sparks, embers, smoke, pit logs + stones), the woodpile (= the money) with its
// "$3,000" tag, PAYDAY bundles, thrown wood, the winter storm (snow, ground snow, melt circle, snow caps), breath fog.
// Pure function of t, lane-local coords (x 0..1080, y 0..LANE_H). FireBack = behind the figures, FireFront = in front.
import React from "react";
import { V, clamp, hash, lerp, noise1 } from "../../kit/core";
import * as CT from "./castTop";
import * as CB from "./castBottom";
import { litAt, meltR, snowAt, snowKeep } from "./world";
import {
  B, FIRE, FIRE_C, FIRE_HOT, FIG_S, GROUND_Y, INK, LANE_H, LaneId, PAYDAYS, PILE, SEAT, SLOW_LOGS, SNOW, TAGS, Who, fire, pile,
} from "./tl";

const FONT = 'Bahnschrift, "Segoe UI", Consolas, sans-serif';
const f1 = (n: number) => n.toFixed(1);
const sstep = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mod = (a: number, m: number) => ((a % m) + m) % m;
const WHO: Who[] = ["man", "woman"];

// optional cast hooks (used when the cast files export them; fallbacks otherwise)
// headTop/headBottom = a point just ABOVE the head (for HUD bubbles) -> centre = y + head radius + a few px,
// unless the cast adds a head-centre export. handsTop/handsBottom(who,t) -> { near, far }: thrown arcs start at .near.
type PtFn = (who: Who, t: number) => V | null;
type HandsFn = (who: Who, t: number) => { near: V; far: V } | null;
type Cast = { actorsTop?: (t: number) => { id: string; flip: boolean }[]; headTop?: PtFn; headBottom?: PtFn; headCentreTop?: PtFn; headCenterTop?: PtFn; headCentreBottom?: PtFn; headCenterBottom?: PtFn; handsTop?: HandsFn; handsBottom?: HandsFn };
const castT = CT as unknown as Cast;
const castB = CB as unknown as Cast;
const HEAD_ABOVE = 10 + 34 * FIG_S;
const headAt = (lane: LaneId, who: Who, t: number): V | null => {
  const c = lane === "fast" ? castT : castB;
  const centre = lane === "fast" ? c.headCentreTop ?? c.headCenterTop : c.headCentreBottom ?? c.headCenterBottom;
  if (centre) return centre(who, t);
  const above = (lane === "fast" ? c.headTop : c.headBottom)?.(who, t);
  return above ? [above[0], above[1] + HEAD_ABOVE] : null;
};
const handNear = (lane: LaneId, who: Who, t: number): V | null => (lane === "fast" ? castT.handsTop : castB.handsBottom)?.(who, t)?.near ?? null;
/** head centre with a seated fallback */
const headOr = (lane: LaneId, who: Who, t: number): V => headAt(lane, who, t) ?? [SEAT[who], 340];

/** 0..1 light for other layers (= fire size) */
export const glowAt = (lane: LaneId, t: number) => fire(lane, t);

// ------------------------------------------------------------------ defs
export const FireDefs: React.FC = () => (
  <defs>
    <radialGradient id="fx-glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#ff9a3a" stopOpacity={0.62} />
      <stop offset="0.25" stopColor="#ff7a1f" stopOpacity={0.3} />
      <stop offset="0.6" stopColor="#c2410c" stopOpacity={0.09} />
      <stop offset="1" stopColor="#c2410c" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="fx-ground" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#ffb055" stopOpacity={0.55} />
      <stop offset="0.5" stopColor="#ff7a1f" stopOpacity={0.18} />
      <stop offset="1" stopColor="#ff7a1f" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="fx-ember" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#ff5a14" stopOpacity={0.7} />
      <stop offset="1" stopColor="#c2410c" stopOpacity={0} />
    </radialGradient>
    <linearGradient id="fx-fl0" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stopColor="#ff6a1a" stopOpacity={1} />
      <stop offset="0.55" stopColor="#e8590c" stopOpacity={0.85} />
      <stop offset="1" stopColor="#c2410c" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="fx-fl1" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stopColor="#ffb347" />
      <stop offset="0.6" stopColor={FIRE_C} />
      <stop offset="1" stopColor="#ff7a1f" stopOpacity={0.3} />
    </linearGradient>
    <linearGradient id="fx-fl2" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stopColor="#fff0b8" />
      <stop offset="0.6" stopColor={FIRE_HOT} />
      <stop offset="1" stopColor={FIRE_HOT} stopOpacity={0.4} />
    </linearGradient>
    <linearGradient id="fx-fl3" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stopColor="#ffffff" />
      <stop offset="1" stopColor="#fff6d8" stopOpacity={0.6} />
    </linearGradient>
    <radialGradient id="fx-face" cx="0.42" cy="0.4" r="0.6">
      <stop offset="0" stopColor="#e2c08e" />
      <stop offset="1" stopColor="#b98c55" />
    </radialGradient>
    <linearGradient id="fx-bark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#6e5038" />
      <stop offset="1" stopColor="#3e2b1d" />
    </linearGradient>
    <filter id="fx-blur6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={6} /></filter>
    <filter id="fx-blur2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={2} /></filter>
    <filter id="fx-blur4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={4} /></filter>
  </defs>
);

// ------------------------------------------------------------------ storm timing
const snowAmt = (t: number) => {
  if (t < B.STORM[0] || t > 505) return 0;
  if (t < 385) return sstep(B.STORM[0], 385, t);
  if (t < 455) return 1;
  if (t < B.STORM[1]) return lerp(1, 0.3, sstep(455, B.STORM[1], t));
  return lerp(0.3, 0, sstep(B.STORM[1], 505, t));
};
const windAt = (t: number) => clamp((t - B.STORM[0]) / 12) * clamp((B.STORM[1] - t) / 12);
const windInt = (t: number) => { let s = 0; for (let k = B.STORM[0]; k <= Math.min(t, B.STORM[1]); k++) s += windAt(k); return s; };

// ------------------------------------------------------------------ woodpile layout (stable growth order, compact: max 5 logs wide)
const LR = 14, LD = 29, ROW = 25;
const ORDER: { r: number; x: number }[] = (() => {
  const out: { r: number; x: number; c: number }[] = [];
  for (let r = 0; r < 12; r++) for (let j = -4; j <= 4; j++) {
    const x = r % 2 ? j + 0.5 : j;
    if (Math.abs(x) > (r % 2 ? 1.5 : 2)) continue;
    out.push({ r, x, c: r + 2 * Math.abs(x) + 1 });
  }
  out.sort((a, b) => a.c - b.c || a.r - b.r || Math.abs(a.x) - Math.abs(b.x) || a.x - b.x);
  return out;
})();
const logPos = (k: number): V => [PILE.x + ORDER[k].x * LD, GROUND_Y - LR - ORDER[k].r * ROW];
const PER = 15; // logs in the starting $3,000 pile
const pileTopY = (n: number) => { let y = GROUND_Y; for (let k = 0; k < Math.ceil(n); k++) y = Math.min(y, logPos(k)[1] - LR); return y; };

/** one split log seen end-on (cut face with rings), body going back up-right */
const LogEnd: React.FC<{ p: V; s?: number; seed?: number; o?: number; lit?: number; snow?: number }> = ({ p, s = 1, seed = 0, o = 1, lit = 1, snow = 0 }) => {
  const r = LR * s, dx = 9 * s, dy = -7 * s;
  const crackA = hash(seed + 3) * 6.28;
  const body = `M${f1(p[0])} ${f1(p[1] - r)} L${f1(p[0] + dx)} ${f1(p[1] - r + dy)} L${f1(p[0] + dx + r * 0.9)} ${f1(p[1] + dy)} L${f1(p[0] + r)} ${f1(p[1])} Z`;
  const dark = 0.78 * (1 - clamp(lit * 1.3));
  return (
    <g opacity={o}>
      <path d={body} fill="url(#fx-bark)" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
      <circle cx={p[0]} cy={p[1]} r={r} fill="#4a3322" stroke={INK} strokeWidth={2} />
      <circle cx={p[0]} cy={p[1]} r={r * 0.8} fill="url(#fx-face)" />
      <circle cx={p[0]} cy={p[1]} r={r * 0.52} fill="none" stroke="#a5763f" strokeWidth={1.1} opacity={0.8} />
      <circle cx={p[0]} cy={p[1]} r={r * 0.26} fill="none" stroke="#a5763f" strokeWidth={1} opacity={0.8} />
      <path d={`M${f1(p[0])} ${f1(p[1])} l${f1(Math.cos(crackA) * r * 0.75)} ${f1(Math.sin(crackA) * r * 0.75)}`} stroke="#7a5228" strokeWidth={1.2} />
      {dark > 0.02 && <g fill="#0d0907" opacity={dark}><path d={body} /><circle cx={p[0]} cy={p[1]} r={r} /></g>}
      {lit > 0.05 && <circle cx={p[0]} cy={p[1]} r={r * 0.8} fill="#ff8a2a" opacity={0.18 * lit} />}
      {snow > 0.03 && <path d={`M${f1(p[0] - r * 0.95)} ${f1(p[1] - r * 0.35)} Q${f1(p[0] + 4)} ${f1(p[1] - r - 6 * snow)} ${f1(p[0] + r + dx * 0.8)} ${f1(p[1] - r * 0.6 + dy)} Q${f1(p[0])} ${f1(p[1] - r * 0.75)} ${f1(p[0] - r * 0.95)} ${f1(p[1] - r * 0.35)} Z`} fill={SNOW} opacity={snow} />}
    </g>
  );
};

/** a log seen from the side (flying / in the pit) */
const LogSide: React.FC<{ p: V; rot: number; len?: number; r?: number; charred?: boolean; o?: number }> = ({ p, rot, len = 74, r = 15, charred = false, o = 1 }) => (
  <g transform={`translate(${f1(p[0])} ${f1(p[1])}) rotate(${f1(rot)})`} opacity={o}>
    <rect x={-len / 2} y={-r} width={len} height={2 * r} rx={r * 0.5} fill={charred ? "#231812" : "url(#fx-bark)"} stroke={INK} strokeWidth={2.2} />
    <path d={`M${f1(-len / 2 + 10)} ${f1(-r * 0.35)} L${f1(len / 2 - 14)} ${f1(-r * 0.45)} M${f1(-len / 2 + 18)} ${f1(r * 0.3)} L${f1(len / 2 - 22)} ${f1(r * 0.25)}`} stroke={charred ? "#3a2a20" : "#2d1f15"} strokeWidth={1.6} opacity={0.8} />
    <ellipse cx={len / 2 - 1} cy={0} rx={r * 0.45} ry={r} fill={charred ? "#2b211b" : "url(#fx-face)"} stroke={INK} strokeWidth={2} />
  </g>
);

/** paper tag with a hole, notched left end */
const tagW = (text: string, fs: number) => text.length * fs * 0.6 + 34;
const Tag: React.FC<{ x: number; y: number; rot: number; text: string; fs?: number; o?: number; sy?: number }> = ({ x, y, rot, text, fs = 28, o = 1, sy = 1 }) => {
  const w = tagW(text, fs), h = fs * 1.5;
  const x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2, n = h * 0.4;
  return (
    <g transform={`translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(1 ${f1(sy)})`} opacity={o}>
      <path d={`M${f1(x0 + n)} ${f1(y0)} L${f1(x1)} ${f1(y0)} L${f1(x1)} ${f1(y1)} L${f1(x0 + n)} ${f1(y1)} L${f1(x0)} ${f1(y1 - n)} L${f1(x0)} ${f1(y0 + n)} Z`}
        fill="#efe6cf" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <circle cx={x0 + n * 0.7} cy={0} r={4} fill="#2a2420" stroke="#8a7a60" strokeWidth={1.2} />
      <text x={x0 + n + (w - n) / 2 - 2} y={fs * 0.36} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={fs} fill={INK}>{text}</text>
    </g>
  );
};
const tagHole = (x: number, y: number, rot: number, text: string, fs = 28): V => {
  const lx = -tagW(text, fs) / 2 + fs * 1.5 * 0.4 * 0.7, a = (rot * Math.PI) / 180;
  return [x + Math.cos(a) * lx, y + Math.sin(a) * lx];
};

/** a PAYDAY bundle: 5 log ends tied with a rope (local origin = bottom centre) */
const Bundle: React.FC<{ p: V; rot?: number; o?: number; lit?: number }> = ({ p, rot = 0, o = 1, lit = 1 }) => {
  const pts: V[] = [[-LD, -LR], [0, -LR], [LD, -LR], [-LD / 2, -LR - ROW], [LD / 2, -LR - ROW]];
  const rope = `M-46 -4 L46 -4 L30 ${-LR - ROW - 17} L-30 ${-LR - ROW - 17} Z`;
  return (
    <g transform={`translate(${f1(p[0])} ${f1(p[1])}) rotate(${f1(rot)})`} opacity={o}>
      {pts.map((q, i) => <LogEnd key={i} p={q} seed={40 + i} lit={lit} />)}
      <path d={rope} fill="none" stroke="#c9a46a" strokeWidth={4.5} strokeLinejoin="round" />
      <path d={rope} fill="none" stroke="#7a5a30" strokeWidth={1.3} strokeDasharray="5 4" strokeLinejoin="round" />
      <circle cx={0} cy={-LR - ROW - 17} r={6} fill="#c9a46a" stroke={INK} strokeWidth={1.5} />
    </g>
  );
};
const PAYTAG_FS = 24;

// ------------------------------------------------------------------ the fire itself
type FireGeo = { f: number; H: number; Wb: number; lean: number; whoosh: number };
const fireGeo = (lane: LaneId, t: number): FireGeo => {
  const f = Math.max(0, fire(lane, t)), df = f - fire(lane, t - 3);
  const whoosh = clamp(df / 0.5);
  const H = 380 * Math.pow(f, 0.9) * (1 + 0.35 * whoosh);
  const Wb = (56 + 84 * Math.pow(f, 0.8)) * (1 - 0.15 * whoosh);
  return { f, H, Wb, lean: windAt(t) * 0.35, whoosh };
};

const flameLayer = (g: FireGeo, t: number, layer: number): string => {
  const N = 9, sc = [1, 0.8, 0.58, 0.36][layer], wsc = [1, 0.8, 0.56, 0.34][layer];
  const bx = FIRE.x, by = FIRE.y - 16, Wb = g.Wb * wsc, H = g.H * sc;
  let d = "";
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1) - 0.5, ox = u * Wb * 0.82;
    const prof = 1 - 0.62 * Math.pow(Math.abs(u * 2), 1.4);
    const fl = 0.72 + 0.4 * (0.5 + 0.5 * noise1(t / 3.2 + i * 7.3, layer + 1)) + 0.12 * noise1(t / 1.7 + i * 2.1, layer + 9);
    const h = Math.max(4, H * prof * fl);
    const w = (Wb / N) * 1.75;
    const x = bx + ox;
    const tx = x + u * h * 0.45 + noise1(t / 6 + i * 3.1, 20 + layer) * w * 0.9 + g.lean * h;
    const ty = by - h;
    d += `M${f1(x - w)} ${f1(by)} C${f1(x - w * 1.25)} ${f1(by - h * 0.38)} ${f1(tx - w * 0.35)} ${f1(by - h * 0.72)} ${f1(tx)} ${f1(ty)} C${f1(tx + w * 0.35)} ${f1(by - h * 0.72)} ${f1(x + w * 1.25)} ${f1(by - h * 0.38)} ${f1(x + w)} ${f1(by)} Z `;
  }
  const rx = Wb * 0.55, ry = Math.min(H * 0.2, 40);
  d += `M${f1(bx - rx)} ${f1(by)} A${f1(rx)} ${f1(ry)} 0 0 1 ${f1(bx + rx)} ${f1(by)} A${f1(rx)} ${f1(ry * 0.5)} 0 0 1 ${f1(bx - rx)} ${f1(by)} Z`;
  return d;
};

/** charred logs in the pit + glowing coals (grey ash when out) */
const PitLogs: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const alive = clamp(f / 0.02);
  const coal = alive * (f < 0.2 ? 1 : 0.7);
  return (
    <g>
      <LogSide p={[FIRE.x - 24, FIRE.y - 20]} rot={-16} len={92} r={11} charred />
      <LogSide p={[FIRE.x + 26, FIRE.y - 18]} rot={198} len={88} r={11} charred />
      <LogSide p={[FIRE.x + 2, FIRE.y - 12]} rot={4} len={84} r={10} charred />
      <g stroke="#ff6a1a" strokeWidth={2.2} strokeLinecap="round" fill="none" opacity={0.85 * alive}>
        <path d={`M${FIRE.x - 58} ${FIRE.y - 12} l14 -4 l8 3 l12 -5`} />
        <path d={`M${FIRE.x + 10} ${FIRE.y - 26} l16 5 l10 -2 l14 6`} />
        <path d={`M${FIRE.x - 26} ${FIRE.y - 8} l18 -1 l12 2 l16 -2`} />
      </g>
      {f <= 0.001 && <ellipse cx={FIRE.x} cy={FIRE.y - 6} rx={60} ry={7} fill="#55504b" opacity={0.6} />}
      {Array.from({ length: 11 }, (_, i) => {
        const x = FIRE.x + (hash(i + 70) - 0.5) * 110, y = FIRE.y - 6 + hash(i + 80) * 6;
        const pulse = 0.55 + 0.45 * noise1(t / 9 + i * 4.7, 33);
        return <ellipse key={i} cx={x} cy={y} rx={6 + hash(i + 90) * 6} ry={3.5 + hash(i + 95) * 2}
          fill={alive > 0 ? (pulse > 0.75 ? "#ffb347" : "#ff5a14") : "#3d3936"} opacity={alive > 0 ? coal * pulse : 0.9} />;
      })}
    </g>
  );
};

/** thin smoke wisp when the fire is low / out (bent by the storm wind) */
const Smoke: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const k = clamp((0.14 - f) / 0.09);
  if (k <= 0) return null;
  const w = windAt(t);
  return (
    <g filter="url(#fx-blur4)">
      {Array.from({ length: 16 }, (_, i) => {
        const age = mod(t / 70 + i / 16, 1);
        const y = FIRE.y - 30 - age * 300;
        const x = FIRE.x + noise1(age * 3 - t / 40 + i * 0.13, 55) * 26 * (0.3 + age) + age * age * (40 + w * 260);
        const o = k * 0.38 * Math.sin(Math.PI * age) * (1 - w * 0.6);
        return <circle key={i} cx={x} cy={y} r={7 + age * 20} fill="#9a9590" opacity={o} />;
      })}
    </g>
  );
};

/** sparks (and bursts after each slow log) */
const Sparks: React.FC<{ lane: LaneId; t: number; g: FireGeo }> = ({ lane, t, g }) => {
  const out: React.ReactNode[] = [];
  if (g.f > 0.06) {
    for (let i = 0; i < 44; i++) {
      if (hash(i + 13) > g.f * 0.9 + g.whoosh) continue;
      const P = 34 + hash(i) * 30, age = mod(t + hash(i + 5) * P, P) / P;
      const rise = (g.H * 1.1 + 90) * age;
      const x = FIRE.x + (hash(i + 9) - 0.5) * g.Wb * 0.7 + noise1(t / 10 + i * 1.7, 4) * 28 * age + windAt(t) * age * 260;
      const y = FIRE.y - 30 - g.H * 0.3 - rise;
      out.push(<circle key={`s${i}`} cx={x} cy={y} r={1.4 + hash(i + 21) * 1.8} fill={age < 0.4 ? "#fff1b0" : FIRE_HOT} opacity={(1 - age) * 0.95} />);
    }
  }
  if (lane === "slow") for (const b of SLOW_LOGS) {
    const a = t - b;
    if (a < 0 || a > 14) continue;
    for (let i = 0; i < 12; i++) {
      const ang = -Math.PI / 2 + (hash(b + i * 3) - 0.5) * 1.6, sp = 5 + hash(b + i * 7) * 6;
      const x = FIRE.x - 10 + Math.cos(ang) * sp * a, y = FIRE.y - 30 + Math.sin(ang) * sp * a + 0.25 * a * a;
      out.push(<circle key={`b${b}-${i}`} cx={x} cy={y} r={2} fill="#fff1b0" opacity={1 - a / 14} />);
    }
  }
  return <g>{out}</g>;
};

// ------------------------------------------------------------------ the woodpile + tags + bundles + thrown wood
/** FAST 0-22, synced to castTop: logs 11-14 are already in the air at frame 0 (thrown from the pile), 8-10 / 5-7 are in the
 *  man's / woman's hands before frame 0, 2-4 picked up at 11, 0-1 at 13; each group flies from handsTop(who).near at its
 *  release frame (RELEASES_TOP). PAYDAY bundles: picked up on landing, thrown from the hands at the later releases. */
type Rel = { who: Who; t: number };
const RELEASES: Rel[] = (CT as unknown as { RELEASES_TOP?: Rel[] }).RELEASES_TOP ?? [
  { who: "man", t: 2 }, { who: "woman", t: 7 }, { who: "man", t: 20 }, { who: "woman", t: 21 },
  { who: "man", t: 305 }, { who: "woman", t: 305 }, { who: "man", t: 340 }, { who: "woman", t: 340 }, { who: "woman", t: 485 },
];
const EARLY_GROUPS = [[8, 9, 10], [5, 6, 7], [2, 3, 4], [0, 1]];
const pickT = (k: number) => (k >= 11 ? -100 : k >= 5 ? -10 : k >= 2 ? 11 : 13);
const preT = (k: number) => -6 + (14 - k); // k 14..11 launched at -6..-3
type Fly = { key: string; from: V; t0: number; dur: number; seed: number };
const FAST_FLIGHTS = (t: number): Fly[] => {
  const out: Fly[] = [];
  for (let k = 11; k < PER; k++) out.push({ key: `p${k}`, from: logPos(k), t0: preT(k), dur: 9, seed: k });
  let early = 0;
  RELEASES.forEach((r, ri) => {
    if (r.t < 30) {
      const g = EARLY_GROUPS[early++] ?? [];
      g.forEach((k, j) => {
        const h = handNear("fast", r.who, r.t) ?? logPos(k);
        out.push({ key: `e${k}`, from: [h[0] + j * 5, h[1] - j * 6], t0: r.t + j * 0.8, dur: 9, seed: k });
      });
    } else {
      const n = r.t >= 480 ? 1 : 2;
      for (let j = 0; j < n; j++) {
        if (t < r.t - 1 || t > r.t + 8) continue;
        const h = handNear("fast", r.who, r.t) ?? [PILE.x, GROUND_Y - 40];
        out.push({ key: `r${ri}-${j}`, from: [h[0] + j * 5, h[1] - j * 6], t0: r.t + j * 0.6, dur: 5, seed: 300 + ri * 3 + j });
      }
    }
  });
  return out;
};
const arc = (a: V, b: V, u: number, peak: number): V => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - peak * 4 * u * (1 - u)];
const pileCount = (lane: LaneId, t: number) => {
  if (lane === "slow") return pile(lane, t) * PER;
  let n = 0;
  if (t < 24) for (let k = 0; k < PER; k++) if (t < pickT(k)) n++;
  return n;
};

const Woodpile: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const logs: React.ReactNode[] = [];
  const sn = snowAt(t) * snowKeep(lane, t, PILE.x);
  const L = (k: number) => { const q = logPos(k); return litAt(lane, t, q[0], q[1]); };
  if (lane === "fast") {
    if (t < 24) for (let k = 0; k < PER; k++) if (t < pickT(k)) logs.push(<LogEnd key={k} p={logPos(k)} seed={k} lit={L(k)} />);
  } else {
    const n = pile(lane, t) * PER, full = Math.floor(n), fr = n - full;
    for (let k = 0; k < full && k < ORDER.length; k++) logs.push(<LogEnd key={k} p={logPos(k)} seed={k} lit={L(k)} snow={sn} />);
    if (fr > 0.02 && full < ORDER.length) logs.push(<LogEnd key="fr" p={logPos(full)} s={0.5 + 0.5 * fr} o={fr} seed={full} lit={L(full)} snow={sn} />);
  }
  // "$3,000" tag: hung on the pile's front while it stands, lying on the bare ground when it is gone
  const hung = clamp((pileCount(lane, t) - 2) / 3);
  const tx = lerp(PILE.x - 22, PILE.x + 4, hung), ty = lerp(GROUND_Y + 30, GROUND_Y - 24, hung), rot = lerp(-5, 4, hung);
  const hole = tagHole(tx, ty, rot, TAGS.pile);
  const anchor: V = [PILE.x - LD * 0.5, GROUND_Y - LR - ROW * 1.5];
  return (
    <g>
      {logs}
      {hung > 0.05 && (
        <g opacity={hung}>
          <path d={`M${f1(anchor[0])} ${f1(anchor[1])} Q${f1((anchor[0] + hole[0]) / 2 - 8)} ${f1((anchor[1] + hole[1]) / 2 + 8)} ${f1(hole[0])} ${f1(hole[1])}`} fill="none" stroke="#d8cdb4" strokeWidth={2} />
          <circle cx={anchor[0]} cy={anchor[1]} r={3} fill="#d8cdb4" />
        </g>
      )}
      <Tag x={tx} y={ty} rot={rot} text={TAGS.pile} sy={lerp(0.9, 1, hung)} />
    </g>
  );
};

/** PAYDAY bundles: fall, bounce, dust. slow: sits on the pile then merges into it. fast: thrown on the fire at once,
 *  its tag drops to the bare ground next to the "$3,000" tag. back = falling/sitting/ground tags, front = flying to the fire */
const FALL = 14;
const PAY_GROUND: [number, number, number][] = [[122, 44, 7], [34, 80, -5], [-104, 72, 4]];
const Paydays: React.FC<{ lane: LaneId; t: number; front: boolean }> = ({ lane, t, front }) => {
  const out: React.ReactNode[] = [];
  PAYDAYS[lane].forEach((t0, k) => {
    const a = t - t0;
    const landY = lane === "fast" ? GROUND_Y : pileTopY(pile(lane, t0 - 3) * PER) + 4;
    const tagAt = (p: V): V => [p[0] + 50, p[1] - 62];
    if (lane === "fast" && !front && a >= 1) {
      const [ox, oy, r] = PAY_GROUND[k % 3];
      const u = clamp((a - 1) / 7);
      const s = tagAt([PILE.x, landY]), gx = PILE.x + ox, gy = GROUND_Y + oy;
      out.push(<Tag key={`pt${k}`} x={lerp(s[0], gx, u)} y={lerp(s[1], gy, u) - 30 * Math.sin(Math.PI * u)} rot={lerp(10, r, u) + (1 - u) * 40 * Math.sin(u * 6)}
        text={TAGS.payday} fs={PAYTAG_FS} sy={lerp(1, 0.9, u)} o={0.92} />);
    }
    if (a < -FALL || a > 22 || front) return;
    if (lane === "fast" && a >= 2) return; // picked up: castTop holds it, Thrown flies it from the hands
    const flying = false;
    let p: V, rot = 0, o = 1;
    if (a < 0) {
      const u = (a + FALL) / FALL;
      p = [PILE.x, lerp(-170, landY, u * u)];
      rot = (1 - u) * 8;
    } else {
      const bounce = a < 8 ? Math.abs(Math.sin((a / 8) * Math.PI)) * 14 * (1 - a / 8) : 0;
      p = [PILE.x, landY - bounce];
      o = lane === "slow" ? 1 - sstep(12, 22, a) : 1;
    }
    out.push(<Bundle key={`b${k}`} p={p} rot={rot} o={o} lit={Math.max(0.35, litAt(lane, t, p[0], p[1]))} />);
    if (!flying && !(lane === "fast" && a >= 1)) {
      const tp = tagAt(p), hole = tagHole(tp[0], tp[1], 10, TAGS.payday, PAYTAG_FS);
      out.push(<path key={`ts${k}`} d={`M${f1(p[0] + 22)} ${f1(p[1] - LR - ROW - 14)} L${f1(hole[0])} ${f1(hole[1])}`} stroke="#d8cdb4" strokeWidth={2} opacity={o} />);
      out.push(<Tag key={`t${k}`} x={tp[0]} y={tp[1]} rot={10} text={TAGS.payday} fs={PAYTAG_FS} o={o} />);
    }
    if (a >= 0 && a < 16) {
      for (let i = 0; i < 7; i++) {
        const side = i % 2 ? 1 : -1, sp = 2.5 + hash(t0 + i) * 3;
        out.push(<circle key={`d${k}-${i}`} cx={PILE.x + side * (36 + sp * a * 2.2)} cy={landY - 6 - a * 0.9 - hash(i + t0) * 8}
          r={5 + a * 1.2} fill="#8c7a66" opacity={0.16 * (1 - a / 16)} filter="url(#fx-blur2)" />);
      }
    }
  });
  return <g>{out}</g>;
};

/** thrown wood: FAST 0-22 the whole pile in arcs; SLOW one log per SLOW_LOGS frame (short arc into the fire) */
const Thrown: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const out: React.ReactNode[] = [];
  if (lane === "fast") {
    for (const fl of FAST_FLIGHTS(t)) {
      const a = t - fl.t0;
      if (a < 0 || a > fl.dur) continue;
      const u = a / fl.dur, k = fl.seed;
      const tgt: V = [FIRE.x + (hash(k + 200) - 0.5) * 80, FIRE.y - 30 - hash(k + 210) * 20];
      const p = arc(fl.from, tgt, u, (fl.dur > 6 ? 90 : 50) + hash(k + 220) * 50);
      const spin = (hash(k + 230) > 0.5 ? 1 : -1) * (160 + hash(k + 240) * 260);
      out.push(<LogSide key={fl.key} p={p} rot={u * spin + hash(k) * 40} len={62} r={LR} o={u > 0.88 ? 1 - (u - 0.88) / 0.12 : 1} />);
    }
  }
  if (lane === "slow") {
    for (const s of SLOW_LOGS) {
      const a = t - (s - 9);
      if (a < 0 || a > 9) continue;
      const u = a / 9;
      const from = handNear("slow", "woman", s - 9) ?? [PILE.x + 30, pileTopY(pileCount(lane, s - 9)) - 6];
      const p = arc(from, [FIRE.x - 12, FIRE.y - 28], u, 60);
      out.push(<LogSide key={s} p={p} rot={-20 + u * 120} len={54} r={12} o={u > 0.85 ? 1 - (u - 0.85) / 0.15 : 1} />);
    }
  }
  return <g>{out}</g>;
};

// ------------------------------------------------------------------ snow + breath
const SnowField: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const S = snowAmt(t);
  if (S <= 0) return null;
  const w = windAt(t), WI = windInt(t), R = meltR(lane, t);
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 120; i++) {
    if (hash(i + 500) > S) continue;
    const vx = 26 + hash(i + 510) * 22, vy = 4 + hash(i + 520) * 5;
    const x = mod(hash(i + 530) * 1400 + WI * vx + noise1(t / 20 + i, 61) * 20, 1400) - 160;
    const y = mod(hash(i + 540) * (LANE_H + 120) + (t - B.STORM[0]) * vy, LANE_H + 120) - 60;
    let o = 0.55 + 0.4 * hash(i + 550);
    if (R > 0) o *= sstep(R * 0.55, R * 0.95, Math.hypot(x - FIRE.x, (y - (FIRE.y - 80)) * 1.4));
    if (o < 0.02) continue;
    if (i % 3 !== 0 && w > 0.15) {
      const L = 14 + 46 * w * (0.6 + hash(i + 560) * 0.6), ang = Math.atan2(vy, vx * w);
      out.push(<path key={i} d={`M${f1(x)} ${f1(y)} l${f1(-Math.cos(ang) * L)} ${f1(-Math.sin(ang) * L)}`} stroke={SNOW} strokeWidth={1.6 + hash(i + 570) * 1.4} strokeLinecap="round" opacity={o * 0.7} />);
    } else {
      out.push(<circle key={i} cx={x} cy={y} r={2 + hash(i + 580) * 2.6} fill={SNOW} opacity={o} />);
    }
  }
  return <g>{out}</g>;
};

/** breath fog: FAST lane in the dark */
const Breath: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  if (lane !== "fast") return null;
  const on = (tt: number) => (tt >= B.apart[0] && tt <= B.apart[1]) || (tt >= 360 && fire(lane, tt) < 0.1);
  const out: React.ReactNode[] = [];
  WHO.forEach((who, wi) => {
    const P = 42, off = wi * 21, k0 = Math.floor((t - off) / P);
    for (let k = k0 - 1; k <= k0; k++) {
      const born = k * P + off, a = t - born;
      if (a < 0 || a > 28 || !on(born)) continue;
      const fig = castT.actorsTop?.(born).find((f) => f.id === who);
      const h = headOr(lane, who, born), dir = fig ? (fig.flip ? -1 : 1) : who === "man" ? 1 : -1, u = a / 28;
      for (let j = 0; j < 3; j++) {
        const x = h[0] + dir * (24 + u * 26 + j * 7), y = h[1] + 8 - u * 22 - j * 4;
        out.push(<circle key={`${who}${k}${j}`} cx={x} cy={y} r={(5 + u * 16) * (1 - j * 0.25)} fill="#eef3f8" opacity={0.62 * Math.sin(Math.PI * Math.min(1, u * 1.4)) * (1 - j * 0.3)} />);
      }
    }
  });
  return <g filter="url(#fx-blur2)">{out}</g>;
};

// ------------------------------------------------------------------ layers
export const FireBack: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const g = fireGeo(lane, t);
  const R = (90 + 300 * g.f) * (1 + 0.06 * noise1(t / 3, 88));
  const alive = clamp(g.f / 0.02);
  return (
    <g>
      {alive > 0 && (
        <g>
          <ellipse cx={FIRE.x} cy={FIRE.y - 40 - g.H * 0.35} rx={R} ry={R * 1.05} fill="url(#fx-glow)" opacity={clamp(0.2 + g.f * 0.55) * alive} />
          {g.f < 0.2 && <ellipse cx={FIRE.x} cy={FIRE.y - 12} rx={75} ry={36} fill="url(#fx-ember)" opacity={0.8 * alive * (0.8 + 0.2 * noise1(t / 8, 3))} />}
        </g>
      )}
      <Woodpile lane={lane} t={t} />
      <Paydays lane={lane} t={t} front={false} />
    </g>
  );
};

export const FireFront: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const g = fireGeo(lane, t);
  const flames = clamp((g.f - 0.045) / 0.08);
  return (
    <g>
      <Thrown lane={lane} t={t} />
      <Paydays lane={lane} t={t} front />
      <PitLogs t={t} f={g.f} />
      {flames > 0 && (
        <g opacity={flames}>
          <path d={flameLayer(g, t, 0)} fill="url(#fx-fl0)" filter="url(#fx-blur6)" opacity={0.9} />
          <path d={flameLayer(g, t, 0)} fill="url(#fx-fl0)" />
          <path d={flameLayer(g, t, 1)} fill="url(#fx-fl1)" />
          <path d={flameLayer(g, t, 2)} fill="url(#fx-fl2)" />
          <path d={flameLayer(g, t, 3)} fill="url(#fx-fl3)" filter="url(#fx-blur2)" />
        </g>
      )}
      <Sparks lane={lane} t={t} g={g} />
      <Smoke t={t} f={g.f} />
      <Breath lane={lane} t={t} />
      <SnowField lane={lane} t={t} />
    </g>
  );
};
