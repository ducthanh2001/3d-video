// YOU'RE NOT BEHIND (garage). CAST-A: the reunion + the 7 wordless middle rooms. Every frame is a pure function of t.
// actorsA(id, t) -> figures (world coords of that room); HeldA draws the props in the hands (rag, gold key, bills, card, wrench...);
// headA(who, id, t) -> world point just above the speaker's head (for the HUD bubbles).
// Acting rules: big body action instead of faces, anticipation before each action, planted feet (rig gaits / stepping blends).
import React from "react";
import { V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { armAt } from "../../kit/hero";
import { A, B, FLOOR_Y, GOLD, INK, SceneId, WHITE, Who } from "./tl";
import { Fig, Gait, H, Ph, PoseX, SCALE, St, breath, elb, figJoints, finalize, gait, mover, play, pulse, sm, solveX, trem } from "./rig";
import * as Cars from "./cars";
import { NIGHT_UNDER, PAINT, REDO_CHALK, REDO_SPUTTER, classicAt, sprayPoint } from "./cars";
import { CERT_PIN_T, HELP_CARD_AT, OPEN_SIGN } from "./setsA";

const s = SCALE.man;
type Extra = Partial<Pick<Fig, "tone" | "outfit" | "grease" | "fist" | "seat" | "noShadow" | "op">>;
const mk = (phs: Ph[], t: number, z: number, ex: Extra = {}): Fig => {
  const st = play(t, phs, s), st0 = play(t - 1, phs, s);
  return { ...finalize("man", st, st.x - st0.x, z), ...ex };
};
const st = (x: number, flip: boolean, pf: (t: number) => PoseX, strain = 0) => (t: number): St => ({ x, pose: pf(t), flip, strain });
/** world point -> shoulder-relative hand target for a figure at x facing flip whose shoulder is at world sh */
const rel = (sh: V, flip: boolean, p: V): V => [((p[0] - sh[0]) / s) * (flip ? -1 : 1), (p[1] - sh[1]) / s];
/** constant speed, then a linear deceleration over the last (1-a) of the move */
const cruise = (a: number) => (u: number) => { const v0 = 2 / (1 + a); return Math.min(1, u < a ? v0 * u : v0 * a + v0 * (u - a) - (v0 * (u - a) * (u - a)) / (2 * (1 - a))); };
/** shoulder-relative hand target so the near hand of `pose` (figure at x, ground gy, scale sc) lands on world point p */
const aim = (pose: PoseX, x: number, flip: boolean, sc: number, gy: number, p: V): V => {
  const sh = solveX(pose).sh, d = flip ? -1 : 1;
  return [((p[0] - (x + d * sc * sh[0])) / sc) * d, (p[1] - (gy + sc * sh[1])) / sc];
};
const bump = (t: number, a: number, len: number) => (t <= a || t >= a + len ? 0 : Math.sin((Math.PI * (t - a)) / len));
const add2 = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];

// ---------------------------------------------------------------- car contact points (cars.tsx exports when present, else tl guesses)
type CarsMod = { hoodPoint?: (id: SceneId, t: number) => V; doorPoint?: (id: SceneId, t: number) => V; redoChalk?: (t: number) => V; roofPoint?: (id: SceneId, t: number) => V };
const CM = Cars as unknown as CarsMod;
const roofP = (id: SceneId, t: number): V => CM.roofPoint?.(id, t) ?? [A.junkyard.car - 130, FLOOR_Y - 240];
const hoodP = (id: SceneId, t: number): V => CM.hoodPoint?.(id, t) ?? [A.redo.car - 80, FLOOR_Y - 175];
const chalkP = (t: number): V => CM.redoChalk?.(t) ?? [640, 1150];

// ---------------------------------------------------------------- gaits + poses (local units, facing +x)
const G_STRIDE: Gait = { L: 112, duty: 0.6, lift: 22, bob: 4, lean: 7, head: -6, arm: 24, bend: 26 };
const G_SWAG: Gait = { L: 96, duty: 0.6, lift: 18, bob: 4.5, lean: 2, head: -8, arm: 14, bend: 30 };
const G_W: Gait = { L: 92, duty: 0.6, lift: 20, bob: 3.5, lean: 6, head: 2, arm: 22, bend: 22 };
const AR = 142;

const STAND = (t: number, seed = 0, o: Partial<PoseX> = {}): PoseX => {
  const b = breath(t, seed);
  return { hip: [0, -H + 1 + b * 1.3], lean: 2 + b * 0.7, head: 2 + Math.sin(t * 0.05 + seed) * 2, hN: [8 + b * 1.5, AR - 8], hF: [-4 - b, AR - 8], fN: [15, 0], fF: [-15, 0], elbow: 1, ...o };
};
/** seated on SETS-A's chair (seat top FLOOR_Y-98 = 114 local): hips at -121 */
const SIT = (t: number, o: Partial<PoseX> = {}): PoseX => {
  const b = breath(t, 3, 0.1);
  return { hip: [0, -121], lean: 8 + b * 0.8, head: 10, hN: [56, 102], hF: [48, 106], fN: [88, 0], fF: [104, 0], elbow: 1, ...o };
};
/** on the back on a creeper (head toward -x local); up 0..1 = propped on the elbows looking up */
const LIE = (t: number, up = 0, o: Partial<PoseX> = {}): PoseX => {
  const b = breath(t, 5, 0.12);
  return elb({ hip: [0, -30], lean: -84 + up * 26, head: -6 - up * 26 + b, hN: [70 - up * 50, -14 + up * 40], hF: [64 - up * 46, -8 + up * 44], fN: [128, 0], fF: [112, 0], elbow: 1, ...o },
    [30, -30 + up * 50], [26, -26 + up * 50]);
};
/** sitting on the floor, back against something behind */
const FLOORSIT = (t: number, o: Partial<PoseX> = {}): PoseX => {
  const b = breath(t, 9, 0.07);
  return { hip: [0, -12], lean: -16 + b * 1.2, head: 58 + b * 2, hN: [104, 36], hF: [24, 126], fN: [104, 0], fF: [86, 0], elbow: 1, ...o };
};

