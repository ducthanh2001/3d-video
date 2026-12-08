// MONEY COMES BACK. TIME DOESN'T.  (SCRIPT-time-money.md v2, the DEATH version)  THE CONTRACT. INTEGRATOR-owned: agents read,
// never edit (ask the integrator via SendMessage).
// Reference: out/_ref/rec1205b/key8.jpg + sheet01.jpg (neuronvisuals 15 s, 68.5K likes): ONE continuous side-view stage on
// black, a thick dark wooden slab, a pyramid of money bags, the ground stepping DOWN to the right, Death waiting below.
// Ours: Dad (white, round head, channel look) stacks bags while his daughter (red dress, red ball) asks him to play; she grows
// up each time he walks past her and leaves down the steps; at 80 he turns with her ball and finds Death where she left.
//
// LOOK: 2D figures in a 2.5D/"3D" set: the slab and the steps have a lit TOP FACE in perspective (planks receding to a
// vanishing point at the camera centre) + a dark FRONT FACE (wood grain, bevel highlight), a top spotlight cone on the work
// area, dust in the light, parallax backdrop. Colour = meaning: red = TIME (her dress, the ball, the sand in Death's
// hourglass), gold = the money "win" (rim on the pile at 300-330 only). Everything else B&W/grey.
//
// COORDINATES: WORLD px (x right, y down). One camera: screen = k*(world - c) + [540, 960]. Opening shot c = [500, 1040], k = 1.15. Use w2s(t, x, y) for screen positions (HUD).
import { clamp, ease, lerp } from "../../kit/core";

export const FPS = 30;
export const FILM = 600; // 20.0 s; 599 loops into 0
export const W = 1080, HGT = 1920;

// ---------------------------------------------------------------- palette
export const BG = "#050506", INK = "#0b0c10", WHITE = "#f2efe9", GREY = "#8a8f98", GREY_DK = "#5f646c";
export const RED = "#e0262b", RED_DK = "#a8161b", GOLD = "#ffcf5a", WOOD_TOP = "#4a4642", WOOD_FRONT = "#26241f";
export const DRESS = RED;

// ---------------------------------------------------------------- the stage (world px)
/** feet lines (the figure's ground y) for each level; the level's top face spans y-53 (back edge) .. y+27 (front edge) */
export const LEVELS = [
  { x0: -600, x1: 900, y: 1158 },   // the upper slab (pile, Dad's work, the girl)
  { x0: 900, x1: 1070, y: 1288 },   // step 1
  { x0: 1070, x1: 1240, y: 1418 },  // step 2
  { x0: 1240, x1: 2600, y: 1548 },  // the bottom floor (Death)
];
export const EDGE_X = 900; // the upper slab ends here; steps go down to the right
export const FACE_BACK = 53, FACE_FRONT = 27; // top face extent above / below the feet line
export const groundY = (x: number) => { for (const L of LEVELS) if (x < L.x1) return L.y; return LEVELS[LEVELS.length - 1].y; };
export const GIRL_DY = -24;       // the girl walks a little further back on the top face (Dad passes IN FRONT of her)
export const FIG_S = 0.78;        // adult figure scale (~300 px standing)

// ---------------------------------------------------------------- the money
export const PILE = { cx: 262, baseY: 1158, bagW: 72, rowH: 64, rows: 7 }; // pyramid 7,6,5,4,3,2,1 = 28 bags
/** slot i (0 = bottom-left ... 27 = the top bag): bag bottom-centre in world px */
export const PILE_SLOTS: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let r = 0; r < PILE.rows; r++) {
    const n = PILE.rows - r;
    for (let k = 0; k < n; k++) out.push([PILE.cx + (k - (n - 1) / 2) * PILE.bagW, PILE.baseY - r * PILE.rowH]);
  }
  return out;
})();
export const PILE_START = 17; // slots 0..16 are already on the pile at frame 0
/** every throw: the bag LANDS in slot PILE_START+i at THROW_LAND[i] (Dad releases ~10 f before; the world draws a landed bag
 *  with a small settle bounce for 6 f). PICKS[i] = the frame Dad's hands close on the supply bag for that throw. */
