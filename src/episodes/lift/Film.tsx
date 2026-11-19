// "Pressure can crush you. Or lift you." (SCRIPT-pressure-lift.md v2): one continuous scene, 741 frames = 24.7 s, 1080x1920.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Grain, KitDefs, Vignette } from "../../kit/materials";
import { LIFT_FRAMES } from "./events";
import { LiftScene, LiftWords } from "./scene";

export { LIFT_FRAMES };
export const LiftFrame: React.FC<{ f: number }> = ({ f }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs />
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <LiftScene f={f} />
      <Vignette a={0.55} />
      <Grain f={f} a={0.05} />
      <LiftWords f={f} />
    </svg>
  </AbsoluteFill>
);
export const LiftFilm: React.FC = () => <LiftFrame f={useCurrentFrame()} />;
