// THEY CALLED IT LUCK.  The WORLD (contract v4): charcoal night sky with haze + a moon top light (gold dawn behind the summit
// after the trophy burst at 524), far ridges, the mid-ground gorge spires, the archers' cliff across the gorge (cold, hazy), the
// sheer cliff wall (strata, cracks, rim light, darker with depth) with its gorge floor, the summit plateau + its gold light, the
// 30 ARROWS (slow readable flights from the bows with a faint trail, embed + quiver + chips, big red words on dark plates, fire
// arrows #14-#19 with flames / embers / scorch, the snap of SNAP_I), the final burning arrow #30 NEVER (FinalArrow / NeverArrow),
// the gold SUCCESS trophy (Trophy) and the effects (chips, dust, embers, the #30 impact = the drop, gold burst, reveal shimmer).
//
// MIRROR (tl.MIRROR): the integrator mirrors the whole world group on screen. Every text drawn here is counter-flipped with
// tl.readable() and its rotation is mirrored too, so it reads left-to-right (never upside down) on screen.
//
// Draw order, back to front (every component takes t + cam and places itself):
//   <defs><LKWorldDefs/></defs>  Sky  MidCliff  FarCliff  [THEM archers on ARCHER_LEDGE]  Wall  Summit  Trophy
//   Arrows  NeverArrow(=FinalArrow)  [YOU]  Effects
// (NeverArrow before YOU so his hands grip it. Trophy: before YOU while it rests, after YOU while he holds it if you prefer.)
//
// Camera: screen = a + (world - c) * z (same as pushdown/world.tsx). World y grows DOWN, ground = 0, wall face = x 0 (rock left).
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import {
  ARCHERS, ARCHER_LEDGE, ARROW_ANG, ARROW_LEN, B, DROP, FINAL, FIRE, GOLD, MIRROR, N_ARROWS, RED, SANS, SNAP_F, SNAP_I, SUMMIT_Y,
  TROPHY, TROPHY_LIFT, arrowWord, arrowY, flightOf, hitF, isFire, readable, sm,
} from "./tl";

const TAU = Math.PI * 2, R2D = 180 / Math.PI;
const f1 = (n: number) => n.toFixed(1);
export type Cam = { cx: number; cy: number; ax: number; ay: number; z: number };
export const toScreen = (c: Cam, p: V): V => [c.ax + (p[0] - c.cx) * c.z, c.ay + (p[1] - c.cy) * c.z];
export const toLayer = (c: Cam, p: V, P: number): V => [c.ax + (p[0] - c.cx * P) * c.z, c.ay + (p[1] - c.cy * P) * c.z];
export const camTransform = (c: Cam, P = 1) =>
  `translate(${c.ax.toFixed(2)} ${c.ay.toFixed(2)}) scale(${c.z.toFixed(5)}) translate(${(-c.cx * P).toFixed(2)} ${(-c.cy * P).toFixed(2)})`;
/** visible world range (with margin m) */
export const viewX = (c: Cam, m = 0): [number, number] => [c.cx - c.ax / c.z - m, c.cx + (1080 - c.ax) / c.z + m];
export const viewY = (c: Cam, m = 0): [number, number] => [c.cy - c.ay / c.z - m, c.cy + (1920 - c.ay) / c.z + m];
const mixHex = (a: string, b: string, k: number) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp(k)));
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
};
/** pick a pre-defined blur filter so the glow is about `px` screen pixels at this zoom */
const blurId = (z: number, px: number) => {
  const w = px / Math.max(0.05, z);
  return w < 3 ? "lk-b2" : w < 6 ? "lk-b4" : w < 12 ? "lk-b8" : w < 24 ? "lk-b16" : "lk-b32";
};

/// ================================================================ arrows: timing + geometry (the public helpers)
const CA = Math.cos(ARROW_ANG), SA = Math.sin(ARROW_ANG);
/** unit vector from the wall out along an embedded shaft (up-right in world; up-LEFT on the mirrored screen) */
export const SHAFT_DIR: V = [CA, -SA];
/** a held / stood-on arrow: i = arrow index, load 0..1 (1 = YOU's full weight), at = where along the shaft (0 wall .. 1 nock),
 *  pull = optional world direction of the force on the shaft (default [0, 1] = straight down; during the 360 swing pass the unit
 *  vector from the grip to YOU's hip so the shaft bends toward him) */
export type Held = { i: number; load: number; at?: number; pull?: V };
export type HeldFn = (t: number) => Held[];
export type BowFn = (i: number) => V;
/** the final arrow (#30 = tl.FINAL) is NEVER_S x a normal arrow */
export const NEVER_I = FINAL, NEVER_S = 1.4;
/** shaft length of arrow i (world units) */
export const arrowLen = (i: number) => ARROW_LEN * (i >= FINAL ? NEVER_S : 1);
/** the frame arrow i embeds (v4: = tl.hitF) */
export const landF = (i: number) => hitF(i);
/** the frame arrow i leaves the bow (= hitF - flightOf: 20 f normal, 14 f for #30) */
export const releaseF = (i: number) => hitF(i) - flightOf(i);
/** frame arrow i catches the gold rim light in the reveal: bottom to top over 528..578 */
export const goldF = (i: number) => B.reveal[0] + (50 * (i - 1)) / (N_ARROWS - 1);
/** the final arrow is drawn on the big bow over this window (its flight starts at releaseF(FINAL) = 466) */
export const NEVER_DRAW: [number, number] = [B.drawFinal[0], B.drawFinal[1]];
const FINAL_REL = releaseF(FINAL);
const embedPt = (i: number): V => [0, arrowY(i)];

/** default nocked pose on the big archer's bow lightFinal..466: head ahead of the bow, the whole arrow slides back as the string is
 *  drawn (448..466). ang = angle of head -> nock (radians, SVG). The motion agent passes its own `nock` (cast.nock). */
export type NockFn = (t: number) => { head: V; ang: number } | null;
export const defaultNock: NockFn = (t) => {
  if (t < B.lightFinal[0] || t >= FINAL_REL) return null;
  const bow: V = [ARCHERS[0].x - 40, ARCHER_LEDGE.y - 160], tg = embedPt(FINAL);
  const d: V = [tg[0] - bow[0], tg[1] - bow[1]], L = Math.hypot(d[0], d[1]), u: V = [d[0] / L, d[1] / L];
  const draw = sm(NEVER_DRAW[0], NEVER_DRAW[1], t), shake = draw > 0.9 ? 1.4 * Math.sin(t * 4.1) : 0;
  return { head: [bow[0] + u[0] * (30 - 150 * draw), bow[1] + u[1] * (30 - 150 * draw) + shake], ang: Math.atan2(-u[1], -u[0]) };
};
/** default bow point: the archers take turns (big, a, b), bow at y -3500; #30 leaves from the default nock */
export const defaultBow: BowFn = (i) => (i >= FINAL ? defaultNock(FINAL_REL - 0.01)!.head : [ARCHERS[(i - 1) % 3].x - 30, ARCHER_LEDGE.y - 50]);

type Bez = [V, V, V, V];
const bez = (b: Bez, u: number): V => {
  const m = 1 - u, a = m * m * m, c = 3 * m * m * u, d = 3 * m * u * u, e = u * u * u;
  return [a * b[0][0] + c * b[1][0] + d * b[2][0] + e * b[3][0], a * b[0][1] + c * b[1][1] + d * b[2][1] + e * b[3][1]];
};
/** the flight path of an arrow (arc-length sampled): a gentle arc from the bow down to an approach point A on the embedded shaft
 *  line (at most ~850 out from the wall, i.e. inside the gorge), then a straight run along that line into the wall, so near YOU the
 *  arrow comes in flat (its word readable) and enters at exactly ARROW_ANG (no rotation snap on impact). */
type FPath = { pts: V[]; cum: number[]; len: number };
const pathCache = new Map<string, FPath>();
const flightPath = (from: V, to: V): FPath => {
  const key = `${from[0].toFixed(2)},${from[1].toFixed(2)},${to[0]},${to[1]}`;
  const hit = pathCache.get(key);
  if (hit) return hit;
  const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const La = Math.min(0.35 * dist, 850);
  const A: V = [to[0] + CA * La, to[1] - SA * La];
  const dA = Math.hypot(A[0] - from[0], A[1] - from[1]), D2 = Math.min(0.3 * dA, 340);
  const c: Bez = [from, [from[0] + (A[0] - from[0]) * 0.3, from[1] + (A[1] - from[1]) * 0.12 - Math.min(200, 0.08 * dist)], [A[0] + CA * D2, A[1] - SA * D2], A];
  const pts: V[] = [];
  for (let k = 0; k <= 40; k++) pts.push(bez(c, k / 40));
  for (let k = 1; k <= 6; k++) pts.push([lerp(A[0], to[0], k / 6), lerp(A[1], to[1], k / 6)]);
  const cum = [0];
  for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  const P = { pts, cum, len: cum[cum.length - 1] };
  if (pathCache.size > 600) pathCache.clear();
  pathCache.set(key, P);
  return P;
};
/** point + travel direction at arc-length fraction lam (0 bow .. 1 wall) */
const pathAt = (P: FPath, lam: number): { p: V; d: V } => {
  const L = clamp(lam) * P.len;
  let k = 1;
  while (k < P.cum.length - 1 && P.cum[k] < L) k++;
  const a = P.pts[k - 1], b = P.pts[k], u = (L - P.cum[k - 1]) / Math.max(1e-6, P.cum[k] - P.cum[k - 1]);
  return { p: [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], d: [b[0] - a[0], b[1] - a[1]] };
};
/** time warp along the path: normal arrows leave fast and arrive slower (~40% of the flight is spent on the last quarter, the
 *  readable part near YOU); the final arrow flies at an even slow-mo pace */
const flightU = (i: number, s: number) => (i >= FINAL ? s : s + 0.6 * s * (1 - s));
const flightStart = (i: number, bowPoint: BowFn, nock?: NockFn): V => {
  if (i >= FINAL && nock) { const n = nock(FINAL_REL - 0.01); if (n) return n.head; }
  return bowPoint(i);
};

export type ArrowPhase = "idle" | "flight" | "stuck" | "broken";
export type ArrowState = {
  i: number; phase: ArrowPhase;
  /** flight progress 0..1 (1 = in the wall), already time-warped */
  u: number;
  /** world point where the head meets the shaft (in the wall once stuck) */
  head: V;
  /** world angle (radians, SVG: y down) of the vector head -> nock */
  ang: number;
  /** frames since impact (negative before) */
  age: number;
  fire: boolean;
  /** gold rim 0..1 (reveal) */
  gold: number;
};
/** the state of arrow i at time t (bowPoint: the shooter's bow, from the motion agent; nock only matters for #30) */
export const arrowState = (i: number, t: number, bowPoint: BowFn = defaultBow, nock?: NockFn): ArrowState => {
  const lf = landF(i), rf = releaseF(i), fire = isFire(i), gold = sm(goldF(i), goldF(i) + 5, t);
  const tgt = embedPt(i);
  if (t < rf) return { i, phase: "idle", u: 0, head: flightStart(i, bowPoint, nock), ang: 0, age: t - lf, fire, gold: 0 };
  if (t < lf) {
    const u = flightU(i, (t - rf) / (lf - rf));
    const P = flightPath(flightStart(i, bowPoint, nock), tgt);
    const { p, d } = pathAt(P, u);
    return { i, phase: "flight", u, head: p, ang: Math.atan2(-d[1], -d[0]), age: t - lf, fire, gold: 0 };
  }
  // stuck: a damped quiver for ~10 frames (the final arrow ~20, harder)
  const a = t - lf, big = i >= FINAL;
  const wob = a < (big ? 22 : 11) ? (big ? 0.11 : 0.085) * Math.exp(-a / (big ? 5.5 : 2.8)) * Math.sin(a * (big ? 1.7 : 2.6)) : 0;
  const phase: ArrowPhase = i === SNAP_I && t >= SNAP_F ? "broken" : "stuck";
  return { i, phase, u: 1, head: tgt, ang: -ARROW_ANG - wob, age: a, fire, gold };
};
/** nock deflection (local +y = the shaft's clockwise normal) of an embedded arrow under `held`, incl. a quiver of the final arrow
 *  while it carries YOU (the 360 swing) */
