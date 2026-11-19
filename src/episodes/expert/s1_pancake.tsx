// Scene 1 (pancake, THE HOOK) of "Every expert was once a beginner." 270 f (9 s). Quote: "Every expert" / "was once a beginner." (flip 109).
// A warm pancake restaurant seen as a side cross-section: open kitchen on the left (tiles, menu board PANCAKES, shelf, stove), a bar
// counter, pendant lamps. YOU (white, chef hat + apron, ~650 px) tosses pancakes from a real cast-iron pan. C1 (grey, on a stool at the
// counter, front plane) says NATURAL TALENT!; C2 / C3 sit on stools by little tables in the back plane (darker, swivelled round to
// watch). Above the room: a high ceiling (moulding at world y -150, kept off-screen until the whip so frame 0 gives nothing away).
// t 0-14    frame 0 = pancake mid-air in slow-mo above the pan, chef looking up, customers leaning in. Lands 14 -> PERFECT 1 (gold),
//           C1 / C3 clap (13-28), C1 holds an open hand out: bubble NATURAL TALENT! (17-62).
// t 33-71   toss 2 (launch 33, lands 71) -> PERFECT 2, C3 / C1 clap, C2 shrugs: bubble SO LUCKY. (75-101).
// t 90-109  toss 3: a big heave; camera WHIP-TILTS UP (94-110) after the pancake, past the wall and the crown moulding onto the
//           CEILING (face-on, "looking up"): hundreds of failed pancakes (burnt, torn, folded, raw and dripping, lumpy) stuck edge to
//           edge. FLIP 109: red TRIES 1 -> 1,000 rolls 109-141. The pancake itself falls back down off-frame (lands in the pan ~162).
// t 110-166 hold on the ceiling (moulding + lamp cords along the bottom edge say "ceiling"): slow drift (110-146), then a slow push
//           + darkening focus onto one old burnt pancake that jiggles (147), sheds a few flakes and peels off its top hinge (155-166).
// t 166-204 it drops (drag + flutter + sway, starting from the exact peeled shape), the camera tilts down with it and settles on the
//           wide room shot exactly as it SPLATS on C1's head (204, beat): ONE mild camera shake, burnt crumbs.
// t 204-240 C1: jolt (204), hands to his head (207), looks up + points at the ceiling (212), tips back off his stool (218, legs kick
//           up, the stool rocks), drops bum-first to the floor (231), ends sitting propped on his hands looking up at the ceiling with
//           the burnt pancake on his head (238+). C2 / C3 flinch (205) then laugh at HIM, pointing down (224+); HA HA! from C2 (233-260).
// t 223-242 YOU, calm, flips the next pancake (launch 223, lands 242) -> gold glint + sparkle + gold rings + PERFECT 3 (counter back
//           at 233); a soft gold glow stays on the pan to the end.
// t 242-270 clean hold (slow push); the shell whips out over the last 5 frames.
// Camera: slow push 0-94 (inertia) | whip-tilt up 94-110 (quint in-out) | drift 110-146 | push to the peel 146-166 | follow the fall
//         166-204, settling on the wide shot exactly at the splat | slow push 204-270. Only one shake: mild, at 204.
// Sound cues (local frames): restaurant murmur + pan sizzle bed 0-270 (sizzle dips 94-190 while on the ceiling) · slow-mo whoosh of
//   the airborne pancake 0-14 · pancake slap into the pan 14, 71 · claps 13-28 and 71-90 · pan flick whoosh 33 · big heave whoosh
//   90 + whip-tilt swoosh 94-110 · reveal hit (low boom) 109 · counter ticks 109-141 (accelerating) + stop ding 141 · sticky creak
//   147-156 + peel rip 158-166 · flakes patter 150-160 · soft flutter whoosh 166-204 · SPLAT 204 (wet slap) + crowd gasp 205 ·
//   stool scrape + wobble 218-232 · body thump on the floor 231 · laughter 224-262 · final flick 223 · slap 242 + gold chime 242.
import React from "react";
import { V, clamp, ease, lerp, rng, track } from "../../kit/core";
import { BONE, HIP_H, Hero, HeroLook, Joints, Pose, mixPose, solvePose } from "../../kit/hero";
import { act } from "../../kit/acting";
import { Glow, Particles } from "../../kit/fx";
import { inertia } from "../../kit/motion";
import { Bubble, Count, GOLD, GREY_LOOK, INK, RED, Rings, YOU_LOOK, bump, fmt, shake } from "./common";

const H = HIP_H, AR = BONE.uArm + BONE.fArm, D2R = Math.PI / 180;
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
const win = (t: number, a: number, b: number, fi = 4, fo = 6) => sm(a, a + fi, t) * (1 - sm(b - fo, b, t));

// ---------------------------------------------------------------- world (px at zoom 1; camera centre on screen = (540, CY))
const CY = 1290;
const FLOOR = 1780; // front plane floor (YOU, stove, counter, C1)
const BACKF = 1700; // back plane floor (C2, C3 at their tables)
const CORN = -150; // crown moulding: wall below, ceiling (face-on) above
const YX = 200, YS = 1.62; // YOU
const HL = 96, PR = 84; // pan handle length, pan radius
const G0: V = [392, 1390]; // grip at rest (pan centre over the burner)
const C1X = 950, CS = 1.45; // C1 on his stool
const C2X = 1140, C3X = 1330, BS = 1.05; // back-plane diners
const LAMPS = [1060, 1300];
const BACK_LOOK: HeroLook = { ...GREY_LOOK, body: "#76767c", far: "#55555b" };

// ---------------------------------------------------------------- timing (local frames)
const FLIP = 109;
type Toss = { L: number; T: number; h: number; spin: number; big?: boolean; quick?: boolean };
const TOSSES: Toss[] = [
  { L: -24, T: 38, h: 270, spin: 360 },
  { L: 33, T: 38, h: 270, spin: 360 },
  { L: 90, T: 72, h: 990, spin: 720, big: true },
  { L: 223, T: 19, h: 175, spin: 360, quick: true },
];
const LAND1 = 14, LAND2 = 71, LAND4 = 242;
const PEEL = 147, DROP = 166, SPLAT = 204, FALL0 = 218, FALL1 = 232;

// ---------------------------------------------------------------- the pan and the pancake
type Grip = { G: V; al: number };
const tossOff = (t: number, k: Toss) => {
  const L = k.L, D = k.L + k.T, s = k.big ? 2.4 : k.quick ? 0.8 : 1, back = L + (k.big ? 18 : 12);
  const gy = track(t, [{ f: L - 12, v: 0 }, { f: L - 4, v: 16 * s }, { f: L + 1, v: -34 * s, e: "out" }, { f: back, v: 0 }, { f: D - 7, v: 0 }, { f: D - 1, v: -8 }, { f: D + 4, v: 14, e: "out" }, { f: D + 15, v: 0 }]);
  const gx = track(t, [{ f: L - 12, v: 0 }, { f: L - 4, v: -8 * s }, { f: L + 1, v: 14 * s, e: "out" }, { f: back, v: 0 }]);
  const al = track(t, [{ f: L - 12, v: 0 }, { f: L - 4, v: -5 }, { f: L + 1, v: k.big ? 24 : 15, e: "out" }, { f: back, v: 0 }, { f: D - 7, v: 0 }, { f: D - 1, v: 5 }, { f: D + 4, v: -4, e: "out" }, { f: D + 15, v: 0 }]);
  return { gx, gy, al };
};
const gripAt = (t: number): Grip => {
  let gx = 0, gy = 0, al = 0;
  for (const k of TOSSES) { const o = tossOff(t, k); gx += o.gx; gy += o.gy; al += o.al; }
  return { G: [G0[0] + gx, G0[1] + gy], al };
};
/** where the pancake sits in the pan (world) */
const panC = (g: Grip): V => {
  const a = g.al * D2R, lx = HL + PR, ly = 10;
  return [g.G[0] + lx * Math.cos(a) + ly * Math.sin(a), g.G[1] - lx * Math.sin(a) + ly * Math.cos(a)];
};
type Cake = { p: V; rot: number; air: boolean; flex: number };
const cakeAt = (t: number): Cake => {
  for (const k of TOSSES) {
    if (t >= k.L && t < k.L + k.T) {
      const u = (t - k.L) / k.T, g0 = gripAt(k.L), g1 = gripAt(k.L + k.T), p0 = panC(g0), p1 = panC(g1);
      const x = lerp(p0[0], p1[0], u) + 16 * Math.sin(Math.PI * u), y = lerp(p0[1], p1[1], u) - 4 * k.h * u * (1 - u);
      const rot = lerp(-g0.al, -g1.al, u) + k.spin * u;
      return { p: [x, y], rot, air: true, flex: Math.sin(u * Math.PI * 3) * 0.7 * (1 - 0.5 * u) };
    }
  }
  const g = gripAt(t);
  let flex = 0;
  for (const k of TOSSES) { const d = t - (k.L + k.T); if (d >= 0 && d < 20) flex += Math.sin(d * 0.9) * 0.6 * Math.exp(-d / 5); }
  return { p: panC(g), rot: -g.al, air: false, flex };
};

