// The four on the ice: where each one is (world metres), how he moves (pose-to-pose acting on the youcan Fig rig: heavy
// sprint steps, the brake, the belly crawl with spread limbs and stepped strokes, the crouch-and-launch jump, the plunge
// and the cling at a hole's edge, the log-roll, lying flat with a branch, the rope throw, the wet shiver) and how he feels
// (body + symbols: "!", "?", breath puffs, trembling, drips). Pure functions of the frame t.
import { V, clamp, ease, hash, lerp, lerpV } from "../../kit/core";
import { AR, GAIT, H, Look, P2, actP, AK, gaitLen, mixG, mixP, sprintP, withG, STAND } from "../youcan/figs";
import { V3 } from "./cam";
import {
  BANK_Y, CRAWL_D, DROP, EXC_C, LANE, MOT_BREAK, MOT_LAND, MOT_TAKEOFF, RED, GOLD, TAL_BREAK, U,
  bump, disRoll, disX, disY, disZ, excFloe, frac, jit, meter, motX, motY, motZ, sm, stepn, talX, talY, talZ,
} from "./tl";

export type Emo = { breath?: number; bang?: number; q?: number; drip?: number };
export type TopKind = "crawl" | "water" | "stand" | "cross" | "sit" | "prone";
export type ActorS = {
  key: "tal" | "dis" | "mot" | "exc";
  label: string; hero?: boolean; look?: Look; glasses?: boolean;
  pos: V3; face: number; pose: P2; water?: boolean; roll?: number;
  emo: Emo; meter?: { v: number; col: string; a: number }; labelA?: number;
  top: TopKind; ghosts?: { pose: P2; a: number; dx: number }[];
};