const bendOf = (i: number, t: number, ang: number, held?: Held[]) => {
  if (!held) return 0;
  const big = i >= FINAL, nx = -Math.sin(ang), ny = Math.cos(ang);
  let d = 0, ld = 0;
  for (const h of held) {
    if (h.i !== i) continue;
    const pl = h.pull ?? [0, 1], k = pl[0] * nx + pl[1] * ny;
    d += (big ? 44 : 18) * clamp(h.load) * (0.45 + 0.55 * clamp(h.at ?? 0.7)) * k;
    ld += clamp(h.load);
  }
  if (big && ld > 0) d += 7 * Math.min(1, ld) * Math.sin(t * 1.9) + 3 * Math.min(1, ld) * Math.sin(t * 4.3 + 1);
  const m = big ? 58 : 24;
  return Math.max(-m, Math.min(m, d));
};
/** world point at fraction u (0 wall .. 1 nock) along arrow i's embedded shaft, including its bend under `held`. null if the
 *  arrow is not in the wall yet (or, for SNAP_I after the snap, u > 0.5: that half has fallen). For the motion agent's hands/feet. */
export const arrowPoint = (i: number, t: number, u: number, held?: Held[]): V | null => {
  const s = arrowState(i, t);
  if (s.phase === "idle" || s.phase === "flight") return null;
  if (s.phase === "broken" && u > 0.5) return null;
  const L = arrowLen(i), d = bendOf(i, t, s.ang, held);
  const lx = u * L, ly = d * u * u, c = Math.cos(s.ang), sn = Math.sin(s.ang);
  return [s.head[0] + lx * c - ly * sn, s.head[1] + lx * sn + ly * c];
};
/** the embedded shaft of arrow i as a world segment (wall point a -> nock b, straight chord incl. bend), or null if not in the
 *  wall. After the snap SNAP_I returns its short stub. */
export const arrowShaft = (i: number, t: number, held?: Held[]): { a: V; b: V; len: number } | null => {
  const s = arrowState(i, t);
  if (s.phase === "idle" || s.phase === "flight") return null;
  const u = s.phase === "broken" ? 0.5 : 1;
  const a = arrowPoint(i, t, 0, held)!, b = arrowPoint(i, t, u, held)!;
  return { a, b, len: arrowLen(i) * u };
};
/** the highest arrow in the wall at t (for a climber), 0 if none (the snapped SNAP_I still counts as its stub) */
export const topArrow = (t: number) => { let n = 0; for (let i = 1; i <= N_ARROWS; i++) if (t >= landF(i)) n = i; return n; };

// ================================================================ defs
const blur = (id: string, s: number) => (
  <filter id={id} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={s} /></filter>
);
export const LKWorldDefs: React.FC = () => (
  <>
    {blur("lk-b2", 2)}{blur("lk-b4", 4)}{blur("lk-b8", 8)}{blur("lk-b16", 16)}{blur("lk-b32", 32)}
    <linearGradient id="lk-night" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#09090c" /><stop offset="35%" stopColor="#121216" /><stop offset="62%" stopColor="#1a1a20" /><stop offset="100%" stopColor="#0b0b0e" />
    </linearGradient>
    <linearGradient id="lk-dawn" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#140f0b" /><stop offset="30%" stopColor="#2a1c10" /><stop offset="55%" stopColor="#5a3512" /><stop offset="72%" stopColor="#a8641e" /><stop offset="86%" stopColor="#3a2410" /><stop offset="100%" stopColor="#120c08" />
    </linearGradient>
    <radialGradient id="lk-haze"><stop offset="0%" stopColor="#5a5a66" stopOpacity={0.28} /><stop offset="60%" stopColor="#40404a" stopOpacity={0.09} /><stop offset="100%" stopColor="#30303a" stopOpacity={0} /></radialGradient>
    <radialGradient id="lk-moonhalo"><stop offset="0%" stopColor="#dfe4ee" stopOpacity={0.32} /><stop offset="18%" stopColor="#b8c0d0" stopOpacity={0.14} /><stop offset="55%" stopColor="#8a92a4" stopOpacity={0.04} /><stop offset="100%" stopColor="#8a92a4" stopOpacity={0} /></radialGradient>
    <radialGradient id="lk-moon" cx="42%" cy="40%"><stop offset="0%" stopColor="#f4f6fa" /><stop offset="70%" stopColor="#c9cfdb" /><stop offset="100%" stopColor="#9aa2b2" /></radialGradient>
    <linearGradient id="lk-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#dfe4ee" stopOpacity={0.1} /><stop offset="55%" stopColor="#c0c8d6" stopOpacity={0.05} /><stop offset="100%" stopColor="#a8b0c0" stopOpacity={0.01} /></linearGradient>
    <linearGradient id="lk-ridge" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1c1c22" /><stop offset="100%" stopColor="#101013" /></linearGradient>
    <linearGradient id="lk-mid" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1a1a20" /><stop offset="60%" stopColor="#121216" /><stop offset="100%" stopColor="#0c0c0f" /></linearGradient>
    <linearGradient id="lk-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1c1d23" /><stop offset="40%" stopColor="#131418" /><stop offset="100%" stopColor="#0a0a0d" /></linearGradient>
    {/* our wall: lighter at the face, dark into the rock; a separate overlay darkens the gorge bottom */}
    <linearGradient id="lk-rock" gradientUnits="userSpaceOnUse" x1={-1700} y1="0" x2="0" y2="0">
      <stop offset="0%" stopColor="#09090b" /><stop offset="55%" stopColor="#141418" /><stop offset="88%" stopColor="#1e1e23" /><stop offset="100%" stopColor="#2a2a31" />
    </linearGradient>
    <linearGradient id="lk-rockdeep" gradientUnits="userSpaceOnUse" x1="0" y1={-1500} x2="0" y2={0}>
      <stop offset="0%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.6} />
    </linearGradient>
    <linearGradient id="lk-rocktop" gradientUnits="userSpaceOnUse" x1="0" y1={SUMMIT_Y} x2="0" y2={SUMMIT_Y + 1100}>
      <stop offset="0%" stopColor="#6a6a78" stopOpacity={0.14} /><stop offset="100%" stopColor="#6a6a78" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="lk-faceband" gradientUnits="userSpaceOnUse" x1={-90} y1="0" x2="0" y2="0">
      <stop offset="0%" stopColor="#4a4a56" stopOpacity={0} /><stop offset="100%" stopColor="#4a4a56" stopOpacity={0.45} />
    </linearGradient>
    <linearGradient id="lk-strata" gradientUnits="userSpaceOnUse" x1={-1500} y1="0" x2="0" y2="0">
      <stop offset="0%" stopColor="#3a3a44" stopOpacity={0} /><stop offset="70%" stopColor="#3a3a44" stopOpacity={0.5} /><stop offset="100%" stopColor="#4a4a56" stopOpacity={0.9} />
    </linearGradient>
    <linearGradient id="lk-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#18181c" /><stop offset="30%" stopColor="#0d0d10" /><stop offset="100%" stopColor="#050506" /></linearGradient>
    <linearGradient id="lk-fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2c2c36" stopOpacity={0} /><stop offset="100%" stopColor="#2c2c36" stopOpacity={0.45} /></linearGradient>
    <linearGradient id="lk-gorgefog" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#26272e" stopOpacity={0} /><stop offset="70%" stopColor="#26272e" stopOpacity={0.22} /><stop offset="100%" stopColor="#2a2b33" stopOpacity={0.4} /></linearGradient>
    <radialGradient id="lk-dust"><stop offset="0%" stopColor="#9a9aa4" stopOpacity={0.5} /><stop offset="55%" stopColor="#6a6a74" stopOpacity={0.2} /><stop offset="100%" stopColor="#4a4a54" stopOpacity={0} /></radialGradient>
    <radialGradient id="lk-mote"><stop offset="0%" stopColor="#c8ccd6" stopOpacity={0.5} /><stop offset="100%" stopColor="#c8ccd6" stopOpacity={0} /></radialGradient>
    <radialGradient id="lk-fireglow"><stop offset="0%" stopColor="#ffb040" stopOpacity={0.6} /><stop offset="35%" stopColor="#ff7a1e" stopOpacity={0.22} /><stop offset="100%" stopColor="#ff5a10" stopOpacity={0} /></radialGradient>
    <radialGradient id="lk-ember"><stop offset="0%" stopColor="#ff8a2a" stopOpacity={0.7} /><stop offset="40%" stopColor="#ff5a14" stopOpacity={0.22} /><stop offset="100%" stopColor="#a02a08" stopOpacity={0} /></radialGradient>
    <radialGradient id="lk-soot"><stop offset="0%" stopColor="#000" stopOpacity={0.85} /><stop offset="55%" stopColor="#050403" stopOpacity={0.45} /><stop offset="100%" stopColor="#000" stopOpacity={0} /></radialGradient>
    <radialGradient id="lk-smoke"><stop offset="0%" stopColor="#5a5a62" stopOpacity={0.35} /><stop offset="100%" stopColor="#3a3a42" stopOpacity={0} /></radialGradient>
    <radialGradient id="lk-redglow"><stop offset="0%" stopColor={RED} stopOpacity={0.55} /><stop offset="45%" stopColor={RED} stopOpacity={0.16} /><stop offset="100%" stopColor={RED} stopOpacity={0} /></radialGradient>
    <radialGradient id="lk-goldglow"><stop offset="0%" stopColor="#fff2c8" stopOpacity={0.9} /><stop offset="20%" stopColor="#ffd36a" stopOpacity={0.45} /><stop offset="55%" stopColor="#ffb040" stopOpacity={0.12} /><stop offset="100%" stopColor="#ff9a30" stopOpacity={0} /></radialGradient>
    <radialGradient id="lk-sun"><stop offset="0%" stopColor="#fff4d8" stopOpacity={0.95} /><stop offset="10%" stopColor="#ffe0a0" stopOpacity={0.7} /><stop offset="32%" stopColor="#ffb850" stopOpacity={0.28} /><stop offset="100%" stopColor="#ff9a30" stopOpacity={0} /></radialGradient>
    <radialGradient id="lk-spark"><stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} /><stop offset="35%" stopColor="#fff0d0" stopOpacity={0.35} /><stop offset="100%" stopColor="#fff0d0" stopOpacity={0} /></radialGradient>
    <linearGradient id="lk-goldface" gradientUnits="userSpaceOnUse" x1="0" y1={SUMMIT_Y} x2="0" y2={SUMMIT_Y + 1300}>
      <stop offset="0%" stopColor="#ffc860" stopOpacity={0.32} /><stop offset="100%" stopColor="#ffc860" stopOpacity={0} />
    </linearGradient>
    {/* the trophy: polished gold, lit from the top-left (bright band), dark core reflections */}
    <linearGradient id="lk-cup" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#5a3808" /><stop offset="18%" stopColor="#b07a1a" /><stop offset="36%" stopColor="#ffe9a8" /><stop offset="48%" stopColor="#ffd060" />
      <stop offset="70%" stopColor="#c08a20" /><stop offset="88%" stopColor="#7a4e0e" /><stop offset="100%" stopColor="#3e2604" />
    </linearGradient>
    <linearGradient id="lk-cupv" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fff4cc" stopOpacity={0.35} /><stop offset="45%" stopColor="#fff4cc" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.35} /></linearGradient>
    <radialGradient id="lk-flame"><stop offset="0%" stopColor="#fff2c0" stopOpacity={0.95} /><stop offset="25%" stopColor="#ffb040" stopOpacity={0.75} /><stop offset="60%" stopColor="#ff6a14" stopOpacity={0.3} /><stop offset="100%" stopColor="#c03008" stopOpacity={0} /></radialGradient>
  </>
);

