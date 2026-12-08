// CAR DIES AT 3 AM. WHO SHOWS UP? (SCRIPT-car3am.md v2.1) 510 f = 17 s, SFX only.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BG, FILM } from "./tl";
import { AllDefs, CarScene } from "./scene";
export const CAR3AM_FRAMES = FILM;
export const CarFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: BG }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920"><AllDefs /><CarScene t={t} /></svg>
  </AbsoluteFill>
);
export const Car3amFilm: React.FC = () => <CarFrame t={useCurrentFrame()} />;
