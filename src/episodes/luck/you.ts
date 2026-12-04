// THEY CALLED IT LUCK — YOU's motion (v4). One pure function of the frame, in the world units of tl.ts (wall face x = 0, rock
// to the LEFT, ground y = 0, y DOWN; the integrator mirrors the whole world on screen, nothing here changes for that).
//
// 0-57  on the GROUND at the foot, FACING THE ARCHERS (+x, flip = false): f0 already in a tucked jump (arrow #1 passes under his
//       feet, sticks at 8 at shin height), lands 17, DUCKS #2 (24, deep squat, chest to knees, hands over the head), LUNGES out
//       away from the wall for #3 (38), back by the wall standing tall looking up, JERKS HIS HEAD down/out for #4 (52).
// 57    turns to the wall (flip = true from here), looks up at the 4 shafts, 58-62 grabs #4 / #3, 61-64 steps onto #1, pushes up.
// 68-428 the climber (planner below) on #1..#29; graze 155; the dyno onto #15 (lands 216), one-armed, his free hand reaching
//       up recoils from the FIRE arrow #16 (231); #15 SNAPS at 240, he falls, catches #14 at 256, swings, feet find shafts.
// ~429-466 the top: hands on #28/#29, steps up onto #25/#26, stands pressed to the wall; 440-450 his hand slides up the bare
//       rock (the lip is still far), looks up; breathes, looks over at the big archer.
// 466-480 the burning final arrow comes at his head: freezes, DUCKS at 474-477 (head down/in), it embeds at 480 just above him.
// 481-484 both hands onto the final shaft (out from the wall, away from the burning head). 484-500 the GIANT SWING: body
//       extended, circling the grip (pendulum timing: slow over the top, fastest through the bottom), a tuck where it passes the
//       rock; 484 start (just wall-side of straight down) -> out -> over the top 490 -> wall side -> bottom 495 -> out -> top 500.
// 500   lets go near the top (inverted), flies over the lip rotating upright (tucked flip), 508 lands crouched on the summit.
// 512-516 crouches, grips the trophy handles; 516-524 stands and lifts it overhead; holds it overhead, 600-612 lowers to chest.
// t >= 700: pose HELD at 699.9 (the loop is a camera whip).
//
// HOW THE CLIMB WORKS. A planner runs once at module load and climbs the arrow ladder of tl.ts like a real climber:
//   reach (the lower hand goes to the highest LANDED shaft in reach, t >= world.landF(i) + reaction) -> grip -> pull (hip rises)
//   -> step (the lower foot goes up onto a landed shaft below him) -> push (he stands up on it) -> the other side ...
// Hands wrap the shaft axis at GRIP_D from the wall, feet stand on the shaft top at FOOT_D (the foot lies along the shaft).
// Every limb end is an IK TARGET in world space, so a held hand / planted foot is exactly on its shaft every frame.
// Rig: the kit's 2-bone IK figure (kit/hero) + knee / elbow hints (PoseX, solveX copied from lastplace/you.ts).
// youAt(t).x / .y is the figure ROOT (the point HIP_H * S under the hip); youJ(t) gives true world joints (+ toes).
import { D2R, V, clamp, ease, lerp, lerpV, noise1 } from "../../kit/core";
import { BONE, HIP_H, Joints, Pose, solvePose } from "../../kit/hero";
import { ARROW_ANG, ARROW_LEN, B, FINAL, GRAZE_F, S, SNAP_F, SNAP_I, SUMMIT_Y, TROPHY, YOU_TOP_F, arrowY, isFire } from "./tl";
import { Held, arrowLen, arrowPoint, landF } from "./world";

// ================================================================ rig (from lastplace/you.ts)
export type PoseX = Pose & { kN?: V; kF?: V; eN?: V; eF?: V };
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
const shOf = (hip: V, lean: number): V => [hip[0] + Math.sin(lean * D2R) * BONE.torso, hip[1] - Math.cos(lean * D2R) * BONE.torso];

/** a pose given in WORLD space: hip, torso lean (deg, + = toward the facing side), head tilt (+ = bowed, - = looking up),
 *  hand / foot targets (world), optional knee / elbow hints (world; default: knees toward the facing side, elbows away) */
export type WPose = { hip: V; lean: number; head: number; hN: V; hF: V; fN: V; fF: V; eN?: V; eF?: V; kN?: V; kF?: V };
export type FigState = { x: number; y: number; pose: PoseX; rot: number; flip: boolean; s: number };
/** perpendicular of a->b on the side whose x sign is `sx` (in world) */
const perpSide = (a: V, b: V, sx: number, len: number): V => {
  const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
  let px = -dy / n, py = dx / n;
  if (px * sx < 0 || (Math.abs(px) < 1e-6 && py > 0)) { px = -px; py = -py; }
  return [(a[0] + b[0]) / 2 + px * len, (a[1] + b[1]) / 2 + py * len];
};
/** perpendicular of a->b on the DOWN side (elbows hang below the shoulder-hand line); a vertical line -> the `sx` side */
const perpDown = (a: V, b: V, sx: number, len: number): V => {
  const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
  let px = -dy / n, py = dx / n;
  if (py < -0.05 || (Math.abs(py) <= 0.05 && px * sx < 0)) { px = -px; py = -py; }
  return [(a[0] + b[0]) / 2 + px * len, (a[1] + b[1]) / 2 + py * len];
};
export const fromWorld = (w: WPose, flip: boolean, s: number): FigState => {
  const sg = flip ? -1 : 1, x = w.hip[0], y = w.hip[1] + HIP_H * s;
  const L = (p: V): V => [((p[0] - x) / s) * sg, (p[1] - y) / s];
  const hip = L(w.hip), sh = shOf(hip, w.lean);
  const shW: V = [x + sg * sh[0] * s, y + sh[1] * s];
  const fwd = -sg; // world x sign of the facing side is sg; knees go to the facing side, elbows to the back side
  const kN = w.kN ?? perpSide(w.hip, w.fN, sg, 120 * s), kF = w.kF ?? perpSide(w.hip, w.fF, sg, 120 * s);
  const eN = w.eN ?? perpDown(shW, w.hN, fwd, 120 * s), eF = w.eF ?? perpDown(shW, w.hF, fwd, 120 * s);
  const hN = L(w.hN), hF = L(w.hF);
  return {
    x, y, rot: 0, flip, s,
    pose: { hip, lean: w.lean, head: w.head, hN: [hN[0] - sh[0], hN[1] - sh[1]], hF: [hF[0] - sh[0], hF[1] - sh[1]], fN: L(w.fN), fF: L(w.fF), kN: L(kN), kF: L(kF), eN: L(eN), eF: L(eF) },
  };
};
export const toWorld = (st: { x: number; y: number; flip?: boolean; s: number }, p: V): V => [st.x + (st.flip ? -1 : 1) * p[0] * st.s, st.y + p[1] * st.s];
/** world joints + toe points of a figure state */
export type JW = Joints & { tN: V; tF: V };
export const jointsOf = (st: FigState, toes?: (j: Joints) => { tN: V; tF: V }): JW => {
  const l = solveX(st.pose), m = (p: V) => toWorld(st, p);
  const j: Joints = { hip: m(l.hip), sh: m(l.sh), neck: m(l.neck), head: m(l.head), eN: m(l.eN), wN: m(l.wN), eF: m(l.eF), wF: m(l.wF), kN: m(l.kN), aN: m(l.aN), kF: m(l.kF), aF: m(l.aF) };
  const sg = st.flip ? -1 : 1, d = 24 * st.s;
  const t = toes ? toes(j) : { tN: [j.aN[0] + sg * d, j.aN[1] + 3 * st.s] as V, tF: [j.aF[0] + sg * d, j.aF[1] + 3 * st.s] as V };
  return { ...j, ...t };
};

// ================================================================ climbing geometry
const CA = Math.cos(ARROW_ANG), SA = Math.sin(ARROW_ANG);
/** point at distance d along arrow i's shaft from the wall */
export const shaftPt = (i: number, d: number): V => [d * CA, arrowY(i) - d * SA];
export const GRIP_D = 0.42 * ARROW_LEN, FOOT_D = 0.66 * ARROW_LEN, FOOT_LIFT = 9;
/** a hand wraps the shaft here (the hand dot centre is ON the shaft axis) */
export const gripPt = (i: number, d = GRIP_D): V => shaftPt(i, d);
/** a foot stands on the shaft: the ankle here, the toe TOE_L further toward the wall along the shaft */
const NUP: V = [-SA, -CA]; // the shaft's upward normal
export const footPt = (i: number, d = FOOT_D): V => { const p = shaftPt(i, d); return [p[0] + NUP[0] * FOOT_LIFT, p[1] + NUP[1] * FOOT_LIFT]; };
const TOE_L = 24 * S;
const H_W = HIP_H * S; // standing hip height, world
const ARM = (BONE.uArm + BONE.fArm) * S, LEG = (BONE.thigh + BONE.shin) * S, TORSO = BONE.torso * S;
const REACT = 2; // frames between an arrow landing and his hand starting for it
/** the final arrow (as the world draws it): length, and where his two hands hold it (distance from the wall) */
export const FINAL_LEN = arrowLen(FINAL);
/** out on the shaft, clear of the flame that rises from the wall junction (world: 90-130) */
export const FINAL_GRIP_D = 116;
const FG_D = { hN: FINAL_GRIP_D - 14, hF: FINAL_GRIP_D + 14 };
/** facing: +x (toward the archers) on the ground until TURN_F, then the wall (-x) */
export const TURN_F = 57;
const flipAt = (t: number) => t >= TURN_F;

