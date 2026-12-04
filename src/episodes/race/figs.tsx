// Neon stick figures for the race + the PUSH: a contact solver keeps the shoulder ON the boulder, hands planted on its surface,
// feet planted in the world with gripping steps (one per effort cycle). Four racers, each in its own depth lane:
// YOU (orange, front, biggest), TALENT (purple, one-handed, sleeps, slips), MOTIVATION (blue, sprints, quits), DISCIPLINE (gold, steady).
import React from "react";
import { V, clamp, ease, lerp, poly } from "../../kit/core";
import { BONE, HIP_H, Joints, Pose, STRIDE, mixPose, run, solvePose, walk } from "../../kit/hero";
import {
  B, CYCLES, DIS_D, DROP, SL, FRONT_D, Lane, MOT_D, MOT_LET, OR, PUSHING, TAL_D, TAL_HOP, TAL_SLIP, T_HIT, T_PASS, ballC, boost, cycleAt, cycleIn,
  DIS_C, MOT_C, disCycle, disMacro, disS, gp, laneAt, motBallLane, motCycle, motHop, motMacro, motS, sm, talS, theta, youC, youLane, youMacro, youR, youS,
} from "./tl";

const H = HIP_H, AR = BONE.uArm + BONE.fArm;
export const S_YOU = 1.15, S_OTH = 0.98;
export const COL = { you: "#ff8a2a", tal: "#b98cff", mot: "#5aa8ff", dis: "#ffcf5a" };

// ---------------------------------------------------------------- drawing
/** a glowing neon figure (wide halo, coloured tube, white-hot core, hollow dark head). grey 0..1 = flat grey, no glow */
export type FigProps = {
  x: number; y: number; pose: Pose; s: number; flip?: boolean; op?: number; color: string; core?: string; glow?: number;
  grey?: number; flame?: number; t?: number; gs?: number; tube?: number; sx?: number;
};
export const mixHex = (a: string, b: string, k: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], k))).join(",")})`;
};
export const Fig: React.FC<FigProps> = ({ x, y, pose, s, flip, op = 1, color, core = "#fff6ea", glow = 1, grey = 0, flame = 0, t = 0, gs = -0.32, tube = 1, sx = 1 }) => {
  const j: Joints = solvePose(pose);
  const g = flip ? -gs : gs; // local ground gradient (dy/dx) in the figure's own facing
  const toe = (a: V): V => { const n = Math.hypot(1, g); return [a[0] + 22 / n, a[1] + (22 * g) / n]; };
  const segs = [poly(j.hip, j.kF, j.aF, toe(j.aF)), poly(j.sh, j.eF, j.wF), poly(j.hip, j.sh, j.neck), poly(j.hip, j.kN, j.aN, toe(j.aN)), poly(j.sh, j.eN, j.wN)].join(" ");
  const R = BONE.head * 1.02, hx = j.head[0], hy = j.head[1];
  const col = grey > 0 ? mixHex(color, "#8b8b91", grey) : color;
  const cor = grey > 0 ? mixHex(core, "#a9a9ae", grey) : core;
  const gl = glow * (1 - grey);
  const layer = (w: number, c: string, extra: React.SVGProps<SVGGElement> = {}) => (
    <g {...extra}>
      <path d={segs} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={hx} cy={hy} r={R} fill="none" stroke={c} strokeWidth={w} />
    </g>
  );
  return (
    <g opacity={op} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${((flip ? -1 : 1) * s * sx).toFixed(4)} ${s.toFixed(4)})`}>
      {flame > 0 && <g opacity={flame * (0.75 + 0.25 * Math.sin(t * 0.9))}>{layer(70, color, { filter: "url(#rc-b30)" })}</g>}
      {gl > 0.02 && layer(36, col, { filter: "url(#rc-b16)", opacity: 0.55 * gl })}
      {gl > 0.02 && layer(17, col, { filter: "url(#rc-b6)", opacity: 0.9 * Math.min(1, gl) })}
      <circle cx={hx} cy={hy} r={R - 4} fill="#0d0d10" opacity={0.92} />
      {layer(9 * tube + 4, "#060607", { opacity: 0.6 })}
      {layer(9 * tube, col)}
      {layer(3.6 * tube, cor, { opacity: 1 - 0.6 * grey })}
    </g>
  );
};

