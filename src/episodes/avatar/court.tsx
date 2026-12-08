// AVATAR. COURT agent. Everyone on the court: PLAYER 1 (white hero), PLAYER 2 (grey), the BOSS (huge dark-grey defender), the ball.
// Pure function of t. Draws on frames 0-30 (frozen: every pose + the ball exactly as at F_HIT) and 331-467.
// Bodies = rig phases (play/mixSt blends) with hand targets aimed at the ball (world px). The ball is one world path:
// P2 holds -> dribbles -> drives -> gathers -> leaps -> the BOSS swats it into his face (F_HIT) -> it bounces to P1 ->
// P1 dribbles up -> crossover (near -> far hand, low) -> spin -> jump shot -> arc -> swish (P1_SWISH) -> drops through the net.
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { FigG, FigureSD, ShadowSD, headOf } from "./figs";
import { Gait, H, Ph, PoseX, St, breath, finalize, fr, gait, mixSt, play, shOf, solveX } from "./rig";
import { BALL, BALL_R, COURT, F_HIT, FIG_S, FLOOR_Y, P1_SWISH, SPAWN } from "./tl";

const S = FIG_S, SB = FIG_S * 1.5, FY = FLOOR_Y, R = BALL_R;
const POP2 = 332, POP1 = 336; // spawn pop-ins (the WORLD agent draws the gold flash)

// ---------------------------------------------------------------- helpers
const sub2 = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
const add2 = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const lerp2 = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const toL = (w: V, x: number, flip: boolean, s: number): V => [(w[0] - x) / ((flip ? -1 : 1) * s), (w[1] - FY) / s];
const toW = (l: V, x: number, flip: boolean, s: number): V => [x + (flip ? -1 : 1) * s * l[0], FY + s * l[1]];
/** both hands to LOCAL points; elbow hints shoulder-relative */
const hands = (p: PoseX, qN: V, qF: V, eN?: V, eF?: V): PoseX => {
  const sh = shOf(p), r: PoseX = { ...p, hN: sub2(qN, sh), hF: sub2(qF, sh) };
  if (eN) r.eN = add2(sh, eN);
  if (eF) r.eF = add2(sh, eF);
  return r;
};
/** shoulder-relative point -> local point */
const shp = (p: PoseX, v: V): V => add2(shOf(p), v);
const pop = (t: number, t0: number) => (t < t0 ? 0 : t >= t0 + 8 ? 1 : ease.back(seg(t, t0, t0 + 8)));
/** a dribble: ball centre height cycles top -> floor -> top (sharp bounce at the floor, soft turn in the hand) */
const dribY = (t: number, t0: number, per: number, top: number) => {
  const ph = fr((t - t0) / per), sq = clamp(1 - Math.abs(ph - 0.5) / 0.07);
  return { y: FY - R - top * Math.abs(Math.cos(Math.PI * ph)) + R * 0.24 * sq, sq };
};
/** the dribbling palm: on top of the ball while it is high, waits at ~60% height while it is low */
const palm = (b: V, top: number): V => [b[0], Math.min(b[1] - R * 0.85, FY - R - top * 0.6 - R * 0.85)];

const G_DRIB: Gait = { L: 76, duty: 0.5, lift: 34, bob: 5, run: true, lean: 18, head: -4, arm: 26, bend: 70, drop: 22 };
const G_BOSS: Gait = { L: 84, duty: 0.62, lift: 24, bob: 4, lean: 10, head: -6, arm: 30, bend: 40, drop: 10 };