const PK = { top: "url(#ex1-cake)", side: "#9a6224", spot: "#a8692a" };
/** a pancake seen from the side (a little from above): a flexible disc. (0,0) = its centre */
const CakeSide: React.FC<{ r?: number; flex?: number }> = ({ r = 68, flex = 0 }) => {
  const ry = r * 0.22, b = r * 0.16 * flex;
  const top = `M${-r} ${b} Q0 ${-2 * ry - b} ${r} ${b} Q0 ${2 * ry - b} ${-r} ${b} Z`;
  const bot = `M${-r} ${b + 6} Q0 ${-2 * ry - b + 6} ${r} ${b + 6} Q0 ${2 * ry - b + 8} ${-r} ${b + 6} Z`;
  return (
    <g>
      <path d={bot} fill={PK.side} stroke={INK} strokeWidth={3} />
      <path d={top} fill={PK.top} stroke={INK} strokeWidth={2.5} />
      {[[-0.45, -0.1, 4], [-0.05, 0.15, 5], [0.35, -0.2, 3.5], [0.15, -0.45, 3], [-0.3, 0.35, 3]].map(([sx, sy, sr], i) => (
        <ellipse key={i} cx={sx * r} cy={sy * ry * 1.4 - b * (1 - sx * sx) * 0.9 + b} rx={sr * 1.3} ry={sr * 0.55} fill={PK.spot} opacity={0.85} />
      ))}
    </g>
  );
};

/** cast-iron pan: grip at (0,0) in YOU's hand, handle along +x, rotated by al (deg, + = front edge up) */
const Pan: React.FC<{ g: Grip; cake: Cake | null }> = ({ g, cake }) => {
  const cx = HL + PR;
  return (
    <g transform={`translate(${g.G[0]} ${g.G[1]}) rotate(${-g.al})`}>
      <path d={`M-18 -8 Q-24 0 -18 8 L${HL + 4} 6 L${HL + 4} -4 Z`} fill="#1e1e22" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={-8} cy={0} r={3.5} fill="#000" />
      <line x1={0} y1={-4} x2={HL - 4} y2={-2} stroke="#55555c" strokeWidth={2} />
      <ellipse cx={cx} cy={6} rx={PR} ry={21} fill="#111114" stroke="#5a5a62" strokeWidth={3} />
      <ellipse cx={cx} cy={10} rx={PR - 12} ry={13} fill="#1b1b1f" />
      {cake && <g transform={`translate(${cx} 12) scale(0.98 0.62)`}><CakeSide r={68} flex={cake.flex} /></g>}
      <path d={`M${HL} 6 A${PR} 21 0 0 0 ${HL + 2 * PR} 6 L${HL + 2 * PR - 14} 36 Q${cx} 43 ${HL + 14} 36 Z`} fill="#26262b" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d={`M${HL + 6} 13 A${PR - 4} 18 0 0 0 ${HL + 2 * PR - 6} 13`} fill="none" stroke="#6a6a72" strokeWidth={2} opacity={0.8} />
    </g>
  );
};

