// Every actor's pose over time (world metres). YOU climbs a real route of holds (climbPose: one hand moves, then the
// opposite foot steps up, the hips rise: move, rest, move); the cheaters ride winch seats, cut, throw, kick and lounge; LIFE
// rides a bosun chair, then stands on the summit. The payback (600-700) runs in story time tau (slow motion).
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { stepped } from "../../kit/motion";
import { V3 } from "./cam";
import { ARM, BN, Look, Pose, actPose, movePose, rotPose } from "./rig";
import { CORNICE, CRIMP, G, LASTHOLD, MUDL, ROPE, START, SUMMIT, T, TROPHY0, WALL2_Z, keyed, lin, routeX, sm, tau } from "./tl";

const lv = (a: V, b: V, u: number): V => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];

// ================================================================= the route
export const STEP = 0.46, HOLD_Y0 = 1.05;
export const handHold = (i: number): V => { const y = HOLD_Y0 + i * STEP; return [routeX(y) + (i % 2 ? 0.25 : -0.25) + 0.1 * Math.sin(i * 2.3) + 0.05 * Math.sin(i * 5.1), y + 0.06 * Math.sin(i * 1.7)]; };
export const footHold = (i: number): V => { const y = HOLD_Y0 + i * STEP - 1.32; return [routeX(y + 1.32) + (i % 2 ? 0.2 : -0.2) + 0.08 * Math.sin(i * 3.1), y + 0.05 * Math.sin(i * 2.2)]; };
/** the climbing pose at phase phi (one move per unit): the lower hand moves over the top, then the lower foot steps up */
export const climbPose = (phi: number, o: { sway?: number; t?: number; tremble?: number } = {}): Pose => {
  const m = Math.floor(phi), u = phi - m;
  const hu = ease.inOut(clamp(u / 0.5)), fu = ease.inOut(clamp((u - 0.42) / 0.5));
  const side = ((m % 2) + 2) % 2; // 0 = the left hand moves on this move
  const a0 = handHold(m), a2 = handHold(m + 2), top = handHold(m + 1);
  const mv: V = [lerp(a0[0], a2[0], hu) + (side ? 0.12 : -0.12) * Math.sin(Math.PI * hu), lerp(a0[1], a2[1], hu) + 0.06 * Math.sin(Math.PI * hu)];
  const hL = side === 0 ? mv : top, hR = side === 0 ? top : mv;
  const f0 = footHold(m - 1), f2 = footHold(m + 1), ftop = footHold(m);
  const fm: V = [lerp(f0[0], f2[0], fu) + (side ? 0.1 : -0.1) * Math.sin(Math.PI * fu), lerp(f0[1], f2[1], fu) + 0.1 * Math.sin(Math.PI * fu)];
  // the foot that steps is the one on the same side as the moving hand (frog climbing: left hand, then left foot high-step)
  const fL = side === 0 ? fm : ftop, fR = side === 0 ? ftop : fm;
  const mh: V = lv(hL, hR, 0.5), mf: V = lv(fL, fR, 0.5);
  let hipY = mf[1] + 0.68 + 0.16 * fu;
  const shY = (h: number) => h + BN.torso;
  // keep both hands within reach of the shoulder, and the shoulder under the upper hand
  const reach = (h: V, hip: number) => Math.hypot(h[0] - mh[0] * 0.5 - mf[0] * 0.5, h[1] - shY(hip));
  for (let k = 0; k < 6; k++) { const r = Math.max(reach(hL, hipY), reach(hR, hipY)); if (r > ARM - 0.03) hipY += (r - ARM + 0.03) * 0.8; }
  hipY = Math.min(hipY, Math.max(hL[1], hR[1]) - BN.torso - 0.12);
  const sw = (o.sway ?? 1) * (side ? 0.05 : -0.05) * Math.sin(Math.PI * hu);
  const hipX = lerp(mh[0], mf[0], 0.5) + sw;
  const tr = o.tremble ? o.tremble * 0.012 * Math.sin((o.t ?? 0) * 2.7) : 0;
  return { hip: [hipX + tr, hipY], lean: -sw * 60, head: 8 - 14 * hu, hL, hR, fL, fR, eL: 1, eR: -1, kL: -1, kR: 1, z: -0.33, zh: -0.05, zf: -0.08 };
};
/** phase at which the upper hand reaches a given altitude */
export const phiAtHand = (y: number) => (y - HOLD_Y0) / STEP - 1;

