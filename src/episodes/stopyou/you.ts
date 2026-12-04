// "WHAT WILL STOP YOU?" — YOU's motion: one pure function of the frame (world px, road surface y = 0, x grows along the road).
// The rig is the kit's 2-bone IK neon figure (power/neon.tsx); poses face right; hands are shoulder-relative, feet root-relative.
// Every run/walk phase is derived from the GLOBAL x (phase = x / px-per-turn), so a planted foot never slides, whatever the speed.
import { V, clamp, ease, lerp } from "../../kit/core";
import { BONE, HIP_H, POSES, Pose, RUN_STRIDE, STRIDE, armAt, mixPose, run, solvePose, walk } from "../../kit/hero";
import { EMOTE } from "../../kit/acting";
import { stepped } from "../../kit/motion";

export const S = 1.45; // YOU's scale: ~550 px standing = 1/3 of the frame at zoom 0.92-1
const H = HIP_H, AR = BONE.uArm + BONE.fArm;
export const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
const mix = (a: Pose, b: Pose, k: number) => mixPose(a, b, clamp(k));

// ---------------------------------------------------------------- gaits
const K_RUN = 0.86;
export const RUN_TURN = ((RUN_STRIDE * 0.84) / 0.36) * K_RUN * S; // world px per run cycle (2 steps)
export const runP = (x: number, lean = 20): Pose => {
  const r = run(x / RUN_TURN);
  return { ...r, lean, head: -6, fN: [r.fN[0] * K_RUN, r.fN[1] * 0.72], fF: [r.fF[0] * K_RUN, r.fF[1] * 0.72] };
};
const walkTurn = (e: number) => 2 * STRIDE * e * S;
export const walkP = (x: number, e: number): Pose => walk(x / walkTurn(e), e);
/** distance covered from t0 by a speed ramping linearly v0 -> v1 over [t0, t1] (and v1 after) */
const ramp = (t: number, t0: number, t1: number, v0: number, v1: number) => {
  const d = clamp(t, t0, t1) - t0, T = t1 - t0;
  return v0 * d + (0.5 * (v1 - v0) * d * d) / T + Math.max(0, t - t1) * v1;
};
export const V_RUN = 19;

// ---------------------------------------------------------------- key poses
const PUSHOFF = (): Pose => ({ hip: [0, -H + 8], lean: 24, head: -10, hN: armAt(95, 30), hF: armAt(-55, 25), fN: [62, -92], fF: [-122, 0], elbow: 1 });
/** frame 0: the full leap — legs split wide, both arms reaching for the far side */
const LEAP = (t: number): Pose => ({ hip: [0, -158], lean: 13, head: -14, hN: [130 + 3 * Math.sin(t * 0.3), -84], hF: [108, -36], fN: [140, -50], fF: [-142, -30], elbow: 1 });
const TUCK = (): Pose => ({ hip: [0, -150], lean: 30, head: -8, hN: [104, 14], hF: [88, 36], fN: [76, -118], fF: [46, -100], elbow: 1 });
const REACH = (): Pose => ({ hip: [-8, -156], lean: 4, head: -8, hN: [122, -24], hF: [104, 0], fN: [128, 0], fF: [92, -4], elbow: 1 });
const SLIP = (): Pose => ({ hip: [14, -134], lean: 46, head: -16, hN: [132, -34], hF: [112, -62], fN: [128, 0], fF: [80, 80], elbow: 1 });
const PLANT = (): Pose => ({ hip: [16, -118], lean: 76, head: -26, hN: [72, 148], hF: [54, 150], fN: [96, 0], fF: [-36, -34], elbow: 1 });
const BALL = (): Pose => ({ hip: [0, -70], lean: 82, head: 48, hN: [46, 96], hF: [34, 104], fN: [72, -46], fF: [52, -32], elbow: 1 });
const CROUCH = (): Pose => ({ hip: [-6, -122], lean: 34, head: -12, hN: armAt(45, 70), hF: armAt(-35, 50), fN: [42, 0], fF: [-52, 0], elbow: 1 });
const lc = (p: Pose): V => { const j = solvePose(p); return [(j.hip[0] + j.sh[0]) / 2, (j.hip[1] + j.sh[1]) / 2]; };

