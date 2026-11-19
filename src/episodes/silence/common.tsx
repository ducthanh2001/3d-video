// Shared pieces of "Work hard in silence. Let success make the noise." (99-Failures formula, SCRIPT-work-in-silence-99f.md).
// 4 scenes, 989 frames = 33.0 s. Each scene is a pure function of its local frame t and draws ALL its own words with the pieces below
// (the competitor's look: small serif capitals, centred at the top; lane labels above each lane; small label + big number counters).
// Visual rule of the film: a loud voice = RED sound rings (empty noise); the result of quiet work = GOLD sound rings (success's noise).
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { HeroLook } from "../../kit/hero";
import { BOLD, BOLD_GREY, GOLD, RED } from "../samehours/StyleFrames";
export { GOLD, RED };
export { cam, fmt, mix, rnd, bump, ap } from "../days/common";

export const SERIF = '"Cinzel", "Trajan Pro", Georgia, "Times New Roman", serif';
export const W = "#f2f0ea", DIM = "#9a9aa2", RING_RED = "#ff5a4e";
export const YOU_LOOK: HeroLook = BOLD; // QUIET / YOU: white
export const LOUD_LOOK: HeroLook = BOLD_GREY; // LOUD: grey

/** a top caption in small serif capitals; `at` = the frame it appears (fades/rises in over 8 f) */
export const Caption: React.FC<{ t: number; at?: number; lines: string[]; y?: number; size?: number; c?: string; out?: number }> = ({ t, at = 0, lines, y = 300, size = 50, c = W, out }) => {
  const k = ease.out(clamp((t - at) / 8)), o = out !== undefined ? 1 - ease.in(clamp((t - out) / 6)) : 1;
  if (k <= 0 || o <= 0) return null;
  return (
    <g opacity={k * o} transform={`translate(0 ${lerp(10, 0, k)})`}>
      {lines.map((s, i) => (
        <text key={i} x={540} y={y + i * size * 1.3} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={size} letterSpacing={size * 0.12}
          fill={c} stroke="#000" strokeWidth={size * 0.14} paintOrder="stroke" strokeLinejoin="round">{s}</text>
      ))}
    </g>
  );
};

/** a lane label (e.g. LOUD / QUIET) in serif capitals */
export const LaneLabel: React.FC<{ x: number; y: number; s: string; c?: string; size?: number; op?: number }> = ({ x, y, s, c = W, size = 44, op = 1 }) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={size} letterSpacing={size * 0.14} fill={c} opacity={op}
    stroke="#000" strokeWidth={size * 0.16} paintOrder="stroke" strokeLinejoin="round">{s}</text>
);

/** a counter: small serif label over a big number (e.g. FISH / 6, NIGHT / 642) */
export const Count: React.FC<{ x: number; y: number; label: string; value: string; c?: string; size?: number; k?: number; op?: number }> = ({ x, y, label, value, c = W, size = 72, k = 1, op = 1 }) => (
  <g opacity={op} transform={`translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})`}>
    <text x={x} y={y - size * 0.95} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={size * 0.36} letterSpacing={size * 0.06} fill={DIM} stroke="#000" strokeWidth={5} paintOrder="stroke">{label}</text>
    <text x={x} y={y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={size} fill={c} stroke="#000" strokeWidth={size * 0.12} paintOrder="stroke" strokeLinejoin="round">{value}</text>
  </g>
);

/** expanding sound rings from `at`, born at frame t0; red = empty noise, gold = success. n rings, `r1` final radius */
export const NoiseRings: React.FC<{ t: number; t0: number; at: V; gold?: boolean; n?: number; r1?: number; dur?: number; w?: number; squash?: number }> = ({ t, t0, at, gold, n = 3, r1 = 260, dur = 22, w = 7, squash = 1 }) => {
  const out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const u = (t - t0 - i * 4) / dur;
    if (u < 0 || u > 1) continue;
    const r = lerp(18, r1, ease.out(u));
    out.push(<ellipse key={i} cx={at[0]} cy={at[1]} rx={r} ry={r * squash} fill="none" stroke={gold ? GOLD : RING_RED} strokeWidth={w * (1 - u * 0.6)} opacity={(1 - u) * 0.9} />);
  }
  return <g>{out}</g>;
};

/** a speech bubble (white, bold black text), tail toward `tail` */
export const Bubble: React.FC<{ x: number; y: number; s: string; tail: V; size?: number; k?: number; c?: string; op?: number }> = ({ x, y, s, tail, size = 40, k = 1, c = "#111", op = 1 }) => {
  const w = s.length * size * 0.62 + 44, h = size * 1.6;
  return (
    <g opacity={op} transform={`translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})`}>
      <path d={`M${x - 18} ${y + h / 2 - 2} L${tail[0]} ${tail[1]} L${x + 18} ${y + h / 2 - 2} Z`} fill="#fff" stroke="#000" strokeWidth={4} strokeLinejoin="round" />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill="#fff" stroke="#000" strokeWidth={4} />
      <rect x={x - 22} y={y + h / 2 - 8} width={44} height={10} fill="#fff" />
      <text x={x} y={y + size * 0.36} textAnchor="middle" fontFamily='"Segoe UI Black", "Segoe UI", Arial, sans-serif' fontWeight={900} fontSize={size} fill={c}>{s}</text>
    </g>
  );
};

/** scene table (film frames; FUNK UNIVERSO starts at song 0:03.2 so its 808 drop lands on film frame 513 = scene 2 local 285) */
export const SCENES = [
  { id: "fish", start: 0, len: 228 },
  { id: "hall", start: 228, len: 335 },
  { id: "slope", start: 563, len: 171 },
  { id: "bell", start: 734, len: 285 },
] as const;
export const SILENCE_LEN = 1019;
export const DROP = 513;