// ---------------------------------------------------------------- poses (facing right, local units, y down)
const SPR = withG(GAIT.sprint, { lc: 128, st: 0.24 });
const CYC = gaitLen(SPR) * U; // metres per gait cycle
const BRAKE = (): P2 => ({ hip: [-18, -H + 22], lean: -12, head: -4, hN: [52, 30], hF: [-50, 40], elbow: 1, fN: [64, 0], fF: [-40, 0] });
const FROZEN = (t: number, look = 26): P2 => ({ hip: [-6, -H + 24 + Math.sin(t * 0.4)], lean: 6, head: look, hN: [40, 40], hF: [-24, 52], elbow: 1, fN: [40, 0], fF: [-36, 0] });
const SHOUT_RUN = (): P2 => ({ hip: [-4, -H + 20], lean: 8, head: -14, hN: [AR - 8, -26], hF: [-30, 60], elbow: 1, fN: [44, 0], fF: [-40, 0] });
const LOAD = (): P2 => ({ hip: [10, -H + 50], lean: 38, head: -8, hN: [-66, 100], hF: [60, 80], elbow: 1, fN: [40, 0], fF: [-72, 0] });
const MOCK = (t: number): P2 => { const l = Math.abs(Math.sin(t * 0.42)) * (t > 340 && t < 384 ? 1 : 0.25); return { hip: [0, -H + 4 - l * 5], lean: -12 - l * 6, head: -16 - l * 8, hN: [92, -34 - l * 10], hF: [-70, -24 - l * 10], elbow: 1, fN: [30, 0], fF: [-30, 0] }; };
const TURN = (): P2 => ({ hip: [0, -H + 6], lean: 0, head: 6, hN: [10, AR - 14], hF: [-6, AR - 14], fN: [16, 0], fF: [-16, 0] });
/** chest-deep in a hole, forearms on the ice edge; struggle = 0..1 */
const CLING = (t: number, struggle: number, seed: number): P2 => {
  const s = struggle, w = Math.sin(t * 0.55 + seed), w2 = Math.sin(t * 0.83 + seed * 2);
  return { hip: [0, -H], lean: 30 + 8 * s * w, head: -22 + 10 * s * w2, hN: [92 + 20 * s * w, 60 - 26 * s * Math.max(0, w2)], hF: [80 - 14 * s * w2, 64 - 30 * s * Math.max(0, -w)], elbow: 1, fN: [14, 0], fF: [-18, 0] };
};
const REACH = (t: number): P2 => ({ hip: [0, -H], lean: 36, head: -12, hN: [138 + 4 * Math.sin(t * 0.3), 14], hF: [84, 64], elbow: 1, fN: [14, 0], fF: [-18, 0] });
/** chest-deep, both hands gripping the branch held out to him */
const HOLDW = (t: number): P2 => ({ hip: [0, -H], lean: 46 + 4 * Math.sin(t * 0.4), head: -20, hN: [132, 38], hF: [122, 46], elbow: 1, fN: [14, 0], fF: [-18, 0] });
const PLUNGE = (): P2 => ({ hip: [0, -H], lean: -6, head: -24, hN: [40, -118], hF: [-34, -112], elbow: 1, fN: [30, 0], fF: [-20, 0] });
/** prone on the ice, arms forward holding something at hand height */
const PRONE_HOLD = (pull: number): P2 => ({ hip: [0, -20], lean: 88, head: -24, hN: [118 - 60 * pull, 26], hF: [104 - 60 * pull, 28], elbow: 1, fN: [-190, -4], fF: [-184, -10] });
const SIT_WET = (t: number): P2 => { const s = 2.2 * jit(t, 3, 6); return { hip: [0, -10], lean: 30 + s, head: 30 + s, hN: [86, 22 + s], hF: [78, 28], fN: [94, 0], fF: [108, 0] }; };
const CROSS = (t: number, look = -10): P2 => ({ hip: [0, -H + Math.sin(t * 0.09) * 1.4], lean: -4, head: look + Math.sin(t * 0.05) * 2, hN: [44, 46], hF: [54, 36], elbow: 1, fN: [22, 0], fF: [-22, 0] });
const BOUNCE = (t: number): P2 => { const b = Math.abs(Math.sin(t * 0.36)); return { hip: [0, -H + 12 - b * 16], lean: 8, head: -6, hN: [54, -34 + 6 * Math.sin(t * 0.36)], hF: [30, -16], elbow: 1, fN: [26, -b * 16], fF: [-24, -b * 16] }; };
const POINT = (t: number): P2 => { const b = Math.abs(Math.sin(t * 0.36)) * 0.5; return { hip: [0, -H + 8 - b * 10], lean: -4, head: -10, hN: [AR - 6, -16], hF: [-14, -40], elbow: 1, fN: [24, -b * 10], fF: [-26, -b * 10] }; };
const TAKEOFF = (): P2 => ({ hip: [6, -H - 6], lean: 14, head: -12, hN: [70, -90], hF: [40, -100], elbow: 1, fN: [70, -110], fF: [-70, -10] });
const HANG = (): P2 => ({ hip: [0, -H - 20], lean: -6, head: -16, hN: [40, -126], hF: [-10, -122], elbow: 1, fN: [96, -70], fF: [70, -60] });
const LANDPREP = (): P2 => ({ hip: [0, -H + 10], lean: 24, head: -4, hN: [104, 10], hF: [90, 24], elbow: 1, fN: [92, -10], fF: [78, -6] });
const IMPACT = (): P2 => ({ hip: [-6, -104], lean: 40, head: 6, hN: [92, 66], hF: [74, 78], elbow: 1, fN: [40, 0], fF: [-6, 0] });
const KNEEL = (): P2 => ({ hip: [-6, -104], lean: 22, head: 18, hN: [60, 60], hF: [40, 70], elbow: 1, fN: [70, 0], fF: [-92, -4] });
const HANDS = (): P2 => ({ hip: [-14, -70], lean: 62, head: -4, hN: [74, 104], hF: [60, 108], elbow: 1, fN: [-120, 0], fF: [-108, -4] });
const FLAT = (): P2 => ({ hip: [0, -20], lean: 87, head: -20, hN: [96, 26], hF: [84, 26], elbow: 1, fN: [-190, -6], fF: [-176, -10] });
const SPREAD = (): P2 => ({ hip: [0, -20], lean: 87, head: -26, hN: [118, 24], hF: [112, 28], elbow: 1, fN: [-196, -4], fF: [-160, -14] });
const PROUD = (t: number): P2 => ({ hip: [0, -H + Math.sin(t * 0.09) * 1.4], lean: -6, head: -20, hN: [24, AR - 20], hF: [-14, AR - 18], elbow: 1, fN: [30, 0], fF: [-30, 0] });
const RISE = (): P2 => ({ hip: [-6, -104], lean: 18, head: -10, hN: [52, 70], hF: [20, AR - 30], fN: [70, 0], fF: [-92, -4] });
const STOOP = (): P2 => ({ hip: [-10, -H + 40], lean: 60, head: 20, hN: [70, 110], hF: [56, 116], elbow: 1, fN: [40, 0], fF: [-44, 0] });
const WINDUP = (): P2 => ({ hip: [-10, -H + 10], lean: -10, head: -14, hN: [-70, -40], hF: [40, 50], elbow: 1, fN: [50, 0], fF: [-50, 0] });
const THROW = (): P2 => ({ hip: [6, -H + 6], lean: 14, head: -12, hN: [AR - 6, -46], hF: [-50, 70], elbow: 1, fN: [54, 0], fF: [-48, 0] });
const HAUL = (u: number): P2 => ({ hip: [-14, -H + 26], lean: -16, head: -6, hN: [lerp(110, 40, u), lerp(18, 30, u)], hF: [lerp(70, 10, 1 - u), 40], elbow: 1, fN: [60, 0], fF: [-56, 0] });

