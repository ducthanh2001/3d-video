// WHO FALLS FIRST?  WORLD (owned by agent WORLD). Everything in WORLD coords (x right, y down), drawn inside the camera.
//   WorldBack:  night sky + stars + far ridges + gold dawn (B.dawn 810-850), the chasm (back wall, fog, cold light from below), the floor
//               and the SPIKES, both rock pillars (strata, joints, cracks, lit rims), heel grooves, SIT_ROCK, the breaking LIP.
//   WorldFront: pebbles at the edges (falls, the lip), lip fragments, dust puffs,
//               a thin depth fog in the chasm, the dawn bloom.
// Pure functions of loopT(t): frame 779 == frame 0 (lip attached, no grooves, night).
import React from "react";
import { V, hash, noise1 } from "../../kit/core";
import { loopT, ropeShift, sm, B, HOME_X, TOP_Y, LEFT_EDGE, RIGHT_EDGE, SPIKES_Y, LIP, SIT_ROCK, GOLD, BLOOD } from "./tl";

const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const eOut = (u: number) => 1 - Math.pow(1 - cl(u), 3);
const n1 = (v: number) => v.toFixed(1);
const pth = (a: V[], close = false) => "M" + a.map((p) => `${n1(p[0])} ${n1(p[1])}`).join(" L") + (close ? " Z" : "");
const hs = (i: number, s: number) => hash(i * 13.17 + s * 101.3);

const FLOOR_Y = 2660;
const XL = -900, XR = 2600, YB = 3800; // far extents (v4 WIDE master shows x 28..1571, y 279..3022)

// ===================================================================================================================== geometry
/** the left inner wall x at depth y (chasm widens slightly going down) */
const wallLx = (y: number) => 556 - 0.018 * (y - 1077);
const wallRx = (y: number) => 1043 + 0.018 * (y - 1040);
/** the break line between the LIP slab and the pillar (top -> inner wall) */
const BREAK: V[] = [[LIP.x0, TOP_Y], [509, 1013], [517, 1022], [521, 1038], [532, 1049], [541, 1064], [556, 1077]];
/** outer outline of the lip slab (top, overhanging to LIP.x1, down its face to the wall) */
const LIP_OUT: V[] = [[LIP.x0, TOP_Y], [LIP.x1, TOP_Y], [LIP.x1 + 3, 1006], [LIP.x1 - 2, 1017], [569, 1032], [564, 1047], [561, 1062], [556, 1077]];
const LIP_POLY: V[] = [...LIP_OUT, ...BREAK.slice(0, -1).reverse()];
const LIP_C: V = [540, 1036];

const WALL_L: V[] = (() => { const a: V[] = []; for (let y = 1092; y <= YB; y += 34) a.push([wallLx(y) + noise1(y / 70, 3) * 9 + (hash(y * 0.37) * 2 - 1) * 3, y]); return a; })();
const WALL_R: V[] = (() => {
  const a: V[] = [[RIGHT_EDGE, TOP_Y], [1037, 1007], [1043, 1019], [1040, 1033]];
  for (let y = 1060; y <= YB; y += 34) a.push([wallRx(y) + noise1(y / 70, 7) * 9 + (hash(y * 0.53 + 9) * 2 - 1) * 3, y]);
  return a;
})();
const PILLAR_L: V[] = [[XL, TOP_Y], ...BREAK, ...WALL_L, [XL, YB]];
const PILLAR_R: V[] = [[XR, TOP_Y], ...WALL_R, [XR, YB]];
const D_PL = pth(PILLAR_L, true), D_PR = pth(PILLAR_R, true);

// strata: the SAME layers at the same heights in both pillars (they were one rock once), a slight dip
const STRATA: number[] = (() => { const s: number[] = []; let y = 1022, k = 0; while (y < YB) { s.push(y); y += 22 + hash(k * 7.3 + 1) * 56 + (y - 1000) * 0.012; k++; } return s; })();
const strataPts = (k: number): V[] => { const a: V[] = []; for (let x = XL; x <= XR; x += 50) a.push([x, STRATA[k] + noise1(x / 210, k) * 7 + (x - 800) * 0.012]); return a; };
const STRATA_PTS = STRATA.map((_, k) => strataPts(k));
const D_STRATA = STRATA_PTS.map((a) => pth(a));
const D_BANDS = STRATA_PTS.slice(0, -1).map((a, k) => (k % 2 === 0 ? pth([...a, ...STRATA_PTS[k + 1].slice().reverse()], true) : "")).filter(Boolean);
const yOnStrata = (k: number, x: number) => STRATA[k] + noise1(x / 210, k) * 7 + (x - 800) * 0.012;
// vertical joints between layers (blocky sedimentary rock)
const D_JOINTS: string[] = (() => {
  const out: string[] = [];
  for (let k = 0; k < STRATA.length - 1; k++) {
    const n = 3 + Math.floor(hash(k * 3.1) * 4);
    for (let j = 0; j < n; j++) {
      const x = -400 + hs(k * 31 + j, 2) * 2400; if (x > 470 && x < 1130) continue;
      const y0 = yOnStrata(k, x), y1 = yOnStrata(k + 1, x), sl = (hs(k * 31 + j, 5) - 0.5) * 14;
      out.push(pth([[x, y0], [x + sl * 0.4 + (hs(j, k) - 0.5) * 4, (y0 + y1) / 2], [x + sl, y1]]));
    }
  }
  return out;
})();
// cracks (jagged, mostly vertical); a few big fissures from the top near the inner edges
const D_CRACKS: { d: string; w: number }[] = (() => {
  const out: { d: string; w: number }[] = [];
  const mk = (x0: number, y0: number, len: number, seed: number, w: number) => {
    const a: V[] = [[x0, y0]]; let x = x0, y = y0;
    for (let s = 0; s < len; s += 13) { x += (hs(seed + s, 11) - 0.5) * 12; y += 9 + hs(seed + s, 12) * 8; a.push([x, y]); }
    out.push({ d: pth(a), w });
    if (len > 90) { const m = a[Math.floor(a.length / 2)]; const b: V[] = [m]; let bx = m[0], by = m[1]; const dir = hs(seed, 13) > 0.5 ? 1 : -1; for (let s = 0; s < len * 0.4; s += 12) { bx += dir * (5 + hs(seed + s, 14) * 7); by += 6 + hs(seed + s, 15) * 6; b.push([bx, by]); } out.push({ d: pth(b), w: w * 0.6 }); }
  };
  for (let i = 0; i < 64; i++) {
    let x = -300 + hs(i, 21) * 2300; if (x > 500 && x < 1100) x = x < 800 ? x - 620 : x + 600;
    const y = 1040 + Math.pow(hs(i, 22), 1.3) * 1900;
    mk(x, y, 40 + hs(i, 23) * 170, i * 17, 1.2 + hs(i, 24) * 1.6);
  }
  [[420, 1012, 210], [250, 1014, 150], [-20, 1012, 240], [1120, 1012, 220], [1330, 1014, 160], [1600, 1012, 230]].forEach(([x, y, l], i) => mk(x, y, l, 900 + i * 37, 2.4));
  return out;
})();
// big tonal patches (weathering stains / lighter rock) so the face is not a uniform brick wall
const PATCHES = Array.from({ length: 30 }, (_, i) => {
  let x = -500 + hs(i, 91) * 2700; if (x > 520 && x < 1080) x += x < 800 ? -500 : 500;
  return { x, y: 1060 + hs(i, 92) * 1500, rx: 90 + hs(i, 93) * 220, ry: 40 + hs(i, 94) * 120, light: hs(i, 95) > 0.55 };
});
// ledges / chips catching light along the inner walls
const LEDGES: { x: number; y: number; w: number; side: -1 | 1 }[] = (() => {
  const a: { x: number; y: number; w: number; side: -1 | 1 }[] = [];
  for (let i = 0; i < 26; i++) { const y = 1110 + i * 62 + hs(i, 31) * 30; a.push({ x: wallLx(y) - 2, y, w: 10 + hs(i, 32) * 22, side: -1 }); }
  for (let i = 0; i < 26; i++) { const y = 1090 + i * 62 + hs(i, 33) * 30; a.push({ x: wallRx(y) + 2, y, w: 10 + hs(i, 34) * 22, side: 1 }); }
  return a;
})();

