// THE MAZE (SCRIPT-maze.md v1). THE CONTRACT. INTEGRATOR-owned: agents read, never edit (list assumptions instead).
// A hedge maze at sunset, 7 x 9 cells (mazeData.ts). START (centre stone circle + bench) at the BOTTOM-middle, the EXIT GATE
// at the TOP-middle under a CLOCK TOWER (GATE CLOSES IN mm:ss). ACTION TAKER (white) runs, marks dead ends with a chalk X,
// then drags his chalk along the RIGHT hedge (a continuous line = the method AND the map), sees the gold gate light through a
// dead end next to the gate (misdirect), gets out at 500, holds the closing gate. PERFECTIONIST (grey) plans on paper (inserts:
// PERFECT ROUTE v.1 -> v.12), runs his paper route 330-420 into a dead end already marked with the doer's X #2, is lost, sees
// the chalk line and follows it out by 583; the gate clangs at ~600. REVEAL 630-705: the camera tilts to straight top-down:
// the glowing chalk line from the centre to the gate, every dead end X'd: "HIS WRONG TURNS BECAME THE MAP." Loop 705-750.
// LOOK v3: deep green hedges taller than a man with lit top edges, wet stone paths mirroring an orange-violet sunset sky, a
// clock tower with a glowing face, a gold-lit iron gate, distant trees, a big low sun. White glowing chalk. No faces.
//
// GEOMETRY. PLAN coords (px, py) in world px on the ground plane: cell (cx, cy) spans px in [cx*CELL, (cx+1)*CELL], py likewise.
// The camera sees the maze from a high 3/4 angle: world = (MAZE_X0 + px, MAZE_Y0 + py * tiltAt(t)); hedges are extruded UP
// (toward -y) by hedgeHAt(t). At the REVEAL tiltAt -> 1 and hedgeHAt -> 30 (straight top-down, flat hedge tops).
// DEPTH ORDER (scene.tsx): for each row r = 0..MAZE_H-1 (back to front): HedgeLine(line r) -> HedgeCols(row r) -> MapRow(row r)
// -> actors whose feet are in row r; then HedgeLine(MAZE_H) (the front border). So draw hedges/marks ONLY in the slots given.
import { clamp, ease, lerp } from "../../kit/core";
import { MAZE_H, MAZE_W } from "./mazeData";

export const FPS = 30;
export const FILM = 750; // 25 s
export const W = 1080, HGT = 1920;
export const BG = "#0a0710", INK = "#0b0c10", WHITE = "#f2efe9", GREY = "#8a8f98", GREY_DK = "#5f646c";
export const GOLD = "#ffcf5a", CHALK = "#f7f4ff", HEDGE = "#1f5a33", HEDGE_TOP = "#3f8f4f", RED = "#ff3b3b";
export const BALL_R = 20; // figs.tsx compatibility
export const FIG_S = 0.42; // figures are small in the maze: ~130 px tall vs hedges ~150 px
export const FLOOR_Y = 1500; // (figs.tsx/rig.ts compatibility only; real feet y come from cellToWorld)
export const groundY = (_x: number) => FLOOR_Y;

export const CELL = 130;
export const MAZE_X0 = 540 - (MAZE_W * CELL) / 2; // 85
export const MAZE_Y0 = 690;                       // world y of the maze's north edge (plan py = 0)
export const TILT = 0.72, HEDGE_H = 105;
export const REVEAL = [630, 705] as const;        // tilt to top-down
export const revealAt = (t: number) => ease.inOut(clamp((t - REVEAL[0]) / (REVEAL[1] - REVEAL[0])) * (t < 715 ? 1 : 0) + (t >= 715 ? clamp(1 - (t - 715) / 30) : 0));
export const tiltAt = (t: number) => lerp(TILT, 1, revealAt(t));
export const hedgeHAt = (t: number) => lerp(HEDGE_H, 30, revealAt(t));
export const planToWorld = (px: number, py: number, t: number): [number, number] => [MAZE_X0 + px, MAZE_Y0 + py * tiltAt(t)];
export const cellToWorld = (cx: number, cy: number, t: number): [number, number] => planToWorld((cx + 0.5) * CELL, (cy + 0.5) * CELL, t);

// ---------------------------------------------------------------- the clock (seconds remaining) + the sun
const CLOCK_KEYS: [number, number][] = [[0, 1800], [150, 1500], [300, 900], [375, 180], [450, 60], [540, 30], [585, 5], [600, 0]];
export const clockAt = (t: number) => { if (t >= 705) return 1800; let a = CLOCK_KEYS[0]; for (let i = 0; i < CLOCK_KEYS.length - 1; i++) { const [f0, v0] = CLOCK_KEYS[i], [f1, v1] = CLOCK_KEYS[i + 1]; if (t >= f0 && t <= f1) return Math.round(lerp(v0, v1, (t - f0) / (f1 - f0))); a = CLOCK_KEYS[i + 1]; } return a[1]; };
export const fmtClock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
/** 0 = sun high (golden), 1 = sun gone (dusk); back to 0 for the loop (705-750) */
export const duskAt = (t: number) => (t < 600 ? 0.85 * (t / 600) : t < 705 ? 0.85 + 0.15 * ((t - 600) / 105) : 1 - (t - 705) / 45);
export const GATE = { closing: [540, 600] as const, clang: 600 };  // the gate swings shut 540-600 (held open by him 520-583), clang at 600

