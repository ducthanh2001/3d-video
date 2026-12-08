// TIMEMONEY Dad. OWNED BY THE DAD agent.
// Built as three layers, all pure functions of t:
//   1. LEGS: a hip-x track + an explicit FOOTSTEP plan (each foot is planted in world px or on a lifted arc between plants),
//      so feet never slide, steps lift, the step over the ball is high and the stairs are real step-downs.
//   2. UPPER: keyed upper-body poses (lean, head, hands, hip drop/shift, optional feet/knees for kneeling/sitting), blended.
//   3. AGE: tl.oldAt(t) bends the back, drops the head and bends the knees more every year.
// The contract (tl.ts) drives the work cycle: PICKS / THROW_LAND / PILE_SLOTS / SUPPLY / B beats.
import React from "react";
import { V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { BONE, armAt } from "../../kit/hero";
import { Fig, FigJ, H, PoseX, breath, figJoints, finalize, fl, trem } from "./rig";
import { B, BALL_REST, FIG_S, OFFER_X, PICKS, PILE_SLOTS, PILE_START, SUPPLY, THROW_LAND, groundY, oldAt, u } from "./tl";
import { BAG_S, MoneyBag } from "./props";

const S = FIG_S;
type Ease = (x: number) => number;
const E_IN: Ease = (x) => Math.pow(clamp(x), 1.5), E_OUT = ease.out, E_IO = ease.inOut, E_LIN: Ease = (x) => clamp(x);

// ---------------------------------------------------------------- upper-body poses
type Ctx = { t: number; x: number; dir: number; g0: number; fN: V; fF: V; o: number };
/** hN/hF: shoulder-relative (or ROOT-local when root = true); grip = bag bottom below the bag anchor (px); bagW: 0 = anchor at
 *  the middle of the hands, 1 = at the far hand; old = how much tl.oldAt bends this pose (default 1) */
type U = {
  lean: number; head: number; dx: number; dy: number; hN: V; hF: V; root?: boolean; elbow?: number; grip?: number; bagW?: number;
  old?: number; strain?: number; fN?: V; fF?: V; kN?: V; kF?: V;
};
type UFn = (c: Ctx) => U;
const shoulderOf = (dx: number, dy: number, lean: number): V => {
  const a = (lean * Math.PI) / 180;
  return [dx + Math.sin(a) * BONE.torso, -H + dy - Math.cos(a) * BONE.torso];
};
/** world point -> root-local (for hand targets on real objects) */
const toLocal = (c: Ctx, wx: number, wy: number): V => [(wx - c.x) / (c.dir * S), (wy - c.g0) / S];

const U_STAND: UFn = (c) => { const b = breath(c.t, 1); return { lean: 2 + b * 0.7, head: 2, dx: 0, dy: 0, hN: [8 + b * 1.5, 134], hF: [-6 - b, 134] }; };
const U_WALK: UFn = (c) => {
  const sF = clamp(c.fF[0] / 46, -1.2, 1.2), sN = clamp(c.fN[0] / 46, -1.2, 1.2);
  return { lean: 7, head: 0, dx: 0, dy: 0, hN: armAt(24 * sF + 4, 22 + 12 * Math.max(0, sF)), hF: armAt(24 * sN + 4, 22 + 12 * Math.max(0, sN)) };
};
/** bent at the knees, both hands on the neck of the supply bag (x gx) */
const U_REACH = (gx: number, stiff = 0): UFn => (c) => {
  const g = toLocal(c, gx, SUPPLY.y - 66 * BAG_S);
  return { lean: 38 + 14 * stiff, head: 8, dx: -12, dy: 56 - 16 * stiff, hN: [g[0] - 3, g[1]], hF: [g[0] + 5, g[1] - 2], root: true, grip: 66 * BAG_S, old: 0.35, strain: 0.5 };
};
/** the bag hugged centred on the chest (the moment of the turn: symmetric, so the flip doesn't jump) */
const U_CENTRE = (back = 0): UFn => () => ({ lean: -3 - back, head: 0, dx: 0, dy: 8, hN: [16, 46], hF: [20, 42], grip: 34, strain: 0.7 });
const U_CHEST: UFn = (c) => ({ lean: -5, head: -2, dx: 0, dy: 6 + Math.abs(Math.sin(c.t * 0.9)) * 2, hN: [40, 48], hF: [46, 42], grip: 34, strain: 0.6 });
const U_OVER: UFn = () => ({ lean: -15, head: -12, dx: -4, dy: 16, hN: [-18, -128], hF: [-8, -132], grip: 30, strain: 0.9 });
const U_RELEASE: UFn = () => ({ lean: 18, head: -10, dx: 6, dy: 4, hN: [104, -92], hF: [110, -84], grip: 30, strain: 0.8 });
const U_FOLLOW: UFn = () => ({ lean: 22, head: 6, dx: 6, dy: 14, hN: [62, 96], hF: [54, 102] });
/** an over-the-shoulder back-hand flick ("go away") toward the girl behind him, above her head, without turning the head */
const U_FLICK = (t0: number): UFn => (c) => {
  const k = clamp((c.t - t0) / 11), bump = Math.sin(Math.PI * k), snap = Math.sin(Math.PI * clamp((c.t - t0 - 3) / 4));
  const b = breath(c.t, 2);
  return { lean: 8 + b, head: 4, dx: 2, dy: 6, hN: armAt(10 - 30 * bump, 150 + 70 * bump + 14 * Math.max(0, snap)), hF: [28, 112] };
};
/** dusting the hands off in front of the belly, looking at the pile (his work) */
const U_DUST: UFn = (c) => {
  const r = Math.sin(c.t * 1.3) * 7;
  return { lean: 6, head: 6, dx: 0, dy: 4, hN: [36 + r, 70], hF: [40 - r, 66], elbow: 1 };
};
// ---- the last throw (old): a two-armed swing from between the knees UP onto the top
const U_SWING_LOW: UFn = (c) => {
  const g = toLocal(c, c.x + c.dir * 30 * S, c.g0 - 58 * S);
  return { lean: 36, head: 10, dx: -10, dy: 48, hN: g, hF: [g[0] + 6, g[1] - 3], root: true, grip: 32, old: 0.3, strain: 1 };
};
const U_HEAVE_UP: UFn = () => ({ lean: -14, head: -28, dx: 4, dy: -2, hN: [82, -112], hF: [88, -104], grip: 32, old: 0.4, strain: 1 });
const U_UP_HOLD: UFn = () => ({ lean: -8, head: -24, dx: 2, dy: 6, hN: [64, -96], hF: [56, -92], old: 0.5, strain: 0.6 });
// ---- the win: an old back straightening
const HAND_ON_BACK: V = [-36, 110];
const U_BACKHAND: UFn = (c) => { const b = breath(c.t, 3, 0.22); return { lean: 10 + b, head: 4, dx: 0, dy: 6, hN: HAND_ON_BACK, hF: [6, 132], old: 0.8 }; };
const U_WIPE = (t0: number): UFn => (c) => {
  const k = E_IO((c.t - t0) / 9);
  return { lean: 6, head: 6 - 6 * k, dx: 0, dy: 4, hN: lerpV([44, -36], [-4, -58], k), hF: [6, 132], old: 0.8 };
};
const U_PROUD: UFn = (c) => { const b = breath(c.t, 4, 0.2); return { lean: -6 + b, head: -16, dx: 0, dy: 0, hN: HAND_ON_BACK, hF: [6, 132], old: 0.6 }; };
const BALL_HAND: V = [BALL_REST[0], BALL_REST[1] - 41]; // the hand grips the ball from above (ball centre = hand + 20)
/** stiff bend to the ball: far hand braced on the knee, near hand down to the ball */
const U_PICKBALL: UFn = (c) => {
  const g = toLocal(c, BALL_HAND[0], BALL_HAND[1]);
  return { lean: 50, head: 18, dx: -28, dy: H - 84, hN: g, hF: [34, -92], root: true, old: 0, strain: 0.6 };
};
const U_BALLUP: UFn = (c) => { const b = breath(c.t, 5, 0.2); return { lean: -4 + b, head: -12, dx: 0, dy: 2, hN: [52, 26 + b * 2], hF: [8, 132], old: 0.6 }; };
const U_WALK_BALL: UFn = (c) => { const w = U_WALK(c); return { ...w, lean: 2, head: -8, hN: [50, 34 + Math.abs(Math.sin(c.t * 0.45)) * 3], old: 0.6 }; };
const U_STARTLE: UFn = (c) => ({ lean: -20 + trem(c.t, 0.8, 3), head: 22, dx: -10, dy: 20, hN: [34, 10], hF: [22, 4], old: 0.5, strain: 0.4 });
const U_STARTLE_DROP: UFn = (c) => ({ lean: -14 + trem(c.t, 0.8, 3), head: 24, dx: -8, dy: 18, hN: [40, 70], hF: [22, 10], old: 0.5, strain: 0.3 });
// ---- the end
const U_DOWN: UFn = (c) => ({ lean: 12, head: 22, dx: 0, dy: 8, hN: armAt(58 + trem(c.t, 6, 7), 18), hF: [34, 44], grip: 34, bagW: 1, old: 0.5, strain: 0.8 });
const U_OFFER: UFn = (c) => {
  const beg = Math.sin(Math.PI * clamp((c.t - 452) / 10)) + 0.8 * Math.sin(Math.PI * clamp((c.t - 470) / 10));
  const no = c.t >= B.NO ? Math.exp(-(c.t - B.NO) / 8) : 0;                     // the palm: a small flinch back
  const sag = u(c.t, 470, 500) * 22 + u(c.t, B.LAST_GRAIN, 500) * 10;          // hope draining out of the arms
  const tr = 1.5 + 4 * u(c.t, 446, 500);
  const sh = (sd: number): V => [124 + 8 * beg - 10 * no - sag * 0.5 + trem(c.t, tr, sd), -16 + sag + trem(c.t + 7, tr, sd + 1)];
  const a = sh(11), b = sh(13);
  return { lean: 16 + 5 * beg - 6 * no - sag * 0.2, head: -12 + 4 * no + sag * 0.6, dx: 4, dy: 20 + 3 * beg, hN: a, hF: [b[0] - 4, b[1] + 6], grip: 34, old: 0.4, strain: 0.9 };
};
const U_ARMS_DROP: UFn = () => ({ lean: 24, head: 36, dx: 0, dy: 16, hN: [14, 134], hF: [4, 134], old: 0.3 });
const U_KNEEL: UFn = () => ({ lean: 16, head: 44, dx: 30, dy: H - 86, hN: [16, 134], hF: [8, 134], fN: [-26, -4], fF: [-36, -4], kN: [70, 0], kF: [62, 0], old: 0 });
const U_HUG: UFn = (c) => {
  const b = breath(c.t, 6, 0.16), sob = Math.max(0, Math.sin(c.t * 0.55)) * trem(c.t, 1.4, 9) * u(c.t, 530, 545);
  return {
    lean: 24 + b * 1.6 + sob, head: 52 + b * 2, dx: -30, dy: H - 12 + b * 1.2, hN: [52, -70 + sob], hF: [60, -74], root: true,
    fN: [72, 0], fF: [84, 0], kN: [40, -150], kF: [52, -150], old: 0,
  };
};

// ---------------------------------------------------------------- the plan (built once; all lookups are pure)
type Step = { f: 0 | 1; t0: number; t1: number; x0: number; x1: number; lift: number };
const hipK: { t: number; x: number; e: Ease }[] = [];
const steps: Step[] = [];
const flips: { t: number; f: boolean }[] = [];
const ups: { t: number; fn: UFn; bl: number }[] = [];
const carries: { p: number; r: number; land: number; slot: V; hi: number }[] = [];
const FEET0: [number, number] = [566, 540];
const feet: [number, number] = [...FEET0];

const hipAt = (t: number) => {
  if (t <= hipK[0].t) return hipK[0].x;
  for (let i = 1; i < hipK.length; i++) if (t <= hipK[i].t) { const a = hipK[i - 1], b = hipK[i]; return b.t === a.t ? b.x : lerp(a.x, b.x, b.e((t - a.t) / (b.t - a.t))); }
  return hipK[hipK.length - 1].x;
};
const hk = (t: number, x: number, e: Ease = E_IO) => { hipK.push({ t, x, e }); hipK.sort((p, q) => p.t - q.t); };
const other = (f: 0 | 1): 0 | 1 => (f === 0 ? 1 : 0);
const step = (f: 0 | 1, t0: number, t1: number, x1: number, lift: number) => { steps.push({ f, t0, t1, x0: feet[f], x1, lift }); feet[f] = x1; };
const flip = (t: number, f: boolean) => flips.push({ t, f });
const up = (t: number, fn: UFn, bl: number) => ups.push({ t, fn, bl });
/** walk the hip to x1 over [t0,t1] in n steps (auto targets: land ahead of the hip; the last two steps close into a stance) */
const walk = (t0: number, t1: number, x1: number, n: number, lift: number, e: Ease = E_IO) => {
  const x0 = hipAt(t0), dir = Math.sign(x1 - x0) || 1;
  hk(t0, x0, E_LIN); hk(t1, x1, e);
  let f: 0 | 1 = (dir > 0 ? feet[0] < feet[1] : feet[0] > feet[1]) ? 0 : 1; // the trailing foot moves first
  const dt = (t1 - t0) / n, A = (0.3 * Math.abs(x1 - x0)) / n;
  for (let k = 0; k < n; k++) {
    const a = t0 + k * dt, b = a + dt;
    const tx = k === n - 1 ? (n === 1 ? x1 + dir * 15 : x1 - dir * 13) : k === n - 2 ? x1 + dir * 15 : hipAt(b) + dir * A;
    step(f, a, b, tx, lift);
    f = other(f);
  }
};
const hold = (t: number) => hk(t, hipAt(t), E_LIN);
const slot = (i: number): V => PILE_SLOTS[PILE_START + i];
const trailing = (dir: number): 0 | 1 => ((dir > 0 ? feet[0] < feet[1] : feet[0] > feet[1]) ? 0 : 1);

// the cycle before frame 0 (also the loop-in 578-600 = t-600): he turned after the previous throw and walks back to the supply
hk(-44, 560, E_LIN); flip(-44, false); up(-44, U_WALK, 0);
/** one work cycle: bend + grab at P, lift + turn, carry LEFT, heave (release R), follow-through; then `back` */
const RELEASE = [0, 42, 83, 142, 186];
const cycleYoung = (i: number, back: (R: number) => void) => {
  const P = PICKS[i], R = RELEASE[i], L = THROW_LAND[i], lift = i === 3 ? 7 : 5;
  up(P, U_CENTRE(), lift); hold(P + lift);
  flip(P + lift, true);
  up(P + lift, U_CHEST, 3);
  up(R - 6, U_OVER, 4);
  up(R - 2, U_RELEASE, 2);
  up(R + 1, U_FOLLOW, 5);
  // carry walk: accelerate away from the supply, the last step plants FORWARD into the throw, the back foot comes up after
  hk(R, 592, E_IN); hk(R + 7, 560, E_OUT);
  const n = 2, a0 = P + lift, dt = (R - 2 - a0) / n;
  let f = trailing(-1);
  for (let k = 0; k < n; k++) { step(f, a0 + k * dt, a0 + (k + 1) * dt, hipAt(a0 + (k + 1) * dt) - 24, 22); f = other(f); }
  step(f, R - 2, R + 2, 540, 18); f = other(f);
  step(f, R + 3, R + 8, 566, 14);
  carries.push({ p: P, r: R, land: L, slot: slot(i), hi: 60 });
  back(R);
};
const walkBack = (R: number, Pn: number, n: number) => {
  up(R + 8, U_STAND, 3);
  hold(R + 9);
  flip(R + 9, false);
  up(R + 9, U_WALK, 3);
  walk(R + 10, Pn - 4, 718, n, 24, E_IO);
  up(Pn - 6, U_REACH(SUPPLY.x), 6);
};
// before frame 0: walk back to the supply for cycle 0
walk(-40, -20, 718, 3, 24); up(-22, U_REACH(SUPPLY.x), 6);
cycleYoung(0, (R) => walkBack(R, PICKS[1], 3));
cycleYoung(1, (R) => {
  // "LATER." 44-72: a back-hand flick toward her (behind him) as the bubble opens, never turning the head
  up(R + 4, U_FLICK(R + 4), 3);
  up(R + 15, U_STAND, 2);
  hold(R + 15); flip(R + 15, false); up(R + 15, U_WALK, 2);
  walk(R + 16, PICKS[2] - 4, 718, 3, 24, E_IO);
  up(PICKS[2] - 6, U_REACH(SUPPLY.x), 6);
});
cycleYoung(2, () => {
  // dusts his hands, looking at the pile; her ball rolls to his back foot (stops ~104 at x 592); he turns and steps OVER it
  up(91, U_DUST, 5);
  hold(104);
  flip(104, false);
  up(104, U_WALK, 3);
  hk(111, 612, E_IO); hk(115, 668, E_LIN); hk(119, 718, E_OUT);
  const fb: 0 | 1 = feet[0] > feet[1] ? 0 : 1, ff = other(fb);   // fb = the foot at 566 (by the ball), ff = 540
  step(fb, 105, 111, 652, 82);   // the HIGH step over the ball
  step(ff, 111, 115, 700, 24);
  step(fb, 115, 119, 738, 22);
  up(118, U_REACH(SUPPLY.x), 6);
});
cycleYoung(3, (R) => walkBack(R, PICKS[4], 3));
cycleYoung(4, (R) => {
  up(R + 8, U_STAND, 3); hold(R + 10); flip(R + 10, false); up(R + 10, U_WALK, 3);
  walk(R + 11, PICKS[5] - 3, 718, 4, 20, E_IO);
  up(PICKS[5] - 4, U_REACH(SUPPLY.x), 3);
});
// ---- the montage: 5 time-lapse throws (pick -> land 7 f, land -> next pick 3 f)
for (let i = 5; i <= 9; i++) {
  const P = PICKS[i], L = THROW_LAND[i], R = L - 3, Pn = PICKS[i + 1];
  up(P, U_CENTRE(4), 1); hold(P + 1); flip(P + 1, true); up(P + 1, U_CHEST, 1);
  up(R - 1, U_RELEASE, 1); up(R + 1, U_FOLLOW, 1);
  hk(R, 600, E_LIN); hk(R + 2, 580, E_OUT);
  const f0 = trailing(-1), f1 = other(f0);
  step(f0, P + 1, R - 1, 640, 18);
  step(f1, R - 1, R + 1, 560, 14);
  carries.push({ p: P, r: R, land: L, slot: slot(i), hi: 40 });
  up(R + 2, U_WALK, 1); hold(R + 2); flip(R + 2, false);
  const back = i === 9 ? Pn - 2 : Pn - 1;
  walk(R + 3, back, 718, 2, 18, E_IO);
  up(back - 1, U_REACH(SUPPLY.x, 0.6), 1);
}
// ---- the last bag (AGE 80): slow lift, short shuffling steps, a swing from the knees UP onto the top slot
{
  const P = PICKS[10], L = THROW_LAND[10], R = 293;
  up(P, U_CENTRE(8), 10); hold(P + 10);
  flip(P + 10, true);
  up(P + 10, U_CHEST, 4);
  walk(P + 11, 287, 604, 4, 9, E_IO);
  up(284, U_SWING_LOW, 5);
  up(289, U_HEAVE_UP, 4);
  up(R + 1, U_UP_HOLD, 4);
  carries.push({ p: P, r: R, land: L, slot: slot(10), hi: 90 });
  // a small stagger-step after the heave
  hold(R + 1); hk(R + 7, 596, E_IO);
  const fb: 0 | 1 = feet[0] > feet[1] ? 0 : 1;
  step(fb, R + 2, R + 7, feet[fb] - 22, 10);
}
// ---- the win 300-336: straighten an old back, hand on the lower back, wipe the forehead, chest up at the pile
up(300, U_BACKHAND, 8);
up(307, U_WIPE(307), 4);
up(317, U_PROUD, 5);
// ---- the ball 322-340: turn round, a stiff bend (hand on knee), pick it up at 330-332, hold it up a little: hopeful
up(321, U_STAND, 2); hold(323); flip(323, false);
{ const ff: 0 | 1 = feet[0] > feet[1] ? 0 : 1; step(ff, 323, 327, 628, 12); step(other(ff), 327, 330, feet[other(ff)] - 14, 6); }
up(323, U_PICKBALL, 7);
up(332, U_PICKBALL, 0);
up(333, U_BALLUP, 8);
// ---- to the edge 342-378 (old, but a little quicker: hopeful)
hold(342);
up(342, U_WALK_BALL, 4);
walk(343, 378, 856, 7, 13, E_IO);
// ---- SEE 380: freeze, startle step back, shoulders up; 386 the ball slips
up(380, U_STARTLE, 3);
{ const ff: 0 | 1 = feet[0] > feet[1] ? 0 : 1; hold(381); hk(386, 830, E_OUT); step(ff, 381, 386, feet[ff] - 48, 18); }
up(386, U_STARTLE_DROP, 4);
// ---- grab 396-412: turn back to the supply, grab the bag (hands close 402), hug it
hold(396); flip(396, true); up(396, U_WALK, 2);
walk(396, 401, 818, 2, 16, E_IO);
up(397, U_REACH(SUPPLY.x, 0.5), 5);
up(402, U_CENTRE(6), 6);
hold(409); flip(409, false);
up(409, U_DOWN, 3);
// ---- down 412-444: three real step-downs (130 px each) to OFFER_X, the bag hugged by the far arm, the near arm out
{
  hk(412, 818, E_LIN); hk(416, 860, E_IO); hk(420, 925, E_LIN); hk(424, 1004, E_LIN); hk(429, 1088, E_LIN); hk(433, 1170, E_LIN); hk(438, 1262, E_LIN); hk(442, 1360, E_LIN); hk(447, OFFER_X, E_OUT);
  const a = trailing(1), b = other(a);
  step(a, 411, 415, 876, 22);
  step(b, 415, 420, 968, 40);    // down to step 1
  step(a, 420, 424, 1036, 30);
  step(b, 424, 429, 1134, 40);   // down to step 2
  step(a, 429, 433, 1204, 30);
  step(b, 433, 438, 1308, 40);   // down to the floor
  step(a, 438, 442, 1404, 26);
  step(b, 442, 446, 1436, 14);
}
// ---- offer 444-500, slip 500, sink 506-540, hold
up(442, U_OFFER, 6);
up(500, U_ARMS_DROP, 4);
up(506, U_KNEEL, 12);
up(520, U_HUG, 18);
hold(600);
steps.sort((p, q) => p.t0 - q.t0);
ups.sort((p, q) => p.t - q.t);
flips.sort((p, q) => p.t - q.t);

// ---------------------------------------------------------------- evaluation
const wrapT = (t: number) => (t >= B.LOOPIN[0] ? t - 600 : t);
const footW = (f: 0 | 1, t: number): V => {
  let x = FEET0[f];
  for (const s of steps) {
    if (s.f !== f || t < s.t0) continue;
    if (t >= s.t1) { x = s.x1; continue; }
    const k = (t - s.t0) / (s.t1 - s.t0), ga = groundY(s.x0), gb = groundY(s.x1);
    const down = gb > ga ? Math.pow(k, 2.4) : E_IO(k);
    return [lerp(s.x0, s.x1, E_IO(k)), lerp(ga, gb, down) - s.lift * Math.sin(Math.PI * Math.pow(k, 0.85))];
  }
  return [x, groundY(x)];
};
const flipAt = (t: number) => { let f = false; for (const q of flips) if (t >= q.t) f = q.f; return f; };
const toRel = (p: U): U => {
  if (!p.root) return p;
  const sh = shoulderOf(p.dx, p.dy, p.lean);
  return { ...p, root: false, hN: [p.hN[0] - sh[0], p.hN[1] - sh[1]], hF: [p.hF[0] - sh[0], p.hF[1] - sh[1]] };
};
const withOld = (p: U, o: number): U => {
  const k = (p.old ?? 1) * o;
  return { ...p, lean: p.lean + 22 * k, head: p.head + 14 * k, dy: p.dy + 16 * k };
};
const evalU = (c: Ctx, i: number): U => toRel(withOld(ups[i].fn(c), c.o));
const mixU = (a: U, b: U, k: number, c: Ctx): U => {
  const opt = (x: V | undefined, y: V | undefined, dflt: V): V | undefined => (x || y ? lerpV(x ?? dflt, y ?? dflt, k) : undefined);
  return {
    lean: lerp(a.lean, b.lean, k), head: lerp(a.head, b.head, k), dx: lerp(a.dx, b.dx, k), dy: lerp(a.dy, b.dy, k),
    hN: lerpV(a.hN, b.hN, k), hF: lerpV(a.hF, b.hF, k), elbow: k < 0.5 ? a.elbow : b.elbow,
    grip: lerp(a.grip ?? 34, b.grip ?? 34, k), bagW: lerp(a.bagW ?? 0, b.bagW ?? 0, k), strain: lerp(a.strain ?? 0, b.strain ?? 0, k),
    fN: opt(a.fN, b.fN, c.fN), fF: opt(a.fF, b.fF, c.fF), kN: opt(a.kN, b.kN, [c.fN[0] + 40, -100]), kF: opt(a.kF, b.kF, [c.fF[0] + 40, -100]),
  };
};
const upperAt = (c: Ctx): U => {
  let i = 0;
  for (let j = 0; j < ups.length; j++) if (c.t >= ups[j].t) i = j;
  const blendFrom = (j: number): U => {   // nested: the previous key may itself still be blending in
    const p = evalU(c, j);
    if (j === 0 || ups[j].bl <= 0 || c.t >= ups[j].t + ups[j].bl) return p;
    return mixU(blendFrom(j - 1), p, E_IO((c.t - ups[j].t) / ups[j].bl), c);
  };
  return blendFrom(i);
};
/** smoothed ground under the hip (the body glides down the steps; the legs reach down / absorb) */
const baseY = (x: number) => { let s = 0; for (let k = -4; k <= 4; k++) s += groundY(x + k * 7); return s / 9; };

type DadFrame = { fig: Fig; u: U };
const frameAt = (tIn: number): DadFrame => {
  const t = wrapT(tIn);
  const x = hipAt(t), flipped = flipAt(t), dir = flipped ? -1 : 1, g0 = groundY(x);
  const fa = footW(0, t), fb = footW(1, t);
  const fN: V = [fl(fa[0], x, flipped, S), (fa[1] - groundY(fa[0])) / S];
  const fF: V = [fl(fb[0], x, flipped, S), (fb[1] - groundY(fb[0])) / S];
  const c: Ctx = { t, x, dir, g0, fN, fF, o: oldAt(tIn) };
  const p = upperAt(c);
  const hipY = (baseY(x) - g0) / S - H + p.dy;
  const pose: PoseX = { hip: [p.dx, hipY], lean: p.lean, head: p.head, hN: p.hN, hF: p.hF, fN: p.fN ?? fN, fF: p.fF ?? fF, elbow: p.elbow ?? 1 };
  if (p.kN) pose.kN = p.kN;
  if (p.kF) pose.kF = p.kF;
  const fig = finalize("man", { x, pose, flip: flipped, strain: p.strain ?? 0 }, x - hipAt(t - 1), 2);
  return { fig, u: p };
};

// ---------------------------------------------------------------- the bag
type BagS = { x: number; y: number; rot: number };
const anchor = (J: FigJ, u0: U): V => {
  const mid = lerpV(J.handN, J.handF, 0.5), a = lerpV(mid, J.handF, clamp(u0.bagW ?? 0));
  return [a[0], a[1] + (u0.grip ?? 34)];
};
const carriedAt = (t: number): BagS => {
  const { fig, u: u0 } = frameAt(t), a = anchor(figJoints(fig), u0);
  return { x: a[0], y: a[1], rot: (fig.flip ? 1 : -1) * fig.pose.lean * 0.25 };
};
const GRAB = 402;
/** blend from the bag's resting spot (SUPPLY) into the hands over 5 f after the hands close */
const fromSupply = (t: number, t0: number): BagS => {
  const b = carriedAt(t), k = 1 - E_IO((t - t0) / 5);
  if (k <= 0) return b;
  const b0 = carriedAt(t0);
  return { x: b.x + (SUPPLY.x - b0.x) * k, y: b.y + (SUPPLY.y - b0.y) * k, rot: b.rot * (1 - k) };
};
const bagAt = (tIn: number): BagS | null => {
  const t = wrapT(tIn);
  for (const q of carries) {
    if (t < q.p || t >= q.land) continue;
    if (t < q.r) return fromSupply(t, q.p);
    const b0 = carriedAt(q.r), k = (t - q.r) / (q.land - q.r);
    const x = lerp(b0.x, q.slot[0], k), y = lerp(b0.y, q.slot[1], k) - 4 * q.hi * k * (1 - k);
    return { x, y, rot: lerp(b0.rot, 0, k) - 26 * Math.sin(Math.PI * k) };
  }
  if (t >= GRAB && t < B.SLIP) return fromSupply(t, GRAB);
  if (t >= B.SLIP && t < B.LOOPIN[0]) {
    // slides out of the arms, drops, thud ~506, tips onto its side and stays
    const b0 = carriedAt(B.SLIP), floor = groundY(b0.x) + 6, k = clamp((t - B.SLIP) / 6);
    const tip = E_OUT((t - 505) / 9);
    return { x: b0.x - 18 * k - 6 * tip, y: lerp(b0.y, floor, k * k) - 37 * BAG_S * tip, rot: 90 * tip };
  }
  return null;
};

// ---------------------------------------------------------------- exports
const ghostW = (t: number) => u(t, B.montage[0], B.montage[0] + 4) * (1 - u(t, B.montage[1] - 3, B.montage[1]));
const GHOSTS: [number, number, number][] = [[2, 0.28, 1.9], [4, 0.13, 1.8]]; // [frames behind, opacity, z]
/** Dad's figure(s) this frame (extra low-opacity copies = montage ghost trails), world px, z = 2 (ghosts lower) */
export const actorsDad = (t: number): Fig[] => {
  const out: Fig[] = [frameAt(t).fig];
  const w = ghostW(t);
  if (w > 0.01) for (const [dt, op, z] of GHOSTS) out.push({ ...frameAt(t - dt).fig, op: op * w, z });
  return out;
};
/** what Dad holds / throws: the carried bag, the bag in flight until it lands, the grabbed bag at the end (world px) */
export const HeldDad: React.FC<{ t: number }> = ({ t }) => {
  const b = bagAt(t), w = ghostW(t);
  return (
    <g>
      {w > 0.01 && GHOSTS.map(([dt, op], k) => { const g = bagAt(t - dt); return g ? <MoneyBag key={k} x={g.x} y={g.y} s={BAG_S} rot={g.rot} op={op * w} /> : null; })}
      {b && <MoneyBag x={b.x} y={b.y} s={BAG_S} rot={b.rot} />}
    </g>
  );
};
/** Dad's hands [near, far] in world px (the ball follows the near hand while he holds it) */
export const handsDad = (t: number): [V, V] => { const J = figJoints(frameAt(t).fig); return [J.handN, J.handF]; };
/** Dad's head centre + radius in world px (bubbles) */
export const headDad = (t: number): { x: number; y: number; r: number } => { const J = figJoints(frameAt(t).fig); return { x: J.head[0], y: J.head[1], r: J.headR }; };
/** Dad's root (hip) x (AGE counter) */
export const dadX = (t: number) => frameAt(t).fig.x;
