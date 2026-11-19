// Thumbnail for "Don't count the days. Make the days count." v6: the tide scene, side view at sunset (the figures must read).
// One frame holds the whole film: the same 365 days. COUNTED = "DAY 365" written in the sand, a wave already taking the last digit.
// BUILT = 365 rocks, a jetty out along the sun's gold path with YOU at its end. Headline: SAME 365 DAYS.
// Text kept inside the channel-grid safe zone (the grid crops ~150 px top and bottom).
import React from "react";
import { AbsoluteFill } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { Glow } from "../../kit/fx";
import { Defs } from "../samehours/StyleFrames";
import { GOLD, SANS, W } from "./common";
import { Scene3 } from "./s3_tide";

const Big: React.FC<{ x: number; y: number; s: string; size: number; c: string; anchor?: "middle" | "start" | "end" }> = ({ x, y, s, size, c, anchor = "middle" }) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily={SANS} fontWeight={900} fontSize={size} letterSpacing={2} fill={c} stroke="#000" strokeWidth={size * 0.15} paintOrder="stroke" strokeLinejoin="round">{s}</text>
);

export const Days2Thumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><Defs />
      <defs><linearGradient id="d2th-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0.9} /><stop offset="1" stopColor="#000" stopOpacity={0} /></linearGradient></defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      {/* the side view at sunset: COUNTING beside DAY 5 in the sand, YOU on the rock line he is building toward the sun */}
      <g transform="translate(540 1180) scale(1.12) translate(-482 -1170)"><Scene3 t={72} /></g>
      <Glow at={[700, 1080]} r={260} color={GOLD} a={0.22} />
      <Vignette a={0.3} />
      <rect x={0} y={0} width={1080} height={560} fill="url(#d2th-top)" />
      <Big x={540} y={330} s="COUNT THEM" size={128} c={W} />
      <Big x={540} y={480} s="OR USE THEM?" size={128} c={GOLD} />
    </svg>
  </AbsoluteFill>
);
