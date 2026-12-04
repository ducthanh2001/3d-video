// LAST PLACE + NEVER QUIT = ? — YOU's motion: one pure function of the frame (world units, track surface y = 0, x grows along the track).
// Rig: the kit's 2-bone IK figure (kit/hero) drawn by figs.tsx in the Power neon look. Poses face right; hands are shoulder-relative,
// feet/knees/elbow hints root-relative (local units, world = local * S).
//
// `x` is the NeonFig ROOT. Standing / running / hopping: the root is under the hips (within ~50 units). Lying face-down (25-650)
// the root sits near the shoulders/head so X_KEY reads "where he is" (the hips are ~250 behind). The joints helpers (youJ, youHead,
// youHand, youKnee) give the true world positions.
//
// PoseX adds optional knee / elbow HINTS (root-local points): the 2-bone IK picks the solution whose middle joint is nearest the
// hint. That is how the knee buckles the WRONG way at the snap and how the curled / crawling limbs bend the right way.
import { D2R, V, clamp, ease, lerp, lerpV, noise1 } from "../../kit/core";
import { BONE, HIP_H, Joints, Pose, armAt, mixPose, solvePose } from "../../kit/hero";
import { FINISH_X, S, START_X } from "./tl";

void START_X;
const H = HIP_H, AR = BONE.uArm + BONE.fArm;

// ---------------------------------------------------------------- rig helpers
export type PoseX = Pose & { kN?: V; kF?: V; eN?: V; eF?: V };

/** both 2-bone IK solutions; returns the one whose middle joint is closer to `hint` */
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
/**
 * Pose mix in ANGLE space: torso by hip/lean/head, every limb by rotating its two bones (so elbows/knees never flip side and
 * hands/feet travel on arcs). A limb whose end is the same in both poses (a planted foot/hand) stays exactly planted.
 * Returns a PoseX with all four hints set to the mixed middle joints.
 */
export const mixX = (a: PoseX, b: PoseX, k: number): PoseX => {
  k = clamp(k);
  if (k <= 0) return a;
  if (k >= 1) return b;
  const ja = solveX(a), jb = solveX(b);
  const m: PoseX = mixPose(a, b, k);
  const j = solvePose(m); // torso of the mix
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
/** pin the near / far hand to a root-local point (weight 0..1) */
const pinHands = (p: PoseX, n: V | null, f: V | null, w = 1): PoseX => {
  const sh = shOf(p);
  return { ...p, hN: n ? lerpV(p.hN, [n[0] - sh[0], n[1] - sh[1]], w) : p.hN, hF: f ? lerpV(p.hF, [f[0] - sh[0], f[1] - sh[1]], w) : p.hF };
};
/** a pose with every local x mirrored (for the flip at the middle of the roll: flipped mirror == same world picture) */
const mirror = (p: PoseX): PoseX => {
  const m = (v: V): V => [-v[0], v[1]];
  return { hip: m(p.hip), lean: -p.lean, head: -p.head, hN: m(p.hN), hF: m(p.hF), fN: m(p.fN), fF: m(p.fF), elbow: p.elbow,
    kN: p.kN && m(p.kN), kF: p.kF && m(p.kF), eN: p.eN && m(p.eN), eF: p.eF && m(p.eF) };
};
/** with all four hints from its own natural joints (needed before mirroring) */
const withHints = (p: PoseX): PoseX => { const j = solveX(p); return { ...p, kN: p.kN ?? j.kN, kF: p.kF ?? j.kF, eN: p.eN ?? j.eN, eF: p.eF ?? j.eF }; };
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const shift = (p: PoseX, d: V): PoseX => ({ ...p, hip: add(p.hip, d), fN: add(p.fN, d), fF: add(p.fF, d), kN: p.kN && add(p.kN, d), kF: p.kF && add(p.kF, d), eN: p.eN && add(p.eN, d), eF: p.eF && add(p.eF, d) });

const sm2 = (a: number, b: number, t: number) => ease.inOut(clamp((t - a) / (b - a)));
/** elbow hints given relative to the shoulder */
const elb = (p: PoseX, n: V, f: V): PoseX => { const sh = shOf(p); return { ...p, eN: add(sh, n), eF: add(sh, f) }; };
/** pose-to-pose keys: [frame, pose(t)], eased in-out between consecutive keys (repeat a key to hold) */
type PK = [number, (t: number) => PoseX];
const keys = (t: number, ks: PK[], e: (u: number) => number = ease.inOut): PoseX => {
  if (t <= ks[0][0]) return ks[0][1](t);
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) { const [a, pa] = ks[i - 1], [b, pb] = ks[i]; return mixX(pa(t), pb(t), e((t - a) / (b - a))); }
  return ks[ks.length - 1][1](t);
};
const C = (p: PoseX) => () => p;
/** cubic Hermite through (t, value, slope) keys */
const herm = (t: number, k: [number, number, number][]) => {
  if (t <= k[0][0]) return k[0][1] + (t - k[0][0]) * k[0][2];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) {
    const [t0, p0, m0] = k[i - 1], [t1, p1, m1] = k[i], h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * h * m1;
  }
  const l = k[k.length - 1]; return l[1] + (t - l[0]) * l[2];
};
const tremble = (t: number, amp: number, seed = 0) => amp * (noise1(t * 1.7, seed) * 0.7 + Math.sin(t * 2.3 + seed) * 0.3);
const jit = (p: PoseX, t: number, a: number): PoseX => a <= 0 ? p : ({
  ...p, hip: [p.hip[0] + tremble(t, a * 0.6, 1), p.hip[1] + tremble(t, a, 2)], lean: p.lean + tremble(t, a * 0.5, 3),
  hN: [p.hN[0] + tremble(t, a * 1.4, 4), p.hN[1] + tremble(t, a * 1.4, 5)], hF: [p.hF[0] + tremble(t, a * 1.4, 6), p.hF[1] + tremble(t, a * 1.4, 7)],
});
const pulse = (t: number, at: number, rise: number, fall: number) => (t < at - rise ? 0 : t < at ? (t - at + rise) / rise : Math.exp(-(t - at) / fall));

