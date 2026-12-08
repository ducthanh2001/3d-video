// FIREMONEY. CAST-TOP: the FAST lane couple ("ALL AT ONCE"). Pure function of t. Lane-local coords.
// Beats (tl.ts B + PAYDAYS fast): 0-22 at the pile, hurling all the wood into the fire (frame 0 mid-throw) -> back off from the
// heat -> 45-95 he jumps, arms out "WE'RE RICH!", she claps + hops -> 100-150 dance in front of the huge fire -> 165-210 look
// down at the bare ground where the pile was, then at each other, heads drop -> walk to the two ENDS of the log -> 220-285
// sit apart, hugging themselves, shivering, turned away; she turns (228), he turns (236): "WHERE DID IT GO?" -> 285 rush to
// the PAYDAY bundle, hurl it ALL on (305), jump at the flare, slump; second bundle faster + more tired (340), trudge back
// to the log ends -> 372-465 STORM: knees up on the log, curled, heads down, shaking hard, snow piling on -> 480 she drags
// herself... no: she stays on her end, "I'M SO COLD." rocking, reaches the last bundle from the seat, a weak one-hand toss (485);
// he half-rises, one limp arm -> 500-600 apart again, slumped. v4 lines: LET'S CELEBRATE (dance), JUST THIS ONCE (guilty shrug 291),
// WE SHOULD'VE SAVED SOME (he turns toward her side 400, drops his head 428).
import React from "react";
import { V, clamp, ease, lerp, noise1 } from "../../kit/core";
import { armAt } from "../../kit/hero";
import { BENCH, FIRE, GROUND_Y, PILE, Who } from "./tl";
import { AR, Fig, FigId, G_RUN, Gait, H, Ph, PoseX, SCALE, St, at, elb, figJoints, finalize, mover, play, shift } from "./rig";
import { litAt, snowAt, snowKeep } from "./world";

const S = SCALE;
const D2 = Math.PI * 2;
const sit0 = (id: FigId) => (GROUND_Y - BENCH.y) / S[id] + 7; // hip height above the floor when seated (local units)
const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(Math.PI * (t - a) / (b - a)));
const jumpLift = (t: number, t0: number, air: number, h: number) => { const k = (t - t0) / air; return k <= 0 || k >= 1 ? 0 : 4 * h * k * (1 - k); };
/** cold shiver (fast, small) */
const shiv = (t: number, amp: number, seed: number) => amp * (0.65 * Math.sin(t * 2.6 + seed * 1.7) + 0.35 * noise1(t * 1.1, seed + 9));
function stormK(t: number) { return clamp((t - 376) / 30) * (1 - clamp((t - 458) / 10)); }

