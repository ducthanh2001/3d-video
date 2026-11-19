// Scene 2 (coins) of "Make the days count" v6 (SCRIPT-make-the-days-count-v6.md, scene 2): "Every morning, you get one. /
// You can't save it for later."  A bare hillside at dawn. One gold coin engraved TODAY drops into each figure's hands.
// COUNTING (left, flat ground) stands his coin in the slot of a rock and counts it: SAVED 1. YOU (right, foot of the hill)
// lays his flat into the slope as a gold step and steps up onto it. The sky runs to night, the clock to 12:00.
// Reveal (57, midnight, slow): the saved coin turns grey, cracks and crumbles to dust, SAVED 0 in red; YOU's step stays gold.
// 85-146 time-lapse: days flicker past, DAY 1 -> 365 (slow at first, a blur in the middle, landing on the morning of 365).
// Every morning COUNTING saves one, every midnight it crumbles and the grey heap round his feet grows; YOU lays one step a
// day up the hill to the summit. Camera: locked wide on day one, a small push at the reveal, an eased pull-back in the lapse.
import React from "react";
import { V, clamp, ease, lerp, lerpV, track } from "../../kit/core";
import { HIP_H, Hero, POSES, Pose, armAt, mixPose } from "../../kit/hero";
import { Glow, Rays, Sparkle } from "../../kit/fx";
import { J, reach } from "../pressure/Frames3";
import { CNT_LOOK, Counter, GOLD, LabelTag, RED, SANS, YOU_LOOK, bump, rnd } from "./common";

// ---------------------------------------------------------------- world
const G = 1500, S = 0.88, H = HIP_H, INK = "#0b0b0d";
const CX = 430; // COUNTING stands here, facing left to his rock
const RX = 282, RW = 150, RH = 112, RTOP = G - RH; // the rock with the slot
const YX = 726; // YOU starts here at the foot of the hill, facing right
const SLOPE = 1.11, X0 = 800, WS = 60, R = 78, N = 14, HTOP = R * (N + 1), XD = 2120;
const CR = 54; // coin radius (face-on)
const SLOT: V = [RX - 4, RTOP + 8 - CR]; // centre of the coin standing in the slot

const softplus = (u: number) => (u > 30 ? u : Math.log(1 + Math.exp(u)));
const smin = (a: number, b: number, k = 40) => { const m = Math.min(a, b); return m - k * Math.log(Math.exp(-(a - m) / k) + Math.exp(-(b - m) / k)); };
/** hill height above the ground at world x */
const hill = (x: number) => Math.max(0, smin(smin(SLOPE * WS * softplus((x - X0) / WS), HTOP), HTOP - 0.9 * WS * softplus((x - XD) / WS)));
const xAt = (h: number) => { let a = X0 - 400, b = XD; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (hill(m) < h) a = m; else b = m; } return (a + b) / 2; };
// steps: step j's top is R*(j+1) above the ground; its back end is set into the slope at XE[j]
const XE = Array.from({ length: N }, (_, j) => xAt(R * (j + 1)));
const stepTop = (j: number) => G - R * (j + 1);
const stepC = (j: number): V => [XE[j] - 28, stepTop(j)];
const XS = XE[N - 1] + 120;
/** where YOU stands: -1 = the ground at the foot, 0..N-1 = the steps, N = the summit */
const P = (j: number): V => (j < 0 ? [YX, G] : j >= N ? [XS, G - hill(XS)] : [XE[j] - 36, stepTop(j)]);
const HILL_D = (() => {
  const pts: string[] = [`M-900 ${G}`];
  for (let x = -900; x <= 2900; x += 12) pts.push(`L${x} ${(G - hill(x)).toFixed(1)}`);
  pts.push(`L2900 2600 L-900 2600 Z`);
  return pts.join(" ");
})();
const TUFTS = Array.from({ length: 70 }, (_, i) => { const x = -300 + i * 44 + rnd(i) * 20; return { x, y: G - hill(x), k: rnd(i + 9) }; });

// ---------------------------------------------------------------- time: d = days (1.0 = dawn of day 1, +0.75 = midnight)
const D_END = 365.17, L0 = 85, L1 = 146;
const dOf = (t: number) => {
  if (t < 57) return 1 + 0.75 * Math.pow(clamp(t / 57), 1.25);
  if (t < L0) return 1.75 + 0.05 * ((t - 57) / (L0 - 57));
  if (t < L1) return Math.exp(lerp(Math.log(1.8), Math.log(D_END), ease.inOut((t - L0) / (L1 - L0))));
  return D_END + 0.0006 * (t - L1);
};
const tOfD = (d: number) => { let a = 0, b = 170; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (dOf(m) < d) a = m; else b = m; } return (a + b) / 2; };
const rateAt = (t: number) => Math.abs(dOf(t + 0.5) - dOf(t - 0.5));
/** YOU's progress up the stair: 0.6 = standing on step 0, N + 0.6 = standing on the summit */
const qOf = (d: number) => 0.6 + N * (Math.log(1 + Math.max(0, d - 2) / 4) / Math.log(1 + (D_END - 2) / 4));
// cue frames (computed once)
const DAY_CUES = [2, 3, 4, 5, 6].map((n) => tOfD(n)).concat([L1]);
const SAVE_CUES = [24, 61, ...[2, 3, 4].flatMap((n) => [tOfD(n + 0.06), tOfD(n + 0.75)])];

