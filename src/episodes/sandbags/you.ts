// YOU, the hero in the balloon basket. Authored in BASKET-LOCAL metres (floor centre = origin, Y up, rim at 1.1),
// placed in the world with basketToWorld. Motion = sparse pose keys (inherit unspecified fields from the previous key),
// interpolated with a monotone cubic (no overshoot, eases in/out at extremes), then built into joints with two-bone IK.
// Secondary layers: breathing, knee dips when the basket jerks, a tremor on the knife hand in the silence.
import { BAGS, CUT, DROP, basketToWorld } from "./tl";
import { P, Pose, JOINTS, V3, add, sub, mul, norm, cross, len, ik2 } from "./rig";

// ---- fixed basket-local anchors
export const VALVE: V3 = [0.35, 1.9, 0.0];
/** where each sandbag hangs on the OUTER rim (bag centre, basket-local) before it is grabbed: 0, 1 on the front wall, 2 on the right wall */
export const BAG_REST_LOCAL: V3[] = [[-0.3, 0.86, 0.76], [0.3, 0.86, 0.76], [0.76, 0.86, -0.22]];
const RIM = 1.1, IN = 0.62; // rim height, inner face of the walls

type K = {
  t: number;
  pel: V3; yaw: number; lean: number; roll: number; tw: number; // pelvis, facing, torso pitch fwd, side roll (+ = toward right), shoulder twist
  hd: number; hy: number; // head: forward tilt from vertical (- = looking up), head yaw vs body
  hL: V3; hR: V3; fL: V3; fR: V3; // hand + foot targets
  pL: V3; pR: V3; // elbow poles in body frame [side(out), up, fwd]
};
const NUM = ["yaw", "lean", "roll", "tw", "hd", "hy"] as const;
const VEC = ["pel", "hL", "hR", "fL", "fR", "pL", "pR"] as const;

// helpers to write keys
const ELB: V3 = [0.45, -0.35, -0.3]; // default elbow pole: out, down, back
const ELB_UP: V3 = [0.5, -0.1, 0.15]; // reaching up: elbow out to the side
const ELB_OUT: V3 = [0.6, 0.0, 0.0]; // pushing on the rim / leaning over: elbows out
/** both hands gripping a bag whose centre is c, hands on its sides along the horizontal right-vector of yaw */
const grip = (c: V3, yaw: number, w = 0.15): { hL: V3; hR: V3 } => {
  const r: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
  return { hL: add(add(c, mul(r, -w)), [0, 0.07, 0]), hR: add(add(c, mul(r, w)), [0, 0.07, 0]) };
};
const ft = (x: number, z: number, y = 0.03): V3 => [x, y, z];

