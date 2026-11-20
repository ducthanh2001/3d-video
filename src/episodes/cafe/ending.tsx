// Fixes and the new ending (they replace the older shots that start on the same frame):
// 61 the 6:10 woman with the umbrella held properly · 63 the keys handed over hand to hand onto the cart counter ·
// 72 from inside the café: the kid outside is labelled ANOTHER YOU, YOU remembers the first day (thought bubble) ·
// 73 from the street: the HIRING sign taped on the glass, readable from outside; the kid stops to read it.
import React from "react";
import { clamp, lerp, Hero, POSES, STRIDE, LOOK_GREY } from "../../kit";
import type { Joints, Pose } from "../../kit";
import { Cam, Bubble, ThinkPic, Thread, Rain, Tag, GOLD, INK, FONT, sm, greyLook } from "./draw";
import { Street, Market, CornerShop } from "./sets";
import { CoffeeCart, Keys } from "./props";
import { You, Lane, walkPose, apronWorn, coatOn, APRON, APRON_D } from "./people";
import { BAKER_LOOK, bakerHold } from "./jobs";
import type { Shot } from "./shots1";
import { S } from "./timing";

const CART_X = 620, MG = 940;
const serve = (t: number): Pose => ({ hip: [0, -188], lean: 8, head: 14, hN: [70 + Math.sin(t * 0.18) * 14, 40], hF: [58, 54], elbow: 1, fN: [16, 0], fF: [-16, 0] });

/** a black umbrella held by its shaft in the near hand, canopy over the head, hook handle below the fist */
const umbrella = (j: Joints) => {
  const [hx, hy] = j.wN, top = hy - 210;
  return (
    <g>
      <path d={`M${hx} ${hy + 6} q0 26 -16 26 q-12 0 -12 -12`} stroke="#222" strokeWidth={6} fill="none" strokeLinecap="round" />
      <line x1={hx} y1={hy} x2={hx} y2={top - 20} stroke="#222" strokeWidth={6} />
      <path d={`M${hx - 150} ${top + 70} Q${hx - 140} ${top - 40} ${hx} ${top - 50} Q${hx + 140} ${top - 40} ${hx + 150} ${top + 70} q-25 -18 -50 0 q-25 -18 -50 0 q-25 -18 -50 0 q-25 -18 -50 0 q-25 -18 -50 0 q-25 -18 -50 0 Z`} fill="#1d1e22" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      {[-100, -50, 0, 50, 100].map((dx) => <path key={dx} d={`M${hx} ${top - 50} Q${hx + dx * 0.9} ${top} ${hx + dx * 1.5} ${top + 62}`} stroke="#33353b" strokeWidth={3} fill="none" />)}
      <path d={`M${hx - 120} ${top + 10} Q${hx - 60} ${top - 40} ${hx} ${top - 44}`} stroke="#fff" strokeWidth={4} opacity={0.15} fill="none" />
    </g>
  );
};
const UMBRELLA_ARM = { hN: [44, -26] as [number, number], elbow: 1 };

/** the apron folded over a shoulder (for the kid at the end, as the narration says) */
const kidApron = (j: Joints) => (
  <g>
    <path d={`M${j.sh[0] - 14} ${j.sh[1] - 10} q22 -10 40 4 l-10 84 q-14 6 -30 0 z`} fill={APRON} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <path d={`M${j.sh[0] + 22} ${j.sh[1] + 70} q10 30 -4 46`} stroke={APRON_D} strokeWidth={4} fill="none" />
  </g>
);
const KID_LOOK = { ...LOOK_GREY, body: "#f2f2ee", far: "#b9b9b9", glow: 0.3, glowColor: "#ffffff" };

/** the first day, as YOU remembers it: the crowd walking home, one figure the other way (for a thought bubble, 360 x 220) */
const Memory: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={0} y={0} width={360} height={220} rx={30} fill="#d9c7a6" />
    <rect x={0} y={150} width={360} height={70} fill="#b9a688" />
    <line x1={0} y1={150} x2={360} y2={150} stroke="#8a7a62" strokeWidth={3} />
    {Array.from({ length: 6 }, (_, i) => { const x = ((i * 70 - t * 1.4) % 420 + 420) % 420 - 30; return <Hero key={i} x={x} y={140} s={0.24} flip pose={walkPose((t * 1.4) / (2 * STRIDE * 0.9 * 0.24) + i * 0.3)} look={{ ...greyLook(110), glow: 0 }} shadow={0} />; })}
    <Hero x={60 + ((t * 1.2) % 260)} y={200} s={0.3} pose={walkPose((t * 1.2) / (2 * STRIDE * 0.9 * 0.3))} look={{ body: "#fff", far: "#ccc", ink: "#0b0b0d", glow: 0 }} shadow={0} />
    <text x={180} y={34} textAnchor="middle" fontFamily={FONT} fontSize={24} letterSpacing={3} fill="#5a4a36">2 YEARS AGO</text>
  </g>
);