// far ridges
const ridge = (base: number, amp: number, sc: number, seed: number): V[] => { const a: V[] = [[XL - 200, 1300]]; for (let x = XL - 200; x <= XR + 200; x += 40) a.push([x, base - (noise1(x / sc, seed) * 0.5 + 0.5) * amp - noise1(x / (sc * 0.3), seed + 3) * amp * 0.16]); a.push([XR + 200, 1300]); return a; };
const RIDGE_FAR = ridge(760, 190, 300, 41), RIDGE_NEAR = ridge(900, 120, 210, 57);
const D_RIDGE_FAR = pth(RIDGE_FAR, true), D_RIDGE_NEAR = pth(RIDGE_NEAR, true);
const D_RIDGE_FAR_LINE = pth(RIDGE_FAR.slice(1, -1));
// floor + rubble
const FLOOR: V[] = (() => { const a: V[] = []; for (let x = 380; x <= 1220; x += 22) a.push([x, FLOOR_Y - 4 - Math.abs(noise1(x / 40, 91)) * 10]); return a; })();
const D_FLOOR = pth([...FLOOR, [1220, YB], [380, YB]], true);
const RUBBLE = Array.from({ length: 26 }, (_, i) => ({ x: 520 + hs(i, 41) * 560, y: FLOOR_Y + 2 + hs(i, 42) * 30, r: 4 + hs(i, 43) * 10 }));

// spikes: back row (smaller, foggier) + front row (tips at SPIKES_Y)
type Spike = { x: number; base: number; h: number; w: number; tilt: number; iron: boolean; stain: boolean };
const SPIKES_BACK: Spike[] = [], SPIKES_FRONT: Spike[] = [];
for (let i = 0, x = 538; x < 1068; i++, x += 26 + hs(i, 51) * 14) SPIKES_BACK.push({ x, base: FLOOR_Y + 4, h: 70 + hs(i, 52) * 30, w: 9 + hs(i, 53) * 4, tilt: (hs(i, 54) - 0.5) * 16, iron: hs(i, 55) > 0.5, stain: false });
for (let i = 0, x = 552; x < 1060; i++, x += 38 + hs(i, 61) * 12) {
  const tip = SPIKES_Y + (hs(i, 62) - 0.5) * 16;
  SPIKES_FRONT.push({ x, base: FLOOR_Y + 34, h: FLOOR_Y + 34 - tip, w: 14 + hs(i, 63) * 5, tilt: (hs(i, 64) - 0.5) * 14, iron: hs(i, 65) > 0.45, stain: hs(i, 66) > 0.62 });
}

// ===================================================================================================================== effort marks
const maxOver = (a: number, b: number, f: (t: number) => number) => { let m = -1e9; for (let s = a; s <= b; s += 2) m = Math.max(m, f(s)); return Math.max(m, f(b)); };
/** v5 timing of DISCIPLINE's groove */
export const DISC_GROOVE = { a: 525, b: LIP.break, x0: 330, x1: 520, s0: 30, s1: 93 } as const;
/** DISCIPLINE's front heel x on the left pillar while he is dragged (525-680): x 330 -> ~520.
 *  = 330 + 190 * clamp((max ropeShift over [525, min(t, 680)] - 30) / 63). His back heel groove ends at front + 34. */
export const discHeelFront = (t: number) => {
  const tt = loopT(t), g = DISC_GROOVE; if (tt < g.a) return g.x0;
  const M = maxOver(g.a, Math.min(tt, g.b), ropeShift);
  return g.x0 + (g.x1 - g.x0) * cl((M - g.s0) / (g.s1 - g.s0));
};
/** the LEFT team's front heels plough at the start while the RIGHT wins (0-92): x = HOME_X + 14 -> +18 toward the edge */
export const leftHeelFront = (who: "unfocused" | "discipline" | "motivation", t: number) => {
  const tt = loopT(t), x0 = HOME_X[who] + 14; if (tt < 0) return x0;
  const M = maxOver(0, Math.min(tt, 92), ropeShift);
  return x0 + 18 * cl((M - 32) / 16);
};
/** the RIGHT team's front heels plough while the left wins (100-180): x = HOME_X - 14 -> 30 px toward the edge */
export const rightHeelFront = (who: "overthinking" | "talent" | "excuses", t: number) => {
  const tt = loopT(t), x0 = HOME_X[who] - 14; if (tt < 100) return x0;
  const M = maxOver(100, Math.min(tt, 180), (s) => -ropeShift(s));
  return x0 - 30 * cl(M / 30);
};
/** TALENT's heel while he is dragged to the edge (880-905): x 1300 -> 1050 (he stops on the right lip at 905) */
export const talentDragHeel = (t: number) => lerp(1300, 1050, sm(880, 905, loopT(t)));
const LEFT_PLOUGH = ["unfocused", "discipline", "motivation"] as const;
const RIGHT_PLOUGH = ["overthinking", "talent", "excuses"] as const;

