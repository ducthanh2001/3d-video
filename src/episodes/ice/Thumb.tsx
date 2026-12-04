// Thumbnail (BEFORE / AFTER panels): top = the four on the cracking ice (frame ~70, the spider web spreading) with
// "WHO SURVIVES?"; bottom = DISCIPLINE flat on the bank hauling TALENT out of the water with the branch (frame ~690) and
// "THE SLOWEST WON" (SLOWEST in gold).
import React from "react";
import { AbsoluteFill } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { BlurDefs } from "./Film";
import { lookAt, setCamOverride } from "./cam";
import { IceScene } from "./scene";
import { GOLD, SANS } from "./tl";

const TOP_T = 60, BOT_T = 692;
const TOP_CAM = lookAt([-161.5, 4.4, 1.0], [-160.6, 0.5, 11.2], 850);
const BOT_CAM = lookAt([-0.75, 0.9, 12.6], [-0.75, 0.3, 8.9], 1080);
export const IceThumb: React.FC = () => {
  setCamOverride(null);
  const IMPACT = `Impact, ${SANS}`;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs />
        <BlurDefs />
        <defs>
          <clipPath id="ic-th-top"><rect x={0} y={0} width={1080} height={960} /></clipPath>
          <clipPath id="ic-th-bot"><rect x={0} y={960} width={1080} height={960} /></clipPath>
        </defs>
        <g clipPath="url(#ic-th-top)"><g transform="translate(0 -420)"><IceScene t={TOP_T} hud={false} cam={TOP_CAM} /></g></g>
        <g clipPath="url(#ic-th-bot)"><g transform="translate(0 420)"><IceScene t={BOT_T} hud={false} cam={BOT_CAM} labels={false} /></g></g>
        <Vignette a={0.15} />
        <rect x={0} y={0} width={1080} height={190} fill="#000" opacity={0.7} />
        <text x={540} y={145} textAnchor="middle" fontFamily={IMPACT} fontWeight={900} fontSize={136} fill="#fff" stroke="#000" strokeWidth={14} paintOrder="stroke">WHO SURVIVES?</text>
        <rect x={0} y={900} width={1080} height={180} fill="#000" />
        <text x={540} y={1035} textAnchor="middle" fontFamily={IMPACT} fontWeight={900} fontSize={128} stroke="#000" strokeWidth={16} paintOrder="stroke">
          <tspan fill="#fff">THE </tspan><tspan fill={GOLD}>SLOWEST</tspan><tspan fill="#fff"> WON</tspan>
        </text>
      </svg>
    </AbsoluteFill>
  );
};
