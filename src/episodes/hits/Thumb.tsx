// Thumbnail 1080x1920 (composition HitsThumb): top = the wave about to hit (FIGHTS IT standing into it), red "IT HITS YOU.";
// bottom = YOU inside the sunlit tube, gold "IT CARRIES YOU.". Text inside the channel grid safe zone.
import React from "react";
import { AbsoluteFill } from "remotion";
import { HitsFrame } from "./Film";

const st = { stroke: "#000", strokeWidth: 16, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };
export const HitsThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 960, overflow: "hidden" }}><div style={{ position: "absolute", left: 0, top: -470, width: 1080, height: 1920 }}><HitsFrame f={44} bare /></div></div>
    <div style={{ position: "absolute", left: 0, top: 960, width: 1080, height: 960, overflow: "hidden" }}><div style={{ position: "absolute", left: 0, top: -560, width: 1080, height: 1920 }}><HitsFrame f={652} bare /></div></div>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0 }}>
      <rect x={0} y={952} width={1080} height={16} fill="#000" />
      <g fontFamily='Impact, "Arial Narrow", sans-serif' textAnchor="middle" letterSpacing={3}>
        <text x={540} y={300} fontSize={140} fill="#ff4b3e" {...st}>IT HITS YOU.</text>
        <text x={540} y={1700} fontSize={130} fill="#f2b640" {...st}>IT CARRIES YOU.</text>
      </g>
    </svg>
  </AbsoluteFill>
);
