// Scene 3 "Time and tide / wait for no man." (SCRIPT-make-the-days-count-v6.md, scene 3). Local t 0..170, reveal at 76.
// One real 3-D beach (metres, ground y = 0, the waterline is Z = 0, the sea is +Z) seen by one camera, so the drone rise is a
// true camera move: the side view at sunset (camera on the sand, looking along the beach out to the low sun) cranes up and
// pitches down into a straight top-down shot. Figures are kit Heroes drawn as billboards in the side view and top-down
// pictograms from above (cross-faded during the rise); text in the sand is laid on the ground with a per-glyph affine.
// 0-76 five nights, faster each time: COUNTING writes DAY n with a driftwood stick, sits and watches; the night tide washes
// it smooth. YOU carries one torso-size rock a day and sets it at the end of a line that runs out to sea toward the sun.
// 76 reveal: the camera rises (76-100) while the line races out to 365 rocks (time-lapse) = a stone jetty on the sun's gold
// path; COUNTING writes DAY 365 on the smooth beach; 104-162 the rising tide eats it from the right ("5" first).
import React from "react";
import { V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { Hero, Pose, mixPose, walk, STRIDE, HIP_H } from "../../kit/hero";
import { Glow } from "../../kit/fx";
import { J, reach } from "../pressure/Frames3";
import { CNT_LOOK, GOLD, LabelTag, SANS, YOU_LOOK, rnd } from "./common";

// ---------------------------------------------------------------- 3-D maths
type V3 = [number, number, number];
const R = Math.PI / 180;
const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const smoother = (x: number) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
/** the jetty runs along DIR (azimuth 132 deg, out to sea and toward the sun); LAT is across it */
const PSI = 132;
const DIR: V3 = [Math.cos(PSI * R), 0, Math.sin(PSI * R)];
const LAT: V3 = [Math.sin(PSI * R), 0, -Math.cos(PSI * R)];
const Wp = (lat: number, al: number, y = 0): V3 => [LAT[0] * lat + DIR[0] * al, y, LAT[2] * lat + DIR[2] * al];

type Cam = { pos: V3; f: V3; u: V3; r: V3; cy: number; e: number };
const F = 1100;
const makeCam = (G: V3, th: number, e: number, D: number, cy: number): Cam => {
  const fh: V3 = [Math.cos(th * R), 0, Math.sin(th * R)], r: V3 = [Math.sin(th * R), 0, -Math.cos(th * R)];
  const ce = Math.cos(e * R), se = Math.sin(e * R);
  const f: V3 = [fh[0] * ce, -se, fh[2] * ce], u: V3 = [fh[0] * se, ce, fh[2] * se];
  return { pos: add3(G, f, -D), f, u, r, cy, e };
};
type P3 = [number, number, number]; // screen x, screen y, depth
const pj = (c: Cam, P: V3): P3 => { const q = add3(P, c.pos, -1), z = Math.max(1e-3, dot3(q, c.f)); return [540 + (F * dot3(q, c.r)) / z, c.cy - (F * dot3(q, c.u)) / z, z]; };
const unpj = (c: Cam, x: number, y: number): V3 => { const d = add3(add3(c.f, c.r, (x - 540) / F), c.u, -(y - c.cy) / F); return add3(c.pos, d, -c.pos[1] / d[1]); };
const NEAR = 0.25;
/** project a world polygon, clipped against the near plane */
const pjPoly = (c: Cam, pts: V3[]): V[] => {
  const cc = pts.map((P): V3 => { const q = add3(P, c.pos, -1); return [dot3(q, c.r), dot3(q, c.u), dot3(q, c.f)]; });
  const out: V3[] = [];
  for (let i = 0; i < cc.length; i++) {
    const a = cc[i], b = cc[(i + 1) % cc.length], ain = a[2] >= NEAR, bin = b[2] >= NEAR;
    if (ain) out.push(a);
    if (ain !== bin) { const k = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, NEAR]); }
  }
  return out.map((q): V => [540 + (F * q[0]) / q[2], c.cy - (F * q[1]) / q[2]]);
};
const pathD = (p: V[]) => (p.length < 3 ? "" : "M" + p.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" L") + " Z");
const wPath = (c: Cam, pts: V3[]) => pathD(pjPoly(c, pts));
const quad = (C: V3, a: V3, la: number, b: V3, lb: number): V3[] => [add3(add3(C, a, -la), b, -lb), add3(add3(C, a, la), b, -lb), add3(add3(C, a, la), b, lb), add3(add3(C, a, -la), b, lb)];
const ring = (C: V3, r: number, n = 18, sq = 1): V3[] => Array.from({ length: n }, (_, i) => add3(add3(C, LAT, Math.cos((i / n) * 2 * Math.PI) * r), DIR, Math.sin((i / n) * 2 * Math.PI) * r * sq));
const hull = (pts: V[]): V[] => {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cr = (o: V, a: V, b: V) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: V[] = [], up: V[] = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
};
const smoothD = (p: V[]) => {
  const n = p.length; if (n < 3) return "";
  const m = (a: V, b: V) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  let d = `M${m(p[n - 1], p[0])}`;
  for (let i = 0; i < n; i++) d += ` Q${p[i][0].toFixed(1)} ${p[i][1].toFixed(1)} ${m(p[i], p[(i + 1) % n])}`;
  return d + " Z";
};
const mixHex = (a: string, b: string, u: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(u))).toString(16).padStart(2, "0")).join("");
};

