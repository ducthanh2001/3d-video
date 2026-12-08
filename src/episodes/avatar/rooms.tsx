// AVATAR. ROOMS agent. PLAYER 1 (white hero + the coach + his balls + a ball rack) in his room (lane-local coords: scene.tsx
// wraps RoomP1Cast in translate(0, LANE_DY)), PLAYER 2 (grey) on the couch (controller, chips bowl, ice pack) in world coords.
// Pure functions of t. Bodies are keyed SPECS (hip / lean / head, hand targets in WORLD px / root-local / shoulder-relative,
// feet, knee + elbow hints) interpolated key to key (a foot that changes place lifts on an arc), solved by the rig IK.
//
// LOCAL ASSUMPTIONS (furniture is drawn by WORLD; these are the heights the bodies use):
//  - P1 bed: mattress top y 1450 (lane-local, WORLD), pillow end at the LEFT (bed x 110..330); he lies on his back.
//  - P1 ball RACK (drawn HERE, a cast prop): against the BACK WALL (base y 1462, 0.88 scale) at x 577..663, behind the right
//    end of the mat, clear of the doorway; he grabs his shots from it, reaching back from the shooting spot x 700.
//  - P2 couch: seat top y 1458 (hip joint at local -90), backrest on his LEFT; he faces +x (the TV).
//  - P2 side table (x 270): top y 1440, the alarm clock on it; he slaps it at frame 66.
import React from "react";
import { V, clamp, ease, hash, lerp, noise1 } from "../../kit/core";
import { BONE } from "../../kit/hero";
import { FigG, FigureSD, ShadowSD, SweatSD, headOf } from "./figs";
import { Drop, PoseX, St, figJoints, finalize, shOf } from "./rig";
import { BALL, BALL_R, COACH, COMBO_SWISH, FIG_S, FLOOR_Y, INK, MISSES, P1, P2, TV_BLUE, stageAt } from "./tl";

const S = FIG_S, Y0 = FLOOR_Y, D2R = Math.PI / 180;
const lv = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const bump = (t: number, a: number, b: number) => Math.sin(Math.PI * clamp((t - a) / (b - a)));
const jit = (t: number, seed: number) => hash(Math.floor(t) * 1.37 + seed * 17.3) - 0.5; // per-frame jitter (thumb mashing)

// ---------------------------------------------------------------- specs
type Tg = { w: V } | { l: V } | { s: V } | { mix: [Tg, Tg, number] };
type Sp = { x: number; flip?: boolean; hip: V; lean: number; head: number; hN: Tg; hF: Tg; fN: V; fF: V; kN?: V; kF?: V; eN?: V; eF?: V };
type SpF = (t: number) => Sp;
const lo = (a: V | undefined, b: V | undefined, k: number) => (a && b ? lv(a, b, k) : k < 0.5 ? a ?? b : b ?? a);
const lerpSp = (a: Sp, b: Sp, k: number): Sp => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const dir = a.flip ? -1 : 1, x = lerp(a.x, b.x, k);
  // a foot that changes place (in the world) lifts on an arc instead of sliding
  const foot = (fa: V, fb: V): V => {
    const m = lv(fa, fb, k), dd = Math.abs(a.x + dir * S * fa[0] - (b.x + dir * S * fb[0])) / S;
    const lift = dd > 6 && fa[1] > -20 && fb[1] > -20 ? Math.sin(Math.PI * k) * Math.min(30, 0.4 * dd + 6) : 0;
    return [m[0], m[1] - lift];
  };
  return {
    x, flip: a.flip, hip: lv(a.hip, b.hip, k), lean: lerp(a.lean, b.lean, k), head: lerp(a.head, b.head, k),
    hN: { mix: [a.hN, b.hN, k] }, hF: { mix: [a.hF, b.hF, k] }, fN: foot(a.fN, b.fN), fF: foot(a.fF, b.fF),
    kN: lo(a.kN, b.kN, k), kF: lo(a.kF, b.kF, k), eN: lo(a.eN, b.eN, k), eF: lo(a.eF, b.eF, k),
  };
};
/** key to key interpolation; the same function on two keys = a hold. tt = the time passed to the specs (breathing etc.) */
const track = (t: number, keys: [number, SpF][], tt = t): Sp => {
  if (t <= keys[0][0]) return keys[0][1](tt);
  for (let i = 0; i < keys.length - 1; i++) {
    const [fa, A] = keys[i], [fb, B] = keys[i + 1];
    if (t < fb) return A === B ? A(tt) : lerpSp(A(tt), B(tt), ease.inOut((t - fa) / (fb - fa)));
  }
  return keys[keys.length - 1][1](tt);
};
const resolve = (sp: Sp): St => {
  const flip = !!sp.flip, dir = flip ? -1 : 1, sh = shOf({ hip: sp.hip, lean: sp.lean } as PoseX);
  const loc = (g: Tg): V => {
    if ("w" in g) return [(dir * (g.w[0] - sp.x)) / S, (g.w[1] - Y0) / S];
    if ("l" in g) return g.l;
    if ("s" in g) return [sh[0] + g.s[0], sh[1] + g.s[1]];
    return lv(loc(g.mix[0]), loc(g.mix[1]), g.mix[2]);
  };
  const a = loc(sp.hN), b = loc(sp.hF);
  const pose: PoseX = { hip: sp.hip, lean: sp.lean, head: sp.head, hN: [a[0] - sh[0], a[1] - sh[1]], hF: [b[0] - sh[0], b[1] - sh[1]], fN: sp.fN, fF: sp.fF, elbow: 1 };
  if (sp.kN) pose.kN = sp.kN;
  if (sp.kF) pose.kF = sp.kF;
  if (sp.eN) pose.eN = [sh[0] + sp.eN[0], sh[1] + sp.eN[1]];
  if (sp.eF) pose.eF = [sh[0] + sp.eF[0], sh[1] + sp.eF[1]];
  return { x: sp.x, pose, flip };
};
const figOf = (sp: Sp): FigG => finalize("man", resolve(sp), 0, 0);
/** head centre (root-local) + the head's forward axis of a spec (for hand-to-face targets) */
const headLoc = (hip: V, lean: number, head: number): { c: V; fw: V } => {
  const sh = shOf({ hip, lean } as PoseX), a1 = (lean + head * 0.4) * D2R, a2 = (lean + head) * D2R;
  const neck: V = [sh[0] + Math.sin(a1) * BONE.neck, sh[1] - Math.cos(a1) * BONE.neck], L = BONE.head * 0.92 + 1;
  return { c: [neck[0] + Math.sin(a2) * L, neck[1] - Math.cos(a2) * L], fw: [Math.cos(a2), Math.sin(a2)] };
};
const br = (t: number, seed = 0, rate = 0.11) => Math.sin(t * rate + seed);

