// Thumbnail (BEFORE / AFTER panels): top = the muddy boot stomping YOU's fingers on the lip (POV, frame 5) with
// "THEY CHEATED" (CHEATED red); bottom = YOU on the summit holding the gold trophy in the sunset while the cheaters fall
// into the mud (story ~640) with "HE WON ANYWAY" (WON gold).
import React from "react";
import { AbsoluteFill } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { BlurDefs } from "./Film";
import { lookAt } from "./cam";
import { CheatScene, povCam } from "./scene";
import { GOLD, RED, SANS } from "./tl";

const TOP_T = 4, BOT_T = 745, MUD_T = 676;
export const CheatThumb: React.FC = () => {
  const IMPACT = `Impact, ${SANS}`;
  const top = povCam(0);
  const bot = lookAt([0.45, 70.9, -3.1], [-0.55, 71.15, 0.8], 1150);
  const mud = lookAt([-3.4, 65.9, -4.6], [-4.0, 64.5, 0], 1000);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs />
        <BlurDefs />
        <defs>
          <clipPath id="ch-th-top"><rect x={0} y={0} width={1080} height={960} /></clipPath>
          <clipPath id="ch-th-bot"><rect x={0} y={1080} width={1080} height={470} /></clipPath>
          <clipPath id="ch-th-mud"><rect x={0} y={1550} width={1080} height={370} /></clipPath>
        </defs>
        <g clipPath="url(#ch-th-top)"><g transform="translate(54 -575) scale(0.9)"><CheatScene t={TOP_T} hud={false} cam={top} /></g></g>
        <g clipPath="url(#ch-th-bot)"><g transform="translate(108 560) scale(0.8)"><CheatScene t={BOT_T} hud={false} cam={bot} /></g></g>
        <g clipPath="url(#ch-th-mud)"><g transform="translate(0 760)"><CheatScene t={MUD_T} hud={false} cam={mud} /></g></g>
        <rect x={0} y={1546} width={1080} height={8} fill="#000" />
        <Vignette a={0.15} />
        <rect x={0} y={0} width={1080} height={190} fill="#000" opacity={0.75} />
        <text x={540} y={148} textAnchor="middle" fontFamily={IMPACT} fontWeight={900} fontSize={140} stroke="#000" strokeWidth={14} paintOrder="stroke"><tspan fill="#fff">THEY </tspan><tspan fill={RED}>CHEATED</tspan></text>
        <rect x={0} y={900} width={1080} height={180} fill="#000" />
        <text x={540} y={1035} textAnchor="middle" fontFamily={IMPACT} fontWeight={900} fontSize={132} stroke="#000" strokeWidth={16} paintOrder="stroke"><tspan fill="#fff">HE </tspan><tspan fill={GOLD}>WON</tspan><tspan fill="#fff"> ANYWAY</tspan></text>
      </svg>
    </AbsoluteFill>
  );
};
