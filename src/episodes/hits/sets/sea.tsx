// The sea set (scenes 1 and 4 of "What hits you now will carry you later"): dawn sky, a low-poly sea, the breaking wave,
// foam, the world under the surface, the beach at +x, the camera for every sea beat and the world anchors where the 2D
// figures and the wave words are drawn.
//
// The wave: its crest line runs along z and it travels toward +x (the shore). Each frame its cross-section is built from
// 15 control points that morph through four keyframes of a curl stage c (0 swell, 0.5 steep face with the lip throwing,
// 1 barrel with the lip in the water, 2 whitewater bore), smoothed (Chaikin) and swept along z in rows. Rows can have
// their own c (a peel), height (a shoulder) and crest offset. Everything is a pure function of the frame f; randomness
// is a hash of stable indices, so stills and the render match.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { clamp, ease, lerp, track } from "../../../kit/core";
import { Cam3, CamKey3, LOOK, V3, camTrack, project, seeded } from "../engine";
import { Q, SCENES } from "../events";
import { Anchor, Env, SetApi } from "./types";

// ---------------------------------------------------------------- small math
type C3 = [number, number, number];
const sstep = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (a: number, b = 0, c = 0) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1440662683) + 0x2545f491) | 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const vnoise = (x: number, z: number, s = 0) => {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hash(xi, zi, s), hash(xi + 1, zi, s), u), lerp(hash(xi, zi + 1, s), hash(xi + 1, zi + 1, s), u), v);
};
const C = (hex: string): C3 => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const mixC = (a: C3, b: C3, t: number): C3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mulC = (a: C3, k: number): C3 => [a[0] * k, a[1] * k, a[2] * k];
const grad = (stops: [number, C3][], k: number): C3 => {
  if (k <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) if (k <= stops[i][0]) { const [a, ca] = stops[i - 1], [b, cb] = stops[i]; return mixC(ca, cb, (k - a) / (b - a)); }
  return stops[stops.length - 1][1];
};
const ramp = (stops: [number, number][], k: number) => {
  if (k <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) if (k <= stops[i][0]) { const [a, va] = stops[i - 1], [b, vb] = stops[i]; return lerp(va, vb, (k - a) / (b - a)); }
  return stops[stops.length - 1][1];
};
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));

// ---------------------------------------------------------------- world constants
export const XB = 300; // the beach waterline (x); the shore scene happens there, far from the open-sea action at x ~ 0
const SUN_A = norm([-0.69, 0.17, -0.7]); // low dawn sun behind the waves (backlights the lip)
const SUN_T = norm([-0.2, 0.085, -1]); // tube beat: the sun sits in the open end of the barrel, down the line
export const seaSun = (f: number): V3 => (f >= 606 && f < 700 ? SUN_T : SUN_A);

/** gentle chop on the open sea (m) */
const chop = (x: number, z: number, f: number) => {
  const t = f / 30;
  return 0.1 * Math.sin(x * 0.45 + z * 0.15 - t * 2.0) + 0.07 * Math.sin(-x * 0.23 + z * 0.41 - t * 1.5 + 1.3) + 0.05 * Math.sin(x * 0.8 - z * 0.55 - t * 2.7 + 4.1) + 0.14 * Math.sin(x * 0.12 + z * 0.02 - t * 0.95);
};
/** the beach surface (m); the sand mesh adds a few cm of facet jitter */
export const sandY = (x: number, z: number) => (x - XB) * 0.05 + 2.6 * sstep(XB + 35, XB + 80, x) + 0.05 * Math.sin(z * 0.3 + x * 0.2);

// ---------------------------------------------------------------- the wave cross-section
// control points (x forward toward the shore, y up) in units of the wave height, from the toe of the face, up the face,
// along the underside of the lip (the barrel ceiling), round the tip, back over the top of the lip, the crest, down the back.
type P2 = [number, number];
const K0: P2[] = [[1.9, 0], [1.3, 0.1], [0.8, 0.3], [0.45, 0.47], [0.3, 0.54], [0.2, 0.575], [0.14, 0.59], [0.1, 0.595], [0.06, 0.6], [0.02, 0.6], [-0.03, 0.6], [-0.1, 0.6], [-0.8, 0.45], [-1.8, 0.14], [-3.0, 0]];
const K05: P2[] = [[1.3, 0], [0.8, 0.1], [0.38, 0.32], [0.12, 0.62], [0.06, 0.84], [0.16, 0.97], [0.34, 0.99], [0.5, 0.94], [0.52, 1.0], [0.42, 1.05], [0.25, 1.08], [0.02, 1.05], [-0.6, 0.8], [-1.6, 0.25], [-2.8, 0]];
const K1: P2[] = [[0.62, 0], [0.34, 0.07], [0.1, 0.28], [-0.02, 0.6], [0.1, 0.9], [0.48, 1.02], [0.92, 0.78], [1.12, -0.2], [1.22, 0.45], [1.06, 0.95], [0.55, 1.12], [0.05, 1.08], [-0.6, 0.8], [-1.6, 0.25], [-2.8, 0]];
const K2: P2[] = [[1.35, 0], [1.26, 0.08], [1.17, 0.19], [1.08, 0.27], [1.0, 0.31], [0.92, 0.32], [0.84, 0.32], [0.76, 0.32], [0.69, 0.31], [0.62, 0.3], [0.56, 0.28], [0.48, 0.24], [0.3, 0.14], [0.1, 0.05], [-0.1, 0]];
const KEYS: [number, P2[]][] = [[0, K0], [0.5, K05], [1, K1], [2, K2]];
const LAND = 1.1; // the lip lands this many wave heights ahead of the crest base
const ctrlAt = (c: number): number[][] => {
  c = clamp(c, 0, 2);
  let i = 0;
  while (i < KEYS.length - 2 && c > KEYS[i + 1][0]) i++;
  const [ca, A] = KEYS[i], [cb, B] = KEYS[i + 1], t = (c - ca) / (cb - ca);
  return A.map((p, k) => [lerp(p[0], B[k][0], t), lerp(p[1], B[k][1], t), k]);
};
const chaikin = (pts: number[][]) => {
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; out.push(a.map((v, d) => v * 0.75 + b[d] * 0.25), a.map((v, d) => v * 0.25 + b[d] * 0.75)); }
  out.push(pts[pts.length - 1]);
  return out;
};
const NS = 60; // samples per cross-section (15 -> 30 -> 60)
const ROW = 1.5; // row spacing along the crest (m)

