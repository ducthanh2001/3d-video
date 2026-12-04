// WHO SURVIVES TO THE TOP? (v8)  CAST-BOTTOM: DISCIPLINE (harness, red rope, bolts, clips, the continuous climb, the hit, the haul, the lip,
// the SUCCESS trophy lift) + FEAR (clinging to his little tree near the bottom, screaming at everyone to turn back).
//   bottomFigs(t)    two Actors (DISCIPLINE z 3, FEAR z 4)
//   bottomSweat(t)   effort / fear sweat
//   BottomHeld       props drawn after the figures: rope, quickdraws, harness (belt + leg loops + buckle), CLICK sparks, blood, snow clumps,
//                    the gripping-hand close-up detail (B.handCloseUp), the gold SUCCESS trophy in the two climbers' hands (B.trophy[0] on)
//   BottomOverSnow   (nothing; kept for the scene slot)
//   grabPoint(t)     DISCIPLINE reaching (near) hand, world coords; meaningful 880-900 (CAST-TOP pins MOTIVATION hand to it)
//   DISC_TROPHY_X, TROPHY_REST_C, trophyHandD(t)   the trophy hand-off contract (see the trophy section)
// Climbing is built in WORLD coords on the path frame P(s, n) = surf(s) + outAt(s) * n (s = path distance, n = out of the surface), then
// converted to the rig's local pose (no finalize on the face).
// The continuous climb is a DISTANCE-DRIVEN 4-beat climbing gait: near hand, far foot, far hand, near foot, ONE LIMB AT A TIME (each limb
// moves during a quarter of the cycle, the other three keep contact), hands on holds above, legs pushing from holds below, hips close to the
// face. The hip follows climbS(t) exactly. A slip never moves the holds backwards (the limbs stay, the body sags).
import React from "react";
import { V, clamp, lerp, lerpV, noise1 } from "../../kit/core";
import { BONE } from "../../kit/hero";
import { Drop, Fig, G_WALK, PoseX, SCALE, figJoints, finalize, mover, shOf } from "./rig";
import * as CT from "./castTop";
import { ANCHORS_S, B, BLOOD, DOWN, FEAR_TREE_S, GOLD, HITS, INK, LIP, OUT, RED, ROPE, SHELF_Y, SNOW_DK, SPOT, TROPHY, climbS, lin, loopT, outAt, sAtX, sm, surf } from "./tl";
import type { Actor } from "./cast";

// ---------------------------------------------------------------- geometry helpers
const SC = SCALE.man;
const TOR = BONE.torso * SC;
const IN: V = [-OUT[0], -OUT[1]]; // into the face
const DN: V = DOWN; // down the face
/** a point on the path frame: surf(s) + outAt(s) * n */
const P = (s: number, n = 0): V => { const p = surf(s), o = outAt(s); return [p[0] + o[0] * n, p[1] + o[1] * n]; };
const ad = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const mu = (a: V, k: number): V => [a[0] * k, a[1] * k];
const mid = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const fr = (x: number) => ((x % 1) + 1) % 1;
/** loop: t >= LOOP_AT is the state at t - FILM (negative -> every track clamps to its frame-0 value) */
const tt0 = (t: number) => loopT(t);
const tremV = (t: number, amp: number, seed: number): V => [amp * noise1(t * 1.7, seed), amp * noise1(t * 1.9, seed + 7)];
const pf = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const D2 = 180 / Math.PI;

/** a world-space pose: lean / head are degrees toward +x (world); kn / el = knee / elbow hint offsets from the limb's midpoint */
type WP = { hip: V; lean: number; head: number; hN: V; hF: V; fN: V; fF: V; flip?: boolean; kn?: V; el?: V; elF?: V };
const shW = (w: WP): V => [w.hip[0] + Math.sin(w.lean / D2) * TOR, w.hip[1] - Math.cos(w.lean / D2) * TOR];
const lerpWP = (a: WP, b: WP, k: number): WP => {
  const same = !!a.flip === !!b.flip, h = k < 0.5 ? a : b;
  return {
    hip: lerpV(a.hip, b.hip, k), lean: lerp(a.lean, b.lean, k), head: lerp(a.head, b.head, k), hN: lerpV(a.hN, b.hN, k), hF: lerpV(a.hF, b.hF, k),
    fN: lerpV(a.fN, b.fN, k), fF: lerpV(a.fF, b.fF, k), flip: h.flip,
    kn: same ? lerpV(a.kn ?? [60, 20], b.kn ?? [60, 20], k) : h.kn, el: same ? lerpV(a.el ?? [-20, 60], b.el ?? [-20, 60], k) : h.el,
    elF: same ? lerpV(a.elF ?? a.el ?? [-20, 60], b.elF ?? b.el ?? [-20, 60], k) : h.elF,
  };
};
const toFig = (w: WP, z: number, strain = 0, op = 1): Fig => {
  const d = w.flip ? -1 : 1;
  const root: V = [(w.fN[0] + w.fF[0]) / 2, Math.max(w.fN[1], w.fF[1])];
  const L = (p: V): V => [(p[0] - root[0]) / (d * SC), (p[1] - root[1]) / SC];
  const base: PoseX = { hip: L(w.hip), lean: d * w.lean, head: d * w.head, hN: [0, 0], hF: [0, 0], fN: L(w.fN), fF: L(w.fF), elbow: 1 };
  const sh = shOf(base), sw = shW(w);
  const hn = L(w.hN), hf = L(w.hF);
  const kn = w.kn ?? [d * 60, 20], el = w.el ?? [-d * 20, 60], elF = w.elF ?? el;
  return {
    id: "man", x: root[0], y: root[1], s: SC, flip: !!w.flip, rot: 0, op, strain: clamp(strain), vx: 0, z,
    pose: { ...base, hN: [hn[0] - sh[0], hn[1] - sh[1]], hF: [hf[0] - sh[0], hf[1] - sh[1]],
      kN: L(ad(mid(w.hip, w.fN), kn)), kF: L(ad(mid(w.hip, w.fF), kn)), eN: L(ad(mid(sw, w.hN), el)), eF: L(ad(mid(sw, w.hF), elF)) },
  };
};
/** a finalized rig figure (walking on flat ground) -> a world pose (so it can blend with the climbing poses) */
const wpOfFig = (f: Fig): WP => {
  const j = figJoints(f);
  const lean = Math.atan2(j.shoulder[0] - j.hip[0], j.hip[1] - j.shoulder[1]) * D2;
  const tot = Math.atan2(j.head[0] - j.neck[0], j.neck[1] - j.head[1]) * D2;
  return { hip: j.hip, lean, head: tot - lean, hN: j.handN, hF: j.handF, fN: j.footN, fF: j.footF, flip: f.flip,
    kn: [j.kneeN[0] - (j.hip[0] + j.footN[0]) / 2, j.kneeN[1] - (j.hip[1] + j.footN[1]) / 2],
    el: [j.elbowN[0] - (j.shoulder[0] + j.handN[0]) / 2, j.elbowN[1] - (j.shoulder[1] + j.handN[1]) / 2],
    elF: [j.elbowF[0] - (j.shoulder[0] + j.handF[0]) / 2, j.elbowF[1] - (j.shoulder[1] + j.handF[1]) / 2] };
};

