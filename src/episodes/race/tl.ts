// Timeline + geometry for "WHO REACHES THE TOP?" (SCRIPT-weight-race.md): one long 200 M slope in three sections
// (gentle 18 deg -> medium 30 deg -> steep wet 48 deg), four depth lanes, every boulder's path, the push cycles on the 19.01-frame
// beat grid, the live ranking, the weather curves and the camera. Everything is a pure function of the frame t.
import { V, clamp, ease, lerp } from "../../kit/core";

export const B = 19.01; // one beat of FUNK UNIVERSO (super slowed) in frames
export const DROP = 601;
export const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
export const keyed = (t: number, keys: [number, number][]) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return lerp(va, vb, ease.inOut((t - a) / (b - a))); }
  return keys[keys.length - 1][1];
};
/** piecewise-linear keys (constant speed between keys: the push cycles add the rhythm on top) */
export const lin = (t: number, keys: [number, number][]) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return lerp(va, vb, (t - a) / (b - a)); }
  return keys[keys.length - 1][1];
};

// ---------------------------------------------------------------- the slope (world px; y grows down)
export const PXM = 28; // px per metre
export const SL = 200 * PXM; // the summit crest (arc length along the slope) = 200 M
export const M = (m: number) => m * PXM;
export const ANG = { g: 18, m: 30, s: 48 };
export const S_TOE = -1100; // the valley floor ends here, the slope begins
const D2R = Math.PI / 180;
/** slope angle (deg) at arc length s: valley -> gentle (start..90 M) -> medium (90..180 M) -> steep wet wall (180..200 M) -> summit plateau -> far side */
const thetaDeg = (s: number) =>
  ANG.g * sm(S_TOE - 160, S_TOE + 160, s) + (ANG.m - ANG.g) * sm(M(90) - 160, M(90) + 160, s) + (ANG.s - ANG.m) * sm(M(180) - 110, M(180) + 110, s)
  - ANG.s * sm(SL - 70, SL + 70, s) - 50 * sm(SL + 470, SL + 650, s);
const S_MIN = -7000, S_MAX = 9800, STEP = 2, NT = (S_MAX - S_MIN) / STEP;
const TX = new Float64Array(NT + 1), TY = new Float64Array(NT + 1), TT = new Float64Array(NT + 1);
(() => {
  let x = 0, y = 0;
  for (let i = 0; i <= NT; i++) {
    const s = S_MIN + i * STEP;
    TT[i] = thetaDeg(s) * D2R; TX[i] = x; TY[i] = y;
    const am = thetaDeg(s + STEP / 2) * D2R;
    x += Math.cos(am) * STEP; y -= Math.sin(am) * STEP;
  }
  const i0 = (0 - S_MIN) / STEP, x0 = TX[i0], y0 = TY[i0];
  for (let i = 0; i <= NT; i++) { TX[i] -= x0; TY[i] -= y0; }
})();
const tab = (a: Float64Array, s: number) => { const f = clamp((s - S_MIN) / STEP, 0, NT - 1e-6), i = Math.floor(f); return a[i] + (a[i + 1] - a[i]) * (f - i); };
export const theta = (s: number) => tab(TT, s);
/** front-lane ground point at arc length s */
export const gp0 = (s: number): V => {
  if (s < S_MIN) return [TX[0] + (s - S_MIN), TY[0]];
  if (s > S_MAX) { const a = TT[NT]; return [TX[NT] + Math.cos(a) * (s - S_MAX), TY[NT] - Math.sin(a) * (s - S_MAX)]; }
  return [tab(TX, s), tab(TY, s)];
};
/** outward normal of the slope surface */
export const nrm = (s: number): V => { const a = theta(s); return [-Math.sin(a), -Math.cos(a)]; };

// ---------------------------------------------------------------- depth lanes
/** a lane is the same hillside a step further back: drawn `lift` px higher, everything in it scaled by k.
 *  Near the summit the lanes close up a little (the hill narrows to its top). Boost (wide shots) scales both. */
