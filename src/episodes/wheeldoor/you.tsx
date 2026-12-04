// YOU: the white hero. Runs inside his wheel (WHEELS.you), stops, faces the boss and his old self, rips his dream off the rim,
// kicks the +1% coin into the gap, leaps out, raises the drawing to the dawn, hauls the old man over, then waits on the path.
// Everything is a pure function of the frame. World px (x right, y down), the kit's local pose units scaled by S.
//
// Wheel direction: he runs to the RIGHT, so the rim under his feet moves LEFT = the wheel turns CLOCKWISE on screen.
// Draw the wheel with SVG rotate(+wheelAngle('you', t) * 180 / PI) and his feet stay planted on the rim.
//
// Assumed door geometry (shared with props/world): the hatch is centred on DOOR_ANGLE_STOP (0.55 rad below the horizontal,
// right side) and spans +-0.55 rad, so its lower edge (the SILL he stands on) is 1.1 rad below the horizontal = DOOR_SILL.
import React from "react";
import { BONE, HIP_H, Hero, LOOK_WHITE, Pose, RUN_STRIDE, V, armAt, clamp, ease, lerp, mixPose, solvePose, EMOTE } from "../../kit";
import { AXLE_Y, DOOR_ANGLE_STOP, FILM, GAP_END_X, R, RIM_T, S, WHEELS, pathY, wheelSpeed } from "./tl";
import { doorWorld } from "./props"; // (props imports dreamHeld from here: only called at render time, so the cycle is safe)

const H = HIP_H, AR = BONE.uArm + BONE.fArm;
const AX = WHEELS.you.x, RI = R - RIM_T; // inner rim radius (his running surface)
const frac = (x: number) => x - Math.floor(x);
const sm = (a: number, b: number, t: number) => ease.inOut((t - a) / (b - a));
/** inner rim surface height at world x (the bottom half of the inner circle) */
export const rimY = (x: number) => AXLE_Y + Math.sqrt(Math.max(0, RI * RI - (x - AX) * (x - AX)));
const rimAt = (phi: number): V => [AX + RI * Math.sin(phi), AXLE_Y + RI * Math.cos(phi)]; // phi = angle from the bottom, + = right

export const DOOR_SILL: V = rimAt(Math.PI / 2 - (DOOR_ANGLE_STOP + 0.55)); // ~ (426, 1218)
/** where the boss's coin comes to rest at his feet (on the rim, just before the sill) at COIN.land */
export const COIN_AT_FEET: V = [422, rimY(422)];
/** where his hand grabs the taped MY DREAM drawing at 470 (inner rim face just above the hatch's top edge). Props: put the drawing here once the wheel has stopped. */
export const DREAM_RIM_SPOT: V = [566, 951];

// ------------------------------------------------------------------ running (0-262 and the loop 775-780)
type RunP = { k: number; lift: number; lean: number; head: number; arm: number; bob: number; drop: number; phi: number };
const runP = (t: number): RunP => {
  if (t >= 760) t = 0; // the loop: the frame-0 sprint
  const fl = t < 8 ? 0 : t < 11 ? ease.out((t - 8) / 3) : 1 - ease.inOut((t - 11) / 12); // flinch at "FASTER."
  const push = sm(12, 34, t); // then pushes harder: leans in and climbs up the forward side of the rim
  const tired = sm(150, 225, t);
  return {
    k: lerp(1, 0.6, tired), lift: lerp(1, 0.4, tired),
    lean: lerp(16 + 11 * push, 31, tired) + fl * 7,
    head: lerp(-8 + 6 * push, 36, tired) + fl * 24,
    arm: lerp(55 + 14 * push, 18, tired) - fl * 28,
    bob: lerp(16, 6, tired), drop: fl * 12 + tired * 14,
    phi: lerp(0.17 + 0.08 * push, 0.06, tired),
  };
};
const perTurn = (k: number) => ((RUN_STRIDE * k * 0.84) / 0.36) * S; // world px of rim under one full cycle
const PH: number[] = [];
const DIST: number[] = [];
(() => { let p = 0, d = 0; for (let f = 0; f <= FILM; f++) { PH.push(p); DIST.push(d); const v = wheelSpeed("you", f); p += v / perTurn(runP(f).k); d += v; } })();
const tab = (a: number[], t: number) => { const f = clamp(t, 0, FILM), i = Math.floor(f), j = Math.min(FILM, i + 1); return a[i] + (a[j] - a[i]) * (f - i); };
/** distance he has run up the path after 640 */
const RUN_D: number[] = (() => { const o: number[] = []; let d = 0; for (let f = 0; f <= FILM; f++) { o.push(d); if (f >= 640) d += 13 * sm(640, 656, f) * (1 - sm(746, 768, f)); } return o; })();
const runPhase = (t: number) => (t >= 760 ? (t - FILM) * (16 / perTurn(1)) : tab(PH, t));

