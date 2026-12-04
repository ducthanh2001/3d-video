// Neon stick figures + YOU's pickaxe acting. A swing has 5 phases (tl.ts SWINGS, impacts on the beat grid):
//   wind-up (6 f, pickaxe over the shoulder, back arched, knees soft, lower hand at the end of the handle, upper hand slid up)
//   strike  (3 f, very fast, the upper hand slides down, the body folds through; the scene draws a smear on the handle)
//   impact  (the pick point ON the hit point; next 2 f the body jolts back from the recoil and the pickaxe bounces up a little)
//   pull    (4 f, twist + lever the handle, the head comes out, a chunk breaks off)
//   pain    (from DAY 30, when the gap allows: the upper hand lets go and shakes out the sting, fingers flexing)
// The pickaxe is solved FROM the hands: the lower hand is a point on the handle, the upper hand is fitted on the handle line
// within arm's reach, so both hands sit ON the handle on every frame (except where the script lets go: pain shake, the silence).
import React from "react";
import { D2R, V, clamp, ease, hash, lerp, lerpV, poly } from "../../kit/core";
import { BONE, HIP_H, Joints, Pose, solvePose } from "../../kit/hero";
import { B, CRACK_AT, DROP, HIT_DX, SHW, SWINGS, YOU_X, floorY, lakeTop, sm, tired } from "./tl";

const H = HIP_H, AR = BONE.uArm + BONE.fArm, REACH = AR - 3;
export const AX = { len: 172, pick: 64, chisel: 46 };

// ---------------------------------------------------------------- the neon figure
export type FigProps = {
  x: number; y: number; pose: Pose; s: number; flip?: boolean; sq?: number; rot?: number; op?: number; color: string; core?: string;
  glow?: number; grey?: number; tube?: number;
};
const rgbOf = (c: string) => (c.startsWith("rgb") ? (c.match(/[\d.]+/g) ?? ["0", "0", "0"]).slice(0, 3).map(Number) : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
export const mixHex = (a: string, b: string, k: number) => {
  const pa = rgbOf(a), pb = rgbOf(b);
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(k)))).join(",")})`;
};
const toe = (a: V): V => [a[0] + 22, a[1] + (a[1] > -3 ? 0 : 2)];
/** a glowing neon figure (wide halo, coloured tube, white-hot core, hollow dark head). grey 0..1 = flat grey, no glow */
export const Fig: React.FC<FigProps> = ({ x, y, pose, s, flip, sq = 1, rot = 0, op = 1, color, core = "#fff1e0", glow = 1, grey = 0, tube = 1 }) => {
  const j: Joints = solvePose(pose);
  const segs = [poly(j.hip, j.kF, j.aF, toe(j.aF)), poly(j.sh, j.eF, j.wF), poly(j.hip, j.sh, j.neck), poly(j.hip, j.kN, j.aN, toe(j.aN)), poly(j.sh, j.eN, j.wN)].join(" ");
  const R = BONE.head * 1.02, hx = j.head[0], hy = j.head[1];
  const col = grey > 0 ? mixHex(color, "#8b8b91", grey) : color;
  const cor = grey > 0 ? mixHex(core, "#a9a9ae", grey) : core;
  const gl = glow * (1 - grey);
  const layer = (w: number, c: string, extra: React.SVGProps<SVGGElement> = {}) => (
    <g {...extra}>
      <path d={segs} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={hx} cy={hy} r={R} fill="none" stroke={c} strokeWidth={w} />
    </g>
  );
  return (
    <g opacity={op} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${((flip ? -1 : 1) * sq * s).toFixed(4)} ${s.toFixed(4)}) rotate(${rot.toFixed(2)})`}>
      {gl > 0.02 && layer(36, col, { filter: "url(#dg-b16)", opacity: 0.5 * gl })}
      {gl > 0.02 && layer(17, col, { filter: "url(#dg-b6)", opacity: 0.85 * Math.min(1, gl) })}
      <circle cx={hx} cy={hy} r={R - 4} fill="#0d0d10" opacity={0.92} />
      {layer(9 * tube + 4, "#060607", { opacity: 0.6 })}
      {layer(9 * tube, col)}
      {layer(3.6 * tube, cor, { opacity: 1 - 0.6 * grey })}
    </g>
  );
};

// ---------------------------------------------------------------- swing keys (local: root = ground under the hip, faces +x)
type Body = { hip: V; lean: number; head: number; fN: V; fF: V };
/** Ls = lower hand (on the butt end) relative to the shoulder; ang = handle direction butt -> head (deg, y down); gap = upper hand
 *  distance up the handle. fN/fF = how much the near/far hand has let go, toward hN/hF (shoulder-relative). */
