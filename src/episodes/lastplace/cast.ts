// LAST PLACE — everyone who is not YOU: the five rivals, the two officials, the fans who pour onto the track at the drop.
// Pure functions of the frame, world units (track y = 0). Depth: + = farther lane (drawn BEFORE YOU, higher and smaller),
// - = nearer the camera (drawn AFTER YOU). World y of a figure's ground = -depth * DEPTH_DY.
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { BONE, HIP_H, STRIDE, walk } from "../../kit/hero";
import { EMOTE } from "../../kit/acting";
import { CARRY_Y, PoseX, mixX, solveX, sprintPose, youAt, youJ, youMainAt, youWorld } from "./you";
import { FINISH_X, S } from "./tl";

const H = HIP_H, AR = BONE.uArm + BONE.fArm;
export const DEPTH_DY = 44;                        // world units higher per lane of depth
export const depthScale = (d: number) => S * (1 - 0.045 * d);
export const depthY = (d: number) => -d * DEPTH_DY;

export type CastFig = {
  kind: "rival" | "official" | "fan"; id: number; n?: number;
  x: number; y: number; s: number; pose: PoseX; flip: boolean; rot?: number; depth: number; op: number;
  /** world position of the head centre (bubbles) */
  head: V;
};
const finish = (f: Omit<CastFig, "head">): CastFig => {
  const j = solveX(f.pose);
  return { ...f, head: youWorld({ x: f.x, y: f.y, rot: f.rot, flip: f.flip }, j.head, f.s) };
};

// ---------------------------------------------------------------- kinematics helpers
/** distance after time t for linear speed ramps [t0, t1, v0, v1] (speed before the first = its v0, after the last = its v1) */
const travel = (t: number, segs: [number, number, number, number][]) => {
  let d = 0; const t0 = segs[0][0];
  if (t < t0) return (t - t0) * segs[0][2];
  for (const [a, b, v0, v1] of segs) {
    if (t <= a) break;
    const e = Math.min(t, b), T = b - a, u = e - a;
    d += v0 * u + (0.5 * (v1 - v0) * u * u) / T;
  }
  const last = segs[segs.length - 1];
  if (t > last[1]) d += (t - last[1]) * last[3];
  return d;
};
const speedAt = (t: number, segs: [number, number, number, number][]) => {
  for (const [a, b, v0, v1] of segs) if (t >= a && t < b) return lerp(v0, v1, (t - a) / (b - a));
  return t < segs[0][0] ? segs[0][2] : segs[segs.length - 1][3];
};
const SPR_TURN = 400;                               // world units per sprint cycle (matches YOU: 25 u/f * 16 f)
const WALK_TURN = 2 * STRIDE * S;
/** a gait from the distance covered and the current speed: walk (<4) -> run (>14), feet planted */
const gait = (d: number, v: number, seed = 0): PoseX => {
  const sp = sprintPose(d / SPR_TURN + seed);
  if (v >= 14) return sp;
  const wk = walk(d / WALK_TURN + seed, clamp(v / 4, 0.3, 1.1));
  if (v <= 4) return wk;
  return mixX(wk, sp, ease.inOut((v - 4) / 10));
};
const breathe = (t: number, k = 1, ph = 0): PoseX => {
  const b = Math.sin(t * 0.3 + ph) * k;
  return { ...EMOTE.handsOnKnees(), hip: [-14, -H + 30 + b * 2], lean: 52 + b * 3 };
};
const standIdle = (t: number, ph = 0): PoseX => { const b = Math.sin(t * 0.09 + ph); return { hip: [0, -H + b * 1.5], lean: b, head: Math.sin(t * 0.05 + ph) * 3, hN: [10 + b * 2, AR - 7], hF: [-8 - b * 2, AR - 7], fN: [18, 0], fF: [-18, 0] }; };
const handsOnHips = (t: number): PoseX => { const b = Math.sin(t * 0.08); return { hip: [0, -H + b], lean: -4, head: -10, hN: [34, 62], hF: [22, 66], elbow: -1, fN: [28, 0], fF: [-28, 0] }; };
const cheer = (t: number, ph: number, k = 1): PoseX => {
  const jmp = Math.max(0, Math.sin(t * 0.42 + ph)) * k, w = Math.sin(t * 0.55 + ph * 2);
  return { hip: [0, -H - jmp * 30], lean: -6, head: -22, hN: [50 + w * 18, -AR + 16], hF: [-40 - w * 14, -AR + 20], fN: [20, -jmp * 30], fF: [-20, -jmp * 30] };
};

