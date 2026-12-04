// THE HARDER THEY PUSH YOU DOWN... / ...THE HIGHER YOU GO.  The WORLD: charcoal haze + a soft top light, the steel pole with its
// ruler (−M in the pit, +M above) and the gold SUCCESS trophy 11,000 units up, the pit with the big coil spring on its plinth, the
// heavy plate (pole collar, gold release lever, PRESSURE gauge), the LAUNCH screen on the pit wall, THEM's rock ledge, the iron
// weights with their red words, the crane that lowers GIVE UP., the cloud decks of the climb, the gold sunrise at the top, the
// top platform + the next, taller pole for the loop, and the dust / sparks / release burst.
//
// Draw order, back to front (all components take t + cam and place themselves; nothing else is needed around them):
//   <defs><PDWorldDefs/></defs>  Sky  Pit  Ledge  Pole  LaunchScreen  Spring  Plate  PressureGauge  Crane
//   [THEM on the ledge, YOU]  Weights  [THEM standing on the stack]  Debris  [CloudsFront]
//
// Camera: screen = ax + (world - c) * z (same as lastplace/world.tsx). World y grows DOWN, plate top at rest = 0, pole at x = 0.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { DROP, GOLD, LEDGE, LEVER, PLATE_CX, PLATE_W, POLE_X, RED, SANS, SPRING_REST, TOP_Y, TROPHY_Y, WEIGHTS, launchM, plateDepth, pressureKg, sm } from "./tl";

const D2R = Math.PI / 180, TAU = Math.PI * 2;
const f1 = (n: number) => n.toFixed(1);
export type Cam = { cx: number; cy: number; ax: number; ay: number; z: number };
/** the bottom centre of the weight stack on YOU's back (world); `tilt` (optional) = the stack's rotation in degrees */
export type Sh = ((t: number) => V) & { tilt?: (t: number) => number };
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
/** 1250 -> "1,250" */
export const commas = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

// ---------------------------------------------------------------- geometry (world units)
export const PLATE_T = 50;                                   // plate thickness: underside at plateDepth + PLATE_T
export const PLATE_X0 = PLATE_CX - PLATE_W / 2, PLATE_X1 = PLATE_CX + PLATE_W / 2;
export const POLE_W = 44;
export const PIT_L = -640, PIT_R = 1030;                     // pit walls (left ground edge, right cliff face)
export const PIT_FLOOR = SPRING_REST + 200;                  // 720: where THEM + the weights end up after the drop
export const PLINTH = { x0: 20, x1: 500 };                   // steel plinth under the spring, top at SPRING_REST
export const LEDGE_LIP = 745;                                // left end of the ledge top (y = LEDGE.y)
export const SPRING_R = 212, SPRING_RY = 34, SPRING_WT = 20, SPRING_N = 6.5;
export const PANEL = { x: 588, y: 66, w: 412, h: 232 };      // LAUNCH screen on the pit's back wall (world, fixed)
export const GAUGE = { dx: -176, dy: 26, r: 104 };            // gauge centre relative to (POLE_X, plateDepth): rides with the plate
export const UNITS_PER_M_UP = -TOP_Y / 1000;                 // 10.8: the ruler above 0 (TOP_Y = +1,000 M)
export const UNITS_PER_M_PIT = 40;                           // the ruler in the pit (matches tl.heightM)
/** free pit floor after the drop (for THEM lying there): left of the plinth and right of it */
export const PIT_FREE = { left: [PIT_L + 20, -60] as [number, number], right: [PLINTH.x1 + 20, PIT_R - 20] as [number, number], y: PIT_FLOOR };

// ---------------------------------------------------------------- timing helpers
const changes = (fn: (t: number) => number, from = 0, to = 840): [number, number, number][] => {
  const out: [number, number, number][] = [];
  let prev = fn(from);
  for (let t = from + 1; t <= to; t++) { const v = fn(t); if (v !== prev) { out.push([t, prev, v]); prev = v; } }
  return out;
};
const LAUNCH_CH = changes(launchM);       // [frame, from, to]
const PRESS_CH = changes(pressureKg);
/** spring heat 0..1 (cold steel -> orange-hot embers); cools fast after the release */
export const springHeat = (t: number) => {
  const h = (d: number) => Math.pow(clamp((d - 60) / 340), 1.3);
  return t < DROP ? h(plateDepth(t)) : h(400) * Math.exp(-(t - DROP) / 14);
};
/** the release burst 0..1 (decays) */
export const burstAt = (t: number) => (t >= DROP ? Math.exp(-(t - DROP) / 10) : 0);

// ---------------------------------------------------------------- lever
const LEV_PIV: V = [534, 22];
const LEV_LEN = Math.hypot(LEVER.x - LEV_PIV[0], LEVER.y - LEV_PIV[1]);
const LEV_LOCK = Math.atan2(LEVER.x - LEV_PIV[0], -(LEVER.y - LEV_PIV[1])) / D2R; // deg from vertical, + = toward +x (~26)
const LEV_OPEN = -68;
/** lever angle in degrees from vertical (+ leans right = locked, about +26; released = -68, pulled toward YOU). 600-604 pull. */
export const leverAngle = (t: number) => {
  if (t < DROP) return LEV_LOCK - 4 * sm(585, 598, t) * (0.6 + 0.4 * Math.sin(t * 2.1)); // strained by the grip
  if (t < 812) return lerp(LEV_LOCK, LEV_OPEN, ease.back((t - DROP) / 4));
  return lerp(LEV_OPEN, LEV_LOCK, sm(812, 836, t)); // re-armed for the loop
};
export const leverPivot = (t: number): V => [LEV_PIV[0], LEV_PIV[1] + plateDepth(t)];
/** world point of the lever's knob (YOU's hand grips this). At rest + locked it is tl.LEVER exactly. */
export const leverGrip = (t: number): V => {
  const p = leverPivot(t), a = leverAngle(t) * D2R;
  return [p[0] + LEV_LEN * Math.sin(a), p[1] - LEV_LEN * Math.cos(a)];
};

// ---------------------------------------------------------------- weights: stack, ledge fall, crane, fling
/** each weight's centre offset along the stack from BILLS' centre (world), and a hair of extra rotation (deg): near-flush, so
 *  every block sits flat on the one below (an inverted pyramid: each one is wider than the last) */
const OFFS = [0, 6, -4, -12, -8], TILT = [0, 0.5, -0.4, 0.5, -0.3];
/** a landed weight settles: a small rebound (the heavy ones barely bounce, they THUD) */
const hop = (tau: number, k = 1) => (tau >= 0 && tau < 7 ? -10 * k * Math.sin((Math.PI * tau) / 7) * (1 - tau / 7) : 0);
const settleK = (i: number) => 1.1 - 0.18 * i;
const tremble = (t: number, i: number) => (t >= 500 && t < DROP ? (t < 549 ? 0.5 : 0.2) * Math.sin(t * 3.1 + i * 1.7) + 0.25 * Math.sin(t * 7.3 + i) * (t < 549 ? 1 : 0.3) : 0);
export type WPose = { x: number; y: number; rot: number };   // centre + rotation (deg) of a weight
/** the stack on YOU's back at time t (only weights that have landed, + `force` if given; pre-drop). Each weight sits on the one
 *  below along the stack's up-normal (the stack tilts with his back: sh.tilt). top = y of the top surface at the stack's axis. */
