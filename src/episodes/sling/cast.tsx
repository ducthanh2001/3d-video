// SLING v2. CAST agent. The white HERO in a harness + the leather POUCH on his back, the 4 PULLERS (grey) who JOIN ONE BY ONE
// (tl.PULLERS: x, depth row dy, join frame), their labelled ROPES (the 4th is a NOOSE round his neck), the STAKE, claw marks.
// Pure function of t. Bodies = keyed local poses (rig.PoseX) blended in joint-angle space (rig.mixX).
// The hero's root is placed so that the POUCH centre on his back sits at x = heroPX(t) = tl.HERO_X (smoothstep, like
// world.heroXAt) EXCEPT 112-215: the crawl is stepped stroke by stroke and ends with the pouch at CRAWL_END so his reaching
// hand stops a hand's width from the trunk. pouchOnBack(t) (exported, t < 364) is the truth for the band end.
// 360-365 he rides the pouch (world.pouchAt) to the arm tops, then flies a ballistic arc to the roof.
import React from "react";
import { V, clamp, ease, lerp, noise1 } from "../../kit/core";
import { FigG, FigureSD, ShadowSD, headOf } from "./figs";
import { AR, H, PoseX, figJoints, finalize, gait, mixX, shOf, withHints } from "./rig";
import type { Gait } from "./rig";
import { CITY, EXIT, FIG_S, FILM, GREY, GROUND_Y, HERO_X, INK, LAUNCH_V, MAXPULL, NOOSE, PULLERS, RELEASE, ROPES, STAKE, WHITE, launchPouch } from "./tl";
import { pouchAt as worldPouch } from "./world";

const S = FIG_S, GY = GROUND_Y;
type PF = (t: number) => PoseX;
type Key = [number, PF, number];
const wrapT = (t: number) => ((t % FILM) + FILM) % FILM;

// ---------------------------------------------------------------- helpers
const sm = (a: number, b: number, t: number) => ease.inOut(clamp((t - a) / (b - a)));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const pulse = (t: number, at: number, rise: number, fall: number) => (t < at - rise ? 0 : t < at ? (t - at + rise) / rise : Math.exp(-(t - at) / fall));
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
const addk = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k];
const unit = (v: V): V => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
const P = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const wob = (t: number, amp: number, seed: number) => amp * noise1(t * 0.9, seed);
const br = (t: number, seed = 0, rate = 0.12) => Math.sin(t * rate + seed);
/** a pose; with local: true the hands are LOCAL points (root frame) and get converted to shoulder-relative */
const pose = (hip: V, lean: number, head: number, hN: V, hF: V, fN: V, fF: V, o: { local?: boolean; kN?: V; kF?: V; eN?: V; eF?: V } = {}): PoseX => {
  const p: PoseX = { hip, lean, head, hN, hF, fN, fF, elbow: 1 };
  const sh = shOf(p);
  if (o.local) { p.hN = sub(hN, sh); p.hF = sub(hF, sh); }
  // a hand target out of reach = the arm locked straight toward it (never let the IK flip it)
  const reach = (h: V): V => { const l = Math.hypot(h[0], h[1]), m = AR - 2; return l > m ? [(h[0] * m) / l, (h[1] * m) / l] : h; };
  p.hN = reach(p.hN); p.hF = reach(p.hF);
  if (o.kN) p.kN = o.kN;
  if (o.kF) p.kF = o.kF;
  if (o.eN) p.eN = addk(sh, o.eN);
  if (o.eF) p.eF = addk(sh, o.eF);
  return p;
};
const blendKeys = (t: number, keys: Key[]): PoseX => {
  let i = 0;
  for (let j = 0; j < keys.length; j++) if (t >= keys[j][0]) i = j;
  const cur = keys[i][1](t), bl = keys[i][2];
  if (i === 0 || bl <= 0 || t >= keys[i][0] + bl) return cur;
  return mixX(withHints(blendKeys(t, keys.slice(0, i))), withHints(cur), ease.inOut((t - keys[i][0]) / bl));
};
/** how many pullers are on him (2 -> 3 at 102 -> 4 at 205): the pull gets heavier */
const nOn = (t: number) => 2 + sm(100, 103, t) + sm(204, 207, t);
const heavy = (t: number) => (nOn(t) - 2) / 2; // 0 .. 1

// ================================================================ THE HERO's track (pouch x)
/** the crawl: 6 strokes of 12 frames from 116; the body only slides forward in the pull half of each stroke */
const CR0 = 116, CR_N = 6, CR_P = 12, CRAWL_START = 500, CRAWL_END = 553;
const crawlStroke = (t: number) => { const q = (t - CR0) / CR_P, s = Math.floor(q); return { s, f: q - s }; };
const crawlPX = (t: number) => {
  if (t < CR0) return CRAWL_START;
  const { s, f } = crawlStroke(t);
  const done = s >= CR_N ? CR_N : s + ease.inOut(clamp((f - 0.4) / 0.6));
  return CRAWL_START + ((CRAWL_END - CRAWL_START) * done) / CR_N;
};
const PX_KEYS: [number, number][] = HERO_X.map(([f, x]): [number, number] => [f, f === 195 || f === 205 ? CRAWL_END : f === 215 ? 480 : x]);
const ipS = (keys: [number, number][], t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [a, A] = keys[i], [b, B] = keys[i + 1]; if (t < b) return lerp(A, B, ease.inOut((t - a) / (b - a))); }
  return keys[keys.length - 1][1];
};
/** the pouch x on the field (t < 360) */
const heroPX = (t: number) => (t >= 112 && t < 205 ? crawlPX(t) : ipS(PX_KEYS, t));