const runCycle = (ph: number, p: RunP): Pose => {
  const L = RUN_STRIDE * p.k;
  const foot = (q: number): V => {
    q = frac(q);
    if (q < 0.36) return [L * 0.42 - (q / 0.36) * L * 0.84, 0];
    const s = (q - 0.36) / 0.64, e = s * s * (3 - 2 * s);
    return [-L * 0.42 + e * L * 0.84 + Math.sin(s * Math.PI) * 10 * p.k, -(Math.sin(s * Math.PI) * 92 + (s < 0.5 ? s : 1 - s) * 40) * p.lift];
  };
  const bob = Math.abs(Math.sin(ph * 2 * Math.PI)) * p.bob, sw = Math.sin(ph * 2 * Math.PI);
  return { hip: [-p.lean * 0.5, -H + 16 - bob + p.drop], lean: p.lean, head: p.head, hN: armAt(-sw * p.arm + 5, 95), hF: armAt(sw * p.arm + 5, 95), fN: foot(ph), fF: foot(ph + 0.5), elbow: 1 };
};

// ------------------------------------------------------------------ acted part: key poses (each key inherits the previous one)
type PK = { at: number; move?: number; e?: (u: number) => number } & Partial<Pose>;
const HOK = EMOTE.handsOnKnees();
const STUMBLE: Pose = { hip: [-12, -H + 34], lean: 46, head: -14, hN: [80, 10], hF: [50, 40], fN: [70, -6], fF: [-84, -18], elbow: 1 };
const KEYS: PK[] = [
  { at: 280, ...HOK },
  { at: 284 },
  { at: 290, move: 6, hip: [-4, -H + 44], lean: 52, head: 20, hF: [16, AR - 30], fN: [36, 0], fF: [-30, 0] }, // half up, near hand flat on the hatch, leaning on it
  { at: 294, move: 4, hip: [2, -H + 50], lean: 56, head: 16 }, // the hatch gives under his weight: he sags into it
  { at: 300, move: 6, e: (u: number) => u * u * (3 - 2 * u), hip: [2, -H + 48], lean: 54, head: 0 }, // the hatch gives: freezes, slow tilt up to the latch + open padlock
  { at: 306, move: 6, hip: [8, -H + 30], lean: 54, head: 12 }, // pushes it wide: weight into the arm
  { at: 312, move: 6, lean: 30, head: -6 },
  { at: 320, move: 8, hip: [0, -H], lean: 6, head: -18, hN: [22, AR - 18], hF: [-10, AR - 10], fN: [16, 0], fF: [-16, 0] }, // looks out at the gold glow
  { at: 326, move: 10, lean: -4, head: -32, hN: [12, AR - 22], hF: [-6, AR - 22] }, // (turned left) chin up at the tower: fists closed, still
  { at: 358 },
  { at: 364, move: 8, lean: 3, head: 6 }, // lowers his gaze to the old man
  { at: 372, move: 3, e: ease.out, hip: [0, -H - 4], lean: -10, head: -6, hN: [36, 66], hF: [18, 78] }, // the recognition: jolts back, freezes
  { at: 400 },
  { at: 406, move: 8, hip: [0, -H], lean: -4, head: 4 }, // small step back
  { at: 420, move: 14, lean: 8, head: 18, hN: [8, AR - 4], hF: [-6, AR - 4] }, // the weight of it
  { at: 435 },
  { at: 441, move: 6, lean: 6, head: 10 },
  { at: 452, move: 9, head: 30, lean: 10 }, // follows the falling coin down
  { at: 455, move: 3, e: ease.out, hip: [0, -H + 6], head: 36 }, // clink: small startle
  { at: 459, move: 4, hip: [0, -H] },
  { at: 462, move: 3, head: 4, lean: -2 }, // (turned left) a glance back at the old man
  { at: 465 },
  { at: 468, move: 3, hip: [6, -H - 8], head: -34, lean: 24, hF: [-34, 56] }, // (turned right) up at the faded dream, reaching
  { at: 470, move: 2 },
  { at: 476, move: 6, e: ease.out, hip: [0, -H + 6], lean: 4, head: 14, hN: [40, 26], hF: [-20, AR - 16], fN: [16, 0] }, // RIP, clutched to the chest
  { at: 480, move: 4, hip: [-8, -H + 14], lean: 12, head: 22, hF: [40, 60], fN: [-40, -34] }, // kick wind-up
  { at: 482, move: 2, e: ease.in, hip: [-4, -H + 4], lean: -8, head: 18, hF: [-50, 64], fN: [44, -8] }, // contact
  { at: 485, move: 3, e: ease.out, lean: -14, fN: [100, -66] }, // follow-through
  { at: 491, move: 6, hip: [0, -H], lean: 4, head: 22, hN: [12, AR - 30], hF: [-8, AR - 10], fN: [18, 0], fF: [-18, 0] }, // toes on the sill, fist crushed
  { at: 500, move: 5, head: 4 }, // the lever: the hatch starts to swing shut in front of him
  { at: 506, move: 6, hip: [-6, -H + 6], lean: -6, head: -6, hF: [-20, AR - 30] }, // steps back inside as it closes
  { at: 514, move: 8, hip: [0, -H + 4], lean: 6, head: -8, hN: [10, AR - 34], hF: [-4, AR - 32] }, // glares at the shut hatch, fists tight
  { at: 529 },
  { at: 534, move: 5, hip: [-16, -H + 12], lean: -6, head: -4, hN: [-36, 76], hF: [44, 52], fN: [6, -30] }, // wind-up: weight back, heel up
  { at: 538, move: 4, e: ease.out, hip: [-20, -H + 8], lean: -10, head: -2, fN: [52, -128] }, // knee chambered high
  { at: 540, move: 2, e: ease.in, hip: [-10, -H + 4], lean: -20, head: 0, hN: [-56, 60], hF: [56, 30], fN: [178, -158] }, // KICK: contact on the hatch (DROP)
  { at: 542, move: 2, e: ease.out, lean: -22, fN: [186, -150] }, // drives through as it bangs open
  { at: 545, move: 3, hip: [4, -H + 30], lean: 20, head: -8, hN: [-50, 96], hF: [-60, 90], fN: [24, 0], fF: [-49, 0] }, // plants on the sill, loads
  { at: 547, move: 2, e: ease.out, hip: [-6, -H + 60], lean: 30, head: -10, hN: [-72, 92], hF: [-84, 86] },
  { at: 550, move: 3, e: ease.out, hip: [0, -H + 4], lean: 24, head: -10, hN: [96, -50], hF: [80, -60], fN: [30, -10], fF: [-80, -44] }, // take-off: full extension
  { at: 555, move: 5, hip: [0, -H + 30], lean: 22, head: -6, hN: [90, -10], hF: [80, 0], fN: [84, -72], fF: [62, -64] }, // legs swing through
  { at: 559, move: 4, hip: [0, -H + 40], lean: 26, head: -2, hN: [84, 20], hF: [70, 30], fN: [70, -16], fF: [40, -10] }, // reach for the ground
  { at: 561, move: 2, e: ease.out, hip: [0, -H + 94], lean: 40, head: -8, hN: [80, 40], hF: [56, 54], fN: [44, 0], fF: [-40, 0] }, // LAND: absorbs
  { at: 566, move: 5, hip: [0, -H + 56], lean: 30, head: -14 },
  { at: 570, move: 4, hip: [0, -H + 62], lean: 24, head: -8, hN: [-40, 90], hF: [-50, 86] }, // load joy jump 1
  { at: 574, move: 4, e: ease.out, hip: [0, -H - 10], lean: -14, head: -30, hN: [90, -100], hF: [-96, -86], fN: [40, -70], fF: [-60, -40] }, // arms thrown up wide, knees up
  { at: 580, move: 6, fN: [30, -10], fF: [-30, -8] },
  { at: 583, move: 3, e: ease.out, hip: [0, -H + 42], lean: 18, head: -12, hN: [50, 20], hF: [30, 30], fN: [30, 0], fF: [-30, 0] }, // land 1
  { at: 588, move: 5, hip: [0, -H + 56], lean: 22, head: -6, hN: [30, 40], hF: [20, 50] }, // load 2
  { at: 592, move: 4, e: ease.out, hip: [0, -H - 14], lean: -10, head: -32, hN: [40, -AR + 20], hF: [-40, -AR + 26], fN: [44, -84], fF: [-20, -64] }, // double fist pump (V), knees up
  { at: 598, move: 6, fN: [30, -10], fF: [-30, -8] },
  { at: 601, move: 3, e: ease.out, hip: [0, -H + 32], lean: 12, head: -14, hN: [40, 30], hF: [20, 50], fN: [30, 0], fF: [-30, 0] }, // land 2
  { at: 606, move: 5, hip: [0, -H], lean: 0, head: -16, hN: [36, 26], hF: [-10, AR - 16] },
  { at: 613, move: 7, e: ease.out, hip: [0, -H - 2], lean: -10, head: -30, hN: [48, -AR + 8] }, // the drawing held high to the dawn
  { at: 619, move: 6, lean: -8, head: -27 },
  { at: 640 },
];
const FULL: { at: number; move: number; e: (u: number) => number; pose: Pose }[] = (() => {
  let cur: Pose = HOK; const out: { at: number; move: number; e: (u: number) => number; pose: Pose }[] = [];
  for (const k of KEYS) { const { at, move, e, ...p } = k; cur = { ...cur, ...p }; out.push({ at, move: move ?? 6, e: e ?? ease.inOut, pose: cur }); }
  return out;
})();
const keyed = (t: number): Pose => {
  if (t <= FULL[0].at) return FULL[0].pose;
  for (let i = 1; i < FULL.length; i++) {
    const k = FULL[i];
    if (t < k.at - k.move) return FULL[i - 1].pose;
    if (t < k.at) return mixPose(FULL[i - 1].pose, k.pose, k.e(clamp((t - (k.at - k.move)) / k.move)));
  }
  return FULL[FULL.length - 1].pose;
};

