// "WHO SURVIVES THE AVALANCHE?" (SCRIPT-who-survives-the-avalanche.md, v5): one continuous scene on a huge snow face, 1215 f = 40.5 s (v8).
// Music added by the user: FUNK UNIVERSO from 0:00, silence 575-600, DROP = 600. 1214 loops into 0.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FILM } from "./tl";
import { AVAllDefs, AvalancheScene, BG } from "./scene";

export const AVALANCHE_FRAMES = FILM;
export const AVALANCHE_PARTS: [number, number][] = [[0, 570], [570, 1215]];
export const AvalancheFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: BG }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <AVAllDefs />
      <AvalancheScene t={t} />
    </svg>
  </AbsoluteFill>
);
export const AvalancheFilm: React.FC = () => <AvalancheFrame t={useCurrentFrame()} />;
export const AvalanchePart: React.FC<{ part: number }> = ({ part }) => <AvalancheFrame t={useCurrentFrame() + AVALANCHE_PARTS[part][0]} />;
