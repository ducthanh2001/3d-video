// WHO SURVIVES TO THE TOP?  HUD v7 (agent HUD). SCREEN coords (1080x1920), every element a pure function of t.
// Look = @mindframeanim (copied from whofalls/hud.tsx): Impact caps, one keyword coloured, dark plates, thin white bubble edges.
//   title     two lines "WHO SURVIVES" / "TO THE TOP?" (TOP red), dark band y 0..340, the WHOLE film. Flips to "WHICH ONE ARE YOU?"
//             at B.whichOne, flips back to TITLE_1 from LOOP_AT (under the scene's loop dip) so 899 == 0.
//   tags      plate under the LOWEST point of each climber (feet, or the body while tumbling), name in TAG_COL. v8: each tag pops as its
//             climber ENTERS the frame during the tilt-down reveal (revealPops), re-pops at its close-up (TAG_POP); gates in tagGate (the
//             close-up on each climber), visible whenever on screen; fade with op (swept / buried); never inside the title band.
//   clips     DISCIPLINE's tag carries a "CLIPS 47" badge to its right (clipsAt); pops + flashes on each increment (CLIP_TICKS for audio).
//   bubbles   ONE at a time (LINES): candidates beside the head (LEFT preferred, 1 or 2 rows), above-left, above, above-right, right; each scored once per
//             line against the snowball (rolling, no bounce), the bodies, DISCIPLINE's rope (to the last anchor below him); the winner then follows the head.
//   silence   SILENCE: vignette darkens slowly + faint double heartbeat (HEARTBEATS for audio)
//   caption   y ~1500..1578, typed mono + block cursor, the last word of CAPTION_2 gold
// From LOOP_AT everything but the title fades out in 8 frames.
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import {
  ANCHORS_S, B, CAPTION_1, CAPTION_2, GOLD, TROPHY, LABEL, LINES, LOOP_AT, MONO, RED, SANS, SILENCE, TAG_COL, TITLE_1, TITLE_2,
  WHITE, Who, clipsAt, loopT, sAtX, sm, surf,
} from "./tl";
import { camAt, toScreen } from "./cam";
import { actorsAt, headAt } from "./cast";
import { figJoints } from "./rig";
import { ballCenter, ballRadius } from "./snowfx";

const IMPACT = `Impact, "Arial Narrow", ${SANS}`;
const RED_TXT = "#ff4438";
const GOLD_TXT = "#ffd36e";
const BOX = "#0a0a0d";
type Box = { cx: number; cy: number; w: number; h: number };
type Region = { x0: number; y0: number; x1: number; y1: number };
const reg = (b: Box): Region => ({ x0: b.cx - b.w / 2, y0: b.cy - b.h / 2, x1: b.cx + b.w / 2, y1: b.cy + b.h / 2 });
const fin = (...n: number[]) => n.every(Number.isFinite);
/** everything but the title fades out from LOOP_AT */
const loopOut = (t: number) => 1 - sm(LOOP_AT, LOOP_AT + 8, t);
const TOP_SAFE = 345; // nothing but the title above this (the band)

