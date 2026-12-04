// Scene 2 ECHO (225-540, v5 rework "the same jump, twice"; gap widened 2026-11-21 night). Night canyon, side view of a CHASM
// seen a little from above: his ledge on the left, the far ledge GAP = 1000 world units (~2.3 body heights, ~4 m) across,
// a DEEP gorge between: the faces step down in receding shelves (top-lit slivers, thicker the deeper = the high angle) into
// mist, scree slopes, a tiny river at the floor (FLOOR, it winds away up the back wall). The canyon's walls rise behind
// (parallax layers: sky / far mesas / mid walls / the gorge back wall / the chasm). Camera: WIDE 225-292 (both ledges +
// the depth), medium on the run + skid (the drop under his toes), close on the crouch, WIDE again 440-462 and through the
// whole leap 486-510; the far landing is right at the lip (rear heel on the edge, he tips back 510-515, recovers 515-518).
// 1st try: he looks across, then down, whispers "i can't..." (bubble at his mouth). The bubble flies across the gap, SMASHES
// into the right canyon wall (squash, dust, crack, ripple) and flies back bigger as "YOU CAN'T!", hitting him (flinch). He
// tries anyway: steps back, runs at the gap; the echo ricochets off the left wall behind him and hits him just as he reaches
// the lip: he SKIDS to a stop, toes over the edge, arms windmilling, pebbles falling into the mist. Echo 3 (the far butte) comes back biggest: he
// backs away and crouches, hands over his ears. Silence: head up, hand on chest ("WAIT... THAT'S MY VOICE."), stands, steps
// back into a ready stance, breath. DROP 1 (450): he shouts "I CAN!" (gold); it bounces off the right wall and comes back as
// a gold "YOU CAN!" just as he takes off; it rides above him through the slow-motion leap (486-510); he lands on the far
// ledge (510), rises tall. Gold cracks + rockfall carry us into scene 3 (Boulders in scene.tsx). No camera shake here.
// World (the chasm layer): x right, y down, the ledge tops at y = 0, the left lip at x = 0, the far lip at x = GAP.
import React from "react";
import { V, clamp, ease, hash, lerp, lerpV } from "../../kit/core";
import { arc } from "../../kit/motion";
import { AK, AR, Fig, GAIT, Gait, H, P2, actP, gaitLen, jw, mixG, mixP, solve, sprintP, withG } from "./figs";
import { GOLD, YOU_C, capsW, keyed, mix, sm } from "./tl";
import { FlyBubble, plain } from "./ui";

export const ECHO = {
  whisper: [232, 269] as const, lookDown: 246,
  /** echo 1: out of his mouth -> across the gap to the right wall -> back at him */
  b1: { out: 269, hit: 280, back: 292 },
  steps: [296, 314] as const, run1: [314, 330] as const, skid: 330, teeter: [330, 348] as const,
  /** echo 2: off him -> the left wall high behind him -> back at him as he reaches the lip */
  b2: { out: 300, hit: 318, back: 330 },
  /** echo 3: off him -> the far butte -> back, biggest, as he crouches */
  b3: { out: 343, hit: 356, back: 370 }, backAway: [348, 368] as const,
  fade: [396, 401] as const,
  head: 404, chest: 416, stand: 430, stepBack: [437, 448] as const, breath: 440,
  shout: 450, g: { out: 462, hit: 472, back: 486, pop: 507, end: 514 },
  dip: 462, run2: [470, 486] as const, land: 510,
  crack: 515, rocks: 519,
};
const S = 1.15; // figure scale (the chasm layer): YOU is ~440 world units tall
const GAP = 1000; // the left lip at x = 0, the far lip at x = GAP
const FLOOR = 1640; // the river at the bottom of the gorge (drawn small + hazy: it reads much deeper than it is)

