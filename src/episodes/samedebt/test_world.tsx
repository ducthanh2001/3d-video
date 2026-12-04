// Preview composition owned by the World agent (SDWorldTest in Root.tsx): both lanes of the WORLD layer with white placeholder figures.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { LANES, LaneId, GROUND_Y, SERIF, WHITE, groundY } from "./tl";
import { SDWorldDefs, WorldLane, rockFacePoint } from "./world";

const Stick: React.FC<{ x: number; y: number; lean?: number; h?: number; dress?: boolean }> = ({ x, y, lean = 0, h = 150, dress }) => {
  const hip = { x: x + lean * 0.3 * h, y: y - h * 0.48 }, neck = { x: x + lean * h * 0.8, y: y - h * 0.86 };
  const w = h * 0.085;
  return (
    <g stroke={WHITE} strokeWidth={w} strokeLinecap="round" fill="none">
      <line x1={x - h * 0.14} y1={y} x2={hip.x} y2={hip.y} /><line x1={x + h * 0.12} y1={y} x2={hip.x} y2={hip.y} />
      <line x1={hip.x} y1={hip.y} x2={neck.x} y2={neck.y} />
      <line x1={neck.x} y1={neck.y} x2={neck.x + h * 0.32 * (lean ? 1 : 0.4)} y2={neck.y + h * (lean ? 0.05 : 0.3)} />
      {dress && <polygon points={`${hip.x - h * 0.16},${hip.y + h * 0.14} ${hip.x + h * 0.16},${hip.y + h * 0.14} ${neck.x},${neck.y + h * 0.08}`} fill="#e0262b" stroke="none" />}
      <circle cx={neck.x + lean * h * 0.12} cy={neck.y - h * 0.11} r={h * 0.09} fill={WHITE} stroke="none" />
    </g>
  );
};
// fixed-ish placeholder spots: RUN couple splits left/right; HOLD couple leans on the rock's left face (tests rockLeftFaceX)
const placeholders = (lane: LaneId, t: number) => {
  if (lane === "run") {
    const a = t < 8 ? 340 : Math.max(40, 340 - (t - 8) * 12), b = t < 8 ? 380 : Math.min(600, 380 + (t - 8) * 9);
    return <g><Stick x={a} y={GROUND_Y} /><Stick x={b} y={groundY(b)} dress /></g>;
  }
  if (t < 18) return <g><Stick x={340} y={GROUND_Y} /><Stick x={372} y={GROUND_Y} dress /></g>;
  const tt = Math.min(t, 486);
  const handY = (x: number) => groundY(x) - 120;
  let f = rockFacePoint("hold", tt, 600).x;
  for (let i = 0; i < 3; i++) f = rockFacePoint("hold", tt, handY(f - 60)).x;
  const x1 = f - 110, x2 = f - 150;
  return <g><Stick x={x1} y={groundY(x1)} lean={0.45} /><Stick x={x2} y={groundY(x2)} lean={0.42} h={135} dress /></g>;
};

export const SDWorldTest: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#0b0b0e" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <SDWorldDefs />
        <text x={540} y={170} textAnchor="middle" fontFamily={SERIF} fontSize={74} fill={WHITE}>SAME DEBT. TWO COUPLES.</text>
        {(["run", "hold"] as const).map((lane) => (
          <g key={lane} transform={`translate(0 ${LANES[lane].y0})`}>
            <g clipPath="url(#sdw-lane-clip)"><WorldLane lane={lane} t={t} figures={placeholders(lane, t)} /></g>
          </g>
        ))}
        <text x={1060} y={1910} textAnchor="end" fontFamily="monospace" fontSize={26} fill="#666">{t}</text>
      </svg>
    </AbsoluteFill>
  );
};
