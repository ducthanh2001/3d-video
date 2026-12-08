// BURN IT ALL AT ONCE. OR A LITTLE EVERY DAY. (couples + money; SCRIPT-lights-money.md v3.1)  THE CONTRACT. INTEGRATOR-owned.
// Reference (out/_ref/rec1205/sheet2fps.jpg, neuronvisuals 13 s, 27.5K likes): 2 stacked lanes, the SAME couple by a campfire,
// a woodpile, a shared rolling DAY counter between the lanes, 3 small bubbles, warm fire light on black.
// Ours: the wood is MONEY (pile tag "$3,000", new bundles tagged "PAYDAY"); the fire = how warm their life is.
//
// SCREEN 1080 x 1920. Lane i (0 = top "ALL AT ONCE", 1 = bottom "A LITTLE EVERY DAY") at y LANE_Y[i] .. + LANE_H; the DAY
// counter band between them; near-black elsewhere. LANE-LOCAL coords: x 0..1080, y 0..LANE_H (y down). Both lanes show the
// same place: a log bench, a fire pit, a woodpile. Static lanes (no cuts).
import { clamp } from "../../kit/core";

export const FPS = 30;
export const FILM = 600; // 20.0 s; 599 loops into 0
export const W = 1080, HGT = 1920;
/** lane-local point -> screen */
export const laneToScreen = (i: number, x: number, y: number): [number, number] => [LANE_OX + LANE_K * x, LANE_Y[i] + LANE_K * y];
export const LANE_H = 640;
// v4.1 (phone safe areas): lanes drawn at scale LANE_K, centred (LANE_OX side margin); the meaning sentence sits at y ~270-430,
// below the phone's top UI; the bottom lane ends ~1645, above most of the bottom UI.
export const LANE_K = 0.85;
export const LANE_OX = (1080 - 1080 * LANE_K) / 2;
export const LANE_Y = [470, 1100];
export const COUNTER_Y = 1057; // centre of the DAY counter band (between the lanes)
export type LaneId = "fast" | "slow";
export const LANES: LaneId[] = ["fast", "slow"];
export const LABEL: Record<LaneId, string> = { fast: "ALL AT ONCE", slow: "A LITTLE EVERY DAY" };

// ---------------------------------------------------------------- lane geometry (lane-local)
export const GROUND_Y = 540;                 // feet line
export const BENCH = { x0: 250, x1: 560, y: 470 }; // a fallen log they sit on (seat top y)
export const SEAT = { man: 330, woman: 470 };      // hip x of each when seated (he on the left, she on the right)
export const FIRE = { x: 850, y: GROUND_Y };       // fire pit centre (base) (moved right 2026-12-05: pile sits between bench and fire)
export const PILE = { x: 645, y: GROUND_Y };       // woodpile centre (base), at the bench's right end: reachable seated; its size = pile(lane,t) (1 = the starting $3,000)
export const FIG_S = 0.78;                          // figure scale (~300 px standing)
export const groundY = (_x: number) => GROUND_Y;

// ---------------------------------------------------------------- palette
export const INK = "#0b0c10", WHITE = "#f2efe9", GREY = "#8a8f98", GREY_DK = "#5f646c";
export const FIRE_C = "#ff8a2a", FIRE_HOT = "#ffd36b", EMBER = "#c2410c", SNOW = "#dfe8f2", BG = "#050506";
export const GOLD = "#ffcf5a";

// ---------------------------------------------------------------- the DAY counter (rolls on the scene)
const lin = (k: [number, number][], t: number) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [a, va] = k[i - 1], [b, vb] = k[i]; return va + (vb - va) * (t - a) / (b - a); }
  return k[k.length - 1][1];
};
export const DAY_KEYS: [number, number][] = [[0, 1], [45, 1], [60, 2], [90, 2], [100, 4], [150, 8], [165, 19], [205, 29], [220, 30], [285, 30], [300, 48], [330, 120], [360, 180], [372, 200], [465, 200], [480, 365]];
export const dayAt = (t: number) => Math.max(1, Math.round(lin(DAY_KEYS, ((t % FILM) + FILM) % FILM)));

// ---------------------------------------------------------------- beats
export const B = {
  throwAll: [0, 22] as const,        // TOP: frame 0 already mid-throw of the whole pile
  egoJump: [45, 95] as const,        // TOP: jump up, arms out ("WE'RE RICH!")
  dance: [100, 150] as const,        // TOP: dancing by the biggest fire
  lookBare: [165, 210] as const,     // TOP: look at the bare ground, then at each other
  apart: [220, 285] as const,        // TOP: dark, sitting apart, hugging themselves, breath fog ("WHERE DID IT GO?")
  payFlares: [300, 335] as const,    // TOP: PAYDAY bundles land and are thrown on at once: flare + jump, then slump
  STORM: [372, 465] as const,        // both lanes: winter storm (snow + wind)
  feed: [386, 462] as const,         // BOTTOM: he stands, pulls an armful from the pile, feeds the fire, shields her
  spring: [470, 600] as const,
  oneLog: [0, 25] as const,          // BOTTOM: she puts ONE piece on
  warmHands: [45, 95] as const,      // BOTTOM
  closer: [165, 210] as const,       // BOTTOM: they move closer
  lean: [300, 360] as const,         // BOTTOM: she leans on his shoulder
  headOn: [540, 600] as const,       // BOTTOM: she rests her head on him
};
/** PAYDAY bundle drops (a tagged bundle falls onto the pile) */
export const PAYDAYS: Record<LaneId, number[]> = { fast: [300, 335, 480], slow: [110, 300, 335, 480] };
/** daily single pieces put on by the slow couple (one tiny action, every ~40 f while calm) */
export const SLOW_LOGS = [40, 75, 100, 140, 180, 230, 270, 310, 345]; // none during the storm embrace (425-480)

