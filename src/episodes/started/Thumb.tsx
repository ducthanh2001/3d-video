// Thumbnail (before -> after, one huge word per panel): top = MOTIVATION among his 10 shallow holes, "10 HOLES";
// bottom = DISCIPLINE carried up in the geyser, gold sun + rainbow, "1 WELL" (gold 1, blue WELL).
import React from "react";
import { AbsoluteFill } from "remotion";
import { Defs } from "./scene";
import { ViewA, ViewD } from "./s4";
import { BG, COND, GOLD, WATER_L, WHITE } from "./tl";

const Panel: React.FC<{ y: number; h: number; dy: number; id: string; children: React.ReactNode }> = ({ y, h, dy, id, children }) => (
  <g>
    <defs><clipPath id={id}><rect x={0} y={y} width={1080} height={h} /></clipPath></defs>
    <g clipPath={`url(#${id})`}><g transform={`translate(0 ${dy})`}>{children}</g></g>
  </g>
);
const Big: React.FC<{ y: number; children: React.ReactNode; fs?: number }> = ({ y, children, fs = 230 }) => (
  <text x={540} y={y} textAnchor="middle" fontFamily={COND} fontSize={fs} letterSpacing={6} stroke="#000" strokeWidth={24} paintOrder="stroke" strokeLinejoin="round">{children}</text>
);
export const StartedThumb: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <Defs />
      <Panel y={0} h={950} dy={-330} id="sth-a"><ViewA t={463} /></Panel>
      <Panel y={970} h={950} dy={330} id="sth-b"><ViewD t={608} /></Panel>
      <rect x={0} y={950} width={1080} height={20} fill="#000" />
      <rect x={0} y={958} width={1080} height={4} fill="#fff" opacity={0.6} />
      <defs><linearGradient id="sth-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0} /><stop offset="0.4" stopColor="#000" stopOpacity={0.97} /><stop offset="1" stopColor="#000" stopOpacity={1} /></linearGradient></defs>
      <rect x={0} y={1600} width={1080} height={320} fill="url(#sth-fade)" />
      <Big y={250}><tspan fill={WHITE}>10 HOLES</tspan></Big>
      <Big y={1860}><tspan fill={GOLD}>1 </tspan><tspan fill={WATER_L}>WELL</tspan></Big>
    </svg>
  </AbsoluteFill>
);