// ---- CRACK NETWORKS in the rock under bracing heels (side view: into the top band and down the upper face)
const DISC_HEAVES = [552, 568, 584, 600, 616, 632, 646, 658, 665, 672, 677];
const MOT_HEAVES = [818, 824, 838, 842, 846, 860, 864, 868];
const TAL_HEAVES = [826, 829, 832, 850, 853, 856, 884, 890, 896, 901, 905];
type Crack = { main: V[]; br: { pts: V[]; at: number }[]; surf: V[]; born: number; heaves: number[]; w: number; side: "L" | "R"; x: number };
const crackWalk = (p0: V, ang: number, len: number, seed: number, step = 7): V[] => {
  const a: V[] = [p0]; let [x, y] = p0, th = ang;
  for (let s = 0, i = 0; s < len; i++) {
    const st = step * (0.6 + hs(i, seed) * 0.9); s += st;
    th += (hs(i, seed + 1) - 0.5) * 0.6; th = lerp(th, ang, 0.4);     // jagged, but keeps a heading (rock, not glass)
    x += Math.cos(th) * st; y += Math.sin(th) * st; a.push([x, y]);
  }
  return a;
};
const mkCrack = (x: number, born: number, heaves: number[], lean: number, scale: number, seed: number, side: "L" | "R"): Crack => {
  const down = Math.PI / 2 - lean * (0.25 + hs(seed, 1) * 0.45);
  const L = (40 + hs(seed, 2) * 55) * scale;
  const main = crackWalk([x, TOP_Y + 1], down, L, seed * 7 + 3);
  const br: { pts: V[]; at: number }[] = [];
  const nb = 1 + Math.floor(hs(seed, 3) * 1.8);
  for (let j = 0; j < nb; j++) {
    const at = 0.22 + (j / nb) * 0.55 + hs(seed + j, 4) * 0.1;
    const p = main[Math.min(main.length - 1, Math.floor(at * (main.length - 1)))];
    const sideSign = (j % 2 ? 1 : -1) * (hs(seed + j, 5) > 0.2 ? 1 : -1);
    const pts = crackWalk(p, down + sideSign * (0.4 + hs(seed + j, 6) * 0.5), L * (0.22 + hs(seed + j, 7) * 0.3), seed * 13 + j * 5, 6);
    br.push({ pts, at });
    if (hs(seed + j, 8) > 0.75) { const q = pts[Math.floor(pts.length * 0.5)]; br.push({ pts: crackWalk(q, down - sideSign * 0.5, L * 0.18, seed * 17 + j, 5), at: Math.min(0.95, at + 0.2) }); }
  }
  // the surface crack runs along the top band (the ploughed direction)
  const sd = hs(seed, 9) > 0.35 ? lean : -lean;
  const surf: V[] = [[x, TOP_Y + 3]]; let sx = x;
  for (let i = 0; i < 5; i++) { sx += sd * (5 + hs(i, seed + 11) * 6) * scale; surf.push([sx, TOP_Y + 3 + hs(i, seed + 12) * 9]); }
  return { main, br, surf, born, heaves, w: 2.1 + hs(seed, 10) * 0.9 * scale, side, x };
};
const firstReach = (f: (s: number) => boolean, a: number, b: number) => { for (let s = a; s <= b; s++) if (f(s)) return s; return -1; };
const CRACKS: Crack[] = (() => {
  const out: Crack[] = [];
  // DISCIPLINE 540-680: seeds where either heel passes (front heel = discHeelFront, back heel = +34)
  for (let i = 0, x = 336; x <= 552; i++, x += 27 + hs(i, 201) * 10) {
    const s = firstReach((q) => discHeelFront(q) >= x - 3 || (x > 362 && discHeelFront(q) + 34 >= x - 3), DISC_GROOVE.a, LIP.break - 2);
    if (s < 0) continue;
    out.push(mkCrack(x, Math.max(540, s) + Math.floor(hs(i, 202) * 6), x <= 425 ? DISC_HEAVES.concat(MOT_HEAVES) : DISC_HEAVES, 1, 0.8 + hs(i, 203) * 0.5, 300 + i, "L"));
  }
  // MOTIVATION's heels during the struggle 818-872 (x 330-420)
  [352, 406].forEach((x, i) => out.push(mkCrack(x + hs(i, 211) * 6, 818 + Math.floor(hs(i, 212) * 20), MOT_HEAVES, 1, 0.85 + hs(i, 213) * 0.5, 400 + i, "L")));
  // TALENT: braced at ~1300 (826-856), then dragged to the right lip (880-905)
  [1308, 1292, 1277].forEach((x, i) => out.push(mkCrack(x, [826, 830, 850][i], TAL_HEAVES, -1, 0.9, 500 + i, "R")));
  for (let i = 0, x = 1258; x >= 1080; i++, x -= 34 + hs(i, 221) * 10) {
    const s = firstReach((q) => talentDragHeel(q) <= x + 2, 880, 905); if (s < 0) continue;
    out.push(mkCrack(x, s, TAL_HEAVES, -1, 0.7 + hs(i, 222) * 0.4, 520 + i, "R"));
  }
  // where he stops: the right lip cracks (bigger, running down the inner face)
  [1048, 1068, 1092].forEach((x, i) => out.push(mkCrack(x, 902 + i * 2, TAL_HEAVES.concat([908, 914, 922]), i < 1 ? 0.15 : -0.5, 1.2 + hs(i, 231) * 0.35, 560 + i, "R")));
  return out;
})();
const crackGrowth = (c: Crack, tt: number) => {
  if (tt < c.born) return 0;
  let g = 0.3 * eOut((tt - c.born) / 8) + 0.08 * cl((tt - c.born) / 120);
  for (const h of c.heaves) if (h >= c.born) g += (h >= 800 ? 0.1 : 0.055) * sm(h, h + 4, tt);
  return Math.min(1, g);
};
// chips / flakes popping off at every heave (at the heel)
type Burst = { s: number; x: number; dir: number; seed: number };
const BURSTS: Burst[] = [
  ...DISC_HEAVES.map((h, i) => ({ s: h, x: discHeelFront(h) + (i % 2 ? 34 : 0) + 4, dir: 1, seed: 700 + i })),
  ...MOT_HEAVES.map((h, i) => ({ s: h, x: 340 + hs(i, 241) * 76, dir: 1, seed: 720 + i })),
  ...TAL_HEAVES.map((h, i) => ({ s: h, x: (h < 870 ? 1290 + hs(i, 242) * 18 : talentDragHeel(h)) - 4, dir: -1, seed: 740 + i })),
];

type Puff = { s: number; x: number; y: number; r: number; dir: number; seed: number };
const PUFFS: Puff[] = (() => {
  const a: Puff[] = [];
  let prev = discHeelFront(DISC_GROOVE.a);
  for (let s = DISC_GROOVE.a + 4; s <= DISC_GROOVE.b; s += 4) { const f = discHeelFront(s); if (f - prev > 0.6) a.push({ s, x: f + 8, y: TOP_Y, r: 12 + (f - prev) * 2.2, dir: 1, seed: s }); prev = f; }
  LEFT_PLOUGH.forEach((w, j) => {
    let po = leftHeelFront(w, 0);
    for (let s = 6; s <= 92; s += 6) { const f = leftHeelFront(w, s); if (f - po > 0.4) a.push({ s: s + j, x: f + 8, y: TOP_Y, r: 10 + (f - po) * 3, dir: 1, seed: s + 1 + j * 50 }); po = f; }
  });
  RIGHT_PLOUGH.forEach((w, j) => {
    let po = rightHeelFront(w, 100);
    for (let s = 106; s <= 180; s += 6) { const f = rightHeelFront(w, s); if (po - f > 0.4) a.push({ s: s + j, x: f - 8, y: TOP_Y, r: 10 + (po - f) * 3, dir: -1, seed: s + 3 + j * 50 }); po = f; }
  });
  BURSTS.forEach((b) => a.push({ s: b.s, x: b.x + b.dir * 6, y: TOP_Y, r: 14, dir: b.dir, seed: b.seed }));
  for (let s = 868; s <= 884; s += 4) a.push({ s, x: lerp(1160, RIGHT_EDGE, sm(866, 884, s)) + 10, y: TOP_Y, r: 15, dir: -1, seed: s + 7 }); // overthinking dragged
  for (let s = 874; s <= 904; s += 5) a.push({ s, x: lerp(1440, RIGHT_EDGE, sm(872, 904, s)) + 10, y: TOP_Y, r: 15, dir: -1, seed: s + 9 }); // excuses dragged
  for (let s = 882; s <= 905; s += 3) a.push({ s, x: talentDragHeel(s) - 10, y: TOP_Y, r: 18, dir: -1, seed: s + 11 });          // talent ploughs
  a.push({ s: 905, x: 1052, y: TOP_Y, r: 34, dir: -1, seed: 905 });                                                          // he stops on the lip
  a.push({ s: 665, x: rightHeelFront("talent", 665) - 6, y: TOP_Y, r: 26, dir: 1, seed: 665 });                            // TALENT's show-off yank
  a.push({ s: LIP.break, x: 530, y: 1030, r: 44, dir: 1, seed: 495 }, { s: LIP.break + 2, x: 556, y: 1060, r: 34, dir: 1, seed: 496 }); // the lip breaks
  a.push({ s: 810, x: 405, y: TOP_Y, r: 34, dir: -1, seed: 600 });                                                          // the stomp
  return a;
})();

