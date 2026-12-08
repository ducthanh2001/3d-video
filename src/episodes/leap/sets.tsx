// "Take the leap. Keep walking." - the sets (pure drawing, no timing). Timing lives in ./events.ts, figures and camera in ./scene.tsx.
//   CliffSet  : the grassy cliff edge with the signpost, the sitting rock and the sapling (scene 1 and the epilogue, where `age` grows the tree)
//   Pillar    : one tall thin rock column with a lit cap, strata and tufts (the hidden path)
//   CampBack / CampFire : the ledge where people wait for the fog to clear (wall of tally marks, tent, fire, kettle)
//   StormSky, Rain : the night storm
//   GoldSet   : the far side: sunrise, sea, a city, a meadow; the fog bank and the pillars he crossed behind him
import React from "react";
import { V, clamp, hash, lerp, noise1, poly, rng } from "../../kit/core";
import { Glow, Rays } from "../../kit/fx";
import { GrassTufts, Hills, Tree } from "../../kit/props";
import { LightPool } from "../../kit/materials";

export const INK = "#0b0b0d";
export const TOP = 1150; // the cliff top (ground line of scene 1 and the epilogue)
export const EDGE = 420; // x of the cliff edge
export const LEDGE = 1250; // ground line of the camp
export const GY = 1300; // ground line of the far side
export const HZ = 1110; // horizon of the far side

// ---------------------------------------------------------------- defs
export const LeapDefs: React.FC = () => (
  <defs>
    <linearGradient id="lp-sky1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6c757e" /><stop offset="55%" stopColor="#9aa3ab" /><stop offset="100%" stopColor="#b4bcc3" /></linearGradient>
    <linearGradient id="lp-rock" gradientUnits="userSpaceOnUse" x1="0" y1={TOP} x2="0" y2={TOP + 2600}><stop offset="0%" stopColor="#555c64" /><stop offset="30%" stopColor="#2b3037" /><stop offset="75%" stopColor="#14171b" /><stop offset="100%" stopColor="#0a0c0e" stopOpacity={0} /></linearGradient>
    <linearGradient id="lp-deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#aab2b9" stopOpacity={0} /><stop offset="45%" stopColor="#59626b" stopOpacity={0.75} /><stop offset="100%" stopColor="#0d1014" /></linearGradient>
    <linearGradient id="lp-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10141a" /><stop offset="60%" stopColor="#1d232b" /><stop offset="100%" stopColor="#262d36" /></linearGradient>
    <linearGradient id="lp-sky4" gradientUnits="userSpaceOnUse" x1="0" y1="-500" x2="0" y2={HZ + 30}><stop offset="0%" stopColor="#1f3a66" /><stop offset="45%" stopColor="#5d7fb0" /><stop offset="74%" stopColor="#f0a44a" /><stop offset="90%" stopColor="#ffd98a" /><stop offset="100%" stopColor="#fff0c4" /></linearGradient>
    <linearGradient id="lp-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ffe3a0" /><stop offset="100%" stopColor="#b98a3c" /></linearGradient>
    <linearGradient id="lp-meadow" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#93a842" /><stop offset="18%" stopColor="#6f8a36" /><stop offset="100%" stopColor="#263414" /></linearGradient>
    <linearGradient id="lp-bank" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#d6dade" /><stop offset="80%" stopColor="#f3ead8" /><stop offset="100%" stopColor="#ffe9bd" /></linearGradient>
    <radialGradient id="lp-puff" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} /><stop offset="60%" stopColor="#ffffff" stopOpacity={0.55} /><stop offset="100%" stopColor="#ffffff" stopOpacity={0} /></radialGradient>
    <radialGradient id="lp-puffd" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#3a4654" stopOpacity={0.9} /><stop offset="100%" stopColor="#3a4654" stopOpacity={0} /></radialGradient>
  </defs>
);

