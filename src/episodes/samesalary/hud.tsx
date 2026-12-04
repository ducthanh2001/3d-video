// SAME SALARY. TWO COUPLES.  HUD (agent HUD). SCREEN coords (1080x1920), every element a pure function of t.
// Style = samedebt/hud.tsx: thin wide-spaced title, bold lane labels + small coloured sub-label, dark speech bubbles with one
// coloured keyword (red = blame, gold = ownership), a small rolling DAY / MONTH ticker, end cards, the typed mono caption with a
// block cursor, a silence vignette and a warm edge flash on the FIX lane at the drop.
// Markup in strings: {r:WORD} red, {g:WORD} gold.
//
// Screen regions (keep world text out of them while they show):
//   title     x 60..1020, y 52..240                     frame 0..end (stays through the loop)
//   labels    lane-local x 30..500, y 38..152            from B.labels (84) to LOOP_AT
//   ticker    lane-local x 800..1060, y 16..80           whole film (rolls back to DAY 1 at LOOP_AT, seamless with frame 0)
//   cards     lane-local x 14..640, y 160..372           B.cards[0] (486) .. LOOP_AT (left upper half: clear of bucket + dream house)
//   caption   screen x 150..930, y 940..1130             504..LOOP_AT (lane seam: EARN floor strip + FIX wall above the house)
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import {
  B, BUCKET, CAPTION_1, CAPTION_2, CARDS, DROP, GOLD, LANES, LANE_H, LANE_W, LOOP_AT, LaneId, MONO, PLATE, RED, SANS,
  SILENCE, TITLE, WARM, WHITE, sm, tickerAt,
} from "./tl";
import { toScreen } from "./cam";
import { headAt } from "./cast";

const RED_TXT = "#ff5a4e";
const GOLD_TXT = "#ffd36e";
const BOX = "#0b0b0f";
const BOX_OP = 0.93;
type Region = { x0: number; y0: number; x1: number; y1: number };
/** everything but the title (and the ticker, which rolls back to DAY 1 by itself) fades out from LOOP_AT */
const loopOut = (t: number) => 1 - sm(LOOP_AT, LOOP_AT + 9, t);

// ---------------------------------------------------------------- defs
const F = (id: string, sd: number) => (
  <filter id={id} filterUnits="userSpaceOnUse" x={-400} y={-400} width={1880} height={2720}><feGaussianBlur stdDeviation={sd} /></filter>
);
export const HudDefs: React.FC = () => (
  <>
    {F("ssh-b4", 4)}
    {F("ssh-b10", 10)}
    {F("ssh-b24", 24)}
    <radialGradient id="ssh-vig" cx="50%" cy="50%" r="75%">
      <stop offset="45%" stopColor="#000" stopOpacity={0} />
      <stop offset="100%" stopColor="#000" stopOpacity={0.92} />
    </radialGradient>
    <linearGradient id="ssh-bandT" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#000" stopOpacity={0.9} />
      <stop offset="75%" stopColor="#000" stopOpacity={0.5} />
      <stop offset="100%" stopColor="#000" stopOpacity={0} />
    </linearGradient>
    <clipPath id="ssh-clip-fix"><rect x={0} y={LANES.fix.y0} width={LANE_W} height={LANE_H} /></clipPath>
    <clipPath id="ssh-tk-earn"><rect x={760} y={LANES.earn.y0 + 25} width={320} height={50} /></clipPath>
    <clipPath id="ssh-tk-fix"><rect x={760} y={LANES.fix.y0 + 25} width={320} height={50} /></clipPath>
  </>
);