// ================================================================ shared shape helpers
/** a jagged polyline through pts (normal jitter amp, deterministic) */
const jag = (pts: V[], amp: number, seed: number, step = 60) => {
  const out: string[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step));
    const nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
    for (let k = 0; k < n; k++) {
      const u = k / n, j = k === 0 ? 0 : (hash(seed + i * 13 + k * 1.7) - 0.5) * amp;
      out.push(`${f1(lerp(a[0], b[0], u) + nx * j)} ${f1(lerp(a[1], b[1], u) + ny * j)}`);
    }
  }
  const last = pts[pts.length - 1];
  out.push(`${f1(last[0])} ${f1(last[1])}`);
  return `M${out.join("L")}`;
};

// ================================================================ SKY (screen space + far parallax layers)
/** the gold dawn behind the summit, 0..1 (after the trophy burst) */
export const dawnAt = (t: number) => sm(B.burst + 2, B.burst + 60, t);
/** the gold burst flash at the summit (decays): the main burst at B.burst (524, trophy overhead) + a smaller flash at the drop (480) */
export const burstAt = (t: number) => (t >= B.burst ? Math.exp(-(t - B.burst) / 12) : 0) + (t >= DROP ? 0.35 * Math.exp(-(t - DROP) / 6) : 0);
const RIDGES = (() => {
  // two far ridge lines, layer coords (P 0.18 and 0.32)
  const mk = (seed: number, y0: number, amp: number) => {
    const pts: V[] = [];
    for (let x = -5200; x <= 5200; x += 260) pts.push([x, y0 - amp * (0.5 + 0.5 * Math.sin(x * 0.0011 + seed)) - amp * 0.6 * hash(seed + x * 0.01)]);
    const top = jag(pts, 40, seed, 120);
    return { top, fill: `${top}L5200 4000L-5200 4000Z` };
  };
  return [mk(3, -700, 520), mk(9, -380, 420)];
})();
export const Sky: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const dawn = dawnAt(t), b = burstAt(t);
  const summit = toLayer(cam, [-500, SUMMIT_Y - 260], 0.9);
  return (
    <g>
      <rect x={-60} y={-60} width={1200} height={2040} fill="url(#lk-night)" />
      {dawn > 0 && <rect x={-60} y={-60} width={1200} height={2040} fill="url(#lk-dawn)" opacity={0.55 * dawn} />}
      {/* the moon: the cold top light through the gorge */}
      <g transform={camTransform(cam, 0.08)}>
        <circle cx={330} cy={-1520} r={720} fill="url(#lk-moonhalo)" opacity={1 - 0.6 * dawn} />
        <circle cx={330} cy={-1520} r={54} fill="url(#lk-moon)" opacity={0.9 - 0.5 * dawn} />
      </g>
      {/* dawn sun glow rising behind the summit */}
      {dawn > 0 && <circle cx={f1(summit[0])} cy={f1(summit[1])} r={f1(Math.max(700, 2600 * cam.z))} fill="url(#lk-sun)" opacity={dawn * (0.85 + 0.15 * Math.sin(t * 0.07))} />}
      {/* far ridges */}
      {RIDGES.map((r, k) => {
        const P = k ? 0.32 : 0.18;
        return (
          <g key={k} transform={camTransform(cam, P)}>
            <path d={r.fill} fill="url(#lk-ridge)" opacity={k ? 0.95 : 0.8} />
            <path d={r.top} fill="none" stroke={mixHex("#4a4a56", "#ffb850", dawn * 0.8)} strokeWidth={2.4 / Math.max(0.3, cam.z)} opacity={0.35 + 0.4 * dawn} />
          </g>
        );
      })}
      {/* drifting charcoal haze banks */}
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const w = 1600, x = ((((hash(k * 3.1) * w + t * (0.35 + 0.25 * hash(k))) % w) + w) % w) - 260;
        return <ellipse key={k} cx={f1(x)} cy={f1(200 + 290 * k + 60 * hash(k * 1.7))} rx={440 + 160 * hash(k * 2.3)} ry={100 + 60 * hash(k * 4.1)} fill="url(#lk-haze)" opacity={0.8 * (1 - 0.4 * dawn)} />;
      })}
      {/* the moon's shaft down the gorge (world) */}
      <g transform={camTransform(cam)}>
        {[0, 1, 2].map((k) => <path key={k} d={`M${160 - 60 * k} ${SUMMIT_Y - 6000}L${460 + 60 * k} ${SUMMIT_Y - 6000}L${900 + 120 * k} 200L${60 - 120 * k} 200Z`} fill="url(#lk-beam)" opacity={(0.45 - 0.1 * k) * (1 - 0.7 * dawn + 0.6 * b)} />)}
      </g>
    </g>
  );
};

// ================================================================ MID-GROUND: distant gorge spires (parallax P 0.55)
const MID_P = 0.55;
const MID = (() => {
  const spires: { d: string; rim: string }[] = [];
  const X = [-1500, -900, -350, 150, 520, 980, 1500, 2100];
  X.forEach((x, k) => {
    const top = -1100 - 1300 * hash(k * 5.3), w = 300 + 300 * hash(k * 2.9);
    const pts: V[] = [[x - w, 2400], [x - w * 0.7, top + 500], [x - w * 0.3, top + 80], [x, top], [x + w * 0.35, top + 140], [x + w * 0.8, top + 620], [x + w, 2400]];
    spires.push({ d: `${jag(pts, 26, k * 7 + 1, 80)}Z`, rim: jag([pts[1], pts[2], pts[3], pts[4], pts[5]], 26, k * 7 + 1, 80) });
  });
  return spires;
})();
export const MidCliff: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const dawn = dawnAt(t);
  return (
    <g transform={camTransform(cam, MID_P)}>
      {MID.map((s, k) => <path key={k} d={s.d} fill="url(#lk-mid)" opacity={0.5} />)}
      {MID.map((s, k) => <path key={`r${k}`} d={s.rim} fill="none" stroke={mixHex("#3e3e48", "#c88a3a", dawn * 0.6)} strokeWidth={2 / Math.max(0.3, cam.z)} opacity={0.22 + 0.3 * dawn} />)}
      <rect x={-4000} y={-600} width={8000} height={3000} fill="url(#lk-gorgefog)" />
    </g>
  );
};

// ================================================================ THE ARCHERS' CLIFF (across the gorge, x >= 850, top = ARCHER_LEDGE)
const FAR = (() => {
  const L = ARCHER_LEDGE;
  // a rugged face: the lip overhangs a little, buttresses and undercuts down to the gorge floor
  const face: V[] = [[L.x0, L.y], [L.x0 - 26, L.y + 40], [L.x0 - 12, L.y + 150], [L.x0 + 40, L.y + 260], [910, L.y + 520], [880, L.y + 700],
    [960, L.y + 980], [940, L.y + 1250], [1010, L.y + 1500], [930, L.y + 1800], [900, L.y + 2050], [990, L.y + 2300], [1040, L.y + 2600],
    [960, L.y + 2900], [900, L.y + 3150], [940, -100], [880, 0], [870, 400]];
  const faceD = jag(face, 46, 51, 55);
  // the archers' ledge is flat 900..1500, then the crag rises behind them
  const top = jag([[L.x0, L.y], [L.x0 + 200, L.y - 3], [L.x1 + 60, L.y + 2], [1700, L.y - 120], [1850, L.y - 340], [2050, L.y - 300], [2300, L.y - 620], [2600, L.y - 560], [3000, L.y - 900], [3600, L.y - 980]], 14, 61, 50);
  const fill = `${top}L3600 400L860 400${faceD.replace("M", "L").split("L").reverse().filter(Boolean).map((p) => `L${p}`).join("")}Z`;
  const strata: string[] = [];
  for (let k = 0, y = L.y + 120; y < -80; k++, y += 140 + 220 * hash(k * 3.7)) {
    const x = 1040 + 120 * hash(k * 5.1), len = 200 + 500 * hash(k * 1.9);
    strata.push(jag([[x, y], [x + len, y + len * 0.22 * (hash(k * 2.3) - 0.3)]], 14, k + 300, 40));
  }
  const cracks: string[] = [];
  for (let k = 0; k < 18; k++) { const x = 940 + 1200 * hash(k * 4.1), y = L.y + 200 + 3000 * hash(k * 6.7); cracks.push(jag([[x, y], [x + 40 * (hash(k) - 0.5), y + 200 + 300 * hash(k * 2.2)]], 22, k + 500, 40)); }
  return { faceD, top, fill, strata: strata.join(""), cracks: cracks.join("") };
})();
/** the opposite cliff the archers stand on: darker + hazier than our wall, cold grey even after the payoff */
export const FarCliff: React.FC<{ t: number; cam: Cam }> = ({ cam }) => {
  const [xA, xB] = viewX(cam, 100);
  if (xB < 820 || xA > 3600) return null;
  const sw = 1 / Math.max(0.3, cam.z);
  return (
    <g transform={camTransform(cam)}>
      <path d={FAR.fill} fill="url(#lk-far)" />
      <path d={FAR.strata} fill="none" stroke="#24252c" strokeWidth={2.2} />
      <path d={FAR.cracks} fill="none" stroke="#070709" strokeWidth={3} />
      <path d={FAR.faceD} fill="none" stroke="#6a6e7a" strokeWidth={8 * sw} opacity={0.1} />
      <path d={FAR.faceD} fill="none" stroke="#5a5e6a" strokeWidth={2 * sw} opacity={0.7} />
      {/* rim-lit ledge top (cold) */}
      <path d={FAR.top} stroke="#8a8f9c" strokeWidth={10 * sw} fill="none" opacity={0.14} />
      <path d={FAR.top} stroke="#a2a8b6" strokeWidth={2.6 * sw} fill="none" opacity={0.9} />
      {/* depth haze between the cliffs */}
      <path d={FAR.fill} fill="#262730" opacity={0.22} />
    </g>
  );
};

