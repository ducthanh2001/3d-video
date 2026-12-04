// WHO SURVIVES TO THE TOP? (v8)  CAST-TOP (agent CAST-TOP): TALENT, MOTIVATION, OVERTHINKING on the long face.
// Every frame is a pure function of loopT(t) (1200..1214 replay the pre-roll t - 1215 = the frame-0 poses in motion).
//   topFigs(t)  three Actors      topSweat(t)  sweat drops      TopHeld  MOTIVATION's breath puffs + the light blood on his forehead (848+)
//   motTrophyHand(t)  MOTIVATION's near hand (world) - the SUCCESS trophy sits between it and DISCIPLINE's hand 1095-1200
// Climbers on the face are built in WORLD space (path s along the surface, n out of it along outAt) and converted to the rig's local units,
// so hands sit ON holds and feet ON footholds: three points of contact, one limb moving at a time (near hand, far foot, far hand, near foot),
// the hip pushing up after each foot move. Falling bodies spin around their belly (root = body centre, Fig.rot).
import React from "react";
import * as CB from "./castBottom";
import { V, clamp, ease, hash, lerp, lerpV } from "../../kit/core";
import { BONE } from "../../kit/hero";
import {
  AR, Drop, Fig, G_HEAVY, H, P_HANDS_KNEES, P_LOOKUP, P_STARTLE, Ph, PoseX, SCALE, St, elb, figJoints, finalize, mirror, mixX, mover, play,
  shOf, shift, solveX, trem, withHints,
} from "./rig";
import { BLOOD, DOWN, OUT, SHELF_Y, SPOT, TROPHY, WHITE, climbM, climbS, loopT, outAt, surf } from "./tl";
import type { Actor } from "./cast";

// ================================================================== geometry helpers
const S = SCALE.man, D2R = Math.PI / 180;
const UP: V = [-DOWN[0], -DOWN[1]];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k];
/** world point at slope distance s, n px out of the face */
const SP = (s: number, n: number): V => { const p = surf(s), o = outAt(s); return [p[0] + o[0] * n, p[1] + o[1] * n]; };
const smt = (a: number, b: number, t: number) => ease.inOut(clamp((t - a) / (b - a)));
const bump = (a: number, b: number, c: number, d: number, t: number) => smt(a, b, t) * (1 - smt(c, d, t));
type KK = [number, number][];
/** piecewise LINEAR keys */
const KL = (k: KK, t: number) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [a, va] = k[i - 1], [b, vb] = k[i]; return va + ((vb - va) * (t - a)) / (b - a); }
  return k[k.length - 1][1];
};

