// Thumbnail: the DAY 365 payoff — three lanes failed (no bridge / collapsed / fell), DISCIPLINE's gold bridge reaches DREAM —
// with the contest question big on top and the identity question at the bottom.
import React from "react";
import { AbsoluteFill } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs, GOLD, SANS } from "../samehours/StyleFrames";
import { GapScene } from "./scene";

const Big: React.FC<{ y: number; a: string; b: string; size?: number }> = ({ y, a, b, size = 104 }) => (
  <text x={540} y={y} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontWeight={900} fontSize={size} letterSpacing={1} fill="#fff" stroke="#000" strokeWidth={size * 0.16} paintOrder="stroke" strokeLinejoin="round">
    {a}<tspan fill={GOLD}>{b}</tspan>
  </text>
);
export const GapThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><Defs />
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <g transform="translate(0 40)"><GapScene t={1046} /></g>
      <Vignette a={0.2} />
      <rect x={0} y={0} width={1080} height={560} fill="#000" />
      <Big y={250} a="WHO CROSSES " b="THE GAP?" size={92} />
      <Big y={420} a="WHICH ONE ARE " b="YOU?" size={92} />
    </svg>
  </AbsoluteFill>
);
