// PANIC vs EGO vs OVERTHINKING vs DISCIPLINE: WHO GETS OUT OF THE QUICKSAND?  (SCRIPT-quicksand.md v3)  THE CONTRACT.
// INTEGRATOR-owned: agents read, never edit (ask the integrator).
// Competitor grammar = Varkyn ("Who Escapes Prison?" 6.8M, out/_ref/varky): 4 STACKED horizontal lanes visible the whole film,
// one NEON colour per trait, small trait name top-left of each lane, the question on top (white + orange), danger running at
// frame 0, small inner-voice bubbles, status tags, WHICH ONE ARE YOU?. Static lanes, no camera cuts.
//
// SCREEN 1080 x 1920: TITLE band y 0..TITLE_H; lanes i = 0..3 at y LANE_Y[i] .. + LANE_H; below the lanes near-black (the
// YouTube UI sits there). LANE-LOCAL coords: x 0..1080, y 0..LANE_H (y down). The integrator wraps each lane in
// translate(0, LANE_Y[i]) + a clip to the lane rect. Every lane shows the SAME place (same desert, same pit), so the four
// fates compare side by side.
import { clamp } from "../../kit/core";

export const FPS = 30;
export const FILM = 1110; // 37.0 s; 1109 loops into 0
export const W = 1080, HGT = 1920;
export const TITLE_H = 210;
export const LANE_H = 300, LANE_GAP = 6;
export const LANE_Y = [0, 1, 2, 3].map((i) => TITLE_H + i * (LANE_H + LANE_GAP));

// ---------------------------------------------------------------- lanes (top -> bottom)
export type Who = "ego" | "panic" | "discipline" | "overthinking";
export const LANES: Who[] = ["ego", "panic", "discipline", "overthinking"];
export const laneOf = (w: Who) => LANES.indexOf(w);
export const NAME: Record<Who, string> = { ego: "EGO", panic: "PANIC", discipline: "DISCIPLINE", overthinking: "OVERTHINKING" };
export const NEON: Record<Who, string> = { ego: "#ff3d3d", panic: "#ffd23f", discipline: "#3fa2ff", overthinking: "#b26bff" };

// ---------------------------------------------------------------- lane geometry (lane-local)
export const GROUND_Y = 248;          // dry sand surface (feet line of a standing figure)
export const PIT = { x0: 330, x1: 800, y: 252 };  // the quicksand pit: wet, slightly darker, surface y
export const DUNE = { x: 280, h: 26 };            // the small dune they leap over at ~0.5 s
export const LAND_X = 540;                        // where each figure lands in the pit (hip x)
export const BANK_X = 800;                        // firm ground starts (right side)
export const ROOT = { x: 850, y: 236 };           // dead root sticking out of the bank (DISCIPLINE's belt target, every lane draws it)
export const BRANCH = { baseX: 960, baseY: 70, tipX: 640, tipY: 120 }; // a dead tree on the bank, a branch reaching over the pit
                                                  // (drawn in every lane; only OVERTHINKING grabs it and it SNAPS in his lane at 495)
export const FIG_S = 0.42;                        // figure scale (local rig units -> px): ~140 px standing
export const groundY = (x: number) => (x > PIT.x0 && x < PIT.x1 ? PIT.y : GROUND_Y);

// ---------------------------------------------------------------- the SANDSTORM (ticking clock), same in every lane
// a brown wall rolling in from the left; front edge x(t). It reaches the pit centre at STORM_HIT and rolls over the
// whole lane by STORM_PASS; after that the sky clears to golden light.
export const STORM_HIT = 810;   // 27.0 s
export const STORM_PASS = 900;  // 30.0 s
export const stormX = (t: number) => t < STORM_HIT ? -60 + (LAND_X + 60) * Math.pow(t / STORM_HIT, 2.2) : LAND_X + (1500 - LAND_X) * clamp((t - STORM_HIT) / (STORM_PASS - STORM_HIT));
export const countdown = (t: number) => Math.max(0, Math.ceil((STORM_HIT - t) / FPS)); // seconds left: 27 -> 0

