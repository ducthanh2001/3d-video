// The frozen lake: clear black ice that reflects the blue-hour sky at grazing angles and shows the deep water when seen
// steeply (a real Fresnel gradient), with frozen air bubbles, inner veins, powder snow patches and blowing snow; grey
// opaque slush near the shore. Cracks are trees of segments on the ice plane that grow from a point with fast tips,
// white fracture planes, dark water cores and jumping ice chips; holes have jagged edges, an ice-thickness wall, dark
// water, floating shards and ripples; EXCUSES' ring floe drifts and rotates; at the drop the whole lake shatters into
// Voronoi floes spreading out from TALENT's hole.
import React from "react";
import { clamp, ease, hash, lerp } from "../../kit/core";
import { Basis, NEAR, SP, V3, horizonY, lineD, onScreen, polyD, proj, projDir, toCam } from "./cam";
import {
  BANK_Y, DROP, EXC_C, FLOE_GO, LANE, MOT_BREAK, MOT_EDGE, MOT_LAND, MOT_LAND_X, RING_A, RING_B, SLUSH_X, TAL_BREAK,
  dawn, disX, dq, excFloe, lapse, mix, sm, talX,
} from "./tl";

type V2 = [number, number]; // a point on the ice plane: [X, Z]
const P3 = (p: V2, y = 0.002): V3 => [p[0], y, p[1]];
const H = (i: number) => hash(i);
const D2R = Math.PI / 180;

// ================================================================= colours
/** the ice seen at `a` degrees below the horizon (Fresnel: sky reflection at grazing angles, deep water when steep) */
const ICE_STOPS: [number, string, string][] = [
  [0.0, "#b8c6d6", "#f1cf9c"],
  [1.2, "#93a7bc", "#d6b48e"],
  [3.5, "#5f7891", "#8f8a86"],
  [9, "#36506a", "#4c5866"],
  [20, "#203348", "#2a3746"],
  [45, "#15243a", "#1b2838"],
  [90, "#0e1a2b", "#131e2c"],
];
export const iceCol = (a: number, dw: number) => {
  a = clamp(a, 0, 90);
  let i = 0;
  while (i < ICE_STOPS.length - 2 && a > ICE_STOPS[i + 1][0]) i++;
  const A = ICE_STOPS[i], B = ICE_STOPS[i + 1], u = clamp((a - A[0]) / (B[0] - A[0]));
  return mix(mix(A[1], B[1], u), mix(A[2], B[2], u), dw);
};
/** degrees below the horizon of a screen row */
const rowAngle = (B: Basis, y: number) => Math.atan((y - B.oy) / B.F) / D2R + B.pitch;
export const WATER = "#050e17";

// ================================================================= the plane base + far reflections
export const IcePlane: React.FC<{ B: Basis; t: number }> = ({ B, t }) => {
  const hy = horizonY(B), dw = dawn(t), dark = lapse(t) * 0.12;
  const top = Math.max(-10, hy);
  if (top > 1930) return null;
  const stops: React.ReactNode[] = [];
  const y1 = 1920;
  if (B.pitch < 75) {
    const ang = [0, 0.4, 1.2, 2.4, 3.5, 6, 9, 14, 20, 30, 45, 70, 90];
    for (const a of ang) {
      const ay = a - B.pitch;
      if (ay <= -89 || ay >= 89) continue;
      const y = B.oy + B.F * Math.tan(ay * D2R);
      const off = (y - top) / (y1 - top);
      if (off < -0.2 || off > 1.2) continue;
      stops.push(<stop key={a} offset={clamp(off)} stopColor={mix(iceCol(a, dw), "#000000", dark)} />);
    }
  }
  const flat = mix(iceCol(Math.min(90, rowAngle(B, 960)), dw), "#000000", dark);
  const moon = projDir(B, -38, 24), sun = projDir(B, -78, 3);
  return (
    <g>
      <defs>
        <linearGradient id="ic-base" gradientUnits="userSpaceOnUse" x1={0} y1={top} x2={0} y2={y1}>
          {stops.length > 1 ? stops : [<stop key="a" offset={0} stopColor={flat} />, <stop key="b" offset={1} stopColor={mix(flat, "#000000", 0.25)} />]}
        </linearGradient>
        <radialGradient id="ic-td" cx="50%" cy="50%" r="70%"><stop offset="0" stopColor={flat} /><stop offset="1" stopColor={mix(flat, "#000000", 0.35)} /></radialGradient>
      </defs>
      <rect x={-20} y={top} width={1120} height={1940 - top} fill={B.pitch >= 75 ? "url(#ic-td)" : "url(#ic-base)"} />
      {/* the moon's soft glossy streak down the ice */}
      {moon && B.pitch < 40 && hy > -200 && hy < 1900 && (
        <rect x={moon[0] - 70} y={hy} width={140} height={Math.min(900, 1920 - hy)} fill="url(#ic-moonstreak)" opacity={0.55 * (1 - dw)} filter="url(#yc-b16)" />
      )}
      {sun && B.pitch < 40 && hy > -200 && hy < 1900 && dw > 0.02 && (
        <rect x={sun[0] - 120} y={hy} width={240} height={Math.min(1100, 1920 - hy)} fill="url(#ic-sunstreak)" opacity={0.8 * dw} filter="url(#yc-b16)" />
      )}
    </g>
  );
};
export const IceDefs: React.FC = () => (
  <>
    <linearGradient id="ic-moonstreak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e6f0ff" stopOpacity={0.55} /><stop offset="0.35" stopColor="#c8d8ee" stopOpacity={0.18} /><stop offset="1" stopColor="#c8d8ee" stopOpacity={0} /></linearGradient>
    <linearGradient id="ic-sunstreak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd890" stopOpacity={0.9} /><stop offset="0.3" stopColor="#ffbf6a" stopOpacity={0.35} /><stop offset="1" stopColor="#ffbf6a" stopOpacity={0} /></linearGradient>
    <radialGradient id="ic-waterhl" cx="50%" cy="20%" r="80%"><stop offset="0" stopColor="#3a5a78" stopOpacity={0.7} /><stop offset="1" stopColor="#3a5a78" stopOpacity={0} /></radialGradient>
    <radialGradient id="ic-bub" cx="40%" cy="35%" r="60%"><stop offset="0" stopColor="#ffffff" stopOpacity={0.95} /><stop offset="0.7" stopColor="#dbe9f5" stopOpacity={0.55} /><stop offset="1" stopColor="#b9cfe2" stopOpacity={0.25} /></radialGradient>
  </>
);