// ---------------------------------------------------------------- keyed limb paths (the routine before the climb): one limb at a time
type Tgt = V | ((t: number) => V);
const ev = (g: Tgt, t: number): V => (typeof g === "function" ? g(t) : g);
type Key = [number, Tgt];
const steps = (start: Tgt, moves: [number, number, Tgt][]): Key[] => {
  const k: Key[] = [[-1e4, start]];
  let prev = start;
  for (const [a, b, g] of moves) { k.push([a, prev], [b, g]); prev = g; }
  return k;
};
const path = (keys: Key[], lift: number) => (t: number): V => {
  if (t <= keys[0][0]) return ev(keys[0][1], t);
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [a, ga] = keys[i - 1], [b, gb] = keys[i];
    const pa = ev(ga, t), pb = ev(gb, t);
    const u = b === a ? 1 : (t - a) / (b - a), e = u * u * (3 - 2 * u);
    const dd = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
    const l = dd > 4 ? Math.sin(Math.PI * u) * Math.min(lift, dd * 0.45) : 0;
    return [pa[0] + (pb[0] - pa[0]) * e + OUT[0] * l, pa[1] + (pb[1] - pa[1]) * e + OUT[1] * l];
  }
  return ev(keys[keys.length - 1][1], t);
};
const HAND_N = 11, FOOT_N = 9;
const hold = (s: number): V => P(s, HAND_N);
const foot = (s: number): V => P(s, FOOT_N);
/** a bolt's ring, the quickdraw hanging from it, a hand on it */
const ringW = (s: number): V => P(s - 5, 7);
const drawW = (s: number): V => ad(ringW(s), [0, 11]);
const anc = (s: number): V => ad(drawW(s), mu(OUT, 6));

// ================================================================ DISCIPLINE (everything relative to the contract)
const D0 = SPOT.discipline;                       // = climbS(0)
const C0 = climbS(690);                           // where the continuous climb starts
/** the bolt he clips in his beat (240): the one at his waist that the climb counter does NOT count again (clipsAt counts a < climbS(690)) */
const BOLT_UP = ANCHORS_S.filter((a) => a >= C0).reduce((b, a) => (Math.abs(a - D0) < Math.abs(b - D0) ? a : b), ANCHORS_S[0]);
/** the bolt his rope runs to before that: the nearest one below him */
const BOLT_LOW = ANCHORS_S.filter((a) => a > BOLT_UP).reduce((b, a) => Math.min(b, a), Math.max(...ANCHORS_S));
const HIT_T = (HITS.find((h) => h[1] === "discipline") ?? [740])[0];
const [CU0, CU1] = B.handCloseUp;
/** the reach: MOTIVATION fell past and hangs below; DISCIPLINE (clipped in) dives his upper body DOWN the face, catches MOTIVATION's raised
 *  hand at REACH_T0 and pulls it up by REACH_T1 (integrator v8b: ~P(3440, 90) -> ~P(3365, 80), i.e. climbS + 182 -> climbS + 110) */
const REACH_T0 = 880, REACH_T1 = 900;
const T_LIP = B.summit[0];                        // climbS reaches the lip (2215) here
/** climbS ends on the shelf (~2150) here */
const T_UP = (() => { for (let f = T_LIP; f < T_LIP + 200; f++) if (climbS(f) <= climbS(1e5) + 0.5) return f; return T_LIP + 22; })();
const TR0 = B.trophy[0];

