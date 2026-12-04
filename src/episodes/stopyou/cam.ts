// ONE continuous camera: it tracks YOU left -> right along the road (zoom breathes per enemy), centres the stand-off, pulls far
// back after the drop to show the whole road, then comes back in on the road beyond the gate for the loop.
import { V, clamp, ease, lerp, track } from "../../kit/core";
import { DROP, GX, LOOP_L, LOOP_T, XS, X_RELEASE, bodyX, sm } from "./you";

export type Cam = { cx: number; cy: number; ax: number; ay: number; z: number };
export const ROAD_SY = 1240; // road surface on screen at the base framing
export const HZ = 990; // horizon (screen)
export const FILM = 840;

const smoothX = (t: number) => {
  let s = 0, n = 0;
  for (let k = -8; k <= 8; k += 2) { s += bodyX(Math.min(t + k, LOOP_T - 1)); n++; }
  return s / n;
};
const baseCam = (t: number): Cam => {
  const z = track(t, [{ f: -100, v: 0.92 }, { f: 122, v: 0.92 }, { f: 146, v: 0.8 }, { f: 262, v: 0.8 }, { f: 290, v: 0.88 }, { f: 384, v: 0.88 }, { f: 398, v: 0.84 }, { f: 540, v: 0.84 }, { f: 560, v: 0.68 }, { f: 598, v: 0.74 }]);
  const ax = track(t, [{ f: -100, v: 400 }, { f: 122, v: 400 }, { f: 146, v: 250 }, { f: 256, v: 250 }, { f: 282, v: 590 }, { f: 368, v: 590 }, { f: 392, v: 470 }, { f: 540, v: 470 }]);
  let cx = smoothX(t), a = ax;
  const k = sm(544, 568, t);
  if (k > 0) { cx = lerp(cx, (XS + GX) / 2 + 30, k); a = lerp(ax, 540, k); }
  return { cx, cy: 0, ax: a, ay: ROAD_SY + 80 * k, z };
};
/** the reveal (phone-readable): FAMILY + FRIENDS sitting at the left edge, the FAILED trail, the open gate at the right edge */
const W0 = X_RELEASE - 420 - 30 - 160, W1 = GX + 190;
export const PULL: Cam = { cx: (W0 + W1) / 2, cy: 0, ax: 540, ay: 1250, z: 1080 / (W1 - W0) };
const mixCam = (a: Cam, b: Cam, k: number): Cam => ({ cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), ax: lerp(a.ax, b.ax, k), ay: lerp(a.ay, b.ay, k), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), k)) });

export const camAt = (t: number): Cam => {
  if (t < 600) return baseCam(t);
  const hold = baseCam(Math.min(t, 600));
  const wp = ease.inOut(clamp((t - 628) / (745 - 628)));
  let c = mixCam(hold, PULL, wp);
  const wl = ease.inOut(clamp((t - 752) / (810 - 752)));
  if (wl > 0) { const l = baseCam(t - FILM); c = mixCam(c, { ...l, cx: l.cx + LOOP_L }, wl); }
  return c;
};
/** the single mild shake of the film: the drop */
export const shakeAt = (t: number): V => {
  const u = (t - DROP) / 20;
  if (u < 0 || u > 1) return [0, 0];
  const a = 14 * (1 - u) * (1 - u);
  return [Math.sin(t * 2.9) * a, Math.cos(t * 3.7) * a * 0.7];
};
export const toScreen = (c: Cam, p: V): V => [c.ax + (p[0] - c.cx) * c.z, c.ay + (p[1] - c.cy) * c.z];
export const camTransform = (c: Cam) => `translate(${c.ax.toFixed(2)} ${c.ay.toFixed(2)}) scale(${c.z.toFixed(5)}) translate(${(-c.cx).toFixed(2)} ${(-c.cy).toFixed(2)})`;
/** visible world x range */
export const viewX = (c: Cam): [number, number] => [c.cx - c.ax / c.z - 200, c.cx + (1080 - c.ax) / c.z + 200];
