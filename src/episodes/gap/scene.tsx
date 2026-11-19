// "WHO CROSSES THE GAP?" — the single continuous contest scene (1200 frames = 40 s, 30 fps, @mindframeanim format).
// Black stage, question pinned at the top, DAY header under it, 4 EQUAL stacked lanes (TALENT / MOTIVATION / EXCUSES / DISCIPLINE -
// nobody can guess the winner from the layout), each a rock cliff | abyss | rock cliff with a gold DREAM flag. Bridges are planks.
// A hidden 5th lane "YOU" sits below the frame (y 1920-2240) and is revealed by the final tilt. Sky/weather/time-lapse light: ./sky.tsx.
// Every lane has the SAME resources on its left cliff (a small plank pile + a hammer) - incl. the empty YOU lane at the end.
// Lane labels + PLANKS counters are drawn in screen space (follow the lanes vertically, never scaled by the camera pushes).
// No black cards: days are joined by on-scene TIME-LAPSES (header roll, 3 quick day/night cycles, sun/moon, light sweeps,
// DISCIPLINE's fast hammer loop with planks dropping in, others still/jittering; eased = speed ramp).
// The abyss is a real SHAFT: when the camera dips below a lane (TALENT's fall, DISCIPLINE's hang, the last-plank catch) the lanes
// below give way to rock walls going down into darkness; TALENT's shaft ends in a row of wooden stakes.
//
// All lines are white SPEECH BUBBLES with a tail to the speaker's head (TALENT's last words: a thought bubble), bold black caps,
// keyword red, one speaker at a time. MOTIVATION sleeps in his hammock on his back (hands behind head, one leg over the side),
// Z z z drifting up while he lies there. EXCUSES acts every line: arm flung at the gap + no-no head shake, a big shrug, leaning
// back with a lazy wave, pointing down at DISCIPLINE's broken bridge; arms crossed and leaning back between lines.
//
// TIMELINE (frames)
//   0-228    DAY 1. Frame 0 = conflict: MOTIVATION hammering frantically (1 -> 15 by 140), DISCIPLINE lowering ONE plank, TALENT +
//            EXCUSES doubled over laughing ("ONE PLANK? LOL" / "LOL", 0-50). Plank 1 lands 20, taps 30 + 40, nods 50-64.
//            52-94 "LET'S GOOO!" · 96-138 "ONE A DAY." · 140-186 "I'LL JUST JUMP IT." · 188-228 "THE GAP IS TOO BIG.".
//   228-252  LAPSE 1 -> DAY 30 (counter 1 -> 29, plank 2 lands 239; MOTIVATION flops into a hammock).
//   252-404  DAY 30. 252-300 "I'LL START TOMORROW." · DISCIPLINE lays plank 30 (lands 300, taps 310 + 320) · 304-352 "I DON'T HAVE
//            THE RIGHT TOOLS." · TALENT hops (every 32 f from 256) · 356-404 "STILL EASY.".
//   404-424  LAPSE 2 -> DAY 100 (30 -> 99, planks land 409, 413, 418; clouds roll in).
//   424-588  DAY 100, rain, sheet lightning 446, 500, 566. MOTIVATION nails 5 more 430-458, quits 462-474. 428-472 EXCUSES
//            (leaning back, lazy wave) "IT'S TOO LATE NOW.". DISCIPLINE lays plank 100
//            (lands 470, taps 480 + 490). TALENT run-up 470-490, LEAPS 490, camera pushes into his lane (498 ->), falls short:
//            hands hit the far wall 516, slip 516-522, FALLS: the camera follows him down his shaft 524-562 (lanes below give way to
//            rock walls), "I THOUGHT I WAS ENOUGH." 524-574 (screen-fixed), he lands on the STAKES at 560 (T_IMPACT): red ring,
//            a few red drops, red stain on the stake tips; hold, camera rises back 576-598. TALENT is gone for good:
//            his lane stays empty, label dims, red "OUT" pops 592-600.
//   588-606  LAPSE 3 -> DAY 300 (100 -> 300, 12 planks drop in).
//   608      THE DROP - STORM: big strikes 608 (drop), 627, 665, 703, 741; rolling clouds, slanted rain, splashes, mist, shadows.
//            MOTIVATION braces, creak 622-632, scrambles 632-652, his bridge SNAPS 652 (20 -> 1), he hangs from the first plank.
//            DISCIPLINE crouches at his tip, gets up 686 and backs off toward the cliff; 703 the BOLT HITS HIS BRIDGE: plank 14
//            shatters (shards + sparks, PLANKS 300 -> 299), his foot goes through, he drops and HANGS BY ONE HAND (711-748),
//            camera pushes in + dips below his lane (the drop visible), mild shake 703-719 (one of two), a small slip at 724.
//            Second hand 744-750, hauls himself up 750-768, crouches; storm eases 790-822; replacement plank lands 800 (-> 300).
//            762-804 EXCUSES (pointing up) "SEE? TOO DANGEROUS.".
//   810-834  LAPSE 4 -> DAY 365 (300 -> 364, planks land 814, 817, 820, 823; DISCIPLINE zips back to his pile; MOTIVATION climbs back up).
//   834-1008 DAY 365, calm night. DISCIPLINE carries the last plank along his bridge 842-940, kneels 940-952, lowers it 952-966;
//            966 it SLIPS and drops into the gap; he LUNGES flat on the bridge (camera pushes to 1.14 + dips) and catches it by
//            the tip at 980 (slow-mo into the catch, mild shake 980-992 - the second and last), dangles 980-990, hauls it back
//            990-1000, sets it: CLICK 1008. From 1008 the WINNER GLOWS: gold halo on him, rays + big glow behind him, gold motes off
//            his bridge, his lane brightens gold, the other lanes dim (x0.58). Gold run along the bridge 1008-1026, counter gold 365,
//            runs across 1020-1036, pulls up the DREAM flag 1040-1047, gold burst 1044.
//   1048-1084 MOTIVATION + EXCUSES: "HE WAS LUCKY.".
//   1080-1140 camera tilts down onto the hidden empty YOU lane; 1140-1200 "WHICH ONE ARE YOU?" held to the end.
//
// Sound cues (frames)
//   bed: wind 0-420 · laughter 0-50 · MOTIVATION hammer every 5 f 0-145, plank thunks every 10 (0-140) · whoop 150 · panting 180-228
//   · snoring loop while MOTIVATION sleeps 236-250 + 306-424 (soft "z" puffs every 12 f) · bubble pops (soft) on every line start:
//   0, 52, 96, 140, 188, 252, 304, 356, 428, 524, 762, 1048 · DISCIPLINE set-downs 20, 300, 470, 800 · test taps 30, 40, 310, 320, 480, 490 · hammock creak loop 236-424 · TALENT hop landings
//   278, 310, 342, 374 · frantic hammer 432-460 (every 4) + thunks 430, 437, 444, 451, 458 · TALENT run-up steps 472, 477, 482, 487 ·
//   jump whoosh 490 · wall slap 516 · finger scrape 516-522 · long falling whoosh + camera-dive whoosh 522-560 · STAKES IMPACT 560
//   (dull wooden crunch, short, no gore sounds) · low sting/silence 561-576 · camera rise whoosh 576-598 · "OUT" stamp 594 ·
//   creaks 622, 632, 642 · scramble 634, 640, 646 · SNAP 652 · planks tumble 652-680 · hand slap 660 · DISCIPLINE footsteps backing
//   off 690, 697 · BOLT ON HIS BRIDGE 703 (crack + wood explosion) · foot through / drop 706 · one-hand grab slap 711 · strain loop
//   711-748 · slip scrape 724 · second hand slap 747 · haul-up grunt-free scrape 752-766 · replacement plank taps 810 (lapse covers) ·
//   night crickets 834-1008 · footsteps on planks 842-940 (every ~8.5 f) · plank SLIP 966 · lunge thud on the planks 972 · CATCH 980
//   (hand slap + held breath / music drop-out) · haul back 990-1000 · plank set 1004 · CLICK 1008 · gold shimmer 1008-1026 ·
//   winner glow pad (rising shimmer) 1010-1080 · counter ding 1010 · running 1022, 1027, 1032 · flag pulled 1040 · gold burst 1044 ·
//   "he was lucky" mutter 1048 · tilt whoosh 1080-1140 · end sting 1140.
//   TIME-LAPSES (whoosh in, tick-roll under the DAY header, a soft whoosh per light sweep, a plank pop per landing, land thump):
//     L1 228 / roll 228-250 / sweeps 228, 236, 244 / pop 239 / land 252
//     L2 404 / roll 404-422 / sweeps 404, 411, 417 / pops 409, 413, 418 / land 424
//     L3 588 / roll 588-604 / sweeps 588, 594, 600 / pops 590, 592-602 (12, accelerating) / straight into the drop 608
//     L4 810 / roll 810-826 / sweeps 810, 818, 826 / pops 814, 817, 820, 823 / zip-back steps 827, 830, 833 / land 834
//   THUNDER & LIGHTNING: light rain 420-606, heavy + wind 608-790, fades 790-822 · distant rumbles (sheet) 446, 500, 566, 785 ·
//   BIG strikes (crack + boom on the frame): 608, 627, 665, 703 (the one on his bridge), 741 · thunder tails 10-40 f after each.
import React from "react";
import { V, clamp, ease, hash, lerp, lerpV } from "../../kit/core";
import { BONE, HIP_H, Hero, HeroLook, Joints, POSES, Pose, RUN_STRIDE, STRIDE, jump, mixPose, run, solvePose, walk } from "../../kit/hero";
import { EMOTE } from "../../kit/acting";
import { Particle, Particles, drawSpark } from "../../kit/fx";
import { Bolts, Clouds, LapseSky, Mist, Rain, SheetGlow, SkyDefs, Splashes, SunMoon, Sweep, SHEETS, dayLift, sheetFlash, strikeFlash } from "./sky";

const H = HIP_H, AR = BONE.uArm + BONE.fArm, D2R = Math.PI / 180;
const GOLD = "#e8b040", RED = "#ff4b3e", WHITE = "#f4f4f2", INK = "#0b0b0d";
const SANS = '"Segoe UI", Arial, sans-serif';
const COND = 'Impact, "Arial Narrow", "Segoe UI", sans-serif';

// ---------------------------------------------------------------- layout
const LANE_H = 320, TOP0 = 640, GY = 236, S = 0.52;
const EDGE_L = 260, EDGE_R = 860, PW = 25, FLAG_X = 930;
const top = (l: number) => TOP0 + l * LANE_H;
const gnd = (l: number) => top(l) + GY;
const T_L = 0, M_L = 1, E_L = 2, D_L = 3;
const LANES = [
  { name: "TALENT", dot: "#7fb2ff" },
  { name: "MOTIVATION", dot: "#ff8a3d" },
  { name: "EXCUSES", dot: "#9a9a9a" },
  { name: "DISCIPLINE", dot: "#ffffff" },
  { name: "YOU", dot: "#ffffff" },
];

// ---------------------------------------------------------------- timeline
/** storm: lightning hits DISCIPLINE's bridge (plank HOLE shatters), he hangs one-handed, the replacement plank lands at D_FIX */
const D_HIT = 703, D_FIX = 800, HOLE = 13;
/** DAY 365: the last plank slips at SLIP, he catches it at CATCH */
const SLIP = 966, CATCH = 980;
const SNAP = 652, CLICK = 1008, BURST = 1044, TILT0 = 1080, TILT1 = 1140, END_TXT = 1140;
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
const roll = (t: number, a: number, b: number, v0: number, v1: number) => Math.round(lerp(v0, v1, clamp((t - a) / (b - a))));
/** on-scene TIME-LAPSES between the days (no black cards): the DAY header rolls d0 -> d1, 3 quick day/night cycles,
 *  DISCIPLINE's counter c0 -> c1 and visible planks v0 -> v1 pop in on his fast hammer loop (work done by `wb`). Eased = speed ramp. */
