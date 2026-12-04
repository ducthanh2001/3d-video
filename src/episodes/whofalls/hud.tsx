// WHO FALLS FIRST?  HUD v4 (agent HUD). SCREEN coords (1080x1920), every element a pure function of t.
// Look = @mindframeanim: bold condensed white caps (Impact), one keyword coloured, dark plates, thin white bubble edges.
//   title     x 50..1030, y 60..215   frame 0 .. end. TITLE_1 -> flip -> TITLE_2 at B.whichOne -> flip back from LOOP_AT
//   tags      on the rock face just BELOW each character's feet (world x = root x, y = TOP_Y), two staggered rows (neighbours
//             alternate), same-row overlaps relaxed sideways; screen font 26..40 px; pop one by one 12..77; hidden once the owner
//             falls below the pillar top (short fade)
//   bubbles   ONE at a time (LINES), above the speaker's head, tail to the head, lifted off the rope flag, kept below y 250
//   silence   SILENCE: vignette darkens slowly + a faint double heartbeat pulse (HEARTBEATS exported for audio)
//   caption   y ~1330..1500, typed mono + block cursor, NEVER LET GO gold
// From LOOP_AT everything but the title fades out in 8 frames; the title flips back to TITLE_1 so the last frame matches frame 0.
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import {
  B, CAPTION_1, CAPTION_2, FLAG_X, GOLD, LABEL, LINES, LIP, LOOP_AT, MONO, RED, ROPE_Y, SANS, SILENCE, TAG_COL, TITLE_1, TITLE_2, TOP_Y, WHITE, Who, sm,
} from "./tl";
import { camAt, toScreen } from "./cam";
import { actorsAt, gripsAt, headAt } from "./cast";

const IMPACT = `Impact, "Arial Narrow", ${SANS}`;
const RED_TXT = "#ff4438";
const GOLD_TXT = "#ffd36e";
const BOX = "#0a0a0d";
type Box = { cx: number; cy: number; w: number; h: number };
type Region = { x0: number; y0: number; x1: number; y1: number };
const reg = (b: Box): Region => ({ x0: b.cx - b.w / 2, y0: b.cy - b.h / 2, x1: b.cx + b.w / 2, y1: b.cy + b.h / 2 });
/** everything but the title fades out from LOOP_AT */
const loopOut = (t: number) => 1 - sm(LOOP_AT, LOOP_AT + 8, t);
const TOP_SAFE = 250; // nothing but the title above this

// ---------------------------------------------------------------- defs
const F = (id: string, sd: number) => (
  <filter id={id} filterUnits="userSpaceOnUse" x={-400} y={-400} width={1880} height={2720}><feGaussianBlur stdDeviation={sd} /></filter>
);
export const HudDefs: React.FC = () => (
  <>
    {F("wfh-b3", 3)}
    {F("wfh-b8", 8)}
    {F("wfh-b22", 22)}
    <radialGradient id="wfh-vig" cx="50%" cy="50%" r="72%">
      <stop offset="38%" stopColor="#000" stopOpacity={0} />
      <stop offset="100%" stopColor="#000" stopOpacity={0.95} />
    </radialGradient>
    <radialGradient id="wfh-beat" cx="50%" cy="50%" r="70%">
      <stop offset="30%" stopColor="#120000" stopOpacity={0} />
      <stop offset="100%" stopColor="#1c0202" stopOpacity={1} />
    </radialGradient>
    <linearGradient id="wfh-band" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#000" stopOpacity={0.88} />
      <stop offset="62%" stopColor="#000" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#000" stopOpacity={0} />
    </linearGradient>
  </>
);

