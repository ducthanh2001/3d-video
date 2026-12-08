// 999 SHOTS. CAST agent. ACTION TAKER (white, small scratched old camera on a cheap thin tripod) + PERFECTIONIST (grey,
// GIANT white pro lens with a red ring on a heavy tripod) + the pigeon + the two floor labels. Pure function of t.
// Bodies = rig phases (play/mixSt, joint-angle blends); hand targets are WORLD points on the gear, converted to root-local
// (rotation-aware: the dive rotates the whole figure). Each figure is drawn as body -> gear -> near arm (FigG.part), so the
// hands sit ON the camera / lens. FigureSD ignores tone: the perfectionist is drawn white through a grey matrix filter.
// Lightning (flashAt) adds a white-violet rim on the sky side (top + the side facing the latest bolt) via a group filter.
import React from "react";
import { D2R, V, clamp, ease, hash, lerp, lerpV } from "../../kit/core";
import { FigG, FigureSD, ShadowSD, headOf } from "./figs";
import { G_WALK, H, P_FOLD, P_SLUMP, Ph, PoseX, St, figJoints, finalize, gait, headC, play, shOf, sm, solveX, trem } from "./rig";
import { ACT, BOLT, BOLTS, CARD_FULL, FIG_S, FILM, FLOOR_Y, FREEZE, P_PRESS, PERF, PRESSES, RED, flashAt, shotAt, stormAt, w2s } from "./tl";

