// "WHOSE TOWER SURVIVES?" (SCRIPT-tower-quake.md): ONE continuous scene, 900 frames = 30 s. Four builders, 365 days, one
// earthquake. FUNK UNIVERSO from 0:00 (intro 0-8 s, bass build 8-17.5 s, near-silence 18.3-20 s, DROP = frame 600 = the quake).
// Timeline + sound cues: scene.tsx header.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { TowerScene } from "./scene";
import { FRAMES, setCamOverride } from "./tl";

export const TOWER_FRAMES = FRAMES;
export const BlurDefs: React.FC = () => (
  <defs>
    {[4, 6, 16, 30].map((s) => (
      <filter key={s} id={`yc-b${s}`} filterUnits="userSpaceOnUse" x={-20000} y={-20000} width={40000} height={40000}><feGaussianBlur stdDeviation={s} /></filter>
    ))}
  </defs>
);
export const TowerFrame: React.FC<{ t: number }> = ({ t }) => {
  setCamOverride(null);
  return (
    <AbsoluteFill style={{ background: "#141418" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs />
        <BlurDefs />
        <rect x={0} y={0} width={1080} height={1920} fill="#141418" />
        <TowerScene t={t} />
        <Vignette a={0.22} />
      </svg>
    </AbsoluteFill>
  );
};
export const TowerFilm: React.FC = () => <TowerFrame t={useCurrentFrame()} />;
/** phone parts <= 15 s */
export const TOWER_PARTS: [number, number][] = [[0, 450], [450, 900]];
export const TowerPart: React.FC<{ part: number }> = ({ part }) => <TowerFrame t={useCurrentFrame() + TOWER_PARTS[part][0]} />;
