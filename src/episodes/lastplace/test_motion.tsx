// Preview composition owned by the Motion agent (LPMotionTest in Root.tsx): plain dark stage, the track surface at y = 0,
// lane lines, tick marks every 100 units (to judge planted feet), the finish line at FINISH_X and a camera that follows YOU.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { clamp, ease, lerp } from "../../kit/core";
import { fansAt, officialsAt, rivalsAt, depthY } from "./cast";
import { CastLayer, LPDefs, YouFig } from "./figs";
import { youAt, youJ } from "./you";
import { FINISH_X, GOLD, START_X, WHITE } from "./tl";

const W = 1080, Hh = 1920;
const cam = (t: number) => {
  const st = youAt(t), j = youJ(t, st);
  const cx = (j.hip[0] + j.head[0]) / 2;
  const air = t >= 690 && t < 810 ? ease.inOut(clamp((t - 690) / 14)) * (1 - ease.inOut(clamp((t - 790) / 14))) : 0;
  const z = lerp(0.92, 0.62, air);
  const cy = lerp(-280, Math.min(-280, (j.hip[1] - 280) * 0.85), air);
  return { cx, cy, z };
};
export const LPMotionTest: React.FC = () => {
  const t = useCurrentFrame();
  const c = cam(t);
  const x0 = c.cx - W / 2 / c.z - 50, x1 = c.cx + W / 2 / c.z + 50;
  const ticks: number[] = [];
  for (let x = Math.floor(x0 / 100) * 100; x < x1; x += 100) ticks.push(x);
  const figs = [...rivalsAt(t), ...officialsAt(t), ...fansAt(t)];
  return (
    <AbsoluteFill style={{ background: "#141417" }}>
      <svg width={W} height={Hh} viewBox={`0 0 ${W} ${Hh}`}>
        <LPDefs />
        <g transform={`translate(${W / 2} ${Hh * 0.62}) scale(${c.z}) translate(${-c.cx} ${-c.cy})`}>
          {/* lanes (depth 0..5) */}
          {[0, 1, 2, 3, 4, 5].map((d) => <line key={d} x1={x0} x2={x1} y1={depthY(d) + 22} y2={depthY(d) + 22} stroke="#2c2c33" strokeWidth={3} />)}
          <rect x={x0} y={0} width={x1 - x0} height={1400} fill="#1b1b20" />
          <line x1={x0} x2={x1} y1={0} y2={0} stroke="#55555e" strokeWidth={4} />
          {ticks.map((x) => <g key={x}><line x1={x} x2={x} y1={0} y2={18} stroke="#6a6a74" strokeWidth={3} /><text x={x + 6} y={48} fontSize={26} fill="#55555e" fontFamily="Arial">{x}</text></g>)}
          <rect x={FINISH_X - 6} y={-240} width={12} height={262} fill={t >= 600 ? GOLD : WHITE} opacity={0.85} />
          <rect x={START_X - 5} y={-240} width={10} height={262} fill={WHITE} opacity={0.4} />
          <CastLayer figs={figs.filter((f) => f.depth > 0)} />
          <YouFig t={t} />
          <CastLayer figs={figs.filter((f) => f.depth <= 0)} />
        </g>
        {/* inset: the finish area (rivals finishing, #1 celebrating / mocking / standing alone) */}
        {t > 90 && t < 600 && (
          <g>
            <rect x={20} y={110} width={W - 40} height={420} fill="#0c0c0f" stroke="#444" strokeWidth={2} />
            <clipPath id="lp-inset"><rect x={20} y={110} width={W - 40} height={420} /></clipPath>
            <g clipPath="url(#lp-inset)"><g transform={`translate(${W / 2} 470) scale(0.36) translate(-3350 0)`}>
              <line x1={2300} x2={4400} y1={0} y2={0} stroke="#55555e" strokeWidth={6} />
              <rect x={FINISH_X - 6} y={-240} width={12} height={262} fill={WHITE} opacity={0.85} />
              <CastLayer figs={rivalsAt(t)} />
            </g></g>
          </g>
        )}
        <text x={30} y={70} fontSize={56} fontFamily="Arial" fontWeight={700} fill="#ffffff" opacity={0.85}>{t}</text>
      </svg>
    </AbsoluteFill>
  );
};