// ---------------------------------------------------------------- YOU, the chef
const reachTo = (base: Pose, rx: number, ry: number, s: number, flip: boolean, w: V): V => {
  const sh = solvePose(base).sh, k = flip ? -1 : 1;
  return [(k * (w[0] - rx)) / s - sh[0], (w[1] - ry) / s - sh[1]];
};
const youAt = (t: number): { pose: Pose; g: Grip } => {
  const g = gripAt(t), br = Math.sin(t * 0.09), gy = g.G[1] - G0[1];
  const dip = clamp(gy, -16, 40) * 0.5;
  const base: Pose = { hip: [((g.G[0] - G0[0]) * 0.12) / YS, -H + 3 + dip / YS + br * 1.2], lean: 8 + br * 0.8 + Math.min(0, gy) * 0.07, head: 0, hN: [0, 0], hF: [-22, 100], elbow: 1, fN: [44, 0], fF: [-36, 0] };
  const c = cakeAt(t), look = c.air ? c.p : panC(g);
  const j = solvePose(base), hw: V = [YX + j.head[0] * YS, FLOOR + j.head[1] * YS];
  const el = Math.atan2(hw[1] - look[1], Math.max(60, look[0] - hw[0])) / D2R;
  base.head = clamp(-el * 0.8 - base.lean, -55, 34);
  base.hN = reachTo(base, YX, FLOOR, YS, false, g.G);
  return { pose: base, g };
};
const ChefHat: React.FC<{ j: Joints }> = ({ j }) => {
  const R = BONE.head * 1.18, [hx, hy] = j.head;
  const ang = (Math.atan2(j.head[0] - j.neck[0], -(j.head[1] - j.neck[1])) * 180) / Math.PI;
  const bl = hx - R * 0.86, br = hx + R * 0.86, bt = hy - R * 1.32;
  return (
    <g transform={`rotate(${ang} ${hx} ${hy})`}>
      <path d={`M${bl - 6} ${bt + 2} Q${hx - R * 1.55} ${hy - R * 2.0} ${hx - R * 0.62} ${hy - R * 2.3} Q${hx - R * 0.2} ${hy - R * 2.85} ${hx + R * 0.45} ${hy - R * 2.4} Q${hx + R * 1.6} ${hy - R * 2.2} ${br + 6} ${bt + 2} Z`} fill="#f6f6f4" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d={`M${hx - R * 0.3} ${bt} Q${hx - R * 0.42} ${hy - R * 1.9} ${hx - R * 0.6} ${hy - R * 2.2}`} fill="none" stroke="#b8b8b8" strokeWidth={2.2} />
      <path d={`M${hx + R * 0.35} ${bt} Q${hx + R * 0.4} ${hy - R * 1.9} ${hx + R * 0.48} ${hy - R * 2.3}`} fill="none" stroke="#b8b8b8" strokeWidth={2.2} />
      <path d={`M${hx - R * 0.94} ${hy - R * 0.5} L${bl} ${bt} L${br} ${bt} L${hx + R * 0.94} ${hy - R * 0.5} Q${hx} ${hy - R * 0.36} ${hx - R * 0.94} ${hy - R * 0.5} Z`} fill="#ececea" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
    </g>
  );
};
const Apron: React.FC<{ j: Joints }> = ({ j }) => {
  const [x, y] = j.hip, kx = (j.kN[0] + j.kF[0]) / 2, ky = Math.max(j.kN[1], j.kF[1]);
  return (
    <g>
      <path d={`M${x - 20} ${y - 34} L${x + 28} ${y - 34} Q${kx + 40} ${(y + ky) / 2} ${kx + 34} ${ky + 18} L${kx - 26} ${ky + 22} Q${x - 30} ${(y + ky) / 2} ${x - 20} ${y - 34} Z`} fill="#ededeb" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d={`M${x - 20} ${y - 30} L${x - 40} ${y - 22} M${x - 22} ${y - 30} Q${x - 46} ${y - 40} ${x - 40} ${y - 22}`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path d={`M${x - 4} ${y + 6} L${x + 26} ${y + 6} L${x + 28} ${y + 30} L${x - 2} ${y + 30} Z`} fill="none" stroke="#a9a9a9" strokeWidth={2} />
    </g>
  );
};

// ---------------------------------------------------------------- customers
type Cust = { x: number; y: number; s: number; i: number; seat: Pose };
const SIT_F: Pose = { hip: [0, -178], lean: 8, head: -4, hN: [60, 64], hF: [48, 70], elbow: 1, fN: [62, -62], fF: [40, -56] };
const SIT_B: Pose = { hip: [0, -176], lean: 8, head: -4, hN: [62, 100], hF: [48, 106], elbow: 1, fN: [36, -56], fF: [20, -50] };
const C1: Cust = { x: C1X, y: FLOOR, s: CS, i: 0, seat: SIT_F };
const C2: Cust = { x: C2X, y: BACKF, s: BS, i: 1, seat: SIT_B };
const C3: Cust = { x: C3X, y: BACKF, s: BS, i: 2, seat: SIT_B };
const headW = (c: Cust, p: Pose): V => { const j = solvePose(p); return [c.x - j.head[0] * c.s, c.y + j.head[1] * c.s]; };
const aimHead = (c: Cust, p: Pose, target: V): Pose => {
  const h = headW(c, { ...p, head: 0 });
  const el = Math.atan2(h[1] - target[1], Math.max(60, h[0] - target[0])) / D2R;
  return { ...p, head: clamp(-el * 0.85 - p.lean, -50, 35) };
};
const clapPose = (t: number, i: number, p: Pose): Pose => {
  const open = 0.5 + 0.5 * Math.cos((t + i * 1.3) * 1.05);
  return { ...p, lean: p.lean - 4, head: p.head - 4, hN: [70, 16 + 4 * open], hF: [lerp(66, 26, open), 24 + 6 * open], elbow: 1 };
};
const CLAPS: [number, number][][] = [[[13, 28], [70, 90]], [[14, 40]], [[14, 40], [71, 92]]];
const custPre = (t: number, c: Cust): Pose => {
  const br = Math.sin(t * 0.08 + c.i * 2), cake = cakeAt(t);
  const airK = Math.max(0, ...TOSSES.map((k) => win(t, k.L, k.L + k.T, 6, 6)));
  const watch: Pose = { ...c.seat, lean: c.seat.lean + (6 + 6 * airK) * (c.i === 0 ? 1 : 0.7) + br, hip: [c.seat.hip[0], c.seat.hip[1] + br * 1.2] };
  let p = aimHead(c, watch, cake.p);
  const cw = Math.max(0, ...CLAPS[c.i].map(([a, b]) => win(t, a + c.i, b + c.i)));
  if (cw > 0) p = mixPose(p, clapPose(t, c.i, p), cw);
  if (c.i === 0) { // NATURAL TALENT!: an open hand held out to the chef, head nodding
    const w = win(t, 24, 60, 6, 8);
    if (w > 0) p = mixPose(p, { ...p, lean: 4, head: -8 + 5 * Math.sin(t * 0.3), hN: [126, -22 + 8 * Math.sin(t * 0.22)], hF: [48, 68] }, w);
  }
  if (c.i === 1) { // SO LUCKY.: a shrug, hands out, head tilted
    const w = win(t, 73, 102, 6, 8), sh = Math.sin(clamp((t - 76) / 10) * Math.PI);
    if (w > 0) p = mixPose(p, { ...p, hip: [0, -176 - 3 * sh], lean: 0, head: 18, hN: [84, 20 - 10 * sh], hF: [-50, 26 - 10 * sh], elbow: 1 }, w);
  }
  return p;
};
// C1 after the splat (key poses, local, facing right before the flip)
const HIT: Pose = { ...SIT_F, hip: [0, -172], lean: 30, head: 36, hN: [40, 96], hF: [30, 100] };
const TOUCH: Pose = { ...SIT_F, lean: 10, head: 16, hN: [28, -74], hF: [12, -68], elbow: -1 };
const LOOKUP: Pose = { ...SIT_F, lean: -12, head: -46, hN: [34, -AR + 6], hF: [14, -66], elbow: -1 };
// the pratfall: tips back off the stool, legs kick up, drops bum-first onto the floor behind it, ends sitting propped on his hands
const TIP: Pose = { hip: [-22, -172], lean: -36, head: -8, hN: [-24, -132], hF: [72, -118], elbow: -1, fN: [118, -186], fF: [96, -156] };
const DROPP: Pose = { hip: [-56, -74], lean: -50, head: 4, hN: [-8, -140], hF: [84, -112], elbow: -1, fN: [150, -168], fF: [136, -136] };
const IMPACT: Pose = { hip: [-62, -22], lean: -30, head: 22, hN: [-46, 118], hF: [-30, 122], elbow: 1, fN: [174, -72], fF: [158, -42] };
const SITUP: Pose = { hip: [-62, -22], lean: -26, head: -36, hN: [-46, 120], hF: [-32, 122], elbow: 1, fN: [196, 0], fF: [178, -4] };
const c1Pose = (t: number): Pose => {
  if (t < SPLAT) return custPre(t, C1);
  const p = act(t, [{ at: SPLAT, pose: custPre(SPLAT, C1) }, { at: SPLAT, pose: HIT, move: 3 }, { at: 207, pose: TOUCH, move: 5 }, { at: 212, pose: LOOKUP, move: 6 },
    { at: FALL0, pose: TIP, move: 6 }, { at: FALL0 + 6, pose: DROPP, move: 8 }, { at: FALL1 - 2, pose: IMPACT, move: 3 }, { at: 238, pose: SITUP, move: 12 }]);
  if (t < 250) return p;
  const b = Math.sin((t - 250) * 0.09);
  return { ...p, lean: p.lean + b * 1.5, head: p.head + b * 3 };
};
const laughSit = (t: number, i: number, aimDeg: number): Pose => {
  const ph = t * 0.55 + i * 1.9, d = 0.5 + 0.5 * Math.sin(ph);
  const lean = lerp(-8, 30, d), L = lean * D2R, head = lerp(-22, 20, d);
  const aim = (aimDeg + 8 * d) * D2R, rl = 128;
  return {
    hip: [lerp(4, -8, d), -176 + 5 * d], lean, head, hN: [Math.cos(aim) * rl, Math.sin(aim) * rl],
    hF: [-Math.sin(L) * 66 + Math.cos(L) * 30, Math.cos(L) * 66 + Math.sin(L) * 30], elbow: 1, fN: [36, -56], fF: [20, -50],
  };
};
const backPose = (t: number, c: Cust): Pose => {
  if (t < 200) return custPre(t, c);
  const pre = custPre(200, c);
  if (t < SPLAT) return pre;
  const flinch: Pose = { ...pre, lean: -14, head: -6, hN: [40, -40], hF: [24, -30], elbow: -1 };
  const p = mixPose(pre, flinch, win(t, SPLAT + c.i, 226, 3, 6));
  return mixPose(p, laughSit(t, c.i, c.i === 1 ? 62 : 40), sm(224 + c.i * 2, 232 + c.i * 2, t));
};

// ---------------------------------------------------------------- the ceiling: hundreds of failed pancakes, face-on (we look up)
const f1 = (n: number) => n.toFixed(1);
const smoothClosed = (pts: V[]) => {
  const n = pts.length, m = (p: V, q: V): V => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const s = m(pts[n - 1], pts[0]);
  let d = `M${f1(s[0])} ${f1(s[1])}`;
  for (let i = 0; i < n; i++) { const q = m(pts[i], pts[(i + 1) % n]); d += ` Q${f1(pts[i][0])} ${f1(pts[i][1])} ${f1(q[0])} ${f1(q[1])}`; }
  return d + " Z";
};
const blob = (r: () => number, R: number, n: number, jag: number, sy = 0.94): string => {
  const a0 = r() * 6.283, pts: V[] = [];
  for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.283, rr = R * (1 + (r() - 0.5) * jag); pts.push([Math.cos(a) * rr, Math.sin(a) * rr * sy]); }
  return smoothClosed(pts);
};
const torn = (r: () => number, R: number): string => {
  const n = 30, ta = r() * 6.283, tw = 1.1 + r() * 1.2, pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283, d = Math.abs(((a - ta + 9.425) % 6.283) - 3.1416);
    let rr = R * (1 + (r() - 0.5) * 0.12);
    if (d < tw / 2) rr *= 0.3 + 0.38 * r();
    pts.push(`${f1(Math.cos(a) * rr)} ${f1(Math.sin(a) * rr * 0.95)}`);
  }
  return "M" + pts.join(" L") + " Z";
};
type Kind = { c0: string; c1: string; hole: string; rim: string };
const KINDS: Kind[] = [
  { c0: "#33221a", c1: "#120b06", hole: "#070403", rim: "#5a3b22" }, // 0 burnt black
  { c0: "#5e3c20", c1: "#2e1a0c", hole: "#1e1007", rim: "#80562e" }, // 1 overcooked dark brown
  { c0: "#ddd2b4", c1: "#a99b78", hole: "#857858", rim: "#efe8d4" }, // 2 raw, pale and gooey
  { c0: "#7c5530", c1: "#46301a", hole: "#2e1c0c", rim: "#9a7048" }, // 3 brown (torn / folded / lumpy)
];
const CEIL = { x0: -320, x1: 1720, y0: -2700, y1: CORN };
const ROSE_Y = CORN - 90;
const CEIL_LIGHTS: V[] = [[LAMPS[0], ROSE_Y], [LAMPS[1], ROSE_Y], [250, -700], [760, -1240], [1230, -980], [380, -1880], [1080, -2050], [-60, -1300]];
const PEEL_P: V = [950, -380];
const PR_PEEL = 76;
const PEEL_D = blob(rng(4242), PR_PEEL, 18, 0.14);
const holes = (r: () => number, R: number, n: number, c: string, sy = 1, oy = 0) =>
  Array.from({ length: n }, (_, k) => { const a = r() * 6.283, rr = Math.sqrt(r()) * R * 0.74, s = 1.6 + r() * 2.2; return <ellipse key={`h${k}`} cx={f1(Math.cos(a) * rr)} cy={f1(Math.sin(a) * rr * sy + oy)} rx={f1(s)} ry={f1(s * 0.85)} fill={c} />; });
