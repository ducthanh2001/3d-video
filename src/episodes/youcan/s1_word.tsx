// Scene 1 "IMPOSSIBLE?" -> "I'M POSSIBLE" (0-225). One mountain, one word, one piece of work, ABOVE A HUGE DROP.
// WORLD = the picture plane of a moonlit cliff (units = YOU at scale 1, ~380 tall). The cliff (a spur, x -640..2240) is
// carved into a GIANT raised word in two rows: "IM" (L1 = 1100, ~3x YOU) over "POSSIBLE" (L2 = 520). Letter depth is an
// oblique projection: a point at depth d is shifted by d * (KX, KY) -> lit top + left faces, cast shadow down-right.
// THE DROP: the camera is a "looking-down" projection. Above a seam (world y = ys) the picture is flat (pan + zoom); below
// it the cliff plunges away: horizontal scale falls as 1/q, vertical as 1/q^1.6 (q grows from 1 at the seam), so the rest of
// the word, the strata and the cliff converge to a vanishing point (the cliff foot, ~60000 = hundreds of metres down). The
// valley floor (river, road, pines, mist) is a ground plane seen from high above, its nadir on that vanishing point; it shows
// where the spur narrows. Close shots: seam just under his feet, steep plunge. Wide shots: seam under POSSIBLE.
// 0-22   he hangs by one hand from a small stone lip ABOVE the I (looking down past his dangling feet into the void; wind
//        swings his legs; pebbles fall and shrink away; birds glide far below). The lip cracks 13-22 (crumbs, trembling).
// 22     THE LIP BREAKS: he drops ~half a body (22-31); the chunk tumbles down, smashes on the I's corner 30 and falls into
//        the void. 31 his fingertips CATCH the I's top edge: arm snaps straight, legs flung up, pendulum swing 31-80.
//        Fingers slip 44 / 62 / 80 (three of four). 40-75 pull back + tilt up: the cliff is the word IMPOSSIBLE.
// 88-98  an old iron spike, loose in a crack between I and M, glints. 94-100 he wrenches a loose chunk out of the I's edge.
// HITS   107.8 / 126.8 / 145.8 (beat grid): wind-up -> 3.3 f strike -> squash + flash + sparks + chips (which fall into the
//        void); the spike sinks and levels out, the crater grows, a crack runs down in a comma curve; hit 3 spalls the slab.
// 150-180 drops the rock, grabs the spike, pulls up, mantles, steps onto it, stands (wobble 179-196), glowing.
// 172-205 the camera pulls way back: the spike + the comma scar, now gold, sit exactly where an apostrophe goes: I'M POSSIBLE
//        (I and M light up gold from 183; POSSIBLE stays stone; the drop still under it). Gold flash 182. Whip out 219-225.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { BONE } from "../../kit/hero";
import { AR, Fig, H, P2, jw, rotPose, solve } from "./figs";
import { GOLD, RED, YOU_C, beat, keyed, mix, rot2, sm } from "./tl";

const f1 = (n: number) => n.toFixed(1);
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
const lv = (a: V, b: V, u: number): V => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];

// ---------------------------------------------------------------- the word (glyphs as point rings, arcs sampled)
const L1 = 1100, L2 = 520, GAP = 250;
const KX = 0.45, KY = 0.3, DEP = 170;
const DK: V = [KX * DEP, KY * DEP];
type Ring = V[];
const arcP = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 14): V[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = (lerp(a0, a1, i / n) * Math.PI) / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as V; });
const bez = (p0: V, p1: V, p2: V, p3: V, n = 10): V[] =>
  Array.from({ length: n + 1 }, (_, i) => { const u = i / n, m = 1 - u; return [m * m * m * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u * u * u * p3[0], m * m * m * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u * u * u * p3[1]] as V; });
/** a stroked centre line -> an outline ring */
const strokeRing = (pts: V[], hw: number): Ring => {
  const A: V[] = [], B: V[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
    A.push([p[0] - (dy / n) * hw, p[1] + (dx / n) * hw]); B.push([p[0] + (dy / n) * hw, p[1] - (dx / n) * hw]);
  });
  return [...A, ...B.reverse()];
};
const S_LINE: V[] = (() => {
  const segs: [V, V, V, V][] = [
    [[0.52, 0.19], [0.47, 0.12], [0.4, 0.095], [0.3, 0.095]], [[0.3, 0.095], [0.17, 0.095], [0.095, 0.17], [0.095, 0.27]],
    [[0.095, 0.27], [0.095, 0.39], [0.2, 0.44], [0.3, 0.47]], [[0.3, 0.47], [0.42, 0.51], [0.505, 0.57], [0.505, 0.71]],
    [[0.505, 0.71], [0.505, 0.83], [0.42, 0.905], [0.3, 0.905]], [[0.3, 0.905], [0.19, 0.905], [0.11, 0.86], [0.07, 0.79]],
  ];
  const out: V[] = [];
  segs.forEach((s, i) => out.push(...bez(s[0], s[1], s[2], s[3], 10).slice(i ? 1 : 0)));
  return out;
})();
const UG: Record<string, { w: number; r: Ring[] }> = {
  I: { w: 0.22, r: [[[0, 0], [0.22, 0], [0.22, 1], [0, 1]]] },
  M: { w: 0.92, r: [[[0, 0], [0.25, 0], [0.46, 0.55], [0.67, 0], [0.92, 0], [0.92, 1], [0.72, 1], [0.72, 0.4], [0.54, 0.86], [0.38, 0.86], [0.2, 0.4], [0.2, 1], [0, 1]]] },
  L: { w: 0.52, r: [[[0, 0], [0.21, 0], [0.21, 0.81], [0.52, 0.81], [0.52, 1], [0, 1]]] },
  E: { w: 0.54, r: [[[0, 0], [0.54, 0], [0.54, 0.18], [0.21, 0.18], [0.21, 0.41], [0.48, 0.41], [0.48, 0.58], [0.21, 0.58], [0.21, 0.82], [0.54, 0.82], [0.54, 1], [0, 1]]] },
  P: { w: 0.6, r: [[[0, 0], [0.36, 0], ...arcP(0.36, 0.28, 0.24, 0.28, -90, 90).slice(1), [0.21, 0.56], [0.21, 1], [0, 1]], [[0.21, 0.17], [0.21, 0.39], [0.33, 0.39], ...arcP(0.33, 0.28, 0.08, 0.11, 90, -90, 8).slice(1)]] },
  O: { w: 0.74, r: [arcP(0.37, 0.5, 0.37, 0.5, -90, 270, 32).slice(1), arcP(0.37, 0.5, 0.165, 0.32, -90, 270, 24).slice(1)] },
  S: { w: 0.6, r: [strokeRing(S_LINE, 0.095)] },
  B: { w: 0.62, r: [[[0, 0], [0.36, 0], ...arcP(0.36, 0.24, 0.22, 0.24, -90, 70, 12).slice(1), ...arcP(0.38, 0.72, 0.24, 0.28, -65, 90, 14), [0, 1]], [[0.21, 0.16], [0.21, 0.32], [0.34, 0.32], ...arcP(0.34, 0.24, 0.08, 0.08, 90, -90, 8).slice(1)], [[0.21, 0.6], [0.21, 0.84], [0.36, 0.84], ...arcP(0.36, 0.72, 0.1, 0.12, 90, -90, 8).slice(1)]] },
};
/** split long edges so they bend with the plunge projection */
const densify = (r: Ring, m: number): Ring => {
  const o: V[] = [];
  r.forEach((p, i) => { const q = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / m)); for (let k = 0; k < n; k++) o.push(lv(p, q, k / n)); });
  return o;
};
type Letter = { ch: string; x: number; y: number; L: number; rings: Ring[]; gold: boolean; row: 1 | 2 };
const glyph = (ch: string, x: number, y: number, L: number) => UG[ch].r.map((r) => densify(r.map(([a, b]) => [x + a * L, y + b * L] as V), 44));
const ROW1_W = (UG.I.w + UG.M.w) * L1 + GAP + DK[0];
/** the visual centre line of the inscription (world x) */
export const WX = ROW1_W / 2;
const ROW2_Y = L1 + 260;
const LETTERS: Letter[] = (() => {
  const out: Letter[] = [];
  out.push({ ch: "I", x: 0, y: 0, L: L1, rings: glyph("I", 0, 0, L1), gold: true, row: 1 });
  const mx = UG.I.w * L1 + GAP;
  out.push({ ch: "M", x: mx, y: 0, L: L1, rings: glyph("M", mx, 0, L1), gold: true, row: 1 });
  const word = "POSSIBLE", gap = 0.09 * L2;
  const w2 = [...word].reduce((a, c) => a + UG[c].w * L2, 0) + gap * (word.length - 1) + DK[0];
  let x = WX - w2 / 2;
  for (const c of word) { out.push({ ch: c, x, y: ROW2_Y, L: L2, rings: glyph(c, x, ROW2_Y, L2), gold: false, row: 2 }); x += UG[c].w * L2 + gap; }
  return out;
})();
/** the I: base x 0..IW, front face shifted by DK */
const IW = UG.I.w * L1;
const I_FRONT_R = IW + DK[0];
/** the spur the word is carved on: its side edges (world x as a function of y) and its foot far below */
const XL = (y: number) => -900 + 40 * Math.sin(y * 0.0031) + 22 * Math.sin(y * 0.0093 + 1);
const XR = (y: number) => 2500 + 44 * Math.sin(y * 0.0027 + 2) + 22 * Math.sin(y * 0.011);
const FOOT = 60000;

