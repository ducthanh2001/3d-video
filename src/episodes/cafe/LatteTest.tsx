// Readability test for the long-form café film (16:9): can a stick-figure film show "your first latte heart looks like a potato"?
// One frame per shot: 0 = wide (who, where, what the goal is), 1 = top-down insert (the potato vs the dashed target heart),
// 2 = medium reaction (body language only, no face), 3 = the same insert months later (the heart fills the target, gold).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { KitDefs, Hero, LOOK_GREY, WallClock, EMOTE, BONE, HIP_H } from "../../kit";
import type { Pose } from "../../kit";

const W = 1920, H = 1080, GOLD = "#f2b640", INK = "#0b0b0d";
const COFFEE = "#4a3426", CREMA = "#8a6446", FOAM = "#f3ece2";
const AR = BONE.uArm + BONE.fArm;

/** a heart centred on (0,0), width ~2r */
const heartPath = (r: number) =>
  `M0 ${r * 0.95} C${-r * 0.2} ${r * 0.75} ${-r * 1.05} ${r * 0.25} ${-r * 1.0} ${-r * 0.3} C${-r * 0.95} ${-r * 0.85} ${-r * 0.25} ${-r * 1.0} 0 ${-r * 0.45} C${r * 0.25} ${-r * 1.0} ${r * 0.95} ${-r * 0.85} ${r * 1.0} ${-r * 0.3} C${r * 1.05} ${r * 0.25} ${r * 0.2} ${r * 0.75} 0 ${r * 0.95} Z`;
/** the lumpy first try: a potato */
const potatoPath = (r: number) =>
  `M${-r * 0.9} ${-r * 0.1} C${-r * 0.95} ${-r * 0.55} ${-r * 0.35} ${-r * 0.7} ${r * 0.05} ${-r * 0.55} C${r * 0.45} ${-r * 0.75} ${r * 0.95} ${-r * 0.45} ${r * 0.85} ${r * 0.05} C${r * 0.8} ${r * 0.5} ${r * 0.3} ${r * 0.62} ${-r * 0.15} ${r * 0.5} C${-r * 0.55} ${r * 0.62} ${-r * 0.85} ${r * 0.35} ${-r * 0.9} ${-r * 0.1} Z`;

/** top-down cup on a saucer, radius r of the coffee surface */
const CupTop: React.FC<{ r: number; art: "potato" | "heart"; target?: boolean; glow?: boolean }> = ({ r, art, target, glow }) => (
  <g>
    <ellipse cx={r * 0.1} cy={r * 0.18} rx={r * 1.75} ry={r * 1.7} fill="#000" opacity={0.45} filter="url(#k-blur30)" />
    <circle r={r * 1.62} fill="#dcdcd8" stroke={INK} strokeWidth={6} />
    <circle r={r * 1.32} fill="none" stroke="#b8b8b2" strokeWidth={4} />
    {/* handle */}
    <rect x={r * 1.12} y={-r * 0.16} width={r * 0.55} height={r * 0.32} rx={r * 0.16} fill="#f2f2ee" stroke={INK} strokeWidth={6} />
    <circle r={r * 1.14} fill="#f6f6f2" stroke={INK} strokeWidth={6} />
    <circle r={r} fill={COFFEE} />
    <circle r={r} fill="url(#lt-crema)" />
    {glow && <path d={heartPath(r * 0.62)} transform={`translate(0 ${r * 0.02})`} fill={GOLD} opacity={0.5} filter="url(#k-blur30)" />}
    {art === "heart" ? (
      <g transform={`translate(0 ${r * 0.02})`}>
        <path d={heartPath(r * 0.6)} fill={FOAM} />
        <path d={`M0 ${-r * 0.27} L0 ${r * 0.57}`} stroke={CREMA} strokeWidth={r * 0.035} opacity={0.6} />
      </g>
    ) : (
      <g transform={`translate(${r * 0.04} ${r * 0.06}) rotate(-12)`}>
        <path d={potatoPath(r * 0.62)} fill={FOAM} />
        {[[-0.25, -0.12], [0.18, 0.08], [0.32, -0.22], [-0.05, 0.25]].map(([a, b], i) => <circle key={i} cx={a * r} cy={b * r} r={r * 0.035} fill={CREMA} opacity={0.75} />)}
      </g>
    )}
    {target && <path d={heartPath(r * 0.6)} transform={`translate(0 ${r * 0.02})`} fill="none" stroke={GOLD} strokeWidth={7} strokeDasharray="22 16" opacity={0.95} />}
    <circle r={r} fill="none" stroke="#000" strokeWidth={r * 0.06} opacity={0.18} />
  </g>
);

