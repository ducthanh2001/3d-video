// THEY CUT HIS ROPES. THEM: the 4 cutters on the cliff top (boss, ex, friendA, friendB). Pure functions of the frame.
// Kit <Hero> figures facing RIGHT (toward the abyss), NO faces: every feeling is body language (lean, head, hands, timing).
// Exports for the other agents:
//   themRoot/themPose/themHead/themHands(id, t)  (world px, same camera space as tl.ts)
//   knifeAt(id, t) -> { pos, angle, tip, visible }: pos = the gripping hand (handle centre), the blade points from pos at
//     `angle` (degrees, SVG convention: 0 = +x, 90 = down). Draw the handle from pos - KNIFE.handle*dir to pos and the blade
//     from pos to pos + KNIFE.blade*dir (= tip). While sawing the blade passes exactly through cutPoint(id, t) on the rope.
//   cutPoint(id, t): the point on each rope where the blade cuts (where it snaps), CUT_D px along the rope from the stake top.
//   <Them t />: the 4 figures + tie / handbag / phones (NOT the knives and ropes: the props agent draws those).
//   THEM_EVENTS: frames for sound.
import React from "react";
import { Hero, HeroLook, HIP_H, Joints, POSES, Pose, STRIDE, mixPose, solvePose, walk } from "../../kit/hero";
import { V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { ATTACH, BASKET, CUT, GROUND_Y, RopeId, S, STAKES, STAKE_TOP, ThemId, basketY } from "./tl";

const H = HIP_H;
const sm = (a: number, b: number, t: number) => ease.inOut((t - a) / (b - a));
const so = (a: number, b: number, t: number) => ease.out((t - a) / (b - a));
/** a quick up-and-back accent of `amp` lasting `d` frames from `at` (head jabs, flinches) */
const bump = (t: number, at: number, amp: number, d = 8) => { const u = (t - at) / d; return u <= 0 || u >= 1 ? 0 : amp * Math.sin(Math.PI * u) * (1 - u * 0.3); };
/** a key-framed number with eased moves (holds between keys) */
const keys = (t: number, k: [number, number, number?][]) => { // [frame it arrives, value, move frames]
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    const [f, v, mv = 6] = k[i];
    if (t < f - mv) return k[i - 1][1];
    if (t < f) return lerp(k[i - 1][1], v, ease.inOut((t - (f - mv)) / mv));
  }
  return k[k.length - 1][1];
};

export const IDS: ThemId[] = ["friendB", "friendA", "boss", "ex"]; // draw order (back to front)
export const KNIFE = { handle: 18, blade: 44 };
export const CUT_D = 40; // px along the rope from the stake top where the blade cuts
const STAKE_OF: Partial<Record<ThemId, RopeId>> = { boss: "job", ex: "love", friendA: "friends", friendB: "friends" };

// ---------------------------------------------------------------- rope geometry (straight line stake top -> basket attach)
export const ropeGeom = (r: RopeId, t: number) => {
  const a: V = [STAKES[r].x, STAKE_TOP];
  const e: V = [BASKET.x - BASKET.w / 2 + ATTACH[r][0], basketY(t) + ATTACH[r][1]];
  const L = Math.hypot(e[0] - a[0], e[1] - a[1]), u: V = [(e[0] - a[0]) / L, (e[1] - a[1]) / L];
  const n: V = [u[1], -u[0]]; // "up" normal
  return { a, u, n, ang: (Math.atan2(u[1], u[0]) * 180) / Math.PI };
};
const ropePt = (r: RopeId, t: number, d: number, off = 0): V => {
  const g = ropeGeom(r, t);
  return [g.a[0] + g.u[0] * d + g.n[0] * off, g.a[1] + g.u[1] * d + g.n[1] * off];
};
export const cutPoint = (r: RopeId, t: number) => ropePt(r, t, CUT_D);

// ---------------------------------------------------------------- figure state
type St = {
  x: number; y: number; s: number; flip: boolean; pose: Pose; look: HeroLook;
  knife: false | "saw" | "hand"; // saw = blade through the cut point; hand = in line with the forearm
  knifeTurn?: number; // extra blade angle (deg) when knife = "hand"
  phone?: "N" | "F" | "drop"; dropT?: number; // which hand holds the phone
};
const LOOK_THEM: HeroLook = { body: "#c9c9c5", far: "#8c8c8c", ink: "#0b0b0d", glow: 0.1, glowColor: "#ffffff" };
const LOOK_BACK: HeroLook = { body: "#a9a9a5", far: "#6e6e6e", ink: "#0b0b0d", glow: 0.04, glowColor: "#ffffff" };
const SB = S * 0.94; // back-row scale (friends)
const YB = GROUND_Y - 8; // back-row ground

const sg = (st: { flip: boolean }) => (st.flip ? -1 : 1);
const toW = (st: { x: number; y: number; s: number; flip: boolean }, p: V): V => [st.x + sg(st) * st.s * p[0], st.y + st.s * p[1]];
const toL = (st: { x: number; y: number; s: number; flip: boolean }, w: V): V => [(w[0] - st.x) / (sg(st) * st.s), (w[1] - st.y) / st.s];
/** replace hand targets with WORLD points (hands land exactly on the rope / the knife / a shoulder) */
const aim = (st: { x: number; y: number; s: number; flip: boolean }, p: Pose, wN?: V | null, wF?: V | null): Pose => {
  const j = solvePose(p), o = { ...p };
  if (wN) { const l = toL(st, wN); o.hN = [l[0] - j.sh[0], l[1] - j.sh[1]]; }
  if (wF) { const l = toL(st, wF); o.hF = [l[0] - j.sh[0], l[1] - j.sh[1]]; }
  return o;
};