// ================================================================= REUNION (0-300)
const RE = A.reunion;
const TOM_DANGLE_X = 672;
const heroReunion = (t: number): Fig => {
  const wipe = t < 52 ? 1 : 1 - sm(52, 60, t);
  const lookUp = sm(34, 48, t), shame = sm(150, 175, t) * (1 - sm(228, 240, t)), dangleBack = sm(132, 145, t) * (1 - sm(212, 222, t));
  const look = sm(238, 252, t), grip = ease.inOut(clamp((t - 256) / 32));
  const w = t * 0.42;
  let hN: V = [58 + 9 * Math.sin(w) * wipe, 100 + 4 * Math.cos(w) * wipe], hF: V = [50 + 3 * Math.sin(w + 1) * wipe, 104];
  // look at the hands: lift them in front of the chest
  hN = lerpV(hN, [74, 6], look); hF = lerpV(hF, [64, 14], look);
  const tr = grip > 0.2 ? trem(t, 1.6 * grip, 4) : 0;
  hN = add2(hN, [tr, tr * 0.6]); hF = add2(hF, [-tr * 0.7, tr]);
  const head = lerp(lerp(30, -2, lookUp), 24, Math.max(shame, 0)) - 10 * dangleBack + 14 * look + 6 * pulse(t, 290, 4, 30);
  const lean = 8 - 7 * dangleBack + 8 * shame + 10 * look;
  const pose = SIT(t, { head, lean, hN, hF });
  return mk([[0, () => ({ x: RE.heroSeat, pose, flip: true })]], t, 5, { tone: "white", grease: 1, fist: grip });
};

const tomShoulder = (x: number, lean: number): V => [x + s * Math.sin((lean * Math.PI) / 180) * 124, FLOOR_Y - s * (H - 4 + Math.cos((lean * Math.PI) / 180) * 124)];
const heroFace = (): V => [RE.heroSeat - s * 26, FLOOR_Y - s * 273];
const TOM_PH: Ph[] = [
  [-30, (t) => {
    // in from tomFrom, already mid-stride at f0, a decelerating stop at tomStop by 45 (the gait phase follows the distance)
    const x = lerp(RE.tomFrom, RE.tomStop, cruise(0.55)(clamp((t + 14) / 60)));
    return { ...mover(0, 1, RE.tomFrom, x, G_STRIDE, false, s, () => 1, 0.3)(1), x, flip: false };
  }],
  // line 1: stops, chest out, pokes a finger at the rag and the greasy hands
  [44, (t) => {
    const jab = pulse(t, 62, 5, 9) + pulse(t, 96, 5, 9) + 0.5 * pulse(t, 112, 4, 8);
    const sh = tomShoulder(RE.tomStop, -2);
    const tgt = rel(sh, false, [RE.heroSeat - 70, FLOOR_Y - 120]);
    const ext = 0.78 + 0.12 * jab, ang = Math.atan2(tgt[1], tgt[0]);
    const p = elb({ ...STAND(t, 1), hip: [4 + 6 * jab, -H + 3], lean: -2 + 6 * jab, head: -8 + 10 * jab + 8 * sm(70, 90, t), hN: [Math.cos(ang) * AR * ext, Math.sin(ang) * AR * ext], hF: [8, 112], fN: [26, 0], fF: [-22, 0] },
      [20, 50], [-44, 40]);
    return { x: RE.tomStop, pose: p, flip: false };
  }, 10],
  // line 2: steps in, dangles the gold key in front of his face, chuckles with the table
  [126, (t) => {
    const sh = tomShoulder(TOM_DANGLE_X, -6);
    const face = heroFace(), lift = sm(128, 140, t);
    const tgt = rel(sh, false, [face[0] - 34, face[1] - 26]);
    const laugh = sm(140, 150, t) * (1 - sm(200, 212, t)), sh2 = laugh * Math.abs(Math.sin(t * 0.55));
    const hN: V = add2(lerpV([20, 100], tgt, lift), [2 * Math.sin(t * 0.5), 1.5 * Math.sin(t * 0.9)]);
    const p = elb({ ...STAND(t, 1), hip: [-2 - 3 * laugh, -H + 3 + 3 * sh2], lean: -6 - 8 * laugh, head: -6 - 18 * laugh, hN, hF: [8, 112], fN: [22, 0], fF: [-26, 0] },
      [26, 40], [-44, 40]);
    return { x: TOM_DANGLE_X, pose: p, flip: false };
  }, 14],
  // pockets it
  [214, (t) => {
    const k = sm(214, 226, t);
    const p = elb({ ...STAND(t, 1), hip: [0, -H + 2], lean: -4, head: -6, hN: lerpV([70, -10], [6, 116], k), hF: [8, 112], fN: [22, 0], fF: [-26, 0] }, [22, 40], [-44, 40]);
    return { x: TOM_DANGLE_X, pose: p, flip: false };
  }, 6],
  // turns and swaggers off to the left (hands in pockets)
  [230, (t) => {
    const m = mover(230, 330, TOM_DANGLE_X, -60, G_SWAG, true, s, (u) => u * u * (1.6 - 0.6 * u), 0)(t);
    const p = elb({ ...m.pose, hN: [10, 112], hF: [4, 114] }, [26, 44], [-40, 44]);
    return { ...m, pose: p };
  }, 12],
];
const tomReunion = (t: number): Fig => mk(TOM_PH, t, 4, { tone: "grey", outfit: "suit" });

