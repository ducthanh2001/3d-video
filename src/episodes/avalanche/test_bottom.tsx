// WHO SURVIVES THE AVALANCHE? test composition owned by agent CAST-BOTTOM (AVBottomTest in Root.tsx). Edit freely; nobody else touches this file.
// Placeholder face / rock / bolts (WORLD draws the real ones), the full scene, then BottomOverSnow, plus a gold marker at grabPoint(t).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { AVAllDefs, BG, WorldView } from "./scene";
import { camTransform } from "./cam";
import { ANCHORS_S, FEAR_ROCK_S, OUT, SNOW, SUMMIT, surf } from "./tl";
import { BottomOverSnow, grabPoint } from "./castBottom";

const P = (s: number, n = 0) => { const p = surf(s); return [p[0] + OUT[0] * n, p[1] + OUT[1] * n]; };
export const AVBottomTest: React.FC = () => {
  const t = useCurrentFrame();
  const a = surf(-200), b = surf(4400), rc = P(FEAR_ROCK_S, 62), g = grabPoint(t);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <AVAllDefs />
        <g transform={camTransform(t)}>
          <path d={`M${a[0]} ${a[1]} L${SUMMIT[0]} ${SUMMIT[1]} L3000 ${SUMMIT[1]} L3000 5000 L${b[0]} ${b[1]} Z`} fill={SNOW} opacity={0.35} />
          <circle cx={rc[0]} cy={rc[1]} r={72} fill="#2c2a30" />
          {ANCHORS_S.map((s) => { const p = P(s, 2); return <circle key={s} cx={p[0]} cy={p[1]} r={5} fill="#aaa" />; })}
        </g>
        <WorldView t={t} />
        <g transform={camTransform(t)}>
          <BottomOverSnow t={t} />
          {t >= 545 && t <= 750 && <circle cx={g[0]} cy={g[1]} r={7} fill="none" stroke="gold" strokeWidth={3} />}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