// ================================================================ THE HERO's poses (white, faces right = toward the trunk + city)
const YANK_AIR: PF = (t) => pose([0, -128 - t * 1.5], -36 - t * 0.8, 34, [96, 26], [84, 2], [138, -34 + t * 2], [112, -10 + t], { kN: [80, -120], kF: [70, -100] });
const SKID: PF = (t) => pose([0, -40], -46 + wob(t, 2, 1), 26, [-120, -2], [-146, 0], [150, 0], [128, -12], { local: true, kN: [80, -80], kF: [70, -90] });
const KNEEL_UP: PF = (t) => pose([0, -96 + br(t, 1, 0.4) * 2], 40, -18, [52, -2], [40, 0], [-34, -4], [-50, -4], { local: true, kN: [58, -8], kF: [46, -8] });
/** leaning hard toward the city, heels dug in, arms reaching forward; leans + trembles more with every puller */
const DIG: PF = (t) => { const h = heavy(t), a = 2 + 2.5 * h; return pose([-22 - 10 * h + wob(t, a, 3), -160 + 10 * h + wob(t, a, 4)], 34 + 10 * h + wob(t, a + 0.5, 5), -30, [104, -18], [78, 44], [34, 0], [-92 - 14 * h, 0], { kN: [60, -100], kF: [-40, -90] }); };
const G_DIG: Gait = { L: 52, duty: 0.72, lift: 16, bob: 3, lean: 38, head: -28, arm: 36, bend: 70, drop: 26 };
/** trudging forward against two ropes (gait phase follows the pouch distance so stance feet stay planted) */
const DIG_WALK: PF = (t) => {
  const g = gait((heroPX(t) - heroPX(40)) / (S * (G_DIG.L / G_DIG.duty)) + 0.15, G_DIG);
  return { ...g, hip: [g.hip[0] - 18, g.hip[1]], hN: [100 + 10 * Math.sin(t * 0.5), -20], hF: [70, 40 + 10 * Math.sin(t * 0.5 + 2)] };
};
/** the third rope snaps tight: torso whipped back, a foot leaves the mud, arms thrown forward */
const JOLT: PF = () => pose([12, -178], -30, 38, [92, -14], [104, 22], [74, -30], [22, 0], { kN: [70, -110] });
const HEELS: PF = (t) => { const a = t * 0.55; return pose([-12, -150], -24 + wob(t, 3, 7), 22, [Math.cos(a) * 110, Math.sin(a) * 110 - 30], [Math.cos(a + 2.4) * 105, Math.sin(a + 2.4) * 105 - 20], [86, 0], [52, 0], { kN: [70, -110], kF: [50, -100] }); };
/** THE CRAWL: on his belly, one hand claws forward and rakes back through the mud, the other pushes; knees work in turn */
const CRAWL: PF = (t) => {
  const { s, f } = crawlStroke(Math.max(t, CR0)), near = s % 2 === 0;
  const reachF = f < 0.4 ? ease.inOut(f / 0.4) : 1 - 0.55 * ease.inOut((f - 0.4) / 0.6); // forward, then the claw rakes back
  const lift = f < 0.4 ? 14 * Math.sin(Math.PI * (f / 0.4)) : 0;
  const claw: V = [lerp(70, 158, reachF), -lift], push: V = [62 + 6 * Math.sin(Math.PI * f), 0];
  const kneeUp = Math.sin(Math.PI * f);
  return pose([0, -26 + 2 * kneeUp], 86 + 2 * Math.sin(t * 0.3), -44 + 4 * Math.sin(Math.PI * f), near ? claw : push, near ? push : claw,
    [-176 + (near ? 26 * kneeUp : 0), -6], [-186 + (near ? 0 : 26 * kneeUp), -4], { local: true, kN: [-90, -60], kF: [-96, -60] });
};
/** the last reach: arm locked straight along the mud toward the trunk, fingers trembling a hand's width short, head up */
const REACH: PF = (t) => {
  const tr = wob(t * 3, 2.5, 13);
  return pose([0, -25], 88, -54 + wob(t, 3, 14), [262 + 10 * seg(t, 188, 204), -3 + tr], [74, 0], [-182, -4], [-170, -12], { local: true, kN: [-90, -50], kF: [-110, -70] });
};
/** the noose bites: head snaps back, chest lifts off the mud, fingers slip */
const SNAP: PF = (t) => pose([0, -28], 74, -78 + wob(t, 3, 15), [150, -4], [118, -2], [-182, -6], [-168, -20], { local: true, kN: [-90, -50], kF: [-100, -60] });
/** ripped back on his belly by the neck, arms trailing toward the trunk, fingers raking the mud */
const DRAG: PF = (t) => pose([0, -26 + wob(t, 2, 10)], 84, -60 + wob(t, 5, 11), [168, -2 + wob(t, 3, 12)], [150, 0], [-186, -2], [-180, -10], { local: true, kN: [-90, -40], kF: [-90, -50] });
const CROUCH: PF = (t) => pose([-34, -96 + br(t, 2, 0.08) * 0.8], 22, -14, [62, -102], [52, -98], [34, 0], [-12, 0], { local: true, kN: [70, -90], kF: [40, -96] });
/** THE FINAL HEAVE: dragged back into a deep compressed crouch (heels dug in front, sliding), eyes on the city; the tremble
 *  grows to full stretch at 345, then only a tiny hum while he is held 345-352 */
const COMPRESS: PF = (t) => {
  const k = sm(316, 345, t), a = t < 345 ? 0.6 + 3.2 * seg(t, 316, 345) : 0.7;
  return pose([-28 - 10 * k + wob(t * 2, a, 61), -70 + 26 * k + wob(t * 2, a, 62)], 30 + 18 * k + wob(t * 2, a, 63), -18 - 6 * k,
    [56, -78 + 20 * k], [44, -74 + 20 * k], [44 + 8 * k, 0], [14 + 6 * k, 0], { local: true, kN: [76, -96], kF: [56, -100] });
};
const DIVE: PF = (t) => pose([0, -H - 4], 0, -6, [14, -AR + 4 + 4 * Math.sin(t * 0.3)], [4, -AR + 6], [6, 0], [-6, -6 - 4 * Math.sin(t * 0.4)]);
const TUCK: PF = () => pose([0, -150], 24, -10, [90, 30], [80, 50], [50, -60], [20, -50], { kN: [80, -120], kF: [60, -120] });
const LAND: PF = () => pose([-10, -95], 38, -6, [106, -4], [76, -40], [44, 0], [-30, 0], { local: true, kN: [80, -80], kF: [20, -60] });
const RISE: PF = () => pose([-4, -150], 14, -8, [40, -70], [20, -80], [30, 0], [-26, 0], { local: true, kN: [50, -110] });
const PROUD: PF = (t) => { const b = br(t, 3, 0.1); return pose([0, -H - 2 + b * 1.3], -5 + b * 0.6, -10, [10, AR - 8], [-6, AR - 8], [24, 0], [-22, 0]); };
const NEUTRAL: PF = (t) => pose([0, -H + br(t, 3, 0.1) * 1.3], 0, -2, [0, AR - 6], [0, AR - 6], [1, 0], [-1, 0]);
const HERO_KEYS: Key[] = [
  [0, YANK_AIR, 0], [8, SKID, 5], [20, KNEEL_UP, 9], [31, DIG, 8], [40, DIG_WALK, 5], [88, DIG, 4], [102, JOLT, 2], [105, HEELS, 3],
  [109, DRAG, 4], [CR0, CRAWL, 5], [188, REACH, 9], [205, SNAP, 2], [210, DRAG, 5], [244, KNEEL_UP, 8], [256, DIG, 10], [298, CROUCH, 14],
  [314, COMPRESS, 6], [RELEASE + 2, DIVE, EXIT - RELEASE - 2], [432, TUCK, 14], [450, LAND, 2], [458, RISE, 9], [468, PROUD, 12], [565, NEUTRAL, 10], [575, PROUD, 12],
];
const heroPose = (t: number): PoseX => blendKeys(t, HERO_KEYS);