const RAW: (Partial<K> & { t: number })[] = [
  // ---------- 0-54 hook: right hand pulling the valve, leaning into it, looking up at the envelope
  { t: 0, pel: [0.0, 0.875, 0.15], yaw: 0.3, lean: 0.1, roll: 0.14, tw: 0.05, hd: -0.6, hy: 0.1, hL: [-0.3, 0.86, 0.26], hR: VALVE, fL: ft(-0.16, 0.2), fR: ft(0.15, 0.08), pL: ELB, pR: ELB_UP },
  { t: 14, pel: [0.01, 0.86, 0.15], lean: 0.14, roll: 0.17, hL: [-0.32, 0.84, 0.24] },
  { t: 28, pel: [0.0, 0.875, 0.15], lean: 0.1, roll: 0.14, hL: [-0.3, 0.86, 0.26] },
  { t: 38, pel: [0.01, 0.86, 0.16], lean: 0.15, roll: 0.17, hd: -0.65 },
  // ~40 the rope jerks the basket back: hand torn off the valve, a stumble back, right foot steps back to catch him
  { t: 44, pel: [-0.02, 0.78, 0.02], yaw: 0.2, lean: -0.2, roll: -0.05, tw: -0.1, hd: 0.15, hy: 0, hL: [-0.55, 1.1, 0.12], hR: [0.5, 1.2, -0.02], fR: ft(0.18, -0.16), pL: ELB_OUT, pR: ELB_OUT },
  { t: 49, pel: [0.0, 0.84, 0.06], lean: 0.12, roll: 0.0, tw: 0, hd: 0.25, hL: [-0.36, 0.92, 0.2], hR: [0.36, 0.95, 0.18], pL: ELB, pR: ELB },
  { t: 54, pel: [0.02, 0.87, 0.1], yaw: 0.25, lean: 0.03, hd: -0.2, fR: ft(0.16, 0.02), hL: [-0.3, 0.86, 0.2], hR: [0.32, 0.9, 0.16] },
  // ---------- 54-70 looks up high at the goal glow, hand back on the valve for a short pull (burn 60-72)
  { t: 58, pel: [0.02, 0.875, 0.12], yaw: 0.3, lean: 0.06, roll: 0.12, hd: -0.8, hR: VALVE, pR: ELB_UP },
  { t: 70, pel: [0.0, 0.88, 0.13], lean: 0.04, roll: 0.12, hd: -0.85, hR: VALVE },
  // ---------- 72-100 bag 1: reach over the front rim, heave it in, squat + wind-up to the right, swing out front-left, release 88
  { t: 72, pel: [-0.18, 0.84, 0.3], yaw: 0, lean: 0.65, roll: 0, tw: 0, hd: 0.9, hy: 0, ...grip(BAG_REST_LOCAL[0], 0, 0.13), fL: ft(-0.3, 0.3), fR: ft(-0.02, 0.22), pL: ELB_OUT, pR: ELB_OUT },
  { t: 77, pel: [-0.16, 0.8, 0.2], yaw: -0.15, lean: 0.25, hd: 0.5, ...grip([-0.24, 1.2, 0.5], -0.15), pL: ELB, pR: ELB },
  { t: 82, pel: [-0.08, 0.68, 0.1], yaw: -0.45, lean: 0.55, tw: -0.55, hd: 0.55, ...grip([0.14, 0.58, 0.22], -1.0), fL: ft(-0.32, 0.25), fR: ft(0.08, 0.02) },
  { t: 85, pel: [-0.15, 0.82, 0.2], lean: 0.35, tw: 0.0, hd: 0.2, ...grip([-0.22, 0.98, 0.5], -0.45) },
  { t: 88, pel: [-0.24, 0.9, 0.28], yaw: -0.5, lean: 0.32, tw: 0.3, hd: -0.05, ...grip([-0.58, 1.44, 0.66], -0.6), pL: ELB_OUT, pR: ELB_OUT },
  { t: 93, pel: [-0.25, 0.85, 0.3], lean: 0.5, tw: 0.2, hd: 0.7, hL: [-0.62, 1.12, 0.6], hR: [-0.32, 1.12, 0.62] },
  { t: 100, pel: [-0.16, 0.87, 0.25], yaw: -0.2, lean: 0.35, tw: 0, hd: 0.85, hL: [-0.4, RIM + 0.01, IN], hR: [0.0, RIM + 0.01, IN], fL: ft(-0.3, 0.22), fR: ft(0.0, 0.12) },
  // ---------- 108-148 the voice: freezes upright, then leans over the front rim to look down (blocked by the floor)
  { t: 106, pel: [-0.14, 0.88, 0.24], lean: 0.25, hd: 0.6 },
  { t: 110, pel: [-0.12, 0.9, 0.22], yaw: -0.1, lean: 0.02, hd: 0.0, hy: 0.25, hL: [-0.36, RIM + 0.01, IN], hR: [0.04, RIM + 0.01, IN] },
  { t: 114, pel: [-0.1, 0.9, 0.24], hy: 0.0 },
  { t: 122, pel: [-0.08, 0.895, 0.36], yaw: 0, lean: 0.9, hd: 1.25, hL: [-0.42, RIM + 0.01, IN + 0.02], hR: [0.26, RIM + 0.01, IN + 0.02], fL: ft(-0.24, 0.3), fR: ft(0.08, 0.28), pL: ELB_OUT, pR: ELB_OUT },
  { t: 134, pel: [-0.06, 0.9, 0.38], lean: 0.98, hd: 1.35, hy: -0.2 },
  { t: 144, pel: [-0.07, 0.9, 0.38], lean: 0.95, hd: 1.3, hy: 0.15 },
  // ---------- 150-172 bag 2: faster, front-right, release 162
  { t: 150, pel: [0.16, 0.85, 0.3], yaw: 0, lean: 0.65, tw: 0, hd: 0.9, hy: 0, ...grip(BAG_REST_LOCAL[1], 0, 0.13), fL: ft(0.02, 0.24), fR: ft(0.3, 0.28) },
  { t: 154, pel: [0.14, 0.8, 0.2], yaw: 0.15, lean: 0.25, hd: 0.45, ...grip([0.24, 1.2, 0.5], 0.15), pL: ELB, pR: ELB },
  { t: 157, pel: [0.08, 0.67, 0.1], yaw: 0.45, lean: 0.55, tw: 0.55, hd: 0.5, ...grip([-0.14, 0.58, 0.22], 1.0), fL: ft(-0.1, 0.04), fR: ft(0.32, 0.25) },
  { t: 159, pel: [0.15, 0.82, 0.2], lean: 0.35, tw: 0.0, hd: 0.2, ...grip([0.22, 0.98, 0.5], 0.45) },
  { t: 162, pel: [0.24, 0.9, 0.28], yaw: 0.5, lean: 0.32, tw: -0.3, hd: -0.05, ...grip([0.58, 1.44, 0.66], 0.6), pL: ELB_OUT, pR: ELB_OUT },
  { t: 166, pel: [0.25, 0.85, 0.3], lean: 0.5, tw: -0.2, hd: 0.7, hL: [0.32, 1.12, 0.62], hR: [0.6, 1.12, 0.6] },
  { t: 172, pel: [0.2, 0.86, 0.2], yaw: 0.6, lean: 0.3, tw: 0, hd: 0.6, hL: [0.1, 1.0, 0.45], hR: [0.5, 1.0, 0.3], pL: ELB, pR: ELB },
  // ---------- 180-200 bag 3: on the right wall, desperate, thrown over the back-right corner, release 190
  { t: 176, pel: [0.3, 0.84, 0.0], yaw: 1.4, lean: 0.4, hd: 0.6 },
  { t: 180, pel: [0.34, 0.85, -0.14], yaw: Math.PI / 2, lean: 0.7, tw: 0, hd: 0.9, ...grip(BAG_REST_LOCAL[2], Math.PI / 2, 0.13), fL: ft(0.3, 0.06), fR: ft(0.32, -0.26), pL: ELB_OUT, pR: ELB_OUT },
  { t: 183, pel: [0.24, 0.79, -0.1], yaw: 1.7, lean: 0.25, hd: 0.4, ...grip([0.5, 1.2, -0.2], 1.7), pL: ELB, pR: ELB },
  { t: 186, pel: [0.16, 0.67, -0.04], yaw: 2.0, lean: 0.55, tw: 0.5, hd: 0.5, ...grip([0.02, 0.6, -0.08], 2.7), fL: ft(0.22, 0.14), fR: ft(0.3, -0.24) },
  { t: 190, pel: [0.24, 0.9, -0.24], yaw: 2.3, lean: 0.35, tw: -0.25, hd: -0.05, ...grip([0.62, 1.44, -0.66], 2.1), pL: ELB_OUT, pR: ELB_OUT },
  { t: 194, pel: [0.24, 0.84, -0.22], lean: 0.5, tw: 0, hd: 0.6, hL: [0.54, 1.12, -0.5], hR: [0.3, 1.1, -0.6] },
  // ---------- 196-232 full burn: back to the valve; 205-219 hanging off the valve, hand on knee, chest heaving
  { t: 199, pel: [0.12, 0.86, 0.08], yaw: 0.6, lean: 0.15, roll: 0.05, tw: 0, hd: -0.3, hL: [-0.15, 0.9, 0.3], hR: VALVE, fL: ft(-0.08, 0.16), fR: ft(0.24, -0.06), pL: ELB, pR: ELB_UP },
  { t: 205, pel: [0.1, 0.875, 0.09], yaw: 0.55, lean: 0.12, roll: 0.0, hd: -0.5 },
  { t: 211, pel: [0.08, 0.87, 0.1], lean: 0.32, roll: -0.18, hd: 0.9, hL: [-0.05, 0.7, 0.36], pL: ELB_OUT },
  { t: 219, pel: [0.08, 0.87, 0.1], lean: 0.34, roll: -0.2, hd: 0.95 },
  { t: 232, pel: [0.08, 0.855, 0.12], lean: 0.3, roll: -0.15, hd: 0.8, hR: VALVE },
  // ---------- 219-285 stays leaning on the front rim (camera below)
  { t: 240, pel: [0.0, 0.87, 0.3], yaw: 0, lean: 0.75, roll: 0, hd: 1.1, hL: [-0.3, RIM + 0.01, IN], hR: [0.3, RIM + 0.01, IN], fL: ft(-0.16, 0.22), fR: ft(0.14, 0.2), pL: ELB_OUT, pR: ELB_OUT },
  { t: 262, pel: [0.0, 0.87, 0.31], lean: 0.8, hd: 1.2, hy: -0.15 },
  { t: 284, pel: [0.0, 0.875, 0.32], lean: 0.8, hd: 1.15, hy: 0.1 },
  // ---------- 288-316 "LET GO.": over the rim, right hand reaching down open toward the holders
  { t: 292, pel: [0.02, 0.9, 0.38], lean: 0.98, hd: 1.4, hy: 0, hL: [-0.3, RIM + 0.01, IN + 0.02], hR: [0.2, 0.72, 0.88], fL: ft(-0.14, 0.28), fR: ft(0.16, 0.3), pR: [0.4, 0.1, -0.1] },
  { t: 304, pel: [0.02, 0.9, 0.39], lean: 1.0, hR: [0.18, 0.68, 0.9] },
  { t: 314, pel: [0.02, 0.9, 0.38], lean: 0.98, hR: [0.2, 0.72, 0.88] },
  // ---------- 320-352 listens, slowly straightens, resolve
  { t: 324, pel: [0.0, 0.88, 0.32], lean: 0.75, hd: 1.15, hR: [0.3, RIM + 0.01, IN], pR: ELB_OUT },
  { t: 346, pel: [-0.02, 0.88, 0.26], lean: 0.45, hd: 0.8 },
  { t: 352, pel: [-0.04, 0.9, 0.22], yaw: -0.2, lean: 0.1, hd: 0.3, hL: [-0.34, RIM + 0.01, IN - 0.04], hR: [0.3, 0.88, 0.32], pR: ELB },
  // ---------- 354-362 draws the knife from the right hip; 362-366 leans over the gamer corner, cut 366
  { t: 356, pel: [-0.06, 0.88, 0.2], yaw: -0.35, lean: 0.12, hd: 0.5, hR: [0.17, 0.87, 0.3] },
  { t: 360, pel: [-0.16, 0.89, 0.22], yaw: -0.6, lean: 0.3, hd: 0.8, hR: [-0.02, 1.25, 0.42], hL: [-IN, RIM + 0.01, 0.22], fL: ft(-0.36, 0.14), fR: ft(-0.12, 0.34), pL: ELB_OUT, pR: [0.5, 0.1, -0.2] },
  { t: 363, pel: [-0.3, 0.9, 0.3], yaw: -Math.PI / 4, lean: 0.85, hd: 1.25, hR: [-0.58, 1.05, 0.74], fL: ft(-0.42, 0.18), fR: ft(-0.18, 0.4), pR: [0.5, 0.2, 0.0] },
  { t: 366, pel: [-0.32, 0.91, 0.32], lean: 0.95, hd: 1.35, hR: [-0.71, 0.66, 0.71], pR: [0.6, 0.0, -0.1] },
  // the basket jumps: knees buckle, right hand (knife) grabs the front rim, recovers
  { t: 370, pel: [-0.24, 0.8, 0.24], lean: 0.6, hd: 0.6, hR: [-0.28, RIM + 0.01, IN], pR: ELB_OUT },
  { t: 378, pel: [-0.14, 0.87, 0.18], yaw: -0.3, lean: 0.25, hd: 0.5, fL: ft(-0.32, 0.12), fR: ft(-0.02, 0.24) },
  // 380-400 the jealous one yanks: a stagger toward the right
  { t: 388, pel: [0.0, 0.85, 0.18], yaw: 0.1, lean: 0.35, roll: 0.1, hd: 0.7, hL: [-0.2, RIM + 0.01, IN], hR: [0.2, RIM + 0.01, IN], fL: ft(-0.16, 0.16), fR: ft(0.16, 0.18) },
  { t: 398, pel: [0.06, 0.88, 0.2], yaw: 0.3, lean: 0.25, roll: 0, hd: 0.6 },
  // 404-414 over the jealous corner, cut 414
  { t: 408, pel: [0.26, 0.9, 0.26], yaw: Math.PI / 4, lean: 0.8, hd: 1.2, hL: [0.24, RIM + 0.01, IN], hR: [0.74, 1.08, 0.5], fL: ft(0.1, 0.34), fR: ft(0.38, 0.12), pR: [0.5, 0.2, 0.0] },
  { t: 411, pel: [0.31, 0.905, 0.31], lean: 0.92, hd: 1.3, hR: [0.73, 1.0, 0.62] },
  { t: 414, pel: [0.32, 0.91, 0.32], lean: 0.95, hd: 1.35, hR: [0.71, 0.66, 0.71], pR: [0.6, 0.0, -0.1] },
  { t: 418, pel: [0.24, 0.8, 0.24], lean: 0.6, hd: 0.6, hR: [IN, RIM + 0.01, 0.26], pR: ELB_OUT },
  { t: 425, pel: [0.14, 0.87, 0.14], yaw: 0.5, lean: 0.25, hd: 0.4, fL: ft(-0.02, 0.24), fR: ft(0.3, 0.06) },
  // ---------- 426-462 turns to the back wall and looks down at the hooded holder (self corner side, -z)
  { t: 434, pel: [0.04, 0.88, -0.2], yaw: Math.PI * 0.95, lean: 0.55, hd: 1.0, hL: [0.26, RIM + 0.01, -IN], hR: [-0.3, RIM + 0.01, -IN], fL: ft(0.18, -0.1), fR: ft(-0.1, -0.16), pL: ELB_OUT, pR: ELB_OUT },
  { t: 446, pel: [0.02, 0.9, -0.34], yaw: Math.PI, lean: 0.85, hd: 1.3, fL: ft(0.14, -0.24), fR: ft(-0.12, -0.26) },
  { t: 460, pel: [0.02, 0.9, -0.36], lean: 0.9, hd: 1.35 },
  // 462 shock: the upper body jerks back, knife hand drops loose, left hand clamps the rim
  { t: 465, pel: [0.02, 0.88, -0.28], lean: 0.4, hd: 0.9, hR: [-0.32, 0.88, -0.3], pR: ELB },
  // 466-489 the balloon is dragged down: pulled over the rim, knees giving
  { t: 478, pel: [0.02, 0.84, -0.34], lean: 0.75, hd: 1.25, hL: [0.22, RIM + 0.01, -IN] },
  { t: 488, pel: [0.02, 0.86, -0.38], lean: 0.9, hd: 1.3, hR: [-0.2, 0.9, -0.5] },
  // ---------- 489-540 silence: knife on the last rope at the self corner, shaking, breathing
  { t: 496, pel: [0.0, 0.9, -0.42], lean: 0.98, hd: 1.4, hL: [0.3, RIM + 0.01, -IN], hR: [-0.02, 0.64, -0.71], pR: [0.6, 0.0, -0.1], fL: ft(0.14, -0.3), fR: ft(-0.12, -0.32) },
  { t: 520, pel: [0.0, 0.9, -0.42], lean: 0.98, hd: 1.42 },
  { t: 538, pel: [0.0, 0.905, -0.43], lean: 1.0, hd: 1.42, hR: [-0.02, 0.67, -0.71] },
  // ---------- 540 the cut: thrown down by the acceleration (deep crouch), knife dropped
  { t: 540, hR: [-0.02, 0.6, -0.72] },
  { t: 547, pel: [0.0, 0.56, -0.24], lean: 0.6, hd: 0.7, hL: [0.3, RIM - 0.02, -IN], hR: [-0.3, 0.55, -0.1], pR: ELB, fL: ft(0.16, -0.22), fR: ft(-0.14, -0.26) },
  { t: 554, pel: [0.0, 0.62, -0.18], yaw: Math.PI * 0.75, lean: 0.5, hd: 0.4, hL: [0.3, 0.7, -0.1], hR: [-0.25, 0.7, -0.05], pL: ELB, fL: ft(0.2, -0.12), fR: ft(-0.12, -0.24) },
  // 556-585 rises tall, arms wide from 560, chest open to the sunrise
  { t: 562, pel: [0.0, 0.84, -0.04], yaw: 0.25, lean: -0.05, hd: -0.15, hL: [-0.58, 1.3, 0.12], hR: [0.58, 1.3, 0.12], pL: [0.0, -0.6, -0.2], pR: [0.0, -0.6, -0.2], fL: ft(-0.18, 0.0), fR: ft(0.16, -0.06) },
  { t: 570, pel: [0.0, 0.895, 0.0], yaw: 0, lean: -0.15, hd: -0.4, hL: [-0.7, 1.6, 0.06], hR: [0.7, 1.6, 0.06], fL: ft(-0.17, 0.04), fR: ft(0.17, 0.0) },
  { t: 583, pel: [0.0, 0.9, 0.01], lean: -0.17, hd: -0.45, hL: [-0.71, 1.63, 0.05], hR: [0.71, 1.63, 0.05] },
  // ---------- 585-600 back to the burner, pulls the valve = frame 0 (loop)
  { t: 591, pel: [0.01, 0.87, 0.12], yaw: 0.25, lean: 0.06, roll: 0.08, hd: -0.4, hL: [-0.34, 0.9, 0.24], hR: [0.36, 1.7, 0.06], pL: ELB, pR: ELB_UP, fL: ft(-0.16, 0.16), fR: ft(0.15, 0.06) },
];

