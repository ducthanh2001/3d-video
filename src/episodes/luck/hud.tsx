// THEY CALLED IT LUCK.  The screen-space TEXT / HUD layer (1080x1920 user units, pure functions of t).
// Title "THEY SHOT / 30 ARROWS." (30 red, whole film, identical at 0 and 719), the ARROWS counter (from arrowsHit),
// THEM's three bubbles (on-screen or OFF-SCREEN speaker: the bubble clamps to the frame edge, tail points at him),
// the "THE LUCK:" pop-up word, the closing caption, the silence heartbeat, a red edge flash, and the thumbnail text.
// Everything is an SVG <g>. Put <HudDefs/> inside the <defs> of the same <svg> (or wrap the layer in <HudSvg>).
// Markup in line strings: {r:WORD} red, {g:WORD} gold. "|" breaks a bubble into rows.
//
// Reserved screen regions (keep world text / other HUD out of them):
//   TITLE    x 40..1040, y 60..282 (two rows, whole film)
//   COUNTER  x 160..920, y 284..396 (whole film; the 30 flash at 480 stays inside it, only a soft bloom spills)
//   bubbles  never above y 430 (BUBBLE_MIN_Y; a tail tip may reach y 390) or below y 1580 (BUBBLE_MAX_Y: Shorts UI)
//   THE LUCK 536..590: x 60..1020, y around THE_LUCK_Y (default 680): about y 570..720
//   CAPTION  636..696: x 40..1040, y around CAPTION_Y (default 920): about y 660..1170
// Phone legibility: every text >= 58 px (counter label 46), THEM 78..80 px, dark top band behind title + counter.
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { B, GOLD, GRAZE_F, N_ARROWS, RED, SANS, SERIF, WHITE, arrowsHit, sm } from "./tl";

const GOLD_TXT = "#ffe08a"; // gold core (reads gold, not cream, on a phone)
const RED_TXT = "#ff6a5e"; // red-tinted counter core (over a RED glow)
const MUTTER_TXT = "#c9c4bc";
const BOX = "#08080c"; // bubble backdrop
const BOX_OP = 0.94;
export const BUBBLE_MIN_Y = 430;
export const BUBBLE_MAX_Y = 1580;
/** a bubble tail tip never goes above this (keeps the tail out of the counter) */
export const TIP_MIN_Y = 390;
export type Region = { x0: number; y0: number; x1: number; y1: number };

// ---------------------------------------------------------------- defs + wrapper
const F = (id: string, sd: number) => (
  <filter id={id} filterUnits="userSpaceOnUse" x={-400} y={-400} width={1880} height={2720}><feGaussianBlur stdDeviation={sd} /></filter>
);
export const HudDefs: React.FC = () => (
  <>
    {F("lkh-b3", 3)}
    {F("lkh-b6", 6)}
    {F("lkh-b16", 16)}
    {F("lkh-b40", 40)}
    <radialGradient id="lkh-vigR" cx="50%" cy="50%" r="72%">
      <stop offset="50%" stopColor={RED} stopOpacity={0} />
      <stop offset="100%" stopColor={RED} stopOpacity={0.85} />
    </radialGradient>
    <radialGradient id="lkh-vigK" cx="50%" cy="58%" r="70%">
      <stop offset="40%" stopColor="#000" stopOpacity={0} />
      <stop offset="100%" stopColor="#000" stopOpacity={0.9} />
    </radialGradient>
    <radialGradient id="lkh-vigH" cx="50%" cy="58%" r="70%">
      <stop offset="50%" stopColor="#7a0c08" stopOpacity={0} />
      <stop offset="100%" stopColor="#7a0c08" stopOpacity={0.7} />
    </radialGradient>
    <linearGradient id="lkh-bandT" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#000" stopOpacity={0.85} />
      <stop offset="72%" stopColor="#000" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#000" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="lkh-bandTitle" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#000" stopOpacity={0.96} />
      <stop offset="60%" stopColor="#000" stopOpacity={0.8} />
      <stop offset="100%" stopColor="#000" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="lkh-bandB" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stopColor="#000" stopOpacity={0.85} />
      <stop offset="72%" stopColor="#000" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#000" stopOpacity={0} />
    </linearGradient>
  </>
);
/** full-frame screen-space svg carrying the defs; children are any of the components below */
export const HudSvg: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
    <defs><HudDefs /></defs>
    {children}
  </svg>
);