// ---- root x, facing, world-anchored feet
const track = (t: number, keys: [number, number][], e = ease.inOut) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return lerp(va, vb, e((t - a) / (b - a))); }
  return keys[keys.length - 1][1];
};
const ROOT_X: [number, number][] = [[280, 392], [290, 392], [295, 399], [300, 399], [306, 402], [323, 402], [337, 312], [400, 312], [412, 334], [443, 334], [456, 372], [463, 372], [469, 392], [472, 392], [478, 384], [486, 384], [493, 402], [497, 402], [507, 380], [535, 380], [540, 392], [542, 394], [545, 402], [547, 404],
  [560, 640], [570, 640], [582, 680], [588, 680], [600, 720], [640, 720]];
const TURNS: [number, number, number][] = [[322, 330, -1], [435, 443, 1], [459, 463, -1], [465, 468, 1]];
const facing = (t: number) => { let d = 1; for (const [a, b, to] of TURNS) { if (t >= b) d = to; else if (t > a) return lerp(d, to, ease.inOut((t - a) / (b - a))); else break; } return d; };
type Step = { foot: "n" | "f"; a: number; b: number; x: number; lift?: number };
const STEPS: Step[] = [
  { foot: "f", a: 300, b: 306, x: 398 }, // small step in behind the push
  { foot: "n", a: 323, b: 330, x: 328 }, { foot: "f", a: 329, b: 336, x: 298 }, // (turning left) walks back toward the tower
  { foot: "n", a: 400, b: 408, x: 362 }, { foot: "f", a: 408, b: 415, x: 318 },
  { foot: "n", a: 443, b: 450, x: 392 }, { foot: "f", a: 449, b: 456, x: 352 },
  { foot: "n", a: 463, b: 469, x: 404 },
  { foot: "n", a: 489, b: 490, x: 418 }, { foot: "f", a: 487, b: 493, x: 386 }, // n is free (kick) here: re-anchored on the sill
  { foot: "n", a: 497, b: 503, x: 396 }, { foot: "f", a: 501, b: 507, x: 360 }, // steps back as the hatch slams
  { foot: "n", a: 543, b: 544, x: 424 }, // n free (kick): re-anchored on the sill
  { foot: "n", a: 553, b: 554, x: 680 }, { foot: "f", a: 553, b: 554, x: 604 }, // air (free): landing anchors
  { foot: "n", a: 577, b: 578, x: 707 }, { foot: "f", a: 577, b: 578, x: 653 }, // joy jump 1 (free)
  { foot: "n", a: 595, b: 596, x: 747 }, { foot: "f", a: 595, b: 596, x: 693 }, // joy jump 2 (free)
];
const footW = (t: number, which: "n" | "f"): [number, number] => {
  let x = which === "n" ? 392 + 36 * S : 392 - 30 * S; // the hands-on-knees stance at 280 (root 392, stumbled forward)
  for (const s of STEPS) {
    if (s.foot !== which) continue;
    if (t >= s.b) { x = s.x; continue; }
    if (t > s.a) { const u = (t - s.a) / (s.b - s.a); return [lerp(x, s.x, ease.inOut(u)), Math.sin(u * Math.PI) * (s.lift ?? 22)]; }
    break;
  }
  return [x, 0];
};
/** 0 = foot anchored in the world, 1 = foot from the pose (free) */
const ramp = (t: number, a: number, b: number, rin = 3, rout = 3) => (t < a || t > b ? 0 : Math.min(ease.inOut((t - a) / rin), ease.inOut((b - t) / rout)));
const freeN = (t: number) => Math.max(t < 283 ? 1 - ease.inOut((t - 280) / 3) : 0, ramp(t, 474, 491, 2, 2), ramp(t, 531, 546, 2, 2), ramp(t, 546, 562, 1, 2), ramp(t, 569, 584, 1, 2), ramp(t, 587, 602, 1, 2));
const freeF = (t: number) => Math.max(t < 283 ? 1 - ease.inOut((t - 280) / 3) : 0, ramp(t, 546, 562, 1, 2), ramp(t, 569, 584, 1, 2), ramp(t, 587, 602, 1, 2));

