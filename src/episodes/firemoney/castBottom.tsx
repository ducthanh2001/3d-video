// FIREMONEY. CAST-BOTTOM: the SLOW lane couple ("A LITTLE EVERY DAY"). Calm, close, one piece of wood at a time.
// Side view, both face the fire (+x). He sits left (SEAT.man), she right (SEAT.woman, next to the PILE). No faces: all feeling is
// in the body (lean, head tilt, shoulders, how close they sit).
//  0-25 she lobs ONE log in (frame 0 = mid-swing) · 45-95 palms to the fire · every SLOW_LOGS frame one of them takes ONE log from
//  the pile and lobs it in (she reaches it seated; on his turns she takes it off the pile and passes it back to him, he lobs it
//  from his seat). Release = s-9: fire.tsx flies the log from handsBottom('woman', s-9).near (redirected to the real thrower) and
//  lands it at s · 110 PAYDAY: he glances, nods · 184-202 both slide closer · ~348-372 her head on his shoulder · 372 STORM: flinch, she hugs herself, his arm round her ·
//  386-476 he stands, walks behind her to the pile, pulls an ARMFUL, carries it behind the pile, dumps it in the fire, runs back,
//  shields her with his body, sits back holding her · 466-500 spring: shoulders drop · 494-530 "WE'RE RICH.": an open hand
//  raised toward the pile + fire, then back round her · 562-600 her head on his shoulder, slow breathing.
import React from "react";
import { V, clamp, lerp } from "../../kit/core";
import { armAt } from "../../kit/hero";
import { B, BENCH, EMBRACE, FIG_S, FIRE, GROUND_Y, INK, PILE, SEAT, SLOW_LOGS, Who } from "./tl";
import {
  AR, Fig, G_RUN, SCALE, Gait, H, Ph, PoseX, St, breath, elb, figJoints, finalize, mixX, mover, play, shOf, sm, solveX, trem,
} from "./rig";
import { litAt, snowAt, snowKeep } from "./world";

// ---------------------------------------------------------------- scale, seats, helpers
const SC: Record<Who, number> = SCALE;
/** hip height (local) when seated on the log */
const HY = (id: Who) => -(GROUND_Y - BENCH.y) / SC[id] - 9;
const MAN_C = SEAT.man + 22, WOMAN_C = SEAT.woman - 38; // seats after they move closer
const SLIDE = [184, 202] as const; // both slide closer on the log
const womanX = (t: number) => lerp(SEAT.woman, WOMAN_C, sm(SLIDE[0], SLIDE[1], t));
const manSeatX = (t: number) => lerp(SEAT.man, MAN_C, sm(SLIDE[0], SLIDE[1], t));
/** sliding along the log: two small hitches of the hips */
const hitch = (p: PoseX, t: number): PoseX => {
  const k = bump(t, SLIDE[0] - 2, SLIDE[0] + 3, SLIDE[1] - 4, SLIDE[1] + 2);
  return k > 0 ? { ...p, hip: [p.hip[0], p.hip[1] - 5 * Math.abs(Math.sin(((t - SLIDE[0]) / (SLIDE[1] - SLIDE[0])) * Math.PI * 2)) * k], lean: p.lean + 6 * k } : p;
};
/** where a log changes hands (his turns: she takes it off the pile and passes it to him) */
const handoff = (t: number): V => [(manSeatX(t) + womanX(t)) / 2 + 12, GROUND_Y - 150];
/** world (lane-local) point -> figure-local */
const toL = (p: V, x: number, s: number, flip = false): V => [((p[0] - x) / s) * (flip ? -1 : 1), (p[1] - GROUND_Y) / s];
/** hand target (shoulder-relative) that puts the hand on local point q */
const handTo = (p: PoseX, q: V): V => { const sh = shOf(p); return [q[0] - sh[0], q[1] - sh[1]]; };
const bump = (t: number, a: number, b: number, c: number, d: number) => sm(a, b, t) * (1 - sm(c, d, t));
/** where each of them takes a log from the pile (its upper-left logs) */
const GRIP: Record<Who, V> = { woman: [PILE.x - 44, GROUND_Y - 52], man: [PILE.x - 20, GROUND_Y - 46] };

