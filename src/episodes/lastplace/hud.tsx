// LAST PLACE + NEVER QUIT = ?  The screen-space TEXT / HUD layer (1080x1920 user units, pure functions of t).
// Title (flips to "= LEGEND" at the drop, back to "= ?" by 836 for the loop), the metres counter, SNAP + cracks,
// YOU's thoughts / spoken line, the rival's and the official's speech bubbles, the crowd's rising LOL bits, the fans'
// LEGEND! / NEVER QUIT! shouts, the closing caption, a red injury vignette, the 1 M heartbeat, and the thumbnail text.
// Everything here is an SVG <g>. Put <HudDefs/> inside the <defs> of the same <svg> (or wrap the layer in <HudSvg>).
// Markup in line strings: {r:WORD} red, {g:WORD} gold, {o:WORD} orange.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { springF } from "../../kit/motion";
import { B, DROP, GOLD, GREY, ORANGE, RED, SANS, SERIF, WHITE, metersToGo, sm } from "./tl";

const LAST_C = "#d6d3cd"; // "LAST PLACE": grey-white
const YOU_TXT = "#ffb066"; // YOU's words: light orange core over an ORANGE glow (stopyou style)
const GOLD_TXT = "#fff1c4";
const BOX = "#0b0b10"; // bubble backdrop

// ---------------------------------------------------------------- defs + wrapper
export const HudDefs: React.FC = () => (
  <>
    <filter id="lph-b3" filterUnits="userSpaceOnUse" x={-400} y={-400} width={1880} height={2720}><feGaussianBlur stdDeviation={3} /></filter>
    <filter id="lph-b6" filterUnits="userSpaceOnUse" x={-400} y={-400} width={1880} height={2720}><feGaussianBlur stdDeviation={6} /></filter>
    <filter id="lph-b16" filterUnits="userSpaceOnUse" x={-400} y={-400} width={1880} height={2720}><feGaussianBlur stdDeviation={16} /></filter>
    <filter id="lph-b40" filterUnits="userSpaceOnUse" x={-400} y={-400} width={1880} height={2720}><feGaussianBlur stdDeviation={40} /></filter>
    <radialGradient id="lph-vigR" cx="50%" cy="50%" r="72%">
      <stop offset="55%" stopColor={RED} stopOpacity={0} />
      <stop offset="100%" stopColor={RED} stopOpacity={0.85} />
    </radialGradient>
    <radialGradient id="lph-vigK" cx="50%" cy="60%" r="70%">
      <stop offset="40%" stopColor="#000" stopOpacity={0} />
      <stop offset="100%" stopColor="#000" stopOpacity={0.9} />
    </radialGradient>
    <radialGradient id="lph-vigH" cx="50%" cy="60%" r="70%">
      <stop offset="50%" stopColor="#7a0c08" stopOpacity={0} />
      <stop offset="100%" stopColor="#7a0c08" stopOpacity={0.7} />
    </radialGradient>
    <linearGradient id="lph-bandT" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#000" stopOpacity={0.85} />
      <stop offset="70%" stopColor="#000" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#000" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="lph-bandB" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stopColor="#000" stopOpacity={0.85} />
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
const KEY: Record<string, string> = { r: RED, g: GOLD, o: ORANGE };
const parts = (s: string) => s.split(/(\{[rgo]:[^}]+\})/).filter(Boolean).map((q) => (q.startsWith("{") ? { w: q.slice(3, -1), c: KEY[q[1]] } : { w: q, c: "" }));
const plain = (s: string) => parts(s).map((p) => p.w).join("");
// approximate Georgia Bold advance widths (em), caps only
const GW: Record<string, number> = {
  A: 0.76, B: 0.75, C: 0.71, D: 0.81, E: 0.72, F: 0.66, G: 0.79, H: 0.9, I: 0.44, J: 0.58, K: 0.8, L: 0.68, M: 1.0, N: 0.84, O: 0.81,
  P: 0.7, Q: 0.81, R: 0.79, S: 0.64, T: 0.69, U: 0.83, V: 0.76, W: 1.1, X: 0.78, Y: 0.72, Z: 0.66, " ": 0.25, ".": 0.31, ",": 0.31,
  "?": 0.56, "!": 0.37, "+": 0.66, "=": 0.66, "'": 0.27, "#": 0.72,
};
/** text width in px for Georgia Bold caps at fs with letterSpacing ls */
export const gw = (s: string, fs: number, ls = 0) => [...s].reduce((w, c) => w + 1.07 * fs * (GW[c] ?? (c >= "0" && c <= "9" ? 0.7 : 0.74)) + ls, 0); // 1.07: measured on render
const fit = (s: string, max: number, maxW: number, ls = 0) => Math.min(max, (maxW - ls * s.length) / gw(s, 1));