// ================================================================= YOU
// frame 0: hanging from the start ledge's front edge, chin at the lip (POV); hands on the lip
export const LIP_Z = -START.d;
export const HAND_L0: V = [-3.12, 0.005], HAND_R0: V = [-2.84, 0.005];
const hang0 = (t: number): Pose => {
  const kick = Math.sin(t * 0.5) * 0.06 * (t < 40 ? 1 : 0.4), jolt = t >= T.stomp ? 0.05 * Math.exp(-(t - T.stomp) / 4) : 0;
  return { hip: [-2.98, -0.86 - jolt], lean: 0, head: -10, hL: HAND_L0, hR: HAND_R0, fL: [-3.12 + kick, -1.72], fR: [-2.86 - kick * 0.7, -1.68 + 0.04 * Math.sin(t * 0.4)], eL: 1, eR: -1, kL: -1, kR: 1, z: -0.6, zh: LIP_Z, zf: -0.55 };
};
/** the stomped hand lets go (41): pain shake by the chest, he swings on the left arm */
const oneArm = (t: number): Pose => {
  const k = t - T.slip, swing = 9 * Math.exp(-k / 22) * Math.sin(k * 0.21);
  const base: Pose = { hip: [-3.14, -0.98], lean: 0, head: 10, hL: HAND_L0, hR: [-2.92 + 0.03 * Math.sin(t * 2.4), -0.46 + 0.03 * Math.cos(t * 2.9)], fL: [-3.26, -1.82], fR: [-3.0, -1.78], eL: 1, eR: 1, kL: -1, kR: 1, z: -0.6, zh: LIP_Z, zf: -0.55 };
  return rotPose(base, HAND_L0, swing);
};
const regrab: Pose = { ...hang0(80), head: -6, hR: HAND_R0 };
const pullUp: Pose = { hip: [-2.98, -0.38], lean: 0, head: -8, hL: HAND_L0, hR: HAND_R0, fL: [-3.1, -1.1], fR: [-2.8, -1.25], eL: 1, eR: -1, kL: -1, kR: 1, z: -0.62, zh: LIP_Z, zf: -0.5 };
const mantle: Pose = { hip: [-2.95, 0.32], lean: 12, head: 12, hL: [-3.14, 0.02], hR: [-2.82, 0.02], fL: [-3.18, 0.02], fR: [-2.8, -0.6], eL: 1, eR: -1, kL: -1, kR: 1, z: -0.4, zh: -0.3, zf: -0.25 };
const standLedge: Pose = { hip: [-2.98, 0.88], lean: 0, head: -18, hL: [-3.18, 1.62], hR: [-2.72, 1.75], fL: [-3.12, 0.01], fR: [-2.84, 0.01], eL: 1, eR: -1, kL: -1, kR: 1, z: -0.25, zh: -0.04, zf: -0.18 };
/** YOU's safety rope: tied to his harness, clipped to a bolt above */
export const BOLT: V = [-2.42, 4.75];
const PHI_LEAN = phiAtHand(3.95);
const leanBack: Pose = { hip: [-2.36, 2.62], lean: -10, head: -14, hL: [-2.62, 3.2], hR: [-2.22, 3.48], fL: [-2.58, 2.05], fR: [-2.18, 1.92], eL: 1, eR: -1, kL: -1, kR: 1, z: -0.62, zh: -0.3, zf: -0.07 };
/** the fall after the cut: free fall (arms up, legs bent), caught by the small ledge at 1.15 */
export const CATCH_L: V = [-2.42, 1.17], CATCH_R: V = [-2.08, 1.16];
const catchPose = (k: number): Pose => {
  const sw = 7 * Math.exp(-k / 14) * Math.sin(k * 0.3);
  return rotPose({ hip: [-2.25, 0.1 - 0.04 * Math.exp(-k / 4)], lean: 0, head: 22, hL: CATCH_L, hR: CATCH_R, fL: [-2.38, -0.66 + 0.2 * Math.max(0, Math.sin(k * 0.6)) * Math.exp(-k / 12)], fR: [-2.12, -0.7], eL: 1, eR: -1, kL: -1, kR: 1, z: -0.36, zh: -0.1, zf: -0.12 }, lv(CATCH_L, CATCH_R, 0.5), sw);
};
const fallPose = (t: number): Pose => {
  const k = t - T.cut, d = Math.min(2.52, 0.5 * G * k * k);
  const flail = Math.sin(k * 0.9) * 0.1;
  return { hip: [-2.32 + 0.1 * Math.min(1, k / 10), 2.62 - d], lean: -6 + 10 * Math.min(1, k / 8), head: 20, hL: [-2.6 - flail, 3.3 - d * 0.92], hR: [-2.04 + flail, 3.45 - d * 0.92], fL: [-2.5, 1.95 - d * 1.02], fR: [-2.12, 1.86 - d * 1.04], eL: 1, eR: -1, kL: -1, kR: 1, z: lerp(-0.62, -0.4, Math.min(1, k / 12)), zh: -0.25, zf: -0.15 };
};
export const FALL_END = T.cut + Math.round(Math.sqrt((2 * 2.52) / G)); // 155
/** pressed flat to the wall under the falling rocks (forearm over the head), the hit shoulder jolts */
const hitJolt = (t: number) => [T.rock1, T.rock2, T.rock3].reduce((a, h) => a + (t >= h ? Math.exp(-(t - h) / 4) * Math.sin((t - h) * 0.9) : 0), 0);
/** the one-finger hang under the summit (366-600): the right index finger in the crack, the body hanging, swaying */
export const fingerSlide = (t: number) => (t < T.oneFinger ? 0 : 0.004 * sm(T.oneFinger, 420, t) + 0.018 * sm(430, 598, t) + 0.0035 * Math.sin(t * 0.7) * sm(549, 560, t));
const fingerHand = (t: number): V => [CRIMP[0], CRIMP[1] - 0.25 - fingerSlide(t)];
const oneFinger = (t: number): Pose => {
  const h = fingerHand(t), sway = 5 * Math.sin(t * 0.07 + 0.5) + 2.5 * Math.sin(t * 0.19) + (t < 400 ? 10 * Math.exp(-(t - T.oneFinger) / 12) * Math.sin((t - T.oneFinger) * 0.35) : 0);
  const reach = t > 380 && t < 549 ? Math.max(0, Math.sin((t - 380) * 0.09)) : 0;
  const coil = sm(586, 599, t);
  const p: Pose = {
    hip: [h[0] - 0.12, h[1] - 0.56 - BN.torso - 0.02 + 0.22 * coil], lean: 4, head: t > T.look && t < 590 ? 40 : -16,
    hR: h, hL: [h[0] - 0.42 + 0.1 * reach, h[1] - 0.36 + 0.62 * reach - 0.18 * coil], fL: [h[0] - 0.3, h[1] - 1.98 + 0.3 * coil], fR: [h[0] + 0.02, h[1] - 1.92 + 0.62 * coil],
    eL: 1, eR: -1, kL: -1, kR: 1, z: -0.36 + 0.12 * coil, zh: -0.08, zf: lerp(-0.22, -0.06, coil),
  };
  return rotPose(p, h, sway);
};
/** the leap (story time): from the one-finger coil, he explodes up past the edge and lands on the summit */
export const LEAP = { t0: 600, top: 618, land: 626 };
const leapPose = (s: number): Pose => {
  const h0 = fingerHand(599.9), u = clamp((s - LEAP.t0) / (LEAP.land - LEAP.t0));
  const up = Math.sin(Math.PI * Math.min(1, u * 0.85)) ;
  const hip: V = [lerp(h0[0] - 0.12, -0.5, u), lerp(h0[1] - 0.86, SUMMIT + 0.62, ease.out(u)) + 0.9 * up * (1 - u)];
  const arms = ease.out(clamp(u * 2.2));
  const p: Pose = {
    hip, lean: lerp(4, 14, u), head: -30 * (1 - u),
    hL: add(hip, [lerp(-0.42, 0.32, arms), lerp(0.4, 1.12, arms) - 0.9 * clamp((u - 0.6) / 0.4)]), hR: add(hip, [lerp(0.2, 0.42, arms), lerp(1.2, 1.12, arms) - 0.9 * clamp((u - 0.55) / 0.45)]),
    fL: add(hip, [-0.28 + 0.35 * u, -0.72 + 0.5 * Math.sin(Math.PI * u)]), fR: add(hip, [0.1 + 0.2 * u, -0.86 + 0.25 * Math.sin(Math.PI * u)]),
    eL: 1, eR: -1, kL: -1, kR: 1, z: lerp(-0.25, 0.75, ease.inOut(u)), zh: lerp(-0.1, 0.4, u), zf: lerp(-0.1, 0.7, u),
  };
  return p;
};
/** standing on the summit (profile toward -x, i.e. toward LIFE / the trophy), breathing */
const SUMZ = 0.75;
const sumStand = (x: number, o: { bend?: number; t: number; arms?: "down" | "knees" | "hold" | "set" | "spit" | "reach"; look?: number }): Pose => {
  const b = o.bend ?? 0, br = 0.012 * Math.sin(o.t * 0.25);
  const hip: V = [x, SUMMIT + 0.88 - 0.22 * b + br];
  const lean = -(4 + 50 * b), sh: V = add(hip, [Math.sin((lean * Math.PI) / 180) * BN.torso, Math.cos((lean * Math.PI) / 180) * BN.torso]);
  let hL: V = add(sh, [-0.06, -0.56]), hR: V = add(sh, [0.08, -0.55]);
  if (o.arms === "knees") { hL = [x - 0.36, SUMMIT + 0.5]; hR = [x - 0.3, SUMMIT + 0.47]; }
  if (o.arms === "hold") { hL = add(sh, [-0.28, -0.18]); hR = add(sh, [-0.3, -0.26]); }
  if (o.arms === "set") { hL = [x - 0.58, SUMMIT + 0.32]; hR = [x - 0.52, SUMMIT + 0.28]; }
  if (o.arms === "spit") { hL = add(sh, [-0.22, -0.22]); hR = add(sh, [-0.14, 0.05]); }
  if (o.arms === "reach") { hL = add(sh, [-0.1, 0.52]); hR = add(sh, [0.12, 0.5]); }
  return { hip, lean, head: o.look ?? (b > 0.3 ? 30 : -6), hL, hR, fL: [x - 0.14, SUMMIT], fR: [x + 0.16, SUMMIT], eL: -1, eR: -1, kL: 1, kR: 1, z: SUMZ, zh: o.arms === "reach" ? 1.55 : SUMZ - 0.05, zf: SUMZ, tL: 180, tR: 180 };
};

