// WHO FALLS FIRST?  CAST-RIGHT v4 (agent CAST-RIGHT). The right team faces LEFT (toward the chasm, flip:true) and pulls toward +x.
//   OVERTHINKING (FRONT, by the edge): pulls with both hands, the clipboard tucked under his arm. 305 takes one hand off, raises the
//                 clipboard ("WAIT. LET ME PLAN."), studies it, sketches, measures with his thumb, then writes in bursts for the rest of
//                 the film with one hand on the rope. 866-878 dragged forward (eyes on the board) off the edge; falls, pages fluttering.
//   TALENT (middle, 1.13x bigger): 0-92 drags the whole left team alone, relaxed ("TOO EASY."); 92-200 big two-handed yanks; from ~200
//                 COCKY: one hand on the rope, the other on his hip / inspecting his nails (300-372, 560-604) / a yawn (392-430); 648-692 the
//                 one-handed show-off yank at 665 ("WATCH THIS."); 714-816 laughing at them. DROP: "WHAT?!" (816), both hands at 820,
//                 heaves 826-832 and 849-856, loses 858-872, dragged to the lip 872-905 (heels ploughing), lets go at 905, kneels in disbelief.
//   EXCUSES (BACK): 222-262 one hand off, wipes it on his shirt, points at the rope ("THE ROPE IS WET!"); 264-300 points at his shoe,
//                 lifts it ("MY SHOES ARE BAD!"); then pulls with ONE hand, the other on his hip / gesturing. 822-858 dragged from the
//                 back past TALENT, leaning back, heels ploughing, pointing and blaming ("IT'S NOT MY FAULT!"); falls.
// Every frame is a pure function of t. Local poses face +x (toward the chasm); flip:true mirrors them to face -x.
import React from "react";
import { V, clamp, hash, lerp, lerpV } from "../../kit/core";
import { BONE } from "../../kit/hero";
import { Drop, Fig, Gait, H, PoseX, SCALE, figJoints, finalize, fr, gait, mixX, shOf, trem, withHints } from "./rig";
import { FILM, HOME_X, INK, LOOP_AT, RIGHT_EDGE, ROPE_Y, SANS, TOP_Y, WHITE, lin, ropeShift, sm } from "./tl";
import type { Actor, Grip } from "./cast";

const S = SCALE.man;
const AR = BONE.uArm + BONE.fArm;
const D2 = Math.PI / 180;
const T = (t: number) => (t >= LOOP_AT ? t - FILM : t);
const smo = (u: number) => { u = clamp(u); return u * u * (3 - 2 * u); };
const eOut = (u: number) => 1 - Math.pow(1 - clamp(u), 3);
/** 0 -> 1 over [a, a+ra], back to 0 over [b-rb, b] */
const win = (t: number, a: number, b: number, ra: number, rb: number) => sm(a, a + ra, t) * (1 - sm(b - rb, b, t));
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const P = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;

const OT_X = HOME_X.overthinking, TA_X = HOME_X.talent, EX_X = HOME_X.excuses + 40; // EXCUSES' gestures need room behind TALENT
const RELEASE_Y = 1180;       // a falling holder lets go of the rope once his hip is this deep
const hideOp = (hipY: number) => 1 - clamp((hipY - 2250) / 150);

// ---------------------------------------------------------------- integrals of the tug (pure, cached tables)
const T0 = -60, T1 = LOOP_AT - 1, DT = 0.25;
const rs = (tt: number) => ropeShift(clamp(tt, T0, T1));
const mkTable = (rate: (t: number) => number) => {
  let a: Float64Array | null = null;
  const n = Math.ceil((T1 - T0) / DT) + 1;
  return (t: number) => {
    if (!a) { a = new Float64Array(n); let acc = 0; for (let i = 1; i < n; i++) { acc += rate(T0 + (i - 0.5) * DT) * DT; a[i] = acc; } }
    const u = (clamp(t, T0, T1) - T0) / DT, i = Math.min(n - 2, Math.floor(u)), f = u - i;
    return a[i] + (a[i + 1] - a[i]) * f;
  };
};
/** per-frame memo (the rope layer calls the grips ~30x per frame) */
const memo = <R,>(fn: (t: number) => R) => { const m = new Map<number, R>(); return (t: number): R => { let r = m.get(t); if (r === undefined) { r = fn(t); if (m.size > 300) m.clear(); m.set(t, r); } return r; }; };
const vR = (t: number) => (rs(t + 0.25) - rs(t - 0.25)) / 0.5;      // rope velocity px/frame (+ = toward the right team)
const Pc = mkTable((t) => Math.max(0, vR(t)));                     // ground won (feet step back)
const Nc = mkTable((t) => Math.max(0, -vR(t)));                    // ground lost (feet plough toward the edge)
const otPh = mkTable(() => 1 / 44);
const exPh = mkTable(() => 1 / 36);
/** OVERTHINKING writes in bursts once the board is in his hand */
const writing = (t: number) => Math.max(win(t, 336, 350, 3, 3), win(t, 366, 430, 6, 8), win(t, 468, 540, 8, 8), win(t, 596, 630, 8, 6), win(t, 700, 806, 8, 6), win(t, 812, 900, 3, 4));
const wrCum = mkTable((t) => writing(t));

