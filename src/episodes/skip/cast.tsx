// SKIP. CAST-HERO agent. The hero (one white figure, root x = tl.HERO_X all film) + THE REMOTE in his near hand (+ the bottle).
// Pure function of t. Built as keyed body SPECS (hip/lean/head, hand targets in WORLD px / root-local / shoulder-relative,
// feet, knee/elbow hints), blended in joint-angle space (rig.mixX). Age (tl.oldAt) hunches every spec unless it says old: 0
// (the HOLD pose of frame 0 = frames 600-629 is age-free: the MATCH CUT). The remote is placed from the solved near hand.
import React from "react";
import { V, clamp, ease, hash, lerp, noise1 } from "../../kit/core";
import { FigG, headOf } from "./figs";
import { PoseX, figJoints, finalize, mirror, mixX, shOf, withHints } from "./rig";
import {
  BURST, CHAIR, FF_LEN, FIG_S, FLOOR_Y, GREY, GREY_DK, HERO_X, MOM_HAND, NO_REWIND, PRESS, RED, RED_DK, REMOTE, REMOTE_HOLD,
  REWIND_PRESS, oldAt, u,
} from "./tl";

const S = FIG_S, X0 = HERO_X, Y0 = FLOOR_Y;
/** LOCAL ASSUMPTION: tl.CHAIR.seat (62) puts the desk top at his armpits; a real chair height (hip ~ shin length) reads
 *  better and keeps REMOTE_HOLD at chest/shoulder height in front of him. The chair stays at tl.CHAIR.x. */
const SEAT = 92;
const SEAT_X = (CHAIR.x - X0) / S;
const HIP_SEAT: V = [SEAT_X, -SEAT - 6];
const W_REMOTE: V = [REMOTE_HOLD.x, REMOTE_HOLD.y];
const DESK_REST: V = [575, 1099]; // far hand resting on the desk / table top (DESK.top 1100)
const SIT_LEGS = { fN: [64, 0] as V, fF: [80, 0] as V, kN: [70, -104] as V, kF: [84, -100] as V };
const STAND_FEET = { fN: [16, 0] as V, fF: [-15, 0] as V };

type Tg = { w: V } | { l: V } | { s: V } | { mix: [Tg, Tg, number] };
type Spec = {
  hip: V; lean: number; head: number; hN: Tg; hF: Tg; fN: V; fF: V; kN?: V; kF?: V;
  /** elbow hints, shoulder-relative */ eN?: V; eF?: V;
  flip?: boolean; /** how much age hunches this spec (default 1) */ old?: number;
  /** remote rotation (deg, in the facing frame) */ rot?: number; bottle?: number;
};
type R = { pose: PoseX; flip: boolean; rot: number; bottle: number };

const bump = (t: number, a: number, b: number) => { const k = clamp((t - a) / (b - a)); return Math.sin(Math.PI * k); };
const br = (t: number, seed = 0, rate = 0.1) => Math.sin(t * rate + seed);
const pr = (t: number, p: number) => (t < p - 2 || t >= p + 5 ? 0 : t < p ? (t - p + 2) / 2 : t < p + 3 ? 1 : 1 - (t - p - 3) / 2);
const jabOf = (t: number, ps: number[]) => ps.reduce((m, p) => Math.max(m, pr(t, p)), 0);

