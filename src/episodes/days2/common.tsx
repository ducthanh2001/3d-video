// Shared pieces of "Make the days count" v6 (SCRIPT-make-the-days-count-v6.md): six reveal vignettes, COUNTING (grey) vs YOU (white).
// Every scene is a pure function of its own local frame t (0 = the scene's first frame, 30 fps). The film shell (Film.tsx) draws the
// quote at the top (y 440-620) over a black gradient band 0-640, adds the flip punch/shake and the transitions.
import React from "react";
import { HeroLook } from "../../kit/hero";
import { BOLD, BOLD_GREY, GOLD, RED, SANS } from "../samehours/StyleFrames";
export { Counter, Tag, bump, cam, fmt, mix, rnd, rollAt, rotP, ap, W, DIM } from "../days/common";
export { GOLD, RED, SANS };

/** YOU: bold white, glows in light */
export const YOU_LOOK: HeroLook = BOLD;
/** COUNTING: bold grey */
export const CNT_LOOK: HeroLook = BOLD_GREY;
/** an old version of either (paler, thinner limbs read as age together with a bent pose) */
export const OLD_GREY: HeroLook = { ...BOLD_GREY, body: "#8e8e95", far: "#66666c" };

/** the two labels that follow the figures all film */
export const LabelTag: React.FC<{ x: number; y: number; who: "you" | "counting"; op?: number; gold?: boolean; size?: number }> = ({ x, y, who, op = 1, gold, size }) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={size ?? (who === "you" ? 50 : 42)} letterSpacing={3}
    fill={who === "you" ? (gold ? GOLD : "#f4f4f4") : "#a9a9b2"} opacity={op} stroke="#000" strokeWidth={9} paintOrder="stroke" strokeLinejoin="round">
    {who === "you" ? "YOU" : "COUNTING"}
  </text>
);

/** scene table (frames in film time). flip = local frame of quote line 2 = the reveal. */
export const SCENES = [
  { id: "walls", start: 0, len: 190, flip: 95 },
  { id: "coins", start: 190, len: 171, flip: 57 },
  { id: "tide", start: 361, len: 171, flip: 76 },
  { id: "podium", start: 532, len: 171, flip: 76 }, // flip = film 608 = the 808 drop of FUNK UNIVERSO from 0:00
  { id: "glass", start: 703, len: 171, flip: 76 },
  { id: "old", start: 874, len: 190, flip: 76 },
] as const;
export const DAYS2_LEN = 1064;
