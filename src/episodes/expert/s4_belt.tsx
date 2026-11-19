// Scene 4 (belt) of "Every expert was once a beginner." — 290 frames (9.7 s), the climax. Quote: "A black belt / is a white belt
// that never quit." (line 2 pops on the FLIP, local 173). Beats (local): 2, 21, 40, 59, 78, 97, 116, 135, 154, 173, 192, 211, 230, 249, 268,
// 287.
// t 0-20    OPEN: extreme close-up, front view: YOU's own hands tie a crisp WHITE belt over a white gi (tuck 1-8, cinch 10-14).
// t 21      CUT to the dojo, grey day: wall, ensō scroll, belt rack (white -> black), window, tatami; 4 grey students kneel at the back-left.
//           YOU (white gi, white belt, tag YOU) vs a bigger grey partner in a dark gi + black belt. Static stage camera. Red FALLS 0.
//           Every attack: YOU CHARGES in (lunge with speed lines, u -19..-11 before the landing), grabs, and is countered + thrown a
//           DIFFERENT way, landing flat on his back on a beat (slam, dust, mat ripple, FALLS +1, belt one shade darker):
// t 21-40   charge 1 -> OUTER REAP (osoto gari): thrown backward on a high arc, lands 40. Students laugh (HA HA 42-57). Push-in on the belt
//           41-49, he springs up 48-59 ...
// t 59-78   ... charge 2 -> FOOT SWEEP (de ashi barai): legs swept out from under him, body drops flat, lands 78. HA HA 80-92 (fading).
//           Push-in 79-89, he gets up again 87-102 (fist clenched, chin up). The laughing dies (95+).
// t 103-149 TIME-LAPSE (hard cuts 103, 122, 140, 149; the window changes season: autumn leaves, rain, snow, spring sun):
//           103 charge 3 -> HIP THROW (o goshi): the partner turns in, YOU flips over his hip (flight 108-116), lands 116 beyond him. FALLS 3.
//           122 charge 4 (closer framing, both shifted left) -> SACRIFICE THROW (tomoe nage): the partner drops on his back, foot in
//           YOU's belly, YOU flips over his head and lands 135 beyond him. FALLS 50.
//           140 mid-air (foot sweep), lands 145: FALLS 1,000.  149 mid-air (outer reap), lands 154: FALLS 10,000.
//           Each landing: a quick punch-in on the darker belt. Students stop laughing, lean in, then nod (156+).
// t 154-173 the 10,000th fall: he gets up in one move (155-166), grabs his belt ends, YANKS the knot (170-173) while the camera pushes
//           into the knot.
// t 173     FLIP: white flash, the belt is fully BLACK (gold glint) and we are on the CHAMPIONSHIP STAGE: low hero angle on YOU
//           (173-178), then a pull-back 178-197 to the wide stage: raised lit mat with an LED edge strip, two big LED side screens (live
//           feed of the fighters) + centre screen (FINAL clock), moving spotlights cutting through haze, packed tiers with camera
//           flashes, photographers at the stage front, referee, the big champion (dark gi).
// t 186-194 both bow; 196 referee's "hajime" chop.
// t 199-211 YOU EXPLODES in (lunge 199-203, spin 203-207) and loads the champion on his back (207-211).
// t 211-230 ONE shoulder throw (ippon seoi nage) in slow-mo: the champion high over YOU's shoulder, upside down at the top (~219-223),
//           his back slams the mat at 230 (beat) — the ONLY shake, ripple + dust. 232: referee's arm up = IPPON, screens -> gold IPPON,
//           gold burst, rings, sparks, crowd erupts with flashes, counter FALLS 10,000 -> gold CHAMPION. YOU rises (236-244) and punches
//           a fist up (244-252, gold glow).
// t 236-268 crane up to the whole arena in gold.
// t 268-283 hold the triumphant wide: YOU fist pumping (gold glow, gold YOU tag), crowd standing, flashes, gold beams, IPPON on every
//           screen, the champion flat on the mat, slow 4 % push.
// t 284-289 fast whip pan right (horizontal motion blur + white/gold streaks) — loops into frame 0 of the film.
// Sound cues (local frames): belt cloth rustle 0-9 · knot cinch snap 12 · dojo room tone 21-172 · YOU's charge (feet stomp + kiai) 21, 59,
//   103, 122 · grab / gi snap 29, 67, 111, 130 · counter whoosh: reap 33, sweep 71, hip-turn 107, partner drops back 127 · body slam on the
//   mat + hand slap 40, 78, 116, 135, 145, 154 (each with a counter tick) · students laugh 41-58 (big), 79-92 (thinner) · cut whooshes 103,
//   122, 140, 149 · rain 122-139 · snow hush 140-148 · effort grunts getting up 50, 90, 156 · knot yank snap + flash hit 173 (FLIP) ·
//   arena: crowd roar-in 173, pull-back whoosh 178-196, crowd murmur 178-229, spotlight hum, camera shutters 173-284 · bows 188 · referee
//   "Hajime!" 196 · explode-in stomp + kiai 199, spin 204, load grunt 208 · slow-mo whoosh / heartbeat 211-229 · back hits the mat (big
//   boom) 230 · referee "IPPON!" + gold hit 232 · crowd erupts 232-283 (roar peaks 250, chant/applause
//   swell 262-283) · fist punch 246, fist pumps 259, 269, 279 · gold shimmer / confetti sparkle 238-283 · whip-pan whoosh 284-289
//   (cut into the loop).
import React from "react";
import { V, clamp, ease, hash, lerp, lerpV } from "../../kit/core";
import { BONE, HIP_H, Hero, HeroLook, Joints, Pose, mixPose, solvePose } from "../../kit/hero";
import { Dust, Glow, ImpactRing, Particles, Rays, drawSpark } from "../../kit/fx";
import { springF } from "../../kit/motion";
import { Bubble, Count, EMOTE, GOLD, GREY_LOOK, INK, RED, Rings, SANS, YOU_LOOK, YouTag, bump, fmt, shake } from "./common";

const H = HIP_H, AR = BONE.uArm + BONE.fArm, LEG = BONE.thigh + BONE.shin, D2R = Math.PI / 180;
const FLIP = 173, LEN = 290;
const IN_DOJO = 21; // opening close-up -> dojo
const LAND = [40, 78, 116, 135, 145, 154]; // YOU's back hits the mat
const CUTS = [103, 122, 140, 149]; // time-lapse cuts
const FALLS = [1, 2, 3, 50, 1000, 10000];
type ThrowKind = "osoto" | "sweep" | "hip" | "tomoe";
const KIND: ThrowKind[] = ["osoto", "sweep", "hip", "tomoe", "sweep", "osoto"];
const HAJIME = 196, ENTRY = 199, LOADT = 207, FLY0 = 211, IMPACT = 230, IPPON = 232, CRANE_END = 268, WHIP = 284;

