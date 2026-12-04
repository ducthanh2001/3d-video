// QUICKSAND HUD (agent HUD). SCREEN coords 1080x1920, a pure function of t. Look = Varkyn ("Who Escapes Prison?"):
//   title     near-black band y 0..TITLE_H, heavy sans caps centred, line 1 white, line 2 ORANGE. Cross-fades to TOP.lesson at
//             TOP.questionTo, then to TOP.which at TOP.lessonTo.
//   countdown small dark pill under the title: hourglass + "STORM 0:27" (countdown(t)), pops on each tick, RED in the last 5 s,
//             "STORM 0:00" blinking at STORM_HIT, then fades.
//   names     lane top-left: coloured dot + NAME in NEON, the status TAG follows in the same line (" · SUNK"), pop-in.
//   meters    lane right edge: "SUNK 38%" + a slim vertical gauge in the lane colour; while the value FALLS the number flashes
//             white and the old peak stays as a faint ghost on the gauge, so the drop reads at a glance. 100% -> "SUNK".
//   bubbles   inner voice (LINES): white bold text, dark outline + shadow, no box, above the speaker's head, clamped in the lane.
//   grey      GREY_AT lanes: name/meter fade to grey (the tag keeps its colour).
import React from "react";
import { V, clamp, ease } from "../../kit/core";
import { headA } from "./castA";
import { headB } from "./castB";
import {
  GOLD, GREY_AT, LAND_X, LANES, LANE_H, LANE_Y, LINES, NAME, NEON, ORANGE, STORM_HIT, SUNK_KEYS, TAGS, TITLE_H, TOP, Who,
  countdown, sunk, u,
} from "./tl";

const F = '"Montserrat", "Segoe UI Black", "Segoe UI", Arial, sans-serif';
const WHITE_T = "#ffffff";
const BAD = "#d9706a";
const RED = "#ff3b30";
const GREY_C = "#7d828a";

// ------------------------------------------------------------------ helpers
const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a: string, b: string, k: number) => {
  const A = hex(a), Bc = hex(b), q = clamp(k);
  const c = A.map((v, i) => Math.round(v + (Bc[i] - v) * q));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};
const greyK = (w: Who, t: number) => { const g = GREY_AT[w]; return g === undefined ? 0 : u(t, g, g + 20); };
const headOf = (w: Who, t: number): V | null => (w === "ego" || w === "panic" ? headA(w, t) : headB(w, t));
/** highest SUNK value reached so far (keys up to t + the current value) */
const peak = (w: Who, t: number) => SUNK_KEYS[w].reduce((m, [f, v]) => (f <= t ? Math.max(m, v) : m), sunk(w, t));
const textW = (s: string, fs: number) => s.length * fs * 0.64;

export const HudDefs: React.FC = () => (
  <>
    <linearGradient id="qs-hud-band" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#111522" />
      <stop offset="1" stopColor="#06070b" />
    </linearGradient>
    <linearGradient id="qs-hud-top" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#000" stopOpacity="0.5" />
      <stop offset="1" stopColor="#000" stopOpacity="0" />
    </linearGradient>
    <filter id="qs-hud-sh" x="-20%" y="-60%" width="140%" height="220%">
      <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#000" floodOpacity="0.85" />
    </filter>
    <filter id="qs-hud-glow" x="-30%" y="-80%" width="160%" height="260%">
      <feGaussianBlur stdDeviation="5" />
    </filter>
  </>
);

// ------------------------------------------------------------------ title band
const TwoLines: React.FC<{ l1: string; l2: string; c2: string; s1: number; s2: number; y1: number; y2: number; op: number; sc?: number }> =
  ({ l1, l2, c2, s1, s2, y1, y2, op, sc = 1 }) => op <= 0 ? null : (
    <g opacity={op} transform={`translate(540 ${(y1 + y2) / 2}) scale(${sc}) translate(-540 ${-(y1 + y2) / 2})`} filter="url(#qs-hud-sh)">
      <text x={540} y={y1} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={s1} letterSpacing={1} fill={WHITE_T}>{l1}</text>
      <text x={540} y={y2} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={s2} letterSpacing={1} fill={c2}>{l2}</text>
    </g>
  );

const Title: React.FC<{ t: number }> = ({ t }) => {
  const qa = 1 - u(t, TOP.questionTo - 6, TOP.questionTo + 6);
  const la = u(t, TOP.questionTo - 6, TOP.questionTo + 6) * (1 - u(t, TOP.lessonTo - 6, TOP.lessonTo + 6));
  const wa = u(t, TOP.lessonTo - 6, TOP.lessonTo + 6);
  const wPop = 1 + 0.12 * (1 - ease.out(u(t, TOP.lessonTo - 6, TOP.lessonTo + 10)));
  return (
    <g>
      <rect x={0} y={0} width={1080} height={TITLE_H} fill="url(#qs-hud-band)" />
      <TwoLines l1={TOP.question[0]} l2={TOP.question[1]} c2={ORANGE} s1={64} s2={80} y1={74} y2={152} op={qa} />
      <TwoLines l1={TOP.lesson[0]} l2={TOP.lesson[1]} c2={WHITE_T} s1={54} s2={54} y1={92} y2={160} op={la} />
      <TwoLines l1={TOP.which[0]} l2={TOP.which[1]} c2={ORANGE} s1={66} s2={92} y1={84} y2={172} op={wa} sc={wPop} />
    </g>
  );
};