// ---------------------------------------------------------------- defs
const F = (id: string, sd: number) => (
  <filter id={id} filterUnits="userSpaceOnUse" x={-400} y={-400} width={1880} height={2720}><feGaussianBlur stdDeviation={sd} /></filter>
);
export const HudDefs: React.FC = () => (
  <>
    {F("avh-b8", 8)}
    {F("avh-b22", 22)}
    <radialGradient id="avh-vig" cx="50%" cy="50%" r="72%">
      <stop offset="38%" stopColor="#000" stopOpacity={0} />
      <stop offset="100%" stopColor="#000" stopOpacity={0.95} />
    </radialGradient>
    <radialGradient id="avh-beat" cx="50%" cy="50%" r="70%">
      <stop offset="30%" stopColor="#120000" stopOpacity={0} />
      <stop offset="100%" stopColor="#1c0202" stopOpacity={1} />
    </radialGradient>
    <linearGradient id="avh-band" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#000" stopOpacity={0.9} />
      <stop offset="70%" stopColor="#000" stopOpacity={0.6} />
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
  " ": 0.176, ".": 0.185, ",": 0.168, "!": 0.27, "?": 0.525, "'": 0.185, "-": 0.294, "—": 0.62,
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
const TITLE_LS = 3, TITLE_MAXW = 990;
/** a title = rows of [white, red, white] */
const T1_ROWS: Tri[] = (() => {
  // "WHO SURVIVES TO THE " + "TOP" + "?"  ->  "WHO SURVIVES" / "TO THE TOP?"
  const words = TITLE_1[0].trim().split(" ");
  const rest = words.splice(2);
  return [[words.join(" "), "", ""], [rest.length ? `${rest.join(" ")} ` : "", TITLE_1[1], TITLE_1[2]]];
})();
const T2_ROWS: Tri[] = [[TITLE_2[0], TITLE_2[1], TITLE_2[2]]];
const rowsFs = (rows: Tri[], max: number) => Math.min(max, ...rows.map((r) => (max * TITLE_MAXW) / iw(r.join(""), max, TITLE_LS)));
const TitleText: React.FC<{ rows: Tri[]; sy: number; maxFs: number; midY: number }> = ({ rows, sy, maxFs, midY }) => {
  if (sy <= 0.001) return null;
  const fs = rowsFs(rows, maxFs), lh = fs * 0.98;
  const base0 = midY - ((rows.length - 1) * lh) / 2 + (fs * CAP) / 2;
  const txt = { x: 540, textAnchor: "middle" as const, fontFamily: IMPACT, fontSize: fs, letterSpacing: TITLE_LS };
  return (
    <g transform={scaleAt(540, midY, 1, sy)}>
      {rows.map((p, i) => {
        const y = base0 + i * lh;
        return (
          <g key={i}>
            <text {...txt} y={y} fill="#000" opacity={0.7} filter="url(#avh-b8)" transform="translate(0 6)">{p.join("")}</text>
            {p[1] && <text {...txt} y={y} filter="url(#avh-b8)" opacity={0.95}>
              <tspan fill="transparent">{p[0]}</tspan><tspan fill={RED}>{p[1]}</tspan><tspan fill="transparent">{p[2]}</tspan>
            </text>}
            <text {...txt} y={y} strokeWidth={10} {...outline}>
              <tspan fill={WHITE}>{p[0]}</tspan>{p[1] && <tspan fill={RED_TXT}>{p[1]}</tspan>}{p[2] && <tspan fill={WHITE}>{p[2]}</tspan>}
            </text>
          </g>
        );
      })}
    </g>
  );
};
/** flip: the old title folds shut (scaleY 1 -> 0, 4 f), the new one springs open (0.2 -> 1.08 -> 1, 7 f) */
const flipOut = (t: number, at: number) => 1 - ease.in(clamp((t - (at - 4)) / 4));
const flipIn = (t: number, at: number) => {
  if (t < at) return 0;
  const v = clamp((t - at) / 7);
  return v < 0.6 ? lerp(0.2, 1.08, ease.out(v / 0.6)) : lerp(1.08, 1, ease.inOut((v - 0.6) / 0.4));
};
const TITLE_MID = 178;
export const TITLE_BACK = LOOP_AT + 4; // TITLE_2 -> TITLE_1 again (inside the scene's loop dip ~1082)
export const Title: React.FC<{ t: number }> = ({ t }) => {
  let s1: number, s2: number;
  if (t < B.whichOne - 4) { s1 = 1; s2 = 0; }
  else if (t < TITLE_BACK - 4) { s1 = t < B.whichOne ? flipOut(t, B.whichOne) : 0; s2 = flipIn(t, B.whichOne); }
  else { s2 = t < TITLE_BACK ? flipOut(t, TITLE_BACK) : 0; s1 = flipIn(t, TITLE_BACK); }
  return (
    <g>
      <rect x={-20} y={-20} width={1120} height={380} fill="url(#avh-band)" opacity={0.8} />
      <TitleText rows={T1_ROWS} sy={s1} maxFs={132} midY={TITLE_MID} />
      <TitleText rows={T2_ROWS} sy={s2} maxFs={124} midY={TITLE_MID} />
    </g>
  );
};

// ---------------------------------------------------------------- body geometry (screen)
type Body = { who: Who; op: number; box: Region; low: V; head: V; headR: number; hip: V; hands: V[] };
const bodiesAt = (t: number): Body[] => {
  const out: Body[] = [];
  for (const a of actorsAt(t)) {
    if (!(a.who in LABEL) || !fin(a.f.x, a.f.y)) continue;
    const j = figJoints(a.f);
    const pts: V[] = [j.footN, j.footF, j.kneeN, j.kneeF, j.hip, j.handN, j.handF, j.elbowN, j.elbowF, j.shoulder, j.top, j.head].filter((p) => fin(p[0], p[1]));
    if (!pts.length) continue;
    const sc = pts.map((p) => toScreen(t, p));
    const z = camAt(t).z, r = j.headR * z;
    const xs = sc.map((p) => p[0]), ys = sc.map((p) => p[1]);
    const headS = toScreen(t, j.head);
    const lowY = Math.max(...ys, headS[1] + r);
    // the lowest point: the feet when upright; the body's middle while tumbling (the tag hangs under it)
    const feetX = (toScreen(t, j.footN)[0] + toScreen(t, j.footF)[0]) / 2;
    const upright = Math.abs((((a.f.rot % 360) + 540) % 360) - 180) < 50;
    const low: V = [upright && Number.isFinite(feetX) ? feetX : (Math.min(...xs) + Math.max(...xs)) / 2, lowY];
    out.push({
      who: a.who, op: clamp(a.f.op * (1 - (a.buried ?? 0))), headR: r, head: headS, hip: toScreen(t, j.hip), low,
      hands: [j.handN, j.handF].filter((p) => fin(p[0], p[1])).map((p) => toScreen(t, p)),
      box: { x0: Math.min(...xs) - r * 0.6, y0: Math.min(...ys) - r * 0.3, x1: Math.max(...xs) + r * 0.6, y1: Math.max(...ys) + r * 0.3 },
    });
  }
  return out;
};

// ---------------------------------------------------------------- NAME TAGS + the CLIPS badge
/** pop frames = the held close-up on each climber (the wide at ~100 shows all five too small to label) */
export const TAG_POP: Record<Who, number> = { fear: 122, discipline: 206, overthinking: 310, motivation: 394, talent: 490 };
/** the frame each climber's feet first come into frame during the tilt-down reveal (B.reveal): the tag pops there (Infinity = never) */
let revealCache: Record<Who, number> | null = null;
export const revealPops = (): Record<Who, number> => {
  if (revealCache) return revealCache;
  const r: Record<Who, number> = { talent: Infinity, overthinking: Infinity, motivation: Infinity, discipline: Infinity, fear: Infinity };
  for (let f = B.reveal[0]; f <= B.reveal[1]; f++) for (const b of bodiesAt(f)) {
    if (r[b.who] !== Infinity || b.op < 0.3) continue;
    const [x, y] = b.low;
    if (x > 40 && x < 1040 && y > TOP_SAFE + 30 && y < 1840) r[b.who] = f;
  }
  return (revealCache = r);
};
const FIRST_POP = B.reveal[0];
/** first frame the tag shows + the frame of its latest pop (for the pop animation) */
const popInfo = (who: Who, t: number): { first: number; last: number } => {
  const rv = revealPops()[who], cu = TAG_POP[who];
  const first = Math.min(rv, cu);
  return { first, last: t >= cu ? cu : first };
};
const TAG_WFS = 44, TAG_LS = 1.4;
const tagFs = (t: number) => clamp(TAG_WFS * camAt(t).z, 34, 46);
/** frames the CLIPS counter increments (tick SFX) */
export const CLIP_TICKS: number[] = (() => { const r: number[] = []; for (let f = 1; f < LOOP_AT; f++) if (clipsAt(f) !== clipsAt(f - 1)) r.push(f); return r; })();
const lastTick = (t: number) => { let f = -999; for (const k of CLIP_TICKS) if (t >= k) f = k; return f; };
const BADGE_GAP = 12;
const badgeW = (fs: number) => iw("CLIPS 59", fs * 0.86, 1.2) + fs * 0.9;
const keepIn = (x: number, w: number, foot: number) => {
  const c = clamp(x, 10 + w / 2, 1070 - w / 2);
  const out = Math.max(0, -foot, foot - 1080);
  return lerp(c, x, sm(0, 80, out));
};
/** declutter: no tags SILENCE..B.climb start (tension, smash, chunks; FEAR's line excepted); during B.climb only MOTIVATION + DISCIPLINE (+ the badge). */
const tagGate = (who: Who, t: number) => {
  const tt = loopT(t);
  const [c0, c1] = B.climb, s0 = SILENCE[0];
  // hidden through tension / smash / chunks, except FEAR during his line there ("I TOLD YOU! GO BACK!")
  const fearLine = LINES.find((l) => l.who === "fear" && l.a >= s0 && l.a < c0);
  const fearOn = who === "fear" && fearLine ? sm(fearLine.a - 8, fearLine.a - 2, tt) * (1 - sm(fearLine.b, fearLine.b + 6, tt)) : 0;
  const off = sm(s0 - 6, s0, tt) * (1 - sm(c0, c0 + 6, tt)) * (1 - fearOn);
  const climbOnly = who === "motivation" || who === "discipline" ? 0 : sm(c0 - 6, c0, tt) * (1 - sm(c1, c1 + 6, tt));
  return 1 - Math.max(off, climbOnly);
};
/** the SUCCESS trophy (screen box): on the shelf until the lift, then between the pair's hands (B.trophy) */
const trophyRegion = (t: number, bodies: Body[]): Region | null => {
  const tt = loopT(t);
  if (tt < B.summit[0] - 60 || tt > LOOP_AT) return null;
  const z = camAt(t).z;
  const hands = bodies.filter((b) => b.who === "discipline" || b.who === "motivation").flatMap((b) => b.hands);
  const lifted = tt >= B.trophy[0] + 12 && hands.length >= 2;
  if (!lifted) {
    const a = toScreen(t, [TROPHY[0] - 70, TROPHY[1] - 240]), c = toScreen(t, [TROPHY[0] + 70, TROPHY[1] + 10]);
    return { x0: a[0], y0: a[1], x1: c[0], y1: c[1] };
  }
  const mx = hands.reduce((q, h) => q + h[0], 0) / hands.length, top = Math.min(...hands.map((h) => h[1])), bot = Math.max(...hands.map((h) => h[1]));
  return { x0: mx - 90 * z, y0: top - 230 * z, x1: mx + 90 * z, y1: bot + 60 * z };
};
type TagL = { who: Who; box: Box; tagW: number; foot: V; vis: number; pop: number; fs: number };
const tagLayout = (t: number, bodies: Body[]): TagL[] => {
  const fs = tagFs(t), hh = fs * 1.34, gap = fs * 0.4, m = fs * 0.35;
  const out: TagL[] = [];
  for (const b of bodies) {
    const who = b.who, pi = popInfo(who, t), pop = t - pi.last;
    const tagW = iw(LABEL[who], fs, TAG_LS) + fs * 0.8;
    const bw = who === "discipline" ? BADGE_GAP + badgeW(fs) : 0;
    const w = tagW + bw;
    // the group (tag [+ badge]) has the tag centred on the foot
    const cx0 = b.low[0] + bw / 2;
    const box: Box = { cx: keepIn(cx0, w, b.low[0]), cy: b.low[1] + gap + hh / 2, w, h: hh };
    const vis = t < pi.first ? 0 : sm(0, 3, t - pi.first) * tagGate(who, t) * (1 - sm(1.7, 1.9, camAt(t).z)) * sm(0.15, 0.7, b.op) * sm(TOP_SAFE - 5, TOP_SAFE + 35, box.cy - hh / 2) * (1 - sm(1880, 1930, box.cy));
    out.push({ who, box, tagW, foot: b.low, vis, pop, fs });
  }
  // keep the tags off the trophy: slide below it
  const tr = trophyRegion(t, bodies);
  if (tr) for (const g of out) {
    const r = reg(g.box);
    if (Math.min(r.x1, tr.x1) - Math.max(r.x0, tr.x0) > 0 && Math.min(r.y1, tr.y1 + 8) - Math.max(r.y0, tr.y0) > 0) g.box.cy = tr.y1 + 8 + g.box.h / 2;
  }
  // overlapping rows: relax sideways (weighted by visibility)
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const p = out[i], q = out[j];
      if (p.vis <= 0.001 || q.vis <= 0.001 || Math.abs(p.box.cy - q.box.cy) > hh + 4) continue;
      const [l, r] = p.foot[0] <= q.foot[0] ? [p, q] : [q, p]; // keep the left-right order of the FEET (tags never swap owners)
      const need = l.box.w / 2 + r.box.w / 2 + m - (r.box.cx - l.box.cx);
      if (need <= 0) continue;
      const wl = r.vis / (l.vis + r.vis), wr = l.vis / (l.vis + r.vis);
      l.box.cx -= need * wl; r.box.cx += need * wr;
    }
    for (const g of out) g.box.cx = keepIn(g.box.cx, g.box.w, g.foot[0]);
  }
  return out;
};
const TagView: React.FC<{ l: TagL; t: number }> = ({ l, t }) => {
  const op = l.vis * loopOut(t);
  if (op <= 0.003) return null;
  const { box, foot, fs, tagW } = l, col = TAG_COL[l.who];
  const r = reg(box);
  if (r.x1 < -20 || r.x0 > 1100 || r.y1 < -20 || r.y0 > 1940) return null;
  const s = fs / 34;
  const tx0 = r.x0, tcx = tx0 + tagW / 2;
  const px = clamp(foot[0], tx0 + 12 * s, tx0 + tagW - 12 * s);
  const k = popK(l.pop, 6);
  // CLIPS badge (DISCIPLINE)
  let badge: React.ReactNode = null;
  if (l.who === "discipline") {
    const bfs = fs * 0.86, bw = badgeW(fs), bx0 = tx0 + tagW + BADGE_GAP, bh = box.h * 0.92;
    const since = t - lastTick(t);
    const bk = since >= 0 && since < 10 ? lerp(1.32, 1, ease.out(since / 10)) : 1;
    const flash = since >= 0 && since < 12 ? 1 - since / 12 : 0;
    const n = String(clipsAt(t));
    const word = "CLIPS ", ww = iw(word, bfs, 1.2);
    const tx = bx0 + (bw - iw(word + n, bfs, 1.2)) / 2;
    const bcy = box.cy;
    badge = (
      <g transform={scaleAt(bx0 + bw / 2, bcy, bk)}>
        {flash > 0 && <rect x={bx0 - 6} y={bcy - bh / 2 - 6} width={bw + 12} height={bh + 12} rx={bh * 0.4} fill={col} opacity={0.55 * flash} filter="url(#avh-b8)" />}
        <rect x={bx0} y={bcy - bh / 2} width={bw} height={bh} rx={bh * 0.28} fill={BOX} fillOpacity={0.92} stroke={col} strokeOpacity={0.55 + 0.45 * flash} strokeWidth={2 * s} />
        <text x={tx} y={bcy + (bfs * CAP) / 2} fontFamily={IMPACT} fontSize={bfs} letterSpacing={1.2} fill={WHITE}>{word}</text>
        <text x={tx + ww + 1.2} y={bcy + (bfs * CAP) / 2} fontFamily={IMPACT} fontSize={bfs} letterSpacing={1.2} fill={flash > 0.5 ? WHITE : col}>{n}</text>
      </g>
    );
  }
  return (
    <g opacity={op} transform={scaleAt(px, r.y0, k)}>
      {r.y0 - foot[1] > 10 * s && <line x1={px} y1={r.y0 - 6 * s} x2={px} y2={foot[1] + 3 * s} stroke={col} strokeWidth={2 * s} opacity={0.5} strokeLinecap="round" />}
      <rect x={r.x0 - 4} y={r.y0 - 2} width={box.w + 8} height={box.h + 8} rx={box.h * 0.32} fill="#000" opacity={0.5} filter="url(#avh-b8)" />
      <path d={`M${px - 8 * s} ${r.y0 + 1} L${px} ${r.y0 - 8 * s} L${px + 8 * s} ${r.y0 + 1} Z`} fill={BOX} stroke={col} strokeWidth={1.6 * s} strokeOpacity={0.7} strokeLinejoin="round" />
      <rect x={tx0} y={r.y0} width={tagW} height={box.h} rx={box.h * 0.28} fill={BOX} fillOpacity={0.9} stroke={col} strokeOpacity={0.7} strokeWidth={2 * s} />
      <rect x={px - 7 * s} y={r.y0 - 1} width={14 * s} height={4 * s} fill={BOX} />
      <text x={tcx} y={box.cy + (fs * CAP) / 2} textAnchor="middle" fontFamily={IMPACT} fontSize={fs} letterSpacing={TAG_LS} fill={col}>{LABEL[l.who]}</text>
      {badge}
    </g>
  );
};
const Tags: React.FC<{ t: number; bodies: Body[] }> = ({ t, bodies }) => (
  <g>{tagLayout(t, bodies).map((l) => <TagView key={l.who} l={l} t={t} />)}</g>
);