// ---------------------------------------------------------------- the spike, the crater, the comma scar (cliff plane, depth 0)
/** the lip he catches (top front edge of the I) */
export const G: V = [290, DK[1]];
const WRIST0: V = [G[0], G[1] + 14];
/** the apostrophe: head centre + radius; the spike sits in the head (centred in the I-M gap so I'M reads as one word) */
const AC: V = [409, 114], AR_ = 64;
const SB: V = [AC[0] - 8, AC[1] + 4]; // spike base (where it enters the rock)
export const HITS = [beat(108), beat(127), beat(146)]; // 107.82 126.83 145.84
const sinkK = (t: number) => HITS.reduce((a, h) => a + ease.out(clamp((t - h) / 3)), 0); // 0..3
const spikeLen = (t: number) => { const k = sinkK(t), i = Math.floor(k), u = k - i, L = [150, 124, 104, 88]; return lerp(L[i], L[Math.min(3, i + 1)], u); };
const spikeSag = (t: number) => {
  const k = sinkK(t), i = Math.floor(k), u = k - i, A = [28, 12, 1, -10];
  // the loose spike rocks a little when the rock is pulled out next to it, and when he grabs it
  return lerp(A[i], A[Math.min(3, i + 1)], u) + (t > 96 && t < 108 ? 2 * Math.sin((t - 96) * 0.9) * Math.exp(-(t - 96) / 6) : 0);
};
/** the picture offset of a point `len` out along the spike (sag = degrees below horizontal-out) */
const spikeOut = (len: number, sag: number): V => { const a = (sag * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [KX * c * len, (s + KY * c) * len]; };
export const spikeEnd = (t: number): V => add(SB, spikeOut(spikeLen(t), spikeSag(t)));
const craterR = (t: number) => { const k = sinkK(t); return 13 + (k < 1 ? 16 * k : k < 2 ? 16 + 14 * (k - 1) : 30 + 28 * (k - 2)); };
/** comma: head circle + a tail curving down-left (a typographic apostrophe) */
const commaTail = (r: number): string => {
  const [cx, cy] = AC;
  return `M${f1(cx + 0.97 * r)} ${f1(cy + 0.2 * r)}C${f1(cx + 1.02 * r)} ${f1(cy + 1.5 * r)} ${f1(cx + 0.3 * r)} ${f1(cy + 2.7 * r)} ${f1(cx - 0.62 * r)} ${f1(cy + 3.3 * r)}C${f1(cx - 0.12 * r)} ${f1(cy + 2.55 * r)} ${f1(cx + 0.12 * r)} ${f1(cy + 1.7 * r)} ${f1(cx - 0.35 * r)} ${f1(cy + 0.85 * r)}Z`;
};
const COMMA_TAIL = commaTail(AR_);
/** points along the tail's centre line (for the crack that runs before the spall) */
const tailPt = (u: number): V => {
  const r = AR_, [cx, cy] = AC;
  const p0: V = [cx + 0.6 * r, cy + 0.6 * r], p1: V = [cx + 0.8 * r, cy + 1.6 * r], p2: V = [cx + 0.2 * r, cy + 2.6 * r], p3: V = [cx - 0.6 * r, cy + 3.25 * r];
  const m = 1 - u;
  return [m * m * m * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u * u * u * p3[0], m * m * m * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u * u * u * p3[1]];
};

// ---------------------------------------------------------------- YOU (world-space body description, mixable)
type WB = { hip: V; lean: number; head: number; hN: V; hF: V; fN: V; fF: V; elbow?: number; knee?: number };
const shOf = (hip: V, lean: number): V => [hip[0] + Math.sin((lean * Math.PI) / 180) * BONE.torso, hip[1] - Math.cos((lean * Math.PI) / 180) * BONE.torso];
const mixWB = (a: WB, b: WB, u: number): WB => ({
  hip: lv(a.hip, b.hip, u), lean: lerp(a.lean, b.lean, u), head: lerp(a.head, b.head, u), hN: lv(a.hN, b.hN, u), hF: lv(a.hF, b.hF, u),
  fN: lv(a.fN, b.fN, u), fF: lv(a.fF, b.fF, u), elbow: u < 0.5 ? a.elbow : b.elbow, knee: u < 0.5 ? a.knee : b.knee,
});
const toFig = (b: WB): { root: V; pose: P2 } => {
  const root: V = [b.hip[0], b.hip[1] + H], sh = shOf(b.hip, b.lean);
  return { root, pose: { hip: [0, -H], lean: b.lean, head: b.head, hN: sub(b.hN, sh), hF: sub(b.hF, sh), fN: sub(b.fN, root), fF: sub(b.fF, root), elbow: b.elbow, knee: b.knee } };
};

// --- the hang (0-157): a local pose, rotated about the grip so the near wrist stays on the lip
/** the small stone lip above the I he starts on: its front top edge (where his fingers curl) */
const LEDGE: V = [292, -138];
const BREAK = 22, CATCH = 31, CORNER_HIT = 30;
const W_LEDGE: V = [LEDGE[0] - 2, LEDGE[1] + 14];
const SLIPS = [44, 62, 80];
const gripDrop = (t: number) => SLIPS.reduce((a, s) => a + 3.5 * sm(s, s + 3, t), 0) + HITS.reduce((a, h) => a + (t >= h ? 5 * Math.exp(-(t - h) / 4) * Math.cos((t - h) * 0.5) : 0), 0);
/** the near wrist: on the lip, then the drop (accelerating), then the catch on the I (fingertips skid a few units) */
const gripW = (t: number): V => {
  if (t < BREAK) return [W_LEDGE[0], W_LEDGE[1] + 4 * sm(15, 21, t)];
  if (t < CATCH) { const u = (t - BREAK) / (CATCH - BREAK); return [lerp(W_LEDGE[0], WRIST0[0], u), lerp(W_LEDGE[1] + 4, WRIST0[1], u * u)]; }
  return [WRIST0[0], WRIST0[1] + 7 * ease.out(clamp((t - CATCH) / 3)) + gripDrop(t)];
};
/** the hammer: per hit [wind-up start, strike start, impact] */
const HAM = HITS.map((h, i) => ({ w0: i === 0 ? 100.5 : h - 12, s0: h - 3.3, h }));
/** -1 = fully wound up, +1 = the impact, decaying to 0 */
const hamPhase = (t: number) => {
  for (let i = HAM.length - 1; i >= 0; i--) {
    const k = HAM[i];
    if (t < k.w0) continue;
    if (t < k.s0) return -ease.inOut((t - k.w0) / (k.s0 - k.w0));
    if (t < k.h) return lerp(-1, 1, ease.in((t - k.s0) / (k.h - k.s0)));
    return Math.exp(-(t - k.h) / 4.5);
  }
  return 0;
};
/** the wind (legs and body swing with it) */
const windW = (t: number) => 0.6 * Math.sin(t * 0.19) + 0.4 * Math.sin(t * 0.33 + 1.3);
/** the fall (legs fold, arms up) and the catch jolt (legs flung up, torso jerks) envelopes */
const fallE = (t: number) => sm(BREAK, BREAK + 4, t) * (1 - sm(CATCH, CATCH + 2, t));
const flingE = (t: number) => sm(CATCH, CATCH + 2.5, t) * (1 - sm(CATCH + 3, CATCH + 13, t));
const swingA = (t: number) => {
  const free = 7 * Math.sin(t * 0.13 + 0.6) * (1 - sm(56, 96, t));
  const wind = 5 * windW(t) * (1 - sm(56, 96, t));
  const fall = -7 * fallE(t);
  // the pendulum after the catch: a big swing that settles
  const pend = t >= CATCH ? 18 * Math.exp(-(t - CATCH) / 24) * Math.sin((t - CATCH) * 0.19) : 0;
  const slip = SLIPS.reduce((a, s) => a + (t >= s ? 2.4 * Math.exp(-(t - s) / 6) * Math.sin((t - s) * 0.8) : 0), 0);
  const hp = hamPhase(t);
  // he swings his body toward the spike to reach it (negative = body to the right), coiling back on each wind-up
  const toward = -11 * sm(93, 103, t) * (1 - sm(150, 158, t));
  return (free + wind + fall + pend + slip) * (1 - sm(150, 158, t)) + toward + (hp < 0 ? 4 * -hp : -5 * hp) * (1 - sm(150, 156, t));
};
/** the far hand (local, relative to the shoulder, facing +x): gropes for the lip, flails in the drop, scrabbles at the I */
const FAR: [number, number, number][] = [
  [-4, 30, -100], [6, -12, -134], [12, 24, -124], [18, -16, -136], [BREAK, 10, -126], [CATCH - 2, 70, -104], [CATCH + 2, 104, -30], [CATCH + 8, 50, 60],
  [44, 46, -90], [52, 70, -104], [60, 50, -60], [70, 74, -110], [82, 50, -40], [92, 24, 80],
];
const farHandL = (t: number): V => {
  const k = FAR.findIndex((q) => q[0] > t);
  if (k <= 0) { const q = FAR[k < 0 ? FAR.length - 1 : 0]; return [q[1], q[2]]; }
  const a = FAR[k - 1], b = FAR[k], u = ease.inOut((t - a[0]) / (b[0] - a[0]));
  return [lerp(a[1], b[1], u) + 3 * Math.sin(t * 1.9), lerp(a[2], b[2], u)];
};
/** leg scrabble energy: searching, panic as the lip cracks, nothing in the drop, frantic after the catch, then it dies */
const kickE = (t: number) => keyed(t, [[0, 0.35], [12, 0.4], [16, 0.85], [BREAK, 0.85], [BREAK + 2, 0], [CATCH + 3, 0], [CATCH + 7, 1], [56, 1], [92, 0]]);
/** where he looks (+ = down): down into the void, up at the cracking lip, down again after the catch, up at the letters */
const LOOK: [number, number][] = [[0, 26], [9, 26], [14, -30], [BREAK, -32], [26, -38], [CATCH, -12], [35, 32], [45, 26], [52, -6], [60, -34], [84, -34], [92, -16]];
const hangLocal = (t: number): P2 => {
  const e = kickE(t), ph = t * 0.42, k1 = Math.max(0, Math.sin(ph)), k2 = Math.max(0, Math.sin(ph + 2.6));
  const hp = hamPhase(t), wu = Math.max(0, -hp), st = Math.max(0, hp), hm = sm(96, 104, t);
  const w = windW(t) * (1 - sm(60, 100, t)), fe = fallE(t), fg = flingE(t);
  return {
    hip: [0, -H + 4], lean: -4 + 3 * Math.sin(t * 0.13) * (1 - hm) - 12 * wu + 15 * st + 12 * fg - 6 * fe, head: lerp(keyed(t, LOOK), -16, hm) + 10 * st - 18 * fg,
    hN: [4, -(AR - 3)], hF: farHandL(t), elbow: 1, knee: -1,
    fN: [8 + e * (34 * k1 - 6) - 26 * wu + 34 * st + 22 * w + 18 * fe + 48 * fg, -e * 46 * k1 - 28 * wu - 44 * st - 40 * fe - 92 * fg],
    fF: [-6 + e * (30 * k2 - 4) - 34 * wu + 22 * st + 28 * w - 14 * fe + 36 * fg, -e * 40 * k2 - 12 * wu - 30 * st - 26 * fe - 64 * fg],
  };
};
const hangWB = (t: number): WB => {
  const p = hangLocal(t), rot = swingA(t), j = solve(p);
  const W = gripW(t);
  const root = sub(W, rot2(j.wN, rot));
  const pr = rotPose(p, rot), shL = solve(pr).sh;
  return { hip: add(root, pr.hip), lean: pr.lean, head: pr.head, hN: W, hF: add(add(root, shL), pr.hF), fN: add(root, pr.fN), fF: add(root, pr.fF), elbow: 1, knee: -1 };
};
/** the loose chunk he wrenches out of the I's right edge (front face) */
const RK: V = [I_FRONT_R - 16, 176];
const REST_OFF: V = [16, 36];
const hitPt = (t: number): V => add(spikeEnd(t), [6, -20]);
/** the free (rock) hand's target, 92-152 */
const rockHand = (t: number, base: WB): V => {
  const sh = shOf(base.hip, base.lean);
  if (t < 100.5) return lv(base.hF, RK, sm(92, 99.5, t));
  let prev: V = add(RK, [6, -4]);
  for (let i = 0; i < HAM.length; i++) {
    const k = HAM[i], wu = add(sh, [46, -122]), hp = hitPt(Math.min(t, k.h + 3)), rest = add(hp, REST_OFF);
    if (t < k.w0) return prev;
    if (t < k.s0) return lv(prev, wu, ease.inOut((t - k.w0) / (k.s0 - k.w0)));
    if (t < k.h) { // a swung arc: over the top and down onto the spike head
      const u = ease.in((t - k.s0) / (k.h - k.s0)), c: V = [hp[0] + 6, wu[1] - 6], m = 1 - u;
      return [m * m * wu[0] + 2 * m * u * c[0] + u * u * hp[0], m * m * wu[1] + 2 * m * u * c[1] + u * u * hp[1]];
    }
    if (t < k.h + 2) return hitPt(t);
    const nextW0 = HAM[i + 1]?.w0 ?? 999;
    if (t < nextW0) return lv(hitPt(t), add(hitPt(t), REST_OFF), ease.out((t - k.h - 2) / 7));
    prev = rest;
  }
  return prev;
};
const ROCK_DROP = 150;
const youWB_hang = (t: number): WB => {
  const b = hangWB(t);
  if (t < 92) return b;
  return { ...b, hF: rockHand(t, b) };
};
// --- the climb (152-219): world keys
const SPIKE_F: V = spikeEnd(200);
const SPIKE_MID: V = lv(SB, SPIKE_F, 0.55);
const STOP: V = [lerp(SB[0], SPIKE_F[0], 0.62), lerp(SB[1], SPIKE_F[1], 0.62) - 10]; // the top of the shaft where his feet go
const ROOT_S: V = [STOP[0] - 6, STOP[1]];
const PULL: WB = (() => { const hip: V = [300, 236]; return { hip, lean: 8, head: -22, hN: WRIST0, hF: SPIKE_MID, fN: [334, 366], fF: [298, 412], elbow: 1, knee: -1 }; })();
const MANTLE: WB = { hip: [340, 52], lean: 22, head: 12, hN: [300, 40], hF: [458, 6], fN: [STOP[0] + 4, STOP[1] + 1], fF: [330, 236], elbow: 1, knee: -1 };
const STEP: WB = { hip: [398, -16], lean: 14, head: 0, hN: [366, -40], hF: [486, -40], fN: [STOP[0] + 4, STOP[1] + 1], fF: [412, 52], elbow: 1, knee: -1 };
const standWB = (t: number): WB => {
  const k = t - 178, wob = k > 0 ? Math.exp(-k / 8) * Math.sin(k * 0.55) : 0, settle = sm(186, 202, t);
  const hip: V = [ROOT_S[0] + 7 * wob, ROOT_S[1] - H + 5 + 3 * Math.abs(wob) - 3 * settle];
  const lean = 3 + 8 * wob - 5 * settle, sh = shOf(hip, lean);
  // arms out for balance, then they come down; chest up, head up
  const out = 1 - settle;
  return {
    hip, lean, head: -6 - 10 * settle - 6 * wob,
    hN: add(sh, lv([28, AR - 16], [92, 46 - 30 * wob], out)), hF: add(sh, lv([-14, AR - 16], [-88, 50 + 30 * wob], out)),
    fN: [STOP[0] + 4, STOP[1] + 1], fF: [STOP[0] - 14, STOP[1] - 1], elbow: 1, knee: -1,
  };
};
const CLIMB: { at: number; b: (t: number) => WB; mv: number }[] = [
  { at: 152, b: youWB_hang, mv: 1 },
  { at: 157.5, b: (t) => ({ ...youWB_hang(t), hF: SPIKE_MID }), mv: 5.5 }, // grabs the spike
  { at: 165, b: () => PULL, mv: 7.5 }, // pull-up
  { at: 171, b: () => MANTLE, mv: 6 }, // mantle onto the lip, foot onto the spike
  { at: 175, b: () => STEP, mv: 4 }, // rises over the foot
  { at: 180, b: standWB, mv: 5 }, // stands on the spike
];
export const youWB = (t: number): WB => {
  if (t <= CLIMB[0].at) return youWB_hang(t);
  for (let i = 1; i < CLIMB.length; i++) {
    const k = CLIMB[i];
    if (t < k.at - k.mv) return CLIMB[i - 1].b(t);
    if (t < k.at) { const u = (t - (k.at - k.mv)) / k.mv; return mixWB(CLIMB[i - 1].b(t), k.b(t), u * u * (3 - 2 * u)); }
  }
  return CLIMB[CLIMB.length - 1].b(t);
};
const youFig = (t: number) => toFig(youWB(t));
/** where the rock leaves his hand */
const DROP_P: V = (() => { const { root, pose } = youFig(ROCK_DROP); return jw({ x: root[0], y: root[1], pose, s: 1 }, solve(pose).wF); })();

// ---------------------------------------------------------------- camera = pan/zoom + the plunge below the seam
/** c, z: the flat camera; ys: the seam (world y) below which the cliff plunges; k: how steep; hy: the valley's horizon (px) */
type Cam = { c: V; z: number; ys: number; k: number; hy: number };
// FRONT views keep the letters flat: the plunge starts only under the POSSIBLE shelf (ys = 1960). The opening 0-60 is the
// side PROFILE (see "the opening" below); the orbit 44-60 lands on FRONT_IN (him hanging on the I), which pulls back to WIDE1.
const SH_Y = 1960;
const FRONT_IN = (t: number): Cam => ({ c: [223, 250 + 20 * sm(44, 62, t)], z: 0.9, ys: SH_Y, k: 0.0016, hy: 640 });
const WIDE1 = (t: number): Cam => ({ c: [WX, 690], z: 0.335 + 0.01 * sm(80, 92, t), ys: SH_Y, k: 0.00156, hy: 640 });
const MED = (t: number): Cam => ({ c: [388, 205 - 8 * sm(106, 150, t)], z: 1.45 + 0.1 * sm(106, 150, t), ys: SH_Y, k: 0.0016, hy: 640 });
const CLIMBC = (t: number): Cam => ({ c: [415, 197 - 150 * sm(150, 178, t)], z: 1.55 - 0.1 * sm(150, 178, t), ys: SH_Y, k: 0.0016, hy: 640 });
const FINAL = (t: number): Cam => ({ c: [WX, 660], z: 0.325 - 0.008 * sm(200, 219, t), ys: SH_Y, k: 0.0016, hy: 650 });
const lg = (a: number, b: number, u: number) => Math.exp(lerp(Math.log(a), Math.log(b), u));
const camMix = (a: Cam, b: Cam, u: number): Cam => ({ c: lv(a.c, b.c, u), z: lg(a.z, b.z, u), ys: lerp(a.ys, b.ys, u), k: lg(a.k, b.k, u), hy: lerp(a.hy, b.hy, u) });
export const cam1 = (t: number): Cam => {
  if (t < 60) return FRONT_IN(t);
  if (t < 82) return camMix(FRONT_IN(60), WIDE1(t), ease.inOut((t - 60) / 22));
  if (t < 90) return WIDE1(t);
  if (t < 106) return camMix(WIDE1(90), MED(t), ease.inOut((t - 90) / 16));
  if (t < 150) return MED(t);
  if (t < 172) return camMix(MED(150), CLIMBC(t), sm(150, 172, t));
  if (t < 205) return camMix(CLIMBC(172), FINAL(t), ease.inOut((t - 172) / 33));
  return FINAL(t);
};
/** whip pan out (219-225): the picture flies off to the left (px) */
const whipX = (t: number) => 1500 * ease.in(clamp((t - 219) / 6));

// PX = 2 makes the plunge a true perspective (straight lines stay straight and converge on the vanishing point)
const ONS = 60, PX = 2, DMAX = 90000, NT = 500;
const qd = (d: number, k: number) => 1 + k * (d < ONS ? (d * d) / (2 * ONS) : d - ONS / 2);
/** fl: a point in the valley space -> screen: gx = sideways, gr = forward from the nadir, a = height above the valley floor
 *  (all in units of the camera's height above the floor; a = 0 is the floor). fs: pixels per unit there. */
type Prj = {
  cam: Cam; sig: (y: number) => number; Y: (y: number) => number; P: (p: V) => V; S: (p: V) => number; vpY: number;
  fl: (gx: number, gr: number, a?: number) => V; fs: (gr: number, a?: number) => number; hy: number;
};
/** a group transform that draws world-space detail anchored at p with the local scale of the plunge there */
const localT = (pr: Prj, p: V) => {
  const q = pr.P(p), s = pr.S(p), sy = s * pr.sig(p[1]) ** (PX - 1);
  return `translate(${f1(q[0])} ${f1(q[1])}) scale(${s.toFixed(4)} ${sy.toFixed(4)}) translate(${f1(-p[0])} ${f1(-p[1])})`;
};
const mkPrj = (cam: Cam): Prj => {
  const { c, z, ys, k } = cam;
  const tb = new Float64Array(NT + 1);
  let acc = 0, pd0 = 0, pf = 1;
  for (let i = 1; i <= NT; i++) { const d = DMAX * (i / NT) ** 3, f = qd(d, k) ** -PX; acc += ((d - pd0) * (f + pf)) / 2; tb[i] = acc; pd0 = d; pf = f; }
  const I = (d: number) => { if (d >= DMAX) return tb[NT]; const u = Math.cbrt(d / DMAX) * NT, i = Math.floor(u); return lerp(tb[i], tb[Math.min(NT, i + 1)], u - i); };
  const y0 = 960 + z * (ys - c[1]);
  const Y = (y: number) => (y <= ys ? 960 + z * (y - c[1]) : y0 + z * I(y - ys));
  const sig = (y: number) => (y <= ys ? 1 : 1 / qd(y - ys, k));
  const P = (p: V): V => [540 + z * sig(p[1]) * (p[0] - c[0]), Y(p[1])];
  const vpY = y0 + z * tb[NT];
  // the valley: a ground plane seen from high above, pitched down so its nadir sits on the cliff's vanishing point
  const hy = Math.min(cam.hy, 930), vy = Math.max(vpY, 1010);
  const F = Math.sqrt((vy - 960) * (960 - hy)), th = Math.atan(Math.sqrt((960 - hy) / (vy - 960))), sn = Math.sin(th), cs = Math.cos(th);
  const fl = (gx: number, gr: number, a = 0): V => { const h = 1 - a, dp = Math.max(1e-3, h * sn + gr * cs), up = -h * cs + gr * sn; return [540 + (F * gx) / dp, 960 - (F * up) / dp]; };
  const fs = (gr: number, a = 0) => F / Math.max(1e-3, (1 - a) * sn + gr * cs);
  return { cam, sig, Y, P, S: (p: V) => z * sig(p[1]), vpY, fl, fs, hy };
};
const PRJ = new Map<number, Prj>();
const prjAt = (t: number): Prj => {
  let p = PRJ.get(t);
  if (!p) { if (PRJ.size > 48) PRJ.clear(); p = mkPrj(cam1(t)); PRJ.set(t, p); }
  return p;
};
export const toS1 = (t: number, p: V): V => { const q = prjAt(t).P(p); return [q[0] - whipX(t), q[1]]; };
/** YOU's head in screen space (profile 0-44, the orbit 44-60, then the front view) */
export const youHead1 = (t: number): V => { const { root, pose } = youFig(t); return figS(t, jw({ x: root[0], y: root[1], pose, s: 1 }, solve(pose).head)); };
/** where the "I'M GONNA FALL!" bubble hangs from: right above his hand on the lip at frame 0 (it stays put as he drops) */
export const youSay1 = (t: number): V => { const h = youHead1(t), l = figS(0, W_LEDGE); return [h[0], Math.min(h[1], l[1] - 18)]; };

// ---------------------------------------------------------------- the valley far below (a ground plane seen from high up)
const riverX = (gr: number) => 0.06 + 0.07 * Math.sin(gr * 13 + 0.5) + 0.035 * Math.sin(gr * 29 + 1) + 0.12 * gr;
const roadX = (gr: number) => -0.17 + 0.05 * Math.sin(gr * 18 + 2) + 0.02 * Math.sin(gr * 41) - 0.09 * gr;
const GRS = [...Array.from({ length: 300 }, (_, i) => -0.6 + i * 0.004), ...Array.from({ length: 70 }, (_, i) => 0.6 * Math.pow(1.06, i + 1))];
const offRiver = (gx: number, gr: number) => Math.abs(gx - riverX(gr)) > 0.02 && Math.abs(gx - roadX(gr)) > 0.01;
/** pine woods: dark blobs with trees scattered over them */
const WOODS = Array.from({ length: 46 }, (_, i) => {
  const gr = -0.5 + 1.7 * hash(i * 3.1 + 0.3) ** 1.3, gx = (hash(i * 5.7 + 0.1) - 0.5) * 1.3 * (0.6 + Math.abs(gr)), r = (0.02 + 0.05 * hash(i * 2.2)) * (0.6 + Math.abs(gr));
  const ring = Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * Math.PI * 2, rr = r * (0.65 + 0.5 * hash(i * 13 + k)); return [gx + Math.cos(a) * rr * 1.4, gr + Math.sin(a) * rr] as V; });
  return { gx, gr, r, ring: ring.filter((q) => offRiver(q[0], q[1])) };
}).filter((w) => w.ring.length > 8);
const PINES = WOODS.flatMap((w, i) => Array.from({ length: 30 }, (_, k) => {
  const a = hash(i * 31 + k * 0.7) * Math.PI * 2, rr = w.r * Math.sqrt(hash(i * 17 + k * 1.3)) * 1.1;
  return { gx: w.gx + Math.cos(a) * rr * 1.4, gr: w.gr + Math.sin(a) * rr, s: 0.0035 + 0.0025 * hash(i * 7 + k) };
}).filter((p) => offRiver(p.gx, p.gr)));
const FIELDS = Array.from({ length: 60 }, (_, i) => { const gr = -0.5 + 1.6 * hash(i * 9.1) ** 1.4, gx = (hash(i * 4.4) - 0.5) * 1.4 * (0.6 + Math.abs(gr)), w = (0.015 + 0.03 * hash(i)) * (0.6 + Math.abs(gr)), h = w * (0.5 + hash(i * 2.7)); return { gx, gr, w, h, c: hash(i * 6.6) < 0.5 ? "#4a5360" : "#3e4652" }; }).filter((f) => offRiver(f.gx + f.w / 2, f.gr + f.h / 2));
const RANGE = (seed: number, amp: number) => Array.from({ length: 50 }, (_, i) => { const x = -400 + i * 40; return [x, -amp * (0.3 + 0.7 * Math.abs(Math.sin(i * 0.31 + seed) * 0.6 + Math.sin(i * 0.11 + seed * 2) * 0.4)) - 30 * hash(i + seed * 10)] as V; });
const RANGE1 = RANGE(1, 260), RANGE0 = RANGE(4, 170);
const pd = (p: V[]) => "M" + p.map((q) => `${f1(q[0])} ${f1(q[1])}`).join("L");

