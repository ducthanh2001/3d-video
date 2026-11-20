// YouTube thumbnail 1280x720 (composition CafeThumb), drawn in a 1920x1080 box. A fork in the road: the EASY road (wide, flat,
// warm-grey, everybody on it) goes left to the houses with the TV light; the HARD road (narrow, steep, rain, a crashed SHIP
// scooter, a tower of dishes, a couch, boxes) climbs right to a gold café on the hill under one star. YOU, big and bright,
// steps onto the hard one. Text = the two signs only (EASY / HARD), readable at phone size.
import React from "react";
import { AbsoluteFill } from "remotion";
import { KitDefs, Hero, hash } from "../../kit";
import { Defs16, Rain, FONT, GOLD, INK, RED, greyLook, YouTag } from "./draw";
import { SetDefs } from "./sets";
import { LaneDefs } from "./lanes";
import { Couch } from "./props";
import { walkPose, phoneInHand } from "./people";
import { Scooter } from "./jobs";

const House: React.FC<{ x: number; y: number; s: number; seed: number }> = ({ x, y, s, seed }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-110} y={-150} width={220} height={150} fill="#5a5560" stroke={INK} strokeWidth={4} />
    <path d="M-130 -150 L0 -240 L130 -150 Z" fill="#46424c" stroke={INK} strokeWidth={4} />
    <rect x={-84} y={-120} width={90} height={70} fill={hash(seed) < 0.5 ? "#7fa6e0" : "#f0cf8a"} />
    <rect x={30} y={-120} width={54} height={70} fill="#f0cf8a" opacity={0.9} />
    <rect x={-6} y={-60} width={40} height={60} fill="#2c2a30" />
    <circle cx={-40} cy={-85} r={70} fill={hash(seed) < 0.5 ? "#7fa6e0" : "#f0cf8a"} opacity={0.25} filter="url(#k-blur30)" />
  </g>
);

