// Timeline for "HARD WORK BEATS TALENT" (SCRIPT-karate-final.md): 840 frames = 28 s at 30 fps, one arena.
// FUNK UNIVERSO from song 0:00: build 240-525, near-silence 549-600, DROP 600 (the flying kick, slow-mo).
// Everything in the film is a pure function of the film frame t. The fight itself runs on an ACTION clock a = A(t)
// (slow-motion = the clock runs slower), so sweat, cloth, crowd and fighters all slow down together.
import { V, clamp, ease, lerp } from "../../kit/core";

export const FRAMES = 840;
export const DROP = 600;
export const SIL = [549, 600] as const;

export const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
export const keyed = (t: number, keys: [number, number][], e: (u: number) => number = ease.inOut) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return lerp(va, vb, e((t - a) / (b - a))); }
  return keys[keys.length - 1][1];
};
export const lin = (t: number, keys: [number, number][]) => keyed(t, keys, (u) => clamp(u));
/** a pulse 0..1..0 over [a, b] */
export const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(Math.PI * (t - a) / (b - a)));
/** decaying envelope after an event (1 at the event) */
export const decay = (t: number, at: number, k = 4) => (t < at ? 0 : Math.exp(-(t - at) / k));

// ---------------------------------------------------------------- the action clock (slow motion)
/** playback rate of the fight at film frame t */
const rate = (t: number) => {
  if (t < 8) return lerp(0.2, 1, ease.inOut(t / 8)); // frame 0: the hook kick lands in slow motion, real speed by 8
  if (t < 138) return 1;
  if (t < 141) return lerp(1, 0.34, ease.inOut((t - 138) / 3)); // Talent's jumping hook kick
  if (t < 153) return 0.34;
  if (t < 161) return lerp(0.34, 1, ease.inOut((t - 153) / 8));
  if (t < 597) return 1;
  if (t < 601) return lerp(1, 0.26, ease.inOut((t - 597) / 4)); // THE DROP: the flying kick in slow motion
  if (t < 648) return 0.26;
  if (t < 688) return lerp(0.26, 1, ease.inOut((t - 648) / 40));
  return 1;
};
export const A0 = 20; // action time at film frame 0 (the wind-up before it is never seen)
const ATAB: number[] = (() => { const a: number[] = []; let acc = A0; for (let f = 0; f <= FRAMES + 2; f++) { a[f] = acc; for (let k = 0; k < 4; k++) acc += rate(f + (k + 0.5) / 4) / 4; } return a; })();
/** action time at film frame t (monotonic) */
export const A = (t: number) => { const tt = clamp(t, 0, FRAMES + 1), f = Math.floor(tt); return ATAB[f] + (ATAB[f + 1] - ATAB[f]) * (tt - f); };
/** film frame -> action frame shorthand for authoring keys in film frames */
export const af = (f: number) => A(f);

// ---------------------------------------------------------------- the story beats (film frames)
export const BEAT = {
  hook: 0, // Talent's spinning back kick already landing
  jab: 40, gyaku: 49, mawashi: 70, sweep: 92, // the combo (contacts)
  flyT: 144, // Talent's jumping spinning hook kick contact (slow-mo)
  down: 172, // YOU face-down
  count1: 174, count2: 186,
  rewind: [192, 208] as const, // on-scene rewind
  earlier: [197, 224] as const, // "365 DAYS EARLIER"
  flash: [208, 452] as const, // the split-screen flashback
  back: 452, // present again
  count6: 458, count7: 488, count8: 520,
  attackT: 552, block: 557, c1: 563, c2: 569, // the silence: Talent attacks, YOU blocks + counters
  attempt: 584, // "FLYING KICK: ATTEMPT 1,000"
  takeoff: 594, contact: 613, // THE DROP
  ko: 618, talentDown: 664, youLand: 640,
  erupt: 616, raise: 700, belt: 728, sitUp: 736,
  caption: 772, replay: [776, 796] as const,
};
/** flashback beats (each ~60 f) */
export const FB = [208, 270, 330, 390, 452] as const;

// ---------------------------------------------------------------- scores
export const talentScore = (t: number) => (t < 4 ? 5 : t < BEAT.flyT + 4 ? 6 : 7);
export const youScore = (t: number) => (t < BEAT.c1 + 2 ? 0 : t < BEAT.c2 + 2 ? 1 : 2);
/** frames when the board flips (for the digit flip animation) */
export const SCORE_FLIPS = { talent: [4, BEAT.flyT + 4], you: [BEAT.c1 + 2, BEAT.c2 + 2], ko: BEAT.ko };

// ---------------------------------------------------------------- the crowd's mood (0..1 each), film time
export const crowdMood = (t: number) => {
  // present: the crowd is in the stands (0 while the flashback shows the empty arena)
  const present = t < BEAT.rewind[0] ? 1 : t < BEAT.back - 10 ? 1 - sm(BEAT.rewind[0], BEAT.rewind[1] - 2, t) : sm(BEAT.back - 10, BEAT.back + 8, t);
  // cheering for Talent: spikes on his hits, big when he shows off
  const hits = [0, BEAT.gyaku, BEAT.mawashi, BEAT.sweep, BEAT.flyT];
  let cheer = 0.35;
  for (const h of hits) cheer = Math.max(cheer, 0.95 * decay(t, h, 22));
  cheer = Math.max(cheer, 0.9 * bump(t, 108, 140));
  if (t >= BEAT.flyT) cheer = Math.max(0.55, cheer);
  const laugh = t >= 166 && t < 204 ? sm(166, 174, t) : 0;
  // silence when YOU rises (and in the near-silence), a gasp on each counter punch
  const silent = t >= BEAT.back ? sm(BEAT.back, BEAT.back + 20, t) * (1 - sm(BEAT.contact, BEAT.contact + 4, t)) : 0;
  const gasp = Math.max(decay(t, BEAT.c1, 10), decay(t, BEAT.c2, 10), decay(t, BEAT.block, 8)) * (t < DROP ? 1 : 0);
  const erupt = t >= BEAT.contact ? sm(BEAT.contact, BEAT.contact + 10, t) : 0;
  return { present, cheer: t >= BEAT.back ? 0 : cheer, laugh, silent, gasp, erupt };
};

// ---------------------------------------------------------------- colour = meaning only
export const BG = "#0e0f13";
export const WHITE = "#f4f2ee";
export const RED = "#ff3b30";
export const GOLD = "#ffcf5a";
export const INK = "#0b0b0d";
export const YOU_C = "#f4f7ff"; // YOU: the white neon hero
export const TAL_C = "#b9c0cc"; // TALENT: silver-grey
export const COOL = "#dfe8ff"; // spotlight white
export const SANS = '"Segoe UI", Arial, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';

type RGB = [number, number, number];
const rgbOf = (c: string): RGB => (c.startsWith("rgb") ? ((c.match(/[\d.]+/g) ?? ["0", "0", "0"]).slice(0, 3).map(Number) as RGB) : ([1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as RGB));
export const mix = (a: string, b: string, k: number) => {
  const pa = rgbOf(a), pb = rgbOf(b);
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(k)))).join(",")})`;
};
export const rot2 = (p: V, deg: number): V => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
/** width estimate of bold caps text (Segoe UI Black) */
export const capsW = (str: string, fs: number) => [...str].reduce((w, c) => w + fs * (c === " " ? 0.3 : "I.'!,:".indexOf(c) >= 0 ? 0.34 : c === "?" ? 0.6 : "WM".indexOf(c) >= 0 ? 0.98 : c >= "0" && c <= "9" ? 0.62 : 0.74), 0);
export const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
