// Shared timeline for "YOU CAN DO IT" v5 (SCRIPT-you-can-v5.md): 3 scenes, 1170 frames = 39 s at 30 fps.
// Music FUNK UNIVERSO started at song 0:05 (film time = song time - 5 s): intro / build 0-399, near-silence 399-450,
// DROP 1 = 450 ("I CAN!"), full 450-1002, near-silence 1002-1050, DROP 2 = 1050 (THE PUNCH), full after. Beat grid 19.01 f
// with a beat on frame 450. Everything in this film is a pure function of the frame t.
import { V, clamp, ease, lerp } from "../../kit/core";

export const FRAMES = 1170;
export const B = 19.01;
/** the nearest beat to frame f (grid anchored on 450) */
export const beat = (f: number) => 450 + Math.round((f - 450) / B) * B;
export const DROP = 450; // drop 1: "I CAN!" in the canyon
export const DROP2 = 1050; // drop 2: THE PUNCH (the only camera shake)
export const SIL1 = [399, 450] as const, SIL2 = [1002, 1050] as const;
/** scene windows [start, end) */
export const SC = { s1: [0, 225], s2: [225, 540], s3: [540, 1170] } as const;
/** the persistent top label "YOU CAN'T." loses its 'T a little more on every twist: hairline crack on the roll, a bigger
 *  crack + tilt in the echoes, hanging loose on "I CAN!", knocked off by the punch */
export const LBL = { crack1: 182, crack2: 330, loose: DROP, off: DROP2 };

export const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
export const keyed = (t: number, keys: [number, number][], e: (u: number) => number = ease.inOut) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return lerp(va, vb, e((t - a) / (b - a))); }
  return keys[keys.length - 1][1];
};
export const lin = (t: number, keys: [number, number][]) => keyed(t, keys, (u) => clamp(u));

// ---------------------------------------------------------------- colour = meaning only
export const BG = "#141418"; // charcoal, never pure black
export const YOU_C = "#f2f1ec"; // YOU: a white stick figure (white core, soft white glow)
export const YOU_CORE = "#ffffff";
export const RED = "#ff3b30"; // negative words
export const GOLD = "#ffcf5a"; // CAN / success
export const GREY = "#8b8b91"; // crowd, rivals, mockers
export const WHITE = "#f4f1ec";
export const INK = "#0b0b0d";
export const SANS = '"Segoe UI", Arial, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';

type RGB = [number, number, number];
const rgbOf = (c: string): RGB => (c.startsWith("rgb") ? ((c.match(/[\d.]+/g) ?? ["0", "0", "0"]).slice(0, 3).map(Number) as RGB) : ([1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as RGB));
export const mix = (a: string, b: string, k: number) => {
  const pa = rgbOf(a), pb = rgbOf(b);
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(k)))).join(",")})`;
};
export const rot2 = (p: V, deg: number): V => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
/** width estimate of bold caps text (Segoe UI Black) */
export const capsW = (str: string, fs: number) => [...str].reduce((w, c) => w + fs * (c === " " ? 0.3 : "I.'!,:".includes(c) ? 0.34 : c === "?" ? 0.6 : "WM".includes(c) ? 0.98 : c >= "a" && c <= "z" ? 0.6 : 0.74), 0);
/** a flash envelope for lightning: bright, flicker, decay */
export const flashEnv = (dt: number) => (dt < 0 ? 0 : dt < 1 ? 1 : dt < 2 ? 0.35 : dt < 3 ? 0.8 : dt < 12 ? 0.55 * (1 - (dt - 3) / 9) ** 2 : 0);
/** a damped one-off wobble (for a jolt after an impact): starts at 0, peaks ~1 */
export const jolt = (t: number, at: number, dur = 10) => (t < at || t > at + dur * 3 ? 0 : Math.sin(((t - at) / dur) * Math.PI * 2) * Math.exp(-(t - at) / dur));
