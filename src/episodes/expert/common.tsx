// Shared pieces of "Every expert was once a beginner." (SCRIPT-every-expert.md v3): 4 scenes, ~33 s, loops to frame 0.
// Every scene is a pure function of its local frame t and draws its own world + camera. The shell (Film.tsx) draws the quote
// (line 1 from the scene's first frame, line 2 pops on the flip) over a black top band (y 0-640): keep key action below y ≈ 660.
// YOU = white Hero (YOU_LOOK). Other people = grey (GREY_LOOK). Colour only with meaning: RED = mocking / failure counters,
// GOLD = mastery / success. Re-uses the doubters episode's Bubble / Count / Rings / shake helpers.
import { HeroLook } from "../../kit/hero";
import { BOLD, BOLD_GREY, GOLD, RED, SANS } from "../samehours/StyleFrames";
export { GOLD, RED, SANS };
export { Bubble, Count, Rings, shake, YouTag, INK, W, RING_RED } from "../doubters/common";
export { cam, fmt, mix, rnd, bump, ap, rollAt } from "../days/common";
export { EMOTE } from "../../kit/acting";

export const YOU_LOOK: HeroLook = BOLD;
export const GREY_LOOK: HeroLook = BOLD_GREY;

/** scene table (film frames), v6: drift HOOK -> bowling (past-self ghosts) -> black belt (ends on the win). flip = local frame of
 *  quote line 2. Starts are summed from the lengths. FUNK UNIVERSO: its 808 drop (song 20.28 s) lands on the DRIFT flip (film
 *  frame 151) -> music start = 20.28 - 151 / 30 = 15.25 s. Beat grid = 151 + 19.01 k (bowling len 229 keeps the belt's grid). */
const LENS = [
  { id: "drift", len: 300, flip: 151 },
  { id: "bowling", len: 229, flip: 117 },
  { id: "belt", len: 290, flip: 173 },
] as const;
export const SCENES = LENS.map((s, i) => ({ ...s, start: LENS.slice(0, i).reduce((a, x) => a + x.len, 0) }));
export const EXPERT_LEN = LENS.reduce((a, x) => a + x.len, 0);
export const QUOTES: [string[], string[]][] = [
  [["Every expert"], ["was once a beginner."]],
  [["Behind every strike"], ["are a thousand gutter balls."]],
  [["A black belt"], ["is a white belt", "that never quit."]],
];