// ---------------------------------------------------------------- text helpers
/** Impact advance widths (em), measured from C:\Windows\Fonts\impact.ttf */
const IW: Record<string, number> = {
  A: 0.508, B: 0.552, C: 0.554, D: 0.553, E: 0.416, F: 0.398, G: 0.551, H: 0.555, I: 0.288, J: 0.331, K: 0.537, L: 0.38, M: 0.717,
  N: 0.542, O: 0.546, P: 0.502, Q: 0.546, R: 0.539, S: 0.517, T: 0.461, U: 0.547, V: 0.523, W: 0.814, X: 0.482, Y: 0.473, Z: 0.397,
  "0": 0.536, "1": 0.381, "2": 0.502, "3": 0.53, "4": 0.5, "5": 0.537, "6": 0.542, "7": 0.392, "8": 0.535, "9": 0.542,
  " ": 0.176, ".": 0.185, ",": 0.168, "!": 0.27, "?": 0.525, "'": 0.185, "-": 0.294,
};
const iw = (s: string, fs: number, ls = 0) => [...s].reduce((w, c) => w + fs * (IW[c] ?? 0.5) + ls, 0) - ls;
const scaleAt = (x: number, y: number, sx: number, sy = sx) =>
  `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${(-x).toFixed(1)} ${(-y).toFixed(1)})`;
/** pop scale 0.55 -> 1.06 -> 1 over n frames */
const popK = (u: number, n = 6) => {
  const v = clamp(u / n);
  return v < 0.6 ? lerp(0.55, 1.06, ease.out(v / 0.6)) : lerp(1.06, 1, ease.inOut((v - 0.6) / 0.4));
};
const outline = { stroke: "#000", strokeLinejoin: "round" as const, paintOrder: "stroke" as const };
const CAP = 0.79; // Impact cap height (em): baseline = centre + CAP/2 * fs

// ---------------------------------------------------------------- TITLE
type Tri = readonly [string, string, string];
const TITLE_Y = 172, TITLE_FS = 112, TITLE_LS = 3, TITLE_MAXW = 980;
const titleFs = (p: Tri) => Math.min(TITLE_FS, TITLE_FS * TITLE_MAXW / iw(p.join(""), TITLE_FS, TITLE_LS));
const TitleText: React.FC<{ p: Tri; sy: number; op: number }> = ({ p, sy, op }) => {
  if (op <= 0.001 || sy <= 0.001) return null;
  const fs = titleFs(p), cy = TITLE_Y - fs * CAP / 2;
  const txt = { x: 540, y: TITLE_Y, textAnchor: "middle" as const, fontFamily: IMPACT, fontSize: fs, letterSpacing: TITLE_LS };
  return (
    <g opacity={op} transform={scaleAt(540, cy, 1, sy)}>
      <text {...txt} fill="#000" opacity={0.7} filter="url(#wfh-b8)" transform="translate(0 6)">{p.join("")}</text>
      <text {...txt} filter="url(#wfh-b8)" opacity={0.95}>
        <tspan fill="transparent">{p[0]}</tspan><tspan fill={RED}>{p[1]}</tspan><tspan fill="transparent">{p[2]}</tspan>
      </text>
      <text {...txt} strokeWidth={10} {...outline}>
        <tspan fill={WHITE}>{p[0]}</tspan><tspan fill={RED_TXT}>{p[1]}</tspan><tspan fill={WHITE}>{p[2]}</tspan>
      </text>
    </g>
  );
};
/** flip: the old title folds shut (scaleY 1 -> 0, 4 f), the new one springs open (0 -> 1.08 -> 1, 7 f) */
const flipOut = (t: number, at: number) => 1 - ease.in(clamp((t - (at - 4)) / 4));
const flipIn = (t: number, at: number) => {
  if (t < at) return 0;
  const v = clamp((t - at) / 7);
  return v < 0.6 ? lerp(0.2, 1.08, ease.out(v / 0.6)) : lerp(1.08, 1, ease.inOut((v - 0.6) / 0.4));
};
export const Title: React.FC<{ t: number }> = ({ t }) => {
  const back = LOOP_AT + 4; // TITLE_2 -> TITLE_1 again, done by ~761 (779 == 0)
  let s1: number, s2: number;
  if (t < B.whichOne - 4) { s1 = 1; s2 = 0; }
  else if (t < back - 4) { s1 = t < B.whichOne ? flipOut(t, B.whichOne) : 0; s2 = flipIn(t, B.whichOne); }
  else { s2 = t < back ? flipOut(t, back) : 0; s1 = flipIn(t, back); }
  return (
    <g>
      <rect x={-20} y={-20} width={1120} height={330} fill="url(#wfh-band)" opacity={0.75} />
      <TitleText p={TITLE_1} sy={s1} op={1} />
      <TitleText p={TITLE_2} sy={s2} op={1} />
    </g>
  );
};

