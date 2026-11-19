// Scene 3 (chairs) of "Your doubters are your future audience." (SCRIPT-doubters-audience.md v3). Local t 0..151, flip at 76.
// "They called it a hobby." / "Now they buy it."
//
// A (0-76) the garage, one 2-D world under one camera:
//   0-10  extreme close-up: a hand plane runs along a chair seat, a shaving curls up out of its mouth and flies off.
//   10-30 fast pull-back (log zoom 5 -> 0.86): YOU (white) planing at a bench under a bare bulb in a small garage at night;
//         the four doubters in the yard at the open side door, laughing doubled over and pointing; "HOBBY!" pops at 27.
//   37-49 he puts the plane down, steps to the chair on the bench, picks up the hammer; 49-76 nails the seat (strikes 54.8,
//         62.8, 69.3, 75.3; time-lapse ghosts from 57). CHAIRS 1 -> 40 (52) -> 500 (68): towers of nested chairs rise in the
//         garage and then out across the yard while the camera keeps pulling out (44-74, z 0.87 -> 0.46).
// B (76-151) one 3-D night city (ground y = 0, facades face the camera, units = figure units) seen by one pinhole camera:
//   76    hard cut: CAP walks out of the bright YOU & CO. shop hugging a wooden chair with "YOU & CO." carved on the backrest,
//         receipt held up, bouncy proud walk; small shake, gold rings.
//   84-148 ONE continuous zoom-out (log distance 680 -> 12500, crane up and tilt down 0 -> 34 deg): the street -> the
//         neighbourhood -> the whole city from high above. Every lit window in the city shows the same chair.
// Sound cues: plane strokes 0/11/27, "HOBBY!" + laugh 27, hammer 54.8/62.8/69.3/75.3, counter 52/68, cut + ka-ching 76-77,
// whoosh 84 (long rise to 148), city shimmer 130+.
import React from "react";
import { V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { BONE, HIP_H, Hero, Pose, STRIDE, mixPose, solvePose, walk } from "../../kit/hero";
import { Glow } from "../../kit/fx";
import { reach } from "../pressure/Frames3";
import { SANS } from "../samehours/StyleFrames";
import { Bubble, Count, DOUBTER_S, Doubter, DoubterKind, GOLD, INK, Rings, YOU_LOOK, bump, cam, rnd, rollAt, shake } from "./common";

const H = HIP_H, AR = BONE.uArm + BONE.fArm;
const WOOD = "#9a6434", WOOD_D = "#6e4422", WOOD_L = "#c88f52";
const FLIP = 76;

// ================================================================ shared drawing: the chair
/** side-view chair as one path (faces +x; origin = ground under the seat centre) */
const sideChairD = (x: number, y: number, s: number, flip = false): string => {
  const k = flip ? -1 : 1;
  const poly = (pts: number[]) => {
    let d = "M";
    for (let i = 0; i < pts.length; i += 2) d += `${(x + k * pts[i] * s).toFixed(1)} ${(y + pts[i + 1] * s).toFixed(1)}${i + 2 < pts.length ? "L" : "Z"}`;
    return d;
  };
  return (
    poly([-60, 0, -52, -90, -66, -232, -56, -234, -42, -90, -50, 0]) + // back leg running up into the raked post
    poly([-70, -238, -52, -238, -50, -204, -66, -202]) + // top rail end
    poly([-62, -170, -48, -170, -47, -150, -60, -150]) + // splat end
    poly([40, -88, 50, -88, 57, 0, 47, 0]) + // front leg, splayed
    poly([-58, -101, 56, -101, 56, -88, -58, -88]) + // seat
    poly([-52, -42, 52, -42, 52, -35, -52, -35]) // stretcher
  );
};
/** front-view chair (origin = seat centre, top of the seat); the hero object of the flip */
const ChairFront: React.FC<{ x: number; y: number; s: number; label?: boolean }> = ({ x, y, s, label = true }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinejoin="round">
    <rect x={-46} y={10} width={8} height={88} fill={WOOD_D} stroke={INK} strokeWidth={2.5} />
    <rect x={38} y={10} width={8} height={88} fill={WOOD_D} stroke={INK} strokeWidth={2.5} />
    <path d="M-64 0 L-58 -124 L-48 -124 L-52 0 Z" fill={WOOD} stroke={INK} strokeWidth={3} />
    <path d="M64 0 L58 -124 L48 -124 L52 0 Z" fill={WOOD} stroke={INK} strokeWidth={3} />
    <path d="M-70 -112 Q0 -152 70 -112 L70 -97 Q0 -136 -70 -97 Z" fill={WOOD_L} stroke={INK} strokeWidth={3} />
    <rect x={-47} y={-94} width={94} height={50} rx={6} fill={WOOD} stroke={INK} strokeWidth={3} />
    <rect x={-41} y={-89} width={82} height={40} rx={4} fill="none" stroke={WOOD_D} strokeWidth={2} />
    {label && <text x={0} y={-63} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={15.5} fill={GOLD} stroke="#3a2008" strokeWidth={2.2} paintOrder="stroke">YOU & CO.</text>}
    <path d="M-70 -2 L70 -2 L63 -13 L-63 -13 Z" fill={WOOD_L} stroke={INK} strokeWidth={2.5} />
    <rect x={-72} y={-2} width={144} height={14} rx={3} fill={WOOD} stroke={INK} strokeWidth={3} />
    <path d="M-67 12 L-54 12 L-56 108 L-66 108 Z" fill={WOOD} stroke={INK} strokeWidth={3} />
    <path d="M67 12 L54 12 L56 108 L66 108 Z" fill={WOOD} stroke={INK} strokeWidth={3} />
    <rect x={-56} y={66} width={112} height={7} fill={WOOD_D} stroke={INK} strokeWidth={2} />
  </g>
);
/** the same chair as a flat silhouette path (window glyph). k = px per chair unit, (ox, oy) = seat centre */
const GLYPH: number[][] = [
  [-64, -124, -48, 0], [48, -124, 64, 0], [-47, -94, 47, -44], [-72, -13, 72, 12], [-67, 12, -54, 108], [54, 12, 67, 108], [-56, 66, 56, 73],
];
const glyphD = (ox: number, oy: number, k: number) => {
  let d = "";
  for (const [a, b, c, e] of GLYPH) d += `M${(ox + a * k).toFixed(1)} ${(oy + b * k).toFixed(1)}H${(ox + c * k).toFixed(1)}V${(oy + e * k).toFixed(1)}H${(ox + a * k).toFixed(1)}Z`;
  d += `M${(ox - 70 * k).toFixed(1)} ${(oy - 112 * k).toFixed(1)}Q${ox.toFixed(1)} ${(oy - 152 * k).toFixed(1)} ${(ox + 70 * k).toFixed(1)} ${(oy - 112 * k).toFixed(1)}L${(ox + 70 * k).toFixed(1)} ${(oy - 97 * k).toFixed(1)}Q${ox.toFixed(1)} ${(oy - 136 * k).toFixed(1)} ${(ox - 70 * k).toFixed(1)} ${(oy - 97 * k).toFixed(1)}Z`;
  return d;
};

/** a capsule limb drawn over a prop (the arm wrapped round the chair) */
const LimbOver: React.FC<{ pts: V[]; w: number; ol: number; fill: string }> = ({ pts, w, ol, fill }) => {
  const d = "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L");
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={INK} strokeWidth={w + ol * 2} /><path d={d} stroke={fill} strokeWidth={w} /></g>;
};