/** the classmates: two groups; one swings car keys, one shows a ring; they laugh 140-205 */
const LAUGH0 = B.laugh[0], LAUGH1 = B.laugh[1];
const laughK = (t: number, d = 0) => sm(LAUGH0 + d, LAUGH0 + d + 8, t) * (1 - sm(LAUGH1 - 4, LAUGH1 + 10, t));
const classmates = (t: number): Fig[] => {
  const [g1, g2] = RE.groupsX;
  const out: Fig[] = [];
  // C1: swings keys around a finger, then laughs head back
  {
    const L = laughK(t, 0), sh = L * Math.abs(Math.sin(t * 0.6));
    const spin = t * 0.5;
    const hN: V = lerpV([46 + 6 * Math.cos(spin), 26 + 6 * Math.sin(spin)], [30, 70], L);
    const p = elb({ ...STAND(t, 2), hip: [0, -H + 2 + 4 * sh], lean: 2 - 12 * L, head: 4 - 28 * L + 6 * sh, hN, hF: lerpV([-2, AR - 8], [26, 82], L), fN: [18, 0], fF: [-16, 0] }, [8, 50], [10, 50]);
    out.push(mk([[0, () => ({ x: g1 - 60, pose: p, flip: false })]], t, 1, { tone: "grey" }));
  }
  // C2 (dark): arms folded listening, turns to the hero and laughs bent over, slapping a knee
  {
    const L = laughK(t, 4), slap = L * Math.max(0, Math.sin(t * 0.7));
    const p0 = elb({ ...STAND(t, 7), hN: [34, 56], hF: [40, 50], head: 8 }, [4, 64], [10, 62]);
    const p1: PoseX = elb({ ...STAND(t, 7), hip: [-6, -H + 14], lean: 30 + 4 * slap, head: 10 - 14 * slap, hN: [70, 140 - 24 * slap], hF: [40, 96], fN: [30, 0], fF: [-24, 0] }, [30, 50], [30, 50]);
    out.push(mk([[0, st(g1 + 40, true, () => p0)], [LAUGH0 + 2, st(g1 + 40, false, () => p1), 12], [LAUGH1 + 6, st(g1 + 40, true, () => p0), 14]], t, 2, { tone: "dark" }));
  }
  // C3: holds up the back of a hand with the ring, then laughs, hand on the chest
  {
    const L = laughK(t, 2), sh = L * Math.abs(Math.sin(t * 0.5 + 1));
    const show = 1 - L, wig = Math.sin(t * 0.3) * 3 * show;
    const p = elb({ ...STAND(t, 4), hip: [0, -H + 2 + 3 * sh], lean: -2 - 10 * L, head: -4 - 24 * L, hN: lerpV([44 + wig, -50], [30, 50], L), hF: [-4, AR - 8], fN: [16, 0], fF: [-16, 0] }, [40, 16], [0, 60]);
    out.push(mk([[0, () => ({ x: g2 - 15, pose: p, flip: false })]], t, 1, { tone: "grey" }));
  }
  // C4: leans in to look at the ring, then turns, points at the hero and laughs
  {
    const L = laughK(t, 6), sh = L * Math.abs(Math.sin(t * 0.62 + 2));
    const p0 = elb({ ...STAND(t, 8), hip: [4, -H + 4], lean: 14, head: 16, hN: [20, 100], hF: [-10, 120] }, [10, 60], [0, 60]);
    const p1: PoseX = { ...STAND(t, 8), hip: [0, -H + 3 + 3 * sh], lean: -8 - 4 * sh, head: -20 - 6 * sh, hN: armAt(82, 6), hF: [16, 96], fN: [24, 0], fF: [-20, 0] };
    out.push(mk([[0, st(g2 + 75, true, () => p0)], [LAUGH0 + 4, st(g2 + 75, false, () => p1), 12], [LAUGH1 + 8, st(g2 + 75, true, () => p0), 14]], t, 2, { tone: "grey" }));
  }
  return out;
};

// ================================================================= JUNKYARD (300-390)
const JY = A.junkyard;
const BILL_T = [304, 312, 320, 328, 336];
const billsGiven = (t: number) => BILL_T.filter((b) => t >= b + 5).length;
const junkPalm = (t: number): V => {
  const close = sm(342, 352, t);
  return [JY.junkman + s * lerp(70, 30, close) + 10, FLOOR_Y - s * (H + 120) + s * lerp(38, 58, close)];
};
const heroJunk = (t: number): Fig => {
  const sh0: V = [JY.hero - s * 20, FLOOR_Y - s * (H + 120)];
  const palm = junkPalm(342);
  const reach = BILL_T.reduce((m, b) => Math.max(m, bump(t, b, 8)), 0);
  const pr = rel(sh0, true, [palm[0], palm[1] - 10]);
  const count = (tt: number): PoseX => elb({ ...STAND(tt, 3), hip: [0, -H + 3], lean: 9 + 3 * reach, head: 22, hN: lerpV([40, 52], pr, reach), hF: [42, 58], fN: [20, 0], fF: [-18, 0] }, [10, 60], [6, 62]);
  const roof = roofP("junkyard", t);
  const PX = 400;
  const shR: V = [PX + s * 16, FLOOR_Y - s * (H + 120)];
  const pat = (tt: number): PoseX => {
    const tap = Math.max(bump(tt, 372, 7), bump(tt, 380, 7));
    const tgt = rel(shR, false, [roof[0] + 6, roof[1] - 4 - 22 * tap]);
    return elb({ ...STAND(tt, 3), hip: [4, -H + 3], lean: 8, head: -2 + 4 * tap, hN: tgt, hF: [-2, AR - 10], fN: [22, 0], fF: [-18, 0] }, [30, 30], [-4, 60]);
  };
  return mk([
    [0, st(JY.hero, true, count)],
    [343, st(JY.hero, true, (tt) => ({ ...count(tt), hN: [10, AR - 8], hF: [-2, AR - 8], head: 4 })), 6],
    [350, mover(350, 368, JY.hero, PX, G_W, false, s), 8],
    [368, st(PX, false, pat), 6],
  ], t, 5, { tone: "white" });
};
const junkman = (t: number): Fig => {
  const nod = BILL_T.reduce((m, b) => Math.max(m, bump(t, b + 4, 8)), 0);
  const close = sm(342, 352, t), nod2 = bump(t, 352, 10);
  const p = elb({ ...STAND(t, 6), hip: [0, -H + 6], lean: 10 + 4 * close, head: 24 + 8 * nod - 14 * close + 12 * nod2, hN: lerpV([70, 38], [30, 58], close), hF: [-6, AR - 10], fN: [18, 0], fF: [-18, 0] }, [24, 60], [0, 60]);
  return mk([[0, st(JY.junkman, false, () => p)]], t, 4, { tone: "dark", outfit: "apron" });
};

