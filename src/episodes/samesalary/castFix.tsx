// SAME SALARY. TWO COUPLES.  CAST-FIX: the bottom lane "fix" (the couple who each plug their OWN leak, same salary).
// Every frame is a pure function of t. Body acting = phases (play/mixSt from rig.ts); hands that touch something (the sack, a hole,
// a tape strip, the phone, the cup, each other) are POST-SNAPPED to world targets with smooth weights, so contact is exact.
//
// STAGING RULES (integrator): nothing crosses the counter plate box (x 485-715, y 463-547) except a short walk-by; every pour is
// from the LEFT of the bucket (roots x <= 430); on the right side roots stay x >= 770. The same small sack lies at their feet
// (x ~490) between months and plumps back up full ("payday") a few frames before each pour.
//   -15..14 both lift + pour · 14-26 lower it, it drops at their feet · 24-58 watch the leaks · 60-80 "WHERE DID IT GO?" shrug
//   72-100 she hurries round the front to the right (x 850) · 104-148 his palm on TAKEOUT · 113-154 her palm on APPS
//   152 he slaps COOK · 157-179 he reads a takeout menu, sighs, crumples it, tosses it over his shoulder · 162-175 she picks the
//   phone up, taps cancel, puts it back · 178 she slaps CANCEL · 192-212 MONTH 2: he pours alone · 212 she picks up the cup, sips,
//   raises it to him across the bucket (second straw), he raises a hand back · 228 cup down · 230 she slaps SHARE · 236-258 she
//   hurries back · MONTH 3 he pours, she arrives (shoulder bump) · MONTHS 4-7 together · 406-428 hands held · 461-480 frozen,
//   leaning in · 480 jump (he flings the empty sack up) · 492-560 hug · 560+ arm in arm, looking up at the lit house.
import React from "react";
import { D2R, V, clamp, ease, lerp, lerpV, noise1 } from "../../kit/core";
import { AR, Drop, Fig, FigId, Gait, H, Ph, PoseX, SCALE, St, at, breath, figJoints, finalize, mover, play, pulse, pulses, shOf, sm, solveX } from "./rig";
import { FLOOR_Y, HOLES, POURS, POUR_MOUTH, SACK_LABEL, TAPE_WORD, CUP_PICK, CUP_DOWN, PLUG, PROPS, RED, SANS, holeX, loopT } from "./tl";

const SM = SCALE.man, SW = SCALE.woman;

// ================================================================ places
const M0 = 360, W0 = 420;     // the pour spots (left of the bucket, facing right) = frame 0
const MT = 404;               // man crouched at the TAKEOUT hole
const WR = 850;               // woman on the right (APPS hole, phone, cup)
const HUG = { man: 334, woman: 390 };
/** resting spots between pours: far enough left that the COOK patch on the left wall stays visible */
const MI = 330, WI = 384;
const HOLE_T: V = [holeX("takeout") - 5, HOLES.takeout.y];
const HOLE_A: V = [holeX("apps") + 5, HOLES.apps.y];
const HOLE_5: V = [holeX("just5") + 5, HOLES.just5.y];
const PHONE: V = [PROPS.stool.x, PROPS.stool.top - 6];
const CUP_FLOOR: V = [PROPS.cup.x, FLOOR_Y];
/** the window the phone is in her hand (the world may hide the phone on the stool then) */
export const PHONE_HELD: [number, number] = [162, 175];

// ================================================================ the sack (world space, the master for the hands that hold it)
// state: B = bottom point, a = angle (deg) of the axis mouth -> bottom, full 0..1
type Sack = { B: V; a: number; full: number };
const sL = (f: number) => 106 + 18 * f, sW = (f: number) => 8 + 34 * f;
const dA = (a: number): V => [Math.cos(a * D2R), Math.sin(a * D2R)];
const fromM = (M: V, a: number, full: number): Sack => { const d = dA(a), L = sL(full); return { B: [M[0] + L * d[0], M[1] + L * d[1]], a, full }; };
const mouthOf = (s: Sack): V => { const d = dA(s.a), L = sL(s.full); return [s.B[0] - L * d[0], s.B[1] - L * d[1]]; };
const dAng = (a: number, b: number) => ((((b - a) % 360) + 540) % 360) - 180;
const lerpS = (p: Sack, q: Sack, k: number): Sack => ({ B: lerpV(p.B, q.B, k), a: p.a + dAng(p.a, q.a) * k, full: lerp(p.full, q.full, k) });
/** a point on the sack: u from the mouth (0) to the bottom (L), v across (+ = the underside, the side facing the floor) */
const sackPt = (s: Sack, u: number, v: number): V => {
  const d = dA(s.a), M = mouthOf(s);
  let n: V = [-d[1], d[0]];
  if (n[1] < -1e-6) n = [-n[0], -n[1]];
  return [M[0] + d[0] * u + n[0] * v, M[1] + d[1] * u + n[1] * v];
};
const TIP = (f: number) => fromM(POUR_MOUTH, 184 + 5 * (1 - f), f);   // tipped over the rim, bottom up-left
const CHEST = fromM([474, 424], 150, 1);                                // held at the chest, mouth up-right
const LOWER = fromM([486, 440], 158, 0.12);
const LYING: Sack = { B: [548, 693], a: 0, full: 0 };                  // flat on the floor at their feet
const STAND: Sack = { B: [486, 700], a: 91, full: 1 };                 // plumped up full, standing
const LIMP: Sack = { B: [424, 512], a: -96, full: 0.1 };               // empty, hanging from his near hand
const deflate = (a: number, b: number, tt: number) => 1 - 0.9 * sm(a, b, tt);
const fall = (p: Sack, q: Sack, k: number): Sack => { const r = lerpS(p, q, k); return { ...r, B: [r.B[0], lerp(p.B[1], q.B[1], ease.in(k))] }; };

/** months 2-7: puff (plumps up full), grab (hands on the neck), chest, tip at a, pour, lower, drop at their feet */
type Rt = { puff: number; grab: number; chest: number; a: number; b: number; drop: number; land: number; both: boolean };
const RT: Rt[] = POURS.fix.filter((p) => p.a > 100 && p.a < 600).map((p) => {
  const both = p.month >= 4;
  if (p.a === 192) return { puff: 168, grab: 183, chest: 188, a: 192, b: 212, drop: 218, land: 224, both };
  if (p.a === 250) return { puff: 229, grab: 240, chest: 245, a: 250, b: 266, drop: 272, land: 278, both };
  if (p.a === 443) return { puff: 424, grab: 434, chest: 439, a: 443, b: 461, drop: 999, land: 999, both };
  return { puff: p.a - 17, grab: p.a - 10, chest: p.a - 5, a: p.a, b: p.b, drop: p.b + 6, land: p.b + 12, both };
});
const LAST = RT[RT.length - 1]; // MONTH 7: he keeps the empty sack in his hand (frozen) until the drop, then flings it up

