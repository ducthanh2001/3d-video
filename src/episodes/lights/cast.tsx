// LIGHTS. CAST agent. The white hero (hammering the boat at HERO.x, his GOLD glow) + 3 grey mockers (A, B, C = the speaker).
// Pure function of t. Bodies = rig phases (play/mixSt) blended in joint-angle space; hand targets given in WORLD px and
// converted to root-local. FigureSD ignores tone, so the mockers are drawn white and wrapped in a per-frame grey/brightness
// filter (lit by the remaining lamps, then only by HIS glow, warm on the side facing him). Figures standing BEHIND the
// bench (depth ~1) are clipped by the bench rect (BENCH.x0..x1, below BENCH.top) so the bench hides their legs.
// MOCKER PLAN (OFFS): A = lamps 2@4, 0@72, 1@132, 3@188 (behind the hero), 4@285 (behind the bench), trips ~402 · B = 9@40, 8@160,
// 5@244 (behind the bench), bumps C at 412, pulls lamp 4 back ON at 585 · C = 7@102, 6@216, blows the candle at 262 (speaker).
import React from "react";
import { V, clamp, ease, hash, lerp, lerpV } from "../../kit/core";
import { FigG, FigureSD, ShadowSD, headOf } from "./figs";
import { AR, G_WALK, Gait, H, P_STARTLE, Ph, PoseX, St, elb, figJoints, finalize, mover, play, shOf, sm } from "./rig";
import { BENCH, CANDLE, CHAIN_Y, FIG_S, FLOOR_Y, GOLD, HERO, ON_AGAIN, darknessAt, glowAt, u } from "./tl";

const S = FIG_S;
const dirOf = (flip: boolean) => (flip ? -1 : 1);
const sOf = (depth: number) => S * (1 - 0.08 * depth);
const yOf = (depth: number) => FLOOR_Y - 30 * depth;
/** world point -> root-local (facing frame) of a figure at x / flip / depth */
const toLocal = (x: number, flip: boolean, depth: number, w: V): V => [(dirOf(flip) * (w[0] - x)) / sOf(depth), (w[1] - yOf(depth)) / sOf(depth)];
/** world point -> shoulder-relative hand target */
const handTo = (p: PoseX, x: number, flip: boolean, depth: number, w: V): V => { const l = toLocal(x, flip, depth, w), sh = shOf(p); return [l[0] - sh[0], l[1] - sh[1]]; };
const ST = (x: number, flip: boolean, depth: number, pf: (t: number) => PoseX) => (t: number): St => ({ x, pose: pf(t), flip, depth });

