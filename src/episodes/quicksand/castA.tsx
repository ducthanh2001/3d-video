// QUICKSAND. CAST-A: EGO (lane 0, red) + PANIC (lane 1, yellow). Lane-local, pure functions of t.
// Per script v3 + tl beats. The figure's ground point (root) sits at PIT.y + depth; WORLD's SandFront hides what is under the
// surface, so sinking = the root going down while the body keeps acting. Exports: actorsA, HeldA, headA, hipA.
import React from "react";
import { V, clamp, ease, lerp, noise1 } from "../../kit/core";
import { armAt } from "../../kit/hero";
import { FIG_S, GROUND_Y, LAND_X, NEON, PIT, SINK_PX, Who, sunk } from "./tl";
import { Fig, G_SPRINT, PoseX, figJoints, fr, gait, mixX, shOf, trem } from "./rig";

const S = FIG_S;
type PF = (t: number) => PoseX;
type Key = [number, PF];

/** keyframed pose: blend key i -> i+1 over the whole gap (ease in-out), hold the last */
const seq = (t: number, keys: Key[], e: (u: number) => number = ease.inOut): PoseX => {
  if (t <= keys[0][0]) return keys[0][1](t);
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, fa] = keys[i], [b, fb] = keys[i + 1];
    if (t < b) return fa === fb ? fa(t) : mixX(fa(t), fb(t), e((t - a) / (b - a)));
  }
  return keys[keys.length - 1][1](t);
};
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
/** put the hands at root-local points (instead of shoulder-relative) */
const handsAt = (p: PoseX, n: V | null, f: V | null): PoseX => {
  const sh = shOf(p);
  return { ...p, hN: n ? sub(n, sh) : p.hN, hF: f ? sub(f, sh) : p.hF };
};
const tw = (t: number, k: number, seed: number) => trem(t, k, seed);
const surf = (depthPx: number) => -depthPx / S; // the sand surface in root-local units

// ---------------------------------------------------------------- run + leap (both)
type AW = "ego" | "panic";
const RUN_X0: Record<AW, number> = { ego: 120, panic: 108 };
const RUN_V = 14; // px / frame
const TAKEOFF = 8, LANDF = 21;
const runX = (w: AW, t: number) => RUN_X0[w] + RUN_V * Math.min(t, TAKEOFF);
const P_RUN = (w: AW): PF => (t) => {
  const x = runX(w, t), p = gait((w === "panic" ? 0.35 : 0.1) + (x - RUN_X0[w]) / ((S * G_SPRINT.L) / G_SPRINT.duty), G_SPRINT);
  if (w === "ego") return p;
  // PANIC runs with his arms up, flapping (pure fear)
  return { ...p, lean: p.lean - 6, head: -16, hN: armAt(150 + 22 * Math.sin(t * 1.3), 30), hF: armAt(128 + 22 * Math.sin(t * 1.3 + 2), 40) };
};
const P_TAKEOFF: PF = () => ({ hip: [6, -168], lean: 26, head: -10, hN: armAt(118, 22), hF: armAt(-48, 40), fN: [44, -44], fF: [-72, 0], elbow: 1 });
const P_AIR: PF = () => ({ hip: [0, -186], lean: 12, head: -10, hN: armAt(138, 12), hF: armAt(104, 30), fN: [52, -72], fF: [-36, -58], elbow: 1 });
const P_REACH: PF = () => ({ hip: [0, -186], lean: -4, head: 22, hN: armAt(150, -8), hF: armAt(172, 4), fN: [22, 0], fF: [-16, 0], elbow: 1 });
const P_IMPACT: PF = () => ({ hip: [-6, -146], lean: 32, head: 30, hN: armAt(112, -22), hF: armAt(140, -12), fN: [18, 0], fF: [-18, 0], elbow: 1 });
const leapX = (w: AW, t: number) => lerp(runX(w, TAKEOFF), LAND_X, clamp((t - TAKEOFF) / (LANDF - TAKEOFF)));
/** px the body rises above the ground during the dune leap */
const leapLift = (t: number) => { const u = clamp((t - TAKEOFF) / (LANDF - TAKEOFF)); return 76 * 4 * u * (1 - u); };
/** landing plunge: 0 -> overshoot -> the tl sunk depth (a jolt, not a slide) */
const landDepth = (w: Who, t: number) => {
  const target = sunk(w, 34) * SINK_PX;
  if (t < 26) return 40 * ease.out((t - LANDF) / 5);
  return lerp(40, target, ease.inOut((t - 26) / 8));
};