// ================================================================= features (level-of-detail cells, deterministic)
type Lvl = { size: number; range: number; seed: number };
const LV_FINE: Lvl = { size: 0.9, range: 7.5, seed: 11 };
const LV_MID: Lvl = { size: 3.2, range: 34, seed: 23 };
const LV_COARSE: Lvl = { size: 14, range: 280, seed: 37 };
const cellsFor = (B: Basis, L: Lvl) => {
  const fh: V2 = [B.f[0], B.f[2]], n = Math.hypot(fh[0], fh[1]) || 1;
  const ahead = B.pitch > 70 ? 0 : L.range * 0.55;
  const cx = B.p[0] + (fh[0] / n) * ahead, cz = B.p[2] + (fh[1] / n) * ahead;
  // a top-down camera sees a box proportional to its height
  const R = B.pitch > 70 ? Math.min(L.range * 1.4, (B.p[1] * 1100) / B.F + L.size) : L.range;
  const i0 = Math.floor((cx - R) / L.size), i1 = Math.ceil((cx + R) / L.size), j0 = Math.floor((cz - R) / L.size), j1 = Math.ceil((cz + R) / L.size);
  const out: [number, number][] = [];
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) out.push([i, j]);
  return out;
};
const hc = (i: number, j: number, s: number, k: number) => hash(i * 127.13 + j * 311.71 + s * 17.3 + k * 5.13);
const blob = (c: V2, r: number, sx: number, n: number, seed: number, rot = 0): V2[] =>
  Array.from({ length: n }, (_, q) => {
    const a = (q / n) * Math.PI * 2, rr = r * (0.5 + 0.7 * H(seed + q * 1.73) * (0.6 + 0.4 * H(seed * 2.3 + q)));
    const x = Math.cos(a) * rr * sx, z = Math.sin(a) * rr;
    return [c[0] + x * Math.cos(rot) - z * Math.sin(rot), c[1] + x * Math.sin(rot) + z * Math.cos(rot)];
  });
const toD = (B: Basis, pts: V2[], y = 0.002) => polyD(B, pts.map((p) => P3(p, y)));

