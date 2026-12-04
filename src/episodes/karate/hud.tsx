// Screen-space words: the fixed top line "FINAL: TALENT vs YOU", the electronic scoreboard (TALENT red, YOU white, flips
// to K.O. in gold), name labels over the fighters (TALENT + a gold "5x CHAMPION" tag, YOU), speech bubbles + thought
// cloud (one coloured keyword), the referee's big count numbers, "?" / "!" marks, the ATTEMPT counter, the final
// caption, the rewind overlay. Markup in strings: {r:WORD} red, {g:WORD} gold.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { springF } from "../../kit/motion";
import { BEAT, GOLD, INK, RED, SANS, SERIF, SCORE_FLIPS, TAL_C, WHITE, capsW, sm, talentScore, youScore } from "./tl";

const KEY: Record<string, string> = { r: RED, g: GOLD };
export const parts = (s: string) => s.split(/(\{[rg]:[^}]+\})/).filter(Boolean).map((q) => (q.startsWith("{") ? { w: q.slice(3, -1), c: KEY[q[1]] } : { w: q, c: "" }));
export const plain = (s: string) => parts(s).map((p) => p.w).join("");

// ---------------------------------------------------------------- top line
export const TopLine: React.FC<{ t: number; gold: number }> = ({ t, gold }) => (
  <g>
    <text x={540} y={142} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={74} letterSpacing={2} stroke="#000" strokeWidth={10} paintOrder="stroke">
      <tspan fill={WHITE}>FINAL: </tspan>
      <tspan fill={TAL_C}>TALENT</tspan>
      <tspan fill={WHITE} fontSize={50}> vs </tspan>
      <tspan fill={gold > 0.5 ? GOLD : "#ffffff"}>YOU</tspan>
    </text>
    {gold > 0 && (
      <text x={540} y={142} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={74} letterSpacing={2} filter="url(#kt-b16)" opacity={0.6 * gold}>
        <tspan fill="transparent">FINAL: TALENT</tspan><tspan fill="transparent" fontSize={50}> vs </tspan><tspan fill={GOLD}>YOU</tspan>
      </text>
    )}
    {void t}
  </g>
);