// ---- his beat (195-280): buckles the harness, CLICK (240) into the bolt at his waist, turns UP to the others, taps his harness: CLIP IN.
const R_HN: [number, number][] = [[0, 64], [195, 64], [200, 70], [240, 70], [248, 74], [278, 74], [286, 64], [600, 64], [608, 50], [690, 50], [702, 60]];
const R_LEAN: [number, number][] = [[0, 30], [195, 30], [200, 22], [240, 22], [248, 14], [278, 14], [286, 30], [600, 30], [608, 44], [690, 44], [702, 32]];
const R_HEAD: [number, number][] = [[0, -6], [195, -6], [200, 30], [214, 30], [222, 18], [240, 18], [248, -48], [278, -48], [288, -6], [600, -6], [608, 28], [690, 28], [700, -10]];
const buckle = (tt: number): V => ad(ad(ad(P(climbS(tt), 66), mu(IN, 24)), mu(OUT, -2)), mu(DN, -8 + 4 * Math.sin(tt * 0.9) * (tt < 214 ? 1 : 0)));
const R_HAND_N = path(steps(hold(D0 - 170), [
  [196, 202, buckle],             // buckles / tugs the harness straps tight
  [222, 228, buckle],
  [228, 238, anc(BOLT_UP)],       // takes the rope to the bolt: CLICK (240)
  [244, 250, buckle],             // taps his harness (to the others: PUT YOUR HARNESS ON)
  [262, 266, (tt: number) => ad(buckle(tt), mu(OUT, 26))],
  [268, 272, buckle],
  [282, 290, hold(D0 - 178)],
]), 20);
const R_HAND_F = path(steps(hold(D0 - 192), [[40, 52, hold(D0 - 204)]]), 20);
const R_FOOT_N = path(steps(foot(D0 + 122), [[92, 104, foot(D0 + 102)]]), 22);
const R_FOOT_F = path(steps(foot(D0 + 145), [[70, 82, foot(D0 + 116)], [300, 312, foot(D0 + 100)]]), 22);

// ---- the climbing gait
const GL = 96;                 // one cycle: every limb advances GL along the path
const G_W = 0.25;              // each limb moves during a quarter of the cycle (one limb at a time)
const G_OFF = ((1 - G_W) / 2) * GL;
type Limb = { q: number; o: number; n: number; lift: number };
const LB: Record<"hN" | "fF" | "hF" | "fN", Limb> = { hN: { q: 0, o: -166, n: HAND_N, lift: 18 }, fF: { q: 0.25, o: 120, n: FOOT_N, lift: 24 },
  hF: { q: 0.5, o: -166, n: HAND_N, lift: 18 }, fN: { q: 0.75, o: 120, n: FOOT_N, lift: 24 } };
const prog = (tt: number) => (tt >= HIT_T - 2 && tt <= HIT_T + 12 ? Math.min(climbS(tt), climbS(HIT_T - 2)) : climbS(tt));
const gPhase = (tt: number) => (C0 - prog(tt)) / GL;
const holdS = (l: Limb, k: number) => C0 - (k + l.q) * GL + l.o + G_OFF;
const gLimb = (l: Limb, tt: number): { p: V; s: number; planted: boolean } => {
  const c = gPhase(tt) - l.q, n = Math.floor(c), f = c - n;
  if (f >= G_W) { const s = holdS(l, n + 1); return { p: P(s, l.n), s, planted: true }; }
  const u = f / G_W, e = u * u * (3 - 2 * u), s0 = holdS(l, n), s1 = holdS(l, n + 1), s = lerp(s0, s1, e);
  return { p: ad(P(s, l.n), mu(outAt(s), Math.sin(Math.PI * u) * l.lift)), s: s1, planted: false };
};

// ---- the reach + haul: hip stays at climbS (he waits clipped in); his feet step up beside his hip, his far hand grips the bolt above,
// his upper body dives down and out over MOTIVATION (lean -125 = torso pointing down the slope), the near hand catches the raised hand
// and heaves it up as he straightens (lean -125 -> -90)
const reachWP = (tt: number): WP => {
  const s = climbS(tt), u = sm(REACH_T0, REACH_T1, tt), tr = tremV(tt, 1.6, 81);
  const hand: V = ad(lerpV(P(s + 182, 90), P(s + 110, 80), u), tr);
  const bolt = ANCHORS_S.reduce((b, a) => (Math.abs(a - (s + 40)) < Math.abs(b - (s + 40)) ? a : b), ANCHORS_S[0]);
  return { hip: ad(P(s, 56 - 6 * u), tr), lean: lerp(-125, -90, u), head: lerp(-18, -4, u), hN: hand, hF: anc(bolt), fN: foot(s - 30), fF: foot(s - 62),
    kn: [40, -40], el: [-30, 40], elF: [30, 30] };
};

// ---- the trophy (contract with CAST-TOP + WORLD): it rests on its plinth with its cup centre at TROPHY_REST_C until TR0; DISCIPLINE stands
// at DISC_TROPHY_X facing LEFT and holds its RIGHT handle (trophyHandD); MOTIVATION should stand at TROPHY[0] - 58 facing RIGHT and hold its
// LEFT base corner = castTop.motTrophyHand(t). BottomHeld draws the trophy from TR0: on its plinth until GRIP/LIFT0, then between the hands.
export const TROPHY_REST_C: V = [TROPHY[0], SHELF_Y - 128];
export const DISC_TROPHY_X = TROPHY[0] + 58;
/** they lift it overhead by its BASE PLATE (so the big cup stands above their heads): hands +-T_HANDLE from its centre x, the plate centre
 *  T_PLATE below the cup centre. Drawn at T_SCALE (cup ~95 px wide, base bottom 88 px below the cup centre). */
export const T_SCALE = 1.4;
const T_HANDLE = 40, T_PLATE = 58 * T_SCALE;
const LIFT_UP: V = [TROPHY[0] + T_HANDLE, SHELF_Y - 396];
const GRIP_T = TR0 + 10, LIFT0 = TR0 + 12, LIFT1 = B.trophy[1] - 2;
const LIFT_K: [number, number][] = [[LIFT0, 0], [LIFT1, 1]];
/** DISCIPLINE's trophy hand (the right handle) */
export const trophyHandD = (t: number): V => {
  const tt = tt0(t);
  const rest: V = ad(TROPHY_REST_C, [T_HANDLE, T_PLATE]);
  const pump = Math.sin(Math.PI * clamp((tt - (LIFT1 + 4)) / 10)) * 18;
  return lerpV(rest, ad(LIFT_UP, [0, -pump]), lin(LIFT_K, tt));
};
const motHand = (t: number): V => {
  const g = (CT as unknown as { motTrophyHand?: (t: number) => V }).motTrophyHand;
  if (typeof g === "function") return g(t);
  const d = trophyHandD(t); return [2 * TROPHY[0] - d[0], d[1]];
};

