// Backgrounds of the café film (16:9 world, ground line ~ y 900). Grey world with soft top light and gradients; gold only for
// meaning (lit windows of home are warm-grey, the café and the "universe" are gold).
import React from "react";
import { clamp, lerp, hash } from "../../kit";
import { GOLD, INK, W, FONT, HAND } from "./draw";
import { Machine, MenuBoard, Clock, COFFEE } from "./props";
import { Facades } from "./lanes";
import { KitchenDetail, ShopDetail, OfficeDetail, AptDetail, MarketDetail, BakeryStall } from "./details";

export type Sky = "dusk" | "night" | "dawn" | "rain" | "day";
const SKY: Record<Sky, [string, string]> = {
  dusk: ["#2a2d3d", "#7a6a64"], night: ["#07080d", "#1b1e2a"], dawn: ["#3a4256", "#c9b79a"], rain: ["#24282f", "#4a5058"], day: ["#5d6670", "#c9ccd0"],
};
export const SkyBg: React.FC<{ sky: Sky; h?: number; id: string }> = ({ sky, h = 1080, id }) => (
  <g>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={SKY[sky][0]} /><stop offset="100%" stopColor={SKY[sky][1]} /></linearGradient></defs>
    <rect x={-3000} y={-2000} width={9000} height={h + 2000} fill={`url(#${id})`} />
  </g>
);
export const Stars: React.FC<{ f: number; n?: number; x0?: number; w?: number; y0?: number; h?: number }> = ({ f, n = 120, x0 = -400, w = 2800, y0 = -900, h = 1400 }) => (
  <g>{Array.from({ length: n }, (_, i) => <circle key={i} cx={x0 + hash(i) * w} cy={y0 + hash(i + 77) * h} r={1 + hash(i + 9) * 2.2} fill="#fff" opacity={0.25 + 0.6 * Math.abs(Math.sin(f * 0.03 + i))} />)}</g>
);
/** the one star of the film */
export const BigStar: React.FC<{ x: number; y: number; s?: number; a?: number }> = ({ x, y, s = 1, a = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={a}>
    <circle r={60} fill={GOLD} opacity={0.35} filter="url(#k-blur30)" />
    <path d="M0 -34 L8 -8 L34 0 L8 8 L0 34 L-8 8 L-34 0 L-8 -8 Z" fill="#fff6d8" />
    <circle r={6} fill="#fff" />
  </g>
);

/** row of city buildings (back layer), seeded windows; lit = share of lit windows; warm = home light colour */
export const Buildings: React.FC<{ x0: number; x1: number; ground: number; seed: number; tone?: number; lit?: number; hMin?: number; hMax?: number; warm?: string }> = ({ x0, x1, ground, seed, tone = 0.24, lit = 0.35, hMin = 300, hMax = 640, warm = "#d8c9a6" }) => {
  const out: React.ReactNode[] = [];
  let x = x0, i = 0;
  while (x < x1) {
    const w = 160 + hash(seed + i * 3) * 200, h = hMin + hash(seed + i * 5 + 1) * (hMax - hMin);
    const g = Math.round(255 * (tone + hash(seed + i * 7) * 0.06));
    const col = `rgb(${g},${g},${Math.round(g * 1.06)})`;
    out.push(<rect key={`b${i}`} x={x} y={ground - h} width={w - 8} height={h} fill={col} />);
    out.push(<rect key={`r${i}`} x={x - 4} y={ground - h - 10} width={w} height={12} fill={col} opacity={0.9} />);
    const cols = Math.floor((w - 40) / 46), rows = Math.floor((h - 60) / 64);
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const on = hash(seed * 13 + i * 101 + c * 17 + r * 31) < lit;
      out.push(<rect key={`w${i}-${c}-${r}`} x={x + 22 + c * 46} y={ground - h + 34 + r * 64} width={26} height={36} fill={on ? warm : "#16171c"} opacity={on ? 0.75 : 0.8} />);
    }
    x += w; i++;
  }
  return <g>{out}</g>;
};

export const LampPost: React.FC<{ x: number; ground: number; on?: boolean; h?: number }> = ({ x, ground, on = true, h = 420 }) => (
  <g>
    {on && <ellipse cx={x + 40} cy={ground} rx={180} ry={30} fill="#ffe4b0" opacity={0.18} />}
    {on && <path d={`M${x + 40} ${ground - h + 20} L${x - 90} ${ground} L${x + 170} ${ground} Z`} fill="#ffe8bf" opacity={0.07} />}
    <rect x={x - 6} y={ground - h} width={12} height={h} fill="#2b2c31" />
    <path d={`M${x} ${ground - h} q30 -30 60 -6`} stroke="#2b2c31" strokeWidth={10} fill="none" />
    <rect x={x + 44} y={ground - h - 4} width={34} height={22} rx={6} fill={on ? "#fff1cf" : "#555"} />
    {on && <circle cx={x + 61} cy={ground - h + 10} r={40} fill="#ffe4b0" opacity={0.4} filter="url(#k-blur30)" />}
  </g>
);

/** the street, side view: sky, back buildings (parallax), the shop row (same buildings as the high-angle plaza), lamps, sidewalk
 * furniture (hydrant, bench, bins, trees, newspaper box), curb and road. `corner` = a building drawn over the row (the corner shop). */
