// FIREMONEY HUD (screen coords). Matches out/_ref/rec1205: letter-spaced grey lane labels top-left, a centred "DAY N"
// counter between the lanes (red >> while racing, the number pops on change), small dark pill bubbles with a thin white
// outline + a short tail to the speaker. v4: the meaning sentence (TOPLINE) builds word by word in the black band on top.
import React from "react";
import { clamp, V } from "../../kit/core";
import { COUNTER_Y, FILM, FIRE_C, GOLD, LABEL, LANES, LANE_H, LANE_K, LANE_OX, LANE_Y, LINES, LaneId, Line, SEAT, TOPLINE, WHITE, Who, dayAt } from "./tl";
import { headTop } from "./castTop";
import { headBottom } from "./castBottom";

const FONT = 'Bahnschrift, "Segoe UI", Consolas, sans-serif';
const HEAVY = 'Impact, "Arial Black", Bahnschrift, sans-serif';
const RED = "#e0483e";
const LABEL_C = "#c9ccd2";
const wrap = (t: number) => ((t % FILM) + FILM) % FILM;

export const HudDefs: React.FC = () => (
  <>
    <filter id="fm-hud-soft" x="-20%" y="-50%" width="140%" height="200%">
      <feDropShadow dx={0} dy={2} stdDeviation={3} floodColor="#000" floodOpacity={0.8} />
    </filter>
    <filter id="fm-hud-big" x="-10%" y="-40%" width="120%" height="180%">
      <feDropShadow dx={0} dy={4} stdDeviation={6} floodColor="#000" floodOpacity={0.9} />
    </filter>
  </>
);

