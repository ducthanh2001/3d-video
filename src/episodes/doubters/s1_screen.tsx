// Scene 1 (screen) of "Your doubters are your future audience." (SCRIPT-doubters-audience.md v3, Cảnh 1). 247 frames, the hook.
// t 0-76    DAY 1, a school yard in the afternoon: YOU (white) crashes out of a back spin on the concrete (t 3), then tries a kick-up
//           freeze and crashes again (t 31, t 58). FALLS 1 -> 2 -> 3. The 4 DOUBTERS laugh doubled over, point hard, red HA HA
//           bubbles, red rings; each fall = shake + a 0.3 s punch-zoom on them; STOCKY mimics the face-plant (t 36-60).
//           After fall 3 YOU kneels with his hands on his head.
// t 76-101  REVEAL 1: a fast pull-back: the yard is a giant LED screen in a night arena. Present YOU stands on the stage under a
//           spotlight; the same 4 sit in the FRONT ROW clapping. DOUBTERS -> AUDIENCE (gold), DAY 1 -> DAY 1,000.
// t 148-190 REVEAL 2: YOU kicks up into the same move in sync with day-1 YOU on the screen: he LOCKS a handstand freeze (t 157),
//           day-1 YOU crashes (t 163). The arena erupts: gold rings, flashes, crowd stands, the 4 recoil then stand clapping.
// t 190-246 the camera dives to the front row: 4 doubters clapping, each holding a gold "FRONT ROW" ticket. Hold.
import React from "react";
import { V, clamp, ease, hash, lerp, lerpV } from "../../kit/core";
import { BONE, HIP_H, Hero, HeroLook, Pose, mixPose, solvePose } from "../../kit/hero";
import { Dust, Glow, ImpactRing, Particles, drawSpark } from "../../kit/fx";
import {
  Bubble, Count, DOUBTER_S, DOUBT_LOOK, Doubter, DoubterKind, EMOTE, GOLD, GroupLabel, INK, RED, Rings, SANS, YOU_LOOK, YouTag, bump, fmt, shake,
} from "./common";

const H = HIP_H, AR = BONE.uArm + BONE.fArm, D2R = Math.PI / 180;
const FLIP = 76, PB = 25; // the pull-back
const LOCK = 157; // present YOU locks the freeze
const SCR_CRASH = 163; // day-1 YOU on the screen crashes at the same move
const DIVE0 = 190, DIVE1 = 216;

// ---------------------------------------------------------------- geometry
/** yard picture (DAY 1) in its own coords: at t < 76 it IS the frame. Region drawn = the LED screen's content. */
const YR = { x: -560, y: 300, w: 2200, h: 1660 };
const Y0: V = [540, 1130]; // centre of that region
/** arena (wide shot = frame coords at z 1). The screen shows the yard region scaled by KS around S0. */
const KS = 0.31, S0: V = [540, 940];
/** at t < 76 the yard is seen a little closer than the screen's full picture (ZY around YF) */
const ZY = 1.12, YF: V = [530, 1330], YC: V = [540, 1290];
const ys2a = (p: V): V => [S0[0] + KS * (p[0] - Y0[0]), S0[1] + KS * (p[1] - Y0[1])];
const SCR = { x: S0[0] - (KS * YR.w) / 2, y: S0[1] - KS * (Y0[1] - YR.y), w: KS * YR.w, h: KS * YR.h };

