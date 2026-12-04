// WHO FALLS FIRST?  Shared CONTRACT v4 (world / rope / cast-left / cast-right / hud / audio + integrator).
// v4 = the user's review of the v2 render: it was too fast and cluttered, tags overlapped, the frame-0 slip was confusing, the effort was not
// readable, the camera too tight everywhere. v4 rules:
//   - SLOWER: 35 s, one character's beat at a time (4-5 s each), only ONE speech bubble on screen at a time.
//   - CAMERA (cam.ts): a WIDE static master shot (both pillars at the top, the spikes visible at the bottom), and a CLOSE-UP on the one
//     character whose beat it is; the camera FOLLOWS a falling character down; the drop pulls back out to the wide.
//   - NAME TAGS sit on the rock face just BELOW each character's feet (two staggered rows), never above the heads.
//   - No frame-0 slip: frame 0 = everyone already pulling, the rope taut, the flag jerking, the title.
//   - Cast changes: DISTRACTION -> UNFOCUSED (chases a glowing FIREFLY, no phone). PROCRASTINATION -> EXCUSES (one hand on the rope, the
//     other pointing / wiping / complaining). OVERTHINKING moved to the FRONT of the right team (by the edge) with his own close-up beat.
//   - EFFORT must be visible on DISCIPLINE (and OBSESSION): body near horizontal, heels ploughing grooves, dust, trembling, sweat, red
//     scrapes on palms and heels, red smears on the rope (light, not gory).
//   - Ending caption: "MOTIVATION COMES BACK" / "TO THOSE WHO NEVER LET GO." then the title flips to "WHICH ONE ARE YOU?".
// v5 (user review of v4): TALENT replaces OBSESSION (very strong at first, then cocky, underestimates the left team); rock CRACKS under
// bracing heels; the final pull after MOTIVATION's grab is a TENSE back-and-forth struggle (~2 s), not instant.
// 1080 f @30 fps (36 s). Music (FUNK UNIVERSO, its drop at song 0:20): the user starts it at video 0:07 -> DROP at 810 (27 s).
// Near-silence 720-810. Frame 1049 loops to 0.

// ---------------------------------------------------------------- film
export const FILM = 1080;
export const DROP = 810;
export const SILENCE: [number, number] = [720, 810];
/** from this frame everything replays its pre-roll (t - FILM): 1049 -> 0 is seamless */
export const LOOP_AT = 1050;
export const loopT = (t: number) => (t >= LOOP_AT ? t - FILM : t);

// ---------------------------------------------------------------- WORLD coords (x right, y DOWN). Same set as before.
export const TOP_Y = 1000;
export const LEFT_EDGE = 560, RIGHT_EDGE = 1040;
export const SPIKES_Y = 2560;
export const FLOOR_BOTTOM = 2700;
export const groundY = (x: number) => (x <= LEFT_EDGE || x >= RIGHT_EDGE ? TOP_Y : FLOOR_BOTTOM);
/** the lip of rock at the left edge that BREAKS under DISCIPLINE at LIP.break */
export const LIP = { x0: 505, x1: LEFT_EDGE + 14, break: 680 };
export const SIT_ROCK = { x: 92, top: 948 };
export const ROPE_Y = 868;

export type Who = "unfocused" | "discipline" | "motivation" | "overthinking" | "talent" | "excuses";
export type Team = "left" | "right";
export const TEAM: Record<Who, Team> = { unfocused: "left", discipline: "left", motivation: "left", overthinking: "right", talent: "right", excuses: "right" };
export const LABEL: Record<Who, string> = { unfocused: "UNFOCUSED", discipline: "DISCIPLINE", motivation: "MOTIVATION", overthinking: "OVERTHINKING", talent: "TALENT", excuses: "EXCUSES" };
export const TAG_COL: Record<Who, string> = { unfocused: "#7fe3ff", discipline: "#ffd36a", motivation: "#ff9f3a", overthinking: "#b9a3e0", talent: "#59f0b0", excuses: "#c9c2b4" };
/** start root x (frame 0 and the loop). LEFT faces +x and pulls toward -x; RIGHT faces -x (flip) and pulls toward +x. */
export const HOME_X: Record<Who, number> = { unfocused: 472, discipline: 340, motivation: 210, overthinking: 1160, talent: 1300, excuses: 1440 };
/** the order along the rope: left back -> left front -> chasm -> right front -> right back */
export const ROPE_ORDER: Who[] = ["motivation", "discipline", "unfocused", "overthinking", "talent", "excuses"];