// ================================================================ tracks
type Limb = "hN" | "hF" | "fN" | "fF";
/** a hold: an arrow index (a > 0) or rock / ground / air (a = 0), and the world point of the limb end */
type Hold = { a: number; p: V };
type Seg = { t0: number; t1: number; to: Hold; at: (t: number) => V };
type BKey = { t: number; hip: V; lean: number; head: number };
export type YouEvent = { f: number; kind: string; limb?: Limb; arrow?: number };
const TR: Record<Limb, Seg[]> = { hN: [], hF: [], fN: [], fF: [] };
const G0: [V, V] = [[112, -14], [150, -14]];
const INIT: Record<Limb, Hold> = { hN: { a: 0, p: [200, -300] }, hF: { a: 0, p: [100, -300] }, fN: { a: 0, p: G0[0] }, fF: { a: 0, p: G0[1] } };
const BK: BKey[] = [];
export const YOU_EVENTS: YouEvent[] = [];
const ev = (f: number, kind: string, limb?: Limb, arrow?: number) => YOU_EVENTS.push({ f: Math.round(f), kind, limb, arrow });

const holdAt = (l: Limb, t: number): Hold => { const s = TR[l]; let h = INIT[l]; for (const g of s) { if (g.t0 <= t) h = g.to; else break; } return h; };
/** a move along an arc: eased, bulging `out` px away from the wall (+x) and `up` px upward at mid-move */
const arcMove = (from: V, to: V, t0: number, t1: number, out: number, up = 0, e: (u: number) => number = ease.inOut) => (t: number): V => {
  const u = clamp((t - t0) / (t1 - t0)), k = e(u), b = Math.sin(Math.PI * u);
  return [lerp(from[0], to[0], k) + out * b, lerp(from[1], to[1], k) - up * b];
};
const addSeg = (l: Limb, t0: number, t1: number, to: Hold, at?: (t: number) => V, out = 40, up = 0) => {
  const from = holdAt(l, t0).p;
  TR[l].push({ t0, t1, to, at: at ?? arcMove(from, to.p, t0, t1, out, up) });
  TR[l].sort((a, b) => a.t0 - b.t0);
};
const key = (t: number, hip: V, lean: number, head: number) => { BK.push({ t, hip: [hip[0], hip[1]], lean, head }); BK.sort((a, b) => a.t - b.t); };
const lastKey = () => BK[BK.length - 1];

// ---------------------------------------------------------------- the planner
/** in the wall and usable at t (the snapped shaft is gone after SNAP_F) */
const landed = (i: number, t: number) => i >= 1 && i < FINAL && t >= landF(i) && !(i === SNAP_I && t >= SNAP_F);
/** shoulder (world) of a climbing body (facing the wall) */
const shW = (hip: V, lean: number): V => [hip[0] - Math.sin(lean * D2R) * TORSO, hip[1] - Math.cos(lean * D2R) * TORSO];
const LEAN = 11;
/** a hip x that keeps both knees out of the rock (knees bend toward the wall) */
const hipXFor = (hipY: number, fN: V, fF: V): number => {
  let x = 150;
  for (let it = 0; it < 6; it++) {
    let worst = 99;
    for (const f of [fN, fF]) {
      const hip: V = [x, hipY];
      const k = ikPick(hip, f, BONE.thigh * S, BONE.shin * S, perpSide(hip, f, -1, 120 * S)).mid;
      worst = Math.min(worst, k[0] - Math.max(16, f[0] - 40)); // the shin may slope in toward the wall, not fold under
    }
    if (worst >= 0) break;
    x += -worst;
  }
  return Math.min(x, 250);
};
const holdsAt = (t: number): Record<Limb, Hold> => ({ hN: holdAt("hN", t), hF: holdAt("hF", t), fN: holdAt("fN", t), fF: holdAt("fF", t) });

type Plan = { t: number; hip: V };
/** run the greedy climber from time t (body at hip) until tEnd. Returns the final time + hip. */
const climb = (t: number, hip: V, tEnd: number, tempo: (t: number) => number, maxArrow = FINAL - 1, block: [number, number][] = [], lift0: Partial<Record<Limb, number>> = {}): Plan => {
  const blocked = (a: number, b: number) => block.find(([x, y]) => b > x && a < y);
  const lift: Partial<Record<Limb, number>> = { ...lift0 }; // feet that came off the shaft during a push (lift frame)
  while (t < tEnd) {
    const bl = blocked(t, t + 1);
    if (bl) { t = bl[1]; continue; }
    const D = Math.round(18 * tempo(t));
    if (t + D > tEnd) break;
    const H = holdsAt(t);
    const hHi = Math.min(H.hN.p[1], H.hF.p[1]);
    const lowHand: Limb = H.hN.p[1] >= H.hF.p[1] ? "hN" : "hF", oH: Limb = lowHand === "hN" ? "hF" : "hN";
    const tR = t + Math.round(0.44 * D);
    const findTgt = (py: number) => {
      const shM = shW([hip[0], py], LEAN);
      for (let i = Math.min(maxArrow, FINAL - 1); i >= 1; i--) {
        if (!landed(i, tR - REACT)) continue;
        const g = gripPt(i);
        if (Math.hypot(g[0] - shM[0], g[1] - shM[1]) > ARM * 0.86) continue;
        if ((H[oH].a ? g[1] > H[oH].p[1] - 25 : g[1] > H[lowHand].p[1] - 25) || i === H[oH].a) continue;
        if (g[1] > H[lowHand].p[1] - 50) break;
        return i;
      }
      return 0;
    };
    const canReach = findTgt(Math.max(hHi + 150, hip[1] - 170)) > 0;
    const pushTop = Math.max(hHi + (canReach ? 150 : 262), hip[1] - 170);
    // ---- 1. STEP: the low foot up onto a shaft about knee height
    const lowFoot: Limb = H.fN.p[1] >= H.fF.p[1] ? "fN" : "fF", oF: Limb = lowFoot === "fN" ? "fF" : "fN";
    let ft = 0;
    // normal step: never under the chin, no higher than the push needs; if that finds nothing (a gap, e.g. the snapped shaft),
    // a HIGH step (knee to the chest)
    for (const [minUnder, minPush] of [[112, 205], [62, 150]]) {
      for (let i = Math.min(maxArrow, FINAL - 1); i >= 1; i--) {
        if (!landed(i, t - REACT)) continue;
        const f = footPt(i);
        if (f[1] < Math.max(hip[1] + minUnder, pushTop + minPush)) continue;
        if (f[1] > H[lowFoot].p[1] - 40) break;
        if (i === H[oF].a || Math.abs(f[1] - H[oF].p[1]) < 30) continue;
        ft = i; break;
      }
      if (ft) break;
    }
    const fNew = ft ? footPt(ft) : H[lowFoot].p;
    const fHi = Math.min(fNew[1], H[oF].p[1]);
    // ---- 2. PUSH: stand up on it
    let pushY = clamp(Math.max(hHi + 150, fHi - 250), hip[1] - 170, hip[1]);
    // ---- 3. REACH from the risen shoulder: the low hand to the highest landed shaft in reach, above the other hand
    const tgt = findTgt(pushY);
    if (!tgt) pushY = clamp(Math.max(hHi + 262, fHi - 250), hip[1] - 170, hip[1]);
    const gain = hip[1] - pushY;
    if (!tgt && (!ft || gain < 40)) {
      if (ft && lift[lowFoot] !== undefined && !blocked(t, t + 6)) {
        addSeg(lowFoot, lift[lowFoot]!, t + 6, { a: ft, p: fNew }, undefined, 48, 8);
        ev(lift[lowFoot]!, "lift", lowFoot); ev(t + 6, "step", lowFoot, ft);
        delete lift[lowFoot];
        if (lastKey().t < t) key(t, hip, LEAN, -10);
        key(t + 9, [hip[0], Math.min(hip[1], pushY)], LEAN, -12);
        t += 9;
        continue;
      }
      t += 1; continue;
    }
    if (blocked(t, t + D + 1)) { t = blocked(t, t + D + 1)![1]; continue; }
    if (lastKey().t < t) key(t, hip, LEAN, -10);
    const tS = t + Math.round(0.35 * D);
    if (ft) {
      const t0 = lift[lowFoot] ?? t;
      addSeg(lowFoot, t0, tS, { a: ft, p: fNew }, undefined, 48, 8);
      delete lift[lowFoot];
      ev(t0, "lift", lowFoot); ev(tS, "step", lowFoot, ft);
    }
    const tP = t + Math.round(0.68 * D);
    const hipM: V = [hipXFor(pushY, ft && lowFoot === "fN" ? fNew : H.fN.p, ft && lowFoot === "fF" ? fNew : H.fF.p), pushY];
    key(tS - 1, [hip[0] + 6, hip[1] + 4], LEAN + 3, -6); // sinks onto the new foot
    key(tP, hipM, LEAN, -24);
    ev(tS, "push");
    if (Math.hypot(H[oF].p[0] - hipM[0], H[oF].p[1] - hipM[1]) > LEG * 0.93) { lift[oF] = tP - 2; }
    let hipE = hipM;
    if (tgt) {
      const g = gripPt(tgt);
      const tG = t + Math.round(0.84 * D);
      addSeg(lowHand, tR, tG, { a: tgt, p: g }, undefined, 34, 12);
      ev(tR, "reach", lowHand, tgt); ev(tG, "grab", lowHand, tgt);
      // ---- 4. PULL
      const pullY = clamp(Math.max(g[1] + 175, fHi - 255), pushY - 34, pushY);
      hipE = [hipM[0] - 4, pullY];
      key(t + D, hipE, LEAN, -14);
      ev(tG, "pull", lowHand, tgt);
    }
    hip = hipE;
    t = t + D;
  }
  // feet still hanging at the end are put back on a shaft
  for (const l of Object.keys(lift) as Limb[]) {
    const H = holdsAt(t), o: Limb = l === "fN" ? "fF" : "fN";
    let best = 0;
    for (let i = 1; i < FINAL; i++) { if (!landed(i, t)) continue; const f = footPt(i); if (f[1] >= hip[1] + 120 && Math.hypot(f[0] - hip[0], f[1] - hip[1]) < LEG * 0.92 && i !== H[o].a) best = i; }
    if (best) { addSeg(l, lift[l]!, t + 4, { a: best, p: footPt(best) }, undefined, 48, 8); ev(t + 4, "step", l, best); }
  }
  return { t, hip };
};

