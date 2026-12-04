// THE HARDER THEY PUSH YOU DOWN... / ...THE HIGHER YOU GO.  The screen-space TEXT / HUD layer (1080x1920 user units,
// pure functions of t). Title (line 2 rises in gold at the drop, gone again by 836 for the loop), the HEIGHT counter,
// every speech / thought bubble (THEM on the ledge, THEM on the stack, the hand stomper, YOU, THEM in the pit), the
// closing caption, the silence heartbeat, a red pressure vignette, and the thumbnail text.
// Everything is an SVG <g>. Put <HudDefs/> inside the <defs> of the same <svg> (or wrap the layer in <HudSvg>).
// Markup in line strings: {r:WORD} red, {g:WORD} gold, {o:WORD} orange. "|" breaks a bubble into rows.
//
// Reserved screen regions (keep world text / other HUD out of them):
//   TITLE   x 40..1040, y 60..262 (line 1, two rows, whole film) + y 278..360 (line 2, 600..830)
//   COUNTER x 160..920, y 272..356 before 600 / y 376..460 from 600 (cut at 600; slides back up 826..836)
//   bubbles never go above y 490 (BUBBLE_MIN_Y) or below y 1580 (BUBBLE_MAX_Y: Shorts UI)
//   CAPTION 760..812: x 40..1040, y around CAPTION_Y (default 700): about y 560..860
// Phone legibility (declutter pass): every bubble >= 64 px serif (YOU's lines 80+), counter number 76 px, dark top band
// behind the title so nothing in the world competes with it.
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { B, DROP, GOLD, ORANGE, RED, SANS, SERIF, WHITE, heightM, plateDepth, sm } from "./tl";

const YOU_TXT = "#ffb066"; // YOU's words: light orange core over an ORANGE glow
const GOLD_TXT = "#ffe08a"; // gold core (reads gold, not cream, on a phone)
const RED_TXT = "#ff6a5e"; // negative counter core (over a RED glow)
const BOX = "#08080c"; // bubble backdrop
const BOX_OP = 0.94;
export const BUBBLE_MIN_Y = 490;
export const BUBBLE_MAX_Y = 1580;
export type Region = { x0: number; y0: number; x1: number; y1: number };
export const HUD_REGIONS = {
  title1: { x0: 40, y0: 60, x1: 1040, y1: 262 } as Region,
  title2: { x0: 40, y0: 278, x1: 1040, y1: 360 } as Region, // 600..836
  counterPre: { x0: 160, y0: 272, x1: 920, y1: 356 } as Region, // until 600 (and from 836)
  counterPost: { x0: 160, y0: 376, x1: 920, y1: 460 } as Region, // 600..826
  caption: { x0: 40, y0: 560, x1: 1040, y1: 860 } as Region, // 760..812 at the default y
};

