// A real pinhole camera for the lake (3-D world in metres -> the 1080x1920 frame): position, yaw (0 = looking +Z,
// + = turning toward the shore +X), pitch (+ = looking down; 90 = straight down, the drop), focal length F in px.
// Every world drawing goes through proj / polyD so the ice plane, the cracks, the floes and the forest foreshorten
// correctly from the ice-level close-ups to the top-down view. The camera path (one continuous move) is camAt(t).
import { V, clamp, ease, lerp } from "../../kit/core";
import { DROP, LANE, TAL_BREAK, disX, excFloe, keyed, motX, sm, talX } from "./tl";

export type V3 = [number, number, number];
export type CamK = { p: V3; yaw: number; pitch: number; F: number };
export type Basis = { p: V3; f: V3; r: V3; u: V3; F: number; ox: number; oy: number; yaw: number; pitch: number };
const D = Math.PI / 180;
export const NEAR = 0.06;

export const lookAt = (p: V3, tg: V3, F = 1400): CamK => {
  const dx = tg[0] - p[0], dy = tg[1] - p[1], dz = tg[2] - p[2];
  return { p, yaw: Math.atan2(dx, dz) / D, pitch: Math.atan2(-dy, Math.hypot(dx, dz)) / D, F };
};
export const basis = (c: CamK, shake: V = [0, 0]): Basis => {
  const y = c.yaw * D, pi = c.pitch * D;
  const f: V3 = [Math.sin(y) * Math.cos(pi), -Math.sin(pi), Math.cos(y) * Math.cos(pi)];
  const r: V3 = [Math.cos(y), 0, -Math.sin(y)];
  const u: V3 = [Math.sin(y) * Math.sin(pi), Math.cos(pi), Math.cos(y) * Math.sin(pi)];
  return { p: c.p, f, r, u, F: c.F, ox: 540 + shake[0], oy: 960 + shake[1], yaw: c.yaw, pitch: c.pitch };
};
export const toCam = (B: Basis, P: V3): V3 => {
  const a = P[0] - B.p[0], b = P[1] - B.p[1], c = P[2] - B.p[2];
  return [a * B.r[0] + b * B.r[1] + c * B.r[2], a * B.u[0] + b * B.u[1] + c * B.u[2], a * B.f[0] + b * B.f[1] + c * B.f[2]];
};
export type SP = [number, number, number]; // screen x, y, px per metre at that depth
export const scr = (B: Basis, c: V3): SP => [B.ox + (B.F * c[0]) / c[2], B.oy - (B.F * c[1]) / c[2], B.F / c[2]];
export const proj = (B: Basis, P: V3): SP | null => { const c = toCam(B, P); return c[2] < NEAR ? null : scr(B, c); };
/** a direction at infinity (azimuth deg from +Z toward +X, elevation deg) */
export const projDir = (B: Basis, az: number, el: number): V | null => {
  const d: V3 = [Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), Math.cos(az * D) * Math.cos(el * D)];
  const cz = d[0] * B.f[0] + d[1] * B.f[1] + d[2] * B.f[2];
  if (cz <= 0.02) return null;
  const cx = d[0] * B.r[0] + d[1] * B.r[1] + d[2] * B.r[2], cy = d[0] * B.u[0] + d[1] * B.u[1] + d[2] * B.u[2];
  return [B.ox + (B.F * cx) / cz, B.oy - (B.F * cy) / cz];
};
/** screen y of the horizon (level ground at infinity) */
export const horizonY = (B: Basis) => (B.pitch >= 89.5 ? -1e5 : B.oy - B.F * Math.tan(B.pitch * D));