// ---------------------------------------------------------------- pose library (facing +x)
type SitO = { head?: number; lean?: number; arms?: "hug" | "knees" | "limp" | "open"; shake?: number; knees?: number; seed?: number; talk?: number };
/** seated on the log. knees 0..1 = feet pulled up onto the log (curled ball). */
const P_SIT = (id: FigId, t: number, o: SitO = {}): PoseX => {
  const sd = o.seed ?? 0, hh = sit0(id), b = Math.sin(t * 0.09 + sd), sh = o.shake ?? 0, kn = o.knees ?? 0;
  const sy = shiv(t, 2.2 * sh, sd), sl = shiv(t + 7, 2.6 * sh, sd + 3);
  const fy = lerp(0, -(hh - 9), kn);
  let p: PoseX = {
    hip: [0, -hh + sy * 0.4], lean: 6 + (o.lean ?? 0) + b * 0.8 + sl + 30 * kn, head: (o.head ?? 10) + b + sl * 1.4,
    hN: [52, 116], hF: [44, 120], fN: [lerp(66, 30, kn), fy], fF: [lerp(54, 22, kn), fy], elbow: 1,
    kN: [lerp(110, 50, kn), lerp(-hh + 10, -hh - 100, kn)], kF: [lerp(100, 42, kn), lerp(-hh + 12, -hh - 96, kn)],
  };
  const arms = o.arms ?? "knees", tk = o.talk ?? 0;
  if (arms === "hug") {
    // arms wrapped round the body (forearms across the chest), elbows down-forward; with knees up: round the shins
    const hn: V = kn > 0.5 ? [30, 70] : [22 + sy, 22 + sy], hf: V = kn > 0.5 ? [24, 76] : [26 - sy, 12 - sy];
    p = elb({ ...p, hN: hn, hF: hf, elbow: -1 }, kn > 0.5 ? [52, 28] : [30, 58], kn > 0.5 ? [46, 34] : [28, 54]);
  } else if (arms === "limp") {
    p = { ...p, hN: [36, 118], hF: [30, 122] };
  } else if (arms === "open") {
    // "WHERE DID IT GO?": both forearms up, palms out, pumping on the words
    const pm = Math.sin(t * 0.55 + sd) * 10 * tk;
    p = { ...p, hN: armAt(62 + pm, 62), hF: armAt(38 - pm * 0.5, 74), lean: p.lean + 8 * tk, head: p.head - 18 * tk };
  }
  return p;
};
const STANCE = (w = 24): Pick<PoseX, "fN" | "fF"> => ({ fN: [w, 0], fF: [-w, 0] });
/** standing, holding an armful of wood at the chest */
const P_ARMFUL = (_t: number): PoseX => elb({ hip: [0, -H + 6], lean: 6, head: 4, hN: [36, 40], hF: [40, 34], ...STANCE(22), elbow: 1 }, [14, 66], [18, 64]);
/** wind-up: the armful over the head and behind, chest open, back foot loaded */
const P_WIND = (_t: number): PoseX => ({ hip: [-10, -H + 12], lean: -16, head: -14, hN: [-34, -118], hF: [-22, -124], fN: [40, 0], fF: [-34, 0], elbow: 1 });
/** release: arms flung forward-up, chest over the front foot */
const P_REL = (_t: number): PoseX => ({ hip: [14, -H + 14], lean: 24, head: -10, hN: [126, -44], hF: [118, -58], fN: [46, 0], fF: [-34, -4], elbow: 1 });
/** follow-through: arms dropped forward, bent over the front leg */
const P_FOLLOW = (_t: number): PoseX => ({ hip: [16, -H + 20], lean: 34, head: 4, hN: [70, 96], hF: [60, 100], fN: [46, 0], fF: [-30, -2], elbow: 1 });
/** scoop: knees bent, bent over the pile in front, hands low */
const P_SCOOP = (_t: number, low = 0): PoseX => elb({ hip: [-18, -H + 62 + 14 * low], lean: 58, head: 26, hN: [40, 104 + 16 * low], hF: [28, 110 + 16 * low], fN: [30, 0], fF: [-36, 0], elbow: 1 }, [20, 60], [12, 62]);
/** jump crouch (anticipation / landing) */
const P_CROUCH = (_t: number, deep = 1): PoseX => ({ hip: [-8, -H + 44 * deep], lean: 26 * deep, head: 4, hN: armAt(-46, 34), hF: armAt(-56, 34), fN: [20, 0], fF: [-20, 0], elbow: 1 });
/** arms flung wide (in profile: one forward-up, one back-up), chest out, head up */
const P_WIDE = (_t: number, up = 0): PoseX => ({ hip: [0, -H + 2], lean: -9, head: -22 - 6 * up, hN: armAt(118 + 30 * up, 6), hF: armAt(-118 - 30 * up, -6), fN: [18, 0], fF: [-18, 0], elbow: 1 });
/** airborne joy: legs tucked a little */
const P_AIR = (_t: number, up = 1): PoseX => ({ hip: [0, -H + 4], lean: -8, head: -22, hN: armAt(118 + 36 * up, 4), hF: armAt(-118 - 36 * up, -4), fN: [26, -34], fF: [-18, -48], elbow: 1, kN: [60, -120], kF: [30, -130] });
/** clap: hands meet in front of the chest every 9 f */
const P_CLAP = (t: number, seed = 0): PoseX => {
  const c = 0.5 + 0.5 * Math.cos((t + seed) * D2 / 9);
  const b = Math.sin(t * 0.3 + seed);
  return elb({ hip: [0, -H + 6 + b], lean: -2, head: -14, hN: [lerp(78, 58, c), lerp(30, 46, c)], hF: [lerp(34, 56, c), lerp(64, 48, c)], ...STANCE(18), elbow: 1 }, [18, 64], [8, 66]);
};
/** dance: bouncing steps, arms waving overhead */
const P_DANCE = (t: number, seed = 0): PoseX => {
  const ph = (t + seed) / 11, c = Math.sin(ph * Math.PI), up = Math.abs(c);
  return {
    hip: [5 * c, -H + 16 - 12 * up], lean: -5 + 9 * c, head: -16 + 7 * c,
    hN: armAt(158 + 20 * c, 22 - 10 * c), hF: armAt(-150 + 22 * c, -22),
    fN: [20 + 10 * c, -26 * Math.max(0, c)], fF: [-20 + 10 * c, -26 * Math.max(0, -c)], elbow: 1,
  };
};
/** after dancing: panting, hands on hips */
const P_PANT = (t: number, seed = 0): PoseX => { const b = Math.sin(t * 0.35 + seed); return elb({ hip: [0, -H + 4 + b * 1.5], lean: 8 + b * 1.5, head: 6 + b, hN: [26, 104], hF: [-2, 106], ...STANCE(20), elbow: 1 }, [40, 52], [-26, 50]); };
/** stare down at the ground in front (where the pile was): leaning in, arms hanging, still */
const P_STARE = (t: number, look: number, seed = 0): PoseX => {
  const b = Math.sin(t * 0.08 + seed);
  return { hip: [0, -H + 4], lean: lerp(4, 16, look), head: lerp(0, 44, look) + b, hN: [lerp(10, 22, look), AR - 8], hF: [lerp(-4, 8, look), AR - 8], ...STANCE(17), elbow: 1 };
};
/** heads dropped, shoulders slumped */
const P_DROP = (t: number, seed = 0, deep = 1): PoseX => { const b = Math.sin(t * 0.08 + seed); return { hip: [0, -H + 9], lean: 12 + 8 * deep + b, head: 26 + 22 * deep + b * 2, hN: [10, AR - 2], hF: [2, AR - 2], ...STANCE(13), elbow: 1 }; };
/** standing in the cold, hugging self, shaking */
const P_HUGSTAND = (t: number, seed = 0, amp = 1): PoseX => {
  const s = shiv(t, 2.4 * amp, seed);
  return elb({ hip: [0, -H + 12 + s * 0.5], lean: 14 + s, head: 30 + s * 1.6, hN: [22 + s, 22], hF: [26 - s, 12], fN: [12, 0], fF: [-12, 0], elbow: -1 }, [30, 58], [28, 54]);
};
/** "JUST THIS ONCE.": a guilty shrug, palms up, head tilted, a little sway */
const P_GUILTY = (t: number): PoseX => { const s = Math.sin(t * 0.4); return { hip: [-2, -H + 2], lean: -5 + s, head: 18 + 5 * s, hN: armAt(30, 86), hF: armAt(10, 98), ...STANCE(14), elbow: 1 }; };
/** looking up (a bundle falling from above) */
const P_LOOKUP = (_t: number): PoseX => ({ hip: [0, -H + 6], lean: -6, head: -34, hN: armAt(14, 20), hF: armAt(-10, 18), ...STANCE(16), elbow: 1 });

