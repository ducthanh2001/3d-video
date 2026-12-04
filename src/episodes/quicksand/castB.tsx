// QUICKSAND · CAST-B. Lanes 2-3: DISCIPLINE (blue) and OVERTHINKING (purple). Pure functions of t.
// DISCIPLINE (Varkyn's DISCIPLINE: calm, methodical, efficient): stop, unbuckle, lie flat, two belt throws, hand over hand
// out, brace on the bank through the storm, stand, shake off, belt back on, look at the flat sand.
// OVERTHINKING (frantic but frozen): head snaps, a reach pulled back, the late lunge + the branch SNAP, frozen, copies the
// lean-back late, battered by the storm, claws out, coughing on hands and knees.
// Exports: actorsB(who,t) figures, HeldB (belt, snapped branch piece), headB (above the head), hipB (hip), lane-local px.
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { B, FIG_S, GROUND_Y, LAND_X, NEON, PIT, ROOT, SINK_PX, DUNE, Who, sunk, u } from "./tl";
import { AR, Fig, H, PoseX, breath, elb, fr, figJoints, gait, G_SPRINT, mixX, shOf, shift, trem, withHints } from "./rig";
import { BRANCH_BREAK, branchPt, branchPull, sandRing } from "./world";

const S = FIG_S;
const isB = (w: Who) => w === "discipline" || w === "overthinking";
const lerp2 = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

// ---------------------------------------------------------------- state + keyed phases (blend-in, rebased to a common root)
type St = { x: number; y: number; pose: PoseX; flip?: boolean; rot?: number; strain?: number };
type K = [number, (t: number) => St, number];
const mixS = (a: St, b: St, k: number): St => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  if (!!a.flip !== !!b.flip) return k < 0.5 ? a : b;
  const d = a.flip ? -1 : 1, mx = lerp(a.x, b.x, k), my = lerp(a.y, b.y, k);
  const pa = shift(withHints(a.pose), [(a.x - mx) * d / S, (a.y - my) / S]);
  const pb = shift(withHints(b.pose), [(b.x - mx) * d / S, (b.y - my) / S]);
  return { x: mx, y: my, pose: mixX(pa, pb, k), flip: a.flip, rot: lerp(a.rot ?? 0, b.rot ?? 0, k), strain: lerp(a.strain ?? 0, b.strain ?? 0, k) };
};
const seq = (t: number, ks: K[]): St => {
  let i = 0;
  for (let j = 0; j < ks.length; j++) if (t >= ks[j][0]) i = j;
  const cur = ks[i][1](t), bl = ks[i][2];
  if (i === 0 || bl <= 0 || t >= ks[i][0] + bl) return cur;
  return mixS(seq(t, ks.slice(0, i)), cur, ease.inOut((t - ks[i][0]) / bl));
};
/** world point -> shoulder-relative hand target for a state */
const handTo = (x: number, y: number, p: PoseX, w: V, flip = false): V => {
  const d = flip ? -1 : 1, sh = shOf(p);
  return [(w[0] - (x + d * S * sh[0])) / (d * S), (w[1] - (y + S * sh[1])) / S];
};
const clampArm = (h: V, k = 0.985): V => { const l = Math.hypot(h[0], h[1]), m = AR * k; return l > m ? [h[0] * m / l, h[1] * m / l] : h; };
const wy = (w: Who, t: number) => PIT.y + sunk(w, t) * SINK_PX; // root y of an upright figure in the pit
const ringX = (w: Who, t: number) => sandRing(w, t).x;

// ---------------------------------------------------------------- run + leap + splash (all lanes share the grammar)
const DUNE_L = DUNE.x - 95;
const duneY = (x: number) => {
  if (x <= DUNE_L || x >= PIT.x0) return GROUND_Y;
  if (x <= DUNE.x) { const k = (x - DUNE_L) / (DUNE.x - DUNE_L); return GROUND_Y - DUNE.h * Math.sin(k * Math.PI / 2) ** 1.6; }
  const k = (x - DUNE.x) / (PIT.x0 - DUNE.x); return GROUND_Y - DUNE.h * Math.cos(k * Math.PI / 2) ** 1.3;
};
const RUN_X0 = 120, TAKE_X = 270;
const runX = (t: number) => lerp(RUN_X0, TAKE_X, clamp(t / 8));
const runPose = (t: number, ph0: number) => gait(ph0 + (runX(t) - RUN_X0) / (S * G_SPRINT.L / G_SPRINT.duty), G_SPRINT);
const P_AIR = (): PoseX => ({ hip: [0, -H + 8], lean: 16, head: -8, hN: [70, -70], hF: [-96, 24], fN: [74, -64], fF: [-84, -26], elbow: 1, kN: [70, -140] });
const P_LAND = (t: number): PoseX => ({ hip: [6, -H + 34], lean: 22 - 6 * u(t, 21, 30), head: 12, hN: [96, -40], hF: [-104, -10], fN: [28, 0], fF: [-24, 0], elbow: 1 });
const runSt = (ph0: number) => (t: number): St => ({ x: runX(t), y: duneY(runX(t)), pose: runPose(t, ph0) });
const leapSt = (ph0: number) => (t: number): St => {
  const k = clamp((t - 8) / 13), x = lerp(TAKE_X, LAND_X, k);
  const y = lerp(duneY(TAKE_X), PIT.y + 0.2 * SINK_PX, k) - 46 * Math.sin(Math.PI * k);
  const pose = k < 0.25 ? mixX(withHints(runPose(8, ph0)), withHints(P_AIR()), ease.inOut(k / 0.25)) : k < 0.7 ? P_AIR() : mixX(withHints(P_AIR()), withHints(P_LAND(t)), ease.inOut((k - 0.7) / 0.3));
  return { x, y, pose, strain: 0.3 };
};
const landSt = (w: Who) => (t: number): St => ({ x: ringX(w, t), y: wy(w, t), pose: P_LAND(t), strain: 0.5 });