type Wave = {
  seed: number; f: number; H: number; c: number; xcOf: (f: number) => number; // crest-base x as a function of the frame
  zI: number; peel: number; zMin: number; zMax: number; wob: number; jit: number; // crest wobble (m), facet jitter (x H)
  fCrash: number; collapseF: number; // frame the lip lands at zI (Infinity = not in this shot), frames from c = 1 to c = 2
  peelBehind?: number; shoulder?: [number, number]; glow: number; glowBase: number; faceGlow?: number;
};
const rowParams = (w: Wave, z: number) => {
  let H = w.H * (1 + 0.05 * Math.sin(z * 0.07 + w.seed * 2.1));
  const dz = Math.abs(z - w.zI);
  let c = w.c - w.peel * dz;
  const age = w.f - w.fCrash - w.peel * dz * w.collapseF; // frames since the lip landed on this row (< 0 = not yet)
  if (w.peelBehind !== undefined && z > w.peelBehind) c = Math.max(c, 1 + (z - w.peelBehind) * 0.05);
  if (w.shoulder) { const t = sstep(w.shoulder[0], w.shoulder[1], z); H *= lerp(1, 0.2, t); c = lerp(c, 0.15, t); }
  H *= lerp(0.12, 1, sstep(w.zMin, w.zMin + 30, z) * sstep(w.zMax, w.zMax - 30, z));
  const wob = w.wob * Math.sin(z * 0.043 + w.seed * 1.7);
  return { H, c: clamp(c, 0, 2), xc: w.xcOf(w.f) + wob, wob, age };
};
type Prof = ReturnType<typeof rowParams> & { xs: number[]; ys: number[]; ks: number[] };
const profile = (w: Wave, z: number, j = -1): Prof => {
  const rp = rowParams(w, z), pts = chaikin(chaikin(ctrlAt(rp.c)));
  const xs: number[] = [], ys: number[] = [], ks: number[] = [];
  for (let i = 0; i < NS; i++) {
    let x = rp.xc + pts[i][0] * rp.H, y = pts[i][1] * rp.H;
    if (j >= 0 && i > 0 && i < NS - 1) { x += (hash(i, j, w.seed) - 0.5) * w.jit * rp.H; y += (hash(i, j, w.seed + 77) - 0.5) * w.jit * rp.H; }
    y += chop(x, z, w.f) * (1 - sstep(0, 0.12 * rp.H, y));
    xs.push(x); ys.push(y); ks.push(pts[i][2]);
  }
  return { ...rp, xs, ys, ks };
};
const firstK = (p: Prof, k: number) => { for (let i = 0; i < NS; i++) if (p.ks[i] >= k) return i; return NS - 1; };
/** water height under (x, z) from one wave: the face below the overhang or the back slope; null = off the wave */
const waveSurf = (w: Wave, x: number, z: number): number | null => {
  const p = profile(w, z);
  let best: number | null = null;
  for (let i = 0; i < NS - 1; i++) {
    if (p.ks[i] > 3.4 && p.ks[i] < 11) continue;
    const x0 = p.xs[i], x1 = p.xs[i + 1];
    if (x0 === x1 || (x - x0) * (x - x1) > 0) continue;
    const y = lerp(p.ys[i], p.ys[i + 1], (x - x0) / (x1 - x0));
    if (best === null || y < best) best = y;
  }
  return best;
};
/** a point on the wave face at a fraction of its height (for the words) */
const faceAt = (w: Wave, z: number, yFrac: number): V3 => {
  const p = profile(w, z), target = yFrac * p.H;
  let top = 0;
  for (let i = 0; i < NS - 1; i++) {
    if (p.ks[i] > 4.5) break;
    if (p.ys[i] > p.ys[top]) top = i;
    if (p.ys[i] <= target && p.ys[i + 1] >= target) { const t = (target - p.ys[i]) / (p.ys[i + 1] - p.ys[i]); return [lerp(p.xs[i], p.xs[i + 1], t) + 0.3, target, z]; }
  }
  return [p.xs[top] + 0.3, p.ys[top], z]; // the face is lower than asked: its highest point
};

// ---------------------------------------------------------------- the waves of each beat (the story times come from Q)
// scene 1: an 18 m wave; the lip lands at x = W1XL (between the surfers) on Q.crash, then it rolls on as a bore
const W1H = 18, W1XL = -1.0;
const xcW1 = (f: number) => { const s = (f - Q.crash) / 30; return W1XL - LAND * W1H + 2.5 * s + (s > 0 ? 1.5 * s * s : 0); };
const w1 = (f: number): Wave => ({
  seed: 1, f, H: W1H * lerp(1, 0.72, sstep(115, 180, f)), c: f <= Q.crash ? lerp(0.55, 1, Math.pow(Math.max(0, f) / Q.crash, 1.3)) : 1 + (f - Q.crash) / 40,
  xcOf: xcW1, zI: 0, peel: 0.0035, zMin: -170, zMax: 110, wob: 0.8, jit: 0.012, fCrash: Q.crash, collapseF: 40, glow: 2.4, glowBase: 0.12,
});
// montage: four 5.5-7 m waves; the lip of each lands 10 frames after its Q.montage beat
const MON_START = [SCENES.sea2[0], Q.montage[1], Q.montage[2], Q.montage[3]]; // 510, 532, 551, 570
const MON_H = [6, 5.5, 6.5, 7];
const monBeat = (f: number) => (f < MON_START[1] ? 0 : f < MON_START[2] ? 1 : f < MON_START[3] ? 2 : 3);
const monImpact = (i: number) => Q.montage[i] + 10;
const monWave = (i: number, f: number): Wave => {
  const imp = monImpact(i), H = MON_H[i];
  return {
    seed: 10 + i, f, H, c: f < imp ? clamp(1 + (f - imp) / 20, 0.3, 1) : 1 + (f - imp) / 16, xcOf: (g) => -0.6 - LAND * H + (4.5 / 30) * (g - imp),
    zI: 0, peel: 0.012, zMin: -90, zMax: 90, wob: 0.8, jit: 0.012, fCrash: imp, collapseF: 16, glow: 2, glowBase: 0.15,
  };
};
// the biggest wave: rises on Q.rise, YOU drops in on Q.pop, a 20 m barrel peels down the line (-z) through the tube beat
const BIG_H = 20;
const zY = (f: number) => (f < 608 ? 0 : f < Q.exit ? (-9 * (f - 608)) / 30 : -24.6 - 0.32 * (f - Q.exit) - 0.025 * (f - Q.exit) ** 2);
const xcBig = (f: number) => -7.5 + (7 / 30) * (f - Q.pop);
const bigWave = (f: number): Wave => {
  const r = sstep(Q.rise[0], Q.rise[1] + 2, f);
  const c = f < 606 ? lerp(0, 0.5, r) : f < Q.tube[0] ? lerp(0.5, 1, ease.inOut((f - 606) / (Q.tube[0] - 606))) : 0.985 + 0.015 * Math.sin(f * 0.16);
  return {
    seed: 0, f, H: lerp(9, BIG_H, r), c, xcOf: xcBig, zI: 0, peel: f < 606 ? 0.003 : 0, zMin: -110, zMax: 70, wob: 0.6, jit: f < 606 ? 0.012 : 0.005, fCrash: Infinity, collapseF: 30,
    peelBehind: f >= Q.pop ? zY(f) + 17 : undefined, shoulder: f >= 606 ? [-22, -48] : undefined, glow: f >= 606 ? 1.0 : 2.4, glowBase: f >= 606 ? 0.22 : 0.12, faceGlow: f >= 606 ? 0.9 : 0.35,
  };
};
// the shore: a 3 m whitewater bore pushes YOU onto the sand
const BORE_H = 3.2;
const xcBore = (f: number) => XB - 16 + (f - 700) * (14 / 52);
const boreFront = (f: number) => xcBore(f) + lerp(K1[0][0], K2[0][0], 0.75) * BORE_H;
const boreWave = (f: number): Wave => ({
  seed: 30, f, H: BORE_H * (1 - sstep(XB - 3, XB + 3, boreFront(f))), c: 1.75, xcOf: xcBore, zI: 0, peel: 0, zMin: -120, zMax: 120, wob: 1.2, jit: 0.012, fCrash: Infinity, collapseF: 30, glow: 0, glowBase: 0,
});
// the loop: a new wave rises off the beach; at the last frame it is the frame-0 wave shifted by DX_END
const DX_END = XB + 1.2;
const lookWave = (f: number): Wave => ({
  ...w1(0), f, H: W1H * lerp(0.25, 1, sstep(744, 900, f)), c: lerp(0, w1(0).c, sstep(800, 900, f)), xcOf: (g) => xcW1(0) + DX_END - (5 / 30) * (900 - g),
});
const wavesAt = (f: number): Wave[] => (f < 360 ? [w1(f)] : f < 510 ? [] : f < Q.rise[0] ? [monWave(monBeat(f), f)] : f < 700 ? [bigWave(f)] : f < 800 ? [boreWave(f), lookWave(f)] : [lookWave(f)]);

