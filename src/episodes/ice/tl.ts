// Timeline + world layout for "WHO MAKES IT OFF THE ICE?" (SCRIPT-ice.md): ONE continuous scene on a frozen lake at blue
// hour, 900 frames = 30 s. FUNK UNIVERSO from song 0:00: intro 0-240, bass build 240-525, near-silence 549-600,
// DROP = frame 600 = THE LAKE SHATTERS (top-down). Everything is a pure function of the frame t.
//
// World units: METRES. X = along the race, + toward the shore (the shore edge is X = 0, the lake is X < 0);
// Y = up (the ice surface is Y = 0); Z = depth, away from the default camera. Figures are 1.8 m tall.
import { clamp, ease, lerp } from "../../kit/core";
export { mix, capsW } from "../youcan/tl";

export const FRAMES = 900;
export const DROP = 600;
export const SIL = [549, 600] as const;

export const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
export const keyed = (t: number, keys: [number, number][], e: (u: number) => number = ease.inOut) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return lerp(va, vb, e((t - a) / (b - a))); }
  return keys[keys.length - 1][1];
};
export const lin = (t: number, keys: [number, number][]) => keyed(t, keys, (u) => clamp(u));
export const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)));
export const frac = (x: number) => x - Math.floor(x);
/** a signed wobble signal (seed decorrelates) */
export const jit = (t: number, seed: number, hz = 1) => Math.sin(t * 1.9 * hz + seed * 3.1) * 0.6 + Math.sin(t * 3.3 * hz + seed * 1.7) * 0.4;

// ---------------------------------------------------------------- colour = meaning (plus the natural cold blue of ice)
export const RED = "#ff3b30";
export const GOLD = "#ffcf5a";
export const WHITE = "#f4f1ec";
export const INK = "#0b0b0d";
export const HERO = "#f4f3ee";
export const GREYF = "#9a9aa1";
export const SANS = '"Segoe UI", Arial, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';

/** metres per figure unit (the youcan Fig is ~381 units tall) */
export const U = 1.8 / 381;

// ---------------------------------------------------------------- lanes (depth Z of each runner)
export const LANE = { tal: 10, dis: 9, mot: 13.2, exc: 11.6 } as const;
/** the bank: snow ground at this height beyond X = 0 */
export const BANK_Y = 0.25;
/** where the ice turns to grey opaque slush near the shore */
export const SLUSH_X = -9;

// ---------------------------------------------------------------- the slow-motion clock after the drop
const rate = (t: number) => (t < 601 ? 1 : t < 604 ? lerp(1, 0.42, (t - 601) / 3) : t < 646 ? 0.42 : t < 668 ? lerp(0.42, 1, ease.inOut((t - 646) / 22)) : 1);
const TAUS: number[] = (() => { const a: number[] = []; let acc = 0; for (let f = 0; f <= 960; f++) { a[f] = acc; for (let k = 0; k < 4; k++) acc += rate(f + (k + 0.5) / 4) / 4; } return a; })();
const tau = (t: number) => { const tt = clamp(t, 0, 959), f = Math.floor(tt); return TAUS[f] + (TAUS[f + 1] - TAUS[f]) * (tt - f); };
/** slow-motion frames since the drop (0 before it) */
export const dq = (t: number) => Math.max(0, tau(t) - tau(DROP));

/** the snow clock: flakes hang in the air during Motivation's slow-motion jump and after the drop */
const snowRate = (t: number) => {
  const jump = sm(166, 172, t) * (1 - sm(188, 194, t));
  const drop = t >= 600 ? 1 - sm(640, 668, t) : 0;
  return 1 - 0.75 * Math.max(jump, drop);
};
const SNOWS: number[] = (() => { const a: number[] = []; let acc = 0; for (let f = 0; f <= 960; f++) { a[f] = acc; acc += snowRate(f + 0.5); } return a; })();
export const snowT = (t: number) => { const tt = clamp(t, 0, 959), f = Math.floor(tt); return SNOWS[f] + (SNOWS[f + 1] - SNOWS[f]) * (tt - f); };

// ---------------------------------------------------------------- the light
/** 0 = blue hour, 1 = the golden dawn (after the drop) */
export const dawn = (t: number) => sm(640, 760, t);
/** a slight darkening during the time-lapse (minutes pass) */
export const lapse = (t: number) => sm(462, 500, t);

