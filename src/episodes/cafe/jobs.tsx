// The thousand jobs, drawn so a viewer gets each one at a glance: cooks at their stations, the delivery scooter with the SHIP box,
// the doorstep tip, the couch carried up with sweat flying, dozing in the kitchen corner and on the bus (z z z), the baker who gives
// half his spot, the scooter crash and the repair bill. Shots here replace the older ones that start on the same frame (Film.tsx).
import React from "react";
import { clamp, lerp, hash, Hero, POSES, EMOTE, mixPose, STRIDE, LOOK_GREY } from "../../kit";
import type { Pose, Joints } from "../../kit";
import { Cam, Bubble, Thread, Glow, Rain, Tag, GOLD, RED, INK, FONT, HAND, sm, greyLook } from "./draw";
import { Street, Kitchen, Stairwell, STAIR, Bus, Market, AptKitchen, SkyBg, Stars, Note } from "./sets";
import { Couch, Jar, CoffeeCart, Keys } from "./props";
import { You, walkPose, apronOnShoulder, apronWorn, apronTie, chefHat, braceOn, carryUp, sleepSit, APRON, APRON_D } from "./people";
import type { Shot } from "./shots1";
import { BakeryStall } from "./details";
export { BakeryStall };
import { S, E, WW } from "./timing";

const L = (i: number, w: string) => WW(i, w) - S(i);
const AR = 142;

// ---------------------------------------------------------------- small effects
/** z z z rising from a sleeping head */
export const Zzz: React.FC<{ x: number; y: number; t: number; s?: number }> = ({ x, y, t, s = 1 }) => (
  <g>{[0, 1, 2].map((k) => {
    const p = ((t * 0.018 + k / 3) % 1);
    return <text key={k} x={x + p * 70 * s + Math.sin(p * 6 + k) * 10 * s} y={y - p * 170 * s} fontFamily={FONT} fontSize={(26 + p * 40) * s} fill="#fff" stroke={INK} strokeWidth={5 * s} paintOrder="stroke" opacity={Math.sin(p * Math.PI)}>z</text>;
  })}</g>
);
/** sweat drops flying off a head */
export const Sweat: React.FC<{ x: number; y: number; t: number; s?: number; n?: number }> = ({ x, y, t, s = 1, n = 4 }) => (
  <g>{Array.from({ length: n }, (_, k) => {
    const p = ((t * 0.035 + k / n) % 1), side = k % 2 ? 1 : -1;
    const dx = side * (20 + p * 70) * s, dy = (-30 + p * p * 140 - p * 60) * s;
    return <path key={k} transform={`translate(${x + dx} ${y + dy}) scale(${s})`} d="M0 -12 Q8 0 0 8 Q-8 0 0 -12 Z" fill="#cfe8ff" stroke={INK} strokeWidth={2} opacity={1 - p} />;
  })}</g>
);
/** gold "+$" pop over a hand-off */
const Plus: React.FC<{ x: number; y: number; t: number; t0: number; text: string; c?: string }> = ({ x, y, t, t0, text, c = GOLD }) => t < t0 ? null : (
  <g opacity={sm(t0, t0 + 6, t)} transform={`translate(${x} ${y - sm(t0, t0 + 30, t, "out") * 40})`}><Tag x={0} y={0} s={text} size={70} c={c} /></g>
);
const Cash: React.FC<{ x: number; y: number; r?: number }> = ({ x, y, r = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}><rect x={-26} y={-12} width={52} height={24} rx={3} fill="#93ad7d" stroke="#4c6340" strokeWidth={3} /><circle r={7} fill="none" stroke="#4c6340" strokeWidth={2} /></g>
);
/** delivery helmet on a head */
export const helmet = (j: Joints) => (
  <g transform={`translate(${j.head[0]} ${j.head[1]})`}>
    <path d="M-36 6 Q-38 -40 0 -42 Q38 -40 38 4 L20 8 L20 -6 L-30 -6 Z" fill="#3a4250" stroke={INK} strokeWidth={4} />
    <path d="M16 -10 L40 -4 L36 12 L14 8 Z" fill="#8fc0ff" opacity={0.55} stroke={INK} strokeWidth={3} />
  </g>
);

// ---------------------------------------------------------------- the delivery scooter, side view, facing right, ground at 0
export const Scooter: React.FC<{ a: number; broken?: boolean; lights?: boolean }> = ({ a, broken, lights = true }) => {
  const wheel = (cx: number) => (
    <g transform={`translate(${cx} -34)`}>
      <circle r={34} fill="#141519" stroke={INK} strokeWidth={4} />
      <circle r={18} fill="#8a8e96" stroke={INK} strokeWidth={3} />
      {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={0} y1={0} x2={0} y2={-16} stroke={INK} strokeWidth={3} transform={`rotate(${a + i * 72})`} />)}
    </g>
  );
  return (
    <g>
      {lights && <path d="M120 -170 L420 -230 L420 -60 Z" fill="#fff1cf" opacity={0.12} />}
      {wheel(-118)}{wheel(124)}
      {/* rear body, seat, floorboard, front shield, fork, handlebar */}
      <path d="M-178 -70 Q-190 -130 -120 -138 L10 -138 Q34 -136 30 -100 L28 -60 L-160 -60 Z" fill="#4a5a72" stroke={INK} strokeWidth={5} />
      <path d="M-160 -150 Q-150 -168 -60 -164 L4 -160 Q14 -150 4 -138 L-150 -138 Z" fill="#1d1f24" stroke={INK} strokeWidth={4} />
      <rect x={-20} y={-66} width={110} height={16} rx={6} fill="#2b2c31" stroke={INK} strokeWidth={3} />
      <path d={broken ? "M78 -60 L96 -150 L84 -196 L120 -200 L132 -150 L120 -60 Z" : "M80 -60 L96 -150 L92 -200 L124 -204 L134 -150 L122 -60 Z"} fill="#4a5a72" stroke={INK} strokeWidth={5} />
      {broken && <path d="M96 -170 L110 -150 L104 -128 M112 -186 L126 -170" stroke="#d9d6cf" strokeWidth={3} fill="none" />}
      <path d="M118 -80 L124 -34" stroke="#2b2c31" strokeWidth={10} />
      <path d="M104 -200 L96 -232 L70 -236" stroke="#2b2c31" strokeWidth={9} fill="none" strokeLinecap="round" />
      {!broken && <g><line x1={100} y1={-226} x2={112} y2={-262} stroke="#2b2c31" strokeWidth={4} /><rect x={104} y={-280} width={24} height={16} rx={6} fill="#9aa3b5" stroke={INK} strokeWidth={3} /></g>}
      <rect x={124} y={-180} width={16} height={22} rx={6} fill={lights && !broken ? "#fff1cf" : "#666"} stroke={INK} strokeWidth={3} />
      <rect x={-188} y={-112} width={12} height={16} rx={4} fill={RED} opacity={0.8} />
      {/* the delivery box on the rack: SHIP */}
      <rect x={-196} y={-152} width={140} height={10} fill="#2b2c31" />
      <g transform={broken ? "translate(-60 40) rotate(28)" : undefined}>
        <rect x={-236} y={-292} width={170} height={142} rx={10} fill="#e9a23a" stroke={INK} strokeWidth={5} />
        <rect x={-236} y={-292} width={170} height={24} rx={8} fill="#c9842a" stroke={INK} strokeWidth={4} />
        <text x={-151} y={-196} textAnchor="middle" fontFamily={FONT} fontSize={54} letterSpacing={3} fill={INK}>SHIP</text>
        <rect x={-226} y={-176} width={150} height={8} fill="#c9842a" />
      </g>
    </g>
  );
};
/** riding the scooter (root = ground under the seat); drowsy 0..1 drops the head and the hands slip */
export const scooterPose = (drowsy = 0, bump = 0): Pose => ({ hip: [-70, -168 + bump], lean: 14 + drowsy * 10, head: 4 + drowsy * 50, hN: [126 - drowsy * 20, 30 + drowsy * 30], hF: [120, 36], elbow: 1, fN: [10, -60], fF: [-6, -60] });

export const BAKER_LOOK = { ...LOOK_GREY, body: "#c9c9c9", far: "#8a8a8a" };
export const bakerHold = (j: Joints) => <g>{chefHat(j)}{apronWorn(j)}</g>;

// ---------------------------------------------------------------- queues that walk in (no popping)
/** customers arrive one by one (walking in from the side), then wait in line. nAt(t) = how many have joined by frame t */
export const WalkInQueue: React.FC<{ t: number; nAt: (t: number) => number; x0: number; seed: number; ground: number; s?: number; dir?: 1 | -1; hold?: (i: number) => ((j: Joints) => React.ReactNode) | undefined }> = ({ t, nAt, x0, seed, ground, s = 0.95, dir = 1, hold }) => {
  const nMax = Math.floor(nAt(t) + 0.999);
  const people = Array.from({ length: Math.max(0, nMax) }, (_, i) => {
    let ta = -1e9;
    if (nAt(0) <= i) { for (let k = 0; k <= t; k += 2) if (nAt(k) > i) { ta = k; break; } }
    const walkF = 70, sp = 5;
    const left = Math.max(0, ta + walkF - t);
    const slot = x0 + dir * i * 96;
    const x = slot + dir * left * sp;
    const sc = s * (0.95 + hash(seed + i * 3) * 0.1);
    const g = 120 + Math.round(hash(seed + i) * 70);
    const pose: Pose = left > 0 ? walkPose((left * sp) / (2 * STRIDE * 0.9 * sc), { energy: 0.9 }) : { ...POSES.idle(t + i * 13), head: 4 };
    return { i, x, sc, g, pose, a: clamp((t - ta) / 8) };
  });
  return <g>{people.sort((p, q) => q.i - p.i).map((p) => <g key={p.i} opacity={p.a}><Hero x={p.x} y={ground + (p.i % 2) * 6} s={p.sc} flip={dir > 0} look={{ ...LOOK_GREY, body: `rgb(${p.g},${p.g},${p.g})` }} pose={p.pose} hold={hold?.(p.i)} shadow={0.25} /></g>)}</g>;
};

