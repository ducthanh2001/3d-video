// Timeline + geometry for "WEIGHT + WILL = STRENGTH": the slope, the depth lanes, every boulder's path (rolling without slipping),
// the push cycles on the 19.01-frame beat grid, the weather curves and the camera. Everything is a pure function of the frame t.
import { V, clamp, ease, hash, lerp } from "../../kit/core";

export const B = 19.01; // one beat of FUNK UNIVERSO (super slowed) in frames
export const DROP = 601;
export const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
export const keyed = (t: number, keys: [number, number][]) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return lerp(va, vb, ease.inOut((t - a) / (b - a))); }
  return keys[keys.length - 1][1];
};

// ---------------------------------------------------------------- the slope (world px; y grows down)
export const TH = (27 * Math.PI) / 180, CO = Math.cos(TH), SI = Math.sin(TH), TA = Math.tan(TH);
export const SL = 2100; // front-lane slope length; the summit crest is at s = SL
export const U: V = [CO, -SI]; // uphill direction
export const N: V = [-SI, -CO]; // outward normal of the slope surface
export type Lane = { o: V; k: number; crest: number; ground: boolean };
/** a depth lane on the same hillside, `off` px above the front line, its foot at world x = ox; further back = smaller */
const lane = (k: number, off: number, ox: number, crest: number, ground = true): Lane => ({ o: [ox, -off - ox * TA], k, crest, ground });
export const FRONT: Lane = { o: [0, 0], k: 1, crest: SL, ground: true };
export const LA = lane(0.62, 330, 200, 1650);
export const LB = lane(0.58, 300, 120, 1500, false);
export const LC = lane(0.45, 540, 260, 1500);
export const LD = lane(0.4, 700, 300, 1700);
export const MID = LA, BACK = LC;
/** ground point at arc length s along a lane (s < 0: the flat valley floor; s > crest: the summit plateau / far side) */
export const gp = (s: number, L: Lane = FRONT): V => {
  let x: number, y: number;
  if (s < 0) { x = s; y = -s * 0.1; } else if (s <= L.crest) { x = s * CO; y = -s * SI; } else { x = L.crest * CO + (s - L.crest); y = -L.crest * SI; }
  return [L.o[0] + L.k * x, L.o[1] + L.k * y];
};
/** boulder centre for a ball of radius r (world px) whose contact is at arc length s (smooth over the bottom and the crest) */
export const ballC = (s: number, r: number, L: Lane = FRONT): V => {
  const rl = r / L.k;
  const onSlope = (q: number): V => [q * CO + N[0] * rl, -q * SI + N[1] * rl];
  const onFlat = (q: number): V => [q, -q * 0.1 - rl];
  const onTop = (q: number): V => [L.crest * CO + (q - L.crest), -L.crest * SI - rl];
  let p: V;
  const b0 = sm(-rl * 0.45, rl * 0.45, s), b1 = sm(L.crest - rl * 0.45, L.crest + rl * 0.45, s);
  if (s < rl) p = [lerp(onFlat(s)[0], onSlope(s)[0], b0), lerp(onFlat(s)[1], onSlope(s)[1], b0)];
  else p = [lerp(onSlope(s)[0], onTop(s)[0], b1), lerp(onSlope(s)[1], onTop(s)[1], b1)];
  return [L.o[0] + L.k * p[0], L.o[1] + L.k * p[1]];
};

