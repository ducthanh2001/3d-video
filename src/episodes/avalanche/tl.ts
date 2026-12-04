// WHO SURVIVES TO THE TOP?  Shared CONTRACT v8 (world / snowfx / cast-top / cast-bottom / hud / audio + integrator).
// The user's v8 notes (on the v7 render):
//   - the slope must be LONGER and the five must start FAR from the snowball; the snowball must visibly ROLL (it looked almost still);
//   - the climbers far apart (never stacked), each gets ONE held camera focus where they ACT + SAY their meaning;
//   - when the camera tilts down at the start, show EVERY climber's name;
//   - FEAR clings to a SMALL TREE growing out of the face and keeps screaming at everyone to turn back;
//   - order of focus (bottom -> up): FEAR ("TURN BACK!") -> DISCIPLINE (wears a harness, tells everyone to clip in) -> OVERTHINKING (looks
//     down: "WHAT IF WE FALL? WHAT IF WE NEVER MAKE IT?") -> MOTIVATION ("NO PROBLEM! I'LL MAKE IT TO THE TOP!") -> TALENT (turns down to
//     everyone: "I'VE CLIMBED THIS 100 TIMES. FOLLOW ME!", climbs fast a stretch, then the snowball/rock smashes into him);
//   - the climbing pair must never overlap; the goal at the top is a gold SUCCESS TROPHY (not a flag) that the two lift together.
// GEOMETRY v8: the climb route = the long FACE; its top is a flat SUMMIT SHELF (the goal, trophy) under a tall ICE CLIFF ("serac") whose
// top cornice breaks at frame 0. The ball rolls down the serac, across the shelf, over its lip and down the face to TALENT.
// 1215 f @30 fps (40.5 s). Music: FUNK UNIVERSO from 0:00 -> drop at 600 (20 s). Near-silence 575-600.

// ---------------------------------------------------------------- film
export const FILM = 1215;
export const DROP = 600;
export const SILENCE: [number, number] = [575, 600];
export const LOOP_AT = 1200;
export const loopT = (t: number) => (t >= LOOP_AT ? t - FILM : t);

// ---------------------------------------------------------------- geometry: one PATH s along the surface (serac -> shelf -> face)
export const SUMMIT: [number, number] = [1300, 400];      // top of the serac (the cornice is here)
export const ANGLE = 55;
const A = (ANGLE * Math.PI) / 180;
export const DOWN: [number, number] = [-Math.cos(A), Math.sin(A)];  // down the 55 deg slopes
export const OUT: [number, number] = [-Math.sin(A), -Math.cos(A)];  // out of the 55 deg slopes (into the air)
export const S1 = 1800;                                    // end of the serac / start of the shelf
export const SW = 400;                                     // shelf width (flat, going LEFT)
export const SHELF_S: [number, number] = [S1, S1 + SW];    // path s range of the flat summit shelf (the GOAL)
const P1: [number, number] = [SUMMIT[0] + DOWN[0] * S1, SUMMIT[1] + DOWN[1] * S1];   // shelf's right end (foot of the serac) ~(268, 1875)
const P2: [number, number] = [P1[0] - SW, P1[1]];                                     // shelf's LEFT end = the LIP of the face ~(-132, 1875)
export const SHELF_Y = P1[1];
export const LIP: [number, number] = P2;                   // the top lip the climbers pull over
/** point on the surface at path distance s */
export const surf = (s: number): [number, number] => {
  if (s <= S1) return [SUMMIT[0] + DOWN[0] * s, SUMMIT[1] + DOWN[1] * s];
  if (s <= S1 + SW) return [P1[0] - (s - S1), P1[1]];
  const d = s - S1 - SW; return [P2[0] + DOWN[0] * d, P2[1] + DOWN[1] * d];
};
/** surface normal (into the air) at s: OUT on both slopes, straight up on the shelf */
export const outAt = (s: number): [number, number] => (s > S1 && s <= S1 + SW ? [0, -1] : OUT);
/** path s of the surface point under world x */
export const sAtX = (x: number) => {
  if (x >= P1[0]) return (SUMMIT[0] - x) / -DOWN[0];
  if (x >= P2[0]) return S1 + (P1[0] - x);
  return S1 + SW + (P2[0] - x) / -DOWN[0];
};
export const SLOPE_LEN = 5000;                             // the face continues below FEAR into a valley
const TAN = Math.tan(A);
export const groundY = (x: number) => {
  if (x >= SUMMIT[0]) return SUMMIT[1];
  if (x >= P1[0]) return SUMMIT[1] + (SUMMIT[0] - x) * TAN;
  if (x >= P2[0]) return SHELF_Y;
  return SHELF_Y + (P2[0] - x) * TAN;
};
/** the gold SUCCESS trophy stands on the shelf (world draws it until the pair lifts it 1095-1130; then the CAST draws it in their hands) */
export const TROPHY: [number, number] = [P2[0] + 230, SHELF_Y];

