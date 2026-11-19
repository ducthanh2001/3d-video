// Scene 3 (ski slope) of "Work hard in silence" (SCRIPT-work-in-silence-99f.md): 171 f = 5.7 s, one WIDE moonlit shot.
// A night slope: the run starts at the top right, a snow kicker sits in the middle, a landing knoll on the right, the finish flat
// below. LOUD (grey, on skis, bottom left, never moves off his spot) poses and shouts "WATCH ME!" for a crowd of 12 spectators at the
// bottom, every one filming him (CAMERAS 12 / 0). QUIET (white) pushes off at the top without a sound, carves one long traverse,
// turns at the left (spray), tucks down the in-run, pops off the kicker (95) and does ONE jump across the moon: tuck + mute grab,
// slow motion at the apex (101-121), spots the landing, lands (128) with a snow burst and GOLD rings, skids to a stop.
// From 112 the crowd turns, one by one from the right (nearest to QUIET) to the left, cameras swinging from LOUD to QUIET and
// flashing, their video-light beams sweeping across; each turn moves one camera across the counters (LOUD 12 -> 0 red, QUIET 0 -> 12 gold). LOUD shouts once more (140):
// nobody turns, his bubble shrinks, he lowers his poles.
// Sound cues (local frames): flashes on LOUD 2 9 49 53 88 · LOUD shouts 8, 46 (bubble 7-30, 45-62), ski clacks 61 67 73
// · QUIET pole plant 7, push-off 9-15, carve spray 17-86 · turn 62-72 (flip + spray burst ~69) · kicker transition 86.6, take-off 95
// · slow-mo 101-121 (apex ~108, over the moon) · camera push 90-106, back 117-131 · landing 128 (shake, burst, gold rings 128 + 137)
// · skid stop 134-145 · crowd swing 112-139 (one turn every ~1.8 f), flashes from ~119 · last shout 140 (bubble fades by 160).
import React from "react";
import { D2R, EaseName, V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { HIP_H, Hero, HeroLook, Joints, Pose, solvePose } from "../../kit/hero";
import { Glow } from "../../kit/fx";
import { Bubble, Count, GOLD, LOUD_LOOK, LaneLabel, NoiseRings, RED, YOU_LOOK, cam, rnd } from "./common";

const INK = "#0b0b0d";
const H = HIP_H;
const T_POP = 95, T_LAND = 128;
const LX = 150, LY = 1465, LS = 0.74; // LOUD's spot on the finish flat
const BUB: V = [372, 1126]; // LOUD's speech bubble
const SHOUTS = [8, 46];
const LAST_SHOUT = 140;
const CLACKS = [61, 67, 73];
const PL = 212; // pole length (local units)
const SKI = "#262a30", SKI_TOP = "#a9c0c8", BOOT = "#1b1d21";
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

// ---------------------------------------------------------------- time: one speed ramp (slow motion around the apex)
const SLOW = (t: number) => 1 - 0.64 * ease.inOut(seg(t, 101, 106)) * (1 - ease.inOut(seg(t, 116, 121)));
const E_TAB = (() => { const a = [0]; for (let i = 1; i <= 180 * 4; i++) { const t = i / 4; a.push(a[i - 1] + 0.125 * (SLOW(t - 0.25) + SLOW(t))); } return a; })();
/** effective (slowed) time */
const E = (t: number) => { const f = clamp(t, 0, 179.9) * 4, i = Math.floor(f); return lerp(E_TAB[i], E_TAB[i + 1], f - i) + Math.min(0, t); };

// ---------------------------------------------------------------- the run (root points on the snow), cubic/quadratic Beziers
const S0: V = [905, 766];
const LIP: V = [480, 1122];
const SEGS: V[][] = [
  [S0, [720, 774], [440, 862], [252, 930]], // the traverse: one long carving arc
  [[252, 930], [194, 951], [164, 994], [212, 1026]], // the turn (bulges left)
  [[212, 1026], [262, 1060], [292, 1208], [346, 1220]], // the in-run
  [[346, 1220], [398, 1230], LIP], // the kicker transition up to the lip
];
const bez = (p: V[], u: number): V => {
  const w = 1 - u;
  if (p.length === 3) return [w * w * p[0][0] + 2 * w * u * p[1][0] + u * u * p[2][0], w * w * p[0][1] + 2 * w * u * p[1][1] + u * u * p[2][1]];
  return [
    w * w * w * p[0][0] + 3 * w * w * u * p[1][0] + 3 * w * u * u * p[2][0] + u * u * u * p[3][0],
    w * w * w * p[0][1] + 3 * w * w * u * p[1][1] + 3 * w * u * u * p[2][1] + u * u * u * p[3][1],
  ];
};
const RUN = (() => {
  const pts: V[] = [], cum: number[] = [], ends: number[] = [];
  SEGS.forEach((sg, k) => {
    for (let i = k === 0 ? 0 : 1; i <= 200; i++) {
      const p = bez(sg, i / 200);
      cum.push(pts.length ? cum[cum.length - 1] + Math.hypot(p[0] - pts[pts.length - 1][0], p[1] - pts[pts.length - 1][1]) : 0);
      pts.push(p);
    }
    ends.push(cum[cum.length - 1]);
  });
  // resample to uniform 1 px steps
  const L = cum[cum.length - 1], n = Math.ceil(L), U: V[] = [];
  let j = 0;
  for (let i = 0; i <= n; i++) {
    const s = Math.min(i, L);
    while (j < cum.length - 2 && cum[j + 1] < s) j++;
    const u = (s - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]);
    U.push(lerpV(pts[j], pts[j + 1], clamp(u)));
  }
  return { U, L, ends };
})();
const runAt = (s: number) => {
  const f = clamp(s, 0, RUN.L), i = Math.min(Math.floor(f), RUN.U.length - 2), u = f - i;
  const p = lerpV(RUN.U[i], RUN.U[i + 1], u);
  const a = RUN.U[Math.max(0, i - 3)], b = RUN.U[Math.min(RUN.U.length - 1, i + 4)];
  return { p, tan: [b[0] - a[0], b[1] - a[1]] as V };
};
// distance along the run: a speed profile (push-off, carve, slight check in the turn, faster down the in-run), normalised so the
// skier reaches the lip exactly at T_POP
const VPROF: [number, number][] = [[8, 0], [11, 0.25], [18, 1], [52, 1.12], [64, 1.0], [72, 1.02], [88, 1.62], [95, 1.5]];
const vprof = (t: number) => {
  if (t <= VPROF[0][0]) return 0;
  for (let i = 1; i < VPROF.length; i++) if (t <= VPROF[i][0]) return lerp(VPROF[i - 1][1], VPROF[i][1], ease.inOut((t - VPROF[i - 1][0]) / (VPROF[i][0] - VPROF[i - 1][0])));
  return VPROF[VPROF.length - 1][1];
};
const S_TAB = (() => { const a = [0]; for (let i = 1; i <= T_POP * 4; i++) a.push(a[i - 1] + 0.125 * (vprof((i - 1) / 4) + vprof(i / 4))); const k = RUN.L / a[a.length - 1]; return a.map((v) => v * k); })();
const sRun = (t: number) => { const f = clamp(t, 0, T_POP) * 4, i = Math.min(Math.floor(f), S_TAB.length - 2); return lerp(S_TAB[i], S_TAB[i + 1], f - i); };
const tAtS = (s: number) => { for (let i = 1; i < S_TAB.length; i++) if (S_TAB[i] >= s) return (i - 1 + (s - S_TAB[i - 1]) / Math.max(1e-6, S_TAB[i] - S_TAB[i - 1])) / 4; return T_POP; };
const T_TR = tAtS(RUN.ends[0]); // traverse ends, the turn begins
const T_TE = tAtS(RUN.ends[1]); // the turn ends
const T_B = tAtS(RUN.ends[2]); // the kicker transition begins
const T_MID = (() => { for (let s = RUN.ends[0]; s < RUN.ends[1]; s += 0.5) if (runAt(s).tan[0] > 0) return tAtS(s); return (T_TR + T_TE) / 2; })();