// ---------------------------------------------------------------- the sprint (frame 0 and the loop tail)
export const V_SPRINT = 25;              // world units / frame (X_KEY 0 -> 6 = 150)
const CYC = 16, DUTY = 0.32;             // 16-frame stride cycle (2 steps), each foot on the ground 32 %
const vL = V_SPRINT / S;
const STL = vL * DUTY * CYC;             // how far a planted foot slides back under the body (local)
const TOE0 = 52;                         // toe-strike point ahead of the root
const ankleOnToe = (toeX: number, ay: number): V => [toeX - Math.sqrt(24 * 24 - ay * ay), ay];
const A_TD = ankleOnToe(TOE0, -12), A_TO = ankleOnToe(TOE0 - STL, -22);
// swing in joint ANGLES (thigh from vertical, + forward; knee flexion): toe-off, heel to the butt, knee drive, shin reaching, strike
const hipYAt = (q: number) => -H + 6 + 10 * Math.cos(2 * Math.PI * (q - 0.3));
const legAngles = (hip: V, ankle: V): [number, number] => {
  const k = ikPick(hip, ankle, BONE.thigh, BONE.shin, [hip[0] + 60, hip[1] + 60]).mid; // knee forward
  const th = Math.atan2(k[0] - hip[0], k[1] - hip[1]), sh = Math.atan2(ankle[0] - k[0], ankle[1] - k[1]);
  return [th, th - sh];
};
const A0 = legAngles([0, hipYAt(2 * DUTY)], A_TO), A1 = legAngles([0, hipYAt(0)], A_TD);
const SWK = [0, 0.26, 0.55, 0.8, 1];
const SWA: [number, number][] = [A0, [-6 * D2R, 138 * D2R], [72 * D2R, 112 * D2R], [58 * D2R, 46 * D2R], A1];
const swingAng = (s: number): [number, number] => {
  let i = 0; while (i < SWK.length - 2 && s > SWK[i + 1]) i++;
  const h = SWK[i + 1] - SWK[i], u = clamp((s - SWK[i]) / h), u2 = u * u, u3 = u2 * u;
  const tan = (k: number, c: 0 | 1) => (k === 0 || k === SWK.length - 1 ? 0 : (SWA[k + 1][c] - SWA[k - 1][c]) / (SWK[k + 1] - SWK[k - 1]));
  const f = (c: 0 | 1) => (2 * u3 - 3 * u2 + 1) * SWA[i][c] + (u3 - 2 * u2 + u) * h * tan(i, c) + (-2 * u3 + 3 * u2) * SWA[i + 1][c] + (u3 - u2) * h * tan(i + 1, c);
  return [f(0), f(1)];
};
const sprintFoot = (p: number, hip: V): V => {
  p = ((p % 1) + 1) % 1;
  if (p < DUTY) { const u = p / DUTY; return ankleOnToe(TOE0 - STL * u, -12 - 10 * u * u); }
  const [th, fl] = swingAng((p - DUTY) / (1 - DUTY));
  const k: V = [hip[0] + Math.sin(th) * BONE.thigh, hip[1] + Math.cos(th) * BONE.thigh];
  return [k[0] + Math.sin(th - fl) * BONE.shin, k[1] + Math.cos(th - fl) * BONE.shin];
};
/** sprint pose at cycle phase ph (near = RIGHT foot strikes at ph = 0) */
export const sprintPose = (ph: number): PoseX => {
  const pN = ((ph % 1) + 1) % 1, pF = (pN + 0.5) % 1, q = (pN * 2) % 1;
  const hipY = hipYAt(q);                                             // lowest at mid-stance, highest in flight
  const lean = 23 + 2.5 * Math.cos(2 * Math.PI * (q - 0.15));
  const arm = (p: number) => { const c = Math.cos(2 * Math.PI * (p - 0.26)); return armAt(10 + 72 * c, 80 + 25 * c); };
  const hip: V = [2 * Math.cos(2 * Math.PI * q), hipY];
  return { hip, lean, head: -18, hN: arm(pN), hF: arm(pF), fN: sprintFoot(pN, hip), fF: sprintFoot(pF, hip), elbow: 1 };
};
const sprintPh = (t: number) => (t - 6) / CYC;
const sprintAt = (tt: number): YouState => ({ x: V_SPRINT * tt, y: 0, pose: sprintPose(sprintPh(tt)), rot: 0, flip: false, kneeGlow: 0, crampGlow: 0, trail: null });

// ---------------------------------------------------------------- state type
export type YouState = { x: number; y: number; pose: PoseX; rot: number; flip?: boolean; kneeGlow: number; crampGlow: number; trail: [number, number] | null };

// ---------------------------------------------------------------- 6-20 the snap (slow motion: the planted right knee bends the wrong way)
const SNAP = 6;
const snapX = (t: number) => herm(t, [[6, 150, 22], [12, 252, 13], [20, 420, 26]]);
const ANKLE_W = 150 + A_TD[0] * S;          // where the right foot plants (world x)
const plantedN = (t: number, ay: number): V => [(ANKLE_W - snapX(t)) / S, ay];
const P_TD = sprintPose(0);
const SNAP_LOAD = (t: number): PoseX => ({ ...P_TD, hip: [0, -H + 2], lean: 22, head: -6, fN: plantedN(t, -8), kN: [-14, -96], hN: armAt(-30, 40), hF: armAt(60, 90), fF: [-60, -132] });
// full wrong-way bend: knee pushed BEHIND the hip-ankle line, body sinking onto it, head snapping back, arms flung
const SNAP_BEND = (t: number): PoseX => ({ hip: [0, -H + 26], lean: 24, head: -26, hN: armAt(-55, 30), hF: armAt(95, 60), fN: plantedN(t, -6), kN: [-70, -60], fF: [30, -110], elbow: 1 });
const SNAP_PITCH = (t: number): PoseX => ({ hip: [0, -H + 50], lean: 46, head: -30, hN: armAt(10, 40), hF: armAt(80, 20), fN: plantedN(t, -16), kN: [-96, -110], fF: [10, -70], elbow: 1 });
const DIVE: PoseX = { hip: [0, -96], lean: 66, head: -26, hN: armAt(62, 14), hF: armAt(70, 12), fN: [-170, -70], kN: [-90, -20], fF: [-120, -40], elbow: 1 };
const IMPACT: PoseX = { hip: [0, -44], lean: 76, head: -30, hN: [30, 72], hF: [16, 76], fN: [-176, -60], kN: [-96, -20], fF: [-186, -24], elbow: 1 };

// ---------------------------------------------------------------- 20-60 slide, curl up holding the knee
const SLIDE: PoseX = { hip: [-60, -18], lean: 84, head: -28, hN: [70, 16], hF: [58, 22], fN: [-230, -50], kN: [-150, -6], fF: [-246, -14], elbow: 1 };
const SLIDE2: PoseX = { hip: [-100, -16], lean: 85, head: -14, hN: [40, 20], hF: [30, 24], fN: [-262, -40], kN: [-190, -6], fF: [-286, -12], elbow: 1 };
const CLUTCH_HIP: V = [-100, -56];
/** face down, curled over the right knee (tucked under the chest), both hands wrapped round it, head bowed onto it */
const CLUTCH = (t: number): PoseX => {
  const r = Math.sin(t * 0.33), b = Math.sin(t * 0.11);
  const knee: V = [-18 + r * 3, -10];
  const p: PoseX = { hip: [CLUTCH_HIP[0] + r * 3, CLUTCH_HIP[1] + b * 1.5 + r * 2], lean: 76 + r * 3, head: 42 + r * 4, hN: [0, 0], hF: [0, 0], fN: [-112 + r * 3, -12], kN: knee, fF: [-282, -10], elbow: 1, eN: [40, -30], eF: [30, -36] };
  return pinHands(p, [knee[0] + 12, knee[1] - 16], [knee[0] - 2, knee[1] - 8]);
};