// ================================================================ PLAYER 1
const RK_S = 0.88, RK_B = 1462; // the rack stands against the back wall (smaller, its feet higher than the figures' floor)
const RACK = { x: 620, x0: 577, x1: 663, top: RK_B - 125, low: RK_B - 55 };
const RB = BALL_R * RK_S;
const RACK_BALL: V = [RACK.x1 - 22, RACK.top - RB]; // the ball he takes (top tray, the one nearest him)
const GRAB_W: V = [RACK_BALL[0] + 2, RACK_BALL[1] + 4];
const XS = 700; // shooting / dribbling spot
const HOOP: V = [P1.hoop.x, P1.hoop.rimY];
const STD_FEET = { fN: [15, 0] as V, fF: [-14, 0] as V };

const STAND = (x: number, o: Partial<Sp> = {}): SpF => (t) => {
  const b = br(t, x);
  return { x, hip: [0, -186 + b * 1.2], lean: 2 + b * 0.6, head: 4, hN: { s: [10, 138] }, hF: { s: [-6, 139] }, ...STD_FEET, eN: [6, 70], eF: [-4, 70], ...o };
};
// ---- bed + alarm
const LIE: SpF = (t) => { const b = br(t, 0, 0.12); return { x: 295, hip: [0, -104], lean: -86 + b * 0.8, head: -6, hN: { l: [-48, -118 - b * 1.5] }, hF: { l: [-70, -114] }, fN: [76, -102], fF: [88, -101], kN: [36, -179], kF: [52, -169], eN: [40, -70], eF: [30, -60] }; };
const JOLT: SpF = (t) => ({ ...LIE(t), lean: -76, head: -26, hN: { l: [-20, -168] }, hF: { l: [-60, -178] }, eN: [40, -50], eF: [10, -70] });
const SIT_BED: SpF = (t) => ({ x: 300, hip: [0, -100], lean: 6 + br(t) * 0.5, head: 12, hN: { l: [28, -92] }, hF: { l: [-16, -94] }, fN: [86, 0], fF: [100, 0], kN: [96, -102], kF: [110, -98], eN: [-6, 60], eF: [-10, 60] });
const LOAD_BED: SpF = () => ({ x: 306, hip: [6, -102], lean: 40, head: -8, hN: { l: [-6, -92] }, hF: { l: [-20, -92] }, fN: [80, 0], fF: [94, 0], kN: [100, -80], kF: [112, -76], eN: [-20, 50], eF: [-24, 50] });
const AIR: SpF = () => ({ x: 382, hip: [0, -208], lean: 6, head: -16, hN: { s: [58, -104] }, hF: { s: [40, -112] }, fN: [26, -42], fF: [-16, -58], kN: [44, -132], kF: [16, -142], eN: [40, -50], eF: [30, -56] });
const LAND: SpF = () => ({ x: 430, hip: [-6, -142], lean: 24, head: 2, hN: { s: [46, 70] }, hF: { s: [40, 76] }, fN: [28, 0], fF: [-22, 0], kN: [56, -86], kF: [10, -84] });
const ST445 = STAND(445);
const STRETCH: SpF = (t) => { const sw = Math.sin(t * 0.3) * 3; return { x: 445, hip: [0, -190], lean: -6 + sw * 0.4, head: -18, hN: { s: [16 + sw, -136] }, hF: { s: [-4 + sw, -138] }, ...STD_FEET, eN: [30, -60], eF: [20, -64] }; };
const ST520 = STAND(530);
// ---- push-ups (root 590: feet on the mat at ~456, hands at ~682)
const PU_X = 590, PU_FOOT = -172, PU_HAND = 118, PU_L = 189, PU_T = PU_L + BONE.torso;
const REPS: [number, number, number][] = [[91, 95, 100], [102, 106, 112], [114, 118, 124]]; // down a->b, up b->c (top lands on c)
const pushDepth = (t: number) => {
  for (let i = 0; i < REPS.length; i++) {
    const [a, b, c] = REPS[i];
    if (t >= a && t < b) return ease.inOut((t - a) / (b - a));
    if (t >= b && t < c) {
      const u = (t - b) / (c - b);
      if (i < 2) return 1 - ease.inOut(u);
      // the last rep: slow off the floor, a sticking point, then grinds up
      const v = u < 0.6 ? 0.3 * ease.out(u / 0.6) : 0.3 + 0.7 * ease.inOut((u - 0.6) / 0.4);
      return 1 - v;
    }
  }
  return 0;
};
const CROUCH_PU: SpF = () => ({ x: PU_X, hip: [-24, -104], lean: 52, head: 6, hN: { l: [PU_HAND, 0] }, hF: { l: [PU_HAND - 6, 0] }, fN: [6, 0], fF: [-6, 0], kN: [50, -90], kF: [40, -92], eN: [-6, 70], eF: [-6, 70] });
const PUSH: SpF = (t) => {
  const d = pushDepth(t), hard = t >= 117 && t < 124 ? 1 : 0;
  const tr = hard * Math.sin(t * 2.3) * 1.6, after = bump(t, 124, 130);
  const Hs = lerp(130, 42, d) + tr, a = Math.asin(Hs / PU_T);
  const sag = 9 * bump(t, 114, 126) + 3 * after;
  const hip: V = [PU_FOOT + PU_L * Math.cos(a), -PU_L * Math.sin(a) + sag];
  const lean = 90 - a / D2R + sag * 0.12;
  const kn: V = [(hip[0] + PU_FOOT) / 2, hip[1] / 2 - 3];
  return { x: PU_X, hip, lean, head: 8 + 8 * d + 22 * after, hN: { l: [PU_HAND, 0] }, hF: { l: [PU_HAND - 6, 0] }, fN: [PU_FOOT, 0], fF: [PU_FOOT + 7, 0], kN: kn, kF: [kn[0] + 3, kn[1]], eN: lv([-6, 70], [-34, -36], d), eF: lv([-8, 70], [-36, -34], d) };
};
const CROUCH_UP: SpF = () => ({ x: 622, hip: [-12, -112], lean: 40, head: 0, hN: { s: [40, 90] }, hF: { s: [34, 96] }, fN: [24, 0], fF: [4, 0], kN: [56, -96], kF: [40, -98] });
// ---- shooting (XS 735, facing the door hoop)
const GRAB: SpF = (t) => ({ x: XS, hip: [-4, -178 + br(t) * 0.8], lean: 3, head: 18, hN: { w: GRAB_W }, hF: { w: [GRAB_W[0] - 5, GRAB_W[1] + 4] }, fN: [18, 0], fF: [-16, 0], eN: [14, 60], eF: [10, 62] });
const SET: SpF = () => ({ x: XS, hip: [0, -184], lean: 4, head: -10, hN: { s: [44, 36] }, hF: { s: [40, 40] }, eN: [6, 64], eF: [4, 64], ...STD_FEET });
const LOAD: SpF = () => ({ x: XS, hip: [-6, -158], lean: 14, head: -20, hN: { s: [34, -40] }, hF: { s: [30, -36] }, eN: [44, 4], eF: [40, 8], fN: [22, 0], fF: [-16, 0], kN: [46, -96], kF: [28, -96] });
const REL: SpF = () => ({ x: XS, hip: [4, -200], lean: -2, head: -24, hN: { s: [52, -124] }, hF: { s: [46, -126] }, eN: [34, -70], eF: [30, -72], fN: [12, -18], fF: [-12, -14], kN: [26, -104], kF: [8, -104] });
const FLICK: SpF = () => ({ x: XS, hip: [2, -194], lean: 0, head: -22, hN: { s: [72, -104] }, hF: { s: [66, -106] }, eN: [40, -76], eF: [36, -78], fN: [13, -5], fF: [-12, -3] });
const FOLLOW: SpF = (t) => ({ x: XS, hip: [0, -186 + br(t) * 0.8], lean: 1, head: -20, hN: { s: [74, -100] }, hF: { s: [68, -102] }, eN: [40, -76], eF: [36, -78], ...STD_FEET });
// ---- the coach beat
const HOLD_BALL: SpF = (t) => { const b = br(t, 2); return { x: XS, hip: [0, -186 + b * 1.2], lean: 3 + b * 0.5, head: t < 192 ? -8 : -2, hN: { s: [42, 40] }, hF: { s: [38, 44] }, eN: [6, 64], eF: [4, 64], ...STD_FEET }; };
const BUCKLE: SpF = () => ({ x: XS - 4, hip: [-4, -166], lean: 24, head: 32, hN: { s: [18, 118] }, hF: { s: [2, 128] }, eN: [10, 66], fN: [18, 0], fF: [-14, 0], kN: [40, -100], kF: [12, -100] });
const SAG: SpF = (t) => { const b = br(t, 3, 0.18); return { x: XS - 8, hip: [-2, -176 + b * 2], lean: 20 + b * 1.5, head: 38 + b * 2, hN: { s: [10, 136] }, hF: { s: [-4, 138] }, eN: [4, 70], eF: [-4, 70], fN: [14, 0], fF: [-15, 0] }; };
const SIT_X = 640;
const FB: V = [SIT_X + 50 * S, Y0 - BALL_R]; // the ball on the floor in front of him while he sits
const SIT_DOWN: SpF = () => ({ x: 655, hip: [-18, -96], lean: 36, head: 30, hN: { w: [FB[0] + 2, FB[1] - BALL_R * 0.4] }, hF: { w: [FB[0] - 6, FB[1] - BALL_R * 0.3] }, fN: [40, 0], fF: [26, 0], kN: [72, -88], kF: [60, -88], eN: [20, 40], eF: [16, 44] });
const SIT: SpF = (t) => { const b = br(t, 4, 0.16); return { x: SIT_X, hip: [-6, -16], lean: 26 + b * 2, head: 42 + b * 3, hN: { w: [FB[0] + 3, FB[1] - BALL_R * 0.55] }, hF: { w: [FB[0] - 5, FB[1] - BALL_R * 0.5] }, fN: [86, 0], fF: [98, 0], kN: [62, -84], kF: [74, -80], eN: [36, 26], eF: [32, 30] }; };
const CROUCH_RISE: SpF = () => ({ x: 668, hip: [-12, -104], lean: 42, head: 12, hN: { w: [FB[0] + 2, FB[1] - BALL_R * 0.3] }, hF: { w: [FB[0] - 6, FB[1] - BALL_R * 0.2] }, fN: [36, 0], fF: [16, 0], kN: [66, -90], kF: [48, -92], eN: [20, 50], eF: [16, 52] });
const STAND_TALL: SpF = (t) => ({ x: XS, hip: [0, -190 + br(t) * 0.8], lean: -5, head: -14, hN: { s: [44, 34] }, hF: { s: [40, 38] }, eN: [6, 64], eF: [4, 64], fN: [17, 0], fF: [-16, 0] });
// ---- tired: dribbling in place, hunched, the far hand on the far knee
const DB0 = 240, DB_P = 13, DB_END = 279; // ball at the top of the bounce at 240, 253, 266, 279 (the catch)
const DBX = XS + 30 * S, DB_TOP = Y0 - 124, DB_BOT = Y0 - BALL_R;
const dribPh = (t: number) => ((((t - DB0) / DB_P) % 1) + 1) % 1;
const dribBallY = (t: number) => lerp(DB_TOP, DB_BOT, 1 - Math.pow(Math.abs(1 - 2 * dribPh(t)), 1.4));
const dribHand = (t: number): V => [DBX - 3, Math.min(dribBallY(t) - BALL_R - 2, DB_TOP - BALL_R + 16)];
const DRIBBLE: SpF = (t) => {
  const hv = Math.sin(t * 0.36), ph = dribPh(t);
  return { x: XS, hip: [-6, -158 + hv * 2.5 + Math.cos(ph * 2 * Math.PI) * 2], lean: 30 + hv * 2.5, head: 30 - hv * 4, hN: { w: dribHand(t) }, hF: { l: [30, -96] },
    fN: [20, 0], fF: [-20, 0], kN: [46, -92], kF: [30, -94], eN: [20, 50], eF: [30, 50] };
};
// ---- combo: rapid shots from the rack, upright and sure
const CR = COMBO_SWISH.map((s) => s - 7); // releases (a 7-frame flight to the rim)
const CREL: SpF = (t) => ({ ...REL(t), hip: [3, -192], head: -20, fN: [14, 0], fF: [-14, 0], kN: undefined, kF: undefined });
const CGRAB: SpF = (t) => ({ ...GRAB(t), lean: 2, head: 6, hip: [-2, -182] });
const CSET: SpF = (t) => ({ ...LOAD(t), hip: [-4, -172], head: -16, lean: 10 });
const COMBO_KEYS: [number, SpF][] = [[0, CREL], [0.4, CGRAB], [0.75, CSET], [1, CREL]];
const COMBO: SpF = (t) => {
  if (t >= CR[CR.length - 1]) return CREL(t);
  let k = 0;
  for (let i = 0; i < CR.length - 1; i++) if (t >= CR[i]) k = i;
  return track((t - CR[k]) / (CR[k + 1] - CR[k]), COMBO_KEYS, t);
};
const FIST: SpF = (t) => { const p = bump(t, 324, 331); return { x: XS, hip: [0, -188 - p * 4], lean: -4, head: -14 - p * 6, hN: { s: [46, lerp(20, -36, p)] }, hF: { s: [-4, 138] }, eN: [36, 50], eF: [-4, 70], fN: [17, 0], fF: [-16, 0] }; };