// ---------------------------------------------------------------- fog
/** a sheet of fog over the world with a soft hole of clear air around `hole` (what the walker can see); `x0` = where the fog begins (ramp to the right) */
export const Fog: React.FC<{ color: string; a: number; hole: V; r: number; x0?: number; ramp?: number }> = ({ color, a, hole, r, x0 = -9000, ramp = 1 }) => {
  const id = React.useId().replace(/:/g, "");
  if (a <= 0.01) return null;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}r`} gradientUnits="userSpaceOnUse" x1={x0} y1="0" x2={x0 + ramp} y2="0"><stop offset="0%" stopColor="#000" /><stop offset="100%" stopColor="#fff" /></linearGradient>
        <radialGradient id={`${id}h`} gradientUnits="userSpaceOnUse" cx={hole[0]} cy={hole[1]} r={r}><stop offset="0%" stopColor="#000" stopOpacity={1} /><stop offset="45%" stopColor="#000" stopOpacity={0.92} /><stop offset="100%" stopColor="#000" stopOpacity={0} /></radialGradient>
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x={-6000} y={-4000} width={14000} height={12000}>
          <rect x={-6000} y={-4000} width={14000} height={12000} fill={`url(#${id}r)`} />
          <circle cx={hole[0]} cy={hole[1]} r={r} fill={`url(#${id}h)`} />
        </mask>
      </defs>
      <rect x={-6000} y={-4000} width={14000} height={12000} fill={color} opacity={a} mask={`url(#${id}m)`} />
    </g>
  );
};
/** slow drifting puffs so the fog is never a flat sheet */
export const Wisps: React.FC<{ f: number; x: number; y: number; w: number; h: number; n?: number; a?: number; dark?: boolean; speed?: number; seed?: number }> = ({ f, x, y, w, h, n = 9, a = 0.5, dark, speed = 0.6, seed = 1 }) => (
  <g opacity={a}>
    {Array.from({ length: n }, (_, i) => {
      const r = rng(seed * 31 + i * 7), rx = 260 + r() * 380, ry = 60 + r() * 90;
      const px = x + ((r() * w + f * speed * (0.5 + r())) % (w + 2 * rx)) - rx, py = y + r() * h + Math.sin(f * 0.02 + i) * 14;
      return <ellipse key={i} cx={px} cy={py} rx={rx} ry={ry} fill={`url(#${dark ? "lp-puffd" : "lp-puff"})`} />;
    })}
  </g>
);

// ---------------------------------------------------------------- rock
/** a tall thin rock column: lit cap, widening rough sides, strata, a shaded flank; fades into the depth */
export const Pillar: React.FC<{ x: number; top: number; w: number; seed?: number; depth?: number; night?: boolean; a?: number; grass?: boolean; warm?: number }> = ({ x, top, w, seed = 1, depth = 2600, night, a = 1, grass = true, warm = 0 }) => {
  const id = React.useId().replace(/:/g, "");
  if (a <= 0.01) return null;
  const r = rng(seed * 97 + 3), n = Math.ceil(depth / 130);
  const L: V[] = [], R: V[] = [];
  for (let i = 0; i <= n; i++) { const y = top + 14 + i * 130, wd = w / 2 + i * 1.6; L.push([x - wd + (r() - 0.5) * 14, y]); R.push([x + wd + (r() - 0.5) * 14, y]); }
  const mid: V[] = R.map((q, i) => [x + w * 0.14 + (hash(seed + i) - 0.5) * 12, q[1]] as V);
  const c0 = night ? "#3f4a57" : "#5d656d", c1 = night ? "#151b22" : "#2c3138", cap = night ? "#6d7a88" : "#8e969d";
  const strata = Array.from({ length: Math.min(16, n * 2) }, () => top + 40 + r() * depth * 0.7);
  return (
    <g opacity={a}>
      <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={top} x2="0" y2={top + depth}><stop offset="0%" stopColor={c0} /><stop offset="32%" stopColor={c1} /><stop offset="78%" stopColor={c1} stopOpacity={0.5} /><stop offset="100%" stopColor={c1} stopOpacity={0} /></linearGradient></defs>
      <path d={poly(...L, ...[...R].reverse()) + " Z"} fill={`url(#${id})`} />
      <path d={poly(...mid, ...[...R].reverse()) + " Z"} fill="#000" opacity={0.26} />
      {strata.map((y, i) => { const k = (y - top) / 130, wd = w / 2 + k * 1.6; return <path key={i} d={`M${x - wd * 0.92} ${y} q${wd * 0.9} ${6 - (i % 3) * 5} ${wd * 1.84} ${(i % 2) * 4 - 2}`} stroke="#000" strokeWidth={2.5} opacity={0.28 * (1 - (y - top) / depth)} fill="none" />; })}
      <path d={`M${x - w * 0.2} ${top + 20} l-6 60 l10 44 l-8 70`} stroke="#000" strokeWidth={2} opacity={0.3} fill="none" />
      <path d={`M${x - w / 2 - 9} ${top + 17} L${x - w / 2 - 3} ${top + 2} Q${x} ${top - 5} ${x + w / 2 + 3} ${top + 2} L${x + w / 2 + 9} ${top + 17} Q${x} ${top + 24} ${x - w / 2 - 9} ${top + 17} Z`} fill={cap} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      {warm > 0 && <path d={`M${x - w / 2 - 3} ${top + 2} Q${x} ${top - 5} ${x + w / 2 + 3} ${top + 2}`} stroke="#ffd98a" strokeWidth={5} opacity={warm} fill="none" />}
      {grass && <GrassTufts x={x - w / 2} y={top + 2} w={w} n={Math.max(3, Math.round(w / 16))} seed={seed + 4} color={night ? "#33403a" : "#6f7d5c"} h={15} />}
    </g>
  );
};