// ---------------------------------------------------------------- text helpers
const KEY: Record<string, string> = { r: RED, g: GOLD };
const parts = (s: string) => s.split(/(\{[rg]:[^}]+\})/).filter(Boolean).map((q) => (q.startsWith("{") ? { w: q.slice(3, -1), c: KEY[q[1]] } : { w: q, c: "" }));
export const plain = (s: string) => parts(s).map((p) => p.w).join("");
// approximate Georgia Bold advance widths (em), caps only
const GW: Record<string, number> = {
  A: 0.76, B: 0.75, C: 0.71, D: 0.81, E: 0.72, F: 0.66, G: 0.79, H: 0.9, I: 0.44, J: 0.58, K: 0.8, L: 0.68, M: 1.0, N: 0.84, O: 0.81,
  P: 0.7, Q: 0.81, R: 0.79, S: 0.64, T: 0.69, U: 0.83, V: 0.76, W: 1.1, X: 0.78, Y: 0.72, Z: 0.66, " ": 0.25, ".": 0.31, ",": 0.31,
  "?": 0.56, "!": 0.37, ":": 0.33, "/": 0.5, "'": 0.27,
};
/** text width in px for Georgia Bold caps at fs with letterSpacing ls */
export const gw = (s: string, fs: number, ls = 0) => [...s].reduce((w, c) => w + 1.07 * fs * (GW[c] ?? (c >= "0" && c <= "9" ? 0.7 : 0.74)) + ls, 0);
export const fit = (s: string, max: number, maxW: number, ls = 0) => Math.min(max, (maxW - ls * s.length) / gw(s, 1));

/** a serif line: optional blurred glow copy + the stroked copy (power title style) */
const SLine: React.FC<{ s: string; x: number; y: number; fs: number; fill?: string; ls?: number; glow?: number; glowFill?: string; glowKeyOnly?: boolean; glowF?: string; sw?: number; stroke?: string; op?: number }> = ({
  s, x, y, fs, fill = WHITE, ls = 2, glow = 0.5, glowFill, glowKeyOnly = false, glowF = "lkh-b6", sw = 6, stroke = "#000", op = 1,
}) => {
  const ps = parts(s);
  const spans = (gl: boolean) => ps.flatMap((q, i) => {
    const f = gl ? (glowKeyOnly ? (q.c || "transparent") : glowFill ?? (q.c || fill)) : q.c || fill;
    return q.w.split(/(\d+)/).filter(Boolean).map((r, j) =>
      /^\d/.test(r) ? <tspan key={`${i}.${j}`} fill={f} fontFamily={DIGITS} fontSize={fs * 1.06}>{r}</tspan> : <tspan key={`${i}.${j}`} fill={f}>{r}</tspan>);
  });
  return (
    <g opacity={op}>
      {glow > 0 && <text x={x} y={y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={ls} filter={`url(#${glowF})`} opacity={glow}>{spans(true)}</text>}
      <text x={x} y={y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={ls} stroke={stroke} strokeWidth={sw} paintOrder="stroke" strokeLinejoin="round">{spans(false)}</text>
    </g>
  );
};
/** lining figures (Georgia's digits are old-style and read small next to caps) */
const DIGITS = '"Times New Roman", Times, serif';
const scaleAt = (x: number, y: number, sx: number, sy = sx) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${(-x).toFixed(1)} ${(-y).toFixed(1)})`;
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, u: number) => {
  const p = hex(a), q = hex(b);
  return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], clamp(u)))).join(",")})`;
};

// ---------------------------------------------------------------- TITLE
const T1A = "THEY SHOT", T1B = "{r:30} ARROWS.";
const FS_T = Math.floor(Math.min(fit(T1A, 96, 960, 2), fit(plain(T1B), 96, 960, 2)));
export const TITLE_Y = { a: 152, b: 256 };
/** "THEY SHOT" / "30 ARROWS." (30 red) from frame 0 to the end. Static, so frame 719 matches frame 0. */
export const Title: React.FC<{ t: number }> = () => (
  <g>
    {/* dark top band + soft plate behind title AND counter: nothing in the world (archers, cliff top, sky glow) competes */}
    <rect x={-20} y={-20} width={1120} height={500} fill="url(#lkh-bandTitle)" />
    <ellipse cx={540} cy={230} rx={600} ry={190} fill="#000" opacity={0.42} filter="url(#lkh-b40)" />
    <SLine s={T1A} x={540} y={TITLE_Y.a} fs={FS_T} glow={0.5} />
    <SLine s={T1B} x={540} y={TITLE_Y.b} fs={FS_T} glow={0.6} />
  </g>
);

