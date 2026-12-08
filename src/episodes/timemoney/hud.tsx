// TIMEMONEY HUD (screen space). OWNED BY THE DEATH/HUD/AUDIO agent.
// 1. the TOP SENTENCE (tl.TOPLINE) builds word by word (soft rise + fade), "TIME" red, held until the dip, nothing at 0.
// 2. SPEECH BUBBLES (tl.LINES): small dark pills with white caps + a tail to the speaker's head (castDad/castGirl heads via
//    tl.w2s), one placement per line scored once (never over the other figure, Death's hood or the top sentence).
// 3. AGE under Dad's feet on the slab's front face, odometer roll when it changes, scaled by the camera.
import React from "react";
import { clamp, V } from "../../kit/core";
import { AGE_KEYS, DEATH, FILM, LINES, Line, RED, TOPLINE, WHITE, Who, cam, groundY, w2s } from "./tl";
import { dadX, headDad } from "./castDad";
import { headGirl } from "./castGirl";
import { headDeath } from "./death";

const FONT = 'Bahnschrift, "Segoe UI", Consolas, sans-serif';
const HEAVY = 'Impact, "Arial Black", Bahnschrift, sans-serif';
const wrap = (t: number) => ((t % FILM) + FILM) % FILM;
const LOOPIN = 578;

export const HudDefs: React.FC = () => (
  <defs>
    <filter id="tmh-soft" x="-20%" y="-50%" width="140%" height="200%">
      <feDropShadow dx={0} dy={2} stdDeviation={3} floodColor="#000" floodOpacity={0.85} />
    </filter>
    <filter id="tmh-big" x="-10%" y="-40%" width="120%" height="180%">
      <feDropShadow dx={0} dy={4} stdDeviation={6} floodColor="#000" floodOpacity={0.9} />
    </filter>
    <clipPath id="tmh-age-clip"><rect x={-200} y={-AGE_NFS * 0.98} width={400} height={AGE_NFS * 1.22} /></clipPath>
  </defs>
);