// ================================================================ A: the garage
const G = 1500, CEIL = 760, WL = -460, WR = 760, WT = 34, DOOR_TOP = 1010;
const BENCH = { x0: 230, x1: 640, top: 1330 };
const PT = 1308; // plank top
const PLANK = { x0: 268, x1: 412 };
const CHX = 540, CHS = 0.85; // the chair on the bench: seat centre x, scale (faces left)
const NAIL: V = [520, 1245];
const YX0 = 175, YX1 = 305; // YOU's root while planing / hammering
const DX = [850, 972, 1088, 1200];
const BULB: V = [400, 930];

// ---- the plane: strokes of 16 frames, already mid-push on frame 0
const PER = 16, TOFF = 5;
const planeAt = (t: number) => {
  const tt = Math.min(t, 36.6) + TOFF, k = Math.floor(tt / PER), u = (tt - k * PER) / PER;
  if (u < 0.6) return { x: lerp(300, 388, ease.inOut(u / 0.6)), lift: 0, push: u / 0.6, k };
  const r = (u - 0.6) / 0.4;
  return { x: lerp(388, 300, ease.inOut(r)), lift: Math.sin(r * Math.PI) * 6, push: -1, k };
};
const Plane: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`} strokeLinejoin="round">
    <path d="M-24 -16 C-30 -40 -22 -56 -10 -56 L-4 -52 C-12 -44 -14 -30 -8 -16 Z" transform="translate(-16 0)" fill={WOOD} stroke={INK} strokeWidth={2.5} />
    <path d="M-42 0 L42 0 L40 -10 Q38 -16 30 -16 L-36 -16 Q-42 -14 -42 -8 Z" fill="#5d626c" stroke={INK} strokeWidth={2.5} />
    <path d="M-36 -13 L32 -13" stroke="#9aa0aa" strokeWidth={2.5} />
    <path d="M-2 -16 L8 -16 L-10 -50 L-20 -46 Z" fill="#3c3f46" stroke={INK} strokeWidth={2.5} />
    <path d="M-6 -30 L4 -26 L-4 -44 L-12 -42 Z" fill="#8a8f98" stroke={INK} strokeWidth={1.5} />
    <path d="M24 -16 L26 -24 L32 -24 L34 -16 Z" fill="#3c3f46" stroke={INK} strokeWidth={2} />
    <circle cx={29} cy={-31} r={9} fill={WOOD} stroke={INK} strokeWidth={2.5} />
  </g>
);
const Hammer: React.FC<{ hand: V; ang: number }> = ({ hand, ang }) => (
  <g transform={`translate(${hand[0]} ${hand[1]}) rotate(${ang})`} strokeLinejoin="round">
    <rect x={-14} y={-4.5} width={76} height={9} rx={4} fill={WOOD_L} stroke={INK} strokeWidth={2.5} />
    <path d="M57 -14 L71 -14 L71 20 L57 20 Z" fill="#6a6e78" stroke={INK} strokeWidth={2.5} />
    <path d="M58 -14 Q64 -30 76 -32 Q66 -22 70 -14 Z" fill="#6a6e78" stroke={INK} strokeWidth={2} />
  </g>
);

// ---- shavings: one per push; grows as a curl at the mouth, thrown off at the end of the push, lands on the bench / floor
const spiral = (cx: number, cy: number, R: number, turns: number, rot: number, tail?: V) => {
  const n = 44;
  let d = tail ? `M${tail[0].toFixed(1)} ${tail[1].toFixed(1)}L` : "M";
  for (let i = 0; i <= n; i++) {
    const a = rot + (i / n) * turns * Math.PI * 2, r = R * (1 - 0.72 * (i / n));
    d += `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}${i < n ? "L" : ""}`;
  }
  return d;
};
const Curl: React.FC<{ d: string; w?: number }> = ({ d, w = 4 }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke="#4a2e10" strokeWidth={w + 3} /><path d={d} stroke="#f1d3a0" strokeWidth={w} /></g>
);
const Shavings: React.FC<{ t: number }> = ({ t }) => {
  const out: React.ReactNode[] = [];
  for (let k = 0; k < 3; k++) {
    const t0 = k * PER - TOFF; // stroke start
    const tPush = t0 + 0.6 * PER; // detach
    if (t < t0 + 1) continue;
    if (t < tPush && t <= 36.6) {
      const p = planeAt(t), g = clamp((t - t0 - 1) / (tPush - t0 - 1));
      const E: V = [p.x + 6, PT - 16 - p.lift];
      const C: V = [E[0] - 6 - 8 * g, E[1] - 10 - 13 * g];
      out.push(<Curl key={`g${k}`} d={spiral(C[0], C[1], 5 + 12 * g, 0.7 + 1.6 * g, Math.PI * 0.1 - g * 2, E)} />);
    } else {
      const f = t - tPush, sx = 394, sy = PT - 32;
      const vx = -1.2 + rnd(k * 7 + 1) * 2.6, vy = -3.6 - rnd(k * 7 + 2) * 2.2, gr = 0.55;
      const land = k === 1 ? BENCH.top - 8 : G - 8;
      const tl = (-vy + Math.sqrt(vy * vy + 2 * gr * (land - sy))) / gr;
      const ff = Math.min(f, tl);
      const x = sx + vx * ff, y = sy + vy * ff + 0.5 * gr * ff * ff, rot = ff * (0.35 + rnd(k) * 0.3);
      out.push(<Curl key={`f${k}`} d={spiral(x, y, 12, 1.9, rot)} />);
    }
  }
  for (let i = 0; i < 7; i++) out.push(<Curl key={`p${i}`} w={3.5} d={spiral(250 + rnd(i * 3) * 170, G - 7 - rnd(i * 5) * 4, 9 + rnd(i) * 4, 1.6, rnd(i * 9) * 6)} />);
  return <g>{out}</g>;
};

// ---- YOU: planing (0-37), stepping over (37-45), picking up the hammer (45-49), hammering (49-76)
const STEP0 = 37, STEP1 = 45, PICK1 = 49;
const hamPh = (t: number) => (t < PICK1 ? 0 : t < 65 ? (t - PICK1) / 8 : 2 + (t - 65) / 6);
const STRIKES = [PICK1 + 8 * 0.72, PICK1 + 8 * 1.72, 65 + 6 * 0.72, 65 + 6 * 1.72];
const HIT_HAND: V = [NAIL[0] - 64, NAIL[1] - 18], UP_HAND: V = [395, 1085], REST_HAND: V = [432, 1322];
const hammerAt = (t: number): { hand: V; ang: number; strike: number } => {
  if (t < STEP1) return { hand: REST_HAND, ang: 0, strike: 0 };
  if (t < PICK1) { const u = ease.inOut((t - STEP1) / (PICK1 - STEP1)); return { hand: lerpV(REST_HAND, [HIT_HAND[0] - 10, HIT_HAND[1] - 30], u), ang: lerp(0, -20, u), strike: 0 }; }
  const ph = hamPh(t), u = ph - Math.floor(ph), first = ph < 1;
  const from: V = first ? [HIT_HAND[0] - 10, HIT_HAND[1] - 30] : HIT_HAND;
  if (u < 0.45) { const e = ease.inOut(u / 0.45); return { hand: lerpV(from, UP_HAND, e), ang: lerp(first ? -20 : 0, -118, e), strike: 0 }; }
  if (u < 0.55) return { hand: [UP_HAND[0] - 4, UP_HAND[1] - 6], ang: -122, strike: 0 };
  if (u < 0.72) { const e = ease.in((u - 0.55) / 0.17); return { hand: lerpV(UP_HAND, HIT_HAND, e), ang: lerp(-122, 0, e), strike: e }; }
  const r = (u - 0.72) / 0.28, bounce = Math.sin(Math.min(1, r * 2.2) * Math.PI) * 0.6;
  return { hand: [HIT_HAND[0], HIT_HAND[1] - 8 * bounce], ang: -10 * bounce, strike: 1 - r * 0.6 };
};
const youPose = (t: number): { x: number; pose: Pose } => {
  if (t < STEP0) {
    const p = planeAt(t), s = clamp((p.x - 300) / 88);
    const base: Pose = { hip: [lerp(-12, 36, s), -H + 20], lean: lerp(20, 34, s), head: 26, hN: [0, 0], hF: [0, 0], elbow: 1, fN: [62, 0], fF: [-64, 0] };
    return { x: YX0, pose: reach(base, YX0, G, [p.x - 34, PT - 46 - p.lift], [p.x + 29, PT - 33 - p.lift], false, 1) };
  }
  const p = planeAt(36.6);
  if (t < STEP1) {
    const u = clamp((t - STEP0) / (STEP1 - STEP0)), e = ease.inOut(u);
    const x = lerp(YX0, YX1, e);
    const base: Pose = mixPose({ hip: [36, -H + 20], lean: 34, head: 26, hN: [0, 0], hF: [0, 0], elbow: 1, fN: [62, 0], fF: [-64, 0] }, { hip: [10, -H + 12], lean: 24, head: 20, hN: [0, 0], hF: [0, 0], elbow: 1, fN: [40, 0], fF: [-50, 0] }, ease.inOut(clamp(u * 1.6)));
    // feet: the front foot stays planted then slides, the back foot swings through (lifted) to its new place
    const dx = x - YX0;
    const fN: V = [lerp(62 - dx, 40, ease.inOut(clamp((u - 0.5) * 2))) + (u < 0.5 ? 0 : 0), -Math.sin(clamp((u - 0.5) * 2) * Math.PI) * 18];
    const fF: V = [lerp(-64 - dx, -50, ease.inOut(clamp(u * 1.8))), -Math.sin(clamp(u * 1.8) * Math.PI) * 30];
    const hN = lerpV([p.x - 34, PT - 46], [REST_HAND[0] - 6, REST_HAND[1] - 34], e), hF = lerpV([p.x + 29, PT - 33], [500, 1252], e);
    return { x, pose: reach({ ...base, fN, fF }, x, G, hN, hF, false, 1) };
  }
  const hm = hammerAt(t), lean = 28 + 6 * hm.strike;
  const base: Pose = { hip: [10, -H + 12 + 6 * hm.strike], lean, head: 22 + 4 * hm.strike, hN: [0, 0], hF: [0, 0], elbow: 1, fN: [40, 0], fF: [-50, 0] };
  const steady: V = [500, 1252 - 3 * hm.strike];
  return { x: YX1, pose: reach(base, YX1, G, hm.hand, steady, false, 1) };
};
const You: React.FC<{ t: number; op?: number }> = ({ t, op = 1 }) => {
  const { x, pose } = youPose(t);
  return <Hero x={x} y={G} pose={pose} look={YOU_LOOK} opacity={op} shadow={op * 0.4} />;
};

// ---- the doubters: point-and-laugh (leaning back) <-> doubled over slapping a knee; a laugh bounce every ~6 frames
const pointLaugh = (b: number): Pose => ({ hip: [0, -H + 4 + b * 4], lean: -10 - b * 7, head: -16 - b * 12, hN: [AR - 12, -30], hF: [32, 64 - b * 8], elbow: 1, fN: [24, 0], fF: [-22, 0] });
const doubled = (b: number): Pose => ({ hip: [-14, -H + 30 + b * 6], lean: 46 + b * 12, head: 20 + b * 8, hN: [46, 118 - b * 30], hF: [26, 46], elbow: 1, fN: [40, 0], fF: [-34, 0] });
/** weight of "doubled" over time for each doubter: [frame, value] keys, eased between */
const DBL: [number, number][][] = [
  [[0, 0], [54, 0], [60, 1], [68, 1], [74, 0]],
  [[0, 1], [36, 1], [42, 0], [56, 0], [62, 1]],
  [[0, 1], [44, 1], [49, 0], [56, 0], [61, 1]],
  [[0, 0], [46, 0], [52, 1]],
];
const keyed = (t: number, keys: [number, number][]) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], ease.inOut((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
  return keys[keys.length - 1][1];
};
const doubterPose = (i: number, t: number): Pose => {
  const b = Math.pow(Math.abs(Math.sin(t * 0.52 + i * 1.3)), 1.5);
  return mixPose(pointLaugh(b), doubled(b), keyed(t, DBL[i]));
};

// ---- chair towers: chairs nest in towers; the counter drives how many are placed
type Slot = { x: number; g: number; s: number; c: string; c2: string; flip?: boolean };
const GSLOTS: Slot[] = [-130, -20, 90].map((x) => ({ x, g: G, s: 0.9, c: "#7a5030", c2: "#5e3c22" }));
const YSLOTS: Slot[] = [
  ...Array.from({ length: 7 }, (_, i) => ({ x: 1180 + i * 125, g: G - 44, s: 0.8, c: "#6a4628", c2: "#523520", flip: true })),
  ...Array.from({ length: 6 }, (_, i) => ({ x: 1300 + i * 140, g: G, s: 1, c: "#8c5c32", c2: "#6c4526", flip: i % 2 === 1 })),
];
const NG = 39; // chairs 2..40 go in the garage
const NEST = 40; // vertical offset between nested chairs
const Towers: React.FC<{ slots: Slot[]; n: number }> = ({ slots, n }) => {
  const m = slots.length, out: React.ReactNode[] = [];
  const whole = Math.floor(n), frac = n - whole;
  slots.forEach((sl, i) => {
    const cnt = Math.floor(whole / m) + (i < whole % m ? 1 : 0);
    const dropping = i === whole % m && frac > 0.02;
    const d: [string, string] = ["", ""];
    for (let j = 0; j < cnt; j++) d[j % 2] += sideChairD(sl.x + j * 3 * sl.s, sl.g - j * NEST * sl.s, sl.s, sl.flip);
    if (dropping) d[cnt % 2] += sideChairD(sl.x + cnt * 3 * sl.s, sl.g - cnt * NEST * sl.s - 90 * (1 - ease.out(frac)), sl.s, sl.flip);
    d.forEach((dd, k) => dd && out.push(<path key={`${i}-${k}`} d={dd} fill={k ? sl.c2 : sl.c} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />));
  });
  return <g>{out}</g>;
};

// ---- the garage set
const GarageBack: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={-3000} y={-3000} width={7000} height={3000 + G} fill="url(#c3-sky)" />
    {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={-1400 + rnd(i * 3) * 4200} cy={-1700 + rnd(i * 5) * 2300} r={2 + rnd(i * 7) * 2.5} fill="#cfd6e6" opacity={0.35 + 0.4 * Math.abs(Math.sin(t * 0.08 + i))} />)}
    <circle cx={1760} cy={-60} r={64} fill="#e9ecf4" opacity={0.9} />
    <circle cx={1784} cy={-76} r={58} fill="#0d1220" />
    <path d="M1700 1330 L1700 1080 L1880 950 L2060 1080 L2060 1330 Z" fill="#14161d" stroke="#000" strokeWidth={3} />
    <rect x={1760} y={1150} width={70} height={80} fill="#2a2a33" />
    {Array.from({ length: 26 }, (_, i) => <rect key={i} x={800 + i * 56} y={1300} width={30} height={110} fill="#1a1b21" stroke="#000" strokeWidth={2} />)}
    <rect x={800} y={1325} width={1460} height={10} fill="#1a1b21" />
    <rect x={-3000} y={G} width={7000} height={1400} fill="#121216" />
    <rect x={WR} y={G - 3} width={3000} height={6} fill="#2a2b31" />
  </g>
);
const GarageShell: React.FC<{ t: number; strikeK: number }> = ({ t, strikeK }) => {
  const sway = Math.sin(t * 0.21) * 1.6 + strikeK * 1.2;
  const bx = BULB[0] + Math.sin((sway * Math.PI) / 180) * 170;
  return (
    <g>
      <rect x={WL} y={CEIL} width={WR - WL} height={G - CEIL} fill="#1b1a1e" />
      {Array.from({ length: 9 }, (_, i) => <line key={i} x1={WL} y1={CEIL + 80 + i * 82} x2={WR} y2={CEIL + 80 + i * 82} stroke="#222127" strokeWidth={3} />)}
      <rect x={-40} y={890} width={360} height={240} fill="#33291f" stroke="#000" strokeWidth={4} />
      {Array.from({ length: 70 }, (_, i) => <circle key={i} cx={-24 + (i % 14) * 25} cy={906 + Math.floor(i / 14) * 46} r={3} fill="#1a140e" />)}
      <path d="M-10 930 L120 930 L120 958 Q60 976 -10 962 Z" fill="#8f949c" stroke="#000" strokeWidth={3} />
      <rect x={-34} y={926} width={30} height={40} rx={8} fill={WOOD} stroke="#000" strokeWidth={3} />
      <path d="M160 920 L176 920 L176 1060 L160 1060 Z M176 1044 L240 1044 L240 1060 L176 1060 Z" fill="#8f949c" stroke="#000" strokeWidth={3} />
      <path d="M262 916 L276 916 L276 1000 L262 1000 Z" fill="#8f949c" stroke="#000" strokeWidth={2.5} /><rect x={258} y={1000} width={22} height={50} rx={5} fill={WOOD} stroke="#000" strokeWidth={2.5} />
      <path d="M40 1010 a26 26 0 1 1 1 0 Z" fill="none" stroke="#8f949c" strokeWidth={6} />
      <rect x={470} y={990} width={250} height={14} fill={WOOD_D} stroke="#000" strokeWidth={3} />
      {[0, 1, 2].map((i) => <rect key={i} x={486 + i * 74} y={930 + (i % 2) * 14} width={54} height={60 - (i % 2) * 14} rx={4} fill={["#3a3d45", "#4a3d2c", "#33363d"][i]} stroke="#000" strokeWidth={3} />)}
      <ellipse cx={bx} cy={1060} rx={720} ry={560} fill="url(#c3-bulb)" />
      <rect x={WL - WT} y={CEIL} width={WT} height={G - CEIL} fill="#2a2a30" stroke="#000" strokeWidth={4} />
      <rect x={WR} y={CEIL} width={WT} height={DOOR_TOP - CEIL} fill="#2a2a30" stroke="#000" strokeWidth={4} />
      <rect x={WR - 70} y={CEIL + 14} width={74} height={48} rx={22} fill="#34343b" stroke="#000" strokeWidth={3} />
      <rect x={WL - WT} y={CEIL - 22} width={WR - WL + 2 * WT} height={24} fill="#2a2a30" stroke="#000" strokeWidth={4} />
      <path d={`M${WL - 90} ${CEIL - 20} L${(WL + WR) / 2} ${CEIL - 200} L${WR + 110} ${CEIL - 20} Z`} fill="#18181d" stroke="#000" strokeWidth={5} strokeLinejoin="round" />
      <rect x={WL} y={G} width={WR - WL + WT} height={14} fill="#2c2c31" />
      <line x1={BULB[0]} y1={CEIL} x2={bx} y2={BULB[1] - 18} stroke="#0a0a0a" strokeWidth={4} />
      <rect x={bx - 8} y={BULB[1] - 24} width={16} height={14} fill="#333" />
      <Glow at={[bx, BULB[1]]} r={260} color="#fff1cf" a={0.55} />
      <circle cx={bx} cy={BULB[1]} r={15} fill="#fffbe8" stroke="#000" strokeWidth={2} />
    </g>
  );
};
const Bench: React.FC = () => (
  <g strokeLinejoin="round">
    <rect x={BENCH.x0 + 14} y={BENCH.top} width={22} height={G - BENCH.top} fill={WOOD_D} stroke="#000" strokeWidth={3} />
    <rect x={BENCH.x1 - 40} y={BENCH.top} width={22} height={G - BENCH.top} fill={WOOD_D} stroke="#000" strokeWidth={3} />
    <rect x={BENCH.x0 + 10} y={1440} width={BENCH.x1 - BENCH.x0 - 30} height={14} fill={WOOD_D} stroke="#000" strokeWidth={3} />
    <rect x={BENCH.x0} y={BENCH.top} width={BENCH.x1 - BENCH.x0} height={26} fill={WOOD} stroke="#000" strokeWidth={3.5} />
    <line x1={BENCH.x0 + 4} y1={BENCH.top + 5} x2={BENCH.x1 - 4} y2={BENCH.top + 5} stroke={WOOD_L} strokeWidth={3} />
    <rect x={PLANK.x1 + 2} y={PT - 10} width={10} height={32} fill={WOOD_D} stroke="#000" strokeWidth={2.5} />
  </g>
);
const PlankG: React.FC<{ planed: number }> = ({ planed }) => (
  <g>
    <rect x={PLANK.x0} y={PT} width={PLANK.x1 - PLANK.x0} height={BENCH.top - PT} fill="#b07a42" stroke="#000" strokeWidth={3} />
    {[6, 12, 17].map((dy, i) => <path key={i} d={`M${PLANK.x0 + 6} ${PT + dy} Q${PLANK.x0 + 60} ${PT + dy - 3} ${PLANK.x0 + 100} ${PT + dy + 1} T${PLANK.x1 - 6} ${PT + dy}`} stroke="#7a4f26" strokeWidth={1.6} fill="none" />)}
    <line x1={PLANK.x0 + 3} y1={PT + 2} x2={PLANK.x0 + 3 + (PLANK.x1 - PLANK.x0 - 6) * planed} y2={PT + 2} stroke="#f3d6a4" strokeWidth={3} />
  </g>
);

const camA = (t: number): string => {
  const zE = (u: number) => lerp(5.0, 4.6, ease.out(clamp(u / 10)));
  const fE = (u: number): V => [lerp(336, planeAt(Math.min(u, 10)).x, 0.45), 1288];
  const zM = 0.82, fM: V = [640, G - (1700 - 1150) / zM];
  if (t < 10) return cam(zE(t), ...fE(t));
  if (t < 44) {
    const e = ease.inOut(clamp((t - 10) / 20)), drift = clamp((t - 30) / 14);
    const z = Math.exp(lerp(Math.log(zE(10)), Math.log(zM), e)) * (1 + 0.012 * drift);
    const f = lerpV(fE(10), fM, e);
    return cam(z, f[0], f[1]);
  }
  const e = ease.inOut(clamp((t - 44) / 30));
  const z = Math.exp(lerp(Math.log(zM * 1.012), Math.log(0.58), e));
  const floorS = lerp(1700, 1720, e), fx = lerp(640, 900, e);
  return cam(z, fx, G - (floorS - 1150) / z);
};

const Garage: React.FC<{ t: number }> = ({ t }) => {
  const count = rollAt(t, 1, [[52, 40], [68, 500]], 10);
  const N = count - 1;
  const hm = hammerAt(t);
  const strikeK = Math.max(0, ...STRIKES.map((s) => (t >= s && t < s + 6 ? 1 - (t - s) / 6 : 0)));
  const p = planeAt(t);
  const planed = clamp((t + TOFF) / (PER * 2.6));
  const chairJig = strikeK * 2;
  const bubK = ease.back(clamp((t - 27) / 7));
  const lapse = clamp((t - 56) / 4);
  return (
    <g>
      <g transform={camA(t)}>
        <GarageBack t={t} />
        <Towers slots={YSLOTS} n={Math.max(0, N - NG)} />
        <path d={`M${WR + WT} ${DOOR_TOP} L${WR + WT} ${G} L${WR + 760} ${G} Z`} fill="#ffe6b0" opacity={0.07} />
        <ellipse cx={WR + 300} cy={G + 4} rx={360} ry={26} fill="#ffe6b0" opacity={0.14} />
        <GarageShell t={t} strikeK={strikeK} />
        <Towers slots={GSLOTS} n={Math.min(NG, N)} />
        <Bench />
        <PlankG planed={planed} />
        <path d={sideChairD(CHX, BENCH.top + chairJig * 0.4, CHS, true)} fill="#a06a38" stroke={INK} strokeWidth={2.8} strokeLinejoin="round" transform={`rotate(${-chairJig * 0.6} ${CHX} ${BENCH.top})`} />
        {t < STEP0 ? <Plane x={p.x} y={PT - p.lift} /> : <Plane x={planeAt(36.6).x} y={PT} />}
        {t < STEP1 && <Hammer hand={REST_HAND} ang={0} />}
        {lapse > 0 && <><You t={t - 2.6} op={0.14 * lapse} /><You t={t - 1.3} op={0.26 * lapse} /></>}
        <You t={t} />
        {t >= STEP1 && <Hammer hand={hm.hand} ang={hm.ang} />}
        {STRIKES.map((s, i) => t >= s && t < s + 8 && (
          <g key={i} opacity={1 - (t - s) / 8}>
            {[0, 1, 2, 3, 4].map((k) => { const a = (-150 + k * 30) * (Math.PI / 180), r = 14 + (t - s) * 7; return <line key={k} x1={NAIL[0] + Math.cos(a) * r * 0.5} y1={NAIL[1] + Math.sin(a) * r * 0.5} x2={NAIL[0] + Math.cos(a) * r} y2={NAIL[1] + Math.sin(a) * r} stroke="#fff4d8" strokeWidth={4} strokeLinecap="round" />; })}
          </g>
        ))}
        <Shavings t={t} />
        {DX.map((x, i) => <Doubter key={i} kind={i as DoubterKind} x={x} y={G} pose={doubterPose(i, t)} flip />)}
        <Rings t={t} t0={27} at={[DX[0] - 10, 1100]} n={3} r1={200} />
        <Rings t={t} t0={45} at={[DX[2] - 10, 1150]} n={2} r1={170} />
        <Rings t={t} t0={60} at={[DX[3] - 10, 1130]} n={2} r1={170} />
        {t >= 27 && <Bubble x={1050} y={975} s="HOBBY!" tail={[DX[0] + 30, 1060]} size={64} k={bubK} red />}
      </g>
      {t >= 20 && <Count x={540} y={790} label="CHAIRS" value={String(Math.round(count))} size={74} op={ease.out(clamp((t - 20) / 6))} k={bump(t, [52, 68])} />}
    </g>
  );
};

// ================================================================ B: the city (3-D)
type P3 = [number, number, number];
type Cam3 = { x: number; y: number; z: number; th: number };
const F3 = 1000, PY = 1230, NEAR = 30;
const toCam = (c: Cam3, p: P3): P3 => {
  const px = p[0] - c.x, py = p[1] - c.y, pz = p[2] - c.z, s = Math.sin(c.th), co = Math.cos(c.th);
  return [px, py * co - pz * s, py * s + pz * co];
};
const scr = (q: P3): V => [540 + (F3 * q[0]) / q[2], PY + (F3 * q[1]) / q[2]];
const projPoly = (c: Cam3, pts: P3[]): V[] | null => {
  const q = pts.map((p) => toCam(c, p)), out: P3[] = [];
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length], ia = a[2] >= NEAR, ib = b[2] >= NEAR;
    if (ia) out.push(a);
    if (ia !== ib) { const u = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, NEAR]); }
  }
  return out.length < 3 ? null : out.map(scr);
};
const dPoly = (pts: V[]) => "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") + "Z";
/** affine map for drawing flat things on the vertical plane z = Z around (X, Y): local units = world units */
const affine = (c: Cam3, X: number, Y: number, Z: number) => {
  const o = scr(toCam(c, [X, Y, Z])), ax = scr(toCam(c, [X + 100, Y, Z])), ay = scr(toCam(c, [X, Y + 100, Z]));
  return `matrix(${((ax[0] - o[0]) / 100).toFixed(5)} ${((ax[1] - o[1]) / 100).toFixed(5)} ${((ay[0] - o[0]) / 100).toFixed(5)} ${((ay[1] - o[1]) / 100).toFixed(5)} ${o[0].toFixed(2)} ${o[1].toFixed(2)})`;
};
const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mixC = (a: string, b: string, u: number) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], u))).join(",")})`; };

