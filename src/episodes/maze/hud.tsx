// THE MAZE. HUD (screen space). OWNED BY THE HUD agent.
// 1. L1 "WHO GETS OUT FIRST?" top-centre (y 330): full at frame 0, fades 140-150; eases back in 732-748 for the loop seam.
// 2. THE CLOCK (WORDS.CLOCK 0-640): a slim dark panel 'GATE CLOSES IN' + big m:ss under L1; slides up when L1 fades;
//    turns red under 1:00 (with a flash), pulses in the last 0:30; hidden 628-640 (reveal); fades back in 732-748 (30:00).
// 3. WRONG TURNS: n (n = X_MARKS drawn so far) under the clock 50-600, pops on every new X.
// 4. NOTEBOOK INSERTS (WORDS.NOTEBOOK): a spiral notebook page grows out of the perfectionist to the lower-left
//    (picture-in-picture): 'PERFECT ROUTE v.n' + his 7x9 maze in graphite + his route in blue pencil, drawn on by a pencil.
//    v.1 rough (half the walls, wobbly), v.7 tidier with two crossed-out attempts, v.12 ruler-neat with ticks + check.
//    His paper is wrong in one place: it leaves out the hedge [2,0,E], so his route runs (2,0) -> (3,0) -> the gate.
// 5. "PERFECT." white bubble from pHead (WORDS.PERFECT).
// 6. L2 "HIS WRONG TURNS / BECAME THE MAP." (WORDS.L2) low-centre over a soft scrim, 'MAP' gold, so the top-down map stays clear.
// Every word stays inside the phone safe area (x 60-1020, y 270-1650).
import React from "react";
import { clamp, ease, lerp } from "../../kit/core";
import { CHALK, FILM, GOLD, INK, RED, WHITE, WORDS, cam, cellToWorld, clockAt, fmtClock, keysAt, w2s } from "./tl";
import { MAZE_H, MAZE_W, P_KEYS, P_PAPER, WALLS, X_MARKS } from "./mazeData";
import { pHead } from "./castP";

const MONO = 'Consolas, "Lucida Console", "Courier New", monospace';
const HAND = '"Segoe Print", "Comic Sans MS", cursive';
const wrap = (t: number) => ((t % FILM) + FILM) % FILM;
const SAFE = { x0: 60, x1: 1020, y0: 270, y1: 1650 };
const ADV = 0.55; // Consolas advance per em
const monoW = (s: string, fs: number, ls: number) => s.length * (fs * ADV + ls) - ls;
const hash = (i: number, seed: number) => { const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return v - Math.floor(v); };

export const HudDefs: React.FC = () => (
  <defs>
    <filter id="mz-h-soft" x="-20%" y="-60%" width="140%" height="220%">
      <feDropShadow dx={0} dy={2} stdDeviation={3} floodColor="#000" floodOpacity={0.85} />
    </filter>
    <filter id="mz-h-big" x="-10%" y="-50%" width="120%" height="200%">
      <feDropShadow dx={0} dy={4} stdDeviation={8} floodColor="#000" floodOpacity={0.9} />
    </filter>
    <filter id="mz-h-card" x="-25%" y="-25%" width="150%" height="160%">
      <feDropShadow dx={0} dy={12} stdDeviation={14} floodColor="#000" floodOpacity={0.65} />
    </filter>
    <filter id="mz-h-glow" x="-30%" y="-80%" width="160%" height="260%">
      <feGaussianBlur in="SourceGraphic" stdDeviation={7} result="g" />
      <feMerge><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter id="mz-h-blur" x="-40%" y="-80%" width="180%" height="260%">
      <feGaussianBlur in="SourceGraphic" stdDeviation={10} />
    </filter>
    <linearGradient id="mz-h-paper" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#fbf8ef" />
      <stop offset="1" stopColor="#ece5d3" />
    </linearGradient>
    <linearGradient id="mz-h-panel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#0d0e16" stopOpacity={0.72} />
      <stop offset="1" stopColor="#06070b" stopOpacity={0.6} />
    </linearGradient>
    <linearGradient id="mz-h-scrim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#000" stopOpacity={0} />
      <stop offset="0.45" stopColor="#000" stopOpacity={0.5} />
      <stop offset="1" stopColor="#000" stopOpacity={0.7} />
    </linearGradient>
  </defs>
);

