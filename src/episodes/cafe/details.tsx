// Set dressing drawn on top of the base sets (sets.tsx), behind the people: the things that make a place feel lived in.
import React from "react";
import { hash, Hero } from "../../kit";
import { GOLD, INK, FONT, HAND, greyLook } from "./draw";

const Lamp: React.FC<{ x: number; y: number; on?: number }> = ({ x, y, on = 1 }) => (
  <g>
    <line x1={x} y1={-600} x2={x} y2={y - 30} stroke="#1b1c20" strokeWidth={4} />
    <path d={`M${x - 46} ${y} L${x + 46} ${y} L${x + 20} ${y - 36} L${x - 20} ${y - 36} Z`} fill="#2a2b30" stroke={INK} strokeWidth={4} />
    <ellipse cx={x} cy={y + 4} rx={18} ry={8} fill="#fff1cf" opacity={on} />
    <path d={`M${x - 40} ${y} L${x - 260} ${y + 640} L${x + 260} ${y + 640} L${x + 40} ${y} Z`} fill="#ffe8bf" opacity={0.05 * on} />
    <circle cx={x} cy={y + 20} r={110} fill="#ffe4b0" opacity={0.28 * on} filter="url(#k-blur30)" />
  </g>
);

/** steakhouse kitchen: hood + grill with flames on the left, shelves of pots and tubs, ticket rail, ladles, dish rack, tubes */
export const KitchenDetail: React.FC<{ f: number }> = ({ f }) => (
  <g>
    {[0, 640, 1280, 1920].map((x, i) => <g key={i}><rect x={x - 200} y={14} width={400} height={18} rx={8} fill="#eef2f4" opacity={0.85} /><rect x={x - 220} y={20} width={440} height={60} fill="#eef6ff" opacity={0.05} filter="url(#k-blur30)" /></g>)}
    {/* hood and grill */}
    <path d="M-560 70 L160 70 L120 250 L-520 250 Z" fill="#8a8e96" stroke={INK} strokeWidth={6} />
    {Array.from({ length: 9 }, (_, i) => <line key={i} x1={-500 + i * 70} y1={200} x2={-500 + i * 70} y2={240} stroke="#5a5e66" strokeWidth={6} />)}
    <rect x={-520} y={590} width={640} height={50} fill="#2b2c31" stroke={INK} strokeWidth={5} />
    {Array.from({ length: 6 }, (_, i) => { const fl = 30 + 18 * Math.abs(Math.sin(f * 0.4 + i * 1.7)); return <g key={i}><path d={`M${-470 + i * 100} 590 q16 ${-fl} 30 0 q12 ${-fl * 0.7} 26 0`} fill="#f2a640" opacity={0.85} /><circle cx={-450 + i * 100} cy={570} r={50} fill="#f2a640" opacity={0.18} filter="url(#k-blur30)" /></g>; })}
    {[0, 1].map((i) => <g key={i}><ellipse cx={-360 + i * 260} cy={586} rx={70} ry={12} fill="#3a3c43" stroke={INK} strokeWidth={4} /><rect x={-300 + i * 260} y={580} width={90} height={8} fill="#3a3c43" /></g>)}
    {/* shelves with stock pots and tubs */}
    {[340, 450].map((y, r) => <g key={r}>
      <rect x={240} y={y} width={700} height={12} fill="#a9adb4" stroke={INK} strokeWidth={3} />
      {Array.from({ length: 7 }, (_, i) => { const w = 60 + hash(r * 9 + i) * 40, h = 40 + hash(r * 5 + i * 3) * 46; const x = 260 + i * 96; return hash(r + i * 7) < 0.5
        ? <g key={i}><rect x={x} y={y - h} width={w} height={h} rx={6} fill="#c3c7cd" stroke={INK} strokeWidth={3} /><rect x={x - 6} y={y - h} width={w + 12} height={8} fill="#9a9ea6" /></g>
        : <g key={i}><rect x={x} y={y - h} width={w} height={h} fill="#e8e6e0" opacity={0.85} stroke={INK} strokeWidth={3} /><rect x={x + 6} y={y - h + 10} width={w - 12} height={14} fill="#b8b29e" /></g>; })}
    </g>)}
    {/* ticket rail */}
    <rect x={1260} y={440} width={520} height={10} fill="#c3c7cd" stroke={INK} strokeWidth={3} />
    {Array.from({ length: 6 }, (_, i) => <g key={i} transform={`translate(${1290 + i * 82} 450) rotate(${Math.sin(f * 0.05 + i) * 2})`}><rect x={0} y={0} width={64} height={110} fill="#f4f1ea" stroke="#aaa" strokeWidth={2} />{[0, 1, 2, 3].map((k) => <rect key={k} x={8} y={18 + k * 20} width={30 + ((i + k) % 3) * 8} height={5} fill="#777" />)}</g>)}
    {/* ladles + dish rack */}
    <rect x={1820} y={280} width={300} height={10} fill="#777" />
    {[0, 1, 2, 3].map((i) => <g key={i}><line x1={1850 + i * 70} y1={290} x2={1850 + i * 70} y2={420} stroke="#a9adb4" strokeWidth={6} /><ellipse cx={1850 + i * 70} cy={430} rx={20} ry={12} fill="#a9adb4" stroke={INK} strokeWidth={3} /></g>)}
    <rect x={1220} y={560} width={220} height={80} fill="none" stroke="#a9adb4" strokeWidth={5} />
    {Array.from({ length: 6 }, (_, i) => <ellipse key={i} cx={1250 + i * 32} cy={580} rx={12} ry={46} fill="#e8e6e0" stroke={INK} strokeWidth={2} />)}
    {/* mop bucket on the floor */}
    <g transform="translate(1900 1040)"><path d="M-60 -110 L60 -110 L50 0 L-50 0 Z" fill="#c9a23a" stroke={INK} strokeWidth={4} opacity={0.7} /><line x1={20} y1={-110} x2={70} y2={-380} stroke="#8a6b2e" strokeWidth={8} /></g>
  </g>
);

