// Scene 3 THE WALL (540-1170). A storm at night; a very tall ashlar stone wall fills the frame, seen face-on. YOU (white)
// sits slumped against its foot, knees up, head down, breathing. The four grey mockers (cap, ponytail, stocky, hood) jeer
// from the top. Each insult is a bubble whose words then FLY DOWN as red glowing text along a curved path and SINK INTO
// his chest: he JOLTS on each hit, the word cracks, burns white-gold and breaks into sparks that sink into his chest, a gold
// ember there steps up 1 -> 2 -> 3 (the insults charge him). The last doubt rises from his head as one red bubble
// "YOU CAN'T DO IT."; he lifts his head and thinks "...I CAN." (gold); the ember swells and he gets up, the three stored
// charges blowing out of his chest as three gold rings (the release). Then he punches the wall on the beat (811-887), then on half beats (897-982): anticipation (fist and
// shoulder back, hips turned, weight on the rear leg), a 2.5-frame strike with a smear, the fist squashed on the stone,
// flash, sparks, chips, recoil, the weight rolling back through the legs (the feet never move). Every punch grows a crack
// web outward from the fist over ~7 frames (hairlines, then branching spiderwebs with rings, long seams racing up to the
// mockers' feet); old cracks deepen and darken and shed chips; the network glows faintly. His knuckles redden with the
// days, red drops flick off, red smudges stay on the stone. DAY 1 -> 365 runs on the ground with day/night washes.
// The rhythm stops (988-1002); silence: he steps back and pulls the fist all the way back while the camera creeps in,
// the rain slows, the heart beats and the cracks pulse. DROP 2 (1050): one punch, the wall SHATTERS into hundreds of
// chunks (ballistic arcs, spin, depth, a breaking wave out from the fist, dust), the mockers fall flailing, dawn breaks
// through the gap: the sun rises, the rain stops, the clouds part, golden light; YOU stands in the gap, glowing.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { arc } from "../../kit/motion";
import { AR, Fig, H, P2, Placed, actP, jw, mixP, solve } from "./figs";
import { DROP2, GOLD, GREY, RED, SANS, SERIF, YOU_C, capsW, flashEnv, mix, sm } from "./tl";
import { FlyBubble, bubbleBox, plain } from "./ui";
import {
  Cam3, FLASHES3, GRIND, HITS3, Hit3, PX, RH, ROWS, SM, SY, T3, W3, WH, cam3w, day3, dtau3, growG, heart3, lastHit3, redK, shake3,
} from "./wall_tl";

// ---------------------------------------------------------------- YOU (facing right; feet fixed at fN 56 / fF -62 while punching)
const br = (t: number, f = 0.12) => Math.sin(t * f);
/** the white-gold sparks of insult i land in his chest between hit + SPK0 and hit + SPK1 */
const SPK0 = 4, SPK1 = 13;
/** the stored charge 0..3: steps up by one as each insult's sparks sink into his chest */
export const charge3 = (t: number) => T3.lines.reduce((s, l) => s + ease.inOut(clamp((t - l.hit - SPK0) / (SPK1 - SPK0))), 0);
/** a hard recoil: up in 1.5 f, then a damped settle with a small forward rebound */
const kick = (u: number) => (u < 0 ? 0 : u < 1.5 ? ease.out(u / 1.5) : Math.exp(-(u - 1.5) / 4) * Math.cos((u - 1.5) * 0.42));
/** the insult jolts, d = delay (overlapping action: torso first, the head a frame later, the arms after); harder each time */
const jolt3 = (t: number, d = 0) => T3.lines.reduce((s, l, i) => s + [1, 1.12, 1.25][i] * kick(t - l.hit - d), 0);
/** the brief red sting on his body at each contact (the gold comes after) */
const sting3 = (t: number) => T3.lines.reduce((s, l) => s + (t >= l.hit && t < l.hit + 8 ? Math.exp(-(t - l.hit) / 2.2) : 0), 0);
const SIT = (t: number): P2 => {
  // he no longer sinks: each charge straightens him a hair (head still down: he has not decided yet)
  const lv = charge3(t), b = br(t), jb = jolt3(t), jh = jolt3(t, 1.1), ja = jolt3(t, 1.8);
  return {
    hip: [-10 - 5 * jb, -38 + 1.5 * b - 7 * Math.max(0, jb)], lean: 30 - 1.6 * lv + 2.6 * b - 32 * jb, head: 42 - 2.5 * lv - 3 * b - 46 * jh,
    hN: [34 + 36 * ja, 62 - 74 * ja], hF: [22 + 22 * ja, 70 - 58 * ja], elbow: 1,
    fN: [96 + 10 * ja, -16 * Math.max(0, ja)], fF: [82 + 4 * ja, -6 * Math.max(0, ja)], knee: -1,
  };
};
const LOOKSIT = (t: number): P2 => { const b = br(t, 0.16); return { hip: [-10, -40 + 1.5 * b], lean: 8 + 3 * b, head: -26 + 2 * b, hN: [52, 58], hF: [40, 66], elbow: 1, fN: [96, 0], fF: [82, 0], knee: -1 }; };
const PUSH = (): P2 => ({ hip: [-6, -48], lean: 46, head: -8, hN: [12, 132], hF: [-8, 130], elbow: 1, fN: [70, 0], fF: [44, 0], knee: -1 });
const KNEEL = (t: number): P2 => ({ hip: [-4, -112 + br(t, 0.5) * 2], lean: 24, head: -12, hN: [44, 66], hF: [22, 78], elbow: 1, fN: [62, 0], fF: [-82, -4] });
const STANDG = (t: number): P2 => { const b = br(t, 0.22); return { hip: [-4, -H + 12 + 2 * b], lean: -6 - 2 * b, head: -22, hN: [34, 86], hF: [-26, 88], elbow: -1, fN: [56, 0], fF: [-62, 0] }; };
const GUARD = (t: number): P2 => ({ hip: [-8, -H + 24 + br(t, 0.3)], lean: 6, head: -4, hN: [58, -48], hF: [44, -38], elbow: 1, fN: [56, 0], fF: [-62, 0] });
/** anticipation: fist and shoulder back, hips turned back, weight on the rear leg; d = how deep (1 on beats, less on half beats) */
const LOAD = (d: number, t: number): P2 => ({ hip: [-22 * d, -H + 26 + 6 * d], lean: -7 * d, head: -2, hN: [lerp(50, -34, d), lerp(-44, -8, d) + br(t, 2.1) * 1.5], hF: [lerp(50, 66, d), -50], elbow: 1, fN: [56, 0], fF: [-62, 0] });
/** the strike: fist on the wall, hips through, the far arm pulled back (the hip turn), weight onto the front leg */
const EXT = (h: Hit3): P2 => ({ hip: [18 + h.dx * 0.5, -H + 22], lean: 18 + h.dx * 0.15, head: 4, hN: [AR - 10, -14 + h.dy], hF: [-14, 34], elbow: 1, fN: [56, 0], fF: [-62, 0] });
/** recoil / follow-through: the fist bounces off, the body settles back */
const RECOIL = (h: Hit3): P2 => ({ hip: [4, -H + 26], lean: 9, head: 0, hN: [AR - 52, -26 + h.dy * 0.6], hF: [30, -28], elbow: 1, fN: [56, 0], fF: [-62, 0] });
const PANT = (t: number): P2 => { const b = br(t, 0.45); return { hip: [-4, -H + 22 + 3 * b], lean: 20 + 4 * b, head: 18, hN: [40, 72], hF: [20, 78], elbow: 1, fN: [56, 0], fF: [-62, 0] }; };
/** the step back: the rear foot lifts and moves back from -62 to -90 (the front foot stays planted) */
const stepFoot = (t: number, a: number, b: number, x0: number, x1: number): V => { const u = clamp((t - a) / (b - a)); return [lerp(x0, x1, ease.inOut(u)), -22 * Math.sin(Math.PI * u)]; };
const SETBACK = (t: number): P2 => ({ ...PANT(t), hip: [-20 * sm(T3.back[0], T3.back[1], t), -H + 26], lean: 12, head: 4, fF: stepFoot(t, T3.back[0], T3.back[1] - 2, -62, -90) });
const WIND = (t: number): P2 => ({ hip: [-40, -H + 36 + br(t, 0.3)], lean: -16, head: -6, hN: [-110, 8 + Math.sin(t * 2.3) * 2 * sm(1020, 1046, t)], hF: [72, -54], elbow: 1, fN: [56, 0], fF: [-90, 0] });
const EXTF = (): P2 => ({ hip: [6, -H + 24], lean: 28, head: 6, hN: [AR - 8, -10], hF: [-64, 40], elbow: 1, fN: [56, 0], fF: [-90, 0] });
const TALLW = (t: number): P2 => ({ hip: [-10, -H + 16 + br(t, 0.2)], lean: -6, head: -24, hN: [30, 88], hF: [-24, 90], elbow: -1, fN: [56, 0], fF: [-90, 0] });
const TRIUMPH = (t: number): P2 => ({ hip: [-4, -H + 12 + br(t, 0.15)], lean: -8, head: -26, hN: [34, 86], hF: [-26, 88], elbow: -1, fN: [56, 0], fF: stepFoot(t, T3.stepIn[0], T3.stepIn[1], -90, -62) });

