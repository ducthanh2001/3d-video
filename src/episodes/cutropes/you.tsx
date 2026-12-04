// YOU: the man in the dark basket of the unlit balloon, out over the abyss. Owned by the "you" agent.
// He stands on the basket floor (root = foot point, hidden by the basket front the integrator layers ABOVE him), faces LEFT
// toward the cliff, and keeps his hands on the ropes where they reach the basket's left side.
// Everything is a pure function of the frame t. Hand targets are written in the BASKET frame (origin = (BASKET.x, rimY),
// y down) so they ride the basket's jolts; rope grips are recomputed every frame from the live rope line.
import React from "react";
import { Hero, LOOK_WHITE, Pose, solvePose } from "../../kit/hero";
import { V, clamp, ease, lerp } from "../../kit/core";
import { anticipate } from "../../kit/motion";
import { ATTACH, BASKET, CUT, RopeId, S, STAKES, STAKE_TOP, basketY } from "./tl";

/** foot point below the rim (basket floor, hidden) and the root's x offset from BASKET.x */
const FOOT = 96, RX = 16;
/** where his hand closes on the burner's blast valve (basket frame). Props: draw the valve handle here (see youValve). */
export const VALVE: V = [24, -158];

type Hand = V | { r: RopeId; d: number; dy?: number };
/** a key pose: hip (local units: x forward, up = height above the feet), torso lean, head tilt (+ = down), hands in basket frame */
type Spec = { hx: number; hu: number; lean: number; head: number; n: Hand; f: Hand; eN?: number; eF?: number };
type Key = { at: number; s: Spec; mv?: number; e?: "io" | "out" | "ant" | "in"; bow?: number };

/** a point on a rope, `d` px out from its basket attach point toward its stake, in the basket frame */
const ropeGrip = (r: RopeId, d: number, t: number, dy = 0): V => {
  const rim = basketY(t), ax = BASKET.x - BASKET.w / 2 + ATTACH[r][0], ay = rim + ATTACH[r][1];
  const dx = STAKES[r].x - ax, dyy = STAKE_TOP - ay, L = Math.hypot(dx, dyy);
  return [ax + (dx / L) * d - BASKET.x, ay + (dyy / L) * d - rim + dy];
};
const handAt = (h: Hand, t: number): V => (Array.isArray(h) ? h : ropeGrip(h.r, h.d, t, h.dy));

// ---------------------------------------------------------------- key poses
const RIM_HU = 84; // hip height that puts the hip ~30 px below the rim (only chest + head above it)
const sp = (o: Partial<Spec> & { n: Hand; f: Hand }): Spec => ({ hx: 0, hu: RIM_HU, lean: 10, head: 0, ...o });

