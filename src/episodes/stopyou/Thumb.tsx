// Thumbnail: black top band with the question, then BEFORE (the leap over the FEAR chasm) / AFTER-ish (YOU facing his grey
// self in front of the gold DREAM gate). Same drawing code as the film, each panel with its own framing.
import React from "react";
import { AbsoluteFill } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { StopYouScene, youAt } from "./scene";
import { GX, XS } from "./you";
import { ORANGE, SERIF, WHITE } from "./world";

const PANEL_A = [430, 1172] as const, PANEL_B = [1178, 1920] as const;
const Panel: React.FC<{ y0: number; y1: number; id: string; children: React.ReactNode }> = ({ y0, y1, id, children }) => (
  <g>
    <clipPath id={id}><rect x={0} y={y0} width={1080} height={y1 - y0} /></clipPath>
    <g clipPath={`url(#${id})`}>{children}</g>
  </g>
);
export const StopYouThumb: React.FC = () => {
  const a = youAt(2);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs />
        <rect x={0} y={0} width={1080} height={1920} fill="#000" />
        <Panel y0={PANEL_A[0]} y1={PANEL_A[1]} id="th-a">
          <StopYouScene t={2} hud={false} camO={{ cx: a.x + 60, cy: 0, ax: 470, ay: PANEL_A[0] + 470, z: 0.62 }} />
        </Panel>
        <Panel y0={PANEL_B[0]} y1={PANEL_B[1]} id="th-b">
          <StopYouScene t={588} hud={false} camO={{ cx: (XS + GX) / 2 - 40, cy: 0, ax: 540, ay: PANEL_B[0] + 660, z: 0.6 }} />
        </Panel>
        <rect x={0} y={PANEL_A[1]} width={1080} height={PANEL_B[0] - PANEL_A[1]} fill="#000" />
        <Vignette a={0.2} />
        <text x={540} y={200} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={140} letterSpacing={5} fill={WHITE} stroke="#000" strokeWidth={8} paintOrder="stroke">WHAT WILL</text>
        <text x={540} y={360} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={140} letterSpacing={5} filter="url(#pw-b16)" opacity={0.6}><tspan fill={ORANGE}>STOP</tspan><tspan fill={WHITE}> YOU?</tspan></text>
        <text x={540} y={360} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={140} letterSpacing={5} stroke="#000" strokeWidth={8} paintOrder="stroke"><tspan fill={ORANGE}>STOP</tspan><tspan fill={WHITE}> YOU?</tspan></text>
      </svg>
    </AbsoluteFill>
  );
};