// ---------------------------------------------------------------- EGO
const E_STUCK: PF = (t) => ({ hip: [0, -182 + tw(t, 1.5, 3)], lean: 6, head: 24, hN: armAt(34, 40), hF: armAt(-28, 40), fN: [14, 0], fF: [-14, 0], elbow: 1 });
/** EGO tests the leg: hip rocks back, near knee jerks */
const E_TEST: PF = (t) => { const k = Math.max(0, Math.sin(t * 0.55)); return { hip: [-6 * k, -180 - 6 * k], lean: 2 - 8 * k, head: 18, hN: armAt(-10, 50), hF: armAt(-40, 50), fN: [14, 0], fF: [-14, 0], elbow: 1 }; };
/** grab the near thigh with both hands and YANK: quick pull, slow reset. */
const yankK = (t: number, t0: number, per: number) => { const p = fr((t - t0) / per); return p < 0.28 ? ease.out(p / 0.28) : 1 - ease.inOut((p - 0.28) / 0.72); };
const E_GRAB = (amp: number, per: number, low = 0): PF => (t) => {
  const k = yankK(t, 60, per) * amp;
  const p: PoseX = { hip: [-8 - 6 * k, -166 - 14 * k + low * 16 + tw(t, 2, 1)], lean: 60 + low * 16 - 30 * k + tw(t, 2.5, 2), head: 34 - 48 * k, hN: [0, 0], hF: [0, 0], fN: [16, 0], fF: [-14, 0], elbow: 1 };
  return handsAt(p, [14 - 4 * low, -124 + 22 * low - 10 * k], [2, -138 + 22 * low - 10 * k]);
};
const E_RIP: PF = (t) => ({ hip: [-12, -192], lean: -20 + tw(t, 2, 4), head: -26, hN: armAt(158, -6), hF: armAt(-70, 24), fN: [50, -150], fF: [-14, 0], elbow: 1 });
const E_WOBBLE: PF = (t) => { const w = Math.sin((t - 172) * 0.7) * Math.exp(-(t - 172) / 9); return { hip: [4, -192], lean: 10 * w, head: -6 + 8 * w, hN: armAt(96 + 22 * w, 6), hF: armAt(-100 + 22 * w, 6), fN: [46, -118], fF: [-14, 0], elbow: 1 }; };
const D_EGO_PRE = 0.15 * SINK_PX; // depth while he stands on the free leg
/** "EASY.": free foot planted ON the sand, fist up, chest out, chin up */
const E_EASY: PF = (t) => {
  const b = Math.sin(t * 0.18) * 2;
  const p: PoseX = { hip: [10, -194 + b], lean: -9, head: -20 + b, hN: armAt(150, -4), hF: [-6, 112], fN: [44, surf(D_EGO_PRE)], fF: [-14, 0], elbow: 1 };
  const sh = shOf(p);
  return { ...p, eF: [sh[0] - 50, sh[1] + 56] };
};
/** cocky: both hands on the hips, eyeing the bank */
const E_HIPS: PF = (t) => {
  const p: PoseX = { hip: [10, -194 + Math.sin(t * 0.14) * 1.5], lean: -5, head: -6 + Math.sin(t * 0.21) * 4, hN: [8, 112], hF: [-6, 112], fN: [44, surf(D_EGO_PRE)], fF: [-14, 0], elbow: 1 };
  const sh = shOf(p);
  return { ...p, eN: [sh[0] + 52, sh[1] + 54], eF: [sh[0] - 50, sh[1] + 56] };
};
const E_CROUCH: PF = (t) => ({ hip: [0, -128 + tw(t, 1.5, 5)], lean: 44, head: -16, hN: armAt(-50, 34), hF: armAt(-64, 34), fN: [44, surf(D_EGO_PRE)], fF: [-14, 0], elbow: 1 });
const E_LAUNCH: PF = () => ({ hip: [10, -194], lean: 16, head: -20, hN: armAt(150, -6), hF: armAt(136, 2), fN: [0, 0], fF: [-20, 40], elbow: 1 });
const E_PEAK: PF = () => ({ hip: [10, -192], lean: 10, head: -10, hN: armAt(118, 4), hF: armAt(106, 14), fN: [22, -34], fF: [-24, 40], elbow: 1 });
const E_FALL: PF = () => ({ hip: [0, -190], lean: -6, head: 14, hN: armAt(166, -12), hF: armAt(182, 8), fN: [10, 0], fF: [-10, 0], elbow: 1 });
const E_SLAM: PF = (t) => ({ hip: [-4, -158], lean: 34 + tw(t, 2, 6), head: 38, hN: armAt(128, -34), hF: armAt(150, -22), fN: [16, 0], fF: [-16, 0], elbow: 1 });
/** stuck to the hips: palms on the sand, pushing himself up in angry heaves (nothing moves) */
const E_PUSH: PF = (t) => {
  const p = fr((t - 334) / 20), k = p < 0.35 ? ease.out(p / 0.35) : 1 - ease.inOut((p - 0.35) / 0.65), d = egoDepth(t);
  const pose: PoseX = { hip: [0, -186 - 16 * k + tw(t, 1.5, 7)], lean: 18 - 10 * k, head: 26 - 36 * k, hN: [0, 0], hF: [0, 0], fN: [14, 0], fF: [-14, 0], elbow: 1 };
  // palms wide on the sand, elbows bent out (reads as pushing, not arms hanging)
  const q = handsAt(pose, [112, surf(d) + 4], [-82, surf(d) + 4]), sh = shOf(q);
  return { ...q, eN: [sh[0] + 70, sh[1] - 20 + 30 * k], eF: [sh[0] - 66, sh[1] - 16 + 30 * k] };
};
const E_WINDUP: PF = (t) => ({ hip: [-6, -196], lean: -24 + tw(t, 2, 8), head: -22, hN: armAt(186, -10), hF: armAt(198, 0), fN: [14, 0], fF: [-14, 0], elbow: 1 });
const E_PLANT: PF = (t) => ({ hip: [0, -190], lean: 102 + tw(t, 3, 9), head: 40, hN: [58, 120], hF: [42, 128], fN: [14, 0], fF: [-14, 0], elbow: 1 });
const E_LIFTHEAD: PF = (t) => ({ hip: [0, -198], lean: 30 + tw(t, 3, 10), head: -28 + tw(t, 4, 11), hN: [40, 136], hF: [24, 138], fN: [14, 0], fF: [-14, 0], elbow: 1 });
const E_STRAIN: PF = (t) => ({ ...E_LIFTHEAD(t), hip: [0, -186], lean: 42 + tw(t, 4, 16), head: 10 + tw(t, 5, 17) });
const E_RIPARMS: PF = (t) => ({ hip: [0, -198], lean: -10, head: -22 + tw(t, 3, 12), hN: armAt(160, -22), hF: armAt(148, -12), fN: [14, 0], fF: [-14, 0], elbow: 1 });
/** hammering the sand with both fists, alternating */
const E_POUND: PF = (t) => {
  const y = surf(egoDepth(t));
  const hit = (ph: number) => { const p = fr(ph); return p < 0.3 ? ease.in(p / 0.3) : 1 - ease.inOut((p - 0.3) / 0.7); };
  const kn = hit((t - 515) / 18), kf = hit((t - 515) / 18 + 0.5);
  const pose: PoseX = { hip: [0, -194 + 6 * Math.max(kn, kf)], lean: 22 + 6 * kn - 4 * kf, head: 24 + 8 * kn, hN: [0, 0], hF: [0, 0], fN: [14, 0], fF: [-14, 0], elbow: -1 };
  return handsAt(pose, [lerp(70, 86, kn), lerp(y - 120, y + 6, kn)], [lerp(40, 56, kf), lerp(y - 110, y + 6, kf)]);
};
/** pool-exit heave: palms wide on the surface, shoulders up, sinks back */
const E_HEAVE: PF = (t) => {
  const p = fr((t - 600) / 26), k = p < 0.4 ? ease.inOut(p / 0.4) : 1 - ease.inOut((p - 0.4) / 0.6), y = surf(egoDepth(t));
  const pose: PoseX = { hip: [0, -194 - 22 * k + tw(t, 2, 13)], lean: 14 - 6 * k, head: 18 - 34 * k, hN: [0, 0], hF: [0, 0], fN: [14, 0], fF: [-14, 0], elbow: 1 };
  const q = handsAt(pose, [104, y - 4], [-74, y - 4]), sh = shOf(q);
  return { ...q, eN: [sh[0] + 66, sh[1] - 34], eF: [sh[0] - 60, sh[1] - 30] }; // elbows up, out of the sand
};
/** sand at the mouth: chin up, arms still yanking at the air, slower and weaker */
const E_MOUTH: PF = (t) => {
  const per = lerp(20, 32, clamp((t - 660) / 150)), p = fr((t - 660) / per), k0 = p < 0.3 ? ease.out(p / 0.3) : 1 - ease.inOut((p - 0.3) / 0.7);
  const k = k0 * lerp(1, 0.6, clamp((t - 660) / 150));
  return { hip: [0, -198 - 10 * k], lean: 4 + 10 * Math.sin(t * 0.16) - 8 * k, head: -34 + tw(t, 4, 14), hN: armAt(lerp(168, 112, k), lerp(0, 60, k)), hF: armAt(lerp(158, 108, k), lerp(10, 50, k)), fN: [14, 0], fF: [-14, 0], elbow: 1 };
};
/** the storm hits: turns away, forearms over the head */
const E_STORM: PF = (t) => ({ hip: [0, -196], lean: 22 + tw(t, 3, 15), head: 34, hN: [34, -92], hF: [18, -100], fN: [14, 0], fF: [-14, 0], elbow: -1 });