// ---------------------------------------------------------------- ARROWS COUNTER
export const COUNTER_Y = 356;
/** the number shown: 0 at frame 0 (arrow #1 NO is in the air, it sticks at 8 -> 1 with a bump), arrowsHit(t) after, 0 again from 700 (loop) */
export const counterN = (t: number) => (t >= B.loop[0] ? 0 : arrowsHit(t));
// last frame (<= t) where the reading changed, for the bump
const lastChange = (t: number) => {
  for (let k = 0; k < 10; k++) { const f = t - k; if (f <= 0) break; if (counterN(f) !== counterN(f - 1)) return f; }
  return -99;
};
/** gold phase: #30 NEVER lands (B.finalHit = 480) until the loop reset (700) */
const isGold = (t: number) => t >= B.finalHit && t < B.loop[0];
/**
 * "ARROWS  0 / 30" under the title. Bumps on every increment; red tint from ~16..20 arrows, deepening to 29;
 * throbs on the silence heartbeats; 480: the 30 lands GOLD with a big pop, bloom, streak and sparks; 700: back to a
 * white "0 / 30" (same as frame 0). n overrides the number (default counterN(t)).
 */
export const Counter: React.FC<{ t: number; n?: number; y?: number }> = ({ t, n: nIn, y = COUNTER_Y }) => {
  const n = nIn ?? counterN(t);
  const gold = isGold(t) && n >= N_ARROWS;
  const red = gold ? 0 : sm(16, 20, n);
  const deep = gold ? 0 : sm(18, 29, n);
  const ch = lastChange(t);
  const bump = ch > 0 && !gold ? 0.15 * Math.exp(-(t - ch) / 3) : 0;
  const fu = t - B.finalHit;
  const flash = gold && fu < 50 ? Math.exp(-fu / 8) : 0;
  const pop = gold ? lerp(1.36, 1, ease.back(clamp(fu / 12))) : 1;
  const hb = heartK(t);
  const k = (gold ? pop + 0.025 * Math.sin((2 * Math.PI * t) / 30) : 1 + bump) + 0.07 * hb;
  const fs = 76;
  const col = gold ? GOLD_TXT : mix(WHITE, RED_TXT, red);
  const dim = gold ? "#efe2bf" : mix("#cfcac2", "#e9b9b2", red);
  const glow = gold ? 0.9 + 0.1 * flash : red * (0.3 + 0.45 * deep + 0.3 * hb);
  const glowCol = gold ? GOLD : RED;
  const py = y - fs * 0.36;
  const label = (fill: string) => <tspan fill={fill} fontWeight={800} fontSize={46} letterSpacing={5}>ARROWS  </tspan>;
  const num = (a: string, b: string) => <><tspan fill={a}>{n}</tspan><tspan fill={b} fontSize={62}>{" / 30"}</tspan></>;
  return (
    <g>
      {flash > 0.01 && (
        <g>
          <ellipse cx={540} cy={py + 10} rx={300 + 320 * (1 - flash)} ry={70 + 30 * (1 - flash)} fill={GOLD} opacity={0.95 * flash} filter="url(#lkh-b40)" />
          <rect x={540 - 530 * (1.15 - flash)} y={py - 3} width={1060 * (1.15 - flash)} height={6} rx={3} fill="#fff6dc" opacity={0.95 * flash} filter="url(#lkh-b3)" />
          {Array.from({ length: 14 }, (_, i) => {
            const side = i % 2 ? 1 : -1, sp = 0.55 + ((i * 37) % 11) / 11;
            const dx = side * (120 + 420 * sp * ease.out(clamp(fu / 18))), dy = (((i * 53) % 9) - 4) * 4 * clamp(fu / 18);
            return <circle key={i} cx={540 + dx} cy={py + dy} r={5 + (i % 3) * 2} fill="#fff2c4" opacity={flash} />;
          })}
        </g>
      )}
      <g transform={scaleAt(540, py, k)}>
        <rect x={210} y={y - fs * 0.95} width={660} height={fs * 1.3} rx={fs * 0.65} fill="#000" opacity={0.62} filter="url(#lkh-b16)" />
        {glow > 0.01 && (
          <text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} filter="url(#lkh-b16)" opacity={clamp(glow)}>
            {label("transparent")}{num(glowCol, gold ? glowCol : "transparent")}
          </text>
        )}
        <text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={1} stroke="#000" strokeWidth={8} paintOrder="stroke" strokeLinejoin="round">
          {label(dim)}{num(col, gold ? col : dim)}
        </text>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- bubbles
/** say = THEM shouting (white, grey edge, one red keyword, back-pop); mutter = THEM muttering (smaller, dim grey, slow fade) */
export type Kind = "say" | "mutter";
/** who speaks: big = the big archer (THEM). YOU has no lines. */
export type Speaker = "big";
export type Line = { a: number; b: number; s: string; kind: Kind; who: Speaker; fs?: number };
/** every bubble line with its window (frames). Windows never overlap. */
export const LINES = {
  loser: { a: B.loser[0], b: B.loser[1], s: "{r:LOSER}.", kind: "say", who: "big", fs: 80 } as Line,
  giveUp: { a: B.giveUp[0], b: B.giveUp[1], s: "GIVE {r:UP}!", kind: "say", who: "big", fs: 78 } as Line,
  justLucky: { a: B.justLucky[0], b: B.justLucky[1], s: "HE WAS JUST|{r:LUCKY}.", kind: "mutter", who: "big", fs: 60 } as Line,
};
const ALL_LINES: Line[] = Object.values(LINES).sort((p, q) => p.a - q.a);

/** placement of a bubble relative to its speaker's head (screen px).
 * dx: shift sideways; lift: box bottom this far above the head (negative = box under the head, tail goes up);
 * minY / maxY: keep-in band; gap: how far short of the head the tail stops (on-screen speaker only) */
export type Place = { dx?: number; lift?: number; minY?: number; maxY?: number; gap?: number };
const dims = (l: Line) => {
  const fs = l.fs ?? 64, rows = l.s.split("|");
  const pad = l.kind === "say" ? 38 : 32;
  const w = Math.max(...rows.map((r) => gw(plain(r), fs, 2))) + pad * 2;
  const h = fs * (1.62 + 1.14 * (rows.length - 1));
  return { fs, rows, w, h };
};
type BoxC = { cx: number; cy: number; w: number; h: number };
const reg = (b: BoxC): Region => ({ x0: b.cx - b.w / 2, y0: b.cy - b.h / 2, x1: b.cx + b.w / 2, y1: b.cy + b.h / 2 });
/** the speaker is off-screen (head outside the 1080x1920 frame) */
export const offScreen = (h: V) => h[0] < 0 || h[0] > 1080 || h[1] < 0 || h[1] > 1920;
const TAIL = 76; // room left between the box and the frame edge for an off-screen tail
/** where the tail tip goes for a box: on-screen = gap short of the head on the box's side; off-screen = the frame edge toward him */
const tipFor = (box: BoxC, head: V, gap: number): V => {
  const [hx, hy] = head;
  if (offScreen(head)) {
    const ux = hx - box.cx, uy = hy - box.cy, d = Math.hypot(ux, uy) || 1;
    const e = Math.min(Math.abs(ux) > 1e-6 ? box.w / 2 / Math.abs(ux) : Infinity, Math.abs(uy) > 1e-6 ? box.h / 2 / Math.abs(uy) : Infinity);
    const ex = box.cx + ux * e, ey = box.cy + uy * e;
    return [clamp(ex + (ux / d) * 84, 10, 1070), clamp(ey + (uy / d) * 84, TIP_MIN_Y, 1910)];
  }
  const r = reg(box);
  let tip: V;
  if (r.y1 <= hy - gap * 0.5) tip = [hx, hy - gap]; // box above the head
  else if (r.y0 >= hy + gap * 0.5) tip = [hx, hy + gap]; // box under the head
  else tip = [hx + (box.cx < hx ? -gap : gap), hy]; // box beside the head
  return [tip[0], Math.max(TIP_MIN_Y, tip[1])];
};
/** the bubble box for a line at a head (before overlap resolution). Off-screen heads clamp to the nearest frame edge. */
export const bubbleBox = (l: Line, head: V, p: Place = {}) => {
  const { dx = 0, lift = 150, minY = BUBBLE_MIN_Y, maxY = BUBBLE_MAX_Y, gap = 60 } = p;
  const { w, h } = dims(l);
  const [hx, hy] = head;
  const loX = 24 + w / 2, hiX = 1056 - w / 2, loY = minY + h / 2, hiY = maxY - h / 2;
  let cx: number, cy: number;
  if (offScreen(head)) {
    cx = hx > 1080 ? hiX - TAIL : hx < 0 ? loX + TAIL : clamp(hx + dx, loX, hiX);
    cy = hy < 0 ? loY + (hx >= 0 && hx <= 1080 ? 20 : 0) : hy > 1920 ? hiY : clamp(hy, loY, hiY);
  } else {
    cx = clamp(hx + dx, loX, hiX);
    const want = lift >= 0 ? hy - lift - h / 2 : hy - lift + h / 2;
    cy = clamp(want, loY, hiY);
    // head too high for a box above it (title band, or the band floor pushed the box over the head): go beside him
    if (lift >= 0 && cy + h / 2 > hy - gap - 30) {
      cx = clamp(hx > 540 ? hx - gap - 24 - w / 2 : hx + gap + 24 + w / 2, loX, hiX);
      cy = clamp(hy, loY, hiY);
      if (Math.abs(cx - hx) < w / 2 + gap * 0.5) cy = clamp(hy + gap + 24 + h / 2, loY, hiY); // no room beside: under
    }
  }
  const box = { cx, cy, w, h };
  return { ...box, region: reg(box), tip: tipFor(box, head, gap) };
};

/** tail triangle from the box edge facing the tip (+ an inner patch that hides the box outline across the tail base) */
const tailGeo = (box: BoxC, tip: V) => {
  const { cx, cy, w, h } = box;
  const ux = tip[0] - cx, uy = tip[1] - cy;
  const r = reg(box);
  if (tip[0] > r.x0 && tip[0] < r.x1 && tip[1] > r.y0 && tip[1] < r.y1) return null; // tip inside the box
  // the edge the tail leaves from: the one the tip overshoots most (a tip beside the box always gets a side tail)
  const outX = Math.max(r.x0 - tip[0], tip[0] - r.x1, 0), outY = Math.max(r.y0 - tip[1], tip[1] - r.y1, 0);
  const hw = 18;
  if (outY >= outX) {
    const sy = h / 2 / Math.max(1e-6, Math.abs(uy));
    const sg = Math.sign(uy), by = cy + sg * (h / 2 - 2), bx = clamp(cx + ux * sy, r.x0 + 40, r.x1 - 40);
    return { a: [bx - hw, by] as V, b: [bx + hw, by] as V, a2: [bx - hw + 2, by - sg * 4] as V, b2: [bx + hw - 2, by - sg * 4] as V, base: [bx, by] as V };
  }
  const sg = Math.sign(ux), bx = cx + sg * (w / 2 - 2), by = clamp(lerp(cy, tip[1], 0.7), r.y0 + 30, r.y1 - 30);
  return { a: [bx, by - hw] as V, b: [bx, by + hw] as V, a2: [bx - sg * 4, by - hw + 2] as V, b2: [bx - sg * 4, by + hw - 2] as V, base: [bx, by] as V };
};
const P = (v: V) => `${v[0].toFixed(1)} ${v[1].toFixed(1)}`;

const BubbleView: React.FC<{ l: Line; t: number; box: BoxC; tip: V }> = ({ l, t, box, tip }) => {
  if (t < l.a || t > l.b) return null;
  const { fs, rows } = dims(l);
  const { cx, cy, w, h } = box;
  const mutter = l.kind === "mutter";
  const op = mutter ? sm(l.a, l.a + 8, t) * (1 - sm(l.b - 8, l.b, t)) : sm(l.a, l.a + 3, t) * (1 - sm(l.b - 5, l.b, t));
  const k = mutter ? lerp(0.92, 1, ease.out(clamp((t - l.a) / 10))) : ease.back(clamp((t - l.a) / 6));
  const tg = tailGeo(box, tip);
  const pv: V = tg ? tg.base : [cx, cy]; // scale pivots at the tail base
  const edge = mutter ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.5)";
  const ew = mutter ? 2.5 : 3;
  const keyed = parts(l.s).some((q) => q.c);
  return (
    <g opacity={op} transform={scaleAt(pv[0], pv[1], k)}>
      <rect x={cx - w / 2 - 14} y={cy - h / 2 - 8} width={w + 28} height={h + 24} rx={Math.min(h / 2, 40)} fill="#000" opacity={0.7} filter="url(#lkh-b16)" />
      {tg && <path d={`M${P(tg.a)} L${P(tip)} L${P(tg.b)} Z`} fill={BOX} fillOpacity={BOX_OP} stroke={edge} strokeWidth={ew} strokeLinejoin="round" />}
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={22} fill={BOX} fillOpacity={BOX_OP} stroke={edge} strokeWidth={ew} />
      {tg && <path d={`M${P(tg.a2)} L${P([lerp(tg.base[0], tip[0], 0.2), lerp(tg.base[1], tip[1], 0.2)])} L${P(tg.b2)} Z`} fill={BOX} fillOpacity={BOX_OP} />}
      {rows.map((row, i) => {
        const ty = cy - ((rows.length - 1) * fs * 1.14) / 2 + i * fs * 1.14 + fs * 0.35;
        const ps = parts(row);
        const body = ps.map((q, j) => <tspan key={j} fill={q.c || (mutter ? MUTTER_TXT : WHITE)}>{q.w}</tspan>);
        const glowBody = ps.map((q, j) => <tspan key={j} fill={q.c || "transparent"}>{q.w}</tspan>);
        const gOp = keyed ? (mutter ? 0.3 : 0.55) : 0;
        return (
          <g key={i}>
            {gOp > 0 && <text x={cx} y={ty} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={2} filter="url(#lkh-b6)" opacity={gOp}>{glowBody}</text>}
            <text x={cx} y={ty} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={2} stroke="#000" strokeWidth={6} paintOrder="stroke" strokeLinejoin="round">{body}</text>
          </g>
        );
      })}
    </g>
  );
};

