// WHO FALLS FIRST? v5  CAST-LEFT (agent CAST-LEFT): UNFOCUSED (front, at the edge), DISCIPLINE (middle), MOTIVATION (back).
// They face +x and pull toward -x. Every frame is a pure function of loopT(t) (1050..1079 replays the pre-roll t - 1080).
//   leftFigs(t)   three Actors (id "man")          leftGrips(t)  hands on the rope (world points = the actual fists)
//   leftSweat(t)  sweat drops                       LeftHeld      fist caps over the rope, the FIREFLY, DISCIPLINE's red scrapes
// Hands that hold the rope are solved onto the rope line AFTER the body is placed, so the grip points are where the rope goes.
// After the lip breaks (680) the left top ends at x 505 (broken face (505,1000)->(556,1077)): everything after that stays left of 505,
// and the hanging hands stay outside the rock (x >= 565).
import React from "react";
import { V, clamp, ease, hash, lerp, lerpV } from "../../kit/core";
import { AR, Drop, Fig, Gait, H, LEG, PoseX, SCALE, St, breath, fr, gait, mixSt, mixX, solveX, trem, figJoints } from "./rig";
import { BLOOD, FIREFLY, HOME_X, INK, LEFT_EDGE, LOOP_AT, ROPE_Y, SIT_ROCK, TOP_Y, WHITE, Who, lin, loopT, ropeShift } from "./tl";
import type { Actor, Grip } from "./cast";

