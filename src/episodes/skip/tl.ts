// THE SKIP BUTTON (SCRIPT-skip-button.md v1). THE CONTRACT. INTEGRATOR-owned: agents read, never edit (ask the integrator
// via SendMessage if you need a change).
//
// STORY: a tired 22-year-old at a desk at 2 AM holds a remote with a glowing red button SKIP THE HARD PART. Every press
// jumps his AGE (22 -> 26 -> 29 -> 33 -> 45 -> 60) and the ROOM CHANGES AROUND HIM IN PLACE (one camera spot): study ->
// apartment -> home (baby) -> home with his little boy + his mom -> hospital -> empty room with her photo -> a marble hall
// with a 12-chair table where he sits old and alone. What he skipped plays as PALE-BLUE GHOSTS of himself (the moments
// happen without him). The small REWIND button does nothing: NO REWIND. Last shot: push in on the remote in his old hand =
// MATCH CUT to frame 0 (the same remote in his young hand).
//
// LOOK: our channel look (white round-head hero, grey others, no faces) on a black 2.5D stage as in timemoney: a floor
// plane with a lit top face in perspective + soft reflection, ONE desk lamp (top-light cone) that stays at the same spot
// in every room (with a small yellow CALL MOM note on its shade = the planted detail). Colour = meaning: RED = the button
// (temptation) + "NO REWIND"; PALE BLUE = what he missed (ghosts); the hall's gold is cold and hollow. Everything else B&W.
//
// COORDINATES: WORLD px (x right, y down). Camera: screen = k*(world - c) + [540, 960]. Use w2s(t, x, y) for screen pos.
import { clamp, ease, lerp } from "../../kit/core";

export const FPS = 30;
export const FILM = 630; // 21.0 s; frame 629 -> 0 is a MATCH CUT (same remote, same hand pose, same camera)
export const W = 1080, HGT = 1920;

// ---------------------------------------------------------------- palette
export const BG = "#050506", INK = "#0b0c10", WHITE = "#f2efe9", GREY = "#8a8f98", GREY_DK = "#5f646c";
export const RED = "#ff2a2f", RED_DK = "#a8161b", GOLD = "#e9c46a", GHOST = "#8fd3ff", GHOST_DK = "#3f7fb0";
export const NOTE_YELLOW = "#ffd84a";
export const BALL_R = 20; // (figs.tsx compatibility; unused)

// ---------------------------------------------------------------- the stage (world px)
export const FLOOR_Y = 1240;              // feet line of every figure (flat floor)
export const groundY = (_x: number) => FLOOR_Y;
export const FIG_S = 0.78;                // adult scale (~300 px standing at k = 1)
export const HERO_X = 470;                // the hero's root x for the WHOLE film (he never travels; the room changes around him)
export const CHAIR = { x: 452, seat: 62 };// his chair (seat height in local units, see Fig.seat) when he sits
export const DESK = { x0: 560, x1: 800, top: 1100 }; // the furniture in front of him (desk / office desk / dresser / bedside / table head)
export const LAMP = { x: 735, baseY: 1100, shadeY: 985 }; // the desk lamp: same spot in every set; the CALL MOM note hangs on its shade
/** the remote held up in front of his chest: the near hand closes on it here in every HOLD pose (frame 0 and the end are
 *  the SAME pose, the SAME point, the SAME camera = the match cut) */
export const REMOTE_HOLD = { x: 548, y: 1072 };
export const REMOTE = { w: 46, h: 104, btnR: 14 }; // world size; big red button upper half; small grey REWIND + a tiny screen below

// ---------------------------------------------------------------- the presses (thumb down at these frames)
export const PRESS = [74, 134, 196, 300];                      // the 4 single presses
export const BURST = [356, 363, 370, 377, 384, 391, 398, 405]; // panic: again and again
export const REWIND_PRESS = [424, 434, 444, 452, 460];          // the small REWIND button, nothing happens (dead click + spark)
export const FF_LEN = 10;  // every press triggers a 10 f fast-forward effect (streaks); the room swaps at press + 5
export const isFF = (t: number) => [...PRESS, ...BURST].some((p) => t >= p && t < p + FF_LEN);