// ---------------------------------------------------------------- NAME TAGS (on the rock face just below each character's feet)
/** pop frames, left to right along the rope, inside the wide intro (10-50) */
export const TAG_POP: Record<Who, number> = { motivation: 10, discipline: 17, unfocused: 24, overthinking: 31, talent: 38, excuses: 45 };
/** two staggered rows: neighbours along the rope alternate so they never touch */
const TAG_ROW: Record<Who, 0 | 1> = { motivation: 0, discipline: 1, unfocused: 0, overthinking: 0, talent: 1, excuses: 0 };
const TAG_WFS = 50, TAG_LS = 1.4; // world font size (screen = TAG_WFS * zoom, clamped 28..42)
const tagFs = (t: number) => clamp(TAG_WFS * camAt(t).z, 34, 44);
/** 688..905: DISCIPLINE hangs (and the struggle 816-872 after MOTIVATION grabs the rope) below the left lip; the rope from the lip (x ~505-560, y 1000) down to his hands must stay visible.
 *  Screen region of that stretch (world x 470..his hands, y 975..below his hands) + how strongly it is enforced. */
const HANG: [number, number] = [688, 905];
const hangEnv = (t: number) => sm(HANG[0], HANG[0] + 8, t) * (1 - sm(HANG[1] - 8, HANG[1], t));
const hangRegion = (t: number): Region | null => {
  if (hangEnv(t) <= 0) return null;
  const d = actorsAt(t).find((x) => x.who === "discipline");
  if (!d) return null;
  const h = headAt("discipline", t);
  const hands = gripsAt(t).find((g) => g.who === "discipline")?.hands ?? [];
  const xs = [d.f.x, h.x, ...hands.map((q) => q[0])].filter(Number.isFinite), ys = [h.y, ...hands.map((q) => q[1])].filter(Number.isFinite);
  const a = toScreen(t, [470, 975]), b = toScreen(t, [Math.max(610, ...xs.map((x) => x + 30)), Math.max(1100, ...ys.map((y) => y + 50))]);
  return { x0: a[0], y0: a[1], x1: b[0], y1: b[1] };
};
/** 806..905: the rope from MOTIVATION's hands to the left lip (the struggle): bubbles stay off it (tags on the rock face stay) */
const ROPE_SPAN: [number, number] = [806, 905];
const ropeSpanRegion = (t: number): Region | null => {
  if (t < ROPE_SPAN[0] || t > ROPE_SPAN[1]) return null;
  const m = actorsAt(t).find((x) => x.who === "motivation");
  if (!m) return null;
  const hands = gripsAt(t).find((g) => g.who === "motivation")?.hands ?? [];
  const xs = [m.f.x, ...hands.map((q) => q[0])].filter(Number.isFinite), ys = [ROPE_Y, ...hands.map((q) => q[1])].filter(Number.isFinite);
  const a = toScreen(t, [Math.min(...xs) - 30, Math.min(...ys) - 40]), b = toScreen(t, [LIP.x1 + 20, TOP_Y + 15]);
  return { x0: a[0], y0: a[1], x1: b[0], y1: b[1] };
};
const overlapArea = (r: Region, q: Region) => Math.max(0, Math.min(r.x1, q.x1) - Math.max(r.x0, q.x0)) * Math.max(0, Math.min(r.y1, q.y1) - Math.max(r.y0, q.y0));
/** keep a tag fully on screen while its owner's feet are on screen; once the feet leave, the tag leaves with them */
const keepIn = (x: number, w: number, foot = x) => {
  const c = clamp(x, 10 + w / 2, 1070 - w / 2);
  const out = Math.max(0, -foot, foot - 1080);
  return lerp(c, x, sm(0, 80, out));
};
type TagL = { who: Who; box: Box; foot: V; vis: number; pop: number; fs: number };
const tagLayout = (t: number): TagL[] => {
  const fs = tagFs(t), hh = fs * 1.34, gapTop = fs * 0.32, rowGap = fs * 0.2, m = fs * 0.3;
  const acts = actorsAt(t);
  const out: TagL[] = [];
  for (const a of acts) {
    const who = a.who, f = a.f;
    if (!(who in LABEL) || !Number.isFinite(f.x) || !Number.isFinite(f.y)) continue; // (robust while the casts are reworked)
    const top = toScreen(t, [f.x, TOP_Y]);
    const foot = toScreen(t, [f.x, Math.min(f.y, TOP_Y)]);
    const w = iw(LABEL[who], fs, TAG_LS) + fs * 0.8;
    const row = TAG_ROW[who];
    const box: Box = { cx: keepIn(top[0], w), cy: top[1] + gapTop + hh / 2 + row * (hh + rowGap), w, h: hh };
    const pop = t - TAG_POP[who];
    // falling below the pillar top: a short fade, then hidden
    const vis = pop < 0 ? 0 : sm(0, 3, pop) * clamp(f.op) * (1 - sm(TOP_Y + 20, TOP_Y + 100, f.y)) * sm(270, 320, box.cy - hh / 2); // never under the title band
    out.push({ who, box, foot, vis, pop, fs });
  }
  // same row: relax overlaps sideways (weighted by visibility so a popping / fading tag glides the others)
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const p = out[i], q = out[j];
      if (TAG_ROW[p.who] !== TAG_ROW[q.who] || p.vis <= 0.001 || q.vis <= 0.001) continue;
      const [l, r] = p.box.cx <= q.box.cx ? [p, q] : [q, p];
      const need = l.box.w / 2 + r.box.w / 2 + m - (r.box.cx - l.box.cx);
      if (need <= 0) continue;
      const wl = r.vis / (l.vis + r.vis), wr = l.vis / (l.vis + r.vis);
      l.box.cx -= need * wl; r.box.cx += need * wr;
    }
    for (const g of out) g.box.cx = keepIn(g.box.cx, g.box.w, g.foot[0]);
  }
  // while DISCIPLINE hangs: any tag on the rope stretch at the lip fades out
  const hr = hangRegion(t);
  if (hr) { const e = hangEnv(t); for (const g of out) g.vis *= 1 - e * sm(0, 0.15, overlapArea(reg(g.box), hr) / (g.box.w * g.box.h)); }
  return out;
};
const TagView: React.FC<{ l: TagL; t: number }> = ({ l, t }) => {
  const op = l.vis * loopOut(t);
  if (op <= 0.003) return null;
  const { box, foot, fs } = l, col = TAG_COL[l.who];
  const r = reg(box);
  if (r.x1 < -20 || r.x0 > 1100 || r.y1 < -20 || r.y0 > 1940) return null;
  const s = fs / 34;
  const px = clamp(foot[0], r.x0 + 12 * s, r.x1 - 12 * s);
  const k = popK(l.pop, 6);
  return (
    <g opacity={op} transform={scaleAt(px, r.y0, k)}>
      {r.y0 - foot[1] > 10 * s && <line x1={px} y1={r.y0 - 6 * s} x2={px} y2={foot[1] + 3 * s} stroke={col} strokeWidth={2 * s} opacity={0.5} strokeLinecap="round" />}
      <rect x={r.x0 - 4} y={r.y0 - 2} width={box.w + 8} height={box.h + 8} rx={box.h * 0.32} fill="#000" opacity={0.5} filter="url(#wfh-b8)" />
      <path d={`M${px - 8 * s} ${r.y0 + 1} L${px} ${r.y0 - 8 * s} L${px + 8 * s} ${r.y0 + 1} Z`} fill={BOX} stroke={col} strokeWidth={1.6 * s} strokeOpacity={0.7} strokeLinejoin="round" />
      <rect x={r.x0} y={r.y0} width={box.w} height={box.h} rx={box.h * 0.28} fill={BOX} fillOpacity={0.9} stroke={col} strokeOpacity={0.7} strokeWidth={2 * s} />
      <rect x={px - 7 * s} y={r.y0 - 1} width={14 * s} height={4 * s} fill={BOX} />
      <text x={box.cx} y={box.cy + fs * CAP / 2} textAnchor="middle" fontFamily={IMPACT} fontSize={fs} letterSpacing={TAG_LS} fill={col}>{LABEL[l.who]}</text>
    </g>
  );
};