// ---------------------------------------------------------------- who puts on which daily log (release = s - 9, see fire.tsx)
type Toss = { s: number; who: Who; r: number };
/** the one log that falls inside the storm is part of his armful dump (no separate toss) */
const STORM_LOG = SLOW_LOGS.find((q) => q >= B.STORM[0] && q <= B.STORM[1]) ?? -1;
/** his turns by index (she takes the log off the pile and passes it to him); 140 stays hers so he is free for "KEEP THE REST." */
const MAN_IDX = [1, 2, 5, 7];
export const BOTTOM_LOGS: Toss[] = SLOW_LOGS.map((s, i) => ({ s, who: MAN_IDX.includes(i) || s === STORM_LOG ? "man" : "woman", r: s - 9 }));
const FIRST = BOTTOM_LOGS[0];
/** frame 0: she already holds the first log up ("JUST ONE TODAY.") when it leaves late enough */
const SHOW = FIRST.who === "woman" && FIRST.r >= 20;

// ---------------------------------------------------------------- poses (local, facing +x)
const SIT = (id: Who, t: number, seed: number): PoseX => {
  const hy = HY(id), b = breath(t, seed, 0.085);
  const p: PoseX = {
    hip: [0, hy + b * 0.7], lean: 6 + b * 1.1, head: 10 + Math.sin(t * 0.031 + seed) * 2.5,
    hN: [40, 80], hF: [40, 80], fN: [80, 0], fF: [98, -1], kN: [92, hy + 4], kF: [106, hy + 2], elbow: 1,
  };
  const j = solveX(p);
  return elb({ ...p, hN: handTo(p, [j.kN[0] - 8, j.kN[1] - 13]), hF: handTo(p, [j.kF[0] - 12, j.kF[1] - 12]) }, [22, 78], [26, 76]);
};
/** palms to the fire (a slow rub) */
const WARM = (b: PoseX, t: number, seed: number): PoseX => {
  const r = Math.sin(t * 0.42 + seed) * 4;
  return elb({ ...b, lean: b.lean + 10, head: 4, hN: [AR * 0.8 + r, -10 - r * 0.5], hF: [AR * 0.76 - r, -2] }, [56, 46], [52, 50]);
};
/** her: bent forward toward the pile, near hand on a log */
const W_PICK = (t: number, x: number): PoseX => {
  const b = SIT("woman", t, 1.3), p: PoseX = { ...b, hip: [b.hip[0] + 12, b.hip[1]], lean: 56, head: 24 };
  return elb({ ...p, hN: handTo(p, toL(GRIP.woman, x, SC.woman)) }, [56, 34], [26, 76]);
};
/** her: sitting up, turned a little back, holding the log out to him */
const W_PASS = (t: number, x: number): PoseX => {
  const b = SIT("woman", t, 1.3), p: PoseX = { ...b, lean: -2, head: -4 };
  return elb({ ...p, hN: handTo(p, toL(handoff(t), x, SC.woman)) }, [-24, 52], [26, 76]);
};
/** sitting up, the log held low in front, ready to lob */
const HOLD = (b: PoseX): PoseX => elb({ ...b, lean: 9, head: 2, hN: armAt(-22, 40) }, [-12, 70], [26, 76]);
/** the underarm lob: arm forward-up, body follows a little, head watches it go */
const REL = (b: PoseX): PoseX => elb({ ...b, lean: 12, head: -6, hN: armAt(82, 14) }, [62, 18], [26, 76]);
/** her head on his shoulder: lean back onto him */
const W_LEAN = (b: PoseX, k = 1): PoseX => ({ ...b, hip: [b.hip[0] - 6 * k, b.hip[1]], lean: lerp(b.lean, -22, k), head: lerp(b.head, -22, k) });
/** storm: hunched, arms pulled in round herself, shivering */
const W_HUG = (b: PoseX, t: number, shiver: number): PoseX => elb({
  ...b, hip: [b.hip[0], b.hip[1] + 2], lean: 24 + trem(t, 2.5 * shiver, 3), head: 30 + trem(t, 3 * shiver, 4), hN: [26, 30], hF: [32, 22],
}, [36, 44], [40, 40]);

