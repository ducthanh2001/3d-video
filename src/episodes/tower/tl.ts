// Timeline + world layout for "WHOSE TOWER SURVIVES?" (SCRIPT-tower-quake.md): ONE continuous scene, 900 frames = 30 s.
// FUNK UNIVERSO from song 0:00: intro 0-240, bass build 240-525 (the tremors grow with it), near-silence 549-600,
// DROP = frame 600 = THE EARTHQUAKE. Beat grid 19.01 f anchored on 600. Everything is a pure function of the frame t.
//
// World units: px at camera zoom 1. x = 0 is the middle of the four lots, the ground line is y = 0, y grows DOWN (soil is +y).
import { V, clamp, ease, lerp } from "../../kit/core";
export { mix, capsW } from "../youcan/tl";

export const FRAMES = 900;
export const DROP = 600; // the earthquake
export const SIL = [549, 600] as const; // music near-silence: everything holds
export const B = 19.01; // one beat (frames)
export const beatPulse = (t: number, k = 3.5) => { const u = (((t - DROP) % B) + B) % B; return Math.exp(-u / k); };

export const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
export const keyed = (t: number, keys: [number, number][], e: (u: number) => number = ease.inOut) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return lerp(va, vb, e((t - a) / (b - a))); }
  return keys[keys.length - 1][1];
};
export const lin = (t: number, keys: [number, number][]) => keyed(t, keys, (u) => clamp(u));
export const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)));

// ---------------------------------------------------------------- colour = meaning only
export const RED = "#ff3b30"; // the countdown, negative words
export const GOLD = "#ffcf5a"; // the foundation, success, positive words
export const WHITE = "#f4f1ec";
export const INK = "#0b0b0d";
export const HERO = "#f4f3ee"; // DISCIPLINE: white neon figure
export const GREYF = "#9a9aa1"; // the other three
export const SANS = '"Segoe UI", Arial, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';

// ---------------------------------------------------------------- the four lots (left -> right)
// EXCUSES | TALENT | DISCIPLINE | MOTIVATION: TALENT's tower falls left (buries EXCUSES' pile), MOTIVATION's sections fall right
export const LOT = { exc: -390, tal: -130, dis: 130, mot: 390 } as const;
export const LOT_W = 260;
export const FS = 0.42; // figure scale (a standing figure ~160 px)

// ---------------------------------------------------------------- the days (the red countdown + every tower reads this)
/** continuous days elapsed (0 on frame 0, 364 at the silence) */
export const dayC = (t: number) => lin(t, [[0, 0], [92, 0], [300, 120], [450, 300], [500, 362], [549, 364]]);
/** "EARTHQUAKE IN N DAYS": 365 -> 3 / 2 / 1 (beeps at 500, 516, 532) -> 0 at 549 */
export const countdown = (t: number) => (t < 500 ? 365 - Math.floor(dayC(t)) : t < 516 ? 3 : t < 532 ? 2 : t < 549 ? 1 : 0);
export const BEEPS = [500, 516, 532, 549];
export const NEXT_AT = 860; // "NEXT EARTHQUAKE IN 365 DAYS"

// ---------------------------------------------------------------- construction progress
/** TALENT: storeys built (3 on frame 0, the 18th at 372), then the crown (dome, spire), the flag */
export const talFloors = (t: number) => lin(t, [[0, 3], [45, 3.45], [92, 4.2], [300, 10.6], [372, 18]]);
export const talCrown = (t: number) => sm(372, 398, t);
export const talFlag = (t: number) => sm(398, 410, t);
export const TAL_SH = 52, TAL_PLINTH = 14, TAL_N = 18;
/** MOTIVATION: three bursts of 5 storeys (each in a different brick), then he quits at 15 */
export const MOT_BURSTS: [number, number][] = [[106, 140], [248, 280], [304, 326]];
export const motFloors = (t: number) => MOT_BURSTS.reduce((s, [a, b]) => s + 5 * clamp((t - a) / (b - a)), 0);
export const MOT_SH = 38;
/** DISCIPLINE: the pit (dig), the rebar, the concrete footing, then exactly one course a day from DAY 240 */
export const PIT_D = 150;
export const pitDepth = (t: number) => lin(t, [[0, 4], [92, 46], [172, PIT_D]]);
export const rebarP = (t: number) => clamp((t - 244) / 52);
export const concreteP = (t: number) => clamp((t - 304) / 92); // the footing fills 304 -> 396
export const DAY240_T = 400;
export const DIS_H = 396, DIS_W = 200;
export const disH = (t: number) => (t < 570 ? 380 * clamp((dayC(t) - 240) / 124) : 380 + 16 * sm(570, 586, t));