// ---------------------------------------------------------------- SPEECH BUBBLES
type Line = (typeof LINES)[number];
const BFS = 62, BLS = 1.6, PADX = 34, LINE_H = 1.08;
/** split a long line at a sentence break (or the middle space) */
const linesOf = (s: string): string[] => {
  if (iw(s, BFS, BLS) < 560) return [s];
  const dot = s.indexOf(". ");
  if (dot > 0) return [s.slice(0, dot + 1), s.slice(dot + 2)];
  const sp = [...s].map((c, i) => (c === " " ? i : -1)).filter((i) => i > 0);
  const mid = sp.reduce((a, i) => (Math.abs(i - s.length / 2) < Math.abs(a - s.length / 2) ? i : a), sp[0]);
  return [s.slice(0, mid), s.slice(mid + 1)];
};
const dimsOf = (l: Line) => {
  const ls = linesOf(l.text);
  return { ls, w: Math.max(...ls.map((x) => iw(x, BFS, BLS))) + 2 * PADX, h: BFS * (CAP + 0.62) + (ls.length - 1) * BFS * LINE_H };
};
const flagRegion = (t: number): Region => {
  const z = camAt(t).z, [x, y] = toScreen(t, [FLAG_X(t), ROPE_Y]);
  return { x0: x - 70 * z, y0: y - 120 * z, x1: x + 70 * z, y1: y + 40 * z };
};
type BubL = { l: Line; box: Box; a: V; ls: string[] };
/** the active line (ONE bubble at a time): centred above the speaker's head, lifted off the rope flag + tags, kept below the title */
const resolveBubbles = (t: number): BubL[] => {
  const done: BubL[] = [];
  for (const l of LINES) {
    if (t < l.a || t > l.b) continue;
    if (!actorsAt(t).some((x) => x.who === l.who)) continue;
    const h = headAt(l.who, t);
    if (!Number.isFinite(h.x) || !Number.isFinite(h.top)) continue;
    const a = toScreen(t, [h.x, h.top]);
    const { ls, w, h: bh } = dimsOf(l);
    const box: Box = { cx: clamp(a[0], 16 + w / 2, 1064 - w / 2), cy: a[1] - 34 - bh / 2, w, h: bh };
    // hanging DISCIPLINE ("ONE MORE."): the bubble goes to the LEFT of the rope stretch, at head height, over the rock face
    const hr = l.who === "discipline" ? hangRegion(t) : null;
    if (hr) {
      box.cx = clamp(hr.x0 - 22 - w / 2, 16 + w / 2, 1064 - w / 2);
      box.cy = clamp(toScreen(t, [h.x, h.y])[1], hr.y0 + bh / 2 + 70, 1890 - bh / 2);
      done.push({ l, box, a: toScreen(t, [h.x - h.r, h.y]), ls });
      continue;
    }
    const m = 12;
    const keep = [l.who !== "discipline" ? hangRegion(t) : null, ropeSpanRegion(t)].filter((r): r is Region => !!r);
    const ups = [flagRegion(t), ...keep, ...tagLayout(t).filter((g) => g.vis > 0.2).map((g) => reg(g.box))];
    for (let pass = 0; pass < 2; pass++) for (const q of ups) {
      const r = reg(box);
      const ox = Math.min(r.x1, q.x1 + m) - Math.max(r.x0, q.x0 - m);
      if (ox > 0 && r.y1 > q.y0 - m && r.y0 < q.y1 + m) box.cy -= (r.y1 - (q.y0 - m)) * sm(0, 36, ox);
    }
    box.cy = clamp(box.cy, TOP_SAFE + bh / 2, 1890 - bh / 2);
    // still on a keep-out (pinned under the title): slide sideways away from it
    for (const q of keep) {
      const r = reg(box);
      const ox = Math.min(r.x1, q.x1 + m) - Math.max(r.x0, q.x0 - m), oy = Math.min(r.y1, q.y1 + m) - Math.max(r.y0, q.y0 - m);
      if (ox <= 0 || oy <= 0) continue;
      const dir = box.cx >= (q.x0 + q.x1) / 2 ? 1 : -1;
      box.cx = clamp(box.cx + dir * ox, 16 + w / 2, 1064 - w / 2);
    }
    done.push({ l, box, a, ls });
  }
  return done;
};
const redSplit = (s: string, red: string): [string, string, string] => {
  const m = new RegExp(`\\b${red}\\b`).exec(s);
  return m ? [s.slice(0, m.index), red, s.slice(m.index + red.length)] : [s, "", ""];
};
const BubbleView: React.FC<{ b: BubL; t: number; part: "tail" | "body" }> = ({ b, t, part }) => {
  const { l, box, ls } = b;
  const { cx, cy, w, h } = box;
  const op = sm(l.a, l.a + 2, t) * (1 - sm(l.b - 5, l.b, t)) * loopOut(t);
  if (op <= 0.003) return null;
  const tip: V = [clamp(b.a[0], 14, 1066), clamp(b.a[1], 14, 1906)];
  const below = tip[1] < cy; // the anchor is above the bubble (pinned under the title)
  // side tail: the anchor is beside the bubble at about its height (hanging DISCIPLINE)
  const side = Math.abs(tip[1] - cy) < h && Math.abs(tip[0] - cx) > w / 2 + 10 ? Math.sign(tip[0] - cx) : 0;
  const baseY = side ? cy : below ? cy - h / 2 + 2 : cy + h / 2 - 2;
  const sideX = cx + side * (w / 2 - 2);
  const tipG: V = side ? [tip[0] - side * 8, tip[1]] : [tip[0], below ? tip[1] + 8 : tip[1] - 8];
  const bx = side ? sideX : clamp(lerp(cx, tip[0], 0.75), cx - w / 2 + 30, cx + w / 2 - 30);
  const k = popK(t - l.a, 6);
  const tail = side
    ? `M${sideX} ${cy - 14} L${tipG[0]} ${tipG[1]} L${sideX} ${cy + 14} Z`
    : `M${bx - 16} ${baseY} L${tipG[0]} ${tipG[1]} L${bx + 16} ${baseY} Z`;
  const joint = side
    ? `M${sideX - side * 3} ${cy - 12} L${lerp(sideX, tipG[0], 0.18)} ${lerp(cy, tipG[1], 0.18)} L${sideX - side * 3} ${cy + 12} Z`
    : `M${bx - 14} ${baseY + (below ? 3 : -3)} L${lerp(bx, tipG[0], 0.18)} ${lerp(baseY, tipG[1], 0.18)} L${bx + 14} ${baseY + (below ? 3 : -3)} Z`;
  // only the one red keyword (first line that contains it)
  let used = false;
  const rows = ls.map((s) => { if (used) return [s, "", ""] as const; const r = redSplit(s, l.red); if (r[1]) used = true; return r; });
  const y0 = cy - ((ls.length - 1) * BFS * LINE_H) / 2 + BFS * CAP / 2;
  const txt = { textAnchor: "middle" as const, fontFamily: IMPACT, fontSize: BFS, letterSpacing: BLS };
  return (
    <g opacity={op} transform={scaleAt(bx, baseY, k)}>
      {part === "tail" && <>
        <rect x={cx - w / 2 - 8} y={cy - h / 2 - 4} width={w + 16} height={h + 16} rx={h * 0.34} fill="#000" opacity={0.6} filter="url(#wfh-b8)" />
        <path d={tail} fill={BOX} stroke={WHITE} strokeOpacity={0.85} strokeWidth={3} strokeLinejoin="round" />
      </>}
      {part === "body" && <>
        <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={Math.min(h * 0.34, 34)} fill={BOX} fillOpacity={0.94} stroke={WHITE} strokeOpacity={0.85} strokeWidth={3} />
        <path d={joint} fill={BOX} />
        {rows.map((r, i) => (
          <g key={i}>
            {r[1] && <text {...txt} x={cx} y={y0 + i * BFS * LINE_H} filter="url(#wfh-b8)" opacity={0.9}>
              <tspan fill="transparent">{r[0]}</tspan><tspan fill={RED}>{r[1]}</tspan><tspan fill="transparent">{r[2]}</tspan>
            </text>}
            <text {...txt} x={cx} y={y0 + i * BFS * LINE_H}>
              <tspan fill={WHITE}>{r[0]}</tspan>{r[1] && <tspan fill={RED_TXT}>{r[1]}</tspan>}{r[2] && <tspan fill={WHITE}>{r[2]}</tspan>}
            </text>
          </g>
        ))}
      </>}
    </g>
  );
};
const Bubbles: React.FC<{ t: number; part: "tail" | "body" }> = ({ t, part }) => {
  if (!LINES.some((l) => t >= l.a && t <= l.b)) return null;
  const vis = resolveBubbles(t).filter(({ l }) => t >= l.a && t <= l.b);
  return <g>{vis.map((d, i) => <BubbleView key={i} b={d} t={t} part={part} />)}</g>;
};
const Tags: React.FC<{ t: number }> = ({ t }) => {
  if (t < TAG_POP.motivation || t > LOOP_AT + 9) return null;
  return <g>{tagLayout(t).map((l) => <TagView key={l.who} l={l} t={t} />)}</g>;
};