// ================================================================ X TRACKS (world root x)
const P2X0 = SPAWN.p2, P1X0 = SPAWN.p1, BX = COURT.bossX, P1_ATK = 2730;
const xP2 = (t: number) => {
  if (t < 360) return P2X0;
  if (t < 368) { const u = (t - 360) / 8; return P2X0 + 108 * (0.45 * u + 0.55 * u * u); }
  if (t < 370) return lerp(P2X0 + 108, P2X0 + 124, (t - 368) / 2);
  if (t < 378) return lerp(P2X0 + 124, P2X0 + 146, (t - 370) / 8);
  if (t < 386) return lerp(P2X0 + 146, P2X0 + 80, ease.out((t - 378) / 8));
  return lerp(P2X0 + 80, P2X0 + 40, ease.out(seg(t, 386, 400)));
};
const xP1 = (t: number) => {
  if (t < 402) return P1X0;
  if (t < 418) return lerp(P1X0, P1_ATK, ease.inOut(seg(t, 402, 418)));
  if (t < 426) return P1_ATK;
  if (t < 436) return lerp(P1_ATK, P1_ATK - 14, ease.inOut(seg(t, 426, 434)));
  if (t < 440) return lerp(P1_ATK - 14, P1_ATK + 16, ease.in(seg(t, 436, 440)));
  if (t < 450) return lerp(P1_ATK + 16, 3010, ease.inOut(seg(t, 440, 450)));
  if (t < 452) return lerp(3010, 3015, seg(t, 450, 452));
  if (t < 461) return lerp(3015, 3026, seg(t, 452, 461));
  return 3026;
};
const xB = (t: number) => {
  if (t < 362) return BX;
  if (t < 372) return lerp(BX, BX + 15, ease.inOut(seg(t, 362, 370)));
  if (t < 378) return lerp(BX + 15, BX + 8, seg(t, 372, 378));
  if (t < 402) return BX + 8;
  if (t < 418) return lerp(BX + 8, BX + 25, ease.inOut(seg(t, 402, 414)));
  if (t < 426) return lerp(BX + 25, BX + 5, ease.out(seg(t, 418, 425)));
  if (t < 440) return lerp(BX + 5, BX, ease.out(seg(t, 426, 436)));
  if (t < 447) return lerp(BX, BX + 12, ease.inOut(seg(t, 440, 447)));
  return lerp(BX + 12, BX - 50, ease.inOut(seg(t, 447, 456)));
};

// ================================================================ heights
/** P2's leap (local units) */
const L2 = (t: number) => (t < 370 ? 0 : t <= 378 ? P2_LEAP * Math.sin((Math.PI / 2) * ((t - 370) / 8)) : P2_LEAP);
const P2_LEAP = 80; // kept low so frame 0's face + ball sit below the GAME OVER word (screen y ~700-820 at CHIT)
/** P1's jump shot lift (local) */
const L1 = (t: number) => (t < 452 || t > 461 ? 0 : 118 * Math.sin((Math.PI * (t - 452)) / 9));
/** the boss's small block hop (local) */
const LB = (t: number) => (t < 372 || t > 386 ? 0 : 22 * Math.sin((Math.PI * (t - 372)) / 14));

// ================================================================ ball sockets (local to the holder)
const HOLD2: V = [42, -132];
const D2TOP = 66, D1TOP = 84, DLOW = 62;
/** the ball in P2's hands 368-376: dribble top -> chest -> overhead (moves with his leap) */
const p2BallL = (t: number): V => {
  const A: V = [58, -(R + D2TOP) / S];
  if (t < 370) return lerp2(A, [46, -250], ease.inOut(seg(t, 368, 370)));
  const k = ease.inOut(seg(t, 370, 376));
  return [lerp(46, 66, k), -lerp(250, 440, k) - L2(t)];
};
const HOLD1: V = [44, -150];