// ---------------------------------------------------------------- poses (local, facing right)
const kneelSaw = (rock: number, lean = 62, head = 24): Pose => ({ hip: [-4 + rock * 5, -84 + Math.abs(rock) * 2], lean: lean + rock * 4, head, hN: [40, 90], hF: [80, 90], fN: [62, 0], fF: [-92, -4] });
const kneelUp = (head = -14): Pose => ({ hip: [-6, -102], lean: 14, head, hN: [44, 78], hF: [34, 84], fN: [66, 0], fF: [-90, -4] });
const crossed = (t: number, ph = 0, chin = -6): Pose => { const b = Math.sin(t * 0.09 + ph); return { hip: [-3, -H + b * 1.4], lean: -3 + b * 0.8, head: chin + Math.sin(t * 0.05 + ph) * 2, hN: [30, 50], hF: [38, 44], fN: [20, 0], fF: [-18, 0] }; };
const shrug = (head = 14): Pose => ({ hip: [0, -H - 4], lean: -4, head, hN: [62, 18], hF: [52, 10], elbow: 1, fN: [20, 0], fF: [-18, 0] });
/** recoil from the light: keeps the legs where they were, torso snaps back, near forearm up in front of the eyes */
const flinch = (b: Pose): Pose => ({ ...b, hip: [b.hip[0] - 14, b.hip[1] + 26], lean: b.lean * 0.3 - 12, head: 24, hN: [30, -46], hF: [-36, 50], elbow: -1 });
/** mid-fall: backside dropping, feet flying up, the far hand reaching back for the ground */
const fallMid = (): Pose => ({ hip: [-26, -58], lean: -52, head: 14, hN: [30, -50], hF: [-70, 76], elbow: -1, fN: [96, -46], fF: [80, -24] });
/** sat down hard on the backside, leaning back on the far hand, near forearm over the eyes */
const sitShield = (): Pose => ({ hip: [-14, -18], lean: -18, head: 10, hN: [34, -50], hF: [44, -40], elbow: -1, fN: [78, 0], fF: [62, -2] });
/** sat on the ground staring UP at the balloon, frozen (shield lowered) */
const sitStare = (t: number): Pose => { const b = Math.sin(t * 0.08) * 0.8; return { hip: [-14, -18], lean: -14 + b, head: -36, hN: [62, 58], hF: [4, 136], elbow: 1, fN: [80, 0], fF: [64, -2] }; };
const leanOutRub = (t: number, ph = 0): Pose => { // gleeful: bent toward the edge, chin out at him, hands rubbing, bouncing
  const r = Math.sin(t * 0.7 + ph), b = Math.abs(Math.sin(t * 0.21 + ph));
  return { hip: [-16, -H + 30 - b * 6], lean: 44, head: -40, hN: [52 + r * 6, 36], hF: [46 - r * 6, 42], elbow: 1, fN: [30, -b * 3], fF: [-36, 0] };
};
const leanOutClasp = (t: number, ph = 0): Pose => { // hands clasped under the chin, up on the toes
  const b = Math.abs(Math.sin(t * 0.23 + ph));
  return { hip: [-10, -H + 18 - b * 8], lean: 34, head: -34, hN: [40, -6], hF: [46, -2], elbow: 1, fN: [26, -b * 6], fF: [-30, -b * 4] };
};
/** snicker: shoulders bounce in bursts (lean + hip), returns 0..1 envelope * bounce */
const SNICKER: [number, number][] = [[18, 46], [82, 112], [162, 190], [214, 240], [252, 282], [312, 326], [380, 410], [440, 470]];
const snick = (t: number) => {
  let e = 0;
  for (const [a, b] of SNICKER) e = Math.max(e, sm(a, a + 4, t) * (1 - sm(b - 5, b, t)));
  return e * Math.abs(Math.sin(t * 0.95));
};
const filming = (t: number, ph: number, hand: "N" | "F"): Pose => { // standing, phone up at the abyss, snickering
  const k = snick(t + ph), b = Math.sin(t * 0.08 + ph);
  const ph2: V = [62, -38 + k * 6];
  return { hip: [0, -H + b * 1.2 + k * 4], lean: 4 + k * 7, head: -2 + k * 10, hN: hand === "N" ? ph2 : [10, 132], hF: hand === "F" ? [56, -32 + k * 6] : [-8, 132], elbow: 1, fN: [18, 0], fF: [-18, 0] };
};