// ---------------------------------------------------------------- the quake clock (slow motion after the drop)
const rate = (t: number) => (t < 601 ? 1 : t < 604 ? lerp(1, 0.42, (t - 601) / 3) : t < 646 ? 0.42 : t < 668 ? lerp(0.42, 1, ease.inOut((t - 646) / 22)) : 1);
const TAUS: number[] = (() => { const a: number[] = []; let acc = 0; for (let f = 0; f <= 960; f++) { a[f] = acc; for (let k = 0; k < 4; k++) acc += rate(f + (k + 0.5) / 4) / 4; } return a; })();
const tau = (t: number) => { const tt = clamp(t, 0, 959), f = Math.floor(tt); return TAUS[f] + (TAUS[f + 1] - TAUS[f]) * (tt - f); };
/** slow-motion frames since the drop (0 before it) */
export const dq = (t: number) => Math.max(0, tau(t) - tau(DROP));

// ---------------------------------------------------------------- tremors (objects shake; the camera does not, except at the drop)
/** 0..1: a small bump at 70 (everyone freezes), a mild hum from 300, growing with the bass 450 -> 548, dead still in the silence */
export const trem = (t: number) => {
  if (t >= SIL[0] && t < DROP) return 0;
  if (t >= DROP) return 0;
  const first = 0.32 * bump(t, 68, 88);
  const build = 0.06 * sm(300, 440, t) + 0.94 * Math.pow(sm(450, 547, t), 1.6);
  return first + build * (0.6 + 0.4 * (t > 450 ? beatPulse(t) : 1));
};
/** the quake shaking (slow-mo time): violent at the drop, dying out by ~dq 40 */
export const quake = (t: number) => { const u = dq(t); return t < DROP ? 0 : Math.exp(-u / 16) * (u < 1 ? u : 1); };
/** a signed shake signal for an object (seed decorrelates objects) */
export const jit = (t: number, seed: number, hz = 1) => Math.sin(t * 1.9 * hz + seed * 3.1) * 0.6 + Math.sin(t * 3.3 * hz + seed * 1.7) * 0.4;

// ---------------------------------------------------------------- the light: sun / moon sweeps (on-scene time-lapse)
/** sky phase in "days of light": frac 0 = sunrise, 0.25 noon, 0.5 sunset, 0.75 midnight. Frame 0 and frame 899 = the same morning. */
export const skyPhase = (t: number) => keyed(t, [[0, 0.1], [92, 0.12], [545, 4.4], [600, 4.42], [690, 4.44], [790, 4.45], [850, 4.475], [862, 4.48], [898, 5.1]], (u) => u);
export const sunAlt = (t: number) => Math.sin(skyPhase(t) * Math.PI * 2);
/** 1 = full day light, 0 = night */
export const daylight = (t: number) => sm(-0.22, 0.28, sunAlt(t));
/** how golden the light is (low sun) */
export const golden = (t: number) => { const a = sunAlt(t); return bump(a, -0.15, 0.45) * (1 - daylight(t) * 0.25); };