export type Lane = { k: number; lift: number };
export const FRONT_D: Lane = { k: 1, lift: 0 };
export const TAL_D: Lane = { k: 0.88, lift: 300 };
export const MOT_D: Lane = { k: 0.8, lift: 580 };
export const DIS_D: Lane = { k: 0.74, lift: 860 };
export const conv = (s: number) => 1 - 0.6 * sm(SL - 1800, SL + 100, s);
export const gp = (s: number, L: Lane = FRONT_D): V => { const p = gp0(s); return [p[0], p[1] - L.lift * conv(s)]; };
export const ballC = (s: number, r: number, L: Lane = FRONT_D): V => { const p = gp(s, L), n = nrm(s); return [p[0] + n[0] * r, p[1] + n[1] * r]; };
export const mixLane = (a: Lane, b: Lane, k: number): Lane => ({ k: lerp(a.k, b.k, k), lift: lerp(a.lift, b.lift, k) });

// ---------------------------------------------------------------- push cycles
/** within one cycle: gather (a small slip back), drive (the gain), hold */
export const driveCurve = (u: number) => (u < 0.3 ? -0.12 * Math.sin((Math.PI * u) / 0.3) : u < 0.68 ? ease.inOut((u - 0.3) / 0.38) : 1);
/** cycle boundaries from segments [from, to, period] */
const makeCycles = (segs: [number, number, number][]) => {
  const c: number[] = [];
  for (const [a, b, p] of segs) for (let f = a; f < b - 0.01; f += p) c.push(f);
  c.push(segs[segs.length - 1][1]);
  return c;
};
export const cycleIn = (C: number[], t: number) => {
  let i = 0;
  while (i + 1 < C.length && C[i + 1] <= t) i++;
  const c0 = C[i], c1 = C[i + 1] ?? c0 + B / 2;
  return { i, c0, c1, u: clamp((t - c0) / (c1 - c0)) };
};
const cycS = (C: number[], macro: (t: number) => number, t: number) => {
  const { c0, c1, u } = cycleIn(C, t);
  const a = macro(c0), b = macro(c1);
  return a + (b - a) * driveCurve(u);
};

// ---------------------------------------------------------------- YOU's boulder (contact arc length)
export const R_BALL = 185;
/** the macro plan. 0-12: the ball rolls back onto his raised hands (he is down flat, below the start line); 88-133 he gets up;
 *  199.6-228 the dodge; 551-598 crushed to one knee, the ball slips back; 598-606 the last drive over the summit */
export const YOU_KEYS: [number, number][] = [
  [24, -420], [88, -420], [133.1, -404], [150, -170], [199.6, M(15.6)], [228.1, M(16.1)], [240, M(20)], [332.7, M(60.5)], [400, M(100)],
  [450, M(131)], [490, M(165)], [522.8, M(184)], [551.3, M(186.6)], [566, M(185.3)], [598, M(185.1)], [601, M(186.9)], [606, SL + 210], [614, SL + 255], [626, SL + 268],
];
export const youMacro = (t: number) => (t < 24 ? -420 + 44 * (1 - t / 24) ** 2 : lin(t, YOU_KEYS));
export const CYCLES = makeCycles([[7 * B, 10.5 * B, B / 2], [10.5 * B, 12 * B, 12 * B - 10.5 * B], [12 * B, 17.5 * B, B / 2], [17.5 * B, 27.5 * B, B / 3], [27.5 * B, 29 * B, B / 2]]);
export const PUSHING = (t: number) => (t >= 7 * B && t < 10.5 * B) || (t >= 12 * B && t < 29 * B);
export const cycleAt = (t: number) => cycleIn(CYCLES, t);
export const youS = (t: number) => (PUSHING(t) ? cycS(CYCLES, youMacro, t) : youMacro(t));
/** rolling angle (radians, clockwise) — integrated distance / radius, so the ball never slips */
const integrate = (f: (t: number) => number, r: number) => {
  const a: number[] = [];
  let acc = 0;
  for (let q = 0; q <= 820; q++) {
    a[q] = acc;
    for (let k = 0; k < 4; k++) { const t0 = q + k / 4; acc += (f(t0 + 0.25) - f(t0)) / r; }
  }
  return (t: number) => { const tt = clamp(t, 0, 819), q = Math.floor(tt); return a[q] + (a[q + 1] - a[q]) * (tt - q); };
};
export const youRot = integrate(youS, R_BALL);

