// WHO SURVIVES THE AVALANCHE? test composition owned by agent HUD (AVHudTest in Root.tsx). Edit freely; nobody else touches this file.
// Draws a debug slope + the HUD's snowball approximation + the anchors under the real WorldView, then the HUD.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { AVAllDefs, BG, WorldView } from "./scene";
import { Hud } from "./hud";
import { camTransform } from "./cam";
import { ANCHORS_S, BOUNCE, OUT, SUMMIT, loopT, rBall, sBall, surf } from "./tl";

const Debug: React.FC<{ t: number }> = ({ t }) => {
  const tt = loopT(t), r = rBall(t), p = surf(sBall(t));
  let lift = 0;
  for (const [a, b] of BOUNCE) if (tt >= a && tt <= b) { const u = (tt - a) / (b - a); lift = 4 * u * (1 - u) * (1.6 * r + 260); }
  const c = [p[0] + OUT[0] * (r + lift), p[1] + OUT[1] * (r + lift)];
  const e = surf(4200);
  return (
    <g transform={camTransform(t)}>
      <path d={`M${SUMMIT[0] + 900} ${SUMMIT[1]} L${SUMMIT[0]} ${SUMMIT[1]} L${e[0]} ${e[1]} L${e[0]} ${e[1] + 3000} L${SUMMIT[0] + 900} ${e[1] + 3000} Z`} fill="#5f7088" />
      {ANCHORS_S.map((s) => <circle key={s} cx={surf(s)[0]} cy={surf(s)[1]} r={10} fill="#ccc" />)}
      {tt >= 0 && tt < 300 && <circle cx={c[0]} cy={c[1]} r={r} fill="#9fb0c8" stroke="#fff" strokeWidth={3} />}
    </g>
  );
};
export const AVHudTest: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <AVAllDefs />
        <Debug t={t} />
        <WorldView t={t} />
        <Hud t={t} />
      </svg>
    </AbsoluteFill>
  );
};