const P1KEYS: [number, SpF][] = [
  [31, LIE], [48, LIE], [50, JOLT], [54, JOLT], [57, SIT_BED], [59, LOAD_BED], [62, AIR], [65, LAND], [69, ST445], [73, STRETCH], [79, STRETCH], [83, ST520],
  [87, CROUCH_PU], [90, PUSH], [128, PUSH], [131, CROUCH_UP], [134, GRAB],
  [136, SET], [138, LOAD], [139, REL], [141, FLICK], [144, FOLLOW],
  [147, GRAB], [150, SET], [152, LOAD], [153, REL], [155, FLICK], [158, FOLLOW],
  [161, GRAB], [164, SET], [166, LOAD], [167, REL], [169, FLICK], [172, FOLLOW],
  [175, GRAB], [178, SET], [182, HOLD_BALL], [200, HOLD_BALL], [202, BUCKLE], [206, SAG], [212, SAG], [216, SIT_DOWN], [221, SIT], [226, SIT],
  [229, CROUCH_RISE], [234, STAND_TALL], [238, STAND_TALL], [241, DRIBBLE], [DB_END, DRIBBLE], [281, SET], [283, LOAD], [285, REL], [285, COMBO], [CR[CR.length - 1], COMBO],
  [319, FLICK], [323, FOLLOW], [326, FIST], [331, FIST],
];
const p1Fig = (t: number): FigG => figOf(track(t, P1KEYS));