type DState = { wp: WP; strain: number };
const routineWP = (tt: number): WP => {
  let hip = P(climbS(tt), lin(R_HN, tt)), lean = lin(R_LEAN, tt), head = lin(R_HEAD, tt);
  // 575-600 (the silence): ONE deliberate breath, shoulders hunched, pressed flat
  const br = Math.sin(Math.PI * clamp((tt - 578) / 20));
  lean -= 6 * br; head -= 12 * br; hip = ad(hip, mu(OUT, 4 * br));
  // chunks pass (600-690, a close one at 645): flinches, held tight on his rope
  const fl = Math.max(tt >= 606 ? Math.exp(-(tt - 606) / 6) : 0, tt >= 645 ? Math.exp(-(tt - 645) / 7) : 0);
  head += 12 * fl; hip = ad(ad(hip, mu(IN, 6 * fl)), tremV(tt, 0.8 * sm(600, 606, tt) * (1 - sm(686, 694, tt)), 4));
  // his far hand stays on a hold; in his beat, while the near hand works the harness, it grips harder (trembles slightly)
  return { hip, lean, head, hN: R_HAND_N(tt), hF: R_HAND_F(tt), fN: R_FOOT_N(tt), fF: R_FOOT_F(tt), kn: [50, 34], el: [-18, 52], elF: [-10, 56] };
};
const climbWP = (tt: number): WP => {
  const ph = gPhase(tt), s = climbS(tt);
  const bob = Math.sin(ph * Math.PI * 4); // weight shift: hips press in as a foot pushes, ease out as a hand reaches
  let hip = P(s, 58 + 4 * bob), lean = 33 - 3 * bob, head = -12 + 4 * bob;
  const hn = gLimb(LB.hN, tt), hf = gLimb(LB.hF, tt), fn = gLimb(LB.fN, tt), ff = gLimb(LB.fF, tt);
  let hN = hn.p, hF = hf.p;
  const grip = sm(CU0 - 6, CU0, tt) * (1 - sm(CU1, CU1 + 6, tt));
  if (hn.planted) hN = ad(hN, tremV(tt, 1.3 * grip, 61));
  if (hf.planted) hF = ad(hF, tremV(tt, 1.3 * grip, 71));
  // HIT on the arm: the near hand is knocked off its hold (flung out), he sags (climbS dips), grabs back on
  const hit = sm(HIT_T - 1, HIT_T + 2, tt) * (1 - sm(HIT_T + 9, HIT_T + 18, tt));
  hN = lerpV(hN, ad(gLimb(LB.hN, HIT_T - 1).p, ad(mu(OUT, 58), mu(DN, 34))), hit);
  head += 26 * hit; lean -= 6 * hit; hip = ad(hip, mu(OUT, 8 * hit));
  // MOTIVATION falls past (848) and hangs below: he looks down at him
  head += 34 * sm(850, 858, tt) * (1 - sm(866, 874, tt));
  hip = ad(hip, tremV(tt, 1.1, 3));
  return { hip, lean, head, hN, hF, fN: fn.p, fF: ff.p, kn: [50, 34], el: [-18, 52], elF: [-10, 56] };
};
// ---- over the lip (T_LIP -> T_LIP+12 a knee on the lip, -> T_UP standing), walk to the trophy (T_UP -> TR0-6), turn, lift, hold
const M1: WP = { hip: ad(LIP, [-28, -28]), lean: 34, head: 0, hN: ad(LIP, [26, -5]), hF: ad(LIP, [46, -5]), fN: ad(LIP, [4, -2]), fF: P(2260, FOOT_N), kn: [40, -30], el: [-18, 52] };
const X_UP = surf(2150)[0];
const walkWP = (tt: number): WP => wpOfFig(finalize("man", mover(T_UP, TR0 - 6, X_UP, DISC_TROPHY_X, G_WALK, false, SC)(tt), 0, 3));
const liftWP = (tt: number): WP => {
  const b = Math.sin(tt * 0.13), hip: V = [DISC_TROPHY_X, SHELF_Y - 160 + b * 1.2];
  // his hand comes from his side to the trophy's base corner (gripped at GRIP_T), then lifts
  const h = lerpV(ad(hip, [-12, 70]), trophyHandD(tt), sm(TR0 - 6, GRIP_T, tt)), up = lin(LIFT_K, tt);
  // he faces LEFT (flip): world +x is backwards for him -> a small +lean = leaning back under the weight; +head (world) = looking up
  return { hip, lean: 2 + 5 * up, head: lerp(-10, 22, up) + b, hN: h, hF: ad(h, [10, 18]), fN: [DISC_TROPHY_X - 14, SHELF_Y], fF: [DISC_TROPHY_X + 16, SHELF_Y],
    flip: true, kn: [-60, 0], el: [24, 30], elF: [30, 34] };
};
const dState = (t: number): DState => {
  const tt = tt0(t);
  if (tt < 690) return { wp: routineWP(tt), strain: tt < 560 ? 0.15 : 0.45 };
  if (tt < 702) return { wp: lerpWP(routineWP(tt), climbWP(tt), sm(690, 702, tt)), strain: 0.7 };
  if (tt >= REACH_T0 - 16 && tt < REACH_T1 + 14) {
    const w = sm(REACH_T0 - 16, REACH_T0, tt) * (1 - sm(REACH_T1, REACH_T1 + 14, tt));
    return { wp: lerpWP(climbWP(tt), reachWP(tt), w), strain: 1 };
  }
  if (tt < T_LIP) return { wp: climbWP(tt), strain: 0.9 };
  if (tt < T_LIP + 12) return { wp: lerpWP(climbWP(T_LIP), M1, sm(T_LIP, T_LIP + 12, tt)), strain: 0.9 };
  if (tt < T_UP) return { wp: lerpWP(M1, walkWP(T_UP), sm(T_LIP + 12, T_UP, tt)), strain: 0.6 };
  if (tt < TR0 - 6) return { wp: walkWP(tt), strain: 0.4 };
  if (tt < TR0) return { wp: lerpWP(walkWP(TR0 - 6), liftWP(tt), sm(TR0 - 6, TR0, tt)), strain: 0.5 };
  return { wp: liftWP(tt), strain: 0.6 };
};
const discFig = (t: number): Fig => { const s = dState(t); return toFig(s.wp, 3, s.strain); };