// ---------------------------------------------------------------- the landing knoll and the run-out plateau
const yLand = (x: number) => 1262 + 103 * ease.inOut((x - 760) / 200);
const slopeLand = (x: number) => (Math.atan((yLand(x + 1) - yLand(x - 1)) / 2) / D2R);
const X_LAND = 830, X_STOP = 965, T_STOP = 145;
const xRide = (t: number) => { const u = seg(t, T_LAND, T_STOP); return X_LAND + (X_STOP - X_LAND) * (1 - (1 - u) * (1 - u)); };

// ---------------------------------------------------------------- skier poses (local units, facing +x, ground under the root)
// SP = a pose without feet + the two pole angles (deg from straight down, + = tip forward) + how far the feet are pulled up (air).
type SP = { hip: V; lean: number; head: number; hN: V; hF: V; pN: number; pF: number; tuck: number; elbow?: number };
const mixSP = (a: SP, b: SP, k: number): SP => ({
  hip: lerpV(a.hip, b.hip, k), lean: lerp(a.lean, b.lean, k), head: lerp(a.head, b.head, k), hN: lerpV(a.hN, b.hN, k), hF: lerpV(a.hF, b.hF, k),
  pN: lerp(a.pN, b.pN, k), pF: lerp(a.pF, b.pF, k), tuck: lerp(a.tuck, b.tuck, k), elbow: k < 0.5 ? a.elbow : b.elbow,
});
const keyed = (t: number, ks: [number, SP, EaseName?][]): SP => {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) return mixSP(ks[i - 1][1], ks[i][1], ease[ks[i][2] ?? "inOut"]((t - ks[i - 1][0]) / Math.max(1e-6, ks[i][0] - ks[i - 1][0])));
  return ks[ks.length - 1][1];
};
/** feet on a slope of angle a (deg, + = going downhill), ankles 12 above the snow; `tuck` pulls them up toward the hip */
const feetOn = (a: number, tuck: number): [V, V] => {
  const ar = a * D2R, f = (d: number, l: number): V => [d + 12 * Math.sin(ar) + l * 0.5, d * Math.tan(ar) - 12 * Math.cos(ar) - l];
  return [f(13, tuck), f(-15, tuck * 0.92)];
};
/** the full pose: body stays near-perpendicular to the slope (hip forward + lean going downhill, back going up the kicker) */
const toPose = (sp: SP, a: number): Pose => {
  const ar = a * D2R, [fN, fF] = feetOn(a, sp.tuck);
  return { hip: [sp.hip[0] + Math.sin(ar) * 0.26 * -sp.hip[1], sp.hip[1] - 8], lean: sp.lean + 0.35 * a, head: sp.head - 0.25 * a, hN: sp.hN, hF: sp.hF, fN, fF, elbow: sp.elbow };
};

const Q_READY: SP = { hip: [-2, -178], lean: 8, head: 4, hN: [38, 70], hF: [26, 74], pN: 14, pF: 10, tuck: 0 };
const Q_REACH: SP = { hip: [0, -170], lean: 22, head: -6, hN: [100, 16], hF: [92, 22], pN: 34, pF: 30, tuck: 0 };
const Q_PUSH: SP = { hip: [-6, -150], lean: 54, head: -12, hN: [-14, 118], hF: [-28, 114], pN: -60, pF: -64, tuck: 0 };
const Q_CARVE: SP = { hip: [-8, -150], lean: 24, head: -14, hN: [58, 46], hF: [64, 30], pN: -50, pF: -44, tuck: 0 };
const Q_CARVE2: SP = { hip: [-6, -134], lean: 30, head: -16, hN: [52, 62], hF: [68, 22], pN: -40, pF: -54, tuck: 0 };
const Q_TURN: SP = { hip: [-4, -122], lean: 32, head: -12, hN: [86, 52], hF: [56, 30], pN: 20, pF: -50, tuck: 0 };
const Q_TUCK: SP = { hip: [-10, -118], lean: 48, head: -34, hN: [66, 30], hF: [60, 38], pN: -100, pF: -96, tuck: 0 };
const Q_COMP: SP = { hip: [-4, -106], lean: 40, head: -26, hN: [70, 36], hF: [62, 44], pN: -96, pF: -92, tuck: 0 };
const Q_POP: SP = { hip: [6, -186], lean: 10, head: -12, hN: [88, -8], hF: [80, 2], pN: -72, pF: -66, tuck: 0 };
const Q_AIR: SP = { hip: [0, -156], lean: 54, head: -30, hN: [60, 70], hF: [96, 34], pN: -128, pF: -80, tuck: 74 };
const Q_EXT: SP = { hip: [2, -178], lean: 14, head: 18, hN: [82, 22], hF: [74, 30], pN: -62, pF: -58, tuck: 4 };
const Q_LAND: SP = { hip: [-10, -102], lean: 36, head: 6, hN: [82, 36], hF: [72, 46], pN: -70, pF: -66, tuck: 0 };
const Q_SKID: SP = { hip: [-22, -138], lean: 4, head: -4, hN: [76, 20], hF: [42, 54], pN: -22, pF: -40, tuck: 0 };
const Q_STAND: SP = { hip: [0, -184], lean: 2, head: 8, hN: [30, 108], hF: [14, 112], pN: 10, pF: 6, tuck: 0 };

const QKEYS: [number, SP, EaseName?][] = [
  [0, Q_READY], [3, Q_READY], [7, Q_REACH, "out"], [9, Q_REACH], [15, Q_PUSH, "inOut"], [22, Q_CARVE],
  [T_TR - 14, Q_CARVE2], [T_TR - 4, Q_CARVE], [T_MID, Q_TURN, "inOut"], [T_TE + 1, Q_CARVE2], [T_TE + 6, Q_TUCK],
  [T_B, Q_TUCK], [T_B + 4, Q_COMP, "out"], [92, Q_COMP], [T_POP, Q_POP, "out"],
];
const LANDKEYS: [number, SP, EaseName?][] = [[T_LAND, Q_EXT], [T_LAND + 5, Q_LAND, "out"], [T_LAND + 8, Q_LAND], [T_LAND + 13, Q_SKID], [T_STOP + 1, Q_SKID], [T_STOP + 10, Q_STAND, "inOut"]];
const groundSP = (t: number): SP => {
  if (t > 22 && t < T_TR - 14) return mixSP(Q_CARVE, Q_CARVE2, 0.5 + 0.5 * Math.sin((t - 22) * 0.21)); // pumping the carve
  return keyed(t, QKEYS);
};

