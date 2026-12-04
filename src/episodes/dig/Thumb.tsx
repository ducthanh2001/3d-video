// Thumbnail: the vertical shaft cross-section (the reveal framing): YOU small, red hands, mid-swing; the glittering diamond lake
// right below his feet; "PAIN + PATIENCE = ?" big on a black band at the top.
import React from "react";
import { AbsoluteFill } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { DigScene } from "./scene";

const SANS = '"Segoe UI", Arial, sans-serif';
export const DigThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs />
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <g transform="translate(522 1480) scale(1.5) translate(-522 -1480)"><DigScene t={530} bare youAt={471.5} /></g>
      <Vignette a={0.18} />
      <rect x={0} y={0} width={1080} height={500} fill="#000" />
      <text x={540} y={240} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontWeight={900} fontSize={124} stroke="#000" strokeWidth={18} paintOrder="stroke">
        <tspan fill="#ff3b30">PAIN</tspan><tspan fill="#fff"> + </tspan><tspan fill="#ffcf5a">PATIENCE</tspan>
      </text>
      <text x={540} y={410} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontWeight={900} fontSize={150} fill="#fff" stroke="#000" strokeWidth={20} paintOrder="stroke">= ?</text>
    </svg>
  </AbsoluteFill>
);