const TINT: Record<Sky, [string, number]> = { dusk: ["#000", 0], night: ["#05060c", 0.5], dawn: ["#c9a27a", 0.08], rain: ["#1c2430", 0.32], day: ["#fff", 0.04] };
const Furniture: React.FC<{ x: number; g: number; kind: number }> = ({ x, g, kind }) => (
  kind === 0 ? <g>{/* hydrant */}<rect x={x - 18} y={g - 70} width={36} height={70} rx={8} fill="#4a4c55" stroke={INK} strokeWidth={4} /><rect x={x - 26} y={g - 56} width={52} height={14} rx={6} fill="#5a5c66" stroke={INK} strokeWidth={3} /><circle cx={x} cy={g - 74} r={14} fill="#4a4c55" stroke={INK} strokeWidth={4} /></g>
  : kind === 1 ? <g>{/* bench */}<rect x={x - 110} y={g - 92} width={220} height={14} rx={4} fill="#3e3a34" stroke={INK} strokeWidth={3} /><rect x={x - 110} y={g - 62} width={220} height={16} rx={4} fill="#4a453e" stroke={INK} strokeWidth={3} /><rect x={x - 96} y={g - 48} width={10} height={48} fill="#24262b" /><rect x={x + 86} y={g - 48} width={10} height={48} fill="#24262b" /></g>
  : kind === 2 ? <g>{/* street tree in a grate */}<rect x={x - 70} y={g - 6} width={140} height={10} fill="#24262b" /><path d={`M${x - 6} ${g} L${x - 10} ${g - 330} M${x - 8} ${g - 220} L${x - 70} ${g - 300} M${x - 9} ${g - 260} L${x + 60} ${g - 340}`} stroke="#2a2621" strokeWidth={14} strokeLinecap="round" fill="none" />
      {[[-80, -380, 90], [40, -420, 100], [-10, -470, 110], [90, -340, 70], [-120, -320, 70]].map(([dx, dy, r], i) => <circle key={i} cx={x + dx} cy={g + dy} r={r} fill={i % 2 ? "#3a3f3a" : "#323632"} opacity={0.96} />)}</g>
  : kind === 3 ? <g>{/* trash bin + newspaper box */}<path d={`M${x - 34} ${g - 110} L${x + 34} ${g - 110} L${x + 28} ${g} L${x - 28} ${g} Z`} fill="#3c3f47" stroke={INK} strokeWidth={4} /><rect x={x - 40} y={g - 122} width={80} height={14} rx={5} fill="#4a4c55" stroke={INK} strokeWidth={3} />
      <rect x={x + 60} y={g - 120} width={70} height={120} rx={4} fill="#3a4250" stroke={INK} strokeWidth={4} /><rect x={x + 68} y={g - 110} width={54} height={40} fill="#d9d6cf" opacity={0.5} /></g>
  : <g>{/* parking meter */}<rect x={x - 4} y={g - 130} width={8} height={130} fill="#2b2c31" /><rect x={x - 18} y={g - 170} width={36} height={46} rx={10} fill="#4a4c55" stroke={INK} strokeWidth={3} /><rect x={x - 10} y={g - 160} width={20} height={14} fill="#9fc4a0" opacity={0.6} /></g>
);
export const Street: React.FC<{ f: number; camX?: number; sky?: Sky; rain?: boolean; ground?: number; id: string; clock?: [number, number]; corner?: React.ReactNode }> = ({ f, camX = 960, sky = "dusk", rain, ground = 900, id, clock = [5, 0], corner }) => (
  <g>
    <SkyBg sky={sky} id={`${id}-sky`} />
    {sky === "night" && <Stars f={f} />}
    <g transform={`translate(${(camX - 960) * 0.55} 0)`}><Buildings x0={-1800} x1={4600} ground={ground - 760} seed={11} tone={0.16} lit={0.18} hMin={360} hMax={700} /></g>
    <Facades g={ground} k={2.05} f={f} clock={clock} dusk={sky === "dusk" ? 1 : 0.3} />
    <rect x={-6000} y={-3000} width={14000} height={3000 + ground} fill={TINT[sky][0]} opacity={TINT[sky][1]} />
    {/* sidewalk: slabs, curb, gutter, road with markings */}
    <rect x={-6000} y={ground} width={14000} height={64} fill="#34353b" />
    {Array.from({ length: 80 }, (_, i) => <rect key={i} x={-6000 + i * 180} y={ground} width={3} height={64} fill="#000" opacity={0.25} />)}
    <rect x={-6000} y={ground} width={14000} height={5} fill="#55575f" />
    <rect x={-6000} y={ground + 58} width={14000} height={10} fill="#5b5e67" />
    <rect x={-6000} y={ground + 68} width={14000} height={400} fill="#1c1d21" />
    {Array.from({ length: 50 }, (_, i) => <rect key={i} x={-6000 + i * 300} y={ground + 160} width={150} height={10} fill="#5a5b60" opacity={0.6} />)}
    {Array.from({ length: 14 }, (_, i) => <Furniture key={i} x={-2600 + i * 560 + (i % 3) * 60} g={ground + 2} kind={[2, 3, 0, 1, 2, 4, 3][i % 7]} />)}
    {[-2900, -1900, -900, 100, 1100, 2100, 3100, 4100].map((x) => <LampPost key={x} x={x} ground={ground} on={sky !== "day"} />)}
    {corner}
    {rain && <g><rect x={-6000} y={ground} width={14000} height={460} fill="#9fb6d0" opacity={0.07} />
      {Array.from({ length: 12 }, (_, i) => <ellipse key={i} cx={-2000 + i * 520} cy={ground + 30 + (i % 3) * 8} rx={90} ry={8} fill="#cfd8e4" opacity={0.12} />)}</g>}
  </g>
);

