// THEY TURNED OFF THE LIGHTS. (SCRIPT-franchise3.md #3). THE CONTRACT. INTEGRATOR-owned: agents read, never edit.
// STORY: a big dark workshop hall with TEN pendant lamps on pull chains. The white hero hammers a small wooden boat at a
// workbench. 3 grey mockers pull the chains one by one (labels REJECTED, IGNORED, LOSER...); the hall gets darker
// (DARKNESS n %); he keeps working; his faint inner glow shows more as the light drops. One blows out his desk candle
// ("GOOD LUCK SEEING."), the last lamp NO goes off: near black, silence. Then he is the only light: his glow swells warm
// gold and lights the hall; the finished boat gleams; the blind mockers bump into each other, then shuffle to his light and
// stand round him, hands out: "STARS NEED THE DARK." One pulls a chain ON: light floods, his glow vanishes -> match cut to
// frame 0 (the first chain click).
// LOOK: white round-head hero, grey mockers, NO faces; 2.5D hall (floor with reflections, back wall, ceiling beams). Colour =
// meaning: the lamps are a neutral warm-white; GOLD = HIS glow only. Everything else B&W.
// COORDINATES: WORLD px, y down. Floor feet line FLOOR_Y.
import { clamp, ease, lerp } from "../../kit/core";
export const FPS = 30;
export const W = 1080, HGT = 1920;
export const BG = "#050506", INK = "#0b0c10", WHITE = "#f2efe9", GREY = "#8a8f98", GREY_DK = "#5f646c";
export const RED = "#ff2f3a", GOLD = "#ffcf5a";
export const BALL_R = 20; // figs.tsx compatibility
export const FIG_S = 0.78;
export type Cam = { cx: number; cy: number; k: number };
export const FILM = 600;
export const FLOOR_Y = 1500;
export const groundY = (_x: number) => FLOOR_Y;
export const LAMPS_X = [80, 190, 300, 410, 520, 630, 740, 850, 960, 1070]; // pendant lamps: cord from CEIL_Y to the shade at SHADE_Y; a pull chain hangs to CHAIN_Y
export const CEIL_Y = 640, SHADE_Y = 1000, CHAIN_Y = 1170;
/** [frame the chain is pulled (light off), lamp index, chain label] */
export const OFFS: [number, number, string][] = [
  [4, 2, "REJECTED"], [40, 9, "IGNORED"], [72, 0, "LOSER"], [102, 7, "ALONE"], [132, 1, "NOBODY"],
  [160, 8, "TOO LATE"], [188, 3, "FAILED"], [216, 6, "BROKE"], [244, 5, "QUIT"], [285, 4, "NO"],
];
export const lampOn = (i: number, t: number) => { const o = OFFS.find((x) => x[1] === i)!; return t < o[0] || t >= ON_AGAIN; };
export const ON_AGAIN = 585; // a mocker pulls lamp 4 back ON at 585 -> all the lamps are on again at the match cut? NO: only lamp 4 + then the cut to frame 0 (all on) at 600
export const darknessAt = (t: number) => (t >= ON_AGAIN ? 0 : OFFS.filter((o) => t >= o[0]).length * 10);
export const BENCH = { x0: 470, x1: 700, top: 1365 }; // the workbench; the boat sits on it around x 600
export const HERO = { x: 430 };                       // stands at the bench, facing right, hammering every 15 f (strike frames: t % 15 === 0)
export const CANDLE = { x: 665, y: 1365, out: 262 };   // a small candle on the bench, blown out at 262
/** HIS glow 0..1 (gold): faint and growing with the darkness, then it blazes from 300; gone when the light comes back */
export const glowAt = (t: number) => (t >= ON_AGAIN ? Math.max(0, 1 - (t - ON_AGAIN) / 6) * 1 : t < 300 ? 0.08 + 0.22 * (darknessAt(t) / 100) : Math.min(1, 0.3 + 0.7 * ((t - 300) / 60)));
export const T = {
  OFFS: [0, 285],       // mockers walk the row pulling chains at OFFS; he keeps hammering
  CANDLE: [250, 280],   // a mocker leans over the bench and blows out the candle at 262 ("GOOD LUCK SEEING.")
  BLACK: [285, 300],    // near black, silence (only his faint glow)
  GLOW: [300, 390],     // his glow swells gold, lights the bench, then the hall; the boat is finished and gleams by 360
  STUMBLE: [390, 430],  // the 3 blind mockers bump into each other / a lamp
  GATHER: [430, 510],   // they shuffle toward his light and stand round him with hands out to the warmth
  LOOP: [510, 600],     // hold; at 585 one mocker pulls lamp 4 ON: light floods, his glow fades; 599 -> 0
};
export const WORDS = {
  L1: { text: "THEY TURNED OFF THE LIGHTS.", in: 0, out: 140 }, // fully visible at frame 0
  CHAIN_LABELS: [0, 300] as const,                             // the label on each chain (small tag on the chain), visible while its lamp is on / pulled
  DARKNESS: [0, 300] as const,                                 // counter DARKNESS n %
  GOOD_LUCK: { text: "GOOD LUCK SEEING.", in: 252, out: 282 },
  L2: { text: "STARS NEED THE DARK.", in: 420, out: 570 },
};
const CLOSE: Cam = { cx: 380, cy: 1210, k: 1.45 };
const MAIN: Cam = { cx: 560, cy: 1215, k: 1.15 };
const BENCH_IN: Cam = { cx: 540, cy: 1290, k: 1.5 };
const CAM_KEYS: [number, Cam][] = [
  [0, CLOSE], [10, CLOSE], [44, MAIN], [244, MAIN], [282, BENCH_IN], [330, BENCH_IN], [400, MAIN], [598, MAIN], [600, CLOSE],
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
export const keyAt = (keys: [number, number][], t: number) => { let v = keys[0][1]; for (const [f, x] of keys) if (t >= f) v = x; return v; };
