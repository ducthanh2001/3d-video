// THEY CUT HIS ROPES. Screen-space HUD (integrator): top caption track, ONE bubble at a time (anchored to a projected head,
// clamped to the frame edge with the tail pointing out when the speaker is off-screen), small figure labels, the phone-POV
// frame (REC dot + timer), and the thumbnail text. Style copied from luck/pushdown: Georgia serif, black stroke, soft dark band.
// All coordinates are screen px of the 1080x1920 frame. Put <HudDefs/> in the <defs> of the same svg.
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { BUBBLES, CAPTIONS, GOLD, LABELS, RED, SANS, SERIF, WHITE, sm } from "./tl";
import { PHONE_RECT } from "./cam";

const GOLD_TXT = "#ffe08a";
const BOX = "#08080c";
export type Region = { x0: number; y0: number; x1: number; y1: number };
export const BUBBLE_MIN_Y = 430;
export const BUBBLE_MAX_Y = 1560;

// ---------------------------------------------------------------- defs
const F = (id: string, sd: number) => (
  <filter id={id} filterUnits="userSpaceOnUse" x={-400} y={-400} width={1880} height={2720}><feGaussianBlur stdDeviation={sd} /></filter>
);
export const HudDefs: React.FC = () => (
  <>
    {F("crh-b3", 3)}
    {F("crh-b6", 6)}
    {F("crh-b16", 16)}
    {F("crh-b40", 40)}
    <linearGradient id="crh-bandT" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#000" stopOpacity={0.82} />
      <stop offset="60%" stopColor="#000" stopOpacity={0.5} />
      <stop offset="100%" stopColor="#000" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="crh-bandB" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stopColor="#000" stopOpacity={0.85} />
      <stop offset="65%" stopColor="#000" stopOpacity={0.5} />
      <stop offset="100%" stopColor="#000" stopOpacity={0} />
    </linearGradient>
  </>
);

// ---------------------------------------------------------------- text helpers
const KEY: Record<string, string> = { r: RED, g: GOLD };
const parts = (s: string) => s.split(/(\{[rg]:[^}]+\})/).filter(Boolean).map((q) => (q.startsWith("{") ? { w: q.slice(3, -1), c: KEY[q[1]] } : { w: q, c: "" }));
export const plain = (s: string) => parts(s).map((p) => p.w).join("");
const GW: Record<string, number> = {
  A: 0.76, B: 0.75, C: 0.71, D: 0.81, E: 0.72, F: 0.66, G: 0.79, H: 0.9, I: 0.44, J: 0.58, K: 0.8, L: 0.68, M: 1.0, N: 0.84, O: 0.81,
  P: 0.7, Q: 0.81, R: 0.79, S: 0.64, T: 0.69, U: 0.83, V: 0.76, W: 1.1, X: 0.78, Y: 0.72, Z: 0.66, " ": 0.25, ".": 0.31, ",": 0.31,
  "?": 0.56, "!": 0.37, "'": 0.27, ":": 0.31,
};
export const gw = (s: string, fs: number, ls = 0) => [...s].reduce((w, c) => w + 1.07 * fs * (GW[c] ?? (c >= "0" && c <= "9" ? 0.7 : 0.74)) + ls, 0);
export const fit = (s: string, max: number, maxW: number, ls = 0) => Math.min(max, (maxW - ls * s.length) / gw(s, 1));
const scaleAt = (x: number, y: number, k: number) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(4)}) translate(${(-x).toFixed(1)} ${(-y).toFixed(1)})`;
const P = (v: V) => `${v[0].toFixed(1)} ${v[1].toFixed(1)}`;

const SLine: React.FC<{ s: string; x: number; y: number; fs: number; fill?: string; ls?: number; glow?: number; glowKeyOnly?: boolean; glowF?: string; sw?: number; anchor?: "middle" | "start" | "end" }> = ({
  s, x, y, fs, fill = WHITE, ls = 2, glow = 0.45, glowKeyOnly = false, glowF = "crh-b6", sw = 7, anchor = "middle",
}) => {
  const ps = parts(s);
  const spans = (gl: boolean) => ps.map((q, i) => <tspan key={i} fill={gl ? (glowKeyOnly ? q.c || "transparent" : q.c || fill) : q.c || fill}>{q.w}</tspan>);
  return (
    <g>
      {glow > 0 && <text x={x} y={y} textAnchor={anchor} fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={ls} filter={`url(#${glowF})`} opacity={glow}>{spans(true)}</text>}
      <text x={x} y={y} textAnchor={anchor} fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={ls} stroke="#000" strokeWidth={sw} paintOrder="stroke" strokeLinejoin="round">{spans(false)}</text>
    </g>
  );
};