export const stackAt = (t: number, sh: Sh, force = -1) => {
  const tt = Math.min(t, DROP - 0.01), s = sh(tt), rot = sh.tilt ? sh.tilt(tt) : 0, r = rot * D2R;
  const u: V = [Math.sin(r), -Math.cos(r)], tau: V = [Math.cos(r), Math.sin(r)];
  let hgt = 0, topI = -1;
  const poses: (WPose | null)[] = [];
  WEIGHTS.forEach((w, i) => {
    if (tt < w.land && i !== force) { poses.push(null); return; }
    const a = OFFS[i], b = hgt + w.h / 2;
    poses.push({ x: s[0] + tau[0] * a + u[0] * b, y: s[1] + tau[1] * a + u[1] * b + hop(tt - w.land, settleK(i)), rot: rot + TILT[i] + tremble(tt, i) });
    hgt += w.h; topI = i;
  });
  const a = topI >= 0 ? OFFS[topI] : 0;
  const topC: V = [s[0] + tau[0] * a + u[0] * hgt, s[1] + tau[1] * a + u[1] * hgt];
  /** a point on the top surface, dx along it from the top weight's centre (world) */
  const surf = (dx: number): V => [topC[0] + tau[0] * dx, topC[1] + tau[1] * dx];
  return { poses, top: topC[1], x: topC[0], rot, topI, topW: topI >= 0 ? WEIGHTS[topI].w : 0, surf };
};
/** y of the top surface of the stack (= shoulders y before the first weight and after the drop) */
export const stackTopY = (t: number, shoulders: Sh) => (t >= DROP ? shoulders(t)[1] : stackAt(t, shoulders).top);
/** the top face of a weight is this much narrower than its base (its sides taper in) */
export const W_TOP = 0.93;
/** where weight i sits on the ledge just before it is pushed off (centre) */
export const ledgeSeat = (i: number): V => [LEDGE_LIP + WEIGHTS[i].w * 0.36, LEDGE.y - WEIGHTS[i].h / 2];
const CR = { inA: 380, hang: 440, slam: 494, land: 500, unhook: 504, hookUp: 528, outA: 510, outB: 546, tipY: -1850 };
/** GIVE UP. on the crane (t < 500): centre, rotation, hook point. It is lowered onto its slot on top of the stack. */
const giveUpHang = (t: number, sh: Sh) => {
  const w = WEIGHTS[4], slot = stackAt(Math.min(t, w.land - 0.01), sh, 4).poses[4]!;
  const sx = slot.x, top = slot.y + w.h / 2;   // slot: where its centre goes; top = where its BOTTOM goes
  let x: number, yb: number;
  if (t < CR.hang) { const u = ease.out((t - CR.inA) / (CR.hang - CR.inA)); x = lerp(1900, sx, u); yb = lerp(top - 1150, top - 430, u); }
  else if (t < CR.slam) { x = sx; yb = lerp(top - 430, top - 36, ease.inOut((t - CR.hang) / (CR.slam - CR.hang))); }
  else { x = sx; yb = lerp(top - 36, top, ease.in((t - CR.slam) / (CR.land - CR.slam))); }
  const sway = 5 * Math.exp(-(t - CR.inA) / 38) * Math.sin((t - CR.inA) * 0.17); // pendulum, deg
  const L = Math.max(80, yb - w.h - CR.tipY);
  const xs = x + Math.sin(sway * D2R) * L * 0.25;
  // it hangs level, then in the last frames before the slam it settles to the stack's tilt
  const rot = lerp(sway * 0.6, slot.rot, sm(CR.slam - 14, CR.land, t));
  return { pose: { x: xs, y: yb - w.h / 2, rot } as WPose, tipX: x, hook: [xs, yb - w.h - 52] as V };
};
// after the release: each weight is flung (ballistic, spinning) and lands in the pit. yb = its bottom. The pit is 1670 wide
// with the spring's plinth in the middle (x 20..500), so the two big ones go left: ALONE on the floor, NO MONEY on it, and
// GIVE UP. is thrown clear of the pit and lands teetering on its left rim (centre just past the edge, right end over the pit),
// little BILLS on top of it; REJECTED tops the left pile. The right floor is left free for THEM.
const FLING = [
  { x: -770, yb: -300, rot: 0.8, land: 690, vy: -50, turns: -1 },            // BILLS: on top of GIVE UP. on the left rim
  { x: -335, yb: PIT_FLOOR - 175 - 140, rot: 0.4, land: 684, vy: -56, turns: -1 }, // REJECTED: on NO MONEY (left pile)
  { x: -352, yb: PIT_FLOOR - 175, rot: -2, land: 682, vy: -54, turns: -1 },   // NO MONEY: on ALONE (left)
  { x: -342, yb: PIT_FLOOR, rot: 0.8, land: 676, vy: -60, turns: 1 },         // ALONE: pit floor left
  { x: -655, yb: 0, rot: 0, land: 672, vy: -44, turns: -1 },                  // GIVE UP.: teetering on the left rim (x -1065..-245)
];
/** where each weight lies in the pit after ~690 (centre + rot) */
export const pitRest = (i: number): WPose => ({ x: FLING[i].x, y: FLING[i].yb - WEIGHTS[i].h / 2, rot: FLING[i].rot });
/** pose of weight i at time t, or null when not in the world. launchFrom(i) overrides the ledge seat (e.g. a THEM's hands). */
export const weightPose = (i: number, t: number, sh: Sh, launchFrom?: (i: number) => V): WPose | null => {
  const w = WEIGHTS[i];
  if (t >= DROP) {
    const s0 = stackAt(DROP - 0.01, sh).poses[i];
    if (!s0) return null;
    const F = FLING[i], T = F.land - DROP, tau = t - DROP, yT = F.yb - w.h / 2;
    if (tau >= T) return { x: F.x, y: yT + hop(tau - T, settleK(i)) * 1.4, rot: F.rot };
    const g = (2 * (yT - s0.y - F.vy * T)) / (T * T);
    const ux = 1 - Math.pow(1 - tau / T, 2.2); // outward fast, then drifts down (air drag)
    return { x: lerp(s0.x, F.x, ux), y: s0.y + F.vy * tau + 0.5 * g * tau * tau, rot: lerp(s0.rot, F.rot + 360 * F.turns, tau / T) };
  }
  if (t >= w.land) return stackAt(t, sh).poses[i];
  if ("crane" in w && w.crane) return t >= CR.inA ? giveUpHang(t, sh).pose : null;
  // ledge: pushed in along the ledge (drop-12 .. drop-2), tipped off, falls onto the stack top
  if (t < w.drop - 12) return null;
  const seat = launchFrom ? launchFrom(i) : ledgeSeat(i);
  if (t < w.drop) {
    if (launchFrom) return { x: seat[0], y: seat[1], rot: 0 };
    const u = ease.out((t - (w.drop - 12)) / 10);
    return { x: seat[0] + 260 * (1 - u), y: seat[1], rot: -6 * sm(w.drop - 3, w.drop, t) };
  }
  const tgt = stackAt(w.land, sh).poses[i], T = w.land - w.drop, tau = t - w.drop;
  if (!tgt) return null;
  const x1 = tgt.x, y1 = tgt.y; // landing centre on the stack
  const vy = -9, g = (2 * (y1 - seat[1] - vy * T)) / (T * T);
  return { x: lerp(seat[0], x1, tau / T), y: seat[1] + vy * tau + 0.5 * g * tau * tau, rot: lerp(-6, tgt.rot, tau / T) - 26 * Math.sin((Math.PI * tau) / T) };
};

// ---------------------------------------------------------------- defs
const blur = (id: string, s: number) => (
  <filter id={id} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation={s} /></filter>
);
export const PDWorldDefs: React.FC = () => (
  <>
    {blur("pd-b3", 3)}{blur("pd-b8", 8)}{blur("pd-b16", 16)}
    <linearGradient id="pd-night" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0a0a0d" /><stop offset="30%" stopColor="#131317" /><stop offset="52%" stopColor="#1c1c22" /><stop offset="78%" stopColor="#121215" /><stop offset="100%" stopColor="#08080a" />
    </linearGradient>
    <linearGradient id="pd-dawn" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#120f0d" /><stop offset="35%" stopColor="#1e1812" /><stop offset="58%" stopColor="#3a2816" /><stop offset="74%" stopColor="#8a5420" />
      <stop offset="82%" stopColor="#e09a40" /><stop offset="88%" stopColor="#ffcf7a" /><stop offset="94%" stopColor="#b8742c" /><stop offset="100%" stopColor="#4a2e14" />
    </linearGradient>
    <radialGradient id="pd-haze"><stop offset="0%" stopColor="#5a5a66" stopOpacity={0.3} /><stop offset="60%" stopColor="#40404a" stopOpacity={0.1} /><stop offset="100%" stopColor="#30303a" stopOpacity={0} /></radialGradient>
    <radialGradient id="pd-cloud"><stop offset="0%" stopColor="#8a8a96" stopOpacity={0.55} /><stop offset="45%" stopColor="#5a5a66" stopOpacity={0.28} /><stop offset="100%" stopColor="#3a3a44" stopOpacity={0} /></radialGradient>
    <radialGradient id="pd-cloudgold"><stop offset="0%" stopColor="#ffe2a8" stopOpacity={0.7} /><stop offset="45%" stopColor="#d89a4a" stopOpacity={0.32} /><stop offset="100%" stopColor="#8a5a2a" stopOpacity={0} /></radialGradient>
    <radialGradient id="pd-sun"><stop offset="0%" stopColor="#fff8e0" /><stop offset="12%" stopColor="#ffe6a0" stopOpacity={0.9} /><stop offset="35%" stopColor="#ffc060" stopOpacity={0.35} /><stop offset="100%" stopColor="#ff9a30" stopOpacity={0} /></radialGradient>
    <linearGradient id="pd-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#e8ecf4" stopOpacity={0.16} /><stop offset="60%" stopColor="#c8d0dc" stopOpacity={0.08} /><stop offset="100%" stopColor="#a8b0c0" stopOpacity={0.02} /></linearGradient>
    <radialGradient id="pd-pool"><stop offset="0%" stopColor="#c8d0dc" stopOpacity={0.16} /><stop offset="100%" stopColor="#c8d0dc" stopOpacity={0} /></radialGradient>
    <linearGradient id="pd-pitback" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#17171c" /><stop offset="35%" stopColor="#101014" /><stop offset="100%" stopColor="#060608" /></linearGradient>
    <linearGradient id="pd-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#24242a" /><stop offset="18%" stopColor="#16161a" /><stop offset="100%" stopColor="#070709" /></linearGradient>
    <linearGradient id="pd-pole" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#101114" /><stop offset="30%" stopColor="#3a3d45" /><stop offset="45%" stopColor="#4a4e58" /><stop offset="75%" stopColor="#1e2025" /><stop offset="100%" stopColor="#0c0d10" /></linearGradient>
    <linearGradient id="pd-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3c3f47" /><stop offset="45%" stopColor="#26282e" /><stop offset="100%" stopColor="#131418" /></linearGradient>
    <linearGradient id="pd-steeltop" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2a2c33" /><stop offset="100%" stopColor="#5a5e68" /></linearGradient>
    <linearGradient id="pd-coil" gradientUnits="userSpaceOnUse" x1={PLATE_CX - SPRING_R - 10} y1="0" x2={PLATE_CX + SPRING_R + 10} y2="0">
      <stop offset="0%" stopColor="#1e2025" /><stop offset="18%" stopColor="#5a5f6a" /><stop offset="36%" stopColor="#b4bac6" /><stop offset="52%" stopColor="#7a808c" /><stop offset="80%" stopColor="#3a3d45" /><stop offset="100%" stopColor="#16171b" />
    </linearGradient>
    <linearGradient id="pd-coilhot" gradientUnits="userSpaceOnUse" x1={PLATE_CX - SPRING_R - 10} y1="0" x2={PLATE_CX + SPRING_R + 10} y2="0">
      <stop offset="0%" stopColor="#5a1204" /><stop offset="18%" stopColor="#c8400c" /><stop offset="36%" stopColor="#ffb050" /><stop offset="52%" stopColor="#ff7a1e" /><stop offset="80%" stopColor="#a8300a" /><stop offset="100%" stopColor="#4a0e04" />
    </linearGradient>
    <radialGradient id="pd-ember"><stop offset="0%" stopColor="#ff8a2a" stopOpacity={0.55} /><stop offset="40%" stopColor="#ff5a14" stopOpacity={0.2} /><stop offset="100%" stopColor="#a02a08" stopOpacity={0} /></radialGradient>
    <linearGradient id="pd-iron" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3a3a42" /><stop offset="22%" stopColor="#24242a" /><stop offset="100%" stopColor="#0c0c0f" /></linearGradient>
    <linearGradient id="pd-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fff4c8" /><stop offset="30%" stopColor="#ffd36a" /><stop offset="65%" stopColor="#d8962e" /><stop offset="100%" stopColor="#8a5818" /></linearGradient>
    <linearGradient id="pd-goldh" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#8a5818" /><stop offset="35%" stopColor="#ffe08a" /><stop offset="55%" stopColor="#ffcf5a" /><stop offset="100%" stopColor="#9a6420" /></linearGradient>
    <radialGradient id="pd-goldglow"><stop offset="0%" stopColor="#fff2c8" stopOpacity={0.9} /><stop offset="20%" stopColor="#ffd36a" stopOpacity={0.45} /><stop offset="55%" stopColor="#ffb040" stopOpacity={0.12} /><stop offset="100%" stopColor="#ff9a30" stopOpacity={0} /></radialGradient>
    <radialGradient id="pd-redglow"><stop offset="0%" stopColor="#ff3b30" stopOpacity={0.6} /><stop offset="45%" stopColor="#ff3b30" stopOpacity={0.18} /><stop offset="100%" stopColor="#ff3b30" stopOpacity={0} /></radialGradient>
    <radialGradient id="pd-face" cx="50%" cy="40%"><stop offset="0%" stopColor="#24242a" /><stop offset="100%" stopColor="#0b0b0e" /></radialGradient>
    <linearGradient id="pd-panel" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#120e06" /><stop offset="100%" stopColor="#060503" /></linearGradient>
    <radialGradient id="pd-dust"><stop offset="0%" stopColor="#9a9aa4" stopOpacity={0.5} /><stop offset="55%" stopColor="#6a6a74" stopOpacity={0.2} /><stop offset="100%" stopColor="#4a4a54" stopOpacity={0} /></radialGradient>
    <linearGradient id="pd-pitfog" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#30303a" stopOpacity={0} /><stop offset="100%" stopColor="#30303a" stopOpacity={0.35} /></linearGradient>
    <pattern id="pd-led" patternUnits="userSpaceOnUse" width={7} height={7}><path d="M0 6.2H7M6.2 0V7" stroke="#000" strokeWidth={1.6} opacity={0.55} /></pattern>
  </>
);

