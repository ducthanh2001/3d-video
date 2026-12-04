// Preview composition for the world agent (WDWorldTest in Root.tsx): the world layers with placeholders
// (grey wheel circles, a tower box with warm windows, white sticks).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Cam, CamState } from "../../kit/camera";
import { lerp } from "../../kit/core";
import { AXLE_Y, GAP_END_X, PLATFORM_Y, R, TOWER, WHEELS, pathY, sm, towerPower } from "./tl";
import { Grain, Vignette, WorldStack } from "./world";

type K = [number, number, number, number]; // frame, x, y, z
const KEYS: K[] = [
  [0, -300, 1000, 0.5], [70, -300, 1000, 0.5], [100, -2300, -100, 0.55], [140, -2300, -100, 0.55], [170, -300, 1000, 0.5], [200, -300, 1000, 0.5],
  [215, 400, 1100, 0.9], [530, 400, 1100, 0.9], [548, 1200, 900, 0.5], [615, 1200, 900, 0.5], [640, 0, 700, 0.3], [720, 0, 700, 0.3],
];
const camState = (t: number): CamState => {
  let i = 0;
  while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1], u = sm(a[0], b[0], t);
  return { x: lerp(a[1], b[1], u), y: lerp(a[2], b[2], u), z: lerp(a[3], b[3], u), r: 0 };
};

const Stick: React.FC<{ x: number; y: number; dim?: boolean }> = ({ x, y, dim }) => {
  const hip = y - 160, sh = hip - 130, c = dim ? "#9d9d9d" : "#f7f7f5";
  return (
    <g stroke={c} strokeWidth={14} strokeLinecap="round" fill="none">
      <line x1={x} y1={hip} x2={x} y2={sh} />
      <line x1={x} y1={hip} x2={x - 30} y2={y} /><line x1={x} y1={hip} x2={x + 30} y2={y} />
      <line x1={x} y1={sh + 10} x2={x + 50} y2={sh + 80} />
      <circle cx={x} cy={sh - 40} r={34} fill={c} />
    </g>
  );
};

export const WDWorldTest: React.FC = () => {
  const t = useCurrentFrame();
  const tp = towerPower(t);
  const youOut = t >= 560;
  const youX = youOut ? lerp(GAP_END_X + 120, 1500, sm(560, 700, t)) : WHEELS.you.x;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <Cam f={t} keys={[]} state={camState} blur={0}>
          <WorldStack t={t}>
            {/* tower placeholder */}
            <rect x={TOWER.x0} y={TOWER.top} width={TOWER.x1 - TOWER.x0} height={PLATFORM_Y - TOWER.top} fill="#141a26" stroke="#3a4560" strokeWidth={4} />
            {Array.from({ length: 14 }, (_, i) => <rect key={i} x={TOWER.x0 + 40} y={TOWER.top + 40 + i * 130} width={TOWER.x1 - TOWER.x0 - 80} height={70} fill="#ffb760" opacity={0.15 + 0.75 * tp} />)}
            {/* wheels */}
            {Object.values(WHEELS).map((w) => (
              <g key={w.x}>
                <line x1={w.x - 120} y1={PLATFORM_Y} x2={w.x} y2={AXLE_Y} stroke="#555" strokeWidth={14} /><line x1={w.x + 120} y1={PLATFORM_Y} x2={w.x} y2={AXLE_Y} stroke="#555" strokeWidth={14} />
                <circle cx={w.x} cy={AXLE_Y} r={R} fill="none" stroke="#8a8a8a" strokeWidth={22} />
              </g>
            ))}
            {[WHEELS.w2.x, WHEELS.w1.x, WHEELS.old.x].map((x) => <Stick key={x} x={x} y={AXLE_Y + R - 22} dim />)}
            <Stick x={youX} y={youOut ? pathY(youX) : AXLE_Y + R - 22} />
          </WorldStack>
        </Cam>
        <Vignette t={t} />
        <Grain t={t} />
      </svg>
    </AbsoluteFill>
  );
};