// ---------------------------------------------------------------- camera (monotone cubic through keys: smooth, no overshoot)
const pchip = (t: number, k: [number, number][]) => {
  const n = k.length;
  if (t <= k[0][0]) return k[0][1];
  if (t >= k[n - 1][0]) return k[n - 1][1];
  let i = 0;
  while (t > k[i + 1][0]) i++;
  const d = (j: number) => (k[j + 1][1] - k[j][1]) / (k[j + 1][0] - k[j][0]);
  const m = (j: number) => {
    if (j === 0 || j === n - 1) return 0;
    const a = d(j - 1), b = d(j);
    if (a * b <= 0) return 0;
    const h0 = k[j][0] - k[j - 1][0], h1 = k[j + 1][0] - k[j][0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
    return (w1 + w2) / (w1 / a + w2 / b);
  };
  const h = k[i + 1][0] - k[i][0], s = (t - k[i][0]) / h;
  return (2 * s ** 3 - 3 * s * s + 1) * k[i][1] + (s ** 3 - 2 * s * s + s) * h * m(i) + (-2 * s ** 3 + 3 * s * s) * k[i + 1][1] + (s ** 3 - s * s) * h * m(i + 1);
};
/** WIDE at 225 (both ledges + the depth) through echo 1; medium on the run, the skid framed with the drop under his toes;
 *  holds for echo 3 (the butte), then close on the crouch / thought; pulls WIDE 440-462 (the whole gap before the run);
 *  stays wide and side-tracks through the leap; eases in a little on the landing. Smooth keys, no shake. */
const CZ: [number, number][] = [[225, 0.5], [262, 0.5], [292, 0.54], [314, 0.6], [330, 0.62], [346, 0.62], [354, 0.64], [374, 1.05], [426, 1.14], [440, 1.16], [462, 0.48], [486, 0.48], [498, 0.49], [510, 0.5], [526, 0.58], [540, 0.62]];
const CX: [number, number][] = [[225, 470], [262, 470], [292, 440], [300, 400], [314, 120], [330, -20], [346, -20], [354, -60], [374, -370], [426, -390], [440, -390], [462, 250], [472, 270], [486, 380], [498, 500], [510, 610], [526, 760], [540, 790]];
const CY: [number, number][] = [[225, -60], [292, -60], [312, -20], [330, 0], [352, 0], [374, -250], [440, -260], [462, -70], [486, -80], [498, -90], [510, -80], [540, -130]];
const CW: V = [470, -60], ZW = 0.5; // the wide framing the background layers are drawn for
export const cam3 = (t: number): { c: V; z: number } => ({ c: [pchip(t, CX), pchip(t, CY)], z: pchip(t, CZ) });
export const toS3 = (t: number, p: V): V => { const { c, z } = cam3(t); return [540 + (p[0] - c[0]) * z, 960 + (p[1] - c[1]) * z]; };
const FM = 0.4, FF = 0.12, FS = 0.04; // mid walls, far mesas, sky
/** the background layers sit higher in the frame than they were drawn (the lips are at screen ~1000 in the wide shot) */
const LIFT = (f: number) => (f === FS ? -60 : f === FF ? -250 : -150);
/** a background layer at depth f (0 = infinitely far, 1 = the chasm): it pans and zooms by f of the camera move */
const layer = (t: number, f: number) => { const { c, z } = cam3(t); return { k: 1 + (z / ZW - 1) * f, tx: -(c[0] - CW[0]) * z * f, ty: -(c[1] - CW[1]) * z * f }; };
const toL = (t: number, f: number, p: V): V => { const L = layer(t, f); return [540 + (p[0] - 540) * L.k + L.tx, 960 + (p[1] + LIFT(f) - 960) * L.k + L.ty]; };
const layerT = (t: number, f: number) => { const L = layer(t, f); return `translate(${(540 + L.tx).toFixed(1)} ${(960 + L.ty).toFixed(1)}) scale(${L.k.toFixed(4)}) translate(-540 ${(-960 + LIFT(f)).toFixed(0)})`; };

// ---------------------------------------------------------------- YOU: poses (local units, facing right, ground y = 0)
const EDGE = (t: number): P2 => ({ hip: [0, -H + 4 + Math.sin(t * 0.09) * 1.5], lean: 5, head: -6, hN: [14, AR - 14], hF: [-4, AR - 14], fN: [22, 0], fF: [-16, 0] });
const EDGE_DOWN = (t: number): P2 => ({ hip: [-4, -H + 8 + Math.sin(t * 0.09) * 1.5], lean: 12, head: 42, hN: [22, AR - 26], hF: [8, AR - 22], fN: [22, 0], fF: [-16, 0] });
const FLINCH = (): P2 => ({ hip: [-14, -H + 16], lean: -12, head: 16, hN: [52, -8], hF: [40, 12], elbow: -1, fN: [22, 0], fF: [-16, 0] });
const BACKSTEP = (t: number): P2 => ({ hip: [0, -H + 10], lean: 10, head: 4, hN: [18 + 16 * Math.sin(t * 0.5), AR - 22], hF: [-4 - 16 * Math.sin(t * 0.5), AR - 22], fN: [20, 0], fF: [-40, 0] });
/** the skid: hips dropped back, the front leg braced with the heel digging in, arms flung up */
const SKID = (): P2 => ({ hip: [-34, -156], lean: -20, head: 26, hN: [46, -112], hF: [-58, -96], elbow: 1, fN: [62, 0], tN: -24, fF: [-46, 0] });
/** arms windmilling forward (clockwise on screen), a full turn in ~10 frames */
const wind = (t: number, off: number): V => { const th = -Math.PI / 2 + 0.6 * (t - 332) + off; return [Math.cos(th) * 112 + 6, Math.sin(th) * 112]; };
/** momentum tips him over the lip: torso forward, looking down into the drop, rear foot lifting */
const TIP = (t: number): P2 => ({ hip: [8, -178], lean: 24 + 6 * Math.sin((t - 337) * 0.5), head: 50, hN: wind(t, 0), hF: wind(t, Math.PI), elbow: 1, fN: [62, 0], tN: 0, fF: [-76, -30], tF: 40 });
const PULL = (t: number): P2 => ({ hip: [-20, -172], lean: -12, head: 32, hN: wind(t, 0), hF: wind(t, Math.PI), elbow: 1, fN: [62, 0], fF: [-50, 0] });
const STEADY = (): P2 => ({ hip: [-8, -H + 12], lean: 6, head: 34, hN: [34, 36], hF: [24, 46], elbow: -1, fN: [62, 0], fF: [-46, 0] });
const BACKAWAY = (t: number): P2 => ({ hip: [-6, -H + 16 + Math.sin(t * 0.9)], lean: 14, head: 30, hN: [36, 30], hF: [26, 42], elbow: -1, fN: [20, 0], fF: [-30, 0] });
const EARS = (t: number): P2 => ({ hip: [-4, -H + 26 + Math.sin(t * 1.3)], lean: 20, head: 30, hN: [16, -58], hF: [22, -64], elbow: -1, fN: [34, 0], fF: [-30, 0] });
const CROUCH = (t: number): P2 => ({ hip: [-10, -98 + 2 * Math.sin(t * 2.1)], lean: 42, head: 34, hN: [26, -46 + Math.sin(t * 2.6) * 3], hF: [34, -50], elbow: -1, fN: [44, 0], fF: [-38, 0] });
const LOOKUP = (t: number): P2 => ({ hip: [-10, -100], lean: 20, head: -26 + 2 * Math.sin(t * 0.3), hN: [40, 64], hF: [30, 70], elbow: 1, fN: [44, 0], fF: [-38, 0] });
/** "that's MY voice": the near hand flat on his chest */
const CHEST = (t: number): P2 => ({ hip: [-10, -102], lean: 14, head: -14 + 2 * Math.sin(t * 0.25), hN: [26, 34], hF: [30, 70], elbow: -1, fN: [44, 0], fF: [-38, 0] });
const RISE = (t: number): P2 => ({ hip: [0, -H + 4], lean: 2, head: -12, hN: [22, 36 + Math.sin(t * 0.3)], hF: [-10, AR - 16], elbow: -1, fN: [26, 0], fF: [-26, 0] });
/** the ready stance for the run-up (front foot N, rear foot F), then the deep breath lifts the chest */
const READY = (): P2 => ({ hip: [-6, -H + 16], lean: 10, head: -8, hN: [26, AR - 30], hF: [-20, AR - 28], elbow: 1, fN: [40, 0], fF: [-70, 0] });
const BREATH = (t: number): P2 => { const b = sm(ECHO.breath, ECHO.shout - 1, t); return { hip: [-6, -H + 16 - 6 * b], lean: 10 - 12 * b, head: -8 - 16 * b, hN: [26 - 34 * b, AR - 30 + 6 * b], hF: [-20 - 30 * b, AR - 28 + 4 * b], elbow: 1, fN: [40, 0], fF: [-70, 0] }; };
const SHOUT = (t: number): P2 => ({ hip: [4, -H + 18 + Math.sin(t * 1.7) * 1.5], lean: 12, head: -30, hN: [-44, 118], hF: [-60, 110], elbow: 1, fN: [40, 0], fF: [-70, 0] });
/** the wind-up into the sprint: weight forward and down, arms opposite */
const DIP = (): P2 => ({ hip: [8, -H + 34], lean: 34, head: -12, hN: [-72, 96], hF: [62, 80], elbow: 1, fN: [40, 0], fF: [-70, 0] });
const LANDP = (): P2 => ({ hip: [0, -150], lean: 22, head: -6, hN: [72, 24], hF: [60, 36], elbow: 1, fN: [74, -4], fF: [50, -2] });
/** landed right at the far lip, the rear heel on the edge: his weight goes back over the drop, arms thrown forward, circling */
const TIPB = (t: number): P2 => { const w = (o: number): V => { const th = -Math.PI * 0.35 + 0.55 * (t - 510) + o; return [Math.cos(th) * 104 + 30, Math.sin(th) * 104 - 10]; }; return { hip: [-24, -156], lean: -14 + 3 * Math.sin((t - 510) * 0.8), head: 22, hN: w(0), hF: w(Math.PI * 0.8), elbow: 1, fN: [74, 0], fF: [50, 0] }; };
const LAND = (): P2 => ({ hip: [-4, -104], lean: 36, head: -4, hN: [70, 56], hF: [50, 66], elbow: 1, fN: [30, 0], fF: [6, 0] });
const PROUD = (t: number): P2 => ({ hip: [0, -H + Math.sin(t * 0.1)], lean: -6, head: -24, hN: [10, 104], hF: [-14, 104], elbow: -1, fN: [32, 0], fF: [-32, 0] });

// ---------------------------------------------------------------- the runs: speed u (local units / frame), x = x0 + S * U, gait phase = integral of u / gaitLen
/** the first steps from standing: short stride, big forward lean */
const ACC: Gait = { st: 0.42, lc: 70, cx: -22, hip: 166, bob: 6, lean: 34, head: -10, knee: 0.85, heel: 0.5, reach: 0.6, armC: 8, arm: 52, bend: 92 };
const integ = (t0: number, t1: number, u: (t: number) => number, g: (u: number) => Gait) => {
  const dt = 0.25, n = Math.ceil((t1 - t0) / dt), U = [0], F = [0];
  for (let i = 0; i < n; i++) { const v = u(t0 + (i + 0.5) * dt); U.push(U[i] + v * dt); F.push(F[i] + (v / gaitLen(g(v))) * dt); }
  const at = (a: number[], t: number) => { const q = clamp((t - t0) / dt, 0, n), i = Math.min(n - 1, Math.floor(q)); return lerp(a[i], a[i + 1], q - i); };
  return { U: (t: number) => at(U, t), F: (t: number) => at(F, t) };
};
// run 1 (314-336): accelerate to 24, foot N plants at the lip on 330 and the body skids to a stop by 336
const V1 = 24;
const u1 = (t: number) => (t < ECHO.skid ? V1 * clamp((t - ECHO.run1[0]) / (ECHO.skid - ECHO.run1[0])) : V1 * (1 - clamp((t - ECHO.skid) / 6)) ** 1.5);
/** short quick strides (a run-up, not a top-speed sprint): ~8 frames a step at full speed */
const SPR1 = withG(GAIT.sprint, { lc: 100, st: 0.26 }), DRV2 = withG(GAIT.drive, { lc: 140, st: 0.21 });
const g1 = (u: number) => mixG(ACC, SPR1, u / V1);
const R1 = integ(ECHO.run1[0], 337, u1, g1);
const R1_END = -62; // the skid stops with the toes of the braced foot ~30 over the lip
const R1_X0 = R1_END - S * R1.U(336);
const PH1 = -0.02 - R1.F(ECHO.skid); // foot N touches down on 330
// run 2 (470-486): a hard 9-frame acceleration to 47 (~8 m/s: the long gap needs a real sprint), takeoff off foot N late in
// its stance (phase 0.15) at x = X_TO
const V2 = 47, X_TO = 72;
const u2 = (t: number) => V2 * (1 - (1 - clamp((t - ECHO.run2[0]) / 9)) ** 2.2);
const g2 = (u: number) => mixG(ACC, DRV2, u / V2);
const R2 = integ(ECHO.run2[0], ECHO.run2[1] + 1, u2, g2);
const R2_X0 = X_TO - S * R2.U(ECHO.run2[1]);
const PH2 = 0.15 - R2.F(ECHO.run2[1]);
// the leap (486-510): real speed at both ends, slow motion in the middle. He lands with the rear ankle (fF of LANDP, 50 local)
// right on the far lip. The slow-mo rate is solved so the speed at both ends equals the sprint speed (no speed pop).
const FLY = { t0: 486, t1: 510, x0: X_TO, x1: GAP - 4 - 50 * S, ap: 320 };
const FLY_TAB = (() => {
  const dt = 0.25, n = (FLY.t1 - FLY.t0) / dt;
  const bump = (d: number) => (d >= 5 ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * d) / 5));
  const ws = Array.from({ length: n }, (_, i) => { const tt = FLY.t0 + (i + 0.5) * dt; return Math.max(bump(tt - FLY.t0), bump(FLY.t1 - tt)); });
  const sw = ws.reduce((s, w) => s + w * dt, 0), s1 = ws.reduce((s, w) => s + (1 - w) * dt, 0);
  const rm = clamp(((FLY.x1 - FLY.x0) / (S * V2) - sw) / s1, 0.35, 0.8); // ~0.58x
  const a = [0];
  for (let i = 0; i < n; i++) a.push(a[i] + (rm + (1 - rm) * ws[i]) * dt);
  return a.map((v) => v / a[n]);
})();
const flyU = (t: number) => { const q = clamp((t - FLY.t0) / 0.25, 0, FLY_TAB.length - 1), i = Math.min(FLY_TAB.length - 2, Math.floor(q)); return lerp(FLY_TAB[i], FLY_TAB[i + 1], q - i); };
const FLYG = withG(DRV2, { knee: 1.35, heel: 1.2, reach: 1.2, arm: 74 });
const flyPose = (t: number): P2 => {
  const u = flyU(t), g = mixG(DRV2, FLYG, sm(0, 0.25, u));
  const base = sprintP(PH2 + R2.F(ECHO.run2[1]) + u * 0.9, g); // the legs keep cycling, slowly
  const reach = sm(0.2, 0.5, u), land = sm(0.66, 0.96, u), wave = Math.sin(u * 9) * 8;
  const p: P2 = { ...base, lean: base.lean - 10 * reach, head: base.head - 6 * reach, hN: lerpV(base.hN, [84, -72 + wave], reach), hF: lerpV(base.hF, [98, -40 - wave], reach) };
  return mixP(p, LANDP(), land);
};