// ---------------------------------------------------------------- sky (screen space + world clouds)
/** 0 at the base, 1 at the top platform */
export const altitude = (cam: Cam) => clamp(cam.cy / TOP_Y);
/** gold dawn 0..1: rises with the climb + the sunrise beat 660-700, back to night over 806-838 for the loop */
export const dawnAt = (t: number, cam: Cam) => sm(0.4, 0.97, altitude(cam)) * (0.5 + 0.5 * sm(658, 704, t)) * (1 - sm(806, 838, t));
type Deck = { y: number; P: number; n: number; s: number; op: number; gold: number };
const DECKS: Deck[] = [
  { y: -1500, P: 0.3, n: 7, s: 0.7, op: 0.5, gold: 0 },
  { y: -2400, P: 0.3, n: 7, s: 0.7, op: 0.55, gold: 0.4 },
  { y: -3000, P: 0.3, n: 7, s: 0.75, op: 0.6, gold: 0.9 },
  { y: -2900, P: 1, n: 8, s: 1, op: 0.7, gold: 0 },
  { y: -4500, P: 1, n: 8, s: 1.1, op: 0.8, gold: 0.15 },
  { y: -6100, P: 1, n: 8, s: 1.15, op: 0.85, gold: 0.35 },
  { y: -7700, P: 1, n: 8, s: 1.2, op: 0.85, gold: 0.6 },
  { y: -9300, P: 1, n: 8, s: 1.25, op: 0.75, gold: 0.85 },
  { y: -10330, P: 1, n: 11, s: 1.1, op: 0.95, gold: 1 },   // the sea of clouds under the top platform
];
const deck = (d: Deck, k: number, t: number, cam: Cam, dawn: number, key: string) => {
  const sy = cam.ay + (d.y - cam.cy * d.P) * cam.z;
  if (sy < -500 * d.s * cam.z - 300 || sy > 2300 + 300 * d.s * cam.z) return null;
  const out: React.ReactNode[] = [];
  const g = d.gold * dawn;
  for (let j = 0; j < d.n; j++) {
    const h1 = hash(k * 31 + j * 1.3), h2 = hash(k * 17 + j * 2.9), h3 = hash(k * 7 + j * 4.7);
    const x = -1500 + (j / (d.n - 1)) * 3800 + (h1 - 0.5) * 300 + Math.sin(t * 0.01 + j) * 30;
    const y = d.y + (h2 - 0.5) * 220 * d.s;
    const rx = (420 + 260 * h3) * d.s, ry = (90 + 70 * h1) * d.s;
    if (g < 0.98) out.push(<ellipse key={`${key}${j}`} cx={f1(x)} cy={f1(y)} rx={f1(rx)} ry={f1(ry)} fill="url(#pd-cloud)" opacity={d.op * (1 - g * 0.8)} />);
    if (g > 0.02) out.push(<ellipse key={`${key}g${j}`} cx={f1(x)} cy={f1(y)} rx={f1(rx)} ry={f1(ry)} fill="url(#pd-cloudgold)" opacity={d.op * g} />);
  }
  return <g key={key} transform={camTransform(cam, d.P)}>{out}</g>;
};
export const Sky: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const dawn = dawnAt(t, cam), alt = altitude(cam), b = burstAt(t);
  const sunY = lerp(1640, 1440, sm(650, 770, t)) + (1 - alt) * 900;
  return (
    <g>
      <rect x={-60} y={-60} width={1200} height={2040} fill="url(#pd-night)" />
      {dawn > 0 && <rect x={-60} y={-60} width={1200} height={2040} fill="url(#pd-dawn)" opacity={dawn} />}
      {dawn > 0 && <circle cx={770} cy={f1(sunY)} r={520} fill="url(#pd-sun)" opacity={dawn} />}
      {/* drifting charcoal haze banks */}
      {[0, 1, 2, 3, 4].map((k) => {
        const w = 1500, x = ((((hash(k * 3.1) * w + t * (0.3 + 0.2 * hash(k))) % w) + w) % w) - 210;
        return <ellipse key={k} cx={f1(x)} cy={f1(260 + 300 * k + 60 * hash(k * 1.7))} rx={420 + 160 * hash(k * 2.3)} ry={100 + 60 * hash(k * 4.1)} fill="url(#pd-haze)" opacity={0.75 * (1 - 0.5 * dawn)} />;
      })}
      {/* the soft top light over the plate (world): a faint shaft through the haze + a pool on the plate */}
      <g transform={camTransform(cam)}>
        <path d={`M${PLATE_CX - 150} -2700L${PLATE_CX + 150} -2700L${PLATE_CX + 560} 60L${PLATE_CX - 560} 60Z`} fill="url(#pd-beam)" opacity={1 + 0.8 * b} />
        <ellipse cx={PLATE_CX} cy={-20} rx={700} ry={210} fill="url(#pd-pool)" opacity={1 + b} />
      </g>
      {DECKS.map((d, k) => deck(d, k, t, cam, dawn, `d${k}`))}
    </g>
  );
};
/** optional: thin fast cloud streaks drawn IN FRONT of the figures during the climb (P 1.25) */
export const CloudsFront: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  if (t < DROP) return null;
  const dawn = dawnAt(t, cam);
  return <g>{[-3700, -5600, -7600, -9100].map((y, k) => deck({ y, P: 1.25, n: 6, s: 1.3, op: 0.42, gold: clamp(-y / 9000) }, k + 20, t, cam, dawn, `f${k}`))}</g>;
};