/** EGO's root depth below the pit surface (px) */
function egoDepth(t: number): number {
  if (t < LANDF) return 0;
  if (t < 34) return landDepth("ego", t);
  if (t >= 405 && t < 452) { // the heave lifts him a little, he slams face-first AT the surface, then sinks to 75%
    const d0 = sunk("ego", 405) * SINK_PX, d1 = sunk("ego", 452) * SINK_PX;
    if (t < 420) return lerp(d0, 62, ease.inOut((t - 405) / 15));
    if (t < 438) return lerp(62, 65, (t - 420) / 18);
    return lerp(65, d1, ease.in((t - 438) / 14));
  }
  if (t < 285 || t >= 334) {
    let d = sunk("ego", t) * SINK_PX;
    if (t >= 834) d += 46 * ease.in((t - 834) / 10);
    return d;
  }
  if (t < 298) return D_EGO_PRE;
  if (t < 318) { // in the air: up fast, down accelerating
    const lift = t < 306 ? 46 * ease.out((t - 298) / 8) : 46 * (1 - ease.in((t - 306) / 12));
    return D_EGO_PRE - lift;
  }
  if (t < 323) return lerp(D_EGO_PRE, 0.55 * SINK_PX, ease.out((t - 318) / 5));
  return lerp(0.55 * SINK_PX, sunk("ego", 334) * SINK_PX, ease.inOut((t - 323) / 11));
}
/** root x: run, leap, then pinned so the HIP stays over the sand ring (world.tsx sandRing x = LAND_X) */
const rootX = (w: AW, t: number, pose: PoseX) => (t < TAKEOFF ? runX(w, t) : t < LANDF ? leapX(w, t) : LAND_X - pose.hip[0] * S);
const EGO_KEYS: Key[] = [
  [0, P_RUN("ego")], [TAKEOFF, P_RUN("ego")], [10, P_TAKEOFF], [14, P_AIR], [19, P_REACH], [LANDF, P_REACH], [24, P_IMPACT], [34, E_STUCK],
  [44, E_TEST], [52, E_TEST], [60, E_GRAB(0.6, 15)], [100, E_GRAB(0.85, 13)], [140, E_GRAB(1, 12)], [152, E_GRAB(1, 12)],
  [162, E_GRAB(0.1, 12, 1)], [165, E_GRAB(0.05, 12, 1)], [169, E_RIP], [172, E_RIP], [182, E_WOBBLE],
  [190, E_EASY], [222, E_EASY], [234, E_HIPS], [266, E_HIPS],
  [292, E_CROUCH], [297, E_CROUCH], [301, E_LAUNCH], [306, E_PEAK], [313, E_FALL], [318, E_FALL], [321, E_SLAM], [330, E_SLAM], [342, E_PUSH],
  [404, E_PUSH], [414, E_WINDUP], [420, E_WINDUP], [427, E_PLANT], [437, E_PLANT], [447, E_LIFTHEAD], [486, E_LIFTHEAD], [498, E_STRAIN],
  [510, E_RIPARMS], [522, E_POUND], [590, E_POUND], [606, E_HEAVE], [650, E_HEAVE], [668, E_MOUTH], [796, E_MOUTH], [812, E_STORM],
];
const egoFig = (t: number): Fig | null => {
  if (t >= 845) return null;
  let pose = seq(t, EGO_KEYS), y = PIT.y + egoDepth(t);
  if (t < LANDF) { y = lerp(GROUND_Y, PIT.y, clamp((t - TAKEOFF) / (LANDF - TAKEOFF))); pose = liftPose(pose, leapLift(t)); }
  const op = t < 838 ? 1 : 1 - clamp((t - 838) / 7);
  return mk("ego", rootX("ego", t, pose), y, pose, op, t < LANDF);
};