// ================================================================ the opening (facing +x, on the ground)
/** shoulder of a body facing sg (+1 = +x) */
const shF = (hip: V, lean: number, sg: number): V => [hip[0] + sg * Math.sin(lean * D2R) * TORSO, hip[1] - Math.cos(lean * D2R) * TORSO];
// the jump: takeoff at -5 (hip -250, legs straight), peak at 6 (hip ~-450), touch-down 17
const jumpY = (t: number) => -250 - 36.4 * (t + 5) + 1.65 * (t + 5) * (t + 5);
type OKey = [number, V, V]; // t, near hand, far hand (offsets from the shoulder, x toward the facing side)
const OPEN_HANDS: OKey[] = [
  [0, [30, -175], [-6, -165]],   // arms flung up with the jump
  [6, [96, -60], [-84, -40]],    // out for balance at the peak, looking down at the shaft passing under him
  [13, [80, 20], [-60, 30]],
  [17, [112, 64], [74, 84]],     // landing: hands forward
  [21, [70, 40], [40, 60]],
  [24, [58, -78], [30, -88]],    // the duck: hands over the back of the head
  [28, [56, -70], [28, -80]],
  [33, [70, 110], [-30, 130]],
  [37, [118, 76], [-118, 30]],   // the lunge: front arm forward, back arm out behind
  [41, [110, 80], [-110, 40]],
  [46, [36, 150], [-24, 156]],
  [49, [44, 140], [-30, 150]],
  [51, [70, -52], [52, -36]],    // the head jerk: hands up at the head
  [54, [64, -40], [40, -30]],
  [57, [34, 150], [-20, 156]],
];
const okeyAt = (t: number): [V, V] => {
  const K = OPEN_HANDS;
  if (t <= K[0][0]) return [K[0][1], K[0][2]];
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) {
    const a = K[i - 1], b = K[i], k = ease.inOut((t - a[0]) / (b[0] - a[0]));
    return [lerpV(a[1], b[1], k), lerpV(a[2], b[2], k)];
  }
  const z = K[K.length - 1]; return [z[1], z[2]];
};
const openHand = (l: "hN" | "hF", t: number): V => {
  const b = bodyAt(t), sg = flipAt(t) ? -1 : 1, sh = shF(b.hip, b.lean, sg), o = okeyAt(t)[l === "hN" ? 0 : 1];
  return [sh[0] + sg * o[0], sh[1] + o[1]];
};
/** feet in the jump (relative to the hip, x toward the facing side) */
const jumpFoot = (l: "fN" | "fF", t: number): V => {
  const b = bodyAt(t), o = l === "fN" ? 0 : 1;
  const tuck = ease.inOut(clamp(t / 4)) * (1 - ease.inOut(clamp((t - 11) / 5)));
  const rel: V = lerpV([o ? 10 : -6, 236], [o ? 46 : 30, 136], tuck);
  const p: V = [b.hip[0] + rel[0], b.hip[1] + rel[1]];
  const land = G0[o];
  return t >= 14 ? lerpV(p, land, ease.in(clamp((t - 14) / 3))) : p;
};

// ================================================================ choreography (module load)
/** the fire arrow he pulls his hand away from: one that lands while he hangs one-armed from SNAP_I before it snaps */
export const SNAP_HOLD = (() => { if (landF(SNAP_I) <= SNAP_F - 2) return SNAP_I; let i = SNAP_I; while (i > 1 && landF(i) > SNAP_F - 4) i--; return i; })();
export const FIRE_DODGE_I = (() => { for (let i = SNAP_HOLD + 1; i < FINAL; i++) if (isFire(i) && landF(i) > landF(SNAP_HOLD) + 8 && landF(i) < SNAP_F - 3) return i; for (let i = 1; i < FINAL; i++) if (isFire(i) && landF(i) >= B.fire[0]) return i; return 0; })();
export const DODGE_F = landF(FIRE_DODGE_I);
export const CATCH_F = B.regrab;
const tempoOf = (t: number) => (t < 150 ? 1 : t < 280 ? 0.88 : lerp(0.88, 0.62, ease.inOut(clamp((t - 280) / 30))));
export let SNAP_CATCH_I = 0;
export let TOP_HANDS: [number, number] = [0, 0];
/** where the hands hold the final arrow (world, unbent) */
export const FINAL_GRIP: [V, V] = [shaftPt(FINAL, FG_D.hN), shaftPt(FINAL, FG_D.hF)];
const FG: V = shaftPt(FINAL, FINAL_GRIP_D);
// the top + the finale beats
const STEP_UP: [number, number] = [429, 438], RUB: [number, number] = [440, 451], DUCK: [number, number] = [474, 477];
const GRAB_F: [number, number] = [B.finalHit + 1, 484], SWING: [number, number] = [B.swing[0], B.swing[1]], LAND_F = YOU_TOP_F;
export const RELEASE_F = SWING[1];
const SUMMIT_FEET: [V, V] = [[-84, SUMMIT_Y - 14], [-146, SUMMIT_Y - 14]];
/** the trophy handles (a fraction of TROPHY.h above its base): where both hands hold it */
export const TROPHY_GRIP = 0.55;
const T_GRAB = 516, T_LIFT = B.trophy[1], T_CHEST: [number, number] = [600, 614];
let HIP_STAND: V = [150, -2755];
let HIP_DUCK: V = [155, -2690];
let HIP_REACH: V = [150, -2745];

