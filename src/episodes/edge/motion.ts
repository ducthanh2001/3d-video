// World motion of every figure in "Edge" (metres, y up; see events.ts for the layout). Pure functions of the frame.
// Positions are piecewise-linear paths between keys; the walk/run phase is derived from the DISTANCE travelled, so planted
// feet never slide whatever the speed. The 2D drawing (poses, blindfolds, the badge) is figures.tsx.
import { clamp, ease, lerp } from "../../kit/core";
import { EDGE_X, GOLD_CENTER, QUEUE_Z, Q, YOU_DESK } from "./events";

export type V3 = [number, number, number];
export const G = 9.8 / 900; // m per frame^2 at 30 fps
export const V_WALK = 0.045; // m per frame (1.35 m/s)
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / Math.max(1e-6, b - a)));

/** piecewise-linear path through [frame, value] keys (holds outside) + the distance travelled since the first key */
type K = [number, number];
const path = (f: number, keys: K[]) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (f <= keys[i][0]) { const [f0, a] = keys[i - 1], [f1, b] = keys[i]; return lerp(a, b, (f - f0) / Math.max(1e-6, f1 - f0)); }
  return keys[keys.length - 1][1];
};
/** distance travelled along a 1D path from frame a to f (sum of |dx|) */
const travelled = (f: number, keys: K[], from = keys[0][0]) => {
  let d = 0, prev = path(from, keys);
  const end = Math.max(from, f);
  for (let g = from + 0.5; g <= end; g += 0.5) { const v = path(g, keys); d += Math.abs(v - prev); prev = v; }
  return d;
};

// ---------------------------------------------------------------- the blindfolded walkers
/** x keys of each walker up to the frame he leaves the lip (Q.stepOff[i]) */
const WALK_KEYS: K[][] = [0, 1, 2, 3].map((i) => [[0, EDGE_X - V_WALK * Q.stepOff[i]], [Q.stepOff[i], EDGE_X]] as K[]);
// walker 4: YOU holds him back by the arm (grab), he shrugs free and walks off
WALK_KEYS.push([[0, EDGE_X - V_WALK * 104 - 0.72], [Q.grab[0], EDGE_X - 0.72], [Q.grab[1] - 6, EDGE_X - 0.42], [Q.grab[1], EDGE_X - 0.36], [Q.stepOff[4], EDGE_X]]);
// walker 5: walks into YOU's block, pushes him to the lip, marches on the spot while YOU teeters, then walks past and off
export const W5_PUSH_END = 5.45;
WALK_KEYS.push([[0, -0.95], [156, 4.93], [Q.teeter[0], W5_PUSH_END], [Q.sidestep[1] - 4, W5_PUSH_END + 0.04], [Q.stepOff[5], EDGE_X]]);

/** a figure falling from the lip: forward drift + gravity; t = frames since the step-off */
const fallAt = (t: number, vx: number): { dx: number; dy: number } => ({ dx: vx * t * 0.8 + 0.25 * clamp(t / 6), dy: -0.5 * G * t * t - (t < 4 ? 0 : 0) });

export type WalkerState = {
  feet: V3; heading: 1 | -1;
  mode: "walk" | "march" | "fall" | "gone" | "gold";
  /** walk phase in turns (from distance), fall time, etc. */
  phase: number; t: number;
  /** blindfold: 1 = on the eyes, 0 = pulled off */
  blind: number;
  /** pulled back by YOU (walker 4 during the grab) 0..1 */
  held: number;
};
const PX_PER_M = 380 / 1.8;
export const walkPhase = (distM: number) => (distM * PX_PER_M) / (2 * 104); // kit walk: 2 * STRIDE px per turn
export const runPhase = (distM: number) => (distM * PX_PER_M) / ((176 * 0.84) / 0.36); // kit run: px per turn

/** where each of the six lands in the money (dx, dz from GOLD_CENTER), which way he faces, when he gets going, and his
 *  jump period (frames: 6 on the ground + the rest in the air, so a longer period = a higher jump) */