// resolve inheritance
const KEYS: K[] = [];
for (const r of RAW) KEYS.push({ ...(KEYS[KEYS.length - 1] ?? {}), ...r } as K);
KEYS.push({ ...KEYS[0], t: 600 }); // loop: 600 == 0
for (let i = 1; i < KEYS.length; i++) if (KEYS[i].t <= KEYS[i - 1].t) throw new Error("you.ts keys out of order at " + KEYS[i].t);

// monotone cubic (Fritsch-Carlson-like): zero slope at holds / extremes, so contacts stay exact and nothing overshoots
const slope = (ys: number[], ts: number[], i: number) => {
  if (i === 0 || i === ys.length - 1) return 0;
  const d0 = (ys[i] - ys[i - 1]) / (ts[i] - ts[i - 1]), d1 = (ys[i + 1] - ys[i]) / (ts[i + 1] - ts[i]);
  if (d0 === 0 || d1 === 0 || Math.sign(d0) !== Math.sign(d1)) return 0;
  const m = (ys[i + 1] - ys[i - 1]) / (ts[i + 1] - ts[i - 1]);
  return Math.sign(m) * Math.min(Math.abs(m), 3 * Math.abs(d0), 3 * Math.abs(d1));
};
const TS = KEYS.map((k) => k.t);
const seg = (t: number) => { let i = 0; while (i < KEYS.length - 2 && t >= KEYS[i + 1].t) i++; return i; };
const herm = (ys: number[], i: number, t: number) => {
  const t0 = TS[i], t1 = TS[i + 1], h = t1 - t0, u = Math.min(1, Math.max(0, (t - t0) / h));
  const m0 = slope(ys, TS, i) * h, m1 = slope(ys, TS, i + 1) * h;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * m1;
};
// pre-split channels into scalar tracks
const TRACK: Record<string, number[]> = {};
for (const n of NUM) TRACK[n] = KEYS.map((k) => k[n]);
for (const v of VEC) for (let c = 0; c < 3; c++) TRACK[v + c] = KEYS.map((k) => k[v][c]);
const ch = (name: string, t: number) => { const tt = ((t % 600) + 600) % 600; return herm(TRACK[name], seg(tt), tt); };
const chV = (name: string, t: number): V3 => [ch(name + 0, t), ch(name + 1, t), ch(name + 2, t)];