/** open-plan office: windows, desks with monitors, ceiling lights */
const OfficeBase: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <rect x={-600} y={-200} width={3200} height={1400} fill="#2a2c32" />
    {Array.from({ length: 6 }, (_, i) => (
      <g key={i}>
        <rect x={-300 + i * 420} y={120} width={300} height={380} fill="#58606b" />
        <rect x={-300 + i * 420} y={120} width={300} height={380} fill="url(#cf-winlight)" />
        <line x1={-150 + i * 420} y1={120} x2={-150 + i * 420} y2={500} stroke="#2a2c32" strokeWidth={10} />
        <line x1={-300 + i * 420} y1={310} x2={i * 420} y2={310} stroke="#2a2c32" strokeWidth={10} />
      </g>
    ))}
    {Array.from({ length: 5 }, (_, i) => <g key={i}><rect x={-100 + i * 480} y={40} width={260} height={16} rx={8} fill="#f0f0e8" opacity={0.9} /><path d={`M${-100 + i * 480} 56 L${-240 + i * 480} 600 L${300 + i * 480} 600 L${160 + i * 480} 56 Z`} fill="#fff" opacity={0.035} /></g>)}
    <rect x={-600} y={760} width={3200} height={500} fill="#1f2025" />
    <rect x={-600} y={756} width={3200} height={8} fill="#3a3c43" />
  </g>
);

/** steakhouse kitchen: tiles, hanging pans, steel counter, the sink */
const KitchenBase: React.FC<{ f: number; clock?: [number, number] }> = ({ f, clock = [11, 58] }) => (
  <g>
    <rect x={-600} y={-200} width={3200} height={1400} fill="#3a3d42" />
    {Array.from({ length: 40 }, (_, c) => Array.from({ length: 12 }, (_, r) => <rect key={`${c}-${r}`} x={-600 + c * 80} y={60 + r * 60} width={76} height={56} fill="#4a4e54" opacity={0.5 + 0.25 * hash(c * 31 + r)} />))}
    <rect x={-600} y={0} width={3200} height={60} fill="#2a2c30" />
    {[200, 330, 470, 1500, 1640].map((x, i) => <g key={i}><line x1={x} y1={60} x2={x} y2={180 + (i % 2) * 30} stroke="#777" strokeWidth={4} /><circle cx={x} cy={220 + (i % 2) * 30} r={46} fill="#2b2c31" stroke="#8a8c94" strokeWidth={6} /><rect x={x - 6} y={170 + (i % 2) * 30} width={12} height={10} fill="#8a8c94" /></g>)}
    <Clock x={1100} y={200} r={70} h={clock[0]} m={clock[1]} />
    <rect x={-600} y={640} width={3200} height={40} fill="#a9adb4" stroke={INK} strokeWidth={5} />
    <rect x={-600} y={680} width={3200} height={420} fill="#5a5e66" />
    {Array.from({ length: 16 }, (_, i) => <rect key={i} x={-580 + i * 200} y={700} width={180} height={300} fill="#50545b" stroke="#3e4147" strokeWidth={4} />)}
    {/* sink + steam */}
    <rect x={760} y={600} width={420} height={50} rx={10} fill="#c3c7cd" stroke={INK} strokeWidth={5} />
    <path d="M1100 600 L1100 470 Q1100 440 1060 440 L1010 440" stroke="#c3c7cd" strokeWidth={14} fill="none" strokeLinecap="round" />
    {[0, 1, 2, 3].map((i) => { const p = (f * 0.02 + i / 4) % 1; return <circle key={i} cx={900 + i * 60 + Math.sin(p * 6) * 20} cy={590 - p * 260} r={30 + p * 50} fill="#fff" opacity={(1 - p) * 0.12} filter="url(#k-blur30)" />; })}
  </g>
);