// ------------------------------------------------------------------ the solved state
type State = { x: number; y: number; dir: number; pose: Pose; air: boolean; inWheel: boolean };
const inWheelAt = (t: number) => t < 547 || t >= 775;
const groundY = (x: number, t: number) => (inWheelAt(t) ? rimY(x) : x >= GAP_END_X ? pathY(x) : NaN);

/** hand target in world -> shoulder-relative local vector for the given pose/root */
const reachTo = (p: Pose, x: number, y: number, sgn: number, T: V): V => {
  const j = solvePose(p);
  return [(T[0] - (x + sgn * S * j.sh[0])) / (S * sgn), (T[1] - (y + S * j.sh[1])) / S];
};
const lerpV = (a: V, b: V, u: number): V => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];

/** a point on the inner face of the hatch, upper half (the hatch swings outward about its hinge at the sill) */
const hatchPoint = (t: number): V => {
  const d = doorWorld(t), a = d.angle + 0.12, p: V = [AX + RI * Math.cos(a), AXLE_Y + RI * Math.sin(a)];
  const c = Math.cos(d.swing), sn = Math.sin(d.swing), dx = p[0] - d.hinge[0], dy = p[1] - d.hinge[1];
  return [d.hinge[0] + dx * c - dy * sn, d.hinge[1] + dx * sn + dy * c];
};
/** his near hand while it is on the hatch (285-316): leans on it 286-294 (it gives a crack), pushes it wide 300-316 */
export const youDoorHand = (t: number): V | null => (t < 285 || t > 316 ? null : youHands(t).near);
export const youHelpHand = (_t: number): V | null => null; // v2.3: nobody follows him, no help

