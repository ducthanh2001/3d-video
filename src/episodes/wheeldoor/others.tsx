// THE DOOR WAS NEVER LOCKED. "Others" layer: THE BOSS (balcony, deck chair, megaphone, drink, lever), WORKERS 1 + 2 (wheels w1/w2)
// and the OLD YOU (wheel `old`). Pure functions of the frame t. World px (y down), kit <Hero s={S}> figures, never a `face`.
// Runner feet are driven from rim DISTANCE (the integral of wheelSpeed) so they never slide on the rim.
import React from "react";
import { Hero, HeroLook, Joints, POSES, Pose, BONE, HIP_H, RUN_STRIDE, STRIDE, mixPose, run, walk, solvePose } from "../../kit/hero";
import { act } from "../../kit/acting";
import { V, clamp, lerp, ease } from "../../kit/core";
import { springF } from "../../kit/motion";
import {
  AXLE_Y, BOSS_BALCONY, COIN, EDGE_X, FILM, GAP_END_X, LEVER, OLD_GREY, PLATFORM_Y, R, RIM_T, S, WARM, WHEELS, WheelId,
  pathY, towerPower, wheelAngle, wheelSpeed,
} from "./tl";

export type OtherId = "boss" | "oldYou" | "worker1" | "worker2";
export type Root = { x: number; y: number; flip: boolean };

const H = HIP_H, AR = BONE.uArm + BONE.fArm, RI = R - RIM_T;
const FLOOR = AXLE_Y + RI; // inner rim bottom = runner's ground inside a wheel
const sm = (a: number, b: number, t: number) => ease.inOut((t - a) / (b - a));
/** the one glance at YOU's door bang (540-545): head snaps up 545-549, holds, drops back ~553-560 (delay d, slowness k) */
const GLANCE = (t: number, d = 0, k = 1) => sm(545 + d, 545 + d + 4 * k, t) * (1 - sm(552 + d + 2 * k, 552 + d + 8 * k, t));
const bump = (a: number, b: number, c: number, d: number, t: number) => sm(a, b, t) * (1 - sm(c, d, t));
const RUN_PT = (RUN_STRIDE * 0.84) / 0.36; // root distance per run turn (feet planted)
const WALK_PT = (e: number) => 2 * STRIDE * e;
const dist = (id: WheelId, t: number) => wheelAngle(id, t) * RI; // rim distance run so far

/** the hatch other agents draw on the OTHER wheels (w1, w2, old): the exit sits on the rim this many rad below the horizontal, right side */
export const OTHER_HATCH_ANGLE = 0.9;
const HATCH_IN = (wx: number): V => [wx + RI * Math.cos(OTHER_HATCH_ANGLE), AXLE_Y + RI * Math.sin(OTHER_HATCH_ANGLE)];

// ------------------------------------------------------------------ looks
const LOOK_BOSS: HeroLook = { body: "#d4d4cf", far: "#93938f", ink: "#0b0b0d", glow: 0.12, glowColor: "#ffffff" };
const LOOK_WORKER: HeroLook = { body: "#9d9d9d", far: "#6f6f6f", ink: "#0b0b0d", glow: 0 };
const LOOK_OLD: HeroLook = { body: OLD_GREY, far: "#5e5e5b", ink: "#0b0b0d", glow: 0 };
const dim = (L: HeroLook, k: number): HeroLook => {
  const d = (c: string) => { const n = parseInt(c.slice(1), 16); const f = (s: number) => Math.round(((n >> s) & 255) * k).toString(16).padStart(2, "0"); return `#${f(16)}${f(8)}${f(0)}`; };
  return { ...L, body: d(L.body!), far: d(L.far!), glow: (L.glow ?? 0) * k };
};

/** world point of a pose-local point for a hero at root */
const toWorld = (r: Root, p: V): V => [r.x + (r.flip ? -1 : 1) * S * p[0], r.y + S * p[1]];
const toLocal = (r: Root, w: V): V => [((w[0] - r.x) / S) * (r.flip ? -1 : 1), (w[1] - r.y) / S];
/** set the near (or far) hand of a pose so the wrist reaches world point w (IK clamps the reach) */
const handTo = (pose: Pose, r: Root, w: V, which: "hN" | "hF" = "hN"): Pose => {
  const sh = solvePose(pose).sh, l = toLocal(r, w);
  return { ...pose, [which]: [l[0] - sh[0], l[1] - sh[1]] };
};

// ================================================================== WORKERS + OLD YOU: a per-frame simulation (cached)
type Mode = "wheel" | "rim" | "drop" | "run" | "hop" | "path" | "wait" | "walk" | "reach" | "helped" | "stand";
type St = { x: number; y: number; d: number; mode: Mode; m0: number; v: number };
const SIM: Partial<Record<OtherId, St[]>> = {};

// timing (frames). Workers step out first (606/609), the old man last (624) and slowly.
// v2.3: NOBODY follows YOU. The exit / walk / hop / help machinery is kept but parked past the film end (never fires).
const NEVER = 1e9;
const W_EXIT = { worker1: NEVER, worker2: NEVER } as const;
const RIM_F = 12, DROP_F = 12, HOP_F = 16;
const OLD_EXIT = NEVER, OLD_RIM_F = 14, OLD_DROP_F = 14, OLD_WALK_V = 12, OLD_EDGE = EDGE_X - 12;
const W_RUN_V = 28, W_PATH_V = 11;

