// THEY TRIED TO BURY HIM. CAST agent. Every figure + held props: the white HERO (fall, buried, the seed, digs out, the hill,
// the palm), the 3 grey MOCKERS (shove, shovel 7 loads, stamp, high-five, push the R.I.P. sign, leave, come back, look up),
// their shovels, the flying labelled clumps, the hero's hand (fist / open palm) and the gold seeds (in the fist, pressed into
// the soil, falling from the tree). Pure function of t.
// Bodies are keyed WORLD-space specs (hip, hands, feet in world px; lean/head in the facing frame, + = forward), converted to
// rig poses and blended in joint-angle space (rig.play / mixSt). Shovels are rigid (tip + angle); the hands are put ON them.
import React from "react";
import { D2R, V, clamp, ease, hash, lerp, lerpV } from "../../kit/core";
import { FigG, FigureSD, ShadowSD, headOf } from "./figs";
import { G_STRIDE, Ph, PoseX, St, addV, figJoints, mixSt, mover, play, shOf } from "./rig";
import { FIG_S, GOLD, GREY, GROUND_Y, HERO, LOADS, SEED_DROP, u } from "./tl";
import { BURIED, SEED_AT, fillTopY } from "./world";

const S = FIG_S, GY = GROUND_Y, LY = HERO.lieY, TOP = GROUND_Y - 150;
/** the R.I.P. sign (WORLD): post at x 655, pushed in 212-222; its top = the world's groundTop formula (keep in step with world.tsx Sign) */
const SIGN_X = 655;
const signTop = (t: number) => fillTopY(SIGN_X, t) + 16 - 74 - (1 - ease.out(u(t, 212, 222))) * 70;
const moundY = (x: number, t: number) => fillTopY(x, t);

// ================================================================ helpers
const P = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
const unit = (a: V): V => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
const mulV = (a: V, k: number): V => [a[0] * k, a[1] * k];
const sm = (a: number, b: number, t: number) => ease.inOut(clamp((t - a) / (b - a)));
const pulse = (t: number, at: number, fall: number) => (t < at - 1 ? 0 : t < at ? t - at + 1 : Math.exp(-(t - at) / fall));
const keyV = (t: number, ks: [number, V][]): V => {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) return lerpV(ks[i - 1][1], ks[i][1], ease.inOut((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0])));
  return ks[ks.length - 1][1];
};
const keyN = (t: number, ks: [number, number][]): number => {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], ease.inOut((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0])));
  return ks[ks.length - 1][1];
};
/** stomp: 0..1 foot lift, a stomp every `per` frames from t0 until t1 */
const stomp = (t: number, t0: number, t1: number, per: number) => {
  if (t < t0 || t >= t1) return 0;
  const ph = ((t - t0) / per) % 1;
  return ph < 0.75 ? Math.sin((Math.PI * ph) / 0.75) : 0;
};

/** a body spec in WORLD px: hip / hands / feet absolute; kN/kF = knee hints offset from the hip; eN/eF = elbow hints offset from the shoulder */
type WS = { hip: V; lean: number; head: number; hN: V; hF: V; fN: V; fF: V; kN?: V; kF?: V; eN?: V; eF?: V; flip?: boolean; strain?: number };
const toSt = (w: WS, ry: number): St => {
  const flip = !!w.flip, d = flip ? -1 : 1, rx = w.hip[0];
  const L = (p: V): V => [(d * (p[0] - rx)) / S, (p[1] - ry) / S];
  const O = (o: V): V => [(d * o[0]) / S, o[1] / S];
  const hip = L(w.hip), sh = shOf({ hip, lean: w.lean } as PoseX), a = L(w.hN), b = L(w.hF);
  const pose: PoseX = { hip, lean: w.lean, head: w.head, hN: sub(a, sh), hF: sub(b, sh), fN: L(w.fN), fF: L(w.fF), elbow: 1 };
  if (w.kN) pose.kN = addV(hip, O(w.kN));
  if (w.kF) pose.kF = addV(hip, O(w.kF));
  if (w.eN) pose.eN = addV(sh, O(w.eN));
  if (w.eF) pose.eF = addV(sh, O(w.eF));
  return { x: rx, pose, flip, strain: w.strain ?? 0 };
};
const figOf = (st: St, ry: number, z = 0): FigG => ({ id: "man", x: st.x, y: ry, s: S, pose: st.pose, flip: st.flip, rot: 0, op: 1, strain: clamp(st.strain ?? 0), vx: 0, z });