// ---------------------------------------------------------------- YOU: stepping (feet planted in the world, moved by steps)
type St = [number, number, number]; // t0, t1, world x of the ankle (t0 === t1: placed instantly, used between modes)
const CR = -460; // where he backs away to and crouches
const FN: St[] = [
  [0, 0, -70 + 22 * S],
  [301, 307, lerp(-70, R1_X0, 0.62) + 10], [309, 314, R1_X0 + 20 * S], // the back steps
  [347.9, 347.9, R1_END + 62 * S], [352, 358, lerp(R1_END, CR, 0.62) + 10], [361, 368, CR + 44 * S], // backing away
  [441, 447, R2_X0 + 40 * S], // the run-up stance
  [509.9, 509.9, FLY.x1 + 74 * S], // landed
];
const FF_: St[] = [
  [0, 0, -70 - 16 * S],
  [297, 303, lerp(-70, R1_X0, 0.35) - 20], [305, 311, R1_X0 - 40 * S],
  [347.9, 347.9, R1_END - 46 * S], [349, 354, lerp(R1_END, CR, 0.35) - 20], [356, 363, CR - 38 * S],
  [437, 443, R2_X0 - 70 * S],
  [509.9, 509.9, FLY.x1 + 50 * S], // the rear heel on the lip
  [520, 527, FLY.x1 + 190], // steps forward, off the edge
];
const footW = (t: number, list: St[]): { x: number; lift: number } => {
  let x = list[0][2];
  for (let i = 1; i < list.length; i++) {
    const [a, b, to] = list[i];
    if (t >= b) { x = to; continue; }
    if (t > a) { const u = (t - a) / (b - a); return { x: lerp(x, to, ease.inOut(u)), lift: Math.sin(Math.PI * u) * Math.min(34, 8 + Math.abs(to - x) * 0.18) }; }
    break;
  }
  return { x, lift: 0 };
};
const ROOT: [number, number][] = [[225, -70], [296, -70], [314, R1_X0], [348, R1_END], [368, CR], [437, CR], [448, R2_X0], [510, FLY.x1], [513, FLY.x1 - 6], [518, FLY.x1 + 34], [520, FLY.x1 + 34], [528, FLY.x1 + 150]];
const rootX = (t: number) => (t >= 510 ? keyed(t, ROOT.slice(7), ease.out) : keyed(t, ROOT.slice(0, 7)));
const { b1, b2, b3 } = ECHO;
const UPPER: AK[] = [
  { at: 225, p: EDGE },
  { at: ECHO.lookDown, p: EDGE, mv: 1 },
  { at: ECHO.lookDown + 10, p: EDGE_DOWN, mv: 10 },
  { at: b1.back - 1, p: EDGE_DOWN, mv: 1 },
  { at: b1.back + 3, p: FLINCH, mv: 4 }, // it hits him: he jerks back
  { at: 296, p: FLINCH, mv: 1 },
  { at: 302, p: BACKSTEP, mv: 6 }, // shakes it off and steps back for a run-up
  { at: 314, p: BACKSTEP, mv: 1 },
  { at: 348, p: STEADY, mv: 1 }, // (330-348: the skid, drawn from TEETER)
  { at: 355, p: BACKAWAY, mv: 6 },
  { at: 361, p: BACKAWAY, mv: 1 },
  { at: 366, p: EARS, mv: 5 },
  { at: b3.back + 4, p: CROUCH, mv: 7 }, // the biggest one hits: he folds down
  { at: ECHO.head, p: CROUCH, mv: 1 },
  { at: ECHO.head + 8, p: LOOKUP, mv: 8 },
  { at: ECHO.chest, p: LOOKUP, mv: 1 },
  { at: ECHO.chest + 6, p: CHEST, mv: 6 },
  { at: ECHO.stand, p: CHEST, mv: 1 },
  { at: ECHO.stand + 8, p: RISE, mv: 8 },
  { at: 447, p: READY, mv: 9 },
  { at: ECHO.shout - 0.5, p: BREATH, mv: 2 },
  { at: ECHO.shout + 3, p: SHOUT, mv: 3.5 },
  { at: ECHO.dip, p: SHOUT, mv: 1 },
  { at: ECHO.run2[0], p: DIP, mv: 7 },
  { at: 510, p: LANDP, mv: 1 },
  { at: 513.5, p: TIPB, mv: 3.5 }, // the heel on the edge: he tips back over the drop
  { at: 515, p: TIPB, mv: 1 },
  { at: 518.5, p: LAND, mv: 3.5 }, // throws his weight forward into a crouch
  { at: 519, p: LAND, mv: 0.5 },
  { at: 531, p: PROUD, mv: 12 },
];
const TEETER: AK[] = [{ at: 330, p: SKID }, { at: 337, p: TIP, mv: 5 }, { at: 342, p: TIP, mv: 1 }, { at: 345.5, p: PULL, mv: 3.5 }, { at: 348, p: STEADY, mv: 2.5 }];
const tremble = (t: number) => (t > b3.back - 4 && t < ECHO.head ? Math.sin(t * 3.1) * 1.6 : 0);
/** the planted-feet pose (stand / step / crouch / land) */
const planPose = (t: number, x: number): P2 => {
  const p = actP(t, UPPER), n = footW(t, FN), f = footW(t, FF_);
  return { ...p, fN: [(n.x - x) / S, -n.lift], fF: [(f.x - x) / S, -f.lift], tN: n.lift > 1 ? 30 * Math.min(1, n.lift / 12) : undefined, tF: f.lift > 1 ? 30 * Math.min(1, f.lift / 12) : undefined };
};
export const you3 = (t: number): { x: number; y: number; pose: P2; s: number } => {
  let x: number, y = 0, pose: P2;
  if (t >= ECHO.run1[0] && t < 337) {
    x = R1_X0 + S * R1.U(t);
    const run = sprintP(PH1 + R1.F(t), g1(u1(t)));
    pose = t < 318 ? mixP(planPose(t, x), run, sm(ECHO.run1[0], 318, t)) : run;
    if (t >= ECHO.skid - 1) pose = mixP(run, actP(t, TEETER), sm(ECHO.skid - 1, ECHO.skid + 3, t));
  } else if (t >= 337 && t < 348) {
    x = R1_END;
    pose = actP(t, TEETER);
  } else if (t >= ECHO.run2[0] && t < FLY.t0) {
    x = R2_X0 + S * R2.U(t);
    const run = sprintP(PH2 + R2.F(t), g2(u2(t)));
    pose = t < ECHO.run2[0] + 4 ? mixP(planPose(t, x), run, sm(ECHO.run2[0], ECHO.run2[0] + 4, t)) : run;
  } else if (t >= FLY.t0 && t < FLY.t1) {
    const u = flyU(t);
    x = lerp(FLY.x0, FLY.x1, u);
    y = -FLY.ap * 4 * u * (1 - u);
    pose = flyPose(t);
  } else {
    x = rootX(t);
    pose = planPose(t, x);
  }
  return { x: x + tremble(t), y, pose, s: S };
};
export const youHead3 = (t: number): V => { const y = you3(t); return toS3(t, jw(y, solve(y.pose).head)); };
/** the mouth (screen): just in front of the head */
const mouthS = (t: number): V => { const y = you3(t), j = solve(y.pose); const h = jw(y, j.head), n = jw(y, j.neck); return toS3(t, [h[0] + (h[0] - n[0]) * 0.2 + 18, h[1] + 8]); };