/** blood on YOU's hands: from the stomp, worse through the time-lapse */
export const youBlood = (t: number) => (t < T.stomp ? 0.25 : clamp(0.35 + 0.15 * sm(T.stomp, 20, t) + 0.5 * sm(T.lapse, T.lapseEnd, t)));
/** YOU's climbing phase through the film (hand-hold index units) */
const PHI_STAND = phiAtHand(1.75);
const phiYou = (t: number) => {
  if (t < T.climb1) return PHI_STAND;
  if (t < T.lean) return PHI_STAND + stepped(lin(t, [[T.climb1, 0], [T.lean - 4, 5.2]]));
  if (t < 170) return PHI_LEAN;
  // back on the wall after the catch: 1 m -> 3.6 m (slow, steady)
  if (t < T.lapse) return phiAtHand(1.6) + stepped(lin(t, [[176, 0], [T.lapse, 4.4]]) * 1.0);
  // the time-lapse (quantised in scene for the strobe look): 60 m
  if (t < T.lapseEnd) return lerp(phiAtHand(1.6) + 4.4, phiAtHand(68.0) - 1.4, ease.inOut((t - T.lapse) / (T.lapseEnd - T.lapse)));
  return phiAtHand(68.0) - 1.4 + stepped(lin(t, [[T.lapseEnd, 0], [348, 1.4]]));
};
export const youAlt = (t: number) => {
  if (t < T.mantle + 6) return 0;
  if (t < T.cut) return clamp(handHold(Math.floor(phiYou(t)) + 1)[1] - 1.6, 0, 99);
  if (t < FALL_END) return lerp(3.0, 1.0, (t - T.cut) / (FALL_END - T.cut));
  if (t < 176) return 1;
  if (t < T.lapse) return clamp(handHold(Math.floor(phiYou(t)) + 1)[1] - 1.0, 1, 99);
  if (t < T.lapseEnd) return lerp(4, 60, ease.inOut((t - T.lapse) / (T.lapseEnd - T.lapse)));
  if (t < 640) return lerp(60, 68, sm(T.lapseEnd, 346, t));
  return 70;
};
/** the top section: he reaches the last big hold (330-360), then the kick */
const TOP_A = phiAtHand(68.0) - 1.4 + 1.4;
const topHang = (t: number): Pose => {
  // hanging under the cornice from the last big hold (right hand) and a small edge (left), feet smearing below
  const tr = 0.012 * Math.sin(t * 2.7);
  return { hip: [LASTHOLD[0] - 0.16 + tr, LASTHOLD[1] - 1.14], lean: 2, head: -24, hR: LASTHOLD, hL: [LASTHOLD[0] - 0.4, LASTHOLD[1] - 0.14], fL: [LASTHOLD[0] - 0.36, LASTHOLD[1] - 1.92], fR: [LASTHOLD[0] + 0.06, LASTHOLD[1] - 1.82], eL: 1, eR: -1, kL: -1, kR: 1, z: -0.32, zh: -0.08, zf: -0.08 };
};
void TOP_A;
const kickDrop = (t: number): Pose => {
  const k = t - T.kick, d = Math.min(0.3, 0.5 * G * k * k * 3);
  const a = topHang(t);
  return { ...movePose(a, [0, -d]), hR: [lerp(LASTHOLD[0], CRIMP[0], clamp(k / 6)), LASTHOLD[1] - d], hL: [a.hL[0] - 0.1, a.hL[1] - d - 0.25 * clamp(k / 5)], head: 30 };
};