/** world -> local (root-relative, unflipped, unrotated) rig units */
const toLocal = (w: V, root: V, flip: boolean, rot = 0): V => {
  const d = flip ? -1 : 1, x = ((w[0] - root[0]) / S) * d, y = (w[1] - root[1]) / S;
  const c = Math.cos(rot * D2R), s = Math.sin(rot * D2R);
  return [x * c + y * s, -x * s + y * c];
};
const rotV = (p: V, deg: number): V => { const c = Math.cos(deg * D2R), s = Math.sin(deg * D2R); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
/** local -> world for a figure */
const toWorld = (f: Fig, p: V): V => { const q = rotV(p, f.rot); return [f.x + (f.flip ? -1 : 1) * f.s * q[0], f.y + f.s * q[1]]; };
const rotPose = (p: PoseX, deg: number): PoseX => (Math.abs(deg) < 1e-6 ? p : {
  ...p, hip: rotV(p.hip, deg), lean: p.lean + deg, fN: rotV(p.fN, deg), fF: rotV(p.fF, deg), hN: rotV(p.hN, deg), hF: rotV(p.hF, deg),
  kN: p.kN && rotV(p.kN, deg), kF: p.kF && rotV(p.kF, deg), eN: p.eN && rotV(p.eN, deg), eF: p.eF && rotV(p.eF, deg),
});

/** a body given in WORLD coords -> PoseX. Hands may instead be given shoulder-relative in local units (hNl / hFl). kD / eD: knee / elbow
 *  bend hints (local units, added to the limb's midpoint; local +x = the way he faces). */
type WB = { root: V; flip?: boolean; hip: V; lean: number; head: number; fN: V; fF: V; hN?: V; hF?: V; hNl?: V; hFl?: V; kD?: V; eD?: V; eDF?: V };
const poseW = (b: WB): PoseX => {
  const fl = !!b.flip, L = (w: V) => toLocal(w, b.root, fl);
  const p: PoseX = { hip: L(b.hip), lean: b.lean, head: b.head, fN: L(b.fN), fF: L(b.fF), hN: [0, 0], hF: [0, 0], elbow: 1 };
  const sh = shOf(p);
  const hn = b.hNl ? add(sh, b.hNl) : L(b.hN ?? b.hip), hf = b.hFl ? add(sh, b.hFl) : L(b.hF ?? b.hip);
  p.hN = sub(hn, sh); p.hF = sub(hf, sh);
  const kd = b.kD ?? [52, -34], ed = b.eD ?? [-26, 40], edf = b.eDF ?? ed;
  p.kN = [(p.hip[0] + p.fN[0]) / 2 + kd[0], (p.hip[1] + p.fN[1]) / 2 + kd[1]];
  p.kF = [(p.hip[0] + p.fF[0]) / 2 + kd[0], (p.hip[1] + p.fF[1]) / 2 + kd[1]];
  p.eN = [(sh[0] + hn[0]) / 2 + ed[0], (sh[1] + hn[1]) / 2 + ed[1]];
  p.eF = [(sh[0] + hf[0]) / 2 + edf[0], (sh[1] + hf[1]) / 2 + edf[1]];
  return p;
};
/** replace one hand (shoulder-relative, local units) and its elbow hint */
const setHand = (p: PoseX, which: "N" | "F", h: V, eD: V): PoseX => {
  const sh = shOf(p), e: V = [sh[0] + h[0] / 2 + eD[0], sh[1] + h[1] / 2 + eD[1]];
  return which === "N" ? { ...p, hN: h, eN: e } : { ...p, hF: h, eF: e };
};
const mkFig = (root: V, pose: PoseX, flip: boolean, rot: number, z: number, strain = 0, op = 1): Fig =>
  ({ id: "man", x: root[0], y: root[1], s: S, pose, flip, rot, op, strain, vx: 0, z });
/** blend two figures: a's pose is re-expressed in b's root + rotation frame (mirrored if they face opposite ways), then mixed */
const blendFig = (a: Fig, b: Fig, k: number): Fig => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const off = toLocal([a.x, a.y], [b.x, b.y], b.flip, b.rot);
  const pa0 = withHints(a.pose), pa = shift(rotPose(a.flip !== b.flip ? mirror(pa0) : pa0, (a.flip !== b.flip ? -1 : 1) * a.rot - b.rot), off);
  return { ...b, pose: mixX(pa, withHints(b.pose), k), strain: lerp(a.strain, b.strain, k), op: lerp(a.op, b.op, k) };
};
/** move the root so a hand lands exactly on a world point (k = how much) */
const pinHand = (f: Fig, target: V, which: "N" | "F", k = 1): Fig => {
  if (k <= 0) return f;
  const j = figJoints(f), h = which === "N" ? j.handN : j.handF;
  return { ...f, x: f.x + (target[0] - h[0]) * k, y: f.y + (target[1] - h[1]) * k };
};
/** shoulder-relative local target for a hand to reach a world point (clamped to the arm's reach) */
const reachTo = (f: Fig, w: V): V => {
  const sh = shOf(f.pose), v = sub(toLocal(w, [f.x, f.y], f.flip, f.rot), sh), l = Math.hypot(v[0], v[1]) || 1;
  return mul(v, Math.min(1, (AR - 3) / l));
};
/** an arm from angles: swing (deg from straight down, + forward) and elbow bend; returns hand + elbow (shoulder-relative) */
const armJ = (sw: number, bend: number): { h: V; e: V } => {
  const a = sw * D2R, b = (sw + bend) * D2R;
  const e: V = [Math.sin(a) * BONE.uArm, Math.cos(a) * BONE.uArm];
  return { h: [e[0] + Math.sin(b) * BONE.fArm, e[1] + Math.cos(b) * BONE.fArm], e };
};
const legJ = (hip: V, tA: number, kb: number): { f: V; k: V } => {
  const a = tA * D2R, b = (tA - kb) * D2R;
  const k: V = [hip[0] + Math.sin(a) * BONE.thigh, hip[1] + Math.cos(a) * BONE.thigh];
  return { f: [k[0] + Math.sin(b) * BONE.shin, k[1] + Math.cos(b) * BONE.shin], k };
};