// ---------------------------------------------------------------- L1
const TOP_FS = 56, TOP_LS = 6, TOP_Y = 330;
const LOOP_IN: [number, number] = [732, 748];
const loopIn = (k: number) => ease.inOut(clamp((k - LOOP_IN[0]) / (LOOP_IN[1] - LOOP_IN[0])));
const l1Op = (k: number) => (k < 705 ? 1 - ease.inOut(clamp((k - (WORDS.L1.out - 10)) / 10)) : loopIn(k));
const Line1: React.FC<{ k: number }> = ({ k }) => {
  const op = l1Op(k);
  if (op <= 0.001) return null;
  return (
    <g>
    <rect x={118} y={TOP_Y - 54} width={844} height={76} rx={22} fill="#0a0812" opacity={0.74 * op} />
    <text x={540 + TOP_LS / 2} y={TOP_Y} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={TOP_FS}
      letterSpacing={TOP_LS} fill={WHITE} opacity={op} filter="url(#mz-h-big)">{WORDS.L1.text}</text>
    </g>
  );
};

// ---------------------------------------------------------------- THE CLOCK + WRONG TURNS
const PANEL_W = 330, PANEL_H = 146, LBL_FS = 23, LBL_LS = 6, DIG_FS = 84, DIG_LS = 6;
const clockTop = (k: number) => {
  // under L1 while L1 shows; slides up into its place when L1 fades (and back down for the loop seam)
  const up = k < 705 ? ease.inOut(clamp((k - 142) / 16)) : 1 - loopIn(k);
  return lerp(362, 292, up);
};
const Clock: React.FC<{ k: number }> = ({ k }) => {
  const [c0, c1] = WORDS.CLOCK;
  const op = k < 705 ? (k < c0 ? 0 : 1 - ease.inOut(clamp((k - (c1 - 12)) / 12))) : loopIn(k);
  if (op <= 0.001) return null;
  const s = clockAt(k);
  const red = s < 60;
  const Y = clockTop(k);
  // red flash when it turns red (frame ~450), pulse in the last 0:30 (540-600)
  const turnF = 450;
  const flash = k >= turnF && k < turnF + 14 ? 1 - (k - turnF) / 14 : 0;
  const pulse = s <= 30 && s > 0 ? 0.5 + 0.5 * Math.cos((2 * Math.PI * (k - 540)) / 12) : 0;
  const sc = 1 + 0.07 * pulse + 0.06 * flash;
  const col = red ? RED : WHITE;
  const cx = 540, cy = Y + PANEL_H / 2;
  return (
    <g opacity={op} transform={`translate(${cx} ${cy}) scale(${sc.toFixed(4)}) translate(${-cx} ${-cy})`}>
      <g filter="url(#mz-h-soft)">
        <rect x={cx - PANEL_W / 2} y={Y} width={PANEL_W} height={PANEL_H} rx={24} fill="url(#mz-h-panel)"
          stroke={red ? RED : WHITE} strokeOpacity={red ? 0.55 + 0.4 * Math.max(pulse, flash) : 0.18} strokeWidth={red ? 2.5 : 1.5} />
      </g>
      <text x={cx + LBL_LS / 2} y={Y + 38} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={LBL_FS}
        letterSpacing={LBL_LS} fill={col} fillOpacity={0.86}>GATE CLOSES IN</text>
      <line x1={cx - 112} y1={Y + 54} x2={cx + 112} y2={Y + 54} stroke={col} strokeOpacity={0.22} strokeWidth={1.5} />
      <g filter={red ? "url(#mz-h-glow)" : undefined} opacity={red ? 0.85 + 0.15 * pulse : 1}>
        <text x={cx + DIG_LS / 2} y={Y + 124} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={DIG_FS}
          letterSpacing={DIG_LS} fill={col}>{fmtClock(s)}</text>
      </g>
    </g>
  );
};