// ---------------------------------------------------------------- text helpers
const KEY: Record<string, string> = { r: RED_TXT, g: GOLD_TXT };
const KEY_GLOW: Record<string, string> = { r: RED, g: GOLD };
type Part = { w: string; k: string };
const parts = (s: string): Part[] => s.split(/(\{[rg]:[^}]+\})/).filter(Boolean).map((q) => (q.startsWith("{") ? { w: q.slice(3, -1), k: q[1] } : { w: q, k: "" }));
const plain = (s: string) => parts(s).map((p) => p.w).join("");
// approximate Segoe UI Bold advance widths (em), caps
const SW: Record<string, number> = {
  A: 0.7, B: 0.64, C: 0.64, D: 0.74, E: 0.55, F: 0.53, G: 0.73, H: 0.75, I: 0.3, J: 0.42, K: 0.65, L: 0.52, M: 0.93, N: 0.77, O: 0.78,
  P: 0.62, Q: 0.78, R: 0.65, S: 0.58, T: 0.59, U: 0.74, V: 0.68, W: 1.02, X: 0.66, Y: 0.62, Z: 0.6, " ": 0.27, ".": 0.27, ",": 0.27,
  "!": 0.31, "?": 0.48, "+": 0.68, "−": 0.68, "-": 0.4, "$": 0.6, "'": 0.25,
};
const sw = (s: string, fs: number, ls = 0) => [...s].reduce((w, c) => w + fs * (SW[c] ?? 0.6) + ls, 0);
const scaleAt = (x: number, y: number, sx: number, sy = sx) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${(-x).toFixed(1)} ${(-y).toFixed(1)})`;
/** pop scale 0.6 -> 1.05 -> 1 over n frames */
const popK = (u: number, n = 6) => {
  const v = clamp(u / n);
  return v < 0.6 ? lerp(0.6, 1.05, ease.out(v / 0.6)) : lerp(1.05, 1, ease.inOut((v - 0.6) / 0.4));
};
const outline = { stroke: "#000", strokeLinejoin: "round" as const, paintOrder: "stroke" as const };

// ---------------------------------------------------------------- TITLE (two lines, thin, wide-spaced; frame 0 .. end)
const TITLE_L1 = TITLE.slice(0, TITLE.indexOf(".") + 1); // "SAME SALARY."
const TITLE_L2 = TITLE.slice(TITLE.indexOf(".") + 2);   // "TWO COUPLES."
export const Title: React.FC = () => {
  const txt = { textAnchor: "middle" as const, fontFamily: SANS, fontWeight: 300, fontSize: 86, letterSpacing: 9, fill: WHITE, strokeWidth: 6, ...outline };
  return (
    <g>
      <rect x={-20} y={-20} width={1120} height={290} fill="url(#ssh-bandT)" opacity={0.8} />
      <text x={540} y={134} {...txt}>{TITLE_L1}</text>
      <text x={540} y={232} {...txt}>{TITLE_L2}</text>
    </g>
  );
};

// ---------------------------------------------------------------- LANE LABELS (from B.labels)
const LABELS: Record<LaneId, { main: string; sub: string; color: string }> = {
  earn: { main: "EARN MORE", sub: "blame each other", color: RED_TXT },
  fix: { main: "FIX THE LEAKS", sub: "together", color: WARM },
};
const LABEL_X = 44, LABEL_MAIN_Y = 96, LABEL_SUB_Y = 140; // lane-local baselines
const LaneLabel: React.FC<{ t: number; lane: LaneId }> = ({ t, lane }) => {
  if (t < B.labels) return null;
  const p = ease.out(clamp((t - B.labels) / 10)), p2 = ease.out(clamp((t - B.labels - 4) / 10));
  const L = LABELS[lane], y0 = LANES[lane].y0;
  return (
    <g opacity={loopOut(t)}>
      <text x={LABEL_X - 26 * (1 - p)} y={y0 + LABEL_MAIN_Y} opacity={p} fontFamily={SANS} fontWeight={800} fontSize={64} letterSpacing={3} fill={WHITE} strokeWidth={7} {...outline}>{L.main}</text>
      <text x={LABEL_X + 3 - 26 * (1 - p2)} y={y0 + LABEL_SUB_Y} opacity={p2} fontFamily={SANS} fontWeight={600} fontSize={38} letterSpacing={1.5} fill={L.color} strokeWidth={6} {...outline}>{L.sub}</text>
    </g>
  );
};
const labelRegion = (lane: LaneId): Region => ({ x0: 30, y0: LANES[lane].y0 + 38, x1: lane === "earn" ? 400 : 500, y1: LANES[lane].y0 + 152 });

// ---------------------------------------------------------------- TICKER (top-right of each lane; digits roll up)
const TK_FS = 36, TK_ADV = 0.6 * TK_FS + 2, TK_X1 = 1046, TK_Y = 62, ROLL = 5;
const splitTk = (s: string) => { const i = s.lastIndexOf(" "); return { w: s.slice(0, i), n: s.slice(i + 1) }; };
const tkW = (s: string) => s.length * TK_ADV - 2;
/** x of the word when the number is n */
const tkWordX = (w: string, n: string) => TK_X1 - tkW(n) - TK_ADV * 0.6 - tkW(w);
const Ticker: React.FC<{ t: number; lane: LaneId }> = ({ t, lane }) => {
  const cur = tickerAt(lane, t);
  let c = -1; // frames since the last change (inside the roll window)
  for (let k = 1; k <= ROLL; k++) if (tickerAt(lane, t - k) !== cur) { c = k - 1; break; }
  const prev = c >= 0 ? tickerAt(lane, t - c - 1) : cur;
  const u = c >= 0 ? ease.out((c + 1) / (ROLL + 1)) : 1;
  const A = splitTk(cur), P0 = splitTk(prev);
  const y = LANES[lane].y0 + TK_Y;
  const txt = { fontFamily: MONO, fontWeight: 700, fontSize: TK_FS, letterSpacing: 2, strokeWidth: 5, ...outline };
  const H = TK_FS * 1.4;
  const wordX = tkWordX(A.w, A.n);
  const col = lane === "earn" ? "#ffc9c4" : "#ffe0b0";
  return (
    <g>
      <rect x={wordX - 16} y={y - TK_FS + 1} width={TK_X1 - wordX + 30} height={TK_FS + 12} rx={10} fill="#000" opacity={0.5} />
      <g clipPath={`url(#ssh-tk-${lane})`}>
        {A.w !== P0.w ? (
          <>
            <text x={tkWordX(P0.w, P0.n)} y={y - H * u} fill={col} opacity={1 - u} {...txt}>{prev}</text>
            <text x={wordX} y={y + H * (1 - u)} fill={col} {...txt}>{cur}</text>
          </>
        ) : (
          <>
            <text x={wordX} y={y} fill={col} {...txt}>{A.w}</text>
            {c >= 0 && <text x={TK_X1 - tkW(P0.n)} y={y - H * u} fill={WHITE} opacity={1 - u} {...txt}>{P0.n}</text>}
            <text x={TK_X1 - tkW(A.n)} y={y + (c >= 0 ? H * (1 - u) : 0)} fill={WHITE} {...txt}>{A.n}</text>
          </>
        )}
      </g>
    </g>
  );
};
const tickerRegion = (lane: LaneId): Region => ({ x0: 800, y0: LANES[lane].y0 + 16, x1: 1060, y1: LANES[lane].y0 + 80 });