// ---------------------------------------------------------------- colour
const hx = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const toHex = (v: number[]) => `#${v.map((x) => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, "0")).join("")}`;
const mixC = (a: string, b: string, u: number) => { const A = hx(a), B = hx(b); return toHex(A.map((v, i) => lerp(v, B[i], clamp(u)))); };
const SKY: [number, string, string][] = [
  [0, "#1a2240", "#c4784c"], [0.1, "#283856", "#d49a62"], [0.25, "#36465e", "#8a95a2"], [0.45, "#2a2240", "#b0603e"],
  [0.56, "#0d0f1c", "#2a2236"], [0.75, "#05060c", "#0f1322"], [0.92, "#0c1122", "#2a2a40"], [1, "#1a2240", "#c4784c"],
];
const skyAt = (ph: number): [string, string] => {
  let i = 0; while (i < SKY.length - 2 && ph >= SKY[i + 1][0]) i++;
  const a = SKY[i], b = SKY[i + 1], u = ease.inOut((ph - a[0]) / (b[0] - a[0]));
  return [mixC(a[1], b[1], u), mixC(a[2], b[2], u)];
};
const GOLD_L = "#ffd66a", GOLD_D = "#b57a10";

// ---------------------------------------------------------------- objects
/** the TODAY coin, face on. sq squashes it vertically (a coin being laid flat), grey 0..1 drains the gold, clipTop eats it from the top */
const Coin: React.FC<{ c: V; r?: number; sq?: number; grey?: number; rot?: number; clipTop?: number }> = ({ c, r = CR, sq = 1, grey = 0, rot = 0, clipTop }) => {
  const id = React.useId().replace(/:/g, "");
  const f1 = mixC(GOLD_L, "#a9a9b0", grey), f2 = mixC(GOLD, "#77777e", grey), f3 = mixC(GOLD_D, "#4a4a50", grey);
  return (
    <g transform={`translate(${c[0]} ${c[1]}) rotate(${rot}) scale(1 ${sq})`}>
      <defs>
        <radialGradient id={`${id}g`} cx="38%" cy="32%" r="75%"><stop offset="0" stopColor={f1} /><stop offset="0.6" stopColor={f2} /><stop offset="1" stopColor={f3} /></radialGradient>
        {clipTop !== undefined && <clipPath id={`${id}c`}><rect x={-r - 8} y={-r - 8 + clipTop * (2 * r + 16)} width={2 * r + 16} height={2 * r + 16} /></clipPath>}
      </defs>
      <g clipPath={clipTop !== undefined ? `url(#${id}c)` : undefined}>
        <circle r={r + 4} fill={INK} />
        <circle r={r} fill={`url(#${id}g)`} />
        <circle r={r * 0.8} fill="none" stroke={f3} strokeWidth={3} />
        <text y={r * 0.17} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={r * 0.5} letterSpacing={1} fill={mixC("#5a3804", "#3c3c42", grey)}>TODAY</text>
        <path d={`M${-r * 0.62} ${-r * 0.3} A${r * 0.7} ${r * 0.7} 0 0 1 ${-r * 0.2} ${-r * 0.68}`} fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.45 * (1 - grey)} />
      </g>
    </g>
  );
};
/** a coin lying flat, set into the slope as a step: (x, y) = centre of its top face */
const StepCoin: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const rx = 50, ry = 12, th = 16;
  return (
    <g>
      <path d={`M${x - rx} ${y} L${x - rx} ${y + th} A${rx} ${ry} 0 0 0 ${x + rx} ${y + th} L${x + rx} ${y} Z`} fill={GOLD_D} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
      <path d={`M${x - rx + 4} ${y + th * 0.55} A${rx} ${ry} 0 0 0 ${x + rx - 4} ${y + th * 0.55}`} fill="none" stroke="#8a5a0c" strokeWidth={2} />
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={GOLD} stroke={INK} strokeWidth={3.5} />
      <ellipse cx={x} cy={y} rx={rx * 0.78} ry={ry * 0.7} fill="none" stroke={GOLD_L} strokeWidth={2} opacity={0.9} />
    </g>
  );
};
const Rock: React.FC = () => (
  <g>
    <path d={`M${RX - RW / 2} ${G} L${RX - RW / 2 + 6} ${RTOP + 26} Q${RX - RW / 2 + 12} ${RTOP + 2} ${RX - 30} ${RTOP} L${RX + 40} ${RTOP + 2} Q${RX + RW / 2 - 6} ${RTOP + 6} ${RX + RW / 2 - 2} ${RTOP + 34} L${RX + RW / 2 + 4} ${G} Z`}
      fill="#38383f" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <path d={`M${RX - RW / 2 + 12} ${RTOP + 10} Q${RX - 20} ${RTOP + 4} ${RX + 50} ${RTOP + 8}`} fill="none" stroke="#6a6a72" strokeWidth={4} strokeLinecap="round" />
    <path d={`M${RX + 18} ${RTOP + 40} l-14 26 l10 22`} fill="none" stroke="#202024" strokeWidth={3} strokeLinecap="round" />
    <rect x={SLOT[0] - CR - 4} y={RTOP - 2} width={2 * CR + 8} height={12} rx={4} fill="#121216" stroke={INK} strokeWidth={2} />
  </g>
);
/** the grey dust heap round COUNTING's feet; k 0..1 = how much has crumbled */
const Heap: React.FC<{ k: number }> = ({ k }) => {
  if (k <= 0) return null;
  const h = 8 + 118 * k, w = 60 + 290 * k, cx = 372;
  return (
    <g>
      <path d={`M${cx - w} ${G + 2} C${cx - w * 0.55} ${G - h * 0.15} ${cx - w * 0.45} ${G - h} ${cx} ${G - h} C${cx + w * 0.45} ${G - h} ${cx + w * 0.55} ${G - h * 0.15} ${cx + w} ${G + 2} Z`}
        fill="#6c6c72" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
      <path d={`M${cx - w * 0.5} ${G - h * 0.55} Q${cx - w * 0.2} ${G - h * 0.92} ${cx + w * 0.1} ${G - h * 0.9}`} fill="none" stroke="#9a9aa0" strokeWidth={4} strokeLinecap="round" opacity={0.6} />
      {Array.from({ length: Math.round(8 + 40 * k) }, (_, i) => {
        const u = rnd(i * 3 + 1) * 2 - 1, x = cx + u * w * 0.85, top = G - h * Math.pow(1 - Math.abs(u) * 0.95, 1.6) * 0.9;
        return <circle key={i} cx={x} cy={lerp(top + 6, G - 4, rnd(i * 3 + 2))} r={2 + rnd(i * 3 + 3) * 3} fill={rnd(i) < 0.5 ? "#4c4c52" : "#8e8e94"} />;
      })}
    </g>
  );
};
/** dust grains falling from a crumbling coin (c = coin centre, u = 0..1 of the dissolve, top to bottom), landing on rock or ground */
const Crumble: React.FC<{ c: V; u: number; seed: number; n?: number }> = ({ c, u, seed, n = 46 }) => {
  if (u <= 0) return null;
  const out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const b = rnd(seed + i * 7) * 0.9, age = (u - b) * 24; // frames since this grain broke off (24 = the whole dissolve)
    if (age < 0) continue;
    const row = -CR + b * 2 * CR, half = Math.sqrt(Math.max(0, CR * CR - row * row));
    const x0 = c[0] + (rnd(seed + i * 7 + 1) * 2 - 1) * half, y0 = c[1] + row;
    const vx = (rnd(seed + i * 7 + 2) - 0.5) * 3.5;
    let x = x0 + vx * age, y = y0 + 0.9 * age * age * 0.5;
    const floor = Math.abs(x - RX) < RW / 2 - 6 ? RTOP + 6 : G - 3;
    if (y > floor) { y = floor; x = x0 + vx * Math.sqrt((2 * (floor - y0)) / 0.9); }
    const r = 2.5 + rnd(seed + i * 7 + 3) * 4.5;
    out.push(<circle key={i} cx={x} cy={y} r={r} fill={rnd(seed + i) < 0.5 ? "#8d8d93" : "#5c5c62"} stroke={INK} strokeWidth={1} />);
  }
  out.push(<ellipse key="puff" cx={c[0]} cy={c[1] + CR * 0.4} rx={CR * (0.6 + u * 1.4)} ry={CR * (0.4 + u * 0.7)} fill="#b8b8be" opacity={0.28 * Math.sin(Math.PI * clamp(u * 1.2))} />);
  return <g>{out}</g>;
};
/** a crack running down the coin, p 0..1 */
const CoinCrack: React.FC<{ c: V; p: number }> = ({ c, p }) => {
  if (p <= 0) return null;
  const L = (k: number) => clamp(p * 3 - k);
  const seg = (pts: V[], k: number) => { const m = Math.max(1, Math.round((pts.length - 1) * L(k))); return <polyline points={pts.slice(0, m + 1).map((q) => `${c[0] + q[0]},${c[1] + q[1]}`).join(" ")} />; };
  return (
    <g fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
      {seg([[-6, -54], [4, -30], [-8, -8], [6, 12], [-4, 34], [8, 54]], 0)}
      {p > 0.2 && seg([[-8, -8], [-30, -2], [-52, 10]], 0.6)}
      {p > 0.37 && seg([[6, 12], [28, 6], [50, 20]], 1.1)}
      {p > 0.53 && seg([[4, -30], [26, -40]], 1.6)}
    </g>
  );
};
const Clock: React.FC<{ x: number; y: number; hours: number; hot: number }> = ({ x, y, hours, hot }) => {
  const r = 56, ha = ((hours % 12) / 12) * 360, ma = (hours % 1) * 360;
  const hand = (a: number, l: number, w: number) => <line x1={x} y1={y} x2={x + Math.sin((a * Math.PI) / 180) * l} y2={y - Math.cos((a * Math.PI) / 180) * l} stroke="#f2f2f2" strokeWidth={w} strokeLinecap="round" />;
  return (
    <g>
      {hot > 0 && <circle cx={x} cy={y} r={r + 10 + 16 * hot} fill="none" stroke="#f2f2f2" strokeWidth={4} opacity={hot * 0.6} />}
      <circle cx={x} cy={y} r={r + 5} fill={INK} />
      <circle cx={x} cy={y} r={r} fill="#16161b" stroke="#d6d6dc" strokeWidth={5} />
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, l = i % 3 ? 7 : 13; return <line key={i} x1={x + Math.sin(a) * (r - 6)} y1={y - Math.cos(a) * (r - 6)} x2={x + Math.sin(a) * (r - 6 - l)} y2={y - Math.cos(a) * (r - 6 - l)} stroke="#bdbdc4" strokeWidth={i % 3 ? 2.5 : 4} />; })}
      {hand(ha, r * 0.5, 7)}
      {hand(ma, r * 0.78, 4.5)}
      <circle cx={x} cy={y} r={5} fill="#f2f2f2" />
    </g>
  );
};