// ================================================================= HELP WANTED (390-480)
const HW = A.helpwanted;
const CARD_AT: V = HELP_CARD_AT;
const HW_STAND = HW.heroCard + 40; // close enough to reach the card in the door glass
const heroHelp = (t: number): Fig => {
  const shC: V = [HW_STAND + s * 10, FLOOR_Y - s * (H + 120)];
  const grab = (tt: number): PoseX => {
    const up = sm(411, 419, tt), yank = sm(420, 425, tt), look = sm(426, 434, tt) * (1 - sm(442, 450, tt));
    let hN: V = lerpV([8, AR - 8], rel(shC, false, CARD_AT), up);
    hN = lerpV(hN, [64, 10], yank);
    hN = lerpV(hN, [78, 26], look);
    return elb({ ...STAND(tt, 2), hip: [-6 * yank, -H + 2 - 6 * up * (1 - yank)], lean: 4 - 8 * yank + 6 * look, head: -14 * up + 18 * look - 8 * pulse(tt, 444, 3, 8), hN, hF: [-6, AR - 8], fN: [18, -4 * up * (1 - yank)], fF: [-20, 0] }, [30, 20], [-4, 60]);
  };
  return mk([
    [380, mover(386, 412, HW.heroFrom, HW_STAND, G_W, false, s, cruise(0.6), 0.25)],
    [411, st(HW_STAND, false, grab), 6],
    // steps in under the half-open roller door
    [448, (tt) => ({ ...mover(448, 472, HW_STAND, HW_IN, G_W, false, s, ease.inOut, 0, (_q, p) => ({ ...p, hN: [40, 60] }))(tt), depth: sm(452, 472, tt) * 0.8 }), 6],
    [472, (tt) => ({ x: HW_IN, pose: elb({ ...STAND(tt, 2), head: 22, lean: 6, hN: [40, 60] }, [20, 50], [-4, 60]), flip: false, depth: 0.8 }), 6],
  ], t, 5, { tone: "white" });
};
const HW_IN = 690; // the hero's last spot, on the threshold of the roller-door opening (x 650-1050)
const MECH_HW = 870, MECH_DEPTH = 1.5;
const oldMechHelp = (t: number): Fig => {
  const roll = ease.out(clamp((t - 434) / 22));
  const x = lerp(MECH_HW + 130, MECH_HW, roll);
  const up = sm(456, 468, t);
  const pushes = roll < 1 ? Math.abs(Math.sin(t * 0.5)) * (1 - roll) : 0;
  const p = LIE(t, up, { hN: lerpV([20 - 30 * pushes, -60 + 30 * pushes], [20, 20], up) });
  return mk([[0, () => ({ x, pose: p, flip: false, depth: MECH_DEPTH })]], t, 4, { tone: "grey", outfit: "cap", noShadow: true });
};