// ================================================================== climbing on the face (one limb at a time)
/** limb stepping: within each cycle a limb moves during [o, o + w); r = its offset (in cycles) from the body's even progress, m = move 0..1 */
const limbRel = (c: number, o: number, w: number) => {
  const u = c - o, k = Math.floor(u), f = u - k, m = clamp(f / w);
  return { r: k + ease.inOut(m) - u - (1 - w) / 2, m: f < w ? m : 0 };
};
type CO = { L: number; n0: number; lean: number; head: number; aH: number; aF: number; liftH: number; liftF: number; w: number };
const CO_BASE: CO = { L: 56, n0: 56, lean: 30, head: -18, aH: 160, aF: 84, liftH: 30, liftF: 18, w: 0.2 };
/** climbing body (facing up the slope): hip at slope distance sHip, c = cycles climbed (holds stay put when sHip = s0 - L*c).
 *  Order of moves per cycle: near hand (0), far foot (.25), far hand (.5), near foot (.75). */
const climbW = (sHip: number, c: number, o: CO): WB => {
  const qHN = limbRel(c, 0, o.w), qFF = limbRel(c, 0.25, o.w), qHF = limbRel(c, 0.5, o.w), qFN = limbRel(c, 0.75, o.w);
  const hand = (q: { r: number; m: number }) => SP(sHip - o.aH - o.L * q.r, 9 + Math.sin(Math.PI * q.m) * o.liftH);
  const foot = (q: { r: number; m: number }) => SP(sHip + o.aF - o.L * q.r, 5 + Math.sin(Math.PI * q.m) * o.liftF);
  // weight shift: the hip pushes up/in after each foot move, sags out a little while a hand reaches
  const push = Math.sin(c * 4 * Math.PI);
  return {
    root: SP(sHip, 0), hip: SP(sHip - 3 * push, o.n0 + 4 * push), lean: o.lean + 2 * push, head: o.head - 4 * Math.sin(Math.PI * Math.max(qHN.m, qHF.m)),
    fN: foot(qFN), fF: foot(qFF), hN: hand(qHN), hF: hand(qHF),
  };
};

// ================================================================== falling (body spins around its belly)
const flail = (tt: number, seed: number, amp = 1): PoseX => {
  const a = (k: number, f: number) => Math.sin(tt * f + seed * 1.7 + k * 2.1);
  const hip: V = [0, 44];
  const p: PoseX = { hip, lean: 8 + 22 * a(1, 0.31) * amp, head: 10 + 25 * a(8, 0.27), hN: [0, 0], hF: [0, 0], fN: [0, 0], fF: [0, 0], elbow: 1 };
  const sh = shOf(p);
  const aN = armJ(150 + 70 * a(2, 0.43) * amp, 30 + 40 * (0.5 + 0.5 * a(3, 0.5)));
  const aF = armJ(-130 + 70 * a(4, 0.37) * amp, 40 + 30 * (0.5 + 0.5 * a(5, 0.47)));
  const lN = legJ(hip, 40 + 55 * a(6, 0.39) * amp, 40 + 60 * (0.5 + 0.5 * a(7, 0.45)));
  const lF = legJ(hip, -10 + 55 * a(9, 0.35) * amp, 50 + 50 * (0.5 + 0.5 * a(10, 0.41)));
  return { ...p, hN: aN.h, hF: aF.h, eN: add(sh, aN.e), eF: add(sh, aF.e), fN: lN.f, fF: lF.f, kN: lN.k, kF: lF.k };
};
/** thrown off the face: a ballistic fall from figure f0 (at t0) with velocity v (px/f), gravity g, spin (deg/f); fades over [fa, fb] */
const thrown = (tt: number, t0: number, f0: Fig, v: V, g: number, spin: number, seed: number, fa: number, fb: number): Fig => {
  const k = tt - t0, j0 = figJoints(f0), C0 = lerpV(j0.hip, j0.shoulder, 0.3);
  const C = add(add(C0, mul(v, k)), [0, 0.5 * g * k * k]);
  const fl = mkFig(C, flail(tt, seed), f0.flip, spin * k, f0.z, 0);
  const f = blendFig(f0, fl, smt(t0, t0 + 5, tt));
  return { ...f, op: 1 - smt(fa, fb, tt), strain: 0 };
};