/** the hand YOU offers the old man at the gap (the YOU agent should match: youHelpHand). Reach: OLD_HELP[0]-6 .. OLD_HELP[0]; pulled across OLD_HELP. */
export const HELP_HAND_REST: V = [EDGE_X + 140, PLATFORM_Y - 225];
const helpHandDefault = (t: number, h0: number): V => {
  const u = ease.inOut((t - h0) / HOP_F);
  return [HELP_HAND_REST[0] + 120 * u, HELP_HAND_REST[1] - 30 * Math.sin(u * Math.PI) - 10 * u];
};

const simWorker = (id: "worker1" | "worker2"): St[] => {
  const w = WHEELS[id === "worker1" ? "w1" : "w2"], wid: WheelId = id === "worker1" ? "w1" : "w2", out: St[] = [];
  const tE = W_EXIT[id], hin = HATCH_IN(w.x), land: V = [w.x + R + 30, PLATFORM_Y];
  let s: St = { x: w.x, y: FLOOR, d: 0, mode: "wheel", m0: 0, v: 0 };
  const old = id === "worker2" ? sim("oldYou") : null;
  for (let f = 0; f <= FILM + 1; f++) {
    if (s.mode === "wheel") {
      s = { ...s, d: dist(wid, f) };
      if (f >= tE) s = { ...s, mode: "rim", m0: f };
    } else if (s.mode === "rim") {
      const u = clamp((f - s.m0) / RIM_F), a = lerp(Math.PI / 2, OTHER_HATCH_ANGLE, ease.inOut(u));
      const nx = w.x + RI * Math.cos(a), ny = AXLE_Y + RI * Math.sin(a);
      s = { ...s, d: s.d + Math.hypot(nx - s.x, ny - s.y), x: nx, y: ny };
      if (u >= 1) s = { ...s, mode: "drop", m0: f };
    } else if (s.mode === "drop") {
      const u = clamp((f - s.m0) / DROP_F);
      s = { ...s, x: lerp(hin[0], land[0], u), y: lerp(hin[1], land[1], u) - Math.sin(u * Math.PI) * 60 };
      if (u >= 1) s = { ...s, mode: "run", m0: f, v: 4 };
    } else if (s.mode === "run") {
      const o = old ? old[f] : null, oldClear = !o || o.mode === "stand", oldOnDeck = !!o && ["drop", "walk", "reach", "helped"].includes(o.mode);
      let cap = EDGE_X - 18;
      if (o && oldOnDeck && o.x > s.x - 40) cap = Math.min(cap, o.x - 160, o.mode === "reach" || o.mode === "helped" ? EDGE_X - 150 : cap);
      const vd = Math.min(W_RUN_V, Math.max(0, (cap - s.x) * 0.25));
      const v = s.v + clamp(vd - s.v, -2.6, 3.5);
      s = { ...s, v, x: Math.min(cap, s.x + v), d: s.d + v };
      if (s.x >= EDGE_X - 19 && oldClear) s = { ...s, mode: "hop", m0: f + 1, x: EDGE_X - 18 };
    } else if (s.mode === "hop") {
      if (f >= s.m0) {
        const u = clamp((f - s.m0) / HOP_F), x0 = EDGE_X - 18, x1 = GAP_END_X + 30;
        s = { ...s, x: lerp(x0, x1, u), y: lerp(PLATFORM_Y, pathY(x1), u) - Math.sin(u * Math.PI) * 110, d: s.d + (x1 - x0) / HOP_F };
        if (u >= 1) s = { ...s, mode: "path", m0: f, v: 16 };
      }
    } else if (s.mode === "path") {
      const v = s.v + clamp(W_PATH_V - s.v, -0.6, 0.6);
      s = { ...s, v, x: s.x + v, y: pathY(s.x + v), d: s.d + v };
    }
    out.push(s);
  }
  return out;
};

const simOld = (): St[] => {
  const w = WHEELS.old, out: St[] = [], hin = HATCH_IN(w.x), land: V = [w.x + R + 20, PLATFORM_Y];
  let s: St = { x: w.x, y: FLOOR, d: 0, mode: "wheel", m0: 0, v: 0 };
  for (let f = 0; f <= FILM + 1; f++) {
    if (s.mode === "wheel") {
      s = { ...s, d: dist("old", f) };
      if (f >= OLD_EXIT) s = { ...s, mode: "rim", m0: f };
    } else if (s.mode === "rim") {
      const u = clamp((f - s.m0) / OLD_RIM_F), a = lerp(Math.PI / 2, OTHER_HATCH_ANGLE, ease.inOut(u));
      const nx = w.x + RI * Math.cos(a), ny = AXLE_Y + RI * Math.sin(a);
      s = { ...s, d: s.d + Math.hypot(nx - s.x, ny - s.y), x: nx, y: ny };
      if (u >= 1) s = { ...s, mode: "drop", m0: f };
    } else if (s.mode === "drop") {
      const u = clamp((f - s.m0) / OLD_DROP_F), k = ease.inOut(clamp((u - 0.3) / 0.6));
      s = { ...s, x: lerp(hin[0], land[0], k), y: lerp(hin[1], land[1], k) - Math.sin(k * Math.PI) * 18 };
      if (u >= 1) s = { ...s, mode: "walk", m0: f, v: 2 };
    } else if (s.mode === "walk") {
      const left = OLD_EDGE - s.x, vd = Math.min(OLD_WALK_V, Math.max(0.8, left * 0.3));
      const v = s.v + clamp(vd - s.v, -2, 1.5);
      s = { ...s, v, x: Math.min(OLD_EDGE, s.x + v), d: s.d + v };
      if (left < 1.5) s = { ...s, mode: "reach", m0: f, v: 0 };
    } else if (s.mode === "reach") {
      if (f - s.m0 >= 8) s = { ...s, mode: "helped", m0: f };
    } else if (s.mode === "helped") {
      const u = clamp((f - s.m0) / HOP_F), x1 = GAP_END_X + 40;
      s = { ...s, x: lerp(OLD_EDGE, x1, ease.inOut(u)), y: lerp(PLATFORM_Y, pathY(x1), ease.inOut(u)) - Math.sin(u * Math.PI) * 70 };
      if (u >= 1) s = { ...s, mode: "stand", m0: f };
    }
    out.push(s);
  }
  return out;
};