const WT_FS = 25, WT_LS = 4, WT_SPAN: [number, number] = [50, 600];
const WrongTurns: React.FC<{ k: number }> = ({ k }) => {
  const [a, b] = WT_SPAN;
  if (k < a || k >= b) return null;
  const op = ease.out(clamp((k - a) / 6)) * (1 - ease.in(clamp((k - (b - 6)) / 6)));
  const drawn = X_MARKS.filter(([f]) => f <= k);
  const n = drawn.length;
  const last = n ? drawn[n - 1][0] : -99;
  const pop = 1 - ease.out(clamp((k - last) / 10)); // 1 on the frame a new X is drawn
  const txt = `WRONG TURNS: ${n}`;
  const w = monoW(txt, WT_FS, WT_LS) + 58 + 26, h = 46;
  const cx = 540, cy = clockTop(k) + PANEL_H + 14 + h / 2;
  const x0 = cx - w / 2;
  const sc = 1 + 0.16 * pop;
  return (
    <g opacity={op} transform={`translate(${cx} ${cy}) scale(${sc.toFixed(4)}) translate(${-cx} ${-cy})`}>
      <g filter="url(#mz-h-soft)">
        <rect x={x0} y={cy - h / 2} width={w} height={h} rx={h / 2} fill="#07080c" fillOpacity={0.62}
          stroke={CHALK} strokeOpacity={0.2 + 0.6 * pop} strokeWidth={1.5} />
      </g>
      {/* a little chalk X */}
      <g stroke={CHALK} strokeWidth={4} strokeLinecap="round" filter={pop > 0.05 ? "url(#mz-h-glow)" : undefined}>
        <line x1={x0 + 24} y1={cy - 9} x2={x0 + 42} y2={cy + 9} />
        <line x1={x0 + 42} y1={cy - 9} x2={x0 + 24} y2={cy + 9} />
      </g>
      <text x={x0 + 58} y={cy + WT_FS * 0.35} fontFamily={MONO} fontWeight={700} fontSize={WT_FS} letterSpacing={WT_LS}
        fill={WHITE} fillOpacity={0.92}>{txt}</text>
    </g>
  );
};

// ---------------------------------------------------------------- the perfectionist's head (screen) with a fallback
const pHeadScreen = (t: number): { x: number; y: number; r: number } => {
  const h = pHead(t);
  const k = cam(t).k;
  if (h) { const [x, y] = w2s(t, h.x, h.y); return { x, y, r: h.r * k }; }
  const seated = t < P_KEYS[0][0];
  const [cx, cy] = seated ? [3, 8] : keysAt(P_KEYS, t);
  const [wx, wy] = cellToWorld(cx, cy, t);
  const [x, y] = w2s(t, wx, wy - (seated ? 92 : 112));
  return { x, y, r: 11 * k };
};