/** DISCIPLINE's near hand (the solved wrist), world coords. 880-900 it is the hand that has caught MOTIVATION's raised hand and hauls it up
 *  (~P(climbS+182, 90) at 880 -> ~P(climbS+110, 80) at 900, with a strain tremble): CAST-TOP pins MOTIVATION's hand here. Defined for every t. */
export const grabPoint = (t: number): V => figJoints(discFig(t)).handN;

// ---- the rope: harness -> the last bolt clipped (trailing below him); on the shelf it runs back over the lip
const harnessW = (tt: number): V => { const w = dState(tt).wp; return ad(w.hip, w.flip || tt >= T_UP ? [0, -6] : mu(IN, 9)); };
const CLIP_T: Record<number, number> = (() => {
  const o: Record<number, number> = {};
  for (const a of ANCHORS_S) if (a < C0) for (let f = 690; f <= T_UP; f++) if (climbS(f) <= a + 10) { o[a] = f; break; }
  return o;
})();
const ropeAnchorS = (tt: number) => {
  if (tt < 240) return BOLT_LOW;
  let s = BOLT_UP;
  for (const a of ANCHORS_S) if (CLIP_T[a] !== undefined && CLIP_T[a] <= tt) s = Math.min(s, a);
  return s;
};
const ropeAnchorW = (tt: number): V => ad(ringW(ropeAnchorS(tt)), [0, 18]);
const CLICKS: { at: number; where: V }[] = [{ at: 240, where: drawW(BOLT_UP) }, ...Object.entries(CLIP_T).map(([a, f]) => ({ at: f, where: drawW(Number(a)) }))];

// ================================================================ FEAR: clings to a small tree growing out of the face (never climbs)
// The tree (WORLD draws it): trunk base at surf(FEAR_TREE_S), the trunk rising ~TREE_H, leaning a little out from the face (TREE_DIR).
export const TREE_H = 250;
export const TREE_DIR: V = (() => { const v: V = [-0.22, -1]; const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l]; })();
const TB = surf(FEAR_TREE_S);
const trunk = (u: number): V => ad(TB, mu(TREE_DIR, u * TREE_H));
const scream = (tt: number) => sm(112, 118, tt) * (1 - sm(190, 198, tt)) + sm(648, 654, tt) * (1 - sm(686, 694, tt));
const fearWP = (tt: number): WP => {
  const yell = scream(tt), tight = sm(660, 668, tt) * (1 - sm(720, 780, tt));
  const t1 = trunk(0.62), t2 = trunk(0.5);
  // his body hangs on the AIR side of the trunk (left), chest to it; feet scrabbling on the face below the base
  const hip: V = ad(trunk(0.12), [-34 + 6 * tight, -6]);
  // legs scrabble: each foot slips down the face and kicks back up (faster when he panics)
  const rate = 0.05 + 0.13 * Math.max(yell, tight);
  const kick = (seed: number) => { const u = fr(tt * rate + seed); return u < 0.7 ? u / 0.7 : 1 - (u - 0.7) / 0.3; };
  const fN: V = ad(P(FEAR_TREE_S + 52 + 46 * kick(0), FOOT_N), mu(OUT, 12 * Math.sin(Math.PI * kick(0))));
  const fF: V = ad(P(FEAR_TREE_S + 80 + 40 * kick(0.5), FOOT_N), mu(OUT, 10 * Math.sin(Math.PI * kick(0.5))));
  // arms round the thin trunk; in the yell the NEAR arm lets go and waves them down (high, swinging)
  const wave = Math.sin(tt * 0.55);
  const hug: V = ad(t1, [5, 0]);
  const wv: V = ad(trunk(0.95), [-70 + 34 * wave, -50 - 24 * Math.abs(wave)]);
  const hN = lerpV(hug, wv, yell * (1 - tight * 0.7));
  const hF: V = ad(t2, [6 - 2 * tight, 6]);
  return { hip, lean: 14 + 4 * tight - 10 * yell, head: 26 + 14 * tight - 66 * yell, hN, hF, fN, fF, kn: [44, 10], el: [-30, 24], elF: [-26, 30] };
};
const fearState = (t: number) => {
  const tt = tt0(t);
  const amp = 1.0 + 1.6 * scream(tt) + (tt >= 665 ? 2.2 * Math.exp(-(tt - 665) / 30) : 0);
  const w = fearWP(tt);
  const wp: WP = { ...w, hip: ad(w.hip, tremV(tt, amp, 21)), lean: w.lean + noise1(tt * 2.2, 5) * amp * 0.6, head: w.head + noise1(tt * 2.6, 6) * amp,
    hF: ad(w.hF, tremV(tt, amp * 0.4, 41)) };
  return { wp, strain: 0.7 };
};

