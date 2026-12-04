// THEY CUT HIS ROPES.  Shared CONTRACT for the parallel 2D build (you / them / props / world / integrator+hud).
// Script: video-ai/SCRIPT-cut-ropes.md (approved by the user 2026-11-27). 2D SVG, WHITE default stick figures from src/kit
// (<Hero look={LOOK_WHITE}> for YOU, LOOK_WHITE or LOOK_GREY for THEM; NO faces: never pass `face`), dark night stage, haze,
// colour only for meaning: RED knives + red keywords, burner ORANGE, GOLD dawn at the payoff.
// User rules: actions must be instantly readable; every caption/bubble >= 2 s; one new thing at a time; few cuts;
// cause and effect in the same frame (cutters + ropes + YOU visible together on the main stage shot).
// 690 f @30 fps (23 s). Music FUNK UNIVERSO added by the user from song 0:02 -> near-silence 489-540, DROP at 540 (18 s).
export const FILM = 690;
export const DROP = 540;
export const SILENCE = [489, 540] as const;
export const S = 0.9; // figure scale for <Hero s={S}> (kit figure ~400 px tall at s=1)

// ---- world (px, x right, y DOWN, src/kit camera convention: <Cam> puts world (x,y) at frame centre)
// CLIFF top surface y = GROUND_Y from far left to the EDGE at x = EDGE_X; beyond the edge (x > EDGE_X) a black abyss.
export const GROUND_Y = 1200;
export const EDGE_X = 640;
// three stakes driven into the cliff top near the edge; each has one rope. Rope label sits on the rope near its stake.
export type RopeId = "job" | "love" | "friends";
export const STAKES: Record<RopeId, { x: number; label: string }> = {
  job: { x: 330, label: "JOB" }, love: { x: 450, label: "LOVE" }, friends: { x: 560, label: "FRIENDS" },
};
export const STAKE_TOP = GROUND_Y - 34; // where the rope is tied
/** frame each rope SNAPS */
export const CUT: Record<RopeId, number> = { job: 138, love: 300, friends: 534 };

// ---- YOU + the hidden balloon, out over the abyss to the right. The BASKET (rim at basket.y) is almost invisible in the dark
// (only its rim catches a little moonlight); YOU's upper body shows above the rim gripping the three ropes, so it READS as
// "a man hanging over the abyss on their ropes". The ENVELOPE above him is UNLIT (near-black, blocks the stars) until 540.
export const BASKET = { x: 1240, w: 150, h: 120 }; // centre x; rim y = basketY(t)
export const ENVELOPE = { w: 640, h: 760, mouthAbove: 150 }; // mouth is mouthAbove px above the rim; teardrop up from there
/** rope attach points on the basket's left side (offsets from (BASKET.x - w/2, rimY)) */
export const ATTACH: Record<RopeId, [number, number]> = { job: [0, 18], love: [0, 46], friends: [0, 74] };
/** basket rim height over time: every cut LIFTS him (the twist), then the final rise */
const ease = (u: number) => { const c = Math.min(1, Math.max(0, u)); return c * c * (3 - 2 * c); };
const jolt = (t: number, at: number, d: number) => { // a spring lift of d px (negative = up) with overshoot
  const u = t - at; if (u < 0) return 0; return d * (1 - Math.exp(-u / 4) * Math.cos(u * 0.45));
};
export const RIM_Y0 = 1080;
export const basketY = (t: number) => {
  let y = RIM_Y0 + 3 * Math.sin(t * 0.09); // gentle hover bob
  y += jolt(t, CUT.job, -115) + jolt(t, CUT.love, -120);
  if (t >= 345 && t < 540) y += 6 * Math.sin(t * 0.8) * ease((t - 345) / 20); // tugging while they saw
  if (t >= 540) y -= 2600 * Math.pow(ease((t - 542) / 150), 1.15); // the final rise into the dawn
  return y;
};
/** burner: pilot flicker (the clue) and the ignition at the drop. 0..1 (pilot ~0.08) */
export const burner = (t: number) => {
  if (t >= 540) return Math.min(1, 0.3 + (t - 540) / 4) * (t > 640 ? 0.75 : 1);
  if (t >= 430) return 0.08 + 0.05 * Math.abs(Math.sin(t * 1.7));
  return 0;
};
/** envelope glow 0 (black, invisible) -> 1 (fully lit) at the drop */
export const envelopeGlow = (t: number) => (t < 540 ? 0 : ease((t - 540) / 8));

