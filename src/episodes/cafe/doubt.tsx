// "The question" (lines 32-36) and its echo on the kitchen floor (line 55): the doubt the story climbs out of.
// 32 kitchen table at night, then the receipt (top view) with the math: 12 YEARS · 33 overhead on the bed, the question in a red
// thought bubble · 34-35 a slow dolly along the shelf of things YOU quit (guitar, gym, online course) and the CAFÉ jar joins them ·
// 36 the alarm set to 4:30, then the dark street at 4:45 with one lit window · 55 the question comes back.
import React from "react";
import { clamp, lerp, hash, Hero, POSES } from "../../kit";
import type { Pose } from "../../kit";
import { Cam, Bubble, Glow, Tag, GOLD, RED, INK, HAND, FONT, sm, greyLook } from "./draw";
import { Street, AptKitchen, Stars } from "./sets";
import { Jar, Clock, Napkin } from "./props";
import { You, walkPose, apronOnShoulder, apronWorn, braceOn, sitFloor, phoneInHand } from "./people";
import type { Shot } from "./shots1";
import { S, E, WW, WF } from "./timing";
import { STRIDE } from "../../kit";

const L = (i: number, w: string) => WW(i, w) - S(i);

/** handwritten text that writes itself left to right (p 0..1) */
const Write: React.FC<{ x: number; y: number; text: string; p: number; size?: number; c?: string; id: string; anchor?: "start" | "middle" }> = ({ x, y, text, p, size = 54, c = "#26304a", id, anchor = "start" }) => {
  if (p <= 0) return null;
  const w = text.length * size * 0.8;
  const x0 = anchor === "middle" ? x - w / 2 : x;
  return (
    <g>
      <defs><clipPath id={id}><rect x={x0 - 10} y={y - size * 1.2} width={(w + 20) * clamp(p)} height={size * 1.6} /></clipPath></defs>
      <text x={x} y={y} textAnchor={anchor} fontFamily={HAND} fontWeight={700} fontSize={size} fill={c} clipPath={`url(#${id})`}>{text}</text>
    </g>
  );
};

/** the receipt, top view, centred at 0,0 (~ 560 x 1000) */
const Receipt: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => {
  const lines = ["$4,000 in 6 months", "= $8,000 a year", "$100,000 / $8,000", "= 12.5 YEARS"];
  const step = (t1 - t0) / lines.length;
  return (
    <g>
      <path d="M-290 -520 L290 -520 L290 500 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 L-290 500 Z" fill="#000" opacity={0.4} transform="translate(16 20)" filter="url(#k-blur30)" />
      <path d="M-290 -520 L290 -520 L290 500 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 l-24 18 l-24 -18 L-290 500 Z" fill="#f4f1ea" stroke="#cfc8b8" strokeWidth={3} />
      {/* printed side, faded through the paper */}
      <g opacity={0.35} fontFamily='"Consolas", monospace' fontSize={26} fill="#555">
        <text x={0} y={-470} textAnchor="middle" fontWeight={700}>GROCERY</text>
        {["MILK 2%        3.49", "BREAD          2.99", "EGGS 12        4.19", "OAT MILK       5.49"].map((r, i) => <text key={i} x={-250} y={-420 + i * 34}>{r}</text>)}
        <text x={-250} y={-270}>TOTAL         16.16</text>
      </g>
      <line x1={-260} y1={-230} x2={260} y2={-230} stroke="#bbb" strokeWidth={2} strokeDasharray="6 8" />
      {lines.map((l, i) => <Write key={i} id={`rc${i}`} x={-250} y={-130 + i * 140} text={l} p={(t - t0 - i * step) / (step * 0.85)} size={i === 3 ? 60 : 42} c={i === 3 ? RED : "#26304a"} />)}
      {t > t1 && <ellipse cx={10} cy={286} rx={270} ry={70} fill="none" stroke={RED} strokeWidth={6} strokeDasharray={`${clamp((t - t1) / 14) * 1100} 1200`} transform="rotate(-3)" />}
      <g transform={`translate(${lerp(-200, 200, ((t - t0) / step) % 1)} ${-150 + Math.min(3, Math.floor((t - t0) / step)) * 140}) rotate(-35)`} opacity={t < t1 + 6 ? 1 : 0}>
        <rect x={-9} y={-190} width={18} height={190} fill="#2c4a8a" stroke={INK} strokeWidth={3} /><path d="M-9 0 L0 24 L9 0 Z" fill="#ddd" stroke={INK} strokeWidth={3} />
      </g>
    </g>
  );
};

