// SAME SALARY test composition owned by agent HUD (SSHudTest in Root.tsx). Edit freely; nobody else touches this file.
// Faint guides (lane boxes, bucket, counter plate, dream house) so HUD placement can be judged while the world is a stub.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { SSAllDefs, BG, LaneView } from "./scene";
import { Hud } from "./hud";
import { BUCKET, DREAM, LANES, LANE_H, LANE_W, LaneId, PLATE } from "./tl";
import { toScreen } from "./cam";

const Guides: React.FC<{ t: number; lane: LaneId }> = ({ t, lane }) => {
  const r = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    const a = toScreen(lane, t, [x0, y0]), b = toScreen(lane, t, [x1, y1]);
    return <rect x={a[0]} y={a[1]} width={b[0] - a[0]} height={b[1] - a[1]} fill="none" stroke={c} strokeWidth={2} strokeDasharray="8 6" opacity={0.5} />;
  };
  return (
    <g>
      <rect x={0} y={LANES[lane].y0} width={LANE_W} height={LANE_H} fill="none" stroke="#444" strokeWidth={2} />
      {r(BUCKET.cx - BUCKET.rimHalfW, BUCKET.rimY, BUCKET.cx + BUCKET.rimHalfW, BUCKET.baseY, "#7ab")}
      {r(PLATE.cx - PLATE.w / 2, PLATE.cy - PLATE.h / 2, PLATE.cx + PLATE.w / 2, PLATE.cy + PLATE.h / 2, "#fa0")}
      {r(DREAM.x0, DREAM.y0, DREAM.x1, DREAM.y1, "#888")}
    </g>
  );
};

export const SSHudTest: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <defs><SSAllDefs /></defs>
        <LaneView lane="earn" t={t} />
        <LaneView lane="fix" t={t} />
        <Guides t={t} lane="earn" />
        <Guides t={t} lane="fix" />
        <Hud t={t} />
      </svg>
    </AbsoluteFill>
  );
};