const sackAt = (tt: number): Sack => {
  if (tt < -6) return lerpS(CHEST, TIP(1), ease.inOut((tt + 15) / 9));
  if (tt <= 14) return TIP(deflate(-6, 14, tt));
  if (tt < 20) return lerpS(TIP(0.1), LOWER, sm(14, 20, tt));
  if (tt < 27) return fall(LOWER, LYING, (tt - 20) / 7);
  for (const r of RT) {
    if (tt < r.puff) return LYING;
    if (tt < r.grab) return lerpS(LYING, STAND, sm(r.puff, r.puff + 8, tt));
    if (tt < r.chest) return lerpS(STAND, CHEST, sm(r.grab, r.chest, tt));
    if (tt < r.a) return lerpS(CHEST, TIP(1), sm(r.chest, r.a, tt));
    if (tt <= r.b) return TIP(deflate(r.a, r.b, tt));
    if (r === LAST) {
      if (tt < 467) return lerpS(TIP(0.1), LIMP, sm(461, 467, tt));
      if (tt < 481) return LIMP;
      // 481: flung up for joy, tumbles, lands flat at their feet (498)
      const k = clamp((tt - 481) / 17), up = 230 * Math.sin(Math.PI * k) * (1 - 0.3 * k);
      return { B: [lerp(LIMP.B[0], LYING.B[0], k), lerp(LIMP.B[1], LYING.B[1], ease.in(k)) - up], a: LIMP.a + 456 * ease.out(k), full: 0.1 * (1 - k) };
    }
    if (tt < r.drop) return lerpS(TIP(0.1), LOWER, sm(r.b, r.drop, tt));
    if (tt < r.land) return fall(LOWER, LYING, (tt - r.drop) / (r.land - r.drop));
  }
  return LYING;
};

// ================================================================ helpers: world <-> local, hands, gaze
const dirOf = (st: St) => (st.flip ? -1 : 1);
const shWorld = (st: St, s: number): V => { const sh = shOf(st.pose); return [st.x + dirOf(st) * s * sh[0], FLOOR_Y + s * sh[1]]; };
const handLocal = (st: St, s: number, w: V): V => { const sh = shWorld(st, s), d = dirOf(st); return [(w[0] - sh[0]) / (d * s), (w[1] - sh[1]) / s]; };
/** look at a world point: returns the head angle (relative to the torso) */
const lookHead = (st: St, s: number, w: V, gain = 0.6) => {
  const sh = shWorld(st, s), d = dirOf(st), hy = sh[1] - 36 * s;
  const fx = Math.max(30, (w[0] - sh[0]) * d), up = hy - w[1];
  return clamp(-gain * (Math.atan2(up, fx) / D2R) - st.pose.lean, -50, 58);
};
/** weight window: 0 before a, ramps to 1 at b, holds, ramps out from c to 0 at d */
const win = (tt: number, a: number, b: number, c: number, d: number) => (tt <= a || tt >= d ? 0 : tt < b ? ease.inOut((tt - a) / (b - a)) : tt <= c ? 1 : 1 - ease.inOut((tt - c) / (d - c)));
type HT = { w: number; N?: V | null; F?: V | null };
const applyHands = (st: St, s: number, hs: HT[]): St => {
  let p = st.pose;
  for (const h of hs) {
    if (h.w <= 0) continue;
    const j = solveX(p), sh = shOf(p);
    const q: PoseX = { ...p };
    if (h.N) q.hN = lerpV(p.hN, handLocal({ ...st, pose: p }, s, h.N), h.w);
    if (h.F) q.hF = lerpV(p.hF, handLocal({ ...st, pose: p }, s, h.F), h.w);
    // elbow hints: keep each elbow on its current side, nudged down so reaching arms bend naturally
    q.eN = [sh[0] + (j.eN[0] - sh[0]) * 0.6 - 8, sh[1] + (j.eN[1] - sh[1]) * 0.6 + 26];
    q.eF = [sh[0] + (j.eF[0] - sh[0]) * 0.6 - 8, sh[1] + (j.eF[1] - sh[1]) * 0.6 + 26];
    p = q;
  }
  return { ...st, pose: p };
};
const applyLook = (st: St, s: number, w: V | null, k: number, gain?: number): St => {
  if (!w || k <= 0) return st;
  return { ...st, pose: { ...st.pose, head: lerp(st.pose.head, lookHead(st, s, w, gain), k) } };
};
const tiptoe = (p: PoseX, k: number): PoseX => ({ ...p, hip: [p.hip[0], p.hip[1] - 8 * k], fN: [p.fN[0], p.fN[1] - 8 * k], fF: [p.fF[0], p.fF[1] - 8 * k] });
const hop = (p: PoseX, lift: number): PoseX => ({ ...p, hip: [p.hip[0], p.hip[1] - lift], fN: [p.fN[0], p.fN[1] - lift], fF: [p.fF[0], p.fF[1] - lift] });
const hopK = (t: number, t0: number, dur: number, h: number) => h * Math.max(0, Math.sin(Math.PI * clamp((t - t0) / dur)));

