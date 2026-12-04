// WHO SURVIVES THE AVALANCHE? test composition owned by agent CAST-TOP (AVTopTest in Root.tsx). Edit freely; nobody else touches this file.
// Draws a plain reference slope + ledges + DISCIPLINE's grab point + the avalanche front under the real scene (in case world/snow are stubs).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { AVAllDefs, BG, WorldView } from "./scene";
import { camTransform } from "./cam";
import { LEDGES, OUT, SUMMIT, climbS, frontS, surf } from "./tl";

const RefSlope: React.FC<{ t: number }> = ({ t }) => {
  const a = surf(-200), b = surf(4400), f = frontS(t), fp = surf(Math.max(0, f));
  return (
    <g transform={camTransform(t)}>
      <path d={`M${SUMMIT[0] + 900} ${SUMMIT[1]} L${SUMMIT[0]} ${SUMMIT[1]} L${b[0]} ${b[1]} L${b[0]} ${b[1] + 800} L${SUMMIT[0] + 900} ${b[1] + 800} Z`} fill="#3a4658" />
      <path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke="#8a9ab0" strokeWidth={3} />
      {LEDGES.map((l, i) => <rect key={i} x={l.x0} y={l.y} width={l.x1 - l.x0} height={14} fill="#8a9ab0" />)}
      <circle cx={surf(climbS(t))[0]} cy={surf(climbS(t))[1]} r={8} fill="none" stroke="#ff3b30" strokeWidth={3} />
      {f > 0 && <path d={`M${fp[0]} ${fp[1]} l${OUT[0] * 300} ${OUT[1] * 300}`} stroke="#ff3b30" strokeWidth={4} strokeDasharray="10 8" />}
    </g>
  );
};

export const AVTopTest: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <AVAllDefs />
        <RefSlope t={t} />
        <WorldView t={t} />
        <text x={30} y={80} fill="#fff" fontSize={48} fontFamily="monospace">{t}</text>
      </svg>
    </AbsoluteFill>
  );
};