export const THROW_LAND = [10, 52, 92, 150, 196, 225, 235, 245, 255, 265, 300];
export const PICKS = [-16, 26, 66, 124, 170, 218, 228, 238, 248, 258, 270];
/** the SUPPLY spot: a bag always sits here; after each pick a new bag drops in from above into the light at PICKS[i]+8
 *  (lands 8 f later, thud). The bag that drops after the last pick (lands ~286) stays there until Dad grabs it at GRAB. */
export const SUPPLY = { x: 770, y: 1158 };
export const THROW_SPOT = 560;    // Dad's hip x when he heaves onto the pile (facing LEFT)
export const MONTAGE = [212, 270] as const; // time-lapse: 5 fast throws, Dad ages 50 -> 76, ghost trails, the ball stays still
export const GOLD_RIM = [300, 335] as const;

// ---------------------------------------------------------------- Dad (AGE under his feet) + the girl
const lin = (k: [number, number][], t: number) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [a, va] = k[i - 1], [b, vb] = k[i]; return va + (vb - va) * (t - a) / (b - a); }
  return k[k.length - 1][1];
};
export const AGE_KEYS: [number, number][] = [[0, 35], [74, 35], [80, 42], [134, 42], [140, 50], [212, 50], [270, 76], [292, 80], [600, 80]];
export const ageAt = (t: number) => (t >= 578 ? 35 : Math.round(lin(AGE_KEYS, t)));
/** 0 (35) .. 1 (80): how old Dad's body is (bend, slowness) */
export const oldAt = (t: number) => (t >= 578 ? 0 : clamp((lin(AGE_KEYS, t) - 35) / 45));
/** the girl grows in two jumps, each HIDDEN behind Dad + his carried bag as he walks LEFT past her at x ~ GIRL_X */
export const GROW = [77, 137] as const;
export const GIRL_X = 660;
export type GirlAge = 5 | 12 | 17;
export const girlAge = (t: number): GirlAge => (t >= 578 || t < GROW[0] ? 5 : t < GROW[1] ? 12 : 17);
/** her body scale relative to FIG_S (kid proportions: bigger head, see figs.tsx `kid`) */
export const GIRL_K: Record<GirlAge, number> = { 5: 0.52, 12: 0.74, 17: 0.9 };
export const GIRL_EXIT = [185, 222] as const; // the teen walks right, down step 1, out of frame (x > 1090) by 222

// ---------------------------------------------------------------- beats (frames)
export const B = {
  ask: [0, 75] as const,          // AGE 35 / girl 5: runs in with the ball, holds it up; he waves her off without looking
  roll: [80, 132] as const,       // AGE 42 / girl 12: she rolls the ball to his foot (~98), he steps OVER it (~108), she picks it up (~120-130)
  leave: [140, 222] as const,     // AGE 50 / girl 17: sets the ball down at BALL_REST (~170), looks at him (~175-185), leaves down the steps
  montage: MONTAGE,               // AGE 50 -> 76: alone, time-lapse
  last: [270, 300] as const,      // AGE 80: the last, slow, high throw onto the top slot
  win: [300, 336] as const,       // gold rim; he straightens, hand on his lower back, wipes his forehead
  pickBall: [322, 340] as const,  // bends (old) and picks up the ball at BALL_REST
  toEdge: [342, 378] as const,    // turns right, walks to the edge with the ball (camera pans)
  SEE: 380,                       // sees Death: freezes (startle, small step back)
  DROP_BALL: 386,                 // the ball slips from his hand, bounces down the steps to Death's feet (lands ~426)
  grab: [396, 412] as const,      // turns back, grabs the supply bag at SUPPLY
  down: [412, 444] as const,      // hurries down the 3 levels to OFFER_X
  offer: [444, 500] as const,     // holds the bag out with both shaking arms toward Death
  NO: 464,                        // Death raises one palm: no (held to ~505)
  LAST_GRAIN: 486,                // the last red grain falls in Death's hourglass
  SLIP: 500,                      // the bag slides out of his arms (thud ~506)
  sit: [506, 540] as const,       // sinks to his knees, then sits hugging his knees, head down
  DIP: [566, 578] as const,       // dip to black
  LOOPIN: [578, 600] as const,    // fade in on the opening state (AGE 35, girl 5): t in [578,600) == t-600 of the cycle before frame 0
};
export const BALL_REST: [number, number] = [640, 1176]; // on the FRONT of the top face (drawn in front of Dad's path)
export const BALL_R = 21;
export const OFFER_X = 1420;  // Dad's hip x while offering (facing right)
/** v2.1 (user 2026-12-05): at the end the little girl (AGE 5, red dress) appears BEHIND Death (to his right), lying curled on the
 *  floor, both hands over her head, crying; revealed as the camera pulls back. Fades in over CRY[0]..CRY[0]+20, held to the dip. */