// ---------------------------------------------------------------- saw stroke (~2.5 strokes/s, push a little faster than pull)
const sawS = (t: number, hz: number, ph0: number) => { const p = t * (hz / 30) + ph0; return Math.sin(2 * Math.PI * (p + 0.06 * Math.sin(2 * Math.PI * p))); };
type Saw = { t0: number; t1: number; hz: number; ph: number; amp: number };
const SAW: Partial<Record<ThemId, Saw>> = {
  boss: { t0: 0, t1: CUT.job, hz: 2.5, ph: 0.31, amp: 14 },
  ex: { t0: 240, t1: CUT.love, hz: 2.7, ph: 0.0, amp: 14 },
  friendA: { t0: 351, t1: CUT.friends, hz: 2.9, ph: 0.0, amp: 16 },
};
const D_H = 18; // mean hand distance along the rope; blade reaches the cut at CUT_D
const D_HOLD = 76; // far hand holding the rope beyond the blade

/** the sawing body: kneeling at the stake, near hand saws (knife), far hand holds the rope; `two` = far hand on the handle too */
const sawBody = (id: ThemId, t: number, root: { x: number; y: number; s: number; flip: boolean }, lean: number, head: number, two = 0, ampK = 1) => {
  const sw = SAW[id]!, r = STAKE_OF[id]!;
  const s = sawS(t, sw.hz, sw.ph), lagS = sawS(t - 2, sw.hz, sw.ph);
  const hand = ropePt(r, t, D_H + s * sw.amp * ampK, 4);
  const hold = ropePt(r, t, D_HOLD, 1);
  const onHandle: V = [hand[0] - 9, hand[1] - 3];
  const p = kneelSaw(lagS * (0.6 + two * 0.5), lean, head + lagS * 3);
  return aim(root, p, hand, two > 0 ? lerpV(hold, onHandle, two) : hold);
};
/** the snap: the knife hand jerks THROUGH (past the cut, dropping), the far hand loses the rope */
const snapBody = (id: ThemId, t: number, tc: number, root: { x: number; y: number; s: number; flip: boolean }, lean: number, head: number) => {
  const r = STAKE_OF[id]!, sw = SAW[id]!;
  const u = so(tc, tc + 4, t), back = sm(tc + 6, tc + 14, t);
  const s0 = sawS(tc, sw.hz, sw.ph);
  const from = ropePt(r, tc, D_H + s0 * sw.amp, 4);
  const thru: V = [from[0] + 70, from[1] + 30];
  const rest = ropePt(r, tc, 40, -26);
  const hand = lerpV(lerpV(from, thru, u), rest, back);
  const hold0 = ropePt(r, tc, D_HOLD, 1);
  const hold = lerpV(lerpV(hold0, [hold0[0] - 10, hold0[1] - 26], so(tc, tc + 5, t)), [hold0[0] - 26, hold0[1] - 6], back);
  const p = kneelSaw(0, lean + 12 * u - 10 * back, head - 6 * u);
  return aim(root, p, hand, hold);
};

/** walking from x0 to x1 between frames a and b (feet planted: phase from distance) */
const walkSt = (t: number, a: number, b: number, x0: number, x1: number, s: number, energy = 1) => {
  const u = sm(a, b, t), x = lerp(x0, x1, u), dist = Math.abs(x - x0) / s;
  return { x, pose: walk(dist / (2 * STRIDE * energy), energy), flip: x1 < x0 };
};
/** a fast dash from x0 to x1 (bounding run) */
const dashSt = (t: number, a: number, b: number, x0: number, x1: number, s: number) => {
  const u = ease.inOut((t - a) / (b - a)), x = lerp(x0, x1, u), dist = Math.abs(x - x0) / s;
  const ph = dist / 470;
  const P = POSES, run = (q: number): Pose => {
    const sw = Math.sin(q * 2 * Math.PI), bob = Math.abs(Math.sin(q * 2 * Math.PI));
    return { hip: [0, -H + 16 - bob * 18], lean: 22, head: -12, hN: [60 * -sw + 20, 60 + 20 * sw], hF: [60 * sw + 20, 60 - 20 * sw], elbow: 1, fN: [80 * Math.sin(q * 2 * Math.PI + 1.2), -Math.max(0, Math.sin(q * 2 * Math.PI + 2.6)) * 70], fF: [80 * Math.sin(q * 2 * Math.PI + 1.2 + Math.PI), -Math.max(0, Math.sin(q * 2 * Math.PI + 2.6 + Math.PI)) * 70] };
  };
  void P;
  return { x, pose: run(ph) };
};

/** the blast at the drop: flinch -> thrown back -> lands on the backside with a bounce -> shield -> frozen stare up */
const FALL: Record<ThemId, number> = { friendA: 546, friendB: 550, ex: 554, boss: 558 };
/** how far each is thrown back (spreads the four sitters apart) */
const THROW: Record<ThemId, number> = { friendA: 24, friendB: 36, ex: 50, boss: 88 };
const blast = (id: ThemId, t: number, before: Pose): { pose: Pose; dx: number } => {
  const tf = FALL[id];
  const fl = sm(tf - 7, tf - 2, t); // flinch (anticipation)
  const fb = flinch(before);
  if (t < tf) return { pose: mixPose(before, fb, fl), dx: -6 * fl };
  const u = (t - tf) / 7; // the fall
  let pose: Pose;
  if (u < 0.5) pose = mixPose(fb, fallMid(), ease.in(u / 0.5));
  else if (u < 1) pose = mixPose(fallMid(), sitShield(), ease.out((u - 0.5) / 0.5));
  else pose = sitShield();
  const land = t - (tf + 7); // bounce on landing
  if (land > 0) { const b = Math.exp(-land / 4) * Math.sin(land * 0.9) * 9; pose = { ...pose, hip: [pose.hip[0], pose.hip[1] - Math.max(0, b)], lean: pose.lean - b * 0.6 }; }
  const st = sm(tf + 30, tf + 46, t); // shield lowers, staring up, frozen
  pose = mixPose(pose, sitStare(t), st);
  const dx = -6 - THROW[id] * ease.out(clamp((t - tf) / 12)); // thrown back (skids a little past the landing)
  return { pose, dx };
};