// ---------------------------------------------------------------- top caption track
/** the one red keyword per caption (meaning colour) */
const MARK: Record<string, string> = { "THEY WANTED HIM TO FALL.": "THEY WANTED|HIM TO {r:FALL}." };
const MAXW = 960;
/** split a caption into 1 or 2 rows so it reads >= ~76 px */
const rowsOf = (text: string): string[] => {
  if (MARK[text]) return MARK[text].split("|");
  if (fit(text, 999, MAXW, 2) >= 80) return [text];
  const w = text.split(" ");
  let best = 1, bd = Infinity;
  for (let i = 1; i < w.length; i++) { const d = Math.abs(gw(w.slice(0, i).join(" "), 1) - gw(w.slice(i).join(" "), 1)); if (d < bd) { bd = d; best = i; } }
  return [w.slice(0, best).join(" "), w.slice(best).join(" ")];
};
export const CAP_TOP = 150; // first baseline area starts here
const ROW_GAP = 1.06;
/** caption block layout: rows with font sizes + baselines (gold line under, bigger) */
const layout = (text: string, gold: boolean, y0: number) => {
  const rows = gold ? [text] : rowsOf(text);
  const fs = Math.floor(Math.min(gold ? 104 : 92, ...rows.map((r) => fit(plain(r), 999, gold ? 1010 : MAXW, gold ? 1 : 2))));
  return rows.map((r, i) => ({ s: r, fs, y: y0 + fs * 0.8 + i * fs * ROW_GAP }));
};
/** caption alpha in its window (in 6 f, out 8 f); caption 1 is also up during the loop tail (ts < 0) */
const capAlpha = (c: { from: number; to: number }, ts: number) => {
  if (c.from === 0) return ts < c.to ? 1 - sm(c.to - 8, c.to, ts) : 0; // up at frame 0 already (and in the loop tail)
  return sm(c.from, c.from + 6, ts) * (1 - sm(c.to - 8, c.to, ts));
};
/** screen region the caption track uses at ts (for keeping bubbles clear) */
export const captionRegion = (ts: number): Region | null => {
  let y1 = 0;
  for (const c of CAPTIONS) if (capAlpha(c, ts) > 0.01) {
    const L = c.gold ? goldLayout(ts) : layout(c.text, false, CAP_TOP);
    y1 = Math.max(y1, L[L.length - 1].y + 30);
  }
  return y1 ? { x0: 0, y0: 0, x1: 1080, y1 } : null;
};
const goldLayout = (ts: number) => {
  const first = CAPTIONS.find((c) => c.from === 549)!;
  const L1 = layout(first.text, false, CAP_TOP);
  const g = CAPTIONS.find((c) => c.gold)!;
  return layout(g.text, true, L1[L1.length - 1].y + 26);
};
export const Captions: React.FC<{ ts: number }> = ({ ts }) => {
  const vis = CAPTIONS.map((c) => ({ c, a: capAlpha(c, ts) })).filter((v) => v.a > 0.005);
  if (!vis.length) return null;
  const reg = captionRegion(ts);
  const bandH = (reg ? reg.y1 : 300) + 120;
  const bandA = Math.max(...vis.map((v) => v.a));
  return (
    <g>
      <rect x={-10} y={-10} width={1100} height={bandH} fill="url(#crh-bandT)" opacity={0.9 * bandA} />
      {vis.map(({ c, a }) => {
        const L = c.gold ? goldLayout(ts) : layout(c.text, false, CAP_TOP);
        const u = ts - c.from;
        const pop = c.from === 0 ? 1 : c.gold ? ease.back(clamp(u / 10)) : ease.out(clamp(u / 10));
        const k = c.from === 0 ? 1 : lerp(c.gold ? 1.25 : 0.9, 1, pop);
        const flash = c.gold && u >= 0 && u < 36 ? Math.exp(-u / 9) : 0;
        const midY = (L[0].y + L[L.length - 1].y) / 2 - L[0].fs * 0.35;
        return (
          <g key={c.from} opacity={a} transform={k !== 1 ? scaleAt(540, midY, k) : undefined}>
            {c.gold && <ellipse cx={540} cy={midY} rx={420 + 180 * (1 - flash)} ry={90} fill={GOLD} opacity={0.22 + 0.5 * flash} filter="url(#crh-b40)" />}
            {L.map((r, i) => c.gold ? (
              <g key={i}>
                <text x={540} y={r.y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={r.fs} letterSpacing={2} fill={GOLD} filter="url(#crh-b16)" opacity={0.85}>{r.s}</text>
                <text x={540} y={r.y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={r.fs} letterSpacing={2} fill={GOLD_TXT} stroke="#2a1400" strokeWidth={7} paintOrder="stroke" strokeLinejoin="round">{r.s}</text>
              </g>
            ) : <SLine key={i} s={r.s} x={540} y={r.y} fs={r.fs} glow={0.4} />)}
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- bubbles (max one at a time)
export type BubbleLine = (typeof BUBBLES)[number];
/** placement per line: side of the head the box goes */
export type Side = "above" | "left" | "right";
export const bubbleAt = (ts: number): BubbleLine | undefined => BUBBLES.find((b) => ts >= b.from && ts <= b.to);
const BFS = 62;
const dims = (l: BubbleLine) => {
  const fs = l.dark ? 58 : BFS;
  const w = gw(l.text, fs, 2) + 2 * 36;
  const h = fs * 1.62;
  return { fs, w, h };
};
export const offScreen = (h: V) => h[0] < 0 || h[0] > 1080 || h[1] < 0 || h[1] > 1920;
type Box = { cx: number; cy: number; w: number; h: number };
const regOf = (b: Box): Region => ({ x0: b.cx - b.w / 2, y0: b.cy - b.h / 2, x1: b.cx + b.w / 2, y1: b.cy + b.h / 2 });
const TAIL = 80;
export const bubbleBox = (l: BubbleLine, head: V, side: Side = "above", minY = BUBBLE_MIN_Y, gap = 56, lift = 70): Box & { tip: V } => {
  const { w, h } = dims(l);
  const [hx, hy] = head;
  const loX = 24 + w / 2, hiX = 1056 - w / 2, loY = minY + h / 2, hiY = BUBBLE_MAX_Y - h / 2;
  let cx: number, cy: number, tip: V;
  if (offScreen(head)) {
    cx = hx > 1080 ? hiX - TAIL : hx < 0 ? loX + TAIL : clamp(hx, loX, hiX);
    cy = hy < 0 ? loY + 20 : hy > 1920 ? hiY - TAIL : clamp(hy, loY, hiY);
    const ux = hx - cx, uy = hy - cy, d = Math.hypot(ux, uy) || 1;
    const e = Math.min(Math.abs(ux) > 1e-6 ? w / 2 / Math.abs(ux) : Infinity, Math.abs(uy) > 1e-6 ? h / 2 / Math.abs(uy) : Infinity);
    tip = [clamp(cx + ux * e + (ux / d) * 70, 8, 1072), clamp(cy + uy * e + (uy / d) * 70, 8, 1912)];
  } else if (side === "above") {
    cx = clamp(hx, loX, hiX);
    cy = clamp(hy - gap - lift - h / 2, loY, hiY);
    tip = [hx, hy - gap];
    if (cy + h / 2 > hy - gap - 10) { // no room above: beside
      cx = clamp(hx > 540 ? hx - gap - 30 - w / 2 : hx + gap + 30 + w / 2, loX, hiX);
      cy = clamp(hy - 20, loY, hiY);
      tip = [hx + (cx < hx ? -gap : gap), hy];
    }
  } else {
    const sg = side === "left" ? -1 : 1;
    cx = clamp(hx + sg * (gap + 40 + w / 2), loX, hiX);
    cy = clamp(hy - lift, loY, hiY);
    tip = [hx + sg * gap, hy - 6];
  }
  return { cx, cy, w, h, tip };
};
const tailGeo = (b: Box, tip: V) => {
  const r = regOf(b), { cx, cy, w, h } = b;
  if (tip[0] > r.x0 && tip[0] < r.x1 && tip[1] > r.y0 && tip[1] < r.y1) return null;
  const outX = Math.max(r.x0 - tip[0], tip[0] - r.x1, 0), outY = Math.max(r.y0 - tip[1], tip[1] - r.y1, 0);
  const hw = 18;
  if (outY >= outX) {
    const sg = Math.sign(tip[1] - cy), by = cy + sg * (h / 2 - 2), bx = clamp(lerp(cx, tip[0], 0.6), r.x0 + 40, r.x1 - 40);
    return { a: [bx - hw, by] as V, b: [bx + hw, by] as V, a2: [bx - hw + 2, by - sg * 4] as V, b2: [bx + hw - 2, by - sg * 4] as V, base: [bx, by] as V };
  }
  const sg = Math.sign(tip[0] - cx), bx = cx + sg * (w / 2 - 2), by = clamp(lerp(cy, tip[1], 0.7), r.y0 + 26, r.y1 - 26);
  return { a: [bx, by - hw] as V, b: [bx, by + hw] as V, a2: [bx - sg * 4, by - hw + 2] as V, b2: [bx - sg * 4, by + hw - 2] as V, base: [bx, by] as V };
};
/** the bubble for line l at a SCREEN head position. dark = YOU's voice from the dark (dim box, faint edge, soft text). */
export const Bubble: React.FC<{ l: BubbleLine; ts: number; head: V; side?: Side; minY?: number; gap?: number; lift?: number }> = ({ l, ts, head, side, minY, gap, lift }) => {
  if (ts < l.from || ts > l.to) return null;
  const { fs } = dims(l);
  const b = bubbleBox(l, head, side, minY, gap, lift);
  const op = sm(l.from, l.from + 4, ts) * (1 - sm(l.to - 6, l.to, ts));
  const k = l.dark ? lerp(0.9, 1, ease.out(clamp((ts - l.from) / 10))) : ease.back(clamp((ts - l.from) / 6));
  const tg = tailGeo(b, b.tip);
  const pv: V = tg ? tg.base : [b.cx, b.cy];
  const dark = !!l.dark;
  const fill = dark ? "#06070b" : BOX, fop = dark ? 0.8 : 0.94;
  const edge = dark ? "rgba(190,200,225,0.35)" : "rgba(255,255,255,0.55)";
  const txt = dark ? "#d9dde6" : WHITE;
  const ty = b.cy + fs * 0.35;
  return (
    <g opacity={op} transform={scaleAt(pv[0], pv[1], k)}>
      <rect x={b.cx - b.w / 2 - 14} y={b.cy - b.h / 2 - 8} width={b.w + 28} height={b.h + 24} rx={40} fill="#000" opacity={dark ? 0.5 : 0.7} filter="url(#crh-b16)" />
      {tg && <path d={`M${P(tg.a)} L${P(b.tip)} L${P(tg.b)} Z`} fill={fill} fillOpacity={fop} stroke={edge} strokeWidth={3} strokeLinejoin="round" strokeDasharray={dark ? "10 7" : undefined} />}
      <rect x={b.cx - b.w / 2} y={b.cy - b.h / 2} width={b.w} height={b.h} rx={dark ? b.h / 2 : 22} fill={fill} fillOpacity={fop} stroke={edge} strokeWidth={3} strokeDasharray={dark ? "10 7" : undefined} />
      {tg && <path d={`M${P(tg.a2)} L${P([lerp(tg.base[0], b.tip[0], 0.2), lerp(tg.base[1], b.tip[1], 0.2)])} L${P(tg.b2)} Z`} fill={fill} fillOpacity={fop} />}
      <text x={b.cx} y={ty} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontStyle={dark ? "italic" : undefined} fontSize={fs} letterSpacing={2} fill={txt} stroke="#000" strokeWidth={6} paintOrder="stroke" strokeLinejoin="round">{l.text}</text>
    </g>
  );
};

// ---------------------------------------------------------------- labels
export const labelsAt = (ts: number) => LABELS.filter((l) => ts >= l.from && ts < l.to);
/** small tag centred at a screen point (pass the point under the figure) */
export const Label: React.FC<{ text: string; at: V; ts: number; from: number; to: number; fs?: number; red?: boolean }> = ({ text, at, ts, from, to, fs = 40, red }) => {
  const op = (from === 0 ? 1 : sm(from, from + 6, ts)) * (1 - sm(to - 6, to, ts));
  if (op <= 0.005 || offScreen(at)) return null;
  const x = clamp(at[0], 30 + gw(text, fs * 0.8, 4) / 2, 1050 - gw(text, fs * 0.8, 4) / 2);
  return (
    <g opacity={op}>
      <text x={x} y={at[1]} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={fs} letterSpacing={4} fill={red ? "#ffb3ad" : "#e9e9ee"} stroke="#000" strokeWidth={7} paintOrder="stroke" strokeLinejoin="round">{text}</text>
    </g>
  );
};

// ---------------------------------------------------------------- phone POV frame (shot 6)
/** the phone body around PHONE_RECT, a REC dot + timer and a thin record UI. Draw ON TOP of the inner scene. */
export const PhoneFrame: React.FC<{ t: number; a?: number }> = ({ t, a = 1 }) => {
  const R = PHONE_RECT, B = 26;
  const sec = Math.floor((t - 330) / 30) + 3;
  const blink = Math.floor(t / 15) % 2 === 0;
  return (
    <g opacity={a}>
      {/* bezel: a thick dark ring with an inner screen hole */}
      <path fillRule="evenodd" fill="#111216" stroke="#3a3c44" strokeWidth={4}
        d={`M${R.x - B + R.r} ${R.y - B}h${R.w + 2 * B - 2 * R.r}a${R.r} ${R.r} 0 0 1 ${R.r} ${R.r}v${R.h + 2 * B - 2 * R.r}a${R.r} ${R.r} 0 0 1 ${-R.r} ${R.r}h${-(R.w + 2 * B - 2 * R.r)}a${R.r} ${R.r} 0 0 1 ${-R.r} ${-R.r}v${-(R.h + 2 * B - 2 * R.r)}a${R.r} ${R.r} 0 0 1 ${R.r} ${-R.r}Z
           M${R.x + 40} ${R.y}h${R.w - 80}a40 40 0 0 1 40 40v${R.h - 80}a40 40 0 0 1 -40 40h${-(R.w - 80)}a40 40 0 0 1 -40 -40v${-(R.h - 80)}a40 40 0 0 1 40 -40Z`} />
      <rect x={R.x + R.w / 2 - 70} y={R.y + 14} width={140} height={34} rx={17} fill="#000" />
      {/* REC + timer */}
      <g transform={`translate(${R.x + 48} ${R.y + 92})`}>
        <rect x={-14} y={-38} width={250} height={56} rx={28} fill="#000" opacity={0.55} />
        <circle cx={14} cy={-10} r={14} fill={RED} opacity={blink ? 1 : 0.25} />
        <text x={40} y={4} fontFamily={SANS} fontWeight={800} fontSize={40} fill="#fff" letterSpacing={2}>REC</text>
        <text x={136} y={4} fontFamily={SANS} fontWeight={600} fontSize={36} fill="#fff">{`0:${String(sec).padStart(2, "0")}`}</text>
      </g>
      {/* corner brackets */}
      {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j], n) => {
        const x = R.x + 40 + i * (R.w - 80), y = R.y + 140 + j * (R.h - 260), sx = i ? -1 : 1, sy = j ? -1 : 1;
        return <path key={n} d={`M${x} ${y + sy * 60}V${y}H${x + sx * 60}`} stroke="#fff" strokeWidth={5} fill="none" opacity={0.7} />;
      })}
      {/* record button */}
      <circle cx={R.x + R.w / 2} cy={R.y + R.h - 90} r={48} fill="none" stroke="#fff" strokeWidth={6} opacity={0.85} />
      <rect x={R.x + R.w / 2 - 20} y={R.y + R.h - 110} width={40} height={40} rx={8} fill={RED} />
    </g>
  );
};

// ---------------------------------------------------------------- thumbnail text
export const ThumbText: React.FC = () => {
  const f1 = Math.floor(fit("THEY WANTED HIM", 120, 980, 2)), f2 = Math.floor(fit("TO FALL.", 190, 980, 2)), f3 = Math.floor(fit("HE FLEW.", 190, 980, 3));
  return (
    <g>
      <rect x={0} y={0} width={1080} height={430} fill="url(#crh-bandT)" />
      <SLine s="THEY WANTED HIM" x={540} y={40 + f1 * 0.85} fs={f1} sw={14} glow={0.5} glowF="crh-b16" />
      <SLine s="TO {r:FALL}." x={540} y={40 + f1 * 0.85 + f2 * 0.98} fs={f2} sw={16} glow={0.9} glowKeyOnly glowF="crh-b16" />
      <rect x={0} y={968} width={1080} height={300} fill="url(#crh-bandT)" opacity={0.7} />
      <text x={540} y={1175} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={f3} letterSpacing={3} filter="url(#crh-b16)" opacity={0.9}><tspan fill="transparent">HE </tspan><tspan fill={GOLD}>FLEW.</tspan></text>
      <SLine s="HE {g:FLEW}." x={540} y={1175} fs={f3} ls={3} sw={16} glow={0} />
    </g>
  );
};