// ---------------------------------------------------------------- mocker poses
const REST_N: V = [8, AR - 8], REST_F: V = [-6, AR - 8];
/** reach up, grip the chain end (CHAIN_Y), yank it down exactly at P, release */
const PULL = (x: number, flip: boolean, depth: number, P: number, cx: number) => (t: number): PoseX => {
  const reach = sm(P - 14, P - 6, t) * (1 - sm(P + 5, P + 15, t));
  const yank = ease.in(clamp((t - (P - 2)) / 2)), dip = 12 * yank * (1 - sm(P + 3, P + 12, t));
  const p: PoseX = { hip: [0, -H + 2 + dip - 4 * (reach - yank)], lean: -5 + 9 * yank * (1 - sm(P + 3, P + 12, t)), head: -34 * reach + 6 * yank, hN: REST_N,
    hF: [-10, AR - 14], fN: [16, 0], fF: [-16, 0], elbow: 1 };
  const tg = handTo(p, x, flip, depth, [cx, CHAIN_Y - 6 + 44 * yank]);
  const raise = ease.inOut(reach);
  return elb({ ...p, hN: lerpV(REST_N, tg, raise) }, lerpV([-6, 66], [30, -8], raise), [-14, 60]);
};
/** laughing at him: rocking back, a hand on the belly, the other pointing (point = 1) or on the belly too */
const LAUGH = (seed: number, point = 0) => (t: number): PoseX => {
  const b = Math.abs(Math.sin(t * 0.42 + seed)), r = Math.sin(t * 0.07 + seed * 2);
  const hN: V = point ? [AR * 0.93, -18 - 10 * b] : [30, 86 - 4 * b];
  return elb({ hip: [-3, -H + 3 + 3 * b], lean: -9 - 7 * b + 6 * Math.max(0, r), head: -16 - 12 * b, hN, hF: [24, 90 - 4 * b],
    fN: [17, 0], fF: [-18, 0], elbow: 1 }, point ? [60, -6] : [-16, 52], [-18, 54]);
};
/** C leans over the bench end and blows out the candle at CANDLE.out */
const BLOW = (x: number) => (t: number): PoseX => {
  const inh = sm(250, 256, t) * (1 - sm(256, 259, t)), bl = sm(257, 261, t) * (1 - sm(266, 274, t));
  const p: PoseX = { hip: [-12, -H + 10], lean: 40 + 9 * bl - 6 * inh, head: 14 + 14 * bl - 10 * inh, hN: REST_N, hF: REST_F, fN: [22, 0], fF: [-20, 0], elbow: 1 };
  return elb({ ...p, hN: handTo(p, x, true, 0, [BENCH.x1 - 6, BENCH.top - 3]), hF: handTo(p, x, true, 0, [BENCH.x1 + 8, BENCH.top - 3]) }, [-10, 55], [-14, 56]);
};
/** palms out to his warmth */
const PALMS = (seed: number) => (t: number): PoseX => {
  const b = Math.sin(t * 0.09 + seed);
  return elb({ hip: [2, -H + 3 + b], lean: 8 + b, head: 6 + 2 * Math.sin(t * 0.05 + seed), hN: [AR * 0.82, -8 + 3 * b], hF: [AR * 0.76, 4 + 3 * b],
    fN: [18, 0], fF: [-16, 0], elbow: 1 }, [44, 40], [40, 46]);
};
const G_GROPE: Gait = { L: 34, duty: 0.66, lift: 8, bob: 1.5, lean: 3, head: 6, arm: 0, bend: 0 };
/** blind: arms out in front, feeling the air */
const GROPE = (seed: number) => (t: number, p: PoseX): PoseX =>
  elb({ ...p, lean: 2 + 3 * Math.sin(t * 0.11 + seed), head: 4 + 12 * Math.sin(t * 0.07 + seed), hN: [AR * 0.9, -16 + 10 * Math.sin(t * 0.21 + seed)],
    hF: [AR * 0.82, 0 + 10 * Math.sin(t * 0.17 + seed + 1)], elbow: 1 }, [50, 30], [46, 34]);
/** A, blind, trips mid-grope (~400-404): pitches forward, arms flail up, catches himself */
const TRIP = (t: number, p: PoseX): PoseX => {
  const g = GROPE(2)(t, p), k = sm(397, 404, t) * (1 - sm(409, 422, t)), w = Math.sin(t * 0.9);
  return elb({ ...g, lean: g.lean + 30 * k, head: g.head + 18 * k, hip: [g.hip[0], g.hip[1] + 10 * k],
    hN: lerpV(g.hN, [44 + 20 * w, -108], k), hF: lerpV(g.hF, [-30 - 16 * w, -98], k) }, lerpV([50, 30], [50, -40], k), lerpV([46, 34], [-30, -40], k));
};
const SHUFFLE = (seed: number) => (t: number, p: PoseX): PoseX => ({ ...PALMS(seed)(t), hip: [2, p.hip[1] + 2], fN: p.fN, fF: p.fF });
const recoil = (t0: number, x0: number, x1: number, flip: boolean, depth = 0) => (t: number): St =>
  ({ x: lerp(x0, x1, ease.out(u(t, t0, t0 + 10))), pose: P_STARTLE(t), flip, depth });
const dep = (a: number, b: number, t0: number, t1: number) => (t: number) => lerp(a, b, sm(t0, t1, t));
const io = ease.inOut;