const rotV = (p: V, deg: number): V => { const a = deg * D2R, c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const handsMid = (p: Pose): V => { const j = solvePose(p); return [(j.wN[0] + j.wF[0]) / 2, (j.wN[1] + j.wF[1]) / 2]; };
type Fig = { pose: Pose; rot: number; root: V };
/** root that puts the local point `loc` (rotated by rot, scaled by s) on the world point `at` (no flip) */
const anchor = (loc: V, rot: number, s: number, at: V): V => { const q = rotV(loc, rot); return [at[0] - s * q[0], at[1] - s * q[1]]; };
const worldJ = (f: Fig, s: number, flip = false) => {
  const j = solvePose(f.pose), k = flip ? -1 : 1;
  const w = (p: V): V => { const q = rotV(p, f.rot); return [f.root[0] + k * s * q[0], f.root[1] + s * q[1]]; };
  return { head: w(j.head), hip: w(j.hip), sh: w(j.sh), wN: w(j.wN), wF: w(j.wF), eN: w(j.eN), aN: w(j.aN), aF: w(j.aF) };
};
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
/** keyed pose track: [frame, pose] pairs, eased moves between them, last one holds */
const track = (u: number, keys: [number, Pose][]): Pose => {
  for (let i = 1; i < keys.length; i++) if (u < keys[i][0]) return mixPose(keys[i - 1][1], keys[i][1], ease.inOut((u - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
  return keys[keys.length - 1][1];
};
const bounce = (p: Pose, u: number, a: number): Pose => (u < 5 ? { ...p, hip: [p.hip[0], p.hip[1] - a * Math.sin((u / 5) * Math.PI) * (1 - u / 5)] } : p);

// ---------------------------------------------------------------- YOU's poses (face right)
const STAND = EMOTE.resolve();
const LOAD: Pose = { hip: [-10, -100], lean: 75, head: -30, hN: [30, 128], hF: [22, 130], fN: [30, 0], fF: [-24, 0] };
/** handstand, written upright (drawn with rot 180) */
const HS: Pose = { hip: [0, -H], lean: 0, head: -26, hN: [5, -AR + 3], hF: [-5, -AR + 3], fN: [10, 0], fF: [-10, 0] };
/** the freeze he locks on day 1,000: legs split wide, one knee bent */
const FREEZE: Pose = { hip: [0, -H + 4], lean: -4, head: -26, hN: [5, -AR + 3], hF: [-5, -AR + 3], fN: [112, -62], fF: [-118, -40] };
const FF: Pose = { hip: [0, -16], lean: 86, head: -18, hN: [66, 24], hF: [52, 26], fN: [-188, -10], fF: [-176, -14] };
const LIE: Pose = { hip: [0, -16], lean: -86, head: -10, hN: [-104, 20], hF: [44, 22], fN: [184, -10], fF: [172, -14] };
const SITUP: Pose = { hip: [0, -14], lean: 30, head: 16, hN: [10, 118], hF: [-24, 116], fN: [120, 0], fF: [104, -6] };
const PUSHUP = EMOTE.pushUp(), ONEKNEE = EMOTE.oneKnee();
const KNEE_HEAD: Pose = { hip: [-6, -100], lean: 30, head: 40, hN: [26, -48], hF: [10, -40], elbow: -1, fN: [70, 0], fF: [-92, -4] };
const LOAD_HM = handsMid(LOAD), FF_HM = handsMid(FF);

/** mid back-spin on the shoulders, legs up in a V that sweeps round (ph = spin phase) */
const backSpin = (ph: number): Pose => {
  const a1 = -6 + 20 * Math.sin(ph), a2 = 62 - 20 * Math.sin(ph), hip: V = [0, -92];
  const leg = (a: number): V => [hip[0] + Math.sin(a * D2R) * 196, hip[1] - Math.cos(a * D2R) * 196];
  return { hip, lean: -118, head: 44, hN: [36, 30], hF: [-24, 36], fN: leg(a1), fF: leg(a2) };
};
/** the kick-up between LOAD (u 0) and the inverted pose `end` (u 1): the far leg leads (scissor) */
const kickPose = (u: number, end: Pose): Pose => {
  const p = mixPose(LOAD, end, u), s = Math.sin(Math.PI * u);
  // arms stay straight and planted: interpolate them in polar form (with rot = 180 u their world direction stays pointing at the floor)
  const polar = (a: V, b: V): V => {
    const r = lerp(Math.hypot(a[0], a[1]), Math.hypot(b[0], b[1]), u), g = lerp(Math.atan2(a[1], a[0]), Math.atan2(b[1], b[0]), u);
    return [Math.cos(g) * r, Math.sin(g) * r];
  };
  return { ...p, hN: polar(LOAD.hN, end.hN), hF: polar(LOAD.hF, end.hF), fN: [p.fN[0] + 50 * s, p.fN[1] + 30 * s], fF: [p.fF[0] - 110 * s, p.fF[1] - 70 * s] };
};
const breath = (t: number, p: Pose, a = 1): Pose => ({ ...p, hip: [p.hip[0], p.hip[1] + Math.sin(t * 0.12) * 1.6 * a], lean: p.lean + Math.sin(t * 0.12) * 1.2 * a });

// ---------------------------------------------------------------- day-1 YOU (yard)
const YS = 0.95, YX = 232, YG = 1600, YR0: V = [YX, YG];
const CRASH = [31, 58, 124, SCR_CRASH, 206];
const FALL_Y = [3, ...CRASH]; // every crash in the yard

/** the kick-up attempt; v = frames since the attempt started (load 0-3, kick 3-9, then fail or lock) */
const kickPhase = (v: number, R0: V, s: number, fail: boolean, idle: Pose): Fig => {
  const Hs: V = [R0[0] + s * LOAD_HM[0], R0[1] + s * LOAD_HM[1]];
  if (v < 3) return { pose: mixPose(idle, LOAD, ease.inOut(v / 3)), rot: 0, root: R0 };
  if (v < 9) {
    const u = ease.inOut((v - 3) / 6), pose = kickPose(u, fail ? HS : mixPose(HS, FREEZE, clamp((v - 6) / 3))), rot = 180 * u;
    return { pose, rot, root: anchor(handsMid(pose), rot, s, Hs) };
  }
  if (!fail) {
    const u = v - 9, settle = 6 * Math.exp(-u * 0.32) * Math.sin(u * 1.1);
    const pose: Pose = { ...FREEZE, hip: [0, -H + 4 + Math.sin(u * 0.14) * 1.5], fN: [FREEZE.fN[0], FREEZE.fN[1] + Math.sin(u * 0.1) * 3] };
    return { pose, rot: 180 + settle, root: anchor(handsMid(pose), 180 + settle, s, Hs) };
  }
  // wobble: legs flail, elbows give, then the legs crash back down and he face-plants
  const wob = (w: number): Fig => {
    const pose: Pose = { ...HS, hN: [5, -AR + 3 + 22 * w], hF: [-5, -AR + 3 + 18 * w], fN: [10 + 60 * Math.sin(w * 7), -20 * w], fF: [-10 - 70 * Math.sin(w * 7 + 1), -30 * w] };
    const rot = 180 + 16 * Math.sin(w * 6.5) - 12 * w;
    return { pose, rot, root: anchor(handsMid(pose), rot, s, Hs) };
  };
  if (v < 12) return wob((v - 9) / 3);
  const w1 = wob(1), u = ease.in(clamp((v - 12) / 3));
  const pose = mixPose(w1.pose, FF, u), rot = lerp(w1.rot, 0, u);
  return { pose, rot, root: anchor(handsMid(pose), rot, s, Hs) };
};
/** face-down crash at u 0, then up in stages; long = the despair version (kneels with his hands on his head) */
const getUp = (u: number, R0: V, s: number, long: boolean): Fig => {
  const Rc: V = [R0[0] + s * (LOAD_HM[0] - FF_HM[0]), R0[1]];
  const keys: [number, Pose][] = long
    ? [[0, FF], [4, FF], [8, PUSHUP], [12, KNEE_HEAD], [40, KNEE_HEAD], [44, ONEKNEE], [49, STAND]]
    : [[0, FF], [3, FF], [6, PUSHUP], [9, ONEKNEE], [12, STAND]];
  const st = keys[keys.length - 1][0];
  let pose = u >= st ? breath(u, STAND) : track(u, keys);
  pose = bounce(pose, u, 12);
  if (long && u > 12 && u < 40) pose = { ...pose, lean: pose.lean + Math.sin(u * 0.9) * 2.5, head: pose.head + Math.sin(u * 0.9) * 3 }; // sobbing breath
  return { pose, rot: 0, root: lerpV(Rc, R0, ease.inOut(clamp((u - (st - 4)) / 4))) };
};
const day1 = (t: number): Fig => {
  if (t < 3) return { pose: mixPose(backSpin(t * 0.9), LIE, ease.in(clamp(t / 3))), rot: 0, root: YR0 };
  if (t < CRASH[0] - 15) {
    const u = t - 3; // up from the back: lie still, sit up, one knee, stand
    return { pose: bounce(track(u, [[0, LIE], [4, LIE], [7, SITUP], [10, ONEKNEE], [13, STAND]]), u, 14), rot: 0, root: YR0 };
  }
  for (let k = 0; k < CRASH.length; k++) {
    const c = CRASH[k];
    if (t < c) {
      if (k > 0 && t < c - 15) return getUp(t - CRASH[k - 1], YR0, YS, k === 2);
      return kickPhase(t - (c - 15), YR0, YS, true, k > 0 ? breath(t, STAND) : STAND);
    }
  }
  return getUp(t - CRASH[CRASH.length - 1], YR0, YS, false);
};

// ---------------------------------------------------------------- the doubters in the yard (face left = flip)
const DY: { k: DoubterKind; x: number; y: number; s: number }[] = [
  { k: 0, x: 626, y: 1626, s: 0.9 }, { k: 1, x: 736, y: 1590, s: 0.86 }, { k: 2, x: 846, y: 1626, s: 0.92 }, { k: 3, x: 952, y: 1590, s: 0.86 },
];
const fallsBy = (t: number) => FALL_Y.filter((f) => t >= f).length;
/** the hard point after each fall: cocks back (-) then thrusts (+), relaxes */
const jabAt = (t: number, i: number) => {
  let j = 0;
  for (const f of FALL_Y) {
    const u = t - f - i * 0.7;
    if (u > -3 && u < 0) j = Math.min(j, -0.6 * Math.sin(((u + 3) / 3) * Math.PI * 0.5));
    else if (u >= 0 && u < 14) j = Math.max(j, u < 3 ? ease.out(u / 3) : 1 - ease.inOut((u - 3) / 11));
  }
  return j;
};
const laughPose = (t: number, i: number, kind: number): Pose => {
  const I = Math.min(1.5, 0.85 + 0.2 * fallsBy(Math.min(t, 70)));
  const ph = t * (0.5 + 0.06 * I) + i * 1.9, d = 0.5 + 0.5 * Math.sin(ph), jab = jabAt(t, i);
  const lean = lerp(-10, 40, d) * (0.6 + 0.4 * Math.min(1, I)) + jab * 12, L = lean * D2R;
  const head = lerp(-28, 22, d) - jab * 6;
  const hip: V = [lerp(6, -14, d) - jab * 6, -H + lerp(2, 24, d) * I];
  const aim = (16 + 10 * d - 8 * jab) * D2R, rl = lerp(104, 141, clamp(0.45 + 0.55 * jab + 0.2 * d));
  const hN: V = [Math.cos(aim) * rl, Math.sin(aim) * rl];
  let hF: V = [-Math.sin(L) * 72 + Math.cos(L) * 30, Math.cos(L) * 72 + Math.sin(L) * 30]; // on the belly
  if (kind === 1) { const a = L + head * 0.7 * D2R; hF = [Math.sin(a) * 40 + Math.cos(a) * 34, -Math.cos(a) * 40 + Math.sin(a) * 34 + 8]; } // hand to the mouth
  if (kind === 3) { const sl = Math.abs(Math.sin(ph * 2)); hF = [-Math.sin(L) * 124 + 38, Math.cos(L) * 124 + 64 - 26 * sl]; } // slaps the knee
  return { hip, lean, head, hN, hF, elbow: 1, fN: [30, 0], fF: [-28, 0] };
};
/** STOCKY mocks the face-plant after fall 2 */
const MOCK_UP: Pose = { hip: [0, -H - 6], lean: -14, head: -24, hN: [70, -116], hF: [-52, -104], fN: [22, -14], fF: [-26, 0] };
const MOCK_DIVE: Pose = { hip: [14, -118], lean: 64, head: -12, hN: [126, -4], hF: [112, 14], fN: [34, 0], fF: [-140, -70] };
const doubterYard = (t: number, i: number, kind: number): Pose => {
  const base = laughPose(t, i, kind);
  if (kind !== 2 || t < 33 || t > 64) return base;
  const u = t - 33, kick = (a: number) => Math.sin(u * 1.5 + a) * 0.5 + 0.5;
  const ffk: Pose = { ...FF, hN: [66, 24 - 26 * kick(0)], hF: [52, 26 - 26 * kick(1.6)], fN: [-170, -20 - 80 * kick(0.4)], fF: [-150, -30 - 70 * kick(2)] };
  return track(u, [[0, laughPose(33, i, kind)], [3, MOCK_UP], [6, MOCK_DIVE], [9, ffk], [17, ffk], [21, PUSHUP], [25, ONEKNEE], [31, base]]);
};

// ---------------------------------------------------------------- present YOU (arena stage)
const PX = 372, SG = 1404, PS = 0.62, PR0: V = [PX, SG];
const SALUTE: Pose = { hip: [0, -H], lean: -6, head: -20, hN: [34, -AR + 20], hF: [-12, AR - 26], elbow: 1, fN: [28, 0], fF: [-26, 0] };
const presentYou = (t: number): Fig => {
  const k0 = SCR_CRASH - 15; // he kicks in sync with day-1 YOU on the screen
  if (t >= k0) return kickPhase(t - k0, PR0, PS, false, breath(t, STAND));
  let pose = breath(t, STAND, 1.4);
  const sal = sm(104, 110, t) * (1 - sm(124, 131, t));
  if (sal > 0) pose = mixPose(pose, SALUTE, sal);
  // prep: bounce on the knees, shake out the wrists, eyes down
  const prep = sm(133, 137, t) * (1 - sm(144, k0, t));
  if (prep > 0) pose = { ...pose, hip: [pose.hip[0], pose.hip[1] + prep * (8 + 6 * Math.sin(t * 0.7))], hN: [pose.hN[0] + prep * 8 * Math.sin(t * 1.9), pose.hN[1]], hF: [pose.hF[0] - prep * 8 * Math.sin(t * 1.9 + 1), pose.hF[1]], head: pose.head + prep * 14 };
  return { pose, rot: 0, root: PR0 };
};

// ---------------------------------------------------------------- the front row (arena), face left
const FY = 1712, FS = 0.62;
const FR: { k: DoubterKind; x: number }[] = [{ k: 0, x: 612 }, { k: 1, x: 742 }, { k: 2, x: 868 }, { k: 3, x: 992 }];
const SIT: Pose = { hip: [0, -106], lean: 6, head: -14, hN: [70, 70], hF: [56, 76], fN: [92, 0], fF: [116, 0] };
const STAND_UP_DX = 86;
const frontPose = (t: number, i: number): { pose: Pose; dx: number } => {
  const open = Math.pow(Math.abs(Math.sin(t * 0.42 + i * 0.8)), 0.7); // hands meet when 0
  const sitClap: Pose = { ...SIT, lean: 8 - 3 * open, head: -16, hN: [56, -6 + 4 * open], hF: [lerp(52, 6, open), lerp(-4, 22, open)] };
  const standClap: Pose = { hip: [0, -H + 2 - 4 * (1 - open)], lean: 2 - 3 * open, head: -18, hN: [60, 6 + 4 * open], hF: [lerp(56, 8, open), lerp(10, 34, open)], elbow: 1, fN: [26, 0], fF: [-24, 0] };
  const recoil: Pose = { ...SIT, hip: [-8, -106], lean: -22, head: -26, hN: [58, -112], hF: [28, -120] };
  const r0 = LOCK + 1 + i * 1.5, s0 = LOCK + 10 + i * 2;
  const rec = sm(r0, r0 + 4, t), up = sm(s0, s0 + 9, t);
  let pose = mixPose(sitClap, recoil, rec);
  if (up > 0) {
    const standing = mixPose(recoil, standClap, up);
    pose = mixPose({ ...standing, fN: lerpV([92, 0], [26, 0], up), fF: lerpV([116, 0], [-24, 0], up) }, standClap, sm(s0 + 9, s0 + 13, t));
  }
  return { pose, dx: STAND_UP_DX * up };
};

// ---------------------------------------------------------------- camera
type Cam = { z: number; F: V; C: V; r: number };
const CAM_WIDE: Cam = { z: 1, F: [540, 1280], C: [540, 1280], r: 0 };
const CAM_R2: Cam = { z: 1.42, F: [470, 1150], C: [540, 1270], r: 0 };
const CAM_ERUPT: Cam = { z: 1.06, F: [550, 1250], C: [540, 1280], r: 0 };
const CAM_ROW: Cam = { z: 2.1, F: [748, 1575], C: [540, 1300], r: 0 };
const lerpCam = (a: Cam, b: Cam, u: number): Cam => ({ z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), u)), F: lerpV(a.F, b.F, u), C: lerpV(a.C, b.C, u), r: lerp(a.r, b.r, u) });
const camAt = (t: number): Cam => {
  const c0: Cam = { z: ZY / KS, F: ys2a(YF), C: YC, r: 0 };
  if (t < FLIP) return c0;
  if (t < FLIP + PB) {
    // pull-back, eased in visible-width space so it reads even: quick start, long soft landing
    const u = clamp((t - FLIP) / PB), w = 1 - Math.pow(1 - u, 3.2);
    const z = 1 / lerp(KS / ZY, 1, w);
    return { z, F: lerpV(c0.F, CAM_WIDE.F, w), C: lerpV(c0.C, CAM_WIDE.C, w), r: -2.5 * Math.sin(Math.PI * w) };
  }
  const drift: Cam = { ...CAM_WIDE, z: 1.04, F: [530, 1270] };
  if (t < 136) return lerpCam(CAM_WIDE, drift, sm(FLIP + PB, 136, t));
  if (t < LOCK + 8) return lerpCam(drift, CAM_R2, sm(136, LOCK - 2, t));
  if (t < DIVE0) return lerpCam(CAM_R2, CAM_ERUPT, sm(LOCK + 8, DIVE0 - 2, t));
  if (t < DIVE1) return lerpCam(CAM_ERUPT, CAM_ROW, ease.inOut((t - DIVE0) / (DIVE1 - DIVE0)));
  return { ...CAM_ROW, z: CAM_ROW.z * (1 + 0.035 * sm(DIVE1, 246, t)) };
};
const camT = (c: Cam) => `translate(${c.C[0]} ${c.C[1]}) rotate(${c.r}) scale(${c.z}) translate(${-c.F[0]} ${-c.F[1]})`;
const camP = (c: Cam, p: V): V => { const q = rotV([(p[0] - c.F[0]) * c.z, (p[1] - c.F[1]) * c.z], c.r); return [c.C[0] + q[0], c.C[1] + q[1]]; };
/** punch-zoom onto the laughing group after each yard fall (screen space), bounces back */
const PUNCH_AT: V = [800, 1330];
const punchK = (t: number) => {
  if (t >= FLIP) return 0;
  let k = 0;
  for (const f of [3, 31, 58]) {
    const u = t - f - 2;
    if (u < 0 || u > 16) continue;
    k += u < 3 ? ease.out(u / 3) : u < 6 ? 1 : Math.exp(-(u - 6) * 0.42) * Math.cos((u - 6) * 0.62);
  }
  return k;
};

// ---------------------------------------------------------------- drawing: the yard
const Defs1: React.FC = () => (
  <defs>
    <pattern id="db1-brick" width={104} height={46} patternUnits="userSpaceOnUse">
      <rect width={104} height={46} fill="#4c4039" />
      <rect x={2} y={2} width={48} height={19} rx={2} fill="#5a4b42" /><rect x={54} y={2} width={48} height={19} rx={2} fill="#54463d" />
      <rect x={-24} y={25} width={48} height={19} rx={2} fill="#57483f" /><rect x={28} y={25} width={48} height={19} rx={2} fill="#5d4e44" /><rect x={80} y={25} width={48} height={19} rx={2} fill="#53453c" />
    </pattern>
    <linearGradient id="db1-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6f6c68" /><stop offset="1" stopColor="#a8a29a" /></linearGradient>
    <linearGradient id="db1-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6c6a66" /><stop offset="1" stopColor="#3a3937" /></linearGradient>
    <linearGradient id="db1-sun" x1="0" y1="0" x2="1" y2="0.4"><stop offset="0" stopColor="#ffe6c0" stopOpacity={0.16} /><stop offset="1" stopColor="#ffe6c0" stopOpacity={0} /></linearGradient>
    <linearGradient id="db1-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity={0.22} /><stop offset="1" stopColor="#ffffff" stopOpacity={0} /></linearGradient>
    <linearGradient id="db1-spot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6e2" stopOpacity={0.05} /><stop offset="1" stopColor="#fff6e2" stopOpacity={0.3} /></linearGradient>
    <linearGradient id="db1-sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity={0} /><stop offset="0.5" stopColor="#fff" stopOpacity={0.13} /><stop offset="1" stopColor="#fff" stopOpacity={0} /></linearGradient>
    <pattern id="db1-px" width={3.2} height={3.2} patternUnits="userSpaceOnUse"><rect width={3.2} height={0.9} fill="#000" /><rect width={0.9} height={3.2} fill="#000" /></pattern>
    <clipPath id="db1-clip"><rect x={YR.x} y={YR.y} width={YR.w} height={YR.h} /></clipPath>
    <clipPath id="db1-scr"><rect x={SCR.x} y={SCR.y} width={SCR.w} height={SCR.h} /></clipPath>
  </defs>
);

const Backpack: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y}) rotate(-8)`}>
    <ellipse cx={4} cy={4} rx={70} ry={10} fill="#000" opacity={0.3} />
    <path d="M-52 0 L-46 -86 Q-40 -112 0 -112 Q40 -112 46 -86 L52 0 Z" fill="#6b6b72" stroke={INK} strokeWidth={4} />
    <rect x={-36} y={-58} width={72} height={46} rx={8} fill="#55555c" stroke={INK} strokeWidth={3.5} />
    <line x1={-30} y1={-46} x2={30} y2={-46} stroke={INK} strokeWidth={3} />
    <path d="M-20 -112 Q0 -138 20 -112" fill="none" stroke={INK} strokeWidth={6} />
  </g>
);

const YardBack: React.FC = () => (
  <g>
    <rect x={YR.x} y={YR.y} width={YR.w} height={240} fill="url(#db1-sky)" />
    <path d="M-560 540 L-560 470 L-300 470 L-300 430 L-80 430 L-80 480 L1300 480 L1300 420 L1640 420 L1640 540 Z" fill="#5d5a56" />
    <rect x={YR.x} y={520} width={YR.w} height={812} fill="url(#db1-brick)" />
    <rect x={YR.x} y={506} width={YR.w} height={24} fill="#77706a" stroke={INK} strokeWidth={4} />
    {[-420, 60, 1240].map((x) => (
      <g key={x}>
        <rect x={x} y={700} width={250} height={290} fill="#2a2a2e" stroke={INK} strokeWidth={6} />
        <rect x={x + 8} y={708} width={234} height={274} fill="#55606a" opacity={0.55} />
        <line x1={x + 125} y1={700} x2={x + 125} y2={990} stroke="#77706a" strokeWidth={10} />
        <line x1={x} y1={845} x2={x + 250} y2={845} stroke="#77706a" strokeWidth={10} />
        <rect x={x - 14} y={988} width={278} height={20} fill="#77706a" stroke={INK} strokeWidth={4} />
        <path d={`M${x + 20} ${720} L${x + 90} ${720} L${x + 30} ${800} Z`} fill="#fff" opacity={0.12} />
      </g>
    ))}
    <rect x={-250} y={980} width={170} height={350} fill="#3a3a40" stroke={INK} strokeWidth={6} />
    <circle cx={-110} cy={1160} r={8} fill="#8a8a92" />
    <rect x={-262} y={900} width={194} height={58} rx={4} fill="#d8d6d0" stroke={INK} strokeWidth={4} />
    <text x={-165} y={942} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={34} fill="#2a2a2e" letterSpacing={2}>SCHOOL</text>
    <rect x={548} y={530} width={22} height={800} fill="#5e5e64" stroke={INK} strokeWidth={4} />
    {[700, 940, 1180].map((y) => <rect key={y} x={542} y={y} width={34} height={12} fill="#4a4a50" stroke={INK} strokeWidth={3} />)}
    <path d="M-560 520 L700 520 L1640 1332 L-560 1332 Z" fill="url(#db1-sun)" />
    <rect x={YR.x} y={1330} width={YR.w} height={YR.h - 1030} fill="url(#db1-ground)" />
    <rect x={YR.x} y={1330} width={YR.w} height={26} fill="#000" opacity={0.3} />
    {[-5, -3, -1, 1, 3, 5, 7].map((k) => <line key={k} x1={540 + k * 150} y1={1332} x2={540 + k * 420} y2={1960} stroke="#2c2b29" strokeWidth={4} opacity={0.6} />)}
    {[1420, 1560, 1760].map((y) => <line key={y} x1={YR.x} y1={y} x2={YR.x + YR.w} y2={y} stroke="#2c2b29" strokeWidth={4} opacity={0.45} />)}
    <g opacity={0.35} fill="none" stroke="#e8e6e0" strokeWidth={6}>
      {[0, 1, 2].map((k) => <rect key={k} x={-90} y={1700 + k * 70} width={120} height={70} transform="skewX(-14)" />)}
    </g>
    <path d="M-560 1890 L1640 1890" stroke="#e8e6e0" strokeWidth={10} opacity={0.25} />
    <Backpack x={-90} y={1640} />
  </g>
);

/** a figure's own contact shadow on the ground under its body */
const GroundShadow: React.FC<{ x: number; y: number; w: number; a?: number }> = ({ x, y, w, a = 0.35 }) => <ellipse cx={x} cy={y + 2} rx={w} ry={w * 0.13} fill="#000" opacity={a} />;
const bodySpan = (j: ReturnType<typeof worldJ>) => {
  const xs = [j.head[0], j.hip[0], j.aN[0], j.aF[0], j.wN[0], j.wF[0]];
  const a = Math.min(...xs), b = Math.max(...xs);
  return { x: (a + b) / 2, w: Math.max(50, (b - a) / 2 + 16) };
};

const YardScene: React.FC<{ t: number }> = ({ t }) => {
  const you = day1(t), sp = bodySpan(worldJ(you, YS));
  return (
    <g>
      <YardBack />
      {FALL_Y.map((f) => (t >= f - 12 && t < f + 36) && <Rings key={`r${f}`} t={t} t0={f === 3 ? -7 : f + 1} at={[790, 1230]} n={3} r1={340} dur={24} squash={0.7} />)}
      {/* the four, laughing and pointing (back row first) */}
      {[1, 3, 0, 2].map((i) => {
        const d = DY[i];
        return <g key={i}><GroundShadow x={d.x} y={d.y} w={70 * d.s} /><Doubter kind={d.k} x={d.x} y={d.y} s={d.s} pose={doubterYard(t, i, d.k)} flip shadow={0} /></g>;
      })}
      {/* YOU */}
      <GroundShadow x={sp.x} y={YG} w={sp.w} a={0.4} />
      {t < 3 && [0, 1, 2].map((k) => (
        <path key={k} d={`M${YX - 150 + k * 20} ${YG - 40 - k * 30} A ${170 - k * 20} ${110 - k * 16} 0 0 1 ${YX + 170 - k * 10} ${YG - 120 - k * 26}`} fill="none" stroke="#fff" strokeWidth={7 - k * 2} strokeLinecap="round" opacity={(0.55 - k * 0.12) * (1 - t / 3)} />
      ))}
      <Hero x={you.root[0]} y={you.root[1]} s={YS} pose={you.pose} rot={you.rot} look={YOU_LOOK} shadow={0} />
      {/* impacts */}
      {FALL_Y.map((f) => t >= f && t < f + 30 && (
        <g key={f}>
          <ImpactRing f={t} f0={f} at={[YX - 30, YG]} size={260} dur={14} color="#ffffff" flat={0.2} />
          <Dust f={t} f0={f} at={[YX - 30, YG - 10]} n={16} seed={f} />
        </g>
      ))}
      {/* HA HA bubbles + red laugh rings at every fall */}
      {FALL_Y.map((f) => (t >= f - 12 && t < f + 36) && (
        <g key={`b${f}`}>
          {[0, 1, 2, 3].map((i) => {
            const pop = f === 3 ? [-8, -3, 2, 6][i] : f + [1, 4, 7, 10][i];
            const u = t - pop; if (u < 0 || u > 26) return null;
            const d = DY[i], hy = d.y - 360 * d.s * DOUBTER_S[d.k];
            const k = ease.back(clamp(u / 6)) * (1 - ease.in(clamp((u - 20) / 6)));
            const bx = d.x - 34, by = hy - 70 - (i % 2) * 74;
            return <Bubble key={i} x={bx} y={by + Math.sin(u * 0.5) * 2} s={i % 2 ? "HA HA!" : "HA HA"} tail={[d.x - 30, hy + 20]} size={40} k={k} red />;
          })}
        </g>
      ))}
    </g>
  );
};

// ---------------------------------------------------------------- drawing: the arena
const FANS = (() => {
  const a: { x: number; y: number; s: number; i: number; tone: number }[] = [];
  for (let r = 0; r < 13; r++) {
    const y = 664 + r * 58, s = 0.8 + r * 0.04;
    for (let c = 0; c < 18; c++) {
      const i = r * 100 + c, j = (hash(i) - 0.5) * 8;
      const xl = -330 + c * 31 * s + (r % 2) * 15 + j, xr = 1410 - c * 31 * s - (r % 2) * 15 + j;
      if (xl < SCR.x - 30) a.push({ x: xl, y, s, i, tone: 40 + r * 2.4 });
      if (xr > SCR.x + SCR.w + 30) a.push({ x: xr, y, s, i: i + 50, tone: 40 + r * 2.4 });
    }
  }
  return a;
})();
const Fans: React.FC<{ t: number; up: number; flash: number }> = ({ t, up, flash }) => (
  <g>
    {FANS.map((f) => {
      const st = clamp(up * 1.4 - hash(f.i * 3.3) * 0.4), bob = Math.abs(Math.sin(t * 0.45 + f.i)) * 6 * st;
      const yy = f.y - st * 14 * f.s - bob, c = `rgb(${f.tone + 14},${f.tone + 14},${f.tone + 20})`, armUp = st > 0.5 && hash(f.i * 7.7) < 0.55;
      const fl = hash(f.i * 13.1 + Math.floor(t / 2) * 0.731) < flash;
      return (
        <g key={f.i}>
          {armUp && <path d={`M${f.x - 9 * f.s} ${yy - 20 * f.s} L${f.x - 16 * f.s} ${yy - 52 * f.s - Math.sin(t * 0.5 + f.i) * 6} M${f.x + 9 * f.s} ${yy - 20 * f.s} L${f.x + 16 * f.s} ${yy - 52 * f.s - Math.cos(t * 0.5 + f.i) * 6}`} stroke={c} strokeWidth={6 * f.s} strokeLinecap="round" />}
          <path d={`M${f.x - 17 * f.s} ${yy + 16} L${f.x - 15 * f.s} ${yy - 14 * f.s} Q${f.x} ${yy - 24 * f.s} ${f.x + 15 * f.s} ${yy - 14 * f.s} L${f.x + 17 * f.s} ${yy + 16} Z`} fill={c} stroke={INK} strokeWidth={2} />
          <circle cx={f.x} cy={yy - 32 * f.s} r={10 * f.s} fill={c} stroke={INK} strokeWidth={2} />
          {fl && <g><circle cx={f.x + 6} cy={yy - 46 * f.s} r={22} fill="#fff" opacity={0.22} /><circle cx={f.x + 6} cy={yy - 46 * f.s} r={6} fill="#fff" /></g>}
        </g>
      );
    })}
  </g>
);

/** theatre seat, side view, facing left: seat, backrest on the right */
const Chair: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-6} y={-108} width={16} height={108} fill="#2a2a30" stroke={INK} strokeWidth={4} />
    <rect x={-78} y={-118} width={118} height={22} rx={8} fill="#3d3d45" stroke={INK} strokeWidth={4} />
    <rect x={26} y={-262} width={26} height={160} rx={10} fill="#3d3d45" stroke={INK} strokeWidth={4} transform="rotate(8 40 -110)" />
    <rect x={-50} y={-8} width={100} height={10} rx={4} fill="#25252a" />
  </g>
);
const Ticket: React.FC<{ at: V; s: number; ang: number }> = ({ at, s, ang }) => (
  <g transform={`translate(${at[0]} ${at[1]}) rotate(${ang}) scale(${s})`}>
    <g transform="translate(-124 -6)">
      <rect x={0} y={0} width={132} height={70} rx={7} fill={GOLD} stroke={INK} strokeWidth={4.5} />
      <line x1={104} y1={5} x2={104} y2={65} stroke="#7a4c08" strokeWidth={3} strokeDasharray="6 5" />
      <path d="M118 28 l3.5 7 7.5 1 -5.5 5 1.5 7.5 -7 -3.6 -7 3.6 1.5 -7.5 -5.5 -5 7.5 -1 Z" fill="#7a4c08" />
      <text x={52} y={31} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={25} fill="#2c1c04" letterSpacing={1}>FRONT</text>
      <text x={52} y={58} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={25} fill="#2c1c04" letterSpacing={1}>ROW</text>
    </g>
  </g>
);
const DIM_LOOK: HeroLook = { ...DOUBT_LOOK, body: "#55555c", far: "#3e3e44" };

/** the arena in two layers: "back" (house, crowd, rig, bezel) goes under the screen picture, "front" (stage, YOU, front row) over it */
const Arena: React.FC<{ t: number; layer: "back" | "front" }> = ({ t, layer }) => {
  const erupt = sm(LOCK, LOCK + 10, t), boom = t >= LOCK ? clamp(1 - (t - LOCK) / 14) : 0;
  const reveal = sm(FLIP, FLIP + 20, t);
  const pres = presentYou(t), pj = worldJ(pres, PS), sp = bodySpan(pj);
  const flash = t < LOCK ? 0.004 + 0.004 * reveal : lerp(0.09, 0.02, clamp((t - LOCK) / 40));
  const hx = (pj.wN[0] + pj.wF[0]) / 2;
  if (layer === "back") return (
    <g>
      <rect x={-900} y={-200} width={2880} height={2600} fill="#08080b" />
      <rect x={-900} y={620} width={2880} height={800} fill="#0f0f13" />
      <Fans t={t} up={erupt} flash={flash} />
      {/* truss + rig */}
      <rect x={-900} y={600} width={2880} height={30} fill="#1c1c22" stroke="#2c2c34" strokeWidth={3} />
      {Array.from({ length: 40 }, (_, k) => <path key={k} d={`M${-900 + k * 72} 600 L${-864 + k * 72} 630 L${-828 + k * 72} 600`} stroke="#2c2c34" strokeWidth={3} fill="none" />)}
      {[SCR.x + 60, SCR.x + SCR.w - 60].map((x) => <line key={x} x1={x} y1={630} x2={x} y2={SCR.y - 10} stroke="#3a3a42" strokeWidth={4} />)}
      <Glow at={[S0[0], S0[1]]} r={640} color="#cfd4dc" a={0.16} />
      {/* bezel */}
      <rect x={SCR.x - 14} y={SCR.y - 14} width={SCR.w + 28} height={SCR.h + 28} rx={6} fill="#16161a" stroke="#45454e" strokeWidth={4} />
    </g>
  );
  return (
    <g>
      {/* stage */}
      <rect x={-900} y={SCR.y + SCR.h + 14} width={2880} height={SG - SCR.y - SCR.h - 14} fill="#0c0c10" />
      <rect x={-900} y={SG} width={2880} height={70} fill="#1a1a20" />
      <rect x={-900} y={SG - 4} width={2880} height={8} fill="#55555e" />
      {Array.from({ length: 30 }, (_, k) => <circle key={k} cx={-880 + k * 100} cy={SG + 40} r={4} fill="#fff6e0" opacity={0.5 + 0.5 * erupt} />)}
      <rect x={-900} y={SG + 70} width={2880} height={800} fill="#0c0c0f" />
      {/* spotlight on YOU */}
      <path d={`M${PX + 30} 600 L${PX + 60} 600 L${PX + 240} ${SG} L${PX - 160} ${SG} Z`} fill="url(#db1-spot)" opacity={0.8 + 0.4 * erupt} />
      <ellipse cx={PX + 40} cy={SG + 2} rx={210} ry={26} fill="#fff6e2" opacity={0.18 + 0.12 * erupt} />
      {erupt > 0 && <Glow at={[sp.x, SG - 140]} r={320} color={GOLD} a={0.35 * erupt} />}
      <GroundShadow x={sp.x} y={SG} w={sp.w} a={0.5} />
      <Hero x={pres.root[0]} y={pres.root[1]} s={PS} pose={pres.pose} rot={pres.rot} look={YOU_LOOK} shadow={0} />
      {t >= LOCK && <g>
        <Rings t={t} t0={LOCK} at={[hx, SG - 6]} gold n={4} r1={520} dur={30} w={9} squash={0.6} />
        <Rings t={t} t0={LOCK + 14} at={[hx, SG - 140]} gold n={3} r1={460} dur={28} w={7} />
        <Particles f={t} f0={LOCK} n={26} at={[hx, SG - 10]} seed={41} speed={[8, 18]} cone={120} gravity={0.35} drag={0.93} life={[16, 30]} spin={0} draw={drawSpark} />
      </g>}
      {/* front row: dim strangers on the left, the four on the right under a spill light */}
      <Glow at={[800, FY - 140]} r={340} color="#fff3dc" a={0.14 + 0.1 * erupt} />
      {[120, 248, 376].map((x, i) => {
        const fp = frontPose(t + 9 * i + 3, 7 + i), s = FS * 0.95;
        return <g key={x}><Chair x={x} y={FY} s={s} /><Hero x={x - fp.dx * s} y={FY} s={s} pose={fp.pose} flip look={DIM_LOOK} shadow={0.3} /></g>;
      })}
      {FR.map((d, i) => {
        const fp = frontPose(t, i), s = FS * DOUBTER_S[d.k], x = d.x - fp.dx * s;
        const j = worldJ({ pose: fp.pose, rot: 0, root: [x, FY] }, s, true);
        return (
          <g key={i}>
            <Chair x={d.x} y={FY} s={s * 0.98} />
            <Doubter kind={d.k} x={x} y={FY} s={FS} pose={fp.pose} flip shadow={0.35} />
            <Ticket at={j.wN} s={s * 0.95} ang={-10 + 6 * Math.sin(t * 0.42 + i)} />
          </g>
        );
      })}
      {/* foreground: heads of the rows behind (silhouettes) */}
      {Array.from({ length: 9 }, (_, k) => {
        const x = -80 + k * 150 + (k % 2) * 30, st = clamp(erupt * 1.3 - hash(k) * 0.3), y = 1975 - st * 26 - Math.abs(Math.sin(t * 0.4 + k)) * 6 * st;
        return (
          <g key={k}>
            {st > 0.4 && k % 2 === 0 && <path d={`M${x - 30} ${y - 40} L${x - 52} ${y - 150} M${x + 30} ${y - 40} L${x + 50} ${y - 150}`} stroke="#141418" strokeWidth={22} strokeLinecap="round" />}
            <path d={`M${x - 80} ${y + 80} Q${x - 76} ${y - 26} ${x} ${y - 30} Q${x + 76} ${y - 26} ${x + 80} ${y + 80} Z`} fill="#121216" stroke="#2a2a30" strokeWidth={3} />
            <circle cx={x} cy={y - 78} r={46} fill="#121216" stroke="#2a2a30" strokeWidth={3} />
          </g>
        );
      })}
      {/* moving stage beams + haze, in front */}
      <g style={{ mixBlendMode: "screen" }} opacity={0.35 + 0.65 * reveal}>
        {[[40, 18], [300, -14], [780, 12], [1040, -20]].map(([x, a0], k) => {
          const a = a0 + 22 * Math.sin(t * 0.045 + k * 1.7) + 10 * Math.sin(t * 0.2 + k) * erupt;
          return <path key={k} transform={`rotate(${a} ${x} 616)`} d={`M${x - 14} 616 L${x + 14} 616 L${x + 170} 1750 L${x - 170} 1750 Z`} fill="url(#db1-beam)" />;
        })}
        <Glow at={[300, 1300]} r={420} color="#ffffff" a={0.05} />
        <Glow at={[820, 1180]} r={460} color="#ffffff" a={0.05} />
      </g>
      {boom > 0 && <rect x={-900} y={-200} width={2880} height={2600} fill="#fff6dc" opacity={0.28 * boom} />}
    </g>
  );
};

// ---------------------------------------------------------------- the scene
const dayAt = (t: number) => (t < 80 ? 1 : t >= 100 ? 1000 : Math.round(Math.exp(lerp(0, Math.log(1000), ease.inOut((t - 80) / 20)))));
/** smoothed top of day-1 YOU's body (for his tag), averaged over a few frames so the tag glides */
const youTop = (t: number): V => {
  let x = 0, y = 0;
  for (let k = 0; k < 6; k++) {
    const j = worldJ(day1(Math.max(0, t - k * 1.5)), YS);
    x += (j.head[0] + j.hip[0]) / 2; y += Math.min(j.head[1], j.aN[1], j.aF[1], j.hip[1]) - 70;
  }
  return [x / 6, Math.min(y / 6, YG - 260)];
};

export const Scene1: React.FC<{ t: number }> = ({ t }) => {
  const cam = camAt(t), pz = 1 + 0.26 * punchK(t);
  const shk = [shake(t, 3, 20, 12), shake(t, 31, 20, 12), shake(t, 58, 22, 12), shake(t, LOCK, 26, 16), shake(t, SCR_CRASH, 5, 8), shake(t, DIVE1 - 2, 8, 8)]
    .reduce<V>((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
  const punchT = `translate(${PUNCH_AT[0]} ${PUNCH_AT[1]}) scale(${pz}) translate(${-PUNCH_AT[0]} ${-PUNCH_AT[1]})`;
  const toScr = (p: V): V => { const q = camP(cam, p); return [PUNCH_AT[0] + (q[0] - PUNCH_AT[0]) * pz + shk[0], PUNCH_AT[1] + (q[1] - PUNCH_AT[1]) * pz + shk[1]]; };
  const arena = t >= FLIP, lit = sm(FLIP + 2, FLIP + 14, t);
  // labels start on the yard figures and fly to the arena people during the pull-back
  const fly = sm(FLIP + 6, FLIP + 22, t);
  const gPos = lerpV(toScr(ys2a([800, 1050])), toScr([802, lerp(1488, 1440, sm(LOCK + 10, LOCK + 22, t))]), fly);
  const gk = clamp((t - (FLIP + 12)) / 12);
  const pTop: V = [PX - 118, SG - 150];
  const uPos = lerpV(toScr(ys2a(youTop(t))), toScr(pTop), fly);
  const fallsN = t < 31 ? 1 : t < 58 ? 2 : 3;
  return (
    <g>
      <Defs1 />
      <rect x={0} y={0} width={1080} height={1920} fill="#060608" />
      <g transform={`translate(${shk[0]} ${shk[1]})`}>
        <g transform={punchT}>
          <g transform={camT(cam)}>
            {arena && <Arena t={t} layer="back" />}
            {/* the yard = the LED screen's picture */}
            <g transform={`translate(${S0[0]} ${S0[1]}) scale(${KS}) translate(${-Y0[0]} ${-Y0[1]})`}>
              <g clipPath="url(#db1-clip)"><YardScene t={t} /></g>
            </g>
            {arena && <g opacity={lit}>
              <rect x={SCR.x} y={SCR.y} width={SCR.w} height={SCR.h} fill="url(#db1-px)" opacity={0.42} />
              <rect x={SCR.x} y={SCR.y} width={SCR.w} height={SCR.h} fill="#9fb4d0" opacity={0.06} style={{ mixBlendMode: "screen" }} />
              <g clipPath="url(#db1-scr)">
                <path d={`M${SCR.x - 300 + ((t * 9) % (SCR.w + 600))} ${SCR.y} l200 0 l-160 ${SCR.h} l-200 0 Z`} fill="#fff" opacity={0.06} />
              </g>
              <rect x={SCR.x - 2} y={SCR.y - 2} width={SCR.w + 4} height={SCR.h + 4} fill="none" stroke="#000" strokeWidth={4} />
            </g>}
            {arena && <Arena t={t} layer="front" />}
          </g>
        </g>
      </g>
      {/* words */}
      <GroupLabel x={clamp(gPos[0], 150, 930)} y={gPos[1]} k={gk} size={50} />
      <YouTag x={clamp(uPos[0], 70, 1010)} y={uPos[1]} size={50} gold={t >= LOCK} op={1 - sm(DIVE0, DIVE0 + 8, t)} />
      <Count x={56} y={738} label="DAY" value={fmt(dayAt(t))} anchor="start" size={62} c={t >= 100 ? GOLD : "#f2f2f2"} k={bump(t, [100], 10)} />
      <Count x={1024} y={738} label="FALLS" value={`${fallsN}`} anchor="end" size={62} c={RED} k={bump(t, [3, 31, 58], 9)} op={1 - sm(FLIP + 2, FLIP + 12, t)} />
    </g>
  );
};
