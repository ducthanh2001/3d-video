// TIMEMONEY. The shared RIG (copied from firemoney/rig.ts). Owned by the DAD agent (only ADD fields / poses).
// import what you need (poses, gaits, play/mixSt phases, finalize, figJoints). Flat floor: groundY(x) = FLOOR_Y everywhere.
// Rig: 2-bone IK stick figure; LOCAL units: root = ground point under the hip, the figure faces +x, y down; World = root + (dir*s*lx, s*ly).
/* eslint-disable @typescript-eslint/no-unused-vars */
import { D2R, V, clamp, ease, lerp, lerpV, noise1 } from "../../kit/core";
import { BONE, HIP_H, Joints, Pose, armAt, mixPose, solvePose } from "../../kit/hero";
import { FIG_S, groundY } from "./tl";

export type FigId = "man" | "woman";
export type PoseX = Pose & { kN?: V; kF?: V; eN?: V; eF?: V };
/** one figure on one frame. x/y = root (ground point under the hip, lane-local px); s = scale (local units -> px). */
export type Fig = {
  id: FigId; x: number; y: number; s: number; pose: PoseX; flip: boolean; rot: number; op: number;
  /** 0..1 effort (sweat, tremble already baked into the pose) */ strain: number;
  /** root x velocity px/frame (skirt swing) */ vx: number;
  /** draw order: lower first */ z: number;
  /** 0..1 blend of the body colour toward red (OBSESSION's frenzy). Optional. */ red?: number;
  /** competitor look: the hero is the only WHITE figure; everyone else GREY; 'dark' = a darker grey extra. Default white. */ tone?: "white" | "grey" | "dark";
  /** clothing drawn by figs.tsx: suit (TOM: dark jacket + tie), overalls (mechanics), cap (old mechanic), apron, none. */ outfit?: "suit" | "overalls" | "cap" | "apron" | "none";
  /** 0..1 dark grease smudges on the hands/forearms (the hero at the reunion). Optional. */ grease?: number;
  /** hands drawn explicitly: 0 = open hand (a mitt along the forearm), 1 = closed fist (a knob). Undefined = plain round limb end. */ fist?: number;
  /** draw a simple side-view chair under the figure; value = seat height in local units (the hip sits at ~-seat-6). Optional. */ seat?: number;
  /** skip the soft floor shadow (e.g. lying on a creeper that draws its own). */ noShadow?: boolean;
  /** 0..1 warm fire light on the figure (0 = cold grey-blue night, 1 = fully lit cream with an orange fire side). Undefined = neutral cream. */ light?: number;
  /** lane-local x of the light source (the fire): the warm side of every limb/head faces it. */ lightX?: number;
  /** a small bun/ponytail on the back of the head (default: true for id 'woman'). */ ponytail?: boolean;
  /** 0..1 white snow cap on the head and shoulders. */ snow?: number;
};
export const SCALE: Record<FigId, number> = { man: FIG_S, woman: FIG_S * 0.94 }; // the contract scale (~300 px / ~282 px tall standing)
export const H = HIP_H, AR = BONE.uArm + BONE.fArm, LEG = BONE.thigh + BONE.shin;

// ---------------------------------------------------------------- rig (from lastplace/you.ts)
export const ikPick = (root: V, target: V, l1: number, l2: number, hint: V): { mid: V; end: V } => {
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
  return { ...m, fN, fF, kN, kF, eN, eF, hN: [wN[0] - j.sh[0], wN[1] - j.sh[1]], hF: [wF[0] - j.sh[0], wF[1] - j.sh[1]] };
};
export const shOf = (p: Pose): V => [p.hip[0] + Math.sin(p.lean * D2R) * BONE.torso, p.hip[1] - Math.cos(p.lean * D2R) * BONE.torso];
export const mirror = (p: PoseX): PoseX => {
  const m = (v: V): V => [-v[0], v[1]];
  return { hip: m(p.hip), lean: -p.lean, head: -p.head, hN: m(p.hN), hF: m(p.hF), fN: m(p.fN), fF: m(p.fF), elbow: p.elbow,
    kN: p.kN && m(p.kN), kF: p.kF && m(p.kF), eN: p.eN && m(p.eN), eF: p.eF && m(p.eF) };
};
export const withHints = (p: PoseX): PoseX => { const j = solveX(p); return { ...p, kN: p.kN ?? j.kN, kF: p.kF ?? j.kF, eN: p.eN ?? j.eN, eF: p.eF ?? j.eF }; };
export const addV = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
export const shift = (p: PoseX, d: V): PoseX => ({ ...p, hip: addV(p.hip, d), fN: addV(p.fN, d), fF: addV(p.fF, d), kN: p.kN && addV(p.kN, d), kF: p.kF && addV(p.kF, d), eN: p.eN && addV(p.eN, d), eF: p.eF && addV(p.eF, d) });
/** elbow hints given relative to the shoulder */
export const elb = (p: PoseX, n: V, f: V): PoseX => { const sh = shOf(p); return { ...p, eN: addV(sh, n), eF: addV(sh, f) }; };

