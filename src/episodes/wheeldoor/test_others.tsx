// Preview composition for the others agent (WDOthersTest in Root.tsx): a 2x2 grid of views over placeholder wheels/platform/tower.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { AXLE_Y, EDGE_X, GAP_END_X, NIGHT, PLATFORM_Y, R, RIM_T, TOWER, WHEELS, WheelId, pathY, towerPower, wheelAngle, BUBBLES } from "./tl";
import { OTHER_HATCH_ANGLE, Others, otherHead, otherRoot } from "./others";

const World: React.FC<{ t: number }> = ({ t }) => {
  const path = Array.from({ length: 40 }, (_, i) => { const x = GAP_END_X + i * 60; return `${i ? "L" : "M"}${x} ${pathY(x)}`; }).join(" ");
  const p = towerPower(t);
  return (
    <g>
      <rect x={TOWER.x0} y={TOWER.top} width={TOWER.x1 - TOWER.x0} height={PLATFORM_Y - TOWER.top} fill="#1b1e26" stroke="#555" strokeWidth={4} />
      {Array.from({ length: 12 }, (_, i) => <rect key={i} x={TOWER.x0 + 40} y={TOWER.top + 60 + i * 140} width={TOWER.x1 - TOWER.x0 - 80} height={70} fill="#ffb760" opacity={0.25 * p} />)}
      <line x1={TOWER.x1 - 80} y1={TOWER.top} x2={TOWER.x1 + 80} y2={TOWER.top} stroke="#888" strokeWidth={8} />
      <path d={`M${TOWER.x1 + 76} ${TOWER.top} l0 -80`} stroke="#888" strokeWidth={6} />
      <line x1={-3000} y1={PLATFORM_Y} x2={EDGE_X} y2={PLATFORM_Y} stroke="#777" strokeWidth={6} />
      <path d={path} stroke="#777" strokeWidth={6} fill="none" />
      <path d={`M${GAP_END_X} ${PLATFORM_Y} L${GAP_END_X} 2600 M${EDGE_X} ${PLATFORM_Y} L${EDGE_X} 2600`} stroke="#444" strokeWidth={4} />
      {(Object.keys(WHEELS) as WheelId[]).map((id) => {
        const w = WHEELS[id], a = (-wheelAngle(id, t) * 180) / Math.PI;
        const hatch = id === "you" ? 0.55 : OTHER_HATCH_ANGLE, rr = R - RIM_T / 2;
        return (
          <g key={id}>
            <circle cx={w.x} cy={AXLE_Y} r={rr} fill="none" stroke="#4a4a4a" strokeWidth={RIM_T} />
            <g transform={`translate(${w.x} ${AXLE_Y}) rotate(${a})`}>{[0, 45, 90, 135].map((s) => <line key={s} x1={-R} y1={0} x2={R} y2={0} transform={`rotate(${s})`} stroke="#333" strokeWidth={6} />)}</g>
            <path d={`M${w.x + Math.cos(hatch - 0.25) * rr} ${AXLE_Y + Math.sin(hatch - 0.25) * rr} A${rr} ${rr} 0 0 1 ${w.x + Math.cos(hatch + 0.25) * rr} ${AXLE_Y + Math.sin(hatch + 0.25) * rr}`} stroke={NIGHT} strokeWidth={RIM_T + 4} fill="none" />
            <text x={w.x} y={AXLE_Y - R - 20} fill="#ff3b30" fontSize={40} textAnchor="middle" fontFamily="Arial">{id}</text>
          </g>
        );
      })}
    </g>
  );
};

const View: React.FC<{ t: number; x: number; y: number; cx: number; cy: number; z: number; label: string }> = ({ t, x, y, cx, cy, z, label }) => {
  const bubble = BUBBLES.find((b) => t >= b.from && t < b.to && b.who !== "you");
  const hp = bubble ? otherHead(bubble.who as "boss" | "oldYou", t) : null;
  return (
    <svg x={x} y={y} width={540} height={960} viewBox="0 0 540 960">
      <rect width={540} height={960} fill={NIGHT} stroke="#333" strokeWidth={4} />
      <g transform={`translate(270 480) scale(${z}) translate(${-cx} ${-cy})`}>
        <World t={t} />
        <Others t={t} />
        {hp && <g><circle cx={hp[0]} cy={hp[1]} r={8} fill="#ff3b30" /><text x={hp[0] + 30} y={hp[1] - 60} fill="#fff" fontSize={36} fontFamily="Arial">{bubble!.text}</text></g>}
      </g>
      <text x={12} y={34} fill="#aaa" fontSize={26} fontFamily="Arial">{label} t={t}</text>
    </svg>
  );
};

export const WDOthersTest: React.FC = () => {
  const t = useCurrentFrame();
  const w1 = otherRoot("worker1", t), old = otherRoot("oldYou", t);
  const coinWide = t >= 438 && t < 520;
  return (
    <AbsoluteFill style={{ background: NIGHT }}>
      <svg width={1080} height={1920}>
        <View t={t} x={0} y={0} cx={Math.max(-900, Math.min(w1.x, 900))} cy={1100} z={0.75} label="worker1" />
        <View t={t} x={540} y={0} cx={t < 640 ? -300 : Math.min(old.x, 700)} cy={1110} z={0.8} label="old you" />
        <View t={t} x={0} y={960} cx={-2160} cy={-830} z={0.95} label="boss" />
        <View t={t} x={540} y={960} cx={coinWide ? -900 : 100} cy={coinWide ? 330 : 1150} z={coinWide ? 0.16 : 0.3} label="gap/path" />
      </svg>
    </AbsoluteFill>
  );
};