// ================================================================ exports
export const bottomFigs = (t: number): Actor[] => {
  const d = dState(t), f = fearState(t);
  return [
    { who: "discipline", f: toFig(d.wp, 3, d.strain), buried: 0 },
    { who: "fear", f: toFig(f.wp, 4, f.strain), buried: 0 },
  ];
};

const dropsFrom = (head: V, r: number, t: number, k: number, seed: number, n: number, dir: number): Drop[] => {
  const out: Drop[] = [];
  if (k <= 0.01) return out;
  for (let i = 0; i < n; i++) {
    const per = 13 + i * 3, u = fr((t + seed * 7 + i * 5.3) / per);
    const a = dir + (i - (n - 1) / 2) * 0.45 + noise1(i * 3.1, seed) * 0.2;
    const dist = r * 1.05 + u * 46;
    out.push({ x: head[0] + Math.cos(a) * dist, y: head[1] + Math.sin(a) * dist + u * u * 18, r: 6.5 + (i % 2) * 1.5, op: k * (1 - u), ang: a });
  }
  return out;
};
export const bottomSweat = (t: number): Drop[] => {
  const tt = tt0(t);
  const jd = figJoints(discFig(t)), jf = figJoints(toFig(fearState(t).wp, 4));
  const kd = sm(700, 712, tt) * (1 - sm(T_UP + 30, T_UP + 60, tt));
  const kf = scream(tt) * 0.9;
  return [...dropsFrom(jd.head, jd.headR, tt, kd, 1, 3, -2.3), ...dropsFrom(jf.head, jf.headR, tt, kf, 2, 2, -2.3)];
};