export type Heads = Partial<Record<Speaker, V>>;
export type Places = Partial<Record<Speaker, Place>>;
const hitR = (p: Region, q: Region, m: number) => p.x0 < q.x1 + m && p.x1 > q.x0 - m && p.y0 < q.y1 + m && p.y1 > q.y0 - m;
const winHit = (l: Line, a: number, b: number) => l.a < b && l.b > a;
/**
 * Resolved boxes of every line at t. A line is pushed down (or up, if down leaves the band) until it clears every
 * `avoid` region, the THE LUCK / CAPTION regions when its window overlaps theirs, and earlier lines whose window overlaps.
 * Lines whose speaker has no head are skipped. The tail is re-aimed after the push.
 */
export const resolveBubbles = (t: number, heads: Heads, place: Places = {}, avoid: Region[] = [], ys: { luck?: number; caption?: number } = {}) => {
  const done: { l: Line; box: BoxC; tip: V; region: Region }[] = [];
  for (const l of ALL_LINES) {
    const head = heads[l.who];
    if (!head) continue;
    const p = place[l.who] ?? {};
    const minY = p.minY ?? BUBBLE_MIN_Y, maxY = p.maxY ?? BUBBLE_MAX_Y, m = 18;
    const b0 = bubbleBox(l, head, p);
    const box: BoxC = { cx: b0.cx, cy: b0.cy, w: b0.w, h: b0.h };
    const blockers = [
      ...avoid,
      ...(winHit(l, B.theLuck[0], B.theLuck[1]) ? [theLuckRegion(ys.luck)] : []),
      ...(winHit(l, B.caption[0], CAPTION_END) ? [captionRegion(ys.caption)] : []),
      ...done.filter((d) => winHit(l, d.l.a, d.l.b)).map((d) => d.region),
    ];
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const q of blockers) {
        if (!hitR(reg(box), q, m)) continue;
        const up = q.y0 - m - box.h / 2, dn = q.y1 + m + box.h / 2;
        // prefer the side the box is already on, if it fits in the band
        const fitsUp = up - box.h / 2 >= minY, fitsDn = dn + box.h / 2 <= maxY;
        const goUp = box.cy < (q.y0 + q.y1) / 2 ? fitsUp || !fitsDn : fitsUp && !fitsDn;
        box.cy = goUp ? Math.max(up, minY + box.h / 2) : Math.min(dn, maxY - box.h / 2);
        moved = true;
      }
      if (!moved) break;
    }
    done.push({ l, box, tip: tipFor(box, head, p.gap ?? 60), region: reg(box) });
  }
  return done;
};
/**
 * Every bubble of the film. heads: screen head position of the big archer whenever a line can show (off-screen
 * positions are fine: the bubble sticks to that frame edge and its tail points at him). place: per-speaker Place.
 * avoid: extra regions to keep clear. luckY / captionY: pass the same y you give <TheLuck>/<Caption> if you move them.
 *   big: LOSER. 10-50 · GIVE UP! 130-172 · HE WAS JUST LUCKY. (muttered, smaller) 594-634
 */
