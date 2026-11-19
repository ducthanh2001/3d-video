// Thumbnail: the fishing hook at its payoff (both stick figures big): LOUD stunned with 0 fish, QUIET holding the giant gold fish.
import React from "react";
import { AbsoluteFill } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs } from "../samehours/StyleFrames";
import { GOLD, SERIF, W } from "./common";
import { Scene1 } from "./s1_fish";

const Big: React.FC<{ y: number; s: string; c: string; size?: number }> = ({ y, s, c, size = 118 }) => (
  <text x={540} y={y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={size} letterSpacing={size * 0.06} fill={c} stroke="#000" strokeWidth={size * 0.16} paintOrder="stroke" strokeLinejoin="round">{s}</text>
);
export const SilenceThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><Defs />
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <g transform="translate(540 1400) scale(1.0) translate(-540 -1140)"><Scene1 t={219} /></g>
      <Vignette a={0.25} />
      <Big y={250} s="SHOUT LESS." c={W} />
      <Big y={390} s="CATCH MORE." c={GOLD} />
    </svg>
  </AbsoluteFill>
);

import { Scene3 } from "./s3_slope";
import { Scene2 } from "./s2_hall";
/** B: the ski scene after the swing: every camera beam on QUIET, LOUD left in the dark */
export const SilenceThumbB: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><Defs />
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <g transform="translate(540 1330) scale(0.94) translate(-540 -1140)"><Scene3 t={146} /></g>
      <Vignette a={0.25} />
      <Big y={250} s="HE TALKED." c={W} />
      <Big y={390} s="YOU JUMPED." c={GOLD} />
    </svg>
  </AbsoluteFill>
);
/** C: the hall at NIGHT 1,000: the full house on its feet */
export const SilenceThumbC: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><Defs />
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <g transform="translate(540 1300) scale(1.0) translate(-540 -1080)"><Scene2 t={322} /></g>
      <rect x={0} y={0} width={1080} height={470} fill="#000" opacity={0.55} />
      <Vignette a={0.25} />
      <Big y={250} s="NOBODY LISTENED." c={W} size={84} />
      <Big y={380} s="NOW THEY STAND." c={GOLD} size={84} />
    </svg>
  </AbsoluteFill>
);
