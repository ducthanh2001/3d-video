// THE HARDER THEY PUSH YOU DOWN — YOU's motion: one pure function of the frame, world units of tl.ts (plate top at rest y = 0,
// x right, y DOWN). The rig is the kit's 2-bone IK figure (kit/hero) drawn by figs.tsx in the Power neon look. Poses face
// right; hands are shoulder-relative, feet / knee + elbow hints root-relative (local units, world = local * S).
//
// `x, y` is the figure ROOT (the ground point under the standing hip). Through the push-down (0-600) the root is fixed at
// X0 on the plate top (y = plateDepth(t)): the feet / knees / forearms never slide. youJ / youHead / youHandR / youHandL /
// youShoulders give true world positions.
//
// Rig helpers (PoseX knee / elbow hints, solveX, mixX in angle space) are copied from lastplace/you.ts.
// Extra: PoseX.bow = a bowed back (the mid-spine pushed out dorsally, local units), drawn by figs.tsx and used by the stack
// support point.
import { D2R, V, clamp, ease, lerp, lerpV, noise1 } from "../../kit/core";
import { BONE, HIP_H, Joints, Pose, mixPose, solvePose } from "../../kit/hero";
import { DROP, S, TOP_Y, TROPHY_Y, WEIGHTS, plateDepth, pressureKg } from "./tl";
import { leverGrip } from "./world";

const H = HIP_H, AR = BONE.uArm + BONE.fArm;

// ---------------------------------------------------------------- rig helpers (from lastplace)
/** bow = bowed back (local units); sf = where the bottom weight's FRONT end sits along the back, relative to the shoulder (local,
 *  along the stack; + = in front of the shoulder, over the ducked head) */
export type PoseX = Pose & { kN?: V; kF?: V; eN?: V; eF?: V; bow?: number; sf?: number };

const ikPick = (root: V, target: V, l1: number, l2: number, hint: V): { mid: V; end: V } => {
  const dx = target[0] - root[0], dy = target[1] - root[1];
  const dist = Math.hypot(dx, dy) || 1e-6, d = Math.min(Math.max(dist, Math.abs(l1 - l2) + 1), l1 + l2 - 0.01);
  const base = Math.atan2(dy, dx);
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const m1: V = [root[0] + l1 * Math.cos(base + a), root[1] + l1 * Math.sin(base + a)];
  const m2: V = [root[0] + l1 * Math.cos(base - a), root[1] + l1 * Math.sin(base - a)];
  const d1 = Math.hypot(m1[0] - hint[0], m1[1] - hint[1]), d2 = Math.hypot(m2[0] - hint[0], m2[1] - hint[1]);
  return { mid: d1 <= d2 ? m1 : m2, end: [root[0] + (dx / dist) * d, root[1] + (dy / dist) * d] };
};
export const solveX = (p: PoseX): Joints => {
  const j = solvePose(p);
  if (p.kN) { const r = ikPick(p.hip, p.fN, BONE.thigh, BONE.shin, p.kN); j.kN = r.mid; j.aN = r.end; }
  if (p.kF) { const r = ikPick(p.hip, p.fF, BONE.thigh, BONE.shin, p.kF); j.kF = r.mid; j.aF = r.end; }
  if (p.eN) { const r = ikPick(j.sh, [j.sh[0] + p.hN[0], j.sh[1] + p.hN[1]], BONE.uArm, BONE.fArm, p.eN); j.eN = r.mid; j.wN = r.end; }
  if (p.eF) { const r = ikPick(j.sh, [j.sh[0] + p.hF[0], j.sh[1] + p.hF[1]], BONE.uArm, BONE.fArm, p.eF); j.eF = r.mid; j.wF = r.end; }
  return j;
};
/** pose mix in ANGLE space (limbs rotate, so knees / elbows never flip and hands travel on arcs); planted ends stay planted */
export const mixX = (a: PoseX, b: PoseX, k: number): PoseX => {
  k = clamp(k);
  if (k <= 0) return a;
  if (k >= 1) return b;
  const ja = solveX(a), jb = solveX(b);
  const m: PoseX = mixPose(a, b, k);
  const j = solvePose(m);
  const ang = (p: V, q: V) => Math.atan2(q[1] - p[1], q[0] - p[0]);
  const lerpA = (x: number, y: number) => { let d = y - x; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return x + d * k; };
  const limb = (root: V, ra: V, ma: V, ea: V, rb: V, mb: V, eb: V, l1: number, l2: number): [V, V] => {
    const t1 = lerpA(ang(ra, ma), ang(rb, mb)), t2 = lerpA(ang(ma, ea), ang(mb, eb));
    const mid: V = [root[0] + Math.cos(t1) * l1, root[1] + Math.sin(t1) * l1];
    const end: V = [mid[0] + Math.cos(t2) * l2, mid[1] + Math.sin(t2) * l2];
    if (Math.hypot(ea[0] - eb[0], ea[1] - eb[1]) < 4) { const e = lerpV(ea, eb, k); return [ikPick(root, e, l1, l2, mid).mid, e]; }
    return [mid, end];
  };
  const [kN, fN] = limb(j.hip, ja.hip, ja.kN, ja.aN, jb.hip, jb.kN, jb.aN, BONE.thigh, BONE.shin);
  const [kF, fF] = limb(j.hip, ja.hip, ja.kF, ja.aF, jb.hip, jb.kF, jb.aF, BONE.thigh, BONE.shin);
  const [eN, wN] = limb(j.sh, ja.sh, ja.eN, ja.wN, jb.sh, jb.eN, jb.wN, BONE.uArm, BONE.fArm);
  const [eF, wF] = limb(j.sh, ja.sh, ja.eF, ja.wF, jb.sh, jb.eF, jb.wF, BONE.uArm, BONE.fArm);
  return { ...m, bow: lerp(a.bow ?? 0, b.bow ?? 0, k), sf: lerp(a.sf ?? 0, b.sf ?? 0, k), fN, fF, kN, kF, eN, eF, hN: [wN[0] - j.sh[0], wN[1] - j.sh[1]], hF: [wF[0] - j.sh[0], wF[1] - j.sh[1]] };
};
export const shOf = (p: Pose): V => [p.hip[0] + Math.sin(p.lean * D2R) * BONE.torso, p.hip[1] - Math.cos(p.lean * D2R) * BONE.torso];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
export const shiftX = (p: PoseX, d: V): PoseX => ({ ...p, hip: add(p.hip, d), fN: add(p.fN, d), fF: add(p.fF, d), kN: p.kN && add(p.kN, d), kF: p.kF && add(p.kF, d), eN: p.eN && add(p.eN, d), eF: p.eF && add(p.eF, d) });
export const mirrorX = (p: PoseX): PoseX => {
  const m = (v: V): V => [-v[0], v[1]];
  return { hip: m(p.hip), lean: -p.lean, head: -p.head, hN: m(p.hN), hF: m(p.hF), fN: m(p.fN), fF: m(p.fF), elbow: p.elbow, bow: p.bow, sf: p.sf,
    kN: p.kN && m(p.kN), kF: p.kF && m(p.kF), eN: p.eN && m(p.eN), eF: p.eF && m(p.eF) };
};
export const withHints = (p: PoseX): PoseX => { const j = solveX(p); return { ...p, kN: p.kN ?? j.kN, kF: p.kF ?? j.kF, eN: p.eN ?? j.eN, eF: p.eF ?? j.eF }; };
/** pose-to-pose keys: [frame, pose(t)], eased between consecutive keys (repeat a key to hold) */
export type PK = [number, (t: number) => PoseX];
export const keysX = (t: number, ks: PK[], e: (u: number) => number = ease.inOut): PoseX => {
  if (t <= ks[0][0]) return ks[0][1](t);
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) { const [a, pa] = ks[i - 1], [b, pb] = ks[i]; return mixX(pa(t), pb(t), e((t - a) / (b - a))); }
  return ks[ks.length - 1][1](t);
};
export const CK = (p: PoseX) => () => p;
export const tremble = (t: number, amp: number, seed = 0) => amp * (noise1(t * 1.7, seed) * 0.7 + Math.sin(t * 2.3 + seed) * 0.3);
/** an impact impulse: 0 before `at`, slams to 1 in `rise` frames, then a damped rebound (slight overshoot) */
export const impulse = (t: number, at: number, rise = 2.5, decay = 7) => {
  const u = t - at;
  if (u < 0) return 0;
  if (u < rise) return ease.out(u / rise);
  const v = u - rise;
  return Math.exp(-v / decay) * Math.cos(v * 0.32);
};
const sm2 = (a: number, b: number, t: number) => ease.inOut(clamp((t - a) / (b - a)));

