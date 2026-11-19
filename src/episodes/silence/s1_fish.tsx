// Scene 1 "LOUD / QUIET fishing" of "Work hard in silence" (SCRIPT-work-in-silence-99f.md, scene 1). Local t 0..227 (7.6 s).
// One night lake seen side-on, cut by the waterline: piers, figures and sky above; an underwater cutaway (teal) below.
// LOUD (grey, left pier) shouts "I'LL CATCH THE BIG ONE!", stamps and throws a stone: every noise sends RED rings into the water and the fish
// under him dart away to the right. QUIET (white, right pier) sits still and fishes: 6 catches (FISH 1..6), no rings at all.
// 184 a huge GOLD fish takes the hook: the rod bends, the camera whips down the line (189-196), sees it thrash on the hook,
// then whips back up with it (201-215) as it bursts through the surface (205) with GOLD rings; QUIET, still seated, holds it
// up (214, FISH 7 in gold). LOUD freezes, hands on his head, FISH 0.
// Sound cues (local frames): shouts -6(already on at 0) 31 70 100 156 176 · stamps 14 22 50 58 88 167 · stone throw 134, splash 146
// · catches (fish leaves the water) 25 55 85 111 135 157, counter ticks 36 66 96 122 146 168 · strike 184 · whip down 189
// · whip up 201 · surface burst 205 · fish in hands / FISH 7 214.
import React from "react";
import { D2R, EaseName, V, clamp, ease, lerp, lerpV, track } from "../../kit/core";
import { HIP_H, Hero, Pose, mixPose } from "../../kit/hero";
import { Glow, Sparkle } from "../../kit/fx";
import { anticipate, arc } from "../../kit/motion";
import { J, reach } from "../pressure/Frames3";
import { Bubble, Count, GOLD, LOUD_LOOK, LaneLabel, NoiseRings, YOU_LOOK, cam, rnd } from "./common";

// ---------------------------------------------------------------- stage
const WL = 1085, DECK = 990, SEABED = 1850;
const LX = 190, LS = 0.9; // LOUD stands on the left pier, faces right
const QX = 780, QY = 1064, QS = 0.9; // QUIET sits on the right pier edge, faces left (root = his dangling feet)
const ROD_L = 300, B0: V = [715, 955];
const E0: V = [530, WL]; // where the line enters the water
const HK: V = [580, 1420]; // the hook at rest
const CATCH = [18, 48, 78, 104, 128, 150];
const STRIKE = 184, SURF = 205, HOLD = 214;
const SHOUTS = [-6, 31, 70, 100, 156, 176];
const STAMPS = [14, 22, 50, 58, 88, 167];
const STONE_REL = 134, STONE_HIT = 146, STONE_AT: V = [440, WL], STONE_PICK: V = [258, 975];
const BUCKET_Q: V = [865, DECK], BUCKET_L: V = [96, DECK], BMOUTH: V = [865, 930];
const NOISE_C: V = [255, WL];
const HOLD_M: V = [604, 840]; // the gold fish's mouth while QUIET holds it up
const H = HIP_H;
const GOLD_D = "#7a4a00";

const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const keyed = (t: number, ks: [number, number, EaseName?][]) => track(t, ks.map(([f, v, e]) => ({ f, v, e })));
const dirOf = (th: number): V => [-Math.cos(th * D2R), -Math.sin(th * D2R)]; // th = rod angle above the horizon, pointing left
const smin = (a: number, b: number, k: number) => Math.min(a, b) - k * Math.log(1 + Math.exp(-Math.abs(a - b) / k));

// ---------------------------------------------------------------- the rod (QUIET)
type Rod = { B: V; th: number; bend: number; dropped: boolean };
const rodAt = (t: number): Rod => {
  let th = 50 + 1.4 * Math.sin(t * 0.07), bend = 0.06, B: V = [...B0];
  for (const b of CATCH) {
    const d = t - b;
    if (d < 0 || d > 34) continue;
    th = keyed(d, [[0, 50], [2, 46, "out"], [7, 70, "out"], [12, 86], [22, 86], [23.5, 89, "out"], [26.5, 38, "in"], [32, 50]]) + 1.4 * Math.sin(t * 0.07);
    bend = keyed(d, [[0, 0.06], [1, 0.3, "out"], [2, 0.2], [4, 0.45, "out"], [10, 0.3], [12, 0.14], [13, 0.04], [22, 0.04], [24, 0.14], [26, -0.3], [28, 0.16], [30, -0.06], [32, 0.06]]);
  }
  if (t >= STRIKE) {
    th = keyed(t, [[184, 50], [189, 33, "out"], [200, 31], [208, 80], [211, 82]]);
    if (t > 189 && t < 201) th += 1.6 * Math.sin(t * 2.3);
    bend = keyed(t, [[184, 0.06], [187, 1.1, "out"], [190, 0.86], [192, 1.0], [200, 0.95], [208, 0.6], [211, 0.55]]);
    B = lerpV(B0, [740, 935], ease.inOut(seg(t, 199, 208)));
    if (t > 211) {
      const u = ease.in(seg(t, 211, 218));
      th = lerp(82, 180, u) - 3 * Math.sin(Math.PI * seg(t, 218, 222));
      bend = lerp(0.5, 0, seg(t, 211, 214));
      B = lerpV([740, 935], [770, 983], ease.inOut(seg(t, 211, 217)));
      return { B, th, bend, dropped: true };
    }
  }
  return { B, th, bend, dropped: false };
};
const rodGeo = (r: Rod) => {
  const d = dirOf(r.th), db = dirOf(r.th - r.bend * 42), L = ROD_L * (1 - 0.07 * Math.abs(r.bend));
  const tip: V = [r.B[0] + db[0] * L, r.B[1] + db[1] * L];
  const ctrl: V = [r.B[0] + d[0] * L * 0.55, r.B[1] + d[1] * L * 0.55];
  const grip = (s: number): V => [r.B[0] + d[0] * s, r.B[1] + d[1] * s];
  return { tip, ctrl, grip };
};
const tipAt = (t: number) => rodGeo(rodAt(t)).tip;