// ---------------------------------------------------------------- SPEECH BUBBLES
type Line = (typeof LINES)[number];
const BFS = 62, BLS = 1.6, PADX = 32, LINE_H = 1.08;
/** best two-row split (balanced widths) */
const split2 = (s: string): string[] => {
  const sp = [...s].map((c, i) => (c === " " ? i : -1)).filter((i) => i > 0);
  if (!sp.length) return [s];
  // balanced widths; a break after punctuation ("LEFT? / OR RIGHT?") counts as 25% narrower
  let best = sp[0], bw = Infinity;
  for (const i of sp) {
    const w = Math.max(iw(s.slice(0, i), BFS, BLS), iw(s.slice(i + 1), BFS, BLS)) * (/[.?!,]/.test(s[i - 1]) ? 0.75 : 1);
    if (w < bw) { bw = w; best = i; }
  }
  if (best < 3 || s.length - best - 1 < 3) return [s]; // no one-word stubs ("I" / "CAN'T...")
  return [s.slice(0, best), s.slice(best + 1)];
};
/** best three-row split for long lines (balanced, punctuation breaks preferred) */
const split3 = (s: string): string[] => {
  const sp = [...s].map((c, i) => (c === " " ? i : -1)).filter((i) => i > 0);
  let best: string[] = [s], bw = Infinity;
  for (let x = 0; x < sp.length; x++) for (let y = x + 1; y < sp.length; y++) {
    const rows = [s.slice(0, sp[x]), s.slice(sp[x] + 1, sp[y]), s.slice(sp[y] + 1)];
    if (rows.some((q) => q.length < 3)) continue;
    const pen = (/[.?!,]/.test(s[sp[x] - 1]) ? 0.85 : 1) * (/[.?!,]/.test(s[sp[y] - 1]) ? 0.85 : 1);
    const w = Math.max(...rows.map((q) => iw(q, BFS, BLS))) * pen;
    if (w < bw) { bw = w; best = rows; }
  }
  return best;
};
const dims = (ls: string[]) => ({ w: Math.max(...ls.map((x) => iw(x, BFS, BLS))) + 2 * PADX, h: BFS * (CAP + 0.62) + (ls.length - 1) * BFS * LINE_H });

