// SAME SALARY. TWO COUPLES.  CAST-EARN: the 2 figures of the TOP lane "earn" + the sacks they hold (lane-local, pure functions of t).
//
// Staging (lane-local x, floor y 700). Both stay LEFT of the bucket (roots <= 430) so the counter plate (x 485-715, y 463-547) is never
// covered; the woman only crosses in front of the bucket once, fast (storming off, 402-416), to sit on the right side.
//   hook  -15..14  both hold ONE "SALARY $3,000" sack overhead (man: bottom end, woman: under the neck), mouth at POUR_MOUTH; 14-22 the
//                  man lowers the empty sack at his side and drops it (22, lands ~27, fades by 44)
//   24-58          the man turns to the TAKEOUT coins flying past his legs to the bag; the woman grabs at them; 40+ both look at the
//                  APPS stream (man hands on head, woman reaches toward the phone)
//   60-88          turn to each other, palms up shrug ("WHERE DID IT GO?")
//   90-126         woman jabs at the TAKEOUT hole (94/104/114); 104-138 man jabs across the bucket at the APPS hole (110/120/130)
//   138-149        man steps to the rim, raises his fist and SLAMS it on the rim at 144
//   149-168        man rushes out: through the door 163-168 (fades in the doorway), offstage 168-176
//   176-189        man comes back bent under the "+OVERTIME" sack on his shoulder; 172-184 a "SALARY $3,000" sack drops from above
//                  into the woman's arms (payday) -> 192-214 MONTH 2: woman tips SALARY at POUR_MOUTH, man tips +OVERTIME at the 2nd mouth
//   214-248        the man rushes out again (door 226-231), comes back 233 with another +OVERTIME; she does not turn round
//                  (the lonely "pass"); 232-242 her SALARY drops in again -> 248-266 MONTH 3; 252-264 proud lean back at the car
//   266 drop the empty sacks, 270 startled by the car hole cracking, 278-288 the man clenches his fist ("MORE")
//   288-300 they raise their arms and catch the HUGE "+SECOND JOB" sack together (buckle, tremble, sweat), heave it into the tip
//   300-324 MONTH 4 pour, 324 toss the empty sack back, 326-338 cheer, 340-360 freeze, arms sink
//   362-398 woman "WE WORK TWO JOBS!" jabbing at him; 380-412 man "THEN WHERE IS IT?!" sweeping at the empty bucket
//   402-416 she storms round the front of the bucket (plate covered < 8 f), 422-440 sits down on the right facing right;
//   410-430 he turns away and sits on the left facing left (backs to each other); 470+ asleep, heads dropped
import React from "react";
import { D2R, V, clamp, ease, hash, lerp, lerpV } from "../../kit/core";
import { armAt } from "../../kit/hero";
import {
  AR, Drop, Fig, FigId, G_RUN, Gait, H, Ph, PoseX, SCALE, St, elb, figJoints, finalize, gait, mixSt, play, pulse, pulses,
  shOf, sm, trem, breath, P_POINT, P_FOLD, P_SHOCK, P_STARTLE,
} from "./rig";
import { FLOOR_Y, HOME_X, POUR_MOUTH, SACK_LABEL, SackKind, loopT } from "./tl";

const FY = FLOOR_Y;
const SM = SCALE.man, SW = SCALE.woman;
const SOF = (id: FigId) => SCALE[id];
const dOf = (flip: boolean) => (flip ? -1 : 1);
const toLocal = (x: number, flip: boolean, s: number, w: V): V => [(w[0] - x) / (dOf(flip) * s), (w[1] - FY) / s];
const PM: V = POUR_MOUTH, PM2: V = [POUR_MOUTH[0] - 34, POUR_MOUTH[1] - 10];

// ================================================================ sacks
// sack-local: long axis +x (bottom end at -L/2, mouth at +x), y across (local +y = underside when a ~ 0). World = C + R(a) * local.
type T = { x: number; y: number; a: number; f: number; op?: number };
const SG: Record<SackKind, { L: number; W: number; fs: number; lines: string[] }> = {
  salary: { L: 132, W: 94, fs: 24, lines: splitLabel(SACK_LABEL.salary) },
  overtime: { L: 150, W: 82, fs: 22, lines: [SACK_LABEL.overtime] },
  second: { L: 220, W: 156, fs: 38, lines: splitLabel(SACK_LABEL.second) },
};
function splitLabel(s: string): string[] { const i = s.indexOf(" "); return i < 0 ? [s] : [s.slice(0, i), s.slice(i + 1)]; }
const rot = (a: number, l: V): V => { const c = Math.cos(a * D2R), s = Math.sin(a * D2R); return [l[0] * c - l[1] * s, l[0] * s + l[1] * c]; };
const wOf = (T: T, l: V): V => { const r = rot(T.a, l); return [T.x + r[0], T.y + r[1]]; };
const We = (k: SackKind, f: number) => SG[k].W * (0.56 + 0.44 * f);
const mouthL = (k: SackKind): V => [SG[k].L / 2 + 26, 0];
const atMouth = (k: SackKind, M: V, a: number, f: number): T => { const r = rot(a, mouthL(k)); return { x: M[0] - r[0], y: M[1] - r[1], a, f }; };
type GripId = "bot1" | "bot2" | "mid1" | "mid2" | "fr1" | "fr2" | "neck";
const gripL = (k: SackKind, g: GripId, f: number): V => {
  const L = SG[k].L, w = We(k, f);
  switch (g) {
    case "bot1": return [-L / 2 + 12, 0.4 * w];
    case "bot2": return [-L / 2 + 36, 0.47 * w];
    case "mid1": return [-14, 0.5 * w];
    case "mid2": return [24, 0.5 * w];
    case "fr1": return [L / 2 - 42, 0.46 * w];
    case "fr2": return [L / 2 - 12, 0.34 * w];
    case "neck": return [L / 2 + 10, 0];
  }
};
const gripW = (k: SackKind, T: T, g: GripId) => wOf(T, gripL(k, g, T.f));
/** a sack held by one hand at grip g, angle a */
const anchored = (k: SackKind, hand: V, g: GripId, a: number, f: number): T => { const r = rot(a, gripL(k, g, f)); return { x: hand[0] - r[0], y: hand[1] - r[1], a, f }; };
const lerpT = (A: T, B: T, u: number): T => ({ x: lerp(A.x, B.x, u), y: lerp(A.y, B.y, u), a: lerp(A.a, B.a, u), f: lerp(A.f, B.f, u), op: lerp(A.op ?? 1, B.op ?? 1, u) });
/** released at tr from T0 with velocity v: falls (g), turns to lie flat, settles on the floor, fades */
const fallT = (k: SackKind, T0: T, tr: number, v: V, t: number, fadeAt: number): T => {
  const lieA = Math.cos(T0.a * D2R) >= 0 ? 0 : 180, hLie = We(k, T0.f) * 0.42;
  const yL = FY - hLie, g = 3.2, dy = yL - T0.y;
  // time to land solving dy = v1*tau + g/2 tau^2
  const tau = (-v[1] + Math.sqrt(v[1] * v[1] + 2 * g * Math.max(0, dy))) / g;
  const u = clamp((t - tr) / Math.max(1, tau));
  const tt = Math.min(t - tr, tau);
  const x = T0.x + v[0] * tt + (t - tr > tau ? v[0] * 0.25 * Math.min(4, t - tr - tau) : 0);
  const y = t - tr >= tau ? yL : T0.y + v[1] * tt + 0.5 * g * tt * tt;
  const sq = t - tr >= tau ? Math.exp(-(t - tr - tau) / 3) * Math.sin((t - tr - tau) * 1.3) * 3 : 0;
  return { x, y: y + sq, a: lerp(T0.a, lieA, ease.inOut(u)), f: T0.f, op: 1 - sm(fadeAt, fadeAt + 14, t) };
};

