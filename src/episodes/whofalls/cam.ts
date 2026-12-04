// WHO FALLS FIRST?  The camera v4 (INTEGRATOR-owned): world point (cx, cy) at the screen centre (540, 960), zoom z.
// WIDE master = both pillar tops in the upper part of the frame + the spikes visible at the bottom; a CLOSE-UP on each beat's
// character; the camera FOLLOWS falls down; the drop pulls back to the WIDE. Keys smoothstep between them.
import { V } from "../../kit/core";
import { loopT } from "./tl";

export type Cam = { cx: number; cy: number; z: number };
type CK = [number, number, number, number]; // [frame, cx, cy, z]
const W: [number, number, number] = [800, 1450, 0.72]; // WIDE: x 50..1550, y 117..2783 (tops at screen y ~636, spikes ~1752)
const KEYS: CK[] = [
  [-40, ...W],
  [0, ...W],
  [46, ...W],               // intro: tags pop under the feet; the right team is winning
  [64, 1300, 900, 1.5],     // TALENT close-up: "TOO EASY."
  [90, 1290, 900, 1.5],
  [112, 270, 900, 1.5],     // MOTIVATION close-up (his burst, then BORING)
  [186, 250, 900, 1.5],
  [198, 215, 900, 1.45],    // he lets go and turns back toward the rock
  [218, 1430, 900, 1.5],    // EXCUSES close-up (TALENT, cocky one-handed, also in frame)
  [298, 1420, 900, 1.5],
  [318, 1170, 900, 1.6],    // OVERTHINKING close-up
  [372, 1180, 900, 1.6],
  [394, 540, 890, 1.45],    // UNFOCUSED + the firefly
  [476, 600, 900, 1.45],
  [500, 650, 1700, 1.1],    // follow his fall
  [526, 720, 2280, 1.0],
  [556, 380, 900, 1.5],     // DISCIPLINE alone (effort, cracking rock)
  [626, 420, 920, 1.68],
  [644, 1300, 900, 1.6],    // TALENT show-off "WATCH THIS."
  [670, 1290, 900, 1.6],
  [682, 500, 990, 1.7],     // the lip breaks
  [702, 540, 1080, 1.5],    // he hangs
  [726, 330, 1000, 1.25],   // silence: MOTIVATION + the tail + DISCIPLINE
  [806, 340, 1000, 1.36],
  [815, 800, 1000, 0.84],   // DROP + STRUGGLE (fast pull-out right after the stomp so TALENT is in frame for WHAT?!): MOTIVATION (~400), DISCIPLINE hanging (~570), TALENT (~1300) all in frame
  [870, 800, 1000, 0.84],
  [912, ...W],              // the win, the dawn
  [1080, ...W],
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
/** the one shake of the film: the DROP (810), mild */
export const shakeAt = (t: number): V => { const k = loopT(t) - 810; if (k < 0 || k > 14) return [0, 0]; const a = 9 * Math.exp(-k / 4.5); return [a * Math.sin(k * 2.3), a * 0.6 * Math.cos(k * 3.1)]; };
export const camTransform = (t: number) => {
  const c = camAt(t), [sx, sy] = shakeAt(t);
  return `translate(${(540 + sx).toFixed(2)} ${(960 + sy).toFixed(2)}) scale(${c.z.toFixed(5)}) translate(${(-c.cx).toFixed(2)} ${(-c.cy).toFixed(2)})`;
};
export const toScreen = (t: number, p: V): V => { const c = camAt(t); return [540 + (p[0] - c.cx) * c.z, 960 + (p[1] - c.cy) * c.z]; };