// ---- the balls of the P1 room
type BallSt = { x: number; y: number; rot: number; sq?: number; op?: number; held?: boolean; sc?: number };
/** the ball between his hands (on top of them when they are above the shoulder) */
const ballHand = (f: FigG): V => {
  const J = figJoints(f), d = f.flip ? -1 : 1, m = lv(J.handN, J.handF, 0.5), up = clamp((J.shoulder[1] - m[1]) / 60);
  return [m[0] + d * lerp(9, 5, up), m[1] + lerp(-1, -BALL_R * 0.9, up)];
};
const ballHang = (f: FigG): V => { const J = figJoints(f), d = f.flip ? -1 : 1; return [J.handN[0] + d * 5, J.handN[1] + BALL_R * 0.72]; };
const FLOOR_B = Y0 - BALL_R;
/** ballistic + floor bounces + roll, walls folded in [x0, x1] */
const fly = (dt: number, p: V, v: V, g: number, x0: number, x1: number): { p: V; rot: number } => {
  let [x, y] = p, [vx, vy] = v, rem = Math.max(0, dt);
  for (let n = 0; n < 10 && rem > 0; n++) {
    const s = (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * (FLOOR_B - y)))) / g;
    if (rem < s) { x += vx * rem; y += vy * rem + 0.5 * g * rem * rem; rem = 0; break; }
    x += vx * s; y = FLOOR_B; vy = -(vy + g * s) * 0.55; vx *= 0.8; rem -= s;
    if (Math.abs(vy) < 2.2) break;
  }
  if (rem > 0) { const k = 0.07; x += (vx * (1 - Math.exp(-k * rem))) / k; y = FLOOR_B; }
  const w = x1 - x0; let q = (x - x0) % (2 * w); if (q < 0) q += 2 * w;
  const xf = x0 + (q <= w ? q : 2 * w - q);
  return { p: [xf, y], rot: (x - p[0]) / BALL_R };
};
type Kind = "swish" | "front" | "back" | "out";
type Shot = { grab: number; rel: number; hit: number; kind: Kind; seed: number; until: number };
const SHOTS: Shot[] = [
  ...MISSES.map((m, i) => ({ grab: i === 0 ? 134 : m - 13, rel: m - 7, hit: m, kind: (["front", "back", "out"] as Kind[])[i], seed: i, until: 190 })),
  ...COMBO_SWISH.slice(1).map((s, i) => ({ grab: CR[i] + 0.4 * (CR[i + 1] - CR[i]), rel: CR[i + 1], hit: s, kind: "swish" as Kind, seed: 10 + i, until: 331 })),
];
const POST: Record<Kind, { at: V; v: V }> = {
  swish: { at: [0, 0], v: [1.4, 6] },
  front: { at: [-34, -16], v: [-1.0, -9] },
  back: { at: [20, -20], v: [-3.5, -14] },
  out: { at: [-14, -22], v: [1.6, -6] },
};
const G_POST = 3, WALL0 = 800, WALL1 = 1028;
/** the flight of a released ball (release at rel from the solved hands -> rim at hit -> bounces) */
const flight = (t: number, sh: Shot, P0: V): BallSt => {
  const post = POST[sh.kind], P1t: V = [HOOP[0] + post.at[0], HOOP[1] + post.at[1]], Tf = sh.hit - sh.rel;
  if (t < sh.hit) {
    const u = (t - sh.rel) / Tf, A = 110 + Math.max(0, P0[1] - P1t[1]) * 0.3;
    return { x: lerp(P0[0], P1t[0], u), y: lerp(P0[1], P1t[1], u) - 4 * A * u * (1 - u), rot: -u * 5 };
  }
  const vx = sh.kind === "swish" ? post.v[0] + hash(sh.seed) * 1.6 : post.v[0];
  const r = fly(t - sh.hit, P1t, [vx, post.v[1]], G_POST, WALL0, WALL1);
  return { x: r.p[0], y: r.p[1], rot: -5 + r.rot };
};
/** his own ball (taken at 175): held -> hangs -> on the floor -> picked up -> dribbled -> the first combo shot */
const OWN_GRAB = 175, OWN_REL = CR[0], OWN_HIT = COMBO_SWISH[0];
const ownHeld = (t: number, f: FigG): BallSt => {
  const H = ballHand(f), hang = ballHang(f);
  const seg = (a: number, b: number) => ease.inOut(clamp((t - a) / (b - a)));
  let p: V;
  if (t < 200) p = H;
  else if (t < 212) p = lv(H, hang, seg(200, 204));
  else if (t < 218) p = lv(hang, H, seg(212, 215));
  else if (t < 227) p = lv(H, FB, seg(218, 221));
  else if (t < 238) p = lv(FB, H, seg(227, 230));
  else if (t < DB_END) {
    const db: V = [DBX, dribBallY(t)], ph = dribPh(t);
    const sq = Math.max(0, 1 - Math.abs(ph - 0.5) / 0.06) * 0.5;
    if (t < 241) { const k = seg(238, 241); return { x: lerp(H[0], db[0], k), y: lerp(H[1], db[1], k), rot: 0, held: true }; }
    return { x: db[0], y: db[1], rot: (t - DB0) * 0.25, sq, held: true };
  } else p = lv([DBX, DB_TOP], H, seg(DB_END, DB_END + 2));
  return { x: p[0], y: p[1], rot: 0, held: true };
};
const p1Balls = (t: number, f: FigG): BallSt[] => {
  const out: BallSt[] = [];
  for (const sh of SHOTS) {
    if (t < sh.grab || t >= sh.until) continue;
    if (t < sh.rel) { const p = ballHand(f); out.push({ x: p[0], y: p[1], rot: 0, held: true }); continue; }
    const b = flight(t, sh, ballHand(p1Fig(sh.rel)));
    out.push({ ...b, op: sh.until < 300 ? 1 - clamp((t - 186) / 4) : 1 });
  }
  if (t >= OWN_GRAB) {
    if (t < OWN_REL) out.push(ownHeld(t, f));
    else out.push(flight(t, { grab: OWN_GRAB, rel: OWN_REL, hit: OWN_HIT, kind: "swish", seed: 9, until: 331 }, ballHand(p1Fig(OWN_REL))));
  }
  return out;
};
/** sweat off his head: push-ups, the sag, the tired dribble */
const SWEAT_T: [number, number, number][] = [[96, 130, 3], [200, 214, 4], [242, 288, 3]];
const sweat = (t: number, head: { x: number; y: number; r: number }): Drop[] => {
  const ds: Drop[] = [];
  for (const [a, b, every] of SWEAT_T) {
    for (let te = a; te < b; te += every) {
      const age = t - te;
      if (age < 0 || age > 10) continue;
      const h = hash(te * 3.1), side = h < 0.5 ? -1 : 1, vx = side * (1.5 + 2.5 * hash(te + 7)), vy = -3 - 2 * hash(te + 3);
      const x = head.x + side * head.r * 0.8 + vx * age, y = head.y - head.r * 0.3 + vy * age + 0.45 * age * age;
      ds.push({ x, y, r: 3.4 + 1.6 * hash(te + 11), op: clamp(1 - age / 10), ang: Math.atan2(vy + 0.9 * age, vx) });
    }
  }
  return ds;
};