// ================================================================= REDO (480-570)
const RD = A.redo;
const PULLS = [481, 489, REDO_SPUTTER[0] - 6];
const heroRedo = (t: number): Fig => {
  const hood = hoodP("redo", t);
  const shW: V = [RD.hero + s * 60, FLOOR_Y - s * 285];
  const work = (tt: number): PoseX => {
    const pull = PULLS.reduce((m, b) => Math.max(m, clamp((tt - b) / 6) * (tt < b + 8 ? 1 : 0)), 0);
    const tgt = rel(shW, false, [hood[0] + 10, hood[1] + 14]);
    const hN: V = add2(tgt, [-6 * pull, 12 * pull]);
    return elb({ hip: [-10 - 4 * pull, -H + 8], lean: 36 + 4 * pull, head: 18, hN, hF: rel(shW, false, [hood[0] + 70, hood[1] - 2]), fN: [34, 0], fF: [-32, 0], elbow: 1 }, [10, 70], [30, 60]);
  };
  const recoil = (tt: number): PoseX => {
    const c1 = pulse(tt, 512, 3, 6) + pulse(tt, 520, 3, 6);
    const wave = sm(506, 512, tt) * (1 - sm(526, 532, tt));
    return elb({ hip: [-8, -H + 12 + 6 * c1], lean: -8 + 26 * c1, head: -16 + 30 * c1, hN: lerpV([38, -46], [60 + 26 * Math.sin(tt * 0.9), -30], wave), hF: [30, 60], fN: [30, 0], fF: [-36, 0], elbow: -1 }, [50, -10], [20, 50]);
  };
  const wipeFace = (tt: number): PoseX => {
    const k = sm(542, 556, tt), up = sm(536, 543, tt) * (1 - sm(558, 566, tt));
    const hN: V = lerpV([10, AR - 10], lerpV([58, -64], [-30, -66], k), up);
    return elb({ ...STAND(tt, 5), hip: [0, -H + 5], lean: 6 + 6 * up, head: 14 + 6 * up, hN, hF: [-4, AR - 10], fN: [22, 0], fF: [-22, 0] }, [60, -10], [-4, 60]);
  };
  return mk([
    [0, st(RD.hero, false, work, 0.7)],
    [REDO_SPUTTER[0] + 1, st(RD.hero - 50, false, recoil, 0.3), 6],
    [534, st(RD.hero - 50, false, wipeFace, 0.2), 8],
  ], t, 5, { tone: "white", grease: 0.6 });
};
/** the old mechanic shakes his head, walks over, crouches and chalks REDO on the doors (hand on cars.redoChalk) */
const oldMechRedo = (t: number): Fig => {
  const C0 = REDO_CHALK[0], C1 = REDO_CHALK[1];
  const xAt = (tt: number) => lerp(700, 790, clamp((tt - C0) / (C1 - C0)));
  const watch = (tt: number): PoseX => {
    const shake = sm(504, 508, tt) * (1 - sm(516, 520, tt));
    return elb({ ...STAND(tt, 6), hip: [0, -H + 6], lean: 10, head: 14 + 9 * Math.sin(tt * 1.3) * shake, hN: [34, 56], hF: [40, 50] }, [4, 64], [10, 62]);
  };
  const chalk = (tt: number): St => {
    const x = xAt(tt), down = sm(C0 - 8, C0 - 1, tt) * (1 - sm(C1 + 4, C1 + 12, tt));
    const pose: PoseX = { hip: [-6 - 14 * down, -H + 6 + 34 * down], lean: 12 + 44 * down, head: 20 + 14 * down, hN: [20, AR - 10], hF: [30, 70], fN: [40, 0], fF: [-36, 0], elbow: 1 };
    const tip = chalkP(Math.min(Math.max(tt, C0), C1));
    const aimed = aim(pose, x, true, s, FLOOR_Y, tip);
    return { x, pose: { ...pose, hN: lerpV([20, AR - 10], aimed, down) }, flip: true };
  };
  return mk([
    [0, st(RD.oldMech, true, watch)],
    [514, mover(514, C0 - 4, RD.oldMech, 700, G_W, true, s), 6],
    [C0 - 6, chalk, 6],
  ], t, 4, { tone: "grey", outfit: "cap" });
};

// ================================================================= 3 AM (570-660)
const SIT_X = 300, LIE_X = 232, UNDER_X = 430;
const SLIDE0 = NIGHT_UNDER, SLIDE1 = NIGHT_UNDER + 22;
const creeperX = (t: number) => lerp(LIE_X, UNDER_X, ease.inOut(clamp((t - SLIDE0) / (SLIDE1 - SLIDE0))));
const heroNight = (t: number): Fig => {
  const sleep = (tt: number): PoseX => FLOORSIT(tt);
  const jerk = (tt: number): PoseX => {
    const k = sm(603, 607, tt), rub = sm(606, 609, tt) * (1 - sm(612, 615, tt));
    return { ...FLOORSIT(tt), lean: lerp(-16, 6, k), head: lerp(58, -8, k) + 16 * rub, hN: lerpV(lerpV([104, 36], [70, -20], k), [36, -36], rub), hF: lerpV([24, 126], [30, 110], k) };
  };
  const lie = (tt: number): PoseX => {
    const push = tt > SLIDE0 && tt < SLIDE1 ? Math.sin((tt - SLIDE0) * 0.7) : 0;
    return LIE(tt, 0, { fN: [118 + 18 * push, 0], fF: [104 - 18 * push, 0], hN: [70, -20], hF: [60, -14] });
  };
  return mk([
    [0, st(SIT_X, true, sleep)],
    [602, st(SIT_X, true, jerk), 2],
    [611, (tt) => ({ x: creeperX(tt), pose: lie(tt), flip: true }), 10],
  ], t, 5, { tone: "white", noShadow: t > 615 });
};

// ================================================================= CERTIFIED (660-750)
const CE = A.certified;
const STOOL = 46; // step stool height (world px)
const certBottom = (t: number): V => {
  const k = clamp((t - (CERT_PIN_T - 6)) / 10), dy = (1 - ease.out(k)) * 36;
  return [CE.cert[0] - 70, CE.cert[1] + 90 + dy];
};
const oldMechCert = (t: number): Fig => {
  // stands beside the stool, steps up onto it (stepping blend lifts the feet), holds the frame's bottom edge as it slides up,
  // presses the pin at CERT_PIN_T, steps down and presents the certificate to the hero
  const pin = (x: number, on: number) => (tt: number): St => {
    const lift = on * (STOOL / s);
    const up = sm(676, 684, tt) * (1 - sm(696, 700, tt)), push = pulse(tt, CERT_PIN_T, 3, 6);
    const present = sm(710, 720, tt) * (1 - sm(738, 748, tt));
    const pose: PoseX = { ...STAND(tt, 6), hip: [0, -H - lift - 6 * up], lean: -3 * up + 8 * present, head: -28 * up + 4 + 8 * present - 6 * push,
      hN: [10, AR - 10], hF: [-4, AR - 10], fN: [16, -lift - 6 * up], fF: [-14, -lift - 6 * up], elbow: 1 };
    const tgt = add2(aim(pose, x, false, s, FLOOR_Y, certBottom(Math.max(tt, CERT_PIN_T - 6))), [6 * push, -4 * push]);
    return { x, pose: elb({ ...pose, hN: lerpV(lerpV([10, AR - 10], tgt, up), [96, 16], present) }, [40, -20], [-4, 60]), flip: false };
  };
  return mk([[0, pin(CE.oldMech - 70, 0)], [668, pin(CE.oldMech, 1), 10], [700, pin(CE.oldMech - 70, 0), 10]], t, 4, { tone: "grey", outfit: "cap" });
};
const heroCert = (t: number): Fig => {
  const pre = (tt: number): PoseX => {
    const lean = sm(676, 690, tt);
    return elb({ ...STAND(tt, 2), hip: [0, -H + 2], lean: 2 + 8 * lean, head: 4 - 14 * lean, hN: [20, 100], hF: [10, 104] }, [20, 60], [10, 60]);
  };
  const jump = (tt: number): St => {
    const load = sm(698, 704, tt) * (1 - sm(704, 707, tt)), air = clamp((tt - 705) / 16), lift = air > 0 && air < 1 ? Math.sin(Math.PI * air) * 70 : 0;
    const land = pulse(tt, 722, 2, 6);
    const pump = tt > 726 ? Math.abs(Math.sin((tt - 726) * 0.32)) : 0;
    const arms = sm(703, 708, tt);
    const hN = lerpV([30, 90], [66, -123 + 6 * pump], arms), hF = lerpV([10, 96], [-60, -126 + 6 * pump], arms);
    const p: PoseX = { hip: [0, -H + 40 * load + 34 * land - lift / s + 4 * pump], lean: 18 * load - 6 * arms + 10 * land, head: -10 - 14 * arms, hN, hF, fN: [18, -lift / s * 0.4], fF: [-18, -lift / s * 0.4], elbow: 1 };
    return { x: CE.hero, pose: p, flip: true, strain: 0.2 };
  };
  return mk([[0, st(CE.hero, true, pre)], [697, jump, 4]], t, 5, { tone: "white", fist: sm(700, 706, t) });
};