// ---------------------------------------------------------------- the pit (back wall, floor, left ground, cliff base)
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
export const Pit: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const [yA, yB] = viewY(cam, 200);
  if (yB < -600 || yA > 1700) return null;
  const heat = springHeat(t);
  const seams: string[] = [];
  for (let x = PIT_L + 150; x < PIT_R; x += 170) seams.push(`M${x} 6V${PIT_FLOOR}`);
  for (let y = 180; y < PIT_FLOOR; y += 180) seams.push(`M${PIT_L} ${y}H${PIT_R}`);
  return (
    <g transform={camTransform(cam)}>
      <rect x={PIT_L} y={0} width={PIT_R - PIT_L} height={PIT_FLOOR + 10} fill="url(#pd-pitback)" />
      <path d={seams.join("")} stroke="#1f1f25" strokeWidth={2} />
      {/* the spring's heat lights the pit */}
      {heat > 0.02 && <ellipse cx={PLATE_CX} cy={460} rx={720} ry={420} fill="url(#pd-ember)" opacity={0.7 * heat} />}
      <rect x={PIT_L} y={PIT_FLOOR - 260} width={PIT_R - PIT_L} height={260} fill="url(#pd-pitfog)" />
      {/* floor */}
      <path d={`${jag([[PIT_L, PIT_FLOOR], [PIT_R, PIT_FLOOR]], 6, 3)}L${PIT_R} 1700L${PIT_L} 1700Z`} fill="url(#pd-rock)" />
      <path d={jag([[PIT_L, PIT_FLOOR], [PIT_R, PIT_FLOOR]], 6, 3)} stroke="#5a5a66" strokeWidth={2.2} fill="none" />
      {/* left ground block: top at 0, its cut face is the pit's left wall */}
      <path d={`${jag([[-3200, 0], [PIT_L, 0], [PIT_L + 8, PIT_FLOOR]], 10, 7)}L${PIT_L} 1700L-3200 1700Z`} fill="url(#pd-rock)" />
      <path d={jag([[-3200, 0], [PIT_L, 0]], 8, 7)} stroke="#7a7a86" strokeWidth={2.4} fill="none" opacity={0.8} />
      <path d={jag([[PIT_L, 0], [PIT_L + 8, PIT_FLOOR]], 10, 9)} stroke="#3a3a44" strokeWidth={2} fill="none" />
      {/* the pole's foot */}
      <rect x={POLE_X - 52} y={PIT_FLOOR - 30} width={104} height={30} fill="url(#pd-steel)" stroke="#55555f" strokeWidth={2} />
    </g>
  );
};

// ---------------------------------------------------------------- THEM's rock ledge (right, high) + the cliff that is the pit's right wall
const LEDGE_D = (() => {
  const top = jag([[LEDGE_LIP, LEDGE.y], [1500, LEDGE.y - 6], [3200, LEDGE.y]], 7, 21);
  const under = jag([[3200, 1700], [PIT_R, 1700], [PIT_R, PIT_FLOOR], [PIT_R - 14, 200], [PIT_R + 8, -200], [960, LEDGE.y + 140], [860, LEDGE.y + 92], [LEDGE_LIP + 20, LEDGE.y + 46], [LEDGE_LIP, LEDGE.y]], 16, 33).replace("M", "L");
  return { fill: `${top}${under}Z`, top, face: jag([[LEDGE_LIP, LEDGE.y], [LEDGE_LIP + 20, LEDGE.y + 46], [860, LEDGE.y + 92], [960, LEDGE.y + 140], [PIT_R + 8, -200], [PIT_R - 14, 200], [PIT_R, PIT_FLOOR]], 16, 33) };
})();
export const Ledge: React.FC<{ t: number; cam: Cam }> = ({ cam }) => {
  const [xA] = viewX(cam, 200);
  if (xA > 3200) return null;
  const cracks = "M1180 -500l40 70l-16 60M1480 -540l-30 90l26 70M1220 -150l60 80l-20 90M1120 300l50 60M1400 120l-40 90";
  return (
    <g transform={camTransform(cam)}>
      <path d={LEDGE_D.fill} fill="url(#pd-rock)" />
      <path d={cracks} stroke="#0a0a0c" strokeWidth={3} fill="none" opacity={0.8} />
      <path d={LEDGE_D.face} stroke="#34343c" strokeWidth={2.2} fill="none" />
      {/* the top surface, rim-lit from above */}
      <path d={LEDGE_D.top} stroke="#8a8a96" strokeWidth={8} fill="none" opacity={0.18} filter="url(#pd-b3)" />
      <path d={LEDGE_D.top} stroke="#9a9aa6" strokeWidth={2.6} fill="none" />
      {/* a few loose stones */}
      <path d={`M${LEDGE_LIP + 40} ${LEDGE.y}q8 -14 22 0ZM1340 ${LEDGE.y - 2}q10 -18 28 0ZM1620 ${LEDGE.y - 4}q6 -10 16 0Z`} fill="#2a2a30" stroke="#6a6a76" strokeWidth={1.4} />
    </g>
  );
};

// ---------------------------------------------------------------- the trophy
/** the gold SUCCESS cup, base centre at (0, 0), ~200 wide x 250 tall, drawn upward. glow 0..1 */
export const TrophyArt: React.FC<{ glow?: number; t?: number; text?: boolean }> = ({ glow = 1, t = 0, text = true }) => {
  const br = 0.92 + 0.08 * Math.sin(t * 0.12);
  const cup = "M-92 -246C-92 -170 -70 -128 -22 -112L-16 -76H16L22 -112C70 -128 92 -170 92 -246Z";
  return (
    <g>
      {glow > 0 && <ellipse cx={0} cy={-150} rx={420} ry={420} fill="url(#pd-goldglow)" opacity={glow * 0.85 * br} />}
      {/* handles */}
      <path d="M-88 -228C-150 -228 -150 -150 -64 -136M88 -228C150 -228 150 -150 64 -136" stroke="url(#pd-goldh)" strokeWidth={13} fill="none" strokeLinecap="round" />
      <path d={cup} fill="url(#pd-goldh)" />
      <path d={cup} fill="url(#pd-gold)" opacity={0.55} />
      <ellipse cx={0} cy={-246} rx={92} ry={14} fill="#7a4a12" stroke="#ffe8a8" strokeWidth={3} />
      <path d="M-70 -220C-66 -170 -50 -140 -30 -128" stroke="#fff8e0" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.75} />
      {/* stem + base with the SUCCESS plate */}
      <path d="M-16 -76L-26 -52H26L16 -76Z" fill="url(#pd-goldh)" />
      <rect x={-74} y={-52} width={148} height={52} rx={6} fill="#1a1206" stroke="url(#pd-goldh)" strokeWidth={6} />
      {text && <text x={0} y={-17} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={25} letterSpacing={2.5} fill={GOLD}>SUCCESS</text>}
    </g>
  );
};

