// PANIC vs EGO vs OVERTHINKING vs DISCIPLINE: WHO GETS OUT OF THE QUICKSAND? (SCRIPT-quicksand.md v3) 1110 f = 37 s, SFX only.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BG, FILM } from "./tl";
import { AllDefs, QuicksandScene } from "./scene";
export const QUICKSAND_FRAMES = FILM;
export const QuicksandFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: BG }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920"><AllDefs /><QuicksandScene t={t} /></svg>
  </AbsoluteFill>
);
export const QuicksandFilm: React.FC = () => <QuicksandFrame t={useCurrentFrame()} />;
