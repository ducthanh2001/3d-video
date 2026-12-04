// YOU'RE NOT BEHIND (garage). HUD = the speech bubbles ONLY (no title, no labels, no counters), drawn in SCREEN coords.
// Style copied from the competitor (Simply Animated): a near-black rounded box with a thin light-grey border, a small tail pointing
// straight down at the speaker's head, WHITE uppercase sans text (whole line at once, no typewriter), 1-2 centred lines, the box sized
// to the text, just above the head. One bubble at a time; pop-in 0.85 -> 1 over 4 frames, fade out over 4. The `red` word in RED.
// Hidden during whip-pans.
import React from "react";
import { V, clamp, ease } from "../../kit/core";
import { LINES, Line, RED, SCENES, SceneId, WHIP, Who } from "./tl";
import { toScreen } from "./cam";
import { headA } from "./castA";
import { headB } from "./castB";

// ---------------------------------------------------------------- type (Arial Bold: the widths below are its real advance widths)
const FONT = "Arial, Helvetica, sans-serif";
const FS = 40;            // px at 1080 wide
const LS = 1.4;           // letter spacing px
const LH = FS * 1.24;     // line pitch
const CAP = 0.716;        // Arial cap height / em
const PAD_X = 28, PAD_Y = 19;
const RADIUS = 11;
const TAIL_W = 26, TAIL_H = 17;
const MAX_W = 640;        // wrap width of the text block
const EDGE = 40;          // keep the box within EDGE..1080-EDGE
const HEAD_CLEAR = 64;    // world units from a FALLBACK head centre up to clear the head (head radius + margin)
const GAP = 8;            // screen px between the tail tip and the anchor point
const FILL = "#0c0d10", BORDER = "#c7cad0", TXT = "#ffffff";

const AW: Record<string, number> = {
  " ": 278, "!": 333, "'": 238, ",": 278, ".": 278, "?": 611, ":": 333, "-": 333, "$": 556,
  A: 722, B: 722, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 556, K: 722, L: 611, M: 833,
  N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611,
};
const textW = (s: string) => [...s].reduce((w, c) => w + ((AW[c] ?? 556) / 1000) * FS + LS, 0) - LS;

/** sentence break first ("IT DIED ON THE HIGHWAY." / "CAN ANYONE FIX THIS?"), else the most balanced 2-line split if too wide */
const BREAKS: Record<string, string[]> = { // phrase-true breaks (keep "OTHER PEOPLE'S", "SO FAR BEHIND" together)
  "STILL PLAYING WITH OLD CARS?": ["STILL PLAYING", "WITH OLD CARS?"],
  "MAN, YOU'RE SO FAR BEHIND.": ["MAN, YOU'RE", "SO FAR BEHIND."],
};
const wrap = (text: string): string[] => {
  if (BREAKS[text]) return BREAKS[text];
  const m = text.match(/^(.+?[.?!])\s+(\S.*)$/);
  if (m && textW(text) > 420) return [m[1], m[2]];
  if (textW(text) <= MAX_W * 0.82) return [text];
  const w = text.split(" ");
  let best: string[] = [text], score = Infinity;
  for (let i = 1; i < w.length; i++) {
    const a = w.slice(0, i).join(" "), b = w.slice(i).join(" ");
    const s = Math.max(textW(a), textW(b)) + Math.abs(textW(a) - textW(b)) * 0.3 + (textW(b) > textW(a) ? 20 : 0);
    if (s < score) { score = s; best = [a, b]; }
  }
  return best;
};

// ---------------------------------------------------------------- anchors
const sceneOf = (t: number): SceneId => (SCENES.find((s) => t >= s.start && t < s.end) ?? SCENES[0]).id;
const FALLBACK: Partial<Record<SceneId, Partial<Record<Who, V>>>> = {
  reunion: { tom: [560, 940], hero: [790, 1000] },
  garage: { tom: [260, 940], mech: [930, 940], hero: [800, 940] },
};
/** the casts return a point just ABOVE the head top (clear = 0); the fallbacks are head centres (clear = HEAD_CLEAR) */
const headWorld = (who: Who, id: SceneId, t: number): { p: V; clear: number } => {
  const h = id === "garage" || id === "street" ? headB(who, id, t) : headA(who, id, t);
  return h ? { p: h, clear: 0 } : { p: FALLBACK[id]?.[who] ?? [540, 940], clear: HEAD_CLEAR };
};

