// THEY CUT HIS ROPES. Props (props agent): stakes, the three tether ropes (labels, fraying, snap, hanging ends), red knives,
// and the hidden hot-air balloon (envelope + burner + cables + basket). Every component is a pure function of t, world px.
// Draw order (world layer, inside the camera):
//   Sky (stars) -> ... -> <BalloonBack/> -> cliff -> <Stakes/> -> <Them/> -> <Ropes/> -> <Knives/> (on top: reads best, the
//   fibres still poke out either side of the blade) -> YOU -> <BasketFront/>
// (THEM and the balloon never overlap in x, so BalloonBack can sit behind everything.)
import React from "react";
import { V, clamp, lerp, rng } from "../../kit/core";
import { Particles } from "../../kit/fx";
import { youValve } from "./you";
import { IDS, KNIFE, knifeAt as themKnifeAt } from "./them";
import {
  ATTACH, BASKET, CUT, DROP, ENVELOPE, EDGE_X, FILM, FLAME, GOLD, GROUND_Y, RED, RopeId, SANS, STAKES, STAKE_TOP,
  basketY, burner, envelopeGlow,
} from "./tl";

export const ROPE_IDS: RopeId[] = ["job", "love", "friends"];
/** the rope is cut this far (px along the rope) from its knot: aim the knife here */
export const CUT_OFF = 40; // = them.tsx CUT_D: px along the rope from the stake top
/** burner height above the rim (above YOU's head; the pilot flame is the clue) */
export const BURNER_UP = 182; // just above YOU's head (head ~ rim-100..-140); the valve handle hangs from it (you.youValve)
export const ROPE_W = 9;
const ROPE = "#ddd6c6", ROPE_DK = "#8d8576", INK = "#0a0a0c";
const NF = 12; // fibres across the rope
/** the unlit balloon: a hair darker than the night sky, so it only hides the stars */
// The unlit envelope/basket use mix-blend-mode DARKEN with this colour (= the brightest sky near the balloon) + a 5 % black veil:
// wherever the sky is darker it shows through unchanged (no edge), brighter stars are pulled down to it (hidden).
// Needs the sky painted earlier in the SAME non-isolated group (no opacity/filter wrapper around BalloonBack alone).
export const ENV_DARK = "#121a2c"; // = the brightest sky near the balloon: darker sky passes through, stars are clamped to it
const DARK = ENV_DARK;
/** fibre pops on the FRIENDS rope during the silence (sound cues), then the snap at CUT.friends */
export const FIBRE_POPS = [494, 502, 509, 516, 522, 528];