// ---------------------------------------------------------------- per-character timelines
const BOSS_X = STAKES.job.x - 80, EX_X = STAKES.love.x - 80, FA_X = STAKES.friends.x - 100, FB_X = 622;
const bossSt = (t: number): St => {
  const look = LOOK_THEM, s = S;
  if (t < CUT.job) { // sawing; leans toward the abyss and juts his head at him on "YOU'RE FIRED."
    const root = { x: BOSS_X, y: GROUND_Y, s, flip: false };
    const talk = sm(70, 78, t) * (1 - sm(128, 136, t));
    const lean = 62 + 8 * talk + bump(t, 79, 5, 7) + bump(t, 92, 7, 8);
    const head = lerp(24, -16, talk) - bump(t, 79, 10, 7) - bump(t, 92, 12, 8);
    return { ...root, pose: sawBody("boss", t, root, lean, head), look, knife: "saw" };
  }
  if (t < 150) { const root = { x: BOSS_X, y: GROUND_Y, s, flip: false }; return { ...root, pose: snapBody("boss", t, CUT.job, root, 62, 10), look, knife: "hand", knifeTurn: 20 }; }
  if (t < 210) { // freeze, stare out at him rising; then looks at his knife, head cocked ("HUH?")
    const root = { x: BOSS_X, y: GROUND_Y, s, flip: false };
    const snapEnd = snapBody("boss", 150, CUT.job, root, 62, 10);
    const up = sm(150, 160, t), look2 = sm(178, 188, t), cock = sm(190, 194, t) * (1 - sm(204, 209, t));
    let p = mixPose(snapEnd, kneelUp(-22), up);
    p = { ...p, hip: [p.hip[0], p.hip[1] + Math.sin(t * 0.1) * 0.8] };
    const lookKnife: Pose = { ...kneelUp(30), lean: 20, hN: [52, -6], hF: [40, 60] };
    p = mixPose(p, lookKnife, look2);
    p = { ...p, head: p.head - 16 * cock, hF: lerpV(p.hF, [44, 22], cock) }; // head cock + palm-up
    return { ...root, pose: p, look, knife: "hand", knifeTurn: lerp(20, -40, look2) };
  }
  if (t < 232) { // yanked aside by the ex: tips back, scrambles up with stumbling steps, stands
    const x = keys(t, [[210, BOSS_X], [215, BOSS_X - 34, 5], [221, BOSS_X - 70, 6], [229, 160, 8]]);
    const base = bossSt(209.99).pose;
    const tip: Pose = { hip: [-20, -96], lean: -32, head: -18, hN: [36, -96], hF: [-50, -80], elbow: -1, fN: [60, -10], fF: [-60, -4] };
    const scr: Pose = { hip: [-6, -H + 30], lean: -14, head: -10, hN: [-20, -70], hF: [60, -50], elbow: -1, fN: [-30, -26], fF: [-56, 0] };
    const step: Pose = { hip: [-4, -H + 6], lean: -8, head: -6, hN: [30, 40], hF: [-40, 30], fN: [-10, 0], fF: [-40, -22] };
    const stand: Pose = { ...crossed(t), hN: [24, 70], hF: [-6, 72] };
    const p = t < 214 ? mixPose(base, tip, so(210, 214, t)) : t < 219 ? mixPose(tip, scr, sm(214, 219, t)) : t < 224 ? mixPose(scr, step, sm(219, 224, t)) : mixPose(step, stand, sm(224, 231, t));
    return { x, y: GROUND_Y, s, flip: false, pose: p, look, knife: "hand", knifeTurn: 30 };
  }
  // standing back, arms crossed (smug); shrug at the ex 305-330; steps up to lean out 470-489
  const shr = sm(306, 313, t) * (1 - sm(324, 332, t));
  if (t < 470) {
    let p = mixPose({ ...crossed(t), hN: [24, 70], hF: [-6, 72] }, crossed(t), sm(229, 236, t));
    p = mixPose(p, shrug(18 + Math.sin(t * 0.3) * 3), shr);
    return { x: 160, y: GROUND_Y, s, flip: false, pose: p, look, knife: "hand", knifeTurn: 60 };
  }
  if (t < 489) { const w = walkSt(t, 470, 487, 160, 270, s); return { x: w.x, y: GROUND_Y, s, flip: false, pose: mixPose(crossed(t), w.pose, sm(470, 474, t) * (1 - sm(485, 489, t))), look, knife: "hand", knifeTurn: 60 }; }
  const lean = mixPose(crossed(t), leanOutRub(t), sm(487, 495, t));
  const jerk = bump(t, CUT.friends, 1, 6);
  const before: Pose = { ...lean, lean: lean.lean + jerk * 8, head: lean.head - jerk * 6 };
  if (t < FALL.boss - 8) return { x: 270, y: GROUND_Y, s, flip: false, pose: before, look, knife: "hand", knifeTurn: 60 };
  const b = blast("boss", t, before);
  return { x: 270 + b.dx, y: GROUND_Y, s, flip: false, pose: b.pose, look, knife: "hand", knifeTurn: lerp(60, 100, sm(FALL.boss, FALL.boss + 10, t)) };
};

