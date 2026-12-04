// THE HARDER THEY PUSH YOU DOWN — everyone who is not YOU: the big THEM (the boot), three small THEM (a, b, c), the ragdolls
// after the release and the dazed heap in the pit. Pure functions of the frame, world units of tl.ts (y DOWN, plate top at
// rest = 0, ledge top y = -560 from x = LEDGE_LIP 745). Poses face right; every THEM facing YOU (to the left) is flipped.
//
// Staging (agreed with world.tsx):
//   * weights slide in along the ledge (drop-12 .. drop-2, world.weightPose) and tip off at `drop`: a small THEM runs behind
//     each one with both hands on its right face and shoves it off (a: BILLS + REJECTED, b: NO MONEY, c: ALONE). No launchFrom.
//   * the big THEM stomps from the lip at frame 0, then steps back to x 1180 (behind the weights' seats) and stays there
//     (draw him BEHIND the weights: depth 1).
//   * a, b, c leap from the lip onto the stack (land 290 / 300 / 310), hop in place, c hangs off the stack's right edge and
//     stomps YOU's hand on the lever (392), swings and flies back to the ledge; a + b look up and leap back to the ledge 404-426 before the
//     crane lowers GIVE UP.; all three chant "STAY DOWN!" from the ledge (505-547).
//   * 600: flung (ragdoll spin) into the pit, onto the pile tops / the free floor of world.tsx; crumpled by ~692, sit up dazed
//     and look up 700-760.
import { D2R, V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { BONE, HIP_H, walk } from "../../kit/hero";
import { DROP, LEDGE, S, TOP_Y, WEIGHTS } from "./tl";
import { HOP_AIR, PK, PoseX, STACK_HOPS, impulse, keysX, mixX, shiftX, solveX, toWorld, youHeadTop, youShoulders } from "./you";
import { LEDGE_LIP, W_TOP, leverGrip, stackAt } from "./world";

const H = HIP_H, AR = BONE.uArm + BONE.fArm;
const sm2 = (a: number, b: number, t: number) => ease.inOut(clamp((t - a) / (b - a)));

// ---------------------------------------------------------------- sizes
export const TS = S * 0.96;            // small THEM
export const BIG_K = 2.5, BS = S * BIG_K; // the big THEM (cartoon giant, ~2.5x YOU)
export const LEDGE_Y = LEDGE.y;
/** the giant's boot in HIS local units, relative to the ankle (toe forward = +x): sole bottom at y = h */
export const BOOT = { heel: -20, toe: 62, h: 30, top: -18 };
const BOOT_C: V = [(BOOT.heel + BOOT.toe) / 2, BOOT.h]; // sole bottom centre relative to the ankle

// ---------------------------------------------------------------- types
export type ThemState = {
  id: "big" | "a" | "b" | "c" | "big2" | "a2";
  x: number; y: number; s: number; pose: PoseX; flip: boolean; rot: number; op: number;
  /** head centre, world (bubbles) */
  head: V;
  /** 1 = behind the weights (the giant on the ledge), 0 = in front, -1 = on top of the stack (draw after the weights) */
  depth: number;
  big: boolean;
};
const fin = (f: Omit<ThemState, "head">): ThemState => ({ ...f, head: toWorld({ x: f.x, y: f.y, rot: f.rot, flip: f.flip }, solveX(f.pose).head, f.s) });
/** world -> a figure's local (flip aware, no rotation) */
const toL = (w: V, x: number, y: number, s: number, flip: boolean): V => [((w[0] - x) / s) * (flip ? -1 : 1), (w[1] - y) / s];

// ---------------------------------------------------------------- the stack (shared with world.stackAt)
/** a point on the top surface of the weights on YOU (pre-drop), dx along it from the top weight's centre (the stack tilts
 *  with his back, so THEM standing at different spots stand at slightly different heights) */
export const stackSurf = (t: number, dx = 0): V => stackAt(Math.min(t, DROP - 0.01), youShoulders).surf(dx);
/** y of the top surface of the weights on YOU (pre-drop), at the top weight's centre */
export const stackTop = (t: number) => stackSurf(t)[1];
/** centre x of the top weight */
export const stackTopX = (t: number) => stackSurf(t)[0];
/** the top weight's right top corner, as an offset along its top surface (c grips it to hang off the stack) */
const edgeDx = (t: number) => stackAt(Math.min(t, DROP - 0.01), youShoulders).topW * W_TOP * 0.5 - 4;

// ---------------------------------------------------------------- pose library (small THEM, facing right)
const stand = (t: number, ph = 0): PoseX => { const b = Math.sin(t * 0.09 + ph); return { hip: [0, -H + b * 1.5], lean: b, head: Math.sin(t * 0.05 + ph) * 3, hN: [10 + b * 2, AR - 8], hF: [-8 - b * 2, AR - 8], fN: [20, -4], fF: [-20, -4], elbow: 1 }; };
/** laughing: shoulders bounce (double over, head bobbing), one hand on the belly, the other pointing at YOU (down-forward) */
const laugh = (t: number, ph = 0, point = 1): PoseX => {
  const h = Math.abs(Math.sin(t * 0.62 + ph));
  return { hip: [0, -H + 8 + h * 7], lean: 18 + h * 16, head: 18 - h * 34, hN: lerpV([34, 50 + h * 6], [AR - 10, 54 - h * 12], point), hF: [30, 54 + h * 6], elbow: 1, fN: [26, -4], fF: [-26, -4] };
};
/** laughing upright, head thrown back, hands on the belly */
const laughBack = (t: number, ph = 0): PoseX => { const b = Math.sin(t * 0.58 + ph); return { hip: [0, -H + 6 + Math.abs(b) * 5], lean: -12 + b * 7, head: -26 + b * 8, hN: [38, 36], hF: [28, 44], elbow: 1, fN: [24, -4], fF: [-24, -4] }; };
const point = (t: number, ph = 0): PoseX => { const b = Math.sin(t * 0.2 + ph); return { hip: [0, -H + 4], lean: 14 + b * 2, head: 26, hN: [AR - 8, 52 + b * 4], hF: [-12, AR - 12], elbow: 1, fN: [30, -4], fF: [-22, -4] }; };
/** looking up at something coming down on him: head back, arms half up */
const LOOK_UP = (t: number, ph = 0): PoseX => ({ hip: [0, -H + 14], lean: -14, head: -46 + 3 * Math.sin(t * 0.9 + ph), hN: [50, -40], hF: [30, -30], elbow: -1, fN: [24, -4], fF: [-24, -4] });
const crouch = (): PoseX => ({ hip: [-6, -H + 70], lean: 34, head: 6, hN: [-40, 110], hF: [-52, 104], elbow: 1, fN: [30, -4], fF: [-26, -4] });
const airTuck = (k: number): PoseX => ({ hip: [0, -H + 20], lean: -6 + 14 * k, head: -12 + 20 * k, hN: lerpV([60, -AR + 30], [50, 40], k), hF: lerpV([-30, -AR + 34], [40, 50], k), fN: [40, -60 + 20 * k], fF: [-10, -40 + 10 * k], elbow: 1 });
const landSquat = (): PoseX => ({ hip: [-8, -H + 64], lean: 30, head: 4, hN: [60, 40], hF: [-40, 50], elbow: 1, fN: [30, -4], fF: [-30, -4] });
const pushRun = (k = 1): PoseX => ({ hip: [-10, -H + 34], lean: 52, head: 6, hN: [AR - 16, 4 * k], hF: [AR - 22, 12 * k], elbow: 1, fN: [40, -4], fF: [-90, -4] });
const shove = (): PoseX => ({ hip: [10, -H + 26], lean: 44, head: 2, hN: [AR - 2, -10], hF: [AR - 6, -2], elbow: 1, fN: [60, -4], fF: [-100, -4] });
/** "STAY DOWN!": both fists hammer DOWN on each word (fist raised -> pounded), a knee bounce with it */
export const CHANT_HITS = [511, 521, 531, 541];
const chant = (t: number, ph = 0): PoseX => {
  // fists rise in the 6 frames before each word, slam down on it, a knee bounce with the slam
  let up = 0;
  for (const c of CHANT_HITS) { const u = t - (c + ph); if (u >= -6 && u < 0) up = Math.max(up, Math.sin((Math.PI / 2) * ((u + 6) / 6))); }
  const bounce = CHANT_HITS.reduce((s, c) => s + impulse(t, c + ph, 1.5, 3), 0);
  return { hip: [0, -H + 10 + bounce * 12], lean: 16 + bounce * 8, head: 14 + bounce * 10, hN: lerpV([54, 70], [30, -AR + 28], up), hF: lerpV([40, 76], [16, -AR + 34], up), elbow: up > 0.5 ? -1 : 1, fN: [30, -4], fF: [-30, -4] };
};
/** frozen in the silence: just breathing */
const still = (p: PoseX, t: number): PoseX => ({ ...p, hip: [p.hip[0], p.hip[1] + Math.sin(t * 0.12) * 0.8] });

// ---------------------------------------------------------------- walking on the ledge
const walkTo = (t: number, t0: number, t1: number, x0: number, x1: number, s: number) => {
  const u = clamp((t - t0) / (t1 - t0)), k = ease.inOut(u), x = lerp(x0, x1, k);
  const d = Math.abs(x - x0), en = 0.9;
  const p = walk(d / (2 * 104 * en * s), en);
  return { x, pose: { ...p, fN: [p.fN[0], p.fN[1] - 4], fF: [p.fF[0], p.fF[1] - 4] } as PoseX, moving: u > 0 && u < 1 };
};

// ---------------------------------------------------------------- the weights: who shoves which (world: seat = LIP + 0.36 w)
const seatX = (i: number) => LEDGE_LIP + WEIGHTS[i].w * 0.36;
/** the weight's right face, world x (world.weightPose slide: seat + 260 * (1 - ease.out((t - (drop-12)) / 10))) */
const faceX = (i: number, t: number) => {
  const w = WEIGHTS[i], u = ease.out(clamp((t - (w.drop - 12)) / 10));
  return seatX(i) + w.w / 2 + 260 * (1 - u);
};
const REACH = 132 * TS;   // pusher root -> his hands (pushRun pose), world
/** a shove of weight i: [root x, pose] for t in [drop-18, drop+14] */
const shoveAt = (i: number, t: number, ph: number): { x: number; pose: PoseX } => {
  const w = WEIGHTS[i], a = w.drop - 12;
  const hy = (LEDGE_Y - w.h * 0.55 - LEDGE_Y) / TS; // hands at 55 % of the weight's height (local, from the root)
  const pin = (p: PoseX, x: number, hx: number): PoseX => {
    const sh: V = [p.hip[0] + Math.sin(p.lean * D2R) * BONE.torso, p.hip[1] - Math.cos(p.lean * D2R) * BONE.torso];
    const hl = (x - hx) / TS; // flipped: local +x = world -x
    return { ...p, hN: [hl - sh[0], hy - sh[1]], hF: [hl - 8 - sh[0], hy + 6 - sh[1]] };
  };
  if (t < a) {
    // set: hands on the face, sinking into the push stance
    const x = faceX(i, a) + REACH, k = sm2(a - 6, a, t);
    return { x, pose: pin(mixX(stand(t, ph), pushRun(), k), x, faceX(i, a)) };
  }
  if (t < w.drop - 2) {
    // run-push: the root follows the face, legs drive (a run cycle phase from the distance)
    const fx = faceX(i, t), x = fx + REACH, d = faceX(i, a) - fx;
    const run = walk(d / (2 * 104 * 1.1 * TS), 1.1);
    const p = { ...pushRun(), fN: [run.fN[0] + 10, run.fN[1] - 4] as V, fF: [run.fF[0] - 20, run.fF[1] - 4] as V, hip: [-10, -H + 34 + 4 * Math.sin(d * 0.05)] as V };
    return { x, pose: pin(p, x, fx) };
  }
  // the shove: lunge + arms snap straight, then the follow-through (the weight is gone) and a stumble-step
  const fx = faceX(i, w.drop - 2);
  if (t < w.drop) {
    const k = ease.out((t - (w.drop - 2)) / 2);
    const x = fx + REACH - 30 * k;
    return { x, pose: pin(mixX(pushRun(), shove(), k), x, fx - 26 * k) };
  }
  const k = ease.out(clamp((t - w.drop) / 6));
  const x = fx + REACH - 30 - 40 * k;
  return { x, pose: mixX(shove(), point(t, ph), sm2(w.drop + 4, w.drop + 14, t)) };
};

// ---------------------------------------------------------------- jumps
const G_J = 3.3;
/** ballistic root path from (x0,y0) at t0 to (x1,y1) at t1 */
const arc = (t: number, t0: number, t1: number, x0: number, y0: number, x1: number, y1: number): V => {
  const T = t1 - t0, u = t - t0, vy = (y1 - y0 - 0.5 * G_J * T * T) / T;
  return [lerp(x0, x1, u / T), y0 + vy * u + 0.5 * G_J * u * u];
};
/** a full jump: crouch (6 f) -> air -> land squat (5 f). Returns null outside [t0-6, t1+8] */
const jumpAt = (t: number, t0: number, t1: number, x0: number, y0: number, x1: number, y1: (t: number) => number, pre: PoseX, post: PoseX) => {
  if (t < t0 - 6 || t > t1 + 8) return null;
  if (t < t0) return { x: x0, y: y0, pose: mixX(pre, crouch(), sm2(t0 - 6, t0 - 1, t)) };
  if (t < t1) { const [x, y] = arc(t, t0, t1, x0, y0, x1, y1(t1)); const k = (t - t0) / (t1 - t0); return { x, y, pose: mixX(mixX(crouch(), airTuck(0), ease.out(k * 4)), airTuck(1), sm2(0.55, 1, k)) }; }
  const u = t - t1;
  return { x: x1, y: y1(t), pose: u < 2 ? mixX(airTuck(1), landSquat(), u / 2) : mixX(landSquat(), post, sm2(2, 8, u)) };
};

// ---------------------------------------------------------------- hops on the stack
const hopY = (id: string, t: number) => {
  const h = STACK_HOPS.find((q) => q.id === id)!;
  for (let L = h.t0 + h.per; L <= h.end; L += h.per) {
    const u = t - (L - HOP_AIR);
    if (u >= 0 && u < HOP_AIR) { const g = (8 * 32) / (HOP_AIR * HOP_AIR); return -(g * u * (HOP_AIR - u)) / 2; }
  }
  return 0;
};
const hopPose = (id: string, t: number, ph: number, base: PoseX): PoseX => {
  const air = hopY(id, t) < -0.5;
  const h = STACK_HOPS.find((q) => q.id === id)!;
  let squash = 0; for (let L = h.t0 + h.per; L <= h.end; L += h.per) squash += impulse(t, L, 1, 2.5);
  const p: PoseX = { ...base, hip: [base.hip[0], base.hip[1] + squash * 14], lean: base.lean + squash * 6 };
  return air ? { ...p, fN: [p.fN[0] + 4, p.fN[1] - 10], fF: [p.fF[0] - 4, p.fF[1] - 12], hN: [p.hN[0] + 6, p.hN[1] - 20], hF: [p.hF[0] - 10, p.hF[1] - 30] } : p;
  void ph;
};

// ---------------------------------------------------------------- ragdolls + the pit (world.tsx pile tops)
export const PIT = {
  /** where each THEM ends: hip x, the surface y he lies on, landing frame, final pose */
  a: { x: -300, y: 295, land: 688 },     // left pile: on REJECTED (x -485..-185, top 295) on NO MONEY on ALONE
  b: { x: 790, y: 720, land: 690 },      // free floor right
  c: { x: 905, y: 720, land: 694 },      // free floor right
  big: { x: 560, y: 720, land: 680 },    // free floor right of the plinth, sat slumped, feet up on the plinth
};
const G_R = 2.6;
type Rag = { t0: number; hip0: V; land: number; hip1: V; spin: number; rot1: number };
/** hip path + rotation of a ragdoll (root = the hip) */
const ragAt = (r: Rag, t: number) => {
  const T = r.land - r.t0, u = clamp(t - r.t0, 0, T);
  const vy = (r.hip1[1] - r.hip0[1] - 0.5 * G_R * T * T) / T;
  const y = r.hip0[1] + vy * u + 0.5 * G_R * u * u;
  const x = lerp(r.hip0[0], r.hip1[0], 1 - Math.pow(1 - u / T, 1.5)); // flung out fast, drifts down (drag)
  const rot = lerp(0, r.rot1 + 360 * r.spin, Math.pow(u / T, 0.8));
  return { x, y, rot };
};
const flail = (t: number, ph: number): PoseX => {
  const a = Math.sin(t * 0.55 + ph), b = Math.sin(t * 0.43 + ph * 2), c = Math.sin(t * 0.37 + ph * 3);
  return { hip: [0, 0], lean: 10 * a, head: -20 + 20 * b, hN: [60 + 40 * a, -90 + 50 * b], hF: [-70 + 30 * c, -60 + 40 * a], elbow: 1, fN: [60 + 40 * b, 150 + 30 * c], fF: [-50 + 30 * a, 160 + 20 * b] };
};
/** crumpled heaps (root = hip, the surface at local y = +lift) */
const LIE_BACK: PoseX = { hip: [0, 0], lean: -86, head: -20, hN: [-30, 60], hF: [10, -90], elbow: 1, fN: [150, -90], fF: [184, 4], kN: [80, -130] };
const LIE_FRONT: PoseX = { hip: [0, 0], lean: 88, head: 30, hN: [-20, 60], hF: [40, 50], elbow: 1, fN: [-180, -40], fF: [-150, 6], kF: [-80, 6] };
const SIT_DAZED = (t: number, ph: number): PoseX => {
  const w = Math.sin(t * 0.21 + ph), w2 = Math.cos(t * 0.21 + ph);
  return { hip: [0, 0], lean: -6 + 6 * w, head: -30 + 10 * w2, hN: [-40, 90], hF: [-56, 86], elbow: 1, fN: [150, 10], fF: [170, 12], kN: [80, -60] };
};
const SIT_LOOKUP = (t: number, ph: number): PoseX => { const w = Math.sin(t * 0.17 + ph); return { ...SIT_DAZED(t, ph), lean: -10 + 3 * w, head: -52 + 4 * w }; };
const LIFT = 16; // lying hip above the surface (local)

// ---------------------------------------------------------------- small THEM timelines
type Out = { x: number; y: number; pose: PoseX; flip: boolean; rot?: number; op?: number; depth: number };
const ON_LEDGE = LEDGE_Y;
/** a, b, c on the stack: offsets along the top surface from the top weight's centre (ALONE's top face spans +-260) */
const ON_STACK = { a: -168, b: 6, c: 168 } as const;
const ledgeBack = { a: 790, b: 1130, c: 960 } as const;


/** ragdoll + pit for a small THEM (t >= 600) */
const pitSmall = (id: "a" | "b" | "c", t: number, ph: number, pre: PoseX, rootX: number): Out => {
  const P = PIT[id];
  const hip0: V = [rootX - solveX(pre).hip[0] * TS * -1, ON_LEDGE + solveX(pre).hip[1] * TS];
  const front = id === "b";
  const rest = front ? LIE_FRONT : LIE_BACK;
  const r: Rag = { t0: 601 + (id === "a" ? 0 : id === "b" ? 1 : 2), hip0, land: P.land, hip1: [P.x, P.y - LIFT * TS], spin: id === "c" ? -2 : -1, rot1: 0 };
  if (t < r.t0) return { x: rootX, y: ON_LEDGE, pose: pre, flip: true, depth: 0 };
  if (t < r.land) {
    const g = ragAt(r, t);
    const lp = shiftX(pre, [-pre.hip[0], -pre.hip[1]]);
    const fl = mixX(lp, flail(t, ph), sm2(r.t0, r.t0 + 6, t));
    return { x: g.x, y: g.y, pose: mixX(fl, rest, sm2(r.land - 8, r.land, t)), flip: true, rot: g.rot, depth: 0 };
  }
  // impact: a small bounce, settle crumpled, lie still, sit up dazed (700-712), look up (712+)
  const b = impulse(t, r.land, 1, 3.5) * -1;
  const y = P.y - LIFT * TS + Math.min(0, b * 0) - 18 * Math.max(0, Math.sin(Math.PI * clamp((t - r.land - 1) / 6))) * Math.exp(-(t - r.land) / 6);
  const sitT = 700 + (id === "a" ? 0 : id === "b" ? 5 : 9);
  let p = rest;
  if (t >= sitT) p = mixX(rest, SIT_DAZED(t, ph), sm2(sitT, sitT + 12, t));
  if (t >= sitT + 14) p = mixX(SIT_DAZED(t, ph), SIT_LOOKUP(t, ph), sm2(sitT + 14, sitT + 24, t));
  return { x: P.x, y, pose: p, flip: !front, depth: 0 };
};

const themA = (t: number): Out => {
  const ph = 0.4;
  // 0-27 at the back, laughing; 27-33 sets on BILLS; 33-45 shoves BILLS; 45-60 watches it fall
  if (t < 27) return { x: 1352, y: ON_LEDGE, pose: laughBack(t, ph), flip: true, depth: 0 };
  if (t < 59) { const s = shoveAt(0, t, ph); return { x: s.x, y: ON_LEDGE, pose: t < 33 ? mixX(laughBack(t, ph), s.pose, sm2(27, 32, t)) : s.pose, flip: true, depth: 0 }; }
  const xB = shoveAt(0, 58.99, ph).x;
  if (t < 70) return { x: xB, y: ON_LEDGE, pose: mixX(shoveAt(0, 58.99, ph).pose, laugh(t, ph), sm2(59, 66, t)), flip: true, depth: 0 };
  // walks back for REJECTED (70-96), sets, shoves (108-120), points + laughs
  const xR0 = faceX(1, 108) + REACH;
  if (t < 96) { const w = walkTo(t, 70, 94, xB, xR0, TS); return { x: w.x, y: ON_LEDGE, pose: w.pose, flip: false, depth: 0 }; }
  if (t < 134) { const s = shoveAt(1, t, ph); return { x: s.x, y: ON_LEDGE, pose: t < 102 ? mixX(stand(t, ph), s.pose, sm2(96, 102, t)) : s.pose, flip: true, depth: 0 }; }
  const xR = shoveAt(1, 133.99, ph).x;
  // 134-246 laughing / pointing at YOU from the ledge
  if (t < 236) return { x: xR, y: ON_LEDGE, pose: t < 140 ? mixX(shoveAt(1, 133.99, ph).pose, laugh(t, ph), sm2(134, 140, t)) : laugh(t, ph, 0.5 + 0.5 * Math.sin(t * 0.05)), flip: true, depth: 0 };
  // to the lip (236-262), jump onto the stack (272 -> 290)
  const lipA = LEDGE_LIP + 40;
  if (t < 266) { const w = walkTo(t, 236, 262, xR, lipA, TS); return { x: w.x, y: ON_LEDGE, pose: w.moving ? w.pose : mixX(w.pose, stand(t, ph), sm2(262, 266, t)), flip: true, depth: 0 }; }
  const onX = (tt: number) => stackSurf(tt, ON_STACK.a)[0], onY = (tt: number) => stackSurf(tt, ON_STACK.a)[1];
  const hopBase = (tt: number) => laugh(tt, ph, 1);
  const j1 = jumpAt(t, 272, 290, lipA, ON_LEDGE, onX(290), onY, stand(t, ph), hopBase(t));
  if (j1 && t < 298) return { ...j1, flip: false, depth: t < 280 ? 0 : -1 };
  // on the stack: hops, pointing down at YOU and laughing (facing right, toward YOU's head)
  if (t < 398) return { x: onX(t), y: onY(t) + hopY("a", t), pose: hopPose("a", t, ph, hopBase(t)), flip: false, depth: -1 };
  // sees the crane block coming (looks up, flinches), leaps back up onto the ledge (takeoff 404, land 422)
  const xb = ledgeBack.a;
  const look = mixX(hopBase(398), LOOK_UP(t, ph), sm2(398, 401, t));
  const j2 = jumpAt(t, 404, 422, onX(404), onY(404), xb, () => ON_LEDGE, look, point(t, ph));
  if (j2 && t < 430) return { ...j2, flip: t < 411 ? false : true, depth: t < 411 ? -1 : 0 };
  return ledgeEnd("a", t, ph, xb);
};
const themB = (t: number): Out => {
  const ph = 1.7;
  if (t < 150) return { x: 1700, y: ON_LEDGE, pose: stand(t, ph), flip: true, op: 0, depth: 0 };
  // walks in from the right (150-171), sets on NO MONEY (177-183), shoves (183-195)
  const x0 = faceX(2, 183) + REACH;
  if (t < 171) { const w = walkTo(t, 150, 171, 1700, x0, TS); return { x: w.x, y: ON_LEDGE, pose: w.pose, flip: true, op: sm2(150, 154, t), depth: 0 }; }
  if (t < 209) { const s = shoveAt(2, t, ph); return { x: s.x, y: ON_LEDGE, pose: t < 177 ? mixX(stand(t, ph), s.pose, sm2(171, 177, t)) : s.pose, flip: true, depth: 0 }; }
  const xs = shoveAt(2, 208.99, ph).x;
  if (t < 262) return { x: xs, y: ON_LEDGE, pose: t < 215 ? mixX(shoveAt(2, 208.99, ph).pose, laughBack(t, ph), sm2(209, 215, t)) : t < 244 ? laughBack(t, ph) : laugh(t, ph, 1), flip: true, depth: 0 };
  const lipB = LEDGE_LIP + 70;
  if (t < 276) { const w = walkTo(t, 262, 274, xs, lipB, TS); return { x: w.x, y: ON_LEDGE, pose: w.moving ? w.pose : stand(t, ph), flip: true, depth: 0 }; }
  const onX = (tt: number) => stackSurf(tt, ON_STACK.b)[0], onY = (tt: number) => stackSurf(tt, ON_STACK.b)[1];
  const hopBase = (tt: number) => laughBack(tt, ph);
  const j1 = jumpAt(t, 282, 300, lipB, ON_LEDGE, onX(300), onY, stand(t, ph), hopBase(t));
  if (j1 && t < 308) return { ...j1, flip: false, depth: t < 290 ? 0 : -1 };
  if (t < 399) return { x: onX(t), y: onY(t) + hopY("b", t), pose: hopPose("b", t, ph, hopBase(t)), flip: false, depth: -1 };
  const xb = ledgeBack.b;
  const look = mixX(hopBase(399), LOOK_UP(t, ph), sm2(399, 402, t));
  const j2 = jumpAt(t, 408, 426, onX(408), onY(408), xb, () => ON_LEDGE, look, point(t, ph));
  if (j2 && t < 434) return { ...j2, flip: t < 415 ? false : true, depth: t < 415 ? -1 : 0 };
  return ledgeEnd("b", t, ph, xb);
};

// c: ALONE, then the hand stomp
export const STOMP = 392, C_HANG = [382, 390] as const, C_RELEASE = 410, C_LAND = 428;
const themC = (t: number): Out => {
  const ph = 2.9;
  if (t < 182) return { x: 1760, y: ON_LEDGE, pose: stand(t, ph), flip: true, op: 0, depth: 0 };
  const x0 = faceX(3, 213) + REACH;
  if (t < 203) { const w = walkTo(t, 182, 203, 1760, x0, TS); return { x: w.x, y: ON_LEDGE, pose: w.pose, flip: true, op: sm2(182, 186, t), depth: 0 }; }
  if (t < 239) { const s = shoveAt(3, t, ph); return { x: s.x, y: ON_LEDGE, pose: t < 207 ? mixX(stand(t, ph), s.pose, sm2(203, 207, t)) : s.pose, flip: true, depth: 0 }; }
  const xs = shoveAt(3, 238.99, ph).x;
  if (t < 276) return { x: xs, y: ON_LEDGE, pose: t < 245 ? mixX(shoveAt(3, 238.99, ph).pose, laugh(t, ph), sm2(239, 245, t)) : laugh(t, ph, 1), flip: true, depth: 0 };
  const lipC = LEDGE_LIP + 30;
  if (t < 286) { const w = walkTo(t, 276, 285, xs, lipC, TS); return { x: w.x, y: ON_LEDGE, pose: w.moving ? w.pose : stand(t, ph), flip: true, depth: 0 }; }
  const onX0 = (tt: number) => stackSurf(tt, ON_STACK.c)[0], onY0 = (tt: number) => stackSurf(tt, ON_STACK.c)[1];
  const hopBase = (tt: number) => laugh(tt, ph, 1);
  const j1 = jumpAt(t, 292, 310, lipC, ON_LEDGE, onX0(310), onY0, stand(t, ph), hopBase(t));
  if (j1 && t < 318) return { ...j1, flip: false, depth: t < 300 ? 0 : -1 };
  if (t < 372) return { x: onX0(t), y: onY0(t) + hopY("c", t), pose: hopPose("c", t, ph, hopBase(t)), flip: false, depth: -1 };
  // 372-382: sees YOU's hand on the lever, steps to the right edge, squats, grips the edge (the top weight's right corner)
  const edge = (tt: number): V => stackSurf(tt, edgeDx(tt));
  const SQUAT: PoseX = { hip: [-20, -86], lean: 40, head: 30, hN: [30, 70], hF: [20, 76], elbow: 1, fN: [20, -4], fF: [-30, -4] };
  if (t < C_HANG[0]) {
    const u = sm2(372, 378, t), dx = lerp(ON_STACK.c, edgeDx(t) - 70, u), p = stackSurf(t, dx);
    return { x: p[0], y: p[1], pose: mixX(hopBase(t), SQUAT, sm2(374, 382, t)), flip: false, depth: -1 };
  }
  return hangC(t, ph, edge);
};
/** c hanging off the stack's right edge by both hands (root = his hands on the edge), the stomp, the swing, the leap */
const hangC = (t: number, ph: number, edge: (t: number) => V): Out => {
  // fingers hooked over the corner: the hands sit a little down the side face, so the stomping heel reaches the lever
  const grip = (tt: number): V => { const e = edge(tt); return [e[0] + 3, e[1] + 18]; };
  // hanging pose in local units with the hands at the origin (facing LEFT = toward the stack -> flipped)
  const HANG: PoseX = { hip: [4, 260], lean: 2, head: -26, hN: [-4, -AR + 2], hF: [6, -AR + 4], elbow: 1, fN: [10, 452], fF: [-10, 450] };
  if (t < C_HANG[1]) {
    // lowering over the edge 382-390 (from the squat to the hang), the hands planted on the edge
    const k = sm2(C_HANG[0], C_HANG[1], t), g = grip(t);
    const SQ: PoseX = { hip: [60, 40], lean: 30, head: 20, hN: [-30, 60], hF: [-20, 66], elbow: 1, fN: [-10, 90], fF: [-40, 92] };
    const p = mixX(SQ, HANG, k);
    return { x: g[0], y: g[1], pose: pinHandsAt(p, [0, 0]), flip: true, depth: -1 };
  }
  // the stomp. The hanging body leans toward the lever (rot about his hands), so it hangs clear of YOU's head; the near knee
  // lifts (386-390), the heel slams onto YOU's hand at 392, grinds (392-400), YOU yanks free (401), the foot lifts away
  const g = grip(t);
  const knob = leverGrip(Math.min(t, 404));
  const rotA = (Math.atan2(knob[0] - g[0], knob[1] - g[1]) * 180) / Math.PI - 2;
  const loc = (w: V, r: number): V => { const v: V = [-(w[0] - g[0]) / TS, (w[1] - g[1]) / TS], c = Math.cos(-r * D2R), sn = Math.sin(-r * D2R); return [v[0] * c - v[1] * sn, v[0] * sn + v[1] * c]; };
  if (t < C_RELEASE - 6) {
    const r = rotA;
    const hl = loc([knob[0], knob[1] - 12], r);
    const lift = sm2(385, 390, t) * (1 - ease.in(clamp((t - 390) / 2)));
    const grind = t >= STOMP && t < 401 ? Math.sin((t - STOMP) * 1.4) * 4 : 0;
    const off = sm2(400, 403, t);
    const fUp: V = [hl[0] + 30, hl[1] - 150], fOn: V = [hl[0] + grind, hl[1]];
    const fN = t < STOMP ? lerpV(lerpV(HANG.fN, fOn, sm2(382, 386, t)), fUp, lift) : lerpV(fOn, [hl[0] + 40, hl[1] - 110], off);
    const pain = t >= STOMP ? Math.exp(-(t - STOMP) / 10) : 0;
    const p: PoseX = { ...HANG, fN, kN: [hl[0] + 70, hl[1] - 140], fF: [HANG.fF[0] - 20, HANG.fF[1] - 20], lean: 2 - 6 * lift, head: -26 + 34 * pain };
    return { x: g[0], y: g[1], pose: pinHandsAt(p, [0, 0]), flip: true, rot: r, depth: -1 };
  }
  // the swing (C_RELEASE-6 .. C_RELEASE): knees tuck, then both legs kick out toward the ledge (body swings right), release
  if (t < C_RELEASE) {
    const k = sm2(C_RELEASE - 6, C_RELEASE, t), tuck = Math.sin(Math.PI * k);
    const p: PoseX = { ...HANG, hip: [4, 260 - 40 * tuck], fN: [40 + 60 * tuck, 440 - 180 * tuck], fF: [30 + 60 * tuck, 446 - 180 * tuck], kN: [120, 300], kF: [110, 306] };
    return { x: g[0], y: g[1], pose: pinHandsAt(p, [0, 0]), flip: true, rot: lerp(rotA, rotA + 46, ease.in(k)), depth: -1 };
  }
  const xb = ledgeBack.c;
  if (t < C_LAND + 8) {
    const g0 = grip(C_RELEASE);
    const T = C_LAND - C_RELEASE;
    // his root (feet) at the release: the hanging feet swung out to the right
    const r0 = (rotA + 46) * D2R, L = 440 * TS;
    const feet0: V = [g0[0] + Math.sin(r0) * L, g0[1] + Math.cos(r0) * L];
    const u = Math.min(t, C_LAND) - C_RELEASE;
    const vy = (ON_LEDGE - feet0[1] - 0.5 * G_J * T * T) / T;
    const y = feet0[1] + vy * u + 0.5 * G_J * u * u, x = lerp(feet0[0], xb, u / T);
    if (t < C_LAND) return { x, y, pose: mixX(airTuck(0), airTuck(1), sm2(0.3, 1, u / T)), flip: false, rot: lerp(-40, 0, sm2(0, 0.6, u / T)), depth: u < 4 ? -1 : 0 };
    const v = t - C_LAND;
    return { x: xb, y: ON_LEDGE, pose: v < 2 ? mixX(airTuck(1), landSquat(), v / 2) : mixX(landSquat(), laughBack(t, ph), sm2(2, 8, v)), flip: false, depth: 0 };
  }
  return ledgeEnd("c", t, ph, xb);
};
/** pin both hands of a hanging pose to a root-local point */
const pinHandsAt = (p: PoseX, at: V): PoseX => {
  const sh: V = [p.hip[0] + Math.sin(p.lean * D2R) * BONE.torso, p.hip[1] - Math.cos(p.lean * D2R) * BONE.torso];
  return { ...p, hN: [at[0] - 3 - sh[0], at[1] - sh[1]], hF: [at[0] + 5 - sh[0], at[1] - sh[1]] };
};
/** back on the ledge (facing YOU): point + laugh while the crane lowers GIVE UP., chant 505-547, freeze 549-600, flung at 600 */
const ledgeEnd = (id: "a" | "b" | "c", t: number, ph: number, x: number): Out => {
  const off = id === "a" ? 0 : id === "b" ? 1 : 2;
  const ch = (tt: number) => chant(tt, off * 0.6);
  let p: PoseX;
  if (t < 500) p = mixX(point(t, ph), laughBack(t, ph), 0.5 + 0.5 * Math.sin(t * 0.07 + ph));
  else if (t < 507) p = mixX(mixX(point(t, ph), laughBack(t, ph), 0.5 + 0.5 * Math.sin(t * 0.07 + ph)), ch(t), sm2(500, 507, t));
  else if (t < 549) p = ch(t);
  else p = still(mixX(ch(548.99), stand(t, ph), sm2(549, 560, t)), t);
  if (t < DROP) return { x, y: ON_LEDGE, pose: p, flip: true, depth: 0 };
  const pre = still(mixX(ch(548.99), stand(599, ph), 1), 599);
  return pitSmall(id, t, ph, pre, x);
};

// ---------------------------------------------------------------- the big THEM
const BIG_X0 = 860;      // root at the stomp (support foot planted at ~969, on the ledge)
export const BIG_X = 1420; // where he stands after stepping back (behind the weights' seats)
const GF = -BOOT.h - 1;  // the giant's ankles sit a boot-height above the ground (local)
const GH = -H + GF + 4;  // his standing hip height (legs straight in the boots)
const gLaugh = (t: number): PoseX => { const h = Math.abs(Math.sin(t * 0.5)); return { hip: [0, GH + 6 + h * 6], lean: -10 + h * 12, head: -20 + h * 14, hN: [40, 40 + h * 4], hF: [30, 48 + h * 4], elbow: 1, fN: [30, GF], fF: [-30, GF] }; };
const gPoint = (t: number): PoseX => { const b = Math.sin(t * 0.15); return { hip: [0, GH + 4], lean: 10, head: 34, hN: [AR - 8, 66 + b * 6], hF: [34, 50], elbow: 1, fN: [30, GF], fF: [-30, GF] }; };
const gCross = (t: number): PoseX => { const b = Math.sin(t * 0.08); return { hip: [0, GH + b], lean: -4, head: 26, hN: [36, 30], hF: [42, 24], elbow: 1, fN: [34, GF], fF: [-34, GF] }; };
/** claps while the minions jump on (hands meet every 8 f) */
export const BIG_CLAPS = Array.from({ length: 6 }, (_, k) => 292 + k * 8);
const gClap = (t: number): PoseX => { let c = 0; for (const f of BIG_CLAPS) c = Math.max(c, Math.exp(-Math.abs(t - f) / 2)); return { hip: [0, GH + 6 - c * 4], lean: -8, head: -6, hN: [56 - 14 * c, 20 - 6 * c], hF: [26 + 16 * c, 28 - 8 * c], elbow: 1, fN: [30, GF], fF: [-30, GF] }; };
/** "IS THAT ALL?" -> furious: a stamp (376), then two big beckoning waves up to the crane (382-410) */
export const BIG_STAMP = 376;
const gAngry = (t: number): PoseX => {
  const st = impulse(t, BIG_STAMP, 2, 5);
  const wv = t < 380 ? 0 : Math.sin(((t - 380) / 14) * Math.PI * 2);
  const up = sm2(378, 384, t) * (1 - sm2(406, 412, t));
  return { hip: [0, GH + 10 + st * 18], lean: 14 - 22 * up + st * 10, head: lerp(20, -40, up) + st * 16, hN: lerpV([50, 40], [20 + 50 * wv, -AR + 12], up), hF: [40, 30], elbow: up > 0.5 ? -1 : 1, fN: [40, GF - (t < BIG_STAMP && t > 370 ? 60 * Math.sin(Math.PI * (t - 370) / 6) : 0)], fF: [-30, GF] };
};
const gHips = (t: number): PoseX => { const b = Math.sin(t * 0.08); return { hip: [0, GH + b], lean: -6, head: 22, hN: [34, 62], hF: [22, 66], elbow: -1, fN: [34, GF], fF: [-34, GF] }; };
const gChant = (t: number): PoseX => { const p = chant(t, 1.2); return { ...p, hip: [p.hip[0], p.hip[1] + GF + 4], fN: [30, GF], fF: [-30, GF] }; };

/** the boot sole (bottom centre) at the stomp: on YOU's head (frames -6..6), then lifted away */
const PRE_H: [number, number][] = [[-6, 430], [-4, 300], [-3, 196], [-2, 104], [-1, 36], [0, 0]];
const soleAt = (t: number): V => {
  const h0 = youHeadTop(0);
  if (t < 0) {
    let h = PRE_H[0][1]; for (let i = 1; i < PRE_H.length; i++) if (t <= PRE_H[i][0]) { const [a, va] = PRE_H[i - 1], [b, vb] = PRE_H[i]; h = lerp(va, vb, (t - a) / (b - a)); break; }
    const hm = youHeadTop(-1);
    return [h0[0] - 6, hm[1] - h + (h < 1 ? 0 : 0)];
  }
  // pressing: follows the head down (the knees give) for 3 frames, the leg locks, YOU drops out from under it
  const hp = youHeadTop(Math.min(t, 2.5));
  return [hp[0] - 6, hp[1]];
};
/** boot rotation (deg, in the giant's local frame: + = toe down) */
const bootRotL = (t: number) => (t < 0 ? 8 * clamp(-t / 4) : t < 6 ? 0 : -14 * Math.sin(Math.PI * clamp((t - 6) / 16)));
type GState = { x: number; y: number; pose: PoseX; flip: boolean; rot: number; nearRot: number; farRot: number };
/** the giant's kick leg target (local ankle) from a world sole point */
const ankleFromSole = (sole: V, rotL: number, x: number, y: number): V => {
  const sl = toL(sole, x, y, BS, true), r = rotL * D2R;
  const cx = BOOT_C[0] * Math.cos(r) - BOOT_C[1] * Math.sin(r), cy = BOOT_C[0] * Math.sin(r) + BOOT_C[1] * Math.cos(r);
  return [sl[0] - cx, sl[1] - cy];
};
const STOMP_P: PoseX = { hip: [40, -150], lean: 18, head: 40, hN: [80, -40], hF: [-90, 0], elbow: 1, fN: [110, -20], fF: [-30, GF], kN: [120, -190], kF: [10, -80] };
const bigMain = (t: number): GState => {
  const base = { y: LEDGE_Y, flip: true, rot: 0, nearRot: 0, farRot: 0 };
  if (t < 8) {
    const x = BIG_X0, rotL = bootRotL(t);
    const fN = ankleFromSole(soleAt(Math.min(t, 6)), rotL, x, LEDGE_Y);
    const s = t < 0 ? 0 : impulse(t, 0, 1, 4);
    return { ...base, x, pose: { ...STOMP_P, fN, hip: [40 + s * 4, -150 + s * 10], lean: 18 + s * 6, head: 40 + s * 8 }, nearRot: rotL };
  }
  // 8-34: the leg lifts off and swings back, he steps back to BIG_X (two strides), laughing at what he did
  if (t < 34) {
    const u = sm2(8, 32, t), x = lerp(BIG_X0, BIG_X, u);
    const sole0 = soleAt(6), rotL = bootRotL(t);
    // the near (kick) boot: lifted up and back, plants at its stance spot at 26
    const plantN: V = [BIG_X - 26 * BS, LEDGE_Y];
    const k = sm2(8, 26, t);
    const sole: V = [lerp(sole0[0], plantN[0], k), lerp(sole0[1], plantN[1], k) - 300 * Math.sin(Math.PI * k)];
    const fN = t < 26 ? ankleFromSole(sole, rotL, x, LEDGE_Y) : [26, GF] as V;
    // the far (support) foot: planted at the stomp spot until 22, steps to its stance 22-32
    const f0W = BIG_X0 + 30 * BS, f1W = BIG_X + 26 * BS, kf = sm2(22, 32, t);
    const fw = lerp(f0W, f1W, kf), fF: V = [-(fw - x) / BS, GF - 40 * Math.sin(Math.PI * kf)];
    const body = mixX(STOMP_P, gLaugh(t), sm2(10, 30, t));
    return { ...base, x, pose: { ...body, fN, fF, kN: undefined, kF: undefined }, nearRot: t < 26 ? rotL : 0 };
  }
  const x = BIG_X;
  const K: PK = [34, gLaugh] as PK;
  const p = keysX(t, [K, [96, gLaugh], [104, gPoint], [150, gPoint], [158, gCross], [240, gCross], [246, gLaugh], [286, gLaugh], [290, gClap], [338, gClap], [344, gLaugh], [370, gLaugh], [373, gAngry], [412, gAngry], [420, gHips], [500, gHips], [506, gChant], [549, gChant], [556, (tt) => still(gChant(548.99), tt)]]);
  return { ...base, x, pose: p };
};
/** the giant flung + slumped in the pit */
const bigPit = (t: number): GState => {
  const pre = bigMain(599.99);
  const P = PIT.big, t0 = 603;
  const sitHip: V = [P.x, P.y - 14 * BS];
  const lp = shiftX(pre.pose, [-pre.pose.hip[0], -pre.pose.hip[1]]);
  const hip0: V = [pre.x - pre.pose.hip[0] * BS, LEDGE_Y + pre.pose.hip[1] * BS];
  // slumped sitting against ALONE (to his right), knees up, feet on the plinth top (y 520), head lolling
  const SLUMP = (tt: number): PoseX => { const w = Math.sin(tt * 0.15); return { hip: [0, 0], lean: -7 + 2 * w, head: 46 + 8 * w, hN: [-24, 120], hF: [-40, 112], elbow: 1, fN: [60, -72], fF: [72, -76], kN: [40, -150], kF: [50, -154] }; };
  const LOOKUP = (tt: number): PoseX => { const w = Math.sin(tt * 0.13); return { ...SLUMP(tt), lean: -12 + 2 * w, head: -42 + 5 * w, hN: [-30, 110] }; };
  const r: Rag = { t0, hip0, land: P.land, hip1: sitHip, spin: -1, rot1: 0 };
  if (t < t0) return { ...pre };
  if (t < r.land) {
    const g = ragAt(r, t);
    return { x: g.x, y: g.y, pose: mixX(mixX(lp, flail(t, 0.3), sm2(t0, t0 + 6, t)), SLUMP(t), sm2(r.land - 10, r.land, t)), flip: true, rot: g.rot, nearRot: 0, farRot: 0 };
  }
  const p = t < 716 ? SLUMP(t) : mixX(SLUMP(t), LOOKUP(t), sm2(716, 730, t));
  const bounce = -30 * Math.max(0, Math.sin(Math.PI * clamp((t - r.land) / 7))) * Math.exp(-(t - r.land) / 6);
  return { x: P.x, y: sitHip[1] + bounce, pose: p, flip: true, rot: 0, nearRot: 0, farRot: 0 };
};
const bigAt = (t: number): GState => (t < DROP ? bigMain(t) : bigPit(t));

// ---------------------------------------------------------------- public API
/** the big THEM's boot (near foot): sole bottom centre (world), rotation (deg, world), opacity, scale (= BS) */
export const bootAt = (t: number): { x: number; y: number; rot: number; op: number; s: number } => {
  const loop = t >= 828;
  const tt = loop ? t - 840 : t;
  const g = bigAt(tt), j = solveX(g.pose);
  const r = g.nearRot * D2R;
  const cx = BOOT_C[0] * Math.cos(r) - BOOT_C[1] * Math.sin(r), cy = BOOT_C[0] * Math.sin(r) + BOOT_C[1] * Math.cos(r);
  const w = toWorld({ x: g.x, y: g.y, rot: g.rot, flip: g.flip }, [j.aN[0] + cx, j.aN[1] + cy], BS);
  return { x: w[0], y: w[1] + (loop ? TOP_Y : 0), rot: (g.flip ? -1 : 1) * (g.nearRot + g.rot), op: loop ? sm2(828, 832, t) : 1, s: BS };
};
/** both boots' local rotations for drawing (deg, giant-local) */
export const bigBootRots = (t: number): [number, number] => { const g = bigAt(t >= 828 ? t - 840 : t); return [g.nearRot, g.farRot]; };

export const themAt = (t: number): ThemState[] => {
  const out: ThemState[] = [];
  // the giant (+ the loop copy: the next giant at the top, frame t-840 shifted by TOP_Y, appears 828-839)
  if (t < 828 || t >= 840) {
    const g = bigAt(t);
    out.push(fin({ id: "big", x: g.x, y: g.y, s: BS, pose: g.pose, flip: g.flip, rot: g.rot, op: 1, depth: t < DROP ? 1 : 0, big: true }));
  } else {
    const g = bigAt(t - 840);
    out.push(fin({ id: "big2", x: g.x, y: g.y + TOP_Y, s: BS, pose: g.pose, flip: g.flip, rot: g.rot, op: sm2(828, 832, t), depth: 1, big: true }));
    const a = themA(t - 840);
    out.push(fin({ id: "a2", x: a.x, y: a.y + TOP_Y, s: TS, pose: a.pose, flip: a.flip, rot: 0, op: sm2(828, 832, t), depth: 0, big: false }));
  }
  if (t < 828) {
    for (const [id, f] of [["a", themA], ["b", themB], ["c", themC]] as const) {
      const o = f(t);
      if ((o.op ?? 1) <= 0.01) continue;
      out.push(fin({ id, x: o.x, y: o.y, s: TS, pose: o.pose, flip: o.flip, rot: o.rot ?? 0, op: o.op ?? 1, depth: o.depth, big: false }));
    }
  }
  return out;
};

// ---------------------------------------------------------------- events (sound)
export const CAST_EVENTS = {
  stomp: 0, bootLift: [8, 26], bigSteps: [26, 32],
  shoves: WEIGHTS.slice(0, 4).map((w) => w.drop), pushRuns: WEIGHTS.slice(0, 4).map((w) => [w.drop - 12, w.drop - 2]),
  jumpOffLedge: [272, 282, 292], landOnStack: [290, 300, 310], bigClaps: BIG_CLAPS,
  hopLandings: STACK_HOPS.map((h) => { const o: number[] = []; for (let L = h.t0 + h.per; L <= h.end; L += h.per) o.push(L); return o; }).flat().sort((a, b) => a - b),
  bigStamp: BIG_STAMP, craneWaves: [382, 396], handStomp: STOMP, cRelease: C_RELEASE, cLandsLedge: C_LAND, hopBackLand: [422, 426],
  chantHits: CHANT_HITS, flung: [601, 602, 603], pitHits: { big: PIT.big.land, a: PIT.a.land, b: PIT.b.land, c: PIT.c.land }, sitUp: [700, 705, 709],
  laughs: [[30, 96], [134, 236], [244, 286], [344, 370]],
};