const A_PH: Ph[] = [
  [-40, ST(278, false, 0, PULL(278, false, 0, 4, 300))],
  [12, ST(278, false, 0, LAUGH(1)), 6],
  [24, mover(24, 60, 278, 102, G_WALK, true, S), 7],
  [60, ST(102, true, 0, PULL(102, true, 0, 72, 80)), 5],
  [82, ST(102, false, 0, LAUGH(2, 1)), 9],
  [98, mover(98, 120, 102, 168, G_WALK, false, S), 6],
  [120, ST(168, false, 0, PULL(168, false, 0, 132, 190)), 4],
  [140, mover(140, 176, 168, 388, G_WALK, false, S, io, 0, undefined, dep(0, 1, 140, 176)), 5],
  [176, ST(388, false, 1, PULL(388, false, 1, 188, 410)), 4],
  [198, ST(388, false, 1, LAUGH(3, 1)), 7],
  [228, mover(228, 268, 388, 498, G_WALK, false, S, io, 0, undefined, () => 1), 6],
  [268, ST(498, false, 1, PULL(498, false, 1, 285, 520)), 4],
  [298, mover(300, 385, 498, 340, G_GROPE, true, S, io, 0, GROPE(1), dep(1, 0.5, 300, 385)), 10],
  [388, mover(390, 426, 340, 262, G_GROPE, true, S, io, 0, TRIP, () => 0.5), 4],
  [430, mover(434, 492, 262, 322, G_GROPE, false, S, io, 0, SHUFFLE(3), () => 0.5), 12],
  [492, ST(322, false, 0.5, PALMS(3)), 8],
];
const B_PH: Ph[] = [
  [-40, mover(-22, 28, 960, 1048, G_WALK, false, S)],
  [28, ST(1048, false, 0, PULL(1048, false, 0, 40, 1070)), 4],
  [52, ST(1048, true, 0, LAUGH(5, 1)), 9],
  [120, mover(120, 146, 1048, 982, G_WALK, true, S), 6],
  [146, ST(982, true, 0, PULL(982, true, 0, 160, 960)), 4],
  [172, ST(982, true, 0, LAUGH(6)), 6],
  [188, mover(188, 230, 982, 652, G_WALK, true, S, io, 0, undefined, dep(0, 1, 188, 230)), 6],
  [230, ST(652, true, 1, PULL(652, true, 1, 244, 630)), 4],
  [256, ST(652, true, 1, LAUGH(7)), 7],
  [298, mover(300, 385, 652, 690, G_GROPE, false, S, io, 0, GROPE(4), dep(1, 0.6, 300, 385)), 10],
  [388, mover(388, 412, 690, 760, G_GROPE, false, S, io, 0, GROPE(5), dep(0.6, 0, 388, 412)), 4],
  [412, recoil(412, 760, 735, false), 2],
  [428, mover(430, 500, 735, 560, G_GROPE, true, S, io, 0, SHUFFLE(6), dep(0, 1, 430, 500)), 8],
  [500, ST(560, true, 1, PALMS(6)), 8],
  [566, ST(560, true, 1, PULL(560, true, 1, ON_AGAIN, 520)), 6],
];
const BLOW_X = 772;
const C_PH: Ph[] = [
  [-40, ST(905, true, 0, LAUGH(9))],
  [80, mover(80, 92, 905, 872, G_WALK, true, S), 5],
  [92, ST(872, true, 0, PULL(872, true, 0, 102, 850)), 3],
  [116, ST(872, true, 0, LAUGH(10, 1)), 7],
  [124, mover(124, 142, 872, 800, G_WALK, true, S), 6],
  [142, ST(800, true, 0, LAUGH(13, 1)), 6],
  [191, mover(191, 203, 800, 762, G_WALK, true, S), 5],
  [203, ST(762, true, 0, PULL(762, true, 0, 216, 740)), 3],
  [228, ST(762, true, 0, LAUGH(11, 1)), 6],
  [238, mover(238, 246, 762, BLOW_X, G_WALK, true, S), 4],
  [244, ST(BLOW_X, true, 0, BLOW(BLOW_X)), 8],
  [270, ST(BLOW_X, true, 0, LAUGH(12, 1)), 9],
  [298, mover(300, 385, BLOW_X, 856, G_GROPE, false, S, io, 0, GROPE(7)), 10],
  [388, mover(390, 412, 856, 860, G_GROPE, true, S, io, 0, GROPE(8)), 8],
  [412, recoil(412, 860, 885, true), 2],
  [428, mover(432, 492, 885, 735, G_GROPE, true, S, io, 0, SHUFFLE(9)), 8],
  [492, ST(735, true, 0, PALMS(9)), 8],
];
type MockId = "A" | "B" | "C";
const PHASES: Record<MockId, Ph[]> = { A: A_PH, B: B_PH, C: C_PH };
const mockFig = (m: MockId, t: number): FigG => {
  const st = play(t, PHASES[m], S), f = finalize("man", st, 0, 0) as FigG;
  return { ...f, gdy: -30 * (st.depth ?? 0), tone: "grey" };
};
const depthOf = (f: FigG) => -(f.gdy ?? 0) / 30;