const solveState = (t: number): State => {
  // ---- running in the wheel
  if (t < 262 || t >= 775) {
    const p = runP(t), [x, y] = rimAt(p.phi);
    let pose = runCycle(runPhase(t), p);
    if (t >= 225 && t < 262) pose = { ...pose, head: pose.head + Math.sin(runPhase(t) * 4 * Math.PI) * 4 }; // the head lolls
    return finishGround({ x, y, dir: 1, pose, air: false, inWheel: true }, t);
  }
  // ---- 262-283 the stumble: trips, catches the rim (hand dragged by the turning rim), hands to knees
  if (t < 283) {
    const p = runP(t), x = lerp(rimAt(p.phi)[0], 392, sm(262, 280, t)), y = rimY(x);
    const run = runCycle(runPhase(t), p);
    let pose = mixPose(run, STUMBLE, ease.out(clamp((t - 262) / 5)));
    if (t >= 271) pose = mixPose(pose, HOK, ease.inOut(clamp((t - 271) / 9)));
    const phiH = 0.85 - (tab(DIST, Math.max(t, 265)) - tab(DIST, 265)) / RI;
    const w = Math.min(ease.out((t - 263) / 3), 1 - ease.inOut((t - 272) / 4));
    if (w > 0) pose = { ...pose, hN: lerpV(pose.hN, reachTo(pose, x, y, 1, rimAt(phiH)), w) };
    return finishGround({ x, y, dir: 1, pose, air: false, inWheel: true }, t);
  }
  // ---- 640-775 runs up the hill toward the workshop, slows near it
  if (t >= 640) {
    const d = tab(RUN_D, t), x = 720 + d, y = pathY(x);
    const run = runCycle(d / perTurn(1), { k: 1, lift: 1, lean: 22, head: -10, arm: 58, bob: 14, drop: 0, phi: 0 });
    const into = ease.inOut((t - 640) / 8), stop = sm(752, 770, t);
    let pose = mixPose(mixPose(keyed(640), run, into), { ...EMOTE.lookUp(), hN: [36, 26] }, stop);
    pose = { ...pose, hip: [pose.hip[0], pose.hip[1] - Math.sin(t * 0.1) * 1.2 * stop] };
    return finishGround({ x, y, dir: 1, pose, air: false, inWheel: false }, t);
  }
  // ---- acted
  let pose = keyed(t);
  const dir = facing(t), sgn = dir >= 0 ? 1 : -1;
  let x = track(t, ROOT_X), y: number, air = false;
  if (t >= 547 && t < 560) { // the leap: ballistic root from the sill to the path
    const u = (t - 547) / 13, x0 = 404, x1 = 640, y0 = rimY(x0), y1 = pathY(x1);
    x = lerp(x0, x1, u); y = lerp(y0, y1, u) - 4 * 85 * u * (1 - u); air = true;
  } else if (t >= 571 && t < 582) { const u = (t - 571) / 11; x = lerp(640, 680, u); y = pathY(x) - 4 * 110 * u * (1 - u); air = true; } // joy jump 1
  else if (t >= 589 && t < 600) { const u = (t - 589) / 11; x = lerp(680, 720, u); y = pathY(x) - 4 * 95 * u * (1 - u); air = true; } // joy jump 2
  else y = inWheelAt(t) ? rimY(x) : pathY(x);
  // breathing: panting after the stop, calm later, deep in the silence, frozen in the shock
  const pant = 1 - sm(300, 345, t);
  const deep = t >= 489 && t < 531 ? 1 : 0, frozen = (t >= 372 && t < 400) || (t >= 294 && t < 300) ? 0.15 : 1;
  const rate = pant > 0.05 ? 0.55 : deep ? 0.17 : 0.1, amp = pant > 0.05 ? 1 + 3 * pant : deep ? 2.6 : 1.4;
  if (!air && !(t >= 530 && t < 606)) {
    const b = Math.sin(t * rate) * amp * frozen;
    pose = { ...pose, hip: [pose.hip[0], pose.hip[1] - b * 0.8], lean: pose.lean + b * 0.9 };
  }
  // hand targets in the world
  const wDream = t >= 465 && t <= 470 ? ease.inOut((t - 465) / 4) : t > 470 && t < 476 ? 1 - ease.out((t - 470) / 6) : 0;
  if (wDream > 0) pose = { ...pose, hN: lerpV(pose.hN, reachTo(pose, x, y, sgn, DREAM_RIM_SPOT), wDream) };
  const wDoor = t >= 286 && t < 316 ? Math.min(ease.inOut((t - 286) / 4), 1 - ease.inOut((t - 309) / 7)) : 0;
  if (wDoor > 0) pose = { ...pose, hN: lerpV(pose.hN, reachTo(pose, x, y, sgn, hatchPoint(t)), wDoor) };
  // feet: anchored in the world unless free
  const fn = freeN(t), ff = freeF(t);
  const anchored = (which: "n" | "f"): V => { const [wx, lift] = footW(t, which); return [(wx - x) / (S * sgn), -lift]; };
  const an = anchored("n"), af = anchored("f");
  pose = { ...pose, fN: lerpV(an, pose.fN, fn), fF: lerpV(af, pose.fF, ff) };
  return finishGround({ x, y, dir, pose, air, inWheel: inWheelAt(t) }, t, Math.max(ramp(t, 476, 489, 2, 2), ramp(t, 533, 545, 2, 2)));
};
/** put each foot on the ground under it (curved rim / sloped path) and lower the hip if a foot is downhill */
const finishGround = (s: State, t: number, kickN = 0): State => {
  if (s.air) return s;
  const sgn = s.dir >= 0 ? 1 : -1;
  const fix = (f: V, w = 1): V => { const g = groundY(s.x + sgn * S * f[0], t); return Number.isFinite(g) ? [f[0], f[1] + ((g - s.y) / S) * w] : f; };
  const fN = fix(s.pose.fN, 1 - kickN), fF = fix(s.pose.fF);
  const down = Math.max(0, kickN > 0.5 ? 0 : fN[1], fF[1]);
  return { ...s, pose: { ...s.pose, fN, fF, hip: [s.pose.hip[0], s.pose.hip[1] + down * 0.85] } };
};