/** stepped feet: when the team gains ground the feet STEP back alternately; when it loses, both feet slide (plough) */
const STRIDE = 38;
type Foot = { x: number; lift: number };
const feetWorld = (home: number, offs: [number, number], tt: number): Foot[] => {
  const p = Pc(tt), n = Nc(tt);
  return offs.map((off, i) => {
    const u = p / STRIDE + (i === 0 ? 0 : 0.5), k = Math.floor(u), f = u - k, e = smo((f - 0.45) / 0.55);
    return { x: home + off + STRIDE * (k + e) - n, lift: e > 0 && e < 1 ? Math.sin(Math.PI * e) * 13 : 0 };
  });
};
const toLocalX = (wx: number, x: number) => (wx - x) / (-S); // flip:true
const toWorld = (f: Fig, p: V): V => { const d = f.flip ? -1 : 1, c = Math.cos(f.rot * D2), s = Math.sin(f.rot * D2); return [f.x + d * f.s * (p[0] * c - p[1] * s), f.y + f.s * (p[0] * s + p[1] * c)]; };
/** a yank cycle: re-reach forward (slow), throw back (fast), hold */
const yk = (p: number) => (p < 0.42 ? lerp(0.55, -0.7, smo(p / 0.42)) : p < 0.56 ? lerp(-0.7, 1, eOut((p - 0.42) / 0.14)) : lerp(1, 0.55, smo((p - 0.56) / 0.44)));
/** a hand straight out toward the rope: [x, y] relative to the shoulder with the hand at world height ry */
const ropeHand = (f: Fig, ry: number, slack: number, back = 0): V => {
  const sh = shOf(f.pose), ly = (ry - f.y) / f.s, dy = ly - sh[1];
  const r = AR * slack, hx = Math.sqrt(Math.max(0, r * r - dy * dy));
  return [hx - back, Math.min(dy, r)];
};
const setHands = (f: Fig, hN: V, hF: V): Fig => ({ ...f, pose: { ...f.pose, hN, hF } });
/** place a manual fig so its hip lands on a world point */
const placeHip = (f: Fig, hip: V): Fig => { const j = figJoints({ ...f, x: 0, y: 0 }); return { ...f, x: hip[0] - j.hip[0], y: hip[1] - j.hip[1] }; };
/** a standing fig without terrain snapping (a foot that steps out over the void must not pull the hip down into the chasm) */
const flat = (x: number, pose: PoseX, strain: number, z: number): Fig => ({ id: "man", x, y: TOP_Y, s: S, pose, flip: true, rot: 0, op: 1, strain, vx: 0, z });
/** dragged across the rock: x0 (at a) -> the edge (at b), accelerating; past b it keeps drifting out over the chasm */
const dragX = (tt: number, a: number, b: number, x0: number, xe: number, pw: number) => {
  if (tt <= a) return x0;
  const u = (tt - a) / (b - a);
  if (u <= 1) return lerp(x0, xe, u ** pw);
  const v0 = (pw * (x0 - xe)) / (b - a), k = 10;
  return xe - v0 * k * (1 - Math.exp(-(tt - b) / k));
};

type PullO = { y: number; crouch: number; tr: number; seed: number; tt: number; lean0: number; hx0: number; hy0: number; head: number };
const pullPose = (feet: Foot[], x: number, o: PullO, sc = 1): PoseX => ({
  hip: [o.hx0 - 12 * o.y + trem(o.tt, o.tr, o.seed), -H + o.hy0 + 7 * o.y + o.crouch + trem(o.tt, o.tr * 0.6, o.seed + 2)],
  lean: o.lean0 - 9 * o.y + trem(o.tt, o.tr * 0.8, o.seed + 4),
  head: o.head + 7 * o.y,
  hN: [60, 90], hF: [40, 96],
  fN: [toLocalX(feet[0].x, x) / sc, -feet[0].lift / (S * sc)], fF: [toLocalX(feet[1].x, x) / sc, -feet[1].lift / (S * sc)], elbow: 1,
});

