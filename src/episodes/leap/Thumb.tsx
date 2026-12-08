// Thumbnail 1080x1920 (composition LeapThumb): top half = the one who leaped, 2 years later, arms wide in the sunrise;
// bottom half = the one who waited, 40 years later, still at the edge of the fog. Text kept inside the channel grid safe zone.
import React from "react";
import { AbsoluteFill } from "remotion";
import { Grain, KitDefs, Vignette } from "../../kit/materials";
import { LeapScene } from "./scene";
import { LeapDefs } from "./sets";

const GOLD = "#f2b640", RED = "#ff4b3e";
const st = { stroke: "#000", strokeWidth: 16, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };
export const LeapThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><LeapDefs />
      <defs><clipPath id="lt-top"><rect x={0} y={0} width={1080} height={960} /></clipPath><clipPath id="lt-bot"><rect x={0} y={960} width={1080} height={960} /></clipPath></defs>
      <g clipPath="url(#lt-top)"><g transform="translate(0 -330)"><LeapScene f={601} /></g></g>
      <g clipPath="url(#lt-bot)"><g transform="translate(0 540)"><LeapScene f={835} /></g></g>
      <rect x={0} y={950} width={1080} height={20} fill="#000" />
      <Vignette a={0.4} />
      <Grain f={3} a={0.04} />
      <g fontFamily='Impact, "Arial Narrow", sans-serif' textAnchor="middle" letterSpacing={3}>
        <text x={540} y={300} fontSize={132} fill={GOLD} {...st}>LEAPED: 2 YEARS.</text>
        <text x={540} y={1120} fontSize={124} fill={RED} {...st}>WAITED: 40 YEARS.</text>
      </g>
    </svg>
  </AbsoluteFill>
);