// ---------------------------------------------------------------- defs + wrapper
const F = (id: string, sd: number) => (
  <filter id={id} filterUnits="userSpaceOnUse" x={-400} y={-400} width={1880} height={2720}><feGaussianBlur stdDeviation={sd} /></filter>
);
export const HudDefs: React.FC = () => (
  <>
    {F("pdh-b3", 3)}
    {F("pdh-b6", 6)}
    {F("pdh-b16", 16)}
    {F("pdh-b40", 40)}
    <radialGradient id="pdh-vigR" cx="50%" cy="55%" r="72%">
      <stop offset="50%" stopColor={RED} stopOpacity={0} />
      <stop offset="100%" stopColor={RED} stopOpacity={0.85} />
    </radialGradient>
    <radialGradient id="pdh-vigK" cx="50%" cy="60%" r="70%">
      <stop offset="40%" stopColor="#000" stopOpacity={0} />
      <stop offset="100%" stopColor="#000" stopOpacity={0.9} />
    </radialGradient>
    <radialGradient id="pdh-vigH" cx="50%" cy="60%" r="70%">
      <stop offset="50%" stopColor="#7a0c08" stopOpacity={0} />
      <stop offset="100%" stopColor="#7a0c08" stopOpacity={0.7} />
    </radialGradient>
    <linearGradient id="pdh-bandT" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#000" stopOpacity={0.85} />
      <stop offset="72%" stopColor="#000" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#000" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="pdh-bandTitle" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#000" stopOpacity={0.96} />
      <stop offset="58%" stopColor="#000" stopOpacity={0.8} />
      <stop offset="100%" stopColor="#000" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="pdh-bandB" x1="0" y1="1" x2="0" y2="0">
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
const KEY: Record<string, string> = { r: RED, g: GOLD, o: ORANGE };
const parts = (s: string) => s.split(/(\{[rgo]:[^}]+\})/).filter(Boolean).map((q) => (q.startsWith("{") ? { w: q.slice(3, -1), c: KEY[q[1]] } : { w: q, c: "" }));
export const plain = (s: string) => parts(s).map((p) => p.w).join("");
// approximate Georgia Bold advance widths (em), caps only
const GW: Record<string, number> = {
  A: 0.76, B: 0.75, C: 0.71, D: 0.81, E: 0.72, F: 0.66, G: 0.79, H: 0.9, I: 0.44, J: 0.58, K: 0.8, L: 0.68, M: 1.0, N: 0.84, O: 0.81,
  P: 0.7, Q: 0.81, R: 0.79, S: 0.64, T: 0.69, U: 0.83, V: 0.76, W: 1.1, X: 0.78, Y: 0.72, Z: 0.66, " ": 0.25, ".": 0.31, ",": 0.31,
  "?": 0.56, "!": 0.37, "+": 0.66, "=": 0.66, "'": 0.27, "#": 0.72, "…": 0.92, "−": 0.66,
};
/** text width in px for Georgia Bold caps at fs with letterSpacing ls */
export const gw = (s: string, fs: number, ls = 0) => [...s].reduce((w, c) => w + 1.07 * fs * (GW[c] ?? (c >= "0" && c <= "9" ? 0.7 : 0.74)) + ls, 0);
export const fit = (s: string, max: number, maxW: number, ls = 0) => Math.min(max, (maxW - ls * s.length) / gw(s, 1));