function sim(id: "oldYou" | "worker1" | "worker2"): St[] {
  if (!SIM[id]) SIM[id] = id === "oldYou" ? simOld() : simWorker(id);
  return SIM[id]!;
}
const at = (id: "oldYou" | "worker1" | "worker2", t: number) => {
  const a = sim(id), f = clamp(t, 0, FILM), i = Math.floor(f), k = f - i, A = a[i], B = a[i + 1] ?? A;
  const same = A.mode === B.mode;
  return { ...A, x: lerp(A.x, B.x, k), y: lerp(A.y, B.y, k), d: lerp(A.d, B.d, same ? k : 0), mt: f - A.m0 };
};
/** frame the old man is pulled across the gap (+ HOP_F): the YOU agent's offered hand must be at HELP_HAND_REST from OLD_HELP[0]-8 */
const oldHelpStart = () => { const a = sim("oldYou"); const i = a.findIndex((s) => s.mode === "helped"); return i < 0 ? FILM : i; };
export const OLD_HELP = (): [number, number] => { const h = oldHelpStart(); return [h, h + HOP_F]; };
/** the hand the old man grabs (world): rests at HELP_HAND_REST, then YOU pulls it right/up while he crosses */
export const oldHelpHand = (t: number): V => { const h = oldHelpStart(); return t < h ? HELP_HAND_REST : helpHandDefault(t, h); };

// ------------------------------------------------------------------ worker poses
const slumpRun = (d: number): Pose => { const p = run(d / RUN_PT); return { ...p, lean: p.lean + 7, head: p.head + 16 }; };
const workerPose = (id: "worker1" | "worker2", t: number): Pose => {
  const s = at(id, t), wid: WheelId = id === "worker1" ? "w1" : "w2", seed = id === "worker1" ? 0 : 7;
  if (s.mode === "wheel") {
    const sp = wheelSpeed(wid, t), k = clamp(sp / 12);
    let p = mixPose(POSES.idle(t + seed), slumpRun(s.d + seed * 30), ease.inOut(k));
    // v2.3: ONE glance toward the BANG of YOU's door (545-560), then straight back to running, head down (they had the same chance)
    const g = GLANCE(t, seed * 0.4), after = sm(556, 566, t);
    p = { ...p, lean: lerp(p.lean, 3, g), head: lerp(p.head, -12, g) + 6 * after };
    return p;
  }
  if (s.mode === "rim") return { ...run(s.d / RUN_PT), lean: 10, head: -6 };
  if (s.mode === "drop") { const u = clamp(s.mt / DROP_F); return u < 0.25 ? mixPose(POSES.jumpLoad(), POSES.jumpAir(), u / 0.25) : u < 0.8 ? POSES.jumpAir() : mixPose(POSES.jumpAir(), POSES.jumpLoad(), (u - 0.8) / 0.2); }
  if (s.mode === "run") {
    const k = clamp(s.v / 10), still = 1 - clamp(s.v / 1.5);
    if (still > 0.99) return { ...POSES.idle(t + seed), head: -10, lean: 4 };
    return mixPose({ ...walk(s.d / WALK_PT(1)), head: -8 }, { ...run(s.d / RUN_PT), lean: 13, head: -12 }, ease.inOut(k));
  }
  if (s.mode === "hop") {
    if (t < sim(id)[Math.floor(t)].m0) return { ...POSES.idle(t), head: -10 };
    const u = clamp(s.mt / HOP_F);
    return u < 0.15 ? mixPose(run(s.d / RUN_PT), POSES.jumpLoad(), u / 0.15) : u < 0.5 ? mixPose(POSES.jumpLoad(), { ...POSES.jumpAir(), fN: [70, -40], fF: [-60, -20] }, (u - 0.15) / 0.35) : u < 0.85 ? mixPose({ ...POSES.jumpAir(), fN: [70, -40], fF: [-60, -20] }, POSES.jumpAir(), (u - 0.5) / 0.35) : mixPose(POSES.jumpAir(), POSES.jumpLoad(), (u - 0.85) / 0.15);
  }
  // path: walking uphill, upright and lighter (chin up)
  const k = clamp((s.v - 10) / 6);
  return mixPose({ ...walk(s.d / WALK_PT(1)), lean: 8, head: -12 }, { ...run(s.d / RUN_PT), lean: 12, head: -12 }, k);
};

// ------------------------------------------------------------------ old-you poses
const OLD_STAND: Pose = { hip: [0, -H + 16], lean: 34, head: 22, hN: [14, AR - 10], hF: [-2, AR - 10], fN: [14, 0], fF: [-14, 0] };
const oldShuffle = (d: number): Pose => {
  const p = walk(d / WALK_PT(0.55), 0.55);
  return { ...p, hip: [p.hip[0], p.hip[1] + 16], lean: 34 + Math.sin((d / WALK_PT(0.55)) * 4 * Math.PI) * 1.5, head: 24, hN: [p.hN[0] * 0.6 + 8, p.hN[1] + 4], hF: [p.hF[0] * 0.6 - 2, p.hF[1] + 4] };
};
const oldWalk = (d: number, e = 0.75): Pose => { const p = walk(d / WALK_PT(e), e); return { ...p, hip: [p.hip[0], p.hip[1] + 12], lean: 28, head: 10 }; };