// ---------------------------------------------------------------- the pole (+ ruler, trophy, top platform, next pole)
/** the next, taller pole extends out of the old tip during the loop tail (0..1) */
export const nextPoleAt = (t: number) => sm(772, 826, t);
const NEXT_H = 7000;
export const Pole: React.FC<{ t: number; cam: Cam; trophyAt?: (t: number) => V | null; proxyY?: number; minimal?: boolean }> = ({ t, cam, trophyAt, proxyY = 96, minimal = false }) => {
  const [yA, yB] = viewY(cam, 120);
  const dawn = dawnAt(t, cam);
  const edge = mixHex("#cfd3dc", "#ffe2a0", dawn);
  const y0 = Math.max(yA, TROPHY_Y), y1 = Math.min(yB, PIT_FLOOR - 30);
  const ticks: string[] = [], major: string[] = [], labels: React.ReactNode[] = [];
  const X = POLE_X - POLE_W / 2;
  if (y1 > y0 && !minimal) { // minimal: no ruler ticks / labels, no SUCCESS plate text
    // pit: 1 M = 40 units, label every 5 M
    for (let m = Math.max(0, Math.ceil(y0 / UNITS_PER_M_PIT)); m * UNITS_PER_M_PIT <= Math.min(y1, PIT_FLOOR - 40); m++) {
      const y = m * UNITS_PER_M_PIT, big = m % 5 === 0;
      (big ? major : ticks).push(`M${X - 4} ${y}h${big ? -30 : -14}`);
      if (big) labels.push(<text key={`p${m}`} x={X - 44} y={y + 10} textAnchor="end" fontFamily={SANS} fontWeight={700} fontSize={30} fill={m === 0 ? "#e8e8f0" : "#9a9aa6"}>{m === 0 ? "0 M" : `−${m} M`}</text>);
    }
    // above: 10 M = 108 units, label every 50 M
    for (let m = Math.max(10, Math.ceil(-y1 / UNITS_PER_M_UP / 10) * 10); m <= Math.min(1000, -y0 / UNITS_PER_M_UP); m += 10) {
      const y = -m * UNITS_PER_M_UP, big = m % 50 === 0;
      (big ? major : ticks).push(`M${X - 4} ${f1(y)}h${big ? -30 : -14}`);
      if (big) labels.push(<text key={`u${m}`} x={X - 44} y={f1(y + (m === 1000 ? -26 : 10))} textAnchor="end" fontFamily={SANS} fontWeight={700} fontSize={m === 1000 ? 40 : 30} fill={m === 1000 ? GOLD : "#9a9aa6"}>{`+${commas(m)} M`}</text>);
    }
  }
  // trophy: on the tip until YOU grabs it (trophyAt returns his hand point)
  const held = trophyAt ? trophyAt(t) : null;
  const tipY = TROPHY_Y, ext = nextPoleAt(t), nTop = tipY - NEXT_H * ext;
  const trophyScr = toScreen(cam, [POLE_X, tipY - 125]);
  // far proxy: when the real trophy is above the frame, a small gold glow + tiny cup sits at proxyY on the pole line
  const proxy = (target: number, wy: number, op: number) => {
    const real = toScreen(cam, [POLE_X, wy - 125]);
    if (real[1] >= target || op <= 0) return null;
    const k = sm(target - 2600 * cam.z, target, real[1]), s = cam.z * lerp(0.42, 1, k);
    const tw = 1 + 0.12 * Math.sin(t * 0.21);
    return (
      <g transform={`translate(${f1(real[0])} ${f1(target + 125 * s)}) scale(${s.toFixed(4)})`} opacity={op}>
        <ellipse cx={0} cy={-125} rx={900 * tw} ry={900 * tw} fill="url(#pd-goldglow)" opacity={0.9 * (1 - 0.5 * k)} />
        <path d={`M-${f1(620 * tw)} -125H${f1(620 * tw)}M0 -${f1(125 + 520 * tw)}V${f1(-125 + 520 * tw)}`} stroke="#ffe6a0" strokeWidth={7} opacity={0.5 * (1 - k)} />
        <TrophyArt glow={0.6} t={t} text={!minimal} />
      </g>
    );
  };
  const showTip = !held;
  const visTop = y0 <= tipY + 400 && yA <= tipY + 400;
  return (
    <g>
      <g transform={camTransform(cam)}>
        {y1 > y0 && (
          <g>
            <rect x={X} y={f1(y0)} width={POLE_W} height={f1(y1 - y0)} fill="url(#pd-pole)" />
            <path d={`M${X} ${f1(y0)}V${f1(y1)}M${X + POLE_W} ${f1(y0)}V${f1(y1)}`} stroke={edge} strokeWidth={9} opacity={0.08} />
            <path d={`M${X + 0.8} ${f1(y0)}V${f1(y1)}M${X + POLE_W - 0.8} ${f1(y0)}V${f1(y1)}`} stroke={edge} strokeWidth={2.2} opacity={0.62} />
            {/* joint bands every 600 */}
            <path d={Array.from({ length: Math.ceil((y1 - y0) / 600) + 1 }, (_, i) => { const y = Math.floor(y0 / 600) * 600 + i * 600; return y > y0 && y < y1 ? `M${X - 3} ${y}h${POLE_W + 6}` : ""; }).join("")} stroke="#5a5e68" strokeWidth={5} />
            <path d={ticks.join("")} stroke="#9a9aa6" strokeWidth={3} opacity={0.75} />
            <path d={major.join("")} stroke="#c4c4ce" strokeWidth={4} />
            {labels}
          </g>
        )}
        {/* the top platform (YOU lands at TOP_Y) */}
        {yA < TOP_Y + 300 && yB > TOP_Y - 600 && (
          <g>
            <path d={`M${POLE_X + 20} ${TOP_Y + 40}L${POLE_X + 260} ${TOP_Y + 40}L${POLE_X + 20} ${TOP_Y + 240}Z`} fill="none" stroke="#3a3d45" strokeWidth={8} />
            <rect x={POLE_X - 140} y={TOP_Y} width={760} height={40} fill="url(#pd-steel)" />
            <rect x={POLE_X - 140} y={TOP_Y - 12} width={760} height={12} fill="url(#pd-steeltop)" />
            <path d={`M${POLE_X - 140} ${TOP_Y}H${POLE_X + 620}`} stroke={mixHex("#cfd3dc", GOLD, dawn)} strokeWidth={2.6} />
            <path d={`M${POLE_X - 140} ${TOP_Y}H${POLE_X + 620}`} stroke={GOLD} strokeWidth={10} opacity={0.25 * dawn} filter="url(#pd-b3)" />
          </g>
        )}
        {/* the next, taller pole telescoping out of the old tip (loop tail) */}
        {ext > 0 && yA < tipY && (
          <g>
            <rect x={POLE_X - 18} y={f1(Math.max(nTop, yA))} width={36} height={f1(tipY - Math.max(nTop, yA))} fill="url(#pd-pole)" />
            <path d={`M${POLE_X - 17} ${f1(Math.max(nTop, yA))}V${tipY}M${POLE_X + 17} ${f1(Math.max(nTop, yA))}V${tipY}`} stroke="#cfd3dc" strokeWidth={2} opacity={0.6} />
            {nTop > yA && <g transform={`translate(${POLE_X} ${f1(nTop)})`}><TrophyArt glow={0.8} t={t} text={!minimal} /></g>}
          </g>
        )}
        {/* the tip cradle + the trophy (until grabbed) */}
        {visTop && (
          <g>
            <rect x={POLE_X - 40} y={tipY} width={80} height={18} rx={4} fill="url(#pd-steel)" stroke="#6a6a76" strokeWidth={2} />
            {showTip && <g transform={`translate(${POLE_X} ${tipY})`}><TrophyArt glow={1} t={t} text={!minimal} /></g>}
          </g>
        )}
        {held && <g transform={`translate(${f1(held[0])} ${f1(held[1] + 125)})`}><TrophyArt glow={1.15} t={t} text={!minimal} /></g>}
      </g>
      {/* far proxies: the trophy at frame 0 (a small glow far above), the next trophy at the loop tail */}
      {showTip && trophyScr[1] < proxyY && proxy(proxyY, tipY, 1)}
      {ext > 0.02 && proxy(proxyY, nTop, sm(0.05, 0.5, ext))}
    </g>
  );
};

// ---------------------------------------------------------------- LAUNCH screen
export const LaunchScreen: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const [yA, yB] = viewY(cam, 100);
  if (yB < PANEL.y - 200 || yA > PANEL.y + PANEL.h + 200) return null;
  let v = launchM(t), since = 999, big = false;
  for (const [f, a, b] of LAUNCH_CH) if (t >= f) {
    const dur = b >= 1000 ? 18 : 10, u = clamp((t - f) / dur);
    v = u < 1 ? lerp(a, b, ease.out(u)) : b; since = t - f; big = b >= 1000;
  }
  const shown = v < 100 ? Math.round(v) : Math.round(v / 10) * 10;
  const rolling = since < (big ? 18 : 10);
  const flash = since < 40 ? Math.exp(-since / (big ? 9 : 5)) : 0;
  const breathe = t >= 518 && t < DROP ? 0.5 + 0.5 * Math.sin((t - 518) * 0.35) : 0;
  const glow = 0.3 + 0.7 * flash * (big ? 1.4 : 1) + 0.25 * breathe + 0.6 * burstAt(t);
  const sc = 1 + (big ? 0.24 : 0.12) * flash;
  const { x, y, w, h } = PANEL, cx = x + w / 2;
  const numY = y + 196, numC = mixHex(GOLD, "#fff6dc", flash * 0.8);
  // the digits roll: while counting each frame's number slides up a little
  const slide = rolling && Math.floor(t) % 2 ? -5 : 0;
  return (
    <g transform={camTransform(cam)}>
      {/* sensor cable from the plinth up to the panel */}
      <path d={`M${PLINTH.x1} 610C${PLINTH.x1 + 70} 610 ${x + 30} 500 ${x + 30} ${y + h}`} stroke="#3a3a44" strokeWidth={7} fill="none" />
      <path d={`M${PLINTH.x1} 610C${PLINTH.x1 + 70} 610 ${x + 30} 500 ${x + 30} ${y + h}`} stroke={GOLD} strokeWidth={2} fill="none" opacity={0.25 + 0.5 * flash} />
      <ellipse cx={cx} cy={y + h / 2} rx={w * 0.95} ry={h * 1.15} fill="url(#pd-goldglow)" opacity={clamp(glow * 0.55, 0, 1)} />
      {big && since < 30 && <rect x={x - since * 9} y={y - since * 6} width={w + since * 18} height={h + since * 12} rx={12} fill="none" stroke={GOLD} strokeWidth={8 * (1 - since / 30) + 1} opacity={0.8 * (1 - since / 30)} />}
      <g transform={`translate(${cx} ${y + h / 2}) scale(${sc.toFixed(3)}) translate(${-cx} ${-(y + h / 2)})`}>
        <rect x={x - 12} y={y - 12} width={w + 24} height={h + 24} rx={12} fill="#0b0b0e" stroke="#5a5a66" strokeWidth={3} />
        {[[x - 2, y - 2], [x + w + 2, y - 2], [x - 2, y + h + 2], [x + w + 2, y + h + 2]].map(([bx, by], i) => <circle key={i} cx={bx} cy={by} r={4} fill="#6a6a76" />)}
        <rect x={x} y={y} width={w} height={h} rx={5} fill="url(#pd-panel)" />
        {/* LAUNCH: */}
        <text x={cx} y={y + 74} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={60} letterSpacing={5} fill="none" stroke={GOLD} strokeWidth={9} opacity={0.22}>LAUNCH:</text>
        <text x={cx} y={y + 74} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={60} letterSpacing={5} fill={GOLD}>LAUNCH:</text>
        <path d={`M${x + 22} ${y + 96}H${x + w - 22}`} stroke="#4a3a1a" strokeWidth={2} />
        {/* the number */}
        <g transform={`translate(0 ${slide})`}>
          <text x={cx} y={numY} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={90} fill="none" stroke={numC} strokeWidth={12} opacity={0.25 + 0.3 * flash}>{`${commas(shown)} M`}</text>
          <text x={cx} y={numY} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={90} fill={numC}>{`${commas(shown)} M`}</text>
        </g>
        {flash > 0.01 && <rect x={x} y={y} width={w} height={h} rx={5} fill="#ffe8a8" opacity={0.35 * flash} />}
        <rect x={x} y={y} width={w} height={h} rx={5} fill="url(#pd-led)" />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- the spring
export const Spring: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const [yA, yB] = viewY(cam, 100);
  if (yB < -200 || yA > PIT_FLOOR + 100) return null;
  const d = plateDepth(t), heat = springHeat(t);
  const pulse = t >= 549 && t < DROP ? 1 + 0.3 * Math.pow(Math.max(0, Math.sin((t - 549) * 0.42)), 6) : 1;
  const hv = clamp(heat * pulse, 0, 1.25);
  const cx = PLATE_CX, R = SPRING_R, ry = SPRING_RY, wt = SPRING_WT, N = SPRING_N;
  const c0 = d + PLATE_T + ry * 0.3, c1 = SPRING_REST + 10, L = c1 - c0;
  // after the release the coils ring: a decaying standing wave along the spring
  const tau = t - (DROP + 4), wob = tau > 0 && tau < 90 ? 34 * Math.exp(-tau / 16) * Math.sin(tau * 0.9) : 0;
  const shake = t >= 505 && t < DROP ? 1.4 * Math.sin(t * 5.3) : 0;
  const front: string[] = [], back: string[] = [];
  const halves = Math.ceil(2 * N);
  for (let k = 0; k < halves; k++) {
    const a0 = k * Math.PI, a1 = Math.min((k + 1) * Math.PI, TAU * N), pts: string[] = [];
    for (let j = 0; j <= 14; j++) {
      const th = lerp(a0, a1, j / 14), s = th / (TAU * N);
      const x = cx + R * Math.cos(th) + shake * Math.sin(th * 3), y = c0 + s * L + ry * Math.sin(th) + wob * Math.sin(Math.PI * s);
      pts.push(`${f1(x)} ${f1(y)}`);
    }
    (k % 2 === 0 ? front : back).push(`M${pts.join("L")}`);
  }
  const F = front.join(""), Bk = back.join("");
  return (
    <g transform={camTransform(cam)}>
      {hv > 0.02 && <ellipse cx={cx} cy={(c0 + c1) / 2} rx={R * 1.7} ry={L / 2 + 200} fill="url(#pd-ember)" opacity={clamp(hv)} />}
      {/* back halves (far side of each coil) */}
      <path d={Bk} stroke={mixHex("#1c1d22", "#7a2208", hv)} strokeWidth={wt * 0.9} fill="none" strokeLinecap="round" />
      {/* front halves: dark separation, steel body, heat, specular */}
      <path d={F} stroke="#060607" strokeWidth={wt + 7} fill="none" strokeLinecap="round" />
      <path d={F} stroke="url(#pd-coil)" strokeWidth={wt} fill="none" strokeLinecap="round" />
      {hv > 0.02 && <path d={F} stroke="url(#pd-coilhot)" strokeWidth={wt} fill="none" strokeLinecap="round" opacity={clamp(hv)} />}
      {hv > 0.2 && <path d={F} stroke="#ff7a1e" strokeWidth={wt * 2.4} fill="none" opacity={0.45 * clamp(hv)} filter="url(#pd-b8)" />}
      <path d={F} stroke={mixHex("#eef1f6", "#fff0c0", hv)} strokeWidth={3.2} fill="none" strokeLinecap="round" opacity={0.6} transform={`translate(0 ${-wt * 0.28})`} />
      {/* the plinth (seat): its front hides the bottom coil's lower half */}
      <rect x={PLINTH.x0} y={SPRING_REST} width={PLINTH.x1 - PLINTH.x0} height={PIT_FLOOR - SPRING_REST} fill="url(#pd-steel)" />
      <rect x={PLINTH.x0 - 10} y={SPRING_REST - 4} width={PLINTH.x1 - PLINTH.x0 + 20} height={30} fill="url(#pd-steeltop)" />
      <path d={`M${PLINTH.x0 - 10} ${SPRING_REST - 4}H${PLINTH.x1 + 10}`} stroke="#b8bcc8" strokeWidth={2.4} />
      <path d={`M${PLINTH.x0} ${SPRING_REST + 26}V${PIT_FLOOR}M${PLINTH.x1} ${SPRING_REST + 26}V${PIT_FLOOR}`} stroke="#4a4a55" strokeWidth={2} />
      {[60, 150, 240, 330, 420].map((bx) => <circle key={bx} cx={PLINTH.x0 + bx} cy={SPRING_REST + 60} r={7} fill="#0e0e11" stroke="#5a5e68" strokeWidth={2} />)}
      {hv > 0.02 && <rect x={PLINTH.x0 - 10} y={SPRING_REST - 4} width={PLINTH.x1 - PLINTH.x0 + 20} height={10} fill="#ff7a2a" opacity={0.35 * clamp(hv)} />}
    </g>
  );
};