// ================================================================ P2 (grey), faces right
const P2_STANCE = (t: number): PoseX => { const b = breath(t, 1, 0.25); return { hip: [0, -H + 12 + b], lean: 10, head: -4, hN: [24, 100], hF: [8, 104], fN: [24, 0], fF: [-24, 0], elbow: 1 }; };
const P2_AIR = (t: number): PoseX => {
  const L = L2(t), u = seg(t, 370, 376);
  return { hip: [8, -H - L], lean: lerp(14, 4, u), head: -12, hN: [0, 0], hF: [0, 0], fN: [40, -L - 60], fF: [-16, -L - 8], kN: [78, -L - 150], kF: [14, -L - 100], elbow: 1 };
};
const p2AirHit = (): St => {
  const L = P2_LEAP, p: PoseX = { hip: [8, -H - L], lean: -16, head: -52, hN: [22, -134], hF: [-4, -136], fN: [48, -L - 70], fF: [-10, -L - 14], kN: [86, -L - 150], kF: [24, -L - 104], elbow: 1 };
  return { x: xP2(F_HIT), pose: { ...p, eN: shp(p, [40, -60]), eF: shp(p, [26, -70]) }, flip: false };
};
const P2_LIE = (t: number, bounce = 0): PoseX => {
  const p: PoseX = { hip: [0, -22 - bounce], lean: -88, head: -8, hN: [0, 0], hF: [0, 0], fN: [150, -bounce * 0.6], fF: [172, -4 - bounce], kN: [80, -64], kF: [96, -36], elbow: 1 };
  return hands(p, [-112, -8 - bounce * 0.4], [-150, -10], [10, -50], [-10, -50]);
};
/** near hand at his face, rubbing in small circles */
const rubAt = (p: PoseX, t: number, k: number): PoseX => {
  const j = solveX(p), a = t * 0.55, tgt: V = [j.head[0] + 30 + 5 * Math.cos(a), j.head[1] + 10 + 5 * Math.sin(a)];
  return { ...p, hN: lerp2(p.hN, sub2(tgt, j.sh), k), eN: add2(j.sh, [44, 60]) };
};
const P2_SIT = (t: number): PoseX => {
  const b = breath(t, 3, 0.3);
  const p: PoseX = { hip: [0, -26], lean: -2 + b, head: 26, hN: [0, 0], hF: [0, 0], fN: [118, 0], fF: [136, -2], kN: [64, -86], kF: [76, -74], elbow: 1 };
  return hands(p, [40, -110], [-46, -10], [40, 60], [-30, 30]);
};
const p2Ph: Ph[] = [
  [0, (t) => { const x = xP2(t), p = P2_STANCE(t), b = toL(ballXY(t), x, false, S); return { x, pose: hands(p, [b[0] - 2, b[1] - 14], [b[0] - 20, b[1] + 6], [20, 60], [10, 70]), flip: false }; }],
  [352, (t) => { const x = xP2(t), p = P2_STANCE(t), b = ballXY(t); return { x, pose: hands(p, toL(palm(b, D2TOP), x, false, S), shp(p, [44, 64]), [30, 50], [30, 40]), flip: false }; }, 3],
  [360, (t) => {
    const x = xP2(t), p = gait(Math.abs(x - P2X0) / (S * G_DRIB.L / G_DRIB.duty), G_DRIB), b = ballXY(t);
    return { x, pose: hands(p, toL(palm(b, D2TOP), x, false, S), shp(p, [40, 60]), [30, 50], [30, 40]), flip: false };
  }, 2],
  [368, (t) => {
    const x = xP2(t), b = p2BallL(t), p: PoseX = { hip: [10, -H + 30], lean: 22, head: -10, hN: [0, 0], hF: [0, 0], fN: [44, 0], fF: [-34, 0], elbow: 1 };
    return { x, pose: hands(p, [b[0] - 4, b[1] + 16], [b[0] - 18, b[1] + 4], [30, 60], [20, 60]), flip: false };
  }, 2],
  [370, (t) => {
    const x = xP2(t), b = p2BallL(Math.min(t, 376)), p = P2_AIR(Math.min(t, 376));
    return { x, pose: hands(p, [b[0] - 6, b[1] + 14], [b[0] - 18, b[1] + 4], [40, -40], [30, -40]), flip: false };
  }, 2],
  [376, () => p2AirHit(), 2],
  // knocked out of the air: rotates back and falls flat (gravity: ease.in)
  [F_HIT, (t) => { const x = xP2(t), lie: St = { x, pose: P2_LIE(t), flip: false }; const a = { ...p2AirHit(), x }; return mixSt(a, lie, ease.in(seg(t, F_HIT, 386)), S); }],
  [386, (t) => ({ x: xP2(t), pose: P2_LIE(t, 14 * Math.max(0, Math.sin((Math.PI * (t - 386)) / 6)) * (t < 392 ? 1 : 0)), flip: false })],
  [402, (t) => ({ x: xP2(t), pose: rubAt(P2_LIE(t), t, ease.inOut(seg(t, 402, 408))), flip: false })],
  [414, (t) => ({ x: xP2(t), pose: rubAt(P2_SIT(t), t, 1), flip: false }), 12],
];
const p2Fig = (t: number): FigG => {
  const st = play(t, p2Ph, S), f = finalize("man", st, 0, 1);
  return { ...f, s: f.s * pop(t, POP2), op: t < POP2 ? 0 : 1 };
};