const Stone: React.FC<{ x: number; y: number; w: number; h: number; fill?: string; moss?: number }> = ({ x, y, w, h, fill = "#6d747c", moss = 0 }) => (
  <g>
    <path d={`M${x - w / 2} ${y} L${x - w / 2 + 10} ${y - h * 0.7} L${x - w * 0.2} ${y - h} L${x + w * 0.28} ${y - h + 3} L${x + w / 2 - 6} ${y - h * 0.55} L${x + w / 2} ${y} Z`} fill={fill} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
    <path d={`M${x + w * 0.1} ${y - h + 4} L${x + w * 0.28} ${y - h + 3} L${x + w / 2 - 6} ${y - h * 0.55} L${x + w / 2} ${y} L${x + w * 0.16} ${y} Z`} fill="#000" opacity={0.25} />
    <path d={`M${x - w * 0.3} ${y - h * 0.5} l${w * 0.2} 8`} stroke="#000" strokeWidth={2} opacity={0.3} />
    {moss > 0 && <path d={`M${x - w / 2 + 10} ${y - h * 0.7} L${x - w * 0.2} ${y - h} L${x + w * 0.28} ${y - h + 3} L${x + w * 0.2} ${y - h + 12} L${x - w * 0.2} ${y - h + 10} Z`} fill="#5f7a3a" opacity={moss} />}
  </g>
);

/** the signpost at the edge: an old arrow plank pointing into the fog; `tally` scratches fill the plank and then the post */
const Signpost: React.FC<{ x: number; tally: number }> = ({ x, tally }) => {
  const marks: React.ReactNode[] = [];
  for (let i = 0; i < Math.min(tally, 110); i++) {
    const g = Math.floor(i / 5), k = i % 5;
    let mx: number, my: number;
    if (g < 10) { mx = x - 34 + (g % 5) * 21 + k * 3.4; my = TOP - 184 + Math.floor(g / 5) * 18; } else { mx = x - 5 + k * 2.6 - 1; my = TOP - 140 + (g - 10) * 11; }
    marks.push(k === 4
      ? <path key={i} d={`M${mx - 14.5} ${my + 10} L${mx - 1} ${my + 2}`} stroke="#efe6d2" strokeWidth={1.6} opacity={0.9} />
      : <path key={i} d={`M${mx} ${my} l0.6 ${g < 10 ? 12 : 8}`} stroke="#efe6d2" strokeWidth={1.6} opacity={0.9} />);
  }
  return (
    <g>
      <rect x={x - 8} y={TOP - 200} width={16} height={206} fill="#5f4e3b" stroke={INK} strokeWidth={3} />
      <path d={`M${x - 3} ${TOP - 190} l1 180 M${x + 3} ${TOP - 120} l0 90`} stroke="#000" strokeWidth={1.5} opacity={0.3} />
      <path d={`M${x - 42} ${TOP - 192} L${x + 58} ${TOP - 192} L${x + 92} ${TOP - 169} L${x + 58} ${TOP - 146} L${x - 42} ${TOP - 146} Z`} fill="#7d6a52" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d={`M${x - 36} ${TOP - 178} l88 1 M${x - 36} ${TOP - 160} l92 -1`} stroke="#000" strokeWidth={1.5} opacity={0.22} />
      <circle cx={x} cy={TOP - 182} r={2.5} fill="#2a2420" /><circle cx={x} cy={TOP - 156} r={2.5} fill="#2a2420" />
      {marks}
    </g>
  );
};