// ================================================================ THE HERO (white, faces +x in the pit; root y = HERO.lieY all film)
const LAND_HITS = [14, ...LOADS.map((l) => l[0])];
const STAMP_HITS = [197, 199, 204, 206, 211, 213];
const flinch = (t: number) => Math.min(1, LAND_HITS.reduce((m, a) => Math.max(m, pulse(t, a, 7)), 0) + 0.45 * STAMP_HITS.reduce((m, a) => Math.max(m, pulse(t, a, 4)), 0));
const press = (t: number) => sm(16, 200, t);
/** frame 0: shoved, mid-fall backwards, fist at the chest, far arm flung up toward the rim, legs thrown forward */
const FALL0: WS = { hip: [606, 1330], lean: -42, head: 26, hN: [576, 1272], eN: [32, 40], hF: [652, 1162], eF: [44, -28], fN: [700, 1298], kN: [64, -34], fF: [676, 1352], kF: [52, 2], strain: 1 };
/** on his back at the pit bottom, head left, knees up, near fist on the chest, far forearm shielding the face */
const LIE = (t: number, fl: number, pr: number): WS => {
  const b = Math.sin(t * 0.12) * (1 - fl);
  return {
    hip: [612 - 3 * pr, 1541 + 2 * fl + 0.8 * b], lean: -78 + 4 * fl + 4 * pr, head: 38 + 14 * fl + 8 * pr + b,
    hN: [552, 1500 + 2 * fl], eN: [48, 14], hF: [481 + 4 * fl, 1468 + 5 * fl], eF: [12, -48],
    fN: [676 - 10 * pr - 5 * fl, 1550], kN: [44, -62], fF: [662 - 10 * pr - 5 * fl, 1552], kF: [36, -66], strain: 0.3 + 0.7 * fl,
  };
};
/** LAPSE: the fist opens (258), the hand presses the seed into the soil (262), rests, comes back to the chest */
const SEEDING = (t: number): WS => {
  const base = LIE(t, 0, 1);
  const pr: V = [SEED_AT[0] + 12, SEED_AT[1] - 13];
  const hn = keyV(t, [[255, [552, 1500]], [258, [560, 1490]], [262, pr], [266, [pr[0], pr[1] + 2]], [274, [pr[0] + 2, pr[1] + 1]], [290, [552, 1500]]]);
  return { ...base, hN: hn, head: base.head + 10 * sm(256, 262, t) - 6 * sm(280, 296, t) };
};
/** UNDERGROUND RISE: crouch, stand inside the loose earth, punch up */
const CROUCH = (t: number): WS => ({ hip: [592, 1496], lean: 34, head: -14, hN: [604, 1356], eN: [40, -10], hF: [628, 1372], eF: [52, 0], fN: [622, 1552], kN: [56, -6], fF: [578, 1552], kF: [40, -14], strain: 0.8 + 0.2 * Math.sin(t) });
const RISE = (_t: number): WS => ({ hip: [586, 1360], lean: 8, head: -22, hN: [590, 1180], hF: [610, 1262], eF: [40, 10], fN: [604, 1500], kN: [40, -40], fF: [570, 1488], kF: [24, -40], strain: 1 });
/** the hand breaks the mound top at 336 and claws at it; the far hand follows at 350 */
const REACH = (t: number): WS => {
  const claw = Math.sin((t - 336) * 0.9) * sm(336, 340, t), up = sm(345, 358, t);
  return {
    hip: [584, 1300 - 18 * up], lean: 2, head: -26, hN: [586 - 4 * claw, 1090 - 18 * up + 3 * claw], hF: [lerp(612, 552, sm(342, 352, t)), lerp(1250, 1092, sm(340, 352, t)) - 16 * up], eF: [-20, -30],
    fN: [600, 1446 - 18 * up], kN: [30, -40], fF: [572, 1440 - 18 * up], kF: [20, -40], strain: 1,
  };
};
const C1 = (t: number): WS => ({ hip: [585, 1262], lean: 8, head: -10, hN: [628, 1100], eN: [40, -36], hF: [545, 1100], eF: [-34, -40], fN: [596, 1404 + 8 * Math.sin(t * 0.7)], kN: [34, -30], fF: [572, 1396], kF: [22, -36], strain: 1 });
const C2 = (_t: number): WS => ({ hip: [588, 1160], lean: 26, head: -4, hN: [636, 1100], eN: [-34, 8], hF: [566, 1100], eF: [-40, 10], fN: [586, 1300], kN: [30, 60], fF: [600, 1306], kF: [36, 56], strain: 1 });
const C3 = (_t: number): WS => ({ hip: [586, 1072], lean: 46, head: 6, hN: [664, 1098], eN: [16, 30], hF: [652, 1098], eF: [10, 34], fN: [566, 1098], kN: [50, 20], fF: [566, 1196], kF: [26, 70], strain: 1 });
const C4 = (_t: number): WS => ({ hip: [590, 1016], lean: 30, head: -6, hN: [628, 1036], hF: [618, 1040], fN: [612, TOP], kN: [52, 0], fF: [566, TOP], kF: [38, -4], strain: 0.7 });
/** standing on the hill top, facing right (the tree side), breathing, looking at the sky */
const STAND_R = (t: number): WS => {
  const b = Math.sin(t * 0.14);
  return { hip: [585, 953 + 1.2 * b], lean: -3 + 0.6 * b, head: -26 + 2 * Math.sin(t * 0.05), hN: [596, 966], eN: [-4, 50], hF: [572, 968], eF: [-6, 50], fN: [600, TOP], fF: [568, TOP], strain: 0.6 * (1 - sm(396, 420, t)) };
};
/** turned to the left, looking DOWN at the mockers below */
const LOOK_L = (t: number): WS => {
  const b = Math.sin(t * 0.13);
  return { hip: [585, 954 + b], lean: 4, head: 26 + b, hN: [572, 968], eN: [4, 50], hF: [598, 968], eF: [6, 50], fN: [568, TOP], fF: [602, TOP], flip: true };
};
/** the open palm raised in front of him (the seed falls into it 545; the fist closes 590) */
const PALM_L = (t: number): WS => {
  const b = Math.sin(t * 0.13), look = sm(522, 545, t);
  return { hip: [585, 954 + 0.6 * b], lean: 5 + 3 * look, head: 18 + 22 * look, hN: [532, 926 + 0.6 * b], eN: [-2, 56], hF: [598, 968], eF: [6, 50], fN: [568, TOP], fF: [602, TOP], flip: true };
};
const at = (f: (t: number) => WS) => (t: number) => toSt(f(t), LY);
const HERO_PH: Ph[] = [
  [-99, (t) => { const v = clamp(t / 14), k = 0.3 * v + 0.7 * v * v; return mixSt(toSt(FALL0, LY), toSt(LIE(t, 0, 0), LY), k, S); }],
  [14, at((t) => LIE(t, flinch(t), press(t)))],
  [255, at(SEEDING), 3],
  [298, at(CROUCH), 16],
  [316, at(RISE), 12],
  [327, at(REACH), 9],
  [356, at(C1), 5],
  [365, at(C2), 8],
  [376, at(C3), 9],
  [386, at(C4), 8],
  [395, at(STAND_R), 9],
  [458, at(LOOK_L), 11],
  [508, at(PALM_L), 13],
];
const heroSt = (t: number) => play(t, HERO_PH, S);
const heroFig = (t: number) => figOf(heroSt(t), LY, 0);
/** near hand: 0 = fist, 1 = open */
const handOpen = (t: number) => keyN(t, [[256, 0], [259, 1], [298, 1], [300, 0.85], [334, 0.85], [336, 1], [400, 0.85], [404, 0.4], [508, 0.4], [516, 1], [588, 1], [591, 0]]);