type K = { b: Body; Ls: V; ang: number; gap: number; fN: number; hN: V; fF: number; hF: V };
const bd = (hip: V, lean: number, head: number, fN: V = [44, 0], fF: V = [-54, 0]): Body => ({ hip, lean, head, fN, fF });
const shOf = (b: Body): V => [b.hip[0] + BONE.torso * Math.sin(b.lean * D2R), b.hip[1] - BONE.torso * Math.cos(b.lean * D2R)];
export const U = (a: number): V => [Math.cos(a * D2R), Math.sin(a * D2R)];
export const Nn = (a: number): V => [-Math.sin(a * D2R), Math.cos(a * D2R)];
const kk = (b: Body, Ls: V, ang: number, gap: number, f: Partial<Pick<K, "fN" | "hN" | "fF" | "hF">> = {}): K => ({ b, Ls, ang, gap, fN: 0, hN: [24, 128], fF: 0, hF: [-8, 128], ...f });
const mixK = (p: K, q: K, k: number): K => ({
  b: { hip: lerpV(p.b.hip, q.b.hip, k), lean: lerp(p.b.lean, q.b.lean, k), head: lerp(p.b.head, q.b.head, k), fN: lerpV(p.b.fN, q.b.fN, k), fF: lerpV(p.b.fF, q.b.fF, k) },
  Ls: lerpV(p.Ls, q.Ls, k), ang: lerp(p.ang, q.ang, k), gap: lerp(p.gap, q.gap, k),
  fN: lerp(p.fN, q.fN, k), hN: lerpV(p.hN, q.hN, k), fF: lerp(p.fF, q.fF, k), hF: lerpV(p.hF, q.hF, k),
});
/** lower-hand point (root-local) for a pick point landing at `tip` with the handle at `ang` */
const lowerFromTip = (tip: V, ang: number): V => {
  const u = U(ang), n = Nn(ang);
  const head: V = [tip[0] - n[0] * AX.pick + u[0] * 10, tip[1] - n[1] * AX.pick + u[1] * 10];
  return [head[0] - u[0] * (AX.len - 8), head[1] - u[1] * (AX.len - 8)];
};
const rel = (b: Body, p: V): V => { const s = shOf(b); return [p[0] - s[0], p[1] - s[1]]; };
const abs = (b: Body, d: V): V => { const s = shOf(b); return [s[0] + d[0], s[1] + d[1]]; };
const breath = (t: number, k: number) => Math.sin(t * (0.22 + 0.2 * k)) * (1 + 2 * k);

const REST = (k: number, t = 0): K => kk(bd([-4, lerp(-170, -156, k) + breath(t, k)], lerp(28, 34, k), lerp(20, 34, k)), [-8, 104], 52, 30);
const LIFT = (k: number): K => kk(bd([-8, lerp(-174, -160, k)], lerp(2, 14, k), lerp(-8, 8, k)), [30, lerp(-34, 0, k)], lerp(-78, -50, k), 50);
const WIND = (k: number, power = 0): K =>
  kk(bd([-12 - 6 * power, lerp(-172, -154, k) + 6 * power], lerp(-10, 6, k) - 8 * power, lerp(-12, 6, k) - 6 * power, [42 + 8 * power, 0], [-56 - 10 * power, 0]),
    [lerp(-50, 4, k) - 6 * power, lerp(-64, -40, k) - 8 * power], lerp(-150, -112, k) - 14 * power, lerp(56, 40, k));
const OVER = (k: number): K => kk(bd([2, lerp(-164, -150, k)], lerp(8, 18, k), lerp(0, 12, k)), [52, lerp(-92, -48, k)], lerp(-72, -44, k), 34);
// the strike lands with the arms reaching forward-down (hands well in front of the hips), back folded, knees bent
const impB = (k: number, power = 0) => bd([18 + 6 * power, lerp(-132, -124, k) + 6 * power], lerp(52, 56, k) + 4 * power, lerp(22, 28, k), [54 + 10 * power, 0], [-60 - 10 * power, 0]);
const impAng = (k: number) => lerp(24, 32, k);
const IMPACT = (k: number, power = 0): K => { const b = impB(k, power), a = impAng(k); return kk(b, rel(b, lowerFromTip([HIT_DX, 8], a)), a, lerp(22, 26, k)); };
/** the jolt: the body is thrown back, the pickaxe bounces a little (head lifts ~7 deg) */
const RECOIL = (k: number): K => {
  const bi = impB(k), Li = abs(bi, IMPACT(k).Ls), b = bd([6, lerp(-156, -146, k)], lerp(25, 31, k), lerp(12, 22, k));
  return kk(b, rel(b, [Li[0] - 8, Li[1] - 10]), impAng(k) - 7, 22);
};
/** twist and lever: the handle comes back, the head rotates out of the rock */
const PULL = (k: number): K => {
  const bi = impB(k), Li = abs(bi, IMPACT(k).Ls), b = bd([-8, lerp(-164, -154, k)], lerp(24, 30, k), lerp(24, 30, k));
  return kk(b, rel(b, [Li[0] - 34, Li[1] - 22]), impAng(k) + 14, 22);
};
/** leaning on the upright pickaxe, panting */
const LEAN = (t: number, deep = 0): K => {
  const p = Math.sin(t * 0.42);
  const b = bd([-22, -166 + 2 * p - 10 * deep], 40 + 3 * p + 6 * deep, 46 + 14 * deep + 2 * p, [32, 0], [-58, 0]);
  return kk(b, rel(b, [80, -170 + 10 * deep]), 90, 14);
};
const LOOKUP = (): K => kk(bd([-2, -180], 4, -44), [-6, 104], 70, 26);
/** the handle held flat over the head as a shield against the dirt */
const SHIELD = (t: number): K => {
  const tr = Math.sin(t * 2.1) * 1.6 * sm(194, 198, t) * (1 - sm(208, 212, t));
  return kk(bd([-4, -118 + tr], 16 + tr, 34, [58, 0], [-60, 0]), [-54, -86], 0, 106);
};
const STANDK = (t: number): K => kk(bd([0, -184], 2, 6, [26, 0], [-24, 0]), [14, 110], 82, 18);
const SHAKEOFF = (t: number): K => { const w = Math.sin(t * 1.7); const s = STANDK(t); return { ...s, b: { ...s.b, hip: [w * 6, -182], lean: w * 9, head: -w * 14 } }; };