// ================================================================ TALENT (middle): big and strong; easy at first, then cocky; the drop catches him out
type TaS = { f: Fig; hands: V[]; holding: boolean; strain: number };
const TA_SC = 1.13, TA_REL = 905;
const taPh = mkTable((t) => (t < 200 ? 1 / 32 : t < 816 ? 1 / 44 : 1 / 26));
/** the struggle after the drop: + = he heaves (throws back), - = the rope rips him forward */
const TA_STR: [number, number][] = [[816, -1.5], [820, -1.2], [826, -0.5], [832, 1.7], [836, 1.2], [846, -0.9], [849, -0.5], [856, 1.6], [860, 1.0], [872, -1.0], [905, -1.3]];
const taKneel = (tt: number): PoseX => {
  // kneeling at the lip in disbelief: open hands in front of him, staring at them, a slow head shake
  const b = Math.sin(tt * 0.15), e = 1 - sm(912, 990, tt) * 0.6, shake = Math.sin(tt * 0.13) * 6 * sm(926, 950, tt);
  return { hip: [-4, -100 + b * 2.2 * e], lean: 18 + b * 2.5 * e, head: 34 + b * 2 * e + shake, hN: [66, 62], hF: [56, 70],
    fN: [-62, -6], fF: [-76, -6], kN: [28, -10], kF: [14, -10], elbow: 1 };
};
const taX = (tt: number) => TA_X + rs(Math.min(tt, TA_REL)) - 150 * sm(872, 905, tt);
const taAt = memo((tt: number): TaS => {
  const tH = Math.min(tt, TA_REL);
  const extra = -150 * sm(872, 905, tt);                    // the left wins: dragged to the very lip
  const x = taX(tt);
  const feet = feetWorld(TA_X, [-S * TA_SC * 40, S * TA_SC * 46], tH).map((q) => ({ x: q.x + extra, lift: q.lift }));
  const one = win(tt, 198, 821, 8, 3);                      // cocky: the near hand off the rope
  const A = lerp(lerp(1.25, 0.9, sm(80, 110, tt)), 0.45, one);
  let y = A * yk(fr(taPh(tt)));
  // "WATCH THIS.": the show-off one-handed yank at 665
  const wB = sm(648, 653, tt) * (1 - sm(680, 692, tt));
  const yB = tt < 661 ? lerp(0.3, -1.4, smo((tt - 652) / 9)) : tt < 666 ? lerp(-1.4, 2.3, eOut((tt - 661) / 5)) : lerp(2.3, 0.5, smo((tt - 666) / 16));
  y = lerp(y, yB, wB);
  const gloat = win(tt, 714, 816, 12, 2);                   // relaxed, laughing at them
  y = lerp(y, 0.15, gloat);
  const str = sm(814, 818, tt) * (1 - sm(903, 909, tt));
  y = lerp(y, lin(TA_STR, tt), str);
  const nails = win(tt, 300, 372, 10, 10) + win(tt, 560, 604, 10, 10), yawn = win(tt, 392, 430, 10, 12);
  const laugh = gloat * Math.abs(Math.sin(tt * 0.42));
  const lose = sm(858, 872, tt) * str;
  const pull = pullPose(feet, x, {
    y, crouch: 34 * (1 - one) * (1 - str) + 14 * one + 40 * str - 8 * gloat - 8 * laugh, tr: 0.4 + str * (2.5 + 3 * lose), seed: 71, tt,
    lean0: lerp(lerp(-22, -12, one), -6, gloat) - 10 * str, hx0: lerp(-30, -18, one) - 10 * str, hy0: 44,
    head: -6 + 20 * nails - 10 * yawn - 26 * gloat - 6 * laugh + 20 * str * (1 - win(tt, 814, 830, 1, 6)) - 18 * win(tt, 814, 830, 1, 6),
  }, TA_SC);
  const kn = sm(906, 916, tt);
  const pose = kn > 0 ? mixX(withHints(pull), taKneel(tt), kn) : pull;
  let f = finalize("man", { x, pose, flip: true }, 0, 4);
  f = { ...f, s: f.s * TA_SC, strain: 0.25 + 0.75 * str };
  // F: always on the rope (the front fist while the near hand is off). N: on the rope, or cocky
  const ry = ROPE_Y + 2 + trem(tt, 2.5 * lose, 73);
  const tF = add(ropeHand(f, ry + 2, 0.93, 34 * (1 - one)), [trem(tt * 1.7, 3 * lose, 75), trem(tt * 1.7, 4 * lose, 77)]);
  let tN: V = add(ropeHand(f, ry, 0.97), [trem(tt * 1.7, 3 * lose, 79), trem(tt * 1.7, 4 * lose, 81)]);
  const onHip: V = [-2, 98];
  let cocky: V = onHip;
  cocky = lerpV(cocky, [44, -4 + Math.sin(tt * 0.2) * 3], nails);                        // inspects his nails
  cocky = lerpV(cocky, [22, -134], yawn);                                                // a big yawn, arm stretched up
  cocky = lerpV(cocky, [30, -132], win(tt, 662, 694, 2, 14));                            // the show-off flourish: free arm thrown up high
  cocky = lerpV(cocky, [26, 66 + Math.sin(tt * 0.84) * 4], gloat);                       // hand on his belly, laughing
  cocky = lerpV(cocky, [50, -96], win(tt, 814, 822, 1, 3));                              // "WHAT?!": the hand flies up
  tN = lerpV(tN, cocky, one);
  const rel = sm(TA_REL - 1, TA_REL + 7, tt);
  if (rel > 0) {
    const kp = taKneel(tt), fling: V = [10 * Math.sin(Math.PI * rel), -26 * Math.sin(Math.PI * rel)];
    f = setHands(f, add(lerpV(tN, kp.hN, rel), fling), add(lerpV(tF, kp.hF, rel), fling));
  } else f = setHands(f, tN, tF);
  const j = figJoints(f);
  return { f, hands: one < 0.5 ? [j.handN, j.handF] : [j.handF], holding: tt < TA_REL, strain: str };
});

