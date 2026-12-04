// "Effort + Patience = Breakthrough" (SCRIPT-effort-patience-ice.md v3): one continuous scene, 810 frames = 27 s, 1080x1920, no sound
// (the user lays FUNK UNIVERSO in YouTube; audio/make_audio_ice.py makes the SFX track).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Grain, KitDefs, Vignette } from "../../kit/materials";
import { ICE_FRAMES } from "./events";
import { IceDefs, IceScene, IceWords } from "./scene";

export { ICE_FRAMES };
export const IceFrame: React.FC<{ f: number }> = ({ f }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs />
      <IceDefs />
      <rect x={0} y={0} width={1080} height={1920} fill="#05080d" />
      <IceScene f={f} />
      <Vignette a={0.5} />
      <Grain f={f} a={0.05} />
      <IceWords f={f} />
    </svg>
  </AbsoluteFill>
);
export const IceFilm: React.FC = () => <IceFrame f={useCurrentFrame()} />;