/** a dark room corner with a shelf of things YOU quit (dolly from left to right). x of each spot: */
const SPOTS = [400, 1200, 2000, 2800];
const QuitShelf: React.FC<{ t: number; lit: number[]; jar: number; jarTag: number }> = ({ t, lit, jar, jarTag }) => (
  <g>
    <rect x={-800} y={-400} width={4600} height={2000} fill="#15161b" />
    {Array.from({ length: 46 }, (_, i) => <rect key={i} x={-800 + i * 100} y={-400} width={2} height={1300} fill="#1c1d23" />)}
    <rect x={-800} y={900} width={4600} height={600} fill="#1b1a1d" />
    {Array.from({ length: 30 }, (_, i) => <line key={i} x1={-800 + i * 160} y1={900} x2={-900 + i * 175} y2={1500} stroke="#232227" strokeWidth={4} />)}
    {SPOTS.map((x, i) => <g key={i} opacity={0.25 + 0.75 * clamp(lit[i])}>
      <path d={`M${x} -200 L${x - 330} 900 L${x + 330} 900 Z`} fill="#cfe0ff" opacity={0.07} />
      <ellipse cx={x} cy={905} rx={330} ry={40} fill="#cfe0ff" opacity={0.08} />
    </g>)}
    {/* the guitar, a string snapped, dust */}
    <g transform={`translate(${SPOTS[0]} 900) rotate(-12)`}>
      <ellipse cx={0} cy={-120} rx={120} ry={110} fill="#5a4636" stroke={INK} strokeWidth={6} />
      <ellipse cx={0} cy={-270} rx={88} ry={80} fill="#5a4636" stroke={INK} strokeWidth={6} />
      <circle cx={0} cy={-210} r={34} fill="#1d1712" />
      <rect x={-16} y={-640} width={32} height={380} fill="#3a2b20" stroke={INK} strokeWidth={5} />
      <rect x={-26} y={-720} width={52} height={90} rx={8} fill="#2c2018" stroke={INK} strokeWidth={5} />
      {[-8, 0, 8].map((dx, i) => <line key={i} x1={dx} y1={-630} x2={dx} y2={i === 2 ? -400 : -90} stroke="#cfcfcf" strokeWidth={2} />)}
      <path d="M8 -400 q30 30 10 70" stroke="#cfcfcf" strokeWidth={2} fill="none" />
      {Array.from({ length: 30 }, (_, i) => <circle key={i} cx={-90 + hash(i) * 180} cy={-200 + hash(i + 9) * 160} r={2} fill="#aaa" opacity={0.35} />)}
    </g>
    {/* gym: bag, two dumbbells, the membership card */}
    <g transform={`translate(${SPOTS[1]} 900)`}>
      <path d="M-200 0 Q-210 -150 -120 -160 L120 -160 Q210 -150 200 0 Z" fill="#2f3440" stroke={INK} strokeWidth={6} />
      <path d="M-90 -160 Q0 -260 90 -160" stroke="#222" strokeWidth={12} fill="none" />
      {[-130, 150].map((x, i) => <g key={i} transform={`translate(${x + 160 * (i ? 0.6 : -0.4)} -26)`}><rect x={-60} y={-8} width={120} height={16} fill="#777" /><rect x={-70} y={-26} width={22} height={52} rx={6} fill="#444" stroke={INK} strokeWidth={4} /><rect x={48} y={-26} width={22} height={52} rx={6} fill="#444" stroke={INK} strokeWidth={4} /></g>)}
      <g transform="translate(40 -230) rotate(8)"><rect x={-90} y={-56} width={180} height={112} rx={10} fill="#d8dce4" stroke={INK} strokeWidth={4} /><text x={0} y={-12} textAnchor="middle" fontFamily={FONT} fontSize={30} fill={INK}>GYM</text><text x={0} y={30} textAnchor="middle" fontFamily='"Consolas", monospace' fontSize={20} fill="#555">MEMBER</text></g>
    </g>
    {/* the online course on an old laptop: 12% */}
    <g transform={`translate(${SPOTS[2]} 900)`}>
      <rect x={-200} y={-120} width={400} height={120} fill="#2b2a2e" stroke={INK} strokeWidth={5} />
      <path d="M-170 -120 L-150 -370 L150 -370 L170 -120 Z" fill="#1a1b20" stroke={INK} strokeWidth={6} />
      <rect x={-140} y={-350} width={280} height={210} fill="#3b4b62" opacity={0.85} />
      <text x={0} y={-300} textAnchor="middle" fontFamily={FONT} fontSize={30} fill="#dfe8f0">LESSON 3 OF 25</text>
      <rect x={-110} y={-250} width={220} height={22} rx={10} fill="#1d2430" /><rect x={-110} y={-250} width={26} height={22} rx={10} fill="#8fc0ff" />
      <text x={0} y={-180} textAnchor="middle" fontFamily={FONT} fontSize={44} fill="#8fc0ff">12%</text>
      <circle cx={0} cy={-250} r={180} fill="#8fc0ff" opacity={0.1} filter="url(#k-blur30)" />
    </g>
    {/* tags: the year each one stopped */}
    {["QUIT 2019", "QUIT 2021", "QUIT 2023"].map((s, i) => <g key={i} opacity={clamp(lit[i])} transform={`translate(${SPOTS[i] + 170} 560) rotate(${i % 2 ? 6 : -5})`}>
      <line x1={-40} y1={-70} x2={0} y2={-24} stroke="#999" strokeWidth={2} />
      <rect x={-90} y={-26} width={180} height={60} rx={6} fill="#efe9dc" stroke={INK} strokeWidth={3} /><text x={0} y={16} textAnchor="middle" fontFamily={FONT} fontSize={30} fill={INK}>{s}</text>
    </g>)}
    {/* the CAFÉ jar, put on the same shelf */}
    <g transform={`translate(${SPOTS[3]} ${lerp(600, 900, jar)})`} opacity={clamp(jar * 3)}><Jar amount={4000} fill={0.22} s={1.05} /></g>
    <g opacity={jarTag} transform={`translate(${SPOTS[3] + 210} 520) rotate(-6)`}>
      <line x1={-40} y1={-70} x2={0} y2={-24} stroke="#999" strokeWidth={2} />
      <rect x={-96} y={-26} width={192} height={60} rx={6} fill="none" stroke={RED} strokeWidth={4} strokeDasharray="12 8" /><text x={0} y={16} textAnchor="middle" fontFamily={FONT} fontSize={30} fill={RED}>QUIT 20??</text>
    </g>
  </g>
);