/** the snowball, straight from snowfx (ballCenter is null while hidden / after the SMASH) */
const ballCircles = (t: number): { c: V; r: number }[] => {
  const c = ballCenter(t);
  if (!c || !fin(c[0], c[1])) return [];
  return [{ c: toScreen(t, c), r: ballRadius(t) * camAt(t).z * 1.15 }];
};
/** DISCIPLINE's rope (his beat + the climb): from his hip down the face to the last anchor he clipped (just below him) */
const ropeSeg = (t: number, bodies: Body[]): [V, V] | null => {
  const tt = loopT(t);
  if (tt < B.discipline[0] || tt > B.climb[1] + 20) return null;
  const d = actorsAt(t).find((a) => a.who === "discipline");
  if (!d) return null;
  const hip = figJoints(d.f).hip;
  if (!fin(hip[0], hip[1])) return null;
  const s = sAtX(hip[0]);
  const below = ANCHORS_S.filter((a) => a >= s - 10);
  const an = below.length ? Math.min(...below) : Math.max(...ANCHORS_S);
  const db = bodies.find((b) => b.who === "discipline");
  return [db ? db.hip : toScreen(t, hip), toScreen(t, surf(an))];
};
const segHitsBox = (a: V, b: V, r: Region, pad: number) => {
  let hits = 0;
  for (let i = 0; i <= 12; i++) { const u = i / 12, x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u); if (x > r.x0 - pad && x < r.x1 + pad && y > r.y0 - pad && y < r.y1 + pad) hits++; }
  return hits / 13;
};
const ovl = (r: Region, q: Region) => Math.max(0, Math.min(r.x1, q.x1) - Math.max(r.x0, q.x0)) * Math.max(0, Math.min(r.y1, q.y1) - Math.max(r.y0, q.y0));
const circleBox = (c: V, r: number): Region => ({ x0: c[0] - r, y0: c[1] - r, x1: c[0] + r, y1: c[1] + r });