const oldPose = (t: number): Pose => {
  const s = at("oldYou", t);
  if (s.mode === "wheel") {
    const sp = wheelSpeed("old", t);
    let p = mixPose(OLD_STAND, oldShuffle(s.d), clamp(sp / 4));
    // 368-434 the mirror line: lifts head + torso toward YOU (right), a small resigned shrug, one hand lifts, then sinks back
    const turn = sm(364, 376, t) * (1 - sm(428, 442, t));
    p = { ...p, lean: lerp(p.lean, 22, turn), head: lerp(p.head, -12, turn) };
    const shrug = bump(380, 387, 393, 402, t); // shoulders up = both forearms come up a little, palms out
    p = { ...p, hip: [p.hip[0], p.hip[1] - 5 * shrug], hN: [lerp(p.hN[0], 44, shrug), lerp(p.hN[1], 66, shrug)], hF: [lerp(p.hF[0], 30, shrug), lerp(p.hF[1], 72, shrug)], head: p.head + 8 * shrug };
    const lift = sm(404, 414, t) * (1 - sm(422, 434, t)); // one open hand lifts toward YOU, then drops with follow-through
    const sag = springF(t, 422, 0.5, 2.4);
    p = { ...p, hN: [lerp(p.hN[0], 78, lift), lerp(p.hN[1], 14, lift) + (t > 422 ? (1 - sag) * -6 : 0)] };
    const resign = bump(424, 432, 436, 446, t); // chin drops at the end of the line
    p = { ...p, head: p.head + 14 * resign };
    // 610-628 the wheel stops, he looks up at YOU outside
    // v2.3: he glances at the bang too (a beat late, slower), then sinks back into the shuffle and never leaves
    const g = GLANCE(t, 2, 1.4), after = sm(560, 574, t);
    p = { ...p, lean: lerp(p.lean, 24, g), head: lerp(p.head, -10, g) + 6 * after };
    return p;
  }
  if (s.mode === "rim") return { ...oldWalk(s.d, 0.6), head: 0 };
  if (s.mode === "drop") {
    // careful step down: lowers (hand out for balance), steps, knees absorb
    const u = clamp(s.mt / OLD_DROP_F);
    const low: Pose = { ...OLD_STAND, hip: [0, -H + 46], lean: 34, head: 14, hN: [70, 70], fN: [40, 0], fF: [-20, 0] };
    const step: Pose = { ...OLD_STAND, hip: [10, -H + 30], lean: 24, head: 8, hN: [80, 40], fN: [90, 20], fF: [-40, -10] };
    return u < 0.3 ? mixPose(OLD_STAND, low, ease.inOut(u / 0.3)) : u < 0.75 ? mixPose(low, step, ease.inOut((u - 0.3) / 0.45)) : mixPose(step, { ...OLD_STAND, hip: [0, -H + 30] }, ease.inOut((u - 0.75) / 0.25));
  }
  if (s.mode === "walk") return { ...mixPose(OLD_STAND, oldWalk(s.d), clamp(s.v / 3)), head: lerp(10, -4, sm(0, 20, s.mt)) };
  const r = otherRoot("oldYou", t);
  if (s.mode === "reach") {
    const u = ease.inOut(s.mt / 6);
    const base: Pose = { ...OLD_STAND, lean: lerp(26, 40, u), head: lerp(10, -12, u), fN: [lerp(14, 34, u), 0], fF: [-24, 0] };
    return mixPose(base, handTo(base, r, oldHelpHand(t)), u);
  }
  if (s.mode === "helped") {
    const u = clamp(s.mt / HOP_F);
    const air: Pose = { ...OLD_STAND, hip: [0, -H + 8], lean: 24, head: -6, fN: [60, -30], fF: [-40, -14] };
    const base = u < 0.2 ? mixPose({ ...OLD_STAND, lean: 40, head: -12 }, air, u / 0.2) : u < 0.8 ? air : mixPose(air, { ...OLD_STAND, hip: [0, -H + 34] }, (u - 0.8) / 0.2);
    return handTo(base, r, oldHelpHand(t));
  }
  // stand on the path: knees recover, the back straightens a little, chin up toward the dawn (hope); lets go of YOU's hand
  const g = springF(s.mt, 2, 0.75, 1.1);
  const hope: Pose = { hip: [0, -H + 6], lean: 9, head: -18, hN: [26, AR - 18], hF: [-4, AR - 12], fN: [16, 0], fF: [-16, 0] };
  const p = mixPose({ ...OLD_STAND, hip: [0, -H + 34] }, hope, clamp(g));
  const hold = 1 - sm(4, 14, s.mt);
  return hold > 0 ? mixPose(p, handTo(p, r, oldHelpHand(t)), hold) : { ...p, hip: [p.hip[0], p.hip[1] + Math.sin(t * 0.09) * 1.2] };
};

