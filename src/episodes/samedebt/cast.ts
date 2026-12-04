// SAME DEBT. TWO COUPLES.  The CAST: the motion / acting of the 4 figures (2 per lane), pure functions of the frame.
// Everything is in LANE-LOCAL coords (x 0..1080 right, y 0..800 down, ground = groundY(x)) from ./tl (the shared contract).
//
// Rig: the kit's 2-bone IK stick figure (kit/hero: BONE, solvePose) with the PoseX knee/elbow hints + angle-space mixing copied from
// lastplace/you.ts. LOCAL units: root = the ground point under the hip, the figure faces +x, y down; hands are shoulder-relative,
// feet / knees / elbow hints root-relative. World = root + (dir * s * lx, s * ly), dir = flip ? -1 : 1.
// Poses are authored on FLAT ground; `finalize` drops every foot onto the slope under it (and lowers the hip if a leg can't reach).
//
// Each figure is a list of phases [start, state(t), blend-in frames]; a phase blends in from the previous one (pose mixed in angle
// space around a common root, so a foot that is at the same WORLD spot in both stays planted). Pushing states are solved from the
// rock: hands on the circle rockX/rockR (tl.ts), shoulder `reach` px off the surface along the normal, lean found so the hip sits at a
// target height; feet come from a stepper (world-planted, one step per beat) or slide on purpose (the skid).
import { D2R, V, clamp, ease, hash, lerp, lerpV, noise1 } from "../../kit/core";
import { BONE, HIP_H, Joints, Pose, armAt, mixPose, solvePose } from "../../kit/hero";
import { LaneId, SLOPE_X0, SUMMIT, groundY, rockX } from "./tl";
import { rockCenter } from "./world"; // the DRAWN rock (radius incl. the swell on growth / settle on each chunk)

export type FigId = "man" | "woman";
export type PoseX = Pose & { kN?: V; kF?: V; eN?: V; eF?: V };
/** one figure on one frame. x/y = root (ground point under the hip, lane-local px); s = scale (local units -> px). */
export type Fig = {
  id: FigId; x: number; y: number; s: number; pose: PoseX; flip: boolean; rot: number; op: number;
  /** 0..1 effort (sweat, tremble already baked into the pose) */ strain: number;
  /** root x velocity px/frame (skirt swing) */ vx: number;
  /** draw order inside the lane: lower first. All figures are drawn AFTER (in front of) the rock. */ z: number;
};
export const SCALE: Record<FigId, number> = { man: 0.86, woman: 0.8 }; // ~327 px / ~304 px tall standing
const H = HIP_H, AR = BONE.uArm + BONE.fArm, LEG = BONE.thigh + BONE.shin;

// ---------------------------------------------------------------- rig (from lastplace/you.ts)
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
const mixX = (a: PoseX, b: PoseX, k: number): PoseX => {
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
  return { ...m, fN, fF, kN, kF, eN, eF, hN: [wN[0] - j.sh[0], wN[1] - j.sh[1]], hF: [wF[0] - j.sh[0], wF[1] - j.sh[1]] };
};
const shOf = (p: Pose): V => [p.hip[0] + Math.sin(p.lean * D2R) * BONE.torso, p.hip[1] - Math.cos(p.lean * D2R) * BONE.torso];
const mirror = (p: PoseX): PoseX => {
  const m = (v: V): V => [-v[0], v[1]];
  return { hip: m(p.hip), lean: -p.lean, head: -p.head, hN: m(p.hN), hF: m(p.hF), fN: m(p.fN), fF: m(p.fF), elbow: p.elbow,
    kN: p.kN && m(p.kN), kF: p.kF && m(p.kF), eN: p.eN && m(p.eN), eF: p.eF && m(p.eF) };
};
const withHints = (p: PoseX): PoseX => { const j = solveX(p); return { ...p, kN: p.kN ?? j.kN, kF: p.kF ?? j.kF, eN: p.eN ?? j.eN, eF: p.eF ?? j.eF }; };
const addV = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const shift = (p: PoseX, d: V): PoseX => ({ ...p, hip: addV(p.hip, d), fN: addV(p.fN, d), fF: addV(p.fF, d), kN: p.kN && addV(p.kN, d), kF: p.kF && addV(p.kF, d), eN: p.eN && addV(p.eN, d), eF: p.eF && addV(p.eF, d) });
/** elbow hints given relative to the shoulder */
const elb = (p: PoseX, n: V, f: V): PoseX => { const sh = shOf(p); return { ...p, eN: addV(sh, n), eF: addV(sh, f) }; };

// ---------------------------------------------------------------- small helpers
const fr = (x: number) => ((x % 1) + 1) % 1;
const sm = (a: number, b: number, t: number) => ease.inOut(clamp((t - a) / (b - a)));
const pulse = (t: number, at: number, rise: number, fall: number) => (t < at - rise ? 0 : t < at ? (t - at + rise) / rise : Math.exp(-(t - at) / fall));
const pulses = (t: number, ats: number[], rise: number, fall: number) => Math.min(1, ats.reduce((s, a) => s + pulse(t, a, rise, fall), 0));
const trem = (t: number, amp: number, seed: number) => amp * (noise1(t * 1.9, seed) * 0.75 + Math.sin(t * 2.7 + seed * 3) * 0.25);
const breath = (t: number, seed: number, rate = 0.11) => Math.sin(t * rate + seed);

