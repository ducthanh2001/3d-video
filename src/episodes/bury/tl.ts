// THEY TRIED TO BURY HIM. (SCRIPT-franchise3.md #1). THE CONTRACT. INTEGRATOR-owned: agents read, never edit.
// STORY: 3 grey mockers shove the white hero (YOU, fist clenched round a SEED) into a pit, shovel 7 labelled loads of dirt on
// him ("STAY DOWN."), stamp it flat, plant an R.I.P. sign, leave. Silence, time-lapse underground (DAY 1 -> 100): he opens his
// fist, presses the seed into the soil, gold roots wrap the labelled clumps and turn them gold (their dirt feeds it). A hand
// breaks the surface; he climbs out ON TOP of the mound (higher than the ground they stand on); a gold tree bursts up behind
// him and lifts the R.I.P. sign into its branches; the mockers come back and look UP. A seed falls into his palm, his fist
// closes -> match cut to frame 0 (his clenched fist falling into the pit).
// LOOK: white round-head hero, grey mockers, NO faces; night field in 2.5D with a CUTAWAY: the ground surface AND the soil
// section below it are both visible. Colour = meaning: GOLD = the seed, the roots, the tree; everything else B&W/earth greys.
// COORDINATES: WORLD px, y down. Surface feet line GROUND_Y; underground below it.
import { clamp, ease, lerp } from "../../kit/core";
export const FPS = 30;
export const W = 1080, HGT = 1920;
export const BG = "#050506", INK = "#0b0c10", WHITE = "#f2efe9", GREY = "#8a8f98", GREY_DK = "#5f646c";
export const RED = "#ff2f3a", GOLD = "#ffcf5a";
export const BALL_R = 20; // figs.tsx compatibility
export const FIG_S = 0.78;
export type Cam = { cx: number; cy: number; k: number };
export const FILM = 600; // 20 s
export const GROUND_Y = 1250;
export const groundY = (_x: number) => GROUND_Y;
export const PIT = { x0: 470, x1: 680, bottom: 1560 }; // the grave; the hero lies on his back at the bottom, head left
export const HERO = { pitX: 575, lieY: 1545, moundX: 585 };
export const MOUND: [number, number][] = [[0, 0], [16, 0], [195, 150]]; // mound height above GROUND_Y grows with the dirt (0 -> 150 px by 195); the hill top = GROUND_Y - 150
export const moundH = (t: number) => (t < 16 ? 0 : t < 195 ? 150 * ((t - 16) / 179) : 150);
export const MOCKERS = [{ x: 360 }, { x: 760 }, { x: 860 }]; // where the 3 mockers stand while shovelling (around the pit)
export const TREE = { x: 690, rootY: 1100, height: 720 };  // the gold tree grows from beside the hill top
/** shovel loads: [frame the dirt LANDS, label] */
export const LOADS: [number, string][] = [[16, "LOSER"], [70, "BROKE"], [100, "FAILED"], [125, "ALONE"], [150, "NOBODY"], [172, "QUIT"], [192, "NEVER"]];
export const T = {
  FALL: [0, 16],        // frame 0: mid-fall backwards into the pit (shoved), fist clenched at his chest; lands 14
  SHOVEL: [16, 195],    // 3 mockers shovel; each load flies from a shovel and lands on him at LOADS[i][0]; the pit fills
  STAMP: [195, 230],    // stamp the dirt flat (mound), high-five; push the R.I.P. sign into the mound top at 222
  LEAVE: [230, 255],    // walk off left laughing
  LAPSE: [255, 330],    // underground time-lapse: rain/frost/rain on the surface; he opens his fist 258, presses the SEED into the soil at 262; gold roots grow 270-330 and wrap the labelled clumps; the words dissolve into gold 280-330
  HAND: [330, 360],     // a hand breaks through the mound top at 336; dirt crumbles
  CLIMB: [360, 400],    // he pulls himself out and stands on the mound top (HERO.moundX, GROUND_Y - 150)
  TREE: [380, 440],     // the gold tree bursts up behind him (TREE), grows to full height; the R.I.P. sign is lifted into a branch 400-440
  RETURN: [440, 510],   // the 3 mockers walk back in from the left with shovels, stop at 470 and look UP at him
  LOOP: [510, 600],     // a gold seed falls from the tree 520-545 into his open palm; close-up from 556; his fist closes at 590; 599 -> 0
};
export const SEED_DROP = [520, 545] as const;
export const DAY_KEYS: [number, number][] = [[255, 1], [330, 100]];
export const dayAt = (t: number) => (t < 255 ? 1 : t > 330 ? 100 : Math.round(1 + 99 * ((t - 255) / 75)));
export const WORDS = {
  L1: { text: "THEY TRIED TO BURY HIM.", in: 0, out: 120 },   // fully visible at frame 0
  STAY_DOWN: { text: "STAY DOWN.", in: 10, out: 60 },        // a mocker's bubble
  DIRT: [16, 255] as const,                                  // counter DIRT n / 7 (n = loads landed)
  DAY: [255, 336] as const,                                  // counter DAY n during the time-lapse
  L2: { text: "THEY DIDN'T KNOW HE WAS A SEED.", in: 436, out: 556 },
};
const CLOSE: Cam = { cx: 575, cy: 1400, k: 1.65 };   // frame 0 = the end: his clenched fist + chest, falling
const MAIN: Cam = { cx: 600, cy: 1330, k: 1.12 };    // surface + the pit cutaway + the mockers
const UNDER: Cam = { cx: 590, cy: 1470, k: 1.55 };   // underground close: the seed + roots
const HILL: Cam = { cx: 640, cy: 1010, k: 0.92 };    // the hill + the tree + the mockers below
const PALM: Cam = { cx: 600, cy: 1020, k: 2.2 };     // his palm at the end (HERO on the hill)
const CAM_KEYS: [number, Cam][] = [
  [0, CLOSE], [10, CLOSE], [40, MAIN], [250, MAIN], [270, UNDER], [328, UNDER], [345, MAIN], [372, HILL], [540, HILL], [575, PALM], [598, PALM], [600, CLOSE],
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