export type YouState = { pose: Pose; show: boolean; legsOnly?: boolean; ghosts?: Pose[]; alt: number; blood: number };
export const you = (t: number): YouState => {
  const blood = youBlood(t);
  const st = (pose: Pose, extra: Partial<YouState> = {}): YouState => ({ pose, show: true, alt: youAlt(t), blood, ...extra });
  if (t >= 818) return { ...you(t - 840), alt: 0 };
  if (t < T.slip) return st(hang0(t), { legsOnly: t < 32 });
  if (t < T.regrab) return st(actPose(t, [{ at: T.slip, p: oneArm }]));
  if (t < T.climb1) return st(actPose(t, [{ at: T.regrab - 0.01, p: oneArm }, { at: T.regrab + 3, p: regrab, mv: 4 }, { at: T.mantle, p: pullUp, mv: 8 }, { at: T.mantle + 7, p: mantle, mv: 7 }, { at: T.climb1 - 1, p: standLedge, mv: 7 }]));
  if (t < T.lean) return st(actPose(t, [{ at: T.climb1, p: standLedge }, { at: T.climb1 + 6, p: (q) => climbPose(phiYou(q), { t: q }), mv: 6 }]));
  if (t < T.cut) return st(actPose(t, [{ at: T.lean - 0.1, p: () => climbPose(PHI_LEAN + 1, { t }) }, { at: T.lean + 6, p: leanBack, mv: 6 }, { at: T.cut, p: { ...leanBack, head: 4 }, mv: 6 }]));
  if (t < FALL_END) return st(fallPose(t));
  if (t < 176) return st(catchPose(t - FALL_END));
  if (t < T.lapse) {
    // climbing back up; flattens against the wall under the rocks (forearm over the head), the hit shoulder jolts
    const c = climbPose(phiYou(t), { t });
    const press = sm(T.rock1 - 6, T.rock1, t) * (1 - sm(T.rock3 + 8, T.rock3 + 16, t));
    const hj = hitJolt(t);
    const flat: Pose = { ...c, z: -0.2, head: 30, hR: add(c.hip, [0.18, 0.95]), eR: 1 };
    const p = press > 0 ? { ...c, ...{ z: lerp(-0.33, -0.2, press), head: lerp(c.head, 30 + 8 * hj, press), hR: lv(c.hR, flat.hR, press), eR: press > 0.5 ? 1 : -1 } } : c;
    return st(movePose(p, [0.03 * hj, -0.02 * Math.abs(hj)]));
  }
  if (t < T.lapseEnd) {
    // strobe: the pose jumps every 2 frames (a time-lapse photo sequence) with faint ghosts of the last two
    const q = Math.floor(t / 2) * 2;
    return st(climbPose(phiYou(q), { t: q, sway: 1.4 }), { ghosts: [climbPose(phiYou(q - 2), { t: q - 2 }), climbPose(phiYou(q - 4), { t: q - 4 })] });
  }
  if (t < 340) return st(climbPose(phiYou(t), { t, tremble: 1 }));
  if (t < T.kick) return st(actPose(t, [{ at: 340, p: (q) => climbPose(phiYou(q), { t: q }) }, { at: 348, p: topHang, mv: 8 }]));
  if (t < T.oneFinger) return st(kickDrop(t));
  if (t < LEAP.t0) return st(actPose(t, [{ at: T.oneFinger, p: kickDrop }, { at: T.oneFinger + 4, p: oneFinger, mv: 4 }]));
  const s = tau(t);
  if (s < LEAP.land + 4) return st(leapPose(s), { ghosts: s > 601 && s < LEAP.land ? [leapPose(s - 1.2), leapPose(s - 2.4)] : undefined });
  // on the summit (story time until 684, then real time)
  const x = -0.55;
  return st(actPose(s, [
    { at: LEAP.land + 4, p: leapPose(LEAP.land + 4) },
    { at: LEAP.land + 12, p: (q) => sumStand(x, { t: q, bend: 0.7, arms: "knees" }), mv: 8 },
    { at: 676, p: (q) => sumStand(x, { t: q, bend: 0, look: -10 }), mv: 12 },
    { at: 700, p: (q) => sumStand(x, { t: q, bend: 0, arms: "hold" }), mv: 8 }, // takes the trophy (story 700 = real 738)
    { at: 754, p: (q) => sumStand(x, { t: q, bend: 0.75, arms: "set" }), mv: 10 }, // sets it down (real 792)
    { at: 762, p: (q) => sumStand(x - 0.2, { t: q, bend: 0, look: -40 }), mv: 8 }, // looks up at the new cliff (real 800)
    { at: 767, p: (q) => sumStand(x - 0.2, { t: q, bend: 0, arms: "spit", look: -10 }), mv: 4 }, // spits in his palm (real 805)
    { at: 774, p: (q) => sumStand(x - 0.2, { t: q, bend: 0, arms: "reach", look: -40 }), mv: 6 }, // grips (real 812)
  ]));
};

