// Shared pieces of "Be so good": quote lines, tags, numbers, sweat, joints, the camera transform.
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { Pose, solvePose } from "../../kit/hero";
import { SANS } from "../samehours/StyleFrames";
import { FLIP } from "./events";

export const W = "#f2f2f2", DIM = "#8a8a92", BLUE = "#8fc0ff", WARM = "#ffd9a0", INK = "#0b0b0d";
export const ap = (t: number, a: number, d = 8) => ease.out(clamp((t - a) / d));
export const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const camT = (z: number, f: V, cy = 960) => `translate(540 ${cy}) scale(${z}) translate(${-f[0]} ${-f[1]})`;
/** 1000 -> "1,000" */
export const fmt = (n: number) => { n = Math.round(n); return n >= 1000 ? `${Math.floor(n / 1000)},${String(n % 1000).padStart(3, "0")}` : `${n}`; };

/** all joints of a posed figure in screen space (flip mirrors x) */
export const JJ = (x: number, y: number, pose: Pose, flip = false, s = 1) => {
  const j = solvePose(pose), k = flip ? -1 : 1, w = (p: V): V => [x + k * p[0] * s, y + p[1] * s];
  return { hip: w(j.hip), sh: w(j.sh), neck: w(j.neck), head: w(j.head), eN: w(j.eN), wN: w(j.wN), eF: w(j.eF), wF: w(j.wF), kN: w(j.kN), aN: w(j.aN), kF: w(j.kF), aF: w(j.aF) };
};
/** aim the hands of `base` at two screen points */
export const reachTo = (base: Pose, x: number, y: number, tN: V, tF: V, flip = false, s = 1): Pose => {
  const sh = solvePose(base).sh, k = flip ? -1 : 1, loc = (p: V): V => [((p[0] - x) * k) / s - sh[0], (p[1] - y) / s - sh[1]];
  return { ...base, hN: loc(tN), hF: loc(tF) };
};

/** the quote: rows of line 1 from the first frame, rows of line 2 pop in (0.9 -> 1) on the flip frame */
export const Quote: React.FC<{ t: number; a: string[]; b: string[]; flip?: number; y0?: number; gap?: number }> = ({ t, a, b, flip = FLIP, y0 = 330, gap = 82 }) => {
  const rows = [...a.map((s) => ({ s, at: -1e9 })), ...b.map((s) => ({ s, at: flip }))];
  return (
    <g>
      {rows.map((r, i) => {
        if (t < r.at) return null;
        const y = y0 + i * gap + (r.at > -1e8 ? 8 : 0), k = r.at > -1e8 ? lerp(0.9, 1, ease.out(clamp((t - r.at) / 6))) : 1;
        const size = Math.min(70, 1000 / (r.s.length * 0.55));
        return (
          <g key={i} transform={`translate(540 ${y}) scale(${k}) translate(-540 ${-y})`}>
            <text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={size} fill={W} stroke="#000" strokeWidth={10} paintOrder="stroke">{r.s}</text>
          </g>
        );
      })}
    </g>
  );
};

export const Tag: React.FC<{ x: number; y: number; s: string; op?: number; c?: string; size?: number; anchor?: "middle" | "start" | "end" }> = ({ x, y, s, op = 1, c = W, size = 34, anchor = "middle" }) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily={SANS} fontWeight={800} fontSize={size} letterSpacing={3} fill={c} opacity={op} stroke="#000" strokeWidth={7} paintOrder="stroke">{s}</text>
);
export const Num: React.FC<{ x: number; y: number; s: string; c?: string; size?: number; anchor?: "middle" | "start" | "end"; op?: number; pop?: number }> = ({ x, y, s, c = W, size = 90, anchor = "middle", op = 1, pop = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${pop}) translate(${-x} ${-y})`} opacity={op}>
    <text x={x} y={y} textAnchor={anchor} fontFamily={SANS} fontWeight={800} fontSize={size} fill={c} stroke="#000" strokeWidth={size * 0.12} paintOrder="stroke">{s}</text>
  </g>
);

/** sweat drops flung off a head every `every` frames toward `dir` */
export const Sweat: React.FC<{ t: number; head: V; dir?: number; every?: number; seed?: number; s?: number }> = ({ t, head, dir = -1, every = 9, seed = 1, s = 1 }) => {
  const b0 = Math.floor(t / every);
  return (
    <g>
      {[0, 1, 2].map((j) => {
        const b = (b0 - j) * every, age = t - b; if (age < 0 || age > 22) return null;
        const r = rnd(b0 - j + seed * 13), vx = dir * (2.2 + 2 * r) * s, vy = (-3.2 - 1.5 * rnd(b0 - j + 7)) * s;
        const x = head[0] + dir * 22 * s + vx * age, y = head[1] - 18 * s + vy * age + 0.35 * s * age * age;
        return <path key={j} d={`M${x} ${y - 9 * s} Q${x + 6 * s} ${y + 1 * s} ${x} ${y + 5 * s} Q${x - 6 * s} ${y + 1 * s} ${x} ${y - 9 * s} Z`} fill="#dfe8ee" stroke="#000" strokeWidth={1.5} opacity={1 - age / 22} />;
      })}
    </g>
  );
};

/** a real size-5 football (black pentagons on white), r = radius in px */
export const Football: React.FC<{ p: V; r?: number; spin?: number }> = ({ p, r = 24, spin = 0 }) => (
  <g transform={`translate(${p[0]} ${p[1]}) rotate(${spin})`}>
    <circle r={r} fill="#f4f4f4" stroke={INK} strokeWidth={3} />
    <path d={`M0 ${-r * 0.36} L${r * 0.34} ${-r * 0.11} L${r * 0.21} ${r * 0.29} L${-r * 0.21} ${r * 0.29} L${-r * 0.34} ${-r * 0.11} Z`} fill={INK} />
    {[0, 72, 144, 216, 288].map((a) => <g key={a} transform={`rotate(${a})`}><line x1={0} y1={-r * 0.36} x2={0} y2={-r * 0.72} stroke={INK} strokeWidth={2} /><path d={`M${-r * 0.2} ${-r * 0.98} L${r * 0.2} ${-r * 0.98} L${r * 0.14} ${-r * 0.74} L${-r * 0.14} ${-r * 0.74} Z`} fill={INK} /></g>)}
    <circle r={r} fill="none" stroke={INK} strokeWidth={3} />
    <path d={`M${-r * 0.6} ${-r * 0.55} A${r * 0.85} ${r * 0.85} 0 0 1 ${r * 0.2} ${-r * 0.85}`} stroke="#fff" strokeWidth={3} fill="none" opacity={0.7} />
  </g>
);

/** a phone in a hand, seen from the side: dark body; `screen` = blue light toward the face (distraction) */
export const PhoneInHand: React.FC<{ p: V; s?: number; rot?: number; screen?: number }> = ({ p, s = 1, rot = 0, screen = 1 }) => (
  <g transform={`translate(${p[0]} ${p[1]}) rotate(${rot}) scale(${s})`}>
    <rect x={-8} y={-15} width={16} height={30} rx={3} fill="#1c1c22" stroke={INK} strokeWidth={2} />
    {screen > 0 && <rect x={-5} y={-12} width={10} height={24} rx={2} fill={BLUE} opacity={0.9 * screen} />}
  </g>
);