const buildCeiling = (): React.ReactNode => {
  const r = rng(1000), cell = 118, items: { o: number; el: React.ReactNode }[] = [];
  let id = 0, row = 0;
  for (let y = CEIL.y0 + 40; y < CEIL.y1 - 20; y += cell * 0.8, row++) {
    for (let x = CEIL.x0 + 30; x < CEIL.x1; x += cell) {
      const px = x + (r() - 0.5) * 56 + (row % 2) * 58, py = y + (r() - 0.5) * 44;
      if (Math.hypot(px - PEEL_P[0], py - PEEL_P[1]) < 50) continue;
      const R = 54 + r() * 40, rot = r() * 360, roll = r();
      const shape = roll < 0.58 ? 0 : roll < 0.74 ? 1 : roll < 0.87 ? 2 : 3; // plain / torn / folded / lumpy
      const kr = r(), ki = shape === 0 ? (kr < 0.5 ? 0 : kr < 0.78 ? 1 : 2) : kr < 0.45 ? 0 : kr < 0.62 ? 2 : 3, kind = KINDS[ki];
      let d: string, fold: string | null = null;
      if (shape === 1) d = torn(r, R);
      else if (shape === 2) { d = `M${-R} 0 A${R} ${R * 0.95} 0 0 0 ${R} 0 Q0 ${R * 0.16} ${-R} 0 Z`; fold = `M${-R + 5} 2 Q0 ${R * 0.15} ${R - 5} 2`; }
      else d = blob(r, R, 16, shape === 3 ? 0.3 : 0.12);
      const extra: React.ReactNode[] = holes(r, R, 9 + Math.floor(r() * 9), kind.hole, shape === 2 ? 0.45 : 1, shape === 2 ? R * 0.42 : 0);
      if (ki === 0) { // char cracks + a scorched patch
        const a = r() * 6.283;
        extra.push(<ellipse key="p" cx={f1(Math.cos(a) * R * 0.3)} cy={f1(Math.sin(a) * R * 0.3)} rx={f1(R * 0.34)} ry={f1(R * 0.26)} fill="#050302" opacity={0.6} />);
        extra.push(<path key="c" d={`M${f1(Math.cos(a) * R * 0.62)} ${f1(Math.sin(a) * R * 0.62)} l${f1(-Math.cos(a) * R * 0.4 + 8)} ${f1(-Math.sin(a) * R * 0.4 - 6)} l${f1(-Math.cos(a) * R * 0.32)} ${f1(-Math.sin(a) * R * 0.32 + 10)}`} fill="none" stroke="#6a4426" strokeWidth={2.2} opacity={0.8} />);
      }
      if (ki === 2) extra.push(<path key="g" d={`M${f1(-R * 0.5)} ${f1(-R * 0.3)} Q${f1(-R * 0.1)} ${f1(-R * 0.58)} ${f1(R * 0.32)} ${f1(-R * 0.42)}`} fill="none" stroke="#fbf6e8" strokeWidth={4} opacity={0.5} strokeLinecap="round" />);
      if (shape === 3) for (let k = 0; k < 3; k++) { const a = r() * 6.283, rr = r() * R * 0.5; extra.push(<circle key={`l${k}`} cx={f1(Math.cos(a) * rr)} cy={f1(Math.sin(a) * rr)} r={f1(9 + r() * 9)} fill={kind.rim} opacity={0.45} />); }
      // raw batter drips hang straight down (not rotated with the pancake)
      const drips: React.ReactNode[] = [];
      if (ki === 2) for (let k = 0, nd = 1 + Math.floor(r() * 3); k < nd; k++) {
        const a = (40 + r() * 100) * D2R, dx = Math.cos(a) * R * 0.86, dy = Math.sin(a) * R * 0.84, L = 14 + r() * 22, w = 5 + r() * 4;
        drips.push(<path key={`d${k}`} d={`M${f1(dx - w)} ${f1(dy - 4)} Q${f1(dx - w)} ${f1(dy + L * 0.6)} ${f1(dx)} ${f1(dy + L)} Q${f1(dx + w)} ${f1(dy + L * 0.6)} ${f1(dx + w)} ${f1(dy - 4)} Z`} fill={kind.c1} stroke="#0a0705" strokeWidth={2} />);
      }
      items.push({
        o: r(),
        el: (
          <g key={id++} transform={`translate(${f1(px)} ${f1(py)})`}>
            <g transform={`rotate(${f1(rot)})`}>
              <path d={d} transform="translate(6 10)" fill="#000" opacity={0.42} />
              <path d={d} fill={`url(#ex1-k${ki})`} stroke="#0a0705" strokeWidth={2.8} strokeLinejoin="round" />
              <path d={d} fill="none" stroke={kind.rim} strokeWidth={3} opacity={0.35} transform="scale(0.9)" />
              {extra}
              {fold && <path d={fold} fill="none" stroke={kind.rim} strokeWidth={3.5} opacity={0.85} />}
            </g>
            {drips}
          </g>
        ),
      });
    }
  }
  items.sort((a, b) => a.o - b.o);
  return (
    <g>
      <defs>
        {KINDS.map((k, i) => <radialGradient key={i} id={`ex1-k${i}`} cx="0.42" cy="0.4" r="0.62"><stop offset="0" stopColor={k.c0} /><stop offset="0.7" stopColor={k.c0} /><stop offset="1" stopColor={k.c1} /></radialGradient>)}
      </defs>
      <rect x={CEIL.x0} y={CEIL.y0} width={CEIL.x1 - CEIL.x0} height={CEIL.y1 - CEIL.y0} fill="#6a645c" />
      {items.map((i) => i.el)}
      {CEIL_LIGHTS.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={i < 2 ? 24 : 32} fill="#2a2622" stroke="#0b0b0d" strokeWidth={3} />
          <circle cx={x} cy={y} r={i < 2 ? 10 : 18} fill="#fff1d2" />
        </g>
      ))}
      {CEIL_LIGHTS.map(([x, y], i) => <Glow key={`g${i}`} at={[x, y]} r={i < 2 ? 340 : 440} color="#ffcf8f" a={0.3} />)}
      <rect x={CEIL.x0} y={CEIL.y0} width={CEIL.x1 - CEIL.x0} height={CEIL.y1 - CEIL.y0} fill="url(#ex1-ceilfade)" />
    </g>
  );
};
const CEILING = buildCeiling();