const exSt = (t: number): St => {
  const look = LOOK_THEM, s = S;
  const tap = (t: number) => { const u = (t % 10) / 10; return u < 0.35 ? Math.sin((u / 0.35) * Math.PI) : 0; };
  const impatient = (t: number): Pose => { const p = crossed(t, 1.3, -10); const k = tap(t); return { ...p, hip: [p.hip[0] - 4, p.hip[1] - k * 1.5], fN: [24, -k * 10] }; };
  if (t < 196) return { x: 140, y: GROUND_Y, s, flip: false, pose: impatient(t), look, knife: false };
  if (t < 207) { const w = walkSt(t, 196, 207, 140, 196, s); return { x: w.x, y: GROUND_Y, s, flip: false, pose: mixPose(impatient(t), w.pose, sm(196, 199, t)), look, knife: false }; }
  if (t < 216) { // grabs the boss by the shoulder and yanks him aside (behind her)
    const root = { x: 196, y: GROUND_Y, s, flip: false };
    const bj = solvePose(bossSt(209.99).pose); const bsh = toW({ x: BOSS_X, y: GROUND_Y, s, flip: false }, bj.sh);
    const reach = sm(207, 210, t), yank = so(210, 215, t);
    const p0: Pose = { hip: [0, -H + 4], lean: 10, head: 6, hN: [60, 20], hF: [-10, 120], fN: [34, 0], fF: [-26, 0] };
    const p1: Pose = { hip: [-6, -H + 10], lean: -6, head: 4, hN: [0, 0], hF: [20, 40], fN: [34, 0], fF: [-30, 0] };
    const target = lerpV(bsh, [130, 1040], yank);
    const p = aim(root, mixPose(mixPose(walk(0.5), p0, reach), p1, yank), reach > 0 ? lerpV([250, 1020], target, Math.max(reach, yank)) : null);
    return { ...root, pose: p, look, knife: false };
  }
  if (t < 228) { const w = walkSt(t, 216, 228, 196, EX_X - 4, s, 1.15); return { x: w.x, y: GROUND_Y, s, flip: false, pose: w.pose, look, knife: t > 222 ? "hand" : false, knifeTurn: 80 }; }
  if (t < 240) { // kneels at LOVE; a dismissive back-hand flick at him with the far hand ("WE'RE DONE.")
    const root = { x: EX_X - 4 + 4 * sm(228, 236, t), y: GROUND_Y, s, flip: false };
    const kneel: Pose = { ...kneelUp(-10), hN: [40, 60] };
    let p = mixPose(walk(0), kneel, sm(228, 234, t));
    const flick = sm(229, 232, t) * (1 - sm(236, 240, t)), wind = sm(227, 229, t) * (1 - sm(229, 231, t));
    p = { ...p, hF: lerpV(lerpV(p.hF, [20, 20], wind), [86, -64], flick), head: p.head - 10 * flick, lean: p.lean - 8 * flick };
    if (t > 236) p = mixPose(p, sawBody("ex", t, root, 62, 24), sm(236, 240, t));
    return { ...root, pose: p, look, knife: "hand", knifeTurn: 40 };
  }
  const root = { x: EX_X, y: GROUND_Y, s, flip: false };
  if (t < CUT.love) return { ...root, pose: sawBody("ex", t, root, 62 + bump(t, 262, 5, 8), 24 - bump(t, 262, 14, 8)), look, knife: "saw" };
  if (t < 306) return { ...root, pose: snapBody("ex", t, CUT.love, root, 62, 12), look, knife: "hand", knifeTurn: 20 };
  if (t < 330) { // sits up, turns back to the boss, shrugs: "it went UP?"
    const flip = t >= 309;
    const p0 = snapBody("ex", 306, CUT.love, root, 62, 12);
    const up = kneelUp(-8);
    const sh: Pose = { ...kneelUp(16 + Math.sin(t * 0.3) * 3), lean: 0, hN: [60, 14], hF: [50, 8], elbow: 1 };
    const p = t < 309 ? mixPose(p0, up, sm(305, 309, t)) : mixPose(up, sh, sm(310, 315, t));
    return { x: EX_X - (flip ? 50 : 0), y: GROUND_Y, s, flip, pose: p, look, knife: "hand", knifeTurn: 20 };
  }
  if (t < 346) { // gets up facing left and steps back out of the friends' way, turns to face the edge
    const w = walkSt(t, 334, 344, EX_X - 50, 300, s);
    const up = mixPose({ ...kneelUp(16), lean: 0, hN: [60, 14], hF: [50, 8], elbow: 1 }, POSES.stand(), sm(328, 334, t));
    const p = t < 334 ? up : mixPose(w.pose, crossed(t, 1.3, -10), sm(342, 346, t));
    return { x: t < 334 ? EX_X - 50 : w.x, y: GROUND_Y, s, flip: t < 344, pose: p, look, knife: "hand", knifeTurn: 70 };
  }
  if (t < 472) return { x: 300, y: GROUND_Y, s, flip: false, pose: impatient(t), look, knife: "hand", knifeTurn: 70 };
  if (t < 489) { const w = walkSt(t, 472, 487, 300, 360, s); return { x: w.x, y: GROUND_Y, s, flip: false, pose: mixPose(impatient(t), w.pose, sm(472, 475, t) * (1 - sm(485, 489, t))), look, knife: "hand", knifeTurn: 70 }; }
  const lo = mixPose(crossed(t, 1.3), leanOutClasp(t, 0.9), sm(487, 494, t));
  const jerk = bump(t, CUT.friends, 1, 6);
  const before: Pose = { ...lo, lean: lo.lean + jerk * 8, head: lo.head - jerk * 6 };
  if (t < FALL.ex - 8) return { x: 360, y: GROUND_Y, s, flip: false, pose: before, look, knife: "hand", knifeTurn: 70 };
  const b = blast("ex", t, before);
  return { x: 360 + b.dx, y: GROUND_Y, s, flip: false, pose: b.pose, look, knife: "hand", knifeTurn: lerp(70, 100, sm(FALL.ex, FALL.ex + 10, t)) };
};

