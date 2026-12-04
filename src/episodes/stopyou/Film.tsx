// "WHAT WILL STOP YOU?" (SCRIPT-what-stops-you.md): ONE continuous road, 840 frames = 28 s, Power/Weight neon look.
// Music added later: FUNK UNIVERSO, near-silence 549-600, DROP = frame 600. Frame 839 loops into frame 0.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { StopYouScene } from "./scene";

export const STOPYOU_FRAMES = 840;
export const StopYouFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs />
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <StopYouScene t={t} />
      <Vignette a={0.25} />
    </svg>
  </AbsoluteFill>
);
export const StopYouFilm: React.FC = () => <StopYouFrame t={useCurrentFrame()} />;
/** phone parts <= 15 s */
export const STOPYOU_PARTS: [number, number][] = [[0, 420], [420, 840]];
export const StopYouPart: React.FC<{ part: number }> = ({ part }) => <StopYouFrame t={useCurrentFrame() + STOPYOU_PARTS[part][0]} />;