// ---------------------------------------------------------------- the five climbers on the FACE (path s), far apart (400 px = ~1 body height vertically)
export type Who = "talent" | "overthinking" | "motivation" | "discipline" | "fear";
export const ORDER: Who[] = ["talent", "motivation", "overthinking", "discipline", "fear"]; // top -> bottom
export const LABEL: Record<Who, string> = { talent: "TALENT", overthinking: "OVERTHINKING", motivation: "MOTIVATION", discipline: "DISCIPLINE", fear: "FEAR" };
export const TAG_COL: Record<Who, string> = { talent: "#59f0b0", overthinking: "#b9a3e0", motivation: "#ff9f3a", discipline: "#ffd36a", fear: "#8fb4ff" };
export const SPOT: Record<Who, number> = { talent: 2900, motivation: 3300, overthinking: 3700, discipline: 4100, fear: 4500 };
/** OVERTHINKING stands on a small ledge (he looks DOWN from it) */
export const LEDGES: { who: Who; x0: number; x1: number; y: number }[] = (() => {
  const mk = (who: Who, s: number, w0: number, w1: number) => { const p = surf(s); return { who, x0: p[0] - w0, x1: p[0] + w1, y: p[1] }; };
  return [mk("overthinking", SPOT.overthinking, 70, 60)];
})();
export const FORK_S = -1; // (v8: no fork)
/** FEAR clings to a SMALL TREE growing out of the face at FEAR_TREE_S (a young pine / bent sapling, trunk ~1 body tall) */
export const FEAR_TREE_S = 4480;
export const FEAR_ROCK_S = -1; // (v8: no rock)
/** DISCIPLINE's anchor bolts along his whole route from his spot up to the lip */
export const ANCHORS_S: number[] = Array.from({ length: 18 }, (_, i) => 4180 - i * 110).filter((s) => s > S1 + SW + 20);

// ---------------------------------------------------------------- keys helpers
type K = [number, number][];
export const lin = (k: K, t: number) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [a, va] = k[i - 1], [b, vb] = k[i]; const u = (t - a) / (b - a); return va + (vb - va) * (u * u * (3 - 2 * u)); }
  return k[k.length - 1][1];
};
export const linL = (k: K, t: number) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [a, va] = k[i - 1], [b, vb] = k[i]; return va + ((vb - va) * (t - a)) / (b - a); } return k[k.length - 1][1]; };