// ---------------------------------------------------------------- the meaning sentence (top band, y ~60-270)
const TOP_FS = 68, TOP_BASE = [330, 420], WORD_GAP = 5, WORD_IN = 6;
type Word = { w: string; at: number; accent?: string; line: 0 | 1 };
const WORDS: Word[] = TOPLINE.flatMap((c) => c.text.split(" ").map((w, j) => ({
  w, at: c.at + j * WORD_GAP, line: c.line,
  accent: c.accent && w.replace(/[^A-Z']/g, "") === c.accent ? (c.accent === "HOT" ? FIRE_C : GOLD) : undefined,
})));
const TopLine: React.FC<{ t: number }> = ({ t }) => {
  const k = wrap(t);
  return (
    <g filter="url(#fm-hud-big)" fontFamily={HEAVY} fontSize={TOP_FS} letterSpacing={1.5}>
      {([0, 1] as const).map((ln) => {
        const ws = WORDS.filter((w) => w.line === ln);
        if (!ws.length || k < ws[0].at) return null;
        // fade + slide up per word; the final layout is fixed (no reflow). Relative dy only: an absolute y on a tspan would
        // start a new text chunk and break the centring.
        const es = ws.map((w) => 1 - (1 - clamp((k - w.at) / WORD_IN)) ** 2);
        const off = es.map((e) => (1 - e) * 26);
        return (
          <text key={ln} x={540} y={TOP_BASE[ln]} textAnchor="middle" fill={WHITE} style={{ whiteSpace: "pre" }}>
            {ws.map((w, j) => (
              <tspan key={j} dy={off[j] - (j ? off[j - 1] : 0)} fill={w.accent ?? WHITE} fillOpacity={es[j]}>{(j ? " " : "") + w.w}</tspan>
            ))}
          </text>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- lane labels
const LBL_FS = 30, LBL_LS = 6.5, LBL_DY = 62;
const lblW = (s: string) => s.length * (LBL_FS * 0.62 + LBL_LS);
const LaneLabels: React.FC = () => (
  <g fontFamily={FONT} fontWeight={600} fontSize={LBL_FS} letterSpacing={LBL_LS} fill={LABEL_C}>
    {LANES.map((l, i) => <text key={l} x={LANE_OX + 30} y={LANE_Y[i] + LBL_DY * LANE_K}>{LABEL[l]}</text>)}
  </g>
);

// ---------------------------------------------------------------- DAY counter
const NUM_FS = 92, DAY_FS = 32, DAY_LS = 5;
const DIGIT_W = NUM_FS * 0.56, DAY_W = DAY_FS * 0.62 * 3 + DAY_LS * 3, GAP = 16;
/** racing = the counter jumps >= 15 days inside a 20-frame window (285-375, 465-480) */
const racingAt = (t: number) => dayAt(wrap(t + 10)) - dayAt(wrap(t - 10)) >= 15;
const Counter: React.FC<{ t: number }> = ({ t }) => {
  const s = String(dayAt(t));
  const numW = s.length * DIGIT_W;
  const x0 = 540 - (DAY_W + GAP + numW) / 2; // centre the whole "DAY N" group, like the reference
  const base = COUNTER_Y + 33;
  let race = 0; // soft 2-frame fade in/out
  for (let k = -2; k <= 2; k++) race += racingAt(t + k) ? 0.2 : 0;
  let pop = 0; // pop on change, decays over 5 f; only a gentle lift while racing
  for (let k = 0; k < 5; k++) if (dayAt(wrap(t - k)) !== dayAt(wrap(t - k - 1))) { pop = (1 - k / 5) * 0.14; break; }
  if (race > 0.5) pop = Math.min(pop, 0.04);
  const nx = x0 + DAY_W + GAP;
  return (
    <g fontFamily={FONT} fill={WHITE} filter="url(#fm-hud-soft)">
      {race > 0 && (
        <g opacity={race} fill={RED} transform={`translate(${x0 - 46} ${base - 12})`}>
          <path d="M0 -10 L13 0 L0 10 Z" />
          <path d="M14 -10 L27 0 L14 10 Z" />
        </g>
      )}
      <text x={x0} y={base} fontSize={DAY_FS} fontWeight={600} letterSpacing={DAY_LS} fill="#e6e3dd">DAY</text>
      <g transform={`translate(${nx} ${base}) scale(${1 + pop}) translate(${-nx} ${-base})`}>
        <text x={nx} y={base} fontSize={NUM_FS} fontWeight={700}>{s}</text>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- bubbles
// Each bubble picks ONE placement for its whole life (scored at 5 sample frames, so it never jumps), then follows the
// speaker's head. Rules: inside its own lane (never in the DAY band or the sentence band), off the lane label, never over a
// head, never over another live bubble. Long lines wrap to 2.
const B_FS = 30, B_LS = 3.5, LINE_H = 36, B_PADX = 26, B_PADY = 14, TAIL = 13, LIFT = 22, HR = 34, MAXW = 400;
const textW = (s: string) => s.length * (B_FS * 0.6 + B_LS) - B_LS;
const splitLines = (s: string): string[] => {
  if (textW(s) + 2 * B_PADX <= MAXW) return [s];
  const ws = s.split(" ");
  let best = 1, bd = 1e9;
  for (let i = 1; i < ws.length; i++) {
    const d = Math.abs(textW(ws.slice(0, i).join(" ")) - textW(ws.slice(i).join(" ")));
    if (d < bd) { bd = d; best = i; }
  }
  return [ws.slice(0, best).join(" "), ws.slice(best).join(" ")];
};
const headAt = (lane: LaneId, who: Who, t: number): V => {
  const i = LANES.indexOf(lane);
  const h = (lane === "fast" ? headTop : headBottom)(who, t);
  const p: V = h ?? [SEAT[who], 250];
  return [LANE_OX + LANE_K * p[0], LANE_Y[i] + LANE_K * p[1]];
};
type Box = { x0: number; y0: number; x1: number; y1: number };
const hit = (a: Box, b: Box, m = 8) => a.x0 < b.x1 + m && b.x0 < a.x1 + m && a.y0 < b.y1 + m && b.y0 < a.y1 + m;
const area = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
const headBox = (a: V): Box => ({ x0: a[0] - HR - 6, y0: a[1] + 2, x1: a[0] + HR + 6, y1: a[1] + 10 + 2 * HR + 6 });
const sizeOf = (ln: Line) => {
  const ls = splitLines(ln.text);
  return { ls, w: Math.max(...ls.map(textW)) + 2 * B_PADX, h: ls.length * LINE_H + 2 * B_PADY - 6 };
};
/** placement candidate k (0 above, 1 above-left, 2 above-right, 3-5 the same raised one pill higher, 6 much higher,
 *  7/8 beside the head) for the speaker whose head-top is a: the clamped pill box */
const N_CAND = 9;
const candBox = (ln: Line, k: number, a: V): Box => {
  const { w, h } = sizeOf(ln);
  const i = LANES.indexOf(ln.lane);
  let cx = a[0], y1 = a[1] - LIFT - TAIL;
  if (k < 6 && k % 3 === 1) cx = a[0] - w / 2 + 50;
  if (k < 6 && k % 3 === 2) cx = a[0] + w / 2 - 50;
  if (k >= 3 && k < 6) y1 -= h + 16;
  if (k === 6) y1 -= 2 * h + 30;
  if (k === 7) { cx = a[0] + HR + 24 + w / 2; y1 = a[1] + 30; }
  if (k === 8) { cx = a[0] - HR - 24 - w / 2; y1 = a[1] + 30; }
  cx = clamp(cx, 24 + w / 2, 1056 - w / 2);
  y1 = clamp(y1, LANE_Y[i] + 16 + h, LANE_Y[i] + LANE_K * LANE_H - 30);
  return { x0: cx - w / 2, x1: cx + w / 2, y0: y1 - h, y1 };
};
const overlapsT = (a: Line, b: Line) => a.from < b.to && b.from < a.to;
const choice = new Map<number, number>();
const pick = (idx: number): number => {
  const c = choice.get(idx);
  if (c !== undefined) return c;
  const ln = LINES[idx];
  const i = LANES.indexOf(ln.lane);
  const label: Box = { x0: LANE_OX + 20, y0: LANE_Y[i] + 20 * LANE_K, x1: LANE_OX + 30 + lblW(LABEL[ln.lane]), y1: LANE_Y[i] + LBL_DY * LANE_K + 10 };
  const others = LINES.map((l, j) => ({ l, j })).filter(({ l, j }) => j < idx && l.lane === ln.lane && overlapsT(l, ln));
  const samples = [0, 0.25, 0.5, 0.75, 1].map((s) => Math.round(ln.from + 3 + s * Math.max(0, ln.to - ln.from - 6)));
  let best = 0, bestCost = Infinity;
  for (let k = 0; k < N_CAND; k++) {
    let cost = k * 0.5; // prefer the earlier (closer, plainer) candidates
    for (const t of samples) {
      const box = candBox(ln, k, headAt(ln.lane, ln.who, t));
      for (const who of ["man", "woman"] as Who[]) {
        const hb = headBox(headAt(ln.lane, who, t));
        if (hit(box, hb, 0)) cost += 40 + area(box, hb) * 0.05;
      }
      if (hit(box, label, 4)) cost += 40 + area(box, label) * 0.05;
      for (const o of others) if (t >= o.l.from && t < o.l.to) {
        const ob = candBox(o.l, pick(o.j), headAt(o.l.lane, o.l.who, t));
        if (hit(box, ob, 10)) cost += 60 + area(box, ob) * 0.05;
      }
    }
    if (cost < bestCost) { bestCost = cost; best = k; }
  }
  choice.set(idx, best);
  return best;
};
const Bubble: React.FC<{ ln: Line; idx: number; k: number; t: number }> = ({ ln, idx, k, t }) => {
  const a = headAt(ln.lane, ln.who, t);
  const { x0, x1, y0, y1 } = candBox(ln, pick(idx), a);
  const ls = sizeOf(ln).ls;
  const r = Math.min(25, (y1 - y0) / 2);
  const tx = clamp(a[0], x0 + r + 8, x1 - r - 8); // tail base x, kept on the straight bottom edge
  const tipX = clamp(a[0], tx - 18, tx + 18), tipY = y1 + TAIL;
  const inP = clamp((k - ln.from) / 4), outP = clamp((ln.to - k) / 4); // pop in 4 f (overshoot), fade 4 f
  const sc = inP < 1 ? 0.55 + 0.45 * inP + 0.12 * Math.sin(inP * Math.PI) : 1;
  const op = Math.min(inP * 1.5, outP, 1);
  const d = `M${x0 + r} ${y0} H${x1 - r} A${r} ${r} 0 0 1 ${x1} ${y0 + r} V${y1 - r} A${r} ${r} 0 0 1 ${x1 - r} ${y1} H${tx + 9} L${tipX} ${tipY} L${tx - 9} ${y1} H${x0 + r} A${r} ${r} 0 0 1 ${x0} ${y1 - r} V${y0 + r} A${r} ${r} 0 0 1 ${x0 + r} ${y0} Z`;
  const cy = (y0 + y1) / 2;
  return (
    <g opacity={op} transform={`translate(${tipX} ${tipY}) scale(${sc}) translate(${-tipX} ${-tipY})`}>
      <path d={d} fill="#0b0c10" fillOpacity={0.88} stroke={WHITE} strokeWidth={3} strokeLinejoin="round" />
      {ls.map((s, j) => (
        <text key={j} x={(x0 + x1) / 2 + B_LS / 2} y={cy + (j - (ls.length - 1) / 2) * LINE_H + B_FS * 0.36} textAnchor="middle"
          fontFamily={FONT} fontWeight={600} fontSize={B_FS} letterSpacing={B_LS} fill={WHITE}>{s}</text>
      ))}
    </g>
  );
};
const Bubbles: React.FC<{ t: number }> = ({ t }) => {
  const k = wrap(t);
  return (
    <g filter="url(#fm-hud-soft)">
      {LINES.map((ln, idx) => (k >= ln.from && k < ln.to ? <Bubble key={idx} ln={ln} idx={idx} k={k} t={t} /> : null))}
    </g>
  );
};

export const Hud: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <TopLine t={t} />
    <LaneLabels />
    <Counter t={t} />
    <Bubbles t={t} />
  </g>
);