export const SHOTS_END: Shot[] = [
  // 61 · 6:10 in the rain: she walks up holding the umbrella by the shaft, over her head
  { at: S(68), draw: (t, d) => {
    const x = lerp(1700, 1000, sm(0, d * 0.8, t));
    const walking = t < d * 0.8;
    const base: Pose = walking ? walkPose((1700 - x) / (2 * STRIDE * 0.9), { energy: 0.9 }) : POSES.idle(t);
    return (
      <Cam t={t} keys={[{ t: 0, x: 960, y: 560, z: 0.95 }, { t: d, x: 1000, y: 580, z: 1.05 }]}>
        <Market f={t} id="e61" sky="rain" trash={null} bakery={140} bakeryShrink={1} />
        <Hero x={300} y={MG - 4} look={BAKER_LOOK} pose={{ ...POSES.idle(t), head: 6 }} hold={bakerHold} />
        <g transform={`translate(${CART_X} ${MG})`}><CoffeeCart f={t} /></g>
        <You x={CART_X + 40} y={MG - 4} pose={serve(t)} hold={apronWorn} />
        <Hero x={x} y={MG} flip look={LOOK_GREY} pose={{ ...base, ...UMBRELLA_ARM }} behind={coatOn()} hold={umbrella} />
        <Rain f={t} a={0.6} />
        <Tag x={1620} y={140} s="6:10 AM" size={60} c={GOLD} />
      </Cam>
    );
  } },
  // 63 · she owns the corner building: half rent, and she puts the keys on YOUR counter, hand to hand
  { at: S(70), draw: (t, d) => {
    const turn = d * 0.4, reach = sm(d * 0.44, d * 0.58, t), drop = d * 0.6, take = sm(d * 0.7, d * 0.8, t);
    const landed = t >= drop;
    const bounce = landed ? Math.abs(Math.sin((t - drop) * 0.5)) * Math.exp(-(t - drop) * 0.2) * 12 : 0;
    const woman: Pose = t < turn ? POSES.point() : { ...POSES.stand(), hN: [lerp(20, 128, reach) * (landed ? 1 - sm(drop + 6, drop + 20, t) * 0.8 : 1), lerp(130, 36, reach)], elbow: 1, head: lerp(0, 14, reach) };
    return (
      <Cam t={t} keys={[{ t: 0, x: 860, y: 560, z: 1.0 }, { t: turn, x: 1200, y: 560, z: 0.9 }, { t: d * 0.5, x: 820, y: 640, z: 1.35 }, { t: d, x: 800, y: 660, z: 1.5 }]}>
        <Street f={t} sky="rain" rain id="e63" clock={[6, 12]} corner={<CornerShop f={t} cafe={0} lease={2} x={1500} />} />
        <g transform={`translate(${CART_X} 920)`}><CoffeeCart f={t} /></g>
        <You x={CART_X + 40} y={916} pose={{ ...POSES.stand(), head: lerp(0, 22, reach), hN: [lerp(20, 128, take), lerp(130, 36, take)], elbow: 1 }} hold={apronWorn} />
        <Hero x={960} y={920} flip={t > turn} look={LOOK_GREY} pose={woman} behind={coatOn()} hold={(j) => !landed ? <g transform={`translate(${j.wN[0]} ${j.wN[1] - 6}) scale(0.42)`}><Keys glow={0.4 * reach} /></g> : null} />
        {landed && <g transform={`translate(${take > 0.9 ? lerp(800, 790, take) : 800} ${636 - bounce})`}><Keys s={0.42} rot={84} glow={0.6 + 0.9 * sm(drop, drop + 20, t)} /></g>}
        <Thread id="e63th" a={[1500, 500]} b={[800, 636]} p={sm(drop + 4, drop + 40, t)} w={10} />
        <Tag x={1500} y={180} s="HALF RENT. FIRST YEAR." size={52} c={GOLD} a={sm(d * 0.2, d * 0.3, t) * (1 - sm(d * 0.45, d * 0.5, t))} />
        <Rain f={t} a={0.55} />
      </Cam>
    );
  } },
  // 72 · from inside: everyone goes home, one kid turns right with an apron on his shoulder (ANOTHER YOU); YOU remembers
  { at: S(79), draw: (t, d) => {
    const kx = 1000 + t * 3.6;
    return (
      <Cam t={t} keys={[{ t: 0, x: 960, y: 560, z: 1 }, { t: d, x: 1000, y: 560, z: 1.08 }]}>
        <rect x={-400} y={-400} width={2800} height={2000} fill="#2b2620" />
        <rect x={-400} y={-400} width={2800} height={2000} fill={GOLD} opacity={0.06} />
        <rect x={380} y={140} width={1160} height={700} fill="#3a3f4a" />
        <svg x={380} y={140} width={1160} height={700} viewBox="0 0 1920 1160">
          <Street f={t + 300} sky="dusk" id="e72in" clock={[5, 6]} />
          <Lane t={t + 300} n={14} seed={9} xMin={-200} xMax={2200} ground={890} s={0.95} tone={140} />
          <Hero x={kx} y={915} s={0.9} look={KID_LOOK} pose={walkPose((t * 3.6) / (2 * STRIDE * 0.9 * 0.9), { energy: 0.9 })} hold={kidApron} />
          <g opacity={sm(10, 22, t)}><Tag x={kx} y={480} s="ANOTHER YOU" size={64} c={GOLD} /><path d={`M${kx - 16} 498 L${kx} 516 L${kx + 16} 498`} fill={GOLD} stroke={INK} strokeWidth={3} /></g>
        </svg>
        <rect x={380} y={140} width={1160} height={700} fill="url(#cf-winlight)" />
        <rect x={380} y={140} width={1160} height={700} fill="none" stroke="#1d1a16" strokeWidth={30} />
        <You x={470} y={1080} s={1.5} pose={{ ...POSES.stand(), head: -2, hF: [-6, 120] }} hold={apronWorn} tag={0} />
        <ThinkPic t={t} t0={40} at={[300, 290]} tip={[470, 470]} w={360} h={220} clip><Memory t={t} /></ThinkPic>
      </Cam>
    );
  } },
  // 73 · from the street: YOU tapes the sign on the inside of the glass; it reads from outside; the kid stops and reads it
  { at: S(80), draw: (t, d) => {
    const stopAt = 98;
    const kx = Math.min(1000 + t * 4.6, 1000 + stopAt * 4.6);
    const stopped = t >= stopAt;
    const sign = sm(6, 18, t, "out");
    return (
      <Cam t={t} keys={[{ t: 0, x: 900, y: 600, z: 1.15 }, { t: d, x: 1100, y: 600, z: 1.15 }]}>
        <Street f={t + 500} sky="dusk" id="e73" clock={[5, 8]} corner={<CornerShop f={t} cafe={1} x={960} />} />
        <defs><clipPath id="e73win"><rect x={540} y={540} width={560} height={300} /></clipPath></defs>
        <g clipPath="url(#e73win)" opacity={0.85}><You x={800} y={900} s={0.95} pose={{ ...POSES.stand(), hN: [70, lerp(40, -90, sign) * (1 - sm(30, 44, t)) + 40 * sm(30, 44, t)], hF: [60, lerp(50, -80, sign) * (1 - sm(30, 44, t)) + 50 * sm(30, 44, t)], elbow: -1 }} hold={apronWorn} tag={0} /></g>
        <rect x={540} y={540} width={560} height={300} fill="#f2b640" opacity={0.12} />
        <g opacity={sign} transform="translate(860 640) rotate(-2)">
          <rect x={-150} y={-70} width={300} height={140} fill="#f4f0e6" stroke="#cfc8b8" strokeWidth={3} />
          <text x={0} y={-12} textAnchor="middle" fontFamily={FONT} fontSize={50} fill={INK}>HIRING.</text>
          <text x={0} y={48} textAnchor="middle" fontFamily={FONT} fontSize={50} fill="#a8761a">WILL TEACH.</text>
          {[[-140, -60], [140, -60], [-140, 60], [140, 60]].map(([x, y], i) => <rect key={i} x={x - 18} y={y - 7} width={36} height={14} fill="#e8e1b8" opacity={0.85} transform={`rotate(${i % 2 ? 30 : -30} ${x} ${y})`} />)}
        </g>
        <path d="M560 560 L640 560 L570 700 Z" fill="#fff" opacity={0.1} />
        <Lane t={t + 500} n={4} seed={21} xMin={-400} xMax={2600} ground={890} s={0.92} tone={130} />
        <Hero x={kx} y={915} s={0.9} flip={stopped && t > stopAt + 8} look={KID_LOOK} pose={stopped ? { ...POSES.stand(), head: -14 } : walkPose((t * 4.6) / (2 * STRIDE * 0.9 * 0.9), { energy: 0.9 })} hold={kidApron} />
        <Tag x={kx} y={440} s="ANOTHER YOU" size={44} c={GOLD} /><path d={`M${kx - 12} 452 L${kx} 466 L${kx + 12} 452`} fill={GOLD} stroke={INK} strokeWidth={3} />
        {stopped && <Bubble t={t} t0={stopAt + 14} at={[kx + 150, 330]} tip={[kx + 10, 500]} kind="think" text="WILL TEACH?" size={40} />}
      </Cam>
    );
  } },
];
export const keepEnd = { clamp, Thread, ThinkPic };
