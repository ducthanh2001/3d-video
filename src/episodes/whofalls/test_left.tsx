// WHO FALLS FIRST? test composition owned by agent CAST-LEFT (WFLeftTest in Root.tsx). Edit freely; nobody else touches this file.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { WFAllDefs, BG, WorldView } from "./scene";

export const WFLeftTest: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <WFAllDefs />
        <WorldView t={t} />
        <text x={30} y={1890} fill="#ff0" fontSize={44} fontFamily="monospace">{t}</text>
      </svg>
    </AbsoluteFill>
  );
};
