// HUD test (SBHudTest in Root.tsx): the HUD alone over a flat dark background, on the real camera, to check text layout fast.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Hud } from "./hud";
import { camAt, sceneT } from "./cam";
import { headsAt } from "./scene";
export const SBHudTest: React.FC = () => {
  const t = useCurrentFrame();
  return <AbsoluteFill style={{ background: "linear-gradient(#1a2233, #0d1016)" }}><Hud t={t} cam={camAt(t)} heads={headsAt(sceneT(t))} /></AbsoluteFill>;
};