// ---- secondary layers
const dipAt = (t: number, at: number, a: number, w = 3) => { const u = t - at; return u < 0 ? 0 : -a * (u / w) * Math.exp(1 - u / w); };
const kneeDip = (t: number) => {
  let d = dipAt(t, 42, 0.03, 2);
  for (const b of BAGS) d += dipAt(t, b.release + 8, 0.035, 3); // the rope jerks the basket back after each throw
  d += dipAt(t, CUT.gamer, 0.07, 2.5) + dipAt(t, CUT.jealous, 0.07, 2.5) + dipAt(t, DROP, 0.05, 2);
  return d;
};
/** breathing: amplitude (m of chest rise) and rate per section */
const breath = (t: number) => {
  let amp = 0.006, per = 70;
  if (t >= 203 && t < 245) { const k = t < 210 ? (t - 203) / 7 : t > 230 ? Math.max(0, (245 - t) / 15) : 1; amp += 0.024 * k; per = 70 - 48 * k; }
  if (t >= 462 && t < 540) { amp = 0.016; per = 30; }
  return amp * Math.sin((2 * Math.PI * t) / per);
};
const tremor = (t: number): V3 => {
  if (t < 489 || t >= 541) return [0, 0, 0];
  const k = Math.min(1, (t - 489) / 10) * (t > 530 ? 1.4 : 1);
  const a = 0.007 * k;
  return [a * Math.sin(t * 2.7), a * 0.8 * Math.sin(t * 3.9 + 1.3), a * Math.sin(t * 3.3 + 2.1)];
};