type Mode = "L" | "AL" | "A" | "AR" | "R";
type Cand = { mode: Mode; ls: string[] };
const MODE_COST: Record<Mode, number> = { L: 0, AL: 0.18, A: 0.3, AR: 0.4, R: 0.8 }; // right = the slope side
/** box + tail anchor for a candidate at frame t (head in screen coords) */
const placeCand = (c: Cand, head: V, hr: number): { box: Box; tip: V } => {
  const { w, h } = dims(c.ls);
  switch (c.mode) {
    case "L": return { box: { cx: head[0] - hr - 30 - w / 2, cy: head[1] - hr * 0.6, w, h }, tip: [head[0] - hr - 2, head[1]] };
    case "R": return { box: { cx: head[0] + hr + 30 + w / 2, cy: head[1] - hr * 0.6, w, h }, tip: [head[0] + hr + 2, head[1]] };
    case "AL": return { box: { cx: head[0] + 40 - w / 2, cy: head[1] - hr - 40 - h / 2, w, h }, tip: [head[0], head[1] - hr - 2] };
    case "AR": return { box: { cx: head[0] - 40 + w / 2, cy: head[1] - hr - 40 - h / 2, w, h }, tip: [head[0], head[1] - hr - 2] };
    default: return { box: { cx: head[0], cy: head[1] - hr - 40 - h / 2, w, h }, tip: [head[0], head[1] - hr - 2] };
  }
};
const clampBox = (b: Box): Box => ({ ...b, cx: clamp(b.cx, 16 + b.w / 2, 1064 - b.w / 2), cy: clamp(b.cy, TOP_SAFE + b.h / 2, 1890 - b.h / 2) });
/** slide the bubble vertically off any visible name tag (the smaller of up / down), weighted by the tag's visibility, then clamp */
const dodgeTags = (b: Box, f: number, bodies: Body[]): Box => {
  const m = 12;
  let box = clampBox(b);
  for (let pass = 0; pass < 2; pass++) for (const g of tagLayout(f, bodies)) {
    if (g.vis <= 0.02) continue;
    const r = reg(box), q = reg(g.box);
    if (Math.min(r.x1, q.x1 + m) - Math.max(r.x0, q.x0 - m) <= 0 || Math.min(r.y1, q.y1 + m) - Math.max(r.y0, q.y0 - m) <= 0) continue;
    const up = r.y1 - (q.y0 - m), down = q.y1 + m - r.y0;
    const dy = (up <= down || box.cy + down > 1890 - box.h / 2 ? -up : down) * clamp(g.vis);
    box = clampBox({ ...box, cy: box.cy + dy });
  }
  return box;
};
const candsOf = (l: Line): Cand[] => {
  const one = [l.text], two = split2(l.text);
  const base: Cand[] = [{ mode: "L", ls: one }, { mode: "L", ls: two }, { mode: "AL", ls: one }, { mode: "AL", ls: two }, { mode: "A", ls: one }, { mode: "A", ls: two }, { mode: "AR", ls: one }, { mode: "AR", ls: two }, { mode: "R", ls: two }];
  if (l.text.length <= 24) return base;
  const three = split3(l.text);
  return three.length === 3 ? [...base, { mode: "L", ls: three }, { mode: "AL", ls: three }, { mode: "AR", ls: three }, { mode: "R", ls: three }] : base;
};
/** score a candidate over the line's frames: clamping (= sliding onto the head), the ball, the bodies, the rope */
const scoreCand = (c: Cand, l: Line, dbg?: Record<string, number>): number => {
  let cost = 0, n = 0;
  const add = (k: string, v: number) => { cost += v; if (dbg) dbg[k] = (dbg[k] ?? 0) + v; };
  for (let f = l.a; f <= l.b; f += 4) {
    const h = headAt(l.who, f);
    if (!fin(h.x, h.y) || h.op <= 0.05) continue;
    const z = camAt(f).z, head = toScreen(f, [h.x, h.y]), hr = h.r * z;
    const bodies = bodiesAt(f);
    const raw = placeCand(c, head, hr).box, box = dodgeTags(raw, f, bodies), r = reg(box), area = box.w * box.h;
    n++;
    add("clamp", (Math.abs(raw.cx - box.cx) + Math.abs(raw.cy - box.cy)) / 160);
    for (const b of bodies) if (b.op > 0.1) add(b.who === l.who ? "self" : "body", (ovl(r, b.box) / area) * (b.who === l.who ? 2.5 : 1.5));
    // the SUCCESS trophy on the shelf
    { const tr = trophyRegion(f, bodies); if (tr) add("trophy", (ovl(r, tr) / area) * 4); }
    // the name tags + CLIPS badge
    for (const g of tagLayout(f, bodies)) if (g.vis > 0.2) add("tag", (ovl(r, reg(g.box)) / area) * 3);
    // the speaker's hands (the grip close-ups): never cover them
    for (const hp of bodies.find((b) => b.who === l.who)?.hands ?? []) add("hand", (ovl(r, circleBox(hp, Math.max(60, hr * 2.2))) / Math.min(area, Math.PI * Math.max(60, hr * 2.2) ** 2)) * 4);
    for (const bc of ballCircles(f)) add("ball", (ovl(r, circleBox(bc.c, bc.r)) / area) * 3);
    const rope = ropeSeg(f, bodies);
    if (rope) add("rope", segHitsBox(rope[0], rope[1], r, 14) * 4);
  }
  return MODE_COST[c.mode] + (c.ls.length - 1) * 0.06 + (c.ls.length > 2 ? 0.25 : 0) + (n ? cost / n : 0);
};
const choiceCache = new Map<number, Cand>();
const chooseCand = (i: number): Cand => {
  const hit = choiceCache.get(i);
  if (hit) return hit;
  const l = LINES[i];
  let best: Cand = candsOf(l)[0], bs = Infinity;
  for (const c of candsOf(l)) { const s = scoreCand(c, l); if (s < bs - 1e-6) { bs = s; best = c; } }
  choiceCache.set(i, best);
  return best;
};
type BubL = { l: Line; box: Box; tip: V; ls: string[] };
const resolveBubble = (t: number): BubL | null => {
  const i = LINES.findIndex((l) => t >= l.a && t <= l.b);
  if (i < 0) return null;
  const l = LINES[i];
  const h = headAt(l.who, t);
  if (!fin(h.x, h.y, h.r) || h.op <= 0.02) return null;
  const c = chooseCand(i);
  const head = toScreen(t, [h.x, h.y]), hr = h.r * camAt(t).z;
  const p = placeCand(c, head, hr);
  const showTags = t >= FIRST_POP && t <= LOOP_AT + 9;
  return { l, box: showTags ? dodgeTags(p.box, t, bodiesAt(t)) : clampBox(p.box), tip: p.tip, ls: c.ls };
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
  const tip: V = [clamp(b.tip[0], 14, 1066), clamp(b.tip[1], TOP_SAFE - 26, 1906)];
  // side tail when the head is beside the bubble at about its height, else a tail from the bottom (or top) edge
  const sideDir = Math.abs(tip[1] - cy) < h * 0.9 && Math.abs(tip[0] - cx) > w / 2 + 6 ? Math.sign(tip[0] - cx) : 0;
  const below = !sideDir && tip[1] < cy;
  const baseY = sideDir ? clamp(tip[1], cy - h / 2 + 22, cy + h / 2 - 22) : below ? cy - h / 2 + 2 : cy + h / 2 - 2;
  const sideX = cx + sideDir * (w / 2 - 2);
  const tipG: V = sideDir ? [tip[0] - sideDir * 6, tip[1]] : [tip[0], below ? tip[1] + 6 : tip[1] - 6];
  const bx = sideDir ? sideX : clamp(lerp(cx, tip[0], 0.75), cx - w / 2 + 30, cx + w / 2 - 30);
  const k = popK(t - l.a, 6);
  const tail = sideDir
    ? `M${sideX} ${baseY - 15} L${tipG[0]} ${tipG[1]} L${sideX} ${baseY + 15} Z`
    : `M${bx - 16} ${baseY} L${tipG[0]} ${tipG[1]} L${bx + 16} ${baseY} Z`;
  const joint = sideDir
    ? `M${sideX - sideDir * 3} ${baseY - 13} L${lerp(sideX, tipG[0], 0.18)} ${lerp(baseY, tipG[1], 0.18)} L${sideX - sideDir * 3} ${baseY + 13} Z`
    : `M${bx - 14} ${baseY + (below ? 3 : -3)} L${lerp(bx, tipG[0], 0.18)} ${lerp(baseY, tipG[1], 0.18)} L${bx + 14} ${baseY + (below ? 3 : -3)} Z`;
  let used = false; // only the one red keyword (its first occurrence)
  const rows = ls.map((s) => { if (used) return [s, "", ""] as const; const r = redSplit(s, l.red); if (r[1]) used = true; return r; });
  const y0 = cy - ((ls.length - 1) * BFS * LINE_H) / 2 + (BFS * CAP) / 2;
  const txt = { textAnchor: "middle" as const, fontFamily: IMPACT, fontSize: BFS, letterSpacing: BLS };
  return (
    <g opacity={op} transform={scaleAt(sideDir ? sideX : bx, baseY, k)}>
      {part === "tail" && <>
        <rect x={cx - w / 2 - 8} y={cy - h / 2 - 4} width={w + 16} height={h + 16} rx={Math.min(h * 0.34, 36)} fill="#000" opacity={0.6} filter="url(#avh-b8)" />
        <path d={tail} fill={BOX} stroke={WHITE} strokeOpacity={0.85} strokeWidth={3} strokeLinejoin="round" />
      </>}
      {part === "body" && <>
        <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={Math.min(h * 0.34, 34)} fill={BOX} fillOpacity={0.94} stroke={WHITE} strokeOpacity={0.85} strokeWidth={3} />
        <path d={joint} fill={BOX} />
        {rows.map((r, i) => (
          <g key={i}>
            {r[1] && <text {...txt} x={cx} y={y0 + i * BFS * LINE_H} filter="url(#avh-b8)" opacity={0.9}>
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
  const env = sm(a, a + 40, t) * (1 - sm(b - 1, b + 1, t));
  let pulse = 0;
  HEARTBEATS.forEach((f, i) => { const d = t - f; if (d >= -1 && d < 14) pulse = Math.max(pulse, (i % 2 ? 0.65 : 1) * Math.exp(-Math.max(0, d) / 3.2) * sm(-1, 0.5, d)); });
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#avh-vig)" opacity={0.72 * env} />
      <rect x={0} y={0} width={1080} height={1920} fill="url(#avh-beat)" opacity={0.55 * env * pulse} />
    </g>
  );
};

// ---------------------------------------------------------------- TYPED CAPTION (lower third)
const CAP_FS = 52, CAP_LS = 1.5, CAP_ADV = 0.6 * CAP_FS + CAP_LS; // Courier New Bold advances 0.6 em
export const CAPTION_YS = [1500, 1578]; // below the summit name tags (~1300-1375)
const GOLD_WORDS = CAPTION_2.trim().split(" ").pop()?.replace(/[.!?]+$/, "") ?? ""; // "FINISHED"
const CUR_ON = B.caption1[0] - 6;
/** both lines type in the first ~60% of their beat so the full text holds longer */
const TYPE_FRAC = 0.6;
const typeEnd = (a: number, b: number) => a + Math.round((b - a) * TYPE_FRAC);
const typed = (len: number, a: number, b: number, t: number) => (t < a ? 0 : Math.min(len, Math.floor(((t - a) * len) / (b - a) + 1e-6) + 1));
/** frames a character appears (typewriter key SFX) */
export const typeFrames = (s: string, a: number, b: number) => [...s].map((_, i) => Math.ceil(a + (i * (b - a)) / s.length));
const C1: [number, number] = [B.caption1[0], typeEnd(B.caption1[0], B.caption1[1])];
const C2: [number, number] = [B.caption2[0], typeEnd(B.caption2[0], B.caption2[1])];
const Caption: React.FC<{ t: number }> = ({ t }) => {
  if (t < CUR_ON || t > LOOP_AT + 9) return null;
  const n1 = typed(CAPTION_1.length, C1[0], C1[1], t);
  const n2 = typed(CAPTION_2.length, C2[0], C2[1], t);
  const xOf = (s: string) => 540 - (s.length * CAP_ADV - CAP_LS) / 2;
  const [y1, y2] = CAPTION_YS;
  const typing = (t >= C1[0] && t <= C1[1]) || (t >= C2[0] && t <= C2[1]);
  const blinkOn = typing || Math.floor((t - CUR_ON) / 8) % 2 === 0;
  const on2 = t >= C2[0];
  const curX = on2 ? xOf(CAPTION_2) + n2 * CAP_ADV : xOf(CAPTION_1) + n1 * CAP_ADV;
  const curY = on2 ? y2 : y1;
  const plateW = Math.max(CAPTION_1.length, CAPTION_2.length) * CAP_ADV + 140;
  const plateH = lerp(118, 196, sm(C2[0] - 4, C2[0] + 2, t));
  const gi = CAPTION_2.indexOf(GOLD_WORDS);
  const seg2 = gi >= 0 ? [CAPTION_2.slice(0, gi), GOLD_WORDS, CAPTION_2.slice(gi + GOLD_WORDS.length)] : [CAPTION_2, "", ""];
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
      <rect x={540 - plateW / 2} y={y1 - 70} width={plateW} height={plateH} rx={44} fill="#000" opacity={0.72 * sm(CUR_ON, CUR_ON + 6, t)} filter="url(#avh-b22)" />
      {n1 > 0 && <text x={xOf(CAPTION_1)} y={y1} {...txt} fill={WHITE} strokeWidth={6} {...outline}>{CAPTION_1.slice(0, n1)}</text>}
      {n2 > 0 && <text x={xOf(CAPTION_2)} y={y2} {...txt} filter="url(#avh-b8)" opacity={0.9}>{spans(true)}</text>}
      {n2 > 0 && <text x={xOf(CAPTION_2)} y={y2} {...txt} strokeWidth={6} {...outline}>{spans(false)}</text>}
      {blinkOn && <rect x={curX + 4} y={curY - CAP_FS * 0.72} width={CAP_FS * 0.48} height={CAP_FS * 0.86} fill={WHITE} opacity={0.92} />}
    </g>
  );
};

// ---------------------------------------------------------------- the whole HUD
export const Hud: React.FC<{ t: number }> = ({ t }) => {
  const showTags = t >= FIRST_POP && t <= LOOP_AT + 9;
  const bub = resolveBubble(t);
  return (
    <g>
      <SilenceVignette t={t} />
      <Title t={t} />
      {bub && <BubbleView b={bub} t={t} part="tail" />}
      {showTags && <Tags t={t} bodies={bodiesAt(t)} />}
      {bub && <BubbleView b={bub} t={t} part="body" />}
      <Caption t={t} />
    </g>
  );
};

/** frames where HUD things happen (for the audio agent / integrator SFX) */
export const TEXT_POPS = {
  tags: [...Object.values(TAG_POP), ...Object.values(revealPops()).filter(Number.isFinite)],
  bubbles: LINES.map((l) => l.a),
  clipTicks: CLIP_TICKS,
  titleFlip: [B.whichOne, TITLE_BACK],
  cursorOn: CUR_ON,
  caption1Keys: typeFrames(CAPTION_1, C1[0], C1[1]),
  caption2Keys: typeFrames(CAPTION_2, C2[0], C2[1]),
  heartbeats: HEARTBEATS,
};
/** debug: candidate scores of line i (test only) */
export const bubbleScores = (i: number) => candsOf(LINES[i]).map((c, _k, _a, d: Record<string, number> = {}) => ({ mode: c.mode, rows: c.ls.length, score: +scoreCand(c, LINES[i], d).toFixed(3), ...d }));