// ---------------------------------------------------------------- QUIET's state at any time
type QS = { root: V; pose: Pose; a: number; sx: number; s: number; skiK: number; hip: V; poles: [number, number] };
const hipW = (root: V, pose: Pose, sx: number, s: number): V => [root[0] + sx * pose.hip[0] * s, root[1] + pose.hip[1] * s];
const groundState = (t: number): QS => {
  const sr = sRun(t), r = runAt(sr), n = Math.hypot(r.tan[0], r.tan[1]) || 1;
  const dir = r.tan[0] >= 0 ? 1 : -1;
  const a = clamp(Math.atan2(r.tan[1], Math.abs(r.tan[0])) / D2R, -52, 44);
  const sx = dir * Math.max(0.26, Math.min(1, (Math.abs(r.tan[0]) / n) * 3.2));
  const s = lerp(0.6, 0.7, sr / RUN.L);
  const sp = groundSP(t), pose = toPose(sp, a);
  return { root: r.p, pose, a, sx, s, skiK: 1, hip: hipW(r.p, pose, sx, s), poles: [sp.pN, sp.pF] };
};
const A_LIP = groundState(T_POP).a;
const POP_STATE = groundState(T_POP);
const A_LAND = slopeLand(X_LAND);
const landPose0 = toPose(Q_EXT, A_LAND);
const HIP0 = POP_STATE.hip, HIP1 = hipW([X_LAND, yLand(X_LAND)], landPose0, 1, 0.8);
const FLY_H = 300;
const flyU = (t: number) => (E(t) - E(T_POP)) / (E(T_LAND) - E(T_POP));
const flyHip = (u: number): V => [lerp(HIP0[0], HIP1[0], u), HIP0[1] + (HIP1[1] - HIP0[1]) * u - 4 * FLY_H * u * (1 - u)];
const U_APEX = clamp(0.5 - (HIP1[1] - HIP0[1]) / (8 * FLY_H));

const airState = (t: number): QS => {
  const u = flyU(t);
  const a = u < U_APEX ? lerp(A_LIP, -4, ease.out(u / U_APEX)) : lerp(-4, A_LAND, ease.in((u - U_APEX) / (1 - U_APEX)));
  let sp: SP;
  if (u < 0.1) sp = mixSP(Q_POP, Q_AIR, ease.out(u / 0.1) * 0.6);
  else if (u < 0.24) sp = mixSP(mixSP(Q_POP, Q_AIR, 0.6), Q_AIR, ease.inOut((u - 0.1) / 0.14));
  else if (u < 0.62) sp = Q_AIR;
  else if (u < 0.86) sp = mixSP(Q_AIR, Q_EXT, ease.inOut((u - 0.62) / 0.24));
  else sp = Q_EXT;
  let pose = toPose(sp, a);
  // the mute grab: the near hand reaches the near ski in front of the boot
  const g = clamp((u - 0.12) / 0.12) * (1 - clamp((u - 0.6) / 0.12));
  if (g > 0) {
    const j = solvePose(pose), tgt: V = [j.aN[0] + 18, j.aN[1] + 10];
    pose = { ...pose, hN: lerpV(pose.hN, [tgt[0] - j.sh[0], tgt[1] - j.sh[1]], ease.inOut(g)) };
  }
  const s = lerp(0.7, 0.8, u), hip = flyHip(u);
  const root: V = [hip[0] - pose.hip[0] * s, hip[1] - pose.hip[1] * s];
  return { root, pose, a, sx: 1, s, skiK: 1, hip, poles: [sp.pN, sp.pF] };
};
const landState = (t: number): QS => {
  const x = xRide(t), root: V = [x, yLand(x)], a = slopeLand(x);
  const sp = keyed(t, LANDKEYS);
  const pose = toPose(sp, a);
  const skiK = 1 - 0.4 * ease.inOut(seg(t, 134, 139)) * (1 - ease.inOut(seg(t, 150, 158)));
  const br = t > 156 ? Math.sin((t - 156) * 0.12) * 1.5 : 0;
  pose.hip = [pose.hip[0], pose.hip[1] + br];
  return { root, pose, a, sx: 1, s: 0.8, skiK, hip: hipW(root, pose, 1, 0.8), poles: [sp.pN, sp.pF] };
};
const qState = (t: number): QS => (t < T_POP ? groundState(t) : t < T_LAND ? airState(t) : landState(t));

// ---------------------------------------------------------------- LOUD's poses (flat ground)
const L_V: SP = { hip: [0, -180], lean: -6, head: -22, hN: [54, -128], hF: [-44, -126], pN: 172, pF: -168, tuck: 0 };
const L_SHOUT: SP = { hip: [8, -170], lean: 18, head: -26, hN: [120, -66], hF: [-34, -118], pN: 118, pF: -166, tuck: 0 };
const L_GOG: SP = { hip: [0, -182], lean: 0, head: -8, hN: [34, -40], hF: [26, -48], pN: 12, pF: 8, tuck: 0, elbow: -1 };
const L_WIG = (t: number): SP => { const w = Math.sin((t - 34) * 0.62); return { hip: [16 * w, -174], lean: -8 * w, head: -10 + 4 * w, hN: [98, 8 - 10 * w], hF: [-86, -2 + 10 * w], pN: 96, pF: -98, tuck: 0 }; };
const L_CROUCH: SP = { hip: [-8, -136], lean: 26, head: -12, hN: [-22, 96], hF: [-38, 92], pN: -42, pF: -46, tuck: 0 };
const L_HOPAIR: SP = { hip: [0, -178], lean: 2, head: -18, hN: [70, -40], hF: [-60, -46], pN: 120, pF: -120, tuck: 24 };
const L_FLEX = (t: number): SP => { const p = Math.max(0, Math.sin((t - 84) * 0.55)); return { hip: [0, -182], lean: -4 - 2 * p, head: -14 - 4 * p, hN: [52, -60 - 8 * p], hF: [-44, -62 - 8 * p], pN: 162, pF: -162, tuck: 0, elbow: -1 }; };
const L_WAVE = (t: number): SP => { const w = Math.sin((t - 98) * 0.5); return { hip: [0, -182], lean: -4, head: -18, hN: [42 + 34 * w, -128], hF: [-8, 112], pN: 180 - 30 * w, pF: 4, tuck: 0 }; };
const L_LOOK: SP = { hip: [0, -184], lean: -6, head: 0, hN: [58, 30], hF: [-18, 72], pN: 62, pF: -8, tuck: 0 };
const L_SHOUT3: SP = { hip: [6, -176], lean: 12, head: -18, hN: [100, -40], hF: [-18, 84], pN: 122, pF: 2, tuck: 0 };
const L_SAD = (t: number): SP => { const b = Math.sin(t * 0.1); return { hip: [0, -170 + b], lean: 24 + b, head: 42, hN: [16, 126], hF: [4, 128], pN: 28, pF: 16, tuck: 0 }; };

