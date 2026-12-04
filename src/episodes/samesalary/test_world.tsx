// SAME SALARY test composition owned by agent WORLD (SSWorldTest in Root.tsx). Edit freely; nobody else touches this file.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { SSAllDefs, BG, LaneView } from "./scene";

export const SSWorldTest: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <SSAllDefs />
        <LaneView lane="earn" t={t} coins={false} cast={false} />
        <LaneView lane="fix" t={t} coins={false} cast={false} />
        
      </svg>
    </AbsoluteFill>
  );
};