/** "I'M SCARED.": shoulders up, both hands clutching his hand on her shoulder */
const W_CLUTCH = (b: PoseX, t: number): PoseX => elb({
  ...b, hip: [b.hip[0], b.hip[1] + 4], lean: 16 + trem(t, 2, 3), head: 36 + trem(t, 2.5, 4), hN: [6, 16], hF: [14, 10],
}, [34, 40], [38, 36]);
/** "JUST ONE TODAY.": the single log held up beside her head */
const W_SHOW = (b: PoseX, t: number): PoseX => elb({ ...b, lean: 2, head: -6 + Math.sin(t * 0.2) * 2, hN: armAt(28, 128) }, [30, 50], [26, 76]);
/** where he kneels in the storm embrace (left of her, back to the wind) */
const KNEEL_X = (t: number) => womanX(t) - 117;
/** the embrace, hers: turned to face him (flip), leaning in, head buried in his chest, near arm round his back */
const ROCK = (t: number) => Math.sin((t - EMBRACE[0]) * 0.13) * bump(t, EMBRACE[0] + 18, EMBRACE[0] + 26, EMBRACE[1] - 14, EMBRACE[1] - 6);
const W_EMBRACE = (t: number): PoseX => {
  // leaning in so her head lands on his collar, under his chin (visible between his chin and his arms)
  const x = womanX(t), b = SIT("woman", t, 1.3), p: PoseX = { ...b, hip: [b.hip[0] + 4, b.hip[1]], lean: 40 + 3 * ROCK(t), head: 22 };
  const back: V = [KNEEL_X(t) - 16, GROUND_Y - 138], side: V = [KNEEL_X(t) + 12, GROUND_Y - 104];
  return elb({ ...p, hN: handTo(p, toL(back, x, SC.woman, true)), hF: handTo(p, toL(side, x, SC.woman, true)) }, [40, 24], [36, 40]);
};

/** standing poses for him */
const STAND_UP = (t: number, lean = 14, head = 14): PoseX => {
  const b = breath(t, 2, 0.2);
  return { hip: [0, -H + 4 + b], lean: lean + b, head, hN: armAt(14, 40), hF: armAt(8, 46), fN: [16, 0], fF: [-20, 0], elbow: 1 };
};
/** standing, bent at the knees and hips, near hand down on a pile log at world g */
const REACH = (x: number, g: V, s: number): PoseX => {
  const p: PoseX = { hip: [-6, -H + 46], lean: 56, head: 26, hN: [0, 0], hF: armAt(24, 60), fN: [34, 0], fF: [-40, 0], elbow: 1 };
  return elb({ ...p, hN: handTo(p, toL(g, x, s)) }, [40, 40], [20, 60]);
};
/** hurried walk into the wind */
const G_HURRY: Gait = { L: 84, duty: 0.52, lift: 22, bob: 4, lean: 20, head: 14, arm: 30, bend: 60 };
/** heavy carry: short steps, leaning back against the load */
const G_CARRY: Gait = { L: 66, duty: 0.6, lift: 14, bob: 3, lean: -6, head: 8, arm: 0, bend: 0, drop: 10 };
const G_BACK: Gait = { ...G_RUN, lean: 18, head: 6 };
const armful = (p: PoseX): PoseX => elb({ ...p, hN: [42, 52], hF: [50, 44] }, [-4, 62], [0, 60]);

type FigOut = { st: St; fist: number };