// ---------------------------------------------------------------- the camera: side view, then the drone rise
const TH_S = 150, E_S = 24, D_S = 7.4, CY_S = 1382;
const TH_T = 120, PXM_T = 17, D_T = F / PXM_T, CY_T = 1250;
const G_S0: V3 = (() => { const w = unpj(makeCam([0, 0, 0], TH_S, E_S, D_S, CY_S), 690, 1480); return [-w[0], 0, -w[2]]; })();
const G_T: V3 = (() => { const w = unpj(makeCam([0, 0, 0], TH_T, 89.999, D_T, CY_T), 820, 1660); return [-w[0], 0, -w[2]]; })();
const TOPCAM = makeCam(G_T, TH_T, 89.999, D_T, CY_T);
const REV = 76;
const camAt = (t: number): Cam => {
  const p = ease.inOut(clamp(t / REV));
  const Gs = add3(G_S0, DIR, 0.55 * p), Ds = lerp(D_S, 6.9, p);
  if (t <= REV) return makeCam(Gs, TH_S, E_S, Ds, CY_S);
  const ue = smoother((t - REV) / 24), ud = smoother((t - REV - 1) / 26), ug = smoother((t - REV - 3) / 27);
  const D = Math.exp(lerp(Math.log(Ds), Math.log(D_T), ud)) * (1 + 0.045 * clamp((t - 100) / 70));
  return makeCam(mix3(Gs, G_T, ug), lerp(TH_S, TH_T, ue), Math.min(89.999, lerp(E_S, 90, ue)), D, lerp(CY_S, CY_T, ue));
};

// ---------------------------------------------------------------- the beats (one per night, faster each time)
const B = [0, 24, 42, 56, 67, REV];
const beatOf = (t: number) => { let k = 0; while (k < 4 && t >= B[k + 1]) k++; return k; };
const bl = (k: number) => B[k + 1] - B[k];
const writeWin = (k: number): V => (k < 5 ? [k === 0 ? -9 : B[k] + 0.04 * bl(k), k === 0 ? 4 : B[k] + 0.28 * bl(k)] : [86, 99]);

// ---------------------------------------------------------------- text in the sand: side view (near YOU) and top view (readable from the drone)
type TextP = { A: V3; adv: number; h: number; th: number };
const tBase = (th: number): V3 => [Math.sin(th * R), 0, -Math.cos(th * R)], tUp = (th: number): V3 => [Math.cos(th * R), 0, Math.sin(th * R)];
const TEXT_S: TextP = { A: Wp(-2.3, -1.75), adv: 0.38, h: 1.05, th: TH_S };
const TEXT_T: TextP = (() => {
  const h = 56 / PXM_T, adv = 0.9 * h, w = 6.6 * adv * PXM_T;
  return { A: unpj(TOPCAM, 380 - w / 2, 1610 + 28), adv, h, th: TH_T };
})();