// ---------------------------------------------------------------- the hero
const IMPACT: V = [548, 1302];  // hand at the strike (hammer face hits the boat at STRIKE)
const TOP: V = [488, 1186];     // hand at the top of the swing (beside his head)
const STRIKE: V = [592, 1325];
const BOAT_HAND: V = [536, 1345]; // far hand steadying the boat
const LH = 46, HEAD_L = 28, HEAD_T = 12; // hammer: handle length, head length / thickness (world px)
const LAST = 360;
/** 0 = at the impact, 1 = raised; strikes on t % 15 === 0 */
const swingK = (t: number) => {
  const c = ((t % 15) + 15) % 15;
  if (c < 2) return 0.12 * (c / 2);
  if (c < 10) return 0.12 + 0.88 * ease.inOut((c - 2) / 8);
  if (c < 12) return 1;
  return 1 - ease.in((c - 12) / 3);
};
const heroSh = (p: PoseX): V => { const sh = shOf(p); return [HERO.x + S * sh[0], FLOOR_Y + S * sh[1]]; };
const polar = (a: V, b: V, k: number): V => {
  const la = Math.hypot(a[0], a[1]), lb = Math.hypot(b[0], b[1]), aa = Math.atan2(a[1], a[0]), ab = Math.atan2(b[1], b[0]);
  const r = lerp(la, lb, k), g = lerp(aa, ab, k);
  return [r * Math.cos(g), r * Math.sin(g)];
};
type HeroR = { f: FigG; ham: { hand: V; a: number } };
const heroAt = (t: number): HeroR => {
  t = ((t % 600) + 600) % 600;
  const b = Math.sin(t * 0.09);
  let k: number, look = 22, lean: number, hip: V, handW: V, a: number, farW: V = BOAT_HAND;
  if (t <= LAST) {
    k = swingK(t);
    lean = 16 + 5 * (1 - k); hip = [10, -H + 4 + 4 * (1 - k)];
    const p0: PoseX = { hip, lean, head: 0, hN: [0, 0], hF: [0, 0], fN: [24, 0], fF: [-22, 0] }, sh = heroSh(p0);
    const r = polar([IMPACT[0] - sh[0], IMPACT[1] - sh[1]], [TOP[0] - sh[0], TOP[1] - sh[1]], k);
    handW = [sh[0] + r[0], sh[1] + r[1]]; a = lerp(12, -105, k);
    look = 22 - 6 * k;
  } else {
    // finished: lift the hammer away, lower it to his side, look at the boat; 430+: look up at them
    const up = sm(LAST, LAST + 14, t), down = sm(LAST + 14, LAST + 34, t);
    lean = lerp(21, 8, up) - 2 * sm(430, 470, t); hip = [lerp(10, 4, up), -H + 2 + b];
    const p0: PoseX = { hip, lean, head: 0, hN: [0, 0], hF: [0, 0], fN: [24, 0], fF: [-22, 0] }, sh = heroSh(p0);
    const lift: V = [sh[0] + 48, sh[1] - 22], side: V = [sh[0] + 14, sh[1] + 104];
    handW = lerpV(lerpV(IMPACT, lift, up), side, down); a = lerp(lerp(12, -40, up), 92, down);
    look = lerp(22, 30, up) - 48 * sm(432, 462, t) + 4 * Math.sin(t * 0.05) * sm(462, 480, t) + 26 * sm(ON_AGAIN, ON_AGAIN + 10, t);
    farW = lerpV(BOAT_HAND, [BOAT_HAND[0] - 2, BOAT_HAND[1] - 4], sm(430, 470, t));
    k = 0;
  }
  const p: PoseX = { hip, lean, head: look, hN: [0, 0], hF: [0, 0], fN: [24, 0], fF: [-22, 0], elbow: 1 };
  const hN = handTo(p, HERO.x, false, 0, handW), hF = handTo(p, HERO.x, false, 0, farW);
  const pose = elb({ ...p, hN, hF }, lerpV([18, 64], [54, -6], t <= LAST ? k : 0), [10, 66]);
  const f = finalize("man", { x: HERO.x, pose, flip: false, depth: 0 }, 0, 1) as FigG;
  return { f, ham: { hand: figJoints(f).handN, a } };
};