export const GOLD_SPOTS: { dx: number; dz: number; heading: 1 | -1; delay: number; P: number }[] = [
  { dx: -2.4, dz: -0.4, heading: 1, delay: 2, P: 24 }, { dx: -1.5, dz: 1.9, heading: 1, delay: 8, P: 22 }, { dx: -0.6, dz: -1.5, heading: -1, delay: 0, P: 26 },
  { dx: 0.5, dz: 1.3, heading: -1, delay: 6, P: 23 }, { dx: -1.2, dz: 0.4, heading: -1, delay: 11, P: 25 }, { dx: 0.2, dz: -0.3, heading: 1, delay: 4, P: 24 },
];
/** on the money: t = frames since he starts moving (sit < 3, pull the band off 3-10, get up 10-18, jump from 18).
 *  Returns the jump cycle frame tc (0-6 on the ground, crouched; 6..P in the air) and the lift of the feet (m). */
export const JUMP_FROM = 18, GROUND = 6;
export const goldJump = (i: number, t: number) => {
  const P = GOLD_SPOTS[i].P, tj = t - JUMP_FROM;
  if (tj < 0) return { tc: 3, lift: 0, P, jumping: false };
  const tc = (tj + 3) % P;
  if (tc < GROUND) return { tc, lift: 0, P, jumping: true };
  const ta = tc - GROUND, half = (P - GROUND) / 2;
  return { tc, lift: G * half * ta - 0.5 * G * ta * ta, P, jumping: true };
};
/** the frames he leaves the money (takeoffs), for the notes he throws */
export const goldTakeoffs = (i: number, until: number) => {
  const g = GOLD_SPOTS[i], out: number[] = [];
  for (let f = Q.laugh[0] + g.delay + JUMP_FROM + 3; f < until; f += g.P) out.push(f);
  return out;
};

export const walkerAt = (i: number, f: number, goldTopY: (x: number, z: number) => number): WalkerState => {
  const keys = WALK_KEYS[i], s = Q.stepOff[i];
  const blind = 1;
  if (f >= Q.dive[0] + 10) {
    const g = GOLD_SPOTS[i], x = GOLD_CENTER[0] + g.dx, z = GOLD_CENTER[2] + g.dz, t = f - Q.laugh[0] - g.delay;
    const off = sm(3, 7, t), up = sm(10, JUMP_FROM, t), jp = goldJump(i, t);
    return { feet: [x, goldTopY(x, z) - lerp(0.15, 0.03, up) + jp.lift, z], heading: g.heading, mode: "gold", phase: jp.tc, t, blind: 1 - off, held: 0 };
  }
  if (f < s) {
    const x = path(f, keys);
    const marching = i === 5 && f >= Q.teeter[0] && f < Q.sidestep[1] - 4;
    const ph = marching ? walkPhase(travelled(Q.teeter[0], keys)) + (f - Q.teeter[0]) / 34 : walkPhase(travelled(f, keys));
    const held = i === 4 ? sm(Q.grab[0], Q.grab[0] + 4, f) * (1 - sm(Q.grab[1] - 6, Q.grab[1], f)) : 0;
    return { feet: [x, 0, QUEUE_Z], heading: 1, mode: marching ? "march" : "walk", phase: ph, t: 0, blind, held };
  }
  const t = f - s, fl = fallAt(t, V_WALK);
  if (fl.dy < -4.5) return { feet: [EDGE_X + fl.dx, fl.dy, QUEUE_Z], heading: 1, mode: "gone", phase: 0, t, blind, held: 0 };
  return { feet: [EDGE_X + fl.dx, fl.dy, QUEUE_Z], heading: 1, mode: "fall", phase: walkPhase(travelled(s, keys)), t, blind, held: 0 };
};

// ---------------------------------------------------------------- YOU
export type YouMode =
  | "sit" | "stand" | "run" | "grab" | "shrugged" | "block" | "teeter" | "sidestep" | "kneel" | "crawl"
  | "rise" | "badge" | "throw" | "lookDown" | "top";
export type YouState = { feet: V3; heading: 1 | -1; mode: YouMode; phase: number; t: number; u: number; blind: number; badge: "neck" | "hand" | "thrown" };