// ---- the coach (grey, cap + clipboard), leans in at the door 190-216 and shakes his head
const COACH_IN = 192, COACH_OUT = 213;
const shakeEnv = (t: number) => clamp((t - 196) / 2) * (1 - clamp((t - 210) / 3));
const C_STAND = (x: number): SpF => (t) => ({ ...STAND(x)(t), flip: true, head: 6 });
const C_OUT0 = C_STAND(1092), C_OUT1 = C_STAND(1096);
const C_LEAN: SpF = (t) => {
  const e = shakeEnv(t), sh = Math.sin((t - 196) * 0.95) * e, wag = Math.sin((t - 196) * 0.95 + 1.2) * e;
  return { x: COACH.x, flip: true, hip: [0, -184 + br(t, 5) * 1], lean: 15, head: 6 + sh * 6, hN: { s: [44 + wag * 9, -30] }, hF: { s: [32, 52] }, eN: [36, 34], eF: [8, 60], fN: [16, 0], fF: [-22, 0] };
};
const COACH_KEYS: [number, SpF][] = [[186, C_OUT0], [COACH_IN, C_LEAN], [COACH_OUT, C_LEAN], [219, C_OUT1]];
const coachFig = (t: number): FigG => ({ ...figOf(track(t, COACH_KEYS)), tone: "grey" });

