// Preview composition for the them agent (CRThemTest in Root.tsx): the cliff top with stand-in stakes, ropes and red knife lines.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ATTACH, BASKET, BUBBLES, CUT, EDGE_X, GROUND_Y, NIGHT, RED, RopeId, STAKES, STAKE_TOP, ThemId, basketY } from "./tl";
import { IDS, KNIFE, Them, cutPoint, knifeAt, themHead } from "./them";

export const CRThemTest: React.FC = () => {
  const t = useCurrentFrame();
  const z = 1.1, cx = 420, cy = 1050;
  const bub = BUBBLES.find((b) => t >= b.from && t < b.to && b.who !== "you");
  return (
    <AbsoluteFill style={{ background: NIGHT }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect width={1080} height={1920} fill="#0e1119" />
        <g transform={`translate(540 960) scale(${z}) translate(${-cx} ${-cy})`}>
          <rect x={-600} y={GROUND_Y} width={600 + EDGE_X} height={1200} fill="#2a2d35" />
          {(Object.keys(STAKES) as RopeId[]).map((r) => {
            const sx = STAKES[r].x, ax = BASKET.x - BASKET.w / 2 + ATTACH[r][0], ay = basketY(t) + ATTACH[r][1];
            const c = cutPoint(r, t);
            return (
              <g key={r}>
                <rect x={sx - 6} y={STAKE_TOP} width={12} height={40} fill="#6b5a44" />
                {t < CUT[r] ? <line x1={sx} y1={STAKE_TOP} x2={ax} y2={ay} stroke="#c9b48a" strokeWidth={5} /> : <line x1={sx} y1={STAKE_TOP} x2={c[0]} y2={c[1] + 6} stroke="#c9b48a" strokeWidth={5} />}
                <circle cx={c[0]} cy={c[1]} r={3} fill="#5cf" />
              </g>
            );
          })}
          <Them t={t} />
          {IDS.map((id) => {
            const k = knifeAt(id, t);
            if (!k.visible) return null;
            const a = (k.angle * Math.PI) / 180, h: [number, number] = [k.pos[0] - Math.cos(a) * KNIFE.handle, k.pos[1] - Math.sin(a) * KNIFE.handle];
            return (
              <g key={id}>
                <line x1={h[0]} y1={h[1]} x2={k.pos[0]} y2={k.pos[1]} stroke="#3a2a22" strokeWidth={7} strokeLinecap="round" />
                <line x1={k.pos[0]} y1={k.pos[1]} x2={k.tip[0]} y2={k.tip[1]} stroke={RED} strokeWidth={5} strokeLinecap="round" />
              </g>
            );
          })}
          {bub && (() => { const hd = themHead(bub.who as ThemId, t); return <g><circle cx={hd[0]} cy={hd[1]} r={6} fill="#ff0" /><text x={hd[0]} y={hd[1] - 70} fill="#fff" fontSize={34} textAnchor="middle" fontFamily="Arial" fontWeight={700}>{bub.text}</text></g>; })()}
        </g>
        <text x={30} y={60} fill="#888" fontSize={36} fontFamily="Arial">{t}</text>
      </svg>
    </AbsoluteFill>
  );
};
