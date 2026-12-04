// "THEY CHEATED. HE KEPT CLIMBING." (SCRIPT-they-cheated.md + the user's hook / loop changes): ONE continuous scene on a
// granite cliff, 840 frames = 28 s. FUNK UNIVERSO from 0:00 (build 8-17.5 s, near-silence 549-600, DROP = 600). Timeline +
// sound cues: the header of scene.tsx (and the report).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { CheatScene } from "./scene";
import { FRAMES } from "./tl";

export const CHEAT_FRAMES = FRAMES;
export const BlurDefs: React.FC = () => (
  <defs>
    {[4, 6, 16, 30].map((s) => (
      <filter key={s} id={`yc-b${s}`} filterUnits="userSpaceOnUse" x={-20000} y={-20000} width={40000} height={40000}><feGaussianBlur stdDeviation={s} /></filter>
    ))}
  </defs>
);
export const CheatFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: "#11141c" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs />
      <BlurDefs />
      <rect x={0} y={0} width={1080} height={1920} fill="#11141c" />
      <CheatScene t={t} />
      <Vignette a={0.28} />
    </svg>
  </AbsoluteFill>
);
export const CheatFilm: React.FC = () => <CheatFrame t={useCurrentFrame()} />;
/** phone parts <= 15 s */
export const CHEAT_PARTS: [number, number][] = [[0, 420], [420, 840]];
export const CheatPart: React.FC<{ part: number }> = ({ part }) => <CheatFrame t={useCurrentFrame() + CHEAT_PARTS[part][0]} />;