(() => {
  // ---- 0-17 the jump: ballistic hip (keys every frame), lean a little forward, eyes down on the arrow passing under his feet
  for (let t = 0; t <= 17; t++) key(t, [lerp(126, 138, t / 17), Math.min(-252, jumpY(t))], 8 + 6 * Math.sin((t / 17) * Math.PI), 6 + 22 * Math.sin(clamp((t - 2) / 10) * Math.PI));
  ev(0, "jump (airborne)"); ev(8, "arrow #1 under his feet"); ev(17, "land");
  // ---- 17-24 lands into a squat, starts to rise, sees #2, DUCKS deep (chest to knees, facing the arrows)
  key(20, [142, -180], 24, 12);
  key(22, [146, -196], 20, -6);
  key(24.5, [150, -108], 54, 30);
  key(28, [152, -112], 52, 28);
  ev(22, "duck", undefined, 2);
  // ---- 28-38 up, then the LUNGE out away from the wall (front foot far out, torso forward, low): #3 sticks at chest height
  key(32, [168, -246], 12, -8);
  key(36.5, [214, -194], 36, 8);
  key(40, [212, -198], 34, 6);
  ev(33, "lunge", undefined, 3); ev(36, "lunge-plant", "fN");
  // ---- 40-50 back to the wall, stands tall on his toes looking up at the next one; the HEAD JERK (down + out) for #4
  key(46, [96, -270], -6, -26);
  key(49, [92, -284], -9, -34);
  key(51, [112, -244], 20, 32);
  key(54, [114, -248], 16, 26);
  ev(49.5, "head-jerk", undefined, 4);
  // ---- 54-57 looks up at the shaft just above him; 57 turns to the wall
  key(56, [112, -262], 0, -20);
  ev(TURN_F, "turn-to-wall");
  key(TURN_F, [126, -266], 4, -24);
  // feet on the ground: the jump, the landing, the lunge step out and back, then by the wall
  addSeg("fN", 0, 17, { a: 0, p: G0[0] }, (t) => jumpFoot("fN", t));
  addSeg("fF", 0, 17, { a: 0, p: G0[1] }, (t) => jumpFoot("fF", t));
  addSeg("fN", 32, 36, { a: 0, p: [336, -14] }, undefined, 0, 34);
  addSeg("fN", 41, 45, { a: 0, p: [104, -14] }, undefined, 0, 26);
  addSeg("fF", 42, 46, { a: 0, p: [70, -14] }, undefined, 0, 18);
  ev(36, "step", "fN"); ev(45, "step", "fN"); ev(46, "step", "fF");
  // the turn: feet swap round under him
  addSeg("fF", 55, 58, { a: 0, p: [150, -14] }, undefined, 0, 14);
  addSeg("fN", 56, 59, { a: 0, p: [110, -14] }, undefined, 0, 14);
  // hands: free (openHand) until they go for #4 and #3
  addSeg("hN", -60, 59, { a: 0, p: [0, 0] }, (t) => openHand("hN", t));
  addSeg("hF", -60, 57.5, { a: 0, p: [0, 0] }, (t) => openHand("hF", t));
  addSeg("hF", 57.5, 61, { a: 4, p: gripPt(4) }, ((t0) => (t: number) => lerpV(openHand("hF", t0), gripPt(4), ease.inOut((t - t0) / 3.5)))(57.5));
  addSeg("hN", 59, 62.5, { a: 3, p: gripPt(3) }, ((t0) => (t: number) => lerpV(openHand("hN", t0), gripPt(3), ease.inOut((t - t0) / 3.5)))(59));
  ev(61, "grab", "hF", 4); ev(62.5, "grab", "hN", 3);
  key(60, [132, -268], 8, -30);
  // ---- steps onto #1 and pushes up
  addSeg("fN", 61, 64.5, { a: 1, p: footPt(1) }, undefined, 30, 40);
  ev(61, "lift", "fN"); ev(64.5, "step", "fN", 1);
  key(64, [140, -252], 12, -12);
  const hip68: V = [hipXFor(-392, footPt(1), [150, -14]), -392];
  key(68, hip68, LEAN, -24);
  ev(65, "push");
  // ---- 68-428 the climb
  let p = climb(68, hip68, GRAZE_F - 1, tempoOf, FINAL - 1, [], { fF: 66 });
  // ---- the graze at 155: no moves for a beat, he hugs the wall (overlay)
  ev(GRAZE_F, "graze");
  p = climb(GRAZE_F + 10, p.hip, landF(SNAP_HOLD) - 8, tempoOf, SNAP_HOLD - 1);
  // ---- the SNAP. A dyno: he sinks, explodes upward off both feet, the low hand lunges for the shaft that slams in at landF,
  //      catches it (whole weight on it), the other hand lets go and reaches up - and RECOILS from the fire arrow landing there
  //      (FIRE_DODGE_I) - and at SNAP_F the shaft breaks: free fall, catch.
  {
    const lf = landF(SNAP_HOLD), tC = lf + 1, t0 = tC - 7, H = holdsAt(t0);
    const X: Limb = H.hN.p[1] >= H.hF.p[1] ? "hN" : "hF", Y: Limb = X === "hN" ? "hF" : "hN";
    if (lastKey().t < t0 - 3) key(t0 - 3, p.hip, LEAN, -14);
    key(t0, [p.hip[0] + 8, p.hip[1] + 22], LEAN + 6, -30);
    ev(t0, "load");
    const gX = gripPt(SNAP_HOLD);
    addSeg(X, t0 + 1, tC, { a: SNAP_HOLD, p: gX }, undefined, 26, 14);
    ev(t0 + 1, "lunge", X, SNAP_HOLD); ev(tC, "grab", X, SNAP_HOLD);
    const hipTop: V = [150, gX[1] + TORSO + ARM * 0.6];
    key(tC, [148, gX[1] + TORSO + ARM * 0.86], 6, -34);
    key(SNAP_F, hipTop, 4, -30);
    const HF = holdsAt(t0 + 2);
    for (const f of ["fN", "fF"] as Limb[]) addSeg(f, t0 + 3, SNAP_F, { a: 0, p: [0, 0] }, ((from: V) => (t: number): V => {
      const bb = bodyAt(t), u = clamp((t - t0 - 3) / 4);
      return lerpV(from, [bb.hip[0] + 70, bb.hip[1] + 225], ease.inOut(u));
    })(HF[f].p));
    ev(t0 + 3, "feet-off");
    // the free hand: up toward the next shaft ... the fire arrow slams in there: yanked back, hovers by the chest
    const shTop = shW(hipTop, 4);
    const upPt: V = [shTop[0] - 26, shTop[1] - ARM * 0.88];
    const df = DODGE_F;
    const yFree = (t: number): V => {
      const bb = bodyAt(t), s2 = shW(bb.hip, bb.lean);
      const reach = ease.inOut(clamp((t - tC) / 6));
      const up: V = lerpV([s2[0] + 30, s2[1] + 60], upPt, reach);
      const back: V = [s2[0] + 92 + tremble(t, 3, 7), s2[1] + 26 + tremble(t, 3, 8)];
      return lerpV(up, back, ease.out(clamp((t - df + 4) / 3)));
    };
    addSeg(Y, tC, SNAP_F, { a: 0, p: [0, 0] }, yFree);
    ev(tC, "release", Y); ev(tC, "pull-hard", X, SNAP_HOLD);
    ev(df - 3, "dodge-fire (hand yanked back, head away)", Y, FIRE_DODGE_I);
    // the break + free fall
    ev(SNAP_F, "snap", X, SNAP_HOLD);
    const fallT = CATCH_F - SNAP_F, hip240 = hipTop;
    let ci = 0, best = 1e9;
    for (let i = 1; i < SNAP_HOLD; i++) {
      if (!landed(i, CATCH_F - 1)) continue;
      const want = hip240[1] + 120 - TORSO * Math.cos(4 * D2R) - ARM * 0.96;
      const d = Math.abs(gripPt(i)[1] - want);
      if (d < best) { best = d; ci = i; }
    }
    SNAP_CATCH_I = ci;
    const gC = gripPt(ci);
    const hipC: V = [hipTop[0] + 6, gC[1] + TORSO * Math.cos(4 * D2R) + ARM * 0.965];
    const drop = hipC[1] - hip240[1];
    for (let k = 1; k <= fallT; k += 2) {
      const u = k / fallT;
      key(SNAP_F + k, [lerp(hip240[0], hipC[0] + 10, u) + 10 * Math.sin(u * Math.PI), hip240[1] + drop * u * u], 4 - 8 * Math.sin(u * Math.PI), -30 + 18 * Math.sin(u * Math.PI));
    }
    key(CATCH_F, hipC, 2, -30);
    ev(SNAP_F + 1, "fall");
    // flailing arms: the catching hand windmills up for the catch, the other lets go of the broken piece and flails
    const catchL: Limb = Y; // the free hand (already off) catches
    const flailY = (t: number): V => {
      const u = clamp((t - SNAP_F) / fallT), bb = bodyAt(t), s2 = shW(bb.hip, bb.lean);
      const wave: V = [s2[0] + 40 * Math.sin(u * 9) + 30, s2[1] - ARM * 0.8 + 30 * Math.cos(u * 11)];
      const st = lerpV(yFree(SNAP_F), wave, ease.inOut(clamp(u / 0.25)));
      return lerpV(st, gC, ease.in(clamp((u - 0.55) / 0.45)));
    };
    addSeg(catchL, SNAP_F, CATCH_F, { a: ci, p: gC }, flailY);
    const flailX = (t: number): V => {
      const u = clamp((t - SNAP_F) / 30), bb = bodyAt(t), s2 = shW(bb.hip, bb.lean);
      return [s2[0] + 120 + 60 * Math.sin(u * 13 + 1), s2[1] - 40 + 70 * Math.cos(u * 10)];
    };
    ev(CATCH_F, "catch", catchL, ci);
    const kickF = (ph: number) => (t: number): V => { const bb = bodyAt(t); const a = (t - SNAP_F) * 0.55 + ph; return [bb.hip[0] + 90 + 50 * Math.cos(a), bb.hip[1] + 210 + 45 * Math.sin(a)]; };
    const tF1 = CATCH_F + 8, tF2 = CATCH_F + 13, tX = CATCH_F + 16;
    const nearest = (y: number, not = 0) => { let b2 = 0, bd = 1e9; for (let i = 1; i < ci; i++) { if (i === not) continue; const d = Math.abs(footPt(i)[1] - y); if (d < bd) { bd = d; b2 = i; } } return b2; };
    const fi1 = nearest(hipC[1] + 135), fi2 = nearest(hipC[1] + 215, fi1);
    addSeg("fN", SNAP_F, tF1, { a: fi1, p: footPt(fi1) }, (t) => (t < tF1 - 5 ? kickF(0)(t) : lerpV(kickF(0)(tF1 - 5), footPt(fi1), ease.inOut((t - tF1 + 5) / 5))));
    addSeg("fF", SNAP_F, tF2, { a: fi2, p: footPt(fi2) }, (t) => (t < tF2 - 5 ? kickF(2.4)(t) : lerpV(kickF(2.4)(tF2 - 5), footPt(fi2), ease.inOut((t - tF2 + 5) / 5))));
    ev(tF1, "step", "fN", fi1); ev(tF2, "step", "fF", fi2);
    const xi = ci - 1;
    addSeg(X, SNAP_F, tX, { a: xi, p: gripPt(xi) }, (t) => (t < tX - 6 ? flailX(t) : lerpV(flailX(tX - 6), gripPt(xi), ease.inOut((t - tX + 6) / 6))));
    ev(tX, "grab", X, xi);
    for (let k = 2; k <= 18; k += 2) {
      const sw = 22 * Math.exp(-k / 8) * Math.sin((k / 17) * 2 * Math.PI + Math.PI / 2);
      key(CATCH_F + k, [hipC[0] + sw - 4 * Math.min(1, k / 10), hipC[1] - Math.min(1, k / 18) * 30], 2 + sw * 0.25 + Math.min(1, k / 14) * (LEAN - 2), -22 + k * 0.5);
    }
    ev(CATCH_F + 1, "swing");
    const H3 = holdsAt(CATCH_F + 20);
    // stands up on the higher foot (so the next step / reach is open): hip ~245 over it, hands still in reach
    const hy = Math.max(Math.min(H3.fN.p[1], H3.fF.p[1]) - 245, Math.min(H3.hN.p[1], H3.hF.p[1]) + 150);
    const hipR: V = [hipXFor(hy, H3.fN.p, H3.fF.p), hy];
    key(CATCH_F + 24, hipR, LEAN, -14);
    p = { t: CATCH_F + 24, hip: hipR };
  }
  // ---- 280-428: the rain. Faster, shorter cycles.
  p = climb(p.t, p.hip, STEP_UP[0] - 4, tempoOf, FINAL - 1);
  // ---- the last moves: hands to #29 / #28
  {
    let t = Math.max(p.t, landF(FINAL - 1) + REACT);
    const top = FINAL - 1;
    const H = holdsAt(t);
    const lo: Limb = H.hN.p[1] >= H.hF.p[1] ? "hN" : "hF", hi: Limb = lo === "hN" ? "hF" : "hN";
    if (H[hi].a !== top && H[lo].a !== top) {
      if (lastKey().t < t) key(t, p.hip, LEAN, -12);
      addSeg(lo, t, t + 6, { a: top, p: gripPt(top) }, undefined, 30, 8);
      key(t + 6, [p.hip[0], Math.max(p.hip[1] - 70, gripPt(top)[1] + 290)], LEAN - 2, -28);
      ev(t, "reach", lo, top); ev(t + 6, "grab", lo, top);
      t += 6;
    }
    const H2 = holdsAt(t), lo2: Limb = H2.hN.a === top ? "hF" : "hN";
    if (H2[lo2].a < top - 1) {
      addSeg(lo2, t, t + 6, { a: top - 1, p: gripPt(top - 1) }, undefined, 30, 8);
      ev(t, "reach", lo2, top - 1); ev(t + 6, "grab", lo2, top - 1);
      t += 6;
    }
    TOP_HANDS = [holdsAt(t + 1).hN.a, holdsAt(t + 1).hF.a];
    if (lastKey().t < t) key(t, bodyAt(t).hip, LEAN, -20);
    // ---- 429-438: steps up onto #25 / #26 and stands, pressed to the wall, hands on the top shafts at his belly
    const t1 = Math.max(t + 1, STEP_UP[0]);
    const Hs = holdsAt(t1);
    const lowF: Limb = Hs.fN.p[1] >= Hs.fF.p[1] ? "fN" : "fF", hiF: Limb = lowF === "fN" ? "fF" : "fN";
    const aHi = top - 4, aLo = top - 4; // both feet on #25, side by side (in depth)
    if (lastKey().t < t1) key(t1, bodyAt(t1).hip, LEAN, -16);
    addSeg(lowF, t1, t1 + 5, { a: aHi, p: footPt(aHi) }, undefined, 48, 10);
    ev(t1, "lift", lowF); ev(t1 + 5, "step", lowF, aHi);
    key(t1 + 4, [bodyAt(t1).hip[0] + 6, bodyAt(t1).hip[1] + 6], LEAN + 3, -8);
    const midY = Math.max(footPt(aHi)[1] - LEG * 0.86, bodyAt(t1).hip[1] - 120);
    key(t1 + 7, [hipXFor(midY, footPt(aHi), holdsAt(t1).fN.p), midY], LEAN, -18);
    const t2 = t1 + 6;
    if (Hs[hiF].a !== aLo) {
      addSeg(hiF, t2, Math.min(STEP_UP[1], t2 + 5), { a: aLo, p: footPt(aLo) }, undefined, 48, 10);
      ev(t2, "lift", hiF); ev(Math.min(STEP_UP[1], t2 + 5), "step", hiF, aLo);
    }
    const fA = footPt(aHi), fB = footPt(aLo);
    const hipY = fB[1] - LEG * 0.97;
    HIP_STAND = [Math.max(hipXFor(hipY, fA, fB), 158), hipY];
    key(STEP_UP[1] + 2, HIP_STAND, 8, -30);
    ev(STEP_UP[1] + 2, "stands on the top rungs");
    // ---- 440-451: the near-side hand leaves #29, slides up the bare rock (nothing), comes back
    const handUp: Limb = holdsAt(RUB[0]).hN.a === top ? "hN" : "hF";
    const shS = shW(HIP_STAND, 6);
    const rock0: V = [8, shS[1] - Math.sqrt(Math.max(0, (ARM * 0.97) ** 2 - (shS[0] - 8) ** 2))];
    const rub = (t: number): V => {
      const u = clamp((t - RUB[0]) / (RUB[1] - RUB[0]));
      const up = ease.inOut(clamp(u / 0.35)), down = ease.inOut(clamp((u - 0.72) / 0.28));
      const pat = u > 0.35 && u < 0.72 ? 10 * Math.sin((u - 0.35) * 40) : 0;
      const top0 = gripPt(top);
      const onRock: V = [rock0[0], rock0[1] + pat];
      return lerpV(lerpV(top0, onRock, up), top0, down);
    };
    addSeg(handUp, RUB[0], RUB[1], { a: top, p: gripPt(top) }, rub);
    ev(RUB[0], "hand off the top arrow, up the bare rock", handUp); ev(RUB[0] + 5, "hand slaps the rock (nothing)"); ev(RUB[1], "grab", handUp, top);
    key(RUB[0] + 4, [HIP_STAND[0] - 4, HIP_STAND[1] - 6], 6, -46);  // stretching up, looking up at the lip
    key(RUB[1] - 3, [HIP_STAND[0] - 4, HIP_STAND[1] - 6], 6, -48);
    key(RUB[1] + 3, HIP_STAND, 9, -26);
    // ---- 451-466: breathes, looks over his shoulder at the big archer (leans out a little)
    key(458, [HIP_STAND[0] + 8, HIP_STAND[1] + 4], 1, -18);
    key(466, [HIP_STAND[0] + 8, HIP_STAND[1] + 4], 0, -22);
    // ---- 466-480 the final arrow: freezes ... DUCKS (head down + in), it embeds just above him
    key(DUCK[0], [HIP_STAND[0] + 8, HIP_STAND[1] + 2], 0, -26);
    HIP_DUCK = [HIP_STAND[0] + 10, HIP_STAND[1] + 74];
    key(DUCK[1], HIP_DUCK, 24, 34);
    key(479, [HIP_DUCK[0] + 2, HIP_DUCK[1] + 4], 22, 30);
    ev(DUCK[0], "head jerk / duck from the final arrow", undefined, FINAL);
    key(B.finalHit + 1, [HIP_DUCK[0] + 4, HIP_DUCK[1] + 2], 14, -36);  // looks up at the shaft that just hit above him
    // ---- 481-484 rises and grabs the final shaft with both hands, out from the wall
    HIP_REACH = [HIP_STAND[0] + 2, HIP_STAND[1] + 8];
    key(GRAB_F[1], HIP_REACH, -8, -30);
    addSeg("hN", GRAB_F[0], GRAB_F[1] - 0.5, { a: FINAL, p: FINAL_GRIP[0] }, undefined, 20, 16);
    addSeg("hF", GRAB_F[0] + 0.5, GRAB_F[1], { a: FINAL, p: FINAL_GRIP[1] }, undefined, 20, 16);
    ev(GRAB_F[0] + 2.5, "grab", "hN", FINAL); ev(GRAB_F[1], "grab", "hF", FINAL);
  }
  // ---- 484-508: the swing + flight are computed directly (swingPose); the tracks only carry the holds
  for (const l of ["fN", "fF"] as Limb[]) addSeg(l, SWING[0], LAND_F, { a: 0, p: SUMMIT_FEET[l === "fN" ? 0 : 1] }, (t) => swingPose(t)[l]);
  ev(SWING[0], "feet off the rungs: swing starts");
  for (const l of ["hN", "hF"] as Limb[]) addSeg(l, RELEASE_F, LAND_F, { a: 0, p: [0, 0] }, (t) => swingPose(t)[l]);
  ev(RELEASE_F, "release (lets go at the top)"); ev(LAND_F, "land on the summit");
  // ---- 508-: the summit. Lands crouched, grabs the trophy handles, stands and lifts it overhead, later at the chest
  const tg = (dx: number): V => [TROPHY.x + dx, TROPHY.y - TROPHY_GRIP * TROPHY.h];
  key(LAND_F, [-108, SUMMIT_Y - 172], 30, 10);
  key(LAND_F + 3, [-112, SUMMIT_Y - 150], 26, 14);
  key(B.trophy[0], [-116, SUMMIT_Y - 168], 30, 16);
  key(T_GRAB, [-118, SUMMIT_Y - 142], 50, 22);
  key(T_GRAB + 4, [-124, SUMMIT_Y - 220], 14, 0);
  key(T_LIFT, [-128, SUMMIT_Y - 14 - H_W + 8], -5, -22);
  key(T_LIFT + 30, [-128, SUMMIT_Y - 14 - H_W + 6], -4, -18);
  key(T_CHEST[0], [-128, SUMMIT_Y - 14 - H_W + 6], -3, -12);
  key(T_CHEST[1], [-128, SUMMIT_Y - 14 - H_W + 4], -1, -4);
  key(720, [-128, SUMMIT_Y - 14 - H_W + 4], -1, -4);
  ev(LAND_F, "land"); ev(B.trophy[0], "crouches to the trophy"); ev(T_GRAB, "grabs the trophy"); ev(T_LIFT, "trophy overhead"); ev(T_CHEST[0], "lowers it to his chest");
  const free = (l: "hN" | "hF") => (t: number): V => {
    const bb = bodyAt(t), s2 = shW(bb.hip, bb.lean), d = l === "hN" ? 0 : 1;
    return [s2[0] - 70 + 20 * d, s2[1] + 150 - 10 * d];
  };
  const handPath = (l: "hN" | "hF") => (t: number): V => {
    const dx = l === "hN" ? 8 : -8;
    if (t < T_GRAB) { const from = swingPose(LAND_F)[l]; const u = (t - LAND_F) / (T_GRAB - LAND_F); return lerpV(lerpV(from, free(l)(t), ease.inOut(clamp(u / 0.4))), tg(dx), ease.inOut(clamp((u - 0.35) / 0.65))); }
    if (t < T_LIFT) {
      const u = ease.inOut((t - T_GRAB) / (T_LIFT - T_GRAB)), bb = bodyAt(t), s2 = shW(bb.hip, bb.lean);
      const chest: V = [s2[0] - 70 + dx, s2[1] + 40];
      return u < 0.5 ? lerpV(tg(dx), chest, u * 2) : lerpV(chest, overhead(l, t), (u - 0.5) * 2);
    }
    if (t < T_CHEST[0]) return overhead(l, t);
    const u = ease.inOut(clamp((t - T_CHEST[0]) / (T_CHEST[1] - T_CHEST[0])));
    return lerpV(overhead(l, t), chestHold(l, t), u);
  };
  addSeg("hN", LAND_F, 720, { a: 0, p: [0, 0] }, handPath("hN"));
  addSeg("hF", LAND_F, 720, { a: 0, p: [0, 0] }, handPath("hF"));
  YOU_EVENTS.sort((a, b) => a.f - b.f);
})();
function overhead(l: "hN" | "hF", t: number): V {
  const bb = bodyAt(t), s2 = shW(bb.hip, bb.lean), dx = l === "hN" ? 8 : -8;
  const sway = 3 * Math.sin(t * 0.13);
  return [s2[0] - 66 + dx + sway, s2[1] - ARM * 0.92];
}
function chestHold(l: "hN" | "hF", t: number): V {
  const bb = bodyAt(t), s2 = shW(bb.hip, bb.lean), dx = l === "hN" ? 8 : -8;
  return [s2[0] - 74 + dx, s2[1] + 92];
}