const friendASt = (t: number): St => {
  const look = LOOK_BACK, s = SB, x0 = -40;
  const surprise = (t: number) => bump(t, 140, 1, 14) + bump(t, 302, 1, 14); // at each lift: a startled lean back
  if (t < 325) { const p = filming(t, 0, "N"); const k = surprise(t); return { x: x0, y: YB, s, flip: false, pose: { ...p, lean: p.lean - 10 * k, head: p.head - 8 * k }, look, knife: false, phone: "N" }; }
  if (t < 344) { // rush to the FRIENDS stake (a beat of anticipation, then a dash), the phone goes in the pocket
    const d = dashSt(t, 327, 344, x0, FA_X - 8, s);
    const p = t < 327 ? mixPose(filming(t, 0, "N"), { ...POSES.stand(), lean: -8, hip: [0, -H + 8] }, sm(325, 327, t)) : d.pose;
    return { x: t < 327 ? x0 : d.x, y: YB, s, flip: false, pose: p, look, knife: t > 337 ? "hand" : false, phone: t < 333 ? "N" : undefined, knifeTurn: 60 };
  }
  const yy = lerp(YB, GROUND_Y, sm(340, 350, t));
  const root = { x: FA_X + 8 * (1 - so(344, 352, t)) - 8, y: yy, s, flip: false };
  root.x = FA_X - 8 + 8 * so(344, 352, t); // skids into the kneel
  if (t < 351) {
    const kn = kneelSaw(0, 50, 10);
    return { ...root, pose: aim(root, mixPose(dashSt(343.9, 327, 344, x0, FA_X - 8, s).pose, kn, so(344, 350, t)), null, so(346, 351, t) > 0 ? lerpV([root.x + 120, 1080], ropePt("friends", t, D_HOLD, 1), so(346, 351, t)) : null), look, knife: "hand", knifeTurn: 40 };
  }
  if (t < CUT.friends) { // saws angrily; two-handed at times; juts at him on "BYE, LOSER."
    const talk = sm(350, 356, t) * (1 - sm(374, 382, t));
    const two = 1 - sm(352, 358, t) * (1 - sm(388, 394, t)) - sm(430, 436, t) * (1 - sm(462, 468, t));
    const lo = sm(489, 500, t);
    const lean = 62 + 6 * talk + bump(t, 354, 6, 7) + bump(t, 364, 7, 8) + 6 * lo;
    const head = lerp(24, -14, Math.max(talk, lo * 0.8)) - bump(t, 354, 10, 7) - bump(t, 364, 12, 8);
    return { ...root, pose: sawBody("friendA", t, root, lean, head, clamp(two), 1 + 0.2 * clamp(two)), look, knife: "saw" };
  }
  const before = snapBody("friendA", Math.min(t, 546), CUT.friends, root, 68, -6);
  if (t < FALL.friendA - 8) return { ...root, pose: before, look, knife: "hand", knifeTurn: 20 };
  const b = blast("friendA", t, before);
  return { ...root, x: root.x + b.dx, pose: b.pose, look, knife: "hand", knifeTurn: lerp(20, 100, sm(FALL.friendA, FALL.friendA + 10, t)) };
};