// ---- the city: rows of buildings behind the main street (row 0 = the shop's row, facades at z = 0)
type Bld = { x0: number; x1: number; z0: number; z1: number; h: number; cols: number; floors: number; seed: number; shop?: boolean };
const FLOOR = 520, WIN_W = 180, WIN_H = 250, PITCH = 300, NR = 21;
const rowZ = (r: number) => (r === 0 ? 0 : 500 + r * 1700 + r * r * 70);
const SHOP = { x0: -460, x1: 660, h: 2 * FLOOR + 140 };
const CITY: Bld[][] = (() => {
  const rows: Bld[][] = [];
  let seed = 1;
  const mk = (x0: number, w: number, z0: number, r: number, h?: number, shop?: boolean): Bld => {
    seed++;
    const dc = Math.exp(-((x0 / 9000) ** 2) - ((z0 - 15000) / 11000) ** 2); // downtown bump
    const hh = h ?? FLOOR * (2 + Math.floor(rnd(seed * 3.1) * (r === 0 ? 2.2 : 4) + dc * 8 * rnd(seed * 1.7))) + 120;
    const depth = 560 + rnd(seed * 5.3) * 520;
    return { x0, x1: x0 + w, z0, z1: z0 + depth, h: hh, cols: Math.max(1, Math.floor((w - 60) / PITCH)), floors: Math.floor((hh - 80) / FLOOR), seed, shop };
  };
  for (let r = 0; r < NR; r++) {
    const z0 = rowZ(r), half = 4500 + 0.62 * z0, row: Bld[] = [];
    if (r === 0) {
      row.push(mk(SHOP.x0, SHOP.x1 - SHOP.x0, 0, 0, SHOP.h, true));
      for (let x = SHOP.x1 + 70; x < half;) { const w = 700 + rnd(seed * 2.3) * 900; row.push(mk(x, w, 0, 0)); x += w + 50 + rnd(seed) * 90 + (row.length % 4 === 0 ? 520 : 0); }
      for (let x = SHOP.x0 - 70; x > -half;) { const w = 700 + rnd(seed * 2.9) * 900; row.push(mk(x - w, w, 0, 0)); x -= w + 50 + rnd(seed) * 90 + (row.length % 4 === 0 ? 520 : 0); }
    } else {
      for (let x = -half - rnd(r) * 900, k = 0; x < half; k++) { const w = 750 + rnd(seed * 2.3) * 1100; row.push(mk(x, w, z0 + rnd(seed * 4.1) * 160, r)); x += w + 60 + rnd(seed * 1.9) * 140 + (k % 5 === 4 ? 560 : 0); }
    }
    rows.push(row);
  }
  return rows;
})();
const lit = (b: Bld, f: number, c: number) => rnd(b.seed * 31.7 + f * 7.3 + c * 13.1) < 0.74;