// x and z keys for YOU over the whole film
const RUN_TO: V3 = [EDGE_X - 1.25, 0, 0.42]; // beside walker 4 (in front of the line, toward the camera)
const YX: K[] = [
  [0, YOU_DESK[0]], [Q.run[0], YOU_DESK[0]], [Q.run[1], RUN_TO[0]],
  // grab: he is dragged with walker 4 (stays 0.52 m behind his shoulder)
  [Q.grab[0], EDGE_X - 0.72 - 0.52], [Q.grab[1] - 6, EDGE_X - 0.42 - 0.52], [Q.grab[1], EDGE_X - 0.36 - 0.75],
  // shrugged off, he scrambles round in front of walker 5
  [Q.block[0] - 2, 5.35], [156, 5.35], [Q.teeter[0], W5_PUSH_END + 0.42], [Q.sidestep[0], W5_PUSH_END + 0.44],
  [Q.sidestep[1], 5.5], [Q.alone[0], 5.5], [Q.alone[0] + 24, 5.68], [Q.lookBack[1], 5.6],
  [Q.insert[0] + 24, 5.6], [Q.insert[1] - 4, 5.84], [Q.end, 5.84],
];
const YZ: K[] = [
  [0, YOU_DESK[2]], [Q.run[0], YOU_DESK[2]], [Q.run[1], RUN_TO[2]], [Q.grab[1], 0.42], [Q.block[0] - 2, 0.05], [Q.sidestep[0], 0.05],
  [Q.sidestep[1], 1.1], [Q.insert[0] + 24, 1.1], [Q.insert[1] - 4, 0.6], [Q.end, 0.6],
];
export const youX = (f: number) => path(f, YX);
export const youZ = (f: number) => path(f, YZ);
const dist2 = (a: number, b: number) => { let d = 0, px = youX(a), pz = youZ(a); for (let g = a + 0.5; g <= b; g += 0.5) { const x = youX(g), z = youZ(g); d += Math.hypot(x - px, z - pz); px = x; pz = z; } return d; };

export const youAt = (f: number): YouState => {
  const feet: V3 = [youX(f), 0, youZ(f)];
  const badge: YouState["badge"] = f < Q.badgeOff[0] + 14 ? "neck" : f < Q.throwBadge ? "hand" : "thrown";
  const blind = 1 - sm(Q.blindOff[0] + 4, Q.blindOff[1] - 2, f);
  const base = { feet, badge, blind };
  const at = (mode: YouMode, heading: 1 | -1, a: number, b: number, phase = 0) => ({ ...base, mode, heading, phase, t: f - a, u: clamp((f - a) / Math.max(1e-6, b - a)) });
  if (f < Q.standUp[0]) return at("sit", 1, 0, Q.standUp[0]);
  if (f < Q.run[0]) return at("stand", 1, Q.standUp[0], Q.run[0]);
  if (f < Q.run[1]) return at("run", 1, Q.run[0], Q.run[1], runPhase(dist2(Q.run[0], f)));
  if (f < Q.grab[1]) return at("grab", 1, Q.grab[0], Q.grab[1], walkPhase(dist2(Q.grab[0], f)));
  if (f < Q.block[0]) return at("shrugged", 1, Q.grab[1], Q.block[0], walkPhase(dist2(Q.grab[1], f)));
  if (f < Q.teeter[0]) return at("block", -1, Q.block[0], Q.teeter[0], walkPhase(dist2(Q.block[0], f)));
  if (f < Q.sidestep[0]) return at("teeter", -1, Q.teeter[0], Q.sidestep[0]);
  if (f < Q.sidestep[1]) return at("sidestep", 1, Q.sidestep[0], Q.sidestep[1]);
  if (f < Q.alone[0]) return at("kneel", 1, Q.sidestep[1], Q.alone[0]);
  if (f < Q.lookBack[0]) return at("crawl", 1, Q.alone[0], Q.lookBack[0]);
  if (f < Q.badgeOff[0]) return at("rise", -1, Q.lookBack[0], Q.badgeOff[0]);
  if (f < Q.throwBadge) return at("badge", -1, Q.badgeOff[0], Q.throwBadge);
  // (during the badge close-up he turns back to the edge and steps up to the lip, off screen)
  if (f < Q.insert[0] + 20) return at("throw", -1, Q.throwBadge, Q.insert[1]);
  if (f < Q.laugh[0]) return at("lookDown", 1, Q.insert[1], Q.laugh[0]);
  return at("top", 1, Q.laugh[0], Q.end);
};

/** where the thrown badge lies on the carpet (world) */
export const BADGE_REST: V3 = [4.75, 0.005, 1.25];