// ================================================================ poses (facing +x, local units)
const idle = (seed: number, head = 4) => (t: number): PoseX => {
  const b = breath(t, seed);
  return { hip: [0, -H + 1 + b * 1.3], lean: 2 + b * 0.7, head: head + Math.sin(t * 0.05 + seed) * 2, hN: [8 + b * 1.5, AR - 8], hF: [-6 - b, AR - 8], fN: [14, 0], fF: [-14, 0], elbow: 1 };
};
const chestHold = (seed: number) => (t: number): PoseX => { const b = breath(t, seed, 0.2); return { hip: [-3, -H + 5 + b], lean: -4 + b * 0.5, head: 8, hN: [40, 40], hF: [34, 46], fN: [20, 0], fF: [-22, 0], elbow: 1 }; };
/** arms up, on the toes, pushing the sack up over the rim */
const overhead = (seed: number, lean = 6) => (t: number): PoseX => {
  const e = noise1(t * 0.6, seed) * 1.2;
  return tiptoe({ hip: [-2, -H + 1 + e], lean: lean + e * 0.5, head: -24, hN: [40, -90], hF: [30, -96], fN: [20, 0], fF: [-24, 0], elbow: 1 }, 1);
};
const lowerP = (seed: number) => (t: number): PoseX => ({ ...chestHold(seed)(t), lean: 2, head: 12 });
const shrug = (seed: number) => (t: number): PoseX => {
  const k = Math.sin(t * 0.35 + seed) * 0.5 + 0.5;
  return { hip: [0, -H - 2], lean: -5, head: 10 + 4 * k, hN: [70, -6 - 6 * k], hF: [56, 4 - 6 * k], fN: [16, 0], fF: [-16, 0], elbow: 1 };
};
const reachOut = (seed: number) => (t: number): PoseX => { const b = breath(t, seed, 0.3); return { hip: [4, -H + 6 + b], lean: 8 + b, head: 14, hN: [92, 46], hF: [-10, AR - 10], fN: [26, 0], fF: [-22, 0], elbow: 1 }; };
const crouchM = (t: number): PoseX => { const b = breath(t, 0.4, 0.15); return { hip: [-14, -118 + b * 1.5], lean: 26 + b * 0.6, head: 16, hN: [60, 80], hF: [40, 96], fN: [48, 0], fF: [-44, 0], elbow: 1, kN: [74, -100], kF: [14, -64] }; };
const lungeW = (t: number): PoseX => { const b = breath(t, 1.3, 0.15); return { hip: [20, -H + 22 + b], lean: 26 + b * 0.5, head: 10, hN: [70, 70], hF: [-6, AR - 14], fN: [58, 0], fF: [-30, 0], elbow: 1 }; };
const bendW = (t: number): PoseX => ({ hip: [-8, -H + 34], lean: 44, head: 20 + Math.sin(t * 0.2) * 1, hN: [60, 80], hF: [30, 100], fN: [22, 0], fF: [-24, 0], elbow: 1 });
const squatW = (t: number): PoseX => ({ hip: [-10, -116], lean: 44, head: 18 + Math.sin(t * 0.2), hN: [60, 90], hF: [40, 100], fN: [34, 0], fF: [-30, 0], elbow: 1, kN: [70, -90], kF: [20, -70] });
/** squat to the sack at the feet: upright-ish back so the head stays clear of the counter plate */
const squatSack = (seed: number) => (t: number): PoseX => ({ hip: [-10, -122 + Math.sin(t * 0.3 + seed)], lean: 24, head: 26, hN: [50, 100], hF: [40, 104], fN: [40, 0], fF: [-34, 0], elbow: 1, kN: [70, -104], kF: [18, -74] });
const sipP = (lean: number, head: number, seed: number) => (t: number): PoseX => { const b = breath(t, seed, 0.25); return { hip: [3, -H + 4 + b], lean: lean + b * 0.4, head, hN: [40, 60], hF: [-6, AR - 10], fN: [24, 0], fF: [-18, 0], elbow: 1 }; };
const cheers = (seed: number) => (t: number): PoseX => { const b = breath(t, seed, 0.3); return { hip: [0, -H + b], lean: -2, head: -6 + 3 * Math.sin(t * 0.5), hN: [96, -50 + 8 * Math.sin(t * 0.9)], hF: [-6, AR - 10], fN: [16, 0], fF: [-16, 0], elbow: 1 }; };
const leanIn = (seed: number) => (t: number): PoseX => {
  const e = noise1(t * 0.3, seed) * 0.5;
  return { hip: [6, -H + 10], lean: 12 + e, head: -10 + e, hN: [36, 60], hF: [-4, AR - 12], fN: [30, 0], fF: [-20, 0], elbow: 1 };
};
const joy = (seed: number) => (t: number): PoseX => ({ hip: [0, -H - 2], lean: -8, head: -30 + Math.sin(t * 0.5 + seed) * 2, hN: [44, -136], hF: [20, -140], fN: [16, 0], fF: [-18, 0], elbow: 1 });
const lookUp = (seed: number) => (t: number): PoseX => { const b = breath(t, seed, 0.12); return { hip: [0, -H + 2 + b], lean: -3 + b * 0.6, head: -26, hN: [14, AR - 10], hF: [-8, AR - 10], fN: [16, 0], fF: [-16, 0], elbow: 1 }; };
const hugM = (t: number): PoseX => { const sw = Math.sin(t * 0.07) * 1.5; return { hip: [2 + sw, -H + 3], lean: 8 + sw * 0.5, head: 24, hN: [56, 30], hF: [50, 60], fN: [12, 0], fF: [-20, 0], elbow: 1, eN: [26, -70], eF: [20, -60] }; };
const hugW = (t: number): PoseX => { const sw = Math.sin(t * 0.07 + 0.4) * 1.5; return { hip: [4 + sw, -H + 2], lean: 12 + sw * 0.5, head: 36, hN: [72, -12], hF: [60, 34], fN: [12, 0], fF: [-20, 0], elbow: 1, eN: [34, -100], eF: [24, -84] }; };
/** a small bump of the shoulder into the partner (lean back toward someone behind) */
const bump = (p: (t: number) => PoseX, t0: number) => (t: number): PoseX => { const q = p(t), k = pulse(t, t0, 3, 5); return { ...q, lean: q.lean - 9 * k, hip: [q.hip[0] - 5 * k, q.hip[1]] }; };

// gaits
const G_JOG: Gait = { L: 140, duty: 0.38, lift: 44, bob: 7, run: true, lean: 16, head: -4, arm: 48, bend: 90, drop: 12 };