/** height of the water surface at (x, z) on frame f (chop + waves) */
export const seaWaterY = (x: number, z: number, f: number) => {
  let y = chop(x, z, f);
  for (const w of wavesAt(f)) { const s = waveSurf(w, x, z); if (s !== null) y = Math.max(y, s); }
  return y;
};

// ---------------------------------------------------------------- the figures
type Fig = { p: V3; mode: Anchor["mode"]; dir: V3; look?: V3; board?: V3; boardFwd?: V3; spin?: number };
const YOU1Z = 0.6;
const xYou1 = (f: number) => track(f, [{ f: 0, v: 0.4 }, { f: 56, v: 0.1 }, { f: 98, v: -1.8, e: "linear" }, { f: 150, v: -5.4, e: "linear" }, { f: 162, v: -6.2, e: "linear" }, { f: 180, v: -7.2, e: "linear" }]);
const you1 = (f: number): Fig => {
  const x = xYou1(f), z = YOU1Z, wy = seaWaterY(x, z, f);
  if (f < 64) { const k = sstep(Q.duck[0], 64, f), a = -0.5 * k; return { p: [x, wy - 0.3 * k, z], mode: "prone", dir: [-Math.cos(a), Math.sin(a), 0] }; }
  if (f < 156) {
    const d = f < 150 ? lerp(0.35, 1.5, sstep(64, 84, f)) : lerp(1.5, 0.1, sstep(150, 156, f));
    const a = f < 84 ? -0.5 * (1 - sstep(64, 84, f)) : f >= 148 ? 0.4 * sstep(148, 152, f) : 0;
    return { p: [x, -d, z], mode: "under", dir: [-Math.cos(a), Math.sin(a), 0] };
  }
  return { p: [x, wy, z], mode: "prone", dir: [-1, 0, 0] };
};
const youMon = (f: number): Fig => {
  const i = monBeat(f), t = f - monImpact(i), x = -0.03 * (f - MON_START[i]), wy = seaWaterY(x, 0, f);
  if (t < -4) return { p: [x, wy, 0], mode: "prone", dir: [-1, 0, 0] };
  if (t < -1) { const k = sstep(-4, -1, t), a = -0.5 * k; return { p: [x, wy - 0.25 * k, 0], mode: "prone", dir: [-Math.cos(a), Math.sin(a), 0] }; }
  const k = sstep(-1, 5, t), a = -0.5 * (1 - k);
  return { p: [x, -lerp(0.3, 1.2, k), 0], mode: "under", dir: [-Math.cos(a), Math.sin(a), 0] };
};
const youRise = (f: number): Fig => {
  const th = Math.PI * (1 - sstep(Q.rise[0], Q.rise[0] + 8, f)), x = 0.05 * Math.max(0, f - (Q.rise[0] + 3));
  return { p: [x, seaWaterY(x, 0, f), 0], mode: "prone", dir: [Math.cos(th), 0, Math.sin(th)] };
};
const rideRel = (f: number) => {
  const tube = (g: number) => 0.28 + 0.03 * Math.sin((g - Q.tube[0]) * 0.09);
  if (f < Q.tube[0]) return lerp(0.42, 0.28, ease.inOut((f - Q.pop) / (Q.tube[0] - Q.pop)));
  if (f < Q.exit) return tube(f);
  return lerp(tube(Q.exit), 0.5, sstep(Q.exit, 700, f));
};
const youRide = (f: number): Fig => {
  const z = zY(f), rp = rowParams(bigWave(f), z), x = rp.xc + rideRel(f) * rp.H;
  const th = f < Q.tube[0] ? lerp(0, 1.3, ease.inOut((f - Q.pop) / (Q.tube[0] - Q.pop))) : 1.38 + 0.08 * Math.sin(f * 0.09);
  const drop = f < Q.tube[0] ? -0.35 * Math.sin(Math.PI * clamp((f - Q.pop) / (Q.tube[0] - Q.pop))) : 0;
  return { p: [x, seaWaterY(x, z, f), z], mode: "stand", dir: norm([Math.cos(th), drop, -Math.sin(th)]) };
};
const youBeach = (f: number): Fig => {
  const z = YOU1Z;
  if (f < 752) { const x = Math.min(boreFront(f) - 0.9, XB - 0.4); return { p: [x, Math.max(seaWaterY(x, z, f), sandY(x, z)), z], mode: "stand", dir: [1, 0, 0] }; }
  if (f < 790) {
    const x = lerp(XB - 0.4, XB + 1.6, ease.inOut((f - 752) / 38)), y = sandY(x, z);
    return { p: [x, y, z], mode: "stand", dir: [1, 0, 0], board: [x, y + 1.0, z + 0.3], boardFwd: [1, 0, 0] };
  }
  const x = XB + 1.6;
  return { p: [x, sandY(x, z), z], mode: "stand", dir: [1, 0, 0], look: f < 806 ? [1, 0, 0] : [-1, 0, 0], board: [x + 0.7, sandY(x + 0.7, z - 0.4) + 1.0, z - 0.4], boardFwd: [0, 1, 0] };
};
/** YOU on frame f */
export const youAt = (f: number): Fig => (f < 360 ? you1(f) : f < Q.rise[0] ? youMon(Math.max(510, f)) : f < Q.pop ? youRise(f) : f < 700 ? youRide(f) : youBeach(f));
const FIGHTS0: V3 = [-1.2, 0, -4.6];
const fightsAt = (f: number): Fig => {
  if (f < Q.crash) return { p: [FIGHTS0[0], seaWaterY(FIGHTS0[0], FIGHTS0[2], f), FIGHTS0[2]], mode: f < Q.standUp[0] ? "prone" : "stand", dir: [-1, 0, 0] };
  if (f < Q.under[1]) {
    const a = (f - Q.crash) / 30, k = sstep(0, 0.25, a), spin = a * 560 + 90 * Math.sin(a * 2);
    const p: V3 = [FIGHTS0[0] + 0.55 * a + 0.6 * Math.sin(a * 4.3), lerp(0.3, -0.7 - 0.6 * (0.5 + 0.5 * Math.sin(a * 3.1 + 1)), k), FIGHTS0[2] + 0.6 * Math.sin(a * 2.3)];
    const r = (spin * Math.PI) / 180;
    return { p, mode: "tumble", dir: [Math.cos(r), Math.sin(r), 0], spin };
  }
  const x = XB + 1.8, z = -2.0;
  if (f < Q.witness[0]) return { p: [x, sandY(x, z), z], mode: "hidden", dir: [-1, 0, 0] };
  return { p: [x, sandY(x, z), z], mode: "sit", dir: [-1, 0, 0], board: [x + 0.8, sandY(x + 0.8, z + 0.5) + 0.08, z + 0.5], boardFwd: norm([0.3, 0, 1]) };
};
const BEACH_P: V3[] = [[XB + 3.0, 0, 4.6], [XB + 4.6, 0, 1.0], [XB + 3.4, 0, -7.0]];