// ---------------------------------------------------------------- the sets (what the room is), swapped at press + 5
export type SetId = "study" | "apartment" | "home" | "home2" | "hospital" | "empty" | "hall";
/** [frame, set]: the room is `set` from frame on. hospital fades in over 280-292 (time passes, no press);
 *  the hall grows in during the burst 360-410 (morph: chairs appear one by one, the table lengthens, the chandelier drops in). */
export const SETS: [number, SetId][] = [
  [0, "study"],      // 2:00 AM, a tower of books on the desk, wall clock 2:00, dark window; lamp lit
  [79, "apartment"], // day; a framed diploma on the wall; a loaded barbell lies on the floor in front of him from 104
  [139, "home"],     // evening -> night at 156; a crib appears right of him at 156 with a crying baby
  [201, "home2"],    // 4 years later: toys on the floor, no crib; his mom (grey) visits, his little boy runs in
  [280, "hospital"], // hospital corner: a bed (pillow + blanket) DESK.x0..x1, a monitor beeping; his mom in the bed
  [305, "empty"],    // the bed is gone; on a shelf a framed photo of her with a black ribbon
  [360, "hall"],     // a marble dining hall, a gold chandelier, a long table from DESK.x0 to 1700 with 12 empty chairs
];
export const setAt = (t: number): SetId => { let s: SetId = "study"; for (const [f, id] of SETS) if (t >= f) s = id; return s; };
export const BARBELL_IN = 104, CRIB_IN = 156, NIGHT = [150, 160] as const, HOSPITAL_FADE = [280, 292] as const, HALL_GROW = [360, 410] as const;
export const BED = { x0: 560, x1: 860, top: 1150, pillowX: 830 }; // mom lies with her head at pillowX; her near hand reaches toward HERO_X
/** mom's reaching hand (world) when she reaches for him in the hospital (286-300) and when the ghost holds it (303-336) */
export const MOM_HAND = { x: 600, y: 1110 };

// ---------------------------------------------------------------- AGE (counter under his feet)
export const AGE_KEYS: [number, number][] = [[0, 22], [74, 22], [80, 26], [134, 26], [140, 29], [196, 29], [202, 33], [300, 33], [306, 45], [356, 45], [410, 60]];
export const ageAt = (t: number) => { let a = AGE_KEYS[0][1]; for (let i = 0; i < AGE_KEYS.length - 1; i++) { const [f0, v0] = AGE_KEYS[i], [f1, v1] = AGE_KEYS[i + 1]; if (t >= f0 && t <= f1) a = lerp(v0, v1, clamp((t - f0) / Math.max(1, f1 - f0))); else if (t > f1) a = v1; } return a; };
/** 0 young .. 1 old: posture (hunch, slower, slightly dimmer white) */
export const oldAt = (t: number) => clamp((ageAt(t) - 22) / 38);

// ---------------------------------------------------------------- the hero's beats (CAST-HERO)
export const B = {
  RUB: [16, 58],          // seated slumped at the desk, rubs his eyes with the far hand; remote in the near hand (HOLD)
  GRIN: [84, 132],        // apartment: stands, loosens his collar/tie, grins; 104 notices the barbell on the floor, looks at it
  FLEX: [144, 158],       // fit body: flexes, laughing
  BOTTLE: [162, 194],     // night: stands by the crib with a baby bottle, exhausted, swaying; the baby cries
  REACH_BOY: [250, 268],  // reaches toward his little boy, who hides behind grandma
  BEDSIDE: [284, 300],    // stands at the bed; mom reaches for his hand; his thumb SHAKES over the button 288-300
  KNEEL: [338, 356],      // drops to his knees in the empty room (photo with black ribbon)
  BURST: [356, 410],      // on his knees pressing again and again, then (as the hall grows) ends SEATED, old, at the table head
  REWIND: [416, 470],     // seated: turns the remote over, stabs REWIND, shakes it, slumps
  SLUMP: [470, 556],      // seated, slumped, alone (the wide)
  RAISE: [556, 600],      // slowly lifts the remote back into the HOLD pose (the frame 0 pose), thumb hovering over SKIP
  HOVER: [600, 630],      // hold; tiny tremble; = frame 0
};
/** he SITS during: [0, 74] (desk) and [410, 630] (hall). Stands otherwise; kneels 338-410. */