// ---------------------------------------------------------------- BUBBLES
type Mood = "neutral" | "angry" | "calm";
type Line = { a: number; b: number; s: string; lane: LaneId; who: ("man" | "woman")[]; mood: Mood };
const LINES: Line[] = ([
  { a: B.whereDidItGo[0], b: B.whereDidItGo[1], s: "WHERE DID IT GO?", lane: "earn", who: ["man", "woman"], mood: "neutral" },
  { a: B.whereDidItGo[0], b: B.whereDidItGo[1], s: "WHERE DID IT GO?", lane: "fix", who: ["man", "woman"], mood: "neutral" },
  { a: B.yourTakeout[0], b: B.yourTakeout[1], s: "{r:YOUR} TAKEOUT!", lane: "earn", who: ["woman"], mood: "angry" },
  { a: B.yourApps[0], b: B.yourApps[1], s: "{r:YOUR} APPS!", lane: "earn", who: ["man"], mood: "angry" },
  { a: B.needMore[0], b: B.needMore[1], s: "WE NEED {r:MORE} MONEY.", lane: "earn", who: ["man"], mood: "angry" },
  { a: B.weWork[0], b: B.weWork[1], s: "WE WORK {r:TWO JOBS}!", lane: "earn", who: ["woman"], mood: "angry" },
  { a: B.whereIsIt[0], b: B.whereIsIt[1], s: "THEN {r:WHERE} IS IT?!", lane: "earn", who: ["man"], mood: "angry" },
  { a: B.myTakeout[0], b: B.myTakeout[1], s: "{g:MY} TAKEOUT.", lane: "fix", who: ["man"], mood: "calm" },
  { a: B.myApps[0], b: B.myApps[1], s: "{g:MY} APPS.", lane: "fix", who: ["woman"], mood: "calm" },
] as Line[]).sort((p, q) => p.a - q.a);
const BUBBLE_FS = 48, LIFT = 46, GAP = 14;
type BoxC = { cx: number; cy: number; w: number; h: number };
const reg = (b: BoxC): Region => ({ x0: b.cx - b.w / 2, y0: b.cy - b.h / 2, x1: b.cx + b.w / 2, y1: b.cy + b.h / 2 });
const dims = (l: Line) => ({ w: sw(plain(l.s), BUBBLE_FS, 1.5) + 2 * 34, h: BUBBLE_FS * 1.7 });
/** screen anchor = top of each speaker's head (through the lane camera) */
const anchorsOf = (l: Line, t: number): V[] => l.who.map((id) => { const h = headAt(l.lane, id, t); return toScreen(l.lane, t, [h.x, h.top]); });
const laneBand = (lane: LaneId) => ({ minY: LANES[lane].y0 + 12, maxY: LANES[lane].y0 + LANE_H - 12 });
const localRegion = (lane: LaneId, t: number, r: Region): Region => {
  const a = toScreen(lane, t, [r.x0, r.y0]), b = toScreen(lane, t, [r.x1, r.y1]);
  return { x0: a[0], y0: a[1], x1: b[0], y1: b[1] };
};
/** the counter plate + the glass bucket (screen, through the camera) + the ticker */
const staticBlockers = (lane: LaneId, t: number): Region[] => [
  localRegion(lane, t, { x0: PLATE.cx - PLATE.w / 2 - 10, y0: PLATE.cy - PLATE.h / 2 - 10, x1: PLATE.cx + PLATE.w / 2 + 10, y1: PLATE.cy + PLATE.h / 2 + 10 }),
  localRegion(lane, t, { x0: BUCKET.cx - BUCKET.rimHalfW, y0: BUCKET.rimY - 6, x1: BUCKET.cx + BUCKET.rimHalfW, y1: BUCKET.baseY }),
  tickerRegion(lane),
];
/**
 * Resolved boxes of every line at t (placed in start order). A box starts centred over its speaker(s) LIFT px above the head
 * top, then is pushed UP off the bucket / plate / ticker / earlier overlapping bubbles of its lane and RIGHT off the lane label.
 * Pushes are weighted by the overlap so the box glides with the heads instead of jumping. Earlier lines count for their whole
 * window (evaluated at t clamped into that window).
 */