// ---------------------------------------------------------------- PANIC
/** frantic thrash: arms windmilling (angles from straight down, + = forward), head whipping, hips bucking, legs kicking */
const PN_THRASH = (per: number, lean0: number): PF => (t) => {
  const a = (360 * (t - 60)) / per + 30 * noise1(t * 0.2, 3);
  const b = a + 180 + 40 * noise1(t * 0.17, 4);
  return {
    hip: [7 * Math.sin(t * 0.31), -184 + 9 * Math.sin(t * 0.93) + tw(t, 2, 5)], lean: lean0 + 12 * Math.sin(t * 0.42) + 6 * noise1(t * 0.3, 6),
    head: 28 * Math.sin(t * 0.57) + 14 * noise1(t * 0.35, 7), hN: armAt(a, 28 + 22 * Math.sin(t * 0.7)), hF: armAt(b, 30 + 20 * Math.sin(t * 0.8 + 1)),
    fN: [18 + 24 * Math.sin(t * 0.7), -18 * Math.max(0, Math.sin(t * 0.7))], fF: [-16 - 22 * Math.sin(t * 0.7), -18 * Math.max(0, -Math.sin(t * 0.7))], elbow: 1,
  };
};
const PN_PANIC_LOOK: PF = (t) => ({ hip: [0, -182 + tw(t, 2, 8)], lean: 14 + tw(t, 4, 9), head: 30 + tw(t, 10, 10), hN: [26, -62], hF: [14, -68], fN: [16, 0], fF: [-16, 0], elbow: -1 });
const PN_SCREAM: PF = (t) => ({
  hip: [4 * Math.sin(t * 0.5), -190 + 6 * Math.sin(t * 1.1)], lean: -10 + 8 * Math.sin(t * 0.6), head: -38 + 12 * Math.sin(t * 1.25),
  hN: armAt(160 + 34 * Math.sin(t * 0.95), 22), hF: armAt(150 + 34 * Math.sin(t * 0.95 + 2.4), 30), fN: [18, -10 * Math.max(0, Math.sin(t))], fF: [-16, 0], elbow: 1,
});
/** sinking past the chest: arms pinned under the surface, only the shoulders and head can jerk */
const PN_TRAPPED: PF = (t) => ({ hip: [0, -186], lean: 13 * Math.sin(t * 0.83) + 4 * noise1(t * 0.5, 11), head: 30 * Math.sin(t * 0.61 + 1) - 8, hN: [44, 136], hF: [-30, 136], fN: [14, 0], fF: [-14, 0], elbow: 1 });
const PN_REACH: PF = (t) => ({ hip: [0, -188], lean: -8 + 5 * Math.sin(t * 0.9), head: -26 + 10 * Math.sin(t * 0.7), hN: armAt(164 + 12 * Math.sin(t * 0.75), 12 * Math.sin(t * 1.3)), hF: [-30, 136], fN: [14, 0], fF: [-14, 0], elbow: 1 });
const PN_HEL: PF = (t) => ({ hip: [0, -190], lean: -14 + 3 * Math.sin(t * 1.1), head: -46 + 4 * Math.sin(t * 1.4), hN: armAt(176 + 6 * Math.sin(t * 1.7), 10 + 14 * Math.max(0, Math.sin(t * 2.1))), hF: [-30, 136], fN: [14, 0], fF: [-14, 0], elbow: 1 });
const PN_AIR: PF = (t) => ({ ...P_AIR(t), hN: armAt(150 + 40 * Math.sin(t * 1.4), 20), hF: armAt(170 + 40 * Math.sin(t * 1.4 + 2), 20) });
const PANIC_KEYS: Key[] = [
  [0, P_RUN("panic")], [TAKEOFF, P_RUN("panic")], [10, P_TAKEOFF], [14, PN_AIR],
  [19, P_REACH], [LANDF, P_REACH], [24, P_IMPACT], [32, PN_PANIC_LOOK], [54, PN_PANIC_LOOK], [64, PN_THRASH(13, 10)], [86, PN_THRASH(13, 10)],
  [94, PN_SCREAM], [124, PN_SCREAM], [134, PN_THRASH(12, 12)], [236, PN_THRASH(12, 12)], [248, PN_THRASH(10, 32)], [294, PN_THRASH(10, 32)],
  [306, PN_TRAPPED], [336, PN_TRAPPED], [346, PN_REACH], [358, PN_REACH], [366, PN_HEL],
];
function panicDepth(t: number): number {
  if (t < LANDF) return 0;
  if (t < 34) return landDepth("panic", t);
  // thrashing: every kick bobs him up a little, then he drops further
  let d = sunk("panic", t) * SINK_PX + (t < 300 ? 5 * Math.sin(t * 0.93) : 0) - 14 * ease.inOut((t - 350) / 15);
  if (t > 370) d += 8 * ease.inOut((t - 370) / 15);
  if (t > 385) d += 100 * ease.in((t - 385) / 6); // the hand goes under: fully below the surface by 391
  return d;
}
const panicFig = (t: number): Fig | null => {
  if (t >= 394) return null;
  let pose = seq(t, PANIC_KEYS), y = PIT.y + panicDepth(t);
  if (t < LANDF) { y = lerp(GROUND_Y, PIT.y, clamp((t - TAKEOFF) / (LANDF - TAKEOFF))); pose = liftPose(pose, leapLift(t)); }
  return mk("panic", rootX("panic", t, pose), y, pose, 1, t < LANDF);
};