// ---------------------------------------------------------------- the flying echo bubble (one bubble at a time)
/** where the echoes hit: a point on a background layer (layer coords) */
type Wall = { p: V; f: number; kb: number };
export const WALL: Record<"L" | "R" | "F", Wall> = { L: { p: [70, 700], f: FM, kb: 0.5 }, R: { p: [930, 800], f: FM, kb: 0.5 }, F: { p: [860, 905], f: FF, kb: 0.22 } };
const wallS = (t: number, w: Wall) => toL(t, w.f, w.p);
const NEG = "YOU {r:CAN'T}!", POS = "YOU {g:CAN}!", WHISPER = "i can't...", SHOUTS = "I {g:CAN}!";
/** a bubble parked just above his head (screen), kept on screen and under the captions */
const holdAt = (t: number, s: string, fs: number, k = 1, top = 482): V => {
  const h = youHead3(t), w = (capsW(plain(s), fs) + 64) * k, hh = fs * 1.6 * k;
  return [clamp(h[0] + 70, w / 2 + 22, 1058 - w / 2), Math.max(top + hh / 2, h[1] - 120 - hh / 2)];
};
/** frames an echo stays flattened on the rock before it bounces back */
const SPL = 3;
type Kind = "hold" | "out" | "splat" | "back" | "ride" | "pop";
type Seg = { t0: number; t1: number; kind: Kind; s: string; fs: number; w?: Wall; tail?: "mouth" | Wall; gold?: boolean; soft?: boolean; popIn?: boolean; top?: number };
const SEGS: Seg[] = (() => {
  const { g } = ECHO, W = WALL;
  return [
    { t0: ECHO.whisper[0], t1: b1.out, kind: "hold", s: WHISPER, fs: 88, tail: "mouth", soft: true, popIn: true },
    { t0: b1.out, t1: b1.hit, kind: "out", s: WHISPER, fs: 88, w: W.R, soft: true },
    { t0: b1.hit, t1: b1.hit + SPL, kind: "splat", s: WHISPER, fs: 88, w: W.R, soft: true },
    { t0: b1.hit + SPL, t1: b1.back, kind: "back", s: NEG, fs: 100, w: W.R },
    { t0: b1.back, t1: b2.out, kind: "hold", s: NEG, fs: 100, tail: W.R },
    { t0: b2.out, t1: b2.hit, kind: "out", s: NEG, fs: 100, w: W.L },
    { t0: b2.hit, t1: b2.hit + SPL, kind: "splat", s: NEG, fs: 100, w: W.L },
    { t0: b2.hit + SPL, t1: b2.back, kind: "back", s: NEG, fs: 118, w: W.L },
    { t0: b2.back, t1: b3.out, kind: "hold", s: NEG, fs: 118, tail: W.L },
    { t0: b3.out, t1: b3.hit, kind: "out", s: NEG, fs: 118, w: W.F },
    { t0: b3.hit, t1: b3.hit + SPL, kind: "splat", s: NEG, fs: 118, w: W.F },
    { t0: b3.hit + SPL, t1: b3.back, kind: "back", s: NEG, fs: 134, w: W.F },
    { t0: b3.back, t1: ECHO.fade[1], kind: "hold", s: NEG, fs: 134, tail: W.F },
    { t0: ECHO.shout, t1: g.out, kind: "hold", s: SHOUTS, fs: 128, tail: "mouth", gold: true, popIn: true },
    { t0: g.out, t1: g.hit, kind: "out", s: SHOUTS, fs: 128, w: W.R, gold: true },
    { t0: g.hit, t1: g.hit + SPL, kind: "splat", s: SHOUTS, fs: 128, w: W.R, gold: true },
    { t0: g.hit + SPL, t1: g.back, kind: "back", s: POS, fs: 118, w: W.R, gold: true, top: 300 },
    { t0: g.back, t1: g.pop, kind: "ride", s: POS, fs: 118, gold: true, top: 300 },
    { t0: g.pop, t1: g.end, kind: "pop", s: POS, fs: 118, gold: true, top: 300 },
  ];
})();
export type EchoB = { s: string; fs: number; c: V; k: number; tail: V | null; gold: boolean; op: number; fly: boolean; dir: V; ring: number; seg: number; sq: number; sqAng: number };
/** the echo bubble at frame t, in SCREEN space (null when there is none) */
export const echoBubble = (t: number): EchoB | null => {
  const i = SEGS.findIndex((g) => t >= g.t0 && t < g.t1);
  if (i < 0) return null;
  const g = SEGS[i], u = clamp((t - g.t0) / (g.t1 - g.t0));
  let c: V, k = 1, op = g.soft ? 0.97 : 1, ring = -1, sq = 0, dir: V = [0, -1];
  let tail: V | null = g.tail === "mouth" ? mouthS(t) : g.tail ? wallS(t, g.tail) : null;
  if (g.kind === "hold") {
    c = holdAt(t, g.s, g.fs, 1, g.top);
    c = [c[0], c[1] + Math.sin((t - g.t0) * 0.12) * 4];
    if (g.popIn) { k = ease.back(clamp((t - g.t0) / 8)); ring = clamp((t - g.t0) / 12); }
    else {
      // it just hit him: a small recoil away from him, settling
      const r = t - g.t0, h = youHead3(t), d: V = [c[0] - h[0], c[1] - h[1]], dl = Math.hypot(d[0], d[1]) || 1;
      const kick = 34 * Math.exp(-r / 3.5) * Math.cos(r * 0.7);
      c = [c[0] + (d[0] / dl) * kick, c[1] + (d[1] / dl) * kick];
    }
    if (g.t1 === ECHO.fade[1]) op = 1 - sm(ECHO.fade[0], ECHO.fade[1], t);
  } else if (g.kind === "out") {
    const a = holdAt(g.t0, g.s, g.fs), b = wallS(t, g.w!), e = u * u;
    c = arc(a, b, e, 0.12);
    k = lerp(1, g.w!.kb, e);
    const dd: V = [b[0] - a[0], b[1] - a[1]], dl = Math.hypot(dd[0], dd[1]) || 1;
    dir = [dd[0] / dl, dd[1] / dl];
    sq = clamp((t - (g.t1 - 1.2)) / 1.2); // flattening against the rock
  } else if (g.kind === "splat") {
    // flattened on the rock for a beat: the dust bursts around it
    const o = SEGS[i - 1], a = holdAt(o.t0, o.s, o.fs), b = wallS(t, g.w!), dd: V = [b[0] - a[0], b[1] - a[1]], dl = Math.hypot(dd[0], dd[1]) || 1;
    c = b;
    k = g.w!.kb * (1 + 0.08 * Math.sin(u * Math.PI));
    dir = [dd[0] / dl, dd[1] / dl];
    sq = 1;
    tail = null;
  } else if (g.kind === "back") {
    const a = wallS(t, g.w!), b = holdAt(t, g.s, g.fs, 1, g.top), e = ease.out(u);
    c = arc(a, b, e, -0.1);
    k = lerp(g.w!.kb * 0.9, 1, ease.back(u));
    const dd: V = [b[0] - a[0], b[1] - a[1]], dl = Math.hypot(dd[0], dd[1]) || 1;
    dir = [dd[0] / dl, dd[1] / dl];
    sq = 0.6 * (1 - clamp((t - g.t0) / 3)); // springs back out of the splat
    ring = clamp((t - g.t0) / 12);
    tail = a;
  } else if (g.kind === "ride") {
    c = holdAt(t, g.s, g.fs, 1, g.top);
    ring = ((t - g.t0) % 10) / 10;
  } else {
    c = holdAt(t, g.s, g.fs, 1, g.top);
    k = 1 + 0.3 * ease.out(u);
    op = 1 - ease.in(u);
  }
  if (g.kind !== "out" && g.kind !== "splat") {
    // keep the whole box on screen (a returning bubble eases into the clamp as it arrives)
    const hw = ((capsW(plain(g.s), g.fs) + 64) * k) / 2, cx = clamp(c[0], hw + 14, 1066 - hw);
    c = [lerp(c[0], cx, g.kind === "back" ? ease.out(u) : 1), c[1]];
  }
  return { s: g.s, fs: g.fs, c, k, tail, gold: !!g.gold, op, fly: g.kind === "out" || g.kind === "back", dir, ring, seg: i, sq, sqAng: (Math.atan2(dir[1], dir[0]) * 180) / Math.PI };
};
/** a white thump at his head when an echo hits him */
const HEAD_HITS = [b1.back, b2.back, b3.back];
const capsHalf = (b: EchoB) => b.fs * 2.2;
/** screen-space: trail ghosts + sound arcs behind a flying bubble, then the bubble itself (drawn by the compositor) */
export const EchoBubbles: React.FC<{ t: number }> = ({ t }) => {
  if (t < 225 || t > 540) return null;
  const out: React.ReactNode[] = [];
  HEAD_HITS.forEach((f, i) => {
    const k = t - f;
    if (k < 0 || k > 10) return;
    const h = youHead3(t);
    out.push(<circle key={`hh${i}`} cx={h[0]} cy={h[1]} r={40 + 14 * k} fill="none" stroke="#fff" strokeWidth={10 * (1 - k / 10)} opacity={0.9 * (1 - k / 10)} />);
  });
  const b = echoBubble(t);
  if (b) {
    if (b.fly) {
      [3, 2, 1].forEach((d) => { const q = echoBubble(t - d * 1.2); if (q && q.seg === b.seg) out.push(<g key={`gh${d}`} opacity={0.12 * (4 - d)}><FlyBubble s={q.s} c={q.c} fs={q.fs} k={q.k} gold={q.gold} /></g>); });
      const ang = (Math.atan2(b.dir[1], b.dir[0]) * 180) / Math.PI;
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.5 + i / 3) % 1, r = (60 + 90 * ph) * Math.max(0.5, b.k) + capsHalf(b) * b.k;
        const a0 = ((ang + 180 - 40) * Math.PI) / 180, a1 = ((ang + 180 + 40) * Math.PI) / 180;
        out.push(<path key={`ar${i}`} d={`M${b.c[0] + r * Math.cos(a0)} ${b.c[1] + r * Math.sin(a0)} A${r} ${r} 0 0 1 ${b.c[0] + r * Math.cos(a1)} ${b.c[1] + r * Math.sin(a1)}`} stroke={b.gold ? GOLD : "#ffffff"} strokeWidth={8 * (1 - ph) + 2} fill="none" strokeLinecap="round" opacity={0.85 * (1 - ph)} />);
      }
    }
    const sqT = b.sq > 0.01 ? `translate(${b.c[0].toFixed(1)} ${b.c[1].toFixed(1)}) rotate(${b.sqAng.toFixed(1)}) scale(${(1 - 0.42 * b.sq).toFixed(3)} ${(1 + 0.3 * b.sq).toFixed(3)}) rotate(${(-b.sqAng).toFixed(1)}) translate(${(-b.c[0]).toFixed(1)} ${(-b.c[1]).toFixed(1)})` : undefined;
    out.push(<g key="b" transform={sqT}><FlyBubble s={b.s} c={b.c} fs={b.fs} k={b.k} op={b.op} tail={b.tail} gold={b.gold} ring={b.ring} /></g>);
  }
  // the gold bubble bursts into sparks once he is across
  const pk = t - ECHO.g.pop;
  if (pk >= 0 && pk < 16) {
    const c = holdAt(t, POS, 118, 1, 300);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + hash(i) * 0.3, r = 120 + 260 * ease.out(pk / 16) * (0.7 + 0.5 * hash(i * 3.1));
      out.push(<circle key={`sp${i}`} cx={c[0] + Math.cos(a) * r} cy={c[1] + Math.sin(a) * r * 0.6 + pk * pk * 0.4} r={7 * (1 - pk / 16) + 2} fill={GOLD} opacity={1 - pk / 16} />);
    }
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- the canyon behind (sky / far mesas / mid walls)
const STARS = Array.from({ length: 90 }, (_, i) => ({ x: -200 + hash(i * 1.7) * 1480, y: -120 + hash(i * 2.9) ** 1.4 * 900, r: 0.8 + 2 * hash(i * 4.1) ** 4, a: 0.3 + 0.6 * hash(i * 6.6) }));
/** a row of flat-topped mesas (buttes with notches), y0 = the plateau line, x0..x1 */
const mesaPath = (seed: number, y0: number, rise: number, x0 = -500, x1 = 1600) => {
  const pts: V[] = [[x0, 2200], [x0, y0]];
  let x = x0, i = 0;
  while (x < x1) {
    const w = 90 + 190 * hash(seed + i * 1.3), tall = hash(seed + i * 5.1) > 0.35 ? 1 : 0.25, h = y0 - rise * (0.35 + 0.65 * hash(seed + i * 2.7)) * tall;
    pts.push([x + 8, h + 10], [x + 18, h + 1], [x + w * 0.5, h + 4 * hash(seed + i)], [x + w - 16, h + 2], [x + w - 6, h + 12]);
    x += w;
    const gw = 26 + 70 * hash(seed + i * 7.7), gy = y0 + 20 + 40 * hash(seed + i * 3.3);
    pts.push([x + gw * 0.35, gy], [x + gw * 0.65, gy + 6]);
    x += gw; i++;
  }
  pts.push([x1, y0], [x1, 2200]);
  return "M" + pts.map((p) => `${p[0].toFixed(0)} ${p[1].toFixed(0)}`).join("L") + "Z";
};
/** the far butte right of centre: the third echo hits it */
const BUTTE = "M770 1300 L776 900 L792 872 L810 866 L870 862 L906 868 L922 880 L930 940 L942 1000 L960 1300Z";
const FAR3 = mesaPath(3.3, 1010, 120), FAR2 = mesaPath(8.1, 1085, 90), FAR1 = mesaPath(13.7, 1170, 80);
/** the canyon's walls left and right (mid distance): a jagged rim, the inner face going down into the mist */
const LEFT_W: V[] = [[-560, 2300], [-560, 180], [-240, 230], [-180, 300], [-110, 296], [-50, 372], [6, 400], [60, 470], [86, 462], [124, 560], [158, 640], [176, 720], [160, 830], [206, 970], [190, 1110], [232, 1270], [214, 1430], [262, 1650], [242, 2300]];
const RIGHT_W: V[] = [[1640, 2300], [1640, 150], [1300, 200], [1230, 280], [1170, 270], [1110, 350], [1050, 400], [1020, 392], [976, 480], [940, 560], [906, 650], [886, 760], [906, 880], [866, 1030], [900, 1200], [844, 1400], [868, 1650], [822, 2300]];
const pathOf = (p: V[]) => "M" + p.map((q) => `${q[0]} ${q[1]}`).join("L") + "Z";
const LW_D = pathOf(LEFT_W), RW_D = pathOf(RIGHT_W);
const STRATA = Array.from({ length: 34 }, (_, i) => ({ y: 560 + i * 48 + hash(i) * 18, tilt: (hash(i * 3.3) - 0.5) * 36, light: hash(i * 7.1) }));
const MidWall: React.FC<{ id: string; d: string; side: -1 | 1; fill: string; gold: number; rim: V[] }> = ({ id, d, side, fill, gold, rim }) => (
  <g>
    <defs><clipPath id={id}><path d={d} /></clipPath></defs>
    <path d={d} fill={fill} />
    <g clipPath={`url(#${id})`}>
      <path d={d} fill="url(#yc3-walllit)" />
      {STRATA.map((s, i) => (
        <g key={i}>
          <path d={`M-600 ${s.y} L1700 ${s.y + s.tilt * side}`} stroke="#07080b" strokeWidth={3 + 5 * s.light} opacity={0.55} strokeDasharray={`${(80 + 300 * s.light).toFixed(0)} ${(20 + 60 * hash(i * 9.1)).toFixed(0)} ${(50 + 140 * hash(i * 2.6)).toFixed(0)} 30`} strokeDashoffset={(500 * hash(i * 4.2)).toFixed(0)} />
          <path d={`M-600 ${s.y - 5} L1700 ${s.y + s.tilt * side - 5}`} stroke="#aab6c8" strokeWidth={2} opacity={0.06 + 0.12 * s.light} strokeDasharray={`${(80 + 300 * s.light).toFixed(0)} ${(20 + 60 * hash(i * 9.1)).toFixed(0)} ${(50 + 140 * hash(i * 2.6)).toFixed(0)} 30`} strokeDashoffset={(500 * hash(i * 4.2)).toFixed(0)} />
        </g>
      ))}
      {Array.from({ length: 22 }, (_, i) => { const x = (side < 0 ? -400 : 860) + hash(i * 5.5 + side) * 560, y = 560 + hash(i * 2.2 + side) * 1200; return <path key={`v${i}`} d={`M${x} ${y} l${(hash(i) - 0.5) * 30} 60 l${(hash(i * 2) - 0.5) * 30} 70 l${(hash(i * 4) - 0.5) * 20} 60`} stroke="#06070a" strokeWidth={3} fill="none" opacity={0.6} />; })}
      {gold > 0.01 && <path d={d} fill={GOLD} opacity={0.045 * gold} />}
      <path d={d} fill="url(#yc3-wallshade)" />
    </g>
    <path d={"M" + rim.map((q) => `${q[0]} ${q[1]}`).join("L")} stroke={gold > 0.01 ? mix("#b9c4d6", GOLD, 0.6 * gold) : "#b9c4d6"} strokeWidth={4} fill="none" opacity={0.55 + 0.3 * gold} strokeLinejoin="round" />
  </g>
);
/** the gold echo cracks the canyon walls: jagged fissures race out from where it hit */
const CRACKS = Array.from({ length: 10 }, (_, i) => {
  const left = i % 2 === 0, o = left ? WALL.L.p : WALL.R.p, x0 = o[0] + (hash(i * 2.1) - 0.5) * 120, y0 = o[1] + (hash(i * 3.9) - 0.5) * 260;
  const pts: V[] = [[x0, y0]];
  for (let k = 0; k < 9; k++) { const p = pts[pts.length - 1], up = hash(i * 17 + k) > 0.5 ? -1 : 1; pts.push([p[0] + (left ? -1 : 1) * (8 + 30 * hash(i * 11 + k)) + (hash(i * 5 + k) - 0.5) * 40, p[1] + up * (30 + 60 * hash(i * 13 + k))]); }
  return { pts, t0: ECHO.crack + i * 1.4 };
});
const Cracks: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {CRACKS.map((c, i) => {
      const k = t - c.t0; if (k < 0) return null;
      const n = Math.min(c.pts.length, 2 + Math.floor(k * 1.3)), d = "M" + c.pts.slice(0, n).map((p) => `${p[0].toFixed(0)} ${p[1].toFixed(0)}`).join("L");
      return (
        <g key={i}>
          <path d={d} stroke="#050608" strokeWidth={9} fill="none" strokeLinejoin="round" />
          <path d={d} stroke={GOLD} strokeWidth={4.5} fill="none" strokeLinejoin="round" opacity={0.4 + 0.6 * Math.exp(-k / 18)} />
          <path d={d} stroke={GOLD} strokeWidth={16} fill="none" strokeLinejoin="round" opacity={0.3 * Math.exp(-k / 14)} filter="url(#yc-b6)" />
        </g>
      );
    })}
  </g>
);
/** rocks breaking off the canyon walls after the gold echo */
const FALLS = Array.from({ length: 24 }, (_, i) => ({ x: i % 2 ? -60 + hash(i) * 220 : 920 + hash(i) * 200, y: 620 + hash(i * 3.3) * 600, t0: ECHO.rocks + hash(i * 5.1) * 18, r: 16 + 40 * hash(i * 7.7) ** 2 }));
const Falls: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {FALLS.map((f, i) => {
      const k = t - f.t0; if (k < 0 || k > 40) return null;
      const x = f.x + (f.x < 540 ? 1 : -1) * k * 2.5, y = f.y + 0.5 * 1.6 * k * k, r = f.r;
      return (
        <g key={i}>
          <circle cx={f.x} cy={f.y} r={r * 0.8 + k * 1.6} fill="#9ba3ae" opacity={0.25 * Math.max(0, 1 - k / 14)} />
          <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(k * 9 * (hash(i) - 0.5)).toFixed(0)})`}>
            <path d={`M${-r} 0 L${-r * 0.3} ${-r * 0.9} L${r} ${-r * 0.4} L${r * 0.7} ${r * 0.8} L${-r * 0.5} ${r * 0.7}Z`} fill="#30343c" stroke="#07080b" strokeWidth={2} />
            <path d={`M${-r * 0.3} ${-r * 0.9} L${r} ${-r * 0.4}`} stroke="#b8c2d2" strokeWidth={2.5} opacity={0.7} />
          </g>
        </g>
      );
    })}
  </g>
);
/** an echo SMASHING into the rock: flash, a burst of dust, a crack that stays, rings running out over the face, grit */
const Impact: React.FC<{ at: V; f: number; t: number; gold: boolean; size: number }> = ({ at, f, t, gold, size }) => {
  const k = t - f;
  if (k < 0) return null;
  const col = gold ? GOLD : "#ffffff", grow = clamp(k / 3);
  // a hairline fracture in the stone: three jagged runs (mostly up / down the face), not a star
  const crack = [-1.75, 1.45, 0.35].map((a0, q) => {
    let p: V = at, a = a0 + (hash(q * 5 + f) - 0.5) * 0.5, d = `M${at[0].toFixed(0)} ${at[1].toFixed(0)}`;
    const n = Math.max(1, Math.round(5 * grow));
    for (let s = 0; s < n; s++) {
      a += (hash(q * 13 + s * 3.7 + f) - 0.5) * 1.1;
      const L = (12 + 14 * hash(q * 7 + s + f)) * size * (q === 2 ? 0.6 : 1);
      p = [p[0] + Math.cos(a) * L, p[1] + Math.sin(a) * L];
      d += ` L${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    }
    return d;
  }).join(" ");
  return (
    <g>
      <path d={crack} stroke="#030405" strokeWidth={3.2 * size} fill="none" strokeLinejoin="round" strokeLinecap="round" opacity={0.85} />
      <path d={crack} stroke={gold ? GOLD : "#c8d2e2"} strokeWidth={1.2 * size} fill="none" opacity={0.2 + 0.6 * Math.exp(-k / 10)} transform="translate(1.5 -1.5)" />
      {k < 34 && (
        <g>
          <circle cx={at[0]} cy={at[1]} r={(70 + 34 * k) * size} fill={col} opacity={0.85 * Math.exp(-k / 4)} filter="url(#yc-b16)" />
          {Array.from({ length: 9 }, (_, q) => { const a = (q / 9) * Math.PI * 2 + hash(q * 1.7 + f), d = (20 + 70 * ease.out(k / 24)) * size * (0.7 + 0.6 * hash(q + f)); return <circle key={`d${q}`} cx={at[0] + Math.cos(a) * d} cy={at[1] + Math.sin(a) * d * 0.7 + k * 0.8} r={(16 + 30 * ease.out(k / 20)) * size} fill={gold ? "#d6c79e" : "#8f97a3"} opacity={(gold ? 0.3 : 0.55) * Math.max(0, 1 - k / (gold ? 20 : 34))} filter="url(#yc-b6)" />; })}
          {[0, 5, 10].map((d, i) => { const e = (k - d) / 16; if (e < 0 || e > 1) return null; return <ellipse key={i} cx={at[0]} cy={at[1]} rx={(30 + 200 * ease.out(e)) * size} ry={(20 + 130 * ease.out(e)) * size} fill="none" stroke={col} strokeWidth={(12 - 8 * e) * size} opacity={0.9 * (1 - e)} />; })}
          {Array.from({ length: 9 }, (_, q) => { const a = hash(q * 3.1 + f) * Math.PI * 2, v = (3 + 4 * hash(q + f)) * size; return <rect key={`g${q}`} x={at[0] + Math.cos(a) * v * k} y={at[1] + Math.sin(a) * v * k + 0.25 * k * k} width={7} height={6} fill="#8b929c" opacity={1 - k / 34} />; })}
        </g>
      )}
    </g>
  );
};
const HITS: { w: Wall; f: number; gold: boolean; size: number }[] = [
  { w: WALL.R, f: b1.hit, gold: false, size: 1 }, { w: WALL.L, f: b2.hit, gold: false, size: 0.9 },
  { w: WALL.R, f: ECHO.g.hit, gold: true, size: 1.2 },
];

