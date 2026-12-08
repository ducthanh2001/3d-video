// AVATAR. WORLD agent. Three sets on one black 2.5D stage (style of skip/timemoney world.tsx):
//  - PLAYER 1's small bedroom (lane-local, scene.tsx shifts it up by LANE_DY): lit white = real effort;
//  - PLAYER 2's living room: dark, lit only by THE TV (TV_BLUE = the fake world); the TV screen is a pixel game whose
//    avatar levels up (tl.TV_LVL) with a gold flash per level; crown from LV 99; at the end it is blocked: GAME OVER;
//  - the indoor gym court (x 1800..3400): polished wood, dark bleachers, top lights, the hoop.
// Objects are authored in FIGURE-PLANE coords and drawn at a depth q about a vanishing point (q = 1 figure plane).
// ScreenFX: tape REWIND 30-48, gold SPAWN burst 330-346, pixel WIPE 466-472, vignette + grain. Pure function of t.
import React from "react";
import { clamp, ease, hash, lerp, noise1 } from "../../kit/core";
import { BALL, BG, COMBO_SWISH, COURT, F_HIT, FLOOR_Y, GOLD, MISSES, P1, P1_SWISH, P2, RED, TV_BLUE, TV_LVL, cam, keyAt, stageAt, u } from "./tl";

const f1 = (n: number) => n.toFixed(1);
type Pt = [number, number];
const pts = (p: Pt[]) => p.map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ");

// ---------------------------------------------------------------- perspective
type VP = { x: number; y: number };
const prj = (vp: VP, x: number, y: number, q: number): Pt => [vp.x + (x - vp.x) * q, vp.y + (y - vp.y) * q];
const depthT = (vp: VP, q: number) => `translate(${f1(vp.x)} ${f1(vp.y)}) scale(${q.toFixed(4)}) translate(${f1(-vp.x)} ${f1(-vp.y)})`;
const Dg: React.FC<{ vp: VP; q: number; op?: number; children: React.ReactNode }> = ({ vp, q, op, children }) => (
  <g transform={depthT(vp, q)} opacity={op}>{children}</g>
);
type BoxC = { front: string; top: string; side: string; edge?: string };
const Box: React.FC<{ vp: VP; x0: number; x1: number; y0: number; y1: number; qN: number; qF: number; c: BoxC; op?: number }> = ({ vp, x0, x1, y0, y1, qN, qF, c, op }) => {
  const a = prj(vp, x0, y0, qN), b = prj(vp, x1, y0, qN), bf = prj(vp, x1, y0, qF), af = prj(vp, x0, y0, qF);
  const a2 = prj(vp, x0, y1, qN), b2 = prj(vp, x1, y1, qN), bf2 = prj(vp, x1, y1, qF), af2 = prj(vp, x0, y1, qF);
  return (
    <g opacity={op}>
      {vp.x > x1 && <polygon points={pts([b, bf, bf2, b2])} fill={c.side} />}
      {vp.x < x0 && <polygon points={pts([a, af, af2, a2])} fill={c.side} />}
      {y0 > vp.y && <polygon points={pts([a, b, bf, af])} fill={c.top} />}
      <rect x={a[0]} y={a[1]} width={Math.max(0, b[0] - a[0])} height={Math.max(0, a2[1] - a[1])} fill={c.front} />
      {c.edge && <rect x={a[0]} y={a[1] - 0.8} width={Math.max(0, b[0] - a[0])} height={2} fill={c.edge} opacity={0.8} />}
    </g>
  );
};
const WOOD: BoxC = { front: "#25221e", top: "#45413a", side: "#191714", edge: "#635d53" };
const WOOD_DK: BoxC = { front: "#1b1916", top: "#34312b", side: "#121110", edge: "#4c4740" };
const LINEN: BoxC = { front: "#8d8a84", top: "#c9c5bc", side: "#5f5c57", edge: "#e2ded5" };
const COUCH: BoxC = { front: "#2b2d31", top: "#3d4045", side: "#1d1f22", edge: "#4d5056" };
const COUCH_LT: BoxC = { front: "#34373c", top: "#4a4d53", side: "#24262a", edge: "#5d6067" };
const STAND: BoxC = { front: "#151618", top: "#2a2c30", side: "#0e0f10", edge: "#3e4146" };

// ---------------------------------------------------------------- pixel font + sprites (for the TV game)
const FONT: Record<string, string[]> = {
  "0": ["111", "101", "101", "101", "111"], "1": ["010", "110", "010", "010", "111"], "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "111", "001", "111"], "4": ["101", "101", "111", "001", "001"], "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"], "7": ["111", "001", "010", "010", "010"], "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"], L: ["100", "100", "100", "100", "111"], V: ["101", "101", "101", "101", "010"],
  G: ["111", "100", "101", "101", "111"], A: ["010", "101", "111", "101", "101"], M: ["10001", "11011", "10101", "10001", "10001"],
  E: ["111", "100", "110", "100", "111"], O: ["111", "101", "101", "101", "111"], R: ["110", "101", "110", "101", "101"],
  " ": ["00", "00", "00", "00", "00"],
};
const textCells = (s: string) => s.split("").reduce((w, ch, i) => w + (FONT[ch] ?? FONT[" "])[0].length + (i ? 1 : 0), 0);
const pixText = (s: string, x: number, y: number, c: number) => {
  let d = "", cx = x;
  for (const ch of s) {
    const g = FONT[ch] ?? FONT[" "];
    g.forEach((row, r) => { for (let k = 0; k < row.length; k++) if (row[k] === "1") d += `M${f1(cx + k * c)} ${f1(y + r * c)}h${f1(c)}v${f1(c)}h${f1(-c)}z`; });
    cx += (g[0].length + 1) * c;
  }
  return d;
};
type Sprite = string[];
const S_RUN_A: Sprite = ["..ww..", "..ww..", ".jjjj.", "wjjjj.", "..jjw.", "..jj..", ".jjjj.", ".w...w", "w....w", "w....."];
const S_RUN_B: Sprite = ["..ww..", "..ww..", ".jjjj.", ".jjjjw", ".wjj..", "..jj..", ".jjjj.", "..ww..", "..w.w.", ".ww..."];
const S_JUMP: Sprite = ["w....w", "w.ww.w", "wjwwjw", ".jjjj.", "..jj..", "..jj..", ".jjjj.", ".w..w.", "w....w", "......"];
const S_FALLEN: Sprite = ["......ww..", "wwjjjjjj.w", "wwjjjjjjww"];
const S_BLOCK: Sprite = ["g......g", "g......g", "g..hh..g", "g..hh..g", "gggggggg", ".gggggg.", "..gggg..", "..gggg..", "..gggg..", ".gggggg.", ".gg..gg.", ".gg..gg.", ".gg..gg.", "ggg..ggg"];
const S_CROWN: Sprite = ["y.y.y", "yyyyy", "yyyyy"];
const PAL: Record<string, string> = { w: "#ffffff", j: "#0d2a52", g: "#081629", h: "#10233f", y: GOLD };
const spritePaths = (sp: Sprite, x: number, y: number, c: number, flip = false) => {
  const by: Record<string, string> = {};
  const w = sp[0].length;
  sp.forEach((row, r) => { for (let k = 0; k < w; k++) { const ch = row[flip ? w - 1 - k : k]; if (ch === ".") continue; by[ch] = (by[ch] ?? "") + `M${f1(x + k * c)} ${f1(y + r * c)}h${f1(c)}v${f1(c)}h${f1(-c)}z`; } });
  return Object.entries(by).map(([ch, d]) => <path key={ch} d={d} fill={PAL[ch]} />);
};