// ================================================================ MAN
const sighK = (tt: number) => sm(164, 169, tt) * (1 - sm(173, 179, tt));
const menuMan = (t: number): PoseX => { const p = idle(0.8, 30)(t), k = sighK(t); return { ...p, lean: p.lean + 9 * k, head: p.head + 12 * k, hip: [p.hip[0], p.hip[1] + 6 * k] }; };
const MAN: Ph[] = [
  [-999, at(M0, false, chestHold(0.3), SM)],
  [-14, at(M0, false, overhead(1), SM), 8],
  [14, at(M0, false, lowerP(0.3), SM), 5],
  [19, at(M0, false, idle(0.3, 10), SM), 7],
  // 22: turns to watch the TAKEOUT coins fly back to the bag by the door, a helpless reach
  [22, at(M0 - 4, true, reachOut(0.7), SM), 8],
  [42, at(M0, false, idle(0.3, 6), SM), 8],
  // 60: to her: palms up, shrug
  [62, at(M0, false, shrug(0.2), SM), 6],
  [78, at(M0, false, idle(0.3, 4), SM), 6],
  // 84: steps up to the takeout hole and crouches, palm flat on it (104)
  [84, at(MT, false, idle(0.3, 14), SM), 9],
  [94, at(MT, false, crouchM, SM), 9],
  // 154: up; a takeout menu: reads, sighs, crumples, tosses it over his shoulder (176-179)
  [154, at(MT - 22, false, menuMan, SM), 9],
  [176, at(MT - 22, false, (t) => ({ ...idle(0.8, 12)(t), lean: -4 }), SM), 3],
  // 179: squats to the sack (it plumped up full by his feet), lifts it, steps back to the pour spot
  [179, at(MT - 22, false, squatSack(0.2), SM), 5],
  [183, at(M0, false, chestHold(0.5), SM), 5],
  [188, at(M0, false, overhead(2), SM), 4],
  [212, at(M0, false, lowerP(0.5), SM), 5],
  [218, at(M0, false, idle(0.9, 8), SM), 5],
  // 221: she raises the cup to him across the bucket: he raises his hand back, a happy little bounce
  [221, at(M0, false, cheers(0.9), SM), 5],
  [230, at(MI, false, idle(0.6, 6), SM), 8],
];
RT.slice(1).forEach((r, i) => {
  MAN.push([r.grab - 6, at(M0, false, squatSack(i), SM), 6]);
  MAN.push([r.grab, at(M0, false, chestHold(0.5 + i), SM), 5]);
  MAN.push([r.chest, at(M0, false, overhead(3 + i), SM), 5]);
  if (r === LAST) MAN.push([r.b, at(M0, false, leanIn(4), SM), 6]);
  else { MAN.push([r.b, at(M0, false, lowerP(0.5), SM), 5]); MAN.push([r.drop + 1, at(MI, false, idle(0.6 + i, 6), SM), 8]); }
});
MAN.push(
  [480, (t) => ({ x: M0, flip: false, pose: hop(joy(1)(t), hopK(t, 481, 11, 34)) }), 2],
  [493, at(HUG.man, false, idle(1.4, 0), SM), 6],
  [497, at(HUG.man, false, hugM, SM), 8],
  [560, at(MI, false, lookUp(1.5), SM), 12],
  [628, at(M0, false, lookUp(1.6), SM), 12],
);
MAN.sort((a, b) => a[0] - b[0]);

// ================================================================ WOMAN
const WOMAN: Ph[] = [
  [-999, at(W0, false, chestHold(1.7), SW)],
  [-14, at(W0, false, overhead(5, 4), SW), 8],
  [14, at(W0, false, lowerP(1.7), SW), 5],
  [20, at(W0, false, idle(1.7, 10), SW), 7],
  // 28-50: reaches helplessly toward the APPS / "JUST $5" streams
  [28, at(W0 + 4, false, reachOut(1.9), SW), 8],
  [48, at(W0, false, idle(1.7, 4), SW), 8],
  // 60: turns to him, shrug
  [59, at(W0, true, idle(1.7, 6), SW), 5],
  [63, at(W0, true, shrug(0.9), SW), 5],
  // 72-100: hurries round the front of the bucket (nearer the camera) to the right side
  [72, mover(74, 92, W0, 866, G_JOG, false, SW, (u) => 0.7 * u + 0.3 * ease.inOut(u), 0.15, undefined, (t) => -0.4 * sm(75, 80, t) * (1 - sm(88, 92, t))), 4],
  [92, at(WR, true, idle(2.1, 4), SW), 8],
  [108, at(WR, true, lungeW, SW), 7],
  // 155: lets go, turns to the stool, picks up the phone (162), taps CANCEL, puts it back (175), turns, CANCEL patch (178)
  [154, at(WR, true, idle(2.1, 8), SW), 4],
  [157, at(WR, false, bendW, SW), 5],
  [163, at(WR, false, (t) => ({ ...idle(2.2, 24)(t), hN: [40, 50], hF: [34, 56], lean: 6 }), SW), 4],
  [171, at(WR, false, bendW, SW), 4],
  [174, at(WR, true, lungeW, SW), 4],
  [181, at(WR, true, idle(2.3, 6), SW), 6],
  // 204: squats for the coffee cup (212), up with it, sips, raises it to him (second straw); 224 down again: cup (228), SHARE (230)
  [204, at(WR, true, squatW, SW), 7],
  [212, at(WR, true, sipP(4, 14, 2.4), SW), 5],
  [216, at(WR, true, sipP(8, 26, 2.4), SW), 3],
  [220, at(WR, true, (t) => ({ ...sipP(-2, -8, 2.4)(t), hip: [0, -H] }), SW), 3],
  [224, at(WR, true, squatW, SW), 4],
  [232, at(WR, true, idle(2.5, 6), SW), 4],
  // 236-258: hurries back to his side; 260 turns to the bucket; a shoulder bump into him (268)
  [236, mover(238, 254, WR, W0, G_JOG, true, SW, (u) => 0.75 * u + 0.25 * ease.inOut(u), 0.6, undefined, (t) => -0.4 * sm(239, 243, t) * (1 - sm(250, 254, t))), 3],
  [254, at(W0, true, idle(2.6, 6), SW), 4],
  [258, at(W0, false, bump(idle(2.6, 0), 268), SW), 6],
  [273, at(WI, false, idle(2.6, 2), SW), 8],
];
RT.filter((r) => r.both).forEach((r, i) => {
  WOMAN.push([r.grab - 6, at(W0, false, squatSack(3 + i), SW), 6]);
  WOMAN.push([r.grab, at(W0, false, chestHold(2.5 + i), SW), 5]);
  WOMAN.push([r.chest, at(W0, false, overhead(7 + i, 4), SW), 5]);
  if (r === LAST) WOMAN.push([r.b, at(W0, false, leanIn(6), SW), 6]);
  else { WOMAN.push([r.b, at(W0, false, lowerP(2.5), SW), 5]); WOMAN.push([r.drop + 1, at(WI, false, (r.a === 298 ? bump(idle(2.7 + i, 2), 324) : idle(2.7 + i, 2)), SW), 8]); }
});
WOMAN.push(
  [480, (t) => ({ x: W0, flip: false, pose: hop(joy(2)(t), hopK(t, 482, 10, 30)) }), 2],
  [492, at(HUG.woman, true, idle(2.7, 10), SW), 6],
  [497, at(HUG.woman, true, hugW, SW), 8],
  [560, at(WI + 4, false, lookUp(2.8), SW), 12],
  [629, at(W0, false, lookUp(2.9), SW), 12],
);
WOMAN.sort((a, b) => a[0] - b[0]);

