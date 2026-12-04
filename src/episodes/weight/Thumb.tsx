// Thumbnail: the grind in the storm — YOU shouldering the cracked 1,000 KG boulder up the slope, with the open equation
// "WEIGHT + WILL = ?" big.
import React from "react";
import { AbsoluteFill } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs, GOLD, SANS } from "../samehours/StyleFrames";
import { WeightScene } from "./scene";

export const WeightThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><Defs />
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <WeightScene t={520} />
      <Vignette a={0.2} />
      <rect x={0} y={0} width={1080} height={520} fill="#000" />
      <text x={540} y={250} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontWeight={900} fontSize={124} stroke="#000" strokeWidth={18} paintOrder="stroke">
        <tspan fill="#d8d8d8">WEIGHT</tspan><tspan fill="#fff"> + </tspan><tspan fill={GOLD}>WILL</tspan>
      </text>
      <text x={540} y={420} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontWeight={900} fontSize={150} fill="#fff" stroke="#000" strokeWidth={20} paintOrder="stroke">= ?</text>
    </svg>
  </AbsoluteFill>
);