// gaits
const G_TRUDGE: Gait = { L: 92, duty: 0.62, lift: 12, bob: 3, lean: 16, head: 36, arm: 8, bend: 14, drop: 8 };
const G_JOY: Gait = { ...G_RUN, lean: 10, head: -12, arm: 50 };

// ---------------------------------------------------------------- phase helpers
const hold = (x: number, flip: boolean, pf: (t: number) => PoseX, id: FigId) => at(x, flip, pf, S[id]);
/** jump in place: lift the whole pose */
const jump = (x: number, flip: boolean, t0: number, air: number, h: number, pf: (t: number) => PoseX) =>
  (t: number): St => ({ x, flip, pose: shift(pf(t), [0, -jumpLift(t, t0, air, h)]) });
const hops = (x: number, flip: boolean, pf: (t: number) => PoseX, period: number, h: number, t0: number) =>
  (t: number): St => ({ x, flip, pose: shift(pf(t), [0, -h * Math.pow(Math.max(0, Math.sin((t - t0) * Math.PI / period)), 1.5)]) });
const danceSt = (cx: number, flip: boolean, seed: number) => (t: number): St => ({ x: cx + 26 * Math.sin((t + seed) / 13), flip, pose: P_DANCE(t, seed), depth: -0.35 });

// spots (lane-local x)
const X = {
  manPile: PILE.x - 92, womanPile: PILE.x + 84,        // either side of the woodpile
  manJoy: PILE.x - 70, womanJoy: PILE.x + 48,           // stepped back from the heat, between the log end and the fire
  manDance: FIRE.x - 300, womanDance: FIRE.x - 150,      // dancing just left of the big fire
  manEnd: BENCH.x0 + 16, womanEnd: BENCH.x1 - 14,        // the two ENDS of the log
  womanLob: PILE.x - 42,
};