const City: React.FC<{ c: Cam3; t: number }> = ({ c, t }) => {
  const out: React.ReactNode[] = [];
  const twinkles: V[] = [];
  for (let r = NR - 1; r >= 0; r--) {
    const row = CITY[r];
    const dRow = toCam(c, [c.x, 0, row[0].z0])[2];
    if (dRow < NEAR) continue;
    const fog = clamp((dRow - 4000) / 42000);
    const sc = F3 / dRow;
    let sides = "", roofs = "", fronts = "", litD = "", darkD = "", chairs = "";
    for (const b of row) {
      const fr = projPoly(c, [[b.x0, 0, b.z0], [b.x1, 0, b.z0], [b.x1, -b.h, b.z0], [b.x0, -b.h, b.z0]]);
      if (!fr) continue;
      let mnx = 1e9, mxx = -1e9;
      for (const p of fr) { mnx = Math.min(mnx, p[0]); mxx = Math.max(mxx, p[0]); }
      if (mxx < -60 || mnx > 1140) continue;
      if (c.y < -b.h) { const q = projPoly(c, [[b.x0, -b.h, b.z0], [b.x1, -b.h, b.z0], [b.x1, -b.h, b.z1], [b.x0, -b.h, b.z1]]); if (q) roofs += dPoly(q); }
      if (c.x < b.x0) { const q = projPoly(c, [[b.x0, 0, b.z0], [b.x0, -b.h, b.z0], [b.x0, -b.h, b.z1], [b.x0, 0, b.z1]]); if (q) sides += dPoly(q); }
      if (c.x > b.x1) { const q = projPoly(c, [[b.x1, 0, b.z0], [b.x1, -b.h, b.z0], [b.x1, -b.h, b.z1], [b.x1, 0, b.z1]]); if (q) sides += dPoly(q); }
      fronts += dPoly(fr);
      const m = (b.x1 - b.x0 - b.cols * PITCH) / 2;
      for (let f = b.shop ? 1 : 0; f < b.floors; f++) {
        const yb = -(f * FLOOR + 140), yt = yb - WIN_H;
        for (let k = 0; k < b.cols; k++) {
          const x = b.x0 + m + k * PITCH + (PITCH - WIN_W) / 2;
          const qa = toCam(c, [x, yt, b.z0]), qb = toCam(c, [x + WIN_W, yb, b.z0]);
          if (qa[2] < NEAR || qb[2] < NEAR) continue;
          const A = scr(qa), B = scr(qb), wh = B[1] - A[1], ww = B[0] - A[0];
          if (B[0] < -10 || A[0] > 1090 || B[1] < 0 || A[1] > 1930 || wh < 0.6) continue;
          const on = lit(b, f, k);
          const rect = `M${A[0].toFixed(1)} ${A[1].toFixed(1)}h${ww.toFixed(1)}v${wh.toFixed(1)}h${(-ww).toFixed(1)}Z`;
          if (on) {
            litD += rect;
            if (wh >= 6) { const kk = (wh * 0.84) / 262; chairs += glyphD(A[0] + ww / 2, B[1] - 110 * kk, kk); }
            if (r >= 1 && r <= 7 && twinkles.length < 40 && rnd(b.seed * 3 + f * 5 + k) < 0.06) twinkles.push([A[0] + ww / 2, A[1] + wh * 0.3]);
          } else if (wh >= 2) darkD += rect;
        }
      }
    }
    const front = mixC("#1a1c25", "#2a2632", fog), side = mixC("#121319", "#241f2a", fog), roof = mixC("#2e303c", "#2e2935", fog);
    const sw = clamp(sc * 3.2, 0, 3);
    const wOp = 1 - 0.5 * fog;
    if (fronts) out.push(
      <g key={r}>
        {sides && <path d={sides} fill={side} stroke={sw > 0.3 ? INK : "none"} strokeWidth={sw} />}
        {roofs && <path d={roofs} fill={roof} stroke={sw > 0.3 ? INK : "none"} strokeWidth={sw} />}
        <path d={fronts} fill={front} stroke={sw > 0.3 ? INK : "none"} strokeWidth={sw} />
        {darkD && <path d={darkD} fill="#0b0c11" />}
        {litD && sc > 0.012 && <path d={litD} fill="#ffb43a" opacity={0.45 * wOp} filter="url(#k-blur10)" />}
        {litD && <path d={litD} fill="#ffc451" opacity={wOp} />}
        {chairs && <path d={chairs} fill="#2a1705" opacity={wOp} />}
      </g>,
    );
    if (r >= 1) {
      const z = row[0].z0 - 320, half = 4500 + 0.62 * z;
      let d = "";
      for (let x = -half; x < half; x += 640) {
        const q = toCam(c, [x, -520, z]);
        if (q[2] < NEAR) continue;
        const p = scr(q), rr = Math.max(0.9, (F3 * 22) / q[2]);
        if (p[0] < -5 || p[0] > 1085 || p[1] < 0 || p[1] > 1925) continue;
        d += `M${(p[0] - rr).toFixed(1)} ${p[1].toFixed(1)}a${rr.toFixed(1)} ${rr.toFixed(1)} 0 1 0 ${(2 * rr).toFixed(1)} 0a${rr.toFixed(1)} ${rr.toFixed(1)} 0 1 0 ${(-2 * rr).toFixed(1)} 0Z`;
      }
      if (d) out.push(<path key={`l${r}`} d={d} fill="#ffe2a0" opacity={0.85 - 0.4 * fog} />);
    }
  }
  return (
    <g>
      {out}
      {t > 118 && twinkles.map((p, i) => {
        const k = Math.max(0, Math.sin(t * 0.22 + i * 2.1)), rr = 9 * k * clamp((t - 118) / 10);
        return rr < 0.5 ? null : <path key={`tw${i}`} transform={`translate(${p[0]} ${p[1]})`} d={`M0 ${-rr} Q${rr * 0.12} ${-rr * 0.12} ${rr} 0 Q${rr * 0.12} ${rr * 0.12} 0 ${rr} Q${-rr * 0.12} ${rr * 0.12} ${-rr} 0 Q${-rr * 0.12} ${-rr * 0.12} 0 ${-rr} Z`} fill="#fff6dc" />;
      })}
    </g>
  );
};