// ---------------------------------------------------------------- the other three (contact arc length of their boulders)
export const OR = 185; // their boulders' radius in lane units (scaled by the lane's k)
/** a let-go boulder: rolls back with the slope's pull (scaled from the 18 deg value `acc`), capped speed, stops on the valley floor */
const rollBack = (t0: number, s0: number, acc: number, vmax: number) => {
  const arr: number[] = [];
  let s = s0, v = 0;
  const g18 = Math.sin(18 * D2R);
  for (let f = 0; f <= 830 - t0 + 2; f++) {
    arr.push(s);
    for (let k = 0; k < 8; k++) {
      const a = (acc * Math.sin(theta(s))) / g18;
      v = Math.min(vmax, v + a / 8);
      if (s < S_TOE + 100) v = Math.max(0, v - 1.4 / 8);
      s -= v / 8;
    }
  }
  return (t: number) => { const u = clamp(t - t0, 0, arr.length - 2), q = Math.floor(u); return arr[q] + (arr[q + 1] - arr[q]) * (u - q); };
};

// DISCIPLINE: steady, never stops; stuck at 190 M on the wet wall (468), the ball slips back slowly
export const DIS_KEYS: [number, number][] = [
  [0, M(8)], [90, M(30)], [150, M(46)], [240, M(75)], [330, M(106)], [355, M(120.3)], [400, M(146)], [450, M(177)], [468, M(189.6)],
  [500, M(189)], [549, M(187)], [598, M(186.8)],
];
export const DIS_C = makeCycles([[-0.3 * B, 17.5 * B, B / 2], [17.5 * B, 24.5 * B, B / 3], [24.5 * B, 32 * B, B / 2]]);
export const disMacro = (t: number) => lin(t, DIS_KEYS);
export const disS = (t: number) => (t < 32 * B ? cycS(DIS_C, disMacro, t) : disMacro(t));
export const disCycle = (t: number) => cycleIn(DIS_C, t);
export const disRot = integrate(disS, OR);