/** the belly crawl: one stroke per count n (stepped body), arms alternate, the same-side leg frog-pushes */
const crawlP = (n: number, t: number, shiver: number): P2 => {
  const k = Math.floor(Math.max(0, n)), u = Math.max(0, n) - k, near = k % 2 === 0;
  const pull = ease.inOut(clamp(u / 0.55)), rest = clamp((u - 0.55) / 0.45);
  const FRONT: V = [112, 24], BACK: V = [112 - CRAWL_STEP_U, 26];
  // the stroking hand stays planted on the ice while the body slides over it; the other arm reaches during the rest
  const stroke: V = lerpV(FRONT, BACK, pull);
  const reachArc = (r: number): V => [lerp(BACK[0], FRONT[0], ease.inOut(r)), lerp(BACK[1], FRONT[1], r) - 24 * Math.sin(Math.PI * r)];
  const other: V = u < 0.55 ? BACK : reachArc(rest);
  const legPush = (p: number): V => [lerp(-140, -196, p), lerp(-16, -4, p)];
  const sh = shiver * 1.6 * jit(t, 7, 6);
  return {
    hip: [0, -20 + sh * 0.4], lean: 87, head: -24 + 6 * Math.sin(Math.PI * pull) + sh,
    hN: near ? stroke : other, hF: near ? other : stroke, elbow: 1,
    fN: near ? legPush(pull) : legPush(1 - rest), fF: near ? legPush(1 - rest) : legPush(pull),
  };
};
const CRAWL_STEP_U = 0.65 / U * 0.6; // hand travel per stroke (local) ~ 0.6 of the body travel (the shoulder moves too)

/** tremble on top of a pose */
const tremble = (p: P2, a: number, t: number, seed: number): P2 => (a <= 0.001 ? p : { ...p, hip: [p.hip[0] + a * 2.4 * jit(t, seed, 4), p.hip[1] + a * 1.2 * jit(t, seed + 3, 5)], hN: [p.hN[0] + a * 3 * jit(t, seed + 5, 5), p.hN[1]], hF: [p.hF[0], p.hF[1] + a * 3 * jit(t, seed + 7, 5)], head: p.head + a * 3 * jit(t, seed + 9, 4) });

