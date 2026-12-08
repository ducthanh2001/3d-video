// "Take the leap. Keep walking." (SCRIPT-keep-walking-leap.md v8): 900 frames = 30 s, 1080x1920, no sound
// (the user lays FUNK UNIVERSO in YouTube; audio/make_audio_leap.py makes the SFX track).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Grain, KitDefs, Vignette } from "../../kit/materials";
import { LEAP_FRAMES } from "./events";
import { LeapScene, LeapWords } from "./scene";
import { LeapDefs } from "./sets";

export { LEAP_FRAMES };
export const LeapFrame: React.FC<{ f: number }> = ({ f }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs />
      <LeapDefs />
      <rect x={0} y={0} width={1080} height={1920} fill="#0b0f15" />
      <LeapScene f={f} />
      <Vignette a={0.42} />
      <Grain f={f} a={0.045} />
      <LeapWords f={f} />
    </svg>
  </AbsoluteFill>
);
export const LeapFilm: React.FC = () => <LeapFrame f={useCurrentFrame()} />;