// ---------------------------------------------------------------- poses (facing +x = uphill)
export const PUSH_G = (): Pose => ({ hip: [-4, -132], lean: 42, head: 16, hN: [60, 0], hF: [60, 20], elbow: 1, fN: [40, -20], fF: [-72, 37] });
export const PUSH_D = (): Pose => ({ hip: [14, -150], lean: 50, head: 12, hN: [60, 0], hF: [60, 20], elbow: 1, fN: [40, -20], fF: [-72, 37] });
export const DRAG = (): Pose => ({ hip: [-14, -112], lean: 34, head: 26, hN: [60, 0], hF: [60, 20], elbow: 1, fN: [62, -31], fF: [-50, 26] });
export const BRACE = (t: number, k = 1): Pose => ({ hip: [-8, -122 + Math.sin(t * 1.7) * 3 * k], lean: 44 + Math.sin(t * 2.3) * 1.6 * k, head: 30, hN: [60, 0], hF: [60, 20], elbow: 1, fN: [52, -26], fF: [-70, 36] });
/** flat on his front, head uphill, arms up holding the ball off himself (feet: pose x, ground y) */
const PRONE = (t: number, k = 1): Pose => ({ hip: [0, -30 + Math.sin(t * 2.1) * 1.5 * k], lean: 70, head: -44 + Math.sin(t * 0.7) * 3, hN: [80, 0], hF: [80, 10], elbow: -1, fN: [-196, 0], fF: [-150, -46] });
const KNEEL_PUSH = (): Pose => ({ hip: [-10, -104], lean: 52, head: 14, hN: [60, 0], hF: [60, 20], elbow: 1, fN: [56, 0], fF: [-96, 0] });
/** ducking flat against his own ball as the loose one flies over */
const DUCK = (): Pose => ({ hip: [-16, -96], lean: 66, head: 46, hN: [60, 0], hF: [60, 20], elbow: 1, fN: [50, 0], fF: [-86, 0] });
/** crushed to one knee, one shoulder still in the ball */
const KNEEL_BRACE = (t: number, k = 1): Pose => ({ hip: [-8, -98 + Math.sin(t * 1.9) * 3 * k], lean: 50 + Math.sin(t * 2.3) * 2 * k, head: 40, hN: [60, 0], hF: [60, 20], elbow: 1, fN: [64, 0], fF: [-92, -4] });
const LETGO = (): Pose => ({ hip: [-10, -H + 8], lean: -12, head: -10, hN: [40, -60], hF: [-30, -50], elbow: -1, fN: [26, 0], fF: [-60, 0] });
const SIT_SLUMP = (t: number): Pose => ({ hip: [0, -12], lean: 36, head: 40 + Math.sin(t * 0.07) * 3, hN: [62, 66], hF: [70, 70], elbow: 1, fN: [92, 0], fF: [104, 0] });
const SIT_LOOK = (t: number, i: number): Pose => ({ hip: [0, -12], lean: -10, head: -30 + Math.sin(t * 0.05 + i) * 2, hN: [36, 74], hF: [44, 70], elbow: 1, fN: [92, 0], fF: [106, 0] });
const SIT_MOCK = (t: number, i: number): Pose => {
  const b = Math.abs(Math.sin(t * 0.38 + i * 1.3));
  return { hip: [0, -12], lean: -14 - b * 6, head: -16 - b * 8, hN: [AR - 8, -60], hF: [26, 72 + b * 4], elbow: 1, fN: [92, 0], fF: [104, 0] };
};
const SIT_HOW = (t: number): Pose => ({ hip: [0, -12], lean: -16, head: -34, hN: [10, -AR + 30], hF: [-30, -AR + 34], elbow: -1, fN: [92, 0], fF: [106, 0] });
const lerpV2 = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

// ---------------------------------------------------------------- solver
/** root arc length so that the shoulder rests at distance r + gap*sc from the ball centre (scan up from below, then bisect) */
export const solveRoot = (bc: V, r: number, sBall: number, L: Lane, sc: number, p: Pose, gap = 10): number => {
  const sh = solvePose(p).sh;
  const f = (s: number) => { const g = gp(s, L); return Math.hypot(g[0] + sh[0] * sc - bc[0], g[1] + sh[1] * sc - bc[1]) - (r + gap * sc); };
  let lo = sBall - 2.4 * r - 700 * sc, hi = lo;
  for (let q = 0; q < 120; q++) { hi = lo + 18; if (f(hi) <= 0) break; lo = hi; }
  for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
};
/** both hands planted on the ball surface either side of the shoulder (palms on the stone, elbows folded) */
export const handsOn = (p: Pose, rootW: V, sc: number, bc: V, r: number, flip = false, only?: "N"): Pose => {
  const sh = solvePose(p).sh, shW: V = [rootW[0] + (flip ? -1 : 1) * sh[0] * sc, rootW[1] + sh[1] * sc];
  const a = Math.atan2(shW[1] - bc[1], shW[0] - bc[0]);
  const at = (d: number, rr: number): V => { const w: V = [bc[0] + Math.cos(a + d) * (r + rr * sc), bc[1] + Math.sin(a + d) * (r + rr * sc)]; return [((w[0] - shW[0]) / sc) * (flip ? -1 : 1), (w[1] - shW[1]) / sc]; };
  const k = 160 / Math.max(120, r / sc);
  return only ? { ...p, hN: at(0.25 * k, 5) } : { ...p, hN: at(0.4 * k, 5), hF: at(-0.42 * k, 4) };
};
/** shoulder-relative local hand vector reaching a world point */
const handTo = (p: Pose, rootW: V, sc: number, target: V, flip = false): V => {
  const sh = solvePose(p).sh, shW: V = [rootW[0] + (flip ? -1 : 1) * sh[0] * sc, rootW[1] + sh[1] * sc];
  return [((target[0] - shW[0]) / sc) * (flip ? -1 : 1), (target[1] - shW[1]) / sc];
};
/** a foot planted at arc length sf, seen from a root at sr */
const footLocal = (sr: number, sf: number, L: Lane, sc: number, lift = 0): V => { const a = gp(sr, L), b = gp(sf, L); return [(b[0] - a[0]) / sc, (b[1] - a[1]) / sc - lift]; };
const dS = (local: number, sc: number, s: number) => (local * sc) / Math.cos(theta(s));
/** the pose's feet (x = along the ground, y = lift above it) put onto this lane's ground */
const groundFeet = (p: Pose, sr: number, L: Lane, sc: number, flip = false): Pose => {
  const f = (q: V): V => footLocal(sr, sr + (flip ? -1 : 1) * dS(q[0], sc, sr), L, sc, -q[1]).map((v, i) => (i === 0 ? v * (flip ? -1 : 1) : v)) as V;
  return { ...p, fN: f(p.fN), fF: f(p.fF) };
};
const HOME_N = 40, HOME_F = -72;
/** stepping feet driven by effort cycles: each foot steps (lifts and plants further up) during the gather of every other cycle */
const stepFoot = (t: number, C: number[], rootAt: (t: number) => number, macro: (t: number) => number, which: 0 | 1, sc: number): { s: number; lift: number } => {
  const home = which === 0 ? HOME_N : HOME_F;
  const { i, c0, c1 } = cycleIn(C, t);
  let k = i;
  while (k >= 0 && (((k % 2) + 2) % 2) !== which) k--;
  if (k < 0) { const r = rootAt(t); return { s: r + dS(home, sc, r), lift: 0 }; }
  const sc0 = C[k] ?? c0, sc1 = C[k + 1] ?? c1, se = sc0 + 0.3 * (sc1 - sc0);
  const tgt = (a: number, b: number, e: number) => { const r = rootAt(e); return r + dS(home, sc, r) + 0.5 * (macro(b) - macro(a)); };
  const target = tgt(sc0, sc1, se);
  if (t >= se) return { s: target, lift: 0 };
  const p0 = C[k - 2], p1 = C[k - 1];
  const prev = p0 !== undefined && p1 !== undefined ? tgt(p0, p1, p0 + 0.3 * (p1 - p0)) : (() => { const r = rootAt(sc0); return r + dS(home, sc, r); })();
  const v = clamp((t - sc0) / (se - sc0));
  return { s: lerp(prev, target, ease.inOut(v)), lift: 20 * Math.sin(Math.PI * v) };
};