// ================================================================ P1 (white hero), faces right
const P1_READY = (t: number): PoseX => { const b = breath(t, 2, 0.22); return { hip: [0, -H + 10 + b], lean: 7 + b * 0.5, head: -2, hN: [22, 104], hF: [6, 108], fN: [26, 0], fF: [-22, 0], elbow: 1 }; };
const C1 = (): V => toW(HOLD1, xP1(399), false, S);
const p1Hold = (t: number, p: PoseX, x: number, flip = false): PoseX => {
  const b = toL(ballXY(t), x, flip, S);
  return hands(p, [b[0] - 4, b[1] - 14], [b[0] - 18, b[1] + 8], [30, 50], [20, 60]);
};
const P1_LOW = (t: number, back = 0): PoseX => { const b = breath(t, 5, 0.4); return { hip: [-back, -H + 32 + b], lean: 21 - back * 0.3, head: -6, hN: [0, 0], hF: [0, 0], fN: [40, 0], fF: [-38, 0], elbow: 1 }; };
/** the jump-shot body: legs hang under the hip, eyes up at the rim */
const P1_JUMP = (t: number): PoseX => { const L = L1(t); return { hip: [2, -H + 4 - L], lean: 3, head: -18, hN: [0, 0], hF: [0, 0], fN: [10, -L - 34], fF: [-14, -L - 22], kN: [46, -L - 100], kF: [30, -L - 104], elbow: 1 }; };
const p1Ph: Ph[] = [
  [0, (t) => ({ x: xP1(t), pose: P1_READY(t), flip: false })],
  // flinches at the hit
  [F_HIT, (t) => ({ x: xP1(t), pose: { hip: [-10, -H + 14], lean: -10, head: -18, hN: [44, 14], hF: [30, 4], eN: shp(P1_READY(t), [24, 60]), eF: shp(P1_READY(t), [14, 60]), fN: [22, 0], fF: [-34, 0], elbow: 1 }, flip: false }), 3],
  [388, (t) => ({ x: xP1(t), pose: P1_READY(t), flip: false }), 6],
  // reaches for the rebound, catches at 399
  [394, (t) => { const x = xP1(t), p = P1_LOW(t), c = toL(C1(), x, false, S); return { x, pose: hands(p, [c[0] - 4, c[1] - 14], [c[0] - 18, c[1] + 8], [30, 50], [20, 60]), flip: false }; }, 5],
  [399, (t) => { const x = xP1(t); return { x, pose: p1Hold(t, P1_LOW(t), x), flip: false }; }, 1],
  // dribbles up to the boss
  [402, (t) => {
    const x = xP1(t), p = gait(Math.abs(x - P1X0) / (S * G_DRIB.L / G_DRIB.duty), G_DRIB), b = ballXY(t);
    return { x, pose: hands(p, toL(palm(b, D1TOP), x, false, S), shp(p, [44, 58]), [30, 50], [30, 40]), flip: false };
  }, 3],
  [418, (t) => { const x = xP1(t), p = P1_LOW(t), b = ballXY(t); return { x, pose: hands(p, toL(palm(b, DLOW), x, false, S), shp(p, [62, 44]), [30, 50], [30, 30]), flip: false }; }, 3],
  // crossover: the near hand pushes the ball low across, the far hand takes it (the body sways back off the boss's reach)
  [426, (t) => {
    const x = xP1(t), p = P1_LOW(t, 8 * Math.sin(Math.PI * seg(t, 426, 438))), b = ballXY(t);
    const own = toL(palm(b, DLOW), x, false, S);
    const qN = t < 429 ? own : lerp2(own, shp(p, [50, 50]), ease.inOut(seg(t, 429, 432)));
    const qF = t >= 431 ? own : lerp2(shp(p, [18, 84]), own, ease.inOut(seg(t, 428, 431)));
    return { x, pose: hands(p, qN, qF, [30, 50], [24, 50]), flip: false };
  }, 2],
  [436, (t) => {
    const x = xP1(t), p: PoseX = { hip: [10, -H + 30], lean: 28, head: -6, hN: [0, 0], hF: [0, 0], fN: [52, 0], fF: [-34, 0], elbow: 1 }, b = ballXY(t);
    return { x, pose: hands(p, shp(p, [52, 48]), toL(palm(b, DLOW), x, false, S), [30, 40], [24, 50]), flip: false };
  }, 2],
  // the spin: a full turn past the boss, the ball tucked at the chest
  [440, (t) => { const x = xP1(t), p: PoseX = { hip: [0, -H + 30], lean: 22, head: 2, hN: [0, 0], hF: [0, 0], fN: [24, 0], fF: [-44, -34], kF: [-10, -90], elbow: 1 }; return { x, pose: p1Hold(t, p, x, true), flip: true }; }, 4],
  [445, (t) => { const x = xP1(t), p: PoseX = { hip: [0, -H + 28], lean: 20, head: -4, hN: [0, 0], hF: [0, 0], fN: [36, -30], fF: [-30, 0], kN: [60, -90], elbow: 1 }; return { x, pose: p1Hold(t, p, x), flip: false }; }, 4],
  // gather, rise, set, release
  [450, (t) => { const x = xP1(t), p: PoseX = { hip: [0, -H + 46], lean: 14, head: -16, hN: [0, 0], hF: [0, 0], fN: [30, 0], fF: [-24, 0], elbow: 1 }; return { x, pose: p1Hold(t, p, x), flip: false }; }, 2],
  [452, (t) => { const x = xP1(t), p = P1_JUMP(t), b = toL(ballXY(t), x, false, S); return { x, pose: hands(p, [b[0] - 6, b[1] + 18], [b[0] - 20, b[1] + 4], [44, -40], [20, -30]), flip: false }; }, 2],
  [454.5, (t) => { const x = xP1(t), p = P1_JUMP(t); return { x, pose: hands(p, shp(p, [92, -100]), shp(p, [44, -96]), [50, -50], [20, -60]), flip: false }; }, 1.5],
  [461, (t) => { const x = xP1(t), p: PoseX = { hip: [0, -H + 28], lean: 6, head: -16, hN: [0, 0], hF: [0, 0], fN: [22, 0], fF: [-20, 0], elbow: 1 }; return { x, pose: hands(p, shp(p, [88, -96]), shp(p, [34, -50]), [50, -50], [40, 20]), flip: false }; }, 2],
  // the fist pump: near fist pulled down hard to the hip, near knee up
  [P1_SWISH + 1, (t) => {
    const x = xP1(t), p: PoseX = { hip: [0, -H + 16], lean: 16, head: 10, hN: [0, 0], hF: [0, 0], fN: [34, -48], fF: [-16, 0], kN: [74, -120], elbow: 1 };
    return { x, pose: hands(p, shp(p, [40, 36]), shp(p, [-10, 100]), [-24, 70], [0, 60]), flip: false };
  }, 2.5],
];
const p1Fig = (t: number): FigG => {
  const st = play(t, p1Ph, S), f = finalize("man", st, 0, 3);
  return { ...f, s: f.s * pop(t, POP1), op: t < POP1 ? 0 : 1 };
};