/** keep the upper hand on the handle line and inside arm's reach */
const fitGap = (L: V, u: V, sh: V, gap: number) => {
  const w: V = [L[0] - sh[0], L[1] - sh[1]], wu = w[0] * u[0] + w[1] * u[1], ww = w[0] * w[0] + w[1] * w[1];
  const disc = wu * wu - ww + REACH * REACH;
  if (disc < 0) return -wu;
  const r = Math.sqrt(disc);
  return clamp(gap, -wu - r, -wu + r);
};

// ---------------------------------------------------------------- the swing machine
const strikeK = (u: number, k: number, power = 0): K => {
  const e = Math.pow(clamp(u), 1.25);
  return e < 0.5 ? mixK(WIND(k, power), OVER(k), e / 0.5) : mixK(OVER(k), IMPACT(k, power), (e - 0.5) / 0.5);
};
const windK = (from: K, u: number, k: number, power = 0): K => {
  const e = ease.inOut(u);
  return e < 0.45 ? mixK(from, LIFT(k), e / 0.45) : mixK(LIFT(k), WIND(k, power), (e - 0.45) / 0.55);
};
export type Phase = "wind" | "strike" | "recoil" | "pull" | "shake" | "rest" | "lean" | "other";
const postK = (a: number, shake: boolean, gap: number, sc: number, k: number, t: number, room: number): { k: K; ph: Phase; flex: number } => {
  const r = 2 * sc, pl = 4 * sc, sk = shake ? clamp(room, 4, 8) : 0;
  if (a < r) return { k: mixK(IMPACT(k), RECOIL(k), ease.out(a / r)), ph: "recoil", flex: 0 };
  if (a < r + pl) {
    const u = (a - r) / pl;
    return { k: u < 0.5 ? mixK(RECOIL(k), PULL(k), ease.inOut(u / 0.5)) : mixK(PULL(k), REST(k, t), ease.inOut((u - 0.5) / 0.5)), ph: "pull", flex: 0 };
  }
  let base = REST(k, t), ph: Phase = "rest";
  if (gap > 30 && a > r + pl + sk) { base = mixK(base, LEAN(t, t > 500 ? sm(504, 530, t) : 0), sm(r + pl + sk, r + pl + sk + 7, a)); ph = "lean"; }
  if (sk && a < r + pl + sk) {
    const u = (a - r - pl) / sk, fw = sm(0, 0.22, u) * (1 - sm(0.8, 1, u));
    const hN: V = [30 + 20 * Math.sin(a * 2.7), 112 + 12 * Math.sin(a * 3.9)];
    return { k: { ...base, fN: fw, hN, b: { ...base.b, head: base.b.head + 10 * fw } }, ph: "shake", flex: 0.5 + 0.5 * Math.sin(a * 3.3) };
  }
  return { k: base, ph, flex: 0 };
};
const swingK = (t: number): { k: K; ph: Phase; flex: number } => {
  let i = -1;
  for (let q = 0; q < SWINGS.length; q++) if (SWINGS[q].at <= t) i = q;
  const P = SWINGS[i], N = SWINGS[i + 1];
  const pAt = P ? P.at : -999, nAt = N ? N.at : 9999, gap = nAt - pAt;
  const kT = tired(t), sc = clamp(gap / B, 0.5, 1);
  const strike = (3 + 1.2 * kT) * sc, wind = (6 + 3 * kT) * sc, bb = nAt - t;
  const room = gap - 6 * sc - strike - wind;
  if (N && bb <= strike) return { k: strikeK(1 - bb / strike, kT), ph: "strike", flex: 0 };
  const post = (tt: number) => postK(tt - pAt, P?.shake ?? false, gap, sc, tired(tt), tt, room);
  if (N && bb <= strike + wind) return { k: windK(post(nAt - strike - wind).k, 1 - (bb - strike) / wind, kT), ph: "wind", flex: 0 };
  return post(t);
};

