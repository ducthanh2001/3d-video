// Preview composition owned by the Motion agent (PDMotionTest in Root.tsx): a plain dark stage to judge the ACTING. The plate
// as a rectangle at plateDepth(t), the lever (world.leverGrip), the ledge, the pit floor, the weights as plain boxes from
// world.weightPose (so they sit exactly where the world agent draws them), YOU, THEM, the boot, and a camera that follows YOU
// (and looks at the pit 686-770).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { clamp, ease, lerp } from "../../kit/core";
import { themAt } from "./cast";
import { BigBoot, PDDefs, ThemLayer, YouFig } from "./figs";
import { youJ, youShoulders, youTrophyHand, TROPHY_GRIP } from "./you";
import { GOLD, LEDGE, PLATE_W, RED, TOP_Y, WEIGHTS, plateDepth } from "./tl";
import { LEDGE_LIP, PIT_FLOOR, leverGrip, leverPivot, weightPose } from "./world";

const W = 1080, Hh = 1920;
const sm = (a: number, b: number, t: number) => ease.inOut(clamp((t - a) / (b - a)));
/** top half: a wide shot; bottom half: a close-up on YOU (or the pit 684-776) */
const camWide = (t: number) => {
  const j = youJ(t);
  const pit = sm(684, 692, t) * (1 - sm(768, 776, t));
  const cx = lerp(t >= 600 ? j.hip[0] + 250 : 560, 260, pit);
  const cy = lerp(t < 600 ? -420 + 0.5 * plateDepth(t) : j.hip[1] - 300, 250, pit);
  return { cx, cy, z: lerp(0.4, 0.42, pit) };
};
const camClose = (t: number) => {
  const j = youJ(t);
  const pit = sm(684, 692, t) * (1 - sm(768, 776, t));
  const cx = lerp((j.hip[0] + j.head[0]) / 2 + 60, 300, pit), cy = lerp(t < 600 ? Math.min(-100 + plateDepth(t), j.head[1] + 80) : (j.hip[1] + j.head[1]) / 2, 520, pit);
  return { cx, cy, z: lerp(0.95, 0.5, pit) };
};
export const PDMotionTest: React.FC = () => {
  const t = useCurrentFrame();
  const tl = Math.min(t, 640);
  const d = plateDepth(tl);
  const them = themAt(t);
  const held = youTrophyHand(t);
  const top = t >= 600;
  const piv = leverPivot(tl), grip = leverGrip(tl);
  return (
    <AbsoluteFill style={{ background: "#141417" }}>
      <svg width={W} height={Hh} viewBox={`0 0 ${W} ${Hh}`}>
        <PDDefs />
        <clipPath id="pdm-top"><rect x={0} y={0} width={W} height={Hh / 2 - 4} /></clipPath>
        <clipPath id="pdm-bot"><rect x={0} y={Hh / 2 + 4} width={W} height={Hh / 2} /></clipPath>
        {[{ c: camWide(t), cy0: Hh / 4, clip: "pdm-top" }, { c: camClose(t), cy0: (Hh * 3) / 4, clip: "pdm-bot" }].map(({ c, cy0, clip }) => (
        <g key={clip} clipPath={`url(#${clip})`}>
        <g transform={`translate(${W / 2} ${cy0}) scale(${c.z}) translate(${-c.cx} ${-c.cy})`}>
          <rect x={-22} y={TOP_Y - 900} width={44} height={PIT_FLOOR - TOP_Y + 900} fill="#3a3a44" />
          <rect x={-640} y={PIT_FLOOR} width={1670} height={300} fill="#1e1e24" />
          <rect x={LEDGE_LIP} y={LEDGE.y} width={1400} height={600} fill="#24242b" stroke="#4a4a55" strokeWidth={3} />
          {top && <rect x={-300} y={TOP_Y} width={900} height={60} fill="#2a2a33" stroke="#555" strokeWidth={3} />}
          {top && !held && <rect x={TROPHY_GRIP[0] - 40} y={TROPHY_GRIP[1] - 90} width={80} height={200} fill={GOLD} opacity={0.8} />}
          <ThemLayer figs={them} t={t} depth={1} />
          <rect x={0} y={d} width={PLATE_W} height={50} fill="#4a4a56" stroke="#777" strokeWidth={3} />
          <line x1={piv[0]} y1={piv[1]} x2={grip[0]} y2={grip[1]} stroke={GOLD} strokeWidth={10} strokeLinecap="round" />
          <circle cx={grip[0]} cy={grip[1]} r={12} fill={GOLD} />
          <ThemLayer figs={them} t={t} depth={0} />
          <YouFig t={t} />
          {WEIGHTS.map((w, i) => {
            const p = weightPose(i, t, youShoulders);
            if (!p) return null;
            return (
              <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`} opacity={0.82}>
                <rect x={-w.w / 2} y={-w.h / 2} width={w.w} height={w.h} rx={8} fill="#2b2b31" stroke="#8a8a94" strokeWidth={3} />
                <text x={0} y={w.h * 0.18} textAnchor="middle" fontFamily="Arial" fontWeight={800} fontSize={Math.min(46, w.h * 0.45)} fill={RED}>{w.word}</text>
              </g>
            );
          })}
          <BigBoot t={t} />
          <ThemLayer figs={them} t={t} depth={-1} />
          {held && <rect x={held[0] - 40} y={held[1] - 90} width={80} height={200} fill={GOLD} opacity={0.85} />}
        </g></g>))}
        <rect x={0} y={Hh / 2 - 4} width={W} height={8} fill="#555" />
        <text x={30} y={80} fontSize={64} fontFamily="Arial" fontWeight={700} fill="#ffffff" opacity={0.85}>{t}</text>
      </svg>
    </AbsoluteFill>
  );
};