// ================================================================ THE BOSS (dark grey, 1.5x, broad), faces left
const B_GUARD = (t: number): PoseX => {
  const b = breath(t, 7, 0.2), p: PoseX = { hip: [0, -H + 30 + b * 1.5], lean: 16 + b, head: -8, hN: [84, -96], hF: [96, 30], fN: [50, 0], fF: [-52, 0], elbow: 1 };
  return { ...p, eN: shp(p, [60, -70]), eF: shp(p, [50, 50]) };
};
const bHand = (p: PoseX, x: number, flip: boolean, w: V, far: V, eN: V, eF: V): St => ({ x, pose: hands(p, toL(w, x, flip, SB), shp(p, far), eN, eF), flip });
let HIT_CACHE: V | null = null;
/** where the ball smashes into P2's face at F_HIT (world) */
const hitPt = (): V => {
  if (HIT_CACHE) return HIT_CACHE;
  const h = headOf(p2Fig(F_HIT));
  HIT_CACHE = [h.x + h.r + R * 0.7, h.y + 2];
  return HIT_CACHE;
};
const bossPh: Ph[] = [
  [0, (t) => {
    const x = t < 340 ? 3330 : lerp(3330, BX, ease.out(seg(t, 340, 358))), p = gait(Math.abs(x - 3330) / (SB * G_BOSS.L / G_BOSS.duty), G_BOSS);
    return { x, pose: p, flip: true };
  }],
  [355, (t) => ({ x: xB(t), pose: B_GUARD(t), flip: true }), 6],
  // the block: hops, the near hand comes over the ball (contact 376) and slams it down into P2's face (F_HIT)
  [372, (t) => {
    const x = xB(t), L = LB(t), p: PoseX = { hip: [6, -H + 22 - L], lean: 28, head: -14, hN: [0, 0], hF: [0, 0], fN: [52, -L], fF: [-46, -L], elbow: 1 };
    return bHand(p, x, true, add2(toW(p2BallL(376), xP2(376), false, S), [14, -22]), [-50, 70], [56, -70], [-20, 60]);
  }, 4],
  [376, (t) => {
    const x = xB(t), L = LB(t), p: PoseX = { hip: [8, -H + 24 - L], lean: 30, head: -8, hN: [0, 0], hF: [0, 0], fN: [56, -L], fF: [-46, -L], elbow: 1 };
    return bHand(p, x, true, add2(hitPt(), [18, -18]), [-60, 64], [60, -50], [-20, 60]);
  }, 2],
  [F_HIT, (t) => { const L = LB(t), p: PoseX = { hip: [10, -H + 38 - L], lean: 38, head: -4, hN: [96, 76], hF: [-40, 80], fN: [56, -L], fF: [-46, -L], elbow: 1 }; return { x: xB(t), pose: p, flip: true }; }, 6],
  // stands tall over him
  [386, (t) => { const b = breath(t, 9, 0.2); return { x: xB(t), pose: { hip: [0, -H + 2 + b], lean: -6, head: -16, hN: [30, 100], hF: [-14, 104], fN: [36, 0], fF: [-40, 0], elbow: 1 }, flip: true }; }, 8],
  [402, (t) => ({ x: xB(t), pose: B_GUARD(t), flip: true }), 10],
  // lunges at P1's ball ...
  [418, (t) => {
    const x = xB(t), p: PoseX = { hip: [30, -H + 44], lean: 26, head: -6, hN: [0, 0], hF: [0, 0], fN: [84, 0], fF: [-46, 0], elbow: 1 };
    return bHand(p, x, true, [P1_ATK + S * 64, FY - 108], [-50, 60], [40, 60], [-20, 60]);
  }, 6],
  // ... swipes where the ball was: it is gone (crossover)
  [425, (t) => {
    const x = xB(t), p: PoseX = { hip: [38, -H + 54], lean: 36, head: 2, hN: [0, 0], hF: [0, 0], fN: [90, 0], fF: [-42, 0], elbow: 1 };
    return bHand(p, x, true, [P1_ATK + 6, FY - 56], [-30, 90], [40, 60], [-10, 60]);
  }, 7],
  // P1 spins past: he turns to follow, legs crossed, loses his balance ...
  [439, (t) => ({ x: xB(t), pose: { hip: [14, -H + 26], lean: -20, head: -24, hN: [-40, -100], hF: [60, -96], fN: [34, -40], fF: [-40, 0], kN: [70, -120], elbow: 1 }, flip: true }), 7],
  // ... and falls on his backside (defeated)
  [447, (t) => {
    const p: PoseX = { hip: [10, -28], lean: -30, head: 12, hN: [0, 0], hF: [0, 0], fN: [92, 0], fF: [112, -4], kN: [52, -100], kF: [66, -86], elbow: 1 };
    return { x: xB(t), pose: hands(p, [-66, -8], [-46, -8], [-20, -40], [-10, -40]), flip: true };
  }, 9],
  [458, (t) => {
    const b = breath(t, 4, 0.3), p: PoseX = { hip: [10, -26], lean: -24 + b, head: 34, hN: [0, 0], hF: [0, 0], fN: [92, 0], fF: [112, -4], kN: [52, -100], kF: [66, -86], elbow: 1 };
    return { x: xB(t), pose: hands(p, [-66, -8], [-46, -8], [-20, -40], [-10, -40]), flip: true };
  }, 6],
];
const bossFig = (t: number): FigG => {
  const st = play(t, bossPh, SB), f = finalize("man", st, 0, 0);
  return { ...f, s: SB, bulk: 1, op: 1 };
};