/** scene 1 and the epilogue. age 0..1 = forty years: the sapling becomes a tree, the grass grows long, moss on the rock, tally marks on the post */
export const CliffSet: React.FC<{ f: number; age?: number; tally?: number }> = ({ f, age = 0, tally = 0 }) => {
  const face: V[] = [[EDGE, TOP], [EDGE + 16, TOP + 44], [EDGE - 12, TOP + 170], [EDGE - 44, TOP + 430], [EDGE - 26, TOP + 900], [EDGE - 96, TOP + 1700], [EDGE - 60, TOP + 3400]];
  return (
    <g>
      <rect x={-6000} y={-4000} width={14000} height={12000} fill="url(#lp-sky1)" />
      <Hills y={TOP + 60} amp={150} color="#8d969d" seed={7} peaks x={-2000} w={7000} h={3000} />
      <Hills y={TOP + 260} amp={110} color="#848d95" seed={11} peaks x={-2000} w={7000} h={3000} />
      <rect x={-6000} y={TOP + 500} width={14000} height={3600} fill="url(#lp-deep)" />
      {/* the cliff */}
      <path d={poly([-3000, TOP], ...face, [-3000, TOP + 3400]) + " Z"} fill="url(#lp-rock)" />
      {[120, 300, 520, 800, 1150, 1600].map((d, i) => <path key={i} d={`M-3000 ${TOP + d} L${EDGE - 60 - (i % 2) * 40} ${TOP + d + 18} l30 -12`} stroke="#000" strokeWidth={3} opacity={0.3} fill="none" />)}
      <path d={poly(...face)} stroke={INK} strokeWidth={4} fill="none" strokeLinejoin="round" />
      <path d={`M${EDGE - 20} ${TOP + 60} l-26 90 l14 70 M${EDGE - 70} ${TOP + 300} l-18 120`} stroke="#000" strokeWidth={2.5} opacity={0.35} fill="none" />
      <path d={`M-3000 ${TOP - 3} L${EDGE - 4} ${TOP - 3} L${EDGE} ${TOP + 3} L${EDGE + 10} ${TOP + 26} L-3000 ${TOP + 16} Z`} fill="#8f9860" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d={`M-3000 ${TOP + 4} L${EDGE - 30} ${TOP + 4}`} stroke="#b9ab86" strokeWidth={7} opacity={0.5} />
      <GrassTufts x={-900} y={TOP - 2} w={1310} n={70} seed={3} color="#6d7a4c" f={f} h={lerp(24, 64, age)} />
      {[-40, 60, 205, 384].map((x, i) => <ellipse key={i} cx={x} cy={TOP + 3} rx={7 + (i % 2) * 4} ry={4} fill="#5d646b" stroke={INK} strokeWidth={2} />)}
      <Tree x={70} y={TOP} s={lerp(0.1, 0.95, age)} f={f} leaf="#5f8a3d" />
      <Stone x={190} y={TOP + 2} w={150} h={62} moss={age * 0.8} />
      <Signpost x={290} tally={tally} />
    </g>
  );
};