// ---------------------------------------------------------------- beats (frames)
export const B = {
  run: [0, 14] as const,          // sprinting (already mid-stride at frame 0)
  leap: [8, 21] as const,         // over the dune
  SPLASH: 21,                     // all four land knee-deep in the pit
  // EGO
  egoRip: [165, 180] as const,    // rips one leg out (pop)
  egoLeap: [285, 330] as const,   // crouch, jump half out, slam back down (crash at 318)
  egoFacePlant: [420, 445] as const,
  egoBuried: 840,
  // PANIC
  panicThrash: [60, 390] as const,
  panicUnder: 390,                // the hand goes under: SUNK
  // DISCIPLINE
  discStop: [110, 130] as const,
  discUnbuckle: [180, 260] as const,
  discLieBack: [270, 360] as const, // flat on his back, arms spread, belt in one hand
  throw1: [680, 705] as const,     // MISS (falls short)
  throw2: [712, 735] as const,     // HIT: the buckle wraps the root
  pull: [740, 800] as const,       // hand over hand, sliding out
  rollOut: [800, 812] as const,
  brace: [812, 885] as const,      // kneeling on the bank, back to the storm, belt round the root
  standUp: [890, 915] as const,
  // OVERTHINKING
  otReach: [215, 260] as const,    // reaches, pulls back
  otLunge: [470, 495] as const,    // lunges, catches the branch
  BRANCH_SNAP: 495,
  otLeanBack: [700, 760] as const, // copies the right idea, late
  otClawOut: [880, 930] as const,  // claws out after the storm
};

// ---------------------------------------------------------------- SUNK % per lane (0..1), linear keys
const lin = (k: [number, number][], t: number) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [a, va] = k[i - 1], [b, vb] = k[i]; return va + (vb - va) * (t - a) / (b - a); }
  return k[k.length - 1][1];
};
export const SUNK_KEYS: Record<Who, [number, number][]> = {
  ego: [[0, 0], [21, 0.2], [165, 0.24], [180, 0.15], [285, 0.15], [318, 0.5], [420, 0.55], [445, 0.75], [660, 0.88], [810, 0.93], [840, 1]],
  panic: [[0, 0], [21, 0.2], [165, 0.38], [300, 0.62], [360, 0.85], [390, 1]],
  discipline: [[0, 0], [21, 0.2], [130, 0.22], [270, 0.3], [360, 0.42], [510, 0.45], [690, 0.45], [740, 0.35], [800, 0.05], [812, 0]],
  overthinking: [[0, 0], [21, 0.2], [165, 0.26], [270, 0.34], [360, 0.45], [470, 0.5], [500, 0.6], [660, 0.7], [760, 0.62], [810, 0.6], [880, 0.45], [930, 0]],
};
export const sunk = (w: Who, t: number) => lin(SUNK_KEYS[w], t);
/** body depth in px below the pit surface for a sunk fraction (1 = the head just under) */
export const SINK_PX = 150;

// ---------------------------------------------------------------- inner-voice bubbles (staggered; never two starting together)
export type Line = { who: Who; from: number; to: number; text: string };
export const LINES: Line[] = [
  { who: "ego", from: 60, to: 100, text: "MOVE, YOU STUPID LEG." },
  { who: "panic", from: 90, to: 128, text: "GET ME OUT!!" },
  { who: "discipline", from: 120, to: 158, text: "STOP." },
  { who: "overthinking", from: 150, to: 195, text: "RUN? PULL? WAIT?" },
  { who: "ego", from: 182, to: 225, text: "EASY." },
  { who: "overthinking", from: 230, to: 272, text: "WHAT IF IT BREAKS?" },
  { who: "panic", from: 362, to: 388, text: "HEL—" },
  { who: "ego", from: 430, to: 478, text: "I DON'T NEED HELP." },
  { who: "overthinking", from: 500, to: 545, text: "I KNEW IT." },
  { who: "discipline", from: 745, to: 795, text: "SLOW." },
];

// ---------------------------------------------------------------- status tags (appear next to the lane name, stay to the end)
export const TAGS: { who: Who; at: number; text: string; good: boolean }[] = [
  { who: "panic", at: 392, text: "SUNK", good: false },
  { who: "discipline", at: 840, text: "OUT · 1ST", good: true },
  { who: "ego", at: 845, text: "BURIED", good: false },
  { who: "overthinking", at: 932, text: "OUT · LATE", good: true },
];
/** lanes that are 'dead': fade to grey from this frame */
export const GREY_AT: Partial<Record<Who, number>> = { panic: 392, ego: 845 };

// ---------------------------------------------------------------- top text
export const TOP = {
  question: ["WHO GETS OUT OF THE", "QUICKSAND?"] as const, // line 2 in orange
  lesson: ["THE HARDER YOU FIGHT IT,", "THE FASTER IT TAKES YOU."] as const,
  which: ["WHICH ONE ARE", "YOU?"] as const,
  questionTo: 930, lessonTo: 1005,
};
export const ORANGE = "#ff9a2e", GOLD = "#ffcf5a", BG = "#06070a";
export const DROP = 690; // music: the turn (DISCIPLINE's meter starts going DOWN) ~23 s
export const u = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
// rig/figs compat (figs.tsx is restyled to NEON by CAST-A; these keep the copied renderer compiling)
export const INK = "#0b0c10", WHITE = "#f4f4f2", GREY = "#8a8f98", GREY_DK = "#5f646c";