// ---------------------------------------------------------------- the gold fish
type FishS = { M: V; rot: number; dir: number; wag: number };
const thrashM = (t: number): V => [HK[0] + 14 * Math.sin(t * 0.9), HK[1] + 10 * Math.sin(t * 1.25 + 1) - 22 * ease.out(seg(t, 184, 189))];
const thrashRot = (t: number) => 14 + 28 * Math.sin(t * 0.75);
const goldAt = (t: number): FishS | null => {
  if (t < 150) return null;
  if (t < STRIKE) {
    const u = ease.inOut(seg(t, 150, STRIKE));
    return { M: arc([1010, 1790], HK, u, 0.15), rot: 30 - 22 * u, dir: -1, wag: 16 * Math.sin(t * 0.3) };
  }
  if (t < 201) return { M: thrashM(t), rot: thrashRot(t), dir: -1, wag: 34 * Math.sin(t * 1.3) };
  if (t < SURF) {
    const u = ease.in(seg(t, 201, SURF));
    return { M: lerpV(thrashM(201), [578, WL], u), rot: lerp(thrashRot(201), 78, ease.out(seg(t, 201, 203))), dir: -1, wag: 30 * Math.sin(t * 1.5) };
  }
  if (t < 210) {
    const u = seg(t, SURF, 210);
    return { M: [lerp(578, 640, u), WL - 360 * ease.out(u)], rot: lerp(78, 58, u), dir: -1, wag: 34 * Math.sin(t * 1.4) };
  }
  if (t < HOLD) {
    const u = ease.inOut(seg(t, 210, 213.5));
    return { M: lerpV([640, WL - 360], HOLD_M, u), rot: lerp(58, 18, u), dir: -1, wag: 30 * Math.sin(t * 1.3) };
  }
  const k = Math.exp(-(t - HOLD) / 6);
  return { M: [HOLD_M[0], HOLD_M[1] + 2 * Math.sin(t * 0.2)], rot: 18 + 3 * Math.sin(t * 0.25), dir: -1, wag: 4 + 26 * k * Math.sin(t * 1.2) };
};
/** points along a fish: distance `a` from the mouth toward the tail, `b` toward the belly (fish units) */
const onFish = (f: FishS, s: number, a: number, b: number): V => {
  const r = f.rot * D2R, ax: V = f.dir < 0 ? [Math.cos(r), Math.sin(r)] : [-Math.cos(r), -Math.sin(r)];
  const pr: V = [-Math.sin(r), Math.cos(r)];
  return [f.M[0] + ax[0] * a * s + pr[0] * b * s, f.M[1] + ax[1] * a * s + pr[1] * b * s];
};
const GS = 3.1; // gold fish scale (about 200 px long, half QUIET's height)

// ---------------------------------------------------------------- the line and the caught fish
type Line = { pts: V[]; sag: boolean; P: V };
const lineAt = (t: number, tip: V): Line | null => {
  if (t >= STRIKE) {
    const g = goldAt(t)!;
    if (t >= 212) return null; // unhooked in his hands
    return { pts: [tip, g.M], sag: false, P: g.M };
  }
  for (const b of CATCH) {
    const d = t - b;
    if (d < 0 || d >= 36) continue;
    const E1: V = [E0[0] + 6, WL];
    if (d < 2) { const P: V = [HK[0], HK[1] + 6 * Math.sin((Math.PI * d) / 2)]; return { pts: [tip, E0, P], sag: false, P }; }
    if (d < 7) { const P = lerpV(HK, E1, ease.in(seg(d, 2, 7))); return { pts: [tip, P], sag: false, P }; }
    if (d < 12) { const P = arc(E1, [tip[0], tip[1] + 118], ease.out(seg(d, 7, 12)), -0.18); return { pts: [tip, P], sag: false, P }; }
    if (d < 22) { const P: V = [tip[0] + 10 * Math.sin((d - 12) * 0.6) * Math.exp(-(d - 12) * 0.15), tip[1] + 108]; return { pts: [tip, P], sag: false, P }; }
    if (d < 28) {
      const u = seg(d, 22, 28), st: V = [tip[0], tip[1] + 108], e = ease.inOut(u);
      const P: V = [lerp(st[0], E0[0], e), lerp(st[1], E0[1], e) - 150 * 4 * u * (1 - u)];
      return { pts: [tip, P], sag: false, P };
    }
    const P = lerpV(E0, HK, ease.out(seg(d, 28, 36)));
    return { pts: [tip, E0, P], sag: true, P };
  }
  return { pts: [tip, E0, HK], sag: true, P: HK };
};

// ---------------------------------------------------------------- QUIET's pose (seated, hands on the rod / the fish)
const quietAt = (t: number, rg: ReturnType<typeof rodGeo>) => {
  const br = Math.sin(t * 0.08);
  let lean = 8 + br, head = 20 + 2 * Math.sin(t * 0.05);
  let tN = rg.grip(22), tF = rg.grip(84);
  let fishHand: V | null = null;
  for (const b of CATCH) {
    const d = t - b;
    if (d < 0 || d > 30) continue;
    lean = keyed(d, [[0, 8], [7, 4], [11, 14], [13, 12], [16, -4], [19, -2], [22, 6], [26, 10], [30, 8]]) + br;
    head = keyed(d, [[0, 20], [7, 10], [12, 18], [15, 6], [18, 8], [22, 20]]);
    if (d >= 9 && d < 21) {
      const tp = tipAt(b + 12), hang: V = [tp[0], tp[1] + 120];
      if (d < 12) tF = lerpV(tF, hang, ease.inOut(seg(d, 9, 12)));
      else if (d < 17) { tF = arc(hang, BMOUTH, ease.inOut(seg(d, 12, 17)), -0.25); fishHand = tF; }
      else tF = lerpV(BMOUTH, tF, ease.inOut(seg(d, 17, 21)));
    }
  }
  if (t >= STRIKE) {
    lean = keyed(t, [[184, 8], [189, -14, "out"], [200, -14], [208, -22], [213, 2], [218, 4]]) + (t > 189 && t < 201 ? 1.5 * Math.sin(t * 2.3) : 0);
    head = keyed(t, [[184, 20], [189, 4], [208, -4], [213, 16], [227, 18]]);
    if (t >= 209) {
      const g = goldAt(t)!, u = ease.inOut(seg(t, 209, 213.5));
      tN = lerpV(tN, onFish(g, GS, 22, 13), u);
      tF = lerpV(tF, onFish(g, GS, 55, 12), u);
    }
  }
  const sw = Math.sin(t * 0.06), brace = t >= STRIKE && t < 212 ? 12 : 0;
  const base: Pose = { hip: [0, -91], lean, head, hN: [0, 0], hF: [0, 0], fN: [90 + 6 * sw + brace, 0], fF: [108 - 6 * Math.sin(t * 0.06 + 1) + brace, 0] };
  return { pose: reach(base, QX, QY, tN, tF, true, QS), fishHand };
};