// ================================================================ DISCIPLINE
const D: Who = "discipline";
const dUp = (t: number, p: PoseX, strain = 0): St => ({ x: ringX(D, t), y: wy(D, t), pose: p, strain });
const dStand = (t: number, head = 4): PoseX => { const b = breath(t, 1.3, 0.1); return { hip: [0, -H + 6 + b], lean: 3 + b * 0.6, head, hN: [22, 126], hF: [-14, 128], fN: [14, 0], fF: [-14, 0], elbow: 1 }; };
const dWade = (t: number): PoseX => {
  const k = Math.sin(Math.PI * u(t, 36, 64));
  return { hip: [6 * k, -H + 8 + 6 * k], lean: 4 + 18 * k, head: 8 - 10 * k, hN: [lerp(22, -70, k), lerp(126, 96, k)], hF: [lerp(-14, 70, k), lerp(128, 90, k)], fN: [14, 0], fF: [-14, 0], elbow: 1 };
};
const dStop = (t: number): PoseX => { const b = breath(t, 2.1, 0.08); return { hip: [0, -H + 6 + b * 0.8], lean: b * 0.3, head: 2, hN: [126, 30 + b], hF: [-120, 36 + b], fN: [14, 0], fF: [-14, 0], elbow: 1 }; };
const dWaist = (t: number): PoseX => ({ ...dStand(t, 30), lean: 7, hN: [20, 108], hF: [8, 112] });
const dPullBelt = (t: number): PoseX => {
  const k = ease.inOut(u(t, 205, 243));
  return { ...dStand(t, lerp(30, 14, k)), lean: lerp(7, 3, k), hN: [lerp(20, 108, k), lerp(108, 62, k)], hF: [8, 112] };
};
const dHold = (t: number): PoseX => ({ ...dStand(t, 6), hN: [30, 124], hF: [-14, 128] });
/** lying flat on his back AT the surface (root = (x, PIT.y)); head left, legs to the bank */
const LIE_HY = -3 / S;
const dLie = (t: number): PoseX => {
  const b = breath(t, 0.7, 0.07);
  return elb({ hip: [0, LIE_HY + b * 0.6], lean: -87 + b * 0.8, head: 34, hN: [-124, -34 + b], hF: [76, -40], fN: [180, LIE_HY + 30], fF: [172, LIE_HY + 38], kN: [92, LIE_HY + 8], kF: [88, LIE_HY + 12], elbow: 1 },
    [-66, -26], [40, -30]);
};
const dLieSt = (t: number): St => ({ x: ringX(D, t), y: PIT.y, pose: dLie(t) });
/** sitting up a little + an overhead throw with the near hand: windup t0..t0+8, whip ..t0+14, follow ..t0+22 */
const THROW_REL = 12; // release frame offset
const dThrow = (t0: number) => (t: number): St => {
  const x = ringX(D, t), w = t - t0;
  const kw = ease.inOut(clamp(w / 8)), kx = ease.out(clamp((w - 8) / 6)), kf = ease.inOut(clamp((w - 14) / 8));
  const lean = lerp(lerp(-62, -40, kx), -48, kf), base = dLie(t);
  let hN: V = lerp2([-40, -124], [-30, -126], kw);
  hN = lerp2(hN, [96, -96], kx); hN = lerp2(hN, [128, 18], kf);
  const p: PoseX = { ...base, lean, head: 8 + 10 * kx, hip: [0, LIE_HY - 2], hN, eN: undefined, eF: undefined };
  p.hF = handTo(x, PIT.y, p, [x - 10, PIT.y - 1]);
  return { x, y: PIT.y, pose: p, strain: 0.4 };
};
const dReel = (t: number): St => {
  const x = ringX(D, t), k = u(t, 700, 712);
  const p: PoseX = { ...dLie(t), lean: -48, head: 14, hip: [0, LIE_HY - 2], eN: undefined, eF: undefined };
  p.hN = [lerp(110, 70, k) - 14 * Math.sin(k * Math.PI * 2), lerp(20, 34, k)];
  p.hF = handTo(x, PIT.y, p, [x - 10, PIT.y - 1]);
  return { x, y: PIT.y, pose: p, strain: 0.3 };
};
// --- hand over hand along the belt (740-800): 6 pulls of 10 f; the gripping hand stays fixed on the belt while the body slides
const PULL_N = 6, PULL_P = 10, GRIP_AHEAD = 54;
const KNOT: V = [ROOT.x, ROOT.y - 4];
const pullK = (t: number) => { const v = clamp((t - B.pull[0]) / PULL_P, 0, PULL_N); const i = Math.min(PULL_N - 1, Math.floor(v)); return (i + ease.inOut(v - i)) / PULL_N; };
const PX0 = sandRing(D, B.pull[0]).x, PX1 = sandRing(D, B.pull[1]).x;
const pullBody = (t: number): St => {
  const k = pullK(t), x = lerp(PX0, PX1, ease.inOut(k));
  const hyW = lerp(PIT.y + 3, PIT.y - 4, k), hy = (hyW - PIT.y) / S;
  return { x, y: PIT.y, strain: 0.55, pose: { hip: [0, hy], lean: lerp(-50, -38, k), head: lerp(16, 8, k), hN: [60, 0], hF: [50, 10], fN: [182, lerp(hy + 14, -18, k)], fF: [176, lerp(hy + 20, -16, k)], kN: [92, hy - 18], kF: [88, hy - 14], elbow: 1 } };
};
const shW = (s: St): V => { const sh = shOf(s.pose); return [s.x + S * sh[0], s.y + S * sh[1]]; };
const beltY = (gx: number, from: V) => lerp(from[1], KNOT[1], clamp((gx - from[0]) / Math.max(1, KNOT[0] - from[0])));
const gripAt = (i: number): V => { // grip point of pull i (world)
  const tt = B.pull[0] + Math.max(0, i) * PULL_P, sh = shW(pullBody(tt)), gx = Math.min(KNOT[0] - 18, sh[0] + (i < 0 ? 26 : GRIP_AHEAD));
  return [gx, beltY(gx, sh)];
};
const pullHands = (t: number): { n: V; f: V } => {
  const v = clamp((t - B.pull[0]) / PULL_P, 0, PULL_N - 0.001), i = Math.floor(v), f = v - i;
  const hand = (even: boolean): V => {
    if ((i % 2 === 0) === even) return gripAt(i); // this hand pulls during pull i
    const a = gripAt(i - 1), b = gripAt(i + 1), k = ease.inOut(f);
    return [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - 10 * Math.sin(Math.PI * k)];
  };
  return { n: hand(true), f: hand(false) };
};
const dPull = (t: number): St => {
  const s = pullBody(t), h = pullHands(t);
  s.pose = { ...s.pose, hN: clampArm(handTo(s.x, s.y, s.pose, h.n)), hF: clampArm(handTo(s.x, s.y, s.pose, h.f)) };
  return s;
};
// --- out on the bank: knees pulled up (feet on the bank), then onto the knees
const KNEEL_X = 808;
const dTuck = (t: number): St => {
  const x = 790, y = GROUND_Y;
  const p: PoseX = { hip: [0, -44], lean: 4, head: 24, hN: [0, 0], hF: [-40, 120], fN: [74, 0], fF: [64, 0], kN: [60, -100], kF: [52, -96], elbow: 1 };
  p.hN = clampArm(handTo(x, y, p, [KNOT[0] - 30, KNOT[1] + 2]));
  p.hF = clampArm(handTo(x, y, p, [x + 8, GROUND_Y - 1]));
  return { x, y, pose: p, strain: 0.6 };
};
const dBrace = (t: number): St => {
  const gust = Math.sin(Math.PI * u(t, 815, 895)), tr = trem(t, 0.8 * gust, 4);
  const p: PoseX = elb({ hip: [0, -84 + tr], lean: 56 + 6 * gust + tr, head: 44, hN: [0, 0], hF: [0, 0], fN: [-34, -4], fF: [-48, -4], kN: [60, -6], kF: [48, -6], elbow: 1 }, [10, 60], [-4, 62]);
  p.hN = clampArm(handTo(KNEEL_X, GROUND_Y, p, [KNOT[0] - 3, KNOT[1] + 3]));
  p.hF = clampArm(handTo(KNEEL_X, GROUND_Y, p, [KNEEL_X + 30, GROUND_Y - 2]));
  return { x: KNEEL_X, y: GROUND_Y, pose: p, strain: 0.4 + 0.5 * gust };
};
const STAND_X = 816;
const dBank = (t: number, head: number, hN: V, hF: V, lean = 2): St => { const b = breath(t, 3.1, 0.09); return { x: STAND_X, y: GROUND_Y, pose: { hip: [0, -H + 4 + b], lean: lean + b * 0.5, head: head + b, hN, hF, fN: [16, 0], fF: [-16, 0], elbow: 1 } }; };
const dStandUp = (t: number) => dBank(t, 8, [24, 124], [-12, 128]);
const dLight = (t: number) => dBank(t, lerp(8, -16, ease.inOut(u(t, 915, 928))), [22, 126], [-12, 128], -3);
const dBrush = (t: number): St => {
  const p = fr((t - 932) / 13), k = p < 0.7 ? ease.inOut(p / 0.7) : 1 - ease.inOut((p - 0.7) / 0.3);
  return dBank(t, 22, [104, 44], [lerp(50, 104, k), lerp(28, 34, k) - 4 * Math.sin(Math.PI * k)], 6);
};
const dFlick = (t: number): St => { const o = Math.sin(t * 1.7), e = 1 - u(t, 976, 992); return dBank(t, 14, [22 + 10 * o * e, 124 - 4 * Math.abs(o) * e], [-12 + 10 * Math.sin(t * 1.7 + 2) * e, 126], 4); };
const dWind = (t: number): St => { const a = (t - 995) * 0.32; return dBank(t, 26, [18 + 12 * Math.cos(a), 108 + 4 * Math.sin(a)], [-6 - 12 * Math.cos(a), 110], 6); };
const dLook = (t: number): St => {
  const k = ease.inOut(u(t, 1052, 1075));
  return { ...dBank(t, lerp(10, 36, k), [14, 126], [-10, 128], lerp(2, 8, k)), flip: true };
};
const D_KEYS: K[] = [
  [0, runSt(0.3), 0], [8, leapSt(0.3), 0], [21, landSt(D), 0],
  [24, (t) => dUp(t, dStand(t, 10), 0.3), 12],
  [36, (t) => dUp(t, dWade(t), 0.6), 6],
  [64, (t) => dUp(t, dStand(t, 34)), 16],
  [110, (t) => dUp(t, dStop(t)), 10],
  [180, (t) => dUp(t, dWaist(t)), 20],
  [205, (t) => dUp(t, dPullBelt(t)), 0],
  [245, (t) => dUp(t, dHold(t)), 14],
  [270, dLieSt, 90],
  [B.throw1[0], dThrow(B.throw1[0]), 6],
  [B.throw1[1] - 5, dReel, 6],
  [B.throw2[0], dThrow(B.throw2[0]), 6],
  [B.pull[0] - 4, dPull, 6],
  [B.rollOut[0] - 2, dTuck, 6],
  [B.rollOut[0] + 5, dBrace, 9],
  [B.standUp[0], dStandUp, 25],
  [B.standUp[1], dLight, 6],
  [930, dBrush, 8],
  [962, dFlick, 6],
  [994, dWind, 8],
  [1042, (t) => dBank(t, 10, [14, 126], [-10, 128]), 5],
  [1048, dLook, 0],
];