const S0 = SCALE.man;
type KK = [number, number][];
const K = (k: KK, t: number) => lin(k, t);
const sm = (a: number, b: number, t: number) => ease.inOut(clamp((t - a) / (b - a)));
const bump = (a: number, b: number, c: number, d: number, t: number) => sm(a, b, t) * (1 - sm(c, d, t));
const D2R = Math.PI / 180;
const rotV = (p: V, deg: number): V => { const c = Math.cos(deg * D2R), s = Math.sin(deg * D2R); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
/** the rope's common wobble (all left hands share it, so the rope stays straight) */
const WOB = (tt: number) => 2.0 * Math.sin(tt * 0.29) + 1.3 * Math.sin(tt * 0.71 + 2);

// ================================================================== feet that plough forward / step back with the tug
// P = how far the rope has dragged the team forward (feet slide = plough), S = how far they won it back (feet STEP back).
const T0 = -40, NF = 1150;
const ACC = (() => {
  const P = new Float64Array(NF), S = new Float64Array(NF);
  for (let i = 1; i < NF; i++) { const d = ropeShift(T0 + i) - ropeShift(T0 + i - 1); P[i] = P[i - 1] + Math.max(0, d); S[i] = S[i - 1] + Math.max(0, -d); }
  return { P, S };
})();
const smp = (a: Float64Array, t: number) => { const u = clamp(t - T0, 0, NF - 1.001); const i = Math.floor(u); return lerp(a[i], a[i + 1], u - i); };
const stepRaw = (s: number, ph: number, L: number) => { const u = s / L + ph, k = Math.floor(u), f = u - k; return (k + ease.inOut(clamp((f - 0.5) / 0.5)) - ph) * L; };
const stepQ = (s: number, ph: number, L: number) => stepRaw(s, ph, L) - stepRaw(0, ph, L);
const stepM = (s: number, ph: number, L: number) => { const u = s / L + ph; return clamp((u - Math.floor(u) - 0.5) / 0.5); };
type FS = { x: number; fN: V; fF: V; dP: number }; // feet: [world x, lift (world px, up)]
const feetSys = (who: Who, tt: number, offN: number, offF: number, L = 24, phN = 0, phF = 0.5, base0 = 0): FS => {
  const P = smp(ACC.P, tt), Sv = smp(ACC.S, tt);
  const dS = smp(ACC.S, tt + 0.5) - smp(ACC.S, tt - 0.5), dP = smp(ACC.P, tt + 0.5) - smp(ACC.P, tt - 0.5);
  const base = HOME_X[who] + base0 + P, act = clamp(dS * 2.5);
  const lift = (ph: number) => Math.sin(Math.PI * stepM(Sv, ph, L)) * 11 * act;
  return { x: base - Sv, fN: [base + offN - stepQ(Sv, phN, L), lift(phN)], fF: [base + offF - stepQ(Sv, phF, L), lift(phF)], dP };
};
/** feet world -> root-local (facing +x unless flip) */
const setFeet = (p: PoseX, x: number, fN: V, fF: V, flip = false, s = S0): PoseX => {
  const d = flip ? -1 : 1;
  return { ...p, fN: [(fN[0] - x) / (d * s), -fN[1] / s], fF: [(fF[0] - x) / (d * s), -fF[1] / s] };
};

// ================================================================== poses (facing +x, local units)
/** tug-of-war stance: deep lean back, knees bent, arms reaching to the rope. e = effort (0 lazy .. 1 body almost horizontal) */
const pullPose = (tt: number, seed: number, e: number, yank = 0): PoseX => {
  const b = breath(tt, seed, 0.17);
  return {
    hip: [-16 - 26 * e - 24 * e * e - 14 * yank, -H + 28 + 24 * e + 60 * e * e + 10 * yank + b * 1.2],
    lean: -22 - 16 * e - 22 * e * e - 14 * yank + b * 1.4, head: 12 + 10 * e - 8 * yank,
    hN: [60, 50], hF: [40, 60], fN: [40, 0], fF: [-12, 0], elbow: 1,
  };
};
const standPose = (tt: number, seed: number, head = 4, lean = 2, bAmp = 1): PoseX => {
  const b = breath(tt, seed, 0.12);
  return { hip: [0, -H + 3 + b * 1.4 * bAmp], lean: lean + b * 0.8 * bAmp, head: head + Math.sin(tt * 0.05 + seed) * 2, hN: [8 + b * 1.5, AR - 7], hF: [-5 - b, AR - 7], fN: [14, 0], fF: [-14, 0], elbow: 1 };
};
const elbHint = (p: PoseX, n: V, f: V): PoseX => { const sh = solveX(p).sh; return { ...p, eN: [sh[0] + n[0], sh[1] + n[1]], eF: [sh[0] + f[0], sh[1] + f[1]] }; };
/** sitting slumped on the low rock: elbows on knees, forearms hanging, head down */
const sitPose = (tt: number, head = 44, lean = 16): PoseX => {
  // slumped: shoulders rounded, hands hanging over the knees, head down (upright enough to keep his head clear of DISCIPLINE's)
  const b = breath(tt, 4.2, 0.07);
  const p: PoseX = { hip: [0, -66 + b * 0.8], lean: lean + b * 1.2, head: head + b * 2, hN: [70, 100], hF: [62, 106], fN: [74, 0], fF: [88, 0], elbow: 1, kN: [96, -96], kF: [104, -92] };
  return elbHint(p, [30, 56], [24, 60]);
};
/** 4-limb kneel (up = 0 hands on the ground .. 1 upright, reaching forward) */
const kneelPose = (tt: number, up: number): PoseX => {
  const b = breath(tt, 9, 0.32);
  return { hip: [0, -82 - up * 18 + b * 2], lean: 60 - up * 20 + b * 2, head: 26 - up * 40, hN: [44 + up * 6, 132 - up * 52], hF: [30, 134 - up * 30], fN: [-10, -5], fF: [-20, -5], kN: [62, -6], kF: [50, -6], elbow: 1 };
};

/** 0-92: TALENT is winning, the whole left team strains (fades out as MOTIVATION's burst takes over) */
const startK = (tt: number) => (tt < 0 ? 1 : 1 - sm(88, 104, tt));
const startShake = (p: PoseX, tt: number, seed: number): PoseX => { const k = startK(tt); return k <= 0 ? p : { ...p, hip: [p.hip[0] + trem(tt * 1.5, 1.4 * k, seed), p.hip[1] + trem(tt * 2.1, 2 * k, seed + 1)], lean: p.lean + trem(tt, 1.6 * k, seed + 2) }; };

// ================================================================== a frame description -> Fig
type Hand = { r: number; p?: V; w?: number; hold?: boolean }; // r = weight on the rope line, p/w = explicit world target, hold = counts as a grip
type Fr = { st: St; y?: number; rot?: number; s?: number; op?: number; noGround?: boolean; hands: [Hand, Hand]; ry?: number; strain: number; elbow?: "down" | "up" };
const H0: Hand = { r: 0 }, HR: Hand = { r: 1 };

const finL = (fr: Fr, z: number): Fig => {
  const st = fr.st, s = fr.s ?? S0, d = st.flip ? -1 : 1, y = fr.y ?? TOP_Y;
  const p: PoseX = { ...st.pose };
  if (!fr.noGround && (fr.rot ?? 0) === 0 && y === TOP_Y) for (const k of ["fN", "fF"] as const) { const f = p[k]; if (st.x + d * s * f[0] <= LEFT_EDGE + 2 && f[1] > 0) p[k] = [f[0], 0]; }
  const LL = LEG - 1.5;
  for (const k of ["fN", "fF"] as const) {
    const f = p[k], dx = f[0] - p.hip[0], dy = f[1] - p.hip[1], dist = Math.hypot(dx, dy);
    if (dist <= LL) continue;
    if (st.lockHip || fr.noGround || Math.abs(dx) >= LL) p[k] = [p.hip[0] + (dx / dist) * LL, p.hip[1] + (dy / dist) * LL];
    else p.hip = [p.hip[0], Math.max(p.hip[1], f[1] - Math.sqrt(LL * LL - dx * dx))];
  }
  return { id: "man", x: st.x, y, s, pose: p, flip: st.flip, rot: fr.rot ?? 0, op: fr.op ?? 1, strain: clamp(fr.strain), vx: 0, z };
};
/** world point <-> figure-local */
const w2l = (f: Fig, w: V): V => { const d = f.flip ? -1 : 1; return rotV([(w[0] - f.x) / (d * f.s), (w[1] - f.y) / f.s], -f.rot); };
const l2w = (f: Fig, l: V): V => { const d = f.flip ? -1 : 1, q = rotV(l, f.rot); return [f.x + d * f.s * q[0], f.y + f.s * q[1]]; };
/** where hands holding the rope (height ry) sit: arms nearly straight, near hand further along the rope */
const ropePts = (f: Fig, ry: number): [V, V] => {
  const sh = l2w(f, solveX(f.pose).sh), d = f.flip ? -1 : 1, r = 0.95 * AR * f.s;
  const dy = ry - sh[1], dx = Math.sqrt(Math.max(0, r * r - dy * dy));
  return [[sh[0] + d * dx, ry], [sh[0] + d * Math.max(8, dx - 24), ry]];
};
type Built = { f: Fig; grips: V[] };
const build = (fr: Fr, z: number): Built => {
  const f = finL(fr, z);
  const rp = ropePts(f, fr.ry ?? ROPE_Y);
  const sh = solveX(f.pose).sh;
  const out = { ...f.pose };
  const hk = ["hN", "hF"] as const, ek = ["eN", "eF"] as const;
  const holdIdx: number[] = [];
  fr.hands.forEach((h, i) => {
    let tgt: V = out[hk[i]];
    const wr = clamp(h.r), wp = clamp(h.w ?? 0);
    if (wr > 0) { const q = w2l(f, rp[i]); tgt = lerpV(tgt, [q[0] - sh[0], q[1] - sh[1]], wr); }
    if (h.p && wp > 0) { const q = w2l(f, h.p); tgt = lerpV(tgt, [q[0] - sh[0], q[1] - sh[1]], wp); }
    if (wr > 0 || wp > 0) {
      out[hk[i]] = tgt;
      const m: V = [sh[0] + tgt[0] / 2, sh[1] + tgt[1] / 2], len = Math.hypot(tgt[0], tgt[1]) || 1;
      // elbows: below the arm line when pulling, out in front of it with the arms overhead
      let nrm: V = [-tgt[1] / len, tgt[0] / len];
      if (fr.elbow === "up") { if (nrm[0] < 0) nrm = [-nrm[0], -nrm[1]]; } else if (nrm[1] < 0) nrm = [-nrm[0], -nrm[1]];
      out[ek[i]] = [m[0] + nrm[0] * 30, m[1] + nrm[1] * 30];
    }
    if (h.hold === undefined ? wr > 0.5 : h.hold && (wr > 0.5 || wp > 0.5)) holdIdx.push(i);
  });
  const g: Fig = { ...f, pose: out };
  const J = figJoints(g);
  return { f: g, grips: holdIdx.map((i) => (i === 0 ? J.handN : J.handF)) };
};
const mixFr = (a: Fr, b: Fr, k: number): Fr => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const mh = (x: Hand, y: Hand): Hand => ({ r: lerp(x.r, y.r, k), w: lerp(x.w ?? 0, y.w ?? 0, k), p: x.p && y.p ? lerpV(x.p, y.p, k) : x.p ?? y.p, hold: k < 0.5 ? x.hold : y.hold });
  return { st: mixSt(a.st, b.st, k, a.s ?? S0), hands: [mh(a.hands[0], b.hands[0]), mh(a.hands[1], b.hands[1])], ry: lerp(a.ry ?? ROPE_Y, b.ry ?? ROPE_Y, k), strain: lerp(a.strain, b.strain, k),
    y: a.y === undefined && b.y === undefined ? undefined : lerp(a.y ?? TOP_Y, b.y ?? TOP_Y, k), rot: lerp(a.rot ?? 0, b.rot ?? 0, k), s: lerp(a.s ?? S0, b.s ?? S0, k), op: lerp(a.op ?? 1, b.op ?? 1, k),
    noGround: a.noGround || b.noGround, elbow: k < 0.5 ? a.elbow : b.elbow };
};
/** place a figure so that its shoulder lands on world point sw, rotated rot about the root */
const rootFromShoulder = (p: PoseX, flip: boolean, sw: V, rot: number, s = S0): V => {
  const d = flip ? -1 : 1, q = rotV(solveX(p).sh, rot);
  return [sw[0] - d * s * q[0], sw[1] - s * q[1]];
};
const fixFeetW = (p: PoseX, root: V, flip: boolean, rot: number, fN: V, fF: V, s = S0): PoseX => {
  const d = flip ? -1 : 1, loc = (w: V): V => rotV([(w[0] - root[0]) / (d * s), (w[1] - root[1]) / s], -rot);
  return { ...p, fN: loc(fN), fF: loc(fF) };
};
/** turn the head toward a world point (weight w): the head nods down / tips up with the gaze */
const aimHead = (fr: Fr, at: V, w: number): Fr => {
  if (w <= 0) return fr;
  const J = figJoints(finL(fr, 0)), d = fr.st.flip ? -1 : 1;
  const g = Math.atan2(at[1] - J.neck[1], Math.max(12, (at[0] - J.neck[0]) * d)) / D2R; // + = below the neck
  const head = clamp(6 + 0.8 * g - fr.st.pose.lean - (fr.rot ?? 0), -55, 65);
  return { ...fr, st: { ...fr.st, pose: { ...fr.st.pose, head: lerp(fr.st.pose.head, head, w) } } };
};