// ================================================================ OVERTHINKING (front, by the edge)
type OtS = { f: Fig; hands: V[]; holding: boolean; board: V; boardRot: number; boardSc: number; pen: number; thumb: number; op: number };
const G_STUMBLE: Gait = { L: 62, duty: 0.42, lift: 26, bob: 5, run: true, lean: 18, head: 34, arm: 0, bend: 0, drop: 16 };
const OT_DRAG0 = 866, OT_EDGE = 878;
const OT_FEET: [number, number] = [-S * 30, S * 30];
const otX = (tt: number) => dragX(tt, OT_DRAG0, OT_EDGE, OT_X + rs(Math.min(tt, OT_DRAG0)), RIGHT_EDGE + 4, 1.35);
const otStand = (tt: number, x: number): PoseX => {
  const feet = feetWorld(OT_X, OT_FEET, Math.min(tt, OT_DRAG0));
  const two = 1 - sm(305, 311, tt);                         // both hands pulling before his beat
  const y = (0.35 + 0.25 * two) * yk(fr(otPh(tt)));
  const look = sm(309, 318, tt);                            // from now on his eyes are on the plan
  const face = win(tt, 309, 336, 8, 6);
  return pullPose(feet, x, { y, crouch: 6 * two, tr: 0.3, seed: 41, tt, lean0: -7 - 5 * two + 4 * face, hx0: -10, hy0: 16, head: lerp(10, 26, look) - 26 * face });
};
const otDrag = (tt: number, x: number): PoseX => {
  const g = gait((otX(OT_DRAG0) - x) / (S * G_STUMBLE.L / G_STUMBLE.duty) + 0.15, G_STUMBLE);
  return { ...g, lean: 16 + Math.sin(tt * 0.9) * 3, head: 34 };
};
const otFall = (tt: number): PoseX => {
  const c = Math.sin((tt - OT_EDGE) * 0.35);
  return { hip: [0, -H], lean: 6, head: 30, hN: [30, 60], hF: [36, 44], fN: [30 + 20 * c, -10 - 14 * c], fF: [-26 - 16 * c, -30 + 10 * c], elbow: 1 };
};
const otAt = memo((tt: number): OtS => {
  const x = otX(tt);
  const dg = sm(OT_DRAG0, OT_DRAG0 + 7, tt);
  let pose = otStand(tt, x);
  if (dg > 0) pose = mixX(withHints(pose), withHints(otDrag(tt, x)), dg);
  const falling = tt > OT_EDGE;
  let f: Fig;
  if (!falling) f = tt < OT_DRAG0 ? finalize("man", { x, pose, flip: true, strain: 0.15 }, 0, 3) : flat(x, pose, 0.15 + 0.4 * dg, 3);
  else {
    const xe = otX(OT_EDGE), f0 = flat(xe, withHints(otDrag(OT_EDGE, xe)), 0.55, 3);
    const h0 = figJoints(f0).hip, dt = tt - OT_EDGE;
    const fp = mixX(withHints(f0.pose), otFall(tt), sm(OT_EDGE, OT_EDGE + 10, tt));
    f = placeHip({ ...f0, pose: fp, rot: 70 * sm(OT_EDGE, OT_EDGE + 40, tt) }, [x + (h0[0] - xe), h0[1] + 0.75 * dt * dt + 3 * dt]);
  }
  const shL = shOf(f.pose);
  // ---- F (far) arm: on the rope -> takes the board from under his arm -> raises it to his face -> chest (writes) -> thumb out -> chest
  const offRope = sm(305, 311, tt);                          // F leaves the rope
  const face = win(tt, 309, 336, 8, 6);                      // the board up at his face: studies it
  const meas = win(tt, 349, 367, 6, 6);                      // thumb out at arm's length, the board hanging from the same hand
  const hold: V = lerpV(lerpV([40, 46], [52, -18], face), [124, -50], meas);
  const armpit: V = [-6, 52];
  const wF = writing(tt) * (1 - face) * (1 - meas);
  const jit: V = [(Math.sin(tt * 1.7) * 4 + (fr(tt * 0.06) - 0.5) * 12) * wF, Math.cos(tt * 2.3) * 3 * wF];
  let tF = ropeHand(f, ROPE_Y + 5, 0.9, 34);
  tF = lerpV(tF, armpit, offRope);
  tF = lerpV(tF, add(hold, jit), sm(310, 316, tt));
  // ---- N (near) arm: always on the rope; the drag pulls it straight forward; falling, it reaches up the rope
  let tN = ropeHand(f, ROPE_Y + 4, 0.95);
  tN = lerpV(tN, [124, 40], dg);
  if (falling) tN = lerpV(tN, [40, -126], sm(OT_EDGE + 1, OT_EDGE + 8, tt));
  f = setHands(f, tN, tF);
  f = { ...f, pose: { ...f.pose, head: f.pose.head - 22 * meas } };
  const j = figJoints(f);
  // the board: tucked under the arm (along the torso) until he takes it, then held by the bottom edge (hanging below the hand while measuring)
  const tuck = toWorld(f, add(lerpV(f.pose.hip, shL, 0.5), [-14, 0]));
  const inHand = toWorld(f, add(shL, add(hold, lerpV([12, -32], [4, 40], meas))));
  const kB = sm(309, 314, tt);
  const board = lerpV(tuck, inHand, kB);
  const boardRot = lerp(-f.pose.lean, lerp(24, 8, face) - 6 * meas, kB) + (falling ? f.rot * 0.8 : 0);
  const hipY = j.hip[1];
  return { f: { ...f, op: hideOp(hipY) }, hands: offRope < 0.5 ? [j.handN, j.handF] : [j.handN], holding: hipY < RELEASE_Y, board, boardRot, boardSc: lerp(0.82, 1, kB),
    pen: wF, thumb: meas, op: hideOp(hipY) };
});