// ---------------------------------------------------------------- ghosts + others (GHOSTS agent)
/** pale-blue ghosts of HIM living what he skipped (same body, same shape, GHOST tint, ~0.75 opacity, soft glow) */
export const G = {
  STUDY: [76, 88],    // ghost of him crying over books at the desk (0.4 s)
  GYM: [136, 148],    // ghost of him on the floor after the barbell, sweating
  STEPS: [198, 230],  // ghost kneeling, arms open; a blue toddler takes his first steps toward the ghost (TAG FIRST STEPS)
  BDAY: [302, 337],   // ghost seated by the bed holding mom's hand; a small cake with ONE candle on the bed (TAG HER LAST BIRTHDAY)
  GRAD: [359, 367],   // burst: ghost clapping as his son (grown, grad cap) passes
  WED: [373, 381],    // burst: ghost at his son's wedding (son + bride)
  GRAND: [387, 395],  // burst: ghost holding a grandchild
};
export const GRANDMA = { IN: [212, 230], X: 230, OUT: [276, 286] }; // his mom (grey, older woman) walks in from the left to x 250, fades out 276-286
export const BOY = { IN: [228, 254], X0: 1000, X1: 265, HIDE: [256, 282] }; // his little boy (kid) runs in from the right PAST him to grandma, hugs her, hides behind her

// ---------------------------------------------------------------- words (HUD)
export const LINE1 = { text: "WOULD YOU PRESS IT?", in: 0, out: 70, in2: 612 }; // top; FULLY visible at frame 0 (no fade-in: the loop arrives with it), fades out 60-70; fades back in 612-626 and holds to 629 = frame 0
export const LINE2 = { text: "THE HARD PARTS WERE HIS LIFE.", in: 482, out: 556 };
export const SKIP_LABEL = { text: "SKIP THE HARD PART", in: 0, out: 72, in2: 596 }; // callout to the red button; fully visible at frame 0, back from 596 (holds to 629)
export const TAGS = [
  { text: "FIRST STEPS", in: 203, out: 230, on: "STEPS" as const },
  { text: "HER LAST BIRTHDAY", in: 306, out: 337, on: "BDAY" as const },
];
export const NO_REWIND = { text: "NO REWIND", in: 425, out: 480 }; // red, on the remote's tiny screen + a callout
export const AGE_SHOW = [0, 630] as const; // AGE under his feet all film

// ---------------------------------------------------------------- camera
export type Cam = { cx: number; cy: number; k: number };
const CLOSE: Cam = { cx: REMOTE_HOLD.x - 10, cy: REMOTE_HOLD.y - 40, k: 2.3 }; // frame 0 = the end: the remote + his hand + chest
const MID: Cam = { cx: 650, cy: 1062, k: 1.75 };
const BEDSIDE: Cam = { cx: 660, cy: 1086, k: 1.92 };
const WIDE: Cam = { cx: 950, cy: 1040, k: 0.86 };
const HOME2: Cam = { cx: 500, cy: 1062, k: 1.75 };
const WIDE_IN: Cam = { cx: 740, cy: 1066, k: 1.3 };
const CAM_KEYS: [number, Cam][] = [
  [0, CLOSE], [10, CLOSE], [44, MID],
  [220, MID], [236, HOME2], [276, HOME2], [300, BEDSIDE], [338, BEDSIDE], [356, MID],
  [412, WIDE], [418, WIDE_IN], [470, WIDE_IN], [482, WIDE], [556, WIDE],
  [608, CLOSE], [630, CLOSE],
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
/** fast-forward strength 0..1 (peaks mid-press), for ScreenFX + audio */
export const ffAt = (t: number) => { let m = 0; for (const p of [...PRESS, ...BURST]) { const q = (t - p) / FF_LEN; if (q >= 0 && q < 1) m = Math.max(m, Math.sin(q * Math.PI)); } return m; };