const HOPS = [55, 61, 67]; // load starts; airborne +2 .. +6
const loudSP = (t: number): SP => {
  if (t < 4) return mixSP(L_V, { ...L_V, hN: [58, -136], hF: [-48, -132] }, 0.5 + 0.5 * Math.sin(t * 0.9));
  if (t < 24) return keyed(t, [[4, L_V], [8, L_SHOUT, "out"], [21, L_SHOUT], [24, L_SHOUT]]);
  if (t < 34) return keyed(t, [[24, L_SHOUT], [29, L_GOG], [34, L_GOG]]);
  if (t < 42) return mixSP(L_GOG, L_WIG(t), ease.inOut(seg(t, 34, 37)));
  if (t < 55) return keyed(t, [[42, L_WIG(42)], [46, L_SHOUT, "out"], [55, L_SHOUT]]);
  if (t < 75) {
    const ks: [number, SP, EaseName?][] = [[55, L_SHOUT]];
    HOPS.forEach((h, i) => { ks.push([h + 1.5, L_CROUCH, "in"], [h + 3.5, L_HOPAIR, "out"], [h + 6, L_CROUCH, "in"]); if (i === 2) ks.push([h + 8, L_CROUCH]); });
    return keyed(t, ks);
  }
  if (t < 98) return mixSP(L_CROUCH, L_FLEX(t), ease.inOut(seg(t, 75, 82)));
  if (t < 124) return mixSP(L_FLEX(98), L_WAVE(t), ease.inOut(seg(t, 98, 103)));
  if (t < 136) return mixSP(L_WAVE(124 + 3 * ease.out(seg(t, 124, 130))), L_LOOK, ease.inOut(seg(t, 124, 131)));
  if (t < 147) return keyed(t, [[136, L_LOOK], [140, L_SHOUT3, "out"], [147, L_SHOUT3]]);
  return mixSP(L_SHOUT3, L_SAD(t), ease.inOut(seg(t, 147, 158)));
};
const loudLift = (t: number) => { for (const h of HOPS) { const u = (t - h - 2) / 4; if (u > 0 && u < 1) return 30 * Math.sin(Math.PI * u); } return 0; };
const loudFlail = (t: number) => { let f = 0; for (const s of [...SHOUTS, LAST_SHOUT]) f = Math.max(f, Math.sin(Math.PI * clamp((t - s + 1) / 14)) * (s === LAST_SHOUT ? 0.4 : 1)); return f; };
const loudSPx = (t: number): SP => {
  let sp = loudSP(t);
  const fl = loudFlail(t);
  if (fl > 0) sp = { ...sp, hN: [sp.hN[0] + 8 * fl * Math.sin(t * 1.3), sp.hN[1] + 18 * fl * Math.sin(t * 1.3)], pN: sp.pN + 12 * fl * Math.sin(t * 1.3), head: sp.head + 5 * fl * Math.sin(t * 1.1) };
  if (t > 24 && t < 34) sp = { ...sp, hN: [sp.hN[0] + 3 * Math.sin(t * 1.6), sp.hN[1] + 3 * Math.cos(t * 1.6)] }; // fiddling with the goggles
  return sp;
};

// ---------------------------------------------------------------- gear drawn in a figure's local frame
const Ski: React.FC<{ ank: V; a: number; k?: number; far?: boolean }> = ({ ank, a, k = 1, far }) => {
  const x0 = -74 * k, x1 = 92 * k, y = 13;
  const d = `M${x0} ${y} L${x1 - 18 * k} ${y} Q${x1} ${y} ${x1 + 8 * k} ${y - 13}`;
  return (
    <g transform={`translate(${ank[0].toFixed(1)} ${ank[1].toFixed(1)}) rotate(${a.toFixed(2)})`} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={d} stroke={INK} strokeWidth={11} />
      <path d={d} stroke={far ? "#1a1d22" : SKI} strokeWidth={6} />
      <path d={`M${x0 + 6} ${y - 2} L${x1 - 22 * k} ${y - 2}`} stroke={SKI_TOP} strokeWidth={1.6} opacity={far ? 0.3 : 0.7} />
      <rect x={-13} y={-13} width={30} height={25} rx={7} fill={BOOT} stroke={INK} strokeWidth={3} />
    </g>
  );
};
/** a pole from the wrist; ang = deg from straight down (+ = tip forward); clipped where it meets the snow line y = x*tan(g) */
const Pole: React.FC<{ w: V; ang: number; g?: number | null; far?: boolean }> = ({ w, ang, g = 0, far }) => {
  const dx = Math.sin(ang * D2R), dy = Math.cos(ang * D2R);
  let L = PL;
  if (g !== null) {
    const tg = Math.tan(g * D2R), den = dy - dx * tg; // solve w + d*l on y = x*tg
    if (den > 1e-3) { const l = (w[0] * tg - w[1]) / den; if (l > 20 && l < L) L = l; }
  }
  const a: V = [w[0] - dx * 16, w[1] - dy * 16], b: V = [w[0] + dx * L, w[1] + dy * L], bk: V = [w[0] + dx * (L - 22), w[1] + dy * (L - 22)];
  return (
    <g strokeLinecap="round">
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={8} />
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={far ? "#7c858c" : "#c9d3d8"} strokeWidth={3.5} />
      {L >= PL - 1 && <ellipse cx={bk[0]} cy={bk[1]} rx={11} ry={4} transform={`rotate(${(-ang).toFixed(1)} ${bk[0].toFixed(1)} ${bk[1].toFixed(1)})`} fill="none" stroke={INK} strokeWidth={3} />}
      <circle cx={a[0]} cy={a[1]} r={6} fill={BOOT} stroke={INK} strokeWidth={2} />
    </g>
  );
};
const Goggles: React.FC<{ j: Joints }> = ({ j }) => {
  const R = 31 * 1.18, ang = Math.atan2(j.head[1] - j.neck[1], j.head[0] - j.neck[0]) / D2R + 90;
  return (
    <g transform={`translate(${j.head[0].toFixed(1)} ${j.head[1].toFixed(1)}) rotate(${ang.toFixed(1)})`}>
      <path d={`M${-R * 0.98} ${-R * 0.12} Q0 ${-R * 0.3} ${R * 0.4} ${-R * 0.16}`} stroke={INK} strokeWidth={6} fill="none" />
      <rect x={R * 0.22} y={-R * 0.4} width={R * 0.86} height={R * 0.46} rx={R * 0.2} fill="#1d2126" stroke={INK} strokeWidth={3} />
      <path d={`M${R * 0.4} ${-R * 0.28} L${R * 0.86} ${-R * 0.28}`} stroke="#9fc3d0" strokeWidth={2.4} opacity={0.75} strokeLinecap="round" />
    </g>
  );
};
/** a skier: Hero + skis + poles + goggles; `sx` mirrors (and squeezes during the turn) about the root */
const Skier: React.FC<{ root: V; pose: Pose; s: number; sx: number; a: number; poles: [number, number]; look: HeroLook; skiK?: number; air?: boolean; shadow?: number }> = ({ root, pose, s, sx, a, poles, look, skiK = 1, air, shadow = 0.35 }) => {
  const g = air ? null : a;
  return (
    <g transform={`translate(${root[0].toFixed(1)} ${root[1].toFixed(1)}) scale(${(sx * s).toFixed(4)} ${s.toFixed(4)})`}>
      {shadow > 0 && !air && <ellipse cx={0} cy={4} rx={96 * skiK} ry={9} fill="#000" opacity={shadow} transform={`rotate(${a.toFixed(1)})`} />}
      <Hero x={0} y={0} s={1} pose={pose} look={look} shadow={0}
        behind={(j) => <g><Pole w={j.wF} ang={poles[1]} g={g} far /><Ski ank={j.aF} a={a} k={skiK} far /></g>}
        hold={(j) => <g><Ski ank={j.aN} a={a} k={skiK} /><Goggles j={j} /><Pole w={j.wN} ang={poles[0]} g={g} /></g>} />
    </g>
  );
};

// ---------------------------------------------------------------- snow particles (pure functions of time, fall with gravity)
type Flake = { p: V; r: number; o: number };
/** snow thrown off: one particle every `step` frames from te0 to te1 at `src(te)` with velocity `vel(te, i)`; `time` maps to
 *  effective time (slow motion); particles under `floor(x)` are gone */