// ---- pouch geometry (torso frame: a = along hip->shoulder, c = toward the back), local units
const POUCH_C = (a: number) => 14 + 11 * Math.sin(Math.PI * clamp((a + 12) / 116));
const KNOT_A = [84, 40, 14]; // FIRED, BROKE, MOCKED (the 4th rope is the noose round his neck)
type Frame = { hip: V; u: V; b: V; k: number };
const torsoFrame = (f: FigG): Frame => {
  const J = figJoints(f), u = unit(sub(J.shoulder, J.hip)), d = f.flip ? -1 : 1;
  return { hip: J.hip, u, b: [d * u[1], -d * u[0]], k: f.s };
};
const tf = (F: Frame, a: number, c: number): V => [F.hip[0] + (F.u[0] * a + F.b[0] * c) * F.k, F.hip[1] + (F.u[1] * a + F.b[1] * c) * F.k];
/** hero on the field (t < RELEASE): pouch centre x = heroPX(t); from 316 the body is lowered so the pouch y reaches MAXPULL.y */
const groundHero = (t: number): FigG => {
  const p = heroPose(t);
  const strainK = t < 20 ? 0.6 : t < 298 ? 0.7 + 0.3 * heavy(t) : t < 316 ? 0.2 : 0.5 + 0.5 * seg(t, 316, 345);
  const f0 = finalize("man", { x: 0, pose: p, flip: false, strain: strainK }, 0, 2) as FigG;
  const F = torsoFrame(f0), pc = tf(F, 46, POUCH_C(46));
  const dy = t >= 316 ? sm(316, 345, t) * (MAXPULL.y - pc[1]) : 0;
  return { ...f0, x: heroPX(t) - pc[0], y: f0.y + dy };
};
/** place a (rotated) figure so its pouch centre sits on world point q */
const placeByPouch = (f0: FigG, rot: number, q: V): FigG => {
  const fr: FigG = { ...f0, x: 0, y: GY, rot }, pc = tf(torsoFrame(fr), 46, POUCH_C(46));
  return { ...fr, x: q[0] - pc[0], y: GY + (q[1] - pc[1]), noShadow: true };
};
// ---- THE SHOT: RELEASE..EXIT carried in the pouch along tl.launchPouch; from EXIT free flight with LAUNCH_V, air drag, lands at LAND_T
const FIRE = RELEASE, LAND_T = 450, LAND_X = CITY.roofX - 24;
const V_ANG = (vx: number, vy: number) => 90 + (Math.atan2(vy, vx) * 180) / Math.PI; // diver: head along the velocity
const ROT_EXIT = V_ANG(LAUNCH_V.x, LAUNCH_V.y);
const wp = (t: number): V => { const q = worldPouch(t); return [q[0], q[1]]; };
/** the pouch point on his back when he lands (LAND pose, root at (LAND_X, roofY)) */
const PL: V = (() => { const f0 = finalize("man", { x: 0, pose: LAND(LAND_T), flip: false }, 0, 2) as FigG, pc = tf(torsoFrame(f0), 46, POUCH_C(46)); return [LAND_X + pc[0], CITY.roofY + (pc[1] - GY)]; })();
const FD = LAND_T - EXIT, TY = 14;
const X0: V = (() => { const q = launchPouch(EXIT); return [q.x, q.y]; })();
/** x drag time constant so that x(LAND_T) = PL.x (bisection; x = x0 + vx0*T*(1 - e^-tau/T)) */
const TX = (() => { let lo = 2, hi = 2000; for (let n = 0; n < 60; n++) { const m = (lo + hi) / 2; if (LAUNCH_V.x * m * (1 - Math.exp(-FD / m)) > PL[0] - X0[0]) hi = m; else lo = m; } return (lo + hi) / 2; })();
/** gravity so that y(LAND_T) = PL.y with drag TY (v = gTY + (vy0 - gTY) e^-tau/TY) */
const EY = 1 - Math.exp(-FD / TY);
const G = (PL[1] - X0[1] - LAUNCH_V.y * TY * EY) / (TY * (FD - TY * EY));
/** the flight of the pouch point on his back (world) + its velocity, EXIT..LAND_T: continuous with launchPouch at EXIT */
export const heroFlyAt = (t: number): { x: number; y: number; vx: number; vy: number } => {
  const tau = clamp(t - EXIT, 0, FD), ex = Math.exp(-tau / TX), ey = Math.exp(-tau / TY);
  return {
    x: X0[0] + LAUNCH_V.x * TX * (1 - ex), y: X0[1] + G * TY * tau + (LAUNCH_V.y - G * TY) * TY * (1 - ey),
    vx: LAUNCH_V.x * ex, vy: G * TY + (LAUNCH_V.y - G * TY) * ey,
  };
};
const VX_LAND = LAUNCH_V.x * Math.exp(-FD / TX);
const heroFig = (t: number): FigG | null => {
  if (t < 0 || t >= 600) return null;
  if (t < FIRE) return groundHero(t);
  const p = heroPose(t);
  if (t < EXIT) {
    const f0 = finalize("man", { x: 0, pose: p, flip: false, strain: 0.6 }, 0, 2) as FigG, q = launchPouch(t);
    return placeByPouch(f0, ROT_EXIT * ease.inOut(seg(t, RELEASE + 1, EXIT)), [q.x, q.y]);
  }
  if (t < LAND_T) {
    const fl = heroFlyAt(t), rot = lerp(V_ANG(fl.vx, fl.vy), 0, sm(432, 448, t));
    const f0 = finalize("man", { x: 0, pose: p, flip: false }, 0, 2) as FigG;
    return placeByPouch(f0, rot, [fl.x, fl.y]);
  }
  const f0 = finalize("man", { x: 0, pose: p, flip: t >= 575 }, 0, 2) as FigG;
  return { ...f0, noShadow: true, x: LAND_X + VX_LAND * 6 * (1 - Math.exp(-(t - LAND_T) / 6)), y: CITY.roofY };
};