// ================================================================= TALENT
const TAL_X = -3.36;
const talStand = (t: number, stompU: number, grind = 0): Pose => {
  // standing on the start ledge facing +x (toward YOU's hands), the near (right) foot raised and stamping down
  const hip: V = [TAL_X - 0.05 + 0.08 * stompU, 0.86 - 0.08 * stompU];
  const foot: V = [lerp(-2.86, HAND_R0[0] + 0.02, 1) + 0.03 * Math.sin(grind * 1.6) * grind, lerp(0.6, 0.075, stompU)];
  return { hip, lean: 6 + 6 * stompU, head: 22, hL: [hip[0] - 0.32, hip[1] + 0.42], hR: [hip[0] + 0.12, hip[1] + 0.22], fL: [TAL_X - 0.18, 0], fR: foot, eL: 1, eR: -1, kL: 1, kR: 1, z: -0.18, zh: -0.25, zf: -0.15, zfR: LIP_Z + 0.06, zhL: -0.1, tL: 0, tR: lerp(-30, 0, stompU) };
};
export const TAL_LOOK: Look = { glasses: true };
/** the boot height in the loop pre-roll (t < 0): rising to its apex at frame 0 */
const stompU = (t: number) => {
  // loop pre-roll (t < 0): the muddy boot rises to its apex (0) exactly at frame 0, then slams down by frame 4
  if (t < 0) return 0.7 * (1 - ease.out(clamp((t + 20) / 20)));
  if (t < T.stomp) return ease.in(t / T.stomp);
  return 1;
};
const talClimbBase: V = [-3.36, 0];
const talClimb = (t: number): Pose => {
  // agile and fast: steps up the wall with long reaches (his own line, left of YOU)
  const k = Math.max(0, t - 46), phi = k * 0.32;
  const p = climbPose(phi + 3, { sway: 0.6 });
  return movePose(p, [talClimbBase[0] - routeX(p.hip[1]) - 0.2, 0]);
};
/** TALENT on his cornice at the summit (330 -> the drop) */
export const TAL_CX = -0.98;
const corniceY = SUMMIT;
const talCornice = (t: number): Pose => {
  // standing on the cornice, looking down at YOU (facing +x, rotated so he looks down over the edge)
  const hip: V = [TAL_CX, corniceY + 0.86];
  return { hip, lean: 14, head: 40, hL: [hip[0] - 0.12, hip[1] + 0.02], hR: [hip[0] + 0.16, hip[1] + 0.06], fL: [TAL_CX - 0.15, corniceY], fR: [TAL_CX + 0.15, corniceY], eL: 1, eR: 1, kL: 1, kR: 1, z: -0.35, zh: -0.15, zhL: -0.5, zf: -0.35, tL: 0, tR: 0 };
};
const talKickWind = (t: number): Pose => {
  const p = talCornice(t);
  return { ...p, hip: [TAL_CX - 0.08, corniceY + 0.74], lean: -6, fR: [TAL_CX + 0.2, corniceY + 0.42], hL: [TAL_CX - 0.5, corniceY + 1.2], hR: [TAL_CX + 0.3, corniceY + 1.22], eL: 1, eR: -1 };
};
const talKick = (t: number): Pose => {
  const p = talCornice(t);
  void 0;
  // squats on the left leg and drives the right heel down onto the block 1 m below the cornice
  return { ...p, hip: [TAL_CX + 0.02, corniceY + 0.34], lean: 16, head: 50, fL: [TAL_CX - 0.26, corniceY], fR: [LASTHOLD[0] + 0.02, LASTHOLD[1] + 0.14], hL: [TAL_CX - 0.56, corniceY + 0.98], hR: [TAL_CX + 0.36, corniceY + 0.98], kL: 1, kR: 1, zf: -0.5, tR: -60 };
};
const talArmsCrossed = (t: number): Pose => {
  const p = talCornice(t);
  const sh: V = [p.hip[0] + 0.12, p.hip[1] + 0.5];
  return { ...p, lean: 6, head: 30, hL: add(sh, [0.16, -0.16]), hR: add(sh, [0.06, -0.2]), eL: -1, eR: -1 };
};
const talTrophy = (t: number): Pose => {
  const p = talCornice(t), pump = 0.05 * Math.sin(t * 0.3);
  return { ...p, lean: -6, head: -24, hL: [p.hip[0] - 0.12, p.hip[1] + 1.12 + pump], hR: [p.hip[0] + 0.08, p.hip[1] + 1.14 + pump], eL: 1, eR: -1, zh: -0.35 };
};
/** the cornice breaks (story time) and he slides/falls into the mud pool (left, 6 m down) */
export const TAL_FALL = { brk: 616, splash: 646, x1: -3.25 };
const talFall = (s: number): Pose => {
  const k = s - TAL_FALL.brk, u = clamp(k / (TAL_FALL.splash - TAL_FALL.brk));
  const y = lerp(corniceY + 0.86, MUDL.y + 0.25, u * u), x = lerp(TAL_CX, TAL_FALL.x1, ease.inOut(u));
  const fl = Math.sin(k * 0.8);
  const p: Pose = { hip: [x, y], lean: lerp(0, -50, u), head: 30, hL: [x - 0.5 + 0.1 * fl, y + 0.85], hR: [x + 0.45 - 0.1 * fl, y + 0.9], fL: [x - 0.35, y - 0.7 + 0.2 * fl], fR: [x + 0.4, y - 0.55 - 0.2 * fl], eL: 1, eR: -1, kL: -1, kR: 1, z: lerp(-0.35, -0.75, u), zh: -0.6, zf: -0.6 };
  return p;
};
const inMud = (x: number, z: number, t: number, sink = 0.45): Pose => {
  const hip: V = [x, MUDL.y - 0.18 + 0.02 * Math.sin(t * 0.2)];
  return { hip, lean: -8, head: 18, hL: [x - 0.42, MUDL.y + 0.05], hR: [x + 0.4, MUDL.y + 0.1 + 0.05 * Math.sin(t * 0.3)], fL: [x - 0.3, hip[1] - 0.5], fR: [x + 0.28, hip[1] - 0.48], eL: 1, eR: -1, kL: -1, kR: 1, z, zh: z, zf: z, tL: 200, tR: 340 };
  void sink;
};
export type CheatState = { pose: Pose; show: boolean; look: Look; alt: number; seat?: { ring: V3; plankY: number; x: number; z: number; snapped?: boolean } };
export const talent = (t: number): CheatState => {
  if (t >= 818) return talent(t - 840);
  const look: Look = { ...TAL_LOOK, muddy: t > 640 && t < 818 ? sm(640, 690, t) : 0 };
  const S = (pose: Pose, alt: number, show = true): CheatState => ({ pose, show, look, alt });
  if (t < 41) return S(talStand(t, stompU(t), t >= T.stomp ? Math.min(1, (t - T.stomp) / 6) * (t < 30 ? 1 : 0.5) : 0), 0);
  if (t < 46) return S(actPose(t, [{ at: 41, p: talStand(41, 1) }, { at: 46, p: { ...talStand(46, 0), fR: [TAL_X + 0.2, 0.0] }, mv: 5 }]), 0);
  if (t < 140) return S(actPose(t, [{ at: 46, p: { ...talStand(46, 0), fR: [TAL_X + 0.2, 0.0] } }, { at: 54, p: talClimb, mv: 8 }]), Math.max(0, Math.round(talClimb(t).hip[1])));
  if (t < 330) return S(talCornice(t), 70, false);
  const s = tau(t);
  if (t < T.orbit) return S(actPose(t, [{ at: 330, p: talCornice }, { at: T.kickWind, p: talKickWind, mv: 7 }, { at: T.kick, p: talKick, mv: 3.5 }, { at: T.kick + 12, p: talCornice, mv: 8 }, { at: 392, p: talArmsCrossed, mv: 8 }]), 70);
  if (s < TAL_FALL.brk) return S(actPose(t, [{ at: T.orbit, p: talArmsCrossed }, { at: T.trophyUp, p: talTrophy, mv: 10 }]), 70);
  if (s < TAL_FALL.splash) return S(talFall(s), Math.round(lerp(70, 64, clamp((s - TAL_FALL.brk) / 30))));
  return S(inMud(TAL_FALL.x1, -0.7, t), 64);
};

