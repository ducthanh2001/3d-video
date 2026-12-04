// Neon stick figures on the slope + the PUSH: a contact solver keeps the shoulder ON the boulder, both hands planted on its
// surface, the feet planted in the world with short gripping steps (one per effort cycle), knees buckling, trembling.
import React from "react";
import { V, clamp, ease, hash, lerp, poly } from "../../kit/core";
import { BONE, HIP_H, Joints, Pose, STRIDE, mixPose, solvePose, walk } from "../../kit/hero";
import {
  B, BACK, CO, CYCLES, DROP, FRONT, LA, LB, LC, LD, Lane, OR, OTHERS, Other, SL, TA, THROWS, ballC, cycleAt, gp, otherS, sm, youC, youMacro, youR, youS,
} from "./tl";

const H = HIP_H;
export const S_YOU = 1.15;

// ---------------------------------------------------------------- drawing
/** a glowing neon figure (wide halo, coloured tube, white-hot core, hollow dark head). grey 0..1 = flat grey, no glow (a quitter) */
export type FigProps = {
  x: number; y: number; pose: Pose; s: number; flip?: boolean; op?: number; color: string; core?: string; glow?: number;
  grey?: number; label?: { text: string; color: string; a?: number }; flame?: number; t?: number; gs?: number; tube?: number;
};
const mixHex = (a: string, b: string, k: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], k))).join(",")})`;
};
export const Fig: React.FC<FigProps> = ({ x, y, pose, s, flip, op = 1, color, core = "#fff6ea", glow = 1, grey = 0, label, flame = 0, t = 0, gs = -TA, tube = 1 }) => {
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
    <g opacity={op} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${((flip ? -1 : 1) * s).toFixed(4)} ${s.toFixed(4)})`}>
      {flame > 0 && <g opacity={flame * (0.75 + 0.25 * Math.sin(t * 0.9))}>{layer(70, color, { filter: "url(#wt-b30)" })}</g>}
      {gl > 0.02 && layer(36, col, { filter: "url(#wt-b16)", opacity: 0.55 * gl })}
      {gl > 0.02 && layer(17, col, { filter: "url(#wt-b6)", opacity: 0.9 * Math.min(1, gl) })}
      <circle cx={hx} cy={hy} r={R - 4} fill="#0d0d10" opacity={0.92} />
      {layer(9 * tube + 4, "#060607", { opacity: 0.6 })}
      {layer(9 * tube, col)}
      {layer(3.6 * tube, cor, { opacity: 1 - 0.6 * grey })}
      {label && (
        <g transform={`translate(${hx} ${hy - R - 24}) scale(${(flip ? -1 : 1) / Math.max(0.55, s) * 0.85} ${1 / Math.max(0.55, s) * 0.85})`} opacity={label.a ?? 1}>
          <text x={0} y={0} textAnchor="middle" fontFamily='Georgia, "Times New Roman", serif' fontWeight={700} fontSize={38} letterSpacing={3} fill={label.color} stroke="#000" strokeWidth={5} paintOrder="stroke">{label.text}</text>
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- poses (facing +x = uphill)
/** gathering: hips drop and back, knees load */
export const PUSH_G = (): Pose => ({ hip: [-4, -132], lean: 42, head: 16, hN: [60, 0], hF: [60, 20], elbow: 1, fN: [40, -20], fF: [-72, 37] });
/** driving: long straight back leg, body ~50 deg, head down */
export const PUSH_D = (): Pose => ({ hip: [14, -150], lean: 50, head: 12, hN: [60, 0], hF: [60, 20], elbow: 1, fN: [40, -20], fF: [-72, 37] });
/** being dragged back: compressed, heels digging */
export const DRAG = (): Pose => ({ hip: [-14, -112], lean: 34, head: 26, hN: [60, 0], hF: [60, 20], elbow: 1, fN: [62, -31], fF: [-50, 26] });
/** bracing with one shoulder, knees buckling */
export const BRACE = (t: number, k = 1): Pose => ({ hip: [-8, -122 + Math.sin(t * 1.7) * 3 * k], lean: 44 + Math.sin(t * 2.3) * 1.6 * k, head: 30, hN: [60, 0], hF: [60, 20], elbow: 1, fN: [52, -26], fF: [-70, 36] });
/** quitters */
const LETGO = (): Pose => ({ hip: [-10, -H + 8], lean: -12, head: -10, hN: [40, -60], hF: [-30, -50], elbow: -1, fN: [26, -13], fF: [-60, 30] });
const SIT_MOCK = (t: number, i: number, point: number): Pose => {
  const b = Math.abs(Math.sin(t * 0.38 + i * 1.3));
  return { hip: [0, -12], lean: -14 - b * 6, head: -16 - b * 8, hN: lerpV2([28, 70], [BONE.uArm + BONE.fArm - 8, -46], point), hF: [26, 72 + b * 4], elbow: point > 0.5 ? 1 : -1, fN: [92, -40], fF: [104, -46] };
};
const SIT_LOOK = (t: number, i: number): Pose => ({ hip: [0, -12], lean: -10, head: -30 + Math.sin(t * 0.05 + i) * 2, hN: [36, 74], hF: [44, 70], elbow: 1, fN: [92, -12], fF: [106, -12] });
const lerpV2 = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

// ---------------------------------------------------------------- solver
const shoulderLocal = (p: Pose): V => solvePose({ ...p }).sh;
/** root arc length so that the shoulder rests on the ball surface (distance r + gap from its centre) */
export const solveRoot = (bc: V, r: number, sBall: number, L: Lane, sc: number, p: Pose, gap = 10): number => {
  const sh = shoulderLocal(p);
  const f = (s: number) => { const g = gp(s, L); return Math.hypot(g[0] + sh[0] * sc - bc[0], g[1] + sh[1] * sc - bc[1]) - (r + gap * sc); };
  let lo = sBall - (3 * r) / L.k - 500, hi = sBall;
  for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
};
/** both hands planted on the ball surface either side of the shoulder (palms on the stone, elbows folded) */
export const handsOn = (p: Pose, rootW: V, sc: number, bc: V, r: number, flip = false): Pose => {
  const sh = shoulderLocal(p), shW: V = [rootW[0] + (flip ? -1 : 1) * sh[0] * sc, rootW[1] + sh[1] * sc];
  const a = Math.atan2(shW[1] - bc[1], shW[0] - bc[0]);
  const at = (d: number, rr: number): V => { const w: V = [bc[0] + Math.cos(a + d) * (r + rr * sc), bc[1] + Math.sin(a + d) * (r + rr * sc)]; return [((w[0] - shW[0]) / sc) * (flip ? -1 : 1), (w[1] - shW[1]) / sc]; };
  const k = 160 / Math.max(120, r / sc); // hands spread a fixed distance along the surface
  return { ...p, hN: at(0.4 * k, 5), hF: at(-0.42 * k, 4) };
};
/** a foot planted at arc length sf, seen from a root at sr */
const footLocal = (sr: number, sf: number, L: Lane, sc: number, lift = 0): V => {
  const a = gp(sr, L), b = gp(sf, L);
  return [(b[0] - a[0]) / sc, (b[1] - a[1]) / sc - lift];
};
const HOME_N = 40, HOME_F = -72;
const dS = (local: number, L: Lane, sc: number) => (local * sc) / (L.k * CO);

// ---------------------------------------------------------------- YOU
export type St = { x: number; y: number; pose: Pose; s: number; flip?: boolean; sRoot: number; gs?: number };
/** body pose (without hands/feet) at time t, + whether the feet are planted per cycle */
const youBody = (t: number): { p: Pose; mode: "cycle" | "follow" | "free" } => {
  const tr = (k: number) => Math.sin(t * 2.6) * k; // trembling
  if ((t < 182) || (t >= 188 && t < 228) || (t >= 318 && t < 549)) {
    const { u } = cycleAt(t);
    const load = t < 182 ? 0.6 + 0.4 * sm(0, 170, t) : t < 228 ? 0.4 : 0.8;
    let p: Pose;
    if (u < 0.3) p = mixPose(BRACE(t, 0), PUSH_G(), ease.inOut(u / 0.3));
    else if (u < 0.68) p = mixPose(PUSH_G(), PUSH_D(), ease.inOut((u - 0.3) / 0.38));
    else { const k = ease.inOut((u - 0.68) / 0.32); p = mixPose(PUSH_D(), BRACE(t, load), k * 0.7); }
    p = { ...p, hip: [p.hip[0], p.hip[1] + tr(1.4 * load)], lean: p.lean + tr(0.8 * load) };
    return { p, mode: "cycle" };
  }
  if (t < 188) return { p: mixPose(BRACE(t, 0.6), PUSH_G(), sm(182, 188, t)), mode: "follow" };
  if (t < 268) return { p: mixPose(PUSH_D(), DRAG(), sm(228, 240, t)), mode: "follow" };
  if (t < 318) return { p: mixPose(DRAG(), BRACE(t, 1.2), sm(268, 290, t)), mode: "follow" };
  if (t < 586) return { p: t < 566 ? mixPose(PUSH_D(), DRAG(), sm(549, 556, t)) : mixPose(DRAG(), BRACE(t, 2.4), sm(562, 574, t)), mode: "follow" };
  if (t < 598) return { p: mixPose(BRACE(t, 2.4), PUSH_G(), sm(586, 598, t)), mode: "follow" };
  if (t < 612) return { p: mixPose(PUSH_G(), { ...PUSH_D(), lean: 56, hip: [24, -130] }, ease.out((t - 598) / 8)), mode: "follow" };
  return { p: PUSH_D(), mode: "free" };
};
const youRoot = (t: number) => {
  const { p } = youBody(t);
  return solveRoot(youC(t), youR(t), youS(t), FRONT, S_YOU, p);
};
/** foot arc length for foot 0 (near/front) or 1 (far/back) */
const youFoot = (t: number, which: 0 | 1): { s: number; lift: number } => {
  const home = which === 0 ? HOME_N : HOME_F;
  const { mode } = youBody(t);
  if (mode !== "cycle") return { s: youRoot(t) + dS(home, FRONT, S_YOU), lift: 0 };
  const { i, c0, c1 } = cycleAt(t);
  // this foot steps during the gather of cycles with parity == which; find its last step
  let k = i;
  while (k >= 0 && (((k % 2) + 2) % 2) !== which) k--;
  const sc0 = CYCLES[k] ?? c0, sc1 = CYCLES[k + 1] ?? c1, st = sc0, se = sc0 + 0.3 * (sc1 - sc0);
  const target = youRoot(se) + dS(home, FRONT, S_YOU) + 0.5 * (youMacro(sc1) - youMacro(sc0));
  if (t >= se) return { s: target, lift: 0 };
  const prevC0 = CYCLES[k - 2], prevC1 = CYCLES[k - 1];
  const prev = prevC0 !== undefined && prevC1 !== undefined ? youRoot(prevC0 + 0.3 * (prevC1 - prevC0)) + dS(home, FRONT, S_YOU) + 0.5 * (youMacro(prevC1) - youMacro(prevC0)) : target;
  const v = clamp((t - st) / (se - st));
  return { s: lerp(prev, target, ease.inOut(v)), lift: 20 * Math.sin(Math.PI * v) };
};
// after the drop: stands up, walks to the gold core, squats, and presses the 1,000 KG core overhead with ONE arm (= STRENGTH)
const STAND_LOOK = (t: number): Pose => ({ hip: [0, -H + Math.sin(t * 0.09) * 1.5], lean: -4, head: -26 + Math.sin(t * 0.05) * 2, hN: [16, BONE.uArm + BONE.fArm - 12], hF: [-10, BONE.uArm + BONE.fArm - 12], fN: [20, 0], fF: [-24, 0] });
export const CORE_R = 128;
export const LIFT = { stand: 632, walkB: 662, squat: 668, grip: 682, up: 698 };
const SQUAT = (): Pose => ({ hip: [-8, -H * 0.56], lean: 30, head: 8, hN: [40, 120], hF: [50, 120], elbow: -1, fN: [34, 0], fF: [-34, 0] });
const PRESS = (t: number): Pose => ({ hip: [0, -H + Math.sin(t * 0.11) * 2], lean: -6, head: -22, hN: [6, -(BONE.uArm + BONE.fArm - 6)], hF: [-40, -36], elbow: -1, fN: [30, 0], fF: [-34, 0] });
const sLift = () => youS(612) - CORE_R - 66;
const rootW = (): V => gp(sLift());
/** world point of a hand target expressed in shoulder-relative local coords for pose p */
const handLocal = (p: Pose, target: V): V => { const r = rootW(), sh = solvePose(p).sh; return [(target[0] - r[0]) / S_YOU - sh[0], (target[1] - r[1]) / S_YOU - sh[1]]; };
const coreRest = (): V => [youC(612)[0], gp(SL)[1] - CORE_R];
const coreTop = (t: number): V => {
  const p = PRESS(t), r = rootW(), j = solvePose(p);
  return [r[0] + (j.sh[0] + p.hN[0]) * S_YOU, r[1] + (j.sh[1] + p.hN[1]) * S_YOU - CORE_R - 6];
};
/** the gold core: out of the shell -> settles on the summit -> lifted overhead */
export const liftCore = (t: number): { c: V; r: number } => {
  const r = lerp(youR(DROP) * 0.62, CORE_R, sm(604, 640, t));
  if (t < LIFT.grip + 2) {
    const a = youC(Math.min(t, 612));
    const k = ease.in(clamp((t - 612) / 26)); // drops onto the summit like the 1,000 KG it is
    return { c: [lerp(a[0], coreRest()[0], k), lerp(a[1] - 30 * sm(601, 612, t), coreRest()[1], k)], r };
  }
  const u = ease.out(clamp((t - LIFT.grip - 2) / (LIFT.up - LIFT.grip - 2)));
  const top = coreTop(t), rest = coreRest();
  const arc = Math.sin(Math.PI * u) * 60; // swings out a little as it comes up
  return { c: [lerp(rest[0], top[0], u) + arc, lerp(rest[1], top[1], u)], r };
};
const youAfter = (t: number): St => {
  const s0 = youRoot(612), s1 = sLift();
  const walkA = LIFT.stand, walkB = LIFT.walkB;
  const sr = t < walkA ? s0 : lerp(s0, s1, ease.inOut(clamp((t - walkA) / (walkB - walkA))));
  const g = gp(sr);
  const gsl = sr < SL - 10 ? -TA : 0;
  let p: Pose;
  const upright = { ...PUSH_D(), lean: 30, hip: [6, -150] as V, hN: [70, -30] as V, hF: [66, -10] as V };
  if (t < 622) p = mixPose(PUSH_D(), upright, sm(612, 622, t));
  else if (t < walkA) p = mixPose(upright, STAND_LOOK(t), sm(622, walkA, t));
  else if (t < walkB) { const d = (sr - s0) * CO; const w = walk(d / (2 * STRIDE), 0.8); p = { ...w, head: -18, lean: 8 }; }
  else if (t < LIFT.squat) p = mixPose(walk(((s1 - s0) * CO) / (2 * STRIDE), 0.8), STAND_LOOK(t), sm(walkB, LIFT.squat, t));
  else {
    // squat, both hands on the core; then drive up, the near arm locks out overhead under the core, the far fist clenches
    const c = liftCore(t).c, R = CORE_R;
    const sq = SQUAT(), pr = PRESS(t);
    const down = sm(LIFT.squat, LIFT.grip, t), up = sm(LIFT.grip + 2, LIFT.up, t);
    let base = mixPose(STAND_LOOK(t), sq, down);
    base = mixPose(base, pr, up);
    const nearT: V = up < 0.02 ? [c[0] - R * 0.92, c[1] + R * 0.3] : [lerp(c[0] - R * 0.92, c[0] - R * 0.1, up), lerp(c[1] + R * 0.3, c[1] + R * 0.99, up)];
    const farT: V = [c[0] - R * 0.86, c[1] + R * 0.5];
    const hN = handLocal(base, nearT);
    const hFgrip = handLocal(base, farT);
    const hF: V = [lerp(lerp(base.hF[0], hFgrip[0], down), pr.hF[0], up), lerp(lerp(base.hF[1], hFgrip[1], down), pr.hF[1], up)];
    p = { ...base, hN: down > 0.01 ? [lerp(base.hN[0], hN[0], Math.min(1, down * 1.5)), lerp(base.hN[1], hN[1], Math.min(1, down * 1.5))] : base.hN, hF };
  }
  // feet onto the ground
  const fy = (fx: number) => (gp(sr + (fx * S_YOU) / CO)[1] - g[1]) / S_YOU;
  p = { ...p, fN: [p.fN[0], p.fN[1] + fy(p.fN[0])], fF: [p.fF[0], p.fF[1] + fy(p.fF[0])] };
  return { x: g[0], y: g[1], pose: p, s: S_YOU, sRoot: sr, gs: gsl };
};
export const youState = (t: number): St => {
  if (t >= 612) return youAfter(t);
  const { p } = youBody(t);
  const sr = youRoot(t), rw = gp(sr);
  let pose = handsOn(p, rw, S_YOU, youC(t), youR(t));
  const fN = youFoot(t, 0), fF = youFoot(t, 1);
  pose = { ...pose, fN: footLocal(sr, fN.s, FRONT, S_YOU, fN.lift), fF: footLocal(sr, fF.s, FRONT, S_YOU, fF.lift) };
  if (t >= 598) {
    // the last drive: arms extend as the ball leaves him
    const bc = youC(t), r = youR(t), sh = solvePose(pose).sh, shW: V = [rw[0] + sh[0], rw[1] + sh[1]];
    const d = Math.hypot(bc[0] - shW[0], bc[1] - shW[1]) - r;
    if (d > 20) pose = { ...pose, hN: [Math.min(130, pose.hN[0] + d * 0.6), pose.hN[1] - 10], hF: [Math.min(124, pose.hF[0] + d * 0.6), pose.hF[1]] };
  }
  return { x: rw[0], y: rw[1], pose, s: S_YOU, sRoot: sr };
};
export const youHead = (t: number): V => { const s = youState(t), j = solvePose(s.pose); return [s.x + (s.flip ? -1 : 1) * j.head[0] * s.s, s.y + j.head[1] * s.s]; };
export const youShoulder = (t: number): V => { const s = youState(t), j = solvePose(s.pose); return [s.x + j.sh[0] * s.s, s.y + j.sh[1] * s.s]; };
export const youChest = (t: number): V => { const s = youState(t), j = solvePose(s.pose); return [s.x + lerp(j.hip[0], j.sh[0], 0.7) * s.s, s.y + lerp(j.hip[1], j.sh[1], 0.7) * s.s]; };
/** where the shoulder presses the ball: world angle from the ball centre */
export const pressAngle = (t: number) => { const c = youC(t), sh = youShoulder(t); return Math.atan2(sh[1] - c[1], sh[0] - c[0]); };
/** feet world points (for skids / mud) */
export const youFeet = (t: number): V[] => { const s = youState(t), j = solvePose(s.pose); return [j.aN, j.aF].map((a) => [s.x + a[0] * s.s, s.y + a[1] * s.s] as V); };
export const youSlides = (t: number) => (t >= 236 && t < 268) || (t >= 549 && t < 568);

// ---------------------------------------------------------------- the other pushers
export const otherSc = (o: Other) => o.lane.k * 0.98;
export const otherC = (o: Other, t: number): V => ballC(otherS(o, t), OR * o.lane.k, o.lane);
const otherPushPose = (o: Other, t: number): Pose => {
  const c = (t - o.phase * B) / B, u = c - Math.floor(c);
  const tr = Math.sin(t * 2.4 + o.s0) * 1.2;
  let p: Pose;
  if (u < 0.3) p = mixPose(BRACE(t, 0), PUSH_G(), ease.inOut(u / 0.3));
  else if (u < 0.68) p = mixPose(PUSH_G(), PUSH_D(), ease.inOut((u - 0.3) / 0.38));
  else p = mixPose(PUSH_D(), BRACE(t, 0.8), 0.6 * ease.inOut((u - 0.68) / 0.32));
  return { ...p, hip: [p.hip[0], p.hip[1] + tr] };
};
export type OSt = St & { grey: number; glow: number; sitting: boolean };
const quitRoot = (o: Other) => { const tq = o.quit - 0.01; return solveRoot(otherC(o, tq), OR * o.lane.k, otherS(o, tq), o.lane, otherSc(o), otherPushPose(o, tq)); };
/** where each quitter ends up (after the storm): sitting on the valley floor beside his own fallen boulder */
const restSeat = (o: Other) => otherS(o, 900) + 260 + (o.lane === BACK ? 40 : 0);
export const otherState = (o: Other, t: number, youX: number): OSt => {
  const L = o.lane, sc = otherSc(o);
  if (t < o.quit) {
    const p = otherPushPose(o, t), sb = otherS(o, t), bc = otherC(o, t);
    const sr = solveRoot(bc, OR * L.k, sb, L, sc, p), rw = gp(sr, L);
    let pose = handsOn(p, rw, sc, bc, OR * L.k);
    pose = { ...pose, fN: footLocal(sr, sr + dS(HOME_N, L, sc), L, sc), fF: footLocal(sr, sr + dS(HOME_F, L, sc), L, sc) };
    return { x: rw[0], y: rw[1], pose, s: sc, sRoot: sr, grey: 0, glow: 0.85, sitting: false };
  }
  const dt = t - o.quit;
  const seated = t >= DROP ? restSeat(o) : quitRoot(o) - 40;
  const sr = t >= DROP ? seated : lerp(quitRoot(o), seated, ease.out(clamp(dt / 12)));
  const rw = gp(sr, L);
  const grey = t >= DROP ? 1 : sm(o.quit + 2, o.quit + 20, t);
  const i = OTHERS.indexOf(o);
  let p: Pose;
  const faceLeft = youX < rw[0];
  if (t >= DROP) p = SIT_LOOK(t, i);
  else if (dt < 12) p = mixPose(BRACE(t, 0), LETGO(), ease.out(dt / 8));
  else if (dt < 26) p = mixPose(LETGO(), SIT_MOCK(t, i, 0), sm(12, 26, dt));
  else {
    // pointing + laughing; throws during the grind
    const th = THROWS.find((q) => q.by === i && t >= q.at - 10 && t < q.at + 8);
    p = SIT_MOCK(t, i, 0.5 + 0.5 * Math.sin(t * 0.05 + i));
    if (th) {
      const u = (t - (th.at - 10)) / 18;
      const back: V = [-70, -110], fling: V = [120, -60];
      p = { ...p, hN: u < 0.55 ? lerpV2(p.hN, back, ease.inOut(u / 0.55)) : lerpV2(back, fling, ease.out((u - 0.55) / 0.45)), elbow: 1, lean: p.lean + (u > 0.55 ? 14 : -6) };
    }
  }
  const flip = t >= DROP ? false : faceLeft;
  // feet on the ground of this lane
  const gsl = sr < 0 ? 0 : -TA;
  const fy = (fx: number) => (gp(sr + ((flip ? -fx : fx) * sc) / (L.k * (sr < 0 ? 1 : CO)), L)[1] - rw[1]) / sc;
  p = { ...p, fN: [p.fN[0], fy(p.fN[0])], fF: [p.fF[0], fy(p.fF[0])] };
  return { x: rw[0], y: rw[1], pose: p, s: sc, flip, sRoot: sr, gs: gsl, grey, glow: 0.85, sitting: dt >= 26 };
};
export const handWorld = (st: St): V => { const j = solvePose(st.pose); return [st.x + (st.flip ? -1 : 1) * j.wN[0] * st.s, st.y + j.wN[1] * st.s]; };
export const headWorld = (st: St): V => { const j = solvePose(st.pose); return [st.x + (st.flip ? -1 : 1) * j.head[0] * st.s, st.y + j.head[1] * st.s]; };

// ---------------------------------------------------------------- the spirits
/** MOTIVATION: runs in, pushes beside him (the ball surges), dissolves */
export const MOT_IN = 168, MOT_GONE = 246;
const MOT_OFF: V = [70, 95];
export const motState = (t: number): (St & { op: number }) | null => {
  if (t < MOT_IN || t > MOT_GONE) return null;
  const sc = 0.97;
  const op = sm(MOT_IN, MOT_IN + 8, t) * (1 - sm(222, 246, t));
  if (t < 188) {
    // running up the slope from the lower left
    const target = youRoot(188) - 70;
    const sr = lerp(target - 520, target, ease.out((t - MOT_IN) / 20));
    const rw = gp(sr);
    const w = walk(((sr - target) * CO) / (2 * STRIDE * 0.9) + 0.25, 1.1);
    const fy = (fx: number) => (gp(sr + (fx * sc) / CO)[1] - rw[1]) / sc;
    return { x: rw[0] - MOT_OFF[0] * sm(MOT_IN, 188, t), y: rw[1] - MOT_OFF[1] * sm(MOT_IN, 188, t), pose: { ...w, lean: 18, fN: [w.fN[0], w.fN[1] + fy(w.fN[0])], fF: [w.fF[0], w.fF[1] + fy(w.fF[0])] }, s: sc, sRoot: sr, op };
  }
  const p0 = mixPose(PUSH_D(), PUSH_G(), 0.3 + 0.3 * Math.sin(t * 0.6));
  const p: Pose = { ...p0, lean: 28, hip: [p0.hip[0], -178] };
  const bc = youC(Math.min(t, 228)), r = youR(t);
  // a step further back on the hillside (drawn up-left of YOU): solve against the ball seen from that depth
  const bs: V = [bc[0] + MOT_OFF[0], bc[1] + MOT_OFF[1]];
  const sr = solveRoot(bs, r, youS(Math.min(t, 228)), FRONT, sc, p, 4);
  const rw = gp(sr);
  let pose = handsOn(p, rw, sc, bs, r);
  pose = { ...pose, fN: footLocal(sr, sr + dS(HOME_N + 10, FRONT, sc), FRONT, sc), fF: footLocal(sr, sr + dS(HOME_F - 6, FRONT, sc), FRONT, sc) };
  return { x: rw[0] - MOT_OFF[0], y: rw[1] - MOT_OFF[1], pose, s: sc, sRoot: sr, op };
};
/** WILL: walks in, a hand on his shoulder, "AGAIN.", then streams into his chest */
export const WILL_IN = 262, WILL_MERGE = 318, WILL_STREAM = 300;
export const willState = (t: number): (St & { op: number }) | null => {
  if (t < WILL_IN || t > WILL_MERGE + 2) return null;
  const sc = 0.98, tgt = youRoot(Math.min(t, 300)) - 190;
  const op = sm(WILL_IN, WILL_IN + 8, t) * (1 - sm(WILL_STREAM, WILL_STREAM + 10, t));
  const sr = lerp(tgt - 320, tgt, ease.out(clamp((t - WILL_IN) / 18)));
  const rw = gp(sr);
  const fy = (fx: number) => (gp(sr + (fx * sc) / CO)[1] - rw[1]) / sc;
  let p: Pose;
  if (t < WILL_IN + 18) { const w = walk(((sr - tgt) * CO) / (2 * STRIDE * 0.9), 0.9); p = { ...w, lean: 10 }; }
  else {
    const base: Pose = { hip: [0, -H + 4], lean: 12, head: 10, hN: [60, 20], hF: [-10, BONE.uArm + BONE.fArm - 14], elbow: 1, fN: [26, 0], fF: [-30, 0] };
    const shL = solvePose(base).sh, shW: V = [rw[0] + shL[0] * sc, rw[1] + shL[1] * sc], tg = youShoulder(t);
    const hand: V = [(tg[0] - shW[0]) / sc, (tg[1] - 6 - shW[1]) / sc];
    p = { ...base, hN: lerpV2(base.hN, hand, sm(WILL_IN + 18, WILL_IN + 28, t)) };
  }
  p = { ...p, fN: [p.fN[0], p.fN[1] + fy(p.fN[0])], fF: [p.fF[0], p.fF[1] + fy(p.fF[0])] };
  return { x: rw[0], y: rw[1], pose: p, s: sc, sRoot: sr, op };
};

// ---------------------------------------------------------------- the five NEW pushers at the very end (loop)
export const NEWBIES = [
  { lane: LD, s: 420, color: "#b98cff" }, { lane: LA, s: 560, color: "#5ee0ff" }, { lane: LB, s: 140, color: "#f2f4ff" },
  { lane: LC, s: 300, color: "#6cf09a" }, { lane: FRONT, s: 380, color: "#ff9a3c" },
];
export const newbie = (k: number, t: number) => {
  const n = NEWBIES[k], L = n.lane, sc = L.k * 0.98 * (n.lane === FRONT ? 0.8 : 1), r = OR * L.k * (n.lane === FRONT ? 0.8 : 1);
  const c = (t * 1.0 - k * 4) / B, u = c - Math.floor(c);
  const sb = n.s + 8 * (Math.floor(c) + (u < 0.3 ? 0 : u < 0.68 ? (u - 0.3) / 0.38 : 1));
  const bc = ballC(sb, r, L);
  const p0 = u < 0.3 ? mixPose(PUSH_D(), PUSH_G(), u / 0.3) : u < 0.68 ? mixPose(PUSH_G(), PUSH_D(), (u - 0.3) / 0.38) : PUSH_D();
  const sr = solveRoot(bc, r, sb, L, sc, p0), rw = gp(sr, L);
  let pose = handsOn(p0, rw, sc, bc, r);
  pose = { ...pose, fN: footLocal(sr, sr + dS(HOME_N, L, sc), L, sc), fF: footLocal(sr, sr + dS(HOME_F, L, sc), L, sc) };
  return { st: { x: rw[0], y: rw[1], pose, s: sc, sRoot: sr } as St, bc, r, rot: (sb - n.s) / (r / L.k), color: n.color };
};
export { hash, youMacro, OR as O_R };