// ---------------------------------------------------------------- HER
const womanSeat = (tt: number): St => {
  let p = SIT("woman", tt, 1.3);
  p = hitch(p, tt);
  const w = bump(tt, 40, 52, 86, 96);
  if (w > 0) p = mixX(p, WARM(p, tt, 1.3), w);
  // she leans on him: before the storm, a little after it, fully at the end
  const lean = Math.max(bump(tt, 348, 362, 370, 377), 0.55 * bump(tt, 466, 484, 490, 500) + 0.15 * bump(tt, 490, 500, 600, 601), sm(553, 568, tt));
  if (lean > 0) p = W_LEAN(p, lean);
  // WE'RE WARM: eyes-closed stillness, one small nuzzle into his shoulder
  const nz = bump(tt, 560, 566, 584, 592);
  if (nz > 0) p = { ...p, head: p.head - 5 * Math.max(0, Math.sin((tt - 562) * 0.24)) * nz };
  const st = bump(tt, 371, 378, 458, 476);
  if (st > 0) p = mixX(p, W_HUG(p, tt, 1 - sm(424, 452, tt)), st);
  const cl = bump(tt, 376, 382, 388, 396); // I'M SCARED: clutching his hand while he still sits by her
  if (cl > 0) p = mixX(p, W_CLUTCH(p, tt), cl);
  // spring: shoulders drop (a slow exhale)
  const ex = bump(tt, 466, 478, 484, 500);
  if (ex > 0) p = { ...p, hip: [p.hip[0], p.hip[1] + 3 * ex], head: p.head + 6 * ex };
  return { x: womanX(tt), pose: p, flip: false };
};
const W_PH: Ph[] = (() => {
  const ph: Ph[] = [[-100, womanSeat]];
  // the storm embrace: she turns to him as he kneels, leans in; turns back as he sits beside her
  ph.push([EMBRACE[0] + 12, (tt) => ({ x: womanX(tt), pose: W_EMBRACE(tt), flip: true }), 10], [EMBRACE[1] - 12, womanSeat, 10]);
  // "JUST ONE TODAY.": when the first log leaves late enough, she first holds it up for him to see
  if (SHOW) ph.push([-60, (tt) => ({ x: womanX(tt), pose: W_SHOW(SIT("woman", tt, 1.3), tt), flip: false }), 6]);
  for (const L of BOTTOM_LOGS) {
    const r = L.r;
    if (L.who === "man" && L.s !== STORM_LOG) {
      // his turn: she reaches the pile, sits up and passes the log back to him
      ph.push(
        [r - 26, (tt) => ({ x: womanX(tt), pose: W_PICK(tt, womanX(tt)), flip: false }), 8],
        [r - 17, (tt) => ({ x: womanX(tt), pose: W_PASS(tt, womanX(tt)), flip: false }), 6],
        [r - 9, womanSeat, 10],
      );
    }
    if (L.who !== "woman") continue;
    if (!(SHOW && L === FIRST)) ph.push([r - 17, (tt) => ({ x: womanX(tt), pose: W_PICK(tt, womanX(tt)), flip: false }), 8]);
    ph.push(
      [r - 8, (tt) => ({ x: womanX(tt), pose: HOLD(SIT("woman", tt, 1.3)), flip: false }), 5],
      [r - 3, (tt) => ({ x: womanX(tt), pose: REL(SIT("woman", tt, 1.3)), flip: false }), 3],
      [r + 1, womanSeat, 12],
    );
  }
  return ph.sort((a, b) => a[0] - b[0]);
})();
const womanSt = (t: number): FigOut => {
  let fist = 0.35;
  for (const L of BOTTOM_LOGS) {
    if (L.who === "woman") { if (t >= L.r - (SHOW && L === FIRST ? 999 : 10) && t < L.r) fist = 0.9; else if (t >= L.r - 14 && t < L.r - 10) fist = 0.1; }
    else if (L.s !== STORM_LOG && t >= L.r - 18 && t < L.r - 11) fist = 0.9;
  }
  if (fist < 0.5 && bump(t, 40, 52, 86, 96) > 0.5) fist = 0;
  return { st: play(t, W_PH, SC.woman), fist };
};

