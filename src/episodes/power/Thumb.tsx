// Thumbnail: stage 4 — YOU uppercutting the glass ceiling covered in glowing spiderweb cracks, the mockers panicking on top,
// with the open equation "PAIN + PURPOSE = ?" big.
import React from "react";
import { AbsoluteFill } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs, GOLD, SANS } from "../samehours/StyleFrames";
import { PowerScene } from "./scene";

export const PowerThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><Defs />
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <PowerScene t={520} />
      <Vignette a={0.2} />
      <rect x={0} y={0} width={1080} height={520} fill="#000" />
      <text x={540} y={250} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontWeight={900} fontSize={118} stroke="#000" strokeWidth={18} paintOrder="stroke">
        <tspan fill="#ff3b30">PAIN</tspan><tspan fill="#fff"> + </tspan><tspan fill={GOLD}>PURPOSE</tspan>
      </text>
      <text x={540} y={420} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontWeight={900} fontSize={150} fill="#fff" stroke="#000" strokeWidth={20} paintOrder="stroke">= ?</text>
    </svg>
  </AbsoluteFill>
);