// ---------------------------------------------------------------- the runners' X (distance to the shore = -X)
/** TALENT: skids to a stop, "RUN.", sprints off, stops at 20 M to mock, sprints, breaks through at 5 M */
export const TAL_BREAK = 436;
export const talX = (t: number) => {
  if (t < 8) return -158 + 0.2 * t - 0.0125 * t * t;
  if (t < 44) return -157.2;
  if (t < 62) return -157.2 + 0.5 * (0.3 / 18) * (t - 44) ** 2;
  if (t < 124) return -154.5 + 0.3 * (t - 62);
  if (t < 318) return keyed(t, [[124, -135.9], [318, -20.3]], (u) => ease.out(u));
  if (t < 392) return -20.3;
  if (t < TAL_BREAK) {
    const u = (t - 392) / (TAL_BREAK - 392), a = 0.3;
    const f = u < a ? (u * u) / (2 * a * (1 - a / 2)) : (u - a / 2) / (1 - a / 2);
    return -20.3 + 15.3 * f;
  }
  if (t < 446) return -5 - 0.15 * ease.out((t - TAL_BREAK) / 10);
  if (t < 600) return keyed(t, [[446, -5.15], [470, -4.6]]);
  if (t < 688) return keyed(t, [[600, -4.6], [612, -4.6], [676, -2.7], [688, -2.6]]);
  if (t < 702) return keyed(t, [[688, -2.6], [694, -1.7], [702, 0.3]]);
  return keyed(t, [[702, 0.3], [720, 1.6]]);
};
/** TALENT's root height: drops chest-deep through the ice, pulled out onto the bank */
export const TAL_DEEP = -1.17;
export const talY = (t: number) => {
  if (t < TAL_BREAK) return 0;
  if (t < 692) { const d = TAL_DEEP + 0.06 * Math.sin(t * 0.21) * (t > 450 ? 1 : 0); return lerp(0, d, ease.in(clamp((t - TAL_BREAK) / 9))) - 0.12 * bump(t, 441, 452); }
  return keyed(t, [[692, TAL_DEEP + 0.06 * Math.sin(692 * 0.21)], [697, -0.02], [700, 0.05], [703, BANK_Y]]);
};
export const talZ = (t: number) => keyed(t, [[612, LANE.tal], [676, 8.9], [702, 8.9], [720, 7.0]]);

/** DISCIPLINE: skids, freezes, lies flat, crawls (stepped), the time-lapse to the shore, frozen by the crack, the last metres,
 *  crawls over the breaking floes, log-rolls onto the bank, rescues TALENT with a branch, throws MOTIVATION the rope */
export const CRAWL_L = 0.65, CRAWL_D = 20;
export const disX = (t: number) => {
  if (t < 8) return -159.6 + 0.12 * t - 0.0075 * t * t;
  if (t < 82) return -159.12;
  if (t < 462) return -159.12 + CRAWL_L * stepn((t - 82) / CRAWL_D);
  if (t < 500) return keyed(t, [[462, -159.12 + CRAWL_L * 19], [500, -7.6]], (u) => ease.inOut(u));
  if (t < 549) return keyed(t, [[500, -7.6], [506, -7.2]], (u) => ease.out(u));
  if (t < 600) return t < 592 ? -7.2 + 0.7 * stepn((t - 549) / 10.75) : -4.4;
  if (t < 636) return -4.4 + 0.6 * stepn((t - 602) / 11.3);
  if (t < 668) return keyed(t, [[636, -2.6], [668, 0.7]], (u) => ease.inOut(u));
  if (t < 688) return 0.7;
  if (t < 700) return keyed(t, [[688, 0.7], [700, 1.15]]);
  return keyed(t, [[700, 1.15], [716, 1.05], [790, 1.05], [800, 1.2]]);
};
export const disY = (t: number) => (disX(t) > -0.1 ? BANK_Y * clamp((disX(t) + 0.1) / 0.3) : 0);
export const disZ = (t: number) => keyed(t, [[462, LANE.dis], [500, 8.3], [628, 8.3], [640, 8.9], [668, 8.9], [700, 8.9], [716, 9.0], [790, 9.0], [800, 9.3]]);
/** the roll: turns about his long axis (degrees) */
export const disRoll = (t: number) => (t < 638 ? 0 : t < 668 ? 3 * 360 * ease.inOut((t - 638) / 30) : 3 * 360);

/** the crawl step: move in the first part of each count, rest in the rest */
export function stepn(n: number) { if (n <= 0) return 0; const k = Math.floor(n), u = n - k; return k + ease.inOut(clamp(u / 0.55)); }