// ---------------------------------------------------------------- HIM
/** storm timeline (his) */
export const STORM_T = { flinch: 372, rise: 388, walk: 392, reach: 402, pull: 405, carry: 410, dump: 419, release: 421, back: 424, kneel: EMBRACE[0] + 17, hug: EMBRACE[0] + 23, sit: EMBRACE[1] - 12 };
const X_PULL = PILE.x - 96, X_FEED = FIRE.x - 175;
/** walking behind her / the pile = a step further back (smaller, higher) */
const depthAt = (x: number) => 0.7 * sm(SEAT.man + 50, SEAT.man + 110, x) * (1 - sm(PILE.x - 115, PILE.x - 85, x));

const manSt = (t: number, her: Fig): FigOut => {
  const s = SC.man, herSh = figJoints(her).shoulder;
  /** near arm round her (hand on her far shoulder) */
  const around = (p: PoseX, x: number, k: number): PoseX => {
    k *= clamp(1 - (herSh[0] - x - 95) / 35); // let go while she leans away (to the pile)
    if (k <= 0) return p;
    const q = toL([herSh[0] + 8, herSh[1] + 14], x, s);
    return mixX(p, elb({ ...p, hN: handTo(p, q) }, [34, 44], [26, 76]), k);
  };
  /** kneeling in front of her, back to the wind, both arms round her back, a slow rock */
  const kneelHug = (tt: number, x: number, k: number): PoseX => {
    const p: PoseX = { hip: [0, -98], lean: 4 + 4 * ROCK(tt) + breath(tt, 5, 0.12), head: 36, hN: [0, 0], hF: [0, 0], fN: [-58, -4], fF: [-76, -4], kN: [36, -6], kF: [24, -6], elbow: 1 };
    const hh = figJoints(her).hip, back: V = [herSh[0] + 12, herSh[1] + 12], low: V = [(herSh[0] + hh[0]) / 2 + 8, (herSh[1] + hh[1]) / 2 - 12];
    const hug = elb({ ...p, hN: handTo(p, toL(back, x, s)), hF: handTo(p, toL(low, x, s)) }, [44, 26], [40, 36]);
    return k >= 1 ? hug : mixX(elb({ ...p, hN: armAt(30, 60), hF: armAt(20, 70) }, [20, 60], [16, 64]), hug, k);
  };
  const seat = (tt: number): St => {
    const x = manSeatX(tt);
    let p = hitch(SIT("man", tt, 0.4), tt);
    const w = bump(tt, 42, 54, 86, 96);
    if (w > 0) p = mixX(p, WARM(p, tt, 0.4), w);
    // PAYDAY 110: a glance at the new bundle, a slow nod, back to the fire
    const gl = bump(tt, 108, 114, 128, 136);
    if (gl > 0) p = { ...p, head: p.head - 14 * gl + 12 * Math.max(0, Math.sin(((tt - 116) / 12) * Math.PI * 2)) * bump(tt, 115, 117, 127, 129) };
    // when she leans on him his head tips toward hers
    const tip = Math.max(bump(tt, 350, 362, 370, 377), sm(555, 572, tt), 0.5 * bump(tt, 527, 539, 600, 601));
    if (tip > 0) p = { ...p, head: p.head + 12 * tip, lean: p.lean + 3 * tip };
    // storm: hunch, then the arm round her
    const fl = bump(tt, 371, 377, 386, 392);
    if (fl > 0) p = { ...p, lean: p.lean + 14 * fl + trem(tt, 1.5, 7) * fl, head: p.head + 18 * fl, hip: [p.hip[0], p.hip[1] + 2 * fl] };
    // KEEP THE REST (112-150): a calm palm-down pat toward the pile
    const kr = bump(tt, 113, 122, 142, 150);
    if (kr > 0) p = mixX(p, elb({ ...p, lean: p.lean + 4, head: 2, hN: [AR * 0.84, 22 + 6 * Math.max(0, Math.sin((tt - 120) * 0.3))] }, [50, 40], [26, 76]), kr);
    if (tt < STORM_T.sit) p = around(p, x, bump(tt, 375, 384, 386, 392));
    else {
      // after the storm: holding her; "WE'RE RICH." = an open hand raised toward the pile and the fire, then back round her
      p = around(p, x, 1 - bump(tt, 497, 505, 525, 537));
      const g = bump(tt, 497, 507, 527, 537);
      if (g > 0) p = mixX(p, elb({ ...p, lean: p.lean + 2, head: p.head - 10, hN: [AR * 0.5, -104] }, [40, -10], [26, 76]), g);
      const ex = bump(tt, 466, 478, 484, 500);
      if (ex > 0) p = { ...p, hip: [p.hip[0], p.hip[1] + 3 * ex], head: p.head + 6 * ex };
    }
    return { x, pose: p, flip: false };
  };
  const ph: Ph[] = [[-100, seat]];
  let fist = 0.35;
  // his daily logs: he takes it from her hand, then lobs it in from his seat
  for (const L of BOTTOM_LOGS) {
    if (L.who !== "man" || L.s === STORM_LOG) continue;
    const r = L.r;
    ph.push(
      [r - 15, (tt) => { const x = manSeatX(tt), p: PoseX = { ...SIT("man", tt, 0.4), lean: 14, head: 6 }; return { x, pose: elb({ ...p, hN: handTo(p, toL(handoff(tt), x, s)) }, [40, 50], [26, 76]), flip: false }; }, 5],
      [r - 9, (tt) => ({ x: manSeatX(tt), pose: HOLD(SIT("man", tt, 0.4)), flip: false }), 5],
      [r - 3, (tt) => ({ x: manSeatX(tt), pose: REL(SIT("man", tt, 0.4)), flip: false }), 3],
      [r + 1, seat, 12],
    );
    if (t >= r - 11 && t < r) fist = 0.9;
    else if (t >= r - 15 && t < r - 11) fist = 0.1;
  }
  // the storm: stand, to the pile, armful, to the fire, dump, back in front of her, kneel, both arms round her, sit back beside her
  const T = STORM_T;
  ph.push(
    [T.rise, () => ({ x: MAN_C + 22, pose: STAND_UP(T.rise, 22, 18), flip: false }), 5],
    [T.walk, mover(T.walk, T.reach, MAN_C + 22, X_PULL, G_HURRY, false, s, (k) => k), 3],
    [T.reach, () => ({ x: X_PULL, pose: REACH(X_PULL, GRIP.man, s), flip: false, strain: 0.3 }), 3],
    [T.pull, (tt) => ({ x: X_PULL, pose: armful({ hip: [-14, -H + 22 + trem(tt, 1.2, 9)], lean: -10, head: 10, hN: [0, 0], hF: [0, 0], fN: [36, 0], fF: [-48, 0], elbow: 1 }), flip: false, strain: 0.8 }), 4],
    [T.carry, mover(T.carry, T.dump, X_PULL, X_FEED, G_CARRY, false, s, (k) => k, 0.25, (_tt, p) => armful(p)), 3],
    [T.dump, () => ({ x: X_FEED, pose: elb({ hip: [4, -H + 26], lean: 34, head: 26, hN: [AR * 0.86, 60], hF: [AR * 0.82, 66], fN: [34, 0], fF: [-40, 0], elbow: 1 }, [50, 40], [46, 44]), flip: false, strain: 0.5 }), 3],
    [T.back - 1, () => ({ x: X_FEED, pose: STAND_UP(T.back, 14, 6), flip: true }), 2],
    [T.back + 1, mover(T.back + 1, T.kneel, X_FEED, KNEEL_X(T.kneel) - 10, G_BACK, true, s), 3],
    [T.kneel, (tt) => ({ x: KNEEL_X(tt), pose: kneelHug(tt, KNEEL_X(tt), 0.4), flip: false }), 6],
    [T.hug, (tt) => ({ x: KNEEL_X(tt), pose: kneelHug(tt, KNEEL_X(tt), 1), flip: false }), 6],
    [T.sit, seat, 12],
  );
  if (t >= T.pull - 1 && t < T.release) fist = 0.8;
  ph.sort((a, b) => a[0] - b[0]);
  const st = play(t, ph, s);
  // back from the fire he passes IN FRONT of her (a step nearer the camera) and kneels there
  const front = t >= T.back && t < T.sit + 10 ? -0.3 * (1 - sm(T.sit, T.sit + 10, t)) : 0;
  return { st: { ...st, depth: front || depthAt(st.x) }, fist };
};