// ================================================================= OPEN (750-840)
const OP = A.open;
const SIGN_AT: V = [OPEN_SIGN.x + OPEN_SIGN.w / 2 - 22, OPEN_SIGN.y + OPEN_SIGN.h / 2 - 8]; // its lower right corner
const heroOpen = (t: number): Fig => {
  const F0 = OPEN_SIGN.flip[0], F1 = OPEN_SIGN.flip[1];
  const flipSign = (tt: number): St => {
    const up = sm(F0 - 10, F0 - 2, tt) * (1 - sm(F1 + 2, F1 + 8, tt)), arc = clamp((tt - F0) / (F1 - F0));
    const p = add2(SIGN_AT, [-Math.sin(arc * Math.PI) * 40, -Math.sin(arc * Math.PI) * 26]);
    const pose: PoseX = { ...STAND(tt, 2), hip: [2, -H + 3 - 6 * up], lean: 4, head: -12 * up, hN: [8, AR - 10], hF: [-4, AR - 10], fN: [20, -5 * up], fF: [-18, 0] };
    return { x: OP.hero, pose: elb({ ...pose, hN: lerpV([8, AR - 10], aim(pose, OP.hero, true, s, FLOOR_Y, p), up) }, [40, 10], [-4, 60]), flip: true };
  };
  const arms = (tt: number): PoseX => {
    const up = sm(812, 822, tt), down = sm(830, 840, tt), look = Math.sin((tt - 812) * 0.12);
    const k = up * (1 - 0.5 * down);
    return { ...STAND(tt, 2), hip: [0, -H + 2 - 4 * k], lean: -4 * k, head: -6 - 18 * k + 8 * look * up, hN: lerpV([10, AR - 8], [44, -132], k), hF: lerpV([-4, AR - 8], [-36, -134], k), fN: [24, 0], fF: [-24, 0], elbow: 1 };
  };
  return mk([
    [0, mover(746, F0 - 12, OP.hero + 170, OP.hero, G_W, true, s, ease.inOut, 0.2)],
    [F0 - 12, flipSign, 4],
    [F1 + 6, st(OP.hero + 40, true, (tt) => STAND(tt, 2, { head: -4 })), 8],
    [F1 + 14, st(OP.hero + 80, false, arms), 10],
  ], t, 5, { tone: "white" });
};

// ================================================================= BOOKED (840-930): inside the lit glass bay, spraying the classic black
const BK_Y = classicAt("booked", 900).y; // the bay floor (the car stands on it)
const BK_DEPTH = (FLOOR_Y - BK_Y) / 30;
const BK_S = s * (1 - 0.08 * BK_DEPTH);
const heroBooked = (t: number): Fig => {
  const spray = (tt: number): St => {
    const sp = sprayPoint(clamp(tt, PAINT[0], PAINT[1] + 8));
    const x = clamp(sp[0] - 74, 330, 770);
    const ph = (x - 330) / ((BK_S * G_W.L) / G_W.duty);
    const walk = gait(ph, G_W);
    const pose: PoseX = { ...walk, lean: 8, head: 6, hF: [40, 50], elbow: 1 };
    const hN = aim(pose, x, false, BK_S, BK_Y, sp);
    return { x, pose: elb({ ...pose, hN }, [30, 30], [10, 60]), flip: false, depth: BK_DEPTH };
  };
  return mk([[0, spray]], t, 3, { tone: "white" });
};

// ================================================================= exports
type Cast = Record<string, Fig>;
const castOf = (id: SceneId, t: number): Cast => {
  switch (id) {
    case "reunion": { const c: Cast = { hero: heroReunion(t), tom: tomReunion(t) }; classmates(t).forEach((f, i) => (c["c" + i] = f)); return c; }
    case "junkyard": return { hero: heroJunk(t), junk: junkman(t) };
    case "helpwanted": return { hero: heroHelp(t), mech: oldMechHelp(t) };
    case "redo": return { hero: heroRedo(t), mech: oldMechRedo(t) };
    case "night3am": return { hero: heroNight(t) };
    case "certified": return { hero: heroCert(t), mech: oldMechCert(t) };
    case "open": return { hero: heroOpen(t) };
    case "booked": return { hero: heroBooked(t) };
    default: return {};
  }
};
export const actorsA = (id: SceneId, t: number): Fig[] => Object.values(castOf(id, t));