// ---------------------------------------------------------------- resolve a spec -> PoseX (root-local, facing frame)
const resolve = (sp: Spec, t: number): R => {
  const o = oldAt(t) * (sp.old ?? 1), flip = !!sp.flip, dir = flip ? -1 : 1;
  let hip = sp.hip;
  const lean = sp.lean + 13 * o, head = sp.head + 10 * o;
  if (hip[1] < -150) hip = [hip[0] - 3 * o, hip[1] + 9 * o]; // standing: the knees give with age
  const sh = shOf({ hip, lean } as PoseX);
  const loc = (g: Tg): V => {
    if ("w" in g) return [(dir * (g.w[0] - X0)) / S, (g.w[1] - Y0) / S];
    if ("l" in g) return g.l;
    if ("s" in g) return [sh[0] + g.s[0], sh[1] + g.s[1]];
    const a = loc(g.mix[0]), b = loc(g.mix[1]), k = g.mix[2];
    return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  };
  const a = loc(sp.hN), b = loc(sp.hF);
  const pose: PoseX = { hip, lean, head, hN: [a[0] - sh[0], a[1] - sh[1]], hF: [b[0] - sh[0], b[1] - sh[1]], fN: sp.fN, fF: sp.fF, elbow: 1 };
  if (sp.kN) pose.kN = sp.kN;
  if (sp.kF) pose.kF = sp.kF;
  if (sp.eN) pose.eN = [sh[0] + sp.eN[0], sh[1] + sp.eN[1]];
  if (sp.eF) pose.eF = [sh[0] + sp.eF[0], sh[1] + sp.eF[1]];
  return { pose, flip, rot: (sp.rot ?? 0) * dir, bottle: sp.bottle ?? 0 };
};
const mixR = (a: R, b: R, k: number): R => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const pa = withHints(a.pose), pb0 = withHints(b.pose), same = a.flip === b.flip, pb = same ? pb0 : mirror(pb0);
  const m = mixX(pa, pb, k);
  // a foot that changes place steps (lifts on an arc) instead of sliding
  const lift = (fa: V, fb: V) => { const dd = Math.abs(fa[0] - fb[0]); return dd > 6 && fa[1] > -20 && fb[1] > -20 ? Math.sin(Math.PI * k) * Math.min(28, 0.4 * dd + 6) : 0; };
  const lN = lift(pa.fN, pb.fN), lF = lift(pa.fF, pb.fF);
  if (lN) m.fN = [m.fN[0], Math.min(m.fN[1], lerp(pa.fN[1], pb.fN[1], k)) - lN];
  if (lF) m.fF = [m.fF[0], Math.min(m.fF[1], lerp(pa.fF[1], pb.fF[1], k)) - lF];
  const flip = same || k < 0.5 ? a.flip : b.flip;
  return { pose: same || k < 0.5 ? m : mirror(m), flip, rot: lerp(a.rot, b.rot, k), bottle: lerp(a.bottle, b.bottle, k) };
};