// ================================================================ THE MOCKERS (grey). Shovel = tip + angle (deg, tip -> grip).
type Sv = { tip: V; ang: number };
type MS = { st: St; sv: Sv; wN: number; wF: number; gN: number; gF: number };
const svTo = (tip: V, grip: V): Sv => ({ tip, ang: Math.atan2(grip[1] - tip[1], grip[0] - tip[0]) / D2R });
const svP = (sv: Sv, dist: number): V => [sv.tip[0] + Math.cos(sv.ang * D2R) * dist, sv.tip[1] + Math.sin(sv.ang * D2R) * dist];
const SV_LEN = 192;
const mixMS = (a: MS, b: MS, k: number): MS => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  let da = b.sv.ang - a.sv.ang;
  while (da > 180) da -= 360;
  while (da < -180) da += 360;
  return { st: mixSt(a.st, b.st, k, S), sv: { tip: lerpV(a.sv.tip, b.sv.tip, k), ang: a.sv.ang + da * k }, wN: lerp(a.wN, b.wN, k), wF: lerp(a.wF, b.wF, k), gN: lerp(a.gN, b.gN, k), gF: lerp(a.gF, b.gF, k) };
};
type MPh = [number, (t: number) => MS, number?];
const playMS = (t: number, phs: MPh[]): MS => {
  let i = 0;
  for (let j = 0; j < phs.length; j++) if (t >= phs[j][0]) i = j;
  const cur = phs[i][1](t), bl = phs[i][2] ?? 0;
  if (i === 0 || bl <= 0 || t >= phs[i][0] + bl) return cur;
  return mixMS(playMS(t, phs.slice(0, i)), cur, ease.inOut((t - phs[i][0]) / bl));
};
/** put the holding hands on the shovel */
const handsOn = (m: MS): St => {
  const st = m.st, d = st.flip ? -1 : 1, p = { ...st.pose }, sh = shOf(p);
  const L = (q: V): V => [(d * (q[0] - st.x)) / S - sh[0], (q[1] - GY) / S - sh[1]];
  if (m.wN > 0.001) p.hN = lerpV(p.hN, L(svP(m.sv, m.gN)), clamp(m.wN));
  if (m.wF > 0.001) p.hF = lerpV(p.hF, L(svP(m.sv, m.gF)), clamp(m.wF));
  return { ...st, pose: p };
};
/** spec + shovel -> MS (hand targets of the spec default to the grips) */
const ms = (w: Omit<WS, "hN" | "hF"> & { hN?: V; hF?: V }, sv: Sv, wN: number, wF: number, gN = 100, gF = 178): MS => {
  const hN = w.hN ?? svP(sv, gN), hF = w.hF ?? svP(sv, gF);
  return { st: toSt({ ...w, hN, hF }, GY), sv, wN, wF, gN, gF };
};
const STAND_HIP = GY - 147;
const mk = (x0: number, d: number) => {
  const X = (dx: number) => x0 + d * dx, flip = d < 0;
  const IDLE = (t: number, seed: number, laugh = 1): MS => {
    const b = Math.sin(t * 0.85 + seed) * laugh, br = Math.sin(t * 0.1 + seed);
    return ms({ hip: [X(-4), STAND_HIP + 1 + 1.6 * Math.abs(b) + br], lean: 3 - 7 * laugh + 2 * b, head: 2 - 16 * laugh + 6 * b, fN: [X(14), GY], fF: [X(-16), GY], flip },
      { tip: [X(40), GY + 4], ang: -90 - d * 6 }, 1, 1, 186, 172);
  };
  const SCOOP = (_t: number): MS => ms({ hip: [X(-20), 1140], lean: 50, head: 22, fN: [X(42), GY], kN: [d * 48, 48], fF: [X(-52), GY], kF: [d * -8, 60], flip, strain: 0.6 },
    svTo([X(94), GY + 6], [X(-40), 1110]), 1, 1, 115, 182);
  const LIFT = (_t: number): MS => ms({ hip: [X(-5), 1112], lean: 18, head: 6, fN: [X(40), GY], fF: [X(-46), GY], flip, strain: 0.8 }, svTo([X(120), 1118], [X(-52), 1062]), 1, 1);
  const WIND = (_t: number): MS => ms({ hip: [X(-16), 1116], lean: 6, head: -4, fN: [X(40), GY], fF: [X(-46), GY], flip, strain: 0.9 }, svTo([X(92), 1090], [X(-82), 1086]), 1, 1);
  const THROW = (_t: number): MS => ms({ hip: [X(12), 1108], lean: 24, head: -10, fN: [X(52), GY], fF: [X(-48), GY - 6], flip, strain: 0.7 }, svTo([X(172), 1036], [X(6), 1104]), 1, 1);
  /** one shovel load landing at L (release at L-7) */
  const cyc = (L: number, seed: number, first = false): MPh[] => [
    [L - (first ? 24 : 26), SCOOP, 8], [L - (first ? 20 : 16), LIFT, 6], [L - 11, WIND, 3], [L - 8, THROW, 3], [L + 3, (t) => IDLE(t, seed), 12],
  ];
  return { X, flip, IDLE, cyc };
};
/** shovel resting on the shoulder (walking): handle over the shoulder, blade behind, near hand on the grip */
const onShoulder = (st: St): Sv => {
  const d = st.flip ? -1 : 1, sh = shOf(st.pose), shW: V = [st.x + d * S * sh[0], GY + S * sh[1] - 11];
  const a = 28 * D2R, dir: V = [d * Math.cos(a), Math.sin(a)];
  return { tip: [shW[0] - dir[0] * 112, shW[1] - dir[1] * 112], ang: Math.atan2(dir[1], dir[0]) / D2R };
};
const walkMS = (t0: number, t1: number, x0: number, x1: number, seed: number, e: (u: number) => number = (u) => u) => {
  const flip = x1 < x0, mv = mover(t0, t1, x0, x1, G_STRIDE, flip, S, e, seed * 0.37, (t, p) => ({ ...p, head: p.head - 14 + 6 * Math.sin(t * 0.8 + seed), lean: p.lean - 3 }));
  return (t: number): MS => { const st = mv(t); return { st, sv: onShoulder(st), wN: 1, wF: 0, gN: 176, gF: 178 }; };
};
/** stopped, shovel drooping from the near hand, head tilted back looking UP at him */
const lookUp = (x: number, seed: number, head: number) => (t: number): MS => {
  const b = Math.sin(t * 0.1 + seed), k = sm(470, 486, t);
  return ms({ hip: [x - 4, STAND_HIP + 2 + b], lean: -6 - 6 * k, head: lerp(-12, head, k), hF: [x - 6, 1112], eF: [-6, 50], fN: [x + 14, GY], fF: [x - 16, GY] },
    svTo([x + 30 - 8 * k, GY + 3], [x + 8 + 14 * k, 1060 + 10 * k]), 1, 0, lerp(176, 150, k), 178);
};