// ---------------------------------------------------------------- scoreboard
const flipK = (t: number, at: number) => (t < at || t > at + 8 ? 1 : Math.abs(Math.cos(((t - at) / 8) * Math.PI)));
const Digit: React.FC<{ x: number; y: number; v: string; col: string; flip: number; flash: number }> = ({ x, y, v, col, flip, flash }) => (
  <g>
    <rect x={x - 62} y={y - 62} width={124} height={112} rx={10} fill="#07080b" stroke="#2b303c" strokeWidth={3} />
    {flash > 0 && <rect x={x - 62} y={y - 62} width={124} height={112} rx={10} fill={col} opacity={0.35 * flash} filter="url(#kt-b6)" />}
    <g transform={`translate(${x} ${y - 6}) scale(1 ${flip.toFixed(3)}) translate(${-x} ${-(y - 6)})`}>
      <text x={x} y={y + 30} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontSize={104} fill={col} opacity={0.35} filter="url(#kt-b6)">{v}</text>
      <text x={x} y={y + 30} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontSize={104} fill={col}>{v}</text>
    </g>
    <path d={`M${x - 62} ${y - 6} L${x + 62} ${y - 6}`} stroke="#000" strokeWidth={3} opacity={0.6} />
  </g>
);
export const Scoreboard: React.FC<{ t: number; op: number }> = ({ t, op }) => {
  if (op <= 0.01) return null;
  const ko = t >= SCORE_FLIPS.ko ? 1 : 0;
  const tf = SCORE_FLIPS.talent.find((f) => t >= f && t < f + 8), yf = SCORE_FLIPS.you.find((f) => t >= f && t < f + 8);
  const tFlash = Math.max(...SCORE_FLIPS.talent.map((f) => (t >= f ? Math.exp(-(t - f) / 7) : 0)));
  const yFlash = Math.max(...SCORE_FLIPS.you.map((f) => (t >= f ? Math.exp(-(t - f) / 7) : 0)));
  // the score flips at the middle of the flip
  const ts = String(tf !== undefined && t < tf + 4 ? talentScore(tf - 1) : talentScore(t));
  const ys = String(yf !== undefined && t < yf + 4 ? youScore(yf - 1) : youScore(t));
  const y = 250;
  const koK = ko ? flipK(t, SCORE_FLIPS.ko) : 1, koIn = ko && t >= SCORE_FLIPS.ko + 4;
  return (
    <g opacity={op}>
      {/* the arena's giant screen, hanging on cables from the roof */}
      <path d={`M250 0 L250 ${y - 96} M830 0 L830 ${y - 96}`} stroke="#3a3f4c" strokeWidth={5} />
      <rect x={150} y={y - 110} width={780} height={196} rx={14} fill="#c9d8ff" opacity={0.08} filter="url(#kt-b16)" />
      <rect x={160} y={y - 100} width={760} height={176} rx={14} fill="#111319" stroke="#454c5c" strokeWidth={6} />
      <rect x={176} y={y - 86} width={728} height={148} rx={8} fill="#0a0c12" />
      <rect x={176} y={y - 86} width={728} height={148} rx={8} fill="#8ea6d8" opacity={0.05} />
      {Array.from({ length: 15 }, (_, k) => <rect key={`sl${k}`} x={176} y={y - 86 + k * 10} width={728} height={2} fill="#000" opacity={0.3} />)}
      {!koIn ? (
        <g transform={ko ? `translate(540 ${y}) scale(1 ${koK.toFixed(3)}) translate(-540 ${-y})` : undefined}>
          <text x={300} y={y - 46} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={26} letterSpacing={4} fill={TAL_C}>TALENT</text>
          <text x={780} y={y - 46} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={26} letterSpacing={4} fill={WHITE}>YOU</text>
          <Digit x={300 + 0} y={y + 14} v={ts} col={RED} flip={tf !== undefined ? flipK(t, tf) : 1} flash={tFlash} />
          <Digit x={780} y={y + 14} v={ys} col={WHITE} flip={yf !== undefined ? flipK(t, yf) : 1} flash={yFlash} />
          <text x={540} y={y + 38} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontSize={84} fill="#59606f">-</text>
        </g>
      ) : (
        <g transform={`translate(540 ${y}) scale(1 ${koK.toFixed(3)}) translate(-540 ${-y})`}>
          <text x={540} y={y + 44} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontSize={130} letterSpacing={10} fill={GOLD} opacity={0.5} filter="url(#kt-b16)">K.O.</text>
          <text x={540} y={y + 44} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontSize={130} letterSpacing={10} fill={GOLD} stroke="#3a2200" strokeWidth={4} paintOrder="stroke">K.O.</text>
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- labels over the fighters
export const NameTag: React.FC<{ at: V; text: string; col: string; a: number; tag?: string; tagA?: number }> = ({ at, text, col, a, tag, tagA = 1 }) => {
  if (a <= 0.01) return null;
  return (
    <g opacity={a}>
      <text x={at[0]} y={at[1]} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={44} letterSpacing={4} fill={col} stroke="#000" strokeWidth={7} paintOrder="stroke">{text}</text>
      {tag && tagA > 0.01 && (
        <g opacity={tagA}>
          <rect x={at[0] - 86} y={at[1] + 10} width={172} height={34} rx={6} fill="#1a1406" stroke={GOLD} strokeWidth={2.5} />
          <text x={at[0]} y={at[1] + 35} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={22} letterSpacing={2} fill={GOLD}>{tag}</text>
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- bubbles
export type Line = { a: number; b: number; s: string };
const words = (s: string) => parts(s).map((q, i) => <tspan key={i} fill={q.c === GOLD ? "#c98a00" : q.c || INK}>{q.w}</tspan>);
const opPop = (l: Line, t: number) => ({ op: (l.a <= 0 ? 1 : sm(l.a, l.a + 3, t)) * (1 - sm(l.b - 5, l.b, t)), pop: l.a <= 0 ? 1 : ease.back(clamp((t - l.a) / 8)) });
/** head = speaker's head on screen; the box sits above it (minY keeps it under the HUD) */
export const Bubble: React.FC<{ l: Line; t: number; head: V; minY?: number; fs?: number; dx?: number }> = ({ l, t, head, minY = 360, fs: fsMax = 60, dx = 0 }) => {
  if (t < l.a || t > l.b) return null;
  const pl = plain(l.s), fs = Math.min(fsMax, 900 / capsW(pl, 1)), w = capsW(pl, fs) + 64, h = fs * 1.6;
  const { op, pop } = opPop(l, t);
  const hx = clamp(head[0], 60, 1020);
  const x0 = clamp(hx - w * 0.5 + dx, 24, 1056 - w);
  const yc = clamp(head[1] - 150, minY + h / 2, 1760);
  const tip: V = [hx, Math.max(head[1] - 56, yc + h / 2 + 20)];
  const ty = yc + h / 2 - 2, tx = clamp(tip[0], x0 + 30, x0 + w - 30);
  return (
    <g opacity={op} transform={`translate(${tip[0]} ${tip[1]}) scale(${pop.toFixed(3)}) translate(${-tip[0]} ${-tip[1]})`}>
      <path d={`M${tx - 16} ${ty} L${tip[0]} ${tip[1]} L${tx + 16} ${ty} Z`} fill="#fff" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <rect x={x0} y={yc - h / 2} width={w} height={h} rx={24} fill="#fff" stroke={INK} strokeWidth={3} />
      <path d={`M${tx - 14} ${ty - 2} L${tip[0]} ${tip[1]} L${tx + 14} ${ty - 2} Z`} fill="#fff" />
      <text x={x0 + w / 2} y={yc + fs * 0.36} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={0.5}>{words(l.s)}</text>
    </g>
  );
};
export const Thought: React.FC<{ l: Line; t: number; head: V; at: V; gold?: boolean; fs?: number }> = ({ l, t, head, at, gold, fs: fsMax = 64 }) => {
  if (t < l.a || t > l.b) return null;
  const pl = plain(l.s), fs = Math.min(fsMax, 820 / capsW(pl, 1)), w = capsW(pl, fs) + 40, h = 92;
  const { op, pop } = opPop(l, t);
  const cx = clamp(at[0], w / 2 + 50, 1030 - w / 2), cy = at[1];
  const puffs: [number, number, number][] = [];
  const nx = Math.max(3, Math.round(w / 70));
  for (let i = 0; i <= nx; i++) { const x = cx - w / 2 + (w * i) / nx; puffs.push([x, cy - h / 2, 30 + 8 * hash(i * 3.3)], [x, cy + h / 2, 28 + 8 * hash(i * 5.1)]); }
  puffs.push([cx - w / 2 - 6, cy, 40], [cx + w / 2 + 6, cy, 40]);
  const d0: V = [lerp(cx, head[0], 0.55), lerp(cy + h / 2 + 30, head[1] - 40, 0.45)], d1: V = [lerp(cx, head[0], 0.8), lerp(cy + h / 2 + 30, head[1] - 40, 0.78)];
  return (
    <g opacity={op} transform={`translate(${cx} ${cy}) scale(${pop.toFixed(3)}) translate(${-cx} ${-cy})`}>
      {gold && <g filter="url(#kt-b16)" opacity={0.7}>{puffs.map(([x, y, r], i) => <circle key={`gg${i}`} cx={x} cy={y} r={r + 10} fill={GOLD} />)}</g>}
      <circle cx={d1[0]} cy={d1[1]} r={10} fill="#fff" stroke={gold ? GOLD : INK} strokeWidth={gold ? 4 : 3} />
      <circle cx={d0[0]} cy={d0[1]} r={17} fill="#fff" stroke={gold ? GOLD : INK} strokeWidth={gold ? 4 : 3} />
      {puffs.map(([x, y, r], i) => <circle key={`o${i}`} cx={x} cy={y} r={r} fill="#fff" stroke={gold ? GOLD : INK} strokeWidth={6} />)}
      <rect x={cx - w / 2 - 6} y={cy - h / 2} width={w + 12} height={h} fill="#fff" />
      {puffs.map(([x, y, r], i) => <circle key={`f${i}`} cx={x} cy={y} r={r - 3} fill="#fff" />)}
      <text x={cx} y={cy + fs * 0.36} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={0.5}>{words(l.s)}</text>
    </g>
  );
};
/** a big "?" or "!" over a head */
export const Mark: React.FC<{ t: number; a: number; b: number; at: V; ch: string; col?: string }> = ({ t, a, b, at, ch, col = WHITE }) => {
  if (t < a || t > b) return null;
  const k = lerp(0.3, 1, springF(t, a, 0.45, 3.2)), op = 1 - sm(b - 5, b, t), wob = Math.sin((t - a) * 0.5) * 4 * Math.exp(-(t - a) / 12);
  return (
    <g opacity={op} transform={`translate(${at[0]} ${at[1]}) rotate(${wob.toFixed(1)}) scale(${k.toFixed(3)})`}>
      <text x={0} y={0} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontSize={120} fill={col} stroke="#000" strokeWidth={10} paintOrder="stroke">{ch}</text>
    </g>
  );
};

// ---------------------------------------------------------------- referee counts
export const Count: React.FC<{ t: number; at: number; n: number; pos: V; until?: number }> = ({ t, at, n, pos, until }) => {
  const end = until ?? at + 16;
  if (t < at || t > end) return null;
  const k = lerp(1.6, 1, ease.out(clamp((t - at) / 6))), op = sm(at, at + 2, t) * (1 - sm(end - 6, end, t));
  return (
    <g opacity={op} transform={`translate(${pos[0]} ${pos[1]}) scale(${k.toFixed(3)})`}>
      <circle cx={0} cy={-62} r={92} fill="#000" opacity={0.35} filter="url(#kt-b16)" />
      <text x={0} y={0} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontSize={190} fill={WHITE} stroke="#000" strokeWidth={12} paintOrder="stroke">{n}</text>
    </g>
  );
};

// ---------------------------------------------------------------- counters + captions
export const Counter: React.FC<{ x: number; y: number; label: string; value: string; op: number; fs?: number; valCol?: string; pulse?: number }> = ({ x, y, label, value, op, fs = 46, valCol = WHITE, pulse = 0 }) => {
  if (op <= 0.01) return null;
  return (
    <g opacity={op}>
      <text x={x} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={2} stroke="#000" strokeWidth={8} paintOrder="stroke">
        <tspan fill="#c9ced8">{label} </tspan>
        <tspan fill={valCol} fontSize={fs * (1.12 + 0.2 * pulse)}>{value}</tspan>
      </text>
    </g>
  );
};
export const Caption: React.FC<{ t: number; a: number; l1: string; l2: string; y?: number }> = ({ t, a, l1, l2, y = 470 }) => {
  if (t < a) return null;
  const p1 = springF(t, a, 0.6, 3), p2 = springF(t, a + 8, 0.6, 3);
  const line = (s: string, yy: number, p: number, fs: number) => (
    <g transform={`translate(540 ${yy}) scale(${lerp(0.7, 1, p).toFixed(3)}) translate(-540 ${-yy})`} opacity={clamp(p * 2)}>
      <text x={540} y={yy} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={1} stroke="#000" strokeWidth={12} paintOrder="stroke">
        {parts(s).map((q, i) => <tspan key={i} fill={q.c || WHITE}>{q.w}</tspan>)}
      </text>
    </g>
  );
  return <g>{line(l1, y, p1, 68)}{t >= a + 8 && line(l2, y + 96, p2, 96)}</g>;
};

// ---------------------------------------------------------------- rewind overlay (VHS lines, a ◀◀ glyph, no words)
export const RewindFx: React.FC<{ t: number; a: number; b: number }> = ({ t, a, b }) => {
  if (t < a || t > b) return null;
  const k = sm(a, a + 3, t) * (1 - sm(b - 4, b, t));
  const bands = Array.from({ length: 7 }, (_, i) => {
    const y = ((hash(i * 3.1 + Math.floor(t)) * 1920 + t * 90 * (i % 2 ? 1 : -1)) % 1920 + 1920) % 1920;
    return <rect key={i} x={0} y={y} width={1080} height={6 + 16 * hash(i + Math.floor(t * 0.5))} fill="#cfd8ff" opacity={0.08 + 0.1 * hash(i * 7)} />;
  });
  return (
    <g opacity={k}>
      <rect x={0} y={0} width={1080} height={1920} fill="#2a3550" opacity={0.18} style={{ mixBlendMode: "screen" }} />
      {Array.from({ length: 64 }, (_, i) => <rect key={`s${i}`} x={0} y={i * 30} width={1080} height={3} fill="#000" opacity={0.22} />)}
      {bands}
      <g transform="translate(70 640) scale(1.4)" opacity={0.6 + 0.4 * Math.abs(Math.sin(t * 0.5))}>
        <path d="M0 0 L36 -26 L36 26 Z M36 0 L72 -26 L72 26 Z" fill={WHITE} stroke="#000" strokeWidth={4} />
      </g>
    </g>
  );
};
void BEAT;