// ---------------------------------------------------------------- the chasm (foreground): two rock ledges, the deep gorge between
/** the depth haze colour the gorge fades into */
const HAZE = "#717d8e";
const SHELF_Y = [180, 420, 690, 990, 1280];
type Shelf = { xa: number; j: number; y: number; th: number };
/** a face going down from a lip (dx toward the gap, y): it steps down in shelves (each juts out, its top seen from above as a
 *  sliver that gets thicker the deeper it is), then scree out to the river bank at FLOOR, then across to the middle */
const prof = (seed: number): { pts: V[]; shelves: Shelf[]; face: number } => {
  const pts: V[] = [[10, 12], [12, 22]], shelves: Shelf[] = [];
  let x = 12, y = 22;
  SHELF_Y.forEach((Y0, i) => {
    const Y = Y0 + (hash(seed * 3 + i * 4.1) - 0.5) * 90, th = 8 + Y * 0.026, j = 26 + 74 * hash(seed + i * 3.1) ** 1.5, yb = Y - th, n = Math.max(2, Math.round((yb - y) / 60));
    for (let k = 1; k <= n; k++) { const u = k / n; pts.push([x - u * (8 + 14 * hash(seed + i * 5.3)) + (k < n ? (hash(seed + i * 7 + k * 1.9) - 0.5) * 18 : 0), y + (yb - y) * u]); }
    const xa = pts[pts.length - 1][0];
    pts.push([xa + j, Y - th * 0.5], [xa + j + 3, Y]);
    shelves.push({ xa, j, y: Y, th });
    x = xa + j + 3; y = Y;
  });
  pts.push([x - 6, y + 90], [x + 6, y + 170], [x - 2, y + 236]);
  const face = pts.length, bank = GAP / 2 - 66;
  pts.push([lerp(x, bank, 0.5), FLOOR - 58], [bank - 12, FLOOR - 10], [bank, FLOOR], [GAP / 2 + 4, FLOOR + 8], [GAP / 2 + 4, 2700]);
  return { pts, shelves, face };
};
const PL = prof(1.7), PR = prof(9.3);
const wx = (side: -1 | 1, dx: number) => (side < 0 ? dx : GAP - dx);
const ledgeD = (side: -1 | 1) => {
  // side -1: the left ledge (lip at x = 0, rock to the left); +1: the right ledge (lip at GAP, rock to the right)
  const P = side < 0 ? PL : PR, far = side < 0 ? -3200 : GAP + 3600;
  const pts: V[] = [[far, 12], [wx(side, -10), 12], ...P.pts.map(([x, y]): V => [wx(side, x), y]), [far, 2700]];
  return "M" + pts.map((p) => `${p[0].toFixed(0)} ${p[1].toFixed(0)}`).join("L") + "Z";
};
/** the top surface seen from above (the high camera): an uneven back edge, lit; the front edge at y = 12 */
const topD = (side: -1 | 1) => {
  const lip = side < 0 ? 0 : GAP, s = -side, far = side < 0 ? -3200 : GAP + 3600;
  const back: V[] = [];
  for (let x = 8, i = 0; x < 3200; i++) { back.push([lip - s * x, -30 - 9 * hash(i * 3.3 + side) + (hash(i * 1.1 + side) > 0.8 ? 6 : 0)]); x += 30 + 70 * hash(i * 7.9 + side); }
  const pts: V[] = [[far, 12], [far, -34], ...back.reverse(), [lip + s * -8, -28], [lip + s * 3, -10], [lip + s * 8, 2], [lip + s * 10, 12]];
  return "M" + pts.map((p) => `${p[0].toFixed(0)} ${p[1].toFixed(1)}`).join("L") + "Z";
};
const L_D = ledgeD(-1), R_D = ledgeD(1), LT_D = topD(-1), RT_D = topD(1);
const LSTRATA = Array.from({ length: 30 }, (_, i) => ({ y: 40 + i * 54 + hash(i * 4.4) * 20, tilt: (hash(i * 2.2) - 0.5) * 30, w: 3 + 6 * hash(i * 6.1), dash: `${(90 + 260 * hash(i * 1.3)).toFixed(0)} ${(18 + 50 * hash(i * 2.9)).toFixed(0)} ${(40 + 160 * hash(i * 4.7)).toFixed(0)} ${(10 + 40 * hash(i * 5.3)).toFixed(0)}`, off: 400 * hash(i * 8.8) }));
/** vertical joints between the beds: the rock breaks into blocks */
const JOINTS = Array.from({ length: 26 }, (_, i) => ({ dx: 20 + hash(i * 3.9) * 1100, bed: Math.floor(hash(i * 1.7) * 14) }));
/** stones and rubble lying on the tops (angular, clustered, a few bigger ones); the far lip is kept clear for the landing */
const RUBBLE: { x: number; r: number }[] = [-22, -34, -150, -162, -176, -330, -610, -640, GAP + 150, GAP + 166, GAP + 330, GAP + 352, GAP + 560].map((x, i) => ({ x, r: 4 + 14 * hash(i * 3.7) ** 2 }));
const stoneD = (x: number, r: number, seed: number) => {
  const n = 6, pts: V[] = [];
  for (let k = 0; k < n; k++) { const a = Math.PI + (k / (n - 1)) * Math.PI, rr = r * (0.7 + 0.5 * hash(seed * 7 + k)); pts.push([x + Math.cos(a) * rr * 1.3, Math.sin(a) * rr * 0.9 + 2]); }
  return "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") + "Z";
};
const Ledge: React.FC<{ side: -1 | 1; gold: number }> = ({ side, gold }) => {
  const id = side < 0 ? "yc3-ll" : "yc3-lr", d = side < 0 ? L_D : R_D, lip = side < 0 ? 0 : GAP, s = -side, P = side < 0 ? PL : PR;
  const facePts = P.pts.slice(0, P.face);
  const profD = "M" + facePts.map(([x, y]) => `${wx(side, x).toFixed(0)} ${y}`).join("L");
  // the face along the lip turns away from the moon: a darker band following the profile
  const band = "M" + [...facePts.map(([x, y]) => `${wx(side, x).toFixed(0)} ${y}`), ...facePts.slice().reverse().map(([x, y]) => `${wx(side, x - 90).toFixed(0)} ${y}`)].join("L") + "Z";
  return (
    <g>
      <defs><clipPath id={id}><path d={d} /></clipPath></defs>
      <path d={d} fill="url(#yc3-face)" />
      <g clipPath={`url(#${id})`}>
        {LSTRATA.map((q, i) => (
          <g key={i} opacity={1 - 0.6 * clamp(q.y / FLOOR)}>
            <path d={`M${lip - 3000} ${q.y + q.tilt * side} L${lip + 3000} ${q.y - q.tilt * side}`} stroke="#07080b" strokeWidth={q.w} opacity={0.65} strokeDasharray={q.dash} strokeDashoffset={q.off} />
            <path d={`M${lip - 3000} ${q.y + q.tilt * side - q.w / 2 - 2} L${lip + 3000} ${q.y - q.tilt * side - q.w / 2 - 2}`} stroke="#b4bfd0" strokeWidth={2} opacity={0.12} strokeDasharray={q.dash} strokeDashoffset={q.off} />
          </g>
        ))}
        {JOINTS.map((j, i) => { const x = lip - s * j.dx, q = LSTRATA[j.bed], q2 = LSTRATA[j.bed + 1]; return <path key={`j${i}`} d={`M${x.toFixed(0)} ${q.y + 3} L${(x + (hash(i) - 0.5) * 14).toFixed(0)} ${q2.y - 3}`} stroke="#07080b" strokeWidth={3} opacity={0.6 - 0.35 * clamp(q.y / FLOOR)} />; })}
        {Array.from({ length: 24 }, (_, i) => { const x = lip + s * (-30 - hash(i * 7.3 + side) * 900), y = 30 + hash(i * 1.9 + side) * 1400; return <path key={`f${i}`} d={`M${x} ${y} l${(hash(i) - 0.5) * 26} 50 l${(hash(i * 2) - 0.5) * 26} 64 l${(hash(i * 3) - 0.5) * 20} 50`} stroke="#050608" strokeWidth={4} fill="none" opacity={0.7 - 0.4 * clamp(y / FLOOR)} />; })}
        <path d={band} fill="#000" opacity={0.26} />
        {/* the shelves: each top lit from above (thicker + hazier with depth), a shadow tucked under its lip */}
        {P.shelves.map((h, i) => {
          const k = h.y / FLOOR, a = wx(side, h.xa), b = wx(side, h.xa + h.j), c = wx(side, h.xa + h.j + 3), back = wx(side, h.xa - 60);
          return (
            <g key={`sh${i}`}>
              <path d={`M${a.toFixed(0)} ${(h.y - h.th).toFixed(1)} L${b.toFixed(0)} ${(h.y - h.th * 0.5).toFixed(1)} L${c.toFixed(0)} ${h.y} L${back.toFixed(0)} ${h.y + 4} L${back.toFixed(0)} ${(h.y - h.th).toFixed(1)}Z`} fill={mix("#98a3b5", HAZE, 0.75 * k)} opacity={0.95} />
              <path d={`M${a.toFixed(0)} ${(h.y - h.th).toFixed(1)} L${b.toFixed(0)} ${(h.y - h.th * 0.5).toFixed(1)}`} stroke={mix("#dfe6f2", HAZE, 0.7 * k)} strokeWidth={3} opacity={0.7} />
              <path d={`M${c.toFixed(0)} ${h.y + 2} L${wx(side, h.xa + h.j - 10).toFixed(0)} ${h.y + 34} L${wx(side, h.xa - 40).toFixed(0)} ${h.y + 46} L${wx(side, h.xa - 40).toFixed(0)} ${h.y + 4}Z`} fill="#05060a" opacity={0.5 * (1 - 0.5 * k)} />
            </g>
          );
        })}
        {/* the scree slope at the bottom: lit from above, small stones */}
        {(() => { const q = P.pts.slice(P.face - 1, P.face + 3); return <path d={"M" + [...q, ...q.slice().reverse().map(([x, y]): V => [x - 26, y + 22])].map(([x, y]) => `${wx(side, x).toFixed(0)} ${y}`).join("L") + "Z"} fill={mix("#8792a4", HAZE, 0.7)} opacity={0.5} />; })()}
        {gold > 0.01 && <path d={d} fill={GOLD} opacity={0.08 * gold} />}
      </g>
      <path d={profD} stroke="#8995a8" strokeWidth={3} fill="none" strokeLinejoin="round" opacity={0.45} transform={`translate(${-s * 6} 0)`} />
      <path d={profD} stroke="#040506" strokeWidth={6} fill="none" strokeLinejoin="round" />
      {/* the top: lit from above, a bright front edge, a chipped lip */}
      <path d={side < 0 ? LT_D : RT_D} fill="url(#yc3-top)" />
      <path d={`M${lip + s * -3000} 12 L${lip + s * 10} 12`} stroke="#d4dceb" strokeWidth={4} opacity={0.75} />
      <path d={`M${lip + s * -8} -28 L${lip + s * 6} -4 L${lip + s * 10} 12 L${lip + s * 12} 22`} stroke="#d4dceb" strokeWidth={3} fill="none" opacity={0.6} strokeLinejoin="round" />
      {RUBBLE.filter((r) => (side < 0 ? r.x < GAP / 2 : r.x > GAP / 2)).map((r, i) => (
        <g key={`r${i}`}>
          <path d={stoneD(r.x, r.r, i + side * 5)} fill="#454c58" stroke="#0a0b0e" strokeWidth={2} strokeLinejoin="round" />
          <path d={`M${(r.x - r.r).toFixed(1)} ${(-r.r * 0.6).toFixed(1)} L${r.x.toFixed(1)} ${(-r.r * 0.85).toFixed(1)} L${(r.x + r.r * 0.8).toFixed(1)} ${(-r.r * 0.5).toFixed(1)}`} stroke="#c5cfdf" strokeWidth={2} fill="none" opacity={0.55} />
        </g>
      ))}
    </g>
  );
};
/** the gorge's back wall (far down the slot, seen between the ledges): strata + small ledges, fading into the haze with depth;
 *  the river winds away up it (narrowing = receding) */