// ---------------------------------------------------------------- pour designs
const aHook = (t: number) => 12 + 22 * sm(-7, 14, t), fHook = (t: number) => 1 - sm(-5, 12, t);
const T_HOOK0: T = { x: 420, y: 472, a: -4, f: 1 };
const hookT = (t: number): T => {
  if (t < -7) { const u = ease.inOut(clamp((t + 15) / 8)); return lerpT(T_HOOK0, atMouth("salary", PM, aHook(-7), 1), u); }
  return atMouth("salary", PM, aHook(t), fHook(t));
};
// month pours: woman SALARY at POUR_MOUTH (one holder), man +OVERTIME at the 2nd mouth (one holder)
const salPour = (a0: number, b: number) => (t: number) => atMouth("salary", PM, 6 + 12 * sm(a0, b - 2, t), 1 - sm(a0 + 1, b - 2, t));
const otPour = (a0: number, b: number) => (t: number) => atMouth("overtime", PM2, 4 + 12 * sm(a0, b - 2, t), 1 - sm(a0 + 1, b - 3, t));
const SAL2 = salPour(192, 214), OT2 = otPour(192, 214), SAL3 = salPour(248, 266), OT3 = otPour(248, 266);
/** payday: the SALARY sack drops from above into the woman's raised hands at tc, she dips, lifts it into the tip by tp */
const T_CATCH_SAL: T = { x: 452, y: 372, a: 0, f: 1 };
const paydayT = (tc: number, tp: number, pour: (t: number) => T) => (t: number): T => {
  if (t < tc) { const dt = tc - t; return { ...T_CATCH_SAL, y: T_CATCH_SAL.y - 0.5 * 8 * dt * dt - 10 * dt, a: -12 * clamp(dt / 10) }; }
  if (t <= tp) {
    const dip = Math.sin(Math.PI * clamp((t - tc) / 5)) * 18 * (t - tc < 5 ? 1 : 0);
    const u = ease.inOut(clamp((t - tc - 2) / (tp - tc - 2)));
    const B = lerpT(T_CATCH_SAL, pour(tp), u);
    return { ...B, y: B.y + dip };
  }
  return pour(t);
};
const S2T = paydayT(184, 192, SAL2), S4T = paydayT(242, 248, SAL3);
// the huge sack: falls into both pairs of hands at 294, they buckle to 297, heave it into the tip by 300, pour to 324
const T_CATCH_BIG: T = { x: 410, y: 298, a: 0, f: 1 };
const bigPour = (t: number) => atMouth("second", PM, 2 + 13 * sm(300, 322, t), 1 - sm(301, 322, t));
const bigT = (t: number): T => {
  if (t < 294) { const dt = 294 - t; return { ...T_CATCH_BIG, y: T_CATCH_BIG.y - 0.5 * 9 * dt * dt - 8 * dt, a: 6 * clamp(dt / 8) }; }
  if (t <= 300) {
    const sink = Math.sin(Math.PI * clamp((t - 294) / 5)) * 44 * (t < 299 ? 1 : 0);
    const B = lerpT(T_CATCH_BIG, bigPour(300), ease.inOut(clamp((t - 295) / 5)));
    return { ...B, y: B.y + sink };
  }
  return bigPour(t);
};

// ================================================================ rig helpers
/** set both hands to world targets (null = keep) + elbow hints (elbow below an up-reaching arm, behind a down-reaching one) */
const setHands = (p: PoseX, x: number, flip: boolean, s: number, gN: V | null, gF: V | null): PoseX => {
  const sh = shOf(p), o: PoseX = { ...p };
  const one = (g: V): [V, V] => {
    const l = toLocal(x, flip, s, g), h: V = [l[0] - sh[0], l[1] - sh[1]];
    const n = Math.hypot(h[0], h[1]) || 1, a: V = [-h[1] / n, h[0] / n], b: V = [h[1] / n, -h[0] / n];
    const sc = (q: V) => q[1] + -q[0] * 0.6;
    const pp = sc(a) >= sc(b) ? a : b, mid: V = [sh[0] + h[0] / 2 + pp[0] * 40, sh[1] + h[1] / 2 + pp[1] * 40];
    return [h, mid];
  };
  if (gN) { const [h, e] = one(gN); o.hN = h; o.eN = e; }
  if (gF) { const [h, e] = one(gF); o.hF = h; o.eF = e; }
  return o;
};
/** lean in / rise onto the toes just enough that both hands reach their targets (continuous: bisection on one parameter) */
const reachPose = (base: PoseX, x: number, flip: boolean, s: number, gN: V | null, gF: V | null, maxLean = 26): PoseX => {
  const at = (u: number): PoseX => ({ ...base, lean: base.lean + maxLean * u, hip: [base.hip[0] + 8 * u, base.hip[1] - 6 * u], fN: [base.fN[0], base.fN[1] - 9 * u], fF: [base.fF[0], base.fF[1] - 9 * u] });
  const need = (u: number) => {
    const p = at(u), sh = shOf(p);
    let m = 0;
    for (const g of [gN, gF]) if (g) { const l = toLocal(x, flip, s, g); m = Math.max(m, Math.hypot(l[0] - sh[0], l[1] - sh[1])); }
    return m - AR * 0.975;
  };
  let u = 0;
  if (need(0) > 0) {
    if (need(1) > 0) u = 1;
    else { let lo = 0, hi = 1; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (need(m) > 0) lo = m; else hi = m; } u = hi; }
  }
  return setHands(at(u), x, flip, s, gN, gF);
};
/** feet pinned to world x */
const pin = (p: PoseX, x: number, flip: boolean, s: number, feet: [number, number]): PoseX =>
  ({ ...p, fN: [(feet[0] - x) / (dOf(flip) * s), p.fN[1]], fF: [(feet[1] - x) / (dOf(flip) * s), p.fF[1]] });
