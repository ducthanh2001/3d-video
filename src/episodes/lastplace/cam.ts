// LAST PLACE — ONE continuous camera (integrator). Same Cam as world.tsx: screen = ax + (worldX - cx) * z, ay + (worldY - cy) * z.
// cy stays 0, so `ay` is simply the screen y of the track surface (YOU's lane).
//
//   0-20     close on the sprint (z 1.0), slight push-in on the snap (no shake)
//   20-60    follows the slide, YOU left of centre so the rivals can be seen running away to the right
//   60-150   holds on the get-up
//   150-206  tracks the hop
//   206-292  widens to a two-shot: YOU hopping (left) + #1 at the finish (right) for "HA HA. GIVE UP." + the laughing stands
//   292-395  the fit follows the officials running in, then frames YOU + both officials medium
//   395-549  the crawl: pushes in slowly, lower and closer
//   549-600  very close and low on the head, the reaching hand and the finish line
//   600      the drop: the ONE mild shake (600-612), then a burst pull-back to the whole stadium on its feet (603-634)
//   634-810  medium-wide on the fans lifting and tossing YOU (apex stays under screen y 660); #1 alone at the right edge
//   804-834  whip pan back to the start: frame 839 == frame -1 of the sprint, so 839 -> 0 loops
import { V, clamp, ease, lerp, track } from "../../kit/core";
import { youJ, youMainAt } from "./you";
import { officialsAt, rivalsAt } from "./cast";
import { DROP, FILM } from "./tl";
import { Cam } from "./world";

export type { Cam };
const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), ax: lerp(a.ax, b.ax, k), ay: lerp(a.ay, b.ay, k),
  z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), k)),
});
const sm = (a: number, b: number, t: number) => ease.inOut(clamp((t - a) / (b - a)));

/** YOU's body box (world x) from the main timeline (no loop switch), memoised per frame */
const boxCache = new Map<number, [number, number]>();
const bodyBox = (t: number): [number, number] => {
  const key = Math.round(t * 100) / 100;
  const hit = boxCache.get(key);
  if (hit) return hit;
  const j = youJ(t, youMainAt(t));
  const xs = [j.head[0], j.hip[0], j.aN[0], j.aF[0], j.wN[0], j.wF[0], j.kN[0], j.kF[0]];
  const b: [number, number] = [Math.min(...xs), Math.max(...xs)];
  if (boxCache.size > 4000) boxCache.clear();
  boxCache.set(key, b);
  return b;
};
const bodyMid = (t: number) => { const b = bodyBox(t); return (b[0] + b[1]) / 2; };
/** smoothed body centre (window ±8 f) */
const focusX = (t: number) => {
  let s = 0, n = 0;
  for (let k = -8; k <= 8; k += 2) { s += bodyMid(t + k); n++; }
  return s / n;
};
const smoothMin = (t: number) => {
  let s = 0, n = 0;
  for (let k = -8; k <= 8; k += 2) { s += bodyBox(t + k)[0]; n++; }
  return s / n;
};

// ---------------------------------------------------------------- the tracking camera (keys per beat)
const Z = [
  { f: -60, v: 1.0 }, { f: 6, v: 1.0 }, { f: 20, v: 1.07 }, { f: 44, v: 0.95 }, { f: 70, v: 0.95 }, { f: 150, v: 0.92 }, { f: 206, v: 0.9 },
  { f: 400, v: 0.86 }, { f: 440, v: 0.92 }, { f: 530, v: 1.1 }, { f: 562, v: 1.6 }, { f: 600, v: 1.66 },
];
const AX = [
  { f: -60, v: 560 }, { f: 6, v: 560 }, { f: 20, v: 520 }, { f: 40, v: 500 }, { f: 62, v: 510 }, { f: 80, v: 520 }, { f: 150, v: 520 },
  { f: 170, v: 420 }, { f: 400, v: 420 }, { f: 440, v: 540 },
];
const AY = [
  { f: -60, v: 1300 }, { f: 20, v: 1300 }, { f: 44, v: 1330 }, { f: 70, v: 1330 }, { f: 150, v: 1310 }, { f: 400, v: 1310 }, { f: 440, v: 1340 },
  { f: 530, v: 1390 }, { f: 562, v: 1330 },
];
const baseCam = (t: number): Cam => {
  let cx = focusX(t);
  // last metre: centre between his head and the line (hand + line big in frame)
  const k = sm(530, 562, t);
  if (k > 0) cx = lerp(cx, 2885, k);
  return { cx, cy: 0, ax: track(t, AX), ay: track(t, AY), z: track(t, Z) };
};

