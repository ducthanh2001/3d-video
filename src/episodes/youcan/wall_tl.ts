// Scene 3 THE WALL (540-1170): timing, layout and the punch list. World px, ground y = 0, the wall face is the plane behind
// YOU (face-on), WH tall; the four mockers stand on its top. Every punch is on the 19.01-frame grid (beats from 811, half
// beats from 897), the punching stops at 982 and the rhythm halts (freeze 990-1002); THE punch is DROP 2 (1050).
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { B, DROP2, sm } from "./tl";

export const WH = 1000; // wall height
export const RH = 100; // stone course height
export const ROWS = WH / RH;
export const SY = 1.0; // YOU's scale (~380 px tall at zoom 1)
export const PX = 400; // YOU's root x
export const SM = 0.62; // mockers' scale

export const T3 = {
  open: 540,
  /** the three insults: bubble a..fly, the words fly fly..hit, sink into his chest at hit */
  lines: [
    { who: 0, s: "LOSER!", a: 602, fly: 624, hit: 637 },
    { who: 2, s: "GIVE {r:UP}!", a: 645, fly: 667, hit: 680 },
    { who: 3, s: "{r:NOBODY} BELIEVES IN YOU!", a: 688, fly: 711, hit: 723 },
  ],
  /** the last doubt rises out of his head as one red bubble */
  red: [726, 752] as const,
  lookUp: 744,
  /** the gold thought "...I CAN." */
  think: [752, 780] as const,
  /** the stored gold charge in his chest swells (then the 3 charges pull into the core before the burst) */
  chestGold: [760, 778] as const,
  /** the get-up: hands down 775, one knee 781, up 790 (glow burst at 788) */
  getUp: [775, 790] as const, burst: 788,
  guard: 796,
  useless: [790, 828] as const, // "HA! USELESS!" (ponytail)
  wallQ: [930, 968] as const, // "UH... THE WALL?!" (cap)
  freeze: [988, 1002] as const, // the beat halts: he stops, panting
  back: [1004, 1012] as const, // steps back (rear foot)
  wind: [1012, 1046] as const, // pulls the fist all the way back
  cant: [1004, 1045] as const, // "YOU CAN'T!" (stocky)
  strike: 1046.5, hit: DROP2,
  stepIn: [1066, 1076] as const, // after the punch: the rear foot comes back under him, he stands tall
  cap1: 1080, cap2: 1130,
};

// ---------------------------------------------------------------- the punches
export type Hit3 = { at: number; idx: number; stage: number; dy: number; dx: number; lvl: number };
export const HITS3: Hit3[] = (() => {
  const ks = [19, 20, 21, 22, 23, ...Array.from({ length: 10 }, (_, j) => 23.5 + j * 0.5)];
  const out: Hit3[] = ks.map((k, i) => ({
    at: 450 + k * B, idx: i, stage: i < 2 ? 1 : i < 5 ? 2 : i < 10 ? 3 : 4,
    dy: i === 0 ? 0 : (hash(i * 3.7) - 0.5) * 96 + 10, dx: i < 2 ? 0 : (hash(i * 5.3) - 0.5) * 60, lvl: 0.7 + i * 0.06,
  }));
  out.push({ at: DROP2, idx: out.length, stage: 5, dy: 6, dx: 10, lvl: 2.2 });
  return out;
})();
export const GRIND = HITS3.filter((h) => h.stage < 5);
export const lastHit3 = (t: number) => { let r: Hit3 | null = null; for (const h of HITS3) if (h.at <= t) r = h; return r; };
export const nextHit3 = (t: number) => HITS3.find((h) => h.at > t) ?? null;
export const hitsDone = (t: number) => GRIND.filter((h) => h.at <= t).length;

/** DAY 1 -> 365 across the grind (accelerating), held through the silence */
export const day3 = (t: number) => Math.max(1, Math.min(365, Math.round(1 + 364 * Math.pow(clamp((t - 796) / (988 - 796)), 1.5))));
/** knuckle red: grows with the days (clearly red by ~870, deep by ~950) */
export const redK = (t: number) => ease.out(clamp((t - 811) / 150));

/** crack growth: steps up a little on every grind punch from the third */
const GROW = GRIND.filter((h) => h.stage >= 2);
export const growG = (t: number) => GROW.reduce((s, h) => s + ease.out(clamp((t - h.at) / 7)), 0) / GROW.length;

// ---------------------------------------------------------------- the slow-mo clock after the punch (chunks, falling mockers)
const rate = (t: number) => (t < 1051 ? 1 : t < 1054 ? lerp(1, 0.34, (t - 1051) / 3) : t < 1066 ? 0.34 : t < 1084 ? lerp(0.34, 1, ease.inOut((t - 1066) / 18)) : 1);
const TAUS: number[] = (() => { const a: number[] = []; let acc = 0; for (let f = 0; f <= 1200; f++) { a[f] = acc; for (let k = 0; k < 4; k++) acc += rate(f + (k + 0.5) / 4) / 4; } return a; })();
const tau = (t: number) => { const tt = clamp(t, 0, 1199), f = Math.floor(tt); return TAUS[f] + (TAUS[f + 1] - TAUS[f]) * (tt - f); };
/** slow-mo time since the punch (0 before it) */
export const dtau3 = (t: number) => Math.max(0, tau(t) - tau(DROP2));