// ================================================================ THE WALL (our cliff) + the gorge floor + the summit plateau body
const WALL_L = -3600;
const WALL = (() => {
  // strata heights (shared by the face notches)
  const ys: number[] = [];
  for (let k = 0, y = -70; y > SUMMIT_Y + 60; k++) { ys.push(y); y -= 70 + 120 * hash(k * 2.31 + 0.7); }
  const notch = (y: number) => { for (const s of ys) if (Math.abs(y - s) < 14) return -5; return 0; };
  const face: string[] = [];
  for (let y = 60, k = 0; y > SUMMIT_Y + 14; y -= 18, k++) face.push(`${f1((hash(k * 1.913) - 0.5) * 4 + notch(y))} ${y}`);
  face.push(`0 ${SUMMIT_Y + 10}`, `-5 ${SUMMIT_Y + 2}`, `-16 ${SUMMIT_Y}`);
  const faceD = `M${face.join("L")}`;
  // flat summit 0..-900 (YOU stands ~-200), then a rocky shoulder climbs away to the left (no flat table top)
  const plateau = jag([[-16, SUMMIT_Y], [-400, SUMMIT_Y - 2], [-880, SUMMIT_Y + 2], [-1060, SUMMIT_Y - 50], [-1240, SUMMIT_Y - 150], [-1420, SUMMIT_Y - 170],
    [-1650, SUMMIT_Y - 330], [-1950, SUMMIT_Y - 380], [-2250, SUMMIT_Y - 600], [-2700, SUMMIT_Y - 700], [-3100, SUMMIT_Y - 980], [WALL_L, SUMMIT_Y - 1050]], 5, 77, 44);
  const fill = `${faceD}${plateau.replace("M", "L")}L${WALL_L} 900L0 900Z`;
  const strata: string[] = [];
  // bedding planes: broken, wavy, gently tilted segments (never a full-width ruled line)
  ys.forEach((y, k) => {
    let x = -4, yy = y;
    const tilt = (hash(k * 3.3) - 0.5) * 0.22;
    for (let seg = 0; seg < 3 && x > -1500; seg++) {
      const len = 120 + 380 * hash(k * 5.7 + seg * 2.1), s = tilt + (hash(k * 7.1 + seg) - 0.5) * 0.12;
      const a: V = [x, yy], b: V = [x - len, yy + s * len];
      strata.push(jag([a, [lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5) + (hash(k + seg * 9) - 0.5) * 24], b], 9, k * 11 + seg * 5 + 3, 26));
      x = b[0] - (60 + 260 * hash(k * 2.7 + seg)); yy = b[1] + (hash(k * 4.4 + seg) - 0.5) * 40;
    }
  });
  // joints/fractures: diagonal, wandering, some forked
  const cracks: string[] = [];
  for (let k = 0; k < 46; k++) {
    const x = -(26 + 1300 * Math.pow(hash(k * 4.77), 1.5)), y = SUMMIT_Y + 80 + (-SUMMIT_Y - 120) * hash(k * 6.13), len = 120 + 380 * hash(k * 2.9);
    const ang = Math.PI / 2 + (hash(k * 1.1) - 0.5) * 1.3, dx = Math.cos(ang) * len, dy = Math.sin(ang) * len;
    const m: V = [x + dx * 0.5 + 30 * (hash(k * 8.1) - 0.5), y + dy * 0.5];
    cracks.push(jag([[x, y], m, [x + dx, y + dy]], 22, k * 17 + 9, 24));
    if (hash(k * 9.9) > 0.55) cracks.push(jag([m, [m[0] + (hash(k * 3.1) > 0.5 ? 1 : -1) * len * 0.35, m[1] + len * 0.3]], 16, k * 31 + 2, 22));
  }
  // rock facets: faint lit / shadowed planes between bedding planes near the face (reads as broken blocks, not bricks)
  const facetsL: string[] = [], facetsD: string[] = [];
  for (let k = 0; k < ys.length - 1; k++) {
    const y0 = ys[k], y1 = ys[k + 1], w = 90 + 420 * hash(k * 6.6), x0 = -2 - 300 * hash(k * 1.3) * (hash(k * 2.2) > 0.6 ? 1 : 0);
    const pts: V[] = [[x0, y0 - 4], [x0 - w, y0 - 4 + (hash(k) - 0.5) * 30], [x0 - w * (0.75 + 0.2 * hash(k * 3)), y1 + 6], [x0 - 10, y1 + 6]];
    (hash(k * 4.9) > 0.45 ? facetsL : facetsD).push(`M${pts.map((q) => `${f1(q[0])} ${f1(q[1])}`).join("L")}Z`);
  }
  // boulders on the plateau shoulder (well left of where YOU stands)
  const crown: string[] = [];
  ([[-960, 60], [-1120, 90], [-1330, 70], [-1560, 110]] as [number, number][]).forEach(([x, r], k) => {
    const yb = k === 0 ? SUMMIT_Y : k === 1 ? SUMMIT_Y - 90 : k === 2 ? SUMMIT_Y - 160 : SUMMIT_Y - 260;
    const pts: V[] = [];
    for (let j = 0; j <= 9; j++) { const a = Math.PI + (j / 9) * Math.PI; const rr = r * (0.8 + 0.3 * hash(k * 5 + j)); pts.push([x + Math.cos(a) * rr * 1.2, yb + 8 + Math.sin(a) * rr]); }
    crown.push(`M${pts.map((q) => `${f1(q[0])} ${f1(q[1])}`).join("L")}Z`);
  });
  // a few big blocky joints running into the rock from the face (makes the face read as stacked slabs)
  const joints: string[] = [];
  for (let k = 0; k < 14; k++) {
    const y = SUMMIT_Y + 150 + (-SUMMIT_Y - 300) * hash(k * 9.31);
    joints.push(jag([[-3, y], [-120 - 160 * hash(k), y - 40 - 80 * hash(k * 2)], [-220 - 400 * hash(k * 3), y - 60 - 200 * hash(k * 4)]], 14, k * 23 + 5, 36));
  }
  const floor = jag([[WALL_L, 2], [-200, 0], [400, 4], [1200, -2], [3600, 3]], 8, 91, 60);
  const rubble: string[] = [];
  const RB: [number, number, number][] = [[30, 0, 40], [95, 0, 26], [-60, 0, 52], [300, 0, 34], [520, 0, 58], [700, 0, 30], [820, 0, 70], [1040, 0, 46], [-260, 0, 38]];
  RB.forEach(([x, y, r], k) => {
    const pts: V[] = [];
    for (let j = 0; j <= 8; j++) { const a = Math.PI + (j / 8) * Math.PI; const rr = r * (0.8 + 0.35 * hash(k * 7 + j)); pts.push([x + Math.cos(a) * rr * 1.3, y + Math.sin(a) * rr * 0.85]); }
    rubble.push(`M${pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join("L")}Z`);
  });
  return { faceD, plateau, fill, strata: strata.join(""), cracks: cracks.join(""), joints: joints.join(""), floor, rubble: rubble.join(""), facetsL: facetsL.join(""), facetsD: facetsD.join(""), crown: crown.join("") };
})();
/** the gold rim climbing the face during the reveal: world y reached at t (1 = not started; 0 = ground .. SUMMIT_Y). It runs
 *  through the arrows' (goldF(i), arrowY(i)) so each arrow lights exactly as the front passes it. */
export const goldFrontY = (t: number) => {
  const g0 = goldF(1) - 4;
  if (t < g0) return 1;
  if (t < goldF(1)) return lerp(0, arrowY(1), (t - g0) / 4);
  for (let i = 1; i < N_ARROWS; i++) if (t < goldF(i + 1)) return lerp(arrowY(i), arrowY(i + 1), (t - goldF(i)) / (goldF(i + 1) - goldF(i)));
  return lerp(arrowY(N_ARROWS), SUMMIT_Y, clamp((t - goldF(N_ARROWS)) / 5));
};
export const Wall: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const [xA] = viewX(cam, 100);
  if (xA > 40) return null;
  const sw = 1 / Math.max(0.3, cam.z);
  const [yA, yB] = viewY(cam, 120);
  // impact scars + fire scorches
  const scars: string[] = [], soot: React.ReactNode[] = [], embers: React.ReactNode[] = [];
  for (let i = 1; i <= N_ARROWS; i++) {
    const lf = landF(i); if (t < lf) continue;
    const y = arrowY(i); if (y < yA || y > yB) continue;
    const h = hash(i * 3.3), k = i >= FINAL ? 2.2 : 1.4;
    scars.push(`M-2 ${f1(y)}l${f1(k * (-10 - 12 * h))} ${f1(k * (-8 - 8 * h))}M-2 ${f1(y)}l${f1(k * (-14 - 10 * hash(i)))} ${f1(k * (6 + 6 * h))}M-3 ${f1(y)}l${f1(-6 * k)} ${f1(k * (-2 + 4 * h))}`);
    if (isFire(i)) {
      const a = t - lf, big = i >= FINAL ? 1.6 : 1;
      soot.push(<ellipse key={`s${i}`} cx={-6} cy={f1(y - 34 * big)} rx={30 * big} ry={f1(lerp(20, 62, sm(0, 50, a)) * big)} fill="url(#lk-soot)" opacity={0.9 * sm(0, 14, a)} />);
      const glow = (i >= FINAL ? 1 : Math.exp(-a / 140)) * (0.75 + 0.25 * Math.sin(t * 0.9 + i));
      if (glow > 0.04) embers.push(<ellipse key={`e${i}`} cx={0} cy={f1(y - 6)} rx={46} ry={38} fill="url(#lk-ember)" opacity={glow} />);
    }
  }
  const front = goldFrontY(t), dawn = dawnAt(t);
  return (
    <g transform={camTransform(cam)}>
      <path d={WALL.fill} fill="url(#lk-rock)" />
      <rect x={WALL_L} y={SUMMIT_Y} width={-WALL_L} height={1100} fill="url(#lk-rocktop)" />
      <path d={WALL.facetsL} fill="#ffffff" opacity={0.022} />
      <path d={WALL.facetsD} fill="#000000" opacity={0.1} />
      <rect x={-90} y={SUMMIT_Y + 6} width={92} height={-SUMMIT_Y + 20} fill="url(#lk-faceband)" />
      <path d={WALL.strata} fill="none" stroke="#050507" strokeWidth={3.4} transform="translate(0 3)" />
      <path d={WALL.strata} fill="none" stroke="url(#lk-strata)" strokeWidth={1.8} />
      <path d={WALL.joints} fill="none" stroke="#040405" strokeWidth={3} />
      <path d={WALL.joints} fill="none" stroke="#33333b" strokeWidth={1.2} transform="translate(2 -2)" />
      <path d={WALL.cracks} fill="none" stroke="#030304" strokeWidth={2.8} />
      <path d={WALL.cracks} fill="none" stroke="#2c2c33" strokeWidth={1.1} transform="translate(2.2 -1)" />
      <rect x={WALL_L} y={-1500} width={-WALL_L + 2} height={1600} fill="url(#lk-rockdeep)" />
      {soot}
      <path d={scars.join("")} stroke="#020203" strokeWidth={2.2} fill="none" />
      {embers}
      {/* face rim light (cold), then the gold front climbing it in the reveal */}
      <path d={WALL.faceD} fill="none" stroke="#8a8a98" strokeWidth={9 * sw} opacity={0.12} />
      <path d={WALL.faceD} fill="none" stroke="#a4a4b2" strokeWidth={2.2 * sw} opacity={0.75} />
      {front < 0 && <path d={`M1 0L1 ${f1(front)}`} stroke={GOLD} strokeWidth={4 * sw} opacity={0.8} />}
      {front < 0 && <path d={`M1 0L1 ${f1(front)}`} stroke={GOLD} strokeWidth={16 * sw} opacity={0.18} />}
      {/* plateau top edge: cold rim, gold once the dawn rises */}
      <path d={WALL.plateau} fill="none" stroke={mixHex("#a4a4b2", "#ffd36a", dawn)} strokeWidth={2.6 * sw} opacity={0.85} />
      <path d={WALL.crown} fill="#16161a" stroke={mixHex("#6a6a76", "#e8b860", dawn)} strokeWidth={1.8 * sw} />
      {/* gorge floor */}
      <path d={`${WALL.floor}L3600 900L${WALL_L} 900Z`} fill="url(#lk-floor)" />
      <path d={WALL.rubble} fill="#141418" stroke="#4a4a56" strokeWidth={1.6} />
      <path d={WALL.floor} fill="none" stroke="#5a5a66" strokeWidth={2.2 * sw} opacity={0.8} />
      <rect x={WALL_L} y={-280} width={7200} height={300} fill="url(#lk-fog)" />
    </g>
  );
};

/// ================================================================ the TROPHY pose (the motion agent's trophyAt(t) gives it)
/** base centre (world), rot = radians (world sense, + = clockwise in world before the screen mirror), held = in YOU's hands */
export type TrophyPose = { x: number; y: number; rot: number; held: boolean };
export type TrophyFn = (t: number) => TrophyPose;
export const TROPHY_REST: TrophyPose = { x: TROPHY.x, y: TROPHY.y, rot: 0, held: false };
/** fallback pose when no trophyAt is given: rests on the summit, then rises overhead over TROPHY_LIFT (base ~640 above the summit) */
export const defaultTrophyAt: TrophyFn = (t) => {
  if (t < TROPHY_LIFT[0]) return TROPHY_REST;
  const k = ease.inOut(clamp((t - TROPHY_LIFT[0]) / (TROPHY_LIFT[1] - TROPHY_LIFT[0])));
  return { x: lerp(TROPHY.x, TROPHY.x + 40, k), y: lerp(SUMMIT_Y, SUMMIT_Y - 640, k), rot: 0, held: true };
};
/** world point at fraction u of the cup's height above its base (0 base .. 1 rim) */
export const cupPoint = (p: TrophyPose, u: number): V => { const d = u * TROPHY.h; return [p.x + Math.sin(p.rot) * d, p.y - Math.cos(p.rot) * d]; };