// ---------------------------------------------------------------- 60-150 up on one leg (root fixed at 760)
const HAND_N: V = [36, -4], HAND_F: V = [16, -4];   // where the hands push on the track (root-local)
const PREP = (t: number): PoseX => pinHands({ hip: [-100, -24], lean: 76, head: 12, hN: [0, 0], hF: [0, 0], fN: [-226, -92], kN: [-196, 0], fF: [-284, -10], elbow: 1, eN: [-20, -50], eF: [-30, -50] }, HAND_N, HAND_F, ease.inOut((t - 70) / 8));
const PUSH = (t: number): PoseX => jit(pinHands({ hip: [-100, -54], lean: 62, head: -8, hN: [0, 0], hF: [0, 0], fN: [-234, -110], kN: [-190, -24], fF: [-262, -8], elbow: 1 }, HAND_N, HAND_F), t, 2.2);
const KNEEL = (t: number): PoseX => jit(pinHands({ hip: [-80, -100], lean: 72, head: -4, hN: [0, 0], hF: [0, 0], fN: [-196, -124], kN: [-124, -56], fF: [-158, -8], kF: [-66, -6], elbow: 1 }, HAND_N, HAND_F), t, 2.4);
const SAG = (t: number): PoseX => jit(pinHands({ hip: [-86, -80], lean: 82, head: 22, hN: [0, 0], hF: [0, 0], fN: [-206, -34], kN: [-150, -20], fF: [-160, -8], kF: [-70, -6], elbow: 1, eN: [80, -50] }, HAND_N, HAND_F), t, 1.5);
const LUNGE = (t: number): PoseX => jit(pinHands({ hip: [-78, -108], lean: 66, head: -6, hN: [0, 0], hF: [0, 0], fN: [-200, -130], kN: [-126, -60], fF: [-64, -34], kF: [-30, -110], elbow: 1 }, HAND_N, HAND_F), t, 2.4);
const SQUAT = (t: number): PoseX => jit(pinHands({ hip: [-74, -96], lean: 50, head: -10, hN: [0, 0], hF: [0, 0], fN: [-196, -110], kN: [-130, -60], fF: [-40, 0], kF: [10, -120], elbow: 1 }, HAND_N, [8, -110]), t, 3);
const RISE = (t: number): PoseX => jit({ hip: [-56, -140], lean: 30, head: -12, hN: [80, 40], hF: [-60, 60], fN: [-170, -110], kN: [-80, -60], fF: [-40, 0], kF: [10, -80], elbow: 1 }, t, 3.2);
const WOBBLE = (t: number): PoseX => jit({ hip: [-66, -116], lean: 46, head: 16, hN: [104, -44], hF: [-96, -6], fN: [-150, -26], kN: [-100, -40], fF: [-40, 0], kF: [10, -90], elbow: 1 }, t, 2);
const STAND1 = (t: number): PoseX => jit({ hip: [-36, -H + 12], lean: 12, head: -8, hN: [104, 30], hF: [-96, 36], fN: [-174, -170], fF: [-40, 0], elbow: 1 }, t, 2.2 * (1 - clamp((t - 150) / 12)) + 0.8);

// ---------------------------------------------------------------- 150-425 hopping on the good (left) leg
const HIPLX = -36;                                // hip local x while upright (root = hip + 52)
type Hop = { i: number; o: number; f: number; d: number };  // landing frame, next takeoff frame, foot world x, hop length
const HOP_I = [162, 176, 190, 204, 219, 234, 250, 266, 283, 300, 315];
const F_START = 760 + -40 * S;                    // the good foot at 150 (world)
const HOPS: Hop[] = (() => {
  const n = 10, d: number[] = [];
  for (let k = 0; k < n; k++) d.push(130 - (30 * k) / (n - 1));
  // x(300) = F9 - 0.275 d9 + root offset = 1900
  const F9 = 1900 - -HIPLX * S + 0.275 * d[n - 1], sum = d.reduce((a, b) => a + b, 0), kk = (F9 - F_START) / sum;
  const out: Hop[] = []; let f = F_START;
  for (let k = 0; k < n; k++) { const dk = d[k] * kk; f += dk; const P = HOP_I[k + 1] - HOP_I[k]; out.push({ i: HOP_I[k], o: HOP_I[k] + Math.round(0.55 * P), f, d: dk }); }
  out[n - 1].o = 306; // last one: short stance, then the hop into the officials
  return out;
})();
export const F_GRAB = HOPS[9].f + 96;             // the good foot when the officials grab him (315)
/** hop impact frames (good foot lands): sound designer */
export const HOP_IMPACTS = [...HOP_I];
const fat = (k: number) => clamp(k / 9);
const yLand = -H + 22, yTake = -H - 4;
const hopPose = (k: number, u: number, flight: number, sinceLand: number, t: number, footL: V): PoseX => {
  // u: stance progress 0..1 (or 1 in flight); flight: 0..1 (0 on the ground)
  const F = fat(k), deep = -H + 50 + 12 * F;
  let hy: number, lean: number;
  if (flight <= 0) {
    hy = u < 0.38 ? lerp(yLand, deep, ease.out(u / 0.38)) : lerp(deep, yTake, ease.in((u - 0.38) / 0.62) * 0.85 + ((u - 0.38) / 0.62) * 0.15);
    lean = u < 0.38 ? lerp(16, 30 + 6 * F, ease.out(u / 0.38)) : lerp(30 + 6 * F, 12, ease.inOut((u - 0.38) / 0.62));
  } else {
    hy = lerp(yTake, yLand, flight) - (20 - 8 * F) * 4 * flight * (1 - flight);
    lean = lerp(12, 16, flight);
  }
  // wince on every landing: head drops, shoulders hunch, arms jerk out
  const w = sinceLand >= 0 ? Math.exp(-sinceLand / (3 + 2 * F)) * Math.min(1, sinceLand / 1.2) : 0;
  const armUp = flight > 0 ? Math.sin(Math.PI * flight) : 0;
  const hN: V = [lerp(112, 100, armUp) + 6 * w, lerp(22, -30, armUp) + 24 * w];
  const hF: V = [lerp(-102, -92, armUp) - 6 * w, lerp(34, -20, armUp) + 22 * w];
  // the hurt leg dangles behind, swinging late (lags the body)
  const sw = sinceLand >= 0 ? Math.exp(-sinceLand / 6) * Math.sin(sinceLand * 0.55) : 0;
  const fN: V = [HIPLX - 140 + 10 * sw, hy - 4 + 16 * sw - 8 * armUp];
  return elb({ hip: [HIPLX, hy], lean: lean + 10 * w, head: -6 + 30 * w + 6 * F, hN, hF, fN, fF: footL, elbow: 1 }, [30, 60], [-36, 60]);
};
/** the hop engine for 150-304 (returns world hip x, root x and pose) */
const hopAt = (t: number): { x: number; pose: PoseX; land: number } => {
  // first push from standing (150-156)
  if (t < 156) {
    const fx0 = (F_START - (760 + HIPLX * S)) / S;  // foot rel hip at 150 (local)
    const a0 = 0.275 * HOPS[0].d / S, u = (t - 150) / 6;
    const rel = lerp(fx0, -a0, ease.inOut(u));
    const hipW = F_START - rel * S, x = hipW - HIPLX * S;
    const p = mixX(STAND1(t), hopPose(0, 0.38 + 0.62 * u, 0, 99, t, [HIPLX + rel, lerp(0, -16, u)]), ease.inOut(u * 1.4));
    return { x, pose: p, land: -1 };
  }
  let k = -1; while (k + 1 < HOPS.length && HOPS[k + 1].i <= t) k++;
  const prevF = k < 0 ? F_START : HOPS[k].f, prevD = k < 0 ? HOPS[0].d : HOPS[k].d;
  const prevO = k < 0 ? 156 : HOPS[k].o;
  if (k >= 0 && t < HOPS[k].o) {
    // stance on HOPS[k]
    const h = HOPS[k], u = (t - h.i) / (h.o - h.i), a = 0.275 * h.d / S;
    const rel = lerp(a, -a, u * 0.5 + ease.inOut(u) * 0.5);
    const hipW = h.f - rel * S, x = hipW - HIPLX * S;
    const ay = u < 0.15 ? lerp(-10, -3, u / 0.15) : u > 0.7 ? lerp(-3, -18, (u - 0.7) / 0.3) : -3;
    return { x, pose: hopPose(k, u, 0, t - h.i, t, [HIPLX + rel, ay]), land: h.i };
  }
  // flight from prev to HOPS[k+1]
  const nx = HOPS[k + 1];
  if (!nx) return { x: HOPS[9].f - 0.275 * HOPS[9].d - HIPLX * S, pose: hopPose(9, 1, 0, 99, t, [HIPLX, 0]), land: -1 };
  const w = (t - prevO) / (nx.i - prevO);
  const h0 = prevF + 0.275 * prevD, h1 = nx.f - 0.275 * nx.d;
  const hipW = lerp(h0, h1, w), x = hipW - HIPLX * S;
  const fw = lerp(prevF, nx.f, ease.inOut(w));
  const footL: V = [HIPLX + (fw - hipW) / S, -18 - 26 * Math.sin(Math.PI * w)];
  return { x, pose: hopPose(Math.max(0, k), 1, w, (k >= 0 ? t - HOPS[k].i : 99), t, footL), land: k >= 0 ? HOPS[k].i : -1 };
};