// ===================================================================================================================== defs
const lg = (id: string, y0: number, y1: number, stops: [number, string, number][], x?: [number, number]) => (
  <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={x ? x[0] : 0} y1={x ? 0 : y0} x2={x ? x[1] : 0} y2={x ? 0 : y1}>
    {stops.map(([o, c, a], i) => <stop key={i} offset={o} stopColor={c} stopOpacity={a} />)}
  </linearGradient>
);
const rgd = (id: string, stops: [number, string, number][]) => (
  <radialGradient id={id}>{stops.map(([o, c, a], i) => <stop key={i} offset={o} stopColor={c} stopOpacity={a} />)}</radialGradient>
);
export const WFWorldDefs: React.FC = () => (
  <defs>
    <clipPath id="wfw-pillars"><path d={D_PL} /><path d={D_PR} /></clipPath>
    <clipPath id="wfw-pl"><path d={D_PL} /></clipPath>
    <clipPath id="wfw-pr"><path d={D_PR} /></clipPath>
    <clipPath id="wfw-lip"><path d={pth(LIP_POLY, true)} /></clipPath>
    {lg("wfw-sky", -900, 1100, [[0, "#020308", 1], [0.38, "#060a16", 1], [0.7, "#0c1426", 1], [0.92, "#152039", 1], [1, "#18243f", 1]])}
    <clipPath id="wfw-gap"><path d={pth([[LEFT_EDGE, TOP_Y], ...WALL_L, ...WALL_R.slice().reverse()], true)} /></clipPath>
    {lg("wfw-rock", TOP_Y, 2900, [[0, "#48413a", 1], [0.02, "#38322c", 1], [0.12, "#29241f", 1], [0.3, "#181513", 1], [0.5, "#0d0c0c", 1], [0.85, "#0a0b0e", 1], [1, "#0c1016", 1]])}
    {lg("wfw-lipfill", TOP_Y, 1080, [[0, "#4c453d", 1], [0.4, "#3a342e", 1], [1, "#2f2a25", 1]])}
    {lg("wfw-topband", TOP_Y, TOP_Y + 15, [[0, "#80786d", 1], [0.25, "#5c554c", 1], [1, "#3b352f", 1]])}
    {lg("wfw-back", 960, 2700, [[0, "#0b1222", 0], [0.08, "#090e1a", 0.85], [0.25, "#05070c", 1], [0.7, "#040508", 1], [0.9, "#070b12", 1], [1, "#0d1522", 1]])}
    {lg("wfw-fog", 1300, 2650, [[0, "#6c82a6", 0], [0.4, "#6c82a6", 0.05], [0.75, "#6c82a6", 0.12], [0.92, "#7d97be", 0.14], [1, "#7d97be", 0.06]])}
    {lg("wfw-fogfront", 1500, 2560, [[0, "#7088ac", 0], [0.5, "#7088ac", 0.08], [0.8, "#7088ac", 0.1], [1, "#7088ac", 0]])}
    {lg("wfw-depthfog", 1500, 2700, [[0, "#5c6f90", 0], [0.6, "#5c6f90", 0.06], [1, "#6d88b4", 0.14]])}
    {lg("wfw-dawnhorizon", 0, 0, [[0, "#ffcf6a", 0.75], [0.25, "#ff9f4a", 0.4], [0.55, "#a05040", 0.12], [1, "#402030", 0]], [-300, 1500])}
    {lg("wfw-dawnfade", 300, 1040, [[0, "#fff", 0], [0.55, "#fff", 0.5], [1, "#fff", 1]])}
    <mask id="wfw-dawnmask" maskUnits="userSpaceOnUse" x={XL - 400} y={-1400} width={XR - XL + 800} height={2600}><rect x={XL - 400} y={300} width={XR - XL + 800} height={760} fill="url(#wfw-dawnfade)" /></mask>
    {rgd("wfw-patch", [[0, "#000", 0.2], [1, "#000", 0]])}
    {rgd("wfw-patchl", [[0, "#cbb89c", 0.05], [1, "#cbb89c", 0]])}
    {lg("wfw-floor", FLOOR_Y - 14, FLOOR_Y + 260, [[0, "#2a3546", 1], [0.12, "#161d28", 1], [1, "#06080b", 1]])}
    {lg("wfw-rimL", TOP_Y, 2700, [[0, "#b4cbec", 0.5], [0.3, "#b4cbec", 0.12], [0.6, "#b4cbec", 0.02], [0.88, "#9fbfe8", 0.25], [1, "#9fbfe8", 0.35]])}
    {lg("wfw-dawnface", TOP_Y, TOP_Y + 330, [[0, "#ffcf5a", 0.5], [0.25, "#ffa94a", 0.2], [1, "#ff9a3c", 0]])}
    {lg("wfw-coldface", TOP_Y, TOP_Y + 260, [[0, "#7da2d8", 0.22], [1, "#7da2d8", 0]])}
    {lg("wfw-dawnridge", 0, 0, [[0, "#ffd77a", 0.95], [0.35, "#ffb04a", 0.55], [0.7, "#ff9a3c", 0.12], [1, "#ff9a3c", 0]], [-400, 1300])}
    {lg("wfw-stake", 0, 0, [[0, "#2a2018", 1], [0.5, "#4a3a2a", 1], [0.55, "#62503a", 1], [1, "#3a2e22", 1]], [-1, 1])}
    {rgd("wfw-dawnsky", [[0, "#fff4cf", 0.95], [0.07, "#ffd77a", 0.8], [0.25, "#ffab4a", 0.45], [0.55, "#c0603c", 0.16], [0.8, "#4a2a3a", 0.05], [1, "#000", 0]])}
    {rgd("wfw-coldglow", [[0, "#a9c8f2", 0.55], [0.35, "#7ea3d6", 0.25], [0.7, "#4a6a9a", 0.07], [1, "#2a3a5a", 0]])}
    {rgd("wfw-fogblob", [[0, "#8ea4c6", 0.22], [0.6, "#8ea4c6", 0.07], [1, "#8ea4c6", 0]])}
    {rgd("wfw-puff", [[0, "#b9b0a2", 0.55], [0.55, "#a49b8e", 0.25], [1, "#a49b8e", 0]])}
    {rgd("wfw-puffcold", [[0, "#b8c6da", 0.6], [0.55, "#93a6c2", 0.25], [1, "#93a6c2", 0]])}
    {rgd("wfw-bloom", [[0, "#ffd77a", 0.5], [0.4, "#ffb04a", 0.16], [1, "#ff9a3c", 0]])}
    {rgd("wfw-star", [[0, "#ffffff", 1], [0.3, "#dfe8ff", 0.5], [1, "#dfe8ff", 0]])}
    {rgd("wfw-shadow", [[0, "#000", 0.6], [1, "#000", 0]])}
  </defs>
);

// ===================================================================================================================== sky
const STARS = Array.from({ length: 85 }, (_, i) => ({ x: -300 + hs(i, 1) * 2200, y: -520 + Math.pow(hs(i, 2), 1.25) * 1250, r: 0.8 + Math.pow(hs(i, 3), 3) * 2.4, b: 0.3 + hs(i, 4) * 0.7, ph: hs(i, 5) * 6.28 }));
const Sky: React.FC<{ tt: number; dawn: number }> = ({ tt, dawn }) => (
  <g>
    <rect x={XL - 400} y={-1400} width={XR - XL + 800} height={2600} fill="url(#wfw-sky)" />
    {/* a faint cold glow high right (moonlight off-screen) */}
    <ellipse cx={1500} cy={-260} rx={900} ry={700} fill="url(#wfw-coldglow)" opacity={0.16 * (1 - dawn * 0.6)} />
    {STARS.map((s, i) => {
      if (s.y > 900) return null;
      const fade = 1 - dawn * cl(1.25 - (s.x + 300) / 1600); // the dawn eats the stars on the left first
      const o = s.b * (0.72 + 0.28 * Math.sin(tt * 0.13 + s.ph)) * fade * cl((900 - s.y) / 250);
      if (o < 0.03) return null;
      return s.r > 2 ? <circle key={i} cx={s.x} cy={s.y} r={s.r * 3} fill="url(#wfw-star)" opacity={o} /> : <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#e6ecff" opacity={o} />;
    })}
    {dawn > 0.001 && <g opacity={dawn}>
      <ellipse cx={-120} cy={980} rx={2000} ry={1300} fill="url(#wfw-dawnsky)" />
      <rect x={XL - 400} y={300} width={XR - XL + 800} height={760} fill="url(#wfw-dawnhorizon)" mask="url(#wfw-dawnmask)" />
      <ellipse cx={40} cy={900} rx={620} ry={210} fill="url(#wfw-bloom)" opacity={1} />
    </g>}
    <path d={D_RIDGE_FAR} fill="#0f1626" />
    {dawn > 0.001 && <path d={D_RIDGE_FAR} fill="url(#wfw-dawnridge)" opacity={0.16 * dawn} />}
    {dawn > 0.001 && <path d={D_RIDGE_FAR_LINE} fill="none" stroke="url(#wfw-dawnridge)" strokeWidth={2.6} opacity={dawn} />}
    <path d={D_RIDGE_NEAR} fill="#0a0f1a" />
    {dawn > 0.001 && <path d={D_RIDGE_NEAR} fill="url(#wfw-dawnridge)" opacity={0.07 * dawn} />}
  </g>
);