/** a serif line: optional blurred glow copy + the stroked copy (power title style) */
const SLine: React.FC<{ s: string; x: number; y: number; fs: number; fill?: string; ls?: number; glow?: number; glowFill?: string; glowKeyOnly?: boolean; glowF?: string; sw?: number; stroke?: string; op?: number }> = ({
  s, x, y, fs, fill = WHITE, ls = 2, glow = 0.5, glowFill, glowKeyOnly = false, glowF = "pdh-b6", sw = 6, stroke = "#000", op = 1,
}) => {
  const ps = parts(s);
  const spans = (gl: boolean) => ps.map((q, i) => <tspan key={i} fill={gl ? (glowKeyOnly ? (q.c || "transparent") : glowFill ?? (q.c || fill)) : q.c || fill}>{q.w}</tspan>);
  return (
    <g opacity={op}>
      {glow > 0 && <text x={x} y={y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={ls} filter={`url(#${glowF})`} opacity={glow}>{spans(true)}</text>}
      <text x={x} y={y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={ls} stroke={stroke} strokeWidth={sw} paintOrder="stroke" strokeLinejoin="round">{spans(false)}</text>
    </g>
  );
};
const scaleAt = (x: number, y: number, sx: number, sy = sx) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${(-x).toFixed(1)} ${(-y).toFixed(1)})`;

// ---------------------------------------------------------------- TITLE
const T1A = "THE HARDER THEY", T1B = "PUSH YOU {r:DOWN}…", T2 = "…THE HIGHER YOU GO.";
const FS1 = Math.floor(Math.min(fit(T1A, 84, 960, 2), fit(plain(T1B), 84, 960, 2)));
const FS2 = Math.floor(fit(T2, 86, 1000, 2));
export const TITLE_Y = { a: 146, b: 240, l2: 342 };
/** line 2 visibility 0..1 (in 600..605, out 818..830) */
export const titleLine2 = (t: number) => (t < DROP || t >= 836 ? 0 : sm(DROP, DROP + 5, t) * (1 - sm(818, 830, t)));
/**
 * "THE HARDER THEY" / "PUSH YOU DOWN..." (DOWN red) from frame 0, whole film.
 * At 600 "...THE HIGHER YOU GO." rises in under it in gold with a flash; fades out 818..830 (frame 839 = frame 0).
 */
export const Title: React.FC<{ t: number }> = ({ t }) => {
  const u = t - DROP;
  const v2 = titleLine2(t);
  const rise = u >= 0 ? ease.back(clamp(u / 10)) : 0;
  const y2 = TITLE_Y.l2 + (1 - rise) * 26 + (t >= 818 ? 10 * sm(818, 830, t) : 0);
  const k2 = lerp(1.22, 1, ease.out(clamp(u / 12))) * (t >= 818 ? lerp(1, 0.92, sm(818, 830, t)) : 1);
  const pulse = 0.75 + 0.2 * Math.sin((2 * Math.PI * t) / 30);
  const flash = u >= 0 && u < 40 ? Math.exp(-u / 9) : 0;
  const plate = 0.42 + 0.12 * v2;
  return (
    <g>
      {/* dark top band + soft plate: nothing in the world competes with the title (giant's legs, crane, clouds) */}
      <rect x={-20} y={-20} width={1120} height={440 + 110 * v2} fill="url(#pdh-bandTitle)" />
      <ellipse cx={540} cy={200 + 50 * v2} rx={580} ry={150 + 60 * v2} fill="#000" opacity={plate} filter="url(#pdh-b40)" />
      <SLine s={T1A} x={540} y={TITLE_Y.a} fs={FS1} glow={0.5} />
      <SLine s={T1B} x={540} y={TITLE_Y.b} fs={FS1} glow={0.5} />
      {flash > 0.01 && (
        <g>
          <ellipse cx={540} cy={TITLE_Y.l2 - 28} rx={200 + 300 * (1 - flash)} ry={70 + 40 * (1 - flash)} fill={GOLD} opacity={0.75 * flash} filter="url(#pdh-b40)" />
          <rect x={540 - 520 * (1.2 - flash)} y={TITLE_Y.l2 - 32} width={1040 * (1.2 - flash)} height={6} rx={3} fill="#fff6dc" opacity={0.9 * flash} filter="url(#pdh-b3)" />
          <circle cx={540} cy={TITLE_Y.l2 - 28} r={40 + 320 * ease.out(1 - flash)} fill="none" stroke={GOLD} strokeWidth={8 * flash} opacity={flash} />
        </g>
      )}
      {v2 > 0.001 && (
        <g opacity={v2} transform={scaleAt(540, y2 - FS2 * 0.35, k2)}>
          <text x={540} y={y2} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={FS2} letterSpacing={2} fill={GOLD} filter="url(#pdh-b16)" opacity={pulse}>{T2}</text>
          <text x={540} y={y2} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={FS2} letterSpacing={2} fill={GOLD_TXT} stroke="#3a1a00" strokeWidth={6} paintOrder="stroke" strokeLinejoin="round">{T2}</text>
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- HEIGHT COUNTER
export const COUNTER_Y = { pre: 334, post: 438 };
/** the counter's baseline at t: under line 1 until 600, cuts under line 2 at 600 (hidden by the gold flash), slides back up 826..836 (after line 2 is gone) */
export const counterY = (t: number) => (t < DROP ? COUNTER_Y.pre : lerp(COUNTER_Y.post, COUNTER_Y.pre, sm(826, 836, t)));
/** "−1 M", "0 M", "+1,000 M" (real minus sign, thousands comma) */
export const fmtM = (m: number) => {
  const r = Math.round(m), a = Math.abs(r).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${r < 0 ? "−" : r > 0 ? "+" : ""}${a} M`;
};
// last frame (<= t) where the pre-drop reading changed, for a small bump
const lastChange = (t: number) => {
  for (let k = 0; k < 10; k++) { const f = t - k; if (f <= 0) break; if (heightM(plateDepth(f)) !== heightM(plateDepth(f - 1))) return f; }
  return -99;
};
/**
 * "HEIGHT −1 M" under the title. m = metres: before 600 pass heightM(plateDepth(t)); after 600 YOU's real height
 * (0 -> +1,000 M). Negative = red (deeper = stronger glow), positive = gold (grows while rolling 600..680), 0 = white.
 * Bumps each time the pre-drop reading changes; throbs on the silence heartbeats.
 */
