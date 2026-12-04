// "WHO MAKES IT OFF THE ICE?" (SCRIPT-ice.md): ONE continuous scene on a frozen lake, 900 frames = 30 s. Four racers, the
// ice cracks, each loses his own way; the slowest one crawls home and pulls the others out. FUNK UNIVERSO from 0:00
// (build 8-17.5 s, near-silence 18.3-20 s, DROP = frame 600 = the lake shatters). Timeline + sound cues: scene.tsx header.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { setCamOverride } from "./cam";
import { IceScene } from "./scene";
import { FRAMES } from "./tl";

export const ICE_FRAMES = FRAMES;
export const BlurDefs: React.FC = () => (
  <defs>
    {[4, 6, 16, 30].map((s) => (
      <filter key={s} id={`yc-b${s}`} filterUnits="userSpaceOnUse" x={-20000} y={-20000} width={40000} height={40000}><feGaussianBlur stdDeviation={s} /></filter>
    ))}
  </defs>
);
export const IceFrame: React.FC<{ t: number }> = ({ t }) => {
  setCamOverride(null);
  return (
    <AbsoluteFill style={{ background: "#0b1322" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs />
        <BlurDefs />
        <rect x={0} y={0} width={1080} height={1920} fill="#0b1322" />
        <IceScene t={t} />
        <Vignette a={0.3} />
      </svg>
    </AbsoluteFill>
  );
};
export const IceFilm: React.FC = () => <IceFrame t={useCurrentFrame()} />;
/** phone parts <= 15 s */
export const ICE_PARTS: [number, number][] = [[0, 450], [450, 900]];
export const IcePart: React.FC<{ part: number }> = ({ part }) => <IceFrame t={useCurrentFrame() + ICE_PARTS[part][0]} />;
