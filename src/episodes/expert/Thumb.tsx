// Thumbnail: BEFORE / AFTER panels from the drift hook. Top: the learner plows through the cones while they laugh.
// Bottom: the same car drifting sideways past one cone in the night arena.
import React from "react";
import { AbsoluteFill } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs } from "../samehours/StyleFrames";
import { GOLD, RED, SANS } from "./common";
import { SceneDrift } from "./s2_drift";

const Big: React.FC<{ y: number; s: string; c: string; size?: number }> = ({ y, s, c, size = 110 }) => (
  <text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={size} letterSpacing={1} fill={c} stroke="#000" strokeWidth={size * 0.17} paintOrder="stroke" strokeLinejoin="round">{s}</text>
);
const Panel: React.FC<{ y0: number; t: number; fx: number; fy: number; k: number; id: string }> = ({ y0, t, fx, fy, k, id }) => (
  <g>
    <defs><clipPath id={id}><rect x={0} y={y0} width={1080} height={960} /></clipPath></defs>
    <g clipPath={`url(#${id})`}>
      <rect x={0} y={y0} width={1080} height={960} fill="#000" />
      <g transform={`translate(540 ${y0 + 520}) scale(${k}) translate(${-fx} ${-fy})`}><SceneDrift t={t} /></g>
    </g>
  </g>
);
export const ExpertThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><Defs />
      <Panel id="xt-a" y0={0} t={2} fx={560} fy={1180} k={1.1} />
      <Panel id="xt-b" y0={960} t={205} fx={540} fy={1250} k={1.0} />
      <Vignette a={0.25} />
      <rect x={0} y={950} width={1080} height={20} fill="#000" />
      <Big y={150} s="DAY 1" c={RED} />
      <Big y={1110} s="DAY 1,000" c={GOLD} />
    </svg>
  </AbsoluteFill>
);