const Backdrop: React.FC<{ pr: Prj; t: number }> = ({ pr, t }) => {
  const { hy, fl, fs } = pr;
  const band = (fx: (g: number) => number, w: number) => pd([...GRS.map((g) => fl(fx(g) - w, g)), ...GRS.map((g) => fl(fx(g) + w, g)).reverse()]) + "Z";
  const sh = -(pr.cam.c[0] - WX) * pr.cam.z * 0.06;
  return (
    <g>
      <rect x={-600} y={-400} width={2300} height={2800} fill="url(#s1w-floor)" />
      {hy > -300 && <g>
        <rect x={-600} y={-400} width={2300} height={hy + 400} fill="url(#s1w-sky)" />
        <rect x={-600} y={-400} width={2300} height={hy + 400} fill="url(#k-stars)" opacity={0.45} />
        <circle cx={170 + sh} cy={hy - 520} r={260} fill="url(#s1w-moonglow)" />
        <circle cx={170 + sh} cy={hy - 520} r={62} fill="#e9e6dc" />
        <path d={pd(RANGE1.map(([x, y]) => [x + sh, hy + y] as V)) + `L1600 ${f1(hy + 6)}L-400 ${f1(hy + 6)}Z`} fill="#2c323c" />
        <path d={pd(RANGE0.map(([x, y]) => [x + sh * 1.4, hy + y] as V)) + `L1600 ${f1(hy + 6)}L-400 ${f1(hy + 6)}Z`} fill="#22272f" />
        <rect x={-600} y={hy - 160} width={2300} height={420} fill="url(#s1w-haze)" />
      </g>}
      {/* the valley floor: meadows, pine woods, the road, the river (catching the moon) */}
      {FIELDS.map((f, i) => <path key={`fd${i}`} d={pd([fl(f.gx, f.gr), fl(f.gx + f.w, f.gr), fl(f.gx + f.w, f.gr + f.h), fl(f.gx, f.gr + f.h)]) + "Z"} fill={f.c} stroke="#262c34" strokeWidth={1} />)}
      {WOODS.map((w, i) => <path key={`wd${i}`} d={pd(w.ring.map((q) => fl(q[0], q[1]))) + "Z"} fill="#161a1f" />)}
      {PINES.map((p, i) => {
        const q = fl(p.gx, p.gr), s = fs(p.gr) * p.s;
        if (s < 1 || s > 40 || q[1] < hy || q[1] > 2000 || q[0] < -20 || q[0] > 1100) return null;
        return <path key={`pn${i}`} d={`M${f1(q[0] - 0.6 * s)} ${f1(q[1] + 0.5 * s)}L${f1(q[0])} ${f1(q[1] - 1.2 * s)}L${f1(q[0] + 0.6 * s)} ${f1(q[1] + 0.5 * s)}Z`} fill="#0b0d10" stroke={s > 3 ? "#4f5864" : "none"} strokeWidth={0.7} />;
      })}
      <path d={band(roadX, 0.0028)} fill="#8d929b" opacity={0.7} />
      <path d={band(riverX, 0.009)} fill="#5d6c80" />
      <path d={band(riverX, 0.004)} fill="#c9d4e2" opacity={0.85} />
      {/* haze lying on the valley */}
      {/* depth haze over the whole valley (it is hundreds of metres down) */}
      <rect x={-600} y={-400} width={2300} height={2800} fill="#8d97a5" opacity={0.16} />
    </g>
  );
};

// ---------------------------------------------------------------- the cliff (projected)
const RIDGE = (() => {
  const pts: V[] = [];
  for (let i = 0; i <= 80; i++) {
    const x = -4600 + i * 125;
    const y = -1000 - 260 * Math.exp(-(((x - 900) / 1000) ** 2)) + 210 * Math.exp(-(((x + 560) / 420) ** 2)) + Math.max(0, Math.abs(x - 800) - 1900) * 0.4 + 60 * (hash(i * 3.7) - 0.5) + 30 * Math.sin(i * 1.7);
    pts.push([x, y]);
  }
  return pts;
})();
const ridgeAt = (x: number) => { const i = clamp(Math.floor((x + 4600) / 125), 0, 79), u = (x + 4600) / 125 - i; return lerp(RIDGE[i][1], RIDGE[i + 1][1], u); };
/** the word sits on an overhang: the face ends at a shelf under POSSIBLE; below it the cliff is cut back (a darker, hazier
 *  wall far behind, plunging to the foot) and through the gap you look straight down into the valley */
const SHELF = 2010, SHELF_B = 2120;
const EDGE_YS: number[] = (() => { const o: number[] = []; for (let y = -1500; y < SHELF_B; y += 80) o.push(y); return o; })();
const SHELF_EDGE: V[] = Array.from({ length: 49 }, (_, i) => { const x = lerp(XR(SHELF_B), XL(SHELF_B), i / 48); return [x, SHELF_B + 22 * Math.sin(i * 1.3) + 26 * (hash(i * 4.7) - 0.5)] as V; });
const CLIFF_OUT: V[] = (() => {
  const l0 = XL(-1100), r0 = XR(-1100), top: V[] = [[l0, ridgeAt(l0)], ...RIDGE.filter((p) => p[0] > l0 && p[0] < r0), [r0, ridgeAt(r0)]];
  const R = EDGE_YS.filter((y) => y > ridgeAt(r0)).map((y) => [XR(y), y] as V), Lf = EDGE_YS.filter((y) => y > ridgeAt(l0)).map((y) => [XL(y), y] as V).reverse();
  return [...top, ...R, ...SHELF_EDGE, ...Lf];
})();
/** the lit top of the shelf (a strip in front of the face) */
const SHELF_TOP: V[] = [...Array.from({ length: 25 }, (_, i) => [lerp(XL(SHELF), XR(SHELF), i / 24), SHELF + 6 * Math.sin(i * 0.9)] as V), ...Array.from({ length: 25 }, (_, i) => [lerp(XR(SHELF), XL(SHELF), i / 24), SHELF + 46 + 8 * Math.sin(i * 1.7)] as V)];
/** the cut-back wall far below the shelf */
const LXb = (y: number) => -380 + 60 * Math.sin(y * 0.0007), RXb = (y: number) => 1960 + 70 * Math.sin(y * 0.0009 + 1);
const LOWER_YS = Array.from({ length: 50 }, (_, i) => SHELF + (FOOT - SHELF) * (i / 49) ** 2.4);
const LOWER: V[] = [...LOWER_YS.map((y) => [RXb(y), y] as V), ...LOWER_YS.map((y) => [LXb(y), y] as V).reverse()];
const jag = (seed: number, x0: number, y0: number, n: number, step: number, wob: number, dir: number): V[] => {
  const p: V[] = [[x0, y0]];
  let a = dir;
  for (let i = 0; i < n; i++) { a += (hash(seed * 7.1 + i) - 0.5) * 0.9; a = lerp(a, dir, 0.3); const l = step * (0.6 + 0.8 * hash(seed + i * 3.3)); const q = p[p.length - 1]; p.push([q[0] + Math.cos(a) * l, q[1] + Math.sin(a) * l + (hash(seed * 1.3 + i) - 0.5) * wob]); }
  return p;
};
/** rock strata: every 150 down to ~4000, then further apart (they bunch up as the cliff plunges away) */
const STRATA: { y: number; pts: V[] }[] = (() => {
  const ys: number[] = [];
  for (let i = 0; i < 32; i++) ys.push(-780 + i * 150 + 40 * hash(i * 2.1));
  let y = ys[ys.length - 1], s = 170;
  while (y < FOOT * 0.8) { y += s; s *= 1.13; ys.push(y); }
  return ys.map((y0, i) => ({ y: y0, pts: Array.from({ length: 30 }, (_, k) => { const x = -900 + k * 125; return [x, y0 + 26 * Math.sin(k * 0.6 + i) + 18 * (hash(i * 31 + k) - 0.5) + x * 0.025] as V; }) }));
})();
const CLIFF_CRACKS = [
  ...Array.from({ length: 90 }, (_, i) => jag(i + 5, -700 + hash(i * 1.7) * 3000, -700 + hash(i * 2.9) * 4400, 6 + Math.floor(hash(i) * 6), 40 + 60 * hash(i * 4.1), 10, Math.PI / 2 + (hash(i * 9.7) - 0.5) * 1.2)),
  ...Array.from({ length: 50 }, (_, i) => { const y0 = 3800 * Math.pow(9, hash(i * 3.3 + 0.5)), sc = y0 / 2500; return jag(i + 300, -600 + hash(i * 6.1) * 2800, y0, 6, 60 * sc, 10 * sc, Math.PI / 2 + (hash(i * 2.9) - 0.5) * 0.9); }),
];
const CLIFF_MOSS = Array.from({ length: 60 }, (_, i) => ({ x: -600 + hash(i * 5.3) * 2800, y: -700 + hash(i * 6.1) * 3600, r: 14 + 30 * hash(i * 3.9), n: 3 + Math.floor(hash(i * 1.1) * 4) }));
const projD = (P: (p: V) => V, pts: V[], close = false) => "M" + pts.map((p) => { const q = P(p); return `${f1(q[0])} ${f1(q[1])}`; }).join("L") + (close ? "Z" : "");