// MOTIVATION: sprints off (third-beat cycles), dies at 60 M, lets go at 174: the ball bounces down at YOU
export const MOT_LET = 174;
export const MOT_KEYS: [number, number][] = [[0, M(14)], [45, M(28)], [90, M(42)], [150, M(57.5)], [166, M(60)], [174, M(60)]];
export const MOT_C = makeCycles([[-0.6 * B, 8 * B, B / 3], [8 * B, 166, (166 - 8 * B) / 2]]);
export const motMacro = (t: number) => lin(t, MOT_KEYS);
const motRoll = rollBack(MOT_LET, M(60), 1.75, 64);
export const motS = (t: number) => (t < 166 ? cycS(MOT_C, motMacro, t) : t < MOT_LET ? motMacro(t) : motRoll(t));
export const motCycle = (t: number) => cycleIn(MOT_C, t);
/** the moment the loose ball flies over YOU's back (first frame its contact is below this arc length) */
export const PASS_S = M(15.6) - 230;
export const T_PASS = (() => { for (let f = MOT_LET; f < 400; f += 0.25) if (motS(f) <= PASS_S) return f; return 215; })();
/** where the loose ball lands on top of YOU's own ball, then skims his ducked back */
export const HIT_S = M(15.6) + 10;
/** bounces of the loose ball: [from, to, start height, end height, arc] in lane px (height of its bottom above the ground) */
const MOT_HOPS: [number, number, number, number, number][] = [
  [1520, 1300, 0, 0, 50], [1300, 1040, 0, 0, 90], [1040, 780, 0, 0, 140], [780, HIT_S, 0, 2 * R_BALL, 110], [HIT_S, -380, 2 * R_BALL, 0, 55],
  [-380, -800, 0, 0, 90], [-800, -1040, 0, 0, 40],
];
export const motHop = (s: number) => {
  for (const [a, b, h0, h1, h] of MOT_HOPS) if (s <= a && s > b) { const u = (a - s) / (a - b); return lerp(h0, h1, u) + 4 * h * u * (1 - u); }
  return 0;
};
export const T_HIT = (() => { for (let f = MOT_LET; f < 400; f += 0.25) if (motS(f) <= HIT_S) return f; return 210; })();
/** it leaves MOTIVATION's lane and comes forward toward YOU's lane as it falls (passes just behind him) */
export const motBallLane = (t: number, s: number): Lane => {
  if (t < MOT_LET) return MOT_D;
  const a = mixLane(MOT_D, { k: 0.97, lift: 22 }, sm(1500, 780, s));
  return mixLane(a, FRONT_D, sm(0, -500, s));
};
export const motRot = integrate(motS, OR * 0.85);

// TALENT: strolls with one hand, overtakes, chocks the ball at 120 M and sleeps on it; wakes (372), slips (397), the ball
// rolls back and sweeps him down the slope past YOU; it hops over him (TAL_HOP) and rolls on to the valley floor
export const TAL_SLIP = 397;
export const TAL_KEYS: [number, number][] = [
  [0, M(1)], [58, M(1)], [84, M(20)], [110, M(35.7)], [150, M(51.4)], [176, M(60.7)], [240, M(104)], [268, M(120)], [389, M(120)], [397, M(120.6)],
];
const talRoll = rollBack(TAL_SLIP, M(120.6), 1.25, 44);
export const talS = (t: number) => (t < TAL_SLIP ? lin(t, TAL_KEYS) : talRoll(t));
export const talRot = integrate(talS, OR * 0.88);
export const TAL_HOP = 428; // the ball hops over him here
export const TAL_OUT = 432;

// ---------------------------------------------------------------- ranking (what the live board shows)
export type Rid = "you" | "tal" | "mot" | "dis";
export const RIDS: Rid[] = ["you", "tal", "mot", "dis"];
export const OUT: Partial<Record<Rid, number>> = { mot: MOT_LET, tal: TAL_OUT };
export const racerS = (id: Rid, t: number) => (id === "you" ? youS(t) : id === "tal" ? talS(t) : id === "mot" ? motS(t) : disS(t));
export const isOut = (id: Rid, t: number) => OUT[id] !== undefined && t >= (OUT[id] as number);
export const metres = (id: Rid, t: number) => Math.min(200, Math.max(0, Math.floor(racerS(id, t) / PXM)));
export const finished = (t: number) => youS(t) >= SL;
/** ids in board order: racers still going by distance, then the ones who are out (latest quitter first) */
export const ranking = (t: number): Rid[] => {
  const key = (id: Rid) => (isOut(id, t) ? -1e6 + (OUT[id] as number) : Math.min(racerS(id, t), SL + 1));
  return [...RIDS].sort((a, b) => key(b) - key(a));
};