const sprayAt = (t: number, te0: number, te1: number, step: number, life: number, seed: number, src: (te: number) => V | null, vel: (te: number, i: number) => V, g = 0.55, time: (x: number) => number = (x) => x, floor?: (x: number) => number): Flake[] => {
  const out: Flake[] = [];
  const tNow = time(t);
  for (let i = 0, te = te0; te <= Math.min(te1, t); i++, te = te0 + i * step) {
    const dt = tNow - time(te);
    if (dt < 0 || dt > life) continue;
    const p0 = src(te);
    if (!p0) continue;
    const v = vel(te, i), x = p0[0] + v[0] * dt, y = p0[1] + v[1] * dt + 0.5 * g * dt * dt;
    if (floor && y > floor(x) + 6) continue;
    out.push({ p: [x, y], r: 1.8 + 3.2 * rnd(seed + i * 7), o: 0.9 * (1 - dt / life) });
  }
  return out;
};
const skiTail = (st: QS): V => { const k = st.sx >= 0 ? 1 : -1; return [st.root[0] - k * 46 * st.s, st.root[1] + 4]; };
const skiTip = (st: QS): V => { const k = st.sx >= 0 ? 1 : -1; return [st.root[0] + k * 60 * st.s, st.root[1] + 2]; };

// ---------------------------------------------------------------- the crowd: 12 spectators, every one filming
type Spec = { x: number; y: number; s: number; phone: boolean; hat: number; cheer: boolean; rank: number; tone: number };
const SPECS: Spec[] = (() => {
  const L: Spec[] = [];
  [352, 456, 560, 664, 768, 870].forEach((x, i) => L.push({ x: x + (rnd(i + 71) - 0.5) * 18, y: 1712 + (rnd(i + 5) - 0.5) * 12, s: 0.5, phone: i % 2 === 1, hat: rnd(i + 30), cheer: i === 1 || i === 4, rank: 0, tone: 0 }));
  [300, 406, 512, 618, 724, 830].forEach((x, i) => L.push({ x: x + (rnd(i + 91) - 0.5) * 18, y: 1884 + (rnd(i + 15) - 0.5) * 10, s: 0.6, phone: i % 2 === 0, hat: rnd(i + 50), cheer: i === 2 || i === 5, rank: 0, tone: 1 }));
  [...L].sort((a, b) => b.x - a.x).forEach((sp, r) => (sp.rank = r));
  return L;
})();
const TURN_D = 6;
const turnStart = (sp: Spec) => 112 + sp.rank * 1.8 + (rnd(sp.rank * 13 + 2) - 0.5) * 0.8;
const turnedN = (t: number) => SPECS.filter((sp) => t >= turnStart(sp) + TURN_D / 2).length;
const LAST_TURN = Math.max(...SPECS.map((sp) => turnStart(sp) + TURN_D / 2));
const EARLY_FLASH: [number, number][] = [[2, 3], [9, 8], [49, 1], [53, 10], [88, 5]]; // [frame, spectator] flashes on LOUD
const flashTimes = (i: number, sp: Spec) => {
  const te = turnStart(sp) + TURN_D;
  const f = [te + 1 + rnd(i * 5 + 1) * 3, te + 11 + rnd(i * 7 + 3) * 14];
  EARLY_FLASH.forEach(([fr, k]) => { if (k === i) f.push(fr); });
  return f;
};
const SPEC_LOOK = (tone: number): HeroLook => ({ body: tone ? "#4a4c53" : "#3c3e45", far: tone ? "#33353a" : "#2a2b30", ink: INK, glow: 0, width: 1.7, head: 1.15 });
const AR = 142;

type SpecView = { sx: number; u: number; pose: Pose; aim: number; dev: V; devW: V; lift: number; T: V; lens: V };
const specView = (sp: Spec, i: number, t: number, loudHead: V, quietAt: V): SpecView => {
  const st = turnStart(sp), u = ease.inOut(seg(t, st, st + TURN_D));
  const face = u < 0.5 ? -1 : 1, sx = face * Math.max(0.22, Math.abs(Math.cos(Math.PI * u)));
  const lift = 7 * Math.sin(Math.PI * seg(t, st, st + TURN_D));
  const hw: V = [sp.x, sp.y - 330 * sp.s];
  const aimTo = (T: V, f: number) => Math.atan2(T[1] - hw[1], (T[0] - hw[0]) * f);
  const aimH = lerp(aimTo(loudHead, -1), aimTo(quietAt, 1), u);
  const bob = 1.5 * Math.sin(t * 0.11 + i * 1.7);
  const base: Pose = { hip: [0, -H - 6 + bob], lean: 2, head: clamp((aimH / D2R) * 0.4, -26, 6), hN: [0, 0], hF: [0, 0], fN: [16, 0], fF: [-14, 0], elbow: 1 };
  const j = solvePose(base);
  // the device is held in front of the face (phones a little higher, at arm's length), pointed at the target
  const hold = clamp(aimH, (sp.phone ? -58 : -34) * D2R, 4 * D2R);
  const dist = (sp.phone ? 100 : 62) * (1 - 0.35 * Math.sin(Math.PI * u));
  const dev: V = [j.head[0] + Math.cos(hold) * dist, j.head[1] + Math.sin(hold) * dist + (sp.phone ? -6 : 10)];
  const devW: V = [sp.x + sx * dev[0] * sp.s, sp.y - lift + dev[1] * sp.s];
  const T = lerpV(loudHead, quietAt, u);
  const aim = Math.atan2(T[1] - devW[1], (T[0] - devW[0]) * face);
  const hN: V = [dev[0] - j.sh[0] - (sp.phone ? 2 : 8), dev[1] - j.sh[1] + (sp.phone ? 14 : 12)];
  let hF: V = sp.phone ? [8, AR - 16] : [dev[0] - j.sh[0] - 24, dev[1] - j.sh[1] + 18];
  if (sp.cheer) { const c = ease.out(seg(t, st + TURN_D + 2, st + TURN_D + 7)); hF = lerpV(hF, [-20 + 6 * Math.sin(t * 0.7 + i), -AR + 16 + 12 * Math.sin(t * 0.7 + i)], c); }
  const pose: Pose = { ...base, hN, hF, elbow: sp.phone ? 1 : -1 };
  const d = Math.hypot(T[0] - devW[0], T[1] - devW[1]) || 1;
  const lens: V = [devW[0] + ((T[0] - devW[0]) / d) * 40 * sp.s * 1.6, devW[1] + ((T[1] - devW[1]) / d) * 40 * sp.s * 1.6];
  return { sx, u, pose, aim, dev, devW, lift, T, lens };
};
/** the camera's video light: a soft wedge from the lens to its subject */
const Beam: React.FC<{ from: V; to: V; a: number }> = ({ from, to, a }) => {
  const dx = to[0] - from[0], dy = to[1] - from[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
  const w0 = 5, w1 = 18 + d * 0.07;
  const pts = [[from[0] + nx * w0, from[1] + ny * w0], [to[0] + nx * w1, to[1] + ny * w1], [to[0] - nx * w1, to[1] - ny * w1], [from[0] - nx * w0, from[1] - ny * w0]];
  return <path d={"M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L") + " Z"} fill="#dff0ff" opacity={a} />;
};
const Device: React.FC<{ at: V; aim: number; phone: boolean; t: number; i: number }> = ({ at, aim, phone, t, i }) => {
  const rec = Math.floor((t + i * 3) / 9) % 2 === 0;
  return (
    <g transform={`translate(${at[0].toFixed(1)} ${at[1].toFixed(1)}) rotate(${(aim / D2R).toFixed(1)}) scale(1.6)`} strokeLinejoin="round">
      {phone ? (
        <g>
          <rect x={-5} y={-24} width={10} height={48} rx={3} fill="#15171a" stroke={INK} strokeWidth={2.5} />
          <rect x={-9} y={-21} width={5} height={42} rx={2} fill="#cfeaff" />
          <circle cx={-6} cy={-14} r={3.4} fill={RED} opacity={rec ? 1 : 0.25} />
        </g>
      ) : (
        <g>
          <rect x={-30} y={-15} width={50} height={30} rx={6} fill="#2b2e34" stroke={INK} strokeWidth={3} />
          <rect x={18} y={-10} width={18} height={20} rx={3} fill="#1a1c20" stroke={INK} strokeWidth={2.5} />
          <ellipse cx={37} cy={0} rx={3} ry={8} fill="#7fb4d0" />
          <rect x={10} y={-24} width={14} height={9} rx={2} fill="#eef8ff" stroke={INK} strokeWidth={2} />
          <rect x={-42} y={-14} width={10} height={28} rx={2} fill="#cfeaff" stroke={INK} strokeWidth={2} />
          <circle cx={-12} cy={-21} r={4.2} fill={RED} opacity={rec ? 1 : 0.25} />
        </g>
      )}
    </g>
  );
};
const Hat: React.FC<{ j: Joints; kind: number }> = ({ j, kind }) => {
  const R = 31 * 1.15, [x, y] = j.head;
  if (kind < 0.35) return null;
  const c = kind < 0.7 ? "#26282d" : "#5d6168";
  return (
    <g stroke={INK} strokeWidth={3} strokeLinejoin="round">
      <path d={`M${x - R * 1.02} ${y - R * 0.18} Q${x - R} ${y - R * 1.2} ${x} ${y - R * 1.22} Q${x + R} ${y - R * 1.2} ${x + R * 1.02} ${y - R * 0.18} Z`} fill={c} />
      <rect x={x - R * 1.06} y={y - R * 0.4} width={R * 2.12} height={R * 0.3} rx={R * 0.12} fill={kind < 0.7 ? "#3b3e44" : "#7a7e85"} />
      {kind > 0.55 && <circle cx={x} cy={y - R * 1.3} r={R * 0.26} fill={c} />}
    </g>
  );
};