// ================================================================ THE BALL (one world path)
type Ball = { x: number; y: number; rot: number; sq: number; sqA: number };
const ballAt = (t: number): Ball => {
  const rot = t * 0.21;
  const B = (w: V, sq = 0, sqA = 90): Ball => ({ x: w[0], y: w[1], rot, sq, sqA });
  if (t < 352) return B(toW(HOLD2, xP2(t), false, S));
  if (t < 368) { const x = xP2(t), d = dribY(t, 352, 8, D2TOP); return B([x + S * 58, d.y], d.sq); }
  if (t < 376) return B(toW(p2BallL(t), xP2(t), false, S));
  const hp = hitPt();
  if (t < F_HIT) { const a = toW(p2BallL(376), xP2(376), false, S), k = ease.in(seg(t, 376, F_HIT)); return B(lerp2(a, hp, k), 0.5 * k, 0); }
  if (t < 384) {
    // off his face: pops up a little, drops to the floor
    const u = (t - F_HIT) / 6, y = hp[1] - 60 * u + (FY - R - hp[1] + 60) * u * u;
    return B([lerp(hp[0], hp[0] - 70, u), y], t < F_HIT + 1.5 ? 0.9 * (1 - (t - F_HIT) / 1.5) : 0, 0);
  }
  const x1 = hp[0] - 70, x2 = 2540, c = C1();
  if (t < 393) { const u = (t - 384) / 9, q = clamp(1 - u / 0.08); return B([lerp(x1, x2, u), FY - R - 480 * u * (1 - u) + R * 0.24 * q], q); }
  if (t < 399) { const u = (t - 393) / 6; return B([lerp(x2, c[0], u), lerp(FY - R, c[1], 1 - (1 - u) * (1 - u))], clamp(1 - u / 0.12)); }
  if (t < 402) return B(toW(HOLD1, xP1(t), false, S));
  if (t < 418) { const d = dribY(t, 402, 8, D1TOP); return B([xP1(t) + S * 58, d.y], d.sq); }
  if (t < 426) { const d = dribY(t, 418, 8, DLOW); return B([xP1(t) + S * lerp(58, 62, seg(t, 418, 422)), d.y], d.sq); }
  if (t < 434) { const d = dribY(t, 426, 8, DLOW), lx = t < 430 ? lerp(62, 16, seg(t, 426, 430)) : lerp(16, -4, seg(t, 430, 434)); return B([xP1(t) + S * lx, d.y], d.sq); }
  if (t < 440) { const d = dribY(t, 434, 6, DLOW); return B([xP1(t) + S * lerp(-4, 34, seg(t, 434, 440)), d.y], d.sq); }
  if (t < 450) { const u = seg(t, 440, 450); return B([xP1(t) + S * 34 * Math.cos(2 * Math.PI * u), FY - S * lerp(150, 232, Math.min(1, u * 3))]); }
  if (t < 452) return B(toW([34, -232], xP1(t), false, S));
  if (t < 454.5) { const k = ease.inOut(seg(t, 452, 454.5)); return B(toW([lerp(34, 46, k), -lerp(232, 400, k) - L1(t)], xP1(t), false, S)); }
  const r0 = toW([52, -432 - L1(455.5)], xP1(455.5), false, S), rim: V = [COURT.rim.x, COURT.rim.y - 12];
  const spin = (tt: number) => 455.5 * 0.21 - (tt - 455.5) * 0.5;
  if (t < 455.5) return B(lerp2(toW([46, -400 - L1(454.5)], xP1(454.5), false, S), r0, seg(t, 454.5, 455.5)));
  if (t < P1_SWISH) {
    const u = seg(t, 455.5, P1_SWISH), apex = 160;
    return { x: lerp(r0[0], rim[0], u), y: lerp(r0[1], rim[1], u) - 4 * apex * u * (1 - u), rot: spin(t), sq: 0, sqA: 90 };
  }
  const k = t - P1_SWISH;
  return { x: rim[0] + k * 0.6, y: rim[1] + 20 * k + 1.6 * k * k, rot: spin(t), sq: 0, sqA: 90 };
};
const ballXY = (t: number): V => { const b = ballAt(t); return [b.x, b.y]; };