// ================================================================== THE BOSS
const BX = BOSS_BALCONY.x, BY = BOSS_BALCONY.y;
export const BOSS_SIT_X = BX - 50, BOSS_RAIL_X = BX + 40, BOSS_LEVER_X = BX - 135;
/** the balcony lever (drawn here): pivot + handle; angle from vertical, + = toward +x */
export const LEVER_PIVOT: V = [BX - 250, BY - 80];
const LEVER_LEN = 150;
const leverAngle = (t: number) => {
  const p = LEVER.pull;
  if (t < p) return 25;
  const a = clamp((t - p) / 4) * 6; // strain: barely moves
  const b = ease.in(clamp((t - p - 4) / 7)) * 72; // gives way, slams down
  const bounce = t > p + 11 ? -6 * Math.exp(-(t - p - 11) / 3) * Math.cos((t - p - 11) * 1.4) : 0;
  return 25 - a - b - bounce;
};
const leverKnob = (t: number): V => { const a = (leverAngle(t) * Math.PI) / 180; return [LEVER_PIVOT[0] + Math.sin(a) * LEVER_LEN, LEVER_PIVOT[1] - Math.cos(a) * LEVER_LEN]; };

const LOUNGE: Pose = { hip: [-6, -86], lean: -32, head: 10, hN: [70, 74], hF: [58, 16], fN: [150, -2], fF: [176, -8] };
const MEGA: Pose = { ...LOUNGE, lean: -16, head: 2, hN: [AR - 34, -26], hF: [56, 30] };
const SHOUT: Pose = { ...LOUNGE, lean: -6, head: 8, hN: [AR - 20, -6], hF: [50, 40] };
const SIP: Pose = { ...LOUNGE, lean: -26, head: -12, hF: [34, -34] };
const JOLT: Pose = { ...LOUNGE, lean: -44, head: -14, hN: [40, -40], hF: [70, -50], fN: [120, -30], fF: [160, -40] };
const RISE: Pose = { hip: [10, -H + 40], lean: 30, head: 10, hN: [60, 40], hF: [70, -10], fN: [30, 0], fF: [-20, 0] };
const STANDB: Pose = { hip: [0, -H], lean: 6, head: 6, hN: [30, 80], hF: [40, 20], fN: [18, 0], fF: [-18, 0] };
const POINT_DOWN: Pose = { hip: [-6, -H + 4], lean: 30, head: 36, hN: [84, 104], hF: [26, 60], fN: [26, 0], fF: [-30, 0] };
const HANDS_HIP: Pose = { hip: [0, -H], lean: 4, head: 20, hN: [22, 112], hF: [18, 108], elbow: 1, fN: [20, 0], fF: [-20, 0] };
const POCKET: Pose = { ...HANDS_HIP, hN: [14, 128], head: 14 };
const WIND: Pose = { ...HANDS_HIP, lean: 0, head: 20, hN: [34, 34], hF: [18, 108] };
const FLICK: Pose = { ...HANDS_HIP, lean: 14, head: 26, hN: [AR - 8, 36], hF: [18, 108] };
const TURN: Pose = { ...STANDB, lean: 2, head: 0, hN: [10, 104], hF: [8, 100] };
const LEAN_LEVER: Pose = { hip: [-6, -H + 26], lean: 46, head: 18, hN: [60, 0], hF: [30, 70], fN: [36, 0], fF: [-48, 0] };
const GRIP: Pose = { hip: [-4, -H + 6], lean: 22, head: 26, hN: [AR - 40, 70], hF: [AR - 50, 76], fN: [22, 0], fF: [-24, 0] };
const FLINCH: Pose = { ...STANDB, hip: [0, -H + 10], lean: -16, head: -10, hN: [40, -10], hF: [50, 0] };
const STARE: Pose = { ...GRIP, lean: 28, head: 32 };
const SHRUG: Pose = { ...STANDB, hip: [0, -H - 4], lean: 2, head: 14, hN: [46, 48], hF: [40, 44], elbow: 1 };
const SITDOWN: Pose = { hip: [-8, -120], lean: 28, head: 8, hN: [56, 56], hF: [50, 16], fN: [60, 0], fF: [40, 0] };

const bossActKeys = [
  { at: 0, pose: LOUNGE },
  { at: 6, pose: { ...LOUNGE, lean: -36, hN: [60, 80] } as Pose, move: 4 }, // anticipation: sinks before he lifts
  { at: 10, pose: MEGA, move: 7 },
  { at: 20, pose: SHOUT, move: 4 }, // "FASTER." punch
  { at: 30, pose: MEGA, move: 8 },
  { at: 58, pose: LOUNGE, move: 9 },
  { at: 118, pose: SIP, move: 9 },
  { at: 142, pose: LOUNGE, move: 9 },
  { at: 302, pose: JOLT, move: 3 }, // v2.2: the flicker starts at 302 (YOU opens the door by hand first)
  { at: 307, pose: RISE, move: 5 },
  { at: 312, pose: STANDB, move: 4 },
  { at: 318, pose: POINT_DOWN, move: 6 },
  { at: 368, pose: HANDS_HIP, move: 10 },
  { at: 426, pose: POCKET, move: 6 },
  { at: 434, pose: WIND, move: 5 },
  { at: 440, pose: FLICK, move: 3 },
  { at: 452, pose: HANDS_HIP, move: 10 },
  { at: 481, pose: TURN, move: 3 },
  { at: 485, pose: STANDB, move: 4 },
  { at: 493, pose: LEAN_LEVER, move: 4 },
  { at: 516, pose: { ...STANDB, lean: 0, head: 12, hF: [40, 30] } as Pose, move: 10 },
  { at: 528, pose: TURN, move: 3 },
  { at: 533, pose: HANDS_HIP, move: 6 },
  { at: 541, pose: FLINCH, move: 3 }, // the BANG of YOU's door: flinch...
  { at: 548, pose: STARE, move: 6 }, // ...and stare down at him over the rail
  { at: 562, pose: GRIP, move: 12 }, // watches him go, leaning on the rail
  { at: 600, pose: { ...GRIP, head: 14, lean: 16 } as Pose, move: 16 },
  { at: 634, pose: SHRUG, move: 6 }, // "whatever": the other wheels still turn
  { at: 642, pose: { ...STANDB, head: 4 } as Pose, move: 5 },
  { at: 646, pose: TURN, move: 3 },
  { at: 650, pose: STANDB, move: 4 },
  { at: 662, pose: TURN, move: 3 },
  { at: 666, pose: SITDOWN, move: 6 },
  { at: 674, pose: LOUNGE, move: 8 },
  { at: 712, pose: SIP, move: 9 },
  { at: 738, pose: LOUNGE, move: 9 },
];