// ===================================================================================================================== chasm
const Chasm: React.FC<{ tt: number }> = ({ tt }) => (
  <g>
    {/* no back wall: the gap falls away into darkness (the far ridges sink into it) */}
    <rect x={380} y={960} width={840} height={YB - 960} fill="url(#wfw-back)" />
    {/* the pillars' far side faces, seen receding into the dark (depth cue next to each inner wall) */}
    <path d={pth([[LEFT_EDGE - 6, 1010], [LEFT_EDGE + 40, 1060], [LEFT_EDGE + 46, 2660], [LEFT_EDGE - 40, 2700]], true)} fill="#0c0d10" opacity={0.85} />
    <path d={pth([[RIGHT_EDGE + 6, 1010], [RIGHT_EDGE - 36, 1060], [RIGHT_EDGE - 6, 2660], [RIGHT_EDGE + 40, 2700]], true)} fill="#0c0d10" opacity={0.85} />
    <rect x={380} y={1300} width={840} height={1400} fill="url(#wfw-fog)" />
    {[1700, 1980, 2260, 2470].map((y, i) => {
      const cx = 800 + Math.sin(tt * 0.011 + i * 1.9) * 60 + (i % 2 ? 50 : -50);
      return <ellipse key={i} cx={cx} cy={y} rx={380 + i * 30} ry={110 + i * 20} fill="url(#wfw-fogblob)" opacity={0.35 + 0.18 * i} />;
    })}
    {/* cold light from below: the spikes are lit from behind */}
    <ellipse cx={800} cy={FLOOR_Y - 30} rx={480} ry={260} fill="url(#wfw-coldglow)" />
    <path d={D_FLOOR} fill="url(#wfw-floor)" />
  </g>
);

const SpikeG: React.FC<{ s: Spike; back?: boolean }> = ({ s, back }) => {
  const pts: V[] = s.iron
    ? [[-s.w * 0.75, 0], [-s.w * 0.5, -s.h * 0.5], [0, -s.h], [s.w * 0.5, -s.h * 0.5], [s.w * 0.75, 0]]
    : [[-s.w, 0], [-s.w * 0.95, -s.h * 0.62], [-s.w * 0.25, -s.h * 0.9], [0, -s.h], [s.w * 0.3, -s.h * 0.88], [s.w * 0.95, -s.h * 0.62], [s.w, 0]];
  const fill = back ? (s.iron ? "#1a2029" : "#211b16") : (s.iron ? "#272d36" : "url(#wfw-stake)");
  return (
    <g transform={`translate(${n1(s.x)} ${n1(s.base)}) rotate(${n1(s.tilt)})`}>
      <path d={pth(pts, true)} fill={fill} />
      {!back && s.iron && <path d={pth([[0, 0], [0, -s.h], [s.w * 0.5, -s.h * 0.5], [s.w * 0.75, 0]], true)} fill="#3c4551" />}
      {!back && <>
        {/* lit edges from the cold light behind */}
        <path d={pth([[-s.w * (s.iron ? 0.75 : 1), 0], [s.iron ? -s.w * 0.5 : -s.w * 0.95, -s.h * (s.iron ? 0.5 : 0.62)], [0, -s.h]])} fill="none" stroke="#b9d0f0" strokeWidth={1.3} opacity={0.45} />
        <path d={pth([[0, -s.h], [s.iron ? s.w * 0.5 : s.w * 0.95, -s.h * (s.iron ? 0.5 : 0.62)], [s.w * (s.iron ? 0.75 : 1), 0]])} fill="none" stroke="#9fb8dc" strokeWidth={1} opacity={0.25} />
        {s.iron && <path d={`M0 ${n1(-s.h)} L${n1(s.w * 0.1)} ${n1(-s.h * 0.3)}`} stroke="#d9e6f8" strokeWidth={1} opacity={0.35} />}
        {!s.iron && [0.3, 0.42].map((u, j) => <path key={j} d={`M${n1(-s.w * 0.95)} ${n1(-s.h * u)} L${n1(s.w * 0.95)} ${n1(-s.h * u + 3)}`} stroke="#1a130d" strokeWidth={2.2} opacity={0.8} />)}
        <circle cx={0} cy={-s.h + 1.5} r={1.4} fill="#e8f0ff" opacity={0.7} />
        {s.stain && <path d={pth([[0, -s.h], [s.w * 0.22, -s.h * 0.82], [s.w * 0.05, -s.h * 0.74], [-s.w * 0.25, -s.h * 0.84]], true)} fill={BLOOD} opacity={0.5} />}
      </>}
      {back && <path d={pth(pts, true)} fill="#5c6f90" opacity={0.22} />}
      <rect x={-s.w - 3} y={-3} width={s.w * 2 + 6} height={8} rx={3} fill="#0b0e13" opacity={back ? 0.4 : 0.8} />
    </g>
  );
};
const Spikes: React.FC = () => (
  <g>
    {SPIKES_BACK.map((s, i) => <SpikeG key={`b${i}`} s={s} back />)}
    {RUBBLE.map((r, i) => <ellipse key={`r${i}`} cx={r.x} cy={r.y} rx={r.r} ry={r.r * 0.55} fill="#151b24" />)}
    {RUBBLE.map((r, i) => <ellipse key={`rh${i}`} cx={r.x - r.r * 0.2} cy={r.y - r.r * 0.25} rx={r.r * 0.6} ry={r.r * 0.22} fill="#5d7090" opacity={0.25} />)}
    {SPIKES_FRONT.map((s, i) => <SpikeG key={`f${i}`} s={s} />)}
  </g>
);

// ===================================================================================================================== pillars
const Pillars: React.FC<{ tt: number; dawn: number }> = ({ tt, dawn }) => (
  <g>
    <path d={D_PL} fill="url(#wfw-rock)" />
    <path d={D_PR} fill="url(#wfw-rock)" />
    <g clipPath="url(#wfw-pillars)">
      {D_BANDS.map((d, i) => <path key={`b${i}`} d={d} fill="#d8c8b0" opacity={0.03} />)}
      {PATCHES.map((p, i) => <ellipse key={`p${i}`} cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} fill={p.light ? "url(#wfw-patchl)" : "url(#wfw-patch)"} />)}
      {D_STRATA.map((d, i) => <path key={`s${i}`} d={d} fill="none" stroke="#000" strokeWidth={2.6} opacity={0.42} />)}
      {D_STRATA.map((d, i) => <path key={`sh${i}`} d={d} fill="none" stroke="#b8a890" strokeWidth={1} opacity={0.07} transform="translate(0 3)" />)}
      {D_JOINTS.map((d, i) => <path key={`j${i}`} d={d} fill="none" stroke="#000" strokeWidth={1.8} opacity={0.4} />)}
      {D_JOINTS.map((d, i) => <path key={`jh${i}`} d={d} fill="none" stroke="#b8a890" strokeWidth={0.9} opacity={0.06} transform="translate(2 0)" />)}
      {D_CRACKS.map((c, i) => <path key={`c${i}`} d={c.d} fill="none" stroke="#030303" strokeWidth={c.w} strokeLinejoin="round" opacity={0.7} />)}
      {D_CRACKS.map((c, i) => <path key={`ch${i}`} d={c.d} fill="none" stroke="#a89880" strokeWidth={0.8} opacity={0.08} transform="translate(1.6 0.6)" />)}
      {/* depth fog + the cold light from the chasm floor creeping up the inner faces */}
      <rect x={XL} y={1400} width={XR - XL} height={1400} fill="url(#wfw-depthfog)" />
      <ellipse cx={800} cy={FLOOR_Y - 60} rx={640} ry={420} fill="url(#wfw-coldglow)" opacity={0.55} />
      {/* top surface band (the top face seen a little from above) */}
      <rect x={XL} y={TOP_Y} width={XR - XL} height={15} fill="url(#wfw-topband)" />
      {/* night: cool moonlit tops; dawn: the LEFT top floods gold, the right stays cold */}
      <rect x={XR > 0 ? RIGHT_EDGE - 10 : 0} y={TOP_Y} width={XR - RIGHT_EDGE + 10} height={260} fill="url(#wfw-coldface)" opacity={0.6 + 0.4 * dawn} />
      <rect x={XL} y={TOP_Y} width={LEFT_EDGE - XL + 20} height={260} fill="url(#wfw-coldface)" opacity={0.6 * (1 - dawn)} />
      {dawn > 0.001 && <rect x={XL} y={TOP_Y} width={LEFT_EDGE - XL + 20} height={340} fill="url(#wfw-dawnface)" opacity={dawn} />}
      {dawn > 0.001 && <rect x={XL} y={TOP_Y} width={LEFT_EDGE - XL + 20} height={15} fill={GOLD} opacity={0.38 * dawn} />}
    </g>
    {/* inner wall rims */}
    <path d={pth(WALL_L)} fill="none" stroke="url(#wfw-rimL)" strokeWidth={2.4} />
    <path d={pth(WALL_R)} fill="none" stroke="url(#wfw-rimL)" strokeWidth={2.4} />
    {LEDGES.map((l, i) => (
      <path key={i} d={`M${n1(l.x)} ${n1(l.y)} L${n1(l.x - l.side * l.w)} ${n1(l.y + 2)}`} stroke="#9fb6d8" strokeWidth={1.2} opacity={0.18 * cl(1 - (l.y - 1100) / 1500) + 0.05} />
    ))}
    {/* the top edge line */}
    <path d={`M${XL} ${TOP_Y} L${LIP.x0} ${TOP_Y}`} stroke="#a3abb8" strokeWidth={2} opacity={0.65 * (1 - dawn)} />
    {dawn > 0.001 && <path d={`M${XL} ${TOP_Y} L${LIP.x0} ${TOP_Y}`} stroke="#ffe09a" strokeWidth={2.4} opacity={dawn} />}
    <path d={`M${RIGHT_EDGE} ${TOP_Y} L${XR} ${TOP_Y}`} stroke="#a3b4cf" strokeWidth={2} opacity={0.65} />
    {/* small loose stones far from the figures */}
    {[[-60, 7], [-20, 4], [1560, 6], [1620, 9], [1690, 5], [760 - 1200, 5]].map(([x, r], i) => (
      <g key={`st${i}`}><ellipse cx={x} cy={TOP_Y - r * 0.45} rx={r} ry={r * 0.6} fill="#3e3832" /><path d={`M${x - r * 0.7} ${TOP_Y - r * 0.7} q${r * 0.7} ${-r * 0.6} ${r * 1.3} 0`} stroke="#9a9286" strokeWidth={1} fill="none" opacity={0.5} /></g>
    ))}
    {/* break face after the lip fell */}
    {tt >= LIP.break && <g>
      <path d={pth([...BREAK, [BREAK[6][0] - 10, BREAK[6][1] + 2], [532, 1056], [520, 1046], [512, 1028], [503, 1012], [LIP.x0 - 4, TOP_Y]], true)} fill="#4e463e" opacity={0.75} />
      <path d={pth(BREAK)} fill="none" stroke="#8c8276" strokeWidth={1.6} opacity={0.6} />
    </g>}
  </g>
);

