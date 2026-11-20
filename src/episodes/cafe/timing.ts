// The one time source of the café film: narration line i (1-based, voice/cafe/script.txt) starts at S(i) and ends at E(i).
// Picture, the fund counter, chapter cards and the audio builder all read these frames.
import { SENT } from "./sent";
import { CAPTION_WORDS } from "./captions";

export const FPS = 30;
export const S = (i: number) => Math.round(SENT[i - 1][0] * FPS);
export const E = (i: number) => Math.round(SENT[i - 1][1] * FPS);
/** frame where the k-th word (0-based) of line i is spoken; negative k counts from the end. Cuts land on words. */
const LINE_WORDS: { w: string; s: number; e: number; i: number }[][] = [];
for (const w of CAPTION_WORDS) (LINE_WORDS[w.i] ??= []).push(w);
export const WF = (i: number, k: number) => { const L = LINE_WORDS[i]; return Math.round(L[k < 0 ? L.length + k : k].s * FPS); };
/** frame of the first word of line i that starts with `word` (case and punctuation ignored) */
export const WW = (i: number, word: string) => {
  const n = (x: string) => x.toLowerCase().replace(/[^a-z0-9$]/g, "");
  const w = LINE_WORDS[i].find((q) => n(q.w).startsWith(n(word)));
  if (!w) throw new Error(`word "${word}" not in line ${i}`);
  return Math.round(w.s * FPS);
};
/** the same frame, local to the start of line i (for shots that start at S(i)) */
export const WL = (i: number, k: number) => WF(i, k) - S(i);
export const VO_END = E(SENT.length);
export const END_HOLD = 15 * FPS; // static end card for YouTube end-screen elements
export const CAFE_FRAMES = VO_END + 24 + END_HOLD;

/** chapter cards (title, first narration line) */
export const CHAPTERS: [string, number][] = [
  ["THE NAPKIN", 14], ["A THOUSAND JOBS", 21], ["THE QUESTION", 33], ["SMALL THINGS", 38], ["THE THIRD JOB", 42], ["TEN PAST SIX", 44],
  ["THE CART", 50], ["THE FALL", 57], ["THE KEYS", 66], ["OPENING DAY", 73], ["FIVE O'CLOCK", 78],
];

/** the CAFÉ jar amount over the film: [frame, dollars] keys, eased between */
export const FUND: [number, number][] = [
  [S(17) + 30, 340], [E(20), 900],
  [WW(23, "$400"), 900], [WW(23, "$400") + 20, 500], [WW(26, "$150"), 500], [WW(26, "$150") + 20, 350],
  [S(29), 350], [WW(32, "$4,000"), 4000],
  [WW(39, "$20"), 4000], [WW(39, "$20") + 16, 4020], [WW(40, "$60"), 4020], [WW(40, "$60") + 16, 4080],
  [S(50), 4080], [S(50) + 50, 6000], [S(50) + 110, 6000], [S(50) + 140, 210],
  [S(55), 400], [E(55), 3500], [S(59), 3500], [E(59), 1900], [S(65), 1900], [S(65) + 40, 2812],
  [S(66), 2812], [E(66), 40000],
];
export const FUND_ON: [number, number] = [S(17) + 30, S(73)];