// ---------------------------------------------------------------- state + phases
type St = { x: number; pose: PoseX; flip: boolean; strain?: number; depth?: number; rot?: number; lockHip?: boolean };
type Ph = [number, (t: number) => St, number?]; // [start frame, state(t), blend-in frames]
const rebase = (p: PoseX, d: number, fromX: number, toX: number, s: number) => shift(p, [(fromX - toX) / (d * s), 0]);
const mixSt = (a: St, b: St, k: number, s: number): St => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const xm = lerp(a.x, b.x, k), da = a.flip ? -1 : 1;
  const pa = rebase(withHints(a.pose), da, a.x, xm, s);
  const pb = rebase(a.flip === b.flip ? withHints(b.pose) : mirror(withHints(b.pose)), da, b.x, xm, s);
  // a foot that changes place between the two states STEPS (lifts on an arc) instead of sliding
  const pm = mixX(pa, pb, k), lift = (fa: V, fb: V) => { const dd = Math.abs(fa[0] - fb[0]); return dd > 5 ? Math.sin(Math.PI * k) * Math.min(34, 0.5 * dd + 6) : 0; };
  const lN = lift(pa.fN, pb.fN), lF = lift(pa.fF, pb.fF);
  // (the angle-space arc can dip below the ground, so a stepping foot rises from the straight line between its two heights)
  if (lN) pm.fN = [pm.fN[0], Math.min(pm.fN[1], lerp(pa.fN[1], pb.fN[1], k)) - lN];
  if (lF) pm.fF = [pm.fF[0], Math.min(pm.fF[1], lerp(pa.fF[1], pb.fF[1], k)) - lF];
  return { x: xm, pose: pm, flip: a.flip, strain: lerp(a.strain ?? 0, b.strain ?? 0, k), depth: lerp(a.depth ?? 0, b.depth ?? 0, k),
    rot: lerp(a.rot ?? 0, b.rot ?? 0, k), lockHip: k < 0.5 ? a.lockHip : b.lockHip };
};
const play = (t: number, phs: Ph[], s: number): St => {
  let i = 0;
  for (let j = 0; j < phs.length; j++) if (t >= phs[j][0]) i = j;
  const cur = phs[i][1](t), bl = phs[i][2] ?? 0;
  if (i === 0 || bl <= 0 || t >= phs[i][0] + bl) return cur;
  return mixSt(play(t, phs.slice(0, i), s), cur, ease.inOut((t - phs[i][0]) / bl), s);
};
/** world x of both feet of a state (before the terrain drop) */
const feetW = (st: St, s: number): [number, number] => { const d = st.flip ? -1 : 1; return [st.x + d * s * st.pose.fN[0], st.x + d * s * st.pose.fF[0]]; };
/** world x -> root-local foot x */
const fl = (wx: number, x: number, flip: boolean, s: number) => (wx - x) / ((flip ? -1 : 1) * s);

// ---------------------------------------------------------------- pose library (facing +x, flat ground)
const P_STAND = (t: number, seed = 0, head = 0): PoseX => {
  const b = breath(t, seed);
  return { hip: [0, -H + 1 + b * 1.3], lean: 1.5 + b * 0.7, head: 2 + head + Math.sin(t * 0.05 + seed) * 2, hN: [7 + b * 1.5, AR - 7], hF: [-5 - b, AR - 7], fN: [13, 0], fF: [-13, 0], elbow: 1 };
};
const P_STARTLE = (t: number): PoseX => ({ hip: [-8, -H + 16 + Math.sin(t) * 0.5], lean: -10, head: -24, hN: armAt(38, 105), hF: armAt(26, 118), fN: [18, 0], fF: [-26, 0], elbow: 1 });
const P_LOOKBACK = (t: number, seed = 0): PoseX => { const b = breath(t, seed, 0.25); return { hip: [-4, -H + 14 + b * 2], lean: -5 + b, head: -12, hN: armAt(22, 70), hF: armAt(-12, 55), fN: [26, 0], fF: [-28, 0], elbow: 1 }; };
const P_DUCK = (t: number, seed = 0): PoseX => elb({
  hip: [-8, -116 + trem(t, 2.5, seed)], lean: 46 + trem(t, 2, seed + 1), head: 44, hN: [46, -12], hF: [34, -24], fN: [44, 0], fF: [-46, 0], elbow: -1,
}, [52, 26], [40, 18]);
/** cower: knees bent, body pulled BACK from the blast, forearms over the head (compact: fits at the lane edge) */
const P_COWER = (t: number, seed = 0): PoseX => elb({
  hip: [-16, -128 + trem(t, 2.5, seed)], lean: 16 + trem(t, 2, seed + 1), head: 42, hN: [40, -54], hF: [28, -64], fN: [30, 0], fF: [-30, 0], elbow: -1,
}, [52, -8], [40, -18]);
const P_SHOCK = (t: number, seed = 0): PoseX => { const b = breath(t, seed, 0.2); return elb({ hip: [0, -H + 5 + b], lean: -3 + b, head: 2, hN: [20, -44], hF: [10, -50], fN: [15, 0], fF: [-15, 0], elbow: -1 }, [58, -6], [48, -16]); };
/** angry point: aim = arm angle above horizontal (deg), j = jab 0..1 (thrust + lean in + head jut) */
const P_POINT = (t: number, aim: number, j: number, seed = 0): PoseX => {
  const b = breath(t, seed, 0.3), e = 0.82 + 0.17 * j, a = aim * D2R;
  return { hip: [6 + 12 * j, -H + 8 - 3 * j + b], lean: 9 + 13 * j, head: -14 - 10 * j, hN: [Math.cos(a) * AR * e, -Math.sin(a) * AR * e], hF: armAt(-28, 104), fN: [44, 0], fF: [-36, 0], elbow: 1 };
};
const P_FISTS = (t: number, seed = 0): PoseX => { const b = breath(t, seed, 0.26); return { hip: [-2, -H + 4 + b * 1.6], lean: -3 + b, head: -6, hN: armAt(-18, 100), hF: armAt(-26, 108), fN: [24, 0], fF: [-24, 0], elbow: 1 }; };
const P_FOLD = (t: number, seed = 0, head = 6, lean = 1): PoseX => { const b = breath(t, seed, 0.09); return elb({ hip: [0, -H + 2 + b * 1.2], lean: lean + b * 0.6, head: head + b, hN: [30, 58], hF: [38, 52], fN: [14, 0], fF: [-14, 0], elbow: 1 }, [4, 66], [10, 64]); };
const P_SHRUG = (t: number): PoseX => ({ hip: [0, -H - 3], lean: -6, head: 16 + Math.sin(t * 0.4) * 3, hN: armAt(34, 72), hF: armAt(-34, 100), fN: [16, 0], fF: [-16, 0], elbow: 1 });
const P_SLUMP = (t: number, seed = 0, head = 40): PoseX => { const b = breath(t, seed, 0.08); return { hip: [0, -H + 9 + b * 1.4], lean: 15 + b, head: head + b * 2, hN: [9, AR - 3], hF: [1, AR - 3], fN: [11, 0], fF: [-11, 0], elbow: 1 }; };
/** on both knees, hands on the ground (the slip) */
const P_KNEEL = (t: number, seed = 0, head = 30, up = 0): PoseX => {
  const b = breath(t, seed, 0.32);
  return elb({ hip: [0, -82 - up * 20 + b * 2], lean: 60 - up * 22 + b * 2, head: head - up * 50, hN: [44, 132 - up * 40], hF: [30, 134 - up * 40], fN: [-30, -5], fF: [-44, -5], kN: [62, -6], kF: [50, -6], elbow: 1 }, [-6, 64], [-12, 62]);
};
const P_HANDS_KNEES = (t: number, seed = 0): PoseX => { const b = breath(t, seed, 0.36); return { hip: [-12, -H + 40 + b * 3], lean: 55 + b * 3, head: 12 + b * 3, hN: [-52, 132], hF: [-62, 128], fN: [22, 0], fF: [-26, 0], elbow: 1 }; };
const P_LOOKUP = (t: number, seed = 0): PoseX => { const b = breath(t, seed, 0.3); return { hip: [0, -H + 2 + b * 2], lean: -4 + b * 1.5, head: -30, hN: [10, AR - 8], hF: [-8, AR - 8], fN: [16, 0], fF: [-16, 0], elbow: 1 }; };