// ---------------------------------------------------------------- YOU's state (world)
export type AxeW = { butt: V; ang: number; side: number; op: number };
export type YouSt = { x: number; y: number; flip: boolean; sq: number; s: number; pose: Pose; axe: AxeW | null; ph: Phase; flex: number; freeN: number; freeF: number };
const solveK = (k: K, x: number, y: number, flip: boolean, sq = 1): { pose: Pose; axe: AxeW } => {
  const b = k.b, sh = shOf(b);
  let L: V = [sh[0] + k.Ls[0], sh[1] + k.Ls[1]];
  const d = Math.hypot(k.Ls[0], k.Ls[1]);
  if (d > REACH) L = [sh[0] + (k.Ls[0] * REACH) / d, sh[1] + (k.Ls[1] * REACH) / d];
  const u = U(k.ang), g = fitGap(L, u, sh, k.gap), up: V = [L[0] + u[0] * g, L[1] + u[1] * g];
  const hF = lerpV([L[0] - sh[0], L[1] - sh[1]], k.hF, k.fF), hN = lerpV([up[0] - sh[0], up[1] - sh[1]], k.hN, k.fN);
  const pose: Pose = { hip: b.hip, lean: b.lean, head: b.head, hN, hF, fN: b.fN, fF: b.fF, elbow: 1 };
  const butt: V = [L[0] - u[0] * 8, L[1] - u[1] * 8], sx = (flip ? -1 : 1) * sq;
  return { pose, axe: { butt: [x + sx * butt[0], y + butt[1]], ang: flip ? 180 - k.ang : k.ang, side: flip ? -1 : 1, op: 1 } };
};
const mk = (k: K, x: number, y: number, ph: Phase, flex = 0, flip = false, sq = 1): YouSt => {
  const r = solveK(k, x, y, flip, sq);
  return { x, y, flip, sq, s: 1, pose: r.pose, axe: r.axe, ph, flex, freeN: k.fN, freeF: k.fF };
};
/** the pickaxe lying on the floor after he drops it (the silence) */
const DROP_AXE = 553;
const lyingAxe = (t: number): AxeW => {
  const fy = floorY(t), head: V = [YOU_X + 80, fy - 9];
  const u = ease.in(clamp((t - DROP_AXE) / 9)), bounce = t > DROP_AXE + 9 ? 5 * Math.exp(-(t - DROP_AXE - 9) / 2) * Math.abs(Math.sin((t - DROP_AXE - 9) * 1.4)) : 0;
  const ang = lerp(90, 178, u) - bounce;
  const uu = U(ang);
  return { butt: [head[0] - uu[0] * AX.len, head[1] - uu[1] * AX.len], ang, side: 1, op: 1 };
};
/** a hand target given in WORLD coords, expressed shoulder-relative for a body at (x, y) facing `dir` (+1 right, -1 left) */
const handTo = (b: Body, x: number, y: number, dir: number, w: V): V => { const s = shOf(b); return [dir * (w[0] - x) - s[0], w[1] - y - s[1]]; };
const footTo = (x: number, y: number, dir: number, w: V): V => [dir * (w[0] - x), w[1] - y];
export const CLIMB_X = YOU_X - 70;
/** the heel he stands on while trying to climb out (world) */
export const heelW = (): V => [CLIMB_X + 8, floorY(560)];
const FREE = { fN: 1, fF: 1, hN: [18, 132] as V, hF: [-6, 132] as V };
const STAND_T = (tt: number): K => kk(bd([0, -180 + breath(tt, 1)], 8, 22, [24, 0], [-26, 0]), [0, 0], 90, 0, FREE);
/** squash factor for a turn: 1 = facing right, -1 = facing left (never exactly 0) */
const turnSq = (u: number) => { const c = Math.cos(Math.PI * clamp(u)); return c < 0 ? Math.min(-0.06, c) : Math.max(0.06, c); };

const silence = (t: number): YouSt => {
  const fy = floorY(t);
  const axe = lyingAxe(t);
  if (t < DROP_AXE) { const s = swingK(t); return mk(s.k, YOU_X, fy, "lean"); }
  // lets go (the pickaxe topples over) and straightens up
  if (t < 559) {
    const s = swingK(DROP_AXE - 0.01).k, let_ = sm(DROP_AXE, 556, t);
    const k = mixK(s, STAND_T(t), sm(DROP_AXE + 1, 559, t));
    return { ...mk({ ...k, fN: Math.max(k.fN, let_), fF: Math.max(k.fF, let_) }, YOU_X, fy, "other"), axe };
  }
  // turns to the wall (x-squash) and takes two steps to it
  if (t < 570) {
    const sq = turnSq(sm(559, 565, t)), x = lerp(YOU_X, CLIMB_X, sm(562, 570, t));
    const st = STAND_T(t), ph = sm(562, 570, t) * 2 * Math.PI;
    const k: K = { ...st, b: { ...st.b, head: -6, fN: [26 + Math.sin(ph) * 22, -Math.max(0, Math.sin(ph)) * 22], fF: [-26 - Math.sin(ph) * 22, -Math.max(0, -Math.sin(ph)) * 22] } };
    return { ...mk(k, x, fy, "other", 0, false, sq), axe };
  }
  // reaches up, grabs the wall, one foot up on a ledge; the crack lights under his heel; he freezes and looks down
  if (t < 587) {
    const x = CLIMB_X, dir = -1, wallX = -SHW + 6;
    const up = sm(571, 578, t), look = sm(580, 587, t);
    const b0 = bd([10, -186], 8, -24, [24, 0], [-22, 0]);
    const b1 = bd([16, -196 + Math.sin(t * 3) * 0.6 * look], 6, lerp(-20, 50, look), footTo(x, fy, dir, [wallX + 20, fy - 98]), footTo(x, fy, dir, heelW()));
    const b: Body = { hip: lerpV(b0.hip, b1.hip, up), lean: lerp(b0.lean, b1.lean, up), head: lerp(b0.head, b1.head, up), fN: lerpV(b0.fN, b1.fN, up), fF: lerpV(b0.fF, b1.fF, up) };
    const reach = sm(568, 575, t);
    const hN = lerpV(FREE.hN, handTo(b, x, fy, dir, [wallX + 2, fy - 372]), reach), hF = lerpV(FREE.hF, handTo(b, x, fy, dir, [wallX + 4, fy - 318]), reach);
    return { ...mk(kk(b, [0, 0], 90, 0, { fN: 1, fF: 1, hN, hF }), x, fy, "other", 0, true), axe };
  }
  // drops off the wall, turns back, lunges and grabs the pickaxe by the handle
  const GX = YOU_X + 60;
  const crouch = bd([-2, -84], 62, 16, [62, 0], [-48, 0]);
  if (t < 593) {
    const u = sm(587, 593, t), sq = turnSq(1 - sm(587, 591, t));
    const x = lerp(CLIMB_X, GX, u);
    const b = bd(lerpV([10, -186], crouch.hip, u), lerp(8, crouch.lean, u), lerp(50, crouch.head, u), lerpV([24, 0], crouch.fN, u), lerpV([-22, 0], crouch.fF, u));
    const g = sm(589, 593, t), au = U(axe.ang);
    const tgtF = handTo(b, x, fy, 1, [axe.butt[0] + au[0] * 8, axe.butt[1] + au[1] * 8]), tgtN = handTo(b, x, fy, 1, [axe.butt[0] + au[0] * 46, axe.butt[1] + au[1] * 46]);
    return { ...mk(kk(b, [0, 0], 90, 0, { fN: 1, fF: 1, hN: lerpV(FREE.hN, tgtN, g), hF: lerpV(FREE.hF, tgtF, g) }), x, fy, "other", 0, false, sq), axe };
  }
  // heaves it straight up over the shoulder (big arched wind-up) while stepping back, then the full-power strike (impact = DROP)
  const x = lerp(GX, YOU_X, sm(593, 598, t));
  const Lw: V = [axe.butt[0] + U(axe.ang)[0] * 8, axe.butt[1] + U(axe.ang)[1] * 8];
  const grabbed = kk(crouch, rel(crouch, [Lw[0] - GX, Lw[1] - fy]), axe.ang - 360, 38);
  if (t < DROP - 3) {
    const r = mk(mixK(grabbed, WIND(0, 1), ease.inOut(sm(593, DROP - 3, t))), x, fy, "wind");
    return r;
  }
  return mk(strikeK((t - (DROP - 3)) / 3, 0, 1), x, fy, "strike");
};