// ---------------------------------------------------------------- placement
/** YOU's root x on the plate (0-600) */
export const X0 = 300;
/** where he lands on the top platform (facing LEFT, the trophy at x = 0 in front of him) */
export const X_TOP = 168;
const toL = (w: V, x: number, y: number): V => [(w[0] - x) / S, (w[1] - y) / S];

// ---------------------------------------------------------------- key poses (local, facing right, root on the plate)
const PRE = (t: number): PoseX => { const b = Math.sin(t * 0.09); return { hip: [0, -H + b * 1.2], lean: -2 + b * 0.8, head: -16 + Math.sin(t * 0.05) * 2, hN: [14 + b * 2, AR - 12], hF: [-10 - b * 2, AR - 12], fN: [22, 0], fF: [-22, 0], elbow: 1 }; };
// the boot hits: head driven down into the shoulders, knees give, arms jerk out
const IMPACT: PoseX = { hip: [-4, -H + 20], lean: 8, head: 40, hN: [92, -6], hF: [-84, 4], fN: [22, 0], fF: [-22, 0], elbow: 1 };
const BUCKLE: PoseX = { hip: [-10, -H + 64], lean: 22, head: 52, hN: [96, 30], hF: [-80, -10], fN: [30, 0], fF: [-26, 0], elbow: 1, kF: [-10, -110] };
// down on the far knee, near foot planted ahead, near hand slapped flat on the plate, head crushed down
const KNEEHIT: PoseX = { hip: [-34, -96], lean: 74, head: 58, hN: [0, 0], hF: [-58, 20], fN: [58, 0], fF: [-118, -5], kF: [-28, -6], kN: [36, -96], elbow: 1, eN: [80, -70] };
const KNEEHOLD = (t: number): PoseX => { const b = Math.sin(t * 0.3); return { ...KNEEHIT, hip: [-36, -92 + b * 1.5], lean: 77 + b, head: 62, hF: [-40, 50] }; };
const KNEEUP = (t: number): PoseX => ({ ...KNEEHOLD(t), hip: [-30, -100], lean: 52, head: 6 });
const RISE: PoseX = { hip: [-16, -H + 62], lean: 26, head: -16, hN: [40, 62], hF: [20, 70], fN: [48, 0], fF: [-56, 0], elbow: 1 };
// sees the weight coming: chin up toward the ledge, knees loaded, hands coming up
const LOOK: PoseX = { hip: [-18, -H + 56], lean: 22, head: -34, hN: [52, 0], hF: [40, 10], fN: [50, 0], fF: [-56, 0], elbow: 1 };
// braced to take it on the back: bent over, head ducked, hands up beside the head
const READY: PoseX = { hip: [-24, -H + 56], lean: 54, head: 92, hN: [30, -26], hF: [16, -22], fN: [50, 0], fF: [-56, 0], elbow: 1, sf: 82 };
// BILLS: half squat, bent well over so the iron lies on the upper back; the head ducks under its front end
const C1: PoseX = { hip: [-30, -H + 62], lean: 63, head: 104, hN: [20, -10], hF: [10, -8], fN: [50, 0], fF: [-56, 0], elbow: 1, bow: 6, sf: 84 };
// REJECTED: both knees down
const C2: PoseX = { hip: [-26, -98], lean: 65, head: 100, hN: [20, -10], hF: [10, -8], fN: [-116, -5], fF: [-108, -6], kN: [-22, -6], kF: [-16, -7], elbow: 1, bow: 8, sf: 80 };
// NO MONEY: kneeling, hunched, back bowed
const C3: PoseX = { hip: [-34, -92], lean: 71, head: 94, hN: [20, -10], hF: [10, -8], fN: [-124, -5], fF: [-116, -6], kN: [-40, -6], kF: [-34, -7], elbow: 1, bow: 11, sf: 74 };
// ALONE: lower still, the near arm stretched to the lever
const C4: PoseX = { hip: [-40, -88], lean: 76, head: 86, hN: [20, -10], hF: [10, -8], fN: [-134, -5], fF: [-126, -6], kN: [-54, -6], kF: [-48, -7], elbow: 1, bow: 12, sf: 44 };
// THEM jump on: forced down into a push-up brace on hands and knees
const C4B: PoseX = { ...C4, hip: [-44, -86], lean: 80, head: 78, bow: 11, sf: 10 };
const C5: PoseX = { hip: [-48, -88], lean: 84, head: 72, hN: [20, -10], hF: [10, -8], fN: [-160, -5], fF: [-152, -6], kN: [-82, -6], kF: [-76, -7], elbow: 1, bow: 9, sf: -8 };
// GIVE UP: crushed into a child's pose: chest nearly on the plate, forearm flat, knees under the hips, feet kicked up
const C6: PoseX = { hip: [-64, -88], lean: 99, head: 8, hN: [20, -10], hF: [10, -8], fN: [-195, -53], fF: [-192, -50], kN: [-112, -6], kF: [-112, -6], elbow: 1, bow: 5, sf: -20 };
// the launch: dead straight, arms tight overhead (one hand over the other), toes pointed
const LAUNCH: PoseX = { hip: [0, -H - 6], lean: 0, head: -8, hN: [4, -AR + 3], hF: [-3, -AR + 5], fN: [5, -8], fF: [-4, -6], elbow: 1, eN: [10, -260], eF: [0, -262] };
const LAUNCH_T = (t: number): PoseX => { const w = Math.sin(t * 0.8) * 1.2; return { ...LAUNCH, hip: [w * 0.3, -H - 6], fN: [5 + w, -8], fF: [-4 - w, -6] }; };
const TUCK: PoseX = { hip: [0, -H + 6], lean: 10, head: 4, hN: [50, 10], hF: [-40, 20], fN: [30, -70], fF: [-20, -56], elbow: 1 };
const LANDC: PoseX = { hip: [-14, -100], lean: 34, head: 10, hN: [58, 120], hF: [-30, 70], fN: [44, 0], fF: [-50, 0], elbow: 1 };
const REACHT: PoseX = { hip: [-8, -H + 40], lean: 30, head: 18, hN: [60, 110], hF: [-26, 66], fN: [40, 0], fF: [-50, 0], elbow: 1 };
const RAISE = (t: number): PoseX => { const b = Math.sin(t * 0.12); return { hip: [0, -H + b * 1.5], lean: -8 + b, head: -26 + b * 2, hN: [10, -AR + 2], hF: [40, 50], fN: [34, 0], fF: [-34, 0], elbow: 1, eN: [20, -250] }; };
const RAISE2 = (t: number): PoseX => { const b = Math.sin(t * 0.12); return { ...RAISE(t), hF: [-56, -96 - b * 6], head: -30 + b * 2 }; };
const PLACE: PoseX = { hip: [-10, -H + 44], lean: 36, head: 22, hN: [70, 96], hF: [-30, 70], fN: [40, 0], fF: [-48, 0], elbow: 1 };