const f1 = (v: number) => (Math.abs(v) > 1e5 ? (v > 0 ? 1e5 : -1e5) : v).toFixed(1);
/** clip a camera-space polygon against the near plane and a frustum widened by a margin (Sutherland-Hodgman) */
const clipPlane = (cs: V3[], f: (p: V3) => number): V3[] => {
  const out: V3[] = [];
  for (let i = 0; i < cs.length; i++) {
    const a = cs[i], b = cs[(i + 1) % cs.length], fa = f(a), fb = f(b), ina = fa >= 0, inb = fb >= 0;
    if (ina) out.push(a);
    if (ina !== inb) { const u = fa / (fa - fb); out.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]); }
  }
  return out;
};
const clipPoly = (cs: V3[], B: Basis, margin: number): V3[] => {
  const ax = (540 + margin) / B.F, ay = (960 + margin) / B.F;
  let p = clipPlane(cs, (q) => q[2] - NEAR);
  if (p.length < 3) return p;
  p = clipPlane(p, (q) => ax * q[2] - q[0]); if (p.length < 3) return p;
  p = clipPlane(p, (q) => ax * q[2] + q[0]); if (p.length < 3) return p;
  p = clipPlane(p, (q) => ay * q[2] - q[1]); if (p.length < 3) return p;
  return clipPlane(p, (q) => ay * q[2] + q[1]);
};
/** world polygon -> SVG path (clipped to the view, culled when fully off screen); "" when invisible */
export const polyD = (B: Basis, pts: V3[], margin = 200): string => {
  const cs = clipPoly(pts.map((p) => toCam(B, p)), B, Math.max(60, Math.min(margin, 600)));
  if (cs.length < 3) return "";
  const sp = cs.map((c) => scr(B, c));
  return "M" + sp.map((p) => `${f1(p[0])} ${f1(p[1])}`).join("L") + "Z";
};
/** world polyline -> SVG path, split where it passes behind the camera */
export const lineD = (B: Basis, pts: V3[]): string => {
  let d = "", pen = false, prev: V3 | null = null;
  for (const P of pts) {
    const c = toCam(B, P);
    if (prev) {
      const ina = prev[2] >= NEAR, inb = c[2] >= NEAR;
      if (ina && inb) { const s = scr(B, c); d += `${pen ? "L" : "M"}${f1(s[0])} ${f1(s[1])}`; pen = true; }
      else if (ina !== inb) {
        const u = (NEAR - prev[2]) / (c[2] - prev[2]), m: V3 = [lerp(prev[0], c[0], u), lerp(prev[1], c[1], u), NEAR];
        if (ina) { const s = scr(B, m); d += `L${f1(s[0])} ${f1(s[1])}`; pen = false; }
        else { const s0 = scr(B, m), s1 = scr(B, c); d += `M${f1(s0[0])} ${f1(s0[1])}L${f1(s1[0])} ${f1(s1[1])}`; pen = true; }
      } else pen = false;
    } else if (c[2] >= NEAR) { const s = scr(B, c); d += `M${f1(s[0])} ${f1(s[1])}`; pen = true; }
    prev = c;
  }
  return d;
};
export const onScreen = (s: SP | null, m = 120): s is SP => !!s && s[0] > -m && s[0] < 1080 + m && s[1] > -m && s[1] < 1920 + m;

// ================================================================= the camera path
type Shot = { f: number; k: (t: number) => CamK; e?: (u: number) => number };
const fixed = (k: CamK) => () => k;
const angDiff = (a: number, b: number) => { let d = b - a; while (d > 180) d -= 360; while (d < -180) d += 360; return d; };
const mixK = (a: CamK, b: CamK, u: number): CamK => ({
  p: [lerp(a.p[0], b.p[0], u), lerp(a.p[1], b.p[1], u), lerp(a.p[2], b.p[2], u)],
  yaw: a.yaw + angDiff(a.yaw, b.yaw) * u, pitch: lerp(a.pitch, b.pitch, u), F: a.F * Math.pow(b.F / a.F, u),
});
/** follow a moving x with a soft lag (the camera trails by a few frames) */
const lagX = (fx: (t: number) => number, t: number, lag = 4) => (fx(t) + fx(t - lag) + fx(t - 2 * lag)) / 3;