// ---------------------------------------------------------------- the two-shots (fit a world-x span into the frame)
const winnerX = (t: number) => rivalsAt(t)[0].x;
const offMaxX = (t: number) => { const o = officialsAt(t); return o.length ? Math.max(...o.map((f) => f.x)) : 3200; };
const fitCam = (t: number): Cam => {
  const L = smoothMin(t) - 70;
  // #1 at the finish (230-292), then the officials as they run in (292-320) and hold him
  const Rw = winnerX(Math.max(t, 150)) + 110;
  const Ro = t >= 286 ? offMaxX(Math.max(t, 296)) + 170 : Rw;
  const R = lerp(Rw, Ro, sm(292, 320, t));
  const zc = lerp(0.9, 0.84, sm(292, 330, t));
  const z = Math.min(zc, 980 / (R - L));
  // the ground drops a little when wide so the stands + LOL fill the middle of the frame
  const ay = lerp(1310, 1440, clamp((0.8 - z) / 0.33));
  return { cx: (L + R) / 2, cy: 0, ax: 540, ay, z };
};
const preDrop = (t: number): Cam => {
  const b = baseCam(t);
  const k = sm(206, 234, t) * (1 - sm(396, 432, t));
  return k > 0 ? mixCam(b, fitCam(t), k) : b;
};

// ---------------------------------------------------------------- after the drop
const CLOSE = (): Cam => baseCam(600);
const WIDE: Cam = { cx: 2860, cy: 0, ax: 540, ay: 1560, z: 0.5 };
const CROWD: Cam = { cx: 2790, cy: 0, ax: 540, ay: 1680, z: 0.66 };
const postDrop = (t: number): Cam => {
  const close = CLOSE();
  const kw = ease.burst(clamp((t - 603) / 34));
  let c = mixCam(close, WIDE, kw);
  c = mixCam(c, CROWD, sm(636, 668, t));
  return c;
};

/** the loop: the frame-0 camera, shifted back by the film length */
const loopCam = (t: number): Cam => preDrop(t - FILM);
/** 0..1 progress of the whip back to the start */
export const WHIP: [number, number] = [804, 834];
const whipK = (t: number) => {
  const u = clamp((t - WHIP[0]) / (WHIP[1] - WHIP[0]));
  // slow out of the toss, very fast through the middle, settle on the sprint
  return u < 0.5 ? 0.5 * Math.pow(2 * u, 2.6) : 1 - 0.5 * Math.pow(2 - 2 * u, 2.6);
};

export const camAt = (t: number): Cam => {
  if (t < DROP) return preDrop(t);
  const p = postDrop(Math.min(t, 810));
  const w = whipK(t);
  if (w <= 0) return p;
  if (w >= 1) return loopCam(t);
  return mixCam(p, loopCam(t), w);
};
/** horizontal camera speed (screen px / frame) for the whip blur */
export const whipSpeed = (t: number) => {
  if (t < WHIP[0] || t > WHIP[1]) return 0;
  const a = camAt(t - 0.5), b = camAt(t + 0.5);
  return Math.abs(b.cx - a.cx) * (a.z + b.z) / 2;
};
/** the single mild shake of the film: the drop (600-612) */
export const shakeAt = (t: number): V => {
  const u = (t - DROP) / 12;
  if (u < 0 || u > 1) return [0, 0];
  const a = 10 * (1 - u) * (1 - u);
  return [Math.sin(t * 2.9) * a, Math.cos(t * 3.7) * a * 0.7];
};
export const toScreen = (c: Cam, p: V): V => [c.ax + (p[0] - c.cx) * c.z, c.ay + (p[1] - c.cy) * c.z];
