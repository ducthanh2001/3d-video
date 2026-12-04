// "MOTIVATION GETS YOU STARTED. / DISCIPLINE KEEPS YOU GOING." (SCRIPT-started-going.md, approved v1 + v2 scenes 1-3 + v4
// well scene, 2026-11-23): 840 frames = 28 s, 30 fps, neon figures on a dark stage. FUNK UNIVERSO from song 0:00 (bass build
// 8-17.5 s, near-silence 549-600, DROP 600). Timeline: tl.ts BEAT + each scene file's header.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { StartedScene } from "./scene";
import { BG, FRAMES } from "./tl";

export const STARTED_FRAMES = FRAMES;
export const StartedFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: BG }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <StartedScene t={t} />
    </svg>
  </AbsoluteFill>
);
export const StartedFilm: React.FC = () => <StartedFrame t={useCurrentFrame()} />;
/** phone parts <= 15 s */
export const STARTED_PARTS: [number, number][] = [[0, 420], [420, 840]];
export const StartedPart: React.FC<{ part: number }> = ({ part }) => <StartedFrame t={useCurrentFrame() + STARTED_PARTS[part][0]} />;
