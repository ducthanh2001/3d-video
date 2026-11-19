// "Pressure can crush you. Or lift you." v4 - the single continuous scene (780 frames, 30 fps). Timing lives in ./events.ts.
// Side view of a deep, dark quarry pit at dusk. Left: the cliff; three grey MOCKERS on its ledge (y = LEDGE) with the giant PRESSURE
// rock at the edge from frame 0. Right: the near wall of the pit. YOU on the floor (y = FLOOR), 990 px below the rim.
// World px = screen px / 0.92 around the frame-0 camera (560, 960, z 0.92), which is also the last frame (loop).
//
// Beat 1 (0-150): YOU'LL FAIL flattens him; the long effortful lift; he dumps it beside him.
// Beat 2 (150-280): he picks it up AGAIN, holds it overhead and shouts "THROW IT ALL DOWN."; "GLADLY."
// Beat 3 (280-608): every rock they throw lands on the tower in his hands, each one bigger, each word bigger; he buckles, goes down
//   on one knee twice and gets back up; the PRESSURE rock pins him to his knees (slow motion); he rises glowing and flings the whole
//   tower against the wall, where the rocks stack into steps (PRESSURE at the bottom, YOU'LL FAIL on top); he runs up them and leaps
//   onto the rim on the drop: sunrise.
// Beat 4 (608-780): "HOW?" "THOSE ARE OUR ROCKS." "THANKS FOR THE PRESSURE." Title. They step back. Camera back to frame 0.
import React from "react";
import { V, clamp, ease, hash, lerp, rng } from "../../kit/core";
import { BONE, HIP_H, Hero, LOOK_GREY, LOOK_WHITE, POSES, Pose, mixPose, solvePose } from "../../kit/hero";
import { EMOTE, act } from "../../kit/acting";
import { Cam, CamKey, CamState, Flash, camAt } from "../../kit/camera";
import { Crack, Dust, Glow, ImpactRing, Particles, Rays, Sparks } from "../../kit/fx";
import { CATCHES, FLIGHT, GR, LIFT_FRAMES, Q, R0 } from "./events";

const H = HIP_H, AR = BONE.uArm + BONE.fArm;
const GOLD = "#f2b640", RED = "#ff4b3e", WHITE = "#f4f4f2", INK = "#0b0b0d";
const COND = 'Impact, "Arial Narrow", "Segoe UI", sans-serif';
const SANS = '"Segoe UI", Arial, sans-serif';

// ---------------------------------------------------------------- layout (world px)
const FLOOR = 1640, LEDGE = 560, EDGE = 380;
const S = 0.7; // YOU
const MX = [-20, 45, 110], MS = [0.66, 0.66, 0.74]; // mockers
const YOU_X0 = 940, YOU_X1 = 940, BASE_X = 830; // YOU stays at x 940; YOU'LL FAIL is dumped at BASE_X for good
const HALF = (r: number) => r * 0.82, HT = (r: number) => r * 1.64;
const G0: V = [262, LEDGE - HALF(GR) + 2];
const LAND_X = 300;