// ================================================================= MONEY + CONNECTIONS (winch seats)
/** seat height (plank y) on each winch line through the film */
export const seatY = (who: "mon" | "con", t: number) => {
  if (who === "con") return keyed(t, [[0, 0.32], [T.haul, 0.32], [T.knife - 2, 4.05], [T.cut + 24, 4.2], [T.lapse, 9.5], [T.lapseEnd - 30, 69.5], [T.selfie, 69.5], [T.selfie + 16, 68.2]], (u) => stepped(u * 6) / 6);
  return keyed(t, [[0, 0.32], [T.haul, 0.32], [T.bag - 14, 6.7], [T.lapse + 10, 7.2], [T.lapseEnd - 30, 69.5], [T.selfie, 69.5], [T.selfie + 16, 68.2]], (u) => stepped(u * 7) / 7);
};
const seated = (x: number, py: number, z: number, arms: "crossed" | "lean" | "throw" | "laugh" | "knife" | "oops" | "selfie" | "hold", t: number, face = 1): Pose => {
  const hip: V = [x + 0.02 * face, py + 0.07];
  const lean = arms === "laugh" ? -18 + 6 * Math.sin(t * 0.8) : arms === "throw" ? 22 : arms === "lean" ? 14 : -4;
  const sh: V = add(hip, [Math.sin((lean * Math.PI) / 180) * BN.torso * face, Math.cos((lean * Math.PI) / 180) * BN.torso]);
  let hL: V = add(sh, [0.16 * face, -0.16]), hR: V = add(sh, [0.08 * face, -0.21]);
  let eL = -face, eR = -face;
  if (arms === "lean") { hL = add(sh, [0.5 * face, -0.12]); hR = add(sh, [-0.05 * face, 0.36]); eR = face; }
  if (arms === "throw") { hL = add(sh, [0.52 * face, 0.1]); hR = add(sh, [0.48 * face, 0.04]); }
  if (arms === "laugh") { hL = add(sh, [0.05 * face, -0.38]); hR = add(sh, [0.5 * face, 0.06]); }
  if (arms === "knife") { hL = add(sh, [0.56 * face, 0.12]); hR = add(sh, [0.5 * face, 0.22]); }
  if (arms === "oops") { hL = add(sh, [0.3 * face, 0.14]); hR = add(sh, [-0.22 * face, 0.16]); eR = face; }
  if (arms === "selfie") { hL = add(sh, [0.55 * face, 0.22]); hR = add(sh, [0.12 * face, 0.36]); }
  if (arms === "hold") { hL = add(sh, [0.02, 0.56]); hR = add(sh, [0.12 * face, -0.18]); }
  return { hip, lean: lean * face, head: arms === "laugh" ? -26 : arms === "oops" ? 16 : 8, hL, hR, fL: [x + 0.42 * face, py - 0.36], fR: [x + 0.5 * face, py - 0.33], eL, eR, kL: face, kR: face, z, zh: z, zf: z, tL: face > 0 ? 330 : 210, tR: face > 0 ? 335 : 205 };
};
const cheatTop = (x: number, t: number, kind: "lounge" | "eat" | "sit" | "stand" | "cheer"): Pose => {
  // on the summit: sitting at the edge legs dangling (lounge/eat), or standing / cheering at the trophy
  if (kind === "stand" || kind === "cheer") {
    const hip: V = [x, SUMMIT + 0.87];
    const up = kind === "cheer" ? 1 : 0, pump = 0.06 * Math.sin(t * 0.32 + x);
    return { hip, lean: -4 * up, head: -20 * up + 8, hL: up ? [x - 0.18, hip[1] + 1.1 + pump] : [x - 0.1, hip[1] - 0.02], hR: up ? [x + 0.22, hip[1] + 1.08 - pump] : [x + 0.16, hip[1] + 0.02], fL: [x - 0.14, SUMMIT], fR: [x + 0.15, SUMMIT], eL: 1, eR: -1, kL: 1, kR: 1, z: 0.45, zh: 0.3, zf: 0.45, tL: 0, tR: 0 };
  }
  const hip: V = [x, SUMMIT + 0.08];
  const eat = kind === "eat" ? Math.max(0, Math.sin(t * 0.35)) : 0;
  return {
    hip, lean: kind === "lounge" ? -30 : -8, head: kind === "lounge" ? -20 : 10,
    hL: kind === "lounge" ? [x - 0.42, SUMMIT + 0.92] : [x - 0.3, SUMMIT + 0.05], hR: kind === "eat" ? [x + 0.14, SUMMIT + 0.55 + 0.12 * eat] : kind === "lounge" ? [x - 0.2, SUMMIT + 0.95] : [x + 0.3, SUMMIT + 0.05],
    fL: [x + 0.05, SUMMIT - 0.75 + 0.05 * Math.sin(t * 0.2 + x)], fR: [x + 0.25, SUMMIT - 0.72 + 0.05 * Math.sin(t * 0.17 + x)],
    eL: 1, eR: -1, kL: 1, kR: 1, z: -0.1, zh: 0.05, zf: -0.45, tL: 300, tR: 300,
  };
};
export const SNAP = 610; // story time: the overloaded winch line snaps
export const MC_SPLASH = 635;
const SELFIE_X = ROPE.mon;
export const money = (t: number): CheatState => {
  if (t >= 818) return money(0);
  const look: Look = { chain: true, stocky: true, muddy: t > 640 ? sm(638, 680, t) : 0 };
  const s = tau(t);
  const x = ROPE.mon, z = ROPE.z, py = seatY("mon", t);
  const seat = (snapped = false) => ({ ring: [x, py + 1.0, z] as V3, plankY: py, x, z, snapped });
  const S = (pose: Pose, alt: number, extra: Partial<CheatState> = {}): CheatState => ({ pose, show: true, look, alt, ...extra });
  if (t < 170) return S(seated(x, py, z, "crossed", t), Math.round(Math.max(0, py)), { seat: seat() });
  if (t < T.lapse) return S(actPose(t, [{ at: 170, p: seated(x, py, z, "crossed", t) }, { at: 176, p: (q) => seated(x, seatY("mon", q), z, "lean", q), mv: 6 }, { at: T.bag - 4, p: (q) => seated(x, seatY("mon", q), z, "throw", q), mv: 4 }, { at: T.rock1 - 2, p: (q) => seated(x, seatY("mon", q), z, "laugh", q), mv: 6 }]), Math.round(py), { seat: seat() });
  if (t < T.lapseEnd - 30) return S(seated(x, py, z, "crossed", t), Math.round(py), { seat: seat() });
  if (t < T.orbit) return S(cheatTop(-4.6, t, "eat"), 70);
  if (t < T.selfie) return S(actPose(t, [{ at: T.orbit, p: cheatTop(-2.75, t, "stand") }, { at: T.trophyUp, p: (q) => cheatTop(-2.75, q, "cheer"), mv: 10 }]), 70);
  if (s < SNAP) return S(actPose(t, [{ at: T.selfie, p: cheatTop(-2.75, t, "cheer") }, { at: T.selfie + 14, p: (q) => seated(SELFIE_X, seatY("mon", q), z, "selfie", q), mv: 12 }]), Math.round(py), { seat: seat() });
  if (s < MC_SPLASH) {
    const k = s - SNAP, dy = Math.min(68.2 - (MUDL.y + 0.05), 0.5 * G * k * k);
    const p = seated(SELFIE_X - 0.8 * ease.inOut(clamp(k / 25)), 68.2 - dy, lerp(z, -0.75, clamp(k / 25)), "selfie", t);
    return S({ ...p, hL: [p.hip[0] - 0.2, p.hip[1] + 1.0], hR: [p.hip[0] + 0.3, p.hip[1] + 0.95], head: -30 }, Math.round(68 - dy), { seat: { ring: [x, 68.2 - dy + 1.0, lerp(z, -0.75, clamp(k / 25))], plankY: 68.2 - dy, x, z: lerp(z, -0.75, clamp(k / 25)), snapped: true } });
  }
  return S(inMud(-5.25, -0.75, t + 3), 64);
};
export const connections = (t: number): CheatState => {
  if (t >= 818) return connections(0);
  const look: Look = { headset: true, muddy: t > 640 ? sm(638, 680, t) : 0 };
  const s = tau(t);
  const x = ROPE.con, z = ROPE.z, py = seatY("con", t);
  const seat = () => ({ ring: [x, py + 1.0, z] as V3, plankY: py, x, z });
  const S = (pose: Pose, alt: number, extra: Partial<CheatState> = {}): CheatState => ({ pose, show: true, look, alt, ...extra });
  if (t < T.knife - 6) return S(seated(x, py, z, "crossed", t), Math.round(Math.max(0, py)), { seat: seat() });
  if (t < 170) return S(actPose(t, [{ at: T.knife - 6, p: seated(x, py, z, "crossed", t) }, { at: T.knife, p: (q) => seated(x, seatY("con", q), z, "knife", q), mv: 6 }, { at: T.cut + 3, p: (q) => seated(x, seatY("con", q), z, "oops", q), mv: 4 }]), Math.round(py), { seat: seat() });
  if (t < T.lapseEnd - 30) return S(seated(x, py, z, "crossed", t), Math.round(py), { seat: seat() });
  if (t < T.orbit) return S(cheatTop(-3.7, t, "lounge"), 70);
  if (t < T.selfie) return S(actPose(t, [{ at: T.orbit, p: cheatTop(-2.0, t, "stand") }, { at: T.trophyUp + 3, p: (q) => cheatTop(-2.0, q, "cheer"), mv: 10 }]), 70);
  // the selfie: he stands on MONEY's seat holding the line (two men + the money bags on one winch line)
  const onSeat = (q: number): Pose => {
    const py2 = seatY("mon", q);
    const hip: V = [SELFIE_X + 0.24, py2 + 0.9];
    return { hip, lean: -4, head: -10, hL: [SELFIE_X + 0.04, py2 + 1.62], hR: [SELFIE_X + 0.7, py2 + 1.4 + 0.08 * Math.sin(q * 0.4)], fL: [SELFIE_X + 0.1, py2 + 0.02], fR: [SELFIE_X + 0.34, py2 + 0.02], eL: 1, eR: -1, kL: 1, kR: 1, z: ROPE.z + 0.05, zh: ROPE.z, zf: ROPE.z, tL: 0, tR: 0 };
  };
  if (s < SNAP) return S(actPose(t, [{ at: T.selfie, p: cheatTop(-2.0, t, "cheer") }, { at: T.selfie + 16, p: onSeat, mv: 14 }]), Math.round(seatY("mon", t)));
  if (s < MC_SPLASH) {
    const k = s - SNAP, dy = Math.min(68.2 - (MUDL.y + 0.05), 0.5 * G * k * k);
    const p = movePose(onSeat(T.selfie + 30), [0.2 * ease.inOut(clamp(k / 25)), -dy]);
    return S({ ...p, hL: [p.hip[0] - 0.4, p.hip[1] + 0.9], hR: [p.hip[0] + 0.5, p.hip[1] + 0.95], fL: [p.hip[0] - 0.3, p.hip[1] - 0.6], fR: [p.hip[0] + 0.32, p.hip[1] - 0.7], kL: -1, z: lerp(ROPE.z, -0.7, clamp(k / 25)), zh: -0.7, zf: -0.7 }, Math.round(68 - dy));
  }
  return S(inMud(-4.25, -0.62, t + 7), 64);
};