// ================================================================ post: hands
const sackHands = (s: Sack, id: FigId, k: number): { N: V; F: V } => {
  const L = sL(s.full), W = sW(s.full);
  // man: from the neck (grab, k = 0) to the bottom end (pour, k = 1); woman: under the belly
  if (id === "man") return {
    N: sackPt(s, lerp(18, L - 26, k), lerp(0.6 * W, 0.92 * W, k)),
    F: sackPt(s, lerp(20, L - 6, k), lerp(-0.6 * W, 0.5 * W, k)),
  };
  return { N: sackPt(s, lerp(0.5 * L, 0.42 * L, k), W * 0.98), F: sackPt(s, lerp(0.66 * L, 0.6 * L, k), W * 0.98) };
};
const jOf = (f: Fig) => figJoints(f);

const manSt = (tt: number): St => {
  const st = play(tt, MAN, SM);
  const hs: HT[] = [];
  const s = sackAt(tt);
  // hook: hands on the sack until 19
  const wHook = win(tt, -99, -98, 17, 22);
  if (wHook > 0) hs.push({ w: wHook, ...sackHands(s, "man", 1) });
  // takeout: palm flat over the hole 97-104 .. 147, then the far hand brings the COOK strip: slap at 152
  const wCover = win(tt, 97, 104, 147, 151);
  if (wCover > 0) hs.push({ w: wCover, N: HOLE_T });
  const pocket: V = [st.x - 26, 560];
  const wTape = win(tt, 139, 143, 155, 160);
  if (wTape > 0) {
    const ready: V = [st.x + 12, 588], k = ease.in(clamp((tt - 146) / 6));
    const press = tt >= 152 ? 2 * pulse(tt, 153, 1, 3) : 0;
    hs.push({ w: wTape, F: tt < 146 ? lerpV(pocket, ready, ease.inOut(clamp((tt - 141) / 5))) : lerpV(ready, [HOLE_T[0] + press, HOLE_T[1]], k) });
  }
  // the menu: both hands hold it in front of the chest (157-171), crumple (171-176), toss over the shoulder (176-179)
  const wMenu = win(tt, 155, 159, 178, 182);
  if (wMenu > 0) {
    const sh = shWorld(st, SM), cr = sm(171, 176, tt), tossK = sm(175, 179, tt);
    const mid: V = [sh[0] + 44, sh[1] + 56 + 6 * sighK(tt)];
    const N: V = tossK > 0 ? lerpV([mid[0] + 4, mid[1]], [sh[0] - 36, sh[1] - 84], tossK) : [mid[0] + lerp(16, 3, cr), mid[1]];
    hs.push({ w: wMenu, N, F: tossK > 0.3 ? null : [mid[0] - lerp(16, 3, cr), mid[1] + 2] });
  }
  // months 2-7
  for (const r of RT) {
    const end = r === LAST ? 481 : r.drop;
    const w = win(tt, r.grab - 5, r.grab, end, end + 5);
    if (w > 0) {
      const sh = sackHands(s, "man", sm(r.grab, r.chest + 2, tt));
      if (r === LAST && tt > 462) hs.push({ w, N: sackPt(s, sL(s.full) - 6, 0) });
      else hs.push({ w, ...sh });
    }
  }
  return applyHands(st, SM, hs);
};

const womanSt = (tt: number): St => {
  const st = play(tt, WOMAN, SW);
  const hs: HT[] = [];
  const s = sackAt(tt);
  const wHook = win(tt, -99, -98, 18, 23);
  if (wHook > 0) hs.push({ w: wHook, ...sackHands(s, "woman", 1) });
  for (const r of RT.filter((q) => q.both)) {
    const end = r === LAST ? 462 : r.drop;
    const w = win(tt, r.grab - 5, r.grab, end, end + 5);
    if (w > 0) hs.push({ w, ...sackHands(s, "woman", sm(r.grab, r.chest + 2, tt)) });
  }
  // apps: palm over the hole 108-114 .. 153
  const wCover = win(tt, 108, 114, 153, 157);
  if (wCover > 0) hs.push({ w: wCover, N: HOLE_A });
  // the phone: near hand to the stool (162), up to the chest, back on the stool (175)
  const wPh = win(tt, 157, 162, 175, 178);
  if (wPh > 0) hs.push({ w: wPh, N: phoneAt(tt, st) });
  const wTap = win(tt, 163, 165, 170.5, 173);
  if (wTap > 0) { const ph = phoneAt(tt, st), tap = pulses(tt, [166, 169.5], 1, 1.5); hs.push({ w: wTap, F: [ph[0] - 4, ph[1] - 8 + 10 * (1 - tap)] }); }
  // CANCEL strip: far hand from the pocket, slap at 178
  const wC = win(tt, 172, 174, 180, 184);
  if (wC > 0) hs.push({ w: wC, F: tapeHand(tt, st, SW, 174, 178, HOLE_A) });
  // the cup: near hand
  const wCup = win(tt, 205, 211, 228, 232);
  if (wCup > 0) hs.push({ w: wCup, N: cupGrip(tt, st) });
  // SHARE strip: far hand, slap at 230
  const wS = win(tt, 223, 225, 232, 236);
  if (wS > 0) hs.push({ w: wS, F: tapeHand(tt, st, SW, 225, 230, HOLE_5) });
  return applyHands(st, SW, hs);
};

const phoneAt = (tt: number, st: St): V => {
  const sh = shWorld(st, SW), chest: V = [sh[0] + 42, sh[1] + 44];
  return lerpV(PHONE, chest, sm(162, 166, tt) * (1 - sm(171, 175, tt)));
};
const tapeHand = (tt: number, st: St, s: number, t0: number, t1: number, hole: V): V => {
  const sh = shWorld(st, s), d = dirOf(st), pocket: V = [st.x - d * 18, FLOOR_Y - 150 * s];
  const ready: V = [sh[0] + d * 40, sh[1] + 40];
  if (tt < t0) return pocket;
  if (tt < t1 - 4) return lerpV(pocket, ready, ease.inOut((tt - t0) / Math.max(1, t1 - 4 - t0)));
  if (tt < t1) return lerpV(ready, hole, ease.in((tt - (t1 - 4)) / 4));
  return [hole[0] - d * 2 * pulse(tt, t1 + 1, 1, 3), hole[1]];
};
/** where her hand holds the cup: floor -> chest -> at her straw -> raised to him -> floor (228) */
const cupGrip = (tt: number, st: St): V => {
  const floor: V = [CUP_FLOOR[0] + 10, CUP_FLOOR[1] - 30];
  const sh = shWorld(st, SW);
  const chest: V = [sh[0] - 40, sh[1] + 40], sip: V = [sh[0] - 34, sh[1] + 6], toast: V = [sh[0] - 84, sh[1] - 34];
  if (tt < 212) return floor;
  if (tt < 216) return lerpV(floor, chest, sm(212, 216, tt));
  if (tt < 220) return lerpV(chest, sip, sm(216, 219, tt));
  if (tt < 224) return lerpV(sip, toast, sm(220, 223, tt));
  if (tt < 228) return lerpV(toast, floor, sm(224, 228, tt));
  return floor;
};