export type St = { x: number; y: number; pose: Pose; s: number; flip?: boolean; sRoot: number; gs?: number; lane: Lane; sx?: number };
export type OSt = St & { grey: number; glow: number };

// ---------------------------------------------------------------- YOU
const ysc = (t: number) => S_YOU * boost(t);
type Body = { p: Pose; mode: "cycle" | "pose"; gap: number };
const youBody = (t: number): Body => {
  const tr = (k: number) => Math.sin(t * 2.6) * k; // trembling
  if (t < 88) return { p: PRONE(t, t < 24 ? 0.5 : 1), mode: "pose", gap: 92 };
  if (t < 110) return { p: mixPose(PRONE(t), KNEEL_PUSH(), sm(88, 110, t)), mode: "pose", gap: lerp(92, 30, sm(88, 110, t)) };
  if (t < 7 * B) return { p: mixPose(KNEEL_PUSH(), PUSH_G(), sm(110, 7 * B, t)), mode: "pose", gap: lerp(30, 10, sm(110, 7 * B, t)) };
  if (t >= 10.5 * B && t < 12 * B) {
    // the dodge: brace, duck flat against his own ball as the loose one flies over, come back up
    let p = mixPose(BRACE(t, 0.6), DUCK(), sm(T_HIT - 9, T_HIT - 1, t));
    p = mixPose(p, BRACE(t, 0.6), sm(T_PASS + 4, T_PASS + 13, t));
    p = mixPose(p, PUSH_G(), sm(12 * B - 8, 12 * B, t));
    return { p, mode: "pose", gap: 10 };
  }
  if (PUSHING(t)) {
    const { u } = cycleAt(t);
    const load = t < 10.5 * B ? 0.55 : t < 520 ? 0.75 : 1.3;
    let p: Pose;
    if (u < 0.3) p = mixPose(BRACE(t, 0), PUSH_G(), ease.inOut(u / 0.3));
    else if (u < 0.68) p = mixPose(PUSH_G(), PUSH_D(), ease.inOut((u - 0.3) / 0.38));
    else { const k = ease.inOut((u - 0.68) / 0.32); p = mixPose(PUSH_D(), BRACE(t, load), k * 0.7); }
    p = { ...p, hip: [p.hip[0], p.hip[1] + tr(1.4 * load)], lean: p.lean + tr(0.8 * load) };
    return { p, mode: "cycle", gap: 10 };
  }
  if (t < 598) {
    // crushed: the ball slips (551-566), he is driven down to one knee, trembling
    const p = t < 560 ? mixPose(PUSH_D(), DRAG(), sm(29 * B, 558, t)) : mixPose(DRAG(), KNEEL_BRACE(t, 2.2), sm(556, 572, t));
    return { p: { ...p, fN: [56, 0], fF: t < 560 ? [-80, 0] : p.fF }, mode: "pose", gap: 10 };
  }
  if (t < 612) return { p: t < 601 ? mixPose(KNEEL_BRACE(t, 2), PUSH_G(), ease.out((t - 598) / 3)) : mixPose(PUSH_G(), { ...PUSH_D(), lean: 56, hip: [24, -130] }, ease.out((t - 601) / 8)), mode: "pose", gap: 10 };
  return { p: PUSH_D(), mode: "pose", gap: 10 };
};
const youRoot = (t: number) => {
  const { p, gap } = youBody(t);
  return solveRoot(youC(t), youR(t), youS(t), youLane(t), ysc(t), p, gap);
};
// after the drop: stands up, walks to the gold core, squats, and presses it overhead with ONE arm
const STAND_LOOK = (t: number): Pose => ({ hip: [0, -H + Math.sin(t * 0.09) * 1.5], lean: -4, head: -26 + Math.sin(t * 0.05) * 2, hN: [16, AR - 12], hF: [-10, AR - 12], fN: [20, 0], fF: [-24, 0] });
export const CORE_R0 = 128;
export const coreRad = (t: number) => CORE_R0 * boost(t);
export const LIFT = { stand: 632, walkB: 662, squat: 668, grip: 682, up: 698 };
const SQUAT = (): Pose => ({ hip: [-8, -H * 0.56], lean: 30, head: 8, hN: [40, 120], hF: [50, 120], elbow: -1, fN: [34, 0], fF: [-34, 0] });
const PRESS = (t: number): Pose => ({ hip: [0, -H + Math.sin(t * 0.11) * 2], lean: -6, head: -22, hN: [6, -(AR - 6)], hF: [-40, -36], elbow: -1, fN: [30, 0], fF: [-34, 0] });
const S_CORE = youS(640);
const S_LIFT = S_CORE - CORE_R0 - 66;
const rootW = (): V => gp(S_LIFT);
const handLocal = (p: Pose, target: V, t: number): V => { const r = rootW(), sh = solvePose(p).sh, sc = ysc(t); return [(target[0] - r[0]) / sc - sh[0], (target[1] - r[1]) / sc - sh[1]]; };
const coreRest = (t: number): V => { const g = gp(S_CORE); return [g[0], g[1] - coreRad(t)]; };
const coreTop = (t: number): V => {
  const p = PRESS(t), r = rootW(), j = solvePose(p), sc = ysc(t);
  return [r[0] + (j.sh[0] + p.hN[0]) * sc, r[1] + (j.sh[1] + p.hN[1]) * sc - coreRad(t) - 6];
};
/** the gold core: out of the shell -> settles on the summit -> lifted overhead */
export const liftCore = (t: number): { c: V; r: number } => {
  const r = lerp(youR(DROP) * 0.62, coreRad(t), sm(604, 640, t));
  if (t < LIFT.grip + 2) {
    const a = youC(Math.min(t, 614));
    const k = ease.in(clamp((t - 614) / 24));
    const rest = coreRest(t);
    return { c: [lerp(a[0], rest[0], k), lerp(a[1] - 30 * sm(601, 612, t), rest[1], k)], r };
  }
  const u = ease.inOut(clamp((t - LIFT.grip - 2) / (LIFT.up - LIFT.grip - 2)));
  const tp = coreTop(t), rest = coreRest(t);
  const arc = Math.sin(Math.PI * u) * 60;
  return { c: [lerp(rest[0], tp[0], u) + arc, lerp(rest[1], tp[1], u)], r };
};
/** the shove sends the ball over the crest; he charges up the last of the wall after it (602-616) */
const CHARGE_END = 616, S_CHARGE = SL - 40;
const youCharge = (t: number) => lerp(youRoot(601), S_CHARGE, ease.inOut(clamp((t - 602) / (CHARGE_END - 602))));
const youAfter = (t: number): St => {
  const s0 = S_CHARGE, s1 = S_LIFT, sc = ysc(t);
  const sr = t < LIFT.stand ? s0 : lerp(s0, s1, ease.inOut(clamp((t - LIFT.stand) / (LIFT.walkB - LIFT.stand))));
  const g = gp(sr);
  let p: Pose;
  const upright = { ...PUSH_D(), lean: 30, hip: [6, -150] as V, hN: [70, -30] as V, hF: [66, -10] as V };
  if (t < 626) p = upright;
  else if (t < LIFT.stand) p = mixPose(upright, STAND_LOOK(t), sm(626, LIFT.stand, t));
  else if (t < LIFT.walkB) { const d = (sr - s0) * Math.cos(theta(sr)); const w = walk(d / (2 * STRIDE * S_YOU), 0.8); p = { ...w, head: -18, lean: 8 }; }
  else if (t < LIFT.squat) p = mixPose(walk(((s1 - s0) * Math.cos(theta(s1))) / (2 * STRIDE * S_YOU), 0.8), STAND_LOOK(t), sm(LIFT.walkB, LIFT.squat, t));
  else {
    const c = liftCore(t).c, R = coreRad(t);
    const sq = SQUAT(), pr = PRESS(t);
    const down = sm(LIFT.squat, LIFT.grip, t), up = sm(LIFT.grip + 2, LIFT.up, t);
    let base = mixPose(STAND_LOOK(t), sq, down);
    base = mixPose(base, pr, up);
    const nearT: V = [lerp(c[0] - R * 0.92, c[0] - R * 0.1, up), lerp(c[1] + R * 0.3, c[1] + R * 0.99, up)];
    const farT: V = [c[0] - R * 0.86, c[1] + R * 0.5];
    const hN = handLocal(base, nearT, t), hFgrip = handLocal(base, farT, t);
    const hF: V = [lerp(lerp(base.hF[0], hFgrip[0], down), pr.hF[0], up), lerp(lerp(base.hF[1], hFgrip[1], down), pr.hF[1], up)];
    p = { ...base, hN: down > 0.01 ? lerpV2(base.hN, hN, Math.min(1, down * 1.5)) : base.hN, hF };
  }
  const fy = (fx: number) => (gp(sr + (fx * sc) / Math.cos(theta(sr)))[1] - g[1]) / sc;
  p = { ...p, fN: [p.fN[0], p.fN[1] + fy(p.fN[0])], fF: [p.fF[0], p.fF[1] + fy(p.fF[0])] };
  if (t < 626) p = mixPose(youStateRaw(CHARGE_END - 0.01).pose, p, sm(CHARGE_END, 626, t));
  return { x: g[0], y: g[1], pose: p, s: sc, sRoot: sr, gs: -Math.tan(theta(sr)), lane: FRONT_D };
};
const SWITCHES = [7 * B, 10.5 * B, 12 * B, 29 * B];
/** feet glide (with a small lift) for 6 frames whenever the foot logic changes mode, so they never snap */
export const youState = (t: number): St => {
  const st = youStateRaw(t);
  const ts = SWITCHES.find((q) => t >= q && t < q + 6);
  if (ts === undefined) return st;
  const old = youStateRaw(ts - 0.01), u = ease.inOut((t - ts) / 6), lift = 18 * Math.sin(Math.PI * u);
  const toW = (s: St, f: V): V => [s.x + f[0] * s.s, s.y + f[1] * s.s];
  const mix = (a: V, b: V): V => { const w: V = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - lift * st.s]; return [(w[0] - st.x) / st.s, (w[1] - st.y) / st.s]; };
  return { ...st, pose: { ...st.pose, fN: mix(toW(old, old.pose.fN), toW(st, st.pose.fN)), fF: mix(toW(old, old.pose.fF), toW(st, st.pose.fF)) } };
};
const youStateRaw = (t: number): St => {
  if (t >= CHARGE_END) return youAfter(t);
  const { p, mode } = youBody(t);
  const L = youLane(t), sc = ysc(t);
  const sr = t >= 601 ? youCharge(t) : youRoot(t), rw = gp(sr, L);
  let pose = handsOn(p, rw, sc, youC(t), youR(t));
  if (mode === "cycle") {
    const fN = stepFoot(t, CYCLES, youRoot, youMacro, 0, sc), fF = stepFoot(t, CYCLES, youRoot, youMacro, 1, sc);
    pose = { ...pose, fN: footLocal(sr, fN.s, L, sc, fN.lift), fF: footLocal(sr, fF.s, L, sc, fF.lift) };
  } else pose = groundFeet(pose, sr, L, sc);
  if (t >= 601) {
    // the last drive: arms extend as the ball leaves him
    const bc = youC(t), r = youR(t), sh = solvePose(pose).sh, shW: V = [rw[0] + sh[0] * sc, rw[1] + sh[1] * sc];
    const d = Math.hypot(bc[0] - shW[0], bc[1] - shW[1]) - r;
    const e = clamp((d - 4) / 60);
    if (e > 0) pose = { ...pose, hN: [Math.min(130, pose.hN[0] + d * 0.6 * e), pose.hN[1] - 10 * e], hF: [Math.min(124, pose.hF[0] + d * 0.6 * e), pose.hF[1]] };
    const k = sm(604, 609, t);
    if (k > 0) { const rp = run((t - 602) * 0.13); pose = mixPose(pose, groundFeet({ ...rp, lean: 32, head: -12 }, sr, L, sc), k); }
  }
  return { x: rw[0], y: rw[1], pose, s: sc, sRoot: sr, gs: -Math.tan(theta(sr)), lane: L };
};
const fx = (st: St) => (st.flip ? -1 : 1) * (st.sx ?? 1);
export const headOf = (st: St): V => { const j = solvePose(st.pose); return [st.x + fx(st) * j.head[0] * st.s, st.y + j.head[1] * st.s]; };
export const chestOf = (st: St): V => { const j = solvePose(st.pose); return [st.x + fx(st) * lerp(j.hip[0], j.sh[0], 0.7) * st.s, st.y + lerp(j.hip[1], j.sh[1], 0.7) * st.s]; };
export const handOf = (st: St): V => { const j = solvePose(st.pose); return [st.x + fx(st) * j.wN[0] * st.s, st.y + j.wN[1] * st.s]; };
export const feetOf = (st: St): V[] => { const j = solvePose(st.pose); return [j.aN, j.aF].map((a) => [st.x + fx(st) * a[0] * st.s, st.y + a[1] * st.s] as V); };
export const youHead = (t: number) => headOf(youState(t));
export const youChest = (t: number) => chestOf(youState(t));
export const youFeet = (t: number) => feetOf(youState(t));
export const youSlides = (t: number) => t >= 29 * B && t < 566;