// ---------------------------------------------------------------- 304-425 the officials: shoved back, leans in, wrenches free
export const GRAB = 315, BREAK = 395, FALL2 = 425;
/** good-foot world x through the struggle (skids back when shoved, inches forward), then two hops on */
const FOOT_K: [number, number][] = [[315, 0], [319, 0], [328, -34], [342, -34], [347, -22], [360, -22], [365, -8], [378, -8], [383, 6], [395, 6]];
const keyLin = (t: number, k: [number, number][]) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const u = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return lerp(k[i - 1][1], k[i][1], ease.inOut(u)); } return k[k.length - 1][1]; };
const HOLD = (t: number): PoseX => {
  const s = Math.sin(t * 0.21), s2 = Math.sin(t * 0.37 + 1);
  return jit({ hip: [HIPLX, -H + 46 + 4 * s], lean: 38 + 6 * s, head: 6 + 6 * s2, hN: [104, -6 + 8 * s2], hF: [92, 6], fN: [HIPLX - 140, -H + 42 + 4 * s], fF: [HIPLX + 26, -3], elbow: 1 }, t, 1.8);
};
const SHOVED = (t: number): PoseX => ({ ...HOLD(t), lean: 18, head: -14, hip: [HIPLX, -H + 30], hN: [86, -30], hF: [70, -16], fF: [HIPLX + 40, -3] });
const LOAD = (t: number): PoseX => ({ ...HOLD(t), hip: [HIPLX, -H + 70], lean: 30, head: 18, hN: [96, 20], hF: [84, 28] });
const WRENCH: PoseX = { hip: [HIPLX, -H + 30], lean: 54, head: -10, hN: [-36, 118], hF: [-70, 104], fN: [HIPLX - 120, -H + 120], fF: [HIPLX - 30, -14], elbow: 1 };
const STAGGER: PoseX = { hip: [HIPLX, -H + 92], lean: 64, head: -18, hN: [76, 128], hF: [-60, 80], fN: [HIPLX - 150, -40], kN: [HIPLX - 60, -50], fF: [HIPLX + 46, -3], kF: [HIPLX + 120, -120], elbow: 1 };
const RECOVER: PoseX = { hip: [HIPLX, -H + 40], lean: 24, head: -6, hN: [104, 20], hF: [-96, 36], fN: [HIPLX - 140, -H + 36], fF: [HIPLX + 10, -3], elbow: 1 };
const struggleAt = (t: number): { x: number; pose: PoseX } => {
  if (t < GRAB) {
    // the hop into the officials (flight 304-315)
    const w = (t - 306) / (GRAB - 306), h0 = HOPS[9].f + 0.275 * HOPS[9].d, h1 = F_GRAB - 0.275 * 96;
    const hipW = lerp(h0, h1, w);
    const fw = lerp(HOPS[9].f, F_GRAB, ease.inOut(w));
    const p = hopPose(9, 1, w, t - 300, t, [HIPLX + (fw - hipW) / S, -18 - 22 * Math.sin(Math.PI * w)]);
    return { x: hipW - HIPLX * S, pose: mixX(p, HOLD(t), ease.in(clamp((t - 309) / 6))) };
  }
  if (t < BREAK) {
    const foot = F_GRAB + keyLin(t, FOOT_K);
    // hip relative to the foot: leaning in (hip behind the planted foot), pushed back upright when shoved
    const rel = -26 + 10 * Math.sin(t * 0.21);
    const hipW = foot + rel * S * 0.6;
    const x = hipW - HIPLX * S;
    const fl: V = [HIPLX + (foot - hipW) / S, -3];
    let p: PoseX;
    if (t < 319) p = mixX(HOLD(t), SHOVED(t), ease.out((t - GRAB) / 4));
    else if (t < 334) p = mixX(SHOVED(t), HOLD(t), ease.inOut((t - 319) / 15));
    else if (t < 388) p = HOLD(t);
    else p = mixX(HOLD(t), LOAD(t), ease.inOut((t - 388) / 7));
    return { x, pose: { ...p, fF: fl } };
  }
  // 395-425: wrench free, lurch, nearly fall, recover, hop, hop, cramp landing at 425
  const foot0 = F_GRAB + 6, hip0 = foot0 + (-26 + 10 * Math.sin(BREAK * 0.21)) * S * 0.6;
  // 395 wrench (3 f) -> 398-403 stagger, a hop-step to catch himself, the hand almost on the track -> 403-408 back up
  if (t < 408) {
    const hipW = herm(t, [[395, hip0, 0], [399, hip0 + 55, 16], [403, hip0 + 105, 8], [408, hip0 + 130, 4]]);
    const footW = t < 399 ? foot0 : herm(t, [[399, foot0, 0], [403, foot0 + 100, 20], [404, foot0 + 104, 0]]);
    const p = t < 398 ? mixX(LOAD(t), WRENCH, ease.out((t - BREAK) / 3)) : t < 403 ? mixX(WRENCH, STAGGER, ease.inOut((t - 398) / 5)) : mixX(STAGGER, RECOVER, ease.inOut((t - 403) / 5));
    const fy = t < 399 ? -3 : t < 403 ? -3 - 36 * Math.sin(Math.PI * clamp((t - 399) / 4)) : -3;
    return { x: hipW - HIPLX * S, pose: { ...p, fF: [HIPLX + (Math.min(footW, foot0 + 104) - hipW) / S, fy] } };
  }
  // stance until 410 on fA, hop -> land 415 on fB, stance -> hop -> land 425 on fC (the cramp)
  const fA = foot0 + 104, fB = fA + 86, fC = fB + 86;
  const hipA = hip0 + 130;
  const stance = (t0: number, t1: number, f: number, h0: number, h1: number, kf: number, land: number, u0 = 0) => {
    const u = (t - t0) / (t1 - t0), hipW = lerp(h0, h1, u), uu = u0 + (1 - u0) * u;
    return { x: hipW - HIPLX * S, pose: hopPose(kf, uu, 0, t - land, t, [HIPLX + (f - hipW) / S, uu > 0.7 ? -3 - 15 * (uu - 0.7) / 0.3 : -3]) };
  };
  const flight = (t0: number, t1: number, f0: number, f1: number, h0: number, h1: number, kf: number, land: number) => {
    const w = (t - t0) / (t1 - t0), hipW = lerp(h0, h1, w), fw = lerp(f0, f1, ease.inOut(w));
    return { x: hipW - HIPLX * S, pose: hopPose(kf, 1, w, t - land, t, [HIPLX + (fw - hipW) / S, -18 - 24 * Math.sin(Math.PI * w)]) };
  };
  if (t < 410) { const r = stance(408, 410, fA, hipA, fA + 24, 9, 403, 0.6); return { ...r, pose: mixX(RECOVER, r.pose, ease.inOut((t - 408) / 2)) }; }
  if (t < 415) return flight(410, 415, fA, fB, fA + 24, fB - 24, 9, 403);
  if (t < 419) return stance(415, 419, fB, fB - 24, fB + 24, 9, 415);
  return flight(419, 425, fB, fC, fB + 24, fC - 24, 9, 415);
};