const Cliff: React.FC<{ pr: Prj; between?: React.ReactNode }> = ({ pr, between }) => {
  const { P, S } = pr;
  const out = projD(P, CLIFF_OUT, true), low = projD(P, LOWER, true);
  return (
    <g>
      <defs><clipPath id="s1w-cliffclip"><path d={out} /></clipPath><clipPath id="s1w-lowclip"><path d={low} /></clipPath></defs>
      {/* the cut-back wall far below: hazier the deeper it goes, faint strata bunching toward the foot */}
      <path d={low} fill="url(#s1w-lower)" />
      <g clipPath="url(#s1w-lowclip)" opacity={0.45}>
        {STRATA.filter((s) => s.y > SHELF).map((s, i) => { const w = 9 * S([0, s.y]); return w < 0.35 ? null : <path key={`ls${i}`} d={projD(P, s.pts)} stroke="#0e1014" strokeWidth={w} fill="none" />; })}
      </g>
      <path d={projD(P, LOWER.slice(LOWER_YS.length))} stroke="#7f8896" strokeWidth={Math.max(1, 5 * pr.cam.z)} fill="none" opacity={0.35} />
      {between}
      <path d={out} fill="url(#s1w-cliff)" />
      <path d={out} fill="url(#k-asphalt)" opacity={0.16} />
      {/* the moonlit rim of the spur */}
      <path d={projD(P, CLIFF_OUT.slice(0, CLIFF_OUT.findIndex((p) => p[1] > 400)))} stroke="#9aa3b2" strokeWidth={Math.max(1, 10 * pr.cam.z)} fill="none" opacity={0.55} strokeLinejoin="round" />
      <path d={projD(P, EDGE_YS.filter((y) => y > ridgeAt(XL(-1100))).map((y) => [XL(y), y] as V))} stroke="#aab3c1" strokeWidth={Math.max(1, 7 * pr.cam.z)} fill="none" opacity={0.5} />
      <g clipPath="url(#s1w-cliffclip)">
        {STRATA.map((s, i) => {
          const w = 9 * S([0, s.y]);
          if (w < 0.35) return null;
          const d = projD(P, s.pts);
          return <g key={`st${i}`}><path d={d} stroke="#111216" strokeWidth={w} fill="none" opacity={0.75} /><path d={d} transform={`translate(0 ${f1(Math.max(0.6, w * 0.9))})`} stroke="#6d727c" strokeWidth={Math.max(0.5, w / 3)} fill="none" opacity={0.4} /></g>;
        })}
        {CLIFF_CRACKS.map((p, i) => {
          const s = S(p[0]); if (6 * s < 0.4) return null;
          const d = projD(P, p);
          return <g key={`cc${i}`}><path d={d} stroke="#0b0c0e" strokeWidth={Math.max(0.6, 6 * s)} fill="none" strokeLinejoin="round" /><path d={d} transform={`translate(${f1(3 * s)} ${f1(4 * s)})`} stroke="#727782" strokeWidth={Math.max(0.4, 2 * s)} fill="none" opacity={0.45} /></g>;
        })}
        {CLIFF_MOSS.map((m, i) => {
          const s = S([m.x, m.y]), sg = pr.sig(m.y) ** 0.6;
          return <g key={`cm${i}`} opacity={0.8}>{Array.from({ length: m.n }, (_, q) => { const c = P([m.x + q * m.r * 0.9, m.y + (q % 2) * m.r * 0.4]); return <ellipse key={q} cx={c[0]} cy={c[1]} rx={m.r * s} ry={m.r * 0.55 * s * sg} fill={q % 2 ? "#363f33" : "#414b3c"} />; })}</g>;
        })}
        {/* the light: a soft moon pool on the upper left of the face */}
        {(() => { const c = P([200, 200]), s = S([200, 200]); return <ellipse cx={c[0]} cy={c[1]} rx={2600 * s} ry={1900 * s} fill="url(#s1w-pool)" />; })()}
      </g>
      {/* the shelf POSSIBLE stands on: lit top, dark lip, then nothing */}
      <path d={projD(P, SHELF_TOP, true)} fill="#7c828c" />
      <path d={projD(P, SHELF_TOP.slice(0, 25))} stroke="#b9bec7" strokeWidth={Math.max(1, 5 * S([0, SHELF]))} fill="none" opacity={0.8} />
      <path d={projD(P, SHELF_TOP.slice(25))} stroke="#0a0b0d" strokeWidth={Math.max(1, 7 * S([0, SHELF]))} fill="none" />
      <path d={projD(P, SHELF_EDGE)} stroke="#050607" strokeWidth={Math.max(1.5, 10 * S([0, SHELF_B]))} fill="none" strokeLinejoin="round" />
    </g>
  );
};

// ---------------------------------------------------------------- the letters (projected)
/** front-face weathering for one row (clipped by the letters' mask), world geometry */
const faceTex = (row: 1 | 2) => {
  const ls = LETTERS.filter((l) => l.row === row), x0 = ls[0].x + DK[0], x1 = ls[ls.length - 1].x + UG[ls[ls.length - 1].ch].w * ls[0].L + DK[0], y0 = ls[0].y + DK[1], L = ls[0].L;
  const sd = row * 100;
  const cracks = Array.from({ length: row === 1 ? 18 : 24 }, (_, i) => jag(sd + i, x0 + hash(sd + i * 1.3) * (x1 - x0), y0 + hash(sd + i * 2.7) * L * 0.9, 5 + Math.floor(hash(sd + i) * 6), L * (0.03 + 0.04 * hash(sd + i * 5.5)), L * 0.01, Math.PI / 2 + (hash(sd + i * 7.7) - 0.5) * 1.6));
  const spalls = Array.from({ length: row === 1 ? 12 : 16 }, (_, i) => {
    const cx = x0 + hash(sd + i * 9.1) * (x1 - x0), cy = y0 + hash(sd + i * 4.3) * L, r = L * (0.02 + 0.04 * hash(sd + i * 2.2));
    return Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * Math.PI * 2; const rr = r * (0.6 + 0.6 * hash(sd + i * 11 + k)); return [cx + Math.cos(a) * rr * 1.3, cy + Math.sin(a) * rr] as V; });
  });
  const streaks = Array.from({ length: row === 1 ? 10 : 16 }, (_, i) => { const x = x0 + hash(sd + i * 3.1) * (x1 - x0), w = L * (0.02 + 0.05 * hash(sd + i * 6.6)), h = L * (0.3 + 0.6 * hash(sd + i * 8.8)); return densify([[x, y0 - 40], [x + w, y0 - 40], [x + w, y0 - 40 + h], [x, y0 - 40 + h]], 50); });
  const moss = Array.from({ length: row === 1 ? 12 : 14 }, (_, i) => ({ x: x0 + hash(sd + i * 12.1) * (x1 - x0), y: y0 + L * (hash(sd + i * 13.3) < 0.6 ? 0.015 + 0.04 * hash(sd + i) : hash(sd + i * 2.5)), r: L * (0.006 + 0.01 * hash(sd + i * 4.4)) }));
  const box = densify([[x0 - 40, y0 - 40], [x1 + 40, y0 - 40], [x1 + 40, y0 + L + 40], [x0 - 40, y0 + L + 40]], 60);
  return { cracks, spalls, streaks, moss, box };
};
const TEX1 = faceTex(1), TEX2 = faceTex(2);
const ringD = (P: (p: V) => V, rings: Ring[], o: V = [0, 0]) => rings.map((r) => projD(P, r.map((p) => [p[0] + o[0], p[1] + o[1]] as V), true)).join("");

const NEX = 12;
const STONE_BACK = "#1d1f24", STONE_EDGE = "#7b808b";
const GOLD_BACK = "#5a3c0c", GOLD_EDGE = "#e2a93a";
const LettersP: React.FC<{ pr: Prj; gI: number; gM: number }> = ({ pr, gI, gM }) => {
  const { P, S } = pr;
  const gOf = (l: Letter) => (l.ch === "I" && l.row === 1 ? gI : l.ch === "M" && l.row === 1 ? gM : 0);
  const sOf = (l: Letter) => S([l.x, l.y + l.L * 0.4]);
  const CS: V = [62 + DK[0] * 0.4, 96 + DK[1] * 0.4];
  return (
    <g>
      {/* cast shadows on the cliff (down-right) + the contact shadow at the foot of each letter */}
      {LETTERS.map((l, i) => <path key={`cs${i}`} d={ringD(P, l.rings, CS)} fillRule="evenodd" fill="#000" opacity={0.55} filter="url(#s1w-p18)" />)}
      {LETTERS.map((l, i) => <path key={`ao${i}`} d={ringD(P, l.rings)} fill="none" stroke="#000" strokeWidth={34 * sOf(l)} opacity={0.45} filter="url(#s1w-p10)" />)}
      {/* gold glow behind the I and M */}
      {LETTERS.map((l, i) => { const g = gOf(l); return g > 0.01 ? <path key={`gg${i}`} d={ringD(P, l.rings, [DK[0] * 0.6, DK[1] * 0.6])} fill={GOLD} stroke={GOLD} strokeWidth={70 * sOf(l)} opacity={0.75 * g} filter="url(#s1w-p60)" /> : null; })}
      {LETTERS.map((l, i) => {
        const g = gOf(l);
        const ex: React.ReactNode[] = [];
        for (let k = 0; k <= NEX; k++) {
          const u = k / NEX, c = mix(mix(STONE_BACK, STONE_EDGE, u ** 1.4), mix(GOLD_BACK, GOLD_EDGE, u ** 1.4), g);
          ex.push(<path key={k} d={ringD(P, l.rings, [DK[0] * u, DK[1] * u])} fillRule="evenodd" fill={c} />);
        }
        return (
          <g key={`L${i}`}>
            {ex}
            {/* bevel: lit top-left edge, dark bottom-right edge */}
            <path d={ringD(P, l.rings, [DK[0] - 6, DK[1] - 6])} fillRule="evenodd" fill={g > 0.5 ? "#fff3c8" : "#b4b8c1"} />
            <path d={ringD(P, l.rings, [DK[0] + 5, DK[1] + 6])} fillRule="evenodd" fill="#0e0f12" />
            <path d={ringD(P, l.rings, DK)} fillRule="evenodd" fill={l.row === 1 ? "url(#s1w-face1)" : "url(#s1w-face2)"} />
            {g > 0.01 && <path d={ringD(P, l.rings, DK)} fillRule="evenodd" fill="url(#s1w-goldface)" opacity={g} />}
          </g>
        );
      })}
      {/* weathering, clipped to the front faces */}
      {([[TEX1, "url(#s1w-m1)", Math.max(gI, gM)], [TEX2, "url(#s1w-m2)", 0]] as const).map(([tx, m, g], r) => (
        <g key={`tx${r}`} mask={m}>
          <path d={projD(P, tx.box, true)} fill="url(#k-concrete)" opacity={0.2} />
          {tx.streaks.map((s, i) => <path key={`s${i}`} d={projD(P, s, true)} fill="url(#s1w-streak)" opacity={1 - 0.85 * g} />)}
          {tx.spalls.map((p, i) => { const s = S(p[0]); return <g key={`p${i}`} opacity={1 - 0.8 * g}><path d={projD(P, p, true)} fill="#2a2c32" opacity={0.55} /><path d={projD(P, p.slice(2, 6))} stroke="#c5c9d1" strokeWidth={(r ? 3 : 4) * s} fill="none" opacity={0.5} /></g>; })}
          {tx.cracks.map((p, i) => { const s = S(p[0]), d = projD(P, p); return <g key={`c${i}`} opacity={1 - 0.6 * g}><path d={d} stroke="#0c0d10" strokeWidth={(r ? 3 : 4) * s} fill="none" strokeLinejoin="round" /><path d={d} transform={`translate(${f1(2 * s)} ${f1(3 * s)})`} stroke="#aeb3bc" strokeWidth={1.6 * s} fill="none" opacity={0.5} /></g>; })}
          {tx.moss.map((m2, i) => { const c = P([m2.x, m2.y]), s = S([m2.x, m2.y]), r2 = m2.r * s; return <g key={`m${i}`} opacity={0.85 * (1 - 0.95 * g)}><ellipse cx={c[0]} cy={c[1]} rx={r2 * 2.2} ry={r2} fill="#30372e" /><ellipse cx={c[0] + r2 * 1.4} cy={c[1] + r2 * 0.5} rx={r2 * 1.2} ry={r2 * 0.7} fill="#30372e" /><ellipse cx={c[0] - r2 * 0.4} cy={c[1] - r2 * 0.3} rx={r2 * 0.9} ry={r2 * 0.4} fill="#475140" /></g>; })}
        </g>
      ))}
    </g>
  );
};