// ---------------------------------------------------------------- a generic pusher (two hands, effort cycles)
const pushPose = (u: number, t: number, load: number, seed: number): Pose => {
  const tr = Math.sin(t * 2.4 + seed) * 1.2 * load;
  let p: Pose;
  if (u < 0.3) p = mixPose(BRACE(t, 0), PUSH_G(), ease.inOut(u / 0.3));
  else if (u < 0.68) p = mixPose(PUSH_G(), PUSH_D(), ease.inOut((u - 0.3) / 0.38));
  else p = mixPose(PUSH_D(), BRACE(t, load), 0.6 * ease.inOut((u - 0.68) / 0.32));
  return { ...p, hip: [p.hip[0], p.hip[1] + tr] };
};

// ---------------------------------------------------------------- DISCIPLINE (gold, back lane)
export const disLane = (t: number) => laneAt(DIS_D, t);
export const disR = (t: number) => OR * disLane(t).k;
export const disC = (t: number): V => ballC(disS(t), disR(t), disLane(t));
const DIS_SPIRIT = 572;
const disPose = (t: number): Pose => {
  const { u } = disCycle(t);
  const stuck = sm(462, 476, t);
  let p = pushPose(u, t, 0.6 + 1.2 * stuck, 2);
  if (stuck > 0) p = mixPose(p, BRACE(t, 1.8), 0.55 * stuck);
  const weak = sm(DIS_SPIRIT, DIS_SPIRIT + 14, t);
  if (weak > 0) p = { ...p, lean: p.lean - 6 * weak, head: lerp(p.head, t >= DROP ? -34 : 44, weak) };
  return p;
};
const disRoot = (t: number) => { const L = disLane(t), sc = S_OTH * L.k; return solveRoot(disC(t), disR(t), disS(t), L, sc, disPose(t)); };
export const disState = (t: number): OSt => {
  const L = disLane(t), sc = S_OTH * L.k, p = disPose(t);
  const sr = disRoot(t), rw = gp(sr, L);
  let pose = handsOn(p, rw, sc, disC(t), disR(t));
  if (t < 32 * B) {
    const C = DIS_C;
    const fN = stepFoot(t, C, disRoot, disMacro, 0, sc), fF = stepFoot(t, C, disRoot, disMacro, 1, sc);
    pose = { ...pose, fN: footLocal(sr, fN.s, L, sc, fN.lift), fF: footLocal(sr, fF.s, L, sc, fF.lift) };
  } else pose = groundFeet({ ...pose, fN: [HOME_N, 0], fF: [HOME_F, 0] }, sr, L, sc);
  return { x: rw[0], y: rw[1], pose, s: sc, sRoot: sr, gs: -Math.tan(theta(sr)), lane: L, grey: sm(DIS_SPIRIT, DIS_SPIRIT + 12, t), glow: 0.9 };
};

