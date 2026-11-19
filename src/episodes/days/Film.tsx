// "Don't count the days. Make the days count." (33.6 s, SCRIPT-make-the-days-count.md). Seven quote vignettes, each a famous
// quote in two beats: line 1 from the vignette's first frame, line 2 pops on beat 4, the frame the object physically changes.
// Transitions (no black dips): 152 dissolve 8 (sun column -> sky), 304 cut, 437 dissolve 8, 589 cut, 722 match cut on the sun,
// 855 dissolve 10 (rain -> cell), 1008 cut back to frame 0 (loop).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { clamp } from "../../kit/core";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs, SANS } from "../samehours/StyleFrames";
import { F, Q } from "./events";
import { Quote, W } from "./common";
import { Scene1, Scene7 } from "./Cell";
import { Scene2 } from "./Plane";
import { Scene3 } from "./Rope";
import { Scene4 } from "./Cookie";
import { Scene5 } from "./Surf";
import { Scene6 } from "./Hay";

export const DAYS_FILM_FRAMES = Q.LEN;

const QUOTES: { at: number; flip: number; l1: string[]; l2: string[]; y0?: number }[] = [
  { at: Q.S1, flip: F.F1, l1: ["Don't count the days."], l2: ["Make the days count."] },
  { at: Q.S2, flip: F.F2, l1: ["The bad news is time flies."], l2: ["The good news is", "you're the pilot."], y0: 440 },
  { at: Q.S3, flip: F.F3, l1: ["Excellence is not an act,"], l2: ["but a habit."] },
  { at: Q.S4, flip: F.F4, l1: ["Discipline is choosing between", "what you want now"], l2: ["and what you want most."], y0: 440 },
  { at: Q.S5, flip: F.F5, l1: ["If not now,"], l2: ["when?"] },
  { at: Q.S6, flip: F.F6, l1: ["Make hay"], l2: ["while the sun shines."] },
  { at: Q.S7, flip: F.F7, l1: ["How we spend our days"], l2: ["is how we spend our lives."] },
];
const STARTS = [Q.S1, Q.S2, Q.S3, Q.S4, Q.S5, Q.S6, Q.S7, Q.LEN];
const SCENES = [Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7];
// dissolves: boundary -> length (frames), centred on the boundary; the words still cut exactly on the boundary
const XF: Record<number, number> = { [Q.S2]: 8, [Q.S4]: 8, [Q.S7]: 10 };

export const FilmDefs: React.FC = () => (
  <defs>
    <linearGradient id="dy-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0.9} /><stop offset="0.8" stopColor="#000" stopOpacity={0.75} /><stop offset="1" stopColor="#000" stopOpacity={0} /></linearGradient>
    <linearGradient id="dy-sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff4d0" /><stop offset="1" stopColor="#ffc24a" /></linearGradient>
    <linearGradient id="dy-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd77a" stopOpacity={0.8} /><stop offset="1" stopColor="#ffbf3a" stopOpacity={0.1} /></linearGradient>
    <linearGradient id="dy-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#24404f" /><stop offset="1" stopColor="#081016" /></linearGradient>
    <linearGradient id="dy-wave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5d8597" /><stop offset="0.5" stopColor="#2c4a5a" /><stop offset="1" stopColor="#14242e" /></linearGradient>
    <linearGradient id="dy-hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e4e5ea" /><stop offset="1" stopColor="#8e9098" /></linearGradient>
    <linearGradient id="dy-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9fb0bd" stopOpacity={0.35} /><stop offset="1" stopColor="#2a3640" stopOpacity={0.15} /></linearGradient>
    <linearGradient id="dy-hay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0c25a" /><stop offset="1" stopColor="#a87a22" /></linearGradient>
    <linearGradient id="dy-wet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6e6656" /><stop offset="1" stopColor="#3a362c" /></linearGradient>
  </defs>
);

const Picture: React.FC<{ t: number }> = ({ t }) => {
  const layers: React.ReactNode[] = [];
  for (let i = 0; i < 7; i++) {
    const a = STARTS[i], b = STARTS[i + 1];
    const xin = XF[a] ?? 0, xout = XF[b] ?? 0;
    const lo = a - xin / 2, hi = b + xout / 2;
    if (t < lo || t >= hi) continue;
    const op = xin && t < a + xin / 2 ? clamp((t - lo + 1) / (xin + 1)) : 1;
    const Sc = SCENES[i];
    layers.push(<g key={i} opacity={op}><Sc t={Math.max(0, t - a)} /></g>);
  }
  return <g>{layers}</g>;
};

const Words: React.FC<{ t: number }> = ({ t }) => {
  let i = 0;
  while (i < 6 && t >= STARTS[i + 1]) i++;
  const q = QUOTES[i];
  return <Quote t={t - q.at} flip={q.flip - q.at} l1={q.l1} l2={q.l2} y0={q.y0} pop1={i !== 0} />;
};

export const DaysFilm: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs /><Defs /><FilmDefs />
        <rect x={0} y={0} width={1080} height={1920} fill="#000" />
        <Picture t={t} />
        <Vignette a={0.3} />
        <Words t={t} />
      </svg>
    </AbsoluteFill>
  );
};

/** thumbnail: V1 near frame 140, the man kneeling in the gold column; STOP COUNTING. in y 280-520 */
export const DaysThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><Defs /><FilmDefs />
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <g transform="translate(540 1180) scale(1.18) translate(-562 -1180)"><Scene1 t={146} /></g>
      <rect x={0} y={0} width={1080} height={590} fill="#000" />
      <text x={540} y={390} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={150} fill={W} stroke="#000" strokeWidth={14} paintOrder="stroke">STOP</text>
      <text x={540} y={520} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={128} fill={W} stroke="#000" strokeWidth={14} paintOrder="stroke">COUNTING.</text>
      <Vignette a={0.25} />
    </svg>
  </AbsoluteFill>
);