// ================================================================= TALENT
const talPose = (t: number): { pose: P2; face: number; water: boolean; top: TopKind } => {
  const X = talX(t), ph = (X - talX(0)) / CYC;
  if (t < 8) return { pose: mixP(sprintP(ph, SPR), BRAKE(), sm(1, 8, t)), face: 0, water: false, top: "stand" };
  if (t < 44) {
    const k: AK[] = [{ at: 8, p: BRAKE() }, { at: 13, p: (tt) => FROZEN(tt), mv: 5 }, { at: 20, p: (tt) => FROZEN(tt), mv: 1 }, { at: 25, p: SHOUT_RUN(), mv: 5 }, { at: 34, p: SHOUT_RUN(), mv: 1 }, { at: 42, p: LOAD(), mv: 7 }];
    return { pose: tremble(actP(t, k), t < 22 ? 0.7 : 0.2, t, 2), face: 0, water: false, top: "stand" };
  }
  if (t < 318) {
    const run = sprintP(ph, mixG(withG(GAIT.drive, { lc: 120, st: 0.26 }), SPR, sm(50, 70, t)));
    let p = t < 50 ? mixP(LOAD(), run, sm(44, 50, t)) : run;
    if (t > 300) p = mixP(run, TURN(), sm(306, 318, t));
    return { pose: p, face: 0, water: false, top: "stand" };
  }
  if (t < 388) {
    // turns back at 20 M: arms flung out, leaning back, laughing
    const p = t < 326 ? mixP(TURN(), MOCK(t), sm(320, 326, t)) : MOCK(t);
    const p2 = t > 380 ? mixP(p, LOAD(), sm(380, 388, t)) : p;
    return { pose: p2, face: t < 322 || t > 386 ? 0 : 180, water: false, top: "stand" };
  }
  if (t < TAL_BREAK) {
    const run = sprintP(ph, SPR);
    return { pose: t < 394 ? mixP(LOAD(), run, sm(388, 394, t)) : run, face: 0, water: false, top: "stand" };
  }
  if (t < 448) return { pose: mixP(sprintP(ph, SPR), PLUNGE(), sm(TAL_BREAK, TAL_BREAK + 3, t)), face: 0, water: t > TAL_BREAK + 1, top: "water" };
  if (t < 676) {
    const struggle = t < 470 ? 1 : t < 560 ? 0.35 + 0.25 * Math.sin(t * 0.05) : t < 600 ? 0.2 : 0.55;
    let p = mixP(PLUNGE(), CLING(t, struggle, 1), sm(446, 454, t));
    if (t > 556 && t < 604) p = mixP(p, REACH(t), sm(556, 564, t) * (1 - sm(598, 604, t)));
    return { pose: tremble(p, 0.5, t, 4), face: 0, water: true, top: "water" };
  }
  if (t < 692) return { pose: tremble(mixP(CLING(t, 0.45, 1), HOLDW(t), sm(676, 684, t)), 0.4, t, 4), face: 0, water: true, top: "water" };
  if (t < 704) return { pose: mixP(HOLDW(t), PRONE_HOLD(0.4), sm(692, 699, t)), face: 0, water: t < 697, top: "prone" };
  return { pose: mixP(PRONE_HOLD(0.4), SIT_WET(t), sm(704, 716, t)), face: 180, water: false, top: "sit" };
};