// ---------------------------------------------------------------- the stone lip above the I (flat: always above the seam)
/** its front face (relative to LEDGE) and the jagged stub left on the cliff after it breaks */
const LIP_FRONT: V[] = [[-84, -2], [70, -6], [84, 10], [74, 34], [-60, 38], [-90, 18]];
const LIP_TOP: V[] = [[-84, -2], [70, -6], [44, -26], [-110, -22]];
const LIP_STUB: V[] = [[-110, -22], [44, -26], [36, -12], [8, -4], [-30, -14], [-70, -6], [-100, -12]];
const relD = (o: V, pts: V[]) => "M" + pts.map((p) => `${f1(o[0] + p[0])} ${f1(o[1] + p[1])}`).join("L") + "Z";
const Lip: React.FC<{ t: number }> = ({ t }) => {
  if (t >= BREAK) return <g><path d={relD(LEDGE, LIP_STUB)} fill="#24262b" stroke="#08090b" strokeWidth={3} strokeLinejoin="round" /><path d={`M${LEDGE[0] - 104} ${LEDGE[1] - 14}L${LEDGE[0] - 30} ${LEDGE[1] - 12}L${LEDGE[0] + 34} ${LEDGE[1] - 14}`} stroke="#8e939c" strokeWidth={3} fill="none" opacity={0.6} /></g>;
  const tip = 3 * sm(17, 21.5, t); // the lip starts to tip under his weight
  const crack = clamp((t - 12) / 9);
  const cp: V[] = [[-6, -4], [4, 6], [-4, 16], [8, 26], [2, 38]];
  return (
    <g transform={`rotate(${f1(tip)} ${LEDGE[0] - 100} ${LEDGE[1] - 20})`}>
      <path d={relD([LEDGE[0] + 30, LEDGE[1] + 46], LIP_FRONT)} fill="#000" opacity={0.45} filter="url(#s1w-b10)" />
      <path d={relD(LEDGE, LIP_TOP)} fill="#a4a9b3" stroke="#08090b" strokeWidth={2.5} strokeLinejoin="round" />
      <path d={relD(LEDGE, LIP_FRONT)} fill="#585c64" stroke="#08090b" strokeWidth={3} strokeLinejoin="round" />
      <path d={`M${LEDGE[0] - 82} ${LEDGE[1] + 2}L${LEDGE[0] + 68} ${LEDGE[1] - 2}`} stroke="#cfd3da" strokeWidth={3} opacity={0.7} />
      {crack > 0 && <path d={"M" + cp.slice(0, 1 + Math.ceil(crack * (cp.length - 1))).map((p) => `${f1(LEDGE[0] + 18 + p[0])} ${f1(LEDGE[1] + p[1])}`).join("L")} stroke="#050506" strokeWidth={4} fill="none" strokeLinejoin="round" />}
    </g>
  );
};
/** the broken lip: falls with him, smashes on the I's corner (30), ricochets out and drops into the void (world) */
const lipAt = (t: number): { p: V; rot: number } | null => {
  const k = t - BREAK; if (k < 0) return null;
  const kb = CORNER_HIT - BREAK, a = (2 * (G[1] - 12 - LEDGE[1])) / (kb * kb);
  if (k < kb) return { p: [LEDGE[0] + 4.2 * k, LEDGE[1] + 0.5 * a * k * k], rot: 3 + k * 6 };
  const k2 = k - kb;
  return { p: [LEDGE[0] + 4.2 * kb + 6.5 * k2, G[1] - 12 + 2 * k2 + 0.5 * 5 * k2 * k2], rot: 3 + kb * 6 + k2 * 17 };
};

// ---------------------------------------------------------------- debris, sparks, dust
type Deb = { t0: number; p: V; v: V; r: number; spin: number };
const GRAV = 2.3;
const DEBRIS: Deb[] = (() => {
  const a: Deb[] = [];
  const burst = (t0: number, p: V, n: number, vx: number, vy: number, r0: number, r1: number, seed: number) => {
    for (let i = 0; i < n; i++) a.push({ t0: t0 + hash(seed + i * 1.7) * 2, p: [p[0] + (hash(seed + i * 2.3) - 0.5) * 30, p[1] + (hash(seed + i * 3.1) - 0.5) * 16], v: [vx * (hash(seed + i * 4.9) - 0.5) * 2, vy * hash(seed + i * 5.3)], r: r0 + (r1 - r0) * hash(seed + i * 6.7) ** 2, spin: (hash(seed + i * 7.9) - 0.5) * 40 });
  };
  // grit already trickling from under his fingers (some of it far below on frame 0), then the lip crumbling 13-21
  [-50, -42, -34, -27, -20, -14, -8, -3, 3, 8].forEach((f, i) => burst(f, [LEDGE[0] + 6, LEDGE[1] + 8], 2 + (i % 2), 2.6, 1.5, 3, 8, 50 + i * 7));
  [13, 15.5, 18, 20].forEach((f, i) => burst(f, [LEDGE[0] + (i % 2 ? 34 : -24), LEDGE[1] + 26], 4, 3, 2, 3, 7, 90 + i * 11));
  burst(BREAK, [LEDGE[0] + 10, LEDGE[1] + 12], 12, 6, 2, 3, 12, 130); // the lip snaps
  burst(CORNER_HIT, [G[0] + 40, G[1] - 6], 12, 9, -6, 3, 12, 150); // the chunk smashes on the I's corner
  burst(CATCH, G, 6, 4, 1, 3, 8, 170); // fingers slam onto the lip
  // feet scrabbling on the I's face
  for (let f = CATCH + 5; f < 60; f += 5) { const b = hangWB(f); burst(f, b.fN, 2, 3, 2, 3, 9, f * 13.1); }
  SLIPS.forEach((s, i) => burst(s, G, 5, 3, 1, 3, 7, 200 + i * 17));
  burst(100, RK, 6, 3, 1, 3, 8, 300); // wrenching the chunk out
  HITS.forEach((h, i) => { burst(h, spikeEnd(h), 13 + 4 * i, 9, -10, 3, 10 + 2 * i, 400 + i * 31); burst(h + 1, [AC[0] + 10, AC[1] + 40], 3 + i, 3, 2, 9, 16, 460 + i * 13); });
  burst(166, [AC[0] + 30, AC[1] - 50], 5, 3, 1, 3, 8, 520); // grit off the edge as he mantles
  return a;
})();
const debAt = (d: Deb, t: number): V | null => { const k = t - d.t0; if (k < 0) return null; return [d.p[0] + d.v[0] * k, d.p[1] + d.v[1] * k + 0.5 * GRAV * k * k]; };
/** a falling thing seen through the plunge: scaled by its depth, fades into the mist */
const fadeOf = (pr: Prj, y: number) => clamp(pr.sig(y) * 7);
const Debris: React.FC<{ t: number; pr: Prj }> = ({ t, pr }) => (
  <g>
    {DEBRIS.map((d, i) => {
      const w = debAt(d, t); if (!w || t - d.t0 > 190) return null;
      const s = pr.S(w), r = d.r * s; if (r < 0.5) return null;
      const p = pr.P(w); if (p[1] > 2000) return null;
      return <g key={i} transform={`translate(${f1(p[0])} ${f1(p[1])}) rotate(${f1((t - d.t0) * d.spin)})`} opacity={fadeOf(pr, w[1])}><path d={`M${f1(-r)} 0L${f1(-r * 0.3)} ${f1(-r * 0.8)}L${f1(r)} ${f1(-r * 0.3)}L${f1(r * 0.6)} ${f1(r * 0.7)}L${f1(-r * 0.5)} ${f1(r * 0.7)}Z`} fill="#62656c" stroke="#0b0b0d" strokeWidth={Math.max(0.5, 1.5 * s)} /><path d={`M${f1(-r * 0.3)} ${f1(-r * 0.8)}L${f1(r)} ${f1(-r * 0.3)}`} stroke="#c4c7ce" strokeWidth={Math.max(0.5, 1.8 * s)} /></g>;
    })}
  </g>
);
const Dust: React.FC<{ t: number }> = ({ t }) => {
  const src: [number, V, number][] = [[BREAK, add(LEDGE, [10, 16]), 0.9], [CORNER_HIT, [G[0] + 40, G[1] - 6], 1.1], [CATCH, G, 0.6], ...SLIPS.map((s) => [s, G, 0.7] as [number, V, number]), [100, RK, 0.8], ...HITS.map((h) => [h, spikeEnd(h), 1.2] as [number, V, number])];
  return (
    <g>
      {src.map(([t0, p, s], k) => {
        const age = t - t0; if (age < 0 || age > 26) return null;
        return [0, 1, 2].map((q) => <circle key={`${k}${q}`} cx={p[0] + age * (1.4 + q) * (q === 1 ? -1 : 1)} cy={p[1] + (q - 1) * 10 + age * 0.6} r={(9 + age * 1.8 + q * 5) * s} fill="#8c8a84" opacity={0.28 * (1 - age / 26)} />);
      })}
    </g>
  );
};
const Sparks: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {HITS.map((h, i) => {
      const age = t - h; if (age < 0 || age > 16) return null;
      const e = spikeEnd(h);
      return (
        <g key={i}>
          {age < 4 && <circle cx={e[0]} cy={e[1]} r={22 + 34 * age} fill="#fff6dc" opacity={0.8 * (1 - age / 4)} filter="url(#s1w-b10)" />}
          {age < 3 && <circle cx={e[0]} cy={e[1]} r={14 + 6 * age} fill="#ffffff" opacity={1 - age / 3} />}
          {Array.from({ length: 16 + 4 * i }, (_, q) => {
            const life = 7 + 8 * hash(i * 50 + q), k = age; if (k > life) return null;
            const a = (-170 + 200 * hash(i * 31 + q * 3.3)) * (Math.PI / 180), sp = 9 + 18 * hash(i * 17 + q * 1.9);
            const v: V = [Math.cos(a) * sp, Math.sin(a) * sp], p: V = [e[0] + v[0] * k, e[1] + v[1] * k + 0.5 * 1.3 * k * k];
            const vv: V = [v[0], v[1] + 1.3 * k];
            return <line key={q} x1={p[0]} y1={p[1]} x2={p[0] - vv[0] * 0.9} y2={p[1] - vv[1] * 0.9} stroke="#fff1c2" strokeWidth={3.2} strokeLinecap="round" opacity={1 - k / life} />;
          })}
        </g>
      );
    })}
  </g>
);