// ================================================================ gaze
type Gz = { k: number; w: V | null; gain?: number };
const gazeMan = (tt: number, jw: ReturnType<typeof figJoints>, s: Sack, menu: V): Gz[] => [
  { k: win(tt, -99, -98, 12, 18), w: POUR_MOUTH, gain: 0.5 },
  { k: win(tt, 20, 26, 36, 42), w: [230, 650] },                 // the coins into the delivery bag
  { k: win(tt, 40, 46, 56, 60), w: [600, 520] },                 // the counter running down
  { k: win(tt, 59, 63, 80, 86), w: jw.head },                    // to her
  { k: win(tt, 92, 100, 118, 122), w: HOLE_T, gain: 0.5 },       // his hole
  { k: win(tt, 118, 123, 134, 139) * 0.9, w: [jw.head[0], jw.head[1] + 14 * pulses(tt, [127, 132], 2, 3)] }, // a nod to her
  { k: win(tt, 139, 143, 152, 156), w: HOLE_T, gain: 0.5 },
  { k: win(tt, 157, 161, 172, 176), w: menu, gain: 0.7 },
  ...RT.map((r) => ({ k: win(tt, r.grab - 6, r.grab - 2, r.grab, r.grab + 3), w: mouthOf(s), gain: 0.6 })),
  ...RT.map((r) => ({ k: win(tt, r.chest, r.a, r.b, r.b + 4), w: POUR_MOUTH, gain: 0.5 })),
  { k: win(tt, 219, 223, 230, 234), w: jw.head, gain: 0.4 },      // her toast across the bucket
  { k: win(tt, 404, 412, 426, 432), w: [600, 430], gain: 0.5 },   // watching the level rise
  { k: win(tt, 461, 466, 479, 481), w: [600, 372], gain: 0.6 },   // the teetering coin
  { k: win(tt, 497, 503, 556, 562), w: jw.head, gain: 0.3 },
  { k: win(tt, 562, 574, 999, 1000), w: [850, 190], gain: 0.55 }, // the lit house
];
const gazeWoman = (tt: number, jm: ReturnType<typeof figJoints>, s: Sack): Gz[] => [
  { k: win(tt, -99, -98, 12, 18), w: POUR_MOUTH, gain: 0.5 },
  { k: win(tt, 24, 30, 46, 52), w: [800, 600] },                   // the coins into the phone / the cup
  { k: win(tt, 48, 52, 58, 62), w: [600, 520] },
  { k: win(tt, 60, 63, 72, 76), w: jm.head },
  { k: win(tt, 104, 110, 124, 128), w: HOLE_A, gain: 0.5 },
  { k: win(tt, 124, 128, 138, 143), w: [jm.head[0], jm.head[1] + 30 + 12 * pulses(tt, [130, 135], 2, 3)] }, // nods back to him
  { k: win(tt, 157, 160, 175, 177), w: PHONE, gain: 0.55 },
  { k: win(tt, 175, 177, 180, 183), w: HOLE_A, gain: 0.5 },
  { k: win(tt, 183, 188, 202, 206), w: mouthOf(s), gain: 0.45 },
  { k: win(tt, 205, 208, 213, 216), w: CUP_FLOOR, gain: 0.55 },
  { k: win(tt, 220, 222, 225, 227), w: jm.head, gain: 0.4 },
  { k: win(tt, 225, 227, 231, 235), w: HOLE_5, gain: 0.55 },
  ...RT.filter((r) => r.both).map((r) => ({ k: win(tt, r.grab - 6, r.grab - 2, r.grab, r.grab + 3), w: mouthOf(s), gain: 0.6 })),
  ...RT.map((r) => ({ k: win(tt, r.chest, r.a + 2, r.b, r.b + 5) * 0.85, w: POUR_MOUTH, gain: 0.45 })),
  { k: win(tt, 404, 412, 426, 432), w: [600, 430], gain: 0.5 },
  { k: win(tt, 461, 466, 479, 481), w: [600, 372], gain: 0.6 },
  { k: win(tt, 562, 574, 999, 1000), w: [850, 190], gain: 0.55 },
];
const applyGaze = (st: St, s: number, gz: Gz[]) => gz.reduce((a, g) => applyLook(a, s, g.w, g.k, g.gain), st);

// ================================================================ figures
type Both = { man: Fig; woman: Fig };
const cache = new Map<number, Both>();
/** first pass: bodies + hands, no partner-dependent touches (for gaze targets / partner positions) */
const rawAt = (tt: number): { m: St; w: St; fm: Fig; fw: Fig } => {
  const m = manSt(tt), w = womanSt(tt);
  return { m, w, fm: finalize("man", m, 0, 0), fw: finalize("woman", w, 0, 1) };
};
const bothAt = (tt: number): Both => {
  const key = Math.round(tt * 100);
  const hit = cache.get(key);
  if (hit) return hit;
  const r = rawAt(tt), s = sackAt(tt);
  let m = r.m, w = r.w;
  m = holdAndHug(tt, m, w, "man");
  w = holdAndHug(tt, w, r.m, "woman");
  // the menu gaze needs his own hands: resolve with the first-pass figure
  const jm0 = jOf(r.fm);
  m = applyGaze(m, SM, gazeMan(tt, jOf(r.fw), s, lerpV(jm0.handN, jm0.handF, 0.5)));
  w = applyGaze(w, SW, gazeWoman(tt, jOf(r.fm), s));
  const out = { man: finalize("man", m, 0, 0), woman: finalize("woman", w, 0, 1) };
  if (cache.size > 4000) cache.clear();
  cache.set(key, out);
  return out;
};
/** shared contact between the two: hands held (406-428, 463-480), the arm around her (562+) */
const holdAndHug = (tt: number, st: St, other: St, id: FigId): St => {
  const s = SCALE[id], so = SCALE[id === "man" ? "woman" : "man"];
  const shA = shWorld(st, s), shB = shWorld(other, so);
  const hs: HT[] = [];
  const link: V = [(shA[0] + shB[0]) / 2, Math.max(shA[1], shB[1]) + 100];
  const wHold = Math.max(win(tt, 406, 412, 426, 430), win(tt, 463, 468, 479, 480.5));
  if (wHold > 0) hs.push(id === "man" ? { w: wHold, F: link } : { w: wHold, N: link });
  if (id === "man") {
    const wArm = win(tt, 564, 574, 999, 1000); // his near arm round her shoulders
    if (wArm > 0) hs.push({ w: wArm, N: [shB[0] + 18, shB[1] + 8] });
  } else {
    const wArm = win(tt, 566, 576, 999, 1000); // her far hand on his back
    if (wArm > 0) hs.push({ w: wArm, F: [shB[0] - 4, shB[1] + 64] });
    const lean = win(tt, 572, 584, 999, 1000); // her head on his shoulder
    if (lean > 0) st = { ...st, pose: { ...st.pose, head: lerp(st.pose.head, -34, lean), lean: st.pose.lean - 5 * lean } };
  }
  return applyHands(st, s, hs);
};