// ================================================================ drawing
const hx = (c: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as [number, number, number];
const lumM = (c: [number, number, number], gain: number) =>
  [0, 1, 2].map((i) => `${(c[i] * 0.3 * gain).toFixed(3)} ${(c[i] * 0.59 * gain).toFixed(3)} ${(c[i] * 0.11 * gain).toFixed(3)} 0 0`).join(" ") + " 0 0 0 1 0";
const BALL_LT = "#ffb27a", BALL_DK = "#8a3a12", SEAM = "#2a1308";
const CourtDefs: React.FC = () => (
  <defs>
    <filter id="avc-grey" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
      <feColorMatrix type="matrix" values={lumM(hx("#9ca1aa"), 1.0)} />
    </filter>
    <filter id="avc-boss" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
      <feColorMatrix type="matrix" values={lumM(hx("#6e737c"), 1.0)} />
    </filter>
    <radialGradient id="avc-ball" cx="0.36" cy="0.32" r="0.75">
      <stop offset="0" stopColor={BALL_LT} />
      <stop offset="0.5" stopColor={BALL} />
      <stop offset="1" stopColor={BALL_DK} />
    </radialGradient>
  </defs>
);
const BallG: React.FC<{ b: Ball; op: number }> = ({ b, op }) => {
  const sx = 1 - 0.24 * b.sq, sy = 1 + 0.16 * b.sq, hgt = FY - R - b.y, so = 0.5 * clamp(1 - hgt / 260);
  return (
    <g opacity={op}>
      {so > 0.02 && <ellipse cx={b.x} cy={FY + 2} rx={R * (1.1 - 0.4 * clamp(hgt / 260))} ry={5} fill="#000" opacity={so} filter="url(#sdf-shadow)" />}
      <g transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.sqA}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) rotate(${-b.sqA})`}>
        <circle r={R} fill="url(#avc-ball)" />
        <g transform={`rotate(${((b.rot * 180) / Math.PI).toFixed(1)})`} fill="none" stroke={SEAM} strokeWidth={2} strokeLinecap="round" opacity={0.85}>
          <path d={`M${-R} 0 L${R} 0 M0 ${-R} L0 ${R}`} />
          <path d={`M${(-R * 0.7).toFixed(1)} ${(-R * 0.71).toFixed(1)} Q${(-R * 0.22).toFixed(1)} 0 ${(-R * 0.7).toFixed(1)} ${(R * 0.71).toFixed(1)}`} />
          <path d={`M${(R * 0.7).toFixed(1)} ${(-R * 0.71).toFixed(1)} Q${(R * 0.22).toFixed(1)} 0 ${(R * 0.7).toFixed(1)} ${(R * 0.71).toFixed(1)}`} />
        </g>
        <circle r={R - 0.8} fill="none" stroke={SEAM} strokeWidth={1.6} opacity={0.6} />
        <ellipse cx={-R * 0.36} cy={-R * 0.42} rx={R * 0.26} ry={R * 0.14} fill="#fff1e2" opacity={0.45} transform={`rotate(-35 ${(-R * 0.36).toFixed(1)} ${(-R * 0.42).toFixed(1)})`} />
      </g>
    </g>
  );
};
const Grey: React.FC<{ f: FigG; filter: string }> = ({ f, filter }) => (f.op <= 0 || f.s <= 0.001 ? null : (
  <g opacity={f.op}>
    <ShadowSD f={f} />
    <g filter={`url(#${filter})`}><FigureSD f={f} /></g>
  </g>
));
/** court time: frames 0-30 are frozen at F_HIT; 331-467 live; otherwise not drawn */
const courtT = (t: number): number | null => (t >= 0 && t < 31 ? F_HIT : t >= 331 && t < 486 ? Math.min(t, 467) : null);