/** stairwell, steps going up to the right: step k top at (x0 + k*sw, y0 - k*sh) */
export const STAIR = { x0: 300, y0: 980, sw: 92, sh: 52 };
export const Stairwell: React.FC = () => (
  <g>
    <rect x={-600} y={-300} width={3200} height={1600} fill="#2c2e33" />
    {Array.from({ length: 30 }, (_, i) => <rect key={i} x={-600} y={-300 + i * 60} width={3200} height={2} fill="#33363c" />)}
    <rect x={1400} y={80} width={220} height={300} fill="#58606b" /><rect x={1400} y={80} width={220} height={300} fill="url(#cf-winlight)" />
    <text x={240} y={700} fontFamily={FONT} fontSize={120} fill="#3c3f46">4</text>
    {Array.from({ length: 18 }, (_, k) => {
      const x = STAIR.x0 + k * STAIR.sw, y = STAIR.y0 - k * STAIR.sh;
      return <g key={k}><rect x={x} y={y} width={STAIR.sw + 2} height={1200} fill="#45474f" /><rect x={x} y={y} width={STAIR.sw + 2} height={10} fill="#6a6c74" /></g>;
    })}
    <path d={`M${STAIR.x0} ${STAIR.y0 - 200} L${STAIR.x0 + 18 * STAIR.sw} ${STAIR.y0 - 200 - 18 * STAIR.sh}`} stroke="#8a8c94" strokeWidth={10} />
    {Array.from({ length: 9 }, (_, k) => <line key={k} x1={STAIR.x0 + k * 2 * STAIR.sw + 40} y1={STAIR.y0 - 200 - k * 2 * STAIR.sh - 24} x2={STAIR.x0 + k * 2 * STAIR.sw + 40} y2={STAIR.y0 - k * 2 * STAIR.sh - 20} stroke="#6a6c74" strokeWidth={6} />)}
  </g>
);

/** city bus at night, inside (floor y 900, seat cushions at y 650): ceiling strip light, ad panels, handrail with swinging straps,
 * windows with the city sliding past (buildings, shop lights, street lamps sweeping), patterned seats, poles, ribbed floor, LED sign.
 * stopped 0..1 slows the outside to a halt. */
