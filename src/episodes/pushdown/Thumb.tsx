// PUSH DOWN thumbnail: BEFORE / AFTER panels (same drawing code as the film, each panel with its own camera).
//   top    "PUSHED DOWN −10 M"  over YOU crushed under the full stack (frame 520), the LAUNCH 1,000 M screen beside him
//   bottom "LAUNCHED +1,000 M"  over YOU on the top with the trophy raised in the gold sunrise (frame 700)
import React from "react";
import { AbsoluteFill } from "remotion";
import { TOP_Y } from "./tl";
import { HudDefs, ThumbText } from "./hud";
import { PushDownScene } from "./scene";

const SPLIT = 960;
const Panel: React.FC<{ y0: number; y1: number; id: string; children: React.ReactNode }> = ({ y0, y1, id, children }) => (
  <g>
    <clipPath id={id}><rect x={0} y={y0} width={1080} height={y1 - y0} /></clipPath>
    <g clipPath={`url(#${id})`}>{children}</g>
  </g>
);
export const PushDownThumbImpl: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <defs><HudDefs /></defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <Panel y0={0} y1={SPLIT} id="pdth-a">
        <PushDownScene t={520} hud={false} camO={{ cx: 480, cy: 577, ax: 540, ay: 960, z: 0.62 }} />
      </Panel>
      <Panel y0={SPLIT} y1={1920} id="pdth-b">
        <PushDownScene t={700} hud={false} camO={{ cx: 170, cy: TOP_Y - 900, ax: 540, ay: 960, z: 0.6 }} />
      </Panel>
      <rect x={0} y={SPLIT - 3} width={1080} height={6} fill="#000" />
      <ThumbText topY={190} bottomY={1620} />
    </svg>
  </AbsoluteFill>
);