// ---------------------------------------------------------------- fire size (0 = out .. 1 = roaring) and woodpile size
export const FIRE_KEYS: Record<LaneId, [number, number][]> = {
  fast: [[0, 0.35], [22, 0.6], [45, 1], [150, 1], [175, 0.55], [205, 0.15], [220, 0.04], [285, 0.03], [300, 0.03], [306, 0.9], [322, 0.06], [335, 0.04], [341, 0.9], [357, 0.05], [372, 0], [470, 0], [480, 0], [486, 0.85], [505, 0.05], [600, 0.03]],
  slow: [[0, 0.32], [40, 0.38], [372, 0.38], [392, 0.2], [424, 0.22], [440, 0.72], [470, 0.65], [485, 0.45], [600, 0.45]],
};
export const PILE_KEYS: Record<LaneId, [number, number][]> = {
  fast: [[0, 1], [20, 0], [299, 0], [302, 0.5], [306, 0], [334, 0], [337, 0.5], [341, 0], [479, 0], [482, 0.5], [486, 0], [600, 0]],
  slow: [[0, 1], [108, 0.9], [112, 1.25], [298, 1.1], [302, 1.45], [333, 1.4], [337, 1.75], [406, 1.7], [414, 1.35], [478, 1.3], [482, 2.0], [600, 1.95]],
};
export const fire = (l: LaneId, t: number) => lin(FIRE_KEYS[l], t);
export const pile = (l: LaneId, t: number) => lin(PILE_KEYS[l], t);

// ---------------------------------------------------------------- bubbles (small, like the reference: white caps in a dark pill)
export type Who = "man" | "woman";
export type Line = { lane: LaneId; who: Who; from: number; to: number; text: string };
export const LINES: Line[] = [
  { lane: "slow", who: "woman", from: 12, to: 45, text: "JUST ONE TODAY." },
  { lane: "fast", who: "man", from: 50, to: 100, text: "WE'RE RICH!" },
  { lane: "fast", who: "woman", from: 105, to: 145, text: "LET'S CELEBRATE!" },
  { lane: "slow", who: "man", from: 112, to: 150, text: "KEEP THE REST." },
  { lane: "fast", who: "woman", from: 228, to: 282, text: "WHERE DID IT GO?" },
  { lane: "fast", who: "man", from: 236, to: 282, text: "WHERE DID IT GO?" },
  { lane: "fast", who: "woman", from: 290, to: 312, text: "JUST THIS ONCE." },
  { lane: "slow", who: "woman", from: 378, to: 398, text: "I'M SCARED." },
  { lane: "fast", who: "man", from: 402, to: 438, text: "WE SHOULD'VE SAVED SOME." },
  { lane: "slow", who: "man", from: 440, to: 470, text: "WE SAVED FOR THIS." },
  { lane: "fast", who: "woman", from: 470, to: 495, text: "I'M SO COLD." },
  { lane: "slow", who: "man", from: 497, to: 537, text: "WE'RE RICH." },
  { lane: "slow", who: "woman", from: 545, to: 592, text: "WE'RE WARM." },
];
/** v4: the meaning sentence that builds at the top (black band above the top lane, y ~60-260), one chunk at a time, held to the end.
 *  line 0 = "FAST MONEY BURNS HOT." (HOT orange), line 1 = "SLOW MONEY KEEPS YOU WARM." (WARM gold) */
export const TOPLINE: { at: number; line: 0 | 1; text: string; accent?: string }[] = [
  { at: 30, line: 0, text: "FAST MONEY" },
  { at: 70, line: 0, text: "BURNS HOT.", accent: "HOT" },
  { at: 380, line: 1, text: "SLOW MONEY" },
  { at: 440, line: 1, text: "KEEPS YOU WARM.", accent: "WARM" },
];
/** v4: the storm embrace (bottom lane): he kneels in front of her, back to the wind, both arms round her; she buries her head in
 *  his chest; slight rocking; snow on HIS back and shoulders only */
export const EMBRACE = [425, 480] as const;
export const TAGS = { pile: "$3,000", payday: "PAYDAY" };
export const DROP = 425; // music: the storm feed moment
export const u = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