// ---------------------------------------------------------------- camera (world -> screen: (p - c) * z + [540, 960] + shake)
export type Cam = { c: V; z: number };
const lc = (a: Cam, b: Cam, e: number): Cam => {
  const z = a.z * Math.pow(b.z / a.z, e);
  const w = Math.abs(b.z - a.z) < 1e-4 ? e : (1 / z - 1 / a.z) / (1 / b.z - 1 / a.z);
  return { c: [lerp(a.c[0], b.c[0], w), lerp(a.c[1], b.c[1], w)], z };
};
export const CAM = {
  close: { c: [22, -150], z: 2.0 } as Cam, // frame 0: DISCIPLINE's shovel + TALENT's 3-storey tower
  close2: { c: [22, -150], z: 2.06 } as Cam,
  wide: { c: [0, -520], z: 1.02 } as Cam, // all four lots, labels readable
  wide2: { c: [0, -660], z: 0.8 } as Cam, // the towers have grown
  hold: { c: [0, -640], z: 0.82 } as Cam, // the tremors
  still: { c: [10, -600], z: 0.86 } as Cam, // the silence (a gentle push)
  quake: { c: [-80, -600], z: 0.8 } as Cam, // the collapse
  after: { c: [-80, -280], z: 1.25 } as Cam, // the aftermath: rubble, EXCUSES crawls out, the tower that stands
  dive1: { c: [60, 240], z: 1.0 } as Cam, // through the soil
  dive2: { c: [80, 560], z: 0.98 } as Cam, // down to the bedrock
  rise: { c: [140, -330], z: 1.3 } as Cam, // up the tower to its top
  end: { c: [60, -430], z: 0.95 } as Cam, // DISCIPLINE on top, the three in the rubble below
};
let override: Cam | null = null;
export const setCamOverride = (c: Cam | null) => { override = c; };
export const camAt = (t: number): Cam => {
  if (override) return override;
  const K = CAM;
  const seq: [number, Cam, ((u: number) => number)?][] = [
    [0, K.close], [42, K.close2], [92, K.wide], [450, K.wide2, (u) => u], [500, K.hold], [549, K.hold], [598, K.still], [612, K.still], [640, K.quake], [670, K.after], [692, K.after],
    [738, K.dive1], [786, K.dive2], [820, K.rise], [846, K.end], [862, K.end], [897, K.close],
  ];
  if (t <= seq[0][0]) return seq[0][1];
  for (let i = 1; i < seq.length; i++) if (t <= seq[i][0]) { const [a, A] = seq[i - 1], [b, Bc, e] = seq[i]; return lc(A, Bc, (e ?? ease.inOut)((t - a) / (b - a))); }
  return seq[seq.length - 1][1];
};
/** the film's ONE camera shake: the drop (mild, short) */
export const shakeAt = (t: number): V => {
  const u = (t - DROP) / 18;
  if (u < 0 || u > 1) return [0, 0];
  const a = 13 * (1 - u) * (1 - u);
  return [Math.sin(t * 2.9) * a, Math.cos(t * 3.7) * a * 0.7];
};
export const toScreen = (t: number, p: V, cam?: Cam): V => { const { c, z } = cam ?? camAt(t); const [sx, sy] = cam ? [0, 0] : shakeAt(t); return [(p[0] - c[0]) * z + 540 + sx, (p[1] - c[1]) * z + 960 + sy]; };

// ---------------------------------------------------------------- one bubble / caption at a time
export type Line = { a: number; b: number; s: string; big?: boolean };
export const LINES = {
  where: { a: 0, b: 46, s: "WHERE'S YOUR TOWER?" } as Line,
  notYet: { a: 198, b: 240, s: "NOT {g:YET.}" } as Line,
  tooSlow: { a: 334, b: 382, s: "TOO {r:SLOW.}" } as Line,
  fine: { a: 482, b: 541, s: "IT'S {r:FINE.}" } as Line,
  waited: { a: 661, b: 695, s: "GOOD THING I {r:WAITED.}" } as Line,
};
export const CAPS = {
  nobody: { a: 726, b: 790, s: "240 DAYS {g:NOBODY SAW.}" } as Line,
  which: { a: 798, b: 862, s: "WHICH ONE ARE {g:YOU?}" } as Line,
};
/** MOTIVATION's gold HYPE flash on each burst */
export const HYPE_AT = MOT_BURSTS.map(([a]) => a + 2);