// ---------------------------------------------------------------- the tug (+ = the RIGHT team is winning; the flag sits at 800 + ropeShift)
type K = [number, number][];
export const lin = (k: K, t: number) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [a, va] = k[i - 1], [b, vb] = k[i]; const u = (t - a) / (b - a); return va + (vb - va) * (u * u * (3 - 2 * u)); }
  return k[k.length - 1][1];
};
const SHIFT: K = [
  [-40, 30], [0, 32], [30, 40], [60, 46], [90, 48], // TALENT alone drags the left team at the start ("TOO EASY.")
  [180, -30],                      // MOTIVATION's burst wins it back
  [240, 10],                       // he quits: the right takes it back
  [300, -6],                       // EXCUSES complains (one hand off); TALENT already lazy, one-handed
  [375, -20],                      // OVERTHINKING stops to plan
  [470, -4],                       // UNFOCUSED half-pulling while watching the firefly
  [525, 30],                       // UNFOCUSED gone: DISCIPLINE alone is dragged
  [630, 50],                       // slowly (TALENT is pulling one-handed, bored)
  [668, 86],                       // TALENT's show-off one-handed yank "WATCH THIS." (665)
  [692, 100],                      // the lip breaks (680), DISCIPLINE goes over and hangs
  [810, 112],                      // the free tail slides toward the edge (silence)
  [818, 104],                      // DROP: MOTIVATION grabs
  [832, 126],                      // STRUGGLE 1: TALENT ("WHAT?!") grabs with both hands and heaves: the left slides, DISCIPLINE slips down
  [846, 100],                      // STRUGGLE 2: MOTIVATION + DISCIPLINE heave back (rock cracks under MOTIVATION's heels)
  [856, 114],                      // STRUGGLE 3: TALENT heaves again
  [872, 60], [890, 0], [908, -50], [925, -70], // the left wins: OVERTHINKING, EXCUSES dragged off; TALENT dragged to the edge
  [1045, -70], [1075, 30], [1080, 32],
];
export const ropeShift = (t: number) => lin(SHIFT, loopT(t));
export const FLAG_X = (t: number) => 800 + ropeShift(t);