// ---------------------------------------------------------------- 425-549 down again, the crawl on the elbows
const PRONE_LX = -170;                        // hip local x when lying face-down (root near the shoulders)
const CRAWL_ELB_Y = -6;
const CRAWL_REST = (t: number, lx: number): PoseX => {
  const b = Math.sin(t * 0.16);
  return { hip: [lx, -14 + b * 0.8], lean: 82 + b * 1.2, head: 34, hN: [14, 24], hF: [24, 26], fN: [lx - 188, -8], fF: [lx - 184, -10], elbow: 1, eN: [lx + 190, -2], eF: [lx + 196, -2] };
};
const fallStart = struggleAt(424.999);
const HIP_425 = fallStart.x + HIPLX * S;
/** pulls: start frame, frames of reach, frames of pull, gain (world) */
const PULL_T = [442, 458, 475, 494, 513, 533];
const PULL_REACH = 4, PULL_PULL = 6;
const HIP_LIE = HIP_425 + 120;                // hip world x once flat (436)
const HIP_549 = 2880 + PRONE_LX * S;          // X_KEY 549 = 2880
const GAIN = (() => { const w = [1.2, 1.12, 1.02, 0.94, 0.86, 0.78], s = w.reduce((a, b) => a + b, 0); return w.map((v) => (v / s) * (HIP_549 - HIP_LIE)); })();
const pullHip = (t: number) => {
  let h = HIP_LIE;
  for (let k = 0; k < PULL_T.length; k++) {
    const a = PULL_T[k] + PULL_REACH, u = clamp((t - a) / PULL_PULL);
    h += GAIN[k] * (0.3 * u + 0.7 * ease.inOut(u));
  }
  return h;
};
/** the crawl after the second fall (425-549) */
const crawlAt = (t: number): { x: number; pose: PoseX; hipW: number } => {
  if (t < 440) {
    // 425 lands on the cramping leg -> the knee gives (425-429) -> hands hit (431) -> chest down (434) -> settles (440)
    const u = (t - FALL2) / 15;
    const hipW = lerp(HIP_425, HIP_LIE, ease.out(u));
    const lx = lerp(HIPLX, PRONE_LX, ease.inOut(clamp((t - 429) / 10)));
    const x = hipW - lx * S;
    const base = fallStart.pose;
    const BUCKLE: PoseX = { hip: [HIPLX + 10, -H + 96], lean: 58, head: -26, hN: [100, 50], hF: [90, 64], fN: [HIPLX - 120, -H + 120], fF: [HIPLX + 10, -3], kF: [HIPLX + 100, -50], elbow: 1 };
    const HANDS: PoseX = { hip: [HIPLX - 20, -48], lean: 76, head: -30, hN: [60, 74], hF: [48, 76], fN: [HIPLX - 206, -30], fF: [HIPLX - 150, -6], kF: [HIPLX - 66, -4], elbow: 1 };
    let p: PoseX;
    if (t < 429) p = mixX(base, BUCKLE, ease.inOut((t - FALL2) / 4));
    else if (t < 432) p = mixX(BUCKLE, HANDS, ease.in((t - 429) / 3));
    else p = mixX(HANDS, CRAWL_REST(t, HIPLX), ease.out((t - 432) / 8));
    p = shift(p, [lx - HIPLX, 0]); // the poses are built in the upright frame; move them into the current root frame
    return { x, pose: p, hipW };
  }
  const hipW = pullHip(t);
  const x = hipW - PRONE_LX * S;
  const lx = (hipW - x) / S;
  // which pull are we in
  let k = -1; while (k + 1 < PULL_T.length && PULL_T[k + 1] <= t) k++;
  const rest = CRAWL_REST(t, lx);
  if (k < 0) return { x, pose: rest, hipW };
  const a = PULL_T[k], u = t - a;
  const F = k / (PULL_T.length - 1);
  // elbow world x: planted ahead during the pull
  const elbAheadW = (42 - 14 * F) * S;            // weaker reaches as he tires                          // elbow lands this far ahead of the shoulder
  const hipStart = pullHip(a + PULL_REACH), elbPlant = hipStart + Math.sin(80 * D2R) * BONE.torso * S + elbAheadW;
  const legPush = k < 3;                              // the good leg helps only on the first pulls (then the cramp)
  const REACH = (_tt: number): PoseX => ({ hip: [lx, -16], lean: 80, head: -34, hN: [118 - 22 * F, 34], hF: [110 - 22 * F, 38], fN: [lx - 188, -8], fF: legPush ? [lx - 60, -4] : [lx - 184, -10], kF: legPush ? [lx + 30, -2] : undefined, elbow: 1, eN: [lx + 200, -60], eF: [lx + 190, -60] });
  const PULLP = (tt: number): PoseX => {
    const eLx = (elbPlant - x) / S;
    const p: PoseX = { hip: [lx, -16], lean: 72 - 4 * F, head: -40, hN: [0, 0], hF: [0, 0], fN: [lx - 188, -8], fF: legPush ? [lx - 186, -6] : [lx - 184, -10], elbow: 1, eN: [eLx, CRAWL_ELB_Y], eF: [eLx - 8, CRAWL_ELB_Y] };
    void tt;
    return pinHands(p, [eLx + BONE.fArm - 4, -6], [eLx + BONE.fArm - 14, -6]);
  };
  const DROPH = (tt: number): PoseX => ({ ...CRAWL_REST(tt, lx), head: 54, lean: 86 });
  const r1 = PULL_REACH, r2 = PULL_REACH + PULL_PULL, r3 = r2 + 3;
  let p: PoseX;
  if (u < r1) p = mixX(rest, REACH(t), ease.inOut(u / r1));
  else if (u < r2) p = mixX(REACH(t), PULLP(t), ease.inOut(clamp((u - r1) / 2.5)));
  else if (u < r3) p = mixX(PULLP(t), DROPH(t), ease.in((u - r2) / 3));
  else { const nxt = k + 1 < PULL_T.length ? PULL_T[k + 1] - a : 99; p = mixX(DROPH(t), rest, ease.inOut(clamp((u - r3) / Math.max(1, Math.min(6, nxt - r3 - 1))))); }
  return { x, pose: p, hipW };
};