export const CRY = [350, 578] as const; // v2.2 (user): she is already there behind Death when the pan reveals him; Dad runs down with the bag to buy her back
export const CRY_X = 1765; // her hip x on the bottom floor
export const DEATH = { x: 1660, y: 1548 }; // (moved from 1600 on integration: Dad's bag no longer pushes into the robe) // Death stands here the whole film (only seen after the pan), facing LEFT
/** sand left in the top bulb of Death's hourglass (1 = full) */
export const SAND_KEYS: [number, number][] = [[0, 0.1], [380, 0.06], [486, 0], [600, 0]];
export const sandAt = (t: number) => lin(SAND_KEYS, t);

// ---------------------------------------------------------------- words
export type Who = "dad" | "girl";
export type Line = { who: Who; from: number; to: number; text: string };
export const LINES: Line[] = [
  { who: "girl", from: 14, to: 48, text: "PLAY WITH ME?" },
  { who: "dad", from: 44, to: 72, text: "LATER." },
  { who: "dad", from: 104, to: 130, text: "LATER." },
  { who: "dad", from: 322, to: 358, text: "NOW I HAVE TIME." },
  { who: "dad", from: 446, to: 486, text: "ONE MORE YEAR?" },
];
/** the sentence on top (screen y ~300-430, inside the phone safe area), builds and holds until the dip */
export const TOPLINE: { at: number; line: 0 | 1; text: string; accent?: string }[] = [
  { at: 30, line: 0, text: "MONEY COMES BACK." },
  { at: 470, line: 1, text: "TIME DOESN'T.", accent: "TIME" },
];
export const DROP = 380; // music: the reveal (music cuts at SEE, one low note at NO, back in at LOOPIN)

// ---------------------------------------------------------------- camera
export type Cam = { cx: number; cy: number; k: number };
const OPEN: Cam = { cx: 480, cy: 1040, k: 1.15 }; // the opening shot: a little closer than world==screen so the figures read on a phone
const CAM_KEYS: [number, Cam][] = [
  [0, OPEN],
  [350, OPEN],
  [396, { cx: 1320, cy: 1250, k: 0.85 }],  // one pan right + down, slightly wider: Dad at the edge, Death, and the child crying behind Death
  [412, { cx: 1320, cy: 1250, k: 0.85 }],
  [446, { cx: 1400, cy: 1260, k: 0.95 }],  // a slow follow as he goes down the steps (all three stay in frame)
  [500, { cx: 1400, cy: 1260, k: 0.95 }],
  [536, { cx: 950, cy: 1150, k: 0.55 }],  // pull back: the huge pile far above, Dad small at the bottom, Death beside him
  [544, { cx: 950, cy: 1150, k: 0.55 }],
  [572, { cx: 1660, cy: 1360, k: 1.15 }],  // v2.1: slow push in on Dad, Death and the little girl crying behind him
  [577, { cx: 1660, cy: 1360, k: 1.15 }],
  [578, OPEN],                           // (under the black dip) snap back to the opening shot
  [600, OPEN],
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
/** SVG transform string for the world group */
export const camTransform = (t: number) => { const c = cam(t); return `translate(540 960) scale(${c.k.toFixed(4)}) translate(${(-c.cx).toFixed(2)} ${(-c.cy).toFixed(2)})`; };
/** dip to black (0..1) */
export const dipAt = (t: number) => (t < B.DIP[0] ? 0 : t < B.DIP[0] + 12 ? (t - B.DIP[0]) / 12 : t < B.LOOPIN[0] ? 1 : t < B.LOOPIN[0] + 14 ? 1 - (t - B.LOOPIN[0]) / 14 : 0);
export const u = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
