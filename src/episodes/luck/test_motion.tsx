// Preview composition owned by the Motion agent (LKMotionTest in Root.tsx): dark stage, the wall face x = 0 (rock left), ground,
// summit plateau, grey stubs for the arrows in the wall (world arrowShaft, bent by heldArrows), simple flight lines, the NEVER
// arrow, a camera that follows YOU and a picture-in-picture of the archers' ledge.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { V, clamp, ease, lerp } from "../../kit/core";
import { bowPoint, nock, themAt } from "./cast";
import { LKDefs, ThemLayer, YouFig } from "./figs";
import { heldArrows, heldLimbs, trophyAt, youJ } from "./you";
import { arrowShaft, landF, releaseF } from "./world";
import { ARCHER_LEDGE, ARROW_ANG, ARROW_LEN, FINAL, SUMMIT_Y, TROPHY, arrowY, isFire } from "./tl";

const W = 1080, Hh = 1920;
const camAt = (t: number) => {
  const j = youJ(t);
  const cx = lerp(80, j.hip[0], 0.5);
  const cy = (j.hip[1] + j.head[1]) / 2 + 60;
  const z = t >= 530 && t < 700 ? lerp(0.9, 0.34, ease.inOut(clamp((t - 540) / 40))) : t >= 470 && t < 530 ? 0.62 : 0.9;
  return { cx, cy, z };
};
const Stage: React.FC<{ t: number; lo: number; hi: number }> = ({ t, lo, hi }) => {
  const held = heldArrows(t), tt = t >= 700 ? 699.9 : t;
  const stubs: React.ReactNode[] = [];
  for (let i = 1; i <= FINAL; i++) {
    const y = arrowY(i);
    if (y < lo - 300 || y > hi + 300) continue;
    const sh = arrowShaft(i, tt, held);
    if (sh) stubs.push(<line key={i} x1={sh.a[0]} y1={sh.a[1]} x2={sh.b[0]} y2={sh.b[1]} stroke={isFire(i) ? "#c98a4a" : "#8a8a94"} strokeWidth={6} strokeLinecap="round" />);
    else if (tt >= releaseF(i) && tt < landF(i)) {
      const u = (tt - releaseF(i)) / (landF(i) - releaseF(i)), b = bowPoint(i), e: V = [0, y];
      const p: V = [lerp(b[0], e[0], u), lerp(b[1], e[1], u)], q: V = [p[0] + Math.cos(ARROW_ANG) * ARROW_LEN, p[1] - Math.sin(ARROW_ANG) * ARROW_LEN];
      stubs.push(<line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke="#ff6a5a" strokeWidth={5} strokeLinecap="round" />);
    }
  }
  const nv = nock(tt);
  let never: React.ReactNode = null;
  if (nv) never = <line x1={nv.head[0]} y1={nv.head[1]} x2={nv.head[0] + Math.cos(nv.ang) * 322} y2={nv.head[1] + Math.sin(nv.ang) * 322} stroke={nv.lit > 0.5 ? "#ffb02a" : "#ff4a3a"} strokeWidth={9} />;
  const tr = trophyAt(tt);
  const trophy = <g transform={`translate(${tr.x} ${tr.y}) rotate(${(tr.rot * 180) / Math.PI})`}><path d={`M-26 0 L26 0 L14 -40 L10 -70 L44 -110 L44 -${TROPHY.h} L-44 -${TROPHY.h} L-44 -110 L-10 -70 L-14 -40Z`} fill="#c9a24a" opacity={0.85} /><circle cx={0} cy={-0.55 * TROPHY.h} r={6} fill="#fff" /></g>;
  return (
    <g>
      <rect x={-3000} y={SUMMIT_Y} width={3000} height={-SUMMIT_Y + 2000} fill="#232329" />
      <line x1={0} y1={SUMMIT_Y} x2={0} y2={0} stroke="#55555f" strokeWidth={4} />
      <line x1={-3000} y1={SUMMIT_Y} x2={0} y2={SUMMIT_Y} stroke={tt >= 486 ? "#c9a24a" : "#55555f"} strokeWidth={4} />
      <rect x={0} y={0} width={3000} height={2000} fill="#1c1c21" />
      <line x1={0} y1={0} x2={3000} y2={0} stroke="#55555f" strokeWidth={4} />
      <rect x={-6} y={-650} width={8} height={180} fill="#0e0e11" />
      <rect x={ARCHER_LEDGE.x0} y={ARCHER_LEDGE.y} width={ARCHER_LEDGE.x1 - ARCHER_LEDGE.x0 + 400} height={3600} fill="#202026" />
      {stubs}
      {never}
      {trophy}
    </g>
  );
};
export const LKMotionTest: React.FC = () => {
  const t = useCurrentFrame();
  const c = camAt(t);
  const lo = c.cy - Hh / 2 / c.z, hi = c.cy + Hh / 2 / c.z;
  const archers = themAt(t);
  const h = heldLimbs(t);
  return (
    <AbsoluteFill style={{ background: "#121215" }}>
      <svg width={W} height={Hh} viewBox={`0 0 ${W} ${Hh}`}>
        <LKDefs />
        <g transform={`translate(${W * 0.42} ${Hh * 0.66}) scale(${c.z}) translate(${-c.cx} ${-c.cy})`}>
          <Stage t={t} lo={lo} hi={hi} />
          <ThemLayer archers={archers} t={t} />
          <YouFig t={t} />
        </g>
        {/* PiP: the archers' ledge */}
        <rect x={20} y={110} width={W - 40} height={700} fill="#0b0b0e" stroke="#444" strokeWidth={2} />
        <clipPath id="lkm-pip"><rect x={20} y={110} width={W - 40} height={700} /></clipPath>
        <g clipPath="url(#lkm-pip)">
          <g transform={`translate(${W / 2} 770) scale(1.0) translate(-1120 ${-ARCHER_LEDGE.y})`}>
            <Stage t={t} lo={ARCHER_LEDGE.y - 800} hi={ARCHER_LEDGE.y + 200} />
            <ThemLayer archers={archers} t={t} />
            {t >= 480 && <YouFig t={t} />}
          </g>
        </g>
        <text x={30} y={90} fontSize={56} fontFamily="Arial" fontWeight={700} fill="#ffffff" opacity={0.85}>{t}</text>
        <text x={200} y={90} fontSize={30} fontFamily="Arial" fill="#aaaaaa">{`hL ${h.hL ?? "-"} hR ${h.hR ?? "-"} fL ${h.fL ?? "-"} fR ${h.fR ?? "-"}`}</text>
      </svg>
    </AbsoluteFill>
  );
};
