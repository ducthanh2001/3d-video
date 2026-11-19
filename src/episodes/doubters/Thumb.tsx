// Thumbnail (v4): BEFORE / AFTER panels from the pool hook. Top: day 1, the adult in armbands sinks while the 4 doubters laugh.
// Bottom: day 1,000, YOU's fist up at the finish wall, the same 4 standing and clapping in the front row.
import React from "react";
import { AbsoluteFill } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs } from "../samehours/StyleFrames";
import { GOLD, SANS, W } from "./common";
import { ScenePool } from "./s1_pool";

const Big: React.FC<{ y: number; s: string; c: string; size?: number }> = ({ y, s, c, size = 96 }) => (
  <text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={size} letterSpacing={1} fill={c} stroke="#000" strokeWidth={size * 0.17} paintOrder="stroke" strokeLinejoin="round">{s}</text>
);
/** one panel: the scene at frame t, its point (fx, fy) placed at the panel centre, scaled k */
const Panel: React.FC<{ y0: number; t: number; fx: number; fy: number; k: number; id: string }> = ({ y0, t, fx, fy, k, id }) => (
  <g>
    <defs><clipPath id={id}><rect x={0} y={y0} width={1080} height={960} /></clipPath></defs>
    <g clipPath={`url(#${id})`}>
      <rect x={0} y={y0} width={1080} height={960} fill="#000" />
      <g transform={`translate(540 ${y0 + 520}) scale(${k}) translate(${-fx} ${-fy})`}><ScenePool t={t} /></g>
    </g>
  </g>
);
export const DoubtersThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><Defs />
      <Panel id="th-a" y0={0} t={22} fx={500} fy={1180} k={0.98} />
      <Panel id="th-b" y0={960} t={250} fx={540} fy={1185} k={0.9} />
      <Vignette a={0.25} />
      <rect x={0} y={950} width={1080} height={20} fill="#000" />
      <Big y={150} s="THEY LAUGHED." c={W} size={104} />
      <Big y={1110} s="NOW THEY CLAP." c={GOLD} size={104} />
    </svg>
  </AbsoluteFill>
);
