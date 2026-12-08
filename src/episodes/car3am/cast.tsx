// CAR3AM. CAST agent. The hero (white, id 'man', FIG_S), the PARTY FRIEND + the QUIET ONE on the road (grey), and the four
// friends inside their windows (grey, drawn at full figure scale in a window-local frame, then scaled by WIN.s about the
// window sill point and clipped to the window rect). Pure function of t. No faces: feeling through the whole body.
// Rig: rig.ts phases (play / mixSt / at / mover) -> finalize -> FigureSD. Grey = FigureSD drawn through a luminance filter.
//
// Car contact points follow world.tsx CarShape (car local -> world: x0 + carDx(t), FLOOR_Y): engine bay ~ (930, 1390), front
// fender top ~ (940, 1398), rear face x ~ 562 (push y 1404-1424), rear hatch glass (590, 1360), rear bumper top y ~ 1456
// (the seat). Pushing hands follow carDx. The QUIET ONE drops the coil at his feet and tosses the clamp ends onto the battery
// (world BATT) 383-389; the cable runs from BATT down to the road and back to the coil.
import React from "react";
import { V, ease, hash, lerp, lerpV } from "../../kit/core";
import { armAt } from "../../kit/hero";
import { FigG, FigureSD, ShadowSD, headOf } from "./figs";
import { AR, Gait, H, Ph, PoseX, St, addV, at, breath, figJoints, finalize, fr, mover, play, pulse, pulses, shOf, shift, sm, trem } from "./rig";
import { CAR, FIG_S, FLOOR_Y, HERO, PARTY, PARTY_LEAVES_WINDOW, QUIET, T, WIN, WINDOWS, WinId, u } from "./tl";
import { BATT, carDx } from "./world";

const S = FIG_S;
const ENGINE: V = [930, 1390], FENDER: V = [940, 1398];
const BUMPER_TOP = 1452;
const REAR_X = CAR.x0 + 2;
const PHONE_GLOW = "#e2ecff";

// ---------------------------------------------------------------- helpers
/** world -> root-local (figure facing frame); y0 = the root's world y (depth lifts it) */
const toL = (wx: number, wy: number, x: number, flip: boolean, s = S, y0 = FLOOR_Y): V => [(wx - x) / ((flip ? -1 : 1) * s), (wy - y0) / s];
/** set both hands from ROOT-LOCAL targets (elbow hints shoulder-relative) */
const hands = (p: PoseX, hN: V, hF: V, eN?: V, eF?: V): PoseX => {
  const sh = shOf(p);
  const q: PoseX = { ...p, hN: [hN[0] - sh[0], hN[1] - sh[1]], hF: [hF[0] - sh[0], hF[1] - sh[1]] };
  if (eN) q.eN = addV(sh, eN);
  if (eF) q.eF = addV(sh, eF);
  return q;
};
/** cold shiver: fast, small, irregular */
const shiver = (t: number, amp: number, seed = 0) => amp * (Math.sin(t * 2.9 + seed) * 0.6 + Math.sin(t * 4.3 + seed * 2.1) * 0.4);
const mk = (st: St, vx = 0, extra: Partial<FigG> = {}): FigG => ({ ...finalize("man", st, vx, 0), ...extra });
const figAt = (phs: Ph[], t: number, extra: Partial<FigG> = {}, s = S): FigG => {
  const st = play(t, phs, s), st0 = play(t - 1, phs, s);
  return mk(st, st.x - st0.x, extra);
};
/** a hop: 0 on the ground, 1 at the top; period frames, starting at t0 */
const hopAt = (t: number, t0: number, per: number) => (t < t0 ? 0 : Math.max(0, Math.sin(((t - t0) * 2 * Math.PI) / per)));

// ---------------------------------------------------------------- gaits
const G_JOG: Gait = { L: 70, duty: 0.38, lift: 38, bob: 6, run: true, lean: 20, head: 18, arm: 22, bend: 112, drop: 14 };
const G_QRUN: Gait = { L: 86, duty: 0.36, lift: 34, bob: 9, run: true, lean: 22, head: -4, arm: 62, bend: 100, drop: 16 };
const G_BRISK: Gait = { L: 80, duty: 0.58, lift: 22, bob: 4, lean: 6, head: -4, arm: 24, bend: 30 };
const G_QUICK: Gait = { L: 82, duty: 0.56, lift: 24, bob: 4.5, lean: 10, head: -2, arm: 30, bend: 40 };
const G_STEP: Gait = { L: 66, duty: 0.6, lift: 16, bob: 3, lean: 2, head: -6, arm: 10, bend: 20 };
const G_SLOW: Gait = { L: 60, duty: 0.62, lift: 14, bob: 3, lean: 8, head: 10, arm: 14, bend: 24 };

// ================================================================ THE HERO
const HX = HERO.hoodX, PX = HERO.pushX, BX = HERO.bumperX;
const STEP_X = BX + 62;          // where he waits for the taxi (two steps toward it)
const HOLD_HX = 528, HOLD_QX = 424, Q_DEPTH = 1;
const SEAT_HIP = -(FLOOR_Y - BUMPER_TOP) / S - 6;
const SQ = S * (1 - 0.08 * Q_DEPTH), QY = FLOOR_Y - 30 * Q_DEPTH;

/** 0-30: leaning over the engine, fiddling; winds up and slaps the fender at 22 */
const P_HOOD = (t: number): PoseX => {
  const b = breath(t, 1, 0.22), lift = sm(13, 19, t) * (1 - sm(20.5, 22, t)), hit = pulse(t, 22, 0.6, 4), fid = Math.sin(t * 0.8);
  const p: PoseX = { hip: [-12, -H + 12 + b + 5 * hit], lean: 50 - 12 * lift + 6 * hit, head: 30 - 20 * lift + 16 * hit, hN: [0, 0], hF: [0, 0], fN: [14, 0], fF: [-28, 0], elbow: 1 };
  const eng = toL(ENGINE[0] + 4 * fid, ENGINE[1] + 2 * fid, HX, true), fen = toL(FENDER[0], FENDER[1], HX, true), up = toL(950, 1262, HX, true);
  return hands(p, lerpV(t < 21 ? eng : fen, up, lift), toL(916 - 3 * fid, 1398, HX, true), [30, 50], [22, 58]);
};
/** phone held in the near hand in front of the chest; raise lifts it (send), tap = thumb, low = hand sinks to the side */
const phoneHold = (p: PoseX, raise = 0, tap = 0, low = 0): PoseX => {
  const sh = shOf(p), chest: V = [sh[0] + 40, sh[1] + 70 - 26 * raise], side: V = [sh[0] + 8, sh[1] + AR - 6];
  const ph = lerpV(chest, side, low);
  return hands(p, [ph[0] + 3 + tap * 3, ph[1] - tap * 2], lerpV([ph[0] - 4, ph[1] + 7], [sh[0] - 6, sh[1] + AR - 6], low), [8, 62], [2, 66]);
};
const P_TYPE = (t: number): PoseX => {
  const b = breath(t, 2, 0.15), send = pulse(t, 45, 2, 6), tap = t < 43 ? Math.max(0, Math.sin(t * 1.7)) : 0;
  const p: PoseX = { hip: [0, -H + 7 + b], lean: 10 + shiver(t, 0.5), head: 36 - 16 * send, hN: [0, 0], hF: [0, 0], fN: [14, 0], fF: [-14, 0], elbow: 1 };
  return phoneHold(p, send, tap);
};
/** arms wrapped round himself, shoulders up, shivering; look 1 = head back looking up at the windows */
const P_WRAP = (t: number, look = 1, seed = 1): PoseX => {
  const b = breath(t, 3 + seed, 0.2), sv = shiver(t, 1.7, seed);
  const p: PoseX = { hip: [-2, -H + 12 + b + sv * 0.4], lean: 12 - 12 * look + sv * 0.6, head: 28 - 54 * look + sv, hN: [0, 0], hF: [0, 0], fN: [12, 0], fF: [-12, 0], elbow: 1 };
  const sh = shOf(p);
  return hands(p, [sh[0] + 22, sh[1] + 56 + sv], [sh[0] + 30, sh[1] + 48], [34, 66], [40, 62]);
};
const P_CHECK = (t: number): PoseX => {
  const b = breath(t, 4, 0.2), sv = shiver(t, 1.3, 2);
  const p: PoseX = { hip: [0, -H + 12 + b], lean: 14 + sv * 0.5, head: 38 + sv, hN: [0, 0], hF: [0, 0], fN: [12, 0], fF: [-12, 0], elbow: 1 };
  return phoneHold(p, 0, 0);
};
/** the thumbs-up: everything drops (head, shoulders), a slow shake of the head */
const P_DEFLATE = (t: number): PoseX => ({ ...P_WRAP(t, 0.1, 2), head: 34 + Math.sin(t * 0.6) * 6, lean: 18 });
/** pushing the car's rear: legs drive, the feet slip back on the wet road and re-step; hard = the second, bigger push.
 *  hand points are world (car-local offsets from the rear face; they follow carDx) */