// ---------------------------------------------------------------- the man
const sM = S.man;
const MAN: Ph[] = [
  [-8, hold(X.manPile, false, P_WIND, "man")],
  [-3, hold(X.manPile, false, P_REL, "man"), 6],                       // frame 0: mid-throw, release ~2
  [4, hold(X.manPile, false, P_FOLLOW, "man"), 4],
  [8, hold(X.manPile, false, (t) => P_SCOOP(t), "man"), 5],
  [13, hold(X.manPile, false, P_ARMFUL, "man"), 3],
  [15, hold(X.manPile, false, P_WIND, "man"), 3],
  [18, hold(X.manPile, false, P_REL, "man"), 3],                        // release ~20
  [21, hold(X.manPile, false, P_FOLLOW, "man"), 4],
  [26, mover(26, 42, X.manPile, X.manJoy, G_JOY, true, sM), 4],         // back off from the roaring fire
  [42, hold(X.manJoy, false, (t) => P_WIDE(t, 0.2), "man"), 4],
  [45, hold(X.manJoy, false, (t) => P_CROUCH(t, 1), "man"), 4],         // anticipation
  [49, jump(X.manJoy, false, 49, 13, 46, (t) => P_AIR(t, 1)), 2],       // WE'RE RICH! (bubble 50)
  [62, hold(X.manJoy, false, (t) => P_CROUCH(t, 0.7), "man"), 2],
  [65, hold(X.manJoy, false, (t) => P_WIDE(t, 0.6), "man"), 3],
  [69, hold(X.manJoy, false, (t) => P_CROUCH(t, 0.8), "man"), 3],
  [72, jump(X.manJoy, false, 72, 12, 36, (t) => P_AIR(t, 1)), 2],
  [84, hold(X.manJoy, false, (t) => P_CROUCH(t, 0.5), "man"), 2],
  [87, hops(X.manJoy, false, (t) => P_WIDE(t, 0.9 + 0.1 * Math.sin(t * 0.5)), 6, 8, 87), 4],
  [97, mover(97, 106, X.manJoy, X.manDance, G_JOY, false, sM), 3],
  [106, danceSt(X.manDance, false, 0), 4],
  [118, danceSt(X.manDance, true, 0), 5],                              // spin
  [130, danceSt(X.manDance, false, 0), 5],
  [142, danceSt(X.manDance, true, 0), 5],
  [152, hold(X.manDance - 20, false, P_PANT, "man"), 7],
  [160, mover(160, 170, X.manDance - 20, X.manPile - 10, { ...G_TRUDGE, head: 6, lean: 6 }, true, sM), 4],
  [170, hold(X.manPile - 10, false, (t) => P_STARE(t, ease.inOut(clamp((t - 170) / 8))), "man"), 5], // the bare ground
  [184, hold(X.manPile - 10, false, (t) => P_STARE(t, 0.1), "man"), 6],        // ...then at her
  [193, hold(X.manPile - 10, false, (t) => P_DROP(t, 0, 1), "man"), 7],          // heads drop
  [201, mover(201, 224, X.manPile - 10, X.manEnd, G_TRUDGE, true, sM, ease.linear), 6],
  [222, hold(X.manEnd, true, (t) => P_SIT("man", t, { arms: "hug", head: 34, shake: 0.9, seed: 1 }), "man"), 6],
  [233, hold(X.manEnd, false, (t) => P_SIT("man", t, { arms: "open", head: 10, talk: 1, seed: 1 }), "man"), 6], // turns: WHERE DID IT GO?
  [266, hold(X.manEnd, false, (t) => P_SIT("man", t, { arms: "hug", head: 26, shake: 0.9, seed: 1 }), "man"), 8],
  [280, hold(X.manEnd, false, (t) => P_SIT("man", t, { arms: "hug", head: -24, shake: 0.4, seed: 1 }), "man"), 3], // sees the bundle
  [284, mover(285, 300, X.manEnd, X.manPile, G_RUN, false, sM, ease.in), 3],
  [299, hold(X.manPile, false, (t) => P_SCOOP(t), "man"), 3],
  [302, hold(X.manPile, false, P_WIND, "man"), 2],
  [304, hold(X.manPile, false, P_REL, "man"), 2],                      // release 305
  [306, jump(X.manPile, false, 306, 10, 36, (t) => P_AIR(t, 1)), 2],   // flare: jump for joy
  [316, hold(X.manPile, false, (t) => P_CROUCH(t, 0.6), "man"), 2],
  [319, hold(X.manPile, false, (t) => P_DROP(t, 0, 0.8), "man"), 5],
  [325, hold(X.manPile, false, (t) => P_HUGSTAND(t, 1, 1), "man"), 4],
  [330, hold(X.manPile, false, P_LOOKUP, "man"), 3],
  [333, hold(X.manPile, false, (t) => P_SCOOP(t), "man"), 3],
  [337, hold(X.manPile, false, P_WIND, "man"), 2],
  [339, hold(X.manPile, false, P_REL, "man"), 2],                      // release 340 (faster)
  [341, jump(X.manPile, false, 341, 7, 16, (t) => P_AIR(t, 0.3)), 2],  // a smaller, tired hop
  [348, hold(X.manPile, false, (t) => P_DROP(t, 0, 1.2), "man"), 4],
  [353, mover(353, 376, X.manPile, X.manEnd, G_TRUDGE, true, sM, ease.linear), 5],
  [375, hold(X.manEnd, true, (t) => P_SIT("man", t, { arms: "hug", knees: 1, head: 40, shake: 0.6 + 1.8 * stormK(t), seed: 1, lean: 6 }), "man"), 7],
  [400, hold(X.manEnd, false, (t) => P_SIT("man", t, { arms: "hug", knees: 0.7, head: -6, lean: -2, shake: 0.6 + 1.6 * stormK(t), seed: 1 }), "man"), 8], // turns toward her side: "WE SHOULD'VE SAVED SOME."
  [428, hold(X.manEnd, false, (t) => P_SIT("man", t, { arms: "hug", knees: 1, head: 48, lean: 8, shake: 0.6 + 1.8 * stormK(t), seed: 1 }), "man"), 10], // ...and drops his head
  [464, hold(X.manEnd, false, (t) => P_SIT("man", t, { arms: "hug", knees: 0.6, head: -10, shake: 0.8, seed: 1 }), "man"), 7], // lifts his head
  [474, hold(X.manEnd + 6, false, (t) => P_DROP(t, 1, 0.9), "man"), 9],                          // drags himself up
  [486, hold(X.manEnd + 6, false, (t) => ({ ...P_DROP(t, 1, 0.5), hN: armAt(lerp(10, 48, bump(t, 486, 500)), 30) }), "man"), 3], // one limp arm at the flare
  [500, hold(X.manEnd + 6, false, (t) => P_DROP(t, 1, 1.3), "man"), 5],
  [508, hold(X.manEnd, true, (t) => P_SIT("man", t, { arms: "limp", head: 46, lean: 14, shake: 0.5, seed: 1 }), "man"), 10],
];