const Alarm: React.FC<{ t: number; h: number; m: number; ring?: number }> = ({ t, h, m, ring = 0 }) => {
  const r = Math.sin(t * 1.6) * 6 * ring;
  return (
    <g transform={`rotate(${r})`}>
      <ellipse cx={0} cy={6} rx={170} ry={20} fill="#000" opacity={0.4} />
      <circle cx={-90} cy={-300} r={46} fill="#9a9ca4" stroke={INK} strokeWidth={5} /><circle cx={90} cy={-300} r={46} fill="#9a9ca4" stroke={INK} strokeWidth={5} />
      <rect x={-140} y={-280} width={280} height={260} rx={130} fill="#2b2d34" stroke={INK} strokeWidth={6} />
      <g transform="translate(0 -150)"><Clock x={0} y={0} r={110} h={h} m={m} /></g>
      <path d="M-100 -10 L-130 20 M100 -10 L130 20" stroke={INK} strokeWidth={10} strokeLinecap="round" />
    </g>
  );
};

export const SHOTS_DOUBT: Shot[] = [
  // 32 · night, the kitchen table, one lamp; YOU writes on a receipt
  { at: S(33), draw: (t, d) => {
    const pose: Pose = { ...POSES.sit(150), lean: 30, head: 34, hN: [86, 56 + Math.sin(t * 0.7) * 3], hF: [70, 70], elbow: 1 };
    return (
      <Cam t={t} keys={[{ t: 0, x: 900, y: 600, z: 1.15 }, { t: d, x: 960, y: 640, z: 1.35, e: "linear" }]}>
        <AptKitchen f={t} />
        <rect x={-600} y={-300} width={3200} height={1600} fill="#000" opacity={0.35} />
        <path d="M980 0 L620 1000 L1380 1000 Z" fill="#ffe8bf" opacity={0.09} />
        <line x1={980} y1={-300} x2={980} y2={110} stroke="#222" strokeWidth={4} />
        <path d="M920 150 L1040 150 L1010 110 L950 110 Z" fill="#2b2c31" stroke={INK} strokeWidth={4} /><circle cx={980} cy={160} r={14} fill="#fff1cf" />
        <circle cx={980} cy={180} r={160} fill="#ffe4b0" opacity={0.25} filter="url(#k-blur30)" />
        {/* table + chair */}
        <rect x={560} y={760} width={780} height={26} fill="#4a3f34" stroke={INK} strokeWidth={5} />
        <rect x={590} y={786} width={18} height={170} fill="#3a3128" /><rect x={1300} y={786} width={18} height={170} fill="#3a3128" />
        <g><rect x={690} y={790} width={130} height={16} fill="#4a3f34" stroke={INK} strokeWidth={3} /><rect x={694} y={806} width={12} height={150} fill="#3a3128" /><rect x={800} y={806} width={12} height={150} fill="#3a3128" /><rect x={690} y={600} width={14} height={200} fill="#4a3f34" stroke={INK} strokeWidth={3} />{[640, 690, 740].map((y) => <rect key={y} x={690} y={y} width={30} height={10} fill="#4a3f34" />)}</g>
        <You x={760} y={955} pose={pose} tag={0.8} />
        <rect x={880} y={748} width={110} height={12} fill="#f4f1ea" />
        <g transform="translate(1180 760)"><Jar amount={4000} fill={0.22} s={0.42} /></g>
      </Cam>
    );
  } },
  { at: WW(33, "At"), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 520, z: 0.92 }, { t: d, x: 960, y: 620, z: 1.08, e: "linear" }]}>
      <rect x={-400} y={-400} width={2800} height={2000} fill="url(#cf-wood)" />
      <rect x={-400} y={-400} width={2800} height={2000} fill="#000" opacity={0.3} />
      <ellipse cx={960} cy={440} rx={700} ry={500} fill="#ffe4b0" opacity={0.1} filter="url(#k-blur30)" />
      <g transform="translate(960 560) rotate(-2)"><Receipt t={t} t0={4} t1={WW(33, "12") - WW(33, "At") + 4} /></g>
    </Cam>
  ) },
  // 33 · overhead on the bed: eyes on the ceiling; the question
  { at: S(34), draw: (t, d) => {
    const q = L(34, "Why");
    return (
      <Cam t={t} keys={[{ t: 0, x: 960, y: 560, z: 1.0 }, { t: d, x: 1000, y: 540, z: 1.22, e: "linear" }]} drift={0.3}>
        <rect x={-400} y={-400} width={2800} height={2000} fill="#121318" />
        {Array.from({ length: 20 }, (_, i) => <rect key={i} x={-400} y={-400 + i * 100} width={2800} height={3} fill="#191a20" />)}
        {/* the bed from above */}
        <rect x={340} y={290} width={1260} height={600} rx={26} fill="#2a2c34" stroke={INK} strokeWidth={8} />
        <rect x={360} y={330} width={260} height={520} rx={40} fill="#d6d6d2" opacity={0.85} />
        <rect x={1640} y={420} width={200} height={200} rx={10} fill="#24262e" stroke={INK} strokeWidth={5} />
        <g transform="translate(1740 520) scale(0.36)"><Alarm t={t} h={1} m={40} /></g>
        <g transform="translate(960 600) rotate(-90)">
          <Hero x={0} y={0} s={1.15} pose={{ ...POSES.stand(), head: 0, hN: [10, 130], hF: [-6, 130] }} look={{ body: "#f7f7f5", far: "#b9b9b9", ink: "#0b0b0d", glow: 0.35, glowColor: "#fff" }} shadow={0} />
        </g>
        <path d="M700 320 L1590 320 Q1610 600 1590 880 L700 880 Q640 600 700 320 Z" fill="#555a68" stroke={INK} strokeWidth={6} />
        {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${740 + i * 110} 330 q20 270 0 540`} stroke="#4a4f5c" strokeWidth={6} fill="none" />)}
        <g transform="translate(420 700) rotate(-80)"><rect x={-22} y={-38} width={44} height={76} rx={8} fill="#111" /><rect x={-18} y={-32} width={36} height={60} fill="#8fc0ff" opacity={0.5} /></g>
        <circle cx={420} cy={700} r={120} fill="#8fc0ff" opacity={0.1} filter="url(#k-blur30)" />
        <rect x={-400} y={-400} width={2800} height={2000} fill="#ff4b3e" opacity={0.08 * sm(q, q + 20, t)} />
        <Bubble t={t} t0={q} at={[1150, 300]} tip={[620, 560]} kind="think" text="WHY DO YOU|ALWAYS [FAIL]?" size={58} />
      </Cam>
    );
  } },
  // 34-35 · dolly along the shelf of things YOU quit; then the jar is set down next to them
  { at: S(35), draw: (t) => {
    const g = L(35, "guitar"), y = L(35, "gym"), o = L(35, "online");
    const x = t < g ? 300 : t < y ? lerp(SPOTS[0], SPOTS[1], sm(y - 14, y + 6, t)) : t < o ? lerp(SPOTS[1], SPOTS[2], sm(o - 14, o + 6, t)) : SPOTS[2];
    const xx = t < y - 14 ? lerp(200, SPOTS[0], sm(0, g + 6, t)) : x;
    return (
      <Cam t={t} keys={[{ t: 0, x: xx, y: 560, z: 1.0 }]} drift={0.3}>
        <QuitShelf t={t} lit={[sm(g - 4, g + 6, t), sm(y - 4, y + 6, t), sm(o - 4, o + 6, t), 0]} jar={0} jarTag={0} />
      </Cam>
    );
  } },
  { at: S(36), draw: (t, d) => {
    const c = L(36, "caf");
    return (
      <Cam t={t} keys={[{ t: 0, x: SPOTS[2], y: 560, z: 1.0 }, { t: c, x: SPOTS[3] - 120, y: 560, z: 1.0 }, { t: d, x: SPOTS[1] + 600, y: 520, z: 0.62, e: "inOut" }]} drift={0.3}>
        <QuitShelf t={t} lit={[1, 1, 1, sm(c - 4, c + 6, t)]} jar={sm(c - 6, c + 14, t, "out")} jarTag={sm(L(36, "list") - 6, L(36, "list") + 6, t)} />
        <path d={`M${SPOTS[3] - 120} -200 L${SPOTS[3] - 470} 900 L${SPOTS[3] + 230} 900 Z`} fill="#cfe0ff" opacity={0.08 * sm(c - 4, c + 6, t)} />
      </Cam>
    );
  } },
  // 36 · the alarm set to 4:30 ...
  { at: S(37), draw: (t) => {
    const set = L(37, "alarm");
    const k = sm(set - 6, set + 24, t);
    const mins = lerp(6 * 60 + 30, 4 * 60 + 30, k);
    return (
      <Cam t={t} keys={[{ t: 0, x: 960, y: 560, z: 1.0 }, { t: set + 30, x: 940, y: 520, z: 1.18 }]}>
        <rect x={-400} y={-400} width={2800} height={2000} fill="#15161b" />
        <rect x={-400} y={700} width={2800} height={900} fill="url(#cf-wood)" /><rect x={-400} y={700} width={2800} height={900} fill="#000" opacity={0.4} />
        <circle cx={940} cy={450} r={420} fill="#ffe4b0" opacity={0.08} filter="url(#k-blur30)" />
        <g transform="translate(940 700)"><Alarm t={t} h={Math.floor(mins / 60)} m={mins % 60} /></g>
        {/* YOU's hand turning the knob on the back */}
        <g opacity={sm(set - 20, set - 10, t) * (1 - sm(set + 30, set + 40, t))}>
          <path d={`M${1400} ${380} Q1200 ${330} 1080 ${400 + Math.sin(t * 0.8) * 6}`} stroke="#f7f7f5" strokeWidth={30} fill="none" strokeLinecap="round" />
          <path d={`M${1400} ${380} Q1200 ${330} 1080 ${400 + Math.sin(t * 0.8) * 6}`} stroke={INK} strokeWidth={4} fill="none" opacity={0.5} />
        </g>
        <Tag x={940} y={190} s="4:30" size={90} c={GOLD} a={sm(set + 20, set + 30, t)} />
      </Cam>
    );
  } },
  { at: WW(37, "go"), draw: (t, d) => {
    // ... and you go back: the dark street at 4:45, one lit window, YOU walking toward it
    const x = 300 + t * 3.2;
    return (
      <Cam t={t} keys={[{ t: 0, x: 700, y: 600, z: 1.0 }, { t: d, x: 760 + d * 2.2, y: 600, z: 1.08, e: "linear" }]}>
        <Street f={t} camX={700 + t * 2.2} sky="night" id="d36" clock={[4, 45]} />
        <rect x={1500} y={690} width={360} height={210} fill="#f2b640" opacity={0.5} />
        <circle cx={1680} cy={790} r={260} fill="#f2b640" opacity={0.18} filter="url(#k-blur30)" />
        <Tag x={1680} y={670} s="COFFEE" size={44} c="#f3e2b8" />
        <You x={x} y={918} s={1.05} pose={walkPose((t * 3.2) / (2 * STRIDE * 0.9 * 1.05), { energy: 0.9 })} hold={apronOnShoulder} />
      </Cam>
    );
  } },
  // 55 · the echo: the same question on the kitchen floor
  { at: S(62), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 700, y: 720, z: 1.6 }, { t: d, x: 680, y: 760, z: 1.9, e: "linear" }]} drift={0.25}>
      <AptKitchen f={t} />
      <You x={640} y={950} pose={{ ...sitFloor(), head: 44 }} hold={(j) => <g>{braceOn({ ...j, wN: j.wF })}<g transform={`translate(${j.wN[0] + 20} ${j.wN[1] - 10}) rotate(-20) scale(0.12)`}><Napkin p={1} /></g></g>} tag={0.6} />
      <rect x={-400} y={-400} width={2800} height={2000} fill="#000" opacity={0.3} />
      <rect x={-400} y={-400} width={2800} height={2000} fill="#ff4b3e" opacity={0.06 * sm(10, 30, t)} />
      <Bubble t={t} t0={L(62, "Maybe")} t1={E(62) - S(62) + 50} at={[930, 560]} tip={[700, 700]} kind="think" text="MAYBE YOU|ALWAYS [FAIL]." size={44} />
    </Cam>
  ) },
];
export const keepDoubt = { Glow, Stars, greyLook, apronWorn, phoneInHand, walkPose, WF, Hero };