// sofa
const STARTLE = (): Pose => ({ hip: [0, -H + 6], lean: -14, head: -24, hN: [70, -120], hF: [-50, -110], elbow: -1, fN: [40, 0], fF: [-40, 0] });
const STRUGGLE = (t: number): Pose => {
  const a = Math.sin(t * 0.55), b = Math.sin(t * 0.55 + 2);
  return { hip: [0, -H + 4], lean: 14 + 10 * a, head: -10 + 8 * b, hN: [110 + 20 * a, -10 + 24 * b], hF: [86 - 16 * b, 20 + 26 * a], elbow: 1, fN: [30, 0], fF: [-30, 0] };
};
const SLUMP = (t: number): Pose => ({ hip: [0, -H + 4 + Math.sin(t * 0.09) * 2], lean: 34 + Math.sin(t * 0.09) * 1.5, head: 52, hN: [36, 124], hF: [24, 128], elbow: 1, fN: [30, 0], fF: [-30, 0] });
const SNAP = (): Pose => ({ hip: [0, -H + 4], lean: 22, head: -28, hN: [40, 110], hF: [28, 114], elbow: 1, fN: [30, 0], fF: [-30, 0] });
const KICKLOAD = (): Pose => ({ hip: [-6, -H + 18], lean: 10, head: -10, hN: [60, 40], hF: [-70, 50], elbow: 1, fN: [-80, -70], fF: [16, 0] });
const KICK = (): Pose => ({ hip: [4, -H + 2], lean: -18, head: -6, hN: [-60, 50], hF: [80, 10], elbow: 1, fN: [176, -96], fF: [-14, 0] });
const DROPF = (): Pose => ({ hip: [0, -H + 4], lean: 4, head: -8, hN: [60, -70], hF: [-50, -60], elbow: -1, fN: [40, -30], fF: [-40, -16] });
// THEM
const JOLT = (): Pose => ({ hip: [-6, -H + 10], lean: -10, head: -18, hN: [90, -30], hF: [-150, -10], elbow: 1, fN: [60, 0], fF: [-30, 0] });
const STUMBLE = (): Pose => ({ hip: [6, -H + 26], lean: 58, head: -18, hN: [120, 30], hF: [90, 60], elbow: 1, fN: [80, 0], fF: [-90, -30] });
// FAILURE
const FLAT = (): Pose => EMOTE.flatFront();
const PUSHUP = (): Pose => EMOTE.pushUp();
const ONEKNEE = (): Pose => EMOTE.oneKnee();
const UP = (): Pose => ({ hip: [0, -H + 10], lean: 18, head: -12, hN: armAt(30, 70), hF: armAt(-25, 60), elbow: 1, fN: [40, 0], fF: [-40, 0] });
const CRUSH = (): Pose => ({ hip: [0, -110], lean: 40, head: 40, hN: [40, -60], hF: [60, -40], elbow: -1, fN: [60, 0], fF: [-70, 0] });
// the stand-off
const STANDOFF = (t: number, beat: number): Pose => {
  const br = Math.sin(t * 0.32) * 3 + beat * 4;
  return { hip: [0, -H + 10 + br * 0.4], lean: 6 + br * 0.5, head: 4 - br * 0.6, hN: [34, AR - 46], hF: [-10, AR - 46], elbow: 1, fN: [52, 0], fF: [-52, 0] };
};
const TALL = (t: number): Pose => ({ hip: [0, -H + Math.sin(t * 0.09) * 1.5], lean: -4, head: -14, hN: [20, AR - 18], hF: [-8, AR - 18], elbow: 1, fN: [30, 0], fF: [-30, 0] });

