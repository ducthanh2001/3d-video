// "WHO CROSSES THE GAP?" (SCRIPT-who-crosses.md v2): ONE continuous contest scene, 1200 frames = 40 s, @mindframeanim format.
// FUNK UNIVERSO from 0:00: its 808 drop (20.28 s) = film frame 608 = the DAY 300 storm hits. Beat grid = 19.01 k frames.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs } from "../samehours/StyleFrames";
import { GapScene } from "./scene";

export const GAP_FRAMES = 1200;
export const GapFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><Defs />
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <GapScene t={t} />
      <Vignette a={0.22} />
    </svg>
  </AbsoluteFill>
);
export const GapFilm: React.FC = () => <GapFrame t={useCurrentFrame()} />;
/** phone parts <= 15 s: 0-14 s, 14-28 s, 28-40 s */
export const GAP_PARTS: [number, number][] = [[0, 420], [420, 830], [830, 1200]];
export const GapPart: React.FC<{ part: number }> = ({ part }) => <GapFrame t={useCurrentFrame() + GAP_PARTS[part][0]} />;