const resolve = (t: number) => {
  const done: { l: Line; anchors: V[]; box: BoxC }[] = [];
  for (const l of LINES) {
    const tt = Math.min(Math.max(t, l.a), l.b);
    const anchors = anchorsOf(l, tt);
    const { w, h } = dims(l);
    const hx = anchors.reduce((s, a) => s + a[0], 0) / anchors.length;
    const hy = Math.min(...anchors.map((a) => a[1]));
    const { minY, maxY } = laneBand(l.lane);
    const box: BoxC = { cx: clamp(hx, 24 + w / 2, 1056 - w / 2), cy: hy - LIFT - h / 2, w, h };
    const others = done.filter((d) => d.l.lane === l.lane && d.l.b > l.a && d.l.a < l.b).map((d) => reg(d.box));
    const ups = [...staticBlockers(l.lane, tt), ...others];
    const label = l.b >= B.labels ? [labelRegion(l.lane)] : [];
    const m = 12;
    for (let pass = 0; pass < 3; pass++) {
      for (const q of ups) {
        const r = reg(box);
        const ox = Math.min(r.x1, q.x1 + m) - Math.max(r.x0, q.x0 - m);
        if (ox <= 0 || r.y1 <= q.y0 - m || r.y0 >= q.y1 + m) continue;
        box.cy -= (r.y1 - (q.y0 - m)) * sm(0, 36, ox);
      }
      box.cy = clamp(box.cy, minY + h / 2, maxY - h / 2);
      for (const q of label) {
        const r = reg(box);
        const oy = Math.min(r.y1, q.y1 + m) - Math.max(r.y0, q.y0 - m);
        if (oy <= 0 || r.x0 >= q.x1 + m) continue;
        box.cx += (q.x1 + m - r.x0) * sm(0, 24, oy);
      }
      box.cx = clamp(box.cx, 24 + w / 2, 1056 - w / 2);
    }
    done.push({ l, anchors, box });
  }
  return done;
};