/** espresso machine, side view, base at (x, y) */
const Machine: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-150} y={-250} width={300} height={250} rx={18} fill="#2a2b31" stroke={INK} strokeWidth={6} />
    <rect x={-150} y={-250} width={300} height={56} rx={18} fill="#3c3e46" stroke={INK} strokeWidth={6} />
    <rect x={-120} y={-150} width={70} height={46} rx={8} fill="#55575f" stroke={INK} strokeWidth={5} />
    <rect x={40} y={-150} width={70} height={46} rx={8} fill="#55575f" stroke={INK} strokeWidth={5} />
    <path d="M150 -180 L200 -180 L215 -90" stroke="#9a9ca4" strokeWidth={10} fill="none" strokeLinecap="round" />
    <circle cx={0} cy={-222} r={14} fill={GOLD} opacity={0.8} />
    <rect x={-160} y={-12} width={320} height={16} rx={6} fill="#444650" />
  </g>
);

/** menu board on the wall with the goal: a perfect heart latte drawn on it */
const MenuBoard: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-210} y={-150} width={420} height={300} rx={10} fill="#141518" stroke="#5a5a5a" strokeWidth={8} />
    {[0, 1, 2].map((i) => <rect key={i} x={-180} y={-110 + i * 44} width={140 - i * 20} height={12} rx={6} fill="#6a6a6a" />)}
    <g transform="translate(95 10)">
      <circle r={86} fill="#efefea" />
      <circle r={70} fill={COFFEE} />
      <path d={heartPath(42)} fill={FOAM} />
    </g>
    <text x={-180} y={110} fill="#bdbdbd" fontFamily='"Arial Narrow", sans-serif' fontSize={34} fontWeight={700} letterSpacing={2}>LATTE</text>
  </g>
);

const Room: React.FC = () => (
  <g>
    <rect width={W} height={H} fill="#1c1d21" />
    <rect y={0} width={W} height={760} fill="url(#lt-wall)" />
    <rect y={760} width={W} height={H - 760} fill="#141417" />
    <ellipse cx={960} cy={120} rx={700} ry={260} fill="#fff" opacity={0.06} filter="url(#k-blur30)" />
  </g>
);

const pourPose: Pose = { hip: [0, -HIP_H], lean: 10, head: 26, hN: [86, 26], hF: [70, 44], fN: [16, 0], fF: [-16, 0], elbow: 1 };
const womanPose: Pose = { hip: [0, -HIP_H], lean: -2, head: 10, hN: [14, AR - 12], hF: [-10, AR - 12], fN: [14, 0], fF: [-14, 0] };

const Label: React.FC<{ x: number; y: number; s: string }> = ({ x, y, s }) => (
  <text x={x} y={y} textAnchor="middle" fill="#fff" fontFamily='Impact, "Arial Narrow", sans-serif' fontSize={40} letterSpacing={3} stroke="#000" strokeWidth={6} paintOrder="stroke">{s}</text>
);

