// SKIP. GHOSTS agent. Grandma + the little boy (solid grey people) and the PALE-BLUE GHOSTS of him living what he skipped.
// Pure function of t. No faces: every feeling is in the body.
//  Others: GRANDMA walks in from the left (212-230) to x 250, slightly bent; opens her arms as the boy comes; bends to catch
//          him; then stands with a hand back on him. The BOY (about 4) runs in from the right (232-253) PAST the hero into
//          her arms, slips behind her (257-264), turns, presses against her, peeks out at the stranger (270-276), ducks back.
//          Both fade out 276-286.
//  Ghosts: the same body as the hero (id 'man', FIG_S) drawn through a pale-blue tint filter + glow, ~0.75 opacity, a quick
//          bloom flash at the window edges. STUDY head down on the desk, sobbing · GYM sitting on the floor after the barbell,
//          chest heaving, sweat · STEPS kneeling with open arms, a blue toddler takes 3 wobbly steps into them · BDAY seated
//          at the bedside holding mom's hand (tl.MOM_HAND), a small cake with one lit candle on the bed edge · GRAD clapping as
//          his grown son in cap + gown walks past · WED hands clasped, watching his son and the bride arm in arm · GRAND
//          cradling a grandchild, rocking.
import React from "react";
import { V, clamp, ease, hash, lerp, noise1 } from "../../kit/core";
import { armAt } from "../../kit/hero";
import { Gait, H, PoseX, Ph, SCALE, St, breath, finalize, figJoints, fl, mover, play, shOf, sm } from "./rig";
import { BED, BOY, FIG_S, FLOOR_Y, G, GHOST, GRANDMA, MOM_HAND } from "./tl";
import { FigG, FigureSD, ShadowSD, headOf } from "./figs";

// ---------------------------------------------------------------- helpers
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
/** put the hands on ABSOLUTE local points (root-relative); optional elbow hints relative to the shoulder */
const hands = (p: PoseX, qN: V, qF: V, eN?: V, eF?: V): PoseX => {
  const sh = shOf(p), r: PoseX = { ...p, hN: sub(qN, sh), hF: sub(qF, sh) };
  if (eN) r.eN = add(sh, eN);
  if (eF) r.eF = add(sh, eF);
  return r;
};
const toLocal = (wx: number, wy: number, x: number, flip: boolean, s: number): V => [(wx - x) / ((flip ? -1 : 1) * s), (wy - FLOOR_Y) / s];
const mk = (id: "man" | "woman", st: St, s: number, extra: Partial<FigG> = {}): FigG => ({ ...finalize(id, st, 0, 0), s, ...extra });
const hold = (x: number, flip: boolean, pf: (t: number) => PoseX) => (t: number): St => ({ x, pose: pf(t), flip });
const inW = (t: number, w: readonly number[], pad = 0) => t >= w[0] - pad && t <= w[1] + pad;
/** body opacity envelope of a ghost window */
const envW = (t: number, w: readonly number[], fin: number, fout: number) => (t < w[0] || t > w[1] ? 0 : Math.min(clamp((t - w[0]) / fin), clamp((w[1] - t) / fout)));
/** the bloom flash at both edges of a window */
const flashW = (t: number, w: readonly number[]) => (t < w[0] - 0.5 || t > w[1] + 1 ? 0 : Math.max(Math.exp(-Math.max(0, t - w[0]) / 2.2), Math.exp(-Math.abs(w[1] - t) / 1.6)));

const SG = FIG_S;                    // the ghost = his scale
const S_TOD = FIG_S * 0.44, S_BOY = FIG_S * 0.62, S_GMA = SCALE.woman * 0.98;