// ================================================================ PLAYER 2 (x 470, faces the TV)
const P2X = P2.x;
const SIT_LEGS = { fN: [98, 0] as V, fF: [112, 0] as V, kN: [94, -104] as V, kF: [108, -100] as V };
const Z_SLEEP: SpF = (t) => { const b = br(t, 1, 0.09); return { x: P2X, hip: [8, -90], lean: -26 + b * 1.2, head: -34 + b * 2, hN: { l: [60, -102] }, hF: { l: [48, -100] }, ...SIT_LEGS, eN: [12, 60], eF: [10, 60] }; };
const STIR: SpF = (t) => ({ ...Z_SLEEP(t), lean: -32, head: -14, hN: { l: [-20, -230] }, eN: [-20, -10] });
const SLAP_UP: SpF = (t) => ({ ...Z_SLEEP(t), hip: [-28, -92], lean: -42, head: -22, hN: { w: [288, Y0 - 160] }, eN: [-50, -30] });
const SLAP: SpF = (t) => ({ ...SLAP_UP(t), lean: -44, head: -16, hN: { w: [285, Y0 - 106] }, eN: [-60, 0] });
const PICK: SpF = (t) => ({ x: P2X, hip: [4, -92], lean: 2 + br(t) * 0.5, head: 14, hN: { l: [66, -112] }, hF: { l: [60, -110] }, ...SIT_LEGS, eN: [8, 62], eF: [6, 62] });
const GAME: SpF = (t) => {
  const m1 = jit(t, 1) * 3.4, m2 = jit(t, 2) * 3.4, lean = 15 + 3 * noise1(t * 0.07, 3) + 3 * Math.max(0, noise1(t * 0.21, 8));
  return { x: P2X, hip: [4, -92], lean, head: 2 + 3 * noise1(t * 0.05, 4), hN: { s: [56 + m1, 50 + m2] }, hF: { s: [60 + m2, 44 + m1] }, ...SIT_LEGS, eN: [10, 62], eF: [14, 60] };
};
const BOWL = (): V => [P2X + 60 * S, Y0 - 114 * S]; // on his lap
const CHIP_C = 16, CHIP0 = 140;
const chipPh = (t: number) => ((((t - CHIP0) / CHIP_C) % 1) + 1) % 1;
const CHIPS: SpF = (t) => {
  const g = GAME(t), ph = chipPh(t), tilt = 8 * bump(ph, 0.4, 0.8), hl = headLoc(g.hip, g.lean, g.head + tilt);
  const mouth: V = [hl.c[0] + hl.fw[0] * 30 + 4, hl.c[1] + hl.fw[1] * 30 + 10];
  const bw = BOWL(), bowlL: V = [(bw[0] - P2X) / S, (bw[1] - Y0) / S - 4];
  const k = ph < 0.25 ? 0 : ph < 0.5 ? ease.inOut((ph - 0.25) / 0.25) : ph < 0.7 ? 1 : 1 - ease.inOut((ph - 0.7) / 0.3);
  return { ...g, head: g.head + tilt, hN: { l: lv([bowlL[0], bowlL[1] + 6 * bump(ph, 0, 0.25)], mouth, k) }, hF: { s: [54 + jit(t, 3) * 3, 46] }, eN: lv([-4, 64], [30, 20], k), eF: [12, 60] };
};
const STRETCH2: SpF = (t) => ({ x: P2X, hip: [12, -90], lean: -26, head: -28 + br(t, 2, 0.3) * 3, hN: { s: [22, -134] }, hF: { s: [12, -136] }, eN: [40, -60], eF: [30, -64], fN: [124, -2], fF: [138, 0], kN: [100, -80], kF: [114, -76] });
const SLEEP_SIT: SpF = (t) => {
  const b = br(t, 6, 0.08), nod = bump(t, 262, 270);
  return { x: P2X, hip: [12, -88], lean: -14 + b * 1.2 - 6 * nod, head: 50 + b * 2 - 34 * nod, hN: { l: [68, -104] }, hF: { l: [60, -100] }, ...SIT_LEGS, eN: [10, 62], eF: [8, 62] };
};
const ICE: SpF = (t) => {
  const b = br(t, 7, 0.1), hip: V = [16, -88], lean = -16 + b * 1.2, head = 6 + b * 1.5, hl = headLoc(hip, lean, head);
  return { x: P2X, hip, lean, head, hN: { s: [58 + jit(t, 5) * 3.4, 80 + jit(t, 6) * 3] }, hF: { l: [hl.c[0] + hl.fw[0] * 36, hl.c[1] + hl.fw[1] * 36 + 6] }, ...SIT_LEGS, fN: [108, 0], fF: [122, 0], eN: [6, 66], eF: [40, 40] };
};
const P2KEYS: [number, SpF][] = [
  [31, Z_SLEEP], [58, Z_SLEEP], [61, STIR], [63, SLAP_UP], [66, SLAP], [68, SLAP], [74, Z_SLEEP], [83, Z_SLEEP], [87, PICK], [91, GAME],
  [136, GAME], [140, CHIPS], [186, CHIPS], [189, GAME], [212, GAME], [217, STRETCH2], [224, STRETCH2], [229, GAME], [241, GAME], [247, SLEEP_SIT], [285, SLEEP_SIT], [290, GAME], [331, GAME],
  [468, ICE], [570, ICE],
];
const p2Fig = (t: number): FigG => ({ ...figOf(track(t, P2KEYS)), tone: "grey" });
/** where the controller sits: between both hands, in the far hand (slap, chips), in the near hand (ice pack) */
const ctrlAt = (t: number, f: FigG): { x: number; y: number; ang: number } => {
  const J = figJoints(f), mid = lv(J.handN, J.handF, 0.5);
  if (t >= 468) return { x: J.handN[0] + 6, y: J.handN[1] - 3, ang: -8 };
  const farK = Math.max(clamp((t - 58) / 3) * (1 - clamp((t - 74) / 3)), clamp((t - 136) / 4) * (1 - clamp((t - 186) / 4)));
  const p = lv(mid, [J.handF[0] + 4, J.handF[1] - 2], farK);
  return { x: p[0] + 3, y: p[1] - 2, ang: -12 };
};