const SHOTS: Shot[] = [
  // 0-45 the hook: ice level, close on the four feet; the crack tears between TALENT and DISCIPLINE
  { f: 0, k: fixed(lookAt([-158.78, 0.36, 5.0], [-158.7, 0.85, 10], 1400)) },
  { f: 30, k: fixed(lookAt([-158.7, 0.5, 4.4], [-158.5, 0.9, 10], 1400)) },
  // 45-75 crane up + back: the four in the middle of the vast lake, the spider web, the shore far away
  { f: 44, k: fixed(lookAt([-158.8, 0.7, 4.0], [-158.6, 0.9, 10], 1400)), e: (u) => u },
  { f: 70, k: fixed(lookAt([-171, 8.5, 0.5], [-157, 0.2, 12.5], 1250)), e: (u) => ease.inOut(u) },
  { f: 79, k: fixed(lookAt([-170.2, 8.0, 1.0], [-156, 0.2, 12.5], 1250)), e: (u) => u },
  // 82-110 swoop down to ice level beside TALENT: the crack chases his heels
  { f: 91, k: (t) => lookAt([talX(t) + 0.2, 0.55, 5.9], [talX(t) - 0.9, 0.75, 10.4], 1300), e: (u) => ease.inOut(u) },
  { f: 108, k: (t) => lookAt([talX(t) + 0.3, 0.5, 6.0], [talX(t) - 0.8, 0.75, 10.4], 1300) },
  // 110-212 whip to MOTIVATION: bouncing, the open lead, the slow-motion jump, the punch-through
  { f: 118, k: (t) => lookAt([lagX(motX, t) + 0.6, 1.05, 8.6], [lagX(motX, t) + 0.6, 0.95, 13.2], 1600), e: (u) => ease.inOut(u) },
  { f: 160, k: (t) => lookAt([lagX(motX, t, 3) + 0.9, 1.0, 8.3], [lagX(motX, t, 3) + 0.9, 0.95, 13.2], 1550) },
  { f: 186, k: (t) => lookAt([lagX(motX, t, 3) + 0.4, 0.85, 8.9], [lagX(motX, t, 3) + 0.4, 0.75, 13.2], 1450) },
  { f: 204, k: fixed(lookAt([-155.6, 0.9, 9.4], [-155.75, 0.4, 13.2], 1450)) },
  // 212-290 EXCUSES from a high angle so the ring reads as a ring; the floe drifts off
  { f: 222, k: fixed(lookAt([-166.5, 3.1, 8.6], [-166.2, 0.55, 11.7], 1400)), e: (u) => ease.inOut(u) },
  { f: 248, k: fixed(lookAt([-166.5, 3.3, 8.4], [-166.2, 0.5, 11.7], 1400)) },
  { f: 286, k: (t) => { const f = excFloe(t); return lookAt([f.x + 0.5, 4.6, 6.6], [f.x - 0.1, 0.4, f.z + 0.2], 1400); } },
  // 290-336 DISCIPLINE belly-crawling, close and low (the slowest one)
  { f: 296, k: (t) => lookAt([disX(t) + 0.2, 0.75, 4.9], [disX(t) + 0.1, 0.25, 9.2], 1400), e: (u) => ease.inOut(u) },
  { f: 334, k: (t) => lookAt([disX(t) + 0.3, 0.72, 5.1], [disX(t) + 0.2, 0.25, 9.2], 1400) },
  // 336-388 TALENT at 20 M turns back to mock; DISCIPLINE a tiny glowing figure far out on the lake behind him
  { f: 342, k: fixed(lookAt([-17.0, 1.25, 8.8], [-24.5, 0.95, 10.0], 1400)), e: (u) => ease.inOut(u) },
  { f: 386, k: fixed(lookAt([-17.2, 1.2, 8.9], [-24.5, 0.95, 10.0], 1400)) },
  // 388-462 the sprint for the shore, low tracking; the slush; he breaks through 5 m out
  { f: 398, k: (t) => lookAt([talX(t) + 0.2, 0.62, 5.6], [talX(t) + 0.9, 0.7, 10], 1400), e: (u) => ease.inOut(u) },
  { f: TAL_BREAK - 2, k: (t) => lookAt([Math.min(talX(t), -5) + 0.2, 0.62, 5.6], [Math.min(talX(t), -5) + 0.9, 0.7, 10], 1400) },
  { f: 456, k: fixed(lookAt([-4.6, 0.7, 6.4], [-5.0, 0.2, 10], 1450)), e: (u) => ease.out(u) },
  // 462-505 the time-lapse: from the shore looking back over the lake, DISCIPLINE crawls in from far away
  { f: 472, k: fixed(lookAt([-1.4, 1.05, 7.0], [-30, 0.2, 10.5], 1500)), e: (u) => ease.inOut(u) },
  { f: 490, k: (t) => lookAt([-1.6, 0.9, 6.9], [lerp(-30, disX(t) - 1, sm(472, 500, t)), 0.2, 9.6], 1500), e: (u) => u },
  // 505-549 the crack races at him and stops at his fingertips (very low, in front of his hands)
  { f: 506, k: fixed(lookAt([-6.8, 1.75, 5.2], [-6.6, 0.05, 8.4], 1250)), e: (u) => ease.inOut(u) },
  { f: 546, k: fixed(lookAt([-6.75, 1.6, 5.5], [-6.55, 0.05, 8.4], 1350)) },
  // 549-600 the silence: a slow push; DISCIPLINE beside TALENT in the water, "HELP."
  { f: 558, k: fixed(lookAt([-6.3, 1.45, 4.9], [-4.9, 0.25, 9.4], 1500)), e: (u) => ease.inOut(u) },
  { f: 599.99, k: fixed(lookAt([-6.1, 1.3, 5.5], [-4.85, 0.25, 9.4], 1650)), e: (u) => u },
  // 600 DROP: hard cut to straight down over the two of them, crane up to the whole lake shattering
  { f: 600, k: fixed({ p: [-4.4, 6.5, 9.4], yaw: 0, pitch: 90, F: 1400 }), e: () => 1 },
  { f: 606, k: fixed({ p: [-4.6, 9.5, 9.4], yaw: 0, pitch: 90, F: 1400 }), e: (u) => ease.out(u) },
  { f: 628, k: fixed({ p: [-40, 150, 10], yaw: 0, pitch: 90, F: 1400 }), e: (u) => ease.inOut(u) },
  // 628-668 down again, onto the bank looking back over the lake: he log-rolls toward us onto the shore
  { f: 646, k: fixed(lookAt([3.6, 1.05, 8.4], [-3.5, 0.15, 8.9], 1400)), e: (u) => ease.inOut(u) },
  { f: 668, k: fixed(lookAt([3.4, 0.95, 8.5], [-3.0, 0.15, 8.9], 1400)) },
  // 668-700 orbit round him (he pivots to face the lake): flat on the bank, the branch, TALENT pulled out
  { f: 682, k: fixed(lookAt([-0.95, 0.95, 13.1], [-0.95, 0.25, 8.9], 1000)), e: (u) => ease.inOut(u) },
  { f: 700, k: fixed(lookAt([-0.7, 0.95, 13.3], [-0.7, 0.3, 8.9], 1030)) },
  // 700-790 the dawn wide from the bank: TALENT shivering, the rope to MOTIVATION, EXCUSES tiny far out
  { f: 716, k: fixed(lookAt([4.6, 0.7, 4.0], [-4.4, 4.2, 10.9], 880)), e: (u) => ease.inOut(u) },
  { f: 788, k: fixed(lookAt([4.4, 0.68, 4.3], [-4.6, 4.0, 10.6], 920)) },
  // 790-860 low on DISCIPLINE by the finish flag in the gold light
  { f: 804, k: fixed(lookAt([-2.2, 0.6, 3.9], [1.2, 1.15, 9.0], 1150)), e: (u) => ease.inOut(u) },
  { f: 858, k: fixed(lookAt([-2.0, 0.6, 4.3], [1.2, 1.2, 9.0], 1220)) },
  // 860-900 the camera sinks to the ice: a new crack tears through (loops to frame 0)
  { f: 870, k: fixed(lookAt([-22, 2.4, 7.5], [-34, 0.6, 12.5], 1400)), e: (u) => ease.in(u) },
  { f: 886, k: fixed(lookAt([-47.4, 0.42, 10.3], [-47.3, 0.8, 14.7], 1400)), e: (u) => ease.out(u) },
  { f: 900, k: fixed(lookAt([-47.4, 0.38, 10.5], [-47.3, 0.8, 14.7], 1400)) },
];
let override: CamK | null = null;
export const setCamOverride = (c: CamK | null) => { override = c; };
export const camAt = (t: number): CamK => {
  if (override) return override;
  if (t <= SHOTS[0].f) return SHOTS[0].k(t);
  for (let i = 1; i < SHOTS.length; i++) {
    const b = SHOTS[i];
    if (t < b.f) {
      const a = SHOTS[i - 1], u = (t - a.f) / (b.f - a.f);
      return mixK(a.k(t), b.k(t), (b.e ?? ease.inOut)(clamp(u)));
    }
  }
  return SHOTS[SHOTS.length - 1].k(t);
};
/** the film's ONE camera shake: the drop (mild, short) */
export const shakeAt = (t: number): V => {
  const u = (t - DROP) / 20;
  if (u < 0 || u > 1) return [0, 0];
  const a = 12 * (1 - u) * (1 - u);
  return [Math.sin(t * 2.9) * a, Math.cos(t * 3.7) * a * 0.7];
};
export const basisAt = (t: number, cam?: CamK) => basis(cam ?? camAt(t), cam ? [0, 0] : shakeAt(t));
export { LANE, keyed };