// ---------------------------------------------------------------- defs
const hx = (c: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as [number, number, number];
/** luminance -> colour c (gain), plus an offset toward c (glow floor) */
const lumM = (c: [number, number, number], gain: number, off: number) =>
  [0, 1, 2].map((i) => `${(c[i] * 0.3 * gain).toFixed(3)} ${(c[i] * 0.59 * gain).toFixed(3)} ${(c[i] * 0.11 * gain).toFixed(3)} 0 ${(c[i] * off).toFixed(3)}`).join(" ") + " 0 0 0 1 0";
const GH = hx(GHOST);
export const GhostDefs: React.FC = () => (
  <defs>
    <filter id="sk-g-tint" x="-40%" y="-40%" width="180%" height="180%" colorInterpolationFilters="sRGB">
      <feColorMatrix type="matrix" values={lumM(GH, 1.0, 0.1)} result="c" />
      <feGaussianBlur in="c" stdDeviation={5} result="b" />
      <feComponentTransfer in="b" result="bb"><feFuncA type="linear" slope={0.7} /></feComponentTransfer>
      <feMerge><feMergeNode in="bb" /><feMergeNode in="c" /></feMerge>
    </filter>
    <filter id="sk-g-bloom" x="-80%" y="-80%" width="260%" height="260%" colorInterpolationFilters="sRGB">
      <feColorMatrix type="matrix" values={lumM([0.8, 0.93, 1], 1.1, 0.25)} result="c" />
      <feGaussianBlur in="c" stdDeviation={14} />
    </filter>
    <filter id="sk-g-grey" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
      <feColorMatrix type="matrix" values={lumM([0.66, 0.68, 0.72], 1.0, 0)} />
    </filter>
    <radialGradient id="sk-g-pool" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor={GHOST} stopOpacity={0.55} />
      <stop offset="1" stopColor={GHOST} stopOpacity={0} />
    </radialGradient>
    <radialGradient id="sk-g-flame" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#eaf7ff" stopOpacity={0.9} />
      <stop offset="1" stopColor={GHOST} stopOpacity={0} />
    </radialGradient>
  </defs>
);

// ---------------------------------------------------------------- small props (light greys: the tint filter turns them blue)
/** a simple side chair under a seated figure (world; facing +x unless flip) */
const Chair: React.FC<{ x: number; s: number; seat: number; flip?: boolean }> = ({ x, s, seat, flip }) => {
  const d = flip ? -1 : 1, y = -seat;
  return (
    <g transform={`translate(${x.toFixed(1)} ${FLOOR_Y}) scale(${(d * s).toFixed(3)} ${s.toFixed(3)})`}>
      <path d={`M-30 ${y + 6} L-34 0 M34 ${y + 6} L38 0`} stroke="#a9aeb6" strokeWidth={8} strokeLinecap="round" />
      <path d={`M-38 ${y - 120} L-28 ${y - 120} L-26 ${y} L-36 ${y} Z`} fill="#b9bec6" />
      <rect x={-40} y={y - 4} width={80} height={11} rx={3} fill="#cfd3d9" />
    </g>
  );
};
/** world-space teardrop */
const Drop: React.FC<{ x: number; y: number; r: number; ang: number; op: number }> = ({ x, y, r, ang, op }) => (
  <path d="M0 -1.5 C0.75 -0.6 1 0.1 1 0.5 A1 1 0 0 1 -1 0.5 C-1 0.1 -0.75 -0.6 0 -1.5 Z" fill="#ffffff" opacity={op}
    transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${r.toFixed(2)})`} />
);

// ---------------------------------------------------------------- the ghost layer: pool on the floor, bloom flash, tinted body
const GhostLayer: React.FC<{ t: number; w: readonly number[]; fin?: number; fout?: number; pool?: [number, number]; children: React.ReactNode }> = ({ t, w, fin = 3, fout = 3, pool, children }) => {
  const e = envW(t, w, fin, fout), f = flashW(t, w);
  if (e <= 0.001 && f <= 0.01) return null;
  const flick = 0.92 + 0.08 * noise1(t * 0.9, w[0]);
  return (
    <g>
      {pool && <ellipse cx={pool[0]} cy={FLOOR_Y + 2} rx={pool[1]} ry={16} fill="url(#sk-g-pool)" opacity={clamp(e * 0.9 + f * 0.5)} />}
      <g filter="url(#sk-g-bloom)" opacity={clamp(0.22 * e + 0.85 * f)}>{children}</g>
      {e > 0.001 && <g filter="url(#sk-g-tint)" opacity={0.75 * e * flick}>{children}</g>}
    </g>
  );
};

// ================================================================ the ghosts (figures)
// ---- STUDY: seated at the desk, both forearms on the desk top, head down on them, shoulders hitching (sobs)
const STUDY_X = 612, STUDY_SEAT = 106;
const ghostStudy = (t: number): FigG => {
  const sob = Math.pow(Math.abs(Math.sin(t * 0.95)), 3);
  const yDesk = (1100 - FLOOR_Y) / SG; // the desk top in local units
  let p: PoseX = { hip: [0, -112 - 3 * sob], lean: 34 + 3 * sob, head: 54 - 5 * sob, hN: [0, 0], hF: [0, 0], fN: [100, 0], fF: [86, 0], kN: [100, -112], kF: [88, -112], elbow: 1 };
  p = hands(p, [196, yDesk - 6 + sob * 1.5], [168, yDesk - 6 + sob * 1.5], [44, 36], [34, 42]);
  return mk("man", { x: STUDY_X, pose: p, flip: false }, SG);
};
// ---- GYM: on the floor beside the barbell, leaning back on straight arms, one knee up, head hanging, chest heaving
const GYM_X = 862;
const ghostGym = (t: number): FigG => {
  const heave = 0.5 + 0.5 * Math.sin(t * 0.85);
  let p: PoseX = { hip: [0, -16], lean: -30 + 4 * heave, head: 34 - 6 * heave, hN: [0, 0], hF: [0, 0], fN: [118, 0], fF: [176, 0], kN: [70, -70], kF: [90, -34], elbow: 1 };
  p = hands(p, [-92, -3], [-108, -3], [-30, 56], [-36, 54]);
  return mk("man", { x: GYM_X, pose: p, flip: true, strain: 1 }, SG);
};
const gymDrops = (t: number) => {
  const J = figJoints(ghostGym(t)), out: { x: number; y: number; r: number; ang: number; op: number }[] = [];
  for (let i = 0; i < 7; i++) {
    const b = G.GYM[0] - 2 + i * 2.1, a = t - b;
    if (a < 0 || a > 9) continue;
    const dir = (hash(i * 5.1) * 2 - 1) * 1.2 - 0.3, sp = 3 + hash(i * 2.7) * 2.5;
    const x = J.head[0] + Math.sin(dir) * (J.headR + sp * a), y = J.head[1] - Math.cos(dir) * (J.headR + sp * a) + 0.35 * a * a;
    out.push({ x, y, r: 5 + hash(i * 9.3) * 3, ang: (Math.atan2(0.7 * a - Math.cos(dir) * sp, Math.sin(dir) * sp) * 180) / Math.PI - 90, op: clamp(1 - a / 9) });
  }
  return out;
};

// ---- STEPS: kneeling upright, arms open, beckoning; the toddler toddles into them (hug from ~222)
const STEPS_X = 680;
/** toddler feet (world x), facing LEFT: 3 steps, each moves one foot past the other */
const TOD_STEPS: { t0: number; t1: number; from: number; to: number; foot: 0 | 1 }[] = [
  { t0: 201, t1: 207.5, from: 904, to: 862, foot: 0 },
  { t0: 209.5, t1: 215.5, from: 884, to: 840, foot: 1 },
  { t0: 217, t1: 222, from: 862, to: 818, foot: 0 },
];
const todFeet = (t: number): { a: number; b: number; lift: [number, number]; stepU: number } => {
  let a = 904, b = 884, stepU = 0;
  const lift: [number, number] = [0, 0];
  for (const s of TOD_STEPS) {
    if (t <= s.t0) break;
    const u = clamp((t - s.t0) / (s.t1 - s.t0)), x = lerp(s.from, s.to, ease.inOut(u));
    if (s.foot === 0) a = x; else b = x;
    if (u < 1) { lift[s.foot] = Math.sin(Math.PI * u) * 24; stepU = u; }
  }
  return { a, b, lift, stepU };
};
const HUG = 221.5;
const toddler = (t: number): FigG => {
  const { a, b, lift, stepU } = todFeet(t);
  const x = (a + b) / 2 - 3, hug = sm(HUG, HUG + 4, t), step = Math.sin(Math.PI * stepU);
  const wob = Math.sin(t * 0.9) * 2 + noise1(t * 0.6, 7) * 3;
  // bent knees, arms up for balance, a forward lurch on every step, a fall forward into the arms
  const p: PoseX = {
    hip: [3 + 6 * hug, -H + 36 + 4 * step + 6 * hug], lean: 8 + 6 * step + 22 * hug + wob * 0.5, head: -12 + 4 * step - 6 * hug,
    hN: armAt(lerp(72 + 10 * Math.sin(t * 0.8), 128, hug), lerp(52, 14, hug)), hF: armAt(lerp(56 + 8 * Math.sin(t * 0.8 + 1.3), 118, hug), lerp(62, 18, hug)),
    fN: [fl(a, x, true, S_TOD), -lift[0]], fF: [fl(b, x, true, S_TOD), -lift[1]], elbow: 1,
  };
  return { ...mk("man", { x, pose: p, flip: true, rot: 3 * step + 4 * hug + wob * 0.6 }, S_TOD), kid: 1 };
};
const ghostSteps = (t: number): FigG => {
  const hug = sm(HUG, HUG + 5, t), b = breath(t, 3, 0.2);
  const beck = Math.sin(t * 0.55) * (1 - hug); // small "come here" pulse of the hands
  let p: PoseX = { hip: [0, -102 + b], lean: 6 + 10 * hug + b * 0.5, head: 22 + 10 * hug, hN: [0, 0], hF: [0, 0], fN: [-80, -4], fF: [-92, -4], kN: [20, -4], kF: [8, -4], elbow: 1 };
  const sh = shOf(p);
  // open: nearly straight arms forward-down, palms toward the child; hug: hands close around the toddler's back
  const openN = add(sh, armAt(64 + 6 * beck, 12)), openF = add(sh, armAt(82 + 6 * beck, 8));
  const TJ = figJoints(toddler(Math.max(t, HUG + 3)));
  const back = toLocal(TJ.shoulder[0] + 6, TJ.shoulder[1] + 8, STEPS_X, false, SG), back2 = toLocal(TJ.hip[0] + 4, TJ.hip[1] - 10, STEPS_X, false, SG);
  const qN: V = [lerp(openN[0], back[0], hug), lerp(openN[1], back[1], hug)], qF: V = [lerp(openF[0], back2[0] - 6, hug), lerp(openF[1], back2[1] - 18, hug)];
  p = hands(p, qN, qF, [lerp(40, 54, hug), lerp(50, 34, hug)], [lerp(30, 46, hug), lerp(56, 40, hug)]);
  return mk("man", { x: STEPS_X, pose: p, flip: false }, SG);
};

// ---- BDAY: seated at the bedside, both hands around mom's hand (tl.MOM_HAND), head bowed toward her
const BDAY_X = 532, BDAY_SEAT = 98;
const ghostBday = (t: number): FigG => {
  const b = breath(t, 5, 0.12), stroke = Math.sin(t * 0.35) * 2;
  let p: PoseX = { hip: [0, -104 + b * 0.8], lean: 18 + b * 0.6, head: 42 + b, hN: [0, 0], hF: [0, 0], fN: [86, 0], fF: [70, 0], kN: [96, -104], kF: [84, -104], elbow: 1 };
  const m = toLocal(MOM_HAND.x, MOM_HAND.y, BDAY_X, false, SG);
  p = hands(p, [m[0] + 6, m[1] + 4], [m[0] + 2 + stroke, m[1] - 9], [-4, 64], [-10, 62]);
  return mk("man", { x: BDAY_X, pose: p, flip: false }, SG);
};
const CAKE = { x: 652, y: BED.top };
const Cake: React.FC<{ t: number }> = ({ t }) => {
  const { x, y } = CAKE, fk = noise1(t * 0.9, 11), fk2 = noise1(t * 1.7, 12);
  return (
    <g>
      <rect x={x - 22} y={y - 8} width={44} height={8} rx={2} fill="#d9dde3" />
      <rect x={x - 18} y={y - 24} width={36} height={17} rx={3} fill="#f2f4f7" />
      <path d={`M${x - 18} ${y - 20} q4 7 8 0 q4 6 8 0 q4 7 8 0 q4 6 8 0 q2 3 4 0`} fill="none" stroke="#c4c9d1" strokeWidth={2.4} strokeLinecap="round" />
      <rect x={x - 1.8} y={y - 38} width={3.6} height={14} rx={1.2} fill="#ffffff" />
      <path d={`M${x} ${y - 52 - 2 * fk} q${5 + fk2} 8 0 13 q${-5 + fk2} -5 0 -13 Z`} fill="#ffffff" />
    </g>
  );
};

// ---- GRAD: clapping (side view: the forearms open into a V and meet at the chest), son in cap + gown walks past
const GRAD_X = 680;
const ghostGrad = (t: number): FigG => {
  const c = 0.5 + 0.5 * Math.cos(((t - G.GRAD[0]) * 2 * Math.PI) / 3.4); // 1 = apart, 0 = together (fast claps)
  let p: PoseX = { hip: [0, -H + 1], lean: 2, head: -6, hN: [0, 0], hF: [0, 0], fN: [14, 0], fF: [-14, 0], elbow: 1 };
  const sh = shOf(p);
  p = hands(p, add(sh, [50 + 8 * c, 52 + 14 * c]), add(sh, [46 - 6 * c, 46 - 22 * c]), [34, 50], [26, 52]);
  return mk("man", { x: GRAD_X, pose: p, flip: false }, SG);
};
const G_SON: Gait = { L: 70, duty: 0.6, lift: 18, bob: 3.5, lean: 3, head: -8, arm: 16, bend: 18 };
const sonGrad = (t: number): FigG => mk("man", mover(G.GRAD[0] - 1, G.GRAD[1] + 1, 948, 878, G_SON, true, SG * 0.98, ease.linear, 0.2)(t), SG * 0.98);
const Gown: React.FC<{ f: FigG }> = ({ f }) => {
  const J = figJoints(f), s = f.s, hem = Math.max(J.kneeN[1], J.kneeF[1]) + 30 * s, hx0 = J.hip[0];
  const d = `M${J.shoulder[0] - 22 * s} ${J.shoulder[1] - 4 * s} L${J.shoulder[0] + 22 * s} ${J.shoulder[1] - 4 * s} L${hx0 + 38 * s} ${hem} L${hx0 - 38 * s} ${hem} Z`;
  return <path d={d} fill="#70757e" stroke="#70757e" strokeWidth={6} strokeLinejoin="round" />;
};
const Cap: React.FC<{ f: FigG }> = ({ f }) => {
  const h = headOf(f), r = h.r, top = h.y - r * 0.82, d = f.flip ? -1 : 1;
  return (
    <g>
      <path d={`M${h.x - r * 0.78} ${top + r * 0.32} L${h.x - r * 0.72} ${top - 4} L${h.x + r * 0.72} ${top - 4} L${h.x + r * 0.78} ${top + r * 0.32} Z`} fill="#5d626b" />
      <path d={`M${h.x - r * 1.3} ${top - 4} L${h.x + r * 1.3} ${top - 4} L${h.x + r * 1.05} ${top - 11} L${h.x - r * 1.05} ${top - 11} Z`} fill="#6a6f78" />
      <path d={`M${h.x} ${top - 8} L${h.x - d * r * 1.1} ${top - 2} L${h.x - d * r * 1.15} ${top + r * 0.75}`} fill="none" stroke="#f2f2f2" strokeWidth={2.4} strokeLinecap="round" />
    </g>
  );
};

// ---- WED: hands clasped at the chest, watching; son + bride (long gown, veil) walk arm in arm
const WED_X = 680;
const ghostWed = (t: number): FigG => {
  const b = breath(t, 9, 0.25);
  let p: PoseX = { hip: [0, -H + 2 + b], lean: 4, head: 6 + b, hN: [0, 0], hF: [0, 0], fN: [13, 0], fF: [-13, 0], elbow: 1 };
  const sh = shOf(p);
  p = hands(p, add(sh, [40, 54]), add(sh, [34, 50]), [26, 56], [20, 58]);
  return mk("man", { x: WED_X, pose: p, flip: false, rot: Math.sin(t * 0.3) * 1.5 }, SG);
};
const G_PAIR: Gait = { L: 56, duty: 0.62, lift: 14, bob: 2.5, lean: 2, head: -4, arm: 10, bend: 16 };
const wedPair = (t: number): { son: FigG; bride: FigG } => {
  const s1 = mover(G.WED[0] - 1, G.WED[1] + 1, 918, 880, G_PAIR, true, SG, ease.linear, 0.1)(t);
  const s2 = mover(G.WED[0] - 1, G.WED[1] + 1, 968, 930, G_PAIR, true, SG * 0.93, ease.linear, 0.6)(t);
  // linked arms: his far hand back to her, her near hand forward to his elbow
  const son = mk("man", { ...s1, pose: hands(s1.pose, toLocal(s2.x - 6, FLOOR_Y - 150, s1.x, true, SG), add(shOf(s1.pose), [-24, 110]), [-16, 64], [-8, 66]) }, SG);
  const bride = mk("man", { ...s2, pose: hands(s2.pose, toLocal(s1.x + 18, FLOOR_Y - 140, s2.x, true, SG * 0.93), add(shOf(s2.pose), [6, 120])) }, SG * 0.93);
  return { son, bride };
};
const BrideDress: React.FC<{ f: FigG }> = ({ f }) => {
  const J = figJoints(f), s = f.s, d = f.flip ? -1 : 1, h = headOf(f);
  const waistY = J.hip[1] - 26 * s, gy = FLOOR_Y;
  const gown = `M${J.shoulder[0] - 15 * s} ${J.shoulder[1] - 2} L${J.shoulder[0] + 15 * s} ${J.shoulder[1] - 2} L${J.hip[0] + 16 * s} ${waistY} Q${J.hip[0] + 40 * s} ${gy - 60 * s} ${J.hip[0] + 62 * s} ${gy} L${J.hip[0] - 70 * s} ${gy} Q${J.hip[0] - 40 * s} ${gy - 60 * s} ${J.hip[0] - 16 * s} ${waistY} Z`;
  const bx = h.x - d * h.r * 0.85, by = h.y - h.r * 0.1;
  const veil = `M${bx} ${by - h.r * 0.5} Q${bx - d * h.r * 1.4} ${by + h.r * 1.4} ${bx - d * h.r * 1.1} ${by + h.r * 3.4} L${bx - d * h.r * 0.1} ${by + h.r * 3.0} Q${bx - d * h.r * 0.2} ${by + h.r * 1.2} ${bx + d * h.r * 0.3} ${by + h.r * 0.2} Z`;
  return (
    <g>
      <path d={gown} fill="#ffffff" stroke="#e4e6ea" strokeWidth={3} strokeLinejoin="round" />
      <path d={veil} fill="#ffffff" opacity={0.55} />
      <circle cx={bx} cy={by} r={h.r * 0.36} fill="#ffffff" />
    </g>
  );
};

// ---- GRAND: cradling a grandchild at the chest, head bowed to it, rocking
const GRAND_X = 720;
const ghostGrand = (t: number): FigG => {
  const rk = Math.sin((t - G.GRAND[0]) * 0.55);
  let p: PoseX = { hip: [0, -H + 2], lean: 6 + 2 * rk, head: 34, hN: [0, 0], hF: [0, 0], fN: [14, 0], fF: [-14, 0], elbow: 1 };
  const sh = shOf(p);
  p = hands(p, add(sh, [74, 60]), add(sh, [24, 76]), [10, 66], [40, 52]);
  return mk("man", { x: GRAND_X, pose: p, flip: false, rot: 2 * rk }, SG);
};
const Baby: React.FC<{ f: FigG }> = ({ f }) => {
  const J = figJoints(f), cx = (J.handN[0] + J.handF[0]) / 2, cy = (J.handN[1] + J.handF[1]) / 2 - 18;
  const a = (Math.atan2(J.handN[1] - J.handF[1], J.handN[0] - J.handF[0]) * 180) / Math.PI;
  return (
    <g transform={`translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${a.toFixed(1)}) scale(1.25)`}>
      <ellipse cx={4} cy={0} rx={38} ry={17} fill="#e9ecf0" stroke="#9aa0a8" strokeWidth={3} />
      <circle cx={-32} cy={-6} r={15} fill="#ffffff" stroke="#9aa0a8" strokeWidth={3} />
      <path d="M-14 -8 Q4 -16 26 -6" fill="none" stroke="#c9ced6" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
};

// ---------------------------------------------------------------- the ghosts (draw)
const Fig: React.FC<{ f: FigG }> = ({ f }) => <FigureSD f={f} />;
export const Ghosts: React.FC<{ t: number }> = ({ t }) => {
  const out: React.ReactNode[] = [];
  if (inW(t, G.STUDY, 1)) {
    out.push(<GhostLayer key="study" t={t} w={G.STUDY} pool={[STUDY_X + 20, 70]}><Chair x={STUDY_X} s={SG} seat={STUDY_SEAT} /><Fig f={ghostStudy(t)} /></GhostLayer>);
  }
  if (inW(t, G.GYM, 1)) {
    out.push(<GhostLayer key="gym" t={t} w={G.GYM} pool={[GYM_X - 50, 120]}><Fig f={ghostGym(t)} />{gymDrops(t).map((q, i) => <Drop key={i} {...q} />)}</GhostLayer>);
  }
  if (inW(t, G.STEPS, 1)) {
    out.push(<GhostLayer key="steps" t={t} w={G.STEPS} fin={4} fout={4} pool={[STEPS_X + 50, 150]}><Fig f={toddler(t)} /><Fig f={ghostSteps(t)} /></GhostLayer>);
  }
  if (inW(t, G.BDAY, 1)) {
    out.push(<GhostLayer key="bday" t={t} w={G.BDAY} fin={4} fout={5} pool={[BDAY_X + 20, 90]}><Chair x={BDAY_X} s={SG} seat={BDAY_SEAT} /><Fig f={ghostBday(t)} /><Cake t={t} /></GhostLayer>);
    const e = envW(t, G.BDAY, 4, 5);
    if (e > 0) out.push(<circle key="flame" cx={CAKE.x} cy={CAKE.y - 46} r={26} fill="url(#sk-g-flame)" opacity={e * (0.75 + 0.25 * noise1(t * 1.3, 4))} />);
  }
  if (inW(t, G.GRAD, 1)) {
    const son = sonGrad(t);
    out.push(<GhostLayer key="grad" t={t} w={G.GRAD} fin={2} fout={2} pool={[800, 170]}><Fig f={ghostGrad(t)} /><Fig f={son} /><Gown f={son} /><Cap f={son} /></GhostLayer>);
  }
  if (inW(t, G.WED, 1)) {
    const { son, bride } = wedPair(t);
    out.push(<GhostLayer key="wed" t={t} w={G.WED} fin={2} fout={2} pool={[800, 180]}><Fig f={ghostWed(t)} /><Fig f={bride} /><BrideDress f={bride} /><Fig f={son} /></GhostLayer>);
  }
  if (inW(t, G.GRAND, 1)) {
    const f = ghostGrand(t);
    out.push(<GhostLayer key="grand" t={t} w={G.GRAND} fin={2} fout={2} pool={[GRAND_X + 10, 80]}><Fig f={f} /><Baby f={f} /></GhostLayer>);
  }
  return <g>{out}</g>;
};

/** head (world) of the ghost of a G window, for the HUD tag (null when not visible) */
export const ghostHead = (id: "STEPS" | "BDAY", t: number): { x: number; y: number; r: number } | null => {
  if (envW(t, G[id], 4, 4) < 0.05) return null;
  return headOf(id === "STEPS" ? ghostSteps(t) : ghostBday(t));
};

// ================================================================ OTHERS: grandma + the little boy (solid grey)
const G_OLD: Gait = { L: 62, duty: 0.62, lift: 13, bob: 2.5, lean: 13, head: 8, arm: 14, bend: 26 };
const G_BOYRUN: Gait = { L: 104, duty: 0.32, lift: 62, bob: 10, run: true, lean: 16, head: -8, arm: 64, bend: 100, drop: 18 };
const G_BOYWALK: Gait = { L: 52, duty: 0.56, lift: 24, bob: 4, lean: 10, head: 10, arm: 24, bend: 34 };
const GX = GRANDMA.X;
const P_OLD = (t: number, lean = 12, head = 8): PoseX => {
  const b = breath(t, 2, 0.12);
  return { hip: [-2, -H + 6 + b], lean: lean + b * 0.6, head: head + b, hN: armAt(8, 30), hF: armAt(-6, 26), fN: [14, 0], fF: [-14, 0], elbow: 1 };
};
/** where the boy stands behind her */
const BOY_HIDE_X = GX - 4;
const grandmaPhases: Ph[] = [
  [GRANDMA.IN[0] - 30, mover(GRANDMA.IN[0], GRANDMA.IN[1], 128, GX, G_OLD, false, S_GMA, (u) => 1 - Math.pow(1 - u, 1.8))],
  [GRANDMA.IN[1], hold(GX, false, (t) => P_OLD(t)), 6],
  // sees him coming: opens her arms, forward and a little down
  [238, hold(GX, false, (t) => { const p = P_OLD(t, 16, 4), sh = shOf(p); return hands(p, add(sh, armAt(70, 22)), add(sh, armAt(96, 14)), [30, 56], [44, 46]); }), 9],
  // bends to catch him (knees soften, arms low around his back)
  [249, hold(GX, false, (t) => {
    const p: PoseX = { ...P_OLD(t, 36, 22), hip: [-10, -H + 24], fN: [22, 0], fF: [-16, 0] };
    return hands(p, toLocal(BOY.X1 + 22, FLOOR_Y - 96, GX, false, S_GMA), toLocal(BOY.X1 + 30, FLOOR_Y - 116, GX, false, S_GMA), [24, 60], [34, 54]);
  }), 6],
  // he is behind her: she straightens, her far hand back on his shoulder, her near hand at her waist, head toward the hero
  [258, hold(GX, false, (t) => {
    const p = P_OLD(t, 10, -2);
    return hands(p, add(shOf(p), [20, 104]), toLocal(GX - 8, FLOOR_Y - 158, GX, false, S_GMA), [-4, 64], [-34, 40]);
  }), 9],
];
const grandma = (t: number): FigG => {
  const st = play(t, grandmaPhases, S_GMA), st0 = play(t - 1, grandmaPhases, S_GMA);
  return { ...mk("woman", st, S_GMA), vx: st.x - st0.x, ponytail: true };
};
const boyPhases: Ph[] = [
  [BOY.IN[0] - 30, mover(BOY.IN[0], BOY.IN[1] + 1, BOY.X0, BOY.X1, G_BOYRUN, true, S_BOY, (u) => 1 - Math.pow(1 - u, 1.5))],
  // into her: arms forward round her legs, head pressed in
  [BOY.IN[1] + 1, hold(BOY.X1, true, (t) => {
    const b = breath(t, 4, 0.3);
    return { hip: [6, -H + 12 + b], lean: 20, head: 18, hN: armAt(86, 14), hF: armAt(74, 20), fN: [18, 0], fF: [-24, 0], elbow: 1 };
  }), 3],
  // slips round behind her
  [BOY.HIDE[0] + 1, mover(BOY.HIDE[0] + 1, BOY.HIDE[0] + 8, BOY.X1, BOY_HIDE_X, G_BOYWALK, true, S_BOY, ease.inOut, 0.1), 3],
  // turns round behind her (faces the hero), presses against her, head down; peeks out 270-276, ducks back
  [BOY.HIDE[0] + 8, hold(BOY_HIDE_X, false, (t) => {
    const pk = sm(269, 272, t) * (1 - sm(275, 278, t)), b = breath(t, 6, 0.3);
    const p: PoseX = { hip: [-4 + 6 * pk, -H + 10 + b], lean: -4 + 24 * pk, head: 22 - 30 * pk, hN: [0, 0], hF: [0, 0], fN: [14, 0], fF: [-16, 0], elbow: 1 };
    // both hands hold her (her body is just in front of him)
    return hands(p, [30 + 14 * pk, -214 + 10 * pk], [24, -192], [30, 30], [26, 40]);
  }), 4],
];
const boy = (t: number): FigG => ({ ...mk("man", play(t, boyPhases, S_BOY), S_BOY), kid: 0.8 });
const GreyFig: React.FC<{ f: FigG; op: number }> = ({ f, op }) => (
  <g opacity={op}>
    <ShadowSD f={f} />
    <g filter="url(#sk-g-grey)"><FigureSD f={f} /></g>
  </g>
);
export const Others: React.FC<{ t: number }> = ({ t }) => {
  if (t < GRANDMA.IN[0] - 1 || t > GRANDMA.OUT[1] + 1) return null;
  const op = 1 - sm(GRANDMA.OUT[0], GRANDMA.OUT[1], t);
  if (op <= 0) return null;
  return (
    <g>
      {t >= BOY.IN[0] && <GreyFig f={boy(t)} op={op} />}
      <GreyFig f={grandma(t)} op={op} />
    </g>
  );
};
