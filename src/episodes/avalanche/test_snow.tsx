// WHO SURVIVES TO THE TOP? test composition owned by agent SNOWFX (AVSnowTest in Root.tsx). Edit freely; nobody else touches this file.
// Renders the world + cast WITHOUT the snow layers (to compare against AvalancheFilm and isolate what snowfx draws).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { AVAllDefs, BG, WorldView } from "./scene";

export const AVSnowTest: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <AVAllDefs />
        <WorldView t={t} snow={false} />
      </svg>
    </AbsoluteFill>
  );
};