// ---------------------------------------------------------------- the stack support (the bottom of the weight stack)
/** the stack's tilt (deg, SVG: - = its front end up): it lies on the back, following most of the back's slope (a standing,
 *  bent-over carry tilts it; the flat push-up hold lays it level). The pose's lean tremble + landing slams tilt it too. */
export const stackTiltL = (p: PoseX) => clamp(-(90 - p.lean) * 0.55, -16, 6);
/** half the neon tube + a hair (local): the iron rests ON the tube, never in it */
const TUBE = 5;
/** local: the bottom centre of the weight stack + its tilt. The bottom weight's underside is tangent to the highest point of
 *  the (bowed) back measured along the stack's up-normal, its front end at the shoulder + pose.sf. */
export const supportF = (p: PoseX, w0 = WEIGHTS[0].w / S): { c: V; rot: number; u: V; tau: V } => {
  const j = solveX(p), L = p.lean * D2R, n: V = [-Math.cos(L), -Math.sin(L)], bow = p.bow ?? 0;
  const rot = stackTiltL(p), r = rot * D2R, u: V = [Math.sin(r), -Math.cos(r)], tau: V = [Math.cos(r), Math.sin(r)];
  const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1];
  let m = -Infinity;
  for (let k = 0.15; k <= 1.0001; k += 0.05) {
    const off = bow * Math.min(1, 1.15 * Math.sin(Math.PI * k));
    m = Math.max(m, dot([j.hip[0] + (j.sh[0] - j.hip[0]) * k + n[0] * off, j.hip[1] + (j.sh[1] - j.hip[1]) * k + n[1] * off], u));
  }
  m = Math.max(m, dot(lerpV(j.sh, j.neck, 0.6), u));
  m += TUBE;
  const sc = dot(j.sh, tau) + (p.sf ?? 0) - w0 / 2;
  return { c: [tau[0] * sc + u[0] * m, tau[1] * sc + u[1] * m], rot, u, tau };
};

