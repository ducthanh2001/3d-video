// "YOU CAN DO IT" v5 (SCRIPT-you-can-v5.md + the wall scene): 3 scenes, 1170 frames = 39 s, a white stick figure.
// FUNK UNIVERSO from song 0:05 (film = song - 5 s): drop 1 = frame 450, drop 2 (the punch) = 1050, beat grid = 19.01 f (beat on
// 450). Timeline + sound cues: scene.tsx.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { YouCanScene } from "./scene";
import { FRAMES } from "./tl";

export const YOUCAN_FRAMES = FRAMES;
export const YouCanFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: "#141418" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs />
      <rect x={0} y={0} width={1080} height={1920} fill="#141418" />
      <YouCanScene t={t} />
      <Vignette a={0.2} />
    </svg>
  </AbsoluteFill>
);
export const YouCanFilm: React.FC = () => <YouCanFrame t={useCurrentFrame()} />;
/** phone parts <= 15 s */
export const YOUCAN_PARTS: [number, number][] = [[0, 585], [585, 1170]];
export const YouCanPart: React.FC<{ part: number }> = ({ part }) => <YouCanFrame t={useCurrentFrame() + YOUCAN_PARTS[part][0]} />;