const Hammer: React.FC<{ hand: V; a: number }> = ({ hand, a }) => {
  const r = (a * Math.PI) / 180, d: V = [Math.cos(r), Math.sin(r)], n: V = [-d[1], d[0]];
  const s: V = [hand[0] - d[0] * 8, hand[1] - d[1] * 8], e: V = [hand[0] + d[0] * LH, hand[1] + d[1] * LH];
  const c = (k: number, m: number): string => `${(e[0] + n[0] * k + d[0] * m).toFixed(1)} ${(e[1] + n[1] * k + d[1] * m).toFixed(1)}`;
  const h = HEAD_L / 2, w = HEAD_T / 2;
  return (
    <g>
      <path d={`M${s[0].toFixed(1)} ${s[1].toFixed(1)} L${e[0].toFixed(1)} ${e[1].toFixed(1)}`} stroke="#3a2a1c" strokeWidth={7} strokeLinecap="round" />
      <path d={`M${s[0].toFixed(1)} ${s[1].toFixed(1)} L${e[0].toFixed(1)} ${e[1].toFixed(1)}`} stroke="#9a7650" strokeWidth={4.2} strokeLinecap="round" />
      <path d={`M${c(-h, -w)} L${c(h + 2, -w)} L${c(h + 2, w)} L${c(-h, w)} Z`} fill="#3b3f47" stroke="#121317" strokeWidth={2} strokeLinejoin="round" />
      <path d={`M${c(-h + 2, -w + 2)} L${c(h, -w + 2)}`} stroke="#9aa1ab" strokeWidth={1.6} opacity={0.8} />
    </g>
  );
};
/** wood chips + a tiny flash on every strike (t % 15 === 0, up to the last strike) */
const Chips: React.FC<{ t: number; op: number }> = ({ t, op }) => {
  if (t > LAST + 10 || t < 0) return null;
  const n = Math.floor(t / 15), age = t - n * 15;
  if (age > 9) return null;
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 5; i++) {
    const h1 = hash(n * 13 + i), h2 = hash(n * 29 + i * 7 + 3), h3 = hash(n * 7 + i * 3 + 11);
    const vx = (h1 - 0.35) * 7, vy = -2.5 - 4.5 * h2, x = STRIKE[0] + vx * age, y = STRIKE[1] - 2 + vy * age + 0.42 * age * age;
    const sz = 2.5 + 3 * h3;
    out.push(<rect key={i} x={x - sz / 2} y={y - sz / 3} width={sz} height={sz * 0.6} fill="#e3cfa8" opacity={op * (1 - age / 10)}
      transform={`rotate(${(age * 40 * (h1 - 0.5) + h3 * 180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})`} />);
  }
  return (
    <g>
      {age < 2 && <path d={`M${STRIKE[0] - 9} ${STRIKE[1] - 4} L${STRIKE[0] + 9} ${STRIKE[1] - 4} M${STRIKE[0]} ${STRIKE[1] - 13} L${STRIKE[0]} ${STRIKE[1] + 3}`}
        stroke="#fff6dc" strokeWidth={2.4} strokeLinecap="round" opacity={op * (1 - age / 2) * 0.9} />}
      {out}
    </g>
  );
};

// ---------------------------------------------------------------- light levels
const HERO_CHEST: V = [HERO.x + 18, 1262];
/** the hall's lamp light on figures (1 = all lamps on) */
const ambAt = (t: number) => (t >= ON_AGAIN ? lerp(0.25, 1, u(t, ON_AGAIN, ON_AGAIN + 3)) : t >= 285 ? 0.11 : 1 - 0.85 * (darknessAt(t) / 100));
/** how much of HIS glow reaches a world point */
const glowOn = (t: number, p: V) => {
  const d = Math.hypot(p[0] - HERO_CHEST[0], p[1] - HERO_CHEST[1]);
  const ramp = t < 300 ? 0 : t < ON_AGAIN ? sm(318, 395, t) : 1;
  return (glowAt(t) * ramp) / (1 + (d / 320) ** 2);
};
const heroBright = (t: number) => {
  if (t >= ON_AGAIN) return 1;
  const base = t >= 285 ? 0.36 : 1 - 0.55 * (darknessAt(t) / 100);
  return base + (t >= 300 ? 0.8 * glowAt(t) : 0);
};
type C3 = [number, number, number];
const lum = (c: C3, gain: number) =>
  [0, 1, 2].map((i) => `${(c[i] * 0.3 * gain).toFixed(3)} ${(c[i] * 0.59 * gain).toFixed(3)} ${(c[i] * 0.11 * gain).toFixed(3)} 0 0`).join(" ") + " 0 0 0 1 0";