// ---------------------------------------------------------------- the top sentence
const TOP_FS = 70, TOP_BASE = [340, 428], WORD_GAP = 6, WORD_IN = 7;
type Word = { w: string; at: number; accent?: string; line: 0 | 1 };
const WORDS: Word[] = TOPLINE.flatMap((c) => c.text.split(" ").map((w, j) => ({
  w, at: c.at + j * WORD_GAP, line: c.line,
  accent: c.accent && w.replace(/[^A-Z']/g, "") === c.accent ? RED : undefined,
})));
const TopLine: React.FC<{ t: number }> = ({ t }) => {
  const k = wrap(t);
  if (k >= LOOPIN) return null;
  return (
    <g filter="url(#tmh-big)" fontFamily={HEAVY} fontSize={TOP_FS} letterSpacing={2}>
      {([0, 1] as const).map((ln) => {
        const ws = WORDS.filter((w) => w.line === ln);
        if (!ws.length || k < ws[0].at) return null;
        // fade + rise per word; fixed final layout (relative dy only, so the centring never reflows)
        const es = ws.map((w) => 1 - (1 - clamp((k - w.at) / WORD_IN)) ** 2);
        const off = es.map((e) => (1 - e) * 24);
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

// ---------------------------------------------------------------- AGE counter (odometer)
const AGE_NFS = 50, AGE_LFS = 32, AGE_LS = 6, AGE_DY = 62;
const DIG_W = AGE_NFS * 0.58;
const linK = (k: [number, number][], t: number) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [a, va] = k[i - 1], [b, vb] = k[i]; return va + (vb - va) * (t - a) / (b - a); }
  return k[k.length - 1][1];
};
/** continuous age (the odometer position); integers on every hold, matches tl.ageAt there */
const ageV = (t: number) => { const k = wrap(t); return k >= LOOPIN ? 35 : linK(AGE_KEYS, k); };
/** the wheel position of digit d (0 = units) for a continuous value v: classic odometer carry */
const wheel = (v: number, d: number) => {
  if (d === 0) return v % 10;
  const p = Math.pow(10, d);
  // a higher digit only moves while the digit below it rolls from 9 to 0 (the last tenth of its decade)
  return (Math.floor(v / p) % 10) + clamp(((v % p) / p) * 10 - 9);
};
const Digit: React.FC<{ pos: number; x: number }> = ({ pos, x }) => {
  const a = Math.floor(pos), f = pos - a;
  const h = AGE_NFS * 1.05;
  return (
    <g clipPath="url(#tmh-age-clip)">
      {[0, 1].map((j) => {
        const n = (a + j) % 10, dy = (j - f) * h;
        if (Math.abs(dy) >= h) return null;
        return <text key={j} x={x} y={dy} textAnchor="middle" fillOpacity={1 - Math.abs(dy) / h * 0.85}>{n}</text>;
      })}
    </g>
  );
};
const Age: React.FC<{ t: number }> = ({ t }) => {
  const x = dadX(t);
  const [sx, sy] = w2s(t, x, groundY(x) + AGE_DY);
  const k = 0.5 + 0.5 * cam(t).k; // follows the zoom, but stays readable in the pull-back (k 0.6 -> 0.8)
  const v = ageV(t);
  const nd = v >= 99.5 ? 3 : 2;
  const lblW = 3 * (AGE_LFS * 0.6 + AGE_LS);
  const total = lblW + 14 + nd * DIG_W;
  const x0 = -total / 2;
  let pop = 0; // a small lift when a roll settles
  const kk = wrap(t), still = (q: number) => Math.abs(ageV(q) - ageV(q - 1)) < 0.01;
  if (still(kk)) for (let j = 1; j <= 6; j++) if (!still(kk - j)) { pop = (1 - (j - 1) / 6) * 0.12; break; }
  return (
    <g transform={`translate(${sx.toFixed(1)} ${sy.toFixed(1)}) scale(${(k * (1 + pop)).toFixed(4)})`} filter="url(#tmh-soft)" fill={WHITE}>
      <text x={x0} y={0} fontFamily={FONT} fontWeight={600} fontSize={AGE_LFS} letterSpacing={AGE_LS} fill="#d9d6cf">AGE</text>
      <g fontFamily={FONT} fontWeight={700} fontSize={AGE_NFS}>
        {Array.from({ length: nd }, (_, i) => {
          const d = nd - 1 - i;
          return <Digit key={i} pos={wheel(v + 1e-6, d)} x={x0 + lblW + 14 + (i + 0.5) * DIG_W} />;
        })}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- speech bubbles
const B_FS = 38, B_LS = 3, LINE_H = 46, B_PADX = 28, B_PADY = 16, TAIL = 16, LIFT = 20, MAXW = 560;
const Y_MIN = 470, Y_MAX = 1600, X_MIN = 40, X_MAX = 1040;
const big = (ln: Line) => ln.text === "ONE MORE YEAR?";
const fsOf = (ln: Line) => (big(ln) ? 46 : B_FS);
const textW = (s: string, fs: number) => s.length * (fs * 0.6 + B_LS) - B_LS;
type Head = { x: number; y: number; r: number };
const headW = (who: Who, t: number): Head | null => (who === "dad" ? headDad(t) : headGirl(t));
/** a speaker's head in screen px: centre + radius */
const headS = (who: Who, t: number): Head | null => {
  const h = headW(who, t);
  if (!h) return null;
  const [x, y] = w2s(t, h.x, h.y);
  return { x, y, r: h.r * cam(t).k };
};
type Box = { x0: number; y0: number; x1: number; y1: number };
const hit = (a: Box, b: Box, m = 8) => a.x0 < b.x1 + m && b.x0 < a.x1 + m && a.y0 < b.y1 + m && b.y0 < a.y1 + m;
const area = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
/** a figure's head + upper body (screen) */
const bodyBox = (h: Head, k: number): Box => ({ x0: h.x - h.r - 30 * k, y0: h.y - h.r - 8, x1: h.x + h.r + 30 * k, y1: h.y + h.r + 150 * k });
const sizeOf = (ln: Line) => {
  const fs = fsOf(ln);
  const w = Math.min(MAXW, textW(ln.text, fs) + 2 * B_PADX);
  return { fs, w, h: LINE_H * fs / B_FS + 2 * B_PADY - 8 };
};
/** candidate k: 0 above, 1 above-left, 2 above-right, 3-5 one pill higher, 6/7 beside the head (right / left) */
const N_CAND = 8;
const candBox = (ln: Line, k: number, a: Head): Box => {
  const { w, h } = sizeOf(ln);
  const top = a.y - a.r;
  let cx = a.x, y1 = top - LIFT - TAIL;
  if (k < 6 && k % 3 === 1) cx = a.x - w / 2 + 46;
  if (k < 6 && k % 3 === 2) cx = a.x + w / 2 - 46;
  if (k >= 3 && k < 6) y1 -= h + 18;
  if (k === 6) { cx = a.x + a.r + 30 + w / 2; y1 = a.y - a.r * 0.2; }
  if (k === 7) { cx = a.x - a.r - 30 - w / 2; y1 = a.y - a.r * 0.2; }
  cx = clamp(cx, X_MIN + w / 2, X_MAX - w / 2);
  y1 = clamp(y1, Y_MIN + h, Y_MAX);
  return { x0: cx - w / 2, x1: cx + w / 2, y0: y1 - h, y1 };
};
const overlapsT = (a: Line, b: Line) => a.from < b.to && b.from < a.to;
const choice = new Map<number, number>();
const pick = (idx: number): number => {
  const c = choice.get(idx);
  if (c !== undefined) return c;
  const ln = LINES[idx];
  const others = LINES.map((l, j) => ({ l, j })).filter(({ l, j }) => j < idx && overlapsT(l, ln));
  const samples = [0, 0.25, 0.5, 0.75, 1].map((s) => Math.round(ln.from + 3 + s * Math.max(0, ln.to - ln.from - 6)));
  let best = 0, bestCost = Infinity;
  for (let k = 0; k < N_CAND; k++) {
    let cost = k * 0.5;
    for (const t of samples) {
      const a = headS(ln.who, t);
      if (!a) continue;
      const kc = cam(t).k;
      const box = candBox(ln, k, a);
      const avoid: Box[] = [];
      const other = headS(ln.who === "dad" ? "girl" : "dad", t);
      if (other) avoid.push(bodyBox(other, kc));
      avoid.push({ x0: a.x - a.r - 4, y0: a.y - a.r, x1: a.x + a.r + 4, y1: a.y + a.r + 120 * kc }); // own head + body
      const dh = headDeath(t), [dx, dy] = w2s(t, dh.x, dh.y);
      avoid.push({ x0: dx - (dh.r + 20) * kc, y0: dy - (dh.r + 60) * kc, x1: dx + (dh.r + 10) * kc, y1: dy + 200 * kc });
      // the scythe blade (world: from the staff top toward Dad, above the hood)
      const [bx0, by0] = w2s(t, DEATH_BLADE[0], DEATH_BLADE[1]), [bx1, by1] = w2s(t, DEATH_BLADE[2], DEATH_BLADE[3]);
      avoid.push({ x0: Math.min(bx0, bx1), y0: Math.min(by0, by1), x1: Math.max(bx0, bx1), y1: Math.max(by0, by1) });
      for (const b of avoid) if (hit(box, b, 4)) cost += 40 + area(box, b) * 0.05;
      for (const o of others) if (t >= o.l.from && t < o.l.to) {
        const oh = headS(o.l.who, t);
        if (!oh) continue;
        const ob = candBox(o.l, pick(o.j), oh);
        if (hit(box, ob, 12)) cost += 60 + area(box, ob) * 0.05;
      }
      // keep the tail short: distance of the box from the head
      cost += Math.max(0, Math.abs((box.x0 + box.x1) / 2 - a.x) - box.x1 + box.x0) * 0.02;
    }
    if (cost < bestCost) { bestCost = cost; best = k; }
  }
  choice.set(idx, best);
  return best;
};
/** world box of the scythe blade (x0, y0, x1, y1): Death at (1600,1548) facing left */
const DEATH_BLADE = [DEATH.x - 172, DEATH.y - 520, DEATH.x - 44, DEATH.y - 440] as const;

const Bubble: React.FC<{ ln: Line; idx: number; k: number; t: number }> = ({ ln, idx, k, t }) => {
  const a = headS(ln.who, t);
  if (!a) return null;
  const cand = pick(idx);
  const { x0, x1, y0, y1 } = candBox(ln, cand, a);
  const { fs } = sizeOf(ln);
  const r = (y1 - y0) / 2;
  const side = cand >= 6;
  // the tail: from the bottom edge (or the side edge for the beside placements) toward the head top
  const top: V = [a.x, a.y - a.r - 4];
  let d: string;
  if (!side) {
    const tx = clamp(top[0], x0 + r + 6, x1 - r - 6);
    const tip: V = [clamp(top[0], tx - 26, tx + 26), Math.min(top[1], y1 + TAIL + 10)];
    d = `M${x0 + r} ${y0} H${x1 - r} A${r} ${r} 0 0 1 ${x1 - r} ${y1} H${tx + 10} L${tip[0]} ${tip[1]} L${tx - 10} ${y1} H${x0 + r} A${r} ${r} 0 0 1 ${x0 + r} ${y0} Z`;
  } else {
    const right = cand === 7; // bubble on the left of the head: tail leaves its right end
    const ex = right ? x1 - r * 0.4 : x0 + r * 0.4, ey = (y0 + y1) / 2;
    const tip: V = [right ? Math.min(a.x - a.r - 4, ex + 30) : Math.max(a.x + a.r + 4, ex - 30), ey + 10];
    d = `M${x0 + r} ${y0} H${x1 - r} A${r} ${r} 0 0 1 ${x1 - r} ${y1} H${x0 + r} A${r} ${r} 0 0 1 ${x0 + r} ${y0} Z` +
      ` M${ex} ${ey - 9} L${tip[0]} ${tip[1]} L${ex} ${ey + 9} Z`;
  }
  const inP = clamp((k - ln.from) / 5), outP = clamp((ln.to - k) / 5);
  const sc = 0.85 + 0.15 * (1 - (1 - inP) ** 2);
  const op = Math.min(inP * 1.6, outP, 1);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return (
    <g opacity={op} transform={`translate(${cx} ${y1}) scale(${sc}) translate(${-cx} ${-y1})`}>
      <path d={d} fill="#0b0c10" fillOpacity={0.9} stroke={WHITE} strokeWidth={3} strokeLinejoin="round" />
      <text x={cx + B_LS / 2} y={cy + fs * 0.36} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={fs} letterSpacing={B_LS} fill={WHITE}>{ln.text}</text>
    </g>
  );
};
const Bubbles: React.FC<{ t: number }> = ({ t }) => {
  const k = wrap(t);
  return (
    <g filter="url(#tmh-soft)">
      {LINES.map((ln, idx) => (k >= ln.from && k < ln.to ? <Bubble key={idx} ln={ln} idx={idx} k={k} t={t} /> : null))}
    </g>
  );
};

export const Hud: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <Age t={t} />
    <Bubbles t={t} />
    <TopLine t={t} />
  </g>
);