// ---------------------------------------------------------------- LOUD's pose
const LF: V = [42, 0], LB: V = [-38, 0]; // planted feet
const L_SL: Pose = { hip: [-4, -H + 6], lean: -8, head: -8, hN: [-46, 112], hF: [-64, 104], fN: LF, fF: LB };
const L_S: Pose = { hip: [10, -H + 16], lean: 24, head: -26, hN: [136, -48], hF: [-56, -114], fN: LF, fF: LB };
const L_S2: Pose = { ...L_S, lean: 20, head: -20, hN: [130, -80], hF: [-36, -126] };
const L_SA: Pose = { hip: [6, -H + 10], lean: 12, head: -32, hN: [56, -132], hF: [22, -136], fN: LF, fF: LB };
const L_SA2: Pose = { ...L_SA, hN: [84, -116], hF: [4, -138] };
const L_SU: Pose = { hip: [0, -H + 2], lean: 4, head: 4, hN: [72, -62], hF: [-34, -74], fN: [50, -72], fF: LB };
const L_SD: Pose = { hip: [4, -H + 26], lean: 18, head: 16, hN: [84, 46], hF: [8, 74], fN: LF, fF: LB };
const L_PK: Pose = (() => {
  const b: Pose = { hip: [-14, -84], lean: 64, head: 20, hN: [60, 60], hF: [30, 80], fN: LF, fF: LB };
  return reach(b, LX, DECK, STONE_PICK, [STONE_PICK[0] - 30, STONE_PICK[1] - 10], false, LS);
})();
const L_WU: Pose = { hip: [-10, -H + 8], lean: -14, head: -10, hN: [-84, -84], hF: [72, -6], fN: LF, fF: LB };
const L_TH: Pose = { hip: [14, -H + 14], lean: 28, head: -8, hN: [132, -6], hF: [-54, 76], fN: LF, fF: LB };
const L_TH2: Pose = { hip: [12, -H + 18], lean: 34, head: 8, hN: [96, 84], hF: [-40, 92], fN: LF, fF: LB };
const L_LOOK: Pose = { hip: [4, -H + 4], lean: 12, head: 6, hN: [24, 122], hF: [-4, 126], fN: LF, fF: LB };
const L_LOOK2: Pose = { ...L_LOOK, lean: 16, head: 2 };
const L_SHOCK: Pose = { hip: [-14, -H + 16], lean: -14, head: -12, hN: [74, -16], hF: [56, -4], fN: LF, fF: LB };
const L_SHOCK2: Pose = { ...L_SHOCK, lean: -11, head: -8, hN: [70, -10], hF: [54, 2] };
const LKEYS: [number, Pose, EaseName?][] = [
  [-12, L_SL], [-6, L_S, "out"], [6, L_S2], [10, L_SU], [14, L_SD, "in"], [18, L_SU, "out"], [22, L_SD, "in"],
  [27, L_SL], [31, L_S, "out"], [43, L_S2], [46, L_SU], [50, L_SD, "in"], [54, L_SU, "out"], [58, L_SD, "in"],
  [65, L_SL], [70, L_S, "out"], [82, L_S2], [84, L_SU], [88, L_SD, "in"], [95, L_SL], [100, L_S, "out"], [108, L_S2],
  [116, L_PK], [120, L_PK], [128, L_WU], [134, L_TH, "in"], [142, L_TH2, "out"], [151, L_SL], [156, L_SA, "out"], [162, L_SA2],
  [163.5, L_SU], [167, L_SD, "in"], [172, L_SL], [176, L_S, "out"], [184, L_S2], [191, L_LOOK], [204, L_LOOK2], [209, L_SHOCK, "out"], [227, L_SHOCK2],
];
const loudAt = (t: number): Pose => {
  let i = 1;
  while (i < LKEYS.length - 1 && t > LKEYS[i][0]) i++;
  const [f0, p0] = LKEYS[i - 1], [f1, p1, e] = LKEYS[i];
  let p = mixPose(p0, p1, ease[e ?? "inOut"](seg(t, f0, f1)));
  // arms keep flailing while he shouts
  let fl = 0;
  for (const s of SHOUTS) fl = Math.max(fl, Math.sin(Math.PI * clamp((t - s + 2) / 14)));
  if (fl > 0) p = { ...p, hN: [p.hN[0] + 10 * fl * Math.sin(t * 0.9), p.hN[1] + 26 * fl * Math.sin(t * 0.9)], hF: [p.hF[0] - 8 * fl * Math.sin(t * 0.9 + 2), p.hF[1] + 26 * fl * Math.sin(t * 0.9 + 2)], head: p.head + 5 * fl * Math.sin(t * 1.1) };
  return p;
};
const loudJ = (t: number) => J(LX, DECK, loudAt(t), false, LS);

// ---------------------------------------------------------------- the school: drifts right, darts away from every noise
type Kick = { t: number; dx: number; dy: number; sg: number };
type SF = { x0: number; y0: number; v: number; xmax: number; s: number; ph: number; w: number; a: number; kicks: Kick[] };
const EVENTS: { t: number; c: V; R: number; radial?: boolean }[] = [
  ...SHOUTS.map((s, i) => ({ t: s + 3, c: [NOISE_C[0], WL + 40] as V, R: 330 + 26 * i })),
  ...STAMPS.map((s, i) => ({ t: s + 2, c: [NOISE_C[0] + 20, WL + 40] as V, R: 340 + 24 * i })),
  { t: STONE_HIT + 2, c: [STONE_AT[0], WL + 40] as V, R: 360 },
  { t: STRIKE + 2, c: HK, R: 300, radial: true },
  { t: 201, c: HK, R: 360, radial: true },
].sort((a, b) => a.t - b.t);
const dart = (u: number) => (u <= 0 ? 0 : ease.out(clamp(u / 11)));
const fishXY = (F: SF, t: number): V => {
  let kx = 0, ky = 0;
  for (const k of F.kicks) { const d = dart(t - k.t); kx += k.dx * d; ky += k.dy * d; }
  const xr = F.x0 + F.v * t + kx, xs = smin(xr, F.xmax, 40);
  const g = clamp((xs - 520) / 300);
  const yr = F.y0 + ky + 12 * Math.sin(t * F.w * 1.4 + F.ph * 2);
  return [xs + F.a * (1 + g) * Math.sin(t * F.w + F.ph), -smin(-yr, -(WL + 90), 30)];
};
const SCHOOL: SF[] = (() => {
  const L: SF[] = [];
  const mk = (i: number, x0: number, y0: number, v: number) => L.push({
    x0, y0, v, xmax: 640 + rnd(i * 7 + 3) * 360, s: 1.1 + rnd(i * 5 + 1) * 0.3, ph: rnd(i * 3 + 2) * 6.28, w: 0.035 + rnd(i * 11 + 5) * 0.03, a: 14 + rnd(i * 13 + 7) * 16, kicks: [],
  });
  // under LOUD at the start (most flee on the first noises, the rest later)
  [[70, 1200], [180, 1260], [300, 1180], [400, 1300], [130, 1400], [260, 1470], [380, 1560], [60, 1560], [210, 1610]].forEach(([x, y], i) => mk(i, x, y, 0.35 + rnd(i + 40) * 0.3));
  // the middle and under QUIET
  [[520, 1240], [600, 1520], [700, 1330], [820, 1250], [900, 1440], [760, 1580], [980, 1300]].forEach(([x, y], i) => mk(i + 20, x, y, 0.4));
  // newcomers swimming in from the left, unaware
  [[-90, 1230, 2.0], [-200, 1380, 1.9], [-330, 1290, 2.1], [-470, 1500, 2.0], [-600, 1220, 2.2]].forEach(([x, y, v], i) => mk(i + 40, x, y, v));
  L.forEach((F, fi) => {
    EVENTS.forEach((ev, ei) => {
      const p = fishXY(F, ev.t);
      const d = Math.hypot(p[0] - ev.c[0], (p[1] - ev.c[1]) * 0.9);
      if (d > ev.R || p[0] < -60) return;
      const r1 = rnd(ei * 31 + fi * 7), r2 = rnd(ei * 17 + fi * 13 + 5);
      if (ev.radial) { const ux = (p[0] - ev.c[0]) / (d || 1), uy = (p[1] - ev.c[1]) / (d || 1); F.kicks.push({ t: ev.t, dx: ux * 220, dy: Math.max(-30, uy * 110), sg: r2 > 0.5 ? 1 : -1 }); }
      else if (p[0] < 600) F.kicks.push({ t: ev.t, dx: 220 + 120 * r1, dy: (r2 - 0.5) * 80, sg: r2 > 0.5 ? 1 : -1 });
    });
  });
  return L;
})();