// cache per frame (several exports call it)
const CACHE = new Map<number, State>();
const state = (t: number) => { let s = CACHE.get(t); if (!s) { s = solveState(t); if (CACHE.size > 3000) CACHE.clear(); CACHE.set(t, s); } return s; };

// ------------------------------------------------------------------ public API (world coordinates)
/** visible x-scale (turns squash through a thin silhouette instead of flipping on one frame) */
const visDir = (d: number) => (d >= 0 ? 1 : -1) * Math.max(0.28, Math.abs(d));
const toWorld = (s: State, p: V): V => [s.x + visDir(s.dir) * S * p[0], s.y + S * p[1]];
/** ground point under his hip; dir = +1 facing right, -1 facing left (fractional while turning) */
export const youRoot = (t: number) => { const s = state(t); return { x: s.x, y: s.y, dir: s.dir, air: s.air, inWheel: s.inWheel }; };
export const youPose = (t: number): Pose => state(t).pose;
/** head centre (world). Head radius ~ BONE.head * S = 28 px */
export const youHead = (t: number): V => { const s = state(t); return toWorld(s, solvePose(s.pose).head); };
export const youHands = (t: number): { near: V; far: V } => { const s = state(t), j = solvePose(s.pose); return { near: toWorld(s, j.wN), far: toWorld(s, j.wF) }; };
export const youFeet = (t: number): { near: V; far: V } => { const s = state(t), j = solvePose(s.pose); return { near: toWorld(s, j.aN), far: toWorld(s, j.aF) }; };

