// WHO SURVIVES THE AVALANCHE? test composition owned by agent WORLD (AVWorldTest in Root.tsx). Edit freely; nobody else touches this file.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { AVAllDefs, BG, WorldView } from "./scene";
import { camTransform } from "./cam";
import { ORDER, SPOT, surf, groundY, WHITE, INK } from "./tl";

/** white placeholder bodies at each climber's spot (readability check only) */
const Markers: React.FC<{ t: number }> = ({ t }) => (
  <g transform={camTransform(t)}>
    {ORDER.map((w) => {
      const [x] = surf(SPOT[w]); const y = groundY(x);
      return <g key={w}><rect x={x - 7} y={y - 78} width={14} height={78} rx={6} fill={WHITE} stroke={INK} strokeWidth={3} /><circle cx={x} cy={y - 92} r={13} fill={WHITE} stroke={INK} strokeWidth={3} /></g>;
    })}
  </g>
);

export const AVWorldTest: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <AVAllDefs />
        <WorldView t={t} snow={false} cast={false} />
        <Markers t={t} />
      </svg>
    </AbsoluteFill>
  );
};