// ================================================================= DISCIPLINE
const disPose = (t: number): { pose: P2; face: number; roll: number; top: TopKind; ghosts?: { pose: P2; a: number; dx: number }[] } => {
  const X = disX(t);
  if (t < 8) return { pose: mixP(sprintP((X - disX(0)) / CYC + 0.42, SPR), BRAKE(), sm(2, 8, t)), face: 0, roll: 0, top: "stand" };
  if (t < 82) {
    const k: AK[] = [{ at: 8, p: BRAKE() }, { at: 14, p: (tt) => FROZEN(tt, 30), mv: 6 }, { at: 40, p: (tt) => FROZEN(tt, 30), mv: 1 }, { at: 50, p: KNEEL(), mv: 10 }, { at: 54, p: KNEEL(), mv: 1 }, { at: 63, p: HANDS(), mv: 9 }, { at: 66, p: HANDS(), mv: 1 }, { at: 75, p: FLAT(), mv: 9 }, { at: 82, p: SPREAD(), mv: 7 }];
    return { pose: tremble(actP(t, k), t < 40 ? 0.6 : 0.15, t, 9), face: 0, roll: 0, top: t < 66 ? "stand" : "crawl" };
  }
  if (t < 462) return { pose: crawlP((t - 82) / CRAWL_D, t, 0.35), face: 0, roll: 0, top: "crawl" };
  if (t < 506) {
    // the time-lapse: strokes blur
    const n = 19 + (X - (-159.12 + 0.65 * 19)) / 0.65, rate = Math.abs(disX(t + 0.5) - disX(t - 0.5)) / 0.65;
    const blur = clamp((rate - 0.3) / 1.2);
    const base = crawlP(n, t, 0.2);
    const ghosts = blur > 0.05 ? [1, 2, 3].map((g) => ({ pose: crawlP(n - g * 0.37, t, 0), a: 0.3 * blur * (1 - g / 4), dx: -g * 0.12 * blur })) : undefined;
    return { pose: t > 500 ? mixP(base, SPREAD(), sm(500, 506, t)) : base, face: 0, roll: 0, top: "crawl", ghosts };
  }
  if (t < 549) {
    // frozen by the crack: flat, head down watching it, holding his breath
    const still = { ...SPREAD(), head: lerp(-26, 6, sm(508, 520, t)) };
    return { pose: tremble(still, 0.25 * sm(530, 549, t), t, 9), face: 0, roll: 0, top: "crawl" };
  }
  if (t < 592) return { pose: crawlP((t - 549) / 10.75, t, 0.3), face: 0, roll: 0, top: "crawl" };
  if (t < 602) return { pose: { ...SPREAD(), head: -14 }, face: 0, roll: 0, top: "crawl" };
  if (t < 636) return { pose: crawlP((t - 602) / 11.3, t, 0), face: 0, roll: 0, top: "crawl" };
  if (t < 668) {
    // the log roll: body along the shore (Z), arms stretched overhead, turning about his long axis
    const ROLLP: P2 = { hip: [0, -22], lean: 90, head: 0, hN: [150, 4], hF: [146, 8], elbow: 1, fN: [-192, -2], fF: [-188, -6] };
    return { pose: mixP(SPREAD(), ROLLP, sm(632, 640, t)), face: 90, roll: disRoll(t), top: "prone" };
  }
  if (t < 700) {
    // pivots to face the lake, takes the branch, lies flat, hands it out, hauls TALENT in
    const pull = t < 688 ? 0 : stepn((t - 688) / 4) / 3;
    const k: AK[] = [{ at: 668, p: { hip: [0, -22], lean: 90, head: 0, hN: [150, 4], hF: [146, 8], elbow: 1, fN: [-192, -2], fF: [-188, -6] } }, { at: 674, p: HANDS(), mv: 6 }, { at: 676, p: HANDS(), mv: 1 }, { at: 682, p: PRONE_HOLD(0), mv: 6 }, { at: 688, p: PRONE_HOLD(0), mv: 1 }];
    const p = t < 688 ? actP(t, k) : PRONE_HOLD(clamp(pull));
    return { pose: p, face: lerp(90, 180, sm(668, 680, t)), roll: 0, top: "prone" };
  }
  // up, the rope, the haul, then standing by the flag
  const k: AK[] = [
    { at: 700, p: PRONE_HOLD(1) }, { at: 706, p: HANDS(), mv: 6 }, { at: 712, p: RISE(), mv: 6 }, { at: 718, p: STOOP(), mv: 6 }, { at: 722, p: STOOP(), mv: 1 },
    { at: 728, p: WINDUP(), mv: 6 }, { at: 732, p: THROW(), mv: 4 }, { at: 746, p: THROW(), mv: 1 },
    { at: 752, p: (tt) => HAUL(frac((tt - 752) / 9)), mv: 6 }, { at: 786, p: (tt) => HAUL(frac((tt - 752) / 9)), mv: 1 },
    { at: 798, p: (tt) => PROUD(tt), mv: 12 },
  ];
  return { pose: actP(t, k), face: t < 790 ? 180 : lerp(180, 0, sm(790, 800, t)) > 90 ? 180 : 0, roll: 0, top: t < 712 ? "prone" : "stand" };
};

