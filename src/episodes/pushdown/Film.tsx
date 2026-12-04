// "THE HARDER THEY PUSH YOU DOWN… / …THE HIGHER YOU GO." (SCRIPT-push-down.md v1 + "Bản sửa v2"): ONE pit + pole, ONE camera,
// 840 frames = 28 s, Power/Weight neon look. Music added later: FUNK UNIVERSO, silence 549-600, DROP = frame 600.
// Frame 839 loops into frame 0. Assembly: scene.tsx (draw order) + cam.ts (camera).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FILM } from "./tl";
import { PushDownScene } from "./scene";
import { PushDownThumbImpl } from "./Thumb";

export const PUSHDOWN_FRAMES = FILM;
/** phone parts <= 15 s */
export const PUSHDOWN_PARTS: [number, number][] = [[0, 420], [420, 840]];
export const PushDownFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <PushDownScene t={t} />
    </svg>
  </AbsoluteFill>
);
export const PushDownFilm: React.FC = () => <PushDownFrame t={useCurrentFrame()} />;
export const PushDownPart: React.FC<{ part: number }> = ({ part }) => <PushDownFrame t={useCurrentFrame() + PUSHDOWN_PARTS[part][0]} />;
export const PushDownThumb: React.FC = () => <PushDownThumbImpl />;