/** a serif line: optional blurred glow copy + the stroked copy (power/stopyou title style) */
const SLine: React.FC<{ s: string; x: number; y: number; fs: number; fill?: string; ls?: number; glow?: number; glowFill?: string; glowF?: string; sw?: number; stroke?: string; op?: number }> = ({
  s, x, y, fs, fill = WHITE, ls = 2, glow = 0.5, glowFill, glowF = "lph-b6", sw = 6, stroke = "#000", op = 1,
}) => {
  const ps = parts(s);
  const spans = (gl: boolean) => ps.map((q, i) => <tspan key={i} fill={gl && glowFill ? glowFill : q.c || fill}>{q.w}</tspan>);
  return (
    <g opacity={op}>
      {glow > 0 && <text x={x} y={y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={ls} filter={`url(#${glowF})`} opacity={glow}>{spans(true)}</text>}
      <text x={x} y={y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={ls} stroke={stroke} strokeWidth={sw} paintOrder="stroke" strokeLinejoin="round">{spans(false)}</text>
    </g>
  );
};

// ---------------------------------------------------------------- TITLE (top band y 110..300)
export const TITLE_Y = { l1: 176, l2: 304 };
/** "LAST PLACE + NEVER QUIT" / "= ?"  ->  at 600 the "?" flips (gold flash) into "= LEGEND" (gold), back to "= ?" by 836 */
export const Title: React.FC<{ t: number }> = ({ t }) => {
  const fs1 = 64;
  // line 1 with LAST PLACE grey-white
  const line1 = (
    <>
      <tspan fill={LAST_C}>LAST PLACE</tspan>
      <tspan fill={WHITE}> + </tspan>
      <tspan fill={ORANGE}>NEVER QUIT</tspan>
    </>
  );
  const flipT = t - DROP;
  const flipping = flipT >= 0 && flipT < 8;
  const sy = flipping ? Math.abs(Math.cos((flipT / 8) * Math.PI)) : 1;
  const legendOn = t >= DROP + 4 && t < 836;
  const back = t >= 818 ? 1 - sm(818, 828, t) : 1; // LEGEND fades out
  const qBack = t >= 818 ? sm(826, 836, t) : 1; // "= ?" fades back in
  const qShow = !legendOn || t >= 826;
  const pulse = 1 + 0.035 * Math.sin((2 * Math.PI * t) / 30); // period 30 divides 840: seamless loop
  const pop = legendOn ? lerp(1.12, 1, ease.out(clamp((t - DROP - 4) / 10))) : 1;
  const flash = flipT >= 0 && flipT < 40 ? Math.exp(-flipT / 9) : 0;
  const goldL1 = t >= DROP && t < 836 ? (t < 818 ? sm(DROP, DROP + 6, t) : 1 - sm(818, 828, t)) * 0.45 : 0;
  const y2 = TITLE_Y.l2;
  return (
    <g>
      {/* soft dark plate so the title reads over flares and the crowd */}
      <ellipse cx={540} cy={250} rx={560} ry={160} fill="#000" opacity={0.42} filter="url(#lph-b40)" />
      <text x={540} y={TITLE_Y.l1} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs1} letterSpacing={2} filter="url(#lph-b6)" opacity={0.5}>{line1}</text>
      {goldL1 > 0.01 && <text x={540} y={TITLE_Y.l1} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs1} letterSpacing={2} fill={GOLD} filter="url(#lph-b16)" opacity={goldL1}>LAST PLACE + NEVER QUIT</text>}
      <text x={540} y={TITLE_Y.l1} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs1} letterSpacing={2} stroke="#000" strokeWidth={6} paintOrder="stroke">{line1}</text>
      {/* gold flash on the flip */}
      {flash > 0.01 && (
        <g>
          <ellipse cx={540} cy={y2 - 30} rx={180 + 260 * (1 - flash)} ry={70 + 40 * (1 - flash)} fill={GOLD} opacity={0.7 * flash} filter="url(#lph-b40)" />
          <rect x={540 - 520 * (1.2 - flash)} y={y2 - 34} width={1040 * (1.2 - flash)} height={6} rx={3} fill="#fff6dc" opacity={0.9 * flash} filter="url(#lph-b3)" />
          <circle cx={540} cy={y2 - 30} r={40 + 300 * ease.out(1 - flash)} fill="none" stroke={GOLD} strokeWidth={8 * flash} opacity={flash} />
        </g>
      )}
      {/* line 2 */}
      {qShow && (
        <g opacity={t >= 818 && t < 836 ? qBack : 1} transform={`translate(540 ${y2 - 30}) scale(${pulse.toFixed(4)} ${(sy * pulse).toFixed(4)}) translate(-540 ${-(y2 - 30)})`}>
          <SLine s="= ?" x={540} y={y2} fs={92} ls={4} glow={0.45} />
        </g>
      )}
      {legendOn && (
        <g opacity={back} transform={`translate(540 ${y2 - 30}) scale(${(pop * (t >= 818 ? lerp(1, 0.85, 1 - back) : 1)).toFixed(4)} ${(sy * pop).toFixed(4)}) translate(-540 ${-(y2 - 30)})`}>
          <text x={540} y={y2 + 8} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={104} letterSpacing={6} fill={GOLD} filter="url(#lph-b16)" opacity={0.95}>= LEGEND</text>
          <text x={540} y={y2 + 8} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={104} letterSpacing={6} fill={GOLD_TXT} stroke="#3a1a00" strokeWidth={5} paintOrder="stroke">= LEGEND</text>
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- COUNTER (y 340..480)
export const COUNTER_Y = 396;
/** "300 M TO GO" from metersToGo(x); 40..600. Under 10 red + growing; "1 M" big 549..600 with a heartbeat pulse */
export const Counter: React.FC<{ t: number; x: number }> = ({ t, x }) => {
  if (t < 40 || t >= 606) return null;
  const op = sm(40, 47, t) * (1 - sm(600, 606, t));
  const m = t >= B.lastMeter[0] ? 1 : Math.min(300, metersToGo(x));
  const red = m < 10;
  const grow = red ? lerp(1.08, 1.28, clamp((9 - m) / 7)) : 1;
  const big = t >= B.lastMeter[0] ? springF(t, B.lastMeter[0], 0.5, 2.6) : 0;
  const hb = heartK(t);
  const k = lerp(grow, 1.75, big) * (1 + 0.07 * hb);
  // lining digits (Georgia's are old-style), so the counter is set in the sans; it grows downward from its cap top
  const y = COUNTER_Y, py = y - 44;
  const col = red ? RED : WHITE;
  return (
    <g opacity={op} transform={`translate(540 ${py}) scale(${k.toFixed(4)}) translate(-540 ${-py})`}>
      {red && <text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={60} filter="url(#lph-b16)" opacity={0.55 + 0.35 * hb}><tspan fill={RED}>{m} M</tspan><tspan fill="transparent" fontWeight={800} fontSize={36} letterSpacing={4}>  TO GO</tspan></text>}
      <text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={60} letterSpacing={1} stroke="#000" strokeWidth={6} paintOrder="stroke" strokeLinejoin="round">
        <tspan fill={col}>{m} M</tspan>
        <tspan fill={red ? "#ecc8c4" : "#cfcac2"} fontWeight={800} fontSize={36} letterSpacing={4}>  TO GO</tspan>
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- SNAP (6..40) beside the knee
export const Snap: React.FC<{ t: number; knee: V; side?: 1 | -1 }> = ({ t, knee, side = 1 }) => {
  if (t < B.snap || t > 40) return null;
  const u = t - B.snap;
  const op = 1 - sm(32, 40, t);
  const pop = ease.back(clamp(u / 6));
  const draw = ease.out(clamp(u / 5));
  const flash = Math.exp(-u / 4);
  const [kx, ky] = knee;
  // jagged crack strokes radiating from the knee
  const cracks = Array.from({ length: 6 }, (_, i) => {
    const a0 = -Math.PI / 2 + (i - 2.5) * 0.62 + (hash(i * 4.7) - 0.5) * 0.3;
    const L = 70 + 70 * hash(i * 2.3);
    const n = 4;
    let d = `M${kx.toFixed(1)} ${ky.toFixed(1)}`;
    for (let j = 1; j <= n; j++) {
      const r = (L * j) / n, ang = a0 + (hash(i * 9.1 + j) - 0.5) * 0.7;
      if (j / n <= draw + 0.01) d += ` L${(kx + Math.cos(ang) * r).toFixed(1)} ${(ky + Math.sin(ang) * r).toFixed(1)}`;
    }
    return d;
  });
  const tx = kx + side * 215, ty = ky - 105;
  return (
    <g opacity={op}>
      <circle cx={kx} cy={ky} r={60 + 50 * (1 - flash)} fill={RED} opacity={0.75 * flash} filter="url(#lph-b16)" />
      <circle cx={kx} cy={ky} r={18} fill="#fff1ea" opacity={0.9 * flash} filter="url(#lph-b3)" />
      <g filter="url(#lph-b6)" opacity={0.8}>{cracks.map((d, i) => <path key={`cg${i}`} d={d} stroke={RED} strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}</g>
      {cracks.map((d, i) => <path key={`c${i}`} d={d} stroke="#ff8a7e" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
      <g transform={`translate(${tx} ${ty}) rotate(${-8 * side}) scale(${pop.toFixed(3)})`}>
        <text x={0} y={0} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={86} letterSpacing={4} fill={RED} filter="url(#lph-b16)" opacity={0.85}>SNAP</text>
        <text x={0} y={0} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={86} letterSpacing={4} fill="#ff4a3e" stroke="#000" strokeWidth={6} paintOrder="stroke" strokeLinejoin="round">SNAP</text>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- bubbles
export type Kind = "think" | "youSay" | "say";
export type Line = { a: number; b: number; s: string; kind: Kind; fs?: number; dim?: number };
/** every bubble line of the film with its window (frames). YOU = think/youSay, others = say */
export const LINES = {
  getUp: { a: 90, b: 140, s: "GET UP.", kind: "think", fs: 58 } as Line,
  notYet: { a: 380, b: 420, s: "NOT YET.", kind: "youSay", fs: 64 } as Line,
  oneMore1: { a: 452, b: 492, s: "KEEP GOING.", kind: "think", fs: 54 } as Line,
  oneMore2: { a: 500, b: 545, s: "I HAVE TO {o:FINISH}.", kind: "youSay", fs: 52 } as Line,
  rival: { a: B.winnerMock[0], b: B.winnerMock[1], s: "HA HA. {r:GIVE UP.}", kind: "say", fs: 56 } as Line,
  official: { a: 318, b: 375, s: "IT'S {r:OVER}, SON.", kind: "say", fs: 56 } as Line,
};
const opPop = (l: Line, t: number) => ({ op: sm(l.a, l.a + 3, t) * (1 - sm(l.b - 5, l.b, t)), pop: ease.back(clamp((t - l.a) / 6)) });

/** the bubble box (centre + size, screen px) for a line at a head; also handy as an `avoid` box for CrowdLol */
export const bubbleBox = (l: Line, head: V, dx = 0, lift = 150, minY = 480) => {
  const fs = l.fs ?? 56, w = gw(plain(l.s), fs, 2) + (l.kind === "think" ? 44 : 38) * 2, h = fs * 1.62;
  const cx = clamp(head[0] + dx, 24 + w / 2, 1056 - w / 2), cy = Math.max(minY + h / 2, head[1] - lift - h / 2);
  return { cx, cy, w, h, region: { x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 } as Region };
};
/**
 * One bubble anchored to a head (screen px). The box sits `lift` px above the head, shifted by dx, kept inside
 * x 24..1056 and y >= minY. "say"/"youSay": rounded box + tail to the head. "think": pill + three dots to the head.
 */
export const Bubble: React.FC<{ l: Line; t: number; head: V; dx?: number; lift?: number; minY?: number }> = ({ l, t, head, dx = 0, lift = 150, minY = 480 }) => {
  if (t < l.a || t > l.b) return null;
  const fs = l.fs ?? 56, pl = plain(l.s), ls = 2;
  const think = l.kind === "think", you = l.kind !== "say";
  const { cx, cy, w, h } = bubbleBox(l, head, dx, lift, minY);
  const hx = head[0], hy = head[1];
  const below = cy > hy; // pushed under the head by minY: tail goes up
  const { op, pop } = opPop(l, t);
  const dim = l.dim ?? 1;
  // tail tip stops short of the head
  const tipY = below ? hy + 50 : hy - 60;
  const tip: V = [hx, tipY];
  const baseY = below ? cy - h / 2 + 2 : cy + h / 2 - 2;
  const bx = clamp(lerp(cx, hx, 0.6), cx - w / 2 + 36, cx + w / 2 - 36);
  const edge = you ? "rgba(255,138,42,0.55)" : "rgba(255,255,255,0.28)";
  // the scale pivots at the tail end nearest the speaker
  const pv: V = think ? [cx, cy] : [bx, baseY];
  // a YOU line with an {o:...} keyword: the rest goes white so the orange keyword (and only it) glows
  const ps = parts(l.s), keyed = you && ps.some((q) => q.c);
  const body = ps.map((q, i) => <tspan key={i} fill={q.c || (you && !keyed ? YOU_TXT : WHITE)}>{q.w}</tspan>);
  const glowBody = keyed ? ps.map((q, i) => <tspan key={i} fill={q.c || "transparent"}>{q.w}</tspan>) : pl;
  const ty = cy + fs * 0.35;
  return (
    <g opacity={op * dim} transform={`translate(${pv[0].toFixed(1)} ${pv[1].toFixed(1)}) scale(${pop.toFixed(3)}) translate(${(-pv[0]).toFixed(1)} ${(-pv[1]).toFixed(1)})`}>
      <rect x={cx - w / 2 - 10} y={cy - h / 2 - 6} width={w + 20} height={h + 20} rx={h / 2} fill="#000" opacity={0.55} filter="url(#lph-b16)" />
      {think ? (
        <g>
          {[0.34, 0.6, 0.82].map((k, i) => {
            const p: V = [lerp(cx, hx, k), lerp(below ? cy - h / 2 : cy + h / 2, tipY, k)];
            return <circle key={i} cx={p[0]} cy={p[1]} r={[15, 10, 6][i]} fill={BOX} fillOpacity={0.82} stroke={edge} strokeWidth={2.5} />;
          })}
          <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={h / 2} fill={BOX} fillOpacity={0.82} stroke={edge} strokeWidth={2.5} />
        </g>
      ) : (
        <g>
          <path d={`M${bx - 18} ${baseY} L${tip[0]} ${tip[1]} L${bx + 18} ${baseY} Z`} fill={BOX} fillOpacity={0.86} stroke={edge} strokeWidth={2.5} strokeLinejoin="round" />
          <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={22} fill={BOX} fillOpacity={0.86} stroke={edge} strokeWidth={2.5} />
          <path d={`M${bx - 16} ${baseY + (below ? 3 : -3)} L${lerp(bx, tip[0], 0.2)} ${lerp(baseY, tip[1], 0.2)} L${bx + 16} ${baseY + (below ? 3 : -3)} Z`} fill={BOX} fillOpacity={0.86} />
        </g>
      )}
      {you && <text x={cx} y={ty} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={ls} fill={ORANGE} filter="url(#lph-b6)" opacity={keyed ? 0.95 : 0.75}>{glowBody}</text>}
      <text x={cx} y={ty} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={ls} stroke="#000" strokeWidth={5} paintOrder="stroke" strokeLinejoin="round">{body}</text>
    </g>
  );
};
type HeadP = { t: number; head: V; dx?: number; lift?: number; minY?: number };
/** YOU: "GET UP." 90-140 (thought), "NOT YET." 380-420 (spoken), "KEEP GOING." 452-492 (thought),
 * "I HAVE TO FINISH." 500-545 (spoken, FINISH orange). Each box = bubbleBox(line, head, dx, lift, minY). */
export const YouLines: React.FC<HeadP> = (p) => (
  <g>
    <Bubble l={LINES.getUp} {...p} />
    <Bubble l={LINES.notYet} {...p} />
    <Bubble l={LINES.oneMore1} {...p} />
    <Bubble l={LINES.oneMore2} {...p} />
  </g>
);
/** the box of whichever YOU line is on screen at t (for `avoid`), or null */
export const youLineBox = (t: number, head: V, dx = 0, lift = 150, minY = 480): Region | null => {
  const l = [LINES.getUp, LINES.notYet, LINES.oneMore1, LINES.oneMore2].find((q) => t >= q.a && t <= q.b);
  return l ? bubbleBox(l, head, dx, lift, minY).region : null;
};
/** rival #1: "HA HA. GIVE UP." 230-290 */
export const RivalLine: React.FC<HeadP> = (p) => <Bubble l={LINES.rival} {...p} />;
/** official: "IT'S OVER, SON." 318-375 */
export const OfficialLine: React.FC<HeadP> = (p) => <Bubble l={LINES.official} {...p} />;

// ---------------------------------------------------------------- crowd LOL bits (200..330)
export type Region = { x0: number; y0: number; x1: number; y1: number };
const LOL_N = 22, LOL_A = 200, LOL_STEP = 5, LOL_LIFE = 36;
/** spawn frames of the LOL bits (for small SFX ticks) */
export const LOL_SPAWNS = Array.from({ length: LOL_N }, (_, i) => LOL_A + i * LOL_STEP).filter((s) => s + LOL_LIFE <= 330);
/** small "LOL" words rising from the stands inside region (screen px); bits start near y1 and rise ~65% of the height.
 * avoid: boxes (e.g. bubbleBox(LINES.rival, head).region) where no bit is drawn */
export const CrowdLol: React.FC<{ t: number; region: Region; avoid?: Region[] }> = ({ t, region, avoid = [] }) => {
  if (t < LOL_A || t > 330) return null;
  const { x0, y0, x1, y1 } = region, W = x1 - x0, H = y1 - y0;
  const cols = 8;
  return (
    <g>
      {LOL_SPAWNS.map((s, i) => {
        const u = (t - s) / LOL_LIFE;
        if (u < 0 || u > 1) return null;
        const col = (i * 3) % cols; // 8 consecutive bits use 8 different columns
        const fs = 36 + 12 * hash(i * 1.7);
        const x = x0 + ((col + 0.5) / cols) * W + (hash(i * 5.3) - 0.5) * (W / cols) * 0.3 + Math.sin(u * 5 + i) * 8;
        const y = y1 - 10 - H * (0.05 + 0.2 * hash(i * 2.9)) - H * 0.6 * ease.out(u);
        const hit = avoid.some((r) => x > r.x0 - 70 && x < r.x1 + 70 && y > r.y0 - 20 && y < r.y1 + 60);
        if (hit) return null;
        const op = sm(0, 0.12, u) * (1 - sm(0.7, 1, u)) * 0.92;
        const k = ease.back(clamp(u / 0.17));
        return (
          <g key={i} opacity={op} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((hash(i * 3.1) - 0.5) * 16).toFixed(1)}) scale(${k.toFixed(3)})`}>
            <text x={0} y={0} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={2} fill={i % 3 === 2 ? GREY : "#ece8e0"} stroke="#000" strokeWidth={5} paintOrder="stroke">LOL</text>
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- fans' shouts (650..720)
type Shout = { a: number; s: string; gold: boolean; right: boolean; row: 0 | 1; fs: number };
// two rows x two columns; each row's pair fits side by side in 1000 px
const SHOUTS: Shout[] = [
  { a: 650, s: "LEGEND!", gold: true, right: false, row: 0, fs: 64 },
  { a: 657, s: "NEVER QUIT!", gold: false, right: true, row: 1, fs: 50 },
  { a: 665, s: "LEGEND!", gold: true, right: true, row: 0, fs: 54 },
  { a: 674, s: "NEVER QUIT!", gold: false, right: false, row: 1, fs: 44 },
];
export const FAN_POPS = SHOUTS.map((q) => q.a);
/** "LEGEND!" (gold) and "NEVER QUIT!" (white) popping above the crowd, two rows inside region (needs about 1000 x 300 px):
 * row 0 hugs the region top, row 1 sits on the region bottom; tails end at y1 pointing down into the crowd */
export const FanShouts: React.FC<{ t: number; region: Region }> = ({ t, region }) => {
  if (t < 650 || t > 722) return null;
  const { x0, y0, x1, y1 } = region;
  return (
    <g>
      {SHOUTS.map((q, i) => {
        if (t < q.a) return null;
        const pop = ease.back(clamp((t - q.a) / 6)), op = sm(q.a, q.a + 3, t) * (1 - sm(712, 720, t));
        const tw = gw(q.s, q.fs, 2), w = tw + 64, h = q.fs * 1.6, tail = 30;
        const inset = q.row === 0 ? 30 : 8;
        const cx = q.right ? x1 - inset - w / 2 : x0 + inset + w / 2;
        const cy = (q.row === 0 ? y0 + h / 2 : y1 - tail - h / 2) + Math.sin((t - q.a) * 0.18 + i) * 4;
        const edge = q.gold ? GOLD : "rgba(255,255,255,0.5)";
        const tip: V = [cx + (q.right ? -22 : 22), cy + h / 2 + tail];
        return (
          <g key={i} opacity={op} transform={`translate(${cx.toFixed(1)} ${(cy + h / 2).toFixed(1)}) scale(${pop.toFixed(3)}) translate(${(-cx).toFixed(1)} ${(-(cy + h / 2)).toFixed(1)})`}>
            {q.gold && <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={h / 2} fill={GOLD} opacity={0.4} filter="url(#lph-b16)" />}
            <path d={`M${cx - 16} ${cy + h / 2 - 2} L${tip[0]} ${tip[1]} L${cx + 16} ${cy + h / 2 - 2} Z`} fill={BOX} fillOpacity={0.88} stroke={edge} strokeWidth={2.5} strokeLinejoin="round" />
            <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={h / 2} fill={BOX} fillOpacity={0.88} stroke={edge} strokeWidth={q.gold ? 3.5 : 2.5} />
            <path d={`M${cx - 14} ${cy + h / 2 - 5} L${lerp(cx, tip[0], 0.2)} ${lerp(cy + h / 2, tip[1], 0.2)} L${cx + 14} ${cy + h / 2 - 5} Z`} fill={BOX} fillOpacity={0.88} />
            <SLine s={q.s} x={cx} y={cy + q.fs * 0.35} fs={q.fs} fill={q.gold ? GOLD_TXT : WHITE} glow={q.gold ? 0.9 : 0} glowFill={GOLD} glowF="lph-b6" sw={5} />
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- crowd heckles while YOU crawls (430..520)
const HECKLES = ["JUST {r:QUIT}!", "{r:GIVE UP}!", "IT'S {r:OVER}!", "YOU {r:LOST}!", "GO {r:HOME}!", "STAY {r:DOWN}!"];
const HK_A = 430, HK_STEP = 13, HK_LIFE = 34, HK_END = 520, HK_FS = [50, 48, 50, 46, 48, 46];
const hkWin = (i: number) => { const a = HK_A + i * HK_STEP; return { a, b: Math.min(a + HK_LIFE, HK_END) }; };
/** pop frames of the six heckles (for SFX) */
export const HECKLE_POPS = HECKLES.map((_, i) => hkWin(i).a);
type Box = { x0: number; y0: number; x1: number; y1: number };
const hit = (p: Box, q: Box, m = 14) => p.x0 < q.x1 + m && p.x1 > q.x0 - m && p.y0 < q.y1 + m && p.y1 > q.y0 - m;
/**
 * Six speech bubbles from the stands telling YOU to quit, one every 13 f from 430, each ~34 f, all gone by 520.
 * White serif with one red keyword, tail pointing down into the crowd. region = stands on screen (best >= 1000 x 300).
 * avoid: boxes to keep clear of. Prefer the function form (f) => Region[] (e.g. f => [youLineBox(f, head(f))]):
 * it is sampled over each bubble's whole life, so a bubble never sits where YOU's line will appear and never jumps.
 * A heckle with no free slot is skipped.
 */
export const CrowdHeckles: React.FC<{ t: number; region: Region; avoid?: Region[] | ((f: number) => (Region | null)[]) }> = ({ t, region, avoid = [] }) => {
  if (t < HK_A || t > HK_END) return null;
  const { x0, y0, x1, y1 } = region, tail = 28;
  const avoidOver = (a: number, b: number): Box[] => {
    if (typeof avoid !== "function") return avoid;
    const out: Box[] = [];
    for (let f = a; f <= b; f += 3) for (const r of avoid(f)) if (r) out.push(r);
    return out;
  };
  // deterministic placement: each heckle has a preferred x (fraction of the region) and row; if that spot is taken
  // (a live heckle or an avoid box) it slides along its row, then tries the other row, nearest spot first
  const prefX = [0.18, 0.82, 0.62, 0.3, 0.78, 0.42], prefRow = [0, 1, 0, 1, 0, 1];
  const placed: ({ cx: number; cy: number; w: number; h: number; fs: number; box: Box } | null)[] = [];
  HECKLES.forEach((s, i) => {
    const { a, b } = hkWin(i);
    const blockers: Box[] = avoidOver(a, b);
    placed.forEach((p, j) => { if (p && hkWin(j).b > a) blockers.push(p.box); });
    const jy = (hash(i * 3.9) - 0.5) * 24;
    let got: (typeof placed)[number] = null;
    // full size first, then 84% size if the region is crowded
    for (const k of [1, 0.84]) {
      const fs = Math.round(HK_FS[i] * k), w = gw(plain(s), fs, 2) + 70, h = fs * 1.6;
      const lo = x0 + 20 + w / 2, hi = x1 - 20 - w / 2, want = clamp(lerp(x0, x1, prefX[i]), lo, hi);
      const xs = [want, ...Array.from({ length: 25 }, (_, n) => lerp(lo, hi, n / 24)).sort((p, q) => Math.abs(p - want) - Math.abs(q - want))];
      for (const row of [prefRow[i], 1 - prefRow[i]]) {
        const cy = row === 0 ? y0 + h / 2 + 12 + jy : y1 - tail - h / 2 - 12 + jy;
        for (const cx of xs) {
          const box = { x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 + tail };
          if (!blockers.some((q) => hit(box, q, 36))) { got = { cx, cy, w, h, fs, box }; break; }
        }
        if (got) break;
      }
      if (got) break;
    }
    placed.push(got);
  });
  return (
    <g>
      {HECKLES.map((s, i) => {
        const p = placed[i], { a, b } = hkWin(i);
        if (!p || t < a || t > b) return null;
        const { cx, w, h, fs } = p, cy = p.cy + Math.sin((t - a) * 0.3 + i) * 3;
        const pop = ease.back(clamp((t - a) / 6)), op = sm(a, a + 3, t) * (1 - sm(b - 5, b, t));
        const tx = cx + (hash(i * 5.1) - 0.5) * w * 0.4;
        const tip: V = [tx + (tx < 540 ? 16 : -16), cy + h / 2 + tail];
        const edge = "rgba(255,255,255,0.32)";
        return (
          <g key={i} opacity={op} transform={`translate(${tx.toFixed(1)} ${(cy + h / 2).toFixed(1)}) scale(${pop.toFixed(3)}) translate(${(-tx).toFixed(1)} ${(-(cy + h / 2)).toFixed(1)})`}>
            <rect x={cx - w / 2 - 10} y={cy - h / 2 - 6} width={w + 20} height={h + 20} rx={22} fill="#000" opacity={0.5} filter="url(#lph-b16)" />
            <path d={`M${tx - 16} ${cy + h / 2 - 2} L${tip[0]} ${tip[1]} L${tx + 16} ${cy + h / 2 - 2} Z`} fill={BOX} fillOpacity={0.88} stroke={edge} strokeWidth={2.5} strokeLinejoin="round" />
            <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={22} fill={BOX} fillOpacity={0.88} stroke={edge} strokeWidth={2.5} />
            <path d={`M${tx - 14} ${cy + h / 2 - 5} L${lerp(tx, tip[0], 0.2)} ${lerp(cy + h / 2, tip[1], 0.2)} L${tx + 14} ${cy + h / 2 - 5} Z`} fill={BOX} fillOpacity={0.88} />
            <SLine s={s} x={cx} y={cy + fs * 0.35} fs={fs} glow={0} sw={5} />
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- closing caption (740..810)
export const CAPTION_Y = 520;
/** "NOBODY REMEMBERS" / "WHO WON." centred around y 520 (lines at 500 and 618), gentle fade + scale-in */
export const Caption: React.FC<{ t: number; y?: number }> = ({ t, y = CAPTION_Y }) => {
  const [a, b] = B.caption;
  if (t < a || t > b) return null;
  const p1 = ease.out(clamp((t - a) / 14)), p2 = ease.out(clamp((t - a - 8) / 14));
  const out = 1 - sm(b - 8, b, t);
  const ln = (s: string, yy: number, p: number, fs: number) => (
    <g opacity={clamp(p * 1.4) * out} transform={`translate(540 ${yy - fs * 0.35}) scale(${lerp(0.88, 1, p).toFixed(4)}) translate(-540 ${-(yy - fs * 0.35)})`}>
      <SLine s={s} x={540} y={yy} fs={fs} ls={3} glow={0.35} sw={7} />
    </g>
  );
  return (
    <g>
      <ellipse cx={540} cy={y + 20} rx={560} ry={150} fill="#000" opacity={0.5 * clamp(p1 * 1.4) * out} filter="url(#lph-b40)" />
      {ln("NOBODY REMEMBERS", y - 20, p1, fit("NOBODY REMEMBERS", 84, 980, 3))}
      {ln("WHO WON.", y + 98, p2, 104)}
    </g>
  );
};

// ---------------------------------------------------------------- full-frame pulses
/** red edge vignette at the injury: hits at B.snap, decays by ~40 */
export const RedVignette: React.FC<{ t: number; at?: number }> = ({ t, at = B.snap }) => {
  const u = t - at;
  if (u < 0 || u > 44) return null;
  const k = 0.62 * sm(0, 2, u) * Math.exp(-u / 12);
  return <rect x={0} y={0} width={1080} height={1920} fill="url(#lph-vigR)" opacity={k} />;
};
/** heartbeat frames inside the 1 M silence (lub at each, dub 6 f later) */
export const HEARTBEATS = [552, 570, 588];
const heartK = (t: number) => {
  let k = 0;
  for (const h of HEARTBEATS) {
    if (t >= h) k = Math.max(k, Math.exp(-(t - h) / 3));
    if (t >= h + 6) k = Math.max(k, 0.65 * Math.exp(-(t - h - 6) / 3));
  }
  return t >= B.lastMeter[0] && t < DROP ? k : 0;
};
/** 549..600: dark edges closing in + dark-red throb on every heartbeat */
export const Heartbeat: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = B.lastMeter;
  if (t < a || t >= b) return null;
  const dark = sm(a, a + 12, t) * (1 - sm(b - 2, b, t));
  const hb = heartK(t);
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#lph-vigK)" opacity={0.75 * dark} />
      <rect x={0} y={0} width={1080} height={1920} fill="url(#lph-vigH)" opacity={hb * dark} />
    </g>
  );
};

// ---------------------------------------------------------------- thumbnail text (1080x1920)
/**
 * Two blocks: top "HE CAME" / "LAST." (LAST red), bottom "THE CROWD" / "WENT CRAZY." (CROWD gold).
 * which picks one; topY/bottomY move the first baseline of each block; band draws a dark gradient behind each block.
 */
export const ThumbText: React.FC<{ which?: "both" | "top" | "bottom"; topY?: number; bottomY?: number; band?: boolean }> = ({ which = "both", topY = 250, bottomY = 1480, band = true }) => {
  const MW = 980;
  const big = (s: string, y: number, fs: number, glowFill?: string) => <SLine s={s} x={540} y={y} fs={fs} ls={2} glow={0.55} glowFill={glowFill} glowF="lph-b16" sw={14} />;
  const f1 = fit("HE CAME", 170, MW, 2), f2 = fit("LAST.", 250, MW, 2), f3 = fit("THE CROWD", 160, MW, 2), f4 = fit("WENT CRAZY.", 160, MW, 2);
  return (
    <g>
      {which !== "bottom" && (
        <g>
          {band && <rect x={0} y={0} width={1080} height={topY + f2 * 1.25 + 90} fill="url(#lph-bandT)" />}
          {big("HE CAME", topY, f1)}
          {big("{r:LAST.}", topY + f2 * 0.98, f2, RED)}
        </g>
      )}
      {which !== "top" && (
        <g>
          {band && <rect x={0} y={bottomY - f3 - 90} width={1080} height={1920 - (bottomY - f3 - 90)} fill="url(#lph-bandB)" />}
          {big("THE {g:CROWD}", bottomY, f3)}
          {big("WENT CRAZY.", bottomY + f4 * 1.1, f4)}
        </g>
      )}
    </g>
  );
};

/** frames where a word pops (for SFX) */
export const TEXT_POPS = {
  snap: B.snap, counterIn: 40, getUp: LINES.getUp.a, lol: LOL_SPAWNS, rival: LINES.rival.a, official: LINES.official.a,
  notYet: LINES.notYet.a, oneMore: [LINES.oneMore1.a, LINES.oneMore2.a], heckles: HECKLE_POPS, counterRed: "first frame metersToGo(x) < 10",
  oneMeter: B.lastMeter[0], heartbeats: HEARTBEATS, legendFlip: DROP, fans: FAN_POPS, caption: [B.caption[0], B.caption[0] + 8], loopBack: 818,
};