// ---------------------------------------------------------------- the specs (beats)
/** THE MATCH POSE: frame 0 = frames 600-629. Static (no breath), age-free. */
const HOLD = (): Spec => ({ hip: HIP_SEAT, lean: 12, head: 18, hN: { w: W_REMOTE }, hF: { w: DESK_REST }, ...SIT_LEGS, eN: [44, 46], eF: [40, 62], old: 0, rot: 0 });
const SIT_TIRED = (t: number): Spec => { const b = br(t, 1, 0.09); return { ...HOLD(), lean: 18 + b * 1.2, head: 24 + b * 2, old: 0 }; };
/** far hand rubbing his eyes, head sinking into it */
const RUB = (t: number): Spec => {
  const rock = Math.sin(t * 0.33), lean = 23 + rock * 1.5, head = 36 + rock * 4;
  const hip = HIP_SEAT, sh = shOf({ hip, lean } as PoseX), a1 = (lean + head * 0.4) * (Math.PI / 180), a2 = (lean + head) * (Math.PI / 180);
  const neck: V = [sh[0] + Math.sin(a1) * 9, sh[1] - Math.cos(a1) * 9], hc: V = [neck[0] + Math.sin(a2) * 29.5, neck[1] - Math.cos(a2) * 29.5];
  const fw: V = [Math.cos(a2), Math.sin(a2)], up: V = [Math.sin(a2), -Math.cos(a2)], c = t * 0.42;
  const eye: V = [hc[0] + fw[0] * 33 + up[0] * 6 + Math.cos(c) * 4, hc[1] + fw[1] * 33 + up[1] * 6 + Math.sin(c) * 3];
  return { ...HOLD(), lean, head, hF: { l: eye }, eF: [44, 46], old: 0 };
};
const SIT_LOOK = (t: number): Spec => { const b = br(t, 2, 0.1); return { ...HOLD(), lean: 18 + b, head: 12 + b, old: 0 }; };
const STAND = (t: number, head = 6, lean = 2): Spec => {
  const b = br(t, 3, 0.1);
  return { hip: [0, -187 + b * 1.2], lean: lean + b * 0.6, head: head + b, hN: { s: [52, 86] }, hF: { s: [-6, 138] }, ...STAND_FEET, eN: [8, 74], rot: 0 };
};
const GRIN_COLLAR = (t: number): Spec => {
  const tug = t < 101 ? Math.sin(t * 0.95) * 5 : 0, ha = Math.abs(Math.sin(t * 0.5)) * (t < 100 ? 1 : 0);
  return { hip: [0, -187 + ha * 2], lean: -7 - ha * 2, head: -20 - ha * 5, hN: { s: [50, 80] }, hF: { s: [20 + tug, -4 + tug * 0.3] }, ...STAND_FEET, eN: [10, 68], eF: [36, 48] };
};
const LOOK_BAR = (t: number): Spec => ({ ...STAND(t, 44, 11), hN: { s: [40, 72] } });
const REACH_BAR = (t: number): Spec => ({ hip: [-8, -160 + br(t, 4, 0.2) * 2], lean: 36, head: 26, hN: { s: [52, 60] }, hF: { s: [76, 106] }, fN: [24, 0], fF: [-20, 0], eN: [14, 64] });
const NAH = (t: number): Spec => ({ ...STAND(t, -18, -5), hN: { s: [58, 34] }, eN: [20, 60] });
const PRESS_STAND = (t: number): Spec => ({ ...STAND(t, -10, -3), hN: { s: [58, 30] }, eN: [20, 60] });
const FIT = (t: number): Spec => ({ ...STAND(t, -6, -4), hN: { s: [50, 52] }, hF: { s: [-10, 136] }, fN: [20, 0], fF: [-18, 0] });
const FLEX = (t: number): Spec => {
  const ha = Math.abs(Math.sin(t * 0.55));
  // a forward biceps curl with the free (far) arm, chest out, laughing; the remote hand low at the belly
  const pump = Math.sin(Math.PI * clamp((t - 146) / 6)) * 0.5 + 0.5 * clamp((t - 146) / 4);
  return { hip: [0, -186 + ha * 3], lean: -9 - 3 * ha, head: -24 - 7 * ha, hN: { s: [26, 124] }, hF: { s: [lerp(30, 66, pump), lerp(60, -50, pump)] }, eN: [8, 72], eF: [lerp(20, 74, pump), lerp(64, 12, pump)], fN: [24, 0], fF: [-24, 0], rot: 8 };
};
/** night: swaying by the crib, bottle held out in the far hand, nods off once */
const BOTTLE = (t: number): Spec => {
  const sw = Math.sin(t * 0.16), nod = bump(t, 172, 182) * (t < 180 ? 1 : 1 - u(t, 180, 182));
  return {
    hip: [-4 + sw * 5, -176 + Math.abs(sw) * 2], lean: 25 + sw * 2 + nod * 4, head: 34 + nod * 18, hN: { s: [18, 128] }, hF: { s: [128 + sw * 4, 58 + nod * 10] },
    fN: [26, 0], fF: [-22, 0], eF: [62, 40], rot: 18, bottle: 1,
  };
};
const BOTTLE_PRESS = (t: number): Spec => ({ ...BOTTLE(t), lean: 14, head: 20, hN: { s: [52, 48] }, hF: { s: [100, 76] }, eN: [14, 64], rot: 0 });
const STAND33 = (t: number): Spec => ({ ...STAND(t, 16, 5), bottle: 0 });
const SEE_BOY = (t: number): Spec => ({ ...STAND(t, -6, -3), hF: { s: [44, 104] } });
const TURN_MID = (t: number, flip: boolean): Spec => ({ hip: [0, -186], lean: 2, head: 4 + br(t) * 0.5, hN: { s: [10, 96] }, hF: { s: [-6, 110] }, fN: [14, 0], fF: [-14, 0], flip, rot: 0 });
const REACH_BOY = (t: number): Spec => {
  const k = t < 258 ? 1 : 1 - u(t, 258, 268);
  // the boy ends at x 335 hugging grandma (300): the reach stops ~40 px short of him
  return { hip: [4, -178], lean: 8 * k + 8, head: 6 + 30 * (1 - k), hN: { s: [28, 96] }, hF: { mix: [{ s: [16, 134] }, { s: [84, 60] }, k] }, fN: [32, 0], fF: [-22, 0], flip: true, rot: 10 };
};
const REACH_FALL = (t: number): Spec => ({ hip: [2, -182 + br(t, 5, 0.1)], lean: 16, head: 36, hN: { s: [18, 120] }, hF: { s: [16, 134] }, fN: [26, 0], fF: [-20, 0], flip: true, rot: 16 });
/** at the bed: her hand reaches; his far hand starts toward it and stops short; thumb shakes; turns his head away; press 300 */
const BEDSIDE = (t: number): Spec => {
  const k = clamp((t - 287) / 7) * (1 - clamp((t - 296) / 4)), away = u(t, 295, 300);
  return {
    hip: [-4, -186], lean: 3 - 5 * away, head: 26 - 32 * away, hN: { s: [0, 112] }, old: 0.3,
    hF: { mix: [{ s: [-4, 136] }, { w: [Math.min(520, MOM_HAND.x - 60), MOM_HAND.y - 4] }, 0.8 * ease.inOut(k)] }, fN: [16, 0], fF: [-16, 0], eN: [-12, 64], eF: [16, 66], rot: -4,
  };
};
const STAND45 = (t: number): Spec => ({ ...STAND(t, 24, 0), hN: { s: [-6, 132] }, eN: [-10, 68], old: 0.3, rot: 6 }); // upright, remote at his own side (the ghost by the bed stays clear)
const WOBBLE = (t: number): Spec => ({ hip: [-6, -168 + Math.sin(t * 0.9) * 2], lean: 8, head: 38, old: 0.4, hN: { s: [-4, 132] }, hF: { s: [-2, 136] }, fN: [20, 0], fF: [-18, 0], rot: 14 });
const KNEEL_LEGS = { fN: [-62, -6] as V, fF: [-74, -6] as V, kN: [40, -10] as V, kF: [30, -10] as V };
const KNEEL_DROP = (t: number): Spec => ({ hip: [-10, -104 + bump(t, 344, 350) * 4], lean: 24, head: 42, hN: { s: [34, 104] }, hF: { s: [26, 116] }, ...KNEEL_LEGS, old: 0.7, rot: 30 });
/** on his knees, remote held up, pressing faster and faster; the far hand clutches the near wrist */
const KNEEL_PRESS = (t: number): Spec => {
  const j = jabOf(t, BURST), tr = u(t, 352, 400);
  const n = (sd: number) => noise1(t * 1.7, sd) * 2.5 * tr;
  return { hip: [-8, -108], lean: 10 + j * 5, head: 26 + j * 4, hN: { s: [56 + j * 6 + n(1), 48 + j * 8 + n(2)] }, hF: { s: [50 + j * 6, 66 + j * 8] }, eN: [20, 60], eF: [14, 64], ...KNEEL_LEGS, old: 0.6, rot: 0 };
};
const SIT_OLD_PRESS = (t: number): Spec => {
  const j = jabOf(t, BURST);
  return { hip: HIP_SEAT, lean: 12 + j * 4, head: 24 + j * 3, hN: { s: [60 + j * 5, 44 + j * 7] }, hF: { s: [54, 62] }, ...SIT_LEGS, eN: [22, 58], eF: [16, 64], old: 0.6, rot: 0 };
};
/** seated, old: the remote brought up close and tilted toward him, the thumb stabs REWIND (dead) */
const REWIND = (t: number): Spec => {
  const j = jabOf(t, REWIND_PRESS);
  return { hip: HIP_SEAT, lean: 18 + j * 5, head: 30 + j * 4, hN: { s: [64 + j * 5, 20 + j * 7] }, hF: { w: DESK_REST }, ...SIT_LEGS, eN: [26, 52], eF: [40, 62], old: 0.5, rot: -20 };
};
const SHAKE = (t: number): Spec => {
  const k = 1 - u(t, 466, 470);
  return { ...REWIND(t), lean: 16, head: 16, hN: { s: [64 + Math.sin(t * 1.7) * 10 * k, 18 + Math.cos(t * 2.1) * 7 * k] }, rot: -20 + Math.sin(t * 1.7) * 16 * k };
};
const SLUMP = (t: number): Spec => {
  const b = br(t, 6, 0.07), sigh = bump(t, 508, 534);
  return { hip: [HIP_SEAT[0], HIP_SEAT[1] - 3 * sigh], lean: 30 + b * 1.5 - 7 * sigh, head: 46 + b * 2 - 12 * sigh, hN: { l: [40, -118] }, hF: { l: [54, -114] }, ...SIT_LEGS, eN: [-6, 60], eF: [-2, 62], rot: 78 };
};
const LIFT_HEAD = (t: number): Spec => ({ ...SLUMP(t), lean: 24, head: 18 });