// ---------------------------------------------------------------- small helpers
export const fr = (x: number) => ((x % 1) + 1) % 1;
export const sm = (a: number, b: number, t: number) => ease.inOut(clamp((t - a) / (b - a)));
export const pulse = (t: number, at: number, rise: number, fall: number) => (t < at - rise ? 0 : t < at ? (t - at + rise) / rise : Math.exp(-(t - at) / fall));
export const pulses = (t: number, ats: number[], rise: number, fall: number) => Math.min(1, ats.reduce((s, a) => s + pulse(t, a, rise, fall), 0));
export const trem = (t: number, amp: number, seed: number) => amp * (noise1(t * 1.9, seed) * 0.75 + Math.sin(t * 2.7 + seed * 3) * 0.25);
export const breath = (t: number, seed: number, rate = 0.11) => Math.sin(t * rate + seed);

// ---------------------------------------------------------------- state + phases
export type St = { x: number; pose: PoseX; flip: boolean; strain?: number; depth?: number; rot?: number; lockHip?: boolean };
export type Ph = [number, (t: number) => St, number?]; // [start frame, state(t), blend-in frames]
export const rebase = (p: PoseX, d: number, fromX: number, toX: number, s: number) => shift(p, [(fromX - toX) / (d * s), 0]);
export const mixSt = (a: St, b: St, k: number, s: number): St => {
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
export const play = (t: number, phs: Ph[], s: number): St => {
  let i = 0;
  for (let j = 0; j < phs.length; j++) if (t >= phs[j][0]) i = j;
  const cur = phs[i][1](t), bl = phs[i][2] ?? 0;
  if (i === 0 || bl <= 0 || t >= phs[i][0] + bl) return cur;
  return mixSt(play(t, phs.slice(0, i), s), cur, ease.inOut((t - phs[i][0]) / bl), s);
};
/** world x of both feet of a state (before the terrain drop) */
export const feetW = (st: St, s: number): [number, number] => { const d = st.flip ? -1 : 1; return [st.x + d * s * st.pose.fN[0], st.x + d * s * st.pose.fF[0]]; };
/** world x -> root-local foot x */
export const fl = (wx: number, x: number, flip: boolean, s: number) => (wx - x) / ((flip ? -1 : 1) * s);

// ---------------------------------------------------------------- pose library (facing +x, flat ground)
export const P_STAND = (t: number, seed = 0, head = 0): PoseX => {
  const b = breath(t, seed);
  return { hip: [0, -H + 1 + b * 1.3], lean: 1.5 + b * 0.7, head: 2 + head + Math.sin(t * 0.05 + seed) * 2, hN: [7 + b * 1.5, AR - 7], hF: [-5 - b, AR - 7], fN: [13, 0], fF: [-13, 0], elbow: 1 };
};
export const P_STARTLE = (t: number): PoseX => ({ hip: [-8, -H + 16 + Math.sin(t) * 0.5], lean: -10, head: -24, hN: armAt(38, 105), hF: armAt(26, 118), fN: [18, 0], fF: [-26, 0], elbow: 1 });
export const P_LOOKBACK = (t: number, seed = 0): PoseX => { const b = breath(t, seed, 0.25); return { hip: [-4, -H + 14 + b * 2], lean: -5 + b, head: -12, hN: armAt(22, 70), hF: armAt(-12, 55), fN: [26, 0], fF: [-28, 0], elbow: 1 }; };
export const P_DUCK = (t: number, seed = 0): PoseX => elb({
  hip: [-8, -116 + trem(t, 2.5, seed)], lean: 46 + trem(t, 2, seed + 1), head: 44, hN: [46, -12], hF: [34, -24], fN: [44, 0], fF: [-46, 0], elbow: -1,
}, [52, 26], [40, 18]);
/** cower: knees bent, body pulled BACK from the blast, forearms over the head (compact: fits at the lane edge) */
export const P_COWER = (t: number, seed = 0): PoseX => elb({
  hip: [-16, -128 + trem(t, 2.5, seed)], lean: 16 + trem(t, 2, seed + 1), head: 42, hN: [40, -54], hF: [28, -64], fN: [30, 0], fF: [-30, 0], elbow: -1,
}, [52, -8], [40, -18]);
export const P_SHOCK = (t: number, seed = 0): PoseX => { const b = breath(t, seed, 0.2); return elb({ hip: [0, -H + 5 + b], lean: -3 + b, head: 2, hN: [20, -44], hF: [10, -50], fN: [15, 0], fF: [-15, 0], elbow: -1 }, [58, -6], [48, -16]); };
/** angry point: aim = arm angle above horizontal (deg), j = jab 0..1 (thrust + lean in + head jut) */
export const P_POINT = (t: number, aim: number, j: number, seed = 0): PoseX => {
  const b = breath(t, seed, 0.3), e = 0.82 + 0.17 * j, a = aim * D2R;
  return { hip: [6 + 12 * j, -H + 8 - 3 * j + b], lean: 9 + 13 * j, head: -14 - 10 * j, hN: [Math.cos(a) * AR * e, -Math.sin(a) * AR * e], hF: armAt(-28, 104), fN: [44, 0], fF: [-36, 0], elbow: 1 };
};
export const P_FISTS = (t: number, seed = 0): PoseX => { const b = breath(t, seed, 0.26); return { hip: [-2, -H + 4 + b * 1.6], lean: -3 + b, head: -6, hN: armAt(-18, 100), hF: armAt(-26, 108), fN: [24, 0], fF: [-24, 0], elbow: 1 }; };
export const P_FOLD = (t: number, seed = 0, head = 6, lean = 1): PoseX => { const b = breath(t, seed, 0.09); return elb({ hip: [0, -H + 2 + b * 1.2], lean: lean + b * 0.6, head: head + b, hN: [30, 58], hF: [38, 52], fN: [14, 0], fF: [-14, 0], elbow: 1 }, [4, 66], [10, 64]); };
export const P_SHRUG = (t: number): PoseX => ({ hip: [0, -H - 3], lean: -6, head: 16 + Math.sin(t * 0.4) * 3, hN: armAt(34, 72), hF: armAt(-34, 100), fN: [16, 0], fF: [-16, 0], elbow: 1 });
export const P_SLUMP = (t: number, seed = 0, head = 40): PoseX => { const b = breath(t, seed, 0.08); return { hip: [0, -H + 9 + b * 1.4], lean: 15 + b, head: head + b * 2, hN: [9, AR - 3], hF: [1, AR - 3], fN: [11, 0], fF: [-11, 0], elbow: 1 }; };
/** on both knees, hands on the ground (the slip) */
export const P_KNEEL = (t: number, seed = 0, head = 30, up = 0): PoseX => {
  const b = breath(t, seed, 0.32);
  return elb({ hip: [0, -82 - up * 20 + b * 2], lean: 60 - up * 22 + b * 2, head: head - up * 50, hN: [44, 132 - up * 40], hF: [30, 134 - up * 40], fN: [-30, -5], fF: [-44, -5], kN: [62, -6], kF: [50, -6], elbow: 1 }, [-6, 64], [-12, 62]);
};
export const P_HANDS_KNEES = (t: number, seed = 0): PoseX => { const b = breath(t, seed, 0.36); return { hip: [-12, -H + 40 + b * 3], lean: 55 + b * 3, head: 12 + b * 3, hN: [-52, 132], hF: [-62, 128], fN: [22, 0], fF: [-26, 0], elbow: 1 }; };
export const P_LOOKUP = (t: number, seed = 0): PoseX => { const b = breath(t, seed, 0.3); return { hip: [0, -H + 2 + b * 2], lean: -4 + b * 1.5, head: -30, hN: [10, AR - 8], hF: [-8, AR - 8], fN: [16, 0], fF: [-16, 0], elbow: 1 }; };

// ---------------------------------------------------------------- gaits (root advance per cycle = L / duty local units: feet stay planted)
export type Gait = { L: number; duty: number; lift: number; bob: number; run?: boolean; lean: number; head: number; arm: number; bend: number; drop?: number };
export const G_RUN: Gait = { L: 74, duty: 0.34, lift: 66, bob: 9, run: true, lean: 24, head: -8, arm: 64, bend: 96, drop: 16 };
export const G_SPRINT: Gait = { L: 98, duty: 0.34, lift: 70, bob: 10, run: true, lean: 22, head: -6, arm: 66, bend: 96, drop: 14 };
export const G_WALK: Gait = { L: 70, duty: 0.6, lift: 18, bob: 3.5, lean: 5, head: 0, arm: 20, bend: 20 };
export const G_ANGRY: Gait = { L: 80, duty: 0.58, lift: 22, bob: 4.5, lean: 12, head: -6, arm: 30, bend: 70 };
export const G_HEAVY: Gait = { L: 52, duty: 0.66, lift: 9, bob: 2.5, lean: 12, head: 32, arm: 6, bend: 10, drop: 6 };
export const gait = (ph: number, g: Gait): PoseX => {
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
export const mover = (t0: number, t1: number, x0: number, x1: number, g: Gait, flip: boolean, s: number, e: (u: number) => number = ease.inOut, ph0 = 0, extra?: (t: number, p: PoseX) => PoseX, depth?: (t: number) => number) =>
  (t: number): St => {
    const x = lerp(x0, x1, e(clamp((t - t0) / (t1 - t0))));
    const p = gait(ph0 + Math.abs(x - x0) / (s * g.L / g.duty), g);
    return { x, pose: extra ? extra(t, p) : p, flip, depth: depth?.(t) ?? 0 };
  };
/** hold a pose at x; feet optionally pinned to world x (so a stop keeps the feet where the last step put them) */
export const at = (x: number, flip: boolean, pf: (t: number) => PoseX, s: number, feet?: [number, number] | null, strain = 0): ((t: number) => St) => (t: number) => {
  let p = pf(t);
  if (feet) p = { ...p, fN: [fl(feet[0], x, flip, s), p.fN[1]], fF: [fl(feet[1], x, flip, s), p.fF[1]] };
  return { x, pose: p, flip, strain };
};


export const finalize = (id: FigId, st: St, vx: number, z: number): Fig => {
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

// ---------------------------------------------------------------- world-space joints (for bubbles, rock contact, sweat)
export const HEAD_R = { man: 34, woman: 32 }; // channel look (2026-12-05); was 42/40 for the clay look
export const HEAD_R_CLAY = { man: 42, woman: 40 }; // local units (big round head, like the reference)
/** drawn head centre: the rig's head point pushed up the neck line so the bigger head keeps a short visible neck */
export const headC = (j: Joints, id: FigId): V => {
  const dx = j.head[0] - j.neck[0], dy = j.head[1] - j.neck[1], l = Math.hypot(dx, dy) || 1, k = (HEAD_R[id] - 33) / l;
  return [j.head[0] + dx * k, j.head[1] + dy * k];
};
export type FigJ = { head: V; headR: number; neck: V; shoulder: V; hip: V; handN: V; handF: V; elbowN: V; elbowF: V; kneeN: V; kneeF: V; footN: V; footF: V; top: V };
export const figJoints = (f: Fig): FigJ => {
  const j = solveX(f.pose), d = f.flip ? -1 : 1;
  const cr = Math.cos(f.rot * D2R), sr = Math.sin(f.rot * D2R);
  const w = (p: V): V => { const x = p[0] * cr - p[1] * sr, y = p[0] * sr + p[1] * cr; return [f.x + d * f.s * x, f.y + f.s * y]; };
  const head = w(headC(j, f.id)), r = HEAD_R[f.id] * f.s;
  return { head, headR: r, neck: w(j.neck), shoulder: w(j.sh), hip: w(j.hip), handN: w(j.wN), handF: w(j.wF), elbowN: w(j.eN), elbowF: w(j.eF),
    kneeN: w(j.kN), kneeF: w(j.kF), footN: w(j.aN), footF: w(j.aF), top: [head[0], head[1] - r] };
};
/** convenience: world joints of one figure */
export type Drop = { x: number; y: number; r: number; op: number; ang: number };

// ---------------------------------------------------------------- BURY (CAST agent, additive)
/** a long brisk stride (the mockers walking off / back in with shovels on their shoulders): 142 px per cycle at FIG_S */
export const G_STRIDE: Gait = { L: 100, duty: 0.56, lift: 22, bob: 4, lean: 6, head: -4, arm: 24, bend: 30 };