// ================================================================ EXCUSES (back)
type ExS = { f: Fig; hands: V[]; holding: boolean; point: number; ploughX: number[]; drag: number };
const EX_DRAG0 = 872, EX_EDGE = 898;
const EX_FEET: [number, number] = [-S * 34, S * 34];
const exX = (tt: number) => dragX(tt, EX_DRAG0, EX_EDGE, EX_X + rs(Math.min(tt, EX_DRAG0)), RIGHT_EDGE + 2, 1.25);
const exAt = memo((tt: number): ExS => {
  const x = exX(tt), dg = sm(EX_DRAG0, EX_DRAG0 + 6, tt), falling = tt > EX_EDGE;
  const tS = Math.min(tt, EX_DRAG0);
  // feet: stepped/ploughing with the tug; in the drag both heels slide with him
  const feet0 = feetWorld(EX_X, EX_FEET, tS), dx = x - (EX_X + rs(tS));
  // phases of the complaining hand (N)
  const off = sm(222, 230, tt);                               // N leaves the rope for good
  const wipe = win(tt, 229, 248, 5, 5), ptRope = win(tt, 246, 264, 4, 5), ptShoe = win(tt, 264, 302, 5, 8), lift = win(tt, 271, 296, 6, 6);
  const shrug = win(tt, 430, 462, 6, 8), ptRope2 = win(tt, 584, 614, 6, 8);
  const blameF = win(tt, 874, 889, 4, 4), blameB = win(tt, 887, 950, 6, 1);
  const feet = feet0.map((q, i) => ({ x: q.x + dx - (i === 0 ? lift * 34 : 0), lift: q.lift + (i === 0 ? lift * 50 : 0) }));
  const y = (0.5 - 0.25 * off) * yk(fr(exPh(tt)));
  const gest = Math.max(wipe, ptRope, ptShoe, shrug, ptRope2);
  const pose0 = pullPose(feet, x, {
    y: y * (1 - dg), crouch: 10 * dg, tr: 0.3 + 1.5 * dg, seed: 61, tt, lean0: -12 + 4 * off - 22 * dg, hx0: -14 - 14 * dg, hy0: 24 + 12 * dg,
    head: 8 + 22 * Math.max(wipe, ptShoe) + 10 * ptRope - 10 * shrug - 8 * dg + 16 * blameF,
  });
  let f: Fig;
  if (!falling) f = tt < EX_DRAG0 ? finalize("man", { x, pose: pose0, flip: true, strain: 0.2 }, 0, 5) : flat(x, pose0, 0.7, 5);
  else {
    const xe = exX(EX_EDGE);
    const p0 = pullPose(feetWorld(EX_X, EX_FEET, EX_DRAG0).map((q) => ({ x: q.x + (xe - (EX_X + rs(EX_DRAG0))), lift: q.lift })), xe,
      { y: 0, crouch: 10, tr: 0, seed: 61, tt, lean0: -34, hx0: -28, hy0: 36, head: 0 });
    const f0 = flat(xe, p0, 0.7, 5), h0 = figJoints(f0).hip, dt = tt - EX_EDGE, c = Math.sin(dt * 0.3);
    const pf: PoseX = { hip: [0, -H], lean: -10, head: -10, hN: [40, 40], hF: [30, 50], fN: [44 + 14 * c, -40 - 10 * c], fF: [20 - 14 * c, -20 + 10 * c], elbow: 1 };
    f = placeHip({ ...f0, pose: mixX(withHints(p0), pf, sm(EX_EDGE, EX_EDGE + 10, tt)), rot: -50 * sm(EX_EDGE, EX_EDGE + 40, tt) }, [x + (h0[0] - xe), h0[1] + 0.75 * dt * dt + 2 * dt]);
  }
  // F: always on the rope (the front fist once N is off); N: on the rope until 222, then complaining
  const tFr = ropeHand(f, ROPE_Y + 5, 0.95, 34 * (1 - off));
  let tF = lerpV(tFr, [124, 30], dg);
  if (falling) tF = lerpV(tF, [40, -126], sm(EX_EDGE + 1, EX_EDGE + 8, tt));
  let tN = ropeHand(f, ROPE_Y + 4, 0.97);
  const hip: V = [-2, 104];                                   // hand on the hip (attitude) between gestures
  tN = lerpV(tN, hip, off);
  tN = lerpV(tN, [22 + Math.sin(tt * 0.9) * 3, 54 + Math.sin(tt * 0.7) * 22], wipe);        // wipes the palm on his shirt
  tN = lerpV(tN, [92, 76 + Math.sin(tt * 0.55) * 6], ptRope);                            // jabs a finger at the rope
  tN = lerpV(tN, [100, 96 + Math.sin(tt * 0.5) * 5], ptShoe);                              // points down at his shoe
  tN = lerpV(tN, [86, 18], shrug);                                                         // palm-up shrug
  tN = lerpV(tN, [92, 72 + Math.sin(tt * 0.55) * 6], ptRope2);
  tN = lerpV(tN, [108, 92 + Math.sin(tt * 0.6) * 6], blameF);                              // dragged: points at TALENT ahead...
  tN = lerpV(tN, [-96, 70 + Math.sin(tt * 0.6) * 6], blameB);                              // ...then back at him as he passes
  f = setHands(f, tN, tF);
  const j = figJoints(f), hipY = j.hip[1];
  const hands = off < 0.5 ? [j.handN, j.handF] : [j.handF];
  const point = Math.max(ptRope, ptShoe, ptRope2, blameF, blameB) * (1 - (gest === shrug ? shrug : 0));
  return { f: { ...f, op: hideOp(hipY) }, hands, holding: hipY < RELEASE_Y, point, ploughX: [j.footN[0], j.footF[0]], drag: dg * (falling ? 0 : 1) };
});