// ---------------------------------------------------------------- 549-600 the last metre: still, breathing, then the hand creeps to the line
export const TOUCH = 600;
const WRIST_TOUCH = FINISH_X - 10;                  // wrist world x at 600 (the hand dot's front edge sits on FINISH_X)
const lastAt = (t: number): { x: number; pose: PoseX } => {
  const x = lerp(2880, 2930, clamp((t - 549) / 51));
  const lx = (HIP_549 - x) / S;
  const rest = CRAWL_REST(t, lx);
  if (t < 570) return { x, pose: t < 556 ? mixX(crawlAt(548.99).pose, rest, ease.inOut((t - 549) / 7)) : rest };
  // the reach: 3 small pushes of a trembling hand, the last one lands at exactly 600
  const p0 = solveX(CRAWL_REST(570, lx));
  const w0x = x + p0.wN[0] * S;
  const step = (n: number) => { const f = Math.floor(n), u = clamp((n - f - 0.3) / 0.7); return f + (f >= 2 ? Math.pow(u, 1.6) : ease.inOut(u)); };
  const n = clamp((t - 570) / 30) * 3, k = Math.min(3, step(n)) / 3;
  const wx = lerp(w0x, WRIST_TOUCH, t >= TOUCH ? 1 : k);
  const fr = n % 1, lift = t >= TOUCH || fr < 0.3 ? 0 : Math.sin((Math.PI * (fr - 0.3)) / 0.7) * 7;
  const tr = t < TOUCH ? tremble(t * 1.6, 2.2, 9) : 0;
  const reach: PoseX = pinHands({ ...rest, head: lerp(34, 8, clamp((t - 566) / 20)), lean: rest.lean - 3 * k, eN: [lx + 175, -70] }, [(wx - x) / S + tr, -7 - lift], null);
  return { x, pose: t < 574 ? mixX(rest, reach, ease.inOut((t - 570) / 4)) : reach };
};

// ---------------------------------------------------------------- 600-650 rolls onto his back on the line

const ROLL0 = 608, ROLL_MID = 614, ROLL1 = 620;
const HIP_ROLL = HIP_549 + 70;                       // the roll carries him a little further, onto the line
const SIDE_U = (lx: number): PoseX => withHints({ hip: [lx, -26], lean: 90, head: -6, hN: [30, -110], hF: [40, 30], fN: [lx - 180, -40], kN: [lx - 70, -60], fF: [lx - 186, -12], kF: [lx - 94, -6], elbow: 1, eN: [lx + 140, -120], eF: [lx + 150, -30] });
const SUPINE = (t: number, lx: number): PoseX => {
  // flipped: torso points to local -x (= world +x, head toward the finish). chest heaving, near arm up, hurt knee bent up
  const br = Math.sin(t * 0.42), up = sm2(624, 636, t);
  return elb({ hip: [lx, -16 - br * 1.5], lean: -84 - br * 2.5, head: -10 + br * 3, hN: lerpV([30, -90], [6, -AR + 4], up), hF: [-40, 22], fN: [lx + 130, -8], kN: [lx + 66, -96], fF: [lx + 190, -10], kF: [lx + 96, -6], elbow: 1 }, lerpV([40, -50], [0, -72], up), [-40, 30]);
};
const rollAt = (t: number): { x: number; pose: PoseX; flip: boolean } => {
  const hipW = lerp(HIP_549, HIP_ROLL, sm2(ROLL0, ROLL1 + 4, t));
  if (t < ROLL_MID) {
    const x = lerp(2930, hipW - PRONE_LX * S, sm2(ROLL0, ROLL_MID, t));
    const lx = (hipW - x) / S;
    const touch = lastAt(Math.min(t, 607.99));
    const pT = shift(touch.pose, [lx - touch.pose.hip[0], 0]);
    return { x, pose: t < ROLL0 ? pT : mixX(pT, SIDE_U(lx), ease.inOut((t - ROLL0) / (ROLL_MID - ROLL0))), flip: false };
  }
  // mirrored + flipped: x = hipW + lx' * S with lx' = -PRONE_LX
  const x = hipW - PRONE_LX * S, lx = -PRONE_LX;
  const side = mirror(SIDE_U(PRONE_LX));
  return { x, pose: t < ROLL1 ? mixX(side, SUPINE(t, lx), ease.inOut((t - ROLL_MID) / (ROLL1 - ROLL_MID))) : SUPINE(t, lx), flip: true };
};