type PushOpt = { s?: number; y0?: number; dx?: number; lean?: number; hipY?: number; hN?: V; hF?: V; seed?: number };
const P_PUSH = (x: number, t0: number, hard: number, o: PushOpt = {}) => (t: number): PoseX => {
  const s = o.s ?? S, y0 = o.y0 ?? FLOOR_Y, dx = o.dx ?? 0, per = 14 - 3 * hard, ph = (t - t0) / per;
  const foot = (q: number): V => { q = fr(q); if (q < 0.72) return [lerp(-6, -80, q / 0.72) + dx, 0]; const k = (q - 0.72) / 0.28; return [lerp(-80, -6, ease.inOut(k)) + dx, -20 * Math.sin(Math.PI * k)]; };
  const drv = Math.sin(ph * 4 * Math.PI), sv = trem(t, 1.6 + 1.6 * hard, 5 + hard + (o.seed ?? 0));
  const p: PoseX = { hip: [-36 - 6 * hard + 3 * drv + dx, -H + (o.hipY ?? 42) + 10 * hard + 2 * drv], lean: (o.lean ?? 54) + 7 * hard + sv, head: 14 + 18 * Math.sin(t * 0.13 + (o.seed ?? 0)) + sv, hN: [0, 0], hF: [0, 0], fN: foot(ph), fF: foot(ph + 0.5), elbow: 1 };
  const cd = carDx(t), a = o.hN ?? [REAR_X + 1, 1404], b = o.hF ?? [REAR_X, 1424];
  return hands(p, toL(a[0] + cd, a[1], x, false, s, y0), toL(b[0] + cd, b[1], x, false, s, y0), [26, 50], [20, 56]);
};
/** 196-201: the stance foot shoots back in the puddle, the body drops, the far hand flails */
const P_SLIP = (t: number): PoseX => {
  const k = ease.out(u(t, 196, 200));
  const p: PoseX = { hip: [-50 - 22 * k, -H + 50 + 42 * k], lean: 58 + 10 * k, head: 18 + 16 * k, hN: [0, 0], hF: [0, 0], fN: [lerp(-30, -172, k), -2], fF: [-4, 0], kF: [26, -92], elbow: 1 };
  return hands(p, toL(REAR_X + 1 + carDx(t), 1404 + 40 * k, PX, false), toL(lerp(REAR_X, 468, k), lerp(1424, 1310, k), PX, false), [26, 50], [-30, -10]);
};
/** down on one knee in the puddle, one hand on the bumper, breathing hard */
const P_ONEKNEE = (t: number): PoseX => {
  const b = breath(t, 6, 0.42);
  const p: PoseX = { hip: [-34, -96 + 2 * b], lean: 30 + 3 * b, head: 46 + 4 * b, hN: [0, 0], hF: [0, 0], fN: [-122, -4], fF: [36, 0], kN: [-24, -6], kF: [44, -92], elbow: 1 };
  return hands(p, toL(REAR_X + 4 + carDx(t), BUMPER_TOP + 2, PX, false), [42, -90], [26, 50], [10, 60]);
};
const P_TIRED = (t: number): PoseX => {
  const b = breath(t, 7, 0.3), sv = shiver(t, 1.2, 3);
  return { hip: [-4, -H + 16 + b], lean: 24 + sv * 0.5, head: 36 + sv, hN: [6, AR - 10], hF: [-2, AR - 10], fN: [16, 0], fF: [-14, 0], elbow: 1 };
};
/** sitting on the rear bumper, soaked: elbows on knees, head hanging, shivering. lift = head comes up (the taxi) */
const P_SIT = (t: number, lift = 0): PoseX => {
  const b = breath(t, 7, 0.12), sv = shiver(t, 1.1, 2) * (1 - 0.5 * lift);
  const p: PoseX = { hip: [0, SEAT_HIP + sv * 0.3], lean: 30 - 20 * lift + b + sv * 0.5, head: 52 - 64 * lift + 2 * b + sv, hN: [0, 0], hF: [0, 0], fN: [100, 0], fF: [86, 0], kN: [80, -150], kF: [70, -150], elbow: 1 };
  return hands(p, [104 - 10 * lift, -96 - 10 * lift], [96 - 10 * lift, -90 - 10 * lift], [36, 70], [32, 72]);
};
const P_RISE = (t: number): PoseX => {
  const b = breath(t, 8, 0.2);
  return { hip: [0, -H + 6 + b], lean: 4, head: -6, hN: [8, AR - 8], hF: [-4, AR - 8], fN: [14, 0], fF: [-14, 0], elbow: 1 };
};
/** hopeful: chest open, near hand up, palm out ("here!") */
const P_HOPE = (t: number): PoseX => {
  const b = breath(t, 9, 0.25), wv = Math.sin(t * 0.7) * 6;
  const p: PoseX = { hip: [2, -H + 3 + b], lean: -5, head: -12 + b, hN: [0, 0], hF: [0, 0], fN: [16, 0], fF: [-16, 0], elbow: 1 };
  const sh = shOf(p);
  return hands(p, [sh[0] + 56 + wv * 0.3, sh[1] - 34 + wv], [sh[0] - 6, sh[1] + AR - 8], [30, 20], [0, 70]);
};
const handUp = (t: number, p: PoseX): PoseX => { const sh = shOf(p); return hands(p, [sh[0] + 54, sh[1] - 26 + Math.sin(t * 0.7) * 5], [sh[0] + p.hF[0], sh[1] + p.hF[1]], [30, 20]); };
/** being filmed: arms half open (what?), flinches at each flash */
const P_FILMED = (t: number): PoseX => {
  const b = breath(t, 10, 0.25), f = pulses(t, [286, 294], 1, 5), open = sm(286, 292, t);
  const p: PoseX = { hip: [-2 - 6 * f, -H + 4 + b], lean: -4 - 6 * f, head: -6 + 8 * open + 10 * f, hN: [0, 0], hF: [0, 0], fN: [16, 0], fF: [-16, 0], elbow: 1 };
  const sh = shOf(p);
  const nOpen: V = [sh[0] + 46, sh[1] + 96], nShield: V = [sh[0] + 40, sh[1] + 4];
  return hands(p, lerpV(lerpV([sh[0] + 54, sh[1] - 20], nOpen, open), nShield, f), [sh[0] - 34, sh[1] + 100], [30, 50], [-20, 60]);
};
const P_ARMSDROP = (t: number): PoseX => {
  const b = breath(t, 11, 0.1), k = sm(300, 314, t);
  return { hip: [0, -H + 6 + 6 * k + b], lean: 4 + 14 * k + b, head: 4 + 38 * k, hN: [9, AR - 4], hF: [1, AR - 4], fN: [14, 0], fF: [-12, 0], elbow: 1 };
};
/** checks the phone; 330 it dies; 332-346 the head drops, the phone hand sinks */
const P_PHONEDIE = (t: number): PoseX => {
  const b = breath(t, 12, 0.1), die = sm(332, 346, t), sv = shiver(t, 0.9, 4);
  const p: PoseX = { hip: [0, -H + 10 + 6 * die + b], lean: 14 + 12 * die + sv * 0.4, head: 36 + 22 * die + sv, hN: [0, 0], hF: [0, 0], fN: [14, 0], fF: [-12, 0], elbow: 1 };
  return phoneHold(p, 0, 0, die * 0.85);
};
/** the footsteps: the head comes up */
const P_HEAR = (t: number): PoseX => {
  const b = breath(t, 13, 0.3);
  return { hip: [0, -H + 8 + b], lean: 4, head: -4, hN: [10, AR - 8], hF: [-2, AR - 8], fN: [14, 0], fF: [-12, 0], elbow: 1 };
};
/** turned toward the runner: a startle, arms a little out */
const P_SEE = (t: number): PoseX => {
  const b = breath(t, 14, 0.3);
  return { hip: [-6, -H + 10 + b], lean: -8, head: -14, hN: armAt(30, 60), hF: armAt(14, 50), fN: [18, 0], fF: [-20, 0], elbow: 1 };
};
/** hands off the car, hop back */
const P_JUMPBACK = (t: number): PoseX => {
  const b = breath(t, 15, 0.4), h = hopAt(t, 404, 12) * 18;
  return shift({ hip: [-10, -H + 6 + b], lean: -14, head: -22, hN: armAt(60, 50), hF: armAt(44, 60), fN: [18, -4], fF: [-26, 0], elbow: 1 }, [0, -h]);
};
/** arms up, hopping */
const P_CHEER = (t0: number, seed: number) => (t: number): PoseX => {
  const h = hopAt(t, t0, 14) * 26, w = Math.sin((t - t0) * 0.45 + seed);
  return shift({ hip: [0, -H + 2], lean: -10 - (4 * h) / 26, head: -26, hN: armAt(166 + 8 * w, 12), hF: armAt(150 - 8 * w, 24), fN: [14, -h * 0.4], fF: [-14, -h * 0.2], elbow: 1 }, [0, -h]);
};
/** laughing body (no hands): bounces, leans back, doubles over once */
const laughBody = (t: number, seed: number): PoseX => {
  const k = 1 - 0.65 * sm(468, 496, t), lb = Math.abs(Math.sin(t * 0.85 + seed)) * k, dbl = Math.sin(Math.PI * u(t, 444 + seed * 6, 462 + seed * 6));
  return { hip: [-2, -H + 4 + 5 * lb + 8 * dbl], lean: -6 - 8 * lb + 26 * dbl, head: -14 - 10 * lb + 30 * dbl, hN: [0, 0], hF: [0, 0], fN: [16, 0], fF: [-16, 0], elbow: 1 };
};
/** world shoulder of a laughing figure (for the other's hand on it) */
const laughShoulder = (t: number, seed: number, x: number, flip: boolean, s: number, y0: number): V => {
  const sh = shOf(laughBody(t, seed));
  return [x + (flip ? -1 : 1) * s * sh[0], y0 + s * sh[1]];
};
/** near hand slaps the other's shoulder at the given frames, then rests on it */
const slapHand = (t: number, target: V, rest: V, slaps: number[]): V => {
  let up = 0;
  for (const s0 of slaps) up = Math.max(up, sm(s0 - 6, s0 - 2, t) * (1 - sm(s0 - 1, s0, t)));
  const base = lerpV(rest, target, sm(434, 440, t));
  return [base[0] - 6 * up, base[1] - 46 * up];
};
const P_LAUGH_H = (t: number): PoseX => {
  const p = laughBody(t, 0), sh = shOf(p);
  const q = laughShoulder(t, 1.3, HOLD_QX, false, SQ, QY);
  const tgt = toL(q[0] + 10, q[1] + 26, HOLD_HX, true);
  return hands(p, slapHand(t, tgt, [sh[0] + 30, sh[1] + 60], [440, 452]), [sh[0] + 22, sh[1] + 74], [40, 30], [20, 60]);
};