// ---------------------------------------------------------------- the road plan (world x)
export const LIP = 300; // the chasm's lips at x = ±LIP
export const T_OFF = -10, T_LAND = 24, X_OFF = -330, X_LAND = 158, JUMP_H = 170;
const ROLL_A = 31, ROLL_B = 45;
const C_ROLL0: V = (() => { const c = lc(PLANT()); return [X_LAND + 40 + c[0] * S, c[1] * S]; })();
const C_ROLL1: V = (() => { const c = lc(CROUCH()); return [C_ROLL0[0] + 250, c[1] * S]; })();
const X45 = C_ROLL1[0] - lc(CROUCH())[0] * S;
const runA = (t: number) => X45 + ramp(t, ROLL_B, 57, 4, V_RUN);
export const T_GRAB = 160;
const X160 = runA(T_GRAB);
export const SX = Math.round(X160 + 470); // the sofa's centre
const X_SINK = SX - 300;
export const SEAT_Y = -200; // the seat top
const SINK_Y = 34; // root y when sunk to the waist
export const T_KICK = 245;
const X_DROP = SX - 236;
const runB = (t: number) => X_DROP + ramp(t, 257, 272, 3, V_RUN);
export const T_HOLD = 274; // THEM grab
const X_HOLD = runB(T_HOLD) + 26; // decelerating into the grab
const DRAG_A = 278, DRAG_STEP = 21, DRAG_N = 4, DRAG_D = 66;
const dragX = (t: number) => X_HOLD + DRAG_D * stepped(clamp((t - DRAG_A) / DRAG_STEP, 0, DRAG_N));
export const T_LOSE = 365;
export const X_RELEASE = dragX(T_LOSE);
const X_LOSE = dragX(T_LOSE) + 110;
const runC = (t: number) => X_LOSE + ramp(t, 372, 390, 5, V_RUN);
// FAILURE: the stamp
export const SLAMS = [398, 428, 455, 478, 498, 515, 529, 540];
const GU = [20, 13, 10, 8, 6, 4, 3, 3]; // get-up time after each slam
export const LT = 3; // frames the stamp stays pressed
const CR = 2; // frames he is crushed under it
const ADV = [160, 150, 140, 130, 115, 100, 85]; // ground gained between slams (kept short so the reveal fits at zoom ~0.38)
export const SLAM_X: number[] = (() => { const a = [runC(SLAMS[0] - CR)]; for (let i = 1; i < SLAMS.length; i++) a.push(a[i - 1] + ADV[i - 1]); return a; })();
export const COUNTS = [1, 2, 4, 9, 21, 46, 73, 99];
export const XS = SLAM_X[SLAM_X.length - 1] + 120; // where he stops in front of the gate
export const GX = XS + 560; // the DREAM gate
export const GREY_X = GX - 150;
export const DROP = 600;
const STEP_X = XS + 300;
// the loop: the road beyond the gate repeats the opening at world offset LOOP_L (a multiple of the road-decor period)
const DECOR_N = 0; void DECOR_N;
const V_PRE0 = 5;
/** x before the takeoff (only drawn in the loop tail, shifted by LOOP_L) */
const preX = (t: number) => X_OFF - (ramp(T_OFF, -90, -64, V_PRE0, V_RUN) - ramp(Math.max(t, -90), -90, -64, V_PRE0, V_RUN)) + Math.min(0, t + 90) * V_PRE0;
// he ends the walk just inside the gate light (GX + 140) at 750; the road decor period divides LOOP_L exactly
export const LOOP_L = Math.round(GX + 140 - preX(-90));
export const DECOR_P = LOOP_L / Math.round(LOOP_L / 300);
const WALK_END = LOOP_L + preX(-90); // where the walk through the light ends at 750 = where the loop run starts

export const LOOP_T = 750;

// ---------------------------------------------------------------- state
export type YS = { x: number; y: number; pose: Pose; rot?: number; pivot?: V; sq?: number; label?: number; glow?: number; sweat?: number };

const fromPivot = (c: V, p: Pose, rot: number): YS => { const l = lc(p); return { x: c[0] - l[0] * S, y: c[1] - l[1] * S, pose: p, rot, pivot: c, label: 0 }; };

