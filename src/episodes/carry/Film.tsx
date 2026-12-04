// "What hits you now will carry you later." v9 (SCRIPT-what-hits-you.md, top section): 900 frames = 30 s, 1080x1920, no sound
// (FUNK UNIVERSO from 0:00 of the song is laid by the user; audio/make_audio_carry.py makes the SFX track).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Grain, KitDefs, Vignette } from "../../kit/materials";
import { CARRY_FRAMES } from "./events";
import { CarryDefs, CarryScene, CarryWords } from "./scene";

export { CARRY_FRAMES };
export const CarryFrame: React.FC<{ f: number; bare?: boolean }> = ({ f, bare }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs />
      <CarryDefs />
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <CarryScene f={f} />
      <Vignette a={0.3} />
      <Grain f={f} a={0.03} />
      {!bare && <CarryWords f={f} />}
    </svg>
  </AbsoluteFill>
);
export const CarryFilm: React.FC = () => <CarryFrame f={useCurrentFrame()} />;