// ---- M0 (left of the pit, faces right): loads 16, 100, 172; stomps the left flank
const A = mk(360, 1);
const M0_STOMP = (t: number): MS => {
  const lift = stomp(t, 193, 222, 7), fx = 478, fy = moundY(fx, t);
  return ms({ hip: [432, STAND_HIP + 4 - 6 * lift], lean: 10 - 4 * lift, head: 22, hN: [478, 1064 - 30 * lift], eN: [10, 40], fN: [fx, fy - 42 * lift], kN: [44, -20], fF: [410, GY], flip: false, strain: 0.5 },
    svTo([404, GY + 2], [398, 1062]), 0, 1, 150, 150);
};
const M0_PH: MPh[] = [
  [-99, (t) => A.IDLE(t, 0)],
  ...A.cyc(16, 0, true), ...A.cyc(100, 0), ...A.cyc(172, 0),
  [194, M0_STOMP, 7],
  [224, (t) => A.IDLE(t, 0.5), 5],
  [229, walkMS(229, 274, 400, -160, 0), 6],
  [436, walkMS(436, 470, -70, 398, 1, ease.out)],
  [470, lookUp(398, 0, -42), 8],
];
// ---- M1 (right, faces left): shoves him (frame 0), "STAY DOWN." pointing down 8-42, pulls his shovel out of the ground,
//      loads 125, 192; slaps the mound, high-fives M2 (215), pushes the R.I.P. sign in (222)
const B = mk(760, -1);
const STUCK: Sv = svTo([742, GY + 30], [738, 1060]);
const M1_SHOVE = (_t: number): MS => ms({ hip: [706, 1112], lean: 30, head: -2, hN: [568, 1052], eN: [-30, 6], hF: [578, 1036], eF: [-26, -6], fN: [672, GY], kN: [-40, 50], fF: [768, GY], flip: true, strain: 1 }, STUCK, 0, 0);
const M1_POINT = (t: number): MS => {
  const b = Math.sin(t * 0.9), j = Math.abs(Math.sin(t * 0.32));
  return ms({ hip: [712, STAND_HIP + 6 + b], lean: 24 + 4 * j, head: 30 + 3 * b, hN: [650 - 6 * j, 1124 + 6 * j], hF: [700, 1098], eF: [24, 30], fN: [684, GY], fF: [740, GY], flip: true }, STUCK, 0, 0);
};
const M1_GRAB = (_t: number): MS => ms({ hip: [772, 1118], lean: 30, head: 20, fN: [748, GY], fF: [790, GY], flip: true, strain: 0.4 }, STUCK, 1, 1, 150, 176);
const M1_PULL = (_t: number): MS => ms({ hip: [766, 1106], lean: 6, head: 4, fN: [748, GY], fF: [784, GY], flip: true, strain: 0.8 }, svTo([744, GY - 14], [738, 1040]), 1, 1, 150, 176);
const M1_SLAP = (t: number): MS => {
  const down = t < 199 ? Math.pow(Math.max(0, Math.sin(Math.PI * (((t - 196) / 6.5) % 1))), 0.7) : 0;
  const tip: V = [lerp(650, 588, down), lerp(1010, moundY(588, t) - 4, down)], grip: V = [lerp(728, 700, down), lerp(1090, 1066, down)];
  return ms({ hip: [704, STAND_HIP + 6 + 10 * down], lean: 8 + 26 * down, head: 18, fN: [676, GY], fF: [728, GY], flip: true, strain: 0.7 }, svTo(tip, grip), 1, 1, 110, 176);
};
const M1_HI5 = (t: number): MS => {
  const h = sm(201, 205, t) * (1 - sm(206, 209, t));
  return ms({ hip: [694, STAND_HIP + 2], lean: -4, head: -18, hN: [lerp(712, 744, h), lerp(1060, 966, h)], eN: [10, -20], fN: [708, GY], fF: [680, GY], flip: false }, svTo([676, GY + 2], [672, 1064]), 0, 1, 150, 150);
};
const M1_PUSH = (t: number): MS => {
  const p = ease.out(u(t, 212, 222));
  return ms({ hip: [742, STAND_HIP + 4 + 6 * p], lean: 14 + 14 * p, head: 22, hN: [SIGN_X + 2, signTop(Math.max(t, 212)) - 5], eN: [-20, 20], fN: [716, GY], fF: [770, GY], flip: true, strain: 0.4 + 0.6 * p },
    svTo([780, GY + 2], [786, 1064]), 0, 1, 150, 150);
};
const M1_PH: MPh[] = [
  [-99, M1_SHOVE],
  [6, M1_POINT, 8],
  [42, M1_GRAB, 8],
  [51, M1_PULL, 5],
  [57, (t) => B.IDLE(t, 1.3), 9],
  ...B.cyc(125, 1.3), ...B.cyc(192, 1.3).slice(0, 4),
  [195, M1_SLAP, 4],
  [199, M1_HI5, 3],
  [209, M1_PUSH, 3],
  [224, (t) => B.IDLE(t, 2), 4],
  [230, walkMS(230, 284, 720, -160, 2), 6],
  [436, walkMS(436, 470, -170, 302, 3, ease.out)],
  [470, lookUp(302, 1, -36), 9],
];
// ---- M2 (far right, faces left): loads 70, 150; stomps; high-fives M1 (215)
const C = mk(860, -1);
const M2_STOMP = (t: number): MS => {
  const lift = stomp(t, 194, 199, 5) + stomp(t, 213, 222, 4.5);
  return ms({ hip: [800, STAND_HIP + 4 - 6 * lift], lean: 12, head: 24, hN: [770, 1060 - 26 * lift], eN: [10, 40], fN: [766, moundY(766, t) - 40 * lift], kN: [-40, -20], fF: [818, GY], flip: true, strain: 0.5 },
    svTo([826, GY + 2], [832, 1062]), 0, 1, 150, 150);
};
const M2_HI5 = (t: number): MS => {
  const h = sm(201, 205, t) * (1 - sm(207, 211, t));
  return ms({ hip: [798, STAND_HIP + 2], lean: -6, head: -18, hN: [lerp(782, 748, h), lerp(1060, 966, h)], eN: [-10, -20], fN: [784, GY], fF: [812, GY], flip: true }, svTo([826, GY + 2], [832, 1064]), 0, 1, 150, 150);
};
const M2_PH: MPh[] = [
  [-99, (t) => C.IDLE(t, 2.6)],
  ...C.cyc(70, 2.6), ...C.cyc(150, 2.6),
  [193, M2_STOMP, 5],
  [199, M2_HI5, 3],
  [212, M2_STOMP, 4],
  [222, (t) => C.IDLE(t, 3), 6],
  [233, walkMS(233, 292, 800, -160, 4), 6],
  [436, walkMS(436, 472, -260, 206, 5, ease.out)],
  [472, lookUp(206, 2, -32), 9],
];
const MPHS = [M0_PH, M1_PH, M2_PH];
const mockMS = (i: number, t: number) => playMS(t, MPHS[i]);
const mockVisible = (t: number) => t < 300 || t >= 436;
const mockFig = (i: number, t: number): { f: FigG; sv: Sv } => { const m = mockMS(i, t); return { f: figOf(handsOn(m), GY, 1 + i), sv: m.sv }; };