// ---------------------------------------------------------------- figures
/** snow: he takes the storm on his back (kept until spring); she is sheltered (none while he is out for her and holding her) */
const snowOf = (id: Who, t: number, x: number) => {
  const raw = snowAt(t) * snowKeep("slow", t, x);
  if (id === "man") return t >= STORM_T.rise ? clamp(Math.max(raw, snowAt(t) * 1.3 * sm(STORM_T.rise, STORM_T.reach + 10, t)) * (1 - sm(EMBRACE[1] - 6, EMBRACE[1] + 20, t))) : raw;
  return t < EMBRACE[1] ? raw * (1 - sm(392, 404, t)) : raw;
};
const mk = (id: Who, o: FigOut, vx: number, z: number, t: number): Fig => {
  const f = { ...finalize(id, o.st, vx, z), fist: o.fist };
  // litAt at the shoulder, exposed up: the bench sits ~450 px from the fire, raw litAt (~0.15) renders them cold grey even on
  // calm nights; this keeps them cream by the small fire, cold in the storm dip (fire 0.2), warm when it roars
  const sh = figJoints(f).shoulder;
  return { ...f, light: clamp(0.12 + 1.6 * litAt("slow", t, sh[0], sh[1])), lightX: FIRE.x, snow: snowOf(id, t, f.x), ponytail: id === "woman" };
};
const womanFig = (t: number): Fig => { const o = womanSt(t); return mk("woman", o, o.st.x - womanSt(t - 1).st.x, 2, t); };
/** he is drawn in front of her from his run back until he has sat down beside her */
const manZ = (t: number) => (t >= STORM_T.back && t < STORM_T.sit + 8 ? 3 : 1);
const manFig = (t: number, her: Fig): Fig => { const o = manSt(t, her); return mk("man", o, o.st.x - manSt(t - 1, her).st.x, manZ(t), t); };