// ================================================================== TALENT (highest, SPOT 2900, no rope)
// 0-480 rests easy on his holds (looking up, relaxed); close-up 480-575: turns OUT to face everyone below (back to the face, one hand on a
// hold behind him), thumb up (494-524), then sweeps his arm up the face: "FOLLOW ME!" (526-546); 548-558 turns back in; 556-600 climbs
// FAST (snappy one-limb moves, legs pushing), never looking up; 600 the ball smashes into him: thrown off the face, spinning, falls away.
const CO_T: CO = { ...CO_BASE, L: 36, w: 0.12 };
const T_FAST: [number, number] = [556, 600];
const tC = (tt: number) => KL([[-60, -0.4], [0, 0], [T_FAST[0], 0], [T_FAST[1], 1.4]], tt);
const talClimb = (tt: number): Fig => {
  const c = tC(tt), b = climbW(SPOT.talent - CO_T.L * c, c, CO_T);
  const kF = smt(T_FAST[0] - 4, T_FAST[0] + 4, tt);
  const rest = 1 - kF, look = Math.sin(tt * 0.04) * 8;
  b.head += rest * (-14 + look) + kF * 10; // resting: looks up the face; fast: head down on his hands (doesn't see the ball)
  b.hip = add(b.hip, mul(OUT, 6 * rest - 6 * kF));
  b.lean += 4 * kF;
  return mkFig(b.root, poseW(b), false, 0, 1, 0.2 + 0.5 * kF);
};
/** turned out: back to the face, heels on footholds, far hand on a hold behind/above him, near hand free */
const talTurn = (tt: number): Fig => {
  const s = SPOT.talent, br = Math.sin(tt * 0.12);
  const thumb = bump(490, 498, 522, 528, tt), follow = bump(524, 530, 544, 550, tt);
  const nod = Math.sin((tt - 494) * 0.35) * 5 * thumb;
  const b: WB = {
    root: SP(s, 0), flip: true, hip: add(SP(s + 70, 0), [6, -150 + br]), lean: -14 + br, head: 18 + nod - 30 * follow,
    fN: SP(s + 50, 5), fF: SP(s + 92, 5), hF: SP(s - 168, 9),
    hNl: lerpV(lerpV(armJ(10, 40).h, [44, -8 + nod], thumb), [-34, -(AR - 18)], follow), kD: [44, -26], eD: [6, 38], eDF: [-30, 4],
  };
  return mkFig(b.root, poseW(b), true, 0, 1, 0.2);
};
const talentAt = (tt: number): Actor => {
  if (tt < 600) {
    const kIn = smt(480, 492, tt) * (1 - smt(548, 558, tt));
    const f = kIn <= 0 ? talClimb(tt) : kIn >= 1 ? talTurn(tt) : blendFig(talClimb(tt), talTurn(tt), kIn);
    return { who: "talent", f, buried: 0 };
  }
  return { who: "talent", f: thrown(tt, 600, talClimb(600), add(mul(DOWN, 10), mul(OUT, 12)), 0.9, -15, 1, 640, 656), buried: 0 };
};