const friendBSt = (t: number): St => {
  const look = LOOK_BACK, s = SB, x0 = 25;
  const surprise = (t: number) => bump(t, 141, 1, 14) + bump(t, 303, 1, 14);
  if (t < 326) { const p = filming(t, 2.1, "N"); const k = surprise(t); return { x: x0, y: YB, s, flip: false, pose: { ...p, lean: p.lean - 10 * k, head: p.head - 8 * k }, look, knife: false, phone: "N" }; }
  if (t < 345) {
    const d = dashSt(t, 328, 345, x0, FB_X, s);
    const p = t < 328 ? mixPose(filming(t, 2.1, "N"), { ...POSES.stand(), lean: -8, hip: [0, -H + 8], hN: [62, -30] }, sm(326, 328, t)) : { ...d.pose, hN: [60, -34] as V };
    return { x: t < 328 ? x0 : d.x, y: YB, s, flip: false, pose: p, look, knife: false, phone: "N" };
  }
  // crouched on the very edge: far hand pulls the rope taut, near hand keeps filming him
  const root = { x: FB_X, y: YB, s, flip: false };
  const tug = Math.sin(t * 0.14), lo = sm(489, 500, t), k = snick(t) * 0.6;
  const crouch: Pose = { hip: [-20, -80 + tug * 2], lean: 30 - tug * 5 + 10 * lo + k * 5, head: -22 - 10 * lo + k * 8, hN: [70 + 24 * lo, -52 - 10 * lo], hF: [30, 120], elbow: 1, fN: [16, 0], fF: [-22, 0] };
  const settle = so(345, 352, t);
  const grab = ropePt("friends", t, 100, 1);
  if (t < CUT.friends) {
    const p = aim(root, mixPose({ ...d0(), hN: [60, -34] }, crouch, settle), null, lerpV([root.x + 90, 1060], grab, settle));
    return { ...root, pose: p, look, knife: false, phone: "N" };
  }
  // the rope goes: far hand jerks up empty, then the blast
  const g0 = ropePt("friends", CUT.friends, 100, 1);
  const hand = lerpV(lerpV(g0, [g0[0] - 6, g0[1] - 30], so(534, 538, t)), [g0[0] - 20, g0[1] - 10], sm(540, 546, t));
  const before = aim(root, crouch, null, hand);
  if (t < FALL.friendB - 8) return { ...root, pose: before, look, knife: false, phone: "N" };
  const b = blast("friendB", t, before);
  return { ...root, x: root.x + b.dx, pose: b.pose, look, knife: false, phone: t < PHONE_DROP ? "N" : "drop", dropT: t - PHONE_DROP };
};
const d0 = () => dashSt(344.99, 328, 345, 25, FB_X, SB).pose;
const PHONE_DROP = 574;

const STATE: Record<ThemId, (t: number) => St> = { boss: bossSt, ex: exSt, friendA: friendASt, friendB: friendBSt };

// ---------------------------------------------------------------- public API
export const themRoot = (id: ThemId, t: number) => { const st = STATE[id](t); return { x: st.x, y: st.y, s: st.s, flip: st.flip }; };
export const themPose = (id: ThemId, t: number) => STATE[id](t).pose;
export const themHead = (id: ThemId, t: number): V => { const st = STATE[id](t); return toW(st, solvePose(st.pose).head); };
export const themHands = (id: ThemId, t: number) => { const st = STATE[id](t), j = solvePose(st.pose); return { near: toW(st, j.wN), far: toW(st, j.wF) }; };
export const knifeAt = (id: ThemId, t: number): { pos: V; angle: number; tip: V; visible: boolean } => {
  const st = STATE[id](t), j = solvePose(st.pose);
  const pos = toW(st, j.wN);
  let angle: number;
  if (st.knife === "saw") { const c = cutPoint(STAKE_OF[id]!, t); angle = (Math.atan2(c[1] - pos[1], c[0] - pos[0]) * 180) / Math.PI; }
  else { const e = toW(st, j.eN); angle = (Math.atan2(pos[1] - e[1], pos[0] - e[0]) * 180) / Math.PI + sg(st) * (st.knifeTurn ?? 0); }
  const a = (angle * Math.PI) / 180;
  return { pos, angle, tip: [pos[0] + Math.cos(a) * KNIFE.blade, pos[1] + Math.sin(a) * KNIFE.blade], visible: !!st.knife };
};