// ---------------------------------------------------------------- figures
const local = (w: V, root: V): V => [(w[0] - root[0]) / S, (w[1] - root[1]) / S];
/** stepping up from root a to root b (facing right), u 0..1: lead foot up first, body rises, trail foot follows */
const stepUp = (u: number, a: V, b: V): { root: V; pose: Pose } => {
  u = clamp(u);
  const root: V = [lerp(a[0], b[0], ease.inOut(clamp(u / 0.85))), lerp(a[1], b[1], ease.inOut(clamp((u - 0.15) / 0.75)))];
  const lead: V = u < 0.4 ? (() => { const e = ease.inOut(u / 0.4); return [lerp(a[0] + 18, b[0] + 16, e), lerp(a[1], b[1], e) - Math.sin(e * Math.PI) * 26]; })() : [b[0] + 16, b[1]];
  const trail: V = u < 0.55 ? [a[0] - 14, a[1]] : (() => { const e = ease.inOut((u - 0.55) / 0.45); return [lerp(a[0] - 14, b[0] - 14, e), lerp(a[1], b[1], e) - Math.sin(e * Math.PI) * 30]; })();
  const sw = Math.sin(u * Math.PI);
  return { root, pose: { hip: [6 * sw, -H + 18 * sw], lean: 6 + 14 * sw, head: -8, hN: armAt(-22 * sw + 4, 20 + 30 * sw), hF: armAt(26 * sw + 4, 20 + 20 * sw), fN: local(lead, root), fF: local(trail, root) } };
};
const catchBase: Pose = { hip: [0, -H + 4], lean: -6, head: -16, hN: [0, 0], hF: [0, 0], fN: [22, 0], fF: [-20, 0], elbow: 1 };
const holdBase: Pose = { hip: [0, -H + 2], lean: 2, head: 14, hN: [0, 0], hF: [0, 0], fN: [18, 0], fF: [-18, 0], elbow: 1 };
const bendBase = (k: number): Pose => ({ hip: [-8 * k, -H + 34 * k], lean: 2 + 34 * k, head: 14 + 8 * k, hN: [0, 0], hF: [0, 0], fN: [26, 0], fF: [-22, 0], elbow: 1 });
const crouchB: Pose = { hip: [-10, -H + 70], lean: 30, head: 18, hN: [0, 0], hF: [0, 0], fN: [30, 0], fF: [-28, 0], elbow: 1 };
/** both hands on a face-on coin at c (one on each side) */
const twoHands = (base: Pose, root: V, c: V, flip: boolean, spread = 46, dy = 12) =>
  reach(base, root[0], root[1], [c[0] + (flip ? -spread : spread) * 0.55, c[1] + dy], [c[0] - (flip ? -spread : spread), c[1] + dy], flip, S);