// ---------------------------------------------------------------- held props
const Spark: React.FC<{ p: V; k: number }> = ({ p, k }) => {
  if (k <= 0.01) return null;
  const r = 8 + 22 * (1 - k);
  return (
    <g transform={`translate(${pf(p)})`} opacity={k}>
      <circle r={r * 0.55} fill="#fff6d8" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i / 8) * Math.PI * 2 + 0.3, r0 = r * 0.7, r1 = r * (i % 2 ? 1.3 : 1.9);
        return <line key={i} x1={Math.cos(a) * r0} y1={Math.sin(a) * r0} x2={Math.cos(a) * r1} y2={Math.sin(a) * r1} stroke="#ffe9a8" strokeWidth={3} strokeLinecap="round" />; })}
    </g>
  );
};
const Biner: React.FC<{ p: V; ang?: number; s?: number }> = ({ p, ang = 0, s = 1 }) => (
  <g transform={`translate(${pf(p)}) rotate(${ang.toFixed(1)}) scale(${s})`}>
    <ellipse rx={6} ry={11} fill="none" stroke={INK} strokeWidth={6} />
    <ellipse rx={6} ry={11} fill="none" stroke="#c9ced8" strokeWidth={3} />
  </g>
);
const RopePath: React.FC<{ d: string; w?: number; op?: number }> = ({ d, w = 5, op = 1 }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={op}>
    <path d={d} stroke={INK} strokeWidth={w + 4} />
    <path d={d} stroke={ROPE} strokeWidth={w} />
    <path d={d} stroke="#ff8a74" strokeWidth={1.4} strokeDasharray="3 7" opacity={0.7} />
  </g>
);
const ropeD = (tt: number): string => {
  const h = harnessW(tt), a = ropeAnchorW(tt);
  if (tt >= 228 && tt < 240) {
    const m = R_HAND_N(tt);
    return `M${pf(h)} Q${pf(ad(mid(h, m), [0, 14]))} ${pf(m)}`;
  }
  if (tt >= T_LIP + 6) {
    const lip = ad(LIP, [2, -3]);
    return `M${pf(h)} Q${pf(ad(mid(h, lip), [0, 10]))} ${pf(lip)} L${pf(a)}`;
  }
  const sag = 18 + 0.08 * Math.hypot(a[0] - h[0], a[1] - h[1]);
  return `M${pf(h)} Q${pf(ad(mid(h, a), [0, sag]))} ${pf(a)}`;
};
const Blood: React.FC<{ p: V; k: number; r?: number; seed: number }> = ({ p, k, r = 8, seed }) => {
  if (k <= 0.01) return null;
  return (
    <g transform={`translate(${pf(p)})`} opacity={k}>
      <ellipse rx={r} ry={r * 0.6} fill={RED} opacity={0.7} transform={`rotate(${(seed * 57) % 180})`} />
      {[0, 1].map((i) => <line key={i} x1={(i - 0.5) * r} y1={0} x2={(i - 0.5) * r + 1} y2={r * (0.9 + 0.5 * i)} stroke={BLOOD} strokeWidth={2.4} strokeLinecap="round" />)}
    </g>
  );
};
const Clumps: React.FC<{ pts: [V, number][]; k: number }> = ({ pts, k }) => {
  if (k <= 0.01) return null;
  return (
    <g opacity={k}>
      {pts.map(([p, r], i) => (
        <g key={i}>
          <ellipse cx={p[0]} cy={p[1] + 1.5} rx={r * 1.25} ry={r * 0.85} fill={SNOW_DK} />
          <ellipse cx={p[0]} cy={p[1]} rx={r * 1.2} ry={r * 0.8} fill="#cfdaea" />
        </g>
      ))}
    </g>
  );
};
const Knob: React.FC<{ s: number }> = ({ s }) => {
  const c = P(s, 3), a = (Math.atan2(DN[1], DN[0]) * 180) / Math.PI;
  return (
    <g transform={`translate(${pf(c)}) rotate(${a.toFixed(1)})`}>
      <ellipse rx={16} ry={8} fill="#55535f" stroke={INK} strokeWidth={2.5} />
      <path d="M-12 -3 Q0 -9 12 -3" fill="none" stroke="#9aa0b4" strokeWidth={2.2} />
    </g>
  );
};
const Fist: React.FC<{ w: V; e: V; k: number; bleed: number; seed: number }> = ({ w, e, k, bleed, seed }) => {
  if (k <= 0.01) return null;
  const ul = Math.hypot(w[0] - e[0], w[1] - e[1]) || 1, u: V = [(w[0] - e[0]) / ul, (w[1] - e[1]) / ul];
  const c = ad(w, mu(u, 7)), ang = (Math.atan2(u[1], u[0]) * 180) / Math.PI;
  const fingers = [0, 1, 2, 3].map((i) => {
    const base = ad(ad(c, mu(u, 9)), mu([-u[1], u[0]], (i - 1.5) * 6));
    const tip = ad(ad(base, mu(IN, 10)), mu(u, -2));
    return { base, tip };
  });
  return (
    <g opacity={k}>
      <ellipse cx={c[0]} cy={c[1]} rx={15} ry={12.5} fill="#f4f1ea" stroke={INK} strokeWidth={3} transform={`rotate(${ang.toFixed(1)} ${pf(c)})`} />
      {fingers.map((f, i) => (
        <g key={i} strokeLinecap="round">
          <line x1={f.base[0]} y1={f.base[1]} x2={f.tip[0]} y2={f.tip[1]} stroke={INK} strokeWidth={9} />
          <line x1={f.base[0]} y1={f.base[1]} x2={f.tip[0]} y2={f.tip[1]} stroke="#e9e5dc" strokeWidth={5.5} />
          <circle cx={f.tip[0]} cy={f.tip[1]} r={2.8} fill={RED} opacity={bleed * (0.6 + 0.4 * ((i + seed) % 2))} />
        </g>
      ))}
      {fingers.map((f, i) => <circle key={`k${i}`} cx={f.base[0]} cy={f.base[1]} r={2} fill={BLOOD} opacity={bleed * 0.8 * ((i + seed) % 3 ? 1 : 0.4)} />)}
      <line x1={c[0] - u[0] * 4} y1={c[1] - u[1] * 4} x2={c[0] + u[0] * 6 + IN[0] * 9} y2={c[1] + u[1] * 6 + IN[1] * 9} stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <line x1={c[0] - u[0] * 4} y1={c[1] - u[1] * 4} x2={c[0] + u[0] * 6 + IN[0] * 9} y2={c[1] + u[1] * 6 + IN[1] * 9} stroke="#f4f1ea" strokeWidth={4} strokeLinecap="round" />
      <line x1={c[0]} y1={c[1] + 2} x2={c[0]} y2={c[1] + 2 + 9 * bleed} stroke={BLOOD} strokeWidth={2.2} strokeLinecap="round" opacity={bleed} />
    </g>
  );
};
/** the gold SUCCESS trophy, its cup centre at c, tilted by ang (deg) */
const Trophy: React.FC<{ c: V; ang: number; glow: number }> = ({ c, ang, glow }) => (
  <g transform={`translate(${pf(c)}) rotate(${ang.toFixed(1)}) scale(${T_SCALE})`}>
    <circle r={90} fill={GOLD} opacity={0.18 * glow} />
    {/* handles */}
    <path d="M-30 -24 C-58 -26 -58 14 -26 16" fill="none" stroke={INK} strokeWidth={11} />
    <path d="M30 -24 C58 -26 58 14 26 16" fill="none" stroke={INK} strokeWidth={11} />
    <path d="M-30 -24 C-58 -26 -58 14 -26 16" fill="none" stroke="#e8b13a" strokeWidth={6} />
    <path d="M30 -24 C58 -26 58 14 26 16" fill="none" stroke="#e8b13a" strokeWidth={6} />
    {/* cup, stem, base */}
    <path d="M-34 -36 L34 -36 C34 4 22 24 0 28 C-22 24 -34 4 -34 -36 Z" fill={GOLD} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
    <path d="M-22 -30 C-22 -2 -14 12 -4 18" fill="none" stroke="#fff3c2" strokeWidth={4} strokeLinecap="round" opacity={0.85} />
    <rect x={-6} y={27} width={12} height={16} fill="#e8b13a" stroke={INK} strokeWidth={3} />
    <rect x={-24} y={42} width={48} height={12} rx={3} fill={GOLD} stroke={INK} strokeWidth={3} />
    <rect x={-31} y={53} width={62} height={10} rx={3} fill="#c7922a" stroke={INK} strokeWidth={3} />
    <text x={0} y={-8} textAnchor="middle" fontFamily='"Segoe UI", Arial, sans-serif' fontWeight={900} fontSize={11} fill="#7a4f0c" letterSpacing={0.5}>SUCCESS</text>
  </g>
);