/** the ripped MY DREAM drawing in his hand after 470: pos = centre (world), rot (deg), crush 0 flat .. 1 crumpled in the fist */
export const dreamHeld = (t: number): { pos: V; rot: number; crush: number; hand: "near" | "far" } | null => {
  if (t < 470 || t >= 775) return null;
  const s = state(t), j = solvePose(s.pose), far = false;
  const w = toWorld(s, far ? j.wF : j.wN), e = toWorld(s, far ? j.eF : j.eN);
  const ang = (Math.atan2(w[1] - e[1], w[0] - e[0]) * 180) / Math.PI; // forearm direction
  const crush = t < 484 ? 0.25 * sm(470, 476, t) : t < 606 ? 0.25 + 0.75 * sm(484, 491, t) : 1 - 0.85 * sm(606, 616, t);
  const rot = t < 478 ? lerp(-28, 0, ease.out((t - 470) / 8)) : t >= 606 && t < 640 ? -8 + Math.sin(t * 0.2) * 1.5 : (ang - 90) * 0.2;
  const dx = Math.cos((ang * Math.PI) / 180) * 10, dy = Math.sin((ang * Math.PI) / 180) * 10; // sits just past the wrist
  return { pos: [w[0] + dx, w[1] + dy], rot, crush, hand: far ? "far" : "near" };
};