type Lapse = { a: number; b: number; wb: number; d0: number; d1: number; c0: number; c1: number; v0: number; v1: number };
const LAPSES: Lapse[] = [
  { a: 228, b: 252, wb: 250, d0: 1, d1: 30, c0: 1, c1: 29, v0: 1, v1: 2 },
  { a: 404, b: 424, wb: 422, d0: 30, d1: 100, c0: 30, c1: 99, v0: 3, v1: 6 },
  { a: 588, b: 606, wb: 604, d0: 100, d1: 300, c0: 100, c1: 300, v0: 7, v1: 19 },
  { a: 810, b: 834, wb: 826, d0: 300, d1: 365, c0: 300, c1: 364, v0: 19, v1: 23 },
];
const lapseAt = (t: number) => LAPSES.find((L) => t >= L.a && t < L.b);
const lapseE = (t: number, L: Lapse) => ease.inOut((t - L.a) / (L.wb - L.a));
/** 0..1 envelope of a lapse (for blending characters into / out of their fast loops) */
const lapseEnv = (t: number, L: Lapse) => sm(L.a, L.a + 4, t) * (1 - sm(L.b - 5, L.b, t));
const DAY = (t: number) => {
  const L = lapseAt(t);
  if (L) return Math.round(lerp(L.d0, L.d1, ease.inOut((t - L.a) / (L.b - L.a - 2))));
  return t < 228 ? 1 : t < 404 ? 30 : t < 588 ? 100 : t < 810 ? 300 : 365;
};
/** storm strength 0..1 (608 hard on, eases 790-820) and rain */
const storm = (t: number) => (t < 606 ? 0 : sm(606, 610, t) * (1 - sm(790, 822, t)));
const rainI = (t: number) => Math.max(t >= 420 && t < 606 ? 0.45 * sm(420, 436, t) : 0, storm(t));

// DISCIPLINE: counter and visible planks (one plank lands at each lay event; the time-lapses roll the rest plank by plank)
const dCount = (t: number) => {
  const L = lapseAt(t);
  if (L) return Math.round(lerp(L.c0, L.c1, lapseE(t, L)));
  return t < 20 ? 0 : t < 228 ? 1 : t < 300 ? 29 : t < 404 ? 30 : t < 470 ? 99 : t < 588 ? 100 : t < D_HIT ? 300 : t < D_FIX ? 299 : t < 810 ? 300 : t < CLICK ? 364 : 365;
};
/** fractional visible planks (pops in during a lapse) */
const dVisF = (t: number) => {
  const L = lapseAt(t);
  if (L) return lerp(L.v0, L.v1, lapseE(t, L));
  return t < 20 ? 0 : t < 228 ? 1 : t < 300 ? 2 : t < 404 ? 3 : t < 470 ? 6 : t < 588 ? 7 : t < 810 ? 19 : t < CLICK ? 23 : 24;
};
const dVis = (t: number) => Math.ceil(dVisF(t) - 1e-6);
// MOTIVATION: plank i appears at mAppear(i); 0-14 on day 1 (every 10 f), 15-19 in the day-100 panic (every 7 f)
const mAppear = (i: number) => (i < 15 ? i * 10 : 430 + (i - 15) * 7);
const M_X = (i: number) => EDGE_L + i * 16 + (hash(i * 3.1) - 0.5) * 5;
const mCount = (t: number) => {
  let n = 0;
  for (let i = 0; i < 20; i++) if (t >= mAppear(i)) n = i + 1;
  return t < SNAP ? n : roll(t, SNAP + 2, SNAP + 16, 20, 1);
};

// ---------------------------------------------------------------- poses
const STAND = POSES.stand();
const idle = (t: number, seed = 0): Pose => POSES.idle(t + seed * 37);
const KNEEL: Pose = { hip: [-6, -80], lean: 62, head: 12, hN: [44, 128], hF: [30, 132], elbow: 1, fN: [70, 0], fF: [-92, -4] };
const KNEEL_HOLD: Pose = { ...KNEEL, lean: 48, head: 22, hN: [62, 96], hF: [50, 100] };
const CARRY = (t: number): Pose => ({ ...idle(t, 3), hN: [64, 62], hF: [54, 68], elbow: 1 });
const CROSS = (t: number): Pose => ({ hip: [0, -H], lean: -4 + Math.sin(t * 0.07) * 1.5, head: -8, hN: [34, 46], hF: [42, 40], elbow: 1, fN: [26, 0], fF: [-24, 0] });
const SIT = POSES.sit(96);
const CROUCH_HOLD: Pose = { hip: [-10, -72], lean: 48, head: 30, hN: [24, 132], hF: [10, 136], elbow: 1, fN: [52, 0], fF: [-56, 0] };
const HANG = (t: number): Pose => {
  const k = Math.sin(t * 0.45);
  return { hip: [0, -H], lean: 6, head: -22, hN: [34, -42], hF: [22, -38], elbow: 1, fN: [18 + 30 * k, -20], fF: [-14 - 30 * k, -10] };
};
const laugh = (t: number, ph0: number, aim: number): Pose => {
  const ph = t * 0.55 + ph0, d = 0.5 + 0.5 * Math.sin(ph);
  const lean = lerp(8, 46, d), L = lean * D2R, head = lerp(-20, 26, d);
  const a = aim * D2R, rl = lerp(124, 140, d);
  return {
    hip: [lerp(4, -12, d), -H + lerp(2, 20, d)], lean, head, hN: [Math.cos(a) * rl, Math.sin(a) * rl],
    hF: [-Math.sin(L) * 72 + Math.cos(L) * 30, Math.cos(L) * 72 + Math.sin(L) * 30], elbow: 1, fN: [30, 0], fF: [-28, 0],
  };
};
/** hammer arm: 1 = raised, 0 = struck down; strikes land at multiples of `per` after t0 */
const hammerUp = (t: number, per: number, t0 = 0) => {
  const p = ((((t - t0) % per) + per) % per) / per;
  return p < 0.62 ? ease.out(p / 0.62) : 1 - ease.in((p - 0.62) / 0.38);
};
const kneelHammer = (t: number, per: number, jit = 0): Pose => {
  const u = hammerUp(t, per);
  return { ...KNEEL, lean: KNEEL.lean - 12 * u + jit * Math.sin(t * 1.7), head: 16 - 10 * u, hN: lerpV([44, 128], [72, -10], u) };
};

// ---------------------------------------------------------------- figure helper
type Fig = { x: number; y: number; pose: Pose; flip?: boolean; rot?: number; op?: number; look?: HeroLook; hammer?: boolean; dirt?: boolean; plankAt?: V; plankRot?: number };
const worldPt = (f: Fig, p: V): V => {
  const k = f.flip ? -1 : 1, r = (f.rot ?? 0) * D2R, c = Math.cos(r), s = Math.sin(r);
  return [f.x + k * S * (p[0] * c - p[1] * s), f.y + S * (p[0] * s + p[1] * c)];
};
/** root placing local point p (of the solved pose) on world point `at` */
const anchorAt = (pose: Pose, pick: (j: Joints) => V, at: V, flip = false, rot = 0): V => {
  const p = pick(solvePose(pose)), k = flip ? -1 : 1, r = rot * D2R, c = Math.cos(r), s = Math.sin(r);
  return [at[0] - k * S * (p[0] * c - p[1] * s), at[1] - S * (p[0] * s + p[1] * c)];
};
const mixFig = (a: Fig, b: Fig, w: number): Fig => {
  if (w <= 0) return a;
  if (w >= 1) return b;
  return { ...(w < 0.5 ? a : b), x: lerp(a.x, b.x, w), y: lerp(a.y, b.y, w), pose: mixPose(a.pose, b.pose, w), rot: lerp(a.rot ?? 0, b.rot ?? 0, w), op: lerp(a.op ?? 1, b.op ?? 1, w), plankAt: undefined };
};
const walkPose = (dist: number) => walk(dist / S / (2 * STRIDE));
const runPose = (dist: number) => run(dist / S / ((RUN_STRIDE * 0.84) / 0.36));