// ================================================================= MOTIVATION
const MOT_RUN = withG(GAIT.drive, { lc: 130, st: 0.22 });
const motPose = (t: number): { pose: P2; face: number; water: boolean; top: TopKind } => {
  const X = motX(t);
  if (t < 8) return { pose: mixP(sprintP((X - motX(0)) / CYC + 0.2, SPR), BRAKE(), sm(2, 8, t)), face: 0, water: false, top: "stand" };
  if (t < 136) {
    const walkP = (tt: number): P2 => { const ph = (motX(tt) + 161.8) / (gaitLen(GAIT.jog) * U); return sprintP(ph, GAIT.jog); };
    const k: AK[] = [{ at: 8, p: BRAKE() }, { at: 16, p: (tt) => FROZEN(tt, 10), mv: 8 }, { at: 30, p: (tt) => FROZEN(tt, 10), mv: 1 }, { at: 40, p: BOUNCE, mv: 10 }, { at: 80, p: BOUNCE, mv: 1 }, { at: 86, p: walkP, mv: 6 }, { at: 104, p: walkP, mv: 1 }, { at: 110, p: BOUNCE, mv: 6 }, { at: 116, p: POINT, mv: 5 }, { at: 132, p: POINT, mv: 1 }];
    return { pose: actP(t, k), face: 0, water: false, top: "stand" };
  }
  if (t < 152) {
    // backs up for the run-up (walking backwards, still facing the lead)
    const ph = -(160.6 + motX(t)) / (gaitLen(GAIT.ease) * U * 0.8);
    return { pose: mixP(POINT(t), sprintP(ph, GAIT.ease), sm(136, 140, t)), face: 0, water: false, top: "stand" };
  }
  if (t < MOT_TAKEOFF - 4) {
    const ph = (X + 163) / CYC;
    return { pose: sprintP(ph, mixG(GAIT.jog, MOT_RUN, sm(152, 158, t))), face: 0, water: false, top: "stand" };
  }
  if (t < MOT_TAKEOFF) return { pose: mixP(sprintP((X + 163) / CYC, MOT_RUN), LOAD(), sm(MOT_TAKEOFF - 4, MOT_TAKEOFF, t)), face: 0, water: false, top: "stand" };
  if (t < MOT_LAND) {
    const u = (t - MOT_TAKEOFF) / (MOT_LAND - MOT_TAKEOFF);
    const p = u < 0.25 ? mixP(TAKEOFF(), HANG(), u / 0.25 * 0.6) : u < 0.7 ? mixP(TAKEOFF(), HANG(), 0.6 + 0.4 * sm(0.25, 0.5, u)) : mixP(HANG(), LANDPREP(), sm(0.7, 0.98, u));
    return { pose: t < MOT_TAKEOFF + 2 ? mixP(LOAD(), p, (t - MOT_TAKEOFF) / 2) : p, face: 0, water: false, top: "stand" };
  }
  if (t < MOT_BREAK) return { pose: mixP(LANDPREP(), IMPACT(), sm(MOT_LAND, MOT_LAND + 2, t)), face: 0, water: false, top: "stand" };
  if (t < 640) {
    const p = mixP(PLUNGE(), CLING(t, t < 225 ? 1 : 0.4, 5), sm(MOT_BREAK + 8, MOT_BREAK + 16, t));
    return { pose: tremble(t < MOT_BREAK + 8 ? mixP(IMPACT(), PLUNGE(), sm(MOT_BREAK, MOT_BREAK + 3, t)) : p, 0.5, t, 6), face: 0, water: t > MOT_BREAK + 1, top: "water" };
  }
  if (t < 786) {
    // clinging to a floe; grabs the rope; hauled to the bank
    const held = sm(744, 750, t);
    return { pose: tremble(mixP(CLING(t, 0.45, 5), PRONE_HOLD(0.2), held * 0), 0.5, t, 6), face: 0, water: true, top: "water" };
  }
  return { pose: mixP(CLING(t, 0.3, 5), SIT_WET(t + 40), sm(790, 800, t)), face: t < 796 ? 0 : 180, water: t < 792, top: "sit" };
};