// ---------------------------------------------------------------- the camp
const TALLY: { x: number; y: number; k: number }[] = (() => {
  const out: { x: number; y: number; k: number }[] = [], r = rng(41);
  for (let row = 0; row < 15; row++) for (let col = 0; col < 13; col++) for (let k = 0; k < 5; k++) out.push({ x: 300 + col * 46 + k * 6.5 + (r() - 0.5) * 3, y: 420 + row * 42 + (r() - 0.5) * 6 + (col % 2) * 5, k });
  return out;
})();
const Flame: React.FC<{ f: number; x: number; y: number; s: number; color: string; ph: number }> = ({ f, x, y, s, color, ph }) => {
  const w = noise1(f * 0.22, ph) * 14 * s, h = (118 + noise1(f * 0.3, ph + 3) * 26) * s, sw = 44 * s;
  return <path d={`M${x - sw} ${y} C${x - sw * 1.2} ${y - h * 0.45} ${x - sw * 0.3 + w} ${y - h * 0.6} ${x + w * 1.4} ${y - h} C${x + sw * 0.5 + w} ${y - h * 0.55} ${x + sw * 1.2} ${y - h * 0.4} ${x + sw} ${y} Z`} fill={color} />;
};
/** everything behind the people: night air, the rock wall with forty years of tally marks, the ledge, the tent, the firewood */
export const CampBack: React.FC<{ f: number }> = ({ f }) => {
  const fl = 0.75 + 0.25 * noise1(f * 0.25, 9);
  return (
    <g>
      <rect x={-6000} y={-4000} width={14000} height={12000} fill="#0c1016" />
      <path d={`M150 -400 L210 300 L172 640 L226 ${LEDGE} L1700 ${LEDGE} L1700 -400 Z`} fill="url(#lp-wall)" />
      {[520, 700, 905, 1080].map((y, i) => <path key={i} d={`M${190 + (i % 2) * 30} ${y} q500 ${18 - i * 9} 1500 ${6 + i * 4}`} stroke="#000" strokeWidth={3} opacity={0.35} fill="none" />)}
      <path d="M930 360 l-22 150 l30 120 l-16 170 M1180 520 l18 200" stroke="#000" strokeWidth={3} opacity={0.4} fill="none" />
      <Glow at={[560, LEDGE - 180]} r={640} color="#ff9a3a" a={0.26 * fl} />
      {TALLY.map((m, i) => {
        const lit = clamp(1.15 - Math.hypot(m.x - 560, m.y - LEDGE) / 900);
        return m.k === 4
          ? <path key={i} d={`M${m.x - 30} ${m.y + 22} L${m.x - 1} ${m.y + 4}`} stroke="#f1e3c6" strokeWidth={2.4} opacity={0.3 + 0.6 * lit} />
          : <path key={i} d={`M${m.x} ${m.y} l1.2 26`} stroke="#f1e3c6" strokeWidth={2.4} opacity={0.3 + 0.6 * lit} />;
      })}
      <Pillar x={-80} top={LEDGE + 12} w={104} seed={12} night depth={2200} />
      <Pillar x={800} top={LEDGE} w={1500} seed={5} night depth={2000} grass={false} />
      {/* the tent */}
      <path d={`M852 ${LEDGE} L962 ${LEDGE - 196} L1078 ${LEDGE} Z`} fill="#4b525b" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d={`M962 ${LEDGE - 196} L1078 ${LEDGE} L1010 ${LEDGE} Z`} fill="#2f353d" />
      <path d={`M962 ${LEDGE - 196} L940 ${LEDGE} L984 ${LEDGE} Z`} fill="#15191e" />
      <path d={`M962 ${LEDGE - 196} L930 ${LEDGE - 96} L940 ${LEDGE}`} stroke={INK} strokeWidth={2} fill="none" />
      <path d={`M962 ${LEDGE - 214} L962 ${LEDGE - 190} M880 ${LEDGE - 50} L826 ${LEDGE} M1050 ${LEDGE - 50} L1110 ${LEDGE}`} stroke="#8a8f96" strokeWidth={2.5} />
      <Glow at={[900, LEDGE - 90]} r={170} color="#ffb060" a={0.22 * fl} />
      {/* firewood, bedroll, a pot */}
      {[0, 1, 2, 3, 4, 5].map((i) => <g key={i}><circle cx={1128 + (i % 3) * 30 + (i > 2 ? 15 : 0)} cy={LEDGE - 14 - (i > 2 ? 26 : 0)} r={14} fill="#6b5843" stroke={INK} strokeWidth={2.5} /><circle cx={1128 + (i % 3) * 30 + (i > 2 ? 15 : 0)} cy={LEDGE - 14 - (i > 2 ? 26 : 0)} r={6} fill="none" stroke="#3d3226" strokeWidth={1.5} /></g>)}
      <rect x={742} y={LEDGE - 30} width={64} height={30} rx={15} fill="#59606a" stroke={INK} strokeWidth={2.5} /><path d={`M760 ${LEDGE - 30} l0 30 M788 ${LEDGE - 30} l0 30`} stroke="#8a6a3a" strokeWidth={4} />
    </g>
  );
};
/** the fire, its light, the kettle and the log seats (drawn over the people sitting behind it) */
export const CampFire: React.FC<{ f: number }> = ({ f }) => {
  const fl = 0.75 + 0.25 * noise1(f * 0.25, 9), X = 560, Y = LEDGE;
  return (
    <g>
      <LightPool cx={X} cy={Y + 6} rx={430} ry={34} color="#ffb060" a={0.55 * fl} />
      {/* log seats */}
      {[390, 690, 880].map((x, i) => <g key={i}><rect x={x - 56} y={Y - 44} width={112} height={44} rx={10} fill="#5f4e3b" stroke={INK} strokeWidth={3} /><ellipse cx={x + 52} cy={Y - 22} rx={9} ry={21} fill="#8a765c" stroke={INK} strokeWidth={2.5} /><path d={`M${x - 44} ${Y - 30} l70 2 M${x - 40} ${Y - 14} l78 -1`} stroke="#000" strokeWidth={1.5} opacity={0.3} /></g>)}
      {/* tripod + kettle */}
      <path d={`M${X - 62} ${Y} L${X} ${Y - 206} L${X + 62} ${Y}`} stroke="#3a3f46" strokeWidth={6} fill="none" strokeLinejoin="round" />
      <path d={`M${X} ${Y - 206} L${X} ${Y - 150}`} stroke="#777d85" strokeWidth={2.5} strokeDasharray="5 4" />
      <path d={`M${X - 26} ${Y - 140} q26 -26 52 0`} stroke="#2a2e33" strokeWidth={4} fill="none" />
      <ellipse cx={X} cy={Y - 122} rx={30} ry={22} fill="#23272c" stroke={INK} strokeWidth={3} /><path d={`M${X + 26} ${Y - 128} l22 -12 l2 6 l-20 14 Z`} fill="#23272c" stroke={INK} strokeWidth={2.5} />
      {[0, 1].map((i) => { const t = ((f * 0.03 + i * 0.5) % 1); return <path key={i} d={`M${X + 50} ${Y - 146 - t * 60} q${8 * Math.sin(t * 6 + i)} -14 0 -28`} stroke="#d8dde2" strokeWidth={4} opacity={0.4 * (1 - t)} fill="none" strokeLinecap="round" />; })}
      {/* the fire */}
      <Glow at={[X, Y - 50]} r={230} color="#ffa040" a={0.5 * fl} />
      <path d={`M${X - 66} ${Y - 4} L${X + 58} ${Y - 26} l6 14 L${X - 60} ${Y + 10} Z`} fill="#4a3a2a" stroke={INK} strokeWidth={2.5} /><path d={`M${X + 66} ${Y - 4} L${X - 58} ${Y - 26} l-6 14 L${X + 60} ${Y + 10} Z`} fill="#3d3024" stroke={INK} strokeWidth={2.5} />
      <Flame f={f} x={X} y={Y - 8} s={1} color="#ff6a1a" ph={1} /><Flame f={f + 7} x={X - 6} y={Y - 6} s={0.72} color="#ffb23a" ph={2} /><Flame f={f + 13} x={X + 4} y={Y - 4} s={0.42} color="#fff0b0" ph={5} />
      {Array.from({ length: 9 }, (_, i) => { const t = ((f * (0.018 + hash(i) * 0.012) + hash(i + 9)) % 1); return <circle key={i} cx={X + (hash(i + 3) - 0.5) * 70 + Math.sin(t * 9 + i) * 16} cy={Y - 60 - t * 300} r={2.6 * (1 - t) + 0.8} fill="#ffd27a" opacity={1 - t} />; })}
      {[-74, -44, -10, 26, 58, 80].map((dx, i) => <ellipse key={i} cx={X + dx} cy={Y + 4 + (i % 2) * 4} rx={15} ry={9} fill="#6a7078" stroke={INK} strokeWidth={2.5} />)}
      <rect x={330} y={Y - 62} width={16} height={18} rx={3} fill="#c9ccd0" stroke={INK} strokeWidth={2} />
    </g>
  );
};