const mixC3 = (a: C3, b: C3, k: number): C3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const GREYC: C3 = [0.6, 0.62, 0.66], WARMC: C3 = [1.05, 0.8, 0.46];
/** grey mocker, brightness `gain`, tinted warm by `warm` (his light) + a gold rim on the side facing him (dx > 0 = left edges) */
const MockFilter: React.FC<{ id: string; gain: number; warm: number; rim: number; dx: number }> = ({ id, gain, warm, rim, dx }) => (
  <filter id={id} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
    <feColorMatrix in="SourceGraphic" type="matrix" values={lum(mixC3(GREYC, WARMC, warm), gain)} result="base" />
    <feOffset in="SourceAlpha" dx={dx.toFixed(1)} dy={-1} result="shf" />
    <feComposite in="SourceAlpha" in2="shf" operator="out" result="edge" />
    <feGaussianBlur in="edge" stdDeviation={1.8} result="eb" />
    <feFlood floodColor={GOLD} floodOpacity={rim.toFixed(3)} />
    <feComposite in2="eb" operator="in" result="r0" />
    <feComposite in="r0" in2="SourceAlpha" operator="in" result="rim" />
    <feMerge><feMergeNode in="base" /><feMergeNode in="rim" /></feMerge>
  </filter>
);
/** the hero: dims with the dark, tinted toward warm white-gold with his glow; a soft gold outer glow + a rim on his back side */
const HeroFilter: React.FC<{ id: string; t: number }> = ({ id, t }) => {
  const g = glowAt(t), gb = heroBright(t), w = clamp((g - 0.25) / 0.75) * (t >= 300 ? 1 : 0);
  const cr = lerp(1, 1.12, w), cg = lerp(1, 0.94, w), cb = lerp(1, 0.66, w);
  const m = `${(gb * cr).toFixed(3)} 0 0 0 ${(0.06 * w).toFixed(3)} 0 ${(gb * cg).toFixed(3)} 0 0 ${(0.04 * w).toFixed(3)} 0 0 ${(gb * cb).toFixed(3)} 0 0 0 0 0 1 0`;
  const gop = clamp(g * 1.1), rop = clamp(0.25 + g * 1.4) * (t >= ON_AGAIN ? glowAt(t) : 1);
  return (
    <filter id={id} x="-80%" y="-40%" width="260%" height="180%" colorInterpolationFilters="sRGB">
      <feColorMatrix in="SourceGraphic" type="matrix" values={m} result="tint" />
      <feMorphology in="SourceAlpha" operator="dilate" radius={(1 + 5 * g).toFixed(2)} result="dil" />
      <feGaussianBlur in="dil" stdDeviation={(3 + 10 * g).toFixed(2)} result="blr" />
      <feOffset in="blr" dx={(-5 * (1 - g)).toFixed(2)} dy={0} result="blo" />
      <feFlood floodColor={GOLD} floodOpacity={gop.toFixed(3)} />
      <feComposite in2="blo" operator="in" result="glow" />
      <feOffset in="SourceAlpha" dx={5} dy={-1} result="shf" />
      <feComposite in="SourceAlpha" in2="shf" operator="out" result="edge" />
      <feGaussianBlur in="edge" stdDeviation={2} result="eb" />
      <feFlood floodColor="#ffd36a" floodOpacity={rop.toFixed(3)} />
      <feComposite in2="eb" operator="in" result="rim0" />
      <feComposite in="rim0" in2="SourceAlpha" operator="in" result="rim" />
      <feMerge><feMergeNode in="glow" /><feMergeNode in="tint" /><feMergeNode in="rim" /></feMerge>
    </filter>
  );
};