// ---- the ground of the main street: road, sidewalk, light spill; lamp posts
const Ground: React.FC<{ c: Cam3 }> = ({ c }) => {
  const q = (pts: P3[], fill: string, op = 1, key?: string) => { const p = projPoly(c, pts); return p ? <path key={key} d={dPoly(p)} fill={fill} opacity={op} /> : null; };
  const X = 60000;
  const streets: React.ReactNode[] = [];
  for (let r = 1; r < NR; r++) { const z = rowZ(r); streets.push(q([[-X, 0, z - 640], [X, 0, z - 640], [X, 0, z], [-X, 0, z]], "#16171d", 1, `s${r}`)); }
  const dashes: React.ReactNode[] = [];
  for (let k = -12; k <= 30; k++) dashes.push(q([[k * 520, 0, -1110], [k * 520 + 260, 0, -1110], [k * 520 + 260, 0, -1080], [k * 520, 0, -1080]], "#5a5a62", 1, `d${k}`));
  return (
    <g>
      {streets}
      {q([[-X, 0, -1900], [X, 0, -1900], [X, 0, -460], [-X, 0, -460]], "#121318")}
      {dashes}
      {q([[-X, 0, -460], [X, 0, -460], [X, 0, 0], [-X, 0, 0]], "#1f2027")}
      {q([[-X, 0, -470], [X, 0, -470], [X, 0, -440], [-X, 0, -440]], "#3a3b43")}
      {q([[0, 0, 0], [200, 0, 0], [330, 0, -440], [-120, 0, -440]], "#ffcf6a", 0.3)}
      {q([[-440, 0, 0], [-40, 0, 0], [20, 0, -330], [-500, 0, -330]], "#ffcf6a", 0.16)}
    </g>
  );
};
const LAMPS = [-2300, -1150, 1500, 2700, 3900, 5100, -3500];
const Lamps: React.FC<{ c: Cam3 }> = ({ c }) => (
  <g>
    {LAMPS.map((x, i) => {
      const a = toCam(c, [x, 0, -430]), b = toCam(c, [x, -760, -430]);
      if (a[2] < NEAR || b[2] < NEAR) return null;
      const A = scr(a), B = scr(b), s = F3 / a[2];
      if (A[0] < -200 || A[0] > 1280) return null;
      return (
        <g key={i}>
          <line x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke="#000" strokeWidth={Math.max(1, 20 * s)} />
          <line x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke="#2c2d34" strokeWidth={Math.max(0.6, 12 * s)} />
          <Glow at={B} r={Math.max(6, 300 * s)} color="#ffd98a" a={0.6} />
          <circle cx={B[0]} cy={B[1]} r={Math.max(1, 22 * s)} fill="#fff2cc" />
        </g>
      );
    })}
  </g>
);
/** the shop's ground floor (drawn on the facade plane, origin = ground below the door centre x = 100) */
const ShopFront: React.FC<{ c: Cam3; t: number }> = ({ c, t }) => (
  <g transform={affine(c, 100, 0, 0)}>
    <rect x={-560} y={-640} width={1120} height={640} fill="#25242b" stroke="#000" strokeWidth={4} />
    <rect x={-528} y={-548} width={404} height={486} fill="#0c0c0f" />
    <rect x={-516} y={-536} width={380} height={462} fill="url(#c3-shop)" />
    <rect x={-516} y={-160} width={380} height={86} fill="#e3a646" opacity={0.6} />
    <ChairFront x={-430} y={-200} s={0.78} label={false} />
    <ChairFront x={-326} y={-200} s={0.78} label={false} />
    <ChairFront x={-222} y={-200} s={0.78} label={false} />
    <path d="M-500 -536 L-430 -536 L-516 -400 Z M-380 -536 L-350 -536 L-516 -260 L-516 -310 Z" fill="#fff" opacity={0.13} />
    <rect x={-112} y={-484} width={224} height={484} fill="#0c0c0f" />
    <rect x={-100} y={-472} width={200} height={472} fill="url(#c3-shop)" />
    <path d="M100 -472 L178 -500 L178 18 L100 0 Z" fill="#3b2a1c" stroke="#000" strokeWidth={4} />
    <path d="M116 -440 L164 -458 L164 -200 L116 -190 Z" fill="#ffe2a6" opacity={0.7} />
    <Glow at={[0, -700]} r={520} color={GOLD} a={0.35} />
    <rect x={-400} y={-764} width={800} height={130} rx={10} fill="#111114" stroke={GOLD} strokeWidth={5} />
    <text x={0} y={-676} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={82} letterSpacing={6} fill={GOLD}>YOU & CO.</text>
    <text x={0} y={-645} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={22} letterSpacing={10} fill="#d8b56a">HANDMADE CHAIRS</text>
    <g transform={`rotate(${Math.sin(t * 0.12) * 3} -326 -470)`}><line x1={-326} y1={-536} x2={-326} y2={-470} stroke="#222" strokeWidth={2} /><rect x={-356} y={-470} width={60} height={34} fill="#fff8e8" stroke="#000" strokeWidth={2} /><text x={-326} y={-446} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={20} fill="#111">SOLD</text></g>
  </g>
);