// ---------------------------------------------------------------- drawing pieces
const FBODY = "M30 0 C25 -10 12 -14 -4 -13 C-17 -12 -25 -6 -29 0 C-25 6 -17 12 -4 13 C12 14 25 10 30 0 Z";
const FBELLY = "M28 2 C22 9 10 12 -4 12 C-16 11 -23 6 -27 2 Z";
const Fish: React.FC<{ f: FishS; s: number; sx?: number; gold?: boolean; op?: number }> = ({ f, s, sx = 1, gold, op = 1 }) => {
  const body = gold ? GOLD : "#cdd8dd", belly = gold ? "#ffe6a0" : "#eef4f6", ink = gold ? GOLD_D : "#0b0b0d", sw = gold ? 1.7 : 2.4;
  return (
    <g transform={`translate(${f.M[0].toFixed(1)} ${f.M[1].toFixed(1)}) rotate(${f.rot.toFixed(2)}) scale(${(f.dir * s * sx).toFixed(3)} ${s}) translate(-30 0)`} opacity={op} stroke={ink} strokeWidth={sw} strokeLinejoin="round">
      <g transform={`rotate(${f.wag.toFixed(1)} -27 0)`}><path d="M-27 0 L-49 -14 Q-43 0 -49 14 Z" fill={body} /></g>
      <path d="M-6 -12 Q2 -22 13 -11 Z" fill={body} />
      <path d={FBODY} fill={body} />
      <path d={FBELLY} fill={belly} stroke="none" />
      {gold && <g fill="none" strokeWidth={0.9} opacity={0.6}>{[-14, -6, 2].map((x) => <path key={x} d={`M${x} -9 Q${x + 5} -3 ${x} 3 M${x + 4} -3 Q${x + 9} 3 ${x + 4} 9`} />)}</g>}
      <path d="M14 -9 Q19 0 14 9" fill="none" strokeWidth={sw * 0.7} />
      <path d={`M6 4 Q${(-2 + f.wag * 0.08).toFixed(1)} 13 -6 8 Z`} fill={body} strokeWidth={sw * 0.7} />
      <circle cx={21} cy={-3} r={2.6} fill={ink} stroke="none" />
    </g>
  );
};

/** water drops thrown up by a splash, falling back with gravity; they vanish when they fall back under the surface */
const Splash: React.FC<{ t: number; t0: number; at: V; n: number; seed: number; power: number; cone?: number; size?: number; color?: string }> = ({ t, t0, at, n, seed, power, cone = 70, size = 1, color = "#e4f6f8" }) => {
  const d0 = t - t0;
  if (d0 < 0 || d0 > 60) return null;
  const g = 1.5, out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const dt = d0 - rnd(seed * 97 + i) * 2.5;
    if (dt <= 0) continue;
    const a = (rnd(seed * 31 + i * 3) - 0.5) * cone * D2R, v = power * (0.45 + 0.55 * rnd(seed * 53 + i * 7));
    const vx = Math.sin(a) * v, vy = -Math.cos(a) * v;
    const x = at[0] + (rnd(seed + i * 11) - 0.5) * 40 * size + vx * dt, y = at[1] + vy * dt + 0.5 * g * dt * dt;
    if (y > at[1] + 4) continue;
    const r = (3 + 4 * rnd(seed * 7 + i)) * size, ang = Math.atan2(vy + g * dt, vx) / D2R;
    out.push(<ellipse key={i} cx={x} cy={y} rx={r * 1.6} ry={r} transform={`rotate(${ang.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})`} fill={color} opacity={0.92} />);
  }
  return <g>{out}</g>;
};
/** a rising-and-collapsing water column (the big burst) */
const Column: React.FC<{ t: number; t0: number; at: V; h: number; w: number; dur?: number }> = ({ t, t0, at, h, w, dur = 16 }) => {
  const u = (t - t0) / dur;
  if (u < 0 || u > 1) return null;
  const hh = h * Math.sin(Math.PI * Math.min(1, u * 1.15)), ww = w * (0.7 + 0.6 * u), [x, y] = at;
  const d = `M${x - ww} ${y} Q${x - ww * 0.35} ${y - hh * 0.4} ${x - ww * 0.18} ${y - hh} Q${x} ${y - hh * 1.08} ${x + ww * 0.18} ${y - hh} Q${x + ww * 0.35} ${y - hh * 0.4} ${x + ww} ${y} Z`;
  return <path d={d} fill="#d8f1f4" opacity={0.85 * (1 - u * 0.6)} />;
};