// ---------------------------------------------------------------- gaits (root advance per cycle = L / duty local units: feet stay planted)
type Gait = { L: number; duty: number; lift: number; bob: number; run?: boolean; lean: number; head: number; arm: number; bend: number; drop?: number };
const G_RUN: Gait = { L: 74, duty: 0.34, lift: 66, bob: 9, run: true, lean: 24, head: -8, arm: 64, bend: 96, drop: 16 };
const G_SPRINT: Gait = { L: 98, duty: 0.34, lift: 70, bob: 10, run: true, lean: 22, head: -6, arm: 66, bend: 96, drop: 14 };
const G_WALK: Gait = { L: 70, duty: 0.6, lift: 18, bob: 3.5, lean: 5, head: 0, arm: 20, bend: 20 };
const G_ANGRY: Gait = { L: 80, duty: 0.58, lift: 22, bob: 4.5, lean: 12, head: -6, arm: 30, bend: 70 };
const G_HEAVY: Gait = { L: 52, duty: 0.66, lift: 9, bob: 2.5, lean: 12, head: 32, arm: 6, bend: 10, drop: 6 };
const gait = (ph: number, g: Gait): PoseX => {
  const foot = (p: number): V => {
    p = fr(p);
    if (p < g.duty) return [g.L / 2 - (p / g.duty) * g.L, 0];
    const s = (p - g.duty) / (1 - g.duty), e = s * s * (3 - 2 * s);
    return [-g.L / 2 + e * g.L, -g.lift * Math.sin(Math.PI * Math.pow(s, 0.8))];
  };
  const fN = foot(ph), fF = foot(ph + 0.5);
  const c = Math.cos(4 * Math.PI * (ph - g.duty / 2));
  const hipY = -H + (g.drop ?? 0) + (g.run ? g.bob * c : -g.bob * c);
  const sw = (f: V) => clamp(f[0] / (g.L / 2), -1.2, 1.2);
  return { hip: [0, hipY], lean: g.lean + (g.run ? 2 * c : 0), head: g.head, hN: armAt(g.arm * sw(fF) + 4, g.bend), hF: armAt(g.arm * sw(fN) + 4, g.bend), fN, fF, elbow: 1 };
};
/** travel x0 -> x1 over [t0, t1] with easing e; the gait phase follows the distance so stance feet stay planted */
const mover = (t0: number, t1: number, x0: number, x1: number, g: Gait, flip: boolean, s: number, e: (u: number) => number = ease.inOut, ph0 = 0, extra?: (t: number, p: PoseX) => PoseX, depth?: (t: number) => number) =>
  (t: number): St => {
    const x = lerp(x0, x1, e(clamp((t - t0) / (t1 - t0))));
    const p = gait(ph0 + Math.abs(x - x0) / (s * g.L / g.duty), g);
    return { x, pose: extra ? extra(t, p) : p, flip, depth: depth?.(t) ?? 0 };
  };
/** hold a pose at x; feet optionally pinned to world x (so a stop keeps the feet where the last step put them) */
const at = (x: number, flip: boolean, pf: (t: number) => PoseX, s: number, feet?: [number, number] | null, strain = 0): ((t: number) => St) => (t: number) => {
  let p = pf(t);
  if (feet) p = { ...p, fN: [fl(feet[0], x, flip, s), p.fN[1]], fF: [fl(feet[1], x, flip, s), p.fF[1]] };
  return { x, pose: p, flip, strain };
};

// ---------------------------------------------------------------- the rock (contract) + push solver
/** the rock as drawn by the world layer: centre (x, y) + radius (contact surface for the hands) */
export const rockC = (lane: LaneId, t: number) => { const c = rockCenter(lane, t); return { x: c.cx, y: c.cy, r: Math.max(c.r, 1) }; };
/** 0 on the flat, 1 on the slope (smoothed around the foot / the crest) */
const onSlope = (x: number) => ease.inOut(clamp((x - (SLOPE_X0 - 70)) / 140)) * ease.inOut(clamp((SUMMIT.x + 40 - x) / 120));
type PushO = { phi: number; reach: number; hipH: number; head: number; spread?: number; side?: 1 | -1; trem?: number; seed?: number;
  /** extra hand lift off the surface along the normal (px) [near, far] (re-grip) */ off?: [number, number]; hipDx?: number;
  /** lean range for the solve (deg) */ lmin?: number; lmax?: number;
  /** LEAN MODE: lean given (deg) -> the contact angle phi is solved so the hip sits at hipH (hands land where the body puts them) */ lean?: number };