// ================================================================== the FIREFLY (UNFOCUSED's beat): path, blink
const hover = (tt: number): V => [702 + 26 * Math.sin(tt * 0.031) + 10 * Math.sin(tt * 0.083), 772 + 18 * Math.sin(tt * 0.047 + 1) + 7 * Math.sin(tt * 0.11)];
export const fireflyAt = (t: number): { p: V; op: number; glow: number } => {
  const tt = loopT(t);
  if (tt < 370 || tt >= LOOP_AT) return { p: [660, 600], op: 0, glow: 0 };
  const bx = K([[372, 664], [394, 486], [446, 494], [452, 508], [458, 514], [472, 604], [490, 684]], tt);
  const by = K([[372, 600], [394, 716], [446, 712], [452, 722], [458, 714], [472, 692], [490, 712]], tt);
  const wa = K([[372, 0.4], [394, 1], [440, 1], [450, 0.2], [460, 0.3], [480, 0.6]], tt), u = tt - 380;
  let p: V = [bx + wa * (20 * Math.sin(u * 0.09) + 6 * Math.sin(u * 0.27)), by + wa * (13 * Math.sin(u * 0.13 + 0.7) + 5 * Math.sin(u * 0.33))];
  p = lerpV(p, hover(tt), sm(488, 526, tt));
  const blink = 0.62 + 0.38 * Math.sin(tt * 0.21) * Math.sin(tt * 0.067 + 1.3);
  return { p, op: sm(370, 382, tt), glow: blink };
};

// ================================================================== UNFOCUSED
const unfGen = (tt: number) => feetSys("unfocused", tt, 50, -10, 26, 0, 0.5);
const unfPull = (tt: number, e: number): Fr => {
  const g = unfGen(tt), st = startK(tt);
  const p = setFeet(startShake(pullPose(tt, 1.3, e + 0.25 * st), tt, 11), g.x, g.fN, g.fF);
  return { st: { x: g.x, pose: p, flip: false }, hands: [HR, HR], ry: ROPE_Y + WOB(tt), strain: 0.6 * st };
};
const UNF_END = 534, UNF_EDGE = 548;
const UNF = (tt: number): Fr => {
  const ff = fireflyAt(tt).p;
  if (tt < 380) return unfPull(tt, 0.3);
  if (tt < 445) {
    // ---- the firefly arrives at eye level: he half-pulls, follows it with his head; one hand off to point at it (400)
    const b = unfPull(tt, lerp(0.3, 0.1, sm(380, 400, tt)));
    const pt = sm(400, 408, tt);
    b.hands = [{ r: 1 - sm(397, 403, tt), p: ff, w: pt * 0.92 }, HR];
    return aimHead(b, ff, sm(380, 390, tt));
  }
  // ---- both hands off (445): he straightens up and cups it; it slips out over the chasm; he follows, hands out, steps off at 480
  const g4 = unfGen(445);
  const standAt = (t2: number): Fr => ({ st: { x: g4.x, pose: setFeet(standPose(t2, 1.3, 0, 8), g4.x, [g4.fN[0], 0], [g4.fF[0], 0]), flip: false }, hands: [H0, H0], strain: 0 });
  const WG: Gait = { L: 60, duty: 0.62, lift: 16, bob: 2.5, lean: 10, head: -10, arm: 0, bend: 0 };
  const walk = (t2: number): Fr => {
    const xx = lerp(g4.x, UNF_END, ease.inOut(clamp((t2 - 460) / 19)));
    return { st: { x: xx, pose: gait(0.15 + Math.abs(xx - g4.x) / (S0 * WG.L / WG.duty), WG), flip: false }, hands: [H0, H0], strain: 0 };
  };
  const cup = (fr0: Fr, t2: number): Fr => {
    const w = sm(445, 454, t2);
    return { ...fr0, hands: [{ r: 0, p: [ff[0] + 3, ff[1] + 7], w: Math.max(w, t2 < 450 ? 0.92 * (1 - sm(445, 450, t2)) : 0) }, { r: 1 - sm(442, 448, t2), p: [ff[0] - 5, ff[1] + 9], w }] };
  };
  let cur: Fr;
  if (tt < 460) {
    const pull = unfPull(tt, 0.1);
    cur = cup(mixFr(pull, standAt(tt), sm(445, 457, tt)), tt);
    return aimHead(cur, ff, 1);
  }
  if (tt < 479) return aimHead(cup(mixFr(standAt(tt), walk(tt), sm(460, 465, tt)), tt), ff, 1);
  // ---- the step off: the front foot finds nothing, he pitches over (479-490), then a ballistic tumble into the dark
  const w0 = aimHead(cup(walk(479), 479), fireflyAt(479).p, 1);
  const step: PoseX = { ...w0.st.pose, fN: [46, 34], fF: [-8, 0] };
  if (tt < 490) {
    const k = sm(479, 490, tt);
    const pose = mixX(w0.st.pose, step, sm(479, 484, tt));
    return { ...aimHead({ st: { x: lerp(UNF_END, UNF_EDGE, k), pose, flip: false, lockHip: true }, rot: 40 * ease.in(clamp((tt - 479) / 11)), hands: cup(w0, 479).hands, strain: 0, noGround: true }, ff, 0.6) };
  }
  const dt = tt - 490;
  const fallP: PoseX = { hip: [0, -H + 26], lean: -6, head: -16, hN: [40, -116], hF: [-22, -110], fN: [46, -40], fF: [-34, -12], elbow: -1 };
  const pose = mixX(step, fallP, sm(490, 502, tt));
  const rot = 40 + dt * 6 + dt * dt * 0.05;
  const hip0 = (() => { const q = rotV(step.hip, 40); return [UNF_EDGE + S0 * q[0], TOP_Y + S0 * q[1]] as V; })();
  const hw: V = [hip0[0] + 1.6 * dt, hip0[1] + 2.4 * dt + 0.92 * dt * dt];
  const s = S0 * (1 - 0.3 * sm(490, 540, tt));
  const q = rotV(pose.hip, rot);
  const reach = 1 - sm(490, 500, tt);
  return { st: { x: hw[0] - s * q[0], pose, flip: false, lockHip: true }, y: hw[1] - s * q[1], rot, s, op: 1 - sm(2200, 2420, hw[1]),
    hands: [{ r: 0, p: ff, w: reach }, { r: 0, p: ff, w: reach }], strain: 0, noGround: true };
};