// ---------------------------------------------------------------- rivals
type RivalDef = { n: number; depth: number; x0: number; v: number; stopX: number; ph: number };
const RIVAL_DEF: RivalDef[] = [
  { n: 1, depth: 1, x0: -170, v: 29, stopX: 3280, ph: 0.31 },
  { n: 5, depth: 2, x0: -235, v: 27.5, stopX: 3560, ph: 0.62 },
  { n: 3, depth: 3, x0: -300, v: 26.4, stopX: 3640, ph: 0.12 },
  { n: 6, depth: 4, x0: -365, v: 25.4, stopX: 3720, ph: 0.85 },
  { n: 2, depth: 5, x0: -430, v: 24.4, stopX: 3800, ph: 0.47 },
];
/** frame each rival's body crosses FINISH_X */
export const RIVAL_FINISH = RIVAL_DEF.map((r) => ({ n: r.n, f: (FINISH_X - r.x0) / r.v }));
const rivalRun = (r: RivalDef, t: number) => {
  const tf = (FINISH_X - r.x0) / r.v, dStop = r.stopX - FINISH_X, td = (2 * dStop) / r.v; // linear decel to 0 over dStop
  const segs: [number, number, number, number][] = [[0, tf, r.v, r.v], [tf, tf + td, r.v, 0]];
  return { x: r.x0 + travel(t, segs), v: speedAt(t, segs), tStop: tf + td };
};
const WIN = RIVAL_DEF[0];
/** #1: finish, celebrate (150-230), turn back + point and laugh at YOU (230-290), stand smug at the line, alone and ignored after the drop */
const winnerAt = (t: number): Omit<CastFig, "head"> => {
  const r = rivalRun(WIN, Math.min(t, 140));
  const base = { kind: "rival" as const, id: 0, n: 1, y: depthY(WIN.depth), s: depthScale(WIN.depth), depth: WIN.depth, op: 1 };
  if (t < 140) return { ...base, x: r.x, pose: gait(r.x - WIN.x0, r.v, WIN.ph), flip: false };
  const x = r.x; // ~ stopX
  const ARMS_UP = (tt: number): PoseX => { const p = EMOTE.armsWide(); const b = Math.sin(tt * 0.5); return { ...p, hip: [0, -H - Math.max(0, b) * 22], fN: [34, -Math.max(0, b) * 22], fF: [-34, -Math.max(0, b) * 22], hN: [86 + b * 10, -104 - b * 12], hF: [-52 - b * 8, -112 - b * 10] }; };
  const LAUGH = (tt: number): PoseX => { const h = Math.abs(Math.sin(tt * 0.62)); return { hip: [0, -H + 10 + h * 6], lean: 26 + h * 14, head: 20 - h * 30, hN: [AR - 8, -6 - h * 10], hF: [30, 56 + h * 6], elbow: 1, fN: [30, 0], fF: [-30, 0] }; };
  const SMUG = (tt: number) => handsOnHips(tt);
  const ALONE = (tt: number): PoseX => ({ ...standIdle(tt, 1), head: 24, lean: 6, hN: [8, AR - 4], hF: [-4, AR - 4] });
  // he turns to face back up the track (toward YOU) at ~146 and stays facing that way
  const flip = t >= 146;
  let p: PoseX;
  if (t < 150) p = mixX(gait(r.x - WIN.x0, 0, WIN.ph), ARMS_UP(t), ease.inOut((t - 140) / 10));
  else if (t < 226) p = ARMS_UP(t);
  else if (t < 236) p = mixX(ARMS_UP(t), LAUGH(t), ease.inOut((t - 226) / 10));
  else if (t < 288) p = LAUGH(t);
  else if (t < 300) p = mixX(LAUGH(t), SMUG(t), ease.inOut((t - 288) / 12));
  else if (t < 615) p = SMUG(t);
  else if (t < 640) p = mixX(SMUG(t), ALONE(t), ease.inOut((t - 615) / 25));
  else p = ALONE(t);
  // walks back to just past the line 290-330 and stands there
  const xs = lerp(x, FINISH_X + 230, ease.inOut(clamp((t - 292) / 40)));
  if (t >= 292 && t < 332) p = mixX(p, walk((xs - x) / WALK_TURN, 0.6), 0.6 * Math.sin(Math.PI * (t - 292) / 40));
  return { ...base, x: xs, pose: p, flip };
};
/** the others: finish, hands on knees, then walk off to the right (gone by ~330) */
const otherAt = (r: RivalDef, i: number, t: number): Omit<CastFig, "head"> => {
  const base = { kind: "rival" as const, id: i, n: r.n, y: depthY(r.depth), s: depthScale(r.depth), depth: r.depth, op: 1 };
  const run = rivalRun(r, t);
  if (t < run.tStop) return { ...base, x: run.x, pose: gait(run.x - r.x0, run.v, r.ph), flip: false };
  const tOff = 220 + i * 18;
  if (t < tOff) {
    const u = t - run.tStop;
    return { ...base, x: run.x, pose: mixX(gait(run.x - r.x0, 0, r.ph), breathe(t, 1, i), ease.inOut(u / 10)), flip: false };
  }
  const d = travel(t, [[tOff, tOff + 15, 0, 5]]);
  return { ...base, x: run.x + d, pose: mixX(breathe(t, 1, i), walk(d / WALK_TURN + r.ph, 0.8), ease.inOut((t - tOff) / 8)), flip: false, op: 1 - clamp((t - 330) / 30) };
};
export const rivalsAt = (t: number): (CastFig & { n: number })[] => {
  const tt = t >= 810 ? t - 840 : t; // the loop tail: same sprint as frame 0
  if (tt < 0) return RIVAL_DEF.map((r, i) => finish({ kind: "rival", id: i, n: r.n, x: r.x0 + r.v * tt, y: depthY(r.depth), s: depthScale(r.depth), pose: gait(r.v * tt, r.v, r.ph), flip: false, depth: r.depth, op: 1 }) as CastFig & { n: number });
  const out: (CastFig & { n: number })[] = [finish(winnerAt(tt)) as CastFig & { n: number }];
  RIVAL_DEF.slice(1).forEach((r, i) => { const f = otherAt(r, i + 1, tt); if (f.op > 0.01) out.push(finish(f) as CastFig & { n: number }); });
  return out;
};
/** #1's head (bubble "HA HA. GIVE UP." 230-290) */
export const winnerHead = (t: number): V => rivalsAt(t)[0].head;