// ---------------------------------------------------------------- impacts (each weight landing = a slam down + rebound)
/** [frame, hip drop (local)] — weights, THEM landing on the stack, GIVE UP */
export const LANDINGS: [number, number][] = [[60, 15], [135, 19], [210, 24], [240, 29], [290, 9], [300, 9], [310, 10], [500, 36]];
/** the THEM's little hops in place on top of the stack ("JUMP! JUMP!"), out of phase. Landing k = t0 + per * (k + 1);
 *  each hop is HOP_AIR frames in the air. cast.ts animates them from this table; YOU dips at every landing. */
export const HOP_AIR = 8;
export const STACK_HOPS: { id: "a" | "b" | "c"; t0: number; per: number; end: number }[] = [
  { id: "a", t0: 312, per: 14, end: 398 },
  { id: "b", t0: 317, per: 15, end: 398 },
  { id: "c", t0: 315, per: 13, end: 370 },
];
export const hopLandings = (id?: string): number[] => {
  const out: number[] = [];
  for (const h of STACK_HOPS) { if (id && h.id !== id) continue; for (let L = h.t0 + h.per; L <= h.end; L += h.per) out.push(L); }
  return out.sort((a, b) => a - b);
};
const HOPS = hopLandings();
const dipAt = (t: number) => {
  let d = 0;
  for (const [f, a] of LANDINGS) d += a * impulse(t, f, 2.5, 7);
  for (const f of HOPS) d += 2.2 * impulse(t, f, 1.5, 4);
  return d;
};

// ---------------------------------------------------------------- strain + tremble
const kgAt = (t: number) => pressureKg(t);
export const strainAt = (t: number) => {
  if (t >= DROP) return t < 606 ? 1 - (t - DROP) / 6 : 0;
  if (t < 60) return 0.55 * Math.exp(-t / 25) + 0.15;
  const base = clamp(0.2 + 0.8 * Math.sqrt(kgAt(t) / 3250));
  let spike = 0; for (const [f] of LANDINGS) spike = Math.max(spike, 0.3 * impulse(t, f, 2, 10));
  return clamp(base + spike);
};
const shakeAmp = (t: number) => {
  if (t >= DROP) return 0;
  if (t >= 549) return lerp(1.1, 0.25, sm2(549, 562, t));   // the silence: everything goes still
  return 0.3 + 3.1 * Math.pow(strainAt(t), 1.5);             // the heavier the load, the harder he shakes
};

// ---------------------------------------------------------------- hand modes
type Mode = "free" | "slap" | "stack" | "lever" | "crushed" | "yank" | "shake" | "brace" | "plate" | "pull";
type HK = { at: number; m: Mode; d: number };
const HAND_R: HK[] = [
  { at: 0, m: "free", d: 1 }, { at: 3, m: "slap", d: 2.5 }, { at: 30, m: "free", d: 7 }, { at: 51, m: "stack", d: 8 },
  { at: 229, m: "lever", d: 9 }, { at: 392, m: "crushed", d: 1 }, { at: 401, m: "yank", d: 4 }, { at: 405, m: "shake", d: 3 },
  { at: 420, m: "brace", d: 8 }, { at: 600, m: "free", d: 5 },
];
const HAND_L: HK[] = [
  { at: 0, m: "free", d: 1 }, { at: 51, m: "stack", d: 8 }, { at: 294, m: "plate", d: 7 },
  { at: 428, m: "lever", d: 12 }, { at: 600, m: "pull", d: 0.01 }, { at: 603, m: "free", d: 5 },
];
/** the lever knob (world) = world.tsx leverGrip (moves down with the plate; released 600-604, pulled toward YOU) */
export const leverHandle = (t: number): V => leverGrip(Math.min(t, 640));
/** the elbow for a reach to a low point: hanging below the shoulder-hand line, unless that would put it through the plate */
const elbowPick = (sh: V, h: V): V => {
  const dx = h[0] - sh[0], dy = h[1] - sh[1], L = Math.hypot(dx, dy) || 1, d = Math.min(L, AR - 0.5);
  const a = Math.acos(clamp((BONE.uArm ** 2 + d * d - BONE.fArm ** 2) / (2 * BONE.uArm * d), -1, 1)), base = Math.atan2(dy, dx);
  const m1: V = [sh[0] + BONE.uArm * Math.cos(base + a), sh[1] + BONE.uArm * Math.sin(base + a)];
  const m2: V = [sh[0] + BONE.uArm * Math.cos(base - a), sh[1] + BONE.uArm * Math.sin(base - a)];
  const low = m1[1] > m2[1] ? m1 : m2, high = m1[1] > m2[1] ? m2 : m1;
  return low[1] < -11 ? low : high;
};
/** hand target (root-local) + elbow hint for a mode; null = the pose's own hand */
const modeTarget = (m: Mode, t: number, p: PoseX, x: number, y: number, near: boolean): { h: V; e: V } | null => {
  const sh = shOf(p);
  switch (m) {
    case "free": return null;
    case "slap": return { h: [118, -5], e: [sh[0] + 30, sh[1] + 70] };
    case "stack": {
      // palms up under the bottom weight's front end (it overhangs the ducked head): pushing it up like a strongman
      const f = supportF(p), w0 = WEIGHTS[0].w / S, a = w0 / 2 - (near ? 9 : 24), b = -8.5;
      const h: V = [f.c[0] + f.tau[0] * a + f.u[0] * b, f.c[1] + f.tau[1] * a + f.u[1] * b];
      return { h, e: [h[0] + (near ? 6 : -4), h[1] + 80] };
    }
    case "lever": case "pull": {
      const lh = toL(leverHandle(t), x, y), h: V = [lh[0] - 4, lh[1] + 2];
      return { h, e: elbowPick(sh, h) };
    }
    case "crushed": {
      const lh = toL(leverHandle(t), x, y), u = t - 392, press = 5 * ease.out(clamp(u / 1.5));
      const h: V = [lh[0] + tremble(t * 2, 1.2, 3), lh[1] + press + tremble(t * 2, 1, 4)];
      return { h, e: elbowPick(sh, h) };
    }
    case "yank": return { h: [sh[0] + 34, sh[1] + 62], e: [sh[0] - 10, sh[1] + 56] };
    case "shake": {
      const k = Math.exp(-Math.max(0, t - 405) / 14);
      return { h: [sh[0] + 34 + Math.sin(t * 2.6) * 9 * k, sh[1] + 62 + Math.cos(t * 2.1) * 7 * k], e: [sh[0] - 10, sh[1] + 56] };
    }
    case "brace": {
      // shoulder low enough (C6): forearm flat on the plate, elbow behind; higher (C5): hand flat on the plate, arm bent
      const dyS = -sh[1] - 6, k = clamp((76 - dyS) / 12);
      const ex = sh[0] - Math.sqrt(Math.max(0, BONE.uArm * BONE.uArm - Math.min(dyS, BONE.uArm - 1) ** 2));
      const fore = { h: [ex + BONE.fArm - 3, -6] as V, e: [ex, -6] as V };
      const hand = { h: [sh[0] + 46, -6] as V, e: [sh[0] - 14, sh[1] + 56] as V };
      return { h: lerpV(hand.h, fore.h, k), e: lerpV(hand.e, fore.e, k) };
    }
    case "plate": return { h: [sh[0] + 64, -6], e: [sh[0] + 6, sh[1] + 60] };
  }
};
const handAt = (list: HK[], t: number, p: PoseX, x: number, y: number, near: boolean): { h: V; e?: V } => {
  const own: V = near ? p.hN : p.hF;
  const sh = shOf(p);
  const res = (m: Mode): { h: V; e?: V } => { const r = modeTarget(m, t, p, x, y, near); return r ? { h: [r.h[0] - sh[0], r.h[1] - sh[1]], e: r.e } : { h: own, e: near ? p.eN : p.eF }; };
  let i = 0; while (i + 1 < list.length && list[i + 1].at <= t) i++;
  const cur = list[i], u = clamp((t - cur.at) / cur.d);
  const b = res(cur.m);
  if (i === 0 || u >= 1) return b;
  const a = res(list[i - 1].m), k = ease.inOut(u);
  const h = lerpV(a.h, b.h, k);
  // hands travel on a slight arc (lifted in the middle of the move)
  const lift = 14 * Math.sin(Math.PI * k) * (cur.m === "lever" || cur.m === "stack" ? 1 : 0.4);
  const ea = a.e ?? b.e, eb = b.e ?? a.e;
  return { h: [h[0], h[1] - lift], e: ea && eb ? lerpV(ea, eb, k) : undefined };
};