const st = (x: number, pose: PoseX, flip = false, strain = 0, extra: Partial<St> = {}): St => ({ x, pose, flip, strain, ...extra });
/** world hand of a state (through finalize) */
const handsOf = (id: FigId, s0: St) => { const j = figJoints(finalize(id, s0, 0, 0)); return { n: j.handN, f: j.handF }; };

/** travel with a gait; signed so a backwards walk cycles the feet the right way */
const travel = (t0: number, t1: number, x0: number, x1: number, g: Gait, flip: boolean, s: number, e: (u: number) => number = ease.inOut, ph0 = 0,
  extra?: (t: number, p: PoseX, u: number) => PoseX, depth?: (u: number) => number) => (t: number): St => {
  const u = clamp((t - t0) / (t1 - t0)), x = lerp(x0, x1, e(u));
  const fwd = (x - x0) * dOf(flip);
  const p = gait(ph0 + fwd / (s * g.L / g.duty), g);
  return { x, pose: extra ? extra(t, p, u) : p, flip, depth: depth ? depth(u) : 0 };
};

// ---------------------------------------------------------------- poses (facing +x)
const P_IDLE = (t: number, seed: number, head = 6, lean = 2): PoseX => {
  const b = breath(t, seed);
  return { hip: [0, -H + 1 + b * 1.2], lean: lean + b * 0.6, head: head + Math.sin(t * 0.05 + seed) * 1.5, hN: [8 + b, AR - 8], hF: [-6 - b, AR - 8], fN: [14, 0], fF: [-14, 0], elbow: 1 };
};
const P_LIFTBASE = (t: number, seed: number, crouch = 0, head = -16): PoseX => {
  const b = breath(t, seed, 0.3);
  return { hip: [-6, -H + 6 + 16 * crouch + b], lean: 6 + 10 * crouch, head, hN: [20, -60], hF: [10, -60], fN: [30, 0], fF: [-26, 0], elbow: 1 };
};
/** palms-up shrug (k = shoulders up) */
const P_PALMS = (t: number, k: number, seed: number): PoseX => {
  const b = breath(t, seed, 0.25);
  return elb({ hip: [-2, -H + 2 - 5 * k + b], lean: -5 - 3 * k, head: 16 + 6 * k, hN: [44, 50 - 22 * k], hF: [30, 56 - 22 * k], fN: [16, 0], fF: [-16, 0], elbow: 1 }, [8, 66], [-2, 66]);
};
/** reaching low (grab at the coins flying past) */
const P_GRAB = (t: number, seed: number): PoseX => {
  const b = breath(t, seed, 0.4);
  return elb({ hip: [-14, -H + 30 + b * 2], lean: 46 + b * 2, head: 26, hN: [70, 96], hF: [-30, 70], fN: [34, 0], fF: [-34, 0], elbow: 1 }, [30, 50], [-30, 40]);
};
const P_REACH_UP = (t: number, seed: number): PoseX => {
  const b = breath(t, seed, 0.3);
  return elb({ hip: [4, -H + 4 + b], lean: 10, head: -18, hN: [100, -70], hF: [-24, 96], fN: [34, 0], fF: [-30, 0], elbow: 1 }, [40, 0], [-20, 60]);
};
const P_SIT = (t: number, seed: number, sleep = 0): PoseX => {
  const b = breath(t, seed, 0.08 - 0.03 * sleep);
  // on the floor: hip down, knees up, forearms on the knees; asleep = torso folds forward, head drops, arms hang
  return elb({ hip: [-6, -18], lean: 8 + 22 * sleep + b * (1.2 + sleep), head: 24 + 30 * sleep + b * 2, hN: [40 + 2 * sleep, 58 + 30 * sleep], hF: [30 + 2 * sleep, 62 + 30 * sleep],
    fN: [84, 0], fF: [70, 0], kN: [50, -84], kF: [40, -80], elbow: 1 }, [-6, 50], [-10, 52]);
};
const P_SQUAT = (t: number): PoseX => elb({ hip: [-20, -112], lean: 34, head: 24, hN: [56, 70], hF: [44, 76], fN: [30, 0], fF: [-8, 0], kN: [60, -60], kF: [40, -62], elbow: 1 }, [20, 60], [10, 62]);
const P_CHEER = (t: number, k: number, seed: number): PoseX => {
  const hop = pulses(t, [328, 334], 2, 3);
  return { hip: [0, -H - 4 - 6 * hop], lean: -6, head: -26, hN: [22 - 6 * k, -AR + 6], hF: [6, -AR + 10], fN: [14, -10 * hop], fF: [-14, -10 * hop], elbow: 1 };
};

// gaits
const G_RUSH: Gait = { ...G_RUN, L: 80, lean: 22, arm: 56 };
const G_LOAD: Gait = { L: 92, duty: 0.52, lift: 20, bob: 5, lean: 26, head: 26, arm: 12, bend: 40, drop: 14 };
const G_STORM: Gait = { ...G_RUN, L: 96, lean: 18, head: 8, arm: 50 };
const G_TURNSTEP: Gait = { L: 60, duty: 0.6, lift: 16, bob: 3, lean: 8, head: 20, arm: 14, bend: 22 };

// carried on the shoulder: far hand on the sack's neck above the shoulder, body of the sack over the back
const SHOULDER_A = -30;
const carryArms = (p: PoseX): PoseX => elb({ ...p, hF: [18, -26], hN: [p.hN[0] * 0.5 + 10, p.hN[1] * 0.8] }, [26, 20], [p.hN[0] * 0.3, 60]);