/** after the drop: falls through into the cave, lands on the crystals, picks up a big diamond and raises it high */
export const FALL0 = DROP + 3;
export const DIAMOND_AT: V = [YOU_X + 112, 0];
const caveY = (x: number) => lakeTop(x) + 6;
export const LAND = Math.ceil(FALL0 + Math.sqrt((2 * (caveY(YOU_X) - floorY(DROP - 1))) / 2.1));
const after = (t: number): YouSt => {
  const fy = floorY(DROP - 1);
  if (t < FALL0) { const a = t - DROP; return mk(mixK(IMPACT(0, 1), RECOIL(0), ease.out(a / 3)), YOU_X, fy, "recoil"); }
  const x = YOU_X, yl = caveY(x);
  if (t < LAND) {
    const a = t - FALL0, y = Math.min(yl, fy + 0.5 * 2.1 * a * a);
    const b = bd([0, -178], -8, -26, [34, -40], [-30, -18]);
    const k = kk(b, [-40, -60], -70, 0, { fN: 1, hN: [70, -96], fF: 0 });
    return mk(mixK(RECOIL(0), k, sm(FALL0, FALL0 + 6, t)), x, y, "other");
  }
  const LANDK = kk(bd([-4, -112], 34, 26, [56, 0], [-56, 0]), [-24, 70], 110, 0, { fN: 1, hN: [60, 96] });
  const STANDC = (tt: number) => kk(bd([0, -182 + breath(tt, 0.4)], -4, -26, [26, 0], [-28, 0]), [-12, 128], 96, 0, { fN: 1, hN: [22, 130] });
  const PICK = kk(bd([-6, -118], 42, 34, [58, 0], [-50, 0]), [-30, 104], 100, 0, { fN: 1, hN: [0, 0] });
  const RAISE = (tt: number) => kk(bd([0, -186 + breath(tt, 0.3)], -6, -30, [30, 0], [-30, 0]), [-14, 128], 96, 0, { fN: 1, hN: [22, -(AR - 6)] });
  const dW: V = [DIAMOND_AT[0], caveY(DIAMOND_AT[0]) - 34];
  let k: K;
  if (t < 640) k = mixK(LANDK, STANDC(t), sm(LAND + 2, 640, t));
  else if (t < 672) k = STANDC(t);
  else if (t < 684) { const p = PICK, tg = handTo(p.b, x, yl, 1, dW); k = mixK(STANDC(t), { ...p, hN: tg }, sm(672, 684, t)); }
  else if (t < 700) { const p = PICK, tg = handTo(p.b, x, yl, 1, dW); k = mixK({ ...p, hN: tg }, RAISE(t), sm(686, 700, t)); }
  else k = RAISE(t);
  if (t < LAND + 8) k = mixK(LANDK, k, sm(LAND + 1, LAND + 8, t));
  return mk(k, x, yl, "other");
};

