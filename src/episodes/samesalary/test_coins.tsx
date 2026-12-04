// SAME SALARY test composition owned by agent COINS (SSCoinsTest in Root.tsx). Edit freely; nobody else touches this file.
// Draws a thin debug outline of the tl.ts geometry (bucket, holes, targets, floor, pour mouth) so the coins can be checked
// even while the world layer is a stub.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { SSAllDefs, BG, LaneView } from "./scene";
import { BILLS, BUCKET, FLOOR_Y, HOLES, HoleId, LANES, LaneId, POUR_MOUTH, fmt$, halfW, holeX, moneyAt } from "./tl";
import { camTransform, laneCam } from "./cam";

const SHOW_OUTLINE = false; // the world layer is in now; flip on to check against the raw tl.ts geometry
const Outline: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const { cx, rimY, baseY } = BUCKET;
  const s = "rgba(207,230,255,0.35)";
  return (
    <g transform={`translate(0 ${LANES[lane].y0})`}>
      {SHOW_OUTLINE && <g transform={camTransform(laneCam(lane, t))} fill="none" stroke={s} strokeWidth={1.5}>
        <line x1={0} y1={FLOOR_Y} x2={1080} y2={FLOOR_Y} />
        <path d={`M${cx - halfW(rimY)} ${rimY} L${cx - halfW(baseY)} ${baseY} L${cx + halfW(baseY)} ${baseY} L${cx + halfW(rimY)} ${rimY}`} />
        <line x1={cx - 110} y1={baseY} x2={cx - 110} y2={FLOOR_Y} /><line x1={cx + 110} y1={baseY} x2={cx + 110} y2={FLOOR_Y} />
        <rect x={BILLS.x0} y={BILLS.y0 + 8} width={BILLS.x1 - BILLS.x0} height={FLOOR_Y - BILLS.y0 - 8} />
        {(Object.keys(HOLES) as HoleId[]).map((h) => (
          <g key={h}>
            <circle cx={holeX(h)} cy={HOLES[h].y} r={HOLES[h].r} stroke="#ff3b30" />
            <rect x={HOLES[h].target[0] - 18} y={HOLES[h].target[1] - 14} width={36} height={28} />
          </g>
        ))}
        <circle cx={POUR_MOUTH[0]} cy={POUR_MOUTH[1]} r={6} stroke="#9f9" />
        <circle cx={POUR_MOUTH[0] - 34} cy={POUR_MOUTH[1] - 10} r={6} stroke="#9f9" />
      </g>}
      <text x={20} y={40} fill="#fff" fontSize={28} fontFamily="Arial">{`${lane} f${t} ${fmt$(moneyAt(lane, t))}`}</text>
    </g>
  );
};

export const SSCoinsTest: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <SSAllDefs />
        <LaneView lane="earn" t={t} cast={false} />
        <LaneView lane="fix" t={t} cast={false} />
        <Outline lane="earn" t={t} />
        <Outline lane="fix" t={t} />
      </svg>
    </AbsoluteFill>
  );
};