// ---------------------------------------------------------------- MOTIVATION (blue): sprints, dies at 60 M, lets go, sits
export const motLane = (t: number) => laneAt(MOT_D, t);
const MOT_SPIRIT = 553;
export const motBall = (t: number): { c: V; r: number; lane: Lane; s: number } => {
  const s = motS(t), b = boost(t), l0 = motBallLane(t, s), lane = { k: l0.k * b, lift: l0.lift * b };
  const r = OR * lane.k, c = ballC(s, r, lane);
  return { c: [c[0], c[1] - (t >= MOT_LET ? motHop(s) * lane.k : 0)], r, lane, s };
};
const motPushPose = (t: number): Pose => {
  if (t < 152) {
    const { u } = motCycle(t);
    const p = pushPose(u, t, 0.3, 5);
    return { ...p, lean: p.lean + 8, head: p.head - 8, hip: [p.hip[0] + 8, p.hip[1] - 6] };
  }
  // dying: sagging, head hanging, knees going
  const k = sm(150, 166, t);
  const p = mixPose(pushPose(motCycle(Math.min(t, 165.9)).u, t, 0.8, 5), BRACE(t, 2.5), k);
  return { ...p, head: lerp(p.head, 52, k), hip: [p.hip[0] - 10 * k, p.hip[1] + 14 * k] };
};
const motRoot = (t: number) => { const L = motLane(t), sc = S_OTH * L.k, mb = motBall(t); return solveRoot(mb.c, mb.r, mb.s, L, sc, motPushPose(t)); };
export const motState = (t: number): OSt => {
  const L = motLane(t), sc = S_OTH * L.k;
  const grey = sm(MOT_SPIRIT, MOT_SPIRIT + 12, t);
  if (t < MOT_LET) {
    const mb = motBall(t), p = motPushPose(t);
    const sr = motRoot(t), rw = gp(sr, L);
    let pose = handsOn(p, rw, sc, mb.c, mb.r);
    if (t < 166) {
      const C = MOT_C;
      const fN = stepFoot(t, C, motRoot, motMacro, 0, sc), fF = stepFoot(t, C, motRoot, motMacro, 1, sc);
      pose = { ...pose, fN: footLocal(sr, fN.s, L, sc, fN.lift), fF: footLocal(sr, fF.s, L, sc, fF.lift) };
    } else {
      const fN = stepFoot(165.99, MOT_C, motRoot, motMacro, 0, sc), fF = stepFoot(165.99, MOT_C, motRoot, motMacro, 1, sc);
      pose = { ...pose, fN: footLocal(sr, fN.s, L, sc), fF: footLocal(sr, fF.s, L, sc) };
    }
    return { x: rw[0], y: rw[1], pose, s: sc, sRoot: sr, gs: -Math.tan(theta(sr)), lane: L, grey: 0, glow: 0.9 };
  }
  const dt = t - MOT_LET, s0 = motRoot(MOT_LET - 0.01);
  const sr = s0 - 70 * ease.out(clamp(dt / 12)), rw = gp(sr, L);
  let p: Pose;
  const lastP = motState(MOT_LET - 0.01).pose, lg = groundFeet(LETGO(), sr, L, sc), sl = groundFeet(SIT_SLUMP(t), sr, L, sc);
  if (dt < 12) p = mixPose(lastP, lg, ease.out(dt / 8));
  else if (dt < 30) p = mixPose(lg, sl, sm(12, 30, dt));
  else if (t < DROP + 10) p = SIT_SLUMP(t);
  else p = mixPose(SIT_SLUMP(t), SIT_LOOK(t, 1), sm(DROP + 10, DROP + 40, t));
  if (dt >= 30) p = groundFeet(p, sr, L, sc);
  return { x: rw[0], y: rw[1], pose: p, s: sc, sRoot: sr, gs: -Math.tan(theta(sr)), lane: L, grey, glow: 0.8 };
};