export const headA = (who: Who, id: SceneId, t: number): V | null => {
  const c = castOf(id, t), f = c[who];
  if (!f) return null;
  const J = figJoints(f);
  return [J.top[0], J.top[1] - 16];
};

// ---------------------------------------------------------------- props in hands
const hands = (f: Fig) => figJoints(f);
/** the gold car key: fob + ring + blade, hanging from p (angle a in degrees, 0 = straight down) */
const GoldKey: React.FC<{ p: V; a: number; sc?: number }> = ({ p, a, sc = 1 }) => (
  <g transform={`translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${a.toFixed(1)}) scale(${sc})`}>
    <circle cx={0} cy={4} r={5} fill="none" stroke={INK} strokeWidth={4} />
    <circle cx={0} cy={4} r={5} fill="none" stroke="#d9d4c4" strokeWidth={1.8} />
    <rect x={-7} y={8} width={14} height={22} rx={6} fill={GOLD} stroke={INK} strokeWidth={2.4} />
    <rect x={-3.5} y={12} width={7} height={5} rx={2} fill="#fff3c8" opacity={0.8} />
    <path d="M-2 30 L2 30 L2 44 L-1 46 L-2 40 Z" fill="#c9ccd1" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
  </g>
);
const Bill: React.FC<{ p: V; a: number; k?: number }> = ({ p, a, k = 1 }) => (
  <g transform={`translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${a.toFixed(1)}) scale(${k})`}>
    <rect x={-17} y={-8} width={34} height={16} rx={2} fill="#7fa36b" stroke={INK} strokeWidth={2} />
    <rect x={-11} y={-4.5} width={22} height={9} rx={1.5} fill="none" stroke="#3f5a33" strokeWidth={1.4} />
    <circle cx={0} cy={0} r={3} fill="#3f5a33" />
  </g>
);
const Creeper: React.FC<{ x0: number; x1: number }> = ({ x0, x1 }) => (
  <g>
    <rect x={x0} y={FLOOR_Y - 24} width={x1 - x0} height={11} rx={4} fill="#3a3f47" stroke={INK} strokeWidth={3} />
    {[x0 + 18, x1 - 18].map((x, i) => <circle key={i} cx={x} cy={FLOOR_Y - 6} r={6} fill="#1b1d22" stroke={INK} strokeWidth={2} />)}
  </g>
);
const Wrench: React.FC<{ p: V; a: number }> = ({ p, a }) => (
  <g transform={`translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${a.toFixed(1)})`}>
    <path d="M-6 -3 L34 -3 L34 3 L-6 3 Z" fill="#b8bcc3" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
    <path d="M34 -8 A9 9 0 1 1 34 8 L40 3 L40 -3 Z" fill="#b8bcc3" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
  </g>
);
const deg = (v: V) => (Math.atan2(v[1], v[0]) * 180) / Math.PI;
const dirOf = (a: V, b: V): V => [b[0] - a[0], b[1] - a[1]];
/** sweat drops flying off a head (deterministic) */
const Sweat: React.FC<{ head: V; r: number; t: number; amt: number; side: number }> = ({ head, r, t, amt, side }) => {
  if (amt <= 0) return null;
  const drops = [0, 1, 2].map((i) => {
    const per = 16, ph = ((t + i * 5.3) % per) / per, a = (-60 - i * 25) * Math.PI / 180;
    const x = head[0] + side * (Math.cos(a) * (r + 6 + ph * 30)), y = head[1] + Math.sin(a) * (r + 6) + ph * ph * 40 - ph * 18;
    return <ellipse key={i} cx={x} cy={y} rx={3.2} ry={4.6} fill={WHITE} stroke={INK} strokeWidth={1.4} opacity={amt * (1 - ph)} />;
  });
  return <g>{drops}</g>;
};