// ================================================================ the loads (who throws, where it lands)
const THROWER = [0, 2, 0, 1, 2, 0, 1];
const LAND: V[] = BURIED as V[]; // WORLD draws the clump there from LOADS[i][0]
const REL = 7; // release frames before landing
const bladeTop = (sv: Sv): V => { const p = svP(sv, 22), a = sv.ang * D2R; let n: V = [-Math.sin(a), Math.cos(a)]; if (n[1] > 0) n = mulV(n, -1); return addV(p, mulV(n, 11)); };
const releaseAt = (i: number): V => { const L = LOADS[i][0]; return bladeTop(mockMS(THROWER[i], L - REL).sv); };
/** the load riding on a mocker's blade now (index) and its size 0..1 */
const bladeLoad = (m: number, t: number): { i: number; k: number } | null => {
  for (let i = 0; i < LOADS.length; i++) {
    if (THROWER[i] !== m) continue;
    const L = LOADS[i][0], a = L - (i === 0 ? 22 : 17);
    if (t >= a && t < L - REL) return { i, k: clamp((t - a) / 3) };
  }
  return null;
};

// ================================================================ drawing
const hx = (c: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as [number, number, number];
const lumM = (c: [number, number, number], gain: number) =>
  [0, 1, 2].map((i) => `${(c[i] * 0.3 * gain).toFixed(3)} ${(c[i] * 0.59 * gain).toFixed(3)} ${(c[i] * 0.11 * gain).toFixed(3)} 0 0`).join(" ") + " 0 0 0 1 0";
const H_FILL = "#f4f3ef", H_UNDER = "#bdb8ae", EARTH = "#3e362f", EARTH_LT = "#5c5249", EARTH_DK = "#221d19";
const CastDefs: React.FC = () => (
  <defs>
    <filter id="bury-c-grey" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
      <feColorMatrix type="matrix" values={lumM(hx(GREY), 1.08)} />
    </filter>
    <filter id="bury-c-glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation={7} /></filter>
    <radialGradient id="bury-c-seed" cx="0.38" cy="0.32" r="0.75">
      <stop offset="0" stopColor="#fff6cf" />
      <stop offset="0.45" stopColor={GOLD} />
      <stop offset="1" stopColor="#a8700e" />
    </radialGradient>
  </defs>
);
const Shovel: React.FC<{ sv: Sv }> = ({ sv }) => {
  const a = sv.ang * D2R, u: V = [Math.cos(a), Math.sin(a)], n: V = [-u[1], u[0]];
  const q = (al: number, ac: number): V => [sv.tip[0] + u[0] * al + n[0] * ac, sv.tip[1] + u[1] * al + n[1] * ac];
  const blade = `M${P(q(0, -14))} Q${P(q(-8, 0))} ${P(q(0, 14))} L${P(q(40, 12))} L${P(q(52, 4))} L${P(q(52, -4))} L${P(q(40, -12))} Z`;
  const h0 = q(48, 0), h1 = q(SV_LEN - 10, 0);
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={`M${P(h0)} L${P(h1)}`} stroke="#14110e" strokeWidth={10} />
      <path d={`M${P(h0)} L${P(h1)}`} stroke="#7a5a3c" strokeWidth={6} />
      <path d={`M${P(q(SV_LEN - 8, -10))} L${P(q(SV_LEN - 8, 10))}`} stroke="#14110e" strokeWidth={9} />
      <path d={`M${P(q(SV_LEN - 8, -9))} L${P(q(SV_LEN - 8, 9))}`} stroke="#7a5a3c" strokeWidth={5} />
      <path d={blade} fill="#8b9098" stroke="#1d2024" strokeWidth={3} />
      <path d={`M${P(q(6, -8))} L${P(q(36, -7))}`} stroke="#c4c8cd" strokeWidth={2} opacity={0.6} />
    </g>
  );
};
/** a labelled clump of earth (world px) */
const Clump: React.FC<{ x: number; y: number; rot: number; word: string; seed: number; k?: number; sx?: number; sy?: number; op?: number }> = ({ x, y, rot, word, seed, k = 1, sx = 1, sy = 1, op = 1 }) => {
  if (k <= 0.01 || op <= 0.01) return null;
  const N = 10, rx = 40, ry = 21;
  const pts: V[] = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, j = 0.84 + 0.3 * hash(seed * 13 + i); return [Math.cos(a) * rx * j, Math.sin(a) * ry * j - (Math.sin(a) < 0 ? 4 : 0)]; });
  const d = pts.map((p, i) => `${i ? "L" : "M"}${P(p)}`).join(" ") + "Z";
  const fs = Math.min(17, (80 / Math.max(4, word.length)));
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${(k * sx).toFixed(3)} ${(k * sy).toFixed(3)})`} opacity={op}>
      <path d={d} fill={EARTH_DK} transform="translate(0 3)" />
      <path d={d} fill={EARTH} stroke={EARTH_DK} strokeWidth={2} strokeLinejoin="round" />
      <ellipse cx={-6} cy={-9} rx={24} ry={6} fill={EARTH_LT} opacity={0.7} />
      {[0, 1, 2].map((i) => <circle key={i} cx={-28 + 28 * i + 6 * hash(seed + i)} cy={10 - 4 * hash(seed * 3 + i)} r={2.2} fill={EARTH_DK} opacity={0.8} />)}
      <text x={0} y={fs * 0.36} textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontWeight={900} fontSize={fs} letterSpacing={1} fill="#ece6da">{word}</text>
    </g>
  );
};
const Seed: React.FC<{ p: V; r?: number; glow?: number; rot?: number }> = ({ p, r = 1, glow = 1, rot = 20 }) => (
  <g transform={`translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})`}>
    {glow > 0.01 && <circle r={22 * r} fill={GOLD} opacity={0.5 * glow} filter="url(#bury-c-glow)" />}
    <ellipse rx={6.5 * r} ry={9 * r} fill="url(#bury-c-seed)" stroke="#7a4f08" strokeWidth={1.2} transform={`rotate(${rot})`} />
    <ellipse rx={2 * r} ry={3.2 * r} cx={-1.8 * r} cy={-3 * r} fill="#fffbe6" opacity={0.8} transform={`rotate(${rot})`} />
  </g>
);
/** the hero's near hand at the wrist: fist (open 0) .. open palm (open 1); pv = the side the palm faces (world vector) */
const handGeo = (w: V, e: V, pv: V) => {
  const dir = unit(sub(w, e)), n0: V = [-dir[1], dir[0]], n: V = n0[0] * pv[0] + n0[1] * pv[1] >= 0 ? n0 : mulV(n0, -1);
  return { dir, n, c: addV(w, mulV(dir, 11)) };
};
/** the hand is drawn HS x the limb scale so it reads in the PALM close-up */
const HS = 1.3;
const Hand: React.FC<{ w: V; e: V; open: number; pv: V }> = ({ w, e, open, pv }) => (
  <g transform={`translate(${P(w)}) scale(${HS}) translate(${(-w[0]).toFixed(1)} ${(-w[1]).toFixed(1)})`}><HandRaw w={w} e={e} open={open} pv={pv} /></g>
);
const HandRaw: React.FC<{ w: V; e: V; open: number; pv: V }> = ({ w, e, open, pv }) => {
  const { dir, n, c } = handGeo(w, e, pv);
  const ang = Math.atan2(dir[1], dir[0]) / D2R;
  if (open < 0.3) {
    const f = addV(w, mulV(dir, 7)), r = 12.5;
    const kn = (k: number) => addV(addV(f, mulV(dir, 6)), mulV(n, (k - 1.5) * 5));
    return (
      <g>
        <circle cx={f[0]} cy={f[1] + 2} r={r} fill={H_UNDER} />
        <circle cx={f[0]} cy={f[1]} r={r - 0.6} fill={H_FILL} />
        {[0, 1, 2].map((k) => <path key={k} d={`M${P(kn(k))} L${P(kn(k + 1))}`} stroke={H_UNDER} strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.9} />)}
      </g>
    );
  }
  const o = clamp((open - 0.3) / 0.7);
  // fingers: bases across the palm end; open = straight along dir (slightly cupped toward the palm side), closing = tips fold back
  const fingers = [-7.5, -2.5, 2.5, 7.5].map((off, i) => {
    const base: V = [c[0] + dir[0] * 8 - dir[1] * off * 0.55 + n[0], c[1] + dir[1] * 8 + dir[0] * off * 0.55 + n[1]];
    const len = (i === 0 || i === 3 ? 12 : 15) * (0.45 + 0.55 * o);
    const curl = (1 - o) * 2.2 + 0.18;
    const fd: V = unit(addV(mulV(dir, Math.cos(curl)), mulV(n, Math.sin(curl))));
    return { base, tip: addV(base, mulV(fd, len)) };
  });
  const thumbB = addV(addV(c, mulV(dir, -3)), mulV(n, 7)), thumbT = addV(thumbB, mulV(unit(addV(mulV(dir, 0.75), mulV(n, 0.65 + 0.5 * (1 - o)))), 11));
  const rotT = `rotate(${ang.toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)})`;
  return (
    <g strokeLinecap="round">
      <g transform="translate(0 2)">
        <ellipse cx={c[0]} cy={c[1]} rx={13} ry={10} transform={rotT} fill={H_UNDER} />
        {fingers.map((f, i) => <path key={i} d={`M${P(f.base)} L${P(f.tip)}`} stroke={H_UNDER} strokeWidth={7} />)}
        <path d={`M${P(thumbB)} L${P(thumbT)}`} stroke={H_UNDER} strokeWidth={7.5} />
      </g>
      <ellipse cx={c[0]} cy={c[1]} rx={12.4} ry={9.4} transform={rotT} fill={H_FILL} />
      {fingers.map((f, i) => <path key={i} d={`M${P(f.base)} L${P(f.tip)}`} stroke={H_FILL} strokeWidth={6} />)}
      <path d={`M${P(thumbB)} L${P(thumbT)}`} stroke={H_FILL} strokeWidth={6.5} />
      {fingers.slice(0, 3).map((f, i) => <path key={i} d={`M${P(lerpV(f.base, fingers[i + 1].base, 0.5))} L${P(lerpV(f.tip, fingers[i + 1].tip, 0.5))}`} stroke={H_UNDER} strokeWidth={0.9} opacity={0.6} />)}
    </g>
  );
};
const palmVec = (t: number, d: number): V => (t >= 330 && t < 362 ? [d, 0] : t >= 259.5 && t < 280 ? [0, 1] : [0, -1]);

/** the falling seed (SEED_DROP) and where it sits in his palm */
const palmCentre = (t: number): V => {
  const J = figJoints(heroFig(t)), g = handGeo(J.handN, J.elbowN, [0, -1]);
  return addV(addV(J.handN, mulV(g.dir, 11 * HS)), mulV(g.n, 9 * HS));
};
const fallingSeed = (t: number): V | null => {
  const [a, b] = SEED_DROP;
  if (t < a) return null;
  const land = palmCentre(b);
  if (t < b) {
    const v = (t - a) / (b - a);
    return [lerp(land[0] + 14, land[0], v) + 5 * Math.sin(v * 7), lerp(land[1] - 330, land[1], v * v)];
  }
  const pc = palmCentre(t), bounce = Math.max(0, Math.sin((t - b) * 0.9) * Math.exp(-(t - b) / 3)) * 7;
  return [pc[0], pc[1] - bounce];
};

// ================================================================ Cast
const GreyFig: React.FC<{ f: FigG; sv: Sv; load: { i: number; k: number } | null }> = ({ f, sv, load }) => {
  const p = bladeTop(sv);
  const node = (
    <g>
      <Shovel sv={sv} />
      {load && <Clump x={p[0]} y={p[1] - 4} rot={0} word={LOADS[load.i][1]} seed={load.i + 1} k={0.62 * load.k} />}
    </g>
  );
  return (
    <g>
      <ShadowSD f={f} />
      <g filter="url(#bury-c-grey)"><FigureSD f={{ ...f, ballNode: node }} /></g>
    </g>
  );
};

export const Cast: React.FC<{ t: number }> = ({ t }) => {
  const hf = heroFig(t), J = figJoints(hf), d = hf.flip ? -1 : 1, open = handOpen(t);
  const onHill = t >= 388;
  const g = handGeo(J.handN, J.elbowN, palmVec(t, d));
  const inFist = t < 258 || t >= 590;
  const seedPalm = t >= 258 && t < 262 ? lerpV(addV(addV(J.handN, mulV(g.dir, 11 * HS)), mulV(g.n, 8 * HS)), SEED_AT, sm(259.5, 262, t)) : null;
  const seedSoilOp = t < 262 ? 0 : 1 - sm(326, 340, t);
  const fall = t >= SEED_DROP[0] && t < 590 ? fallingSeed(t) : null;
  const fistGlow = inFist && open < 0.3 ? addV(J.handN, mulV(g.dir, 7 * HS)) : null;
  const mocks = mockVisible(t) ? [0, 1, 2].map((i) => ({ i, ...mockFig(i, t) })) : [];
  return (
    <g>
      <CastDefs />
      {/* THE HERO */}
      {onHill && <ellipse cx={HERO.moundX} cy={TOP + 3} rx={46} ry={6} fill="#000" opacity={0.5} filter="url(#sdf-shadow)" />}
      <FigureSD f={hf} />
      {seedSoilOp > 0.01 && <Seed p={SEED_AT} glow={seedSoilOp * (0.8 + 0.2 * Math.sin(t * 0.3))} />}
      <Hand w={J.handN} e={J.elbowN} open={open} pv={palmVec(t, d)} />
      {fistGlow && <circle cx={fistGlow[0]} cy={fistGlow[1]} r={11} fill={GOLD} opacity={0.22} filter="url(#bury-c-glow)" />}
      {seedPalm && <Seed p={seedPalm} r={0.9} />}
      {fall && <Seed p={fall} r={1.1} rot={20 + (t < SEED_DROP[1] ? (t - SEED_DROP[0]) * 14 : 300)} />}
      {/* THE MOCKERS */}
      {mocks.map((m) => <GreyFig key={m.i} f={m.f} sv={m.sv} load={bladeLoad(m.i, t)} />)}
      {/* THE FLYING LOADS */}
      {LOADS.map(([L, word], i) => {
        const R = L - REL;
        if (t < R || t > L + 6) return null;
        const p0 = releaseAt(i), p1 = LAND[i];
        if (t <= L) {
          const v = (t - R) / REL, dm = THROWER[i] === 0 ? 1 : -1;
          const x = lerp(p0[0], p1[0], v), y = lerp(p0[1], p1[1], v) - 90 * 4 * v * (1 - v) * (p1[1] < p0[1] + 150 ? 1 : 0.6);
          return <Clump key={i} x={x} y={y} rot={dm * 40 * v} word={word} seed={i + 1} k={lerp(0.62, 1, Math.min(1, v * 2))} />;
        }
        const a = t - L;
        return (
          <g key={i}>
            {[0, 1, 2, 3, 4, 5].map((k) => {
              const ang = Math.PI * (1.1 + 0.8 * hash(i * 7 + k)), sp = 7 + 6 * hash(i * 3 + k);
              return <circle key={k} cx={p1[0] + Math.cos(ang) * sp * a} cy={p1[1] + Math.sin(ang) * sp * a + 0.9 * a * a} r={Math.max(0.5, 3 - 0.3 * a)} fill={EARTH_LT} opacity={1 - a / 6} />;
            })}
          </g>
        );
      })}
    </g>
  );
};

/** heads (world) for the HUD bubbles: hero and the mocker who speaks ("STAY DOWN." = M1); null when not visible */
export const heads = (t: number): { hero: { x: number; y: number; r: number } | null; speaker: { x: number; y: number; r: number } | null } => ({
  hero: headOf(heroFig(t)),
  speaker: t < 230 ? headOf(mockFig(1, t).f) : null,
});