/** part "tail": shadow + pointer tails (all bubbles first, so a tail never crosses another bubble's text); "body": box + words */
const BubbleView: React.FC<{ l: Line; t: number; anchors: V[]; box: BoxC; part: "tail" | "body" }> = ({ l, t, anchors, box, part }) => {
  const { cy, w, h } = box;
  const u = t - l.a;
  const shake = l.mood === "angry" ? 7 * Math.sin(u * 2.9) * (1 - clamp(u / 9)) : 0;
  const cx = box.cx + shake;
  const op = sm(l.a, l.a + 2, t) * (1 - sm(l.b - 5, l.b, t));
  const k = popK(u);
  const below = cy > Math.min(...anchors.map((a) => a[1]));
  const baseY = below ? cy - h / 2 + 2 : cy + h / 2 - 2;
  const edge = l.mood === "angry" ? "rgba(255,70,58,0.9)" : l.mood === "calm" ? "rgba(255,190,100,0.9)" : "rgba(255,255,255,0.4)";
  const edgeW = l.mood === "neutral" ? 2.5 : 3.5;
  const tails = anchors.map((a) => {
    const tip: V = [a[0], below ? a[1] + GAP + 40 : a[1] - GAP];
    const bx = clamp(lerp(cx, a[0], anchors.length > 1 ? 0.8 : 0.7), cx - w / 2 + 34, cx + w / 2 - 34);
    return { tip, bx };
  });
  const pv: V = anchors.length > 1 ? [cx, baseY] : [tails[0].bx, baseY];
  const ps = parts(l.s);
  const ty = cy + BUBBLE_FS * 0.35;
  const glow = l.mood === "angry" ? RED : WARM;
  return (
    <g opacity={op} transform={scaleAt(pv[0], pv[1], k)}>
      {part === "tail" && <rect x={cx - w / 2 - 10} y={cy - h / 2 - 6} width={w + 20} height={h + 18} rx={30} fill="#000" opacity={0.6} filter="url(#ssh-b10)" />}
      {part === "tail" && tails.map(({ tip, bx }, i) => (
        <path key={i} d={`M${bx - 15} ${baseY} L${tip[0]} ${tip[1]} L${bx + 15} ${baseY} Z`} fill={BOX} fillOpacity={BOX_OP} stroke={edge} strokeWidth={edgeW} strokeLinejoin="round" />
      ))}
      {part === "body" && <>
      {l.mood !== "neutral" && <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={h * 0.32} fill="none" stroke={glow} strokeWidth={8} opacity={0.35} filter="url(#ssh-b10)" />}
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={h * 0.32} fill={BOX} fillOpacity={BOX_OP} stroke={edge} strokeWidth={edgeW} />
      {tails.map(({ tip, bx }, i) => (
        <path key={i} d={`M${bx - 13} ${baseY + (below ? 4 : -4)} L${lerp(bx, tip[0], 0.2)} ${lerp(baseY, tip[1], 0.2)} L${bx + 13} ${baseY + (below ? 4 : -4)} Z`} fill={BOX} />
      ))}
      <text x={cx} y={ty} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={BUBBLE_FS} letterSpacing={1.5} filter="url(#ssh-b4)" opacity={0.9}>
        {ps.map((q, j) => <tspan key={j} fill={q.k ? KEY_GLOW[q.k] : "transparent"}>{q.w}</tspan>)}
      </text>
      <text x={cx} y={ty} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={BUBBLE_FS} letterSpacing={1.5}>
        {ps.map((q, j) => <tspan key={j} fill={q.k ? KEY[q.k] : WHITE}>{q.w}</tspan>)}
      </text>
      </>}
    </g>
  );
};
const Bubbles: React.FC<{ t: number }> = ({ t }) => {
  if (t >= LOOP_AT || !LINES.some((l) => t >= l.a && t <= l.b)) return null;
  const vis = resolve(t).filter(({ l }) => t >= l.a && t <= l.b);
  return (
    <g>
      {vis.map((d, i) => <BubbleView key={`t${i}`} {...d} t={t} part="tail" />)}
      {vis.map((d, i) => <BubbleView key={`b${i}`} {...d} t={t} part="body" />)}
    </g>
  );
};

