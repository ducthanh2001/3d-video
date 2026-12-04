// Preview composition for the you agent (WDYouTest in Root.tsx): YOU in a grey wheel (spokes turn clockwise with
// wheelAngle), the platform, the gap and the path; a camera on YOU (follows him after 540).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { AXLE_Y, COIN, EDGE_X, GAP_END_X, PLATFORM_Y, R, RIM_T, WHEELS, doorOpen, pathY, wheelAngle } from "./tl";
import { COIN_AT_FEET, DOOR_SILL, DREAM_RIM_SPOT, You, dreamHeld, youHelpHand, youRoot } from "./you";

const AX = WHEELS.you.x;
const camAt = (t: number) => {
  const still = { x: 360, y: AXLE_Y + 40 };
  if (t < 540 || t >= 775) return still;
  const r = youRoot(t), u = Math.min(1, (t - 540) / 20), k = u * u * (3 - 2 * u);
  return { x: still.x + (Math.max(r.x, 360) - still.x) * k, y: still.y + (r.y - 230 - still.y) * k };
};

export const WDYouTest: React.FC = () => {
  const t = useCurrentFrame();
  const c = camAt(t), z = 1.1;
  const ang = (wheelAngle("you", t) * 180) / Math.PI; // clockwise: rim under his feet moves left
  const path = Array.from({ length: 60 }, (_, i) => { const x = GAP_END_X + i * 40; return `${i ? "L" : "M"}${x} ${pathY(x).toFixed(1)}`; }).join(" ");
  const d = dreamHeld(t), hh = youHelpHand(t);
  const coinVis = t >= COIN.land && t < COIN.kick;
  return (
    <AbsoluteFill style={{ background: "#0b0d12" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <g transform={`translate(540 960) scale(${z}) translate(${-c.x} ${-c.y})`}>
          <rect x={-1200} y={PLATFORM_Y} width={EDGE_X + 1200} height={600} fill="#1b1e26" />
          <line x1={-1200} y1={PLATFORM_Y} x2={EDGE_X} y2={PLATFORM_Y} stroke="#555" strokeWidth={4} />
          <path d={`${path} L${GAP_END_X + 2400} 2400 L${GAP_END_X} 2400 Z`} fill="#1b1e26" />
          <path d={path} fill="none" stroke="#8a7a4a" strokeWidth={4} />
          <circle cx={AX} cy={AXLE_Y} r={R - RIM_T / 2} fill="none" stroke="#666" strokeWidth={RIM_T} />
          <g transform={`rotate(${ang} ${AX} ${AXLE_Y})`}>
            {Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return <line key={i} x1={AX} y1={AXLE_Y} x2={AX + Math.cos(a) * (R - RIM_T)} y2={AXLE_Y + Math.sin(a) * (R - RIM_T)} stroke="#444" strokeWidth={6} />; })}
            <rect x={AX - 6} y={AXLE_Y + R - RIM_T - 2} width={12} height={RIM_T + 4} fill="#ff3b30" />
          </g>
          {t >= 285 && <path d={`M${AX + R} ${AXLE_Y} A${R} ${R} 0 0 1 ${AX + R * Math.cos(1.1)} ${AXLE_Y + R * Math.sin(1.1)}`} fill="none" stroke="#0b0d12" strokeWidth={RIM_T + 4} />}
          {t >= 285 && <line x1={DOOR_SILL[0]} y1={DOOR_SILL[1]} x2={DOOR_SILL[0] + 150 * Math.cos(-0.2 - 1.2 * doorOpen(t))} y2={DOOR_SILL[1] + 150 * Math.sin(-0.2 - 1.2 * doorOpen(t))} stroke="#777" strokeWidth={8} />}
          <circle cx={DOOR_SILL[0]} cy={DOOR_SILL[1]} r={5} fill="#ff3b30" />
          <circle cx={AX} cy={AXLE_Y} r={14} fill="#777" />
          {t >= 285 && t < 470 && <rect x={DREAM_RIM_SPOT[0] - 22} y={DREAM_RIM_SPOT[1] - 16} width={44} height={32} fill="#c9c2a8" opacity={0.7} />}
          {coinVis && <circle cx={COIN_AT_FEET[0]} cy={COIN_AT_FEET[1] - 9} r={9} fill="#ffcf5a" />}
          <You t={t} />
          {d && <rect x={-20 + d.pos[0]} y={-15 + d.pos[1]} width={40 * (1 - 0.5 * d.crush)} height={30 * (1 - 0.5 * d.crush)} fill="#e8e0c0" stroke="#333" transform={`rotate(${d.rot} ${d.pos[0]} ${d.pos[1]})`} />}
          {hh && <circle cx={hh[0]} cy={hh[1]} r={10} fill="none" stroke="#5ad" strokeWidth={4} />}
        </g>
        <text x={40} y={90} fill="#fff" fontSize={60} fontFamily="monospace">{t}</text>
      </svg>
    </AbsoluteFill>
  );
};
