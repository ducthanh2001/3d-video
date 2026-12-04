// WHO FALLS FIRST? test composition owned by agent CAST-RIGHT (WFRightTest in Root.tsx). Edit freely; nobody else touches this file.
// A close debug camera on the right team (follows the two falls), plus the frame number.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { WFAllDefs, BG, CastLayer } from "./scene";
import { WorldBack, WorldFront } from "./world";
import { Rope } from "./rope";
import { LeftHeld } from "./castLeft";
import { RightHeld } from "./castRight";
import { lin } from "./tl";

const cam = (t: number) => {
  const cy = lin([[0, 900], [452, 900], [480, 1500], [500, 1500], [520, 900], [626, 900], [650, 1500], [700, 1500], [720, 900]], t);
  const cx = lin([[0, 1230], [440, 1180], [470, 1050], [520, 1230], [620, 1200], [640, 1000], [700, 1000], [720, 1230]], t);
  return { cx, cy, z: 1.45 };
};
export const WFRightTest: React.FC = () => {
  const t = useCurrentFrame();
  const c = cam(t);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <WFAllDefs />
        <g transform={`translate(540 960) scale(${c.z}) translate(${-c.cx} ${-c.cy})`}>
          <WorldBack t={t} />
          <CastLayer t={t} />
          <Rope t={t} />
          <LeftHeld t={t} />
          <RightHeld t={t} />
          <WorldFront t={t} />
        </g>
        <text x={30} y={80} fill="#fff" fontSize={56} fontFamily="Arial">{t}</text>
      </svg>
    </AbsoluteFill>
  );
};