// ---------------------------------------------------------------- YOU's boulder
export const R0 = 185, R1 = 262;
/** the macro plan (no effort cycles): the camera follows this */
export const YOU_KEYS: [number, number][] = [
  [0, 760], [182, 862], [188, 866], [228, 1150], [238, 1160], [268, 905], [318, 900], [334, 918],
  [400, 1180], [470, 1520], [549, SL - 250], [566, SL - 318], [598, SL - 322], [606, SL + 140], [700, SL + 150],
];
/** effort cycles: [start, end, gain-from-macro]. 0-180 one per beat; MOTIVATION's surge half beats; the grind half beats */
export const CYCLES: number[] = (() => {
  const c: number[] = [];
  for (let k = -1; k * B < 182; k++) c.push(k * B + 6);
  for (let f = 188; f < 228; f += B / 2) c.push(f);
  c.push(318);
  for (let f = 334; f < 549; f += B / 2) c.push(f);
  return c;
})();
/** periods where the boulder is driven by cycles (between those: slides, holds, the final push) */
const PUSHING = (t: number) => (t >= -20 && t < 182) || (t >= 188 && t < 228) || (t >= 318 && t < 549);
export const cycleAt = (t: number) => {
  let i = 0;
  while (i + 1 < CYCLES.length && CYCLES[i + 1] <= t) i++;
  const c0 = CYCLES[i], c1 = CYCLES[i + 1] ?? c0 + B;
  return { i, c0, c1, u: clamp((t - c0) / (c1 - c0)) };
};
/** within one cycle: gather (a small slip back), drive (the gain), hold */
export const driveCurve = (u: number) => (u < 0.3 ? -0.12 * Math.sin((Math.PI * u) / 0.3) : u < 0.68 ? ease.inOut((u - 0.3) / 0.38) : 1);
export const youMacro = (t: number) => keyed(t, YOU_KEYS);
export const youS = (t: number) => {
  if (!PUSHING(t)) return youMacro(t);
  const { c0, c1, u } = cycleAt(t);
  const a = youMacro(c0), b = youMacro(c1);
  return a + (b - a) * driveCurve(u);
};
/** rocks the quitters throw; each sticks and grows the boulder */
export type Throw = { by: number; at: number; hit: number; word: string; ang: number };
export const THROWS: Throw[] = [
  { by: 1, at: 352, hit: 368, word: "LOSER", ang: 0 },
  { by: 2, at: 381, hit: 396, word: "QUIT", ang: 0 },
  { by: 0, at: 409, hit: 424, word: "GIVE UP", ang: 0 },
  { by: 3, at: 438, hit: 452, word: "NEVER", ang: 0 },
  { by: 1, at: 466, hit: 480, word: "FAIL", ang: 0 },
  { by: 2, at: 490, hit: 503, word: "NOBODY", ang: 0 },
  { by: 0, at: 513, hit: 526, word: "WEAK", ang: 0 },
];
/** the boulder radius: grows as the day counter runs and with every rock that sticks */
export const youR = (t: number) => {
  const stuck = THROWS.reduce((a, th) => a + ease.out(clamp((t - th.hit) / 5)), 0);
  return R0 + (R1 - R0) * (0.35 * sm(334, 549, t) + 0.65 * (stuck / THROWS.length));
};
/** rolling angle (radians, clockwise) — integrated distance / radius, so the ball never slips */
const ROT: number[] = (() => {
  const a: number[] = [];
  let acc = 0;
  for (let f = 0; f <= 820; f++) {
    a[f] = acc;
    for (let k = 0; k < 4; k++) { const t0 = f + k / 4, t1 = t0 + 0.25; acc += (youS(t1) - youS(t0)) / youR(t0 + 0.125); }
  }
  return a;
})();
export const youRot = (t: number) => { const tt = clamp(t, 0, 819), f = Math.floor(tt); return ROT[f] + (ROT[f + 1] - ROT[f]) * (tt - f); };
export const youC = (t: number): V => ballC(youS(t), youR(t));

// ---------------------------------------------------------------- the other pushers
export type Other = { lane: Lane; label: string; color: string; s0: number; quit: number; phase: number; line: string; sitDs: number };
export const OTHERS: Other[] = [
  { lane: LD, label: "MY BODY", color: "#b98cff", s0: 1416, quit: -24, phase: 0.3, line: "TOO [HEAVY.]", sitDs: 0 },
  { lane: LA, label: "MY BUSINESS", color: "#5ee0ff", s0: 1324, quit: 38, phase: 0.55, line: "NO [RESULTS.]", sitDs: 0 },
  { lane: LB, label: "MY MUSIC", color: "#f2f4ff", s0: 305, quit: 76, phase: 0.15, line: "THEY [LAUGHED.]", sitDs: 0 },
  { lane: LC, label: "MY DEGREE", color: "#6cf09a", s0: 389, quit: 114, phase: 0.8, line: "[LATER.]", sitDs: 0 },
];
export const OR = 185; // their boulders' radius in lane units (scaled by lane.k)
const GA = 0.62; // rolling acceleration down the slope (lane px / frame^2): g sin(27) * 5/7
/** their boulder: pushed (slow gains on their own beat) until they let go, then it rolls back down with real rolling physics */
export const otherS = (o: Other, t: number): number => {
  if (t < o.quit) {
    const c = (t - o.phase * B) / B, k = Math.floor(c), c0 = -o.phase, k0 = Math.floor(c0);
    return o.s0 + 9 * (k + driveCurve(c - k) - (k0 + driveCurve(c0 - k0)));
  }
  const sq = otherS(o, o.quit - 0.001), dt = t - o.quit;
  const tBot = Math.sqrt((2 * sq) / GA), vBot = GA * tBot;
  if (dt < tBot) return sq - 0.5 * GA * dt * dt;
  const u = dt - tBot, dec = 2.5, tStop = vBot / dec, q = Math.min(u, tStop);
  return -(vBot * q - 0.5 * dec * q * q);
};
/** speed (lane px / frame) */
export const otherV = (o: Other, t: number) => otherS(o, t) - otherS(o, t - 1);
/** rolling angle: distance / radius in lane units, 0 at frame 0 so the painted label reads upright */
export const otherRot = (o: Other, t: number) => (otherS(o, t) - otherS(o, 0)) / OR;
/** bounce: a rolling boulder hops on bumps, harder the faster it goes */
export const otherHop = (o: Other, t: number) => {
  const v = Math.abs(otherV(o, t)), s = otherS(o, t);
  return Math.min(v, 22) * 1.3 * Math.abs(Math.sin(s / 110 + o.s0)) * (v > 3 ? 1 : v / 3);
};