type K = [number, number, (t: number) => Spec];
const KEYS: K[] = [
  [0, 0, HOLD],
  [10, 6, SIT_TIRED],
  [16, 10, RUB],
  [48, 10, SIT_LOOK],
  [62, 8, (t) => ({ ...SIT_LOOK(t), head: 10, lean: 19 })],
  [77, 6, (t) => STAND(t, 6, 2)],
  [84, 6, GRIN_COLLAR],
  [101, 5, LOOK_BAR],
  [111, 8, REACH_BAR],
  [121, 6, NAH],
  [128, 4, PRESS_STAND],
  [138, 5, FIT],
  [144, 5, FLEX],
  [158, 7, BOTTLE],
  [186, 7, BOTTLE_PRESS],
  [200, 6, STAND33],
  [233, 6, SEE_BOY],
  [241, 4, (t) => TURN_MID(t, false)],
  [245, 0, (t) => TURN_MID(t, true)],
  [245, 5, REACH_BOY],
  [262, 8, REACH_FALL],
  [272, 4, (t) => TURN_MID(t, true)],
  [276, 0, (t) => TURN_MID(t, false)],
  [276, 7, BEDSIDE],
  [302, 6, STAND45],
  [331, 5, WOBBLE],
  [337, 7, KNEEL_DROP],
  [350, 5, KNEEL_PRESS],
  [400, 7, SIT_OLD_PRESS],
  [411, 8, REWIND],
  [462, 3, SHAKE],
  [469, 12, SLUMP],
  [556, 14, LIFT_HEAD],
  [570, 30, HOLD],
  [600, 0, HOLD],
];
const blendFrom = (t: number, j: number): R => {
  const cur = resolve(KEYS[j][2](t), t), bl = KEYS[j][1];
  if (j === 0 || bl <= 0 || t >= KEYS[j][0] + bl) return cur;
  return mixR(blendFrom(t, j - 1), cur, ease.inOut((t - KEYS[j][0]) / bl));
};
const chairOp = (t: number) => (t < 79 ? 1 : t >= 398 ? u(t, 398, 406) : 0);
const bulkAt = (t: number) => (t < 138 ? 0 : t < 202 ? u(t, 138, 144) : t < 306 ? 0.7 : t < 410 ? lerp(0.35, 0, u(t, 360, 410)) : 0);