// ---------------------------------------------------------------- THE TV (P2 room)
const TV = P2.tv;
const SX0 = TV.x0 + 8, SY0 = TV.top + 7, CELL = 4, COLS = 56, ROWS = 30; // screen 224 x 120 world px
const SW = COLS * CELL, SH = ROWS * CELL;
const cellsPath = (cs: [number, number][], c = CELL) => cs.map(([k, r]) => `M${SX0 + k * c} ${SY0 + r * c}h${c}v${c}h${-c}z`).join("");
const GROUND = 24;
const CROWD = (() => {
  const a: [number, number][] = [], b: [number, number][] = [];
  for (const row of [14, 17, 20]) for (let k = 0; k < COLS; k += 2) { const kk = k + (row === 17 ? 1 : 0); (hash(kk * 3.1 + row) > 0.5 ? a : b).push([kk, row]); }
  return { a: cellsPath(a), b: cellsPath(b) };
})();
const col2 = (c0: number, r0: number, n: number): [number, number][] => Array.from({ length: n }, (_, i) => [c0, r0 + i] as [number, number]);
const TV_HOOP = {
  pole: cellsPath(col2(52, 9, 15).concat(col2(53, 9, 15))),
  arm: cellsPath([[49, 9], [50, 9], [51, 9]]),
  board: cellsPath(col2(48, 5, 7)),
  rim: cellsPath([[43, 10], [44, 10], [45, 10], [46, 10], [47, 10]]),
};
const TV_LINE = cellsPath(Array.from({ length: COLS }, (_, k) => [k, GROUND] as [number, number]));
type AvState = { col: number; feet: number; pose: Sprite; flip: boolean; ball: Pt | null; swish: number; blocker: null | { col: number; feet: number } };
/** the avatar's normal loop: run right dribbling, jump shot (swish), run back */
const avLoop = (t: number): AvState => {
  const ph = ((t % 72) + 72) % 72;
  let col: number, feet = GROUND, pose: Sprite, flip = false, ball: Pt | null = null;
  const run = Math.floor(t / 4) % 2 ? S_RUN_A : S_RUN_B;
  if (ph < 36) { col = lerp(6, 30, ph / 36); pose = run; ball = [col + 6, GROUND - 2 - Math.abs(Math.sin(ph * 0.55)) * 5]; }
  else if (ph < 50) {
    col = 30; const k = (ph - 36) / 14; feet = GROUND - 6 * Math.sin(Math.PI * k); pose = S_JUMP;
    if (ph < 41) ball = [col + 2, feet - 12];
    else { const b = clamp((ph - 41) / 11); ball = [lerp(col + 2, 44.5, b), lerp(feet - 12, 9, b) - 9 * Math.sin(Math.PI * b)]; }
  } else { col = lerp(30, 6, (ph - 50) / 22); pose = run; flip = true; }
  if (ph >= 52 && ph < 60) { const b = (ph - 52) / 8; ball = [44.5, lerp(11, GROUND - 2, ease.in(b))]; }
  else if (ph >= 60) { const b = (ph - 60) / 12; ball = [lerp(44.5, 12, b), GROUND - 2 - Math.abs(Math.sin(b * 6)) * 2 * (1 - b)]; }
  return { col, feet, pose, flip, ball, swish: ph >= 52 && ph < 57 ? (ph - 52) / 5 : -1, blocker: null };
};
/** the final sequence: run in, leap 536-540, swatted by the blocker, falls; GAME OVER 548 */
const avAt = (t: number): AvState => {
  if (t < 528) return avLoop(t);
  const L = avLoop(528);
  let col: number, feet = GROUND, pose: Sprite, ball: Pt | null = null;
  const run = Math.floor(t / 3) % 2 ? S_RUN_A : S_RUN_B;
  if (t < 536) { col = lerp(L.col, 27, u(t, 528, 536)); pose = run; ball = [col + 6, GROUND - 2 - Math.abs(Math.sin(t * 0.7)) * 5]; }
  else if (t < 540) { col = 28; feet = GROUND - 7 * ease.out(u(t, 536, 540)); pose = S_JUMP; ball = [col + 2, feet - 12]; }
  else if (t < 546) { const k = u(t, 540, 546); col = lerp(28, 21, k); feet = lerp(GROUND - 7, GROUND, ease.in(k)); pose = k < 0.6 ? S_JUMP : S_FALLEN; }
  else { col = 21; pose = S_FALLEN; }
  if (t >= 540 && t < 550) { const k = u(t, 540, 550); ball = [lerp(30, -6, k), lerp(5, -4, k) + 9 * k * k]; }
  const bc = lerp(58, 33, ease.out(u(t, 520, 532)));
  const bf = t < 534 ? GROUND : t < 540 ? GROUND - 6 * ease.out(u(t, 534, 539)) : GROUND - 6 * (1 - ease.in(u(t, 540, 546)));
  return { col, feet, pose, flip: false, ball, swish: -1, blocker: { col: bc, feet: bf } };
};
const lvAge = (t: number) => { let f0 = -999; for (const [f] of TV_LVL) if (f > 0 && t >= f) f0 = f; return t - f0; };
/** screen brightness (a soft flicker) */
const tvB = (t: number) => 0.92 + 0.08 * noise1(t * 0.35, 7);

const TVScreen: React.FC<{ t: number }> = ({ t }) => {
  const lv = keyAt(TV_LVL, t), age = lvAge(t), flash = age >= 0 && age < 12 ? 1 - age / 12 : 0;
  const A = avAt(t), over = t >= 548, crown = t >= 480;
  const sx = (c: number) => SX0 + Math.round(c) * CELL, sy = (r: number) => SY0 + Math.round(r) * CELL;
  const fallen = A.pose === S_FALLEN;
  const topRow = A.feet - A.pose.length;
  // level badge over his head
  const label = `LV ${lv}`, bc = 3, bw = textCells(label) * bc, bh = 5 * bc;
  const headX = sx(A.col) + (A.pose[0].length * CELL) / 2;
  const badgeY = sy(topRow) - (crown ? 3 * CELL + 3 : 3) - bh - 4;
  const bx = clamp(headX - bw / 2, SX0 + 3, SX0 + SW - bw - 3), by = Math.max(SY0 + 3, badgeY);
  // GAME OVER sits where the HUD's big screen-space GAME OVER is (540, 760) at the current camera, so the two read as one
  const c = cam(t), gc = 17 / c.k, gw = textCells("GAME OVER") * gc;
  const gx = clamp(c.cx - gw / 2, SX0 + 1, SX0 + SW - gw - 1), gy = clamp(c.cy - 200 / c.k - 2.5 * gc, SY0 + 1, SY0 + SH - 5 * gc - 1);
  const goK = over ? clamp((t - 547) / 2) : 0;
  const bgBright = u(t, 556, 566);
  const net: [number, number][] = A.swish >= 0 && A.swish > 0.4 ? [[44, 12], [46, 12], [45, 13], [44, 14], [46, 14]] : [[44, 11], [46, 11], [45, 12], [44, 13], [46, 13]];
  return (
    <g clipPath="url(#av-w-tvclip)">
      <rect x={SX0} y={SY0} width={SW} height={SH} fill="url(#av-w-tvsky)" />
      <path d={CROWD.a} fill="#3a8fdc" /><path d={CROWD.b} fill="#7cc8ff" opacity={0.85} />
      <rect x={SX0} y={SY0 + GROUND * CELL} width={SW} height={(ROWS - GROUND) * CELL} fill="#164a86" />
      <path d={TV_LINE} fill="#a6dcff" />
      {[8, 30].map((k) => <rect key={k} x={SX0 + k * CELL} y={SY0 + (GROUND + 1) * CELL} width={CELL} height={(ROWS - GROUND - 1) * CELL} fill="#5aa6ea" opacity={0.6} />)}
      <path d={TV_HOOP.pole} fill="#cfe8ff" /><path d={TV_HOOP.arm} fill="#cfe8ff" /><path d={TV_HOOP.board} fill="#ffffff" /><path d={TV_HOOP.rim} fill="#ffffff" />
      <path d={cellsPath(net)} fill="#d8efff" />
      {A.blocker && <g>{spritePaths(S_BLOCK, sx(A.blocker.col), sy(A.blocker.feet - S_BLOCK.length), CELL)}</g>}
      <g>{spritePaths(A.pose, sx(A.col), sy(topRow), CELL, A.flip)}</g>
      {crown && !fallen && <g>{spritePaths(S_CROWN, headX - 2.5 * CELL, sy(topRow) - 3 * CELL, CELL)}</g>}
      {crown && fallen && <g opacity={0.85}>{spritePaths(S_CROWN, sx(A.col) - 4 * CELL, sy(A.feet) - 3 * CELL, CELL)}</g>}
      {A.ball && <rect x={sx(A.ball[0])} y={sy(A.ball[1])} width={2 * CELL} height={2 * CELL} fill={BALL} />}
      {/* the swat: impact pixels */}
      {t >= 539 && t < 545 && <g opacity={1 - u(t, 539, 545)}>{[[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1.4], [1.4, 0], [-1.4, 0]].map(([dx, dy], i) => { const r = 2 + (t - 539) * 1.6; return <rect key={i} x={sx(32 + dx * r)} y={sy(6 + dy * r)} width={CELL} height={CELL} fill="#ffffff" />; })}</g>}
      {!over && <g>
        <rect x={bx - 3} y={by - 3} width={bw + 6} height={bh + 6} fill="#06162c" opacity={0.78} />
        <path d={pixText(label, bx, by, bc)} fill={age >= 0 && age < 16 ? GOLD : "#ffffff"} />
      </g>}
      {flash > 0 && <g>
        <rect x={SX0} y={SY0} width={SW} height={SH} fill={GOLD} opacity={0.3 * flash} />
        {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2, r = (1 - flash) * 14 + 3; return <rect key={i} x={headX + Math.cos(a) * r * CELL * 0.6 - 2} y={sy(topRow + 4) + Math.sin(a) * r * CELL * 0.5 - 2} width={4} height={4} fill={GOLD} />; })}
      </g>}
      {over && <g>
        <rect x={SX0} y={SY0} width={SW} height={SH} fill="#041026" opacity={0.72 * goK} />
        <rect x={SX0} y={SY0} width={SW} height={SH} fill="#1f62b4" opacity={0.5 * bgBright} />
        <path d={pixText("GAME OVER", gx + gc * 0.35, gy + gc * 0.35, gc)} fill="#3a0006" opacity={goK} />
        <path d={pixText("GAME OVER", gx, gy, gc)} fill={RED} opacity={goK} />
      </g>}
      <rect x={SX0} y={SY0} width={SW} height={SH} fill="url(#av-w-scan)" opacity={0.14} />
      <rect x={SX0} y={SY0} width={SW} height={SH} fill="url(#av-w-glass)" />
      <rect x={SX0} y={SY0} width={SW} height={SH} fill="#000" opacity={1 - tvB(t)} />
    </g>
  );
};

