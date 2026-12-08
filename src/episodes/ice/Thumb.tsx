// Thumbnail 1080x1920 (composition IceThumb): top half = DAY 120, YOU leaning on the pick, worn out, the ice still there;
// bottom half = DAY 121, the last layer gone, YOU jumping for joy in the sunlight. Text kept inside the channel grid safe zone (the grid crops ~150 px top and bottom).
import React from "react";
import { AbsoluteFill } from "remotion";
import { Grain, KitDefs, Vignette } from "../../kit/materials";
import { IceDefs, IceScene } from "./scene";

const GOLD = "#f2b640", WHITE = "#f4f4f2";
const st = { stroke: "#000", strokeWidth: 16, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };
export const IceThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><IceDefs />
      <defs><clipPath id="th-top"><rect x={0} y={0} width={1080} height={960} /></clipPath><clipPath id="th-bot"><rect x={0} y={960} width={1080} height={960} /></clipPath></defs>
      <g clipPath="url(#th-top)"><g transform="translate(0 -330)"><IceScene f={386} /></g></g>
      <g clipPath="url(#th-bot)"><g transform="translate(0 340)"><IceScene f={655} /></g></g>
      <rect x={0} y={950} width={1080} height={20} fill="#000" />
      <Vignette a={0.45} />
      <Grain f={3} a={0.04} />
      <g fontFamily='Impact, "Arial Narrow", sans-serif' textAnchor="middle" letterSpacing={3}>
        <text x={540} y={230} fontSize={120} fill={WHITE} {...st}>DAY 120:</text>
        <text x={540} y={352} fontSize={120} fill="#ff4b3e" {...st}>STILL ICE.</text>
        <text x={540} y={1690} fontSize={170} fill={GOLD} {...st}>DAY 121.</text>
      </g>
    </svg>
  </AbsoluteFill>
);