// ---------------------------------------------------------------- render
export const Cast: React.FC<{ t: number }> = ({ t }) => {
  const H0 = heroAt(t), hero = H0.f, hj = figJoints(hero);
  const g = glowAt(t), amb = ambAt(t);
  const ms = (["A", "B", "C"] as MockId[]).map((m) => ({ m, f: mockFig(m, t) })).sort((a, b) => depthOf(b.f) - depthOf(a.f));
  const chest: V = lerpV(hj.hip, hj.shoulder, 0.6);
  const haloR = 70 + 250 * g, haloOp = 0.9 * Math.pow(g, 1.35);
  const benchClip = `M-600 -600 H2000 V3000 H-600 Z M${BENCH.x0} ${BENCH.top} V${FLOOR_Y + 40} H${BENCH.x1} V${BENCH.top} Z`;
  const mock = (m: MockId, f: FigG) => {
    const J = figJoints(f), lit = glowOn(t, lerpV(J.hip, J.shoulder, 0.5)), dk = clamp((0.6 - amb) / 0.4), gain = clamp(amb + 0.85 * lit * dk, 0, 1);
    const warm = 0.45 * clamp(lit * 1.5) * dk, rim = clamp(lit * 1.8), dx = 6 * (Math.sign(J.hip[0] - HERO_CHEST[0]) || 1);
    const behind = depthOf(f) > 0.45;
    return (
      <g key={m} clipPath={behind ? "url(#lt-cast-bench)" : undefined}>
        <MockFilter id={`lt-cast-m${m}`} gain={gain} warm={warm} rim={rim} dx={dx} />
        {amb > 0.3 && <g opacity={clamp((amb - 0.3) / 0.7)}><ShadowSD f={f} /></g>}
        <g filter={`url(#lt-cast-m${m})`}><FigureSD f={f} /></g>
      </g>
    );
  };
  const back = ms.filter((x) => depthOf(x.f) > 0.05), front = ms.filter((x) => depthOf(x.f) <= 0.05);
  // C's breath on the candle
  const bl = sm(257, 260, t) * (1 - sm(263, 268, t));
  let breathG: React.ReactNode = null;
  if (bl > 0.01) {
    const c = headOf(mockFig("C", t)), m0: V = [c.x - c.r * 0.9, c.y + c.r * 0.5], m1: V = [CANDLE.x + 4, CANDLE.y - 26];
    breathG = (
      <g fill="none" stroke="#c9ccd2" strokeLinecap="round" opacity={0.55 * bl * clamp(amb * 2.5)}>
        {[-6, 0, 6].map((o, i) => <path key={i} d={`M${m0[0]} ${m0[1] + o} Q${(m0[0] + m1[0]) / 2 + 6} ${(m0[1] + m1[1]) / 2 + o - 8} ${m1[0] + o * 0.6} ${m1[1] + o * 0.5}`} strokeWidth={2} strokeDasharray="7 6" strokeDashoffset={-t * 6} />)}
      </g>
    );
  }
  return (
    <g>
      <defs>
        <clipPath id="lt-cast-bench"><path d={benchClip} clipRule="evenodd" /></clipPath>
        <radialGradient id="lt-cast-halo">
          <stop offset="0" stopColor="#fff1c4" stopOpacity={1} />
          <stop offset="0.18" stopColor={GOLD} stopOpacity={0.7} />
          <stop offset="0.45" stopColor={GOLD} stopOpacity={0.28} />
          <stop offset="0.72" stopColor={GOLD} stopOpacity={0.08} />
          <stop offset="1" stopColor={GOLD} stopOpacity={0} />
        </radialGradient>
        <HeroFilter id="lt-cast-hero" t={t} />
      </defs>
      {haloOp > 0.005 && <ellipse cx={chest[0] - 6} cy={chest[1]} rx={haloR} ry={haloR * 1.15} fill="url(#lt-cast-halo)" opacity={haloOp} style={{ mixBlendMode: "screen" }} />}
      {back.map((x) => mock(x.m, x.f))}
      <g filter="url(#lt-cast-hero)">
        <ShadowSD f={hero} />
        <FigureSD f={hero} />
        <Hammer hand={H0.ham.hand} a={H0.ham.a} />
      </g>
      <Chips t={t} op={clamp(0.45 + 0.55 * Math.max(amb, g))} />
      {front.map((x) => mock(x.m, x.f))}
      {breathG}
    </g>
  );
};

/** heads (world) for the HUD bubbles: hero and the mocker who speaks; null when not visible */
export const heads = (t: number): { hero: { x: number; y: number; r: number } | null; speaker: { x: number; y: number; r: number } | null } => {
  const hero = headOf(heroAt(t).f);
  const speaker = t >= 244 && t < 290 ? headOf(mockFig("C", t)) : null;
  return { hero, speaker };
};
