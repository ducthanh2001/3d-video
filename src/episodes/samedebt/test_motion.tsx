// Preview composition owned by the Motion agent (SDMotionTest in Root.tsx): both lanes as plain dark boxes, the ground from groundY,
// house rectangles at HOME / DREAM, the rock as a grey circle at rockX / rockR (tl.ts), and the CAST on top, to check contact + acting.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { DREAM, HOME, LANES, LANE_H, LANE_W, LaneId, groundY } from "./tl";
import { CastSD, SDDefs } from "./figs";
import { figJoints, figsAt, rockC } from "./cast";

const groundPath = () => {
  const pts: string[] = [];
  for (let x = 0; x <= LANE_W; x += 20) pts.push(`${x},${groundY(x).toFixed(1)}`);
  return `M0,${LANE_H} L${pts.join(" L")} L${LANE_W},${LANE_H} Z`;
};

const Lane: React.FC<{ lane: LaneId; t: number; debug: boolean }> = ({ lane, t, debug }) => {
  const C = rockC(lane, t);
  const tt = t >= 570 ? t - 600 : t;
  const showRock = lane === "run" || tt < 500;
  const figs = figsAt(lane, t);
  return (
    <g transform={`translate(0 ${LANES[lane].y0})`}>
      <rect x={0} y={0} width={LANE_W} height={LANE_H} fill="#16161b" />
      <ellipse cx={540} cy={420} rx={520} ry={420} fill={LANES[lane].color} opacity={0.07} />
      <path d={groundPath()} fill="#222228" stroke="#55555f" strokeWidth={3} />
      <rect x={HOME.x0} y={HOME.roofY} width={HOME.x1 - HOME.x0} height={groundY(HOME.x0) - HOME.roofY} fill="none" stroke="#555" strokeWidth={4} />
      {lane === "hold" && <rect x={DREAM.x0} y={DREAM.roofY} width={DREAM.x1 - DREAM.x0} height={300 - DREAM.roofY} fill="none" stroke="#776" strokeWidth={3} strokeDasharray="10 8" />}
      {showRock && <circle cx={C.x} cy={C.y} r={C.r} fill="#6d6b68" stroke="#8a8783" strokeWidth={3} />}
      <CastSD lane={lane} t={t} />
      {debug && figs.map((f) => { const j = figJoints(f); return <g key={f.id}>{[j.handN, j.handF].map((h, i) => <circle key={i} cx={h[0]} cy={h[1]} r={4} fill="#2ad" />)}<circle cx={j.top[0]} cy={j.top[1]} r={5} fill="#f0f" /></g>; })}
      <text x={16} y={40} fontFamily="monospace" fontSize={30} fill="#888">{LANES[lane].label} {t}</text>
    </g>
  );
};

export const SDMotionTest: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#0b0b0e" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <SDDefs />
        <Lane lane="run" t={t} debug />
        <Lane lane="hold" t={t} debug />
        <text x={540} y={160} textAnchor="middle" fontFamily="monospace" fontSize={90} fill="#ddd">{t}</text>
      </svg>
    </AbsoluteFill>
  );
};
