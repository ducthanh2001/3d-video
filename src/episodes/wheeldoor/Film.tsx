// THE DOOR WAS NEVER LOCKED. (SCRIPT-wheel-door.md v2 + v2.1, approved 2026-11-28): 2D, 720 frames = 24 s at 30 fps, 719 loops into 0.
// Assembly: scene.tsx (draw order + HUD) + cam.ts (12-shot camera). Music (added by the user): silence 489-540, DROP 540.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FILM, NIGHT } from "./tl";
import { WDScene } from "./scene";
import { WDThumbImpl } from "./Thumb";

export const WD_FRAMES = FILM;
/** phone parts <= 15 s */
export const WD_PARTS: [number, number][] = [[0, 390], [390, 780]];
export const WDFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: NIGHT }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <rect x={0} y={0} width={1080} height={1920} fill={NIGHT} />
      <WDScene t={t} />
    </svg>
  </AbsoluteFill>
);
export const WDFilm: React.FC = () => <WDFrame t={useCurrentFrame()} />;
export const WDPart: React.FC<{ part: number }> = ({ part }) => <WDFrame t={useCurrentFrame() + WD_PARTS[part][0]} />;
export const WDThumb: React.FC = () => <WDThumbImpl />;
