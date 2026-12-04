// YOU'RE NOT BEHIND (garage). CAST-B: the big garage (930-1275) and the street (1275-1350). Pure function of t.
// Body acting = phases (play/mixSt from rig.ts); hands that touch something (the stair rail, the hood edge, the wrench on the bolt,
// the ignition, the car door, the tyres, the key) are POST-SNAPPED to world targets with smooth weights. The stairs: a step-over gait
// whose feet land on SETS-B's treads (stairAt(i/12)); the root sits under the LOWER foot and Fig.y is overridden.
//   garage: 944-986 Tom hurries in behind his towed car · 986-1012 flings both arms at the smoking hood · 1012-1040 waves overhead
//   ("CAN ANYONE FIX THIS?"), turns to the back bays and back · mech (930) is bent over a tyre, straightens, turns, 1045 POINTS UP ·
//   1040 HE stands in the glass office, 1052 out through the door, along the deck to the stair head, 1064-1108 down the stairs (near
//   hand sliding on the rail, the far hand wiping with the rag) · 1098 Tom freezes, a small step back · 1112 HE steps to the hood ·
//   1126 rag into the back pocket, wrench out · 1136 bows, lifts the hood · 1150-1166 one hard pull on the wrench · 1166 steps back as it
//   ROARS (Tom flinches) · 1172 wrench into the pocket · 1178 walks to the driver window · 1197 pulls Tom's GOLD key out of the
//   ignition · 1200 pivots, presses the hood shut (1205-1215) · 1215 turns to Tom, underhand toss 1221 · 1233 Tom fumbles it, clutches
//   it at 1239 · 1250 HE walks back and climbs the stairs.
//   street: HE walks to the classic, hand on the door, ducks in (hidden from IN_CAR; cars.tsx draws him in the window); Tom stands
//   in the doorway with the key, head following the car, shoulders dropping.
import React from "react";
import { D2R, V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { armAt } from "../../kit/hero";
import { AR, Fig, G_ANGRY, G_WALK, H, P_FOLD, P_POINT, P_STAND, P_STARTLE, Ph, PoseX, SCALE, St, at, breath, elb, figJoints, finalize, mixSt, mover, play, pulse, pulses, shOf, sm, trem } from "./rig";
import { A, B, FLOOR_Y, GOLD, INK, SceneId, Who } from "./tl";
import { IN_CAR, doorPoint, hoodEdgePoint, hoodPoint, sportsAt } from "./cars";
import { stairAt } from "./setsB";

const S = SCALE.man, G = A.garage, STR = A.street;
const sOf = (depth = 0) => S * (1 - 0.08 * depth);
const yOf = (depth = 0) => FLOOR_Y - 30 * depth;

// ================================================================ world <-> local helpers
type Look = Pick<Fig, "tone" | "outfit">;
const HERO_LOOK: Look = { tone: "white" };             // same hero as CAST-A (plain white); the rag rides in his back pocket
const TOM_LOOK: Look = { tone: "grey", outfit: "suit" };
const MECH_LOOK: Look = { tone: "grey", outfit: "overalls" };
type Act = { st: St; y: number; s: number; op?: number };
const mk = (a: Act, z: number, look: Look): Fig => {
  const f = finalize("man", a.st, 0, z);
  return { ...f, y: a.y, op: a.op ?? 1, ...look };
};
const dOf = (st: St) => (st.flip ? -1 : 1);
const shW = (st: St, y0: number, s: number): V => { const sh = shOf(st.pose); return [st.x + dOf(st) * s * sh[0], y0 + s * sh[1]]; };
/** snap the near (N) / far (F) hand toward world points with weights */
const reach = (a: Act, N: V | null, wN: number, F: V | null = null, wF = 0): Act => {
  if ((!N || wN <= 0) && (!F || wF <= 0)) return a;
  const sh = shW(a.st, a.y, a.s), d = dOf(a.st);
  const loc = (w: V): V => [(w[0] - sh[0]) / (d * a.s), (w[1] - sh[1]) / a.s];
  const p: PoseX = { ...a.st.pose };
  if (N && wN > 0) { p.hN = lerpV(p.hN, loc(N), clamp(wN)); p.eN = undefined; }
  if (F && wF > 0) { p.hF = lerpV(p.hF, loc(F), clamp(wF)); p.eF = undefined; }
  return { ...a, st: { ...a.st, pose: p } };
};
/** turn the head toward a world point (k = blend) */
const lookAt = (a: Act, w: V | null, k = 1, gain = 0.75): Act => {
  if (!w || k <= 0) return a;
  const sh = shW(a.st, a.y, a.s), d = dOf(a.st), hy = sh[1] - 36 * a.s;
  const fx = Math.max(30, (w[0] - sh[0]) * d), up = hy - w[1];
  const h = clamp(-gain * (Math.atan2(up, fx) / D2R) - a.st.pose.lean, -50, 58);
  return { ...a, st: { ...a.st, pose: { ...a.st.pose, head: lerp(a.st.pose.head, h, clamp(k)) } } };
};
const flat = (st: St, depth = 0, op = 1): Act => ({ st, y: yOf(depth), s: sOf(depth), op });
/** weight window: 0 before a, 1 from b to c, 0 after d */
const win = (t: number, a: number, b: number, c: number, d: number) => (t <= a || t >= d ? 0 : t < b ? ease.inOut((t - a) / (b - a)) : t <= c ? 1 : 1 - ease.inOut((t - c) / (d - c)));
const headOf = (f: Fig | null): V | null => (f ? figJoints(f).head : null);

// ================================================================ Tom's car points (cars.tsx)
const hingeW = (t: number): V => { const c = sportsAt("garage", t); return [c.x + 100 * c.s, c.y - 113 * c.s]; };
/** where a hand presses the hood shut: a bit past its middle */
const hoodMid = (t: number): V => lerpV(hingeW(t), hoodEdgePoint("garage", t), 0.6);
const BOLT: V = hoodPoint("garage", 1150);
const IGNITION: V = (() => { const c = sportsAt("garage", 1190); return [c.x + 62, c.y - 122] as V; })();  // through the driver window
const WR_L = 64;                                   // wrench length (bolt -> grip)
const FENDER: V = (() => { const c = sportsAt("garage", 1150); return [c.x + 252, c.y - 84] as V; })();  // the far hand braces on the nose
/** wrench angle on the bolt (world, rad): set at -62 deg, one hard pull to +16 deg */
const wrenchA = (t: number) => (-62 + 78 * ease.inOut(clamp((t - 1155) / 9))) * D2R;
const gripPt = (t: number): V => { const a = wrenchA(t); return [BOLT[0] + WR_L * Math.cos(a), BOLT[1] + WR_L * Math.sin(a)]; };

// ================================================================ the stairs (step-over gait on SETS-B's 12 treads)
const N_ST = 12;
const [SX0, SY0] = G.stairTop, [SX1, SY1] = G.stairBottom;
/** foot spot on tread i: 0 = the top landing edge, N_ST = the floor at the bottom, N_ST+1 = beside it (the trailing foot comes down) */
const spot = (i: number): V => (i <= 0 ? [SX0 - 24 * i, SY0] : i > N_ST ? [SX1 + 22, SY1] : stairAt(i / N_ST));
const lineY = (q: number) => lerp(SY0, SY1, clamp(q / N_ST));
/** the near handrail (SETS-B: tread point + (-74, -150)), as a world y for a world x */
const railY = (x: number) => SY0 - 150 + ((SX0 - 74 - x) / (SX0 - SX1)) * (SY1 - SY0);
/** par 1 = near foot (odd treads), 0 = far foot (even treads); p = treads descended (continuous) */
const stairFoot = (par: number, p: number): V => {
  const k = Math.ceil(p - 1e-6);
  if ((((k % 2) + 2) % 2) !== par) return spot(k - 1);
  const v = clamp((p - (k - 1) - 0.12) / 0.8), e = ease.inOut(v), a = spot(k - 2), b = spot(k);
  return [lerp(a[0], b[0], e), lerp(a[1], b[1], e) - 22 * Math.sin(Math.PI * v)];
};
type Upper = { lean: number; head: number; hN: V; hF: V };
const stairAct = (p: number, flip: boolean, up: Upper): Act => {
  const fN = stairFoot(1, p), fF = stairFoot(0, p);
  const dr = 14 * sm(0, 0.5, p) * (1 - sm(N_ST + 0.3, N_ST + 1, p));
  const hx = (fN[0] + fF[0]) / 2, hy = lineY(p - 0.5) - (H - 1 - dr) * S + 3 * S * Math.abs(Math.sin(Math.PI * p));
  const ry = Math.max(fN[1], fF[1]), d = flip ? -1 : 1;
  const L = (w: V): V => [(w[0] - hx) / (d * S), (w[1] - ry) / S];
  return { st: { x: hx, pose: { hip: L([hx, hy]), lean: up.lean, head: up.head, hN: up.hN, hF: up.hF, fN: L(fN), fF: L(fF), elbow: 1 }, flip }, y: ry, s: S };
};

// ================================================================ HE (white, the owner)
const wipeN = (t: number): V => [32 + 8 * Math.sin(t * 0.8), 54 + 5 * Math.cos(t * 0.8)];
const wipeF = (t: number): V => [24 + 3 * Math.sin(t * 0.8 + 2), 60];
const UP_DOWN = (t: number): Upper => ({ lean: 3, head: 16, hN: armAt(40, 30), hF: wipeF(t) });
const UP_CLIMB = (t: number): Upper => ({ lean: 10, head: 4, hN: armAt(10 + 14 * Math.sin(t * 0.7), 22), hF: armAt(-10 - 14 * Math.sin(t * 0.7), 22) });
const T_IN = 1040, T_WALK = 1052, T_TURN = 1060, T_ST0 = 1064, T_ST1 = 1108, T_UP0 = 1264, T_UP1 = 1268;
const HX = G.heroHood, XW = 604, KEY_TAKE = 1197, TOSS = 1221, CATCH = 1233, CLUTCH = 1239;

const P_WIPE = (t: number): PoseX => { const b = breath(t, 1); return { hip: [0, -H + 2 + b], lean: 4, head: 8, hN: wipeN(t), hF: wipeF(t), fN: [13, 0], fF: [-14, 0], elbow: 1 }; };
const P_OFFICE = (t: number): PoseX => ({ ...P_STAND(t, 4, 6), hN: wipeN(t), hF: wipeF(t) });
const P_TUCK = (t: number): PoseX => ({ hip: [2, -H + 4], lean: 8, head: 10, hN: [-30, 116], hF: [20, AR - 14], fN: [14, 0], fF: [-15, 0], elbow: 1 });
/** bows over the low nose (the far hand lifts the hood edge), rising a little as the hood goes up */
const P_AT_HOOD = (t: number): PoseX => { const b = breath(t, 2), k = sm(1140, 1150, t); return { hip: [-4, -H + 26 - 10 * k + b], lean: 48 - 12 * k, head: 22, hN: armAt(14, 40), hF: armAt(60, 20), fN: [24, 0], fF: [-26, 0], elbow: 1 }; };
/** set on the bolt (1150-1155, shoulders rise), then one hard pull (1155-1164: hips drop, shoulder dives into it) */
const P_PULL = (t: number): PoseX => {
  const k = ease.inOut(clamp((t - 1155) / 9)), set = sm(1150, 1155, t) * (1 - k), rel = sm(1164, 1168, t), e = k * (1 - rel);
  return { hip: [-8 + 4 * set, -H + 24 - 6 * set + 16 * e + trem(t, 1.4 * e, 3)], lean: 46 + 10 * e - 4 * set, head: 26, hN: armAt(30, 40), hF: armAt(40, 30), fN: [28, 0], fF: [-38, 0], elbow: 1 };
};
const P_PROUD = (t: number): PoseX => { const b = breath(t, 3); return { hip: [0, -H + 1 + b], lean: -5, head: -4, hN: armAt(6, 14), hF: armAt(-8, 12), fN: [14, 0], fF: [-18, 0], elbow: 1 }; };
const P_STOW = (t: number): PoseX => ({ hip: [2, -H + 3], lean: 6, head: 6, hN: [-30, 116], hF: armAt(-6, 12), fN: [14, 0], fF: [-15, 0], elbow: 1 });
const P_WINDOW = (t: number): PoseX => ({ hip: [-6, -H + 22], lean: 42, head: 24, hN: armAt(60, 20), hF: armAt(-6, 30), fN: [24, 0], fF: [-24, 0], elbow: 1 });
const P_CLOSE = (t: number): PoseX => { const k = sm(1205, 1214, t); return { hip: [-4, -H + 8 + 14 * k], lean: 14 + 30 * k, head: 22, hN: [14, 70], hF: armAt(110, 10), fN: [26, 0], fF: [-24, 0], elbow: 1 }; };
/** underhand toss: wind back 1215-1219, swing through 1219-1223 (release at TOSS), follow-through */
const P_TOSS = (t: number): PoseX => {
  const sw = -10 - 38 * sm(1215, 1219, t) + 150 * sm(1219, 1223, t) - 30 * sm(1224, 1232, t);
  return { hip: [0, -H + 3 - 2 * sm(1219, 1223, t)], lean: 4 - 6 * sm(1219, 1223, t), head: -4, hN: armAt(sw, 18), hF: armAt(-8, 14), fN: [20, 0], fF: [-18, 0], elbow: 1 };
};
const P_CALM = (t: number): PoseX => { const b = breath(t, 4); return { hip: [0, -H + 1 + b], lean: -2, head: -3 + 12 * pulse(t, 1244, 4, 9), hN: armAt(2, 12), hF: armAt(-6, 12), fN: [14, 0], fF: [-14, 0], elbow: 1 }; };

const heroMezz: Ph[] = [
  [T_IN, at(866, false, P_OFFICE, S)],      // in the glass office, wiping his hands
  [T_WALK, mover(T_WALK, T_TURN, 866, 950, G_WALK, false, S, ease.inOut, 0, (t, p) => ({ ...p, lean: 4, head: 10, hN: wipeN(t), hF: wipeF(t) })), 3],
  [T_TURN, (t) => stairAct(0, true, UP_DOWN(t)).st, 4],
];
const heroFloor: Ph[] = [
  [T_ST1, (t) => stairAct(N_ST + 1, true, { ...UP_DOWN(t), hN: wipeN(t) }).st],
  [1112, at(HX, true, P_WIPE, S), 10],        // one step out from the stair foot to the hood
  [1126, at(HX, true, P_TUCK, S), 7],         // rag into the back pocket, wrench out
  [1134, at(HX, true, P_AT_HOOD, S), 7],      // bows over the nose, lifts the hood
  [1150, at(HX, true, P_PULL, S), 4],
  [1166, at(HX + 32, true, P_PROUD, S), 5],   // steps back as it ROARS
  [1172, at(HX + 32, true, P_STOW, S), 5],    // wrench into the pocket
  [1178, mover(1178, 1192, HX + 32, XW, G_WALK, true, S), 4],
  [1192, at(XW, true, P_WINDOW, S), 4],       // into the window: the key
  [1200, at(XW - 6, false, P_CLOSE, S), 5],   // pivots to the hood, presses it shut
  [1214, at(XW - 6, true, P_TOSS, S), 4],
  [1228, at(XW - 6, true, P_CALM, S), 8],
  [1250, mover(1252, T_UP0, XW - 6, 748, G_WALK, false, S, ease.inOut, 0, (t, p) => ({ ...p, head: 4 })), 5],
];
const pDown = (t: number) => (N_ST + 1) * clamp((t - T_ST0) / (T_ST1 - T_ST0));
const pUp = (t: number) => Math.max(0, N_ST + 1 - (t - T_UP1) / 3.8);
const TOM_EST: V = [G.tomOut + 20, 1000];

const heroGarage = (t: number): Act | null => {
  if (t < T_IN) return null;
  if (t < T_ST0) return { st: play(t, heroMezz, S), y: G.officeFloorY, s: S, op: sm(T_IN, T_IN + 5, t) };
  if (t < T_ST1) {
    // down the stairs: near hand sliding on the rail just ahead, the far hand wiping with the rag, eyes down on Tom
    const a = stairAct(pDown(t), true, UP_DOWN(t)), hx = a.st.x - 64;
    return lookAt(reach(a, [hx, railY(hx)], sm(T_ST0, T_ST0 + 4, t) * (1 - sm(T_ST1 - 6, T_ST1, t))), TOM_EST, 0.6);
  }
  if (t >= T_UP1) { const a = stairAct(pUp(t), false, UP_CLIMB(t)), hx = a.st.x + 10; return reach(a, [hx, railY(hx - 74) + 0], 0); }
  let a: Act = flat(play(Math.min(t, T_UP0), heroFloor, S));
  if (t > T_UP0) a = flat(mixSt(a.st, stairAct(N_ST + 1, false, UP_CLIMB(t)).st, sm(T_UP0, T_UP1, t), S));
  // eyes: Tom while Tom talks / while HE talks
  a = lookAt(a, TOM_EST, win(t, 1108, 1114, 1128, 1134) + win(t, 1214, 1220, 1248, 1254));
  // hands on the world
  a = reach(a, null, 0, hoodEdgePoint("garage", t), win(t, 1135, 1140, 1149, 1153));
  a = reach(a, gripPt(t), win(t, 1147, 1152, 1164, 1168), FENDER, win(t, 1149, 1153, 1164, 1168));
  const out = sm(KEY_TAKE, KEY_TAKE + 4, t);
  a = reach(a, [IGNITION[0] + 24 * out, IGNITION[1] - 10 * out], win(t, 1191, 1195, KEY_TAKE + 1, KEY_TAKE + 5));
  a = reach(a, null, 0, hoodMid(t), win(t, 1201, 1205, 1213, 1217));
  return a;
};

// ================================================================ TOM (grey, suit)
const TX = G.tomOut;
const P_FRANTIC_A = (t: number): PoseX => {
  const j = Math.abs(Math.sin((Math.PI * (t - 985)) / 8));
  return { hip: [4 + 6 * j, -H + 8 - 2 * j], lean: 10 + 9 * j, head: -6 - 4 * j, hN: armAt(66 + 24 * j, 16), hF: armAt(52 + 24 * j, 28), fN: [30, 0], fF: [-28, 0], elbow: 1 };
};
const P_FRANTIC_B = (t: number): PoseX => {
  const w = Math.sin((2 * Math.PI * (t - 1012)) / 11);
  return { hip: [0, -H + 4 + 3 * Math.abs(w)], lean: -4, head: -16, hN: armAt(150 + 24 * w, 8), hF: armAt(148 - 24 * w, 8), fN: [24, 0], fF: [-24, 0], elbow: 1 };
};
const P_AKIMBO = (t: number): PoseX => { const b = breath(t, 5); return elb({ hip: [-2, -H + 2 + b], lean: -3, head: -10, hN: [8, 104], hF: [4, 102], fN: [18, 0], fF: [-18, 0], elbow: 1 }, [-46, 48], [-40, 50]); };
const P_JOLT = (t: number): PoseX => ({ hip: [-6, -H - 4], lean: -12, head: -16, hN: armAt(24, 30), hF: armAt(16, 34), fN: [18, 0], fF: [-20, 0], elbow: 1 });
const P_FREEZE = (t: number): PoseX => ({ hip: [-6, -H - 2 + trem(t, 0.8, 7)], lean: -8 + trem(t, 0.6, 8), head: -10, hN: armAt(-4, 6), hF: armAt(-10, 6), fN: [16, 0], fF: [-20, 0], elbow: 1 });
const P_CURIOUS = (t: number): PoseX => { const b = breath(t, 6); return { hip: [4, -H + 4 + b], lean: 14, head: 16, hN: armAt(6, 30), hF: armAt(-2, 30), fN: [24, 0], fF: [-18, 0], elbow: 1 }; };
/** palms up: forearms forward, pumping on "ONE MINUTE?" (1180) and "THAT'S IT?" (1197) */
const P_PALMS = (t: number): PoseX => {
  const k = pulses(t, [1180, 1197], 3, 9);
  return { hip: [2, -H - 2 + 2 * k], lean: 6 + 7 * k, head: 4, hN: armAt(10 + 8 * k, 84 + 12 * k), hF: armAt(4 + 8 * k, 90 + 12 * k), fN: [22, 0], fF: [-20, 0], elbow: 1 };
};
const P_READY = (t: number): PoseX => ({ hip: [0, -H + 4], lean: 4, head: 0, hN: armAt(52, 40), hF: armAt(44, 46), fN: [20, 0], fF: [-18, 0], elbow: 1 });
const P_CLUTCH = (t: number, slump = 0): PoseX => { const b = breath(t, 9); return elb({ hip: [0, -H + 3 + b + 6 * slump], lean: 6 + 6 * slump, head: 30, hN: [26, 54], hF: [30, 52], fN: [15, 0], fF: [-15, 0], elbow: 1 }, [-6, 64], [-2, 64]); };

const tomPh: Ph[] = [
  [930, mover(944, 986, -150, TX, G_ANGRY, false, S, ease.out)],
  [986, at(TX, false, P_FRANTIC_A, S), 5],
  [1012, at(TX, false, P_FRANTIC_B, S), 5],
  [1022, at(TX - 6, true, P_FRANTIC_B, S), 5],   // turns to the other bays: anyone?
  [1031, at(TX, false, P_FRANTIC_B, S), 5],
  [1040, at(TX, false, (t) => P_STAND(t, 2), S), 7],
  [1080, at(TX, false, P_AKIMBO, S), 10],         // impatient, watching the "owner" come down
  [1098, at(TX, false, P_JOLT, S), 3],            // recognises him
  [1102, at(TX - 26, false, P_FREEZE, S), 7],     // a small step back, stiff
  [1146, at(TX + 8, false, P_CURIOUS, S), 10],    // leans in to watch the wrench
  [B.ROAR, at(TX - 16, false, P_STARTLE, S), 3],  // flinches back at the ROAR
  [1177, at(TX + 34, false, P_PALMS, S), 8],      // "ONE MINUTE? THAT'S IT?"
  [1214, at(TX + 34, false, P_READY, S), 6],
  [CLUTCH, at(TX + 34, false, (t) => P_CLUTCH(t), S), 6],
  [1252, at(TX + 34, false, (t) => P_CLUTCH(t, 1), S), 16],
];
const tomBase = (t: number): Act => flat(play(t, tomPh, S));
/** where Tom's hands meet the key (in front of his chest), from his un-snapped pose */
const CATCH_PT: V = (() => { const a = tomBase(CATCH); const sh = shW(a.st, a.y, a.s); return [sh[0] + 74, sh[1] + 34] as V; })();

const tomGarage = (t: number, hero: Fig | null): Act => {
  let a = tomBase(t);
  const hh = headOf(hero);
  a = lookAt(a, [G.mech, 1010], win(t, 1038, 1043, 1048, 1052));
  a = lookAt(a, [G.officeDoor[0], G.officeDoor[1] - 90], win(t, 1048, 1054, 1062, 1068));
  a = lookAt(a, hh, win(t, 1062, 1068, 1146, 1152) * 0.8 + win(t, 1170, 1176, 1215, 1221) * 0.8 + sm(1254, 1266, t) * 0.7);
  a = lookAt(a, BOLT, win(t, 1146, 1152, 1166, 1169) * 0.8);
  const kp = keyPos(t);
  if (kp) {
    a = lookAt(a, kp, win(t, 1219, 1223, CLUTCH, CLUTCH + 6));
    const w = win(t, 1224, 1230, CLUTCH, CLUTCH + 5); // both hands chase the key
    a = reach(a, [kp[0] - 4, kp[1] + 6], w, [kp[0] + 8, kp[1] + 4], w);
  }
  return a;
};

// ================================================================ the key (GOLD fob)
let RELEASE: V | null = null;
const releasePt = (): V => { if (!RELEASE) RELEASE = figJoints(mk(heroGarage(TOSS)!, 0, HERO_LOOK)).handN; return RELEASE; };
/** world key position in the garage while it flies (null = in a hand or in the car) */
function keyPos(t: number): V | null {
  if (t < TOSS || t >= CLUTCH) return null;
  const R = releasePt(), C = CATCH_PT;
  if (t < CATCH) { const v = (t - TOSS) / (CATCH - TOSS); return [lerp(R[0], C[0], v), lerp(R[1], C[1], v) - 150 * Math.sin(Math.PI * v)]; }
  const v = (t - CATCH) / (CLUTCH - CATCH); // fumble: pops up off his fingers, comes back down into both hands
  return [C[0] - 10 * v, C[1] - 46 * Math.sin(Math.PI * v) + 8 * v];
}

// ================================================================ MECHANICS (grey, overalls)
const MX = G.mech, MX2 = 1004, TYRE1: V = [884, FLOOR_Y - 44], TYRE1_R = 44;
const tyre1Spin = (t: number) => (Math.min(t, 1030) - 930) * 7;
const P_BENT = (t: number): PoseX => ({ hip: [-10, -H + 22], lean: 48, head: 30, hN: armAt(60, 30), hF: armAt(30, 44), fN: [28, 0], fF: [-28, 0], elbow: 1 });
// faces Tom (left) the whole time: bent over a tyre, straightens on "CAN ANYONE FIX THIS?", points up, then steps back out of the
// stair's way and folds his arms
const mechPh: Ph[] = [
  [930, at(MX, true, P_BENT, S)],
  [1030, at(MX, true, (t) => P_STAND(t, 3), S), 7],
  [1045, (t) => ({ x: MX, pose: P_POINT(t, 80, 0.3 + 0.7 * pulse(t, 1050, 4, 16), 2), flip: true }), 5],
  [1060, (t) => ({ x: MX2, pose: P_POINT(t, 80, 0.3, 2), flip: true }), 10],          // backs out of the stair's way, still pointing
  [1078, at(MX2, true, (t) => P_FOLD(t, 3, 6 + 14 * pulse(t, 1172, 3, 10)), S), 10],  // arms folded; a knowing nod at the ROAR
];
const mechGarage = (t: number, hero: Fig | null): Act => {
  let a = flat(play(t, mechPh, S));
  // spinning the tyre: the near hand rides the top of the tyre and pushes it round
  const ph = (((t - 930) % 20) + 20) % 20 / 20, ang = (-60 - 70 * ease.inOut(ph < 0.6 ? ph / 0.6 : 1 - (ph - 0.6) / 0.4)) * D2R;
  a = reach(a, [TYRE1[0] + (TYRE1_R + 4) * Math.cos(ang), TYRE1[1] + (TYRE1_R + 4) * Math.sin(ang)], win(t, 900, 930, 1024, 1031), [TYRE1[0] + 30, TYRE1[1] + 10], win(t, 900, 930, 1022, 1029));
  a = lookAt(a, [880, 700], win(t, 1046, 1050, 1074, 1080), 0.9);
  a = lookAt(a, [TX, 1010], win(t, 1028, 1033, 1043, 1047));
  a = lookAt(a, headOf(hero) ?? [HX, 1000], win(t, 1070, 1080, 1160, 1166) * 0.7);
  return a;
};
// mech 2: right back (depth 1), rolls a tyre in from the right once the tow truck has gone, parks it, leans on it
const M2D = 1, M2S = sOf(M2D), M2Y = yOf(M2D), T2_R = 40, M2X0 = 1320, M2X1 = 1176, M2T0 = 1036, M2T1 = 1098;
const P_REST = (t: number): PoseX => { const b = breath(t, 11); return { hip: [0, -H + 3 + b], lean: 10, head: 6, hN: armAt(40, 20), hF: armAt(-10, 30), fN: [16, 0], fF: [-18, 0], elbow: 1 }; };
const m2Ph: Ph[] = [
  [900, mover(M2T0, M2T1, M2X0, M2X1, G_WALK, true, M2S, ease.out, 0, (t, p) => ({ ...p, lean: 34, head: 16, hip: [p.hip[0], p.hip[1] + 14] }), () => M2D)],
  [M2T1, (t) => ({ ...at(M2X1, true, P_REST, M2S)(t), depth: M2D }), 8],
];
const tyre2 = (t: number): { c: V; rot: number } => { const x = play(Math.min(t, M2T1), m2Ph, M2S).x; return { c: [x - 64, M2Y - T2_R], rot: ((M2X0 - x) / T2_R) * -57.3 }; };
const mech2 = (t: number): Act => {
  let a = flat(play(t, m2Ph, M2S), M2D);
  const ty = tyre2(t);
  a = reach(a, [ty.c[0] + 6, ty.c[1] - T2_R + 2], 1, [ty.c[0] + 20, ty.c[1] - T2_R + 8], win(t, 900, 930, M2T1 - 4, M2T1 + 4));
  a = lookAt(a, [700, 1150], win(t, B.ROAR, B.ROAR + 4, 1230, 1240) * 0.8);
  return a;
};
// mech 3: under the lifted car in bay 7 (cars.tsx Lift4 at x 120, base y 1262, scale 0.6): crouched, a work light up at the sump
const M3S = 0.6 * S, M3Y = 1262, M3X = 44;
const LAMP_AT = (t: number): V => [M3X + 40, 1120 + 2 * Math.sin(t * 0.21)];
const mech3 = (t: number): Act => {
  const st: St = { x: M3X, pose: { hip: [0, -H + 58], lean: 34, head: -26, hN: armAt(160, 10), hF: armAt(170, 10), fN: [30, 0], fF: [-28, 0], elbow: 1 }, flip: false, depth: 5 };
  let a: Act = { st, y: M3Y, s: M3S };
  const w = 1 - win(t, B.ROAR, B.ROAR + 6, 1215, 1225);  // the ROAR: he lowers the light and looks over
  a = reach(a, LAMP_AT(t), w, [M3X + 16 + 5 * Math.sin(t * 0.9), 1118], w);
  return lookAt(a, [700, 1150], 1 - w);
};

// ================================================================ STREET
const P_DOOR = (t: number): PoseX => ({ hip: [-4, -H + 20], lean: 38, head: 18, hN: armAt(50, 30), hF: armAt(-6, 14), fN: [22, 0], fF: [-20, 0], elbow: 1 });
const P_DUCKIN = (t: number): PoseX => ({ hip: [10, -H + 46], lean: 56, head: 40, hN: armAt(70, 20), hF: armAt(50, 30), fN: [30, 0], fF: [-26, 0], elbow: 1 });
const SDX = doorPoint("street", 1290)[0] + 52;
const heroStreetPh: Ph[] = [
  [1260, mover(1271, 1291, 700, SDX, G_WALK, true, S)],
  [1291, at(SDX, true, P_DOOR, S), 4],
  [1295, at(SDX - 34, true, P_DUCKIN, S), 5],
];
const heroStreet = (t: number): Act | null => {
  if (t >= IN_CAR) return null;
  let a = flat(play(t, heroStreetPh, S), 0, 1 - sm(IN_CAR - 5, IN_CAR, t));
  a = reach(a, doorPoint("street", t), win(t, 1288, 1292, 1296, 1300));
  return a;
};
const tomStreet = (t: number, hero: Fig | null): Act => {
  const slump = sm(1308, 1336, t);
  let a = flat(at(STR.tomDoor, true, (tt) => ({ ...P_CLUTCH(tt, slump), head: 0 }), S)(t));
  const dp = doorPoint("street", t);
  a = lookAt(a, hero ? headOf(hero) : [dp[0] + 20, dp[1] - 50], 0.85);
  return a;
};

// ================================================================ assembly (memoised per frame)
type Cast = { hero: Fig | null; tom: Fig | null; mech: Fig | null; extras: Fig[] };
const cache = new Map<string, Cast>();
const castAt = (id: SceneId, t: number): Cast => {
  const key = `${id}:${t}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let c: Cast = { hero: null, tom: null, mech: null, extras: [] };
  if (id === "garage") {
    const tt = clamp(t, 922, 1283);
    const h = heroGarage(tt), hero = h ? mk(h, 6, HERO_LOOK) : null;
    c = { hero, tom: mk(tomGarage(tt, hero), 5, TOM_LOOK), mech: mk(mechGarage(tt, hero), 4, MECH_LOOK), extras: [mk(mech2(tt), 2, MECH_LOOK), mk(mech3(tt), 1, MECH_LOOK)] };
  } else if (id === "street") {
    const tt = clamp(t, 1262, 1358);
    const h = heroStreet(tt), hero = h ? mk(h, 6, HERO_LOOK) : null;
    c = { hero, tom: mk(tomStreet(tt, hero), 5, TOM_LOOK), mech: null, extras: [] };
  }
  if (cache.size > 400) cache.clear();
  cache.set(key, c);
  return c;
};

export const actorsB = (id: SceneId, t: number): Fig[] => {
  const c = castAt(id, t);
  return [c.hero, c.tom, c.mech, ...c.extras].filter((f): f is Fig => !!f && f.op > 0.01);
};
/** world point just above the speaker's head (HUD bubbles) */
export const headB = (who: Who, id: SceneId, t: number): V | null => {
  const c = castAt(id, t);
  const f = who === "tom" ? c.tom : who === "mech" ? c.mech : c.hero;
  if (!f || f.op < 0.3) return null;
  const j = figJoints(f);
  return [j.top[0], j.top[1] - 14];
};

// ================================================================ props in hands
const STEEL = "#c3c8cf", STEEL_DK = "#7d838c", RUBBER = "#17191d", RAG = "#cfd2d6";
const Wrench: React.FC<{ a: V; b: V }> = ({ a, b }) => {
  // a = the jaw end (on the bolt), b = the grip end
  const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  return (
    <g>
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={14} strokeLinecap="round" />
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={STEEL} strokeWidth={8} strokeLinecap="round" />
      <g transform={`translate(${a[0].toFixed(1)} ${a[1].toFixed(1)}) rotate(${ang.toFixed(1)})`}>
        <path d="M6 -12 A13 13 0 1 0 6 12 L-2 5 L-2 -5 Z" fill={STEEL} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
      </g>
    </g>
  );
};
const KeyFob: React.FC<{ p: V; rot?: number }> = ({ p, rot = 0 }) => (
  <g transform={`translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${rot.toFixed(1)})`}>
    <circle cx={0} cy={-15} r={6} fill="none" stroke={INK} strokeWidth={5} />
    <circle cx={0} cy={-15} r={6} fill="none" stroke={STEEL} strokeWidth={2.5} />
    <rect x={-10} y={-10} width={20} height={26} rx={7} fill={GOLD} stroke={INK} strokeWidth={3.5} />
    <rect x={-5} y={-5} width={6} height={12} rx={3} fill="#fff2c4" opacity={0.75} />
    <path d="M-3 16 L-3 34 L3 34 L3 30 L7 30 L7 26 L3 26 L3 16 Z" fill={STEEL} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
  </g>
);
const Tyre: React.FC<{ c: V; r: number; rot: number }> = ({ c, r, rot }) => (
  <g transform={`translate(${c[0].toFixed(1)} ${c[1].toFixed(1)}) rotate(${rot.toFixed(1)})`}>
    <circle r={r} fill={RUBBER} stroke={INK} strokeWidth={4} />
    <circle r={r * 0.82} fill="none" stroke="#2c3036" strokeWidth={r * 0.18} strokeDasharray={`${(r * 0.2).toFixed(1)} ${(r * 0.16).toFixed(1)}`} />
    <circle r={r * 0.5} fill={STEEL_DK} stroke={INK} strokeWidth={3} />
    {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos(a * D2R) * r * 0.28} cy={Math.sin(a * D2R) * r * 0.28} r={r * 0.06} fill={INK} />)}
    <circle r={r * 0.12} fill={STEEL} />
  </g>
);
const Rag: React.FC<{ p: V; rot: number; hang?: boolean }> = ({ p, rot, hang }) => (
  <g transform={`translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${rot.toFixed(1)})`}>
    {hang ? <path d="M-8 -4 L8 -4 L10 22 Q4 30 0 24 Q-5 31 -10 22 Z" fill={RAG} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      : <path d="M-16 -9 Q-4 -15 14 -9 L17 7 Q4 13 -14 9 Z" fill={RAG} stroke={INK} strokeWidth={3} strokeLinejoin="round" />}
  </g>
);
/** the back pocket: behind the hip (side away from the facing direction) */
const pocketPt = (f: Fig): V => { const j = figJoints(f), d = f.flip ? -1 : 1; return [j.hip[0] - d * 15 * f.s, j.hip[1] + 4]; };

export const HeldB: React.FC<{ id: SceneId; t: number }> = ({ id, t }) => {
  const c = castAt(id, t);
  if (id === "garage") {
    const hero = c.hero, tom = c.tom!;
    const tt = clamp(t, 922, 1283);
    const ty2 = tyre2(tt), lamp = LAMP_AT(tt), lampW = 1 - win(tt, B.ROAR, B.ROAR + 6, 1215, 1225);
    const lampP: V = lerpV(figJoints(c.extras[1]).handN, lamp, 0.5);
    const els: React.ReactNode[] = [];
    // mech 3's work light: a warm glow up into the underside of the lifted car
    els.push(
      <g key="lamp">
        <ellipse cx={lampP[0]} cy={lampP[1] - 10} rx={60} ry={30} fill="#fff3d6" opacity={0.22 * lampW} filter="url(#gk-blur8)" />
        <line x1={lampP[0] - 3} y1={lampP[1] + 10} x2={lampP[0] + 3} y2={lampP[1] - 14} stroke={INK} strokeWidth={10} strokeLinecap="round" />
        <line x1={lampP[0] - 3} y1={lampP[1] + 10} x2={lampP[0] + 3} y2={lampP[1] - 14} stroke="#fff6dc" strokeWidth={5} strokeLinecap="round" opacity={0.6 + 0.4 * lampW} />
      </g>,
    );
    if (tt >= M2T0 - 10) els.push(<Tyre key="t2" c={ty2.c} r={T2_R} rot={ty2.rot} />);
    els.push(<Tyre key="t1" c={TYRE1} r={TYRE1_R} rot={tyre1Spin(tt)} />);
    if (hero) {
      const J = figJoints(hero), d = hero.flip ? -1 : 1;
      // the rag: in the far hand (wiping) until it goes into the back pocket at 1130; then it hangs there
      if (tt < 1130) els.push(<Rag key="rag" p={lerpV(J.handN, J.handF, tt < T_ST0 || tt >= T_ST1 ? 0.45 : 1)} rot={10 * Math.sin(tt * 0.8)} />);
      else els.push(<Rag key="rag" p={pocketPt(hero)} rot={d * 8} hang />);
      // the wrench: out of the pocket at 1130, on the bolt 1151-1166, in hand, back into the pocket at 1176
      if (tt >= 1130 && tt < 1176) {
        if (tt >= 1151 && tt < 1166) els.push(<Wrench key="wr" a={BOLT} b={gripPt(tt)} />);
        else {
          const dir = Math.atan2(J.handN[1] - J.elbowN[1], J.handN[0] - J.elbowN[0]);
          els.push(<Wrench key="wr" a={[J.handN[0] + Math.cos(dir) * 52, J.handN[1] + Math.sin(dir) * 52]} b={[J.handN[0] - Math.cos(dir) * 12, J.handN[1] - Math.sin(dir) * 12]} />);
        }
      } else if (tt >= 1176) {
        const p = pocketPt(hero);
        els.push(<Wrench key="wr" a={[p[0] - d * 4, p[1] - 30]} b={[p[0] + d * 2, p[1] + 6]} />);
      }
      // the key: out of the ignition at KEY_TAKE, in his near hand until the toss
      if (tt >= KEY_TAKE && tt < TOSS) els.push(<KeyFob key="key" p={[J.handN[0], J.handN[1] + 4]} rot={-d * 20} />);
    }
    const kp = keyPos(tt);
    if (kp) els.push(<KeyFob key="key" p={kp} rot={(tt - TOSS) * 38} />);
    else if (tt >= CLUTCH) { const J = figJoints(tom); els.push(<KeyFob key="key" p={lerpV(J.handN, J.handF, 0.5)} rot={12} />); }
    return <g>{els}</g>;
  }
  if (id === "street") {
    const J = figJoints(c.tom!);
    return <KeyFob p={lerpV(J.handN, J.handF, 0.5)} rot={8} />;
  }
  return null;
};
