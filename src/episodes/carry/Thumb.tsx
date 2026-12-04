// Thumbnail 1080x1920 (composition CarryThumb): top = the red wall FAILURE falling on YOU, red "IT HITS YOU.";
// bottom = YOU grabbing the gold star, gold "IT CARRIES YOU.". Text inside the channel grid safe zone.
import React from "react";
import { AbsoluteFill } from "remotion";
import { CarryFrame } from "./Film";

const st = { stroke: "#000", strokeWidth: 16, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };
export const CarryThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 960, overflow: "hidden" }}><div style={{ position: "absolute", left: 0, top: -850, width: 1080, height: 1920 }}><CarryFrame f={244} bare /></div></div>
    <div style={{ position: "absolute", left: 0, top: 960, width: 1080, height: 960, overflow: "hidden" }}><div style={{ position: "absolute", left: 0, top: -380, width: 1080, height: 1920 }}><CarryFrame f={672} bare /></div></div>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0 }}>
      <rect x={0} y={952} width={1080} height={16} fill="#222" />
      <g fontFamily='Impact, "Arial Narrow", sans-serif' textAnchor="middle" letterSpacing={3}>
        <text x={540} y={880} fontSize={140} fill="#e2382f" {...st}>IT HITS YOU.</text>
        <text x={540} y={1720} fontSize={130} fill="#f2b640" {...st}>IT CARRIES YOU.</text>
      </g>
    </svg>
  </AbsoluteFill>
);