export const Bubbles: React.FC<{ t: number; heads: Heads; place?: Places; avoid?: Region[]; luckY?: number; captionY?: number }> = ({ t, heads, place = {}, avoid = [], luckY, captionY }) => (
  <g>
    {resolveBubbles(t, heads, place, avoid, { luck: luckY, caption: captionY }).map(({ l, box, tip }) =>
      t >= l.a && t <= l.b ? <BubbleView key={l.s} l={l} t={t} box={box} tip={tip} /> : null,
    )}
  </g>
);
/** regions of the bubbles visible at t (for the world/integrator to keep clear) */
export const bubbleRegions = (t: number, heads: Heads, place: Places = {}, avoid: Region[] = []) =>
  resolveBubbles(t, heads, place, avoid).filter(({ l }) => t >= l.a && t <= l.b).map((d) => d.region);

// ---------------------------------------------------------------- THE LUCK: (536..590)
export const THE_LUCK_Y = 680;
const LUCK_S = "THE LUCK:";
const FS_LUCK = Math.floor(fit(LUCK_S, 150, 960, 4));
export const theLuckRegion = (y = THE_LUCK_Y): Region => ({ x0: 60, y0: y - FS_LUCK * 0.85, x1: 1020, y1: y + FS_LUCK * 0.3 });
/** gold serif pop-up word over the wide reveal: fade + scale in 0.72 -> 1 (8 f), slow grow, fade out over the last 8 f */
export const TheLuck: React.FC<{ t: number; y?: number }> = ({ t, y = THE_LUCK_Y }) => {
  const [a, b] = B.theLuck;
  if (t < a || t > b) return null;
  const u = t - a;
  const op = sm(a, a + 5, t) * (1 - sm(b - 8, b, t));
  const k = lerp(0.72, 1, ease.back(clamp(u / 8))) * lerp(1, 1.05, clamp(u / (b - a)));
  const g = Math.exp(-u / 10);
  const py = y - FS_LUCK * 0.35;
  return (
    <g opacity={op}>
      <ellipse cx={540} cy={py} rx={560} ry={FS_LUCK * 0.95} fill="#000" opacity={0.55} filter="url(#lkh-b40)" />
      {g > 0.01 && <ellipse cx={540} cy={py} rx={260 + 260 * (1 - g)} ry={FS_LUCK * 0.55} fill={GOLD} opacity={0.5 * g} filter="url(#lkh-b40)" />}
      <g transform={scaleAt(540, py, k)}>
        <text x={540} y={y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={FS_LUCK} letterSpacing={4} fill={GOLD} filter="url(#lkh-b16)" opacity={0.8 + 0.2 * g}>{LUCK_S}</text>
        <text x={540} y={y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={FS_LUCK} letterSpacing={4} fill={GOLD_TXT} stroke="#3a1a00" strokeWidth={7} paintOrder="stroke" strokeLinejoin="round">{LUCK_S}</text>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- closing caption (636..696)
/** caption centre y (default) and the frame it is fully gone */
export const CAPTION_Y = 920;
export const CAPTION_END = B.caption[1];
const CA = "EVERY ARROW", CB = "THEY SHOT", CC = "BECAME HIS", CD = "{g:LADDER}.";
const FS_CA = Math.floor(Math.min(fit(CA, 100, 960, 3), fit(CB, 100, 960, 3), fit(CC, 100, 960, 3)));
const FS_CD = Math.floor(fit(plain(CD), 150, 980, 3));
// baselines relative to the block centre
const CAP_ROWS = [-175, -175 + FS_CA * 1.08, -175 + FS_CA * 2.16 + 34, -175 + FS_CA * 2.16 + 34 + FS_CD * 0.98];
export const captionRegion = (y = CAPTION_Y): Region => ({ x0: 40, y0: y + CAP_ROWS[0] - FS_CA * 0.8, x1: 1040, y1: y + CAP_ROWS[3] + FS_CD * 0.25 });
/**
 * "EVERY ARROW THEY SHOT" / "BECAME HIS LADDER." (LADDER gold): the two lines, each set in two big rows.
 * Line 1 scales in at 636, line 2 at 644 with a gold flash on LADDER; holds to 684, fades out 684..696.
 */
export const Caption: React.FC<{ t: number; y?: number }> = ({ t, y = CAPTION_Y }) => {
  const a = B.caption[0];
  if (t < a || t > CAPTION_END) return null;
  const p1 = ease.out(clamp((t - a) / 12)), p2 = ease.back(clamp((t - a - 8) / 10));
  const out = 1 - sm(CAPTION_END - 12, CAPTION_END, t);
  const g = t >= a + 8 ? Math.exp(-(t - a - 8) / 10) : 0;
  const ln = (s: string, yy: number, p: number, fs: number, gold: boolean) => (
    <g opacity={clamp(p * 1.4) * out} transform={scaleAt(540, yy - fs * 0.35, lerp(0.86, 1, p))}>
      <SLine s={s} x={540} y={yy} fs={fs} ls={3} glow={gold ? 0.85 + 0.15 * g : 0.35} glowKeyOnly={gold} glowF={gold ? "lkh-b16" : "lkh-b6"} sw={7} />
    </g>
  );
  const r = captionRegion(y);
  return (
    <g>
      <ellipse cx={540} cy={(r.y0 + r.y1) / 2} rx={640} ry={(r.y1 - r.y0) * 0.72} fill="#000" opacity={0.72 * clamp(p1 * 1.4) * out} filter="url(#lkh-b40)" />
      {g > 0.01 && <ellipse cx={540} cy={y + CAP_ROWS[3] - FS_CD * 0.35} rx={280 + 140 * (1 - g)} ry={90} fill={GOLD} opacity={0.5 * g * out} filter="url(#lkh-b40)" />}
      {ln(CA, y + CAP_ROWS[0], p1, FS_CA, false)}
      {ln(CB, y + CAP_ROWS[1], p1, FS_CA, false)}
      {t >= a + 8 && ln(CC, y + CAP_ROWS[2], p2, FS_CA, false)}
      {t >= a + 8 && ln(CD, y + CAP_ROWS[3], p2, FS_CD, true)}
    </g>
  );
};

// ---------------------------------------------------------------- full-frame pulses
/** red edge vignette: hits at `at` (default the shoulder graze, GRAZE_F 155), decays by ~36 f */
export const RedFlash: React.FC<{ t: number; at?: number; strength?: number }> = ({ t, at = GRAZE_F, strength = 0.55 }) => {
  const u = t - at;
  if (u < 0 || u > 36) return null;
  const k = strength * sm(0, 2, u) * Math.exp(-u / 9);
  return <rect x={0} y={0} width={1080} height={1920} fill="url(#lkh-vigR)" opacity={k} />;
};
/** heartbeat frames inside the silence 429..480 (lub at each, dub 6 f later) */
export const HEARTBEATS = [436, 454, 472];
const heartK = (t: number) => {
  if (t < B.silence[0] || t >= B.silence[1]) return 0;
  let k = 0;
  for (const h of HEARTBEATS) {
    if (t >= h) k = Math.max(k, Math.exp(-(t - h) / 3));
    if (t >= h + 6) k = Math.max(k, 0.65 * Math.exp(-(t - h - 6) / 3));
  }
  return k;
};
/** 429..480: dark edges closing in + dark-red throb on every heartbeat (the counter throbs with it) */
export const Heartbeat: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = B.silence;
  if (t < a || t >= b) return null;
  const dark = sm(a, a + 12, t) * (1 - sm(b - 2, b, t));
  const hb = heartK(t);
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#lkh-vigK)" opacity={0.75 * dark} />
      <rect x={0} y={0} width={1080} height={1920} fill="url(#lkh-vigH)" opacity={0.6 * hb * dark} />
    </g>
  );
};

// ---------------------------------------------------------------- reserved regions
export const HUD_REGIONS = {
  title: { x0: 40, y0: 60, x1: 1040, y1: 282 } as Region, // whole film
  counter: { x0: 160, y0: 284, x1: 920, y1: 396 } as Region, // whole film
  theLuck: theLuckRegion(), // 536..590 at the default y
  caption: captionRegion(), // 636..696 at the default y
};
/** every reserved text region at t (title + counter always; THE LUCK / caption inside their windows; visible bubbles) */
export const hudRegions = (t: number, heads: Heads = {}, place: Places = {}, ys: { luck?: number; caption?: number } = {}) => [
  HUD_REGIONS.title, HUD_REGIONS.counter,
  ...(t >= B.theLuck[0] && t <= B.theLuck[1] ? [theLuckRegion(ys.luck)] : []),
  ...(t >= B.caption[0] && t <= CAPTION_END ? [captionRegion(ys.caption)] : []),
  ...resolveBubbles(t, heads, place, [], ys).filter(({ l }) => t >= l.a && t <= l.b).map((d) => d.region),
];

// ---------------------------------------------------------------- thumbnail text (1080x1920)
/**
 * Two blocks: top "THEY SHOT" / "30 ARROWS" (30 red), bottom "HE CLIMBED" / "THEM." (CLIMBED gold).
 * which picks one; topY / bottomY move the first baseline of each block; band draws a dark gradient behind each block.
 */
export const ThumbText: React.FC<{ which?: "both" | "top" | "bottom"; topY?: number; bottomY?: number; band?: boolean }> = ({ which = "both", topY = 210, bottomY = 1420, band = true }) => {
  const MW = 990;
  const big = (s: string, y: number, fs: number) => <SLine s={s} x={540} y={y} fs={fs} ls={2} glow={0.9} glowKeyOnly glowF="lkh-b16" sw={14} />;
  const f1 = Math.floor(fit("THEY SHOT", 160, MW, 2)), f2 = Math.floor(fit("30 ARROWS", 170, MW, 2));
  const f3 = Math.floor(fit("HE CLIMBED", 160, MW, 2)), f4 = Math.floor(fit("THEM.", 210, MW, 2));
  const y2 = topY + f2 * 1.02, y4 = bottomY + f4 * 1.0;
  return (
    <g>
      {which !== "bottom" && (
        <g>
          {band && <rect x={0} y={0} width={1080} height={y2 + 150} fill="url(#lkh-bandT)" />}
          {big("THEY SHOT", topY, f1)}
          {big("{r:30} ARROWS", y2, f2)}
        </g>
      )}
      {which !== "top" && (
        <g>
          {band && <rect x={0} y={bottomY - f3 - 120} width={1080} height={1920 - (bottomY - f3 - 120)} fill="url(#lkh-bandB)" />}
          {big("HE {g:CLIMBED}", bottomY, f3)}
          {big("THEM.", y4, f4)}
        </g>
      )}
    </g>
  );
};

/** frames where text pops (for SFX) */
export const TEXT_POPS = {
  title: 0, loser: LINES.loser.a, giveUp: LINES.giveUp.a, graze: GRAZE_F, heartbeats: HEARTBEATS, thirty: B.finalHit,
  theLuck: B.theLuck[0], justLucky: LINES.justLucky.a, caption: [B.caption[0], B.caption[0] + 8], counterReset: B.loop[0],
  counterBumps: "every hitF(i): 1..4 at 8/24/38/52, 5..29 every ~14.6 f from 70 to 420, 30 (gold) at 480, back to 0 at 700",
};