// ---------------------------------------------------------------- counters
/** the counter ticks when each quitter's boulder has rolled past him (the first one at frame 6, so frame 0 still reads 5) */
export const tickAt = (o: Other) => Math.max(6, o.quit + 12);
export const pushers = (t: number) => 5 - OTHERS.filter((o) => t >= tickAt(o)).length;
export const dayCount = (t: number) => (t < 334 ? 1 : t >= 549 ? 365 : Math.max(1, Math.round(keyed(t, [[334, 1], [380, 40], [450, 160], [549, 365]]))));
export const kgShown = (t: number) => (t < 334 ? 100 : t >= 545 ? 1000 : Math.min(990, Math.round(lerp(100, 1000, (youR(t) - R0) / (R1 - R0)) / 10) * 10));
export const fmt = (n: number) => n.toLocaleString("en-US");

// ---------------------------------------------------------------- weather (0..1 curves)
export const W = (t: number) => {
  const sun = 1 - sm(240, 360, t);
  const cloud = sm(236, 420, t) * (1 - sm(606, 700, t)) + 0.0;
  const wind = sm(240, 300, t) * (1 - sm(606, 680, t)) * (0.55 + 0.45 * sm(420, 560, t));
  const rain = sm(414, 446, t) * (1 - sm(612, 668, t));
  const storm = sm(500, 556, t) * (1 - sm(601, 640, t));
  const clear = sm(604, 700, t);
  const dawn = sm(640, 790, t);
  const wet = sm(420, 520, t) * (1 - 0.35 * sm(700, 810, t));
  return { sun, cloud, wind, rain, storm, clear, dawn, wet };
};
/** lightning: distant sheet flickers (420-549), silent flashes in the storm peak (549-600), THE strike at 601 */
export const FLASHES: { f: number; a: number; x: number; bolt: boolean }[] = [
  { f: 452, a: 0.35, x: 820, bolt: false }, { f: 488, a: 0.45, x: 260, bolt: false }, { f: 521, a: 0.5, x: 900, bolt: true },
  { f: 556, a: 0.75, x: 240, bolt: true }, { f: 575, a: 0.6, x: 880, bolt: true }, { f: 591, a: 0.85, x: 420, bolt: true },
];
const env = (dt: number) => (dt < 0 ? 0 : dt < 1 ? 1 : dt < 2 ? 0.35 : dt < 3 ? 0.8 : dt < 12 ? 0.55 * (1 - (dt - 3) / 9) ** 2 : 0);
export const flashAt = (t: number) => {
  let best = { a: 0, x: 540 };
  for (const f of FLASHES) { const a = env(t - f.f) * f.a; if (a > best.a) best = { a, x: f.x }; }
  const d = env(t - DROP) * 1.0 + (t >= DROP ? 0.5 * Math.exp(-(t - DROP) / 10) : 0);
  if (d > best.a) best = { a: Math.min(1, d), x: 700 };
  return best;
};

// ---------------------------------------------------------------- camera
export const ANCHOR: V = [540, 1130];
const youTrack = (t: number): V => ballC(youMacro(t), youR(t));
export const camera = (t: number): { c: V; z: number } => {
  const bc = youTrack(Math.min(t, 640));
  const z = keyed(t, [[0, 1], [180, 1], [200, 1.02], [300, 1.04], [340, 0.98], [540, 0.9], [598, 1.0], [601, 1.0], [640, 0.84], [716, 0.84], [766, 0.48], [780, 0.48], [806, 0.64]]);
  const close: V = [bc[0] - 120, bc[1] - 100];
  const top: V = [gp(SL)[0] + 20, gp(SL)[1] - 300];
  const wide: V = [1040, -470];
  const bottom: V = [380, -360];
  let c: V = close;
  const a = sm(612, 650, t), b = sm(716, 766, t), d = sm(780, 806, t);
  c = [lerp(c[0], top[0], a), lerp(c[1], top[1], a)];
  c = [lerp(c[0], wide[0], b), lerp(c[1], wide[1], b)];
  c = [lerp(c[0], bottom[0], d), lerp(c[1], bottom[1], d)];
  return { c, z };
};
export const shake = (t: number): V => {
  const u = (t - DROP) / 22;
  if (u < 0 || u > 1) return [0, 0];
  const a = 20 * (1 - u) * (1 - u);
  return [Math.sin(t * 2.9) * a, Math.cos(t * 3.7) * a * 0.7];
};
export const toScreen = (t: number, p: V): V => { const { c, z } = camera(t); return [(p[0] - c[0]) * z + ANCHOR[0], (p[1] - c[1]) * z + ANCHOR[1]]; };
export const h01 = hash;
