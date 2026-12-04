// SAME DEBT. TWO COUPLES.  The screen-space TEXT / HUD layer (1080x1920 user units, pure functions of t), DEMIC style:
// thin wide-spaced sans title, bold lane labels with a coloured sub-label, small dark speech bubbles (one red / gold
// keyword), "+INTEREST" / "−$3,000" / "+HOSPITAL BILL" pops near the rock, the closing TYPEWRITER caption (mono, block
// cursor), a gentle dark vignette for the silence, and the thumbnail text.
// Everything is an SVG <g>. Put <HudDefs/> inside the <defs> of the same <svg> (or wrap the layer in <HudSvg>).
// Markup in strings: {r:WORD} red, {g:WORD} gold.
//
// Reserved screen regions (HUD_REGIONS; keep world text out of them while they show):
//   title       x 40..1040, y 112..196        frame 0..600 (whole film, stays through the loop)
//   labelRun    x 32..340,  y 300..432        from 48
//   labelHold   x 32..340,  y 1120..1252      from 48
//   caption     x 70..1010, y 968..1094       504..600 (on the lane seam under the RUN ground, CAPTION_Y = 1044)
//   bubbles     inside their lane band, never over the title / labels (see Bubbles, bubbleRegions)
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { B, DREAM, GOLD, LANES, LANE_H, LaneId, MONO, RED, SANS, SILENCE, WARM, WHITE, debtAt, fmtDebt, groundY, rockR, rockX, sm, INTEREST_POPS, PUSH_HITS } from "./tl";

const RED_TXT = "#ff5a4e"; // red keyword core (reads red, not pink, on a phone)
const GOLD_TXT = "#ffd36e";
const BOX = "#0b0b0f";
const BOX_OP = 0.93;
export type Region = { x0: number; y0: number; x1: number; y1: number };
export const CAPTION_Y = 1044;
export const HUD_REGIONS = {
  title: { x0: 40, y0: 112, x1: 1040, y1: 196 } as Region,
  labelRun: { x0: 32, y0: LANES.run.y0 + 35, x1: 340, y1: LANES.run.y0 + 167 } as Region,
  labelHold: { x0: 32, y0: LANES.hold.y0 + 35, x1: 340, y1: LANES.hold.y0 + 167 } as Region,
  caption: { x0: 70, y0: CAPTION_Y - 76, x1: 1010, y1: CAPTION_Y + 50 } as Region,
};