// ================================================================== DISCIPLINE
const dscGen = (tt: number) => feetSys("discipline", tt, 24, -10, 24, 0.5, 0, 24);
const dscPull = (tt: number, e: number, head = 0): Fr => {
  const g = dscGen(tt), st = startK(tt);
  const p = setFeet(startShake(pullPose(tt, 2.1, e + 0.2 * st), tt, 12), g.x, g.fN, g.fF);
  return { st: { x: g.x, pose: { ...p, head: p.head + head }, flip: false }, hands: [HR, HR], ry: ROPE_Y + WOB(tt), strain: 0.25 + 0.3 * e + 0.3 * st };
};
/** the heel groove cue (= world.tsx discHeelFront v4): rear heel 330 -> 520 while dragged 525-680 */
const maxShift = (a: number, b: number) => { let m = -1e9; for (let s = a; s <= b; s += 2) m = Math.max(m, ropeShift(s)); return Math.max(m, ropeShift(b)); };
const heelCue = (tt: number) => (tt < 525 ? 330 : 330 + 190 * clamp((maxShift(525, Math.min(tt, 680)) - 30) / 63)); // = world.tsx discHeelFront v5 (s1 93)
/** the rope segment he hangs on / climbs, below the broken edge: x at height y (always outside the rock, x >= 565) */
const hangX = (y: number) => 565 + Math.max(0, y - TOP_Y) * 0.38;
const SOLO = 480;
const dscSolo = (tt: number): Fr => {
  const e = lerp(0.45, 1, sm(SOLO, 560, tt));
  // heaves: anticipation (lean in), then a hard re-yank, every ~35 f during the close-up
  const heave = [572, 606, 640].reduce((a, h) => a + bump(h, h + 5, h + 9, h + 20, tt) - 0.6 * bump(h - 8, h - 3, h - 2, h + 2, tt), 0);
  const p0 = pullPose(tt, 2.1, e, heave);
  const shake = 0.35 + 0.65 * sm(520, 570, tt);
  const p: PoseX = { ...p0, hip: [p0.hip[0] + trem(tt * 1.4, 1.8 * shake, 5), p0.hip[1] + trem(tt * 2.1, 3 * shake, 6)], lean: p0.lean + trem(tt, 2.2 * shake, 7),
    head: p0.head + 20 * bump(452, 460, 476, 484, tt) + 28 * bump(484, 490, 502, 512, tt) - 4 * heave };
  const R = heelCue(tt), g3 = dscGen(SOLO);
  const k = sm(SOLO, SOLO + 16, tt), k2 = sm(SOLO + 6, SOLO + 22, tt);
  const fF: V = [lerp(g3.fF[0], R, k), Math.abs(g3.fF[0] - R) > 4 ? Math.sin(Math.PI * k) * 14 : 0];
  const fN: V = [lerp(g3.fN[0], R + 34, k2), Math.abs(g3.fN[0] - R - 34) > 4 ? Math.sin(Math.PI * k2) * 14 : 0];
  const M = Math.max(ropeShift(Math.min(tt, SOLO)), maxShift(SOLO, tt));
  const x = R + 10 + 0.6 * (ropeShift(tt) - M) + (1 - k) * (g3.x - 340);
  return { st: { x, pose: setFeet(p, x, fN, fF), flip: false }, hands: [HR, HR], ry: ROPE_Y + WOB(tt), strain: e };
};
/** hanging / climbing (692-862): the hand targets and the shoulder. The struggle (826-858) slips him down and lets him heave back up. */
const climbState = (tt: number) => {
  const t2 = Math.min(tt, 862);
  const slip = 14 * sm(826, 834, t2) - 14 * sm(836, 846, t2) + 7 * sm(848, 856, t2) - 8 * sm(858, 866, t2);
  const low = (ropeShift(Math.min(t2, 858)) - 96) * 0.8 - 5 * bump(809, 811, 812, 820, t2) + slip;
  const p1 = sm(724, 732, tt), p2 = sm(748, 756, tt), p3 = sm(772, 780, tt);
  const mF1 = sm(731, 743, tt), mN2 = sm(755, 767, tt), mF3 = sm(779, 791, tt);
  const yN = lerp(1046, 1022, mN2) + low, yF = lerp(lerp(1062, 1034, mF1), 1010, mF3) + low;
  const off = (m: number) => Math.sin(Math.PI * m) * 12; // the moving hand comes off the rope
  const tr = 0.6 + 0.8 * sm(724, 800, tt) + 0.7 * sm(816, 826, tt);
  const hN: V = [hangX(yN) + off(mN2) + trem(tt * 2.3, 1.2 * tr, 31), yN - off(mN2) * 0.6], hF: V = [hangX(yF) + off(mF1) + off(mF3) + trem(tt * 2.1, 1.2 * tr, 32), yF - (off(mF1) + off(mF3)) * 0.6];
  const pulls = p1 + p2 + p3, bumps = bump(724, 732, 732, 743, tt) + bump(748, 756, 756, 767, tt) + bump(772, 780, 780, 791, tt);
  const heaveUp = 16 * bump(836, 842, 846, 852, tt) + 12 * bump(858, 864, 870, 880, tt); // arms bend: he pulls himself up with them
  const sw: V = [597 + trem(tt * 1.1, 2.2 * tr, 33), 1162 + low - 12 * pulls - 20 * bumps - heaveUp + trem(tt * 1.6, 2 * tr, 34)];
  const holdN = !(mN2 > 0.02 && mN2 < 0.98), holdF = !((mF1 > 0.02 && mF1 < 0.98) || (mF3 > 0.02 && mF3 < 0.98));
  return { hN, hF, sw, holdN, holdF, low };
};
const KNEEL_X = 486, DSC_END_X = 466, DSC_FIN_X = 488, MOT_END_X = 334, MOT_FIN_X = 380;
/** where the two hands clasp when MOTIVATION pulls DISCIPLINE up */
const claspPt = (tt: number): V => [K([[896, 372], [902, 374], [914, 382]], tt), K([[896, 862], [902, 856], [914, 826]], tt)];
const DSC = (tt: number): Fr => {
  if (tt < SOLO) return dscPull(tt, 0.45, 18 * bump(452, 460, 476, 484, tt));
  if (tt < 680) return dscSolo(tt);
  const climbPose = (flip: boolean): PoseX => ({ hip: [0, -H + 10], lean: flip ? 8 : 2, head: -22, hN: [10, -AR + 6], hF: [-6, -AR + 6], fN: [4, 0], fF: [-6, -2], elbow: 1 });
  if (tt < 692) {
    // ---- the lip breaks (680): front foot drops, he is yanked over the edge and swings down, both hands on the rope
    const a = dscSolo(680);
    const fa = finL(a, 0);
    const rp = ropePts(fa, ROPE_Y + WOB(680));
    const shA = l2w(fa, solveX(fa.pose).sh);
    const c = climbState(692), shB = c.sw;
    const k = clamp((tt - 680) / 12), kx = ease.out(clamp((tt - 681) / 9)), ky = ease.in(clamp((tt - 681.5) / 10.5));
    const drop = sm(680, 684, tt);
    const pA: PoseX = { ...a.st.pose, fN: [a.st.pose.fN[0] + 10 * drop, a.st.pose.fN[1] + 60 * drop] };
    const pose = mixX(pA, climbPose(false), ease.inOut(clamp((tt - 681) / 11)));
    const sw: V = [lerp(shA[0], shB[0], kx), lerp(shA[1], shB[1], ky)];
    const rot = 12 * Math.sin(Math.PI * k);
    const root = rootFromShoulder(pose, false, sw, rot);
    const hN: V = [lerp(rp[0][0], c.hN[0], kx), lerp(rp[0][1], c.hN[1], ky)], hF: V = [lerp(rp[1][0], c.hF[0], kx), lerp(rp[1][1], c.hF[1], ky)];
    return { st: { x: root[0], pose, flip: false, lockHip: true }, y: root[1], rot, hands: [{ r: 0, p: hN, w: 1, hold: true }, { r: 0, p: hF, w: 1, hold: true }], strain: 1, noGround: true, elbow: "up" };
  }
  if (tt < 862) {
    // ---- hanging over the spikes, legs kicking, then still; turns to the wall (714) and climbs hand over hand.
    //      The struggle: he slips (826-834), feet off the wall, legs swinging; braces both feet and heaves with MOTIVATION (836-846, 858+)
    const c = climbState(tt), flip = tt >= 714;
    const dt = tt - 692, rot = flip ? 0 : -15 * Math.sin(dt * 0.19) * Math.exp(-dt / 13);
    let pose = climbPose(flip);
    if (!flip) {
      const amp = 1 - sm(700, 711, tt), w = dt * 0.62;
      pose = { ...pose, head: lerp(-22, 0, sm(706, 713, tt)), lean: lerp(2, 0, sm(706, 713, tt)), fN: [4 + 30 * Math.sin(w) * amp, -4 + 22 * Math.max(0, Math.cos(w)) * amp - 10 * amp], fF: [-6 - 26 * Math.sin(w) * amp, -2 + 22 * Math.max(0, -Math.cos(w)) * amp - 10 * amp] };
      pose = { ...pose, fN: lerpV(pose.fN, [2, 0], sm(708, 713, tt)), fF: lerpV(pose.fF, [-2, 0], sm(708, 713, tt)) };
    }
    const root = rootFromShoulder(pose, flip, c.sw, rot);
    if (flip) {
      // feet walk up the wall: braced against the rock face, knees toward it (off the wall and swinging while he slips)
      const off = bump(825, 828, 833, 838, tt), brace = bump(835, 839, 850, 858, tt) + bump(857, 860, 870, 880, tt);
      const kk = sm(714, 724, tt) * (1 - off), sw2 = 26 * Math.sin((tt - 826) * 0.55) * off;
      const hi = lerp(214, 186, clamp(brace)), hi2 = lerp(262, 226, clamp(brace));
      const fNw: V = [lerp(c.sw[0] + 10 + sw2, 562, kk), c.sw[1] + lerp(300, hi, kk) + 10 * Math.sin(tt * 0.25) * (1 - clamp(brace))], fFw: V = [lerp(c.sw[0] - 6 - sw2, 559, kk), c.sw[1] + lerp(300, hi2, kk)];
      pose = fixFeetW(pose, root, flip, rot, fNw, fFw);
      pose = { ...pose, kN: [40, pose.hip[1] + 40], kF: [40, pose.hip[1] + 60], head: lerp(0, -26, sm(714, 722, tt)) + 6 * Math.sin(tt * 0.11) * (1 - off) + 20 * off };
    }
    return { st: { x: root[0], pose, flip, lockHip: true }, y: root[1], rot, hands: [{ r: 0, p: c.hN, w: 1, hold: c.holdN }, { r: 0, p: c.hF, w: 1, hold: c.holdF }], strain: 1, noGround: true, elbow: "up" };
  }
  if (tt < 896) {
    // ---- hauled up by MOTIVATION: hands up the rope to the broken edge, chest over it, flat on the rock (faces -x)
    const c = climbState(861.99);
    const hy = (y0: number) => K([[862, y0], [874, 992]], tt);
    const along = sm(874, 888, tt);
    const hN: V = tt < 874 ? [hangX(hy(c.hN[1])), hy(c.hN[1])] : [lerp(hangX(992), 452, along), lerp(992, 994, along)];
    const hF: V = tt < 874 ? [hangX(hy(c.hF[1])) + 4, hy(c.hF[1]) + 6] : [lerp(hangX(992) + 4, 466, along), lerp(998, 996, along)];
    const rot = 84 * sm(872, 888, tt);
    const sw: V = [K([[862, c.sw[0]], [874, 586], [880, 542], [888, 492], [896, 486]], tt), K([[862, c.sw[1]], [874, 1080], [880, 1008], [888, 984], [896, 982]], tt)];
    let pose: PoseX = { hip: [0, -H + 10], lean: 8 + 10 * sm(874, 888, tt), head: lerp(-26, 10, sm(872, 886, tt)), hN: [10, -AR + 6], hF: [-6, -AR + 6], fN: [4, 0], fF: [-6, -2], elbow: 1 };
    const root = rootFromShoulder(pose, true, sw, rot);
    const legs = sm(874, 890, tt);
    pose = { ...pose, fN: lerpV([20, -40], [-10, -6], legs), fF: lerpV([18, -10], [-20, -2], legs) };
    const rel = sm(888, 894, tt);
    return { st: { x: root[0], pose, flip: true, lockHip: true }, y: root[1], rot, hands: [{ r: 0, p: lerpV(hN, [hN[0] + 6, 996], rel), w: 1, hold: tt < 890 }, { r: 0, p: lerpV(hF, [hF[0] + 6, 997], rel), w: 1, hold: tt < 890 }],
      strain: 0.9, noGround: true, elbow: "up" };
  }
  // ---- kneeling up, reaching; MOTIVATION grabs his hand and pulls him to his feet (902-914); he turns to face the far pillar (922-934)
  const prone = DSC(895.99);
  const kneel = (t2: number): Fr => ({ st: { x: KNEEL_X, pose: kneelPose(t2, sm(894, 902, t2)), flip: true }, hands: [H0, H0], strain: 0.8 });
  const standF = (t2: number): Fr => ({ st: { x: DSC_END_X, pose: standPose(t2, 2.1, 22, 11, 3), flip: true }, hands: [H0, H0], strain: 0.6 * (1 - sm(936, 976, t2)) });
  const standR = (t2: number): Fr => ({ st: { x: DSC_FIN_X, pose: standPose(t2, 2.1, 18, 10, 3), flip: false }, hands: [H0, H0], strain: 0.6 * (1 - sm(936, 976, t2)) });
  let cur: Fr;
  if (tt < 902) cur = mixFr({ ...prone, hands: [H0, H0] }, kneel(tt), sm(896, 902, tt));
  else if (tt < 922) cur = mixFr(kneel(tt), standF(tt), sm(902, 914, tt));
  else cur = mixFr(standF(tt), standR(tt), sm(922, 934, tt));
  return { ...cur, hands: [{ r: 0, p: claspPt(tt), w: bump(896, 901, 914, 922, tt), hold: false }, H0] };
};