// ---------------------------------------------------------------- the plate (+ pole collar, gold lever)
export const Plate: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const [yA, yB] = viewY(cam, 100);
  const d = plateDepth(t);
  if (yB < d - 300 || yA > d + 300) return null;
  const heat = springHeat(t), b = burstAt(t);
  const pv = leverPivot(t), gp = leverGrip(t);
  const grip = t >= 556 && t < DROP ? sm(556, 590, t) : 0;
  const pin = 1 - sm(DROP, DROP + 3, t) + sm(814, 836, t); // latch bolt: in (locked) / out
  return (
    <g transform={camTransform(cam)}>
      {/* underside lit by the hot spring */}
      <rect x={PLATE_X0} y={d} width={PLATE_W} height={PLATE_T} fill="url(#pd-steel)" />
      <rect x={PLATE_X0} y={d - 14} width={PLATE_W} height={14} fill="url(#pd-steeltop)" />
      {heat > 0.02 && <rect x={PLATE_X0} y={d + PLATE_T - 14} width={PLATE_W} height={14} fill="#ff6a1a" opacity={0.45 * heat} />}
      <path d={`M${PLATE_X0} ${d - 14}H${PLATE_X1}`} stroke="#9a9eaa" strokeWidth={2} />
      <path d={`M${PLATE_X0} ${d}H${PLATE_X1}`} stroke="#d4d8e2" strokeWidth={2.4} opacity={0.85} />
      <path d={`M${PLATE_X0} ${d + PLATE_T}H${PLATE_X1}`} stroke="#0a0a0c" strokeWidth={3} />
      {[70, 160, 250, 340, 430].map((bx) => <circle key={bx} cx={PLATE_X0 + bx} cy={d + 25} r={5.5} fill="#0e0e11" stroke="#6a6e78" strokeWidth={1.8} />)}
      {b > 0.05 && <path d={`M${PLATE_X0} ${d}H${PLATE_X1}`} stroke={GOLD} strokeWidth={12} opacity={0.6 * b} filter="url(#pd-b3)" />}
      {/* the collar around the pole (the plate's guide) */}
      <rect x={POLE_X - 42} y={d - 30} width={84} height={PLATE_T + 52} rx={6} fill="url(#pd-steel)" stroke="#8a8e98" strokeWidth={2.4} />
      <path d={`M${POLE_X - 42} ${d - 8}h84M${POLE_X - 42} ${d + PLATE_T}h84`} stroke="#4a4e58" strokeWidth={2} />
      <circle cx={POLE_X - 26} cy={d + 20} r={5} fill="#0e0e11" stroke="#8a8e98" strokeWidth={1.6} />
      <circle cx={POLE_X + 26} cy={d + 20} r={5} fill="#0e0e11" stroke="#8a8e98" strokeWidth={1.6} />
      {/* latch box + the gold lever */}
      <rect x={PLATE_X1 - 14} y={d + 2} width={46} height={PLATE_T - 4} rx={4} fill="#14110a" stroke="url(#pd-goldh)" strokeWidth={3} />
      <rect x={PLATE_X1 + 8} y={d + PLATE_T - 2} width={14} height={8 + 18 * pin} fill="url(#pd-goldh)" />
      <ellipse cx={gp[0]} cy={gp[1]} rx={70} ry={70} fill="url(#pd-goldglow)" opacity={0.45 + 0.35 * grip + 0.5 * b} />
      <path d={`M${f1(pv[0])} ${f1(pv[1])}L${f1(gp[0])} ${f1(gp[1])}`} stroke="#3a2a0a" strokeWidth={17} strokeLinecap="round" />
      <path d={`M${f1(pv[0])} ${f1(pv[1])}L${f1(gp[0])} ${f1(gp[1])}`} stroke="url(#pd-goldh)" strokeWidth={12} strokeLinecap="round" />
      <circle cx={f1(gp[0])} cy={f1(gp[1])} r={16} fill="url(#pd-gold)" stroke="#5a3a0a" strokeWidth={2} />
      <circle cx={f1(gp[0] - 5)} cy={f1(gp[1] - 5)} r={5} fill="#fff8e0" opacity={0.85} />
      <circle cx={f1(pv[0])} cy={f1(pv[1])} r={9} fill="#2a1e08" stroke={GOLD} strokeWidth={3} />
    </g>
  );
};