const heroPh: Ph[] = [
  [0, at(HX, true, P_HOOD, S)],
  [29, at(HERO.typeX, true, P_TYPE, S), 6],
  [66, at(HERO.typeX, true, (t) => P_WRAP(t, 1), S), 8],
  [96, at(HERO.typeX, true, P_CHECK, S), 6],
  [112, at(HERO.typeX, true, (t) => P_WRAP(t, 1), S), 6],
  [124, at(HERO.typeX, true, P_DEFLATE, S), 4],
  [130, mover(130, 160, HERO.typeX, PX + 12, G_JOG, true, S), 5],
  [160, at(PX, false, P_PUSH(PX, 160, 0, { lean: 56 }), S), 6],
  [196, at(PX, false, P_SLIP, S), 2],
  [201, at(PX, false, P_ONEKNEE, S), 3],
  [210, at(PX + 12, false, P_TIRED, S), 7],
  [218, at(BX - 10, true, (t) => P_SIT(t, sm(252, 260, t)), S), 10],
  [260, at(BX + 4, true, P_RISE, S), 8],
  [267, at(BX + 16, false, P_HOPE, S), 6],
  [273, mover(273, 286, BX + 16, STEP_X, G_STEP, false, S, ease.inOut, 0, handUp), 3],
  [286, at(STEP_X, false, P_FILMED, S), 3],
  [300, at(STEP_X, false, P_ARMSDROP, S), 6],
  [318, at(STEP_X, false, P_PHONEDIE, S), 6],
  [348, at(STEP_X, false, P_HEAR, S), 4],
  [353, at(STEP_X - 6, true, P_SEE, S), 6],
  [362, mover(362, 378, STEP_X - 6, PX + 12, G_QUICK, true, S), 4],
  [378, at(PX, false, P_PUSH(PX, 384, 1, { lean: 58, hipY: 46 }), S), 7],
  [404, at(PX - 4, false, P_JUMPBACK, S), 3],
  [409, at(PX + 6, false, P_CHEER(409, 0), S), 3],
  [422, at(HOLD_HX, true, P_CHEER(410, 0), S), 6],
  [432, at(HOLD_HX, true, P_LAUGH_H, S), 6],
];
const heroFig = (t: number): FigG => figAt(heroPh, t);