// ---------------------------------------------------------------- state
export type GripHand = "R" | "L" | null;
export type YouState = { x: number; y: number; pose: PoseX; rot: number; flip?: boolean; gripHand: GripHand; strain: number };

// ---------------------------------------------------------------- 0-600: the push-down (root fixed on the plate)
const BODY_KEYS: PK[] = [
  [0, CK(IMPACT)], [2, CK(BUCKLE)], [5, CK(KNEEHIT)], [9, KNEEHOLD], [27, KNEEHOLD], [33, KNEEUP], [40, CK(RISE)], [46, CK(LOOK)],
  [55, CK(READY)], [60, CK(C1)], [135, CK(C1)], [140, CK(C2)], [210, CK(C2)], [215, CK(C3)], [240, CK(C3)], [245, CK(C4)],
  [290, CK(C4)], [294, CK(C4B)], [300, CK(C4B)], [306, CK(C5)], [500, CK(C5)], [506, CK(C6)],
];
/** extra head tilt (deg, + = down): ducks, the "IS THAT ALL?" chin-up, the hand-crush flinch, the silent look up the pole */
const headAdd = (t: number) => {
  let a = 0;
  // during the weights' falls: a quick glance up at what is coming (only a little: his head is pinned under the iron)
  a += -12 * sm2(196, 202, t) * (1 - sm2(206, 209, t));
  a += -16 * sm2(226, 231, t) * (1 - sm2(236, 239, t));
  // IS THAT ALL? (330-372): defiant chin up at THEM, held, then back down
  a += -72 * sm2(328, 337, t) * (1 - sm2(370, 380, t));
  // the hand crush (392): the head jerks up in pain, then drops
  a += -46 * impulse(t, 392, 2, 9);
  // the silence: slowly lifts his head to look straight up the pole (556-580), holds
  a += -80 * sm2(556, 580, t);
  return a;
};
/** knees planted on the plate: the hip is kept exactly one thigh from the planted knee (it swings round it when slammed) and
 *  the shin lies flat, so the knee tube rests ON the plate instead of sinking through it. w = how planted (0..1) */
