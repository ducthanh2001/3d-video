// Thumbnail v5: THE WALL — YOU glowing mid-punch at the heavily cracked wall in the rain (frame 973, the 13th grind punch
// lands), the four mockers on the top; "YOU CAN'T?" big on a black band at the top (like weight/Thumb.tsx).
import React from "react";
import { AbsoluteFill } from "remotion";
import { KitDefs, Vignette } from "../../kit/materials";
import { Scene3W, toS3w, you3w } from "./s3_wall";
import { jw, solve } from "./figs";
import { YouTag } from "./ui";
import { RED } from "./tl";
import { Cam3 } from "./wall_tl";

const SANS = '"Segoe UI", Arial, sans-serif';
const T = 973.3;
const CAM: Cam3 = { c: [580, -560], z: 0.84 };
export const YouCanThumb: React.FC = () => {
  const st = you3w(T), h = toS3w(T, jw(st, solve(st.pose).head), CAM);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs />
        <defs>
          {[4, 6, 16, 30].map((s) => (
            <filter key={s} id={`yc-b${s}`} filterUnits="userSpaceOnUse" x={-20000} y={-20000} width={40000} height={40000}><feGaussianBlur stdDeviation={s} /></filter>
          ))}
        </defs>
        <rect x={0} y={0} width={1080} height={1920} fill="#141418" />
        <Scene3W t={T} cam={CAM} hud={false} />
        <Vignette a={0.15} />
        <YouTag at={[h[0] - 90, h[1] - 10]} a={1} fs={44} />
        <rect x={0} y={0} width={1080} height={390} fill="#000" />
        <text x={540} y={280} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontWeight={900} fontSize={210} stroke="#000" strokeWidth={18} paintOrder="stroke">
          <tspan fill="#fff">YOU CAN</tspan><tspan fill={RED}>'T</tspan><tspan fill="#fff">?</tspan>
        </text>
      </svg>
    </AbsoluteFill>
  );
};