// ================================================================ THE QUIET ONE (road)
const QX = QUIET.pushX;
/** running: the near hand holds the coiled jumper cables tight to the chest */
const holdCoil = (_t: number, p: PoseX): PoseX => { const sh = shOf(p); return { ...p, hN: [30, 52], eN: addV(sh, [4, 64]) }; };
/** linear run that brakes over its last quarter (enters at full speed) */
const eRun = (x: number) => { const a = 0.75, v = 1 / (a + (1 - a) / 2); return x < a ? v * x : v * a + v * (x - a) - (v * (x - a) * (x - a)) / (2 * (1 - a)); };
/** 378-386: drops the coil at his feet (380), winds up and tosses the clamp ends over the car onto the battery (383 -> 389) */
const P_QTOSS = (t: number): PoseX => {
  const b = breath(t, 21, 0.4), drop = sm(378, 380, t), wind = sm(379, 382, t) * (1 - sm(382.5, 384, t)), thr = sm(382.5, 384, t);
  const p: PoseX = { hip: [-6 - 8 * wind + 10 * thr, -H + 20 + 6 * drop + b], lean: 18 + 14 * drop - 22 * wind + 18 * thr, head: 10 + 12 * drop - 30 * wind - 10 * thr, hN: [0, 0], hF: [0, 0], fN: [30, 0], fF: [-34, 0], elbow: 1 };
  const sh = shOf(p), chest: V = [sh[0] + 30, sh[1] + 52], back: V = [sh[0] - 70, sh[1] - 80], fwd: V = [sh[0] + 120, sh[1] - 60];
  let h = lerpV(chest, back, wind);
  h = lerpV(h, fwd, thr);
  return hands(p, h, [sh[0] + 6 - 30 * wind, sh[1] + AR - 10 - 40 * wind], [4, 64], [0, 70]);
};
const P_LAUGH_Q = (t: number): PoseX => {
  const p = laughBody(t, 1.3), sh = shOf(p);
  const q = laughShoulder(t, 0, HOLD_HX, true, S, FLOOR_Y);
  const tgt = toL(q[0] - 10, q[1] + 30, HOLD_QX, false, SQ, QY);
  return hands(p, slapHand(t, tgt, [sh[0] + 28, sh[1] + 64], [446]), [sh[0] + 20, sh[1] + 76], [40, 30], [20, 60]);
};
const dep = (f: (t: number) => St) => (t: number): St => ({ ...f(t), depth: Q_DEPTH });
const quietPh: Ph[] = [
  [340, mover(346, 378, QUIET.runFromX, QX, G_QRUN, false, S, eRun, 0, holdCoil, (t) => Q_DEPTH * sm(364, 378, t))],
  [378, dep(at(QX, false, P_QTOSS, S)), 3],
  [385, dep(at(QX, false, P_PUSH(QX, 386, 1, { s: SQ, y0: QY, dx: 6, lean: 42, hipY: 30, hN: [REAR_X + 28, 1360], hF: [REAR_X + 18, 1376], seed: 2 }), S)), 5],
  [404, dep(at(QX - 40, false, P_JUMPBACK, S)), 3],
  [409, dep(at(HOLD_QX, false, P_CHEER(411, 1.7), S)), 4],
  [432, dep(at(HOLD_QX, false, P_LAUGH_Q, S)), 6],
];
const quietFig = (t: number): FigG => figAt(quietPh, t, { stripes: 0.7, slippers: true });

// ---------------------------------------------------------------- jumper cables
/** the clamp ends: in the hand until 383, flying 383-389, on the battery from 389 (world; follows carDx) */
const clampPos = (t: number, q: FigG): { x: number; y: number; rot: number } => {
  const bx = BATT.x + carDx(t), by = BATT.y - 3;
  if (t >= 389) return { x: bx, y: by, rot: 0 };
  const h = figJoints(q).handN;
  if (t < 383) return { x: h[0] + 2, y: h[1] + 10, rot: 90 };
  const k = u(t, 383, 389), x = lerp(h[0], bx, k), y = lerp(h[1], by, k) - 150 * 4 * k * (1 - k);
  return { x, y, rot: 90 + 540 * k };
};
/** the coil: in the near hand until 380, then on the road at his feet */
const coilPos = (t: number, q: FigG): V => {
  const h = figJoints(q).handN;
  if (t < 380) return [h[0] + 2, h[1] + 2];
  const k = ease.in(u(t, 380, 384)), g: V = [QX - 34, FLOOR_Y - 8];
  return t < 384 ? lerpV([h[0] + 2, h[1] + 2], g, k) : g;
};
/** the clamps on the battery (world) from 389; null before */
export const clampsAt = (t: number): { x: number; y: number } | null => (t >= 389 ? { x: BATT.x + carDx(t), y: BATT.y - 3 } : null);
const Coil: React.FC<{ x: number; y: number; rot: number }> = ({ x, y, rot }) => (
  <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)})`} fill="none" strokeLinecap="round">
    {[0, 1, 2].map((i) => <ellipse key={i} cx={(i - 1) * 2.5} cy={(i - 1) * 1.5} rx={15 - i} ry={11 - i * 0.6} stroke="#17181c" strokeWidth={4.2} />)}
    {[0, 1, 2].map((i) => <ellipse key={`h${i}`} cx={(i - 1) * 2.5} cy={(i - 1) * 1.5 - 0.8} rx={15 - i} ry={11 - i * 0.6} stroke="#4b4f57" strokeWidth={1.4} />)}
  </g>
);
const Clamp: React.FC<{ x: number; y: number; rot: number; light: boolean }> = ({ x, y, rot, light }) => (
  <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)})`}>
    <path d="M-2 -4 L13 -6 L15 -2 L13 2 L-2 4 Z" fill={light ? "#9aa0a8" : "#2b2e34"} stroke="#0b0c10" strokeWidth={1.2} />
    <path d="M-2 -4 L-7 -2 L-7 2 L-2 4" fill="#5b6068" stroke="#0b0c10" strokeWidth={1} />
  </g>
);
const Cables: React.FC<{ t: number; q: FigG }> = ({ t, q }) => {
  if (t < 340) return null;
  const c = clampPos(t, q), [cx, cy] = coilPos(t, q), n = (v: number) => v.toFixed(1);
  const sw = t < 383 ? Math.sin(t * 0.9) * 6 : 0;
  // the cable: coil -> clamps (hangs while held, an arc in flight, then down the car front and along the road)
  let d: string;
  if (t < 383) d = `M${n(cx)} ${n(cy + 8)} Q${n(cx - 6 + sw)} ${n(cy + 30)} ${n(c.x)} ${n(c.y + 6)}`;
  else if (t < 389) d = `M${n(cx)} ${n(cy)} Q${n((cx + c.x) / 2)} ${n(Math.max(cy, c.y) + 30)} ${n(c.x)} ${n(c.y)}`;
  else { const k = sm(389, 393, t), fx = c.x + 18; d = `M${n(cx)} ${n(cy)} Q${n(lerp((cx + fx) / 2, cx + 160, k))} ${n(lerp(FLOOR_Y + 30, FLOOR_Y - 2, k))} ${n(fx)} ${n(FLOOR_Y - 4)} Q${n(fx + 14)} ${n(c.y + 40)} ${n(c.x + 4)} ${n(c.y + 2)}`; }
  const held = t < 383;
  return (
    <g>
      <path d={d} stroke="#17181c" strokeWidth={3.2} fill="none" />
      <path d={d} stroke="#40444c" strokeWidth={1} fill="none" transform="translate(0 -1)" />
      <Clamp x={c.x - (held ? 3 : 4)} y={c.y + (held ? 26 + sw * 0.3 : -2)} rot={c.rot + (held ? sw : -8)} light={false} />
      <Clamp x={c.x + (held ? 6 : 8)} y={c.y + (held ? 22 + sw * 0.3 : -3)} rot={c.rot + (held ? -sw : 6)} light />
      <Coil x={cx} y={cy} rot={t < 380 ? -10 : 8} />
    </g>
  );
};