// ---------------------------------------------------------------- the woman
const sW = S.woman;
const WOMAN: Ph[] = [
  [-6, hold(X.womanPile, false, P_ARMFUL, "woman")],
  [-1, hold(X.womanPile, false, P_WIND, "woman"), 5],                   // frame 0: winding up the armful
  [5, hold(X.womanPile, false, P_REL, "woman"), 3],                     // release ~7
  [8, hold(X.womanPile, false, P_FOLLOW, "woman"), 3],
  [11, hold(X.womanPile, true, (t) => P_SCOOP(t), "woman"), 4],         // turns to the pile
  [15, hold(X.womanPile, false, P_ARMFUL, "woman"), 3],                 // turns back to the fire
  [18, hold(X.womanPile, false, P_WIND, "woman"), 2],
  [20, hold(X.womanPile, false, P_REL, "woman"), 2],                    // release ~21
  [22, hold(X.womanPile, false, P_FOLLOW, "woman"), 3],
  [26, mover(26, 43, X.womanPile, X.womanJoy, G_JOY, true, sW), 3],
  [43, hops(X.womanJoy, true, (t) => P_CLAP(t, 2), 8, 14, 43), 4],      // claps + hops, facing him
  [97, mover(97, 106, X.womanJoy, X.womanDance, G_JOY, false, sW), 3],
  [106, danceSt(X.womanDance, true, 6), 4],
  [118, danceSt(X.womanDance, false, 6), 5],
  [130, danceSt(X.womanDance, true, 6), 5],
  [142, danceSt(X.womanDance, false, 6), 5],
  [152, hold(X.womanDance - 10, true, (t) => P_PANT(t, 2), "woman"), 7],
  [160, mover(160, 171, X.womanDance - 10, X.womanPile + 4, { ...G_TRUDGE, head: 6, lean: 6 }, true, sW), 4],
  [171, hold(X.womanPile + 4, true, (t) => P_STARE(t, ease.inOut(clamp((t - 171) / 8)), 2), "woman"), 5],
  [182, hold(X.womanPile + 4, true, (t) => P_STARE(t, 0.1, 2), "woman"), 6],
  [191, hold(X.womanPile + 4, true, (t) => P_DROP(t, 2, 1), "woman"), 7],
  [199, mover(199, 216, X.womanPile + 4, X.womanEnd, G_TRUDGE, true, sW, ease.linear), 6],
  [215, hold(X.womanEnd, false, (t) => P_SIT("woman", t, { arms: "hug", head: 34, shake: 0.9, seed: 4 }), "woman"), 7], // turns her back on him + sits
  [225, hold(X.womanEnd, true, (t) => P_SIT("woman", t, { arms: "open", head: 10, talk: 1, seed: 4 }), "woman"), 6],     // WHERE DID IT GO?
  [264, hold(X.womanEnd, true, (t) => P_SIT("woman", t, { arms: "hug", head: 26, shake: 0.9, seed: 4 }), "woman"), 8],
  [279, hold(X.womanEnd, true, (t) => P_SIT("woman", t, { arms: "hug", head: -24, shake: 0.4, seed: 4 }), "woman"), 3],
  [282, mover(283, 291, X.womanEnd, X.womanPile, G_RUN, false, sW, ease.in), 3],
  [291, hold(X.womanPile, true, P_GUILTY, "woman"), 4],                // "JUST THIS ONCE." (to him, a guilty shrug)
  [298, hold(X.womanPile, true, (t) => P_SCOOP(t), "woman"), 3],
  [301, hold(X.womanPile, false, P_ARMFUL, "woman"), 2],
  [302, hold(X.womanPile, false, P_WIND, "woman"), 2],
  [304, hold(X.womanPile, false, P_REL, "woman"), 2],
  [306, jump(X.womanPile, false, 306, 10, 32, (t) => P_AIR(t, 1)), 2],
  [316, hold(X.womanPile, false, (t) => P_CROUCH(t, 0.6), "woman"), 2],
  [319, hold(X.womanPile, false, (t) => P_DROP(t, 3, 0.8), "woman"), 5],
  [325, hold(X.womanPile, false, (t) => P_HUGSTAND(t, 4, 1), "woman"), 4],
  [330, hold(X.womanPile, true, P_LOOKUP, "woman"), 3],
  [333, hold(X.womanPile, true, (t) => P_SCOOP(t), "woman"), 3],
  [336, hold(X.womanPile, false, P_WIND, "woman"), 3],
  [339, hold(X.womanPile, false, P_REL, "woman"), 2],
  [341, jump(X.womanPile, false, 341, 7, 14, (t) => P_AIR(t, 0.3)), 2],
  [348, hold(X.womanPile, false, (t) => P_DROP(t, 3, 1.2), "woman"), 4],
  [353, mover(353, 368, X.womanPile, X.womanEnd, G_TRUDGE, true, sW, ease.linear), 5],
  [368, hold(X.womanEnd, false, (t) => P_DROP(t, 3, 1), "woman"), 4],
  [374, hold(X.womanEnd, false, (t) => P_SIT("woman", t, { arms: "hug", knees: 1, head: 42, shake: 0.6 + 1.8 * stormK(t), seed: 4, lean: 6 }), "woman"), 7],
  [462, hold(X.womanEnd, false, (t) => P_SIT("woman", t, { arms: "hug", knees: 0.6, head: -12, shake: 0.8, seed: 4 }), "woman"), 6],
  [470, hold(X.womanEnd, false, (t) => P_SIT("woman", t, { arms: "hug", knees: 0.25, head: 30, lean: 6 + 9 * Math.sin(t * 0.33), shake: 1.3, seed: 4 }), "woman"), 6], // "I'M SO COLD." rocking
  [479, hold(X.womanEnd, false, (t) => ({ ...P_SIT("woman", t, { arms: "hug", knees: 0.2, head: 14, shake: 0.6, seed: 4 }), lean: 45, hN: [50, 122] as V, eN: undefined }), "woman"), 3], // reaches the bundle from the seat
  [483, hold(X.womanEnd, false, (t) => ({ ...P_SIT("woman", t, { arms: "hug", knees: 0.2, head: 6, shake: 0.6, seed: 4 }), lean: 18, hN: armAt(96, 6), eN: undefined }), "woman"), 2], // weak one-hand toss, release 485
  [487, hold(X.womanEnd, false, (t) => P_SIT("woman", t, { arms: "hug", knees: 0.3, head: 36, lean: 8 + 10 * Math.sin(t * 0.36), shake: 1.5, seed: 4 }), "woman"), 5], // hugs tighter, rocking
  [500, hold(X.womanEnd, false, (t) => P_SIT("woman", t, { arms: "limp", head: 48, lean: 14, shake: 0.5, seed: 4 }), "woman"), 12],
];

