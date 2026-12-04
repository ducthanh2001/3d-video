// WHO SURVIVES TO THE TOP?  The camera v8 (INTEGRATOR-owned; generated from tl.ts geometry): world point (cx, cy) at screen centre, zoom z.
// Reveal tilt down the whole mountain; one held CLOSE-UP per climber (bottom -> up); cutaways to the rolling ball; the smash; follow the chunks;
// a CONTINUOUS follow of the climbing pair (both kept in frame) with a zoom on the bleeding hand; the shelf + trophy at dawn.
import { V } from "../../kit/core";
import { loopT } from "./tl";

export type Cam = { cx: number; cy: number; z: number };
type CK = [number, number, number, number];
const KEYS: CK[] = [
  [-40, 1250, 380, 1.6],
  [0, 1250, 380, 1.6],  // frame 0: CLOSE on the cornice cracking (top of the serac)
  [20, 1180, 480, 1.25],
  [48, 669, 1301, 0.62],  // tilt DOWN the whole mountain: the serac, the ball rolling
  [74, -72, 1814, 0.62],  // the shelf + the SUCCESS trophy, then down the face: names pop as each climber passes
  [104, -1268, 3494, 0.62],
  [122, -1370, 3572, 1.4],  // FEAR close-up: clinging to the little tree, screaming
  [192, -1370, 3572, 1.45],
  [206, -1152, 3261, 1.4],  // DISCIPLINE close-up: harness, clip, CLIP IN
  [278, -1152, 3261, 1.45],
  [287, 603, 1316, 0.9],  // cut UP: the ball rolling, bigger
  [298, 582, 1345, 0.9],
  [310, -923, 2933, 1.4],  // OVERTHINKING close-up: looks down, what if
  [382, -923, 2933, 1.45],
  [394, -688, 2597, 1.4],  // MOTIVATION close-up: NO PROBLEM, rushes up
  [458, -659, 2556, 1.42],
  [466, 85, 1764, 0.8],  // cut UP: the ball rolling over the shelf lip, huge
  [478, 30, 1764, 0.8],
  [490, -464, 2278, 1.4],  // TALENT close-up: turns down, FOLLOW ME
  [545, -464, 2278, 1.42],
  [572, -477, 2273, 1.25],  // he climbs fast
  [588, -389, 2134, 0.8],  // tension: the giant ball rolling right at him
  [600, -424, 2233, 0.82],
  [612, -470, 2339, 0.9],  // DROP: the smash
  [632, -953, 3013, 0.95],  // chunks knock OVERTHINKING off
  [648, -1172, 3291, 1.0],  // DISCIPLINE clipped in, holds
  [668, -1380, 3592, 1.1],  // FEAR at his tree: I TOLD YOU! GO BACK!
  [688, -1380, 3592, 1.1],
  [704, -874, 2859, 1.25],  // CONTINUOUS climb: both in frame
  [730, -823, 2787, 1.3],
  [752, -795, 2747, 1.3],
  [762, -936, 3016, 2.1],  // ZOOM on DISCIPLINE's bleeding hand on the rock: KEEP GOING.
  [798, -823, 2854, 2.1],
  [812, -675, 2575, 1.3],
  [840, -618, 2494, 1.3],
  [850, -649, 2538, 1.3],
  [862, -778, 2721, 1.3],
  [890, -767, 2707, 1.3],
  [915, -698, 2608, 1.3],
  [945, -584, 2445, 1.3],
  [980, -451, 2255, 1.3],
  [1015, -318, 2065, 1.3],
  [1050, -185, 1875, 1.3],
  [1068, 18, 1614, 1.05],  // over the lip onto the shelf
  [1100, 68, 1594, 1.15],  // the SUCCESS trophy lifted at dawn
  [1196, 68, 1584, 1.18],
  [1215, 1250, 380, 1.6],  // (= frame 0)
];
const smo = (u: number) => u * u * (3 - 2 * u);
export const camAt = (t: number): Cam => {
  const tt = loopT(t);
  let i = 0;
  while (i < KEYS.length - 1 && tt > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[Math.min(i + 1, KEYS.length - 1)];
  const u = b[0] === a[0] ? 0 : smo(Math.min(1, Math.max(0, (tt - a[0]) / (b[0] - a[0]))));
  return { cx: a[1] + (b[1] - a[1]) * u, cy: a[2] + (b[2] - a[2]) * u, z: a[3] + (b[3] - a[3]) * u };
};
/** the one shake of the film: the DROP (600, the smash) */
export const shakeAt = (t: number): V => { const k = loopT(t) - 600; if (k < 0 || k > 16) return [0, 0]; const a = 11 * Math.exp(-k / 5); return [a * Math.sin(k * 2.3), a * 0.6 * Math.cos(k * 3.1)]; };
export const camTransform = (t: number) => {
  const c = camAt(t), [sx, sy] = shakeAt(t);
  return `translate(${(540 + sx).toFixed(2)} ${(960 + sy).toFixed(2)}) scale(${c.z.toFixed(5)}) translate(${(-c.cx).toFixed(2)} ${(-c.cy).toFixed(2)})`;
};
export const toScreen = (t: number, p: V): V => { const c = camAt(t); return [540 + (p[0] - c.cx) * c.z, 960 + (p[1] - c.cy) * c.z]; };
