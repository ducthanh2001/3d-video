// "WHO FALLS FIRST?" (SCRIPT-who-falls-first.md, v2): one continuous tug-of-war scene over a chasm, 1050 f = 35 s (v4).
// Music added by the user: FUNK UNIVERSO started at video 0:07 (its drop at song 0:20), silence 720-810, DROP = 810. 1049 loops into 0.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FILM } from "./tl";
import { WFAllDefs, WhoFallsScene, BG } from "./scene";

export const WHOFALLS_FRAMES = FILM;
export const WHOFALLS_PARTS: [number, number][] = [[0, 540], [540, 1080]];
export const WhoFallsFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: BG }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <WFAllDefs />
      <WhoFallsScene t={t} />
    </svg>
  </AbsoluteFill>
);
export const WhoFallsFilm: React.FC = () => <WhoFallsFrame t={useCurrentFrame()} />;
export const WhoFallsPart: React.FC<{ part: number }> = ({ part }) => <WhoFallsFrame t={useCurrentFrame() + WHOFALLS_PARTS[part][0]} />;
