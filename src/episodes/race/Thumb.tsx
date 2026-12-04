// Thumbnail: the group shot (frame 120) — TALENT, MOTIVATION, DISCIPLINE up the slope, YOU last at the start line, and the question big on a black band: "WHO REACHES THE TOP?"
import React from "react";
import { AbsoluteFill } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs, GOLD, SANS } from "../samehours/StyleFrames";
import { RaceScene } from "./scene";
import { setCamOverride } from "./tl";

export const THUMB_T = 120;
export const RaceThumb: React.FC = () => {
  setCamOverride(null);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs /><Defs />
        <rect x={0} y={0} width={1080} height={1920} fill="#141418" />
        <RaceScene t={THUMB_T} hud={false} />
        <Vignette a={0.2} />
        <rect x={0} y={0} width={1080} height={330} fill="#000" />
        <text x={540} y={150} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontWeight={900} fontSize={128} fill="#fff" stroke="#000" strokeWidth={18} paintOrder="stroke">WHO REACHES</text>
        <text x={540} y={290} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontWeight={900} fontSize={140} stroke="#000" strokeWidth={18} paintOrder="stroke">
          <tspan fill="#fff">THE </tspan><tspan fill={GOLD}>TOP?</tspan>
        </text>
      </svg>
    </AbsoluteFill>
  );
};
