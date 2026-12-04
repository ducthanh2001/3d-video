// Preview composition for the HUD (WDHudTest in Root.tsx): the full film's HUD over a plain night frame.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { NIGHT } from "./tl";
import { sceneT } from "./cam";
import { Hud } from "./scene";
import { HudDefs } from "./hud";
export const WDHudTest: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: NIGHT }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920"><defs><HudDefs /></defs><Hud t={t} ts={sceneT(t)} /></svg>
    </AbsoluteFill>
  );
};