// ================================================================ SUMMIT: the gold light (faint lamp at the top all film, the burst at 524 + dawn after)
export const Summit: React.FC<{ t: number; cam: Cam; trophyAt?: TrophyFn }> = ({ t, cam, trophyAt = defaultTrophyAt }) => {
  const [yA, yB] = viewY(cam, 600);
  if (yA > SUMMIT_Y + 2600 || yB < SUMMIT_Y - 2000) return null;
  const dawn = dawnAt(t), b = burstAt(t), T0 = B.burst;
  const pre = 0.22 + 0.04 * Math.sin(t * 0.11); // the gold at the top, seen from below: the goal
  const glow = Math.max(pre, dawn * 0.85 + b * 0.6);
  const C: V = [-320, SUMMIT_Y - 40];
  const BC = cupPoint(trophyAt(Math.max(T0, Math.min(t, T0 + 40))), 0.6);
  const rays: React.ReactNode[] = [];
  if (t >= T0) {
    const k = clamp((t >= T0 ? Math.exp(-(t - T0) / 12) : 0) * 1.2 + 0.32 * dawn);
    for (let j = 0; j < 13; j++) {
      const a = -Math.PI * (0.08 + 0.84 * (j / 12)) + 0.03 * Math.sin(t * 0.02 + j), L = 2600 + 1400 * hash(j * 3.1), w = 0.022 + 0.03 * hash(j * 1.7);
      const p1: V = [BC[0] + Math.cos(a - w) * L, BC[1] + Math.sin(a - w) * L], p2: V = [BC[0] + Math.cos(a + w) * L, BC[1] + Math.sin(a + w) * L];
      rays.push(<path key={j} d={`M${f1(BC[0])} ${f1(BC[1])}L${f1(p1[0])} ${f1(p1[1])}L${f1(p2[0])} ${f1(p2[1])}Z`} fill="#ffd88a" opacity={k * (0.05 + 0.06 * hash(j * 5.5))} />);
    }
  }
  const R = 500 + 2600 * ease.out(clamp((t - T0) / 26));
  return (
    <g transform={camTransform(cam)}>
      {rays}
      <ellipse cx={C[0]} cy={C[1] - 60} rx={1500} ry={900} fill="url(#lk-goldglow)" opacity={glow} />
      {t >= T0 && <ellipse cx={f1(BC[0])} cy={f1(BC[1])} rx={f1(R)} ry={f1(R * 0.6)} fill="url(#lk-goldglow)" opacity={0.9 * Math.exp(-(t - T0) / 12)} />}
      {/* the light spilling over the lip and down the upper face */}
      {dawn > 0 && <rect x={-1400} y={SUMMIT_Y} width={1404} height={1300} fill="url(#lk-goldface)" opacity={dawn} />}
      {/* a warm pool on the plateau */}
      <ellipse cx={-260} cy={SUMMIT_Y} rx={700} ry={70} fill="url(#lk-goldglow)" opacity={0.35 * pre / 0.22 * (1 - dawn) + dawn * 0.9} />
    </g>
  );
};

// ================================================================ ARROW ART (local coords: x from the head joint (0) back to the nock (L), y down)
const SHAFT_W = 11, FS = 1.6; // shaft width; fletching + head scale (v4: bigger, thicker arrows)
const charW = (c: string) => (c === " " ? 0.3 : c === "I" ? 0.34 : c === "M" || c === "W" ? 0.9 : 0.7);
const wordW = (w: string) => { let s = 0; for (const c of w) s += charW(c); return s; };
/** the red word size: ~48 world units (40+ px on screen at zoom 0.85), long words squeezed into WMAX */
const WMAX = 280, FMAX = 50, FMIN = 40;
const wordFit = (word: string, s = 1): [number, number] => {
  const e = wordW(word), f = clamp(WMAX / e, FMIN, FMAX);
  return [f * s, Math.min(e * f, WMAX) * s];
};
/** the shaft + fletching + nock (+ head when flying) of one arrow, in local coords. bend = nock deflection (local +y). */
const arrowBody = (key: string, L: number, bend: number, flying: boolean, gold: number, stubOnly = false, burnt = 0, iron = false) => {
  const out: React.ReactNode[] = [];
  const end = stubOnly ? L * 0.5 : L;
  const yAt = (x: number) => bend * (x / L) * (x / L);
  const shaftD = stubOnly
    ? `M-8 0L${f1(end)} ${f1(yAt(end))}`
    : `M-8 0Q${f1(L / 2)} 0 ${f1(L)} ${f1(bend)}`;
  const wood = mixHex(mixHex("#6a523a", "#1e1712", burnt), "#8a6224", gold * 0.6);
  out.push(<path key={`${key}o`} d={shaftD} stroke="#050506" strokeWidth={SHAFT_W + 3} strokeLinecap="butt" fill="none" opacity={0.7} />);
  out.push(<path key={`${key}s`} d={shaftD} stroke={wood} strokeWidth={SHAFT_W} strokeLinecap="butt" fill="none" />);
  // top light rim on the shaft (turns gold in the reveal)
  const ro = -SHAFT_W / 2 + 1.6;
  const rimD = stubOnly ? `M-6 ${ro}L${f1(end)} ${f1(yAt(end) + ro)}` : `M-6 ${ro}Q${f1(L / 2)} ${ro} ${f1(L)} ${f1(bend + ro)}`;
  out.push(<path key={`${key}r`} d={rimD} stroke={mixHex("#eadbbd", GOLD, gold)} strokeWidth={2.6 + 1.6 * gold} fill="none" opacity={0.85 + 0.15 * gold} />);
  if (stubOnly) {
    // splintered break
    const y = yAt(end);
    out.push(<path key={`${key}x`} d={`M${f1(end - 2)} ${f1(y - 5.5)}l13 -6l-7 4l15 1.5l-13 3.5l10 6l-18 -3.5`} fill={wood} stroke="#cdbb9c" strokeWidth={1.2} />);
    return out;
  }
  // fletching: 2 visible white vanes at the rear, swept back; the nock
  const sl = (2 * bend) / L, ang = Math.atan(sl) * R2D;
  out.push(
    <g key={`${key}f`} transform={`translate(${f1(L)} ${f1(bend)}) rotate(${ang.toFixed(2)}) scale(${FS})`}>
      <path d="M-30 -3.4L-7 -3.4L-1 -11L-10 -11Z" fill={mixHex("#eeeae2", "#ffe6a8", gold * 0.7)} opacity={0.92} />
      <path d="M-30 3.4L-7 3.4L-1 11L-10 11Z" fill={mixHex("#a29e96", "#c8a060", gold * 0.7)} opacity={0.85} />
      <path d="M0 -4.6L5 -4.6L5 4.6L0 4.6" stroke="#e8e2d6" strokeWidth={1.8} fill="none" />
    </g>,
  );
  if (flying) {
    out.push(
      <g key={`${key}h`} transform={`scale(${FS})`}>
        {iron
          ? <path d="M0 -5L-6 -11L-30 -2L-34 0L-30 2L-6 11L0 5Z" fill="#202228" stroke="#9a9ea8" strokeWidth={1.3} />
          : <path d="M0 -5L-26 0L0 5Z" fill="#a4aab4" stroke="#eef0f6" strokeWidth={1} />}
      </g>,
    );
  }
  return out;
};
type Label = { plate: React.ReactNode; text: React.ReactNode; glow: React.ReactNode };
/** a red word on a dark plate centred at world c, running along a shaft whose world direction angle is `ang`. Counter-flipped for
 *  the screen mirror (tl.readable) and turned so that it reads left-to-right and is never upside down ON SCREEN. */
const label = (key: string, word: string, c: V, ang: number, f: number, w: number, op: number, gop = op, pop = op): Label => {
  let phi = MIRROR ? -ang : ang;
  while (phi > Math.PI / 2) phi -= Math.PI;
  while (phi <= -Math.PI / 2) phi += Math.PI;
  const tr = `${readable(c[0], c[1])} rotate(${(phi * R2D).toFixed(2)} ${f1(c[0])} ${f1(c[1])})`;
  const ph = f * 0.98, pad = f * 0.22, ty = c[1] + f * 0.02;
  const tp = { x: f1(c[0]), y: f1(ty), textAnchor: "middle" as const, dominantBaseline: "central" as const, fontFamily: SANS, fontWeight: 900,
    fontSize: f1(f), textLength: f1(w), lengthAdjust: "spacingAndGlyphs" as const };
  return {
    plate: <rect key={`${key}p`} transform={tr} x={f1(c[0] - w / 2 - pad)} y={f1(c[1] - ph / 2)} width={f1(w + 2 * pad)} height={f1(ph)} rx={f1(ph * 0.2)}
      fill="#070709" fillOpacity={0.8 * pop} stroke={RED} strokeOpacity={0.4 * pop} strokeWidth={f1(f * 0.045)} />,
    text: <text key={`${key}t`} transform={tr} {...tp} fill="#ff4a3c" opacity={op}>{word}</text>,
    glow: <text key={`${key}g`} transform={tr} {...tp} fill={RED} stroke={RED} strokeWidth={f1(f * 0.1)} opacity={gop}>{word}</text>,
  };
};
/** where an arrow's label sits: centre (world) + the shaft direction there. The plate rides just above the shaft, its wall-side end
 *  near the head; long words run on past the nock rather than into the rock. */
const labelAt = (head: V, ang: number, L: number, bend: number, f: number, w: number, sw: number): { c: V; a: V; ang: number } => {
  const uc = Math.max(0.5, 0.08 + (w / 2 + f * 0.22) / L);
  const x = uc * L, y = bend * uc * uc, c = Math.cos(ang), s = Math.sin(ang);
  const p: V = [head[0] + x * c - y * s, head[1] + x * s + y * c];
  const ta = ang + Math.atan((2 * bend * uc) / L);
  let n: V = [Math.sin(ta), -Math.cos(ta)];
  if (n[1] > 0) n = [-n[0], -n[1]];
  const off = sw / 2 + 3 + (f * 0.98) / 2;
  return { c: [p[0] + n[0] * off, p[1] + n[1] * off], a: p, ang: ta };
};
/** a flame (world coords, rising up from base p), size s, flicker by t + seed */
const flame = (key: string, p: V, s: number, t: number, seed: number) => {
  const fl = (k: number) => 0.82 + 0.18 * Math.sin(t * (1.7 + 0.4 * k) + seed * 3.1 + k);
  const h1 = 46 * s * fl(0), h2 = 30 * s * fl(1), h3 = 16 * s * fl(2), sway = 6 * s * Math.sin(t * 0.9 + seed);
  const tear = (h: number, w: number) => `M${f1(p[0] - w)} ${f1(p[1])}C${f1(p[0] - w)} ${f1(p[1] - h * 0.5)} ${f1(p[0] + sway * 0.4)} ${f1(p[1] - h * 0.7)} ${f1(p[0] + sway)} ${f1(p[1] - h)}C${f1(p[0] + sway * 0.3 + w * 0.3)} ${f1(p[1] - h * 0.6)} ${f1(p[0] + w)} ${f1(p[1] - h * 0.45)} ${f1(p[0] + w)} ${f1(p[1])}Q${f1(p[0])} ${f1(p[1] + w * 0.8)} ${f1(p[0] - w)} ${f1(p[1])}Z`;
  return (
    <g key={key}>
      <circle cx={f1(p[0])} cy={f1(p[1] - 14 * s)} r={f1(70 * s)} fill="url(#lk-fireglow)" />
      <path d={tear(h1, 13 * s)} fill="#ff5a14" opacity={0.85} />
      <path d={tear(h2, 9 * s)} fill={FIRE} />
      <path d={tear(h3, 5 * s)} fill="#ffe8a0" />
    </g>
  );
};
/** a flame streaming back from a flying head along the shaft (local coords), length scale k */
const flyingFlame = (key: string, t: number, seed: number, k: number) => {
  const fl = 0.85 + 0.15 * Math.sin(t * 2.3 + seed), fl2 = 0.85 + 0.15 * Math.sin(t * 3.1 + seed * 2);
  return (
    <g key={key}>
      <circle cx={10} cy={0} r={f1(110 * k)} fill="url(#lk-fireglow)" />
      <path d={`M-6 ${f1(-14 * k)}C${f1(20 * k)} ${f1(-24 * k)} ${f1(52 * k)} ${f1(-18 * k)} ${f1(96 * k * fl)} ${f1(-5 * k * fl2)}C${f1(56 * k)} ${f1(3 * k)} ${f1(28 * k)} ${f1(18 * k)} -6 ${f1(14 * k)}Z`} fill="#ff5a14" opacity={0.88} />
      <path d={`M-3 ${f1(-9 * k)}C${f1(18 * k)} ${f1(-14 * k)} ${f1(40 * k)} ${f1(-11 * k)} ${f1(68 * k * fl2)} ${f1(-2 * k)}C${f1(40 * k)} ${f1(4 * k)} ${f1(18 * k)} ${f1(11 * k)} -3 ${f1(9 * k)}Z`} fill={FIRE} />
      <path d={`M0 ${f1(-4.5 * k)}C${f1(12 * k)} ${f1(-6 * k)} ${f1(24 * k)} ${f1(-4 * k)} ${f1(36 * k)} 0C${f1(24 * k)} ${f1(3 * k)} ${f1(12 * k)} ${f1(4.5 * k)} 0 ${f1(4.5 * k)}Z`} fill="#ffe8a0" />
    </g>
  );
};