// memoised per frame (scene, HeldBottom, fire.tsx and the HUD all ask)
const cache = new Map<number, Fig[]>();
export const actorsBottom = (t: number): Fig[] => {
  let r = cache.get(t);
  if (!r) { const w = womanFig(t); r = [manFig(t, w), w]; if (cache.size > 64) cache.clear(); cache.set(t, r); }
  return r;
};
const figOf = (who: Who, t: number): Fig => actorsBottom(t)[who === "man" ? 0 : 1];

/** lane-local point just above the head (for bubbles) */
export const headBottom = (who: Who, t: number): V | null => { const J = figJoints(figOf(who, t)); return [J.head[0], J.top[1] - 14]; };
const handsOf = (who: Who, t: number): { near: V; far: V } => { const J = figJoints(figOf(who, t)); return { near: J.handN, far: J.handF }; };
/** hands of one figure. fire.tsx asks handsBottom('woman', s-9).near for EVERY daily log: at those release frames this answers with
 *  whoever really lobs it (his turns: 60/140/230/310; 440 = the armful dump, from the middle of his arms). */
export const handsBottom = (who: Who, t: number): { near: V; far: V } => {
  const L = BOTTOM_LOGS.find((q) => Math.abs(q.r - t) < 1.5);
  if (L && L.s === STORM_LOG) { const J = figJoints(figOf("man", STORM_T.release)); const c: V = [(J.handN[0] + J.handF[0]) / 2, (J.handN[1] + J.handF[1]) / 2]; return { near: c, far: c }; }
  return handsOf(L ? L.who : who, t);
};
/** (older fire.tsx hook) the hand a daily log leaves from */
export const handBottom = (who: Who, t: number): V | null => handsBottom(who, t).near;