const UP: V3 = [0, 1, 0];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const hor = (yaw: number): V3 => [Math.sin(yaw), 0, Math.cos(yaw)];
const rgt = (yaw: number): V3 => [Math.cos(yaw), 0, -Math.sin(yaw)];

/** YOU in basket-local metres */
export const youPoseLocal = (t: number): Pose => {
  const yaw = ch("yaw", t), lean = ch("lean", t), roll = ch("roll", t), tw = ch("tw", t);
  const hd = ch("hd", t + 2), hy = ch("hy", t + 2); // the head leads by 2 frames
  const pel = add(chV("pel", t), [0, kneeDip(t), 0]);
  const f = hor(yaw), r = rgt(yaw);
  const dir = norm(add(add(mul(UP, Math.cos(lean) * Math.cos(roll)), mul(f, Math.sin(lean))), mul(r, Math.sin(roll))));
  const b = breath(t);
  const chest = add(pel, mul(dir, P.torso + b * 0.6));
  let rc = rgt(yaw + tw); rc = norm(sub(rc, mul(dir, dot(rc, dir))));
  const fc = norm(cross(rc, dir));
  const sc = add(sub(chest, mul(dir, 0.03)), mul(UP, b * 0.5));
  const shL = add(sc, mul(rc, -P.shoulderW)), shR = add(sc, mul(rc, P.shoulderW));
  const neck = add(chest, mul(dir, P.neck));
  const hf = hor(yaw + tw + hy);
  const head = add(neck, mul(norm(add(mul(UP, Math.cos(hd)), mul(hf, Math.sin(hd)))), P.headR + 0.03));
  // arms
  const arm = (sh: V3, hand: V3, pole: V3, side: number) => {
    const pw = add(add(add(sh, mul(rc, side * pole[0])), mul(UP, pole[1])), mul(fc, pole[2]));
    return ik2(sh, hand, P.upperArm, P.foreArm, pw);
  };
  const hRt = add(chV("hR", t), tremor(t));
  const aL = arm(shL, chV("hL", t), chV("pL", t), -1), aR = arm(shR, hRt, chV("pR", t), 1);
  // legs: automatic foot lift while a foot travels
  const foot = (n: string): V3 => {
    const a = chV(n, t), p0 = chV(n, t - 1.5), p1 = chV(n, t + 1.5);
    const v = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) / 3;
    return [a[0], a[1] + Math.min(0.1, v * 1.6), a[2]];
  };
  const hipL = add(pel, mul(r, -P.hipW)), hipR = add(pel, mul(r, P.hipW));
  const leg = (hip: V3, ftp: V3, out: number) => {
    const fl = hor(yaw + out); const pole = add(lerpMid(hip, ftp), mul(fl, 1.0));
    return ik2(hip, ftp, P.thigh, P.shin, pole);
  };
  const lL = leg(hipL, foot("fL"), -0.25), lR = leg(hipR, foot("fR"), 0.25);
  return {
    pelvis: pel, chest, neck, head, shL, elL: aL.mid, haL: aL.end, shR, elR: aR.mid, haR: aR.end,
    hipL, knL: lL.mid, ftL: lL.end, hipR, knR: lR.mid, ftR: lR.end,
  };
};
const lerpMid = (a: V3, b: V3): V3 => mul(add(a, b), 0.5);

