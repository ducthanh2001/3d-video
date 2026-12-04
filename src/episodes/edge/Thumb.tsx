// Thumbnail 1080x1920 (composition EdgeThumb): top = YOU stopped dead at the open edge, "YOU SAW THE DROP."; bottom = the
// blindfolded ones laughing in the gold, gold "THEY JUMPED.". Text inside the channel grid safe zone.
import React from "react";
import { AbsoluteFill } from "remotion";
import { EdgeFrame } from "./Film";

const st = { stroke: "#000", strokeWidth: 16, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };
export const EdgeThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 960, overflow: "hidden" }}><div style={{ position: "absolute", left: 0, top: -280, width: 1080, height: 1920 }}><EdgeFrame f={452} bare /></div></div>
    <div style={{ position: "absolute", left: 0, top: 960, width: 1080, height: 960, overflow: "hidden" }}><div style={{ position: "absolute", left: 0, top: -760, width: 1080, height: 1920 }}><EdgeFrame f={507} bare /></div></div>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0 }}>
      <rect x={0} y={952} width={1080} height={16} fill="#111" />
      <g fontFamily='Impact, "Arial Narrow", sans-serif' textAnchor="middle" letterSpacing={3}>
        <text x={520} y={200} fontSize={130} fill="#f4f4f2" {...st}>YOU SAW IT.</text>
        <text x={520} y={1720} fontSize={130} fill="#f2b640" {...st}>THEY JUMPED.</text>
      </g>
    </svg>
  </AbsoluteFill>
);