// ================================================================== OVERTHINKING (his small ledge, SPOT 3700)
// 0-300 frets on his ledge (hand on chin, looking around); close-up 300-385: peers DOWN over the edge, recoils, both hands on his head,
// looks up the face, up and around ("WHAT IF WE FALL? WHAT IF WE NEVER MAKE IT?"); 385-628 keeps cycling (peer, hands on head, look up,
// chin), never moves on; 628 a chunk hits his body: knocked off the ledge, falls away.
const OT_X = surf(SPOT.overthinking)[0];
const P_CHIN = (t: number, seed: number): PoseX => {
  const b = Math.sin(t * 0.2 + seed);
  return elb({ hip: [0, -H + 3 + b], lean: -1 + b * 0.6, head: -18 + 14 * Math.sin(t * 0.07 + seed), hN: [22, -18], hF: [30, 56], fN: [15, 0], fF: [-14, 0], elbow: -1 }, [36, 40], [18, 58]);
};
const P_PEER = (t: number): PoseX => {
  const b = Math.sin(t * 0.3);
  return elb({ hip: [-14, -H + 18 + b], lean: 32 + b, head: 48, hN: [30, 92], hF: [22, 98], fN: [22, 0], fF: [-20, 0], elbow: 1 }, [18, 56], [12, 58]);
};
const P_HEAD = (t: number): PoseX => elb({
  hip: [trem(t, 2, 3), -H + 8 + trem(t * 1.3, 1.5, 4)], lean: 6 + trem(t, 2, 5), head: 22, hN: [16, -70], hF: [2, -76], fN: [16, 0], fF: [-16, 0], elbow: -1,
}, [44, -26], [34, -34]);
const P_UPW = (t: number, seed: number): PoseX => { const p = P_LOOKUP(t, seed); return { ...p, head: -40 + 8 * Math.sin(t * 0.15 + seed), hip: [p.hip[0] + trem(t, 1.5, seed), p.hip[1]] }; };
const otL = OT_X - 26, otR = OT_X + 10; // facing the drop (left edge) / facing the face
const OT_FRET: [(tt: number) => St][] = [
  [(tt) => ({ x: otL, pose: P_PEER(tt), flip: true, strain: 0.8 })],
  [(tt) => ({ x: otR - 8, pose: P_HEAD(tt), flip: false, strain: 0.8 })],
  [(tt) => ({ x: otR, pose: P_UPW(tt, 2), flip: false, strain: 0.8 })],
  [(tt) => ({ x: otL + 12, pose: P_CHIN(tt, 3), flip: true, strain: 0.8 })],
];
const OT_PH: Ph[] = (() => {
  const ph: Ph[] = [
    [-1000, (tt) => ({ x: otR, pose: P_CHIN(tt, 2), flip: false, strain: 0.2 })],
    [190, (tt) => ({ x: otL + 12, pose: P_CHIN(tt, 3), flip: true, strain: 0.2 }), 10],
    [250, (tt) => ({ x: otR, pose: P_UPW(tt, 1), flip: false, strain: 0.3 }), 10],
    [300, (tt) => ({ x: otL, pose: P_PEER(tt), flip: true, strain: 0.5 }), 9],                 // looks DOWN the drop
    [318, (tt) => ({ x: otL + 14, pose: P_STARTLE(tt), flip: true, strain: 0.8 }), 4],        // recoils
    [328, (tt) => ({ x: otR - 8, pose: P_HEAD(tt), flip: false, strain: 0.8 }), 7],          // hands on his head
    [350, (tt) => ({ x: otR, pose: P_UPW(tt, 2), flip: false, strain: 0.8 }), 8],            // looks up the face
    [368, (tt) => ({ x: otL + 12, pose: P_UPW(tt, 5), flip: true, strain: 0.8 }), 8],        // ...and around
  ];
  for (let k = 0; 386 + k * 20 < 640; k++) ph.push([386 + k * 20, OT_FRET[k % OT_FRET.length][0], 7]);
  return ph;
})();
const OT_HIT = 628;
const otStand = (tt: number): Fig => finalize("man", play(tt, OT_PH, S), 0, 2);
const overthinkingAt = (tt: number): Actor => {
  if (tt < OT_HIT) return { who: "overthinking", f: otStand(tt), buried: 0 };
  const f0 = otStand(OT_HIT);
  return { who: "overthinking", f: thrown(tt, OT_HIT, f0, add(mul(DOWN, 9), mul(OUT, 7)), 0.8, f0.flip ? 13 : -13, 2, 668, 684), buried: 0 };
};