/** coffee shop: pendant lamps, pastry case, grinder, coffee bags shelf, plant, street outside the window */
export const ShopDetail: React.FC<{ f: number; night?: boolean; rain?: boolean }> = ({ f, night }) => (
  <g>
    {/* outside the window: the street, people passing */}
    <g opacity={night ? 0.25 : 0.7}>
      {Array.from({ length: 4 }, (_, i) => { const x = 1500 + ((((i * 190 + f * (i % 2 ? 2.2 : -1.8)) % 640) + 640) % 640) - 60; return <Hero key={i} x={x} y={720} s={0.5} flip={i % 2 === 0} pose={{ hip: [0, -170], lean: 4, head: 0, hN: [10, 130], hF: [-6, 130], fN: [16 * Math.sin(f * 0.2 + i), 0], fF: [-16 * Math.sin(f * 0.2 + i), 0] }} look={{ ...greyLook(70), glow: 0 }} shadow={0} />; })}
    </g>
    <rect x={1500} y={600} width={520} height={10} fill="#1c1d21" />
    {/* pendant lamps */}
    {[260, 1180, 1380].map((x) => <Lamp key={x} x={x} y={120} on={night ? 0.5 : 1} />)}
    {/* coffee bags on a shelf above the menu */}
    <rect x={260} y={100} width={440} height={12} fill="#4a3f34" stroke={INK} strokeWidth={3} />
    {Array.from({ length: 6 }, (_, i) => <g key={i}><path d={`M${280 + i * 70} 100 L${284 + i * 70} 30 L${330 + i * 70} 30 L${334 + i * 70} 100 Z`} fill={["#8a6b4a", "#5a4636", "#a08060"][i % 3]} stroke={INK} strokeWidth={3} /><rect x={290 + i * 70} y={52} width={34} height={20} fill="#efe9dc" opacity={0.8} /></g>)}
    {/* pastry case on the counter */}
    <g transform="translate(-60 800)">
      <rect x={0} y={-150} width={320} height={150} fill="#cfe3ff" fillOpacity={0.12} stroke="#dfe8f0" strokeWidth={5} />
      <rect x={10} y={-80} width={300} height={6} fill="#dfe8f0" opacity={0.6} />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M${30 + i * 70} -84 q20 -30 46 0 q-23 -6 -46 0 Z`} fill="#d79a4a" stroke="#8a5a20" strokeWidth={3} />)}
      {[0, 1, 2].map((i) => <g key={i}><rect x={40 + i * 90} y={-30} width={56} height={24} rx={6} fill="#b98a5a" stroke={INK} strokeWidth={2} /><rect x={40 + i * 90} y={-34} width={56} height={8} rx={4} fill="#f3ece2" /></g>)}
      <path d="M10 -140 L80 -140 L20 -30 Z" fill="#fff" opacity={0.12} />
    </g>
    {/* grinder next to the machine */}
    <g transform="translate(520 800)">
      <rect x={-34} y={-110} width={68} height={110} rx={8} fill="#2a2b31" stroke={INK} strokeWidth={4} />
      <path d="M-30 -110 L-44 -200 L44 -200 L30 -110 Z" fill="#6b4c36" fillOpacity={0.7} stroke="#dfe8f0" strokeWidth={4} />
    </g>
    {/* plant + stacked cups on the machine */}
    <g transform="translate(1560 720)"><path d="M-40 0 L40 0 L32 -70 L-32 -70 Z" fill="#6b5a48" stroke={INK} strokeWidth={4} />{[[-30, -110, 34], [20, -130, 40], [-4, -170, 36], [36, -90, 28]].map(([dx, dy, r], i) => <ellipse key={i} cx={dx} cy={dy} rx={r} ry={r * 0.6} fill={i % 2 ? "#4b6b50" : "#3e5a44"} transform={`rotate(${i * 30 - 30} ${dx} ${dy})`} />)}</g>
    {[0, 1, 2].map((i) => <path key={i} d={`M${660 + i * 50} ${550 - 0} l6 -40 l30 0 l6 40 z`} fill="#e8e6e0" stroke={INK} strokeWidth={3} />)}
    {/* chalk wall: hand lettering */}
  </g>
);

/** office: skyline in the windows, plants, water cooler, sticky notes, a printer */
export const OfficeDetail: React.FC<{ f: number }> = ({ f }) => (
  <g>
    {Array.from({ length: 6 }, (_, i) => <g key={i}>{Array.from({ length: 5 }, (_, k) => { const h = 120 + hash(i * 7 + k) * 200; return <rect key={k} x={-300 + i * 420 + k * 62} y={500 - h} width={56} height={h} fill="#46505c" opacity={0.75} />; })}</g>)}
    {[30, 830, 1610].map((x, i) => <g key={i} transform={`translate(${x} 760)`}><path d="M-34 0 L34 0 L28 -60 L-28 -60 Z" fill="#5a4a3e" stroke={INK} strokeWidth={4} />{Array.from({ length: 6 }, (_, k) => <path key={k} d={`M0 -60 Q${(k - 2.5) * 30} -150 ${(k - 2.5) * 50} ${-190 + (k % 2) * 30}`} stroke={k % 2 ? "#4b6b50" : "#3e5a44"} strokeWidth={14} fill="none" strokeLinecap="round" />)}</g>)}
    <g transform="translate(2050 760)"><rect x={-50} y={-200} width={100} height={200} rx={8} fill="#c9ccd2" stroke={INK} strokeWidth={4} /><rect x={-40} y={-330} width={80} height={130} rx={30} fill="#9fc4e8" opacity={0.6} stroke={INK} strokeWidth={4} /></g>
    <g transform="translate(1180 760)"><rect x={-80} y={-90} width={160} height={90} rx={6} fill="#b8bcc4" stroke={INK} strokeWidth={4} /><rect x={-60} y={-110} width={120} height={22} fill="#f4f1ea" /><rect x={-70} y={-60} width={30} height={8} fill="#7fd07f" opacity={0.5 + 0.5 * Math.sin(f * 0.3)} /></g>
  </g>
);

/** apartment kitchen: stove + kettle, dish rack, fridge notes and a photo, towel, plant, the city in the window, calendar */
export const AptDetail: React.FC<{ f: number; night?: boolean }> = ({ f, night = true }) => (
  <g>
    {Array.from({ length: 16 }, (_, i) => <rect key={i} x={1320 + (i * 47) % 320} y={330 + ((i * 61) % 160)} width={12} height={16} fill="#e6c78c" opacity={night ? 0.45 + 0.3 * Math.sin(f * 0.02 + i) : 0.15} />)}
    <g transform="translate(1590 510)"><path d="M-30 0 L30 0 L24 -50 L-24 -50 Z" fill="#6b5a48" stroke={INK} strokeWidth={3} /><circle cx={-10} cy={-70} r={22} fill="#3e5a44" /><circle cx={12} cy={-82} r={18} fill="#4b6b50" /></g>
    {/* stove and kettle */}
    <rect x={300} y={586} width={260} height={16} fill="#2b2c31" />
    {[350, 470].map((x) => <ellipse key={x} cx={x} cy={590} rx={44} ry={8} fill="#111" stroke="#444" strokeWidth={3} />)}
    <g transform="translate(470 586)"><path d="M-50 0 Q-60 -80 0 -86 Q60 -80 50 0 Z" fill="#a9adb4" stroke={INK} strokeWidth={4} /><path d="M-30 -84 Q0 -130 30 -84" stroke={INK} strokeWidth={6} fill="none" /><path d="M50 -40 L84 -66" stroke={INK} strokeWidth={10} strokeLinecap="round" /></g>
    {/* dish rack */}
    <g transform="translate(900 600)"><rect x={-90} y={-50} width={180} height={50} fill="none" stroke="#a9adb4" strokeWidth={4} />{Array.from({ length: 5 }, (_, i) => <ellipse key={i} cx={-70 + i * 34} cy={-44} rx={10} ry={36} fill="#e8e6e0" stroke={INK} strokeWidth={2} />)}<rect x={60} y={-80} width={30} height={40} fill="#e8e6e0" stroke={INK} strokeWidth={2} /></g>
    {/* fridge door: notes, a photo, magnets */}
    <g transform="translate(-50 520)">
      <rect x={-60} y={-120} width={90} height={110} fill="#f1ede4" transform="rotate(-4)" /><rect x={-50} y={-110} width={70} height={60} fill="#55606e" transform="rotate(-4)" />
      {[0, 1, 2].map((k) => <circle key={k} cx={-50 + k * 30} cy={-120} r={8} fill={[GOLD, "#d06a5a", "#6a9ad0"][k]} />)}
      <rect x={-40} y={20} width={110} height={70} fill="#e6d27a" transform="rotate(5)" /><text x={-30} y={60} fontFamily={HAND} fontSize={20} fill="#333" transform="rotate(5)">rent 1st!</text>
    </g>
    <rect x={-210} y={620} width={14} height={120} rx={6} fill="#888" />
    {/* towel on the oven handle */}
    <path d="M330 680 L420 680 L414 790 L336 790 Z" fill="#c9b9a0" stroke={INK} strokeWidth={3} /><path d="M336 760 L414 760" stroke="#a0907a" strokeWidth={8} />
    {/* calendar */}
    <g transform="translate(1190 250)"><rect x={-70} y={-80} width={140} height={170} fill="#f1ede4" stroke={INK} strokeWidth={3} /><rect x={-70} y={-80} width={140} height={36} fill="#5a5c66" />{Array.from({ length: 20 }, (_, i) => <text key={i} x={-58 + (i % 5) * 28} y={-10 + Math.floor(i / 5) * 26} fontFamily={HAND} fontSize={18} fill="#c03a2e" opacity={0.8}>x</text>)}</g>
    {night && <rect x={-600} y={-300} width={3200} height={1600} fill="#0a0c14" opacity={0.25} />}
  </g>
);

/** farmers market: string lights, bunting, crates of produce, chalk A-frames, shoppers at the far stalls */
export const MarketDetail: React.FC<{ f: number; ground: number; busy?: number }> = ({ f, ground, busy = 0.6 }) => (
  <g>
    {[[-700, 2700]].map(([a, b], j) => <g key={j}>
      <path d={`M${a} ${ground - 450} Q${(a + b) / 2} ${ground - 330} ${b} ${ground - 450}`} stroke="#1b1c20" strokeWidth={3} fill="none" />
      {Array.from({ length: 40 }, (_, i) => { const u = i / 39, x = a + (b - a) * u, y = ground - 450 + Math.sin(u * Math.PI) * 120 * 0.85; return <g key={i}><circle cx={x} cy={y + 8} r={6} fill="#fff1cf" opacity={0.6 + 0.4 * Math.sin(f * 0.15 + i)} /><circle cx={x} cy={y + 8} r={18} fill={GOLD} opacity={0.25} filter="url(#k-blur30)" /></g>; })}
      {Array.from({ length: 30 }, (_, i) => { const u = (i + 0.5) / 30, x = a + (b - a) * u, y = ground - 520 + Math.sin(u * Math.PI) * 90; return <path key={i} d={`M${x - 26} ${y} L${x + 26} ${y} L${x} ${y + 40} Z`} fill={["#8a8d96", "#c9c4b8", "#6d7078"][i % 3]} />; })}
    </g>)}
    {/* shoppers at the far stalls (static, breathing) */}
    {[-620, -480, -120, 1780, 1900, 2300, 2420, 2800].map((x, i) => i / 8 < busy ? <Hero key={i} x={x} y={ground - 2} s={0.8} flip={i % 2 === 0} pose={{ hip: [0, -170], lean: 6, head: 8 + Math.sin(f * 0.05 + i) * 4, hN: [50, 70], hF: [-6, 130], fN: [16, 0], fF: [-16, 0] }} look={greyLook(95 + (i * 13) % 40)} shadow={0.2} /> : null)}
    {/* crates of produce in front of the stalls */}
    {[-640, -140, 1760, 2260, 2760].map((x, i) => <g key={i}>
      {[0, 1].map((k) => <g key={k} transform={`translate(${x + k * 150} ${ground})`}>
        <rect x={0} y={-70} width={130} height={70} fill="#6b5a48" stroke={INK} strokeWidth={4} />{[0, 1].map((r) => <rect key={r} x={6} y={-60 + r * 30} width={118} height={6} fill="#4a3f34" />)}
        {Array.from({ length: 5 }, (_, q) => <circle key={q} cx={16 + q * 25} cy={-74 - (q % 2) * 8} r={15} fill={["#a85a4a", "#c9a23a", "#6b8a4a", "#b07a3a"][(i + k + q) % 4]} opacity={0.75} stroke={INK} strokeWidth={2} />)}
      </g>)}
      <g transform={`translate(${x + 330} ${ground})`}><path d="M-50 0 L-30 -130 L30 -130 L50 0" fill="none" stroke="#3a3128" strokeWidth={6} /><rect x={-36} y={-124} width={72} height={90} fill="#1d1f22" stroke="#3a3128" strokeWidth={4} /><text x={0} y={-90} textAnchor="middle" fontFamily={HAND} fontSize={16} fill="#e8e6e0">${2 + (i % 3)}/lb</text></g>
    </g>)}
  </g>
);
// ---------------------------------------------------------------- the bakery stall at the market (left edge x, 400 wide; shrink slides one table away)
export const BakeryStall: React.FC<{ x: number; ground: number; shrink?: number }> = ({ x, ground, shrink = 0 }) => {
  const w = 400 - 140 * shrink;
  return (
    <g>
      <rect x={x - 6} y={ground - 380} width={12} height={380} fill="#2b2c31" /><rect x={x + w - 6} y={ground - 380} width={12} height={380} fill="#2b2c31" />
      <path d={`M${x - 30} ${ground - 380} L${x + w / 2} ${ground - 470} L${x + w + 30} ${ground - 380} Z`} fill="#c9a26a" stroke={INK} strokeWidth={5} />
      {Array.from({ length: 7 }, (_, k) => <path key={k} d={`M${x - 30 + k * ((w + 60) / 7)} ${ground - 380} l${(w + 60) / 14} 0 l0 42 l${-(w + 60) / 14} 0 Z`} fill={k % 2 ? "#e8dcc4" : "#8b5a2b"} />)}
      <rect x={x + w / 2 - 110} y={ground - 330} width={220} height={52} rx={6} fill="#2a2018" stroke="#c9a35a" strokeWidth={3} />
      <text x={x + w / 2} y={ground - 292} textAnchor="middle" fontFamily={HAND} fontWeight={700} fontSize={34} fill="#f2d79a">BAKERY</text>
      {/* table with bread */}
      <rect x={x} y={ground - 150} width={w} height={150} fill="#5a4636" stroke={INK} strokeWidth={5} />
      <rect x={x} y={ground - 150} width={w} height={16} fill="#e8dcc4" />
      {Array.from({ length: Math.floor(w / 70) }, (_, k) => <g key={k} transform={`translate(${x + 44 + k * 70} ${ground - 158})`}><ellipse rx={30} ry={18} fill="#c98a44" stroke="#7a4e20" strokeWidth={3} /><path d="M-14 -8 l8 12 M0 -12 l8 12 M14 -8 l6 10" stroke="#7a4e20" strokeWidth={3} /></g>)}
      <g transform={`translate(${x + w - 60} ${ground - 170})`}>{[0, 1, 2].map((k) => <rect key={k} x={-8 + k * 14} y={-70} width={12} height={80} rx={6} fill="#d79a4a" stroke="#7a4e20" strokeWidth={2} transform={`rotate(${k * 8 - 8})`} />)}<path d="M-20 0 L40 0 L34 20 L-14 20 Z" fill="#8b6a42" stroke={INK} strokeWidth={3} /></g>
      {/* the moved table, pushed back behind */}
      {shrink > 0 && <rect x={x + w + 10 - 160 * (1 - shrink)} y={ground - 130} width={140} height={20} fill="#4a3a2c" opacity={1 - shrink * 0.6} />}
      <circle cx={x + w / 2} cy={ground - 250} r={170} fill="#f2c98a" opacity={0.12} filter="url(#k-blur30)" />
    </g>
  );
};
export const keepDetail = { FONT };

// ---------------------------------------------------------------- office furniture (side view): chairs, desks, people at work
/** office chair, root = the floor point under the seat; seat top at `seat` (kit units) above the floor; faces right */
export const OfficeChair: React.FC<{ x: number; y: number; s?: number; seat?: number; flip?: boolean; tone?: string }> = ({ x, y, s = 1, seat = 110, flip, tone = "#2a2c33" }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
    <path d={`M-74 ${-seat - 4} L-64 ${-seat - 176} Q-60 ${-seat - 200} -36 ${-seat - 192} L-38 ${-seat - 10} Z`} fill={tone} stroke={INK} strokeWidth={5} />
    <rect x={-58} y={-seat - 30} width={14} height={30} fill="#1a1b20" />
    <rect x={-70} y={-seat - 6} width={140} height={24} rx={10} fill={tone} stroke={INK} strokeWidth={5} />
    <rect x={-7} y={-seat + 18} width={14} height={seat - 40} fill="#8a8e96" stroke={INK} strokeWidth={3} />
    <path d="M-80 -16 L80 -16" stroke="#1a1b20" strokeWidth={12} strokeLinecap="round" />
    {[-74, 0, 74].map((dx) => <circle key={dx} cx={dx} cy={-8} r={9} fill="#111" />)}
  </g>
);
/** a desk with a side-on monitor, keyboard, a lamp or mug; root = floor point under the chair; desk top at 160 */
export const Desk: React.FC<{ x: number; y: number; s?: number; f: number; seed?: number; lamp?: boolean }> = ({ x, y, s = 1, f, seed = 0, lamp }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={70} y={-160} width={320} height={18} fill="#4a4c55" stroke={INK} strokeWidth={4} />
    <rect x={360} y={-142} width={14} height={142} fill="#33353c" /><rect x={84} y={-142} width={14} height={60} fill="#33353c" />
    <rect x={250} y={-142} width={110} height={130} fill="#3a3c44" stroke={INK} strokeWidth={3} />
    {[0, 1, 2].map((k) => <rect key={k} x={262} y={-128 + k * 42} width={86} height={34} fill="#44464f" />)}
    {/* monitor, side on, glow toward the face */}
    <rect x={300} y={-176} width={40} height={16} rx={4} fill="#1a1b20" />
    <rect x={314} y={-260} width={12} height={84} fill="#1a1b20" />
    <rect x={296} y={-350} width={16} height={150} rx={4} fill="#111216" stroke="#3a3c44" strokeWidth={3} />
    <path d="M296 -345 L170 -380 L170 -170 L296 -205 Z" fill="#8fc0ff" opacity={0.07 + 0.02 * Math.sin(f * 0.07 + seed)} />
    <circle cx={250} cy={-280} r={70} fill="#8fc0ff" opacity={0.12} filter="url(#k-blur30)" />
    <rect x={150} y={-168} width={90} height={8} rx={3} fill="#2b2c31" stroke={INK} strokeWidth={2} />
    {lamp ? <g><path d="M380 -160 L380 -250 L330 -290" stroke="#2b2c31" strokeWidth={6} fill="none" /><path d="M310 -300 L350 -278 L336 -262 L300 -284 Z" fill="#2b2c31" /><circle cx={326} cy={-268} r={50} fill="#ffe4b0" opacity={0.2} filter="url(#k-blur30)" /></g>
      : <g><path d="M372 -186 L396 -186 L393 -160 L375 -160 Z" fill="#e8e6e0" stroke={INK} strokeWidth={2} />{hash(seed) < 0.5 && <rect x={100} y={-176} width={44} height={16} fill="#e8e6e0" stroke={INK} strokeWidth={2} />}</g>}
  </g>
);
/** a grey coworker at a desk, typing */
export const Worker: React.FC<{ x: number; y: number; s?: number; f: number; seed: number; tone?: number }> = ({ x, y, s = 1, f, seed, tone = 120 }) => {
  const k = Math.sin(f * 0.5 + seed * 3) * 4, h = hash(seed);
  return (
    <g>
      <OfficeChair x={x} y={y} s={s} tone="#2c2e35" />
      <Desk x={x} y={y} s={s} f={f} seed={seed} lamp={h < 0.3} />
      <Hero x={x} y={y} s={s} pose={{ hip: [0, -116], lean: 18 + h * 8, head: 8 + Math.sin(f * 0.03 + seed) * 4, hN: [118, 50 + k], hF: [104, 58 - k], elbow: 1, fN: [92, 0], fF: [110, 0] }} look={greyLook(tone + Math.round(h * 30))} shadow={0.25} />
    </g>
  );
};
/** the open office: a back row of people at desks behind low partitions, and front-row coworkers at given x */
export const OfficeFloor: React.FC<{ f: number; front?: number[] }> = ({ f, front = [] }) => (
  <g>
    {Array.from({ length: 7 }, (_, i) => <Worker key={i} x={-260 + i * 400} y={790} s={0.68} f={f} seed={i + 1} tone={88} />)}
    {/* low cubicle partitions in front of the back row */}
    <rect x={-700} y={700} width={3400} height={110} fill="#3c3f47" stroke={INK} strokeWidth={4} />
    {Array.from({ length: 18 }, (_, i) => <rect key={i} x={-700 + i * 200} y={700} width={6} height={110} fill="#2c2e35" />)}
    <rect x={-700} y={700} width={3400} height={10} fill="#55585f" />
    {front.map((x, i) => <Worker key={i} x={x} y={950} s={1} f={f} seed={10 + i} tone={120} />)}
  </g>
);