// ---------------------------------------------------------------- small helpers
const ss = (a: number, b: number, t: number) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const hex = (c: string): [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mixC = (a: string, b: string, k: number) => {
  const A = hex(a), B = hex(b), u = clamp(k);
  return "#" + [0, 1, 2].map((i) => Math.round(lerp(A[i], B[i], u)).toString(16).padStart(2, "0")).join("");
};
const f1 = (n: number) => n.toFixed(1);
const pl = (pts: V[]) => pts.map((p, i) => `${i ? "L" : "M"}${f1(p[0])} ${f1(p[1])}`).join(" ");
/** smooth path through points (Catmull-Rom -> cubic) */
const smooth = (pts: V[]) => {
  if (pts.length < 3) return pl(pts);
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d;
};

// ---------------------------------------------------------------- geometry helpers (exported)
/** = them.ropeGeom: the straight line stake top -> attach (their hands ride it) */
export const knotPoint = (id: RopeId): V => [STAKES[id].x, STAKE_TOP];
export const attachPoint = (id: RopeId, t: number): V => [BASKET.x - BASKET.w / 2 + ATTACH[id][0], basketY(t) + ATTACH[id][1]];
export const burnerPos = (t: number): V => [BASKET.x, basketY(t) - BURNER_UP];
/** the moment the envelope mouth sits (centre) */
export const mouthPos = (t: number): V => [BASKET.x, basketY(t) - ENVELOPE.mouthAbove];

/** twang of a still-taut rope when the basket jerks after another rope's snap: perpendicular px at mid-rope */
const twang = (id: RopeId, t: number) => {
  let a = 0;
  for (const k of ROPE_IDS) {
    const c = CUT[k];
    if (k === id || c >= CUT[id] || t < c) continue;
    const u = t - c;
    a += 11 * Math.exp(-u / 9) * Math.sin(u * 2.3);
  }
  // the tug while the friends saw (basket bobbing) makes the last rope hum a little
  if (id === "friends" && t > 345 && t < CUT.friends) a += 1.2 * Math.sin(t * 1.9);
  return a;
};
/** point on a taut rope at s (0 = knot, 1 = attach) */
const tautAt = (id: RopeId, t: number, s: number): V => {
  const a = knotPoint(id), b = attachPoint(id, t);
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
  const bow = 4 * s * (1 - s), tw = twang(id, t) * Math.sin(Math.PI * s);
  return [a[0] + dx * s + nx * tw, a[1] + dy * s + 0 * bow + ny * tw]; // straight (no sag): THEM/YOU hands stay on it
};
/** y of a taut rope at world x (for YOU's hands / THEM's knives); null once it is cut */
export const ropeYAt = (id: RopeId, t: number, x: number): number | null => {
  if (t >= CUT[id]) return null;
  const a = knotPoint(id), b = attachPoint(id, t);
  return tautAt(id, t, clamp((x - a[0]) / (b[0] - a[0])))[1];
};
const ropeLen = (id: RopeId, t: number) => { const a = knotPoint(id), b = attachPoint(id, t); return Math.hypot(b[0] - a[0], b[1] - a[1]); };
/** where the knife works / the rope parts (on the taut rope) */
export const cutPoint = (id: RopeId, t: number): V => tautAt(id, t, CUT_OFF / ropeLen(id, t));

// ---------------------------------------------------------------- fibres
/** frame fibre i of rope id breaks (0 = top fibre, knife side). The last ones pop one by one in the silence. */
const fibreBreak = (id: RopeId, i: number): number => {
  const r = rng(91 + i * 7 + id.length * 131)();
  if (id === "job") return lerp(-40, 132, (i + 0.3 + 0.4 * r) / NF);
  if (id === "love") return lerp(244, 297, (i + 0.3 + 0.4 * r) / NF);
  const pre = NF - FIBRE_POPS.length;
  return i < pre ? lerp(352, 486, (i + 0.3 + 0.4 * r) / pre) : FIBRE_POPS[i - pre];
};
/** fraction of fibres cut (0..1), FRIENDS by default; 1 at and after the snap */
export const fibreProgress = (t: number, id: RopeId = "friends") => {
  if (t >= CUT[id]) return 1;
  let n = 0;
  for (let i = 0; i < NF; i++) if (t >= fibreBreak(id, i)) n++;
  return n / NF;
};

// ---------------------------------------------------------------- the cut pieces: a deterministic verlet sim, cached per rope
const SEG = 22, SUB = 3, IT = 22;
type Track = { from: number; frames: Float32Array[] };
const SIM: Partial<Record<RopeId, Track>> = {};
const STUB: Partial<Record<RopeId, Track>> = {};
const simFree = (id: RopeId): Track => {
  const c = CUT[id];
  const A = attachPoint(id, c), C0 = cutPoint(id, c - 0.001);
  const len = Math.hypot(C0[0] - A[0], C0[1] - A[1]);
  const rest = (len * 0.965) / SEG; // pre-stretched: the release makes it whip back
  const n = SEG + 1, x = new Float32Array(n * 2), px = new Float32Array(n * 2);
  const ux = (A[0] - C0[0]) / len, uy = (A[1] - C0[1]) / len;
  for (let i = 0; i < n; i++) { // 0 = attach (pinned), SEG = free end at the cut
    const s = i / SEG;
    x[i * 2] = lerp(A[0], C0[0], s); x[i * 2 + 1] = lerp(A[1], C0[1], s) + 6 * 4 * s * (1 - s);
    const v = 8 * s; // recoil toward the basket, free end fastest, a little up
    px[i * 2] = x[i * 2] - ux * v; px[i * 2 + 1] = x[i * 2 + 1] - uy * v + 5 * s;
  }
  const frames: Float32Array[] = [];
  const end = FILM + 4;
  for (let f = c; f <= end; f++) {
    frames.push(x.slice());
    for (let k = 0; k < SUB; k++) {
      const tt = f + (k + 1) / SUB, dt = 1 / SUB;
      const rise = tt > DROP ? clamp((tt - DROP) / 40) : 0;
      for (let i = 1; i < n; i++) {
        const s = i / SEG;
        const wind = (0.25 + 1.4 * rise) * Math.sin(tt * 0.33 + i * 0.55 + id.length) * s;
        const vx = (x[i * 2] - px[i * 2]) * 0.985, vy = (x[i * 2 + 1] - px[i * 2 + 1]) * 0.985;
        px[i * 2] = x[i * 2]; px[i * 2 + 1] = x[i * 2 + 1];
        x[i * 2] += vx + wind * dt * dt; x[i * 2 + 1] += vy + 1.5 * dt * dt;
      }
      const P = attachPoint(id, tt);
      x[0] = P[0]; x[1] = P[1];
      for (let it = 0; it < IT; it++) {
        for (let i = 0; i < SEG; i++) {
          const ax = x[i * 2], ay = x[i * 2 + 1], bx = x[i * 2 + 2], by = x[i * 2 + 3];
          const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-6, e = (d - rest) / d;
          if (i === 0) { x[2] -= dx * e; x[3] -= dy * e; }
          else { x[i * 2] += dx * e * 0.5; x[i * 2 + 1] += dy * e * 0.5; x[i * 2 + 2] -= dx * e * 0.5; x[i * 2 + 3] -= dy * e * 0.5; }
        }
      }
      // a little bending stiffness: no zig-zag buckling when the released rope recoils
      for (let i = 1; i < SEG; i++) {
        x[i * 2] += 0.22 * ((x[i * 2 - 2] + x[i * 2 + 2]) / 2 - x[i * 2]);
        x[i * 2 + 1] += 0.22 * ((x[i * 2 - 1] + x[i * 2 + 3]) / 2 - x[i * 2 + 1]);
      }
    }
  }
  return { from: c, frames };
};
const simStub = (id: RopeId): Track => {
  const c = CUT[id], K = knotPoint(id), C0 = cutPoint(id, c - 0.001), N = 5;
  const rest = Math.hypot(C0[0] - K[0], C0[1] - K[1]) / N;
  const x = new Float32Array((N + 1) * 2), px = new Float32Array((N + 1) * 2);
  for (let i = 0; i <= N; i++) { x[i * 2] = lerp(K[0], C0[0], i / N); x[i * 2 + 1] = lerp(K[1], C0[1], i / N); }
  px.set(x); px[N * 2] -= 3; px[N * 2 + 1] += 4; // the stub drops away from the knife
  const frames: Float32Array[] = [];
  for (let f = c; f <= FILM + 4; f++) {
    frames.push(x.slice());
    for (let i = 1; i <= N; i++) {
      const vx = (x[i * 2] - px[i * 2]) * 0.9, vy = (x[i * 2 + 1] - px[i * 2 + 1]) * 0.9;
      px[i * 2] = x[i * 2]; px[i * 2 + 1] = x[i * 2 + 1];
      x[i * 2] += vx; x[i * 2 + 1] += vy + 1.6;
      if (x[i * 2] < EDGE_X && x[i * 2 + 1] > GROUND_Y - 3) { x[i * 2 + 1] = GROUND_Y - 3; px[i * 2] = x[i * 2] - vx * 0.4; }
    }
    for (let it = 0; it < 10; it++) for (let i = 0; i < N; i++) {
      const dx = x[i * 2 + 2] - x[i * 2], dy = x[i * 2 + 3] - x[i * 2 + 1], d = Math.hypot(dx, dy) || 1e-6, e = (d - rest) / d;
      if (i === 0) { x[2] -= dx * e; x[3] -= dy * e; } else { x[i * 2] += dx * e * 0.5; x[i * 2 + 1] += dy * e * 0.5; x[i * 2 + 2] -= dx * e * 0.5; x[i * 2 + 3] -= dy * e * 0.5; }
    }
  }
  return { from: c, frames };
};
const sample = (tr: Track, t: number): V[] => {
  const u = clamp(t - tr.from, 0, tr.frames.length - 1.001), i = Math.floor(u), k = u - i;
  const A = tr.frames[i], B = tr.frames[Math.min(i + 1, tr.frames.length - 1)], out: V[] = [];
  for (let j = 0; j < A.length; j += 2) out.push([lerp(A[j], B[j], k), lerp(A[j + 1], B[j + 1], k)]);
  return out;
};

export type RopeState =
  | { phase: "taut"; id: RopeId; knot: V; attach: V; cut: V; fibres: number; sawing: boolean; points: V[] }
  | { phase: "cut"; id: RopeId; since: number; knot: V; attach: V; free: V[]; stub: V[]; freeEnd: V };
/** full state of a rope at t: taut (points knot -> attach) or cut (free = attach -> free end, stub = knot -> stub end) */
export const ropeState = (id: RopeId, t: number): RopeState => {
  const knot = knotPoint(id), attach = attachPoint(id, t);
  if (t < CUT[id]) {
    const pts: V[] = [];
    for (let i = 0; i <= 16; i++) pts.push(tautAt(id, t, i / 16));
    const fib = fibreProgress(t, id);
    return { phase: "taut", id, knot, attach, cut: cutPoint(id, t), fibres: fib, sawing: knifeWindow(id, t), points: pts };
  }
  const free = sample((SIM[id] ??= simFree(id)), t), stub = sample((STUB[id] ??= simStub(id)), t);
  return { phase: "cut", id, since: t - CUT[id], knot, attach, free, stub, freeEnd: free[free.length - 1] };
};

// ---------------------------------------------------------------- knives
export type KnifePose = { x: number; y: number; rot?: number } | null;
export type KnifeFn = (id: RopeId, t: number) => KnifePose;
const SAW: Record<RopeId, [number, number]> = { job: [-60, CUT.job], love: [240, CUT.love], friends: [345, CUT.friends] };
const knifeWindow = (id: RopeId, t: number) => t >= SAW[id][0] && t < SAW[id][1];
/** legacy fallback knife (not used; <Knives/> uses them.knifeAt): (x, y) = the middle of the blade's edge on the rope, rot = blade angle (deg) */
export const knifeAtFallback: KnifeFn = (id, t) => {
  if (t < SAW[id][0] || t > CUT[id] + 40) return null;
  const c = cutPoint(id, Math.min(t, CUT[id] - 0.01));
  if (t >= CUT[id]) { const u = ss(CUT[id], CUT[id] + 6, t); return { x: c[0] + 10, y: c[1] + 6 * u, rot: -6 + 18 * u }; } // blade drops through
  const fast = id === "friends" && t > 489 ? 0.55 : 0.85; // the silence: slower, deliberate strokes
  const saw = Math.sin(t * fast * 1.0 + id.length);
  const depth = ROPE_W * fibreProgress(t, id); // the edge sinks into the cut; draw <Knives/> BEFORE <Ropes/> so the red shows in the notch
  return { x: c[0] + 2 + 13 * saw, y: c[1] - ROPE_W / 2 + 2 + depth, rot: 9 + 3 * saw };
};
/** a red knife; local origin = middle of the blade edge, blade points +x, handle to -x */
export const Knife: React.FC<{ x: number; y: number; rot?: number; s?: number }> = ({ x, y, rot = 0, s = 1 }) => (
  <g transform={`translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(${s})`}>
    <path d="M-22 0 L30 0 Q 38 -3 40 -9 L-22 -12 Z" fill={RED} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
    <path d="M-20 -1.6 L31 -1.6" stroke="#ffd0cc" strokeWidth={1.4} opacity={0.8} />
    <rect x={-50} y={-13.5} width={28} height={14} rx={5} fill="#8a1a14" stroke={INK} strokeWidth={2} />
    <rect x={-25} y={-15} width={4} height={17} rx={1.5} fill="#2a2a2e" />
    <circle cx={-42} cy={-6.5} r={1.8} fill="#e8b0aa" /><circle cx={-32} cy={-6.5} r={1.8} fill="#e8b0aa" />
  </g>
);
/** a red knife in them.knifeAt terms: grip at pos, blade pos -> pos + KNIFE.blade*dir (tip), handle pos - KNIFE.handle*dir -> pos */
export const GripKnife: React.FC<{ pos: V; angle: number }> = ({ pos, angle }) => {
  const B = KNIFE.blade, Hd = KNIFE.handle;
  return (
    <g transform={`translate(${f1(pos[0])} ${f1(pos[1])}) rotate(${f1(angle)})`}>
      {/* edge on the +y side (down when the blade points right = into the rope) */}
      <path d={`M0 -5 L${B - 8} -5 Q${B} -3 ${B} 4 L0 5 Z`} fill={RED} stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
      <path d={`M2 -2.6 L${B - 9} -2.6`} stroke="#ffd0cc" strokeWidth={1.2} opacity={0.8} />
      <rect x={-2} y={-7.5} width={4} height={15} rx={1.5} fill="#2a2a2e" />
      <rect x={-Hd - 2} y={-5.5} width={Hd} height={11} rx={4.5} fill="#8a1a14" stroke={INK} strokeWidth={1.8} />
      <circle cx={-Hd + 5} cy={0} r={1.5} fill="#e8b0aa" /><circle cx={-6} cy={0} r={1.5} fill="#e8b0aa" />
    </g>
  );
};
/** all cutters' knives from them.knifeAt (boss always, ex from 223, friendA from 338, friendB never). Draw AFTER <Ropes/>. */
export const Knives: React.FC<{ t: number }> = ({ t }) => (
  <g>{IDS.map((id) => { const k = themKnifeAt(id, t); return k.visible ? <GripKnife key={id} pos={k.pos} angle={k.angle} /> : null; })}</g>
);

// ---------------------------------------------------------------- stakes
export const Stakes: React.FC<{ t: number }> = ({ t }) => (
  <g>{ROPE_IDS.map((id) => {
    const x = STAKES[id].x, top = STAKE_TOP - 12, g = GROUND_Y, lean = -4; // leans back against the pull
    const tug = t < CUT[id] ? 0.6 * Math.sin(t * 2.1 + x) * (twang(id, t) !== 0 ? 1 : 0) : 0;
    return (
      <g key={id} transform={`rotate(${f1(tug)} ${x} ${g})`}>
        <ellipse cx={x} cy={g + 3} rx={22} ry={5} fill="#000" opacity={0.45} />
        <path d={`M${x - 8} ${g + 2} L${x - 7 + lean} ${top + 4} Q${x + lean} ${top - 4} ${x + 7 + lean} ${top + 4} L${x + 8} ${g + 2} Z`} fill="#5b5047" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
        <path d={`M${x - 3 + lean} ${top + 6} L${x - 4} ${g}`} stroke="#8c7d6e" strokeWidth={2.5} opacity={0.8} />
        <path d={`M${x + 3 + lean * 0.5} ${top + 14} l1 10 M${x - 1} ${g - 14} l1 8`} stroke="#2a241f" strokeWidth={1.5} />
        {/* the mallet-flattened head */}
        <path d={`M${x - 8 + lean} ${top + 3} Q${x + lean} ${top - 2} ${x + 8 + lean} ${top + 3}`} fill="none" stroke="#a89888" strokeWidth={2} />
        {/* dirt kicked up at the base */}
        <path d={`M${x - 20} ${g + 1} q6 -6 12 -2 M${x + 9} ${g - 1} q6 -5 13 1`} stroke="#55565c" strokeWidth={3} fill="none" strokeLinecap="round" />
        {/* turns of rope around the stake + the knot (+ a short loose tail) */}
        {[-5, 0, 5].map((o, i) => <path key={i} d={`M${x - 9 + lean * 0.4} ${STAKE_TOP + o - 2} q9 5 18 0`} fill="none" stroke={INK} strokeWidth={6} />)}
        {[-5, 0, 5].map((o, i) => <path key={"r" + i} d={`M${x - 8 + lean * 0.4} ${STAKE_TOP + o - 2} q8 4.5 16 0`} fill="none" stroke={ROPE} strokeWidth={3.6} />)}
        <circle cx={x + 6} cy={STAKE_TOP} r={6} fill={ROPE} stroke={INK} strokeWidth={2} />
        <path d={`M${x + 4} ${STAKE_TOP + 4} q-6 14 -16 ${g - STAKE_TOP - 8}`} fill="none" stroke={INK} strokeWidth={5.5} strokeLinecap="round" />
        <path d={`M${x + 4} ${STAKE_TOP + 4} q-6 14 -16 ${g - STAKE_TOP - 8}`} fill="none" stroke={ROPE} strokeWidth={3} strokeLinecap="round" />
      </g>
    );
  })}</g>
);

// ---------------------------------------------------------------- ropes
const RopeBody: React.FC<{ d: string; w?: number; lit?: number }> = ({ d, w = ROPE_W, lit = 0 }) => {
  const body = lit > 0 ? mixC(ROPE, "#ffd9a8", lit * 0.6) : ROPE;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={INK} strokeWidth={w + 3.5} />
      <path d={d} stroke={body} strokeWidth={w} />
      <path d={d} stroke={ROPE_DK} strokeWidth={w * 0.9} strokeDasharray="2.2 4.2" strokeLinecap="butt" opacity={0.85} />
      <path d={d} stroke="#ffffff" strokeWidth={w * 0.22} opacity={0.35} transform={`translate(0 ${-w * 0.25})`} />
    </g>
  );
};
const tagW = (s: string) => s.length * 19.5 + 24;
/** the label tag: upright, sitting on the rope at p (bottom-centre on the rope) or centred on it (hanging) */
const Tag: React.FC<{ p: V; text: string; hang?: boolean; a?: number; warm?: number }> = ({ p, text, hang, a = 1, warm = 0 }) => {
  const w = tagW(text), h = 42, y0 = hang ? p[1] - h / 2 : p[1] - h - 5;
  return (
    <g opacity={a}>
      {!hang && <path d={`M${f1(p[0])} ${f1(p[1] - 6)} L${f1(p[0])} ${f1(p[1])}`} stroke="#bdb6a8" strokeWidth={2.5} />}
      <rect x={p[0] - w / 2} y={y0} width={w} height={h} rx={6} fill={mixC("#15171c", "#2a1a0e", warm)} stroke={INK} strokeWidth={3} />
      <rect x={p[0] - w / 2 + 2.5} y={y0 + 2.5} width={w - 5} height={h - 5} rx={4} fill="none" stroke={mixC("#e9e5dc", "#ffd9a0", warm)} strokeWidth={1.6} opacity={0.8} />
      <text x={p[0]} y={y0 + h / 2 + 10.5} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={30} letterSpacing={1.5} fill="#ffffff">{text}</text>
    </g>
  );
};
/** the frayed gap at the cut point in the rope's local frame (x along the rope, y across) */
const Fray: React.FC<{ id: RopeId; t: number; p: V; ang: number }> = ({ id, t, p, ang }) => {
  const broken: boolean[] = [], when: number[] = [];
  let nb = 0;
  for (let i = 0; i < NF; i++) { when[i] = fibreBreak(id, i); broken[i] = t >= when[i]; if (broken[i]) nb++; }
  if (nb === 0) return null;
  const g = 1.2 + 4.8 * (nb / NF); // half-gap
  const out: React.ReactNode[] = [];
  for (let i = 0; i < NF; i++) {
    const o = -ROPE_W / 2 + (ROPE_W * (i + 0.5)) / NF, r = rng(500 + i * 13 + id.length)();
    if (!broken[i]) { out.push(<path key={i} d={`M${-g - 0.5} ${f1(o)} L${g + 0.5} ${f1(o)}`} stroke={i % 2 ? ROPE : "#bfb7a6"} strokeWidth={ROPE_W / NF + 0.7} />); continue; }
    const dt = t - when[i], pop = 1 - Math.exp(-dt / 2.2) * Math.cos(dt * 1.3); // springs open with a little overshoot
    const L = (5 + 8 * r) * pop, up = o < 0 ? -1 : 1, curl = (3 + 6 * r) * pop * up;
    out.push(<path key={"l" + i} d={`M${f1(-g)} ${f1(o)} q${f1(-L * 0.4)} ${f1(curl * 0.3)} ${f1(-L * 0.2 + 1)} ${f1(curl)}`} stroke="#ece6d8" strokeWidth={1.25} fill="none" strokeLinecap="round" />);
    out.push(<path key={"r" + i} d={`M${f1(g)} ${f1(o)} q${f1(L * 0.4)} ${f1(curl * 0.3)} ${f1(L * 0.2 - 1)} ${f1(curl)}`} stroke="#ece6d8" strokeWidth={1.25} fill="none" strokeLinecap="round" />);
  }
  // tiny fibre dust from the newest pop
  let last = -1e9;
  for (let i = 0; i < NF; i++) if (broken[i]) last = Math.max(last, when[i]);
  const ld = t - last;
  return (
    <g transform={`translate(${f1(p[0])} ${f1(p[1])}) rotate(${f1(ang)})`}>
      {/* the two cut faces (darker, raw) */}
      <rect x={-g - 1.6} y={-ROPE_W / 2} width={1.6} height={ROPE_W} fill="#7d7566" />
      <rect x={g} y={-ROPE_W / 2} width={1.6} height={ROPE_W} fill="#7d7566" />
      {out}
      {ld < 8 && [0, 1, 2, 3].map((k) => {
        const r = rng(Math.floor(last) * 7 + k)(), a = -90 + (r - 0.5) * 140;
        const d = 2 + ld * (1.2 + r), x = Math.cos((a * Math.PI) / 180) * d, y = Math.sin((a * Math.PI) / 180) * d + ld * ld * 0.05;
        return <circle key={k} cx={f1(x)} cy={f1(y)} r={0.7} fill="#f2ece0" opacity={1 - ld / 8} />;
      })}
    </g>
  );
};
const arcPoint = (pts: V[], fromEnd: number): V => { // point at arc length `fromEnd` measured from the last point
  let rem = fromEnd;
  for (let i = pts.length - 1; i > 0; i--) {
    const a = pts[i], b = pts[i - 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (rem <= d) return [lerp(a[0], b[0], rem / d), lerp(a[1], b[1], rem / d)];
    rem -= d;
  }
  return pts[0];
};
const drawFibre = (p: { x: number; y: number; rot: number; a: number; s: number }) => (
  <path d={`M${f1(p.x)} ${f1(p.y)} l${f1(Math.cos(p.rot * 0.0174) * 7 * p.s)} ${f1(Math.sin(p.rot * 0.0174) * 7 * p.s)}`} stroke="#efe8da" strokeWidth={1.1} opacity={p.a} strokeLinecap="round" />
);
/** the three tether ropes. `labels` toggles the tags. */
export const Ropes: React.FC<{ t: number; labels?: boolean; only?: RopeId[] }> = ({ t, labels = true, only = ROPE_IDS }) => {
  const lit = envelopeGlow(t);
  const layers: React.ReactNode[] = [], tags: React.ReactNode[] = [];
  for (const id of only) {
    const st = ropeState(id, t), label = STAKES[id].label;
    if (st.phase === "taut") {
      const L = ropeLen(id, t), sc = CUT_OFF / L, nb = Math.round(st.fibres * NF), g = nb ? 1.2 + 4.8 * (nb / NF) : 0;
      const gs = g / L;
      const left: V[] = [], right: V[] = [];
      for (let i = 0; i <= 3; i++) left.push(tautAt(id, t, ((sc - gs) * i) / 3));
      for (let i = 0; i <= 18; i++) right.push(tautAt(id, t, sc + gs + ((1 - sc - gs) * i) / 18));
      const a = tautAt(id, t, sc - 0.004), b = tautAt(id, t, sc + 0.004), ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
      layers.push(
        <g key={id}>
          <RopeBody d={pl(left)} />
          <RopeBody d={smooth(right)} />
          <Fray id={id} t={t} p={st.cut} ang={ang} />
        </g>,
      );
      if (labels) {
        const w = tagW(label), q = tautAt(id, t, (CUT_OFF + 28 + w / 2) / L);
        tags.push(<Tag key={id} p={q} text={label} />);
      }
    } else {
      const u = st.since;
      layers.push(
        <g key={id}>
          <RopeBody d={smooth(st.stub)} />
          <RopeBody d={smooth(st.free)} lit={lit} />
          {u < 30 && <Particles f={t} f0={CUT[id]} n={16} at={st.stub[st.stub.length - 1]} seed={id.length * 17} speed={[2, 7]} cone={300} gravity={0.25} drag={0.9} life={[14, 26]} spin={9} draw={drawFibre} />}
          {u < 4 && <circle cx={st.stub[st.stub.length - 1][0]} cy={st.stub[st.stub.length - 1][1]} r={10 + u * 9} fill="none" stroke="#ffffff" strokeWidth={3 - u * 0.6} opacity={0.8 - u * 0.2} />}
        </g>,
      );
      if (labels) {
        const w = tagW(label), q = arcPoint(st.free, 14 + w / 2);
        tags.push(<Tag key={id} p={q} text={label} hang warm={lit} />);
      }
    }
  }
  return <g>{layers}{tags}</g>;
};

// ---------------------------------------------------------------- the balloon
const R0 = 74, RMAX = ENVELOPE.w / 2, VB = 0.6; // mouth half-width, max half-width, belly height fraction
/** half-width of the envelope at v (0 = mouth, 1 = crown) */
const prof = (v: number) => (v < VB ? R0 + (RMAX - R0) * Math.pow(1 - Math.pow(1 - v / VB, 2), 0.8) : RMAX * Math.sqrt(Math.max(0, 1 - Math.pow((v - VB) / (1 - VB), 2))));
const GORES = 12;
const flameD = (x: number, y: number, w: number, h: number, wob: number) =>
  `M${f1(x - w)} ${f1(y)} C${f1(x - w * 1.1)} ${f1(y - h * 0.45)} ${f1(x - w * 0.2 + wob)} ${f1(y - h * 0.6)} ${f1(x + wob * 1.6)} ${f1(y - h)} C${f1(x + w * 0.3 + wob)} ${f1(y - h * 0.55)} ${f1(x + w * 1.1)} ${f1(y - h * 0.45)} ${f1(x + w)} ${f1(y)} Q${f1(x)} ${f1(y + w * 0.6)} ${f1(x - w)} ${f1(y)} Z`;
const Flame: React.FC<{ x: number; y: number; t: number; k: number }> = ({ x, y, t, k }) => {
  if (k <= 0) return null;
  const big = k > 0.2, fl = Math.sin(t * 2.9) * 0.5 + Math.sin(t * 5.3 + 1) * 0.3 + Math.sin(t * 9.1) * 0.2;
  const h = big ? 80 + 250 * k * (1 + 0.12 * fl) : 15 + 6 * fl, w = big ? 9 + 11 * k : 4.5; // narrow, straight up into the mouth
  const wob = (big ? 5 : 1.5) * Math.sin(t * 3.7);
  return (
    <g style={{ mixBlendMode: "screen" }}>
      <circle cx={x} cy={y - h * 0.55} r={big ? h * 0.9 : 46} fill="url(#cr-flameglow)" opacity={big ? 0.9 : 0.75} />
      <path d={flameD(x, y, w, h, wob)} fill="#ff6a12" opacity={0.85} />
      <path d={flameD(x, y, w * 0.72, h * 0.8, wob * 0.8)} fill={FLAME} />
      <path d={flameD(x, y, w * 0.48, h * 0.58, wob * 0.5)} fill="#ffd27a" />
      <path d={flameD(x, y, w * 0.25, h * 0.34, wob * 0.3)} fill="#fff7e0" />
    </g>
  );
};
const BalloonDefs: React.FC = () => (
  <defs>
    <radialGradient id="cr-flameglow"><stop offset="0%" stopColor="#ffb040" stopOpacity={0.8} /><stop offset="40%" stopColor="#ff8a20" stopOpacity={0.3} /><stop offset="100%" stopColor="#ff7a10" stopOpacity={0} /></radialGradient>
    <radialGradient id="cr-envglow" cx="50%" cy="78%" r="70%"><stop offset="0%" stopColor="#fff1c8" stopOpacity={1} /><stop offset="30%" stopColor="#ffc060" stopOpacity={0.75} /><stop offset="70%" stopColor="#ff8a20" stopOpacity={0.25} /><stop offset="100%" stopColor="#c04a08" stopOpacity={0} /></radialGradient>
    <radialGradient id="cr-halo"><stop offset="0%" stopColor="#ffb860" stopOpacity={0.55} /><stop offset="45%" stopColor="#ff9a40" stopOpacity={0.18} /><stop offset="100%" stopColor="#ff8a30" stopOpacity={0} /></radialGradient>
  </defs>
);
/** envelope + load cables + burner + flame + basket back. Draw BEHIND YOU. */
export const BalloonBack: React.FC<{ t: number; dark?: string }> = ({ t, dark = DARK }) => {
  const g = envelopeGlow(t), rim = basketY(t), cx = BASKET.x, my = rim - ENVELOPE.mouthAbove, H = ENVELOPE.h;
  const flash = t >= DROP ? Math.exp(-(t - DROP) / 7) : 0;
  const fl = t >= DROP ? 0.92 + 0.08 * Math.sin(t * 2.9) * Math.sin(t * 1.3 + 2) : 1; // the light breathes with the flame
  const pt = (v: number, phi: number): V => [cx + prof(v) * Math.sin(phi), my - v * H];
  const NV = 26;
  const outline: V[] = [];
  for (let i = 0; i <= NV; i++) outline.push(pt(i / NV, -Math.PI / 2));
  for (let i = NV; i >= 0; i--) outline.push(pt(i / NV, Math.PI / 2));
  const panels: React.ReactNode[] = [];
  for (let k = 0; k < GORES; k++) {
    const a0 = -Math.PI / 2 + (Math.PI * k) / GORES, a1 = -Math.PI / 2 + (Math.PI * (k + 1)) / GORES, am = (a0 + a1) / 2;
    const pts: V[] = [];
    for (let i = 0; i <= NV; i++) pts.push(pt(i / NV, a0));
    for (let i = NV; i >= 0; i--) pts.push(pt(i / NV, a1));
    const face = Math.cos(am); // facing us = brighter
    const lit = mixC(k % 2 ? "#e2701c" : "#f3902c", k % 2 ? "#ffb04a" : "#ffc768", face);
    panels.push(<path key={k} d={pl(pts)} fill={lit} />);
  }
  const seams: React.ReactNode[] = [];
  for (let k = 1; k < GORES; k++) {
    const a = -Math.PI / 2 + (Math.PI * k) / GORES, pts: V[] = [];
    for (let i = 0; i <= NV; i++) pts.push(pt(i / NV, a));
    seams.push(<path key={k} d={smooth(pts)} />);
  }
  // horizontal load bands (half ellipses, front side)
  const bands = [0.18, 0.42, 0.66, 0.86].map((v, i) => {
    const r = prof(v), y = my - v * H;
    return <path key={i} d={`M${f1(cx - r)} ${f1(y)} Q${f1(cx)} ${f1(y + r * 0.16)} ${f1(cx + r)} ${f1(y)}`} />;
  });
  const bp = burnerPos(t), bk = burner(t);
  const bw = BASKET.w / 2;
  const cable = mixC("#0c0e12", "#5a3a22", g), metal = mixC("#0d0f13", "#8a8e98", g);
  const pilotLight = t >= 430 && t < DROP ? 0.6 + 0.4 * Math.abs(Math.sin(t * 1.7)) : 0;
  return (
    <g>
      <BalloonDefs />
      {/* the halo of the lit envelope */}
      {g > 0 && <circle cx={cx} cy={my - H * 0.55} r={ENVELOPE.h * (1.05 + 0.5 * flash)} fill="url(#cr-halo)" opacity={g * (0.9 + 0.6 * flash)} style={{ mixBlendMode: "screen" }} />}
      <path d={pl(outline) + "Z"} fill={dark} style={{ mixBlendMode: "darken" }} />
      <path d={pl(outline) + "Z"} fill="#000" opacity={0.05} />
      {g > 0 && <g opacity={g * fl}>{panels}</g>}
      {/* the light from inside (burner below) */}
      {g > 0 && <path d={pl(outline) + "Z"} fill="url(#cr-envglow)" opacity={g * (0.75 + 0.25 * flash) * fl} style={{ mixBlendMode: "screen" }} />}
      {g > 0 && <g opacity={g}>
      <g fill="none" stroke={mixC("#0e1015", "#9c4410", g)} strokeWidth={2.5} opacity={0.4 + 0.5 * g}>{seams}</g>
      <g fill="none" stroke={mixC("#0e1015", "#b8581a", g)} strokeWidth={2} opacity={0.3 + 0.5 * g}>{bands}</g>
      {/* outline: an almost invisible moon rim on the left before the drop; a warm ink line after */}
      <path d={pl(outline) + "Z"} fill="none" stroke={g > 0 ? mixC("#1a1d24", "#5a2406", g) : "#1a1d24"} strokeWidth={3} opacity={0.35 + 0.65 * g} />
      {/* the mouth (dark throat) */}
      <ellipse cx={cx} cy={my} rx={R0} ry={11} fill={mixC("#040507", "#7a2a06", g)} stroke={mixC("#121419", "#5a2406", g)} strokeWidth={2.5} />
      {/* load cables mouth -> basket corners, burner uprights */}
      <g stroke={cable} strokeWidth={2.6} fill="none">
        <path d={`M${cx - R0 + 4} ${f1(my)} L${cx - bw + 6} ${f1(rim)}`} />
        <path d={`M${cx + R0 - 4} ${f1(my)} L${cx + bw - 6} ${f1(rim)}`} />
        <path d={`M${cx - R0 * 0.35} ${f1(my + 4)} L${cx - bw * 0.4} ${f1(rim)}`} opacity={0.6} />
        <path d={`M${cx + R0 * 0.35} ${f1(my + 4)} L${cx + bw * 0.4} ${f1(rim)}`} opacity={0.6} />
      </g>
      <g stroke={metal} strokeWidth={3.2} fill="none" strokeLinecap="round">
        <path d={`M${cx - bw + 10} ${f1(rim)} L${cx - 24} ${f1(bp[1] + 14)}`} />
        <path d={`M${cx + bw - 10} ${f1(rim)} L${cx + 24} ${f1(bp[1] + 14)}`} />
      </g>
      {/* burner: coil block + nozzle */}
      <g>
        <rect x={bp[0] - 26} y={bp[1] - 2} width={52} height={20} rx={4} fill={mixC("#090a0d", "#6a6e78", g)} stroke={mixC("#14161b", INK, g)} strokeWidth={2} />
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M${bp[0] - 22 + i * 14} ${f1(bp[1] + 1)} v14`} stroke={mixC("#101216", "#3a3c44", g)} strokeWidth={2} />)}
        <rect x={bp[0] - 9} y={bp[1] - 9} width={18} height={9} rx={2} fill={mixC("#0b0c10", "#9a9ea8", g)} />
      </g>
      </g>}
      {pilotLight > 0 && <rect x={bp[0] - 22} y={bp[1] - 2} width={44} height={4} rx={2} fill="#ff9a2e" opacity={0.16 * pilotLight} />}
      {/* blast-valve handle on a short fuel hose (his near hand grips it 456-561; yanked down at 539) */}
      {(() => {
        const v = youValve(t), h0: V = [bp[0] + 18, bp[1] + 16];
        const mid: V = [(h0[0] + v[0]) / 2 + 10, Math.max(h0[1], v[1]) + 8];
        const hose = `M${f1(h0[0])} ${f1(h0[1])} Q${f1(mid[0])} ${f1(mid[1])} ${f1(v[0])} ${f1(v[1])}`;
        return (
          <g opacity={0.18 + 0.82 * g}>
            <path d={hose} fill="none" stroke={mixC("#1a1f2c", "#2a2a30", g)} strokeWidth={5} strokeLinecap="round" />
            <path d={`M${f1(v[0] - 9)} ${f1(v[1] + 2)} L${f1(v[0] + 9)} ${f1(v[1] - 2)}`} stroke={mixC("#2a3142", "#d8d8dc", g)} strokeWidth={6} strokeLinecap="round" />
          </g>
        );
      })()}
      <Flame x={bp[0]} y={bp[1] - 9} t={t} k={bk} />
      {/* basket back: the far rim edge + the dark inside (lit only) */}
      {g > 0 && <g opacity={g}><path d={`M${cx - bw} ${f1(rim)} L${cx - bw + 6} ${f1(rim - 7)} L${cx + bw - 6} ${f1(rim - 7)} L${cx + bw} ${f1(rim)} Z`} fill={mixC("#050608", "#3a2412", g)} />
      <path d={`M${cx - bw + 6} ${f1(rim - 7)} L${cx + bw - 6} ${f1(rim - 7)}`} stroke={mixC("#2a2f3a", "#d9a066", g)} strokeWidth={2} /></g>}
    </g>
  );
};
/** basket front wall (draw IN FRONT of YOU: hides his legs). Rope rings at the ATTACH points. */
export const BasketFront: React.FC<{ t: number; dark?: string }> = ({ t, dark = DARK }) => {
  const g = envelopeGlow(t), rim = basketY(t), cx = BASKET.x, bw = BASKET.w / 2, h = BASKET.h, bb = bw - 9;
  const wall = `M${cx - bw} ${f1(rim)} L${cx + bw} ${f1(rim)} L${cx + bb} ${f1(rim + h)} Q${cx} ${f1(rim + h + 6)} ${cx - bb} ${f1(rim + h)} Z`;
  const base = "#b47a42", line = mixC("#0d0f13", "#6a4220", g), rimC = "#5a3a20";
  const pilot = t >= 430 && t < DROP ? 0.5 + 0.5 * Math.abs(Math.sin(t * 1.7)) : 0;
  const rows: React.ReactNode[] = [];
  for (let i = 1; i < 10; i++) {
    const y = rim + 10 + (i * (h - 12)) / 10, k = (y - rim) / h, xl = cx - bw + 9 * k + 2, xr = cx + bw - 9 * k - 2;
    rows.push(<path key={"h" + i} d={`M${f1(xl)} ${f1(y)} L${f1(xr)} ${f1(y)}`} />);
    for (let j = 0; j < 12; j++) {
      const x = lerp(xl, xr, (j + (i % 2) * 0.5 + 0.25) / 12.5);
      rows.push(<path key={`v${i}-${j}`} d={`M${f1(x)} ${f1(y - 5)} q2 2.5 0 5`} strokeWidth={1.4} />);
    }
  }
  return (
    <g>
      <path d={wall} fill={dark} style={{ mixBlendMode: "darken" }} />
      <path d={wall} fill="#000" opacity={0.05} />
      {g > 0 && <path d={wall} fill={base} stroke={INK} strokeWidth={3} strokeLinejoin="round" opacity={g} />}
      {g > 0 && <g stroke={line} strokeWidth={1.8} fill="none" opacity={g}>{rows}</g>}
      {/* lit: warm side light + darker bottom */}
      {g > 0 && <path d={`M${cx - bw} ${f1(rim)} L${cx + bw} ${f1(rim)} L${cx + bb} ${f1(rim + h)} L${cx - bb} ${f1(rim + h)} Z`} fill="url(#cr-basketshade)" opacity={g} />}
      <defs><linearGradient id="cr-basketshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ffd9a0" stopOpacity={0.35} /><stop offset="60%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.45} /></linearGradient></defs>
      {/* leather-padded rim */}
      <rect x={cx - bw - 4} y={rim - 6} width={BASKET.w + 8} height={13} rx={6} fill={dark} style={{ mixBlendMode: "darken" }} />
      {g > 0 && <rect x={cx - bw - 4} y={rim - 6} width={BASKET.w + 8} height={13} rx={6} fill={rimC} stroke={INK} strokeWidth={2.5} opacity={g} />}
      {/* moonlight on the rim (the only thing you see before the drop) + the pilot's faint warm touch */}
      <path d={`M${cx - bw} ${f1(rim - 5)} L${cx + bw * 0.4} ${f1(rim - 5)}`} stroke={mixC("#5a6276", "#ffe2b0", g)} strokeWidth={2} opacity={0.32 + 0.63 * g} strokeLinecap="round" />
      {pilot > 0 && <path d={`M${cx - bw * 0.5} ${f1(rim - 5)} L${cx + bw * 0.5} ${f1(rim - 5)}`} stroke={FLAME} strokeWidth={2} opacity={0.25 * pilot} strokeLinecap="round" />}
      {/* the rope rings on the left wall */}
      {ROPE_IDS.map((id) => { const p = attachPoint(id, t); return <circle key={id} cx={p[0] + 3} cy={p[1]} r={6} fill="none" stroke={mixC("#2a2e38", "#c9ccd4", g)} strokeWidth={2.5} opacity={g} />; })}
    </g>
  );
};
/** warm light the ignition throws (radius, strength) — for THEM/world agents: centre = burnerPos(t) */
export const ignitionLight = (t: number) => ({ at: burnerPos(t), a: envelopeGlow(t) * (0.8 + 0.2 * (t >= DROP ? Math.exp(-(t - DROP) / 7) : 0)), color: GOLD });