// ---------------------------------------------------------------- 650-810 lifted, carried, tossed twice (flipped, head toward +x)
export const LIFT0 = 656, LIFT1 = 676;
export const CARRY_Y = -470;                         // root y while carried on the fans' raised hands (hip ~ -490)
export const TOSS = [
  { dip: 696, rel: 700, apex: 718, catch: 736 },
  { dip: 736, rel: 742, apex: 754, catch: 766 },
];
const G_TOSS = 2.3;                                  // slow-motion gravity (world / frame^2; real ~3.3)
const CARRY = (t: number, lx: number): PoseX => {
  const b = Math.sin(t * 0.3);
  return elb({ hip: [lx, -14], lean: -62 + 3 * b, head: -18, hN: [8 + 6 * b, -AR + 6], hF: [-70, 20], fN: [lx + 120, 40], kN: [lx + 60, -70], fF: [lx + 186, 30], kF: [lx + 96, 10], elbow: 1 }, [10, -72], [-40, 40]);
};
const SPREAD = (t: number, lx: number): PoseX => {
  const b = Math.sin(t * 0.2);
  return elb({ hip: [lx, -14], lean: -80 + 4 * b, head: -28, hN: [-96, -100], hF: [110, -70], fN: [lx + 120, -84], kN: [lx + 80, -130], fF: [lx + 176, 76], kF: [lx + 90, 50], elbow: 1 }, [-50, -70], [70, -40]);
};
const DIP = (t: number, lx: number): PoseX => elb({ ...CARRY(t, lx), lean: -76, hN: [40, -90], head: -4 }, [30, -60], [-40, 40]);
/** root y of YOU 650-810 and the pose */
const airAt = (t: number): { x: number; y: number; pose: PoseX; rot: number } => {
  const lx = -PRONE_LX;
  const x = HIP_ROLL - PRONE_LX * S;                // flipped root (keeps the hips where they were)
  if (t < LIFT0) return { x, y: 0, pose: SUPINE(t, lx), rot: 0 };
  if (t < LIFT1) {
    const u = (t - LIFT0) / (LIFT1 - LIFT0);
    const y = CARRY_Y * (0.25 * u + 0.75 * ease.inOut(u)) + 14 * Math.sin(Math.PI * u * 2) * (1 - u);
    return { x, y, pose: mixX(SUPINE(t, lx), CARRY(t, lx), ease.inOut(u)), rot: 0 };
  }
  const bob = (tt: number) => 12 * Math.sin(tt * 0.42) + 6 * Math.sin(tt * 0.9);
  const [A, B2] = TOSS;
  if (t < A.dip) return { x, y: CARRY_Y + bob(t), pose: CARRY(t, lx), rot: 0 };
  const yRel = CARRY_Y - 90;                          // release height (fans' arms fully extended)
  const fly = (tt: number, rel: number, apex: number) => { const T = apex - rel, v = G_TOSS * T, s = tt - rel; return yRel - (v * s - 0.5 * G_TOSS * s * s); };
  const catchY = (c: number) => fly(c, A.rel, A.apex);
  if (t < A.rel) {
    const u = (t - A.dip) / (A.rel - A.dip);
    const y = u < 0.55 ? CARRY_Y + bob(A.dip) + 60 * ease.inOut(u / 0.55) : lerp(CARRY_Y + bob(A.dip) + 60, yRel, ease.in((u - 0.55) / 0.45));
    return { x, y, pose: mixX(CARRY(t, lx), DIP(t, lx), ease.inOut(u)), rot: 0 };
  }
  if (t < A.catch) {
    const y = fly(t, A.rel, A.apex), u = (t - A.rel) / (A.catch - A.rel);
    const p = u < 0.25 ? mixX(DIP(t, lx), SPREAD(t, lx), ease.out(u / 0.25)) : u > 0.82 ? mixX(SPREAD(t, lx), DIP(t, lx), ease.inOut((u - 0.82) / 0.18)) : SPREAD(t, lx);
    return { x, y, pose: p, rot: -10 * Math.sin(Math.PI * u) };
  }
  // catch 1 (734): absorbed by the arms, dip, throw again (741)
  const c1 = catchY(A.catch);
  if (t < B2.rel) {
    const u = (t - A.catch) / (B2.rel - A.catch);
    const low = c1 + 110;
    const y = u < 0.5 ? lerp(c1, low, ease.out(u / 0.5)) : lerp(low, yRel, ease.in((u - 0.5) / 0.5));
    return { x, y, pose: DIP(t, lx), rot: 0 };
  }
  const fly2 = (tt: number) => { const T = B2.apex - B2.rel, v = G_TOSS * T, s = tt - B2.rel; return yRel - (v * s - 0.5 * G_TOSS * s * s); };
  if (t < B2.catch) {
    const u = (t - B2.rel) / (B2.catch - B2.rel);
    const p = u < 0.25 ? mixX(DIP(t, lx), SPREAD(t, lx), ease.out(u / 0.25)) : u > 0.8 ? mixX(SPREAD(t, lx), DIP(t, lx), ease.inOut((u - 0.8) / 0.2)) : SPREAD(t, lx);
    return { x, y: fly2(t), pose: p, rot: 8 * Math.sin(Math.PI * u) };
  }
  // caught (765): dip, then held high on raised hands, fist up
  const c2 = fly2(B2.catch), u = (t - B2.catch) / 14;
  const HIGH = CARRY_Y - 60;
  const y = t < B2.catch + 5 ? lerp(c2, c2 + 90, ease.out((t - B2.catch) / 5)) : lerp(c2 + 90, HIGH + bob(t) * 0.6, ease.inOut((t - B2.catch - 5) / 12));
  return { x, y, pose: mixX(DIP(t, lx), CARRY(t, lx), ease.inOut(u)), rot: 0 };
};

