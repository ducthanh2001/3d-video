// Timeline maths for "PAIN + PURPOSE = POWER": the hit list on the 19.01-frame beat grid, the slow-mo clock, counters, layout.
import { clamp, ease, hash, lerp } from "../../kit/core";

export const B = 19.01; // one beat of FUNK UNIVERSO (super slowed) in frames
export const DROP = 601; // the 808 drop = punch #10,000
export const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));

// ---------------------------------------------------------------- layout (screen px)
export const G_TOP = 830; // far edge of the glass top surface
export const G_SURF = 846; // where feet stand (front edge of the top surface)
export const G_EDGE = 868; // bottom of the slab's thickness edge; below it we see the UNDERSIDE receding (perspective)
export const G_BOT = 1052; // far edge of the underside
export const IMPACT_Y = 972; // where the fist meets the underside (inside the visible underside band)
export const FLOOR = 1735; // the ground under the ceiling
export const S_YOU = 1.06; // YOU's scale (~405 px tall)
export const S_MOCK = 0.53; // mockers (~205 px)
export const STUB_L = 60, STUB_R = 940; // the unbroken glass stubs after the shatter: x < STUB_L and x > STUB_R

/** the slab sags in the middle while it is about to break */
export const sagAmt = (t: number) => (t >= DROP ? 0 : 24 * sm(480, 549, t) + (t > 549 ? 3 * Math.max(0, Math.sin((t - 549) * 0.5)) : 0));
export const sagAt = (x: number, t: number) => sagAmt(t) * Math.exp(-Math.pow((x - 540) / 360, 2));

// ---------------------------------------------------------------- hits
export type Hit = { at: number; stage: number; lvl: number; dx: number; idx: number };
const mk = (): Hit[] => {
  const h: Hit[] = [];
  const add = (at: number, stage: number, lvl: number) => h.push({ at, stage, lvl, dx: stage >= 3 ? (hash(h.length * 7.3) - 0.5) * 50 : 0, idx: h.length });
  [1, 0.8, 0.62, 0.45].forEach((l, k) => add(k * B, 0, l)); // PAIN alone: 0, 19, 38, 57 (each weaker)
  for (const b of [16, 17, 18]) add(b * B, 1, 1); // stage 1 hopeless: 304 (he explodes up out of the merge), 323, 342
  for (const b of [19, 20, 21]) add(b * B, 2, 1.25); // stage 2 hope: 361 (first crack), 380, 399
  for (let k = 0; k < 8; k++) add(22 * B + k * B / 2, 3, 1.5 + k * 0.06); // stage 3 spread: half beats 418 .. 485
  for (let k = 0; k < 6; k++) add(26 * B + k * B / 2, 4, 2 + k * 0.08); // stage 4 about to break: 494 .. 542
  add(DROP, 5, 4); // THE punch
  return h;
};
export const HITS = mk();
export const lastHit = (t: number) => { let r: Hit | null = null; for (const h of HITS) if (h.at <= t) r = h; return r; };
export const nextHit = (t: number) => HITS.find((h) => h.at > t) ?? null;

/** YOU's root x: still at first, then he shifts along the slab between punches in stages 3-4 (so new webs land in new places) */
export const youX = (t: number) => {
  const A = 150 * sm(404, 440, t) * (1 - sm(530, 556, t));
  return 530 + A * Math.sin((t - 404) * 0.06);
};

/** crack growth: steps up a little on every punch from the first crack (361) to the last before the hold */
const GROW_HITS = HITS.filter((h) => h.stage >= 2 && h.stage <= 4);
export const growG = (t: number) => GROW_HITS.reduce((s, h) => s + ease.out(clamp((t - h.at) / 8)), 0) / GROW_HITS.length;

// ---------------------------------------------------------------- slow-mo clock (shards, falls, the jump)
const rate = (t: number) => (t < 603 ? 1 : t < 608 ? lerp(1, 0.24, ease.inOut((t - 603) / 5)) : t < 640 ? 0.24 : t < 664 ? lerp(0.24, 1, ease.inOut((t - 640) / 24)) : 1);
const TAUS: number[] = (() => { const a: number[] = []; let acc = 0; for (let f = 0; f <= 902; f++) { a[f] = acc; for (let k = 0; k < 4; k++) acc += rate(f + (k + 0.5) / 4) / 4; } return a; })();
export const tau = (t: number) => { const tt = clamp(t, 0, 900), f = Math.floor(tt); return TAUS[f] + (TAUS[f + 1] - TAUS[f]) * (tt - f); };
/** slow-mo time since the drop (0 before it) */
export const dtau = (t: number) => Math.max(0, tau(t) - tau(DROP));

// ---------------------------------------------------------------- counters
const keyed = (t: number, keys: [number, number][]) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return lerp(va, vb, (t - a) / (b - a)); }
  return keys[keys.length - 1][1];
};
export const hitsCount = (t: number) => {
  if (t < 304) return HITS.filter((h) => h.stage === 0 && h.at <= t).length;
  if (t >= DROP) return 10000;
  return Math.round(keyed(t, [[304, 5], [358, 300], [418, 1500], [494, 5200], [549, 9999]]));
};
export const dayCount = (t: number) => (t >= DROP ? 365 : Math.max(1, Math.floor(keyed(t, [[304, 1], [355, 30], [362, 60], [418, 100], [488, 250], [495, 300], [549, 364]]))));
export const fmt = (n: number) => n.toLocaleString("en-US");