export const Counter: React.FC<{ t: number; m: number }> = ({ t, m }) => {
  const r = Math.round(m);
  const neg = r < 0, pos = r > 0;
  const y = counterY(t), fs = 76;
  const ch = t < DROP ? lastChange(t) : -99;
  const bump = ch > 0 ? 0.16 * Math.exp(-(t - ch) / 3) : 0;
  const roll = pos ? 0.14 * sm(DROP, DROP + 8, t) * (1 - sm(672, 700, t)) : 0;
  const hb = heartK(t);
  const k = 1 + bump + roll + 0.07 * hb;
  const deep = neg ? clamp(-r / 10) : 0;
  const col = neg ? RED_TXT : pos ? GOLD_TXT : WHITE;
  const glowCol = neg ? RED : GOLD;
  const glow = neg ? 0.3 + 0.5 * deep + 0.3 * hb : pos ? 0.85 : 0;
  const label = <tspan fill={neg ? "#e9c9c4" : pos ? "#efe2bf" : "#cfcac2"} fontWeight={800} fontSize={46} letterSpacing={5}>HEIGHT  </tspan>;
  return (
    <g transform={scaleAt(540, y - fs * 0.36, k)}>
      <rect x={220} y={y - fs * 0.95} width={640} height={fs * 1.3} rx={fs * 0.65} fill="#000" opacity={0.6} filter="url(#pdh-b16)" />
      {glow > 0 && (
        <text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} filter="url(#pdh-b16)" opacity={glow}>
          <tspan fill="transparent" fontWeight={800} fontSize={46} letterSpacing={5}>HEIGHT  </tspan><tspan fill={glowCol}>{fmtM(r)}</tspan>
        </text>
      )}
      <text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={1} stroke="#000" strokeWidth={8} paintOrder="stroke" strokeLinejoin="round">
        {label}<tspan fill={col}>{fmtM(r)}</tspan>
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- bubbles
/** say = THEM (white, grey edge, one red keyword); think = YOU's thought (orange pill + dots);
 * defy = YOU spoken and defiant (bigger, thick orange edge + glow, keyword orange) */
export type Kind = "think" | "defy" | "say";
/** who speaks: big = the big THEM on the ledge; stack = a THEM on the stack; stomper = the THEM stomping the hand;
 * you = YOU; pit = a THEM at the bottom of the pit */
export type Speaker = "big" | "stack" | "stomper" | "you" | "pit";
export type Line = { a: number; b: number; s: string; kind: Kind; who: Speaker; fs?: number; rowDelay?: number[] };
/** chant pulses (each "STAY DOWN!" hit; row 2 pops at the 2nd) */
export const CHANT_BEATS = [505, 515, 525, 535];
/** every bubble line with its window (frames). Same-speaker windows never overlap. */
export const LINES = {
  stayDown: { a: B.stayDown[0], b: B.stayDown[1], s: "STAY {r:DOWN}.", kind: "say", who: "big", fs: 70 } as Line,
  notYet: { a: B.notYet[0], b: B.notYet[1], s: "NOT YET.", kind: "think", who: "you", fs: 80 } as Line,
  // declutter: HA HA. clears as QUIT ALREADY. (256) arrives; JUMP! JUMP! clears as IS THAT ALL? (330) arrives
  haha: { a: B.haha[0], b: 260, s: "HA HA.", kind: "say", who: "big", fs: 72 } as Line,
  quit: { a: 256, b: 292, s: "{r:QUIT} ALREADY.", kind: "say", who: "stack", fs: 64 } as Line,
  jumpJump: { a: B.jumpJump[0], b: 331, s: "JUMP! {r:JUMP!}", kind: "say", who: "stack", fs: 68 } as Line,
  isThatAll: { a: B.isThatAll[0], b: B.isThatAll[1], s: "IS THAT|{o:ALL}?", kind: "defy", who: "you", fs: 76 } as Line,
  // declutter: ends as the stomp lands (392) so the hand stomp + NOT SO FAST. play alone
  askedForIt: { a: B.askedForIt[0], b: 392, s: "YOU ASKED FOR {r:IT}.", kind: "say", who: "big", fs: 66 } as Line,
  // declutter: gone by 420, before THEM hops off (428-442) and GIVE UP. is lowered (440-500)
  notSoFast: { a: B.notSoFast[0], b: 420, s: "NOT SO|{r:FAST}.", kind: "say", who: "stomper", fs: 68 } as Line,
  chant: { a: B.chant[0], b: B.chant[1], s: "STAY DOWN!|STAY {r:DOWN}!", kind: "say", who: "big", fs: 70, rowDelay: [0, CHANT_BEATS[1] - B.chant[0]] } as Line,
  how: { a: B.how[0], b: B.how[1], s: "{r:HOW?}", kind: "say", who: "pit", fs: 76 } as Line,
};
const ALL_LINES: Line[] = Object.values(LINES).sort((p, q) => p.a - q.a);

/** placement of a bubble relative to its speaker's head (screen px).
 * dx: shift sideways; lift: box bottom this far above the head (negative = box under the head, tail goes up);
 * minY / maxY: keep-in band; gap: how far short of the head the tail stops */
export type Place = { dx?: number; lift?: number; minY?: number; maxY?: number; gap?: number };
const dims = (l: Line) => {
  const fs = l.fs ?? 56, rows = l.s.split("|");
  const pad = l.kind === "say" ? 38 : 36;
  const w = Math.max(...rows.map((r) => gw(plain(r), fs, 2))) + pad * 2;
  const h = fs * (1.62 + 1.14 * (rows.length - 1));
  return { fs, rows, w, h };
};
type BoxC = { cx: number; cy: number; w: number; h: number };
const reg = (b: BoxC): Region => ({ x0: b.cx - b.w / 2, y0: b.cy - b.h / 2, x1: b.cx + b.w / 2, y1: b.cy + b.h / 2 });
/** the bubble box for a line at a head, before any overlap resolution */
export const bubbleBox = (l: Line, head: V, p: Place = {}) => {
  const { dx = 0, lift = 150, minY = BUBBLE_MIN_Y, maxY = BUBBLE_MAX_Y } = p;
  const { w, h } = dims(l);
  const cx = clamp(head[0] + dx, 24 + w / 2, 1056 - w / 2);
  const want = lift >= 0 ? head[1] - lift - h / 2 : head[1] - lift + h / 2;
  const cy = clamp(want, minY + h / 2, maxY - h / 2);
  const box = { cx, cy, w, h };
  return { ...box, region: reg(box) };
};

const BubbleView: React.FC<{ l: Line; t: number; head: V; box: BoxC; gap?: number }> = ({ l, t, head, box, gap = 60 }) => {
  if (t < l.a || t > l.b) return null;
  const { fs, rows } = dims(l);
  const { cx, cy, w, h } = box;
  const think = l.kind === "think", defy = l.kind === "defy", you = l.kind !== "say";
  const [hx, hy] = head;
  const below = cy > hy; // box under the head: tail goes up
  const op = sm(l.a, l.a + 3, t) * (1 - sm(l.b - 5, l.b, t));
  const pop = ease.back(clamp((t - l.a) / 6));
  const beat = l === LINES.chant ? CHANT_BEATS.reduce((k, f) => (t >= f ? Math.max(k, Math.exp(-(t - f) / 3.5)) : k), 0) : 0;
  const tipY = below ? hy + gap : hy - gap;
  const tip: V = [hx, tipY];
  const baseY = below ? cy - h / 2 + 2 : cy + h / 2 - 2;
  const bx = clamp(lerp(cx, hx, 0.6), cx - w / 2 + 36, cx + w / 2 - 36);
  const edge = defy ? ORANGE : you ? "rgba(255,138,42,0.75)" : `rgba(255,255,255,${(0.42 + 0.4 * beat).toFixed(3)})`;
  const ew = defy ? 5 : 3;
  const pv: V = think ? [cx, cy] : [bx, baseY]; // scale pivots at the tail end nearest the speaker
  const k = pop * (1 + 0.09 * beat);
  const ring = defy ? clamp((t - l.a) / 12) : 1;
  return (
    <g opacity={op} transform={scaleAt(pv[0], pv[1], k)}>
      <rect x={cx - w / 2 - 14} y={cy - h / 2 - 8} width={w + 28} height={h + 24} rx={Math.min(h / 2, 40)} fill="#000" opacity={0.7} filter="url(#pdh-b16)" />
      {defy && <rect x={cx - w / 2 - 6} y={cy - h / 2 - 6} width={w + 12} height={h + 12} rx={26} fill={ORANGE} opacity={0.32 + 0.4 * (1 - ring)} filter="url(#pdh-b16)" />}
      {defy && ring < 1 && <rect x={cx - w / 2 - 40 * ring} y={cy - h / 2 - 40 * ring} width={w + 80 * ring} height={h + 80 * ring} rx={26 + 30 * ring} fill="none" stroke={ORANGE} strokeWidth={6 * (1 - ring)} opacity={1 - ring} />}
      {think ? (
        <g>
          {[0.34, 0.6, 0.82].map((q, i) => {
            const p: V = [lerp(cx, hx, q), lerp(below ? cy - h / 2 : cy + h / 2, tipY, q)];
            return <circle key={i} cx={p[0]} cy={p[1]} r={[15, 10, 6][i]} fill={BOX} fillOpacity={BOX_OP} stroke={edge} strokeWidth={ew} />;
          })}
          <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={h / 2} fill={BOX} fillOpacity={BOX_OP} stroke={edge} strokeWidth={ew} />
        </g>
      ) : (
        <g>
          <path d={`M${bx - 18} ${baseY} L${tip[0]} ${tip[1]} L${bx + 18} ${baseY} Z`} fill={BOX} fillOpacity={BOX_OP} stroke={edge} strokeWidth={ew} strokeLinejoin="round" />
          <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={22} fill={BOX} fillOpacity={BOX_OP} stroke={edge} strokeWidth={ew} />
          <path d={`M${bx - 16} ${baseY + (below ? 4 : -4)} L${lerp(bx, tip[0], 0.2)} ${lerp(baseY, tip[1], 0.2)} L${bx + 16} ${baseY + (below ? 4 : -4)} Z`} fill={BOX} fillOpacity={BOX_OP} />
        </g>
      )}
      {rows.map((row, i) => {
        const d = l.rowDelay?.[i] ?? 0;
        if (t < l.a + d) return null;
        const rp = d > 0 ? ease.back(clamp((t - l.a - d) / 6)) : 1;
        const ty = cy - ((rows.length - 1) * fs * 1.14) / 2 + i * fs * 1.14 + fs * 0.35;
        const ps = parts(row), keyed = parts(l.s).some((q) => q.c); // keyed per line, so a 2-row line keeps one colour scheme
        const body = ps.map((q, j) => <tspan key={j} fill={q.c || (you && !keyed ? YOU_TXT : WHITE)}>{q.w}</tspan>);
        // YOU: orange glow (only on the keyword if there is one); THEM: a red glow on the keyword that throbs on the chant
        const glowBody = ps.map((q, j) => <tspan key={j} fill={keyed ? q.c || "transparent" : you ? ORANGE : "transparent"}>{q.w}</tspan>);
        const gOp = you ? (keyed ? 0.95 : 0.75) : keyed ? 0.35 + 0.55 * beat : 0;
        return (
          <g key={i} transform={rp < 1 ? scaleAt(cx, ty - fs * 0.35, rp) : undefined}>
            {gOp > 0 && <text x={cx} y={ty} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={2} filter="url(#pdh-b6)" opacity={gOp}>{glowBody}</text>}
            <text x={cx} y={ty} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={2} stroke="#000" strokeWidth={defy ? 7 : 6} paintOrder="stroke" strokeLinejoin="round">{body}</text>
          </g>
        );
      })}
    </g>
  );
};

/** one bubble line at a head, no overlap resolution. Renders only inside l.a..l.b. */
export const Bubble: React.FC<{ l: Line; t: number; head: V } & Place> = ({ l, t, head, ...p }) => {
  if (t < l.a || t > l.b) return null;
  const b = bubbleBox(l, head, p);
  return <BubbleView l={l} t={t} head={head} box={b} gap={p.gap ?? (l.who === "pit" ? 26 : 60)} />;
};

export type Heads = Partial<Record<Speaker, V>>;
export type Places = Partial<Record<Speaker, Place>>;
const hitR = (p: Region, q: Region, m: number) => p.x0 < q.x1 + m && p.x1 > q.x0 - m && p.y0 < q.y1 + m && p.y1 > q.y0 - m;
/**
 * Resolved boxes of every line at t. Lines are placed in start order; a line whose window overlaps an earlier line's
 * window (any speaker) is pushed up, or down if up leaves the band, until it clears that line's box and every `avoid`
 * region. Earlier lines whose window overlaps count even after they fade, so a bubble never jumps mid-life.
 * Lines whose speaker has no head are skipped.
 */
export const resolveBubbles = (t: number, heads: Heads, place: Places = {}, avoid: Region[] = []) => {
  const done: { l: Line; head: V; box: BoxC; region: Region }[] = [];
  for (const l of ALL_LINES) {
    const head = heads[l.who];
    if (!head) continue;
    const p = place[l.who] ?? {};
    const minY = p.minY ?? BUBBLE_MIN_Y, maxY = p.maxY ?? BUBBLE_MAX_Y, m = 18;
    const b0 = bubbleBox(l, head, p);
    const box: BoxC = { cx: b0.cx, cy: b0.cy, w: b0.w, h: b0.h };
    const blockers = [...avoid, ...done.filter((d) => d.l.b > l.a && d.l.a < l.b).map((d) => d.region)];
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const q of blockers) {
        if (!hitR(reg(box), q, m)) continue;
        const up = q.y0 - m - box.h / 2, dn = q.y1 + m + box.h / 2;
        box.cy = up - box.h / 2 >= minY ? up : Math.min(dn, maxY - box.h / 2);
        moved = true;
      }
      if (!moved) break;
    }
    done.push({ l, head, box, region: reg(box) });
  }
  return done;
};
/**
 * Every bubble of the film. heads: screen head positions of whoever is on screen (pass only the speakers you have;
 * the integrator passes the real ones). place: per-speaker Place. avoid: regions to keep clear (e.g. the LAUNCH screen).
 *   big:     STAY DOWN. 4-42 · HA HA. 244-260 · YOU ASKED FOR IT. 372-392 · STAY DOWN! STAY DOWN! 505-547 (pulses CHANT_BEATS)
 *   stack:   QUIT ALREADY. 256-292 · JUMP! JUMP! 300-331
 *   stomper: NOT SO FAST. 392-420
 *   you:     NOT YET. (thought) 150-192 · IS THAT ALL? (defiant, spoken) 330-372
 *   pit:     HOW? 700-752 (tail stops 26 px from the head)
 */