export const Bus: React.FC<{ f: number; sign?: string; stopped?: number }> = ({ f, sign = "", stopped = 0 }) => {
  const v = 1 - clamp(stopped);
  const run = f * 26 * v + (1 - v) * 0; // px the city has slid past
  const sway = Math.sin(f * 0.11) * 6 * v;
  const WX = [40, 520, 1000, 1480];
  return (
    <g>
      <defs>
        <linearGradient id="bus-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3a3e4a" /><stop offset="100%" stopColor="#262932" /></linearGradient>
        <pattern id="bus-seat" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#34405a" /><circle cx="5" cy="5" r="2.2" fill="#5a6a8a" /><circle cx="14" cy="13" r="2.2" fill="#2a3448" /></pattern>
        {WX.map((x, i) => <clipPath key={i} id={`bus-w${i}`}><rect x={x} y={190} width={420} height={320} rx={28} /></clipPath>)}
      </defs>
      <rect x={-300} y={-300} width={2600} height={1700} fill="url(#bus-wall)" />
      {/* ceiling, strip light */}
      <rect x={-300} y={-300} width={2600} height={360} fill="#4a4f5c" />
      <rect x={-300} y={20} width={2600} height={28} rx={10} fill="#f4f7fb" opacity={0.92} />
      <rect x={-300} y={0} width={2600} height={90} fill="#eef6ff" opacity={0.07} filter="url(#k-blur30)" />
      <rect x={-300} y={58} width={2600} height={6} fill="#2a2d36" />
      {/* ad panels above the windows */}
      {WX.map((x, i) => <g key={i}>
        <rect x={x + 10} y={84} width={400} height={86} rx={6} fill="#e9e6dc" stroke={INK} strokeWidth={4} />
        {i === 0 && <g><circle cx={x + 60} cy={127} r={28} fill="#8a9bb8" /><rect x={x + 110} y={104} width={180} height={14} fill="#444" /><rect x={x + 110} y={130} width={240} height={10} fill="#888" /><rect x={x + 110} y={148} width={120} height={10} fill="#888" /></g>}
        {i === 1 && <g><rect x={x + 30} y={100} width={100} height={56} fill="#c9a26a" opacity={0.7} /><text x={x + 270} y={140} textAnchor="middle" fontFamily={FONT} fontSize={34} letterSpacing={3} fill="#333">NIGHT SCHOOL</text></g>}
        {i === 2 && <g><text x={x + 205} y={124} textAnchor="middle" fontFamily={FONT} fontSize={26} fill="#333">PLEASE OFFER YOUR SEAT</text><rect x={x + 120} y={136} width={170} height={10} fill="#888" /></g>}
        {i === 3 && <g><path d={`M${x + 40} 156 L${x + 90} 100 L${x + 140} 156 Z`} fill="#7a8a7a" /><rect x={x + 170} y={110} width={200} height={14} fill="#444" /><rect x={x + 170} y={136} width={150} height={10} fill="#888" /></g>}
      </g>)}
      {/* windows: the city slides past */}
      {WX.map((x, i) => (
        <g key={i}>
          <g clipPath={`url(#bus-w${i})`}>
            <rect x={x} y={190} width={420} height={320} fill="#0a0c14" />
            {Array.from({ length: 10 }, (_, k) => {
              const bw = 120 + hash(k * 3.1) * 140, bx = x + ((((k * 170 - run * 0.5 + i * 420) % 1700) + 1700) % 1700) - 300;
              return <g key={k}><rect x={bx} y={250 - hash(k) * 60} width={bw} height={400} fill="#151925" />
                {Array.from({ length: 8 }, (_, q) => hash(k * 11 + q) < 0.45 ? <rect key={q} x={bx + 14 + (q % 3) * 36} y={270 - hash(k) * 60 + Math.floor(q / 3) * 50} width={18} height={24} fill="#e6c78c" opacity={0.55} /> : null)}</g>;
            })}
            {Array.from({ length: 7 }, (_, k) => { const bx = x + ((((k * 260 - run + i * 420) % 1800) + 1800) % 1800) - 300; return <circle key={k} cx={bx} cy={420 + (k % 3) * 26} r={14 + (k % 2) * 10} fill={k % 3 ? "#ffd9a0" : "#9fc4ff"} opacity={0.55} filter="url(#k-blur30)" />; })}
            {/* a street lamp sweeping past */}
            {(() => { const lx = x + ((((300 - run * 1.4 + i * 420) % 2200) + 2200) % 2200) - 400; return <g><rect x={lx} y={190} width={12} height={320} fill="#0d0f16" /><circle cx={lx + 6} cy={230} r={90} fill="#ffe4b0" opacity={0.35} filter="url(#k-blur30)" /></g>; })()}
            <path d={`M${x + 30} 200 L${x + 150} 200 L${x + 50} 500 L${x - 70} 500 Z`} fill="#fff" opacity={0.06} />
          </g>
          <rect x={x} y={190} width={420} height={320} rx={28} fill="none" stroke="#1a1c22" strokeWidth={18} />
          <rect x={x + 6} y={196} width={408} height={8} rx={4} fill="#5a5f6c" opacity={0.6} />
        </g>
      ))}
      {/* wall panel under the windows */}
      <rect x={-300} y={520} width={2600} height={130} fill="#2e323c" />
      <rect x={-300} y={520} width={2600} height={8} fill="#4a4f5c" />
      {/* handrail and straps */}
      <rect x={-300} y={150} width={2600} height={12} rx={6} fill="#b8bcc6" stroke={INK} strokeWidth={3} />
      {Array.from({ length: 12 }, (_, i) => { const x = -100 + i * 200, a = sway + Math.sin(f * 0.13 + i) * 3 * v; return <g key={i} transform={`rotate(${a} ${x} 156)`}><rect x={x - 6} y={156} width={12} height={70} fill="#2a2d36" /><ellipse cx={x} cy={248} rx={20} ry={24} fill="none" stroke="#2a2d36" strokeWidth={9} /></g>; })}
      {/* seats: backrest + cushion, dotted fabric */}
      {Array.from({ length: 5 }, (_, i) => { const x = 60 + i * 420; return <g key={i}>
        <rect x={x + 6} y={890} width={270} height={14} fill="#000" opacity={0.3} />
        <rect x={x - 10} y={590} width={74} height={220} rx={24} fill="url(#bus-seat)" stroke={INK} strokeWidth={5} />
        <rect x={x - 2} y={560} width={56} height={44} rx={14} fill="#2a2d36" stroke={INK} strokeWidth={4} />
        <rect x={x} y={772} width={290} height={54} rx={18} fill="url(#bus-seat)" stroke={INK} strokeWidth={5} />
        <rect x={x + 30} y={826} width={18} height={74} fill="#2a2d36" /><rect x={x + 240} y={826} width={18} height={74} fill="#2a2d36" />
        <rect x={x + 6} y={778} width={278} height={8} rx={4} fill="#fff" opacity={0.08} />
      </g>; })}
      {/* poles with stop buttons */}
      {Array.from({ length: 8 }, (_, i) => { const x = 180 + i * 260; return <g key={i}><rect x={x - 6} y={156} width={12} height={744} fill="#c3c7cf" stroke={INK} strokeWidth={2} /><rect x={x - 3} y={160} width={3} height={736} fill="#fff" opacity={0.5} /><rect x={x - 10} y={560} width={20} height={26} rx={5} fill="#40444f" /><circle cx={x} cy={573} r={5} fill="#d8b46a" /></g>; })}
      {/* floor: ribbed rubber, safety strip */}
      <rect x={-300} y={900} width={2600} height={500} fill="#1b1d23" />
      {Array.from({ length: 40 }, (_, i) => <line key={i} x1={-300} y1={912 + i * 9} x2={2300} y2={912 + i * 9} stroke="#24272e" strokeWidth={3} />)}
      <rect x={-300} y={898} width={2600} height={10} fill="#8a7a4a" opacity={0.7} />
      {/* LED route sign */}
      {sign && <g><rect x={1484} y={80} width={412} height={94} rx={8} fill="#0b0c10" stroke="#55575f" strokeWidth={5} /><text x={1690} y={143} textAnchor="middle" fontFamily='"Consolas", monospace' fontSize={46} fontWeight={700} fill="#ffb347">{sign}</text><rect x={1484} y={80} width={412} height={94} fill="#ffb347" opacity={0.1} filter="url(#k-blur30)" /></g>}
    </g>
  );
};