// ---------------------------------------------------------------- camera
const S1: CamKey3[] = [
  { f: 0, pos: [5.3, 0.6, 5.57], target: [-1.39, 3.5, -1.22], fov: 80 },
  { f: 70, pos: [3.8, 0.7, 5.0], target: [-2.6, 4.1, -1.5], fov: 78, e: "inOut" },
  { f: 80, pos: [3.6, 0.3, 5.0], target: [-2.8, 1.8, -1.4], fov: 78, e: "in" },
  { f: 98, pos: [3.0, -2.4, 5.0], target: [-2.0, -1.0, -0.5], fov: 76, roll: -3, e: "inOut" },
  { f: 150, pos: [-1.5, -2.5, 5.5], target: [-5.5, -1.0, -0.5], fov: 76, roll: 2, e: "linear" },
  { f: 162, pos: [-7.5, 1.1, 10.5], target: [-3.0, 2.0, -6], fov: 74, e: "inOut" },
  { f: 180, pos: [-8.6, 1.2, 10.5], target: [-3.6, 2.2, -6], fov: 74, e: "linear" },
];
const monCam = (f: number): Cam3 => {
  const i = monBeat(f), imp = monImpact(i), s = [1, -1, 1, -1][i], roll = [-5, 6, -6, 4][i];
  return camTrack(f, [
    { f: imp - 13, pos: [3.9, 0.6, 3.0 * s], target: [-5, 3.0, -3.2 * s], fov: 72, roll },
    { f: imp - 2, pos: [3.2, 0.5, 2.4 * s], target: [-5, 3.6, -3 * s], fov: 70, roll, e: "out" },
    { f: imp + 1, pos: [1.6, -0.5, 3.6 * s], target: [-1.2, 0.0, -0.6 * s], fov: 72, roll: roll * 0.5, e: "in" },
    { f: imp + 3, pos: [0.4, -2.0, 4.4 * s], target: [-0.8, -0.6, 0], fov: 74, roll: 0, e: "out" },
    { f: imp + 9, pos: [0.0, -2.2, 4.2 * s], target: [-1.2, -0.5, 0], fov: 74, roll: -roll * 0.4, e: "linear" },
  ]);
};
const riseCam = (f: number): Cam3 => {
  const y = youAt(f).p, px = y[0] + 4.2, pz = 9.5, k = sstep(Q.rise[0], 606, f);
  return { pos: [px, seaWaterY(px, pz, f) + lerp(1.0, 1.4, k), pz], target: [y[0] - 3, y[1] + lerp(5, 7.5, k), -3], fov: 74 };
};
const tubeCam = (f: number): Cam3 => {
  const z = zY(f), rp = rowParams(bigWave(f), z), H = rp.H, ex = sstep(Q.exit, 700, f);
  return {
    pos: [rp.xc + lerp(0.37, 0.6, ex) * H, lerp(0.24, 0.4, ex) * H, z + lerp(9, 14, ex)],
    target: [rp.xc + lerp(0.33, 0.45, ex) * H, lerp(0.19, 0.24, ex) * H, z - 25], fov: 80, roll: 3 * Math.sin(f * 0.05),
  };
};
const shoreCam = (f: number): Cam3 => { const y = youAt(f).p, k = sstep(700, 744, f); return { pos: [y[0] + lerp(9.5, 7.5, k), 1.5, lerp(7.5, 6.5, k)], target: [y[0] - 2, 1.6, -1], fov: 62 }; };
const cam0 = camTrack(0, S1);
const END: CamKey3[] = [
  { f: 744, pos: [XB + 5.5, 1.7, 15], target: [XB + 0.5, 1.4, -5], fov: 62 },
  { f: 800, pos: [XB + 5.0, 1.65, 13.5], target: [XB + 0.5, 1.4, -5], fov: 62, e: "linear" },
  { f: 822, pos: [XB + 9, 2.6, 13], target: [XB - 9, 5.5, -5], fov: 72, e: "inOut" },
  { f: 899, pos: add(cam0.pos, [DX_END, 0.35, 0]), target: add(cam0.target, [DX_END, 0.35, 0]), fov: cam0.fov, e: "inOut" },
];
export const seaCam = (f: number): Cam3 => {
  if (f < 360) return camTrack(f, S1);
  if (f < Q.rise[0]) return monCam(Math.max(510, f));
  if (f < 606) return riseCam(f);
  if (f < Q.tube[0]) {
    const a = riseCam(606), b = tubeCam(f), t = ease.inOut((f - 606) / (Q.tube[0] - 606));
    const l = (p: V3, q: V3): V3 => [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
    return { pos: l(a.pos, b.pos), target: l(a.target, b.target), fov: lerp(a.fov, b.fov, t), roll: lerp(0, b.roll ?? 0, t) };
  }
  if (f < 700) return tubeCam(f);
  if (f < 744) return shoreCam(f);
  return camTrack(f, END);
};
export const seaUnder = (cam: Cam3, f: number) => cam.pos[1] < chop(cam.pos[0], cam.pos[2], f) - 0.02;

// ---------------------------------------------------------------- geometry helpers
const ICO = (() => { const g = new THREE.IcosahedronGeometry(1, 0); const a = Array.from(g.getAttribute("position").array as Float32Array); g.dispose(); return a; })();
class Buf {
  p: number[] = [];
  c: number[] = [];
  /** a faceted foam chunk (icosahedron) */
  chunk(x: number, y: number, z: number, r: number, ra: number, rb: number, col: C3, sy = 1) {
    const ca = Math.cos(ra), sa = Math.sin(ra), cb = Math.cos(rb), sb = Math.sin(rb);
    for (let v = 0; v < ICO.length; v += 3) {
      const X = ICO[v] * ca + ICO[v + 2] * sa, Z = -ICO[v] * sa + ICO[v + 2] * ca, Y = ICO[v + 1];
      this.p.push(x + X * r, y + (Y * cb - Z * sb) * r * sy, z + (Y * sb + Z * cb) * r);
      const sh = 0.86 + 0.14 * hash(v / 9, Math.floor(ra * 100));
      this.c.push(col[0] * sh, col[1] * sh, col[2] * sh);
    }
  }
  tri(a: V3, b: V3, c: V3, ca: C3, cb: C3, cc: C3) { this.p.push(...a, ...b, ...c); this.c.push(...ca, ...cb, ...cc); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}
const gridIndex = (nx: number, nz: number) => {
  const idx: number[] = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d); }
  return idx;
};

// ---------------------------------------------------------------- wave mesh + its foam
const WAVE_STOPS: [number, C3][] = [[0, C("#1d5a6e")], [1.5, C("#164a58")], [3, C("#1d6a70")], [4.5, C("#2a827e")], [6, C("#4aa597")], [6.9, C("#7cc4b6")], [7.4, C("#e6f3f1")], [8.2, C("#eef6f5")], [9.5, C("#8ccbc2")], [11, C("#2b6f75")], [12.5, C("#1d5a6e")], [14, C("#1d5a6e")]];
const THIN: [number, number][] = [[0, 0], [2, 0], [3, 0.12], [4, 0.3], [5, 0.55], [6, 0.85], [7, 1], [8.2, 1], [9.5, 0.7], [10.5, 0.4], [11.5, 0.15], [13, 0]];
const FOAM_C = C(LOOK.foam), STREAK_C = C("#9cc6c4"), GLOW_TEAL: C3 = [0.04, 0.36, 0.28], FACE_GLOW: C3 = [0.012, 0.11, 0.095], GLOW_GOLD: C3 = [2.1, 1.25, 0.42], SPRAY_C: C3 = [1.1, 0.85, 0.6];