/** COUNTING (faces left, to his rock): pose and the coin in his hands (if any) */
const counting = (t: number, d: number, rate: number): { pose: Pose; coin: V | null } => {
  const root: V = [CX, G], f = true;
  const countPose = (k: number) => { // pointing at the coin in the slot, tapping once per count
    const tap = Math.max(0, Math.sin(t * 0.55)) * 10;
    return reach({ ...bendBase(0.25 + 0.15 * k), head: 26 + 6 * k }, CX, G, [SLOT[0] + 66 + tap, SLOT[1] - 24 - tap * 0.4], [CX - 40, G - 236], f, S);
  };
  const sag: Pose = { hip: [0, -H + 16], lean: 22, head: 36, hN: [50, 110], hF: [34, 116], elbow: 1, fN: [14, 0], fF: [-24, 0] };
  if (t < 57) {
    if (t < 10) return { pose: twoHands(catchBase, root, [348, 1122], f), coin: null }; // hands up for the falling coin
    if (t < 15) { // catch: the hands give under the weight, then pull it to the chest
      const u = (t - 10) / 5, dip = Math.sin(clamp(u * 1.6) * Math.PI) * 22;
      const c = lerpV([348, 1122 + dip], [352, 1236], ease.inOut(clamp((u - 0.35) / 0.65)));
      return { pose: twoHands(mixPose(catchBase, holdBase, ease.inOut(u)), root, c, f), coin: c };
    }
    if (t < 25) { // bends and stands it in the slot of the rock
      const u = ease.inOut((t - 15) / 10), c = lerpV([352, 1236], SLOT, u);
      return { pose: twoHands(bendBase(u), root, c, f, 40, -14 * u), coin: c };
    }
    const u = ease.inOut(clamp((t - 25) / 7)), rel = twoHands(bendBase(1), root, SLOT, f, 40, -14);
    return { pose: mixPose(rel, countPose(0), u), coin: null };
  }
  if (t < L0) { // midnight: the coin crumbles. Freeze, flinch back, then sag over the dust
    const shock: Pose = { hip: [8, -H + 6], lean: -12, head: -2, hN: [58, -36], hF: [44, -24], elbow: 1, fN: [10, 0], fF: [-34, 0] };
    const p0 = countPose(0);
    if (t < 63) return { pose: p0, coin: null };
    if (t < 72) return { pose: mixPose(p0, shock, ease.out((t - 63) / 9)), coin: null };
    return { pose: mixPose(shock, sag, ease.inOut((t - 72) / 11)), coin: null };
  }
  const sagK = clamp((d - 2) / 120);
  if (t >= L1 - 2) { // morning of day 365: picks today's coin up and holds it to his chest, still counting
    const u = ease.inOut(clamp((t - (L1 - 2)) / 12)), c = lerpV(SLOT, [346, 1246], u);
    const tap = Math.max(0, Math.sin((t - L1) * 0.5)) * 9 * clamp((t - L1 - 10) / 4);
    const pose = reach({ ...bendBase(lerp(1, 0.3, u)), head: 26 }, CX, G, [c[0] - 30, c[1] + 6], [c[0] + 34 - tap, c[1] - 26 + tap], f, S);
    return { pose, coin: c };
  }
  const slow = 1 - clamp((rate - 0.1) / 0.2), ph = d - Math.floor(d);
  const flinch = slow * (ph > 0.75 ? Math.sin(clamp((ph - 0.75) / 0.2) * Math.PI) : 0); // still flinches at each midnight while the days are slow
  const base = t < L0 + 8 ? mixPose(sag, countPose(sagK), ease.inOut((t - L0) / 8)) : countPose(sagK);
  return { pose: mixPose(base, { ...base, lean: base.lean - 14, head: 4 }, flinch), coin: null };
};