/** push solve: returns root x + pose (hip, lean, head, hands) with the hands ON the rock surface; feet to be filled */
const pushSolve = (lane: LaneId, t: number, s: number, o: PushO) => {
  const side = o.side ?? 1, d = side, C = rockC(lane, t), sp = o.spread ?? 7;
  const tr = o.trem ?? 0, sd = o.seed ?? 0;
  const P = (phiDeg: number, off = 0): V => {
    const a = phiDeg * D2R, n: V = [-side * Math.cos(a), -Math.sin(a)];
    return [C.x + n[0] * (C.r + off), C.y + n[1] * (C.r + off)];
  };
  // a smaller rock is pushed higher on its face, with the arms angled DOWN from the shoulders (shoulder up-back of the hands)
  const small = clamp((150 - C.r) / 60), up = 0.75 * small;
  const reach = o.reach + trem(t, tr * 0.9, sd + 7);
  const T = BONE.torso * s, target = (o.hipH + trem(t, tr * 0.4, sd + 5)) * s;
  const shAt = (ph: number): V => {
    const a = ph * D2R, n: V = [-side * Math.cos(a), -Math.sin(a)], ul = Math.hypot(n[0], n[1] - up), u: V = [n[0] / ul, (n[1] - up) / ul];
    const Pm = P(ph); return [Pm[0] + u[0] * reach, Pm[1] + u[1] * reach + trem(t, tr * 0.8, sd + 3)];
  };
  let phi = o.phi + 26 * small;
  if (o.lean != null) {
    const Ln = (o.lean + trem(t, tr * 0.5, sd + 9)) * D2R;
    const hgt = (ph: number) => { const q = shAt(ph), hx = q[0] - d * T * Math.sin(Ln), hy = q[1] + T * Math.cos(Ln); return groundY(hx) - hy - target; };
    let lo = -60, hi = 50;
    if (hgt(lo) >= 0) phi = lo; else if (hgt(hi) <= 0) phi = hi;
    else { for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; if (hgt(m) < 0) lo = m; else hi = m; } phi = (lo + hi) / 2; }
  }
  const sh = shAt(phi);
  // lean L (deg) so that the hip sits `target` px above the ground under it: g(L) = height - target. For a figure LEFT of the rock
  // facing uphill it is monotone (bisection, continuous frame to frame); on the other side a fine scan + refine.
  const g = (L: number) => { const hx = sh[0] - d * T * Math.sin(L * D2R), hy = sh[1] + T * Math.cos(L * D2R); return groundY(hx) - hy - target; };
  let L = o.lean ?? 45;
  if (o.lean != null) L = o.lean + trem(t, tr * 0.5, sd + 9);
  else if (side > 0) {
    let lo = o.lmin ?? 20, hi = o.lmax ?? 70;
    if (g(lo) >= 0) L = lo; else if (g(hi) <= 0) L = hi;
    else { for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (g(m) < 0) lo = m; else hi = m; } L = (lo + hi) / 2; }
  } else {
    let bestE = 1e9;
    for (let l = 8; l <= 82; l += 0.25) { const e = Math.abs(g(l)); if (e < bestE) { bestE = e; L = l; } }
  }
  const hip: V = [sh[0] - d * T * Math.sin(L * D2R) + (o.hipDx ?? 0), sh[1] + T * Math.cos(L * D2R)];
  const x = hip[0], gy = groundY(x);
  const loc = (w: V): V => [(d * (w[0] - sh[0])) / s, (w[1] - sh[1]) / s];
  const off = o.off ?? [0, 0];
  const hN = loc(P(phi - sp, off[0])), hF = loc(P(phi + sp, off[1]));
  const pose: PoseX = { hip: [(d * (hip[0] - x)) / s, (hip[1] - gy) / s], lean: L, head: o.head, hN, hF, fN: [0, 0], fF: [0, 0], elbow: 1 };
  const shL = shOf(pose);
  return { x, pose: { ...pose, eN: addV(shL, [-6, 62]), eF: addV(shL, [-14, 60]) } as PoseX, flip: side < 0, C };
};
/** world-planted stepping: steps = [land frame, foot 0 = near | 1 = far, lead (local units ahead of the hip at landing)] */
const stepper = (t: number, hipX: (t: number) => number, init: [number, number], steps: [number, 0 | 1, number][], d: number, s: number, dur = 8, liftH = 24) => {
  const w: [number, number] = [init[0], init[1]], lift: [number, number] = [0, 0];
  for (const [land, k, lead] of steps) {
    const t0 = land - dur;
    if (t < t0) break;
    const target = hipX(land) + d * s * lead;
    if (t >= land) w[k] = target;
    else { const u = (t - t0) / dur; w[k] = lerp(w[k], target, ease.inOut(u)); lift[k] = Math.sin(Math.PI * u) * liftH; }
  }
  return { w, lift };
};
const pushSt = (lane: LaneId, t: number, s: number, o: PushO, feet: { w: [number, number]; lift: [number, number] } | [V, V], strain: number): St => {
  const ps = pushSolve(lane, t, s, o);
  const p = ps.pose;
  if (Array.isArray(feet)) { p.fN = feet[0]; p.fF = feet[1]; }
  else { p.fN = [fl(feet.w[0], ps.x, ps.flip, s), -feet.lift[0]]; p.fF = [fl(feet.w[1], ps.x, ps.flip, s), -feet.lift[1]]; }
  return { x: ps.x, pose: p, flip: ps.flip, strain, lockHip: true };
};

// ---------------------------------------------------------------- positions
export const START = { man: 245, woman: 312 }; // frame 0, both lanes: in front of the home (HOME x 110-320), facing the rock (right)
const SM = SCALE.man, SW = SCALE.woman;
const look0 = (t: number) => -12 - 6 * sm(-12, -2, t); // heads up at the rock rolling down