export const youState = (t: number): YouSt => {
  if (t >= DROP) return after(t);
  if (t >= 549) return silence(t);
  if (t >= 181 && t < 228.6) {
    let k: K;
    if (t < 186) k = mixK(REST(0, t), LOOKUP(), sm(181, 186, t));
    else if (t < 194) k = mixK(LOOKUP(), SHIELD(t), sm(186, 193, t));
    else if (t < 212) k = SHIELD(t);
    else if (t < 219) k = mixK(SHIELD(t), STANDK(t), sm(212, 219, t));
    else if (t < 225) k = SHAKEOFF(t);
    else k = mixK(SHAKEOFF(t), REST(0, t), sm(225, 228.6, t));
    return mk(k, YOU_X, floorY(t), "other");
  }
  const s = swingK(t);
  return mk(s.k, YOU_X, floorY(t), s.ph, s.flex);
};
/** world point of a local joint */
export const jw = (st: YouSt, p: V): V => [st.x + (st.flip ? -1 : 1) * st.sq * p[0] * st.s, st.y + p[1] * st.s];
export const youJoints = (t: number) => { const st = youState(t); return { st, j: solvePose(st.pose) }; };
export const youHead = (t: number): V => { const { st, j } = youJoints(t); return jw(st, j.head); };
/** where the pick point is (world) */
export const axeTip = (a: AxeW): V => { const u = U(a.ang), n = Nn(a.ang), h: V = [a.butt[0] + u[0] * AX.len, a.butt[1] + u[1] * AX.len]; return [h[0] + n[0] * a.side * AX.pick - u[0] * 10, h[1] + n[1] * a.side * AX.pick - u[1] * 10]; };
export const hitPoint = (t: number): V => { const st = youState(t); return st.axe ? axeTip(st.axe) : [YOU_X + HIT_DX, floorY(t)]; };