// 0-75 pleading: chest up, near hand reaching to the cliff (palm out), far hand clutching the JOB rope
const PLEAD_A = sp({ lean: 6, head: -14, n: [-112, -44], f: { r: "job", d: 10 } });
const PLEAD_B = sp({ lean: 13, head: -20, hu: RIM_HU + 3, n: [-128, -60], f: { r: "job", d: 10 } });
// 75-138 clutching: hunched over the rim, both hands on the ropes, eyes on the saw
const CLUTCH = sp({ lean: 32, head: 10, hu: RIM_HU - 4, n: { r: "job", d: 18 }, f: { r: "love", d: 8 } });
// 138 the JOB rope whips out of his near hand
const LOST1 = sp({ lean: 18, head: 16, hu: RIM_HU - 6, n: [-138, -76], f: { r: "love", d: 8 } });
const GRAB1 = sp({ lean: 38, head: 34, hu: RIM_HU - 10, n: { r: "love", d: 20 }, f: { r: "friends", d: 6 } });
const UP1 = sp({ lean: 34, head: -26, hu: RIM_HU - 4, n: { r: "love", d: 20 }, f: { r: "friends", d: 6 } });
// 152-210 confused: lifts the near hand off the rope and stares at it
const LOOKHAND = sp({ lean: 30, head: 44, hu: RIM_HU - 2, n: [-112, -16], f: { r: "friends", d: 6 } });
const LOOKROPE = sp({ lean: 36, head: 4, hu: RIM_HU - 2, n: { r: "love", d: 20 }, f: { r: "friends", d: 6 } });
// 225-300 pleading again, weaker
const PLEAD2_A = sp({ lean: 26, head: -8, hu: RIM_HU - 4, n: [-118, -12], f: { r: "friends", d: 6 } });
const PLEAD2_B = sp({ lean: 34, head: 14, hu: RIM_HU - 8, n: [-104, 10], f: { r: "friends", d: 6 } });
// 300 the LOVE rope goes, he nearly falls back, then lunges for the last rope
const FALLBACK = sp({ lean: -12, head: -30, hu: RIM_HU - 6, n: [-30, -150], f: [-70, -24], eN: -1 });
const GRAB2 = sp({ lean: 44, head: 20, hu: RIM_HU - 12, n: { r: "friends", d: 24 }, f: { r: "friends", d: 8 } });
// 330-420 holds still, watching them
const WATCH = sp({ lean: 40, head: -10, hu: RIM_HU - 6, n: { r: "friends", d: 24 }, f: { r: "friends", d: 8 } });
// 430 looks UP at the pilot flame
const LOOKUP = sp({ lean: 33, head: -70, hu: RIM_HU - 4, n: { r: "friends", d: 24 }, f: { r: "friends", d: 8 } });
// 440-500 lets go with the near hand and reaches up to the valve
const LETGO = sp({ lean: 36, head: -50, hu: RIM_HU - 3, n: [-86, 8], f: { r: "friends", d: 8 }, eN: -1 });
const ONVALVE = sp({ lean: 40, head: -34, hu: RIM_HU, n: VALVE, f: { r: "friends", d: 8 }, eN: -1 });
// 534 the last rope whips away; 534-539 he coils (anticipation squat), 540 yanks the valve with his whole body
const COIL = sp({ lean: 48, head: -30, hu: RIM_HU - 16, n: [VALVE[0] - 4, VALVE[1] + 6], f: [-66, 4], eN: -1 });
const PULL = sp({ hx: 50, lean: 20, head: -16, hu: RIM_HU + 8, n: [VALVE[0] + 20, VALVE[1] + 98], f: [-52, 2] });
// 548-600 stands tall, calm, then one fist up toward the dawn
const TALL = sp({ hx: 80, lean: -3, head: -16, hu: RIM_HU + 22, n: [-70, -4], f: [-48, 2] });
const TALL_LOAD = sp({ hx: 80, lean: 4, head: -6, hu: RIM_HU + 16, n: [-82, -32], f: [-48, 2], eN: -1 });
const FIST = sp({ hx: 80, lean: -6, head: -24, hu: RIM_HU + 24, n: [-96, -206], f: [-48, 2], eN: -1 });
// 600-675 one calm look back down at the cliff, then forward/up
const LOOKBACK = sp({ hx: 80, lean: 14, head: 34, hu: RIM_HU + 18, n: [-74, 0], f: [-52, 2] });
const FORWARD = sp({ hx: 80, lean: -2, head: -18, hu: RIM_HU + 22, n: [-70, -2], f: [-48, 2] });