// ---------------------------------------------------------------- officials
export const OFF_DEPTH = [-0.55, 0.6];             // [near (grabs YOU's near arm), far (grabs the far arm)]
const OFF_START = 294;
const offPose = {
  stand: (t: number, ph: number): PoseX => standIdle(t, ph),
  stumble: (): PoseX => ({ hip: [-10, -H + 26], lean: -18, head: -20, hN: [60, -80], hF: [-70, -40], elbow: -1, fN: [60, -20], fF: [-40, 0] }),
  handsUp: (t: number): PoseX => ({ hip: [0, -H + Math.sin(t * 0.1) * 1.5], lean: -2, head: 6, hN: [40, -60], hF: [30, -54], elbow: -1, fN: [20, 0], fF: [-20, 0] }),
  clap: (t: number, ph: number): PoseX => {
    const c = Math.abs(Math.sin((t * Math.PI) / 7 + ph));         // hands meet every 7 frames
    return { hip: [0, -H + Math.sin(t * 0.09) * 1.5], lean: -2, head: -6, hN: [44 + 18 * c, 6 - 6 * c], hF: [44 - 2 * c, 14 - 4 * c], elbow: 1, fN: [18, 0], fF: [-18, 0] };
  },
};
/** frames the officials' hands meet (clap SFX), 610-800 */
export const CLAP_FRAMES = Array.from({ length: 28 }, (_, k) => 612 + k * 7);
/** an official leaning into YOU with both hands on his wrist: hands land exactly on `hand` (world) */
const pushFig = (t: number, i: number, x: number, y: number, s: number, hand: V, k = 1): PoseX => {
  const b = Math.sin(t * 0.21 + i);
  const p: PoseX = { hip: [0, -H + 22 + b * 3], lean: 28 + b * 4, head: 10, hN: [60, 30], hF: [50, 40], fN: [40, 0], fF: [-70, 0], elbow: 1 };
  const sh = youWorld({ x, y, flip: true }, solveX(p).sh, s);
  const l: V = [-(hand[0] - sh[0]) / s, (hand[1] - sh[1]) / s];
  return mixX({ ...p, hN: [60, 30], hF: [50, 40] }, { ...p, hN: l, hF: [l[0] + 8, l[1] + 6] }, k);
};
const HOLD_DX = [430, 530];                         // official root ahead of YOU's hips while holding him
const ASIDE_D = [1.05, 2.1];                       // depth they step aside to when he breaks through
export const officialsAt = (t: number): CastFig[] => {
  if (t < OFF_START - 4 || t >= 810) return [];
  return [0, 1].map((i) => {
    const depth = OFF_DEPTH[i], s = depthScale(depth), y = depthY(depth);
    const tc = Math.min(t, 394);
    const j = youJ(tc);
    const hand = i === 0 ? j.wN : j.wF;
    const holdX = j.hip[0] + HOLD_DX[i];
    const base = { kind: "official" as const, id: i, y, s, depth, op: 1 };
    if (t < 315) {
      // run in from the right (facing -x), decelerating into the grab
      const x0 = 2980 + i * 70, u = clamp((t - OFF_START) / (314 - OFF_START));
      const x = lerp(x0, holdX, 1 - Math.pow(1 - u, 1.7));
      const v = ((x0 - holdX) * 1.7 * Math.pow(1 - u, 0.7)) / (314 - OFF_START);
      return finish({ ...base, x, pose: mixX(gait(x0 - x, v, i * 0.4), pushFig(t, i, x, y, s, hand, ease.inOut(clamp((t - 310) / 5))), ease.inOut(clamp((t - 308) / 7))), flip: true });
    }
    if (t < 395) return finish({ ...base, x: holdX, pose: pushFig(t, i, holdX, y, s, hand), flip: true });
    // he rips free: they lose the grip, stagger back (+x) and step out of his way (near one toward the camera, far one away)
    const xb = hipYouAt(394) + HOLD_DX[i];
    const back = travel(t, [[395, 403, 12, 2], [403, 425, 2, 0]]);
    const d2 = lerp(depth, ASIDE_D[i], ease.inOut(clamp((t - 396) / 12))), s2 = depthScale(d2), y2 = depthY(d2);
    const xs = xb + back;
    const youHip = hipYouAt(Math.min(t, 640));
    if (t < 600) {
      const p = t < 401 ? mixX(pushFig(394, i, xb, y, s, hand), offPose.stumble(), ease.out((t - 395) / 4)) : t < 414 ? mixX(offPose.stumble(), offPose.handsUp(t), ease.inOut((t - 401) / 13)) : t < 440 ? offPose.handsUp(t) : mixX(offPose.handsUp(t), offPose.stand(t, i), ease.inOut((t - 440) / 20));
      // they face him: -x while he is still behind them, +x once he has crawled past
      return finish({ ...base, x: xs, y: y2, s: s2, depth: d2, pose: p, flip: youHip < xs - 40 });
    }
    // 600+: stand straight and clap, facing him
    const p = t < 612 ? mixX(offPose.stand(t, i), offPose.clap(t, i * 0.7), ease.inOut((t - 600) / 12)) : offPose.clap(t, i * 0.7);
    return finish({ ...base, x: xs, y: y2, s: s2, depth: d2, pose: p, flip: false });
  });
};
const hipYouAt = (t: number) => youJ(t).hip[0];
/** the near official's head (bubble "IT'S OVER, SON.") */
export const officialHead = (t: number): V | null => { const o = officialsAt(t); return o.length ? o[0].head : null; };