// ================================================================ the giant swing + flight (484-508)
/** pendulum timing: angle a (rad) of the body line grip -> feet, 0 = straight down, + toward +x (out). Angular speed
 *  w(a) = sqrt(1 - q (1 - cos a)): slow over the top (w_top / w_bottom = sqrt(1 - 2q)), fastest through the bottom. */
const SW_Q = 0.42;
const SW_A0 = (() => { const h = HIP_REACH, g = FG; return Math.atan2(h[0] - g[0], h[1] - g[1]); })();
const SW_A1 = 3 * Math.PI - 0.32; // ~522 deg: lets go just before the top, still rising and moving toward the summit
const SW_TAB = (() => {
  const N = 900, a: number[] = [], tt: number[] = [];
  let T = 0;
  for (let k = 0; k <= N; k++) {
    const x = lerp(SW_A0, SW_A1, k / N);
    if (k > 0) { const xm = lerp(SW_A0, SW_A1, (k - 0.5) / N); T += (SW_A1 - SW_A0) / N / Math.sqrt(1 - SW_Q * (1 - Math.cos(xm))); }
    a.push(x); tt.push(T);
  }
  return { a, tt: tt.map((v) => v / T), T };
})();
/** body angle at swing progress u (0..1 of SWING) */
const swingAngle = (u: number) => {
  const { a, tt } = SW_TAB;
  if (u <= 0) return a[0]; if (u >= 1) return a[a.length - 1];
  let lo = 0, hi = tt.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tt[m] < u) lo = m; else hi = m; }
  const k = (u - tt[lo]) / (tt[hi] - tt[lo] || 1);
  return lerp(a[lo], a[hi], k);
};
/** angular speed (rad / frame) at the end of the swing (for the flight) */
const SW_W1 = (() => { const du = 0.002, a1 = swingAngle(1), a0 = swingAngle(1 - du); return (a1 - a0) / (du * (SWING[1] - SWING[0])); })();
/** a body laid along the angle a from the grip G: arms (bent by `arm` 0..1), torso, legs (tucked by `tk` 0..1) */
const bodyLine = (G: V, a: number, arm: number, tk: number, hands: [V, V]) => {
  const b: V = [Math.sin(a), Math.cos(a)], n: V = [-Math.cos(a), Math.sin(a)]; // n = chest side
  const rS = ARM * lerp(0.97, 0.55, arm);
  const sh: V = [G[0] + b[0] * rS, G[1] + b[1] * rS];
  const hip: V = [sh[0] + b[0] * TORSO, sh[1] + b[1] * TORSO];
  const ext = (o: number): V => [hip[0] + b[0] * LEG * 0.97 + n[0] * o, hip[1] + b[1] * LEG * 0.97 + n[1] * o];
  const tuck = (o: number): V => [hip[0] + n[0] * 92 + b[0] * 150 + n[0] * o, hip[1] + n[1] * 92 + b[1] * 150 + n[1] * o];
  const kExt: V = [hip[0] + b[0] * LEG * 0.5 + n[0] * 16, hip[1] + b[1] * LEG * 0.5 + n[1] * 16];
  const kTuck: V = [hip[0] + n[0] * 130 + b[0] * 40, hip[1] + n[1] * 130 + b[1] * 40];
  const fN = lerpV(ext(5), tuck(5), tk), fF = lerpV(ext(-5), tuck(-5), tk);
  const kn = lerpV(kExt, kTuck, tk);
  const el = (h: V): V => [(sh[0] + h[0]) / 2 - n[0] * (8 + 50 * arm), (sh[1] + h[1]) / 2 - n[1] * (8 + 50 * arm)];
  return { hip, sh, lean: a / D2R, fN, fF, kN: kn, kF: [kn[0] - n[0] * 6, kn[1] - n[1] * 6] as V, eN: el(hands[0]), eF: el(hands[1]) };
};
/** how much the body must tuck at angle a to keep out of the rock below the lip (0..1) */
const tuckFor = (G: V, a: number) => {
  const r = ARM * 0.97 + TORSO + LEG * 0.6, x = G[0] + Math.sin(a) * r, y = G[1] + Math.cos(a) * r;
  return clamp((60 - x) / 260) * clamp((y - SUMMIT_Y + 60) / 120);
};
/** hands on the final shaft (bent by YOU's weight as the world bends it) */
const finalHands = (t: number): [V, V] => {
  const held = heldAt(t);
  const p = (d: number) => arrowPoint(FINAL, t, d / FINAL_LEN, held) ?? shaftPt(FINAL, d);
  return [p(FG_D.hN), p(FG_D.hF)];
};
type SwingOut = WPose;
function swingPose(t0: number): SwingOut {
  const t = clamp(t0, SWING[0], LAND_F);
  if (t < RELEASE_F) {
    const u = (t - SWING[0]) / (RELEASE_F - SWING[0]);
    const a = swingAngle(u);
    const hands = finalHands(t), G: V = [(hands[0][0] + hands[1][0]) / 2, (hands[0][1] + hands[1][1]) / 2];
    const tk = Math.max(tuckFor(G, a), 0.55 * (1 - ease.inOut(clamp(u / 0.12)))); // starts compact (off the rungs), extends
    const armBend = Math.max(0.6 * (1 - ease.inOut(clamp(u / 0.1))), 0.5 * tuckFor(G, a));
    const bl = bodyLine(G, a, armBend, tk, hands);
    return { hip: bl.hip, lean: bl.lean, head: -6 + 10 * tk, hN: hands[0], hF: hands[1], fN: bl.fN, fF: bl.fF, kN: bl.kN, kF: bl.kF, eN: bl.eN, eF: bl.eF };
  }
  // ---- the flight: hip on a ballistic arc from the release to the landing crouch, rotating on to upright with a tuck
  const end = swingPose(RELEASE_F - 1e-3);
  const u = clamp((t - RELEASE_F) / (LAND_F - RELEASE_F));
  const hip0 = end.hip, hip1: V = [-108, SUMMIT_Y - 172];
  const vx = (hip1[0] - hip0[0]), H = 120;
  const hip: V = [hip0[0] + vx * u, lerp(hip0[1], hip1[1], u) - H * 4 * u * (1 - u)];
  const a0 = SW_A1, a1 = 4 * Math.PI + 30 * D2R, m0 = SW_W1 * (LAND_F - RELEASE_F);
  // cubic Hermite: starts with the swing's angular speed, ends still (on the feet)
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2;
  const a = h00 * a0 + h10 * m0 + h01 * a1;
  const tk = 0.95 * Math.sin(Math.PI * clamp(u / 0.85)) ** 0.8;
  // body laid from the hip (no grip any more): build it as if gripped at the hand point above the shoulder
  const b: V = [Math.sin(a), Math.cos(a)];
  const G: V = [hip[0] - b[0] * (TORSO + ARM * 0.9), hip[1] - b[1] * (TORSO + ARM * 0.9)];
  const n: V = [-Math.cos(a), Math.sin(a)];
  const sh: V = [hip[0] - b[0] * TORSO, hip[1] - b[1] * TORSO];
  // hands: from overhead (along -b) round to forward-down for the landing
  const hd = (o: number): V => {
    const k = ease.inOut(clamp((u - 0.25) / 0.75));
    const dir = lerpV([-b[0], -b[1]], [n[0] * 0.85 + b[0] * 0.35, n[1] * 0.85 + b[1] * 0.35], k);
    const dl = Math.hypot(dir[0], dir[1]) || 1;
    return [sh[0] + (dir[0] / dl) * ARM * 0.9 + n[0] * o, sh[1] + (dir[1] / dl) * ARM * 0.9 + n[1] * o];
  };
  const hands: [V, V] = u < 0.02 ? [end.hN, end.hF] : [lerpV(end.hN, hd(6), clamp(u / 0.2)), lerpV(end.hF, hd(-6), clamp(u / 0.2))];
  const bl = bodyLine(G, a, 0.1, tk, hands);
  const land = ease.in(clamp((u - 0.7) / 0.3));
  const fN = lerpV(bl.fN, SUMMIT_FEET[0], land), fF = lerpV(bl.fF, SUMMIT_FEET[1], land);
  return { hip, lean: a / D2R, head: lerp(-6, 12, u), hN: hands[0], hF: hands[1], fN, fF, kN: land > 0.5 ? undefined : bl.kN, kF: land > 0.5 ? undefined : bl.kF, eN: bl.eN, eF: bl.eF };
}

