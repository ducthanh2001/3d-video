// Coverage: extra camera angles cut INTO existing shots (screen space; the drawing is vector, so a close-up stays sharp).
// Each entry re-frames the picture from frame `at` to `end`: centre (x, y) of the original 1920x1080 frame, zoom z, roll r (Dutch).
// Cuts land on spoken words (WW = first word of a line starting with ...) so the angle changes with the sentence.
import { S, E, WW } from "./timing";

export type CoverKey = { at: number; end: number; x: number; y: number; z: number; r?: number };
const k = (at: number, end: number, x: number, y: number, z: number, r = 0): CoverKey => ({ at, end, x, y, z, r });

export const COVER: CoverKey[] = [
  k(WW(27, "until"), S(28), 1040, 420, 1.6), // the kitchen clock near midnight over YOU at the sink
  k(WW(42, "for"), S(43), 1040, 640, 1.9), // the new apron, close
  k(WW(44, "watches"), S(45), 1400, 640, 2.0), // the 6:10 woman watching
  k(WW(51, "trash"), S(52), 600, 700, 2.0), // the trash cans next to the cart
  k(WW(67, "slow"), S(68), 930, 540, 1.8), // YOU looking at the FOR LEASE sign
  k(WW(69, "since"), S(70), 760, 560, 2.0), // the old napkin in YOUR hand
  k(WW(71, "Average"), S(72), 1300, 380, 1.6), // her face: average, honestly
];
export const keepCover = { S, E, WW, k };