// ---------------------------------------------------------------- the tide: how far the water runs up the sand (m inland)
/** inland offset of the water edge for a reach r: small ripples + a slow lobe on long runs */
const edgeOff = (X: number, r: number) => r + Math.min(r, 2.3) * (0.1 * Math.sin(X * 0.45 + 1.3) + 0.06 * Math.sin(X * 1.3 + 0.4)) + 0.7 * clamp((r - 3) / 6) * Math.sin(X * 0.11 + 0.5);
/** the most inland Z of each glyph of DAY 365 (its bottom-left corner) and the reach that just covers it */
const ZT: { z: number; x: number }[] = (() => {
  const a: { z: number; x: number }[] = []; let x = 0;
  for (const ch of "DAY 365") { if (ch !== " ") { const p = add3(TEXT_T.A, tBase(TH_T), x * TEXT_T.adv); a.push({ z: p[2], x: p[0] }); } x += ch === " " ? 0.6 : 1; }
  return a;
})();
const needR = (g: { z: number; x: number }) => -g.z + 0.9;
const REACH: [number, number][] = (() => {
  const k: [number, number][] = [[-30, 0.05]];
  for (let i = 0; i < 5; i++) { const b = B[i], L = bl(i); k.push([b + 0.6 * L, 0.05], [b + 0.86 * L, 2.3], [B[i + 1] + 0.22 * L, 0.08]); }
  const r5 = needR(ZT[5]), r3 = Math.max(needR(ZT[2]), needR(ZT[3])), rAll = Math.max(...ZT.map(needR));
  k.push([86, 0.1], [100, 1.5], [114, r5 + 0.4], [125, r5 * 0.8], [138, r3 + 0.3], [149, r3 * 0.85], [160, rAll + 0.3], [175, rAll + 0.1]);
  return k;
})();
const reachAt = (t: number) => {
  if (t <= REACH[0][0]) return REACH[0][1];
  for (let i = 1; i < REACH.length; i++) if (t <= REACH[i][0]) { const [f0, v0] = REACH[i - 1], [f1, v1] = REACH[i]; const u = (t - f0) / (f1 - f0); return lerp(v0, v1, v1 > v0 ? ease.out(u) : ease.inOut(u)); }
  return REACH[REACH.length - 1][1];
};
const maxReach = (t0: number, t: number) => { let m = reachAt(t); for (let f = Math.ceil(t0); f < t; f++) m = Math.max(m, reachAt(f)); return m; };
const edgeZ = (X: number, t: number, r = reachAt(t)) => -edgeOff(X, r) + (t < REV ? 0.1 : 0.1 * clamp((90 - t) / 14)) * Math.sin(t * 0.21 + X * 0.8) - 0.04;
const XS: number[] = (() => { const a: number[] = []; for (let x = -1500; x < -90; x += 30) a.push(x); for (let x = -90; x < 60; x += 0.5) a.push(x); for (let x = 60; x <= 1500; x += 30) a.push(x); return a; })();

// ---------------------------------------------------------------- rocks: 5 in a line (the side view), 365 = a jetty
type Rock = { at: V3; al: number; pts: V3[]; cap: V3[]; size: number };
const mkRock = (i: number, at: V3, al: number, big: boolean): Rock => {
  const k = big ? 1.15 : 0.95 + 0.25 * rnd(i * 3 + 1), rx = 0.36 * k, rz = 0.32 * k * (0.9 + 0.2 * rnd(i + 7)), h = big ? 0.52 : (0.36 + 0.12 * rnd(i * 5 + 2)) * k;
  const yaw = rnd(i * 11 + 4) * Math.PI, pts: V3[] = [], cap: V3[] = [];
  [0, 0.45, 0.9, 1.25].forEach((b, ri) => {
    for (let j = 0; j < 10; j++) {
      const a = (j / 10) * 2 * Math.PI, lump = 1 + 0.22 * (rnd(i * 37 + j * 3 + ri) - 0.5);
      const lx = Math.cos(a) * rx * Math.cos(b) * lump, lz = Math.sin(a) * rz * Math.cos(b) * lump;
      const p: V3 = [lx * Math.cos(yaw) - lz * Math.sin(yaw), h * Math.sin(b), lx * Math.sin(yaw) + lz * Math.cos(yaw)];
      pts.push(p); if (ri >= 2) cap.push(p);
    }
  });
  pts.push([0, h, 0]); cap.push([0, h, 0]);
  return { at, al, pts, cap, size: rx };
};
const COLS = [-1.4, -0.7, 0, 0.7, 1.4], ROW = 0.65;
const ROCKS: Rock[] = (() => {
  const a: Rock[] = [];
  for (let r = 0; r < 5; r++) a.push(mkRock(r, Wp((rnd(r + 90) - 0.5) * 0.1, r * ROW), r * ROW, true));
  let i = 5;
  for (let r = 0; r < 75; r++) for (let c = 0; c < 5; c++) {
    if (r < 5 && c === 2) continue;
    const al = r * ROW + (rnd(i * 7) - 0.5) * 0.14;
    a.push(mkRock(i, Wp(COLS[c] + (rnd(i * 13) - 0.5) * 0.14, al), al, false)); i++;
  }
  return a;
})();
/** how many rocks lie on the beach at t (the time-lapse 84-106 adds the other 360) */
const rockCount = (t: number) => (t < REV ? B.filter((b, k) => k < 5 && t >= b + 0.63 * bl(k)).length : 5 + 360 * smoother((t - 84) / 22));