const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
const W = (x: number, y: number, s: number, flip: boolean, p: V): V => [x + (flip ? -1 : 1) * s * p[0], y + s * p[1]];
const mid = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const rotV = (v: V, deg: number): V => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
const trem = (f: number, amp: number, ph = 0) => (Math.sin(f * 2.3 + ph) + Math.sin(f * 3.7 + 1.3 + ph)) * 0.5 * amp;
const hexMix = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], clamp(t)))).join(",")})`;
};
const dawn = (f: number) => sm(Q.drop - 4, Q.drop + 26, f);

// ---------------------------------------------------------------- the tower (in his hands) and the diagonal steps
/** tower order (bottom to top in his hands): 0..4 = the catches, 5 = PRESSURE */
const TOWER = [
  ...CATCHES.map((c) => ({ r: c.r, label: c.label, seed: c.seed })),
  { r: GR, label: "PRESSURE", seed: 9 },
];
const landOf = (j: number) => (j === 5 ? Q.slow1 : CATCHES[j].land);
/** the steps: k = 0 is YOU'LL FAIL on the floor; k = 1..6 are tower rocks 0..5, each resting on the upper-left shoulder of the one
 *  below, climbing diagonally to the wall (PRESSURE, the biggest, wedged against the wall at the top) */
const SR = [R0, ...TOWER.map((t) => t.r)];
const stair = (k: number): V => {
  let p: V = [BASE_X, FLOOR - HALF(R0) + 2];
  for (let i = 1; i <= k; i++) p = [p[0] - 0.3125 * (SR[i - 1] + SR[i]), p[1] - 0.705 * (SR[i - 1] + SR[i])];
  return p;
};
/** where a foot goes on step k: the exposed tread right of the centre */
const stairTop = (k: number): V => { const s = stair(k); return [s[0] + SR[k] * 0.22, s[1] - HALF(SR[k]) + 6]; };
const stairLand = (k: number) => Q.burst + 6 + k * 2;

// ---------------------------------------------------------------- poses
const P = {
  brace: (): Pose => ({ hip: [0, -H + 34], lean: -8, head: -34, hN: [34, -120], hF: [10, -114], elbow: -1, fN: [40, 0], fF: [-40, 0] }),
  lookUp: (): Pose => ({ hip: [0, -H], lean: -4, head: -30, hN: [20, AR - 14], hF: [-8, AR - 14], fN: [22, 0], fF: [-22, 0] }),
  pushHalf: (): Pose => mixPose(EMOTE.flatFront(), EMOTE.pushUp(), 0.5),
  kneeLift: (): Pose => ({ hip: [-6, -104], lean: 10, head: 34, hN: [22, -120], hF: [2, -116], elbow: -1, fN: [70, 0], fF: [-92, -4] }),
  standLift: (): Pose => ({ hip: [0, -H + 44], lean: 4, head: 36, hN: [16, -128], hF: [-4, -126], elbow: -1, fN: [46, 0], fF: [-46, 0] }),
  buckled: (): Pose => ({ hip: [0, -H + 76], lean: 8, head: 44, hN: [18, -112], hF: [-2, -110], elbow: -1, fN: [52, 0], fF: [-52, 0] }),
  locked: (): Pose => ({ hip: [0, -H + 14], lean: 0, head: 30, hN: [10, -139], hF: [-8, -138], elbow: -1, fN: [50, 0], fF: [-50, 0] }),
  kneeHold: (): Pose => ({ hip: [-6, -100], lean: 12, head: 46, hN: [20, -112], hF: [0, -108], elbow: -1, fN: [72, 0], fF: [-90, -4] }),
  pinned: (): Pose => ({ hip: [-4, -66], lean: 26, head: 54, hN: [30, -92], hF: [12, -88], elbow: -1, fN: [-78, -2], fF: [-90, -4] }),
  dump: (): Pose => ({ hip: [6, -H + 40], lean: 34, head: 10, hN: [110, 40], hF: [96, 50], elbow: 1, fN: [56, 0], fF: [-44, 0] }),
  pick: (): Pose => ({ hip: [-6, -H + 74], lean: 40, head: 24, hN: [96, 96], hF: [80, 102], elbow: 1, fN: [50, 0], fF: [-44, 0] }),
  holdShout: (f: number): Pose => { const k = Math.sin(f * 0.9) * 3; return { hip: [0, -H + 18], lean: -6, head: -24 + k, hN: [12, -138], hF: [-6, -137], elbow: -1, fN: [50, 0], fF: [-50, 0] }; },
  fling: (): Pose => ({ hip: [14, -H + 30], lean: 30, head: -6, hN: [AR - 4, -50], hF: [AR - 16, -30], elbow: -1, fN: [70, 0], fF: [-56, 0] }),
  tall: (f: number): Pose => { const b = Math.sin(f * 0.08); return { hip: [0, -H + b * 1.2], lean: -4, head: -8, hN: [20, AR - 26], hF: [-8, AR - 26], elbow: 1, fN: [32, 0], fF: [-32, 0] }; },
  thanks: (): Pose => ({ hip: [0, -H], lean: -6, head: -10, hN: [30, 40], hF: [-90, 70], elbow: 1, fN: [32, 0], fF: [-32, 0] }),
  // mockers
  laugh: (f: number, ph: number): Pose => { const b = Math.sin(f * 0.55 + ph); return { hip: [0, -H + 8 + Math.abs(b) * 4], lean: -14 + b * 8, head: -26 + b * 6, hN: [36, 22], hF: [26, 32], elbow: 1, fN: [22, 0], fF: [-22, 0] }; },
  watch: (f: number, ph: number): Pose => { const b = Math.sin(f * 0.08 + ph); return { hip: [0, -H + 6 + b], lean: 16, head: 34, hN: [20, AR - 14], hF: [-6, AR - 14], fN: [20, 0], fF: [-20, 0] }; },
  pointDown: (): Pose => ({ hip: [0, -H + 4], lean: 14, head: 30, hN: [AR - 30, 56], hF: [-10, AR - 20], fN: [26, 0], fF: [-22, 0] }),
  mPick: (): Pose => ({ hip: [-6, -H + 70], lean: 46, head: 20, hN: [60, 150], hF: [44, 152], elbow: 1, fN: [40, 0], fF: [-36, 0] }),
  over: (): Pose => ({ hip: [0, -H + 6], lean: -12, head: -4, hN: [-14, -132], hF: [-30, -126], elbow: -1, fN: [34, 0], fF: [-38, 0] }),
  throw: (): Pose => ({ hip: [12, -H + 14], lean: 28, head: 14, hN: [AR - 6, 36], hF: [AR - 18, 50], elbow: 1, fN: [54, 0], fF: [-30, 0] }),
  peer: (): Pose => ({ hip: [0, -H + 30], lean: 44, head: 40, hN: [30, 100], hF: [16, 104], elbow: 1, fN: [36, 0], fF: [-30, 0] }),
  cross: (): Pose => ({ hip: [0, -H], lean: -4, head: 20, hN: [46, 34], hF: [40, 40], elbow: 1, fN: [24, 0], fF: [-24, 0] }),
  shrug: (): Pose => ({ hip: [0, -H], lean: -4, head: -10, hN: [62, 6], hF: [-42, 10], elbow: -1, fN: [24, 0], fF: [-24, 0] }),
  up: (): Pose => ({ hip: [0, -H], lean: -14, head: -46, hN: [40, 20], hF: [20, 30], elbow: 1, fN: [26, 0], fF: [-26, 0] }),
  back: (): Pose => ({ hip: [0, -H], lean: -14, head: -4, hN: [44, -26], hF: [30, -10], elbow: -1, fN: [24, 0], fF: [-24, 0] }),
};
const shake = (p: Pose, f: number, k: number): Pose => k <= 0 ? p : ({
  ...p,
  hip: [p.hip[0] + trem(f, 2 * k, 4), p.hip[1] + trem(f, 4 * k, 1)],
  hN: [p.hN[0] + trem(f, 6 * k, 2), p.hN[1] + trem(f, 5 * k, 3)],
  hF: [p.hF[0] + trem(f, 6 * k, 5), p.hF[1] + trem(f, 5 * k, 6)],
  head: p.head + trem(f, 4 * k, 7),
});
const bell = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI));

// ---------------------------------------------------------------- YOU
type Fig = { x: number; y: number; pose: Pose; flip: boolean; rot?: number; rotAt?: V; glow?: number };
const B1 = (t: number): Pose => act(t, [
  { at: 0, pose: P.lookUp() },
  { at: 2, pose: P.brace(), move: 8 },
  { at: Q.hit, pose: EMOTE.flatFront(), move: 3 },
  { at: Q.hit + 18, pose: P.pushHalf(), move: 10 },
  { at: Q.hit + 32, pose: EMOTE.pushUp(), move: 8 },
  { at: Q.kneel0, pose: P.kneeLift(), move: 16 },
  { at: Q.stand0, pose: P.standLift(), move: 14 },
  { at: Q.buckle, pose: P.buckled(), move: 5 },
  { at: Q.buckle + 5, pose: P.locked(), move: 11 },
  { at: Q.heave, pose: P.dump(), move: 6 },
  { at: Q.pant, pose: EMOTE.handsOnKnees(), move: 8 },
  { at: Q.turn, pose: EMOTE.resolve(), move: 8 },
]);
const strain1 = (f: number) => (f < Q.hit + 16 || f > Q.heave + 2 ? 0 : f < Q.stand0 ? 0.7 : f < Q.buckle ? 1 : f < Q.lock ? 1.25 : 0.6);
/** how many rocks are on the tower */
const loadAt = (f: number) => CATCHES.filter((c) => f >= c.land).length + (f >= Q.slow1 ? 1 : 0);
/** holding the tower: more bent with each rock, a dip on every landing, two drops to one knee, pinned by PRESSURE */
const holdPose = (f: number): Pose => {
  const n = CATCHES.filter((c) => f >= c.land).length;
  let p = mixPose(P.locked(), P.standLift(), Math.min(1, n / 4));
  for (const c of CATCHES) {
    const u = f - c.land;
    if (u < 0) continue;
    if (!c.knee) p = mixPose(p, P.buckled(), 0.85 * bell(u / 16));
    else if (u < 46) {
      const down = sm(0, 6, u), up = u < 26 ? 0 : clamp(Math.floor((u - 26) / 7) * 0.34 + ease.inOut(((u - 26) % 7) / 4) * 0.34); // gets up in stages
      p = mixPose(p, P.kneeHold(), down * (1 - Math.min(1, up)));
    }
  }
  if (f >= Q.pinned) {
    const u = f - Q.pinned;
    const pin = mixPose(p, P.pinned(), sm(0, 5, u));
    if (f < Q.rise0) return pin;
    const k = f - Q.rise0; // stages: pinned -> one knee -> standing
    return k < 7 ? mixPose(P.pinned(), P.kneeHold(), sm(0, 6, k)) : mixPose(P.kneeHold(), P.standLift(), sm(7, 13, k));
  }
  return p;
};
const holdStrain = (f: number) => (f >= Q.pinned && f < Q.rise0 ? 1.8 : 0.8 + 0.18 * CATCHES.filter((c) => f >= c.land).length);

const quickHop = (f: number, at: number, A: V, B: V, n = 9): Fig => {
  const t = clamp((f - at) / n);
  const y = A[1] + (B[1] - A[1]) * (1 - (1 - t) * (1 - t)) - 36 * Math.sin(t * Math.PI);
  const pose = t < 0.5 ? mixPose(POSES.jumpAir(), POSES.tuck(), t / 0.5 * 0.6) : mixPose(mixPose(POSES.jumpAir(), POSES.tuck(), 0.6), POSES.jumpLoad(), (t - 0.5) / 0.5);
  return { x: lerp(A[0], B[0], t), y, pose, flip: true, glow: 0.7 };
};
const P_READY = (f: number): Pose => { const b = Math.sin(f * 0.09); return { hip: [0, -H + 24 + b * 1.5], lean: -6, head: -32, hN: [26, -126], hF: [6, -122], elbow: -1, fN: [46, 0], fF: [-46, 0] }; };
const P_SHOUT = (f: number): Pose => { const k = Math.sin(f * 0.9) * 4; return { hip: [0, -H + 6], lean: -16, head: -34 + k, hN: [74, -70 + k], hF: [-62, -58 + k], elbow: -1, fN: [34, 0], fF: [-34, 0] }; };
const youAt = (f: number): Fig => {
  if (f < Q.turn) return { x: YOU_X0, y: FLOOR, pose: shake(B1(f), f, strain1(f)), flip: true };
  if (f < Q.shout[0]) return { x: YOU_X0, y: FLOOR, pose: act(f - Q.turn, [{ at: 0, pose: EMOTE.resolve() }, { at: 10, pose: { ...EMOTE.resolve(), head: -30 }, move: 8 }]), flip: true };
  if (f < Q.ready) return { x: YOU_X0, y: FLOOR, pose: mixPose({ ...EMOTE.resolve(), head: -30 }, P_SHOUT(f), sm(Q.shout[0], Q.shout[0] + 6, f)), flip: true };
  const first = CATCHES[0].land;
  if (f < first) return { x: YOU_X0, y: FLOOR, pose: mixPose(P_SHOUT(f), P_READY(f), sm(Q.ready, Q.ready + 8, f)), flip: true };
  if (f < Q.burst) {
    const glow = f >= Q.rise0 ? sm(Q.rise0, Q.burst, f) : 0;
    return { x: YOU_X1, y: FLOOR, pose: shake(holdPose(f), f, holdStrain(f) * (1 - glow * 0.6)), flip: true, glow };
  }
  if (f < Q.hops[0]) return { x: YOU_X1, y: FLOOR, pose: act(f - Q.burst, [{ at: 0, pose: P.standLift() }, { at: 0, pose: P.fling(), move: 4 }, { at: 9, pose: POSES.jumpLoad(), move: 4 }]), flip: true, glow: 1 };
  const path: V[] = [[YOU_X1, FLOOR], ...[0, 1, 2, 3, 4, 5, 6].map(stairTop)];
  for (let i = 0; i < Q.hops.length; i++) if (f < Q.hops[i] + 7) return quickHop(f, Q.hops[i], path[i], path[i + 1], 7);
  if (f < Q.drop) return { x: path[7][0], y: path[7][1], pose: POSES.jumpLoad(), flip: true, glow: 1 };
  return airborne(f);
};
const airborne = (f: number): Fig => {
  const T = Q.land - Q.drop, t = Math.min(f - Q.drop, T), [x0, y0] = stairTop(6);
  const v = 32, g = (2 * (LEDGE - y0 + v * T)) / (T * T);
  const x = lerp(x0, LAND_X, t / T), y = y0 - v * t + 0.5 * g * t * t;
  if (f < Q.land) {
    const k = t / T;
    const pose = k < 0.5 ? mixPose(POSES.jumpAir(), POSES.tuck(), sm(0.1, 0.5, k)) : mixPose(POSES.tuck(), POSES.jumpAir(), sm(0.55, 0.9, k));
    return { x, y, pose, flip: true, rot: -360 * ease.inOut(clamp((f - (Q.drop + 4)) / 20)), rotAt: W(x, y, S, true, [0, -H * 0.8]), glow: 1 };
  }
  const pose = act(f - Q.land, [{ at: 0, pose: POSES.jumpLoad() }, { at: 7, pose: EMOTE.resolve(), move: 9 }, { at: 20, pose: P.tall(f), move: 8 }]);
  if (f >= Q.thanks[0] - 4 && f < Q.thanks[1]) return { x: LAND_X, y: LEDGE, pose: mixPose(P.tall(f), P.thanks(), sm(Q.thanks[0] - 4, Q.thanks[0] + 4, f) * (1 - sm(Q.thanks[1] - 8, Q.thanks[1], f))), flip: true, glow: 1 };
  return { x: LAND_X, y: LEDGE, pose: f > Q.land + 28 ? P.tall(f) : pose, flip: true, glow: 1 };
};
const youHands = (f: number): V => { const y = youAt(f), j = solvePose(y.pose); return W(y.x, y.y, S, y.flip, mid(j.wN, j.wF)); };

// ---------------------------------------------------------------- mockers
const throwsOf = (i: number) => CATCHES.filter((c) => c.who === i);
const basePose = (i: number, f: number): Pose => {
  const ph = i * 1.7;
  if (i === 2 && f < Q.firstRel + 22) return act(f, [{ at: 0, pose: P.over() }, { at: Q.firstRel - 4, pose: P.throw(), move: 4 }, { at: Q.firstRel + 8, pose: P.laugh(f, ph), move: 10 }]);
  if (f < Q.stayDown[0] - 2) return P.laugh(f, ph);
  if (f < Q.stayDown[1] + 4) return i === 1 ? act(f - (Q.stayDown[0] - 2), [{ at: 0, pose: P.laugh(f, ph) }, { at: 0, pose: P.pointDown(), move: 6 }]) : P.laugh(f, ph);
  if (f < Q.shout[0]) return P.watch(f, ph);
  if (f < Q.gladly[0]) return [EMOTE.rubNeck(), P.peer(), P.cross()][i];
  if (f < 282) return i === 1 ? P.shrug() : P.laugh(f, ph);
  if (f < Q.slow1) return P.watch(f, ph);
  if (f < Q.burst) return P.laugh(f, ph); // they think he is finished
  if (f < Q.burst + 16) return mixPose(P.laugh(f, ph), EMOTE.shieldUp(), sm(Q.burst, Q.burst + 4, f));
  if (f < Q.drop) return i === 0 ? EMOTE.handsOnHead() : P.peer();
  if (f < Q.land) return mixPose(P.peer(), P.up(), sm(Q.drop, Q.drop + 10, f));
  if (f < Q.ours[0]) return i === 0 ? mixPose(P.up(), EMOTE.handsOnHead(), sm(Q.land, Q.land + 6, f)) : mixPose(P.up(), P.back(), sm(Q.land, Q.land + 8, f));
  if (f < Q.ours[1]) return i === 1 ? mixPose(P.back(), P.peer(), sm(Q.ours[0], Q.ours[0] + 8, f)) : i === 0 ? EMOTE.handsOnHead() : P.back();
  return mixPose(i === 1 ? P.peer() : i === 0 ? EMOTE.handsOnHead() : P.back(), P.back(), sm(Q.ours[1], Q.ours[1] + 8, f));
};
const mockerPose = (i: number, f: number): Pose => {
  const windows: number[] = throwsOf(i).map((c) => c.land - FLIGHT);
  if (i === 2) windows.push(Q.giantRel);
  for (const rel of windows) {
    const u = f - (rel - 26);
    if (u >= 0 && u < 40) {
      const base = basePose(i, f);
      return act(u, [{ at: 0, pose: base }, { at: 0, pose: P.mPick(), move: 6 }, { at: 12, pose: P.over(), move: 8 }, { at: 22, pose: P.throw(), move: 4 }, { at: 32, pose: base, move: 8 }]);
    }
  }
  return basePose(i, f);
};
const mockerX = (i: number, f: number) => {
  const st = (f0: number) => 46 * ease.inOut(clamp((f - f0) / 12));
  return MX[i] - st(Q.step1 + (2 - i) * 3) - st(Q.step2 + (2 - i) * 3);
};
const mockerHands = (i: number, f: number): V => { const j = solvePose(mockerPose(i, f)); return W(mockerX(i, f), LEDGE, MS[i], false, mid(j.wN, j.wF)); };

// ---------------------------------------------------------------- rock positions
const slowT = (f: number) => (f < Q.slow0 ? f : f < Q.slow1 ? Q.slow0 + 0.3 * (f - Q.slow0) : Q.slow0 + 0.3 * (Q.slow1 - Q.slow0) + (f - Q.slow1));
/** a rock's place in the tower at frame f (j = tower index) */
const towerPos = (j: number, f: number): { c: V; rot: number } => {
  const base = youHands(f), n = loadAt(f);
  const sway = (0.4 + 0.7 * n) * Math.sin(f * 0.13) + trem(f, 0.25 * n, 2);
  let below = 0;
  for (let k = 0; k < j; k++) below += HT(TOWER[k].r) - 6;
  const off: V = [(hash(j * 3 + 1) - 0.5) * 16, -(below + HALF(TOWER[j].r) - 4)];
  const u = f - landOf(j), bounce = u >= 0 && u < 7 ? -10 * Math.sin((u / 7) * Math.PI) : 0;
  const p = rotV([off[0], off[1] + bounce], sway);
  return { c: [base[0] + p[0], base[1] + p[1]], rot: (hash(j * 5) - 0.5) * 30 + sway };
};
/** YOU'LL FAIL: the frame-0 throw, his back, his hands, then dumped on the floor for good (the base step) */
const r0At = (f: number): { c: V; rot: number } => {
  const held = (ff: number): V => { const h = mockerHands(2, ff); return [h[0], h[1] - R0 * 0.55]; };
  if (f < Q.firstRel) return { c: held(f), rot: 0 };
  const a = held(Q.firstRel), TF = Q.hit - Q.firstRel, b: V = [YOU_X0 - 8, FLOOR - 255 - HALF(R0)], gF = 1.6, vy0 = (b[1] - a[1] - 0.5 * gF * TF * TF) / TF;
  const fly = (ff: number): V => { const t = ff - Q.firstRel; return [lerp(a[0], b[0], t / TF), a[1] + vy0 * t + 0.5 * gF * t * t]; };
  if (f < Q.hit) return { c: fly(f), rot: (f - Q.firstRel) * 9 };
  const rest: V = stair(0);
  if (f >= Q.rockLand) { const u = f - Q.rockLand; return { c: [rest[0], rest[1] - (u < 7 ? 8 * Math.sin((u / 7) * Math.PI) : 0)], rot: 6 }; }
  const fig = youAt(Math.min(f, Q.heaveRel)), jt = solvePose(fig.pose);
  const back = W(fig.x, fig.y, S, fig.flip, mid(jt.hip, jt.sh)), hands = W(fig.x, fig.y, S, fig.flip, mid(jt.wN, jt.wF));
  const support = (): V => { const k = sm(Q.kneel0, Q.kneel0 + 14, Math.min(f, Q.heaveRel)); return [lerp(back[0], hands[0], k), lerp(back[1] - 12 - HALF(R0), hands[1] - HALF(R0) + 4, k)]; };
  if (f < Q.hit + 3) { const k = (f - Q.hit) / 3; const p0 = fly(Q.hit), p1 = support(); return { c: [lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k)], rot: 54 }; }
  if (f < Q.heaveRel) return { c: support(), rot: 54 + trem(f, 2 * strain1(f)) };
  const rel = support(), T = Q.rockLand - Q.heaveRel, t = f - Q.heaveRel, vy = (rest[1] - rel[1] - 0.9 * T * T) / T;
  return { c: [lerp(rel[0], rest[0], t / T), rel[1] + vy * t + 0.9 * t * t], rot: lerp(54, 6, t / T) };
};
/** where tower rock j is at frame f (thrown, held, flung onto the steps), or null before it is in play */
const rockAt = (j: number, f: number): { c: V; rot: number } | null => {
  if (f >= Q.burst) {
    const k = j + 1, dst = stair(k), L = stairLand(k), from = towerPos(j, Q.burst);
    if (f >= L) { const u = f - L; return { c: [dst[0], dst[1] - (u < 6 ? 8 * Math.sin((u / 6) * Math.PI) : 0)], rot: (hash(k * 11) - 0.5) * 16 }; }
    const T = L - Q.burst, t = f - Q.burst, g = 1.4, vy = (dst[1] - from.c[1] - 0.5 * g * T * T) / T;
    return { c: [lerp(from.c[0], dst[0], t / T), from.c[1] + vy * t + 0.5 * g * t * t], rot: from.rot - t * 18 };
  }
  if (j === 5) {
    // PRESSURE: waits at the edge, the big one lifts it overhead, throws it; slow motion onto the tower
    const held = (ff: number): V => { const h = mockerHands(2, ff); return [h[0], h[1] - GR * 0.55]; };
    const pickAt = Q.giantRel - 26 + 6;
    if (f < pickAt) return { c: G0, rot: 0 };
    if (f < Q.giantRel) { const k = sm(pickAt, pickAt + 8, f), h = held(f); return { c: [lerp(G0[0], h[0], k), lerp(G0[1], h[1], k)], rot: 0 }; }
    if (f >= Q.slow1) return towerPos(5, f);
    const a = held(Q.giantRel), b = towerPos(5, Q.slow1).c, t = slowT(f) - Q.giantRel, T = slowT(Q.slow1) - Q.giantRel;
    const g = 1.2, vy = (b[1] - a[1] - 0.5 * g * T * T) / T;
    return { c: [lerp(a[0], b[0], t / T), a[1] + vy * t + 0.5 * g * t * t], rot: -t * 6 };
  }
  const c = CATCHES[j], rel = c.land - FLIGHT;
  if (f < rel - 18) return null;
  if (f < rel) { const h = mockerHands(c.who, f); return { c: [h[0], h[1] - c.r * 0.55], rot: 0 }; }
  if (f >= c.land) return towerPos(j, f);
  const h = mockerHands(c.who, rel), a: V = [h[0], h[1] - c.r * 0.55], b = towerPos(j, c.land).c, t = f - rel;
  const g = 1.4, vy = (b[1] - a[1] - 0.5 * g * FLIGHT * FLIGHT) / FLIGHT;
  return { c: [lerp(a[0], b[0], t / FLIGHT), a[1] + vy * t + 0.5 * g * t * t], rot: -(c.land - f) * 12 };
};

// ---------------------------------------------------------------- drawing: rocks
const rockPts = (r: number, seed: number): V[] => {
  const R = rng(seed);
  return Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; const k = 0.86 + R() * 0.16; return [Math.cos(a) * r * k, Math.sin(a) * r * k * 0.86] as V; });
};
const RockShape: React.FC<{ c: V; r: number; rot?: number; label?: string; seed: number }> = ({ c, r, rot = 0, label, seed }) => {
  const pts = rockPts(r, seed), d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ") + " Z";
  const size = label ? Math.min(r * 0.52, (r * 1.85) / (label.length * 0.48)) : 0;
  return (
    <g transform={`translate(${c[0]} ${c[1]})`}>
      <g transform={`rotate(${rot})`}>
        <path d={d} fill="#77767f" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        <path d={d} fill="url(#lf-rockshade)" />
        <path d={`M${-r * 0.5} ${-r * 0.42} Q${-r * 0.1} ${-r * 0.7} ${r * 0.35} ${-r * 0.5}`} fill="none" stroke="#fff" strokeOpacity={0.26} strokeWidth={r * 0.1} strokeLinecap="round" />
        <path d={`M${r * 0.3} ${r * 0.1} l${r * 0.16} ${r * 0.14} l${-r * 0.05} ${r * 0.18} M${-r * 0.55} ${r * 0.2} l${r * 0.12} ${-r * 0.1}`} fill="none" stroke={INK} strokeOpacity={0.45} strokeWidth={2.5} />
      </g>
      {label && <text x={0} y={size * 0.36} textAnchor="middle" fontFamily={COND} fontSize={size} letterSpacing={0.5} fill={RED} stroke="#000" strokeWidth={size * 0.15} paintOrder="stroke" strokeLinejoin="round">{label}</text>}
    </g>
  );
};

// ---------------------------------------------------------------- set: a deep, dark pit
const Strata: React.FC<{ id: string; d: string; x0: number; x1: number; y0: number; y1: number; seed: number; gap?: number; a?: number }> = ({ id, d, x0, x1, y0, y1, seed, gap = 64, a = 1 }) => {
  const R = rng(seed), lines: string[] = [], fis: string[] = [], hi: string[] = [];
  for (let y = y0 + gap * 0.6; y < y1; y += gap * (0.7 + R() * 0.6)) {
    let x = x0, yy = y, pts = `M${x} ${yy.toFixed(1)}`, hp = `M${x} ${(yy + 5).toFixed(1)}`;
    const tilt = (R() - 0.5) * 0.08;
    while (x < x1) { x += 40 + R() * 50; yy += (R() - 0.5) * 16 + tilt * 60; pts += ` L${x.toFixed(1)} ${yy.toFixed(1)}`; hp += ` L${x.toFixed(1)} ${(yy + 5).toFixed(1)}`; }
    lines.push(pts); hi.push(hp);
  }
  for (let i = 0; i < Math.round((x1 - x0) / 110); i++) {
    let x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0), q = `M${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let k = 0; k < 4; k++) { x += (R() - 0.5) * 22; y += 30 + R() * 50; q += ` L${x.toFixed(1)} ${y.toFixed(1)}`; }
    fis.push(q);
  }
  return (
    <g opacity={a}>
      <defs><clipPath id={id}><path d={d} /></clipPath></defs>
      <g clipPath={`url(#${id})`} fill="none" strokeLinejoin="round" strokeLinecap="round">
        {hi.map((q, i) => <path key={`h${i}`} d={q} stroke="#fff" strokeOpacity={0.05} strokeWidth={4} />)}
        {lines.map((q, i) => <path key={i} d={q} stroke={INK} strokeOpacity={0.6} strokeWidth={3} />)}
        {fis.map((q, i) => <path key={`f${i}`} d={q} stroke={INK} strokeOpacity={0.55} strokeWidth={2.5} />)}
      </g>
    </g>
  );
};
const RIDGE_TOP = "M380 820 L460 780 L540 800 L620 750 L700 772 L790 736 L860 760 L940 730 L1010 752 L1100 726 L1700 740";
const NEAR: V[] = [[1700, 676], [1006, 690], [986, 790], [1012, 920], [990, 1050], [1016, 1190], [994, 1330], [1012, 1450], [996, 1580], [1008, 1650], [1000, FLOOR + 600], [1700, FLOOR + 600]];
const Crow: React.FC<{ f: number; cx: number; cy: number; r: number; ph: number }> = ({ f, cx, cy, r, ph }) => {
  const a = f * 0.03 + ph, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.35, w = 14 + 6 * Math.sin(f * 0.5 + ph);
  return <path d={`M${x - w} ${y - 4} Q${x - w / 2} ${y - 10} ${x} ${y} Q${x + w / 2} ${y - 10} ${x + w} ${y - 4}`} fill="none" stroke="#050507" strokeWidth={4} strokeLinecap="round" />;
};
const Set: React.FC<{ f: number }> = ({ f }) => {
  const g = dawn(f), gid = Math.round(g * 20); // gradient ids carry the light state so two frames can share one svg (thumbnail)
  const sunY = lerp(880, 640, sm(Q.drop - 2, Q.drop + 34, f));
  const cliff: V[] = [[-900, LEDGE], [EDGE, LEDGE], [392, 650], [376, 760], [400, 880], [384, 1000], [404, 1120], [388, 1240], [406, 1360], [392, 1460], [408, 1580], [396, 1650], [410, FLOOR], [410, FLOOR + 600], [-900, FLOOR + 600]];
  const cliffD = `M${cliff.map((p) => p.join(" ")).join(" L")} Z`, nearD = `M${NEAR.map((p) => p.join(" ")).join(" L")} Z`;
  const ridge = `${RIDGE_TOP} L1700 ${FLOOR + 10} L380 ${FLOOR + 10} Z`;
  const R = rng(77), SP = rng(91);
  return (
    <g>
      <defs>
        <linearGradient id={`lf-sky${gid}`} x1="0" y1="-1400" x2="0" y2="860" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={hexMix("#040509", "#1d2142", g)} />
          <stop offset="0.6" stopColor={hexMix("#15132a", "#5a4060", g)} />
          <stop offset="0.86" stopColor={hexMix("#2e1d2c", "#c86a48", g)} />
          <stop offset="1" stopColor={hexMix("#4a2630", "#ffbe62", g)} />
        </linearGradient>
        <linearGradient id={`lf-back${gid}`} x1="0" y1="740" x2="0" y2={FLOOR} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={hexMix("#1d1922", "#5a3a30", g)} /><stop offset="0.5" stopColor={hexMix("#100e15", "#2a1e1e", g)} /><stop offset="1" stopColor="#030304" />
        </linearGradient>
        <linearGradient id="lf-cliffshade" x1="0" y1={LEDGE} x2="0" y2={FLOOR} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#000" stopOpacity={0.1} /><stop offset="1" stopColor="#000" stopOpacity={0.85} />
        </linearGradient>
        <linearGradient id="lf-pitdark" x1="0" y1="760" x2="0" y2={FLOOR + 40} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.62} />
        </linearGradient>
        <linearGradient id="lf-mist" x1="0" y1={FLOOR - 120} x2="0" y2={FLOOR + 30} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#9fb0c8" stopOpacity={0} /><stop offset="0.7" stopColor="#9fb0c8" stopOpacity={0.16} /><stop offset="1" stopColor="#9fb0c8" stopOpacity={0.05} />
        </linearGradient>
        <radialGradient id="lf-rockshade" cx="35%" cy="28%" r="80%"><stop offset="0.45" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.55} /></radialGradient>
      </defs>
      <rect x={-1100} y={-1500} width={3400} height={2600} fill={`url(#lf-sky${gid})`} />
      <Glow at={[880, sunY]} r={900} color="#ffc56a" a={0.1 + 0.8 * g} />
      <circle cx={880} cy={sunY} r={66} fill={hexMix("#8a4a3a", "#fff2c8", g)} />
      <Rays f={f} at={[880, sunY]} n={18} len={1900} a={0.85 * g} color="#ffd98a" speed={0.08} width={6} />
      {[0, 1, 2].map((i) => <Crow key={i} f={f} cx={720 + i * 60} cy={200 + i * 40} r={110 + i * 30} ph={i * 2.1} />)}
      <path d="M-900 600 L-600 470 L-380 520 L-160 430 L60 500 L200 460 L360 520 L380 560 L-900 560 Z" fill={hexMix("#121019", "#3a2a30", g)} />
      {/* the far wall of the pit */}
      <path d={ridge} fill={`url(#lf-back${gid})`} />
      <Strata id="lf-st-back" d={ridge} x0={380} x1={1700} y0={720} y1={FLOOR} seed={41} gap={62} a={0.7} />
      <path d={RIDGE_TOP} fill="none" stroke="#ffcf8a" strokeWidth={3} opacity={0.1 + 0.6 * g} />
      {/* jagged spikes along the bottom of the far wall */}
      {Array.from({ length: 16 }, (_, i) => { const x = 430 + i * 40 + SP() * 24, h = 50 + SP() * 110, w = 18 + SP() * 16; return <path key={i} d={`M${x - w} ${FLOOR + 4} L${x + SP() * 8 - 4} ${FLOOR - h} L${x + w} ${FLOOR + 4} Z`} fill="#0b0a0e" stroke="#000" strokeWidth={2} />; })}
      {/* floor */}
      <rect x={-900} y={FLOOR} width={2800} height={800} fill="#121116" />
      <Strata id="lf-st-floor" d={`M-900 ${FLOOR} L1900 ${FLOOR} L1900 ${FLOOR + 800} L-900 ${FLOOR + 800} Z`} x0={-900} x1={1900} y0={FLOOR} y1={FLOOR + 600} seed={43} gap={40} a={0.6} />
      <rect x={-900} y={FLOOR} width={2800} height={5} fill="#4a4652" opacity={0.7} />
      {Array.from({ length: 16 }, (_, i) => { const x = 420 + R() * 620, r = 6 + R() * 13; return <ellipse key={i} cx={x} cy={FLOOR + 6 + R() * 26} rx={r} ry={r * 0.55} fill="#2c2a32" stroke={INK} strokeWidth={2} />; })}
      {/* darkness at the bottom of the pit, mist on the floor */}
      <rect x={380} y={740} width={1400} height={FLOOR - 700} fill="url(#lf-pitdark)" opacity={1 - 0.55 * g} />
      {[0, 1].map((i) => <ellipse key={i} cx={640 + Math.sin(f * 0.01 + i * 2) * 120 + i * 200} cy={FLOOR - 20} rx={420} ry={70} fill="url(#lf-mist)" />)}
      {/* left cliff + hanging roots */}
      <path d={cliffD} fill={hexMix("#3e3946", "#6a5650", g)} />
      <Strata id="lf-st-cliff" d={cliffD} x0={-900} x1={420} y0={LEDGE} y1={FLOOR} seed={42} gap={52} />
      <path d={cliffD} fill="url(#lf-cliffshade)" />
      <path d={`M${cliff.slice(1, 11).map((p) => p.join(" ")).join(" L")}`} fill="none" stroke={INK} strokeWidth={5} />
      <rect x={-900} y={LEDGE} width={EDGE + 900} height={9} fill={hexMix("#5a5262", "#ffcf8a", g)} opacity={0.7} />
      {[0, 1, 2, 3].map((i) => { const x = 360 + i * 8, L = 70 + i * 34, s = Math.sin(f * 0.04 + i) * 8; return <path key={i} d={`M${x} ${LEDGE + 6} Q${x + 14 + s} ${LEDGE + L * 0.5} ${x + 6 + s * 1.6} ${LEDGE + L}`} fill="none" stroke="#151218" strokeWidth={4 - i * 0.5} strokeLinecap="round" />; })}
      {/* pebbles trickling off the rim */}
      {[0, 1, 2].map((i) => { const ph = ((f + i * 53) % 90) / 90; return <circle key={i} cx={382 + i * 6 + ph * 18} cy={LEDGE + ph * ph * 700} r={3} fill="#7a7680" opacity={1 - ph} />; })}
      {/* the near wall of the pit (right) */}
      <path d={nearD} fill={hexMix("#1c1922", "#3a2c2c", g)} />
      <Strata id="lf-st-near" d={nearD} x0={980} x1={1700} y0={680} y1={FLOOR + 200} seed={44} gap={48} a={0.8} />
      <path d={`M${NEAR.slice(1, 9).map((p) => p.join(" ")).join(" L")}`} fill="none" stroke="#000" strokeWidth={5} />
      <rect x={380} y={740} width={1400} height={900} fill="#1d3358" opacity={0.3 * (1 - g)} style={{ mixBlendMode: "multiply" }} />
    </g>
  );
};