/** the old burnt pancake that lets go */
const HIT_PT: V = (() => { const h = headW(C1, custPre(SPLAT, C1)); return [h[0] + 4, h[1] - BONE.head * 1.18 * CS + 4]; })();
/** the peel ends hinged at its top edge, squashed to cos 62 deg and grown 12%: the fall starts from exactly that */
const PEEL_SY = Math.cos(62 * D2R), PEEL_G = 1.12, PEEL_TOP = -PR_PEEL * 0.92, PEEL_DY = PEEL_TOP - PEEL_TOP * PEEL_SY * PEEL_G;
const fallAt = (t: number) => {
  const tt = clamp(t - DROP, 0, SPLAT - DROP), T = SPLAT - DROP, tau = 8, k = tt / T;
  const S = (x: number) => x - tau * (1 - Math.exp(-x / tau));
  const y = lerp(PEEL_P[1] + PEEL_DY, HIT_PT[1] - 10, S(tt) / S(T));
  const sway = Math.sin(tt * 0.3) * 52 * sm(0, 0.15, k) * (1 - sm(0.72, 1, k));
  const x = lerp(PEEL_P[0], HIT_PT[0], ease.inOut(k)) + sway;
  const rot = Math.sin(tt * 0.3 + 1.3) * 26 * sm(0, 0.2, k) * (1 - sm(0.78, 1, k));
  const flat = lerp(PEEL_SY, 0.34, sm(0, 0.42, k)) + 0.18 * Math.sin(tt * 0.45) * sm(0.05, 0.25, k) * (1 - sm(0.8, 1, k));
  return { p: [x, y] as V, rot, flat, s: lerp(PEEL_G, 0.92, ease.inOut(k)) };
};
const PEEL_HOLES = holes(rng(77), PR_PEEL, 16, "#070403");
const BurntFace: React.FC = () => (
  <g>
    <path d={PEEL_D} fill="url(#ex1-k0)" stroke="#0a0705" strokeWidth={3} />
    <path d={PEEL_D} fill="none" stroke="#7a4e2a" strokeWidth={5} opacity={0.75} transform="scale(0.93)" />
    <ellipse cx={-14} cy={-6} rx={26} ry={20} fill="#050302" opacity={0.55} />
    {PEEL_HOLES}
    <path d="M-36 -34 l20 14 l-4 18 M12 -46 l8 20 l18 4" fill="none" stroke="#7a5030" strokeWidth={2.4} opacity={0.85} />
  </g>
);
const Peel: React.FC<{ t: number }> = ({ t }) => {
  if (t >= DROP) return <path d={PEEL_D} transform={`translate(${PEEL_P[0]} ${PEEL_P[1]})`} fill="#48413a" stroke="#2a2420" strokeWidth={3} opacity={0.9} />; // a pale ghost where it was
  const jig = t > PEEL ? Math.sin((t - PEEL) * 1.4) * 4 * (1 - sm(157, 162, t)) : 0;
  const pk = sm(155, DROP, t), sy = Math.cos(pk * 62 * D2R), grow = 1 + (PEEL_G - 1) * pk, top = PEEL_TOP;
  return (
    <g>
      {pk > 0 && <path d={PEEL_D} transform={`translate(${PEEL_P[0]} ${PEEL_P[1]})`} fill="#48413a" stroke="#2a2420" strokeWidth={3} opacity={pk} />}
      {pk > 0.1 && [-34, 2, 36].map((x, i) => <path key={i} d={`M${PEEL_P[0] + x} ${PEEL_P[1] + 58} Q${PEEL_P[0] + x + 6} ${PEEL_P[1] + 70} ${PEEL_P[0] + x * 0.85} ${PEEL_P[1] + top + (PR_PEEL * 2 * sy + 8) * grow}`} fill="none" stroke="#2a1b10" strokeWidth={4 - i} opacity={0.85 * (1 - sm(162, DROP, t))} />)}
      <g transform={`translate(${PEEL_P[0]} ${PEEL_P[1]}) rotate(${jig}) translate(0 ${top}) scale(${grow} ${sy * grow}) translate(0 ${-top})`}>
        <path d={PEEL_D} transform={`translate(${6 + 18 * pk} ${10 + 30 * pk})`} fill="#000" opacity={0.5} />
        <BurntFace />
      </g>
    </g>
  );
};
const Falling: React.FC<{ t: number }> = ({ t }) => {
  if (t < DROP || t >= SPLAT) return null;
  const f = fallAt(t);
  return (
    <g transform={`translate(${f.p[0]} ${f.p[1]}) rotate(${f.rot}) scale(${f.s} ${f.s * f.flat})`}>
      <path d={PEEL_D} transform="translate(0 12)" fill="#2a1a0e" stroke="#0a0705" strokeWidth={3} />
      <BurntFace />
    </g>
  );
};
/** the burnt pancake draped over C1's head (local hero units) */
const Drape: React.FC<{ j: Joints; k: number }> = ({ j, k }) => {
  const R = BONE.head * 1.18, [hx, hy] = j.head, w = R * 1.5, hang = R * (0.05 + 0.85 * k);
  const ang = (Math.atan2(j.head[0] - j.neck[0], -(j.head[1] - j.neck[1])) * 180) / Math.PI;
  const d = `M${hx - w} ${hy - R * 0.3 + hang} C${hx - w * 1.12} ${hy - R * 1.9} ${hx + w * 1.12} ${hy - R * 1.9} ${hx + w} ${hy - R * 0.3 + hang} Q${hx + w * 0.9} ${hy + hang * 0.3} ${hx + w * 0.62} ${hy - R * 0.1} Q${hx} ${hy - R * 0.6} ${hx - w * 0.62} ${hy - R * 0.1} Q${hx - w * 0.9} ${hy + hang * 0.3} ${hx - w} ${hy - R * 0.3 + hang} Z`;
  return (
    <g transform={`rotate(${ang} ${hx} ${hy})`}>
      <path d={d} fill="url(#ex1-k0)" stroke="#0a0705" strokeWidth={3} strokeLinejoin="round" />
      <path d={`M${hx - w * 0.92} ${hy - R * 0.4 + hang * 0.9} C${hx - w * 1.02} ${hy - R * 1.72} ${hx + w * 1.02} ${hy - R * 1.72} ${hx + w * 0.92} ${hy - R * 0.4 + hang * 0.9}`} fill="none" stroke="#7a4e2a" strokeWidth={3.5} opacity={0.8} />
      {[[-16, -1.05, 3], [10, -1.15, 2.6], [22, -0.8, 2.4], [-26, -0.7, 2.4], [-2, -0.85, 3]].map(([x, y, s], i) => <ellipse key={i} cx={hx + x} cy={hy + y * R} rx={s} ry={s * 0.8} fill="#070403" />)}
      <path d={`M${hx - w + 4} ${hy - R * 0.3 + hang} q3 ${10 * k} 0 ${16 * k}`} fill="none" stroke="#22150c" strokeWidth={5} strokeLinecap="round" />
    </g>
  );
};