const toW = (p: V3, t: number): V3 => basketToWorld(p, t) as V3;
/** YOU in world metres */
export const youPose = (t: number): Pose => { const l = youPoseLocal(t); const o = {} as Pose; for (const j of JOINTS) o[j] = toW(l[j], t); return o; };
export const youHead = (t: number): V3 => toW(youPoseLocal(t).head, t);
export const youHandL = (t: number): V3 => toW(youPoseLocal(t).haL, t);
export const youHandR = (t: number): V3 => toW(youPoseLocal(t).haR, t);

// ---- props
const bagLocal = (t: number): V3 => { const p = youPoseLocal(t); return add(mul(add(p.haL, p.haR), 0.5), [0, -0.07, 0]); };
/** the sandbag YOU is holding (grab..release) and its centre (world); null when his hands are empty */
export const heldBag = (t: number): { i: number; pos: V3 } | null => {
  for (let i = 0; i < BAGS.length; i++) if (t >= BAGS[i].grab && t < BAGS[i].release) return { i, pos: toW(bagLocal(t), t) };
  return null;
};
/** world position + velocity (m/frame) of bag i at the moment it leaves his hands - for the props flight */
export const bagRelease = (i: number): { pos: V3; vel: V3 } => {
  const r = BAGS[i].release; const a = toW(bagLocal(r - 1.5), r - 1.5), b = toW(bagLocal(r - 0.01), r - 0.01);
  return { pos: b, vel: mul(sub(b, a), 1 / 1.49) };
};
const KNIFE_DROP = 545;
/** the knife: pos = grip (world), dir = blade direction (unit, world). Drawn from the right hip at 354-362, dropped on the
 *  basket floor at 545 (lies there, visible, to the end). Hidden before 356. */