// ---------------------------------------------------------------- the spike + its crater + the comma scar (flat)
const SPALL_T = HITS[2];
const Spike: React.FC<{ t: number; gA: number }> = ({ t, gA }) => {
  const e = spikeEnd(t), r = craterR(t), sag = spikeSag(t);
  const tailK = clamp(sinkK(t) / 2.2);
  const spall = t >= SPALL_T; // the comma slab breaks out on the 3rd hit
  const glint = sm(86, 90, t) * (1 - sm(95, 100, t));
  const heat = sm(172, 181, t); // the spike starts to glow as he rises onto it
  const head = 13 + 2.2 * Math.min(3, sinkK(t));
  const crackPts = Array.from({ length: 9 }, (_, i) => tailPt((i / 8) * tailK));
  return (
    <g>
      {/* the original hairline crack */}
      <path d={`M${AC[0] - 4} ${AC[1] - 80} L${AC[0] + 6} ${AC[1] - 40} L${AC[0] - 2} ${AC[1] - 10} L${AC[0] + 4} ${AC[1] + 30} L${AC[0] + 18} ${AC[1] + 70} L${AC[0] + 10} ${AC[1] + 120}`} stroke="#07080a" strokeWidth={5} fill="none" strokeLinejoin="round" />
      {/* the comma scar (after the spall): a deep recess, shadowed top wall, lit lower rim */}
      {spall && <g>
        <path d={COMMA_TAIL} fill="#131418" />
        <path d={COMMA_TAIL} fill="none" stroke="#8e939c" strokeWidth={5} transform="translate(4 5)" opacity={0.65} />
        <path d={COMMA_TAIL} fill="#000" opacity={0.6} transform="translate(-3 -4)" />
      </g>}
      {/* the tail crack, growing with each hit (before the spall) */}
      {!spall && tailK > 0.02 && <path d={pd(crackPts)} stroke="#050506" strokeWidth={4 + 4 * tailK} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      {/* the crater: chipped pocket round the spike */}
      <circle cx={AC[0]} cy={AC[1]} r={r} fill="#15161a" />
      <path d={`M${AC[0] - r * 0.9} ${AC[1] + r * 0.45} A${r} ${r} 0 0 0 ${AC[0] + r * 0.95} ${AC[1] + r * 0.3}`} stroke="#9a9fa8" strokeWidth={4} fill="none" opacity={0.7} />
      <circle cx={AC[0] - r * 0.15} cy={AC[1] - r * 0.2} r={r * 0.7} fill="#000" opacity={0.5} />
      {/* GOLD: the scar fills with light -> an apostrophe */}
      {gA > 0.01 && <g>
        <g opacity={0.9 * gA} filter="url(#s1w-b60)"><circle cx={AC[0]} cy={AC[1]} r={AR_ + 26} fill={GOLD} /><path d={commaTail(AR_ + 18)} fill={GOLD} /></g>
        <g opacity={0.8 * gA} filter="url(#s1w-b18)"><circle cx={AC[0]} cy={AC[1]} r={AR_ + 8} fill="#ffdc7a" /><path d={commaTail(AR_ + 6)} fill="#ffdc7a" /></g>
        <g opacity={gA}><circle cx={AC[0]} cy={AC[1]} r={AR_} fill="url(#s1w-goldcore)" /><path d={COMMA_TAIL} fill="url(#s1w-goldcore)" /></g>
      </g>}
      {/* the spike: tapered iron shaft + a hammered (mushroomed) head */}
      {(() => {
        const dx = e[0] - SB[0], dy = e[1] - SB[1], n = Math.hypot(dx, dy) || 1, px = -dy / n, py = dx / n;
        const w0 = 8, w1 = 10;
        const body = `M${f1(SB[0] + px * w0)} ${f1(SB[1] + py * w0)}L${f1(e[0] + px * w1)} ${f1(e[1] + py * w1)}L${f1(e[0] - px * w1)} ${f1(e[1] - py * w1)}L${f1(SB[0] - px * w0)} ${f1(SB[1] - py * w0)}Z`;
        const iron = mix("#3d4046", "#e7b54a", heat), hi = mix("#b9bec7", "#fff2c4", heat);
        return (
          <g>
            {heat > 0.01 && <circle cx={(SB[0] + e[0]) / 2} cy={(SB[1] + e[1]) / 2} r={60} fill={GOLD} opacity={0.6 * heat} filter="url(#s1w-b18)" />}
            <path d={body} fill={iron} stroke="#060607" strokeWidth={2.5} strokeLinejoin="round" />
            <path d={`M${f1(SB[0] - px * (w0 - 3))} ${f1(SB[1] - py * (w0 - 3))}L${f1(e[0] - px * (w1 - 3))} ${f1(e[1] - py * (w1 - 3))}`} stroke={hi} strokeWidth={3} opacity={0.8} />
            <ellipse cx={e[0]} cy={e[1]} rx={head} ry={head * 0.86} transform={`rotate(${f1(sag * 0.4)} ${f1(e[0])} ${f1(e[1])})`} fill={mix("#4a4d54", "#f2c45a", heat)} stroke="#060607" strokeWidth={2.5} />
            <ellipse cx={e[0] - head * 0.25} cy={e[1] - head * 0.3} rx={head * 0.45} ry={head * 0.3} fill={hi} opacity={0.7} />
          </g>
        );
      })()}
      {/* the glint that makes him look (88-98) */}
      {glint > 0.01 && <g transform={`translate(${f1(e[0] - 4)} ${f1(e[1] - 6)}) rotate(${f1(t * 3)})`} opacity={glint}>
        <circle r={46} fill="#ffffff" opacity={0.35} filter="url(#s1w-b10)" />
        <path d="M0 -70 L7 -7 L70 0 L7 7 L0 70 L-7 7 L-70 0 L-7 -7Z" fill="#ffffff" />
      </g>}
    </g>
  );
};

/** the chunk in the I's edge, the notch it leaves, and the rock in his hand (flat) */
const CHUNK: V[] = [[-26, -30], [6, -36], [18, -10], [16, 26], [-10, 34], [-30, 8]];
const chunkAt = (c: V, s = 1, rot = 0) => "M" + CHUNK.map((p) => { const q = rot2([p[0] * s, p[1] * s], rot); return `${f1(c[0] + q[0])} ${f1(c[1] + q[1])}`; }).join("L") + "Z";
const Notch: React.FC<{ t: number; gI: number }> = ({ t, gI }) => {
  const out: React.ReactNode[] = [];
  if (t < 100.5) out.push(<g key="ch"><path d={chunkAt(RK)} fill="#575b63" stroke="#0a0a0c" strokeWidth={5} strokeLinejoin="round" /><path d={`M${RK[0] - 24} ${RK[1] - 28}L${RK[0] + 6} ${RK[1] - 34}`} stroke="#c4c8d0" strokeWidth={3} opacity={0.6} /></g>);
  else out.push(<g key="no" opacity={1 - gI}><path d={chunkAt(RK)} fill="#0b0c0e" /><path d={`M${RK[0] - 30} ${RK[1] + 8}L${RK[0] - 10} ${RK[1] + 34}L${RK[0] + 16} ${RK[1] + 26}`} stroke="#9a9fa8" strokeWidth={4} fill="none" opacity={0.6} /></g>);
  return <g>{out}</g>;
};
const Rock: React.FC<{ t: number; wrist: V; elbow: V }> = ({ t, wrist, elbow }) => {
  const out: React.ReactNode[] = [];
  if (t >= 100.5 && t < ROCK_DROP) {
    const dx = wrist[0] - elbow[0], dy = wrist[1] - elbow[1], n = Math.hypot(dx, dy) || 1;
    const c: V = [wrist[0] + (dx / n) * 14, wrist[1] + (dy / n) * 14], rot = (Math.atan2(dy, dx) * 180) / Math.PI;
    let sx = 1, sy = 1;
    const imp = HITS.find((h) => t >= h && t < h + 3);
    if (imp !== undefined) { const k = 1 - (t - imp) / 3; sx = 1 + 0.2 * k; sy = 1 - 0.18 * k; }
    out.push(<g key="rk" transform={`translate(${f1(c[0])} ${f1(c[1])}) rotate(${f1(rot)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`}>
      <path d={chunkAt([0, 0], 0.95)} fill="#7a7e87" stroke="#08080a" strokeWidth={3.5} strokeLinejoin="round" />
      <path d={`M${-19} ${-22}L${4} ${-27}`} stroke="#d0d4dc" strokeWidth={3} opacity={0.7} />
    </g>);
  }
  return <g>{out}</g>;
};

/** things that fall into the void (projected): the broken lip, the comma slab, the dropped rock */
const Falling: React.FC<{ t: number; pr: Prj }> = ({ t, pr }) => {
  const out: React.ReactNode[] = [];
  const put = (key: string, w: V, rot: number, body: (s: number) => React.ReactNode) => {
    const s = pr.S(w), p = pr.P(w); if (s < 0.004 || p[1] > 2050) return;
    out.push(<g key={key} transform={`translate(${f1(p[0])} ${f1(p[1])}) scale(${s.toFixed(4)}) rotate(${f1(rot)})`} opacity={fadeOf(pr, w[1])}>{body(s)}</g>);
  };
  const lp = lipAt(t);
  if (lp) put("lip", lp.p, lp.rot, () => <g><path d={relD([0, 0], LIP_TOP)} fill="#a4a9b3" stroke="#08090b" strokeWidth={3} /><path d={relD([0, 0], LIP_FRONT)} fill="#585c64" stroke="#08090b" strokeWidth={3} strokeLinejoin="round" /></g>);
  if (t >= SPALL_T) {
    const fk = t - SPALL_T, c: V = [AC[0] - 6, AC[1] + 125];
    put("slab", [c[0] + 1.5 * fk, c[1] + 0.5 * GRAV * fk * fk + 2 * fk], fk * 2.2, () => <g transform={`translate(${-c[0]} ${-c[1]})`}><path d={COMMA_TAIL} fill="#565a62" stroke="#0b0b0d" strokeWidth={3} /><path d={COMMA_TAIL} fill="none" stroke="#b8bcc4" strokeWidth={3} opacity={0.5} transform="translate(-2 -3)" /></g>);
  }
  if (t >= ROCK_DROP) {
    const k = t - ROCK_DROP;
    put("rock", [DROP_P[0] + 2 * k, DROP_P[1] + 6 + 0.5 * GRAV * k * k], k * 18, () => <g><path d={chunkAt([0, 0], 0.95)} fill="#7a7e87" stroke="#08080a" strokeWidth={3.5} strokeLinejoin="round" /><path d={`M${-19} ${-22}L${4} ${-27}`} stroke="#d0d4dc" strokeWidth={3} opacity={0.7} /></g>);
  }
  return <g>{out}</g>;
};

/** the near hand's fingers: curled over the stone lip, open in the drop, fingertips on the I's edge (3 slip 44/62/80) */
const Fingers: React.FC<{ t: number; wrist: V }> = ({ t, wrist }) => {
  if (t > 167) return null;
  const out: React.ReactNode[] = [];
  const onLip = t < BREAK, falling = t >= BREAK && t < CATCH, lipY = onLip ? LEDGE[1] : G[1];
  for (let i = 0; i < 4; i++) {
    const x = wrist[0] - 10 + i * 7;
    if (falling) { out.push(<path key={i} d={`M${f1(x)} ${f1(wrist[1])}L${f1(x - 3 + i)} ${f1(wrist[1] - 24)}`} stroke={YOU_C} strokeWidth={7} strokeLinecap="round" />); continue; }
    const st = onLip ? 999 : SLIPS[i] ?? 999, k = sm(st, st + 4, t), y0 = 16 * k;
    const tremble = (t > 12 && t < BREAK) || (t > 84 && t < 158) ? Math.sin(t * 2.6 + i) * (onLip ? 2.4 : t > 100 && t < 150 ? 2 : 1.4) : 0;
    const curl = onLip ? 10 : 5; // fingertips only after the catch
    out.push(<path key={i} d={`M${f1(x)} ${f1(wrist[1] - 2 + y0 * 0.3)} Q${f1(x - 2)} ${f1(lipY - 12 + y0)} ${f1(x - curl)} ${f1(lipY - 14 + y0 + tremble + (onLip ? 0 : 6))}`} stroke={YOU_C} strokeWidth={7} strokeLinecap="round" fill="none" opacity={1 - 0.8 * k} />);
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- the air below him: mist layers + birds (projected)
/** wisps of cloud drifting in the air between him and the valley floor (valley space: gx, gr, height a, size r) */
const WISPS = Array.from({ length: 18 }, (_, i) => ({ gx: (hash(i * 3.3) - 0.5) * 1.2, gr: -0.4 + 1.4 * hash(i * 5.1) ** 1.6, a: 0.1 + 0.55 * hash(i * 7.7), r: 0.04 + 0.07 * hash(i * 2.2), v: (hash(i * 9.9) - 0.5) * 0.0016 }));
const Mist: React.FC<{ t: number; pr: Prj }> = ({ t, pr }) => (
  <g>
    {WISPS.map((w, i) => {
      const q = pr.fl(w.gx + w.v * t, w.gr, w.a), rx = pr.fs(w.gr, w.a) * w.r;
      if (q[1] < pr.hy || q[1] > 2300 || rx < 4 || rx > 2500) return null;
      return <ellipse key={`w${i}`} cx={q[0]} cy={q[1]} rx={rx} ry={rx * 0.26} fill="#c8d0da" opacity={0.24} filter="url(#s1w-p30)" />;
    })}
    {(() => { const vy = Math.min(pr.vpY, 2400); return <ellipse cx={540} cy={vy} rx={760} ry={190} fill="#a7b1be" opacity={0.3} filter="url(#s1w-p30)" />; })()}
  </g>
);
/** birds gliding far below his feet (valley space: they sit in the air at height a above the floor) */
const BIRDS = [{ gx: -0.2, gr: -0.06, a: 0.62, v: 0.0011, ph: 0 }, { gx: 0.28, gr: 0.02, a: 0.5, v: -0.0008, ph: 2.1 }, { gx: -0.05, gr: 0.12, a: 0.35, v: 0.0006, ph: 4 }];
const Birds: React.FC<{ t: number; pr: Prj }> = ({ t, pr }) => (
  <g>
    {BIRDS.map((b, i) => {
      const gx = b.gx + b.v * t + 0.01 * Math.sin(t * 0.05 + b.ph), q = pr.fl(gx, b.gr + 0.006 * Math.sin(t * 0.07 + b.ph), b.a), span = pr.fs(b.gr, b.a) * 0.03;
      if (span < 3 || span > 200 || q[1] > 1960 || q[1] < pr.hy) return null;
      const f = Math.sin(t * 0.55 + b.ph * 3), tipY = -0.42 * span * f, midY = -0.18 * span * (0.4 + f);
      const d = `M${f1(-span)} ${f1(tipY)}Q${f1(-span * 0.45)} ${f1(midY - span * 0.12)} 0 0Q${f1(span * 0.45)} ${f1(midY - span * 0.12)} ${f1(span)} ${f1(tipY)}`;
      return <g key={i} transform={`translate(${f1(q[0])} ${f1(q[1])}) scale(${b.v < 0 ? -1 : 1} 1)`}>
        <path d={d} stroke="#0b0c0f" strokeWidth={Math.max(2.5, span * 0.13)} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d={d} stroke="#d5dae2" strokeWidth={Math.max(1.4, span * 0.07)} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx={span * 0.06} cy={span * 0.03} rx={span * 0.16} ry={span * 0.06} fill="#d5dae2" stroke="#0b0c0f" strokeWidth={1} />
      </g>;
    })}
  </g>
);

// ---------------------------------------------------------------- the opening: SIDE PROFILE (0-60)
// The cliff seen edge-on on the right of the frame (u = distance out from the cliff face, + = into the rock; y = the same
// world height as the front view). The carved letters stand out 170 from the face: the IM row (0-1100) and POSSIBLE
// (1360-1880) are slabs in the profile with a deep notch between; the POSSIBLE shelf juts out at 2010, then the cliff is
// cut back and plunges into the mist. Everything left of the rock is empty air over a valley far, far below.
const ZP = 0.9, CUP = -289;
const cyP = (t: number) => 162 + 70 * sm(CATCH - 2, 44, t);
const pS = (t: number, q: V): V => [540 + ZP * (q[0] - CUP), 960 + ZP * (q[1] - cyP(t))];
/** world (front-view) -> profile coords for YOU: the wrist goes from the stone lip's tip to the I's top corner in the drop */
const figOff = (t: number): V => { const u = clamp((t - BREAK) / (CATCH - BREAK)); return [lerp(-250 - W_LEDGE[0], -190 - WRIST0[0], u), lerp(0, -60, u * u)]; };
/** the orbit 44-60: the profile whips out left, the front view whips in from the right; YOU stays in frame */
const ORB0 = 44, ORB1 = 60;
const orbU = (t: number) => ease.inOut(clamp((t - ORB0) / (ORB1 - ORB0)));
type Xf = { s: number; tx: number; ty: number };
const figXf = (t: number): Xf => {
  const o = figOff(t), pf: Xf = { s: ZP, tx: 540 + ZP * (o[0] - CUP), ty: 960 + ZP * (o[1] - cyP(t)) };
  const { c, z } = cam1(t), ff: Xf = { s: z, tx: 540 - z * c[0] - whipX(t), ty: 960 - z * c[1] };
  const u = orbU(t);
  return u <= 0 ? pf : u >= 1 ? ff : { s: lerp(pf.s, ff.s, u), tx: lerp(pf.tx, ff.tx, u), ty: lerp(pf.ty, ff.ty, u) };
};
const figS = (t: number, p: V): V => { const x = figXf(t); return [x.s * p[0] + x.tx, x.s * p[1] + x.ty]; };

const pj = (seed: number, y: number) => 13 * Math.sin(y * 0.013 + seed) + 8 * Math.sin(y * 0.037 + seed * 2) + 7 * (hash(Math.floor(y / 30) + seed * 50) - 0.5);
const PROFILE: V[] = (() => {
  const o: V[] = [];
  const wall = (y0: number, y1: number, base: number, sd: number) => { for (let y = y0; y < y1; y += 22) o.push([base + pj(sd, y), y]); };
  wall(-1600, -6, 0, 1);
  o.push([pj(1, 0), 0], [-170, 0]);
  for (let y = 26; y < 1100; y += 36) o.push([-170 + 4 * Math.sin(y * 0.05) + 5 * (hash(y * 0.37) - 0.5), y]);
  o.push([-170, 1100], [10, 1100]);
  wall(1112, 1360, 16, 2);
  o.push([14, 1360], [-170, 1360]);
  for (let y = 1390; y < 1880; y += 36) o.push([-170 + 4 * Math.sin(y * 0.06) + 4 * (hash(y * 0.71) - 0.5), y]);
  o.push([-170, 1880], [8, 1880]);
  wall(1892, 2002, 6, 3);
  o.push([-80, 2006], [-286, 2000], [-298, 2048], [-264, 2116], [-120, 2134], [60, 2152], [220, 2214]);
  for (let y = 2260; y < 9000; y += 50) o.push([270 + 50 * Math.sin(y * 0.004) + 2 * pj(3, y), y]);
  o.push([4000, 9000], [4000, -1600]);
  return o;
})();
const P_STRATA = Array.from({ length: 60 }, (_, i) => { const y = -1500 + i * 150 + 50 * hash(i * 2.3); return Array.from({ length: 14 }, (_, k) => [-200 + k * 160, y + 20 * Math.sin(k * 0.8 + i) + 14 * (hash(i * 13 + k) - 0.5) + k * 3] as V); });
const P_CRACKS = Array.from({ length: 40 }, (_, i) => jag(i + 700, -150 + hash(i * 1.9) * 1400, -1400 + hash(i * 2.7) * 7000, 6, 50 + 50 * hash(i), 10, Math.PI / 2 + (hash(i * 9.1) - 0.5) * 1.1));
const SLAB1: V[] = [[0, 0], [-170, 0], [-170, 1100], [0, 1100]], SLAB2: V[] = [[0, 1360], [-170, 1360], [-170, 1880], [0, 1880]];
const LIP_P: V[] = [[0, -160], [-250, -156], [-284, -148], [-292, -132], [-268, -116], [-150, -110], [0, -102]];
const LIP_STUB_P: V[] = [[0, -160], [-58, -152], [-44, -132], [-22, -118], [0, -104]];
const ProfileRock: React.FC<{ t: number }> = ({ t }) => {
  const tip = -3 * sm(17, 21.5, t), crack = clamp((t - 12) / 9);
  const CR: V[] = [[-118, -158], [-128, -146], [-116, -134], [-130, -122], [-124, -110]];
  return (
    <g>
      <defs><clipPath id="s1w-pclip"><path d={pd(PROFILE) + "Z"} /></clipPath></defs>
      <path d={pd(PROFILE) + "Z"} fill="url(#s1w-prock)" />
      <g clipPath="url(#s1w-pclip)">
        {P_STRATA.map((q, i) => <g key={`ps${i}`}><path d={pd(q)} stroke="#0d0e11" strokeWidth={8} fill="none" opacity={0.7} /><path d={pd(q)} transform="translate(0 8)" stroke="#6b707a" strokeWidth={2.5} fill="none" opacity={0.35} /></g>)}
        {P_CRACKS.map((q, i) => <path key={`pc${i}`} d={pd(q)} stroke="#08090b" strokeWidth={5} fill="none" strokeLinejoin="round" />)}
        {/* the carved letters' side faces: lighter dressed stone, lit from the upper left */}
        {[SLAB1, SLAB2].map((sl, i) => <g key={`sl${i}`}>
          <path d={pd(sl) + "Z"} fill="url(#s1w-pslab)" />
          <path d={pd([sl[0], sl[1]])} stroke="#d5d9e0" strokeWidth={7} />
          <path d={pd([sl[1], sl[2]])} stroke="#9aa1ac" strokeWidth={5} />
          <path d={pd([sl[2], sl[3]])} stroke="#050607" strokeWidth={8} />
          <path d={pd([[sl[2][0], sl[2][1] + 4], [sl[3][0], sl[3][1] + 4], [sl[3][0], sl[3][1] + 90], [sl[2][0] + 40, sl[2][1] + 60]]) + "Z"} fill="#000" opacity={0.45} filter="url(#s1w-b10)" />
        </g>)}
      </g>
      {/* moonlight on the profile edge */}
      <path d={pd(PROFILE.slice(0, PROFILE.findIndex((q) => q[1] > 2250)))} stroke="#aeb6c3" strokeWidth={5} fill="none" opacity={0.6} strokeLinejoin="round" />
      {/* the stone lip he starts on (cracks 12-21, tips, snaps 22) */}
      {t < BREAK ? <g transform={`rotate(${f1(tip)} 0 -130)`}>
        <path d={pd(LIP_P) + "Z"} fill="#5d616a" stroke="#07080a" strokeWidth={3} strokeLinejoin="round" />
        <path d={pd(LIP_P.slice(0, 4))} stroke="#d0d4db" strokeWidth={5} fill="none" />
        {crack > 0 && <path d={pd(CR.slice(0, 1 + Math.ceil(crack * 4)))} stroke="#030304" strokeWidth={4} fill="none" />}
      </g> : <path d={pd(LIP_STUB_P) + "Z"} fill="#3a3d44" stroke="#07080a" strokeWidth={3} />}
    </g>
  );
};
/** a falling thing seen from the side: real drop near the top, then it recedes (shrinks, slows on screen, fades) */
const PFALL_Y = 300;
const pFall = (t: number, q: V): { p: V; sc: number } => {
  const s0 = pS(t, [q[0], Math.min(q[1], PFALL_Y)]);
  if (q[1] <= PFALL_Y) return { p: s0, sc: 1 };
  const L = Math.max(200, 1860 - s0[1]), dS = ZP * (q[1] - PFALL_Y), k = 1 / (1 + dS / L);
  return { p: [s0[0], s0[1] + dS * k], sc: k * k };
};
const P_DEB: Deb[] = (() => {
  const a: Deb[] = [];
  const burst = (t0: number, p: V, n: number, vx: number, vy: number, r0: number, r1: number, seed: number) => {
    for (let i = 0; i < n; i++) a.push({ t0: t0 + hash(seed + i * 1.7) * 2, p: [p[0] + (hash(seed + i * 2.3) - 0.5) * 30, p[1] + (hash(seed + i * 3.1) - 0.5) * 12], v: [vx * (hash(seed + i * 4.9) - 0.7) * 2, vy * hash(seed + i * 5.3)], r: r0 + (r1 - r0) * hash(seed + i * 6.7) ** 2, spin: (hash(seed + i * 7.9) - 0.5) * 40 });
  };
  [-60, -50, -41, -33, -26, -19, -13, -7, -2, 4, 9].forEach((f, i) => burst(f, [-262, -112], 2 + (i % 2), 1.4, 1.5, 3, 8, 610 + i * 7));
  [13, 15.5, 18, 20].forEach((f, i) => burst(f, [-150 - 40 * (i % 3), -108], 4, 1.6, 2, 3, 7, 690 + i * 11));
  burst(BREAK, [-200, -120], 12, 3, 2, 3, 12, 730);
  burst(CORNER_HIT, [-165, -6], 12, 5, -5, 3, 12, 750);
  burst(CATCH, [-185, 2], 6, 2.5, 1, 3, 8, 770);
  for (let f = CATCH + 5; f < 60; f += 5) burst(f, [-172, hangWB(f).fN[1] - 60], 2, 2, 2, 3, 9, f * 17.3);
  burst(SLIPS[0], [-185, 2], 5, 2, 1, 3, 7, 790);
  return a;
})();
const P_LIP = (t: number): { q: V; rot: number } | null => {
  const k = t - BREAK; if (k < 0) return null;
  const kb = CORNER_HIT - BREAK, a = (2 * 105) / (kb * kb);
  if (k < kb) return { q: [-175 - 1.5 * k, -125 + 0.5 * a * k * k], rot: -k * 4 };
  const k2 = k - kb;
  return { q: [-187 - 5.5 * k2, -20 - 2 * k2 + 0.5 * 7 * k2 * k2], rot: -kb * 4 - k2 * 15 };
};
const ProfileFalling: React.FC<{ t: number }> = ({ t }) => {
  const out: React.ReactNode[] = [];
  P_DEB.forEach((d, i) => {
    const k = t - d.t0; if (k < 0 || k > 200) return;
    const { p, sc } = pFall(t, [d.p[0] + d.v[0] * k, d.p[1] + d.v[1] * k + 0.5 * GRAV * k * k]);
    const r = d.r * ZP * sc; if (r < 0.5 || p[1] > 1960) return;
    out.push(<g key={i} transform={`translate(${f1(p[0])} ${f1(p[1])}) rotate(${f1(k * d.spin)})`} opacity={clamp(sc * 5)}><path d={`M${f1(-r)} 0L${f1(-r * 0.3)} ${f1(-r * 0.8)}L${f1(r)} ${f1(-r * 0.3)}L${f1(r * 0.6)} ${f1(r * 0.7)}L${f1(-r * 0.5)} ${f1(r * 0.7)}Z`} fill="#6a6d74" stroke="#0b0b0d" strokeWidth={Math.max(0.5, 1.4 * sc)} /></g>);
  });
  const lp = P_LIP(t);
  if (lp) {
    const { p, sc } = pFall(t, lp.q);
    if (sc > 0.01) out.push(<g key="lip" transform={`translate(${f1(p[0])} ${f1(p[1])}) scale(${(ZP * sc * 0.85).toFixed(4)}) rotate(${f1(lp.rot)}) translate(140 130)`} opacity={clamp(sc * 5)}><path d={pd(LIP_P) + "Z"} fill="#5d616a" stroke="#07080a" strokeWidth={4} /><path d={pd(LIP_P.slice(0, 4))} stroke="#d0d4db" strokeWidth={5} fill="none" /></g>);
  }
  return <g>{out}</g>;
};
/** the valley far below, seen across the void (screen space; a level camera high above it) */
const PV = (() => {
  const riverGx = (g: number) => -0.6 + 0.22 * Math.sin(g * 1.4 + 0.2) + 0.07 * Math.sin(g * 4.1) + 0.06 * g;
  const roadGx = (g: number) => 0.12 - 0.12 * g + 0.09 * Math.sin(g * 2.6 + 1);
  const GR = Array.from({ length: 110 }, (_, i) => 0.45 * Math.pow(1.045, i));
  const off = (gx: number, g: number) => Math.abs(gx - riverGx(g)) > 0.05 * (1 + g * 0.1) && Math.abs(gx - roadGx(g)) > 0.03;
  const woods = Array.from({ length: 80 }, (_, i) => {
    const g = 0.5 * Math.pow(20, hash(i * 3.7)), gx = (hash(i * 5.3) - 0.5) * 2.4 * (0.4 + g * 0.5), r = (0.025 + 0.06 * hash(i * 2.9)) * (0.6 + g * 0.3);
    return Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * Math.PI * 2, rr = r * (0.6 + 0.55 * hash(i * 17 + k)); return [gx + Math.cos(a) * rr * 1.5, g + Math.sin(a) * rr] as V; }).filter((q) => q[1] > 0.45 && off(q[0], q[1]));
  }).filter((w) => w.length > 8);
  const fields = Array.from({ length: 70 }, (_, i) => { const g = 0.5 * Math.pow(16, hash(i * 8.3)), gx = (hash(i * 6.1) - 0.5) * 2.2 * (0.4 + g * 0.5), w = (0.025 + 0.05 * hash(i)) * (0.6 + g * 0.3); return [[gx, g], [gx + w, g], [gx + w, g + w * 0.6], [gx, g + w * 0.6]] as V[]; }).filter((f) => off(f[0][0] + 0.03, f[0][1]));
  return { riverGx, roadGx, GR, woods, fields };
})();
const ProfileBackdrop: React.FC<{ t: number }> = ({ t }) => {
  const hy = 900 - (cyP(t) - 162) * 0.12, F = 520, base = hy + 20;
  const fl = (gx: number, g: number): V => [380 + (F * gx) / g, base + (F * 0.95) / g];
  const band = (fx: (g: number) => number, w: number) => pd([...PV.GR.map((g) => fl(fx(g) - w, g)), ...PV.GR.map((g) => fl(fx(g) + w, g)).reverse()]) + "Z";
  const ridge = (amp: number, seed: number, dy: number) => pd(Array.from({ length: 30 }, (_, i) => [-40 + i * 40, hy + dy - amp * (0.35 + 0.65 * Math.abs(Math.sin(i * 0.37 + seed) * 0.7 + Math.sin(i * 0.13 + seed * 3) * 0.3))] as V)) + `L1160 ${f1(hy + dy + 30)}L-40 ${f1(hy + dy + 30)}Z`;
  const MB: [number, number, number][] = [[hy + 30, 40, 0.55], [hy + 100, 60, 0.4], [hy + 230, 90, 0.3], [hy + 440, 120, 0.22], [hy + 720, 150, 0.15]];
  return (
    <g>
      <rect x={-200} y={-200} width={1500} height={hy + 260} fill="url(#s1w-psky)" />
      <rect x={-200} y={-200} width={1500} height={hy + 200} fill="url(#k-stars)" opacity={0.5} />
      <circle cx={150} cy={760} r={230} fill="url(#s1w-moonglow)" />
      <circle cx={150} cy={760} r={50} fill="#ece9df" />
      <path d={ridge(70, 1, 0)} fill="#5f6977" />
      <path d={ridge(120, 4, 14)} fill="#454d5a" />
      <path d={ridge(80, 7, 28)} fill="#313742" />
      <rect x={-200} y={base} width={1500} height={2000 - base} fill="url(#s1w-pfloor)" />
      {PV.fields.map((f, i) => <path key={`pf${i}`} d={pd(f.map((q) => fl(q[0], q[1]))) + "Z"} fill={i % 2 ? "#4a5361" : "#3f4855"} />)}
      {PV.woods.map((w, i) => <path key={`pw${i}`} d={pd(w.map((q) => fl(q[0], q[1]))) + "Z"} fill="#0c0f13" />)}
      <path d={band(PV.roadGx, 0.0045)} fill="#b4bac3" opacity={0.9} />
      <path d={band(PV.riverGx, 0.011)} fill="#4a5b70" />
      <path d={band(PV.riverGx, 0.0045)} fill="#eef3f8" />
      {/* mist layers, lighter and denser with distance */}
      {MB.map(([y, h, o], i) => <g key={`mb${i}`}>
        <rect x={-200} y={y - h / 2} width={1500} height={h} fill="url(#s1w-mistg)" opacity={o} />
        {[0, 1].map((q) => <ellipse key={q} cx={((hash(i * 5 + q) * 1200 + t * (0.6 + 0.4 * q)) % 1400) - 160} cy={y + (q - 0.5) * h * 0.3} rx={220 + 90 * q} ry={h * 0.3} fill="#c6ced8" opacity={o * 0.6} filter="url(#s1w-p30)" />)}
      </g>)}
    </g>
  );
};
/** mist drifting across the lower cliff + birds gliding far below his feet (screen space, in front of the rock) */
const P_BIRDS = [{ x: 170, y: 1330, s: 56, v: 1.1, ph: 0 }, { x: 400, y: 1520, s: 40, v: -0.8, ph: 2 }, { x: 90, y: 1680, s: 28, v: 0.6, ph: 4 }];
const P_AIR: [number, number, number][] = [[1360, 110, 0.16], [1600, 150, 0.22], [1830, 190, 0.3]];
const ProfileAir: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {P_AIR.map(([y, h, o], i) => <rect key={`pa${i}`} x={-200} y={y - h / 2} width={1500} height={h} fill="url(#s1w-mistg)" opacity={o} />)}
    {P_BIRDS.map((b, i) => {
      const span = b.s, f = Math.sin(t * 0.5 + b.ph * 3), tipY = -0.42 * span * f, midY = -0.18 * span * (0.4 + f);
      const d = `M${f1(-span)} ${f1(tipY)}Q${f1(-span * 0.45)} ${f1(midY - span * 0.12)} 0 0Q${f1(span * 0.45)} ${f1(midY - span * 0.12)} ${f1(span)} ${f1(tipY)}`;
      return <g key={i} transform={`translate(${f1(b.x + b.v * t)} ${f1(b.y + 10 * Math.sin(t * 0.06 + b.ph))}) scale(${b.v < 0 ? -1 : 1} 1)`}>
        <path d={d} stroke="#0b0c0f" strokeWidth={Math.max(3, span * 0.13)} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d={d} stroke="#dfe4ea" strokeWidth={Math.max(1.6, span * 0.07)} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx={span * 0.06} cy={span * 0.03} rx={span * 0.16} ry={span * 0.06} fill="#dfe4ea" stroke="#0b0c0f" strokeWidth={1} />
      </g>;
    })}
  </g>
);