/** release frames of thrown wood (FIREFX may launch flying logs from handsTop(who, t) at these) */
export const RELEASES_TOP: { who: Who; t: number }[] = [
  { who: "man", t: 2 }, { who: "woman", t: 7 }, { who: "man", t: 20 }, { who: "woman", t: 21 },
  { who: "man", t: 305 }, { who: "woman", t: 305 }, { who: "man", t: 340 }, { who: "woman", t: 340 }, { who: "woman", t: 485 },
];
/** windows when wood is in their hands [from, to, logs] */
const HOLD: Record<Who, [number, number, number][]> = {
  man: [[-10, 2, 3], [11, 20, 3], [300, 305, 2], [334, 340, 2]],
  woman: [[-10, 7, 3], [13, 21, 2], [299, 305, 2], [334, 340, 2], [481, 485, 1]],
};

// ---------------------------------------------------------------- figures (memoised per frame)
const cache = new Map<number, Fig[]>();
const build = (t: number): Fig[] => {
  const mk = (id: FigId, phs: Ph[], z: number): Fig => {
    const st = play(t, phs, S[id]), st1 = play(t - 1, phs, S[id]);
    const f = finalize(id, st, st.x - st1.x, z);
    const J = figJoints(f);
    const light = litAt("fast", t, J.shoulder[0], J.shoulder[1]);
    return { ...f, light, lightX: FIRE.x, ponytail: id === "woman", snow: snowAt(t) * snowKeep("fast", t, f.x) };
  };
  return [mk("man", MAN, 1), mk("woman", WOMAN, 2)];
};
export const actorsTop = (t: number): Fig[] => {
  let r = cache.get(t);
  if (!r) { r = build(t); if (cache.size > 64) cache.clear(); cache.set(t, r); }
  return r;
};
const figOf = (who: Who, t: number) => actorsTop(t).find((f) => f.id === who)!;
/** lane-local point just above the head (bubbles, breath, snow caps) */
export const headTop = (who: Who, t: number): V | null => { const J = figJoints(figOf(who, t)); return [J.top[0], J.top[1] - 10]; };
/** lane-local hand positions (near = the arm toward the camera) */
export const handsTop = (who: Who, t: number): { near: V; far: V } => { const J = figJoints(figOf(who, t)); return { near: J.handN, far: J.handF }; };