// ---------------------------------------------------------------- cooks at their stations
const grillCook = (t: number): Pose => { const k = Math.max(0, Math.sin(t * 0.22)); return { hip: [0, -188], lean: 14, head: 18, hN: [96, 20 - k * 50], hF: [70, 46], elbow: 1, fN: [20, 0], fF: [-20, 0] }; };
const chopCook = (t: number): Pose => { const k = Math.abs(Math.sin(t * 0.55)); return { hip: [0, -188], lean: 16, head: 24, hN: [94, 34 - k * 40], hF: [84, 52], elbow: 1, fN: [18, 0], fF: [-18, 0] }; };
const Cooks: React.FC<{ t: number }> = ({ t }) => {
  const flip = Math.max(0, Math.sin(t * 0.22));
  const chop = Math.abs(Math.sin(t * 0.55));
  return (
    <g>
      {/* grill cook at the flames (left), turning patties */}
      <Hero x={230} y={1040} s={1.35} flip look={LOOK_GREY} pose={grillCook(t)} hold={(j) => <g>{chefHat(j)}{apronWorn(j)}<line x1={j.wN[0]} y1={j.wN[1]} x2={j.wN[0] + 50} y2={j.wN[1] + 14} stroke="#a9adb4" strokeWidth={7} /></g>} />
      {[0, 1, 2].map((i) => <ellipse key={i} cx={-20 - i * 110} cy={584 - (i === 0 ? flip * 40 : 0)} rx={34} ry={(i === 0 ? Math.abs(Math.cos(flip * Math.PI)) : 1) * 10 + 2} fill="#6b3f26" stroke={INK} strokeWidth={3} />)}
      {/* prep cook chopping at the board (right) */}
      <rect x={1610} y={626} width={190} height={16} rx={4} fill="#b98a5a" stroke={INK} strokeWidth={3} />
      {Array.from({ length: 6 }, (_, i) => <circle key={i} cx={1640 + i * 12} cy={620} r={7} fill={i % 2 ? "#6b8a4a" : "#a85a4a"} stroke={INK} strokeWidth={1.5} />)}
      <circle cx={1750} cy={614} r={16} fill="#6b8a4a" stroke={INK} strokeWidth={3} />
      <Hero x={1520} y={1040} s={1.35} look={LOOK_GREY} pose={chopCook(t)} hold={(j) => <g>{chefHat(j)}{apronWorn(j)}<path d={`M${j.wN[0]} ${j.wN[1]} l46 ${6 + chop * 4} l4 -12 z`} fill="#d9d9d9" stroke={INK} strokeWidth={2} /></g>} />
    </g>
  );
};

/** a tidy apartment hallway with an open, lit door (the delivery doorstep / the couch customer) */
const Doorway: React.FC<{ num: string; couch?: boolean }> = ({ num, couch }) => (
  <g>
    <rect x={-400} y={-400} width={2800} height={2000} fill="#2c2b2e" />
    {Array.from({ length: 30 }, (_, i) => <rect key={i} x={-400 + i * 100} y={-400} width={3} height={1400} fill="#333236" />)}
    <rect x={-400} y={1000} width={2800} height={500} fill="#3a2f26" />
    {Array.from({ length: 24 }, (_, i) => <rect key={i} x={-400 + i * 130} y={1000} width={3} height={500} fill="#2c241c" />)}
    <rect x={-400} y={960} width={2800} height={40} fill="#232226" />
    {/* the door: frame, open door leaf, warm room inside */}
    <rect x={1060} y={360} width={360} height={640} fill="#f2c98a" opacity={0.85} />
    <rect x={1060} y={360} width={360} height={640} fill="url(#cf-winlight)" />
    {couch && <g transform="translate(1300 1000) scale(0.8)"><Couch w={380} /></g>}
    <rect x={1080} y={480} width={120} height={150} fill="#d9b37a" opacity={0.6} />
    <path d="M1420 360 L1520 330 L1520 1030 L1420 1000 Z" fill="#5a4636" stroke={INK} strokeWidth={5} />
    <circle cx={1500} cy={690} r={9} fill="#c9a35a" />
    <rect x={1050} y={350} width={380} height={660} fill="none" stroke="#1d1a17" strokeWidth={20} />
    <rect x={1190} y={290} width={100} height={46} rx={6} fill="#c9a35a" stroke={INK} strokeWidth={3} /><text x={1240} y={325} textAnchor="middle" fontFamily={FONT} fontSize={32} fill={INK}>{num}</text>
    <path d="M1060 1000 L1420 1000 L1520 1040 L960 1040 Z" fill="#f2c98a" opacity={0.25} />
    <rect x={1080} y={1000} width={300} height={22} rx={6} fill="#6b5a48" />
    {/* wall sconce, a shoe rack */}
    <rect x={820} y={420} width={30} height={50} rx={8} fill="#fff1cf" /><circle cx={835} cy={440} r={90} fill="#ffe4b0" opacity={0.25} filter="url(#k-blur30)" />
    <rect x={1560} y={880} width={180} height={120} fill="#3a3128" stroke={INK} strokeWidth={4} />
    {[0, 1, 2].map((k) => <path key={k} d={`M${1580 + k * 54} 870 q20 -24 46 0 z`} fill="#222" />)}
  </g>
);

/** the repair shop: tools on a pegboard, the scooter up on a stand, the mechanic */
const RepairShop: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={-400} y={-400} width={2800} height={2000} fill="#2a2b2f" />
    <rect x={-400} y={-400} width={2800} height={1400} fill="url(#cf-wall)" />
    {/* pegboard of tools */}
    <rect x={160} y={180} width={640} height={360} fill="#4a3f34" stroke={INK} strokeWidth={5} />
    {Array.from({ length: 11 }, (_, c) => Array.from({ length: 6 }, (_, r) => <circle key={`${c}-${r}`} cx={190 + c * 56} cy={210 + r * 56} r={4} fill="#2a241c" />)).flat()}
    {[0, 1, 2, 3, 4, 5].map((i) => <g key={i} transform={`translate(${230 + i * 100} 250)`}>{i % 2 ? <g><rect x={-8} y={0} width={16} height={150} rx={6} fill="#a9adb4" stroke={INK} strokeWidth={3} /><path d="M-22 -4 a22 22 0 1 1 44 0 l-12 0 l0 14 l-20 0 l0 -14 z" fill="#a9adb4" stroke={INK} strokeWidth={3} /></g> : <g><rect x={-10} y={0} width={20} height={110} rx={4} fill="#8a3a2e" stroke={INK} strokeWidth={3} /><rect x={-5} y={110} width={10} height={70} fill="#a9adb4" /></g>}</g>)}
    {/* stacked tyres + a waiting scooter + workbench lamp */}
    {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={1880} cy={990 - i * 46} rx={110} ry={30} fill="#141519" stroke="#3a3c43" strokeWidth={8} />)}
    <g transform="translate(-120 1000) scale(0.9)"><Scooter a={0} lights={false} /></g>
    <path d="M900 120 L1000 220" stroke="#2b2c31" strokeWidth={6} /><path d="M970 210 L1050 240 L1030 270 L950 240 Z" fill="#2b2c31" /><circle cx={1010} cy={270} r={160} fill="#ffe4b0" opacity={0.18} filter="url(#k-blur30)" />
    {/* the sign */}
    <rect x={1080} y={110} width={700} height={120} rx={8} fill="#1d1f24" stroke="#c9a35a" strokeWidth={5} />
    <text x={1470} y={192} textAnchor="middle" fontFamily={FONT} fontSize={62} letterSpacing={6} fill="#f2d79a">SCOOTER REPAIR</text>
    <g transform="translate(1150 170) rotate(-30)"><rect x={-6} y={-30} width={12} height={60} fill="#f2d79a" /><path d="M-16 -36 a16 16 0 1 1 32 0 l-9 0 l0 10 l-14 0 l0 -10 z" fill="#f2d79a" /></g>
    {/* the open garage door frame */}
    <rect x={-400} y={-400} width={300} height={1500} fill="#1a1b1f" /><rect x={2100} y={-400} width={300} height={1500} fill="#1a1b1f" />
    <rect x={-400} y={-400} width={2800} height={460} fill="#1a1b1f" />
    {Array.from({ length: 6 }, (_, i) => <rect key={i} x={-100} y={-20 + i * 14} width={2200} height={8} fill="#3a3c43" />)}
    <rect x={-400} y={1000} width={2800} height={500} fill="#1e1f23" />
    {[[600, 1060, 90], [1500, 1100, 60]].map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.18} fill="#0e0d0b" opacity={0.7} />)}
    {/* the broken scooter up on the stand, the mechanic kneeling at the front with a wrench */}
    <g transform="translate(1180 990)"><rect x={-40} y={-30} width={80} height={30} fill="#55575f" /><Scooter a={t * 3} broken lights={false} /></g>
    <Hero x={1420} y={1000} s={1.15} flip look={greyLook(140)} pose={{ ...POSES.kneel(), lean: 24, head: 20, hN: [96, 20 + Math.sin(t * 0.4) * 12], hF: [70, 40], elbow: 1 }} hold={(j) => <g><path d={`M${j.sh[0] - 22} ${j.sh[1]} L${j.hip[0] - 26} ${j.hip[1] + 10} L${j.hip[0] + 26} ${j.hip[1] + 10} L${j.sh[0] + 22} ${j.sh[1]} Z`} fill="#3a4250" opacity={0.85} /><line x1={j.wN[0]} y1={j.wN[1]} x2={j.wN[0] + 46} y2={j.wN[1] + 24} stroke="#a9adb4" strokeWidth={8} strokeLinecap="round" /></g>} />
    <g transform="translate(1600 1000)"><rect x={-70} y={-80} width={140} height={80} fill="#8a3a2e" stroke={INK} strokeWidth={4} /><rect x={-70} y={-96} width={140} height={20} fill="#6a2a20" stroke={INK} strokeWidth={4} /></g>
  </g>
);