const KNEE_Y = -5;
const plantKnees = (p: PoseX, w: number, which: "F" | "both"): PoseX => {
  if (w <= 0) return p;
  const kx = which === "F" ? (p.kF ?? [-28, 0])[0] : ((p.kN ?? [0, 0])[0] + (p.kF ?? [0, 0])[0]) / 2;
  const K: V = [kx, KNEE_Y];
  const dx = p.hip[0] - K[0], dy = p.hip[1] - K[1], n = Math.hypot(dx, dy) || 1;
  const hip: V = [K[0] + (dx / n) * (BONE.thigh - 0.5), K[1] + (dy / n) * (BONE.thigh - 0.5)];
  // shins keep the pose's direction from the knee (flat behind, or angled up with the feet raised), exactly one shin long
  const dir = (f: V): V => { const ux = f[0] - kx, uy = f[1] - KNEE_Y, m = Math.hypot(ux, uy) || 1; return [ux / m, uy / m]; };
  const dn = dir(p.fN), fN: V = [kx + dn[0] * (BONE.shin - 0.5), KNEE_Y + dn[1] * (BONE.shin - 0.5)];
  const fa = Math.atan2(dn[1], dn[0]) + 0.1, fF: V = [kx + Math.cos(fa) * (BONE.shin - 0.5), KNEE_Y + Math.sin(fa) * (BONE.shin - 0.5)];
  const q: PoseX = which === "F"
    ? { ...p, hip: lerpV(p.hip, hip, w), fF: lerpV(p.fF, [kx + dir(p.fF)[0] * (BONE.shin - 0.5), KNEE_Y + dir(p.fF)[1] * (BONE.shin - 0.5)], w), kF: [kx, KNEE_Y] }
    : { ...p, hip: lerpV(p.hip, hip, w), fN: lerpV(p.fN, fN, w), fF: lerpV(p.fF, fF[1] > -5 ? [fF[0], -5.5] : fF, w), kN: [kx, KNEE_Y], kF: [kx, KNEE_Y] };
  return q;
};
const kneelOne = (t: number) => sm2(3.5, 5, t) * (1 - sm2(31, 37, t));
const kneelBoth = (t: number) => (t < DROP ? sm2(136, 139.5, t) : 0);
/** the push-down body (no hands yet) */
const bodyAt = (t: number): PoseX => {
  let p = keysX(t, BODY_KEYS);
  const d = dipAt(t), a = shakeAmp(t);
  // the slam: hips driven down (feet / knees stay planted by IK), back folds a little, head drops
  p = { ...p, hip: [p.hip[0] - d * 0.25, p.hip[1] + d], lean: p.lean + d * 0.35, head: p.head + d * 0.9 + headAdd(t) };
  if (a > 0) p = { ...p, hip: [p.hip[0] + tremble(t, a * 0.5, 1), p.hip[1] + tremble(t, a * 0.8, 2)], lean: p.lean + tremble(t, a * 0.4, 3), head: p.head + tremble(t, a * 0.8, 9) };
  // breathing under the load (slow, deep): visible as a lift of the back
  if (t > 60) { const br = Math.sin(t * 0.21) * (t >= 549 ? 1.4 : 0.8); p = { ...p, hip: [p.hip[0], p.hip[1] - br * 0.6], lean: p.lean - br * 0.5 }; }
  p = plantKnees(p, kneelOne(t), "F");
  p = plantKnees(p, kneelBoth(t), "both");
  return p;
};
/** the 585-598 squeeze: the left hand tightens (small pull + the forearm stiffens) */
const squeeze = (t: number) => sm2(585, 590, t) * (1 - 0.3 * sm2(594, 598, t));
const pushAt = (t: number): YouState => {
  const x = X0, y = plateDepth(t);
  const p = bodyAt(t);
  const r = handAt(HAND_R, t, p, x, y, true), l = handAt(HAND_L, t, p, x, y, false);
  const sq = squeeze(t);
  const hF: V = [l.h[0] - 2.5 * sq, l.h[1] + 1.5 * sq];
  const aR = shakeAmp(t) * (t < 229 ? 1 : 0.4);
  const hN: V = [r.h[0] + tremble(t * 1.3, aR * 0.9, 5), r.h[1] + tremble(t * 1.3, aR * 0.9, 6)];
  const aL = shakeAmp(t) * (t < 294 ? 1 : 0.35);
  const pose: PoseX = { ...p, hN, hF: [hF[0] + tremble(t * 1.3, aL * 0.9, 7), hF[1] + tremble(t * 1.3, aL * 0.9, 8)], eN: r.e ?? p.eN, eF: l.e ?? p.eF };
  const grip: GripHand = t >= 237 && t < 392 ? "R" : t >= 440 && t < 603 ? "L" : null;
  return { x, y, pose, rot: 0, flip: false, gripHand: grip, strain: strainAt(t) };
};