// ================================================================ MAN
const MX = HOME_X.man;                // 352
const M_FEET: [number, number] = [MX + 24, MX - 20];
const M_POUR_X = 345;                 // month pours (2nd mouth)
const M_BIG_X = 322;
const DOOR_X = 90;
// man hook state (hands on the bottom end of the shared sack)
const manHook = (t: number): St => {
  const T = hookT(t), crouch = 1 - sm(-15, -9, t);
  const base = pin(P_LIFTBASE(t, 0.3, crouch, -14 + 6 * sm(-7, 14, t)), MX, false, SM, M_FEET);
  return st(MX, reachPose(base, MX, false, SM, gripW("salary", T, "bot1"), gripW("salary", T, "bot2")), false, 0.45 * (1 - sm(4, 14, t)));
};
// 15-22 lowers the empty sack by its corner (near hand) to his side; release 22
const M_LOW_FROM = (): V => gripW("salary", hookT(14), "bot1");
const manLower = (t: number): St => {
  const u = ease.inOut(clamp((t - 14) / 7));
  const hn = lerpV(M_LOW_FROM(), [MX + 34, 548], u);
  const base = pin({ ...P_IDLE(t, 0.3, 14 + 10 * u, 6), hF: [-8, AR - 10] }, MX, false, SM, M_FEET);
  const after = sm(22, 26, t);
  const p = setHands(base, MX, false, SM, after > 0 ? lerpV(hn, [MX + 22, 560], after) : hn, null);
  return st(MX, p);
};
// 24-40 turns to the takeout coins flying past his legs to the bag (behind him), a grab after them
const manTakeout = (t: number): St => {
  const p = { ...P_GRAB(t, 0.6), lean: 30, head: 30 + 4 * Math.sin(t * 0.3), hip: [-8, -H + 18] as V, hN: [80, 70 + 8 * Math.sin(t * 0.25)] as V };
  return st(MX - 4, pin(p, MX - 4, true, SM, [MX - 34, MX + 18]), true);
};
const manHeadHands = (t: number): St => st(MX, pin({ ...P_SHOCK(t, 1), head: -6 }, MX, false, SM, [MX + 18, MX - 18]), false);
const M_SH_X = 334;
const manShrug = (t: number): St => st(M_SH_X, pin(P_PALMS(t, pulses(t, [67, 79], 4, 7), 0.4), M_SH_X, false, SM, [M_SH_X + 16, M_SH_X - 16]));
const manRecoil = (t: number): St => {
  const k = pulses(t, [95, 105], 2, 6);
  const p = P_FOLD(t, 1, -2 - 8 * k, -4 - 6 * k);
  return st(M_SH_X, pin(p, M_SH_X, false, SM, [M_SH_X + 14, M_SH_X - 22]));
};
const M_PT_X = 344;
const manPoint = (t: number): St => {
  // jabs over her bent back (she is down at the takeout hole), the arm rises as she straightens up (126+)
  const j = pulses(t, [109, 117, 125], 3, 5);
  const p = P_POINT(t, 12 + 16 * sm(122, 130, t) + 3 * Math.sin(t * 0.2), j * 0.85, 2);
  return st(M_PT_X, pin({ ...p, hN: [p.hN[0] * 0.86, p.hN[1]] }, M_PT_X, false, SM, [M_PT_X + 36, M_PT_X - 30]), false, 0.2);
};
// 138-149: one step to the rim, fist up (anticipation), SLAM at 144 on the rim (world 452, 376), recoil
const M_SLAM_X = 386;
const RIM_HIT: V = [450, 374];
const manSlam = (t: number): St => {
  const x = lerp(M_PT_X, M_SLAM_X, ease.inOut(clamp((t - 138) / 4)));
  const up = sm(139, 142.5, t), down = sm(142.5, 144, t), rec = pulse(t, 144, 0.5, 3);
  const base: PoseX = { hip: [-4 + 6 * down, -H + 6 + 8 * down], lean: 4 - 6 * up + 22 * down, head: -10 + 26 * down, hN: [0, 0], hF: armAt(-24, 100), fN: [36, 0], fF: [-28, 0], elbow: 1 };
  const shW: V = (() => { const sh = shOf(base); return [x + SM * sh[0], FY + SM * sh[1]]; })();
  const raised: V = [shW[0] + 12, shW[1] - 112];
  const fist = down > 0 ? lerpV(raised, [RIM_HIT[0], RIM_HIT[1] - 4 * rec], down) : lerpV([shW[0] + 70, shW[1] + 20], raised, up);
  const step = clamp((t - 138) / 4);
  const feet: [number, number] = [lerp(M_PT_X + 36, M_SLAM_X + 34, ease.inOut(clamp(step * 1.6))), lerp(M_PT_X - 30, M_SLAM_X - 26, ease.inOut(clamp(step * 1.6 - 0.6)))];
  return st(x, setHands(pin(base, x, false, SM, feet), x, false, SM, fist, null), false, 0.3);
};
// rush out: turn, run to the door, through it (depth up + fade)
const doorThrough = (t0: number) => (t: number): St => {
  const u = clamp((t - t0) / 5);
  const p = gait(0.3 + u * 0.5, { ...G_TURNSTEP, L: 40 });
  return { x: DOOR_X - 6 * u, pose: p, flip: true, depth: u };
};
const manRushOut = (t0: number, t1: number, x0: number) => travel(t0, t1, x0, DOOR_X, G_RUSH, true, SM, (u) => ease.in(u) * 0.35 + u * 0.65 - 0.0 * u, 0.1);
// come back in bent under a +OVERTIME on the shoulder: emerge from the doorway (depth 1 -> 0), walk to the pour spot
const manBackIn = (t0: number, t1: number) => travel(t0, t1, DOOR_X - 6, M_POUR_X, G_LOAD, false, SM, (u) => ease.out(u) * 0.45 + u * 0.55, 0.2,
  (tt, p) => carryArms({ ...p, head: 26 + 4 * Math.sin(tt * 0.5) }), (u) => Math.max(0, 1 - u * 4.5));
const manBack2 = manBackIn(176, 189), manBack3 = manBackIn(233, 245);
const carryT = (who: (t: number) => St) => (t: number): T => {
  const h = handsOf("man", who(t)), s0 = who(t), lean = s0.pose.lean;
  return anchored("overtime", h.f, "neck", SHOULDER_A - (lean - 26) * 0.6, 1);
};
const OTC2 = carryT(manBack2), OTC3 = carryT(manBack3);
/** lift from the shoulder into the tip at the 2nd mouth */
const otLiftT = (carry: (t: number) => T, t0: number, tp: number, pour: (t: number) => T) => (t: number): T =>
  t <= tp ? lerpT(carry(t0), pour(tp), ease.inOut(clamp((t - t0) / (tp - t0)))) : pour(t);
const S3T = otLiftT(OTC2, 188, 192, OT2), S5T = otLiftT(OTC3, 244, 248, OT3);
const M_POUR_FEET: [number, number] = [M_POUR_X + 26, M_POUR_X - 22];
const manPourOT = (sackT: (t: number) => T, proud?: [number, number]) => (t: number): St => {
  const T = sackT(t), pr = proud ? sm(proud[0], proud[0] + 4, t) * (1 - sm(proud[1] - 2, proud[1] + 3, t)) : 0;
  const base = pin(P_LIFTBASE(t, 0.8, 0, -12 - 16 * pr), M_POUR_X, false, SM, M_POUR_FEET);
  const p = reachPose({ ...base, lean: base.lean - 8 * pr }, M_POUR_X, false, SM, gripW("overtime", T, "mid1"), gripW("overtime", T, "bot1"));
  return st(M_POUR_X, p, false, 0.55);
};
// drop the sack (toss it back), straighten
const manDrop = (x: number, feet: [number, number], seed: number) => (t: number): St =>
  st(x, pin({ ...P_IDLE(t, seed, 10, 4), hN: [30, AR - 30], hF: [-20, AR - 20] }, x, false, SM, feet));