// ================================================================ RUN lane (each flees)
const RUN_M_X = { flee: 56, point: 66, push0: 0, slump: 64, edge: 58 };
const RUN_W_X = { flee: 722, point: 556, edge: 760 };
const RUN_M: Ph[] = [
  [-999, at(START.man, false, (t) => P_STAND(t, 0.3, look0(t)), SM)],
  [4, at(START.man - 2, false, P_STARTLE, SM), 4],
  // 8: spins away LEFT, arm throw, two big strides, stops at the left edge
  [8, mover(9, 29, START.man - 2, RUN_M_X.flee, G_RUN, true, SM, (u) => ease.out(Math.min(1, u * 1.08)) * 0.55 + ease.inOut(u) * 0.45, 0.62,
    (t, p) => ({ ...p, lean: p.lean + 10 * (1 - sm(9, 18, t)) })), 4],
  // 29: plants, turns to look back at the rock
  [29, at(RUN_M_X.flee, false, (tt) => P_LOOKBACK(tt, 0.4), SM), 5],
  // 34: the crash (the rock hits the house at 35): ducks, arms over the head, trembling
  [34, at(RUN_M_X.flee, false, (t) => P_COWER(t, 2), SM, null, 0.4), 4],
  // 60: comes up: hands on the head, disbelief
  [60, at(RUN_M_X.flee, false, (t) => P_SHOCK(t, 1), SM), 10],
  // 116: storms to the rubble
  [116, mover(116, 128, RUN_M_X.flee, RUN_M_X.point, G_ANGRY, false, SM, ease.inOut, 0.1), 5],
  // 126-162: "YOUR FAULT!" jabbing up-right across the rock at her (jabs 132, 143, 154)
  [127, at(RUN_M_X.point, false, (t) => P_POINT(t, 46 + 4 * Math.sin(t * 0.2), pulses(t, [132, 143, 154], 3, 5), 2), SM), 5],
  // 162: her retort: rocks back, fists, chest out
  [160, at(RUN_M_X.point, false, (t) => ({ ...P_FISTS(t, 3), lean: P_FISTS(t, 3).lean - 6 * pulse(t, 166, 3, 10), head: -6 - 14 * pulse(t, 166, 3, 10) }), SM), 6],
  [176, at(RUN_M_X.point, false, (t) => P_FOLD(t, 1, -4, -3), SM), 10],
  // 200: steps to the rock, 214-250 pushes alone (shoulder in), feet slip back, nothing moves
  [200, mover(200, 213, RUN_M_X.point, 52, G_WALK, false, SM, ease.inOut, 0.2), 6],
  [212, (t) => runPushM(t), 6],
  // 246: gives up: steps back, shrug
  [246, at(RUN_M_X.slump, false, P_SHRUG, SM, [80, 50]), 8],
  [262, at(RUN_M_X.slump, false, (t) => P_FOLD(t, 2, 14, 2), SM, [80, 50]), 10],
  // 300: turns his back on her, trudges to the left edge
  [300, at(RUN_M_X.slump, true, (t) => P_SLUMP(t, 2, 26), SM, [56, 76]), 8],
  [308, mover(308, 352, RUN_M_X.slump, RUN_M_X.edge, G_HEAVY, true, SM, ease.inOut, 0.25), 6],
  // 352-570: alone at the edge, back to her, head down, arms folded
  [352, at(RUN_M_X.edge, true, (t) => P_FOLD(t, 0.7, 36 + 3 * Math.sin(t * 0.03), 7), SM), 12],
];
const runPushM = (t: number): St => {
  const k = pulses(t, [219, 229, 239], 3, 6);
  const o: PushO = { phi: 16, reach: 14 - 6 * k, hipH: 136 - 8 * k, head: 30 + 8 * k, trem: 1.4 + 1.6 * k, seed: 11, side: 1 };
  const slip = 7 * (sm(219, 223, t) + sm(229, 233, t) + sm(239, 243, t)); // on every heave the feet lose grip and slide back
  return pushSt("run", t, SM, o, { w: [84 - slip, 18 - slip * 0.8], lift: [0, 0] }, 0.85);
};
const RUN_W: Ph[] = [
  [-999, at(START.woman, false, (t) => P_STAND(t, 1.7, look0(t) + 2), SW)],
  [4, at(START.woman - 3, false, P_STARTLE, SW), 4],
  // 8: dashes RIGHT and towards the camera (depth -1, in front of the rock's path), up the slope
  [8, mover(9, 31, START.woman - 3, RUN_W_X.flee, G_SPRINT, false, SW, (u) => ease.inOut(u) * 0.55 + ease.out(u) * 0.45, 0.12,
    (t, p) => ({ ...p, lean: p.lean + 8 * (1 - sm(9, 16, t)) }), (t) => -sm(10, 17, t) * (1 - sm(25, 31, t))), 4],
  [30, at(RUN_W_X.flee, true, (t) => P_LOOKBACK(t, 1.1), SW), 5],
  [34, at(RUN_W_X.flee + 4, false, (t) => P_DUCK(t, 5), SW, null, 0.4), 4], // turns AWAY from the crash
  [62, at(RUN_W_X.flee, true, (t) => P_SHOCK(t, 3), SW), 10],
  // 118: storms down to the rubble, 150-195 "NO, YOURS!" pointing down-left at him (jabs 156, 167, 178)
  [118, mover(118, 146, RUN_W_X.flee, RUN_W_X.point, G_ANGRY, true, SW, ease.inOut, 0.3), 5],
  [146, at(RUN_W_X.point, true, (t) => ({ ...P_FISTS(t, 2), lean: P_FISTS(t, 2).lean + 4 }), SW), 5],
  [151, at(RUN_W_X.point, true, (t) => P_POINT(t, -6 + 3 * Math.sin(t * 0.23), pulses(t, [156, 167, 178], 3, 5), 4), SW), 4],
  [192, at(RUN_W_X.point, true, (t) => P_FOLD(t, 3, -2, -4), SW), 10],
  // 240: to the rock's right face, 250-285 pushes alone, slips, slumps
  [238, mover(238, 249, RUN_W_X.point, 520, G_WALK, true, SW, ease.inOut, 0.1), 6],
  [248, (t) => runPushW(t), 6],
  [282, at(548, true, (t) => P_SLUMP(t, 1, 44), SW, [530, 566]), 9],
  // 300: turns her back, trudges up the slope to the right edge
  [300, at(548, false, (t) => P_SLUMP(t, 1, 30), SW, [530, 566]), 8],
  [308, mover(308, 356, 548, RUN_W_X.edge, G_HEAVY, false, SW, ease.inOut, 0.6), 6],
  [356, at(RUN_W_X.edge, false, (t) => P_FOLD(t, 2.2, 38 + 3 * Math.sin(t * 0.035 + 1), 9), SW), 12],
];
const runPushW = (t: number): St => {
  const k = pulses(t, [255, 265, 275], 3, 6);
  const o: PushO = { phi: 24, reach: 14 - 6 * k, hipH: 122 - 8 * k, head: 32 + 8 * k, trem: 1.4 + 1.6 * k, seed: 13, side: -1 };
  const slip = 6 * (sm(255, 259, t) + sm(265, 269, t) + sm(275, 279, t));
  return pushSt("run", t, SW, o, { w: [502 + slip, 572 + slip], lift: [0, 0] }, 0.85);
};