// ---------------------------------------------------------------- PRESSURE gauge (rides on the collar, left of the pole)
const needleKg = (t: number) => {
  let v = 0;
  for (const [f, a, b] of PRESS_CH) { const tau = t - f; if (tau < 0) break; v += (b - a) * (1 - Math.exp(-tau / 3) * Math.cos(0.5 * tau)); }
  return v;
};
const KG_MAX = 3250;
const fracOf = (kg: number) => Math.pow(clamp(kg / KG_MAX, 0, 1.05), 0.55);
const RED_AT = 0.8, YEL_AT = 0.55;
export const PressureGauge: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const [yA, yB] = viewY(cam, 150);
  const d = plateDepth(t);
  if (yB < d - 200 || yA > d + 250) return null;
  const kg = Math.max(0, needleKg(t)), fr = fracOf(kg);
  const red = t < DROP ? clamp((fr - (RED_AT - 0.04)) / 0.12) : 0;
  const ang = -135 + 270 * Math.min(fr, 1.03) + (Math.sin(t * 2.9) * 2.6 + Math.sin(t * 6.3) * 1.4) * red;
  const { r } = GAUGE, cx = POLE_X + GAUGE.dx, cy = d + GAUGE.dy;
  const arc = (a: number, b: number, rr: number) => {
    const p = (q: number) => { const A = (-135 + 270 * q - 90) * D2R; return `${f1(cx + rr * Math.cos(A))} ${f1(cy + rr * Math.sin(A))}`; };
    return `M${p(a)}A${rr} ${rr} 0 ${(b - a) * 270 > 180 ? 1 : 0} 1 ${p(b)}`;
  };
  const ticks: string[] = [];
  for (let k = 0; k <= 20; k++) {
    const A = (-135 + 13.5 * k - 90) * D2R, r0 = r - 26, r1 = k % 5 === 0 ? r - 44 : r - 34;
    ticks.push(`M${f1(cx + r0 * Math.cos(A))} ${f1(cy + r0 * Math.sin(A))}L${f1(cx + r1 * Math.cos(A))} ${f1(cy + r1 * Math.sin(A))}`);
  }
  const nc = fr >= RED_AT ? RED : fr >= YEL_AT ? "#ffd24a" : "#f2f2f6";
  const A = (ang - 90) * D2R, nx = Math.cos(A), ny = Math.sin(A);
  const L = r - 22;
  let shown = pressureKg(t);
  for (const [f, a, b] of PRESS_CH) if (t >= f && t < f + 8) shown = Math.round(lerp(a, b, ease.out((t - f) / 8)) / 10) * 10;
  const maxOn = t >= 505 && t < DROP && Math.floor((t - 505) / 6) % 2 === 0;
  return (
    <g transform={camTransform(cam)}>
      {red > 0 && <circle cx={cx} cy={cy} r={r * 2.3} fill="url(#pd-redglow)" opacity={red * (0.55 + 0.3 * Math.sin(t * 0.8))} />}
      {/* arm to the collar */}
      <rect x={cx + r} y={cy - 10} width={POLE_X - 42 - cx - r + 2} height={20} fill="url(#pd-steel)" stroke="#55555f" strokeWidth={1.6} />
      <circle cx={cx} cy={cy} r={r + 12} fill="#0d0d10" stroke="#8a8e98" strokeWidth={3} />
      <circle cx={cx} cy={cy} r={r} fill="url(#pd-face)" />
      <path d={arc(0, YEL_AT, r - 14)} stroke="#d8d8e0" strokeWidth={10} fill="none" opacity={0.7} />
      <path d={arc(YEL_AT, RED_AT, r - 14)} stroke="#ffd24a" strokeWidth={10} fill="none" opacity={0.85} />
      <path d={arc(RED_AT, 1, r - 14)} stroke={RED} strokeWidth={10} fill="none" />
      {red > 0 && <path d={arc(RED_AT, 1, r - 14)} stroke={RED} strokeWidth={20} fill="none" opacity={0.5 * red} filter="url(#pd-b3)" />}
      <path d={ticks.join("")} stroke="#b4b4be" strokeWidth={2.4} />
      <text x={cx} y={cy - 26} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={17} letterSpacing={2} fill="#9a9aa6">PRESSURE</text>
      {maxOn && <text x={cx + 50} y={cy + 12} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={22} fill={RED}>MAX</text>}
      {/* readout */}
      <rect x={cx - 58} y={cy + 30} width={116} height={46} rx={5} fill="#060608" stroke="#3a3a44" strokeWidth={1.6} />
      <text x={cx} y={cy + 64} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={30} fill={nc}>{commas(shown)}</text>
      <text x={cx} y={cy + 100} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={22} letterSpacing={3} fill="#9a9aa6">KG</text>
      {/* needle */}
      <path d={`M${f1(cx - ny * 6 - nx * 18)} ${f1(cy + nx * 6 - ny * 18)}L${f1(cx + nx * L)} ${f1(cy + ny * L)}L${f1(cx + ny * 6 - nx * 18)} ${f1(cy - nx * 6 - ny * 18)}Z`} fill={nc} />
      <circle cx={cx} cy={cy} r={11} fill="#1a1a1f" stroke={nc} strokeWidth={3} />
    </g>
  );
};

// ---------------------------------------------------------------- the crane (GIVE UP.), 380-546
export const Crane: React.FC<{ t: number; cam: Cam; shoulders: Sh }> = ({ t, cam, shoulders }) => {
  if (t < CR.inA || t >= CR.outB) return null;
  const w = WEIGHTS[4], sp = stackAt(Math.min(t, w.land - 0.01), shoulders, 4).poses[4]!, sx = sp.x;
  const h = t < w.land ? giveUpHang(t, shoulders) : null;
  let tipX = h ? h.tipX : sx;
  if (t >= CR.outA) tipX = lerp(sx, 2400, ease.in((t - CR.outA) / (CR.outB - CR.outA)));
  const tipY = CR.tipY - 140 * sm(CR.outA, CR.outB, t);
  // hook: on the GIVE UP. eye until 504, then lifts to the trolley (the eye rides the landed block)
  const sl = stackAt(Math.max(t, w.land), shoulders).poses[4];
  const eye: V = h ? h.hook : sl ? [sl.x + Math.sin(sl.rot * D2R) * (w.h / 2 + 52), sl.y - Math.cos(sl.rot * D2R) * (w.h / 2 + 52)] : [sx, sp.y - w.h / 2 - 52];
  const up = sm(CR.unhook, CR.hookUp, t);
  const hook: V = [lerp(eye[0], tipX, up), lerp(eye[1], tipY + 130, up)];
  const root: V = [tipX + 1900, tipY - 1000];
  const dx = root[0] - tipX, dy = root[1] - tipY, n = Math.hypot(dx, dy), px = (-dy / n) * 46, py = (dx / n) * 46;
  const zig: string[] = [];
  for (let k = 0; k < 18; k++) {
    const a = k / 18, b2 = (k + 1) / 18, s = k % 2 ? 1 : -1;
    zig.push(`M${f1(tipX + dx * a + px * s)} ${f1(tipY + dy * a + py * s)}L${f1(tipX + dx * b2 - px * s)} ${f1(tipY + dy * b2 - py * s)}`);
  }
  return (
    <g transform={camTransform(cam)}>
      <path d={`M${f1(tipX + px)} ${f1(tipY + py)}L${f1(root[0] + px)} ${f1(root[1] + py)}M${f1(tipX - px)} ${f1(tipY - py)}L${f1(root[0] - px)} ${f1(root[1] - py)}`} stroke="#2e2e36" strokeWidth={10} />
      <path d={zig.join("")} stroke="#24242b" strokeWidth={5} />
      <path d={`M${f1(tipX - px)} ${f1(tipY - py)}L${f1(root[0] - px)} ${f1(root[1] - py)}`} stroke="#9a9aa6" strokeWidth={3} />
      {/* trolley + pulley */}
      <rect x={tipX - 50} y={tipY - 10} width={100} height={52} rx={5} fill="#141418" stroke="#6a6a76" strokeWidth={2.4} />
      <circle cx={tipX} cy={tipY + 40} r={20} fill="#0e0e11" stroke="#8a8a96" strokeWidth={3} />
      {/* cable */}
      <path d={`M${f1(tipX)} ${f1(tipY + 40)}L${f1(hook[0])} ${f1(hook[1] - 40)}`} stroke="#9a9aa6" strokeWidth={4} />
      {/* hook block + hook */}
      <rect x={f1(hook[0] - 26)} y={f1(hook[1] - 62)} width={52} height={36} rx={6} fill="#1a1a1f" stroke="#8a8a96" strokeWidth={2.4} />
      <path d={`M${f1(hook[0])} ${f1(hook[1] - 26)}V${f1(hook[1] + 6)}a22 22 0 1 1 -22 22`} stroke="#b4b4be" strokeWidth={9} fill="none" strokeLinecap="round" />
    </g>
  );
};

// ---------------------------------------------------------------- the weights
/** an iron block: tapered body on a cast base lip, bevel light from the top, bolts on the lip, a recessed panel with the word
 *  in big red glowing letters (70 % of the block's width). No KG text: the PRESSURE gauge carries the weight. */