// ================================================================ OVERTHINKING
const O: Who = "overthinking";
const oUp = (t: number, p: PoseX, strain = 0.25, flip = false): St => ({ x: ringX(O, t), y: wy(O, t), pose: p, strain, flip });
const oFrozen = (t: number, head = 6, hands: [V, V] = [[34, 50], [26, 56]]): PoseX => {
  const tr = trem(t, 1.1, 7), b = breath(t, 4.2, 0.22);
  return { hip: [0, -H + 8 + b], lean: 4 + tr * 0.6, head: head + tr * 1.5, hN: [hands[0][0] + tr, hands[0][1]], hF: [hands[1][0] - tr, hands[1][1]], fN: [12, 0], fF: [-12, 0], elbow: 1 };
};
const SNAPS = [150, 158, 165, 171, 177, 183, 189, 195];
const oSnaps = (t: number): St => {
  let n = 0;
  for (const s of SNAPS) if (t >= s) n++;
  const last = SNAPS[Math.max(0, n - 1)], j = Math.exp(-(t - last) / 2.5);
  const p = oFrozen(t, -12, [[30, 30], [24, 36]]);
  return oUp(t, { ...p, lean: p.lean - 10 * j, head: p.head - 14 * j }, 0.5, n % 2 === 1);
};
const TIP = (t: number): V => { const [x, y] = branchPt(0.97); return [x, y + branchPull(O, t) * 0.94]; };
const oReach = (t: number): St => {
  const k = ease.inOut(u(t, 215, 238)), x = ringX(O, t), y = wy(O, t);
  const p = oFrozen(t, lerp(6, -24, k));
  p.lean = lerp(4, 16, k); p.hip = [lerp(0, 12, k), p.hip[1]];
  const full = clampArm(handTo(x, y, p, TIP(t)), 0.96), sh = 1 + trem(t, 0.03 * u(t, 232, 238), 2);
  p.hN = lerp2([34, 50], [full[0] * sh, full[1] * sh], k);
  return { x, y, pose: p, strain: 0.4 };
};
const oFlinch = (t: number): St => oUp(t, { ...oFrozen(t, 10, [[22, 38], [18, 42]]), lean: -4 }, 0.5);
const oWait = (t: number): St => oUp(t, oFrozen(t, -10 + 12 * Math.sin(t * 0.035)), 0.35);
// --- the lunge (470-495): crouch, explode up + forward, both hands on the tip, hang + pull; feet stay at the sand ring
const RISE = 36;
const oLunge = (t: number): St => {
  const x = ringX(O, t), y0 = wy(O, t);
  const c = t < 479 ? Math.sin(Math.PI * u(t, 470, 479)) : 0, e = ease.out(u(t, 478, 485)), hang = u(t, 485, 495);
  const y = y0 + 6 * c - RISE * e - 4 * hang;
  const p: PoseX = { hip: [lerp(0, 92, e), -H + 8 + 16 * c], lean: lerp(4, 34, e) - 4 * c, head: lerp(4, -30, e), hN: [-40, 110], hF: [-50, 100], fN: [8, 0], fF: [-14, 0], elbow: 1 };
  const g = TIP(t), back: V = [-60 - 20 * c, 96];
  p.hN = lerp2(back, clampArm(handTo(x, y, p, g), 0.995), e);
  p.hF = lerp2([back[0] + 10, back[1]], clampArm(handTo(x, y, p, [g[0] + 10, g[1] - 2]), 0.995), ease.inOut(u(t, 480, 488)));
  return { x, y, pose: p, strain: 0.6 + 0.4 * e };
};
const oFall = (t: number): St => {
  const x = ringX(O, t), k = ease.out(u(t, 495, 504)), k2 = ease.inOut(u(t, 503, 516));
  const y = wy(O, t) - RISE * (1 - ease.in(u(t, 495, 503))) + 10 * Math.sin(Math.PI * u(t, 502, 516));
  const p: PoseX = { hip: [lerp(92, -6, k), -H + 10], lean: lerp(34, -32, k) + 26 * k2, head: lerp(-30, 6, k) - 26 * k2, hN: lerp2([40, -120], [46, -54], k2), hF: lerp2([-70, -70], [-60, 40], k2), fN: [8, 0], fF: [-14, 0], elbow: 1 };
  return { x, y, pose: p, strain: 0.9 };
};
const oKnew = (t: number): St => { const p = oFrozen(t, -24, [[46, -50], [22, 46]]); return oUp(t, { ...p, lean: -4 + p.lean * 0.3 }, 0.6); };
const oFrozen2 = (t: number): St => {
  const look = t >= 606 && t < 628;
  return oUp(t, oFrozen(t, look ? -14 : 12, [[38, 44], [26, 52]]), 0.45, look);
};
// lying back (late, clumsy): deeper than DISCIPLINE
const oLie = (t: number, hyW: number, arm: number): PoseX => {
  const hy = (hyW - PIT.y) / S, b = breath(t, 5.5, 0.2), fl = Math.sin(t * 0.33) * arm;
  return elb({ hip: [0, hy + b], lean: -82 + b * 1.5 + fl * 2, head: 30, hN: [-96, -26 + 22 * fl], hF: [64, -36 - 18 * fl], fN: [176, hy + 34], fF: [168, hy + 40], kN: [90, hy + 6], kF: [86, hy + 10], elbow: 1 }, [-46, -44], [34, -50]);
};
const oLieSt = (t: number): St => ({ x: ringX(O, t), y: PIT.y, pose: oLie(t, PIT.y + 5, 1 - 0.6 * u(t, 730, 760)), strain: 0.6 });
const oFloat = (t: number): St => ({ x: ringX(O, t), y: PIT.y, pose: oLie(t, PIT.y + 3, 0.35), strain: 0.4 });
const oStorm = (t: number): St => {
  const k = u(t, 810, 880), tr = trem(t, 3, 9);
  const p = oLie(t, lerp(PIT.y + 8, PIT.y + 2, k), 0);
  return { x: ringX(O, t) + trem(t, 1.5, 11), y: PIT.y, pose: { ...p, lean: p.lean + tr, head: 34, hN: [-30, -52 + tr], hF: [-8, -64 - tr], eN: undefined, eF: undefined, elbow: -1 }, strain: 1 };
};
// claws out (880-930): roll over, then belly-crawl head first to the bank on alternating hands
const oCrawl = (t: number): St => {
  const x = ringX(O, t), y = x > 790 ? GROUND_Y : PIT.y;
  const hy = -24 - 30 * ease.inOut(u(t, 912, 930));
  const p: PoseX = { hip: [0, hy], lean: 74, head: -34, hN: [0, 0], hF: [0, 0], fN: [-170, 14], fF: [-164, 18], kN: [-80, -10], kF: [-78, -6], elbow: 1 };
  const hy2 = -shOf(p)[1]; // hands on the surface
  const claw = (ph: number): V => {
    const q = fr(ph);
    if (q < 0.45) { const e = ease.inOut(q / 0.45); return [lerp(14, 96, e), hy2 - 18 * Math.sin(Math.PI * e)]; }
    return [lerp(96, 14, ease.inOut((q - 0.45) / 0.55)), hy2];
  };
  p.hN = clampArm(claw((t - 880) / 13)); p.hF = clampArm(claw((t - 880) / 13 + 0.5));
  return { x, y, pose: p, strain: 1 };
};
const OT_BANK_X = 812;
const oCough = (t: number): St => {
  let c = 0;
  for (let a = 944; a < 1110; a += 28) if (t >= a) c += Math.exp(-(t - a) / 5) * Math.min(1, (t - a) / 2);
  c = Math.min(1, c);
  const b = breath(t, 6.1, 0.34);
  const p: PoseX = elb({ hip: [0, -78 + b * 2 - 5 * c], lean: 60 + 10 * c + b * 2, head: 38 + 16 * c, hN: [0, 0], hF: [0, 0], fN: [-40, -4], fF: [-52, -4], kN: [56, -6], kF: [44, -6], elbow: 1 }, [6, 66], [-2, 66]);
  p.hN = clampArm(handTo(OT_BANK_X, GROUND_Y, p, [OT_BANK_X + 52, GROUND_Y - 2]));
  p.hF = clampArm(handTo(OT_BANK_X, GROUND_Y, p, [OT_BANK_X + 40, GROUND_Y - 2]));
  return { x: OT_BANK_X, y: GROUND_Y, pose: p, strain: 0.8 };
};
const O_KEYS: K[] = [
  [0, runSt(0.62), 0], [8, leapSt(0.62), 0], [21, landSt(O), 0],
  [24, (t) => oUp(t, oFrozen(t)), 14],
  [150, oSnaps, 0],
  [196, (t) => oUp(t, oFrozen(t)), 6],
  [215, oReach, 6],
  [246, oFlinch, 6],
  [262, oWait, 20],
  [470, oLunge, 6],
  [B.BRANCH_SNAP, oFall, 0],
  [512, oKnew, 8],
  [545, oFrozen2, 24],
  [B.otLeanBack[0], oLieSt, 50],
  [B.otLeanBack[1], oFloat, 14],
  [810, oStorm, 8],
  [B.otClawOut[0], oCrawl, 10],
  [B.otClawOut[1], oCough, 14],
];