// ================================================================ evaluation
function bodyAt(t: number): BKey {
  if (t <= BK[0].t) return BK[0];
  for (let i = 1; i < BK.length; i++) if (t < BK[i].t) {
    const a = BK[i - 1], b = BK[i], k = ease.inOut((t - a.t) / (b.t - a.t));
    return { t, hip: lerpV(a.hip, b.hip, k), lean: lerp(a.lean, b.lean, k), head: lerp(a.head, b.head, k) };
  }
  return BK[BK.length - 1];
}
/** where along its shaft a limb holds (distance from the wall) */
const holdD = (l: Limb, a: number) => (a >= FINAL ? (l === "hN" ? FG_D.hN : FG_D.hF) : l[0] === "h" ? GRIP_D : FOOT_D);
const lenOf = (a: number) => arrowLen(a);
const LOAD_W: Record<Limb, number> = { hN: 0.22, hF: 0.22, fN: 0.28, fF: 0.28 };
const LIMBS: Limb[] = ["hN", "hF", "fN", "fF"];
const limbArrow = (l: Limb, t: number): number | null => {
  const s = TR[l];
  for (let i = s.length - 1; i >= 0; i--) if (s[i].t0 <= t) return t < s[i].t1 ? null : s[i].to.a || null;
  return INIT[l].a || null;
};
/** world-format held list (internal time, no loop mapping) */
function heldAt(t: number): Held[] {
  const on = LIMBS.map((l) => [l, limbArrow(l, t)] as [Limb, number | null]).filter(([, a]) => a);
  const tot = on.reduce((s, [l]) => s + LOAD_W[l], 0) || 1;
  // during the swing YOU pulls #30 toward his hip (unit vector grip -> hip), not straight down
  const pull: V | undefined = t >= SWING[0] && t < RELEASE_F ? (() => { const a = swingAngle((t - SWING[0]) / (RELEASE_F - SWING[0])); return [Math.sin(a), Math.cos(a)] as V; })() : undefined;
  return on.map(([l, a]) => ({ i: a!, load: LOAD_W[l] / tot, at: holdD(l, a!) / lenOf(a!), ...(pull && a! >= FINAL ? { pull } : {}) }));
}
/** how far the world has bent / quivered the shaft under the hold point (so hands + feet ride the real shaft) */
const bendOff = (l: Limb, a: number, t: number, held: Held[]): V => {
  if (!a) return [0, 0];
  const d = holdD(l, a), p = arrowPoint(a, t, d / lenOf(a), held);
  if (!p) return [0, 0];
  const s0 = shaftPt(a, d);
  return [p[0] - s0[0], p[1] - s0[1]];
};
const limbAt = (l: Limb, t: number, held: Held[] = heldAt(t)): V => {
  const s = TR[l];
  for (let i = s.length - 1; i >= 0; i--) if (s[i].t0 <= t) {
    const g = s[i];
    if (t < g.t1) { const p = g.at(t), o = bendOff(l, g.to.a, t, held), k = clamp((t - g.t0) / (g.t1 - g.t0)); return [p[0] + o[0] * k, p[1] + o[1] * k]; }
    const o = bendOff(l, g.to.a, t, held);
    return [g.to.p[0] + o[0], g.to.p[1] + o[1]];
  }
  return INIT[l].p;
};
const pulse = (t: number, at: number, rise: number, fall: number) => (t < at - rise ? 0 : t < at ? (t - at + rise) / rise : Math.exp(-(t - at) / fall));
function tremble(t: number, amp: number, seed = 0) { return amp * (noise1(t * 1.3, seed) * 0.7 + Math.sin(t * 2.1 + seed) * 0.3); }