// ---------------------------------------------------------------- 600-810: the launch, the top
/** where his hand grips the trophy on the pole tip (world.tsx draws a held trophy at hand + (0, 125): the stem) */
export const TROPHY_GRIP: V = [0, TROPHY_Y - 125];
export const SEP = 603, APEX = 656, LAND = 662, GRAB = 668;
const Y_SEP = plateDepth(SEP);
const A_UP = (Y_SEP - TOP_Y) / ((APEX - SEP) ** 2 / (LAND - APEX) ** 2 - 1);  // apex height above TOP_Y
export const G_LAUNCH = (2 * A_UP) / (LAND - APEX) ** 2;
/** YOU's feet (root) y after the release: on the plate until SEP, then one ballistic arc (decelerating) onto TOP_Y at LAND */
export const youLaunchY = (t: number) => {
  if (t <= SEP) return plateDepth(t);
  if (t >= LAND) return TOP_Y;
  return TOP_Y - A_UP + 0.5 * G_LAUNCH * (t - APEX) ** 2;
};
/** upward speed (world units / frame, + = up) */
export const youLaunchV = (t: number) => (t <= SEP || t >= LAND ? 0 : G_LAUNCH * (APEX - t));
const launchX = (t: number) => lerp(X0, X_TOP, sm2(606, LAND, t));
export const TURN_AIR = 640;   // facing flips (right -> left) here, in the symmetric streamline
const topAt = (t: number): YouState => {
  const y = youLaunchY(t), x = launchX(t);
  const base = { rot: 0, gripHand: null as GripHand, strain: 0 };
  if (t < 606) {
    // 600-603 the yank (body still, left arm pulls), 602-607 the whole body uncoils into the streamline
    const st = pushAt(Math.min(t, 599.99));
    const p0 = st.pose;
    const l = handAt(HAND_L, t, p0, X0, plateDepth(t), false);
    const pulled: PoseX = { ...p0, hF: l.h, eF: l.e ?? p0.eF, head: p0.head - 6 * ease.out(clamp((t - 600) / 3)) };
    const k = ease.inOut(clamp((t - 602) / 5));
    return { ...base, x, y, pose: mixX(pulled, LAUNCH_T(t), k), flip: false, gripHand: t < SEP ? "L" : null, strain: strainAt(t) };
  }
  if (t < 607) return { ...base, x, y, pose: mixX(pushAt(599.99).pose, LAUNCH_T(t), ease.inOut((t - 602) / 5)), flip: false };
  if (t < TURN_AIR) return { ...base, x, y, pose: LAUNCH_T(t), flip: false };
  if (t < 646) return { ...base, x, y, pose: LAUNCH_T(t), flip: true };
  if (t < LAND) return { ...base, x, y, pose: mixX(LAUNCH_T(t), TUCK, ease.inOut((t - 646) / (LAND - 1 - 646))), flip: true };
  // landed (facing left): crouch, absorb, reach for the trophy, stand, raise it high
  const tr = toL(TROPHY_GRIP, x, y); const trL: V = [-tr[0], tr[1]]; // flipped local
  const land = impulse(t, LAND, 1.5, 5) * 10;
  if (t < GRAB) {
    const p = mixX(mixX(TUCK, LANDC, ease.out((t - LAND) / 2)), REACHT, ease.inOut(clamp((t - LAND - 2) / (GRAB - LAND - 2))));
    const sh = shOf(p);
    const k = ease.inOut(clamp((t - LAND - 1) / (GRAB - LAND - 1)));
    const hN = lerpV(p.hN, [trL[0] - sh[0], trL[1] - sh[1]], k);
    return { ...base, x, y, pose: { ...p, hip: [p.hip[0], p.hip[1] + land], hN }, flip: true };
  }
  if (t < 810) {
    const p = t < 682 ? mixX(REACHT, RAISE(t), ease.inOut((t - GRAB) / 14)) : t < 700 ? RAISE(t) : t < 712 ? mixX(RAISE(t), RAISE2(t), ease.inOut((t - 700) / 12)) : RAISE2(t);
    const g = t < GRAB + 3 ? (() => { const sh = shOf(p); return { ...p, hN: lerpV([trL[0] - sh[0], trL[1] - sh[1]], p.hN, ease.inOut((t - GRAB) / 3)) }; })() : p;
    return { ...base, x, y, pose: g, flip: true };
  }
  return loopAt(t);
};

// ---------------------------------------------------------------- 810-840: the loop (trophy down, turn, step onto the new plate)
export const LOOP_SET = 818, LOOP_TURN = [818, 822] as const, LOOP_STEPS = [826, 832] as const;
const loopAt = (t: number): YouState => {
  const base = { rot: 0, gripHand: null as GripHand, strain: 0, y: TOP_Y };
  if (t < LOOP_SET) {
    const tr = toL(TROPHY_GRIP, X_TOP, TOP_Y); const trL: V = [-tr[0], tr[1]];
    const p = mixX(RAISE2(t), PLACE, ease.inOut((t - 810) / 7));
    const sh = shOf(p), k = ease.inOut(clamp((t - 812) / 6));
    return { ...base, x: X_TOP, pose: { ...p, hN: lerpV(p.hN, [trL[0] - sh[0], trL[1] - sh[1]], k) }, flip: true };
  }
  // stand up + turn (a symmetric standing pose at the flip, 820)
  const STAND: PoseX = { hip: [0, -H], lean: 0, head: 0, hN: [10, AR - 8], hF: [-10, AR - 8], fN: [18, 0], fF: [-18, 0], elbow: 1 };
  if (t < 820) return { ...base, x: X_TOP, pose: mixX(PLACE, STAND, ease.inOut((t - LOOP_SET) / 2)), flip: true };
  if (t < 823) return { ...base, x: X_TOP, pose: STAND, flip: false };
  // two short steps to X0 (822-834), then settle into the pre-stomp pose (frame -1)
  const u = clamp((t - 823) / 11), xr = lerp(X_TOP, X0, ease.inOut(u));
  const ph = u * 2; // two steps
  const lift = Math.sin(Math.PI * (ph % 1)) * 22 * (u < 1 ? 1 : 0);
  // near foot steps first (823-829), far foot second (829-834); planted feet stay in the world
  const nearW = lerp(X_TOP + 18 * S, X0 + 22 * S, ease.inOut(clamp(ph)));
  const farW = lerp(X_TOP - 18 * S, X0 - 22 * S, ease.inOut(clamp(ph - 1)));
  const fN: V = [(nearW - xr) / S, ph < 1 ? -lift : 0];
  const fF: V = [(farW - xr) / S, ph >= 1 ? -lift : 0];
  const walkP: PoseX = { ...STAND, hip: [0, -H + 4 - 3 * Math.sin(Math.PI * (ph % 1))], lean: 4, hN: [10 + 8 * Math.sin(Math.PI * ph), AR - 10], hF: [-10 - 8 * Math.sin(Math.PI * ph), AR - 10], fN, fF };
  if (t < 834) return { ...base, x: xr, pose: walkP, flip: false };
  return { ...base, x: X0, pose: mixX(walkP, PRE(t - 840), ease.inOut(clamp((t - 834) / 4))), flip: false };
};

