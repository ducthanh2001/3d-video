// WHO FALLS FIRST?  Cast dispatcher (INTEGRATOR-owned).
//   castLeft.tsx  (agent CAST-LEFT):  leftFigs(t): Actor[], leftGrips(t): Grip[], leftSweat(t), LeftHeld({t}) = props + effort marks drawn after figures
//   castRight.tsx (agent CAST-RIGHT): rightFigs(t), rightGrips(t), rightSweat(t), RightHeld
import { V } from "../../kit/core";
import { Drop, Fig, figJoints } from "./rig";
import { Who } from "./tl";
import { leftFigs, leftGrips, leftSweat } from "./castLeft";
import { rightFigs, rightGrips, rightSweat } from "./castRight";

/** one figure on one frame. f.y is the root (ground point under the hip); falling figures set their own y. Hidden: f.op = 0. */
export type Actor = { who: Who; f: Fig };
/** a figure's hands on the rope (0-2 WORLD points lying on the rope). holding = the rope passes through these hands.
 *  looped = the rope is looped round the wrist (procrastination). The rope agent orders holders along the rope. */
export type Grip = { who: Who; hands: V[]; holding: boolean; looped?: boolean };
export const actorsAt = (t: number): Actor[] => [...leftFigs(t), ...rightFigs(t)];
export const gripsAt = (t: number): Grip[] => [...leftGrips(t), ...rightGrips(t)];
export const sweatAt = (t: number): Drop[] => [...leftSweat(t), ...rightSweat(t)];
export const headAt = (who: Who, t: number) => {
  const a = actorsAt(t).find((x) => x.who === who)!;
  const j = figJoints(a.f);
  return { x: j.head[0], y: j.head[1], r: j.headR, top: j.top[1], op: a.f.op };
};
