// LAST PLACE thumbnail: BEFORE / AFTER panels (same drawing code as the film, each panel with its own camera).
//   top    "HE CAME LAST."         over YOU face-down at the last metre, hand trembling toward the white line (frame 590)
//   bottom "THE CROWD WENT CRAZY." over YOU thrown above the crowd in the gold light (frame 718, the first toss apex)
import React from "react";
import { AbsoluteFill } from "remotion";
import { HudDefs, ThumbText } from "./hud";
import { LastPlaceScene } from "./scene";

const SPLIT = 958;
const Panel: React.FC<{ y0: number; y1: number; id: string; children: React.ReactNode }> = ({ y0, y1, id, children }) => (
  <g>
    <clipPath id={id}><rect x={0} y={y0} width={1080} height={y1 - y0} /></clipPath>
    <g clipPath={`url(#${id})`}>{children}</g>
  </g>
);
export const LastPlaceThumbImpl: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <defs><HudDefs /></defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <Panel y0={0} y1={SPLIT} id="lpth-a">
        <LastPlaceScene t={590} hud={false} cast={false} camO={{ cx: 2780, cy: 0, ax: 540, ay: 900, z: 1.2 }} />
      </Panel>
      <Panel y0={SPLIT} y1={1920} id="lpth-b">
        <LastPlaceScene t={718} hud={false} camO={{ cx: 2790, cy: 0, ax: 540, ay: 1760, z: 0.62 }} />
      </Panel>
      <rect x={0} y={SPLIT - 3} width={1080} height={6} fill="#000" />
      <ThumbText topY={190} bottomY={1640} />
    </svg>
  </AbsoluteFill>
);