// ================================================================ ARROWS 1..29 (the final arrow #30 is NeverArrow)
/** the outer half of SNAP_I after the snap: falls away, spinning (world centre + rotation deg), visible 0..44 frames */
const snapPiece = (t: number) => {
  const a = t - SNAP_F, L = ARROW_LEN;
  const c0: V = [CA * L * 0.75, arrowY(SNAP_I) - SA * L * 0.75];
  return { a, p: [c0[0] + 3.2 * a, c0[1] - 2 * a + 0.9 * a * a] as V, rot: -ARROW_ANG * R2D + 14 * a + 0.4 * a * a };
};
const wordsOn = (cam: Cam) => cam.z * FMAX > 6;
export const Arrows: React.FC<{ t: number; cam: Cam; bowPoint?: BowFn; heldArrows?: HeldFn; words?: boolean }> = ({ t, cam, bowPoint = defaultBow, heldArrows, words = true }) => {
  const [xA, xB] = viewX(cam, 320), [yA, yB] = viewY(cam, 260);
  const held = heldArrows ? heldArrows(t) : undefined;
  const body: React.ReactNode[] = [], plates: React.ReactNode[] = [], txt: React.ReactNode[] = [], glows: React.ReactNode[] = [];
  const streak: string[] = [], streak2: string[] = [], fire: React.ReactNode[] = [], gold: string[] = [];
  const showWords = words && wordsOn(cam);
  const addLabel = (l: Label) => { plates.push(l.plate); txt.push(l.text); glows.push(l.glow); };
  for (let i = 1; i < FINAL; i++) {
    const s = arrowState(i, t, bowPoint);
    if (s.phase === "idle") continue;
    const p = s.head, word = arrowWord(i);
    const [f, w] = wordFit(word);
    if (s.phase === "flight") {
      if (p[0] < xA - 500 || p[0] > xB + 500 || p[1] < yA - 500 || p[1] > yB + 500) continue;
      // a faint trail along the path behind the arrow
      const P = flightPath(bowPoint(i), embedPt(i));
      const tail: string[] = [];
      for (let k = 0; k <= 6; k++) { const q = pathAt(P, Math.max(0, s.u - (0.22 * k) / 6)).p; tail.push(`${f1(q[0])} ${f1(q[1])}`); }
      streak.push(`M${tail.join("L")}`);
      streak2.push(`M${tail.slice(0, 3).join("L")}`);
      const tr = `translate(${f1(p[0])} ${f1(p[1])}) rotate(${(s.ang * R2D).toFixed(2)})`;
      body.push(<g key={`a${i}`} transform={tr}>{arrowBody(`a${i}`, ARROW_LEN, 0, true, 0)}</g>);
      if (s.fire) fire.push(<g key={`f${i}`} transform={tr}>{flyingFlame(`f${i}`, t, i, 1.5)}</g>);
      if (showWords) { const la = labelAt(p, s.ang, ARROW_LEN, 0, f, w, SHAFT_W); addLabel(label(`w${i}`, word, la.c, la.ang, f, w, 1)); }
      continue;
    }
    // in the wall
    const y = p[1];
    if (y < yA - 200 || y > yB + 200 || xA > 360) continue;
    const bend = bendOf(i, t, s.ang, held);
    const tr = `translate(${f1(p[0])} ${f1(p[1])}) rotate(${(s.ang * R2D).toFixed(2)})`;
    const burnt = s.fire ? sm(0, 40, s.age) * 0.7 : 0;
    const broken = s.phase === "broken";
    body.push(<g key={`a${i}`} transform={tr}>{arrowBody(`a${i}`, ARROW_LEN, bend, false, s.gold, broken, burnt)}</g>);
    const wop = 0.86 + 0.14 * Math.exp(-s.age / 30);
    if (showWords && !broken) {
      // in the reveal the word dims to a dark-red engraving and its plate + glow go, so the ladder reads GOLD at wide zoom
      const la = labelAt(p, s.ang, ARROW_LEN, bend, f, w, SHAFT_W), g = s.gold;
      addLabel(label(`w${i}`, word, la.c, la.ang, f, w, wop * (1 - 0.5 * g), wop * (1 - g), wop * (1 - 0.8 * g)));
    }
    if (s.gold > 0) {
      const e = arrowPoint(i, t, broken ? 0.5 : 1, held)!;
      gold.push(`M${f1(p[0])} ${f1(p[1])}L${f1(e[0])} ${f1(e[1])}`);
    }
    if (s.fire) {
      // the wrap behind the head keeps burning at the wall for a while, then smoulders (embers in Wall + Effects)
      const k = 1 - sm(18, 70, s.age);
      if (k > 0.02) fire.push(flame(`f${i}`, [12, y - 6], 0.8 + 0.8 * k * (s.age < 4 ? s.age / 4 : 1), t, i));
    }
  }
  // the snapped outer half of SNAP_I falling away
  let piece: React.ReactNode = null;
  if (t >= SNAP_F && t < SNAP_F + 44) {
    const sp = snapPiece(t), L = ARROW_LEN, op = 1 - sm(30, 44, sp.a);
    if (sp.p[1] > yA - 300 && sp.p[1] < yB + 300) {
      piece = (
        <g transform={`translate(${f1(sp.p[0])} ${f1(sp.p[1])}) rotate(${sp.rot.toFixed(1)}) translate(${f1(-L * 0.75)} 0)`} opacity={op}>
          <path d={`M${L * 0.5 + 2} 0L${L} 0`} stroke="#1e1712" strokeWidth={SHAFT_W} />
          <path d={`M${L * 0.5 + 4} ${-SHAFT_W / 2 + 1.6}L${L} ${-SHAFT_W / 2 + 1.6}`} stroke="#cdbb9c" strokeWidth={2.2} opacity={0.55} />
          <path d={`M${L * 0.5 + 4} -5l-12 -6l7 6l-15 3l13 1.5l-9 6l16 -4.5`} fill="#1e1712" stroke="#cdbb9c" strokeWidth={1.2} />
          {arrowBody("sp", L, 0, false, 0).slice(3)}
        </g>
      );
      if (showWords) {
        // the word rides on the falling half (centre ~0.8 L along it), still counter-flipped
        const [f, w] = wordFit(arrowWord(SNAP_I)), r = (sp.rot * Math.PI) / 180, d = 0.05 * L, off = SHAFT_W / 2 + 3 + f * 0.49;
        const c: V = [sp.p[0] + Math.cos(r) * d + Math.sin(r) * off, sp.p[1] + Math.sin(r) * d - Math.cos(r) * off];
        addLabel(label("spw", arrowWord(SNAP_I), c, r, f, w, op));
      }
    }
  }
  const sw = 1 / Math.max(0.3, cam.z);
  return (
    <g transform={camTransform(cam)}>
      {streak.length > 0 && <path d={streak.join("")} stroke="#dfe2ea" strokeWidth={Math.max(6, 3 * sw)} strokeLinecap="round" fill="none" opacity={0.12} />}
      {streak2.length > 0 && <path d={streak2.join("")} stroke="#ffffff" strokeWidth={Math.max(2.4, 1.4 * sw)} strokeLinecap="round" fill="none" opacity={0.3} />}
      {gold.length > 0 && <path d={gold.join("")} stroke={GOLD} strokeWidth={Math.max(40, 24 * sw)} strokeLinecap="round" fill="none" opacity={0.26} filter={`url(#${blurId(cam.z, 8)})`} />}
      {body}
      {piece}
      {gold.length > 0 && <path d={gold.join("")} stroke="#ffd36a" strokeWidth={Math.max(SHAFT_W + 2, 6.5 * sw)} strokeLinecap="round" fill="none" opacity={0.85} />}
      {gold.length > 0 && <path d={gold.join("")} stroke="#fff1c4" strokeWidth={Math.max(3, 2.2 * sw)} strokeLinecap="round" fill="none" opacity={0.85} transform="translate(0 -3)" />}
      {plates}
      {fire}
      {glows.length > 0 && <g filter={`url(#${blurId(cam.z, 6)})`} opacity={0.7}>{glows}</g>}
      {txt}
    </g>
  );
};

// ================================================================ THE FINAL ARROW #30 "NEVER" (1.4x, burning head)
export type NeverPhase = "hidden" | "nocked" | "flight" | "stuck";
/** final-arrow state: phase + head point + angle (head -> nock, radians). nocked = on the big bow (from `nock`), flight 466..480,
 *  stuck at (0, SUMMIT_Y + 300) from 480. The integrator can drive the camera with this. */
export const neverState = (t: number, nock: NockFn = defaultNock, bowPoint: BowFn = defaultBow): { phase: NeverPhase; head: V; ang: number } => {
  if (t < FINAL_REL) {
    const n = nock(t);
    return n ? { phase: "nocked", head: n.head, ang: n.ang } : { phase: "hidden", head: embedPt(FINAL), ang: -ARROW_ANG };
  }
  const s = arrowState(FINAL, t, bowPoint, nock);
  return { phase: s.phase === "flight" ? "flight" : "stuck", head: s.head, ang: s.ang };
};
export const finalState = neverState;
/** the flame on the final arrow's head, 0..1 size: lit on the bow during B.lightFinal, full in flight, a burst at the impact, then
 *  keeps burning on the head in the wall for the rest of the film */
export const finalFlameAt = (t: number) =>
  t < B.lightFinal[0] ? 0 : t < DROP ? sm(B.lightFinal[0], B.lightFinal[0] + 10, t) : 1 + 0.9 * Math.exp(-(t - DROP) / 7);