// ---------------------------------------------------------------- NOTEBOOK PAGE
const PW = 380, PH = 500, S = 38, GX = (PW - 7 * S) / 2 + 12, GY = 104; // page size, maze cell size + origin (page coords)
const GRAPH = "#30343f", BLUE = "#2b59d1", RPEN = "#c8423b";
type Pt = [number, number];
const cc = (x: number, y: number): Pt => [GX + (x + 0.5) * S, GY + (y + 0.5) * S];
/** his paper maze: the real walls minus the one he got wrong ([2,0,E]) */
const PAPER_WALLS = WALLS.filter(([x, y, d]) => !(x === 2 && y === 0 && d === "E"));
const WALL_SEGS: [Pt, Pt][] = PAPER_WALLS.map(([x, y, d]) =>
  d === "E" ? [[GX + (x + 1) * S, GY + y * S], [GX + (x + 1) * S, GY + (y + 1) * S]] : [[GX + x * S, GY + (y + 1) * S], [GX + (x + 1) * S, GY + (y + 1) * S]],
);
const BORDER_SEGS: [Pt, Pt][] = [
  [[GX, GY], [GX + 3 * S, GY]], [[GX + 4 * S, GY], [GX + MAZE_W * S, GY]],
  [[GX + MAZE_W * S, GY], [GX + MAZE_W * S, GY + MAZE_H * S]], [[GX + MAZE_W * S, GY + MAZE_H * S], [GX, GY + MAZE_H * S]], [[GX, GY + MAZE_H * S], [GX, GY]],
];
const iGate = P_PAPER.findIndex(([x, y]) => x === 2 && y === 0);
const ROUTE: Pt[] = [...P_PAPER.slice(0, iGate + 1), [3, 0] as [number, number]].map(([x, y]) => cc(x, y));
ROUTE.push([GX + 3.5 * S, GY - 18]);
const OLD_A: Pt[] = [[3, 8], [2, 8], [1, 8], [1, 7], [0, 7], [0, 6], [0, 5]].map(([x, y]) => cc(x, y));
const OLD_B: Pt[] = [[3, 3], [3, 2], [3, 1], [3, 0]].map(([x, y]) => cc(x, y));

