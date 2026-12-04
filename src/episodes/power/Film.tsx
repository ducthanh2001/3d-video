// "PAIN + PURPOSE = POWER" (SCRIPT-pain-purpose-power.md): ONE continuous scene, 810 frames = 27 s, neon-glow style.
// FUNK UNIVERSO from 0:00: its 808 drop (20.28 s) = film frame 608 = the final punch that shatters the wall. Beat grid = 19.01 k.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs } from "../samehours/StyleFrames";
import { PowerScene } from "./scene";

export const POWER_FRAMES = 810;
export const PowerFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><Defs />
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <PowerScene t={t} />
      <Vignette a={0.25} />
    </svg>
  </AbsoluteFill>
);
export const PowerFilm: React.FC = () => <PowerFrame t={useCurrentFrame()} />;
/** phone parts <= 15 s */
export const POWER_PARTS: [number, number][] = [[0, 405], [405, 810]];
export const PowerPart: React.FC<{ part: number }> = ({ part }) => <PowerFrame t={useCurrentFrame() + POWER_PARTS[part][0]} />;