const RockG: React.FC<{ c: Cam; rk: Rock; at: V3; lift?: number; gold: number; k?: number }> = ({ c, rk, at, lift = 0, gold, k = 1 }) => {
  const base = add3(at, [0, lift, 0]);
  const pt = (q: V3): V => { const p = pj(c, add3(base, [q[0] * k, q[1] * k, q[2] * k])); return [p[0], p[1]]; };
  const sil = hull(rk.pts.map(pt)), cap = hull(rk.cap.map(pt));
  const px = (F / pj(c, base)[2]) * rk.size;
  const sw = clamp(px * 0.05, 1.1, 3.6);
  return (
    <g>
      <path d={smoothD(sil)} fill="url(#d2t-rock)" stroke="#0b0b0d" strokeWidth={sw} strokeLinejoin="round" />
      <path d={smoothD(cap)} fill={mixHex("#9c9ca2", "#e2ab45", gold * 0.75)} opacity={0.85} />
    </g>
  );
};

// ---------------------------------------------------------------- figures
const H = HIP_H;
const PXM_HERO = 390 / 1.8; // a kit Hero is ~390 px tall at s = 1
const heroS = (c: Cam, P: V3) => F / pj(c, P)[2] / PXM_HERO;
const WRITE: Pose = { hip: [-6, -H + 64], lean: 46, head: 26, hN: [60, 60], hF: [40, 70], fN: [62, 0], fF: [-56, 0], elbow: 1 };
const SIT: Pose = { hip: [0, -8], lean: 14, head: -4, hN: [92, 18], hF: [84, 26], fN: [104, 0], fF: [118, 0] };
const AKIMBO: Pose = { hip: [0, -H + 4], lean: -3, head: 6, hN: [-14, 96], hF: [-20, 94], elbow: 1, fN: [28, 0], fF: [-26, 0] };
const SETDOWN: Pose = { hip: [-16, -122], lean: 24, head: 14, hN: [70, 70], hF: [60, 76], fN: [46, 0], fF: [-36, 0], elbow: 1 };

/** a figure seen from straight above: long low-sun shadow, shoulders, head (no face) */
const TopFig: React.FC<{ x: number; y: number; ang: number; you: boolean; sit?: boolean; op: number; k?: number }> = ({ x, y, ang, you, sit, op, k = 1 }) => {
  const body = you ? "#f4f4f2" : "#a2a2a8", far = you ? "#bdbdbd" : "#606067";
  return (
    <g transform={`translate(${x} ${y}) rotate(${ang}) scale(${k})`} opacity={op}>
      <path d="M-10 4 L10 4 L12 58 Q0 64 -12 58 Z" fill="#000" opacity={0.35} />
      {you && <circle r={34} fill="#fff" opacity={0.18} />}
      {sit && <g fill="none" strokeLinecap="round">
        <path d="M-8 -6 L-9 -40 M8 -6 L9 -40" stroke="#0b0b0d" strokeWidth={13} />
        <path d="M-8 -6 L-9 -40 M8 -6 L9 -40" stroke={far} strokeWidth={8} />
        <line x1={26} y1={10} x2={50} y2={-50} stroke="#6b5a44" strokeWidth={4} />
      </g>}
      <rect x={-22} y={-9} width={44} height={18} rx={9} fill={body} stroke="#0b0b0d" strokeWidth={3} />
      <circle cx={0} cy={sit ? -6 : -2} r={12} fill={body} stroke="#0b0b0d" strokeWidth={3} />
      <circle cx={-3} cy={sit ? -9 : -5} r={5} fill="#fff" opacity={you ? 0.6 : 0.15} />
    </g>
  );
};