/** the world pose at t (t in [0, 700)) */
const worldPose = (t: number): WPose => {
  if (t >= SWING[0] && t < LAND_F) return swingPose(t);
  const b = bodyAt(t), held = heldAt(t);
  let hip: V = [b.hip[0], b.hip[1]], lean = b.lean, head = b.head;
  const hN = limbAt("hN", t, held), hF = limbAt("hF", t, held), fN = limbAt("fN", t, held), fF = limbAt("fF", t, held);
  const climbing = t >= 62 && t < SWING[0];
  // the graze: a jolt away (the shoulder), then he hugs the wall, head down, for a beat
  if (t > GRAZE_F - 2 && t < GRAZE_F + 24) {
    const j = pulse(t, GRAZE_F + 1, 1, 3), hug = ease.inOut(clamp((t - GRAZE_F - 2) / 4)) * (1 - ease.inOut(clamp((t - GRAZE_F - 6) / 4)));
    hip = [hip[0] + 10 * j - 3 * hug, hip[1] + 6 * j + 10 * hug]; lean += -10 * j + 10 * hug; head += 28 * hug - 10 * j;
  }
  // fire dodge (one-armed on SNAP_HOLD): head + shoulders jerk away from the burning shaft that slams in by his free hand
  {
    const d = ease.out(clamp((t - DODGE_F + 4) / 3)) * (1 - ease.inOut(clamp((t - DODGE_F - 3) / 6)));
    if (d > 0) { hip = [hip[0] + 8 * d, hip[1] + 4 * d]; lean -= 12 * d; head += 26 * d; }
  }
  // strain while climbing: breathing + hip sway; trembling in the rain and in the silence
  if (t > 70 && t < 481) {
    hip = [hip[0] + 4 * Math.sin(t * 0.21), hip[1] + 2.2 * Math.sin(t * 0.34)];
    if (t > 429) { const br = Math.sin((t - 429) * 0.16); hip = [hip[0] + 2 * br, hip[1] + 4 * br]; lean += 1.5 * br; }
  }
  // the opening: breathing hard between the dodges
  if (t > 17 && t < TURN_F) { hip = [hip[0], hip[1] + 2.5 * Math.sin(t * 0.5)]; }
  // the summit: chest heaving, slowing to calm
  if (t >= T_LIFT) {
    const hv = Math.exp(-(t - T_LIFT) / 60), ph = (t - T_LIFT) * lerp(0.42, 0.18, 1 - hv);
    hip = [hip[0], hip[1] + 3.5 * hv * Math.sin(ph) + 0.8 * Math.sin(t * 0.09)];
    lean += 2 * hv * Math.sin(ph); head += 3 * hv * Math.sin(ph + 0.5);
  }
  const shaky = (t > 300 && t < 429 ? 1.2 : 0) + (t >= 429 && t < 474 ? 0.8 : 0) + (t >= 466 && t < 474 ? 0.8 : 0);
  if (shaky > 0) { hip = [hip[0] + tremble(t, shaky, 1), hip[1] + tremble(t, shaky, 2)]; }
  if (t >= 66 && t < 481) lean += clamp((hip[0] - 150) * 0.14, -4, 13);
  if (climbing) hip = fixReach(t, hip, lean, hN, hF, fN, fF);
  return { hip, lean, head, hN, hF, fN, fF };
};
const fixReach = (t: number, hip: V, lean: number, hN: V, hF: V, fN: V, fF: V): V => {
  let h: V = [hip[0], hip[1]];
  const held: [V, number, boolean][] = [];
  if (limbArrow("hN", t)) held.push([hN, ARM * 0.985, true]);
  if (limbArrow("hF", t)) held.push([hF, ARM * 0.985, true]);
  if (limbArrow("fN", t)) held.push([fN, LEG * 0.99, false]);
  if (limbArrow("fF", t)) held.push([fF, LEG * 0.99, false]);
  for (let it = 0; it < 4; it++) {
    for (const [p, max, arm] of held) {
      const o = arm ? shW(h, lean) : h, dx = p[0] - o[0], dy = p[1] - o[1], d = Math.hypot(dx, dy);
      if (d > max) { const k = (d - max) / d; h = [h[0] + dx * k, h[1] + dy * k]; }
    }
    for (const f of [fN, fF]) {
      if (f[0] > h[0] + 10) continue;
      const kn = ikPick(h, f, BONE.thigh * S, BONE.shin * S, perpSide(h, f, -1, 120 * S)).mid;
      const kmin = Math.max(14, f[0] - 40);
      if (kn[0] < kmin) h = [h[0] + (kmin - kn[0]), h[1]];
    }
    for (const hd of [hN, hF]) {
      const so = shW(h, lean), el = ikPick(so, hd, BONE.uArm * S, BONE.fArm * S, perpDown(so, hd, 1, 120 * S)).mid;
      if (el[0] < 8) h = [h[0] + (8 - el[0]), h[1]];
    }
  }
  return h;
};

