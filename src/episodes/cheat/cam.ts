// A real pinhole camera on the cliff (3-D world in metres -> the 1080x1920 frame), the same maths as the ice film:
// position, yaw (0 = looking +Z = at the wall, + = turning toward +X), pitch (+ = looking down), focal length F in px.
// Every world drawing goes through proj / polyD / lineD so the wall, the abyss, the summit and the figures foreshorten
// correctly from the POV close-ups to the wides. The camera path is camAt(t) (shots.ts holds the keys).
import { V, lerp } from "../../kit/core";

export type V3 = [number, number, number];
export type CamK = { p: V3; yaw: number; pitch: number; F: number; roll?: number };
export type Basis = { p: V3; f: V3; r: V3; u: V3; F: number; ox: number; oy: number; yaw: number; pitch: number };
const D = Math.PI / 180;
export const NEAR = 0.03;

export const lookAt = (p: V3, tg: V3, F = 1400, roll = 0): CamK => {
  const dx = tg[0] - p[0], dy = tg[1] - p[1], dz = tg[2] - p[2];
  return { p, yaw: Math.atan2(dx, dz) / D, pitch: Math.atan2(-dy, Math.hypot(dx, dz)) / D, F, roll };
};
export const basis = (c: CamK, off: V = [0, 0]): Basis => {
  const y = c.yaw * D, pi = c.pitch * D;
  const f: V3 = [Math.sin(y) * Math.cos(pi), -Math.sin(pi), Math.cos(y) * Math.cos(pi)];
  let r: V3 = [Math.cos(y), 0, -Math.sin(y)];
  let u: V3 = [Math.sin(y) * Math.sin(pi), Math.cos(pi), Math.cos(y) * Math.sin(pi)];
  if (c.roll) {
    const a = c.roll * D, ca = Math.cos(a), sa = Math.sin(a);
    const r2: V3 = [r[0] * ca + u[0] * sa, r[1] * ca + u[1] * sa, r[2] * ca + u[2] * sa];
    const u2: V3 = [u[0] * ca - r[0] * sa, u[1] * ca - r[1] * sa, u[2] * ca - r[2] * sa];
    r = r2; u = u2;
  }
  return { p: c.p, f, r, u, F: c.F, ox: 540 + off[0], oy: 960 + off[1], yaw: c.yaw, pitch: c.pitch };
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
/** the screen point a world direction vanishes to (null when behind) */
export const vanish = (B: Basis, d: V3): V | null => {
  const cz = d[0] * B.f[0] + d[1] * B.f[1] + d[2] * B.f[2];
  if (cz <= 0.01) return null;
  const cx = d[0] * B.r[0] + d[1] * B.r[1] + d[2] * B.r[2], cy = d[0] * B.u[0] + d[1] * B.u[1] + d[2] * B.u[2];
  return [B.ox + (B.F * cx) / cz, B.oy - (B.F * cy) / cz];
};
/** where the ray through screen point (sx, sy) meets the plane z = z0 (null when it never does in front) */
export const rayZ = (B: Basis, sx: number, sy: number, z0 = 0): V3 | null => {
  const cx = (sx - B.ox) / B.F, cy = -(sy - B.oy) / B.F;
  const d: V3 = [B.r[0] * cx + B.u[0] * cy + B.f[0], B.r[1] * cx + B.u[1] * cy + B.f[1], B.r[2] * cx + B.u[2] * cy + B.f[2]];
  if (Math.abs(d[2]) < 1e-6) return null;
  const k = (z0 - B.p[2]) / d[2];
  if (k <= 0) return null;
  return [B.p[0] + d[0] * k, B.p[1] + d[1] * k, z0];
};
/** where the ray through a screen point meets the horizontal plane y = y0 */
export const rayY = (B: Basis, sx: number, sy: number, y0: number): V3 | null => {
  const cx = (sx - B.ox) / B.F, cy = -(sy - B.oy) / B.F;
  const d: V3 = [B.r[0] * cx + B.u[0] * cy + B.f[0], B.r[1] * cx + B.u[1] * cy + B.f[1], B.r[2] * cx + B.u[2] * cy + B.f[2]];
  if (Math.abs(d[1]) < 1e-6) return null;
  const k = (y0 - B.p[1]) / d[1];
  if (k <= 0) return null;
  return [B.p[0] + d[0] * k, y0, B.p[2] + d[2] * k];
};

export const f1 = (v: number) => (Math.abs(v) > 1e5 ? (v > 0 ? 1e5 : -1e5) : v).toFixed(1);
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
/** world polygon -> SVG path (clipped to the view); "" when invisible */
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
export const onScreen = (s: SP | null | V, m = 120): boolean => !!s && s[0] > -m && s[0] < 1080 + m && s[1] > -m && s[1] < 1920 + m;

export const mixK = (a: CamK, b: CamK, u: number): CamK => {
  let dy = b.yaw - a.yaw; while (dy > 180) dy -= 360; while (dy < -180) dy += 360;
  return {
    p: [lerp(a.p[0], b.p[0], u), lerp(a.p[1], b.p[1], u), lerp(a.p[2], b.p[2], u)],
    yaw: a.yaw + dy * u, pitch: lerp(a.pitch, b.pitch, u), F: a.F * Math.pow(b.F / a.F, u), roll: lerp(a.roll ?? 0, b.roll ?? 0, u),
  };
};
export const horizonDir = projDir;
/** screen y of elevation `el` (deg) straight ahead of the camera (clamped far off screen when behind) */
export const horizonless = (B: Basis, el: number): number => {
  const p = projDir(B, B.yaw, el);
  if (p) return p[1];
  return el > -B.pitch ? -8000 : 8000;
};