// ---------------------------------------------------------------- shared
const liftPose = (p: PoseX, px: number): PoseX => {
  const d = px / S, up = (v: V): V => [v[0], v[1] - d];
  return { ...p, hip: up(p.hip), fN: up(p.fN), fF: up(p.fF), kN: p.kN && up(p.kN), kF: p.kF && up(p.kF), eN: p.eN && up(p.eN), eF: p.eF && up(p.eF) };
};
const mk = (w: Who, x: number, y: number, pose: PoseX, op: number, shadow: boolean): Fig => ({
  id: "man", x, y, s: S, pose, flip: false, rot: 0, op, strain: 0, vx: 0, z: 1, neon: NEON[w], noShadow: !shadow,
});

export const actorsA = (who: Who, t: number): Fig[] => {
  const f = who === "ego" ? egoFig(t) : who === "panic" ? panicFig(t) : null;
  return f ? [f] : [];
};
const figA = (who: Who, t: number) => actorsA(who, t)[0] ?? null;

/** lane-local point just above the head (HUD bubble anchor); kept above the sand while the head is under */
export const headA = (who: Who, t: number): V | null => {
  const f = figA(who, t);
  if (!f) return null;
  const J = figJoints(f);
  return [J.top[0], Math.min(J.top[1] - 6, PIT.y - 14)];
};
/** lane-local hip point (FX splashes / WORLD mound); after the figure is gone: its last place */
export const hipA = (who: Who, t: number): V | null => {
  const f = figA(who, t) ?? figA(who, who === "ego" ? 844 : 393);
  return f ? figJoints(f).hip : null;
};