const waveChunks = (w: Wave, p: Prof, z: number, j: number, cam: Cam3, under: boolean, foam: Buf, spray: Buf) => {
  if (Math.abs(z - cam.pos[2]) > 90) return;
  const H = p.H, c = p.c, f = w.f, s = w.seed * 131;
  const R = (m: number, q: number) => hash(j, m * 16 + q, s);
  // foam along the lip while it throws
  if (c > 0.35 && c < 1.25) {
    const iT = firstK(p, 7), n = c < 0.6 ? 1 : 2;
    for (let m = 0; m < n; m++) {
      const i = clamp(iT - 3 + Math.floor(R(m, 0) * 8), 0, NS - 1);
      foam.chunk(p.xs[i] + (R(m, 1) - 0.5) * 0.03 * H, p.ys[i] + (R(m, 2) - 0.4) * 0.03 * H, z + (R(m, 3) - 0.5) * ROW, H * 0.02 * (0.6 + 0.9 * R(m, 4)), R(m, 5) * 6 + f * 0.05, R(m, 6) * 6, mulC(FOAM_C, 0.92 + 0.08 * R(m, 7)));
    }
  }
  // whitewater on top of a broken wave
  if (c > 1.25) {
    const a = firstK(p, 4), b = firstK(p, 11);
    for (let m = 0; m < 3; m++) {
      const i = a + Math.floor(R(m + 4, 0) * (b - a)), bob = Math.sin(f * 0.2 + R(m + 4, 1) * 9) * 0.04 * H;
      foam.chunk(p.xs[i], p.ys[i] + bob, z + (R(m + 4, 2) - 0.5) * ROW, Math.max(H, 9) * 0.03 * (0.5 + R(m + 4, 3)), R(m + 4, 4) * 6 + f * 0.08, R(m + 4, 5) * 6, FOAM_C);
    }
  }
  // offshore spray blown back off the crest, lit by the low sun
  if (!under && w.glow > 0 && c > 0.35 && c < 1.1) {
    const iC = firstK(p, 10.5);
    for (let m = 0; m < 2; m++) {
      const ph = (f * 0.03 + R(m + 8, 0)) % 1, k = 1 - ph;
      spray.chunk(p.xs[iC] - ph * 0.2 * H, p.ys[iC] + 0.01 * H + ph * 0.08 * H, z + (R(m + 8, 1) - 0.5) * ROW, H * 0.012 * k * (0.5 + R(m + 8, 2)), R(m + 8, 3) * 6, f * 0.1, mulC(SPRAY_C, k * 0.8));
    }
  }
  if (!(p.age > 0)) return;
  const ageS = p.age / 30, hs = Math.sqrt(H / 18), dS = Math.min(1, H / 12);
  const xL = w.xcOf(f - p.age) + p.wob + LAND * H, front = p.xs[0] + 1;
  // the lip explodes where it lands (slow-motion ballistic chunks)
  if (ageS < 2.4) {
    for (let m = 0; m < 5; m++) {
      const vx = (2 + 6 * R(m + 10, 0)) * hs, vy = (5 + 9 * R(m + 10, 1)) * hs, vz = (R(m + 10, 2) - 0.5) * 3;
      const y = 0.3 + vy * ageS - 0.5 * 5.4 * ageS * ageS;
      if (y < -0.4) continue;
      foam.chunk(xL + vx * ageS, y, z + (R(m + 10, 3) - 0.5) * ROW + vz * ageS, H * 0.022 * (0.4 + R(m + 10, 4)) * (1 + 0.5 * ageS), R(m + 10, 5) * 6 + ageS * 4, R(m + 10, 6) * 6 + ageS * 3, FOAM_C);
    }
  }
  // the churn: foam rolling forward and down under the bore (what the camera sees from under water)
  const near = under && Math.abs(z - cam.pos[2]) < 30, n = near ? 30 : 7;
  for (let m = 0; m < n; m++) {
    const q = m + 20, u = R(q, 0), k0 = sstep(0, 0.5, ageS);
    const cx = lerp(xL - 0.3 * H * dS, front, u), cy = -1.3 * dS * (0.35 + 0.65 * R(q, 1)), rad = (0.4 + 1.5 * R(q, 2)) * dS;
    const ang = R(q, 3) * 6.283 - ageS * (2.5 + 3 * R(q, 4));
    const x = lerp(xL, cx + rad * Math.cos(ang), k0), y = lerp(0.3, Math.min(0.5, cy + rad * Math.sin(ang)), k0);
    const zz = z + (R(q, 5) - 0.5) * ROW * 1.2 + 0.3 * Math.sin(ageS * 2 + R(q, 5) * 6);
    const r = H * (near ? 0.011 : 0.018) * (0.4 + R(q, 6)) * Math.exp(-ageS / 3.5);
    if (r > 0.025) foam.chunk(x, y, zz, r, R(q, 7) * 6 + ageS * 3, ageS * 2, mulC(FOAM_C, 0.9 + 0.1 * R(q, 8)));
  }
};

const buildWave = (w: Wave, cam: Cam3, sun: V3, under: boolean, foam: Buf, spray: Buf) => {
  const zs: number[] = [];
  for (let z = w.zMin; z <= w.zMax + 1e-6; z += ROW) zs.push(z);
  const R = zs.length, pos = new Float32Array(R * NS * 3), col = new Float32Array(R * NS * 3), glo = new Float32Array(R * NS * 3);
  const [cx, cy, cz] = cam.pos;
  for (let j = 0; j < R; j++) {
    const z = zs[j], p = profile(w, z, j);
    waveChunks(w, p, z, j, cam, under, foam, spray);
    if (under) continue;
    const white = sstep(1.0, 1.3, p.c), gFade = 1 - sstep(1.0, 1.2, p.c), streak = sstep(0.55, 0.8, vnoise(z * 0.3, w.seed * 3.1, 5));
    for (let i = 0; i < NS; i++) {
      const o = (j * NS + i) * 3, x = p.xs[i], y = p.ys[i], k = p.ks[i];
      pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
      let c = grad(WAVE_STOPS, k);
      if (k > 0.6 && k < 4.2) c = mixC(c, STREAK_C, 0.5 * streak * sstep(0.6, 1.4, k) * (1 - sstep(3.4, 4.2, k)));
      if (white > 0) c = mixC(c, FOAM_C, white * (0.55 + 0.45 * hash(i, j, 99)));
      col[o] = c[0]; col[o + 1] = c[1]; col[o + 2] = c[2];
      const th = ramp(THIN, k) * gFade;
      if (white > 0) { const wv = white * 0.3 * (0.6 + 0.4 * hash(i, j, 98)); glo[o] = wv * 1.05; glo[o + 1] = wv; glo[o + 2] = wv * 0.92; }
      if (w.faceGlow) { const fg = w.faceGlow * sstep(0.4, 1.8, k) * (1 - sstep(4.2, 5.4, k)) * gFade; glo[o] += FACE_GLOW[0] * fg; glo[o + 1] += FACE_GLOW[1] * fg; glo[o + 2] += FACE_GLOW[2] * fg; }
      if (th > 0) {
        const dx = x - cx, dy = y - cy, dz = z - cz, l = Math.hypot(dx, dy, dz) || 1;
        const d = Math.max(0, (dx * sun[0] + dy * sun[1] + dz * sun[2]) / l), g = th * (w.glowBase + w.glow * d ** 6), gc = mixC(GLOW_TEAL, GLOW_GOLD, sstep(0.5, 0.95, th));
        glo[o] += gc[0] * g; glo[o + 1] += gc[1] * g; glo[o + 2] += gc[2] * g;
      }
    }
  }
  if (under) return null;
  const P = new THREE.BufferAttribute(pos, 3), I = new THREE.Uint32BufferAttribute(gridIndex(NS, R), 1);
  const main = new THREE.BufferGeometry(); main.setAttribute("position", P); main.setAttribute("color", new THREE.BufferAttribute(col, 3)); main.setIndex(I);
  const glow = new THREE.BufferGeometry(); glow.setAttribute("position", P); glow.setAttribute("color", new THREE.BufferAttribute(glo, 3)); glow.setIndex(I);
  return { main, glow };
};