// ---------------------------------------------------------------- fans (pour onto the track at the drop)
export const FAN_N = 14;
type FanDef = { i: number; side: -1 | 1; depth: number; start: number; v: number; role: "lift" | "ring"; u?: number; dx: number; ph: number };
/** lifters: where along YOU they hold him (0 = hips, 1 = shoulders, negative = down the thigh) */
const LIFT_U = [-0.7, 0.15, 0.65, 1.1];
const LIFT_D = [0.5, 0.32, 0.55, 0.38];
const FANS: FanDef[] = Array.from({ length: FAN_N }, (_, i) => {
  const side: -1 | 1 = i % 2 === 0 ? -1 : 1, lift = i < LIFT_U.length;
  const depth = lift ? LIFT_D[i] : -0.9 + 2.3 * hash(i * 7 + 1);
  const dx = lift ? 0 : (side < 0 ? -1 : 1) * (330 + 380 * hash(i * 3 + 2)) + (side < 0 ? -120 : 60);
  return { i, side, depth, start: 606 + Math.floor(hash(i * 5) * 18), v: 19 + 7 * hash(i * 11), role: lift ? "lift" : "ring", u: lift ? LIFT_U[i] : undefined, dx, ph: hash(i * 13) * 6 };
});
const YOU_LIFT = (t: number) => { const j = youJ(t); return j; };
/** the point of YOU's body a lifter holds (world) */
const holdPoint = (t: number, u: number): V => {
  const j = YOU_LIFT(t);
  if (u >= 0) return [lerp(j.hip[0], j.sh[0], u), lerp(j.hip[1], j.sh[1], u)];
  const k = -u;
  return [lerp(j.hip[0], j.kF[0], k), lerp(j.hip[1], j.kF[1], k)];
};
export const fansAt = (t: number): CastFig[] => {
  if (t < 604 || t >= 810) return [];
  const you = youMainAt(t);
  const youCx = youJ(t, you).hip[0] + 110;
  const out: CastFig[] = [];
  for (const f of FANS) {
    const s = depthScale(f.depth), y = depthY(f.depth);
    // target x (where he ends up)
    const tx = f.role === "lift" ? holdPoint(Math.max(650, Math.min(t, 650)), f.u!)[0] + (f.depth > 0 ? 14 : -14) : youCx + f.dx;
    const x0 = tx + f.side * (900 + 300 * hash(f.i * 17));
    const dist = Math.abs(tx - x0), T = (dist / f.v) * 1.35;      // run in, decelerating the last third
    const u = clamp((t - f.start) / T);
    const x = lerp(x0, tx, 1 - Math.pow(1 - u, 1.8));
    const v = u < 1 ? (dist * 1.8 * Math.pow(1 - u, 0.8)) / T : 0;
    const facingRight = tx > x0 ? true : f.role === "lift" ? true : false;
    const flipRun = !facingRight;
    const run = gait(Math.abs(x - x0), v, f.ph);
    const arrived = clamp((t - (f.start + T * 0.85)) / 8);
    let p: PoseX;
    let flip = flipRun;
    if (f.role === "ring") {
      flip = x > youCx;
      p = arrived <= 0 ? run : mixX(run, cheer(t, f.ph, t > 700 ? 1.2 : 0.8), ease.inOut(arrived));
      if (arrived <= 0) flip = flipRun;
    } else {
      // lifters: face YOU's head side so their arms read; crouch 645-656, lift 656-676, carry, toss / catch with knee dips
      flip = f.depth > 0;
      const hp = holdPoint(t, f.u!);
      const shY = y - (H + BONE.torso - 10) * s;
      const xx = t < 650 ? x : hp[0] + (f.depth > 0 ? 14 : -14);
      // knee dip follows YOU's height (absorbing the catch / loading the throw)
      const dipY = t < 650 ? 0 : t < 676 ? (1 - ease.inOut(clamp((t - 650) / 26))) : clamp((you.y - CARRY_Y) / 140);
      const lower = 70 * clamp(dipY) + (t >= 645 && t < 660 ? 40 * Math.sin(Math.PI * clamp((t - 645) / 15)) : 0);
      const hipY = -H + 6 + lower;
      const lean = t < 676 ? 10 + 30 * clamp(dipY) : 4 + 10 * clamp(dipY);
      // hands (world) -> shoulder-relative local
      const target: V = [hp[0], hp[1] + 18];
      const sh: V = [xx + (flip ? -1 : 1) * Math.sin(lean * Math.PI / 180) * BONE.torso * s, y + (hipY - Math.cos(lean * Math.PI / 180) * BONE.torso) * s];
      void shY;
      const lh: V = [(flip ? -1 : 1) * (target[0] - sh[0]) / s, (target[1] - sh[1]) / s];
      const reachPose: PoseX = { hip: [0, hipY], lean, head: -30, hN: [lh[0] + 6, lh[1]], hF: [lh[0] - 8, lh[1] + 4], elbow: -1, fN: [26, 0], fF: [-30, 0] };
      const ready: PoseX = { ...cheer(t, f.ph, 0.4), hN: [40, -AR + 20], hF: [30, -AR + 24] };
      p = arrived <= 0 ? run : t < 645 ? mixX(run, ready, ease.inOut(arrived)) : mixX(ready, reachPose, ease.inOut(clamp((t - 645) / 8)));
      if (t >= 650) out.push(finish({ kind: "fan", id: f.i, x: xx, y, s, pose: p, flip, depth: f.depth, op: 1 }));
      else out.push(finish({ kind: "fan", id: f.i, x: xx, y, s, pose: p, flip: arrived > 0 ? flip : flipRun, depth: f.depth, op: 1 }));
      continue;
    }
    out.push(finish({ kind: "fan", id: f.i, x, y, s, pose: p, flip, depth: f.depth, op: 1 }));
  }
  return out;
};
/** two fans' heads for the bubbles "LEGEND!" / "NEVER QUIT!" (650-700) */
export const fanHeads = (t: number): V[] => { const f = fansAt(t).filter((q) => q.depth > 0).slice(0, 2); return f.map((q) => q.head); };
void youAt;