// sound cues
const FOOTFALLS: number[] = (() => {
  const out: number[] = [];
  for (let f = 1; f < 270; f++) if (Math.floor(PH[f] * 2) !== Math.floor(PH[f - 1] * 2)) out.push(f);
  for (const s of STEPS) if (s.b - s.a > 2) out.push(s.b);
  for (let f = 776; f < FILM; f++) if (Math.floor(runPhase(f) * 2) !== Math.floor(runPhase(f - 1) * 2)) out.push(f);
  return out.sort((a, b) => a - b);
})();
/** his kicking (near) foot, world, during the door kick 532-548 (contact on the hatch at 540) */
const RUN_FALLS: number[] = (() => { const o: number[] = []; for (let f = 641; f < 768; f++) if (Math.floor((RUN_D[f] / perTurn(1)) * 2) !== Math.floor((RUN_D[f - 1] / perTurn(1)) * 2)) o.push(f); return o; })();
export const youKickFoot = (t: number): V | null => (t < 532 || t > 548 ? null : youFeet(t).near);
export const YOU_EVENTS = {
  footfalls: FOOTFALLS, // rim/path foot contacts (+ the run-away after 640, see runFootfalls)
  flinch: 8, // ducks at "FASTER."
  stumble: 262, rimGrab: 266, stop: 285,
  handOnHatch: 289, hatchGives: 294, pushHatch: 302,
  shock: 372, stepBack: 408,
  coinStartle: 455, rip: 470, coinKickWindup: 478, coinKick: 482, sill: 490,
  slamStepBack: [503, 507], doorKickWindup: 532, kneeChamber: 538, doorKick: 540, plant: 545, takeoff: 547, land: 561,
  joyJumps: [571, 589], joyLands: [582, 600], fistPumps: [574, 592], raise: 613, runAway: 640, stops: 768,
  runFootfalls: RUN_FALLS,
} as const;

// ------------------------------------------------------------------ drawing
/** sweat: drops flung back while sprinting, dripping while he pants */
const Sweat: React.FC<{ t: number }> = ({ t }) => {
  const drops: React.ReactNode[] = [];
  const add = (e: number, i: number, vx: number, vy: number, life: number) => {
    const a = t - e; if (a < 0 || a >= life) return;
    const h = youHead(e), x = h[0] + vx * a - 6, y = h[1] + 8 + vy * a + 0.7 * a * a;
    drops.push(<ellipse key={i} cx={x} cy={y} rx={4} ry={6} fill="#dfeeff" opacity={0.85 * (1 - a / life)} transform={`rotate(${-20} ${x} ${y})`} />);
  };
  const sprint = (f: number) => f < 225 || f >= 772;
  for (let e = Math.floor((t - 14) / 6) * 6; e <= t; e += 6) if (e >= 0 && sprint(e)) add(e, e, -4.5 - (e % 12 === 0 ? 1.5 : 0), -3, 14);
  for (let e = Math.floor((t - 20) / 10) * 10; e <= t; e += 10) if (e >= 230 && e < 330) add(e, 1000 + e, -0.6, 0.6, 18);
  return <g>{drops}</g>;
};

export const You: React.FC<{ t: number; sweat?: boolean }> = ({ t, sweat = true }) => {
  const s = state(t);
  return (
    <g>
      <g transform={`translate(${s.x} ${s.y}) scale(${visDir(s.dir)} 1)`}>
        <Hero x={0} y={0} s={S} pose={s.pose} look={LOOK_WHITE} shadow={s.air ? 0 : 0.3} />
      </g>
      {sweat && <Sweat t={t} />}
    </g>
  );
};
