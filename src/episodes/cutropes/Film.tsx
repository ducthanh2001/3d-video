// THEY CUT HIS ROPES. (SCRIPT-cut-ropes.md, approved 2026-11-27): 2D, 690 frames = 23 s at 30 fps, frame 689 loops into 0.
// Assembly: scene.tsx (draw order + HUD) + cam.ts (11-shot camera). Music (added by the user): silence 489-540, DROP 540.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FILM, NIGHT } from "./tl";
import { CRScene } from "./scene";
import { CRThumbImpl } from "./Thumb";

export const CR_FRAMES = FILM;
/** phone parts <= 15 s */
export const CR_PARTS: [number, number][] = [[0, 345], [345, 690]];
export const CRFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: NIGHT }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <rect x={0} y={0} width={1080} height={1920} fill={NIGHT} />
      <CRScene t={t} />
    </svg>
  </AbsoluteFill>
);
export const CRFilm: React.FC = () => <CRFrame t={useCurrentFrame()} />;
export const CRPart: React.FC<{ part: number }> = ({ part }) => <CRFrame t={useCurrentFrame() + CR_PARTS[part][0]} />;
export const CRThumb: React.FC = () => <CRThumbImpl />;