/** a few big stones falling past the lens in the first second (screen space, at the frame edges) */
export const Cascade: React.FC<{ t: number }> = ({ t }) => {
  if (t > 30) return null;
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 4; i++) {
    const t0 = -12 + i * 6 + hash(i) * 3, age = t - t0;
    if (age < 0) continue;
    const x = i % 2 ? 40 + hash(i * 3.7) * 140 : 900 + hash(i * 3.7) * 140, y = -80 + 30 * age + 0.5 * 2.4 * age * age, r = 26 + 26 * hash(i * 5.1);
    if (y > 2050) continue;
    out.push(<g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(age * 14 * (hash(i * 2) - 0.5)).toFixed(0)})`} opacity={0.9} filter="url(#yc-b4)">
      <path d={`M${-r} 0 L${-r * 0.3} ${-r * 0.9} L${r} ${-r * 0.3} L${r * 0.6} ${r * 0.8} L${-r * 0.5} ${r * 0.7}Z`} fill="#46464d" stroke="#0b0b0d" strokeWidth={2} />
      <path d={`M${-r * 0.3} ${-r * 0.9} L${r} ${-r * 0.3} L${r * 0.6} ${r * 0.8}`} stroke="#c8c8d0" strokeWidth={3} fill="none" opacity={0.8} />
    </g>);
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- scene
export const REVEAL = 182;
export const Scene1: React.FC<{ t: number }> = ({ t }) => {
  const pr = prjAt(t);
  const { c, z, hy } = pr.cam;
  const { root, pose } = youFig(t);
  const j = solve(pose), W = (p: V) => jw({ x: root[0], y: root[1], pose, s: 1 }, p);
  const gA = sm(REVEAL - 1, REVEAL + 5, t);
  const gI = sm(REVEAL + 1, REVEAL + 10, t), gM = sm(REVEAL + 3, REVEAL + 13, t);
  const flash = t >= REVEAL ? Math.exp(-(t - REVEAL) / 7) * sm(REVEAL - 1, REVEAL + 1, t) : 0;
  const wx = whipX(t), whipBlur = clamp((t - 219) / 5);
  const glow = 0.75 + 0.55 * sm(176, 190, t);
  const reddish = 0.2 * sm(HITS[0], HITS[0] + 4, t) + 0.15 * sm(HITS[1], HITS[1] + 4, t) + 0.12 * sm(HITS[2], HITS[2] + 4, t);
  const flat = `translate(540 960) scale(${z.toFixed(4)}) translate(${(-c[0]).toFixed(1)} ${(-c[1]).toFixed(1)})`;
  const front = (row: 1 | 2) => LETTERS.filter((l) => l.row === row).map((l, i) => <path key={i} d={ringD(pr.P, l.rings, DK)} fillRule="evenodd" fill="#fff" />);
  const Y = pr.Y, cliffStop = (y: number) => clamp((Y(y) - Y(-1200)) / Math.max(1, pr.vpY - Y(-1200)));
  // the orbit 44-60
  const orb = orbU(t), showP = orb < 0.62, showF = orb > 0.38;
  const pOff = -1500 * ease.in(clamp(orb / 0.62)), fOff = 1500 * (1 - ease.out(clamp((orb - 0.38) / 0.62)));
  const orbBlur = t > ORB0 && t < ORB1 ? 46 * Math.sin(Math.PI * orb) : 0;
  const fx = figXf(t);
  return (
    <g>
      <defs>
        <linearGradient id="s1w-sky" gradientUnits="userSpaceOnUse" x1="0" y1={hy - 1500} x2="0" y2={hy}><stop offset="0" stopColor="#07090e" /><stop offset="0.7" stopColor="#1a1f29" /><stop offset="1" stopColor="#3a4350" /></linearGradient>
        <linearGradient id="s1w-floor" gradientUnits="userSpaceOnUse" x1="0" y1={hy} x2="0" y2={Math.max(pr.vpY, hy + 200)}><stop offset="0" stopColor="#5a6371" /><stop offset="0.25" stopColor="#3a424d" /><stop offset="1" stopColor="#2a3039" /></linearGradient>
        <linearGradient id="s1w-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6b7482" stopOpacity={0} /><stop offset="0.4" stopColor="#6b7482" stopOpacity={0.4} /><stop offset="1" stopColor="#6b7482" stopOpacity={0} /></linearGradient>
        <linearGradient id="s1w-mistg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9c3d0" stopOpacity={0} /><stop offset="0.5" stopColor="#b9c3d0" stopOpacity={1} /><stop offset="1" stopColor="#b9c3d0" stopOpacity={0} /></linearGradient>
        <radialGradient id="s1w-moonglow"><stop offset="0" stopColor="#e9e6dc" stopOpacity={0.5} /><stop offset="0.35" stopColor="#a9b0bc" stopOpacity={0.16} /><stop offset="1" stopColor="#000" stopOpacity={0} /></radialGradient>
        <linearGradient id="s1w-cliff" gradientUnits="userSpaceOnUse" x1="0" y1={Y(-1200)} x2="0" y2={pr.vpY}>
          <stop offset="0" stopColor="#4d525c" /><stop offset={cliffStop(800)} stopColor="#3a3e46" /><stop offset={cliffStop(2600)} stopColor="#2a2d33" /><stop offset={cliffStop(9000)} stopColor="#363c46" /><stop offset="1" stopColor="#68717f" />
        </linearGradient>
        <linearGradient id="s1w-lower" gradientUnits="userSpaceOnUse" x1="0" y1={Y(SHELF)} x2="0" y2={pr.vpY}><stop offset="0" stopColor="#1b1f25" /><stop offset="0.6" stopColor="#323843" /><stop offset="1" stopColor="#6a7381" /></linearGradient>
        <radialGradient id="s1w-pool"><stop offset="0" stopColor="#dfe6f2" stopOpacity={0.1} /><stop offset="1" stopColor="#dfe6f2" stopOpacity={0} /></radialGradient>
        <linearGradient id="s1w-face1" gradientUnits="userSpaceOnUse" x1="0" y1={Y(DK[1])} x2="0" y2={Y(DK[1] + L1)}><stop offset="0" stopColor="#868b95" /><stop offset="0.45" stopColor="#5b5f67" /><stop offset="1" stopColor="#3c3f46" /></linearGradient>
        <linearGradient id="s1w-face2" gradientUnits="userSpaceOnUse" x1="0" y1={Y(ROW2_Y + DK[1])} x2="0" y2={Y(ROW2_Y + DK[1] + L2)}><stop offset="0" stopColor="#8a8f99" /><stop offset="1" stopColor="#474a51" /></linearGradient>
        <linearGradient id="s1w-goldface" gradientUnits="userSpaceOnUse" x1="0" y1={Y(DK[1])} x2="0" y2={Y(DK[1] + L1)}><stop offset="0" stopColor="#fff0bf" /><stop offset="0.45" stopColor="#ffd36a" /><stop offset="1" stopColor="#d79a2c" /></linearGradient>
        <radialGradient id="s1w-goldcore" gradientUnits="userSpaceOnUse" cx={AC[0] - 10} cy={AC[1] - 14} r={220}><stop offset="0" stopColor="#fffbe8" /><stop offset="0.3" stopColor="#ffe08a" /><stop offset="1" stopColor="#f2b23c" /></radialGradient>
        <linearGradient id="s1w-streak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0.35} /><stop offset="1" stopColor="#000" stopOpacity={0} /></linearGradient>
        <radialGradient id="s1w-flash"><stop offset="0" stopColor="#ffe9a8" stopOpacity={0.9} /><stop offset="0.4" stopColor={GOLD} stopOpacity={0.35} /><stop offset="1" stopColor={GOLD} stopOpacity={0} /></radialGradient>
        {/* blurs: b* in world units (inside the flat group), p* in pixels (projected layers) */}
        {[10, 18, 60].map((s) => <filter key={s} id={`s1w-b${s}`} filterUnits="userSpaceOnUse" x={-20000} y={-20000} width={40000} height={40000}><feGaussianBlur stdDeviation={s} /></filter>)}
        {[10, 18, 60].map((s) => <filter key={`p${s}`} id={`s1w-p${s}`} filterUnits="userSpaceOnUse" x={-4000} y={-4000} width={9000} height={9000}><feGaussianBlur stdDeviation={Math.max(0.5, s * z)} /></filter>)}
        <filter id="s1w-p30" filterUnits="userSpaceOnUse" x={-4000} y={-4000} width={9000} height={9000}><feGaussianBlur stdDeviation={30} /></filter>
        <mask id="s1w-m1" maskUnits="userSpaceOnUse" x={-4000} y={-4000} width={9000} height={9000}>{front(1)}</mask>
        <mask id="s1w-m2" maskUnits="userSpaceOnUse" x={-4000} y={-4000} width={9000} height={9000}>{front(2)}</mask>
        <filter id="s1w-orb" x="-30%" y="-5%" width="160%" height="110%"><feGaussianBlur stdDeviation={`${orbBlur.toFixed(1)} 0`} /></filter>
        <filter id="s1w-figblur" filterUnits="userSpaceOnUse" x={-20000} y={-20000} width={40000} height={40000}><feGaussianBlur stdDeviation={`${((orbBlur * 0.12) / fx.s).toFixed(2)} 0`} /></filter>
        <linearGradient id="s1w-psky" gradientUnits="userSpaceOnUse" x1="0" y1={-100} x2="0" y2={1060}><stop offset="0" stopColor="#05070b" /><stop offset="0.7" stopColor="#1a202a" /><stop offset="1" stopColor="#4a5463" /></linearGradient>
        <linearGradient id="s1w-pfloor" gradientUnits="userSpaceOnUse" x1="0" y1={1000} x2="0" y2={1920}><stop offset="0" stopColor="#5d6775" /><stop offset="0.2" stopColor="#3b434f" /><stop offset="1" stopColor="#222831" /></linearGradient>
        <linearGradient id="s1w-prock" gradientUnits="userSpaceOnUse" x1="0" y1={-900} x2="0" y2={3200}><stop offset="0" stopColor="#3d4149" /><stop offset="0.35" stopColor="#2b2e34" /><stop offset="0.75" stopColor="#3a414b" /><stop offset="1" stopColor="#6c7583" /></linearGradient>
        <linearGradient id="s1w-pslab" gradientUnits="userSpaceOnUse" x1="-170" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#6d727b" /><stop offset="1" stopColor="#3f434a" /></linearGradient>
        <filter id="s1w-whip" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation={`${(28 * whipBlur).toFixed(1)} 0`} /></filter>
      </defs>
      {/* THE OPENING: side profile, then the orbit (profile whips out left, the front view whips in from the right) */}
      {showP && <g transform={`translate(${f1(pOff)} 0)`} filter={orb > 0.01 ? "url(#s1w-orb)" : undefined}>
        <ProfileBackdrop t={t} />
        <g transform={`translate(540 960) scale(${ZP}) translate(${-CUP} ${f1(-cyP(t))})`}><ProfileRock t={t} /></g>
        <ProfileAir t={t} />
        <ProfileFalling t={t} />
      </g>}
      {showF && <g filter={orb > 0.01 && orb < 1 ? "url(#s1w-orb)" : whipBlur > 0.05 ? "url(#s1w-whip)" : undefined} transform={`translate(${f1(fOff - wx)} 0)`}>
        <Backdrop pr={pr} t={t} />
        <Cliff pr={pr} between={<><Mist t={t} pr={pr} /><Birds t={t} pr={pr} /></>} />
        <g transform={flat}><Lip t={t} /></g>
        <LettersP pr={pr} gI={gI} gM={gM} />
        <g transform={localT(pr, AC)}><Spike t={t} gA={gA} /></g>
        <g transform={flat}>
          <Dust t={t} />
          {flash > 0.01 && <circle cx={AC[0]} cy={AC[1]} r={420 + 1500 * (1 - flash)} fill="url(#s1w-flash)" opacity={0.5 * flash} />}
        </g>
        <g transform={localT(pr, RK)}><Notch t={t} gI={gI} /></g>
        <Falling t={t} pr={pr} />
      </g>}
      {/* YOU (one figure through all three: profile, orbit, front) */}
      <g transform={`matrix(${fx.s.toFixed(4)} 0 0 ${fx.s.toFixed(4)} ${f1(fx.tx)} ${f1(fx.ty)})`} filter={orb > 0.05 && orb < 0.95 ? "url(#s1w-figblur)" : whipBlur > 0.05 ? "url(#s1w-whip)" : undefined}>
        <Rock t={t} wrist={W(j.wF)} elbow={W(j.eF)} />
        <Fig x={root[0]} y={root[1]} pose={pose} s={1} color={YOU_C} glow={glow} flame={0.45 * sm(178, 192, t)} flameC="#ffffff" t={t} />
        {reddish > 0.01 && t < ROCK_DROP + 30 && <circle cx={W(j.wF)[0]} cy={W(j.wF)[1]} r={7} fill={RED} opacity={reddish} />}
        <Fingers t={t} wrist={W(j.wN)} />
      </g>
      {showF && t >= ORB1 && <g filter={whipBlur > 0.05 ? "url(#s1w-whip)" : undefined} transform={`translate(${f1(-wx)} 0)`}>
        <Debris t={t} pr={pr} />
        <g transform={flat}><Sparks t={t} /></g>
      </g>}
    </g>
  );
};
