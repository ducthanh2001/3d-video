// SCRIPT-franchise3.md. SFX only.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BG, FILM } from "./tl";
import { AllDefs, Scene } from "./scene";
export const LIGHTS_FRAMES = FILM;
export const LightsFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: BG }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920"><AllDefs /><Scene t={t} /></svg>
  </AbsoluteFill>
);
export const LightsFilm: React.FC = () => <LightsFrame t={useCurrentFrame()} />;