const Wide: React.FC = () => (
  <g>
    <Room />
    <MenuBoard x={480} y={300} />
    <WallClock x={1500} y={230} r={80} h={6} m={10} />
    {/* YOU behind the counter, pouring (counter hides the legs) */}
    <Hero x={1010} y={1000} pose={pourPose} hold={(j) => (
      <g>
        <path d={`M${j.wN[0] - 10} ${j.wN[1] - 18} l40 0 l-6 54 l-30 0 z`} fill="#c9c9c9" stroke={INK} strokeWidth={4} />
        <path d={`M${j.wN[0] + 30} ${j.wN[1] - 14} l18 -8`} stroke="#c9c9c9" strokeWidth={6} strokeLinecap="round" />
      </g>
    )} />
    <Machine x={720} y={800} />
    <rect x={250} y={800} width={1180} height={34} fill="#3a3b42" stroke={INK} strokeWidth={5} />
    <rect x={270} y={834} width={1140} height={260} fill="#232429" />
    <Label x={1010} y={575} s="YOU" />
    {/* the cup on the counter */}
    <g transform="translate(1125 800)"><path d="M-30 -48 L30 -48 L24 0 L-24 0 Z" fill="#f2f2ee" stroke={INK} strokeWidth={4} /></g>
    {/* 6:10 woman on the customer side, grey, watching */}
    <Hero x={1640} y={1050} s={1.05} pose={womanPose} flip look={LOOK_GREY} behind={(j) => (
      <path d={`M${j.sh[0] - 26} ${j.sh[1]} L${j.hip[0] - 46} ${j.hip[1] + 120} L${j.hip[0] + 40} ${j.hip[1] + 120} L${j.sh[0] + 22} ${j.sh[1]} Z`} fill="#6c6c6c" stroke={INK} strokeWidth={4} />
    )} />
  </g>
);

const Insert: React.FC<{ win?: boolean }> = ({ win }) => (
  <g>
    <rect width={W} height={H} fill="#2b2620" />
    <rect width={W} height={H} fill="url(#lt-wood)" opacity={0.5} />
    <ellipse cx={900} cy={420} rx={900} ry={520} fill="#fff" opacity={0.07} filter="url(#k-blur30)" />
    <g transform="translate(960 560)"><CupTop r={300} art={win ? "heart" : "potato"} target glow={win} /></g>
    {!win && (
      // the pitcher entering from the top edge, a thin stream into the cup
      <g>
        <path d="M1010 0 L1010 120 Q1010 150 1040 150 L1150 150 Q1180 150 1180 120 L1180 0 Z" fill="#c7c7c7" stroke={INK} strokeWidth={6} />
        <path d="M1010 140 Q1000 200 990 300" stroke={FOAM} strokeWidth={10} fill="none" strokeLinecap="round" opacity={0.9} />
      </g>
    )}
  </g>
);

const Reaction: React.FC = () => (
  <g>
    <Room />
    <MenuBoard x={420} y={330} />
    {/* YOU, bigger, slumped, holding the cup out and looking down at it */}
    <Hero x={980} y={1200} s={1.6} pose={{ ...EMOTE.slump(), hN: [70, 60], hF: [56, 70] }} hold={(j) => (
      <path d={`M${j.wN[0] - 6} ${j.wN[1] - 40} l52 0 l-6 46 l-40 0 z`} fill="#f2f2ee" stroke={INK} strokeWidth={5} />
    )} />
    <rect x={0} y={930} width={W} height={34} fill="#3a3b42" stroke={INK} strokeWidth={5} />
    <rect x={0} y={964} width={W} height={200} fill="#232429" />
    <Label x={980} y={500} s="YOU" />
    {/* the woman, near the camera on the customer side, soft and dark, head tilted */}
    <g opacity={0.75}><Hero x={1700} y={1380} s={1.9} flip look={LOOK_GREY} pose={{ ...womanPose, head: 26 }} /></g>
  </g>
);

export const LatteTest: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <KitDefs />
        <defs>
          <radialGradient id="lt-crema" cx="45%" cy="40%" r="65%"><stop offset="0%" stopColor={CREMA} stopOpacity={0.55} /><stop offset="100%" stopColor={COFFEE} stopOpacity={0} /></radialGradient>
          <linearGradient id="lt-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3a3b40" /><stop offset="100%" stopColor="#24252a" /></linearGradient>
          <pattern id="lt-wood" width="420" height="90" patternUnits="userSpaceOnUse"><rect width="420" height="90" fill="#3a3128" /><path d="M0 88 L420 88" stroke="#1d1813" strokeWidth={4} /><path d="M30 40 Q140 30 260 44 T420 38" stroke="#2c241c" strokeWidth={3} fill="none" /></pattern>
          <radialGradient id="lt-vig" cx="50%" cy="50%" r="70%"><stop offset="55%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.7} /></radialGradient>
        </defs>
        {f === 0 ? <Wide /> : f === 1 ? <Insert /> : f === 2 ? <Reaction /> : <Insert win />}
        <rect width={W} height={H} fill="url(#lt-vig)" />
      </svg>
    </AbsoluteFill>
  );
};