const BSTRATA = Array.from({ length: 26 }, (_, i) => ({ y: 70 + i * 62 + hash(i * 3.7) * 22, tilt: (hash(i * 5.1) - 0.5) * 40, dash: `${(60 + 220 * hash(i * 1.9)).toFixed(0)} ${(20 + 60 * hash(i * 2.3)).toFixed(0)}`, off: 300 * hash(i * 6.2) }));
const RIVER_D = (() => {
  const L: V[] = [], R: V[] = [];
  for (let k = 0; k <= 14; k++) { const v = k / 14, y = FLOOR + 4 - 70 * v ** 0.8, cx = GAP / 2 + 120 * v - 40 * Math.sin(v * 3.1), w = 120 * (1 - v) ** 1.2 + 4; L.push([cx - w / 2, y]); R.push([cx + w / 2, y]); }
  return "M" + [...L, ...R.reverse()].map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") + "Z";
})();
const BackWall: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={-700} y={-60} width={GAP + 1400} height={2800} fill="url(#yc3-back)" />
    {BSTRATA.map((q, i) => { const k = clamp(q.y / FLOOR); return <path key={i} d={`M-700 ${q.y} L${GAP + 700} ${q.y + q.tilt}`} stroke="#0a0c11" strokeWidth={5 - 3 * k} opacity={0.4 * (1 - 0.7 * k)} strokeDasharray={q.dash} strokeDashoffset={q.off} />; })}
    {/* the river far below, winding away; a thin glint moving on it */}
    <path d={RIVER_D} fill="#c6d2e3" opacity={0.35} filter="url(#yc-b6)" />
    <path d={RIVER_D} fill="#a9b8cd" opacity={0.75} />
    <path d={RIVER_D} fill="none" stroke="#dfe8f5" strokeWidth={2} opacity={0.25} />
    {Array.from({ length: 4 }, (_, i) => { const v = ((t * 0.012 + i / 4) % 1), y = FLOOR - 70 * v ** 0.8, x = GAP / 2 + 120 * v - 40 * Math.sin(v * 3.1); return <path key={`g${i}`} d={`M${(x - 10 * (1 - v)).toFixed(1)} ${y.toFixed(1)} l${(20 * (1 - v)).toFixed(1)} 0`} stroke="#f2f6fc" strokeWidth={3} opacity={0.5 * (1 - v)} strokeLinecap="round" />; })}
  </g>
);
/** the river where it passes the foot of the scree (in front of the banks), tiny boulders on its banks */
const RIVERBED = Array.from({ length: 16 }, (_, i) => ({ x: GAP / 2 + (i % 2 ? 1 : -1) * (60 + 70 * hash(i * 3.1)), y: FLOOR - 8 + 18 * hash(i * 5.5), r: 3 + 6 * hash(i * 7.3) ** 2 }));
const Riverbed: React.FC = () => (
  <g>
    <path d={`M${GAP / 2 - 78} ${FLOOR - 2} Q${GAP / 2 - 20} ${FLOOR - 9} ${GAP / 2 + 30} ${FLOOR - 3} T${GAP / 2 + 82} ${FLOOR + 1} L${GAP / 2 + 82} ${FLOOR + 16} Q${GAP / 2} ${FLOOR + 9} ${GAP / 2 - 78} ${FLOOR + 15}Z`} fill="#b4c3d8" opacity={0.9} />
    <path d={`M${GAP / 2 - 50} ${FLOOR + 3} l36 -2 M${GAP / 2 + 18} ${FLOOR + 5} l28 0`} stroke="#eef3fa" strokeWidth={2.5} opacity={0.6} strokeLinecap="round" />
    {RIVERBED.map((b, i) => <ellipse key={i} cx={b.x} cy={b.y} rx={b.r * 1.4} ry={b.r} fill="#3b4250" stroke="#1a1d24" strokeWidth={1.5} />)}
  </g>
);
/** pebbles kicked over a lip (skid, takeoff, the heel at the landing): they fall the long way down. Real fall D = g k^2 / 2
 *  is drawn with a forced perspective (deeper = farther = smaller, slower on screen): ~2 s until they vanish into the haze */
