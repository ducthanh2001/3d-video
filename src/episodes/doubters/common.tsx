// Shared pieces of "Your doubters are your future audience." (SCRIPT-doubters-audience.md v4): 4 scenes, 837 frames = 27.9 s.
// Every scene is a pure function of its local frame t and draws its own world + camera. The shell (Film.tsx) draws the quote
// (line 1 from the scene's first frame, line 2 pops on the flip) over a black top band (y 0-640) — keep key action below y≈660.
//
// THE FOUR DOUBTERS must be recognisable in every scene (the whole film hinges on "the same people became the audience"):
//   0 CAP     tall, baseball cap        1 PONY   ponytail            2 STOCKY  short and wide       3 BEANIE  knit hat with bobble
// Draw them with <Doubter kind={...} .../> (a grey kit Hero + its accessory). YOU = white Hero (YOU_LOOK).
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { BONE, Hero, HeroLook, Joints, Pose } from "../../kit/hero";
import { BOLD, BOLD_GREY, GOLD, RED, SANS } from "../samehours/StyleFrames";
export { GOLD, RED, SANS };
export { cam, fmt, mix, rnd, bump, ap, rollAt } from "../days/common";
export { EMOTE } from "../../kit/acting";

export const W = "#f2f2f2", INK = "#0b0b0d", RING_RED = "#ff5a4e";
export const YOU_LOOK: HeroLook = BOLD;
export const DOUBT_LOOK: HeroLook = BOLD_GREY;
/** STOCKY gets thick limbs so his silhouette reads wide */
const LOOKS: HeroLook[] = [BOLD_GREY, BOLD_GREY, { ...BOLD_GREY, width: 2.7, head: 1.32 }, BOLD_GREY];
export type DoubterKind = 0 | 1 | 2 | 3;
/** per-doubter scale tweak so the four silhouettes differ (tall / normal / short / normal) */
export const DOUBTER_S = [1.08, 0.96, 0.88, 1.0];
export const DOUBTER_NAMES = ["CAP", "PONY", "STOCKY", "BEANIE"];

/** accessory drawn in the hero's LOCAL coordinates (via Hero.hold) at the solved head */
const Accessory: React.FC<{ kind: DoubterKind; j: Joints; flip?: boolean }> = ({ kind, j }) => {
  const [hx, hy] = j.head, R = BONE.head * (kind === 2 ? 1.32 : 1.18);
  const ang = (Math.atan2(j.head[0] - j.neck[0], -(j.head[1] - j.neck[1])) * 180) / Math.PI; // head tilt
  const fill = "#5a5a62", dark = "#3c3c43";
  return (
    <g transform={`rotate(${ang} ${hx} ${hy})`}>
      {kind === 0 && <g>{/* baseball cap: crown + brim forward */}
        <path d={`M${hx - R - 2} ${hy - 4} Q${hx - R} ${hy - R - 14} ${hx} ${hy - R - 14} Q${hx + R} ${hy - R - 14} ${hx + R + 2} ${hy - 4} Z`} fill={fill} stroke={INK} strokeWidth={3} />
        <path d={`M${hx + R - 4} ${hy - 6} L${hx + R + 30} ${hy - 2} L${hx + R + 26} ${hy + 4} L${hx + R - 4} ${hy + 2} Z`} fill={dark} stroke={INK} strokeWidth={3} />
      </g>}
      {kind === 1 && <g>{/* ponytail: a tie + swinging tail behind the head */}
        <path d={`M${hx - R + 4} ${hy - 10} Q${hx - R - 30} ${hy + 6} ${hx - R - 18} ${hy + 46} Q${hx - R - 6} ${hy + 20} ${hx - R + 10} ${hy + 2} Z`} fill={fill} stroke={INK} strokeWidth={3} />
        <circle cx={hx - R + 2} cy={hy - 6} r={6} fill={dark} stroke={INK} strokeWidth={2} />
      </g>}
      {kind === 2 && <g>{/* stocky: a thick scarf at the neck */}
        <path d={`M${j.neck[0] - 30} ${j.neck[1] - 6} Q${j.neck[0]} ${j.neck[1] + 16} ${j.neck[0] + 30} ${j.neck[1] - 6} L${j.neck[0] + 28} ${j.neck[1] + 14} Q${j.neck[0]} ${j.neck[1] + 34} ${j.neck[0] - 28} ${j.neck[1] + 14} Z`} fill="#8a8a92" stroke={INK} strokeWidth={3} />
        <path d={`M${j.neck[0] + 14} ${j.neck[1] + 12} l10 40 l14 -4 l-8 -38 Z`} fill="#8a8a92" stroke={INK} strokeWidth={3} />
      </g>}
      {kind === 3 && <g>{/* beanie with a bobble */}
        <path d={`M${hx - R - 1} ${hy - 2} Q${hx - R + 2} ${hy - R - 12} ${hx} ${hy - R - 12} Q${hx + R - 2} ${hy - R - 12} ${hx + R + 1} ${hy - 2} Z`} fill={fill} stroke={INK} strokeWidth={3} />
        <rect x={hx - R - 2} y={hy - 8} width={2 * R + 4} height={9} rx={4} fill={dark} stroke={INK} strokeWidth={2.5} />
        <circle cx={hx} cy={hy - R - 16} r={8} fill={fill} stroke={INK} strokeWidth={2.5} />
      </g>}
    </g>
  );
};
/** one of the four doubters (grey hero + accessory). `s` multiplies its own size tweak. */
export const Doubter: React.FC<{ kind: DoubterKind; x: number; y: number; pose: Pose; s?: number; flip?: boolean; opacity?: number; shadow?: number; rot?: number }> = ({ kind, x, y, pose, s = 1, flip, opacity, shadow, rot }) => (
  <Hero x={x} y={y} s={s * DOUBTER_S[kind]} pose={pose} flip={flip} look={LOOKS[kind]} opacity={opacity} shadow={shadow} rot={rot}
    hold={(j) => <Accessory kind={kind} j={j} flip={flip} />} />
);

