// MONEY COMES BACK. TIME DOESN'T. (SCRIPT-time-money.md v2) 600 f = 20 s, SFX only.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BG, FILM } from "./tl";
import { AllDefs, TimeMoneyScene } from "./scene";
export const TIMEMONEY_FRAMES = FILM;
export const TimeMoneyFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: BG }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920"><AllDefs /><TimeMoneyScene t={t} /></svg>
  </AbsoluteFill>
);
export const TimeMoneyFilm: React.FC = () => <TimeMoneyFrame t={useCurrentFrame()} />;