// ---------------------------------------------------------------- the scene
export const Scene3: React.FC<{ t: number }> = ({ t }) => {
  const c = camAt(t);
  const ru = smoother((t - REV) / 14), eNow = c.e; // COUNTING and his text reach their drone-shot places early
  const reached = reachAt(t);
  const hz = c.cy - F * Math.tan(eNow * R); // horizon on screen
  const k = beatOf(Math.min(t, REV - 0.01));
  const gold = clamp((t - 78) / 20); // the jetty catches the sun after the reveal
  const night = t < REV ? Math.max(0, ...[24, 42, 56, 67].map((b) => 0.55 * Math.exp(-Math.pow((t - b) / 2.6, 2)))) : 0;

  // ---------------- ground polygons
  const edge = XS.map((X): V3 => [X, 0, edgeZ(X, t, reached)]);
  const rev = (f: (X: number) => number) => [...XS].reverse().map((X): V3 => [X, 0, f(X)]);
  const seaD = wPath(c, [...edge, [1500, 0, 3000], [-1500, 0, 3000]]);
  const sandD = wPath(c, [[-1500, 0, -1500], [1500, 0, -1500], [1500, 0, 3000], [-1500, 0, 3000]]);
  const wetD = wPath(c, [...XS.map((X): V3 => [X, 0, -edgeOff(X, Math.max(3.1, reached + 0.8)) - 0.25 * Math.sin(X * 2.1)]), [1500, 0, 3000], [-1500, 0, 3000]]);
  const sheet = reached > 0.15 ? wPath(c, [...edge, ...rev(() => 0.6)]) : "";
  const foam = (w: number) => wPath(c, [...edge, ...rev((X) => edgeZ(X, t, reached) + w * (0.8 + 0.4 * Math.abs(Math.sin(X * 1.7 + t * 0.1))))]);
  const swells = Array.from({ length: 16 }, (_, i) => {
    const z = 1.2 + ((i * 7.3 - t * 0.09 + 400) % 117), w = 0.18 + z * 0.01;
    return wPath(c, [[-1500, 0, z], [1500, 0, z], [1500, 0, z + w], [-1500, 0, z + w]]);
  });
  // the shore-break before each night's wash
  const XB = XS.filter((_, i) => i % 3 === 0);
  const breakers = [0, 1, 2, 3, 4].map((i) => {
    const tp = B[i] + 0.6 * bl(i), u = (t - (tp - 9)) / 10;
    if (u < 0 || u > 1) return "";
    const z = lerp(6.5, 0.2, ease.inOut(u));
    return wPath(c, [...XB.map((X): V3 => [X, 0, z + 0.15 * Math.sin(X * 0.9)]), ...[...XB].reverse().map((X): V3 => [X, 0, z + 0.4 + 0.15 * Math.sin(X * 0.9)])]);
  }).filter((d) => d);
  // the sun's path on the water: a warm wedge + flecks, along the jetty line
  const pathA = 0.55 + 0.45 * gold;
  const wedge = wPath(c, [Wp(-0.6, 0.4), Wp(0.6, 0.4), Wp(42, 400), Wp(-42, 400)]);
  const flecks = Array.from({ length: 240 }, (_, i) => {
    const s = 1.5 + 360 * Math.pow(rnd(i * 3 + 11), 2.3), lat = (rnd(i * 5 + 7) - 0.5) * 2 * (1.1 + 0.1 * s);
    const tw = Math.abs(Math.sin(t * 0.33 + i * 1.7));
    if (tw < 0.25) return null;
    const C = Wp(lat, s);
    if (C[2] < edgeZ(C[0], t, reached) + 0.2) return null;
    return { d: wPath(c, quad(C, LAT, 0.16 + 0.012 * s, DIR, 0.035 + 0.003 * s)), o: tw };
  }).filter(Boolean) as { d: string; o: number }[];
  const sunP = pj(c, add3(c.pos, [DIR[0] * 1000, 1000 * Math.tan(2.2 * R), DIR[2] * 1000]));
  const sunVis = hz > 600;

  // ---------------- YOU (side): carries rock k, sets it at the end of the line, straightens
  const kY = t < REV ? k : 4;
  const L = bl(kY), pre = kY === 0 ? 6 : 0;
  const u0 = (t - B[kY] + pre) / (L + pre), uB = (t - B[kY]) / L;
  const carryU = clamp(u0 / 0.45), setU = clamp((uB - 0.45) / 0.18), upU = clamp((uB - 0.68) / 0.2);
  // he walks out ON TOP of the rocks already laid (the jetty he is building) and sets the new one at its tip, in front of him
  const al = lerp(kY * ROW - 1.25, kY * ROW - 0.62, ease.inOut(carryU));
  const onTop = (a: number) => { let h = 0; for (let j = 0; j < kY; j++) h = Math.max(h, 0.5 * smoother((0.48 - Math.abs(a - j * ROW)) / 0.22)); return h; };
  const yH = onTop(al);
  const youP = Wp(0, al, yH);
  const ys = heroS(c, youP), yScr = pj(c, youP);
  const youRock = ROCKS[kY];
  const rockAt = mix3(Wp(0.02, al + 0.42, yH), youRock.at, ease.inOut(setU));
  const rockLift = lerp(0.78, 0, ease.inOut(setU));
  const rc = pj(c, add3(rockAt, [0, rockLift + 0.25, 0]));
  const rpx = (F / rc[2]) * 0.4;
  const step = walk(((al - (kY * ROW - 1.25)) * PXM_HERO) / (2 * STRIDE * 0.5), 0.5);
  const carry: Pose = { ...step, hip: [step.hip[0], step.hip[1] + 22], lean: -7, head: 14 };
  const breathe: Pose = { ...AKIMBO, head: AKIMBO.head + Math.sin(t * 0.25) * 3 };
  let youPose: Pose;
  if (t >= REV) youPose = breathe;
  else if (setU <= 0) youPose = carry;
  else if (upU <= 0) youPose = mixPose(carry, SETDOWN, ease.inOut(setU));
  else youPose = mixPose(SETDOWN, breathe, ease.inOut(upU));
  const holding = t < REV && upU < 0.35;
  if (holding) youPose = reach(youPose, yScr[0], yScr[1], [rc[0] - rpx * 0.25, rc[1] + rpx * 0.35], [rc[0] + rpx * 0.15, rc[1] + rpx * 0.15], false, ys);
  const placedNow = rockCount(t);

  // ---------------- COUNTING (side): writes DAY n, sits beside it, watches the tide take it
  const kC = t < REV ? k : 5;
  const [w0, w1] = writeWin(kC);
  const wp = clamp((t - w0) / (w1 - w0));
  const kPrev = Math.min(kC, 4);
  const prevSit = kC > 0 ? 1 - clamp((t - (kC < 5 ? B[kC] : 78)) / (kC < 5 ? 0.08 * bl(kPrev) + 0.5 : 4)) : 0;
  const toSit = clamp((t - w1) / (kC < 5 ? 0.16 * bl(kC) : 8));
  const writing = t >= w0 - 2 && t < w1;
  const cSide = Wp(-2.75 + (writing ? 0.4 * Math.sin(wp * Math.PI) : 0), -1.12);
  const cP = mix3(cSide, unpj(TOPCAM, 165, 1765), ru);
  const cs = heroS(c, cP), cScr = pj(c, cP);
  // the text in the sand for this beat
  const txt = kC < 5 ? `DAY ${kC + 1}` : "DAY 365";
  const tp: TextP = { A: mix3(TEXT_S.A, TEXT_T.A, ru), adv: lerp(TEXT_S.adv, TEXT_T.adv, ru), h: lerp(TEXT_S.h, TEXT_T.h, ru), th: lerp(TH_S, TH_T, ru) };
  const tb = tBase(tp.th), tu = tUp(tp.th);
  const glyphs: { ch: string; C: V3; i: number }[] = [];
  { let x = 0; for (const ch of txt) { if (ch !== " ") glyphs.push({ ch, i: glyphs.length, C: add3(add3(tp.A, tb, (x + 0.5) * tp.adv), tu, tp.h / 2) }); x += ch === " " ? 0.6 : 1; } }
  const nG = glyphs.length, gpos = wp * nG, gi = Math.min(nG - 1, Math.floor(gpos)), gf = gpos - gi;
  // the stick tip runs over the glyph being written (little up/down strokes)
  const tipS = pj(c, add3(add3(glyphs[gi].C, tb, (gf - 0.5) * tp.adv * 0.7), tu, Math.sin(gf * Math.PI * 3) * tp.h * 0.4));
  let cPose: Pose = mixPose(WRITE, SIT, ease.inOut(toSit));
  if (writing) {
    const sh = J(cScr[0], cScr[1], WRITE, false, cs).sh;
    const dx = tipS[0] - sh[0], dy = tipS[1] - sh[1], n = Math.hypot(dx, dy) || 1, armL = Math.min(120 * cs, n * 0.6);
    cPose = reach(WRITE, cScr[0], cScr[1], [sh[0] + (dx / n) * armL, sh[1] + (dy / n) * armL], [sh[0] + 40 * cs, sh[1] + 120 * cs], false, cs);
    if (prevSit > 0) cPose = mixPose(cPose, SIT, ease.inOut(prevSit));
  }
  const cHand = J(cScr[0], cScr[1], cPose, false, cs).wN;
  const stickTip: V = writing && prevSit < 0.5 ? [tipS[0], tipS[1]] : [cHand[0] + 150 * cs, cHand[1] + 40 * cs];
  // the sand the tide has run over since this text was written
  const washR = maxReach(w0, t);
  const washD = wPath(c, [...XS.map((X): V3 => [X, 0, -edgeOff(X, washR) + 0.15]), [1500, 0, 3000], [-1500, 0, 3000]]);

  // ---------------- top-down pictograms and labels
  const figA = clamp((eNow - 30) / 18), symA = clamp((eNow - 44) / 18), wT = ease.inOut(clamp((eNow - 36) / 30));
  const dirScr = (() => { const a = pj(c, Wp(0, 10)), b = pj(c, Wp(0, 20)); return (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI; })();
  const tipAl = ROCKS[Math.max(0, Math.min(ROCKS.length, Math.floor(placedNow)) - 1)].al;
  const youTop = pj(c, Wp(0, Math.max(tipAl + 0.15, 4 * ROW)));
  const cTopS = pj(c, cP);
  const youHead = J(yScr[0], yScr[1], youPose, false, ys).head, cHead = J(cScr[0], cScr[1], cPose, false, cs).head;
  const youLab = lerpV([youHead[0], youHead[1] - 66 * ys], [youTop[0], youTop[1] - 44], wT);
  const cLab = lerpV([cHead[0], cHead[1] - 66 * cs], [cTopS[0] + 34, cTopS[1] - 52], wT);

  // ---------------- rocks sorted far to near, YOU at his depth
  const newest = Math.floor(placedNow);
  const items = ROCKS.slice(0, newest).map((rk, i) => ({ rk, d: pj(c, rk.at)[2], i })).sort((a, b) => b.d - a.d);
  const youD = yScr[2];
  const rockEl = (it: { rk: Rock; i: number }) => {
    const pop = t >= 84 && it.i >= 5 ? clamp((placedNow - it.i) / 6) : 1;
    return <RockG key={`r${it.i}`} c={c} rk={it.rk} at={it.rk.at} gold={gold * (it.i < 5 ? 0.6 : 1)} k={0.6 + 0.4 * ease.out(pop)} />;
  };
  const youSide = (
    <g opacity={1 - figA}>
      <Hero x={yScr[0]} y={yScr[1]} s={ys} look={YOU_LOOK} pose={youPose} shadow={0.3}
        behind={holding ? () => (
          <g transform={`scale(${1 / ys} ${1 / ys}) translate(${-yScr[0]} ${-yScr[1]})`}><RockG c={c} rk={youRock} at={rockAt} lift={rockLift} gold={0} /></g>
        ) : undefined} />
    </g>
  );
  const landT = t < REV ? B[kY] + 0.63 * L : -99, splashU = (t - landT) / 10;
  const lineEnd = Math.max(0.3, (Math.min(newest, 5) - 1) * ROW + 0.5);
  const jettyFoam = placedNow > 5.5 ? wPath(c, [Wp(-1.95, 1.0), Wp(1.95, 1.0), Wp(1.95, tipAl + 0.6), Wp(-1.95, tipAl + 0.6)]) : newest > 0 ? wPath(c, [Wp(-0.55, 0.3), Wp(0.55, 0.3), Wp(0.55, lineEnd), Wp(-0.55, lineEnd)]) : "";

  return (
    <g>
      <defs>
        <linearGradient id="d2t-sky" gradientUnits="userSpaceOnUse" x1="0" y1={hz - 560} x2="0" y2={hz}>
          <stop offset="0" stopColor="#0a0809" /><stop offset="0.55" stopColor="#3a2418" /><stop offset="0.88" stopColor="#8a4e26" /><stop offset="1" stopColor="#c87a3a" />
        </linearGradient>
        <linearGradient id="d2t-sea" gradientUnits="userSpaceOnUse" x1="0" y1={Math.max(-4000, hz)} x2="0" y2={Math.max(-4000, hz) + 760}>
          <stop offset="0" stopColor="#5d6168" /><stop offset="0.25" stopColor="#36414a" /><stop offset="1" stopColor="#1f2d37" />
        </linearGradient>
        <linearGradient id="d2t-rock" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#77777d" /><stop offset="0.6" stopColor="#45454b" /><stop offset="1" stopColor="#25252a" />
        </linearGradient>
        <filter id="d2t-soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={5} /></filter>
        <mask id="d2t-wash" maskUnits="userSpaceOnUse" x={-300} y={-300} width={1680} height={2520}>
          <rect x={-300} y={-300} width={1680} height={2520} fill="#fff" />
          <path d={washD} fill="#000" filter="url(#d2t-soft)" />
        </mask>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#141210" />
      {/* sky + low sun (side view only) */}
      {hz > 0 && <rect x={0} y={0} width={1080} height={hz + 2} fill="url(#d2t-sky)" />}
      {sunVis && <Glow at={[sunP[0], sunP[1]]} r={620} color={GOLD} a={0.32} />}
      {sunVis && <circle cx={sunP[0]} cy={sunP[1]} r={50} fill="#ffd98a" />}
      {/* the beach and the sea */}
      <path d={sandD} fill="#2b2620" />
      <path d={wetD} fill="#1d1b19" />
      {sheet && <path d={sheet} fill="#6f8796" opacity={0.28} />}
      <path d={seaD} fill="url(#d2t-sea)" />
      {swells.map((d, i) => <path key={`s${i}`} d={d} fill="#9fb3bf" opacity={0.13} />)}
      <path d={wedge} fill={GOLD} opacity={0.07 + 0.06 * gold} />
      {flecks.map((f, i) => <path key={`f${i}`} d={f.d} fill="#ffd27a" opacity={f.o * pathA} />)}
      {breakers.map((d, i) => <path key={`b${i}`} d={d} fill="#e8eef2" opacity={0.75} />)}
      <path d={foam(0.55 * (1 + 2 * ru))} fill="#dfe7ec" opacity={0.25} />
      <path d={foam(0.2 * (1 + 2.5 * ru))} fill="#f2f6f8" opacity={0.75} />
      {/* DAY n in the sand (masked where the tide has run over it since it was written) */}
      {t >= w0 && <g mask="url(#d2t-wash)">
        {glyphs.map((g) => {
          const q = clamp(gpos - g.i);
          if (q <= 0) return null;
          const p0 = pj(c, g.C), px = pj(c, add3(g.C, tb, 0.01)), py = pj(c, add3(g.C, tu, -0.01)), mu = tp.h / 72;
          const ax = ((px[0] - p0[0]) / 0.01) * (tp.adv / 64), bx = ((px[1] - p0[1]) / 0.01) * (tp.adv / 64);
          const cx = ((py[0] - p0[0]) / 0.01) * mu, dy = ((py[1] - p0[1]) / 0.01) * mu;
          return (
            <g key={`g${g.i}`} transform={`matrix(${ax} ${bx} ${cx} ${dy} ${p0[0]} ${p0[1]})`}>
              <clipPath id={`d2t-gc${g.i}`}><rect x={-60} y={-60} width={120 * q} height={120} /></clipPath>
              <g clipPath={`url(#d2t-gc${g.i})`} fontFamily={SANS} fontWeight={900} fontSize={100} textAnchor="middle">
                <text x={-3} y={33} fill="#060505">{g.ch}</text>
                <text x={0} y={36} fill="#a99f8d" stroke="#5f574b" strokeWidth={3}>{g.ch}</text>
              </g>
            </g>
          );
        })}
      </g>}
      {/* the stone line / jetty */}
      {jettyFoam && <path d={jettyFoam} fill="#e6edf1" opacity={0.18} />}
      {items.filter((it) => t >= REV || it.d > youD).map(rockEl)}
      {t < REV + 20 && youSide}
      {items.filter((it) => t < REV && it.d <= youD).map(rockEl)}
      {splashU > 0 && splashU < 1 && youRock.at[2] > 0.1 && <path d={wPath(c, ring(youRock.at, 0.45 + 0.6 * splashU, 20, 0.8))} fill="none" stroke="#eef4f7" strokeWidth={3} opacity={1 - splashU} />}
      {splashU > 0.1 && splashU < 0.9 && [0, 1, 2].map((i) => { const v = (t - landT) / 8; return <circle key={`sw${i}`} cx={youHead[0] - 30 + i * 14 - v * 30 * (i - 1)} cy={youHead[1] - 20 + v * v * 40 - v * 30} r={5} fill="#cfe3ee" opacity={1 - v} />; })}
      {/* the sunlit end of the jetty (success) */}
      {gold > 0 && symA > 0 && <Glow at={[youTop[0], youTop[1]]} r={190} color={GOLD} a={0.35 * gold * symA} />}
      {symA > 0 && <TopFig x={youTop[0]} y={youTop[1]} ang={dirScr} you op={symA} k={1.35} />}
      {/* COUNTING */}
      <g opacity={1 - figA}>
        <line x1={cHand[0]} y1={cHand[1]} x2={stickTip[0]} y2={stickTip[1]} stroke="#0b0b0d" strokeWidth={9 * cs} strokeLinecap="round" />
        <line x1={cHand[0]} y1={cHand[1]} x2={stickTip[0]} y2={stickTip[1]} stroke="#7a6a52" strokeWidth={5 * cs} strokeLinecap="round" />
        <Hero x={cScr[0]} y={cScr[1]} s={cs} look={CNT_LOOK} pose={cPose} shadow={0.3} />
      </g>
      {symA > 0 && <TopFig x={cTopS[0]} y={cTopS[1]} ang={dirScr + 25} you={false} sit op={symA} k={1.4} />}
      {night > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#03050c" opacity={night} />}
      <LabelTag x={clamp(cLab[0], 140, 950)} y={cLab[1]} who="counting" />
      <LabelTag x={clamp(youLab[0], 80, 1000)} y={youLab[1]} who="you" gold={gold > 0.5} />
    </g>
  );
};