// ================================================================ exports
export const rightFigs = (t: number): Actor[] => {
  const tt = T(t);
  return [
    { who: "overthinking", f: otAt(tt).f },
    { who: "talent", f: taAt(tt).f },
    { who: "excuses", f: exAt(tt).f },
  ];
};
export const rightGrips = (t: number): Grip[] => {
  const tt = T(t), v = otAt(tt), o = taAt(tt), e = exAt(tt);
  return [
    { who: "overthinking", hands: v.holding ? v.hands : [], holding: v.holding },
    { who: "talent", hands: o.holding ? o.hands : [], holding: o.holding },
    { who: "excuses", hands: e.holding ? e.hands : [], holding: e.holding },
  ];
};
/** TALENT sweats only in the struggle after the drop; OVERTHINKING and EXCUSES only in their drags */
export const rightSweat = (t: number): Drop[] => {
  const tt = T(t), out: Drop[] = [];
  const srcs: { seed: number; at: (q: number) => Fig }[] = [{ seed: 300, at: (q) => taAt(q).f }, { seed: 400, at: (q) => otAt(q).f }, { seed: 500, at: (q) => exAt(q).f }];
  for (const src of srcs) {
    for (let k = Math.floor((tt - 16) / 3); k <= Math.floor(tt / 3); k++) {
      const t0 = k * 3, age = tt - t0;
      if (age < 0 || age > 16) continue;
      const f0 = src.at(t0);
      if (f0.op < 0.5 || f0.strain < 0.55 || hash(k * 7.3 + src.seed) > f0.strain * 0.7) continue;
      const j = figJoints(f0), d = f0.flip ? -1 : 1;
      const side = hash(k * 3.1 + src.seed) < 0.55 ? -1 : 1;
      const vx = side < 0 ? -d * (1.6 + 1.6 * hash(k + src.seed)) : d * (0.6 + hash(k * 1.7 + src.seed)), vy = -(2.4 + 2 * hash(k * 2.9 + src.seed));
      const x = j.head[0] + side * d * j.headR * 0.7 + vx * age, y = j.head[1] - j.headR * 0.55 + vy * age + 0.16 * age * age;
      out.push({ x, y, r: 4.6 + 2 * hash(k * 5.1 + src.seed), op: clamp(age / 2) * (1 - clamp((age - 9) / 7)), ang: Math.atan2(vy + 0.32 * age, vx) });
    }
  }
  return out;
};