const glyphW = (c: string) => (c === " " ? 0.3 : "IL.".includes(c) ? 0.42 : c === "M" || c === "W" ? 0.9 : 0.7);
const WeightArt: React.FC<{ i: number }> = ({ i }) => {
  const w = WEIGHTS[i], W = w.w, H = w.h;
  const tw = W * W_TOP, lip = Math.max(10, H * 0.1), r = Math.min(14, H * 0.09);
  const yT = -H / 2, yL = H / 2 - lip, yB = H / 2, bw = W - 10;
  const body = `M${-bw / 2} ${yL}L${-tw / 2} ${f1(yT + r)}Q${-tw / 2} ${yT} ${f1(-tw / 2 + r)} ${yT}H${f1(tw / 2 - r)}Q${tw / 2} ${yT} ${tw / 2} ${f1(yT + r)}L${bw / 2} ${yL}Z`;
  const lipP = `M${-W / 2} ${yL + 3}Q${-W / 2} ${yL} ${-W / 2 + 3} ${yL}H${W / 2 - 3}Q${W / 2} ${yL} ${W / 2} ${yL + 3}V${yB}H${-W / 2}Z`;
  // the word: exactly 70 % of the width (textLength), as tall as the body allows
  const word = w.word, tl = W * 0.7, est = word.split("").reduce((q, c) => q + glyphW(c), 0);
  const fs = Math.min((yL - yT) * 0.64, tl / est), cy = (yT + yL) / 2 + fs * 0.355;
  const pw = Math.min(tw - 16, tl + fs * 0.7), ph = Math.min(yL - yT - 14, fs * 1.18);
  const nb = Math.max(2, Math.round(W / 120));
  const bolts = Array.from({ length: nb }, (_, k) => -W / 2 + 22 + (k * (W - 44)) / (nb - 1));
  const txt = (extra: React.SVGProps<SVGTextElement>) => (
    <text x={0} y={f1(cy)} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={f1(fs)} textLength={f1(tl)} lengthAdjust="spacingAndGlyphs" {...extra}>{word}</text>
  );
  return (
    <g>
      {/* the cast base lip, then the tapered body */}
      <path d={lipP} fill="url(#pd-iron)" stroke="#5a5a66" strokeWidth={2} />
      <path d={body} fill="url(#pd-iron)" stroke="#5c5c68" strokeWidth={2.2} strokeLinejoin="round" />
      {/* bevel: lit top edge, lit left flank, dark right flank */}
      <path d={`M${f1(-tw / 2 + r)} ${yT + 1.5}H${f1(tw / 2 - r)}`} stroke="#9a9aa6" strokeWidth={3} strokeLinecap="round" />
      <path d={`M${-tw / 2 + 2} ${f1(yT + r)}L${-bw / 2 + 3} ${yL - 2}`} stroke="#6a6a76" strokeWidth={2.4} />
      <path d={`M${tw / 2 - 2} ${f1(yT + r)}L${bw / 2 - 3} ${yL - 2}`} stroke="#0a0a0c" strokeWidth={4} opacity={0.8} />
      <path d={`M${-W / 2 + 2} ${yL + 1.5}H${W / 2 - 2}`} stroke="#7a7a86" strokeWidth={1.8} />
      {bolts.map((x, k) => <circle key={k} cx={f1(x)} cy={f1(yL + lip / 2 + 0.5)} r={f1(Math.min(5, lip * 0.28))} fill="#141418" stroke="#7a7a86" strokeWidth={1.4} />)}
      {"crane" in w && w.crane && (
        <g>
          <rect x={-22} y={yT - 9} width={44} height={10} rx={2} fill="#1c1c22" stroke="#6a6a76" strokeWidth={2} />
          <circle cx={0} cy={yT - 30} r={25} fill="none" stroke="#6a6a76" strokeWidth={10} />
        </g>
      )}
      {/* the recessed panel + the red word, glowing */}
      <rect x={f1(-pw / 2)} y={f1((yT + yL) / 2 - ph / 2)} width={f1(pw)} height={f1(ph)} rx={6} fill="#070709" opacity={0.75} stroke="#2e2e36" strokeWidth={1.6} />
      <ellipse cx={0} cy={f1((yT + yL) / 2)} rx={f1(tl * 0.55)} ry={f1(fs * 0.62)} fill="url(#pd-redglow)" opacity={0.55} />
      {txt({ fill: RED, opacity: 0.85, filter: "url(#pd-b8)" })}
      {txt({ fill: "#ff4a3c", stroke: "#2a0604", strokeWidth: f1(Math.max(1.6, fs * 0.045)), paintOrder: "stroke" })}
      {txt({ fill: "none", stroke: "#ffb4a8", strokeWidth: f1(Math.max(0.8, fs * 0.012)), opacity: 0.55 })}
    </g>
  );
};
export const Weights: React.FC<{ t: number; cam: Cam; shoulders: Sh; launchFrom?: (i: number) => V }> = ({ t, cam, shoulders, launchFrom }) => {
  const out: React.ReactNode[] = [];
  WEIGHTS.forEach((_, i) => {
    const p = weightPose(i, t, shoulders, launchFrom);
    if (!p) return;
    out.push(<g key={i} transform={`translate(${f1(p.x)} ${f1(p.y)}) rotate(${p.rot.toFixed(2)})`}><WeightArt i={i} /></g>);
  });
  return <g transform={camTransform(cam)}>{out}</g>;
};

// ---------------------------------------------------------------- debris: landing dust, coil sparks, the release burst, pit crashes
type Puff = { x: number; y: number; f: number; s: number };
export const Debris: React.FC<{ t: number; cam: Cam; shoulders: Sh }> = ({ t, cam, shoulders }) => {
  const puffs: Puff[] = [];
  // weight landings on the stack (+ the plate edges kick dust out of the pit)
  WEIGHTS.forEach((w, i) => {
    if (t < w.land || t > w.land + 26 || t >= DROP) return;
    const p = stackAt(w.land, shoulders).poses[i];
    if (!p) return;
    // the bigger the block, the bigger the cloud: out from under both of its ends, and out of the pit round the plate
    const s = 0.55 + w.w / 380;
    puffs.push({ x: p.x - w.w * 0.36, y: p.y + w.h / 2, f: w.land, s });
    puffs.push({ x: p.x + w.w * 0.36, y: p.y + w.h / 2, f: w.land, s });
    puffs.push({ x: PLATE_X0 + 40, y: plateDepth(w.land + 6), f: w.land + 2, s: 0.75 * s });
    puffs.push({ x: PLATE_X1 - 30, y: plateDepth(w.land + 6), f: w.land + 2, s: 0.75 * s });
  });
  // weights crashing into the pit
  FLING.forEach((F, i) => { if (t >= F.land && t < F.land + 30) puffs.push({ x: F.x, y: F.yb, f: F.land, s: 0.6 + WEIGHTS[i].w / 420 }); });
  // the release: a dust ring out of the pit
  if (t >= DROP && t < DROP + 36) { puffs.push({ x: PLATE_X0 + 30, y: 30, f: DROP, s: 2.2 }); puffs.push({ x: PLATE_X1 + 40, y: 30, f: DROP, s: 2.2 }); puffs.push({ x: PLATE_CX, y: 480, f: DROP, s: 2.6 }); }
  const dust: React.ReactNode[] = [];
  puffs.forEach((p, k) => {
    const a = t - p.f; if (a < 0) return;
    const life = 26;
    for (let j = 0; j < 7; j++) {
      const dir = j % 2 ? 1 : -1, h1 = hash(k * 7 + j * 3.3 + p.f);
      const u = a / life; if (u >= 1) continue;
      const x = p.x + dir * (40 + 150 * h1) * p.s * ease.out(u), y = p.y - (10 + 60 * hash(j * 5.1 + p.f)) * p.s * ease.out(u);
      dust.push(<ellipse key={`${k}-${j}`} cx={f1(x)} cy={f1(y)} rx={f1((30 + 60 * u) * p.s)} ry={f1((22 + 40 * u) * p.s)} fill="url(#pd-dust)" opacity={(1 - u) * 0.9} />);
    }
  });
  // sparks from the coils 505-600, then the burst at 600
  const hot: string[] = [], warm: string[] = [];
  const d = plateDepth(Math.min(t, DROP - 0.01)), c0 = d + PLATE_T, c1 = SPRING_REST;
  if (t >= 505 && t < DROP + 30) {
    for (let s = 505; s <= Math.min(t, DROP - 1); s += 0.25) {
      const k = Math.round(s * 4), rate = s < 549 ? 0.9 : 0.35;
      if (hash(k * 1.37) > rate) continue;
      const age = t - s, life = 7 + 8 * hash(k * 2.1);
      if (age < 0 || age > life) continue;
      const side = hash(k * 3.9) < 0.5 ? -1 : 1;
      const x0 = PLATE_CX + side * SPRING_R * (0.86 + 0.14 * hash(k * 4.4)), y0 = lerp(c0, c1, hash(k * 5.2));
      const vx = side * (6 + 10 * hash(k * 6.1)), vy = -(4 + 9 * hash(k * 7.7)), g = 0.9;
      const p = (a: number): V => [x0 + vx * a, y0 + vy * a + 0.5 * g * a * a];
      const A = p(age), B = p(Math.max(0, age - 2.4));
      (age / life < 0.5 ? hot : warm).push(`M${f1(A[0])} ${f1(A[1])}L${f1(B[0])} ${f1(B[1])}`);
    }
  }
  const burst: React.ReactNode[] = [];
  if (t >= DROP && t < DROP + 45) {
    const a = t - DROP;
    for (let k = 0; k < 90; k++) {
      const ang = -Math.PI * (0.05 + 0.9 * hash(k * 1.9)), sp = 14 + 30 * hash(k * 2.7), life = 18 + 22 * hash(k * 3.1);
      if (a > life) continue;
      const x0 = PLATE_CX + (hash(k * 4.3) - 0.5) * SPRING_R * 2, y0 = 440;
      const p = (q: number): V => [x0 + Math.cos(ang) * sp * q, y0 + Math.sin(ang) * sp * q + 0.6 * q * q];
      const A = p(a), B = p(Math.max(0, a - 2));
      (a / life < 0.45 ? hot : warm).push(`M${f1(A[0])} ${f1(A[1])}L${f1(B[0])} ${f1(B[1])}`);
    }
    const r = ease.out(a / 22);
    if (a < 22) {
      burst.push(<ellipse key="r1" cx={PLATE_CX} cy={420} rx={f1(80 + 1500 * r)} ry={f1((80 + 1500 * r) * 0.28)} fill="none" stroke={GOLD} strokeWidth={f1(16 * (1 - r) + 2)} opacity={0.8 * (1 - r)} />);
      burst.push(<ellipse key="r2" cx={PLATE_CX} cy={420} rx={f1(60 + 900 * r)} ry={f1((60 + 900 * r) * 0.3)} fill="none" stroke="#fff4d0" strokeWidth={f1(8 * (1 - r) + 1)} opacity={0.7 * (1 - r)} />);
    }
    burst.push(<ellipse key="fl" cx={PLATE_CX} cy={300} rx={900} ry={700} fill="url(#pd-goldglow)" opacity={0.9 * Math.exp(-a / 6)} />);
  }
  return (
    <g transform={camTransform(cam)}>
      {dust}
      {burst}
      {warm.length > 0 && <path d={warm.join("")} stroke="#ff7a2a" strokeWidth={4.4} strokeLinecap="round" opacity={0.85} />}
      {hot.length > 0 && <path d={hot.join("")} stroke="#ffe7a8" strokeWidth={5} strokeLinecap="round" />}
    </g>
  );
};