const bossRoot = (t: number): Root => {
  let x = BOSS_SIT_X, flip = false;
  if (t >= 312) x = lerp(BOSS_SIT_X, BOSS_RAIL_X, sm(312, 324, t));
  if (t >= 482) { x = lerp(BOSS_RAIL_X, BOSS_LEVER_X, sm(483, 494, t)); flip = t >= 482.5 && t < 530.5; }
  if (t >= 530) x = lerp(BOSS_LEVER_X, BOSS_RAIL_X, sm(531, 541, t));
  if (t >= 646) { x = lerp(BOSS_RAIL_X, BOSS_SIT_X, sm(648, 662, t)); flip = t >= 646.5 && t < 664.5; } // turns away, back to his chair
  if (t >= 495 && t < 512) x -= 36 * sm(497, 507, t); // steps into the pull
  if (t >= 512 && t < 530) x -= 36 * (1 - sm(516, 528, t));
  return { x, y: BY, flip };
};
const stepsFeet = (p: Pose, t: number, a: number, b: number, n = 2): Pose => {
  if (t < a || t > b) return p;
  const w = walk(((t - a) / (b - a)) * n * 0.5, 0.7);
  return { ...p, fN: w.fN, fF: w.fF };
};
const bossPose = (t: number): Pose => {
  let p = act(t, bossActKeys);
  p = stepsFeet(p, t, 312, 324); p = stepsFeet(p, t, 483, 494, 3); p = stepsFeet(p, t, 517, 528, 1); p = stepsFeet(p, t, 531, 541); p = stepsFeet(p, t, 648, 662);
  if (t >= 318 && t < 368) { // jabs on the words GET / BACK / TO / WORK
    const j = [320, 332, 342, 352].reduce((s, c) => s + Math.exp(-Math.pow((t - c) / 2.4, 2)), 0);
    p = { ...p, hN: [p.hN[0] + 12 * j, p.hN[1] + 16 * j], lean: p.lean + 3 * j };
  }
  if ((t >= 0 && t < 302) || t >= 680) p = { ...p, hip: [p.hip[0], p.hip[1] + Math.sin(t * 0.08) * 1.2] }; // lounge breathing
  if (t >= 493 && t < 518) { const k = sm(493, 496, t) * (1 - sm(512, 518, t)); p = mixPose(p, handTo(p, bossRoot(t), leverKnob(t)), k); }
  return p;
};
/** glass tilt (deg) and fill 0..1 */
const glassState = (t: number) => {
  const tilt = t < 304 ? 0 : t < 314 ? 115 * ease.out((t - 304) / 10) : t < 334 ? lerp(115, 10, ease.inOut((t - 314) / 20)) : 10 * (1 - sm(668, 680, t));
  const fill = t < 305 ? 1 : t < 668 ? Math.max(0, 1 - (t - 305) / 7) : 0.7 * sm(670, 680, t); // tops up from the bottle as he sits back down
  return { tilt, fill };
};

// ================================================================== public API
export function otherRoot(id: OtherId, t: number): Root {
  if (id === "boss") return bossRoot(t);
  const s = at(id, t);
  return { x: s.x, y: s.y, flip: false };
}
export function otherPose(id: OtherId, t: number): Pose {
  if (id === "boss") return bossPose(t);
  if (id === "oldYou") return oldPose(t);
  return workerPose(id, t);
}
const jointsW = (id: OtherId, t: number): { r: Root; j: Joints } => ({ r: otherRoot(id, t), j: solvePose(otherPose(id, t)) });
/** head centre in world px (for speech bubbles) */
export function otherHead(id: OtherId, t: number): V { const { r, j } = jointsW(id, t); return toWorld(r, j.head); }
/** the boss's near wrist (megaphone / coin toss point / lever grip), world px */
export function bossHand(t: number): V { const { r, j } = jointsW("boss", t); return toWorld(r, j.wN); }
/** the coin: tossed from the boss's hand at COIN.toss, high arc, lands at (EDGE_X-30, PLATFORM_Y) at COIN.land, kicked at COIN.kick into the gap */
const COIN_REST: V = [EDGE_X - 30, PLATFORM_Y - 3];
export function coinPath(t: number): { pos: V; rot: number; visible: boolean } {
  if (t < COIN.toss) return { pos: bossHand(t), rot: 0, visible: t >= 436 };
  if (t < COIN.land) {
    const s = bossHand(COIN.toss), u = (t - COIN.toss) / (COIN.land - COIN.toss);
    return { pos: [lerp(s[0], COIN_REST[0], u), lerp(s[1], COIN_REST[1], u) - 1300 * u * (1 - u)], rot: u * 1440, visible: true };
  }
  if (t < COIN.kick) {
    const b = t - COIN.land, h = b < 6 ? 34 * Math.sin((b / 6) * Math.PI) : b < 10 ? 8 * Math.sin(((b - 6) / 4) * Math.PI) : 0;
    return { pos: [COIN_REST[0] + Math.min(b, 10) * 1.2, COIN_REST[1] - h], rot: 1440 + Math.min(b, 10) * 30, visible: true };
  }
  const k = t - COIN.kick, x0 = COIN_REST[0] + 12;
  const pos: V = [x0 + 5.5 * k, COIN_REST[1] - 15 * k + 0.7 * k * k];
  return { pos, rot: 1740 + k * 40, visible: pos[1] < 2400 };
}