const Bucket: React.FC<{ at: V; n: number; part: "back" | "front" }> = ({ at, n, part }) => {
  const [x, y] = at, top = y - 52;
  if (part === "back") return (
    <g>
      <ellipse cx={x} cy={top} rx={32} ry={7} fill="#15171a" stroke="#0b0b0d" strokeWidth={3} />
      {Array.from({ length: n }, (_, i) => {
        const tx = x - 17 + i * 7, a = -28 + i * 11;
        return <g key={i} transform={`translate(${tx} ${top + 6}) rotate(${a})`} stroke="#0b0b0d" strokeWidth={2.4} strokeLinejoin="round" fill="#cdd8dd">
          <path d="M-5 14 L-4 -6 L4 -6 L5 14 Z" /><path d="M0 -4 L-11 -22 Q0 -16 11 -22 Z" />
        </g>;
      })}
    </g>
  );
  return (
    <g stroke="#0b0b0d" strokeWidth={3} strokeLinejoin="round">
      <path d={`M${x - 32} ${top} L${x + 32} ${top} L${x + 26} ${y} L${x - 26} ${y} Z`} fill="#7d8187" />
      <path d={`M${x - 30} ${top + 14} L${x + 30} ${top + 14} M${x - 28} ${top + 38} L${x + 28} ${top + 38}`} fill="none" strokeWidth={2} opacity={0.6} />
      <path d={`M${x - 32} ${top} Q${x} ${top - 40} ${x + 32} ${top}`} fill="none" strokeWidth={3} />
    </g>
  );
};

const Lantern: React.FC<{ x: number; c: string; t: number }> = ({ x, c, t }) => {
  const top = 770, fl = 0.92 + 0.08 * Math.sin(t * 0.5 + x);
  return (
    <g>
      <rect x={x - 7} y={top + 30} width={14} height={DECK - top - 30} fill="#2a2420" stroke="#0b0b0d" strokeWidth={3} />
      <rect x={x - 20} y={top - 18} width={40} height={50} rx={5} fill={c} opacity={fl} stroke="#0b0b0d" strokeWidth={4} />
      <path d={`M${x - 26} ${top - 18} L${x} ${top - 40} L${x + 26} ${top - 18} Z`} fill="#1d1a17" stroke="#0b0b0d" strokeWidth={3} strokeLinejoin="round" />
      <path d={`M${x} ${top - 18} L${x} ${top + 32}`} stroke="#0b0b0d" strokeWidth={3} opacity={0.6} />
    </g>
  );
};

const Pier: React.FC<{ x0: number; x1: number; posts: number[] }> = ({ x0, x1, posts }) => (
  <g>
    {posts.map((px) => <rect key={px} x={px - 11} y={DECK + 20} width={22} height={WL - DECK - 20} fill="#2b2520" stroke="#0b0b0d" strokeWidth={3} />)}
    <rect x={x0} y={DECK + 22} width={x1 - x0} height={12} fill="#1c1814" />
    <rect x={x0} y={DECK} width={x1 - x0} height={24} fill="#4a4037" stroke="#0b0b0d" strokeWidth={3} />
    <rect x={x0} y={DECK - 3} width={x1 - x0} height={5} fill="#857561" />
    {Array.from({ length: Math.ceil((x1 - x0) / 36) }, (_, i) => <line key={i} x1={x0 + i * 36 + 18} y1={DECK + 2} x2={x0 + i * 36 + 18} y2={DECK + 23} stroke="#0b0b0d" strokeWidth={2} opacity={0.6} />)}
  </g>
);

const STARS = Array.from({ length: 46 }, (_, i) => ({ x: rnd(i * 3 + 1) * 1080, y: 40 + rnd(i * 5 + 2) * 840, r: 1 + rnd(i * 7 + 3) * 1.6, p: rnd(i + 9) * 6 }));
const SHORE = (() => {
  let d = "M-120 1086";
  for (let x = -120; x <= 1200; x += 24) d += ` L${x} ${(1012 - 22 * Math.sin(x * 0.011 + 1) - 14 * Math.abs(Math.sin(x * 0.047 + 2)) - 8 * Math.abs(Math.sin(x * 0.13))).toFixed(1)}`;
  return d + " L1200 1086 Z";
})();
const WEEDS = Array.from({ length: 14 }, (_, i) => ({ x: -40 + i * 86 + rnd(i + 3) * 40, h: 60 + rnd(i * 5) * 110, p: rnd(i * 9) * 6 }));

// ---------------------------------------------------------------- camera
const camAt = (t: number) => {
  let x = 540, y = 960, z = 1 + 0.03 * ease.inOut(seg(t, 0, 184));
  let sh = 0;
  for (const s of STAMPS) if (t >= s) sh += 5 * Math.exp(-(t - s) / 4) * Math.sin((t - s) * 2.7);
  if (t >= STONE_HIT) sh += 6 * Math.exp(-(t - STONE_HIT) / 4) * Math.sin((t - STONE_HIT) * 2.7);
  y += sh;
  if (t >= 187) {
    const u = anticipate(seg(t, 187, 196), 0.06, 0.22);
    x = lerp(540, 596, u); y = lerp(960, 1440, u); z = lerp(1.03, 1.62, u);
    if (t >= 196 && t < 201) { y += 4 * Math.sin(t * 2.9); x += 3 * Math.sin(t * 3.7); }
    if (t >= 201) {
      const v = ease.inOut(seg(t, 201, 215));
      x = lerp(596, 540, v); y = lerp(1440, 960, v); z = lerp(1.62, 1.0, v) + 0.03 * ease.inOut(seg(t, 215, 227));
      if (t >= SURF) y += 6 * Math.exp(-(t - SURF) / 4) * Math.sin((t - SURF) * 2.5);
    }
  }
  return { x, y, z };
};