// ---------------------------------------------------------------- END CARDS (lane-local, left upper half)
const CARD_X = 44, CARD_Y1 = 236, CARD_Y2 = 334, CARD_FS1 = 64, CARD_FS2 = 92;
const Card: React.FC<{ t: number; lane: LaneId; at: number }> = ({ t, lane, at }) => {
  if (t < at) return null;
  const [s1, s2] = CARDS[lane];
  const y0 = LANES[lane].y0;
  const u1 = t - at, u2 = t - at - 5;
  const core2 = lane === "earn" ? RED_TXT : GOLD_TXT, glow2 = lane === "earn" ? RED : GOLD;
  const w = Math.max(sw(s1, CARD_FS1, 2), sw(s2, CARD_FS2, 2));
  const o1 = sm(0, 3, u1), o2 = sm(0, 3, u2);
  const glowOp = lane === "fix" ? 0.7 + 0.2 * Math.sin((t - at) * 0.12) : 0.45;
  return (
    <g opacity={loopOut(t)}>
      <rect x={CARD_X - 30} y={y0 + CARD_Y1 - 76} width={w + 60} height={CARD_Y2 - CARD_Y1 + 112} rx={36} fill="#000" opacity={0.55 * o1} filter="url(#ssh-b24)" />
      <g opacity={o1} transform={scaleAt(CARD_X, y0 + CARD_Y1 - CARD_FS1 * 0.35, popK(u1, 7))}>
        <text x={CARD_X} y={y0 + CARD_Y1} fontFamily={SANS} fontWeight={800} fontSize={CARD_FS1} letterSpacing={2} fill={WHITE} strokeWidth={8} {...outline}>{s1}</text>
      </g>
      {u2 >= 0 && (
        <g opacity={o2} transform={scaleAt(CARD_X, y0 + CARD_Y2 - CARD_FS2 * 0.35, popK(u2, 7))}>
          <text x={CARD_X} y={y0 + CARD_Y2} fontFamily={SANS} fontWeight={900} fontSize={CARD_FS2} letterSpacing={2} fill={glow2} filter="url(#ssh-b10)" opacity={glowOp}>{s2}</text>
          <text x={CARD_X} y={y0 + CARD_Y2} fontFamily={SANS} fontWeight={900} fontSize={CARD_FS2} letterSpacing={2} fill={core2} strokeWidth={9} {...outline}>{s2}</text>
        </g>
      )}
    </g>
  );
};
const Cards: React.FC<{ t: number }> = ({ t }) => (
  <g><Card t={t} lane="earn" at={B.cards[0]} /><Card t={t} lane="fix" at={B.cards[0] + 6} /></g>
);

// ---------------------------------------------------------------- TYPEWRITER CAPTION (lane seam, 3 lines)
const CAP_FS = 50, CAP_LS = 2, CAP_ADV = 0.6 * CAP_FS + CAP_LS; // Courier New advances 0.6 em
const CAP_SPLIT = CAPTION_1.indexOf(" A BUCKET"); // "MORE MONEY CAN'T FILL" / "A BUCKET FULL OF HOLES."
const CAP_L1 = CAPTION_1.slice(0, CAP_SPLIT), CAP_L2 = CAPTION_1.slice(CAP_SPLIT + 1);
const CAP_L3 = CAPTION_2.replace("TOGETHER", "{g:TOGETHER}");
/** baselines: lines 1 + 2 on the EARN floor strip, line 3 across the seam (clear of the FIX label at local y >= 40) */
export const CAPTION_YS = [988, 1042, 1096];
const CUR_ON = B.caption1[0] - 6;
const typed = (len: number, a: number, b: number, t: number) => (t < a ? 0 : Math.min(len, Math.floor(((t - a) * len) / (b - a) + 1e-6) + 1));
/** frames a character of a line typed over [a, b] appears (typewriter key SFX) */
export const typeFrames = (s: string, a: number, b: number) => [...s].map((_, i) => Math.ceil(a + (i * (b - a)) / s.length));
const Caption: React.FC<{ t: number }> = ({ t }) => {
  if (t < CUR_ON) return null;
  const n1all = typed(CAPTION_1.length, B.caption1[0], B.caption1[1], t);
  const n1 = Math.min(CAP_L1.length, n1all), n2 = Math.max(0, n1all - CAP_SPLIT - 1);
  const l3 = plain(CAP_L3);
  const n3 = typed(l3.length, B.caption2[0], B.caption2[1], t);
  const xOf = (s: string) => 540 - (s.length * CAP_ADV - CAP_LS) / 2;
  const [y1, y2, y3] = CAPTION_YS;
  const typing = (t >= B.caption1[0] && t < B.caption1[1] + 1) || (t >= B.caption2[0] && t < B.caption2[1] + 1);
  const blinkOn = typing || Math.floor((t - CUR_ON) / 8) % 2 === 0;
  const line = t >= B.caption2[0] ? 3 : n1all > CAP_SPLIT ? 2 : 1;
  const cx = line === 3 ? xOf(l3) + n3 * CAP_ADV : line === 2 ? xOf(CAP_L2) + n2 * CAP_ADV : xOf(CAP_L1) + n1 * CAP_ADV;
  const cyB = line === 3 ? y3 : line === 2 ? y2 : y1;
  const plateW = CAP_L2.length * CAP_ADV + 110;
  const plateOp = 0.7 * sm(CUR_ON, CUR_ON + 6, t);
  const plateH = lerp(130, 184, sm(B.caption2[0] - 4, B.caption2[0] + 2, t));
  const txt = { fontFamily: MONO, fontWeight: 700, fontSize: CAP_FS, letterSpacing: CAP_LS } as const;
  const ps3 = parts(CAP_L3);
  const spans = (glow: boolean) => {
    let left = n3;
    return ps3.map((q, j) => {
      const k = Math.max(0, Math.min(q.w.length, left)); left -= k;
      return <tspan key={j} fill={glow ? (q.k ? KEY_GLOW[q.k] : "transparent") : q.k ? KEY[q.k] : WHITE}>{q.w.slice(0, k)}</tspan>;
    });
  };
  return (
    <g opacity={loopOut(t)}>
      <rect x={540 - plateW / 2} y={y1 - 62} width={plateW} height={plateH} rx={40} fill="#000" opacity={plateOp} filter="url(#ssh-b24)" />
      <text x={xOf(CAP_L1)} y={y1} {...txt} fill={WHITE} strokeWidth={6} {...outline}>{CAP_L1.slice(0, n1)}</text>
      {n2 > 0 && <text x={xOf(CAP_L2)} y={y2} {...txt} fill={WHITE} strokeWidth={6} {...outline}>{CAP_L2.slice(0, n2)}</text>}
      {n3 > 0 && <text x={xOf(l3)} y={y3} {...txt} filter="url(#ssh-b10)" opacity={0.9}>{spans(true)}</text>}
      {n3 > 0 && <text x={xOf(l3)} y={y3} {...txt} strokeWidth={6} {...outline}>{spans(false)}</text>}
      {blinkOn && <rect x={cx + 3} y={cyB - CAP_FS * 0.74} width={CAP_FS * 0.5} height={CAP_FS * 0.88} fill={WHITE} opacity={0.92} />}
    </g>
  );
};