// ---------------------------------------------------------------- words
const Bubble: React.FC<{ f: number; a: number; b: number; at: V; tip: V; s: string; fs?: number }> = ({ f, a, b, at, tip, s, fs = 38 }) => {
  if (f < a || f > b) return null;
  const lines = s.split("|"), longest = Math.max(...lines.map((l) => l.replace(/[[\]]/g, "").length));
  const w = longest * fs * 0.62 + 46, lh = fs * 1.12, h = lines.length * lh + fs * 0.62;
  const op = sm(a, a + 3, f) * (1 - sm(b - 6, b, f)), pop = ease.back(clamp((f - a) / 8));
  const below = tip[1] > at[1], bx = clamp(tip[0], at[0] - w / 2 + 26, at[0] + w / 2 - 26), by = below ? at[1] + h / 2 : at[1] - h / 2;
  return (
    <g opacity={op} transform={`translate(${tip[0]} ${tip[1]}) scale(${pop.toFixed(3)}) translate(${-tip[0]} ${-tip[1]})`}>
      <path d={`M${bx - 14} ${by} L${tip[0]} ${tip[1]} L${bx + 14} ${by} Z`} fill="#fff" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <rect x={at[0] - w / 2} y={at[1] - h / 2} width={w} height={h} rx={22} fill="#fff" stroke={INK} strokeWidth={3} />
      <path d={`M${bx - 12} ${by + (below ? -2 : 2)} L${tip[0]} ${tip[1]} L${bx + 12} ${by + (below ? -2 : 2)} Z`} fill="#fff" />
      {lines.map((line, li) => (
        <text key={li} x={at[0]} y={at[1] - h / 2 + fs * 0.31 + lh * (li + 0.5) + fs * 0.36} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs}>
          {line.split(/(\[[^\]]+\])/).filter(Boolean).map((q, i) => (q.startsWith("[") ? <tspan key={i} fill={RED}>{q.slice(1, -1)}</tspan> : <tspan key={i} fill={INK}>{q}</tspan>))}
        </text>
      ))}
    </g>
  );
};
const headOf = (fig: Fig, s: number): V => W(fig.x, fig.y, s, fig.flip, solvePose(fig.pose).head);
const mockHead = (i: number, f: number) => headOf({ x: mockerX(i, f), y: LEDGE, pose: mockerPose(i, f), flip: false }, MS[i]);