// ---------------------------------------------------------------- figures
const stateOf = (who: Who, t: number): St => seq(Math.max(0, t), who === "discipline" ? D_KEYS : O_KEYS);
const mkFig = (who: Who, t: number): Fig => {
  const st = stateOf(who, t), prev = stateOf(who, t - 1);
  const inPit = t >= B.SPLASH && st.x > PIT.x0 - 10 && st.x < PIT.x1 - 4;
  return {
    id: "man", x: st.x, y: st.y, s: S, pose: st.pose, flip: !!st.flip, rot: st.rot ?? 0, op: 1, strain: clamp(st.strain ?? 0),
    vx: st.x - prev.x, z: 1, neon: NEON[who], noShadow: inPit || (t >= 8 && t < B.SPLASH),
  };
};
export const actorsB = (who: Who, t: number): Fig[] => (isB(who) ? [mkFig(who, t)] : []);
export const headB = (who: Who, t: number): V | null => {
  if (!isB(who)) return null;
  const J = figJoints(mkFig(who, t));
  return [J.top[0], J.top[1] - 4];
};
export const hipB = (who: Who, t: number): V | null => (isB(who) ? figJoints(mkFig(who, t)).hip : null);

// ================================================================ held props
const P2 = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const pathOf = (pts: V[]) => pts.map((q, i) => `${i ? "L" : "M"}${P2(q)}`).join(" ");
const quad = (a: V, b: V, c: V, n = 14): V[] => Array.from({ length: n + 1 }, (_, i) => { const k = i / n, m = 1 - k; return [m * m * a[0] + 2 * m * k * c[0] + k * k * b[0], m * m * a[1] + 2 * m * k * c[1] + k * k * b[1]] as V; });
const sag = (a: V, b: V, h: number): V[] => quad(a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + h]);
/** keep a strap point on/above the sand (in the pit) or the bank: it floats, never dives under */
const surf = (p: V): V => {
  const g = (p[0] > PIT.x0 && p[0] < PIT.x1 ? PIT.y : GROUND_Y) - 1.5;
  return p[1] > g ? [p[0] - (p[1] - g) * 0.6, g] : p;
};
const BELT = "#a8763f", BELT_OL = "#150d07", METAL = "#e6dcc2";
const Strap: React.FC<{ pts: V[] }> = ({ pts }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={pathOf(pts)} stroke={BELT_OL} strokeWidth={6} />
    <path d={pathOf(pts)} stroke={BELT} strokeWidth={3.4} />
  </g>
);
const Buckle: React.FC<{ p: V; ang: number }> = ({ p, ang }) => (
  <g transform={`translate(${P2(p)}) rotate(${((ang * 180) / Math.PI).toFixed(1)})`}>
    <rect x={-4.5} y={-5} width={9} height={10} rx={1.5} fill={METAL} stroke={BELT_OL} strokeWidth={1.3} />
    <rect x={-1.8} y={-2.4} width={3.6} height={4.8} fill={BELT_OL} />
  </g>
);
const angOf = (a: V, b: V) => Math.atan2(b[1] - a[1], b[0] - a[0]);
/** the belt held in a hand, folded double: a short U loop + the buckle end */
const heldBelt = (h: V, t: number, k = 1): React.ReactNode => {
  if (k <= 0.02) return null;
  const sw = Math.sin(t * 0.09) * 3, L = 40 * k;
  const bot: V = [h[0] - 4 + sw, h[1] + L], end: V = [h[0] + 5 + sw * 1.2, h[1] + L * 0.8];
  const pts = [...quad(h, bot, [h[0] - 9 + sw, h[1] + L * 0.6], 8), ...quad(bot, end, [h[0] + 4, h[1] + L * 1.05], 6)].map(surf);
  return <g><Strap pts={pts} /><Buckle p={surf(end)} ang={Math.PI / 2} /></g>;
};
/** the belt worn round the waist */
const wornBelt = (f: Fig, op = 1): React.ReactNode => {
  if (op <= 0.01) return null;
  const J = figJoints(f), d = f.flip ? -1 : 1;
  const l = Math.hypot(J.shoulder[0] - J.hip[0], J.shoulder[1] - J.hip[1]) || 1;
  const un: V = [(J.shoulder[0] - J.hip[0]) / l, (J.shoulder[1] - J.hip[1]) / l], fwd: V = [-d * un[1], d * un[0]];
  const w: V = [J.hip[0] + un[0] * 6, J.hip[1] + un[1] * 6];
  const a: V = [w[0] - fwd[0] * 5.5, w[1] - fwd[1] * 5.5], b: V = [w[0] + fwd[0] * 5.5, w[1] + fwd[1] * 5.5];
  return (
    <g opacity={op}>
      <path d={pathOf([a, b])} stroke={BELT_OL} strokeWidth={5.2} strokeLinecap="round" />
      <path d={pathOf([a, b])} stroke={BELT} strokeWidth={3} strokeLinecap="round" />
      <rect x={b[0] - 2} y={b[1] - 3} width={4} height={6} rx={1} fill={METAL} stroke={BELT_OL} strokeWidth={1} />
    </g>
  );
};
const BELT_L = 250;
const jAt = (t: number) => figJoints(mkFig(D, t));
/** the buckle: windup swing behind the hand, release at t0+THROW_REL, lands at `to` at t0+land */
const throwBuckle = (t: number, t0: number, to: V, land: number, from: V | null): V => {
  const w = t - t0;
  if (w < THROW_REL) {
    const h = jAt(t).handN, a = lerp(Math.PI * 0.55, Math.PI * 1.25, ease.inOut(w / THROW_REL)) + (w > 8 ? (w - 8) * 0.5 : 0);
    const sp: V = [h[0] + Math.cos(a) * 44, h[1] + Math.sin(a) * 44];
    return from ? lerp2(from, sp, ease.inOut(clamp(w / 6))) : sp;
  }
  const h0 = jAt(t0 + THROW_REL).handN, k = clamp((w - THROW_REL) / (land - THROW_REL));
  const p = lerp2(h0, to, ease.out(k));
  return [p[0], p[1] - 62 * Math.sin(Math.PI * k)];
};
const BeltB: React.FC<{ t: number }> = ({ t }) => {
  const f = mkFig(D, t), J = figJoints(f), hN = J.handN;
  const [t1, t1e] = B.throw1, [t2] = B.throw2;
  const MISS: V = [770, PIT.y - 1.5], HIT = 732;
  if (t < 205 || t >= 1040) return <>{wornBelt(f)}</>;
  if (t < 245) { // pulling it out of the loops: buckle in the hand, strap back to the waist
    const k = u(t, 205, 245), w: V = [J.hip[0] + 4, J.hip[1] - 6];
    return <g>{wornBelt(f, 1 - k)}<Strap pts={sag(w, hN, 6 + 10 * k)} /><Buckle p={hN} ang={angOf(w, hN)} /></g>;
  }
  if (t < t1) return <>{heldBelt(hN, t)}</>;
  if (t < HIT) {
    let bk: V, sagH = 8, landed = false;
    if (t < t1e) {
      bk = throwBuckle(t, t1, MISS, t1e - t1 - 3, null);
      if (t - t1 >= THROW_REL) sagH = -24 * Math.sin(Math.PI * clamp((t - t1 - THROW_REL) / (t1e - t1 - 3 - THROW_REL)));
      landed = t >= t1e - 3;
    } else if (t < t2) { // drag it back across the sand
      bk = [lerp(MISS[0], hN[0] + 46, ease.inOut(u(t, t1e, t2 - 1))), PIT.y - 1.5]; landed = true;
    } else {
      bk = throwBuckle(t, t2, [KNOT[0] - 2, KNOT[1] - 2], HIT - t2, [jAt(t2 - 1).handN[0] + 46, PIT.y - 1.5]);
      if (t - t2 >= THROW_REL) sagH = -24 * Math.sin(Math.PI * clamp((t - t2 - THROW_REL) / (HIT - t2 - THROW_REL)));
    }
    if (landed) { const mid = surf([lerp(hN[0], bk[0], 0.25), PIT.y]); return <g><Strap pts={[hN, mid, bk]} /><Buckle p={bk} ang={angOf(mid, bk)} /></g>; }
    const pts = sag(hN, bk, sagH);
    return <g><Strap pts={pts} /><Buckle p={bk} ang={angOf(pts[pts.length - 2], bk)} /></g>;
  }
  // wrapped round the root knuckle: 1.5 turns, the buckle hanging
  const wrapK = clamp((t - HIT) / 5), loops: V[] = [];
  for (let i = 0; i <= 18; i++) { const a = -Math.PI / 2 + 1.5 * wrapK * 2 * Math.PI * (i / 18); loops.push([KNOT[0] + Math.cos(a) * 7, KNOT[1] + 2 + Math.sin(a) * 5]); }
  const bkHang: V = [KNOT[0] + 5, KNOT[1] + 11];
  const wrap = <g><Strap pts={loops} />{wrapK > 0.5 && <Strap pts={[loops[loops.length - 1], bkHang]} />}<Buckle p={wrapK > 0.5 ? bkHang : loops[loops.length - 1]} ang={Math.PI / 2} /></g>;
  const unhook = B.standUp[0] + 6;
  if (t >= unhook) {
    const k = ease.inOut(u(t, unhook, unhook + 8));
    if (k >= 1) {
      if (t >= 994) return <g>{heldBelt(hN, t, 1 - ease.inOut(u(t, 996, 1036)))}{wornBelt(f, ease.inOut(u(t, 1010, 1040)))}</g>;
      return <>{heldBelt(hN, t)}</>;
    }
    const bkp = lerp2(KNOT, [hN[0] + 4, hN[1] + 34], k);
    return <g><Strap pts={sag(hN, bkp, 10)} /><Buckle p={bkp} ang={Math.PI / 2} /></g>;
  }
  // taut from the root to the front hand; slack between the hands; the tail behind the rear hand
  const hF = J.handF, nFront = Math.hypot(hN[0] - KNOT[0], hN[1] - KNOT[1]) <= Math.hypot(hF[0] - KNOT[0], hF[1] - KNOT[1]);
  const pulling = t >= B.pull[0] - 2 && t < B.rollOut[0] + 4;
  const front = pulling && !nFront ? hF : hN, rear = front === hN ? hF : hN;
  const used = Math.hypot(front[0] - KNOT[0], front[1] - KNOT[1]);
  let rest: React.ReactNode;
  if (pulling) {
    const mid = Math.hypot(front[0] - rear[0], front[1] - rear[1]), tail = clamp(BELT_L - used - mid, 14, 120);
    const tailEnd = surf([rear[0] - tail * 0.7, rear[1] + tail * 0.7]);
    rest = <g><Strap pts={sag(front, rear, 5)} /><Strap pts={sag(rear, tailEnd, 6).map(surf)} /></g>;
  } else {
    const tail = clamp(BELT_L - used, 14, 40);
    rest = <Strap pts={sag(front, [front[0] - 6, front[1] + tail], 4).map(surf)} />;
  }
  return <g><Strap pts={[KNOT, front]} />{wrap}{rest}</g>;
};
// --- OVERTHINKING's snapped branch piece: in his hand 495-702, then dropped; it floats on the sand
const PIECE_A: V = [BRANCH_BREAK.x, BRANCH_BREAK.y], PIECE_TIP: V = [640, 120];
const pieceShape = (grip: V, ang: number, tipBack: number, len: number): React.ReactNode => {
  const dv: V = [Math.cos(ang), Math.sin(ang)], nv: V = [-dv[1], dv[0]];
  const a: V = [grip[0] - dv[0] * tipBack, grip[1] - dv[1] * tipBack], b: V = [grip[0] + dv[0] * len, grip[1] + dv[1] * len];
  const wa = 1.4, wb = 3.2;
  const poly: V[] = [[a[0] + nv[0] * wa, a[1] + nv[1] * wa], [b[0] + nv[0] * wb, b[1] + nv[1] * wb], [b[0] - nv[0] * wb, b[1] - nv[1] * wb], [a[0] - nv[0] * wa, a[1] - nv[1] * wa]];
  const at = (k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  const twig = (k: number, l: number, side: number) => { const p = at(k); const q: V = [p[0] - dv[0] * l * 0.5 + nv[0] * l * side, p[1] - dv[1] * l * 0.5 + nv[1] * l * side]; return <path d={pathOf([p, q])} stroke="#3a2a20" strokeWidth={2} strokeLinecap="round" />; };
  return (
    <g>
      <path d={`${pathOf(poly)} Z`} fill="#3a2a20" stroke="#0d0907" strokeWidth={1.4} strokeLinejoin="round" />
      {twig(0.25, 12, 1)}{twig(0.55, 14, -1)}
      <circle cx={b[0]} cy={b[1]} r={3.4} fill="#d8b88c" />
    </g>
  );
};
const oJ = (t: number) => figJoints(mkFig(O, t));
const PieceB: React.FC<{ t: number }> = ({ t }) => {
  if (t < B.BRANCH_SNAP) return null;
  const j0 = oJ(B.BRANCH_SNAP), fa0 = angOf(j0.elbowN, j0.handN);
  const pieceAng0 = angOf(PIECE_TIP, PIECE_A), len = Math.hypot(PIECE_A[0] - j0.handN[0], PIECE_A[1] - j0.handN[1]);
  const tipBack = clamp(Math.hypot(PIECE_TIP[0] - j0.handN[0], PIECE_TIP[1] - j0.handN[1]), 4, 24);
  const inHand = (tt: number) => { const J = oJ(tt); return { g: J.handN, a: angOf(J.elbowN, J.handN) - fa0 + pieceAng0 }; };
  const DROP = B.otLeanBack[0] + 2;
  if (t < DROP) { const h = inHand(t); return <>{pieceShape(h.g, h.a, tipBack, len)}</>; }
  const h = inHand(DROP), k = ease.in(u(t, DROP, DROP + 12)), bob = t > DROP + 12 ? Math.sin(t * 0.06) * 0.8 : 0;
  const rest: V = [h.g[0] - 30, PIT.y - 3 + bob];
  return <>{pieceShape(lerp2(h.g, rest, k), lerp(h.a, Math.PI + 0.05, ease.inOut(u(t, DROP, DROP + 12))), tipBack, len)}</>;
};

export const HeldB: React.FC<{ who: Who; t: number }> = ({ who, t }) => {
  if (who === "discipline") return <BeltB t={t} />;
  if (who === "overthinking") return <PieceB t={t} />;
  return null;
};
