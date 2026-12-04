// "PAIN + PATIENCE = DIAMONDS" (SCRIPT-pain-patience.md): ONE continuous scene, 810 frames = 27 s, neon figures in a vertical
// underground cross-section. FUNK UNIVERSO from 0:00 (added by the user): DROP = frame 601, beat grid = 19.01 k.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { DigScene } from "./scene";

export const DIG_FRAMES = 810;
export const DigFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs />
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <DigScene t={t} />
      <Vignette a={0.22} />
    </svg>
  </AbsoluteFill>
);
export const DigFilm: React.FC = () => <DigFrame t={useCurrentFrame()} />;
/** phone parts <= 15 s */
export const DIG_PARTS: [number, number][] = [[0, 405], [405, 810]];
export const DigPart: React.FC<{ part: number }> = ({ part }) => <DigFrame t={useCurrentFrame() + DIG_PARTS[part][0]} />;