const KEYS: Key[] = [
  { at: 0, s: PLEAD_A },
  { at: 6, s: PLEAD_B, mv: 7, e: "ant" }, // "PLEASE." (bubble from 8)
  { at: 26, s: PLEAD_A, mv: 9 },
  { at: 36, s: PLEAD_B, mv: 7, e: "ant" }, // "DON'T."
  { at: 58, s: PLEAD_A, mv: 10 },
  { at: 74, s: CLUTCH, mv: 9, e: "ant" },
  { at: 138, s: LOST1, mv: 3, e: "out" }, // SNAP: the rope tears out of his hand
  { at: 141, s: GRAB1, mv: 5, e: "out", bow: 0.2 }, // grabs the remaining ropes, looks down (knees buckle = overlay)
  { at: 149, s: UP1, mv: 6 }, // looks up
  { at: 158, s: LOOKHAND, mv: 9 }, // ...then at his own hand
  { at: 182, s: LOOKROPE, mv: 9 }, // back on the rope, eyes along it to the cliff
  { at: 222, s: PLEAD2_A, mv: 10, e: "ant" },
  { at: 262, s: PLEAD2_B, mv: 14 }, // the arm sinks: weaker
  { at: 300, s: FALLBACK, mv: 4, e: "out" }, // second jerk: thrown back
  { at: 306, s: GRAB2, mv: 6, e: "out", bow: 0.18 },
  { at: 326, s: WATCH, mv: 12 },
  { at: 431, s: LOOKUP, mv: 9, e: "ant" },
  { at: 441, s: LETGO, mv: 10 },
  { at: 456, s: ONVALVE, mv: 30, bow: -0.18 }, // slow reach up (lands 486, holds through the silence)
  { at: 534, s: COIL, mv: 5, e: "out" },
  { at: 539, s: PULL, mv: 4, e: "out" }, // DROP 540: the yank lands at 543
  { at: 549, s: TALL, mv: 12 },
  { at: 570, s: TALL_LOAD, mv: 5 },
  { at: 575, s: FIST, mv: 8, e: "out" },
  { at: 602, s: LOOKBACK, mv: 14 },
  { at: 642, s: FORWARD, mv: 14 },
];

/** sound cues (frames) */
export const YOU_EVENTS = {
  plead1: 6, plead2: 36, clutch: 74, ropeTorn1: 138, grab1: 141, thrownBack: 300, grab2: 306,
  lookUp: 431, letGo: 441, valveTouch: 486, ropeTorn3: 534, valvePull: 540, standTall: 549, fist: 578, lookBack: 602,
} as const;

// ---------------------------------------------------------------- solving
const EASE = { io: ease.inOut, out: ease.out, in: ease.in, ant: (u: number) => anticipate(u, 0.14, 0.3) };
type Resolved = { hx: number; hu: number; lean: number; head: number; n: V; f: V; eN: number; eF: number };
const resolve = (s: Spec, t: number): Resolved => ({ hx: s.hx, hu: s.hu, lean: s.lean, head: s.head, n: handAt(s.n, t), f: handAt(s.f, t), eN: s.eN ?? 1, eF: s.eF ?? 1 });
const bowed = (a: V, b: V, u: number, bow: number): V => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, h = 4 * u * (1 - u) * bow * L;
  return [a[0] + dx * u + (dy / L) * h, a[1] + dy * u - (dx / L) * h];
};
const blend = (a: Resolved, b: Resolved, u: number, uc: number, bow: number): Resolved => ({
  hx: lerp(a.hx, b.hx, u), hu: lerp(a.hu, b.hu, u), lean: lerp(a.lean, b.lean, u), head: lerp(a.head, b.head, u),
  n: bowed(a.n, b.n, uc, bow), f: bowed(a.f, b.f, uc, bow), eN: uc < 0.5 ? a.eN : b.eN, eF: uc < 0.5 ? a.eF : b.eF,
});
const keyed = (t: number): Resolved => {
  if (t <= KEYS[0].at) return resolve(KEYS[0].s, t);
  for (let i = 1; i < KEYS.length; i++) {
    const k = KEYS[i], mv = k.mv ?? 6;
    if (t < k.at) return resolve(KEYS[i - 1].s, t);
    if (t < k.at + mv) {
      const p = (t - k.at) / mv, u = EASE[k.e ?? "io"](p);
      return blend(resolve(KEYS[i - 1].s, t), resolve(k.s, t), u, clamp(u, 0, 1), k.bow ?? 0.08);
    }
  }
  return resolve(KEYS[KEYS.length - 1].s, t);
};