// ---------------------------------------------------------------- held wood (logs in both hands, lit by the fire)
const Logs: React.FC<{ a: V; b: V; n: number; lit: number }> = ({ a, b, n, lit }) => {
  const c: V = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 4], ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  const k = clamp(lit * 1.5);
  const mixH = (x: string, y: string) => { const A = [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)), Bq = [1, 3, 5].map((i) => parseInt(y.slice(i, i + 2), 16)); return `rgb(${A.map((v, i) => Math.round(v + (Bq[i] - v) * k)).join(",")})`; };
  const bark = mixH("#3a3431", "#74502f"), end = mixH("#77706a", "#e0b882"), ring = mixH("#58514c", "#a07a4c");
  return (
    <g transform={`translate(${c[0].toFixed(1)} ${c[1].toFixed(1)}) rotate(${(ang * 0.3).toFixed(1)})`}>
      {Array.from({ length: n }, (_, i) => {
        const ox = (i - (n - 1) / 2) * 15, oy = -Math.abs(i - (n - 1) / 2) * 3 - (i % 2) * 9;
        return (
          <g key={i} transform={`translate(${ox} ${oy})`}>
            <rect x={-26} y={-8} width={44} height={16} rx={7} fill={bark} />
            <ellipse cx={18} cy={0} rx={6} ry={8} fill={end} />
            <ellipse cx={18} cy={0} rx={3} ry={4.2} fill="none" stroke={ring} strokeWidth={1.2} />
          </g>
        );
      })}
    </g>
  );
};
export const HeldTop: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {(["man", "woman"] as Who[]).map((who) => {
      const w = HOLD[who].find(([a, b]) => t >= a && t < b);
      if (!w) return null;
      const { near, far } = handsTop(who, t);
      return <Logs key={who} a={near} b={far} n={w[2]} lit={litAt("fast", t, near[0], near[1])} />;
    })}
  </g>
);