export const NeverArrow: React.FC<{ t: number; cam: Cam; nock?: NockFn; heldArrows?: HeldFn; bowPoint?: BowFn }> = ({ t, cam, nock = defaultNock, heldArrows, bowPoint = defaultBow }) => {
  const st = neverState(t, nock, bowPoint);
  if (st.phase === "hidden") return null;
  const [xA, xB] = viewX(cam, 600), [yA, yB] = viewY(cam, 600);
  if (st.head[0] < xA || st.head[0] > xB || st.head[1] < yA || st.head[1] > yB) return null;
  const held = heldArrows ? heldArrows(t) : undefined;
  const stuck = st.phase === "stuck";
  const bendW = stuck ? bendOf(FINAL, t, st.ang, held) : 0;
  const gold = sm(goldF(FINAL), goldF(FINAL) + 6, t);
  const L = ARROW_LEN, LW = arrowLen(FINAL);
  const tr = `translate(${f1(st.head[0])} ${f1(st.head[1])}) rotate(${(st.ang * R2D).toFixed(2)}) scale(${NEVER_S})`;
  // red menace while it is drawn and flying; the word stays red on the gold shaft after
  const menace = st.phase === "nocked" ? sm(NEVER_DRAW[0] - 10, NEVER_DRAW[0] + 10, t) * (0.75 + 0.25 * Math.sin(t * 0.5)) : st.phase === "flight" ? 1 : 0.5 * Math.exp(-(t - DROP) / 30);
  let streak: React.ReactNode = null;
  if (st.phase === "flight") {
    const P = flightPath(flightStart(FINAL, bowPoint, nock), embedPt(FINAL)), u = (t - FINAL_REL) / flightOf(FINAL);
    const pts: string[] = [];
    for (let k = 0; k <= 7; k++) { const q = pathAt(P, Math.max(0, u - (0.45 * k) / 7)).p; pts.push(`${f1(q[0])} ${f1(q[1])}`); }
    streak = (
      <g>
        <path d={`M${pts.join("L")}`} stroke="#ff7a1e" strokeWidth={26} strokeLinecap="round" fill="none" opacity={0.12} />
        <path d={`M${pts.slice(0, 4).join("L")}`} stroke="#ffd080" strokeWidth={6} strokeLinecap="round" fill="none" opacity={0.3} />
      </g>
    );
  }
  // the flame: on the bow it rises off the head; in flight it streams back along the shaft; in the wall it rises off the wall
  const fk = finalFlameAt(t);
  let fireNode: React.ReactNode = null, fireBack: React.ReactNode = null;
  if (fk > 0.01) {
    if (st.phase === "flight") fireNode = <g transform={tr}>{flyingFlame("nvf", t, 30, 2.1)}</g>;
    else if (st.phase === "nocked") fireNode = flame("nvf", [st.head[0] - 10, st.head[1] - 4], 3 * fk, t, 30);
    else {
      const late = 1 - 0.25 * sm(600, 660, t);
      fireBack = <circle cx={30} cy={f1(st.head[1] - 50)} r={f1(320 * fk * late)} fill="url(#lk-fireglow)" opacity={0.95} />;
      const fp = arrowPoint(FINAL, t, 0.07, held) ?? st.head;
      fireNode = <g>{flame("nvf2", [fp[0] + 14, fp[1] - 2], 1.5 * fk * late, t + 7, 41)}{flame("nvf", [fp[0] - 2, fp[1] - 6], 2.6 * fk * late, t, 30)}</g>;
    }
  }
  // the red NEVER label
  let lab: Label | null = null;
  if (wordsOn(cam)) {
    const [f, w] = wordFit("NEVER", NEVER_S);
    const la = labelAt(st.head, st.ang, LW, bendW, f, w, SHAFT_W * NEVER_S);
    const g = sm(goldF(FINAL), goldF(FINAL) + 6, t);
    lab = label("nv", "NEVER", la.c, la.ang, f, w, 1 - 0.3 * g, 1 - 0.6 * g, 1 - 0.6 * g);
  }
  const bend = bendW / NEVER_S;
  return (
    <g transform={camTransform(cam)}>
      {streak}
      {fireBack}
      {menace > 0.01 && <g transform={tr}><ellipse cx={L * 0.42} cy={-14} rx={L * 0.75} ry={46} fill="url(#lk-redglow)" opacity={menace} /></g>}
      {gold > 0 && <g transform={tr}><path d={`M-8 0Q${L / 2} 0 ${L} ${f1(bend)}`} stroke={GOLD} strokeWidth={16} fill="none" opacity={0.3 * gold} filter={`url(#${blurId(cam.z * NEVER_S, 8)})`} /></g>}
      <g transform={tr}>{arrowBody("nv", L, bend, !stuck, gold, false, stuck ? 0.35 : 0, true)}</g>
      {st.phase === "flight" && fireNode}
      {lab && lab.plate}
      {st.phase !== "flight" && fireNode}
      {lab && <g filter={`url(#${blurId(cam.z, 8)})`} opacity={0.85}>{lab.glow}</g>}
      {lab && lab.text}
    </g>
  );
};
/** v4 name for the final arrow layer */
export const FinalArrow = NeverArrow;

