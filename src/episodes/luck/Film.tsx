// "THEY CALLED IT LUCK." (SCRIPT-called-luck.md, v3 arrows): ONE cliff, ONE camera, 720 frames = 24 s, Power neon look.
// Music: FUNK UNIVERSO, near-silence 429-480, DROP = frame 480. Frame 719 loops into frame 0.
// Assembly: scene.tsx (draw order) + cam.ts (camera) + Thumb.tsx.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FILM } from "./tl";
import { LuckScene } from "./scene";
import { LuckThumbImpl } from "./Thumb";

export const LUCK_FRAMES = FILM;
/** phone parts <= 15 s */
export const LUCK_PARTS: [number, number][] = [[0, 360], [360, 720]];
export const LuckFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <LuckScene t={t} />
    </svg>
  </AbsoluteFill>
);
export const LuckFilm: React.FC = () => <LuckFrame t={useCurrentFrame()} />;
export const LuckPart: React.FC<{ part: number }> = ({ part }) => <LuckFrame t={useCurrentFrame() + LUCK_PARTS[part][0]} />;
export const LuckThumb: React.FC = () => <LuckThumbImpl />;