const PEBBLES = [
  ...Array.from({ length: 8 }, (_, i) => ({ t0: ECHO.skid + 1 + i * 1.5, x: R1_END + 70 + 16 * hash(i), vx: 3 + 5 * hash(i * 2.3), vy: -4 - 4 * hash(i * 3.1), r: 9 + 10 * hash(i * 5.7) })),
  ...Array.from({ length: 3 }, (_, i) => ({ t0: FLY.t0 + i * 1.5, x: -6 - 10 * hash(i * 9.9), vx: 1.5 + 2 * hash(i * 4.4), vy: -2, r: 5 + 5 * hash(i * 6.6) })),
  ...Array.from({ length: 4 }, (_, i) => ({ t0: ECHO.land + 1 + i * 1.3, x: GAP - 4 - 8 * hash(i * 2.9), vx: -(1.5 + 3 * hash(i * 3.6)), vy: -3, r: 6 + 6 * hash(i * 8.1) })),
];
const Pebbles: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {PEBBLES.map((p, i) => {
      const k = t - p.t0;
      if (k < 0 || k > 90) return null;
      const D = 1.15 * k * k, sc = 1 / (1 + D / 1600);
      const y = p.vy * k * Math.exp(-k / 6) + 1750 * (1 - Math.exp(-D / 2600));
      const x0 = p.x + p.vx * 18 * (1 - Math.exp(-k / 14)), x = lerp(x0, GAP / 2, 0.35 * (1 - sc));
      const op = 1 - clamp((y - 1050) / 500);
      if (op <= 0.02) return null;
      return (
        <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sc.toFixed(3)}) rotate(${(k * 17 * (hash(i) - 0.5)).toFixed(0)})`} opacity={op}>
          <path d={`M${-p.r} 0 L${-p.r * 0.2} ${-p.r * 0.9} L${p.r} ${-p.r * 0.3} L${p.r * 0.6} ${p.r * 0.8} L${-p.r * 0.6} ${p.r * 0.7}Z`} fill="#6a7280" stroke="#0a0b0e" strokeWidth={2.5} />
          <path d={`M${-p.r * 0.2} ${-p.r * 0.9} L${p.r} ${-p.r * 0.3}`} stroke="#d0d8e6" strokeWidth={2} />
        </g>
      );
    })}
  </g>
);
/** dust puffs on the ledge: the skid (at his braced foot), the takeoff, the landing (some of it spilling over the far lip) */
const PUFFS = [
  ...Array.from({ length: 6 }, (_, i) => ({ t0: ECHO.skid + i, x: R1_END - 40 + i * 20, dir: 1, big: 1 })),
  ...Array.from({ length: 3 }, (_, i) => ({ t0: FLY.t0 - 1 + i, x: -20 + i * 6, dir: -1, big: 0.7 })),
  ...Array.from({ length: 8 }, (_, i) => ({ t0: FLY.t1 + i * 0.6, x: FLY.x1 + 40 + (i - 3.5) * 22, dir: i < 4 ? -1 : 1, big: 1.3 })),
];
const Puffs: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {PUFFS.map((p, i) => {
      const k = t - p.t0;
      if (k < 0 || k > 26) return null;
      const e = ease.out(k / 26);
      return <ellipse key={i} cx={p.x + p.dir * 70 * e * p.big} cy={-8 - 30 * e * p.big} rx={(14 + 40 * e) * p.big} ry={(10 + 26 * e) * p.big} fill="#9aa3b0" opacity={0.5 * (1 - k / 26)} filter="url(#yc-b6)" />;
    })}
  </g>
);
/** mist banks drifting at depth inside the gorge (thicker the deeper) */
const MIST = [{ y: 330, a: 0.1 }, { y: 640, a: 0.14 }, { y: 960, a: 0.2 }, { y: 1240, a: 0.26 }, { y: 1500, a: 0.2 }];

// ---------------------------------------------------------------- scene
export const Scene3: React.FC<{ t: number }> = ({ t }) => {
  const { c, z } = cam3(t);
  const you = you3(t);
  const gold = sm(ECHO.g.hit, ECHO.g.hit + 6, t);
  const onGround = you.y > -2 && (you.x < 80 || you.x > GAP - 80);
  const flame = 0.32 * sm(ECHO.g.back - 2, ECHO.g.back + 4, t) * (1 - 0.4 * sm(520, 536, t));
  const par = (c[0] - GAP / 2) * 0.12; // the back wall is farther: it slides a little with the camera
  return (
    <g>
      <defs>
        <linearGradient id="yc3-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0a0e18" /><stop offset="0.45" stopColor="#1c2436" /><stop offset="0.8" stopColor="#3c4658" /><stop offset="1" stopColor="#6a7384" /></linearGradient>
        <linearGradient id="yc3-wallshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0} /><stop offset="0.55" stopColor="#000" stopOpacity={0.12} /><stop offset="1" stopColor="#000" stopOpacity={0.6} /></linearGradient>
        <linearGradient id="yc3-walllit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8d99ad" stopOpacity={0.28} /><stop offset="0.35" stopColor="#8d99ad" stopOpacity={0.08} /><stop offset="1" stopColor="#8d99ad" stopOpacity={0} /></linearGradient>
        <linearGradient id="yc3-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7c8899" stopOpacity={0} /><stop offset="0.4" stopColor="#7c8899" stopOpacity={0.55} /><stop offset="1" stopColor="#5b6575" stopOpacity={0.95} /></linearGradient>
        <linearGradient id="yc3-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8892a3" stopOpacity={0} /><stop offset="1" stopColor="#8892a3" stopOpacity={0.5} /></linearGradient>
        <radialGradient id="yc3-moon"><stop offset="0" stopColor="#e9eef8" stopOpacity={0.55} /><stop offset="0.4" stopColor="#b8c4d8" stopOpacity={0.14} /><stop offset="1" stopColor="#000" stopOpacity={0} /></radialGradient>
        <linearGradient id="yc3-face" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={FLOOR}><stop offset="0" stopColor="#4d5563" /><stop offset="0.16" stopColor="#363c47" /><stop offset="0.55" stopColor="#30363f" /><stop offset="1" stopColor="#414a59" /></linearGradient>
        <linearGradient id="yc3-top" gradientUnits="userSpaceOnUse" x1="0" y1="-36" x2="0" y2="12"><stop offset="0" stopColor="#5d6676" /><stop offset="1" stopColor="#9ba6b8" /></linearGradient>
        <linearGradient id="yc3-back" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={FLOOR + 200}><stop offset="0" stopColor="#0b0e13" stopOpacity={0} /><stop offset="0.09" stopColor="#0b0e13" stopOpacity={1} /><stop offset="0.42" stopColor="#141920" /><stop offset="0.7" stopColor="#353e4c" /><stop offset="0.86" stopColor="#4b5667" /><stop offset="1" stopColor="#2a313b" /></linearGradient>
        <linearGradient id="yc3-deep" gradientUnits="userSpaceOnUse" x1="0" y1="140" x2="0" y2={FLOOR + 60}><stop offset="0" stopColor={HAZE} stopOpacity={0} /><stop offset="0.35" stopColor={HAZE} stopOpacity={0.24} /><stop offset="0.7" stopColor={HAZE} stopOpacity={0.48} /><stop offset="0.9" stopColor={HAZE} stopOpacity={0.56} /><stop offset="1" stopColor={HAZE} stopOpacity={0.46} /></linearGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#0d1016" />
      {/* sky */}
      <g transform={layerT(t, FS)}>
        <rect x={-600} y={-700} width={2300} height={1900} fill="url(#yc3-sky)" />
        {STARS.map((s, i) => <circle key={`s${i}`} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.a * (0.75 + 0.25 * Math.sin(t * 0.2 + i))} />)}
        <circle cx={790} cy={330} r={300} fill="url(#yc3-moon)" />
        <circle cx={790} cy={330} r={46} fill="#e6ebf3" opacity={0.92} />
        <circle cx={776} cy={318} r={9} fill="#c9d0dc" opacity={0.6} /><circle cx={806} cy={346} r={6} fill="#c9d0dc" opacity={0.5} />
      </g>
      {/* far mesas + the butte */}
      <g transform={layerT(t, FF)}>
        <path d={FAR3} fill={gold > 0 ? mix("#5b6474", "#8c7a52", gold * 0.2) : "#5b6474"} />
        <path d={BUTTE} fill="#56606f" />
        <path d="M776 900 L792 872 L810 866 L870 862 L906 868 L922 880" stroke="#a9b4c6" strokeWidth={3} fill="none" opacity={0.5} />
        {[930, 975, 1020].map((y, i) => <path key={i} d={`M${774 + i * 2} ${y} L${932 + i * 4} ${y + 4}`} stroke="#3f4754" strokeWidth={3} opacity={0.7} />)}
        <Impact at={WALL.F.p} f={b3.hit} t={t} gold={false} size={0.7} />
        <rect x={-600} y={900} width={2300} height={260} fill="url(#yc3-haze)" />
        <path d={FAR2} fill="#424a58" />
        <rect x={-600} y={1000} width={2300} height={240} fill="url(#yc3-haze)" opacity={0.7} />
        <path d={FAR1} fill="#2d333e" />
        <path d="M-600 1150 L1700 1150 L1700 2600 L-600 2600Z" fill="url(#yc3-mist)" opacity={0.6} />
      </g>
      {/* the canyon walls */}
      <g transform={layerT(t, FM)}>
        <MidWall id="yc3-nl" d={LW_D} side={-1} fill="#1c2029" gold={gold} rim={LEFT_W.slice(1, 13)} />
        <MidWall id="yc3-nr" d={RW_D} side={1} fill="#191d25" gold={gold} rim={RIGHT_W.slice(1, 13)} />
        <Cracks t={t} />
        {HITS.map((h, i) => <Impact key={i} at={h.w.p} f={h.f} t={t} gold={h.gold} size={h.size} />)}
        <Falls t={t} />
        <path d="M-700 1350 L1800 1350 L1800 2700 L-700 2700Z" fill="url(#yc3-mist)" />
        {Array.from({ length: 5 }, (_, i) => <ellipse key={`w${i}`} cx={((hash(i * 2.2) * 1600 + t * (0.6 + 0.4 * hash(i))) % 1900) - 400} cy={1380 + i * 60} rx={360} ry={44} fill="#8c97a8" opacity={0.2} filter="url(#yc-b16)" />)}
      </g>
      {/* the chasm */}
      <g transform={`translate(540 960) scale(${z.toFixed(4)}) translate(${(-c[0]).toFixed(1)} ${(-c[1]).toFixed(1)})`}>
        <g transform={`translate(${par.toFixed(1)} 0)`}><BackWall t={t} /></g>
        <Ledge side={-1} gold={gold} />
        <Ledge side={1} gold={gold} />
        <Pebbles t={t} />
        <path d={`M-3200 140 L${GAP + 3600} 140 L${GAP + 3600} 2700 L-3200 2700Z`} fill="url(#yc3-deep)" />
        <Riverbed />
        {MIST.map((m, i) => <ellipse key={`cm${i}`} cx={GAP / 2 + Math.sin(t * 0.02 + i * 2) * 140} cy={m.y + Math.sin(t * 0.03 + i) * 10} rx={420 + 60 * i} ry={46 + 6 * i} fill="#9aa5b6" opacity={m.a} filter="url(#yc-b16)" />)}
        <Puffs t={t} />
        {onGround && <ellipse cx={you.x + 6} cy={2} rx={84} ry={11} fill="#000" opacity={0.42} />}
        <Fig {...you} color={YOU_C} glow={0.8 + 0.5 * gold} flame={flame} flameC={GOLD} t={t} />
      </g>
    </g>
  );
};