// ---------------------------------------------------------------- props on the figures (local coordinates)
const Tie: React.FC<{ j: Joints; t: number }> = ({ j }) => {
  const ux = j.sh[0] - j.hip[0], uy = j.sh[1] - j.hip[1], L = Math.hypot(ux, uy) || 1, u: V = [ux / L, uy / L], f: V = [-u[1], u[0]];
  const k: V = [j.sh[0] + f[0] * 9 - u[0] * 4, j.sh[1] + f[1] * 9 - u[1] * 4];
  const down: V = [-u[0], -u[1]], lean = clamp(Math.abs(u[0]) * 1.4); // hangs down the chest; dangles when he leans over
  const dir = lerpV(down, [0, 1], lean * 0.8), dl = Math.hypot(dir[0], dir[1]) || 1, d: V = [dir[0] / dl, dir[1] / dl], n: V = [-d[1], d[0]];
  const P = (a: number, b: number) => `${(k[0] + d[0] * a + n[0] * b).toFixed(1)} ${(k[1] + d[1] * a + n[1] * b).toFixed(1)}`;
  return (
    <g>
      <path d={`M${P(0, -6)} L${P(0, 6)} L${P(9, 3.5)} L${P(9, -3.5)} Z`} fill="#2d3a55" stroke="#e8e8e8" strokeWidth={1.6} strokeLinejoin="round" />
      <path d={`M${P(8, -3)} L${P(8, 3)} L${P(50, 8)} L${P(60, 0)} L${P(50, -8)} Z`} fill="#2d3a55" stroke="#e8e8e8" strokeWidth={1.6} strokeLinejoin="round" />
    </g>
  );
};
const Bag: React.FC<{ j: Joints; t: number }> = ({ j, t }) => { // handbag on the crook of the near elbow, swinging a little late
  const sw = Math.sin((t - 3) * 0.2) * 3, e = j.eN;
  const cx = e[0] + sw, top = e[1] + 14;
  return (
    <g>
      <path d={`M${(e[0] - 8).toFixed(1)} ${(top + 2).toFixed(1)} Q${e[0].toFixed(1)} ${(e[1] - 6).toFixed(1)} ${(e[0] + 8).toFixed(1)} ${(top + 2).toFixed(1)}`} fill="none" stroke="#e8e8e8" strokeWidth={2.4} />
      <path d={`M${(cx - 17).toFixed(1)} ${(top + 26).toFixed(1)} L${(cx - 13).toFixed(1)} ${top.toFixed(1)} L${(cx + 13).toFixed(1)} ${top.toFixed(1)} L${(cx + 17).toFixed(1)} ${(top + 26).toFixed(1)} Z`} fill="#2a2a30" stroke="#e8e8e8" strokeWidth={2.2} strokeLinejoin="round" />
      <line x1={cx - 12} y1={top + 8} x2={cx + 12} y2={top + 8} stroke="#e8e8e8" strokeWidth={1.2} opacity={0.6} />
    </g>
  );
};
const Phone: React.FC<{ at: V; ang?: number; glow?: number }> = ({ at, ang = -8, glow = 1 }) => (
  <g transform={`translate(${at[0].toFixed(1)} ${at[1].toFixed(1)}) rotate(${ang.toFixed(1)})`}>
    <circle cx={0} cy={-14} r={34} fill="#cfe6ff" opacity={0.13 * glow} />
    <circle cx={0} cy={-14} r={18} fill="#cfe6ff" opacity={0.18 * glow} />
    <rect x={-9} y={-30} width={18} height={32} rx={3} fill="#15171c" stroke="#e8e8e8" strokeWidth={1.8} />
    <rect x={-6.5} y={-27.5} width={13} height={27} rx={1.5} fill="#d9ecff" opacity={0.6 + 0.4 * glow} />
  </g>
);

export const Them: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {IDS.map((id) => {
      const st = STATE[id](t);
      const hold = (j: Joints) => {
        if (id === "boss") return <Tie j={j} t={t} />;
        if (id === "ex") return <Bag j={j} t={t} />;
        if (st.phone === "N") return <Phone at={j.wN} />;
        if (st.phone === "F") return <Phone at={j.wF} />;
        if (st.phone === "drop") { // slips out of the hand, falls, bounces once, lies glowing on the ground
          const d = st.dropT ?? 0, start = j.wN, g = st.y - 4;
          const fallT = 9, y0 = (start[1] * st.s + st.y);
          let wy: number, ang: number;
          if (d < fallT) { wy = y0 + (g - y0) * (d / fallT) ** 2; ang = -8 + d * 14; }
          else { const b = d - fallT; wy = g - Math.max(0, Math.sin(Math.min(b, 6) / 6 * Math.PI) * 14); ang = b < 6 ? 120 + b * 10 : 90; }
          const lx = start[0] + 14 * clamp(d / 12);
          return <Phone at={[lx, (wy - st.y) / st.s]} ang={ang} glow={1} />;
        }
        return null;
      };
      return <Hero key={id} x={st.x} y={st.y} s={st.s} flip={st.flip} pose={st.pose} look={st.look} hold={hold} shadow={0.3} />;
    })}
  </g>
);

// ---------------------------------------------------------------- sound frames
const strokes = (sw: Saw) => { // every stroke reversal (both directions): one "rasp" per stroke
  const out: number[] = [];
  for (let t = sw.t0; t < sw.t1; t++) { const p0 = t * (sw.hz / 30) + sw.ph, p1 = (t + 1) * (sw.hz / 30) + sw.ph; if (Math.floor(p0 * 2 + 0.5) !== Math.floor(p1 * 2 + 0.5)) out.push(t + 1); }
  return out;
};
export const THEM_EVENTS = {
  saw: { boss: strokes(SAW.boss!), ex: strokes(SAW.ex!), friendA: strokes(SAW.friendA!) },
  snap: [CUT.job, CUT.love, CUT.friends],
  knifeJerk: [CUT.job + 1, CUT.love + 1, CUT.friends + 1],
  shoveGrab: 209, shoveYank: 211, stumbleSteps: [215, 220, 226], bossStands: 229,
  exFootTaps: Array.from({ length: 20 }, (_, i) => i * 10).filter((f) => f < 196).concat(Array.from({ length: 13 }, (_, i) => 350 + i * 10).filter((f) => f < 472)),
  exFlick: 230, exKneel: 233, friendsKneelSkid: 345,
  snickers: SNICKER.map(([a, b]) => [a, b] as [number, number]),
  friendsDash: [327, 345],
  falls: { friendA: FALL.friendA + 7, friendB: FALL.friendB + 7, ex: FALL.ex + 7, boss: FALL.boss + 7 }, // backside hits the ground
  phoneDrop: PHONE_DROP, phoneHitsGround: PHONE_DROP + 9,
};