type Ver = { walls: number; jit: number; wallOp: number; wallW: number; routeJit: number; neat: boolean; crossed: boolean };
const VER: Record<string, Ver> = {
  "v.1": { walls: 0.5, jit: 3.2, wallOp: 0.75, wallW: 3.2, routeJit: 3.5, neat: false, crossed: false },
  "v.7": { walls: 0.86, jit: 1.3, wallOp: 0.85, wallW: 3.4, routeJit: 1.4, neat: false, crossed: true },
  "v.12": { walls: 1, jit: 0, wallOp: 0.95, wallW: 3.6, routeJit: 0, neat: true, crossed: false },
};
const wob = ([a, b]: [Pt, Pt], j: number, i: number, seed: number) => {
  if (j === 0) return `M${a[0]} ${a[1]} L${b[0]} ${b[1]}`;
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const r = (q: number) => (hash(i * 7 + q, seed) - 0.5) * 2 * j;
  const mx = (a[0] + b[0]) / 2 + nx * r(1) * 1.6, my = (a[1] + b[1]) / 2 + ny * r(1) * 1.6;
  return `M${(a[0] + r(2)).toFixed(1)} ${(a[1] + r(3)).toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${(b[0] + r(4)).toFixed(1)} ${(b[1] + r(5)).toFixed(1)}`;
};
const jitter = (pts: Pt[], j: number, seed: number): Pt[] => pts.map(([x, y], i) => [x + (hash(i, seed) - 0.5) * 2 * j, y + (hash(i, seed + 3) - 0.5) * 2 * j]);
/** the first fraction p of a polyline + its head point */
const partial = (pts: Pt[], p: number): { d: string; head: Pt } => {
  const lens = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  const total = lens.reduce((s, v) => s + v, 0);
  let left = total * clamp(p), d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`, head: Pt = pts[0];
  for (let i = 0; i < lens.length; i++) {
    if (left >= lens[i]) { head = pts[i + 1]; d += ` L${head[0].toFixed(1)} ${head[1].toFixed(1)}`; left -= lens[i]; continue; }
    const u = lens[i] ? left / lens[i] : 0;
    head = [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)];
    d += ` L${head[0].toFixed(1)} ${head[1].toFixed(1)}`;
    break;
  }
  return { d, head };
};
const scribble = (pts: Pt[], amp: number, step: number) => {
  const out: Pt[] = [];
  let sgn = 1;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L, ny = (bx - ax) / L;
    for (let s = 0; s < L; s += step) { const u = s / L; out.push([lerp(ax, bx, u) + nx * amp * sgn, lerp(ay, by, u) + ny * amp * sgn]); sgn = -sgn; }
  }
  return "M" + out.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L");
};

const Page: React.FC<{ ver: string; rp: number }> = ({ ver, rp }) => {
  const V = VER[ver] ?? VER["v.12"];
  const seed = ver.length * 11 + (ver === "v.7" ? 5 : 0);
  const walls = WALL_SEGS.map((s, i) => ({ s, i })).filter(({ i }) => hash(i, 4) < V.walls);
  const route = jitter(ROUTE, V.routeJit, seed + 20);
  const { d, head } = partial(route, rp);
  const end = route[route.length - 1];
  const ruleYs = Array.from({ length: 16 }, (_, i) => 76 + i * 28).filter((y) => y < PH - 10);
  const rings = Array.from({ length: 11 }, (_, i) => 30 + i * ((PW - 60) / 10));
  const headerX = 58;
  return (
    <g>
      {/* paper */}
      <rect x={0} y={0} width={PW} height={PH} rx={6} fill="url(#mz-h-paper)" />
      {ruleYs.map((y) => <line key={y} x1={8} y1={y} x2={PW - 8} y2={y} stroke="#9fbde6" strokeOpacity={0.55} strokeWidth={1.2} />)}
      <line x1={44} y1={30} x2={44} y2={PH - 6} stroke="#e48b8b" strokeOpacity={0.7} strokeWidth={1.6} />
      {/* spiral binding */}
      {rings.map((x) => (
        <g key={x}>
          <circle cx={x} cy={16} r={5} fill="#2a2722" />
          <path d={`M${x - 4} ${16} C${x - 4} ${-6} ${x + 7} ${-6} ${x + 6} ${12}`} fill="none" stroke="#c9ccd3" strokeWidth={3} strokeLinecap="round" />
        </g>
      ))}
      {/* header */}
      <text x={headerX} y={70} fontFamily={HAND} fontWeight={700} fontSize={30} fill={GRAPH}>
        PERFECT ROUTE <tspan fill={BLUE}>{ver}</tspan>
      </text>
      {V.neat && (
        <g stroke={BLUE} strokeWidth={2} strokeLinecap="round">
          <line x1={headerX} y1={80} x2={headerX + 300} y2={80} />
          <line x1={headerX} y1={85} x2={headerX + 300} y2={85} />
        </g>
      )}
      {/* his maze in graphite */}
      <g fill="none" stroke={GRAPH} strokeOpacity={V.wallOp} strokeWidth={V.wallW} strokeLinecap="round">
        {BORDER_SEGS.map((s, i) => <path key={`b${i}`} d={wob(s, V.jit, 100 + i, seed)} strokeWidth={V.wallW + 0.8} />)}
        {walls.map(({ s, i }) => <path key={i} d={wob(s, V.jit, i, seed)} />)}
      </g>
      {V.neat && (
        <g stroke={GRAPH} strokeOpacity={0.55} strokeWidth={1.2}>
          {/* ruler ticks along the top and the left edge (he measured every hedge) */}
          {Array.from({ length: MAZE_W + 1 }, (_, i) => <line key={`t${i}`} x1={GX + i * S} y1={GY - 8} x2={GX + i * S} y2={GY - 3} />)}
          {Array.from({ length: MAZE_H + 1 }, (_, i) => <line key={`l${i}`} x1={GX - 8} y1={GY + i * S} x2={GX - 3} y2={GY + i * S} />)}
        </g>
      )}
      {/* crossed-out attempts (v.7) */}
      {V.crossed && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {[OLD_A, OLD_B].map((pts, i) => (
            <g key={i}>
              <path d={partial(jitter(pts, 1.5, 40 + i), 1).d} stroke={BLUE} strokeOpacity={0.7} strokeWidth={3.5} />
              <path d={scribble(pts, 7, 4.5)} stroke={GRAPH} strokeOpacity={0.9} strokeWidth={2.4} />
            </g>
          ))}
        </g>
      )}
      {/* the start + the exit he believes in */}
      <circle cx={ROUTE[0][0]} cy={ROUTE[0][1]} r={6} fill={BLUE} />
      {/* the route in blue pencil */}
      {rp > 0 && <path d={d} fill="none" stroke={BLUE} strokeOpacity={0.92} strokeWidth={V.neat ? 7 : 6.5} strokeLinecap="round" strokeLinejoin="round" />}
      {rp >= 1 && (
        <path d={`M${end[0] - 9} ${end[1] + 11} L${end[0]} ${end[1]} L${end[0] + 9} ${end[1] + 11}`}
          fill="none" stroke={BLUE} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      )}
      {V.neat && rp >= 1 && (
        <path d={`M${PW - 66} ${PH - 30} l10 11 l22 -26`} fill="none" stroke={RPEN} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
      )}
      {/* the pencil drawing it */}
      {rp > 0 && rp < 1 && (
        <g transform={`translate(${head[0].toFixed(1)} ${head[1].toFixed(1)}) rotate(38)`}>
          <path d="M0 0 L7 -16 L-7 -16 Z" fill="#e9cfa6" />
          <path d="M0 0 L2.6 -6 L-2.6 -6 Z" fill="#20232b" />
          <rect x={-7} y={-80} width={14} height={64} fill="#f0bf2e" />
          <rect x={-7} y={-80} width={4.5} height={64} fill="#fff" fillOpacity={0.25} />
          <rect x={-7} y={-92} width={14} height={12} fill="#b9bcc4" />
          <rect x={-7} y={-102} width={14} height={11} rx={3} fill="#e58f9b" />
        </g>
      )}
    </g>
  );
};

// big and clear (user 12-08): ~560x740 on screen, above him; v.7 sits on the right (the action taker is top-left then)
const CARD_POS: Record<string, Pt> = { "v.1": [330, 1050], "v.7": [745, 1050], "v.12": [330, 1050] };
const CARD_ROT = -2.5, CARD_S = 1.48;
const Notebook: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const on = WORDS.NOTEBOOK.find(([a, b]) => k >= a && k < b);
  if (!on) return null;
  const [a, b, ver] = on;
  const CARD_C = CARD_POS[ver] ?? CARD_POS["v.1"];
  const dt = k - a, len = b - a;
  const ph = pHeadScreen(t);
  // his notebook, on his lap; when the camera has him off-screen (the X close-up) the page grows from the lower-left corner
  const visible = ph.x > 40 && ph.x < 1040 && ph.y > 300 && ph.y < 1700;
  const ax = visible ? ph.x : 120, ay = visible ? ph.y + ph.r + 26 : 1640;
  const pin = ease.out(clamp(dt / 7)), sc = lerp(0.12, 1, ease.back(clamp(dt / 8)));
  const outU = ease.in(clamp((dt - (len - 6)) / 6));
  const x = lerp(ax, CARD_C[0], pin * (1 - outU)), y = lerp(ay, CARD_C[1], pin * (1 - outU));
  const s = CARD_S * sc * (1 - 0.85 * outU);
  const rot = lerp(8, CARD_ROT, ease.out(clamp(dt / 10)));
  const op = clamp(dt / 2) * (1 - outU);
  const rp = ease.inOut(clamp((dt - 5) / Math.max(6, len - 13)));
  const lead = visible ? clamp((dt - 4) / 4) * (1 - outU) : 0;
  return (
    <g opacity={op}>
      {lead > 0.01 && (
        <line x1={CARD_C[0] + (CARD_C[0] > 540 ? -1 : 1) * ((PW / 2) * CARD_S - 4)} y1={CARD_C[1] + 120} x2={ax - 6} y2={ay} stroke={WHITE} strokeOpacity={0.45 * lead}
          strokeWidth={2} strokeDasharray="2 7" strokeLinecap="round" />
      )}
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(2)}) scale(${s.toFixed(4)}) translate(${-PW / 2} ${-PH / 2})`}>
        <g filter="url(#mz-h-card)"><rect x={0} y={0} width={PW} height={PH} rx={6} fill="#ece5d3" /></g>
        <Page ver={ver} rp={rp} />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- "PERFECT." bubble