/** the group label: DOUBTERS, morphing letter by letter into AUDIENCE as k goes 0 -> 1 (gold when done) */
export const GroupLabel: React.FC<{ x: number; y: number; k?: number; size?: number; op?: number }> = ({ x, y, k = 0, size = 46, op = 1 }) => {
  const A = "DOUBTERS", B = "AUDIENCE", n = Math.max(A.length, B.length);
  const s = Array.from({ length: n }, (_, i) => (k * n > i ? B[i] ?? "" : A[i] ?? "")).join("");
  return (
    <text x={x} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={size} letterSpacing={4} opacity={op}
      fill={k >= 1 ? GOLD : "#b4b4bc"} stroke="#000" strokeWidth={9} paintOrder="stroke" strokeLinejoin="round">{s}</text>
  );
};
export const YouTag: React.FC<{ x: number; y: number; gold?: boolean; size?: number; op?: number }> = ({ x, y, gold, size = 50, op = 1 }) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={size} letterSpacing={3} opacity={op}
    fill={gold ? GOLD : "#f4f4f4"} stroke="#000" strokeWidth={9} paintOrder="stroke" strokeLinejoin="round">YOU</text>
);
/** a counter: small label + big number */
export const Count: React.FC<{ x: number; y: number; label: string; value: string; c?: string; size?: number; k?: number; op?: number; anchor?: "middle" | "start" | "end" }> = ({ x, y, label, value, c = W, size = 64, k = 1, op = 1, anchor = "middle" }) => (
  <g opacity={op} transform={`translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})`}>
    <text x={x} y={y} textAnchor={anchor} fontFamily={SANS} fontWeight={800} fontSize={size} fill={c} stroke="#000" strokeWidth={size * 0.15} paintOrder="stroke" strokeLinejoin="round">
      <tspan fontSize={size * 0.6} letterSpacing={2}>{label} </tspan>{value}
    </text>
  </g>
);
/** a speech bubble (white, bold black text); red=true for mocking "HA HA" (red text) */
export const Bubble: React.FC<{ x: number; y: number; s: string; tail: V; size?: number; k?: number; red?: boolean; op?: number }> = ({ x, y, s, tail, size = 38, k = 1, red, op = 1 }) => {
  const w = s.length * size * 0.62 + 40, h = size * 1.55;
  return (
    <g opacity={op} transform={`translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})`}>
      <path d={`M${x - 16} ${y + h / 2 - 2} L${tail[0]} ${tail[1]} L${x + 16} ${y + h / 2 - 2} Z`} fill="#fff" stroke="#000" strokeWidth={4} strokeLinejoin="round" />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill="#fff" stroke="#000" strokeWidth={4} />
      <rect x={x - 20} y={y + h / 2 - 8} width={40} height={10} fill="#fff" />
      <text x={x} y={y + size * 0.36} textAnchor="middle" fontFamily='"Segoe UI Black", "Segoe UI", Arial, sans-serif' fontWeight={900} fontSize={size} fill={red ? "#d8332a" : "#111"}>{s}</text>
    </g>
  );
};
/** expanding rings from `at`: red = mocking laughter, gold = applause / success */
export const Rings: React.FC<{ t: number; t0: number; at: V; gold?: boolean; n?: number; r1?: number; dur?: number; w?: number; squash?: number }> = ({ t, t0, at, gold, n = 3, r1 = 240, dur = 22, w = 7, squash = 1 }) => {
  const out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const u = (t - t0 - i * 4) / dur;
    if (u < 0 || u > 1) continue;
    const r = lerp(16, r1, ease.out(u));
    out.push(<ellipse key={i} cx={at[0]} cy={at[1]} rx={r} ry={r * squash} fill="none" stroke={gold ? GOLD : RING_RED} strokeWidth={w * (1 - u * 0.6)} opacity={(1 - u) * 0.9} />);
  }
  return <g>{out}</g>;
};
/** a camera-shake offset (decaying), for impacts: returns [dx, dy] */
export const shake = (t: number, t0: number, amp = 14, dur = 12): V => {
  const u = (t - t0) / dur;
  if (u < 0 || u > 1) return [0, 0];
  const a = amp * (1 - u) * (1 - u);
  return [Math.sin(t * 2.9) * a, Math.cos(t * 3.7) * a * 0.7];
};

/** scene table (film frames), v5: pool hook -> homemade plane / air show -> shadow (1.5x slower) -> reserved seats.
 *  flip = local frame of quote line 2. Starts are summed from the lengths. FUNK UNIVERSO: its 808 drop (song 20.28 s) must land on
 *  the fireworks launch = fireworks start + flip -> music start = 20.28 - that frame / 30 (see youtube-text.txt). */
const LENS = [
  { id: "pool", len: 280, flip: 76 },
  { id: "plane", len: 228, flip: 86 },
  { id: "shadow", len: 228, flip: 114 },
  { id: "reserved", len: 210, flip: 80 },
] as const;
export const SCENES = LENS.map((s, i) => ({ ...s, start: LENS.slice(0, i).reduce((a, x) => a + x.len, 0) }));
export const DOUBTERS_LEN = LENS.reduce((a, x) => a + x.len, 0);
export const QUOTES: [string[], string[]][] = [
  [["Your doubters"], ["are your future audience."]],
  [["They said it would never fly."], ["Now they're looking up."]],
  [["The closer they look,"], ["the bigger you get."]],
  [["Let them laugh."], ["Save them a seat."]],
];
export const clampU = clamp;