/** frames of the global timeline inside a whip-pan */
const inWhip = (t: number) => SCENES.slice(1).some((s) => t >= s.start - WHIP && t < s.start + WHIP);
const whipStartAfter = (t: number) => SCENES.slice(1).map((s) => s.start - WHIP).find((c) => c > t) ?? Infinity;

// ---------------------------------------------------------------- one bubble
const Words: React.FC<{ line: string; red?: string }> = ({ line, red }) => {
  if (!red || !line.includes(red)) return <>{line}</>;
  const i = line.indexOf(red);
  return (
    <>
      {i > 0 && <tspan>{line.slice(0, i)}</tspan>}
      <tspan fill={RED}>{red}</tspan>
      {i + red.length < line.length && <tspan>{line.slice(i + red.length)}</tspan>}
    </>
  );
};

const Bubble: React.FC<{ l: Line; t: number }> = ({ l, t }) => {
  const id = sceneOf(l.from);
  const end = Math.min(l.to, whipStartAfter(l.from));
  if (t < l.from || t >= end || inWhip(t)) return null;
  const k = t - l.from;
  const pop = 0.85 + 0.15 * ease.out(clamp(k / 4));
  const op = clamp((k + 1) / 2) * clamp((end - t) / 4);

  // head -> screen; the tail tip sits GAP px above the head top
  const { p: hw, clear } = headWorld(l.who, id, t);
  const [hx] = toScreen(id, t, hw);
  const [, topY] = toScreen(id, t, [hw[0], hw[1] - clear]);
  const tipY = topY - GAP;

  const lines = wrap(l.text);
  const bw = Math.ceil(Math.max(...lines.map(textW)) + PAD_X * 2);
  const bh = Math.ceil(PAD_Y * 2 + FS * CAP + (lines.length - 1) * LH);
  const bx = clamp(hx - bw / 2, EDGE, 1080 - EDGE - bw);
  const by = Math.max(EDGE, tipY - TAIL_H - bh);
  const bot = by + bh;
  const tip: V = [clamp(hx, bx + RADIUS + 6, bx + bw - RADIUS - 6), bot + TAIL_H];
  const baseX = clamp(tip[0], bx + RADIUS + TAIL_W / 2, bx + bw - RADIUS - TAIL_W / 2);

  // one outline path: rounded box with the tail cut into the bottom edge (so the border runs around the tail too)
  const r = RADIUS, x0 = bx, x1 = bx + bw, y0 = by, y1 = bot;
  const d = [
    `M${x0 + r} ${y0}`, `H${x1 - r}`, `Q${x1} ${y0} ${x1} ${y0 + r}`, `V${y1 - r}`, `Q${x1} ${y1} ${x1 - r} ${y1}`,
    `H${baseX + TAIL_W / 2}`, `L${tip[0]} ${tip[1]}`, `L${baseX - TAIL_W / 2} ${y1}`,
    `H${x0 + r}`, `Q${x0} ${y1} ${x0} ${y1 - r}`, `V${y0 + r}`, `Q${x0} ${y0} ${x0 + r} ${y0}`, "Z",
  ].join(" ");

  const cx = bx + bw / 2;
  return (
    <g opacity={op} transform={`translate(${tip[0]} ${tip[1]}) scale(${pop}) translate(${-tip[0]} ${-tip[1]})`}>
      <path d={d} fill={FILL} fillOpacity={0.94} stroke={BORDER} strokeWidth={2.2} strokeLinejoin="round" filter="url(#hud-sh)" />
      {lines.map((s, i) => (
        <text key={i} x={cx} y={by + PAD_Y + FS * CAP + i * LH} textAnchor="middle" fontFamily={FONT} fontWeight={700}
          fontSize={FS} letterSpacing={LS} fill={TXT} style={{ whiteSpace: "pre" }}>
          <Words line={s} red={l.red} />
        </text>
      ))}
    </g>
  );
};

export const HudDefs: React.FC = () => (
  <filter id="hud-sh" x="-10%" y="-20%" width="120%" height="160%">
    <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#000" floodOpacity="0.55" />
  </filter>
);

export const Hud: React.FC<{ t: number }> = ({ t }) => {
  const l = LINES.find((q) => t >= q.from && t < q.to);
  return l ? <Bubble l={l} t={t} /> : null;
};
