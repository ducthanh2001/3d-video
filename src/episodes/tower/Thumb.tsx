// Thumbnail (BEFORE / AFTER panels, text differs from the title): top = the four towers the day before (frame 545) with the
// red "EARTHQUAKE IN 1 DAY"; bottom = after the quake (frame 700): only DISCIPLINE's tower standing among the rubble,
// "ONLY ONE SURVIVED" big on the black middle band.
import React from "react";
import { AbsoluteFill } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { BlurDefs } from "./Film";
import { TowerScene } from "./scene";
import { Cam, GOLD, RED, SANS, setCamOverride } from "./tl";

const TOP_T = 545, BOT_T = 700;
const TOP_CAM: Cam = { c: [0, -600], z: 0.56 };
const BOT_CAM: Cam = { c: [40, -250], z: 1.15 };
export const TowerThumb: React.FC = () => {
  setCamOverride(null);
  const IMPACT = `Impact, ${SANS}`;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs />
        <BlurDefs />
        <defs>
          <clipPath id="tw-th-top"><rect x={0} y={0} width={1080} height={960} /></clipPath>
          <clipPath id="tw-th-bot"><rect x={0} y={960} width={1080} height={960} /></clipPath>
        </defs>
        <g clipPath="url(#tw-th-top)"><g transform="translate(0 -380)"><TowerScene t={TOP_T} hud={false} cam={TOP_CAM} labels={false} /></g></g>
        <g clipPath="url(#tw-th-bot)"><g transform="translate(0 480)"><TowerScene t={BOT_T} hud={false} cam={BOT_CAM} labels={false} /></g></g>
        <Vignette a={0.15} />
        {/* top: the red countdown */}
        <rect x={0} y={0} width={1080} height={190} fill="#000" opacity={0.78} />
        <text x={540} y={140} textAnchor="middle" fontFamily={IMPACT} fontWeight={900} fontSize={118} fill={RED} stroke="#000" strokeWidth={14} paintOrder="stroke">EARTHQUAKE IN 1 DAY</text>
        {/* the middle band */}
        <rect x={0} y={900} width={1080} height={190} fill="#000" />
        <text x={540} y={1040} textAnchor="middle" fontFamily={IMPACT} fontWeight={900} fontSize={132} stroke="#000" strokeWidth={16} paintOrder="stroke">
          <tspan fill="#fff">ONLY </tspan><tspan fill={GOLD}>ONE</tspan><tspan fill="#fff"> SURVIVED</tspan>
        </text>
      </svg>
    </AbsoluteFill>
  );
};