// ================================================================ THE POUCH (worn < 364) + knots
const POUCH_OFF = EXIT; // he leaves the pouch at the fork (EXIT); the WORLD draws the empty pouch from there
const pouchWorn = (t: number): { c: V; F: Frame } => { const f = groundHero(t), F = torsoFrame(f); return { c: tf(F, 46, POUCH_C(46)), F }; };
/** the pouch centre as drawn on the hero's back (world), valid for t < 360 (the band fires at 360; clamped after) */
export const pouchOnBack = (t: number): { x: number; y: number } => {
  t = wrapT(t);
  if (t >= RELEASE) { const q = launchPouch(Math.min(t, EXIT)); return { x: q.x, y: q.y }; } // carried along the band
  const c = pouchWorn(t).c; // = MAXPULL exactly 345-352
  return { x: c[0], y: c[1] };
};
const knots = (t: number, hero: FigG | null): V[] => {
  if (t < POUCH_OFF && hero) { const F = torsoFrame(hero); return KNOT_A.map((a) => tf(F, a, POUCH_C(a) + 2)); }
  const c = wp(t);
  return [[-20, -10], [-24, 0], [-20, 10]].map((o) => [c[0] + o[0], c[1] + o[1]] as V);
};
const LEATHER = "#7a5230", LEATHER_DK = "#3a2414", LEATHER_LT = "#b07b45";
const PouchWorn: React.FC<{ F: Frame }> = ({ F }) => {
  const outer: V[] = [], inner: V[] = [], st: V[] = [];
  for (let i = 0; i <= 14; i++) { const a = -12 + (116 * i) / 14; outer.push(tf(F, a, POUCH_C(a))); inner.push(tf(F, a, 2)); if (i > 0 && i < 14) st.push(tf(F, a, POUCH_C(a) - 4)); }
  const d = `M${outer.map(P).join(" L")} L${inner.reverse().map(P).join(" L")} Z`;
  return (
    <g strokeLinejoin="round">
      <path d={d} fill={LEATHER} stroke={LEATHER_DK} strokeWidth={3} />
      <path d={`M${st.map(P).join(" L")}`} fill="none" stroke={LEATHER_LT} strokeWidth={1.6} strokeDasharray="4 4" opacity={0.8} />
      {[-12, 104].map((a) => { const q = tf(F, a, 9); return <circle key={a} cx={q[0]} cy={q[1]} r={4} fill="#c9a36a" stroke={LEATHER_DK} strokeWidth={1.5} />; })}
    </g>
  );
};
const Straps: React.FC<{ F: Frame }> = ({ F }) => {
  const d = `M${P(tf(F, 104, 8))} Q${P(tf(F, 122, -6))} ${P(tf(F, 84, -16))} L${P(tf(F, 30, -16))} Q${P(tf(F, 6, -18))} ${P(tf(F, -6, 6))}`, b = tf(F, 56, -16);
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={LEATHER_DK} strokeWidth={7} />
      <path d={d} stroke={LEATHER} strokeWidth={4} />
      <circle cx={b[0]} cy={b[1]} r={4.5} fill="#c9a36a" stroke={LEATHER_DK} strokeWidth={1.5} />
    </g>
  );
};