/** everyone on the court (P1, P2, the BOSS, the ball): frames 0-30 (frozen = F_HIT) and 331-467 */
export const CourtCast: React.FC<{ t: number }> = ({ t }) => {
  const tt = courtT(t);
  if (tt === null) return null;
  const boss = bossFig(tt), p2 = p2Fig(tt), p1 = p1Fig(tt), ball = ballAt(tt);
  return (
    <g>
      <CourtDefs />
      <Grey f={p2} filter="avc-grey" />
      <Grey f={boss} filter="avc-boss" />
      {p1.op > 0 && p1.s > 0.001 && <g><ShadowSD f={p1} /><FigureSD f={p1} /></g>}
      <BallG b={ball} op={p2.op} />
    </g>
  );
};
/** heads (world) for the HUD while on the court; null when not visible */
export const courtHeads = (t: number): { p1: { x: number; y: number; r: number } | null; p2: { x: number; y: number; r: number } | null; boss: { x: number; y: number; r: number } | null } => {
  const tt = courtT(t);
  if (tt === null) return { p1: null, p2: null, boss: null };
  const p1 = p1Fig(tt), p2 = p2Fig(tt), boss = bossFig(tt);
  return {
    p1: p1.op > 0 && p1.s > 0.05 ? headOf(p1) : null,
    p2: p2.op > 0 && p2.s > 0.05 ? headOf(p2) : null,
    boss: boss.x < 3250 ? headOf(boss) : null,
  };
};
