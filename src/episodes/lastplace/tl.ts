// LAST PLACE + NEVER QUIT = ? — shared CONTRACT for the parallel build (motion / world / hud agents + integrator).
// Script: video-ai/SCRIPT-last-place.md (incl. the "Sửa cảnh cuối" crowd-toss ending). 840 f @30 fps, drop at 600.
// World units: 1 unit = 1 px at camera zoom 1. Ground (track surface) at y = 0, up is negative y. Track runs along +x.
export const FILM = 840;
export const DROP = 600;            // music drop: fingertip touches the finish line (the single shake)
export const SILENCE = [549, 600];  // music near-silence
export const S = 1.45;              // NeonFig scale (power/neon.tsx) -> ~550 px standing figure = 1/3 frame at zoom ~0.92

// YOU's travel along the track (x of his hips/body) at key frames. Motion agent must hit these within ±20.
export const X_KEY: { f: number; x: number }[] = [
  { f: 0, x: 0 },       // full sprint, leading (frame 0 composition = loop target of 839)
  { f: 6, x: 150 },     // right foot plants -> knee buckles sideways (SNAP)
  { f: 20, x: 420 },    // body thrown forward, hits the track
  { f: 60, x: 760 },    // end of the slide, face down clutching the knee
  { f: 150, x: 760 },   // up on one leg (no travel while getting up)
  { f: 300, x: 1900 },  // end of the hop beat
  { f: 420, x: 2250 },  // officials beat (dragged/struggling, small gain)
  { f: 549, x: 2880 },  // crawling, 1 m left
  { f: 600, x: 2930 },  // fingertip on the line
];
export const FINISH_X = 3000;       // finish line x (white, turns gold at DROP)
export const START_X = -60;         // where the loop tail (810-840) lands back: the sprint at frame 0
/** distance counter "N M TO GO": 300 at x=760 -> 1 at x=2880, clamp, integer; hidden before f 40 */
export const metersToGo = (x: number) => Math.max(1, Math.round(300 - ((x - 760) / (2880 - 760)) * 299));

// Opponents (lanes behind YOU in depth): shirt numbers, they pass YOU during 20-60 and cross the line ~110-150.
export const RIVALS = [1, 2, 3, 5, 6];
export const WINNER = 1;            // #1 celebrates at the finish 150-300, mocks at 230-290, stands alone & ignored 650-800

// Beat table (frames). Every agent uses these names.
export const B = {
  snap: 6, fall: 20, slideEnd: 60, getUp: [60, 150], hop: [150, 300],
  winnerMock: [230, 290], officials: [300, 420], grab: [315, 392], breakFree: 395,
  fallAgain: 425, crawl: [430, 549], lastMeter: [549, 600], touch: 600,
  standUp: 600, rush: [610, 650], lift: [650, 700], toss1: [700, 735], toss2: [735, 770],
  caption: [740, 810], loopTail: [810, 840],
} as const;

// Crowd (stands) mood over time, for the world agent: 0..1 weights.
export type Mood = { cheer: number; laugh: number; silent: number; stand: number; flash: number };
export const moodAt = (t: number): Mood => {
  const k = (a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  if (t < 30) return { cheer: 1, laugh: 0, silent: 0, stand: 0.3, flash: 0.3 };
  if (t < 150) return { cheer: 1 - k(30, 60) * 0.7, laugh: 0, silent: k(30, 60) * 0.5, stand: 0.3, flash: 0.2 };   // gasp
  if (t < 430) return { cheer: 0.2, laugh: k(150, 220), silent: 0, stand: 0.1, flash: 0.1 };                         // laughing, pointing
  if (t < DROP) return { cheer: 0, laugh: 1 - k(515, 545), silent: k(515, 545), stand: 0, flash: 0 };                // still heckling the crawl (430-515), then silent
  return { cheer: 1, laugh: 0, silent: 0, stand: 1, flash: 1 };                                                       // whole stadium on its feet
};

// Colours (Power/Weight neon palette)
export const ORANGE = "#ff8a2a", RED = "#ff3b30", GOLD = "#ffcf5a", WHITE = "#f6f1ea", GREY = "#a4a4ac";
export const SERIF = 'Georgia, "Times New Roman", serif';
export const SANS = '"Segoe UI", Arial, sans-serif';
export const sm = (a: number, b: number, t: number) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