const manStartle = (x: number, feet: [number, number]) => (t: number): St => st(x - 4, pin(P_STARTLE(t), x - 4, false, SM, [feet[0] - 4, feet[1] - 8]), false, 0.2);
const manMore = (t: number): St => {
  const k = sm(279, 284, t);
  const p: PoseX = elb({ hip: [0, -H + 4], lean: 8 + 6 * k, head: 8 - 14 * k, hN: [40, 40 - 30 * k], hF: [30, 60 - 50 * k], fN: [24, 0], fF: [-24, 0], elbow: 1 }, [30, 50], [20, 50]);
  return st(M_POUR_X, pin(p, M_POUR_X, false, SM, M_POUR_FEET), false, 0.3);
};
const M_BIG_FEET: [number, number] = [M_BIG_X + 30, M_BIG_X - 30];
const manBig = (t: number): St => {
  const T = bigT(t);
  const wait = t < 294 ? 1 : 0, catchK = t < 294 ? sm(286, 292, t) : 1;
  const sink = t >= 294 && t < 300 ? Math.sin(Math.PI * clamp((t - 294) / 5)) * (t < 299 ? 1 : 0) : 0;
  const tr = t >= 294 ? 1.6 + 1.6 * (1 - sm(302, 310, t)) : 0;
  const base = pin({ ...P_LIFTBASE(t, 0.2, 0.3 + 1.2 * sink, -24 + 10 * sm(300, 310, t)), hip: [-6 + trem(t, tr, 3), -H + 10 + 26 * sink + trem(t, tr, 4)] }, M_BIG_X, false, SM, M_BIG_FEET);
  if (wait) {
    // arms rise toward the catch points
    const g1 = gripW("second", bigT(294), "bot2"), g2 = gripW("second", bigT(294), "bot1");
    const p = setHands({ ...base, head: -30 }, M_BIG_X, false, SM, g1, g2);
    const rest = setHands(base, M_BIG_X, false, SM, [M_BIG_X + 40, 590], [M_BIG_X + 20, 600]);
    return st(M_BIG_X, catchK >= 1 ? p : mixSt(st(M_BIG_X, rest), st(M_BIG_X, p), catchK, SM).pose, false, 0.4);
  }
  return st(M_BIG_X, reachPose(base, M_BIG_X, false, SM, gripW("second", T, "bot2"), gripW("second", T, "bot1"), 18), false, 1);
};
/** cheer (arms up) -> freeze 336-342 -> hands come down onto the head 342-350 -> arms sink to the sides 350-362 */
const cheerFreeze = (t: number, x: number, s: number, seed: number, dt = 0): PoseX => {
  const c = P_CHEER(t + dt, 0, seed), hd = { ...P_SHOCK(t, seed), head: 10 }, d = { ...P_IDLE(t, seed, 26, 10), hN: [12, AR - 4] as V, hF: [-2, AR - 4] as V };
  const k1 = ease.inOut(sm(342 + dt, 350 + dt, t)), k2 = ease.inOut(sm(350 + dt, 362 + dt, t));
  const a = k1 <= 0 ? c : mixSt(st(x, c), st(x, hd), k1, s).pose;
  return k2 <= 0 ? a : mixSt(st(x, a), st(x, d), k2, s).pose;
};
const manCheer = (t: number): St => st(M_BIG_X, pin(cheerFreeze(t, M_BIG_X, SM, 0.5), M_BIG_X, false, SM, [M_BIG_X + 14, M_BIG_X - 14]), false, 0.2);
const M_FIGHT_X = 268;
const manDefend = (t: number): St => {
  const k = pulses(t, [369, 379, 389], 2, 6), u = clamp((t - 362) / 6);
  const x = lerp(M_BIG_X, M_FIGHT_X, ease.inOut(u));
  // backs off one step (far foot first, then the near foot)
  const feet: [number, number] = [lerp(M_BIG_X + 14, M_FIGHT_X + 14, ease.inOut(clamp(u * 1.7 - 0.7))), lerp(M_BIG_X - 14, M_FIGHT_X - 20, ease.inOut(clamp(u * 1.7)))];
  const lf = Math.sin(Math.PI * clamp(u * 1.7)) * 10, ln = Math.sin(Math.PI * clamp(u * 1.7 - 0.7)) * 10;
  const p = pin(P_FOLD(t, 2, -4 - 10 * k, -3 - 7 * k), x, false, SM, feet);
  return st(x, { ...p, fN: [p.fN[0], -ln], fF: [p.fF[0], -lf] }, false, 0.5);
};
const manWhere = (t: number): St => {
  const j = pulses(t, [385, 395, 405], 3, 6);
  // sweeping arm at the empty bucket (down-right), the far hand thrown out, palm up
  const p = P_POINT(t, -22 + 6 * Math.sin(t * 0.18), j * 0.8, 3);
  return st(M_FIGHT_X, pin({ ...p, hF: [44 + 10 * j, 30 - 10 * j], hN: [p.hN[0] * 0.9, p.hN[1]] }, M_FIGHT_X, false, SM, [M_FIGHT_X + 34, M_FIGHT_X - 30]), false, 0.55);
};
// 412-422 trudges to the bucket's left side, 422 turns his back to it (faces left), 426-440 sits down
const M_SIT_X = 418;
const manTrudge = travel(411, 422, M_FIGHT_X, M_SIT_X - 4, { ...G_TURNSTEP, L: 70, head: 30, lean: 12 }, false, SM, ease.inOut, 0.1);
const manTurnAway = (t: number): St => st(M_SIT_X, pin(P_IDLE(t, 0.9, 30, 12), M_SIT_X, true, SM, [M_SIT_X - 12, M_SIT_X + 16]), true, 0.2);
const manSquat = (t: number): St => st(M_SIT_X, pin(P_SQUAT(t), M_SIT_X, true, SM, [M_SIT_X - 26, M_SIT_X + 6]), true);
const manSit = (t: number): St => st(M_SIT_X, P_SIT(t, 0.9, sm(468, 500, t)), true);

const MAN: Ph[] = [
  [-999, manHook],
  [15, manLower, 3],
  [25, manTakeout, 6],
  [41, manHeadHands, 6],
  [60, manShrug, 6],
  [89, manRecoil, 5],
  [104, manPoint, 5],
  [138, manSlam, 2],
  [149, manRushOut(149, 163, M_SLAM_X), 4],
  [163, doorThrough(163), 2],
  [168, (t) => ({ ...doorThrough(163)(168), x: -300 })],
  [176, manBack2],
  [188, manPourOT(S3T), 3],
  [214, manDrop(M_POUR_X, M_POUR_FEET, 0.4), 2],
  [216, manRushOut(216, 226, M_POUR_X), 3],
  [226, doorThrough(226), 2],
  [231, (t) => ({ ...doorThrough(226)(231), x: -300 })],
  [233, manBack3],
  [244, manPourOT(S5T, [252, 264]), 3],
  [266, manDrop(M_POUR_X, M_POUR_FEET, 0.6), 2],
  [269, manStartle(M_POUR_X, M_POUR_FEET), 2],
  [277, manMore, 5],
  [286, manBig, 7],
  [324, manCheer, 3],
  [362, manDefend, 5],
  [380, manWhere, 4],
  [411, manTrudge, 4],
  [422, manTurnAway, 5],
  [427, manSquat, 7],
  [434, manSit, 8],
];