// ================================================================ THE PULLERS (grey, face right, lean back on their ropes)
// index = tl.PULLERS order: 0 FIRED, 1 BROKE, 2 MOCKED (runs in 90-100, yanks 102), 3 the NOOSE thrower (throw 195-205)
const NI = 3;
const JOIN = PULLERS.map((p) => p.join);
const DY = PULLERS.map((p) => p.dy);
const MS = [20, 95, -120, -50]; // left of the stake for the final heave
const XF = [330, 430, 170, 250]; // where the ropes dump them (face-plant -> sitting)
const [N_T0, N_T1] = NOOSE.throw;
/** yank pulses: the new puller + everyone already on throws his weight back */
const YANKS = [1, JOIN[2], JOIN[3] + 2];
const yankAmt = (t: number) => Math.min(1, YANKS.reduce((s, a) => s + pulse(t, a, 3, 10), 0));
/** the FINAL HEAVE: all four throw their weight back together in rhythm 316-345, then hold everything 345-352 */
const HEAVES = [318, 325, 332, 339];
const heaveAmt = (t: number) => (t < 312 ? 0 : t < 345 ? Math.min(1, 0.35 * sm(312, 318, t) + 0.25 * sm(316, 345, t) + HEAVES.reduce((s, a) => s + pulse(t, a, 3, 4), 0) * 0.5) : 1);
const drift = (t: number) => 18 * sm(22, 90, t) - 26 * sm(102, 110, t) - 36 * sm(207, 226, t); // dragged forward as he gains, step back on each yank
const present = (i: number, t: number) => (i === 2 ? t >= 86 : i === NI ? t >= 148 : true);
const mockX = (i: number, t: number): number => {
  const X = PULLERS[i].x;
  let x: number;
  if (i === 2 && t < 100) x = lerp(X - 300, X, seg(t, 88, 100));
  else if (i === NI && t < 180) x = lerp(X - 320, X, sm(148, 178, t));
  else x = X + (i === 2 ? -26 * sm(207, 226, t) : i === NI ? -20 * sm(207, 226, t) : drift(t));
  if (t < 292) return x;
  const x0 = mockX(i, 291.999);
  if (t < 312) return lerp(x0, MS[i], sm(292, 312, t));
  const back = MS[i] - 30 * sm(316, 345, t) - 6 * heaveAmt(t); // hand over hand: they walk the rope in
  if (t < FIRE) return back;
  return lerp(MS[i] - 36, XF[i], ease.out(seg(t, FIRE, FIRE + 26))); // the ropes go: lurch forward, face-plant, slide
};
/** the pulling pose: torso thrown back, front leg braced, both hands on the rope in front; harder with every puller */
const PULL = (t: number, i: number): PoseX => {
  const y = yankAmt(t + i * 0.6), hv = heaveAmt(t), h = heavy(t), s = i * 1.7;
  const laugh = (1 - y) * (1 - h * 0.6) * (1 - hv) * Math.abs(Math.sin(t * 0.55 + s));
  const lean = -26 - 12 * h - 14 * y - 14 * hv + wob(t, 2 + 2 * h, 20 + i);
  const pull = clamp(y + hv);
  return pose([-30 - 10 * h - 14 * y - 8 * hv, -150 + 6 * y + 4 * laugh + 8 * h], lean, -16 - 10 * laugh + 10 * y,
    [lerp(74, 34, pull), lerp(30, 34, pull)], [lerp(60, 26, pull), lerp(42, 44, pull)], [58 + 8 * y + 8 * h, 0], [4, 0], { kN: [60, -110], kF: [10, -100] });
};
const G_RUNIN: Gait = { L: 74, duty: 0.36, lift: 50, bob: 8, run: true, lean: 20, head: -6, arm: 50, bend: 90, drop: 14 };
const G_WALKIN: Gait = { L: 66, duty: 0.6, lift: 18, bob: 3.5, lean: 6, head: -4, arm: 20, bend: 24 };
const G_BACK: Gait = { L: 60, duty: 0.6, lift: 18, bob: 3, lean: -20, head: -10, arm: 0, bend: 40, drop: 18 };
const legsFrom = (p: PoseX, g: PoseX, hipK = 0.5): PoseX => { const r: PoseX = { ...p, hip: [p.hip[0] * hipK, g.hip[1]], fN: g.fN, fF: g.fF }; delete r.kN; delete r.kF; return r; };
/** MOCKED runs in carrying his rope */
const RUNIN = (t: number, i: number): PoseX => {
  const g = gait(Math.abs(mockX(i, t) - mockX(i, 86)) / (S * (G_RUNIN.L / G_RUNIN.duty)), G_RUNIN);
  return { ...g, hN: [70, 20], hF: [56, 34] };
};
/** the noose thrower: walks in coiling the rope, swings the loop overhead, throws */
const WALKIN = (t: number, i: number): PoseX => {
  const g = gait(Math.abs(mockX(i, t) - mockX(i, 148)) / (S * (G_WALKIN.L / G_WALKIN.duty)), G_WALKIN);
  return { ...g, hN: [36, 40], hF: [30, 52] };
};
const SWING = (t: number): PoseX => { const a = (t - 180) * 0.75; return pose([-6, -H + 4], -6, -18, [24 + 16 * Math.cos(a), -150 + 12 * Math.sin(a)], [30, 40], [26, 0], [-24, 0]); };
const THROW = (t: number): PoseX => { const k = seg(t, N_T0, N_T0 + 4); return pose([lerp(-10, 14, k), -H + 8], lerp(-10, 22, k), lerp(-16, 6, k), [lerp(-20, 130, k), lerp(-130, -40, k)], [30, 44], [40, 0], [-30, 0]); };
const AIRFWD = (_t: number, i: number): PoseX => pose([0, -130 + 3 * i], 72, -16, [128, 6], [120, 22], [-92, -46], [-118, -18], { kN: [-30, -90], kF: [-50, -80] });
const FACEDOWN = (t: number, i: number): PoseX => pose([0, -20], 94, 26, [150, -2], [140, 0], [-150, -60 + (i % 2) * 40 + wob(t, 3, 40 + i)], [-188, -4], { local: true, kN: [-90, -20], kF: [-90, -30] });
/** FIELD: sitting tangled in the rope, wiping mud off */
const SITTING = (t: number, i: number): PoseX => {
  const w = Math.sin(t * 0.42 + i * 1.3);
  const base = pose([0, -36], -4 + wob(t, 2, 50 + i), 18, [0, 0], [-80, -2], [128, 0], [112, -8], { local: true, kN: [70, -80], kF: [62, -70] });
  const sh = shOf(base);
  if (i === 0) return { ...base, head: 24, hN: [44 + 10 * w, -64 + 6 * w], eN: addk(sh, [50, 10]) }; // rubbing his face
  if (i === 1) return { ...base, head: 6, hN: [70 + 18 * Math.sin(t * 1.1), 18 + 14 * Math.sin(t * 2.2)] }; // flicking mud off his hand
  if (i === 2) return { ...base, lean: 34, head: 40, hN: sub([104 + 6 * w, -18], sh), hF: sub([84 - 6 * w, -24], sh) }; // picking the rope off his legs
  return { ...base, lean: 6, head: 30, hN: [40 + 8 * w, -78], hF: [30 - 8 * w, -84], eN: addk(sh, [48, -10]), eF: addk(sh, [40, -4]) }; // tugging at the noose round his own neck
};
const mockPose = (i: number, t: number): PoseX => {
  const after: Key[] = [
    [292, (q) => legsFrom(PULL(q, i), gait(-Math.abs(mockX(i, q) - mockX(i, 292)) / (S * (G_BACK.L / G_BACK.duty)) + i * 0.25, G_BACK)), 6],
    [312, (q) => PULL(q, i), 6], [FIRE, (q) => AIRFWD(q, i), 4], [FIRE + 5 + 2 * i, (q) => FACEDOWN(q, i), 4], [600, (q) => SITTING(q, i), 0],
  ];
  if (i === 2) return blendKeys(t, [[0, (q) => RUNIN(q, i), 0], [99, (q) => PULL(q, i), 4], ...after]);
  if (i === NI) return blendKeys(t, [[0, (q) => WALKIN(q, i), 0], [178, SWING, 5], [N_T0, THROW, 2], [N_T1 + 1, (q) => PULL(q, i), 5], ...after]);
  return blendKeys(t, [[0, (q) => PULL(q, i), 0], ...after]);
};
const mockFig = (i: number, t: number): FigG => {
  const p = mockPose(i, t), st = t >= 312 && t < FIRE ? 1 : yankAmt(t) * 0.6 + 0.4 * heavy(t);
  const f = finalize("man", { x: mockX(i, t), pose: p, flip: false, strain: st }, 0, i) as FigG;
  return { ...f, y: GY + DY[i], gdy: DY[i], s: f.s * (1 + DY[i] / 1500) };
};
const ropeHand = (f: FigG, t: number): V => {
  const J = figJoints(f);
  if (t >= 600) return [lerp(J.hip[0], J.shoulder[0], 0.3), lerp(J.hip[1], J.shoulder[1], 0.3)];
  return [(J.handN[0] + J.handF[0]) / 2, (J.handN[1] + J.handF[1]) / 2];
};

// ================================================================ THE NOOSE (loop end of rope 3)
const NOOSE_R = 15;
/** where the loop is: circling overhead 180-195, flying 195-205, round his neck 205-366, falling off, lying in the mud */
const nooseAt = (t: number, thrower: FigG, hero: FigG | null): { c: V; open: number } | null => {
  if (t < 180) return null;
  const J = figJoints(thrower);
  if (t < N_T0) { const a = (t - 180) * 0.75; return { c: [J.handN[0] + 40 * Math.cos(a), J.handN[1] - 18 + 12 * Math.sin(a)], open: 1.7 }; }
  const neckAt = (q: number): V => { const h = heroFig(q); return h ? figJoints(h).neck : [0, 0]; };
  if (t < N_T1) {
    const k = seg(t, N_T0 + 1, N_T1), A: V = [J.handN[0], J.handN[1] - 30], B = neckAt(N_T1);
    return { c: [lerp(A[0], B[0], k), lerp(A[1], B[1], k) - 220 * k * (1 - k)], open: lerp(1.7, 1.1, k) };
  }
  if (t < 366 && hero) return { c: figJoints(hero).neck, open: 1 - 0.25 * sm(N_T1, N_T1 + 4, t) };
  if (t < 600) {
    const A = neckAt(365.999), B: V = [880, GY + 4], k = seg(t, 366, 384);
    return { c: [lerp(A[0], B[0], k), lerp(A[1], B[1], k * k)], open: 1.4 };
  }
  return null;
};
const NooseLoop: React.FC<{ c: V; open: number; tilt: number }> = ({ c, open, tilt }) => (
  <g transform={`translate(${P(c)}) rotate(${tilt.toFixed(1)})`} fill="none">
    <ellipse rx={NOOSE_R * open} ry={NOOSE_R * 0.45 * open} stroke={ROPE_DK} strokeWidth={8} />
    <ellipse rx={NOOSE_R * open} ry={NOOSE_R * 0.45 * open} stroke={ROPE} strokeWidth={4.5} />
  </g>
);