// ---------------------------------------------------------------- silence vignette + drop flash (FIX lane edge only)
const SilenceVignette: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SILENCE;
  if (t < a || t > b + 3) return null;
  const k = 0.6 * sm(a, a + 12, t) * (1 - sm(b - 2, b + 3, t));
  return <rect x={0} y={0} width={1080} height={1920} fill="url(#ssh-vig)" opacity={k} />;
};
const DropFlash: React.FC<{ t: number }> = ({ t }) => {
  const u = t - DROP;
  if (u < 0 || u > 22) return null;
  const k = sm(0, 2, u) * (1 - sm(3, 22, u));
  const y0 = LANES.fix.y0;
  return (
    <g clipPath="url(#ssh-clip-fix)" opacity={k}>
      <rect x={0} y={y0} width={LANE_W} height={LANE_H} fill="none" stroke={WARM} strokeWidth={70} filter="url(#ssh-b24)" opacity={0.9} />
      <rect x={2} y={y0 + 2} width={LANE_W - 4} height={LANE_H - 4} fill="none" stroke={GOLD} strokeWidth={5} opacity={0.8} />
    </g>
  );
};

// ---------------------------------------------------------------- the whole HUD
export const Hud: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <SilenceVignette t={t} />
    <DropFlash t={t} />
    <Title />
    <LaneLabel t={t} lane="earn" />
    <LaneLabel t={t} lane="fix" />
    <Ticker t={t} lane="earn" />
    <Ticker t={t} lane="fix" />
    <Bubbles t={t} />
    <Cards t={t} />
    <Caption t={t} />
  </g>
);

/** frames where text pops (for the audio agent / integrator SFX) */
export const TEXT_POPS = {
  labels: B.labels,
  bubbles: LINES.map((l) => l.a),
  cards: [B.cards[0], B.cards[0] + 5, B.cards[0] + 6, B.cards[0] + 11],
  cursorOn: CUR_ON,
  caption1Keys: typeFrames(CAPTION_1, B.caption1[0], B.caption1[1]),
  caption2Keys: typeFrames(CAPTION_2, B.caption2[0], B.caption2[1]),
};
