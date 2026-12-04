// WHO FALLS FIRST? test composition owned by agent WORLD (WFWorldTest in Root.tsx). Edit freely; nobody else touches this file.
// Self-contained (world + camera only) so it renders while the other agents' files are mid-build. Faint white ghosts mark where
// the figures stand (HOME_X) to judge the background behind them.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { WFWorldDefs, WorldBack, WorldFront, discHeelFront } from "./world";
import { camTransform } from "./cam";
import { HOME_X, TOP_Y, Who, loopT } from "./tl";

const Ghost: React.FC<{ x: number; flip: boolean }> = ({ x, flip }) => {
  const s = flip ? -1 : 1;
  return (
    <g opacity={0.35} stroke="#f4f1ea" strokeWidth={14} strokeLinecap="round" fill="none">
      <circle cx={x} cy={TOP_Y - 168} r={20} fill="#f4f1ea" stroke="none" />
      <path d={`M${x} ${TOP_Y - 145} L${x - s * 8} ${TOP_Y - 80} L${x - s * 30} ${TOP_Y} M${x - s * 8} ${TOP_Y - 80} L${x + s * 14} ${TOP_Y}`} />
      <path d={`M${x - s * 2} ${TOP_Y - 130} L${x + s * 40} ${TOP_Y - 130}`} />
    </g>
  );
};

export const WFWorldTest: React.FC = () => {
  const t = useCurrentFrame();
  const tt = loopT(t);
  const ghosts = tt < 180;
  return (
    <AbsoluteFill style={{ background: "#07070a" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <WFWorldDefs />
        <g transform={camTransform(t)}>
          <WorldBack t={t} />
          {ghosts && (Object.keys(HOME_X) as Who[]).map((w) => <Ghost key={w} x={HOME_X[w]} flip={HOME_X[w] > 800} />)}
          {tt >= 525 && tt < 680 && <Ghost x={discHeelFront(t) + 20} flip={false} />}
          <WorldFront t={t} />
        </g>
        <text x={30} y={1890} fill="#fff" fontSize={34} fontFamily="Consolas" opacity={0.7}>{t}</text>
      </svg>
    </AbsoluteFill>
  );
};