// ---------------------------------------------------------------- the storm
export const StormSky: React.FC<{ flash: number }> = ({ flash }) => (
  <g>
    <rect x={-6000} y={-4000} width={14000} height={12000} fill="#151c25" />
    <rect x={-6000} y={-4000} width={14000} height={12000} fill="#9fb4d0" opacity={0.5 * flash} />
    <Hills y={1500} amp={220} color="#141a22" seed={5} peaks x={-2000} w={7000} h={3000} />
  </g>
);
export const Bolt: React.FC<{ x: number; a: number; seed: number }> = ({ x, a, seed }) => {
  if (a <= 0.02) return null;
  const r = rng(seed); let px = x, py = 150; const pts: V[] = [[px, py]];
  for (let i = 0; i < 9; i++) { px += (r() - 0.5) * 150; py += 70 + r() * 60; pts.push([px, py]); }
  return <g opacity={a}><path d={poly(...pts)} stroke="#cfe0ff" strokeWidth={16} opacity={0.35} fill="none" strokeLinejoin="round" /><path d={poly(...pts)} stroke="#ffffff" strokeWidth={5} fill="none" strokeLinejoin="round" /></g>;
};
/** rain in screen space: slanted streaks falling fast */
export const Rain: React.FC<{ f: number; a?: number; n?: number }> = ({ f, a = 0.5, n = 150 }) => (
  <g opacity={a} stroke="#c9d6e6" strokeLinecap="round">
    {Array.from({ length: n }, (_, i) => {
      const sp = 46 + hash(i) * 30, len = 30 + hash(i + 50) * 46;
      const y = ((hash(i + 7) * 2300 + f * sp) % 2300) - 190, x = ((hash(i + 13) * 1500 - y * 0.24 + 1500) % 1500) - 200;
      return <path key={i} d={`M${x} ${y} l${-len * 0.24} ${len}`} strokeWidth={1.4 + hash(i + 3) * 1.6} opacity={0.3 + hash(i + 5) * 0.6} />;
    })}
  </g>
);