/** YOU at frame t. For the loop tail call it with t - 840 and `shift` = LOOP_L (the run phase reads the shifted x). */
export const youState = (t: number, shift = 0): YS => {
  // --- the run-up (loop tail only) and the leap
  if (t < T_OFF) {
    const x = preX(t), xs = x + shift, v = t < -64 ? lerp(V_PRE0, V_RUN, clamp((t + 90) / 26)) : V_RUN;
    let p = mix(walkP(xs, 0.5), runP(xs), (v - V_PRE0) / 7);
    p = mix(p, PUSHOFF(), sm(T_OFF - 6, T_OFF, t));
    return { x, y: 0, pose: p };
  }
  if (t < T_LAND) {
    const u = (t - T_OFF) / (T_LAND - T_OFF);
    let p: Pose;
    if (u < 0.12) p = mix(PUSHOFF(), LEAP(t), ease.out(u / 0.12));
    else if (u < 0.44) p = LEAP(t);
    else if (u < 0.64) p = mix(LEAP(t), TUCK(), ease.inOut((u - 0.44) / 0.2));
    else if (u < 0.88) p = mix(TUCK(), REACH(), ease.inOut((u - 0.64) / 0.24));
    else p = REACH();
    return { x: lerp(X_OFF, X_LAND, u), y: -JUMP_H * Math.sin(Math.PI * u), pose: p };
  }
  // --- the landing: back heel slips off the lip, hand plant, shoulder roll, up and running
  if (t < ROLL_A) {
    if (t < 27.5) return { x: X_LAND + 10 * sm(T_LAND, 27.5, t), y: 0, pose: mix(REACH(), SLIP(), ease.out((t - T_LAND) / 3.5)), sweat: 1 };
    return { x: lerp(X_LAND + 10, X_LAND + 40, sm(27.5, ROLL_A, t)), y: 0, pose: mix(SLIP(), PLANT(), ease.inOut((t - 27.5) / 3.5)) };
  }
  if (t < ROLL_B) {
    const u = (t - ROLL_A) / (ROLL_B - ROLL_A), e = ease.inOut(u);
    const p = t < 34 ? mix(PLANT(), BALL(), (t - ROLL_A) / 3) : t < 42 ? BALL() : mix(BALL(), CROUCH(), (t - 42) / 3);
    const c: V = [lerp(C_ROLL0[0], C_ROLL1[0], e), lerp(C_ROLL0[1], C_ROLL1[1], e) + 30 * Math.sin(Math.PI * e)];
    return fromPivot(c, p, 360 * e);
  }
  if (t < T_GRAB) {
    const x = runA(t);
    return { x, y: 0, pose: mix(CROUCH(), runP(x), sm(ROLL_B, 54, t)), label: sm(46, 54, t) };
  }
  // --- EXCUSES: yanked onto the seat, sinks to the waist, gives up... head snaps up, rips free, kicks the sofa away
  if (t < 228) {
    let x = X_SINK, y: number;
    if (t < 171) { const e = ease.inOut((t - T_GRAB) / 11); x = lerp(X160, X_SINK, e); y = lerp(0, SEAT_Y, e) - 70 * Math.sin(Math.PI * e); }
    else y = lerp(SEAT_Y, SINK_Y, ease.out(clamp((t - 171) / 40)));
    let p: Pose;
    if (t < 165) p = mix(runP(X160), STARTLE(), (t - T_GRAB) / 4);
    else if (t < 187) p = mix(STARTLE(), STRUGGLE(t), (t - 165) / 5);
    else p = mix(STRUGGLE(t), SLUMP(t), sm(187, 212, t));
    return { x, y, pose: p, sweat: t < 205 ? 1 : 0 };
  }
  if (t < 257) {
    if (t < 231) return { x: X_SINK, y: SINK_Y, pose: mix(SLUMP(t), SNAP(), ease.out((t - 228) / 2.5)) };
    if (t < 240) {
      const e = ease.inOut((t - 231) / 9), y = lerp(SINK_Y, SEAT_Y, e);
      // both hands pressing down on the seat top beside his hips
      const base = mix(SNAP(), { ...POSES.stand(), lean: 18, head: -14 }, e), sh = solvePose(base).sh;
      const seatL = (SEAT_Y - y) / S - sh[1];
      return { x: X_SINK, y, pose: { ...base, hN: [26, seatL], hF: [6, seatL + 4], elbow: 1 }, sweat: 1 };
    }
    if (t < 244) return { x: X_SINK, y: SEAT_Y, pose: mix({ ...POSES.stand(), lean: 18, head: -14, hN: [26, 60], hF: [6, 64], elbow: 1 }, KICKLOAD(), (t - 240) / 4) };
    if (t < 249) return { x: X_SINK, y: SEAT_Y, pose: mix(KICKLOAD(), KICK(), ease.out((t - 244) / 1.5)) };
    const u = (t - 249) / 8; // the sofa is gone from under him: he drops to the road and lands in a crouch
    return { x: lerp(X_SINK, X_DROP, u), y: lerp(SEAT_Y, 0, ease.in(u)), pose: mix(KICK(), u < 0.8 ? DROPF() : POSES.jumpLoad(), u < 0.8 ? u / 0.8 : (u - 0.8) / 0.2) };
  }
  if (t < T_HOLD) {
    const x = runB(t);
    return { x, y: 0, pose: mix(POSES.jumpLoad(), runP(x), sm(257, 264, t)) };
  }
  // --- THEM: grabbed from behind, leans 45 degrees, drags both with slow heavy steps
  if (t < T_LOSE) {
    const x = t < DRAG_A ? lerp(runB(T_HOLD), X_HOLD, ease.out((t - T_HOLD) / 4)) : dragX(t);
    const n = (t - DRAG_A) / DRAG_STEP, sw = Math.sin(n * Math.PI);
    const w = walkP(x, 0.45);
    const drag: Pose = { ...w, hip: [-14, -H + 40 + (w.hip[1] + H - 3) * 0.6], lean: 46 + 3 * Math.sin(t * 0.21), head: -10, hN: armAt(70 + 25 * sw, 50), hF: [-150, 6], elbow: 1 };
    const p = t < 280 ? mix(runP(x), JOLT(), (t - T_HOLD) / 4) : mix(JOLT(), drag, sm(280, 292, t));
    return { x, y: 0, pose: p, sweat: t > 290 ? 1 : 0 };
  }
  if (t < 372) return { x: lerp(dragX(T_LOSE), X_LOSE, ease.out((t - T_LOSE) / 7)), y: 0, pose: mix(youState(T_LOSE - 0.01).pose, STUMBLE(), ease.out((t - T_LOSE) / 4)) };
  if (t < SLAMS[0] - CR) {
    const x = runC(t);
    return { x, y: 0, pose: mix(STUMBLE(), runP(x), sm(372, 382, t)) };
  }
  // --- FAILED: the stamp; each slam flattens him, he gets up (slow and shaking at first, then instantly) and gains ground
  if (t < 562) {
    let i = 0; while (i + 1 < SLAMS.length && t >= SLAMS[i + 1] - CR) i++;
    const s = SLAMS[i], x0 = SLAM_X[i], u = t - s;
    if (u < 0) { // being crushed (the stamp is coming down on him)
      const px = i === 0 ? runC(s - CR) : x0, prev = { x: px, pose: runP(px) };
      return { x: prev.x, y: 0, pose: mix(u < -1 ? prev.pose : CRUSH(), u < -1 ? CRUSH() : FLAT(), u < -1 ? u + 2 : u + 1), sq: 1 - 0.25 * clamp((u + CR) / CR), label: 0 };
    }
    const last = i === SLAMS.length - 1;
    const gu = GU[i], shake = i < 2 ? (i === 0 ? 1 : 0.5) : 0;
    const tr = Math.sin(t * 2.3) * 3 * shake;
    if (u < LT) return { x: x0, y: 0, pose: FLAT(), sq: lerp(0.62, 1, ease.out(u / LT)), label: 0 };
    const g = (u - LT) / gu, adv = last ? 0 : ADV[i];
    const nextC = last ? 999 : SLAMS[i + 1] - CR - s; // when the next crush starts (relative)
    if (g < 1) {
      // get up: push-up -> one knee -> up, gaining a little ground as he rises
      let p: Pose;
      if (g < 0.42) p = mix(FLAT(), PUSHUP(), ease.inOut(g / 0.42));
      else if (g < 0.72) p = mix(PUSHUP(), ONEKNEE(), ease.inOut((g - 0.42) / 0.3));
      else p = mix(ONEKNEE(), UP(), ease.inOut((g - 0.72) / 0.28));
      p = { ...p, hip: [p.hip[0], p.hip[1] + tr], lean: p.lean + tr * 0.6 };
      return { x: x0 + adv * 0.3 * ease.inOut(g), y: 0, pose: p, label: sm(0.5, 1, g), sweat: i < 4 ? 1 : 0 };
    }
    if (!last) {
      // lunge forward to the next spot (run gait)
      const a = LT + gu, b = nextC, k = clamp((u - a) / Math.max(1, b - a));
      const x = x0 + adv * (0.3 + 0.7 * k);
      return { x, y: 0, pose: mix(UP(), runP(x), Math.min(1, k * 3)), label: 1 };
    }
    // after the last slam: jog up to the gate and stop
    const a = SLAMS[SLAMS.length - 1] + LT + gu, k = clamp((t - a) / (560 - a));
    const x = lerp(x0, XS, ease.out(k));
    return { x, y: 0, pose: mix(mix(UP(), runP(x), Math.min(1, k * 4)), STANDOFF(t, 0), sm(0.6, 1, k)), label: 1 };
  }
  // --- the stand-off: silence, fists tight, chest heaving with the heartbeat
  if (t < 594) return { x: XS, y: 0, pose: STANDOFF(t, heart(t)), glow: 1 + 0.5 * heart(t), label: 1 };
  if (t < 604) {
    // one decisive step into the grey self
    const e = ease.inOut((t - 594) / 10), x = lerp(XS, STEP_X, e);
    const w = walk((x - XS) / walkTurn(2) + 0.5, 2);
    return { x, y: 0, pose: mix(STANDOFF(t, 0), { ...w, lean: 18, head: -8, hN: armAt(40, 60), hF: armAt(-30, 50) }, Math.min(1, e * 2.5)), label: 1 };
  }
  if (t < 620) {
    const w = walk((STEP_X - XS) / walkTurn(2) + 0.5, 2);
    return { x: STEP_X, y: 0, pose: mix({ ...w, lean: 18, head: -8, hN: armAt(40, 60), hF: armAt(-30, 50) }, TALL(t), sm(604, 618, t)), label: 1 };
  }
  // --- walks into the gold light and on, beyond the gate
  const k = clamp((t - 620) / (LOOP_T - 620));
  const x = lerp(STEP_X, WALK_END, k * 0.8 + 0.2 * ease.inOut(k)), w = walkP(x, 0.5);
  return { x, y: 0, pose: mix(TALL(t), { ...w, head: -12, lean: 2 }, sm(620, 630, t)), label: 1, glow: 0.6 + 0.4 * sm(728, 750, t) };
};

/** heartbeat 0..1 (lub-dub, quickening) during the stand-off */
export const HEARTS = [562, 573, 583, 591];
export const heart = (t: number) => HEARTS.reduce((m, h) => Math.max(m, Math.exp(-Math.max(0, t - h) / 2.5) * (t >= h ? 1 : 0), Math.exp(-Math.max(0, t - h - 5) / 2.5) * (t >= h + 5 ? 0.7 : 0)), 0);

export const youJ = (st: YS) => solvePose(st.pose);
/** world point of a local joint of YOU (honours rotation + squash) */
export const youWorld = (st: YS, p: V): V => {
  let w: V = [st.x + p[0] * S, st.y + p[1] * S * (st.sq ?? 1)];
  if (st.rot && st.pivot) {
    const a = (st.rot * Math.PI) / 180, dx = w[0] - st.pivot[0], dy = w[1] - st.pivot[1];
    w = [st.pivot[0] + dx * Math.cos(a) - dy * Math.sin(a), st.pivot[1] + dx * Math.sin(a) + dy * Math.cos(a)];
  }
  return w;
};
/** the body x the camera follows */
export const bodyX = (t: number) => { const s = youState(t); return s.pivot ? s.pivot[0] : s.x; };