// ================================================================ drawing
const hx = (c: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as [number, number, number];
void hx;
const lumM = (c: [number, number, number], gain: number, off: number) =>
  [0, 1, 2].map((i) => `${(c[i] * 0.3 * gain).toFixed(3)} ${(c[i] * 0.59 * gain).toFixed(3)} ${(c[i] * 0.11 * gain).toFixed(3)} 0 ${(c[i] * off).toFixed(3)}`).join(" ") + " 0 0 0 1 0";
const GreyFilter: React.FC<{ id: string }> = ({ id }) => (
  <filter id={id} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
    <feColorMatrix type="matrix" values={lumM([0.66, 0.68, 0.72], 1.0, 0)} />
  </filter>
);
/** a soft TV-blue rim on the side of PLAYER 2 that faces the TV (+x): the figure minus itself shifted left, blurred, tinted */
const TvRim: React.FC<{ id: string; op: number }> = ({ id, op }) => (
  <filter id={id} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
    <feOffset in="SourceAlpha" dx={-5} dy={1.5} result="sh" />
    <feComposite in="SourceAlpha" in2="sh" operator="out" result="edge" />
    <feGaussianBlur in="edge" stdDeviation={1.6} result="eb" />
    <feFlood floodColor={TV_BLUE} floodOpacity={op.toFixed(3)} />
    <feComposite in2="eb" operator="in" result="rim" />
    <feComposite in="rim" in2="SourceAlpha" operator="in" result="rimIn" />
    <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="rimIn" /></feMerge>
  </filter>
);
const BallDefs: React.FC = () => (
  <radialGradient id="av-rm-ball" cx="0.38" cy="0.34" r="0.72">
    <stop offset="0" stopColor="#ffb27a" />
    <stop offset="0.5" stopColor={BALL} />
    <stop offset="1" stopColor="#7d3712" />
  </radialGradient>
);
const Ball: React.FC<{ b: BallSt }> = ({ b }) => {
  const r = BALL_R * (b.sc ?? 1), sq = b.sq ?? 0, sy = 1 - 0.22 * sq, sx = 1 + 0.18 * sq;
  return (
    <g transform={`translate(${b.x.toFixed(1)} ${(b.y + r * (1 - sy)).toFixed(1)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`} opacity={b.op ?? 1}>
      <circle r={r} fill="url(#av-rm-ball)" />
      <g transform={`rotate(${((b.rot * 180) / Math.PI).toFixed(1)})`} fill="none" stroke="#3b1906" strokeWidth={1.7} strokeLinecap="round" opacity={0.75}>
        <path d={`M${-r} 0 L${r} 0 M0 ${-r} L0 ${r}`} />
        <path d={`M${-r * 0.64} ${-r * 0.77} Q${-r * 0.2} 0 ${-r * 0.64} ${r * 0.77} M${r * 0.64} ${-r * 0.77} Q${r * 0.2} 0 ${r * 0.64} ${r * 0.77}`} />
      </g>
      <ellipse cx={-r * 0.36} cy={-r * 0.42} rx={r * 0.28} ry={r * 0.16} fill="#fff0de" opacity={0.35} transform={`rotate(-35 ${(-r * 0.36).toFixed(1)} ${(-r * 0.42).toFixed(1)})`} />
    </g>
  );
};
/** a two-tier ball rack (wire frame), 2 balls per tray */
const Rack: React.FC = () => {
  const { x0, x1, top, low } = RACK, fr = "#4a4f58";
  const frame = `M${x0 + 4} ${RK_B} L${x0 + 4} ${top - 8} M${x1 - 4} ${RK_B} L${x1 - 4} ${top - 8} M${x0} ${top} L${x1} ${top} M${x0} ${low} L${x1} ${low}`;
  return (
    <g>
      <ellipse cx={RACK.x} cy={RK_B + 3} rx={52} ry={6} fill="#000" opacity={0.5} filter="url(#sdf-shadow)" />
      {[low, top].map((y, i) => (
        <g key={i}>
          <Ball b={{ x: x0 + 22, y: y - RB, rot: 0.4 + i, sc: RK_S }} />
          <Ball b={{ x: x1 - 22, y: y - RB, rot: 1.3 + i, sc: RK_S }} />
        </g>
      ))}
      <path d={frame} stroke={INK} strokeWidth={6} strokeLinecap="round" fill="none" />
      <path d={frame} stroke={fr} strokeWidth={3.5} strokeLinecap="round" fill="none" />
      <path d={`M${x0} ${top - 10} L${x1} ${top - 10} M${x0} ${low - 10} L${x1} ${low - 10}`} stroke={fr} strokeWidth={2} opacity={0.7} fill="none" />
    </g>
  );
};
/** the coach's cap: a dome + a brim; brimK < 1 = the head turned (the shake) */
const Cap: React.FC<{ f: FigG; brimK: number }> = ({ f, brimK }) => {
  const J = figJoints(f), d = f.flip ? -1 : 1, up = Math.atan2(J.head[1] - J.neck[1], J.head[0] - J.neck[0]) * (180 / Math.PI) + 90, R = J.headR;
  return (
    <g transform={`translate(${J.head[0].toFixed(1)} ${J.head[1].toFixed(1)}) rotate(${up.toFixed(1)}) scale(${d} 1)`}>
      <path d={`M${-R * 1.04} ${-R * 0.18} A${R * 1.04} ${R * 1.04} 0 0 1 ${R * 1.04} ${-R * 0.18} Z`} fill="#3a3e46" />
      <path d={`M${-R * 0.7} ${-R * 0.62} A${R * 0.8} ${R * 0.8} 0 0 1 ${R * 0.5} ${-R * 0.78}`} stroke="#5a5f68" strokeWidth={3} fill="none" strokeLinecap="round" />
      <rect x={R * 0.7} y={-R * 0.28} width={R * (0.15 + 0.75 * brimK)} height={R * 0.2} rx={R * 0.1} fill="#2c3037" />
    </g>
  );
};
const Clipboard: React.FC<{ f: FigG }> = ({ f }) => {
  const J = figJoints(f), d = f.flip ? -1 : 1, [x, y] = J.handF;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${d} 1) rotate(-12)`}>
      <rect x={-6} y={-30} width={26} height={36} rx={2} fill="#9a9a9a" stroke={INK} strokeWidth={2} />
      <rect x={-3} y={-24} width={20} height={27} fill="#e2e2e2" />
      <rect x={1} y={-33} width={12} height={6} rx={1.5} fill="#444" />
    </g>
  );
};
/** an index finger pointing up from the near hand (the wag) */
const Finger: React.FC<{ f: FigG }> = ({ f }) => {
  const J = figJoints(f), [x, y] = J.handN;
  return <path d={`M${x.toFixed(1)} ${y.toFixed(1)} L${(x - 2).toFixed(1)} ${(y - 15).toFixed(1)}`} stroke="#f2efe9" strokeWidth={5.5} strokeLinecap="round" />;
};
const Controller: React.FC<{ x: number; y: number; ang: number }> = ({ x, y, ang }) => (
  <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang})`}>
    <path d="M-17 -6 Q-17 -9 -12 -9 L12 -9 Q17 -9 17 -6 L20 6 Q21 11 16 11 Q12 11 9 5 L-9 5 Q-12 11 -16 11 Q-21 11 -20 6 Z" fill="#23262c" stroke={INK} strokeWidth={1.6} />
    <path d="M-12 -7 L12 -7" stroke="#4a4f58" strokeWidth={2} strokeLinecap="round" />
    <circle cx={-9} cy={-1} r={2.4} fill="#555b64" />
    <circle cx={9} cy={-2} r={1.6} fill="#6a707a" />
    <circle cx={12} cy={1} r={1.6} fill="#6a707a" />
  </g>
);
const Bowl: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
    <path d="M-10 -8 L-4 -16 L2 -9 Z M0 -9 L7 -17 L12 -8 Z M-16 -8 L-12 -14 L-7 -8 Z" fill="#cdb98a" stroke="#6d6248" strokeWidth={1} />
    <path d="M-26 -8 Q-24 12 0 12 Q24 12 26 -8 Z" fill="#5d626b" stroke={INK} strokeWidth={2} />
    <ellipse cx={0} cy={-8} rx={26} ry={4.5} fill="#7b818b" stroke={INK} strokeWidth={1.6} />
    <path d="M-20 -1 Q-14 7 -2 8" stroke="#8a909a" strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.7} />
  </g>
);
const Chip: React.FC<{ x: number; y: number }> = ({ x, y }) => <path d={`M${x - 5} ${y - 2} L${x + 1} ${y - 10} L${x + 6} ${y - 1} Z`} fill="#cdb98a" stroke="#6d6248" strokeWidth={1} />;
const IcePack: React.FC<{ f: FigG }> = ({ f }) => {
  // a cloth ice bag pressed on the front of his face (sticks out past the head outline: reads as a bag, never as an eye)
  const J = figJoints(f), d = f.flip ? -1 : 1, a = Math.atan2(J.head[1] - J.neck[1], J.head[0] - J.neck[0]) + Math.PI / 2;
  const fw: V = [Math.cos(a) * d, Math.sin(a) * d], c: V = [J.head[0] + fw[0] * J.headR * 1.05, J.head[1] + fw[1] * J.headR * 1.05 + 2];
  return (
    <g transform={`translate(${c[0].toFixed(1)} ${c[1].toFixed(1)}) rotate(${((a * 180) / Math.PI).toFixed(1)}) scale(${d} 1)`}>
      <path d="M-6 -20 Q8 -24 16 -12 Q22 2 14 16 Q4 24 -8 18 Q-14 4 -12 -8 Q-10 -18 -6 -20 Z" fill="#aeb9c2" stroke={INK} strokeWidth={2} />
      <path d="M-4 -14 Q6 -16 11 -8 Q14 0 9 10" stroke="#d6dee4" strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d="M-2 -6 Q4 -2 2 6 M6 -10 Q12 -2 8 8" stroke="#8b96a0" strokeWidth={1.4} fill="none" strokeLinecap="round" />
      <path d="M-8 -20 L-14 -30 L-4 -27 L-2 -21 Z" fill="#7d8790" stroke={INK} strokeWidth={1.6} />
    </g>
  );
};