const figsLoop = (tt: number): Fig[] => {
  const a = bothAt(tt), b = bothAt(tt - 1.5);
  return [{ ...a.man, vx: (a.man.x - b.man.x) / 1.5 }, { ...a.woman, vx: (a.woman.x - b.woman.x) / 1.5 }];
};
export const fixFigs = (t: number): Fig[] => figsLoop(loopT(t));
export const fixSweat = (_t: number): Drop[] => [];

// ================================================================ held props
const BURLAP = "#b88c58", BURLAP_DK = "#7a5530", BURLAP_LT = "#d9b27c", TAPE = "#efe4c2", TAPE_DK = "#b7a77c";
const P2 = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;

const SackShape: React.FC<{ s: Sack }> = ({ s }) => {
  const L = sL(s.full), W = sW(s.full);
  const pt = (u: number, v: number) => sackPt(s, u, v);
  // outline: mouth ruffle -> tied neck -> belly -> round bottom -> back
  const nW = 0.32 * W + 4, mW = 0.52 * W + 6;
  const d = [
    `M${P2(pt(0, -mW))}`,
    `Q${P2(pt(6, -nW * 0.8))} ${P2(pt(14, -nW))}`,
    `C${P2(pt(28, -W * 1.02))} ${P2(pt(0.55 * L, -W * 1.08))} ${P2(pt(0.8 * L, -W * 0.96))}`,
    `Q${P2(pt(L + 2, -W * 0.7))} ${P2(pt(L, 0))}`,
    `Q${P2(pt(L + 2, W * 0.7))} ${P2(pt(0.8 * L, W * 0.98))}`,
    `C${P2(pt(0.55 * L, W * 1.1))} ${P2(pt(28, W * 1.02))} ${P2(pt(14, nW))}`,
    `Q${P2(pt(6, nW * 0.8))} ${P2(pt(0, mW))}`,
    `Q${P2(pt(-4, mW * 0.3))} ${P2(pt(-1, 0))} Q${P2(pt(-4, -mW * 0.3))} ${P2(pt(0, -mW))} Z`,
  ].join(" ");
  const c = pt(0.58 * L, 0);
  let ang = ((s.a % 360) + 360) % 360; if (ang > 180) ang -= 360; // -180..180 (axis mouth->bottom)
  let ta = ang; if (ta > 90) ta -= 180; if (ta < -90) ta += 180;   // upright text along the axis
  ta = ta * clamp(1 - (Math.abs(ta) - 30) / 30);                  // a standing sack: horizontal across the belly
  const sq = clamp(W / 40, 0.3, 1);
  return (
    <g>
      <path d={d} fill={BURLAP} stroke={BURLAP_DK} strokeWidth={2.6} strokeLinejoin="round" />
      {/* belly shading + burlap weave */}
      <path d={`M${P2(pt(20, W * 0.7))} Q${P2(pt(0.6 * L, W * 1.0))} ${P2(pt(L - 6, W * 0.3))}`} fill="none" stroke={BURLAP_DK} strokeWidth={5} opacity={0.35} strokeLinecap="round" />
      <path d={`M${P2(pt(22, -W * 0.55))} Q${P2(pt(0.5 * L, -W * 0.85))} ${P2(pt(0.8 * L, -W * 0.6))}`} fill="none" stroke={BURLAP_LT} strokeWidth={3} opacity={0.6} strokeLinecap="round" />
      {/* the cord round the neck */}
      <path d={`M${P2(pt(13, -nW - 2))} L${P2(pt(15, nW + 2))}`} stroke="#3a2612" strokeWidth={4} strokeLinecap="round" />
      <path d={`M${P2(pt(15, nW + 1))} q4 8 -2 14`} fill="none" stroke="#3a2612" strokeWidth={2.4} strokeLinecap="round" />
      {/* printed label */}
      {s.full > 0.06 && (
        <g transform={`translate(${P2(c)}) rotate(${ta.toFixed(1)}) scale(1 ${sq.toFixed(3)})`} opacity={clamp(0.35 + s.full)}>
          <rect x={-40} y={-21} width={80} height={42} rx={4} fill="#f1e2bf" opacity={0.85} />
          <text x={0} y={-5} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={14} fill="#3b2410" letterSpacing={0.5}>{SACK_LABEL.salary.split(" ")[0]}</text>
          <text x={0} y={15} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={19} fill="#3b2410">{SACK_LABEL.salary.split(" ")[1]}</text>
        </g>
      )}
    </g>
  );
};

const TapeStrip: React.FC<{ at: V; rot: number; word: string }> = ({ at: p, rot, word }) => (
  <g transform={`translate(${P2(p)}) rotate(${rot.toFixed(1)})`}>
    <path d="M-30 -10 L30 -10 L27 -6 L31 -2 L27 2 L31 6 L30 10 L-30 10 L-27 6 L-31 2 L-27 -2 L-31 -6 Z" fill={TAPE} stroke={TAPE_DK} strokeWidth={1.4} />
    <text x={0} y={4.5} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={12} fill="#3b3326">{word}</text>
  </g>
);