// ================================================================ HOLD lane (hold together)
// contact angles (deg above the rock's centre on their side), lowered by the slope so the push stays along the hill
const slopeK = (t: number) => { const C = rockC("hold", t); return onSlope(C.x - C.r - 60); };
// per-beat modifiers
const HITS_A = [128, 150, 172, 194, 216], HITS_B = [290, 312, 334, 356];
type Mods = { reach: number; hipH: number; head: number; trem: number; strain: number; lean: number };
// Lean mode: lean + hip height + arm reach are acted; WHERE the hands land on the rock is solved (always on the surface).
// man: behind, arms longer, hands higher on the rock; woman: in front, lower, shoulder-in.
const holdMods = (t: number, who: FigId): Mods => {
  const w = who === "woman";
  let reach = w ? 40 : 90, hipH = w ? 130 : 160, head = w ? 26 : 14, lean = w ? 56 : 40, tr = 0, st = 0.6;
  // catch impact (13) -> the arms buckle, body sinks; then the skid
  const imp = pulse(t, 14, 1, 7);
  reach -= 18 * imp; hipH -= 10 * imp; head += 10 * imp; lean += 6 * imp;
  if (t >= 12 && t < 46) { tr = 1.2; st = 0.9; }
  // hold 45-120: heads down, trembling
  const hold = sm(42, 52, t) * (1 - sm(116, 124, t));
  head += 10 * hold; hipH -= 5 * hold; lean += 3 * hold; tr += 1.6 * hold; st = Math.max(st, 0.8 * hold);
  // pushing up: on every hit lean in, head dips
  for (const h of [...HITS_A, ...HITS_B]) { const drv = pulse(t, h + 1, 4, 8); reach -= 7 * drv; head += 9 * drv; lean += 3 * drv; }
  if (t >= 118 && t < 222) { tr += 1; st = 0.85; }
  if (t >= 284 && t < 362) { tr += 1; st = 0.9; }
  // 222-285 the woman ALONE: arms locked straight, braced long and low, shaking hard
  if (w) {
    const alone = sm(222, 230, t) * (1 - sm(282, 292, t));
    reach += 56 * alone; hipH += 6 * alone; lean -= 4 * alone; head += 6 * alone; tr += 2.8 * alone; st = Math.max(st, alone);
  }
  // hospital bill: crushed back 380-405, knees deep, arms collapsing
  const cr = sm(377, 386, t) * (1 - sm(440, 470, t));
  hipH -= (w ? 24 : 30) * cr; reach -= (w ? 16 : 30) * cr; head += 14 * cr; lean += 8 * cr; tr += 2.4 * sm(376, 384, t) * (1 - sm(404, 420, t)) + 1 * cr;
  if (t >= 360 && t < 470) st = 1;
  // 432-462 they turn their heads to each other (she looks up/back at him, he looks down at her) and NOD
  const lk = sm(432, 440, t) * (1 - sm(458, 466, t));
  head += w ? (-62 - 12 * pulse(t, 451, 3, 4)) * lk : (50 + 14 * (pulse(t, 447, 3, 4) + pulse(t, 455, 3, 4))) * lk;
  tr *= 1 - 0.6 * lk;
  // set the shoulders 462-470, explode 470-477
  const set = sm(460, 469, t) * (1 - sm(470, 474, t));
  hipH -= 14 * set; reach -= 10 * set; head += 8 * set; lean += 6 * set;
  const drive = sm(470, 477, t);
  hipH += 24 * drive; reach += (w ? 60 : 36) * drive; head -= 12 * drive; lean -= 4 * drive; tr *= 1 - drive;
  // slope: body lies along the hill, hip lower (the back foot is downhill)
  const k = slopeK(t);
  lean += 3 * k; hipH -= (w ? 4 : 16) * k;
  return { reach, hipH, head, trem: tr, strain: st, lean };
};
/** re-grip on each chunk that breaks off: hands lift and re-plant */
const regrip = (t: number, seedOff: number): [number, number] => {
  let a = 0, b = 0;
  for (const h of [...HITS_A, ...HITS_B]) {
    const u = (t - h - seedOff) / 5, v = (t - h - 2 - seedOff) / 5;
    if (u > 0 && u < 1) a += 9 * Math.sin(Math.PI * u);
    if (v > 0 && v < 1) b += 9 * Math.sin(Math.PI * v);
  }
  return [a, b];
};
const optM = (t: number): PushO => { const m = holdMods(t, "man"); return { phi: 0, lean: m.lean, reach: m.reach, hipH: m.hipH, head: m.head, trem: m.trem, seed: 21, off: regrip(t, 0) }; };
const optW = (t: number): PushO => { const m = holdMods(t, "woman"); return { phi: 0, lean: m.lean, reach: m.reach, hipH: m.hipH, head: m.head, trem: m.trem, seed: 31, off: regrip(t, 1) }; };
const hipXM = (t: number) => pushSolve("hold", t, SM, optM(t)).x;
const hipXW = (t: number) => pushSolve("hold", t, SW, optW(t)).x;
// skid stance (local, slides with the body), then planted
const SKID_M: [V, V] = [[-4, 0], [-104, 0]], SKID_W: [V, V] = [[-2, 0], [-96, 0]];
const footW45 = (hx: (t: number) => number, sk: [V, V], s: number): [number, number] => { const x = hx(45); return [x + s * sk[0][0], x + s * sk[1][0]]; };
// stepping plan: up the slope 120-220 (a step on every hit + one between), 285-360 the same, faster
const UP1: number[] = [128, 139, 150, 161, 172, 183, 194, 205, 216];
const UP2: number[] = [290, 297, 304, 312, 319, 327, 334, 341, 349, 356];
const plan = (lands: number[], first: 0 | 1, lead: number): [number, 0 | 1, number][] => lands.map((f, i) => [f, ((first + i) % 2) as 0 | 1, lead]);
const M_STEPS_1 = plan(UP1, 1, -44), W_STEPS_1 = plan(UP1, 1, -38);
// man: back in after the fall (278, 285), then up; one step while the rock still creeps up (370); the drive step (476)
const M_STEPS_2: [number, 0 | 1, number][] = [[278, 0, -60], [285, 1, -36], ...plan(UP2, 0, -18), [370, 1, -26]];
// woman: the brace step back when she is alone (229), re-plants (262), then up; 370; the drive step (475)
const W_STEPS_2: [number, 0 | 1, number][] = [[229, 1, -112], [262, 0, -30], ...plan(UP2, 1, -16), [370, 0, -24]];
const dRock = (a: number, b: number) => rockX("hold", b) - rockX("hold", a);
const feetHold = (t: number, id: FigId) => {
  const m = id === "man", s = m ? SM : SW, hx = m ? hipXM : hipXW;
  const base = stepper(Math.min(t, 222), hx, footW45(hx, m ? SKID_M : SKID_W, s), m ? M_STEPS_1 : W_STEPS_1, 1, s, 8, 22);
  if (t <= 222) return base;
  // woman skids back with the rock 222-235 (one person down); the man's feet are re-planted by M_STEPS_2 when he is back in
  const skid = m ? 0 : dRock(222, Math.min(t, 235));
  const f = stepper(t, hx, [base.w[0] + skid, base.w[1] + skid], m ? M_STEPS_2 : W_STEPS_2, 1, s, 7, 20);
  // hospital bill 380-405: both feet slide down the hill with the rock
  const sk = t > 378 ? Math.min(0, dRock(378, Math.min(t, 405))) : 0;
  const w0: [number, number] = [f.w[0] + sk, f.w[1] + sk];
  return t < 469 ? { w: w0, lift: f.lift } : stepper(t, hx, w0, [m ? [476, 1, 12] : [475, 0, 14]], 1, s, 6, 28);
};
const holdPush = (id: FigId) => (t: number): St => {
  const m = id === "man", s = m ? SM : SW, o = m ? optM(t) : optW(t), st = holdMods(t, id).strain;
  return pushSt("hold", t, s, o, t < 45 ? (m ? SKID_M : SKID_W) : feetHold(t, id), st);
};
const holdPushM2 = holdPush("man"), holdPushW = holdPush("woman");
// slip at 222: feet shoot back, he drops to both knees (lands 231), head down, looks up at her 262, gets up 272-284
const M_KNEEL_X = () => hipXM(222) - 150; // slid back down past her feet, so both read
const slipM = (t: number): St => {
  const s0 = holdPushM2(222), fw = feetW(s0, SM);
  const u = sm(222, 228, t);
  const st = { ...s0, x: s0.x - 80 * u };
  const p = { ...st.pose, fN: [fl(fw[0] - 150 * u, st.x, false, SM), -10 * u] as V, fF: [fl(fw[1] - 110 * u, st.x, false, SM), 0] as V, hip: [st.pose.hip[0], st.pose.hip[1] + 30 * u] as V, lean: st.pose.lean + 8 * u, head: st.pose.head + 14 * u };
  return { ...st, pose: { ...p, hN: [p.hN[0] - 30 * u, p.hN[1] + 40 * u], hF: [p.hF[0] - 30 * u, p.hF[1] + 40 * u] }, lockHip: false, strain: 1 };
};
const kneelM = (t: number): St => {
  const x = M_KNEEL_X();
  const up = sm(258, 266, t);
  return { x, pose: P_KNEEL(t, 4, 32 - 20 * pulse(t, 244, 4, 30), 0.45 + 0.55 * up), flip: false, strain: 0.9 };
};
// final drive: release at 479, momentum carries them up onto the summit; turn to the dream house; hug
export const HUG = { man: 760, woman: 816 }; // on the upper slope, under the dream house; heads stay inside the lane
const afterM = (t: number): St => {
  const x0 = hipXM(479);
  return mover(479, 508, x0, HUG.man - 6, { ...G_RUN, L: 70, lean: 30, arm: 40 }, false, SM, (u) => ease.out(u) * 0.7 + u * 0.3, 0.2,
    (tt, p) => { const k = 1 - sm(479, 490, tt); return { ...p, hN: lerpV(p.hN, [120, -40], k), hF: lerpV(p.hF, [112, -30], k), lean: p.lean + 18 * k }; })(t);
};
const afterW = (t: number): St => {
  const x0 = hipXW(479);
  return mover(479, 510, x0, HUG.woman + 4, { ...G_RUN, L: 66, lean: 30, arm: 40 }, false, SW, (u) => ease.out(u) * 0.7 + u * 0.3, 0.7,
    (tt, p) => { const k = 1 - sm(479, 490, tt); return { ...p, hN: lerpV(p.hN, [116, -30], k), hF: lerpV(p.hF, [108, -22], k), lean: p.lean + 18 * k }; })(t);
};
// the hug: man faces right, woman faces left, 48 px apart. Arms around each other, her head on his shoulder, slow sway.
const hugM = (t: number): PoseX => {
  const sw = Math.sin(t * 0.07) * 1.5, k = sm(518, 528, t);
  return elb({ hip: [2 + sw, -H + 3], lean: 7 + sw * 0.5, head: 20 + 10 * k, hN: lerpV([40, 60], [58, 28], k), hF: lerpV([30, 70], [52, 64], k), fN: [12, 0], fF: [-18, 0], elbow: 1 }, [36, 46], [26, 54]);
};
const hugW = (t: number): PoseX => {
  const sw = Math.sin(t * 0.07 + 0.4) * 1.5, k = sm(518, 528, t);
  return elb({ hip: [4 + sw, -H + 2], lean: 12 + sw * 0.5, head: 34 + 12 * k, hN: lerpV([40, 58], [76, -14], k), hF: lerpV([30, 70], [62, 36], k), fN: [12, 0], fF: [-18, 0], elbow: 1 }, [44, 20], [30, 50]);
};
const HOLD_M: Ph[] = [
  [-999, at(START.man, false, (t) => P_STAND(t, 0.9, look0(t)), SM)],
  [3, at(START.man - 2, false, P_STARTLE, SM), 3],
  // 7-13: lunge INTO the rock (contact 13), impact absorbed by 18, skid back to 45 (feet slide, heels plough)
  [7, holdPushM2, 6],
  [222, slipM, 2],
  [228, kneelM, 5],
  // 270: gets up and puts his shoulder back in (in contact by 284)
  [270, holdPushM2, 13],
  [479, afterM, 5],
  // 506: up on the summit: exhausted, hands on knees, then straightens and looks up at the dream house
  [506, at(HUG.man - 6, false, (t) => P_HANDS_KNEES(t, 1), SM), 5],
  [511, at(HUG.man - 6, false, (t) => P_LOOKUP(t, 1), SM), 6],
  [517, at(HUG.man, false, hugM, SM), 8],
];
const HOLD_W: Ph[] = [
  [-999, at(START.woman, false, (t) => P_STAND(t, 2.1, look0(t) + 2), SW)],
  [3, at(START.woman - 3, false, P_STARTLE, SW), 3],
  [7, holdPushW, 6],
  [479, afterW, 5],
  [509, at(HUG.woman + 4, false, (t) => P_LOOKUP(t, 2), SW), 5],
  // 514: turns to him, steps in, hug
  [514, at(HUG.woman + 2, true, (t) => P_STAND(t, 2, 8), SW), 6],
  [519, at(HUG.woman, true, hugW, SW), 8],
];