// ------------------------------------------------------------------ storm countdown chip
const Hourglass: React.FC<{ x: number; y: number; c: string; t: number }> = ({ x, y, c, t }) => {
  const sand = 1 - ((t % 30) / 30); // top bulb drains each second
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-9 -13 H9 M-9 13 H9 M-7 -13 C-7 -3 -1 -2 -1 0 C-1 2 -7 3 -7 13 M7 -13 C7 -3 1 -2 1 0 C1 2 7 3 7 13"
        stroke={c} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <path d={`M${-5 * sand} ${-2 - 8 * sand} H${5 * sand} L0 -1 Z`} fill={c} />
      <path d={`M-6 12 L0 ${12 - 8 * (1 - sand) - 1} L6 12 Z`} fill={c} />
    </g>
  );
};

const Countdown: React.FC<{ t: number }> = ({ t }) => {
  const n = countdown(t);
  const after = t >= STORM_HIT;
  const op = after ? 1 - u(t, STORM_HIT + 55, STORM_HIT + 80) : 1;
  if (op <= 0) return null;
  const urgent = n <= 5;
  const r = (STORM_HIT - t) % 30;
  const phase = after ? 99 : r === 0 ? 0 : 30 - r; // frames since the last tick
  const tick = after ? 0 : Math.exp(-phase / (urgent ? 4 : 5));
  const blink = after ? (Math.floor((t - STORM_HIT) / 6) % 2 === 0 ? 1 : 0.25) : 1;
  const col = urgent ? mix(WHITE_T, RED, 0.6 + 0.4 * tick) : WHITE_T;
  const label = `STORM 0:${String(n).padStart(2, "0")}`;
  const sc = 1 + (urgent ? 0.18 : 0.1) * tick + (after ? 0.08 : 0);
  const cy = 187;
  return (
    <g opacity={op} transform={`translate(540 ${cy}) scale(${sc})`}>
      <rect x={-150} y={-21} width={300} height={42} rx={21} fill="#000" fillOpacity={0.6}
        stroke={urgent ? RED : "#ffffff"} strokeOpacity={urgent ? 0.55 + 0.45 * tick : 0.22} strokeWidth={2} />
      {urgent && <rect x={-150} y={-21} width={300} height={42} rx={21} fill={RED} opacity={0.18 * tick + (after ? 0.2 * blink : 0)} />}
      <g opacity={blink}>
        <Hourglass x={-120} y={0} c={col} t={t} />
        <text x={-98} y={10} textAnchor="start" fontFamily={F} fontWeight={900} fontSize={28} letterSpacing={2}
          fill={col} style={{ fontVariantNumeric: "tabular-nums" }}>{label}</text>
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ lane name + tag, meter
const LaneLabel: React.FC<{ w: Who; t: number }> = ({ w, t }) => {
  const y0 = LANE_Y[LANES.indexOf(w)];
  const g = greyK(w, t);
  const col = mix(NEON[w], GREY_C, g);
  const tag = TAGS.find((q) => q.who === w && t >= q.at);
  const tk = tag ? u(t, tag.at, tag.at + 8) : 0;
  const tPop = tag ? 1 + 0.6 * (1 - ease.out(tk)) : 1;
  const tCol = tag ? (tag.good ? GOLD : BAD) : WHITE_T;
  const fs = 28;
  return (
    <g filter="url(#qs-hud-sh)">
      <circle cx={30} cy={y0 + 33} r={7} fill={col} fillOpacity={1 - 0.35 * g} />
      <text x={46} y={y0 + 43} fontFamily={F} fontWeight={900} fontSize={fs} letterSpacing={1.5} stroke="#05060a" strokeOpacity={0.9} strokeWidth={6} strokeLinejoin="round" paintOrder="stroke">
        <tspan fill={col} fillOpacity={1 - 0.35 * g}>{NAME[w]}</tspan>
        {tag && <tspan fill="#d8d8d8" fillOpacity={tk}>{"  ·  "}</tspan>}
        {tag && <tspan fill={tCol} fillOpacity={tk} fontSize={fs * tPop}>{tag.text.replace(/ · /g, "  ·  ")}</tspan>}
      </text>
    </g>
  );
};

const Meter: React.FC<{ w: Who; t: number }> = ({ w, t }) => {
  const y0 = LANE_Y[LANES.indexOf(w)];
  const g = greyK(w, t);
  const s = sunk(w, t);
  const pk = peak(w, t);
  const falling = s < sunk(w, t - 2) - 1e-4;
  const flash = falling ? 0.5 + 0.5 * Math.cos(t * 0.9) : 0;
  const goodTag = TAGS.find((q) => q.who === w && q.good && t >= q.at);
  const base = goodTag ? mix(NEON[w], GOLD, u(t, goodTag.at, goodTag.at + 10)) : NEON[w];
  const col = mix(base, GREY_C, g);
  const numCol = falling ? mix(base, WHITE_T, flash) : col;
  const pct = Math.round(s * 100);
  const label = pct >= 100 ? "SUNK" : `SUNK ${pct}%`;
  // gauge: slim track at the right edge, filling bottom -> top
  const gx = 1036, gw = 10, gTop = y0 + 62, gBot = y0 + LANE_H - 20, gh = gBot - gTop;
  const fillY = gBot - gh * s;
  const op = 1 - 0.4 * g;
  const nsc = 1 + 0.1 * flash;
  return (
    <g opacity={op}>
      <g transform={`translate(1052 ${y0 + 43}) scale(${nsc}) translate(-1052 ${-(y0 + 43)})`}>
        {falling && <text x={1052} y={y0 + 43} textAnchor="end" fontFamily={F} fontWeight={900} fontSize={28} letterSpacing={1}
          fill={base} opacity={0.8 * flash} filter="url(#qs-hud-glow)" style={{ fontVariantNumeric: "tabular-nums" }}>{label}</text>}
        <text x={1052} y={y0 + 43} textAnchor="end" fontFamily={F} fontWeight={900} fontSize={28} letterSpacing={1}
          fill={numCol} stroke="#05060a" strokeOpacity={0.9} strokeWidth={6} strokeLinejoin="round" paintOrder="stroke" filter="url(#qs-hud-sh)" style={{ fontVariantNumeric: "tabular-nums" }}>{label}</text>
      </g>
      <rect x={gx} y={gTop} width={gw} height={gh} rx={gw / 2} fill="#000" fillOpacity={0.55} stroke="#ffffff" strokeOpacity={0.25} strokeWidth={1.5} />
      {[0.25, 0.5, 0.75].map((k) => <line key={k} x1={gx - 6} x2={gx} y1={gBot - gh * k} y2={gBot - gh * k} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} />)}
      {pk - s > 0.01 && <rect x={gx + 1.5} y={gBot - gh * pk} width={gw - 3} height={gh * (pk - s)} rx={3} fill="#ffffff" fillOpacity={0.22 + 0.25 * flash} />}
      {pk - s > 0.01 && <line x1={gx - 8} x2={gx + gw + 2} y1={gBot - gh * pk} y2={gBot - gh * pk} stroke="#ffffff" strokeOpacity={0.6} strokeWidth={2} />}
      {s > 0.002 && <rect x={gx + 1.5} y={fillY} width={gw - 3} height={gBot - fillY} rx={3.5} fill={col} />}
      {s > 0.002 && <rect x={gx - 2} y={fillY - 2} width={gw + 4} height={4} rx={2} fill={mix(base, WHITE_T, 0.6 + 0.4 * flash)} opacity={1 - g * 0.5} />}
    </g>
  );
};

// ------------------------------------------------------------------ inner-voice bubbles
const Bubble: React.FC<{ who: Who; from: number; to: number; text: string; t: number }> = ({ who, from, to, text, t }) => {
  if (t < from || t > to) return null;
  const li = LANES.indexOf(who), y0 = LANE_Y[li];
  const h = headOf(who, t);
  const hx = h ? h[0] : LAND_X, hy = h ? h[1] : 70 + 46;
  const fs = 32, w = textW(text, fs);
  const x = clamp(hx, 18 + w / 2, 1010 - w / 2);
  const y = clamp(hy - 46, 92, LANE_H - 14) + y0;
  const sc = 0.55 + 0.45 * ease.back(u(t, from, from + 6));
  const op = u(t, from, from + 3) * (1 - u(t, to - 5, to));
  return (
    <g opacity={op} transform={`translate(${x} ${y}) scale(${sc})`} filter="url(#qs-hud-sh)">
      <text x={0} y={0} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={fs} letterSpacing={0.5}
        fill={WHITE_T} stroke="#05060a" strokeWidth={7} strokeLinejoin="round" paintOrder="stroke">{text}</text>
    </g>
  );
};

export const Hud: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <Title t={t} />
    <Countdown t={t} />
    {LANES.map((w, i) => <rect key={`s${w}`} x={0} y={LANE_Y[i]} width={1080} height={70} fill="url(#qs-hud-top)" />)}
    {LANES.map((w) => <LaneLabel key={`n${w}`} w={w} t={t} />)}
    {LANES.map((w) => <Meter key={`m${w}`} w={w} t={t} />)}
    {LINES.map((l, i) => <Bubble key={i} {...l} t={t} />)}
  </g>
);
