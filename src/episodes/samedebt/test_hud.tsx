// Preview composition owned by the HUD agent (SDHudTest in Root.tsx): the HUD over a dummy two-lane stage
// (lane boxes, ground line, rock circles from the contract, house boxes, cyan head dots = the bubble anchors).
// props {thumb: true} shows the thumbnail text over the frame-520 dummy stage instead.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { V } from "../../kit/core";
import { DREAM, HOME, LANES, LANE_H, LaneId, debtAt, groundY, rockR, rockX } from "./tl";
import { Heads, HudSvg, Hud, ThumbText } from "./hud";

const HEAD_UP = 250; // dummy figure height (ground -> head centre)
const head = (lane: LaneId, x: number): V => [x, groundY(x) - HEAD_UP + LANES[lane].y0];
const dummyHeads = (t: number): Heads => {
  const rx = rockX("hold", t), r = rockR(debtAt("hold", t));
  return {
    runMan: t < 40 ? head("run", 330) : head("run", 70),
    runWoman: t < 40 ? head("run", 380) : head("run", 600),
    holdMan: head("hold", Math.max(60, rx - r - 75)),
    holdWoman: head("hold", Math.max(110, rx - r - 20)),
  };
};
const Lane: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const y0 = LANES[lane].y0, d = debtAt(lane, t), r = rockR(d), x = rockX(lane, t);
  const pts = [0, 380, 960, 1080].map((gx) => `${gx},${groundY(gx) + y0}`).join(" ");
  return (
    <g>
      <rect x={0} y={y0} width={1080} height={LANE_H} fill={lane === "run" ? "#1a0f10" : "#1a1610"} />
      <polyline points={pts} fill="none" stroke="#666" strokeWidth={4} />
      <rect x={HOME.x0} y={HOME.roofY + y0} width={HOME.x1 - HOME.x0} height={700 - HOME.roofY} fill="none" stroke="#555" strokeWidth={3} />
      {lane === "hold" && <rect x={DREAM.x0} y={DREAM.roofY + y0} width={DREAM.x1 - DREAM.x0} height={300 - DREAM.roofY} fill="none" stroke="#776" strokeDasharray="10 8" strokeWidth={3} />}
      {r > 0 && <circle cx={x} cy={groundY(x) - r + y0} r={r} fill="#333" stroke="#777" strokeWidth={3} />}
    </g>
  );
};
export const SDHudTest: React.FC<{ thumb?: boolean }> = ({ thumb = false }) => {
  const f = useCurrentFrame();
  const t = thumb ? 520 : f;
  const heads = dummyHeads(t);
  return (
    <AbsoluteFill style={{ background: "#08080a" }}>
      <HudSvg>
        <Lane lane="run" t={t} />
        <Lane lane="hold" t={t} />
        {(Object.values(heads) as V[]).map((h, i) => <circle key={i} cx={h[0]} cy={h[1]} r={30} fill="#2fd0ff" opacity={0.8} />)}
        {thumb ? <ThumbText /> : <Hud t={t} heads={heads} />}
      </HudSvg>
    </AbsoluteFill>
  );
};