// ---------------------------------------------------------------- TALENT (purple): laughs, strolls one-handed, sleeps, slips
export const talLane = (t: number) => laneAt(TAL_D, t);
export const talR = (t: number) => OR * talLane(t).k;
const TAL_SPIRIT = 549;
/** the ball hops over him when he has slid to a stop */
const talHop = (t: number) => { const u = (t - TAL_HOP) / 22; return u > 0 && u < 1 ? 4 * 260 * u * (1 - u) : 0; };
export const talBall = (t: number): V => { const L = talLane(t), c = ballC(talS(t), talR(t), L); return [c[0], c[1] - talHop(t) * L.k]; };
/** the wedge stone: under his ball while he chats (0-58) and while he sleeps (274-391); kicked away twice */
export const talWedge = (t: number): { p: V; a: number; op: number } | null => {
  const L = talLane(t), r = talR(t);
  const at = (s: number, flyT: number | null): { p: V; a: number; op: number } => {
    const base = gp(s - r * 0.62, L);
    if (flyT === null || t < flyT) return { p: base, a: 0, op: 1 };
    const d = t - flyT;
    return { p: [base[0] - 9 * d * L.k, base[1] - (10 * d - 0.9 * d * d) * L.k], a: -d * 24, op: 1 - sm(14, 24, d) };
  };
  if (t < 72) return at(talS(0), 58);
  if (t >= 274 && t < 420) return at(talS(274), 391);
  return null;
};
const ONEHAND = (t: number, yawn: number): Pose => {
  const w = walk(0, 0.9);
  const hf: V = lerpV2(w.hF, [-20, -AR + 26], yawn);
  return { ...w, lean: 22 - 8 * yawn, head: lerp(4, -30, yawn), hF: hf, elbow: yawn > 0.5 ? -1 : 1 };
};
const LIE_TOP = (t: number): Pose => ({ hip: [0, 8 + Math.sin(t * 0.12) * 2], lean: -100, head: -14, hN: [-34, -26], hF: [-24, -40], elbow: -1, fN: [176, 30], fF: [112, -40] });
const SIT_UP = (t: number): Pose => ({ hip: [0, -10], lean: 6, head: -16 + Math.sin(t * 1.3) * 4, hN: [70, -70], hF: [-56, -64], elbow: -1, fN: [110, -6], fF: [100, -20] });
const LAUGH = (t: number): Pose => {
  const b = Math.abs(Math.sin(t * 0.55));
  return { hip: [0, -H + b * 6], lean: -6 - 6 * b, head: -16 - 16 * b, hN: [AR - 8, 34], hF: [-60, 10], elbow: 1, fN: [22, 0], fF: [-26, 0] };
};
type TalPhase = { pose: Pose; sr: number; flip: boolean; pos?: V; feetGround?: boolean; sx?: number };
let _talStop: { s: number; v: number } | null = null;
const talSlideRoot = (t: number) => {
  const L = talLane(t), sc = S_OTH * L.k;
  return solveRoot(talBall(t), talR(t), talS(t), L, sc, PRONE(t, 0.4), 92);
};
const talStopInfo = () => {
  if (_talStop) return _talStop;
  const a = talSlideRoot(TAL_HOP - 1), b = talSlideRoot(TAL_HOP);
  return (_talStop = { s: b, v: Math.max(0, a - b) });
};
const talPhase = (t: number): TalPhase => {
  const L = talLane(t), sc = S_OTH * L.k, r = talR(t), bc = talBall(t), sb = talS(t);
  if (t < 46) {
    // leaning back on his chocked ball, laughing and pointing down at YOU
    const sr = solveRoot(bc, r, sb, L, sc, ONEHAND(t, 0), 96);
    let p = LAUGH(t);
    if (t > 40) p = mixPose(p, { ...STAND_LOOK(t), head: 0 }, sm(40, 46, t));
    const rw = gp(sr, L);
    p = { ...p, hF: handTo(p, rw, sc, [bc[0] - r * 0.96, bc[1] + r * 0.1], true) };
    return { pose: p, sr, flip: true, feetGround: true, sx: t > 43 ? Math.max(0.12, Math.abs(Math.cos((Math.PI * (t - 43)) / 6))) : 1 };
  }
  if (t < 268) {
    // turns, kicks the wedge off (58) and strolls it up with ONE hand; a yawn while he overtakes (90-126)
    const yawn = sm(92, 100, t) * (1 - sm(118, 126, t));
    const d = Math.max(0, sb - talS(58)) * Math.cos(theta(sb));
    const w = walk(d / (2 * STRIDE * 0.9 * sc) + 0.1, 0.9);
    let p = { ...ONEHAND(t, yawn), fN: w.fN, fF: w.fF, hip: [w.hip[0], w.hip[1]] as V };
    if (t < 58) p = mixPose({ ...STAND_LOOK(t), head: 0 }, p, sm(46, 58, t));
    if (t < 49) { const sr0 = solveRoot(bc, r, sb, L, sc, p, 96); return { pose: handsOn(p, gp(sr0, L), sc, bc, r, false, "N"), sr: sr0, flip: false, feetGround: true, sx: Math.max(0.12, Math.abs(Math.cos((Math.PI * (t - 43)) / 6))) }; }
    if (t >= 58 && t < 64) { const k = Math.sin(Math.PI * (t - 58) / 6); p = { ...p, fN: [lerp(p.fN[0], 110, k), lerp(p.fN[1], -30, k)] }; }
    const sr = solveRoot(bc, r, sb, L, sc, p, 96);
    return { pose: handsOn(p, gp(sr, L), sc, bc, r, false, "N"), sr, flip: false, feetGround: true };
  }
  const restS = talS(268);
  const groundRoot = solveRoot(talBall(268), r, restS, L, sc, ONEHAND(t, 0), 96);
  if (t < 280) {
    // crouches, jams the wedge under the ball
    const k = Math.sin(Math.PI * clamp((t - 268) / 12));
    const p: Pose = mixPose(talPhase(267.99).pose, { hip: [10, -96], lean: 58, head: 20, hN: [60, 110], hF: [30, 90], elbow: 1, fN: [50, 0], fF: [-60, 0] }, k);
    return { pose: p, sr: groundRoot, flip: false, feetGround: true };
  }
  // on the ball: world root positions (the ball top), climbing up / jumping down along an arc
  const topP: V = [bc[0], bc[1] - r];
  const gR = gp(groundRoot, L);
  if (t < 372) {
    if (t < 294) {
      const u = clamp((t - 280) / 14);
      const tuck: Pose = { hip: [0, -H + 20], lean: 26, head: 10, hN: [60, 60], hF: [50, 70], fN: [50, -70], fF: [36, -60] };
      const p = u < 0.5 ? mixPose(talPhase(267.99).pose, tuck, u / 0.5) : mixPose(tuck, LIE_TOP(t), (u - 0.5) / 0.5);
      const k = ease.inOut(u);
      return { pose: p, sr: groundRoot, flip: false, pos: [lerp(gR[0], topP[0], k), lerp(gR[1], topP[1], k) - Math.sin(Math.PI * k) * 90 * sc] };
    }
    return { pose: LIE_TOP(t), sr: groundRoot, flip: false, pos: topP };
  }
  if (t < 382) return { pose: mixPose(LIE_TOP(t), SIT_UP(t), ease.out((t - 372) / 5)), sr: groundRoot, flip: false, pos: topP };
  if (t < 390) {
    // jumps down behind it
    const u = clamp((t - 382) / 8), k = ease.inOut(u);
    const air: Pose = { hip: [0, -H + 20], lean: 20, head: 0, hN: [60, -40], hF: [-40, -50], fN: [40, -50], fF: [-20, -40] };
    const p = u < 0.5 ? mixPose(SIT_UP(t), air, u / 0.5) : mixPose(air, PUSH_G(), (u - 0.5) / 0.5);
    const land = solveRoot(bc, r, sb, L, sc, PUSH_G()), gL = gp(land, L);
    if (u >= 0.999) return { pose: handsOn(p, gL, sc, bc, r), sr: land, flip: false, feetGround: true };
    return { pose: p, sr: land, flip: false, pos: [lerp(topP[0], gL[0], k), lerp(topP[1], gL[1], k) - Math.sin(Math.PI * k) * 70 * sc] };
  }
  if (t < TAL_SLIP) {
    // frantic push: legs spin in the mud
    const rp = run((t - 390) * 0.16);
    const p: Pose = { ...PUSH_D(), lean: 58, head: 6, fN: [rp.fN[0] * 0.6 + 20, Math.min(0, rp.fN[1] * 0.5)], fF: [rp.fF[0] * 0.6 - 40, Math.min(0, rp.fF[1] * 0.5)] };
    const sr = solveRoot(bc, r, sb, L, sc, p);
    return { pose: handsOn(p, gp(sr, L), sc, bc, r), sr, flip: false, feetGround: true };
  }
  if (t < TAL_HOP) {
    // slipped: flat on his front, swept down the slope by his own ball
    const k = ease.out(clamp((t - TAL_SLIP) / 6));
    const fl = Math.sin(t * 1.4) * 18;
    const p0 = PRONE(t, 0.4);
    const p = mixPose({ ...PUSH_D(), fN: [70, -50], fF: [-120, -40] }, { ...p0, fN: [p0.fN[0], -Math.max(0, fl)], fF: [p0.fF[0], -Math.max(0, -fl)] }, k);
    const sr = solveRoot(bc, r, sb, L, sc, p, lerp(10, 92, k));
    return { pose: handsOn(p, gp(sr, L), sc, bc, r), sr, flip: false, feetGround: true };
  }
  // the ball has hopped over him: he slides to a stop, covers his head, then sits up dazed; later mocks, then looks up
  const st = talStopInfo(), dt = t - TAL_HOP, dec = 3.2, tS = st.v / dec, q = Math.min(dt, tS);
  const sr = st.s - (st.v * q - 0.5 * dec * q * q);
  let p: Pose;
  const cover: Pose = { ...PRONE(t, 0), hN: [-10, -40], hF: [-20, -30], elbow: -1 };
  if (t < 446) p = mixPose(talPhase(TAL_HOP - 0.01).pose, cover, sm(TAL_HOP, TAL_HOP + 6, t));
  else if (t < 462) p = mixPose(cover, SIT_LOOK(t, 0), sm(446, 462, t));
  else if (t < 549) p = mixPose(SIT_LOOK(t, 0), SIT_MOCK(t, 0), sm(488, 500, t) * (1 - sm(541, 549, t)));
  else if (t < 630) p = mixPose(SIT_LOOK(t, 0), SIT_SLUMP(t), sm(552, 566, t) * (1 - sm(606, 630, t)));
  else p = mixPose(SIT_LOOK(t, 0), SIT_HOW(t), sm(634, 642, t) * (1 - sm(676, 690, t)));
  return { pose: p, sr, flip: false, feetGround: true };
};
export const talState = (t: number): OSt => {
  const L = talLane(t), sc = S_OTH * L.k, ph = talPhase(t);
  const g = ph.pos ?? gp(ph.sr, L);
  const pose = ph.feetGround && !ph.pos ? groundFeet(ph.pose, ph.sr, L, sc, ph.flip) : ph.pose;
  return { x: g[0], y: g[1], pose, s: sc, flip: ph.flip, sx: ph.sx, sRoot: ph.sr, gs: ph.pos ? 0 : -Math.tan(theta(ph.sr)), lane: L, grey: sm(TAL_SPIRIT, TAL_SPIRIT + 12, t), glow: 0.9 };
};

// ---------------------------------------------------------------- the three spirits (screen-space paths are built in scene.tsx)
export const SPIRITS = [
  { id: "tal" as const, color: COL.tal, core: "#efe2ff", leave: TAL_SPIRIT, enter: 567 },
  { id: "mot" as const, color: COL.mot, core: "#e2f0ff", leave: MOT_SPIRIT, enter: 580 },
  { id: "dis" as const, color: COL.dis, core: "#fff6dc", leave: DIS_SPIRIT, enter: 592 },
];