// ---------------------------------------------------------------- held: wet sand caked on what came out of the sand
const SAND = "#a07c4e", SAND_DK = "#6e5232";
const Coat: React.FC<{ a: V; b: V; w: number; op: number }> = ({ a, b, w, op }) => {
  const d = `M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
  return (
    <g opacity={op} strokeLinecap="round" fill="none">
      <path d={d} stroke={SAND_DK} strokeWidth={w + 2} />
      <path d={d} stroke={SAND} strokeWidth={w} />
    </g>
  );
};
export const HeldA: React.FC<{ who: Who; t: number }> = ({ who, t }) => {
  const f = figA(who, t);
  if (!f) return null;
  const J = figJoints(f), w = 21 * S;
  const lp = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  if (who === "ego" && t >= 168 && t < 322) {
    // the leg he ripped out: wet sand from mid-shin to the foot
    return <Coat a={lp(J.kneeN, J.footN, 0.45)} b={J.footN} w={w} op={clamp((t - 168) / 3)} />;
  }
  if (who === "ego" && t >= 506) {
    // forearms dug out of the sand after the face-plant
    return <g opacity={f.op}><Coat a={lp(J.elbowF, J.handF, 0.4)} b={J.handF} w={w * 0.95} op={1} /><Coat a={lp(J.elbowN, J.handN, 0.4)} b={J.handN} w={w} op={1} /></g>;
  }
  if (who === "panic" && t >= 252) {
    const op = clamp((t - 252) / 10);
    return <g><Coat a={lp(J.elbowF, J.handF, 0.55)} b={J.handF} w={w * 0.95} op={op} /><Coat a={lp(J.elbowN, J.handN, 0.55)} b={J.handN} w={w} op={op} /></g>;
  }
  return null;
};