// ---------------------------------------------------------------- scenery
const RIDGE: V[] = [[-120, 878], [80, 868], [260, 852], [460, 826], [640, 800], [820, 776], [960, 768], [1200, 760]];
const ridgeD = "M" + RIDGE.map((p) => `${p[0]} ${p[1]}`).join(" L");
const STARS = Array.from({ length: 50 }, (_, i) => ({ x: rnd(i * 3 + 1) * 1080, y: 20 + rnd(i * 5 + 2) * 760, r: 0.9 + rnd(i * 7 + 3) * 1.6, p: rnd(i + 9) * 6 }));
const PINES = [
  [-10, 880, 1.25], [40, 876, 0.9], [92, 870, 1.1], [150, 866, 0.8],
  [1010, 772, 0.95], [1052, 770, 1.25], [1094, 768, 1.0],
  [1030, 1150, 1.3], [1078, 1180, 1.5], [995, 1210, 1.0],
  [18, 1140, 1.2], [-30, 1200, 1.6], [62, 1180, 0.9],
] as [number, number, number][];
const Pine: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) => {
  const h = 120 * k, w = 46 * k, tiers = [0, 0.3, 0.56];
  return (
    <g>
      <rect x={x - 5 * k} y={y - 14 * k} width={10 * k} height={16 * k} fill="#081013" />
      {tiers.map((f, i) => {
        const top = y - h + f * h * 0.9, bot = y - 10 * k - (2 - i) * h * 0.18, ww = w * (0.55 + i * 0.25);
        return (
          <g key={i}>
            <path d={`M${x} ${top} L${x + ww} ${bot} L${x - ww} ${bot} Z`} fill="#0a161a" />
            <path d={`M${x} ${top} L${x - ww * 0.92} ${bot - 2} L${x - ww * 0.5} ${bot - 6} Z`} fill="#b9d2da" opacity={0.28} />
          </g>
        );
      })}
    </g>
  );
};
const FAR1 = "M-120 900 L-40 800 L60 840 L170 740 L300 830 L390 790 L520 846 L620 780 L700 812 L800 760 L1200 760 L1200 1000 L-120 1000 Z";
const FAR1_SNOW = "M170 740 L140 770 L165 765 L185 778 L210 760 Z M-40 800 L-62 826 L-40 820 L-20 830 Z M620 780 L598 800 L618 796 L640 806 Z";
const KICKER = `M300 1240 Q318 1230 346 1220 Q402 1230 ${LIP[0]} ${LIP[1]} L${LIP[0] + 4} ${LIP[1] - 3} Q${LIP[0] + 10} ${LIP[1] - 6} ${LIP[0] + 30} ${LIP[1] - 5} Q${LIP[0] + 40} ${LIP[1] - 4} ${LIP[0] + 42} ${LIP[1] + 8} L${LIP[0] + 50} 1232 Q${LIP[0] + 54} 1240 ${LIP[0] + 70} 1240 Z`;
const KICKER_SIDE = `M${LIP[0] + 30} ${LIP[1] - 5} Q${LIP[0] + 40} ${LIP[1] - 4} ${LIP[0] + 42} ${LIP[1] + 8} L${LIP[0] + 50} 1232 Q${LIP[0] + 54} 1240 ${LIP[0] + 70} 1240 L${LIP[0] + 20} 1240 L${LIP[0] + 22} ${LIP[1] + 10} Z`;
const KNOLL = (() => {
  let d = "M600 1450 C628 1340 660 1262 720 1262";
  for (let x = 720; x <= 1200; x += 10) d += ` L${x} ${yLand(x).toFixed(1)}`;
  return d + " L1200 1450 Z";
})();
const KNOLL_RIM = (() => { let d = "M640 1330 C660 1280 680 1262 720 1262"; for (let x = 720; x <= 1200; x += 10) d += ` L${x} ${yLand(x).toFixed(1)}`; return d; })();

// ---------------------------------------------------------------- camera
const camAt = (t: number) => {
  const push = ease.inOut(seg(t, 90, 106)) * (1 - ease.inOut(seg(t, 117, 131)));
  let x = lerp(540, 600, push), y = lerp(960, 985, push);
  const z = 1 + 0.1 * push;
  if (t >= T_LAND) { const d = t - T_LAND; y += 9 * Math.exp(-d / 4) * Math.sin(d * 2.6); x += 5 * Math.exp(-d / 4) * Math.sin(d * 3.3); }
  return { x, y, z };
};