// ---------------------------------------------------------------- output
const LOOP_AT = 570; // 570-599 = the opening (t - 600): the frame-0 pose, so 599 -> 0 is seamless; the integrator cuts at 570
const PH: Record<LaneId, Record<FigId, Ph[]>> = { run: { man: RUN_M, woman: RUN_W }, hold: { man: HOLD_M, woman: HOLD_W } };
const stateAt = (lane: LaneId, id: FigId, t: number): St => play(t >= LOOP_AT ? t - 600 : t, PH[lane][id], SCALE[id]);
const finalize = (id: FigId, st: St, vx: number, z: number): Fig => {
  const depth = st.depth ?? 0, s = SCALE[id] * (1 - 0.08 * depth), d = st.flip ? -1 : 1, g0 = groundY(st.x);
  const p: PoseX = { ...st.pose };
  const terr = (f: V): V => [f[0], f[1] + (groundY(st.x + d * s * f[0]) - g0) / s];
  p.fN = terr(p.fN); p.fF = terr(p.fF);
  // never below the ground (blend arcs, mirrored turns)
  for (const k of ["fN", "fF"] as const) { const f = p[k], gl = (groundY(st.x + d * s * f[0]) - g0) / s; if (f[1] > gl) p[k] = [f[0], gl]; }
  if (p.kN) p.kN = terr(p.kN);
  if (p.kF) p.kF = terr(p.kF);
  const LL = LEG - 1.5;
  for (const k of ["fN", "fF"] as const) {
    const f = p[k], dx = f[0] - p.hip[0], dy = f[1] - p.hip[1], dist = Math.hypot(dx, dy);
    if (dist <= LL) continue;
    if (st.lockHip || Math.abs(dx) >= LL) p[k] = [p.hip[0] + (dx / dist) * LL, p.hip[1] + (dy / dist) * LL];
    else p.hip = [p.hip[0], Math.max(p.hip[1], f[1] - Math.sqrt(LL * LL - dx * dx))];
  }
  return { id, x: st.x, y: g0 - 30 * depth, s, pose: p, flip: st.flip, rot: st.rot ?? 0, op: 1, strain: clamp(st.strain ?? 0), vx, z };
};
/** the 2 figures of a lane at frame t (lane-local), in draw order */
export const figsAt = (lane: LaneId, t: number): Fig[] => {
  const ids: FigId[] = ["man", "woman"];
  return ids.map((id) => {
    const st = stateAt(lane, id, t), st1 = stateAt(lane, id, t - 1.5);
    const z = lane === "hold" ? (id === "woman" ? 1 : 0) : id === "woman" ? 1 : 0;
    return finalize(id, st, (st.x - st1.x) / 1.5, z);
  }).sort((a, b) => a.z - b.z);
};