// ================================================================ WOMAN
const WX = HOME_X.woman;  // 428
const W_FEET: [number, number] = [WX + 22, WX - 20];
const W_BIG_X = 428;
const womanHook = (t: number): St => {
  const T = hookT(t), crouch = 1 - sm(-15, -9, t);
  const base = pin(P_LIFTBASE(t, 1.4, crouch, -10 + 4 * sm(-7, 14, t)), WX, false, SW, W_FEET);
  return st(WX, reachPose(base, WX, false, SW, gripW("salary", T, "fr2"), gripW("salary", T, "fr1")), false, 0.4 * (1 - sm(4, 14, t)));
};
const womanWatch = (t: number): St => st(WX, pin(P_IDLE(t, 1.1, 20, 6), WX, false, SW, W_FEET));
const womanGrab = (t: number): St => {
  const p = P_GRAB(t, 1.3), sw = Math.sin((t - 24) * 0.35) * 12;
  return st(WX - 6, pin({ ...p, lean: 34, hN: [p.hN[0] - 10 + sw, p.hN[1] - 6] }, WX - 6, true, SW, [WX - 40, WX + 16]), true, 0.2);
};
const womanReachUp = (t: number): St => st(WX, pin(P_REACH_UP(t, 1.8), WX, false, SW, [WX + 30, WX - 22]), false, 0.1);
const womanShrug = (t: number): St => st(WX, pin(P_PALMS(t, pulses(t, [68, 80], 4, 7), 1.2), WX, true, SW, [WX - 16, WX + 16]), true);
// she bends and jabs her finger AT the takeout hole (fingertip on the hole, below the plate), far hand on the hip
const TAKEOUT_HOLE: V = [469, 596];
const womanPoint = (t: number): St => {
  const j = pulses(t, [94, 104, 114], 3, 5), b = breath(t, 4, 0.3);
  const p: PoseX = { hip: [-24, -H + 14 + 4 * j + b], lean: 22 + 6 * j, head: 26 + 8 * j, hN: [0, 0], hF: [-20, 50], fN: [36, 0], fF: [-30, 0], elbow: 1 };
  const tip: V = [TAKEOUT_HOLE[0] - 12 - 10 * (1 - j), TAKEOUT_HOLE[1] - 6 - 8 * (1 - j)];
  return st(WX, setHands(pin(p, WX, false, SW, [WX + 30, WX - 28]), WX, false, SW, tip, null), false, 0.2);
};
const womanFold = (t: number): St => {
  const k = pulses(t, [111, 121, 131], 2, 6), fl = pulse(t, 144, 1, 6);
  const p = P_FOLD(t, 3, -2 - 8 * k + 16 * fl, -4 - 6 * k - 6 * fl);
  return st(WX + 2, pin(p, WX + 2, true, SW, [WX - 12, WX + 18]), true, 0.1);
};
/** payday: look up, arms up, catch (dip), lift into the tip, pour (IK to the sack) */
const W_POUR_X = 430;
const W_POUR_FEET: [number, number] = [W_POUR_X + 22, W_POUR_X - 22];
const womanPayday = (sackT: (t: number) => T, tc: number, proud?: [number, number]) => (t: number): St => {
  const pr = proud ? sm(proud[0], proud[0] + 4, t) * (1 - sm(proud[1] - 2, proud[1] + 3, t)) : 0;
  const dip = t >= tc && t < tc + 5 ? Math.sin(Math.PI * (t - tc) / 5) : 0;
  const base = pin({ ...P_LIFTBASE(t, 1.6, 0.2 + 1.1 * dip, t < tc ? -34 : -12 - 14 * pr), lean: 6 - 8 * pr }, W_POUR_X, false, SW, W_POUR_FEET);
  const T = t < tc ? sackT(tc) : sackT(t);
  return st(W_POUR_X, reachPose(base, W_POUR_X, false, SW, gripW("salary", T, "mid2"), gripW("salary", T, "mid1")), false, t < tc ? 0.1 : 0.5);
};
const womanDrop = (seed: number) => (t: number): St => st(W_POUR_X, pin({ ...P_IDLE(t, seed, 12, 4), hN: [34, AR - 34], hF: [-18, AR - 18] }, W_POUR_X, false, SW, W_POUR_FEET));
const womanLonely = (t: number): St => st(W_POUR_X, pin(P_FOLD(t, 2.6, 34, 8), W_POUR_X, false, SW, W_POUR_FEET), false, 0.1);
const womanStartle = (t: number): St => st(W_POUR_X + 4, pin({ ...P_STARTLE(t + 3), lean: -14 }, W_POUR_X + 4, false, SW, [W_POUR_X + 20, W_POUR_X - 30]), false, 0.2);
const womanWorry = (t: number): St => {
  const p = { ...P_SHOCK(t, 2), lean: 10, head: 18 };
  return st(W_POUR_X, pin(p, W_POUR_X, false, SW, W_POUR_FEET), false, 0.2);
};
const W_BIG_FEET: [number, number] = [W_BIG_X + 24, W_BIG_X - 26];
const womanBig = (t: number): St => {
  const T = bigT(t), catchK = t < 294 ? sm(286, 292, t) : 1;
  const sink = t >= 294 && t < 300 ? Math.sin(Math.PI * clamp((t - 294) / 5)) * (t < 299 ? 1 : 0) : 0;
  const tr = t >= 294 ? 1.4 + 1.6 * (1 - sm(302, 310, t)) : 0;
  const base = pin({ ...P_LIFTBASE(t, 1.9, 0.3 + 1.2 * sink, -22 + 10 * sm(300, 310, t)), hip: [-6 + trem(t, tr, 7), -H + 10 + 24 * sink + trem(t, tr, 8)] }, W_BIG_X, false, SW, W_BIG_FEET);
  if (t < 294) {
    const g1 = gripW("second", bigT(294), "fr2"), g2 = gripW("second", bigT(294), "fr1");
    const p = setHands({ ...base, head: -30 }, W_BIG_X, false, SW, g1, g2);
    const rest = setHands(base, W_BIG_X, false, SW, [W_BIG_X + 34, 600], [W_BIG_X + 16, 606]);
    return st(W_BIG_X, catchK >= 1 ? p : mixSt(st(W_BIG_X, rest), st(W_BIG_X, p), catchK, SW).pose, false, 0.4);
  }
  return st(W_BIG_X, reachPose(base, W_BIG_X, false, SW, gripW("second", T, "fr2"), gripW("second", T, "fr1"), 18), false, 1);
};
const womanCheer = (t: number): St => st(W_BIG_X, pin(cheerFreeze(t, W_BIG_X, SW, 1.5, 1), W_BIG_X, false, SW, [W_BIG_X + 14, W_BIG_X - 14]), false, 0.2);
const womanTwoJobs = (t: number): St => {
  const j = pulses(t, [368, 378, 388], 3, 5);
  const p = P_POINT(t, 12 + 4 * Math.sin(t * 0.22), j * 0.6, 5);
  return st(W_BIG_X, pin({ ...p, hip: [p.hip[0] - 8, p.hip[1]], hN: [p.hN[0] * 0.8, p.hN[1] * 0.8] }, W_BIG_X, true, SW, [W_BIG_X - 30, W_BIG_X + 26]), true, 0.55);
};
const W_SIT_X = 792;
const womanStorm = travel(403, 416, W_BIG_X, W_SIT_X, G_STORM, false, SW, (u) => (u < 0.2 ? 2.5 * u * u : u > 0.8 ? 1 - 2.5 * (1 - u) * (1 - u) : 0.1 + (u - 0.2) * 1.3333), 0.55,
  undefined, (u) => -0.5 * Math.sin(Math.PI * u));
