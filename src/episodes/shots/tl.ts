// 999 SHOTS (SCRIPT-999shots.md FINAL). THE CONTRACT. INTEGRATOR-owned: agents read, never edit (list assumptions instead).
// STORY: a high-rise rooftop in a night thunderstorm. ACTION TAKER (white) with a small scratched old camera shoots again
// and again at THE TOWER across the city; every press pops a PHOTO PREVIEW of a bad shot (blurred / black / rain / pigeon /
// bolt just missed / tilted); PERFECTIONIST (grey) fiddles with a GIANT pro lens waiting for perfect conditions. The storm
// thins (CARD FULL, he sits on the wet floor), one deep rumble, the BIGGEST bolt hits the tower's spire, he presses:
// SHOT #999 FREEZES into a full-screen photo (gold rim) + "IT TOOK 998 BAD SHOTS.". Back on the roof, the perfectionist
// finally presses: an empty grey sky. The storm rolls back in -> his flash = frame 0.
// LOOK v3 ("3D" = 2.5D depth + a crisp MIRROR floor): violet/navy storm clouds lit from inside, a deep city skyline with
// thousands of warm windows, a dense rooftop (AC units, water tank, antenna, railings, puddles, cables, a door with a warm
// bulb), lightning RELIGHTS everything. White hero, grey perfectionist, no faces. GOLD only on the final photo rim.
// COORDINATES: WORLD px, y down. Rooftop feet line FLOOR_Y. Camera: screen = k*(world - c) + [540, 960].
import { clamp, ease, lerp } from "../../kit/core";

export const FPS = 30;
export const FILM = 660; // 22 s
export const W = 1080, HGT = 1920;
export const BG = "#05060b", INK = "#0b0c10", WHITE = "#f2efe9", GREY = "#8a8f98", GREY_DK = "#5f646c";
export const RED = "#ff3b3b", GOLD = "#ffcf5a", VIOLET = "#9b7bff", BOLT = "#e9e2ff";
export const BALL_R = 20; // figs.tsx compatibility
export const FIG_S = 0.78;
export const FLOOR_Y = 1560;
export const groundY = (_x: number) => FLOOR_Y;
export const ROOF = { backY: 1380, frontY: 1760 };            // the roof's top face (2.5D) spans backY..frontY; the parapet/railing runs along backY
export const TOWER = { x: 880, baseY: 1380, topY: 360 };       // THE TOWER (target) in the distance, spire tip at (x, topY)
export const PERF = { x: 250, tripodX: 380, lensTip: { x: 560, y: 1250 } }; // PERFECTIONIST + his giant lens (about 40 % of frame height) aimed up-right at the tower
export const ACT = { x: 610, tripodX: 700, cam: { x: 712, y: 1352 } };      // ACTION TAKER + his small camera on a cheap tripod (camera body centre)

// ---------------------------------------------------------------- shots, previews, bolts
/** his presses: [frame, shot number, preview kind] (preview pops above his camera for PREVIEW_LEN frames) */
export type PreviewKind = "smear" | "black" | "rain" | "pigeon" | "nobolt" | "tilted" | "final" | "empty";
export const PRESSES: [number, number, PreviewKind][] = [
  [0, 1, "smear"], [75, 12, "black"], [135, 57, "rain"], [195, 140, "pigeon"], [258, 388, "nobolt"], [320, 620, "tilted"], [465, 999, "final"],
];
export const PREVIEW_LEN = 38;
export const P_PRESS = 545;                      // the perfectionist's only press; his preview "empty" pops 548-592 above HIS lens
export const shotAt = (t: number) => { let n = 1; for (const [f, s] of PRESSES) if (t >= f) n = s; return n; };
/** lightning: [frame, strength 0..1, x of the strike in world px] (each bolt: 2-4 f flash + 10 f afterglow; relights the scene) */
export const BOLTS: [number, number, number][] = [
  [26, 0.5, 300], [108, 0.6, 1020], [168, 0.55, 150], [262, 0.9, TOWER.x - 120], [300, 0.6, 980], [382, 0.3, 200], [465, 1.0, TOWER.x],
];
export const PIGEON = [186, 206] as const;       // a pigeon flies in, lands on his lens hood at 192, flaps off at 204
export const TRIPOD_FALL = [312, 324] as const;  // a gust knocks his tripod; he DIVES and catches the camera at 320 an inch above the puddle
export const CARD_FULL = [352, 412] as const;    // CARD FULL on his screen; he sits on the wet floor and swaps the card 370-405
export const NOT_YET = [372, 412] as const;      // the perfectionist's bubble
export const SILENCE = [420, 465] as const;      // a deep rumble ~428, he stands, aims, holds his breath
export const FREEZE = [466, 526] as const;       // the frame freezes into the full-screen #999 photo (white border slides in 466-474, gold rim), held to 526
/** storm strength 1 = full storm (rain, wind, cloud density); it thins from 352, gone after the freeze, rolls back in for the loop */
export const stormAt = (t: number) => (t < 352 ? 1 : t < 420 ? lerp(1, 0.45, (t - 352) / 68) : t < 466 ? 0.45 : t < 530 ? lerp(0.45, 0, (t - 466) / 64) : t < 620 ? 0 : clamp((t - 620) / 40));
/** lightning flash brightness at t (0..1), for relighting */
export const flashAt = (t: number) => { let m = 0; for (const [f, s] of BOLTS) { const d = t - f; if (d >= 0 && d < 4) m = Math.max(m, s * (d < 2 ? 1 : 0.55)); else if (d >= 4 && d < 14) m = Math.max(m, s * 0.35 * (1 - (d - 4) / 10)); } return m; };

// ---------------------------------------------------------------- words
export const WORDS = {
  L1: { text: "WHO GETS THE SHOT?", in: 0, out: 150 },          // fully visible at frame 0
  L2: { text: "IT TOOK 998 BAD SHOTS.", in: 470, out: 526 },     // on the full-screen photo
  NOT_YET: { text: "NOT YET.", in: NOT_YET[0], out: NOT_YET[1] },
  CARD_FULL: { text: "CARD FULL", in: CARD_FULL[0], out: CARD_FULL[1] }, // on his camera screen (and a small HUD callout)
};

// ---------------------------------------------------------------- camera
export type Cam = { cx: number; cy: number; k: number };
const CLOSE: Cam = { cx: 690, cy: 1300, k: 1.55 };   // frame 0 = the end: his camera flash, his body, the tower in the storm behind
const MAIN: Cam = { cx: 560, cy: 1120, k: 0.98 };    // the whole rooftop + the city + the tower + the sky
const AIM: Cam = { cx: 800, cy: 980, k: 1.15 };      // the silence: over his shoulder toward the tower
const CAM_KEYS: [number, Cam][] = [
  [0, CLOSE], [12, CLOSE], [46, MAIN], [300, MAIN], [312, { cx: 640, cy: 1250, k: 1.25 }], [330, { cx: 640, cy: 1250, k: 1.25 }], [350, MAIN],
  [420, MAIN], [462, AIM], [526, AIM], [527, MAIN], [620, MAIN], [652, CLOSE], [660, CLOSE],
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