// ---------------------------------------------------------------- small maths
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
const dirV = (deg: number, len: number): V => [Math.sin(deg * D2R) * len, -Math.cos(deg * D2R) * len];
const angOf = (v: V) => Math.atan2(v[0], -v[1]) / D2R;
const vadd = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const vsub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
const vmul = (a: V, k: number): V => [a[0] * k, a[1] * k];
const vrot = (v: V, deg: number): V => { const a = deg * D2R, c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
const vnorm = (v: V): V => { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; };
const bez = (a: V, b: V, c: V, u: number): V => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * b[0] + u * u * c[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * b[1] + u * u * c[1]];
const P = (q: V) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
const grey = (v: number) => { const c = Math.round(clamp(v, 0, 255)); return `rgb(${c},${c},${c})`; };
/** Catmull-Rom through [x, point] keys */
const spl = (keys: [number, V][], x: number): V => {
  const n = keys.length;
  if (x <= keys[0][0]) return keys[0][1];
  if (x >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (i < n - 2 && x > keys[i + 1][0]) i++;
  const p0 = keys[Math.max(0, i - 1)][1], p1 = keys[i][1], p2 = keys[i + 1][1], p3 = keys[Math.min(n - 1, i + 2)][1];
  const u = (x - keys[i][0]) / (keys[i + 1][0] - keys[i][0]), u2 = u * u, u3 = u2 * u;
  const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
};
const spn = (keys: [number, number][], x: number) => spl(keys.map(([k, v]) => [k, [v, 0]] as [number, V]), x)[0];
/** move a pose's root by dx (local units) without moving the body */
const shiftPose = (p: Pose, dx: number): Pose => ({ ...p, hip: [p.hip[0] + dx, p.hip[1]], fN: [p.fN[0] + dx, p.fN[1]], fF: [p.fF[0] + dx, p.fF[1]] });

/** pose mix where a grounded foot that travels is lifted on an arc (a step, not a slide) */
const mixP = (a: Pose, b: Pose, k: number): Pose => {
  const p = mixPose(a, b, k);
  const lift = (fa: V, fb: V) => (Math.abs(fa[1]) < 6 && Math.abs(fb[1]) < 6 ? Math.min(36, Math.abs(fb[0] - fa[0]) * 0.3) * Math.sin(Math.PI * clamp(k)) : 0);
  return { ...p, fN: [p.fN[0], p.fN[1] - lift(a.fN, b.fN)], fF: [p.fF[0], p.fF[1] - lift(a.fF, b.fF)] };
};
type PK = [number, Pose | ((u: number) => Pose)];
/** keyed poses: at frame k[0] the pose k[1] is reached, eased in between; functions are evaluated at the current frame */
const keyed = (u: number, ks: PK[]): Pose => {
  const g = (k: PK) => (typeof k[1] === "function" ? k[1](u) : k[1]);
  if (u <= ks[0][0]) return g(ks[0]);
  for (let i = 1; i < ks.length; i++) if (u < ks[i][0]) return mixP(g(ks[i - 1]), g(ks[i]), ease.inOut((u - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0])));
  return g(ks[ks.length - 1]);
};

// ---------------------------------------------------------------- figures in the world (k = facing: 1 right, -1 left, between = turning)
type Fig = { pose: Pose; root: V; s: number; k: number };
const kk = (k: number) => (k < 0 ? -1 : 1) * Math.max(0.25, Math.abs(k));
const wpt = (f: Fig, p: V): V => [f.root[0] + f.k * f.s * p[0], f.root[1] + f.s * p[1]];
const lpt = (f: Fig, w: V): V => [(w[0] - f.root[0]) / (kk(f.k) * f.s), (w[1] - f.root[1]) / f.s];
/** shoulder-relative hand target that puts the hand on world point w (blended with the current target by a) */
const reachTo = (f: Fig, w: V, cur: V, a: number): V => {
  if (a <= 0) return cur;
  const sh = solvePose(f.pose).sh, l = lpt(f, w);
  return lerpV(cur, [l[0] - sh[0], l[1] - sh[1]], clamp(a));
};
const torsoFrame = (j: Joints) => {
  const u = vnorm(vsub(j.sh, j.hip)), n: V = [-u[1], u[0]];
  return { u, n, at: (a: number, b: number): V => [j.hip[0] + u[0] * a + n[0] * b, j.hip[1] + u[1] * a + n[1] * b] };
};
const knotL = (j: Joints) => torsoFrame(j).at(23, 35);
const knotW = (f: Fig) => wpt(f, knotL(solvePose(f.pose)));
const FigView: React.FC<{ f: Fig; look: HeroLook; hold?: (j: Joints) => React.ReactNode; shadow?: number }> = ({ f, look, hold, shadow = 0.3 }) => (
  <g transform={`translate(${f.root[0]} 0) scale(${f.k} 1) translate(${-f.root[0]} 0)`}>
    <Hero x={f.root[0]} y={f.root[1]} s={f.s} pose={f.pose} look={look} hold={hold} shadow={shadow} />
  </g>
);

// ---------------------------------------------------------------- the gi: jacket + belt + near sleeve, drawn on the hero (Hero.hold)
const W_LIMB = BONE.width * 1.85;
type GiProps = {
  j: Joints; gi: string; collar?: string; bv?: number; beltInk?: string; body?: string; wMul?: number;
  tips?: [V, V] | null; hold?: number; sway?: number; shine?: number; noBelt?: boolean;
};
const Gi: React.FC<GiProps> = ({ j, gi, collar, bv = 246, beltInk = INK, body = "#f7f7f5", wMul = 1, tips, hold = 0, sway = 0, shine = 0, noBelt }) => {
  const { u, n, at } = torsoFrame(j);
  const S = (a: number, b: number) => P(at(a, b * wMul));
  const jacket = `M${S(-30, -27)} L${S(106, -27)} Q${S(134, -28)} ${S(132, -4)} L${S(127, 13)} Q${S(119, 29)} ${S(98, 29)} L${S(40, 30)} L${S(-30, 31)} Z`;
  const belt = grey(bv), stitch = bv > 128 ? grey(bv - 62) : grey(bv + 48);
  // the two hanging ends: gravity, or along the belly toward the legs when he lies on his back
  const K0 = at(17, 41 * wMul), K1 = at(23, 43 * wMul);
  const wl = clamp((-n[1] - 0.3) / 0.5);
  const d = vnorm(lerpV([0, 1], [-u[0], -u[1]], wl));
  let T0 = vadd(K0, vmul(vrot(d, -10 + sway), 56)), T1 = vadd(K1, vmul(vrot(d, 12 + sway * 0.8), 47));
  if (tips && hold > 0) { T0 = lerpV(T0, tips[0], hold); T1 = lerpV(T1, tips[1], hold); }
  const band = (a: V, b: V, w: number) => {
    const t = vnorm(vsub(b, a)), p: V = [(-t[1] * w) / 2, (t[0] * w) / 2];
    return `M${P(vadd(a, p))} L${P(vadd(b, p))} L${P(vsub(b, p))} L${P(vsub(a, p))} Z`;
  };
  const w = W_LIMB * wMul, m = lerpV(j.eN, j.wN, 0.6);
  const line = (d: string, c: string, sw: number) => <path d={d} fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />;
  const sy = lerp(-34, 52, shine);
  return (
    <g>
      <path d={jacket} fill={gi} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      {line(`M${S(127, -8)} Q${S(112, 22)} ${S(38, 28)}`, INK, 13)}
      {line(`M${S(127, -8)} Q${S(112, 22)} ${S(38, 28)}`, collar ?? gi, 7.5)}
      {!noBelt && <g>
        <path d={`M${S(11, -30)} L${S(35, -30)} L${S(35, 31)} L${S(11, 31)} Z`} fill={belt} stroke={beltInk} strokeWidth={3} strokeLinejoin="round" />
        {[17, 23, 29].map((a) => <path key={a} d={`M${S(a, -27)} L${S(a, 27)}`} stroke={stitch} strokeWidth={1.3} opacity={0.8} />)}
        <path d={band(K1, T1, 10.5)} fill={belt} stroke={beltInk} strokeWidth={2.6} strokeLinejoin="round" />
        <path d={band(K0, T0, 10.5)} fill={belt} stroke={beltInk} strokeWidth={2.6} strokeLinejoin="round" />
        <path d={`M${S(10, 27)} L${S(36, 27)} L${S(36, 47)} L${S(10, 47)} Z`} fill={belt} stroke={beltInk} strokeWidth={3} strokeLinejoin="round" />
        <path d={`M${S(13, 30)} L${S(33, 44)}`} stroke={beltInk} strokeWidth={2.4} />
        {shine > 0 && shine < 1 && <g style={{ mixBlendMode: "screen" }} opacity={Math.sin(Math.PI * shine)}>
          <path d={`M${S(8, sy - 12)} L${S(48, sy + 2)} L${S(48, sy + 16)} L${S(8, sy + 2)} Z`} fill={GOLD} />
        </g>}
      </g>}
      {line(`M${P(j.sh)} L${P(j.eN)} L${P(m)}`, INK, w * 1.3 + 6)}
      {line(`M${P(j.sh)} L${P(j.eN)} L${P(m)}`, gi, w * 1.3)}
      {line(`M${P(m)} L${P(j.wN)}`, INK, w * 0.94 + 6)}
      {line(`M${P(m)} L${P(j.wN)}`, body, w * 0.94)}
    </g>
  );
};
/** belt shade (grey value) after n landings; 7 = black (the flip) */
const SHADES = [246, 186, 146, 114, 86, 58, 34, 8];
const beltV = (t: number) => {
  if (t >= FLIP) return SHADES[7];
  let v = SHADES[0];
  for (let i = 0; i < LAND.length; i++) if (t >= LAND[i]) v = lerp(SHADES[i], SHADES[i + 1], sm(LAND[i] + 1, LAND[i] + 6, t));
  return v;
};
const fallsAt = (t: number) => { let n = 0; for (let i = 0; i < LAND.length; i++) if (t >= LAND[i]) n = FALLS[i]; return n; };

// ---------------------------------------------------------------- DOJO staging
const GY = 1600, YS = 1.3, PS = 1.45;
type Stage = { ready: number; att: number; part: number };
const STD: Stage = { ready: 330, att: 520, part: 760 }, TOM: Stage = { ready: 90, att: 250, part: 470 };
const STAGES: Stage[] = [STD, STD, STD, TOM, STD, STD];
const shotOf = (t: number) => (t < CUTS[0] ? 0 : t < CUTS[1] ? 1 : t < CUTS[2] ? 2 : t < CUTS[3] ? 3 : 4);
const throwOf = (t: number) => { const s = shotOf(t); return s === 0 ? (t < LAND[1] - 19 ? 0 : 1) : s + 1; };
/** where YOU's hips land (world x) for each fall, and the root that lets the lie pose (hip local -104) sit there */
const HIP_PART_X = (st: Stage) => st.part - 120; // where the partner steps in for the hip throw
const landHipX = (i: number) => {
  const st = STAGES[i];
  switch (KIND[i]) {
    case "osoto": return st.att - 104 * YS;
    case "sweep": return st.att - 40;
    case "hip": return HIP_PART_X(st) + 300;
    case "tomoe": return st.part + 540;
  }
};
const LIE_HIP: V = [-104, -16];
const landRoot = (i: number) => landHipX(i) - LIE_HIP[0] * YS;

// ---------------------------------------------------------------- YOU's poses (face right)
const GUARD_Y = (t: number): Pose => ({ hip: [2 * Math.sin(t * 0.3), -H + 20 + 3 * Math.abs(Math.sin(t * 0.3))], lean: 18, head: 4, hN: [62, 8], hF: [46, 24], fN: [48, 0], fF: [-48, 0], elbow: 1 });
const LUNGE_Y: Pose = { hip: [30, -H + 30], lean: 36, head: 0, hN: [124, -26], hF: [104, -4], fN: [100, 0], fF: [-86, -8], elbow: 1 };
const gripY = (t: number): Pose => ({ hip: [3 * Math.sin(t * 0.16), -H + 14], lean: 12, head: 6, hN: [70, -10], hF: [60, 10], fN: [44, 0], fF: [-40, 0], elbow: 1 });
const KUZ_HIP: V = [-16, -H + 6];
const KUZ: Pose = { hip: KUZ_HIP, lean: -26, head: -14, hN: [80, -20], hF: [60, 0], fN: vadd(KUZ_HIP, dirV(136, LEG * 0.96)), fF: vadd(KUZ_HIP, dirV(182, LEG * 0.94)), elbow: 1 };
const SW_STEP: Pose = { hip: [10, -H + 12], lean: 14, head: 8, hN: [70, -10], hF: [60, 10], fN: [66, 0], fF: [-50, 0], elbow: 1 };
const HIP_LOADED: Pose = { hip: [40, -H + 2], lean: 42, head: 22, hN: [90, 20], hF: [80, 40], fN: [24, -16], fF: [-34, -8], elbow: 1 };
const TOM_PULL: Pose = { hip: [34, -H + 8], lean: 36, head: 20, hN: [90, 30], hF: [80, 46], fN: [44, -6], fF: [-36, 0], elbow: 1 };
/** osoto: thrown backward on an arc, legs flung up, the near arm rising for the slap */
const flyOsoto = (x: number): Pose => {
  const p = 0.35 * x + 0.65 * x * x;
  const hip = bez(KUZ_HIP, [-52, -262], LIE_HIP, p);
  const aN = spn([[0, 136], [0.5, 28], [1, 72]], x), aF = spn([[0, 182], [0.55, 44], [1, 68]], x);
  return {
    hip, lean: lerp(-26, -90, p * p * (3 - 2 * p)), head: lerp(-14, 26, sm(0, 0.45, x)),
    hN: spl([[0, KUZ.hN], [0.35, [-60, -104]], [0.72, [8, -134]], [1, [118, 16]]], x),
    hF: spl([[0, KUZ.hF], [0.5, [44, -90]], [1, [62, -104]]], x),
    fN: vadd(hip, dirV(aN, LEG * 0.96)), fF: vadd(hip, dirV(aF, LEG * 0.9)), elbow: 1,
  };
};
/** foot sweep: legs swept out forward to horizontal, the body drops flat (start = the step pose in the landing frame) */
const flySweep = (x: number, st: Pose): Pose => {
  const p = 0.3 * x + 0.7 * x * x;
  const hip = bez(st.hip, [st.hip[0] - 12, -206], LIE_HIP, p);
  const a0N = angOf(vsub(st.fN, st.hip)), a0F = angOf(vsub(st.fF, st.hip));
  const aN = spn([[0, a0N], [0.3, 76], [0.7, 98], [1, 72]], x), aF = spn([[0, a0F], [0.45, 116], [0.8, 92], [1, 70]], x);
  return {
    hip, lean: spn([[0, st.lean], [0.35, -40], [1, -90]], x), head: lerp(st.head, 26, sm(0, 0.5, x)),
    hN: spl([[0, st.hN], [0.4, [60, -118]], [0.8, [10, -134]], [1, [118, 16]]], x),
    hF: spl([[0, st.hF], [0.5, [40, -96]], [1, [62, -104]]], x),
    fN: vadd(hip, dirV(aN, LEG * lerp(0.92, 0.96, sm(0, 0.3, x)))), fF: vadd(hip, dirV(aF, LEG * 0.9)), elbow: 1,
  };
};
/** thrown forward over the partner (hip throw / tomoe): a forward flip of 270° on a high arc, landing on the back */
const flyOver = (x: number, st: Pose, ctrl: V): Pose => {
  const p = 0.4 * x + 0.6 * x * x;
  const hip = bez(st.hip, ctrl, LIE_HIP, p);
  const a0N = angOf(vsub(st.fN, st.hip)), a0F = angOf(vsub(st.fF, st.hip));
  return {
    hip, lean: lerp(st.lean, 270, p), head: lerp(st.head, 26, sm(0.3, 1, x)),
    hN: spl([[0, st.hN], [0.5, [-30, -120]], [1, [118, 16]]], x),
    hF: spl([[0, st.hF], [0.5, [40, -100]], [1, [62, -104]]], x),
    fN: vadd(hip, dirV(spn([[0, a0N], [0.5, 300], [1, 432]], x), LEG * 0.95)), fF: vadd(hip, dirV(spn([[0, a0F], [0.5, 318], [1, 428]], x), LEG * 0.9)), elbow: 1,
  };
};
/** flat on his back after landing u frames ago: legs slam down, breathing, the slap hand settles */
const lieY = (u: number): Pose => {
  const bounce = u >= 0 && u < 5 ? Math.sin((u / 5) * Math.PI) * 7 : 0;
  const hip: V = [LIE_HIP[0], LIE_HIP[1] - bounce - 1.6 * Math.sin(u * 0.45) * clamp((u - 4) / 6)];
  const aL = lerp(72, 90, ease.in(clamp(u / 3))) - (u >= 3 && u < 7 ? Math.sin(((u - 3) / 4) * Math.PI) * 5 : 0);
  return {
    hip, lean: -90, head: lerp(26, 2, sm(0, 6, u)) - 10 * sm(6, 12, u),
    hN: lerpV([118, 16], [104, 20], sm(2, 8, u)), hF: lerpV([62, -104], [92, 22], sm(3, 9, u)),
    fN: vadd(hip, dirV(aL, LEG * 0.96)), fF: vadd(hip, dirV(aL - 3, LEG * 0.92)), elbow: 1,
  };
};
const SIT_Y: Pose = { hip: [-96, -26], lean: 26, head: 6, hN: [-50, 124], hF: [-38, 128], fN: [-34, 0], fF: [86, -5], elbow: 1 };
const SIT_DET: Pose = { ...SIT_Y, lean: 30, head: -8, hN: [64, 4], hF: [-38, 128] };
const KNEE_Y: Pose = { hip: [-52, -104], lean: 16, head: -6, hN: [52, 70], hF: [20, 112], fN: [18, 0], fF: [-140, -4], elbow: 1 };
const KNEE2 = shiftPose(KNEE_Y, -50);
const STAND_Y: Pose = { hip: [0, -H + 2], lean: 4, head: -12, hN: [28, AR - 26], hF: [-10, AR - 24], fN: [26, 0], fF: [-28, 0], elbow: 1 };
const GRAB_Y: Pose = { hip: [0, -H + 2], lean: 8, head: 30, hN: [30, 100], hF: [16, 108], fN: [26, 0], fF: [-28, 0], elbow: 1 };
const YANK_Y: Pose = { hip: [0, -H + 6], lean: 2, head: 20, hN: [70, 74], hF: [56, 92], fN: [28, 0], fF: [-30, 0], elbow: 1 };
const UP_DX = -90; // he gets up where his hips were
const standX = (i: number) => landRoot(i) + UP_DX * YS;

/** YOU in the dojo: pose, root x, contact weight with the partner, belt ends held */
const youDojo = (t: number): { pose: Pose; x: number; grip: number; ends: number } => {
  const i = throwOf(t), u = t - LAND[i], st = STAGES[i], LR = landRoot(i), kind = KIND[i];
  const inLR = (p: Pose, rootX: number) => shiftPose(p, (rootX - LR) / YS);
  if (u < -11) { // the charge
    const x0 = i === 1 ? standX(0) : st.ready;
    const pose = keyed(u, [[-19, (q) => GUARD_Y(q + LAND[i])], [-15, LUNGE_Y], [-11, (q) => gripY(q + LAND[i])]]);
    return { pose, x: lerp(x0, st.att, sm(-18, -11, u)), grip: sm(-14, -11, u), ends: 0 };
  }
  if (u < 0) {
    const g = gripY(t);
    if (kind === "osoto") {
      if (u < -7) return { pose: mixP(g, KUZ, sm(-11, -7, u)), x: st.att, grip: 1, ends: 0 };
      const x = (u + 7) / 7;
      return { pose: flyOsoto(x), x: st.att, grip: 1 - sm(0, 0.33, x), ends: 0 };
    }
    if (kind === "sweep") {
      if (u < -8) return { pose: inLR(mixP(g, SW_STEP, sm(-11, -8, u)), st.att), x: LR, grip: 1, ends: 0 };
      const x = (u + 8) / 8;
      return { pose: flySweep(x, inLR(SW_STEP, st.att)), x: LR, grip: 1 - sm(0.2, 0.6, x), ends: 0 };
    }
    const LOADED = kind === "hip" ? HIP_LOADED : TOM_PULL;
    if (u < -8) return { pose: inLR(mixP(g, LOADED, sm(-11, -8, u)), st.att), x: LR, grip: 1, ends: 0 };
    const x = (u + 8) / 8;
    const ctrlW: V = kind === "hip" ? [HIP_PART_X(st) + 70, 1050] : [st.part + 150, 980];
    const ctrl: V = [(ctrlW[0] - LR) / YS, (ctrlW[1] - GY) / YS];
    return { pose: flyOver(x, inLR(LOADED, st.att), ctrl), x: LR, grip: 1 - sm(0.3, 0.7, x), ends: 0 };
  }
  const L = (q: number) => lieY(q);
  const UP = (q: number) => shiftPose(GUARD_Y(q + LAND[i]), UP_DX);
  if (i === 0) return { pose: keyed(u, [[0, L], [8, L], [12, SIT_Y], [15, KNEE2], [19, UP]]), x: LR, grip: 0, ends: 0 };
  if (i === 1) return { pose: keyed(u, [[0, L], [9, L], [13, SIT_Y], [16, SIT_DET], [20, KNEE2], [24, UP]]), x: LR, grip: 0, ends: 0 };
  if (i < 5) return { pose: keyed(u, [[0, L], [4, L], [9, SIT_DET]]), x: LR, grip: 0, ends: 0 };
  return { pose: keyed(u, [[0, L], [1, L], [4, SIT_Y], [8, KNEE_Y], [12, STAND_Y], [15, GRAB_Y], [16, GRAB_Y], [19, YANK_Y]]), x: LR, grip: 0, ends: sm(12.5, 15, u) };
};

// ---------------------------------------------------------------- the partner (grey, dark gi, black belt; faces left)
const P_GRIP = (t: number): Pose => ({ hip: [-3 * Math.sin(t * 0.16), -H + 14], lean: 12, head: 8, hN: [70, -10], hF: [60, 10], fN: [40, 0], fF: [-42, 0], elbow: 1 });
const P_READY = (t: number): Pose => ({ hip: [8, -H + 6 + 1.5 * Math.sin(t * 0.1)], lean: 8, head: 18, hN: [30, 100], hF: [14, 106], fN: [34, 0], fF: [-36, 0], elbow: 1 });
const P_IN_HIP: V = [30, -H + 16], P_SW_HIP: V = [44, -H + 26], P_FO_HIP: V = [54, -H + 46];
const P_IN: Pose = { hip: P_IN_HIP, lean: 22, head: 12, hN: [80, 0], hF: [70, 20], fN: vadd(P_IN_HIP, dirV(150, LEG * 0.95)), fF: [8, 0], elbow: 1 };
const P_REAP: Pose = { hip: P_SW_HIP, lean: 54, head: 24, hN: [100, 30], hF: [90, 60], fN: vadd(P_SW_HIP, dirV(-120, LEG * 0.95)), fF: [18, 0], elbow: 1 };
const P_FOLLOW: Pose = { hip: P_FO_HIP, lean: 66, head: 30, hN: [70, 80], hF: [60, 100], fN: vadd(P_FO_HIP, dirV(-140, LEG * 0.95)), fF: [24, 0], elbow: 1 };
const P_FOLLOW2: Pose = { hip: [46, -H + 30], lean: 44, head: 34, hN: [60, 96], hF: [44, 104], fN: [-50, 0], fF: [24, 0], elbow: 1 };
const P_SWL: Pose = { hip: [6, -H + 10], lean: 4, head: 10, hN: [70, -10], hF: [60, 10], fN: [20, -14], fF: [-36, 0], elbow: 1 };
const P_FSW: Pose = { hip: [0, -H + 16], lean: -12, head: 4, hN: [80, -40], hF: [64, -20], fN: [134, -16], fF: [-30, 0], elbow: 1 };
const P_SWF: Pose = { hip: [16, -H + 20], lean: 30, head: 28, hN: [70, 70], hF: [60, 86], fN: [60, 0], fF: [-30, 0], elbow: 1 };
const P_HIPLOAD: Pose = { hip: [-14, -150], lean: 40, head: 10, hN: [80, 40], hF: [70, 60], fN: [40, 0], fF: [-34, 0], elbow: 1 };
const P_HIPTHROW: Pose = { hip: [0, -158], lean: 64, head: 24, hN: [70, 90], hF: [60, 100], fN: [44, 0], fF: [-40, 0], elbow: 1 };
const P_HIPUP: Pose = { hip: [0, -H + 8], lean: 16, head: 30, hN: [30, 100], hF: [14, 106], fN: [30, 0], fF: [-34, 0], elbow: 1 };
const P_TOM_IN: Pose = { hip: [24, -126], lean: 14, head: 12, hN: [80, 0], hF: [70, 20], fN: [70, -60], fF: [10, 0], elbow: 1 };
const P_TOM: Pose = { hip: [-8, -26], lean: -76, head: 26, hN: [-20, -120], hF: [-10, -110], fN: [60, -150], fF: [22, 0], elbow: 1 };
const P_TOM_KICK: Pose = { ...P_TOM, hN: [-110, -30], hF: [-100, -20], fN: vadd([-8, -26], dirV(-20, LEG * 0.95)) };
const P_TOM_LIE: Pose = { hip: [-10, -18], lean: -86, head: 8, hN: [60, 18], hF: [50, 22], fN: [80, -10], fF: [40, 0], elbow: 1 };
const partDojo = (t: number): { pose: Pose; x: number; k: number; lapel: number; sleeve: number; foot: number } => {
  const i = throwOf(t), u = t - LAND[i], st = STAGES[i], kind = KIND[i];
  const G = (q: number) => P_GRIP(q + LAND[i]), R = (q: number) => P_READY(q + LAND[i]);
  const pre: PK[] = [[-19, R], [-12, G]];
  let ks: PK[], x = st.part, k = -1, lapel = sm(-14, -11, u), sleeve = sm(-14, -11, u), foot = 0;
  if (kind === "osoto") {
    ks = [...pre, [-11, G], [-8, P_IN], [-4, P_REAP], [2, P_FOLLOW], [8, P_FOLLOW2], [16, R]];
    lapel *= 1 - sm(-4, -1, u); sleeve *= 1 - sm(3, 7, u);
  } else if (kind === "sweep") {
    ks = [...pre, [-11, G], [-9, P_SWL], [-6, P_FSW], [1, P_SWF], [9, P_FOLLOW2], [17, R]];
    lapel *= 1 - sm(-6, -3, u); sleeve *= 1 - sm(4, 8, u);
  } else if (kind === "hip") {
    const e = sm(-11, -8, u);
    x = lerp(st.part, HIP_PART_X(st), e); k = -Math.cos(Math.PI * e);
    ks = [...pre, [-11, G], [-8, P_HIPLOAD], [-3, P_HIPTHROW], [4, P_HIPTHROW], [12, P_HIPUP]];
    lapel *= 1 - sm(-5, -2, u); sleeve *= 1 - sm(2, 6, u);
  } else {
    ks = [...pre, [-11, G], [-9.5, P_TOM_IN], [-7, P_TOM], [1, P_TOM_KICK], [8, P_TOM_LIE]];
    lapel *= 1 - sm(-1, 2, u); sleeve = 0; foot = sm(-10, -8, u) * (1 - sm(-2, 1, u));
  }
  return { pose: keyed(u, ks), x, k, lapel: clamp(lapel), sleeve: clamp(sleeve), foot };
};
type Pair = { you: Fig; other: Fig; youEnds: number };
const dojoPair = (t: number): Pair => {
  const yb = youDojo(t), pb = partDojo(t);
  let you: Fig = { pose: yb.pose, root: [yb.x, GY], s: YS, k: 1 };
  let part: Fig = { pose: pb.pose, root: [pb.x, GY], s: PS, k: pb.k };
  const pj = solvePose(part.pose), pt = torsoFrame(pj);
  const pLapel = wpt(part, pt.at(96, 22)), pSleeve = wpt(part, lerpV(pj.sh, pj.eN, 0.7));
  you = { ...you, pose: { ...you.pose, hN: reachTo(you, pLapel, you.pose.hN, yb.grip), hF: reachTo(you, pSleeve, you.pose.hF, yb.grip) } };
  const yj = solvePose(you.pose), yt = torsoFrame(yj);
  const yLapel = wpt(you, yt.at(96, 22)), yElbow = wpt(you, yj.eF), yBelly = wpt(you, yt.at(40, 30));
  const fN = pb.foot > 0 ? lerpV(part.pose.fN, lpt(part, yBelly), pb.foot) : part.pose.fN;
  part = { ...part, pose: { ...part.pose, fN, hN: reachTo(part, yLapel, part.pose.hN, pb.lapel), hF: reachTo(part, yElbow, part.pose.hF, pb.sleeve) } };
  return { you, other: part, youEnds: yb.ends };
};

// ---------------------------------------------------------------- students kneeling at the back (seiza), facing the mat
const STU_X = [118, 226, 334, 442], STU_Y = 1405, STU_S = 0.62;
const SEIZA: Pose = { hip: [0, -50], lean: 6, head: 6, hN: [62, 96], hF: [50, 100], fN: [-6, -2], fF: [-12, -2], elbow: 1 };
const stuPose = (t: number, i: number, ending = false): Pose => {
  if (ending) return { ...SEIZA, head: 8 + 2 * Math.sin(t * 0.05 + i) };
  const sh = shotOf(t);
  if (sh === 0) {
    const lw = sm(39, 43, t) * (1 - sm(90, 98, t)) * (t > 60 && t < 78 ? 0.55 : t >= 78 ? 0.8 : 1);
    const ph = t * 0.55 + i * 1.7, d = 0.5 + 0.5 * Math.sin(ph);
    const laugh: Pose = { hip: [0, -50 + 4 * d], lean: lerp(-16, 30, d), head: lerp(-26, 18, d), hN: i % 2 ? dirV(102 + 10 * d, 134) : [40, 84 + 10 * d], hF: [30, 60], fN: [-6, -2], fF: [-12, -2], elbow: 1 };
    const stunned: Pose = { ...SEIZA, lean: 12, head: -4, hN: [70, 70] };
    return mixP(mixP(SEIZA, laugh, lw), stunned, sm(92, 100, t));
  }
  if (sh === 1) return { ...SEIZA, lean: 14, head: -2 };
  if (sh < 4) return { ...SEIZA, lean: 24, head: -6, hN: [78, 88], hF: [66, 94] };
  const nod = t < 156 + i * 2 ? 0 : Math.max(0, Math.sin((t - 156 - i * 2) * 0.32));
  return { ...SEIZA, lean: 18, head: 4 + 18 * nod, hN: [70, 90], hF: [58, 96] };
};
/** HA HA bubbles: [student, from, to, text, size] — one at a time */
const HAHA: [number, number, number, string, number][] = [[1, 42, 57, "HA HA", 36], [2, 80, 92, "HA HA", 32]];

// ---------------------------------------------------------------- DOJO set
type Season = { sky: string; kind: number; sun: number; warm: number };
const SEASONS: Season[] = [
  { sky: "#cdd1d4", kind: 0, sun: 0.16, warm: 0 }, // day
  { sky: "#bab5ab", kind: 1, sun: 0.11, warm: 0 }, // autumn leaves
  { sky: "#7e868c", kind: 2, sun: 0.035, warm: 0 }, // rain
  { sky: "#e6eaed", kind: 3, sun: 0.09, warm: 0 }, // snow
  { sky: "#efe9da", kind: 4, sun: 0.22, warm: 0 }, // spring sun
  { sky: "#f4e3c2", kind: 5, sun: 0.26, warm: 1 }, // the quiet morning (ending)
];
const WX = 652, WY = 770, WW = 296, WH = 286;
const Defs4: React.FC = () => (
  <defs>
    <clipPath id="bt-win"><rect x={WX} y={WY} width={WW} height={WH} /></clipPath>
    <linearGradient id="bt-shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity={1} /><stop offset="1" stopColor="#ffffff" stopOpacity={0.15} /></linearGradient>
    <linearGradient id="bt-wshaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd796" stopOpacity={1} /><stop offset="1" stopColor="#ffd796" stopOpacity={0.15} /></linearGradient>
    <linearGradient id="bt-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5d5d61" /><stop offset="1" stopColor="#77777b" /></linearGradient>
    <linearGradient id="bt-tat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8f8d84" /><stop offset="1" stopColor="#b3b0a5" /></linearGradient>
    <linearGradient id="bt-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity={0.36} /><stop offset="0.7" stopColor="#ffffff" stopOpacity={0.1} /><stop offset="1" stopColor="#ffffff" stopOpacity={0} /></linearGradient>
    <linearGradient id="bt-gbeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={GOLD} stopOpacity={0.45} /><stop offset="1" stopColor={GOLD} stopOpacity={0} /></linearGradient>
    <linearGradient id="bt-sb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#15151a" /><stop offset="1" stopColor="#0a0a0d" /></linearGradient>
    <linearGradient id="bt-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#24242b" /><stop offset="1" stopColor="#0d0d11" /></linearGradient>
    <linearGradient id="bt-mat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bdbdb8" /><stop offset="1" stopColor="#dcdcd6" /></linearGradient>
    <pattern id="bt-led" width={8} height={8} patternUnits="userSpaceOnUse"><rect width={8} height={8} fill="#000" opacity={0} /><rect x={6} y={0} width={2} height={8} fill="#000" opacity={0.45} /><rect x={0} y={6} width={8} height={2} fill="#000" opacity={0.45} /></pattern>
  </defs>
);
const Window: React.FC<{ t: number; s: Season }> = ({ t, s }) => {
  const parts: React.ReactNode[] = [];
  for (let k = 0; k < 22; k++) {
    const h1 = hash(k * 3.1 + 1), h2 = hash(k * 7.7 + 2), h3 = hash(k * 1.3 + 5);
    if (s.kind === 1 && k < 10) {
      const y = WY + ((h1 * WH + t * (1.6 + h2)) % (WH + 30)) - 15, x = WX + h2 * WW + 24 * Math.sin(t * 0.08 + k);
      parts.push(<ellipse key={k} cx={x} cy={y} rx={7} ry={3.5} transform={`rotate(${t * 4 + k * 40} ${x} ${y})`} fill="#6c665d" />);
    } else if (s.kind === 2) {
      const y = WY + ((h1 * WH + t * 22) % (WH + 40)) - 30, x = WX + h2 * WW;
      parts.push(<line key={k} x1={x} y1={y} x2={x - 5} y2={y + 26} stroke="#dfe5ea" strokeWidth={2} opacity={0.7} />);
    } else if (s.kind === 3) {
      const y = WY + ((h1 * WH + t * (1.2 + h3)) % (WH + 20)) - 10, x = WX + h2 * WW + 10 * Math.sin(t * 0.06 + k);
      parts.push(<circle key={k} cx={x} cy={y} r={2.5 + h3 * 2.5} fill="#ffffff" />);
    }
  }
  const leaves = s.kind === 0 || s.kind === 4 || s.kind === 5;
  return (
    <g>
      <rect x={WX - 16} y={WY - 16} width={WW + 32} height={WH + 32} fill="#2e2a27" stroke={INK} strokeWidth={3} />
      <g clipPath="url(#bt-win)">
        <rect x={WX} y={WY} width={WW} height={WH} fill={s.sky} />
        {s.warm > 0 && <Glow at={[WX + WW * 0.75, WY + 70]} r={200} color="#fff3d6" a={0.9} />}
        {s.kind === 4 && <Glow at={[WX + WW * 0.8, WY + 60]} r={170} color="#ffffff" a={0.8} />}
        <path d={`M${WX} ${WY + 230} L${WX + 90} ${WY + 196} L${WX + 180} ${WY + 230} Z`} fill="#8e9195" opacity={s.kind === 2 ? 0.5 : 0.35} />
        <path d={`M${WX + WW + 10} ${WY + 50} Q${WX + 200} ${WY + 70} ${WX + 120} ${WY + 128} M${WX + 210} ${WY + 66} Q${WX + 190} ${WY + 20} ${WX + 150} ${WY + 10} M${WX + 160} ${WY + 95} Q${WX + 130} ${WY + 150} ${WX + 90} ${WY + 160}`} fill="none" stroke="#4d4a46" strokeWidth={9} strokeLinecap="round" />
        {s.kind === 3 && <path d={`M${WX + WW} ${WY + 44} Q${WX + 200} ${WY + 63} ${WX + 122} ${WY + 121}`} fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" />}
        {leaves && Array.from({ length: 16 }, (_, k) => {
          const x = WX + 110 + hash(k * 2.3) * 190, y = WY + 20 + hash(k * 4.1) * 140;
          return <ellipse key={k} cx={x} cy={y + 2 * Math.sin(t * 0.07 + k)} rx={11} ry={6} transform={`rotate(${hash(k) * 180} ${x} ${y})`} fill={s.kind === 0 ? "#5e5d58" : "#f2f0ea"} opacity={0.9} />;
        })}
        {parts}
        <path d={`M${WX + 30} ${WY + WH} L${WX + 120} ${WY} L${WX + 150} ${WY} L${WX + 60} ${WY + WH} Z`} fill="#fff" opacity={0.12} />
      </g>
      <rect x={WX + WW / 2 - 5} y={WY} width={10} height={WH} fill="#2e2a27" />
      <rect x={WX} y={WY + WH / 2 - 5} width={WW} height={10} fill="#2e2a27" />
      <rect x={WX - 26} y={WY + WH + 12} width={WW + 52} height={16} fill="#3b3632" stroke={INK} strokeWidth={3} />
    </g>
  );
};
const Scroll: React.FC = () => (
  <g transform="translate(316 0)">
    <path d="M-40 760 L0 712 L40 760" fill="none" stroke="#24221f" strokeWidth={3} />
    <circle cx={0} cy={710} r={5} fill="#24221f" />
    <rect x={-72} y={754} width={144} height={348} fill="#6d675d" stroke={INK} strokeWidth={3} />
    <rect x={-56} y={776} width={112} height={292} fill="#e9e5da" />
    <path d="M 22 860 A 44 44 0 1 0 38 918" fill="none" stroke="#141414" strokeWidth={13} strokeLinecap="round" />
    <path d="M 38 918 Q 44 900 40 884" fill="none" stroke="#141414" strokeWidth={5} strokeLinecap="round" />
    <path d="M-12 1004 L 12 1004 M 0 994 L 0 1040 M -14 1020 L 14 1020" stroke="#141414" strokeWidth={5} strokeLinecap="round" />
    <rect x={-80} y={748} width={160} height={12} rx={4} fill="#2b2824" stroke={INK} strokeWidth={2} />
    <rect x={-86} y={1098} width={172} height={14} rx={5} fill="#2b2824" stroke={INK} strokeWidth={2} />
  </g>
);
const BeltRack: React.FC = () => (
  <g>
    <rect x={438} y={806} width={176} height={20} rx={4} fill="#3e3934" stroke={INK} strokeWidth={3} />
    {[246, 196, 140, 84, 16].map((v, k) => {
      const x = 458 + k * 34;
      return (
        <g key={k}>
          <rect x={x - 8} y={818} width={16} height={128 + (k % 2) * 10} rx={2} fill={grey(v)} stroke={INK} strokeWidth={2.4} />
          <rect x={x - 6} y={818} width={12} height={114 + (k % 2) * 10} rx={2} fill={grey(v)} stroke={INK} strokeWidth={2} transform="translate(5 4)" />
          <circle cx={x} cy={816} r={5} fill="#24211e" />
        </g>
      );
    })}
  </g>
);
const DojoSet: React.FC<{ t: number; s: Season }> = ({ t, s }) => {
  const VP: V = [540, 780];
  const px = (X: number, y: number) => VP[0] + ((X - VP[0]) * (y - VP[1])) / (GY - VP[1]);
  const rows = [1372, 1452, 1560, 1700, 1890, 2160];
  const seams: React.ReactNode[] = [];
  for (let r = 0; r < rows.length - 1; r++) {
    const y0 = rows[r], y1 = rows[r + 1];
    for (let X = -1400 + (r % 2) * 180; X < 2600; X += 360) seams.push(<path key={`${r}-${X}`} d={`M${px(X, y0)} ${y0} L${px(X, y1)} ${y1}`} stroke="#4b4943" strokeWidth={5} />);
    seams.push(<rect key={`h${r}`} x={-1500} y={y0 - 3} width={4200} height={6} fill="#4b4943" />);
  }
  return (
    <g>
      <rect x={-1600} y={200} width={4200} height={1140} fill="url(#bt-wall)" />
      <rect x={-1600} y={680} width={4200} height={26} fill="#34302c" stroke={INK} strokeWidth={2} />
      <rect x={-1600} y={1150} width={4200} height={190} fill="#4a4540" />
      {Array.from({ length: 40 }, (_, k) => <rect key={k} x={-1600 + k * 110} y={1150} width={3} height={190} fill="#36322e" />)}
      <rect x={-1600} y={1146} width={4200} height={10} fill="#2f2b27" />
      <Scroll />
      <BeltRack />
      <Window t={t} s={s} />
      <rect x={-1600} y={1336} width={4200} height={40} fill="#57504a" />
      {Array.from({ length: 30 }, (_, k) => <rect key={k} x={-1600 + k * 150 + (k % 3) * 20} y={1336} width={3} height={40} fill="#3e3934" />)}
      <rect x={-1600} y={1372} width={4200} height={1200} fill="url(#bt-tat)" />
      {seams}
      <path d={`M${WX + 4} ${WY + 6} L${WX + WW - 4} ${WY + 6} L${WX + WW - 300} ${GY + 30} L${WX - 520} ${GY + 30} Z`} fill={s.warm ? "url(#bt-wshaft)" : "url(#bt-shaft)"} opacity={s.sun} style={{ mixBlendMode: "screen" }} />
      <ellipse cx={WX - 140} cy={GY + 10} rx={360} ry={46} fill={s.warm ? "#ffe2ad" : "#ffffff"} opacity={s.sun * 0.8} style={{ mixBlendMode: "screen" }} />
    </g>
  );
};
const STU_LOOK: HeroLook = { ...GREY_LOOK, body: "#7c7c82", far: "#5a5a60" };
const PART_LOOK: HeroLook = GREY_LOOK;
const CH_LOOK: HeroLook = { ...GREY_LOOK, width: 2.05, head: 1.22, body: "#7a7a82", far: "#55555d" };
const REF_LOOK: HeroLook = { ...GREY_LOOK, body: "#76767c", far: "#55555b" };
const PART_GI = (j: Joints) => <Gi j={j} gi="#55565e" collar="#6e6f77" bv={12} beltInk="#a4a4ac" body={PART_LOOK.body} />;

const DojoWorld: React.FC<{ t: number; pr: Pair; season: Season }> = ({ t, pr, season }) => {
  const i = throwOf(t), Lf = LAND[i], u = t - Lf;
  const yj = solvePose(pr.you.pose);
  const backW = wpt(pr.you, torsoFrame(yj).at(70, -10)), slapW = wpt(pr.you, yj.wN), headW = wpt(pr.you, yj.head);
  const charge = u > -18 && u < -10 ? Math.sin(((u + 18) / 8) * Math.PI) : 0;
  return (
    <g>
      <DojoSet t={t} s={season} />
      {STU_X.map((x, k) => (
        <FigView key={k} f={{ pose: stuPose(t, k), root: [x, STU_Y], s: STU_S, k: 1 }} look={STU_LOOK} shadow={0.25}
          hold={(j) => <Gi j={j} gi="#a2a2a7" bv={238} body={STU_LOOK.body} />} />
      ))}
      {/* the charge: speed lines behind him */}
      {charge > 0.05 && <g opacity={0.8 * charge}>
        {Array.from({ length: 7 }, (_, k) => {
          const y = headW[1] + 40 + k * 46, l = 120 + hash(k * 3.3) * 140, x1 = headW[0] - 70 - hash(k * 1.9) * 60;
          return <line key={k} x1={x1 - l} y1={y} x2={x1} y2={y} stroke="#ffffff" strokeWidth={5} strokeLinecap="round" opacity={0.7} />;
        })}
      </g>}
      <FigView f={pr.other} look={PART_LOOK} shadow={0.32} hold={PART_GI} />
      <FigView f={pr.you} look={YOU_LOOK} shadow={0.32}
        hold={(j) => <Gi j={j} gi="#ecebe6" bv={beltV(t)} tips={[j.wN, j.wF]} hold={pr.youEnds} sway={2 * Math.sin(t * 0.2)} />} />
      {t >= Lf && t < Lf + 30 && <g>
        <ImpactRing f={t} f0={Lf} at={[backW[0], GY - 6]} size={300} dur={16} color="#f4f4f0" flat={0.14} />
        <Dust f={t} f0={Lf} at={[backW[0], GY - 12]} n={12} seed={Lf} />
        <Dust f={t} f0={Lf} at={[slapW[0], GY - 8]} n={6} seed={Lf + 7} />
      </g>}
    </g>
  );
};

// ---------------------------------------------------------------- ARENA: the final on a stage
const GA = 1550, YA_X = 400, CH_X = 662, CS = 1.5, REF_X = 840, REF_Y = 1488, REF_S = 1.0;
const JG = (t: number, ph = 0): Pose => ({ hip: [5 * Math.sin(t * 0.21 + ph), -H + 18 + 3 * Math.sin(t * 0.33 + ph)], lean: 14, head: 10, hN: [72, 14], hF: [58, 30], fN: [46, 0], fF: [-46, 0], elbow: 1 });
const READY_A: Pose = { hip: [0, -H + 2], lean: 4, head: -6, hN: [24, AR - 20], hF: [-8, AR - 20], fN: [26, 0], fF: [-26, 0], elbow: 1 };
const BOW: Pose = { hip: [-4, -H + 4], lean: 32, head: 20, hN: [40, 120], hF: [26, 126], fN: [26, 0], fF: [-26, 0], elbow: 1 };
const LUNGE_A: Pose = { hip: [26, -H + 34], lean: 30, head: 0, hN: [110, -20], hF: [96, 0], fN: [90, 0], fF: [-84, -8], elbow: 1 };
const LOAD: Pose = { hip: [0, -130], lean: 44, head: 14, hN: [40, -30], hF: [30, -10], fN: [42, 0], fF: [-38, 0], elbow: 1 };
const LOAD2: Pose = { hip: [0, -120], lean: 50, head: 18, hN: [40, -30], hF: [30, -10], fN: [46, 0], fF: [-40, 0], elbow: 1 };
const DRIVE: Pose = { hip: [-6, -160], lean: 70, head: 30, hN: [60, 40], hF: [40, 30], fN: [52, 0], fF: [-44, 0], elbow: 1 };
const FINISH: Pose = { hip: [-4, -150], lean: 84, head: 40, hN: [60, 110], hF: [40, 100], fN: [58, 0], fF: [-48, 0], elbow: 1 };
const STAND_A: Pose = { hip: [0, -H + 4], lean: 10, head: 16, hN: [70, 60], hF: [10, AR - 20], fN: [30, 0], fF: [-30, 0], elbow: 1 };
const READY_C: Pose = { hip: [0, -H + 2], lean: 2, head: -4, hN: [26, AR - 18], hF: [-6, AR - 18], fN: [30, 0], fF: [-30, 0], elbow: 1 };
const C_PULLED: Pose = { hip: [18, -H + 8], lean: 26, head: 12, hN: [80, 10], hF: [80, 40], fN: [46, -4], fF: [-30, 0], elbow: 1 };
const C_LOAD_HIP: V = [30, -192];
const C_LOADED: Pose = { hip: C_LOAD_HIP, lean: 40, head: 14, hN: [80, 10], hF: [80, 40], fN: vadd(C_LOAD_HIP, dirV(172, LEG * 0.96)), fF: vadd(C_LOAD_HIP, dirV(196, LEG * 0.96)), elbow: 1 };
/** slow-motion progress of the champion's flight 0..1: quick lift, slow over the top, fast into the mat */
const flyP = (t: number) => { const x = clamp((t - FLY0) / (IMPACT - FLY0)); return x < 0.5 ? 0.62 * Math.sin((x / 0.5) * (Math.PI / 2)) : 0.62 + 0.38 * Math.pow((x - 0.5) / 0.5, 2.2); };
const youArenaRoot = (t: number) => YA_X + 202 * sm(ENTRY, LOADT, t);
const youArenaK = (t: number) => (t < 203 ? 1 : t >= 207 ? -1 : Math.cos(Math.PI * sm(203, 207, t)));
const youArenaPose = (t: number): Pose => keyed(t, [
  [FLIP, YANK_Y], [178, READY_A], [186, BOW], [190, BOW], [194, READY_A], [198, JG], [ENTRY, JG], [203, LUNGE_A], [LOADT, LOAD], [FLY0, LOAD2],
  [220, DRIVE], [IMPACT, FINISH], [236, FINISH], [244, STAND_A], [251, EMOTE.fistPump()], [254, (q) => { const f = EMOTE.fistPump(), b = Math.abs(Math.sin((q - 254) * 0.32)); return { ...f, hip: [f.hip[0], f.hip[1] - 4 * b], hN: [f.hN[0], f.hN[1] - 16 * b] }; }],
]);
const chLying = (t: number): Pose => {
  const u = t - IMPACT, bounce = u >= 0 && u < 6 ? Math.sin((u / 6) * Math.PI) * 9 : 0;
  const hip: V = [0, -16 - bounce];
  const aL = 90 - (u < 4 ? 14 * (1 - u / 4) : 0);
  return { hip, lean: 270, head: lerp(-20, 4, sm(0, 8, u)), hN: [-80, -60], hF: lerpV([60, -80], [104, 18], sm(0, 7, u)), fN: vadd(hip, dirV(aL, LEG * 0.96)), fF: vadd(hip, dirV(aL + 4, LEG * 0.92)), elbow: 1 };
};
const chFlight = (t: number, p0: V, p1: V, p2: V): { pose: Pose; hipW: V } => {
  const p = flyP(t);
  const hipW = bez(p0, p1, p2, p), lean = 40 + 230 * (0.25 * p + 0.75 * p * p * (3 - 2 * p));
  const pike = p < 0.5 ? lerp(48, 12, sm(0, 0.5, p)) : lerp(12, -6, sm(0.5, 1, p));
  const aN = lean + 180 - pike, aF = aN + 18 * (1 - p) + 6;
  const hip: V = [0, (hipW[1] - GA) / CS];
  return { hipW, pose: { hip, lean, head: lerp(14, -20, sm(0.2, 0.8, p)), hN: dirV(lean + 150, AR * 0.9), hF: dirV(lean + 120 + 30 * Math.sin(t * 0.4), AR * 0.9), fN: vadd(hip, dirV(aN, LEG * 0.96)), fF: vadd(hip, dirV(aF, LEG * 0.92)), elbow: 1 } };
};
const arenaPair = (t: number): Pair => {
  let you: Fig = { pose: youArenaPose(t), root: [youArenaRoot(t), GA], s: YS, k: youArenaK(t) };
  const yj0 = solvePose(you.pose), yt0 = torsoFrame(yj0);
  const yLapel = wpt(you, yt0.at(96, 22)), yShoulder = wpt(you, vadd(yj0.sh, [-6, -14]));
  let ch: Fig;
  if (t < FLY0) {
    const pose = keyed(t, [[FLIP, READY_C], [182, READY_C], [186, BOW], [190, BOW], [194, READY_C], [198, (q) => JG(q, 1.7)], [ENTRY + 1, (q) => JG(q, 1.7)], [205, C_PULLED], [FLY0, C_LOADED]]);
    ch = { pose, root: [CH_X, GA], s: CS, k: -1 };
  } else {
    const p0 = wpt({ pose: C_LOADED, root: [CH_X, GA], s: CS, k: -1 }, C_LOAD_HIP);
    const ySh = wpt({ pose: LOAD2, root: [youArenaRoot(FLY0), GA], s: YS, k: -1 }, solvePose(LOAD2).sh);
    const p1: V = [ySh[0] - 30, ySh[1] - 430], p2: V = [youArenaRoot(t) - 256, GA - 16 * CS];
    if (t < IMPACT) { const fl = chFlight(t, p0, p1, p2); ch = { pose: fl.pose, root: [fl.hipW[0], GA], s: CS, k: -1 }; }
    else ch = { pose: chLying(t), root: [p2[0], GA], s: CS, k: -1 };
  }
  // champion's near hand: pulled over YOU's shoulder from the entry, held up after the slam
  const cj0 = solvePose(ch.pose), ct0 = torsoFrame(cj0);
  const held: V = t < IMPACT + 3 ? yShoulder : lerpV(yShoulder, wpt(you, vadd(yj0.sh, [70, 70])), sm(IMPACT + 3, 245, t));
  ch = { ...ch, pose: { ...ch.pose, hN: reachTo(ch, lerpV(yLapel, held, sm(203, 207, t)), ch.pose.hN, sm(201, 205, t) * (1 - sm(245, 251, t))) } };
  const cj = solvePose(ch.pose);
  // YOU's hands: grab lapel + sleeve as he explodes in, then the sleeve and under the arm through the throw
  const sw = sm(203, 207, t);
  const tN = lerpV(wpt(ch, ct0.at(96, 22)), wpt(ch, cj.eN), sw), tF = lerpV(wpt(ch, lerpV(cj.sh, cj.eN, 0.7)), wpt(ch, lerpV(cj.sh, cj.eN, 0.25)), sw);
  const wN = sm(200, 203, t) * (1 - sm(245, 249, t)), wF = sm(201, 204, t) * (1 - sm(238, 243, t));
  you = { ...you, pose: { ...you.pose, hN: reachTo(you, tN, you.pose.hN, wN), hF: reachTo(you, tF, you.pose.hF, wF) } };
  return { you, other: ch, youEnds: 1 - sm(174, 179, t) };
};
const refPose = (t: number): Pose => {
  const watch: Pose = { hip: [0, -H + 6], lean: 8, head: 10 + 3 * Math.sin(t * 0.07), hN: [30, 110], hF: [10, 116], fN: [20, 0], fF: [-22, 0], elbow: 1 };
  const chop = sm(HAJIME - 4, HAJIME - 1, t) * (1 - sm(HAJIME + 1, HAJIME + 6, t));
  const hj: Pose = { ...watch, lean: 4, head: 4, hN: lerpV([AR - 12, -50], [AR - 16, 30], sm(HAJIME - 2, HAJIME + 1, t)) };
  const base = mixPose(watch, hj, chop);
  if (t < IPPON) return base;
  const ip: Pose = { hip: [0, -H + 2], lean: -6, head: -12, hN: [14, -AR + 4], hF: [10, 116], fN: [26, 0], fF: [-26, 0], elbow: 1 };
  return mixPose(base, ip, clamp(springF(t, IPPON, 0.55, 3), 0, 1.2));
};
type Fan = { i: number; x: number; y: number; s: number; tone: number };
const FANS: Fan[] = (() => {
  const out: Fan[] = [];
  for (let r = 0; r < 20; r++) {
    const y = 1330 - r * 54, s = 1 - r * 0.02;
    for (let x = -1100 + (r % 2) * 25; x < (r < 12 ? 3800 : 2200); x += 50) {
      if (((x + 1100) % 700) < 40) continue; // aisles
      const i = out.length;
      out.push({ i, x: x + (hash(i * 1.7) - 0.5) * 16, y, s: s * (0.88 + hash(i * 2.9) * 0.24), tone: Math.round(64 - r * 1.8 + hash(i * 5.3) * 34) });
    }
  }
  return out;
})();
const Stands: React.FC<{ t: number; up: number; flash: number; vis: [number, number, number, number]; gold: number }> = ({ t, up, flash, vis, gold }) => (
  <g>
    {Array.from({ length: 20 }, (_, r) => <rect key={r} x={-1700} y={1330 - r * 54 + 8} width={6000} height={9} fill={r % 5 === 4 ? "#24242c" : "#121216"} />)}
    {FANS.map((f) => {
      if (f.x < vis[0] - 40 || f.x > vis[1] + 40 || f.y < vis[2] - 60 || f.y > vis[3] + 60) return null;
      const st = clamp(up * 1.5 - hash(f.i * 3.3) * 0.5), bobY = Math.abs(Math.sin(t * 0.45 + f.i)) * 7 * st;
      const yy = f.y - st * 14 * f.s - bobY, tn = f.tone + 26 * gold;
      const c = `rgb(${Math.round(tn + 30 * gold)},${Math.round(tn + 14 * gold)},${Math.round(tn + 5 - 11 * gold)})`;
      const armUp = st > 0.5 && hash(f.i * 7.7) < 0.55;
      const fl = hash(f.i * 13.1 + Math.floor(t / 2) * 0.731) < flash;
      return (
        <g key={f.i}>
          {armUp && <path d={`M${f.x - 9 * f.s} ${yy - 20 * f.s} L${f.x - 16 * f.s} ${yy - 52 * f.s - Math.sin(t * 0.5 + f.i) * 6} M${f.x + 9 * f.s} ${yy - 20 * f.s} L${f.x + 16 * f.s} ${yy - 52 * f.s - Math.cos(t * 0.5 + f.i) * 6}`} stroke={c} strokeWidth={6 * f.s} strokeLinecap="round" />}
          <path d={`M${f.x - 17 * f.s} ${yy + 16} L${f.x - 15 * f.s} ${yy - 14 * f.s} Q${f.x} ${yy - 24 * f.s} ${f.x + 15 * f.s} ${yy - 14 * f.s} L${f.x + 17 * f.s} ${yy + 16} Z`} fill={c} stroke={INK} strokeWidth={2} />
          <circle cx={f.x} cy={yy - 32 * f.s} r={10 * f.s} fill={c} stroke={INK} strokeWidth={2} />
          {fl && <g><circle cx={f.x + 6} cy={yy - 46 * f.s} r={26} fill="#fff" opacity={0.28} /><circle cx={f.x + 6} cy={yy - 46 * f.s} r={6} fill="#fff" /></g>}
        </g>
      );
    })}
  </g>
);
/** a big LED screen: dark panel, a live picture, a pixel grid on top */
const Led: React.FC<{ x: number; y: number; w: number; h: number; t: number; gold: number; who: "you" | "ch" | "clock" }> = ({ x, y, w, h, t, gold, who }) => {
  const won = t >= IPPON, cx = x + w / 2;
  const sec = Math.max(0, 59 - Math.floor((Math.min(t, IPPON) - FLIP) / 30));
  const blink = won && t < IPPON + 20 ? (Math.floor((t - IPPON) / 3) % 2 === 0 ? 1 : 0.5) : 1;
  return (
    <g>
      <rect x={x - 12} y={y - 12} width={w + 24} height={h + 24} rx={6} fill="#141419" stroke="#2c2c34" strokeWidth={4} />
      <rect x={x} y={y} width={w} height={h} fill={won ? "#2a1e08" : "#0d1016"} />
      {!won && who !== "clock" && <g>
        <Glow at={[cx, y + h * 0.55]} r={w * 0.6} color="#c8d4e6" a={0.35} />
        <circle cx={cx} cy={y + h * 0.36} r={h * 0.17} fill={who === "you" ? "#f0f0ee" : "#7a7a82"} />
        <path d={`M${cx - w * 0.3} ${y + h} Q${cx - w * 0.28} ${y + h * 0.56} ${cx} ${y + h * 0.56} Q${cx + w * 0.28} ${y + h * 0.56} ${cx + w * 0.3} ${y + h} Z`} fill={who === "you" ? "#e6e6e2" : "#34363e"} />
        <path d={`M${cx - w * 0.06} ${y + h * 0.58} L${cx + w * 0.02} ${y + h} M${cx + w * 0.06} ${y + h * 0.58} L${cx - w * 0.02} ${y + h}`} stroke={who === "you" ? "#9a9a96" : "#55575f"} strokeWidth={6} />
        <rect x={x} y={y + h - 34} width={w} height={34} fill="#000" opacity={0.6} />
        <text x={cx} y={y + h - 9} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={24} fill="#e8e8ec" letterSpacing={4}>{who === "you" ? "YOU" : "CHAMPION"}</text>
      </g>}
      {!won && who === "clock" && <g>
        <text x={cx} y={y + 52} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={40} fill="#d4d4da" letterSpacing={8}>FINAL</text>
        <text x={cx} y={y + h - 26} textAnchor="middle" fontFamily='"Consolas", "Courier New", monospace' fontWeight={700} fontSize={84} fill="#f2f2f2">{`3:${String(sec).padStart(2, "0")}`}</text>
      </g>}
      {won && <g opacity={blink}>
        <Glow at={[cx, y + h / 2]} r={w * 0.7} color={GOLD} a={0.6 * gold + 0.3} />
        <text x={cx} y={y + h / 2 + 30} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={Math.min(96, w / 4.2)} fill={GOLD} stroke="#000" strokeWidth={6} paintOrder="stroke" letterSpacing={6}>IPPON</text>
      </g>}
      <rect x={x} y={y} width={w} height={h} fill="url(#bt-led)" />
    </g>
  );
};
const LAMPS = [-420, -150, 120, 380, 700, 960, 1230, 1500, 1800, 2100, 2400, 2700, 3000];
const ArenaWorld: React.FC<{ t: number; pr: Pair; vis: [number, number, number, number] }> = ({ t, pr, vis }) => {
  const win = sm(IPPON, IPPON + 10, t), gold = sm(IPPON, 250, t);
  const up = 0.15 * sm(218, 228, t) + 0.85 * sm(IPPON + 1, IPPON + 12, t);
  const flash = t < 198 ? 0.012 : t < FLY0 ? 0.006 : t < IPPON ? 0.03 : lerp(0.11, 0.04, clamp((t - IPPON) / 30));
  const boom = t >= IPPON ? clamp(1 - (t - IPPON) / 16) : 0;
  const ch = pr.other, cj = solvePose(ch.pose);
  const backW = wpt(ch, torsoFrame(cj).at(60, -12));
  const youLook: HeroLook = t >= IPPON ? { ...YOU_LOOK, glowColor: GOLD, glow: 0.3 + 0.6 * sm(IPPON + 8, 246, t) } : YOU_LOOK;
  const youHead = wpt(pr.you, solvePose(pr.you.pose).head);
  const focus = sm(190, 200, t); // moving heads sweep the crowd, then lock onto the mat
  return (
    <g>
      <rect x={-2400} y={-1400} width={5800} height={4400} fill="#050507" />
      <Stands t={t} up={up} flash={flash} vis={vis} gold={gold} />
      {/* haze */}
      {[[-200, 700, 900], [560, 520, 1000], [1300, 760, 900], [540, 1100, 1100]].map(([x, y, r], k) => <Glow key={k} at={[x, y]} r={r} color={gold > 0.3 ? "#ffe7b0" : "#cfd8e8"} a={0.08 + 0.03 * Math.sin(t * 0.03 + k)} />)}
      {/* LED screens */}
      <Led x={-150} y={560} w={320} h={200} t={t} gold={gold} who="you" />
      <Led x={910} y={560} w={320} h={200} t={t} gold={gold} who="ch" />
      <Led x={380} y={380} w={320} h={160} t={t} gold={gold} who="clock" />
      {/* truss + moving-head spotlights cutting through the haze */}
      <rect x={-1700} y={190} width={6000} height={22} fill="#17171c" stroke="#2c2c34" strokeWidth={3} />
      {LAMPS.map((x, k) => {
        const sweep = Math.sin(t * 0.06 + k * 1.3) * 520;
        const tx = lerp(x + sweep, 540 + (x - 540) * 0.22, focus), ty = lerp(1250, GA + 30, focus), half = lerp(160, 300, focus);
        const beam = `M${x - 18} 214 L${x + 18} 214 L${tx + half} ${ty} L${tx - half} ${ty} Z`;
        return (
          <g key={k}>
            <path d={beam} fill="url(#bt-beam)" opacity={0.5 * (1 - gold)} style={{ mixBlendMode: "screen" }} />
            {gold > 0 && <path d={beam} fill="url(#bt-gbeam)" opacity={0.75 * gold} style={{ mixBlendMode: "screen" }} />}
            <rect x={x - 24} y={204} width={48} height={30} rx={8} fill={gold > 0.5 ? "#fff1c8" : "#f4f6ff"} stroke="#2c2c34" strokeWidth={3} />
            <Glow at={[x, 228]} r={110} color={gold > 0.3 ? GOLD : "#ffffff"} a={0.6} />
          </g>
        );
      })}
      {/* barrier boards */}
      <rect x={-1700} y={1342} width={6000} height={60} fill="#0e0e12" stroke="#25252c" strokeWidth={3} />
      <rect x={-1700} y={1348} width={6000} height={5} fill={GOLD} opacity={0.12 + 0.6 * gold} />
      {/* the stage + raised mat */}
      <path d="M-330 1430 L1410 1430 L1500 1640 L-420 1640 Z" fill="#1d1d23" stroke={INK} strokeWidth={3} />
      <path d="M-170 1470 L1250 1470 L1350 1626 L-270 1626 Z" fill="#8b8b87" stroke={INK} strokeWidth={3} />
      <path d="M-50 1484 L1130 1484 L1210 1606 L-130 1606 Z" fill="url(#bt-mat)" />
      <path d="M-50 1484 L1130 1484 L1210 1606 L-130 1606 Z" fill="none" stroke={gold > 0 ? GOLD : "#5e5e5a"} strokeWidth={5} opacity={0.5 + 0.5 * gold} />
      <rect x={-420} y={1640} width={1920} height={110} fill="url(#bt-face)" stroke={INK} strokeWidth={3} />
      {Array.from({ length: 48 }, (_, k) => {
        const on = 0.5 + 0.5 * Math.sin(t * 0.25 - k * 0.5);
        return <rect key={k} x={-410 + k * 40} y={1664} width={26} height={8} rx={3} fill={gold > 0.2 ? GOLD : "#e8eeff"} opacity={0.35 + 0.55 * (gold > 0.2 ? 1 : on)} />;
      })}
      <rect x={-2400} y={1750} width={5800} height={1400} fill="#08080a" />
      <Glow at={[520, 1545]} r={760} color={gold > 0.2 ? GOLD : "#ffffff"} a={0.24 + 0.2 * gold} />
      <FigView f={{ pose: refPose(t), root: [REF_X, REF_Y], s: REF_S, k: -1 }} look={REF_LOOK} shadow={0.25}
        hold={(j) => <Gi j={j} gi="#2a2a30" collar="#e8e8e8" body={REF_LOOK.body} noBelt />} />
      {t >= FLY0 && t < IMPACT + 2 && <ellipse cx={ch.root[0]} cy={GA + 4} rx={110 * (0.5 + 0.5 * flyP(t))} ry={12} fill="#000" opacity={0.25 + 0.2 * flyP(t)} />}
      <FigView f={ch} look={CH_LOOK} shadow={t < FLY0 ? 0.32 : 0}
        hold={(j) => <Gi j={j} gi="#2c2e36" collar="#4a4c56" bv={10} beltInk="#9a9aa2" body={CH_LOOK.body} wMul={1.08} />} />
      <FigView f={pr.you} look={youLook} shadow={0.32}
        hold={(j) => <Gi j={j} gi="#ecebe6" bv={8} tips={[j.wN, j.wF]} hold={pr.youEnds} sway={2 * Math.sin(t * 0.2)} shine={clamp((t - FLIP) / 10)} />} />
      {/* explode-in speed lines */}
      {t > 199 && t < 207 && <g opacity={Math.sin(((t - 199) / 8) * Math.PI) * 0.8}>
        {Array.from({ length: 7 }, (_, k) => { const y = youHead[1] + 30 + k * 44, x1 = youHead[0] - 60 - hash(k * 1.9) * 60, l = 120 + hash(k * 3.3) * 160; return <line key={k} x1={x1 - l} y1={y} x2={x1} y2={y} stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.7} />; })}
      </g>}
      {/* the slam */}
      {t >= IMPACT && t < IMPACT + 40 && <g>
        <ImpactRing f={t} f0={IMPACT} at={[backW[0], GA - 4]} size={420} dur={18} color="#ffffff" flat={0.14} />
        <ImpactRing f={t} f0={IMPACT + 3} at={[backW[0], GA - 4]} size={300} dur={16} color="#ffffff" flat={0.14} />
        <Dust f={t} f0={IMPACT} at={[backW[0], GA - 10]} n={18} seed={47} />
      </g>}
      {t >= IPPON && <g>
        <Rays f={t} at={[youHead[0], youHead[1] + 60]} n={18} len={1600} a={0.6 * win} color="#ffe2a0" speed={0.25} />
        <Glow at={[backW[0] + 80, GA - 120]} r={560 * (0.6 + 0.4 * ease.out(clamp((t - IPPON) / 10)))} color={GOLD} a={0.5 * (0.45 + 0.55 * boom)} />
        <Rings t={t} t0={IPPON} at={[backW[0] + 60, GA - 20]} gold n={3} r1={460} dur={26} w={9} squash={0.4} />
        <Rings t={t} t0={IPPON + 8} at={[youHead[0], youHead[1]]} gold n={2} r1={320} dur={24} w={7} />
        <Particles f={t} f0={IPPON} n={34} at={[backW[0] + 60, GA - 40]} seed={41} speed={[8, 20]} cone={150} dir={0} gravity={0.35} drag={0.93} life={[16, 32]} spin={0} draw={drawSpark} />
        <Particles f={t} f0={IPPON + 6} n={70} at={[540, 260]} seed={43} speed={[2, 7]} cone={300} gravity={0.12} drag={0.97} life={[50, 80]} spin={0} spread={24} draw={drawSpark} />
      </g>}
      {/* photographers at the foot of the stage (foreground silhouettes) */}
      {Array.from({ length: 9 }, (_, k) => {
        const x = -260 + k * 190 + hash(k * 4.4) * 60, y = 1790 + hash(k * 2.2) * 30, fl = hash(k * 9.1 + Math.floor(t / 2) * 0.37) < flash * 4;
        return (
          <g key={k}>
            <path d={`M${x - 58} ${y + 130} Q${x - 52} ${y + 20} ${x} ${y + 18} Q${x + 52} ${y + 20} ${x + 58} ${y + 130} Z`} fill="#040405" />
            <circle cx={x} cy={y - 12} r={30} fill="#040405" />
            <rect x={x + 6} y={y - 30} width={44} height={30} rx={5} fill="#0b0b0e" stroke="#26262c" strokeWidth={2} />
            <circle cx={x + 50} cy={y - 15} r={9} fill="#16161a" />
            {fl && <g><circle cx={x + 30} cy={y - 40} r={60} fill="#fff" opacity={0.25} /><circle cx={x + 30} cy={y - 40} r={10} fill="#fff" /></g>}
          </g>
        );
      })}
      {boom > 0 && <rect x={-3000} y={-1500} width={7000} height={4600} fill="#fff4d6" opacity={0.16 * boom} />}
    </g>
  );
};

// ---------------------------------------------------------------- the extreme close-up (front view): hands tying a white knot
const KnotECU: React.FC<{ t: number; mode: 0 | 1 }> = ({ t, mode }) => {
  const self = mode === 0;
  const tuck = sm(1, 8, t), back = sm(8, 11, t), pull = ease.out(clamp((t - 10) / 5)), rel = self ? sm(15, 19, t) : sm(13, 19, t);
  const cin = clamp((t - 10) / 5), over = cin > 0 && cin < 1 ? Math.sin(cin * Math.PI) * 0.06 : 0;
  const ks = lerp(1.24, 1, ease.out(cin)) - over, kr = lerp(-11, -3, ease.out(cin));
  const HL0: V = [330, 1108], HR0: V = [756, 1098];
  let hR = spl([[0, HR0], [0.5, [606, 1070]], [1, [548, 1214]]], tuck);
  hR = lerpV(hR, [720, 1170], back);
  let hL = lerpV(HL0, [300, 1130], tuck);
  hL = lerpV(hL, [236, 1430], pull); hR = lerpV(hR, [846, 1436], pull);
  const awayL: V = self ? [258, 1452] : [-40, 2060], awayR: V = self ? [824, 1458] : [1120, 2070];
  hL = lerpV(hL, awayL, rel); hR = lerpV(hR, awayR, rel);
  const K: V = [540, 1248];
  const restL: V = [432, 1592], restR: V = [654, 1602];
  const endHold = self ? 1 : 1 - sm(13, 18, t);
  const tipL = lerpV(restL, vadd(hL, [10, -6]), endHold), tipR = lerpV(restR, vadd(hR, [-10, -6]), endHold);
  const elL: V = self ? [-40, 930] : [-260, 1760], elR: V = self ? [1120, 920] : [1340, 1770];
  const gx0 = self ? 160 : 200, gx1 = self ? 920 : 880;
  const beltC = "#f8f8f4", stitch = "#c4c4bd", gi = "#e9e8e3";
  const endBand = (a: V, b: V, w: number) => {
    const d = vnorm(vsub(b, a)), p: V = [(-d[1] * w) / 2, (d[0] * w) / 2];
    return `M${P(vadd(a, p))} L${P(vadd(b, p))} L${P(vsub(b, p))} L${P(vsub(a, p))} Z`;
  };
  const arm = (e: V, h: V, k: string) => (
    <g key={k}>
      {!self && <path d={`M${P(e)} L${P(h)}`} stroke={GOLD} strokeWidth={150} strokeLinecap="round" opacity={0.28} />}
      <path d={`M${P(e)} L${P(h)}`} stroke={INK} strokeWidth={128} strokeLinecap="round" />
      <path d={`M${P(e)} L${P(h)}`} stroke="#f5f5f2" strokeWidth={112} strokeLinecap="round" />
      <path d={`M${P(vadd(e, [0, -26]))} L${P(vadd(h, [0, -26]))}`} stroke="#ffffff" strokeWidth={22} strokeLinecap="round" opacity={0.7} />
      {!self && <path d={`M${P(vadd(e, [0, -50]))} L${P(vadd(h, [0, -50]))}`} stroke={GOLD} strokeWidth={6} strokeLinecap="round" opacity={0.6} />}
    </g>
  );
  const z = self ? 1 + 0.03 * clamp(t / 20) : 1 + 0.03 * sm(0, 18, t);
  return (
    <g transform={`translate(540 1250) scale(${z}) translate(-540 -1250)`}>
      <rect x={-200} y={-200} width={1480} height={2320} fill={self ? "#2c2c2f" : "#3a332b"} />
      {!self && <Glow at={[900, 760]} r={700} color="#ffd796" a={0.25} />}
      <path d={`M${gx0} 600 L${gx1} 600 L${gx1 + 24} 1980 L${gx0 - 24} 1980 Z`} fill={gi} stroke={INK} strokeWidth={8} />
      <path d="M420 600 L664 600 L544 1170 Z" fill="#cfcfcb" />
      {[[700, 548], [384, 556]].map(([x0, x1], k) => (
        <g key={k}>
          <path d={`M${x0} 560 L${x1} 1196`} stroke={INK} strokeWidth={84} />
          <path d={`M${x0} 560 L${x1} 1196`} stroke="#e2e1db" strokeWidth={70} />
          {[-20, 0, 20].map((o) => <path key={o} d={`M${x0 + o} 560 L${x1 + o * 0.6} 1196`} stroke="#c9c8c1" strokeWidth={3} />)}
        </g>
      ))}
      {[[260, 760, 300, 1100], [820, 760, 780, 1100], [300, 1400, 330, 1900], [780, 1400, 760, 1900]].map(([a, b, c, d], k) => <path key={k} d={`M${a} ${b} Q${(a + c) / 2 + 30} ${(b + d) / 2} ${c} ${d}`} fill="none" stroke="#c8c7c1" strokeWidth={6} opacity={0.8} />)}
      <path d="M540 1300 Q548 1600 536 1980" fill="none" stroke={INK} strokeWidth={6} />
      <path d={`M${gx0 - 14} 1182 Q540 1216 ${gx1 + 14} 1182 L${gx1 + 14} 1290 Q540 1324 ${gx0 - 14} 1290 Z`} fill={beltC} stroke={INK} strokeWidth={8} />
      {[1204, 1230, 1256].map((y) => <path key={y} d={`M${gx0 - 10} ${y} Q540 ${y + 34} ${gx1 + 10} ${y}`} fill="none" stroke={stitch} strokeWidth={3} />)}
      <path d={endBand([506, 1290], tipL, 94)} fill={beltC} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      <path d={endBand([576, 1294], tipR, 94)} fill={beltC} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      <g transform={`translate(${K[0]} ${K[1]}) rotate(${kr}) scale(${ks})`}>
        <rect x={-78} y={-66} width={156} height={132} rx={18} fill={beltC} stroke={INK} strokeWidth={8} />
        <path d="M-70 -50 L66 52" stroke={INK} strokeWidth={7} />
        <path d="M-66 -24 L40 58 M-40 -58 L68 26" stroke={stitch} strokeWidth={3} />
      </g>
      {pull > 0.4 && pull < 1 && t < 17 && [-1, 1].map((sd) => (
        <g key={sd} opacity={clamp(Math.sin(((t - 12) / 5) * Math.PI))}>
          {[0, 1, 2].map((q) => <path key={q} d={`M${540 + sd * (120 + q * 26)} ${1150 + q * 34} l${sd * 46} ${-12}`} stroke="#ffffff" strokeWidth={7} strokeLinecap="round" />)}
        </g>
      ))}
      {arm(elL, hL, "l")}
      {arm(elR, hR, "r")}
    </g>
  );
};

// ---------------------------------------------------------------- cameras
type Cam = { z: number; F: V; C: V; r: number };
/** zoom in log space, focus moved so the move feels like a real dolly */
const lerpCam = (a: Cam, b: Cam, u: number): Cam => {
  const z = Math.exp(lerp(Math.log(a.z), Math.log(b.z), u));
  const w = Math.abs(a.z - b.z) < 1e-3 ? u : (1 / z - 1 / a.z) / (1 / b.z - 1 / a.z);
  return { z, F: lerpV(a.F, b.F, w), C: lerpV(a.C, b.C, u), r: lerp(a.r, b.r, u) };
};
const camT = (c: Cam) => `translate(${c.C[0].toFixed(2)} ${c.C[1].toFixed(2)}) rotate(${c.r.toFixed(3)}) scale(${c.z.toFixed(4)}) translate(${(-c.F[0]).toFixed(2)} ${(-c.F[1]).toFixed(2)})`;
const camP = (c: Cam, p: V): V => {
  const dx = (p[0] - c.F[0]) * c.z, dy = (p[1] - c.F[1]) * c.z, a = c.r * D2R;
  return [c.C[0] + dx * Math.cos(a) - dy * Math.sin(a), c.C[1] + dx * Math.sin(a) + dy * Math.cos(a)];
};
const camVis = (c: Cam): [number, number, number, number] => [c.F[0] - 760 / c.z, c.F[0] + 760 / c.z, c.F[1] - 1400 / c.z, c.F[1] + 1100 / c.z];
const WIDE: Cam = { z: 1, F: [540, 1250], C: [540, 1250], r: 0 };
const TOM_WIDE: Cam = { z: 0.86, F: [600, 1290], C: [540, 1260], r: 0 };
const KNOT_C: V = [540, 1262];
const ZK = 4.2;
const dojoCam = (t: number, pr: Pair): Cam => {
  const belt = (z: number): Cam => ({ z, F: knotW(pr.you), C: KNOT_C, r: 0 });
  const sh = shotOf(t);
  if (sh === 0) {
    if (t < 41) return { ...WIDE, z: 1 + 0.02 * sm(IN_DOJO, 41, t) };
    if (t < 49) return lerpCam({ ...WIDE, z: 1.02 }, belt(1.8), sm(41, 49, t));
    if (t < 57) return lerpCam(belt(1.8), WIDE, sm(49, 57, t));
    if (t < 79) return WIDE;
    if (t < 92) return lerpCam(WIDE, belt(1.9), sm(79, 89, t));
    return lerpCam(belt(1.9), WIDE, sm(92, 101, t));
  }
  if (sh === 1) return lerpCam(WIDE, belt(2.1), ease.out(clamp((t - 117) / 5)));
  if (sh === 2) return lerpCam(TOM_WIDE, belt(2.3), ease.out(clamp((t - 136) / 4)));
  if (sh === 3) return lerpCam(WIDE, belt(1.6), ease.out(clamp((t - 146) / 3)));
  return lerpCam(WIDE, belt(ZK), sm(158, 172.5, t));
};
const HERO_CAM: Cam = { z: 1.9, F: [430, 1290], C: [540, 1320], r: -5 };
const HERO_CAM2: Cam = { z: 1.75, F: [440, 1280], C: [540, 1320], r: -4 };
const STAGE_WIDE: Cam = { z: 0.6, F: [560, 1110], C: [540, 1250], r: 0 };
const MID: Cam = { z: 1.0, F: [530, 1320], C: [540, 1300], r: 0 };
const LOWCAM: Cam = { z: 1.2, F: [500, 1280], C: [540, 1340], r: -3 };
const LOWCAM2: Cam = { z: 1.32, F: [500, 1330], C: [540, 1350], r: -4 };
const CRANE: Cam = { z: 0.5, F: [560, 930], C: [540, 1160], r: 0 };
const arenaCam = (t: number): Cam => {
  if (t < 178) return lerpCam(HERO_CAM, HERO_CAM2, sm(FLIP, 178, t));
  if (t < 198) return lerpCam(HERO_CAM2, STAGE_WIDE, sm(178, 197, t));
  if (t < FLY0) return lerpCam(STAGE_WIDE, MID, sm(198, 209, t));
  if (t < IMPACT) return lerpCam(lerpCam(MID, LOWCAM, sm(FLY0 - 2, FLY0 + 5, t)), LOWCAM2, sm(FLY0, IMPACT, t));
  if (t < 236) return LOWCAM2;
  const c = t < CRANE_END ? lerpCam(LOWCAM2, CRANE, sm(236, CRANE_END, t)) : { ...CRANE, z: CRANE.z * (1 + 0.04 * sm(CRANE_END, WHIP, t)) };
  // the whip pan right into the loop (frame 0 of the film)
  return t < WHIP ? c : { ...c, F: [c.F[0] + 1900 * Math.pow(clamp((t - WHIP + 1) / 6), 1.7), c.F[1]] };
};

// ---------------------------------------------------------------- the scene
export const SceneBelt: React.FC<{ t: number }> = ({ t }) => {
  if (t < IN_DOJO) {
    return (
      <g>
        <Defs4 />
        <rect x={0} y={0} width={1080} height={1920} fill="#1c1c1f" />
        <KnotECU t={t} mode={0} />
      </g>
    );
  }
  const dojo = t < FLIP, ending = false;
  let world: React.ReactNode, cam: Cam, youHead: V | null = null;
  let bubbles: React.ReactNode = null;
  if (dojo) {
    const pr = dojoPair(t);
    const c = dojoCam(t, pr);
    cam = c;
    world = <DojoWorld t={t} pr={pr} season={SEASONS[shotOf(t)]} />;
    youHead = wpt(pr.you, solvePose(pr.you.pose).head);
    bubbles = HAHA.map(([si, a, b, s, size], k) => {
      if (t < a || t >= b) return null;
      const sj = solvePose(stuPose(t, si)), hW: V = [STU_X[si] + STU_S * sj.head[0], STU_Y + STU_S * sj.head[1]];
      const hs = camP(c, hW), pop = ease.back(clamp((t - a) / 5)), fade = 1 - sm(b - 3, b, t);
      return <Bubble key={k} x={clamp(hs[0] - 20, 150, 900)} y={hs[1] - 110} s={s} size={size} red tail={[hs[0] + 6, hs[1] - 40]} k={pop} op={fade} />;
    });
  } else {
    const pr = arenaPair(t);
    cam = arenaCam(t);
    world = <ArenaWorld t={t} pr={pr} vis={camVis(cam)} />;
    youHead = wpt(pr.you, solvePose(pr.you.pose).head);
  }
  const shk = shake(t, IMPACT, 11, 12); // the only shake: the champion's back hits the mat
  const tagOp = dojo ? sm(IN_DOJO, IN_DOJO + 3, t) * (1 - sm(32, 36, t)) : !ending ? sm(240, 245, t) : 0;
  const tagPos = youHead ? camP(cam, youHead) : ([0, 0] as V);
  const champ = sm(IPPON, IPPON + 4, t);
  const flash = t >= FLIP && t < FLIP + 7 ? 0.9 * (1 - ease.out((t - FLIP) / 7)) : 0;
  const whip = clamp((t - WHIP + 1) / 6);
  return (
    <g>
      <Defs4 />
      <rect x={0} y={0} width={1080} height={1920} fill={dojo || ending ? "#5f5f63" : "#050507"} />
      <g transform={`translate(${shk[0].toFixed(2)} ${shk[1].toFixed(2)})`}>
        <g transform={camT(cam)} filter={whip > 0 ? "url(#bt-mb)" : undefined}>{world}</g>
      </g>
      {whip > 0 && <defs><filter id="bt-mb" x="-30%" y="0%" width="160%" height="100%"><feGaussianBlur stdDeviation={`${(70 * whip).toFixed(1)} 0`} /></filter></defs>}
      {bubbles}
      {tagOp * (1 - whip) > 0.01 && <YouTag x={clamp(tagPos[0], 80, 1000)} y={clamp(tagPos[1] - 70, 700, 1800)} size={46} gold={t >= IPPON && !ending} op={tagOp * (1 - sm(0, 0.5, whip))} />}
      {!ending && champ < 1 && <Count x={56} y={738} label="FALLS" value={fmt(fallsAt(t))} anchor="start" size={62} c={RED} k={bump(t, LAND, 9)} op={1 - champ} />}
      {!ending && champ > 0 && <Count x={56} y={738} label="" value="CHAMPION" anchor="start" size={66} c={GOLD} k={lerp(1.25, 1, ease.out(champ))} op={champ} />}
      {flash > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#fffaf0" opacity={flash} />}
      {whip > 0 && <g opacity={Math.min(1, whip * 1.6)}>
        {Array.from({ length: 22 }, (_, k) => { const y = 80 + k * 84 + hash(k * 2.7) * 40, l = 300 + hash(k * 5.1) * 600, x = ((hash(k * 3.9) * 1400 - t * 140) % 1500) + 1200; return <rect key={k} x={x - l} y={y} width={l} height={3 + hash(k) * 6} fill={k % 3 ? "#ffffff" : GOLD} opacity={0.25 + 0.4 * hash(k * 1.3)} />; })}
        <rect x={0} y={0} width={1080} height={1920} fill="#000" opacity={0.25 * whip} />
      </g>}
    </g>
  );
};
export const BELT_LEN = LEN;