// ---- CAP walks out hugging the chair, receipt held high
const SPD = 5.2, EN = 1.12;
const capX = (t: number) => 150 + (t - FLIP) * SPD;
const CAP_Z = -200;
const capPose = (t: number): Pose => {
  const ph = ((t - FLIP) * SPD) / (2 * STRIDE * EN) + 0.1;
  const w = walk(ph, EN), hop = Math.abs(Math.sin(ph * 2 * Math.PI));
  return { ...w, hip: [w.hip[0], w.hip[1] - hop * 12], lean: -6 + hop * 2, head: -16 + Math.sin(ph * 4 * Math.PI) * 6, hN: [26, 112], hF: [44 + Math.sin(t * 0.45) * 8, -AR + 12 + Math.sin(t * 0.45 + 1) * 6], elbow: 1 };
};
const Cap: React.FC<{ c: Cam3; t: number }> = ({ c, t }) => {
  const q = toCam(c, [capX(t), 0, CAP_Z]);
  if (q[2] < NEAR) return null;
  const [x, y] = scr(q), ps = F3 / q[2], s = ps * DOUBTER_S[0];
  const pose = capPose(t), j = solvePose(pose);
  const W = (p: V): V => [x + p[0] * s, y + p[1] * s];
  const sh = j.sh, chairAt = W([sh[0] + 80, sh[1] + 124]);
  const rf = W(j.wF), flut = Math.sin(t * 0.7);
  // the receipt sticks up out of the raised fist and flutters like a little flag
  const P = (dx: number, dy: number) => `${(rf[0] + dx * s).toFixed(1)} ${(rf[1] + dy * s).toFixed(1)}`;
  const rcpt = `M${P(-12, 4)} L${P(12, 4)} Q${P(14 + flut * 5, -34)} ${P(16 + flut * 12, -78)} L${P(-10 + flut * 12, -80)} Q${P(-12 + flut * 5, -36)} ${P(-12, 4)} Z`;
  return (
    <g>
      <Doubter kind={0} x={x} y={y} pose={pose} s={ps} shadow={0.45} />
      <ChairFront x={chairAt[0]} y={chairAt[1]} s={s * 0.92} />
      <LimbOver pts={[W(j.eN), W(j.wN)]} w={BONE.width * 1.85 * 0.94 * s} ol={BONE.outline * s} fill="#8c8c92" />
      <path d={rcpt} fill="#f6f2e6" stroke={INK} strokeWidth={2.5 * s} strokeLinejoin="round" />
      {[0, 1, 2, 3].map((i) => { const u = (i + 1) / 5, fx = flut * 12 * u * u; return <line key={i} x1={rf[0] + (-6 + fx) * s} y1={rf[1] + (-14 - i * 14) * s} x2={rf[0] + (8 + fx) * s} y2={rf[1] + (-14 - i * 14) * s} stroke="#8a8a8a" strokeWidth={2.4 * s} />; })}
    </g>
  );
};