// ---------------------------------------------------------------- world-space joints (for bubbles, rock contact, sweat)
export const HEAD_R = { man: 34, woman: 32 }; // local units
export type FigJ = { head: V; headR: number; neck: V; shoulder: V; hip: V; handN: V; handF: V; elbowN: V; elbowF: V; kneeN: V; kneeF: V; footN: V; footF: V; top: V };
export const figJoints = (f: Fig): FigJ => {
  const j = solveX(f.pose), d = f.flip ? -1 : 1;
  const cr = Math.cos(f.rot * D2R), sr = Math.sin(f.rot * D2R);
  const w = (p: V): V => { const x = p[0] * cr - p[1] * sr, y = p[0] * sr + p[1] * cr; return [f.x + d * f.s * x, f.y + f.s * y]; };
  const head = w(j.head), r = HEAD_R[f.id] * f.s;
  return { head, headR: r, neck: w(j.neck), shoulder: w(j.sh), hip: w(j.hip), handN: w(j.wN), handF: w(j.wF), elbowN: w(j.eN), elbowF: w(j.eF),
    kneeN: w(j.kN), kneeF: w(j.kF), footN: w(j.aN), footF: w(j.aF), top: [head[0], head[1] - r] };
};
/** convenience: world joints of one figure */
export const castJ = (lane: LaneId, id: FigId, t: number): FigJ => figJoints(figsAt(lane, t).find((f) => f.id === id)!);
/** where a speech/thought bubble should point: top of the head (lane-local), plus the head centre */
export const headAt = (lane: LaneId, id: FigId, t: number) => { const j = castJ(lane, id, t); return { x: j.head[0], y: j.head[1], r: j.headR, top: j.top[1] }; };

// ---------------------------------------------------------------- sweat (lane-local particles)
export type Drop = { x: number; y: number; r: number; op: number; ang: number };
/** sweat drops flicked off straining heads: every 3 frames a chance per figure, each drop lives 16 frames on a little arc */
export const sweatAt = (lane: LaneId, t: number): Drop[] => {
  const out: Drop[] = [];
  const tt = t >= LOOP_AT ? t - 600 : t;
  for (const id of ["man", "woman"] as FigId[]) {
    const seed = (lane === "run" ? 100 : 200) + (id === "man" ? 0 : 50);
    for (let k = Math.floor((tt - 16) / 3); k <= Math.floor(tt / 3); k++) {
      const t0 = k * 3, age = tt - t0;
      if (age < 0 || age > 16) continue;
      const f0 = figsAt(lane, t0).find((f) => f.id === id)!;
      if (f0.strain < 0.55 || hash(k * 7.3 + seed) > f0.strain * 0.75) continue;
      const j = figJoints(f0), d = f0.flip ? -1 : 1;
      const side = hash(k * 3.1 + seed) < 0.5 ? -1 : 1; // flick backwards (behind the head) or up-forward
      const vx = (side < 0 ? -d * (1.6 + 1.6 * hash(k + seed)) : d * (0.6 + hash(k * 1.7 + seed))), vy = -(2.4 + 2 * hash(k * 2.9 + seed));
      const x = j.head[0] + side * d * j.headR * 0.7 + vx * age, y = j.head[1] - j.headR * 0.55 + vy * age + 0.16 * age * age;
      const op = clamp(age / 2) * (1 - clamp((age - 9) / 7));
      out.push({ x, y, r: 4.2 + 2 * hash(k * 5.1 + seed), op, ang: Math.atan2(vy + 0.32 * age, vx) });
    }
  }
  return out;
};

// ---------------------------------------------------------------- sound cues (frames, measured from the motion: foot strikes = a foot lands)
export const CUES = {
  run: {
    startle: 4, leap: 9, // both spin away and push off (arm throw) at 9
    stepsM: [14, 23], stopM: 29, stepsW: [13, 17, 22, 26], stopW: 31, // the dash; she passes IN FRONT of the rock 12-24
    flinch: 34, // both cower / duck as the rock hits the house (35), trembling to 60
    stormM: [120, 132], stormW: [122, 124, 131, 138],
    jabM: [132, 143, 154], // "YOUR FAULT!"
    jabW: [156, 167, 178], // "NO, YOURS!"
    stepToRockM: [205, 218], heaveM: [219, 229, 239], slipM: [221, 231, 241], shrugM: 248, // alone: feet slide back on each heave
    stepToRockW: [243, 248, 254], heaveW: [255, 265, 275], slipW: [257, 267, 277], slumpW: 284,
    turnAway: 300, trudgeM: [307, 330, 350], trudgeW: [318, 324, 329, 334, 339, 344, 353], // heavy, slow
  },
  hold: {
    startle: 3, lunge: [6, 13], catch: 13, impact: 14, skid: [14, 45], // heels plough 14-45 (rock stops 45)
    strainHold: [45, 120], // trembling, sweat
    stepsUp1: [128, 139, 150, 161, 172, 183, 194, 205, 216], grunts1: [128, 150, 172, 194, 216], // a grunt on each chunk hit
    slip: 222, kneesHit: 231, aloneBraceStep: 229, aloneShake: [229, 282], // "I GOT YOU."
    getUp: [270, 284], backInSteps: [282, 285],
    stepsUp2: [290, 297, 304, 312, 319, 327, 334, 341, 349, 356, 370], grunts2: [290, 312, 334, 356],
    hospitalHit: 380, crushedSkid: [380, 405],
    lookAtEachOther: [432, 462], nodM: [447, 455], nodW: 451,
    set: 462, drive: 470, driveStep: [475, 476], release: 479, runUp: [484, 487, 491, 497], arrive: [508, 511],
    lookUp: 511, herTurn: 514, hug: 520,
  },
};
