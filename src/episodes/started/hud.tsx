// Screen-space words: the fixed top line (title-card Impact like Lift), name labels over the heads, big counters, signs read
// by the scenes, captions. Bubbles + markup ({r:WORD} red) are the karate ones (src/episodes/karate/hud.tsx).
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { springF } from "../../kit/motion";
import { COND, DROP, GOLD, SERIF, WHITE, sm } from "./tl";
export { Bubble, Caption } from "../karate/hud";

const ST = { stroke: "#000", strokeWidth: 12, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };

/** line 1 from frame 0; line 2 (gold) pops in on the drop, gone by ~828 so frame 839 matches frame 0 */
export const TopLine: React.FC<{ t: number }> = ({ t }) => {
  const a2 = t >= DROP ? sm(DROP, DROP + 3, t) * (1 - sm(812, 826, t)) : 0;
  const pop = ease.back(clamp((t - DROP) / 10));
  const glow = t >= DROP ? 0.4 + 0.6 * Math.exp(-(t - DROP) / 14) : 0;
  return (
    <g fontFamily={COND} textAnchor="middle" letterSpacing={2}>
      <text x={540} y={150} fontSize={76} {...ST}><tspan fill="#c3c9d4">MOTIVATION</tspan><tspan fill={WHITE}> GETS YOU STARTED.</tspan></text>
      {a2 > 0.005 && (
        <g opacity={a2} transform={`translate(540 246) scale(${lerp(0.6, 1, pop).toFixed(3)}) translate(-540 -246)`}>
          <text x={540} y={246} fontSize={76} fill={GOLD} filter="url(#st-b16)" opacity={glow}>DISCIPLINE KEEPS YOU GOING.</text>
          <text x={540} y={246} fontSize={76} fill={GOLD} {...ST}>DISCIPLINE KEEPS YOU GOING.</text>
        </g>
      )}
    </g>
  );
};

/** a name label over a head (anchor = the point just above the head ring) */
export const Label: React.FC<{ at: V; text: string; col: string; a?: number; fs?: number }> = ({ at, text, col, a = 1, fs = 44 }) => {
  if (a <= 0.01) return null;
  const half = text.length * fs * 0.4 + 6; // Georgia bold caps + letter spacing
  const x = clamp(at[0], half + 8, 1072 - half);
  return (
    <text x={x} y={at[1]} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={4} fill={col} stroke="#000" strokeWidth={7} paintOrder="stroke" opacity={a}>{text}</text>
  );
};

/** a big rep counter that pops when it changes */
export const BigCount: React.FC<{ x: number; y: number; n: number; changedAt: number; t: number; col: string; fs?: number; a?: number }> = ({ x, y, n, changedAt, t, col, fs = 120, a = 1 }) => {
  if (a <= 0.01) return null;
  const k = 1 + 0.22 * Math.max(0, 1 - springF(t, changedAt, 0.5, 4));
  return (
    <g opacity={a} transform={`translate(${x} ${y}) scale(${k.toFixed(3)})`}>
      <text x={0} y={0} textAnchor="middle" fontFamily={COND} fontSize={fs} fill={col} stroke="#000" strokeWidth={12} paintOrder="stroke">{n}</text>
    </g>
  );
};

/** label + value counter (DEPTH 12 M, DAY 140) */
export const Meter: React.FC<{ x: number; y: number; label: string; value: string; unit?: string; a: number; fs?: number; col?: string; anchor?: "start" | "middle" | "end" }> = ({ x, y, label, value, unit = "", a, fs = 54, col = WHITE, anchor = "middle" }) => {
  if (a <= 0.01) return null;
  return (
    <text x={x} y={y} textAnchor={anchor} fontFamily={COND} fontSize={fs} letterSpacing={2} stroke="#000" strokeWidth={10} paintOrder="stroke" opacity={a}>
      <tspan fill="#c3c9d4" fontSize={fs * 0.72}>{label} </tspan>
      <tspan fill={col}>{value}</tspan>
      {unit && <tspan fill={col} fontSize={fs * 0.72}> {unit}</tspan>}
    </text>
  );
};

/** a big centred caption with a soft pop; fades out at `b` */
export const BigLine: React.FC<{ t: number; a: number; b: number; y: number; fs?: number; children: React.ReactNode }> = ({ t, a, b, y, fs = 84, children }) => {
  if (t < a || t > b) return null;
  const p = springF(t, a, 0.6, 3), op = clamp(p * 2) * (1 - sm(b - 6, b, t));
  return (
    <g opacity={op} transform={`translate(540 ${y}) scale(${lerp(0.75, 1, p).toFixed(3)}) translate(-540 ${-y})`}>
      <text x={540} y={y} textAnchor="middle" fontFamily={COND} fontSize={fs} letterSpacing={2} {...ST}>{children}</text>
    </g>
  );
};