// ---------------------------------------------------------------- the scene
export const Scene3: React.FC<{ t: number }> = ({ t }) => {
  const C = camAt(t);
  const Eq = E(t);
  const q = qState(t), air = t >= T_POP && t < T_LAND;

  // LOUD
  const lLift = loudLift(t), lSP = loudSPx(t), lPose = toPose(lSP, 0), lRoot: V = [LX, LY - lLift];
  const lj = solvePose(lPose), lHead: V = [LX + lj.head[0] * LS, LY - lLift + lj.head[1] * LS];
  const lMouth: V = [lHead[0] + 30 * LS, lHead[1] + 6];

  // crowd
  const qTarget: V = [q.hip[0], q.hip[1] - 40];
  const views = SPECS.map((sp, i) => specView(sp, i, t, lHead, qTarget));
  const n = turnedN(t);
  const lastChange = Math.max(-99, ...SPECS.map((sp) => turnStart(sp) + TURN_D / 2).filter((x) => x <= t));
  const tick = t - lastChange < 8 ? 1 + 0.16 * Math.sin((Math.PI * (t - lastChange)) / 8) : 1;
  const fin = t >= LAST_TURN ? 1 + 0.3 * Math.sin(Math.PI * seg(t, LAST_TURN, LAST_TURN + 10)) : 1;

  // snow
  const carve = sprayAt(t, 17, T_B, 0.5, 15, 11, (te) => skiTail(groundState(te)), (te, i) => { const k = groundState(te).sx >= 0 ? 1 : -1; return [-k * (1.5 + 3 * rnd(i * 3 + 1)), -(2.6 + 3.4 * rnd(i * 5 + 2))]; }, 0.55);
  const turnSpray = sprayAt(t, T_MID - 4, T_MID + 3, 0.25, 22, 23, (te) => { const st = groundState(te); return [st.root[0] - 10, st.root[1] + 2]; }, (te, i) => [-(3 + 7 * rnd(i * 3 + 7)), -(4 + 6 * rnd(i * 11 + 1))], 0.6);
  const lipPuff = sprayAt(t, T_POP - 2, T_POP + 1, 0.2, 18, 31, () => [LIP[0] - 6, LIP[1] + 2], (te, i) => [2 + 5 * rnd(i * 3 + 2), -(5 + 6 * rnd(i * 7 + 4))], 0.6, E);
  const trail = sprayAt(t, T_POP + 1, T_LAND - 1, 0.6, 20, 41, (te) => { const st = airState(te); return [st.root[0] - 20 * st.s + (rnd(te * 13) - 0.5) * 30, st.root[1] + 6]; }, (te, i) => [(rnd(i * 3 + 5) - 0.5) * 2, 0.5 + rnd(i * 9 + 2) * 1.5], 0.18, E);
  const burst = sprayAt(t, T_LAND, T_LAND + 2.5, 0.08, 34, 51, () => [X_LAND + 10, yLand(X_LAND)], (te, i) => { const a = (-150 + 120 * rnd(i * 3 + 1)) * D2R, v = 5 + 10 * rnd(i * 7 + 2); return [Math.cos(a) * v + 4, Math.sin(a) * v]; }, 0.62, (x) => x, yLand);
  const skid = sprayAt(t, 133, T_STOP + 1, 0.3, 18, 61, (te) => skiTip(landState(te)), (te, i) => { const k = 1 - seg(te, 133, T_STOP + 1) * 0.6; return [(4 + 6 * rnd(i * 3 + 3)) * k, -(3 + 6 * rnd(i * 5 + 1)) * k]; }, 0.6, (x) => x, yLand);
  const clackPuffs = CLACKS.flatMap((c, k) => sprayAt(t, c, c + 1, 0.2, 12, 71 + k * 9, () => [LX + (rnd(c) - 0.5) * 60, LY], (te, i) => [(rnd(i * 3 + c) - 0.5) * 7, -(2 + 3 * rnd(i * 5 + c))], 0.55, (x) => x, () => LY));
  const flakes = (fs: Flake[], c = "#eef6f8") => fs.map((f, i) => <circle key={i} cx={f.p[0].toFixed(1)} cy={f.p[1].toFixed(1)} r={f.r.toFixed(1)} fill={c} opacity={f.o.toFixed(2)} />);

  // tracks behind QUIET
  const sNow = t < T_POP ? sRun(t) : RUN.L;
  const trackPts: string[] = [];
  for (let s = 0; s <= sNow; s += 6) { const p = runAt(s).p; trackPts.push(`${p[0].toFixed(1)} ${(p[1] + 3).toFixed(1)}`); }
  const landTrack: string[] = [];
  if (t >= T_LAND) for (let x = X_LAND; x <= xRide(t); x += 5) landTrack.push(`${x} ${(yLand(x) + 3).toFixed(1)}`);

  // flashes
  const flashes: React.ReactNode[] = [];
  SPECS.forEach((sp, i) => flashTimes(i, sp).forEach((tf, k) => {
    const d = t - tf;
    if (d < 0 || d > 4) return;
    const v = views[i], a = 1 - d / 4, p: V = v.lens;
    flashes.push(<g key={`${i}-${k}`}>
      <Glow at={p} r={110 * a + 30} color="#ffffff" a={0.95 * a} />
      <path d={`M${p[0] - 34 * a} ${p[1]} L${p[0] + 34 * a} ${p[1]} M${p[0]} ${p[1] - 34 * a} L${p[0]} ${p[1] + 34 * a}`} stroke="#fff" strokeWidth={4 * a} strokeLinecap="round" />
      <circle cx={p[0]} cy={p[1]} r={9 * a + 3} fill="#fff" />
    </g>);
  }));

  // LOUD's bubble
  const bubK = (s0: number, s1: number) => ease.back(seg(t, s0 - 1, s0 + 4)) * (1 - ease.in(seg(t, s1 - 3, s1)));
  const tail: V = [lMouth[0] + 8, lMouth[1] - 12];
  let bubble: React.ReactNode = null;
  if (t >= 7 && t < 30) bubble = <Bubble x={BUB[0]} y={BUB[1]} s="WATCH ME!" tail={tail} size={40} k={bubK(8, 30)} />;
  else if (t >= 45 && t < 62) bubble = <Bubble x={BUB[0]} y={BUB[1]} s="WATCH ME!" tail={tail} size={40} k={bubK(46, 62)} />;
  else if (t >= 139 && t < 160) {
    const k = ease.back(seg(t, 139, 143)) * lerp(0.9, 0.5, ease.inOut(seg(t, 143, 158)));
    bubble = <Bubble x={BUB[0] - 30 * seg(t, 143, 158)} y={BUB[1] + 30 * seg(t, 143, 158)} s="WATCH ME!" tail={tail} size={40} k={k} op={1 - ease.in(seg(t, 148, 160))} />;
  }

  const snowfall = Array.from({ length: 70 }, (_, i) => {
    const sp = 1.2 + 2.6 * rnd(i * 3 + 1), r = 1.4 + 2.6 * rnd(i * 5 + 2) * (sp / 3);
    const y = ((rnd(i * 7 + 3) * 2100 + sp * Eq * 1.6) % 2100) - 90, x = rnd(i * 11 + 4) * 1200 - 60 + 24 * Math.sin(Eq * 0.04 + i);
    return <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={r.toFixed(1)} fill="#e6f1f5" opacity={0.28 + 0.4 * rnd(i * 13 + 5)} />;
  });

  return (
    <g>
      <defs>
        <linearGradient id="s3-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#02060a" /><stop offset="0.62" stopColor="#0a1820" /><stop offset="1" stopColor="#173540" /></linearGradient>
        <linearGradient id="s3-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7d9ba6" /><stop offset="0.45" stopColor="#58767f" /><stop offset="1" stopColor="#3a545d" /></linearGradient>
        <linearGradient id="s3-flat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6f8c96" /><stop offset="0.5" stopColor="#5a7680" /><stop offset="1" stopColor="#33474e" /></linearGradient>
        <linearGradient id="s3-kick" x1="0" y1="0" x2="1" y2="0.3"><stop offset="0" stopColor="#8fadb7" /><stop offset="1" stopColor="#c3d9df" /></linearGradient>
        <linearGradient id="s3-knoll" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8aa8b2" /><stop offset="1" stopColor="#5b7882" /></linearGradient>
      </defs>
      <g transform={cam(C.z, C.x, C.y, 540, 960)}>
        {/* ---- sky, moon */}
        <rect x={-300} y={-300} width={1680} height={1300} fill="url(#s3-sky)" />
        {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={0.3 + 0.3 * Math.sin(t * 0.08 + s.p)} />)}
        <Glow at={[650, 716]} r={330} color="#cfe0ff" a={0.42} />
        <circle cx={650} cy={716} r={86} fill="#f3f0e4" />
        <circle cx={622} cy={696} r={15} fill="#dcd7c6" opacity={0.6} /><circle cx={676} cy={742} r={10} fill="#dcd7c6" opacity={0.5} /><circle cx={668} cy={690} r={7} fill="#dcd7c6" opacity={0.5} />
        <path d={FAR1} fill="#122129" />
        <path d={FAR1_SNOW} fill="#9db6c0" opacity={0.35} />

        {/* ---- the slope face */}
        <path d={`${ridgeD} L1200 1470 L-120 1470 Z`} fill="url(#s3-face)" />
        <path d={ridgeD} stroke="#d6e8ee" strokeWidth={3} fill="none" opacity={0.55} />
        {[[-40, 960, 420, 1010], [560, 900, 1100, 940], [-60, 1110, 300, 1150], [520, 1020, 1000, 1080]].map(([x0, y0, x1, y1], i) => <path key={i} d={`M${x0} ${y0} Q${(x0 + x1) / 2} ${y0 - 26} ${x1} ${y1}`} stroke="#2f4952" strokeWidth={3} fill="none" opacity={0.35} />)}
        {PINES.map(([x, y, k], i) => <Pine key={i} x={x} y={y} k={k} />)}
        {/* finish flat */}
        <rect x={-300} y={1440} width={1680} height={700} fill="url(#s3-flat)" />
        <path d="M-300 1440 L1380 1440" stroke="#a8c2ca" strokeWidth={2} opacity={0.4} />
        {/* the landing knoll */}
        <path d={KNOLL} fill="url(#s3-knoll)" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <path d={KNOLL_RIM} stroke="#e4f1f4" strokeWidth={3} fill="none" opacity={0.75} />
        {/* the kicker */}
        <ellipse cx={420} cy={1242} rx={120} ry={10} fill="#000" opacity={0.25} />
        <path d={KICKER} fill="url(#s3-kick)" stroke="#14232a" strokeWidth={3} strokeLinejoin="round" />
        <path d={KICKER_SIDE} fill="#46616b" opacity={0.55} />
        <path d={`M346 1220 Q402 1230 ${LIP[0]} ${LIP[1]} L${LIP[0] + 4} ${LIP[1] - 3} Q${LIP[0] + 10} ${LIP[1] - 6} ${LIP[0] + 30} ${LIP[1] - 5}`} stroke="#f2fafc" strokeWidth={4} fill="none" opacity={0.9} strokeLinecap="round" />
        {/* ski tracks */}
        {trackPts.length > 1 && <path d={"M" + trackPts.join(" L")} stroke="#2e4750" strokeWidth={4} fill="none" opacity={0.55} strokeLinecap="round" />}
        {landTrack.length > 1 && <path d={"M" + landTrack.join(" L")} stroke="#2e4750" strokeWidth={4} fill="none" opacity={0.55} strokeLinecap="round" />}

        {/* ---- QUIET */}
        {flakes([...carve, ...turnSpray])}
        <Skier root={q.root} pose={q.pose} s={q.s} sx={q.sx} a={q.a} poles={q.poles} look={YOU_LOOK} skiK={q.skiK} air={air} shadow={air ? 0 : 0.3} />
        {flakes([...lipPuff, ...trail])}
        {flakes(burst)}
        {flakes(skid)}
        <NoiseRings t={t} t0={T_LAND} at={[X_LAND + 10, yLand(X_LAND) - 40]} gold n={3} r1={460} dur={24} w={10} />
        <NoiseRings t={t} t0={T_LAND + 9} at={[X_LAND + 40, yLand(X_LAND) - 60]} gold n={2} r1={400} dur={24} w={8} />

        {/* ---- fence of the finish area */}
        <g>
          {Array.from({ length: 11 }, (_, i) => { const x = 250 + i * 66; return <rect key={i} x={x - 4} y={1528} width={8} height={46} fill="#1a2328" stroke={INK} strokeWidth={2} />; })}
          <path d={Array.from({ length: 10 }, (_, i) => { const x0 = 250 + i * 66; return `M${x0} 1536 Q${x0 + 33} 1548 ${x0 + 66} 1536`; }).join(" ")} stroke="#1a2328" strokeWidth={3} fill="none" />
        </g>

        {/* ---- LOUD */}
        <Skier root={lRoot} pose={lPose} s={LS} sx={1} a={0} poles={[lSP.pN, lSP.pF]} look={LOUD_LOOK} shadow={0.35 * (1 - lLift / 60)} />
        {flakes(clackPuffs)}
        {SHOUTS.map((s) => <NoiseRings key={s} t={t} t0={s} at={lMouth} n={3} r1={190} dur={18} w={6} />)}
        <NoiseRings t={t} t0={LAST_SHOUT} at={lMouth} n={2} r1={110} dur={16} w={4} />
        {CLACKS.map((c) => <NoiseRings key={c} t={t} t0={c} at={[LX + 10, LY]} n={2} r1={130} dur={14} w={5} squash={0.3} />)}

        {/* ---- the cameras' video lights: all on LOUD, then swinging to QUIET */}
        <g style={{ mixBlendMode: "screen" }}>{views.map((v, i) => <Beam key={i} from={v.lens} to={v.T} a={0.07} />)}</g>
        <Glow at={lHead} r={170} color="#e8f4ff" a={0.4 * (1 - views.reduce((a, v) => a + v.u, 0) / 12)} />
        <Glow at={qTarget} r={190} color="#e8f4ff" a={0.4 * (views.reduce((a, v) => a + v.u, 0) / 12)} />
        {/* ---- the crowd */}
        {SPECS.map((sp, i) => {
          const v = views[i];
          return (
            <g key={i}>
              <Glow at={v.devW} r={46} color="#bfe3ff" a={0.35} />
              <g transform={`translate(${sp.x.toFixed(1)} ${(sp.y - v.lift).toFixed(1)}) scale(${(v.sx * sp.s).toFixed(4)} ${sp.s})`}>
                <Hero x={0} y={0} s={1} pose={v.pose} look={SPEC_LOOK(sp.tone)} shadow={0.3}
                  hold={(j) => <g><Hat j={j} kind={sp.hat} /><Device at={v.dev} aim={v.aim} phone={sp.phone} t={t} i={i} /></g>} />
              </g>
            </g>
          );
        })}
        {flashes}

        {bubble}
        {snowfall}
      </g>

      {/* ---- words (fixed) */}
      <LaneLabel x={270} y={345} s="LOUD" size={46} />
      <LaneLabel x={810} y={345} s="QUIET" size={46} />
      <Count x={270} y={505} label="CAMERAS" value={String(12 - n)} size={72} c={n >= 12 ? RED : undefined} k={n >= 12 ? fin : n > 0 ? tick : 1} />
      <Count x={810} y={505} label="CAMERAS" value={String(n)} size={72} c={n > 0 ? GOLD : undefined} k={n >= 12 ? fin : n > 0 ? tick : 1} />
    </g>
  );
};
