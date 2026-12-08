// THE SKIP BUTTON (SCRIPT-skip-button.md v1) 630 f = 21 s, SFX only; frame 629 -> 0 is a match cut.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BG, FILM } from "./tl";
import { AllDefs, SkipScene } from "./scene";
export const SKIP_FRAMES = FILM;
export const SkipFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: BG }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920"><AllDefs /><SkipScene t={t} /></svg>
  </AbsoluteFill>
);
export const SkipFilm: React.FC = () => <SkipFrame t={useCurrentFrame()} />;