export const IceFeatures: React.FC<{ B: Basis; t: number; broken: number }> = ({ B, t, broken }) => {
  const snow: string[] = [], snowLo: string[] = [], veins: React.ReactNode[] = [], bubbles: React.ReactNode[] = [], wisps: React.ReactNode[] = [], slush: string[] = [], wet: string[] = [];
  const dw = dawn(t), snowC = mix("#c9d7e6", "#ffe2bd", dw * 0.8);
  const fh: V2 = [B.f[0], B.f[2]], fn = Math.hypot(fh[0], fh[1]) || 1, fwdH: V3 = [fh[0] / fn, 0, fh[1] / fn];
  // coarse: wind-packed powder drifts + old refrozen cracks
  for (const [i, j] of cellsFor(B, LV_COARSE)) {
    const S = LV_COARSE.size, x0 = i * S, z0 = j * S;
    if (x0 > 0) continue;
    for (let k = 0; k < 2; k++) {
      if (hc(i, j, 37, k) > 0.62) continue;
      const c: V2 = [x0 + S * hc(i, j, 38, k), z0 + S * hc(i, j, 39, k)];
      if (c[0] > -2) continue;
      const r = 2.5 + 6 * hc(i, j, 40, k);
      const s = proj(B, P3(c));
      if (!onScreen(s, 600) || s[2] * r < 2 || s[2] > 60) continue;
      const d = toD(B, blob(c, r, 2.1, 14, i * 9 + j * 31 + k, 0.15 * (hc(i, j, 41, k) - 0.5)));
      if (d) (hc(i, j, 42, k) > 0.5 ? snow : snowLo).push(d);
    }
    if (hc(i, j, 43, 0) < 0.22) {
      const c: V2 = [x0 + S * hc(i, j, 44, 0), z0 + S * hc(i, j, 45, 0)], a = hc(i, j, 46, 0) * Math.PI, L = 8 + 16 * hc(i, j, 47, 0);
      const pts: V3[] = [];
      for (let q = 0; q <= 6; q++) { const u = q / 6 - 0.5; pts.push(P3([c[0] + Math.cos(a) * L * u + (H(i * 7 + j + q) - 0.5) * 1.2, c[1] + Math.sin(a) * L * u + (H(i + j * 7 + q) - 0.5) * 1.2])); }
      if (pts.every((p) => p[0] < -1)) { const d = lineD(B, pts); if (d) veins.push(<path key={`ov${i}_${j}`} d={d} stroke="#dfeaf5" strokeWidth={1.1} opacity={0.18} fill="none" />); }
    }
  }
  // mid: small snow patches, inner veins, blowing snow
  const wind = 0.05;
  for (const [i, j] of cellsFor(B, LV_MID)) {
    const S = LV_MID.size, x0 = i * S, z0 = j * S;
    if (x0 > 0.5) continue;
    if (hc(i, j, 23, 0) < 0.5) {
      const c: V2 = [x0 + S * hc(i, j, 24, 0), z0 + S * hc(i, j, 25, 0)], r = 0.3 + 0.9 * hc(i, j, 26, 0);
      if (c[0] < -0.6) {
        const s = proj(B, P3(c));
        if (onScreen(s, 300) && s[2] * r > 1.5 && (s[2] < 500 || c[0] > SLUSH_X)) { const d = toD(B, blob(c, r, 1.7, 12, i * 13 + j * 7)); if (d) (c[0] > SLUSH_X ? slush : snow).push(d); }
      }
    }
    if (hc(i, j, 27, 0) < 0.42) {
      const c: V2 = [x0 + S * hc(i, j, 28, 0), z0 + S * hc(i, j, 29, 0)], a = hc(i, j, 30, 0) * Math.PI * 2, L = 1.4 + 2.4 * hc(i, j, 31, 0);
      if (c[0] < SLUSH_X) {
        const s = proj(B, P3(c));
        if (onScreen(s, 200) && s[2] > 6) {
          const pts: V3[] = [];
          for (let q = 0; q <= 4; q++) { const u = q / 4 - 0.5; pts.push(P3([c[0] + Math.cos(a) * L * u + (H(i * 3 + j * 5 + q) - 0.5) * 0.35, c[1] + Math.sin(a) * L * u + (H(i * 5 + j * 3 + q) - 0.5) * 0.35], -0.01)); }
          const d = lineD(B, pts);
          if (d) veins.push(<path key={`v${i}_${j}`} d={d} stroke="#e8f2fb" strokeWidth={clamp(s[2] * 0.006, 0.6, 2.2)} opacity={0.32} fill="none" />);
        }
      }
    }
    // blowing snow: thin streaks sliding downwind (+X) just above the ice, wrapping inside their cell
    for (let k = 0; k < 2; k++) {
      if (hc(i, j, 32, k) > 0.55) continue;
      const ph = hc(i, j, 33, k), u = (((ph * S + wind * t * (0.7 + 0.6 * hc(i, j, 34, k))) % S) + S) % S;
      const c: V2 = [x0 + u, z0 + S * hc(i, j, 35, k)];
      if (c[0] > 0) continue;
      const y = 0.03 + 0.12 * hc(i, j, 36, k), L = 0.5 + 0.9 * hc(i, j, 37, k);
      const a = proj(B, [c[0], y, c[1]]), b = proj(B, [c[0] + L, y + 0.02, c[1] + 0.05]);
      if (!a || !b || !onScreen(a, 100) || a[2] < 10) continue;
      const fade = Math.sin(Math.PI * (u / S)) * 0.4;
      wisps.push(<line key={`w${i}_${j}_${k}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#eef4fa" strokeWidth={clamp(a[2] * 0.02, 0.8, 7)} strokeLinecap="round" opacity={fade} />);
    }
  }
  // fine: frozen air bubbles (stacked white discs under the surface), grains, slush pocks
  for (const [i, j] of cellsFor(B, LV_FINE)) {
    const S = LV_FINE.size, x0 = i * S, z0 = j * S;
    if (x0 > 0.2) continue;
    const isSlush = x0 > SLUSH_X;
    if (hc(i, j, 11, 0) < (isSlush ? 0.7 : 0.4)) {
      const c: V2 = [x0 + S * hc(i, j, 12, 0), z0 + S * hc(i, j, 13, 0)];
      const s0 = proj(B, P3(c, -0.03));
      if (!onScreen(s0, 60) || s0[2] < 60) continue;
      if (isSlush) {
        // wet dark pocks and grey lumps in the slush
        const d = toD(B, blob(c, 0.05 + 0.12 * hc(i, j, 14, 0), 1.3, 7, i * 5 + j * 3));
        if (d) wet.push(d);
        continue;
      }
      const n = 3 + Math.floor(5 * hc(i, j, 15, 0)), dir = hc(i, j, 16, 0) * Math.PI * 2;
      for (let q = 0; q < n; q++) {
        const r = 0.012 + 0.035 * H(i * 31 + j * 17 + q * 3.1) ** 1.5;
        const p: V2 = [c[0] + Math.cos(dir) * q * 0.035 + (H(i + q * 9) - 0.5) * 0.03, c[1] + Math.sin(dir) * q * 0.035];
        const yy = -0.02 - q * 0.012;
        const s = proj(B, P3(p, yy)), s2 = proj(B, [p[0] + fwdH[0] * r, yy, p[1] + fwdH[2] * r]);
        if (!s || !s2) continue;
        const rx = r * s[2], ry = Math.max(0.6, Math.abs(s2[1] - s[1]));
        if (rx < 0.8) continue;
        bubbles.push(<ellipse key={`b${i}_${j}_${q}`} cx={s[0]} cy={s[1]} rx={rx} ry={Math.min(rx, ry)} fill="url(#ic-bub)" stroke="#ffffff" strokeWidth={Math.min(1.4, rx * 0.12)} strokeOpacity={0.7} opacity={0.75} />);
      }
    }
  }
  // slush bands near the shore: the ice turns grey and opaque
  const bandD = (xa: number, xb: number) => polyD(B, [[xa, 0.003, -300], [xb, 0.003, -300], [xb, 0.003, 500], [xa, 0.003, 500]], 4000);
  const slushC = mix("#8d979f", "#c9b9a6", dw * 0.6);
  return (
    <g>
      <g fill={snowC} filter={B.pitch > 70 ? "url(#yc-b4)" : "url(#yc-b6)"} opacity={B.pitch > 70 ? 0.6 : 1}>
        {snowLo.map((d, i) => <path key={`sl${i}`} d={d} opacity={0.16} />)}
        {snow.map((d, i) => <path key={`s${i}`} d={d} opacity={0.3} />)}
      </g>
      {veins}
      {bubbles}
      {broken < 1 && (
        <g>
          {Array.from({ length: 12 }, (_, i) => { const x0 = lerp(SLUSH_X, 0, i / 12), x1 = i === 11 ? 0.6 : lerp(SLUSH_X, 0, (i + 1) / 12); return <path key={`sb${i}`} d={bandD(x0, x1)} fill={slushC} opacity={0.1 + 0.55 * ((i + 0.5) / 12) ** 1.3} />; })}
          {slush.map((d, i) => <path key={`su${i}`} d={d} fill="#c5ccd2" opacity={0.5} />)}
          {wet.map((d, i) => <path key={`we${i}`} d={d} fill={hash(i) > 0.5 ? "#4d5862" : "#cfd5da"} opacity={0.55} />)}
        </g>
      )}
      {wisps}
    </g>
  );
};

// ================================================================= cracks
export type Seg = { a: V2; b: V2; t0: number; t1: number; w: number; d: number };
type CrackOpt = {
  seed: number; o: V2; dir: number; len: number; t0: number; dur: number;
  /** progress curve of the tip over [t0, t0 + dur]: distance fraction at time fraction (default fast start, slows) */
  prog?: (u: number) => number;
  seg?: number; jag?: number; branch?: number; depth?: number; w?: number; aim?: V2;
};
const invProg = (prog: (u: number) => number, x: number) => { let lo = 0, hi = 1; for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (prog(m) < x) lo = m; else hi = m; } return (lo + hi) / 2; };
export const genCrack = (o: CrackOpt, out: Seg[] = [], depth = 0): Seg[] => {
  const prog = o.prog ?? ((u: number) => 1 - Math.pow(1 - u, 1.6));
  const segL = o.seg ?? 0.45, jag = o.jag ?? 22, br = o.branch ?? 0.22, maxD = o.depth ?? 2, w = o.w ?? 0.012;
  let p: V2 = o.o, dir = o.dir, dist = 0, k = 0;
  const tOf = (d: number) => o.t0 + o.dur * invProg(prog, clamp(d / o.len));
  while (dist < o.len - 1e-6) {
    const h = (q: number) => hash(o.seed * 91.7 + k * 13.3 + q * 7.1 + depth * 101);
    let L = segL * (0.55 + 0.9 * h(1));
    if (dist + L > o.len) L = o.len - dist;
    if (o.aim) { const ad = Math.atan2(o.aim[1] - p[1], o.aim[0] - p[0]) / D2R; let df = ad - dir; while (df > 180) df -= 360; while (df < -180) df += 360; dir += df * 0.35; }
    dir += (h(2) - 0.5) * 2 * jag;
    const q: V2 = [p[0] + Math.cos(dir * D2R) * L, p[1] + Math.sin(dir * D2R) * L];
    out.push({ a: p, b: q, t0: tOf(dist), t1: tOf(dist + L), w: w * (1 - 0.35 * (dist / o.len)), d: depth });
    if (depth < maxD && h(3) < br && dist > segL) {
      const side = h(4) < 0.5 ? -1 : 1, rem = o.len - dist;
      genCrack({ ...o, aim: undefined, seed: o.seed * 3.7 + k * 1.3 + 0.5, o: q, dir: dir + side * (24 + 38 * h(5)), len: Math.max(0.3, rem * (0.22 + 0.4 * h(6))), t0: tOf(dist + L), dur: o.dur * 0.55 * (0.6 + 0.5 * h(7)), w: w * 0.62, prog: undefined }, out, depth + 1);
    }
    p = q; dist += L; k++;
  }
  return out;
};
/** a crack running round a centre (EXCUSES' ring): two tips from angle a0 meeting on the far side */
const genRing = (c: V2, r: number, a0: number, t0: number, t1: number, seed: number): Seg[] => {
  const out: Seg[] = [], n = 36;
  const pt = (k: number): V2 => { const a = (a0 + (k / n) * 360) * D2R, rr = r * (1 + 0.06 * (hash(seed + k * 1.7) - 0.5)); return [c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr]; };
  for (let k = 0; k < n / 2; k++) {
    const u0 = (k / (n / 2)), u1 = ((k + 1) / (n / 2)), tt0 = lerp(t0, t1, ease.inOut(u0)), tt1 = lerp(t0, t1, ease.inOut(u1));
    out.push({ a: pt(k), b: pt(k + 1), t0: tt0, t1: tt1, w: 0.026, d: 0 });
    out.push({ a: pt(n - k), b: pt(n - k - 1), t0: tt0, t1: tt1, w: 0.026, d: 0 });
  }
  return out;
};

// ---- the film's cracks
const C0: V2 = [-158.72, 9.5]; // between TALENT's and DISCIPLINE's feet
const tearSlow = (u: number) => 1 - Math.pow(1 - u, 2.2);
export const CRACKS: { segs: Seg[]; open?: (t: number) => number; hide?: (t: number) => boolean }[] = [];
{
  // frame 0: the tear between the feet, already running (it started 4 frames before the first frame)
  const tear: Seg[] = [];
  genCrack({ seed: 1, o: C0, dir: 90, len: 30, t0: -5, dur: 30, prog: tearSlow, seg: 0.38, jag: 12, branch: 0.25, depth: 2, w: 0.02 }, tear);
  genCrack({ seed: 2, o: C0, dir: -90, len: 6.5, t0: -5, dur: 8, prog: tearSlow, seg: 0.3, jag: 9, branch: 0.35, depth: 1, w: 0.02 }, tear);
  CRACKS.push({ segs: tear, open: (t) => 0.4 * sm(96, 124, t) });
  // 40-80: the spider web radiating from the tear
  const web: Seg[] = [];
  for (let k = 0; k < 9; k++) {
    const a = k * 40 + 14 * hash(k * 3.3), L = 3.5 + 4.5 * hash(k * 5.1);
    genCrack({ seed: 10 + k, o: [C0[0] + 0.2 * Math.cos(a * D2R), C0[1] + 0.2 * Math.sin(a * D2R)], dir: a, len: L, t0: 40 + 6 * hash(k * 7.7), dur: 22 + 12 * hash(k), seg: 0.6, jag: 15, branch: 0.18, depth: 1, w: 0.011 }, web);
  }
  // concentric connecting arcs (the web)
  for (let ring = 0; ring < 3; ring++) {
    const r = 1.8 + ring * 2.2;
    for (let k = 0; k < 9; k++) {
      if (hash(ring * 11 + k) < 0.35) continue;
      const a0 = k * 40 + 6, a1 = a0 + 34;
      const pts: V2[] = [];
      for (let q = 0; q <= 4; q++) { const a = lerp(a0, a1, q / 4) * D2R, rr = r * (1 + 0.12 * (hash(ring * 5 + k * 3 + q) - 0.5)); pts.push([C0[0] + Math.cos(a) * rr, C0[1] + Math.sin(a) * rr]); }
      const s0 = 54 + ring * 7 + 6 * hash(k + ring);
      for (let q = 0; q < 4; q++) web.push({ a: pts[q], b: pts[q + 1], t0: s0 + q * 1.5, t1: s0 + q * 1.5 + 1.5, w: 0.008, d: 1 });
    }
  }
  CRACKS.push({ segs: web });
}
// TALENT's chase: the crack runs along his line, its tip at his heels, a star under every footfall
export const CHASE: Seg[] = (() => {
  const out: Seg[] = [], z = LANE.tal + 0.18;
  const lag = (t: number) => lerp(2.6, 0.5, sm(76, 100, t)) + 1.6 * sm(104, 122, t);
  const tipX = (t: number) => talX(t) - lag(t);
  let prev: V2 = [tipX(74), z], pt = 74;
  for (let f = 75; f <= 124; f += 1) {
    const x = tipX(f), q: V2 = [x, z + 0.1 * Math.sin(x * 2.3) + 0.06 * (hash(f * 1.3) - 0.5)];
    out.push({ a: prev, b: q, t0: pt, t1: f, w: 0.014, d: 0 });
    // a short star where his foot struck (every ~5 frames)
    if (f % 5 === 0) for (let s = 0; s < 3; s++) { const a = (s * 120 + 50 * hash(f + s)) * D2R, L = 0.25 + 0.35 * hash(f * 3 + s); out.push({ a: q, b: [q[0] + Math.cos(a) * L, q[1] + Math.sin(a) * L * 0.8], t0: f, t1: f + 2, w: 0.008, d: 1 }); }
    prev = q; pt = f;
  }
  return out;
})();
CRACKS.push({ segs: CHASE });
// MOTIVATION's landing star, then the hole
const MOT_C: V2 = [MOT_LAND_X + 0.12, LANE.mot];
{ const s: Seg[] = []; for (let k = 0; k < 7; k++) genCrack({ seed: 200 + k, o: MOT_C, dir: k * 51 + 20 * hash(k), len: 1.4 + 1.6 * hash(k * 3), t0: MOT_LAND, dur: 5, seg: 0.3, jag: 18, branch: 0.25, depth: 1, w: 0.012 }, s); CRACKS.push({ segs: s }); }
// EXCUSES' ring
export const RING_R = 1.55;
CRACKS.push({ segs: genRing([EXC_C.x, EXC_C.z], RING_R, 200, RING_A, RING_B, 300), hide: (t) => t > FLOE_GO + 2 });
{ const s: Seg[] = []; for (let k = 0; k < 3; k++) genCrack({ seed: 310 + k, o: [EXC_C.x - 2.6 + k * 1.2, EXC_C.z - 3.0], dir: 70 + k * 15, len: 1.5, t0: RING_A - 8 + k * 5, dur: 10, seg: 0.3, w: 0.008 }, s); CRACKS.push({ segs: s }); }
// DISCIPLINE's crawl: hairline cracks that spread under him and hold (spreading his weight)
{
  const s: Seg[] = [];
  for (let k = 0; k < 10; k++) { const t0 = 300 + k * 9, x = -158.8 + 0.65 * ((t0 - 82) / 20) + 0.6; genCrack({ seed: 400 + k, o: [x, LANE.dis + (hash(k) - 0.5) * 1.2], dir: k * 67, len: 0.6 + 0.8 * hash(k * 2), t0, dur: 14, seg: 0.25, jag: 25, branch: 0.3, depth: 1, w: 0.006 }, s); }
  CRACKS.push({ segs: s });
}
// TALENT breaks through 5 m out: the star then the hole
export const TAL_C: V2 = [-5.0, LANE.tal];
{ const s: Seg[] = []; for (let k = 0; k < 8; k++) genCrack({ seed: 500 + k, o: TAL_C, dir: k * 45 + 18 * hash(k), len: 0.9 + 1.1 * hash(k * 5), t0: TAL_BREAK - 5, dur: 7, seg: 0.3, jag: 20, branch: 0.3, depth: 1, w: 0.013 }, s); CRACKS.push({ segs: s, open: (t) => 0.5 * sm(440, 470, t) }); }
// the crack that races at DISCIPLINE and stops at his fingertips
export const ATTACK_T0 = 506, ATTACK_T1 = 533;
export const ATTACK: Seg[] = genCrack({ seed: 600, o: [-0.7, 8.9], dir: 185, len: 5.3, t0: ATTACK_T0, dur: ATTACK_T1 - ATTACK_T0, prog: (u) => 1 - Math.pow(1 - u, 2.6), seg: 0.35, jag: 12, branch: 0.32, depth: 2, aim: [-5.95, 8.3], w: 0.03 });
CRACKS.push({ segs: ATTACK, open: (t) => 0.35 * sm(507, 520, t) + 0.65 * sm(520, 549, t) });
// the silence: slow creaks
{ const s: Seg[] = []; for (let k = 0; k < 5; k++) genCrack({ seed: 700 + k, o: [-6.8 + k * 0.9, 8.0 + (k % 2) * 2.4], dir: 30 + k * 70, len: 1.6 + hash(k) * 1.4, t0: 551 + k * 9, dur: 40, prog: (u) => u, seg: 0.25, jag: 22, branch: 0.2, depth: 1, w: 0.007 }, s); CRACKS.push({ segs: s, hide: (t) => t >= DROP }); }
// the loop: a fresh crack tears across the ice at ice level (matches frame 0)
export const LOOP_C: V2 = [-47.3, 14.7];
{ const s: Seg[] = []; genCrack({ seed: 900, o: LOOP_C, dir: 92, len: 2.5, t0: 878, dur: 26, prog: tearSlow, seg: 0.38, jag: 14, branch: 0.25, depth: 2, w: 0.016 }, s); genCrack({ seed: 901, o: LOOP_C, dir: -88, len: 2.2, t0: 878, dur: 20, prog: tearSlow, seg: 0.32, jag: 16, branch: 0.3, depth: 1, w: 0.016 }, s); CRACKS.push({ segs: s }); }

const wq = (v: number) => Math.round(v * 2) / 2;
export const LOOP_IDX = () => CRACKS.length - 1;
export const Cracks: React.FC<{ B: Basis; t: number; only?: number }> = ({ B, t, only }) => {
  const layers: Record<string, Map<number, string>> = { stain: new Map(), glow: new Map(), core: new Map(), hair: new Map() };
  const add = (L: string, w: number, d: string) => { const m = layers[L], k = wq(w); m.set(k, (m.get(k) ?? "") + d); };
  const tips: React.ReactNode[] = [], chips: React.ReactNode[] = [];
  CRACKS.forEach((cr, ci) => {
    if (cr.hide?.(t)) return;
    if (only !== undefined ? ci !== only : ci === CRACKS.length - 1) return;
    const open = cr.open ? cr.open(t) : 0;
    cr.segs.forEach((s, si) => {
      if (t < s.t0) return;
      const u = s.t1 <= s.t0 ? 1 : clamp((t - s.t0) / (s.t1 - s.t0));
      const e: V2 = [lerp(s.a[0], s.b[0], u), lerp(s.a[1], s.b[1], u)];
      const pa = proj(B, P3(s.a)), pb = proj(B, P3(e));
      if (!pa || !pb) return;
      if ((pa[0] < -50 && pb[0] < -50) || (pa[0] > 1130 && pb[0] > 1130) || (pa[1] > 1970 && pb[1] > 1970) || (pa[1] < -50 && pb[1] < -50)) return;
      const k = (pa[2] + pb[2]) / 2, d = `M${pa[0].toFixed(1)} ${pa[1].toFixed(1)}L${pb[0].toFixed(1)} ${pb[1].toFixed(1)}`;

      if (open > 0.01) add("stain", Math.max(2, (s.w * 5 + open * 0.06) * k), d);
      add("glow", Math.max(2.4, s.w * 3.4 * k), d);
      add("core", Math.max(0.9, s.w * k * (0.32 + open * 1.4)), d);
      add("hair", Math.max(0.6, s.w * 0.22 * k), d);
      // the racing tip: a bright flash + ice chips hopping out
      if (u < 1 && s.d === 0 && k > 8) {
        const r = clamp(k * 0.05, 4, 22);
        tips.push(<circle key={`tp${ci}_${si}`} cx={pb[0]} cy={pb[1]} r={r} fill="#ffffff" opacity={0.85} filter="url(#yc-b6)" />);
        tips.push(<circle key={`tq${ci}_${si}`} cx={pb[0]} cy={pb[1]} r={r * 0.35} fill="#ffffff" />);
      }
      const ca = t - s.t0;
      if (s.d === 0 && si % 3 === 0 && ca >= 0 && ca < 11) {
        for (let c = 0; c < 2; c++) {
          const h = (q: number) => hash(ci * 1000 + si * 7.7 + c * 3.3 + q * 1.9);
          const vy = 0.02 + 0.03 * h(1), vx = (h(2) - 0.5) * 0.04, vz = (h(3) - 0.5) * 0.04, g = 0.0055;
          const y = vy * ca - 0.5 * g * ca * ca;
          if (y < 0) continue;
          const p = proj(B, [s.a[0] + vx * ca, y, s.a[1] + vz * ca]);
          if (!p || p[2] < 30) continue;
          const sz = (0.008 + 0.014 * h(4)) * p[2];
          chips.push(<path key={`ch${ci}_${si}_${c}`} d={`M${p[0] - sz} ${p[1] + sz * 0.5}L${p[0] + sz * 0.2} ${p[1] - sz}L${p[0] + sz} ${p[1] + sz * 0.6}Z`} fill="#f4fbff" stroke="#9fc4dc" strokeWidth={0.6} transform={`rotate(${(ca * 40 * (h(5) - 0.5)).toFixed(0)} ${p[0].toFixed(1)} ${p[1].toFixed(1)})`} />);
        }
      }
    });
  });
  const draw = (L: string, stroke: string, op: number) => [...layers[L].entries()].map(([w, d]) => <path key={`${L}${w}`} d={d} stroke={stroke} strokeWidth={w} opacity={op} fill="none" strokeLinecap="round" strokeLinejoin="round" />);
  return (
    <g>
      <g filter="url(#yc-b6)">{draw("stain", "#06121d", 0.5)}</g>
      <g filter="url(#yc-b4)">{draw("glow", "#e8f6ff", 0.75)}</g>
      {draw("core", "#06101a", 0.95)}
      {draw("hair", "#ffffff", 0.95)}
      {tips}
      {chips}
    </g>
  );
};

// ================================================================= holes in the ice (the breakthrough)
export type Hole = { c: V2; r: number; t0: number; seed: number; thick: number };
export const HOLES: Hole[] = [
  { c: TAL_C, r: 0.95, t0: TAL_BREAK, seed: 31, thick: 0.07 },
  { c: MOT_C, r: 0.95, t0: MOT_BREAK, seed: 41, thick: 0.12 },
];
const holePts = (h: Hole, s: number): V2[] => Array.from({ length: 15 }, (_, q) => {
  const a = (q / 15) * Math.PI * 2 + hash(h.seed + q) * 0.3, r = h.r * s * (0.72 + 0.5 * hash(h.seed * 3 + q * 1.7));
  return [h.c[0] + Math.cos(a) * r * 1.15, h.c[1] + Math.sin(a) * r];
});
const holeScale = (h: Hole, t: number) => 0.3 + 0.7 * ease.out(clamp((t - h.t0) / 5));
/** a pool of open water with its ice-thickness wall, floating shards and rings */
const Pool: React.FC<{ B: Basis; t: number; pts: V2[]; thick: number; c: V2; seed: number; age: number; key2?: string }> = ({ B, t, pts, thick, c, seed, age }) => {
  const top = pts.map((p) => P3(p, 0)), bot = pts.map((p) => P3(p, -thick));
  const water = polyD(B, pts.map((p) => P3(p, -thick * 0.65)));
  if (!water) return null;
  const walls: React.ReactNode[] = [];
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length, m: V2 = [(pts[i][0] + pts[j][0]) / 2, (pts[i][1] + pts[j][1]) / 2];
    const nin: V2 = [c[0] - m[0], c[1] - m[1]], toC: V2 = [B.p[0] - m[0], B.p[2] - m[1]];
    if (nin[0] * toC[0] + nin[1] * toC[1] <= 0 && B.p[1] < 30) continue;
    const d = polyD(B, [top[i], top[j], bot[j], bot[i]]);
    if (d) walls.push(<path key={`w${i}`} d={d} fill="#a9d3e8" stroke="#e8f7ff" strokeWidth={0.8} opacity={0.88} />);
  }
  const ripples: React.ReactNode[] = [];
  for (let q = 0; q < 3; q++) {
    const ph = ((age + q * 8) % 24) / 24, r = 0.25 + 0.9 * ph;
    const ring: V3[] = Array.from({ length: 20 }, (_, k) => { const a = (k / 20) * Math.PI * 2; return [c[0] + Math.cos(a) * r * 1.1, -thick * 0.6, c[1] + Math.sin(a) * r]; });
    const d = polyD(B, ring);
    if (d) ripples.push(<path key={`r${q}`} d={d} fill="none" stroke="#9fb7c9" strokeWidth={1.4} opacity={0.4 * (1 - ph)} />);
  }
  const shards: React.ReactNode[] = [];
  for (let q = 0; q < 5; q++) {
    const a = hash(seed + q * 3.1) * Math.PI * 2, rr = 0.45 + 0.35 * hash(seed + q * 5.3);
    const cc: V2 = [c[0] + Math.cos(a) * rr * 1.1, c[1] + Math.sin(a) * rr];
    const sz = 0.12 + 0.12 * hash(seed + q * 7.7), bob = 0.012 * Math.sin(t * 0.17 + q);
    const sp = blob(cc, sz, 1.3, 5, seed * 7 + q, t * 0.004 * (q - 2));
    const d = polyD(B, sp.map((p) => P3(p, -thick * 0.55 + bob)));
    if (d) shards.push(<path key={`s${q}`} d={d} fill="#bcd7e6" stroke="#f4fbff" strokeWidth={1} opacity={0.9} />);
  }
  return (
    <g>
      <path d={water} fill={WATER} />
      <path d={water} fill="url(#ic-waterhl)" opacity={0.5} />
      {walls}
      {ripples}
      {shards}
    </g>
  );
};
export const Holes: React.FC<{ B: Basis; t: number }> = ({ B, t }) => (
  <g>
    {HOLES.map((h, i) => (t < h.t0 ? null : <Pool key={i} B={B} t={t} pts={holePts(h, holeScale(h, t))} thick={h.thick} c={h.c} seed={h.seed} age={t - h.t0} />))}
  </g>
);
/** the water line (screen y) at a world point, for clipping a figure that is in the water */
export const waterLineY = (B: Basis, x: number, z: number) => { const s = proj(B, [x, -0.04, z]); return s ? s[1] : 1e4; };

// ================================================================= the open lead in front of MOTIVATION
const LEAD_X = (MOT_EDGE + -157.7) / 2;
const leadPts = (open: number): V2[] => {
  const L: V2[] = [], R: V2[] = [];
  for (let k = 0; k <= 16; k++) {
    const z = lerp(11.9, 26, k / 16), u = (z - 11.9) / 14.1, shape = Math.min(1, 3.2 * Math.sin(Math.PI * u)) * (0.85 + 0.15 * Math.sin(z * 2.1));
    const hw = 1.0 * open * shape, cx = LEAD_X + 0.18 * Math.sin(z * 1.3);
    L.push([cx - hw - 0.04 * hash(k * 3.1), z]); R.push([cx + hw + 0.04 * hash(k * 5.7), z]);
  }
  return [...L, ...R.reverse()];
};
export const leadOpen = (t: number) => (t < DROP ? sm(96, 124, t) : 1);
export const Lead: React.FC<{ B: Basis; t: number }> = ({ B, t }) => {
  const o = leadOpen(t);
  if (o < 0.02) return null;
  const pts = leadPts(o);
  return <Pool B={B} t={t} pts={pts} thick={0.14} c={[LEAD_X, 16]} seed={77} age={t - 96} />;
};

// ================================================================= EXCUSES' floe (after the ring closes)
const ringPts = (c: V2, r: number): V2[] => Array.from({ length: 36 }, (_, k) => { const a = (200 + (k / 36) * 360) * D2R, rr = r * (1 + 0.06 * (hash(300 + k * 1.7) - 0.5)); return [c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr]; });
export const floeTransform = (t: number) => {
  const f = excFloe(t), rot = (f.rot * D2R);
  return { f, at: (p: V2): V2 => { const dx = p[0] - EXC_C.x, dz = p[1] - EXC_C.z; return [f.x + dx * Math.cos(rot) - dz * Math.sin(rot), f.z + dx * Math.sin(rot) + dz * Math.cos(rot)]; } };
};
export const ExcFloe: React.FC<{ B: Basis; t: number }> = ({ B, t }) => {
  if (t < RING_B) return null;
  const base = ringPts([EXC_C.x, EXC_C.z], RING_R);
  const { f, at } = floeTransform(t);
  // the open water left behind (an expanding trail) + the floe itself with its thickness edge
  const gap = sm(RING_B, RING_B + 6, t);
  const water = base.map((p) => [lerp(EXC_C.x, p[0], 1 + 0.04 * gap), lerp(EXC_C.z, p[1], 1 + 0.04 * gap)] as V2);
  const moved = base.map(at);
  const trail: V2[] = [...water, ...moved];
  const hullD = polyD(B, convex(trail).map((p) => P3(p, -0.06)));
  const top = moved.map((p) => P3(p, 0.01 + f.bob)), bot = moved.map((p) => P3(p, -0.11 + f.bob));
  const edges: React.ReactNode[] = [];
  for (let i = 0; i < moved.length; i++) {
    const j = (i + 1) % moved.length, m: V2 = [(moved[i][0] + moved[j][0]) / 2, (moved[i][1] + moved[j][1]) / 2];
    const nout: V2 = [m[0] - f.x, m[1] - f.z], toC: V2 = [B.p[0] - m[0], B.p[2] - m[1]];
    if (nout[0] * toC[0] + nout[1] * toC[1] <= 0) continue;
    const d = polyD(B, [top[i], top[j], bot[j], bot[i]]);
    if (d) edges.push(<path key={i} d={d} fill="#9cc6dc" stroke="#e3f4ff" strokeWidth={0.8} opacity={0.95} />);
  }
  const s = proj(B, [f.x, 0, f.z]), a = s ? rowAngle(B, s[1]) : 20;
  const topD = polyD(B, top);
  const spots = [0, 1, 2, 3].map((q) => { const c = at([EXC_C.x + (hash(q * 3.3) - 0.5) * 1.6, EXC_C.z + (hash(q * 5.1) - 0.5) * 1.6]); return polyD(B, blob(c, 0.18 + 0.2 * hash(q), 1.6, 7, 330 + q).map((p) => P3(p, 0.012 + f.bob))); });
  return (
    <g>
      {hullD && <path d={hullD} fill={WATER} />}
      {edges}
      {topD && <path d={topD} fill={iceCol(a, dawn(t))} stroke="#dbeefa" strokeWidth={1.2} />}
      {spots.map((d, q) => d && <path key={q} d={d} fill="#d4e0ec" opacity={0.5} />)}
    </g>
  );
};
const convex = (pts: V2[]): V2[] => {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o: V2, a: V2, b: V2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: V2[] = [], up: V2[] = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
};

// ================================================================= the shatter (Voronoi floes from TALENT's hole)
type Cell = { s: V2; poly: V2[]; size: number; r: number; b: number; seed: number; open: boolean };
const SH_O: V2 = TAL_C;
const sizeAt = (r: number) => 0.9 + 0.075 * r;
export const CELLS: Cell[] = (() => {
  const seeds: { p: V2; s: number; r: number }[] = [];
  let r = 0.5, ring = 0;
  while (r < 250) {
    const s = sizeAt(r), n = Math.max(4, Math.round((2 * Math.PI * r) / s));
    for (let j = 0; j < n; j++) {
      const h1 = hash(ring * 37.1 + j * 1.31), h2 = hash(ring * 53.7 + j * 2.71);
      const a = ((j + 1.0 * h1) / n) * Math.PI * 2, rr = r + (h2 - 0.5) * 0.95 * s;
      const p: V2 = [SH_O[0] + Math.cos(a) * rr, SH_O[1] + Math.sin(a) * rr];
      if (p[0] < 0.6 + s * 0.4) seeds.push({ p, s, r: rr });
    }
    r += s * 0.92; ring++;
  }
  // spatial buckets
  const G = 6, key = (x: number, z: number) => `${Math.floor(x / G)},${Math.floor(z / G)}`, grid = new Map<string, number[]>();
  seeds.forEach((sd, i) => { const k = key(sd.p[0], sd.p[1]); if (!grid.has(k)) grid.set(k, []); grid.get(k)!.push(i); });
  const cells: Cell[] = [];
  seeds.forEach((sd, i) => {
    const R = sd.s * 2.4;
    let poly: V2[] = [[sd.p[0] - R, sd.p[1] - R], [sd.p[0] + R, sd.p[1] - R], [sd.p[0] + R, sd.p[1] + R], [sd.p[0] - R, sd.p[1] + R]];
    const gx = Math.floor(sd.p[0] / G), gz = Math.floor(sd.p[1] / G), span = Math.ceil(R * 1.6 / G);
    for (let a = gx - span; a <= gx + span; a++) for (let b = gz - span; b <= gz + span; b++) {
      for (const j of grid.get(`${a},${b}`) ?? []) {
        if (j === i) continue;
        const o = seeds[j].p, mx = (sd.p[0] + o[0]) / 2, mz = (sd.p[1] + o[1]) / 2, nx = o[0] - sd.p[0], nz = o[1] - sd.p[1];
        if (nx * nx + nz * nz > (R * 2.2) ** 2) continue;
        poly = clipHalf(poly, mx, mz, nx, nz);
        if (poly.length < 3) break;
      }
    }
    poly = clipHalf(poly, 0.15, 0, 1, 0); // the shoreline
    if (poly.length < 3) return;
    cells.push({ s: sd.p, poly, size: sd.s, r: sd.r, b: sd.r / 5 + hash(i * 1.7) * 0.5, seed: i, open: Math.hypot(sd.p[0] - SH_O[0], sd.p[1] - SH_O[1]) < 1.0 });
  });
  return cells;
})();
function clipHalf(poly: V2[], mx: number, mz: number, nx: number, nz: number): V2[] {
  const out: V2[] = [], side = (p: V2) => (p[0] - mx) * nx + (p[1] - mz) * nz;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], sa = side(a), sb = side(b);
    if (sa <= 0) out.push(a);
    if ((sa <= 0) !== (sb <= 0)) { const u = sa / (sa - sb); out.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]); }
  }
  return out;
}
const centroid = (p: V2[]): V2 => { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / p.length, z / p.length]; };
/** a floe's state: inset (water gap), drift outward, spin, bob/tilt */
export const floeOf = (c: Cell, t: number) => {
  const u = dq(t) - c.b;
  if (u < 0) return null;
  const cen = centroid(c.poly), dr: V2 = [cen[0] - SH_O[0], cen[1] - SH_O[1]], dl = Math.hypot(dr[0], dr[1]) || 1;
  const e = ease.out(clamp(u / 10)), late = sm(0, 260, u);
  const merged = hash(c.seed * 7.3) < 0.35 ? 0.12 : 1;
  const inset = ((0.07 + 0.08 * c.size) * e + 0.04 * late * c.size) * merged;
  const drift = ((0.12 + 0.02 * c.size) * e + 0.25 * late) * merged;
  const off: V2 = [(dr[0] / dl) * drift, (dr[1] / dl) * drift], spin = (hash(c.seed * 2.3) - 0.5) * 0.12 * e + (hash(c.seed * 4.1) - 0.5) * 0.06 * late;
  const pts = c.poly.map((p) => {
    const dx = p[0] - cen[0], dz = p[1] - cen[1], L = Math.hypot(dx, dz) || 1, k = Math.max(0.2, (L - inset) / L);
    const x = dx * k, z = dz * k;
    return [cen[0] + off[0] + x * Math.cos(spin) - z * Math.sin(spin), cen[1] + off[1] + x * Math.sin(spin) + z * Math.cos(spin)] as V2;
  });
  const ta = (hash(c.seed * 5.9) - 0.5) * 0.08 * e * Math.min(1, 2.5 / c.size), tb = (hash(c.seed * 6.7) - 0.5) * 0.08 * e * Math.min(1, 2.5 / c.size);
  const bob = 0.02 * Math.sin(t * 0.07 + c.seed) * e;
  const yOf = (p: V2) => (p[0] - cen[0]) * Math.sin(ta + 0.02 * Math.sin(t * 0.05 + c.seed)) + (p[1] - cen[1]) * Math.sin(tb) + bob;
  return { pts, u, yOf, cen };
};
export const Shatter: React.FC<{ B: Basis; t: number }> = ({ B, t }) => {
  if (t < DROP) return null;
  const gaps: string[] = [], tops: string[] = [], flashes: React.ReactNode[] = [], edges: React.ReactNode[] = [];
  const top = B.pitch > 70;
  const vis = (c: Cell) => { const s = proj(B, P3(c.s)); if (!s) return null; const m = c.size * s[2] + 40; return s[0] > -m && s[0] < 1080 + m && s[1] > -m && s[1] < 1920 + m ? s : null; };
  CELLS.forEach((c, i) => {
    const s = vis(c);
    if (!s || c.size * s[2] < 3) return;
    const fl = floeOf(c, t);
    if (!fl) return;
    const cellD = polyD(B, c.poly.map((p) => P3(p, -0.03)), 400);
    if (!cellD) return;
    if (c.open) { gaps.push(cellD); return; }
    // the floe is cut out of its cell: reversed winding + nonzero fill (a floe drifting over a neighbour's gap stays ice)
    const floeD = polyD(B, fl.pts.map((p) => P3(p, -0.03)).reverse(), 400);
    gaps.push(cellD + floeD);
    if (!top && s[2] > 12) tops.push(polyD(B, fl.pts.map((p) => P3(p, fl.yOf(p) + 0.004)), 400));
    // the white crack flash as it breaks
    if (fl.u < 5) flashes.push(<path key={`f${i}`} d={polyD(B, c.poly.map((p) => P3(p, 0.003)), 400)} fill="none" stroke="#ffffff" strokeWidth={clamp(0.03 * s[2], 1, 4)} opacity={0.9 * (1 - fl.u / 5)} />);
    // the raised edge of a floe facing the camera (its thickness) in the near side views
    if (!top && s[2] > 35) {
      const pts = fl.pts;
      for (let a = 0; a < pts.length; a++) {
        const b2 = (a + 1) % pts.length, m: V2 = [(pts[a][0] + pts[b2][0]) / 2, (pts[a][1] + pts[b2][1]) / 2];
        const nout: V2 = [m[0] - fl.cen[0], m[1] - fl.cen[1]], toC: V2 = [B.p[0] - m[0], B.p[2] - m[1]];
        if (nout[0] * toC[0] + nout[1] * toC[1] <= 0) continue;
        const ya = fl.yOf(pts[a]), yb = fl.yOf(pts[b2]);
        const d = polyD(B, [P3(pts[a], ya + 0.01), P3(pts[b2], yb + 0.01), P3(pts[b2], yb - 0.05), P3(pts[a], ya - 0.05)], 300);
        if (d) edges.push(<path key={`e${i}_${a}`} d={d} fill="#b9d6e6" opacity={0.55} />);
      }
    }
  });
  const dw = dawn(t), hy = horizonY(B);
  const wTop = mix("#6d84a3", "#e9a866", dw), wMid = mix("#1c2c42", "#4a3424", dw), wLow = mix(WATER, "#0d0a08", dw * 0.5);
  return (
    <g>
      <defs>
        <linearGradient id="ic-water" gradientUnits="userSpaceOnUse" x1={0} y1={Math.max(hy, -2000)} x2={0} y2={1920}><stop offset="0" stopColor={wTop} /><stop offset="0.12" stopColor={wMid} /><stop offset="1" stopColor={wLow} /></linearGradient>
      </defs>
      <path d={gaps.join("")} fill={top ? WATER : "url(#ic-water)"} fillRule="nonzero" />
      {tops.length > 0 && <path d={tops.join("")} fill={mix("#d2deea", "#f3dcc0", dw)} opacity={0.16} />}
      {edges}
      {flashes}
    </g>
  );
};
/** has the ice under this point broken yet? */
export const brokenAt = (t: number, p: V2) => t >= DROP && dq(t) > Math.hypot(p[0] - SH_O[0], p[1] - SH_O[1]) / 5;
export const shatterRadius = (t: number) => (t < DROP ? 0 : dq(t) * 5);
export { BANK_Y, disX, NEAR, toCam };
export type { SP };
