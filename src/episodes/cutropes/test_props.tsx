// Preview composition for the props agent (CRPropsTest in Root.tsx): stage view + an inset close-up on the FRIENDS stake (489-540).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { clamp, lerp, rng } from "../../kit/core";
import { BASKET, DROP, EDGE_X, GROUND_Y, NIGHT, STAKES, STAKE_TOP, basketY } from "./tl";
import { You } from "./you";
import { Them } from "./them";
import { BalloonBack, BasketFront, Knives, Ropes, Stakes, cutPoint } from "./props";

const Stars: React.FC = () => {
  const r = rng(7);
  return <g>{Array.from({ length: 260 }, (_, i) => <circle key={i} cx={-400 + r() * 2600} cy={-2600 + r() * 3700} r={0.8 + r() * 1.8} fill="#fff" opacity={0.25 + r() * 0.6} />)}</g>;
};
const World: React.FC<{ t: number }> = ({ t }) => {
  return (
    <g>
      <rect x={-3000} y={-6000} width={8000} height={10000} fill="#0f1728" />
      <Stars />
      <BalloonBack t={t} />
      <path d={`M-2000 ${GROUND_Y} L${EDGE_X} ${GROUND_Y} L${EDGE_X - 30} ${GROUND_Y + 900} L-2000 ${GROUND_Y + 900} Z`} fill="#24262c" stroke="#3a3d45" strokeWidth={3} />
      <Stakes t={t} />
      <Them t={t} />
      <Ropes t={t} />
      <Knives t={t} />
      <You t={t} />
      <BasketFront t={t} />
    </g>
  );
};
const view = (cx: number, cy: number, z: number) => `translate(540 960) scale(${z}) translate(${-cx} ${-cy})`;

export const CRPropsTest: React.FC = () => {
  const t = useCurrentFrame();
  const up = clamp((t - DROP - 4) / 60);
  const cy = lerp(1000, basketY(t) - 200, up), z = lerp(0.75, 0.42, clamp((t - DROP) / 30));
  const inset = t >= 489 && t < DROP + 12;
  const c = cutPoint("friends", Math.min(t, 533));
  return (
    <AbsoluteFill style={{ background: NIGHT }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <g transform={view(t > DROP ? lerp(800, BASKET.x - 100, up) : 800, cy, z)}><World t={t} /></g>
        {inset && (
          <g>
            <svg x={40} y={80} width={1000} height={600} viewBox="0 0 1080 648">
              <g transform={`translate(540 324) scale(3) translate(${-c[0] - 10} ${-STAKE_TOP + 6})`}><World t={t} /></g>
            </svg>
            <rect x={40} y={80} width={1000} height={600} fill="none" stroke="#fff" strokeWidth={4} />
          </g>
        )}
        <text x={40} y={1880} fill="#888" fontSize={34} fontFamily="monospace">t={t} {STAKES.friends.label}</text>
      </svg>
    </AbsoluteFill>
  );
};