// ================================================================= EXCUSES
const excPose = (t: number): { pose: P2; face: number } => {
  if (t < 8) return { pose: mixP(sprintP((excX0(t) + 166.9) / (gaitLen(GAIT.jog) * U), GAIT.jog), STAND(), sm(2, 8, t)), face: 0 };
  const look = t > 222 && t < 240 ? lerp(-10, 34, sm(222, 228, t) * (1 - sm(234, 240, t))) : -10;
  const k: AK[] = [{ at: 8, p: STAND() }, { at: 22, p: (tt) => CROSS(tt, look), mv: 12 }];
  return { pose: actP(t, k), face: excFloe(t).rot > 90 && excFloe(t).rot < 270 ? 180 : 0 };
};
const excX0 = (t: number) => -166.9 + 0.12 * t - 0.0075 * t * t;

// ================================================================= all four
export const actors = (t: number): ActorS[] => {
  const T = talPose(t), Dp = disPose(t), M = motPose(t), E = excPose(t);
  const ef = excFloe(t);
  const excPos: V3 = t < 8 ? [excX0(t), 0, EXC_C.z] : [ef.x, 0.01 + ef.bob, ef.z];
  const headOff = (top: TopKind) => (top === "crawl" || top === "prone" ? 0.0 : 0.15);
  const tm = meter(talX(t) + 0.15), dm = meter(disX(t) + headOff(Dp.top)), mm = meter(motX(t) + 0.15), em = meter(ef.x);
  return [
    {
      key: "exc", label: "EXCUSES", look: { hat: "beanie" }, pos: excPos, face: E.face, pose: E.pose, top: "cross",
      emo: { q: t > 224 && t < 240 ? 1 : 0, breath: 0.35 },
      meter: { v: t < 8 ? meter(excX0(t)) : em, col: "#ffffff", a: 1 },
    },
    {
      key: "mot", label: "MOTIVATION", look: { hat: "headband" }, pos: [motX(t), motY(t), motZ(t)], face: M.face, pose: M.pose, water: M.water, top: M.top,
      emo: { bang: t > MOT_BREAK && t < 222 ? 1 : 0, breath: t > MOT_BREAK ? 1 : 0.5, drip: t > 796 ? 1 : 0 },
      meter: { v: mm, col: t >= MOT_BREAK ? RED : "#ffffff", a: t < MOT_BREAK ? 1 : 1 - sm(226, 240, t) },
    },
    {
      key: "tal", label: "TALENT", glasses: true, pos: [talX(t), talY(t), talZ(t)], face: T.face, pose: T.pose, water: T.water, top: T.top,
      emo: { bang: (t > 3 && t < 5) || (t > TAL_BREAK && t < 470) ? 1 : 0, breath: t > TAL_BREAK ? 1 : t > 44 ? 0.7 : 0.4, drip: t > 702 ? 1 : 0 },
      meter: { v: tm, col: t >= TAL_BREAK ? RED : "#ffffff", a: 1 - sm(694, 704, t) },
    },
    {
      key: "dis", label: "DISCIPLINE", hero: true, pos: [disX(t), disY(t), disZ(t)], face: Dp.face, pose: Dp.pose, roll: Dp.roll, top: Dp.top, ghosts: Dp.ghosts,
      emo: { bang: t > 3 && t < 36 ? 1 : 0, breath: t > 508 && t < 546 ? 0 : t > 44 ? 0.85 : 0.5 },
      meter: { v: dm, col: dm <= 0 ? GOLD : "#ffffff", a: 1 - sm(704, 714, t) },
    },
  ];
};

// ================================================================= what the hands hold (world)
export const BRANCH_REST: [V3, V3] = [[0.7, BANK_Y + 0.04, 8.3], [3.3, BANK_Y + 0.04, 7.6]];
export const branchHeld = (t: number) => t >= 676 && t < 702;
export const ropeOut = (t: number) => t >= 732;
export { DROP, LANE, bump, hash, lerp, clamp };