// ---------------------------------------------------------------- the sea surface
const SKY_GOLD = C("#ffc98a"), TUBE_REFL = C("#d9b277");
const SEA_CELL = 1.2, SEA_LIN = 33 * SEA_CELL + 0.01;
const SEA_OFF = (() => {
  const lin: number[] = [];
  for (let i = -33; i <= 33; i++) lin.push(i * SEA_CELL);
  const far: number[] = [];
  let d = SEA_CELL, x = 33 * SEA_CELL;
  while (x < 1600) { d *= 1.13; x += d; far.push(x); }
  return [...far.map((v) => -v).reverse(), ...lin, ...far];
})();
const SEA_IDX = gridIndex(SEA_OFF.length, SEA_OFF.length);
const SEA_DEEP = C("#113d4b"), SEA_MID = C("#24687a"), SEA_HI = C("#4a96a0"), UNDER_WIN = C("#d2f1ea"), UNDER_MIRROR = C("#2a6e77"), WHITE: C3 = [1, 1, 1];
type Zone = { z: number; xL: number; xF: number; fade: number };
const buildSea = (f: number, cam: Cam3, under: boolean, waves: Wave[], sun: V3) => {
  const N = SEA_OFF.length, cx = Math.round(cam.pos[0] / SEA_CELL) * SEA_CELL, cz = Math.round(cam.pos[2] / SEA_CELL) * SEA_CELL;
  const pos = new Float32Array(N * N * 3), col = new Float32Array(N * N * 3), beach = f >= 690, tube = f >= Q.pop && f < 700;
  for (let j = 0; j < N; j++) {
    const z = cz + SEA_OFF[j], lj = Math.abs(SEA_OFF[j]) <= SEA_LIN;
    const zones: Zone[] = [];
    for (const w of waves) {
      const rp = rowParams(w, z);
      if (rp.age > 0 && rp.H > 0.5) zones.push({ z, xL: w.xcOf(f - rp.age) + rp.wob + (LAND - 0.35) * rp.H, xF: rp.xc + lerp(0.62, 0.9, clamp(rp.c - 1)) * rp.H + 1, fade: 1 - sstep(150, 260, rp.age) });
    }
    for (let i = 0; i < N; i++) {
      const x = cx + SEA_OFF[i], o = (j * N + i) * 3, lin = lj && Math.abs(SEA_OFF[i]) <= SEA_LIN;
      const h = chop(x, z, f) + (lin ? (hash(Math.round(x / SEA_CELL), Math.round(z / SEA_CELL), 3) - 0.5) * 0.1 : 0);
      pos[o] = x; pos[o + 1] = h; pos[o + 2] = z;
      let white = 0;
      for (const zn of zones) {
        if (x < zn.xL - 2 || x > zn.xF) continue;
        const s = clamp((x - zn.xL) / Math.max(1, zn.xF - zn.xL)), n = vnoise(x * 0.3, z * 0.3, 7) * 0.6 + vnoise(x * 0.9, z * 0.9, 9) * 0.4;
        white = Math.max(white, sstep(0.62 - 0.35 * s, 0.72 - 0.35 * s, n) * zn.fade);
      }
      if (beach) { const d = Math.abs(x - (XB - 0.8 + 0.6 * Math.sin(z * 0.21 + f * 0.06))); white = Math.max(white, (1 - sstep(0, 2.4, d)) * sstep(0.35, 0.6, vnoise(x * 0.6, z * 0.4, 11))); }
      let c: C3;
      if (under) { const dep = Math.max(0.2, h - cam.pos[1]), win = 1 - sstep(0.8, 1.35, Math.hypot(x - cam.pos[0], z - cam.pos[2]) / dep); c = mixC(mulC(mixC(UNDER_MIRROR, UNDER_WIN, win), 0.85 + 0.3 * hash(i, j, 17)), WHITE, white * 0.9); }
      else {
        const vx = x - cam.pos[0], vy = h - cam.pos[1], vz = z - cam.pos[2], l = Math.hypot(vx, vy, vz) || 1;
        const fres = Math.pow(1 - Math.abs(vy) / l, 5), glint = Math.pow(Math.max(0, (vx * sun[0] + vz * sun[2]) / l), 24);
        const refl = tube ? TUBE_REFL : mulC(skyCol([vx / l, Math.abs(vy) / l, vz / l], sun), 0.75);
        c = mixC(grad([[0, SEA_DEEP], [0.5, SEA_MID], [1, SEA_HI]], (h + 0.35) / 0.7), refl, fres * (tube ? 0.75 : 0.55));
        c = [c[0] + SKY_GOLD[0] * glint * 0.35, c[1] + SKY_GOLD[1] * glint * 0.35, c[2] + SKY_GOLD[2] * glint * 0.35];
        c = mixC(c, FOAM_C, white * 0.92);
      }
      col[o] = c[0]; col[o + 1] = c[1]; col[o + 2] = c[2];
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setIndex(SEA_IDX);
  return g;
};

// ---------------------------------------------------------------- under water: seabed, light shafts, bubbles
const buildUnder = (f: number, cam: Cam3) => {
  // seabed
  const n = 49, cell = 3, bx = Math.round(cam.pos[0] / cell) * cell, bz = Math.round(cam.pos[2] / cell) * cell;
  const pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), lo = C("#143a3e"), hi = C("#2c5a54");
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = bx + (i - 24) * cell, z = bz + (j - 24) * cell, o = (j * n + i) * 3, nn = vnoise(x * 0.08, z * 0.08, 21);
    pos[o] = x; pos[o + 1] = -13 + nn * 2.5 + (hash(Math.round(x / cell), Math.round(z / cell), 23) - 0.5) * 0.5; pos[o + 2] = z;
    const c = mixC(lo, hi, nn); col[o] = c[0]; col[o + 1] = c[1]; col[o + 2] = c[2];
  }
  const bed = new THREE.BufferGeometry();
  bed.setAttribute("position", new THREE.BufferAttribute(pos, 3)); bed.setAttribute("color", new THREE.BufferAttribute(col, 3)); bed.setIndex(gridIndex(n, n));
  // light shafts: additive quads hanging from the surface, slanted by the sun, turned to face the camera
  const sh = new Buf(), S = 6, gx0 = Math.floor(cam.pos[0] / S), gz0 = Math.floor(cam.pos[2] / S), axis = norm([0.28, -1, 0.12]);
  for (let gx = gx0 - 5; gx <= gx0 + 5; gx++) for (let gz = gz0 - 5; gz <= gz0 + 5; gz++) {
    const h1 = hash(gx, gz, 41);
    if (h1 > 0.5) continue;
    const top: V3 = [(gx + hash(gx, gz, 42)) * S, 0, (gz + hash(gx, gz, 44)) * S], bot = add(top, mul(axis, 26)), mid = mul(add(top, bot), 0.5);
    const dist = Math.hypot(...sub(cam.pos, mid)), side = norm(cross(axis, norm(sub(cam.pos, mid)))), wd = 0.25 + 0.9 * hash(gx, gz, 43);
    const fl = (0.6 + 0.4 * Math.sin(f * 0.07 + h1 * 40)) * (1 - sstep(12, 34, dist)) * sstep(3, 8, dist), ct = mulC([0.045, 0.1, 0.095], fl), cb: C3 = [0, 0, 0];
    const a = add(top, mul(side, -wd / 2)), b = add(top, mul(side, wd / 2)), c = add(bot, mul(side, wd * 0.8)), d = add(bot, mul(side, -wd * 0.8));
    sh.tri(a, b, c, ct, ct, cb); sh.tri(a, c, d, ct, cb, cb);
  }
  // bubbles: a trail from YOU while he is under, and fizz around him
  const bu = new Buf(), BC: C3 = [0.85, 0.97, 1];
  for (let k = 0; k < 45; k++) {
    const e = Math.floor(f / 1.5) - k, te = e * 1.5, ys = youAt(te);
    if (ys.mode !== "under") continue;
    const age = f - te, p: V3 = [ys.p[0] + (hash(e, 3, 5) - 0.5) * 0.6, ys.p[1] + 0.2 + age * 0.045, ys.p[2] + (hash(e, 4, 5) - 0.5) * 0.6];
    if (p[1] > -0.05) continue;
    bu.chunk(p[0], p[1], p[2], 0.03 + 0.06 * hash(e, 5, 5), e, age * 0.2, BC);
  }
  for (let k = 0; k < 90; k++) { // drifting specks everywhere (scale and depth cue)
    const x = cam.pos[0] + (hash(k, 1, 51) - 0.5) * 24, z = cam.pos[2] + (hash(k, 2, 51) - 0.5) * 24 - 6, y = -0.4 - ((hash(k, 3, 51) * 9 - f * 0.02) % 9 + 9) % 9;
    bu.chunk(x, y, z, 0.02 + 0.03 * hash(k, 4, 51), k, f * 0.05, mulC(BC, 0.7));
  }
  return { bed, shafts: sh.geo(), bubbles: bu.geo() };
};