// ---------------------------------------------------------------- the far side
/** pillars he crossed, seen from the far side (x < 0), then the meadow, the sea, the city and the sun */
export const FAR_PILLARS: V[] = Array.from({ length: 11 }, (_, i) => [-170 - i * 118, GY + 30 + (hash(i * 3 + 1) - 0.5) * 40] as V);
export const GoldSet: React.FC<{ f: number; thin: number; chain?: number }> = ({ f, thin, chain = 0 }) => {
  const lit = (i: number) => clamp((chain * (FAR_PILLARS.length + 3) - i) / 3);
  const sun: V = [640, HZ - 46];
  const r = rng(77);
  return (
    <g>
      <rect x={-8000} y={-5000} width={18000} height={5000 + HZ + 30} fill="url(#lp-sky4)" />
      <Glow at={sun} r={900} color="#ffe2a0" a={0.85} />
      <Rays f={f} at={sun} n={14} len={2400} a={0.42} color="#fff0c0" speed={0.05} width={10} />
      <circle cx={sun[0]} cy={sun[1]} r={128} fill="#fff6dc" />
      {[[-700, 420, 1.5], [120, 300, 1.1], [1100, 520, 1.3], [1900, 380, 1.6]].map(([x, y, s], i) => <g key={i} opacity={0.85}><ellipse cx={x + f * 0.12} cy={y} rx={210 * s} ry={34 * s} fill="#ffcf8a" /><ellipse cx={x + 60 + f * 0.12} cy={y - 20} rx={130 * s} ry={28 * s} fill="#ffe2b0" /></g>)}
      {[0, 1, 2].map((i) => { const bx = 300 + i * 170 + f * (0.7 + i * 0.2), by = 620 + i * 46 + Math.sin(f * 0.07 + i) * 8, fl = Math.sin(f * 0.5 + i * 2) * 9; return <path key={i} d={`M${bx - 18} ${by - fl} Q${bx - 8} ${by - 6} ${bx} ${by} Q${bx + 8} ${by - 6} ${bx + 18} ${by - fl}`} stroke="#2a2f36" strokeWidth={3.5} fill="none" strokeLinecap="round" />; })}
      {/* the sea and the city on its shore */}
      <rect x={-8000} y={HZ} width={18000} height={150} fill="url(#lp-sea)" />
      {Array.from({ length: 46 }, (_, i) => { const y = HZ + 8 + hash(i) * 120, w = 16 + hash(i + 4) * 60 * (0.4 + (y - HZ) / 120), x = sun[0] + (hash(i + 8) - 0.5) * (120 + (y - HZ) * 5); return <rect key={i} x={x - w / 2} y={y} width={w} height={3.5} rx={2} fill="#fffbe6" opacity={0.35 + 0.6 * Math.abs(Math.sin(f * 0.16 + i * 1.7))} />; })}
      <g>
        {Array.from({ length: 30 }, (_, i) => {
          const x = 800 + i * 30 + r() * 8, h = 28 + r() * 120 * (0.5 + 0.5 * Math.sin(i * 0.35)), w = 20 + r() * 14;
          return <g key={i}><rect x={x} y={HZ + 6 - h} width={w} height={h} fill="#6a4a26" />{Array.from({ length: Math.floor(h / 20) }, (_, k) => <rect key={k} x={x + 4 + ((i + k) % 2) * 8} y={HZ - h + 14 + k * 20} width={5} height={7} fill="#ffe9a8" opacity={0.5 + 0.5 * hash(i * 7 + k)} />)}</g>;
        })}
        <rect x={1150} y={HZ - 210} width={12} height={216} fill="#6a4a26" /><path d={`M1156 ${HZ - 210} l0 -46`} stroke="#6a4a26" strokeWidth={3} />
      </g>
      <Hills y={HZ + 80} amp={46} color="#8f7f3a" seed={3} x={-3000} w={9000} h={900} />
      <Hills y={HZ + 150} amp={60} color="#6f7f38" seed={8} x={-3000} w={9000} h={900} />
      {/* the canyon of fog he came out of, the pillars inside it, the far cliff with one small figure still standing there */}
      <rect x={-8000} y={GY + 40} width={8000} height={3000} fill="#3a4048" />
      <path d={`M-1700 ${GY + 10} L-1450 ${GY + 10} L-1434 ${GY + 60} L-1480 ${GY + 3000} L-1700 ${GY + 3000} Z`} fill="#2b3037" />
      <rect x={-4200} y={GY + 4} width={2760} height={3000} fill="#2b3037" /><rect x={-4200} y={GY} width={2756} height={14} fill="#7d8656" />
      <g transform={`translate(-1500 ${GY + 2}) scale(0.5)`}><circle cx={0} cy={-330} r={30} fill="#7a7f85" /><path d="M0 -300 L0 -170 M0 -170 L-16 0 M0 -170 L16 0 M0 -280 L-20 -170 M0 -280 L22 -176" stroke="#7a7f85" strokeWidth={17} strokeLinecap="round" fill="none" /></g>
      {FAR_PILLARS.map((p, i) => <Pillar key={i} x={p[0]} top={p[1]} w={62} seed={20 + i} depth={2400} warm={0.4 + 0.6 * lit(i)} />)}
      {FAR_PILLARS.map((p, i) => lit(i) > 0.02 && <g key={i}><Glow at={[p[0], p[1] + 4]} r={70 + 50 * (1 - lit(i))} color="#ffd27a" a={0.9 * lit(i)} /><ellipse cx={p[0]} cy={p[1] + 4} rx={34} ry={8} fill="#fff3c8" opacity={lit(i)} /></g>)}
      <Glow at={[FAR_PILLARS[5][0] - 90, GY + 10]} r={150} color="#ff9a3a" a={0.5 * thin} />
      {/* the meadow */}
      <path d={`M-30 ${GY - 4} Q-40 ${GY + 20} -22 ${GY + 70} L-70 ${GY + 600} L-46 ${GY + 3000} L8000 ${GY + 3000} L8000 ${GY + 40} Q3000 ${GY - 20} 900 ${GY + 4} Q400 ${GY - 6} -30 ${GY - 4} Z`} fill="url(#lp-meadow)" stroke={INK} strokeWidth={3} />
      <path d={`M-28 ${GY - 2} Q400 ${GY - 6} 900 ${GY + 4} Q3000 ${GY - 20} 8000 ${GY + 40}`} stroke="#ffe9a0" strokeWidth={7} opacity={0.75} fill="none" />
      {[[760, 0.42], [1010, 0.6], [1500, 0.5], [1900, 0.7]].map(([x, s], i) => <Tree key={i} x={x} y={GY + 2} s={s} f={f + i * 20} leaf="#7f9a3e" />)}
      <GrassTufts x={-20} y={GY + 2} w={2600} n={130} seed={6} color="#b9c45a" f={f} h={30} />
      {Array.from({ length: 34 }, (_, i) => { const x = 30 + hash(i * 5) * 2300, y = GY + 10 + hash(i * 5 + 2) * 150; return <g key={i}><path d={`M${x} ${y} l0 -16`} stroke="#4f6a26" strokeWidth={2.5} /><circle cx={x} cy={y - 19} r={5} fill={i % 3 ? "#fff3c9" : "#ffd35a"} stroke={INK} strokeWidth={1.5} /></g>; })}
      {/* the fog bank he burst through */}
      <g opacity={lerp(0.97, 0.22, thin)}>
        <rect x={-8000} y={GY - 700} width={7990} height={4000} fill="url(#lp-bank)" />
        {Array.from({ length: 30 }, (_, i) => <ellipse key={i} cx={-8 - hash(i + 2) * 60 - i * 240 * (i > 9 ? 1 : 0) + Math.sin(f * 0.03 + i) * 10} cy={i > 9 ? GY - 700 + Math.sin(i * 1.7) * 40 : GY - 720 + i * 96} rx={i > 9 ? 190 : 120 + hash(i) * 70} ry={i > 9 ? 90 : 84} fill={i > 9 ? "#e7e2d6" : "#fff2d2"} />)}
      </g>
    </g>
  );
};