// ---------------------------------------------------------------- the room (cross-section)
const Lamp: React.FC<{ x: number }> = ({ x }) => (
  <g>
    <line x1={x} y1={ROSE_Y} x2={x} y2={830} stroke="#0b0b0d" strokeWidth={3} />
    <path d={`M${x - 48} 884 Q${x - 44} 820 ${x} 818 Q${x + 44} 820 ${x + 48} 884 Z`} fill="#2c2c30" stroke={INK} strokeWidth={3} />
    <path d={`M${x - 30} 836 Q${x} 826 ${x + 30} 836`} fill="none" stroke="#5a5a62" strokeWidth={2} />
    <ellipse cx={x} cy={886} rx={30} ry={8} fill="#fff1d0" />
    <path d={`M${x - 40} 888 L${x - 190} 1430 L${x + 190} 1430 L${x + 40} 888 Z`} fill="url(#ex1-beam)" />
    <Glow at={[x, 892]} r={240} color="#ffd59a" a={0.4} />
  </g>
);
const Stool: React.FC<{ x: number; y: number; s?: number; rock?: number }> = ({ x, y, s = CS, rock = 0 }) => {
  const k = s / CS, seat = y - 250 * k;
  return (
    <g transform={`rotate(${rock} ${x + 44 * k} ${y})`}>
      <ellipse cx={x} cy={y} rx={50 * k} ry={9 * k} fill="#000" opacity={0.4} />
      <path d={`M${x - 40 * k} ${y} L${x + 40 * k} ${y} L${x + 30 * k} ${y - 10 * k} L${x - 30 * k} ${y - 10 * k} Z`} fill="#3a3a40" stroke={INK} strokeWidth={2.5} />
      <rect x={x - 6 * k} y={seat + 14 * k} width={12 * k} height={y - seat - 22 * k} fill="#56565c" stroke={INK} strokeWidth={2.5} />
      <ellipse cx={x} cy={y - 90 * k} rx={34 * k} ry={7 * k} fill="none" stroke="#6a6a70" strokeWidth={5 * k} />
      <rect x={x - 46 * k} y={seat} width={92 * k} height={18 * k} rx={8 * k} fill="#2e2a28" stroke={INK} strokeWidth={2.5} />
    </g>
  );
};
const Table: React.FC<{ x: number }> = ({ x }) => {
  const top = BACKF - 238;
  return (
    <g>
      <ellipse cx={x} cy={BACKF} rx={46} ry={8} fill="#000" opacity={0.4} />
      <rect x={x - 7} y={top + 12} width={14} height={BACKF - top - 16} fill="#3a3530" stroke={INK} strokeWidth={2.5} />
      <path d={`M${x - 40} ${BACKF} L${x + 40} ${BACKF} L${x + 10} ${BACKF - 14} L${x - 10} ${BACKF - 14} Z`} fill="#3a3530" stroke={INK} strokeWidth={2.5} />
      <rect x={x - 76} y={top} width={152} height={14} rx={4} fill="#5c4e40" stroke={INK} strokeWidth={2.5} />
      {/* a plate with a short stack + a mug */}
      <ellipse cx={x - 18} cy={top - 3} rx={42} ry={7} fill="#cfcfcf" stroke={INK} strokeWidth={2} />
      {[0, 1, 2].map((i) => <ellipse key={i} cx={x - 18} cy={top - 11 - i * 8} rx={33 - i} ry={6} fill="#c08a3e" stroke={INK} strokeWidth={2} />)}
      <rect x={x + 32} y={top - 34} width={26} height={34} rx={4} fill="#d8d8d8" stroke={INK} strokeWidth={2} />
      <path d={`M${x + 58} ${top - 26} q12 0 12 10 q0 10 -12 10`} fill="none" stroke={INK} strokeWidth={3} />
    </g>
  );
};
const TILES: React.ReactNode[] = [];
for (let y = 1010, row = 0; y < FLOOR; y += 44, row++) {
  TILES.push(<line key={`h${y}`} x1={-400} y1={y} x2={714} y2={y} stroke="#24211e" strokeWidth={3} />);
  for (let x = -400 + (row % 2) * 44; x < 714; x += 88) TILES.push(<line key={`v${x}_${y}`} x1={x} y1={y} x2={x} y2={y + 44} stroke="#24211e" strokeWidth={3} />);
}
const Room: React.FC = () => (
  <g>
    {/* crown moulding where the wall meets the ceiling */}
    <rect x={CEIL.x0} y={CORN - 50} width={CEIL.x1 - CEIL.x0} height={50} fill="url(#ex1-corner)" />
    <rect x={CEIL.x0} y={CORN - 6} width={CEIL.x1 - CEIL.x0} height={16} fill="#4a423a" stroke="#0b0b0d" strokeWidth={2} />
    <rect x={CEIL.x0} y={CORN + 10} width={CEIL.x1 - CEIL.x0} height={12} fill="#38312b" />
    <rect x={CEIL.x0} y={CORN + 22} width={CEIL.x1 - CEIL.x0} height={8} fill="#2a241f" />
    {/* walls */}
    <rect x={-400} y={CORN + 30} width={1114} height={FLOOR - CORN} fill="#2b2723" />
    <rect x={714} y={CORN + 30} width={1100} height={BACKF - CORN} fill="#29221c" />
    <rect x={-400} y={1006} width={1114} height={FLOOR - 1006} fill="#3a3632" />
    {TILES}
    <rect x={714} y={1380} width={1100} height={BACKF - 1380} fill="#211b16" />
    {[790, 1010, 1230, 1450].map((x) => <rect key={x} x={x} y={1410} width={180} height={250} fill="none" stroke="#2f2720" strokeWidth={4} />)}
    <rect x={714} y={1372} width={1100} height={12} fill="#3a3028" />
    {/* framed pictures (dining wall) */}
    {[[840, 380], [1150, 330], [1420, 420]].map(([x, y], i) => (
      <g key={i}><rect x={x} y={y} width={170} height={210} fill="#1a1612" stroke="#4a3a2c" strokeWidth={10} /><circle cx={x + 85} cy={y + 110} r={46} fill="#3a332c" /></g>
    ))}
    {/* the floor */}
    <rect x={-400} y={BACKF} width={2200} height={600} fill="#1a1411" />
    {[1712, 1736, 1770, 1820, 1890, 1980].map((y) => <line key={y} x1={-400} y1={y} x2={1800} y2={y} stroke="#0e0b09" strokeWidth={3} />)}
    {/* menu board PANCAKES */}
    <g>
      <rect x={60} y={782} width={380} height={184} rx={6} fill="#5a4634" stroke={INK} strokeWidth={4} />
      <rect x={74} y={796} width={352} height={156} fill="#141517" />
      <text x={250} y={852} textAnchor="middle" fontFamily='"Segoe UI Black", "Segoe UI", Arial, sans-serif' fontWeight={900} fontSize={46} letterSpacing={3} fill="#f2f2ee">PANCAKES</text>
      {[["SHORT STACK", "4"], ["FULL STACK", "6"], ["+ SYRUP", "1"]].map(([a, b], i) => (
        <g key={i}>
          <text x={96} y={890 + i * 24} fontFamily='"Segoe UI", Arial, sans-serif' fontWeight={700} fontSize={19} fill="#cfcfcf">{a}</text>
          <line x1={240} y1={884 + i * 24} x2={370} y2={884 + i * 24} stroke="#5a5a5a" strokeWidth={2} strokeDasharray="3 6" />
          <text x={402} y={890 + i * 24} textAnchor="end" fontFamily='"Segoe UI", Arial, sans-serif' fontWeight={700} fontSize={19} fill="#cfcfcf">${b}</text>
        </g>
      ))}
    </g>
    {/* shelf with jars and plates, utensils hanging under a rail */}
    <g>
      <rect x={-120} y={1000} width={300} height={12} fill="#5a4634" stroke={INK} strokeWidth={2.5} />
      {[-90, -40, 10].map((x, i) => <g key={i}><rect x={x} y={1000 - 52 + i * 6} width={40} height={52 - i * 6} rx={6} fill="#8d8d8d" stroke={INK} strokeWidth={2.5} /><rect x={x - 2} y={1000 - 60 + i * 6} width={44} height={10} rx={3} fill="#4a4a4a" stroke={INK} strokeWidth={2} /></g>)}
      {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={110} cy={994 - i * 7} rx={46} ry={6} fill="#d6d6d6" stroke={INK} strokeWidth={2} />)}
      <line x1={300} y1={1006} x2={430} y2={1006} stroke="#6a6a70" strokeWidth={5} />
      <g><line x1={330} y1={1006} x2={330} y2={1070} stroke="#8a8a90" strokeWidth={4} /><ellipse cx={330} cy={1080} rx={14} ry={10} fill="#8a8a90" stroke={INK} strokeWidth={2} /></g>
      <g><line x1={368} y1={1006} x2={368} y2={1070} stroke="#8a8a90" strokeWidth={4} /><path d="M368 1070 q-14 16 0 34 q14 -18 0 -34" fill="none" stroke="#8a8a90" strokeWidth={3} /></g>
      <g><line x1={404} y1={1006} x2={404} y2={1076} stroke="#8a8a90" strokeWidth={4} /><rect x={392} y={1076} width={24} height={30} rx={3} fill="#6a6a70" stroke={INK} strokeWidth={2} /></g>
    </g>
    {/* pendant lamps (cords run up to the ceiling) */}
    {LAMPS.map((x) => <Lamp key={x} x={x} />)}
  </g>
);
const Stove: React.FC<{ t: number }> = ({ t }) => {
  const fl = (i: number) => 14 + 6 * Math.sin(t * 0.9 + i * 1.7);
  return (
    <g>
      <rect x={430} y={1494} width={276} height={FLOOR - 1494} fill="url(#ex1-steel)" stroke={INK} strokeWidth={3} />
      <rect x={422} y={1480} width={292} height={16} rx={3} fill="#9a9aa0" stroke={INK} strokeWidth={3} />
      {[466, 512, 624, 670].map((x) => <g key={x}><circle cx={x} cy={1522} r={10} fill="#2a2a2e" stroke={INK} strokeWidth={2} /><line x1={x} y1={1522} x2={x} y2={1513} stroke="#bbb" strokeWidth={2} /></g>)}
      <rect x={452} y={1546} width={232} height={206} rx={6} fill="#2a2a2e" stroke={INK} strokeWidth={3} />
      <rect x={478} y={1592} width={180} height={106} rx={4} fill="#20160f" stroke={INK} strokeWidth={2} />
      <rect x={482} y={1596} width={172} height={98} fill="#3a2414" opacity={0.6} />
      <rect x={468} y={1558} width={200} height={10} rx={5} fill="#b0b0b6" stroke={INK} strokeWidth={2} />
      {/* burner + flame under the pan */}
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${528 + i * 16} 1478 q-4 ${-fl(i) * 0.6} 0 ${-fl(i)} q4 ${fl(i) * 0.4} 0 ${fl(i)}`} fill="#ffb24a" opacity={0.85} />)}
      <path d="M506 1480 L516 1466 L632 1466 L642 1480" fill="none" stroke="#0e0e10" strokeWidth={7} strokeLinejoin="round" />
      <Glow at={[574, 1466]} r={110} color="#ff9d45" a={0.4} />
    </g>
  );
};
const Counter: React.FC = () => (
  <g>
    <rect x={714} y={1452} width={88} height={FLOOR - 1452} fill="#3a3029" stroke={INK} strokeWidth={3} />
    <rect x={726} y={1480} width={64} height={260} fill="none" stroke="#2a221c" strokeWidth={3} />
    <rect x={700} y={1434} width={186} height={20} rx={3} fill="#6e5e4e" stroke={INK} strokeWidth={3} />
    <line x1={704} y1={1438} x2={882} y2={1438} stroke="#a08c76" strokeWidth={2} />
    {/* foot rail */}
    <line x1={802} y1={1692} x2={884} y2={1692} stroke="#7c7c84" strokeWidth={8} strokeLinecap="round" />
    <line x1={846} y1={1692} x2={846} y2={FLOOR} stroke="#5a5a60" strokeWidth={5} />
    {/* a finished short stack waiting on the pass (golden = done right) */}
    <ellipse cx={750} cy={1432} rx={40} ry={6} fill="#d6d6d6" stroke={INK} strokeWidth={2} />
    {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={750} cy={1424 - i * 8} rx={32} ry={6} fill="#dca24c" stroke={INK} strokeWidth={2} />)}
  </g>
);
const Steam: React.FC<{ t: number; at: V; a: number }> = ({ t, at, a }) => (
  <g>
    {[0, 1, 2].map((i) => {
      const ph = (t * 0.018 + i / 3) % 1, x = at[0] - 30 + i * 30 + Math.sin(ph * 6 + i) * 14, y = at[1] - 24 - ph * 170;
      return <path key={i} d={`M${x} ${y + 40} q-12 -20 0 -40 q12 -20 0 -40`} fill="none" stroke="#ffffff" strokeWidth={12} strokeLinecap="round" opacity={Math.sin(ph * Math.PI) * 0.12 * a} />;
    })}
  </g>
);

// ---------------------------------------------------------------- camera
type C = { z: number; fx: number; fy: number };
const lerpC = (a: C, b: C, u: number): C => ({ z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), u)), fx: lerp(a.fx, b.fx, u), fy: lerp(a.fy, b.fy, u) });
const C0: C = { z: 0.9, fx: 640, fy: 1335 }, C0b: C = { z: 0.95, fx: 630, fy: 1350 };
const CH: C = { z: 0.86, fx: 650, fy: -627 }, CH2: C = { z: 0.9, fx: 720, fy: -580 };
const CP: C = { z: 1.0, fx: 930, fy: -190 };
const CE: C = { z: 0.8, fx: 720, fy: 1320 }, CE2: C = { z: 0.83, fx: 712, fy: 1326 };
const quint = (u: number) => { u = clamp(u); return u < 0.5 ? 16 * u ** 5 : 1 - (-2 * u + 2) ** 5 / 2; };
const camAt = (t: number): C => {
  if (t < 94) return lerpC(C0, C0b, inertia(Math.max(0, t) / 94));
  if (t < 112) return lerpC(C0b, CH, quint((t - 94) / 18));
  if (t < 146) return lerpC(CH, CH2, sm(112, 146, t));
  if (t < DROP) return lerpC(CH2, CP, ease.inOut((t - 146) / 20));
  if (t < SPLAT) {
    const z = Math.exp(lerp(Math.log(CP.z), Math.log(CE.z), sm(DROP, SPLAT, t)));
    const follow = fallAt(t).p[1] + (CY - 1080) / z;
    const fy = lerp(lerp(CP.fy, follow, sm(DROP, DROP + 10, t)), CE.fy, sm(188, SPLAT, t));
    return { z, fx: lerp(CP.fx, CE.fx, sm(DROP + 4, SPLAT, t)), fy };
  }
  return lerpC(CE, CE2, sm(SPLAT, 270, t));
};

// ---------------------------------------------------------------- the scene
export const ScenePancake: React.FC<{ t: number }> = ({ t }) => {
  const c = camAt(t), sh = shake(t, SPLAT, 9, 12);
  const prev = camAt(t - 1), vel = Math.abs(c.fy - prev.fy) * c.z;
  const you = youAt(t), cake = cakeAt(t);
  const c1 = c1Pose(t), splatK = clamp((t - SPLAT) / 4);
  const rock = t > FALL0 ? 12 * Math.exp(-(t - FALL0) / 9) * Math.abs(Math.sin((t - FALL0) * 0.35)) : 0;
  const pop = (a: number, b: number) => ({ k: ease.back(clamp((t - a) / 6)), op: clamp((t - a) / 2) * (1 - sm(b - 5, b, t)) });
  const b1 = pop(17, 62), b2 = pop(75, 101), b3 = pop(233, 260);
  const h1 = headW(C1, c1), h2 = headW(C2, backPose(t, C2));
  const perfV = t < LAND2 ? 1 : t < LAND4 ? 2 : 3;
  const perfOp = t < 100 ? sm(LAND1 - 1, LAND1 + 2, t) * (1 - sm(94, 100, t)) : sm(233, 238, t);
  const tu = clamp((t - FLIP) / 32), tries = Math.round(Math.pow(1000, tu));
  const triesOp = sm(FLIP - 1, FLIP + 2, t) * (1 - sm(186, 194, t));
  const glint = t >= LAND4 ? clamp((t - LAND4) / 14, 0, 2) : -1;
  const pan4 = panC(you.g);
  const focus = sm(144, 158, t) * (1 - sm(178, 196, t)), fa = t < DROP ? PEEL_P : fallAt(t).p;
  const fpx = 540 + (fa[0] - c.fx) * c.z, fpy = CY + (fa[1] - c.fy) * c.z;
  return (
    <g>
      <defs>
        <linearGradient id="ex1-cake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0c068" /><stop offset="1" stopColor="#c98a36" /></linearGradient>
        <linearGradient id="ex1-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8a8a90" /><stop offset="0.5" stopColor="#6e6e74" /><stop offset="1" stopColor="#4a4a50" /></linearGradient>
        <linearGradient id="ex1-ceilfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0.5} /><stop offset="0.55" stopColor="#000" stopOpacity={0.12} /><stop offset="0.92" stopColor="#000" stopOpacity={0.05} /><stop offset="1" stopColor="#000" stopOpacity={0.45} /></linearGradient>
        <linearGradient id="ex1-corner" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.55} /></linearGradient>
        <linearGradient id="ex1-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd9a0" stopOpacity={0.16} /><stop offset="1" stopColor="#ffd9a0" stopOpacity={0} /></linearGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#0b0908" />
      <g transform={`translate(${540 + sh[0]} ${CY + sh[1]}) scale(${c.z}) translate(${-c.fx} ${-c.fy})`}>
        {CEILING}
        <Peel t={t} />
        {t > PEEL && t < DROP + 30 && <Particles f={t} f0={150} n={7} at={[PEEL_P[0], PEEL_P[1] + 40]} seed={31} speed={[0.5, 2]} dir={180} cone={60} gravity={0.25} life={[30, 40]} spin={10} spread={10}
          draw={(p) => <path d="M-5 -3 L6 -2 L3 4 L-4 3 Z" transform={`translate(${p.x} ${p.y}) rotate(${p.rot}) scale(${p.s})`} fill="#2a1b10" opacity={p.a} />} />}
        <Room />
        {/* back plane: little tables, C2 and C3, then a haze so they sit behind */}
        <Table x={C2X + 112} />
        <Table x={C3X + 112} />
        <Stool x={C2X} y={BACKF} s={BS} />
        <Stool x={C3X} y={BACKF} s={BS} />
        <Hero x={C2X} y={BACKF} s={BS} flip pose={backPose(t, C2)} look={BACK_LOOK} shadow={0} />
        <Hero x={C3X} y={BACKF} s={BS} flip pose={backPose(t, C3)} look={BACK_LOOK} shadow={0} />
        <rect x={714} y={CORN} width={1200} height={BACKF - CORN + 4} fill="#0e0b09" opacity={0.36} />
        {/* front plane */}
        <Stove t={t} />
        <Counter />
        <Pan g={you.g} cake={cake.air ? null : cake} />
        <Steam t={t} at={pan4} a={cake.air ? 0.4 : 1} />
        <Hero x={YX} y={FLOOR} s={YS} pose={you.pose} look={YOU_LOOK} shadow={0.45} hold={(j) => <g><Apron j={j} /><ChefHat j={j} /></g>} />
        <Stool x={C1X} y={FLOOR} rock={rock} />
        <Hero x={C1X} y={FLOOR} s={CS} flip pose={c1} look={GREY_LOOK} shadow={t > FALL1 ? 0.4 : 0} hold={(j) => (t >= SPLAT ? <Drape j={j} k={splatK} /> : null)} />
        {cake.air && [4, 2].map((d, i) => { const g = cakeAt(t - d); return g.air ? <g key={d} opacity={0.12 + 0.1 * i} transform={`translate(${g.p[0]} ${g.p[1]}) rotate(${g.rot})`}><CakeSide flex={g.flex} /></g> : null; })}
        {cake.air && <g transform={`translate(${cake.p[0]} ${cake.p[1]}) rotate(${cake.rot})`}><CakeSide flex={cake.flex} /></g>}
        <Falling t={t} />
        {t >= SPLAT && t < SPLAT + 40 && <Particles f={t} f0={SPLAT} n={16} at={HIT_PT} seed={57} speed={[4, 11]} dir={0} cone={150} gravity={0.7} life={[20, 34]} spin={16} floor={FLOOR}
          draw={(p) => <path d="M-6 -3 L7 -2 L3 5 L-5 3 Z" transform={`translate(${p.x} ${p.y}) rotate(${p.rot}) scale(${p.s})`} fill="#24170e" stroke="#0a0705" strokeWidth={1.5} opacity={p.a} />} />}
        {/* the final perfect flip: gold */}
        {glint >= 0 && <Glow at={[pan4[0], pan4[1] - 10]} r={200} color={GOLD} a={0.22 + 0.5 * (1 - clamp(glint / 1.4))} />}
        {glint >= 0 && <Rings t={t} t0={LAND4} at={[pan4[0], pan4[1]]} gold n={2} r1={150} dur={20} w={6} squash={0.45} />}
        {glint >= 0 && glint < 1 && (() => {
          const s = Math.sin(glint * Math.PI) * 34, x = pan4[0] + 36, y = pan4[1] - 22;
          return <path d={`M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z`} fill="#fff4cf" stroke={GOLD} strokeWidth={2} />;
        })()}
        {/* bubbles (one at a time) */}
        {b1.op > 0 && <Bubble x={830} y={1010} s="NATURAL TALENT!" tail={[h1[0] - 20, h1[1] - 60]} k={b1.k} op={b1.op} />}
        {b2.op > 0 && <Bubble x={1050} y={1020} s="SO LUCKY." tail={[h2[0] - 6, h2[1] - 46]} k={b2.k} op={b2.op} />}
        {b3.op > 0 && <Bubble x={1090} y={1140} s="HA HA!" tail={[h2[0] - 10, h2[1] - 44]} k={b3.k} op={b3.op} />}
      </g>
      {/* focus: the frame darkens around the pancake that is about to let go, and follows it down */}
      {focus > 0 && (
        <g>
          <defs><radialGradient id="ex1-focus" cx={fpx} cy={fpy} r={640} gradientUnits="userSpaceOnUse"><stop offset="0.16" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.72} /></radialGradient></defs>
          <rect x={0} y={0} width={1080} height={1920} fill="url(#ex1-focus)" opacity={focus} />
        </g>
      )}
      {/* whip-tilt motion streaks */}
      {vel > 40 && Array.from({ length: 16 }, (_, k) => (
        <rect key={k} x={(k * 167) % 1080} y={((k * 331) % 1400) + 200} width={3 + (k % 3)} height={300 + ((k * 97) % 400)} fill="#fff" opacity={clamp((vel - 40) / 160) * 0.22} />
      ))}
      <Count x={560} y={770} label="PERFECT" value={`${perfV}`} c={GOLD} size={72} k={bump(t, [LAND1, LAND2, LAND4], 10)} op={perfOp} />
      <Count x={540} y={780} label="TRIES" value={fmt(tries)} c={RED} size={96} k={bump(t, [FLIP + 32], 10)} op={triesOp} />
    </g>
  );
};