/** YOU (faces right, up the hill): root, pose, the coin he carries (face-on, squashed by sq as it is laid flat) */
const you = (t: number, q: number): { root: V; pose: Pose; coin: { c: V; sq: number } | null } => {
  const root0 = P(-1);
  if (t < 10) return { root: root0, pose: twoHands(catchBase, root0, [796, 1122], false), coin: null };
  if (t < 16) {
    const u = (t - 10) / 6, dip = Math.sin(clamp(u * 1.6) * Math.PI) * 22;
    const c = lerpV([796, 1122 + dip], [792, 1236], ease.inOut(clamp((u - 0.35) / 0.65)));
    return { root: root0, pose: twoHands(mixPose(catchBase, holdBase, ease.inOut(u)), root0, c, false), coin: { c, sq: 1 } };
  }
  if (t < 23) { // crouches and lays it flat into the slope
    const u = ease.inOut((t - 16) / 7), sc = stepC(0), c = lerpV([792, 1236], [sc[0], sc[1] - 4], u);
    return { root: root0, pose: twoHands(mixPose(holdBase, crouchB, u), root0, c, false, 50, 4), coin: { c, sq: lerp(1, 0.24, u) } };
  }
  if (t < 26) { // presses it in, lets go
    const sc = stepC(0), press = Math.sin(clamp((t - 23) / 3) * Math.PI) * 5;
    return { root: root0, pose: twoHands(crouchB, root0, [sc[0], sc[1] - 4 + press], false, 50, 4), coin: null };
  }
  if (t < 38) { const s = stepUp((t - 26) / 12, root0, P(0)); return { root: s.root, pose: s.pose, coin: null }; }
  const k = Math.floor(q), u = q - k;
  const idle: Pose = { ...POSES.idle(t), head: -12 };
  if (k >= N) { // the summit
    const r = P(N);
    if (u < 0.6) { const s = stepUp((u - 0.1) / 0.5, P(N - 1), r); return { root: s.root, pose: s.pose, coin: null }; }
    const up = ease.out(clamp((t - L1 - 2) / 9));
    return { root: r, pose: mixPose(idle, { ...POSES.armsUp(), head: -14 }, up), coin: null };
  }
  if (u < 0.1) { // has just laid step k: hands still on it
    const r = P(k - 1), sc = stepC(k);
    const lay: Pose = { hip: [-6, -H + 40], lean: 26, head: 14, hN: [0, 0], hF: [0, 0], fN: [24, 0], fF: [-22, 0], elbow: 1 };
    return { root: r, pose: twoHands(lay, r, [sc[0], sc[1] - 4], false, 50, 4), coin: null };
  }
  if (u < 0.6) { const s = stepUp((u - 0.1) / 0.5, P(k - 1), P(k)); return { root: s.root, pose: s.pose, coin: null }; }
  const r = P(k);
  if (t < L0 || k + 1 >= N) return { root: r, pose: idle, coin: null };
  // today's coin: out from the chest and down onto the slope ahead
  const e = ease.inOut((u - 0.6) / 0.4), sc = stepC(k + 1);
  const c = lerpV([r[0] + 60, r[1] - 236], [sc[0], sc[1] - 4], e);
  const lay: Pose = { hip: [-6, -H + 40 * e], lean: 6 + 20 * e, head: 10, hN: [0, 0], hF: [0, 0], fN: [24, 0], fF: [-22, 0], elbow: 1 };
  return { root: r, pose: twoHands(lay, r, c, false, lerp(42, 50, e), 6), coin: { c, sq: lerp(1, 0.24, e) } };
};