// ---------------------------------------------------------------- shared props
/** a twin-bell alarm clock standing at (x, y) (bottom centre); rings (shake + lines) when `ring` */
const AlarmClock: React.FC<{ x: number; y: number; t: number; ring: boolean; s?: number }> = ({ x, y, t, ring, s = 1 }) => {
  const R = 11 * s, cy = y - R - 4 * s, rot = ring ? (Math.round(t) % 2 ? 9 : -9) : 0, hop = ring && Math.round(t) % 4 < 2 ? -2 : 0;
  return (
    <g>
      <ellipse cx={x} cy={y + 1} rx={R + 4} ry={2.5} fill="#000" opacity={0.45} />
      <g transform={`translate(0 ${hop}) rotate(${rot} ${x} ${y})`}>
        <line x1={x - R * 0.6} y1={y - 5 * s} x2={x - R * 0.9} y2={y} stroke="#8d8a84" strokeWidth={2.4 * s} strokeLinecap="round" />
        <line x1={x + R * 0.6} y1={y - 5 * s} x2={x + R * 0.9} y2={y} stroke="#8d8a84" strokeWidth={2.4 * s} strokeLinecap="round" />
        <path d={`M${x - R * 1.05} ${cy - R * 0.55} a${R * 0.5} ${R * 0.5} 0 0 1 ${R * 0.75} ${-R * 0.55} Z`} fill="#bdb9b1" />
        <path d={`M${x + R * 1.05} ${cy - R * 0.55} a${R * 0.5} ${R * 0.5} 0 0 0 ${-R * 0.75} ${-R * 0.55} Z`} fill="#bdb9b1" />
        <rect x={x - 1.2 * s} y={cy - R - 5 * s} width={2.4 * s} height={5 * s} fill="#8d8a84" />
        <circle cx={x} cy={cy} r={R + 1.6 * s} fill="#55585d" />
        <circle cx={x} cy={cy} r={R} fill="#e6e2d9" />
        <line x1={x} y1={cy} x2={x} y2={cy - R * 0.72} stroke="#151515" strokeWidth={1.6 * s} />
        <line x1={x} y1={cy} x2={x + R * 0.45} y2={cy + R * 0.2} stroke="#151515" strokeWidth={2 * s} />
        <circle cx={x} cy={cy} r={1.6 * s} fill="#151515" />
      </g>
      {ring && [0, Math.PI].map((base, sdI) => [0, 1, 2].map((i) => {
        const a = base + (sdI ? 1 : -1) * (-0.55 + i * 0.5), r0 = R + 7 + (Math.round(t) % 3) * 1.5, r1 = r0 + 7;
        return <line key={`${sdI}${i}`} x1={x + Math.cos(a) * r0} y1={cy + Math.sin(a) * r0} x2={x + Math.cos(a) * r1} y2={cy + Math.sin(a) * r1} stroke="#f2efe9" strokeWidth={2.4} strokeLinecap="round" />;
      }))}
    </g>
  );
};
/** a net hanging from a rim centred (x, y), radius r; `sw` 0..1 = swish phase (-1 none), `wob` = sideways sway px */
const Net: React.FC<{ x: number; y: number; r: number; sw: number; wob: number; col: string; len?: number }> = ({ x, y, r, sw, wob, col, len = 1.5 }) => {
  const kick = sw >= 0 ? Math.sin(Math.PI * clamp(sw)) : 0;
  const L = r * len * (1 - 0.35 * kick), rb = r * (0.62 + 0.25 * kick), N = 7;
  const bx = x + wob + kick * r * 0.15;
  const lines: React.ReactNode[] = [];
  for (let i = 0; i < N; i++) {
    const a = i / (N - 1), xt = x - r + 2 * r * a, xb = bx - rb + 2 * rb * a;
    lines.push(<path key={`v${i}`} d={`M${f1(xt)} ${f1(y)} Q${f1((xt + xb) / 2 + wob * 0.3)} ${f1(y + L * 0.55)} ${f1(xb)} ${f1(y + L)}`} stroke={col} strokeWidth={1.6} fill="none" opacity={0.85} />);
  }
  for (let j = 1; j <= 3; j++) {
    const k = j / 4, yy = y + L * k, rr = lerp(r, rb, k), cx = lerp(x, bx, k);
    let d = "";
    for (let i = 0; i <= 8; i++) { const a = i / 8, xx = cx - rr + 2 * rr * a; d += `${i ? "L" : "M"}${f1(xx)} ${f1(yy + (i % 2 ? 4 : -2))}`; }
    lines.push(<path key={`h${j}`} d={d} stroke={col} strokeWidth={1.2} fill="none" opacity={0.65} />);
  }
  return <g>{lines}</g>;
};
const swishPhase = (t: number, frames: number[], dur = 10) => { for (const f of frames) if (t >= f && t < f + dur) return (t - f) / dur; return -1; };
const wobble = (t: number, frames: number[], amp = 4, dur = 14) => { for (const f of frames) if (t >= f && t < f + dur) { const a = t - f; return amp * Math.sin(a * 2.3) * (1 - a / dur); } return 0; };