const womanStop = (t: number): St => st(W_SIT_X, pin(P_IDLE(t, 2.2, 30, 12), W_SIT_X, false, SW, [W_SIT_X + 14, W_SIT_X - 16]), false, 0.3);
const womanSquat = (t: number): St => st(W_SIT_X, pin(P_SQUAT(t), W_SIT_X, false, SW, [W_SIT_X + 24, W_SIT_X - 8]));
const womanSit = (t: number): St => st(W_SIT_X, P_SIT(t, 2.2, sm(472, 505, t)));

const WOMAN: Ph[] = [
  [-999, womanHook],
  [14, womanWatch, 4],
  [24, womanGrab, 5],
  [38, womanReachUp, 6],
  [60, womanShrug, 6],
  [90, womanPoint, 4],
  [124, womanFold, 6],
  [171, womanPayday(S2T, 184), 6],
  [214, womanDrop(1.2), 2],
  [218, womanLonely, 8],
  [231, womanPayday(S4T, 242, [252, 264]), 6],
  [266, womanDrop(1.4), 2],
  [269, womanStartle, 2],
  [278, womanWorry, 6],
  [286, womanBig, 7],
  [324, womanCheer, 3],
  [362, womanTwoJobs, 5],
  [400, womanStorm, 3],
  [416, womanStop, 4],
  [422, womanSquat, 7],
  [430, womanSit, 8],
];

// ================================================================ output
const PH: Record<FigId, Ph[]> = { man: MAN, woman: WOMAN };
const lt = (t: number) => (t >= 645 ? t - 660 : loopT(t));
const stateAt = (id: FigId, t: number): St => play(lt(t), PH[id], SOF(id));
/** door fade: through the door (depth -> 1) the figure fades; offstage it is parked off the lane */
const opOf = (id: FigId, t: number) => {
  const tt = lt(t);
  if (id !== "man") return 1;
  const out = (a: number) => 1 - sm(a, a + 5, tt);
  if (tt >= 163 && tt < 176) return out(163);
  if (tt >= 176 && tt < 182) return sm(176, 180, tt);
  if (tt >= 226 && tt < 233) return out(226);
  if (tt >= 233 && tt < 239) return sm(233, 237, tt);
  return 1;
};
export const earnFigs = (t: number): Fig[] =>
  (["man", "woman"] as FigId[]).map((id, i) => {
    const s0 = stateAt(id, t), s1 = stateAt(id, t - 1.5);
    const f = finalize(id, s0, (s0.x - s1.x) / 1.5, id === "woman" ? 1 : 0);
    return { ...f, op: opOf(id, t) };
  });

/** sweat drops flicked off straining heads */
export const earnSweat = (t: number): Drop[] => {
  const out: Drop[] = [];
  const tt = lt(t);
  for (const id of ["man", "woman"] as FigId[]) {
    const seed = 300 + (id === "man" ? 0 : 50);
    for (let k = Math.floor((tt - 16) / 3); k <= Math.floor(tt / 3); k++) {
      const t0 = k * 3, age = tt - t0;
      if (age < 0 || age > 16) continue;
      const f0 = earnFigs(t0).find((f) => f.id === id)!;
      if (f0.op < 0.9 || f0.strain < 0.5 || hash(k * 7.3 + seed) > f0.strain * 0.75) continue;
      const j = figJoints(f0), d = f0.flip ? -1 : 1;
      const side = hash(k * 3.1 + seed) < 0.5 ? -1 : 1;
      const vx = side < 0 ? -d * (1.6 + 1.6 * hash(k + seed)) : d * (0.6 + hash(k * 1.7 + seed)), vy = -(2.4 + 2 * hash(k * 2.9 + seed));
      const x = j.head[0] + side * d * j.headR * 0.7 + vx * age, y = j.head[1] - j.headR * 0.55 + vy * age + 0.16 * age * age;
      out.push({ x, y, r: 4.2 + 2 * hash(k * 5.1 + seed), op: clamp(age / 2) * (1 - clamp((age - 9) / 7)), ang: Math.atan2(vy + 0.32 * age, vx) });
    }
  }
  return out;
};

// ================================================================ sacks on frame t
type SackDraw = { k: SackKind; T: T; key: string };
const handAt = (id: FigId, t: number, which: "n" | "f"): V => {
  const f = earnFigs(t).find((g) => g.id === id)!, j = figJoints(f);
  return which === "n" ? j.handN : j.handF;
};
// hook sack lowered 14-22 by the man's near hand (bot2 grip), swinging to hang mouth-down, dropped at 22
const hookLowT = (t: number): T => {
  const a = lerp(aHook(14), 96, ease.out(clamp((t - 14) / 7))) + Math.sin(clamp((t - 18) / 8) * Math.PI * 2) * 8 * (t > 18 ? 1 : 0);
  return anchored("salary", handAt("man", t, "n"), "bot1", a, 0);
};
const sacksAt = (t0: number): SackDraw[] => {
  const t = lt(t0), out: SackDraw[] = [];
  const add = (k: SackKind, T: T | null, key: string) => { if (T && (T.op ?? 1) > 0.01) out.push({ k, T, key }); };
  // S1 hook
  if (t >= -15 && t <= 14) add("salary", hookT(t), "s1");
  else if (t > 14 && t <= 22) add("salary", hookLowT(t), "s1");
  else if (t > 22 && t < 46) add("salary", fallT("salary", hookLowT(22), 22, [-1.2, 0.5], t, 30), "s1");
  // S2 month-2 salary (woman), S3 month-2 overtime (man)
  if (t >= 168 && t <= 214) add("salary", S2T(t), "s2");
  else if (t > 214 && t < 242) add("salary", fallT("salary", S2T(214), 214, [-2.5, -1], t, 224), "s2");
  if (t >= 176 && t < 188) add("overtime", { ...OTC2(t), op: opOf("man", t0) }, "s3");
  else if (t >= 188 && t <= 214) add("overtime", S3T(t), "s3");
  else if (t > 214 && t < 242) add("overtime", fallT("overtime", S3T(214), 214, [-3, -1], t, 224), "s3");
  // S4 / S5 month 3
  if (t >= 226 && t <= 266) add("salary", S4T(t), "s4");
  else if (t > 266 && t < 296) add("salary", fallT("salary", S4T(266), 266, [-2.5, -1], t, 278), "s4");
  if (t >= 233 && t < 244) add("overtime", { ...OTC3(t), op: opOf("man", t0) }, "s5");
  else if (t >= 244 && t <= 266) add("overtime", S5T(t), "s5");
  else if (t > 266 && t < 296) add("overtime", fallT("overtime", S5T(266), 266, [-3, -1], t, 278), "s5");
  // S6 the huge sack
  if (t >= 278 && t <= 324) add("second", bigT(t), "s6");
  else if (t > 324 && t < 362) add("second", fallT("second", bigPour(324), 324, [-11, -6], t, 338), "s6");
  // loop pre-roll handled by lt()
  return out;
};