// ---------------------------------------------------------------- the CLIMB after the smash (CONTINUOUS), hip path positions
/** DISCIPLINE: steady; overtakes MOTIVATION; slips at his hit (738-744); waits + hauls MOTIVATION 880-915; reaches the lip at 1050; onto the shelf */
// v8b: no overlap ever: before 848 DISCIPLINE is >= 260 px of path BELOW MOTIVATION; MOTIVATION's hit makes him FALL past him (848-856,
// swung out from the face) and catch a hold 340 px below; after the haul MOTIVATION stays >= 270 px below to the lip.
export const climbS = (t: number) => linL([[0, 4100], [690, 4060], [738, 3800], [744, 3820], [846, 3260], [900, 3255], [1055, 2215], [1075, 2150]], loopT(t));
/** MOTIVATION: rushes a bit in his beat, slows (burns out), hit at 850 -> slips and hangs, hauled 885-915, then climbs 250 px behind DISCIPLINE */
export const climbM = (t: number) => linL([[0, 3300], [405, 3300], [450, 3230], [690, 3230], [770, 3120], [846, 3000], [848, 3000], [856, 3600], [882, 3600], [900, 3525], [1100, 2215], [1112, 2150]], loopT(t));
/** CLIPS counter: 46, 47 at his beat (240), then one per anchor DISCIPLINE passes while climbing */
export const clipsAt = (t: number) => {
  const tt = loopT(t);
  if (tt < 240) return 46;
  if (tt < 690) return 47;
  const s = climbS(tt);
  return 47 + ANCHORS_S.filter((a) => a >= s - 10 && a < 4060).length;
};
export const CLIPS: [number, number][] = [[0, 46], [240, 47]]; // (legacy)

// ---------------------------------------------------------------- the SNOWBALL: breaks off at 0, ROLLS visibly (~4 px/frame) down the serac, across the shelf, over the lip, down the face
export const sBall = (t: number) => linL([[0, -30], [15, 40], [110, 420], [200, 820], [300, 1260], [400, 1700], [470, 2000], [530, 2280], [575, 2420], [600, 2500], [602, 2506]], loopT(t));
export const rBall = (t: number) => linL([[0, 0], [15, 28], [110, 70], [200, 110], [300, 160], [400, 210], [470, 245], [530, 275], [600, 300]], loopT(t));
export const BOUNCE: [number, number, Who][] = [];
/** TALENT climbs fast up a stretch 545-600 (2900 -> 2850) and the ball smashes into him at 600, then SHATTERS into rock-hard chunks */
export const SMASH = 600;
export const HITS: [number, Who, "body" | "arm" | "head" | "tree"][] = [
  [628, "overthinking", "body"], // knocked off his ledge, still asking "what if"
  [665, "fear", "tree"],         // chunks hammer around his tree; he clings and keeps screaming (alive, never climbs)
  [740, "discipline", "arm"],    // DISCIPLINE's arm hit: slip (climbS dips 738-744), light blood on the forearm
  [848, "motivation", "head"],   // MOTIVATION's head grazed: light blood on the forehead, slips and hangs: "I CAN'T..."
];
/** chunk stream: big 600-700, medium 700-850, small 850-1020, none after 1020 */
export const SLAB_CRACK: [number, number] = [-9, -9];
export const frontS = (_t: number) => -1;
export const frontH = (_t: number) => 0;
export const SETTLE: [number, number] = [-9, -9];