// ---------------------------------------------------------------- defs + wrapper
const F = (id: string, sd: number) => (
  <filter id={id} filterUnits="userSpaceOnUse" x={-400} y={-400} width={1880} height={2720}><feGaussianBlur stdDeviation={sd} /></filter>
);
export const HudDefs: React.FC = () => (
  <>
    {F("sdh-b4", 4)}
    {F("sdh-b10", 10)}
    {F("sdh-b24", 24)}
    <radialGradient id="sdh-vig" cx="50%" cy="50%" r="75%">
      <stop offset="45%" stopColor="#000" stopOpacity={0} />
      <stop offset="100%" stopColor="#000" stopOpacity={0.92} />
    </radialGradient>
    <linearGradient id="sdh-bandT" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#000" stopOpacity={0.9} />
      <stop offset="70%" stopColor="#000" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#000" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="sdh-bandB" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stopColor="#000" stopOpacity={0.9} />
      <stop offset="70%" stopColor="#000" stopOpacity={0.55} />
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
const KEY: Record<string, string> = { r: RED_TXT, g: GOLD_TXT };
const KEY_GLOW: Record<string, string> = { r: RED, g: GOLD };
type Part = { w: string; k: string };
const parts = (s: string): Part[] => s.split(/(\{[rg]:[^}]+\})/).filter(Boolean).map((q) => (q.startsWith("{") ? { w: q.slice(3, -1), k: q[1] } : { w: q, k: "" }));
export const plain = (s: string) => parts(s).map((p) => p.w).join("");
// approximate Segoe UI Bold advance widths (em), caps
const SW: Record<string, number> = {
  A: 0.7, B: 0.64, C: 0.64, D: 0.74, E: 0.55, F: 0.53, G: 0.73, H: 0.75, I: 0.3, J: 0.42, K: 0.65, L: 0.52, M: 0.93, N: 0.77, O: 0.78,
  P: 0.62, Q: 0.78, R: 0.65, S: 0.58, T: 0.59, U: 0.74, V: 0.68, W: 1.02, X: 0.66, Y: 0.62, Z: 0.6, " ": 0.27, ".": 0.27, ",": 0.27,
  "!": 0.31, "?": 0.48, "+": 0.68, "−": 0.68, "-": 0.4, "$": 0.6, "'": 0.25,
};
/** text width in px for Segoe UI Bold caps at fs with letterSpacing ls */
export const sw = (s: string, fs: number, ls = 0) => [...s].reduce((w, c) => w + fs * (SW[c] ?? (c >= "0" && c <= "9" ? 0.6 : 0.6)) + ls, 0);
const scaleAt = (x: number, y: number, sx: number, sy = sx) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${(-x).toFixed(1)} ${(-y).toFixed(1)})`;

// ---------------------------------------------------------------- TITLE
export const TITLE = "SAME DEBT. TWO COUPLES.";
export const TITLE_Y = 172; // baseline
/** "SAME DEBT. TWO COUPLES." thin, wide-spaced white sans, centred at the top. Frame 0..600 (stays for the loop). */
export const Title: React.FC<{ t: number; band?: boolean }> = ({ band = true }) => (
  <g>
    {band && <rect x={-20} y={-20} width={1120} height={300} fill="url(#sdh-bandT)" opacity={0.85} />}
    <text x={540} y={TITLE_Y} textAnchor="middle" fontFamily={SANS} fontWeight={300} fontSize={62} letterSpacing={7} fill={WHITE}
      stroke="#000" strokeWidth={5} paintOrder="stroke" strokeLinejoin="round">{TITLE}</text>
  </g>
);

// ---------------------------------------------------------------- LANE LABELS
export const LABELS: Record<LaneId, { main: string; sub: string; color: string }> = {
  run: { main: "RUN", sub: "each alone", color: RED_TXT },
  hold: { main: "HOLD", sub: "together", color: WARM },
};
/** top-left of each lane: bold "RUN" / "HOLD" + small coloured sub-label. Fades + slides in from B.labels (48), stays. */
export const LaneLabel: React.FC<{ t: number; lane: LaneId; x?: number }> = ({ t, lane, x = 48 }) => {
  const a = B.labels;
  if (t < a) return null;
  const p = ease.out(clamp((t - a) / 10));
  const L = LABELS[lane], y0 = LANES[lane].y0 + 40;
  return (
    <g opacity={p} transform={`translate(${(-24 * (1 - p)).toFixed(1)} 0)`}>
      <text x={x} y={y0 + 58} fontFamily={SANS} fontWeight={800} fontSize={74} letterSpacing={4} fill={WHITE} stroke="#000" strokeWidth={6} paintOrder="stroke" strokeLinejoin="round">{L.main}</text>
      <text x={x + 3} y={y0 + 112} fontFamily={SANS} fontWeight={600} fontSize={40} letterSpacing={1.5} fill={L.color} stroke="#000" strokeWidth={5} paintOrder="stroke" strokeLinejoin="round">{L.sub}</text>
    </g>
  );
};
export const LaneLabels: React.FC<{ t: number }> = ({ t }) => (<g><LaneLabel t={t} lane="run" /><LaneLabel t={t} lane="hold" /></g>);

// ---------------------------------------------------------------- BUBBLES
export type Speaker = "runMan" | "runWoman" | "holdBoth" | "holdWoman";
export type Line = { a: number; b: number; s: string; who: Speaker; lane: LaneId };
/** every bubble line with its window (frames) */
export const LINES = {
  yourFault: { a: B.yourFault[0], b: B.yourFault[1], s: "YOUR {r:FAULT}!", who: "runMan", lane: "run" } as Line,
  noYours: { a: B.noYours[0], b: B.noYours[1], s: "NO, {r:YOURS}!", who: "runWoman", lane: "run" } as Line,
  together: { a: B.together[0], b: B.together[1], s: "{g:TOGETHER}.", who: "holdBoth", lane: "hold" } as Line,
  iGotYou: { a: B.iGotYou[0], b: B.iGotYou[1], s: "I GOT {g:YOU}.", who: "holdWoman", lane: "hold" } as Line,
};
const ALL_LINES: Line[] = Object.values(LINES).sort((p, q) => p.a - q.a);
export const BUBBLE_FS = 46;
/** screen head positions. TOGETHER. anchors between holdMan and holdWoman (tails to both). */
export type Heads = { runMan?: V; runWoman?: V; holdMan?: V; holdWoman?: V };
/** dx: sideways shift; lift: box bottom this far above the (highest) head; gap: tail stops this far short of the head */
export type Place = { dx?: number; lift?: number; gap?: number };
type BoxC = { cx: number; cy: number; w: number; h: number };
const reg = (b: BoxC): Region => ({ x0: b.cx - b.w / 2, y0: b.cy - b.h / 2, x1: b.cx + b.w / 2, y1: b.cy + b.h / 2 });
const dims = (l: Line) => ({ w: sw(plain(l.s), BUBBLE_FS, 1.5) + 2 * 34, h: BUBBLE_FS * 1.72 });
const anchorsOf = (l: Line, h: Heads): V[] => {
  if (l.who === "holdBoth") return [h.holdMan, h.holdWoman].filter(Boolean) as V[];
  const v = h[l.who as keyof Heads];
  return v ? [v] : [];
};
const laneBand = (lane: LaneId) => ({ minY: LANES[lane].y0 + 14, maxY: LANES[lane].y0 + LANE_H - 14 });
const hitR = (p: Region, q: Region, m: number) => p.x0 < q.x1 + m && p.x1 > q.x0 - m && p.y0 < q.y1 + m && p.y1 > q.y0 - m;

/** box for one line at its anchors before overlap resolution */
export const bubbleBox = (l: Line, anchors: V[], p: Place = {}) => {
  const { dx = 0, lift = 90 } = p;
  const { w, h } = dims(l);
  const hx = anchors.reduce((s, a) => s + a[0], 0) / anchors.length;
  const hy = Math.min(...anchors.map((a) => a[1]));
  const { minY, maxY } = laneBand(l.lane);
  const box: BoxC = { cx: clamp(hx + dx, 24 + w / 2, 1056 - w / 2), cy: clamp(hy - lift - h / 2, minY + h / 2, maxY - h / 2), w, h };
  return box;
};

/**
 * Resolved boxes of every line at t. Placed in start order; a box that hits an `avoid` region, a visible lane label,
 * the default "+INTEREST" pop paths (avoidPops), or an earlier line whose window overlaps is pushed up (or down when up leaves the lane band). Earlier lines count
 * for their whole window so a bubble never jumps mid-life. Lines whose speaker has no head are skipped.
 */
export const resolveBubbles = (t: number, heads: Heads, place: Partial<Record<Speaker, Place>> = {}, avoid: Region[] = [], avoidPops = true) => {
  const done: { l: Line; anchors: V[]; box: BoxC; region: Region }[] = [];
  for (const l of ALL_LINES) {
    const anchors = anchorsOf(l, heads);
    if (!anchors.length) continue;
    const box = bubbleBox(l, anchors, place[l.who]);
    const { minY, maxY } = laneBand(l.lane);
    const labels = l.a + 12 >= B.labels || l.b >= B.labels ? [HUD_REGIONS.labelRun, HUD_REGIONS.labelHold] : [];
    const pops = avoidPops && l.lane === "run" ? INTEREST_POPS.filter((f) => f < l.b && f + INTEREST_LIFE > l.a).map(interestRegion) : [];
    const blockers = [...avoid, ...labels, ...pops, ...done.filter((d) => d.l.b > l.a && d.l.a < l.b).map((d) => d.region)];
    const m = 14;
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const q of blockers) {
        if (!hitR(reg(box), q, m)) continue;
        // first try sliding sideways off a narrow blocker (labels), else up / down
        const right = q.x1 + m + box.w / 2;
        if (right + box.w / 2 <= 1056 && Math.abs(right - box.cx) < 260) box.cx = right;
        else {
          const up = q.y0 - m - box.h / 2, dn = q.y1 + m + box.h / 2;
          box.cy = up - box.h / 2 >= minY ? up : Math.min(dn, maxY - box.h / 2);
        }
        moved = true;
      }
      if (!moved) break;
    }
    done.push({ l, anchors, box, region: reg(box) });
  }
  return done;
};

const BubbleView: React.FC<{ l: Line; t: number; anchors: V[]; box: BoxC; gap?: number }> = ({ l, t, anchors, box, gap = 34 }) => {
  if (t < l.a || t > l.b) return null;
  const { cx, cy, w, h } = box;
  const op = sm(l.a, l.a + 3, t) * (1 - sm(l.b - 5, l.b, t));
  const pop = ease.back(clamp((t - l.a) / 6));
  const below = cy > Math.min(...anchors.map((a) => a[1]));
  const baseY = below ? cy - h / 2 + 2 : cy + h / 2 - 2;
  const edge = "rgba(255,255,255,0.34)";
  const tails = anchors.map((a) => {
    const tip: V = [a[0], below ? a[1] + gap : a[1] - gap];
    const bx = clamp(lerp(cx, a[0], 0.65), cx - w / 2 + 30, cx + w / 2 - 30);
    return { tip, bx };
  });
  const pv: V = anchors.length > 1 ? [cx, baseY] : [tails[0].bx, baseY];
  const ps = parts(l.s);
  const ty = cy + BUBBLE_FS * 0.35;
  return (
    <g opacity={op} transform={scaleAt(pv[0], pv[1], pop)}>
      <rect x={cx - w / 2 - 10} y={cy - h / 2 - 6} width={w + 20} height={h + 18} rx={30} fill="#000" opacity={0.55} filter="url(#sdh-b10)" />
      {tails.map(({ tip, bx }, i) => (
        <path key={i} d={`M${bx - 15} ${baseY} L${tip[0]} ${tip[1]} L${bx + 15} ${baseY} Z`} fill={BOX} fillOpacity={BOX_OP} stroke={edge} strokeWidth={2.5} strokeLinejoin="round" />
      ))}
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={h * 0.32} fill={BOX} fillOpacity={BOX_OP} stroke={edge} strokeWidth={2.5} />
      {tails.map(({ tip, bx }, i) => (
        <path key={i} d={`M${bx - 13} ${baseY + (below ? 4 : -4)} L${lerp(bx, tip[0], 0.2)} ${lerp(baseY, tip[1], 0.2)} L${bx + 13} ${baseY + (below ? 4 : -4)} Z`} fill={BOX} fillOpacity={BOX_OP} />
      ))}
      <text x={cx} y={ty} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={BUBBLE_FS} letterSpacing={1.5} filter="url(#sdh-b4)" opacity={0.9}>
        {ps.map((q, j) => <tspan key={j} fill={q.k ? KEY_GLOW[q.k] : "transparent"}>{q.w}</tspan>)}
      </text>
      <text x={cx} y={ty} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={BUBBLE_FS} letterSpacing={1.5}>
        {ps.map((q, j) => <tspan key={j} fill={q.k ? KEY[q.k] : WHITE}>{q.w}</tspan>)}
      </text>
    </g>
  );
};

/**
 * Every bubble of the film (screen heads; integrator: lane-local + LANES[lane].y0).
 *   runMan:    YOUR FAULT! 120-162      runWoman:  NO, YOURS! 150-195     (red keyword)
 *   holdMan + holdWoman: TOGETHER. 70-112 (above both, a tail to each)    holdWoman: I GOT YOU. 232-282  (gold keyword)
 */
export const Bubbles: React.FC<{ t: number; heads: Heads; place?: Partial<Record<Speaker, Place>>; avoid?: Region[]; avoidPops?: boolean }> = ({ t, heads, place = {}, avoid = [], avoidPops = true }) => (
  <g>
    {resolveBubbles(t, heads, place, avoid, avoidPops).map(({ l, anchors, box }) =>
      t >= l.a && t <= l.b ? <BubbleView key={l.s} l={l} t={t} anchors={anchors} box={box} gap={place[l.who]?.gap} /> : null,
    )}
  </g>
);
/** regions of the bubbles visible at t */
export const bubbleRegions = (t: number, heads: Heads, place: Partial<Record<Speaker, Place>> = {}, avoid: Region[] = [], avoidPops = true) =>
  resolveBubbles(t, heads, place, avoid, avoidPops).filter(({ l }) => t >= l.a && t <= l.b).map((d) => d.region);

// ---------------------------------------------------------------- POPS near the rock
/** the rock's top point in SCREEN coords at f (from the contract) */
export const rockTop = (lane: LaneId, f: number): V => {
  const x = rockX(lane, f), r = rockR(debtAt(lane, f));
  return [x, groundY(x) - 2 * r + LANES[lane].y0];
};
const PopText: React.FC<{ s: string; x: number; y: number; fs: number; core: string; glow: string; op: number; k?: number; maxX?: number }> = ({ s, x, y, fs, core, glow, op, k = 1, maxX = 1056 }) => {
  const w = sw(s, fs, 1);
  const cx = clamp(x, 24 + w / 2, maxX - w / 2);
  return (
    <g opacity={op} transform={scaleAt(cx, y - fs * 0.35, k)}>
      <text x={cx} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={1} fill={glow} filter="url(#sdh-b10)" opacity={0.8}>{s}</text>
      <text x={cx} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={1} fill={core} stroke="#000" strokeWidth={6} paintOrder="stroke" strokeLinejoin="round">{s}</text>
    </g>
  );
};
export const INTEREST_LIFE = 30;
/** default start point of the "+INTEREST" pop at f: off the RUN rock's upper-right shoulder */
export const interestAnchor = (f: number): V => { const [rx, ry] = rockTop("run", f); const r = rockR(debtAt("run", f)); return [rx + 0.7 * r + 100, ry + 0.3 * r]; };
/** screen box swept by the default "+INTEREST" pop at f over its life (bubbles avoid it) */
export const interestRegion = (f: number): Region => { const [x, y] = interestAnchor(f); const w = sw("+INTEREST", 42, 1); return { x0: x - w / 2, y0: y - 70 - 42, x1: x + w / 2, y1: y + 10 }; };
/** "+INTEREST" small red, rises 70 px and fades over 30 f from `at`. anchor = screen point it starts at (default: above the RUN rock's top-right). */
export const InterestPop: React.FC<{ t: number; at: number; anchor?: V }> = ({ t, at, anchor }) => {
  const u = t - at;
  if (u < 0 || u > INTEREST_LIFE) return null;
  const [x, y] = anchor ?? interestAnchor(at);
  const op = sm(0, 3, u) * (1 - sm(INTEREST_LIFE - 10, INTEREST_LIFE, u));
  return <PopText s="+INTEREST" x={x} y={y - 70 * ease.out(u / INTEREST_LIFE)} fs={42} core={RED_TXT} glow={RED} op={op} k={ease.back(clamp(u / 5))} />;
};
/** all "+INTEREST" pops at INTEREST_POPS (RUN lane). anchorAt(f) overrides the start point per pop. */
export const InterestPops: React.FC<{ t: number; anchorAt?: (f: number) => V }> = ({ t, anchorAt }) => (
  <g>{INTEREST_POPS.map((f) => <InterestPop key={f} t={t} at={f} anchor={anchorAt?.(f)} />)}</g>
);
export const CHUNK_LIFE = 22;
/** the paid amount at a PUSH_HITS frame, "−$3,000" (debt before minus after) */
// coordinator: "−$3,000" next to a negative debt read as MORE debt -> say what happened: PAID $3,000
export const chunkText = (f: number) => `PAID $${Math.round(Math.abs(debtAt("hold", f) - debtAt("hold", f - 1))).toLocaleString("en-US")}`;
/** "−$3,000" gold, pops at the HOLD rock at a PUSH_HITS frame, rises 60 px, gone in 22 f (before the next hit) */
export const ChunkPop: React.FC<{ t: number; at: number; anchor?: V }> = ({ t, at, anchor }) => {
  const u = t - at;
  if (u < 0 || u > CHUNK_LIFE) return null;
  const [x, y] = anchor ?? ((): V => { const [rx, ry] = rockTop("hold", at); return [rx - 20, ry - 10]; })();
  // clears early when +HOSPITAL BILL arrives; never above the HOLD lane top, never over the dream house (x >= DREAM.x0)
  const op = sm(0, 2, u) * (1 - sm(CHUNK_LIFE - 7, CHUNK_LIFE, u)) * (at < HOSPITAL[0] ? 1 - sm(HOSPITAL[0] - 3, HOSPITAL[0], t) : 1);
  const yy = Math.max(LANES.hold.y0 + 62, y - 60 * ease.out(u / CHUNK_LIFE));
  return <PopText s={chunkText(at)} x={x} y={yy} fs={46} core={GOLD_TXT} glow={GOLD} op={op} k={ease.back(clamp(u / 5))} maxX={DREAM.x0 - 16} />;
};
export const ChunkPops: React.FC<{ t: number; anchorAt?: (f: number) => V }> = ({ t, anchorAt }) => (
  <g>{PUSH_HITS.map((f) => <ChunkPop key={f} t={t} at={f} anchor={anchorAt?.(f)} />)}</g>
);
export const HOSPITAL = [362, 395] as const;
/** "+HOSPITAL BILL" red, 362-395, pops in (back ease) and drifts 16 px up. Default anchor: left of / above the HOLD rock at 380 (clear of the dream house). */
export const HospitalPop: React.FC<{ t: number; anchor?: V }> = ({ t, anchor }) => {
  const [a, b] = HOSPITAL;
  if (t < a || t > b) return null;
  const [x, y] = anchor ?? ((): V => { const [rx, ry] = rockTop("hold", 380); return [rx - 190, Math.max(LANES.hold.y0 + 78, ry - 95)]; })();
  const op = sm(a, a + 3, t) * (1 - sm(b - 6, b, t));
  return <PopText s="+HOSPITAL BILL" x={x} y={y - 16 * sm(a, b, t)} fs={50} core={RED_TXT} glow={RED} op={op} k={ease.back(clamp((t - a) / 6))} maxX={DREAM.x0 - 16} />;
};

// ---------------------------------------------------------------- TYPEWRITER CAPTION
const CAP_FS = 54, CAP_LS = 2, CAP_ADV = 0.6 * CAP_FS + CAP_LS; // Courier New: every glyph advances 0.6 em
export const CAPTION_1 = "DEBT DOESN'T BREAK COUPLES.";
export const CAPTION_2 = "{r:RUNNING} DOES.";
const CUR_ON = 504; // cursor appears (blinking) 6 f before typing starts
/** typed character count of a line typed evenly over [a, b] */
const typed = (s: string, a: number, b: number, t: number) => (t < a ? 0 : Math.min(s.length, Math.floor(((t - a) * s.length) / (b - a) + 1e-6) + 1));
/** frames where a character of each line appears (for typewriter key SFX) */
export const typeFrames = (s: string, a: number, b: number) => [...s].map((_, i) => Math.ceil(a + (i * (b - a)) / s.length));
/**
 * Typewriter: line 1 types during B.caption1 (510-540), line 2 (RUNNING red) during B.caption2 (540-568).
 * Mono white, block cursor (solid while typing, blinks 15 f otherwise) from 504 to the end; fades out 590-600.
 * y = centre of the two-line block (default CAPTION_Y 1074, the seam between the lanes).
 */
export const Caption: React.FC<{ t: number; y?: number }> = ({ t, y = CAPTION_Y }) => {
  if (t < CUR_ON) return null;
  const out = 1 - sm(590, 600, t);
  const l2 = plain(CAPTION_2);
  const n1 = typed(CAPTION_1, B.caption1[0], B.caption1[1], t), n2 = typed(l2, B.caption2[0], B.caption2[1], t);
  const y1 = y - 34 + CAP_FS * 0.35 - 2, y2 = y + 34 + CAP_FS * 0.35;
  const x1 = 540 - (CAPTION_1.length * CAP_ADV - CAP_LS) / 2, x2 = 540 - (l2.length * CAP_ADV - CAP_LS) / 2;
  const onL2 = t >= B.caption2[0];
  const typing = (t >= B.caption1[0] && t < B.caption1[1] + 1) || (t >= B.caption2[0] && t < B.caption2[1] + 1);
  const blinkOn = typing || Math.floor((t - CUR_ON) / 8) % 2 === 0;
  const cx = onL2 ? x2 + n2 * CAP_ADV : x1 + n1 * CAP_ADV, cyB = onL2 ? y2 : y1;
  const plateW = CAPTION_1.length * CAP_ADV + 80;
  const plateOp = 0.62 * sm(CUR_ON, CUR_ON + 6, t);
  // line 2 rendered char by char so the red keyword types in red
  const ps2 = parts(CAPTION_2);
  let left = n2;
  const spans2 = ps2.map((q, j) => { const k = Math.max(0, Math.min(q.w.length, left)); left -= k; return <tspan key={j} fill={q.k ? KEY[q.k] : WHITE}>{q.w.slice(0, k)}</tspan>; });
  const glow2 = ps2.map((q, j) => { const before = ps2.slice(0, j).reduce((s, p) => s + p.w.length, 0); const k = Math.max(0, Math.min(q.w.length, n2 - before)); return <tspan key={j} fill={q.k ? KEY_GLOW[q.k] : "transparent"}>{q.w.slice(0, k)}</tspan>; });
  const txt = { fontFamily: MONO, fontWeight: 700, fontSize: CAP_FS, letterSpacing: CAP_LS } as const;
  return (
    <g opacity={out}>
      <rect x={540 - plateW / 2} y={y - 80} width={plateW} height={150} rx={40} fill="#000" opacity={plateOp} filter="url(#sdh-b24)" />
      <text x={x1} y={y1} {...txt} fill={WHITE} stroke="#000" strokeWidth={5} paintOrder="stroke" strokeLinejoin="round">{CAPTION_1.slice(0, n1)}</text>
      {n2 > 0 && <text x={x2} y={y2} {...txt} filter="url(#sdh-b10)" opacity={0.9}>{glow2}</text>}
      {n2 > 0 && <text x={x2} y={y2} {...txt} stroke="#000" strokeWidth={5} paintOrder="stroke" strokeLinejoin="round">{spans2}</text>}
      {blinkOn && <rect x={cx + 3} y={cyB - CAP_FS * 0.74} width={CAP_FS * 0.5} height={CAP_FS * 0.88} fill={WHITE} opacity={0.92} />}
    </g>
  );
};

// ---------------------------------------------------------------- silence vignette (optional)
/** gentle dark edge during the near-silence 429-480 (in 429-441, out 474-482) */
export const SilenceVignette: React.FC<{ t: number; strength?: number }> = ({ t, strength = 0.7 }) => {
  const [a, b] = SILENCE;
  if (t < a || t > b + 2) return null;
  const k = strength * sm(a, a + 12, t) * (1 - sm(b - 6, b + 2, t));
  return <rect x={0} y={0} width={1080} height={1920} fill="url(#sdh-vig)" opacity={k} />;
};

// ---------------------------------------------------------------- THUMBNAIL TEXT (1080x1920)
/**
 * Top block (RUN lane): "RUN" white + "−$52,000" red.  Bottom block (HOLD lane): "HOLD" white + "$0" gold.
 * topY / bottomY = baseline of the word line; x = centre of the blocks; band = dark gradient behind each block.
 */
export const ThumbText: React.FC<{ topY?: number; bottomY?: number; x?: number; band?: boolean }> = ({ topY = 420, bottomY = 1290, x = 540, band = true }) => {
  const word = (s: string, y: number, fs: number) => (
    <text x={x} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={10} fill={WHITE} stroke="#000" strokeWidth={14} paintOrder="stroke" strokeLinejoin="round">{s}</text>
  );
  const num = (s: string, y: number, fs: number, core: string, glow: string) => (
    <g>
      <text x={x} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} fill={glow} filter="url(#sdh-b24)" opacity={0.85}>{s}</text>
      <text x={x} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} fill={core} stroke="#000" strokeWidth={16} paintOrder="stroke" strokeLinejoin="round">{s}</text>
    </g>
  );
  const NUM_FS = 190;
  return (
    <g>
      {band && <rect x={0} y={LANES.run.y0} width={1080} height={topY + 260 - LANES.run.y0} fill="url(#sdh-bandT)" opacity={0.75} />}
      {word("RUN", topY, 130)}
      {num(fmtDebt(debtAt("run", 600)), topY + 200, NUM_FS, RED_TXT, RED)}
      {band && <ellipse cx={x} cy={bottomY + 20} rx={460} ry={230} fill="#000" opacity={0.55} filter="url(#sdh-b24)" />}
      {word("HOLD", bottomY, 130)}
      {num(fmtDebt(debtAt("hold", 600)), bottomY + 200, NUM_FS + 30, GOLD_TXT, GOLD)}
    </g>
  );
};

// ---------------------------------------------------------------- the whole HUD (convenience)
/** title + labels + bubbles + pops + caption + silence vignette. heads: screen heads (see Bubbles). interest: draw +INTEREST here (the world may draw it instead). */
export const Hud: React.FC<{ t: number; heads: Heads; place?: Partial<Record<Speaker, Place>>; avoid?: Region[]; interest?: boolean; vignette?: boolean; captionY?: number }> = ({
  t, heads, place, avoid, interest = true, vignette = true, captionY,
}) => (
  <g>
    {vignette && <SilenceVignette t={t} />}
    <Title t={t} />
    <LaneLabels t={t} />
    {interest && <InterestPops t={t} />}
    <ChunkPops t={t} />
    <HospitalPop t={t} />
    <Bubbles t={t} heads={heads} place={place} avoid={avoid} avoidPops={interest} />
    <Caption t={t} y={captionY} />
  </g>
);

/** frames where text pops (for SFX) */
export const TEXT_POPS = {
  title: 0,
  labels: B.labels,
  together: LINES.together.a, yourFault: LINES.yourFault.a, noYours: LINES.noYours.a, iGotYou: LINES.iGotYou.a,
  interest: INTEREST_POPS, chunks: PUSH_HITS, hospital: HOSPITAL[0],
  cursorOn: CUR_ON,
  caption1Keys: typeFrames(CAPTION_1, B.caption1[0], B.caption1[1]),
  caption2Keys: typeFrames(plain(CAPTION_2), B.caption2[0], B.caption2[1]),
  captionOut: 590,
};