// ---------------------------------------------------------------- props + effort marks (drawn after the figures and the rope)
const Clipboard: React.FC<{ at: V; rot: number; sc: number; ink: number; op: number }> = ({ at, rot, sc, ink, op }) => {
  const w = 54, h = 68, n = Math.floor(ink / 9);
  const lines: React.ReactNode[] = [];
  for (let i = 0; i < 5; i++) {
    if (n < i) continue;
    const yy = 10 + i * 6.5, len = (12 + hash(i * 3.7) * 22) * (i === Math.min(4, n) && n < 5 ? clamp(fr(ink / 9) + 0.15) : 1);
    lines.push(<path key={i} d={`M6 ${yy} l${len.toFixed(1)} ${(hash(i) * 2 - 1).toFixed(1)}`} stroke={INK} strokeWidth={1.8} strokeLinecap="round" opacity={0.75} />);
  }
  return (
    <g transform={`translate(${P(at)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(3)}) translate(${-w / 2} ${-h / 2})`} opacity={op}>
      <rect x={-3} y={-3} width={w + 6} height={h + 6} rx={5} fill={INK} opacity={0.9} />
      <rect x={0} y={0} width={w} height={h} rx={3} fill="#6e5f4c" />
      <rect x={3} y={6} width={w - 6} height={h - 9} rx={1.5} fill={WHITE} />
      <rect x={w / 2 - 10} y={-2} width={20} height={9} rx={2.5} fill="#a7a7a7" stroke={INK} strokeWidth={1.2} />
      {/* the plan: a sloping rope line, the angle (red arc), a red question mark; scribbled notes above */}
      <g transform="translate(0 32)">
        <path d={`M8 24 L${w - 10} 6`} stroke={INK} strokeWidth={2} strokeLinecap="round" />
        <path d="M8 24 L34 24" stroke={INK} strokeWidth={1.5} strokeDasharray="3 2.5" />
        <path d="M24 24 A16 16 0 0 0 22.6 17.6" stroke="#ff3b30" strokeWidth={2.4} fill="none" />
        <circle cx={8} cy={24} r={2.6} fill={INK} />
        <text x={w - 17} y={26} fontFamily={SANS} fontWeight={800} fontSize={13} fill="#ff3b30">?</text>
      </g>
      <g transform="translate(0 -2)">{lines}</g>
    </g>
  );
};
const Pencil: React.FC<{ hand: V; to: V; op: number }> = ({ hand, to, op }) => {
  const dx = to[0] - hand[0], dy = to[1] - hand[1], l = Math.hypot(dx, dy) || 1, u: V = [dx / l, dy / l];
  const a: V = [hand[0] - u[0] * 10, hand[1] - u[1] * 10], b: V = [hand[0] + u[0] * 17, hand[1] + u[1] * 17];
  return (
    <g strokeLinecap="round" opacity={op}>
      <path d={`M${P(a)} L${P(b)}`} stroke={INK} strokeWidth={8} />
      <path d={`M${P(a)} L${P(b)}`} stroke="#bfb8a8" strokeWidth={4.5} />
      <circle cx={b[0]} cy={b[1]} r={2} fill={INK} />
    </g>
  );
};
/** a finger / thumb: a short white stroke out of a fist */
const Digit: React.FC<{ from: V; dir: V; len: number; op: number }> = ({ from, dir, len, op }) => {
  const l = Math.hypot(dir[0], dir[1]) || 1, to: V = [from[0] + (dir[0] / l) * len, from[1] + (dir[1] / l) * len];
  return (
    <g opacity={op} strokeLinecap="round">
      <path d={`M${P(from)} L${P(to)}`} stroke={INK} strokeWidth={11} />
      <path d={`M${P(from)} L${P(to)}`} stroke={WHITE} strokeWidth={6.5} />
    </g>
  );
};
/** gravel kicked up at a sliding heel (+ the groove it leaves behind) */
const Plough: React.FC<{ x: number; speed: number; seed: number; tt: number; groove: number }> = ({ x, speed, seed, tt, groove }) => {
  const out: React.ReactNode[] = [];
  if (x < RIGHT_EDGE) return null;
  if (groove > 3) out.push(<path key="g" d={`M${x.toFixed(1)} ${TOP_Y + 1} l${Math.min(groove, 90, x - RIGHT_EDGE + 90).toFixed(1)} 0`} stroke="#000" strokeWidth={4} strokeLinecap="round" opacity={0.55} />);
  const k0 = Math.floor(tt / 2);
  for (let k = k0 - 5; k <= k0; k++) {
    const age = tt - k * 2;
    if (age < 0 || age > 10 || hash(k * 1.3 + seed) > clamp(speed / 2.5)) continue;
    const vx = -(1.2 + 2.2 * hash(k * 2.1 + seed)), vy = -(2 + 2.4 * hash(k * 3.3 + seed));
    out.push(<circle key={k} cx={x + vx * age} cy={TOP_Y - 3 + vy * age + 0.35 * age * age} r={2 + 1.6 * hash(k + seed)} fill="#8d8378" opacity={1 - age / 10} />);
  }
  return <g>{out}</g>;
};

