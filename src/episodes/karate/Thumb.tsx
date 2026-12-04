// Thumbnail (before -> after): top = Talent's hook kick dropping YOU, the board at 7 - 0, big "7 TO 0";
// bottom = YOU's flying spinning kick in slow motion, big "ATTEMPT 1,000".
import React from "react";
import { AbsoluteFill } from "remotion";
import { KarateScene } from "./scene";
import { GOLD, RED, SANS } from "./tl";

const Panel: React.FC<{ y: number; h: number; t: number; dy: number; id: string }> = ({ y, h, t, dy, id }) => (
  <g>
    <defs><clipPath id={id}><rect x={0} y={y} width={1080} height={h} /></clipPath></defs>
    <g clipPath={`url(#${id})`}><g transform={`translate(0 ${dy})`}><KarateScene t={t} hud={false} /></g></g>
  </g>
);
const Big: React.FC<{ y: number; children: React.ReactNode; fs?: number }> = ({ y, children, fs = 170 }) => (
  <text x={540} y={y} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontSize={fs} letterSpacing={4} stroke="#000" strokeWidth={22} paintOrder="stroke">{children}</text>
);
export const KarateThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#0c0d11" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <Panel y={0} h={950} t={146} dy={-330} id="kth-a" />
      <Panel y={970} h={950} t={611} dy={330} id="kth-b" />
      <rect x={0} y={950} width={1080} height={20} fill="#000" />
      <rect x={0} y={958} width={1080} height={4} fill="#fff" opacity={0.6} />
      {/* the board */}
      <g>
        <rect x={250} y={36} width={580} height={130} rx={16} fill="#0d0f14" stroke="#353b49" strokeWidth={4} />
        <text x={540} y={140} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontSize={110}><tspan fill={RED}>7</tspan><tspan fill="#59606f"> - </tspan><tspan fill="#ffffff">0</tspan></text>
      </g>
      <Big y={330}><tspan fill="#ffffff">7 TO </tspan><tspan fill={RED}>0</tspan></Big>
      <Big y={1880} fs={128}><tspan fill="#ffffff">ATTEMPT </tspan><tspan fill={GOLD}>1,000</tspan></Big>
    </svg>
  </AbsoluteFill>
);
