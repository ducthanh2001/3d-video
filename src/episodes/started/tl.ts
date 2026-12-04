// Timeline for "MOTIVATION GETS YOU STARTED. / DISCIPLINE KEEPS YOU GOING." (SCRIPT-started-going.md, v1 + v2 scenes 1-3 +
// v4 well scene, approved 2026-11-23). 840 frames = 28 s at 30 fps. FUNK UNIVERSO from song 0:00: bass build 240-525,
// near-silence 549-600, DROP 600. Everything is a pure function of the film frame t.
import { clamp, ease, lerp } from "../../kit/core";

export const FRAMES = 840;
export const DROP = 600;
export const SIL = [549, 600] as const;

/** scene boundaries (film frames) */
export const SC = {
  s1: [0, 150] as const, // push-ups
  s2: [150, 270] as const, // match vs oil lamp
  s3: [270, 390] as const, // marathon
  s4: [390, 840] as const, // the desert well
  loop: 831, // vertical whip back to the push-ups (frame 839 = the frame before frame 0)
};

export const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
export const keyed = (t: number, keys: [number, number][], e: (u: number) => number = ease.inOut) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return lerp(va, vb, e((t - a) / (b - a))); }
  return keys[keys.length - 1][1];
};
export const lin = (t: number, keys: [number, number][]) => keyed(t, keys, (u) => clamp(u));
export const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(Math.PI * (t - a) / (b - a)));
export const decay = (t: number, at: number, k = 4) => (t < at ? 0 : Math.exp(-(t - at) / k));
export const frac = (x: number) => x - Math.floor(x);

// ---------------------------------------------------------------- colour = meaning only
export const BG = "#0c0d11";
export const WHITE = "#f4f2ee";
export const GREY = "#a3a9b4";
export const RED = "#ff3b30";
export const GOLD = "#ffcf5a";
export const WATER = "#4fa8ff";
export const WATER_L = "#a9dcff";
export const GREEN = "#5fd27e";
export const INK = "#0b0b0d";
export const SANS = '"Segoe UI", Arial, sans-serif';
export const COND = 'Impact, "Arial Narrow", "Segoe UI", sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';

type RGB = [number, number, number];
const rgbOf = (c: string): RGB => (c.startsWith("rgb") ? ((c.match(/[\d.]+/g) ?? ["0", "0", "0"]).slice(0, 3).map(Number) as RGB) : ([1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as RGB));
export const mix = (a: string, b: string, k: number) => {
  const pa = rgbOf(a), pb = rgbOf(b);
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(k)))).join(",")})`;
};

// ---------------------------------------------------------------- the shared beats (sound cues read these)
export const BEAT = {
  // S1
  mCollapse: 75, mFloor: 79, mRoll: [88, 104] as const,
  // S2
  strike1: 158, burn1: 190, dLamp: 171, dawn: 240,
  // S3
  go: 276, turn: 290, mFall: 332, mDown: 340, pull: 335, dPass: 372,
  // S4
  dig0: 392, mThrow: 404, mRun: 412, lapse: [420, 452] as const, deep: 480, rock: 522, last: 560, damp: 574, drip: 586,
  reveal: 615, caption: 664, oasis: 705, grab: 792,
};