type Frame = { fig: FigG; rot: number; bottle: number };
let memoT = NaN, memoF: Frame | null = null;
const frameAt = (tIn: number): Frame => {
  const t = Math.max(0, Math.min(629.999, tIn));
  if (t === memoT && memoF) return memoF;
  let i = 0;
  for (let j = 0; j < KEYS.length; j++) if (t >= KEYS[j][0]) i = j;
  const r = blendFrom(t, i);
  const base = finalize("man", { x: X0, pose: r.pose, flip: r.flip, strain: 0 }, 0, 2);
  const fig: FigG = { ...base, bulk: bulkAt(t) };
  const cop = chairOp(t);
  if (cop > 0.01) { fig.seat = SEAT; fig.seatX = SEAT_X; fig.seatOp = cop; }
  if (t >= 79 && t < 280) { fig.outfit = "suit"; fig.tieLoose = u(t, 88, 100); }
  memoT = t; memoF = { fig, rot: r.rot, bottle: r.bottle };
  return memoF;
};

// ---------------------------------------------------------------- the remote
/** where the near hand grips the remote (remote-local, facing right): the lower-left edge */
const GRIP: V = [-21, 30];
const rotV = (v: V, deg: number): V => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
const placeOf = (t: number) => {
  const F = frameAt(t), J = figJoints(F.fig), fs = F.fig.flip ? -1 : 1;
  const g = rotV([GRIP[0] * fs, GRIP[1]], F.rot);
  return { x: J.handN[0] - g[0], y: J.handN[1] - g[1], rot: F.rot, fs, J, F };
};
const SKIP_P = [...PRESS, ...BURST];
const W_FILL = "#f4f3ef", W_UNDER = "#bdb8ae", W_FAR = "#d3cfc6";
const BTN: V = [0, -24], RW: V = [0, 32];