// ================================================================ exports
/** PLAYER 1 (+ coach + his held props) in lane-local coords (scene wraps in translate(0, LANE_DY)); only while "rooms" */
export const RoomP1Cast: React.FC<{ t: number }> = ({ t }) => {
  if (stageAt(t) !== "rooms" || t < 31) return null;
  const f = p1Fig(t), balls = p1Balls(t, f), held = balls.filter((b) => b.held), free = balls.filter((b) => !b.held);
  const fig: FigG = held.length ? { ...f, ballNode: <g>{held.map((b, i) => <Ball key={i} b={b} />)}</g> } : f;
  const coachOn = t >= 186 && t < 220;
  const cf = coachOn ? coachFig(t) : null, e = shakeEnv(t), brim = 1 - 0.75 * Math.abs(Math.sin((t - 196) * 0.95)) * e;
  return (
    <g>
      <defs><GreyFilter id="av-rm-grey1" /><BallDefs /></defs>
      <Rack />
      {cf && (
        <g>
          <ShadowSD f={cf} />
          <g filter="url(#av-rm-grey1)"><FigureSD f={cf} /><Cap f={cf} brimK={brim} /><Finger f={cf} /></g>
          <Clipboard f={cf} />
        </g>
      )}
      <ShadowSD f={f} />
      <FigureSD f={fig} />
      {free.map((b, i) => <Ball key={i} b={b} />)}
      <SweatSD drops={sweat(t, headOf(f))} />
    </g>
  );
};
/** PLAYER 2 (+ controller, chips, ice pack) in his room; in "rooms" and "p2room" */
export const RoomP2Cast: React.FC<{ t: number }> = ({ t }) => {
  const st = stageAt(t);
  if (st === "court" || t < 31) return null;
  const f = p2Fig(t), c = ctrlAt(t, f), J = figJoints(f);
  const lap = lv(J.hip, J.kneeN, 0.55), chipK = t >= CHIP0 && t < 186 ? chipPh(t) : -1;
  return (
    <g>
      <defs><GreyFilter id="av-rm-grey2" /><TvRim id="av-rm-rim2" op={0.75 + 0.15 * noise1(t * 0.3, 11)} /></defs>
      <g filter="url(#av-rm-rim2)"><g filter="url(#av-rm-grey2)"><FigureSD f={{ ...f, ballNode: <Controller {...c} /> }} /></g></g>
      <Bowl x={lap[0] + 4} y={lap[1] - 16} />
      {chipK > 0.28 && chipK < 0.66 && <Chip x={J.handN[0] + 3} y={J.handN[1]} />}
      {t >= 468 && <IcePack f={f} />}
    </g>
  );
};
/** heads for the HUD: P1 head in LANE-LOCAL coords (HUD adds LANE_DY), P2 head in world coords; null when not on screen */
export const headP1 = (t: number): { x: number; y: number; r: number } | null => (stageAt(t) === "rooms" && t >= 31 ? headOf(p1Fig(t)) : null);
export const headP2 = (t: number): { x: number; y: number; r: number } | null => {
  const st = stageAt(t);
  if (t < 31 || st === "court" || t >= 528) return null;
  return headOf(p2Fig(t));
};
