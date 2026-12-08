// BURN IT ALL AT ONCE. OR A LITTLE EVERY DAY. (SCRIPT-lights-money.md v3.1) 600 f = 20 s, SFX only.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BG, FILM } from "./tl";
import { AllDefs, FireMoneyScene } from "./scene";
export const FIREMONEY_FRAMES = FILM;
export const FireMoneyFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: BG }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920"><AllDefs /><FireMoneyScene t={t} /></svg>
  </AbsoluteFill>
);
export const FireMoneyFilm: React.FC = () => <FireMoneyFrame t={useCurrentFrame()} />;