// ================================================================ API
export type YouState = FigState;
/** t >= 700: the pose is held at 699.9 (the loop is a camera whip) */
const FRAME0 = (t: number) => (t >= 700 ? 699.9 : t);
/** the figure at t (world root x, y; pose in local units; flip = true: facing the wall / -x; false on the ground 0-57) */
export const youAt = (t: number): YouState => { const tt = FRAME0(t); return fromWorld(worldPose(tt), flipAt(tt), S); };
/** world joints (+ toe points tN / tF) */
export const youJ = (t: number, st: YouState = youAt(t)): JW => {
  const tt = FRAME0(t);
  return jointsOf(st, (j) => ({ tN: toeFor("fN", tt, j.aN, j.kN), tF: toeFor("fF", tt, j.aF, j.kF) }));
};
const toeFor = (l: Limb, t: number, a: V, k: V): V => {
  const sg = flipAt(t) ? -1 : 1;
  const arr = limbArrow(l, t);
  if (arr && arr < FINAL) return [a[0] - TOE_L * CA, a[1] + TOE_L * SA]; // along the shaft toward the wall
  if (t >= SWING[0] && t < LAND_F - 1) { const d = [a[0] - k[0], a[1] - k[1]], n = Math.hypot(d[0], d[1]) || 1; return [a[0] + (d[0] / n) * TOE_L * 0.9, a[1] + (d[1] / n) * TOE_L * 0.9]; } // pointed
  if (Math.abs(a[1] + 14) < 30 || Math.abs(a[1] - SUMMIT_Y + 14) < 30) return [a[0] + sg * TOE_L, a[1] + 11]; // flat on the ground / plateau
  return [a[0] + sg * TOE_L * 0.85, a[1] + TOE_L * 0.5]; // dangling: toes down-forward
};
export const youHead = (t: number): V => youJ(t).head;
/** near hand = his LEFT (the side toward the camera when he faces -x) */
export const youHandL = (t: number): V => youJ(t).wN;
export const youHandR = (t: number): V => youJ(t).wF;
export const youFootL = (t: number): V => youJ(t).aN;
export const youFootR = (t: number): V => youJ(t).aF;
export const youShoulder = (t: number): V => youJ(t).sh;
export type HeldLimbs = { hL: number | null; hR: number | null; fL: number | null; fR: number | null };
/** which arrow each hand / foot is on (null = rock, ground, air or moving). L = near (camera side), R = far. */
export const heldLimbs = (t: number): HeldLimbs => {
  const tt = FRAME0(t);
  return { hL: limbArrow("hN", tt), hR: limbArrow("hF", tt), fL: limbArrow("fN", tt), fR: limbArrow("fF", tt) };
};
/** the world's format: every arrow he is on, the share of his weight on it (0..1) and where along it (0 wall .. 1 nock). */
export const heldArrows = (t: number): Held[] => heldAt(FRAME0(t));
/** the trophy's base centre (world), its tilt (rad) and whether he holds it. Before T_GRAB it stands at TROPHY. */
export const trophyAt = (t0: number): { x: number; y: number; rot: number; held: boolean } => {
  const t = FRAME0(t0);
  if (t < T_GRAB) return { x: TROPHY.x, y: TROPHY.y, rot: 0, held: false };
  const j = youJ(t), m: V = [(j.wN[0] + j.wF[0]) / 2, (j.wN[1] + j.wF[1]) / 2];
  const u = clamp((t - T_GRAB) / (T_LIFT - T_GRAB));
  const rot = 0.14 * Math.sin(Math.PI * u) + 0.02 * Math.sin(t * 0.13) * (t > T_LIFT ? 1 : 0);
  const dy = TROPHY_GRIP * TROPHY.h;
  return { x: m[0] - Math.sin(rot) * dy, y: m[1] + Math.cos(rot) * dy, rot, held: true };
};
/** grip / foot points so the world can bend a loaded shaft around them */
export const holdPoints = { gripPt, footPt, GRIP_D, FOOT_D };
/** for debug sheets */
export const _debug = { BK, TR, bodyAt, swingAngle, SW_A0, SW_W1 };
void H_W; void LEG;