export const RightHeld: React.FC<{ t: number }> = ({ t }) => {
  const tt = T(t), v = otAt(tt), o = taAt(tt), e = exAt(tt);
  const els: React.ReactNode[] = [];
  // fist caps over every grip point (the rope is drawn after the figures: the fists must wrap it)
  const cap = (h: V, k: string, r = 11.5) => els.push(<circle key={k} cx={h[0]} cy={h[1]} r={r} fill={WHITE} stroke={INK} strokeWidth={4} />);
  if (v.holding && v.f.op > 0.05) v.hands.forEach((h, i) => cap(h, `cv${i}`));
  if (o.holding) o.hands.forEach((h, i) => cap(h, `co${i}`, 13));
  if (e.holding && e.f.op > 0.05) e.hands.forEach((h, i) => cap(h, `ce${i}`));
  // heels plough when the team loses ground; in the struggle and the drags every sliding heel kicks gravel
  {
    const sp = Math.max(0, -vR(tt));
    if (sp > 0.25 && tt < 908) {
      const gr = Nc(tt) - Nc(tt - 14);
      const fs: [Fig, number][] = [[v.f, 13], [o.f, 11], [e.f, 15]];
      fs.forEach(([f, sd]) => { if (f.op < 0.5 || f.y !== TOP_Y) return; const j = figJoints(f); els.push(<Plough key={`p${sd}`} x={j.footN[0]} speed={sp} seed={sd} tt={tt} groove={gr} />); });
    }
    const td = sm(872, 876, tt) * (1 - sm(903, 907, tt));
    if (td > 0.05) {
      const j = figJoints(o.f), gr = -(taX(tt) - taX(tt - 14));
      [j.footN[0], j.footF[0]].forEach((x, i) => els.push(<Plough key={`pt${i}`} x={x} speed={3.2 * td} seed={31 + i} tt={tt} groove={gr} />));
    }
    if (e.drag > 0.05) {
      const gr = exX(tt) - exX(tt - 14);
      e.ploughX.forEach((x, i) => els.push(<Plough key={`pe${i}`} x={x} speed={3 * e.drag} seed={21 + i} tt={tt} groove={-gr} />));
    }
  }
  // EXCUSES: the accusing finger
  if (e.point > 0.05 && e.f.op > 0.05) {
    const j = figJoints(e.f);
    els.push(<Digit key="fing" from={j.handN} dir={[j.handN[0] - j.elbowN[0], j.handN[1] - j.elbowN[1]]} len={17} op={clamp(e.point * 1.5)} />);
  }
  // OVERTHINKING: the clipboard, the pencil (while writing), the thumb; loose pages when he falls
  if (v.op > 0.01) {
    const j = figJoints(v.f);
    els.push(<Clipboard key="cb" at={v.board} rot={v.boardRot} sc={v.boardSc} ink={wrCum(tt)} op={v.op} />);
    if (v.pen > 0.05) {
      const tip: V = add(v.board, [Math.sin(tt * 1.7) * 7, 6 + Math.cos(tt * 2.3) * 5]);
      els.push(<Pencil key="pen" hand={j.handF} to={tip} op={clamp(v.pen * 2) * v.op} />);
    }
    if (v.thumb > 0.05) els.push(<Digit key="th" from={j.handF} dir={[1.5, -10]} len={16} op={v.thumb} />);
  }
  if (tt > OT_EDGE) {
    for (let i = 0; i < 4; i++) {
      const t0 = OT_EDGE + 2 + i * 3.5, age = tt - t0;
      if (age < 0) continue;
      const b0 = otAt(Math.round(t0)).board, b1 = otAt(Math.round(t0) + 1).board;
      const vx = (b1[0] - b0[0]) * 0.45 + (hash(i * 2.7) - 0.5) * 3, vy0 = (b1[1] - b0[1]) * 0.3 - 2;
      const x = b0[0] + vx * 12 * (1 - Math.exp(-age / 12)) + Math.sin(age * 0.18 + i * 2) * 26 * clamp(age / 10);
      const y = b0[1] + vy0 * age + 0.1 * age * age;
      if (y > 2400) continue;
      const r = age * (6 + 4 * hash(i)) * (i % 2 ? 1 : -1) + Math.sin(age * 0.3 + i) * 30;
      els.push(<g key={`pg${i}`} opacity={1 - clamp((y - 2250) / 150)} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(1)}) scale(${(0.35 + 0.65 * Math.abs(Math.cos(age * 0.21 + i))).toFixed(3)} 1)`}>
        <rect x={-20} y={-25} width={40} height={50} rx={2} fill={WHITE} stroke={INK} strokeWidth={3} />
        <path d="M-13 -14 h22 M-13 -6 h18 M-13 2 h24" stroke={INK} strokeWidth={1.6} opacity={0.7} />
      </g>);
    }
  }
  return <g>{els}</g>;
};