// ---------------------------------------------------------------- weather, light
export const FLASHES3 = [{ f: 548, a: 0.75 }, { f: 597, a: 0.5 }, { f: 662, a: 0.6 }, { f: 724, a: 0.85 }, { f: 845, a: 0.45 }, { f: 902, a: 0.55 }, { f: 957, a: 0.6 }];
export const HEART3 = [1006, 1017, 1028, 1038, 1046];
export const heart3 = (t: number) => HEART3.reduce((a, b) => Math.max(a, t >= b ? Math.exp(-(t - b) / 3.2) + 0.55 * (t >= b + 4 ? Math.exp(-(t - b - 4) / 3) : 0) : 0), 0);
export const W3 = (t: number) => {
  const rain = 0.9 * (1 - sm(DROP2 + 6, DROP2 + 46, t));
  const dawn = sm(DROP2, DROP2 + 90, t);
  // day / night washes in the time-lapse (faster and faster), dark storm otherwise
  const d = day3(t), lapse = sm(796, 806, t) * (1 - sm(984, 996, t));
  const night = lapse * (0.5 - 0.5 * Math.cos((d / 36.5) * Math.PI * 2));
  return { rain, dawn, night, lapse, slow: t >= 1002 && t < DROP2 };
};

// ---------------------------------------------------------------- camera (world -> screen: (p - c) * z + [540, 960])
export type Cam3 = { c: V; z: number };
const lc = (a: Cam3, b: Cam3, e: number): Cam3 => {
  const z = a.z * Math.pow(b.z / a.z, e);
  const w = Math.abs(b.z - a.z) < 1e-4 ? e : (1 / z - 1 / a.z) / (1 / b.z - 1 / a.z);
  return { c: [lerp(a.c[0], b.c[0], w), lerp(a.c[1], b.c[1], w)], z };
};
export const CAM3 = {
  open: { c: [580, -660], z: 0.62 } as Cam3,
  wide: { c: [560, -560], z: 0.76 } as Cam3, // the mockers on top + YOU at the base
  sit: { c: [450, -250], z: 1.05 } as Cam3, // close on him sitting
  punch: { c: [560, -250], z: 1.1 } as Cam3, // YOU + the impact zone
  mid: { c: [560, -520], z: 0.8 } as Cam3,
  close: { c: [500, -330], z: 1.28 } as Cam3, // the slow zoom in the silence
  out: { c: [560, -600], z: 0.5 } as Cam3, // after the shatter
  gap: { c: [480, -400], z: 0.92 } as Cam3, // pushed in through the gap
  /** the insults: on the shouting mocker (x = his root x, MOCK3 in s3_wall) with room for his bubble above him */
  mock: (x: number) => ({ c: [x, -1150], z: 1.6 }) as Cam3,
  /** medium-close on YOU sitting (~1/3 of the frame tall), room above him for the incoming word / bubbles */
  you: { c: [450, -130], z: 3.4 } as Cam3,
  youIn: { c: [455, -150], z: 3.7 } as Cam3, // a slow creep in under "...I CAN."
};
export const cam3w = (t: number): Cam3 => {
  const K = CAM3;
  const seq: [number, Cam3][] = [
    // the insults: up on the shouting mocker -> follow the word down (same ease as the word) -> medium-close on YOU at the
    // hit, held through the burn + sparks (the next bubble pops at the top of frame, its tail up to the mocker) -> back up
    [540, K.open], [596, K.wide], [606, K.mock(230)], [624, K.mock(230)], [637, K.you], [651, K.you],
    [661, K.mock(720)], [667, K.mock(720)], [680, K.you], [694, K.you], [703, K.mock(960)], [711, K.mock(960)], [723, K.you],
    // the last doubt + "...I CAN." close; pull back wide for the get-up and the release (788) so the burst reads with the wall
    [746, K.you], [768, K.youIn], [790, K.wide], [828, K.wide], [842, K.punch], [922, K.punch],
    [934, K.wide], [968, K.wide], [982, K.mid], [1002, K.mid], [1047, K.close], [1052, K.close], [1082, K.out], [1104, K.out], [1170, K.gap],
  ];
  if (t <= seq[0][0]) return seq[0][1];
  for (let i = 1; i < seq.length; i++) if (t <= seq[i][0]) { const [a, A] = seq[i - 1], [b, Bc] = seq[i]; return lc(A, Bc, ease.inOut((t - a) / (b - a))); }
  return seq[seq.length - 1][1];
};
/** the film's ONE shake: the punch (mild) */
export const shake3 = (t: number): V => {
  const u = (t - DROP2) / 16;
  if (u < 0 || u > 1) return [0, 0];
  const a = 11 * (1 - u) * (1 - u);
  return [Math.sin(t * 2.9) * a, Math.cos(t * 3.7) * a * 0.7];
};