const B_FS = 44, B_LS = 3;
const Perfect: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const { in: a0, out: a1, text } = WORDS.PERFECT;
  if (k < a0 || k >= a1) return null;
  const h = pHeadScreen(t);
  const w = monoW(text, B_FS, B_LS) + 60, bh = 82;
  const cx = clamp(h.x + h.r + w / 2 + 6, SAFE.x0 + w / 2, SAFE.x1 - w / 2);
  const cy = clamp(h.y - h.r - 64 - bh / 2, SAFE.y0 + bh / 2, SAFE.y1 - bh / 2);
  const tb = cx - w / 2 + 46, ty = cy + bh / 2;
  const tipX = h.x + h.r * 0.6, tipY = h.y - h.r - 8;
  const sc = ease.back(clamp((k - a0) / 7)) * (1 - ease.in(clamp((k - (a1 - 6)) / 6)));
  const wb = Math.sin((k - a0) * 0.4) * 1.5 * (1 - clamp((k - a0) / 18));
  if (sc <= 0.001) return null;
  return (
    <g transform={`translate(${tipX} ${tipY}) scale(${sc.toFixed(4)}) rotate(${wb.toFixed(2)}) translate(${-tipX} ${-tipY})`} filter="url(#mz-h-soft)">
      <path d={`M${tb - 12} ${ty - 2} L${tipX} ${tipY} L${tb + 20} ${ty - 2} Z`} fill={WHITE} />
      <rect x={cx - w / 2} y={cy - bh / 2} width={w} height={bh} rx={bh / 2} fill={WHITE} />
      <text x={cx + B_LS / 2} y={cy + B_FS * 0.35} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={B_FS}
        letterSpacing={B_LS} fill={INK}>{text}</text>
    </g>
  );
};

