// Single-scene test compositions (D2S1..D2S6): one scene plus its quote and the top band, for stills while building.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs } from "../samehours/StyleFrames";
import { Quote } from "../days/common";
import { SCENES } from "./common";
import { QUOTES, SCENE_FCS, TopBand } from "./Film";

export const SceneTest: React.FC<{ k: number }> = ({ k }) => {
  const t = useCurrentFrame(), S = SCENE_FCS[k], q = QUOTES[k];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs /><Defs />
        <rect x={0} y={0} width={1080} height={1920} fill="#000" />
        <S t={t} />
        <Vignette a={0.3} />
        <TopBand />
        <Quote t={t} flip={SCENES[k].flip} l1={q[0]} l2={q[1]} y0={470} />
      </svg>
    </AbsoluteFill>
  );
};