// ---------------------------------------------------------------- drawing: pickaxe, hands
const P2 = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
export const Pickaxe: React.FC<{ a: AxeW; stain?: number; op?: number; dim?: number }> = ({ a, stain = 0, op = 1, dim = 0 }) => {
  const u = U(a.ang), n0 = Nn(a.ang), n: V = [n0[0] * a.side, n0[1] * a.side];
  const at = (s: number, o = 0): V => [a.butt[0] + u[0] * s + n[0] * o, a.butt[1] + u[1] * s + n[1] * o];
  const H: V = at(AX.len);
  const hp = (s: number, o: number): V => [H[0] + u[0] * s + n[0] * o, H[1] + u[1] * s + n[1] * o];
  const handle = `M${P2(at(0, -6.5))} L${P2(at(AX.len + 8, -5))} L${P2(at(AX.len + 8, 5))} L${P2(at(0, 6.5))} Z`;
  const pick = `M${P2(hp(-10, 8))} Q${P2(hp(-4, 40))} ${P2(hp(-10, AX.pick))} Q${P2(hp(4, 38))} ${P2(hp(11, 8))} Z`;
  const chisel = `M${P2(hp(-11, -8))} L${P2(hp(-12, -AX.chisel + 4))} L${P2(hp(-13, -AX.chisel))} L${P2(hp(9, -AX.chisel))} L${P2(hp(8, -AX.chisel + 6))} L${P2(hp(10, -8))} Z`;
  const eye = `M${P2(hp(-15, -11))} L${P2(hp(15, -11))} L${P2(hp(15, 11))} L${P2(hp(-15, 11))} Z`;
  const steel = dim > 0 ? mixHex("#9aa3ad", "#3c4048", dim) : "#9aa3ad";
  return (
    <g opacity={op} strokeLinejoin="round">
      <path d={handle} fill={dim > 0 ? mixHex("#7a4f2c", "#2c2018", dim) : "#7a4f2c"} stroke="#1a100a" strokeWidth={3.5} />
      <path d={`M${P2(at(6, -2.5))} L${P2(at(AX.len, -2))}`} stroke="#b47d4a" strokeWidth={2} opacity={0.7 * (1 - dim)} />
      {stain > 0.01 && (
        <g opacity={Math.min(1, stain * 1.3)}>
          <path d={`M${P2(at(3, 0))} L${P2(at(3 + 26 * stain, 0))}`} stroke="#9b1414" strokeWidth={10} strokeLinecap="round" opacity={0.85} />
          <path d={`M${P2(at(30, 1))} L${P2(at(30 + 24 * stain, 0))}`} stroke="#9b1414" strokeWidth={9} strokeLinecap="round" opacity={0.75 * clamp(stain * 1.6 - 0.3)} />
          <circle cx={at(64, 2)[0]} cy={at(64, 2)[1]} r={4 * stain} fill="#8a1010" opacity={clamp(stain * 2 - 1)} />
        </g>
      )}
      <path d={pick} fill={steel} stroke="#22262b" strokeWidth={3} />
      <path d={chisel} fill={steel} stroke="#22262b" strokeWidth={3} />
      <path d={eye} fill={dim > 0 ? mixHex("#6d747c", "#2a2d33", dim) : "#6d747c"} stroke="#22262b" strokeWidth={3} />
      <path d={`M${P2(hp(-6, 12))} Q${P2(hp(-1, 38))} ${P2(hp(-8, AX.pick - 6))}`} stroke="#eef2f6" strokeWidth={2.2} fill="none" opacity={0.75 * (1 - dim)} />
      <path d={`M${P2(hp(-9, -12))} L${P2(hp(-10, -AX.chisel + 6))}`} stroke="#eef2f6" strokeWidth={2} fill="none" opacity={0.6 * (1 - dim)} />
    </g>
  );
};
/** one hand: red glow (the early hits), white cloth wrap (DAY 30), red seeping through it (DAY 100+), fingers when shaken out */
export const HandFx: React.FC<{ w: V; e: V; s: number; glow: number; wrap: number; seep: number; flex?: number; free?: number; seed: number }> = ({ w, e, s, glow, wrap, seep, flex = 0, free = 0, seed }) => {
  const dx = e[0] - w[0], dy = e[1] - w[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const at = (k: number, o = 0): V => [w[0] + (ux * k - uy * o) * s, w[1] + (uy * k + ux * o) * s];
  const out: React.ReactNode[] = [];
  if (glow > 0.01) {
    const hp = at(-7);
    out.push(<circle key="g1" cx={hp[0]} cy={hp[1]} r={12 * s} fill="#ff2a1a" opacity={Math.min(0.8, glow * 0.75)} filter="url(#dg-b6)" />);
    out.push(<circle key="g2" cx={hp[0]} cy={hp[1]} r={6.5 * s} fill="#ff5a3a" opacity={Math.min(1, glow)} />);
  }
  if (free > 0.3) {
    // fingers flexing open / closed while he shakes the sting out
    const sp = 0.25 + 0.55 * flex;
    [-1, 0, 1].forEach((q) => {
      const a = Math.atan2(-uy, -ux) + q * sp, len = (9 + 6 * flex) * s;
      out.push(<path key={`f${q}`} d={`M${P2(w)} L${(w[0] + Math.cos(a) * len).toFixed(1)} ${(w[1] + Math.sin(a) * len).toFixed(1)}`} stroke={wrap > 0.5 ? "#f2eee6" : "#ffb08a"} strokeWidth={4.5 * s} strokeLinecap="round" opacity={free} />);
    });
  }
  if (wrap > 0.01) {
    out.push(
      <g key="wrap" opacity={wrap}>
        <path d={`M${P2(at(-3))} L${P2(at(26))}`} stroke="#11100f" strokeWidth={19 * s} strokeLinecap="round" />
        <path d={`M${P2(at(-3))} L${P2(at(26))}`} stroke="#f4f0e8" strokeWidth={15 * s} strokeLinecap="round" />
        {[6, 13, 20].map((k) => <path key={k} d={`M${P2(at(k, -7))} L${P2(at(k + 4, 7))}`} stroke="#b9b0a4" strokeWidth={1.6 * s} />)}
        {seep > 0.01 && (
          <g>
            <ellipse cx={at(4, 1)[0]} cy={at(4, 1)[1]} rx={(3 + 7 * seep) * s} ry={(2.5 + 5 * seep) * s} fill="#c01818" opacity={Math.min(0.95, 0.4 + seep)} transform={`rotate(${(Math.atan2(uy, ux) * 180) / Math.PI} ${at(4, 1)[0]} ${at(4, 1)[1]})`} />
            <ellipse cx={at(14 + 4 * hash(seed), -2)[0]} cy={at(14 + 4 * hash(seed), -2)[1]} rx={(1 + 6 * clamp(seep * 1.4 - 0.25)) * s} ry={(1 + 4 * clamp(seep * 1.4 - 0.25)) * s} fill="#a51414" opacity={clamp(seep * 2 - 0.3)} />
            <circle cx={at(-1, 3)[0]} cy={at(-1, 3)[1]} r={(1 + 4 * clamp(seep * 1.6 - 0.5)) * s} fill="#d42020" opacity={clamp(seep * 2 - 0.8)} />
          </g>
        )}
      </g>,
    );
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- the mockers at the rim
export const MOCK = [
  { x: -312, flip: false, s: 0.96, ph: 0.0 },
  { x: 312, flip: true, s: 0.96, ph: 1.7 },
  { x: -500, flip: false, s: 0.94, ph: 3.1 },
  { x: 500, flip: true, s: 0.94, ph: 4.4 },
];
export type MockSt = { x: number; y: number; flip: boolean; s: number; pose: Pose; rot: number; lit: number; shovel: { n: V; f: V; load: number } | null };
const lv = (a: V, b: V, k: number): V => lerpV(a, b, k);
const OVERL = (t: number, i: number, point: number): Pose => {
  const b = Math.abs(Math.sin(t * 0.36 + MOCK[i].ph));
  // crouched at the very edge, leaning over the hole, laughing (shoulders bob); the near hand points down at him while talking
  return { hip: [-14, -106], lean: 58 + b * 5, head: 22 + b * 7, hN: lv([42, 72], [AR * 0.74, AR * 0.52], point), hF: [30, 66], fN: [46, 0], fF: [-34, 0], elbow: 1 };
};
const BACKL = (t: number, i: number, point: number): Pose => {
  const b = Math.abs(Math.sin(t * 0.38 + MOCK[i].ph));
  return { hip: [0, -H + 2], lean: 16 + b * 7, head: 14 + b * 8, hN: lv([34, 64], [AR - 8, 30], point), hF: [26, 72], fN: [24, 0], fF: [-28, 0], elbow: 1 };
};
const SCOOP: Pose = { hip: [-12, -150], lean: 50, head: 30, hN: [76, 84], hF: [12, 58], fN: [36, 0], fF: [-48, 0], elbow: 1 };
const FLING: Pose = { hip: [6, -186], lean: -6, head: -10, hN: [96, -66], hF: [40, -22], fN: [36, 0], fF: [-40, 0], elbow: 1 };
const FALLP: Pose = { hip: [0, -H + 30], lean: -8, head: -20, hN: [-70, -90], hF: [30, -110], fN: [60, -60], fF: [10, -20], elbow: -1 };
const SITUP = (t: number): Pose => ({ hip: [0, -16], lean: 18, head: -26, hN: [AR - 14, -50 + 6 * Math.sin(t * 0.8)], hF: [-40, 96], fN: [96, -8], fF: [110, -10], elbow: 1 });
export const SHOVEL_D = [0, 5, 10, -99];
export const FALL_AT = [620, 621, 624, 625];
export const mockState = (i: number, t: number): MockSt => {
  const m = MOCK[i], back = i >= 2;
  const speak = (a: number, b: number) => sm(a, a + 5, t) * (1 - sm(b - 5, b, t));
  const pt = i === 0 ? speak(0, 36) + speak(390, 426) : i === 1 ? speak(46, 82) + speak(556, 590) : i === 2 ? speak(150, 186) : speak(300, 336);
  let pose = back ? BACKL(t, i, clamp(pt)) : OVERL(t, i, clamp(pt));
  let shovel: MockSt["shovel"] = null;
  const d = SHOVEL_D[i];
  if (d > -50 && t >= 148 + d && t < 192 + d) {
    const a = t - d;
    if (a < 160) pose = { ...mixPoseLite(pose, SCOOP, sm(148, 160, a)) };
    else if (a < 166) pose = SCOOP;
    else if (a < 172) pose = mixPoseLite(SCOOP, FLING, ease.out((a - 166) / 6));
    else if (a < 178) pose = FLING;
    else pose = mixPoseLite(FLING, back ? BACKL(t, i, 0) : OVERL(t, i, 0), sm(178, 190, a));
    const j = solvePose(pose);
    shovel = { n: j.wN, f: j.wF, load: a < 171 ? sm(158, 162, a) : 0 };
  }
  let rot = 0, lit = 0, x = m.x;
  const fa = FALL_AT[i];
  lit = sm(609, 613, t); // the light column bursts out of the hole at ~610
  if (t >= 610 && t < fa) pose = mixPoseLite(pose, { ...FALLP, hip: [-10, -H + 6], lean: -12, fN: pose.fN, fF: pose.fF }, sm(610, fa, t) * 0.6);
  if (t >= fa) {
    const u = clamp((t - fa) / 13);
    rot = -74 * ease.in(u) + (u >= 1 ? 3 * Math.exp(-(t - fa - 13) / 3) * Math.sin((t - fa - 13) * 1.3) : 0);
    pose = mixPoseLite(pose, FALLP, ease.out(clamp((t - fa) / 6)));
    x = m.x + (m.flip ? 1 : -1) * 40 * ease.out(u);
    if (i === 2 && t >= 643) {
      const v = sm(643, 656, t);
      rot = lerp(rot, 0, v);
      pose = mixPoseLite(pose, SITUP(t), v);
    }
    lit = Math.max(0.45, lit * (1 - 0.55 * sm(fa + 10, fa + 34, t)));
  }
  return { x, y: 0, flip: m.flip, s: m.s, pose, rot, lit, shovel };
};
function mixPoseLite(a: Pose, b: Pose, k: number): Pose {
  return {
    hip: lerpV(a.hip, b.hip, k), lean: lerp(a.lean, b.lean, k), head: lerp(a.head, b.head, k), hN: lerpV(a.hN, b.hN, k), hF: lerpV(a.hF, b.hF, k),
    fN: lerpV(a.fN, b.fN, k), fF: lerpV(a.fF, b.fF, k), elbow: k < 0.5 ? a.elbow : b.elbow,
  };
}
/** world point of a mocker joint (with flip + rotation) */
export const mockW = (st: MockSt, p: V): V => {
  const r = st.rot * D2R, q: V = [p[0] * Math.cos(r) - p[1] * Math.sin(r), p[0] * Math.sin(r) + p[1] * Math.cos(r)];
  return [st.x + (st.flip ? -1 : 1) * q[0] * st.s, st.y + q[1] * st.s];
};
export const mockHead = (i: number, t: number): V => { const st = mockState(i, t); return mockW(st, solvePose(st.pose).head); };
/** the shovel in a mocker's hands (local coords, drawn inside the figure transform) */
export const Shovel: React.FC<{ n: V; f: V; load: number }> = ({ n, f, load }) => {
  const dx = n[0] - f[0], dy = n[1] - f[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const a: V = [f[0] - ux * 14, f[1] - uy * 14], b: V = [n[0] + ux * 78, n[1] + uy * 78];
  const bl = (k: number, o: number): V => [b[0] + ux * k - uy * o, b[1] + uy * k + ux * o];
  const blade = `M${P2(bl(-4, -15))} L${P2(bl(34, -17))} Q${P2(bl(50, 0))} ${P2(bl(34, 17))} L${P2(bl(-4, 15))} Z`;
  return (
    <g strokeLinejoin="round">
      <path d={`M${P2(a)} L${P2(b)}`} stroke="#1a120c" strokeWidth={11} strokeLinecap="round" />
      <path d={`M${P2(a)} L${P2(b)}`} stroke="#6d4a2c" strokeWidth={7} strokeLinecap="round" />
      <path d={blade} fill="#7d838b" stroke="#22262b" strokeWidth={3} />
      {load > 0.01 && <ellipse cx={bl(20, 0)[0]} cy={bl(20, 0)[1] - 10} rx={26 * load} ry={14 * load} fill="#4a3a2c" stroke="#231a12" strokeWidth={2} />}
    </g>
  );
};
export { CRACK_AT, AR, H };
