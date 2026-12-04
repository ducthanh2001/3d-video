// WHO FALLS FIRST? test composition owned by agent HUD (WFHudTest in Root.tsx). Edit freely; nobody else touches this file.
// The full world + cast + rope under the HUD, plus a faint flag marker and a frame counter (bottom-left) for reviewing stills.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { WFAllDefs, BG, WorldView } from "./scene";
import { Hud } from "./hud";
import { FLAG_X, ROPE_Y } from "./tl";
import { toScreen } from "./cam";

export const WFHudTest: React.FC = () => {
  const t = useCurrentFrame();
  const [fx, fy] = toScreen(t, [FLAG_X(t), ROPE_Y]);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <WFAllDefs />
        <WorldView t={t} />
        <circle cx={fx} cy={fy} r={10} fill="none" stroke="#f0f" strokeWidth={2} opacity={0.5} />
        <Hud t={t} />
        <text x={20} y={1900} fontFamily="Consolas, monospace" fontSize={30} fill="#888">f{t}</text>
      </svg>
    </AbsoluteFill>
  );
};
