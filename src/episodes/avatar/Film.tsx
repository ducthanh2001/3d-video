// HIS AVATAR WAS LEVEL 99. (SCRIPT-avatar99.md) 570 f = 19 s, SFX only; 569 -> 0 is a match cut on GAME OVER.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BG, FILM } from "./tl";
import { AllDefs, AvatarScene } from "./scene";
export const AVATAR_FRAMES = FILM;
export const AvatarFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: BG }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920"><AllDefs /><AvatarScene t={t} /></svg>
  </AbsoluteFill>
);
export const AvatarFilm: React.FC = () => <AvatarFrame t={useCurrentFrame()} />;