// ================================================================== MOTIVATION (SPOT 3300, follows climbM exactly)
// 0-391 waits on his holds; close-up 385-460: punches a fist up twice (391-405), RUSHES up a stretch (405-450, 3300 -> 3230); 450-600 burnt
// out: clings, chest heaving, head down; 600-690 hugs the face as chunks fly past; 690-846 climbs again, slower and slower; 848 a chunk
// grazes his head (blood), 846-853 his hand slides and catches: hangs by ONE hand 852-882 ("I CAN'T..."), legs kicking; 882-892 reaches up,
// DISCIPLINE grabs his hand and hauls him (889-915); 905-1086 climbs on ~250 px behind DISCIPLINE; 1084-1100 pulls over the lip onto the
// shelf; walks to the left side of the trophy (1100-1112); crouches + grips it (1110-1118); LIFTS it with DISCIPLINE (1118-1132); holds it
// up, exhausted, chest heaving, a tired fist (1132-1200).
const M_Z = 2.5;
const CO_M: CO = { ...CO_BASE, L: 40, n0: 54, lean: 28, head: -12 };
const M_C0 = 0.96; // idle cycles (frac .96: every limb on a hold); +70/40 = 2.71 after the rush; +230/40 = 8.46 at 846 (all on holds)
const M_LAT = (tt: number) => lerp(40, 90, smt(910, 922, tt)); // longer moves for the long final climb
const MC_T0 = -20, MC_N = 1222;
const MC = (() => {
  const a = new Float64Array(MC_N);
  a[0] = M_C0;
  for (let i = 1; i < MC_N; i++) { const t = MC_T0 + i; a[i] = a[i - 1] + Math.max(0, climbM(t - 1) - climbM(t)) / M_LAT(t - 0.5); }
  return a;
})();
const mC = (tt: number) => { const u = clamp(tt - MC_T0, 0, MC_N - 1.001), i = Math.floor(u); return lerp(MC[i], MC[i + 1], u - i); };
const mClimb = (tt: number): Fig => {
  const s = climbM(tt), c = mC(tt), L = M_LAT(tt);
  const tired = bump(448, 460, 596, 604, tt), hug = bump(600, 606, 684, 692, tt), slow = smt(770, 846, tt) * (1 - smt(880, 890, tt));
  const pump = bump(389, 393, 402, 408, tt), heave = Math.sin(tt * 0.36);
  const o: CO = { ...CO_M, L };
  const b = climbW(s, c, o);
  b.hip = add(b.hip, add(mul(OUT, -10 * tired - 14 * hug + 18 * pump + 2 * heave * Math.max(tired, slow)), mul(UP, -4 * pump)));
  b.lean += 4 * tired + 6 * hug - 18 * pump + 3 * heave * Math.max(tired, slow);
  b.head += 30 * tired + 34 * hug + 12 * slow - 26 * pump + 6 * heave * tired + (tt < 385 ? Math.sin(tt * 0.04) * 6 : 0);
  let p = poseW(b);
  if (pump > 0) {
    // the near fist punched up twice: NO PROBLEM!
    const pu = Math.abs(Math.sin((tt - 389) * 0.45));
    p = setHand(p, "N", lerpV(p.hN, [34, -(AR - 22) - 12 * pu], pump), lerpV([-26, 40], [-30, 10], pump));
  }
  const strain = Math.max(0.9 * tired, 0.85 * hug, tt >= 690 ? 0.6 + 0.35 * slow : 0.1, 0.5 * pump);
  return mkFig(b.root, p, false, 0, M_Z, strain);
};
// 846-856: the chunk (848) knocks him off: he FALLS ~600 px of path, swung OUT from the face (passing outside DISCIPLINE), arms flailing;
// 856-882 hangs by ONE hand (chest to the snow, body along the slope, legs kicking): "I CAN'T..."; 878-890 reaches up, DISCIPLINE grabs his
// free hand and hauls him (884-900); 898-912 back on his own holds
const M_FALL: [number, number] = [846, 856];
const M_HOLD: V = SP(3432, 9); // the hold he catches (his hip hangs at climbM 3600)
const mFall = (tt: number): Fig => {
  const u = clamp((tt - 848) / 8), s = climbM(tt) - 60, n = 70 + 140 * Math.sin(Math.PI * u);
  const fl = mkFig(SP(s, n), flail(tt * 1.6, 7, 1.2), false, lerp(0, -336, ease.inOut(u)), M_Z + 1, 0);
  return blendFig(mClimb(M_FALL[0]), fl, smt(M_FALL[0], 849, tt));
};
const P_HANG1 = (tt: number, reach: number): PoseX => {
  const k = tt - 856;
  const p: PoseX = { hip: [0, -H + 8], lean: 2 + 4 * Math.sin(k * 0.21), head: lerp(10, -36, reach), hN: [6, -(AR - 3)], hF: [0, 0],
    fN: [16 + 22 * Math.sin(k * 0.4), -6], fF: [-14 - 18 * Math.sin(k * 0.4 + 1.6), -14], elbow: 1, kN: [40, -110], kF: [30, -100] };
  const limp = armJ(20 + 14 * Math.sin(k * 0.23), 30), up = armJ(172, 8);
  return { ...p, hF: lerpV(limp.h, up.h, reach), eF: add(shOf(p), lerpV(limp.e, up.e, reach)) };
};
/** DISCIPLINE's reaching hand (castBottom.grabPoint 880-900); a sane fallback if it is missing / elsewhere */
const grabAt = (tt: number): V => {
  const fb = SP(climbS(tt) + 120, 100);
  const g = (CB as unknown as { grabPoint?: (t: number) => V }).grabPoint;
  if (typeof g !== "function") return fb;
  const v = g(tt);
  return Math.hypot(v[0] - fb[0], v[1] - fb[1]) < 260 ? v : fb;
};
const mHang = (tt: number): Fig => {
  const reach = smt(878, 886, tt), sw = 10 * Math.exp(-(tt - 856) / 10) * Math.sin((tt - 856) * 0.35) + 2 * Math.sin(tt * 0.1);
  let f = pinHand(mkFig(M_HOLD, P_HANG1(tt, reach), false, 24 + sw, M_Z, 0.95), M_HOLD, "N");
  if (reach > 0) f = { ...f, pose: setHand(f.pose, "F", lerpV(f.pose.hF, reachTo(f, grabAt(tt)), reach), [-20, 0]) };
  // 884+: DISCIPLINE has his hand: the body follows the haul, his own hold let go
  return pinHand(f, grabAt(tt), "F", smt(883, 890, tt));
};
// the shelf: over the lip (1098-1112), walk to the LEFT of the trophy (1112-1119), crouch + grip the base (~1118), LIFT it with DISCIPLINE
// (1120-1134, his near hand ON the base: mirrored from castBottom.trophyHandD), hold it up with a tired fist
export const MOT_TROPHY_X = TROPHY[0] - 58;
const trophyTarget = (tt: number): V => {
  const d = (CB as unknown as { trophyHandD?: (t: number) => V }).trophyHandD;
  if (typeof d === "function") { const v = d(tt); return [2 * TROPHY[0] - v[0], v[1]]; }
  const up = smt(1120, 1134, tt);
  return [TROPHY[0] - 22, SHELF_Y - lerp(74, 318, up)];
};
const P_STAND_GASP = (tt: number, g: number): PoseX => {
  const b = Math.sin(tt * 0.3) * g;
  return { hip: [0, -H + 4 + b * 2], lean: 4 + b * 3, head: -16 + b * 5, hN: [12, AR - 10], hF: [-4, AR - 10], fN: [16, 0], fF: [-16, 0], elbow: 1 };
};
const P_GRIP = (tt: number): PoseX => { const b = Math.sin(tt * 0.34); return { hip: [-10, -H + 44 + b * 2], lean: 34 + b * 2, head: 18, hN: [40, 90], hF: [30, 92], fN: [24, 0], fF: [-26, 0], elbow: 1 }; };
const M_X0 = surf(2180)[0] + 40; // first standing spot just inside the lip
const M_SH: Ph[] = [
  [-1000, (tt) => ({ x: M_X0, pose: P_HANDS_KNEES(tt, 6), flip: false, strain: 0.9 })],
  [1112, mover(1112, 1119, M_X0, MOT_TROPHY_X, G_HEAVY, false, S), 4],
  [1116, (tt) => ({ x: MOT_TROPHY_X, pose: P_GRIP(tt), flip: false, strain: 0.9 }), 4],
  [1120, (tt) => ({ x: MOT_TROPHY_X, pose: P_STAND_GASP(tt, 0.8), flip: false, strain: 0.7 }), 12],
];
const mShelf = (tt: number): Fig => {
  const f = finalize("man", play(tt, M_SH, S), 0, M_Z);
  const k = smt(1114, 1118, tt);
  if (k <= 0) return f;
  let p = setHand(f.pose, "N", lerpV(f.pose.hN, reachTo(f, trophyTarget(tt)), k), lerpV([0, 30], [-26, 10], smt(1120, 1132, tt)));
  // 1136+: a tired fist with the free hand
  const fist = smt(1136, 1148, tt) * (0.7 + 0.3 * Math.abs(Math.sin((tt - 1136) * 0.18)));
  if (fist > 0) p = setHand(p, "F", lerpV(p.hF, [30, -(AR - 40)], fist), [-30, 12]);
  return { ...f, pose: p };
};