const SNAP = 2.5;
const grindPose = (t: number): P2 => {
  let h0: Hit3 | null = null, h1: Hit3 | null = null;
  for (const h of GRIND) { if (h.at <= t) h0 = h; else { h1 = h; break; } }
  if (!h0) {
    const A = GRIND[0];
    if (t >= A.at - SNAP) return mixP(LOAD(1, t), EXT(A), ease.in((t - (A.at - SNAP)) / SNAP));
    return actP(t, [{ at: T3.getUp[1], p: STANDG }, { at: T3.guard, p: GUARD, mv: 6 }, { at: A.at - SNAP - 1, p: (q) => LOAD(1, q), mv: 10 }]);
  }
  const u = t - h0.at;
  if (u < 1.2) return EXT(h0); // the fist on the stone
  const gap = h1 ? h1.at - h0.at : 99, rec = Math.min(4, gap * 0.32);
  if (u < 1.2 + rec) return mixP(EXT(h0), RECOIL(h0), ease.out((u - 1.2) / rec));
  if (!h1) return actP(t, [{ at: h0.at + 1.2 + rec, p: RECOIL(h0) }, { at: h0.at + 14, p: PANT, mv: 9 }]);
  const d = gap > 15 ? 1 : 0.72;
  if (t < h1.at - SNAP) return mixP(RECOIL(h0), LOAD(d, t), ease.inOut((u - 1.2 - rec) / (gap - 1.2 - rec - SNAP)));
  return mixP(LOAD(d, t), EXT(h1), ease.in((t - (h1.at - SNAP)) / SNAP));
};
export const you3w = (t: number): Placed => {
  let pose: P2;
  if (t < T3.getUp[0]) pose = actP(t, [{ at: 540, p: SIT }, { at: T3.lookUp, p: SIT, mv: 1 }, { at: T3.lookUp + 9, p: LOOKSIT, mv: 9 }]);
  else if (t < T3.getUp[1]) {
    // the get-up: lean forward, hands down (775-780), push up onto one knee (781), drive up to standing (790) with a dip
    pose = actP(t, [{ at: T3.getUp[0], p: LOOKSIT }, { at: 780, p: PUSH, mv: 5 }, { at: 784, p: KNEEL, mv: 4 }, { at: T3.getUp[1], p: STANDG, mv: 6 }]);
  } else if (t < T3.freeze[0]) {
    pose = grindPose(t);
    if (t < T3.getUp[1] + 8) { const k = (t - T3.getUp[1]) / 8; pose = { ...pose, hip: [pose.hip[0], pose.hip[1] + 9 * Math.sin(Math.PI * k) * (1 - k)] }; } // settles into the legs
  } else if (t < T3.strike) {
    pose = actP(t, [{ at: T3.freeze[0], p: grindPose(T3.freeze[0]) }, { at: T3.freeze[0] + 6, p: PANT, mv: 6 }, { at: T3.back[0], p: PANT, mv: 1 }, { at: T3.back[1], p: SETBACK, mv: 8 }, { at: T3.wind[1] - 6, p: WIND, mv: 28 }]);
  } else if (t < DROP2) pose = mixP(WIND(t), EXTF(), ease.in((t - T3.strike) / (DROP2 - T3.strike)));
  else pose = actP(t, [{ at: DROP2, p: EXTF() }, { at: DROP2 + 6, p: EXTF(), mv: 1 }, { at: 1064, p: TALLW, mv: 10 }, { at: T3.stepIn[0], p: TALLW, mv: 1 }, { at: T3.stepIn[0] + 2, p: TRIUMPH, mv: 2 }]);
  return { x: PX, y: 0, pose, s: SY };
};
export const fistW = (t: number): V => { const st = you3w(t); return jw(st, solve(st.pose).wN); };
const chestWf = (st: Placed): V => { const j = solve(st.pose); return jw(st, [lerp(j.hip[0], j.sh[0], 0.72), lerp(j.hip[1], j.sh[1], 0.72)]); };
export const chestW = (t: number) => chestWf(you3w(t));
/** where each punch lands (world) */
const IMP = new Map<number, V>(HITS3.map((h) => [h.idx, fistW(h.at)]));
export const impactOf = (h: Hit3): V => { const f = IMP.get(h.idx)!; return [f[0] + 12, f[1]]; };

// ---------------------------------------------------------------- camera
/** where insult i's word leaves its bubble (world), from the mocker framing at its fly frame (cached) */
const FLY_FROM: V[] = [];
const flyFrom = (i: number): V => {
  if (FLY_FROM[i]) return FLY_FROM[i];
  const l = T3.lines[i], K = cam3w(l.fly), st = mockState3(l.who, l.fly), h = jw(st, solve(st.pose).head);
  const b = bubbleBox(l.s, [(h[0] - K.c[0]) * K.z + 540, (h[1] - K.c[1]) * K.z + 960], 480, 66).c;
  return (FLY_FROM[i] = [(b[0] - 540) / K.z + K.c[0], (b[1] - 960) / K.z + K.c[1]]);
};
/** insult i's flying word in the world at t (fly..hit): a curved eased path from its bubble into his chest */
const wordW3 = (i: number, t: number, q?: number): V => {
  const l = T3.lines[i];
  return arc(flyFrom(i), chestW(t), ease.inOut(clamp(q ?? (t - l.fly) / (l.hit - l.fly))), i % 2 ? 0.3 : -0.3);
};
/** the scene camera: the keyframed one, except while an insult flies: then it follows the word down, its screen position
 *  sliding from the bubble (mocker framing) to his chest (the medium-close on YOU), zoom eased in between */
export const cam3 = (t: number): Cam3 => {
  const i = T3.lines.findIndex((l) => t > l.fly && t < l.hit);
  if (i < 0) return cam3w(t);
  const l = T3.lines[i], A = cam3w(l.fly), B = cam3w(l.hit), e = ease.inOut((t - l.fly) / (l.hit - l.fly));
  const z = A.z * Math.pow(B.z / A.z, e), w = wordW3(i, t), f = flyFrom(i), ch = chestW(l.hit);
  const s: V = [lerp((f[0] - A.c[0]) * A.z, (ch[0] - B.c[0]) * B.z, e), lerp((f[1] - A.c[1]) * A.z, (ch[1] - B.c[1]) * B.z, e)];
  return { c: [w[0] - s[0] / z, w[1] - s[1] / z], z };
};
export const toS3w = (t: number, p: V, cam?: Cam3): V => { const { c, z } = cam ?? cam3(t); const [sx, sy] = shake3(t); return [(p[0] - c[0]) * z + 540 + sx, (p[1] - c[1]) * z + 960 + sy]; };
export const youHead3w = (t: number): V => { const st = you3w(t); return toS3w(t, jw(st, solve(st.pose).head)); };
export const chestS3w = (t: number): V => toS3w(t, chestW(t));

// ---------------------------------------------------------------- the mockers on the top
export const MOCK3 = [
  { x: 230, look: { hat: "cap" as const } }, { x: 470, look: { hair: "ponytail" as const } },
  { x: 720, look: { stocky: true } }, { x: 960, look: { hat: "hood" as const } },
];
const TAUNT = (t: number, i: number): P2 => { const b = Math.abs(Math.sin(t * 0.42 + i * 1.7)); return { hip: [0, -H + 2 - b * 6], lean: 18 + b * 8, head: 26, hN: [100, 70], hF: [20, 40], elbow: 1, fN: [26, 0], fF: [-26, 0] }; };
const LAUGH = (t: number, i: number): P2 => { const b = Math.abs(Math.sin(t * 0.8 + i)); return { hip: [0, -H + 4 - b * 4], lean: -14 - b * 8, head: -24, hN: [30, 40], hF: [26, 46], elbow: 1, fN: [26, 0], fF: [-26, 0] }; };
const POINTD = (t: number): P2 => { const b = Math.abs(Math.sin(t * 0.55)); return { hip: [0, -H + 6 - 3 * b], lean: 24 + 6 * b, head: 34, hN: [AR - 18, 52 + 10 * b], hF: [16, 50], elbow: 1, fN: [30, 0], fF: [-30, 0] }; };
const SCARED = (t: number, i: number): P2 => ({ hip: [-10, -H + 12], lean: -16 + 3 * Math.sin(t * 0.9 + i), head: 30, hN: [52, -58 + 4 * Math.sin(t * 1.3 + i)], hF: [40, -48], elbow: -1, fN: [20, 0], fF: [-40, 0] });
const FALLP = (k: number, i: number): P2 => ({
  hip: [0, -H + 20], lean: 10 * Math.sin(k * 0.3 + i), head: -20,
  hN: [70 * Math.sin(k * 0.9 + i), -90 + 40 * Math.cos(k * 0.7 + i)], hF: [-60 * Math.cos(k * 0.8 + i), -70 + 40 * Math.sin(k * 1.1 + i)], elbow: 1,
  fN: [40 * Math.sin(k * 0.7 + i), -40 - 30 * Math.abs(Math.sin(k * 0.5))], fF: [-40 * Math.cos(k * 0.6 + i), -20 - 30 * Math.abs(Math.cos(k * 0.45))],
});
const lineOf = (i: number, t: number) => T3.lines.find((l) => l.who === i && t >= l.a - 4 && t < l.fly + 6);
export const mockState3 = (i: number, t: number): Placed & { look: object; op: number } => {
  const m = MOCK3[i], flip = m.x > PX + 60;
  if (t >= DROP2) {
    // the top gives way: a jolt up, then they fall back with the rubble, spinning, flailing, shrinking into the dust
    const k = Math.max(0, dtau3(t) - i * 1.3), sc = 1 / (1 + 0.012 * k);
    const dir = i % 2 ? 1 : -1;
    return { x: m.x + dir * 1.6 * k * sc, y: -WH + (-5 * k + 0.5 * 0.5 * k * k) * sc, pose: FALLP(k, i), s: SM * sc, flip, rot: dir * k * (4 + i), look: m.look, op: 1 - sm(46, 62, k) };
  }
  let pose: P2;
  if (lineOf(i, t)) pose = POINTD(t);
  else if (t >= T3.cant[0] - 4) pose = i === 2 ? POINTD(t) : (i + Math.floor(t / 23)) % 2 ? LAUGH(t, i) : POINTD(t);
  else if (t >= T3.wallQ[0] - 6) pose = SCARED(t, i);
  else if (i === 1 && t >= T3.useless[0] - 4 && t < T3.useless[1]) pose = POINTD(t);
  else pose = (i + Math.floor((t + i * 7) / 26)) % 2 ? LAUGH(t, i) : TAUNT(t, i);
  return { x: m.x, y: -WH, pose, s: SM, flip, look: m.look, op: 1 };
};
export const mockHead3 = (i: number, t: number): V => { const st = mockState3(i, t); return toS3w(t, jw(st, solve(st.pose).head)); };