// ---------------------------------------------------------------- weather (0..1 curves)
export const W = (t: number) => {
  const sun = 1 - sm(240, 330, t);
  const cloud = sm(236, 330, t) * (1 - sm(606, 700, t));
  const wind = sm(240, 300, t) * (1 - sm(606, 680, t)) * (0.55 + 0.45 * sm(420, 560, t));
  const rain = sm(330, 362, t) * (1 - sm(612, 668, t));
  const storm = sm(440, 540, t) * (1 - sm(601, 640, t));
  const clear = sm(604, 700, t);
  const dawn = sm(640, 790, t);
  const wet = sm(336, 420, t) * (1 - 0.35 * sm(700, 810, t));
  return { sun, cloud, wind, rain, storm, clear, dawn, wet };
};
/** lightning: distant flickers + bolts in the storm (352-530), silent flashes in the breath-hold (556/575/591), THE strike at 601 */
export const FLASHES: { f: number; a: number; x: number; bolt: boolean }[] = [
  { f: 352, a: 0.35, x: 820, bolt: false }, { f: 394, a: 0.45, x: 260, bolt: false }, { f: 437, a: 0.5, x: 900, bolt: true }, { f: 471, a: 0.55, x: 200, bolt: true },
  { f: 530, a: 0.5, x: 880, bolt: false }, { f: 556, a: 0.75, x: 240, bolt: true }, { f: 575, a: 0.6, x: 880, bolt: true }, { f: 591, a: 0.85, x: 420, bolt: true },
];
/** the bolt that hits the wet wall right beside YOU and DISCIPLINE */
export const NEAR_STRIKE = 500;
export const NEAR_S = M(179);
const env = (dt: number) => (dt < 0 ? 0 : dt < 1 ? 1 : dt < 2 ? 0.35 : dt < 3 ? 0.8 : dt < 12 ? 0.55 * (1 - (dt - 3) / 9) ** 2 : 0);
export const flashAt = (t: number) => {
  let best = { a: 0, x: 540 };
  for (const f of FLASHES) { const a = env(t - f.f) * f.a; if (a > best.a) best = { a, x: f.x }; }
  const n = env(t - NEAR_STRIKE) * 0.95;
  if (n > best.a) best = { a: n, x: 600 };
  const d = env(t - DROP) * 1.0 + (t >= DROP ? 0.5 * Math.exp(-(t - DROP) / 10) : 0);
  if (d > best.a) best = { a: Math.min(1, d), x: 700 };
  return best;
};