const Title: React.FC<{ f: number }> = ({ f }) => {
  const a1 = 1 - sm(136, 150, f), a2 = sm(Q.title2, Q.title2 + 6, f), pop = ease.back(clamp((f - Q.title2 - 6) / 10));
  const st = { stroke: "#000", strokeWidth: 12, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };
  return (
    <g fontFamily={COND} textAnchor="middle" letterSpacing={2}>
      {a1 > 0 && (
        <g opacity={a1}>
          <text x={540} y={150} fontSize={96} fill={WHITE} {...st}>PRESSURE CAN</text>
          <text x={540} y={248} fontSize={96} {...st}><tspan fill={RED}>CRUSH</tspan><tspan fill={WHITE}> YOU.</tspan></text>
        </g>
      )}
      {a2 > 0 && (
        <g opacity={a2}>
          <text x={540} y={148} fontSize={62} {...st}><tspan fill={WHITE}>PRESSURE CAN </tspan><tspan fill={RED}>CRUSH</tspan><tspan fill={WHITE}> YOU.</tspan></text>
          {f >= Q.title2 + 6 && (
            <g transform={`translate(540 262) scale(${pop.toFixed(3)})`}>
              <text x={0} y={0} fontSize={126} {...st}><tspan fill={WHITE}>OR </tspan><tspan fill={GOLD}>LIFT</tspan><tspan fill={WHITE}> YOU.</tspan></text>
            </g>
          )}
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- effort marks
const drawSweat = (p: { x: number; y: number; a: number; s: number }) => (
  <path transform={`translate(${p.x} ${p.y}) scale(${p.s})`} d="M0 -9 Q6 0 0 6 Q-6 0 0 -9 Z" fill="#cfe8ff" stroke={INK} strokeWidth={1.5} opacity={p.a} />
);
const holding = (f: number) => (f >= Q.hit + 16 && f <= Q.heave) || (f >= CATCHES[0].land && f < Q.burst);
const Effort: React.FC<{ f: number }> = ({ f }) => {
  const out: React.ReactNode[] = [];
  for (let k = Q.hit + 22; k < Q.burst; k += 7) {
    if (f < k || f > k + 26 || !holding(k)) continue;
    const hd = headOf(youAt(k), S);
    out.push(<Particles key={`sw${k}`} f={f} f0={k} n={2} at={hd} seed={k} speed={[3, 6]} dir={k % 14 ? 50 : -50} cone={60} gravity={0.5} life={[18, 26]} spin={0} size={[0.8, 1.2]} draw={drawSweat} />);
  }
  if (holding(f) && f > Q.kneel0) {
    const n = f > Q.heave ? loadAt(f) : 0, r = f <= Q.heave ? r0At(f) : towerPos(0, f);
    if (r) for (let i = 0; i < 6; i++) {
      const ph = ((f * 0.9 + i * 13) % 22) / 22, side = i % 2 ? 1 : -1;
      out.push(<circle key={`gr${i}`} cx={r.c[0] + side * (R0 * 0.8 + ph * 6)} cy={r.c[1] + R0 * 0.3 + ph * ph * 160} r={2.5 + (i % 3) + n * 0.3} fill="#9a98a0" opacity={1 - ph} />);
    }
  }
  if (holding(f) && f > Q.stand0 + 2 && Math.floor(f / 2) % 2 === 0) {
    const fig = youAt(f), j = solvePose(fig.pose);
    [j.kN, j.kF].forEach((kn, n) => {
      const p = W(fig.x, fig.y, S, fig.flip, kn);
      out.push(<g key={`vt${n}`} stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.8}><line x1={p[0] - 26} y1={p[1] - 6} x2={p[0] - 16} y2={p[1] - 2} /><line x1={p[0] + 16} y1={p[1] - 2} x2={p[0] + 26} y2={p[1] - 6} /></g>);
    });
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- camera
const KEYS: CamKey[] = [
  { f: 0, x: 500, y: 960, z: 0.95 }, // a little closer on the thrower ...
  { f: 30, x: 560, y: 1000, z: 0.85, e: "inOut" }, // ... and back as the rock comes down
  { f: 92, x: 560, y: 1000, z: 0.85 },
  { f: 118, x: 880, y: 1400, z: 1.3, e: "inOut" }, // in on the strain
  { f: 140, x: 884, y: 1404, z: 1.32 },
  { f: 162, x: 720, y: 1200, z: 1.0, e: "inOut" },
  { f: 200, x: 640, y: 1100, z: 0.9, e: "inOut" },
  { f: 290, x: 560, y: 1000, z: 0.78, e: "inOut" }, // wide enough for the whole tower
];
const lerpCam = (a: CamState, b: CamState, k: number): CamState => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k), r: 0 });
const camState = (f: number): CamState => {
  if (f < 290) return camAt(f, KEYS);
  const wide: CamState = { x: 560, y: 1000, z: 0.78, r: 0 }, pin: CamState = { x: 780, y: 1260, z: 0.98, r: 0 }, burstW: CamState = { x: 640, y: 1120, z: 0.82, r: 0 };
  if (f < Q.slow1 - 6) return wide;
  if (f < Q.burst) return lerpCam(wide, pin, sm(Q.slow1 - 6, Q.slow1 + 8, f));
  if (f < Q.hops[0]) return lerpCam(pin, burstW, ease.burst((f - Q.burst) / 14));
  const climb: CamState = { x: lerp(640, 520, sm(Q.hops[0], Q.top, f)), y: lerp(1120, 880, sm(Q.hops[0], Q.top, f)), z: 0.86, r: 0 };
  if (f < Q.drop) return climb;
  const sun: CamState = { x: 480, y: 700, z: 0.8, r: 0 }, close: CamState = { x: 210, y: 410, z: 1.1, r: 0 }, end: CamState = { x: 560, y: 1000, z: 0.85, r: 0 };
  if (f < Q.land) return lerpCam(climb, sun, ease.burst((f - Q.drop) / 28));
  if (f < Q.step1) return lerpCam(sun, close, sm(Q.land, Q.land + 16, f));
  return lerpCam(close, end, sm(Q.step1, LIFT_FRAMES - 4, f));
};

// ---------------------------------------------------------------- the scene
export const LiftScene: React.FC<{ f: number; words?: boolean }> = ({ f, words = true }) => {
  const you = youAt(f), g = dawn(f);
  const youLook = { ...LOOK_WHITE, glowColor: (you.glow ?? 0) > 0 || g > 0 ? "#ffd98a" : "#ffffff", glow: 0.45 + 0.45 * Math.max(you.glow ?? 0, g) };
  const crushP = sm(Q.stand0 + 4, Q.buckle, f) * 0.55 + sm(Q.buckle, Q.buckle + 3, f) * 0.25 + sm(Q.buckle + 5, Q.lock, f) * 0.2;
  const crush2 = sm(Q.slow1, Q.slow1 + 6, f);
  const youHead = headOf(you, S);
  const rocks = [0, 1, 2, 3, 4, 5].map((j) => ({ j, p: rockAt(j, f) })), r0 = r0At(f);
  return (
    <Cam f={f} keys={KEYS} state={camState} kicks={[{ f: Q.burst, amp: 14, dur: 16 }]} drift={2.5} blur={0.2} maxBlur={8}>
      <Set f={f} />
      {[0, 1, 2].map((i) => <Hero key={i} x={mockerX(i, f)} y={LEDGE} pose={mockerPose(i, f)} s={MS[i]} look={{ ...LOOK_GREY, body: hexMix("#9d9d9d", "#d8b88a", g * 0.4) }} shadow={0.3} />)}
      {/* ground marks under the weight */}
      <g transform={`translate(0 ${FLOOR + 2}) scale(1 0.32) translate(0 ${-(FLOOR + 2)})`}>
        <Crack at={[YOU_X0, FLOOR + 2]} p={crushP} size={120} seed={6} color="#000" width={6} />
        <Crack at={[YOU_X1, FLOOR + 2]} p={crush2} size={200} seed={8} color="#000" width={7} />
      </g>
      {f >= Q.hit && f < Q.hit + 30 && <ImpactRing f={f} f0={Q.hit + 2} at={[YOU_X0, FLOOR]} size={180} flat={0.2} />}
      {f >= Q.hit && f < Q.hit + 40 && <Dust f={f} f0={Q.hit + 2} at={[YOU_X0, FLOOR - 10]} n={16} seed={3} />}
      {f >= Q.buckle && f < Q.buckle + 30 && <Dust f={f} f0={Q.buckle} at={[YOU_X0, FLOOR - 6]} n={10} seed={5} />}
      {f >= Q.rockLand && f < Q.rockLand + 34 && <Dust f={f} f0={Q.rockLand} at={[BASE_X, FLOOR - 8]} n={14} seed={8} />}
      {CATCHES.map((c) => (f >= c.land && f < c.land + 26 ? <Dust key={c.seed} f={f} f0={c.land} at={[YOU_X1, FLOOR - 6]} n={c.knee ? 14 : 8} seed={c.seed} /> : null))}
      {f >= Q.slow1 && f < Q.slow1 + 40 && <><Dust f={f} f0={Q.slow1} at={[YOU_X1, FLOOR - 6]} n={22} seed={21} /><ImpactRing f={f} f0={Q.slow1} at={[YOU_X1, FLOOR]} size={260} flat={0.22} /></>}
      {[1, 2, 3, 4, 5, 6].map((k) => (f >= stairLand(k) && f < stairLand(k) + 26 ? <Dust key={`c${k}`} f={f} f0={stairLand(k)} at={[stair(k)[0], stair(k)[1] + HALF(SR[k]) - 10]} n={10} seed={60 + k} /> : null))}
      {f >= Q.burst && f < Q.burst + 16 && <Sparks f={f} f0={Q.burst} at={youHands(Q.burst)} n={26} seed={19} />}
      {f >= Q.land && f < Q.land + 30 && <><Dust f={f} f0={Q.land} at={[LAND_X, LEDGE - 4]} n={12} seed={23} /><ImpactRing f={f} f0={Q.land} at={[LAND_X, LEDGE]} size={150} flat={0.22} color="#ffd98a" /></>}
      {/* the base step, then the flung rocks (behind him); rocks in his hands are drawn after him */}
      <RockShape c={r0.c} r={R0} rot={r0.rot} label="YOU'LL FAIL" seed={5} />
      {f >= Q.burst && rocks.map(({ j, p }) => (p ? <RockShape key={j} c={p.c} r={TOWER[j].r} rot={p.rot} label={TOWER[j].label} seed={TOWER[j].seed} /> : null))}
      <g transform={you.rot ? `rotate(${you.rot} ${you.rotAt![0]} ${you.rotAt![1]})` : undefined}>
        <Hero x={you.x} y={you.y} pose={you.pose} s={S} flip={you.flip} look={youLook} shadow={f >= Q.drop && f < Q.land ? 0 : 0.4} />
      </g>
      {f < Q.burst && rocks.map(({ j, p }) => (p ? <RockShape key={j} c={p.c} r={TOWER[j].r} rot={p.rot} label={TOWER[j].label} seed={TOWER[j].seed} /> : null))}
      {f < Q.hit && <RockShape c={r0.c} r={R0} rot={r0.rot} label="YOU'LL FAIL" seed={5} />}
      <Effort f={f} />
      {words && <Bubble f={f} a={Q.taunt0[0]} b={Q.taunt0[1]} at={[340, 330]} tip={mockHead(2, f)} s="CATCH THIS,|[LOSER]." />}
      {words && <Bubble f={f} a={Q.haha[0]} b={Q.haha[1]} at={[110, 250]} tip={mockHead(1, f)} s="HA HA" />}
      {words && <Bubble f={f} a={Q.stayDown[0]} b={Q.stayDown[1]} at={[110, 250]} tip={mockHead(1, f)} s="STAY [DOWN]." />}
      {words && <Bubble f={f} a={Q.shout[0]} b={Q.shout[1]} at={[700, 1300]} tip={youHead} s="THROW IT|ALL DOWN." />}
      {words && <Bubble f={f} a={Q.gladly[0]} b={Q.gladly[1]} at={[160, 250]} tip={mockHead(1, f)} s="GLADLY." />}
      {words && <Bubble f={f} a={Q.how[0]} b={Q.ours[0] - 2} at={[10, 210]} tip={mockHead(0, f)} s="HOW?" />}
      {words && <Bubble f={f} a={Q.ours[0]} b={Q.ours[1]} at={[110, 190]} tip={mockHead(1, f)} s="THOSE ARE|OUR ROCKS." />}
      {words && <Bubble f={f} a={Q.thanks[0]} b={Q.thanks[1]} at={[340, 180]} tip={youHead} s="THANKS FOR THE|[PRESSURE]." />}
    </Cam>
  );
};
export const LiftWords: React.FC<{ f: number }> = ({ f }) => (
  <g><Flash f={f} at={Q.burst} dur={7} color="#fff6d8" /><Title f={f} /></g>
);