/** plank floor whose boards run in depth (lines converge to the VP) */
const PlankFloor: React.FC<{ vp: VP; qw: number; qn: number; x0: number; x1: number; id: string; c: [string, string, string]; bw?: number; fadeEnd?: boolean }> = ({ vp, qw, qn, x0, x1, id, c, bw = 44, fadeEnd }) => {
  const yb = prj(vp, 0, FLOOR_Y, qw)[1], yn = prj(vp, 0, FLOOR_Y, qn)[1];
  const lines: React.ReactNode[] = [];
  for (let X = x0, k = 0; X <= x1; X += bw, k++) {
    const a = prj(vp, X, FLOOR_Y, qw), b = prj(vp, X, FLOOR_Y, qn);
    lines.push(<line key={`b${k}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#0a0908" strokeWidth={1.5} opacity={0.7} />);
    for (let r = 0; r < 3; r++) {
      const q = qw + (0.12 + r * 0.3 + hash(k * 3.3 + r) * 0.15) * (qn - qw), p0 = prj(vp, X, FLOOR_Y, q), p1 = prj(vp, X + bw, FLOOR_Y, q);
      lines.push(<line key={`e${k}_${r}`} x1={p0[0]} y1={p0[1]} x2={p1[0]} y2={p1[1]} stroke="#0a0908" strokeWidth={1.1} opacity={0.55} />);
    }
  }
  const A = prj(vp, x0, FLOOR_Y, qw), B = prj(vp, x1, FLOOR_Y, qw), C = prj(vp, x1, FLOOR_Y, qn), D = prj(vp, x0, FLOOR_Y, qn);
  return (
    <g>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={yb} x2="0" y2={yn}>
          <stop offset="0" stopColor={c[0]} /><stop offset="0.35" stopColor={c[1]} /><stop offset={fadeEnd ? "0.7" : "1"} stopColor={c[2]} />{fadeEnd && <stop offset="1" stopColor={BG} />}
        </linearGradient>
      </defs>
      <polygon points={pts([A, B, C, D])} fill={`url(#${id})`} />
      <g opacity={fadeEnd ? 0.8 : 1}>{lines}</g>
      <rect x={Math.min(A[0], D[0]) - 50} y={yb} width={Math.abs(C[0] - D[0]) + 100} height={14} fill="url(#av-w-ao)" />
    </g>
  );
};

// ---------------------------------------------------------------- PLAYER 1's bedroom (lane-local)
const VP1: VP = { x: 560, y: 1180 };
const Q1 = 0.8, Q1N = 1.03;
const YB1 = prj(VP1, 0, FLOOR_Y, Q1)[1], YN1 = prj(VP1, 0, FLOOR_Y, Q1N)[1];
const DOOR = { x0: 916, x1: 1030, top: 1233 };
const doorOpen = (t: number) => ease.inOut(u(t, 186, 193)) * (1 - ease.inOut(u(t, 236, 243)));
const HOOP = P1.hoop;
const PENDANT = { x: 760, y: 1120 };

const P1Window: React.FC<{ t: number }> = ({ t }) => {
  const x0 = 150, x1 = 300, y0 = 1245, y1 = 1370, w = x1 - x0, h = y1 - y0;
  const dawn = u(t, 48, 330) * 0.5;
  return (
    <g>
      <rect x={x0 - 10} y={y0 - 10} width={w + 20} height={h + 20} fill="#2a2a2e" />
      <rect x={x0} y={y0} width={w} height={h} fill="url(#av-w-night)" />
      <rect x={x0} y={y0} width={w} height={h} fill="#8d939a" opacity={dawn * 0.35} />
      {[0, 1, 2, 3, 4].map((i) => { const bh = 30 + hash(i * 3.1) * 50; return <rect key={i} x={x0 + i * 31 - 3} y={y1 - bh} width={28 + hash(i) * 8} height={bh} fill="#040405" />; })}
      {Array.from({ length: 10 }, (_, i) => <rect key={i} x={x0 + 6 + hash(i * 7.7) * (w - 12)} y={y1 - 8 - hash(i * 5.3) * 60} width={3} height={4} fill="#e9e3d2" opacity={0.25 + 0.3 * hash(i)} />)}
      <rect x={(x0 + x1) / 2 - 4} y={y0} width={8} height={h} fill="#1e1e21" />
      <rect x={x0} y={y0 + h * 0.45} width={w} height={7} fill="#1e1e21" />
      <rect x={x0 - 18} y={y1 + 10} width={w + 36} height={10} fill="#38383c" />
    </g>
  );
};
const P1Door: React.FC<{ t: number }> = ({ t }) => {
  const o = doorOpen(t), { x0, x1, top } = DOOR, bot = YB1;
  // the leaf hinges on the right edge and swings toward the camera
  const th = o * 1.35, fx = x1 - (x1 - x0) * Math.cos(th), fq = Q1 + 0.3 * Math.sin(th);
  const fp = (y: number): Pt => { const X = VP1.x + (fx - VP1.x) / Q1, Y = VP1.y + (y - VP1.y) / Q1; return prj(VP1, X, Y, fq); };
  const ft = fp(top), fb = fp(bot);
  const kk = 0.82, hx = lerp(x1, ft[0], kk), hy = lerp(lerp(top, ft[1], kk), lerp(bot, fb[1], kk), 0.52);
  return (
    <g>
      <rect x={x0 - 9} y={top - 9} width={x1 - x0 + 18} height={bot - top + 9} fill="#2e2e33" />
      <rect x={x0} y={top} width={x1 - x0} height={bot - top} fill="#0c0c0e" />
      {o > 0.01 && <g opacity={clamp(o * 2)}>
        <rect x={x0} y={top} width={x1 - x0} height={bot - top} fill="url(#av-w-hall)" />
        <rect x={x0 + 10} y={top + 20} width={30} height={bot - top - 20} fill="#55575c" opacity={0.5} />
      </g>}
      <polygon points={pts([[x1, top], ft, fb, [x1, bot]])} fill="#3a3a3f" />
      <polygon points={pts([[x1, top], ft, fb, [x1, bot]])} fill="none" stroke="#55565c" strokeWidth={1.5} />
      <circle cx={hx} cy={hy} r={3.5} fill="#8d8a84" />
    </g>
  );
};
/** the wall-mounted mini hoop above the door: board on the wall, the rim + net at P1.hoop */
const P1Hoop: React.FC<{ t: number; part: "board" | "rim" }> = ({ t, part }) => {
  const wob = wobble(t, MISSES, 3.2), dy = wobble(t, MISSES, 1.6, 12);
  const { x, rimY, r } = HOOP, bx0 = x - 52, bx1 = x + 52, by0 = rimY - 78, by1 = rimY + 8;
  if (part === "board") {
    return (
      <g transform={`translate(${f1(wob * 0.5)} ${f1(dy * 0.5)})`}>
        <ellipse cx={x} cy={rimY - 30} rx={120} ry={90} fill="url(#av-w-white)" opacity={0.9} />
        <rect x={bx0 + 4} y={by0 + 6} width={bx1 - bx0} height={by1 - by0} fill="#000" opacity={0.4} />
        <rect x={bx0} y={by0} width={bx1 - bx0} height={by1 - by0} rx={2} fill="#d8d4cb" />
        <rect x={bx0} y={by0} width={bx1 - bx0} height={by1 - by0} rx={2} fill="none" stroke="#8d8a84" strokeWidth={2} />
        <rect x={x - 20} y={rimY - 36} width={40} height={30} fill="none" stroke="#2a2a2e" strokeWidth={3} />
        <rect x={x - 6} y={rimY - 4} width={12} height={10} fill="#55585d" />
      </g>
    );
  }
  return (
    <g transform={`translate(${f1(wob)} ${f1(dy)})`}>
      <Net x={x} y={rimY} r={r} sw={swishPhase(t, COMBO_SWISH, 8)} wob={wob * 1.5} col="#e6e2d9" len={1.45} />
      <ellipse cx={x} cy={rimY} rx={r} ry={6} fill="none" stroke="#f2efe9" strokeWidth={3.6} />
    </g>
  );
};
const BED_TOP = 1450; // mattress top (figure plane)
const Bed: React.FC = () => {
  const vp = VP1, x0 = P1.bedX0, x1 = P1.bedX1, top = BED_TOP;
  return (
    <g>
      <ellipse cx={(x0 + x1) / 2 - 20} cy={FLOOR_Y + 4} rx={150} ry={7} fill="url(#av-w-shadow)" />
      <Box vp={vp} x0={x0 - 12} x1={x0} y0={1350} y1={FLOOR_Y} qN={1.025} qF={0.86} c={WOOD} />
      <Box vp={vp} x0={x0} x1={x1} y0={top + 26} y1={FLOOR_Y - 8} qN={1.02} qF={0.86} c={WOOD} />
      <Box vp={vp} x0={x0 + 2} x1={x1 - 2} y0={top} y1={top + 26} qN={1.015} qF={0.87} c={LINEN} />
      <Dg vp={vp} q={0.95}><ellipse cx={x0 + 38} cy={top - 10} rx={30} ry={13} fill="#dedad1" /><path d={`M${x0 + 14} ${top - 6} q24 7 48 -1`} stroke="#000" strokeWidth={1.3} opacity={0.2} fill="none" /></Dg>
      <path d={`M${x0 + 95} ${top + 22} L${x0 + 90} ${top - 4} Q${x0 + 120} ${top - 22} ${x0 + 150} ${top - 10} Q${x0 + 185} ${top - 2} ${x1 - 6} ${top - 8} L${x1 + 2} ${top + 30} Z`} fill="#77736d" />
      <path d={`M${x0 + 92} ${top} Q${x0 + 150} ${top + 8} ${x1} ${top + 2}`} stroke="#55524d" strokeWidth={2} fill="none" />
      {[0.45, 0.7].map((k) => <path key={k} d={`M${x0 + 90 + (x1 - x0 - 90) * k} ${top - 8} q4 14 -2 32`} stroke="#55524d" strokeWidth={1.4} fill="none" />)}
      {[x0 + 4, x1 - 14].map((x, i) => <Box key={i} vp={vp} x0={x} x1={x + 10} y0={FLOOR_Y - 8} y1={FLOOR_Y} qN={1.02} qF={1.0} c={WOOD_DK} />)}
    </g>
  );
};
const NIGHT_X0 = 48, NIGHT_X1 = 104, NIGHT_TOP = 1452;
const Nightstand: React.FC<{ t: number }> = ({ t }) => {
  const vp = VP1;
  const a = prj(vp, NIGHT_X0 + 6, NIGHT_TOP + 22, 1.0), b = prj(vp, NIGHT_X1 - 6, NIGHT_TOP + 22, 1.0);
  return (
    <g>
      <Box vp={vp} x0={NIGHT_X0} x1={NIGHT_X1} y0={NIGHT_TOP + 8} y1={FLOOR_Y} qN={1.0} qF={0.9} c={WOOD_DK} />
      <Box vp={vp} x0={NIGHT_X0 - 3} x1={NIGHT_X1 + 3} y0={NIGHT_TOP} y1={NIGHT_TOP + 8} qN={1.01} qF={0.89} c={WOOD} />
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#000" strokeWidth={1.6} opacity={0.6} />
      <rect x={(a[0] + b[0]) / 2 - 6} y={a[1] + 6} width={12} height={3} rx={1.5} fill="#6d685f" />
      <Dg vp={vp} q={0.95}><AlarmClock x={(NIGHT_X0 + NIGHT_X1) / 2 + 6} y={NIGHT_TOP} t={t} ring={t >= 48 && t < 62} s={1.15} /></Dg>
    </g>
  );
};
const Mat: React.FC = () => {
  const vp = VP1, a = prj(vp, P1.matX0, FLOOR_Y, 0.9), b = prj(vp, P1.matX1, FLOOR_Y, 0.9), c = prj(vp, P1.matX1, FLOOR_Y, 1.02), d = prj(vp, P1.matX0, FLOOR_Y, 1.02);
  return (
    <g>
      <polygon points={pts([a, b, c, d])} fill="#000" opacity={0.35} transform="translate(0 3)" />
      <polygon points={pts([a, b, c, d])} fill="#3a3c40" />
      <polygon points={pts([d, c, [c[0], c[1] + 3], [d[0], d[1] + 3]])} fill="#222326" />
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#5d6066" strokeWidth={1.4} />
      <polygon points={pts([b, [b[0] + 10, b[1]], [c[0] + 12, c[1]], c])} fill="#2c2e32" />
      <ellipse cx={(b[0] + c[0]) / 2 + 10} cy={(b[1] + c[1]) / 2 - 2} rx={9} ry={(c[1] - b[1]) / 2 + 2} fill="#45484d" />
    </g>
  );
};
const JumpRope: React.FC = () => {
  const p = prj(VP1, 790, FLOOR_Y, 1.0);
  return (
    <g>
      <ellipse cx={p[0]} cy={p[1]} rx={30} ry={6} fill="none" stroke="#8d8a84" strokeWidth={2.2} />
      <ellipse cx={p[0] + 4} cy={p[1] - 1} rx={22} ry={4} fill="none" stroke="#8d8a84" strokeWidth={2.2} />
      <rect x={p[0] + 26} y={p[1] - 4} width={18} height={6} rx={3} fill="#cfcbc3" transform={`rotate(-12 ${p[0] + 26} ${p[1]})`} />
      <rect x={p[0] - 40} y={p[1] + 1} width={18} height={6} rx={3} fill="#cfcbc3" transform={`rotate(8 ${p[0] - 40} ${p[1]})`} />
    </g>
  );
};

export const WorldP1Room: React.FC<{ t: number }> = ({ t }) => {
  if (stageAt(t) !== "rooms") return null;
  const flick = 1 - 0.04 * (hash(Math.floor(t / 4) * 1.9) > 0.92 ? 1 : 0);
  const pa = prj(VP1, 40, FLOOR_Y, Q1N), pb = prj(VP1, 1040, FLOOR_Y, Q1N);
  const o = doorOpen(t);
  return (
    <g>
      {/* back wall */}
      <rect x={-300} y={880} width={1700} height={YB1 - 880} fill="#1d1d20" />
      <ellipse cx={600} cy={1330} rx={620} ry={260} fill="url(#av-w-white)" opacity={0.75 * flick} />
      <rect x={-300} y={880} width={1700} height={YB1 - 880} fill="url(#av-w-p1top)" />
      <rect x={-300} y={YB1 - 16} width={1700} height={16} fill="#000" opacity={0.3} />
      <rect x={-300} y={YB1 - 17} width={1700} height={1.5} fill="#fff" opacity={0.07} />
      <P1Window t={t} />
      <P1Door t={t} />
      <P1Hoop t={t} part="board" />
      {/* floor slab (a cutaway room) */}
      <PlankFloor vp={VP1} qw={Q1} qn={Q1N} x0={-200} x1={1300} id="av-w-f1" c={["#2a2723", "#36322d", "#1c1a17"]} />
      <polygon points={pts([pa, pb, [pb[0], pb[1] + 10], [pa[0], pa[1] + 10]])} fill="#0b0a09" />
      <rect x={pa[0]} y={pa[1]} width={pb[0] - pa[0]} height={1.5} fill="#fff" opacity={0.12} />
      <ellipse cx={600} cy={FLOOR_Y - 6} rx={330} ry={26} fill="url(#av-w-pool)" opacity={flick} />
      {o > 0.01 && (() => { const a = prj(VP1, 1004, FLOOR_Y, Q1 + 0.01), b = prj(VP1, 1137, FLOOR_Y, Q1 + 0.01), c = prj(VP1, 1100, FLOOR_Y, 1.02), d = prj(VP1, 900, FLOOR_Y, 1.02); return <polygon points={pts([a, b, c, d])} fill="#d8dde3" opacity={0.08 * o} />; })()}
      <Bed />
      <Nightstand t={t} />
      <Mat />
      <JumpRope />
      <P1Hoop t={t} part="rim" />
      {/* the ceiling pendant + its cone (soft, keeps the top quiet) */}
      <line x1={PENDANT.x} y1={860} x2={PENDANT.x} y2={PENDANT.y - 14} stroke="#2a2a2e" strokeWidth={2} />
      <path d={`M${PENDANT.x - 10} ${PENDANT.y - 14} L${PENDANT.x + 10} ${PENDANT.y - 14} L${PENDANT.x + 24} ${PENDANT.y + 6} L${PENDANT.x - 24} ${PENDANT.y + 6} Z`} fill="#2e2e33" />
      <ellipse cx={PENDANT.x} cy={PENDANT.y + 6} rx={21} ry={3.5} fill="#fff6e4" opacity={0.9 * flick} />
      <polygon points={pts([[PENDANT.x - 22, PENDANT.y + 7], [PENDANT.x + 22, PENDANT.y + 7], [PENDANT.x + 230, FLOOR_Y + 4], [PENDANT.x - 330, FLOOR_Y + 4]])} fill="url(#av-w-cone)" opacity={0.55 * flick} />
      <rect x={-300} y={880} width={1700} height={YN1 + 20 - 880} fill="url(#av-w-sides)" />
    </g>
  );
};

// ---------------------------------------------------------------- PLAYER 2's living room (world coords)
const Q2 = 0.8;
const vp2 = (t: number): VP => ({ x: clamp(cam(t).cx, 500, 900), y: 1180 });
const SEAT = 1458; // couch seat top (figure plane)
const Couch: React.FC<{ vp: VP }> = ({ vp }) => {
  const x0 = P2.couchX0, x1 = P2.couchX1, cw = (x1 - x0 - 40) / 2 - 6;
  const sa = prj(vp, (x0 + x1) / 2, SEAT, 1.04), sb = prj(vp, (x0 + x1) / 2, SEAT + 20, 1.04);
  return (
    <g>
      <ellipse cx={(x0 + x1) / 2} cy={FLOOR_Y + 10} rx={200} ry={12} fill="url(#av-w-shadow)" />
      <Box vp={vp} x0={x0} x1={x1} y0={1385} y1={SEAT + 20} qN={0.9} qF={0.82} c={COUCH} />
      <Dg vp={vp} q={0.92}>
        {[0, 1].map((i) => { const a = x0 + 20 + i * ((x1 - x0 - 40) / 2); return <g key={i}><rect x={a} y={1396} width={cw} height={SEAT - 1396} rx={14} fill="#383b40" /><rect x={a + 6} y={1400} width={cw - 12} height={5} rx={2.5} fill="#fff" opacity={0.07} /></g>; })}
      </Dg>
      <Box vp={vp} x0={x0} x1={x1} y0={SEAT + 20} y1={FLOOR_Y - 10} qN={1.05} qF={0.86} c={COUCH} />
      <Box vp={vp} x0={x0 + 12} x1={x1 - 12} y0={SEAT} y1={SEAT + 20} qN={1.04} qF={0.88} c={COUCH_LT} />
      <line x1={sa[0]} y1={sa[1]} x2={sb[0]} y2={sb[1]} stroke="#141517" strokeWidth={2} />
      {[x0 - 16, x1 - 14].map((x, i) => <Box key={i} vp={vp} x0={x} x1={x + 30} y0={1418} y1={FLOOR_Y - 10} qN={1.06} qF={0.83} c={COUCH} />)}
      {[x0 + 4, x1 - 16].map((x, i) => <Box key={i} vp={vp} x0={x} x1={x + 12} y0={FLOOR_Y - 10} y1={FLOOR_Y} qN={1.04} qF={1.02} c={WOOD_DK} />)}
    </g>
  );
};
const SIDE_TOP = 1440;
const SideTable: React.FC<{ vp: VP; t: number }> = ({ vp, t }) => {
  const x = P2.sideTableX, x0 = x - 38, x1 = x + 30, top = SIDE_TOP;
  return (
    <g>
      <ellipse cx={x} cy={FLOOR_Y + 6} rx={50} ry={6} fill="url(#av-w-shadow)" />
      {[x0 + 4, x1 - 10].map((xx, i) => <Box key={i} vp={vp} x0={xx} x1={xx + 6} y0={top + 8} y1={FLOOR_Y} qN={0.9} qF={0.88} c={WOOD_DK} />)}
      {[x0 + 4, x1 - 10].map((xx, i) => <Box key={`n${i}`} vp={vp} x0={xx} x1={xx + 6} y0={top + 8} y1={FLOOR_Y} qN={1.02} qF={1.0} c={WOOD_DK} />)}
      <Box vp={vp} x0={x0} x1={x1} y0={top} y1={top + 8} qN={1.03} qF={0.87} c={WOOD} />
      <Dg vp={vp} q={0.95}><AlarmClock x={x - 14} y={top} t={t} ring={t >= 48 && t < 66} s={1.1} /></Dg>
      <Dg vp={vp} q={0.97}>
        <rect x={x + 8} y={top - 24} width={13} height={24} rx={2} fill="#9a9ea4" />
        <rect x={x + 8} y={top - 24} width={13} height={3} fill="#cfd3d8" />
        <rect x={x + 10} y={top - 18} width={3} height={14} fill="#fff" opacity={0.3} />
      </Dg>
    </g>
  );
};
export const ChipsBowl: React.FC<{ vp: VP }> = ({ vp }) => {
  const p = prj(vp, 660, FLOOR_Y, 1.1);
  return (
    <g>
      <ellipse cx={p[0]} cy={p[1] + 2} rx={34} ry={6} fill="#000" opacity={0.45} />
      {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={p[0] - 20 + i * 5 + hash(i) * 4} cy={p[1] - 22 - hash(i * 2.2) * 6} rx={7} ry={4} fill={i % 2 ? "#cfc6b0" : "#b9b09a"} transform={`rotate(${f1((hash(i * 3.3) - 0.5) * 60)} ${p[0] - 20 + i * 5} ${p[1] - 22})`} />)}
      <path d={`M${p[0] - 30} ${p[1] - 20} Q${p[0] - 26} ${p[1]} ${p[0]} ${p[1]} Q${p[0] + 26} ${p[1]} ${p[0] + 30} ${p[1] - 20} Z`} fill="#55585d" />
      <ellipse cx={p[0]} cy={p[1] - 20} rx={30} ry={5} fill="none" stroke="#8a8f98" strokeWidth={2} />
      {[[-48, 4], [40, 2]].map(([dx, dy], i) => <ellipse key={i} cx={p[0] + dx} cy={p[1] + dy} rx={6} ry={3} fill="#b9b09a" />)}
    </g>
  );
};
const TVSet: React.FC<{ vp: VP; t: number }> = ({ vp, t }) => {
  const b = tvB(t), a = prj(vp, 752, 1458, 1.03), c = prj(vp, 1028, FLOOR_Y - 14, 1.03);
  return (
    <g>
      <ellipse cx={890} cy={FLOOR_Y + 8} rx={170} ry={10} fill="url(#av-w-shadow)" />
      <Box vp={vp} x0={745} x1={1035} y0={1448} y1={FLOOR_Y - 6} qN={1.03} qF={0.86} c={STAND} />
      <rect x={a[0]} y={a[1]} width={c[0] - a[0]} height={c[1] - a[1]} fill="#08090a" />
      <line x1={(a[0] + c[0]) / 2} y1={a[1]} x2={(a[0] + c[0]) / 2} y2={c[1]} stroke="#2a2c30" strokeWidth={2} />
      <rect x={a[0] + 18} y={c[1] - 26} width={88} height={22} rx={3} fill="#1d1f22" />
      <rect x={a[0] + 18} y={c[1] - 26} width={88} height={2} fill="#4d5056" />
      <circle cx={a[0] + 96} cy={c[1] - 15} r={2.2} fill={TV_BLUE} opacity={0.9} />
      {[760, 1020].map((x, i) => <Box key={i} vp={vp} x0={x} x1={x + 10} y0={FLOOR_Y - 6} y1={FLOOR_Y} qN={1.02} qF={1.0} c={STAND} />)}
      {[800, 980].map((x) => <path key={x} d={`M${x - 14} 1448 L${x} ${TV.bot - 2} L${x + 4} ${TV.bot - 2} L${x + 18} 1448 Z`} fill="#26282c" />)}
      {/* the TV, angled a little toward the couch: its right side panel shows */}
      <polygon points={pts([[TV.x1, TV.top], [TV.x1 + 9, TV.top - 3], [TV.x1 + 9, TV.bot - 4], [TV.x1, TV.bot]])} fill="#1f2125" />
      <rect x={TV.x0} y={TV.top} width={TV.x1 - TV.x0} height={TV.bot - TV.top} rx={3} fill="#0a0b0d" />
      <rect x={TV.x0} y={TV.top} width={TV.x1 - TV.x0} height={TV.bot - TV.top} rx={3} fill="none" stroke="#3a3d42" strokeWidth={1.5} />
      <rect x={(TV.x0 + TV.x1) / 2 - 8} y={TV.bot - 5} width={16} height={2} fill="#3a3d42" />
      <rect x={SX0 - 2} y={SY0 - 2} width={SW + 4} height={SH + 4} fill={TV_BLUE} opacity={0.25 * b} filter="url(#av-w-blur6)" />
    </g>
  );
};
export const WorldP2Room: React.FC<{ t: number }> = ({ t }) => {
  const st = stageAt(t);
  if (st === "court") return null;
  const vp = vp2(t), b = tvB(t), rooms = st === "rooms";
  const wallTop = rooms ? 1075 : 500, yb = prj(vp, 0, FLOOR_Y, Q2)[1];
  const age = lvAge(t), gflash = age >= 0 && age < 12 ? 1 - age / 12 : 0;
  const fill = u(t, 548, 566);
  const tvc: Pt = [(TV.x0 + TV.x1) / 2, (TV.top + TV.bot) / 2];
  return (
    <g>
      {/* back wall */}
      <rect x={-300} y={wallTop} width={1900} height={yb - wallTop} fill="#141518" />
      <Dg vp={vp} q={Q2}>
        <rect x={360} y={1150} width={150} height={110} fill="#232428" />
        <rect x={368} y={1158} width={134} height={94} fill="#1a1b1e" />
        <path d={`M400 1215 q35 -30 70 0 l-8 18 h-54 Z`} fill="#2e3035" />
        <rect x={60} y={1150} width={170} height={160} fill="#202125" />
        {Array.from({ length: 10 }, (_, i) => <rect key={i} x={66} y={1156 + i * 15} width={158} height={10} fill="#2c2e33" />)}
      </Dg>
      <ellipse cx={tvc[0]} cy={tvc[1]} rx={260} ry={170} fill="url(#av-w-tvglow)" opacity={0.75 * b} />
      <rect x={-300} y={wallTop} width={1900} height={Math.min(rooms ? 140 : 700, yb - wallTop)} fill="url(#av-w-p2top)" />
      <rect x={-300} y={yb - 14} width={1900} height={14} fill="#000" opacity={0.3} />
      {/* floor */}
      <PlankFloor vp={vp} qw={Q2} qn={1.95} x0={-300} x1={1600} id="av-w-f2" c={["#1c1a17", "#211f1b", "#121110"]} fadeEnd />
      <rect x={TV.x0 + 20} y={yb + 4} width={TV.x1 - TV.x0 - 40} height={150} fill="url(#av-w-tvrefl)" opacity={0.5 * b} />
      <SideTable vp={vp} t={t} />
      <Couch vp={vp} />
      {/* ChipsBowl removed by the integrator: P2 holds his bowl on his lap (rooms.tsx) */}
      <TVSet vp={vp} t={t} />
      {/* the TV light on the room (the fake world's glow) + a gold kick on each level up */}
      <ellipse cx={650} cy={1440} rx={560} ry={210} fill="url(#av-w-tvspill)" opacity={0.85 * b} />
      {gflash > 0 && <ellipse cx={760} cy={1430} rx={420} ry={160} fill="url(#av-w-goldspill)" opacity={0.6 * gflash} />}
      {/* the end: the screen glow fills the frame */}
      {fill > 0 && <ellipse cx={tvc[0]} cy={tvc[1]} rx={lerp(200, 520, fill)} ry={lerp(140, 640, fill)} fill="url(#av-w-tvfill)" opacity={fill} />}
      <TVScreen t={t} />
      <rect x={-300} y={wallTop} width={1900} height={FLOOR_Y + 500 - wallTop} fill="url(#av-w-sides)" opacity={rooms ? 1 : 0.6} />
    </g>
  );
};

// ---------------------------------------------------------------- the COURT (world coords x 1800..3400)
const QC = 0.62;
const vpc = (t: number): VP => { const c = cam(t); return { x: c.cx, y: c.cy - 175 }; };
const LIGHTS = [2050, 2450, 2850, 3250];
const BASELINE = 3210;
const SPECS = Array.from({ length: 16 }, (_, i) => ({ x: 1500 + hash(i * 4.7) * 3200, row: Math.floor(hash(i * 2.9) * 7), s: 0.9 + hash(i * 6.1) * 0.25 }));
const Bleachers: React.FC = () => {
  const rows = 12, rh = 46, y0 = FLOOR_Y - 90;
  return (
    <g>
      <rect x={0} y={-1600} width={6000} height={FLOOR_Y + 1600} fill="#0d0e11" />
      {Array.from({ length: rows }, (_, r) => {
        const y = y0 - r * rh;
        return (
          <g key={r}>
            <rect x={0} y={y - rh} width={6000} height={rh} fill={r % 2 ? "#141519" : "#121316"} />
            <rect x={0} y={y - rh} width={6000} height={9} fill="#26282d" />
            <rect x={0} y={y - rh + 9} width={6000} height={2} fill="#000" opacity={0.6} />
          </g>
        );
      })}
      {[1200, 2100, 3000, 3900, 4800].map((x) => <rect key={x} x={x} y={y0 - rows * rh} width={70} height={rows * rh} fill="#0a0b0d" />)}
      {SPECS.map((p, i) => { const y = y0 - p.row * rh - rh + 9; return (
        <g key={i} opacity={0.75}>
          <rect x={p.x - 16 * p.s} y={y - 42 * p.s} width={32 * p.s} height={42 * p.s} rx={10 * p.s} fill="#24262b" />
          <circle cx={p.x} cy={y - 56 * p.s} r={13 * p.s} fill="#2a2c31" />
        </g>
      ); })}
      <rect x={0} y={y0} width={6000} height={FLOOR_Y - y0} fill="#16171b" />
      <rect x={0} y={y0} width={6000} height={4} fill="#3a3c42" />
      <rect x={0} y={-1600} width={6000} height={y0 - rows * rh + 1600} fill="#08090b" />
      <rect x={0} y={y0 - rows * rh - 30} width={6000} height={30} fill="#141519" />
      <rect x={0} y={-1600} width={6000} height={FLOOR_Y + 1600} fill="url(#av-w-gymtop)" />
    </g>
  );
};
const CourtFloor: React.FC<{ vp: VP }> = ({ vp }) => {
  const qw = QC, qn = 2.2, yb = prj(vp, 0, FLOOR_Y, qw)[1], yn = prj(vp, 0, FLOOR_Y, qn)[1];
  const X0 = 1200, X1 = 4200;
  const P = (X: number, q: number) => prj(vp, X, FLOOR_Y, q);
  const L = (xa: number, q0: number, xb: number, q1: number, k: string, w = 3) => { const a = P(xa, q0), b = P(xb, q1); return <line key={k} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#e6e2d9" strokeWidth={w} opacity={0.62} />; };
  const planks: React.ReactNode[] = [];
  for (let i = 0; i < 40; i++) {
    const q = qw + i * 0.035 * (1 + i * 0.04), q2 = qw + (i + 1) * 0.035 * (1 + (i + 1) * 0.04);
    if (q > 1.9) break;
    const a = P(X0, q), b = P(X1, q);
    planks.push(<line key={`p${i}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#000" strokeWidth={1} opacity={0.28} />);
    for (let j = 0; j < 6; j++) { const X = X0 + ((hash(i * 7.3 + j) + j) / 6) * (X1 - X0); const c = P(X, q), d = P(X, q2); planks.push(<line key={`j${i}_${j}`} x1={c[0]} y1={c[1]} x2={d[0]} y2={d[1]} stroke="#000" strokeWidth={1} opacity={0.22} />); }
  }
  const qL0 = 0.86, qL1 = 1.16, qc = 1.01, FT = 2543;
  const arc: Pt[] = [], ftc: Pt[] = [];
  for (let i = 1; i < 40; i++) { const th = -Math.PI / 2 + (i / 40) * Math.PI; arc.push(P(COURT.rim.x - 905 * Math.cos(th), qc + 0.39 * Math.sin(th))); }
  for (let i = 0; i <= 24; i++) { const th = Math.PI / 2 + (i / 24) * Math.PI; ftc.push(P(FT + 240 * Math.cos(th), qc + 0.15 * Math.sin(th))); }
  const key: Pt[] = [P(FT, qL0), P(BASELINE, qL0), P(BASELINE, qL1), P(FT, qL1)];
  const pole = P(COURT.hoopPoleX, 1.0);
  return (
    <g>
      <defs>
        <linearGradient id="av-w-fc" gradientUnits="userSpaceOnUse" x1="0" y1={yb} x2="0" y2={yn}>
          <stop offset="0" stopColor="#57534c" /><stop offset="0.18" stopColor="#47433d" /><stop offset="0.45" stopColor="#2b2824" /><stop offset="0.8" stopColor="#141311" /><stop offset="1" stopColor={BG} />
        </linearGradient>
      </defs>
      <rect x={X0 - 2000} y={yb} width={X1 - X0 + 4000} height={yn - yb} fill="url(#av-w-fc)" />
      <g>{planks}</g>
      <polygon points={pts(key)} fill="#000" opacity={0.18} />
      <polygon points={pts(key)} fill="none" stroke="#e6e2d9" strokeWidth={3} opacity={0.6} />
      {L(X0, 0.66, BASELINE, 0.66, "fs")}
      {L(X0, 1.42, BASELINE, 1.42, "ns", 4)}
      {L(BASELINE, 0.66, BASELINE, 1.42, "bl")}
      <polyline points={pts(ftc)} fill="none" stroke="#e6e2d9" strokeWidth={3} opacity={0.6} />
      <polyline points={pts(arc)} fill="none" stroke="#e6e2d9" strokeWidth={3} opacity={0.6} />
      {L(COURT.rim.x, qc - 0.39, BASELINE, qc - 0.39, "c0")}
      {L(COURT.rim.x, qc + 0.39, BASELINE, qc + 0.39, "c1", 3.5)}
      {/* polished floor: light reflections + a sheen band */}
      {LIGHTS.map((X) => { const a = P(X, QC + 0.12); return <rect key={X} x={a[0] - 26} y={yb + 2} width={52} height={260} fill="url(#av-w-refl)" opacity={0.85} filter="url(#av-w-blur6)" />; })}
      <rect x={pole[0] - 10} y={FLOOR_Y + 2} width={20} height={180} fill="url(#av-w-refl)" opacity={0.45} filter="url(#av-w-blur6)" />
      <rect x={X0 - 2000} y={yb} width={X1 - X0 + 4000} height={40} fill="#fff" opacity={0.035} />
      <rect x={X0 - 2000} y={yb} width={X1 - X0 + 4000} height={14} fill="url(#av-w-ao)" />
    </g>
  );
};
const CourtHoop: React.FC<{ vp: VP; t: number }> = ({ vp, t }) => {
  const { x, y, r } = COURT.rim, px = COURT.hoopPoleX;
  const sw = t >= P1_SWISH && t < P1_SWISH + 12 ? (t - P1_SWISH) / 12 : -1;
  const bt = 880, bb = 1032;
  const bA = prj(vp, 3152, bt, 1.08), bB = prj(vp, 3152, bt, 0.92), bC = prj(vp, 3152, bb, 0.92), bD = prj(vp, 3152, bb, 1.08);
  const iA = prj(vp, 3151, 960, 1.03), iB = prj(vp, 3151, 960, 0.97), iC = prj(vp, 3151, 1020, 0.97), iD = prj(vp, 3151, 1020, 1.03);
  return (
    <g>
      <ellipse cx={px + 20} cy={FLOOR_Y + 6} rx={90} ry={10} fill="url(#av-w-shadow)" />
      <Box vp={vp} x0={px - 26} x1={px + 70} y0={1400} y1={FLOOR_Y} qN={1.08} qF={0.92} c={{ front: "#1a1b1f", top: "#2c2e33", side: "#121316", edge: "#4a4d54" }} />
      <rect x={px - 9} y={bt + 20} width={18} height={1400 - bt - 20} fill="#2a2c31" />
      <rect x={px - 9} y={bt + 20} width={4} height={1400 - bt - 20} fill="#fff" opacity={0.12} />
      <polygon points={pts([[px, bt + 30], [3160, bt + 52], [3160, bt + 66], [px, bt + 48]])} fill="#2a2c31" />
      <line x1={px} y1={bt + 110} x2={3162} y2={bt + 64} stroke="#2a2c31" strokeWidth={7} />
      {/* the glass board (seen nearly edge-on) */}
      <polygon points={pts([bA, bB, bC, bD])} fill="#cfd6df" opacity={0.16} />
      <polygon points={pts([bA, bB, bC, bD])} fill="none" stroke="#dfe4ea" strokeWidth={3} opacity={0.85} />
      <polygon points={pts([iA, iB, iC, iD])} fill="none" stroke="#dfe4ea" strokeWidth={2} opacity={0.6} />
      <rect x={3152} y={bt} width={8} height={bb - bt} fill="#e6e9ee" opacity={0.85} />
      <rect x={x + r - 2} y={y - 3} width={3152 - x - r + 2} height={6} fill="#8d9096" />
      <Net x={x} y={y} r={r} sw={sw} wob={sw >= 0 ? 2 * Math.sin(sw * 9) * (1 - sw) : 0} col="#ece8df" len={1.7} />
      <ellipse cx={x} cy={y} rx={r} ry={6} fill="none" stroke="#f2efe9" strokeWidth={4.4} />
    </g>
  );
};
export const WorldCourt: React.FC<{ t: number }> = ({ t }) => {
  if (stageAt(t) !== "court") return null;
  const vp = vpc(t), tt = t < 31 ? F_HIT : t;
  return (
    <g>
      <Dg vp={vp} q={QC}><Bleachers /></Dg>
      <CourtFloor vp={vp} />
      <Dg vp={vp} q={0.85}>
        {LIGHTS.map((X) => (
          <g key={X}>
            <line x1={X} y1={-900} x2={X} y2={430} stroke="#1c1d21" strokeWidth={4} />
            <path d={`M${X - 46} 430 L${X + 46} 430 L${X + 60} 470 L${X - 60} 470 Z`} fill="#26282d" />
            <ellipse cx={X} cy={471} rx={56} ry={7} fill="#fffaf0" opacity={0.95} />
            <ellipse cx={X} cy={471} rx={150} ry={60} fill="url(#av-w-bulb)" opacity={0.55} />
            <polygon points={pts([[X - 56, 474], [X + 56, 474], [X + 330, FLOOR_Y + 40], [X - 330, FLOOR_Y + 40]])} fill="url(#av-w-cone)" opacity={0.5} />
          </g>
        ))}
      </Dg>
      {LIGHTS.map((X) => { const p = prj(vp, X, FLOOR_Y, 0.95); return <ellipse key={X} cx={p[0]} cy={p[1]} rx={300} ry={50} fill="url(#av-w-pool)" opacity={0.7} />; })}
      <CourtHoop vp={vp} t={tt} />
      {Array.from({ length: 26 }, (_, j) => {
        const h1 = hash(j * 3.17 + 1), h2 = hash(j * 5.71 + 2), h3 = hash(j * 8.13 + 3), L0 = LIGHTS[j % 4];
        const tm = t < 31 ? t * 0.08 : tt;
        const p = prj(vp, L0 + (h1 - 0.5) * 360, 600 + h2 * 800 + ((tm * (0.3 + h3 * 0.4)) % 60), 0.88);
        return <circle key={j} cx={p[0] + 4 * Math.sin(tm * 0.05 + j)} cy={p[1]} r={0.8 + 1.4 * h3} fill="#fff6e4" opacity={0.15 + 0.3 * h3} />;
      })}
    </g>
  );
};

// ---------------------------------------------------------------- defs
export const WorldDefs: React.FC = () => (
  <defs>
    <radialGradient id="av-w-shadow"><stop offset="0" stopColor="#000" stopOpacity="0.7" /><stop offset="0.6" stopColor="#000" stopOpacity="0.3" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
    <radialGradient id="av-w-white"><stop offset="0" stopColor="#fff" stopOpacity="0.13" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    <radialGradient id="av-w-pool"><stop offset="0" stopColor="#fff4e4" stopOpacity="0.3" /><stop offset="0.5" stopColor="#fff4e4" stopOpacity="0.1" /><stop offset="1" stopColor="#fff4e4" stopOpacity="0" /></radialGradient>
    <radialGradient id="av-w-bulb"><stop offset="0" stopColor="#fffaf0" stopOpacity="0.9" /><stop offset="0.4" stopColor="#fff1d6" stopOpacity="0.35" /><stop offset="1" stopColor="#fff1d6" stopOpacity="0" /></radialGradient>
    <radialGradient id="av-w-tvglow"><stop offset="0" stopColor={TV_BLUE} stopOpacity="0.32" /><stop offset="0.5" stopColor={TV_BLUE} stopOpacity="0.1" /><stop offset="1" stopColor={TV_BLUE} stopOpacity="0" /></radialGradient>
    <radialGradient id="av-w-tvspill" cx="0.62" cy="0.45"><stop offset="0" stopColor={TV_BLUE} stopOpacity="0.2" /><stop offset="0.55" stopColor={TV_BLUE} stopOpacity="0.07" /><stop offset="1" stopColor={TV_BLUE} stopOpacity="0" /></radialGradient>
    <radialGradient id="av-w-goldspill" cx="0.7" cy="0.45"><stop offset="0" stopColor={GOLD} stopOpacity="0.16" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></radialGradient>
    <radialGradient id="av-w-tvfill"><stop offset="0" stopColor={TV_BLUE} stopOpacity="0.85" /><stop offset="0.45" stopColor="#3a8fdc" stopOpacity="0.6" /><stop offset="1" stopColor="#1a4f8c" stopOpacity="0" /></radialGradient>
    <linearGradient id="av-w-tvrefl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={TV_BLUE} stopOpacity="0.28" /><stop offset="1" stopColor={TV_BLUE} stopOpacity="0" /></linearGradient>
    <linearGradient id="av-w-tvsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2f86d6" /><stop offset="0.75" stopColor={TV_BLUE} /><stop offset="1" stopColor="#8fd0ff" /></linearGradient>
    <linearGradient id="av-w-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.16" /><stop offset="0.35" stopColor="#fff" stopOpacity="0.02" /><stop offset="1" stopColor="#000" stopOpacity="0.12" /></linearGradient>
    <linearGradient id="av-w-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#06070a" /><stop offset="1" stopColor="#181b21" /></linearGradient>
    <linearGradient id="av-w-hall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#9a9da2" /><stop offset="1" stopColor="#5d6066" /></linearGradient>
    <linearGradient id="av-w-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff4e4" stopOpacity="0.22" /><stop offset="1" stopColor="#fff4e4" stopOpacity="0.02" /></linearGradient>
    <linearGradient id="av-w-refl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.16" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
    <linearGradient id="av-w-ao" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0.5" /><stop offset="1" stopColor="#000" stopOpacity="0" /></linearGradient>
    <linearGradient id="av-w-p1top" gradientUnits="userSpaceOnUse" x1="0" y1="880" x2="0" y2="1300"><stop offset="0" stopColor={BG} stopOpacity="1" /><stop offset="0.5" stopColor={BG} stopOpacity="0.7" /><stop offset="1" stopColor={BG} stopOpacity="0" /></linearGradient>
    <linearGradient id="av-w-p2top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={BG} stopOpacity="1" /><stop offset="1" stopColor={BG} stopOpacity="0" /></linearGradient>
    <linearGradient id="av-w-gymtop" gradientUnits="userSpaceOnUse" x1="0" y1="500" x2="0" y2="1300"><stop offset="0" stopColor={BG} stopOpacity="0.9" /><stop offset="1" stopColor={BG} stopOpacity="0" /></linearGradient>
    <linearGradient id="av-w-sides" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1080" y2="0"><stop offset="0" stopColor={BG} stopOpacity="0.7" /><stop offset="0.18" stopColor={BG} stopOpacity="0" /><stop offset="0.82" stopColor={BG} stopOpacity="0" /><stop offset="1" stopColor={BG} stopOpacity="0.7" /></linearGradient>
    <filter id="av-w-blur6" x="-0.3" y="-0.3" width="1.6" height="1.6"><feGaussianBlur stdDeviation="6" /></filter>
    <clipPath id="av-w-tvclip"><rect x={SX0} y={SY0} width={SW} height={SH} /></clipPath>
    <pattern id="av-w-scan" width="4" height="2" patternUnits="userSpaceOnUse"><rect width="4" height="0.8" fill="#000" /></pattern>
    <pattern id="av-w-scanS" width="8" height="6" patternUnits="userSpaceOnUse"><rect width="8" height="2" fill="#fff" opacity="0.5" /></pattern>
    <radialGradient id="av-w-vig" cx="0.5" cy="0.5" r="0.72">
      <stop offset="0.5" stopColor="#000" stopOpacity="0" /><stop offset="0.82" stopColor="#000" stopOpacity="0.36" /><stop offset="1" stopColor="#000" stopOpacity="0.72" />
    </radialGradient>
  </defs>
);

// ---------------------------------------------------------------- screen space
const GO_CLEAR: [number, number] = [640, 880]; // y band of the big GAME OVER (WORDS.GAME_OVER_POS y 760)
const blocksPath = (cols: number, rows: number, sz: number, on: (i: number, j: number) => boolean) => {
  let d = "";
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (on(i, j)) d += `M${i * sz} ${j * sz}h${sz}v${sz}h${-sz}z`;
  return d;
};
const ffTri = (gx: number, gy: number, fill: string, op = 1, d = 0) => (
  <g opacity={op} transform={`translate(${d} ${d})`}>
    <polygon points={pts([[gx + 26, gy], [gx, gy + 18], [gx + 26, gy + 36]])} fill={fill} />
    <polygon points={pts([[gx + 52, gy], [gx + 26, gy + 18], [gx + 52, gy + 36]])} fill={fill} />
  </g>
);
export const ScreenFX: React.FC<{ t: number }> = ({ t }) => {
  const seed = ((Math.round(t) % 12) + 12) % 12, fr = Math.round(t);
  // ---- REWIND 30-48 (the court -> rooms cut at 31 hides under it)
  const rw = t >= 30 && t < 48 ? (t < 38 ? 1 : 1 - ease.inOut(u(t, 38, 48))) : 0;
  const rewind = rw > 0.001 && (
    <g>
      <rect width={1080} height={1920} fill="#dfe6ee" opacity={0.1 * rw + (t < 32 ? 0.22 : 0)} />
      <rect width={1080} height={1920} fill="url(#av-w-scanS)" opacity={0.08 * rw} />
      {Array.from({ length: 36 }, (_, i) => {
        const y = hash(i * 13.7 + fr * 0.61) * 1920;
        if (t <= 30 && y > GO_CLEAR[0] && y < GO_CLEAR[1]) return null;
        const len = 160 + hash(i * 3.3 + fr) * 820, x = ((hash(i * 7.1) * 2400 + fr * (110 + 70 * hash(i))) % 2600) - 600, hh = 1 + hash(i * 5.1 + fr * 0.3) * 3.5;
        return <rect key={i} x={x} y={y} width={len} height={hh} fill="#ffffff" opacity={rw * (0.15 + 0.45 * hash(i * 2.9 + fr))} />;
      })}
      {[0, 1].map((k) => {
        const y = 1920 - (((t - 30) * (150 + 60 * k) + k * 900) % 2200), hh = 50 + 30 * k;
        return (
          <g key={k} opacity={rw}>
            <rect x={0} y={y} width={1080} height={hh} fill="#000" opacity={0.25} />
            {Array.from({ length: 30 }, (_, i) => <rect key={i} x={hash(i * 3.7 + fr + k) * 1080} y={y + hash(i * 1.3 + fr * 0.7 + k) * hh} width={10 + hash(i + fr) * 90} height={2} fill="#fff" opacity={0.6} />)}
            <rect x={0} y={y + hh} width={1080} height={2} fill="#fff" opacity={0.5} />
          </g>
        );
      })}
      <g opacity={rw}>
        <rect x={0} y={1640} width={1080} height={26} fill="#000" opacity={0.35} />
        {Array.from({ length: 14 }, (_, i) => <rect key={i} x={hash(i * 9.1 + fr) * 1080 - 100} y={1642 + hash(i * 2.2 + fr) * 22} width={60 + hash(i * 4.4 + fr) * 300} height={2} fill="#fff" opacity={0.55} />)}
      </g>
      <g opacity={clamp(rw * 2) * (Math.floor(t / 4) % 2 || t < 38 ? 1 : 0.55)}>
        {ffTri(78, 300, "#000", 0.5, 3)}
        {ffTri(78, 300, "#ffffff")}
      </g>
    </g>
  );
  // ---- SPAWN 330-346: gold pixel burst + a downward scanline dissolve (hides the rooms -> court cut at 331)
  let spawn: React.ReactNode = null;
  if (t >= 329 && t < 347) {
    const SZ = 72, C = 15, R = 27;
    const vis = (i: number, j: number) => { const h = hash(i * 31.7 + j * 7.3), a = 329.4 + h * 1.4, d = 332 + (j / R) * 7 + hash(i * 3.9 + j * 11.1) * 3; return t >= a && t < d; };
    const gold = blocksPath(C, R, SZ, (i, j) => vis(i, j) && hash(i * 5.1 + j * 2.3) < 0.62);
    const white = blocksPath(C, R, SZ, (i, j) => vis(i, j) && hash(i * 5.1 + j * 2.3) >= 0.62);
    const ly = lerp(-20, 1940, u(t, 331, 341));
    spawn = (
      <g>
        {t < 331.5 && <rect width={1080} height={1920} fill="#fff8e0" opacity={t < 330.5 ? 0.3 : 0.5} />}
        <path d={gold} fill={GOLD} opacity={0.93} />
        <path d={white} fill="#fff6dc" opacity={0.93} />
        {t >= 331 && t < 341 && <g><rect x={0} y={ly - 40} width={1080} height={40} fill={GOLD} opacity={0.25} /><rect x={0} y={ly - 3} width={1080} height={6} fill="#fff3c4" opacity={0.95} /></g>}
        {t >= 334 && Array.from({ length: 26 }, (_, i) => {
          const k = u(t, 334 + hash(i) * 3, 346), x = hash(i * 7.7) * 1080, y = 300 + hash(i * 3.3) * 1300 - k * 160;
          return k > 0 && k < 1 ? <rect key={i} x={x} y={y} width={10} height={10} fill={GOLD} opacity={0.9 * (1 - k)} /> : null;
        })}
      </g>
    );
  }
  // ---- pixel WIPE 484-490 (hides the court -> room cut at 486)
  let wipe: React.ReactNode = null;
  if (t >= 483 && t < 491) {
    const SZ = 90, C = 12, R = 22;
    const vis = (i: number, j: number) => { const a = 483.6 + hash(i * 17.3 + j * 5.9) * 2.2, d = 486.2 + hash(i * 2.7 + j * 13.1) * 3.6; return t >= a && t < d; };
    wipe = (
      <g>
        <path d={blocksPath(C, R, SZ, (i, j) => vis(i, j) && hash(i * 4.3 + j * 8.1) >= 0.1)} fill={BG} />
        <path d={blocksPath(C, R, SZ, (i, j) => vis(i, j) && hash(i * 4.3 + j * 8.1) < 0.1)} fill="#2a2c31" />
      </g>
    );
  }
  return (
    <g pointerEvents="none">
      <defs>
        <filter id={`av-w-grain-${seed}`} x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={seed + 1} result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 2.2 -1.05" />
        </filter>
      </defs>
      {rewind}
      {spawn}
      {wipe}
      <rect width={1080} height={1920} fill="url(#av-w-vig)" />
      <rect width={1080} height={1920} filter={`url(#av-w-grain-${seed})`} opacity={0.05} />
    </g>
  );
};