// ---------------------------------------------------------------- the whole film
export const LOOP_SWITCH = 810;
/** YOU without the loop switch (carried after 810 too) */
export const youMainAt = (t: number): YouState => {
  const glow = t < 7 ? 0 : 1;
  const base = { rot: 0, kneeGlow: glow, crampGlow: 0, trail: null as [number, number] | null };
  if (t < SNAP) return sprintAt(t);
  if (t < 20) {
    const x = snapX(t);
    const p = t < 9 ? mixX(P_TD, SNAP_LOAD(t), ease.out((t - 6) / 3)) : t < 13 ? mixX(SNAP_LOAD(t), SNAP_BEND(t), ease.inOut((t - 9) / 4)) : t < 15.5 ? mixX(SNAP_BEND(t), SNAP_PITCH(t), ease.inOut((t - 13) / 2.5)) : t < 17.5 ? mixX(SNAP_PITCH(t), DIVE, ease.inOut((t - 15.5) / 2)) : mixX(DIVE, IMPACT, ease.in((t - 17.5) / 2.5));
    return { ...base, kneeGlow: t < 7 ? 0 : 1, x, y: 0, pose: p };
  }
  if (t < 60) {
    // the slide: hips skid forward 20-40, curl up and grab the knee 36-50
    const hipW = t < 40 ? 420 + 180 * (1 - Math.pow(1 - (t - 20) / 20, 2.2)) : 600 + (760 + CLUTCH_HIP[0] * S - 600) * sm2(40, 56, t);
    const p = keys(t, [[20, C(IMPACT)], [24, C(SLIDE)], [34, C(SLIDE2)], [42, CLUTCH], [60, CLUTCH]]);
    const x = hipW - p.hip[0] * S;
    return { ...base, x, y: 0, pose: p };
  }
  if (t < 150) {
    const p = keys(t, [[60, CLUTCH], [70, CLUTCH], [78, PREP], [88, PUSH], [94, PUSH], [102, KNEEL], [106, KNEEL], [110, SAG], [116, KNEEL], [121, LUNGE], [127, SQUAT], [136, RISE], [141, WOBBLE], [149, STAND1], [150, STAND1]]);
    return { ...base, x: 760, y: 0, pose: p };
  }
  if (t < 306) { const h = hopAt(t); return { ...base, x: h.x, y: 0, pose: h.pose }; }
  if (t < FALL2) { const r = struggleAt(t); return { ...base, x: r.x, y: 0, pose: r.pose }; }
  const cramp = t >= FALL2 ? pulse(t, FALL2 + 2, 2, 7) : 0;
  if (t < 549) {
    const c = crawlAt(t);
    // drag trail: from where the knee first touched the track to the knee now
    const kneeNow = c.x + solveX(c.pose).kN[0] * S;
    return { ...base, crampGlow: Math.min(1, cramp + (t < 470 ? 0.25 * pulse(t, 452, 1, 4) : 0)), x: c.x, y: 0, pose: c.pose, trail: t < 442 ? null : [TRAIL_X0, Math.max(TRAIL_X0, kneeNow)] };
  }
  const trail = (x1: number): [number, number] => [TRAIL_X0, x1];
  if (t < ROLL_MID) {
    const r = t < ROLL0 ? lastAt(t) : rollAt(t);
    const st: YouState = { ...base, x: r.x, y: 0, pose: r.pose, flip: false, trail: null };
    st.trail = trail(Math.max(TRAIL_X0, youWorld(st, solveX(st.pose).kN)[0]));
    return st;
  }
  if (t < 650) {
    const r = rollAt(t);
    const st: YouState = { ...base, x: r.x, y: 0, pose: r.pose, flip: true, trail: null };
    st.trail = trail(TRAIL_END);
    return st;
  }
  const a = airAt(t);
  return { ...base, x: a.x, y: a.y, pose: a.pose, rot: a.rot, flip: true, trail: [TRAIL_X0, TRAIL_END] };
};
/** the loop runner: the same sprint as frame 0, shifted by the film length (frame 839 == frame -1) */
export const youLoopAt = (t: number): YouState => sprintAt(t - 840);
/** YOU for frame t (switches to the loop sprint at LOOP_SWITCH) */
export const youAt = (t: number): YouState => (t >= LOOP_SWITCH ? youLoopAt(t) : t < 0 ? sprintAt(t) : youMainAt(t));

// ---------------------------------------------------------------- world-space helpers
export const youWorld = (s: { x: number; y: number; rot?: number; flip?: boolean }, p: V, sc = S): V => {
  const r = (s.rot ?? 0) * D2R, c = Math.cos(r), sn = Math.sin(r);
  const px = p[0] * c - p[1] * sn, py = p[0] * sn + p[1] * c;
  return [s.x + (s.flip ? -1 : 1) * px * sc, s.y + py * sc];
};
export type WJ = Joints;
/** YOU's joints in WORLD units */
export const youJ = (t: number, st: YouState = youAt(t)): WJ => {
  const j = solveX(st.pose), o = {} as WJ;
  (Object.keys(j) as (keyof Joints)[]).forEach((k) => { o[k] = youWorld(st, j[k]); });
  return o;
};
export const youHead = (t: number): V => youJ(t).head;
/** the near (right) wrist = the hand that touches the line */
export const youHand = (t: number): V => youJ(t).wN;
/** the front edge of the near hand dot (what touches the line at 600) */
export const youFingertip = (t: number): V => { const j = youJ(t); const dx = j.wN[0] - j.eN[0], dy = j.wN[1] - j.eN[1], n = Math.hypot(dx, dy) || 1; return [j.wN[0] + (dx / n) * 9 * S, j.wN[1] + (dy / n) * 9 * S]; };
/** the hurt (right) knee */
export const youKnee = (t: number): V => youJ(t).kN;
/** the cramping (left) calf: middle of the far shin */
export const youCalf = (t: number): V => { const j = youJ(t); return [(j.kF[0] + j.aF[0]) / 2, (j.kF[1] + j.aF[1]) / 2]; };

// trail ends (computed once)
const TRAIL_X0 = (() => { const c = crawlAt(442); return c.x + solveX(c.pose).kN[0] * S; })();
const TRAIL_END = (() => { const r = lastAt(599); return r.x + solveX(r.pose).kN[0] * S; })();

// ---------------------------------------------------------------- event frames + effects (sound / HUD / fx)
export const EVENTS = {
  snap: SNAP, kneeCrack: 9, handsHit: 20, chestHit: 23, slideStop: 40, clutch: 42,
  nearFall1: 110, nearFall2: 141, standing: 149,
  hopImpacts: HOP_IMPACTS, grab: GRAB, shovedBack: 319, wrench: BREAK, stagger: 403, postHops: [403, 415, 425],
  cramp: FALL2 + 2, fallHands: 431, fallChest: 434, pulls: PULL_T.map((p) => p + PULL_REACH), headDrops: PULL_T.map((p) => p + PULL_REACH + PULL_PULL + 2),
  handCreep: [570, 580, 590], touch: TOUCH, roll: [ROLL0, ROLL1], armUp: 630, lift: [LIFT0, LIFT1],
  toss1: TOSS[0], toss2: TOSS[1], heldHigh: 780,
};
/** red flash at the knee 0..1 (the snap) — on top of kneeGlow */
export const snapFlash = (t: number) => (t < 8 ? 0 : Math.exp(-(t - 8) / 6) * (t < 9 ? (t - 8) : 1));
/** crack line visibility along the shin/knee (0..1) */
export const crackA = (t: number) => (t < 8.5 ? 0 : t < 30 ? 1 : Math.max(0, 1 - (t - 30) / 40) * 0.6 + 0.4 * Math.max(0, 1 - (t - 30) / 120));
/** sweat drops: launched on hop impacts / pulls (world positions + alpha), from the head */
export type Drop = { x: number; y: number; a: number; r: number };
export const sweatAt = (t: number): Drop[] => {
  const out: Drop[] = [];
  const src = [...HOP_IMPACTS, 319, 395, 403, 415, 425, ...EVENTS.pulls];
  src.forEach((s, i) => {
    const age = t - s;
    if (age < 0 || age > 14) return;
    const h = youHead(s);
    for (let k = 0; k < 3; k++) {
      const a = (-0.5 - k * 0.7 + (i % 3) * 0.3) * Math.PI / 2 - 0.4, v = 7 + k * 2.2 + (i % 2) * 2;
      out.push({ x: h[0] + Math.cos(a) * v * age * 1.2, y: h[1] - 20 + Math.sin(a) * v * age + 0.5 * 1.1 * age * age, a: Math.max(0, 1 - age / 14), r: 5 - k });
    }
  });
  return out;
};