// ---------------------------------------------------------------- beats (frames). The camera (cam.ts) focuses on each beat's character.
export const B = {
  intro: [0, 50] as const,                 // WIDE: everyone pulling; the right team (TALENT) is winning; tags pop under the feet (10-50)
  tooEasy: [55, 92] as const,              // TALENT close-up: pulls alone, strong, relaxed: "TOO EASY."
  // MOTIVATION (close-up 95-235)
  letsGo: [100, 140] as const,
  boring: [160, 200] as const,             // lets go at 185
  sitDown: [188, 236] as const,            // sits on SIT_ROCK by 236 until 790
  // EXCUSES (close-up 218-300)
  ropeWet: [222, 262] as const,
  shoesBad: [264, 300] as const,
  // OVERTHINKING (close-up 300-372)
  letMePlan: [305, 350] as const,
  sketch: [320, 372] as const,
  // TALENT is COCKY from ~200: pulls with one hand, the other on his hip / inspecting his nails / a yawn, glancing at the left team
  // UNFOCUSED (close-up 375-478, follow the fall 480-525)
  firefly: 380,
  whatsThat: [395, 440] as const,
  letGo: 445,
  stepOff: 480,
  // DISCIPLINE (close-up 528-628): VISIBLE EFFORT; the rock CRACKS under his heels as he braces (cracks grow 540-680)
  oneMoreStep: [545, 595] as const,
  // TALENT show-off (close-up 630-672)
  watchThis: [632, 668] as const,          // "WATCH THIS." one-handed, smirking; a mighty one-handed yank at 665
  // the lip (close on DISCIPLINE's feet 672-700)
  lipCrack: [668, 680] as const,
  disciplineFall: [680, 692] as const,     // goes over, hangs from 692
  tailSlide: [692, 810] as const,
  motivationLooks: [740, 795] as const,
  climb: [722, 810] as const,              // "ONE MORE." (735-780)
  talentGloat: [720, 805] as const,        // TALENT relaxes, one hand, turns half away, laughs (body only)
  // DROP + STRUGGLE
  stomp: 810,                              // MOTIVATION stamps on the rope (~x 405), grabs 814
  what: [816, 846] as const,               // TALENT, caught off guard: "WHAT?!"; grabs with both hands at 820
  struggle: [816, 872] as const,           // back and forth (SHIFT 818-872): heaves 826-832 (right), 836-846 (left), 848-856 (right), 858-872 (left wins)
  disciplineSlip: [826, 834] as const,     // hanging DISCIPLINE slips down ~30 px when the right heaves, then braces his feet on the wall and pulls too (836+)
  overthinkingFall: [866, 884] as const,   // dragged forward still writing, off the edge ~878
  excusesFall: [872, 904] as const,        // dragged from the back, "IT'S NOT MY FAULT!", off the edge ~898
  talentEdge: [880, 908] as const,         // TALENT dragged to the very edge, heels ploughing + cracking, lets go at 905 on the lip, falls to his knees
  talentKneel: [908, 1050] as const,       // kneels at the edge in disbelief
  pulledUp: [862, 905] as const,           // MOTIVATION hauls DISCIPLINE up; both stand in the dawn by 912
  dawn: [872, 912] as const,
  caption1: [925, 955] as const,
  caption2: [960, 995] as const,
  whichOne: 1005,
  loopRope: [1050, 1080] as const,
};
export const TITLE_1 = ["WHO ", "FALLS", " FIRST?"] as const;
export const TITLE_2 = ["WHICH ONE ARE ", "YOU", "?"] as const;
export const CAPTION_1 = "MOTIVATION COMES BACK";
export const CAPTION_2 = "TO THOSE WHO NEVER LET GO.";
/** every speech line (ONE bubble on screen at a time) */
export const LINES: { who: Who; a: number; b: number; text: string; red: string }[] = [
  { who: "talent", a: 55, b: 92, text: "TOO EASY.", red: "EASY" },
  { who: "motivation", a: 100, b: 140, text: "LET'S GO!", red: "GO" },
  { who: "motivation", a: 160, b: 200, text: "...THIS IS BORING.", red: "BORING" },
  { who: "excuses", a: 222, b: 262, text: "THE ROPE IS WET!", red: "WET" },
  { who: "excuses", a: 264, b: 300, text: "MY SHOES ARE BAD!", red: "BAD" },
  { who: "overthinking", a: 305, b: 350, text: "WAIT. LET ME PLAN.", red: "PLAN" },
  { who: "unfocused", a: 395, b: 440, text: "OOH, WHAT'S THAT?", red: "THAT" },
  { who: "discipline", a: 545, b: 595, text: "ONE MORE STEP.", red: "STEP" },
  { who: "talent", a: 632, b: 668, text: "WATCH THIS.", red: "THIS" },
  { who: "discipline", a: 735, b: 780, text: "ONE MORE.", red: "MORE" },
  { who: "talent", a: 816, b: 846, text: "WHAT?!", red: "WHAT" },
  { who: "excuses", a: 872, b: 904, text: "IT'S NOT MY FAULT!", red: "FAULT" },
];

// ---------------------------------------------------------------- colours / fonts / helpers
export const RED = "#ff3b30", GOLD = "#ffcf5a", WHITE = "#f4f1ea", INK = "#0d0d10", ROCK = "#2a2622", FIREFLY = "#d8ff6a", BLOOD = "#c4161c";
export const PHONE = FIREFLY; // (legacy name)
export const DRESS = "#e0262b"; // (unused; kept for figs.tsx)
export const SANS = '"Segoe UI", Arial, sans-serif';
export const MONO = '"Courier New", Consolas, monospace';
export const sm = (a: number, b: number, t: number) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