// ---------------------------------------------------------------- the whole film
/** YOU at frame t. t < 0 = the moment before the stomp (frame -1 == frame 839 shifted by TOP_Y) */
export const youAt = (t: number): YouState => {
  if (t < 0) return { x: X0, y: 0, pose: PRE(t), rot: 0, flip: false, gripHand: null, strain: 0 };
  if (t >= 839) return { x: X0, y: TOP_Y, pose: PRE(t - 840), rot: 0, flip: false, gripHand: null, strain: 0 };
  if (t < DROP) return pushAt(t);
  return topAt(t);
};
/** the loop offset: frame 839 = frame -1 + (0, LOOP_DY) */
export const LOOP_DY = TOP_Y;

// ---------------------------------------------------------------- world-space helpers
export const toWorld = (s: { x: number; y: number; rot?: number; flip?: boolean }, p: V, sc = S): V => {
  const r = (s.rot ?? 0) * D2R, c = Math.cos(r), sn = Math.sin(r);
  const px = p[0] * c - p[1] * sn, py = p[0] * sn + p[1] * c;
  return [s.x + (s.flip ? -1 : 1) * px * sc, s.y + py * sc];
};
export const youJ = (t: number, st: YouState = youAt(t)): Joints => {
  const j = solveX(st.pose), o = {} as Joints;
  (Object.keys(j) as (keyof Joints)[]).forEach((k) => { o[k] = toWorld(st, j[k]); });
  return o;
};
/** head centre (world) — bubbles go above it (head radius ~46 world) */
export const youHead = (t: number): V => youJ(t).head;
/** the top of the head (world): where the boot sole lands */
export const youHeadTop = (t: number): V => { const h = youHead(t); return [h[0], h[1] - (BONE.head * 1.02 + 4.5) * S]; };
/** right (near) wrist, world */
export const youHandR = (t: number): V => youJ(t).wN;
/** left (far) wrist, world */
export const youHandL = (t: number): V => youJ(t).wF;
/** the bottom centre of the weight stack on YOU's back (world). Valid 0-600 (after 600 the stack is flung off) */
export const youShoulders = Object.assign((t: number): V => {
  const tt = Math.min(t, 599.99), st = youAt(tt);
  return toWorld(st, supportF(st.pose).c);
}, {
  /** the stack's tilt (deg, world) at frame t (frozen at 599.99 like the support point) */
  tilt: (t: number): number => supportF(youAt(Math.min(t, 599.99)).pose).rot,
});
/** total height of the weights resting on YOU at frame t (landed ones) */
export const stackH = (t: number) => WEIGHTS.reduce((s, w) => s + (t >= w.land && t < DROP ? w.h : 0), 0);
/** the trophy while YOU holds it: his near (right) wrist, world (world.tsx Pole trophyAt draws the trophy stem there), else null */
export const youTrophyHand = (t: number): V | null => (t >= GRAB && t < LOOP_SET ? youHandR(t) : null);

// ---------------------------------------------------------------- events (sound / HUD)
export const EVENTS = {
  stompImpact: 0, slap: 5, kneeDown: 5, rise: 40, catchBills: 60,
  kneesHit: 139, landings: LANDINGS.map((l) => l[0]), grunts: [61, 136, 211, 241, 291, 301, 311, 501],
  handToLever: 237, isThatAll: [330, 372], handCrush: 392, handFree: 402, handShake: [405, 420], handSwap: [428, 440],
  lookUp: [556, 580], squeeze: [585, 598], leverPull: 600, leaveplate: SEP, apex: APEX, landTop: LAND, grabTrophy: GRAB,
  trophyHigh: 682, trophyDown: 817, loopSteps: [829, 834],
};
/** sweat (world): sprays off the head at the impacts, drips under the load, ONE drip in the silence (falls 566, hits 583) */
export type Drop = { x: number; y: number; a: number; r: number };
export const DRIP_SILENCE = { start: 566, hit: 583 };
export const sweatAt = (t: number): Drop[] => {
  const out: Drop[] = [];
  const spray = [0, 60, 135, 210, 240, 290, 300, 310, 392, 500];
  spray.forEach((s, i) => {
    const age = t - s;
    if (age < 0 || age > 14 || s >= DROP) return;
    const h = youHead(s);
    for (let k = 0; k < 4; k++) {
      const a = (-0.4 - k * 0.55 + (i % 3) * 0.25) * Math.PI / 2 - 0.5, v = 6 + k * 2 + (i % 2) * 2;
      // they fly off the head RING (never start inside it, where a drop would read as an eye)
      out.push({ x: h[0] + Math.cos(a) * (52 + v * age * 1.3), y: h[1] + Math.sin(a) * (52 + v * age) + 0.5 * 1.6 * age * age, a: Math.max(0, 1 - age / 14), r: 5.5 - k * 0.8 });
    }
  });
  // drips from the head, faster as the load grows (every 14 f under BILLS..NO MONEY, 10 f from ALONE, 7 f under GIVE UP.)
  for (let s = 140; s < 549; s += s < 240 ? 14 : s < 500 ? 10 : 7) {
    const age = t - s; if (age < 0 || age > 16) continue;
    const h = youHead(s), d = plateDepth(s), y = h[1] + 30 + 0.5 * 2.2 * age * age;
    if (y > d - 4) continue;
    out.push({ x: h[0] + 14 + (s % 3) * 6, y, a: 0.8, r: 4.5 });
  }
  // the silent drip: swells on the chin 560-566, falls, splashes at 583
  if (t >= 558 && t < DRIP_SILENCE.hit) {
    const h = youHead(Math.min(t, DRIP_SILENCE.start)), age = Math.max(0, t - DRIP_SILENCE.start);
    const fall = (plateDepth(t) - 6 - (h[1] + 34)) * clamp((age / (DRIP_SILENCE.hit - DRIP_SILENCE.start)) ** 2);
    out.push({ x: h[0] + 22, y: h[1] + 34 + fall, a: 0.9, r: lerp(2.5, 5.5, clamp((t - 558) / 8)) });
  }
  return out;
};
void mixPose;