// ---------------------------------------------------------------- beats
export const T = {
  RUN1: [0, 50],        // frame 0: AT mid-stride leaving the centre; P on the bench opening his notebook
  X1: [50, 68],         // dead end #1: big chalk X (close insert 50-70)
  CONFUSED: [68, 128],  // he walks back to the junction, looks around, scratches his head
  METHOD: [128, 150],   // close-up: he presses the chalk to the RIGHT hedge; from 150 he walks with it (the line grows)
  WALK: [150, 500],     // following the right wall; dead ends X #2..#5; MISDIRECT at mazeData.MISDIRECT (dwell 26 f, gold light through the hedge)
  P_PLAN: [0, 330],     // OUTSIDE on a bench by the entrance: notebook (big inserts v.1 / v.7 / v.12), stands to study the maze ~150-220, climbs the bench ~250-290
  P_PERFECT: [322, 336],// snaps the notebook shut: "PERFECT."
  P_RUN: [330, 420],    // runs his paper route to a dead end already marked X #2
  P_LOST: [420, 478],   // lost; the paper overlay (his route vs the real maze) 420-445; he spots the chalk line ~470
  P_FOLLOW: [478, 583], // follows the chalk line to the gate
  AT_OUT: [500, 520],   // AT bursts out through the gate into the gold light
  AT_HOLD: [520, 600],  // AT holds the closing gate open with his whole body until P is through (583); clang 600
  REVEAL: [630, 705],
  LOOP: [705, 750],     // back to frame 0 (clock 30:00, AT at the start)
};
export const WORDS = {
  L1: { text: "WHO GETS OUT FIRST?", in: 0, out: 150 },     // fully visible at frame 0
  PERFECT: { text: "PERFECT.", in: 324, out: 352 },          // P's bubble
  L2: { text: "HIS WRONG TURNS BECAME THE MAP.", in: 650, out: 715 },
  CLOCK: [0, 640] as const,                                  // the readable HUD clock 'GATE CLOSES IN m:ss' (the tower face shows it too)
  NOTEBOOK: [[30, 72, "v.1"], [222, 262, "v.7"], [284, 322, "v.12"]] as [number, number, string][], // notebook page inserts
  PAPER_OVERLAY: [420, 446] as const,                        // his drawn route overlaid on the real paths
};

// ---------------------------------------------------------------- camera
export type Cam = { cx: number; cy: number; k: number };
const MAIN: Cam = { cx: 540, cy: 1000, k: 1.0 };                       // the whole maze, the tower and the sky
const camOn = (cx: number, cy: number, k: number): Cam => { const [x, y] = planToWorld((cx + 0.5) * CELL, (cy + 0.5) * CELL, 0); return { cx: x, cy: y - 40, k }; };
const CAM_KEYS: [number, Cam][] = [
  [0, MAIN], [44, MAIN], [52, camOn(6, 8, 2.1)], [70, camOn(6, 8, 2.1)], [84, MAIN], [122, MAIN], [132, camOn(6, 7, 2.3)], [150, camOn(6, 7, 2.3)], [164, MAIN],
  [366, MAIN], [378, camOn(4, 1.4, 1.6)], [400, camOn(4, 1.4, 1.6)], [414, MAIN], [522, MAIN], [538, camOn(3, 0.9, 1.55)], [604, camOn(3, 0.9, 1.55)], [628, MAIN], [630, MAIN], [705, { cx: 540, cy: MAZE_Y0 + (MAZE_H * CELL) / 2, k: 0.98 }],
  [715, { cx: 540, cy: MAZE_Y0 + (MAZE_H * CELL) / 2, k: 0.98 }], [745, MAIN], [750, MAIN],
];
export const cam = (t: number): Cam => {
  t = ((t % FILM) + FILM) % FILM;
  let i = 0;
  for (let j = 0; j < CAM_KEYS.length; j++) if (t >= CAM_KEYS[j][0]) i = j;
  const [a, A] = CAM_KEYS[i], nx = CAM_KEYS[Math.min(i + 1, CAM_KEYS.length - 1)];
  if (nx[0] <= a) return A;
  const u = ease.inOut(clamp((t - a) / (nx[0] - a))), B2 = nx[1];
  return { cx: lerp(A.cx, B2.cx, u), cy: lerp(A.cy, B2.cy, u), k: lerp(A.k, B2.k, u) };
};
export const w2s = (t: number, x: number, y: number): [number, number] => { const c = cam(t); return [c.k * (x - c.cx) + 540, c.k * (y - c.cy) + 960]; };
export const camTransform = (t: number) => { const c = cam(t); return `translate(540 960) scale(${c.k.toFixed(4)}) translate(${(-c.cx).toFixed(2)} ${(-c.cy).toFixed(2)})`; };
export const u = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
/** interpolate [frame, cx, cy] keys -> fractional cell position */
export const keysAt = (keys: [number, number, number][], t: number): [number, number] => {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 0; i < keys.length - 1; i++) { const [f0, x0, y0] = keys[i], [f1, x1, y1] = keys[i + 1]; if (t >= f0 && t <= f1) { const q = f1 === f0 ? 1 : (t - f0) / (f1 - f0); return [lerp(x0, x1, q), lerp(y0, y1, q)]; } }
  const l = keys[keys.length - 1]; return [l[1], l[2]];
};
