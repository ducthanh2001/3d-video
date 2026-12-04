// "HARD WORK BEATS TALENT" (SCRIPT-karate-final.md, approved 2026-11-22): the karate final, 840 frames = 28 s, 30 fps,
// neon fighters in a grand arena. FUNK UNIVERSO from song 0:00 (build 240-525, near-silence 549-600, DROP 600).
// The timeline and the sound-cue list live in the build report (and scene.tsx / tl.ts BEAT).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { KarateScene } from "./scene";
import { FRAMES } from "./tl";

export const KARATE_FRAMES = FRAMES;
export const KarateFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: "#0c0d11" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KarateScene t={t} />
    </svg>
  </AbsoluteFill>
);
export const KarateFilm: React.FC = () => <KarateFrame t={useCurrentFrame()} />;
/** phone parts <= 15 s */
export const KARATE_PARTS: [number, number][] = [[0, 420], [420, 840]];
export const KaratePart: React.FC<{ part: number }> = ({ part }) => <KarateFrame t={useCurrentFrame() + KARATE_PARTS[part][0]} />;