export const Bubbles: React.FC<{ t: number; heads: Heads; place?: Places; avoid?: Region[] }> = ({ t, heads, place = {}, avoid = [] }) => (
  <g>
    {resolveBubbles(t, heads, place, avoid).map(({ l, head, box }) =>
      t >= l.a && t <= l.b ? <BubbleView key={l.s} l={l} t={t} head={head} box={box} gap={place[l.who]?.gap ?? (l.who === "pit" ? 26 : 60)} /> : null,
    )}
  </g>
);
/** regions of the bubbles visible at t (for the world/integrator to keep clear) */
export const bubbleRegions = (t: number, heads: Heads, place: Places = {}, avoid: Region[] = []) =>
  resolveBubbles(t, heads, place, avoid).filter(({ l }) => t >= l.a && t <= l.b).map((d) => d.region);

// ---------------------------------------------------------------- closing caption (760..812)
export const CAPTION_Y = 700;
/** "THEY LOADED" / "THE SPRING." (SPRING gold) centred around y; scale-in, row 2 8 f later with a gold glow */
export const Caption: React.FC<{ t: number; y?: number }> = ({ t, y = CAPTION_Y }) => {
  const [a, b] = B.caption;
  if (t < a || t > b) return null;
  const p1 = ease.out(clamp((t - a) / 14)), p2 = ease.back(clamp((t - a - 8) / 10));
  const out = 1 - sm(b - 8, b, t);
  const g = t >= a + 8 ? Math.exp(-(t - a - 8) / 10) : 0;
  const f1 = Math.floor(fit("THEY LOADED", 112, 960, 3)), f2 = Math.floor(fit("THE SPRING.", 124, 980, 3));
  const ln = (s: string, yy: number, p: number, fs: number, gold: boolean) => (
    <g opacity={clamp(p * 1.4) * out} transform={scaleAt(540, yy - fs * 0.35, lerp(0.86, 1, p))}>
      <SLine s={s} x={540} y={yy} fs={fs} ls={3} glow={gold ? 0.85 + 0.15 * g : 0.35} glowKeyOnly={gold} glowF={gold ? "pdh-b16" : "pdh-b6"} sw={7} />
    </g>
  );
  return (
    <g>
      <ellipse cx={540} cy={y + 40} rx={620} ry={210} fill="#000" opacity={0.72 * clamp(p1 * 1.4) * out} filter="url(#pdh-b40)" />
      {g > 0.01 && <ellipse cx={540} cy={y + 60} rx={260 + 120 * (1 - g)} ry={70} fill={GOLD} opacity={0.45 * g * out} filter="url(#pdh-b40)" />}
      {ln("THEY LOADED", y - 30, p1, f1, false)}
      {t >= a + 8 && ln("THE {g:SPRING}.", y + 30 + f2 * 0.9, p2, f2, true)}
    </g>
  );
};

