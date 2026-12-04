// SAME SALARY test composition owned by agent CAST-EARN (SSEarnTest in Root.tsx). Edit freely; nobody else touches this file.
// Top: the EARN lane as in the film. Bottom: the same lane with debug guides (counter plate box, pour mouths, frame number).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { SSAllDefs, BG, LaneView } from "./scene";
import { LANES, POUR_MOUTH } from "./tl";

export const SSEarnTest: React.FC = () => {
  const t = useCurrentFrame();
  const dy = 1085 - LANES.earn.y0;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <SSAllDefs />
        <LaneView lane="earn" t={t} />
        <g transform={`translate(0 ${dy})`}><LaneView lane="earn" t={t} coins={false} /></g>
        <g transform="translate(0 1085)" fill="none" strokeWidth={2}>
          <rect x={485} y={463} width={230} height={84} stroke="#0f0" />
          <rect x={900} y={418} width={150} height={42} stroke="#0ff" />
          <circle cx={POUR_MOUTH[0]} cy={POUR_MOUTH[1]} r={6} stroke="#f0f" />
          <circle cx={POUR_MOUTH[0] - 34} cy={POUR_MOUTH[1] - 10} r={6} stroke="#ff0" />
        </g>
        <text x={20} y={1880} fill="#fff" fontSize={40} fontFamily="monospace">{t}</text>
      </svg>
    </AbsoluteFill>
  );
};