/** coffee shop: wall, menu board, clock, machine on a hip-high counter (top y = 800, floor 1000). night = one lamp only */
const CoffeeShopBase: React.FC<{ f: number; clock: [number, number]; night?: boolean; counterX?: number; rain?: boolean }> = ({ f, clock, night, counterX = 0 }) => (
  <g>
    <rect x={-800} y={-400} width={3600} height={1800} fill={night ? "#121317" : "#2b2c31"} />
    <rect x={-800} y={-400} width={3600} height={1200} fill="url(#cf-wall)" opacity={night ? 0.3 : 1} />
    {!night && <ellipse cx={960} cy={120} rx={800} ry={300} fill="#fff" opacity={0.06} filter="url(#k-blur30)" />}
    {/* big window on the right with the street outside */}
    <rect x={1500} y={160} width={520} height={560} fill={night ? "#0a0b0f" : "#59616d"} />
    <rect x={1500} y={160} width={520} height={560} fill="url(#cf-winlight)" opacity={night ? 0.2 : 1} />
    <line x1={1760} y1={160} x2={1760} y2={720} stroke="#1c1d21" strokeWidth={14} /><rect x={1500} y={160} width={520} height={560} fill="none" stroke="#1c1d21" strokeWidth={16} />
    {/* shelves with cups */}
    {[0, 1].map((r) => <g key={r}><rect x={1000} y={300 + r * 140} width={380} height={12} fill="#55575f" />{Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${1020 + i * 60} ${300 + r * 140} l8 -46 l34 0 l8 46 z`} fill="#e8e6e0" stroke={INK} strokeWidth={3} />)}</g>)}
    <MenuBoard x={480} y={300} />
    <Clock x={830} y={200} r={70} h={clock[0]} m={clock[1]} />
    <g transform={`translate(${counterX} 0)`}>
      <g transform="translate(720 800)"><Machine steam={1} f={f} /></g>
    </g>
    {night && <g><path d="M960 0 L640 1000 L1280 1000 Z" fill="#ffe8bf" opacity={0.08} /><circle cx={960} cy={30} r={90} fill="#ffe4b0" opacity={0.3} filter="url(#k-blur30)" /><rect x={930} y={0} width={60} height={30} rx={8} fill="#fff1cf" /></g>}
  </g>
);
/** the counter drawn OVER people standing behind it */
export const Counter: React.FC<{ x0?: number; x1?: number; top?: number }> = ({ x0 = -800, x1 = 1460, top = 800 }) => (
  <g>
    <rect x={x0} y={top} width={x1 - x0} height={34} fill="#4a4b52" stroke={INK} strokeWidth={5} />
    <rect x={x0 + 20} y={top + 34} width={x1 - x0 - 40} height={400} fill="#26272c" />
    {Array.from({ length: Math.floor((x1 - x0) / 160) }, (_, i) => <rect key={i} x={x0 + 40 + i * 160} y={top + 60} width={130} height={160} fill="#2e2f35" />)}
  </g>
);

/** farmers market: tents with striped roofs, crates, trash cans by the worst spot */
const MarketBase: React.FC<MarketProps> = ({ f, sky = "dawn", ground = 940, id, trash = 300, bakery = null, bakeryShrink = 0 }) => (
  <g>
    <SkyBg sky={sky} id={`${id}-sky`} />
    <Buildings x0={-1200} x1={3200} ground={ground - 220} seed={41} tone={0.28} lit={0.05} hMin={260} hMax={480} />
    <rect x={-2000} y={ground - 220} width={6000} height={220} fill="#3e4047" />
    {[-700, -200, 1700, 2200, 2700].map((x, i) => (
      <g key={i}>
        <rect x={x - 6} y={ground - 360} width={12} height={360} fill="#2b2c31" /><rect x={x + 394} y={ground - 360} width={12} height={360} fill="#2b2c31" />
        <path d={`M${x - 30} ${ground - 360} L${x + 200} ${ground - 450} L${x + 430} ${ground - 360} Z`} fill="#d7d3ca" stroke={INK} strokeWidth={5} />
        {Array.from({ length: 6 }, (_, k) => <path key={k} d={`M${x - 30 + k * 76.6} ${ground - 360} l38 0 l0 40 l-38 0 Z`} fill={k % 2 ? "#d7d3ca" : "#6d6f77"} />)}
        <rect x={x} y={ground - 150} width={400} height={150} fill="#4a4c54" stroke={INK} strokeWidth={5} />
        {Array.from({ length: 5 }, (_, k) => <circle key={k} cx={x + 40 + k * 80} cy={ground - 160} r={26} fill={["#9a9a9a", "#bdbdbd", "#7d7d7d"][k % 3]} stroke={INK} strokeWidth={3} />)}
      </g>
    ))}
    {/* the worst spot: two trash cans + flies */}
    {bakery !== null && <BakeryStall x={bakery} ground={ground} shrink={bakeryShrink} />}
    {trash !== null && [trash, trash + 120].map((x, i) => <g key={i}><rect x={x - 45} y={ground - 150} width={90} height={150} rx={8} fill="#3a4a3e" stroke={INK} strokeWidth={5} /><rect x={x - 52} y={ground - 162} width={104} height={20} rx={6} fill="#2e3b31" stroke={INK} strokeWidth={4} /></g>)}
    {trash !== null && [0, 1, 2].map((i) => <circle key={i} cx={trash + 60 + Math.sin(f * 0.3 + i * 2) * 50} cy={ground - 200 + Math.cos(f * 0.37 + i) * 30} r={4} fill="#111" />)}
    <rect x={-3000} y={ground} width={9000} height={400} fill="#2d2e33" />
    {Array.from({ length: 40 }, (_, i) => <rect key={i} x={-3000 + i * 220} y={ground} width={4} height={400} fill="#26272b" />)}
  </g>
);

/** small apartment kitchen at night: cabinets, fridge, window with the moon, floor */
const AptKitchenBase: React.FC<{ f: number; night?: boolean }> = ({ f, night = true }) => (
  <g>
    <rect x={-600} y={-300} width={3200} height={1600} fill={night ? "#16171c" : "#2b2c31"} />
    <rect x={1300} y={150} width={360} height={360} fill="#0a0b10" stroke="#2c2e34" strokeWidth={16} />
    {night && <g><circle cx={1560} cy={240} r={40} fill="#e8e6d8" opacity={0.85} /><Stars f={f} n={18} x0={1310} w={340} y0={160} h={340} /></g>}
    <line x1={1480} y1={150} x2={1480} y2={510} stroke="#2c2e34" strokeWidth={12} />
    <rect x={200} y={140} width={900} height={260} fill="#2a2c33" stroke={INK} strokeWidth={5} />
    {[0, 1, 2].map((i) => <rect key={i} x={220 + i * 296} y={160} width={276} height={220} fill="#30323a" stroke={INK} strokeWidth={4} />)}
    <rect x={200} y={600} width={900} height={24} fill="#55575f" stroke={INK} strokeWidth={4} />
    <rect x={200} y={624} width={900} height={330} fill="#2a2c33" stroke={INK} strokeWidth={5} />
    {[0, 1, 2].map((i) => <g key={i}><rect x={220 + i * 296} y={644} width={276} height={290} fill="#30323a" stroke={INK} strokeWidth={4} /><rect x={340 + i * 296} y={660} width={40} height={8} rx={4} fill="#888" /></g>)}
    <rect x={-200} y={300} width={300} height={650} rx={14} fill="#3a3c44" stroke={INK} strokeWidth={5} />
    <rect x={-200} y={950} width={3200} height={400} fill="#1d1e23" />
    {Array.from({ length: 30 }, (_, i) => <line key={i} x1={-200 + i * 120} y1={950} x2={-400 + i * 140} y2={1300} stroke="#26272c" strokeWidth={4} />)}
  </g>
);

/** the corner shop: empty with FOR LEASE, or the café (sign, six tables, warm light) */
export const CornerShop: React.FC<{ f: number; cafe: number; lease?: number; x?: number; ground?: number; sign?: string }> = ({ cafe, lease = 0, x = 0, ground = 900, sign = "THE NAPKIN CAFÉ" }) => {
  const c = clamp(cafe);
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x={-460} y={ground - 640} width={920} height={640} fill="#4a4c54" />
      {Array.from({ length: 10 }, (_, i) => <rect key={i} x={-460} y={ground - 640 + i * 64} width={920} height={4} fill="#3f4148" />)}
      <rect x={-440} y={ground - 640} width={880} height={250} fill="#3c3e45" />
      {[0, 1, 2].map((i) => <rect key={i} x={-380 + i * 280} y={ground - 610} width={200} height={170} fill={c > 0.5 ? "#e9cf94" : "#1a1b20"} opacity={c > 0.5 ? 0.7 : 1} />)}
      {/* shop window */}
      <rect x={-420} y={ground - 360} width={560} height={300} fill={c > 0 ? `rgba(242,182,64,${0.15 + 0.5 * c})` : "#121317"} stroke="#24252a" strokeWidth={14} />
      {c > 0 && <g opacity={c}>
        {[0, 1, 2].map((i) => <g key={i}><ellipse cx={-330 + i * 180} cy={ground - 120} rx={60} ry={14} fill="#2b2620" /><rect x={-334 + i * 180} y={ground - 120} width={8} height={60} fill="#2b2620" /><rect x={-382 + i * 180} y={ground - 170} width={22} height={50} fill="#2b2620" /></g>)}
        <circle cx={-140} cy={ground - 300} r={140} fill={GOLD} opacity={0.25} filter="url(#k-blur30)" />
      </g>}
      {/* door */}
      <rect x={200} y={ground - 360} width={200} height={360} fill={c > 0 ? "#3a2f22" : "#1e1f24"} stroke="#24252a" strokeWidth={10} />
      <rect x={220} y={ground - 340} width={160} height={180} fill={c > 0 ? `rgba(242,182,64,${0.3 + 0.4 * c})` : "#121317"} />
      <circle cx={370} cy={ground - 170} r={8} fill="#aaa" />
      {/* sign board */}
      <rect x={-440} y={ground - 450} width={880} height={80} fill={c > 0 ? "#1d1a16" : "#2c2d32"} stroke={INK} strokeWidth={6} />
      {c > 0 && <text x={0} y={ground - 393} textAnchor="middle" fontFamily={FONT} fontSize={58} letterSpacing={6} fill={GOLD} opacity={c}>{sign}</text>}
      {c > 0 && <rect x={-440} y={ground - 450} width={880} height={80} fill={GOLD} opacity={0.12 * c} filter="url(#k-blur30)" />}
      {lease > 0 && c < 0.5 && (
        <g transform={`translate(-140 ${ground - 230}) rotate(-4)`}>
          {lease > 1 && <rect x={-180} y={-80} width={360} height={150} fill={GOLD} opacity={0.4} filter="url(#k-blur30)" />}
          <rect x={-150} y={-60} width={300} height={110} fill="#f1ede4" stroke={INK} strokeWidth={5} />
          <text x={0} y={10} textAnchor="middle" fontFamily={FONT} fontSize={50} fill={lease > 1 ? "#a8761a" : INK}>FOR LEASE</text>
        </g>
      )}
      {c > 0 && <ellipse cx={0} cy={ground + 30} rx={600} ry={60} fill={GOLD} opacity={0.12 * c} />}
    </g>
  );
};

/** night sky with the star at (sx, sy); threads converge into a constellation (p 0..1) */
export const NightSky: React.FC<{ f: number; sx: number; sy: number; p: number; id: string }> = ({ f, sx, sy, p, id }) => {
  const pts: [number, number][] = [[-420, 160], [-260, -120], [-60, 40], [180, -160], [360, 90], [80, 260], [-200, 300]];
  return (
    <g>
      <SkyBg sky="night" id={id} />
      <Stars f={f} n={180} x0={-800} w={3600} y0={-600} h={1800} />
      <g transform={`translate(${sx} ${sy})`}>
        {pts.map((q, i) => {
          const a = clamp(p * pts.length - i);
          const n = pts[(i + 1) % pts.length];
          return <g key={i} opacity={a}>
            <line x1={q[0]} y1={q[1]} x2={lerp(q[0], n[0], a)} y2={lerp(q[1], n[1], a)} stroke={GOLD} strokeWidth={4} opacity={0.8} />
            <line x1={0} y1={0} x2={q[0] * a} y2={q[1] * a} stroke={GOLD} strokeWidth={2} opacity={0.35} />
            <circle cx={q[0]} cy={q[1]} r={9} fill="#fff6d8" /><circle cx={q[0]} cy={q[1]} r={30} fill={GOLD} opacity={0.4} filter="url(#k-blur30)" />
          </g>;
        })}
      </g>
      <BigStar x={sx} y={sy} s={1.3} />
    </g>
  );
};

/** shared gradients used by the sets */
export const SetDefs: React.FC = () => (
  <defs>
    <linearGradient id="cf-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3a3b40" /><stop offset="100%" stopColor="#24252a" /></linearGradient>
    <linearGradient id="cf-winlight" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#fff" stopOpacity={0.25} /><stop offset="60%" stopColor="#fff" stopOpacity={0.04} /><stop offset="100%" stopColor="#fff" stopOpacity={0.12} /></linearGradient>
    <radialGradient id="cf-crema" cx="45%" cy="40%" r="65%"><stop offset="0%" stopColor="#8a6446" stopOpacity={0.55} /><stop offset="100%" stopColor={COFFEE} stopOpacity={0} /></radialGradient>
    <pattern id="cf-wood" width="420" height="90" patternUnits="userSpaceOnUse"><rect width="420" height="90" fill="#3a3128" /><path d="M0 88 L420 88" stroke="#1d1813" strokeWidth={4} /><path d="M30 40 Q140 30 260 44 T420 38" stroke="#2c241c" strokeWidth={3} fill="none" /></pattern>
  </defs>
);

/** a sheet of paper / note in handwriting */
export const Note: React.FC<{ lines: string[]; s?: number; rot?: number }> = ({ lines, s = 1, rot = -3 }) => (
  <g transform={`scale(${s}) rotate(${rot})`}>
    <rect x={-330} y={-200} width={660} height={400} fill="#000" opacity={0.3} transform="translate(12 16)" />
    <rect x={-330} y={-200} width={660} height={400} fill="#f4f0e6" stroke="#cfc8b8" strokeWidth={4} />
    {Array.from({ length: 6 }, (_, i) => <line key={i} x1={-300} y1={-120 + i * 60} x2={300} y2={-120 + i * 60} stroke="#d9e3ee" strokeWidth={3} />)}
    {lines.map((l, i) => <text key={i} x={-290} y={-80 + i * 66} fontFamily={HAND} fontSize={44} fontWeight={700} fill="#26304a">{l}</text>)}
  </g>
);
export const SW = W;

export const Office: React.FC<{ f: number }> = (p) => <g><OfficeBase {...p} /><OfficeDetail f={p.f} /></g>;

export const Kitchen: React.FC<{ f: number; clock?: [number, number] }> = (p) => <g><KitchenBase {...p} /><KitchenDetail f={p.f} /></g>;

export const CoffeeShop: React.FC<{ f: number; clock: [number, number]; night?: boolean; counterX?: number; rain?: boolean }> = (p) => <g><CoffeeShopBase {...p} /><ShopDetail f={p.f} night={p.night} /></g>;

export const AptKitchen: React.FC<{ f: number; night?: boolean }> = (p) => <g><AptKitchenBase {...p} /><AptDetail f={p.f} night={p.night ?? true} /></g>;

type MarketProps = { f: number; sky?: Sky; ground?: number; id: string; busy?: number; trash?: number | null; bakery?: number | null; bakeryShrink?: number };
export const Market: React.FC<MarketProps> = (p) => <g><MarketBase {...p} /><MarketDetail f={p.f} ground={p.ground ?? 940} busy={p.busy} /></g>;