// ---------------------------------------------------------------- beats (frames)
export const B = {
  crack: [0, 15] as const,                 // CLOSE on the cornice on top of the serac: "CRACK!", it breaks, the ball starts rolling
  reveal: [15, 110] as const,              // the camera tilts DOWN the whole long mountain (serac, shelf + trophy, the face) to the bottom: every climber's NAME pops as the camera passes them
  fear: [110, 195] as const,               // CLOSE on FEAR clinging to his little tree: screaming up at everyone to turn back
  discipline: [195, 280] as const,         // CLOSE on DISCIPLINE: buckles his harness, "CLICK" clips the rope (240), turns up and tells everyone to clip in
  ball1: [280, 300] as const,              // cut UP: the ball rolling, bigger
  overthinking: [300, 385] as const,       // CLOSE: on his ledge, looks DOWN, recoils, hand on head, looks up: "WHAT IF WE FALL? WHAT IF WE NEVER MAKE IT?"
  motivation: [385, 460] as const,         // CLOSE: pumped, fist up, rushes up a stretch: "NO PROBLEM! I'LL MAKE IT TO THE TOP!"
  ball2: [460, 480] as const,              // cut UP: the ball rolling over the shelf lip, huge
  talent: [480, 575] as const,             // CLOSE: turns DOWN to everyone, thumb up: "I'VE CLIMBED THIS 100 TIMES. FOLLOW ME!" (488-548), then climbs FAST up a stretch 545-600
  tension: [575, 600] as const,            // silence: WIDE-ish: TALENT climbing fast, the giant ball rolling down right at him (he doesn't see it)
  smash: 600,                              // DROP: the ball smashes into TALENT (he's thrown off, falls away) and shatters into chunks
  chunks: [600, 690] as const,             // follow the chunks down: OVERTHINKING knocked off (628); DISCIPLINE clipped in, holds (645); FEAR at his tree screaming (650-688)
  climb: [690, 1050] as const,             // CONTINUOUS: DISCIPLINE climbs steadily, overtakes MOTIVATION (who slowed), both through shrinking chunks; dawn rising = time passing
  handCloseUp: [760, 800] as const,        // ZOOM on DISCIPLINE's bleeding hand gripping the rock: "KEEP GOING."
  cant: [852, 882] as const,               // MOTIVATION (bleeding forehead) slipped, hangs by one hand: "I CAN'T..."
  oneMore: [885, 915] as const,            // DISCIPLINE (above him) reaches down, grabs his hand, hauls him up: "ONE MORE."
  summit: [1055, 1120] as const,           // over the LIP onto the shelf (1055-1075 DISCIPLINE, 1100-1112 MOTIVATION), walk to the trophy
  trophy: [1108, 1136] as const,           // they LIFT the SUCCESS trophy together, gold dawn light
  dawn: [900, 1080] as const,
  caption1: [1132, 1158] as const,         // typed: TALENT STARTED FAST.
  caption2: [1160, 1186] as const,         // typed: DISCIPLINE FINISHED.
  whichOne: 1190,
};
export const TITLE_1 = ["WHO SURVIVES TO THE ", "TOP", "?"] as const;
export const TITLE_2 = ["WHICH ONE ARE ", "YOU", "?"] as const;
export const CAPTION_1 = "TALENT STARTED FAST.";
export const CAPTION_2 = "DISCIPLINE FINISHED.";
export const LINES: { who: Who; a: number; b: number; text: string; red: string }[] = [
  { who: "fear", a: 116, b: 192, text: "TURN BACK! WE'RE ALL GONNA DIE!", red: "DIE" },
  { who: "discipline", a: 222, b: 278, text: "CLIP IN. PUT YOUR HARNESS ON.", red: "HARNESS" },
  { who: "overthinking", a: 306, b: 382, text: "WHAT IF WE FALL? WHAT IF WE NEVER MAKE IT?", red: "FALL" },
  { who: "motivation", a: 391, b: 458, text: "NO PROBLEM! I'LL MAKE IT TO THE TOP!", red: "TOP" },
  { who: "talent", a: 488, b: 548, text: "I'VE CLIMBED THIS 100 TIMES. FOLLOW ME!", red: "FOLLOW" },
  { who: "fear", a: 650, b: 688, text: "I TOLD YOU! GO BACK!", red: "BACK" },
  { who: "discipline", a: 766, b: 800, text: "KEEP GOING.", red: "GOING" },
  { who: "motivation", a: 852, b: 882, text: "I CAN'T...", red: "CAN'T" },
  { who: "discipline", a: 885, b: 915, text: "ONE MORE.", red: "MORE" },
];

// ---------------------------------------------------------------- colours / fonts / helpers
export const RED = "#ff3b30", GOLD = "#ffcf5a", WHITE = "#f4f1ea", INK = "#0d0d10", SNOW = "#9fb0c8", SNOW_DK = "#5f7088", ROCK = "#2c2a30", ROPE = "#e0503c", BLOOD = "#c4161c";
export const DRESS = "#e0262b";
export const SANS = '"Segoe UI", Arial, sans-serif';
export const MONO = '"Courier New", Consolas, monospace';
export const sm = (a: number, b: number, t: number) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
