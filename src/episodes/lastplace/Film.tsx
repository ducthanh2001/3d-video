// "LAST PLACE + NEVER QUIT = ?" (SCRIPT-last-place.md + its "Sửa cảnh cuối" crowd-toss ending): ONE night stadium, ONE camera,
// 840 frames = 28 s, Power/Weight neon look. Music added later: FUNK UNIVERSO, near-silence 549-600, DROP = frame 600.
// Frame 839 loops into frame 0. Assembly: scene.tsx (draw order) + cam.ts (camera).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FILM } from "./tl";
import { LastPlaceScene } from "./scene";
import { LastPlaceThumbImpl } from "./Thumb";

export const LASTPLACE_FRAMES = FILM;
/** phone parts <= 15 s */
export const LASTPLACE_PARTS: [number, number][] = [[0, 420], [420, 840]];
export const LastPlaceFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <LastPlaceScene t={t} />
    </svg>
  </AbsoluteFill>
);
export const LastPlaceFilm: React.FC = () => <LastPlaceFrame t={useCurrentFrame()} />;
export const LastPlacePart: React.FC<{ part: number }> = ({ part }) => <LastPlaceFrame t={useCurrentFrame() + LASTPLACE_PARTS[part][0]} />;
export const LastPlaceThumb: React.FC = () => <LastPlaceThumbImpl />;