// ================================================================= LIFE (the referee)
export const LIFE_X = -1.95;
const lifeChair = (t: number, arms: "rest" | "whistle" | "thumb" | "point"): Pose => {
  // in a bosun chair in profile facing -x (toward YOU), on a line from above
  const sw = t < T.lifeIn + 14 ? (1 - ease.out(clamp((t - T.lifeIn) / 9))) * 1.6 + 0.12 * Math.exp(-(t - T.lifeIn - 9) / 6) * Math.sin((t - T.lifeIn) * 0.5) : 0.02 * Math.sin(t * 0.15);
  const x = LIFE_X + sw, py = -0.32 + 0.02 * Math.sin(t * 0.2);
  const p = { ...{ hip: [x - 0.02, py + 0.07] as V }, ...{} };
  const hip = p.hip, sh: V = [hip[0] + 0.04, hip[1] + BN.torso];
  let hL: V = [sh[0] - 0.12, sh[1] - 0.3], hR: V = [sh[0] + 0.05, sh[1] + 0.55];
  if (arms === "whistle") { hL = [sh[0] - 0.12, sh[1] + 0.12]; }
  if (arms === "thumb") { hL = [sh[0] - 0.12, sh[1] + 0.12]; hR = [sh[0] - 0.5, sh[1] + 0.22]; }
  if (arms === "point") { hL = [sh[0] - 0.12, sh[1] + 0.12]; hR = [sh[0] - 0.56, sh[1] + 0.02]; }
  return { hip, lean: -4, head: arms === "rest" ? 0 : -8, hL, hR, fL: [x - 0.42, py - 0.36], fR: [x - 0.5, py - 0.33], eL: 1, eR: 1, kL: -1, kR: -1, z: -0.85, zh: -0.85, zf: -0.85, tL: 210, tR: 205 };
};
const lifeStand = (x: number, t: number, arms: "rest" | "whistle" | "up" | "stunned" | "hold" | "give", face = -1): Pose => {
  const hip: V = [x, SUMMIT + 0.87];
  const sh: V = [x, hip[1] + BN.torso];
  let hL: V = [x - 0.08 * face, hip[1] - 0.02], hR: V = [x + 0.1 * face, hip[1] + 0.0];
  if (arms === "whistle") hL = [x + 0.12 * face, sh[1] + 0.14];
  if (arms === "up") { hL = [x + 0.12 * face, sh[1] + 0.14]; hR = [x - 0.1 * face, sh[1] + 0.58]; }
  if (arms === "stunned") { hL = [x - 0.18, sh[1] + 0.18]; hR = [x + 0.2, sh[1] + 0.16]; }
  if (arms === "hold") { hL = [x + 0.22 * face, sh[1] - 0.24]; hR = [x + 0.26 * face, sh[1] - 0.3]; }
  if (arms === "give") { hL = [x + 0.5 * face, sh[1] - 0.12]; hR = [x + 0.52 * face, sh[1] - 0.18]; }
  return { hip, lean: arms === "stunned" ? -4 : 2 * face, head: arms === "stunned" ? -14 : 6, hL, hR, fL: [x - 0.14, SUMMIT], fR: [x + 0.15, SUMMIT], eL: face, eR: face, kL: -face, kR: -face, z: 0.9, zh: 0.8, zf: 0.9, tL: face > 0 ? 0 : 180, tR: face > 0 ? 0 : 180 };
};
export type LifeState = { pose: Pose; show: boolean; chair?: { ring: V3; plankY: number; x: number; z: number }; whistle: number; trophy?: V3 };
/** whistle blows: puff lines at these frames */
export const WHISTLES = [T.whistle1, T.whistle2, T.whistle3];
export const life = (t: number): LifeState => {
  if (t >= 818) return life(0);
  const whistle = WHISTLES.reduce((a, w) => Math.max(a, t >= w && t < w + 10 ? 1 - (t - w) / 10 : 0), 0);
  if (t < T.lifeIn) return { pose: lifeChair(T.lifeIn, "rest"), show: false, whistle: 0 };
  if (t < 100) {
    const pose = actPose(t, [{ at: T.lifeIn, p: (q) => lifeChair(q, "rest") }, { at: T.whistle1, p: (q) => lifeChair(q, "whistle"), mv: 3 }, { at: T.thumb, p: (q) => lifeChair(q, "thumb"), mv: 3 }, { at: 58, p: (q) => lifeChair(q, "rest"), mv: 6 }, { at: T.whistle2, p: (q) => lifeChair(q, "whistle"), mv: 4 }, { at: T.whistle2 + 5, p: (q) => lifeChair(q, "point"), mv: 4 }]);
    return { pose, show: true, chair: { ring: [pose.hip[0], pose.hip[1] + 0.95, -0.85], plankY: pose.hip[1] - 0.07, x: pose.hip[0], z: -0.85 }, whistle };
  }
  if (t < 330) return { pose: lifeStand(0.2, t, "rest"), show: t >= T.lapse, whistle: 0 };
  const s = tau(t);
  if (t < T.leap) return { pose: actPose(t, [{ at: 330, p: (q) => lifeStand(0.3, q, "rest") }, { at: T.whistle3 - 2, p: (q) => lifeStand(0.3, q, "whistle"), mv: 4 }, { at: T.whistle3 + 6, p: (q) => lifeStand(0.3, q, "up"), mv: 5 }]), show: true, whistle };
  // the payback: stunned; the trophy flies out of TALENT's hands and he catches it (story time)
  const CATCH = 652;
  const trophyFly = trophyPath(s);
  if (s < CATCH) return { pose: actPose(s, [{ at: 600, p: (q) => lifeStand(0.3, q, "up") }, { at: 610, p: (q) => lifeStand(0.3, q, "stunned"), mv: 6 }, { at: CATCH - 2, p: (q) => lifeStand(0.1, q, "hold"), mv: 8 }]), show: true, whistle: 0, trophy: trophyFly };
  // walks over and hands YOU the trophy (story time: real = s + 38)
  const pose = actPose(s, [
    { at: CATCH, p: (q) => lifeStand(0.1, q, "hold") },
    { at: 672, p: (q) => lifeStand(0.1, q, "hold"), mv: 4 },
    { at: 688, p: (q) => ({ ...lifeStand(lerp(0.1, -0.05, sm(676, 688, q)), q, "give"), fL: [lerp(0.1, -0.05, sm(676, 688, q)) - 0.14 + 0.1 * Math.sin(q * 0.5), SUMMIT] }), mv: 10 },
    { at: 704, p: (q) => lifeStand(0.05, q, "rest"), mv: 10 },
  ]);
  const hand = handsMid(pose);
  return { pose, show: true, whistle: 0, trophy: s < 700 ? [hand[0], hand[1] + 0.06, 0.82] : undefined };
};
const handsMid = (p: Pose): V => lv(p.hL, p.hR, 0.5);
/** the trophy (when not in someone's hands): on the stone block, then flying out of TALENT's hands */
export const trophyPath = (s: number): V3 => {
  const T0 = TAL_FALL.brk + 1, CATCH = 652;
  const tp = talTrophyHands(T0);
  const u = clamp((s - T0) / (CATCH - T0));
  const end: V3 = [0.1 + 0.24 * -1 + 0.0, SUMMIT + 0.87 + BN.torso - 0.24 + 0.06, 0.82];
  return [lerp(tp[0], end[0], u), lerp(tp[1], end[1], u) + 1.6 * Math.sin(Math.PI * u), lerp(-0.35, 0.82, u)];
};
const talTrophyHands = (t: number): V => handsMid(talTrophy(t));
/** where the trophy is at frame t (null = hidden) and who holds it */
export const trophyAt = (t: number): { p: V3; spin: number } | null => {
  if (t >= 818) return null;
  const s = tau(t);
  if (t < T.trophyUp - 6) return { p: [TROPHY0.x, SUMMIT + 0.55, TROPHY0.z], spin: 0 };
  if (s < TAL_FALL.brk + 1) {
    if (t < T.trophyUp + 2) { const u = sm(T.trophyUp - 6, T.trophyUp + 2, t); const h = talTrophyHands(t); return { p: [lerp(TROPHY0.x, h[0], u), lerp(SUMMIT + 0.55, h[1] + 0.08, u), lerp(TROPHY0.z, -0.35, u)], spin: 0 }; }
    const h = talTrophyHands(t); return { p: [h[0], h[1] + 0.08, -0.35], spin: 0 };
  }
  if (s < 652) return { p: trophyPath(s), spin: (s - TAL_FALL.brk) * 0.35 };
  const L = life(t);
  if (L.trophy) return { p: L.trophy, spin: 0 };
  // YOU holds it (from real 738), sets it down at the edge (real ~792)
  const y = you(t).pose;
  if (t < 792) { const h = handsMid(y); return { p: [h[0], h[1] + 0.07, SUMZ - 0.05], spin: 0 }; }
  return { p: [-1.18, SUMMIT, SUMZ - 0.05], spin: 0 };
};