// ================================================================== MOTIVATION
const motGen = (tt: number) => feetSys("motivation", tt, 44, -10, 22, 0, 0.5);
const SIT_X = SIT_ROCK.x - 18; // the back part of the rock: keeps his head clear of DISCIPLINE's when he is dragged past
const motPull = (tt: number): Fr => {
  const g = motGen(tt);
  // the burst (100-175): rhythmic yanks, hopping back into each one; slowing 150-185
  const env = sm(100, 106, tt) * (1 - sm(150, 172, tt));
  const u = fr((tt - 103) / 16);
  const reach = u < 0.3 ? Math.sin(Math.PI * u / 0.3) : 0, jump = u >= 0.3 && u < 0.62 ? Math.sin(Math.PI * (u - 0.3) / 0.32) : 0;
  const bore = sm(150, 182, tt), st = startK(tt);
  const e = (lerp(0.3, 0.62, env) + 0.25 * st) * (1 - bore) + 0.05 * bore;
  const p0 = startShake(pullPose(tt, 3.3, e, env * (jump * 1.1 - reach * 0.7)), tt, 13);
  const p: PoseX = { ...setFeet(p0, g.x, g.fN, g.fF), head: p0.head - 10 * env * jump + 24 * bore, lean: p0.lean + 14 * bore };
  return { st: { x: g.x, pose: p, flip: false }, y: TOP_Y - 13 * env * jump, hands: [{ r: 1 - sm(182, 188, tt) }, { r: 1 - sm(181, 187, tt) }], ry: ROPE_Y + WOB(tt), strain: 0.25 + 0.4 * env + 0.35 * st };
};
const STX = 360, STOMP_X = 405, REAR_X = 325; // the stomp lands on the slid tail (front foot ~x 405)
/** the struggle after the grab: dragged forward (heels plough) when the right heaves, steps back when they heave back */
const motStruggle = (tt: number) => {
  const t2 = Math.min(tt, 862), k = 1.4;
  const P = k * (smp(ACC.P, t2) - smp(ACC.P, 816)), Sv = k * (smp(ACC.S, t2) - smp(ACC.S, 816));
  const dS = k * (smp(ACC.S, t2 + 0.5) - smp(ACC.S, t2 - 0.5)), act = clamp(dS * 2);
  const lift = (ph: number) => Math.sin(Math.PI * stepM(Sv, ph, 20)) * 12 * act;
  return { x: STX + P - Sv, fN: [STOMP_X + P - stepQ(Sv, 0, 20), lift(0)] as V, fF: [REAR_X + P - stepQ(Sv, 0.5, 20), lift(0.5)] as V };
};
const MOT = (tt: number, dsc: Fig): Fr => {
  if (tt < 186) return motPull(tt);
  const g2 = motGen(186), X0 = g2.x, fN0 = g2.fN[0], fF0 = g2.fF[0];
  const slump = (t2: number): Fr => {
    const p = standPose(t2, 3.3, 30, 12, 1);
    const sh = bump(190, 195, 198, 206, t2); // the shrug / sigh
    return { st: { x: X0, pose: setFeet({ ...p, hN: lerpV(p.hN, [34, 30], sh), hF: lerpV(p.hF, [-30, 40], sh), hip: [0, p.hip[1] - 4 * sh], head: p.head - 8 * sh }, X0, [fN0, 0], [fF0, 0]), flip: false }, hands: [H0, H0], strain: 0 };
  };
  if (tt < 200) return mixFr(motPull(tt), slump(tt), sm(186, 194, tt));
  const WX = SIT_X + 22;
  const walkSt = (t2: number): St => {
    const u = clamp((t2 - 208) / 18), xx = lerp(X0, WX, ease.inOut(u));
    const gp = gait(0.25 + Math.abs(xx - X0) / (S0 * 52 / 0.66), { L: 52, duty: 0.66, lift: 9, bob: 2.5, lean: 10, head: 30, arm: 6, bend: 10, drop: 6 });
    return { x: xx, pose: gp, flip: true };
  };
  const turnedSt: St = { x: X0, pose: standPose(tt, 3.3, 30, 10), flip: true };
  if (tt < 208) return mixFr(slump(tt), { st: turnedSt, hands: [H0, H0], strain: 0 }, sm(200, 208, tt));
  const sit = (t2: number, head = 44, lean = 16): Fr => ({ st: { x: SIT_X, pose: sitPose(t2, head, lean), flip: false }, y: TOP_Y, hands: [H0, H0], strain: 0 });
  if (tt < 226) return mixFr({ st: turnedSt, hands: [H0, H0], strain: 0 }, { st: walkSt(tt), hands: [H0, H0], strain: 0 }, sm(208, 212, tt));
  const sitAt = (t2: number): Fr => {
    // bored; a sigh; the jolt when DISCIPLINE goes over; the rope tail at his feet; looking into the chasm; the half-rise
    const head = 44 + 6 * Math.sin(t2 * 0.045) - 30 * bump(682, 688, 694, 720, t2) + 18 * bump(740, 748, 764, 770, t2) - 32 * sm(770, 782, t2);
    const lean = 16 - 6 * bump(300, 312, 318, 332, t2) - 12 * bump(682, 686, 694, 718, t2) + 4 * bump(740, 748, 764, 770, t2) - 6 * sm(770, 782, t2) + 6 * bump(786, 790, 792, 796, t2);
    const s = sit(t2, head, lean);
    s.st.pose = { ...s.st.pose, hip: [s.st.pose.hip[0] + 4 * sm(770, 782, t2), s.st.pose.hip[1] - 8 * bump(786, 790, 792, 796, t2)] };
    return s;
  };
  if (tt < 795) return tt < 236 ? mixFr({ st: walkSt(tt), hands: [H0, H0], strain: 0 }, sitAt(tt), sm(226, 236, tt)) : sitAt(tt);
  // ---- the decision: up, sprint, STOMP on the rope (810), grab it (814)
  const pre: PoseX = { hip: [-6, -H + 22], lean: 18, head: 34, hN: [40, 60], hF: [-30, 70], fN: [52, -70], fF: [(REAR_X - STX) / S0, 0], elbow: 1 };
  const stompDownP: PoseX = { ...pre, hip: [-6, -H + 30], lean: 24, head: 40, fN: [(STOMP_X - STX) / S0, 0], fF: [(REAR_X - STX) / S0, 0] };
  if (tt < 810) {
    const x0 = SIT_X + 20;
    const xx = lerp(x0, STX, ease.inOut(clamp((tt - 795) / 12)));
    const gp = gait(0.1 + (xx - x0) / (S0 * 74 / 0.34), { L: 74, duty: 0.34, lift: 50, bob: 7, run: true, lean: 22, head: -4, arm: 50, bend: 90, drop: 14 });
    const run: Fr = { st: { x: xx, pose: gp, flip: false }, hands: [H0, H0], strain: 0.4 };
    if (tt < 800) return mixFr(sitAt(tt), run, sm(795, 800, tt));
    if (tt < 808) return mixFr(run, { st: { x: STX, pose: pre, flip: false }, hands: [H0, H0], strain: 0.6 }, sm(803.5, 807.5, tt));
    return { st: { x: STX, pose: mixX(pre, stompDownP, ease.in(clamp((tt - 808) / 2))), flip: false }, hands: [H0, H0], strain: 0.7 };
  }
  const down: PoseX = { hip: [-4, -H + 70], lean: 56, head: 40, hN: [50, 120], hF: [40, 124], fN: [(STOMP_X - STX) / S0, 0], fF: [(REAR_X - STX) / S0, 0], elbow: 1 };
  const G1: V = [STOMP_X - 8, 990], G2: V = [STOMP_X - 23, 992];
  if (tt < 816) {
    const pose = mixX(stompDownP, down, sm(810.5, 814, tt));
    const g = sm(811, 814, tt), hold = tt >= 814;
    return { st: { x: STX, pose, flip: false }, hands: [{ r: 0, p: G1, w: g, hold }, { r: 0, p: G2, w: g, hold }], strain: 0.8 };
  }
  if (tt < 862) {
    // ---- THE STRUGGLE: near horizontal, trembling; dragged toward the edge (818-832, 848-856), heaves back (836-846), the final heave (858+)
    const m = motStruggle(tt);
    const ry = K([[816, 990], [826, 930]], tt);
    const heave = bump(833, 837, 844, 850, tt) + bump(855, 859, 866, 874, tt) - 0.5 * bump(829, 832, 833, 836, tt) - 0.5 * bump(851, 854, 855, 858, tt);
    const drag = bump(818, 822, 830, 834, tt) + bump(848, 850, 854, 857, tt); // pulled forward: hips rise, body comes up a little
    const p0 = pullPose(tt, 3.3, 1 - 0.25 * drag, heave);
    const sh = 0.7 + 0.6 * drag;
    const p1 = setFeet({ ...p0, hip: [p0.hip[0] + trem(tt * 1.5, 2 * sh, 41), p0.hip[1] + trem(tt * 2.2, 3.2 * sh, 42)], lean: p0.lean + trem(tt, 2.4 * sh, 43), head: p0.head + 10 * drag - 6 * heave }, m.x, m.fN, m.fF);
    const pose = mixX({ ...down, fN: p1.fN, fF: p1.fF }, p1, sm(814, 823, tt));
    return { st: { x: m.x, pose, flip: false, lockHip: true }, hands: [HR, HR], ry, strain: 1 };
  }
  if (tt < 890) {
    // ---- the win: hand over hand, the rope sliding through his fists, feet planted
    const m = motStruggle(862);
    const ry = 930;
    const p0 = pullPose(tt, 3.3, 0.9, 0.3 * Math.sin(tt * 0.45));
    const p1 = setFeet({ ...p0, hip: [p0.hip[0] + trem(tt * 1.5, 1.5, 41), p0.hip[1] + trem(tt * 2.2, 2.2, 42)] }, m.x, [m.fN[0], 0], [m.fF[0], 0]);
    const b: Fr = { st: { x: m.x, pose: p1, flip: false, lockHip: true }, hands: [HR, HR], ry, strain: 0.9 };
    const rp = ropePts(finL(b, 0), ry);
    const hand = (ph: number, i: number): Hand => {
      const u = fr((tt - 862) / 12 + ph);
      const near = rp[i][0] - 70, far = rp[i][0];
      const hold = u < 0.55;
      const hx = hold ? lerp(far, near, u / 0.55) : lerp(near, far, (u - 0.55) / 0.45);
      const hy = hold ? ry : ry - 12 * Math.sin(Math.PI * (u - 0.55) / 0.45);
      const p: V = tt < 866 ? lerpV(rp[i], [hx, hy], sm(862, 866, tt)) : [hx, hy];
      return { r: 0, p, w: 1 - sm(886, 890, tt), hold: (hold || tt < 866) && tt < 887 };
    };
    return { ...b, hands: [hand(0, 0), hand(0.5, 1)] };
  }
  // ---- lets go (DISCIPLINE is over the edge), steps to him, grabs his hand, pulls him up, then a hand on his shoulder
  const haul = MOT(889.99, dsc);
  const reachP: PoseX = { hip: [4, -H + 40], lean: 10, head: 30, hN: [60, 60], hF: [-10, AR - 10], fN: [30, 0], fF: [-24, 0], elbow: 1 };
  const pullP: PoseX = { hip: [-14, -H + 18], lean: -6, head: 6, hN: [60, 60], hF: [-10, AR - 10], fN: [34, 0], fF: [-26, 0], elbow: 1 };
  const endP = (t2: number): PoseX => { const p = standPose(t2, 3.3, 8, 0, 1.6); return { ...p, fN: [16, 0], fF: [-18, 0] }; };
  let cur: Fr;
  if (tt < 900) cur = mixFr({ ...haul, hands: [H0, H0] }, { st: { x: MOT_END_X, pose: reachP, flip: false }, hands: [H0, H0], strain: 0.6 }, sm(889, 898, tt));
  else if (tt < 914) cur = { st: { x: MOT_END_X, pose: mixX(reachP, pullP, sm(902, 914, tt)), flip: false }, hands: [H0, H0], strain: 0.7 };
  else if (tt < 928) cur = mixFr({ st: { x: MOT_END_X, pose: pullP, flip: false }, hands: [H0, H0], strain: 0.6 }, { st: { x: MOT_END_X, pose: endP(tt), flip: false }, hands: [H0, H0], strain: 0.3 }, sm(914, 926, tt));
  else {
    // a step up beside him, then a hand on his shoulder
    const xx = lerp(MOT_END_X, MOT_FIN_X, ease.inOut(clamp((tt - 928) / 16)));
    const wk: St = { x: xx, pose: gait(Math.abs(xx - MOT_END_X) / (S0 * 70 / 0.6), { L: 70, duty: 0.6, lift: 16, bob: 3, lean: 4, head: 4, arm: 14, bend: 18 }), flip: false };
    const a0: Fr = { st: { x: MOT_END_X, pose: endP(tt), flip: false }, hands: [H0, H0], strain: 0.3 }, a2: Fr = { st: { x: MOT_FIN_X, pose: endP(tt), flip: false }, hands: [H0, H0], strain: 0.2 };
    cur = tt < 936 ? mixFr(a0, { ...a0, st: wk }, sm(928, 932, tt)) : mixFr({ ...a0, st: wk }, a2, sm(938, 946, tt));
  }
  const cw = bump(894, 900, 914, 922, tt);
  const dj = figJoints(dsc), onSh: V = [dj.shoulder[0] - 10, dj.shoulder[1] + 8];
  return { ...cur, hands: [{ r: 0, p: cw > 0.001 ? claspPt(tt) : onSh, w: cw > 0.001 ? cw : sm(944, 956, tt), hold: false }, H0] };
};

