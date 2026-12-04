// WHO SURVIVES THE AVALANCHE?  Cast dispatcher (INTEGRATOR-owned).
//   castTop.tsx    (agent CAST-TOP):    TALENT, OVERTHINKING, MOTIVATION -> topFigs(t), topSweat(t), TopHeld({t}) (props drawn after figures)
//   castBottom.tsx (agent CAST-BOTTOM): DISCIPLINE (+ his rope, clips, the grab, the dig-out), FEAR -> bottomFigs(t), bottomSweat(t), BottomHeld
import { V } from "../../kit/core";
import { Drop, Fig, figJoints } from "./rig";
import { Who } from "./tl";
import { topFigs, topSweat } from "./castTop";
import { bottomFigs, bottomSweat } from "./castBottom";

/** one figure on one frame. f.y is the root; climbers on the slope / tumbling set their own x, y, rot. Hidden: f.op = 0.
 *  buried: 0..1 how much of the body is under snow (snowfx draws the snow over it; HUD fades the tag). */
export type Actor = { who: Who; f: Fig; buried?: number };
export const actorsAt = (t: number): Actor[] => [...topFigs(t), ...bottomFigs(t)];
export const sweatAt = (t: number): Drop[] => [...topSweat(t), ...bottomSweat(t)];
export const headAt = (who: Who, t: number) => {
  const a = actorsAt(t).find((x) => x.who === who);
  if (!a) return { x: 0, y: 0, r: 0, top: 0, op: 0, feet: [0, 0] as V };
  const j = figJoints(a.f);
  const feet: V = [(j.footN[0] + j.footF[0]) / 2, Math.max(j.footN[1], j.footF[1])];
  return { x: j.head[0], y: j.head[1], r: j.headR, top: j.top[1], op: a.f.op * (1 - (a.buried ?? 0)), feet };
};