// ---- THEM (4 cutters on the cliff top). Positions are where they work; motion agent owns exact paths/poses.
export type ThemId = "boss" | "ex" | "friendA" | "friendB";
export const THEM: Record<ThemId, { label: string; prop: string }> = {
  boss: { label: "THE BOSS", prop: "tie" },          // kneels at the JOB stake, saws it
  ex: { label: "THE EX", prop: "handbag" },           // shoves the boss aside, kneels at LOVE
  friendA: { label: "FAKE FRIENDS", prop: "phone" }, // A saws FRIENDS with B, B films him with a phone (label shown once for both)
  friendB: { label: "", prop: "phone" },
};

// ---- beats (frames)
export const B = {
  hook: [0, 75], bossSaw: [0, 138], cutJob: 138, lift1: [138, 152], bossStare: [150, 210],
  exShove: [205, 225], exKneel: [225, 240], exSaw: [240, 300], cutLove: 300, lift2: [300, 314], lookEachOther: [305, 330],
  friendsGrab: [330, 345], friendsSaw: [345, 534], phoneFilm: [345, 534], pushIn: [420, 489], pilotClue: 430, youLooksUp: [430, 445],
  silence: [489, 540], fibres: [489, 534], leanOver: [489, 540], snap: 534, ignite: 540, fallBack: [546, 562],
  rise: [542, 690], dawn: [556, 610], shake: 540, cap1: 549, cap2: 594, loop: [675, 690],
} as const;

// ---- HUD text (exact words). Every item >= 2 s on screen; max ONE bubble at a time; caption swaps in place.
export const CAPTIONS: { from: number; to: number; text: string; gold?: boolean }[] = [
  { from: 0, to: 138, text: "THEY WANTED HIM TO FALL." },
  { from: 150, to: 210, text: "HE SHOULD HAVE FALLEN." },
  { from: 210, to: 330, text: "2 ROPES LEFT." },
  { from: 330, to: 489, text: "1 ROPE LEFT." },
  { from: 549, to: 675, text: "THEY THOUGHT THEY WERE DROPPING HIM." },
  { from: 594, to: 675, text: "THEY SET HIM FREE.", gold: true }, // second line under the first
];
export const BUBBLES: { from: number; to: number; who: "you" | ThemId; text: string; dark?: boolean }[] = [
  { from: 8, to: 72, who: "you", text: "PLEASE. DON'T.", dark: true },  // from the dark over the abyss
  { from: 75, to: 136, who: "boss", text: "YOU'RE FIRED." },
  { from: 152, to: 210, who: "boss", text: "HUH?" },
  { from: 222, to: 290, who: "ex", text: "WE'RE DONE." },
  { from: 348, to: 410, who: "friendA", text: "BYE, LOSER." },
  { from: 440, to: 500, who: "you", text: "WAIT..." },
];
/** labels (small, under/over each figure, shown when the figure first matters) */
export const LABELS: { from: number; to: number; who: "you" | ThemId; text: string }[] = [
  { from: 0, to: 138, who: "boss", text: "THE BOSS" }, { from: 225, to: 300, who: "ex", text: "THE EX" },
  { from: 330, to: 420, who: "friendA", text: "FAKE FRIENDS" }, { from: 0, to: 75, who: "you", text: "YOU" },
];

export const WHITE = "#f7f7f5", GREY = "#9d9d9d", RED = "#ff3b30", GOLD = "#ffcf5a", FLAME = "#ff9a2e", NIGHT = "#0b0d12";
export const SERIF = 'Georgia, "Times New Roman", serif';
export const SANS = '"Segoe UI", Arial, sans-serif';
export const sm = (a: number, b: number, t: number) => ease((t - a) / (b - a));