// ---------------------------------------------------------------- sky, sun, distant land
const skyCol = (d: V3, sun: V3): C3 => {
  const el = d[1], lo = C(LOOK.dawnLow), hi = C(LOOK.dawnHigh);
  const base = el >= 0 ? mixC(lo, hi, Math.pow(Math.min(1, el / 0.9), 0.5)) : mixC(lo, C("#6b4a3a"), sstep(0, -0.3, el));
  const s = Math.max(0, dot(d, sun)), g = Math.pow(s, 8) * 0.8 + Math.pow(s, 120) * 3 + Math.exp(-Math.abs(el) * 14) * 0.4;
  return [base[0] + SKY_GOLD[0] * g, base[1] + SKY_GOLD[1] * g, base[2] + SKY_GOLD[2] * g];
};
const FOG_ABOVE = (() => { const lo = C(LOOK.dawnLow); return "#" + new THREE.Color(lo[0] + SKY_GOLD[0] * 0.4, lo[1] + SKY_GOLD[1] * 0.4, lo[2] + SKY_GOLD[2] * 0.4).getHexString(); })();
const skyGeo = (sun: V3) => {
  const g = new THREE.SphereGeometry(2400, 48, 24), p = g.getAttribute("position"), col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const c = skyCol(norm([p.getX(i), p.getY(i), p.getZ(i)]), sun); col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
};
const HALO = (() => {
  const b = new Buf(), n = 48, ci: C3 = [0.75, 0.46, 0.22], co: C3 = [0, 0, 0];
  for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2; b.tri([0, 0, 0], [Math.cos(a0), Math.sin(a0), 0], [Math.cos(a1), Math.sin(a1), 0], ci, co, co); }
  return b.geo();
})();
const LAND_GEO = (() => { // a few far headlands on the horizon, faceted and dark (fog turns them to haze)
  const b = new Buf(), rnd = seeded(77), col = C("#3b3f4a");
  const spots: [number, number, number, number][] = [[-900, -1500, 260, 70], [-1250, -900, 200, 55], [-300, -1700, 180, 40], [500, -1600, 220, 60]];
  for (const [x, z, r, h] of spots) for (let k = 0; k < 5; k++) b.chunk(x + (rnd() - 0.5) * r, -10, z + (rnd() - 0.5) * r * 0.5, r * (0.4 + 0.4 * rnd()), rnd() * 6, 0, mulC(col, 0.8 + 0.3 * rnd()), (h / r) * (0.6 + 0.6 * rnd()));
  return b.geo();
})();

// ---------------------------------------------------------------- the beach (static)
const BEACH_GEO = (() => {
  const xs: number[] = [], zs: number[] = [];
  for (let x = XB - 30; x <= XB + 90; x += 2.5) xs.push(x);
  for (let z = -160; z <= 160; z += 4) zs.push(z);
  const pos = new Float32Array(xs.length * zs.length * 3), col = new Float32Array(xs.length * zs.length * 3), dry = C("#ddc9a6"), wet = C("#9c8768"), deep = C("#3c5a55");
  zs.forEach((z, j) => xs.forEach((x, i) => {
    const o = (j * xs.length + i) * 3, y = sandY(x, z) + (hash(i, j, 61) - 0.5) * 0.12;
    pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
    const c = mixC(mixC(dry, wet, 1 - sstep(XB + 1, XB + 4, x)), deep, sstep(XB - 1, XB - 12, x));
    col[o] = c[0]; col[o + 1] = c[1]; col[o + 2] = c[2];
  }));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setIndex(gridIndex(xs.length, zs.length));
  return g;
})();
const WOOD = "#e4e0d6", DARK = "#2a2b30";
const Tower: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p} rotation={[0, -0.35, 0]}>
    {[[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]].map(([x, z], i) => <mesh key={i} position={[x, 1.6, z]}><boxGeometry args={[0.18, 3.2, 0.18]} /><meshStandardMaterial color={WOOD} flatShading roughness={0.9} /></mesh>)}
    <mesh position={[0, 3.25, 0]}><boxGeometry args={[3.1, 0.2, 3.1]} /><meshStandardMaterial color={WOOD} flatShading roughness={0.9} /></mesh>
    <mesh position={[0, 4.2, 0]}><boxGeometry args={[2.3, 1.7, 2.3]} /><meshStandardMaterial color="#f1eee8" flatShading roughness={0.8} /></mesh>
    <mesh position={[-1.17, 4.4, 0]}><boxGeometry args={[0.04, 0.6, 1.7]} /><meshStandardMaterial color={DARK} flatShading /></mesh>
    <mesh position={[0, 5.45, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[2.2, 0.8, 4]} /><meshStandardMaterial color="#d9d4ca" flatShading roughness={0.8} /></mesh>
    <mesh position={[-2.3, 1.6, 0]} rotation={[0, 0, -0.8]}><boxGeometry args={[4.4, 0.12, 0.9]} /><meshStandardMaterial color={WOOD} flatShading roughness={0.9} /></mesh>
    {[-1.5, 1.5].map((z, i) => <mesh key={i} position={[0, 3.75, z]}><boxGeometry args={[3.1, 0.08, 0.08]} /><meshStandardMaterial color={WOOD} flatShading /></mesh>)}
  </group>
);
const Umbrella: React.FC<{ p: V3; tilt?: number }> = ({ p, tilt = 0.12 }) => (
  <group position={p} rotation={[tilt, 0, -tilt]}>
    <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.04, 0.04, 2.4, 6]} /><meshStandardMaterial color={DARK} flatShading /></mesh>
    <mesh position={[0, 2.45, 0]}><coneGeometry args={[1.7, 0.55, 10]} /><meshStandardMaterial color="#efe9dc" flatShading roughness={0.8} /></mesh>
  </group>
);
const Beach: React.FC = () => {
  const y = (x: number, z: number): V3 => [x, sandY(x, z), z];
  return (
    <>
      <mesh geometry={BEACH_GEO}><meshStandardMaterial vertexColors flatShading roughness={1} /></mesh>
      <Tower p={y(XB + 4.5, -32)} />
      <Umbrella p={y(XB + 4.6, -16)} />
      <Umbrella p={y(XB + 11, 9)} tilt={-0.1} />
      <mesh position={add(y(XB + 3.6, -14.2), [0, 0.02, 0])} rotation={[0, 0.3, 0]}><boxGeometry args={[1.0, 0.04, 1.9]} /><meshStandardMaterial color="#d8d2c6" flatShading /></mesh>
      <mesh position={add(y(XB + 5.6, -17.5), [0, 0.25, 0])} rotation={[0, 0.2, 0]}><boxGeometry args={[0.7, 0.5, 0.45]} /><meshStandardMaterial color="#cfcac0" flatShading /></mesh>
    </>
  );
};