// ================================================================ THE STAKE
const STAKE_TOP = 112, STAKE_BASE_Y = GY + 6;
const STAKE_DOWN = { x: STAKE.x + 120, y: STAKE_BASE_Y + 4, rot: 84 };
const stakeState = (t: number): { x: number; y: number; rot: number } => {
  if (t < FIRE) return { x: STAKE.x, y: STAKE_BASE_Y - 70 * (1 - ease.in(seg(t, 296, 305))) - (t >= 345 ? 3 * seg(t, 345, FIRE) : 0), rot: t >= 312 ? 4 * heaveAmt(t) + (t >= 330 ? 1.5 * Math.sin(t * 2.7) : 0) : 0 };
  if (t >= 600) return STAKE_DOWN;
  const z = t - FIRE, y = STAKE_BASE_Y - 26 * z + 1.3 * z * z;
  if (y > STAKE_BASE_Y + 4) return STAKE_DOWN;
  return { x: STAKE.x + 7 * z, y, rot: 38 * z };
};
const wrapPt = (i: number): V => [STAKE.x, STAKE_BASE_Y - STAKE_TOP + 14 + i * 18];
const Stake: React.FC<{ t: number }> = ({ t }) => {
  if (t < 296) return null;
  const s = stakeState(t);
  return (
    <g transform={`translate(${P([s.x, s.y])}) rotate(${s.rot.toFixed(1)})`} strokeLinejoin="round">
      <path d={`M-9 0 L-9 ${-STAKE_TOP} L9 ${-STAKE_TOP + 4} L9 0 L0 26 Z`} fill="#5a3d24" stroke="#1c120a" strokeWidth={3} />
      <path d={`M-3 -10 L-3 ${-STAKE_TOP + 8}`} stroke="#7d5833" strokeWidth={3} />
      <ellipse cx={0} cy={-STAKE_TOP + 2} rx={10} ry={4} fill="#8c6a43" stroke="#1c120a" strokeWidth={2} />
    </g>
  );
};
const MudHole: React.FC<{ t: number }> = ({ t }) => (t < FIRE ? null : <ellipse cx={STAKE.x} cy={STAKE_BASE_Y + 2} rx={20} ry={6} fill="#1a120b" opacity={0.85} />);

// ================================================================ ROPES
const ROPE = "#b89a68", ROPE_DK = "#3b2b17";
const SNAPS = [0, JOIN[2], JOIN[3], JOIN[3] + 6, ...HEAVES, FIRE];
const snapVib = (t: number) => SNAPS.reduce((s, a) => s + (t >= a && t < a + 14 ? 9 * Math.exp(-(t - a) / 3.5) * Math.sin((t - a) * 2.4) : 0), 0);
/** sag per rope: taut while pulling, slack while being tied on / thrown / after the face-plant */
const sagOf = (i: number, t: number): number => {
  if (t >= FIRE + 6) return 70;
  let s = 5 + (t >= 292 && t < 312 ? 16 * Math.sin(Math.PI * seg(t, 292, 312)) : 0) + (t >= FIRE ? 65 * seg(t, FIRE, FIRE + 6) : 0); // slack at the release
  if (i === 2 && t < JOIN[2]) s += 60 * (1 - seg(t, 96, JOIN[2]));
  if (i === NI && t < N_T1 + 2) s += 40;
  return s;
};
type Rope = { pts: V[]; sag: number };
const segPath = (A: V, B: V, sag: number, vib: number, hang: boolean): { d: string; at: (k: number) => V } => {
  const m: V = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], dir = unit(sub(B, A)), n: V = [-dir[1], dir[0]];
  const c: V = hang ? [lerp(A[0], B[0], 0.55), Math.max(A[1], B[1]) + 6] : [m[0] + n[0] * vib, m[1] + sag + n[1] * vib];
  const at = (k: number): V => [(1 - k) * (1 - k) * A[0] + 2 * (1 - k) * k * c[0] + k * k * B[0], (1 - k) * (1 - k) * A[1] + 2 * (1 - k) * k * c[1] + k * k * B[1]];
  return { d: `M${P(A)} Q${P(c)} ${P(B)}`, at };
};
const segsOf = (r: Rope, t: number, i: number) => {
  const vib = snapVib(t + i * 0.5) * (1 - i * 0.12), hang = t >= FIRE + 6;
  return r.pts.slice(0, -1).map((A, k) => segPath(A, r.pts[k + 1], k === 0 ? r.sag : r.sag * 0.3, vib, hang && k === 0));
};
const RopeG: React.FC<{ r: Rope; t: number; i: number }> = ({ r, t, i }) => {
  const ds = segsOf(r, t, i).map((s) => s.d);
  return (
    <g fill="none" strokeLinecap="round">
      {ds.map((d, k) => <path key={`o${k}`} d={d} stroke={ROPE_DK} strokeWidth={8.5} />)}
      {ds.map((d, k) => <path key={`i${k}`} d={d} stroke={ROPE} strokeWidth={5} />)}
      {ds.map((d, k) => <path key={`s${k}`} d={d} stroke={ROPE_DK} strokeWidth={5} strokeDasharray="3 7" opacity={0.45} />)}
    </g>
  );
};
/** label centre = a fixed distance in front of its PULLER's hands: the pullers stand far apart (x + depth), so the labels sit
 *  at distinct heights where the ropes are still well separated (they only converge near the hero) */