// ---------------------------------------------------------------- the scene
export const Scene1: React.FC<{ t: number }> = ({ t }) => {
  const C = camAt(t), Ca = camAt(t - 0.5), Cb = camAt(t + 0.5);
  const vel = Math.abs(Cb.y - Ca.y) * C.z + Math.abs(Cb.z - Ca.z) * 900;
  const blur = vel > 6 ? Math.min(t > 203 ? 12 : 22, vel * (t > 203 ? 0.1 : 0.16)) : 0;

  const rod = rodAt(t), rg = rodGeo(rod), line = lineAt(t, rg.tip), gold = goldAt(t);
  const Q = quietAt(t, rg);
  const lp = loudAt(t), lj = J(LX, DECK, lp, false, LS);
  const nIn = CATCH.filter((b) => t >= b + 20).length;
  const nCount = t >= HOLD ? 7 : CATCH.filter((b) => t >= b + 18).length;
  const cBump = 1 + 0.2 * Math.max(0, ...CATCH.map((b) => (t >= b + 18 && t < b + 26 ? Math.sin(((t - b - 18) / 8) * Math.PI) : 0)));
  const goldBump = t >= HOLD ? 1 + 0.45 * Math.sin(Math.PI * seg(t, HOLD, HOLD + 9)) : 1;

  // the stone
  const stonePicked = t >= 118;
  let stone: V | null = null;
  if (t >= 118 && t < STONE_REL) stone = lj.wN;
  else if (t >= STONE_REL && t < STONE_HIT) {
    const R = loudJ(STONE_REL).wN, T = STONE_HIT - STONE_REL, g = 1.6, dt = t - STONE_REL;
    const vx = (STONE_AT[0] - R[0]) / T, vy = (STONE_AT[1] - R[1] - 0.5 * g * T * T) / T;
    stone = [R[0] + vx * dt, R[1] + vy * dt + 0.5 * g * dt * dt];
  }

  // the catch fish (one at a time)
  const caught: { f: FishS; d: number }[] = [];
  CATCH.forEach((b, k) => {
    const d = t - b;
    if (d < -14 || d >= 20 || !line) return;
    if (d < 0) {
      const st: V = [HK[0] + 175, HK[1] + (k % 2 ? -70 : 40)], u = ease.inOut(seg(d, -14, 0));
      caught.push({ f: { M: arc(st, HK, u, 0.12), rot: k % 2 ? 12 : -10, dir: -1, wag: 20 * Math.sin(t * 0.6) }, d });
    } else if (d < 2) caught.push({ f: { M: line.P, rot: -8 + 10 * Math.sin(d * 3), dir: -1, wag: 30 * Math.sin(t * 1.2) }, d });
    else if (d < 12) caught.push({ f: { M: line.P, rot: 90 + 26 * Math.sin(d * 2.4), dir: -1, wag: 30 * Math.sin(t * 1.4) }, d });
    else if (d < 17 && Q.fishHand) caught.push({ f: { M: Q.fishHand, rot: 90 + 30 * Math.sin(d * 2.6), dir: -1, wag: 30 * Math.sin(t * 1.4) }, d });
    else if (d >= 17) { const u = d - 17; caught.push({ f: { M: [BMOUTH[0] + 2, BMOUTH[1] + 3 * u * u + 4 * u], rot: 92, dir: -1, wag: 20 * Math.sin(t * 1.4) }, d }); }
  });
  const caughtAir = caught.filter((c) => c.d >= 6.5 && c.d < 17), caughtWater = caught.filter((c) => c.d < 6.5), caughtDrop = caught.filter((c) => c.d >= 17);

  // the line
  const lineD = line ? (line.sag && line.pts.length === 3
    ? `M${line.pts[0][0].toFixed(1)} ${line.pts[0][1].toFixed(1)} Q${((line.pts[0][0] + line.pts[1][0]) / 2 - 6).toFixed(1)} ${((line.pts[0][1] + line.pts[1][1]) / 2 + 26).toFixed(1)} ${line.pts[1][0]} ${line.pts[1][1]} L${line.pts[2][0].toFixed(1)} ${line.pts[2][1].toFixed(1)}`
    : "M" + line.pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L")) : "";

  const g95 = rg.grip(95), g40 = rg.grip(40);
  const rodD = `M${rod.B[0].toFixed(1)} ${rod.B[1].toFixed(1)} Q${rg.ctrl[0].toFixed(1)} ${rg.ctrl[1].toFixed(1)} ${rg.tip[0].toFixed(1)} ${rg.tip[1].toFixed(1)}`;
  const rodEl = (
    <g fill="none" strokeLinecap="round">
      <path d={rodD} stroke="#0b0b0d" strokeWidth={8} />
      <path d={rodD} stroke="#e9e3d2" strokeWidth={3.6} />
      <path d={`M${rod.B[0]} ${rod.B[1]} L${g95[0]} ${g95[1]}`} stroke="#0b0b0d" strokeWidth={13} />
      <path d={`M${rod.B[0]} ${rod.B[1]} L${g95[0]} ${g95[1]}`} stroke="#8a6a48" strokeWidth={8} />
      <circle cx={g40[0]} cy={g40[1]} r={8} fill="#5b5f66" stroke="#0b0b0d" strokeWidth={3} />
    </g>
  );

  const shouting = SHOUTS.find((s) => t >= s - 1 && t < Math.min(s + 18, 186));
  const bubbleK = shouting !== undefined ? ease.back(seg(t, shouting - 1, shouting + 4)) * (1 - seg(t, Math.min(shouting + 15, 183), Math.min(shouting + 18, 186))) : 0;
  const goldGlow = gold ? (t < STRIKE ? 0.35 + 0.25 * seg(t, 150, 184) : 0.7) : 0;
  const qj = J(QX, QY, Q.pose, true, QS);

  return (
    <g>
      <defs>
        <linearGradient id="s1-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#03050a" /><stop offset="0.7" stopColor="#0a1019" /><stop offset="1" stopColor="#152031" /></linearGradient>
        <linearGradient id="s1-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#14505a" /><stop offset="0.06" stopColor="#0e3b44" /><stop offset="0.45" stopColor="#082a31" /><stop offset="1" stopColor="#020c0f" /></linearGradient>
        <linearGradient id="s1-shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cfeff2" stopOpacity={0.12} /><stop offset="1" stopColor="#cfeff2" stopOpacity={0} /></linearGradient>
        <linearGradient id="s1-coneC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d8ecff" stopOpacity={0.22} /><stop offset="1" stopColor="#d8ecff" stopOpacity={0} /></linearGradient>
        <linearGradient id="s1-coneW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd9a0" stopOpacity={0.24} /><stop offset="1" stopColor="#ffd9a0" stopOpacity={0} /></linearGradient>
        <clipPath id="s1-under"><rect x={-400} y={WL} width={1900} height={1600} /></clipPath>
        <clipPath id="s1-above"><rect x={-400} y={-400} width={1900} height={WL + 400} /></clipPath>
        <clipPath id="s1-bucketQ"><rect x={BUCKET_Q[0] - 60} y={-400} width={120} height={BUCKET_Q[1] - 52 + 400 + 30} /></clipPath>
        {blur > 0 && <filter id="s1-mb" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation={`${(blur * 0.08).toFixed(1)} ${blur.toFixed(1)}`} /></filter>}
      </defs>
      <g filter={blur > 0 ? "url(#s1-mb)" : undefined}>
        <g transform={cam(C.z, C.x, C.y, 540, 960)}>
          {/* ---- sky */}
          <rect x={-300} y={-300} width={1680} height={WL + 300} fill="url(#s1-sky)" />
          {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={0.35 + 0.35 * Math.sin(t * 0.08 + s.p)} />)}
          <Glow at={[540, 170]} r={210} color="#dfe8ff" a={0.35} />
          <circle cx={540} cy={170} r={44} fill="#f3f0e4" />
          <circle cx={526} cy={160} r={9} fill="#d9d4c4" opacity={0.6} /><circle cx={556} cy={184} r={6} fill="#d9d4c4" opacity={0.5} />
          <path d={SHORE} fill="#05080c" />

          {/* ---- underwater */}
          <rect x={-300} y={WL} width={1680} height={1500} fill="url(#s1-water)" />
          {[[180, 1], [560, 0.8], [900, 1.1]].map(([x, k], i) => <path key={i} d={`M${x - 40} ${WL} L${x + 40} ${WL} L${x + 160 * k} ${WL + 760} L${x + 20 * k} ${WL + 760} Z`} fill="url(#s1-shaft)" opacity={0.7 + 0.3 * Math.sin(t * 0.05 + i)} />)}
          <path d={`M-40 ${WL} L120 ${WL} L260 ${WL + 520} L-120 ${WL + 520} Z`} fill="url(#s1-coneC)" opacity={0.5} />
          <path d={`M960 ${WL} L1120 ${WL} L1200 ${WL + 520} L840 ${WL + 520} Z`} fill="url(#s1-coneW)" opacity={0.5} />
          <path d={`M-300 ${SEABED} ${Array.from({ length: 30 }, (_, i) => `L${-300 + i * 60} ${(SEABED + 16 * Math.sin(i * 1.3) + 10 * Math.sin(i * 0.5)).toFixed(1)}`).join(" ")} L1500 ${SEABED} L1500 2600 L-300 2600 Z`} fill="#03100f" />
          {WEEDS.map((w, i) => <path key={i} d={`M${w.x} ${SEABED + 6} Q${(w.x + 14 * Math.sin(t * 0.06 + w.p)).toFixed(1)} ${SEABED - w.h * 0.5} ${(w.x + 24 * Math.sin(t * 0.05 + w.p + 1)).toFixed(1)} ${SEABED - w.h}`} stroke="#0c2a29" strokeWidth={7} fill="none" strokeLinecap="round" />)}
          {[30, 150, 280, 760, 900, 1050].map((px) => <rect key={px} x={px - 11} y={WL} width={22} height={SEABED - WL + 10} fill="#0a2226" stroke="#061417" strokeWidth={3} />)}

          {/* red rings down into the water (every noise) */}
          <g clipPath="url(#s1-under)">
            {SHOUTS.map((s) => <NoiseRings key={`s${s}`} t={t} t0={s + 1} at={NOISE_C} n={3} r1={400} dur={26} w={7} />)}
            {STAMPS.map((s) => <NoiseRings key={`p${s}`} t={t} t0={s + 1} at={[NOISE_C[0] + 20, WL]} n={2} r1={360} dur={22} w={7} />)}
            <NoiseRings t={t} t0={STONE_HIT} at={STONE_AT} n={4} r1={430} dur={28} w={8} />
          </g>

          {/* the school */}
          {SCHOOL.map((F, i) => {
            const p = fishXY(F, t), a = fishXY(F, t - 1), b = fishXY(F, t + 1);
            const vx = (b[0] - a[0]) / 2, vy = (b[1] - a[1]) / 2, sp = Math.hypot(vx, vy);
            const hd = Math.tanh(vx * 3), dir = hd >= 0 ? 1 : -1;
            let rot = dir * clamp(Math.atan2(vy, Math.abs(vx) + 0.4) / D2R, -28, 28);
            let kx = 0;
            for (const k of F.kicks) { kx += Math.abs(k.dx) * dart(t - k.t); const u = (t - k.t) / 6; if (u > 0 && u < 1) rot += k.sg * 34 * Math.sin(Math.PI * u); }
            const wag = (16 + Math.min(32, sp * 2.4)) * Math.sin(t * 0.32 + F.ph * 4 + kx * 0.09);
            if (p[0] < -120 || p[0] > 1200) return null;
            const mouth: V = [p[0] + dir * 30 * F.s, p[1]];
            return <Fish key={i} f={{ M: mouth, rot, dir, wag }} s={F.s} sx={Math.max(0.35, Math.abs(hd))} />;
          })}

          {/* the hook fish swimming in / pulled up, and the gold fish */}
          {caughtWater.map((c, i) => <Fish key={i} f={c.f} s={1.05} />)}
          {gold && t < SURF + 1 && <Glow at={onFish(gold, GS, 20, 0)} r={260} color={GOLD} a={goldGlow} />}
          {gold && t < SURF && <Fish f={gold} s={GS} gold />}
          {/* bubbles off the thrashing gold fish */}
          {t >= STRIKE && t < 212 && Array.from({ length: 26 }, (_, i) => {
            const birth = STRIKE + i * 0.75, dt = t - birth;
            if (dt < 0 || dt > 24) return null;
            const src = goldAt(birth)!.M, x = src[0] + 40 + (rnd(i * 3) - 0.5) * 120 + 6 * Math.sin(dt * 0.5 + i), y = src[1] + 30 - dt * (4 + 3 * rnd(i * 7));
            if (y < WL + 6) return null;
            return <circle key={i} cx={x} cy={y} r={3 + 4 * rnd(i * 5)} fill="none" stroke="#cfeff2" strokeWidth={2} opacity={0.7 * (1 - dt / 24)} />;
          })}

          {/* ---- surface */}
          <path d={`M-300 ${WL} ${Array.from({ length: 46 }, (_, i) => `L${-300 + i * 40} ${(WL + 2.2 * Math.sin(i * 0.9 + t * 0.15)).toFixed(1)}`).join(" ")}`} stroke="#9fd6dc" strokeWidth={3} fill="none" opacity={0.55} />
          {SHOUTS.map((s) => <NoiseRings key={`a${s}`} t={t} t0={s + 1} at={NOISE_C} n={3} r1={330} dur={26} w={6} squash={0.09} />)}
          {STAMPS.map((s) => <NoiseRings key={`b${s}`} t={t} t0={s + 1} at={[NOISE_C[0] + 20, WL]} n={2} r1={300} dur={22} w={6} squash={0.09} />)}
          <NoiseRings t={t} t0={STONE_HIT} at={STONE_AT} n={4} r1={360} dur={28} w={7} squash={0.09} />

          {/* ---- piers, lanterns, light */}
          <Glow at={[36, 775]} r={330} color="#cfe2ff" a={0.4} />
          <Glow at={[1044, 775]} r={330} color="#ffd59a" a={0.45} />
          <path d={`M36 775 L240 ${DECK} L-160 ${DECK} Z`} fill="url(#s1-coneC)" />
          <path d={`M1044 775 L1240 ${DECK} L840 ${DECK} Z`} fill="url(#s1-coneW)" />
          <Pier x0={-80} x1={315} posts={[30, 150, 280]} />
          <Pier x0={740} x1={1160} posts={[760, 900, 1050]} />
          <ellipse cx={150} cy={DECK - 1} rx={170} ry={7} fill="#d8ecff" opacity={0.18} />
          <ellipse cx={930} cy={DECK - 1} rx={170} ry={7} fill="#ffd9a0" opacity={0.2} />
          <Lantern x={36} c="#e4f1ff" t={t} />
          <Lantern x={1044} c="#ffdca6" t={t} />
          {/* stones in front of LOUD */}
          {[[240, 984, 11], [276, 985, 10], [262, 987, 9]].map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y - r * 0.5} rx={r * 1.3} ry={r * 0.8} fill="#6d6e72" stroke="#0b0b0d" strokeWidth={3} />)}
          {!stonePicked && <ellipse cx={STONE_PICK[0]} cy={STONE_PICK[1] - 2} rx={18} ry={14} fill="#4e4f55" stroke="#0b0b0d" strokeWidth={3.5} />}
          <Bucket at={BUCKET_L} n={0} part="back" /><Bucket at={BUCKET_L} n={0} part="front" />
          <Bucket at={BUCKET_Q} n={nIn} part="back" />
          <g clipPath="url(#s1-bucketQ)">{caughtDrop.map((c, i) => <Fish key={i} f={c.f} s={1.0} />)}</g>
          <Bucket at={BUCKET_Q} n={nIn} part="front" />

          {/* ---- LOUD */}
          <Hero x={LX} y={DECK} s={LS} pose={lp} look={LOUD_LOOK} shadow={0.35} />
          {stone && <g><ellipse cx={stone[0]} cy={stone[1]} rx={18} ry={14} fill="#4e4f55" stroke="#0b0b0d" strokeWidth={3.5} /><ellipse cx={stone[0] - 5} cy={stone[1] - 5} rx={6} ry={4} fill="#9a9ba2" /></g>}
          {/* air rings from his mouth and his stamping foot */}
          <g clipPath="url(#s1-above)">
            {SHOUTS.map((s) => { const hj = loudJ(Math.max(s, 0)).head; return <NoiseRings key={`m${s}`} t={t} t0={s} at={[hj[0] + 24, hj[1]]} n={3} r1={170} dur={18} w={6} />; })}
            {STAMPS.map((s) => <NoiseRings key={`f${s}`} t={t} t0={s} at={[LX + 38, DECK]} n={2} r1={150} dur={16} w={6} squash={0.32} />)}
          </g>

          {/* ---- QUIET, the rod, the line */}
          {rod.dropped && rodEl}
          <Hero x={QX} y={QY} s={QS} pose={Q.pose} look={YOU_LOOK} flip shadow={0} />
          {!rod.dropped && rodEl}
          {line && <path d={lineD} stroke="#e6eef0" strokeWidth={2.2} fill="none" opacity={0.85} />}
          {caughtAir.map((c, i) => <Fish key={i} f={c.f} s={1.05} />)}
          {CATCH.map((b) => <g key={b}>
            <Splash t={t} t0={b + 6.5} at={[E0[0] + 6, WL]} n={9} seed={b} power={8} cone={80} size={0.8} />
            {t >= b + 6 && t < b + 14 && <Sparkle f={(t - b - 6) * 2.2 + 1} at={[E0[0] + 30, WL - 60 - (t - b - 6) * 6]} s={1.7} color={GOLD} />}
            <Splash t={t} t0={b + 28} at={E0} n={5} seed={b + 3} power={4.5} size={0.6} />
          </g>)}
          <Splash t={t} t0={STONE_HIT} at={STONE_AT} n={16} seed={7} power={14} cone={60} />
          {[186, 189, 192, 195, 198].map((e) => <Splash key={e} t={t} t0={e} at={[590, WL]} n={4} seed={e} power={7} cone={90} size={0.8} />)}

          {/* ---- the gold fish in the air / in his hands */}
          {gold && t >= SURF && <Glow at={onFish(gold, GS, 30, 0)} r={300} color={GOLD} a={0.75} />}
          {gold && t >= SURF && <Fish f={gold} s={GS} gold />}
          {t >= HOLD - 1 && [qj.wN, qj.wF].map((w, i) => <circle key={i} cx={w[0]} cy={w[1]} r={13} fill="#f7f7f5" stroke="#0b0b0d" strokeWidth={3} />)}
          <Column t={t} t0={SURF} at={[580, WL]} h={250} w={70} dur={18} />
          <Splash t={t} t0={SURF} at={[580, WL]} n={38} seed={21} power={24} cone={95} size={1.2} />
          <Splash t={t} t0={SURF + 3} at={[580, WL]} n={16} seed={22} power={15} cone={130} />
          <NoiseRings t={t} t0={SURF} at={[580, WL]} gold n={3} r1={520} dur={22} w={10} />
          {gold && t >= HOLD - 2 && <NoiseRings t={t} t0={HOLD} at={onFish(gold, GS, 30, 0)} gold n={3} r1={360} dur={22} w={9} />}
          {gold && t >= HOLD - 2 && <NoiseRings t={t} t0={HOLD + 9} at={onFish(gold, GS, 30, 0)} gold n={2} r1={360} dur={22} w={8} />}
          {gold && t >= SURF && [0, 1, 2].map((i) => <Sparkle key={i} f={t + i * 7} at={onFish(gold, GS, 12 + i * 22, -12 + i * 4)} s={1.3} ph={i * 2} color="#fff3c8" />)}

          {/* ---- words */}
          {shouting !== undefined && bubbleK > 0.01 && <Bubble x={448} y={612} s={shouting === 156 ? "IT'S MINE!!" : "I'LL CATCH THE BIG ONE!"} tail={[lj.head[0] + 46, lj.head[1] - 4]} size={34} k={bubbleK} />}
          <LaneLabel x={270} y={345} s="LOUD" size={46} />
          <LaneLabel x={810} y={345} s="QUIET" size={46} />
          <Count x={270} y={505} label="FISH" value="0" size={72} />
          <Count x={810} y={505} label="FISH" value={String(nCount)} size={72} c={t >= HOLD ? GOLD : undefined} k={t >= HOLD ? goldBump : cBump} />
        </g>
      </g>
      {blur > 0 && <g opacity={Math.min(1, blur / 20)}>{Array.from({ length: 14 }, (_, i) => <line key={i} x1={60 + rnd(i * 3 + Math.floor(t)) * 960} y1={0} x2={60 + rnd(i * 3 + Math.floor(t)) * 960} y2={1920} stroke="#cfeff2" strokeWidth={1 + rnd(i * 5) * 3} opacity={0.08 + rnd(i * 7) * 0.12} />)}</g>}
    </g>
  );
};