// ---------------------------------------------------------------- full-frame pulses
/** red edge vignette: hits at `at` (default the GIVE UP. landing, 500), decays by ~44 f */
export const PressureFlash: React.FC<{ t: number; at?: number; strength?: number }> = ({ t, at = B.giveUpLands, strength = 0.62 }) => {
  const u = t - at;
  if (u < 0 || u > 44) return null;
  const k = strength * sm(0, 2, u) * Math.exp(-u / 12);
  return <rect x={0} y={0} width={1080} height={1920} fill="url(#pdh-vigR)" opacity={k} />;
};
/** heartbeat frames inside the silence 549..600 (lub at each, dub 6 f later) */
export const HEARTBEATS = [552, 570, 588];
const heartK = (t: number) => {
  if (t < B.silence[0] || t >= DROP) return 0;
  let k = 0;
  for (const h of HEARTBEATS) {
    if (t >= h) k = Math.max(k, Math.exp(-(t - h) / 3));
    if (t >= h + 6) k = Math.max(k, 0.65 * Math.exp(-(t - h - 6) / 3));
  }
  return k;
};
/** 549..600: dark edges closing in + dark-red throb on every heartbeat */
export const Heartbeat: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = B.silence;
  if (t < a || t >= b) return null;
  const dark = sm(a, a + 12, t) * (1 - sm(b - 2, b, t));
  const hb = heartK(t);
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#pdh-vigK)" opacity={0.75 * dark} />
      <rect x={0} y={0} width={1080} height={1920} fill="url(#pdh-vigH)" opacity={0.6 * hb * dark} />
    </g>
  );
};