// ------------------------------------------------------------------ drawing
const Coin: React.FC<{ t: number }> = ({ t }) => {
  const c = coinPath(t); if (!c.visible) return null;
  const sx = Math.max(0.12, Math.abs(Math.cos((c.rot * Math.PI) / 180)));
  const flat = t >= COIN.land + 10 && t < COIN.kick;
  return (
    <g transform={`translate(${c.pos[0]} ${c.pos[1]})`}>
      {t >= COIN.land && t < COIN.kick && <ellipse cx={0} cy={3} rx={22} ry={4} fill="#000" opacity={0.4} />}
      <g transform={flat ? "scale(1 0.32)" : `scale(${sx} 1)`}>
        <circle r={17} fill="#d8b45a" stroke="#0b0b0d" strokeWidth={3} />
        <circle r={11} fill="none" stroke="#9c7a2c" strokeWidth={2} />
      </g>
    </g>
  );
};

const Glass: React.FC<{ j: Joints; t: number }> = ({ j, t }) => {
  const g = glassState(t);
  return (
    <g transform={`translate(${j.wF[0]} ${j.wF[1]}) rotate(${g.tilt})`}>
      <path d="M-11 -30 L11 -30 L8 2 L-8 2 Z" fill="#20242c" stroke="#d9d9d4" strokeWidth={2.5} />
      {g.fill > 0 && <path d={`M${-10 + 2 * (1 - g.fill)} ${-28 + 26 * (1 - g.fill)} L${10 - 2 * (1 - g.fill)} ${-28 + 26 * (1 - g.fill)} L7 1 L-7 1 Z`} fill={WARM} opacity={0.85} />}
    </g>
  );
};
const Megaphone: React.FC<{ j: Joints }> = ({ j }) => {
  const a = Math.atan2(j.wN[1] - j.eN[1], j.wN[0] - j.eN[0]) * 180 / Math.PI;
  return (
    <g transform={`translate(${j.wN[0]} ${j.wN[1]}) rotate(${a})`}>
      <path d="M-6 -9 L10 -10 L64 -30 L64 30 L10 10 L-6 9 Z" fill="#e8e8e4" stroke="#0b0b0d" strokeWidth={3} strokeLinejoin="round" />
      <path d="M58 -27 L58 27" stroke="#9a9a96" strokeWidth={3} />
    </g>
  );
};
const Tie: React.FC<{ j: Joints }> = ({ j }) => {
  const dx = j.hip[0] - j.neck[0], dy = j.hip[1] - j.neck[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const P = (a: number, b: number) => `${(j.neck[0] + ux * a + nx * b + nx * 8).toFixed(1)} ${(j.neck[1] + uy * a + ny * b + ny * 8).toFixed(1)}`;
  return <path d={`M${P(6, -5)} L${P(6, 5)} L${P(14, 3)} L${P(58, 8)} L${P(68, 0)} L${P(58, -8)} L${P(14, -3)} Z`} fill="#2c2f36" stroke="#0b0b0d" strokeWidth={2} />;
};
const Hair: React.FC<{ j: Joints }> = ({ j }) => {
  const dx = j.head[0] - j.neck[0], dy = j.head[1] - j.neck[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, fx = -uy, fy = ux;
  const r = BONE.head;
  const tuft = (a: number, len: number, curl: number) => {
    const bx = j.head[0] + (ux * Math.cos(a) + fx * Math.sin(a)) * r * 0.96, by = j.head[1] + (uy * Math.cos(a) + fy * Math.sin(a)) * r * 0.96;
    const ex = bx + (ux * Math.cos(a) + fx * Math.sin(a)) * len - fx * curl, ey = by + (uy * Math.cos(a) + fy * Math.sin(a)) * len - fy * curl;
    return `M${bx.toFixed(1)} ${by.toFixed(1)} Q${(bx + ex) / 2 + ux * 4} ${(by + ey) / 2 + uy * 4} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  };
  return <path d={[tuft(-0.5, 12, 5), tuft(-1.0, 14, 6), tuft(-1.5, 12, 4), tuft(-2.05, 10, 3)].join(" ")} stroke="#ecece8" strokeWidth={3} strokeLinecap="round" fill="none" />;
};

/** deck chair, megaphone at rest, the lever, spilled drops: the boss's balcony props (world) */
const BossSet: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const cx = BOSS_SIT_X, cy = BY, kn = leverKnob(t);
  const st = (c: string) => dim({ body: c, far: c }, k).body!;
  const drops = [] as React.ReactNode[];
  if (t >= 305 && t < 344) {
    for (let i = 0; i < 9; i++) {
      const e = 305 + i * 0.9; if (t < e) continue;
      const r = otherRoot("boss", e), j = solvePose(otherPose("boss", e)), g0 = toWorld(r, j.wF);
      const tt = t - e, x = g0[0] + (4 + i * 0.8) * tt, y = g0[1] - 26 + (-6 + i * 0.4) * tt + 0.9 * tt * tt;
      drops.push(<circle key={i} cx={x} cy={y} r={4 - i * 0.2} fill={WARM} opacity={0.85} />);
    }
  }
  return (
    <g>
      {/* deck chair (side view): slanted back + seat + legs */}
      <path d={`M${cx - 70} ${cy} L${cx + 40} ${cy - 70} M${cx + 60} ${cy} L${cx - 40} ${cy - 70} M${cx - 50} ${cy - 76} L${cx + 70} ${cy - 76} M${cx - 50} ${cy - 76} L${cx - 110} ${cy - 220}`} stroke={st("#bdbdb8")} strokeWidth={8} strokeLinecap="round" fill="none" />
      <path d={`M${cx - 48} ${cy - 84} L${cx + 66} ${cy - 84} M${cx - 52} ${cy - 86} L${cx - 104} ${cy - 214}`} stroke={st("#6d6d6a")} strokeWidth={14} strokeLinecap="round" fill="none" opacity={0.9} />
      {/* his bottle by the chair (he tops up his glass at 670-680) */}
      <g transform={`translate(${cx + 150} ${cy})`}><path d="M-11 0 L-11 -44 Q-11 -54 -4 -58 L-4 -72 L4 -72 L4 -58 Q11 -54 11 -44 L11 0 Z" fill={st("#2a2e36")} stroke={st("#cfcfca")} strokeWidth={2.5} /><rect x={-9} y={-34} width={18} height={14} fill={WARM} opacity={0.6} /></g>
      {/* megaphone resting by the chair when not in his hand */}
      {(t < 8 || t > 62) && <g transform={`translate(${cx + 90} ${cy - 16}) rotate(-8)`}><path d="M-6 -9 L10 -10 L60 -26 L60 26 L10 10 L-6 9 Z" fill={st("#d8d8d4")} stroke="#0b0b0d" strokeWidth={3} /></g>}
      {/* the lever: base box + handle + red knob */}
      <rect x={LEVER_PIVOT[0] - 34} y={BY - 92} width={68} height={92} rx={6} fill={st("#3b3e46")} stroke="#0b0b0d" strokeWidth={3} />
      <rect x={LEVER_PIVOT[0] - 22} y={BY - 98} width={44} height={10} rx={3} fill={st("#8a8d95")} />
      <line x1={LEVER_PIVOT[0]} y1={LEVER_PIVOT[1]} x2={kn[0]} y2={kn[1]} stroke="#0b0b0d" strokeWidth={14} strokeLinecap="round" />
      <line x1={LEVER_PIVOT[0]} y1={LEVER_PIVOT[1]} x2={kn[0]} y2={kn[1]} stroke={st("#c9c9c4")} strokeWidth={8} strokeLinecap="round" />
      <circle cx={kn[0]} cy={kn[1]} r={15} fill={dim({ body: "#e0453a", far: "#e0453a" }, 0.5 + 0.5 * k).body} stroke="#0b0b0d" strokeWidth={3} />
      <circle cx={LEVER_PIVOT[0]} cy={LEVER_PIVOT[1]} r={7} fill="#1a1c22" />
      {drops}
      {t >= 310 && t < 420 && <ellipse cx={BOSS_SIT_X + 120} cy={cy - 2} rx={30 * Math.min(1, (t - 310) / 10)} ry={4} fill={WARM} opacity={0.5 * (1 - sm(380, 420, t))} />}
    </g>
  );
};

export const Others: React.FC<{ t: number; only?: OtherId[]; drawCoin?: boolean; drawBossSet?: boolean }> = ({ t, only, drawCoin = true, drawBossSet = true }) => {
  const show = (id: OtherId) => !only || only.includes(id);
  const k = 0.45 + 0.55 * clamp(towerPower(t) / 0.8); // the boss dims with his tower's light
  const fig = (id: OtherId, look: HeroLook, extra?: (j: Joints) => React.ReactNode, behind?: (j: Joints) => React.ReactNode) => {
    const r = otherRoot(id, t);
    return <Hero key={id} x={r.x} y={r.y} flip={r.flip} s={S} pose={otherPose(id, t)} look={look} hold={extra} behind={behind} shadow={0.3} />;
  };
  return (
    <g>
      {show("boss") && drawBossSet && <BossSet t={t} k={k} />}
      {show("boss") && fig("boss", dim(LOOK_BOSS, k), (j) => (<>
        {t >= 8 && t <= 62 && <Megaphone j={j} />}
        <Glass j={j} t={t} />
      </>), (j) => <Tie j={j} />)}
      {show("worker2") && fig("worker2", LOOK_WORKER)}
      {show("worker1") && fig("worker1", LOOK_WORKER)}
      {show("oldYou") && fig("oldYou", LOOK_OLD, (j) => <Hair j={j} />)}
      {drawCoin && <Coin t={t} />}
    </g>
  );
};

// ------------------------------------------------------------------ sound frames
export const OTHERS_EVENTS = {
  megaphoneUp: 10, faster: 20, megaphoneDown: 58, sip: 120,
  bossJolt: 302, drinkSpill: 305, splat: 314, bossSteps: [314, 319, 324], pointJabs: [320, 332, 342, 352],
  coinPocket: 428, coinToss: COIN.toss, coinLand: COIN.land, coinBounce: COIN.land + 6, coinKick: COIN.kick,
  bossTurn: 482, bossStepsToLever: [485, 489, 493], leverGrab: 494, leverStrain: LEVER.pull, leverClunk: LEVER.pull + 11,
  bossStepsBackToRail: [533, 537, 541], bossFlinch: 541, othersGlance: 545, othersBackToWork: 556,
  bossShrug: 634, bossTurnAway: 646, bossStepsToChair: [650, 655, 660], bossSitsDown: 672, glassTopUp: 672, bossSipLast: 714,
};