// ---------------------------------------------------------------- drawing
const BURLAP = "#c39a5d", BURLAP_DK = "#8a6534", BURLAP_LT = "#dcbb83", ROPE = "#5a3b18", INKB = "#24170a", PATCH = "#efdcb0";
const P2 = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const SackSVG: React.FC<{ k: SackKind; T: T; id: string }> = ({ k, T, id }) => {
  const { L, fs, lines } = SG[k], w = We(k, T.f), hl = L / 2, hw = w / 2, nw = SG[k].W * 0.2;
  const bul = 6 + 10 * T.f, wr = 1 - T.f; // wrinkles when empty
  const body = `M${P2([-hl + 14, -hw])} Q${P2([0, -hw - bul])} ${P2([hl - 14, -hw * 0.86])} Q${P2([hl + 4, -hw * 0.5])} ${P2([hl + 8, -nw / 2])}`
    + ` L${P2([hl + 8, nw / 2])} Q${P2([hl + 4, hw * 0.5])} ${P2([hl - 14, hw * 0.86])} Q${P2([0, hw + bul])} ${P2([-hl + 14, hw])}`
    + ` Q${P2([-hl - 8, hw * 0.98])} ${P2([-hl - 6, 0])} Q${P2([-hl - 8, -hw * 0.98])} ${P2([-hl + 14, -hw])} Z`;
  const frill = (() => { const x0 = hl + 16, x1 = hl + 27, m = nw * 0.85; const pts: string[] = [`M${P2([x0, -nw / 2])}`]; const n = 5;
    for (let i = 0; i <= n; i++) { const y = -m + (2 * m * i) / n; pts.push(`L${P2([i % 2 ? x1 - 3 : x1, y])}`); } pts.push(`L${P2([x0, nw / 2])} Z`); return pts.join(" "); })();
  const flipText = Math.cos(T.a * D2R) < -0.05;
  const sy = w / SG[k].W;
  const lineH = fs * 1.05;
  return (
    <g transform={`translate(${T.x.toFixed(1)} ${T.y.toFixed(1)}) rotate(${T.a.toFixed(2)})`} opacity={T.op ?? 1}>
      <defs>
        <linearGradient id={`sk-${id}`} x1="0" y1={-hw} x2="0" y2={hw} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={BURLAP_LT} /><stop offset="0.55" stopColor={BURLAP} /><stop offset="1" stopColor={BURLAP_DK} />
        </linearGradient>
        <clipPath id={`skc-${id}`}><path d={body} /></clipPath>
      </defs>
      <path d={body} fill="#000" opacity={0.35} transform="translate(0 4)" />
      <path d={body} fill={`url(#sk-${id})`} stroke={INKB} strokeWidth={3} strokeLinejoin="round" />
      {/* weave + seams */}
      <g clipPath={`url(#skc-${id})`} stroke={BURLAP_DK} strokeOpacity={0.35} strokeWidth={1.4}>
        {Array.from({ length: Math.ceil(L / 11) + 2 }, (_, i) => -hl - 8 + i * 11).map((x) => <line key={`v${x}`} x1={x} y1={-hw - 20} x2={x + 3} y2={hw + 20} />)}
        {Array.from({ length: Math.ceil(w / 11) + 2 }, (_, i) => -hw - 8 + i * 11).map((y) => <line key={`h${y}`} x1={-hl - 10} y1={y} x2={hl + 10} y2={y + 2} />)}
        {wr > 0.3 && [0.25, 0.5, 0.72].map((q, i) => <path key={`w${i}`} d={`M${P2([-hl + L * q, -hw])} Q${P2([-hl + L * q + 10, 0])} ${P2([-hl + L * q - 6, hw])}`} stroke={INKB} strokeOpacity={0.4 * wr} strokeWidth={2} fill="none" />)}
      </g>
      {/* neck, tie, mouth */}
      <rect x={hl + 6} y={-nw / 2} width={12} height={nw} fill={BURLAP} stroke={INKB} strokeWidth={2.5} />
      <path d={frill} fill={BURLAP_LT} stroke={INKB} strokeWidth={2.5} strokeLinejoin="round" />
      <path d={`M${P2([hl + 11, -nw / 2 - 3])} L${P2([hl + 11, nw / 2 + 3])}`} stroke={ROPE} strokeWidth={6} strokeLinecap="round" />
      <path d={`M${P2([hl + 11, nw / 2 + 2])} q 6 10 -2 18`} stroke={ROPE} strokeWidth={4} fill="none" strokeLinecap="round" />
      {/* printed label */}
      <g transform={`scale(1 ${sy.toFixed(3)})${flipText ? " rotate(180)" : ""}`}>
        <rect x={-L * 0.4} y={-(lines.length * lineH) / 2 - 6} width={L * 0.8} height={lines.length * lineH + 10} rx={6} fill={PATCH} opacity={0.88} stroke={BURLAP_DK} strokeWidth={1.5} />
        {lines.map((s, i) => (
          <text key={i} x={0} y={-(lines.length * lineH) / 2 + lineH * (i + 0.8)} textAnchor="middle" fontFamily='"Arial Black", "Segoe UI", Arial, sans-serif' fontWeight={900} fontSize={fs} fill={INKB}
            textLength={Math.min(L * 0.74, s.length * fs * 0.66)} lengthAdjust="spacingAndGlyphs">{s}</text>
        ))}
      </g>
    </g>
  );
};

/** sacks in the figures' hands (lane-local), drawn AFTER the figures */
export const EarnHeld: React.FC<{ t: number }> = ({ t }) => (
  <g>{sacksAt(t).map((d) => <SackSVG key={d.key} id={`e${d.key}`} k={d.k} T={d.T} />)}</g>
);

// exported for the test composition / the integrator
export const EARN_CUES = {
  sackDrop: [22, 214, 266, 324], sackLand: [27, 219, 271, 330], fistSlam: 144, doorOut: [163, 226], doorIn: [176, 233],
  payday: [184, 242], bigCatch: 294, startle: 270, cheer: [328, 334], stormOff: [402, 416], sitMan: [420, 434], sitWoman: [422, 440], asleep: 470,
};
