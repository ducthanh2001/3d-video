// 999 SHOTS (SCRIPT-999shots.md). 660 f = 22 s, SFX only.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BG, FILM } from "./tl";
import { AllDefs, Scene } from "./scene";
export const SHOTS_FRAMES = FILM;
export const ShotsFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: BG }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920"><AllDefs /><Scene t={t} /></svg>
  </AbsoluteFill>
);
export const ShotsFilm: React.FC = () => <ShotsFrame t={useCurrentFrame()} />;