// ---------------------------------------------------------------- thumbnail text (1080x1920)
/**
 * Two blocks: top "PUSHED" / "DOWN" (red) / "−10 M" (red), bottom "LAUNCHED" (gold) / "+1,000 M" (gold).
 * which picks one; topY / bottomY move the first baseline of each block; band draws a dark gradient behind each block.
 */
export const ThumbText: React.FC<{ which?: "both" | "top" | "bottom"; topY?: number; bottomY?: number; band?: boolean }> = ({ which = "both", topY = 200, bottomY = 1500, band = true }) => {
  const MW = 980;
  const big = (s: string, y: number, fs: number, fill = WHITE, glowFill?: string) => <SLine s={s} x={540} y={y} fs={fs} ls={2} fill={fill} glow={0.6} glowFill={glowFill} glowF="pdh-b16" sw={14} />;
  const num = (s: string, y: number, fs: number, core: string, glowC: string) => (
    <g>
      <text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} fill={glowC} filter="url(#pdh-b16)" opacity={0.75}>{s}</text>
      <text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} fill={core} stroke="#000" strokeWidth={14} paintOrder="stroke" strokeLinejoin="round">{s}</text>
    </g>
  );
  const f1 = Math.floor(fit("PUSHED", 170, MW, 2)), f2 = Math.floor(fit("DOWN", 210, MW, 2)), f3 = Math.floor(fit("LAUNCHED", 160, MW, 2));
  const y2 = topY + f2 * 0.95, y3 = y2 + 185;
  return (
    <g>
      {which !== "bottom" && (
        <g>
          {band && <rect x={0} y={0} width={1080} height={y3 + 110} fill="url(#pdh-bandT)" />}
          {big("PUSHED", topY, f1)}
          {big("{r:DOWN}", y2, f2, WHITE, RED)}
          {num("−10 M", y3, 170, RED_TXT, RED)}
        </g>
      )}
      {which !== "top" && (
        <g>
          {band && <rect x={0} y={bottomY - f3 - 110} width={1080} height={1920 - (bottomY - f3 - 110)} fill="url(#pdh-bandB)" />}
          {big("LAUNCHED", bottomY, f3, GOLD_TXT, GOLD)}
          {num("+1,000 M", bottomY + 200, 180, GOLD_TXT, GOLD)}
        </g>
      )}
    </g>
  );
};

/** frames where text pops (for SFX) */
export const TEXT_POPS = {
  title1: 0, stayDown: LINES.stayDown.a, notYet: LINES.notYet.a, haha: LINES.haha.a, quit: LINES.quit.a, jumpJump: LINES.jumpJump.a,
  isThatAll: LINES.isThatAll.a, askedForIt: LINES.askedForIt.a, notSoFast: LINES.notSoFast.a, chant: CHANT_BEATS,
  pressureFlash: B.giveUpLands, heartbeats: HEARTBEATS, title2: DROP, how: LINES.how.a, caption: [B.caption[0], B.caption[0] + 8], title2Out: 818,
  counterBumps: "each frame heightM(plateDepth(t)) changes before 600 (3, ~62, ~137, ~212, ~242, ~300, ~502)",
};
