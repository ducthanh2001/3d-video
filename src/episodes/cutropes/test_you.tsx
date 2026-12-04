// Preview composition for the you agent (CRYouTest in Root.tsx): close view on YOU (z 1.4) + a wide inset of the stage.
// Stand-ins only (grey basket front ABOVE him, plain ropes, a dot burner); the real props/world come from the other agents.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ATTACH, BASKET, CUT, EDGE_X, GROUND_Y, NIGHT, RopeId, STAKES, STAKE_TOP, basketY, burner, FLAME } from "./tl";
import { You, youHands, youHead, youValve } from "./you";

const Stage: React.FC<{ t: number; debug?: boolean }> = ({ t, debug }) => {
  const rim = basketY(t), bx = BASKET.x - BASKET.w / 2;
  const h = youHands(t), hd = youHead(t), v = youValve(t), b = burner(t);
  return (
    <g>
      <rect x={-2000} y={GROUND_Y} width={2000 + EDGE_X} height={1400} fill="#20232b" />
      {(Object.keys(STAKES) as RopeId[]).map((r) => {
        const ax = bx + ATTACH[r][0], ay = rim + ATTACH[r][1], sx = STAKES[r].x;
        return (
          <g key={r}>
            <rect x={sx - 6} y={STAKE_TOP} width={12} height={40} fill="#6b5a44" />
            {t < CUT[r] ? <line x1={sx} y1={STAKE_TOP} x2={ax} y2={ay} stroke="#c9b48a" strokeWidth={4} />
              : <line x1={ax} y1={ay} x2={ax - 18} y2={ay + 70} stroke="#c9b48a" strokeWidth={4} />}
          </g>
        );
      })}
      <line x1={v[0]} y1={v[1]} x2={BASKET.x} y2={rim - 150} stroke="#888" strokeWidth={5} />
      <circle cx={BASKET.x} cy={rim - 150} r={14} fill="#444" />
      {b > 0 && <circle cx={BASKET.x} cy={rim - 160} r={4 + 40 * b} fill={FLAME} opacity={0.4 + 0.6 * b} />}
      <You t={t} />
      <rect x={bx} y={rim} width={BASKET.w} height={BASKET.h} fill="#55575c" opacity={0.92} />
      <line x1={bx} y1={rim} x2={bx + BASKET.w} y2={rim} stroke="#8a8d93" strokeWidth={4} />
      {debug && <g>
        <circle cx={h.near[0]} cy={h.near[1]} r={5} fill="#3cf" />
        <circle cx={h.far[0]} cy={h.far[1]} r={5} fill="#fc3" />
        <circle cx={hd[0]} cy={hd[1]} r={4} fill="#f3c" />
      </g>}
    </g>
  );
};

export const CRYouTest: React.FC = () => {
  const t = useCurrentFrame();
  const rim = basketY(t), cx = BASKET.x - 40, cy = rim - 40, z = 1.4;
  return (
    <AbsoluteFill style={{ background: NIGHT }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect width={1080} height={1920} fill={NIGHT} />
        <g transform={`translate(540 1000) scale(${z}) translate(${-cx} ${-cy})`}><Stage t={t} debug /></g>
        <g transform="translate(40 40)">
          <rect width={460} height={460} fill="#05060a" stroke="#555" strokeWidth={3} />
          <clipPath id="inset"><rect width={460} height={460} /></clipPath>
          <g clipPath="url(#inset)"><g transform={`translate(230 230) scale(0.3) translate(-850 ${-Math.min(1000, rim)})`}><Stage t={t} /></g></g>
        </g>
        <text x={1040} y={90} fill="#fff" fontSize={56} textAnchor="end" fontFamily="monospace">{t}</text>
      </svg>
    </AbsoluteFill>
  );
};