// ===================================================================================================================== grooves (side view: dark furrows in the top band, a dirt mound ahead)
const Groove: React.FC<{ x0: number; x1: number; y: number; seed: number; red: number; clip?: [number, number] }> = ({ x0, x1, y, seed, red, clip }) => {
  if (Math.abs(x1 - x0) < 1) return null;
  const lo = Math.min(x0, x1), hi = Math.max(x0, x1), dir = Math.sign(x1 - x0);
  const ca = clip ? clip[0] : -1e9, cb = clip ? clip[1] : 1e9;
  const a = Math.max(lo, ca), b = Math.min(hi, cb);
  if (b - a < 0.5) return null;
  const pts: V[] = []; for (let x = a; x <= b; x += 6) pts.push([x, y + noise1(x / 14, seed) * 0.8]); pts.push([b, y]);
  const head = x1, showHead = head >= ca && head <= cb;
  return (
    <g>
      <path d={pth(pts)} stroke="#0a0807" strokeWidth={3.4} strokeLinecap="round" opacity={0.85} fill="none" />
      <path d={pth(pts.map(([x, yy]) => [x, yy - 2.2] as V))} stroke="#a59a8a" strokeWidth={0.9} opacity={0.4} fill="none" />
      {/* crumbs along the groove */}
      {Array.from({ length: Math.floor((b - a) / 9) }, (_, i) => { const x = a + 4 + i * 9 + hs(i, seed) * 4; return <circle key={i} cx={x} cy={TOP_Y - 0.6 + hs(i, seed + 1) * 1.5} r={0.8 + hs(i, seed + 2) * 1.1} fill="#7a7064" />; })}
      {/* faint red scrape marks (rope burn / skin) */}
      {red > 0.01 && Array.from({ length: Math.floor((b - a) / 16) }, (_, i) => {
        const x = a + 6 + i * 16 + hs(i, seed + 7) * 8; const fresh = cl((Math.abs(head - x)) / 24);
        return <path key={`r${i}`} d={`M${n1(x)} ${n1(y - 0.6)} l${n1(dir * (5 + hs(i, seed + 8) * 6))} ${n1(0.6 + hs(i, seed + 9))}`} stroke={BLOOD} strokeWidth={1.6} strokeLinecap="round" opacity={0.65 * red * fresh} />;
      })}
      {/* the dirt pushed ahead of the heel */}
      {showHead && <path d={`M${n1(head - dir * 10)} ${TOP_Y} q${n1(dir * 7)} -7 ${n1(dir * 14)} -1 l${n1(dir * 4)} 1 Z`} fill="#5c544a" />}
      {showHead && <path d={`M${n1(head - dir * 8)} ${TOP_Y - 2} q${n1(dir * 6)} -5 ${n1(dir * 11)} -2`} stroke="#a3988a" strokeWidth={0.9} fill="none" opacity={0.6} />}
    </g>
  );
};
const DragMark: React.FC<{ x0: number; x1: number; o: number }> = ({ x0, x1, o }) => o > 0.01 && Math.abs(x1 - x0) > 1
  ? <path d={`M${n1(x0)} ${TOP_Y + 6} L${n1(x1)} ${TOP_Y + 6}`} stroke="#0a0807" strokeWidth={5} opacity={0.4 * o} strokeLinecap="round" /> : null;

const Grooves: React.FC<{ tt: number; side: "main" | "lip" }> = ({ tt, side }) => {
  const clip: [number, number] = side === "main" ? [-1e9, LIP.x0] : [LIP.x0, LIP.x1];
  const out: React.ReactNode[] = [];
  if (side === "main" && tt >= 0) LEFT_PLOUGH.forEach((w, j) => {
    const x0 = HOME_X[w] + 14, f = leftHeelFront(w, tt);
    out.push(<Groove key={`l${j}`} x0={x0} x1={f} y={TOP_Y + 4 + (j % 2) * 5} seed={20 + j} red={0} />);
  });
  if (tt >= DISC_GROOVE.a) {
    const f = discHeelFront(tt), red = sm(580, 610, tt);
    out.push(<Groove key="d1" x0={DISC_GROOVE.x0} x1={f} y={TOP_Y + 4} seed={3} red={red} clip={clip} />);
    out.push(<Groove key="d2" x0={DISC_GROOVE.x0 + 32} x1={Math.min(f + 34, LIP.x1 - 4)} y={TOP_Y + 9} seed={5} red={red} clip={clip} />);
  }
  if (side === "main" && tt >= 100) RIGHT_PLOUGH.forEach((w, j) => {
    const x0 = HOME_X[w] - 14, f = rightHeelFront(w, tt);
    out.push(<Groove key={`r${j}`} x0={x0} x1={f} y={TOP_Y + 4 + (j % 2) * 5} seed={8 + j} red={0} />);
  });
  if (side === "main" && tt >= 880) {
    const f = talentDragHeel(tt);
    out.push(<Groove key="t1" x0={1300} x1={f} y={TOP_Y + 4} seed={31} red={0} />);
    out.push(<Groove key="t2" x0={1326} x1={f + 26} y={TOP_Y + 9} seed={32} red={0} />);
  }
  if (side === "main" && tt >= 866) out.push(<DragMark key="od" x0={1160} x1={lerp(1160, RIGHT_EDGE, sm(866, 884, tt))} o={1} />);
  if (side === "main" && tt >= 872) out.push(<DragMark key="ed" x0={1440} x1={lerp(1440, RIGHT_EDGE, sm(872, 904, tt))} o={1} />);
  return <g>{out}</g>;
};
/** one crack: a soft dark halo (reads at the wide), a light upper edge, the dark split */
const CrackG: React.FC<{ c: Crack; g: number }> = ({ c, g }) => {
  const segs: { pts: V[]; w: number }[] = [{ pts: partial(c.main, g), w: c.w }];
  c.br.forEach((b) => { if (g > b.at) segs.push({ pts: partial(b.pts, (g - b.at) / (1 - b.at)), w: c.w * 0.5 }); });
  segs.push({ pts: partial(c.surf, Math.min(1, g * 1.6)), w: c.w * 0.7 });
  const ok = segs.filter((s) => s.pts.length > 1);
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      {ok.map((s, i) => <path key={`h${i}`} d={pth(s.pts)} stroke="#000" strokeWidth={s.w + 2.5} opacity={0.16} />)}
      {ok.map((s, i) => <path key={`l${i}`} d={pth(s.pts)} stroke="#c2b6a2" strokeWidth={1.1} opacity={0.5} transform="translate(-0.7 -1.3)" />)}
      {ok.map((s, i) => <path key={`d${i}`} d={pth(s.pts)} stroke="#050403" strokeWidth={s.w} opacity={0.92} />)}
    </g>
  );
};
const Cracks: React.FC<{ tt: number; side: "L" | "R" }> = ({ tt, side }) => (
  <g>{CRACKS.map((c, i) => { if (c.side !== side) return null; const g = crackGrowth(c, tt); return g > 0.01 ? <CrackG key={i} c={c} g={g} /> : null; })}</g>
);