const Menu: React.FC<{ at: V; crumple: number; rot: number }> = ({ at: p, crumple, rot }) => {
  const k = crumple, w = lerp(40, 20, k), h = lerp(52, 20, k);
  if (k > 0.85) {
    return (
      <g transform={`translate(${P2(p)}) rotate(${rot.toFixed(0)})`}>
        <circle r={11} fill="#ece8de" stroke="#9c978c" strokeWidth={1.5} />
        <path d="M-7 -3 L-1 1 L5 -5 M-5 5 L1 2 L7 6 M-2 -8 L0 -2" stroke="#9c978c" strokeWidth={1.2} fill="none" />
      </g>
    );
  }
  return (
    <g transform={`translate(${P2(p)}) rotate(${rot.toFixed(0)})`}>
      <path d={`M${-w / 2} ${-h / 2} L${w / 2} ${-h / 2 + 3 * k} L${w / 2 - 3 * k} ${h / 2} L${-w / 2 + 2 * k} ${h / 2 - 2 * k} Z`} fill="#f4f1ea" stroke="#a8a294" strokeWidth={1.4} />
      <rect x={-w / 2 + 3} y={-h / 2 + 3} width={w - 6} height={h * 0.18} fill={RED} opacity={0.85 * (1 - k)} />
      {[0.38, 0.52, 0.66, 0.8].map((f, i) => (
        <path key={i} d={`M${-w / 2 + 5} ${-h / 2 + h * f} L${w / 2 - 5 - (i % 2) * 6} ${-h / 2 + h * f}`} stroke="#8d887c" strokeWidth={1.6} opacity={1 - k} />
      ))}
    </g>
  );
};

const Phone: React.FC<{ at: V; rot: number; x: number }> = ({ at: p, rot, x }) => (
  <g transform={`translate(${P2(p)}) rotate(${rot.toFixed(1)})`}>
    <rect x={-12} y={-21} width={24} height={42} rx={4} fill="#1b1d22" stroke="#4a4d55" strokeWidth={1.4} />
    <rect x={-9.5} y={-17} width={19} height={33} rx={2} fill="#2f6fd0" />
    {x > 0 && (
      <g opacity={x}>
        <circle cx={0} cy={0} r={8} fill={RED} />
        <path d="M-3.5 -3.5 L3.5 3.5 M3.5 -3.5 L-3.5 3.5" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" />
      </g>
    )}
  </g>
);

/** takeaway cup, (x, yb) = bottom centre; two straws from the lid to the given tips */
const Cup: React.FC<{ x: number; yb: number; tips: [V, V] }> = ({ x, yb, tips }) => {
  const h = PROPS.cup.h, top = yb - h;
  return (
    <g>
      {tips.map((tp, i) => (
        <path key={i} d={`M${(x + (i ? 5 : -5)).toFixed(1)} ${(top + 2).toFixed(1)} L${P2(tp)}`} stroke={i ? "#f4f1ea" : "#ffcf5a"} strokeWidth={4} strokeLinecap="round" />
      ))}
      <path d={`M${x - 15} ${top + 6} L${x + 15} ${top + 6} L${x + 11} ${yb} L${x - 11} ${yb} Z`} fill="#f4f1ea" stroke="#8d887c" strokeWidth={1.5} />
      <path d={`M${x - 13.6} ${top + 16} L${x + 13.6} ${top + 16} L${x + 12.4} ${top + 30} L${x - 12.4} ${top + 30} Z`} fill="#9a6a3a" />
      <rect x={x - 17} y={top} width={34} height={7} rx={3} fill="#e2ddd2" stroke="#8d887c" strokeWidth={1.4} />
    </g>
  );
};

export const FixHeld: React.FC<{ t: number }> = ({ t }) => {
  const tt = loopT(t);
  const { man, woman } = bothAt(tt);
  const jm = figJoints(man), jw = figJoints(woman);
  const s = sackAt(tt);
  const out: React.ReactNode[] = [];
  out.push(<SackShape key="sack" s={s} />);
  // tape strips (before each slap): the patch itself is drawn by the world from PLUG
  const strip = (hand: V, word: string, k: string, rot: number) => out.push(<TapeStrip key={k} at={hand} rot={rot} word={word} />);
  if (tt >= 142 && tt < PLUG.fix.takeout) strip(jm.handF, TAPE_WORD.takeout!, "tc", -12 + 10 * sm(146, 152, tt));
  if (tt >= 174 && tt < PLUG.fix.apps) strip(jw.handF, TAPE_WORD.apps!, "ta", 12 - 10 * sm(174, 178, tt));
  if (tt >= 224 && tt < PLUG.fix.just5) strip(jw.handF, TAPE_WORD.just5!, "ts", 10 - 8 * sm(225, 230, tt));
  // the menu
  if (tt >= 157 && tt < 212) {
    const cr = sm(171, 176, tt);
    if (tt < 179) {
      const p = lerpV(jm.handN, jm.handF, 0.5);
      out.push(<Menu key="menu" at={tt >= 175 ? jm.handN : [p[0], p[1] - 14 * (1 - cr)]} crumple={cr} rot={-6 + 30 * cr} />);
    } else {
      // tossed back over his shoulder: arc toward the takeout bag, lands, a little roll, fades
      const j0 = figJoints(figsLoop(179)[0]).handN;
      const k = clamp((tt - 179) / 13), land: V = [262, FLOOR_Y - 11];
      const x = lerp(j0[0], land[0], k), y = lerp(j0[1], land[1], ease.in(k)) - 70 * Math.sin(Math.PI * k);
      const roll = tt > 192 ? -12 * ease.out(clamp((tt - 192) / 8)) : 0;
      const op = 1 - clamp((tt - 200) / 12);
      out.push(<g key="ball" opacity={op}><Menu at={[x + roll, y]} crumple={1} rot={-tt * 9} /></g>);
    }
  }
  // the phone in her hand
  if (tt >= PHONE_HELD[0] && tt < PHONE_HELD[1]) {
    const x = sm(169, 171, tt);
    out.push(<Phone key="ph" at={[jw.handN[0] - 4, jw.handN[1] - 12]} rot={-16} x={x} />);
  }
  // the coffee cup, two straws: [CUP_PICK, CUP_DOWN). Her straw to her mouth while she sips; then raised to him, the 2nd straw his
  if (tt >= CUP_PICK && tt < CUP_DOWN) {
    const g = jw.handN, k = sm(224, 228, tt);
    const x = lerp(g[0] - 8, CUP_FLOOR[0], k), yb = lerp(g[1] + 30, CUP_FLOOR[1], k);
    const top = yb - PROPS.cup.h;
    const sipK = win(tt, 216, 219, 220, 222);
    const offer = win(tt, 220, 223, 224, 226);
    const tipW: V = [jw.head[0] - jw.headR * 0.8, jw.head[1] + jw.headR * 0.7];
    const restA: V = [x - 18, top - 30], restB: V = [x + 10, top - 34];
    const towardHim: V = [x - 34, top - 18];
    out.push(<Cup key="cup" x={x} yb={yb} tips={[lerpV(restA, towardHim, offer), lerpV(restB, tipW, sipK)]} />);
  }
  return <g>{out}</g>;
};