// ---- camera B: hold on CAP (76-84), then one long pull: log distance, crane up, tilt down
const smoother = (x: number) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const zoomE = (t: number) => { const u = clamp((t - 84) / 64); return 0.2 * u + 0.8 * smoother(u); };
const camB = (t: number): Cam3 => {
  const e = zoomE(t);
  const r0 = 680 + 20 * clamp((t - FLIP) / 8), r1 = 13200;
  const r = r0 * Math.pow(r1 / r0, e), w = (r - r0) / (r1 - r0);
  const T0: P3 = [capX(Math.min(t, 100)) + 70, -250, CAP_Z], T1: P3 = [250, 0, 7800];
  const T: P3 = [lerp(T0[0], T1[0], w), lerp(T0[1], T1[1], w), lerp(T0[2], T1[2], w)];
  const phi = ((35 * Math.PI) / 180) * Math.min(1, e * 1.08);
  return { x: T[0], y: T[1] - r * Math.sin(phi), z: T[2] - r * Math.cos(phi), th: phi };
};
const Sky: React.FC<{ c: Cam3; t: number; e: number }> = ({ c, t, e }) => {
  const hy = PY - F3 * Math.tan(c.th);
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#c3-nsky)" />
      {Array.from({ length: 70 }, (_, i) => {
        const az = (rnd(i * 3.3) - 0.5) * 1.3, el = 0.05 + rnd(i * 7.7) * 1.0;
        if (el + c.th > 1.45) return null;
        const y = PY - F3 * Math.tan(el + c.th), x = 540 + F3 * Math.tan(az);
        return <circle key={i} cx={x} cy={y} r={1.4 + rnd(i) * 1.8} fill="#dfe6f5" opacity={0.3 + 0.4 * Math.abs(Math.sin(t * 0.07 + i))} />;
      })}
      <rect x={0} y={hy} width={1080} height={Math.max(0, 1920 - hy)} fill="#0e0f14" />
      <rect x={0} y={hy - 260} width={1080} height={620} fill="url(#c3-haze)" opacity={0.35 + 0.65 * e} />
    </g>
  );
};
const CityShot: React.FC<{ t: number }> = ({ t }) => {
  const c = camB(t), e = zoomE(t);
  const [sx, sy] = shake(t, FLIP, 12, 12);
  const capQ = toCam(c, [capX(t), -200, CAP_Z]), capS = capQ[2] > NEAR ? scr(capQ) : ([540, 1300] as V);
  return (
    <g transform={`translate(${sx} ${sy})`}>
      <Sky c={c} t={t} e={e} />
      <Ground c={c} />
      <City c={c} t={t} />
      <ShopFront c={c} t={t} />
      <Lamps c={c} />
      <Cap c={c} t={t} />
      <Rings t={t} t0={FLIP + 1} at={capS} gold n={3} r1={300} dur={20} />
    </g>
  );
};

export const Scene3: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <defs>
      <linearGradient id="c3-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#05070d" /><stop offset="0.7" stopColor="#0c1120" /><stop offset="1" stopColor="#151a2a" /></linearGradient>
      <radialGradient id="c3-bulb"><stop offset="0" stopColor="#ffe9b8" stopOpacity={0.3} /><stop offset="0.5" stopColor="#ffe9b8" stopOpacity={0.1} /><stop offset="1" stopColor="#ffe9b8" stopOpacity={0} /></radialGradient>
      <linearGradient id="c3-shop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6dc" /><stop offset="0.6" stopColor="#ffd98a" /><stop offset="1" stopColor="#f0a83a" /></linearGradient>
      <linearGradient id="c3-nsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#03050b" /><stop offset="0.5" stopColor="#0a0f1e" /><stop offset="1" stopColor="#141a2c" /></linearGradient>
      <linearGradient id="c3-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={GOLD} stopOpacity={0} /><stop offset="0.42" stopColor="#ffb040" stopOpacity={0.35} /><stop offset="1" stopColor="#ffb040" stopOpacity={0} /></linearGradient>
    </defs>
    {t < FLIP ? <Garage t={t} /> : <CityShot t={t} />}
  </g>
);