export const HeldA: React.FC<{ id: SceneId; t: number }> = ({ id, t }) => {
  const c = castOf(id, t);
  if (id === "reunion") {
    const H0 = hands(c.hero), T = hands(c.tom), C1 = hands(c.c0), C3 = hands(c.c2);
    const ragFall = sm(240, 248, t);
    const ragAt = lerpV(lerpV(H0.handN, H0.handF, 0.5), [RE.heroSeat - 44, FLOOR_Y - 112], ragFall);
    const swing = t < 128 ? 20 * Math.sin(t * 0.35) : 0, dangle = 14 * Math.sin(t * 0.21) * Math.exp(-Math.max(0, t - 150) / 90);
    const keyShown = t < 222;
    const spin = t * 0.5;
    return (
      <g>
        {/* the grease rag */}
        <path d={`M${ragAt[0] - 18} ${ragAt[1] - 6} q10 -8 20 -2 q10 -6 18 2 l-4 16 q-12 6 -30 2 z`} fill="#cfc8b8" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
        <ellipse cx={ragAt[0] - 4} cy={ragAt[1] + 2} rx={6} ry={3.5} fill="#3a342c" opacity={0.8} />
        <ellipse cx={ragAt[0] + 9} cy={ragAt[1] - 1} rx={3.5} ry={2.5} fill="#3a342c" opacity={0.7} />
        {/* Tom's gold key */}
        {keyShown && <GoldKey p={T.handN} a={t >= 128 ? dangle : swing} sc={t >= 128 ? 1.2 : 0.9} />}
        {/* classmate 1 spins car keys around a finger */}
        {laughK(t) < 0.5 && <g transform={`translate(${C1.handN[0]} ${C1.handN[1]}) rotate(${(spin * 57) % 360})`}><circle r={7} fill="none" stroke={INK} strokeWidth={3.4} /><circle r={7} fill="none" stroke="#c9ccd1" strokeWidth={1.6} /><rect x={4} y={4} width={10} height={16} rx={3} fill="#2b2e34" stroke={INK} strokeWidth={2} /></g>}
        {/* classmate 3's ring: a small sparkle on the raised hand */}
        {laughK(t, 2) < 0.4 && <g transform={`translate(${C3.handN[0] + 4} ${C3.handN[1] - 6})`}>
          <circle r={4.5} fill="none" stroke={WHITE} strokeWidth={2.2} />
          <path d={`M0 ${-12 - 3 * Math.sin(t * 0.4)} L2 -3 L${11 + 3 * Math.sin(t * 0.4)} -1 L2 1 L0 9 L-2 1 L-9 -1 L-2 -3 Z`} fill={WHITE} opacity={0.85} />
        </g>}
      </g>
    );
  }
  if (id === "junkyard") {
    const Hh = hands(c.hero), J = hands(c.junk), n = billsGiven(t), palm = J.handN;
    const reach = BILL_T.find((b) => t >= b && t < b + 6);
    return (
      <g>
        {Array.from({ length: Math.max(0, 5 - n - (reach !== undefined ? 1 : 0)) }, (_, i) => <Bill key={"s" + i} p={[Hh.handF[0] - 4, Hh.handF[1] - 4 - i * 3]} a={-8 + i * 3} />)}
        {reach !== undefined && <Bill p={[Hh.handN[0] - 4, Hh.handN[1] - 4]} a={-14} />}
        {t < 352 && Array.from({ length: n }, (_, i) => <Bill key={"p" + i} p={[palm[0] + 6, palm[1] - 6 - i * 3]} a={6 - i * 4} />)}
        {t >= 352 && t < 362 && <Bill p={[palm[0], palm[1] - 4]} a={60} k={0.9} />}
      </g>
    );
  }
  if (id === "helpwanted") {
    const Hh = hands(c.hero), M = c.mech;
    const held = t >= 425;
    const cardP: V = held ? Hh.handN : CARD_AT;
    const cx = M.x;
    return (
      <g>
        <g transform={`translate(${cx} ${M.y}) scale(${M.s / s}) translate(${-cx} ${-FLOOR_Y})`}><Creeper x0={cx - 140} x1={cx + 30} /></g>
        {held && (
          <g transform={`translate(${(cardP[0] + 22).toFixed(1)} ${(cardP[1] - 34).toFixed(1)}) rotate(${t < 446 ? 3 : 8}) scale(0.8)`}>
            <rect x={-50} y={-40} width={100} height={80} fill="#f0eee8" stroke={INK} strokeWidth={3} />
            <rect x={-14} y={-46} width={28} height={10} fill="#c9c4b4" />
            <text x={0} y={-6} textAnchor="middle" fontFamily={'"Segoe UI", Arial, sans-serif'} fontWeight={900} fontSize={30} letterSpacing={1} fill={INK}>HELP</text>
            <text x={0} y={26} textAnchor="middle" fontFamily={'"Segoe UI", Arial, sans-serif'} fontWeight={900} fontSize={23} letterSpacing={1} fill={INK}>WANTED</text>
          </g>
        )}
      </g>
    );
  }
  if (id === "redo") {
    const Hh = hands(c.hero), M = hands(c.mech);
    const wr = t < 506;
    const heat = t < 506 ? 0.9 : t < 540 ? 0.6 : 0.3;
    return (
      <g>
        {wr && <Wrench p={Hh.handN} a={deg(dirOf(Hh.elbowN, Hh.handN)) + 40} />}
        {!wr && t < 538 && <Wrench p={Hh.handF} a={100} />}
        {t > 530 && t < 562 && <rect x={M.handN[0] - 4} y={M.handN[1] - 3} width={9} height={5} rx={1.5} fill={WHITE} stroke={INK} strokeWidth={1.4} />}
        <Sweat head={Hh.head} r={Hh.headR} t={t} amt={heat} side={-1} />
      </g>
    );
  }
  if (id === "certified") {
    const x = CE.oldMech;
    return (
      <g stroke={INK} strokeWidth={3} strokeLinejoin="round">
        <rect x={x - 34} y={FLOOR_Y - STOOL} width={68} height={9} rx={2} fill="#4a4f57" />
        <path d={`M${x - 28} ${FLOOR_Y - STOOL + 9} L${x - 34} ${FLOOR_Y} M${x + 28} ${FLOOR_Y - STOOL + 9} L${x + 34} ${FLOOR_Y} M${x - 31} ${FLOOR_Y - 18} L${x + 31} ${FLOOR_Y - 18}`} fill="none" strokeWidth={5} stroke="#2c3037" />
      </g>
    );
  }
  if (id === "night3am") {
    const x = creeperX(t);
    return <Creeper x0={x - 20} x1={x + 160} />;
  }
  if (id === "booked") {
    const Hh = hands(c.hero), g = Hh.handN;
    const puffs = [0, 1, 2, 3, 4].map((i) => {
      const ph = ((t * 0.07 + i / 5) % 1);
      return <circle key={i} cx={g[0] + 16 + ph * 70} cy={g[1] - 2 + Math.sin(i * 2.1) * 8 * ph} r={5 + ph * 16} fill="#2a2d33" opacity={0.55 * (1 - ph)} />;
    });
    return (
      <g>
        {puffs}
        <g transform={`translate(${g[0].toFixed(1)} ${g[1].toFixed(1)})`}>
          <path d="M-6 0 L-8 16 L-2 16 L0 4 Z" fill="#3a3f47" stroke={INK} strokeWidth={2} />
          <rect x={-8} y={-8} width={24} height={9} rx={3} fill="#b8bcc3" stroke={INK} strokeWidth={2} />
          <rect x={-2} y={-22} width={11} height={14} rx={3} fill="#555a62" stroke={INK} strokeWidth={2} />
        </g>
      </g>
    );
  }
  return null;
};