/** a body reaction that peaks `tau` frames after `at` and fades (knees buckling when the basket jerks) */
const bump = (t: number, at: number, tau: number) => { const u = (t - at) / tau; return u <= 0 ? 0 : u * Math.exp(1 - u); };
/** the boss's saw strokes he flinches at (75-138), every 14 f */
const SAW = { from: 78, to: 136, period: 14 };

const living = (t: number, r: Resolved): Resolved => {
  let { hu, lean, head } = r;
  // breathing: fast and shallow while afraid, slow and deep in the silence, calm after
  const fear = t < 300 ? 1 : t < 330 ? 1 - (t - 300) / 30 : 0;
  const rate = lerp(0.1, 0.26, fear), amp = t >= 489 && t < 534 ? 2.6 : lerp(1.4, 2, fear);
  const br = Math.sin(t * rate);
  hu += br * amp; lean += br * 0.8;
  // flinch at each saw stroke: a quick duck, a slower recovery
  if (t >= SAW.from && t < SAW.to + 10) {
    const k = Math.floor((t - SAW.from) / SAW.period), at = SAW.from + k * SAW.period;
    if (at <= SAW.to) { const b = bump(t, at, 2.5); hu -= 5 * b; lean += 3 * b; head += 7 * b; }
  }
  // the basket jerks up under him: knees buckle, then he recovers (inertia, no camera shake)
  const j1 = bump(t, CUT.job, 4), j2 = bump(t, CUT.love, 4);
  hu -= 20 * j1 + 22 * j2; head += 8 * j1;
  // the final rise: a soft g-force dip, then he straightens
  if (t >= 542) hu -= 8 * bump(t, 544, 6);
  return { ...r, hu: Math.max(66, hu), lean, head };
};

export type YouRoot = { x: number; y: number; flip: boolean; rot: number };
/** foot point (world), facing left */
export const youRoot = (t: number): YouRoot => ({ x: BASKET.x + RX, y: basketY(t) + FOOT, flip: true, rot: 0 });

const toLocal = (root: YouRoot, w: V): V => [(root.x - w[0]) / S, (w[1] - root.y) / S];
const toWorld = (root: YouRoot, l: V): V => [root.x - l[0] * S, root.y + l[1] * S];

/** the kit pose for frame t */
export const youPose = (t: number): Pose => {
  const r = living(t, keyed(t)), root = youRoot(t), rim = basketY(t);
  const base: Pose = { hip: [r.hx, -r.hu], lean: r.lean, head: r.head, hN: [0, 0], hF: [0, 0], fN: [-24, 0], fF: [-46, 0] };
  const sh = solvePose(base).sh;
  const rel = (b: V): V => { const l = toLocal(root, [BASKET.x + b[0], rim + b[1]]); return [l[0] - sh[0], l[1] - sh[1]]; };
  // elbows: the kit takes one bend sign for both arms; use the near arm's (the one that acts)
  return { ...base, hN: rel(r.n), hF: rel(r.f), elbow: r.eN };
};

/** head centre (world) */
export const youHead = (t: number): V => toWorld(youRoot(t), solvePose(youPose(t)).head);
/** wrists (world): near = the acting hand (reach / valve / fist), far = the rope hand */
export const youHands = (t: number): { near: V; far: V } => {
  const j = solvePose(youPose(t)), root = youRoot(t);
  return { near: toWorld(root, j.wN), far: toWorld(root, j.wF) };
};
/** where the valve lever is (world) at frame t: rest at VALVE, pulled down with his hand 539-548, back up after */
export const youValve = (t: number): V => {
  const rim = basketY(t), pull = clamp((t - 539) / 4) * (1 - clamp((t - 549) / 12));
  return [BASKET.x + VALVE[0] + 20 * ease.out(pull), rim + VALVE[1] + 98 * ease.out(pull)];
};

export const You: React.FC<{ t: number }> = ({ t }) => {
  const root = youRoot(t);
  return <Hero x={root.x} y={root.y} s={S} flip={root.flip} rot={root.rot} pose={youPose(t)} look={LOOK_WHITE} shadow={0} />;
};