const LABEL_D = [120, 112, 122, 140];
const FIELD_K = [0.32, 0.62, 0.82, 0.5];
const Label: React.FC<{ r: Rope; t: number; i: number }> = ({ r, t, i }) => {
  const sg = segsOf(r, t, i), n = r.pts.length;
  const A = r.pts[0], B = r.pts[1], l0 = Math.hypot(B[0] - A[0], B[1] - A[1]), D = LABEL_D[i] * (n > 2 ? 0.8 : 1);
  let si = 0, k = clamp(D / Math.max(1, l0), 0.1, 0.6);
  if (n > 2) { const STK = [0.72, -1, 0.3, 0.15]; if (STK[i] < 0 || l0 < 90) { si = 1; k = 0.5; } else k = STK[i]; } // round the stake
  if (t >= 600) k = FIELD_K[i];
  const p = sg[si].at(k), q = sg[si].at(clamp(k + 0.02)), pr = sg[si].at(clamp(k - 0.02));
  let ang = (Math.atan2(q[1] - pr[1], q[0] - pr[0]) * 180) / Math.PI;
  if (ang > 90) ang -= 180;
  if (ang < -90) ang += 180;
  return (
    <text transform={`translate(${P(p)}) rotate(${ang.toFixed(1)})`} y={11} textAnchor="middle" fontFamily="'Arial Black', Impact, 'Segoe UI', sans-serif"
      fontWeight={900} fontSize={32} letterSpacing={1} fill={WHITE} stroke={INK} strokeWidth={7} paintOrder="stroke" strokeLinejoin="round">{ROPES[i]}</text>
  );
};

// ================================================================ mud spray, claw marks, mud smears, coils
const Spray: React.FC<{ x: number; y: number; t: number; t0: number; dir: number; seed: number; n?: number }> = ({ x, y, t, t0, dir, seed, n = 7 }) => {
  const z = t - t0;
  if (z < 0 || z > 16) return null;
  return (
    <g fill="#2a1d12">
      {Array.from({ length: n }, (_, k) => {
        const h1 = Math.sin((seed + k) * 91.7) * 0.5 + 0.5, h2 = Math.sin((seed + k) * 37.3) * 0.5 + 0.5;
        const px = x + dir * (2 + 5 * h1) * z, py = y - (4 + 6 * h2) * z + 0.45 * z * z;
        if (py > y + 4) return null;
        return <circle key={k} cx={px} cy={py} r={3 + 3 * h2} opacity={clamp(1 - z / 16)} />;
      })}
    </g>
  );
};
const heroSprays = (t: number, f: FigG | null) => {
  if (!f || t >= FIRE) return null;
  const J = figJoints(f), out: React.ReactNode[] = [];
  const add = (t0: number, p: V, dir: number, k: string) => { if (t >= t0 && t < t0 + 16) out.push(<Spray key={k} x={p[0]} y={GY} t={t} t0={t0} dir={dir} seed={t0} />); };
  for (const t0 of [0, 4, 8, 12, 16]) add(t0, J.footN, 1, `y${t0}`);
  for (const t0 of [102, 106, 110]) add(t0, J.footN, 1, `h${t0}`);
  for (let s = 0; s < CR_N; s++) add(CR0 + s * CR_P + 6, J.handN, -1, `c${s}`);
  for (const t0 of [205, 209, 213, 218, 224, 230]) add(t0, J.handN, 1, `d${t0}`);
  return <g>{out}</g>;
};
/** finger grooves in the mud: one set per crawl stroke (the claw rakes back), long slips when the noose rips him back */
type Groove = { x0: number; x1: number; t0: number; t1: number };
let GROOVES: Groove[] | null = null;
const grooves = (): Groove[] => {
  if (GROOVES) return GROOVES;
  const g: Groove[] = [];
  for (let s = 0; s < CR_N; s++) {
    const ta = CR0 + s * CR_P + 0.4 * CR_P, tb = CR0 + (s + 1) * CR_P - 0.5, h = figJoints(groundHero(ta)), near = s % 2 === 0;
    const xa = (near ? h.handN : h.handF)[0], hb = figJoints(groundHero(tb)), xb = (near ? hb.handN : hb.handF)[0];
    g.push({ x0: xa, x1: Math.min(xa - 10, xb), t0: ta, t1: tb });
  }
  const hs = figJoints(groundHero(N_T1)), he = figJoints(groundHero(N_T1 + 12));
  g.push({ x0: hs.handN[0], x1: he.handN[0], t0: N_T1, t1: N_T1 + 12 });
  g.push({ x0: hs.handF[0], x1: he.handF[0], t0: N_T1 + 1, t1: N_T1 + 12 });
  GROOVES = g;
  return g;
};
const Grooves: React.FC<{ t: number }> = ({ t }) => {
  if (t < CR0 || t >= 600) return null;
  return (
    <g stroke="#120c07" strokeLinecap="round" opacity={0.9}>
      {grooves().map((g, k) => {
        if (t < g.t0) return null;
        const x1 = lerp(g.x0, g.x1, ease.out(seg(t, g.t0, g.t1)));
        return [0, 1, 2].map((f) => <line key={`${k}-${f}`} x1={g.x0 + 4 - f * 2} y1={GY - 1 + f * 4} x2={x1} y2={GY - 1 + f * 4} strokeWidth={2.6} />);
      })}
    </g>
  );
};
/** the final heave: his heels plough two grooves backwards and push up mud ridges behind them (316-352, they stay) */
const HeelRidges: React.FC<{ t: number }> = ({ t }) => {
  if (t < 316 || t >= 600) return null;
  const a = figJoints(groundHero(316)), b = figJoints(groundHero(Math.min(t, FIRE - 0.01))), k = seg(Math.min(t, FIRE), 316, 345);
  return (
    <g>
      {([[a.footN, b.footN], [a.footF, b.footF]] as [V, V][]).map(([p, q], j) => {
        const x = Math.min(p[0], q[0]) - 6, w = 10 + 24 * k, h = 4 + 10 * k, y = GY + 2 + j * 3;
        return (
          <g key={j}>
            <line x1={p[0]} y1={y} x2={q[0]} y2={y} stroke="#120c07" strokeWidth={4} strokeLinecap="round" />
            <path d={`M${P([x - w, y + 1])} Q${P([x - w * 0.45, y - 2 * h])} ${P([x + 2, y + 1])} Z`} fill="#2b1d11" stroke="#120c07" strokeWidth={2} />
          </g>
        );
      })}
    </g>
  );
};
const Mud: React.FC<{ f: FigG; t: number; i: number }> = ({ f, t, i }) => {
  if (t < FIRE + 6 + 2 * i) return null;
  const J = figJoints(f), r = J.headR, o = clamp((t - FIRE - 6 - 2 * i) / 4);
  const fw = unit(sub(J.head, J.neck)), side: V = [-fw[1], fw[0]], hp = addk(J.head, side, r * 0.45);
  return (
    <g fill="#3a2716" opacity={0.85 * o}>
      <circle cx={hp[0]} cy={hp[1]} r={r * 0.55} />
      <circle cx={lerp(J.hip[0], J.shoulder[0], 0.5) + 4} cy={lerp(J.hip[1], J.shoulder[1], 0.5)} r={r * 0.5} />
      <circle cx={J.kneeN[0]} cy={J.kneeN[1]} r={r * 0.3} />
    </g>
  );
};
const Coils: React.FC<{ f: FigG; i: number }> = ({ f, i }) => {
  const J = figJoints(f), c: V = [lerp(J.hip[0], J.shoulder[0], 0.35), lerp(J.hip[1], J.shoulder[1], 0.35)];
  const ang = (Math.atan2(J.shoulder[1] - J.hip[1], J.shoulder[0] - J.hip[0]) * 180) / Math.PI + 90, kn = J.kneeN;
  const tail = `M${P(c)} Q${P([kn[0] - 10, kn[1] + 30])} ${P([kn[0] + 24 + i * 4, GY + DY[i] - 4])}`;
  return (
    <g fill="none" strokeLinecap="round">
      {[-10, 6].map((o, k) => (
        <g key={k} transform={`translate(${P(c)}) rotate(${ang.toFixed(1)}) translate(0 ${o})`}>
          <ellipse rx={30} ry={8} stroke={ROPE_DK} strokeWidth={8} />
          <ellipse rx={30} ry={8} stroke={ROPE} strokeWidth={4.5} />
        </g>
      ))}
      <path d={tail} stroke={ROPE_DK} strokeWidth={8} />
      <path d={tail} stroke={ROPE} strokeWidth={4.5} />
    </g>
  );
};