// ---------------------------------------------------------------- camera (world point f at screen point c, zoom z)
const camAt = (t: number) => {
  const z = track(t, [{ f: 0, v: 1 }, { f: 57, v: 1 }, { f: 80, v: 1.06, e: "out" }, { f: L0, v: 1.06 }, { f: 142, v: 0.53, e: "inOut" }, { f: 170, v: 0.515, e: "linear" }]);
  const fx = track(t, [{ f: 0, v: 560 }, { f: 57, v: 560 }, { f: 80, v: 500, e: "out" }, { f: L0, v: 500 }, { f: 142, v: 1046, e: "inOut" }, { f: 170, v: 1050, e: "linear" }]);
  const fy = track(t, [{ f: 0, v: 1200 }, { f: 57, v: 1200 }, { f: 80, v: 1220, e: "out" }, { f: L0, v: 1220 }, { f: 142, v: 552, e: "inOut" }, { f: 170, v: 546, e: "linear" }]);
  return { z, fx, fy, cx: 540, cy: 1300 };
};

// ---------------------------------------------------------------- scene
export const Scene2: React.FC<{ t: number }> = ({ t }) => {
  const d = dOf(t), rate = rateAt(t), n = Math.floor(d), ph = d - n;
  const q = t < L0 ? 0.6 : qOf(d);
  const cm = camAt(t);
  const toS = (w: V): V => [cm.cx + (w[0] - cm.fx) * cm.z, cm.cy + (w[1] - cm.fy) * cm.z];
  const horizon = toS([0, G])[1];
  // the sky: true colours while the days are slow; when they blur, an even dusk tone that flickers
  const blur = clamp((rate - 0.12) / 0.35) * (t < L1 ? 1 : 0);
  const [sTop0, sHor0] = skyAt(ph);
  const flick = 0.5 + 0.5 * Math.sin(t * 2.1);
  const sTop = mixC(sTop0, mixC("#141a2c", "#26304a", flick), blur), sHor = mixC(sHor0, mixC("#3e3846", "#7a6458", flick), blur);
  const light = clamp(0.5 + 0.5 * Math.cos(2 * Math.PI * (ph - 0.25)));
  const lightE = lerp(light, 0.45, blur);
  // sun and moon ride one arc (screen space, set behind the hill)
  const AR = horizon - 790;
  const arc = (a: number): V => [540 + 470 * Math.cos(a), horizon - AR * Math.sin(a)];
  const sunP = ph < 0.5 ? arc((ph / 0.5) * Math.PI) : null, moonP = ph >= 0.5 ? arc(((ph - 0.5) / 0.5) * Math.PI) : null;
  const end = clamp((t - L1) / 14);
  const night = clamp(1 - lightE * 2.2);
  // ---- COUNTING's coin of the day
  const cnt = counting(t, d, rate);
  let slotCoin: { grey: number; clip?: number } | null = null, crumbleU = 0, crumbleSeed = 1, crack = 0, heapK = 0;
  let saved: number | null = null;
  if (t < L0) {
    if (t >= 25) slotCoin = { grey: 0 };
    if (t >= 57) {
      crack = clamp((t - 57) / 6);
      crumbleU = clamp((t - 64) / 18);
      slotCoin = crumbleU < 1 ? { grey: ease.out(clamp((t - 56) / 4)), clip: ease.in(crumbleU) } : null;
    }
    saved = t < 24 ? null : t < 61 ? 1 : 0;
    heapK = clamp((t - 72) / 12) * 0.05;
  } else {
    heapK = Math.max(0.05, Math.sqrt(Math.max(1, Math.floor(d - 0.75)) / 365));
    if (t >= L1 - 2) { slotCoin = null; saved = 1; }
    else if (rate > 0.3) { // a blur: gold and dust alternate
      const on = Math.floor(t / 2) % 2 === 0;
      slotCoin = on ? { grey: 0 } : { grey: 0.8, clip: 0.5 };
      crumbleU = on ? 0 : 0.5; crumbleSeed = 100 + Math.floor(t / 4) * 13;
      saved = Math.floor(t / 3) % 2 === 0 ? 1 : 0;
    } else if (ph >= 0.06 && ph < 0.75) { slotCoin = { grey: 0 }; saved = 1; }
    else {
      const m = ph >= 0.75 ? n : n - 1, tm = tOfD(m + 0.75), dur = Math.max(3, Math.min(12, tOfD(m + 1.06) - tm));
      const v = clamp((t - tm) / dur);
      crumbleU = v; crumbleSeed = 40 + m * 17; crack = clamp(v * 3);
      slotCoin = v < 1 ? { grey: clamp(v * 4), clip: ease.in(v) } : null; saved = 0;
    }
  }
  // ---- YOU
  const yu = you(t, q);
  const placed = t < 23 ? -1 : Math.min(N - 1, Math.floor(q));
  const stepGlow = (j: number) => (j === 0 ? Math.max(t >= 23 && t < 40 ? 1 - (t - 23) / 17 : 0, t >= 60 && t < 84 ? Math.sin(((t - 60) / 24) * Math.PI) : 0) : clamp(1 - (q - j) / 0.6));
  // ---- day one: the two coins falling (gravity) into the raised hands
  const fallC = (x: number): V | null => (t < 10 ? [x, 1122 - (10 - t) * 16 - 2 * (10 - t) * (10 - t)] : null);
  const fallCnt = fallC(348), fallYou = fallC(796);
  // ---- labels follow the heads (screen space so they keep their size in the pull-back)
  const cj = J(CX, G, cnt.pose, true, S), yj = J(yu.root[0], yu.root[1], yu.pose, false, S);
  const overC = (hy: number, c: V | null) => Math.min(hy - 60, c && c[1] > hy - 160 ? c[1] - CR - 22 : 1e9);
  const cTag = toS([cj.head[0], overC(cj.head[1], fallCnt ?? cnt.coin)]), yTag = toS([yj.head[0], overC(yj.head[1], fallYou ?? yu.coin?.c ?? null)]);
  const savedAt = toS([RX, G + 30]);
  const dayShown = Math.min(365, n);
  const camT = `translate(${cm.cx} ${cm.cy}) scale(${cm.z}) translate(${-cm.fx} ${-cm.fy})`;
  const rim = mixC("#3a3a42", "#62626c", lightE);
  return (
    <g>
      <defs>
        <linearGradient id="d2c-sky" gradientUnits="userSpaceOnUse" x1={0} y1={560} x2={0} y2={horizon}><stop offset="0" stopColor={sTop} /><stop offset="1" stopColor={sHor} /></linearGradient>
        <linearGradient id="d2c-hill" gradientUnits="userSpaceOnUse" x1={0} y1={G - HTOP} x2={0} y2={G + 300}><stop offset="0" stopColor={mixC("#141418", "#2c2c33", lightE)} /><stop offset="1" stopColor={mixC("#09090b", "#16161a", lightE)} /></linearGradient>
        <clipPath id="d2c-backs">{Array.from({ length: N }, (_, j) => <rect key={j} x={XE[j] - 3} y={stepTop(j) - 40} width={90} height={100} />)}</clipPath>
      </defs>
      {/* sky (screen space) */}
      <rect x={0} y={0} width={1080} height={1920} fill="url(#d2c-sky)" />
      {night > 0 && Array.from({ length: 40 }, (_, i) => <circle key={i} cx={rnd(i + 300) * 1080} cy={680 + rnd(i + 400) * Math.max(0, horizon - 900)} r={1.2 + rnd(i + 500) * 1.8} fill="#e8eaf2" opacity={night * (0.3 + 0.5 * rnd(i + 600)) * (1 - blur)} />)}
      {blur > 0 && <g fill="none" strokeWidth={9} strokeLinecap="round" opacity={blur * 0.22}>
        <path d={`M${arc(0.04)[0]} ${arc(0.04)[1]} A470 ${AR} 0 0 0 ${arc(Math.PI - 0.04)[0]} ${arc(Math.PI - 0.04)[1]}`} stroke={GOLD} />
        <path d={`M${arc(0.04)[0] - 40} ${arc(0.04)[1] + 50} A430 ${AR - 50} 0 0 0 ${arc(Math.PI - 0.04)[0] + 40} ${arc(Math.PI - 0.04)[1] + 50}`} stroke="#d8dbe6" opacity={0.6} />
      </g>}
      {sunP && <g opacity={1 - blur}>
        <Glow at={sunP} r={420 + 200 * end} color={GOLD} a={0.32 + 0.2 * end} />
        <circle cx={sunP[0]} cy={sunP[1]} r={44} fill="#ffdc8e" />
      </g>}
      {moonP && <g opacity={1 - blur}>
        <Glow at={moonP} r={220} color="#cfd6ff" a={0.16} />
        <circle cx={moonP[0]} cy={moonP[1]} r={34} fill="#e6e8f0" />
        <circle cx={moonP[0] - 10} cy={moonP[1] + 6} r={6} fill="#c4c6d0" /><circle cx={moonP[0] + 9} cy={moonP[1] - 10} r={4} fill="#c4c6d0" />
      </g>}
      {/* the world */}
      <g transform={camT}>
        {end > 0 && <Glow at={[XS, G - HTOP - 150]} r={620} color={GOLD} a={0.42 * end} />}
        {end > 0 && <Rays f={t} at={[XS, G - HTOP - 160]} n={14} len={900} a={0.35 * end} color="#ffe2a0" speed={0.25} width={6} />}
        <path d={HILL_D} fill="url(#d2c-hill)" stroke={rim} strokeWidth={4} strokeLinejoin="round" />
        {TUFTS.map((u, i) => <path key={i} d={`M${u.x} ${u.y} l-6 ${-10 - u.k * 10} M${u.x} ${u.y} l3 ${-14 - u.k * 8} M${u.x} ${u.y} l9 ${-8 - u.k * 6}`} stroke={mixC("#2e2e34", "#55555c", lightE)} strokeWidth={3} strokeLinecap="round" />)}
        {/* YOU's steps: a soft shadow under each, the coin, then the slope redrawn over the third set into the hill */}
        {Array.from({ length: N }, (_, j) => j <= placed && <path key={`s${j}`} d={`M${XE[j] - 78} ${stepTop(j) + 18} Q${XE[j] - 40} ${stepTop(j) + 30} ${XE[j]} ${stepTop(j) + 40}`} fill="none" stroke="#000" strokeWidth={8} strokeLinecap="round" opacity={0.45} />)}
        {Array.from({ length: N }, (_, j) => j <= placed && <StepCoin key={`f${j}`} x={stepC(j)[0]} y={stepC(j)[1]} />)}
        <g clipPath="url(#d2c-backs)"><path d={HILL_D} fill="url(#d2c-hill)" stroke={rim} strokeWidth={4} strokeLinejoin="round" /></g>
        {Array.from({ length: N }, (_, j) => j <= placed && stepGlow(j) > 0 && <Glow key={`g${j}`} at={stepC(j)} r={160} color={GOLD} a={0.55 * stepGlow(j)} />)}
        <Rock />
        {slotCoin && <Coin c={SLOT} grey={slotCoin.grey} clipTop={slotCoin.clip} />}
        {slotCoin && <CoinCrack c={SLOT} p={crack * (1 - (slotCoin.clip ?? 0) * 3)} />}
        <Crumble c={SLOT} u={crumbleU} seed={crumbleSeed} />
        {t >= 25 && t < 57 && <Sparkle f={t * 1.4} at={[SLOT[0] + 30, SLOT[1] - 30]} s={1.1} color="#fff6d8" />}
        <Hero x={CX} y={G} s={S} look={CNT_LOOK} flip pose={cnt.pose} shadow={0.4} />
        {cnt.coin && <Coin c={cnt.coin} />}
        {fallCnt && <Coin c={fallCnt} rot={Math.sin(t * 0.6) * 10} />}
        <Heap k={heapK} />
        {end > 0 && <Glow at={[yj.head[0], yj.head[1] + 120]} r={320} color={GOLD} a={0.3 * end} />}
        <Hero x={yu.root[0]} y={yu.root[1]} s={S} look={YOU_LOOK} pose={yu.pose} shadow={0.4} />
        {yu.coin && <Coin c={yu.coin.c} sq={yu.coin.sq} />}
        {fallYou && <Coin c={fallYou} rot={-Math.sin(t * 0.6) * 10} />}
        {t >= 10 && t < 18 && <Glow at={[796, 1150]} r={160} color={GOLD} a={0.5 * (1 - (t - 10) / 8)} />}
        {t >= 10 && t < 18 && <Glow at={[350, 1150]} r={160} color={GOLD} a={0.5 * (1 - (t - 10) / 8)} />}
        {t >= 23 && t < 32 && Array.from({ length: 8 }, (_, i) => { const a = clamp((t - 23) / 9), x = stepC(0)[0] + (i - 3.5) * 14; return <circle key={i} cx={x + (i - 3.5) * 6 * a} cy={stepC(0)[1] + 14 - 18 * a - rnd(i) * 10 * a} r={5 + 6 * a} fill="#8c8c92" opacity={0.45 * (1 - a)} />; })}
        {t >= 60 && t < 84 && <Sparkle f={(t - 60) * 2.2} at={[stepC(0)[0] + 30, stepC(0)[1] - 6]} s={1.4} color="#fff6d8" />}
      </g>
      {/* words and dials (screen space) */}
      <LabelTag x={clamp(cTag[0], 130, 950)} y={cTag[1]} who="counting" />
      <LabelTag x={clamp(yTag[0], 90, 990)} y={yTag[1]} who="you" gold={end > 0.3} />
      {saved !== null && <Counter x={clamp(savedAt[0], 130, 900)} y={savedAt[1] + 56} label="SAVED" value={`${saved}`} c={saved ? GOLD : RED} size={56} k={bump(t, SAVE_CUES)} />}
      <Counter x={64} y={790} anchor="start" label="DAY" value={`${dayShown}`} size={62} c={dayShown >= 365 ? GOLD : "#f2f2f2"} lc="#a9a9b2" k={bump(t, DAY_CUES)} />
      <Clock x={968} y={776} hours={6 + (d - 1) * 24} hot={t >= 55 && t < 70 ? Math.sin(((t - 55) / 15) * Math.PI) : 0} />
    </g>
  );
};