// ================================================================ THE TROPHY (gold cup on the summit, "SUCCESS" engraved)
/** glint 0..1: the faint "goal at the top" sparkle (every ~2.6 s), strong while it is lifted + the burst at 524 */
export const trophyGlint = (t: number, held = false) => {
  const per = 78, ph = (((t + 30) % per) + per) % per;
  const tw = ph < 12 ? Math.sin((ph / 12) * Math.PI) : 0;
  const lift = held ? sm(TROPHY_LIFT[0], TROPHY_LIFT[1], t) : 0;
  return { tw, lift, flash: t >= B.burst ? Math.exp(-(t - B.burst) / 14) : 0 };
};
export const Trophy: React.FC<{ t: number; cam: Cam; at?: TrophyPose }> = ({ t, cam, at }) => {
  const p = at ?? TROPHY_REST;
  const [xA, xB] = viewX(cam, 500), [yA, yB] = viewY(cam, 500);
  if (p.x < xA || p.x > xB || p.y < yA || p.y > yB) return null;
  const k = TROPHY.h / 170, sw = 1 / Math.max(0.3, cam.z);
  const g = trophyGlint(t, p.held), dawn = dawnAt(t);
  const hot = Math.max(g.lift, g.flash, dawn * 0.6);
  const rotD = p.rot * R2D;
  // the specular band slides across the bowl slowly; brighter when lit
  const band = -40 + 70 * ((((t * 0.012) % 1) + 1) % 1);
  const c = cupPoint(p, 128 / 170), star = cupPoint(p, 166 / 170);
  const starP: V = [star[0] - Math.cos(p.rot) * 42 * k, star[1] - Math.sin(p.rot) * 42 * k];
  const sk = 0.35 * g.tw + hot * 0.9, SL = (60 + 160 * hot) * k * Math.max(1, 0.6 * sw);
  const phi = (MIRROR ? -rotD : rotD).toFixed(2);
  const ttr = `${readable(c[0], c[1])} rotate(${phi} ${f1(c[0])} ${f1(c[1])})`;
  const tp = { x: f1(c[0]), textAnchor: "middle" as const, dominantBaseline: "central" as const, fontFamily: SANS, fontWeight: 900, fontSize: f1(27 * k), textLength: f1(104 * k), lengthAdjust: "spacingAndGlyphs" as const };
  return (
    <g transform={camTransform(cam)}>
      {/* aura: faint all film (the goal), strong while lifted */}
      <circle cx={f1(cupPoint(p, 0.62)[0])} cy={f1(cupPoint(p, 0.62)[1])} r={f1((170 + 380 * hot) * k)} fill="url(#lk-goldglow)" opacity={0.3 + 0.12 * g.tw + 0.6 * hot} />
      <g transform={`translate(${f1(p.x)} ${f1(p.y)}) rotate(${rotD.toFixed(2)}) scale(${k})`}>
        {/* handles */}
        <path d="M-63 -150C-106 -154 -106 -96 -48 -90M63 -150C106 -154 106 -96 48 -90" stroke="#2a1804" strokeWidth={12} fill="none" strokeLinecap="round" />
        <path d="M-63 -150C-106 -154 -106 -96 -48 -90M63 -150C106 -154 106 -96 48 -90" stroke="#d6a038" strokeWidth={8.5} fill="none" strokeLinecap="round" />
        <path d="M-64 -151C-100 -154 -100 -104 -56 -95M64 -151C100 -154 100 -104 56 -95" stroke="#ffeab0" strokeWidth={2.2} fill="none" opacity={0.6 + 0.4 * hot} />
        {/* base + plinth + stem + knot */}
        <path d="M-50 0L50 0L44 -15L-44 -15Z" fill="url(#lk-cup)" stroke="#2a1804" strokeWidth={1.6} />
        <path d="M-35 -15L35 -15L30 -25L-30 -25Z" fill="url(#lk-cup)" stroke="#2a1804" strokeWidth={1.4} />
        <path d="M-7 -25L7 -25L5.5 -63L-5.5 -63Z" fill="url(#lk-cup)" stroke="#2a1804" strokeWidth={1.2} />
        <ellipse cx={0} cy={-44} rx={13} ry={6} fill="url(#lk-cup)" stroke="#2a1804" strokeWidth={1.2} />
        {/* the bowl */}
        <path d="M-16 -62C-48 -66 -68 -112 -68 -168L68 -168C68 -112 48 -66 16 -62Z" fill="url(#lk-cup)" stroke="#2a1804" strokeWidth={1.8} />
        <path d="M-16 -62C-48 -66 -68 -112 -68 -168L68 -168C68 -112 48 -66 16 -62Z" fill="url(#lk-cupv)" />
        <path d={`M${f1(band - 6)} -164C${f1(band - 6)} -120 ${f1(band * 0.7 - 4)} -86 ${f1(band * 0.3 - 2)} -68`} stroke="#fff8e0" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.25 + 0.15 * g.tw + 0.45 * hot} />
        <path d="M-50 -156C-50 -124 -40 -94 -24 -74" stroke="#fff6d8" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.55} />
        {/* engraved band lines around the word */}
        <path d="M-64 -146L64 -146M-62 -110L62 -110" stroke="#4a2e06" strokeWidth={2} opacity={0.75} />
        {/* the rim (open mouth) */}
        <ellipse cx={0} cy={-168} rx={68} ry={8.5} fill="#2c1a04" stroke="#ffe7a0" strokeWidth={2.4} />
      </g>
      {/* SUCCESS, engraved (dark letters with a light lower lip), counter-flipped for the mirror */}
      <g transform={ttr}>
        <text {...tp} y={f1(c[1] + 1.6 * k)} fill="#fff1c0" opacity={0.55}>SUCCESS</text>
        <text {...tp} y={f1(c[1])} fill="#2a1703">SUCCESS</text>
      </g>
      {/* the glint: a 4-point star on the rim */}
      {sk > 0.02 && (
        <g opacity={clamp(sk)}>
          <circle cx={f1(starP[0])} cy={f1(starP[1])} r={f1(SL * 0.45)} fill="url(#lk-spark)" />
          <path d={`M${f1(starP[0] - SL)} ${f1(starP[1])}L${f1(starP[0] + SL)} ${f1(starP[1])}M${f1(starP[0])} ${f1(starP[1] - SL)}L${f1(starP[0])} ${f1(starP[1] + SL)}`} stroke="#fff6dc" strokeWidth={f1(Math.max(2.2, 1.6 * sw))} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
};

// ================================================================ EFFECTS (world): impact chips + dust, embers, the final impact (the drop), burst sparks, reveal shimmer, motes
export const Effects: React.FC<{ t: number; cam: Cam; trophyAt?: TrophyFn }> = ({ t, cam, trophyAt = defaultTrophyAt }) => {
  const [xA, xB] = viewX(cam, 200), [yA, yB] = viewY(cam, 200);
  const sw = 1 / Math.max(0.3, cam.z);
  const chips: string[] = [], dust: React.ReactNode[] = [], sparks: React.ReactNode[] = [], hot: string[] = [], warm: string[] = [], gold: string[] = [];
  // arrow impacts: a white spark, a fan of rock chips out and down, a little dust
  for (let i = 1; i < FINAL; i++) {
    const lf = landF(i), a = t - lf;
    if (a < 0 || a > 18) continue;
    const y = arrowY(i);
    if (y < yA || y > yB) continue;
    if (a < 3) sparks.push(<circle key={`k${i}`} cx={2} cy={f1(y)} r={f1(36 * (1 - a / 3) + 10)} fill="url(#lk-spark)" opacity={1 - a / 3} />);
    for (let j = 0; j < 8; j++) {
      const h1 = hash(i * 9.1 + j * 1.3), h2 = hash(i * 4.7 + j * 2.9), life = 10 + 8 * h1;
      if (a > life) continue;
      const vx = 3 + 10 * h1, vy = -6 + 8 * h2, g = 0.9;
      const x = 2 + vx * a, yy = y + vy * a + 0.5 * g * a * a, r = 3.5 + 5 * h2, rot = a * (0.3 + h1);
      chips.push(`M${f1(x + Math.cos(rot) * r)} ${f1(yy + Math.sin(rot) * r)}L${f1(x + Math.cos(rot + 2.2) * r)} ${f1(yy + Math.sin(rot + 2.2) * r)}L${f1(x + Math.cos(rot + 4.1) * r * 0.8)} ${f1(yy + Math.sin(rot + 4.1) * r * 0.8)}Z`);
    }
    const u = a / 18;
    for (let j = 0; j < 3; j++) dust.push(<ellipse key={`d${i}-${j}`} cx={f1(6 + (24 + 46 * j) * ease.out(u))} cy={f1(y + (j - 1) * 16 - 10 * u)} rx={f1(16 + 34 * u)} ry={f1(12 + 20 * u)} fill="url(#lk-dust)" opacity={(1 - u) * 0.8} />);
    if (isFire(i)) {
      for (let j = 0; j < 10; j++) {
        const ang = -Math.PI * (0.1 + 0.8 * hash(i * 2 + j)), sp = 5 + 9 * hash(i * 3 + j * 7), life = 8 + 8 * hash(j + i);
        if (a > life) continue;
        const P = (q: number): V => [4 + Math.cos(ang) * sp * q, y + Math.sin(ang) * sp * q + 0.5 * q * q];
        const A = P(a), Bq = P(Math.max(0, a - 1.6));
        (a / life < 0.5 ? hot : warm).push(`M${f1(A[0])} ${f1(A[1])}L${f1(Bq[0])} ${f1(Bq[1])}`);
      }
    }
  }
  // rising embers + smoke from the burning arrows (the final arrow burns on: embers never stop)
  for (let i = 1; i <= N_ARROWS; i++) {
    if (!isFire(i)) continue;
    const lf = landF(i), a = t - lf, big = i >= FINAL;
    if (a < 0 || (!big && a > 160)) continue;
    const y = arrowY(i);
    if (y < yA - 400 || y > yB + 200) continue;
    const nE = big ? 9 : 4;
    for (let j = 0; j < nE; j++) {
      const per = 26 + 10 * hash(i + j * 3.3), ph = ((a + per * hash(i * 1.7 + j)) % per) / per;
      if (a < 2) continue;
      const fade = big ? 1 : Math.exp(-a / 90);
      const x = 12 + 22 * Math.sin(ph * 5 + j) + 40 * ph * (hash(j + i) - 0.3), yy = y - 14 - (big ? 260 : 170) * ph;
      if (fade * (1 - ph) > 0.05) sparks.push(<circle key={`m${i}-${j}`} cx={f1(x)} cy={f1(yy)} r={big ? 3.6 : 2.8} fill="#ffb050" opacity={fade * (1 - ph)} />);
    }
    if (big || a < 110) for (let j = 0; j < 2; j++) {
      const per = 40, ph = ((a + 20 * j) % per) / per, k = big ? 0.8 : (1 - sm(60, 110, a));
      dust.push(<ellipse key={`sm${i}-${j}`} cx={f1(14 + 24 * ph)} cy={f1(y - 50 - 220 * ph)} rx={f1(20 + 44 * ph)} ry={f1(26 + 56 * ph)} fill="url(#lk-smoke)" opacity={k * (1 - ph) * 0.9} />);
    }
  }
  // the snap: splinters burst from the break
  if (t >= SNAP_F && t < SNAP_F + 22) {
    const a = t - SNAP_F, bp: V = [CA * ARROW_LEN * 0.5, arrowY(SNAP_I) - SA * ARROW_LEN * 0.5];
    if (a < 3) sparks.push(<circle key="snapk" cx={f1(bp[0])} cy={f1(bp[1])} r={f1(38 - 8 * a)} fill="url(#lk-spark)" opacity={1 - a / 3} />);
    for (let j = 0; j < 14; j++) {
      const ang = TAU * hash(j * 3.7), sp = 4 + 8 * hash(j * 1.9), life = 12 + 10 * hash(j * 5.1);
      if (a > life) continue;
      const P = (q: number): V => [bp[0] + Math.cos(ang) * sp * q, bp[1] + Math.sin(ang) * sp * q + 0.6 * q * q];
      const A = P(a), Bq = P(a + 0.9);
      warm.push(`M${f1(A[0])} ${f1(A[1])}L${f1(Bq[0] + Math.cos(ang) * 10)} ${f1(Bq[1] + Math.sin(ang) * 10)}`);
    }
  }
  // THE DROP: the final arrow slams in at 480 — white flash, a small gold flash, a flame burst, shock ring, dust, rock chunks, sparks
  const big: React.ReactNode[] = [];
  if (t >= DROP && t < DROP + 80) {
    const a = t - DROP, P0: V = [0, arrowY(FINAL)];
    if (P0[1] > yA - 600 && P0[1] < yB + 600) {
      if (a < 5) big.push(<circle key="nk" cx={6} cy={P0[1]} r={f1(150 * (1 - a / 5) + 40)} fill="url(#lk-spark)" opacity={1 - a / 5} />);
      if (a < 12) big.push(<circle key="ng" cx={20} cy={P0[1] - 30} r={f1(260 + 240 * ease.out(a / 12))} fill="url(#lk-goldglow)" opacity={0.6 * (1 - a / 12)} />);
      if (a < 16) {
        const r = ease.out(a / 16);
        big.push(<ellipse key="nfb" cx={f1(30 + 60 * r)} cy={f1(P0[1] - 40 - 70 * r)} rx={f1(80 + 220 * r)} ry={f1(70 + 180 * r)} fill="url(#lk-flame)" opacity={0.95 * (1 - r)} />);
        big.push(<ellipse key="nfb2" cx={f1(20 + 30 * r)} cy={f1(P0[1] - 20 - 40 * r)} rx={f1(50 + 120 * r)} ry={f1(40 + 90 * r)} fill="url(#lk-flame)" opacity={1 - r} />);
      }
      if (a < 20) { const r = ease.out(a / 20); big.push(<circle key="nr" cx={4} cy={P0[1]} r={f1(50 + 480 * r)} fill="none" stroke="#f0e8e0" strokeWidth={f1(12 * (1 - r) + 1)} opacity={0.5 * (1 - r)} />); }
      for (let j = 0; j < 9; j++) {
        const u = a / 40; if (u >= 1) break;
        big.push(<ellipse key={`nd${j}`} cx={f1(10 + (60 + 180 * hash(j * 2.1)) * ease.out(u))} cy={f1(P0[1] + (hash(j * 3.3) - 0.6) * 130 - 40 * u)} rx={f1(44 + 120 * u)} ry={f1(32 + 76 * u)} fill="url(#lk-dust)" opacity={(1 - u) * 0.9} />);
      }
      for (let j = 0; j < 18; j++) {
        const h1 = hash(j * 7.7), h2 = hash(j * 2.3), r = 7 + 17 * h1, vx = 2 + 8 * h2, vy = -8 + 6 * h1;
        const x = 8 + vx * a, y = P0[1] + vy * a + 0.6 * a * a, rot = a * (0.15 + 0.2 * h2) + j;
        if (y > yB + 100) continue;
        const pts = [0, 1.9, 3.4, 4.9].map((q, k) => `${f1(x + Math.cos(rot + q) * r * (0.7 + 0.4 * hash(j + k)))} ${f1(y + Math.sin(rot + q) * r * (0.7 + 0.4 * hash(j * 3 + k)))}`);
        chips.push(`M${pts.join("L")}Z`);
      }
      if (a < 30) for (let k = 0; k < 48; k++) {
        const ang = -Math.PI * 0.5 + (hash(k * 1.9) - 0.5) * Math.PI * 1.4, sp = 10 + 24 * hash(k * 2.7), life = 12 + 16 * hash(k * 3.1);
        if (a > life) continue;
        const P = (q: number): V => [6 + Math.abs(Math.cos(ang)) * sp * q, P0[1] + Math.sin(ang) * sp * q + 0.6 * q * q];
        const A = P(a), Bq = P(Math.max(0, a - 1.8));
        (a / life < 0.5 ? hot : warm).push(`M${f1(A[0])} ${f1(A[1])}L${f1(Bq[0])} ${f1(Bq[1])}`);
      }
    }
  }
  // the gold burst: sparks from the trophy held overhead, B.burst..+50
  if (t >= B.burst && t < B.burst + 50) {
    const a = t - B.burst, C = cupPoint(trophyAt(B.burst), 0.6);
    for (let k = 0; k < 70; k++) {
      const ang = -Math.PI * (0.04 + 0.92 * hash(k * 1.3)) + (hash(k * 5.3) > 0.8 ? Math.PI * 0.6 * hash(k) : 0), sp = 16 + 36 * hash(k * 2.1), life = 22 + 26 * hash(k * 3.9);
      if (a > life) continue;
      const P = (q: number): V => [C[0] + Math.cos(ang) * sp * q, C[1] + Math.sin(ang) * sp * q + 0.35 * q * q];
      const A = P(a), Bq = P(Math.max(0, a - 2.2));
      gold.push(`M${f1(A[0])} ${f1(A[1])}L${f1(Bq[0])} ${f1(Bq[1])}`);
    }
  }
  // the reveal shimmer: a gold flare runs up the ladder 528..578 (B.reveal), each arrow flashes as it catches the light
  const flares: React.ReactNode[] = [];
  if (t >= B.reveal[0] - 4 && t < B.reveal[1]) {
    for (let i = 1; i <= N_ARROWS; i++) {
      const a = t - goldF(i);
      if (a < 0 || a > 10) continue;
      const y = arrowY(i); if (y < yA || y > yB) continue;
      const k = Math.exp(-a / 3.2), L = arrowLen(i), e: V = [CA * L, y - SA * L];
      flares.push(<circle key={`gf${i}`} cx={f1(e[0] * 0.6)} cy={f1(lerp(y, e[1], 0.6))} r={f1(Math.max(80, 30 * sw) * (0.5 + k))} fill="url(#lk-goldglow)" opacity={0.85 * k} />);
    }
    const fy = goldFrontY(t);
    if (fy < 0 && t < goldF(N_ARROWS) + 6) {
      const L = Math.max(100, 64 * sw);
      flares.push(<g key="star" opacity={0.9}><circle cx={70} cy={f1(fy)} r={f1(L * 1.4)} fill="url(#lk-spark)" /><path d={`M${f1(70 - L * 1.6)} ${f1(fy)}H${f1(70 + L * 1.6)}M70 ${f1(fy - L)}V${f1(fy + L)}`} stroke="#fff4d0" strokeWidth={f1(2.4 * sw)} /></g>);
    }
  }
  // drifting dust motes in the gorge (world-wrapped around the camera)
  const motes: React.ReactNode[] = [];
  const W = 1800, H = 3000;
  for (let k = 0; k < 26; k++) {
    const bx = hash(k * 3.17) * W + t * (0.4 + 0.5 * hash(k)), by = hash(k * 5.71) * H - t * (0.25 + 0.3 * hash(k * 2));
    const x = cam.cx - W / 2 + ((((bx - cam.cx) % W) + W) % W), y = cam.cy - H / 2 + ((((by - cam.cy) % H) + H) % H);
    if (x < 10 || x < xA || x > xB || y < yA || y > yB) continue;
    motes.push(<circle key={`mt${k}`} cx={f1(x)} cy={f1(y)} r={f1(5 + 7 * hash(k * 7.3))} fill="url(#lk-mote)" opacity={0.35 + 0.3 * Math.sin(t * 0.05 + k)} />);
  }
  return (
    <g transform={camTransform(cam)}>
      {motes}
      {dust}
      {big}
      {chips.length > 0 && <path d={chips.join("")} fill="#3a3a42" stroke="#8a8a96" strokeWidth={1} />}
      {warm.length > 0 && <path d={warm.join("")} stroke="#c8a070" strokeWidth={2.4} strokeLinecap="round" fill="none" opacity={0.8} />}
      {hot.length > 0 && <path d={hot.join("")} stroke="#ffd080" strokeWidth={2.8} strokeLinecap="round" fill="none" />}
      {gold.length > 0 && <path d={gold.join("")} stroke={GOLD} strokeWidth={f1(3.2 * sw)} strokeLinecap="round" fill="none" opacity={0.9} />}
      {sparks}
      {flares}
    </g>
  );
};
