// Thumbnail: BEFORE / AFTER panels from the film (no speech bubbles, no title). Top: pinned under the tower of rocks, PRESSURE on top.
// Bottom: standing on the rim in the sunrise, the same rocks as diagonal steps below him. One huge word each, inside the grid-safe area
// (the channel grid crops ~150 px top and bottom of a 9:16 thumbnail).
import React from "react";
import { AbsoluteFill } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { LiftScene } from "./scene";

const GOLD = "#f2b640", RED = "#ff4b3e";
const Big: React.FC<{ y: number; s: string; c: string; size?: number; x?: number; anchor?: "start" | "middle" }> = ({ y, s, c, size = 150, x = 540, anchor = "middle" }) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily='Impact, "Arial Narrow", sans-serif' fontSize={size} letterSpacing={3} fill={c} stroke="#000" strokeWidth={size * 0.12} paintOrder="stroke" strokeLinejoin="round">{s}</text>
);
/** one panel: the film frame t, its screen point (fx, fy) placed at the panel centre, scaled k */
const Panel: React.FC<{ y0: number; t: number; fx: number; fy: number; k: number; id: string }> = ({ y0, t, fx, fy, k, id }) => (
  <g>
    <defs><clipPath id={id}><rect x={0} y={y0} width={1080} height={960} /></clipPath></defs>
    <g clipPath={`url(#${id})`}>
      <rect x={0} y={y0} width={1080} height={960} fill="#000" />
      <g transform={`translate(540 ${y0 + 480}) scale(${k}) translate(${-fx} ${-fy})`}><LiftScene f={t} words={false} /></g>
    </g>
  </g>
);
export const THUMB = { top: { t: 524, fx: 300, fy: 830, k: 0.7 }, bottom: { t: 690, fx: 880, fy: 1180, k: 0.72 } };
export const LiftThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs />
      <Panel id="lt-a" y0={0} {...THUMB.top} />
      <Panel id="lt-b" y0={960} {...THUMB.bottom} />
      <Vignette a={0.3} />
      <rect x={0} y={952} width={1080} height={16} fill="#000" />
      <path d="M500 930 L580 930 L540 990 Z" fill="#fff" stroke="#000" strokeWidth={6} strokeLinejoin="round" />
      <Big y={300} x={44} anchor="start" s="CRUSHED." c={RED} size={128} />
      <Big y={1180} s="LIFTED." c={GOLD} size={140} />
    </svg>
  </AbsoluteFill>
);