const motivationAt = (tt: number): Actor => {
  const A = (f: Fig): Actor => ({ who: "motivation", f, buried: 0 });
  if (tt < M_FALL[0]) return A(mClimb(tt));
  if (tt < 853) return A(mFall(tt));
  if (tt < 862) return A(blendFig(mFall(Math.min(tt, M_FALL[1])), mHang(tt), smt(853, 861, tt)));
  if (tt < 912) return A(blendFig(mHang(tt), mClimb(tt), smt(898, 912, tt)));
  if (tt < 1098) return A(mClimb(tt));
  return A(blendFig(mClimb(Math.min(tt, 1112)), mShelf(tt), smt(1098, 1112, tt)));
};
/** MOTIVATION's near (trophy) hand in world coords (the trophy sits between it and DISCIPLINE's hand 1095-1200) */
export const motTrophyHand = (t: number): V => figJoints(allAt(loopT(t))[2].f).handN;

// ================================================================== exports
let memoT = NaN, memoV: Actor[] = [];
const allAt = (tt: number): Actor[] => {
  if (tt === memoT) return memoV;
  const v = [talentAt(tt), overthinkingAt(tt), motivationAt(tt)];
  memoT = tt; memoV = v;
  return v;
};
export const topFigs = (t: number): Actor[] => allAt(loopT(t));