/** the hero (1 figure; z order inside) */
export const actorsHero = (t: number): FigG[] => [frameAt(t).fig];

/** the remote in his hand (drawn after the hero) incl. the red button glow, the REWIND button, the tiny screen ("NO REWIND") */
export const RemoteFront: React.FC<{ t: number }> = ({ t }) => {
  const { x, y, rot, fs, J, F } = placeOf(t);
  const skipPress = jabOf(t, SKIP_P), rwPress = t >= 416 && t < 470 ? jabOf(t, REWIND_PRESS) : 0;
  const flash = SKIP_P.reduce((m, p) => Math.max(m, t >= p && t < p + 8 ? Math.exp(-(t - p) / 3) : 0), 0);
  const hum = 0.5 + 0.5 * Math.sin((t * 2 * Math.PI) / 30); // period 30 f: 630 = 21 periods, so frame 629 -> 0 is seamless
  // thumb tip (remote-local, facing right; mirrored by fs): hover beside SKIP, press onto it, or onto REWIND
  const hover: V = [-15, -27];
  const shake = t >= 288 && t < 300 ? 1 : 0, trm = t >= 604 && t < 625 ? Math.sin((Math.PI * (t - 604)) / 21) : 0;
  let tip: V = [hover[0] + noise1(t * 2.3, 7) * 3.2 * shake + Math.sin(t * 1.3) * 0.6 * trm, hover[1] + noise1(t * 2.9, 8) * 2.6 * shake + Math.sin(t * 1.7) * 0.5 * trm];
  const rwMode = t >= 418 && t < 466 ? 1 : 0;
  if (rwMode) { const k = clamp(rwPress * 1.2 + 0.25); tip = [lerp(-14, RW[0] - 2, k), lerp(20, RW[1], k)]; }
  else if (skipPress > 0) tip = [lerp(hover[0], BTN[0] - 2, skipPress), lerp(hover[1], BTN[1] + 1, skipPress)];
  const lifted = rwMode ? 1 - rwPress : 1 - skipPress;
  const M = (v: V): V => [v[0] * fs, v[1]];
  const tb = M([-17, 12]), tt = M(tip), tc: V = [(tb[0] + tt[0]) / 2 - 3 * fs, (tb[1] + tt[1]) / 2];
  const thumbD = `M${tb[0].toFixed(1)} ${tb[1].toFixed(1)} Q${tc[0].toFixed(1)} ${tc[1].toFixed(1)} ${tt[0].toFixed(1)} ${tt[1].toFixed(1)}`;
  const g = M(GRIP);
  // the tiny screen: NO REWIND from NO_REWIND.in (blinks bright on each dead press), a white >> on every skip press
  const noRw = t >= NO_REWIND.in && t < 556, noBlink = 0.65 + 0.35 * Math.max(rwPress, Math.sin(t * 0.8) > 0 ? 1 : 0.4);
  const ff = SKIP_P.some((p) => t >= p && t < p + FF_LEN);
  const btnW = rotV(BTN, rot), bx = x + btnW[0], by = y + btnW[1];
  const glowR = 64 + 30 * flash, glowOp = 0.42 + 0.12 * hum + 0.45 * flash;
  // sparks off REWIND for 6 f after each dead press
  const sparks: React.ReactNode[] = [];
  if (t >= 416 && t < 470) for (const p of REWIND_PRESS) {
    const a = t - p;
    if (a < 0 || a >= 6) continue;
    for (let k = 0; k < 6; k++) {
      const an = hash(p * 13 + k) * Math.PI * 2, r0 = 8 + a * 3.2, r1 = r0 + 5 + hash(p + k * 7) * 5;
      sparks.push(<line key={`${p}-${k}`} x1={RW[0] + Math.cos(an) * r0} y1={RW[1] + Math.sin(an) * r0 * 0.8} x2={RW[0] + Math.cos(an) * r1} y2={RW[1] + Math.sin(an) * r1 * 0.8}
        stroke={k % 2 ? "#ffffff" : "#ffe9a8"} strokeWidth={1.4} strokeLinecap="round" opacity={1 - a / 6} />);
    }
  }
  const H2 = REMOTE.h / 2, W2 = REMOTE.w / 2, br0 = REMOTE.btnR;
  // the bottle (BOTTLE beat): in the far hand, along the forearm, tipped down toward the crib
  let bottle: React.ReactNode = null;
  if (F.bottle > 0.02) {
    const hF = J.handF, eF = J.elbowF, a = (Math.atan2(hF[1] - eF[1], hF[0] - eF[0]) * 180) / Math.PI + 22 * fs;
    bottle = (
      <g opacity={F.bottle}>
        <g transform={`translate(${hF[0].toFixed(1)} ${hF[1].toFixed(1)}) rotate(${a.toFixed(1)})`}>
          <rect x={-16} y={-6.5} width={30} height={13} rx={4} fill="#dde5ea" stroke="#0b0c10" strokeWidth={1.2} />
          <rect x={-15} y={-5.4} width={16} height={10.8} rx={3} fill="#fbf6e6" />
          <rect x={13} y={-7.5} width={5} height={15} rx={1.5} fill="#9aa3ad" stroke="#0b0c10" strokeWidth={1} />
          <path d="M18 -4.5 Q27 -3 27 0 Q27 3 18 4.5 Z" fill="#e8d6b0" stroke="#0b0c10" strokeWidth={1} />
        </g>
        <ellipse cx={hF[0]} cy={hF[1]} rx={7} ry={8} fill={W_FAR} stroke="#9c978d" strokeWidth={1} />
      </g>
    );
  }
  return (
    <g>
      <defs>
        <radialGradient id="skr-bloom"><stop offset="0" stopColor={RED} stopOpacity={0.85} /><stop offset="0.35" stopColor={RED} stopOpacity={0.35} /><stop offset="1" stopColor={RED} stopOpacity={0} /></radialGradient>
        <radialGradient id="skr-btn" cx="0.4" cy="0.36" r="0.7"><stop offset="0" stopColor="#ff9a8f" /><stop offset="0.45" stopColor={RED} /><stop offset="1" stopColor={RED_DK} /></radialGradient>
        <linearGradient id="skr-body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#30333a" /><stop offset="0.5" stopColor="#16171b" /><stop offset="1" stopColor="#0a0a0d" /></linearGradient>
      </defs>
      {bottle}
      {/* the red bloom (lights his chest) */}
      <circle cx={bx} cy={by} r={glowR} fill="url(#skr-bloom)" opacity={glowOp} style={{ mixBlendMode: "screen" }} />
      <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)})`}>
        {/* fingertips curling round the far edge (behind the body) */}
        {[22, 31, 40].map((fy, k) => <circle key={k} cx={(W2 + 1.5) * fs} cy={fy} r={4.6} fill={W_FAR} stroke="#9c978d" strokeWidth={1} />)}
        <rect x={-W2} y={-H2} width={REMOTE.w} height={REMOTE.h} rx={13} fill="url(#skr-body)" stroke="#40434b" strokeWidth={1.4} />
        <rect x={-W2 + 3} y={-H2 + 3} width={REMOTE.w - 6} height={REMOTE.h - 6} rx={10} fill="none" stroke="#000" strokeWidth={1} opacity={0.6} />
        {/* SKIP button */}
        <circle cx={BTN[0]} cy={BTN[1]} r={br0 + 3} fill="#060607" stroke="#2c2e34" strokeWidth={1} />
        <circle cx={BTN[0]} cy={BTN[1] + 0.8 * skipPress} r={br0 * (1 - 0.1 * skipPress)} fill="url(#skr-btn)" />
        <ellipse cx={BTN[0] - 4} cy={BTN[1] - 6 + 0.8 * skipPress} rx={5.5} ry={3} fill="#ffd9d2" opacity={0.55 * (1 - 0.6 * skipPress)} />
        {flash > 0.02 && <circle cx={BTN[0]} cy={BTN[1]} r={br0 * 1.05} fill="#fff4f0" opacity={0.85 * flash} />}
        <g fontFamily="Arial Black, Arial, Helvetica, sans-serif" fontWeight={900} textAnchor="middle" fill="#f2efe9">
          <text x={0} y={-2} fontSize={5.4} letterSpacing={0.3}>SKIP THE</text>
          <text x={0} y={5} fontSize={5.4} letterSpacing={0.3}>HARD PART</text>
        </g>
        {/* the tiny screen */}
        <rect x={-13} y={10} width={26} height={11} rx={2} fill="#040506" stroke="#2c2e34" strokeWidth={1} />
        {noRw ? (
          <g>
            <rect x={-12} y={11} width={24} height={9} rx={1.5} fill={RED} opacity={0.18 * noBlink} />
            <text x={0} y={17.6} fontSize={4.1} fontWeight={900} fontFamily="Arial Black, Arial, sans-serif" textAnchor="middle" fill={RED} opacity={noBlink}>NO REWIND</text>
          </g>
        ) : ff ? (
          <text x={0} y={18.4} fontSize={7} fontWeight={900} fontFamily="Arial, sans-serif" textAnchor="middle" fill="#ffffff">{"▶▶"}</text>
        ) : (
          <rect x={-8} y={15} width={16} height={1.2} fill={GREY_DK} opacity={0.5} />
        )}
        {/* REWIND button (small, grey) */}
        <rect x={RW[0] - 12} y={RW[1] - 4.5 + 0.6 * rwPress} width={24} height={9} rx={4.5} fill={rwPress > 0.5 ? GREY_DK : GREY} stroke="#2c2e34" strokeWidth={1} />
        <text x={RW[0]} y={RW[1] + 1.6 + 0.6 * rwPress} fontSize={3.6} fontWeight={900} fontFamily="Arial, sans-serif" textAnchor="middle" fill="#16171b">{"◀◀ REWIND"}</text>
        {sparks}
        {/* the gripping hand + thumb (over the body) */}
        <ellipse cx={g[0]} cy={g[1] + 2} rx={10.5} ry={16} fill={W_UNDER} />
        <ellipse cx={g[0]} cy={g[1]} rx={10} ry={15.5} fill={W_FILL} />
        {lifted > 0.3 && <ellipse cx={tt[0] + 2 * fs} cy={tt[1] + 3} rx={4.5} ry={3.5} fill="#000" opacity={0.3 * lifted} />}
        <path d={thumbD} stroke={W_UNDER} strokeWidth={9} fill="none" strokeLinecap="round" transform="translate(0 1.2)" />
        <path d={thumbD} stroke={W_FILL} strokeWidth={8} fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
};

/** where the remote is (world), for the HUD callouts */
export const remoteAt = (t: number): { x: number; y: number; rot: number; vis: number } => { const p = placeOf(t); return { x: p.x, y: p.y, rot: p.rot, vis: 1 }; };
/** his head (world) for the HUD (AGE goes under his feet at HERO_X) */
export const heroHead = (t: number): { x: number; y: number; r: number } => headOf(frameAt(t).fig);