export const BottomHeld: React.FC<{ t: number }> = ({ t }) => {
  const tt = tt0(t);
  const df = discFig(t), jd = figJoints(df), jf = figJoints(toFig(fearState(t).wp, 4));
  const hipS = climbS(tt), onTop = tt >= T_LIP + 6;
  const rs = ropeAnchorS(tt);
  const clipped = [BOLT_LOW, ...(tt >= 240 ? [BOLT_UP] : []), ...ANCHORS_S.filter((a) => CLIP_T[a] !== undefined && CLIP_T[a] <= tt)];
  const draws = Array.from(new Set(clipped)).filter((a) => a === rs || a > hipS + 175 || onTop);
  // the harness: waist belt, leg loops round both thighs, a steel buckle + belay carabiner
  const hp = jd.hip, sp = jd.shoulder, ax = [sp[0] - hp[0], sp[1] - hp[1]], al = Math.hypot(ax[0], ax[1]) || 1;
  const ux = ax[0] / al, uy = ax[1] / al, nx = -uy, ny = ux, wc: V = [hp[0] + ux * 10, hp[1] + uy * 10];
  const loop = (k: V) => { const dx = k[0] - hp[0], dy = k[1] - hp[1], l = Math.hypot(dx, dy) || 1, c: V = [hp[0] + dx * 0.22, hp[1] + dy * 0.22];
    return { c, px: -dy / l, py: dx / l }; };
  const lN = loop(jd.kneeN), lF = loop(jd.kneeF);
  const fore = lerpV(jd.elbowN, jd.handN, 0.55);
  const bArm = sm(HIT_T, HIT_T + 6, tt), bHands = sm(CU0 - 6, CU0 + 10, tt);
  const grip = sm(CU0 - 6, CU0, tt) * (1 - sm(CU1 + 2, CU1 + 8, tt));
  const hn = gLimb(LB.hN, tt), hf = gLimb(LB.hF, tt);
  const dCl = tt < 600 ? 0 : sm(606, 612, tt) * (1 - sm(T_UP + 20, T_UP + 70, tt));
  const dClumps: [V, number][] = [[ad(jd.head, [-6, -jd.headR * 0.85]), 8], [ad(jd.shoulder, [-14, -4]), 8], [ad(jd.hip, [-14, -6]), 6]];
  if (tt >= HIT_T) dClumps.push([lerpV(jd.elbowN, jd.handN, 0.3), 7], [lerpV(jd.elbowN, jd.handN, 0.75), 5]);
  const fClumps: [V, number][] = [[ad(jf.head, [-10, -jf.headR * 0.8]), 10], [ad(jf.shoulder, [-16, -6]), 9], [ad(mid(jf.shoulder, jf.hip), [-18, -2]), 8], [ad(jf.hip, [-14, -6]), 7]];
  const fCl = sm(665, 670, tt);
  // the trophy in their hands
  const held = tt >= TR0;
  const hR = trophyHandD(t), hL = motHand(t);
  const lifted = sm(LIFT0 - 2, LIFT0 + 3, tt); // on its plinth until they grip + lift it
  const tc: V = lerpV(TROPHY_REST_C, ad(mid(hR, hL), [0, -T_PLATE]), lifted);
  const tang = lifted * clamp((Math.atan2(hR[1] - hL[1], hR[0] - hL[0]) * 180) / Math.PI, -10, 10);
  const glow = sm(LIFT0, LIFT1 + 6, tt);
  return (
    <g>
      {draws.map((s) => <Biner key={s} p={drawW(s)} ang={-12} s={0.85} />)}
      <RopePath d={ropeD(tt)} />
      <g strokeLinecap="round">
        {[lF, lN].map((l, i) => (
          <g key={i}>
            <line x1={l.c[0] - l.px * 15} y1={l.c[1] - l.py * 15} x2={l.c[0] + l.px * 15} y2={l.c[1] + l.py * 15} stroke={INK} strokeWidth={9} />
            <line x1={l.c[0] - l.px * 13} y1={l.c[1] - l.py * 13} x2={l.c[0] + l.px * 13} y2={l.c[1] + l.py * 13} stroke="#59606e" strokeWidth={4.5} />
          </g>
        ))}
        <line x1={wc[0] - nx * 15} y1={wc[1] - ny * 15} x2={wc[0] + nx * 15} y2={wc[1] + ny * 15} stroke={INK} strokeWidth={12} />
        <line x1={wc[0] - nx * 13} y1={wc[1] - ny * 13} x2={wc[0] + nx * 13} y2={wc[1] + ny * 13} stroke="#59606e" strokeWidth={7} />
        <rect x={wc[0] - 5} y={wc[1] - 5} width={10} height={10} rx={2} fill="#c9ced8" stroke={INK} strokeWidth={2} transform={`rotate(${(Math.atan2(ny, nx) * 180 / Math.PI).toFixed(1)} ${pf(wc)})`} />
        <Biner p={ad(harnessW(tt), [0, 8])} s={0.75} />
      </g>
      {CLICKS.map((c) => { const k = tt >= c.at && tt < c.at + 10 ? 1 - (tt - c.at) / 10 : 0; return k > 0 ? <Spark key={c.at} p={c.where} k={k} /> : null; })}
      <Clumps pts={dClumps} k={dCl} />
      <Clumps pts={fClumps} k={fCl} />
      <Blood p={fore} k={bArm} r={9} seed={1} />
      {grip > 0.01 && (
        <g>
          {hn.planted && <Knob s={hn.s} />}
          {hf.planted && <Knob s={hf.s} />}
          <Fist w={jd.handF} e={jd.elbowF} k={grip} bleed={bHands} seed={1} />
          <Fist w={jd.handN} e={jd.elbowN} k={grip} bleed={bHands} seed={0} />
          <Clumps pts={[[lerpV(jd.elbowF, jd.handF, 0.5), 5], [lerpV(jd.elbowN, jd.handN, 0.45), 6]]} k={grip} />
        </g>
      )}
      <Blood p={jd.handN} k={Math.max(0, bHands - grip) * 0.8} r={6} seed={2} />
      <Blood p={jd.handF} k={Math.max(0, bHands - grip) * 0.8} r={6} seed={3} />
      {held && <Trophy c={tc} ang={tang} glow={glow} />}
    </g>
  );
};

/** (nothing to draw over the snow) */
export const BottomOverSnow: React.FC<{ t: number }> = () => null;
// (sAtX is re-exported for CAST-TOP convenience: the path s under a world x)
export const pathSAtX = sAtX;