/** MOTIVATION: bounces, "WATCH THIS.", backs up, runs, the slow-motion jump over the open lead, lands, punches through */
export const MOT_TAKEOFF = 168, MOT_LAND = 190, MOT_BREAK = 194;
export const MOT_EDGE = -159.4, MOT_LAND_X = -155.9;
export const motX = (t: number) => {
  if (t < 8) return -162.6 + 0.2 * t - 0.0125 * t * t;
  if (t < 136) return keyed(t, [[8, -161.8], [80, -161.8], [104, -160.6]]);
  if (t < 152) return keyed(t, [[136, -160.6], [152, -163.0]], (u) => u);
  if (t < MOT_TAKEOFF) { const u = (t - 152) / (MOT_TAKEOFF - 152); return -163.0 + (MOT_EDGE - 0.4 + 163.0) * (u * u * 0.5 + u * 0.5); }
  if (t < MOT_LAND) return lerp(MOT_EDGE - 0.4, MOT_LAND_X, (t - MOT_TAKEOFF) / (MOT_LAND - MOT_TAKEOFF));
  if (t < 640) return MOT_LAND_X + 0.12 * ease.out(clamp((t - MOT_LAND) / 6));
  // after the drop he clings to a floe that the wind has pushed toward the shore (the minutes of the time-lapse)
  return keyed(t, [[640, -10.5], [740, -10.5], [778, -2.6], [790, -0.6], [800, 0.5]], (u) => ease.inOut(u));
};
export const motY = (t: number) => {
  if (t >= MOT_TAKEOFF && t < MOT_LAND) { const u = (t - MOT_TAKEOFF) / (MOT_LAND - MOT_TAKEOFF); return 4 * 0.78 * u * (1 - u); }
  if (t < MOT_BREAK) return 0;
  if (t < 786) return lerp(0, TAL_DEEP + 0.05 * Math.sin(t * 0.19), ease.in(clamp((t - MOT_BREAK) / 8))) - 0.14 * bump(t, 199, 211);
  return keyed(t, [[786, TAL_DEEP], [792, -0.05], [800, BANK_Y]]);
};
export const motZ = (t: number) => (t < 640 ? LANE.mot : keyed(t, [[640, 9.6], [740, 9.6], [790, 9.8], [800, 10.4]]));

/** EXCUSES: stops, crosses his arms; the ring crack closes around him; his floe drifts away, rotating */
export const EXC_C = { x: -166.2, z: 11.6 };
export const RING_A = 222, RING_B = 246, FLOE_GO = 250;
export const excFloe = (t: number) => {
  const u = Math.max(0, t - FLOE_GO);
  // slow start, then a steady drift; far away by the dawn (off screen in between)
  const d = 0.032 * Math.max(0, u - 14 * (1 - Math.exp(-u / 14)));
  let x = EXC_C.x - 0.8 * d, z = EXC_C.z + 0.6 * d;
  const rot = 0.4 * Math.max(0, u - 10 * (1 - Math.exp(-u / 10)));
  if (t > 300) { const k = sm(300, 700, t); x = lerp(x, -200 - 0.05 * (t - 700), k); z = lerp(z, 60 + 0.03 * (t - 700), k); }
  return { x, z, rot, bob: t > RING_B ? 0.02 * Math.sin(t * 0.13) : 0 };
};
export const excX = (t: number) => (t < 8 ? -166.9 + 0.12 * t - 0.0075 * t * t : excFloe(t).x);

// ---------------------------------------------------------------- distance meters (above heads)
export const meter = (x: number) => Math.max(0, Math.round(-x));

// ---------------------------------------------------------------- one bubble / caption at a time
export type Line = { a: number; b: number; s: string; big?: boolean };
export const LINES = {
  run: { a: 5, b: 40, s: "{r:RUN.}", big: true } as Line,
  watch: { a: 118, b: 152, s: "WATCH THIS." } as Line,
  hold1: { a: 240, b: 286, s: "IT'LL HOLD." } as Line,
  slow: { a: 340, b: 384, s: "TOO SLOW." } as Line,
  help: { a: 562, b: 598, s: "{r:HELP.}", big: true } as Line,
  hold2: { a: 748, b: 788, s: "IT'LL HOLD." } as Line,
};
export const CAPS = {
  home: { a: 796, b: 858, s: "THE {g:SLOWEST} ONE GOT THEM {g:HOME.}" } as Line,
  which: { a: 862, b: 910, s: "WHICH ONE ARE {g:YOU?}" } as Line,
};