// ---------------------------------------------------------------- L2
const L2_FS = 66, L2_LS = 5, L2_Y1 = 1566, L2_Y2 = 1640;
const L2_A = "HIS WRONG TURNS", L2_B = "BECAME THE MAP.";
const Line2: React.FC<{ k: number }> = ({ k }) => {
  const { in: a0, out: a1 } = WORDS.L2;
  if (k < a0 - 10 || k >= a1) return null;
  const scrim = ease.inOut(clamp((k - (a0 - 10)) / 14)) * (1 - ease.inOut(clamp((k - (a1 - 8)) / 8)));
  const out = 1 - ease.in(clamp((k - (a1 - 7)) / 7));
  const ln = (d: number) => ease.out(clamp((k - a0 - d) / 12)) * out;
  const o1 = ln(0), o2 = ln(7);
  const glow = ease.inOut(clamp((k - a0 - 14) / 10)) * out;
  const adv = L2_FS * ADV + L2_LS;
  const xB = 540 - monoW(L2_B, L2_FS, L2_LS) / 2, xMap = xB + 11 * adv; // 'MAP' starts at char 11
  const y2 = L2_Y2 + 22 * (1 - o2);
  const txt = { fontFamily: MONO, fontWeight: 700, fontSize: L2_FS, letterSpacing: L2_LS } as const;
  return (
    <g>
      <rect x={0} y={1400} width={1080} height={520} fill="url(#mz-h-scrim)" opacity={scrim} />
      <text x={540 + L2_LS / 2} y={L2_Y1 + 22 * (1 - o1)} textAnchor="middle" {...txt} fill={WHITE} opacity={o1} filter="url(#mz-h-big)">{L2_A}</text>
      {glow > 0.02 && <text x={xMap} y={y2} {...txt} fill={GOLD} opacity={0.75 * glow} filter="url(#mz-h-blur)">MAP</text>}
      <text x={xB} y={y2} {...txt} fill={WHITE} opacity={o2} filter="url(#mz-h-big)">
        BECAME THE <tspan fill={GOLD}>MAP</tspan>.
      </text>
    </g>
  );
};

export const Hud: React.FC<{ t: number }> = ({ t }) => {
  const k = wrap(t);
  return (
    <g>
      <Notebook k={k} t={t} />
      <Perfect k={k} t={t} />
      <Clock k={k} />
      <WrongTurns k={k} />
      <Line1 k={k} />
      <Line2 k={k} />
    </g>
  );
};