// ===================================================================================================================== SIT_ROCK
const SR_PTS: V[] = (() => { const a: V[] = []; const cx = SIT_ROCK.x, top = SIT_ROCK.top; const N = 14; for (let i = 0; i <= N; i++) { const u = i / N, ang = Math.PI * (1 + u); const rx = 64, ry = (TOP_Y + 6 - top) * 1.0; a.push([cx + Math.cos(ang) * rx * (0.92 + hs(i, 71) * 0.12), TOP_Y + 6 + Math.sin(ang) * ry * (0.9 + hs(i, 72) * 0.14) * (Math.abs(Math.cos(ang)) < 0.5 ? 1 : 0.95)]); } return a; })();
const SitRock: React.FC<{ dawn: number }> = ({ dawn }) => {
  const cx = SIT_ROCK.x, top = SIT_ROCK.top;
  return (
    <g>
      <ellipse cx={cx + 6} cy={TOP_Y + 2} rx={86} ry={7} fill="url(#wfw-shadow)" />
      <path d={pth(SR_PTS, true)} fill="url(#wfw-lipfill)" />
      <path d={`M${cx - 54} ${top + 26} Q${cx} ${top + 18} ${cx + 56} ${top + 30}`} stroke="#000" strokeWidth={1.8} opacity={0.4} fill="none" />
      <path d={`M${cx + 12} ${top + 4} l-4 12 l5 9 l-3 12`} stroke="#000" strokeWidth={1.6} opacity={0.55} fill="none" />
      <path d={pth(SR_PTS.slice(3, 12))} fill="none" stroke="#a7aebb" strokeWidth={1.6} opacity={0.5 * (1 - dawn)} />
      {dawn > 0.001 && <path d={pth(SR_PTS.slice(2, 10))} fill="none" stroke="#ffd77a" strokeWidth={2.2} opacity={dawn} />}
      {dawn > 0.001 && <path d={pth(SR_PTS, true)} fill={GOLD} opacity={0.12 * dawn} />}
    </g>
  );
};

// ===================================================================================================================== the LIP
const LIP_K_FALL = (k: number) => 0.55 * k * k;
const lipLand = Math.sqrt((2600 - LIP_C[1]) / 0.55);
const lipXform = (tt: number) => {
  if (tt < LIP.break - 12) return "";
  if (tt < LIP.break) { const a = sm(LIP.break - 12, LIP.break, tt) * 1.4; return `translate(${n1((hash(tt * 3.7) * 2 - 1) * a)} ${n1(hash(tt * 5.1) * a * 0.6)})`; }
  const k = Math.min(tt - LIP.break, lipLand);
  const dx = 1.5 * k + 0.004 * k * k, dy = LIP_K_FALL(k), rot = 2.4 * k + 0.05 * k * k;
  return `translate(${n1(dx)} ${n1(dy)}) rotate(${n1(rot)} ${LIP_C[0]} ${LIP_C[1]})`;
};
const Lip: React.FC<{ tt: number }> = ({ tt }) => {
  const k = tt >= LIP.break ? Math.min(tt - LIP.break, lipLand) : 0;
  const depth = cl(LIP_K_FALL(k) / 1500);
  return (
    <g transform={lipXform(tt)}>
      <path d={pth(LIP_POLY, true)} fill="url(#wfw-lipfill)" />
      <g clipPath="url(#wfw-lip)">
        <rect x={LIP.x0 - 4} y={TOP_Y} width={80} height={15} fill="url(#wfw-topband)" />
        <rect x={LIP.x0 - 4} y={TOP_Y} width={80} height={120} fill="url(#wfw-coldface)" opacity={0.6} />
        {[0, 1, 2].map((k2) => <path key={k2} d={D_STRATA[k2]} fill="none" stroke="#000" strokeWidth={2.4} opacity={0.42} />)}
        <path d="M548 1015 l3 14 l-4 10 l5 12" stroke="#000" strokeWidth={1.5} fill="none" opacity={0.6} />
        {tt < LIP.break + 2 && <Grooves tt={tt} side="lip" />}
        <Cracks tt={tt} side="L" />
      </g>
      <path d={pth(LIP_OUT.slice(1))} fill="none" stroke="#b4cbec" strokeWidth={2} opacity={0.22} />
      <path d={`M${LIP.x0} ${TOP_Y} L${LIP.x1} ${TOP_Y}`} stroke="#a3abb8" strokeWidth={2} opacity={0.65} />
      {depth > 0.01 && <path d={pth(LIP_POLY, true)} fill="#06080c" opacity={0.7 * depth} />}
    </g>
  );
};
/** partial polyline (fraction u of the length) */
const partial = (a: V[], u: number): V[] => {
  const L: number[] = [0]; for (let i = 1; i < a.length; i++) L.push(L[i - 1] + Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]));
  const target = L[L.length - 1] * cl(u), out: V[] = [a[0]];
  for (let i = 1; i < a.length; i++) { if (L[i] <= target) { out.push(a[i]); continue; } const f = (target - L[i - 1]) / (L[i] - L[i - 1]); out.push([lerp(a[i - 1][0], a[i][0], f), lerp(a[i - 1][1], a[i][1], f)]); break; }
  return out;
};
const CRACK_MAIN: V[] = BREAK.map(([x, y], i) => [x + (i % 2 ? 1.5 : -1), y] as V);
const CRACK_BR1: V[] = [[517, 1022], [530, 1018], [540, 1024], [552, 1020]];
const CRACK_BR2: V[] = [[532, 1049], [526, 1062], [530, 1074], [524, 1090]];
const LipCrack: React.FC<{ tt: number }> = ({ tt }) => {
  if (tt < LIP.break - 60 || tt >= LIP.break) return null;
  const grow = sm(LIP.break - 12, LIP.break, tt), hair = 0.35 + 0.65 * grow;
  const u = 0.35 + 0.65 * grow;
  return (
    <g>
      <path d={pth(partial(CRACK_MAIN, u))} fill="none" stroke="#020202" strokeWidth={1 + 1.8 * grow} strokeLinejoin="round" opacity={0.55 + 0.4 * grow} />
      <path d={pth(partial(CRACK_MAIN, u))} fill="none" stroke="#b9ad9a" strokeWidth={0.8} opacity={0.25 * hair} transform="translate(1.5 0.5)" />
      {grow > 0.05 && <path d={pth(partial(CRACK_BR1, grow))} fill="none" stroke="#020202" strokeWidth={1.4} opacity={0.8} />}
      {grow > 0.25 && <path d={pth(partial(CRACK_BR2, (grow - 0.25) / 0.75))} fill="none" stroke="#020202" strokeWidth={1.4} opacity={0.8} />}
    </g>
  );
};

// ===================================================================================================================== WorldBack
export const WorldBack: React.FC<{ t: number }> = ({ t }) => {
  const tt = loopT(t);
  const dawn = sm(B.dawn[0], B.dawn[1], tt);
  return (
    <g>
      <Sky tt={tt} dawn={dawn} />
      <Chasm tt={tt} />
      <Spikes />
      <Pillars tt={tt} dawn={dawn} />
      <Grooves tt={tt} side="main" />
      <SitRock dawn={dawn} />
      <Lip tt={tt} />
      <LipCrack tt={tt} />
      <g clipPath="url(#wfw-pl)"><Cracks tt={tt} side="L" /></g>
      <g clipPath="url(#wfw-pr)"><Cracks tt={tt} side="R" /></g>
    </g>
  );
};