export const knife = (t: number): { pos: V3; dir: V3; visible: boolean } => {
  if (t < 356) return { pos: toW([0.17, 0.85, 0.28], t), dir: [0, -1, 0], visible: false };
  if (t < KNIFE_DROP) {
    const p = youPoseLocal(t); const fore = norm(sub(p.haR, p.elR));
    // while slashing / holding on the rope the blade points down, otherwise it continues the forearm
    const down = (t >= 362 && t <= 368) || (t >= 410 && t <= 416) || (t >= 492 && t < KNIFE_DROP) ? 0.6 : 0;
    const d = norm(add(mul(fore, 1 - down), mul([0, -1, 0], down)));
    return { pos: toW(p.haR, t), dir: norm(sub(toW(add(p.haR, d), t), toW(p.haR, t))), visible: true };
  }
  // falls to the basket floor (the basket is accelerating up, so it hits fast)
  const p0 = youPoseLocal(KNIFE_DROP).haR; const u = Math.min(1, (t - KNIFE_DROP) / 5);
  const pos: V3 = [p0[0], 0.02 + (p0[1] - 0.02) * (1 - u * u), p0[2] * 0.85];
  const dir = norm([1, -0.6 * (1 - u), 0.3]);
  return { pos: toW(pos, t), dir: norm(sub(toW(add(pos, dir), t), toW(pos, t))), visible: true };
};
/** true while his hand is on the burner valve */
export const burnerHand = (t: number) => (t >= 0 && t < 40) || (t >= 58 && t < 71) || (t >= 199 && t < 233) || t >= 597;

/** debug: hand-to-target misses (m) - used by the preview to catch unreachable keys */
export const _reach = (t: number) => {
  const p = youPoseLocal(t);
  return { L: len(sub(p.haL, chV("hL", t))), R: len(sub(p.haR, add(chV("hR", t), tremor(t)))) };
};