// ================================================================ drawing
const hx = (c: string): [number, number, number] => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255) as [number, number, number];
const lumM = (c: [number, number, number], gain: number) =>
  [0, 1, 2].map((k) => `${(c[k] * 0.3 * gain).toFixed(3)} ${(c[k] * 0.59 * gain).toFixed(3)} ${(c[k] * 0.11 * gain).toFixed(3)} 0 0`).join(" ") + " 0 0 0 1 0";
const CastDefs: React.FC = () => (
  <defs>
    <filter id="slc-grey" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
      <feColorMatrix type="matrix" values={lumM(hx(GREY), 1.08)} />
    </filter>
  </defs>
);
const RoofShadow: React.FC<{ f: FigG }> = ({ f }) => {
  const J = figJoints(f), lift = CITY.roofY - Math.max(J.footN[1], J.footF[1]), op = 0.5 * clamp(1 - lift / 120);
  return op > 0.02 ? <ellipse cx={J.hip[0]} cy={CITY.roofY + 2} rx={52} ry={6} fill="#000" opacity={op} filter="url(#sdf-shadow)" /> : null;
};
/** draw order back -> front by depth row (dy) */
const ORDER = [0, 1, 2, 3].sort((a, b) => DY[a] - DY[b]);

/** every figure + held props (shovels / ropes / hammer ...) */
export const Cast: React.FC<{ t: number }> = ({ t }) => {
  t = wrapT(t);
  const hero = heroFig(t), mk = [0, 1, 2, 3].map((i) => mockFig(i, t)), kn = knots(t, hero);
  const noose = nooseAt(t, mk[NI], hero);
  const ropes: (Rope | null)[] = mk.map((f, i) => {
    if (!present(i, t)) return null;
    const hand = ropeHand(f, t);
    if (i === 2 && t < 96) return null;
    let end: V;
    if (i === NI) {
      if (t >= 600) end = [hand[0] - 210, GY + DY[i] - 2]; // the loose noose rope trails off to the left, clear of the others
      else if (!noose) return null;
      else end = noose.c;
    } else end = kn[i];
    const wrapped = t >= 312 && t < FIRE;
    return { pts: wrapped ? [hand, wrapPt(i), end] : [hand, end], sag: sagOf(i, t) };
  });
  const F = t < POUCH_OFF && hero ? torsoFrame(hero) : null;
  const heroTilt = hero ? (Math.atan2(figJoints(hero).head[1] - figJoints(hero).neck[1], figJoints(hero).head[0] - figJoints(hero).neck[0]) * 180) / Math.PI + 90 : 0;
  const mockG = (i: number) => {
    if (!present(i, t)) return null;
    const r = ropes[i];
    return (
      <g key={`m${i}`}>
        <ShadowSD f={mk[i]} />
        <g filter="url(#slc-grey)"><FigureSD f={mk[i]} /></g>
        <Mud f={mk[i]} t={t} i={i} />
        {t >= 600 && <Coils f={mk[i]} i={i} />}
        {t >= 600 && i === NI && <NooseLoop c={figJoints(mk[i]).neck} open={1} tilt={0} />}
        {r && <RopeG r={r} t={t} i={i} />}
      </g>
    );
  };
  return (
    <g>
      <CastDefs />
      <Grooves t={t} />
      <HeelRidges t={t} />
      {ORDER.filter((i) => DY[i] < 0).map(mockG)}
      <MudHole t={t} />
      <Stake t={t} />
      {hero && (
        <g>
          {t < FIRE ? <ShadowSD f={hero} /> : t >= LAND_T - 2 ? <RoofShadow f={hero} /> : null}
          {F && <PouchWorn F={F} />}
          <FigureSD f={F ? { ...hero, ballNode: <Straps F={F} /> } : hero} />
        </g>
      )}
      {noose && t < 600 && <NooseLoop c={noose.c} open={noose.open} tilt={t >= N_T1 && t < 366 ? heroTilt : 0} />}
      {heroSprays(t, hero)}
      {ORDER.filter((i) => DY[i] >= 0).map(mockG)}
      {[0, 1, 2, 3].map((i) => <Spray key={`fp${i}`} x={mk[i].x + 60} y={GY + DY[i]} t={t} t0={FIRE + 5 + 2 * i} dir={1} seed={50 + i} n={9} />)}
      {ropes.map((r, i) => (r ? <Label key={`l${i}`} r={r} t={t} i={i} /> : null))}
    </g>
  );
};
/** heads (world) for the HUD bubbles: hero and the puller who speaks ("GET BACK." = the noose thrower 206-250); null when not visible */
export const heads = (t: number): { hero: { x: number; y: number; r: number } | null; speaker: { x: number; y: number; r: number } | null } => {
  t = wrapT(t);
  const h = heroFig(t);
  return { hero: h ? headOf(h) : null, speaker: t >= 206 && t < 250 ? headOf(mockFig(NI, t)) : null };
};