// ===================================================================================================================== particles (WorldFront)
type Part = { s: number; x0: number; y0: number; vx: number; vy: number; g: number; r: number; land: number; seed: number; spin: number };
const mkParts = (n: number, a: number, b: number, xa: number, xb: number, vxa: number, vxb: number, ra: number, rb: number, seed: number, y0 = TOP_Y + 1, pow = 1): Part[] =>
  Array.from({ length: n }, (_, i) => ({
    s: a + (b - a) * Math.pow((i + hs(i, seed) * 0.8) / n, pow), x0: lerp(xa, xb, hs(i, seed + 1)), y0: y0 + hs(i, seed + 2) * 4,
    vx: lerp(vxa, vxb, hs(i, seed + 3)), vy: -0.6 + hs(i, seed + 4) * 1.8, g: 0.9 + hs(i, seed + 5) * 0.2,
    r: lerp(ra, rb, Math.pow(hs(i, seed + 6), 2.2)), land: SPIKES_Y + 10 + hs(i, seed + 7) * 80, seed: seed * 1000 + i, spin: (hs(i, seed + 8) - 0.5) * 30,
  }));
const PEBBLES: Part[] = [
  ...mkParts(9, 474, 490, 548, 572, 0.3, 1.6, 1.2, 4, 21),        // UNFOCUSED steps off (480)
  ...mkParts(6, 640, 668, 550, 572, 0.2, 1.2, 1.0, 3.0, 23),      // DISCIPLINE's heels near the edge
  ...mkParts(10, 668, LIP.break, 552, 574, 0.2, 1.2, 1.0, 3.2, 25), // the lip cracks
  ...mkParts(20, LIP.break + 2, 800, 506, 560, 0.1, 1.2, 1.0, 3.6, 27), // crumbs off the fresh break while he hangs/climbs
  ...mkParts(7, 872, 884, 1030, 1048, -1.6, -0.3, 1.2, 4, 29),    // OVERTHINKING over the edge (~878)
  ...mkParts(7, 892, 904, 1030, 1048, -1.6, -0.3, 1.2, 4, 31),    // EXCUSES over the edge (~898)
  ...mkParts(12, 902, 930, 1034, 1060, -1.4, -0.2, 1.0, 4.4, 33), // TALENT stops on the cracking lip (905)
];
const Chips: React.FC<{ tt: number }> = ({ tt }) => (
  <g>
    {BURSTS.map((b, i) => {
      const k = tt - b.s; if (k < 0 || k > 20) return null;
      return Array.from({ length: 5 }, (_, j) => {
        const vx = b.dir * (0.3 + hs(j, b.seed) * 2.2) + (hs(j, b.seed + 1) - 0.5) * 0.8, vy = -(1.4 + hs(j, b.seed + 2) * 2.6), r = 1.1 + hs(j, b.seed + 3) * 1.7;
        const x = b.x + (hs(j, b.seed + 4) - 0.5) * 10 + vx * k; let y = TOP_Y - 1 + vy * k + 0.3 * k * k;
        if ((x < LEFT_EDGE || x > RIGHT_EDGE) && y > TOP_Y - r) y = TOP_Y - r;
        return (
          <g key={`${i}-${j}`} transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(k * 25 * (hs(j, b.seed + 5) - 0.5))})`} opacity={1 - Math.pow(k / 20, 2)}>
            <path d={`M${n1(-r)} ${n1(r * 0.4)} L${n1(-r * 0.2)} ${n1(-r * 0.8)} L${n1(r)} ${n1(-r * 0.1)} L${n1(r * 0.3)} ${n1(r * 0.7)} Z`} fill="#a59a88" />
            <path d={`M${n1(r * 0.3)} ${n1(r * 0.7)} L${n1(r)} ${n1(-r * 0.1)}`} stroke="#3a332c" strokeWidth={0.9} />
          </g>
        );
      });
    })}
  </g>
);
const FRAGS: Part[] = Array.from({ length: 18 }, (_, i) => ({
  s: LIP.break + hs(i, 41) * 5, x0: 506 + hs(i, 42) * 64, y0: 1000 + hs(i, 43) * 70, vx: -0.4 + hs(i, 44) * 2.4, vy: -2 + hs(i, 45) * 2.6,
  g: 1.05, r: 2.5 + Math.pow(hs(i, 46), 1.8) * 8, land: SPIKES_Y + 20 + hs(i, 47) * 60, seed: 5000 + i, spin: (hs(i, 48) - 0.5) * 40,
}));
const stonePts = (r: number, seed: number) => Array.from({ length: 6 }, (_, j) => { const a = (j / 6) * Math.PI * 2; const rr = r * (0.68 + hs(j, seed) * 0.42); return [Math.cos(a) * rr, Math.sin(a) * rr * 0.85] as V; });
const Stone: React.FC<{ x: number; y: number; r: number; rot: number; seed: number; vx: number; vy: number; dim: number }> = ({ x, y, r, rot, seed, vx, vy, dim }) => {
  const sp = Math.hypot(vx, vy), L = Math.min(sp * 2.2, 60);
  const lit = r > 2.4;
  return (
    <g opacity={1 - 0.45 * dim}>
      {L > 3 && <path d={`M${n1(x - (vx / sp) * L)} ${n1(y - (vy / sp) * L)} L${n1(x)} ${n1(y)}`} stroke="#9c9184" strokeWidth={Math.max(0.8, r * 0.8)} strokeLinecap="round" opacity={0.28} />}
      {lit ? (
        <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(rot)})`}>
          <path d={pth(stonePts(r, seed), true)} fill="#4f4840" />
          <path d={pth(stonePts(r, seed).slice(3), false)} fill="none" stroke="#b9ae9e" strokeWidth={1} opacity={0.8} />
        </g>
      ) : <circle cx={x} cy={y} r={r} fill="#8d8378" />}
    </g>
  );
};
const drawParts = (parts: Part[], tt: number, keyp: string) => parts.map((p, i) => {
  const k = tt - p.s; if (k < 0) return null;
  const y = p.y0 + p.vy * k + 0.5 * p.g * k * k; if (y > p.land) return null;
  const x = p.x0 + p.vx * k;
  return <Stone key={keyp + i} x={x} y={y} r={p.r} rot={p.spin * k} seed={p.seed} vx={p.vx} vy={p.vy + p.g * k} dim={cl((y - 1300) / 1200)} />;
});
const Puffs: React.FC<{ tt: number }> = ({ tt }) => (
  <g>
    {PUFFS.map((p, i) => {
      const k = tt - p.s; const life = p.r > 30 ? 28 : 20; if (k < 0 || k > life) return null;
      const u = k / life, R = p.r * (0.35 + 0.9 * eOut(u)), o = (1 - u) * (1 - u);
      const cold = p.y > 1500;
      return (
        <g key={i} opacity={o}>
          {[0, 1, 2].map((j) => <circle key={j} cx={p.x + p.dir * (j - 0.6) * R * 0.55 + p.dir * u * 10} cy={p.y - R * (0.25 + 0.15 * j) - u * 8} r={R * (0.75 - j * 0.12) * (0.9 + hs(j, p.seed) * 0.2)} fill={cold ? "url(#wfw-puffcold)" : "url(#wfw-puff)"} />)}
        </g>
      );
    })}
  </g>
);

// ===================================================================================================================== WorldFront
export const WorldFront: React.FC<{ t: number }> = ({ t }) => {
  const tt = loopT(t);
  return (
    <g>
      {drawParts(PEBBLES, tt, "pb")}
      {tt >= LIP.break && tt < LIP.break + 90 && drawParts(FRAGS, tt, "fr")}
      <Chips tt={tt} />
      <Puffs tt={tt} />
      {/* thin depth fog in front: falling things fade into the chasm */}
      <rect x={430} y={1300} width={740} height={1260} fill="url(#wfw-fogfront)" clipPath="url(#wfw-gap)" />
    </g>
  );
};