// ---------------------------------------------------------------- props
const PLW = 23, PLH = 12, PDX = 10, PDY = 16;
const Plank: React.FC<{ x: number; y: number; rot?: number; gold?: number; bent?: boolean; op?: number }> = ({ x, y, rot = 0, gold = 0, bent, op = 1 }) => (
  <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)} ${PLW / 2} ${PLH / 2})`} opacity={op}>
    <polygon points={`0,0 ${PLW},0 ${PLW + PDX},${-PDY} ${PDX},${-PDY}`} fill="#aaa194" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
    <path d={`M6 -1 L${4 + PDX} ${-PDY + 1} M13 -1 L${11 + PDX} ${-PDY + 1} M19 -1 L${17 + PDX} ${-PDY + 1}`} stroke="#7d7468" strokeWidth={1.1} />
    <rect x={0} y={0} width={PLW} height={PLH} fill="#867d70" stroke={INK} strokeWidth={1.6} />
    <path d="M4 6 Q11.5 1.5 19 6 Q11.5 10.5 4 6 M8 6 Q11.5 4 15 6" fill="none" stroke="#5f584e" strokeWidth={1} />
    <circle cx={8} cy={-4} r={1.8} fill="#161616" /><circle cx={20} cy={-4} r={1.8} fill="#161616" />
    {bent && <path d="M20 -4 L23 -12 L28 -13" stroke="#d8d8d8" strokeWidth={1.7} fill="none" strokeLinecap="round" />}
    {gold > 0 && (
      <g opacity={gold}>
        <polygon points={`0,0 ${PLW},0 ${PLW + PDX},${-PDY} ${PDX},${-PDY}`} fill="#ffd77a" />
        <rect x={0} y={0} width={PLW} height={PLH} fill={GOLD} />
      </g>
    )}
  </g>
);
const HammerProp: React.FC<{ j: Joints }> = ({ j }) => {
  const dx = j.wN[0] - j.eN[0], dy = j.wN[1] - j.eN[1], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n, px = -uy, py = ux;
  const e: V = [j.wN[0] + ux * 58, j.wN[1] + uy * 58], b: V = [j.wN[0] - ux * 10, j.wN[1] - uy * 10];
  const c = (a: number, bb: number) => `${(e[0] + px * a + ux * bb).toFixed(1)},${(e[1] + py * a + uy * bb).toFixed(1)}`;
  return (
    <g>
      <line x1={b[0]} y1={b[1]} x2={e[0]} y2={e[1]} stroke={INK} strokeWidth={14} strokeLinecap="round" />
      <line x1={b[0]} y1={b[1]} x2={e[0]} y2={e[1]} stroke="#a4978a" strokeWidth={8} strokeLinecap="round" />
      <polygon points={`${c(-18, -12)} ${c(32, -12)} ${c(32, 12)} ${c(-18, 12)}`} fill="#d9d9d9" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
};
const Dirt: React.FC<{ j: Joints }> = ({ j }) => (
  <g fill="#3a3632" opacity={0.85}>
    <circle cx={lerp(j.hip[0], j.sh[0], 0.4) + 3} cy={lerp(j.hip[1], j.sh[1], 0.4)} r={5} />
    <circle cx={lerp(j.hip[0], j.sh[0], 0.75) - 2} cy={lerp(j.hip[1], j.sh[1], 0.75)} r={3.5} />
    <circle cx={j.kN[0]} cy={j.kN[1]} r={4} /><circle cx={j.head[0] - 8} cy={j.head[1] + 6} r={4} />
  </g>
);
const Pile: React.FC<{ l: number }> = ({ l }) => {
  const G = gnd(l), x0 = 18, out: React.ReactNode[] = [];
  [3, 2, 1].forEach((n, r) => { for (let c = 0; c < n; c++) out.push(<Plank key={`${r}-${c}`} x={x0 + c * 25 + r * 12} y={G - PLH * (r + 1)} />); });
  return (
    <g>
      {out}
      <g transform={`translate(${x0 + 86} ${G - 6})`}>
        <line x1={0} y1={0} x2={40} y2={0} stroke={INK} strokeWidth={8} strokeLinecap="round" />
        <line x1={0} y1={0} x2={40} y2={0} stroke="#a4978a" strokeWidth={4.5} strokeLinecap="round" />
        <rect x={38} y={-9} width={12} height={20} rx={2} fill="#d9d9d9" stroke={INK} strokeWidth={2} />
      </g>
    </g>
  );
};
const Rock: React.FC<{ x: number; G: number }> = ({ x, G }) => (
  <path d={`M${x - 40} ${G} Q${x - 44} ${G - 30} ${x - 24} ${G - 48} Q${x} ${G - 58} ${x + 26} ${G - 46} Q${x + 44} ${G - 28} ${x + 40} ${G} Z`} fill="#4c4b50" stroke={INK} strokeWidth={3} />
);
const Flag: React.FC<{ x: number; yb: number; t: number; wave?: number; len?: number }> = ({ x, yb, t, wave = 1, len = 160 }) => {
  const yt = yb - len, w = (k: number) => Math.sin(t * 0.16 * (1 + wave) + k) * 5 * wave;
  const d = `M${x} ${yt} Q${x + 46} ${yt + w(0) - 4} ${x + 94} ${yt + w(1)} L${x + 94} ${yt + 52 + w(1)} Q${x + 46} ${yt + 48 + w(0)} ${x} ${yt + 52} Z`;
  return (
    <g>
      <circle cx={x + 46} cy={yt + 26} r={88} fill="url(#gapFlagGlow)" opacity={0.55 + 0.1 * Math.sin(t * 0.1)} />
      <line x1={x} y1={yb} x2={x} y2={yt - 6} stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <line x1={x} y1={yb} x2={x} y2={yt - 6} stroke="#c9c9c9" strokeWidth={4.5} strokeLinecap="round" />
      <path d={d} fill={GOLD} stroke="#5a3d06" strokeWidth={2} />
      <text x={x + 47} y={yt + 34 + w(0.5) * 0.5} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={21} letterSpacing={1.5} fill="#2b1b02">DREAM</text>
    </g>
  );
};

// ---------------------------------------------------------------- lane background
const Cliffs: React.FC<{ l: number }> = ({ l }) => {
  const T = top(l), G = gnd(l), B = T + LANE_H + 4;
  const left = `M0 ${G} L${EDGE_L} ${G} L${EDGE_L - 8} ${G + 26} L${EDGE_L + 4} ${G + 50} L${EDGE_L - 12} ${G + 80} L${EDGE_L - 4} ${B} L0 ${B} Z`;
  const right = `M${EDGE_R} ${G} L1080 ${G} L1080 ${B} L${EDGE_R + 10} ${B} L${EDGE_R - 6} ${G + 74} L${EDGE_R + 8} ${G + 46} L${EDGE_R - 4} ${G + 24} Z`;
  return (
    <g>
      <rect x={EDGE_L - 20} y={G} width={EDGE_R - EDGE_L + 40} height={B - G} fill="url(#gapAbyss)" />
      <path d={left} fill="url(#k-stone)" /><path d={left} fill="url(#gapRockShade)" stroke={INK} strokeWidth={2} />
      <path d={right} fill="url(#k-stone)" /><path d={right} fill="url(#gapRockShade)" stroke={INK} strokeWidth={2} />
      <polygon points={`0,${G} ${EDGE_L},${G} ${EDGE_L + PDX},${G - PDY} 0,${G - PDY}`} fill="#5d5c61" />
      <polygon points={`${EDGE_R},${G} 1080,${G} 1080,${G - PDY} ${EDGE_R + PDX},${G - PDY}`} fill="#5d5c61" />
      <line x1={0} y1={G} x2={EDGE_L} y2={G} stroke="#d2d2d2" strokeWidth={2.5} />
      <line x1={EDGE_R} y1={G} x2={1080} y2={G} stroke="#d2d2d2" strokeWidth={2.5} />
      <path d={`M60 ${G + 20} l14 22 l-6 18 M180 ${G + 34} l-10 26 M${EDGE_R + 60} ${G + 24} l12 30 M${EDGE_R + 150} ${G + 40} l-8 20`} stroke="#151517" strokeWidth={2} fill="none" />
    </g>
  );
};
const LaneHud: React.FC<{ l: number; count: number; gold?: number; t: number; out?: number }> = ({ l, count, gold = 0, t, out = 0 }) => {
  const T = top(l), L = LANES[l], pop = gold > 0 ? 1 + 0.25 * Math.sin(clamp((t - CLICK) / 10) * Math.PI) : 1;
  return (
    <g>
      <circle cx={34} cy={T + 22} r={7} fill={gold > 0.5 ? GOLD : L.dot} />
      <text x={50} y={T + 31} fontFamily={SANS} fontWeight={800} fontSize={27} letterSpacing={3} fill={WHITE} opacity={1 - 0.55 * out}>{L.name}</text>
      {out > 0 && (
        <g transform={`translate(196 ${T + 31}) scale(${(1 + 0.4 * (1 - out)).toFixed(3)})`} opacity={out}>
          <rect x={-6} y={-25} width={70} height={32} rx={4} fill="none" stroke={RED} strokeWidth={3} />
          <text x={29} y={0} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={26} letterSpacing={3} fill={RED}>OUT</text>
        </g>
      )}
      <g transform={`translate(1050 ${T + 31}) scale(${pop})`}>
        <text x={0} y={0} textAnchor="end" fontFamily={SANS} fontWeight={800} fontSize={27} letterSpacing={2} fill={gold > 0.5 ? GOLD : WHITE}>
          <tspan fill={gold > 0.5 ? GOLD : "#bdbdbd"}>PLANKS </tspan><tspan fontSize={32} fontWeight={900}>{count}</tspan>
        </text>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- the four characters
const T_HOME = 190, E_HOME = 205, M_HOME = 190;
/** TALENT's shaft: depth below his ground line, the frame he hits the stakes, and where */
const T_DEPTH = 1300, T_IMPACT = 522 + Math.ceil(Math.sqrt((T_DEPTH - 66 - 160) / 0.75)), T_IMPACT_X = 752 - (T_IMPACT - 522) * 1.2;
const SHADED: HeroLook = { body: "#9a9a9e", far: "#6a6a6e", glow: 0 };

/** time-lapse fast idle: the same pose, jittering quickly (the clock is racing) */
const fastLoop = (p: Pose, t: number, k: number, seed = 0): Pose =>
  k <= 0 ? p : { ...p, lean: p.lean + 5 * k * Math.sin(t * 1.9 + seed), head: p.head + 10 * k * Math.sin(t * 2.3 + seed), hip: [p.hip[0], p.hip[1] + 4 * k * Math.abs(Math.sin(t * 1.7 + seed))] };
const talent = (t: number): Fig => {
  const f = talentBase(t), L = lapseAt(t);
  if (!L || t >= 500) return f;
  return { ...f, pose: fastLoop(f.pose, t, lapseEnv(t, L), 1) };
};
const talentBase = (t: number): Fig => {
  const G = gnd(T_L);
  if (t < 240) {
    let p = mixPose(idle(t, 1), laugh(t, 0.3, 38), 1 - sm(44, 60, t));
    p = mixPose(p, CROSS(t), sm(134, 146, t));
    return { x: T_HOME, y: G, pose: p };
  }
  if (t < 420) { // practising hops
    const u = (t - 256) % 32, j = t >= 256 && t < 410 && u < 26 ? jump(u, 22, 70) : { pose: idle(t, 1), lift: 0 };
    return { x: T_HOME, y: G - j.lift * S, pose: mixPose(j.pose, CROSS(t), sm(410, 420, t)) };
  }
  if (t < 600) {
    if (t < 446) return { x: T_HOME, y: G, pose: CROSS(t) };
    if (t < 466) { const d = (T_HOME - 95) * sm(446, 466, t); return { x: T_HOME - d, y: G, pose: mixPose(walkPose(d), CROSS(t), 0.3), flip: true }; }
    if (t < 470) return { x: 95, y: G, pose: mixPose(STAND, POSES.jumpLoad(), sm(466, 470, t)) };
    if (t < 490) { const d = 160 * clamp((t - 470) / 20); return { x: 95 + d, y: G, pose: runPose(d) }; }
    const REACH: Pose = { hip: [0, -H], lean: 16, head: -26, hN: [AR - 20, -70], hF: [AR - 26, -56], elbow: 1, fN: [26, -6], fF: [-24, 0] };
    if (t < 516) { // the leap: a long arc that comes down short of the far edge
      const u = (t - 490) / 26, x = lerp(255, 752, u), y = G + 150 * u * u - 300 * u * (1 - u);
      let p = mixPose(POSES.jumpLoad(), POSES.jumpAir(), sm(0, 0.15, u));
      const LEAP: Pose = { hip: [0, -H + 10], lean: 34, head: -24, hN: [AR - 24, -46], hF: [AR - 34, -20], elbow: 1, fN: [70, -40], fF: [-96, -30] };
      p = mixPose(p, LEAP, sm(0.12, 0.3, u) * (1 - sm(0.55, 0.8, u)));
      p = mixPose(p, REACH, sm(0.55, 0.9, u));
      return { x, y, pose: p, rot: 10 * Math.sin(u * Math.PI) + 6 * u };
    }
    // fingers slip off the far wall, he drops down the shaft (the camera follows) onto the stakes at the bottom
    const slip = 10 * sm(516, 522, t), fall = t < 522 ? 0 : 0.75 * (t - 522) ** 2;
    if (t < T_IMPACT) return { x: 752 - (t > 522 ? (t - 522) * 1.2 : 0), y: G + 150 + slip + fall, pose: mixPose(REACH, POSES.armsUp(), sm(522, 534, t)), rot: 8 - 22 * sm(522, 548, t) };
    const DRAPE: Pose = { ...POSES.lie(), hN: [-24, 84], hF: [8, 90], head: 24, fN: [180, 30], fF: [170, 36] };
    const settle = 6 * Math.exp(-(t - T_IMPACT) / 4) * Math.cos((t - T_IMPACT) * 1.2);
    return { x: T_IMPACT_X - 40, y: gnd(T_L) + T_DEPTH - 66 + settle, pose: DRAPE, rot: 6, look: SHADED };
  }
  return { x: T_HOME, y: G, pose: STAND, op: 0 }; // he never comes back
};

const excuses = (t: number): Fig => {
  const f = excusesBase(t), L = lapseAt(t);
  return L ? { ...f, pose: fastLoop(f.pose, t, lapseEnv(t, L), 2) } : f;
};
const excusesBase = (t: number): Fig => {
  const G = gnd(E_L), wob = Math.sin(t * 0.3);
  let p: Pose = mixPose(laugh(t, 2.1, 34), STAND, sm(42, 54, t));
  p = mixPose(p, SIT, sm(56, 76, t));
  const shake = Math.sin(t * 0.9); // head shake / no-no
  // "THE GAP IS TOO BIG.": arm flung at the gap, then a dismissive flick, shaking his head
  const BIG: Pose = { ...SIT, lean: -4, head: -4 + 12 * shake, hN: [AR - 20, -10 + 22 * Math.sin(t * 0.5)], hF: [56, 76], elbow: 1 };
  // "I DON'T HAVE THE RIGHT TOOLS.": big shrug, both palms up, head tilted
  const sh = Math.abs(Math.sin(t * 0.22));
  const SHRUG: Pose = { ...SIT, hip: [0, SIT.hip[1] - 6 * sh], lean: -4, head: 24 + 6 * wob, hN: [80, 40 - 22 * sh], hF: [-70, 40 - 22 * sh], elbow: 1 };
  // resting: arms crossed, leaning back lazily
  const LAZY: Pose = { ...SIT, lean: -10, head: -4, hN: [34, 44], hF: [40, 38], elbow: 1 };
  // "IT'S TOO LATE NOW.": leaning way back, propped on one hand, lazy wave of the other
  const LATE: Pose = { ...SIT, lean: -24, head: -16, hF: [-60, 120], hN: [62 + 22 * Math.sin(t * 0.6), -30 + 14 * Math.cos(t * 0.6)], elbow: 1 };
  const FLINCH: Pose = { ...SIT, lean: -16, head: -12, hN: [10, -64], hF: [-18, -54], elbow: -1 };
  // "SEE? TOO DANGEROUS.": points down at DISCIPLINE's broken bridge (the lane below), shaking his head
  const DANG: Pose = { ...SIT, lean: 16, head: 26 + 12 * shake, hN: [Math.cos(0.3) * 140, Math.sin(0.3) * 140 + 6 * wob], hF: [56, 76], elbow: 1 };
  p = mixPose(p, BIG, sm(186, 194, t) * (1 - sm(226, 234, t)));
  p = mixPose(p, LAZY, sm(234, 246, t));
  p = mixPose(p, SHRUG, sm(302, 310, t) * (1 - sm(350, 358, t)));
  p = mixPose(p, LATE, sm(426, 434, t) * (1 - sm(470, 478, t)));
  p = mixPose(p, FLINCH, sm(654, 660, t) * (1 - sm(682, 692, t)));
  p = mixPose(p, DANG, sm(760, 768, t) * (1 - sm(802, 810, t)));
  p = mixPose(p, { ...LAZY, head: 30, lean: 14 }, sm(1040, 1050, t));
  return { x: E_HOME, y: G, pose: p };
};

/** MOTIVATION's bridge plank i: position (front-top-left), rotation, opacity, and whether it exists yet */
const mPlank = (i: number, t: number) => {
  const G = gnd(M_L), st = storm(t), n = 20;
  const creak = sm(622, SNAP, t);
  let x = M_X(i), y = G + (hash(i * 1.7) - 0.5) * 5 + 0.035 * i * i + creak * 0.07 * i * i;
  let rot = (hash(i * 7.3) - 0.5) * 26;
  y += st * 13 * (i / n) * Math.sin(t * 0.6 + i * 0.3);
  rot += st * 6 * Math.sin(t * 0.9 + i);
  y -= (1 - clamp((t - mAppear(i)) / 3)) * 14;
  let op = 1;
  if (i >= 1 && t >= SNAP) {
    const t0 = SNAP + Math.floor(hash(i * 9.1) * 4), dt = Math.max(0, t - t0);
    y += 0.9 * dt * dt + 1.5 * dt; x += (hash(i * 2.3) - 0.5) * 3 * dt; rot += (hash(i * 4.7) - 0.5) * 34 * dt;
    op = 1 - clamp((dt - 10) / 10);
  }
  return { x, y, rot, op, on: t >= mAppear(i) };
};
const HAM_A = 278, HAM_B = 470; // hammock posts on MOTIVATION's bridge
const motivation = (t: number): Fig => {
  const G = gnd(M_L);
  const tipRoot = (idx: number) => EDGE_L + idx * 16 + 12 - 74;
  const hammock = (tt: number): Fig => {
    const sw = Math.sin(tt * 0.08), breathe = Math.sin(tt * 0.11);
    const LIE: Pose = { hip: [0, -14], lean: -68 + 1.5 * breathe, head: -16, hN: [-26, -38], hF: [-18, -46], elbow: -1, fN: [168, -54], fF: [64 + 8 * sw, 98] };
    return { x: 368 + sw * 1.5, y: G - 46 + Math.abs(sw) * 1.5, pose: LIE, rot: sw * 2.5 };
  };
  // time-lapse 1: he flops from his day-1 burnout into the hammock, then lies still while the days race
  if (t >= 228 && t < 252) return mixFig(motivation(227), hammock(t), sm(229, 240, t));
  // time-lapse 4: he claws back up from the first plank onto his cliff
  if (t >= 810 && t < 834) return mixFig(motivation(809), motivation(834), sm(812, 828, t));
  if (t < 240) {
    if (t < 150) {
      const idx = Math.min(14, t / 10);
      return { x: tipRoot(idx), y: G + 0.035 * idx * idx, pose: kneelHammer(t, 5, 3), hammer: true };
    }
    let p = mixPose(kneelHammer(150, 5), POSES.celebrate(t), sm(150, 160, t));
    p = mixPose(p, { ...EMOTE.handsOnKnees(), lean: 52 + 5 * Math.sin(t * 0.5) }, sm(176, 190, t));
    return { x: tipRoot(14), y: G + 0.035 * 196, pose: p, hammer: true };
  }
  if (t < 424) return hammock(t);
  if (t < 600) {
    const idx = 15 + clamp((t - 430) / 7, 0, 4), kx = tipRoot(idx), ky = G + 0.035 * idx * idx;
    if (t < 430) { const h = hammock(t), w = sm(424, 430, t); return { x: lerp(h.x, kx, w), y: lerp(h.y, ky, w), pose: mixPose(h.pose, KNEEL, w), rot: lerp(h.rot ?? 0, 0, w), hammer: true }; }
    if (t < 462) return { x: kx, y: ky, pose: kneelHammer(t, 4, 5), hammer: true };
    return { x: kx, y: ky, pose: mixPose(KNEEL, { ...POSES.hugKnees(), head: 40, lean: 34 }, sm(462, 474, t)), hammer: t < 466 };
  }
  if (t < 834) {
    const sx = tipRoot(19), st = storm(t), sway = st * 10 * Math.sin(t * 0.6 + 4);
    if (t < 632) {
      let p = mixPose({ ...POSES.hugKnees(), head: 40, lean: 34 }, EMOTE.shieldUp(), sm(610, 620, t));
      p = mixPose(p, EMOTE.handsOnHead(), sm(622, 628, t));
      return { x: sx, y: G + 0.035 * 361 + sway + sm(622, 632, t) * 4, pose: p };
    }
    if (t < SNAP) { const d = (sx - 300) * clamp((t - 632) / 20); return { x: sx - d, y: G + 8 + sway * 0.5, pose: runPose(d), flip: true }; }
    // snap: drops and catches the first plank, hangs by his hands (faces the cliff)
    const hand: V = [EDGE_L + 12, G + 2 + st * 2 * Math.sin(t * 0.6)];
    const swing = 10 * Math.sin((t - SNAP) * 0.16) * Math.exp(-(t - SNAP) / 60) + 2 * Math.sin(t * 0.21);
    const hp = HANG(t), root = anchorAt(hp, (j) => j.wN, hand, true, swing);
    if (t < 662) {
      const w = sm(SNAP, 662, t), from: V = [300, G + 8];
      return { x: lerp(from[0], root[0], w), y: lerp(from[1], root[1], w * w), pose: mixPose(EMOTE.handsOnHead(), hp, w), flip: true, rot: swing * w };
    }
    return { x: root[0], y: root[1], pose: hp, flip: true, rot: swing };
  }
  let p: Pose = { ...EMOTE.slump(), head: 30 };
  p = mixPose(p, { ...CROSS(t), lean: 14, head: 30 }, sm(1040, 1050, t));
  return { x: M_HOME, y: G, pose: p };
};

/** DISCIPLINE: one lay event = carry, kneel, lower the plank into slot `slot`, tap it twice, nod, stand */
const D_ROOT = (slot: number) => EDGE_L + slot * PW + 12 - 74;
const dSway = (i: number, t: number, n: number) => storm(t) * 7 * (i / Math.max(1, n)) * Math.sin(t * 0.5 + i * 0.25);
const layAct = (t: number, L: number, slot: number, taps = true): Fig => {
  const u = t - L, x = D_ROOT(slot), y = gnd(D_L);
  let pose: Pose;
  if (u < -36) pose = CARRY(t);
  else if (u < -24) pose = mixPose(CARRY(t), KNEEL_HOLD, sm(-36, -24, u));
  else if (u < 0) pose = mixPose(KNEEL_HOLD, KNEEL, sm(-24, -1, u));
  else if (!taps) pose = mixPose(KNEEL, { ...KNEEL, lean: 30, head: -20 }, sm(2, 8, u));
  else if (u < 24) pose = { ...KNEEL, hN: lerpV([44, 128], [72, -6], u < 20 ? hammerUp(u, 10) : 0), head: 14 };
  else if (u < 46) pose = { ...KNEEL, head: 12 + 24 * Math.sin(Math.PI * clamp((u - 30) / 14)) };
  else pose = mixPose(KNEEL, idle(t, 2), sm(46, 58, u));
  const f: Fig = { x, y, pose, hammer: true };
  if (u < 0) {
    const j = solvePose(pose), mid = worldPt(f, lerpV(j.wN, j.wF, 0.5));
    f.plankAt = lerpV([mid[0] - PLW / 2, mid[1] - 4], [EDGE_L + slot * PW + 1, y], sm(-6, 0, u));
  }
  return f;
};
/** the hole in DISCIPLINE's bridge: left edge x, and the lightning-struck plank state */
const HOLE_X = EDGE_L + HOLE * PW;
const HANG1 = (t: number): Pose => { // one hand on the edge, the other arm and the legs flailing over the abyss
  const k = Math.sin(t * 0.5);
  return { hip: [0, -H], lean: 2, head: -26, hN: [8, -AR + 4], hF: [40 + 20 * k, 40 - 30 * k], elbow: -1, fN: [24 + 34 * k, -14], fF: [-18 - 34 * k, -4] };
};
const HANG2 = (t: number): Pose => ({ ...HANG1(t), hF: [-6, -AR + 8], head: -10 });
/** DAY 300 storm: crouched on the tip, backs off toward the cliff, the bolt shatters the plank under his foot, one-hand hang,
 *  pulls himself up, and when the storm eases lays a replacement plank (lands D_FIX) */
const dStorm = (t: number): Fig => {
  const G = gnd(D_L);
  const crouch: Fig = { x: 690, y: G + dSway(17, t, 19), pose: { ...CROUCH_HOLD, lean: CROUCH_HOLD.lean + storm(t) * 4 * Math.sin(t * 0.5) }, hammer: true };
  if (t < 686) return crouch;
  if (t < D_HIT + 1) { // gets up and backs off toward the cliff, facing it (left), bracing
    const d = 92 * sm(690, D_HIT, t), walker: Fig = { x: 690 - d, y: G, pose: { ...walkPose(d), lean: 18, head: 10 }, flip: true, hammer: true };
    return mixFig(crouch, walker, sm(686, 692, t));
  }
  const hand: V = [HOLE_X - 2, G + 3 + 6 * sm(724, 728, t)]; // a little slip at 724 (tension)
  const swing = 14 * Math.sin((t - D_HIT) * 0.17) * Math.exp(-(t - D_HIT) / 50) + 3 * Math.sin(t * 0.23);
  const hp = mixPose(HANG1(t), HANG2(t), sm(744, 750, t)), root = anchorAt(hp, (j) => j.wN, hand, true, swing);
  const hang: Fig = { x: root[0], y: root[1], pose: hp, flip: true, rot: swing };
  if (t < 712) { // the plank under his foot is gone: he drops through and grabs the edge with one hand
    const w = sm(D_HIT + 1, 711, t), from: Fig = { x: HOLE_X + 14, y: G, pose: { ...walkPose(92), lean: 18, head: 10 }, flip: true };
    return { ...mixFig(from, hang, w), y: lerp(G, root[1], w * w) };
  }
  if (t < 748) return hang;
  const safe: Fig = { x: HOLE_X - 50, y: G, pose: { ...CROUCH_HOLD, head: 20 }, hammer: true };
  if (t < 770) return mixFig(hang, safe, sm(750, 768, t)); // swings, second hand, hauls himself up onto the bridge
  if (t < 784) return safe;
  return mixFig(safe, layAct(t, D_FIX, HOLE), sm(784, 792, t)); // the replacement plank
};
/** DAY 365: lowering the last plank it SLIPS, falls into the gap; he lunges flat and catches it by the tip (slow-mo), hauls it back */
const LUNGE: Pose = { hip: [-10, -20], lean: 84, head: 6, hN: [30, 118], hF: [56, 30], elbow: 1, fN: [-150, -6], fF: [-140, -10] };
const dLastPlank = (t: number): Fig => {
  const G = gnd(D_L), x1 = D_ROOT(23), slot: V = [EDGE_L + 23 * PW + 1, G];
  const f: Fig = { x: x1, y: G, pose: CARRY(t) };
  if (t < SLIP) {
    f.pose = t < 952 ? mixPose(CARRY(t), KNEEL_HOLD, sm(940, 952, t)) : mixPose(KNEEL_HOLD, KNEEL, sm(952, SLIP, t) * 0.55);
    const j = solvePose(f.pose), mid = worldPt(f, lerpV(j.wN, j.wF, 0.5));
    f.plankAt = lerpV([mid[0] - PLW / 2, mid[1] - 4], [slot[0], slot[1] - 26], sm(954, SLIP, t));
    return f;
  }
  const slipPose = mixPose(KNEEL_HOLD, KNEEL, 0.55);
  if (t < 990) {
    f.pose = mixPose(slipPose, LUNGE, ease.out(clamp((t - SLIP - 1) / 9)));
    const j = solvePose(f.pose), hand = worldPt(f, j.wN), catchAt: V = [hand[0] - PLW / 2, hand[1] - 2];
    if (t < CATCH) { // tips off the edge and drops, slowing to slow-motion right before his hand closes on it
      const u = (t - SLIP) / (CATCH - SLIP), p = ease.out(u);
      f.plankAt = lerpV([slot[0], slot[1] - 26], catchAt, p);
      f.plankRot = 80 * ease.in(Math.min(1, u * 1.4));
    } else { f.plankAt = catchAt; f.plankRot = 80 + 8 * Math.sin((t - CATCH) * 0.7) * Math.exp(-(t - CATCH) / 6); }
    return f;
  }
  // haul it back up and set it: CLICK on 1008
  f.pose = t < 998 ? mixPose(LUNGE, KNEEL_HOLD, sm(990, 998, t)) : mixPose(KNEEL_HOLD, KNEEL, sm(998, 1007, t));
  const j = solvePose(f.pose), mid = worldPt(f, lerpV(j.wN, j.wF, 0.5));
  f.plankAt = lerpV([mid[0] - PLW / 2, mid[1] - 4], slot, sm(999, 1008, t));
  f.plankRot = 80 * (1 - sm(990, 1000, t));
  return f;
};
/** DISCIPLINE in a time-lapse: a fast kneel-and-hammer loop at the tip of his bridge, planks popping in on the strikes */
const discipline = (t: number): Fig => {
  const L = lapseAt(t);
  if (!L) return disciplineBase(t);
  const G = gnd(D_L), vf = dVisF(t);
  let f: Fig = { x: D_ROOT(vf), y: G + dSway(Math.floor(vf), t, 19), pose: kneelHammer(t, 3, 4), hammer: true };
  f = mixFig(disciplineBase(L.a - 1), f, sm(L.a, L.a + 4, t));
  if (L === LAPSES[3]) { // after the work: he zips back along the bridge to his pile for the last plank
    if (t >= L.wb) {
      const w = ease.out((t - L.wb) / (L.b - L.wb - 1)), x = lerp(D_ROOT(23), 110, w);
      f = { x, y: G, pose: runPose(D_ROOT(23) - x), flip: true };
      if (t >= L.b - 2) f = mixFig(f, disciplineBase(L.b), sm(L.b - 2, L.b, t));
    }
    return f;
  }
  return mixFig(f, disciplineBase(L.b), sm(L.b - 5, L.b, t));
};
const disciplineBase = (t: number): Fig => {
  const G = gnd(D_L);
  if (t < 240) {
    const f = layAct(t, 20, 0);
    if (t >= 92 && t < 140) f.pose = mixPose(f.pose, { ...idle(t, 2), hF: [30, -AR + 34], head: -8 }, sm(92, 100, t) * (1 - sm(132, 140, t)));
    return f;
  }
  if (t < 420) return layAct(t, 300, 2);
  if (t < 600) return layAct(t, 470, 6);
  if (t < 824) return dStorm(t);
  // DAY 365: carry the last plank along the whole bridge, lay it, run to the flag, lift it
  const x0 = 110, x1 = D_ROOT(23);
  if (t < 842) {
    const f: Fig = { x: x0, y: G, pose: CARRY(t) };
    const j = solvePose(f.pose), mid = worldPt(f, lerpV(j.wN, j.wF, 0.5));
    f.plankAt = [mid[0] - PLW / 2, mid[1] - 4];
    return f;
  }
  if (t < 940) {
    const d = (x1 - x0) * clamp((t - 842) / 98), f: Fig = { x: x0 + d, y: G, pose: { ...walkPose(d), hN: [64, 62], hF: [54, 68], elbow: 1 } };
    const j = solvePose(f.pose), mid = worldPt(f, lerpV(j.wN, j.wF, 0.5));
    f.plankAt = [mid[0] - PLW / 2, mid[1] - 4];
    return f;
  }
  if (t < CLICK) return dLastPlank(t);
  if (t < 1020) {
    const f = layAct(t, CLICK, 23, false);
    if (t > 1012) f.pose = mixPose(f.pose, idle(t, 2), sm(1012, 1020, t));
    return f;
  }
  const xr = 930;
  if (t < 1036) { const d = (xr - x1) * clamp((t - 1020) / 16); return { x: x1 + d, y: G, pose: runPose(d), hammer: true }; }
  const GRAB: Pose = { ...STAND, lean: 4, head: -6, hN: [62, 10], hF: [56, 18], elbow: 1 };
  const LIFT: Pose = { hip: [0, -H], lean: -8, head: -24, hN: [64, 60], hF: [44, -40], elbow: 1, fN: [26, 0], fF: [-26, 0] };
  const p = mixPose(mixPose(runPose(0), GRAB, sm(1036, 1040, t)), LIFT, sm(1040, 1047, t));
  return { x: xr, y: G, pose: { ...p, hip: [p.hip[0], p.hip[1] - 6 * Math.abs(Math.sin(Math.max(0, t - 1048) * 0.2))] } };
};

// ---------------------------------------------------------------- thought lines + camera pushes
type Line = { a: number; b: number; lane: number; s: string; x?: number; anchor?: "start" | "middle"; z?: number; screenY?: number };
const LINES: Line[] = [
  { a: -20, b: 50, lane: T_L, s: "ONE PLANK? [LOL]", z: 0 },
  { a: -20, b: 50, lane: E_L, s: "[LOL]", z: 0 },
  { a: 52, b: 94, lane: M_L, s: "LET'S [GOOO!]" },
  { a: 96, b: 138, lane: D_L, s: "[ONE] A DAY." },
  { a: 140, b: 186, lane: T_L, s: "I'LL JUST [JUMP] IT." },
  { a: 188, b: 228, lane: E_L, s: "THE GAP IS TOO [BIG.]" },
  { a: 252, b: 300, lane: M_L, s: "I'LL START [TOMORROW.]" },
  { a: 304, b: 352, lane: E_L, s: "I DON'T HAVE THE RIGHT [TOOLS.]" },
  { a: 356, b: 404, lane: T_L, s: "STILL [EASY.]" },
  { a: 428, b: 472, lane: E_L, s: "IT'S TOO [LATE] NOW." },
  { a: 524, b: 574, lane: T_L, s: "I THOUGHT I WAS [ENOUGH.]", x: 540, anchor: "middle", z: 1.12, screenY: 640 },
  { a: 762, b: 804, lane: E_L, s: "SEE? TOO [DANGEROUS.]" },
  { a: 1048, b: 1084, lane: M_L, s: "HE WAS [LUCKY.]", z: 0 },
  { a: 1048, b: 1084, lane: E_L, s: "HE WAS [LUCKY.]", z: 0 },
];
type Push = { a: number; b: number; lane: number; z: number; ri: number; ro: number };
const PUSHES: Push[] = [
  ...LINES.filter((l) => l.z !== 0).map((l) => ({ a: l.a, b: l.b, lane: l.lane, z: l.z ?? 1.05, ri: 12, ro: 12 })),
  { a: 498, b: 584, lane: T_L, z: 1.12, ri: 14, ro: 12 },
  { a: 634, b: 690, lane: M_L, z: 1.06, ri: 14, ro: 12 },
  { a: D_HIT, b: 766, lane: D_L, z: 1.1, ri: 8, ro: 16 },
  { a: 870, b: 1050, lane: D_L, z: 1.06, ri: 90, ro: 22 },
  { a: SLIP - 8, b: 1004, lane: D_L, z: 1.14, ri: 8, ro: 10 },
];
const camera = (t: number) => {
  let zs = 0, ws = 0, ys = 0;
  for (const p of PUSHES) {
    const w = sm(p.a - 2, p.a + p.ri, t) * (1 - sm(p.b - 4, p.b + p.ro, t));
    zs = Math.max(zs, w * (p.z - 1)); ws += w; ys += w * (top(p.lane) + LANE_H / 2);
  }
  return { z: 1 + zs, py: ws > 1e-3 ? ys / ws : 1280 };
};
/** rough width of bold caps text (Segoe UI Black) */
const capsW = (str: string, fs: number) =>
  [...str].reduce((w, c) => w + fs * (c === " " ? 0.3 : "I.'!,".includes(c) ? 0.34 : c === "?" ? 0.56 : "WM".includes(c) ? 0.98 : 0.72), 0);
/** where a lane's speaker's head is right now (world coordinates) */
const speakerHead = (lane: number, t: number): V | null => {
  const f = lane === T_L ? talent(t) : lane === M_L ? motivation(t) : lane === E_L ? excuses(t) : lane === D_L ? discipline(t) : null;
  return f ? worldPt(f, solvePose(f.pose).head) : null;
};
/** a white speech bubble with a tail to the speaker's head (or a thought bubble with dots), bold black caps, keyword red */
const Bubble: React.FC<{ l: Line; t: number }> = ({ l, t }) => {
  if (t < l.a || t > l.b) return null;
  const parts = l.s.split(/(\[[^\]]+\])/).filter(Boolean), plain = l.s.replace(/[[\]]/g, "");
  const fs = 33, w = capsW(plain, fs) + 44, h = 58;
  const op = (l.a < 0 ? 1 : sm(l.a, l.a + 3, t)) * (1 - sm(l.b - 6, l.b, t)), pop = l.a < 0 ? 1 : ease.back(clamp((t - l.a) / 8));
  const thought = l.screenY !== undefined;
  let x0: number, yc: number, tip: V;
  if (thought) { x0 = 540 - w / 2; yc = l.screenY!; tip = [600, yc + 120]; }
  else {
    const hd = speakerHead(l.lane, t) ?? [250, top(l.lane) + 70];
    x0 = Math.min(hd[0] + 52, 1044 - w); yc = Math.max(top(l.lane) + 8 + h / 2, hd[1] - 34);
    tip = [hd[0] + 20, hd[1] - 12];
  }
  const ty = yc + h / 2 - 2, tx = clamp(tip[0] + 30, x0 + 18, x0 + w - 40);
  const textNode = (
    <text x={x0 + w / 2} y={yc + 12} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={0.5}>
      {parts.map((q, i) => (q.startsWith("[") ? <tspan key={i} fill={RED}>{q.slice(1, -1)}</tspan> : <tspan key={i} fill={INK}>{q}</tspan>))}
    </text>
  );
  return (
    <g opacity={op} transform={`translate(${tip[0]} ${tip[1]}) scale(${pop.toFixed(3)}) translate(${-tip[0]} ${-tip[1]})`}>
      {thought ? (
        <g fill="#ffffff" stroke={INK} strokeWidth={3}>
          <circle cx={lerp(x0 + w / 2, tip[0], 0.45)} cy={lerp(ty, tip[1], 0.45)} r={11} />
          <circle cx={lerp(x0 + w / 2, tip[0], 0.8)} cy={lerp(ty, tip[1], 0.8)} r={7} />
        </g>
      ) : (
        <path d={`M${tx - 12} ${ty - 4} L${tip[0]} ${tip[1]} L${tx + 14} ${ty - 4} Z`} fill="#ffffff" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      )}
      <rect x={x0} y={yc - h / 2} width={w} height={h} rx={thought ? h / 2 : 22} fill="#ffffff" stroke={INK} strokeWidth={3} />
      {!thought && <path d={`M${tx - 10} ${ty - 3} L${tip[0]} ${tip[1]} L${tx + 12} ${ty - 3} Z`} fill="#ffffff" />}
      {textNode}
    </g>
  );
};
/** sleeping Z z z drifting up from his head */
const Zzz: React.FC<{ t: number; at: V; a: number }> = ({ t, at, a }) => (
  <g>
    {[0, 1, 2].map((i) => {
      const ph = (((t + i * 12) % 36) + 36) % 36 / 36, x = at[0] + 16 + ph * 48 + Math.sin(ph * 6 + i) * 7, y = at[1] - 18 - ph * 74;
      return <text key={i} x={x} y={y} fontFamily={SANS} fontWeight={900} fontSize={22 + ph * 22} fill="#f0f4ff" stroke="#000" strokeWidth={3} paintOrder="stroke" opacity={a * Math.sin(ph * Math.PI)}>{i % 2 ? "z" : "Z"}</text>;
    })}
  </g>
);

// ---------------------------------------------------------------- weather
/** one mild shake per tense peak only: the bolt hitting DISCIPLINE's bridge, and the last-plank catch */
const SHAKES: [number, number, number][] = [[D_HIT, 9, 16], [CATCH, 6, 12]];
const shakeV = (t: number): V => {
  for (const [f0, amp, dur] of SHAKES) {
    const u = (t - f0) / dur;
    if (u < 0 || u > 1) continue;
    const a = amp * (1 - u) * (1 - u);
    return [Math.sin(t * 2.9) * a, Math.cos(t * 3.7) * a * 0.7];
  }
  return [0, 0];
};

// ---------------------------------------------------------------- draw a figure (+ carried plank)
const Figure: React.FC<{ f: Fig }> = ({ f }) => (
  <g>
    <Hero x={f.x} y={f.y} pose={f.pose} s={S} flip={f.flip} rot={f.rot ?? 0} opacity={f.op ?? 1} look={f.look} shadow={f.rot ? 0 : 0.3}
      hold={(j) => (<>{f.dirt && <Dirt j={j} />}{f.hammer && <HammerProp j={j} />}</>)} />
    {f.plankAt && <Plank x={f.plankAt[0]} y={f.plankAt[1]} rot={f.plankRot ?? 0} />}
  </g>
);

// ---------------------------------------------------------------- the abyss shaft, blood, shards, the winner's light
const drawDrop = (q: Particle) => <ellipse cx={q.x} cy={q.y} rx={3 * q.s} ry={4 * q.s} fill="#b8231c" opacity={q.a} />;
/** the deep shaft under a lane: jagged rock walls going down, darkness, optionally a row of sharp wooden stakes at the bottom */
const Shaft: React.FC<{ G: number; depth: number; stakes?: boolean; stain?: number; stainX?: number }> = ({ G, depth, stakes, stain = 0, stainX = 0 }) => {
  const B = G + depth, n = 14;
  let lw = `M0 ${G} L${EDGE_L} ${G}`, rw = `M1080 ${G} L${EDGE_R} ${G}`;
  for (let i = 1; i <= n; i++) {
    const y = G + (depth + 120) * (i / n);
    lw += ` L${(EDGE_L + (hash(i * 3.7) - 0.5) * 40 - (i % 2) * 10).toFixed(1)} ${y.toFixed(1)}`;
    rw += ` L${(EDGE_R + (hash(i * 5.3) - 0.5) * 40 + (i % 2) * 10).toFixed(1)} ${y.toFixed(1)}`;
  }
  lw += ` L0 ${B + 120} Z`; rw += ` L1080 ${B + 120} Z`;
  const strata = (x0: number, x1: number) => {
    let d = '';
    for (let k = 1; k < 26; k++) {
      const y = G + k * ((depth + 100) / 26), xa = x0 + hash(k * 1.3 + x0) * 60, xb = x1 - hash(k * 2.1 + x0) * 60;
      d += ` M${xa.toFixed(0)} ${y.toFixed(0)} l${((xb - xa) * 0.5).toFixed(0)} ${((hash(k * 3.9) - 0.5) * 14).toFixed(0)} L${xb.toFixed(0)} ${(y + (hash(k * 4.7) - 0.5) * 10).toFixed(0)}`;
    }
    return <path d={d} stroke="#0c0c0e" strokeWidth={2.2} fill="none" opacity={0.8} />;
  };
  const st: React.ReactNode[] = [];
  if (stakes) for (let x = 276, k = 0; x < 850; x += 30, k++) {
    const h = 58 + hash(k * 2.9) * 34, near = Math.abs(x - stainX) < 50;
    st.push(
      <g key={k}>
        <path d={`M${x - 10} ${B} L${x - 3} ${B - h + 10} L${x} ${B - h} L${x + 3} ${B - h + 10} L${x + 10} ${B} Z`} fill="#7c6e5b" stroke={INK} strokeWidth={2} />
        <path d={`M${x - 2} ${B - h + 14} L${x - 3} ${B - 8}`} stroke="#5d5244" strokeWidth={1.2} />
        {near && stain > 0 && <path d={`M${x - 3} ${B - h + 9} L${x} ${B - h + 1} L${x + 3} ${B - h + 9} L${x + 2} ${B - h + 22} L${x - 1} ${B - h + 16} Z`} fill="#b8231c" opacity={stain} />}
      </g>,
    );
  }
  return (
    <g>
      <rect x={EDGE_L - 30} y={G + 14} width={EDGE_R - EDGE_L + 60} height={depth + 106} fill="url(#gapShaftMid)" />
      <path d={lw} fill="url(#gapWall)" stroke={INK} strokeWidth={2} />{strata(0, EDGE_L)}
      <path d={rw} fill="url(#gapWall)" stroke={INK} strokeWidth={2} />{strata(EDGE_R, 1080)}
      {stakes && <ellipse cx={560} cy={B - 30} rx={340} ry={90} fill="url(#gapStakeLight)" />}
      {stakes && <rect x={EDGE_L - 30} y={B} width={EDGE_R - EDGE_L + 60} height={420} fill="#08080a" />}
      {st}
    </g>
  );
};
/** splinters of the plank the bolt shattered */
const Shards: React.FC<{ t: number }> = ({ t }) => {
  const dt = t - D_HIT, G = gnd(D_L), out: React.ReactNode[] = [];
  for (let i = 0; i < 6; i++) {
    const vx = (hash(i * 4.4) - 0.5) * 7, vy = -4 - hash(i * 2.2) * 5, x = HOLE_X + 12 + vx * dt, y = G + vy * dt + 0.6 * dt * dt;
    out.push(<rect key={i} x={x - 4} y={y - 7} width={7 + hash(i) * 5} height={13} fill="#9a8f80" stroke={INK} strokeWidth={1.4} transform={`rotate(${(hash(i * 7.1) - 0.5) * 60 * dt} ${x} ${y})`} opacity={1 - clamp((dt - 18) / 14)} />);
  }
  return (
    <g>
      {out}
      {dt < 8 && <circle cx={HOLE_X + 12} cy={G} r={lerp(8, 70, dt / 8)} fill="none" stroke="#dfe9ff" strokeWidth={4} opacity={1 - dt / 8} />}
      <Particles f={t} f0={D_HIT} n={14} at={[HOLE_X + 12, G]} seed={29} speed={[6, 15]} cone={360} gravity={0.4} drag={0.9} life={[8, 16]} spin={0} draw={drawSpark} />
    </g>
  );
};
/** the winner's light: his lane brightens gold, slow rays + a big glow behind him, gold motes rising off his bridge */
const WinnerLight: React.FC<{ t: number; a: number; at: V; G: number; T: number }> = ({ t, a, at, G, T }) => {
  const rays: React.ReactNode[] = [];
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * 360 + t * 0.6, r = 320, w = 9;
    rays.push(<polygon key={i} points={`0,0 ${r},${-w} ${r},${w}`} transform={`rotate(${ang.toFixed(1)})`} fill={GOLD} opacity={i % 2 ? 0.12 : 0.2} />);
  }
  const motes: React.ReactNode[] = [];
  for (let i = 0; i < 28; i++) {
    const x = EDGE_L + hash(i * 3.3) * (EDGE_R - EDGE_L), life = 60, ph = ((t - CLICK) * (0.8 + hash(i) * 0.6) + hash(i * 9.1) * life) % life, y = G - 4 - ph * 2.6;
    motes.push(<circle key={i} cx={x + Math.sin((t + i * 13) * 0.08) * 6} cy={y} r={2 + hash(i * 5.7) * 2.5} fill="#ffe08a" opacity={Math.sin((ph / life) * Math.PI) * 0.9} />);
  }
  return (
    <g opacity={a}>
      <rect x={0} y={T} width={1080} height={G - T} fill="url(#gapWinSky)" />
      <g transform={`translate(${at[0].toFixed(1)} ${at[1].toFixed(1)})`} style={{ mixBlendMode: "screen" }}>{rays}</g>
      <circle cx={at[0]} cy={at[1]} r={190} fill="url(#gapFlagGlow)" />
      <rect x={EDGE_L} y={G - 6} width={EDGE_R - EDGE_L} height={8} fill={GOLD} opacity={0.55} style={{ filter: "drop-shadow(0 0 16px #e8b040)" }} />
      {motes}
    </g>
  );
};

// ---------------------------------------------------------------- the scene
const SHADOW_LOOK: HeroLook = { body: "#050507", far: "#050507", ink: "#050507", glow: 0 };
export const GapScene: React.FC<{ t: number }> = ({ t }) => {
  const cam = camera(t), sh = shakeV(t), tilt = 320 * ease.inOut(clamp((t - TILT0) / (TILT1 - TILT0)));
  const dim = 1 - 0.45 * sm(END_TXT, END_TXT + 14, t);
  // TALENT's fall: the camera follows him down his shaft (the lanes below give way to the shaft), then rises back
  const shaftT = sm(510, 518, t) * (1 - sm(584, 598, t)), dollyT = 1040 * sm(524, 562, t) * (1 - sm(576, 598, t));
  // the bolt on DISCIPLINE's bridge: the camera dips below his lane to show the drop under his one-hand hang
  const shaftD = sm(D_HIT + 1, D_HIT + 8, t) * (1 - sm(762, 778, t)), dollyD = 230 * sm(D_HIT + 2, D_HIT + 14, t) * (1 - sm(758, 778, t));
  // the last-plank catch: same dip below his lane so the falling plank and his reaching hand stay in frame
  const shaftC = sm(SLIP - 4, SLIP + 3, t) * (1 - sm(1000, 1008, t)), dollyC = 150 * sm(SLIP - 4, SLIP + 8, t) * (1 - sm(998, 1008, t));
  const dolly = dollyT + dollyD + dollyC;
  /** the winner glows from the click on; the others dim */
  const win = sm(CLICK, CLICK + 16, t);
  const laneOp = (l: number) => {
    if (l === 4) return (1 - shaftT) * (1 - Math.max(shaftD, shaftC));
    let o = dim * (l === T_L ? 1 - sm(TILT0 + 10, TILT0 + 40, t) : 1 - shaftT);
    if (l !== D_L) o *= 1 - 0.42 * win;
    return o;
  };
  const scrY = (y: number) => (y - cam.py) * cam.z + cam.py + sh[1] - tilt - dolly;
  const st = storm(t);
  // time-lapse sky + weather light
  const LP = lapseAt(t);
  const sky: LapseSky = LP ? { p: (t - LP.a) / (LP.b - LP.a), cycles: 3, env: lapseEnv(t, LP) } : { p: 0, cycles: 3, env: 0 };
  const lift = dayLift(sky);
  const bolt = strikeFlash(t), flash = bolt.a, sheet = sheetFlash(t);
  const sheetX = (SHEETS.find((s) => t >= s.f && t < s.f + 15) ?? SHEETS[0]).x;
  const rI = rainI(t), wet = Math.max(st, t >= 420 && t < 606 ? 0.45 : 0);
  const shadowA = flash * 0.85;
  const vf = dVisF(t);

  const shadowOf = (f: Fig, key: string) => {
    if (shadowA < 0.04 || (f.op ?? 1) < 0.3) return null;
    const dir = Math.sign(f.x - bolt.x) || 1, dx = dir * lerp(18, 40, clamp(Math.abs(f.x - bolt.x) / 500));
    return <Hero key={key} x={f.x + dx} y={f.y - 5} pose={f.pose} s={S} flip={f.flip} rot={f.rot ?? 0} opacity={shadowA} look={SHADOW_LOOK} shadow={0} />;
  };
  const bridgeShadow = (G: number, x1: number, key: string) => {
    if (shadowA < 0.04 || x1 <= EDGE_L) return null;
    const dx = Math.sign((EDGE_L + x1) / 2 - bolt.x) * 26;
    return <rect key={key} x={EDGE_L + dx} y={G + 16} width={x1 - EDGE_L} height={18} fill="#050507" opacity={shadowA * 0.9} />;
  };
  const onSurface = (l: number) => (x: number) =>
    x < EDGE_L - 4 || x > EDGE_R + 4 || (l === D_L && x < EDGE_L + dVis(t) * PW) || (l === M_L && t < SNAP && x < EDGE_L + mCount(t) * 16);

  const laneBody = (l: number) => {
    const G = gnd(l), out: React.ReactNode[] = [];
    out.push(<Cliffs key="c" l={l} />);
    // lightning lights the abyss behind the bridges (so they can throw shadows on it)
    if (flash + sheet > 0.02) out.push(<rect key="lit" x={EDGE_L - 20} y={G} width={EDGE_R - EDGE_L + 40} height={LANE_H - GY + 4} fill="url(#gapAbyssLit)" opacity={flash * 0.8 + sheet * 0.12} />);
    out.push(<Mist key="mist" t={t} G={G} a={0.55 * st + 0.25 * (wet - st)} seed={l * 7} />);
    out.push(<Pile key="p" l={l} />);
    let flagNode: React.ReactNode = <Flag key="f" x={FLAG_X} yb={G} t={t + l * 17} wave={1 + st * 2.5} />;
    let hamFront: React.ReactNode = null;
    if (l === E_L) out.push(<Rock key="r" x={E_HOME - 4} G={G} />);
    if (l === M_L) {
      const n = mCount(t), tip = mPlank(Math.max(0, Math.min(19, n - 1)), t);
      if (t < SNAP) out.push(bridgeShadow(G, tip.x + 20, "bs"));
      if (t < SNAP && n > 0) out.push(<line key="st" x1={EDGE_L - 6} y1={G + 15} x2={tip.x + 16} y2={tip.y + 15} stroke="#3b3631" strokeWidth={6} strokeLinecap="round" />);
      for (let i = 0; i < 20; i++) {
        const p = mPlank(i, t);
        if (!p.on || p.op <= 0) continue;
        out.push(<Plank key={`m${i}`} x={p.x} y={p.y} rot={p.rot} bent={hash(i * 5.5) > 0.45} op={p.op} />);
      }
      if (t >= 228) {
        const a = mPlank(1, t), b = mPlank(13, t), hop = (t >= SNAP ? 1 - clamp((t - SNAP - 10) / 10) : 1) * sm(228, 238, t);
        if (hop > 0) {
          const ya = a.y, yb = b.y, sw = Math.sin(t * 0.08) * 3;
          out.push(
            <g key="ham" opacity={hop}>
              <line x1={HAM_A} y1={ya} x2={HAM_A} y2={ya - 92} stroke={INK} strokeWidth={9} /><line x1={HAM_A} y1={ya} x2={HAM_A} y2={ya - 92} stroke="#8f8577" strokeWidth={5} />
              <line x1={HAM_B} y1={yb} x2={HAM_B} y2={yb - 92} stroke={INK} strokeWidth={9} /><line x1={HAM_B} y1={yb} x2={HAM_B} y2={yb - 92} stroke="#8f8577" strokeWidth={5} />
              <path d={`M${HAM_A} ${ya - 86} Q${(HAM_A + HAM_B) / 2 + sw} ${(ya + yb) / 2 - 6} ${HAM_B} ${yb - 86}`} fill="none" stroke="#d6d6d6" strokeWidth={6} />
            </g>,
          );
          const mx = (HAM_A + HAM_B) / 2 + sw;
          hamFront = (
            <g key="hamf" opacity={hop}>
              <path d={`M${HAM_A} ${ya - 86} Q${mx} ${(ya + yb) / 2 - 6} ${HAM_B} ${yb - 86} Q${mx} ${(ya + yb) / 2 - 40} ${HAM_A} ${ya - 86} Z`} fill="#8a8a8e" stroke={INK} strokeWidth={2.5} />
              <path d={`M${HAM_A + 24} ${ya - 74} Q${mx} ${(ya + yb) / 2 - 18} ${HAM_B - 24} ${yb - 74}`} fill="none" stroke="#c8c8c8" strokeWidth={2.5} strokeDasharray="7 6" />
            </g>
          );
        }
      }
    }
    if (l === D_L) {
      const v = dVis(t), front = t >= CLICK ? lerp(-2, 26, ease.out((t - CLICK) / 18)) : -10;
      out.push(bridgeShadow(G, EDGE_L + v * PW, "bs"));
      if (v > 0) out.push(<line key="st" x1={EDGE_L - 6} y1={G + 15} x2={EDGE_L + v * PW - 4} y2={G + dSway(v - 1, t, 19) + 15} stroke={t >= CLICK ? "#6b5420" : "#3b3631"} strokeWidth={6} strokeLinecap="round" />);
      for (let i = 0; i < v; i++) {
        const g = t >= CLICK ? clamp(front - i) * (0.55 + 0.45 * (1 - clamp((t - CLICK - 6 - i * 0.7) / 30))) : 0;
        const pop = clamp((vf - i) / 0.45); // time-lapse: the newest plank drops in
        if (i === HOLE && t >= D_HIT && t < D_FIX) continue; // shattered by the bolt, replaced at D_FIX
        out.push(<Plank key={`d${i}`} x={EDGE_L + i * PW + 1} y={G + dSway(i, t, 19) - (1 - ease.out(pop)) * 18} gold={g} op={0.3 + 0.7 * pop} />);
        if (LP && pop < 1) out.push(<circle key={`dp${i}`} cx={EDGE_L + i * PW + 13} cy={G - 4} r={lerp(6, 26, pop)} fill="none" stroke="#ffffff" strokeWidth={2} opacity={0.7 * (1 - pop)} />);
      }
      if (t >= CLICK && t < CLICK + 30) {
        const fx = EDGE_L + clamp(front, 0, 24) * PW, a = 1 - clamp((t - CLICK - 18) / 12);
        out.push(<circle key="sweep" cx={fx} cy={G} r={70} fill="url(#gapFlagGlow)" opacity={a} />);
        out.push(<circle key="click" cx={EDGE_R - 12} cy={G} r={lerp(10, 90, ease.out((t - CLICK) / 12))} fill="none" stroke="#fff3c4" strokeWidth={5} opacity={1 - clamp((t - CLICK) / 12)} />);
      }
      if (t >= CLICK) out.push(<rect key="gl" x={EDGE_L} y={G - 3} width={(EDGE_R - EDGE_L) * clamp(front / 24)} height={4} fill={GOLD} opacity={0.8} style={{ filter: "drop-shadow(0 0 10px #e8b040)" }} />);
      if (t >= 1036) {
        const f = discipline(t), j = solvePose(f.pose), h = worldPt(f, j.wN), lift = sm(1038, 1047, t);
        flagNode = <Flag key="f" x={lerp(FLAG_X, h[0], lift)} yb={lerp(G, h[1] + 90, lift)} t={t} wave={1 + lift} len={lerp(160, 130, lift)} />;
      }
    }
    out.push(flagNode);
    let fig: Fig | null = l === T_L ? talent(t) : l === M_L ? motivation(t) : l === E_L ? excuses(t) : l === D_L ? discipline(t) : null;
    if (l === T_L && (t >= 510 || (fig?.op ?? 1) <= 0)) fig = null;
    if (l === D_L && ((t >= D_HIT && t < 770) || (t >= SLIP - 6 && t < CLICK))) fig = null; // drawn above the shaft instead
    if (fig && l === D_L && win > 0) {
      fig = { ...fig, look: { glow: lerp(0.45, 1, win), glowColor: "#ffc94d", body: "#fffaf0" } };
      // the winner's light: lane brightens, rays + motes + a big gold glow behind him
      const j = solvePose(fig.pose), c = worldPt(fig, j.sh);
      out.push(<WinnerLight key="win" t={t} a={win} at={c} G={G} T={top(l)} />);
    }
    if (fig) out.push(shadowOf(fig, "shadow"));
    // DISCIPLINE's fast loop leaves smear ghosts during a time-lapse
    if (l === D_L && LP && sky.env > 0.3) for (const k of [2, 1]) out.push(<g key={`gh${k}`} opacity={0.14 * k * sky.env}><Figure f={discipline(t - k * 0.8)} /></g>);
    const hanging = l === M_L && t >= SNAP && t < 824;
    const late = l === D_L && t >= SLIP - 6 && t < CLICK; // the slipping plank + his lunge stay above the dark of the gap
    if (fig && !hanging && !late) out.push(<Figure key="fig" f={fig} />);
    if (hamFront && t < 428) out.push(hamFront);
    if (l === M_L && fig && t >= 232 && t < 426) {
      const w = sm(232, 242, t) * (1 - sm(420, 426, t)) * (1 - sm(250, 256, t) * (1 - sm(298, 306, t)));
      if (w > 0.01) out.push(<Zzz key="zzz" t={t} at={worldPt(fig, solvePose(fig.pose).head)} a={w} />);
    }
    out.push(<rect key="dark" x={EDGE_L - 30} y={G + 18} width={EDGE_R - EDGE_L + 60} height={LANE_H - GY - 18 + 4} fill="url(#gapDark)" />);
    if (fig && hanging) out.push(<Figure key="fig" f={fig} />);
    if (fig && late) {
      if (fig.plankAt) out.push(<circle key="pg" cx={fig.plankAt[0] + PLW / 2} cy={fig.plankAt[1] + 4} r={30} fill="url(#gapSunGlow)" />);
      out.push(<Figure key="fig" f={fig} />);
    }
    out.push(<Splashes key="spl" t={t} G={G} I={wet} onSurface={onSurface(l)} seed={l + 1} />);
    return out;
  };
  const counts = [0, mCount(t), 0, dCount(t), 0];

  // DAY header: rolls fast through the numbers in a lapse (scale pulse + vertical smear), pops when it lands
  const header = (() => {
    const d = DAY(t), landed = LAPSES.find((L) => t >= L.b && t < L.b + 12);
    const speed = LP ? Math.sin(Math.PI * clamp((t - LP.a) / (LP.b - LP.a))) : 0;
    const pop = landed ? 1 + 0.2 * (1 - ease.out((t - landed.b) / 10)) : 1;
    const sc = LP ? 1 + 0.08 * speed + 0.025 * Math.sin(t * 2.4) : pop;
    return (
      <g transform={`translate(540 422) scale(${sc.toFixed(3)} ${(sc * (1 + 0.12 * speed)).toFixed(3)})`}>
        {speed > 0.05 && [-1, 1].map((k) => (
          <text key={k} x={0} y={k * 12} textAnchor="middle" fontFamily={COND} fontSize={84} letterSpacing={4} fill={WHITE} opacity={0.18 * speed}>DAY {DAY(t - k * 1.2)}</text>
        ))}
        <text x={0} y={0} textAnchor="middle" fontFamily={COND} fontSize={84} letterSpacing={4} fill={WHITE}>DAY {d}</text>
      </g>
    );
  })();

  return (
    <g>
      <defs>
        <SkyDefs />
        <linearGradient id="gapWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a4a50" /><stop offset="0.25" stopColor="#2a2a2f" /><stop offset="1" stopColor="#0b0b0c" /></linearGradient>
        <linearGradient id="gapShaftMid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#101014" /><stop offset="0.6" stopColor="#050506" /><stop offset="1" stopColor="#141416" /></linearGradient>
        <linearGradient id="gapWinSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={GOLD} stopOpacity={0} /><stop offset="1" stopColor={GOLD} stopOpacity={0.26} /></linearGradient>
        <radialGradient id="gapStakeLight"><stop offset="0" stopColor="#8a8f9c" stopOpacity={0.45} /><stop offset="1" stopColor="#8a8f9c" stopOpacity={0} /></radialGradient>
        <linearGradient id="gapAbyss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#17171c" /><stop offset="1" stopColor="#000" /></linearGradient>
        <linearGradient id="gapRockShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6a6a70" stopOpacity={0.55} /><stop offset="0.5" stopColor="#1c1c1f" stopOpacity={0.75} /><stop offset="1" stopColor="#000" stopOpacity={0.97} /></linearGradient>
        <linearGradient id="gapDark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0} /><stop offset="0.7" stopColor="#000" stopOpacity={0.9} /><stop offset="1" stopColor="#000" stopOpacity={1} /></linearGradient>
        <linearGradient id="gapHudFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" /><stop offset="1" stopColor="#000" stopOpacity={0} /></linearGradient>
        <radialGradient id="gapFlagGlow"><stop offset="0" stopColor={GOLD} stopOpacity={0.55} /><stop offset="0.45" stopColor={GOLD} stopOpacity={0.18} /><stop offset="1" stopColor={GOLD} stopOpacity={0} /></radialGradient>
        {[0, 1, 2, 3, 4].map((l) => (
          <clipPath key={l} id={`gapLane${l}`}><rect x={-200} y={-3000} width={1480} height={top(l) + LANE_H + 3000} /></clipPath>
        ))}
      </defs>

      {/* ---- backdrop: time-lapse day lift, lightning-lit sky, sheet glow, sun/moon, clouds */}
      {lift > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill="#3a3c44" opacity={lift * 0.6} />}
      {flash > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill="#aebbd6" opacity={flash * 0.6} />}
      {sheet > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill="#4b5469" opacity={sheet * 0.14} />}
      <SheetGlow a={sheet} x={sheetX} />
      <SunMoon s={sky} />
      <Clouds t={t} lit={flash} sheet={sheet} sheetX={sheetX} />

      {/* ---- the world (camera: push, the storm shake, the final tilt) */}
      <g transform={`translate(${sh[0].toFixed(2)} ${(sh[1] - tilt - dolly).toFixed(2)}) translate(540 ${cam.py.toFixed(1)}) scale(${cam.z.toFixed(4)}) translate(-540 ${(-cam.py).toFixed(1)})`}>
        {[0, 1, 2, 3, 4].map((l) => (
          <g key={l} opacity={laneOp(l)}>
            <line x1={0} y1={top(l)} x2={1080} y2={top(l)} stroke="#2c2c30" strokeWidth={2} />
            <g clipPath={`url(#gapLane${l})`}>{laneBody(l)}</g>
          </g>
        ))}
        {t >= BURST - 1 && t < BURST + 60 && (() => {
          const f = discipline(t), j = solvePose(f.pose), h = worldPt(f, j.wN), at: V = [h[0] + 46, h[1] - 14];
          return (
            <g>
              {[0, 1, 2].map((i) => {
                const u = (t - BURST - i * 5) / 26;
                if (u < 0 || u > 1) return null;
                return <circle key={i} cx={at[0]} cy={at[1]} r={lerp(14, 160, ease.out(u))} fill="none" stroke={GOLD} strokeWidth={7 * (1 - u * 0.6)} opacity={(1 - u) * 0.9} />;
              })}
              <circle cx={at[0]} cy={at[1]} r={160} fill="url(#gapFlagGlow)" opacity={1 - clamp((t - BURST) / 40)} />
              <Particles f={t} f0={BURST} n={26} at={at} seed={7} speed={[8, 20]} cone={360} gravity={0.35} drag={0.9} life={[14, 26]} spin={0} draw={drawSpark} />
            </g>
          );
        })()}
        {/* TALENT's shaft: rock walls, darkness, the stakes at the bottom */}
        {shaftT > 0.01 && (
          <g opacity={shaftT}>
            <Shaft G={gnd(T_L)} depth={T_DEPTH} stakes stain={t >= T_IMPACT ? sm(T_IMPACT, T_IMPACT + 6, t) : 0} stainX={T_IMPACT_X} />
            {t >= 510 && t < 600 && <Figure f={talent(t)} />}
            {t >= T_IMPACT && t < T_IMPACT + 30 && (
              <g>
                <circle cx={T_IMPACT_X - 30} cy={gnd(T_L) + T_DEPTH - 76} r={lerp(14, 150, ease.out((t - T_IMPACT) / 14))} fill="none" stroke={RED} strokeWidth={6 * (1 - clamp((t - T_IMPACT) / 14)) + 1} opacity={1 - clamp((t - T_IMPACT) / 14)} />
                <Particles f={t} f0={T_IMPACT} n={16} at={[T_IMPACT_X - 30, gnd(T_L) + T_DEPTH - 80]} seed={13} speed={[4, 11]} dir={0} cone={120} gravity={0.7} drag={0.97} life={[14, 24]} spin={0} draw={drawDrop} />
              </g>
            )}
          </g>
        )}
        {/* the drop under DISCIPLINE while he hangs one-handed */}
        {Math.max(shaftD, shaftC) > 0.01 && <g opacity={Math.max(shaftD, shaftC)}><Shaft G={gnd(D_L)} depth={620} /></g>}
        {((t >= D_HIT && t < 770) || (t >= SLIP - 6 && t < CLICK)) && (() => { const f = discipline(t); return <g>{f.plankAt && t >= SLIP && <circle cx={f.plankAt[0] + PLW / 2} cy={f.plankAt[1] + 4} r={34} fill="url(#gapSunGlow)" />}<Figure f={f} /></g>; })()}
        {t >= D_HIT && t < D_HIT + 34 && <Shards t={t} />}
        {LINES.filter((l) => l.screenY === undefined).map((l, i) => <Bubble key={i} l={l} t={t} />)}
      </g>
      {/* ---- lane labels + counters: follow the lanes vertically but never scale (always on screen, always readable) */}
      <g>
        {[0, 1, 2, 3, 4].map((l) => (
          <g key={l} opacity={laneOp(l)} transform={`translate(${sh[0].toFixed(2)} ${(scrY(top(l)) - top(l)).toFixed(2)})`}>
            <LaneHud l={l} count={counts[l]} gold={l === D_L && t >= CLICK ? 1 : 0} t={t} out={l === T_L ? sm(592, 600, t) : 0} />
          </g>
        ))}
      </g>

      {/* ---- screen-fixed thought lines (TALENT's last words while he falls down the shaft) */}
      {LINES.filter((l) => l.screenY !== undefined).map((l, i) => <Bubble key={i} l={l} t={t} />)}
      {/* ---- light over the lanes: time-lapse sweep, rain, bolts, the flash */}
      <Sweep s={sky} />
      <Rain t={t} I={rI} storm={st} />
      <Bolts t={t} />
      {flash + sheet > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill="#eef3ff" opacity={flash * 0.22 + sheet * 0.05} />}

      {/* ---- final question over the empty YOU lane */}
      {t >= END_TXT && (() => {
        const u = ease.out(clamp((t - END_TXT) / 10));
        return (
          <g opacity={u} transform={`translate(515 1745) scale(${lerp(0.9, 1, u)})`}>
            <text x={0} y={0} textAnchor="middle" fontFamily={COND} fontSize={96} letterSpacing={3} stroke="#000" strokeWidth={12} paintOrder="stroke" strokeLinejoin="round">
              <tspan fill={WHITE}>WHICH ONE ARE </tspan><tspan fill={GOLD}>YOU?</tspan>
            </text>
          </g>
        );
      })()}

      {/* ---- HUD: the pinned question + the day header (black backing hides the top lane during the tilt) */}
      <rect x={0} y={0} width={1080} height={440} fill="#000" />
      <rect x={0} y={440} width={1080} height={60} fill="url(#gapHudFade)" />
      <text x={540} y={316} textAnchor="middle" fontFamily={COND} fontSize={92} letterSpacing={2}>
        <tspan fill={WHITE}>WHO CROSSES THE </tspan><tspan fill={GOLD}>GAP?</tspan>
      </text>
      {header}
    </g>
  );
};