export const CafeThumb: React.FC = () => {
  const roadR = "M960 760 C1060 720 1020 640 1120 610 C1240 575 1200 500 1320 470 C1420 445 1400 380 1500 350 L1580 350 C1480 392 1500 455 1380 488 C1260 520 1300 600 1170 640 C1080 670 1110 740 1040 780 Z";
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1280} height={720} viewBox="0 0 1920 1080">
        <KitDefs /><Defs16 /><SetDefs /><LaneDefs />
        <defs>
          <linearGradient id="th-sky" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#8a8288" /><stop offset="45%" stopColor="#5d5a66" /><stop offset="60%" stopColor="#1c2236" /><stop offset="100%" stopColor="#0b0f1e" /></linearGradient>
          <linearGradient id="th-easy" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stopColor="#9a989c" /><stop offset="100%" stopColor="#6c6a70" /></linearGradient>
          <linearGradient id="th-hard" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stopColor="#3a3830" /><stop offset="100%" stopColor="#2a2a2a" /></linearGradient>
          <radialGradient id="th-cafe" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#ffd77a" stopOpacity={0.95} /><stop offset="45%" stopColor={GOLD} stopOpacity={0.45} /><stop offset="100%" stopColor={GOLD} stopOpacity={0} /></radialGradient>
        </defs>
        {/* sky: dull warm on the easy side, storm on the hard side */}
        <rect width={1920} height={1080} fill="url(#th-sky)" />
        {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={1100 + hash(i) * 820} cy={hash(i + 9) * 380} r={1 + hash(i + 3) * 2} fill="#fff" opacity={0.5} />)}
        {/* the hard side: a steep hill with the café on top, light pouring out */}
        <path d="M940 1080 L940 700 C1150 640 1300 420 1560 300 C1700 260 1820 300 1920 360 L1920 1080 Z" fill="#141826" />
        <circle cx={1560} cy={250} r={330} fill="url(#th-cafe)" />
        {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <line key={i} x1={1560} y1={250} x2={1560 + Math.cos(a) * 420} y2={250 + Math.sin(a) * 420} stroke={GOLD} strokeWidth={10} opacity={0.12} />; })}
        <g transform="translate(1560 340)">
          <rect x={-150} y={-170} width={300} height={170} fill="#5a4a3e" stroke={INK} strokeWidth={6} />
          <path d="M-170 -170 L0 -250 L170 -170 Z" fill="#3b3028" stroke={INK} strokeWidth={6} />
          <rect x={-130} y={-120} width={150} height={100} fill="#ffd77a" />
          <rect x={50} y={-120} width={70} height={120} fill="#ffcc5a" />
          <rect x={-140} y={-176} width={280} height={56} rx={8} fill="#1d1712" stroke={GOLD} strokeWidth={5} />
          <text x={0} y={-133} textAnchor="middle" fontFamily={FONT} fontSize={46} letterSpacing={8} fill={GOLD}>CAFÉ</text>
        </g>
        <g transform="translate(1560 60)"><circle r={60} fill={GOLD} opacity={0.5} filter="url(#k-blur30)" /><path d="M0 -44 L10 -10 L44 0 L10 10 L0 44 L-10 10 L-44 0 L-10 -10 Z" fill="#fff6d8" /></g>
        {/* the easy side: houses with the TV light, a flat horizon */}
        <rect x={0} y={560} width={960} height={520} fill="#7a777c" />
        {[80, 300, 520, 740].map((x, i) => <House key={i} x={x} y={600} s={0.9 - (i % 2) * 0.1} seed={i + 3} />)}
        {/* the roads */}
        <path d="M560 1080 L1360 1080 L1040 780 L960 760 Z" fill="#5a585e" />
        <path d="M960 760 L180 600 L0 620 L0 760 L760 1080 L1040 780 Z" fill="url(#th-easy)" />
        {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${880 - i * 140} ${745 - i * 28} l-80 -16`} stroke="#e8e6dc" strokeWidth={10} opacity={0.7} />)}
        <path d={roadR} fill="#5a564c" stroke="#8a8478" strokeWidth={6} />
        {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M${1000 + hash(i) * 500} ${730 - hash(i + 5) * 380} l${10 + hash(i + 2) * 20} ${6 + hash(i + 8) * 14} l${-6} ${12}`} stroke="#111" strokeWidth={3} fill="none" />)}
        {/* obstacles on the hard road */}
        <g transform="translate(1110 700) rotate(-18) scale(0.55)"><Scooter a={0} broken lights={false} /></g>
        <g transform="translate(1480 480)">{Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={0} cy={-i * 13} rx={44} ry={9} fill="#e8e6e0" stroke={INK} strokeWidth={3} />)}</g>
        <g transform="translate(1410 470) rotate(-14) scale(0.45)"><Couch w={300} /></g>
        {[0, 1, 2].map((i) => <rect key={i} x={1180 + i * 26} y={612 - i * 40} width={70} height={46} fill="#8a6b4a" stroke={INK} strokeWidth={3} />)}
        <Rain f={40} a={0.55} n={160} x0={980} x1={1920} y0={-50} y1={1080} />
        {/* the crowd on the easy road, small, walking away to the left with phones */}
        {Array.from({ length: 11 }, (_, i) => {
          const x = 860 - i * 75 - (i % 3) * 20, y = 700 + (i % 3) * 30 - i * 6, s = 0.42 - i * 0.015;
          return <Hero key={i} x={x} y={y} s={s} flip look={greyLook(120 + (i * 13) % 50)} pose={walkPose(i * 0.27, { phone: i % 2 === 0, energy: 0.9 })} hold={i % 2 === 0 ? phoneInHand : undefined} shadow={0.2} />;
        })}
        {/* the signpost at the fork */}
        <rect x={948} y={230} width={20} height={530} fill="#2a2a2a" />
        <g transform="translate(958 420)">
          <path d="M-20 -50 L-330 -50 L-380 0 L-330 50 L-20 50 Z" fill="#e8e6dc" stroke={INK} strokeWidth={8} />
          <text x={-190} y={34} textAnchor="middle" fontFamily={FONT} fontSize={96} letterSpacing={4} fill="#5a5860">EASY</text>
        </g>
        <g transform="translate(958 290)">
          <path d="M20 -56 L350 -56 L410 0 L350 56 L20 56 Z" fill={RED} stroke={INK} strokeWidth={8} />
          <text x={205} y={36} textAnchor="middle" fontFamily={FONT} fontSize={104} letterSpacing={4} fill="#fff">HARD</text>
        </g>
        {/* YOU, big and bright, stepping onto the hard road */}
        <circle cx={1220} cy={780} r={260} fill="#fff" opacity={0.12} filter="url(#k-blur30)" />
        <Hero x={1200} y={1065} s={1.45} pose={{ ...walkPose(0.3, { energy: 1 }), lean: 18, head: -16 }} look={{ body: "#f7f7f5", far: "#b9b9b9", ink: "#0b0b0d", glow: 0.7, glowColor: "#fff" }} shadow={0.4} />
        <YouTag x={1225} y={1065 - 430 * 1.45} s={1.5} />
      </svg>
    </AbsoluteFill>
  );
};