// ---------------------------------------------------------------- materials (shared)
const MAT = {
  wave: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.32, metalness: 0.05, side: THREE.DoubleSide }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  sea: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.28, metalness: 0.1 }),
  seaUnder: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  foam: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, emissive: new THREE.Color("#8aa3aa"), emissiveIntensity: 0.9 }),
  foamUnder: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, emissive: new THREE.Color("#b5e6e6"), emissiveIntensity: 0.75, transparent: true, opacity: 0.72, depthWrite: false }),
  add: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }),
  bubble: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75 }),
  bed: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }),
  sky: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }),
  land: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }),
};

const buildFrame = (f: number, cam: Cam3, under: boolean, sun: V3) => {
  const waves = wavesAt(f), foam = new Buf(), spray = new Buf();
  const wg = waves.map((w) => buildWave(w, cam, sun, under, foam, spray)).filter((x): x is { main: THREE.BufferGeometry; glow: THREE.BufferGeometry } => x !== null);
  const out = { sea: buildSea(f, cam, under, waves, sun), waves: wg, foam: foam.geo(), spray: spray.geo(), under: under ? buildUnder(f, cam) : null };
  const dispose = () => {
    out.sea.dispose(); out.foam.dispose(); out.spray.dispose();
    out.waves.forEach((g) => { g.main.dispose(); g.glow.dispose(); });
    if (out.under) { out.under.bed.dispose(); out.under.shafts.dispose(); out.under.bubbles.dispose(); }
  };
  return { ...out, dispose };
};

// ---------------------------------------------------------------- the set
export const SeaSet: React.FC<{ f: number; cam: Cam3 }> = ({ f, cam }) => {
  const under = seaUnder(cam, f), sun = seaSun(f);
  const key = [f, ...cam.pos, ...cam.target, under ? 1 : 0].join(",");
  const b = useMemo(() => buildFrame(f, cam, under, sun), [key]);
  useEffect(() => () => b.dispose(), [b]);
  const sky = useMemo(() => skyGeo(sun), [sun]);
  useEffect(() => () => sky.dispose(), [sky]);
  const sunPos = add(cam.pos, mul(sun, 2200)), haloQ = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-sun[0], -sun[1], -sun[2])), [sun]);
  return (
    <>
      {under ? (
        <>
          <hemisphereLight args={["#bff3ff", "#05242c", 1.1]} />
          <directionalLight position={[8, 30, 6]} intensity={1.4} color="#c8f6ff" />
        </>
      ) : (
        <>
          <hemisphereLight args={["#a9bdd8", "#2a4550", 0.95]} />
          <directionalLight position={mul(sun, 100)} intensity={2.6} color="#ffc98a" />
          <mesh geometry={sky} material={MAT.sky} position={cam.pos} />
          <mesh position={sunPos}><sphereGeometry args={[34, 16, 10]} /><meshBasicMaterial color={[9, 6.4, 3.4]} toneMapped={false} fog={false} /></mesh>
          <mesh geometry={HALO} material={MAT.add} position={add(cam.pos, mul(sun, 2150))} quaternion={haloQ} scale={300} />
          <mesh geometry={LAND_GEO} material={MAT.land} />
        </>
      )}
      <mesh geometry={b.sea} material={under ? MAT.seaUnder : MAT.sea} />
      {b.waves.map((g, i) => (
        <React.Fragment key={i}>
          <mesh geometry={g.main} material={MAT.wave} />
          <mesh geometry={g.glow} material={MAT.glow} />
        </React.Fragment>
      ))}
      <mesh geometry={b.foam} material={under ? MAT.foamUnder : MAT.foam} />
      {!under && <mesh geometry={b.spray} material={MAT.add} />}
      {b.under && (
        <>
          <mesh geometry={b.under.bed} material={MAT.bed} />
          <mesh geometry={b.under.shafts} material={MAT.add} />
          <mesh geometry={b.under.bubbles} material={MAT.bubble} />
        </>
      )}
      {f >= 690 && <Beach />}
      {f >= 700 && !under && <directionalLight position={[60, 40, 70]} intensity={0.9} color="#ffe6c8" />}
    </>
  );
};

// ---------------------------------------------------------------- the contract
const env = (f: number): Env => {
  const c = seaCam(f);
  if (seaUnder(c, f)) return { bg: "#0b3c46", fog: { color: "#0e4d58", near: 0.5, far: 34 }, bloom: 0.9, exposure: 1.1 };
  const tube = f >= Q.pop && f < 700;
  return { bg: FOG_ABOVE, fog: { color: FOG_ABOVE, near: 150, far: 2300 }, bloom: tube ? 1.05 : 0.8, exposure: 1 };
};
const HIDE: Anchor = { feet: [0, 0, 0], facing: 1, mode: "hidden" };
const anchors = (f: number): Record<string, Anchor> => {
  const cam = seaCam(f);
  const fac = (p: V3, d: V3): 1 | -1 => { const a = project(cam, p), b = project(cam, add(p, d)); return b.x - a.x >= 0 ? 1 : -1; };
  const fig = (s: Fig): Anchor => {
    if (s.mode === "hidden") return { ...HIDE, feet: s.p };
    const fwd = s.boardFwd ?? s.dir, board = s.board ?? (s.mode === "prone" ? add(s.p, mul(s.dir, 0.25)) : s.p), nose = add(board, mul(fwd, 1.05));
    const extra: Record<string, V3 | number> = { board, nose, boardDir: add(nose, fwd) };
    if (s.spin !== undefined) extra.spin = s.spin;
    return { feet: s.p, facing: fac(s.p, s.look ?? s.dir), mode: s.mode, extra };
  };
  const you = youAt(f), out: Record<string, Anchor> = { you: fig(you), fights: fig(fightsAt(f)) };
  if (out.fights.mode === "sit" && out.fights.extra) out.fights.extra.broken = 1;
  // beach people: they turn to watch YOU come in
  BEACH_P.forEach((q, i) => {
    const p: V3 = [q[0], sandY(q[0], q[2]), q[2]];
    out[`beach${i + 1}`] = f >= Q.witness[0] && f < Q.witness[1] ? { feet: p, facing: fac(p, sub(you.p, p)), mode: "stand" } : { ...HIDE, feet: p };
  });
  // the wave words
  for (let k = 0; k < 4; k++) out[`word${k}`] = HIDE;
  if (f >= 510 && f < Q.rise[0]) {
    const i = monBeat(f);
    if (f < monImpact(i) - 1) out[`word${i}`] = { feet: faceAt(monWave(i, f), [-7, 7, -7, 7][i], 0.55), facing: 1, mode: "stand" };
  } else if (f >= Q.rise[0] && f < Q.pop) {
    const w = bigWave(f), Z = [-5, -14, 1, -8], Y = [0.7, 0.6, 0.4, 0.4];
    for (let k = 0; k < 4; k++) if (f >= Q.rise[0] + 3 + k * 3) out[`word${k}`] = { feet: faceAt(w, Z[k], Y[k]), facing: 1, mode: "stand" };
  }
  return out;
};
export const seaApi: SetApi = { range: [0, 900], cam: seaCam, env, anchors };