// ================================================================= the two friends at the winches
export const friend = (i: 0 | 1, t: number): { pose: Pose; show: boolean; crank: number } => {
  const x = (i === 0 ? ROPE.con : ROPE.mon) + 0.95;
  const s = tau(t);
  const hauling = (t > T.haul && t < T.lapseEnd) || (t > T.selfie && t < T.selfie + 16);
  const crank = (t * (hauling ? 0.45 : 0.05) + i * 2) % (Math.PI * 2);
  const hip: V = [x, SUMMIT + 0.8];
  const hc: V = [x - 0.5 + 0.0, SUMMIT + 0.7 + 0.28 * Math.sin(crank)];
  let pose: Pose = { hip, lean: -12, head: 6, hL: hc, hR: [hc[0] + 0.05, hc[1] - 0.02], fL: [x - 0.2, SUMMIT], fR: [x + 0.18, SUMMIT], eL: -1, eR: -1, kL: -1, kR: -1, z: 1.25, zh: 1.25, zf: 1.25, tL: 180, tR: 180 };
  if (i === 1 && s >= SNAP) {
    // the line snaps: the crank spins free and he falls back on his backside
    const k = clamp((s - SNAP) / 10);
    pose = { ...pose, hip: [x + 0.3 * k, SUMMIT + lerp(0.8, 0.2, k)], lean: lerp(-12, -40, k), hL: [x - 0.1 + 0.4 * k, SUMMIT + lerp(0.7, 1.2, k)], hR: [x + 0.4 * k, SUMMIT + lerp(0.7, 1.1, k)], fL: [x - 0.4 * k - 0.2, SUMMIT + 0.3 * k], fR: [x - 0.5 * k + 0.18, SUMMIT + 0.35 * k] };
  }
  return { pose, show: t < 818, crank: i === 1 && s >= SNAP ? crank + (s - SNAP) * 1.2 : crank };
};
export const WALL2 = WALL2_Z;
export const CORN = CORNICE;
void hash; void START;