/** sweat drops flicked off straining heads (TALENT loading the jump, OVERTHINKING's panic, MOTIVATION burnt out / climbing) */
export const topSweat = (t: number): Drop[] => {
  const out: Drop[] = [];
  const tt = loopT(t);
  for (let ai = 0; ai < 3; ai++) {
    const seed = 500 + ai * 40;
    for (let k = Math.floor((tt - 16) / 3); k <= Math.floor(tt / 3); k++) {
      const t0 = k * 3, age = tt - t0;
      if (age < 0 || age > 16) continue;
      const a0 = allAt(t0)[ai], f0 = a0.f;
      if (f0.op < 0.5 || f0.strain < 0.55 || Math.abs(f0.rot) > 30 || hash(k * 7.3 + seed) > f0.strain * 0.8) continue;
      const j = figJoints(f0), d = f0.flip ? -1 : 1;
      const side = hash(k * 3.1 + seed) < 0.5 ? -1 : 1;
      const vx = side < 0 ? -d * (1.6 + 1.6 * hash(k + seed)) : d * (0.6 + hash(k * 1.7 + seed)), vy = -(2.4 + 2 * hash(k * 2.9 + seed));
      const x = j.head[0] + side * d * j.headR * 0.7 + vx * age, y = j.head[1] - j.headR * 0.55 + vy * age + 0.16 * age * age;
      const op = clamp(age / 2) * (1 - clamp((age - 9) / 7));
      out.push({ x, y, r: 4.2 + 2 * hash(k * 5.1 + seed), op, ang: Math.atan2(vy + 0.32 * age, vx) });
    }
  }
  return out;
};

/** MOTIVATION's breath: a puff on every exhale while he pants (cold air) */
const PUFF_P = 17.45; // = 2*pi / 0.36 (his heaving)
const panting = (t0: number) => (t0 > 450 && t0 < 604 ? 0.9 : t0 > 1100 && t0 < 1200 ? 0.75 : t0 > 856 && t0 < 885 ? 0.6 : 0);
const puffsAt = (tt: number) => {
  const out: { x: number; y: number; r: number; op: number }[] = [];
  for (let k = Math.floor((tt - 22) / PUFF_P); k <= Math.floor(tt / PUFF_P); k++) {
    const t0 = k * PUFF_P + 4, age = tt - t0, g = panting(t0);
    if (age < 0 || age > 20 || g <= 0) continue;
    const a = allAt(Math.round(t0))[2];
    if (a.f.op < 0.6) continue;
    const j = figJoints(a.f), fwd = sub(toWorld(a.f, [10, 0]), toWorld(a.f, [0, 0])), fl = Math.hypot(fwd[0], fwd[1]) || 1;
    const fd: V = [fwd[0] / fl, fwd[1] / fl];
    const mouth: V = add(add(j.head, mul(fd, j.headR * 0.95)), [0, j.headR * 0.35]);
    const u = age / 20;
    const p = add(mouth, mul(fd, 6 + 26 * ease.out(u)));
    out.push({ x: p[0], y: p[1] - 10 * u + 4, r: 5 + 17 * ease.out(u), op: 0.5 * g * clamp(age / 2) * (1 - u) });
  }
  return out;
};
/** 848+: light blood on MOTIVATION's forehead where the chunk grazed him (a spot + one thin trickle that grows) */
const Blood: React.FC<{ tt: number }> = ({ tt }) => {
  if (tt < 848) return null;
  const f = allAt(tt)[2].f;
  if (f.op < 0.3) return null;
  const j = solveX(f.pose), R = 34;
  // head frame: up = neck -> head, fwd = perpendicular toward his face
  const up = sub(j.head, j.neck), ul = Math.hypot(up[0], up[1]) || 1, u: V = [up[0] / ul, up[1] / ul], fw: V = [-u[1], u[0]];
  const fwd: V = fw[0] < 0 ? [-fw[0], -fw[1]] : fw; // local +x is his face
  const spot = toWorld(f, add(add(j.head, mul(fwd, R * 0.62)), mul(u, R * 0.25)));
  const grow = smt(848, 873, tt), drip = toWorld(f, add(add(j.head, mul(fwd, R * 0.7)), mul(u, R * (0.25 - 0.75 * grow))));
  const k = smt(848, 851, tt) * f.op;
  return (
    <g opacity={k}>
      <path d={`M${spot[0].toFixed(1)} ${spot[1].toFixed(1)} L${drip[0].toFixed(1)} ${drip[1].toFixed(1)}`} stroke={BLOOD} strokeWidth={3.4} strokeLinecap="round" opacity={0.85} />
      <circle cx={spot[0]} cy={spot[1]} r={6.5} fill={BLOOD} opacity={0.9} />
      <circle cx={spot[0] + 5} cy={spot[1] - 4} r={3} fill={BLOOD} opacity={0.8} />
    </g>
  );
};
export const TopHeld: React.FC<{ t: number }> = ({ t }) => {
  const tt = loopT(t), ps = puffsAt(tt);
  return (
    <g>
      {ps.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={q.r} fill={WHITE} opacity={q.op} />)}
      <Blood tt={tt} />
    </g>
  );
};