// ================================================================ THE PARTY FRIEND (road, taxi beat)
const PFX = PARTY.filmX;
/** filming: phone up at eye level toward the hero, the other hand on his belly, laughing body */
const P_FILM = (t: number): PoseX => {
  const lb = Math.abs(Math.sin(t * 0.8)) * sm(286, 290, t), fl = pulses(t, [286, 294], 1, 4);
  const p: PoseX = { hip: [0, -H + 4 + 4 * lb], lean: -6 - 6 * lb, head: -4 - 8 * lb, hN: [0, 0], hF: [0, 0], fN: [16, 0], fF: [-16, 0], elbow: 1 };
  const sh = shOf(p);
  return hands(p, [sh[0] + 66, sh[1] - 30 + 3 * lb - 2 * fl], [sh[0] + 18, sh[1] + 78], [40, -6], [24, 60]);
};
// the taxi (WORLD) stops in the far lane (feet y 1424, scale 0.88), rear door ~x 1022-1107: he steps out of it toward us
// (y 1424 -> 1446) to PARTY.filmX, films, turns and climbs back in (300-310)
const DOOR_X = 1100, FAR_FEET = 1424, FILM_FEET = 1446;
const P_CLIMB = (t: number): PoseX => {
  const k = sm(301, 309, t), b = breath(t, 22, 0.3);
  return { hip: [4 + 10 * k, -H + 8 + 10 * k + b], lean: 8 + 30 * k, head: 10 + 20 * k, hN: armAt(40 + 30 * k, 40), hF: armAt(10, 30), fN: [20 + 16 * k, -30 * Math.sin(Math.PI * k)], fF: [-14, 0], elbow: 1 };
};
const partyPh: Ph[] = [
  [266, mover(271, 282, DOOR_X, PFX, G_BRISK, true, S, ease.out)],
  [282, at(PFX, true, P_FILM, S), 4],
  [300, at(PFX + 4, false, P_CLIMB, S), 4],
];
const PARTY_VIS: [number, number] = [269, 311];
const partyFig = (t: number): FigG => {
  const f = figAt(partyPh, t), k = t < 300 ? sm(270, 280, t) : 1 - sm(302, 310, t);
  const y = lerp(FAR_FEET, FILM_FEET, k), s = S * lerp(0.88, 0.92, k);
  const op = t < 300 ? sm(269, 273, t) : 1 - sm(305, 310, t);
  return { ...f, y, s, gdy: y - FLOOR_Y, op };
};
/** the phone in the party friend's near hand + the camera flash */
const PartyPhone: React.FC<{ t: number; f: FigG }> = ({ t, f }) => {
  if (t < 280 || t > 302) return null;
  const h = figJoints(f).handN, d = f.flip ? -1 : 1, fl = pulses(t, [286, 294], 0.5, 2.5);
  const px = h[0] + d * 4, py = h[1] - 6;
  return (
    <g>
      <rect x={px - 6} y={py - 11} width={12} height={21} rx={2.5} fill="#16181d" stroke="#3a3e46" strokeWidth={1} />
      <rect x={px - 4.5} y={py - 9.5} width={9} height={18} rx={1.5} fill={PHONE_GLOW} opacity={0.35} />
      {fl > 0.02 && (
        <g style={{ mixBlendMode: "screen" }}>
          <circle cx={px + d * 7} cy={py - 6} r={46 * fl + 6} fill="url(#c3-flash)" opacity={fl} />
          <circle cx={px + d * 7} cy={py - 6} r={5 + 3 * fl} fill="#ffffff" opacity={fl} />
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- the hero's phone
const phoneVis = (t: number) => (t >= 29 && t < 130) || (t >= 318 && t < 350);
const phoneLit = (t: number) => ((t >= 30 && t < 66) || (t >= 96 && t < 113) || (t >= 318 && t < 330) ? 1 : 0);
const phoneOf = (f: FigG): V => { const J = figJoints(f), d = f.flip ? -1 : 1; return [J.handN[0] + d * 2, J.handN[1] - 5]; };
const HeroPhone: React.FC<{ t: number; f: FigG }> = ({ t, f }) => {
  if (!phoneVis(t)) return null;
  const [x, y] = phoneOf(f), d = f.flip ? -1 : 1, lit = phoneLit(t), dying = t >= 326 && t < 330 ? 0.5 + 0.5 * Math.sin(t * 3) : 1;
  const dead = t >= 330 && t < 333 ? 1 - (t - 330) / 3 : 0;
  return (
    <g>
      {lit > 0 && <circle cx={x - d * 8} cy={y - 8} r={34} fill="url(#c3-pglow)" opacity={0.55 * dying} style={{ mixBlendMode: "screen" }} />}
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-18 * d).toFixed(1)})`}>
        <rect x={-6.5} y={-11} width={13} height={22} rx={2.5} fill="#16181d" stroke="#3a3e46" strokeWidth={1} />
        <rect x={-5} y={-9.5} width={10} height={19} rx={1.5} fill={lit ? PHONE_GLOW : "#0c0d10"} opacity={lit ? dying : 1} />
        {dead > 0 && <rect x={-5} y={-0.8} width={10} height={1.6} fill="#ffffff" opacity={dead} />}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- water dripping off a soaked body
const Drips: React.FC<{ t: number; srcs: V[]; seed: number; op?: number }> = ({ t, srcs, seed, op = 1 }) => (
  <g fill="#cfd8e2">
    {srcs.map((p, i) => {
      const per = 9 + 5 * hash(seed + i * 3.1), a = (t + hash(seed * 7 + i) * per) % per;
      if (a > 8) return null;
      return <ellipse key={i} cx={p[0]} cy={p[1] + 3 + 0.9 * a * a} rx={1.6} ry={3} opacity={op * 0.75 * (1 - a / 8)} />;
    })}
  </g>
);
const dripSrcs = (f: FigG): V[] => {
  const J = figJoints(f);
  return [[J.head[0], J.head[1] + J.headR * 0.9], J.elbowN, J.handN, J.handF, [J.head[0] - J.headR * 0.6, J.head[1] + J.headR * 0.6]];
};

// ================================================================ exports: the road
const lumM = (c: [number, number, number], gain: number, off: number) =>
  [0, 1, 2].map((i) => `${(c[i] * 0.3 * gain).toFixed(3)} ${(c[i] * 0.59 * gain).toFixed(3)} ${(c[i] * 0.11 * gain).toFixed(3)} 0 ${(c[i] * off).toFixed(3)}`).join(" ") + " 0 0 0 1 0";
/** rendered by WindowPeople and RoadCast (identical copies: either order works) */
const CastDefs: React.FC = () => (
  <defs>
    <filter id="c3-grey" x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
      <feColorMatrix type="matrix" values={lumM([0.6, 0.62, 0.66], 1, 0)} />
    </filter>
    <filter id="c3-greyw" x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
      <feColorMatrix type="matrix" values={lumM([0.42, 0.43, 0.46], 1, 0.01)} />
    </filter>
    <filter id="c3-refl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={2.5} /></filter>
    <radialGradient id="c3-pglow"><stop offset="0" stopColor={PHONE_GLOW} stopOpacity={0.9} /><stop offset="0.4" stopColor={PHONE_GLOW} stopOpacity={0.3} /><stop offset="1" stopColor={PHONE_GLOW} stopOpacity={0} /></radialGradient>
    <radialGradient id="c3-flash"><stop offset="0" stopColor="#ffffff" stopOpacity={1} /><stop offset="0.3" stopColor="#ffffff" stopOpacity={0.45} /><stop offset="1" stopColor="#ffffff" stopOpacity={0} /></radialGradient>
    <linearGradient id="c3-reflg" gradientUnits="userSpaceOnUse" x1={0} y1={FLOOR_Y} x2={0} y2={FLOOR_Y + 240}>
      <stop offset="0" stopColor="#fff" stopOpacity={1} /><stop offset="1" stopColor="#fff" stopOpacity={0} />
    </linearGradient>
    <mask id="c3-reflm" maskUnits="userSpaceOnUse" x={-400} y={FLOOR_Y} width={2000} height={300}><rect x={-400} y={FLOOR_Y} width={2000} height={300} fill="url(#c3-reflg)" /></mask>
  </defs>
);
const Grey: React.FC<{ f: FigG }> = ({ f }) => <g filter="url(#c3-grey)"><FigureSD f={f} /></g>;

/** the road people: the hero, the PARTY FRIEND (taxi beat), the QUIET ONE; plus held props (phone, jumper cables) */
export const RoadCast: React.FC<{ t: number }> = ({ t }) => {
  const hero = heroFig(t);
  const q = t >= 344 ? quietFig(t) : null;
  const pf = t >= PARTY_VIS[0] && t <= PARTY_VIS[1] ? partyFig(t) : null;
  const soaked = sm(60, 90, t);
  // the quiet one is a step behind the hero line (depth) once he reaches the car: drawn first then
  const qBehind = q !== null && t >= 370;
  const people = (
    <>
      {q && qBehind && <Grey f={q} />}
      {pf && <Grey f={pf} />}
      <FigureSD f={hero} />
      {q && !qBehind && <Grey f={q} />}
    </>
  );
  return (
    <g>
      <CastDefs />
      {/* reflections on the wet road */}
      <g mask="url(#c3-reflm)" opacity={0.16}>
        <g filter="url(#c3-refl)" transform={`translate(0 ${2 * FLOOR_Y}) scale(1 -1)`}>{people}</g>
      </g>
      {q && <ShadowSD f={q} />}
      {pf && <ShadowSD f={pf} />}
      <ShadowSD f={hero} />
      {q && qBehind && <Grey f={q} />}
      {pf && <Grey f={pf} />}
      {pf && <PartyPhone t={t} f={pf} />}
      <FigureSD f={hero} />
      <HeroPhone t={t} f={hero} />
      {q && !qBehind && <Grey f={q} />}
      {q && <Cables t={t} q={q} />}
      {soaked > 0 && <Drips t={t} srcs={dripSrcs(hero)} seed={3} op={soaked} />}
      {q && t > 384 && <Drips t={t} srcs={dripSrcs(q)} seed={11} op={sm(384, 400, t)} />}
    </g>
  );
};

/** heads (world) for the HUD bubbles; null when not visible */
export const heads = (t: number): { hero: { x: number; y: number; r: number } | null; party: { x: number; y: number; r: number } | null } => ({
  hero: headOf(heroFig(t)),
  party: t >= 270 && t <= 312 ? headOf(partyFig(t)) : null,
});
/** the hero's phone (world) for the text bubble start */
export const phoneAt = (t: number): { x: number; y: number } => { const [x, y] = phoneOf(heroFig(t)); return { x, y }; };

// ================================================================ THE WINDOWS
// Each person is built at full figure scale in a window-local frame: root x around the window's cx, feet on FLOOR_Y; the
// group is then scaled by WIN.s about (cx, FLOOR_Y) -> (cx, sill). Furniture they touch (beds, desk, chair, monitor, phone,
// controller, the QUIET ONE's light switch) is drawn here so the contact is exact; WORLD draws the room light + walls.
const WIN_BY = Object.fromEntries(WINDOWS.map((w) => [w.id, w])) as Record<WinId, (typeof WINDOWS)[number]>;
const FY = FLOOR_Y;

// ---- BEST FRIEND: in bed. WORLD's bed (window px): mattress x0+29..x0+163, top sill-16, pillow at x0+49 -> window-local
//      (x2 about cx): mattress top FY-32, pillow cx-112. Knees up while on his back (the bed is short), curled after rolling.
const BEST = WIN_BY.BEST, B_MT = FY - 32, B_HEAD_X = BEST.cx - 112, B_ROOT = B_HEAD_X + 300;
const B_PHONE_BED: V = [BEST.cx - 60, B_MT - 4], B_PHONE_DROP: V = [BEST.cx - 10, B_MT - 3];
/** lying on his back (rot -90: local +x = up toward the ceiling, local +y = toward his feet, world +x) */
const bestFig = (t: number): FigG => {
  const reach = sm(71, 75, t), lift = sm(75, 80, t), drop = sm(90, 92.5, t), b = breath(t, 31, 0.07);
  const yb = B_MT - 11;
  if (t < 98) {
    const p: PoseX = { hip: [b * 0.8, -H], lean: 0, head: 10 + 18 * lift * (1 - drop), hN: [0, 0], hF: [4, AR - 6], fN: [0, -72], fF: [0, -66], kN: [84, -124], kF: [78, -122], elbow: 1 };
    const sh = shOf(p);
    // world -> local for this lying frame: lx = -(wy - y)/s, ly = (wx - x)/s
    const wl = (w: V): V => [-(w[1] - yb) / S, (w[0] - B_ROOT) / S];
    const side: V = [sh[0] + 4, sh[1] + AR - 6], up: V = [sh[0] + 72, sh[1] - 8];
    let hN = lerpV(side, wl(B_PHONE_BED), reach * (1 - lift));
    hN = lerpV(hN, up, lift);
    hN = lerpV(hN, side, drop);
    const prep = sm(93, 98, t); // the far arm swings over, the hip lifts (the blanket heaves)
    const q = hands({ ...p, hip: [p.hip[0] + 10 * prep, p.hip[1]] }, hN, lerpV([sh[0] + 4, sh[1] + AR - 6], [sh[0] + 90, sh[1] + 30], prep), [40, 30], [30, 40]);
    return { ...mk({ x: B_ROOT, pose: q, flip: false }), rot: -90, y: yb, noShadow: true };
  }
  // turned over (face down: flip + rot 90 keeps the head on the pillow), knees bent (calves up under the blanket), the near
  // arm under the pillow, asleep
  const p: PoseX = { hip: [b * 1.2, -H + 4], lean: 0, head: 4, hN: [0, 0], hF: [0, 0], fN: [-46, -62], fF: [-36, -70], kN: [8, -96], kF: [6, -100], elbow: 1 };
  const sh = shOf(p), settle = 1 - sm(98, 104, t);
  const q = hands(p, [sh[0] - 22 - 20 * settle, sh[1] - 50], [sh[0] - 6, sh[1] + AR - 10], [-30, -10], [-10, 50]);
  return { ...mk({ x: B_ROOT, pose: q, flip: true }), rot: 90, y: yb + 2 * settle, noShadow: true };
};
const BestWin: React.FC<{ t: number }> = ({ t }) => {
  const f = bestFig(t), J = figJoints(f);
  const holding = t >= 75 && t < 91;
  const buzz = t >= 70 && t < 75 ? Math.sin(t * 6) * 1.5 : 0;
  const lit = t >= 70 && t < 92 ? 1 : t < 98 && t >= 92 ? 1 - (t - 92) / 6 : 0;
  const ph: V = holding ? [J.handN[0], J.handN[1] - 4] : t >= 91 && t < 93 ? lerpV(J.handN, B_PHONE_DROP, u(t, 91, 93)) : t < 75 ? B_PHONE_BED : B_PHONE_DROP;
  // the blanket over the body (shoulders to feet), tenting over the knees, heaving during the roll (93-105), breathing after
  const heave = Math.sin(Math.PI * u(t, 93, 105)) * 22, br = breath(t, 33, 0.07) * 2;
  const xs = [J.footN[0], J.footF[0], J.kneeN[0], J.kneeF[0], J.hip[0]];
  const xR = Math.max(...xs) + 14, top = (p: V) => Math.min(p[1], B_MT - 8) - 14;
  const kneeTop = Math.min(top(J.kneeN), top(J.kneeF));
  const n = (v: number) => v.toFixed(1);
  const hx = J.hip[0], shx = J.shoulder[0] + 20, ht = top(J.hip) - heave - br, st = top(J.shoulder) - heave * 0.6 - br;
  const kx = (J.kneeN[0] + J.kneeF[0]) / 2;
  const blanket = `M${n(xR + 6)} ${B_MT + 4} L${n(xR)} ${n(Math.min(top(J.footN), B_MT - 20))} Q${n(kx + 10)} ${n(kneeTop - 8)} ${n(kx)} ${n(kneeTop)} ` +
    `Q${n((kx + hx) / 2)} ${n(Math.min(kneeTop, ht) + 4)} ${n(hx)} ${n(ht)} Q${n((hx + shx) / 2)} ${n(Math.min(ht, st) - 2)} ${n(shx)} ${n(st)} L${n(shx - 6)} ${B_MT + 4} Z`;
  return (
    <g>
      <g filter="url(#c3-greyw)">
        <FigureSD f={f} />
        <path d={blanket} fill="#a9adb5" stroke="#a9adb5" strokeWidth={10} strokeLinejoin="round" />
        <path d={blanket} fill="none" stroke="#6d7179" strokeWidth={3} strokeLinejoin="round" opacity={0.6} />
      </g>
      <g transform={`translate(${n(ph[0] + buzz)} ${n(ph[1])})`}>
        {lit > 0.01 && <ellipse cx={0} cy={holding ? 22 : -4} rx={60} ry={42} fill="url(#c3-pglow)" opacity={0.7 * lit} style={{ mixBlendMode: "screen" }} />}
        <rect x={-13} y={-4} width={26} height={9} rx={3} fill="#15171b" />
        {lit > 0.01 && <rect x={-11} y={holding ? 3 : -3} width={22} height={3} rx={1.5} fill={PHONE_GLOW} opacity={lit} />}
      </g>
    </g>
  );
};

// ---- PARTY FRIEND: dancing, arms up; stops 222, walks out right, gone from PARTY_LEAVES_WINDOW (WORLD keeps 2 silhouettes)
const PARTYW = WIN_BY.PARTY;
const P_DANCE = (t: number, seed: number): PoseX => {
  const bt = (t / 11) * 2 * Math.PI + seed, s1 = Math.sin(bt), s2 = Math.sin(bt / 2);
  return {
    hip: [8 * s2, -H + 8 + 7 * Math.abs(s1)], lean: 5 * s2, head: -10 + 8 * s1,
    hN: armAt(164 + 14 * s1, 12 + 10 * Math.abs(s2)), hF: armAt(150 - 16 * Math.sin(bt + 1), 26), fN: [16 + 8 * s2, -8 * Math.max(0, s1)], fF: [-16 + 8 * s2, -8 * Math.max(0, -s1)], elbow: 1,
  };
};
const P_STAND_W = (t: number): PoseX => { const b = breath(t, 41, 0.2); return { hip: [0, -H + 4 + b], lean: 6, head: 20, hN: [10, AR - 8], hF: [-4, AR - 8], fN: [14, 0], fF: [-14, 0], elbow: 1 }; };
const partyWinPh: Ph[] = [
  [0, at(PARTYW.cx - 24, false, (t) => P_DANCE(t, 0), S)],
  [220, at(PARTYW.cx - 24, false, P_STAND_W, S), 5],
  [225, mover(225, PARTY_LEAVES_WINDOW, PARTYW.cx - 24, PARTYW.cx + 250, G_BRISK, false, S, ease.in), 3],
];
const PartyWin: React.FC<{ t: number }> = ({ t }) => {
  if (t >= PARTY_LEAVES_WINDOW) return null;
  return <g filter="url(#c3-greyw)"><FigureSD f={figAt(partyWinPh, t, { noShadow: true })} /></g>;
};

// ---- GROUP CHAT at WORLD's low desk (window px: top sill-28 from cx-6, monitor cx+18..cx+76) -> window-local desk top FY-56
//      from cx-12, monitor centre ~(cx+94, FY-112). He sits low on a gaming chair left of it; 117-128 a thumb tap (122).
const GROUP = WIN_BY.GROUP, G_X = GROUP.cx - 104, G_SEAT = 62;
const G_PHONE: V = [GROUP.cx - 2, FY - 58];
const groupFig = (t: number): FigG => {
  const b = breath(t, 51, 0.12), intense = Math.sin(t * 0.07) * 0.5 + 0.5, jit = Math.sin(t * 1.3) * 2 + Math.sin(t * 2.1) * 1.2;
  const tap = sm(117, 120, t) * (1 - sm(125, 128, t)), dip = pulse(t, 122, 1, 2) * 8;
  const p: PoseX = { hip: [0, -G_SEAT - 6], lean: 26 + 6 * intense + 10 * tap + b, head: 14 + 4 * intense, hN: [0, 0], hF: [0, 0], fN: [80, 0], fF: [68, 0], kN: [80, -128], kF: [70, -128], elbow: 1 };
  const sh = shOf(p), pad: V = [sh[0] + 56 + jit * 0.4, sh[1] + 50 + jit];
  const phL = toL(G_PHONE[0], G_PHONE[1] - 6 + dip, G_X, false);
  return { ...mk({ x: G_X, pose: hands(p, lerpV([pad[0] + 4, pad[1] - 2], phL, tap), [pad[0] - 4, pad[1] + 4], [20, 60], [14, 64]), flip: false }), seat: G_SEAT, noShadow: true };
};
const GroupWin: React.FC<{ t: number }> = ({ t }) => {
  const f = groupFig(t), hf = figJoints(f).handF;
  const pLit = t >= 118 && t < 132 ? 1 - u(t, 126, 132) : 0;
  return (
    <g>
      <g filter="url(#c3-greyw)">
        <FigureSD f={f} />
        {/* the controller in his hands + the phone on the desk */}
        <rect x={hf[0] - 6} y={hf[1] - 12} width={30} height={14} rx={6} fill="#1d1f24" />
        <rect x={G_PHONE[0] - 12} y={G_PHONE[1] - 3} width={24} height={4} rx={1.5} fill="#15171b" />
      </g>
      {pLit > 0.01 && <ellipse cx={G_PHONE[0]} cy={G_PHONE[1] - 6} rx={34} ry={20} fill="url(#c3-pglow)" opacity={0.8 * pLit} style={{ mixBlendMode: "screen" }} />}
    </g>
  );
};

// ---- QUIET ONE on WORLD's low bed corner (window px x1-59..x1-15, top sill-12 -> window-local cx+32..cx+120, top FY-24),
//      facing into the room (left). Sees his phone ~70, sits up and looks at it (still, thinking) 70-200, stands 200-212,
//      reaches the light switch (left wall) at 214; after QUIET_OFF the room is dark: he leaves left (barely visible).
const QW = WIN_BY.QUIET, Q_MT = FY - 24, Q_SIT_X = QW.cx + 76, Q_STAND_X = QW.cx + 34, Q_SEAT = (FY - Q_MT) / S;
const Q_SWITCH: V = [QW.cx - 66, FY - 226];
const Q_PHONE_BED: V = [QW.cx + 104, Q_MT - 4];
const P_QSIT = (t: number): PoseX => {
  const b = breath(t, 61, 0.09);
  const see = sm(70, 74, t), up = sm(74, 84, t), think = sm(176, 190, t), lower = sm(194, 200, t);
  const p: PoseX = {
    hip: [0, -Q_SEAT - 6], lean: 34 + 6 * see - 26 * up + b * 0.6, head: 40 + 10 * see - 6 * up - 24 * think * (1 - lower) + b,
    hN: [0, 0], hF: [0, 0], fN: [96, 0], fF: [84, 0], kN: [76, -150], kF: [66, -150], elbow: 1,
  };
  const sh = shOf(p), knees: V = [96, -112], held: V = [sh[0] + 40, sh[1] + 62];
  const bed = toL(Q_PHONE_BED[0], Q_PHONE_BED[1], Q_SIT_X, true);
  const scroll = t > 140 && t < 152 ? Math.max(0, Math.sin((t - 140) * 0.5)) * 3 : 0;
  let hN = lerpV(knees, bed, sm(71, 75, t) * (1 - up));
  hN = lerpV(hN, [held[0] + scroll, held[1] - scroll], up);
  hN = lerpV(hN, [sh[0] + 30, sh[1] + 96], lower);
  return hands(p, hN, lerpV([knees[0] - 6, knees[1] + 4], [held[0] - 6, held[1] + 6], up * (1 - lower)), [24, 64], [18, 66]);
};
const P_QSWITCH = (t: number): PoseX => {
  const b = breath(t, 62, 0.2), click = pulse(t, 215, 1, 3);
  const p: PoseX = { hip: [2, -H + 4 + b], lean: 6, head: -4, hN: [0, 0], hF: [0, 0], fN: [16, 0], fF: [-14, 0], elbow: 1 };
  const sh = shOf(p), sw = toL(Q_SWITCH[0] + 4, Q_SWITCH[1] + 2 + click * 4, Q_STAND_X, true);
  return hands(p, lerpV([sh[0] + 20, sh[1] + 110], sw, sm(206, 213, t)), [sh[0] - 4, sh[1] + AR - 8], [40, 20], [0, 70]);
};
const quietWinPh: Ph[] = [
  [0, at(Q_SIT_X, true, P_QSIT, S)],
  [200, at(Q_STAND_X, true, P_QSWITCH, S), 9],
  [218, mover(218, 236, Q_STAND_X, QW.cx - 220, G_SLOW, true, S, ease.inOut), 4],
];
const QuietWin: React.FC<{ t: number }> = ({ t }) => {
  if (t > 238) return null;
  const off = t >= T.QUIET_OFF, f = figAt(quietWinPh, t, { stripes: 0.6, noShadow: true }), J = figJoints(f);
  const held = t >= 76 && t < 198, lit = t >= 70 && t < 198;
  const ph: V = held ? [J.handN[0], J.handN[1] - 4] : Q_PHONE_BED;
  const sw = t >= 215;
  return (
    <g opacity={off ? 0.14 : 1}>
      <g filter="url(#c3-greyw)">
        {/* the light switch */}
        <rect x={Q_SWITCH[0] - 7} y={Q_SWITCH[1] - 11} width={14} height={22} rx={2} fill="#d7d9de" stroke="#6b6f77" strokeWidth={1.5} />
        <rect x={Q_SWITCH[0] - 2.5} y={Q_SWITCH[1] + (sw ? 1 : -7)} width={5} height={7} rx={1} fill="#7d818a" />
        <FigureSD f={f} />
      </g>
      {!off && (held || t < 76) && (
        <g transform={`translate(${ph[0].toFixed(1)} ${ph[1].toFixed(1)})`}>
          {lit && <ellipse cx={6} cy={-14} rx={50} ry={40} fill="url(#c3-pglow)" opacity={0.75} style={{ mixBlendMode: "screen" }} />}
          <rect x={-6} y={-10} width={12} height={20} rx={2} fill="#15171b" transform="rotate(30)" />
          {lit && <rect x={-4.5} y={-8.5} width={9} height={17} rx={1.5} fill={PHONE_GLOW} transform="rotate(30)" />}
        </g>
      )}
    </g>
  );
};

const WinClip: React.FC<{ id: WinId; children: React.ReactNode }> = ({ id, children }) => {
  const w = WIN_BY[id];
  return (
    <g clipPath={`url(#c3-clip-${id})`}>
      <g transform={`translate(${w.cx} ${w.sill}) scale(${WIN.s}) translate(${-w.cx} ${-FY})`}>{children}</g>
    </g>
  );
};
/** the four friends inside their windows (small scale, drawn inside the window rects; occluded by window frames is fine) */
export const WindowPeople: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <defs>
      {WINDOWS.map((w) => (
        <clipPath key={w.id} id={`c3-clip-${w.id}`} clipPathUnits="userSpaceOnUse"><rect x={w.cx - w.w / 2} y={w.top} width={w.w} height={w.sill - w.top} /></clipPath>
      ))}
    </defs>
    <CastDefs />
    <WinClip id="BEST"><BestWin t={t} /></WinClip>
    <WinClip id="PARTY"><PartyWin t={t} /></WinClip>
    <WinClip id="GROUP"><GroupWin t={t} /></WinClip>
    <WinClip id="QUIET"><QuietWin t={t} /></WinClip>
  </g>
);