// ---------------------------------------------------------------- SILENCE: slow vignette + a faint heartbeat
const BEAT = 26; // ~69 bpm, "lub" + "dub" 7 f later
/** heartbeat frames ("lub", "dub") inside the silence, for the audio agent */
export const HEARTBEATS: number[] = (() => {
  const r: number[] = [];
  for (let f = SILENCE[0] + 10; f < SILENCE[1] - 4; f += BEAT) { r.push(f); if (f + 7 < SILENCE[1] - 2) r.push(f + 7); }
  return r;
})();
const SilenceVignette: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SILENCE;
  if (t < a || t > b + 3) return null;
  const env = sm(a, a + 40, t) * (1 - sm(b - 1, b + 3, t));
  let pulse = 0;
  for (const f of HEARTBEATS) { const d = t - f; if (d >= -1 && d < 14) pulse = Math.max(pulse, (HEARTBEATS.indexOf(f) % 2 ? 0.65 : 1) * Math.exp(-Math.max(0, d) / 3.2) * sm(-1, 0.5, d)); }
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#wfh-vig)" opacity={0.72 * env} />
      <rect x={0} y={0} width={1080} height={1920} fill="url(#wfh-beat)" opacity={0.55 * env * pulse} />
    </g>
  );
};

// ---------------------------------------------------------------- TYPED CAPTION (lower third)
const CAP_FS = 52, CAP_LS = 1.5, CAP_ADV = 0.6 * CAP_FS + CAP_LS; // Courier New Bold advances 0.6 em
export const CAPTION_YS = [1400, 1478];
const GOLD_WORDS = "NEVER LET GO";
const CUR_ON = B.caption1[0] - 6;
const typed = (len: number, a: number, b: number, t: number) => (t < a ? 0 : Math.min(len, Math.floor(((t - a) * len) / (b - a) + 1e-6) + 1));
/** frames a character appears (typewriter key SFX) */
export const typeFrames = (s: string, a: number, b: number) => [...s].map((_, i) => Math.ceil(a + (i * (b - a)) / s.length));
const Caption: React.FC<{ t: number }> = ({ t }) => {
  if (t < CUR_ON || t > LOOP_AT + 9) return null;
  const n1 = typed(CAPTION_1.length, B.caption1[0], B.caption1[1], t);
  const n2 = typed(CAPTION_2.length, B.caption2[0], B.caption2[1], t);
  const xOf = (s: string) => 540 - (s.length * CAP_ADV - CAP_LS) / 2;
  const [y1, y2] = CAPTION_YS;
  const typing = (t >= B.caption1[0] && t <= B.caption1[1]) || (t >= B.caption2[0] && t <= B.caption2[1]);
  const blinkOn = typing || Math.floor((t - CUR_ON) / 8) % 2 === 0;
  const on2 = t >= B.caption2[0];
  const curX = on2 ? xOf(CAPTION_2) + n2 * CAP_ADV : xOf(CAPTION_1) + n1 * CAP_ADV;
  const curY = on2 ? y2 : y1;
  const plateW = CAPTION_2.length * CAP_ADV + 120;
  const plateH = lerp(118, 196, sm(B.caption2[0] - 4, B.caption2[0] + 2, t));
  const gi = CAPTION_2.indexOf(GOLD_WORDS);
  const seg2 = [CAPTION_2.slice(0, gi), GOLD_WORDS, CAPTION_2.slice(gi + GOLD_WORDS.length)];
  const spans = (glow: boolean) => {
    let left = n2;
    return seg2.map((q, j) => {
      const k = Math.max(0, Math.min(q.length, left)); left -= k;
      const gold = j === 1;
      return <tspan key={j} fill={glow ? (gold ? GOLD : "transparent") : gold ? GOLD_TXT : WHITE}>{q.slice(0, k)}</tspan>;
    });
  };
  const txt = { fontFamily: MONO, fontWeight: 700, fontSize: CAP_FS, letterSpacing: CAP_LS } as const;
  return (
    <g opacity={loopOut(t)}>
      <rect x={540 - plateW / 2} y={y1 - 70} width={plateW} height={plateH} rx={44} fill="#000" opacity={0.72 * sm(CUR_ON, CUR_ON + 6, t)} filter="url(#wfh-b22)" />
      {n1 > 0 && <text x={xOf(CAPTION_1)} y={y1} {...txt} fill={WHITE} strokeWidth={6} {...outline}>{CAPTION_1.slice(0, n1)}</text>}
      {n2 > 0 && <text x={xOf(CAPTION_2)} y={y2} {...txt} filter="url(#wfh-b8)" opacity={0.9}>{spans(true)}</text>}
      {n2 > 0 && <text x={xOf(CAPTION_2)} y={y2} {...txt} strokeWidth={6} {...outline}>{spans(false)}</text>}
      {blinkOn && <rect x={curX + 4} y={curY - CAP_FS * 0.72} width={CAP_FS * 0.48} height={CAP_FS * 0.86} fill={WHITE} opacity={0.92} />}
    </g>
  );
};

// ---------------------------------------------------------------- the whole HUD
export const Hud: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <SilenceVignette t={t} />
    <Title t={t} />
    <Bubbles t={t} part="tail" />
    <Tags t={t} />
    <Bubbles t={t} part="body" />
    <Caption t={t} />
  </g>
);

/** frames where text pops (for the audio agent / integrator SFX) */
export const TEXT_POPS = {
  tags: Object.values(TAG_POP),
  bubbles: LINES.map((l) => l.a),
  titleFlip: [B.whichOne, LOOP_AT + 4],
  cursorOn: CUR_ON,
  caption1Keys: typeFrames(CAPTION_1, B.caption1[0], B.caption1[1]),
  caption2Keys: typeFrames(CAPTION_2, B.caption2[0], B.caption2[1]),
  heartbeats: HEARTBEATS,
};
