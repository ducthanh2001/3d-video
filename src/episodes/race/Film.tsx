// "WHO REACHES THE TOP?" (SCRIPT-weight-race.md): ONE continuous scene, 810 frames = 27 s, neon-glow race on a 200 M slope,
// sun -> storm -> dawn. FUNK UNIVERSO from 0:00 (intro 0-8 s, bass builds 8-17.5 s, near-silence 18.3-20 s, DROP = frame 601).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs } from "../samehours/StyleFrames";
import { RaceScene } from "./scene";
import { setCamOverride } from "./tl";

export const RACE_FRAMES = 810;
export const RaceFrame: React.FC<{ t: number }> = ({ t }) => {
  setCamOverride(null);
  return (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><Defs />
      <rect x={0} y={0} width={1080} height={1920} fill="#141418" />
      <RaceScene t={t} />
      <Vignette a={0.25} />
    </svg>
  </AbsoluteFill>
  );
};
export const RaceFilm: React.FC = () => <RaceFrame t={useCurrentFrame()} />;
/** phone parts <= 15 s */
export const RACE_PARTS: [number, number][] = [[0, 405], [405, 810]];
export const RacePart: React.FC<{ part: number }> = ({ part }) => <RaceFrame t={useCurrentFrame() + RACE_PARTS[part][0]} />;
