// SAME SALARY. TWO COUPLES.  Cast dispatcher (INTEGRATOR-owned). Each lane's acting lives in its own file:
//   castEarn.ts (agent CAST-EARN): earnFigs(t): Fig[]  + EarnHeld (sacks / props in hands, drawn after the figures) + earnSweat(t)
//   castFix.ts  (agent CAST-FIX):  fixFigs(t): Fig[]   + FixHeld + fixSweat(t)
import { Drop, Fig, FigId, figJoints } from "./rig";
import { LaneId } from "./tl";
import { earnFigs, earnSweat } from "./castEarn";
import { fixFigs, fixSweat } from "./castFix";

export const figsAt = (lane: LaneId, t: number): Fig[] => (lane === "earn" ? earnFigs(t) : fixFigs(t));
export const sweatAt = (lane: LaneId, t: number): Drop[] => (lane === "earn" ? earnSweat(t) : fixSweat(t));
/** head of one figure (lane-local): bubbles point here */
export const headAt = (lane: LaneId, id: FigId, t: number) => {
  const f = figsAt(lane, t).find((g) => g.id === id)!;
  const j = figJoints(f);
  return { x: j.head[0], y: j.head[1], r: j.headR, top: j.top[1] };
};
