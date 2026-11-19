// Shared pieces of the DAYS film: words (quotes, counters, tags), small maths helpers and the look of the figures.
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { HeroLook, Pose, mixPose } from "../../kit/hero";
import { BOLD, BOLD_GREY, SANS } from "../samehours/StyleFrames";

export const W = "#f2f2f2", DIM = "#8a8a92";
export const HAY = "#d9a63a", HAY_D = "#a87a22", WET = "#5e5748", WET_D = "#3e3a30";
export const LOOK: HeroLook = BOLD;
export const LOOK_OLD: HeroLook = { ...BOLD_GREY, body: "#9a9aa0", far: "#6a6a70" };
export const LOOK_KID: HeroLook = { ...BOLD, head: 1.5, width: 1.7 };
export const ap = (t: number, a: number, d = 8) => ease.out(clamp((t - a) / d));
export const mix = (a: Pose, b: Pose, u: number) => mixPose(a, b, ease.inOut(clamp(u)));
export const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
/** camera: world point (fx, fy) at screen (cx, cy) with zoom z */
export const cam = (z: number, fx: number, fy: number, cx = 540, cy = 1150) => `translate(${cx} ${cy}) scale(${z}) translate(${-fx} ${-fy})`;
/** rotate a point about a centre (degrees, SVG sense: + = clockwise on screen) */
export const rotP = (p: V, c: V, deg: number): V => {
  const a = (deg * Math.PI) / 180, dx = p[0] - c[0], dy = p[1] - c[1];
  return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a)];
};
/** a value that steps on cue frames: keys [frame, value], rolls over `roll` frames ending on the cue */
export const rollAt = (t: number, base: number, keys: [number, number][], roll = 8) => {
  let v = base;
  for (const [f, val] of keys) { if (t >= f) v = val; else if (t > f - roll) { v = lerp(v, val, ease.inOut((t - (f - roll)) / roll)); break; } else break; }
  return v;
};

// ---------------------------------------------------------------- the quote: line 1 from the vignette's first frame, line 2 pops on the flip frame
export const QUOTE_SIZE = 60, ROW = 74;
const Line: React.FC<{ s: string; y: number; k: number; c?: string; size?: number }> = ({ s, y, k, c = W, size = QUOTE_SIZE }) => (
  <g transform={`translate(540 ${y}) scale(${k}) translate(-540 ${-y})`}>
    <text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={size} fill={c} stroke="#000" strokeWidth={11} paintOrder="stroke" strokeLinejoin="round">{s}</text>
  </g>
);
export const Quote: React.FC<{ t: number; flip: number; l1: string[]; l2: string[]; y0?: number; pop1?: boolean }> = ({ t, flip, l1, l2, y0 = 480, pop1 = true }) => {
  const k1 = pop1 ? lerp(0.92, 1, ease.out(clamp(t / 5))) : 1;
  const k2 = lerp(0.9, 1, ease.back(clamp((t - flip) / 6)));
  return (
    <g>
      {l1.map((s, i) => <Line key={`a${i}`} s={s} y={y0 + i * ROW} k={k1} />)}
      {t >= flip && l2.map((s, i) => <Line key={`b${i}`} s={s} y={y0 + (l1.length + i) * ROW + 6} k={k2} />)}
    </g>
  );
};

/** a counter: small label + big number, e.g. DAY 16 */
export const Counter: React.FC<{ x: number; y: number; label: string; value: string; c?: string; lc?: string; size?: number; op?: number; anchor?: "middle" | "start" | "end"; k?: number }> = ({ x, y, label, value, c = W, lc, size = 58, op = 1, anchor = "middle", k = 1 }) => (
  <g opacity={op} transform={`translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})`}>
    <text x={x} y={y} textAnchor={anchor} fontFamily={SANS} fontWeight={800} fontSize={size} fill={c} stroke="#000" strokeWidth={size * 0.16} paintOrder="stroke" strokeLinejoin="round">
      <tspan fontSize={size * 0.62} fill={lc ?? c} letterSpacing={2}>{label} </tspan>{value}
    </text>
  </g>
);
/** a small label that follows a figure */
export const Tag: React.FC<{ x: number; y: number; s: string; op?: number; c?: string; size?: number }> = ({ x, y, s, op = 1, c = W, size = 40 }) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={size} letterSpacing={3} fill={c} opacity={op} stroke="#000" strokeWidth={8} paintOrder="stroke" strokeLinejoin="round">{s}</text>
);
/** a counter pulse (scale bump when the number changes) */
export const bump = (t: number, cues: number[], d = 8) => 1 + 0.18 * Math.max(0, ...cues.map((c) => (t >= c && t < c + d ? Math.sin(((t - c) / d) * Math.PI) : 0)));