// ================================================================== public API (cached per frame: the rope calls gripsAt often)
type All = { unf: Built; dsc: Built; mot: Built };
const cache = new Map<number, All>();
const allAt = (t: number): All => {
  const tt = loopT(t);
  const hit = cache.get(tt);
  if (hit) return hit;
  const unf = build(UNF(tt), 3);
  const dsc = build(DSC(tt), 2);
  const mot = build(MOT(tt, dsc.f), 1);
  const r = { unf, dsc, mot };
  if (cache.size > 800) cache.clear();
  cache.set(tt, r);
  return r;
};
export const leftFigs = (t: number): Actor[] => { const a = allAt(t); return [{ who: "unfocused", f: a.unf.f }, { who: "discipline", f: a.dsc.f }, { who: "motivation", f: a.mot.f }]; };
export const leftGrips = (t: number): Grip[] => {
  const a = allAt(t);
  return [{ who: "unfocused", hands: a.unf.grips, holding: a.unf.grips.length > 0 }, { who: "discipline", hands: a.dsc.grips, holding: a.dsc.grips.length > 0 }, { who: "motivation", hands: a.mot.grips, holding: a.mot.grips.length > 0 }];
};
/** sweat drops flicked off straining heads (as samedebt/cast.ts) */
export const leftSweat = (t: number): Drop[] => {
  const out: Drop[] = [];
  const tt = loopT(t);
  (["unf", "dsc", "mot"] as const).forEach((key, ki) => {
    const seed = 300 + ki * 40;
    for (let k = Math.floor((tt - 16) / 3); k <= Math.floor(tt / 3); k++) {
      const t0 = k * 3, age = tt - t0;
      if (age < 0 || age > 16) continue;
      const f0 = allAt(t0)[key].f;
      if (f0.op < 0.5 || f0.strain < 0.55 || hash(k * 7.3 + seed) > f0.strain * 0.8) continue;
      const j = figJoints(f0), d = f0.flip ? -1 : 1;
      const side = hash(k * 3.1 + seed) < 0.5 ? -1 : 1;
      const vx = side < 0 ? -d * (1.6 + 1.6 * hash(k + seed)) : d * (0.6 + hash(k * 1.7 + seed)), vy = -(2.4 + 2 * hash(k * 2.9 + seed));
      const x = j.head[0] + side * d * j.headR * 0.7 + vx * age, y = j.head[1] - j.headR * 0.55 + vy * age + 0.16 * age * age;
      const op = clamp(age / 2) * (1 - clamp((age - 9) / 7));
      out.push({ x, y, r: 4.2 + 2 * hash(k * 5.1 + seed), op, ang: Math.atan2(vy + 0.32 * age, vx) });
    }
  });
  return out;
};