// ---------------------------------------------------------------- held wood (the log in hand; the armful in the storm)
const f1 = (x: number) => x.toFixed(1);
const LogSideB: React.FC<{ p: V; rot: number; len?: number; r?: number; o?: number }> = ({ p, rot, len = 54, r = 12, o = 1 }) => (
  <g transform={`translate(${f1(p[0])} ${f1(p[1])}) rotate(${f1(rot)})`} opacity={o}>
    <rect x={-len / 2} y={-r} width={len} height={2 * r} rx={r * 0.5} fill="url(#fx-bark)" stroke={INK} strokeWidth={2.2} />
    <path d={`M${f1(-len / 2 + 9)} ${f1(-r * 0.35)} L${f1(len / 2 - 12)} ${f1(-r * 0.45)} M${f1(-len / 2 + 15)} ${f1(r * 0.3)} L${f1(len / 2 - 18)} ${f1(r * 0.25)}`} stroke="#2d1f15" strokeWidth={1.6} opacity={0.8} />
    <ellipse cx={len / 2 - 1} cy={0} rx={r * 0.45} ry={r} fill="url(#fx-face)" stroke={INK} strokeWidth={2} />
  </g>
);
const LogEndB: React.FC<{ p: V; r?: number }> = ({ p, r = 13 }) => (
  <g>
    <circle cx={p[0]} cy={p[1]} r={r} fill="url(#fx-bark)" stroke={INK} strokeWidth={1.8} />
    <circle cx={p[0]} cy={p[1]} r={r * 0.78} fill="url(#fx-face)" />
    <circle cx={p[0]} cy={p[1]} r={r * 0.4} fill="none" stroke="#8a6440" strokeWidth={1.2} opacity={0.7} />
  </g>
);
const ARMFUL: V[] = [[-20, 6], [4, 8], [-8, -14], [16, -12], [4, -32]];

export const HeldBottom: React.FC<{ t: number }> = ({ t }) => {
  const out: React.ReactNode[] = [];
  const w = womanFig(t), m = manFig(t, w);
  // one log in hand: from the grip until the release (fire.tsx flies it from s-9)
  for (const L of BOTTOM_LOGS) {
    if (L.s === STORM_LOG) continue;
    const hers = L.who === "woman" ? t >= (SHOW && L === FIRST ? -999 : L.r - 9) && t < L.r : t >= L.r - 18 && t < L.r - 11;
    const his = L.who === "man" && t >= L.r - 11 && t < L.r;
    if (!hers && !his) continue;
    const f = his ? m : w, J = figJoints(f), d = f.flip ? -1 : 1;
    const fa = (Math.atan2(J.handN[1] - J.elbowN[1], J.handN[0] - J.elbowN[0]) * 180) / Math.PI;
    out.push(<LogSideB key={`l${L.s}`} p={[J.handN[0] + 6 * d, J.handN[1] + 4]} rot={fa + 90} />);
  }
  // the armful: lifted off the pile, carried at the chest, dumped into the fire
  const T = STORM_T;
  if (t >= T.pull - 1 && t < T.release + 12) {
    const hc = (f: Fig): V => { const J = figJoints(f); return [(J.handN[0] + J.handF[0]) / 2 + 4 * (f.flip ? -1 : 1), (J.handN[1] + J.handF[1]) / 2 + 4]; };
    const sc = m.s / FIG_S;
    if (t < T.release) {
      const c = hc(m), k = clamp((t - (T.pull - 1)) / 4);
      ARMFUL.forEach((q, i) => out.push(<LogEndB key={`a${i}`} p={[c[0] + q[0] * sc, c[1] + q[1] * sc + (1 - k) * 18]} r={13 * sc} />));
    } else {
      const a = t - T.release, u = clamp(a / 7), c0 = hc(manFig(T.release, womanFig(T.release)));
      ARMFUL.forEach((q, i) => {
        const tx = FIRE.x - 40 + i * 14, ty = FIRE.y - 22 - (i % 2) * 10;
        const x = lerp(c0[0] + q[0], tx, u), y = lerp(c0[1] + q[1], ty, u * u) - 20 * Math.sin(Math.PI * u);
        out.push(<LogSideB key={`d${i}`} p={[x, y]} rot={-30 + i * 25 + u * 80} len={50} r={11} o={u >= 1 ? clamp(1 - (a - 7) / 5) : 1} />);
      });
    }
  }
  return <g>{out}</g>;
};
