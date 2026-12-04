// YOU'RE NOT BEHIND (garage). Shared 2.5D ROOM SHELL, INTEGRATOR-owned (SETS-A and SETS-B import it; ask the integrator for changes).
// The competitor's room: dark back wall, darker ceiling band with white strip lights, soft light cones down the wall, a floor that
// recedes in perspective, near-black above the ceiling and below the floor.
import React from "react";
import { BG, CEIL, CEIL_Y, FLOOR, FLOOR_FRONT_Y, WALL, WALL_BASE_Y, WALL_DK } from "./tl";

export const KitDefs: React.FC = () => (
  <defs>
    <linearGradient id="gk-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={WALL_DK} /><stop offset="0.35" stopColor={WALL} /><stop offset="1" stopColor={WALL_DK} /></linearGradient>
    <linearGradient id="gk-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#30343b" /><stop offset="1" stopColor={FLOOR} /></linearGradient>
    <linearGradient id="gk-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity="0.20" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></linearGradient>
    <linearGradient id="gk-fadeTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={BG} /><stop offset="1" stopColor={BG} stopOpacity="0" /></linearGradient>
    <linearGradient id="gk-fadeBot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={BG} stopOpacity="0" /><stop offset="1" stopColor={BG} /></linearGradient>
    <filter id="gk-blur8"><feGaussianBlur stdDeviation="8" /></filter>
  </defs>
);

/** the room box. lights = x centres of the ceiling strip lights; on = 0..1 brightness (night rooms ~0.35); x0/x1 = room extent */
export const Room: React.FC<{ lights?: number[]; on?: number; x0?: number; x1?: number; ceilY?: number; tint?: string }> = ({ lights = [270, 810], on = 1, x0 = -600, x1 = 1680, ceilY = CEIL_Y, tint }) => (
  <g>
    <rect x={x0} y={ceilY - 900} width={x1 - x0} height={900} fill={BG} />
    <rect x={x0} y={ceilY - 60} width={x1 - x0} height={60} fill={CEIL} />
    <rect x={x0} y={ceilY} width={x1 - x0} height={WALL_BASE_Y - ceilY} fill="url(#gk-wall)" />
    {tint && <rect x={x0} y={ceilY} width={x1 - x0} height={WALL_BASE_Y - ceilY} fill={tint} opacity={0.18} />}
    {lights.map((x, i) => (
      <g key={i} opacity={on}>
        <path d={`M${x - 70} ${ceilY} L${x + 70} ${ceilY} L${x + 230} ${WALL_BASE_Y} L${x - 230} ${WALL_BASE_Y} Z`} fill="url(#gk-cone)" />
        <rect x={x - 80} y={ceilY - 14} width={160} height={7} rx={3} fill="#f6f7f8" />
        <rect x={x - 90} y={ceilY - 20} width={180} height={18} rx={6} fill="#ffffff" opacity={0.25} filter="url(#gk-blur8)" />
      </g>
    ))}
    <rect x={x0} y={WALL_BASE_Y - 8} width={x1 - x0} height={8} fill={WALL_DK} />
    <rect x={x0} y={WALL_BASE_Y} width={x1 - x0} height={FLOOR_FRONT_Y - WALL_BASE_Y} fill="url(#gk-floor)" />
    {Array.from({ length: 16 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / 15; const xb = 540 + (x - 540) * 1.6; return <line key={i} x1={x} y1={WALL_BASE_Y} x2={xb} y2={FLOOR_FRONT_Y} stroke="#000" strokeOpacity={0.12} strokeWidth={2} />; })}
    {lights.map((x, i) => <ellipse key={i} cx={x} cy={(WALL_BASE_Y + FLOOR_FRONT_Y) / 2 - 20} rx={230} ry={60} fill="#ffffff" opacity={0.05 * on} />)}
    <rect x={x0} y={FLOOR_FRONT_Y - 60} width={x1 - x0} height={60} fill="url(#gk-fadeBot)" />
    <rect x={x0} y={FLOOR_FRONT_Y} width={x1 - x0} height={900} fill={BG} />
  </g>
);