// ================================================================== props + effort marks (drawn after the figures and the rope)
const Scrape: React.FC<{ at: V; k: number; seed: number; heel?: boolean }> = ({ at, k, seed, heel }) => {
  if (k <= 0.01) return null;
  const dots = [0, 1, 2].map((i) => [at[0] + (hash(seed + i) - 0.5) * (heel ? 12 : 8), at[1] + (hash(seed * 2 + i) - 0.5) * (heel ? 4 : 8)] as V);
  return (
    <g opacity={k}>
      <ellipse cx={at[0]} cy={at[1]} rx={heel ? 6.5 : 5.2} ry={heel ? 3 : 4.4} fill={BLOOD} opacity={0.9} />
      {dots.map((d, i) => <circle key={i} cx={d[0]} cy={d[1]} r={1.3 + hash(seed * 3 + i) * 1.2} fill={BLOOD} />)}
    </g>
  );
};
const Firefly: React.FC<{ t: number }> = ({ t }) => {
  const f = fireflyAt(t);
  if (f.op <= 0.01) return null;
  const g = f.glow, tt = loopT(t), wing = Math.sin(tt * 2.6) * 0.5 + 0.5;
  return (
    <g opacity={f.op} transform={`translate(${f.p[0].toFixed(1)} ${f.p[1].toFixed(1)})`}>
      <circle r={46} fill="url(#wfl-ff-glow)" opacity={0.45 + 0.55 * g} />
      <circle r={13} fill="url(#wfl-ff-glow)" opacity={0.9} />
      <ellipse cx={-3} cy={-4} rx={4.5} ry={2 + 1.5 * wing} fill="#f4f1ea" opacity={0.35} transform="rotate(-25)" />
      <circle r={4.2} fill={FIREFLY} opacity={0.75 + 0.25 * g} />
      <circle r={2} fill="#fbffe6" />
    </g>
  );
};
export const LeftHeld: React.FC<{ t: number }> = ({ t }) => {
  const tt = loopT(t), a = allAt(t);
  const sj = figJoints(a.dsc.f);
  // fist caps: the rope is drawn after the figures, so the fists wrap it again here
  const caps = (b: Built, key: string, red = 0) => b.grips.map((g, i) => {
    const r = 10.5 * (b.f.s / S0);
    return (
      <g key={`${key}${i}`} opacity={b.f.op}>
        <circle cx={g[0]} cy={g[1]} r={r + 2.2} fill={INK} opacity={0.85} />
        <circle cx={g[0]} cy={g[1]} r={r} fill={WHITE} />
        {red > 0.01 && <circle cx={g[0] - 2} cy={g[1] + 2} r={r * 0.55} fill={BLOOD} opacity={0.8 * red} />}
      </g>
    );
  });
  // DISCIPLINE's rope burn: palms from ~560, heels from ~580, worse while hanging/climbing; the red hands stay to the end
  const handK = 0.55 * sm(558, 590, tt) + 0.45 * sm(692, 750, tt);
  const heelK = sm(578, 610, tt) * (1 - sm(682, 687, tt));
  const low = climbState(tt).low;
  const ropeSpots = tt >= 712 && tt < 868 ? [1062, 1046, 1034, 1022].filter((_, i) => tt > 716 + i * 24).map((y, i) => <circle key={i} cx={hangX(y + low) + 1} cy={y + low} r={2.4} fill={BLOOD} opacity={0.85 * (1 - sm(860, 868, tt))} />) : null;
  return (
    <g>
      <defs>
        <radialGradient id="wfl-ff-glow"><stop offset="0" stopColor={FIREFLY} stopOpacity={0.8} /><stop offset="0.4" stopColor={FIREFLY} stopOpacity={0.25} /><stop offset="1" stopColor={FIREFLY} stopOpacity={0} /></radialGradient>
      </defs>
      {ropeSpots}
      {caps(a.mot, "m")}
      {caps(a.dsc, "s", handK)}
      {caps(a.unf, "u")}
      <Scrape at={sj.handN} k={handK} seed={11} />
      <Scrape at={sj.handF} k={handK * 0.9} seed={23} />
      <Scrape at={[sj.footN[0] - 4, sj.footN[1] - 2]} k={heelK} seed={37} heel />
      <Scrape at={[sj.footF[0] - 4, sj.footF[1] - 2]} k={heelK * 0.85} seed={41} heel />
      <Firefly t={t} />
    </g>
  );
};