// ---------------------------------------------------------------- camera
export const ANCHOR: V = [540, 1130];
/** the whole-slope framing (valley edge .. summit + flag) */
const WIDE = (() => {
  // YOU's start at screen x ~60, the flag pole at ~850 (its cloth flies right), the summit at screen y ~950 (clear of the board)
  const x0 = gp0(-1150)[0], x1 = gp0(SL + 455)[0], z = 790 / (x1 - x0), ys = gp0(SL)[1];
  return { c: [x0 + (540 - 60) / z, ys - (950 - 1130) / z] as V, z };
})();
export const Z_WIDE = WIDE.z;
export const WIDE_C = WIDE.c;
const P = (s: number, L: Lane = FRONT_D, up = 0): V => { const p = gp(s, L); return [p[0], p[1] - up]; };
type Shot = { f: number; c: (t: number) => V; z: number };
const hook = (): V => [-560, -250];
const craneTop = (): V => { const p = gp0(SL); return [p[0] - 320, p[1] - 420]; };
const wide = (): V => WIDE.c;
const group = (t: number): V => { const a = P(youS(t) - 560, FRONT_D, 60), b = P(motS(Math.min(t, 166)) + 150, MOT_D, 160); return [a[0] + 500 / 0.38, (a[1] + b[1]) / 2]; };
const motCam = (t: number): V => { const p = P(motS(Math.min(t, MOT_LET)), MOT_D, 260); return [p[0] - 120, p[1]]; };
const youCam = (t: number): V => { const p = P(youS(t), FRONT_D, 120); return [p[0] - 60, p[1]]; };
const mid = (t: number): V => {
  const y = P(youS(t), FRONT_D, 150), d = P(disS(t), DIS_D, 150), ta = P(talS(Math.min(t, 430)), TAL_D, 150);
  const xs = [y[0], d[0], ta[0]], ys = [y[1], d[1], ta[1]];
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
};
const fin = (t: number): V => { const y = P(youS(t), FRONT_D, 180), tp = gp0(SL); return [lerp(y[0], tp[0], 0.42), lerp(y[1], tp[1] - 140, 0.42)]; };
const merge = (t: number): V => { const p = P(youS(Math.min(t, 598)), FRONT_D, 150); return [p[0] + 40, p[1] - 30]; };
const top = (): V => { const p = gp0(SL + 130); return [p[0] - 20, p[1] - 330]; };
const SHOTS: Shot[] = [
  { f: 0, c: hook, z: 1.08 }, { f: 44, c: hook, z: 1.08 },
  { f: 62, c: craneTop, z: 0.36 }, { f: 73, c: wide, z: WIDE.z }, { f: 84, c: wide, z: WIDE.z },
  { f: 102, c: group, z: 0.38 }, { f: 148, c: group, z: 0.38 },
  { f: 160, c: motCam, z: 0.86 }, { f: 176, c: motCam, z: 0.86 },
  { f: 197, c: youCam, z: 0.9 }, { f: 236, c: youCam, z: 0.9 },
  { f: 266, c: wide, z: WIDE.z }, { f: 298, c: wide, z: WIDE.z },
  { f: 334, c: mid, z: 0.5 }, { f: 446, c: mid, z: 0.5 },
  { f: 472, c: fin, z: 0.52 }, { f: 538, c: fin, z: 0.72 },
  { f: 554, c: merge, z: 0.95 }, { f: 600, c: merge, z: 1.1 },
  { f: 604, c: merge, z: 1.1 }, { f: 634, c: top, z: 0.8 }, { f: 704, c: top, z: 0.8 },
  { f: 772, c: wide, z: WIDE.z }, { f: 810, c: wide, z: WIDE.z * 0.97 },
];
/** a fixed camera for stills (the thumbnail); RaceFrame clears it */
let camOverride: { c: V; z: number } | null = null;
export const setCamOverride = (c: { c: V; z: number } | null) => { camOverride = c; };
export const camera = (t: number): { c: V; z: number } => {
  if (camOverride) return camOverride;
  let i = 0;
  while (i + 1 < SHOTS.length && SHOTS[i + 1].f <= t) i++;
  const a = SHOTS[i], b = SHOTS[i + 1];
  if (!b) return { c: a.c(t), z: a.z };
  const u = ease.inOut((t - a.f) / (b.f - a.f));
  const ca = a.c(t), cb = b.c(t);
  return { c: [lerp(ca[0], cb[0], u), lerp(ca[1], cb[1], u)], z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), u)) };
};
/** wide shots draw racers bigger than world scale (never tiny figures): 1 at z >= 0.62, up to 2.7 in the whole-slope view */
export const boost = (t: number) => clamp(Math.pow(0.62 / camera(t).z, 0.8), 1, 2.7);
export const laneAt = (d: Lane, t: number): Lane => { const b = boost(t); return { k: d.k * b, lift: d.lift * b }; };
/** the ONLY camera shake: one mild hit on the drop */
export const shake = (t: number): V => {
  const u = (t - DROP) / 16;
  if (u < 0 || u > 1) return [0, 0];
  const a = 11 * (1 - u) * (1 - u);
  return [Math.sin(t * 2.9) * a, Math.cos(t * 3.7) * a * 0.7];
};
export const toScreen = (t: number, p: V): V => { const { c, z } = camera(t), s = shake(t); return [(p[0] - c[0]) * z + ANCHOR[0] + s[0], (p[1] - c[1]) * z + ANCHOR[1] + s[1]]; };

// ---------------------------------------------------------------- YOU's ball in the world (boost applied)
export const youLane = (t: number) => laneAt(FRONT_D, t);
export const youR = (t: number) => R_BALL * boost(t);
export const youC = (t: number): V => ballC(youS(t), youR(t), youLane(t));