// ---------------------------------------------------------------- the wall: ashlar courses, the breach the punch will open
type Blk = { r: number; x0: number; x1: number; tone: number; seed: number; breach: boolean };
const XMIN = -2000, XMAX = 3000;
const breachL = (r: number) => -240 - 220 * hash(r * 3.1 + 0.4), breachR = (r: number) => 1260 + 240 * hash(r * 5.7 + 0.2);
const BLOCKS: Blk[] = (() => {
  const out: Blk[] = [];
  for (let r = 0; r <= ROWS; r++) { // row ROWS = the coping on top
    let x = XMIN - hash(r * 1.3) * 220, k = 0;
    while (x < XMAX) {
      const w = r === ROWS ? 250 : 170 + 120 * hash(r * 13.1 + k * 1.7), cx = x + w / 2;
      out.push({ r, x0: x, x1: x + w, tone: hash(r * 7.3 + k * 2.9), seed: r * 100 + k, breach: cx > breachL(r) && cx < breachR(r) });
      x += w; k++;
    }
  }
  return out;
})();
const rowY = (r: number): [number, number] => (r === ROWS ? [-WH - 42, -WH] : [-(r + 1) * RH, -r * RH]);
const toneOf = (b: Blk, light: number) => mix(mix("#2a2a30", "#44444c", b.tone), "#d8b878", light);
const BlockArt: React.FC<{ b: Blk; lod: number; light: number }> = ({ b, lod, light }) => {
  const [y0, y1] = rowY(b.r), x0 = b.x0, x1 = b.x1, top = b.r === ROWS;
  const out: React.ReactNode[] = [<rect key="f" x={x0 + 3} y={y0 + 3} width={x1 - x0 - 6} height={y1 - y0 - 6} rx={5} fill={toneOf(b, light)} />];
  if (lod > 0.25) {
    out.push(<path key="h" d={`M${x0 + 6} ${y1 - 9} L${x0 + 6} ${y0 + 6} L${x1 - 9} ${y0 + 6}`} stroke={top ? "#a8a8b0" : "#8a8a93"} strokeWidth={top ? 4 : 2.5} fill="none" opacity={0.45} />);
    out.push(<path key="s" d={`M${x0 + 9} ${y1 - 5} L${x1 - 5} ${y1 - 5} L${x1 - 5} ${y0 + 9}`} stroke="#0a0a0c" strokeWidth={4} fill="none" opacity={0.7} />);
  }
  if (lod > 0.45) {
    for (let k = 0; k < 3; k++) { const px = lerp(x0 + 20, x1 - 20, hash(b.seed * 3.1 + k)), py = lerp(y0 + 18, y1 - 18, hash(b.seed * 5.3 + k)); out.push(<ellipse key={`p${k}`} cx={px} cy={py} rx={3 + 4 * hash(b.seed + k)} ry={2 + 3 * hash(b.seed * 2 + k)} fill="#141417" opacity={0.65} />); }
    if (hash(b.seed * 1.7) > 0.45) { const sx = lerp(x0 + 14, x1 - 24, hash(b.seed * 9.1)); out.push(<rect key="w" x={sx} y={y0 + 6} width={7 + 10 * hash(b.seed)} height={(y1 - y0) * (0.5 + 0.4 * hash(b.seed * 4))} fill="#0d0d10" opacity={0.18} rx={4} />); }
    if (hash(b.seed * 2.3) > 0.7) out.push(<path key="c" d={`M${x1 - 6} ${y0 + 6} l-14 0 l14 14 Z`} fill="#141417" opacity={0.8} />);
    if (b.r < 2 && hash(b.seed * 6.1) > 0.35) for (let k = 0; k < 4; k++) out.push(<ellipse key={`m${k}`} cx={lerp(x0 + 10, x1 - 10, hash(b.seed + k * 3.3))} cy={y1 - 6 - 4 * hash(k + b.seed)} rx={10 + 10 * hash(b.seed * k + 1)} ry={5} fill={k % 2 ? "#36402f" : "#2d3628"} opacity={0.8} />);
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- cracks (adapted from power/glass.tsx to stone, face-on)
type Ln = { pts: V[]; cum: number[] };
type Rad = Ln & { forks: (Ln & { at: number })[] };
type Web = { c: V; born: number; R: number; rads: Rad[]; rings: { r: number; k: number; inset: number }[]; seed: number; hair: boolean; chips: V[] };
type Seam = Ln & { born: number; steps: number };
const cumOf = (pts: V[]) => { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return c; };
const ln = (pts: V[]): Ln => ({ pts, cum: cumOf(pts) });
const trunc = (L: Ln, l: number): V[] => {
  if (l <= 0) return [];
  const out: V[] = [L.pts[0]];
  for (let i = 1; i < L.pts.length; i++) {
    if (L.cum[i] <= l) { out.push(L.pts[i]); continue; }
    const a = L.pts[i - 1], b = L.pts[i], u = (l - L.cum[i - 1]) / (L.cum[i] - L.cum[i - 1]);
    out.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]);
    break;
  }
  return out;
};
const pointAt = (L: Ln, l: number): V | null => { if (l > L.cum[L.cum.length - 1]) return null; const p = trunc(L, l); return p[p.length - 1]; };
/** a jagged crack walking from o at angle th; bends toward `toward` when given; stops at the wall's top and foot */
const walkCrack = (seed: number, o: V, th: number, len: number, step = 16, wob = 0.1, toward?: V): V[] => {
  const pts: V[] = [o];
  let a = th, p: V = o;
  for (let i = 0; i * step < len; i++) {
    if (toward) { const want = Math.atan2(toward[1] - p[1], toward[0] - p[0]); a += Math.atan2(Math.sin(want - a), Math.cos(want - a)) * 0.12; }
    a += (hash(seed + i * 1.71) - 0.5) * wob + (hash(seed + i * 4.13) > 0.82 ? (hash(seed + i * 2.9) - 0.5) * 0.6 : 0);
    const st = Math.min(step, len - i * step) * (0.75 + 0.5 * hash(seed + i * 3.3));
    const q: V = [p[0] + Math.cos(a) * st, p[1] + Math.sin(a) * st];
    if (q[1] < -WH + 4 || q[1] > -4) break;
    pts.push(q); p = q;
  }
  return pts;
};
const makeWeb = (c: V, born: number, R: number, n: number, nRings: number, seed: number, hair = false): Web => {
  const rads: Rad[] = Array.from({ length: n }, (_, k) => {
    const th = -Math.PI + ((k + 0.2 + 0.6 * hash(seed + k)) / n) * Math.PI * 2, len = R * (0.55 + 0.65 * hash(seed + k * 9.1));
    const main = ln(walkCrack(seed * 13 + k * 101, c, th, len, hair ? 12 : 16, hair ? 0.18 : 0.1));
    const forks: (Ln & { at: number })[] = [];
    if (!hair) for (let f = 0; f < (hash(seed + k * 5.7) > 0.45 ? 2 : 1); f++) {
      const at = main.cum[main.cum.length - 1] * (0.25 + 0.55 * hash(seed + k * 7 + f * 3)), o = pointAt(main, at); if (!o) continue;
      const side = hash(seed + k + f * 11) > 0.5 ? 1 : -1;
      const pts = walkCrack(seed * 7 + k * 31 + f * 17, o, th + side * (0.35 + 0.5 * hash(seed + f)), len * (0.18 + 0.3 * hash(seed + k + f * 2)), 12, 0.16);
      if (pts.length > 1) forks.push({ ...ln(pts), at });
    }
    return { ...main, forks };
  });
  const rings = Array.from({ length: nRings }, (_, j) => ({ r: R * [0.12, 0.26, 0.42, 0.62, 0.85][j] * (0.9 + 0.2 * hash(seed + j * 3.9)), k: j, inset: 0.06 + 0.14 * hash(seed + j) }));
  const chips: V[] = [];
  rads.forEach((r) => { const L = r.cum[r.cum.length - 1]; [0.35, 0.7].forEach((f) => { const p = pointAt(r, L * f); if (p) chips.push(p); }); });
  return { c, born, R, rads, rings, seed, hair, chips };
};
const WEBS: Web[] = [];
const SEAMS: Seam[] = [];
(() => {
  GRIND.forEach((h) => {
    const c = impactOf(h), k = h.idx;
    if (h.stage === 1) WEBS.push(makeWeb(c, h.at, 90 + 50 * k, 3 + k, 0, 5 + k * 7, true));
    else if (h.stage === 2) WEBS.push(makeWeb(c, h.at, 210 + 30 * hash(k), 6, 3, 40 + k * 17));
    else if (h.stage === 3) WEBS.push(makeWeb(c, h.at, 300 + 60 * hash(k * 2.1), 5, 2, 300 + k * 23));
    else WEBS.push(makeWeb(c, h.at, 400 + 80 * hash(k * 3.3), 4, 1, 600 + k * 29));
  });
  // long seams: up to the mockers' feet (complete by ~935), sideways across the face, more up seams at the end
  const S = (h: Hit3, toward: V, len: number, steps: number, seed: number) => {
    const o = impactOf(h), th = Math.atan2(toward[1] - o[1], toward[0] - o[0]);
    SEAMS.push({ ...ln(walkCrack(seed, o, th, len, 18, 0.12, toward)), born: h.at, steps });
  };
  const G = (i: number) => GRIND[i];
  S(G(5), [470, -WH], 1500, 5, 901); S(G(6), [740, -WH], 1500, 4, 917);
  S(G(6), [-700, -620], 1300, 5, 933); S(G(7), [1700, -500], 1300, 5, 949);
  S(G(8), [-500, -60], 1100, 4, 965); S(G(9), [1500, -1100], 1300, 4, 981);
  S(G(10), [220, -WH], 1500, 3, 997); S(G(11), [980, -WH], 1600, 3, 1013);
  S(G(12), [-900, -1200], 1500, 3, 1029); S(G(13), [1900, -150], 1500, 2, 1045);
})();
/** how many grind punches have landed after frame b, eased per punch */
const later = (b: number, t: number) => GRIND.reduce((s, h) => s + (h.at > b + 0.5 ? ease.out(clamp((t - h.at) / 6)) : 0), 0);
const dP = (pts: V[]) => (pts.length < 2 ? "" : "M" + pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L"));
/** crack paths at t in 3 depth buckets + the fresh (just grown) ones */
const crackPaths = (t: number) => {
  const B: string[][] = [[], [], [], []]; // hair/new, mid, deep, fresh
  for (const w of WEBS) {
    if (t < w.born) continue;
    const age = t - w.born, lt = later(w.born, t), grow = 0.78 * ease.out(clamp(age / 7)) + 0.22 * clamp(lt / 4);
    const bucket = age < 8 ? 3 : w.hair && lt < 2 ? 0 : lt < 4 ? 1 : 2;
    for (const r of w.rads) {
      const len = r.cum[r.cum.length - 1], l = len * grow;
      B[bucket].push(dP(trunc(r, l)));
      for (const f of r.forks) { const lf = (l - f.at) * 1.4; if (lf > 0) B[Math.min(bucket, 1) === bucket ? bucket : 1].push(dP(trunc(f, lf))); }
    }
    for (const ring of w.rings) {
      const vis = clamp((w.R * grow * 0.9 - ring.r) / 40);
      if (vis <= 0) continue;
      for (let k = 0; k < w.rads.length; k++) {
        if (hash(w.seed + ring.k * 31 + k * 7) < 0.15) continue;
        const a = pointAt(w.rads[k], ring.r), b = pointAt(w.rads[(k + 1) % w.rads.length], ring.r * (0.9 + 0.2 * hash(w.seed + k)));
        if (!a || !b) continue;
        const m: V = [lerp(a[0], b[0], 0.5) + (w.c[0] - lerp(a[0], b[0], 0.5)) * ring.inset, lerp(a[1], b[1], 0.5) + (w.c[1] - lerp(a[1], b[1], 0.5)) * ring.inset];
        const seg = ln([a, m, b]);
        B[Math.min(2, bucket === 3 ? 1 : bucket)].push(dP(trunc(seg, seg.cum[2] * vis)));
      }
    }
  }
  for (const s of SEAMS) {
    if (t < s.born) continue;
    let f = 0;
    for (const h of GRIND) if (h.at >= s.born - 0.5) f += ease.out(clamp((t - h.at) / 7));
    f = clamp(f / s.steps);
    B[t - s.born < 8 ? 3 : 1].push(dP(trunc(s, s.cum[s.cum.length - 1] * f)));
  }
  return B.map((b) => b.join(""));
};
/** brightness of the faint glow in the cracks: a flare on each punch, the heartbeat in the silence */
const crackGlow = (t: number) => {
  let f = 0;
  for (const h of GRIND) if (h.stage >= 2 && t >= h.at) f = Math.max(f, Math.exp(-(t - h.at) / 5) * 0.8);
  return (t >= T3.freeze[1] ? 0.35 + 1.2 * heart3(t) : 0.3 + 0.5 * growG(t)) + f;
};
const Cracks: React.FC<{ t: number; z: number }> = ({ t, z }) => {
  if (t < GRIND[0].at || t >= DROP2) return null;
  const [hair, mid, deep, fresh] = crackPaths(t), I = crackGlow(t), g = growG(t);
  const all = mid + deep + fresh;
  const wz = Math.max(1, 0.8 / z); // keep them readable when the camera is wide
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={all} stroke="#ffcf7a" strokeWidth={10 * wz} opacity={0.09 * I} filter="url(#yc-b16)" />
      {/* the lit lower lip of each crack */}
      <g transform="translate(1.5 2.5)" opacity={0.5}><path d={hair + mid + deep + fresh} stroke="#9c9ca6" strokeWidth={1.6 * wz} /></g>
      <path d={hair} stroke="#060607" strokeWidth={2.2 * wz} />
      <path d={mid} stroke="#050506" strokeWidth={(2.6 + 0.8 * g) * wz} />
      <path d={deep} stroke="#020203" strokeWidth={(3.4 + 1.2 * g) * wz} />
      <path d={fresh} stroke="#050506" strokeWidth={3.2 * wz} />
      <path d={deep + mid} stroke="#ffd98f" strokeWidth={1.4 * wz} opacity={Math.min(0.9, 0.25 * I)} />
      <path d={fresh} stroke="#fff4d8" strokeWidth={2.2 * wz} opacity={0.95} />
    </g>
  );
};
/** chips crumbling off the crack edges, spalls on the late punches, dust trickling out of the network */
const Crumble: React.FC<{ t: number }> = ({ t }) => {
  if (t >= DROP2 + 2) return null;
  const out: React.ReactNode[] = [];
  WEBS.forEach((w, wi) => {
    if (w.hair) return;
    w.chips.forEach((p, k) => {
      for (let n = 0; n < 4; n++) {
        const t0 = w.born + 9 + n * 21 + hash(wi * 7 + k * 3 + n) * 14, u = t - t0;
        if (u < 0 || u > 34) continue;
        const s = 3 + 6 * hash(wi + k * 5 + n), x = p[0] + (hash(k + n * 9) - 0.5) * 1.2 * u, y = p[1] + 0.5 * 0.55 * u * u;
        out.push(<path key={`c${wi}_${k}_${n}`} d={`M${x - s} ${y} L${x} ${y - s} L${x + s} ${y - s * 0.2} L${x + s * 0.4} ${y + s * 0.8}Z`} fill="#55555d" stroke="#0b0b0d" strokeWidth={1} opacity={1 - u / 34} />);
        if (u < 16) out.push(<circle key={`d${wi}_${k}_${n}`} cx={p[0]} cy={p[1] + u * 1.5} r={4 + u * 0.8} fill="#8c8a84" opacity={0.18 * (1 - u / 16)} />);
      }
    });
  });
  GRIND.filter((h) => h.stage >= 3).forEach((h) => {
    const I = impactOf(h);
    for (let k = 0; k < (h.stage === 4 ? 5 : 2); k++) {
      const u = t - h.at - 1 - k * 0.7; if (u < 0 || u > 40) continue;
      const vx = (hash(h.idx * 7 + k) - 0.5) * 9, vy = -2 - 4 * hash(h.idx * 3 + k), s = 9 + 12 * hash(h.idx + k * 5);
      const x = I[0] + vx * u, y = I[1] + vy * u + 0.5 * 0.9 * u * u;
      out.push(<g key={`sp${h.idx}_${k}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(u * 14 * (hash(k) - 0.5)).toFixed(0)})`} opacity={1 - u / 40}><path d={`M${-s} ${-s * 0.4} L${-s * 0.2} ${-s} L${s} ${-s * 0.5} L${s * 0.7} ${s * 0.7} L${-s * 0.6} ${s * 0.6}Z`} fill="#3c3c43" stroke="#0a0a0c" strokeWidth={2} /><path d={`M${-s * 0.2} ${-s} L${s} ${-s * 0.5}`} stroke="#9c9ca6" strokeWidth={2} /></g>);
    }
  });
  return <g>{out}</g>;
};
/** faint red smudges left on the stone where the bleeding knuckles land (from the 5th punch) */
const Smudges: React.FC<{ t: number }> = ({ t }) => {
  if (t >= DROP2) return null;
  return (
    <g>
      {GRIND.filter((h) => h.idx >= 4 && t >= h.at).map((h) => {
        const I = impactOf(h), a = (0.2 + 0.35 * redK(h.at)) * ease.out(clamp((t - h.at) / 3)), sd = h.idx * 11;
        return (
          <g key={h.idx} opacity={a}>
            {[0, 1, 2].map((k) => <ellipse key={k} cx={I[0] + 4 + (hash(sd + k) - 0.5) * 18} cy={I[1] + (hash(sd + k * 3) - 0.5) * 20} rx={9 + 6 * hash(sd + k * 5)} ry={5 + 4 * hash(sd + k * 7)} fill="#8e1d16" transform={`rotate(${(hash(sd + k * 9) - 0.5) * 70} ${I[0]} ${I[1]})`} />)}
            <path d={`M${I[0] + 2} ${I[1] + 6} l1 ${16 + 20 * hash(sd)}`} stroke="#8e1d16" strokeWidth={3} strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- the punch FX
const SPARK = ["#ffffff", "#fff0c4", "#ffd27a", "#ffb04a"];
const Impacts: React.FC<{ t: number }> = ({ t }) => {
  const out: React.ReactNode[] = [];
  for (const h of HITS3) {
    const u = t - h.at;
    if (u < -SNAP || u > 32) continue;
    const I = impactOf(h), L = h.lvl;
    if (u < 0) continue;
    // flash
    out.push(<circle key={`f${h.idx}`} cx={I[0]} cy={I[1]} r={(46 + 40 * L) * (1 + u * 0.05)} fill="url(#yc5-flash)" opacity={Math.exp(-u / (2.4 + 0.8 * L))} />);
    if (h.stage === 1) { const s = (60 + 40 * L) * Math.max(0, 1 - u / 8); if (s > 0) out.push(<path key={`st${h.idx}`} d={`M${I[0] - s} ${I[1]} L${I[0] + s} ${I[1]} M${I[0]} ${I[1] - s * 0.6} L${I[0]} ${I[1] + s * 0.6}`} stroke="#fff" strokeWidth={4 * (1 - u / 8)} strokeLinecap="round" />); }
    // shock ring through the stone
    for (let r = 0; r < (h.stage >= 3 ? 2 : 1); r++) { const uu = u + 1.5 - r * 3; if (uu < 0) continue; const p = clamp(uu / (10 + 3 * L)), rr = 16 + ease.out(p) * (70 + 60 * L); out.push(<circle key={`r${h.idx}${r}`} cx={I[0]} cy={I[1]} r={rr} fill="none" stroke={r ? "#ffcf7a" : "#fff6e0"} strokeWidth={(5 + L) * (1 - p)} opacity={(1 - p) * 0.85} />); }
    // sparks
    const n = Math.round(8 + 6 * L);
    for (let k = 0; k < n; k++) {
      const sd = h.idx * 97 + k * 13, life = 6 + 10 * hash(sd), us = u + 1.5;
      if (us > life) continue;
      const a = -Math.PI * 0.5 + (hash(sd + 1) - 0.5) * Math.PI * 1.6 + Math.PI, sp = (7 + 14 * hash(sd + 2)) * (0.7 + 0.3 * L);
      const vx = -Math.abs(Math.cos(a)) * sp * (hash(sd + 4) > 0.3 ? 1 : -0.6), vy = Math.sin(a) * sp;
      const x = I[0] + vx * us, y = I[1] + vy * us + 0.45 * us * us, q = Math.max(0, us - 1.6), px = I[0] + vx * q, py = I[1] + vy * q + 0.45 * q * q;
      out.push(<path key={`s${h.idx}_${k}`} d={`M${px.toFixed(1)} ${py.toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)}`} stroke={SPARK[Math.floor(hash(sd + 3) * 4)]} strokeWidth={2.8} strokeLinecap="round" opacity={1 - us / life} />);
    }
    // stone debris + a dust puff
    for (let k = 0; k < 4 + h.stage * 2; k++) {
      const sd = h.idx * 41 + k * 7, life = 20, uu = u + 1; if (uu > life) continue;
      const vx = -(2 + 7 * hash(sd)) * (hash(sd + 1) > 0.25 ? 1 : -0.7), vy = -(2 + 6 * hash(sd + 2)), s = 3 + 5 * hash(sd + 3);
      out.push(<rect key={`db${h.idx}_${k}`} x={I[0] + vx * uu} y={I[1] + vy * uu + 0.5 * 0.8 * uu * uu} width={s} height={s * 0.8} fill="#6d6d75" transform={`rotate(${uu * 30} ${I[0] + vx * uu} ${I[1] + vy * uu + 0.4 * uu * uu})`} opacity={1 - uu / life} />);
    }
    if (u < 22) for (let k = 0; k < 3; k++) out.push(<circle key={`pf${h.idx}_${k}`} cx={I[0] - 6 - u * (1 + k)} cy={I[1] + (k - 1) * 14 + u * 0.4} r={8 + u * (1.4 + 0.4 * k)} fill="#8c8a84" opacity={0.25 * (1 - u / 22)} />);
    // red drops flicking off the knuckles (from the 4th punch)
    if (h.idx >= 3 && h.stage < 5) for (let k = 0; k < 2 + Math.floor(h.idx / 4); k++) {
      const sd = h.idx * 31 + k * 5, uu = u - 1 - hash(sd) * 2; if (uu < 0 || uu > 22) continue;
      const vx = -(2 + 4 * hash(sd + 1)), vy = -(3 + 4 * hash(sd + 2)), x = I[0] - 8 + vx * uu, y = I[1] + 6 + vy * uu + 0.5 * 0.9 * uu * uu, r = 3.5 + 2.5 * hash(sd + 3);
      const ang = (Math.atan2(vy + 0.9 * uu, vx) * 180) / Math.PI - 90;
      out.push(<path key={`bd${h.idx}_${k}`} transform={`rotate(${ang.toFixed(0)} ${x} ${y})`} d={`M${x} ${y - r * 2.2} Q${x + r} ${y - r * 0.4} ${x} ${y + r} Q${x - r} ${y - r * 0.4} ${x} ${y - r * 2.2}Z`} fill="#e3271e" opacity={(1 - uu / 22) * (0.5 + 0.5 * redK(h.at))} />);
    }
  }
  return <g>{out}</g>;
};
/** the strike smear (2.5 frames of a blurred arm streak) and the fist squashed flat on the stone */
const StrikeFx: React.FC<{ t: number }> = ({ t }) => {
  const h = HITS3.find((q) => t >= q.at - (q.stage === 5 ? 3.5 : SNAP) && t < q.at + 2.2);
  if (!h) return null;
  const out: React.ReactNode[] = [];
  if (t < h.at + 0.2) {
    const pts = [0, 0.7, 1.4, 2.1, 2.8].map((d) => fistW(Math.max(h.at - (h.stage === 5 ? 3.5 : SNAP), t - d)));
    out.push(<path key="sm" d={dP(pts)} stroke={h.stage === 5 ? "#fff3c8" : "#ffffff"} strokeWidth={h.stage === 5 ? 46 : 30} strokeLinecap="round" fill="none" opacity={0.42} filter="url(#yc-b6)" />);
  } else {
    const I = impactOf(h), k = 1 - (t - h.at) / 2.2;
    out.push(<ellipse key="sq" cx={I[0] - 4} cy={I[1]} rx={7 + 3 * k} ry={15 + 8 * k} fill="#ffffff" opacity={0.9 * k} />);
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- the shatter (1050): chunks, dust
type Chunk = { c: V; pts: V[]; v: V; w: number; k: number; delay: number; tone: number; i: number; small: boolean };
const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  const I = impactOf(HITS3[HITS3.length - 1]);
  const push = (pts: V[], tone: number, small: boolean) => {
    const i = out.length, c: V = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
    const dx = c[0] - I[0], dy = c[1] - I[1], d = Math.hypot(dx, dy) || 1;
    const sp = (small ? 5 : 3) + 20 * Math.exp(-d / 520) * (0.6 + 0.8 * hash(i * 1.3));
    const v: V = [(dx / d) * sp + (hash(i * 2.9) - 0.5) * 3, (dy / d) * sp * 0.7 - (3 + 7 * Math.exp(-d / 700) * hash(i * 3.7))];
    out.push({ c, pts: pts.map((p) => [p[0] - c[0], p[1] - c[1]] as V), v, w: (hash(i * 4.1) - 0.5) * (small ? 30 : 14), k: 0.006 + 0.03 * Math.exp(-d / 650) * (0.5 + hash(i * 5.3)), delay: d / 260, tone, i, small });
  };
  BLOCKS.filter((b) => b.breach).forEach((b) => {
    const [y0, y1] = rowY(b.r), u1 = 0.3 + 0.4 * hash(b.seed * 1.1), u2 = 0.3 + 0.4 * hash(b.seed * 2.2), x0 = b.x0 + 3, x1 = b.x1 - 3;
    const P: V = [lerp(x0, x1, u1), y0 + 3], Q: V = [lerp(x0, x1, u2), y1 - 3], M: V = [lerp(x0, x1, 0.5) + (hash(b.seed) - 0.5) * 30, lerp(y0, y1, 0.5)];
    push([[x0, y0 + 3], P, M, Q, [x0, y1 - 3]], b.tone, false);
    push([P, [x1, y0 + 3], [x1, y1 - 3], Q, M], b.tone, false);
  });
  for (let k = 0; k < 260; k++) {
    const r = Math.floor(hash(k * 1.37) * ROWS), [y0, y1] = rowY(r), x = lerp(breachL(r), breachR(r), hash(k * 2.11)), y = lerp(y0, y1, hash(k * 3.3)), s = 4 + 9 * hash(k * 4.4), a = hash(k * 5.5) * 6.28;
    push([0, 1, 2, 3].map((m) => [x + Math.cos(a + m * 1.6) * s * (0.6 + 0.6 * hash(k + m)), y + Math.sin(a + m * 1.6) * s * (0.6 + 0.6 * hash(k * 2 + m))] as V), hash(k * 6.6), true);
  }
  return out;
})();
const GRAV = 0.9;
const Chunks: React.FC<{ t: number; light: number }> = ({ t, light }) => {
  if (t < DROP2) return null;
  const T = dtau3(t), I = impactOf(HITS3[HITS3.length - 1]);
  return (
    <g>
      {CHUNKS.map((ch) => {
        const tt = Math.max(0, T - ch.delay);
        const s = 1 / (1 + ch.k * tt), off: V = [ch.c[0] - I[0] + ch.v[0] * tt, ch.c[1] - I[1] + ch.v[1] * tt + 0.5 * GRAV * tt * tt];
        // they fly away from him (into depth): the far-side ground at that depth is where they land
        const yG = -170 + 170 * s, x = I[0] + off[0] * s, y0 = I[1] + off[1] * s, landed = y0 > yG, y = landed ? yG : y0;
        if (tt > 90) return null;
        const d = "M" + ch.pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") + "Z";
        return (
          <g key={ch.i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(landed ? (hash(ch.i) - 0.5) * 50 : ch.w * tt).toFixed(1)}) scale(${s.toFixed(3)} ${(landed ? s * 0.6 : s).toFixed(3)})`} opacity={1 - sm(60, 90, tt)}>
            <path d={d} fill={mix(mix("#2a2a30", "#4a4a52", ch.tone), "#e0b46a", light * 0.5)} stroke="#0a0a0c" strokeWidth={ch.small ? 1.2 : 3} strokeLinejoin="round" />
            {!ch.small && <path d={"M" + ch.pts.slice(0, 2).map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L")} stroke={mix("#9c9ca6", "#ffe2a0", light)} strokeWidth={3} opacity={0.7} />}
          </g>
        );
      })}
    </g>
  );
};
const DUST = Array.from({ length: 18 }, (_, i) => ({ x: lerp(-200, 1300, hash(i * 2.3)), y: -40 - 900 * hash(i * 3.1) ** 1.6, r: 120 + 180 * hash(i * 4.7), d: hash(i * 5.9) * 10 }));
const Dust: React.FC<{ t: number; light: number }> = ({ t, light }) => {
  if (t < DROP2) return null;
  const T = dtau3(t);
  return (
    <g filter="url(#yc-b30)">
      {DUST.map((p, i) => { const u = T - p.d; if (u < 0) return null; const a = 0.55 * sm(0, 6, u) * (1 - sm(40, 95, u)); return a > 0.01 ? <circle key={i} cx={p.x + (hash(i) - 0.5) * u * 3} cy={p.y + u * 2} r={p.r * (0.4 + 0.02 * u)} fill={mix("#77736b", "#e8c98a", light)} opacity={a} /> : null; })}
    </g>
  );
};

// ---------------------------------------------------------------- sky, the far side, the ground, the rain
const CLOUDS = Array.from({ length: 12 }, (_, i) => ({ x: -1200 + i * 280 + hash(i) * 120, y: -1750 - 700 * hash(i * 3.3), rx: 380 + 220 * hash(i * 5.1), ry: 120 + 80 * hash(i * 7.3) }));
const HILLS = (seed: number, y0: number, amp: number) => { const pts: V[] = []; for (let i = 0; i <= 60; i++) { const x = -2000 + i * 90; pts.push([x, y0 - amp * (0.4 + 0.6 * hash(seed + i * 0.37)) * (0.6 + 0.4 * Math.sin(i * 0.31 + seed))]); } return "M-2000 0 L" + pts.map((p) => `${p[0]} ${p[1].toFixed(0)}`).join(" L") + " L3400 0Z"; };
const HILL1 = HILLS(2.2, -300, 160), HILL2 = HILLS(7.7, -170, 110);
const sunY = (t: number) => lerp(-100, -600, sm(DROP2 + 6, 1160, t));
export const SUNX = 610;
const FarSide: React.FC<{ t: number; fl: number }> = ({ t, fl }) => {
  const w = W3(t), part = w.dawn;
  return (
    <g>
      <rect x={-3000} y={-5000} width={7000} height={5100} fill="url(#yc5-storm)" />
      {part > 0.005 && <rect x={-3000} y={-5000} width={7000} height={5100} fill="url(#yc5-dawn)" opacity={part} />}
      {fl > 0.01 && <rect x={-3000} y={-5000} width={7000} height={5100} fill="#9fb0d8" opacity={fl * 0.35} />}
      {part > 0.01 && (
        <g opacity={part}>
          {Array.from({ length: 11 }, (_, i) => { const a = (-178 + i * 17.6) * Math.PI / 180, y = sunY(t); return <path key={i} d={`M${SUNX} ${y} L${SUNX + Math.cos(a - 0.04) * 4000} ${y + Math.sin(a - 0.04) * 4000} L${SUNX + Math.cos(a + 0.04) * 4000} ${y + Math.sin(a + 0.04) * 4000}Z`} fill="#ffe2a0" opacity={0.09} />; })}
          <circle cx={SUNX} cy={sunY(t)} r={330} fill="#ffcf7a" opacity={0.45} filter="url(#yc-b30)" />
          <circle cx={SUNX} cy={sunY(t)} r={120} fill="#fff1c8" />
        </g>
      )}
      <path d={HILL1} fill={mix("#15171d", "#a86a3c", part * 0.8)} />
      <path d={HILL2} fill={mix("#101216", "#7a4a2a", part * 0.8)} />
      <rect x={-3000} y={-170} width={7000} height={180} fill={mix("#0e0f12", "#b88a4a", part * 0.7)} />
      {/* storm clouds above the wall; they part at dawn */}
      <g filter="url(#yc-b16)">
        {CLOUDS.map((c, i) => { const side = c.x < SUNX ? -1 : 1, dx = side * 900 * ease.inOut(part) + ((t * (0.8 + hash(i))) % 400) - 200; return <ellipse key={i} cx={c.x + dx} cy={c.y - 200 * part} rx={c.rx} ry={c.ry} fill={mix(mix("#16181f", "#4a5070", fl * 0.8), "#d89a60", part * 0.7)} opacity={0.9 - 0.3 * part} />; })}
      </g>
    </g>
  );
};
const PUDDLES = Array.from({ length: 9 }, (_, i) => ({ x: -500 + i * 230 + hash(i) * 120, y: 70 + 280 * hash(i * 3.1), rx: 90 + 90 * hash(i * 5.3), ry: 14 + 12 * hash(i * 7.1) }));
const Ground: React.FC<{ t: number; fl: number; light: number }> = ({ t, fl, light }) => {
  const w = W3(t);
  return (
    <g>
      <rect x={-3000} y={0} width={7000} height={2600} fill="url(#yc5-ground)" />
      <rect x={-3000} y={0} width={7000} height={26} fill="#000" opacity={0.45} />
      {PUDDLES.map((p, i) => (
        <g key={i}>
          <ellipse cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} fill={mix(mix("#1c1f27", "#7f8db0", fl), "#e8b870", light)} opacity={0.55} />
          {w.rain > 0.05 && [0, 1].map((k) => { const ph = ((t * 0.07 + hash(i * 3 + k)) % 1); return <ellipse key={k} cx={p.x + (hash(i * 7 + k + Math.floor(t * 0.07 + hash(i * 3 + k))) - 0.5) * p.rx} cy={p.y} rx={4 + 26 * ph} ry={1.5 + 6 * ph} fill="none" stroke="#c9d3e6" strokeWidth={1.5} opacity={0.6 * (1 - ph) * w.rain} />; })}
        </g>
      ))}
      {Array.from({ length: 30 }, (_, i) => { const x = -900 + hash(i * 3.3) * 2600, r = 6 + 18 * hash(i * 1.1) ** 2, y = 40 + hash(i * 4.4) * 600; return <ellipse key={`r${i}`} cx={x} cy={y} rx={r * 1.4} ry={r * 0.55} fill="#1d1d22" stroke="#09090b" strokeWidth={2} />; })}
    </g>
  );
};
export const Rain3: React.FC<{ t: number }> = ({ t }) => {
  const w = W3(t);
  if (w.rain < 0.01) return null;
  const sl0 = 1002, tt = t < sl0 ? t : t < DROP2 ? sl0 + (t - sl0) * 0.22 : sl0 + (DROP2 - sl0) * 0.22 + (t - DROP2);
  const n = Math.round(220 * w.rain), out: React.ReactNode[] = [], slant = -0.3;
  for (let i = 0; i < n; i++) {
    const sp = 54 + hash(i * 3.3) * 22, L = 40 + hash(i * 8.1) * 44;
    const y = ((hash(i * 5.1) * 2100 + tt * sp) % 2100) - 90, x = ((((hash(i * 1.7) * 1500 + y * slant) % 1500) + 1500) % 1500) - 200;
    out.push(<line key={i} x1={x} y1={y} x2={x - slant * L} y2={y - L} stroke="#dfe7f5" strokeWidth={i % 4 === 0 ? 2.8 : 1.8} opacity={0.16 + 0.22 * hash(i * 2.9)} />);
  }
  return <g strokeLinecap="round">{out}</g>;
};

// ---------------------------------------------------------------- YOU's stored charge (the chest ember), the release, the knuckles
/** the ember swells while he thinks "...I CAN." (chestGold), the three charges pull into the core just before the burst */
const swell3 = (t: number) => sm(T3.chestGold[0], T3.chestGold[1], t);
const ChargeCore: React.FC<{ t: number; at: V }> = ({ t, at }) => {
  const lv = charge3(t);
  if (lv < 0.02 || t > T3.burst + 2) return null;
  const sw = swell3(t), pull = sm(T3.burst - 9, T3.burst, t);
  // a flare each time a charge lands (the sparks arrive hit+4..hit+13)
  const flare = T3.lines.reduce((s, l) => { const u = t - l.hit - SPK0 - 3; return s + (u < -3 || u > 20 ? 0 : u < 0 ? (u + 3) / 3 : Math.exp(-u / 5)); }, 0);
  const r = (8 + 8 * lv + 8 * sw + 7 * flare) * (1 + (0.05 + 0.07 * sw) * Math.sin(t * (0.5 + 0.5 * sw)));
  const out: React.ReactNode[] = [
    <circle key="h" cx={at[0]} cy={at[1]} r={r * 1.9} fill={GOLD} opacity={Math.min(0.6, 0.22 + 0.08 * lv + 0.12 * sw + 0.25 * flare)} filter="url(#yc-b16)" />,
    <circle key="m" cx={at[0]} cy={at[1]} r={r * 1.1} fill={GOLD} opacity={0.9} filter="url(#yc-b6)" />,
    <circle key="c" cx={at[0]} cy={at[1]} r={r * 0.55} fill="#fff8e6" />,
  ];
  // the three stored charges: one bright mote per insult orbiting inside the glow (they pull into the core before the burst)
  for (let k = 0; k < 3; k++) {
    const a = clamp(lv - k);
    if (a <= 0.01) continue;
    const ang = t * 0.21 + k * 2.094, rr = (r * 1.05 + 4) * (1 - pull) * lerp(1.8, 1, ease.out(a));
    const p: V = [at[0] + Math.cos(ang) * rr, at[1] + Math.sin(ang) * rr * 0.8];
    out.push(<circle key={`mg${k}`} cx={p[0]} cy={p[1]} r={6.5} fill={GOLD} opacity={0.8 * a} filter="url(#yc-b4)" />, <circle key={`mo${k}`} cx={p[0]} cy={p[1]} r={3.4} fill="#ffffff" opacity={a} />);
  }
  // a ring pulled INTO his chest as each insult's sparks sink in
  T3.lines.forEach((l, i) => {
    const u = (t - l.hit - 2) / (SPK1 - 2);
    if (u < 0 || u > 1) return;
    out.push(<circle key={`in${i}`} cx={at[0]} cy={at[1]} r={lerp(70 + 12 * i, 8, ease.in(u))} fill="none" stroke="#ffe6a8" strokeWidth={2 + 4 * u} opacity={0.75 * Math.sin(Math.PI * u)} />);
  });
  return <g opacity={1 - sm(T3.burst, T3.burst + 2, t)}>{out}</g>;
};
/** the release (burst): the three stored charges blow out of his chest as three gold shock rings + rays, a white flash */
const Release: React.FC<{ t: number; at: V }> = ({ t, at }) => {
  const u0 = t - T3.burst;
  if (u0 < 0 || u0 > 26) return null;
  const out: React.ReactNode[] = [];
  if (u0 < 6) out.push(<circle key="fl" cx={at[0]} cy={at[1]} r={40 + 30 * u0} fill="#fff6dc" opacity={0.85 * (1 - u0 / 6)} filter="url(#yc-b16)" />);
  [0, 2.5, 5].forEach((d, k) => {
    const u = (u0 - d) / 18;
    if (u < 0 || u > 1) return;
    out.push(<circle key={`r${k}`} cx={at[0]} cy={at[1]} r={26 + ease.out(u) * (170 + 40 * k)} fill="none" stroke={k === 1 ? "#fff3cf" : GOLD} strokeWidth={(16 - 3 * k) * (1 - u)} opacity={1 - u} />);
  });
  if (u0 < 12) for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 + 0.2, e = ease.out(u0 / 12), r0 = 30 + 140 * e, r1 = 70 + 220 * e;
    out.push(<path key={`ray${k}`} d={`M${(at[0] + Math.cos(a) * r0).toFixed(1)} ${(at[1] + Math.sin(a) * r0).toFixed(1)} L${(at[0] + Math.cos(a) * r1).toFixed(1)} ${(at[1] + Math.sin(a) * r1).toFixed(1)}`} stroke={k % 2 ? "#fff3cf" : GOLD} strokeWidth={6 * (1 - u0 / 12)} strokeLinecap="round" opacity={1 - u0 / 12} />);
  }
  return <g>{out}</g>;
};
/** sweat flung off his head by each jolt */
const JoltSweat: React.FC<{ t: number }> = ({ t }) => {
  const out: React.ReactNode[] = [];
  T3.lines.forEach((l, i) => {
    const u = t - l.hit - 1;
    if (u < 0 || u > 14) return;
    const st = you3w(l.hit + 1), hd = jw(st, solve(st.pose).head);
    for (let k = 0; k < 4; k++) {
      const sd = i * 17 + k * 5, vx = (hash(sd) - 0.65) * 9, vy = -4 - 4 * hash(sd + 1), x = hd[0] + vx * u, y = hd[1] - 8 + vy * u + 0.5 * 0.9 * u * u;
      out.push(<ellipse key={`${i}_${k}`} cx={x} cy={y} rx={3} ry={4.5} fill="#e8f2ff" opacity={0.85 * (1 - u / 14)} />);
    }
  });
  return <g>{out}</g>;
};
const Knuckles: React.FC<{ t: number; st: Placed }> = ({ t, st }) => {
  const k = redK(t);
  if (k < 0.02) return null;
  const j = solve(st.pose), wN = jw(st, j.wN), wF = jw(st, j.wF);
  const hit = lastHit3(t), flare = hit && hit.stage < 6 ? Math.exp(-(t - hit.at) / 5) : 0;
  return (
    <g>
      {[wN, wF].map((w, i) => (
        <g key={i} opacity={i ? 0.75 : 1}>
          <circle cx={w[0]} cy={w[1]} r={(14 + 10 * k + 8 * flare) * SY} fill="#ff2a1a" opacity={0.45 * k} filter="url(#yc-b6)" />
          <circle cx={w[0]} cy={w[1]} r={(7.5 + 1.5 * k) * SY} fill={mix("#ffffff", "#e0261c", 0.25 + 0.7 * k)} />
          {k > 0.4 && <path d={`M${w[0] + 3} ${w[1] + 6} q2 ${8 + 8 * k} -1 ${14 + 10 * k}`} stroke="#d8231a" strokeWidth={3} fill="none" strokeLinecap="round" opacity={k} />}
        </g>
      ))}
    </g>
  );
};

// ---------------------------------------------------------------- scene
export const Scene3W: React.FC<{ t: number; cam?: Cam3; hud?: boolean }> = ({ t, cam, hud = true }) => {
  const { c, z } = cam ?? cam3(t), [sx, sy] = cam ? [0, 0] : shake3(t);
  const w = W3(t), you = you3w(t);
  const fl = FLASHES3.reduce((a, f) => Math.max(a, flashEnv(t - f.f) * f.a), 0) * (1 - w.dawn);
  const light = w.dawn;
  const lod = clamp((z - 0.3) / 0.5);
  // view bounds (world) for culling the blocks
  const vx0 = c[0] - 600 / z, vx1 = c[0] + 600 / z, vy0 = c[1] - 1000 / z, vy1 = c[1] + 1000 / z;
  const blocks = BLOCKS.filter((b) => (t < DROP2 || !b.breach) && b.x1 > vx0 && b.x0 < vx1 && rowY(b.r)[1] > vy0 && rowY(b.r)[0] < vy1);
  const glow = sm(T3.burst - 4, T3.burst + 2, t);
  // the stored charge lifts his glow a step per insult (and a faint gold aura) until the release takes over
  const lv = t < T3.burst + 4 ? charge3(t) * (1 - glow) : 0, sw = swell3(t) * (1 - glow), sting = sting3(t);
  const mocks = MOCK3.map((_, i) => mockState3(i, t));
  const wallL = mix("#121215", "#2a2018", light * 0.4);
  return (
    <g>
      <defs>
        <linearGradient id="yc5-storm" gradientUnits="userSpaceOnUse" x1="0" y1={-4200} x2="0" y2={0}><stop offset="0" stopColor="#07080c" /><stop offset="0.6" stopColor="#1a1e29" /><stop offset="1" stopColor="#2c3240" /></linearGradient>
        <linearGradient id="yc5-dawn" gradientUnits="userSpaceOnUse" x1="0" y1={-4200} x2="0" y2={0}><stop offset="0" stopColor="#2a3a68" /><stop offset="0.5" stopColor="#c0704a" /><stop offset="0.85" stopColor="#ffb862" /><stop offset="1" stopColor="#ffe2a0" /></linearGradient>
        <linearGradient id="yc5-ground" gradientUnits="userSpaceOnUse" x1="0" y1={0} x2="0" y2={900}><stop offset="0" stopColor={mix("#1f2026", "#5a4630", light)} /><stop offset="1" stopColor="#0c0c0e" /></linearGradient>
        <radialGradient id="yc5-flash"><stop offset="0%" stopColor="#ffffff" /><stop offset="25%" stopColor="#fff2cc" stopOpacity={0.9} /><stop offset="60%" stopColor="#ffcf7a" stopOpacity={0.35} /><stop offset="100%" stopColor="#ffb04a" stopOpacity={0} /></radialGradient>
        <radialGradient id="yc5-hb" cx="0.5" cy="0.55" r="0.72"><stop offset="0.5" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.9} /></radialGradient>
        <radialGradient id="yc5-sunwash" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#ffd98a" stopOpacity={0.6} /><stop offset="1" stopColor="#ffd98a" stopOpacity={0} /></radialGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#0b0c10" />
      <g transform={`translate(${(540 + sx).toFixed(2)} ${(960 + sy).toFixed(2)}) scale(${z.toFixed(4)}) translate(${(-c[0]).toFixed(1)} ${(-c[1]).toFixed(1)})`}>
        <FarSide t={t} fl={fl} />
        {/* the wall: mortar behind, then the stones (the breach is gone after the punch) */}
        {t < DROP2 ? <rect x={XMIN - 300} y={-WH - 42} width={XMAX - XMIN + 600} height={WH + 42} fill={wallL} /> : (
          <g fill={wallL}>
            {Array.from({ length: ROWS + 1 }, (_, r) => { const [y0, y1] = rowY(r); return <g key={r}><rect x={XMIN - 300} y={y0} width={breachL(r) - XMIN + 300 - 40} height={y1 - y0} /><rect x={breachR(r) + 40} y={y0} width={XMAX - breachR(r)} height={y1 - y0} /></g>; })}
          </g>
        )}
        {blocks.map((b) => <BlockArt key={b.seed} b={b} lod={lod} light={light * 0.35 * (b.breach ? 0 : 1)} />)}
        {fl > 0.01 && <rect x={XMIN} y={-WH - 42} width={XMAX - XMIN} height={WH + 42} fill="#cfdcff" opacity={fl * 0.12} />}
        <Smudges t={t} />
        <Cracks t={t} z={z} />
        <Crumble t={t} />
        <Ground t={t} fl={fl} light={light} />
        {/* the mockers on the top */}
        {mocks.map((m, i) => (m.op > 0.01 ? <Fig key={i} x={m.x} y={m.y} pose={m.pose} s={m.s} flip={m.flip} rot={m.rot} op={m.op} color={GREY} grey={1} glow={0} look={m.look} sway={Math.sin(t * 0.4 + i) * 12} /> : null))}
        <Chunks t={t} light={light} />
        <Dust t={t} light={light} />
        <ellipse cx={you.x} cy={2} rx={90} ry={12} fill="#000" opacity={0.45} />
        <Fig {...you} color={sting > 0.02 ? mix(YOU_C, "#ff5040", Math.min(0.6, sting * 0.6)) : YOU_C} glow={0.85 + 0.13 * lv + 0.12 * sw + 0.6 * glow + 0.4 * light} flame={0.07 * lv + 0.08 * sw + glow * (0.55 + 0.35 * light) + (t >= T3.wind[0] && t < DROP2 ? 0.3 * sm(T3.wind[0], T3.wind[1], t) : 0)} flameC={GOLD} t={t} />
        <JoltSweat t={t} />
        <ChargeCore t={t} at={chestWf(you)} />
        <Release t={t} at={chestWf(you)} />
        <Knuckles t={t} st={you} />
        <StrikeFx t={t} />
        <Impacts t={t} />
      </g>
      <Rain3 t={t} />
      {fl > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill="#cfdcff" opacity={fl * 0.14} />}
      {FLASHES3.filter((f) => f.a > 0.55).map((f, i) => { const d = t - f.f; if (d < 0 || d > 4) return null; const x0 = 200 + 640 * hash(i * 9.3); let p = `M${x0} 0`; let x = x0; for (let s = 1; s <= 7; s++) { x += (hash(i * 13 + s) - 0.5) * 130; p += ` L${x.toFixed(0)} ${s * 70}`; } return <path key={i} d={p} stroke="#eef3ff" strokeWidth={5} fill="none" opacity={d < 1 ? 1 : d < 2 ? 0.3 : 0.8 * (1 - (d - 2) / 2)} />; })}
      {/* day / night washes of the time-lapse */}
      {w.lapse > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill="#08112a" opacity={0.42 * w.night} />}
      {w.lapse > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill="#d6dbe6" opacity={0.07 * w.lapse * (1 - w.night)} />}
      {/* the silence: heartbeat vignette */}
      {t >= T3.freeze[1] && t < DROP2 && <rect x={0} y={0} width={1080} height={1920} fill="url(#yc5-hb)" opacity={0.3 + 0.5 * heart3(t)} />}
      {t >= DROP2 && t < DROP2 + 22 && <rect x={0} y={0} width={1080} height={1920} fill="#fff6dc" opacity={0.75 * Math.exp(-(t - DROP2) / 3.5)} />}
      {light > 0.01 && (() => { const s = toS3w(t, [SUNX, sunY(t)], cam); return <ellipse cx={s[0]} cy={s[1]} rx={1100} ry={1300} fill="url(#yc5-sunwash)" opacity={light * 0.55} />; })()}
      {hud && <DayCounter t={t} />}
    </g>
  );
};
/** DAY 1 -> 365 on the ground, bottom left (inside the safe area) */
const DayCounter: React.FC<{ t: number }> = ({ t }) => {
  const a = sm(796, 804, t) * (1 - sm(1040, 1050, t));
  if (a < 0.01) return null;
  const n = day3(t), pop = n >= 365 ? 1 + 0.12 * Math.exp(-(t - 988) / 5) * (t >= 988 ? 1 : 0) : 1;
  return (
    <g opacity={a} transform={`translate(190 1440) scale(${pop.toFixed(3)})`} fontFamily={SANS} fontWeight={900} textAnchor="middle" stroke="#000" strokeWidth={8} paintOrder="stroke">
      <text x={0} y={-92} fontSize={46} letterSpacing={8} fill="#d9d9de">DAY</text>
      <text x={0} y={18} fontSize={118} fill="#ffffff" fontFamily={SERIF}>{n}</text>
    </g>
  );
};

// ---------------------------------------------------------------- screen-space words (drawn by the compositor)
/** the insult's word after it hits him: zig-zag crack cuts across it (local units of fs = 1), the strips between them */
const cutsOf = (i: number, w: number) => {
  const n = Math.max(2, Math.round(w / 1.15)), xs: number[] = [];
  for (let j = 1; j < n; j++) xs.push(-w / 2 + (w * (j + (hash(i * 7 + j) - 0.5) * 0.5)) / n);
  // each cut: top -> bottom, jagged
  return xs.map((x, j) => [-1, -0.45, 0.05, 0.45, 1].map((y, q) => [x + (q === 0 || q === 4 ? 0 : (hash(i * 13 + j * 5 + q) - 0.5) * 0.4), y] as V));
};
/** the insult as it flies / burns: one line, or two balanced lines when it is long; F = its font size (phone-readable) */
const wordOf = (s: string) => {
  let lines = [s];
  if (capsW(s, 1) > 9) {
    const sp = [...s].map((c, k) => (c === " " ? k : -1)).filter((k) => k > 0);
    const bal = (q: number) => Math.abs(capsW(s.slice(0, q), 1) - capsW(s.slice(q + 1), 1));
    const k = sp.reduce((b, q) => (bal(q) < bal(b) ? q : b), sp[0]);
    lines = [s.slice(0, k), s.slice(k + 1)];
  }
  const W = Math.max(...lines.map((q) => capsW(q, 1)));
  return { lines, W, F: Math.min(100, 980 / W) };
};
/** the text block of a word (centred on 0, 0) */
const WordText: React.FC<{ lines: string[]; fs: number } & React.SVGProps<SVGTextElement>> = ({ lines, fs, ...rest }) => (
  <>{lines.map((q, k) => <text key={k} x={0} y={fs * ((k - (lines.length - 1) / 2) * 1.05 + 0.36)} fontSize={fs} {...rest}>{q}</text>)}</>
);
/** the insults: the words lift out of the bubble and fly down a curved, eased path (in the world: the camera follows them
 *  down) into his chest; on contact (hit) he jolts, the red word cracks into strips that burn white-gold and break up into
 *  sparks; the sparks swirl into his chest */
export const WordFlights: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {T3.lines.map((l, i) => {
      if (t < l.fly || t > l.hit + SPK1 + 2) return null;
      const s = plain(l.s), { lines, W, F } = wordOf(s);
      if (t <= l.hit) {
        const from = bubbleBox(l.s, mockHead3(l.who, l.fly), 480, 66);
        const pathAt = (q: number) => toS3w(t, wordW3(i, t, q));
        const u = clamp((t - l.fly) / (l.hit - l.fly)), p = pathAt(u);
        const fs = lerp(from.fs, F, ease.out(clamp(u * 1.6)));
        const rot = Math.sin(u * Math.PI) * (i % 2 ? 8 : -8);
        return (
          <g key={i} transform={`translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${rot.toFixed(1)})`} fontFamily={SANS} fontWeight={900} textAnchor="middle">
            {[0.12, 0.08, 0.04].map((d, q) => { const pp = pathAt(u - d * 0.45); return <g key={q} transform={`translate(${(pp[0] - p[0]).toFixed(1)} ${(pp[1] - p[1]).toFixed(1)})`}><WordText lines={lines} fs={fs} fill={RED} opacity={(0.18 * (3 - q)) / 3} /></g>; })}
            <WordText lines={lines} fs={fs} fill={RED} filter="url(#yc-b6)" opacity={0.9} />
            <WordText lines={lines} fs={fs} fill="#ff5a48" stroke="#2a0402" strokeWidth={Math.max(2, fs * 0.08)} paintOrder="stroke" />
          </g>
        );
      }
      // after contact: the word stays where it struck (pinned to the world)
      const u = t - l.hit, cz = cam3(t).z / cam3(l.hit).z;
      const hitP = toS3w(t, chestW(l.hit)), fs = F * cz, yr = 0.75 + (lines.length - 1) * 0.53;
      const cuts = cutsOf(i, W);
      const crack = clamp(u / 2.5), split = ease.out(clamp((u - 2) / 7)), burn = clamp((u - 1) / 5), gone = sm(4, 10, u);
      const squash = u < 3 ? 1 + 0.18 * Math.exp(-u / 1.2) : 1;
      const fill = burn < 0.5 ? mix("#ff5a48", "#ffb04a", burn * 2) : mix("#ffb04a", "#fff3cf", burn * 2 - 1);
      const edges: number[] = [-W / 2 - 0.6, ...cuts.map((c) => c[2][0]), W / 2 + 0.6];
      const strips = edges.slice(0, -1).map((_, j) => {
        const L = j === 0 ? ([[-W / 2 - 0.6, -1], [-W / 2 - 0.6, 1]] as V[]) : cuts[j - 1], R = j === cuts.length ? ([[W / 2 + 0.6, -1], [W / 2 + 0.6, 1]] as V[]) : cuts[j];
        return { pts: [...L, ...[...R].reverse()], cx: (edges[j] + edges[j + 1]) / 2 };
      });
      const sparks: string[] = [];
      const to = chestS3w(t), nS = 16 + 6 * i;
      for (let k = 0; k < nS; k++) {
        const sd = i * 131 + k * 17, t0 = 2.5 + 3 * hash(sd), dur = SPK1 - 1 - t0 - 2 * hash(sd + 1);
        const v = (t - l.hit - t0) / dur;
        if (v < 0 || v > 1) continue;
        // born on the burning word, kicked outward, then pulled into his chest (accelerating)
        const ox = (hash(sd + 2) - 0.5) * W * fs, oy = (hash(sd + 3) - 0.5) * 0.7 * fs * lines.length, p0: V = [hitP[0] + ox, hitP[1] + oy];
        const kick: V = [Math.sign(ox || 1) * (40 + 60 * hash(sd + 4)), -25 - 70 * hash(sd + 5)];
        const at = (q: number): V => { const e = ease.in(clamp(q)), o = Math.sin(Math.PI * clamp(q)); return [lerp(p0[0] + kick[0] * o, to[0], e), lerp(p0[1] + kick[1] * o, to[1], e)]; };
        const a = at(v), b = at(v - 0.22);
        sparks.push(`M${b[0].toFixed(1)} ${b[1].toFixed(1)}L${a[0].toFixed(1)} ${a[1].toFixed(1)}`);
      }
      return (
        <g key={i}>
          {u < 4 && <circle cx={hitP[0]} cy={hitP[1]} r={30 + 34 * u} fill="none" stroke="#ffffff" strokeWidth={8 * (1 - u / 4)} opacity={0.8 * (1 - u / 4)} />}
          {gone < 0.99 && (
            <g transform={`translate(${hitP[0].toFixed(1)} ${hitP[1].toFixed(1)}) scale(${squash.toFixed(3)} ${(1 / squash).toFixed(3)})`} opacity={1 - gone} fontFamily={SANS} fontWeight={900} textAnchor="middle">
              <defs>{strips.map((st, j) => <clipPath key={j} id={`yc5-ws${i}_${j}`} clipPathUnits="userSpaceOnUse"><path d={"M" + st.pts.map((p) => `${(p[0] * fs).toFixed(1)} ${(p[1] * fs * yr).toFixed(1)}`).join("L") + "Z"} /></clipPath>)}</defs>
              {strips.map((st, j) => {
                const dir = st.cx / (W / 2 + 0.01), dx = dir * 0.9 * split * fs, dy = (-0.25 - 0.5 * hash(i * 3 + j)) * split * fs, rot = (hash(i * 5 + j) - 0.5) * 40 * split, sc = 1 - 0.35 * split, cx = st.cx * fs;
                return (
                  <g key={j} transform={`translate(${(cx + dx).toFixed(1)} ${dy.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(3)}) translate(${(-cx).toFixed(1)} 0)`}>
                    <g clipPath={`url(#yc5-ws${i}_${j})`}>
                      <WordText lines={lines} fs={fs} fill={burn > 0.3 ? "#ffcf5a" : RED} filter="url(#yc-b6)" opacity={0.9} />
                      <WordText lines={lines} fs={fs} fill={fill} stroke={mix("#2a0402", "#ff8a2a", burn)} strokeWidth={Math.max(2, fs * 0.08)} paintOrder="stroke" />
                    </g>
                  </g>
                );
              })}
              {/* the cracks racing across the word on contact */}
              {crack > 0 && split < 0.6 && <g opacity={1 - split / 0.6}>{cuts.map((c, j) => <path key={j} d={"M" + c.map((p) => `${(p[0] * fs).toFixed(1)} ${(p[1] * fs * yr * 0.8 * crack).toFixed(1)}`).join("L")} stroke="#fff6dc" strokeWidth={5} fill="none" strokeLinejoin="round" />)}</g>}
            </g>
          )}
          {sparks.length > 0 && <path d={sparks.join("")} stroke={GOLD} strokeWidth={18} strokeLinecap="round" opacity={0.7} filter="url(#yc-b4)" fill="none" />}
          {sparks.length > 0 && <path d={sparks.join("")} stroke="#fff8e6" strokeWidth={7} strokeLinecap="round" fill="none" />}
        </g>
      );
    })}
  </g>
);
/** the last doubt: ONE red bubble "YOU CAN'T DO IT." rises out of his head (726-752), while the charge glows in his chest */
export const RedRise: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = T3.red;
  if (t < a || t > b) return null;
  const hd = youHead3w(t), u = ease.out(clamp((t - a) / 12));
  const c: V = [lerp(hd[0], clamp(hd[0], 400, 680), u), lerp(hd[1], hd[1] - 250, u)];
  return <FlyBubble s="{r:YOU CAN'T DO IT.}" c={c} fs={72} k={lerp(0.15, 1, ease.back(clamp((t - a) / 12)))} op={1 - sm(b - 5, b, t)} tail={hd} red ring={clamp((t - a - 10) / 14)} />;
};