/** pizza box held flat (m = -1 inside a mirrored figure so the word still reads) */
const PizzaBox: React.FC<{ x: number; y: number; m?: number }> = ({ x, y, m = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${m} 1)`}>
    <rect x={-100} y={-34} width={200} height={34} rx={4} fill="#c9a26a" stroke={INK} strokeWidth={4} />
    <rect x={-100} y={-34} width={200} height={8} fill="#b08850" />
    <text x={0} y={-6} textAnchor="middle" fontFamily={FONT} fontSize={22} letterSpacing={3} fill="#7a2a1e">PIZZA</text>
    <path d="M-20 -40 q6 -12 0 -24 M10 -40 q6 -12 0 -24" stroke="#fff" strokeWidth={3} fill="none" opacity={0.6} />
  </g>
);
/** a framed wall mirror (centre at 0,0); crack = the spider-web after it hits the landing */
const Mirror: React.FC<{ w: number; h: number; crack?: boolean }> = ({ w, h, crack }) => (
  <g>
    <rect x={-w / 2 - 14} y={-h / 2 - 14} width={w + 28} height={h + 28} rx={8} fill="#6b5a48" stroke={INK} strokeWidth={5} />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#9fb6c8" />
    <path d={`M${-w / 2 + 10} ${-h / 2 + 30} L${-w / 2 + 60} ${-h / 2 + 10} L${-w / 2 + 10} ${h / 2 - 60} Z`} fill="#fff" opacity={0.3} />
    {crack && <g stroke="#f4f8ff" strokeWidth={3} fill="none">{[0, 50, 110, 170, 230, 300].map((a) => <path key={a} d={`M0 0 L${Math.cos(a * 0.0174) * w * 0.5} ${Math.sin(a * 0.0174) * h * 0.5}`} />)}<circle r={w * 0.18} /><circle r={w * 0.32} strokeDasharray="12 8" /></g>}
  </g>
);
/** parked car, side view, facing left, ground 0; the driver door swings open toward the bike lane (open 0..1) */
const ParkedCar: React.FC<{ open: number }> = ({ open }) => (
  <g>
    <ellipse cx={0} cy={6} rx={330} ry={18} fill="#000" opacity={0.4} />
    <path d="M-320 -60 Q-320 -130 -240 -140 L-150 -150 Q-90 -240 40 -240 L140 -240 Q220 -230 260 -150 L310 -140 Q330 -120 320 -60 Z" fill="#3a4250" stroke={INK} strokeWidth={6} />
    <path d="M-120 -150 Q-70 -222 30 -222 L30 -150 Z" fill="#1d2430" /><path d="M50 -222 L130 -222 Q190 -214 220 -150 L50 -150 Z" fill="#1d2430" />
    {[-210, 210].map((x) => <g key={x} transform={`translate(${x} -40)`}><circle r={44} fill="#141519" stroke={INK} strokeWidth={4} /><circle r={18} fill="#8a8e96" /></g>)}
    <rect x={-330} y={-110} width={26} height={18} rx={6} fill="#fff1cf" opacity={0.5} />
    <rect x={300} y={-110} width={18} height={18} rx={4} fill={RED} opacity={0.7} />
    {/* the door: hinge at x -150, swings out (it narrows and darkens as it turns toward us) */}
    <g transform={`translate(-150 -60) scale(${1 - open * 0.55} 1) translate(150 60)`}>
      <path d="M-150 -60 L-150 -150 Q-110 -205 30 -215 L30 -60 Z" fill={open > 0 ? "#2e3542" : "#3a4250"} stroke={INK} strokeWidth={5} />
      <rect x={-20} y={-110} width={30} height={8} rx={4} fill="#9aa3b5" />
    </g>
    {open > 0.5 && <path d="M-150 -150 L-150 -60 L-40 -60" stroke="#fff1cf" strokeWidth={4} opacity={0.4} fill="none" />}
  </g>
);
/** the apartment block at 6 p.m.: six lit windows, a neighbour on a couch in each, TV or phone light */
const NeighbourBlock: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={-600} y={-600} width={3200} height={1500} fill="#0e1018" />
    <rect x={-200} y={-300} width={2320} height={1180} fill="#2c2a2e" />
    {Array.from({ length: 24 }, (_, r) => <rect key={r} x={-200} y={-300 + r * 50} width={2320} height={2} fill="#000" opacity={0.25} />)}
    {[0, 1, 2].map((c) => [0, 1].map((r) => {
      const x = 40 + c * 640, y = 60 + r * 380, tv = (c + r) % 2 === 0, k = c * 2 + r;
      const flick = 0.55 + 0.3 * Math.sin(t * 0.7 + k) * Math.sin(t * 0.23 + k * 2);
      return (
        <g key={`${c}-${r}`}>
          <rect x={x} y={y} width={440} height={280} fill="#e8c890" />
          <rect x={x} y={y} width={440} height={280} fill={tv ? "#6a8ac4" : "#e8c890"} opacity={tv ? 0.35 * flick : 0} />
          <g transform={`translate(${x + 200} ${y + 270}) scale(0.62)`}><Couch w={420} /></g>
          <Hero x={x + 170} y={y + 270} s={0.5} look={{ ...greyLook(90), glow: 0 }} shadow={0} pose={{ ...POSES.sit(80), lean: -16, head: tv ? -4 : 30, hN: tv ? [40, 90] : [60, 20], hF: [40, 96], elbow: 1 }} hold={tv ? undefined : (j) => <g><rect x={j.wN[0] - 6} y={j.wN[1] - 16} width={12} height={20} rx={2} fill="#111" /><circle cx={j.wN[0]} cy={j.wN[1] - 8} r={26} fill="#8fc0ff" opacity={0.4} /></g>} />
          {tv && <g><rect x={x + 330} y={y + 130} width={90} height={60} rx={4} fill="#111" /><rect x={x + 334} y={y + 134} width={82} height={52} fill="#8fc0ff" opacity={flick} /></g>}
          <rect x={x} y={y} width={440} height={280} fill="none" stroke="#1a1a1e" strokeWidth={14} />
          <line x1={x + 220} y1={y} x2={x + 220} y2={y + 280} stroke="#1a1a1e" strokeWidth={8} />
          <rect x={x - 10} y={y + 280} width={460} height={16} fill="#3a383c" />
        </g>
      );
    })).flat()}
    <rect x={-200} y={820} width={2320} height={60} fill="#1e1d20" />
  </g>
);

const CART_X = 620, MG = 940;
const serve = (t: number): Pose => ({ hip: [0, -188], lean: 8, head: 14, hN: [70 + Math.sin(t * 0.18) * 14, 40], hF: [58, 54], elbow: 1, fN: [16, 0], fF: [-16, 0] });

export const SHOTS_JOBS: Shot[] = [
  // 20 · the steakhouse back door: YOU walks up and goes in to work (the apron comes on at the sink)
  { at: S(20), draw: (t, d) => {
    const walkEnd = 50, open = sm(walkEnd, walkEnd + 14, t), inside = sm(walkEnd + 16, walkEnd + 40, t);
    const x = lerp(380, 700, sm(0, walkEnd, t, "linear")) + inside * 180;
    return (
      <Cam t={t} keys={[{ t: 0, x: 820, y: 600, z: 1.05 }, { t: d, x: 860, y: 620, z: 1.25 }]}>
        <SkyBg sky="night" id="j20" /><Stars f={t} n={60} />
        <rect x={-400} y={140} width={2800} height={800} fill="#3a2f2b" />
        {Array.from({ length: 16 }, (_, r) => Array.from({ length: 30 }, (_, c) => <rect key={`${r}-${c}`} x={-400 + c * 100 + (r % 2) * 50} y={140 + r * 48} width={96} height={44} fill="#46382f" opacity={0.5 + 0.4 * hash(r * 31 + c)} />)).flat()}
        <rect x={760} y={480} width={240} height={420} fill="#f2c98a" opacity={0.85 * open} />
        {open > 0 && <g opacity={open}>{[0, 1, 2].map((i) => <Hero key={i} x={800 + i * 70} y={900} s={0.55} look={greyLook(60)} pose={{ ...POSES.idle(t + i * 20), lean: 14 }} shadow={0} />)}</g>}
        {inside > 0.3 && <g opacity={1 - inside * 0.9}><You x={x} y={920} pose={walkPose((x - 380) / (2 * STRIDE * 0.9), { energy: 0.9 })} /></g>}
        <path d={`M760 480 L${760 + 240 * Math.cos(open * 1.2)} ${480 - open * 30} L${760 + 240 * Math.cos(open * 1.2)} ${900 + open * 30} L760 900 Z`} fill="#1c1d21" stroke="#4a4c54" strokeWidth={8} />
        <rect x={760} y={480} width={240} height={420} fill="none" stroke="#4a4c54" strokeWidth={10} />
        <rect x={720} y={420} width={320} height={50} fill="#2b2c31" /><Tag x={880} y={458} s="STAFF ONLY" size={34} c="#cfd3d8" />
        <circle cx={1080} cy={380} r={60} fill="#ffe4b0" opacity={0.35} filter="url(#k-blur30)" /><rect x={1060} y={370} width={40} height={20} rx={6} fill="#fff1cf" />
        <g transform="translate(1290 900)"><rect x={-160} y={-200} width={320} height={200} fill="#3a4a3e" stroke={INK} strokeWidth={5} /><rect x={-170} y={-216} width={340} height={22} fill="#2e3b31" stroke={INK} strokeWidth={4} /></g>
        {[0, 1].map((k) => <rect key={k} x={1500 + k * 30} y={820 - k * 70} width={120} height={80} fill="#6b5a48" stroke={INK} strokeWidth={4} />)}
        {[0, 1, 2].map((i) => { const q = (t * 0.015 + i / 3) % 1; return <circle key={i} cx={1300 + Math.sin(q * 5) * 30} cy={300 - q * 300} r={40 + q * 80} fill="#fff" opacity={(1 - q) * 0.1} filter="url(#k-blur30)" />; })}
        <rect x={-400} y={900} width={2800} height={400} fill="#1a1b1f" />
        <rect x={760} y={900} width={300} height={80} fill="#f2c98a" opacity={0.15 * open} />
        {inside <= 0.3 && <You x={x} y={920} pose={t >= walkEnd ? POSES.idle(t) : walkPose((x - 380) / (2 * STRIDE * 0.9), { energy: 0.9 })} />}
      </Cam>
    );
  } },
  // 21 · a normal Saturday, 6 p.m.: the neighbours on their couches (TV and phone light in every window) ... then down to the
  //      street: YOU on the scooter in the rain with somebody's dinner in the SHIP box
  { at: S(21), draw: (t, d) => {
    const down = L(21, "You're");
    const ride = Math.max(0, t - down + 10);
    const x = -300 + ride * 10, a = (ride * 10 / (2 * Math.PI * 34)) * 360;
    return (
      <Cam t={t} keys={[{ t: 0, x: 960, y: 330, z: 1.25 }, { t: down - 6, x: 960, y: 360, z: 1.2 }, { t: down + 24, x: 900, y: 700, z: 1.05 }, { t: d, x: 1000, y: 720, z: 1.08 }]}>
        <NeighbourBlock t={t} />
        <rect x={-600} y={880} width={3200} height={60} fill="#2a2b30" /><rect x={-600} y={936} width={3200} height={8} fill="#55575f" /><rect x={-600} y={944} width={3200} height={500} fill="#18191d" />
        {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx={-200 + i * 320} cy={990 + (i % 2) * 20} rx={90} ry={8} fill="#cfd8e4" opacity={0.1} />)}
        {t > down - 20 && <g transform={`translate(${x} 960)`}><Scooter a={a} /><You x={0} y={0} pose={scooterPose(0, Math.sin(t * 0.9) * 2)} hold={helmet} /></g>}
        <Rain f={t} a={0.7} y0={-300} y1={1200} />
        <Tag x={1640} y={140} s="6:00 PM" size={56} c="#cfd3d8" a={sm(4, 14, t)} />
      </Cam>
    );
  } },
  // 22 · 7:40, a wet corner, a parked car's door swings open ... down: smoke, broken glass, the box spilled
  { at: S(22), draw: (t, d) => {
    const door = L(22, "door"), hit = L(22, "go");
    if (t < hit) {
      const x = 200 + t * 10, a = (t * 10 / (2 * Math.PI * 34)) * 360, open = sm(door - 8, door + 4, t);
      return (
        <Cam t={t} keys={[{ t: 0, x: 700, y: 640, z: 1.15 }, { t: hit, x: 700 + hit * 8, y: 660, z: 1.3, e: "linear" }]}>
          <Street f={t + 800} camX={700 + t * 8} sky="night" rain id="j22" clock={[7, 40]} />
          <g transform={`translate(${200 + hit * 10 + 140} 970)`}><ParkedCar open={open} /></g>
          <g transform={`translate(${x} 960)`}><Scooter a={a} /><You x={0} y={0} pose={scooterPose(0, 0)} hold={helmet} /></g>
          <Rain f={t} a={0.7} x0={-200 + t * 8} x1={2400 + t * 8} />
          <Tag x={700 + t * 8 + 600} y={260} s="7:40 PM" size={56} c="#cfd3d8" />
        </Cam>
      );
    }
    const lt = t - hit, flash = lt < 6 ? 1 - lt / 6 : 0;
    return (
      <g>
        <Cam t={lt} keys={[{ t: 0, x: 960, y: 660, z: 1.25 }, { t: d - hit, x: 960, y: 640, z: 1.1 }]}>
          <Street f={t} sky="night" rain id="j22b" clock={[7, 41]} />
          <g transform="translate(1560 970)"><ParkedCar open={1} /></g>
          <path d="M300 968 Q800 975 1240 962" stroke="#0e0f12" strokeWidth={14} fill="none" opacity={0.7} strokeLinecap="round" />
          <ellipse cx={1240} cy={972} rx={150} ry={12} fill="#1a1712" opacity={0.6} />
          <g transform="translate(1290 958) rotate(-14)"><Scooter a={lt * 5 * (1 - sm(0, 90, lt))} broken lights={false} /></g>
          {Array.from({ length: 7 }, (_, i) => { const q = ((lt * 0.012 + i / 7) % 1); return <circle key={i} cx={1200 + Math.sin(q * 5 + i) * 30 + q * 80} cy={900 - q * 420} r={30 + q * 100} fill={i % 2 ? "#9a9ca2" : "#6a6c72"} opacity={(1 - q) * 0.85} />; })}
          {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${1080 + i * 46} ${962 - (i % 2) * 4} l12 -6 l6 10 z`} fill="#cfd8e4" stroke={INK} strokeWidth={1.5} />)}
          <g transform="translate(1500 958) rotate(12)"><rect x={-100} y={-34} width={200} height={34} rx={4} fill="#c9a26a" stroke={INK} strokeWidth={4} /></g>
          <You x={880} y={930} pose={{ ...POSES.sit(10), hip: [0, -30], lean: 22 + Math.sin(lt * 0.3) * 2, head: 36, hN: [60, 50], hF: [56, 40], elbow: 1 }} hold={helmet} />
          <Rain f={lt} a={0.7} />
        </Cam>
        {flash > 0 && <rect x={0} y={0} width={1920} height={1080} fill="#fff" opacity={flash} />}
      </g>
    );
  } },
  // 23 · the repair shop: $400 to run again, a month of the jar
  { at: S(23), draw: (t, d) => {
    const bill = sm(6, 22, t);
    return (
      <Cam t={t} keys={[{ t: 0, x: 1100, y: 600, z: 1.0 }, { t: d, x: 980, y: 620, z: 1.15 }]}>
        <RepairShop t={t} />
        <You x={760} y={1000} s={1.2} pose={mixPose({ ...POSES.stand(), head: 10 }, { ...POSES.headInHands(), hip: [0, -170] }, sm(L(23, "That"), L(23, "That") + 16, t))} />
        <g transform={`translate(${lerp(1500, 1120, bill)} ${lerp(700, 520, bill)}) rotate(${lerp(10, -4, bill)})`} opacity={bill > 0 ? 1 : 0}>
          <rect x={-120} y={-150} width={240} height={300} fill="#f4f1ea" stroke={INK} strokeWidth={4} />
          <text x={0} y={-100} textAnchor="middle" fontFamily={FONT} fontSize={34} fill={INK}>REPAIR</text>
          {["SHIELD", "MIRROR", "FORK", "LABOR"].map((r, i) => <text key={i} x={-100} y={-50 + i * 34} fontFamily='"Consolas", monospace' fontSize={22} fill="#555">{r}</text>)}
          <text x={0} y={120} textAnchor="middle" fontFamily={FONT} fontSize={56} fill={RED}>$400</text>
        </g>
        <Tag x={760} y={300} s="-$400" size={110} c={RED} a={sm(L(23, "$400"), L(23, "$400") + 8, t)} />
      </Cam>
    );
  } },
  // 24 · paid; back out late, cold and soaked (mirror taped); at the door the customer taps the watch and shuts it
  { at: S(24), draw: (t, d) => {
    const late = L(24, "late");
    if (t < late + 10) {
      const x = 200 + t * 9, a = (t * 9 / (2 * Math.PI * 34)) * 360;
      return (
        <Cam t={t} keys={[{ t: 0, x: 600, y: 620, z: 1.25 }, { t: late + 10, x: 600 + (late + 10) * 9, y: 620, z: 1.3, e: "linear" }]}>
          <Street f={t + 900} camX={600 + t * 9} sky="night" rain id="j24" clock={[9, 50]} />
          <g transform={`translate(${x} 960)`}><Scooter a={a} broken /><You x={0} y={0} pose={{ ...scooterPose(0, Math.sin(t * 2.2) * 3), lean: 24, head: 20 }} hold={helmet} /></g>
          <Rain f={t} a={0.85} n={200} x0={-200 + t * 9} x1={2400 + t * 9} />
        </Cam>
      );
    }
    const lt = t - late - 10;
    const grab = sm(4, 14, lt), tap = Math.max(0, Math.sin(clamp((lt - 16) / 30) * Math.PI * 3)), shut = sm(40, 52, lt);
    return (
      <Cam t={lt} keys={[{ t: 0, x: 1060, y: 640, z: 1.2 }, { t: d - late, x: 1080, y: 640, z: 1.28 }]}>
        <Doorway num="9C" />
        <rect x={1060} y={360} width={360} height={640} fill="#2c2b2e" opacity={shut} />
        <You x={830} y={1010} s={1.25} pose={{ hip: [0, -188], lean: 12, head: 22, hN: [lerp(104, 30, grab), lerp(28, 120, grab)], hF: [lerp(94, -10, grab), lerp(34, 124, grab)], elbow: 1, fN: [20, 0], fF: [-20, 0] }} hold={(j) => <g>{helmet(j)}<path d={`M${j.head[0] - 20} ${j.head[1] + 40} l-4 18 M${j.head[0] + 6} ${j.head[1] + 44} l-3 16`} stroke="#cfe8ff" strokeWidth={3} />{grab < 0.5 && <PizzaBox x={(j.wN[0] + j.wF[0]) / 2 + 30} y={j.wN[1] + 4} />}</g>} />
        <g opacity={1 - shut}><Hero x={1200} y={1010} s={1.2} flip look={greyLook(150)} pose={{ hip: [0, -188], lean: 4, head: -8, hN: [lerp(30, 100, grab), lerp(110, 30, grab)], hF: [40 + tap * 6, -10], elbow: -1, fN: [20, 0], fF: [-20, 0] }} hold={(j) => <g>{grab >= 0.5 && <PizzaBox x={j.wN[0] - 30} y={j.wN[1] + 4} m={-1} />}<rect x={j.wF[0] - 8} y={j.wF[1] + 6} width={16} height={12} rx={3} fill="#111" /></g>} /></g>
        {lt > 16 && lt < 46 && <Tag x={1250} y={300} s="LATE." size={60} c={RED} />}
      </Cam>
    );
  } },
  // 25 · Sunday: a family's move, four flights; on the last trip the mirror slips and cracks on the landing
  { at: S(25), draw: (t, d) => {
    const slip = L(25, "slip");
    const k = Math.min(t, slip) * 0.9, slope = STAIR.sh / STAIR.sw;
    const q = clamp((k + 300) / (17 * STAIR.sw)); const x = STAIR.x0 + q * 17 * STAIR.sw, y = STAIR.y0 - (x - STAIR.x0) * slope;
    const fall = sm(slip, slip + 10, t, "in"), crack = t > slip + 10;
    const mirrorY = lerp(y - 300, y - 40, fall), mirrorR = lerp(-Math.atan(slope) * 57.3, 8, fall);
    return (
      <Cam t={t} keys={[{ t: 0, x: 900, y: 600, z: 1.1 }, { t: slip, x: x - 60, y: y - 300, z: 1.3 }, { t: d, x: x - 60, y: y - 280, z: 1.45 }]}>
        <Stairwell />
        <Tag x={STAIR.x0 + 200} y={STAIR.y0 - 760} s="4TH FLOOR" size={44} c="#9a9ca4" />
        <You x={x - 60} y={y + 30} pose={t < slip ? { ...carryUp(k / 160, slope), head: 12 } : mixPose(carryUp(slip * 0.9 / 160, slope), { ...EMOTE.handsOnHead(), lean: -10 }, sm(slip + 8, slip + 20, t))} />
        <g transform={`translate(${x} ${mirrorY}) rotate(${mirrorR})`}><Mirror w={190} h={260} crack={crack} /></g>
        {crack && [0, 1, 2, 3, 4, 5].map((i) => { const p = sm(slip + 10, slip + 26, t); return <path key={i} d="M0 -6 L6 4 L-5 4 Z" transform={`translate(${x + (i - 2.5) * 30 * p} ${y - 30 - Math.sin(p * Math.PI) * 30})`} fill="#cfe8ff" stroke={INK} strokeWidth={1.5} />; })}
        <Sweat x={x - 30} y={y - 360} t={t} n={4} />
      </Cam>
    );
  } },
  // 26 · the owner takes $150 out of the pay; YOU says sorry and carries the next box
  { at: S(26), draw: (t, d) => {
    const pay = sm(6, 20, t), take = sm(22, 36, t), sorry = L(26, "sorry"), carry = L(26, "carry");
    const go = Math.max(0, t - carry);
    const youPose: Pose = go > 0 ? { ...POSES.carry(), ...{ fN: walkPose(go * 4 / (2 * STRIDE * 1.25)).fN, fF: walkPose(go * 4 / (2 * STRIDE * 1.25)).fF }, hN: [60, -20], hF: [50, -14], head: 10 } : t > sorry ? { ...POSES.stand(), lean: 22, head: 40, hN: [10, 130], hF: [-6, 130] } : { ...POSES.stand(), hN: [lerp(20, 100, pay), lerp(130, 40, pay)], head: 6 };
    return (
      <Cam t={t} keys={[{ t: 0, x: 1060, y: 640, z: 1.15 }, { t: d, x: 960, y: 640, z: 1.2 }]}>
        <Doorway num="7A" />
        {[0, 1, 2].map((i) => <rect key={i} x={1100 + i * 40} y={900 - i * 70} width={140} height={90} fill="#8a6b4a" stroke={INK} strokeWidth={4} />)}
        <g transform="translate(1480 1000) rotate(6)"><Mirror w={150} h={210} crack /></g>
        <You x={820 - go * 4} y={1010} s={1.25} flip={go > 0} pose={youPose} hold={(j) => go > 0 ? <rect x={j.wN[0] - 50} y={j.wN[1] - 80} width={110} height={80} fill="#8a6b4a" stroke={INK} strokeWidth={4} /> : pay > 0.5 ? <Cash x={j.wN[0]} y={j.wN[1]} /> : null} />
        <Hero x={1230} y={1010} s={1.2} flip look={greyLook(160)} pose={{ hip: [0, -188], lean: 6, head: 10, hN: [lerp(20, 110, pay * (1 - take)), lerp(120, 40, pay * (1 - take))], hF: [lerp(10, 90, take), lerp(120, 30, take)], elbow: 1, fN: [20, 0], fF: [-20, 0] }} hold={(j) => <g>{pay < 0.5 && <Cash x={j.wN[0]} y={j.wN[1]} />}{take > 0.5 && <Cash x={j.wF[0]} y={j.wF[1]} r={20} />}</g>} />
        <Tag x={1000} y={300} s="-$150" size={100} c={RED} a={sm(L(26, "$150"), L(26, "$150") + 8, t)} />
        {t > sorry && t < carry && <Bubble t={t} t0={sorry} t1={carry - 4} at={[700, 420]} tip={[810, 560]} text="SORRY." size={48} />}
      </Cam>
    );
  } },
  // 27 · then dishes until 1 a.m.: the steakhouse kitchen: cooks at the grill and the board, YOU at the sink, the dish stacks grow
  { at: S(27), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 520, z: 1 }, { t: d, x: 980, y: 540, z: 1.1 }]}>
      <Kitchen f={t} clock={t < 120 ? [0, Math.min(59, 48 + Math.floor(t / 10))] : [1, 0]} />
      <Cooks t={t} />
      {[0, 1].map((k) => <g key={k}>{Array.from({ length: 6 + Math.floor(sm(0, d, t) * 8) + k * 3 }, (_, i) => <ellipse key={i} cx={700 - k * 110} cy={600 - i * 14} rx={64} ry={11} fill="#e8e6e0" stroke={INK} strokeWidth={3} />)}</g>)}
      <You x={980} y={1040} s={1.4} pose={{ hip: [0, -188], lean: 18, head: 26, hN: [70 + Math.sin(t * 0.35) * 16, 40 + Math.abs(Math.sin(t * 0.35)) * 6], hF: [58 - Math.sin(t * 0.35) * 10, 50], elbow: 1, fN: [18, 0], fF: [-18, 0] }} hold={(j) => <g>{apronWorn(j)}<ellipse cx={j.wN[0]} cy={j.wN[1] - 4} rx={36} ry={10} fill="#e8e6e0" stroke={INK} strokeWidth={3} /></g>} />
    </Cam>
  ) },
  // 28 · around midnight: down on a milk crate in the corner "for one minute" ... the clock jumps an hour, YOU jolts awake
  { at: S(28), draw: (t, d) => {
    const wake = L(28, "wake");
    const sleep = sm(16, 36, t) * (1 - sm(wake, wake + 8, t));
    const jolt = wake <= t ? Math.exp(-(t - wake) * 0.15) : 0;
    const pose = mixPose({ hip: [0, -110], lean: 10, head: 14, hN: [60, 70], hF: [50, 76], elbow: 1, fN: [80, 0], fF: [60, 0] }, { hip: [0, -108], lean: 40, head: 52, hN: [70, 110], hF: [60, 112], elbow: 1, fN: [90, 0], fF: [70, 0] }, sleep);
    return (
      <Cam t={t} keys={[{ t: 0, x: 1460, y: 760, z: 1.5 }, { t: d, x: 1420, y: 770, z: 1.65, e: "linear" }]}>
        <Kitchen f={t} clock={t < wake ? [0, 5] : [1, 5]} />
        <rect x={1100} y={-400} width={1500} height={2000} fill="#000" opacity={0.28} />
        {[0, 1].map((k) => <g key={k}><rect x={1700 + k * 20} y={900 - k * 130} width={160} height={130} fill="#3a4a5a" stroke={INK} strokeWidth={4} />{[0, 1, 2].map((q) => <rect key={q} x={1715 + k * 20 + q * 50} y={915 - k * 130} width={30} height={100} fill="#2c3846" />)}</g>)}
        <g transform="translate(1900 1040)"><path d="M-60 -110 L60 -110 L50 0 L-50 0 Z" fill="#c9a23a" stroke={INK} strokeWidth={4} opacity={0.7} /><line x1={20} y1={-110} x2={70} y2={-380} stroke="#8a6b2e" strokeWidth={8} /></g>
        <g transform="translate(1380 1040)"><rect x={-70} y={-110} width={140} height={110} fill="#3a4a5a" stroke={INK} strokeWidth={4} />{[0, 1, 2].map((q) => <rect key={q} x={-58 + q * 42} y={-96} width={28} height={84} fill="#2c3846" />)}</g>
        <You x={1360} y={1040} s={1.3} pose={{ ...pose, head: pose.head - jolt * 40, lean: pose.lean - jolt * 20 }} hold={apronWorn} />
        {sleep > 0.4 && t < wake && <Zzz x={1420} y={760} t={t + 30} s={1.1} />}
        <Tag x={1700} y={560} s={t < wake ? "12:05 AM" : "1:05 AM"} size={52} c={t < wake ? "#cfd3d8" : RED} />
        {t >= wake && <Tag x={1400} y={420} s="1 HOUR LATER" size={50} c="#cfd3d8" a={sm(wake + 4, wake + 12, t)} />}
      </Cam>
    );
  } },
  // 32 · $4,000 ... and you still can't make a latte: at home with a cheap pot, the milk boils over, the video plays on
  { at: S(32), draw: (t, d) => {
    const cut = L(32, "And");
    if (t < cut) return (
      <Cam t={t} keys={[{ t: 0, x: 960, y: 560, z: 1 }, { t: cut, x: 960, y: 540, z: 1.1 }]}>
        <rect x={-400} y={-400} width={2800} height={2000} fill="#26272c" />
        <rect x={-400} y={-400} width={2800} height={1210} fill="url(#cf-wall)" />
        <rect x={-400} y={810} width={2800} height={60} fill="#55575f" stroke={INK} strokeWidth={5} />
        <g transform="translate(960 812)"><Jar amount={lerp(614, 4000, sm(0, cut - 10, t))} fill={lerp(0.2, 0.32, sm(0, cut, t))} s={1.25} /></g>
        <Tag x={960} y={150} s="6 MONTHS" size={64} c="#cfd3d8" a={sm(4, 14, t)} />
      </Cam>
    );
    const lt = t - cut;
    const boil = sm(10, 40, lt), jump = sm(30, 40, lt);
    return (
      <Cam t={lt} keys={[{ t: 0, x: 640, y: 600, z: 1.15 }, { t: d - cut, x: 660, y: 600, z: 1.28 }]}>
        <AptKitchen f={lt} />
        {/* phone propped on the wall: a latte video playing */}
        <g transform="translate(700 520) rotate(-8)"><rect x={-40} y={-74} width={80} height={140} rx={10} fill="#111" stroke="#444" strokeWidth={3} /><rect x={-34} y={-64} width={68} height={110} fill="#3b4b62" /><circle cx={0} cy={-10} r={24} fill="#efefea" /><path d="M0 2 C-4 -2 -12 -6 -12 -12 C-12 -18 -4 -18 0 -12 C4 -18 12 -18 12 -12 C12 -6 4 -2 0 2 Z" fill="#4a3426" /><text x={0} y={36} textAnchor="middle" fontFamily={FONT} fontSize={11} fill="#dfe8f0">HOW TO LATTE</text></g>
        <circle cx={700} cy={520} r={90} fill="#8fc0ff" opacity={0.12} filter="url(#k-blur30)" />
        {/* milk pan on the burner, boiling over */}
        <g transform="translate(350 590)">
          <path d="M-70 -70 L70 -70 L60 0 L-60 0 Z" fill="#a9adb4" stroke={INK} strokeWidth={4} /><rect x={70} y={-64} width={120} height={14} rx={6} fill="#2b2c31" />
          <ellipse cx={0} cy={-72 - boil * 26} rx={74 + boil * 10} ry={14 + boil * 16} fill="#f3ece2" stroke="#d9d0c0" strokeWidth={3} />
          {boil > 0.5 && <path d={`M-70 -70 q-16 ${40 * boil} -6 ${70 * boil} M66 -70 q14 ${30 * boil} 6 ${64 * boil}`} stroke="#f3ece2" strokeWidth={14} strokeLinecap="round" fill="none" />}
          {[0, 1, 2].map((i) => { const q = (lt * 0.03 + i / 3) % 1; return <circle key={i} cx={-30 + i * 30} cy={-110 - q * 120} r={14 + q * 26} fill="#fff" opacity={(1 - q) * 0.2 * boil} filter="url(#k-blur30)" />; })}
        </g>
        {/* the sad result in a mug: brown water, no foam */}
        <g transform="translate(560 600)"><path d="M-32 -60 L32 -60 L26 0 L-26 0 Z" fill="#f2f2ee" stroke={INK} strokeWidth={4} /><ellipse cx={0} cy={-58} rx={30} ry={6} fill="#6b4a32" /><path d="M30 -48 q22 4 0 26" stroke={INK} strokeWidth={4} fill="none" /></g>
        <You x={820} y={950} s={1.35} flip pose={mixPose({ hip: [0, -188], lean: 14, head: 20, hN: [120, 10], hF: [90, 40], elbow: 1, fN: [20, 0], fF: [-20, 0] }, { ...EMOTE.handsOnHead(), lean: -10 }, jump)} />
        {jump > 0.5 && <Tag x={350} y={380} s="TOO HOT." size={44} c={RED} a={sm(36, 44, lt)} />}
      </Cam>
    );
  } },
  // 38 · and slowly, small things start to go your way: the same scooter, a clear morning, the first gold thread comes down
  { at: S(38), draw: (t, d) => {
    const x = 200 + t * 7, a = (t * 7 / (2 * Math.PI * 34)) * 360;
    return (
      <Cam t={t} keys={[{ t: 0, x: 700, y: 600, z: 1.1 }, { t: d, x: 700 + d * 6, y: 600, z: 1.15, e: "linear" }]}>
        <Street f={t + 1200} camX={700 + t * 6} sky="dawn" id="j38" clock={[7, 10]} />
        <g transform={`translate(${x} 960)`}><Scooter a={a} broken /><You x={0} y={0} pose={{ ...scooterPose(0, Math.sin(t * 0.9) * 2), head: -6 }} hold={helmet} /></g>
        <Thread id="j38" a={[x + 700, -600]} b={[x, 560]} p={sm(20, 70, t)} bow={-0.15} w={5} />
        <Glow x={x} y={600} r={260} a={0.15 * sm(50, 80, t)} />
      </Cam>
    );
  } },
  // 48 · another small thing; they're starting to add up: the four helps so far, side by side, lighting up in turn
  { at: S(48), draw: (t, d) => {
    const items: [string, React.ReactNode][] = [
      ["FOR THE RAIN", <g key="a"><rect x={-90} y={-44} width={180} height={88} rx={6} fill="#93ad7d" stroke="#4c6340" strokeWidth={4} /><circle r={26} fill="none" stroke="#4c6340" strokeWidth={4} /><text y={12} textAnchor="middle" fontFamily={FONT} fontSize={34} fill="#2f4a2a">20</text></g>],
      ["A HAND", <g key="b"><Hero x={-34} y={80} s={0.4} look={{ ...greyLook(150), glow: 0 }} pose={{ ...POSES.carry(), hN: [70, -20], hF: [60, -14] }} shadow={0} /><Hero x={40} y={80} s={0.4} flip look={{ body: "#f7f7f5", far: "#b9b9b9", ink: INK, glow: 0 }} pose={{ ...POSES.carry(), hN: [70, -20], hF: [60, -14] }} shadow={0} /><rect x={-60} y={-20} width={120} height={30} rx={8} fill="#6b6e78" stroke={INK} strokeWidth={3} /></g>],
      ["A JOB", <g key="c"><rect x={-100} y={-50} width={200} height={100} rx={6} fill="#f4f0e6" stroke={INK} strokeWidth={4} /><text y={-6} textAnchor="middle" fontFamily={FONT} fontSize={24} fill={INK}>COFFEE BAR</text><text y={28} textAnchor="middle" fontFamily={FONT} fontSize={22} fill="#a8761a">5 A.M.</text></g>],
      ["A KEY", <g key="d" transform="translate(0 -40)"><Keys s={0.8} rot={-20} /></g>],
    ];
    return (
      <Cam t={t} keys={[{ t: 0, x: 960, y: 540, z: 1.05 }, { t: d, x: 960, y: 540, z: 1.0 }]}>
        <rect x={-400} y={-400} width={2800} height={2000} fill="url(#cf-wood)" />
        <rect x={-400} y={-400} width={2800} height={2000} fill="#000" opacity={0.45} />
        {items.map(([label, node], i) => {
          const x = 300 + i * 440, on = sm(6 + i * 14, 16 + i * 14, t);
          return <g key={i}>
            <circle cx={x} cy={520} r={170} fill={GOLD} opacity={0.08 + 0.22 * on} filter="url(#k-blur30)" />
            <g transform={`translate(${x} 520)`} opacity={0.35 + 0.65 * on}>{node}</g>
            <Tag x={x} y={760} s={label} size={40} c={on > 0.5 ? GOLD : "#8a8c94"} />
            {i > 0 && <Thread id={`j48-${i}`} a={[x - 440 + 120, 520]} b={[x - 120, 520]} p={on} bow={-0.2} w={4} />}
          </g>;
        })}
      </Cam>
    );
  } },
  // 39 · small things: the app now says "REQUESTED: YOU" ... a $20 taped to the pizza box: FOR THE RAIN
  { at: S(39), draw: (t, d) => {
    const night = L(39, "One");
    if (t < night) return (
      <Cam t={t} keys={[{ t: 0, x: 960, y: 540, z: 1.02 }, { t: night, x: 960, y: 540, z: 1.1 }]}>
        <rect x={-400} y={-400} width={2800} height={2000} fill="#101116" />
        <g transform="translate(960 560)">
          <rect x={-260} y={-480} width={520} height={960} rx={60} fill="#111216" stroke="#3a3b42" strokeWidth={12} />
          <rect x={-230} y={-440} width={460} height={880} rx={30} fill="#1c2230" />
          <text x={0} y={-360} textAnchor="middle" fontFamily={FONT} fontSize={40} letterSpacing={4} fill="#cfd3d8">NEW ORDER</text>
          <rect x={-200} y={-300} width={400} height={180} rx={20} fill="#26304a" />
          <text x={-170} y={-240} fontFamily={FONT} fontSize={34} fill="#dfe8f0">APT 4B · 1 PIZZA</text>
          <text x={-170} y={-180} fontFamily={FONT} fontSize={28} fill="#8fc0ff">REQUESTED DRIVER:</text>
          <g opacity={sm(10, 22, t)}><rect x={-200} y={-90} width={400} height={120} rx={20} fill={GOLD} /><text x={0} y={-12} textAnchor="middle" fontFamily={FONT} fontSize={64} letterSpacing={6} fill={INK}>YOU</text></g>
          <circle cx={0} cy={0} r={300} fill={GOLD} opacity={0.08 * sm(10, 22, t)} filter="url(#k-blur30)" />
        </g>
      </Cam>
    );
    const lt = t - night;
    return (
      <Cam t={lt} keys={[{ t: 0, x: 960, y: 560, z: 1.0 }, { t: d - night, x: 960, y: 540, z: 1.15 }]}>
        <rect x={-400} y={-400} width={2800} height={2000} fill="#3a2f26" />
        {Array.from({ length: 12 }, (_, i) => <rect key={i} x={-400 + i * 260} y={-400} width={4} height={2000} fill="#2c241c" />)}
        <g transform="translate(960 600) rotate(-3)">
          <rect x={-420} y={-300} width={840} height={600} rx={10} fill="#000" opacity={0.4} transform="translate(16 20)" />
          <rect x={-420} y={-300} width={840} height={600} rx={10} fill="#c9a26a" stroke={INK} strokeWidth={5} />
          <rect x={-380} y={-260} width={760} height={520} rx={6} fill="none" stroke="#b08850" strokeWidth={4} />
          <text x={0} y={200} textAnchor="middle" fontFamily={FONT} fontSize={70} letterSpacing={10} fill="#7a2a1e" opacity={0.6}>PIZZA</text>
          <g transform={`translate(-90 ${lerp(-500, -40, sm(4, 16, lt, "out"))}) rotate(-8)`}>
            <rect x={-150} y={-70} width={300} height={140} rx={6} fill="#93ad7d" stroke="#4c6340" strokeWidth={4} />
            <circle r={40} fill="none" stroke="#4c6340" strokeWidth={4} /><text x={0} y={16} textAnchor="middle" fontFamily={FONT} fontSize={50} fill="#2f4a2a">20</text>
            <rect x={-170} y={-20} width={60} height={30} fill="#e8e1b8" opacity={0.8} transform="rotate(-30 -140 -5)" /><rect x={110} y={-20} width={60} height={30} fill="#e8e1b8" opacity={0.8} transform="rotate(30 140 -5)" />
          </g>
          <g transform={`translate(200 ${lerp(-500, 60, sm(14, 26, lt, "out"))}) rotate(6)`}>
            <rect x={-130} y={-90} width={260} height={180} fill="#f2e27a" stroke="#c9b84a" strokeWidth={3} />
            <text x={0} y={-10} textAnchor="middle" fontFamily={HAND} fontWeight={700} fontSize={40} fill="#26304a">FOR THE</text>
            <text x={0} y={46} textAnchor="middle" fontFamily={HAND} fontWeight={700} fontSize={40} fill="#26304a">RAIN :)</text>
          </g>
        </g>
        <Glow x={960} y={560} r={420} a={0.15 * sm(20, 40, lt)} />
        <Plus x={960} y={160} t={lt} t0={20} text="+$20" />
      </Cam>
    );
  } },
  // 40 · a neighbour sees YOU fighting a couch up alone and grabs the other end; the family tips $60 "for the effort"
  { at: S(40), draw: (t, d) => {
    const fam = L(40, "family");
    const slope = STAIR.sh / STAIR.sw;
    if (t < fam) {
      const help = L(40, "grabs");
      const k = t < help ? t * 0.25 : help * 0.25 + (t - help) * 0.95;
      const pos = (off: number) => { const q = clamp((k + off) / (17 * STAIR.sw)); const x = STAIR.x0 + q * 17 * STAIR.sw; return [x, STAIR.y0 - (x - STAIR.x0) * slope]; };
      const [x1, y1] = pos(220), [x2, y2] = pos(0);
      const alone = t < help;
      const tilt = alone ? Math.sin(t * 0.2) * 8 - 18 : 0;
      const nx = alone ? lerp(1900, x1 + 60, sm(help - 40, help, t)) : x1;
      return (
        <Cam t={t} keys={[{ t: 0, x: 760, y: 660, z: 1.2 }, { t: fam, x: 760 + k, y: 660 - k * slope, z: 1.15, e: "linear" }]}>
          <Stairwell />
          <g transform={`translate(${(x1 + x2) / 2} ${(y1 + y2) / 2 - (alone ? 250 : 330)}) rotate(${-Math.atan(slope) * 57.3 + tilt})`}><Couch w={300} /></g>
          <You x={x2} y={y2} pose={alone ? { ...carryUp(t / 300, slope), lean: 34, head: 26 } : carryUp(k / 160, slope)} />
          {alone && <Sweat x={x2 + 30} y={y2 - 360} t={t} n={5} />}
          <Hero x={nx} y={alone ? lerp(STAIR.y0 - 17 * STAIR.sh - 40, y1, sm(help - 40, help, t)) : y1} look={greyLook(150)} flip={alone} pose={alone ? walkPose(t / 30) : carryUp(k / 160 + 0.5, slope)} />
          {alone && t > help - 50 && <Tag x={nx} y={(alone ? lerp(STAIR.y0 - 17 * STAIR.sh - 40, y1, sm(help - 40, help, t)) : y1) - 470} s="A NEIGHBOR" size={40} c="#e8e1d2" />}
          {!alone && <Thread id="j40" a={[x1, y1 - 400]} b={[x2, y2 - 400]} p={sm(help, help + 30, t)} />}
        </Cam>
      );
    }
    const lt = t - fam;
    const pay = sm(10, 26, lt), wave = Math.max(0, Math.sin(lt * 0.4)) * sm(20, 30, lt);
    return (
      <Cam t={lt} keys={[{ t: 0, x: 1040, y: 640, z: 1.12 }, { t: d - fam, x: 1000, y: 640, z: 1.2 }]}>
        <Doorway num="7A" couch />
        <You x={760} y={1010} s={1.2} pose={{ hip: [0, -188], lean: 4, head: 0, hN: [20, 120], hF: [lerp(10, 90, pay), lerp(130, 40, pay)], elbow: 1, fN: [20, 0], fF: [-20, 0] }} hold={(j) => pay > 0.5 ? <g><Cash x={j.wF[0]} y={j.wF[1]} /><Cash x={j.wF[0] + 8} y={j.wF[1] - 8} r={10} /></g> : null} />
        <Sweat x={790} y={560} t={lt} n={3} />
        <Hero x={560} y={1010} s={1.15} look={greyLook(150)} pose={{ ...POSES.stand(), hN: [60, -40 + wave * 20], hF: [-6, 130], elbow: -1, head: -6 }} />
        <Bubble t={lt} t0={18} at={[520, 470]} tip={[560, 545]} text="NO, NO. KEEP IT." size={40} />
        <Hero x={1220} y={1010} s={1.2} flip look={greyLook(160)} pose={{ hip: [0, -188], lean: 4, head: 6, hN: [lerp(20, 120, pay * (1 - sm(30, 40, lt))), 40], hF: [-10, 130], elbow: 1, fN: [20, 0], fF: [-20, 0] }} hold={(j) => pay < 0.5 ? <Cash x={j.wN[0]} y={j.wN[1]} /> : null} />
        <Plus x={1000} y={300} t={lt} t0={24} text="+$60" />
      </Cam>
    );
  } },
  // 41 · after closing YOU is the only one still mopping; the steakhouse owner watches, then hands over a card: 5 A.M.
  { at: S(41), draw: (t, d) => {
    const says = L(41, "He");
    const card = sm(says + 10, says + 26, t);
    const mop = Math.sin(t * 0.25);
    return (
      <Cam t={t} keys={[{ t: 0, x: 900, y: 600, z: 1.05 }, { t: says, x: 960, y: 620, z: 1.15 }, { t: d, x: 1040, y: 640, z: 1.35 }]}>
        <Kitchen f={t} clock={[0, 40]} />
        <rect x={-600} y={-400} width={3200} height={2000} fill="#000" opacity={0.22} />
        <ellipse cx={900} cy={1060} rx={420} ry={26} fill="#cfe8ff" opacity={0.12} />
        <You x={880} y={1040} s={1.35} pose={card > 0 ? { ...POSES.stand(), hN: [lerp(30, 110, card), lerp(110, 30, card)], hF: [20, 60], head: -4, elbow: 1 } : { hip: [0, -188], lean: 22, head: 22, hN: [80 + mop * 30, 60], hF: [50 + mop * 30, 80], elbow: 1, fN: [30, 0], fF: [-30, 0] }} hold={(j) => <g>{apronWorn(j)}{card <= 0 && <g><line x1={j.wN[0]} y1={j.wN[1] - 60} x2={j.wN[0] + 40} y2={1040} stroke="#8a6b2e" strokeWidth={8} /><path d={`M${j.wN[0] + 10} 1040 l60 0 l-10 -20 l-40 0 z`} fill="#d9d6cf" /></g>}{card > 0.6 && <g transform={`translate(${j.wN[0]} ${j.wN[1] - 10}) rotate(-6)`}><rect x={-50} y={-30} width={100} height={60} rx={4} fill="#f4f0e6" stroke={INK} strokeWidth={2} /></g>}</g>} />
        <Hero x={lerp(1650, 1240, sm(says - 30, says, t))} y={1040} s={1.3} flip look={{ ...greyLook(170), body: "#c9c9c9" }} pose={t < says ? { ...POSES.stand(), hN: [10, 120], hF: [-30, 100], head: 10 } : { ...POSES.stand(), hN: [lerp(20, 120, card), lerp(120, 30, card)], elbow: 1 }} hold={(j) => <g><path d={`M${j.sh[0] - 20} ${j.sh[1] + 4} L${j.hip[0] - 22} ${j.hip[1] + 6} L${j.hip[0] + 22} ${j.hip[1] + 6} L${j.sh[0] + 20} ${j.sh[1] + 4} Z`} fill="#3a3c44" opacity={0.85} />{card <= 0.6 && card > 0 && <g transform={`translate(${j.wN[0]} ${j.wN[1] - 10})`}><rect x={-50} y={-30} width={100} height={60} rx={4} fill="#f4f0e6" stroke={INK} strokeWidth={2} /></g>}</g>} />
        <Tag x={1450} y={300} s="THE OWNER" size={40} c="#e8e1d2" a={sm(10, 20, t) * (1 - sm(says - 6, says, t))} />
        <Bubble t={t} t0={says} at={[1360, 330]} tip={[1260, 520]} text="MY FRIEND NEEDS|SOMEONE AT 5 A.M." size={42} />
        {card > 0.6 && <g transform="translate(1000 160) rotate(-3)" opacity={sm(says + 26, says + 36, t)}><rect x={-230} y={-70} width={460} height={140} rx={8} fill="#f4f0e6" stroke={INK} strokeWidth={4} /><text x={0} y={-12} textAnchor="middle" fontFamily={FONT} fontSize={40} fill={INK}>COFFEE BAR · HIRING</text><text x={0} y={42} textAnchor="middle" fontFamily={FONT} fontSize={36} fill="#a8761a">START 5 A.M.</text></g>}
        <Thread id="j41" a={[1240, 600]} b={[900, 600]} p={sm(says + 20, says + 50, t)} />
      </Cam>
    );
  } },
  // 53 · one fixed wide shot of the market so the whole story reads: THE BAKER's stall on the left, the WORST SPOT (trash cans)
  //      on the right. Every Sunday at five YOU pushes the cart past him to the trash cans. On the fourth Sunday he slides his
  //      table away, a gold outline marks the free half of his spot, he waves YOU over, YOU pushes the cart back into it,
  //      "COFFEE NEXT TO FRESH BREAD." / "GOOD FOR BOTH OF US.", THE GOOD SPOT, and the first customers walk up.
  { at: S(53), draw: (t, d) => {
    const on = L(53, "On"), moves = L(53, "moves"), gives = L(53, "gives"), coffee = L(53, "Coffee"), good = L(53, "Good");
    const BX = 140, WORST = 1300, TRASH = 1600;
    const bakerHead = 520;
    const labels = (
      <g>
        <Tag x={340} y={bakerHead - 70} s="THE BAKER" size={40} c="#f2d79a" />
        <path d={`M328 ${bakerHead - 58} L340 ${bakerHead - 44} L352 ${bakerHead - 58}`} fill="#f2d79a" stroke={INK} strokeWidth={3} />
        <Tag x={TRASH + 60} y={MG - 220} s="WORST SPOT" size={38} c="#cfd3d8" />
      </g>
    );
    const card = (txt: string, c: string) => <g transform="translate(960 120)"><rect x={-260} y={-56} width={520} height={100} rx={14} fill="#111" opacity={0.75} /><text x={0} y={20} textAnchor="middle" fontFamily={FONT} fontSize={52} fill={c}>{txt}</text></g>;
    const push = (k: number): Pose => ({ ...POSES.push(), fN: walkPose(k / (2 * STRIDE)).fN, fF: walkPose(k / (2 * STRIDE)).fF });
    if (t < on) {
      // every Sunday at five: the cart rolls past the bakery to the trash cans (the counter ticks 1, 2, 3)
      const p = sm(0, on - 12, t, "linear");
      const cx = lerp(-520, WORST, p);
      const week = Math.min(3, 1 + Math.floor((t / on) * 3));
      return (
        <Cam t={t} keys={[{ t: 0, x: 900, y: 600, z: 0.95 }, { t: on, x: 920, y: 600, z: 0.97 }]}>
          <Market f={t} id="j46a" sky="night" trash={TRASH} bakery={BX} />
          <Hero x={340} y={MG - 4} s={1.0} look={BAKER_LOOK} flip={cx > 360} pose={{ ...POSES.idle(t), head: 6 }} hold={bakerHold} />
          <g transform={`translate(${cx} ${MG})`}><CoffeeCart wob={Math.sin(t * 0.5) * 12} open={false} f={t} /></g>
          <You x={cx - 300} y={MG - 4} pose={p < 1 ? push((cx + 520) * 1) : { ...POSES.stand(), head: 10 }} />
          {labels}
          {card(`EVERY SUNDAY 5 AM · WEEK ${week}`, "#cfd3d8")}
        </Cam>
      );
    }
    const lt = t - on;
    const shrink = sm(moves - on - 6, moves - on + 30, lt);
    const free = sm(gives - on, gives - on + 12, lt);
    const go0 = gives - on + 16, go1 = go0 + 80;
    const park = sm(go0, go1, lt, "inOut");
    const cartX = lerp(WORST, CART_X, park);
    const moving = lt > go0 && lt < go1;
    const parked = lt >= go1;
    const bakerPose: Pose = lt < moves - on - 6 ? { ...POSES.idle(lt), head: 6 } : lt < moves - on + 30 ? { ...POSES.push(), lean: 22 } : lt < coffee - on ? POSES.wave(lt) : { ...POSES.idle(lt), hN: [70, 30], head: -4 };
    return (
      <Cam t={lt} keys={[{ t: 0, x: 920, y: 600, z: 0.97 }, { t: go1, x: 820, y: 600, z: 1.0 }, { t: d - on, x: 760, y: 600, z: 1.06 }]}>
        <Market f={t} id="j46b" sky="dawn" trash={TRASH} bakery={BX} bakeryShrink={shrink} />
        {/* the half of the spot he gives away */}
        <rect x={CART_X - 230} y={MG - 300} width={460} height={300} rx={18} fill={GOLD} opacity={0.08 * free * (1 - park)} />
        <rect x={CART_X - 230} y={MG - 300} width={460} height={300} rx={18} fill="none" stroke={GOLD} strokeWidth={6} strokeDasharray="26 16" opacity={free * (1 - sm(go1 - 10, go1 + 10, lt))} />
        <Hero x={lerp(340, 300, shrink)} y={MG - 4} s={1.0} look={BAKER_LOOK} pose={bakerPose} hold={bakerHold} />
        <g transform={`translate(${cartX} ${MG})`}><CoffeeCart f={t} open={parked} wob={moving ? Math.sin(lt * 0.5) * 12 : 0} /></g>
        <You x={parked ? CART_X + 40 : cartX + 300} y={MG - 4} flip={!parked} pose={parked ? serve(lt) : moving ? push((cartX - WORST) * -1) : { ...POSES.idle(lt), head: lt > moves - on ? -6 : 10 }} hold={parked ? apronWorn : undefined} />
        {labels}
        <Bubble t={lt} t0={gives - on} t1={go0 + 20} at={[560, 300]} tip={[360, 490]} text="OVER HERE!" size={46} />
        <Bubble t={lt} t0={coffee - on} t1={good - on - 4} at={[560, 300]} tip={[360, 490]} text="COFFEE NEXT TO|FRESH BREAD." size={42} />
        <Bubble t={lt} t0={good - on} at={[560, 300]} tip={[360, 490]} text="GOOD FOR|BOTH OF US." size={44} />
        {parked && <g opacity={sm(go1, go1 + 12, lt)}><Tag x={1020} y={430} s="THE GOOD SPOT" size={44} c={GOLD} /></g>}
        <Thread id="j46th" a={[360, 560]} b={[CART_X + 40, 560]} p={sm(go1, go1 + 40, lt)} />
        <WalkInQueue t={lt} nAt={(q) => sm(go1 + 10, d - on, q) * 4} x0={CART_X + 330} seed={3} ground={MG} />
        {card("WEEK 4", GOLD)}
      </Cam>
    );
  } },
  // 57 · one Saturday, a dresser down wet stairs; the foot slips
  { at: S(57), draw: (t, d) => {
    const slip = L(57, "foot"), slope = STAIR.sh / STAIR.sw;
    const k = Math.min(t, slip) * 0.8;
    const q = clamp(1 - (k + 200) / (17 * STAIR.sw)); const x = STAIR.x0 + q * 17 * STAIR.sw, y = STAIR.y0 - (x - STAIR.x0) * slope;
    const fall = sm(slip, slip + 12, t, "in");
    return (
      <g>
        <Cam t={t} keys={[{ t: 0, x: x + 100, y: y - 260, z: 1.2 }, { t: slip, x: x + 80, y: y - 240, z: 1.35 }, { t: d, x: x + 60, y: y - 200, z: 1.5 }]}>
          <Stairwell />
          {Array.from({ length: 10 }, (_, i) => <ellipse key={i} cx={STAIR.x0 + i * 2 * STAIR.sw + 40} cy={STAIR.y0 - i * 2 * STAIR.sh + 4} rx={40} ry={5} fill="#cfd8e4" opacity={0.25} />)}
          <You x={x} y={y + fall * 60} flip pose={t < slip ? { ...carryUp(k / 140, -slope), lean: -10, head: 18, hN: [50, -60], hF: [40, -54] } : mixPose({ ...carryUp(slip * 0.8 / 140, -slope), lean: -10 }, { ...POSES.fallBack() }, fall)} rot={fall * -20} />
          <g transform={`translate(${x - 40 - fall * 120} ${y - 380 + fall * 300}) rotate(${fall * -50})`}><rect x={-110} y={-80} width={220} height={160} rx={6} fill="#6b5a48" stroke={INK} strokeWidth={5} />{[0, 1].map((r) => <g key={r}><rect x={-96} y={-66 + r * 72} width={192} height={60} fill="#5a4a3a" stroke={INK} strokeWidth={3} /><circle cx={0} cy={-36 + r * 72} r={6} fill="#c9a35a" /></g>)}</g>
          <Rain f={t} a={0.3} />
        </Cam>
        {t > slip + 10 && t < slip + 16 && <rect x={0} y={0} width={1920} height={1080} fill="#fff" opacity={1 - (t - slip - 10) / 6} />}
      </g>
    );
  } },
  // 58 · that's all it takes: sitting on the stairs holding the wrist, then the brace; 6 WEEKS
  { at: S(58), draw: (t, d) => {
    const brace = L(58, "six");
    return (
      <Cam t={t} keys={[{ t: 0, x: 900, y: 700, z: 1.4 }, { t: d, x: 900, y: 680, z: 1.55 }]}>
        <Stairwell />
        <You x={820} y={STAIR.y0 - 2 * STAIR.sh} pose={{ ...POSES.sit(STAIR.sh * 1.8), lean: 24, head: 36, hN: [60, 50], hF: [50, 44], elbow: 1 }} hold={(j) => <g>{t > brace && braceOn(j)}{t <= brace && [0, 1, 2].map((i) => <path key={i} d={`M${j.wN[0] + 20 + i * 12} ${j.wN[1] - 20 - i * 8} l14 -10`} stroke={RED} strokeWidth={4} opacity={0.5 + 0.5 * Math.sin(t * 0.5 + i)} />)}</g>} />
        <g transform="translate(1180 860) rotate(-30)"><rect x={-110} y={-80} width={220} height={160} rx={6} fill="#6b5a48" stroke={INK} strokeWidth={5} /><path d="M-60 -80 L-20 -20 L-40 40" stroke={INK} strokeWidth={3} fill="none" /></g>
        {t > brace && <Tag x={900} y={420} s="6 WEEKS" size={90} c={RED} a={sm(brace, brace + 10, t)} />}
      </Cam>
    );
  } },
  // 59 · no dishes, no deliveries, no cart ... the jar going backwards to pay the rent
  { at: S(59), draw: (t, d) => {
    const jar = L(59, "The");
    if (t < jar) {
      const items = ["DISHES", "DELIVERIES", "CART"];
      return (
        <Cam t={t} keys={[{ t: 0, x: 960, y: 560, z: 1 }, { t: jar, x: 960, y: 540, z: 1.06 }]}>
          <rect x={-400} y={-400} width={2800} height={2000} fill="#1d1e23" />
          {items.map((s, i) => {
            const x = 420 + i * 540, k = sm(4 + i * 12, 14 + i * 12, t);
            return <g key={i} transform={`translate(${x} 520)`}>
              <circle r={190} fill="#2b2c31" stroke="#44464f" strokeWidth={6} />
              {i === 0 && <g>{Array.from({ length: 6 }, (_, q) => <ellipse key={q} cx={0} cy={60 - q * 22} rx={110} ry={20} fill="#e8e6e0" stroke={INK} strokeWidth={3} />)}</g>}
              {i === 1 && <g transform="translate(20 90) scale(0.62)"><Scooter a={0} lights={false} /></g>}
              {i === 2 && <g transform="translate(0 110) scale(0.5)"><CoffeeCart open={false} f={0} /></g>}
              <path d="M-140 -140 L140 140 M140 -140 L-140 140" stroke={RED} strokeWidth={22} strokeLinecap="round" pathLength={1} strokeDasharray={`${k} 1`} opacity={0.9} />
              <Tag x={0} y={270} s={`NO ${s}`} size={50} c={RED} a={k} />
            </g>;
          })}
        </Cam>
      );
    }
    const lt = t - jar;
    return (
      <Cam t={lt} keys={[{ t: 0, x: 960, y: 560, z: 1 }, { t: d - jar, x: 960, y: 540, z: 1.08 }]}>
        <rect x={-400} y={-400} width={2800} height={2000} fill="#26272c" />
        <rect x={-400} y={810} width={2800} height={60} fill="#55575f" stroke={INK} strokeWidth={5} />
        <g transform="translate(760 812)"><Jar amount={lerp(3500, 1900, sm(0, d - jar, lt))} fill={lerp(0.3, 0.16, sm(0, d - jar, lt))} s={1.15} red /></g>
        <g transform="translate(1340 520)"><Note lines={["RENT DUE", "$1,600"]} s={0.7} rot={5} /></g>
        {[0, 1, 2].map((i) => { const q = clamp((lt - 10 - i * 14) / 18); return q > 0 && q < 1 ? <rect key={i} x={lerp(760, 1340, q) - 40} y={lerp(560, 480, q) - Math.sin(q * Math.PI) * 120} width={80} height={36} rx={4} fill="#93ad7d" stroke="#4c6340" strokeWidth={3} /> : null; })}
      </Cam>
    );
  } },
];
export const keepJobs = { Bus, sleepSit, apronOnShoulder, apronTie, Glow, E, AptKitchen, Keys, APRON, APRON_D, AR };