const S = FIG_S, PD = 0.3; // the perfectionist stands a step BEHIND his lens (depth 0.3)
const sOf = (dep: number) => S * (1 - 0.08 * dep);
const yOf = (dep: number) => FLOOR_Y - 30 * dep;
const rotV = (v: V, deg: number): V => { const r = deg * D2R, c = Math.cos(r), s = Math.sin(r); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
const addW = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const subW = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
const f1 = (n: number) => n.toFixed(1);
const PT = (p: V) => `${f1(p[0])} ${f1(p[1])}`;
/** world -> root-local of a figure (x, feet line y0, flip, scale s, rotation rot deg) */
const toLocal = (x: number, y0: number, flip: boolean, s: number, rot: number, w: V): V =>
  rotV([((w[0] - x) * (flip ? -1 : 1)) / s, (w[1] - y0) / s], -rot);
/** periodic breath (12 cycles per film, so 659 -> 0 is seamless) */
const bP = (t: number, seed = 0) => Math.sin((2 * Math.PI * 12 * t) / FILM + seed);
const headOff = (lean: number, head: number): V =>
  headC(solveX({ hip: [0, 0], lean, head, hN: [0, 60], hF: [0, 60], fN: [0, 180], fF: [0, 180], elbow: 1 }), "man");

type Spec = { x: number; flip?: boolean; rot?: number; dep?: number; y0?: number; lean: number; head: number; hip: V; fN: V; fF: V;
  hN: V | { l: V }; hF: V | { l: V }; eN?: V; eF?: V; kN?: V; kF?: V; lockHip?: boolean };
/** build a state: hands given as WORLD points (or {l} = shoulder-relative local), elbows/knees as hints (elbows rel. shoulder) */
const build = (sp: Spec): St => {
  const flip = sp.flip ?? false, rot = sp.rot ?? 0, dep = sp.dep ?? 0, s = sOf(dep), y0 = sp.y0 ?? yOf(dep);
  const p: PoseX = { hip: sp.hip, lean: sp.lean, head: sp.head, hN: [0, 0], hF: [0, 0], fN: sp.fN, fF: sp.fF, elbow: 1, kN: sp.kN, kF: sp.kF };
  const sh = shOf(p);
  const L = (h: V | { l: V }): V => ("l" in h ? h.l : subW(toLocal(sp.x, y0, flip, s, rot, h), sh));
  const q: PoseX = { ...p, hN: L(sp.hN), hF: L(sp.hF), eN: sp.eN && addW(sh, sp.eN), eF: sp.eF && addW(sh, sp.eF) };
  return { x: sp.x, pose: q, flip, rot, depth: dep, lockHip: sp.lockHip };
};
/** hip (local) that puts the head centre at world headW */
const hipFor = (x: number, y0: number, s: number, headW: V, lean: number, head: number, flip = false): V =>
  subW(toLocal(x, y0, flip, s, 0, headW), headOff(lean, head));

// ================================================================ ACTION TAKER: camera + tripod
const CAM0: V = [ACT.cam.x, ACT.cam.y];
const TPIV: V = [ACT.tripodX + 44, FLOOR_Y];        // right foot = the pivot when the gust tips it over
const THEAD: V = [ACT.cam.x - 4, ACT.cam.y + 22];   // ball head under the camera
const HOOK: V = [ACT.tripodX + 1, ACT.cam.y + 48];  // the closed umbrella hangs here on the centre column
type CamS = { x: number; y: number; a: number; phi: number; m: number };
const tiltAt = (t: number) => {
  if (t < 309 || t >= 348) return 0;
  if (t < 313) return 2.5 * Math.sin((t - 309) * 0.8);
  if (t < 320) return 88 * Math.pow((t - 313) / 7, 1.7);
  if (t < 334) return 88 - 1.5 * Math.sin((t - 320) * 0.9) * Math.exp(-(t - 320) / 5);
  return 88 * (1 - ease.inOut((t - 334) / 14));
};
/** camera tilt on its head: -5 (a touch up), -11 in the silence (aimed at the spire) */
const aimA = (t: number) => -5 - 6 * (sm(432, 448, t) - sm(600, 640, t));
// off the tripod (the card swap): [t, x, y, angle]
const OFF: [number, number, number, number][] = [
  [358, CAM0[0], CAM0[1], -5], [365, 694, 1322, -20], [377, 752, 1462, -58], [404, 752, 1462, -58], [415, 700, 1330, -12], [425, CAM0[0], CAM0[1], -5],
];
const camAt = (t: number): CamS => {
  if (t >= 358 && t < 425) {
    let i = 0;
    while (i < OFF.length - 2 && t >= OFF[i + 1][0]) i++;
    const A = OFF[i], B = OFF[i + 1], k = ease.inOut(clamp((t - A[0]) / (B[0] - A[0])));
    return { x: lerp(A[1], B[1], k), y: lerp(A[2], B[2], k), a: lerp(A[3], B[3], k), phi: 0, m: 0 };
  }
  const phi = tiltAt(t), p = addW(TPIV, rotV(subW(CAM0, TPIV), phi));
  return { x: p[0], y: p[1], a: aimA(t) + phi, phi, m: 1 };
};
const camPt = (c: CamS, l: V): V => addW([c.x, c.y], rotV(l, c.a));
const PRESS_F = [...PRESSES.map((p) => p[0]), FILM];
/** finger down 0..1 (down over 3 f, back over 4 f) */
const pressK = (t: number) => PRESS_F.reduce((m, f) => { const d = t - f; return Math.max(m, d >= -3 && d <= 0 ? (d + 3) / 3 : d > 0 && d < 4 ? 1 - d / 4 : 0); }, 0);
/** flash burst 0..1 at each press (frame 0 = full) */
const flashK = (t: number) => PRESS_F.reduce((m, f) => { const d = t - f; return Math.max(m, d >= 0 && d < 6 ? [1, 0.8, 0.5, 0.28, 0.12, 0.04][d] : 0); }, 0);
const liftAt = (t: number) => (t < 313 ? 0 : t < 320 ? lerp(0, 16, (t - 313) / 7) + 30 * Math.sin((Math.PI * (t - 313)) / 7) : t < 334 ? 16 : t < 344 ? lerp(16, 0, sm(334, 344, t)) : 0);
const umbHand = (t: number): V => {
  const UP: V = [694 + 2 * Math.sin(t * 0.31), 1316 + 1.5 * Math.sin(t * 0.47)];
  return t < 124 ? HOOK : t < 131 ? lerpV(HOOK, UP, ease.inOut((t - 124) / 7)) : t < 168 ? UP : lerpV(UP, HOOK, ease.inOut(clamp((t - 168) / 9)));
};

// ---------------------------------------------------------------- hero poses
const HX = ACT.x;
type AimOpt = { hF?: V; still?: boolean; ct?: number };
/** eye to the viewfinder (head tilted to the camera body), elbows in, index finger on the shutter */
const AIM = (t: number, o: AimOpt = {}): St => {
  const c = camAt(o.ct ?? t), b = o.still ? 0 : bP(t, 0.4);
  const lean = 40 + 1.1 * b, head = 12;
  const eye = camPt(c, [-52, -4]);
  const hip = hipFor(HX, FLOOR_Y, S, eye, lean, head);
  const k = pressK(t);
  return build({ x: HX, lean, head, hip: [hip[0], hip[1] + (o.still ? -1 : 0)], fN: [16, 0], fF: [-46, 0],
    hN: camPt(c, [13, -9 + 1.5 * k]), hF: o.hF ?? camPt(c, [36, 15]), eN: [24, 64], eF: o.hF ? [44, -10] : [30, 60] });
};
/** head up off the viewfinder, looking down at the top: turns the dial */
const DIAL = (t: number): St => {
  const c = camAt(t), lean = 28 + bP(t, 1), head = 34;
  const hip = hipFor(HX, FLOOR_Y, S, camPt(c, [-50, -40]), lean, head);
  return build({ x: HX, lean, head, hip, fN: [16, 0], fF: [-40, 0], hN: camPt(c, [21 + 2 * Math.sin(t * 0.6), -24]), hF: camPt(c, [34, 15]), eN: [30, 58], eF: [30, 60] });
};
/** wipes the lens front with a cloth (far hand circles), near hand steadies the body */
const WIPE = (t: number): St => {
  const c = camAt(t), lean = 30 + bP(t, 2), head = 30;
  const hip = hipFor(HX, FLOOR_Y, S, camPt(c, [-54, -34]), lean, head);
  return build({ x: HX, lean, head, hip, fN: [16, 0], fF: [-42, 0], hN: camPt(c, [-2, 8]),
    hF: camPt(c, [62 + 3 * Math.cos(t * 0.9), 2 + 7 * Math.sin(t * 0.9)]), eN: [20, 64], eF: [44, 40] });
};
/** looks up after the departing pigeon */
const LOOKUP = (t: number): St => {
  const c = camAt(t), lean = 22, head = -22;
  const hip = hipFor(HX, FLOOR_Y, S, camPt(c, [-56, -52]), lean, head);
  return build({ x: HX, lean, head, hip, fN: [16, 0], fF: [-44, 0], hN: camPt(c, [13, -9]), hF: camPt(c, [36, 15]), eN: [24, 64], eF: [30, 60] });
};
/** the bolt hit just after his click: both hands grab his head */
const GRAB = (t: number): St => {
  const sh = Math.sin(t * 1.25) * (1 - sm(270, 281, t));
  return build({ x: HX - 6, lean: -3 + 3 * sh, head: 28 + 7 * sh, hip: [-6, -H + 12], fN: [20, 0], fF: [-30, 0],
    hN: { l: [34, -74] }, hF: { l: [14, -80] }, eN: [54, -24], eF: [-30, -30] });
};
/** the dive: prone on the wet floor, arms out, hands on the camera an inch above the puddle */
const PRONE = (t: number): St => {
  const c = camAt(t), y0 = FLOOR_Y - liftAt(t), kick = sm(320, 326, t) * (1 - sm(328, 334, t));
  return build({ x: 624, rot: 92, y0, lean: 0, head: -10, hip: [0, -H + 4], fN: [-6 - 14 * kick, -4], fF: [-48 + 10 * kick, -34],
    kF: [-14, -90], hN: camPt(c, [8, -12]), hF: camPt(c, [-2, 16]), eN: [40, -50], eF: [34, -40], lockHip: true });
};
/** up on his knees, lifting the tripod + camera back up */
const KNEEL = (t: number): St => {
  const c = camAt(t);
  return build({ x: 770, lean: 40, head: 20, hip: [0, -86], fN: [-34, -5], fF: [-48, -5], kN: [62, -6], kF: [50, -6],
    hN: camPt(c, [8, -10]), hF: camPt(c, [0, 16]), eN: [40, 50], eF: [36, 56] });
};
/** stands behind the camera looking down at the back screen (CARD FULL / the #999 check) */
const SCREEN = (t: number, x = HX): St => {
  const c = camAt(t), lean = 24 + bP(t, 3), head = 38;
  const hip = hipFor(x, FLOOR_Y, S, camPt(c, [-48, -36]), lean, head);
  return build({ x, lean, head, hip, fN: [16, 0], fF: [-38, 0], hN: camPt(c, [8, -12]), hF: camPt(c, [-8, 14]), eN: [26, 60], eF: [24, 62] });
};
/** swap hand path (camera-local) + what it holds: 0 none, 1 old card, 2 new card */
const swapHand = (t: number): { l: V; card: number } => {
  if (t < 378) return { l: [8, -14], card: 0 };
  if (t < 384) return { l: lerpV([8, -14], [-34, 6], ease.inOut((t - 378) / 6)), card: 0 };   // opens the door (left side)
  if (t < 390) return { l: lerpV([-34, 6], [-52, 6], ease.out((t - 384) / 6)), card: 1 };     // pulls the old card out
  if (t < 392) return { l: [-52, 6], card: 0 };                                                // drops it
  return { l: [-34, 6], card: t < 403 ? 2 : 0 };
};
/** sits on the wet floor, the camera in front of his chest, swapping the card with shaking hands */
const SIT = (t: number): St => {
  const c = camAt(t), sh = 2.6 * sm(368, 374, t) * (1 - sm(402, 406, t));
  const tr = (sd: number): V => [trem(t, sh, sd), trem(t, sh, sd + 5)];
  const sw = swapHand(t);
  let hN: V = camPt(c, sw.l);
  if (t >= 392 && t < 399) hN = lerpV(lerpV(camPt(c, [-52, 6]), [650, 1500], ease.inOut(clamp((t - 392) / 3))), camPt(c, [-52, 6]), ease.inOut(clamp((t - 395) / 4)));
  else if (t >= 399 && t < 404) hN = lerpV(camPt(c, [-52, 6]), camPt(c, [-30, 6]), ease.inOut((t - 399) / 5));
  return build({ x: 636, lean: 16 + 0.8 * bP(t, 4), head: 44, hip: [0, -18], fN: [134, 0], fF: [114, 0], kN: [74, -64], kF: [62, -60],
    hN: addW(hN, tr(1)), hF: addW(camPt(c, [10, 18]), tr(2)), eN: [40, 50], eF: [34, 56] });
};
/** stands up with the camera in both hands */
const RISE = (t: number): St => {
  const c = camAt(t);
  return build({ x: 624, lean: 20, head: 30, hip: [0, -H + 8], fN: [18, 0], fF: [-24, 0], hN: camPt(c, [10, -10]), hF: camPt(c, [-6, 14]), eN: [28, 60], eF: [24, 62] });
};
/** #999: looks at his screen, fist pump, laughing body */
const CHEER = (t: number): St => {
  const c = camAt(t), pump = sm(529, 534, t) * (1 - sm(541, 547, t)), bob = Math.abs(Math.sin(t * 0.55)) * (0.4 + 0.6 * pump);
  const lean = 22 - 14 * pump + 3 * bob, head = 38 - 50 * pump;
  const hip0 = hipFor(HX, FLOOR_Y, S, camPt(c, [-48, -38]), 24, 38);
  const hip: V = [lerp(hip0[0], -6, pump), lerp(hip0[1], -H + 2, pump) + 4 * bob];
  const st = build({ x: HX, lean, head, hip, fN: [16, 0], fF: [-38, 0], hN: camPt(c, [8, -12]), hF: camPt(c, [-8, 14]), eN: [26, 60], eF: [24, 62] });
  const up: V = [26 + 6 * Math.sin(t * 0.9), -130 + 8 * bob];
  return { ...st, pose: { ...st.pose, hN: lerpV(st.pose.hN, up, pump), eN: pump > 0.5 ? addW(shOf(st.pose), [40, -40]) : st.pose.eN } };
};
/** turns round, arms folded, watching the perfectionist (chuckles fading) */
const WATCH = (t: number): St => {
  const bob = Math.abs(Math.sin(t * 0.5)) * (1 - sm(552, 585, t));
  const p = P_FOLD(t, 2, 8 - 6 * bob, 2);
  return { x: 632, pose: { ...p, hip: [p.hip[0], p.hip[1] + 3 * bob], lean: p.lean - 6 * bob }, flip: true };
};
const HP: Ph[] = [
  [-60, (t) => AIM(t)],
  [30, DIAL, 9],
  [62, (t) => AIM(t), 8],
  [88, WIPE, 8],
  [113, (t) => AIM(t), 6],
  [118, (t) => AIM(t, { hF: umbHand(t) }), 6],
  [178, (t) => AIM(t), 7],
  [205, LOOKUP, 5],
  [226, (t) => AIM(t), 10],
  [263, GRAB, 3],
  [281, (t) => AIM(t), 12],
  [310, (t) => AIM(t, { ct: Math.min(t, 311) })],
  [313, PRONE, 7],
  [334, KNEEL, 8],
  [345, (t) => SCREEN(t), 8],
  [364, SIT, 10],
  [405, RISE, 9],
  [417, (t) => AIM(t), 8],
  [430, (t) => AIM(t, { still: true }), 6],
  [527, CHEER, 5],
  [547, WATCH, 10],
  [622, (t) => AIM(t), 18],
];
type HeroR = { f: FigG; c: CamS; t: number };
const heroAt = (t0: number): HeroR => {
  const t = t0 >= FREEZE[0] && t0 <= FREEZE[1] ? 465 : t0;
  const st = play(t, HP, S), f = finalize("man", st, 0, 1) as FigG;
  return { f: { ...f, y: f.y - liftAt(t) }, c: camAt(t), t };
};

// ================================================================ PERFECTIONIST: giant lens + heavy tripod
const LT: V = [PERF.lensTip.x, PERF.lensTip.y];
const LANG = -25.7, LLEN = 288;
const LM: V = addW(LT, rotV([-LLEN, 0], LANG)); // lens mount (rear of the lens, front of the body)
const lensJit = (t: number): V => { const g = sm(311, 314, t) * (1 - sm(322, 328, t)); return [g * 1.4 * Math.sin(t * 2.3), g * Math.sin(t * 3.1)]; };
const lensPt = (t: number, l: V): V => addW(addW(LM, rotV(l, LANG)), lensJit(t));
const rAt = (x: number) => (x < 8 ? 38 : x < 48 ? 42 + ((x - 8) / 40) * 2 : x < 96 ? 47 : x < 104 ? 46 : x < 126 ? 51 : x < 200 ? 52 + ((x - 126) / 74) * 6 : x < 208 ? 58.5 : x < 226 ? 59 : 63 + ((x - 226) / 62) * 5);
/** rain cover: front edge (lens-local x) */
const coverE = (t: number) => {
  if (t < 134) return 26;
  if (t < 158) return lerp(26, LLEN, ease.inOut((t - 134) / 22));
  if (t < 428) return LLEN;
  if (t < 450) return lerp(LLEN, 26, ease.inOut((t - 428) / 22));
  return 26;
};
const coverOn = (t: number) => t >= 128;
const PS = sOf(PD), PY = yOf(PD), PX = PERF.x;
const focusTw = (t: number) => Math.sin((2 * Math.PI * 22 * t) / FILM);
/** turns the focus ring (near hand rocks over the ring), far hand under the lens, looking at the ring */
const FOCUS = (t: number): St => {
  const tw = focusTw(t), b = bP(t, 2);
  return build({ x: PX, dep: PD, lean: 13 + b, head: 30 + 2 * tw, hip: [2, -H + 4 + b], fN: [18, 0], fF: [-20, 0],
    hN: lensPt(t, [72 + 7 * tw, -50]), hF: lensPt(t, [12, 44]), eN: [34, 46], eF: [16, 62] });
};
const METER_W = (t: number): V => [314, 1296 + Math.sin(t * 0.2) * 1.5];
/** checks the light meter, taps it, shakes his head */
const METER = (t: number): St => {
  const tap = sm(78, 81, t) * (1 - sm(86, 89, t)), tapB = Math.abs(Math.sin(t * 1.3)) * tap;
  const shake = 16 * Math.sin(t * 0.95) * sm(91, 94, t) * (1 - sm(104, 108, t));
  const m = METER_W(t);
  return build({ x: PX, dep: PD, lean: 8, head: 18 + shake, hip: [0, -H + 4], fN: [18, 0], fF: [-18, 0],
    hN: tap > 0.02 ? lerpV(lensPt(t, [60, -50]), [m[0] + 10, m[1] - 4 + 4 * tapB], tap) : lensPt(t, [60, -50]), hF: [m[0] - 2, m[1] + 14], eN: [34, 40], eF: [30, 40] });
};
/** walks along the lens with both hands on the cover's front edge (fit: forward, remove: back) */
const coverX = (t: number) => clamp(lensPt(t, [coverE(t), 0])[0] - 82, PX, 470);
const COVER = (t0: number) => (t: number): St => {
  const x = coverX(t), x0 = coverX(t0), e = coverE(t), r = rAt(Math.min(e, LLEN - 1)) + 6;
  const g = gait((x - x0) / (PS * G_WALK.L / G_WALK.duty), G_WALK);
  return build({ x, dep: PD, lean: 12, head: 26, hip: [g.hip[0], g.hip[1] + 4], fN: g.fN, fF: g.fF,
    hN: lensPt(t, [e - 4, -r]), hF: lensPt(t, [e - 4, r - 8]), eN: [30, 40], eF: [20, 60] });
};
const walkP = (t0: number, t1: number, x0: number, x1: number) => (t: number): St => {
  const x = lerp(x0, x1, ease.inOut(clamp((t - t0) / (t1 - t0))));
  return { x, pose: gait((x - x0) / (PS * G_WALK.L / G_WALK.duty), G_WALK), flip: false, depth: PD };
};
/** startled by the bolt at 262, but keeps waiting */
const FLINCH = (t: number): St => build({ x: PX, dep: PD, lean: -6, head: -22, hip: [-6, -H + 8], fN: [18, 0], fF: [-22, 0],
  hN: { l: [30, 40] }, hF: lensPt(t, [12, 44]), eN: [40, 20], eF: [16, 62] });
/** holds the heavy tripod steady in the gust, leaning into the wind */
const STEADY = (t: number): St => {
  const e = trem(t, 1.6, 7);
  return build({ x: PX + 10, dep: PD, lean: -8 + e, head: 12, hip: [-10, -H + 18], fN: [34, 0], fF: [-34, 0],
    hN: lensPt(t, [108, -56]), hF: lensPt(t, [116, 76]), eN: [40, 30], eF: [30, 60] });
};
/** one finger up: "not yet" */
const NOTYET = (t: number): St => {
  const w = 6 * Math.sin(t * 0.55);
  return build({ x: PX, dep: PD, lean: 4, head: -6, hip: [0, -H + 3], fN: [18, 0], fF: [-18, 0],
    hN: { l: [34 + w * 0.3, -58] }, hF: lensPt(t, [40, 44]), eN: [46, -6], eF: [16, 62] });
};
const EYE_P = (t: number) => lensPt(t, [-92, -36]);
const pressK2 = (t: number) => { const d = t - P_PRESS; return d >= -3 && d <= 0 ? (d + 3) / 3 : d > 0 && d < 4 ? 1 - d / 4 : 0; };
/** eye to the pro body's viewfinder, presses at P_PRESS */
const VIEWF = (t: number): St => {
  const x = 150, lean = 40, head = 10, k = pressK2(t);
  const hip = hipFor(x, PY, PS, addW(EYE_P(t), [-20, 0]), lean, head);
  return build({ x, dep: PD, lean, head, hip, fN: [24, 0], fF: [-40, 0], hN: lensPt(t, [-18, -52 + 2 * k]), hF: lensPt(t, [-44, 44]), eN: [30, 50], eF: [26, 60] });
};
/** looks at his screen (back of the body) */
const LOOKSCR = (t: number): St => {
  const x = 150, lean = 22, head = 40;
  const hip = hipFor(x, PY, PS, lensPt(t, [-124, -74]), lean, head);
  return build({ x, dep: PD, lean, head, hip, fN: [20, 0], fF: [-24, 0], hN: lensPt(t, [-40, -48]), hF: lensPt(t, [-60, 40]), eN: [30, 50], eF: [26, 60] });
};
/** empty sky: shoulders drop */
const DROP = (t: number): St => {
  const p = P_SLUMP(t, 3, 48);
  return { x: 150, pose: { ...p, hip: [p.hip[0], p.hip[1] + 6], lean: 20 }, flip: false, depth: PD };
};
const PP: Ph[] = [
  [-60, FOCUS],
  [30, METER, 10],
  [112, FOCUS, 10],
  [126, COVER(126), 8],
  [158, walkP(158, 178, 470, PX), 6],
  [178, FOCUS, 8],
  [262, FLINCH, 2],
  [270, FOCUS, 10],
  [309, STEADY, 4],
  [326, FOCUS, 8],
  [372, NOTYET, 6],
  [412, FOCUS, 6],
  [418, walkP(418, 428, PX, 470), 6],
  [428, COVER(428), 4],
  [452, FOCUS, 8],
  [527, walkP(527, 539, PX, 150), 6],
  [537, VIEWF, 6],
  [549, LOOKSCR, 5],
  [562, DROP, 12],
  [620, walkP(620, 642, 150, PX), 8],
  [640, FOCUS, 10],
];
const perfAt = (t: number): FigG => { const st = play(t, PP, PS); return { ...(finalize("man", st, 0, 0) as FigG), gdy: -30 * PD }; };

// ================================================================ drawing: gear
const CamDefs: React.FC<{ id: string }> = ({ id }) => (
  <defs>
    <linearGradient id={`${id}-cyl`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#7d838c" /><stop offset="0.16" stopColor="#ffffff" /><stop offset="0.42" stopColor="#eef0f3" />
      <stop offset="0.78" stopColor="#b3b8c1" /><stop offset="1" stopColor="#5e636b" />
    </linearGradient>
    <linearGradient id={`${id}-hood`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#70767f" /><stop offset="0.16" stopColor="#f4f5f7" /><stop offset="0.45" stopColor="#dfe2e7" />
      <stop offset="0.8" stopColor="#a3a8b1" /><stop offset="1" stopColor="#50555d" />
    </linearGradient>
    <linearGradient id={`${id}-dark`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#4a4f58" /><stop offset="0.2" stopColor="#30343b" /><stop offset="0.7" stopColor="#1c1f24" /><stop offset="1" stopColor="#0d0e11" />
    </linearGradient>
    <linearGradient id={`${id}-red`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#7a1214" /><stop offset="0.2" stopColor="#ff5a52" /><stop offset="0.55" stopColor={RED} /><stop offset="1" stopColor="#5a0c0e" />
    </linearGradient>
    <linearGradient id={`${id}-silver`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#f1f2f4" /><stop offset="0.5" stopColor="#b9bdc4" /><stop offset="1" stopColor="#7b8089" />
    </linearGradient>
    <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#1a1f35" /><stop offset="0.35" stopColor="#5b4fb0" /><stop offset="0.55" stopColor="#1b2140" /><stop offset="1" stopColor="#07080d" />
    </linearGradient>
    <linearGradient id={`${id}-cover`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#ffffff" /><stop offset="0.3" stopColor="#c9d3ea" /><stop offset="0.75" stopColor="#8d97b0" /><stop offset="1" stopColor="#5b6478" />
    </linearGradient>
    <radialGradient id={`${id}-flash`}>
      <stop offset="0" stopColor="#ffffff" stopOpacity={1} /><stop offset="0.22" stopColor="#ffffff" stopOpacity={0.85} />
      <stop offset="0.5" stopColor={BOLT} stopOpacity={0.35} /><stop offset="1" stopColor={BOLT} stopOpacity={0} />
    </radialGradient>
  </defs>
);
/** a band of the lens from x0 to x1 with radii r0 -> r1 (lens-local) */
const band = (x0: number, x1: number, r0: number, r1: number) => `M${x0} ${-r0} L${x1} ${-r1} L${x1} ${r1} L${x0} ${r0} Z`;
const BigLens: React.FC<{ t: number; id: string }> = ({ t, id }) => {
  const j = lensJit(t), tw = focusTw(t), ribO = (((tw * 9) % 4) + 4) % 4, e = coverE(t), wet = stormAt(t);
  const ribs: React.ReactNode[] = [];
  for (let x = 50 + ribO; x < 95; x += 4) ribs.push(<path key={x} d={`M${f1(x)} -46 L${f1(x)} 46`} stroke="#0a0b0e" strokeWidth={1.3} opacity={0.7} />);
  const beads: React.ReactNode[] = [];
  if (wet > 0.3) for (let i = 0; i < 14; i++) { const x = 120 + i * 11 + hash(i) * 6; const cv = x < e && coverOn(t) ? 8 : 0; beads.push(<circle key={i} cx={x} cy={-rAt(x) - cv + 3 + hash(i + 9) * 5} r={1.4 + hash(i + 3) * 1.2} fill="#ffffff" opacity={0.75 * wet} />); }
  // the rain cover: a baggy sleeve from the mount to the front edge e, wrinkles, an elastic band at the edge
  let cover: React.ReactNode = null;
  if (coverOn(t)) {
    const N = 12, top: V[] = [], bot: V[] = [], bun = e < 80 ? 1 : 0.35;
    for (let i = 0; i <= N; i++) { const x = -6 + ((e + 6) * i) / N, w = 3 * Math.sin(i * 2.1 + 1) * bun, r = rAt(clamp(x, 0, LLEN - 1)); top.push([x, -(r + 6 + w)]); bot.push([x, r + 8 + w * 0.8]); }
    const d = `M${top.map(PT).join(" L")} L${bot.slice().reverse().map(PT).join(" L")} Z`;
    const nf = e < 80 ? 6 : 9;
    const folds = Array.from({ length: nf }, (_, i) => { const x = 4 + ((e - 10) * (i + 0.5)) / nf, r = rAt(clamp(x, 0, LLEN - 1)); return <path key={i} d={`M${f1(x)} ${f1(-r - 4)} Q${f1(x + 6)} 0 ${f1(x - 2)} ${f1(r + 6)}`} stroke="#f2f5ff" strokeWidth={1.4} fill="none" opacity={0.35} />; });
    const re = rAt(Math.min(e, LLEN - 1));
    cover = (
      <g>
        <path d={d} fill={`url(#${id}-cover)`} opacity={0.34} />
        <path d={d} fill="none" stroke="#e9efff" strokeWidth={1.6} strokeLinejoin="round" opacity={0.75} />
        <path d={`M${top.slice(1, -1).map((q) => PT([q[0], q[1] + 6])).join(" L")}`} stroke="#ffffff" strokeWidth={2.2} fill="none" opacity={0.45} strokeLinecap="round" />
        {folds}
        <path d={`M${f1(e - 3)} ${f1(-re - 7)} L${f1(e - 3)} ${f1(re + 9)}`} stroke="#8a9099" strokeWidth={4} strokeLinecap="round" />
      </g>
    );
  }
  const scr = clamp(sm(548, 552, t) * (1 - sm(600, 612, t)));
  return (
    <g transform={`translate(${f1(LM[0] + j[0])} ${f1(LM[1] + j[1])}) rotate(${LANG})`}>
      {/* the pro body (behind the mount) */}
      <rect x={-92} y={-48} width={13} height={24} rx={4} fill="#0b0c0f" />
      <rect x={-84} y={-24} width={5} height={48} rx={1.5} fill={scr > 0 ? "#cfd6e6" : "#16181d"} />
      <path d="M-62 -40 L-55 -64 L-25 -64 L-17 -40 Z" fill={`url(#${id}-dark)`} stroke="#07080a" strokeWidth={1.5} />
      <rect x={-48} y={-69} width={18} height={6} rx={1.5} fill="#2b2f36" />
      <rect x={-82} y={-42} width={82} height={84} rx={10} fill={`url(#${id}-dark)`} stroke="#07080a" strokeWidth={1.6} />
      <path d="M-22 -32 Q-2 -32 -2 -12 L-2 36 Q-2 44 -12 44 L-22 44 Z" fill="#15171b" stroke="#07080a" strokeWidth={1.2} />
      {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${-20 + i * 3} -26 L${-20 + i * 3} 40`} stroke="#2a2d33" strokeWidth={1} />)}
      <ellipse cx={-14} cy={-44} rx={6} ry={2.6} fill={`url(#${id}-silver)`} />
      <rect x={-76} y={-38} width={40} height={2} rx={1} fill="#5a606a" opacity={0.7} />
      {/* the lens */}
      <path d={band(0, 9, 38, 38)} fill="#14161a" />
      <path d={band(8, 48, 42, 44)} fill={`url(#${id}-cyl)`} stroke="#4a4f57" strokeWidth={1} />
      <rect x={16} y={-44} width={24} height={9} rx={2} fill="#1e2126" />
      {[20, 27, 34].map((x) => <rect key={x} x={x} y={-42} width={4} height={5} rx={1} fill="#8c929b" />)}
      <path d={band(48, 96, 47, 47)} fill={`url(#${id}-dark)`} />
      {ribs}
      <path d={band(96, 104, 46, 46)} fill={`url(#${id}-cyl)`} />
      <path d={band(104, 126, 51, 51)} fill={`url(#${id}-dark)`} />
      <rect x={108} y={50} width={14} height={24} fill="#1a1c21" stroke="#07080a" strokeWidth={1.2} />
      <rect x={100} y={72} width={30} height={7} rx={2} fill="#2c3037" stroke="#07080a" strokeWidth={1.2} />
      <circle cx={115} cy={-52} r={5} fill="#2c3037" stroke="#07080a" strokeWidth={1} />
      <path d={band(126, 200, 52, 58)} fill={`url(#${id}-cyl)`} stroke="#5d626b" strokeWidth={1} />
      <rect x={144} y={-10} width={40} height={3} rx={1.5} fill="#7e848d" opacity={0.6} />
      <rect x={150} y={-3} width={26} height={2} rx={1} fill="#7e848d" opacity={0.5} />
      <path d={band(200, 208, 58.5, 58.5)} fill={`url(#${id}-red)`} />
      <path d={band(208, 226, 59, 59)} fill={`url(#${id}-cyl)`} stroke="#5d626b" strokeWidth={1} />
      <path d={band(226, 230, 63, 63)} fill="#2a2d33" />
      <path d={band(230, 288, 63.5, 68)} fill={`url(#${id}-hood)`} stroke="#5d626b" strokeWidth={1} />
      <ellipse cx={288} cy={0} rx={9} ry={67} fill="#0b0c10" />
      <ellipse cx={287} cy={0} rx={5} ry={46} fill={`url(#${id}-glass)`} />
      <path d="M285 -30 Q289 -10 287 6" stroke="#b9a8ff" strokeWidth={1.6} fill="none" opacity={0.6} />
      {beads}
      {cover}
    </g>
  );
};
/** heavy tripod under the lens collar (world) */
const HeavyTripod: React.FC<{ t: number }> = ({ t }) => {
  const hd = lensPt(t, [115, 80]);
  const leg = (to: V, w: number, c: string, k: string) => {
    const m = lerpV(hd, to, 0.52), m2 = lerpV(hd, to, 0.78);
    return (
      <g key={k} strokeLinecap="round">
        <path d={`M${PT(hd)} L${PT(m)}`} stroke="#07080a" strokeWidth={w + 3} />
        <path d={`M${PT(hd)} L${PT(m)}`} stroke={c} strokeWidth={w} />
        <path d={`M${PT(m)} L${PT(to)}`} stroke="#07080a" strokeWidth={w + 1} />
        <path d={`M${PT(m)} L${PT(to)}`} stroke={c} strokeWidth={w - 2} />
        <path d={`M${PT(addW(hd, [-1.5, 0]))} L${PT(addW(m, [-1.5, 0]))}`} stroke="#6e7580" strokeWidth={1.4} opacity={0.7} />
        <rect x={m[0] - w * 0.7} y={m[1] - 5} width={w * 1.4} height={10} rx={2} fill="#3a3f48" stroke="#07080a" strokeWidth={1} />
        <rect x={m2[0] - w * 0.6} y={m2[1] - 4} width={w * 1.2} height={8} rx={2} fill="#3a3f48" stroke="#07080a" strokeWidth={1} />
        <ellipse cx={to[0]} cy={to[1] - 1} rx={w * 0.8} ry={3} fill="#0d0e11" />
      </g>
    );
  };
  return (
    <g>
      {leg([PERF.tripodX + 14, FLOOR_Y - 8], 8, "#3a3f47", "f")}
      {leg([PERF.tripodX - 86, FLOOR_Y], 11, "#23262c", "l")}
      {leg([PERF.tripodX + 92, FLOOR_Y], 11, "#23262c", "r")}
      <path d={`M${PT(addW(hd, [-18, -2]))} L${PT(addW(hd, [18, -2]))} L${PT(addW(hd, [13, 16]))} L${PT(addW(hd, [-13, 16]))} Z`} fill="#1b1d22" stroke="#07080a" strokeWidth={1.4} />
      <rect x={hd[0] - 24} y={hd[1] + 2} width={10} height={4} rx={2} fill="#565c66" />
    </g>
  );
};
/** the small scratched old camera (camera-local: +x = lens direction), with a tiny lit LCD (shot number / CARD FULL) */
const OldCam: React.FC<{ c: CamS; t: number; id: string }> = ({ c, t, id }) => {
  const k = pressK(t), dial = (t * (t > 30 && t < 62 ? 9 : 0)) % 6;
  const door = sm(380, 384, t) * (1 - sm(402, 405, t));
  const full = t >= CARD_FULL[0] && t < CARD_FULL[1] && !(t >= 392 && t < 405);
  const blink = full ? (Math.floor(t / 6) % 2 === 0 ? 1 : 0.55) : 1;
  return (
    <g transform={`translate(${f1(c.x)} ${f1(c.y)}) rotate(${f1(c.a)})`}>
      {/* lens + hood */}
      <rect x={28} y={-14} width={22} height={28} rx={3} fill={`url(#${id}-dark)`} stroke="#07080a" strokeWidth={1.2} />
      <rect x={31} y={-14} width={3} height={28} fill="#565c66" />
      <rect x={38} y={-14} width={2} height={28} fill="#565c66" opacity={0.6} />
      <path d="M49 -15 L58 -18 L58 18 L49 15 Z" fill="#202328" stroke="#07080a" strokeWidth={1.2} />
      <ellipse cx={58} cy={0} rx={3} ry={17} fill="#0b0c10" />
      <ellipse cx={57.5} cy={0} rx={2} ry={11} fill={`url(#${id}-glass)`} />
      {/* body: leatherette + a silver top plate */}
      <rect x={-31} y={-19} width={60} height={38} rx={5} fill={`url(#${id}-dark)`} stroke="#07080a" strokeWidth={1.6} />
      <rect x={-31} y={-19} width={60} height={11} rx={4} fill={`url(#${id}-silver)`} stroke="#07080a" strokeWidth={1.2} />
      {/* scratches, a dent and a strip of old tape */}
      <path d="M-24 -15 L-12 -12 M4 -16 L13 -14 M10 2 L20 -1 M6 13 L18 12" stroke="#d9dce2" strokeWidth={0.9} opacity={0.55} fill="none" />
      <rect x={8} y={5} width={14} height={6} rx={1} fill="#8b8f96" opacity={0.75} transform="rotate(-8 15 8)" />
      {/* the tiny LCD on the back half: shot number, or CARD FULL in red */}
      <rect x={-28} y={-6} width={30} height={19} rx={2} fill="#0a0b0e" stroke="#3a3f48" strokeWidth={0.8} />
      <rect x={-26.5} y={-4.5} width={27} height={16} rx={1} fill={full ? "#2a0d0f" : "#cfe0ff"} opacity={full ? 1 : 0.92} />
      {full
        ? <text x={-13} y={6.2} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={800} fontSize={6.2} fill={RED} opacity={blink}>CARD FULL</text>
        : <text x={-13} y={7.6} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={800} fontSize={10} fill="#10131a">#{shotAt(t)}</text>}
      {/* the flash window, shutter button, dial */}
      <rect x={-27} y={-26} width={14} height={7} rx={1.5} fill="#e9ecf2" stroke="#07080a" strokeWidth={1} />
      <rect x={8} y={-22 + 1.5 * k} width={7} height={4} rx={1.5} fill="#c9ccd2" stroke="#07080a" strokeWidth={0.8} />
      <rect x={17} y={-24} width={10} height={6} rx={1.5} fill="#5b6069" stroke="#07080a" strokeWidth={0.9} />
      {[0, 2, 4].map((i) => <path key={i} d={`M${f1(18 + ((i + dial) % 6) * 1.5)} -24 L${f1(18 + ((i + dial) % 6) * 1.5)} -18`} stroke="#22252b" strokeWidth={0.8} />)}
      {door > 0.02 && <rect x={-33 - 6 * door} y={-2} width={4} height={14} rx={1} fill="#2a2d33" stroke="#07080a" strokeWidth={0.8} />}
    </g>
  );
};
/** the cheap thin tripod (tips over about its right foot by phi) */
const CheapTripod: React.FC<{ phi: number }> = ({ phi }) => {
  const R = (p: V): V => addW(TPIV, rotV(subW(p, TPIV), phi));
  const top: V = R([THEAD[0], THEAD[1] + 8]), col: V = R([THEAD[0], THEAD[1] + 34]), hd = R(THEAD);
  const legs: [V, number, string][] = [[R([ACT.tripodX + 12, FLOOR_Y - 7]), 3.2, "#7d828b"], [R([ACT.tripodX - 44, FLOOR_Y]), 4.2, "#b7bbc3"], [TPIV, 4.2, "#b7bbc3"]];
  return (
    <g strokeLinecap="round">
      {legs.map(([to, w, c], i) => (
        <g key={i}>
          <path d={`M${PT(col)} L${PT(to)}`} stroke="#0b0c10" strokeWidth={w + 2.4} />
          <path d={`M${PT(col)} L${PT(to)}`} stroke={c} strokeWidth={w} />
          <circle cx={lerp(col[0], to[0], 0.55)} cy={lerp(col[1], to[1], 0.55)} r={w * 0.9} fill="#3c4048" />
        </g>
      ))}
      <path d={`M${PT(top)} L${PT(col)}`} stroke="#0b0c10" strokeWidth={7} />
      <path d={`M${PT(top)} L${PT(col)}`} stroke="#9fa4ad" strokeWidth={4.5} />
      <circle cx={hd[0]} cy={hd[1]} r={7} fill="#2c3037" stroke="#0b0c10" strokeWidth={1.4} />
      <path d={`M${PT(R([THEAD[0] + 6, THEAD[1] + 2]))} L${PT(R([THEAD[0] + 16, THEAD[1] + 6]))}`} stroke="#5e636c" strokeWidth={3} />
    </g>
  );
};
/** small black umbrella: hanging closed on the tripod, or held open over the camera (hand = the handle top) */
const Umbrella: React.FC<{ hand: V; open: number; ang: number }> = ({ hand, open, ang }) => {
  const w = lerp(6, 60, open), h = lerp(62, 28, open), base = lerp(-60, -34, open);
  const scal = Array.from({ length: 5 }, (_, i) => { const x0 = -w + (2 * w * i) / 5, x1 = x0 + (2 * w) / 5; return `Q${f1((x0 + x1) / 2)} ${f1(base - 7 * open)} ${f1(x1)} ${base}`; }).join(" ");
  const canopy = `M${f1(-w)} ${base} Q${f1(-w * 0.95)} ${f1(base - h * 1.15)} 0 ${f1(base - h)} Q${f1(w * 0.95)} ${f1(base - h * 1.15)} ${f1(w)} ${base} Z`;
  return (
    <g transform={`translate(${f1(hand[0])} ${f1(hand[1])}) rotate(${f1(ang)})`}>
      <path d={`M0 6 L0 ${f1(base - h - 6)}`} stroke="#0b0c10" strokeWidth={4.2} strokeLinecap="round" />
      <path d={`M0 6 L0 ${f1(base - h - 6)}`} stroke="#8d929b" strokeWidth={2} strokeLinecap="round" />
      <path d="M0 6 Q0 16 -7 16 Q-12 16 -12 10" stroke="#3a2a1c" strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d={canopy} fill="#5a647c" stroke="#08090b" strokeWidth={1.6} strokeLinejoin="round" />
      {open > 0.3 && <path d={`M${f1(-w)} ${base} ${scal}`} fill="none" stroke="#08090b" strokeWidth={1.4} opacity={open} />}
      {open > 0.3 && [-0.6, -0.2, 0.2, 0.6].map((q) => <path key={q} d={`M0 ${f1(base - h)} Q${f1(q * w * 0.9)} ${f1(base - h * 0.75)} ${f1(q * w * 1.2)} ${base}`} stroke="#6b7486" strokeWidth={1.2} fill="none" opacity={open} />)}
      <path d={`M${f1(-w * 0.75)} ${f1(base - h * 0.55)} Q${f1(-w * 0.4)} ${f1(base - h * 0.98)} 0 ${f1(base - h * 0.98)}`} stroke="#aab3c4" strokeWidth={2.4} fill="none" opacity={0.7} />
    </g>
  );
};
/** the pigeon (world): flies in 186-192, perches on the lens hood 192-204 (startles at the flash 195), flaps off 204-216 */
const Pigeon: React.FC<{ t: number; c: CamS }> = ({ t, c }) => {
  if (t < 186 || t > 218) return null;
  const perch = addW(camPt(c, [50, -19]), [0, -14]);
  let p: V, face = -1, flap = 0, folded = 1, bob = 0;
  if (t < 192) { const u = (t - 186) / 6, e = ease.out(u); p = [lerp(1000, perch[0], e), lerp(1180, perch[1], e) - 40 * Math.sin(Math.PI * u) * (1 - u)]; flap = Math.sin(t * 2.6); folded = 0; }
  else if (t < 204) { p = perch; const st = sm(195, 196, t) * (1 - sm(197, 201, t)); flap = st * Math.sin(t * 3); folded = 1 - st; bob = Math.max(0, Math.sin((t - 192) * 0.9)) * 3 * (1 - st); }
  else { const u = (t - 204) / 12; p = [lerp(perch[0], 1120, ease.in(u)), lerp(perch[1], 1120, ease.in(u))]; face = 1; flap = Math.sin(t * 2.6); folded = 0; }
  const wing = -60 * flap * (1 - folded);
  return (
    <g transform={`translate(${f1(p[0])} ${f1(p[1])}) scale(${face} 1)`}>
      <path d="M18 2 L34 -2 L34 6 L18 8 Z" fill="#3e434c" stroke="#0b0c10" strokeWidth={1} />
      {folded > 0.5 && <path d="M-4 12 L-6 20 M4 12 L6 20" stroke="#d06a6a" strokeWidth={2} strokeLinecap="round" />}
      <ellipse cx={4} cy={2} rx={22} ry={13} fill="#8f949d" stroke="#0b0c10" strokeWidth={1.2} />
      <ellipse cx={-6} cy={6} rx={12} ry={7} fill="#a9aeb6" opacity={0.8} />
      <g transform={`rotate(${f1(wing)} 4 -4)`}>
        <path d="M-2 -6 Q14 -14 28 -2 Q14 4 -2 0 Z" fill="#6c717a" stroke="#0b0c10" strokeWidth={1} />
        <path d="M14 -6 L26 -3 M10 -4 L22 -1" stroke="#2b2e34" strokeWidth={1.4} />
      </g>
      <g transform={`translate(-16 ${f1(-8 + bob)})`}>
        <path d="M2 2 Q-2 8 6 12 L10 4 Z" fill="#5f8a7a" />
        <path d="M2 2 Q0 9 7 12" stroke="#8a6fb8" strokeWidth={2} fill="none" opacity={0.8} />
        <circle cx={0} cy={0} r={8} fill="#5a5f69" stroke="#0b0c10" strokeWidth={1.1} />
        <path d="M-7 -1 L-13 1 L-7 2 Z" fill="#d9c8b0" />
        <circle cx={-3} cy={-2} r={1.4} fill="#e8a23a" />
      </g>
    </g>
  );
};
/** flash burst (world) */
const FlashBurst: React.FC<{ p: V; k: number; big: number; id: string }> = ({ p, k, big, id }) => {
  if (k <= 0.01) return null;
  const R = (60 + 90 * big) * (0.6 + 0.4 * k);
  return (
    <g style={{ mixBlendMode: "screen" }} opacity={k}>
      <circle cx={p[0]} cy={p[1]} r={R} fill={`url(#${id}-flash)`} />
      <ellipse cx={p[0]} cy={p[1]} rx={R * 2.2} ry={3 + 2 * big} fill="#ffffff" opacity={0.7} />
      <ellipse cx={p[0]} cy={p[1]} rx={3 + 2 * big} ry={R * 0.9} fill="#ffffff" opacity={0.45} />
      <circle cx={p[0]} cy={p[1]} r={9 + 6 * big} fill="#ffffff" />
    </g>
  );
};

// ================================================================ lighting filters
const boltX = (t: number) => { let x = 540; for (const [f, , bx] of BOLTS) if (t >= f) x = bx; return x; };
/** white-violet rim on the sky side (+ a little brightening) during a lightning flash */
const RimFilter: React.FC<{ id: string; k: number; dx: number }> = ({ id, k, dx }) => {
  const g = 1 + 0.25 * k;
  const m = `${(0.97 * g).toFixed(3)} 0 0 0 0 0 ${(0.97 * g).toFixed(3)} 0 0 0 0 0 ${(0.99 * g + 0.05 * k).toFixed(3)} 0 0 0 0 0 1 0`;
  return (
    <filter id={id} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
      <feColorMatrix in="SourceGraphic" type="matrix" values={m} result="base" />
      <feOffset in="SourceAlpha" dx={f1(dx)} dy={5} result="shf" />
      <feComposite in="SourceAlpha" in2="shf" operator="out" result="edge" />
      <feGaussianBlur in="edge" stdDeviation={1.6} result="eb" />
      <feFlood floodColor={BOLT} floodOpacity={clamp(k * 1.3).toFixed(3)} />
      <feComposite in2="eb" operator="in" result="r0" />
      <feComposite in="r0" in2="SourceAlpha" operator="in" result="rim" />
      <feMerge><feMergeNode in="base" /><feMergeNode in="rim" /></feMerge>
    </filter>
  );
};
/** the perfectionist's grey (FigureSD draws white) */
const GreyFilter: React.FC<{ id: string }> = ({ id }) => (
  <filter id={id} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
    <feColorMatrix type="matrix" values={[0.56, 0.58, 0.63].map((c) => `${(c * 0.3).toFixed(3)} ${(c * 0.59).toFixed(3)} ${(c * 0.11).toFixed(3)} 0 0`).join(" ") + " 0 0 0 1 0"} />
  </filter>
);

// ================================================================ render
const finger = (from: V, to: V, col: string) => (
  <g strokeLinecap="round">
    <path d={`M${PT(from)} L${PT(to)}`} stroke="#0b0c10" strokeWidth={7.5} opacity={0.5} />
    <path d={`M${PT(from)} L${PT(to)}`} stroke={col} strokeWidth={6} />
  </g>
);
const CastBody: React.FC<{ t: number; mirror: boolean }> = ({ t, mirror }) => {
  const id = mirror ? "sh-cm" : "sh-c";
  const H0 = heroAt(t), hf = H0.f, c = H0.c, ht = H0.t, hj = figJoints(hf);
  const pf = perfAt(t), pj = figJoints(pf);
  const fk = flashAt(t), bx = boltX(t);
  // the umbrella: held 120-177, otherwise hanging on the tripod's centre column
  const held = ht >= 120 && ht < 177, uOpen = sm(124, 131, ht) * (1 - sm(166, 173, ht));
  const phi = c.m ? c.phi : 0;
  const umb = held
    ? <Umbrella hand={hj.handF} open={uOpen} ang={(-12 + 2 * Math.sin(ht * 0.3)) * uOpen} />
    : <Umbrella hand={addW(TPIV, rotV(subW(HOOK, TPIV), phi))} open={0} ang={phi + 172} />;
  // the memory cards
  const sw = ht >= 364 && ht < 405 ? swapHand(ht).card : 0;
  const dropU = clamp((ht - 390) / 4);
  const card = (p: V, a: number, k: string, op = 1) => (
    <g key={k} transform={`translate(${f1(p[0])} ${f1(p[1])}) rotate(${f1(a)})`} opacity={op}>
      <rect x={-6} y={-8} width={12} height={16} rx={1.5} fill="#1b2230" stroke="#07080a" strokeWidth={1} />
      <rect x={-4} y={-6} width={8} height={5} fill="#e6e8ee" />
    </g>
  );
  const cards: React.ReactNode[] = [];
  if (sw === 1 || sw === 2) cards.push(card(addW(hj.handN, [-2, -8]), c.a + 20, "h"));
  if (ht >= 390 && ht < 394) cards.push(card(lerpV(addW(hj.handN, [-2, -8]), [700, 1554], ease.in(dropU)), 30 + 300 * dropU, "d"));
  if (ht >= 394 && ht < 640) cards.push(card([700, 1554], 78, "f", 1 - sm(600, 640, ht)));
  // fingers on the shutters / NOT YET
  const btn = camPt(c, [11.5, -22 + 1.5 * pressK(ht)]);
  const heroFinger = Math.hypot(hj.handN[0] - btn[0], hj.handN[1] - btn[1]) < 18 ? finger(hj.handN, btn, "#f2efe9") : null;
  const pBtn = lensPt(t, [-14, -47]);
  const perfFinger = t > 530 && t < 560 && Math.hypot(pj.handN[0] - pBtn[0], pj.handN[1] - pBtn[1]) < 24 ? finger(pj.handN, pBtn, "#9a9fa8") : null;
  const notYet = sm(374, 378, t) * (1 - sm(408, 412, t));
  const notYetF = notYet > 0.05 ? finger(pj.handN, addW(pj.handN, rotV([0, -17 * notYet], 8 * Math.sin(t * 0.55))), "#9a9fa8") : null;
  // the light meter (far hand) 30-116
  const meterOp = sm(30, 36, t) * (1 - sm(110, 116, t));
  const mp = pj.handF;
  const meter = meterOp > 0.02 && (
    <g transform={`translate(${f1(mp[0])} ${f1(mp[1] - 16)})`} opacity={meterOp}>
      <rect x={-8} y={-14} width={16} height={26} rx={3} fill="#2a2e35" stroke="#07080a" strokeWidth={1.2} />
      <rect x={-5} y={-8} width={10} height={8} rx={1} fill="#cfd8e8" />
      <path d={`M-3 -2 L${f1(2 * Math.sin(t * 0.7))} -7`} stroke="#1b1e24" strokeWidth={1} />
      <path d="M-6 -14 Q0 -24 6 -14 Z" fill="#f3f3f0" stroke="#07080a" strokeWidth={1} />
    </g>
  );
  // the cloth while wiping the lens
  const wipe = sm(92, 96, ht) * (1 - sm(110, 114, ht));
  const cloth = wipe > 0.05 && <path d={`M${PT(addW(hj.handF, [-4, -6]))} q8 -4 12 2 q-2 9 -9 10 q-6 -4 -3 -12 Z`} fill="#e9e6df" stroke="#07080a" strokeWidth={0.8} opacity={wipe} />;
  // soaked: drips falling off him after the storm (527-620)
  const drips: React.ReactNode[] = [];
  if (!mirror && t >= 527 && t < 625) {
    const src: V[] = [hj.elbowN, hj.elbowF, hj.handF, [hj.head[0], hj.head[1] + hj.headR]];
    for (let i = 0; i < 8; i++) {
      const per = 13 + Math.floor(hash(i) * 7), age = (t + Math.floor(hash(i + 4) * per)) % per, s0 = src[i % src.length];
      drips.push(<ellipse key={i} cx={s0[0] + (hash(i + 8) - 0.5) * 8} cy={s0[1] + 6 + 0.45 * age * age} rx={1.6} ry={3} fill="#dfe6ff" opacity={0.75 * (1 - age / per)} />);
    }
  }
  return (
    <g>
      <defs>
        <CamDefs id={id} />
        <RimFilter id={`${id}-rimH`} k={fk} dx={4 * (Math.sign(hj.hip[0] - bx) || 1)} />
        <RimFilter id={`${id}-rimP`} k={fk} dx={4 * (Math.sign(pj.hip[0] - bx) || 1)} />
        <GreyFilter id={`${id}-grey`} />
      </defs>
      {/* PERFECTIONIST: body (grey) -> heavy tripod -> giant lens -> near arm (grey) */}
      <g filter={`url(#${id}-rimP)`}>
        {!mirror && <ShadowSD f={pf} />}
        <g filter={`url(#${id}-grey)`}><FigureSD f={{ ...pf, part: "body" }} /></g>
        <HeavyTripod t={t} />
        <BigLens t={t} id={id} />
        {meter}
        <g filter={`url(#${id}-grey)`}><FigureSD f={{ ...pf, part: "nearArm" }} /></g>
        {perfFinger}{notYetF}
      </g>
      {/* ACTION TAKER: body -> tripod -> umbrella -> camera -> near arm */}
      <g filter={`url(#${id}-rimH)`}>
        {!mirror && Math.abs(hf.rot) < 1 && <ShadowSD f={hf} />}
        {!held && umb}
        <FigureSD f={{ ...hf, part: "body" }} />
        <CheapTripod phi={phi} />
        {held && umb}
        <OldCam c={c} t={ht} id={id} />
        {cards}
        <FigureSD f={{ ...hf, part: "nearArm" }} />
        {cloth}
        {heroFinger}
      </g>
      {drips}
      <Pigeon t={t} c={c} />
    </g>
  );
};
/** the two name labels on the wet floor under their feet (hidden during the FREEZE) */
const Labels: React.FC<{ t: number }> = ({ t }) => {
  const op = t >= FREEZE[0] && t <= FREEZE[1] ? 0 : 0.85;
  if (op <= 0) return null;
  const lab = (x: number, s: string) => (
    <text x={x} y={FLOOR_Y + 46} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={700} fontSize={27} letterSpacing={2.5}
      fill="#ffffff" opacity={op} stroke="#05060b" strokeWidth={4} strokeOpacity={0.55} paintOrder="stroke">{s}</text>
  );
  return <g>{lab(ACT.x + 40, "ACTION TAKER")}{lab(PERF.x + 40, "PERFECTIONIST")}</g>;
};

/** both photographers + their gear (giant lens + heavy tripod; small camera + cheap tripod, umbrella, memory card) + the pigeon + labels */
export const Cast: React.FC<{ t: number }> = ({ t }) => {
  const c = heroAt(t).c;
  const fk = t >= FREEZE[0] && t <= FREEZE[1] ? 0 : flashK(t), big = t >= 465 && t < 471 ? 1 : 0;
  const d = t - P_PRESS, pk = d >= 0 && d < 5 ? [0.7, 0.5, 0.3, 0.15, 0.05][d] : 0;
  return (
    <g>
      <Labels t={t} />
      <CastBody t={t} mirror={false} />
      <FlashBurst p={camPt(c, [-20, -23])} k={fk} big={big} id="sh-c" />
      <FlashBurst p={lensPt(t, [-38, -70])} k={pk} big={0} id="sh-c" />
    </g>
  );
};
/** the figures again, for the world's mirror-floor reflection (the world flips this group about FLOOR_Y) */
export const CastForMirror: React.FC<{ t: number }> = ({ t }) => <CastBody t={t} mirror />;
/** world anchor points for the HUD: his camera (preview cards pop above it), the perfectionist's lens tip, heads */
export const anchors = (t: number): { cam: { x: number; y: number }; lens: { x: number; y: number }; heroHead: { x: number; y: number; r: number } | null; perfHead: { x: number; y: number; r: number } | null } => {
  const H0 = heroAt(t), lt = lensPt(t, [LLEN, 0]);
  const on = (h: { x: number; y: number; r: number }) => { const [sx, sy] = w2s(t, h.x, h.y); return sx > -40 && sx < 1120 && sy > -40 && sy < 1960 ? h : null; };
  return { cam: { x: H0.c.x, y: H0.c.y }, lens: { x: lt[0], y: lt[1] }, heroHead: on(headOf(H0.f)), perfHead: on(headOf(perfAt(t))) };
};
