// YOU'RE NOT BEHIND (garage). SETS-A: the rooms reunion, junkyard, helpwanted, redo, night3am, certified, open, booked.
// Competitor look (Simply Animated): 2.5D side rooms, dark grey walls, strip lights + soft cones, real props at true scale,
// signs in clean caps, near-black above/below. B&W; colour only with meaning (LAMP = warm life, GOLD = success, RED never here).
// No figures, no cars (CAST-A / CARS). Every frame a pure function of t.
import React from "react";
import { V, clamp, ease, hash, noise1 } from "../../kit/core";
import { A, BG, CEIL, CEIL_Y, FLOOR_FRONT_Y, FLOOR_Y, GOLD, INK, LAMP, SIGNS, SceneId, WALL_BASE_Y, u } from "./tl";
import { Room } from "./setkit";
import { windshieldPoint } from "./cars";

const SANS = '"Segoe UI", Arial, sans-serif';
const PAINT = 'Impact, "Arial Black", "Segoe UI", sans-serif';
const CHALK = '"Segoe Print", "Comic Sans MS", "Segoe UI", sans-serif';
const X0 = -600, X1 = 1680; // world extent drawn (whip-pans show ~1180 px beyond the page)

/** coordinates other agents match */
export const SCRAP_CARD_AT: V = [620, 1150];           // junkyard: price card on the classic's windshield (fallback)
export const HELP_CARD_AT: V = [560, 985];             // helpwanted: the card in the door glass (hidden from t >= 425)
export const REUNION_TABLE_TOP_Y = 1192;               // reunion: the round table BEHIND the hero (he faces left, back to it), x 690..970
export const CERT_PIN_T = 690;                         // certified: the frame appears pinned (slides in 684..694)
export const OPEN_SIGN = { x: A.open.window[0], y: 930, w: 236, h: 112, flip: [784, 796] as const }; // open: hanging sign centre

// ---------------------------------------------------------------- defs
export const SetADefs: React.FC = () => (
  <defs>
    <linearGradient id="sa-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#05060a" /><stop offset="0.6" stopColor="#141820" /><stop offset="1" stopColor="#232831" /></linearGradient>
    <linearGradient id="sa-day" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0d0f13" /><stop offset="0.45" stopColor="#4a5058" /><stop offset="1" stopColor="#8a9098" /></linearGradient>
    <linearGradient id="sa-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#07080b" /><stop offset="0.55" stopColor="#2c3038" /><stop offset="1" stopColor="#5d5a55" /></linearGradient>
    <linearGradient id="sa-dirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2d33" /><stop offset="1" stopColor="#17191d" /></linearGradient>
    <linearGradient id="sa-walk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a5e65" /><stop offset="1" stopColor="#43464c" /></linearGradient>
    <linearGradient id="sa-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2c31" /><stop offset="1" stopColor="#15161a" /></linearGradient>
    <linearGradient id="sa-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity="0.30" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></linearGradient>
    <linearGradient id="sa-lampcone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={LAMP} stopOpacity="0.42" /><stop offset="1" stopColor={LAMP} stopOpacity="0.02" /></linearGradient>
    <linearGradient id="sa-interior" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0c0d10" /><stop offset="1" stopColor="#1d2026" /></linearGradient>
    <linearGradient id="sa-warmbay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a7a5c" /><stop offset="0.5" stopColor="#5c5242" /><stop offset="1" stopColor="#2e2a24" /></linearGradient>
    <linearGradient id="sa-street" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c9ccd0" /><stop offset="1" stopColor="#8f949b" /></linearGradient>
    <radialGradient id="sa-glow"><stop offset="0" stopColor="#ffffff" stopOpacity="0.55" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></radialGradient>
    <radialGradient id="sa-lampglow"><stop offset="0" stopColor={LAMP} stopOpacity="0.75" /><stop offset="1" stopColor={LAMP} stopOpacity="0" /></radialGradient>
    <radialGradient id="sa-goldglow"><stop offset="0" stopColor={GOLD} stopOpacity="0.45" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></radialGradient>
    <pattern id="sa-brick" width="96" height="44" patternUnits="userSpaceOnUse">
      <rect width="96" height="44" fill="#4a4644" />
      <path d="M0 0.5H96 M0 22.5H96 M24 0V22 M72 0V22 M0 22V44 M48 22V44" stroke="#2c2a2a" strokeWidth="3" />
      <rect x="27" y="3" width="42" height="17" fill="#ffffff" opacity="0.035" />
      <rect x="51" y="25" width="42" height="16" fill="#000000" opacity="0.06" />
    </pattern>
    <pattern id="sa-mesh" width="34" height="34" patternUnits="userSpaceOnUse">
      <path d="M0 17 L17 0 L34 17 L17 34 Z" fill="none" stroke="#9aa0a8" strokeWidth="2" strokeOpacity="0.55" />
    </pattern>
    <pattern id="sa-peg" width="30" height="30" patternUnits="userSpaceOnUse">
      <rect width="30" height="30" fill="#55524c" /><circle cx="15" cy="15" r="3" fill="#2a2926" />
    </pattern>
    <pattern id="sa-slat" width="40" height="26" patternUnits="userSpaceOnUse">
      <rect width="40" height="26" fill="#6b7078" /><rect y="20" width="40" height="6" fill="#4b5058" /><rect y="2" width="40" height="3" fill="#888d95" />
    </pattern>
    <filter id="sa-blur14" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14" /></filter>
  </defs>
);

// ---------------------------------------------------------------- small helpers
const T: React.FC<{ x: number; y: number; s: number; fill?: string; w?: number; f?: string; ls?: number; anchor?: "start" | "middle" | "end"; children: React.ReactNode; op?: number }> = ({ x, y, s, fill = INK, w = 800, f = SANS, ls = 1, anchor = "middle", children, op }) => (
  <text x={x} y={y} fontSize={s} fill={fill} fontWeight={w} fontFamily={f} letterSpacing={ls} textAnchor={anchor} opacity={op}>{children}</text>
);

/** outdoor shell: sky above the roofline, ground band, near-black below (same bands as the Room) */
const Outdoor: React.FC<{ sky: string; ground: React.ReactNode }> = ({ sky, ground }) => (
  <g>
    <rect x={X0} y={-400} width={X1 - X0} height={WALL_BASE_Y + 400} fill={`url(#${sky})`} />
    {ground}
    <rect x={X0} y={FLOOR_FRONT_Y - 60} width={X1 - X0} height={60} fill="url(#gk-fadeBot)" />
    <rect x={X0} y={FLOOR_FRONT_Y} width={X1 - X0} height={900} fill={BG} />
  </g>
);

/** tyre lying flat (stack element), centre x, bottom y */
const FlatTyre: React.FC<{ x: number; y: number; w?: number; h?: number; k?: number }> = ({ x, y, w = 150, h = 44, k = 0 }) => (
  <g>
    <rect x={x - w / 2} y={y - h} width={w} height={h} rx={h / 2.4} fill="#1a1b1e" stroke="#0b0b0d" strokeWidth={3} />
    {Array.from({ length: 7 }, (_, i) => <line key={i} x1={x - w / 2 + 14 + i * ((w - 28) / 6)} y1={y - h + 6} x2={x - w / 2 + 10 + i * ((w - 28) / 6)} y2={y - 6} stroke="#34363b" strokeWidth={3} />)}
    <rect x={x - w / 2 + 6} y={y - h + 4} width={w - 12} height={5} rx={2} fill="#ffffff" opacity={0.07 + 0.03 * k} />
  </g>
);
/** upright tyre, side view (wheel facing camera) */
const Tyre: React.FC<{ x: number; y: number; r?: number; rim?: boolean }> = ({ x, y, r = 62, rim = true }) => (
  <g>
    <circle cx={x} cy={y - r} r={r} fill="#18191c" stroke="#0a0a0c" strokeWidth={3} />
    <circle cx={x} cy={y - r} r={r * 0.82} fill="none" stroke="#2c2e33" strokeWidth={4} strokeDasharray="6 8" />
    <circle cx={x} cy={y - r} r={r * 0.55} fill={rim ? "#6c7178" : "#0e0f11"} stroke="#0a0a0c" strokeWidth={3} />
    {rim && <circle cx={x} cy={y - r} r={r * 0.18} fill="#3c4046" />}
    <path d={`M${x - r * 0.7} ${y - r * 1.55} A${r} ${r} 0 0 1 ${x + r * 0.4} ${y - r * 1.9}`} stroke="#ffffff" strokeOpacity={0.12} strokeWidth={4} fill="none" />
  </g>
);
const Drum: React.FC<{ x: number; y: number; w?: number; h?: number; c?: string; label?: string }> = ({ x, y, w = 86, h = 124, c = "#4f545c", label }) => (
  <g>
    <rect x={x - w / 2} y={y - h} width={w} height={h} rx={6} fill={c} stroke={INK} strokeWidth={3} />
    {[0.28, 0.7].map((k, i) => <rect key={i} x={x - w / 2 - 2} y={y - h * k - 4} width={w + 4} height={8} rx={3} fill="#3a3e44" stroke={INK} strokeWidth={2} />)}
    <rect x={x - w / 2 + 8} y={y - h + 6} width={10} height={h - 12} fill="#ffffff" opacity={0.1} />
    <ellipse cx={x} cy={y - h} rx={w / 2} ry={7} fill="#6a6f77" stroke={INK} strokeWidth={2} />
    {label && <T x={x} y={y - h * 0.42} s={17} fill="#c9ccd1" w={900}>{label}</T>}
  </g>
);
const EngineBlock: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-70} y={-78} width={140} height={78} rx={6} fill="#3c4047" stroke={INK} strokeWidth={3} />
    <rect x={-80} y={-108} width={160} height={32} rx={5} fill="#4a4f57" stroke={INK} strokeWidth={3} />
    {[-55, -20, 15, 50].map((dx, i) => <rect key={i} x={dx - 10} y={-124} width={20} height={18} rx={3} fill="#2a2d32" stroke={INK} strokeWidth={2} />)}
    <circle cx={-78} cy={-40} r={24} fill="#2c2f35" stroke={INK} strokeWidth={3} /><circle cx={-78} cy={-40} r={7} fill="#5a5f67" />
    <rect x={-60} y={-70} width={8} height={60} fill="#fff" opacity={0.08} />
  </g>
);
const Toolbox: React.FC<{ x: number; y: number; w?: number; h?: number }> = ({ x, y, w = 150, h = 170 }) => (
  <g>
    <rect x={x - w / 2} y={y - h} width={w} height={h - 14} rx={6} fill="#4d5259" stroke={INK} strokeWidth={3} />
    {Array.from({ length: 5 }, (_, i) => (
      <g key={i}><line x1={x - w / 2} y1={y - h + 8 + i * ((h - 22) / 5)} x2={x + w / 2} y2={y - h + 8 + i * ((h - 22) / 5)} stroke={INK} strokeWidth={2} />
        <rect x={x - w / 2 + 16} y={y - h + 16 + i * ((h - 22) / 5)} width={w - 32} height={5} rx={2} fill="#9aa0a8" /></g>
    ))}
    <circle cx={x - w / 2 + 14} cy={y - 7} r={7} fill="#1a1b1e" /><circle cx={x + w / 2 - 14} cy={y - 7} r={7} fill="#1a1b1e" />
  </g>
);
/** wall clock: h hours, m minutes */
const Clock: React.FC<{ c: V; r: number; h: number; m: number; lit?: number }> = ({ c, r, h, m, lit = 0 }) => {
  const ah = ((h % 12) + m / 60) * 30 - 90, am = m * 6 - 90, d = Math.PI / 180;
  return (
    <g>
      {lit > 0 && <circle cx={c[0]} cy={c[1]} r={r * 1.9} fill="url(#sa-glow)" opacity={lit} />}
      <circle cx={c[0] + 4} cy={c[1] + 6} r={r + 8} fill="#000" opacity={0.3} />
      <circle cx={c[0]} cy={c[1]} r={r + 8} fill="#24272c" stroke={INK} strokeWidth={4} />
      <circle cx={c[0]} cy={c[1]} r={r} fill="#eceae4" />
      {Array.from({ length: 12 }, (_, i) => { const a = i * 30 * d; if (r >= 60 && i % 3 === 0) return null; return <line key={i} x1={c[0] + Math.cos(a) * r * 0.86} y1={c[1] + Math.sin(a) * r * 0.86} x2={c[0] + Math.cos(a) * r * (i % 3 === 0 ? 0.7 : 0.78)} y2={c[1] + Math.sin(a) * r * (i % 3 === 0 ? 0.7 : 0.78)} stroke={INK} strokeWidth={i % 3 === 0 ? 6 : 3} />; })}
      {r >= 60 && ([[12, 0, -1], [3, 1, 0], [6, 0, 1], [9, -1, 0]] as const).map(([n, dx, dy]) => <T key={n} x={c[0] + dx * r * 0.7} y={c[1] + dy * r * 0.7 + r * 0.12} s={r * 0.34} w={900}>{n}</T>)}
      <line x1={c[0]} y1={c[1]} x2={c[0] + Math.cos(ah * d) * r * 0.44} y2={c[1] + Math.sin(ah * d) * r * 0.44} stroke={INK} strokeWidth={r * 0.11} strokeLinecap="round" />
      <line x1={c[0]} y1={c[1]} x2={c[0] + Math.cos(am * d) * r * 0.6} y2={c[1] + Math.sin(am * d) * r * 0.6} stroke={INK} strokeWidth={r * 0.07} strokeLinecap="round" />
      <circle cx={c[0]} cy={c[1]} r={r * 0.07} fill={INK} />
      <path d={`M${c[0] - r * 0.7} ${c[1] - r * 0.45} A${r} ${r} 0 0 1 ${c[0] + r * 0.1} ${c[1] - r * 0.9}`} stroke="#fff" strokeOpacity={0.5} strokeWidth={5} fill="none" />
    </g>
  );
};
/** hanging bulb on a cord; sway in px */
const Bulb: React.FC<{ x: number; top: number; len: number; sway?: number; on?: number; r?: number }> = ({ x, top, len, sway = 0, on = 1, r = 16 }) => {
  const bx = x + sway, by = top + len;
  return (
    <g>
      <line x1={x} y1={top} x2={bx} y2={by - r} stroke="#0d0e11" strokeWidth={3} />
      <rect x={bx - 8} y={by - r - 12} width={16} height={14} fill="#2b2e33" />
      {on > 0 && <circle cx={bx} cy={by} r={r * 7} fill="url(#sa-lampglow)" opacity={0.55 * on} />}
      <circle cx={bx} cy={by} r={r} fill={on > 0 ? LAMP : "#777"} />
      <circle cx={bx - r * 0.3} cy={by - r * 0.3} r={r * 0.35} fill="#fff" opacity={0.8 * on} />
    </g>
  );
};
/** a poster with a few readable shapes */
const Poster: React.FC<{ x: number; y: number; w: number; h: number; title: string; kind?: "engine" | "oil" | "tyre" | "photo"; rot?: number }> = ({ x, y, w, h, title, kind = "engine", rot = 0 }) => (
  <g transform={`rotate(${rot} ${x + w / 2} ${y})`}>
    <rect x={x + 4} y={y + 6} width={w} height={h} fill="#000" opacity={0.3} />
    <rect x={x} y={y} width={w} height={h} fill="#d6d3cb" stroke={INK} strokeWidth={3} />
    <rect x={x + 8} y={y + 8} width={w - 16} height={h * 0.62} fill="#2d3036" />
    {kind === "engine" && <g transform={`translate(${x + w / 2} ${y + 8 + h * 0.31})`}><rect x={-w * 0.28} y={-h * 0.12} width={w * 0.56} height={h * 0.24} rx={4} fill="#9aa0a8" />{[-0.18, -0.06, 0.06, 0.18].map((k, i) => <rect key={i} x={k * w - 6} y={-h * 0.2} width={12} height={h * 0.09} fill="#c9ccd1" />)}<circle cx={-w * 0.3} cy={0} r={h * 0.07} fill="#c9ccd1" /></g>}
    {kind === "oil" && <g transform={`translate(${x + w / 2} ${y + 8 + h * 0.31})`}><path d={`M${-w * 0.14} ${h * 0.2} V${-h * 0.08} L${-w * 0.04} ${-h * 0.2} H${w * 0.06} V${-h * 0.12} H${w * 0.14} V${h * 0.2} Z`} fill="#c9ccd1" /><path d={`M${w * 0.24} ${-h * 0.1} q8 14 0 22 q-8 -8 0 -22`} fill="#c9ccd1" /></g>}
    {kind === "tyre" && <g><circle cx={x + w / 2} cy={y + 8 + h * 0.31} r={h * 0.22} fill="#111" stroke="#c9ccd1" strokeWidth={4} /><circle cx={x + w / 2} cy={y + 8 + h * 0.31} r={h * 0.1} fill="#9aa0a8" /></g>}
    {kind === "photo" && <g>{Array.from({ length: 3 }, (_, r) => Array.from({ length: 6 }, (_, c) => <circle key={`${r}${c}`} cx={x + 16 + (c + 0.5) * ((w - 32) / 6) + (r % 2) * 4} cy={y + 18 + r * h * 0.17} r={Math.min(9, w / 26)} fill="#c9ccd1" />))}</g>}
    <T x={x + w / 2} y={y + h * 0.86} s={Math.min(24, w / (title.length * 0.74))} w={900}>{title}</T>
  </g>
);

// ======================================================================== REUNION
const Balloon: React.FC<{ x: number; y: number; r: number; c: string; t: number; seed: number; ax: number; ay: number }> = ({ x, y, r, c, t, seed, ax, ay }) => {
  const bx = x + noise1(t / 40, seed) * 10, by = y + noise1(t / 33, seed + 7) * 7;
  return (
    <g>
      <path d={`M${ax} ${ay} Q${(ax + bx) / 2 + 14} ${(ay + by) / 2} ${bx} ${by + r * 1.15}`} stroke="#c9ccd1" strokeOpacity={0.6} strokeWidth={2} fill="none" />
      <ellipse cx={bx} cy={by} rx={r} ry={r * 1.15} fill={c} stroke={INK} strokeWidth={3} />
      <path d={`M${bx - 6} ${by + r * 1.15 + 9} L${bx} ${by + r * 1.15 - 1} L${bx + 6} ${by + r * 1.15 + 9} Z`} fill={c} stroke={INK} strokeWidth={2} />
      <ellipse cx={bx - r * 0.35} cy={by - r * 0.45} rx={r * 0.2} ry={r * 0.32} fill="#fff" opacity={0.55} transform={`rotate(-25 ${bx - r * 0.35} ${by - r * 0.45})`} />
    </g>
  );
};
const BalloonBunch: React.FC<{ x: number; y: number; t: number; seed: number; ay: number }> = ({ x, y, t, seed, ay }) => {
  const cols = ["#e9e8e4", "#8d929a", "#3e434a", "#c3c6cb", "#5c6168"];
  const offs: [number, number, number][] = [[-46, 20, 40], [0, -26, 44], [44, 14, 40], [-22, -84, 38], [28, -76, 40]];
  return <g>{offs.map(([dx, dy, r], i) => <Balloon key={i} x={x + dx} y={y + dy} r={r} c={cols[(i + seed) % 5]} t={t} seed={seed * 10 + i} ax={x} ay={ay} />)}</g>;
};
const StringLights: React.FC<{ t: number; a: V; b: V; sag: number; n: number; seed: number }> = ({ t, a, b, sag, n, seed }) => {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + sag * 2;
  const pt = (k: number): V => [(1 - k) * (1 - k) * a[0] + 2 * k * (1 - k) * mx + k * k * b[0], (1 - k) * (1 - k) * a[1] + 2 * k * (1 - k) * my + k * k * b[1]];
  return (
    <g>
      <path d={`M${a[0]} ${a[1]} Q${mx} ${my} ${b[0]} ${b[1]}`} stroke="#0e0f12" strokeWidth={3} fill="none" />
      {Array.from({ length: n }, (_, i) => {
        const p = pt((i + 0.5) / n), f = 0.7 + 0.3 * noise1(t / 9 + i * 3.1, seed + i);
        return (<g key={i}><circle cx={p[0]} cy={p[1] + 9} r={22} fill="url(#sa-lampglow)" opacity={0.45 * f} /><rect x={p[0] - 3} y={p[1]} width={6} height={6} fill="#222" /><ellipse cx={p[0]} cy={p[1] + 11} rx={6} ry={8} fill={LAMP} opacity={0.75 + 0.25 * f} /></g>);
      })}
    </g>
  );
};
const RoundTable: React.FC<{ x: number; r: number; top: number; cloth?: string; t?: number; items?: boolean; bx?: number }> = ({ x, r, top, cloth = "#5b6068", items = true, t = 0, bx = -0.48 }) => {
  const fl = noise1(t / 4, 3) * 2;
  return (
    <g>
      <path d={`M${x - r} ${top} Q${x - r - 10} ${FLOOR_Y - 40} ${x - r - 14} ${FLOOR_Y + 4} L${x + r + 14} ${FLOOR_Y + 4} Q${x + r + 10} ${FLOOR_Y - 40} ${x + r} ${top} Z`} fill={cloth} stroke={INK} strokeWidth={3} />
      {[-0.55, -0.15, 0.25, 0.62].map((k, i) => <path key={i} d={`M${x + k * r} ${top + 14} Q${x + k * r * 1.05} ${(top + FLOOR_Y) / 2} ${x + k * r * 1.1} ${FLOOR_Y}`} stroke="#000" strokeOpacity={0.18} strokeWidth={5} fill="none" />)}
      <path d={`M${x - r + 6} ${top + 10} Q${x - r - 4} ${FLOOR_Y - 60} ${x - r - 6} ${FLOOR_Y}`} stroke="#fff" strokeOpacity={0.14} strokeWidth={6} fill="none" />
      <ellipse cx={x} cy={top} rx={r} ry={r * 0.12} fill="#80858d" stroke={INK} strokeWidth={3} />
      {items && (
        <g>
          {/* a plate, two glasses, a bottle, a candle (warm) */}
          <ellipse cx={x + r * 0.15} cy={top + 1} rx={r * 0.18} ry={5} fill="#d9d9d6" stroke={INK} strokeWidth={2} />
          {[0.42, 0.62].map((k, i) => <g key={i}><path d={`M${x + k * r - 9} ${top - 44} L${x + k * r + 9} ${top - 44} L${x + k * r + 6} ${top - 4} L${x + k * r - 6} ${top - 4} Z`} fill="#cfd8e0" fillOpacity={0.35} stroke="#d9dde2" strokeWidth={2} /><rect x={x + k * r - 6} y={top - 22} width={12} height={17} fill={LAMP} opacity={0.35} /></g>)}
          <rect x={x + r * bx} y={top - 70} width={30} height={64} rx={4} fill="#2e3238" stroke={INK} strokeWidth={2} />
          <rect x={x + r * bx + 9} y={top - 92} width={12} height={24} fill="#2e3238" stroke={INK} strokeWidth={2} />
          <rect x={x + r * bx + 4} y={top - 52} width={22} height={22} fill="#d9d9d6" />
          <rect x={x + r * 0.82 - 6} y={top - 40} width={12} height={36} fill="#e9e6dc" stroke={INK} strokeWidth={2} />
          <circle cx={x + r * 0.82} cy={top - 50 + fl} r={26} fill="url(#sa-lampglow)" opacity={0.7} />
          <path d={`M${x + r * 0.82} ${top - 60 + fl} q6 8 0 12 q-6 -4 0 -12`} fill={LAMP} />
        </g>
      )}
    </g>
  );
};
const Chair: React.FC<{ x: number; face: 1 | -1; seat?: number; c?: string }> = ({ x, face, seat = 135, c = "#3b3f46" }) => (
  <g stroke={INK} strokeWidth={2} fill={c}>
    <rect x={face > 0 ? x - 34 : x + 22} y={FLOOR_Y - seat - 125} width={12} height={125} rx={3} />
    <rect x={x - 34} y={FLOOR_Y - seat} width={68} height={12} rx={3} />
    <line x1={x - 26} y1={FLOOR_Y - seat + 12} x2={x - 28} y2={FLOOR_Y} stroke={c} strokeWidth={7} />
    <line x1={x + 26} y1={FLOOR_Y - seat + 12} x2={x + 28} y2={FLOOR_Y} stroke={c} strokeWidth={7} />
  </g>
);
const ReunionBack: React.FC<{ t: number }> = ({ t }) => {
  const [bx, by] = A.reunion.banner, sw = Math.sin(t / 26) * 2;
  return (
    <g>
      <Room lights={[180, 540, 900]} />
      {/* wainscot + chair rail: a hall, not an office */}
      <rect x={X0} y={1060} width={X1 - X0} height={WALL_BASE_Y - 1060} fill="#30343b" />
      <rect x={X0} y={1052} width={X1 - X0} height={12} fill="#4a4f57" />
      {Array.from({ length: 16 }, (_, i) => <rect key={i} x={-560 + i * 150} y={1088} width={120} height={140} fill="none" stroke="#24272d" strokeWidth={4} />)}
      {/* old class photos */}
      <Poster x={440} y={800} w={200} h={140} title="CLASS OF 2016" kind="photo" />
      <Poster x={190} y={820} w={130} h={100} title="2016" kind="photo" rot={-2} />
      <Poster x={760} y={820} w={130} h={100} title="2016" kind="photo" rot={2} />
      {/* string lights in swags */}
      <StringLights t={t} a={[-300, 585]} b={[260, 590]} sag={22} n={9} seed={1} />
      <StringLights t={t} a={[260, 590]} b={[820, 585]} sag={26} n={9} seed={2} />
      <StringLights t={t} a={[820, 585]} b={[1380, 590]} sag={22} n={9} seed={3} />
      {/* the banner on two ropes */}
      <g transform={`rotate(${sw * 0.2} ${bx} ${CEIL_Y})`}>
        <line x1={bx - 360} y1={CEIL_Y} x2={bx - 360} y2={by - 46} stroke="#0e0f12" strokeWidth={3} />
        <line x1={bx + 360} y1={CEIL_Y} x2={bx + 360} y2={by - 46} stroke="#0e0f12" strokeWidth={3} />
        <path d={`M${bx - 392} ${by - 46} H${bx + 392} V${by + 40} ${Array.from({ length: 14 }, (_, i) => `Q${bx + 392 - (i + 0.5) * 56} ${by + 62} ${bx + 392 - (i + 1) * 56} ${by + 40}`).join(" ")} Z`} fill="#e8e5dc" stroke={INK} strokeWidth={4} />
        <T x={bx} y={by + 18} s={50} w={900} ls={2}>{SIGNS.reunion}</T>
      </g>
      {/* drinks table at the back left */}
      <g>
        <rect x={20} y={1168} width={300} height={14} fill="#80858d" stroke={INK} strokeWidth={3} />
        <path d={`M20 1180 H320 L326 ${WALL_BASE_Y + 6} H14 Z`} fill="#686d75" stroke={INK} strokeWidth={3} />
        {[60, 120, 180].map((x, i) => <path key={i} d={`M${x} 1186 Q${x + 4} 1220 ${x + 8} 1254`} stroke="#000" strokeOpacity={0.15} strokeWidth={5} fill="none" />)}
        <path d="M70 1168 Q70 1118 130 1118 Q190 1118 190 1168 Z" fill="#cfd8e0" fillOpacity={0.35} stroke="#d9dde2" strokeWidth={3} />
        <path d="M76 1150 Q130 1162 184 1150 L184 1162 Q130 1170 76 1162 Z" fill={LAMP} opacity={0.4} />
        {[220, 250, 280].map((x, i) => <g key={i}><rect x={x - 9} y={1124 - (i % 2) * 6} width={18} height={44 + (i % 2) * 6} rx={3} fill="#2e3238" stroke={INK} strokeWidth={2} /><rect x={x - 4} y={1104 - (i % 2) * 6} width={8} height={22} fill="#2e3238" stroke={INK} strokeWidth={2} /></g>)}
        {[36, 52].map((x, i) => <path key={i} d={`M${x - 8} ${1140 - i * 4} L${x + 8} ${1140 - i * 4} L${x + 5} 1168 L${x - 5} 1168 Z`} fill="#d9dde2" opacity={0.8} stroke={INK} strokeWidth={1.5} />)}
      </g>
      {/* a back round table with chairs (smaller = deeper) */}
      <g transform={`translate(470 ${WALL_BASE_Y + 12}) scale(0.72) translate(-470 ${-FLOOR_Y})`}>
        <Chair x={300} face={1} /><Chair x={640} face={-1} />
        <RoundTable x={470} r={120} top={1190} cloth="#4b5058" t={t} />
      </g>
      {/* balloon bunches tied to weights */}
      <BalloonBunch x={70} y={900} t={t} seed={0} ay={1166} />
      <BalloonBunch x={1010} y={880} t={t} seed={2} ay={1262} />
      <rect x={994} y={1246} width={32} height={22} rx={4} fill="#2e3238" stroke={INK} strokeWidth={2} />
      {/* his table: behind him (he sits facing left, toward Tom), his chair in front of it */}
      <RoundTable x={A.reunion.table} r={140} top={REUNION_TABLE_TOP_Y} t={t} bx={0.05} />
      <Chair x={A.reunion.heroSeat} face={-1} seat={98} c="#2a2d33" />
    </g>
  );
};

// ======================================================================== JUNKYARD (night)
const JunkCar: React.FC<{ x: number; y: number; s: number; flip?: boolean; c?: string; rot?: number }> = ({ x, y, s, flip, c = "#1c1f25", rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})`}>
    <path d="M-150 0 L-152 -38 L-110 -48 L-60 -86 L40 -88 L86 -50 L150 -42 L152 0 Z" fill={c} stroke="#0a0b0d" strokeWidth={3} />
    <path d="M-52 -78 L-14 -78 L-14 -50 L-90 -50 Z M-4 -78 L36 -78 L70 -50 L-4 -50 Z" fill="#0b0c0f" />
    <circle cx={-92} cy={-2} r={26} fill="#0b0c0f" /><circle cx={96} cy={-2} r={26} fill="#0b0c0f" />
    <path d="M-150 -40 L-60 -86 L40 -88" stroke="#4a515c" strokeOpacity={0.6} strokeWidth={3} fill="none" />
    <rect x={-40} y={-40} width={50} height={18} fill="#2a2420" opacity={0.6} />
  </g>
);
const JunkyardBack: React.FC<{ t: number }> = ({ t }) => {
  const fl = 0.93 + 0.07 * noise1(t / 3, 11);
  const stars = Array.from({ length: 46 }, (_, i) => [hash(i * 3.1) * 1400 - 160, 120 + hash(i * 7.7) * 620, 1 + hash(i * 5.3) * 2] as const);
  const piles: [number, number, number, boolean, number][] = [[-40, 1250, 1.2, false, 0], [-30, 1160, 1.1, true, -3], [-20, 1080, 1.0, false, 2],
    [300, 1250, 1.25, true, 0], [310, 1160, 1.15, false, 3], [700, 1250, 1.2, false, 0], [720, 1162, 1.1, true, -2], [700, 1082, 1.0, false, 1],
    [1060, 1250, 1.2, true, 0], [1080, 1164, 1.05, false, -3]];
  return (
    <g>
      <Outdoor sky="sa-night" ground={<g>
        <rect x={X0} y={WALL_BASE_Y} width={X1 - X0} height={FLOOR_FRONT_Y - WALL_BASE_Y} fill="url(#sa-dirt)" />
        <path d={`M${X0} 1410 Q300 1380 1200 1420`} stroke="#000" strokeOpacity={0.25} strokeWidth={10} fill="none" />
        <path d={`M${X0} 1450 Q300 1420 1200 1462`} stroke="#000" strokeOpacity={0.25} strokeWidth={10} fill="none" />
        <ellipse cx={250} cy={1480} rx={120} ry={16} fill="#3b4250" opacity={0.6} />
        <ellipse cx={230} cy={1478} rx={50} ry={4} fill="#ffffff" opacity={0.18} />
      </g>} />
      {stars.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t / 7 + i))} />)}
      {/* moon */}
      <circle cx={860} cy={430} r={130} fill="url(#sa-glow)" opacity={0.6} />
      <circle cx={860} cy={430} r={48} fill="#e9eaec" />
      <circle cx={846} cy={420} r={9} fill="#c9ccd1" /><circle cx={874} cy={446} r={6} fill="#c9ccd1" />
      {/* a scrap crane far back */}
      <g stroke="#101318" strokeWidth={12} fill="none" strokeLinecap="round">
        <path d="M120 1060 L120 760 L520 640" /><path d="M120 820 L330 700" strokeWidth={6} />
        <line x1={470} y1={655} x2={470} y2={850} strokeWidth={3} />
      </g>
      <rect x={70} y={1040} width={110} height={70} fill="#101318" />
      <ellipse cx={470} cy={862} rx={40} ry={12} fill="#101318" />
      {/* stacked rusted car bodies behind the fence */}
      {piles.map(([x, y, s, f, r], i) => <JunkCar key={i} x={x} y={y} s={s} flip={f} rot={r} c={["#1d2026", "#23221f", "#1a1d22", "#26221e"][i % 4]} />)}
      {/* chain-link fence */}
      <g>
        <rect x={X0} y={1010} width={X1 - X0} height={WALL_BASE_Y - 1010} fill="url(#sa-mesh)" />
        <line x1={X0} y1={1010} x2={X1} y2={1010} stroke="#7b818a" strokeWidth={6} />
        {Array.from({ length: 16 }, (_, i) => -560 + i * 170).map((x, i) => <g key={i}><rect x={x - 5} y={985} width={10} height={WALL_BASE_Y - 975} fill="#6f757e" stroke="#15171b" strokeWidth={2} /><line x1={x} y1={985} x2={x + 22} y2={962} stroke="#6f757e" strokeWidth={4} /></g>)}
        <path d={Array.from({ length: 70 }, (_, i) => `M${-560 + i * 32} 972 a14 12 0 1 0 0.1 0`).join(" ")} stroke="#5d636b" strokeWidth={2} fill="none" />
      </g>
      {/* yard junk */}
      <FlatTyre x={40} y={FLOOR_Y - 60} /><FlatTyre x={40} y={FLOOR_Y - 104} k={1} /><FlatTyre x={46} y={FLOOR_Y - 148} />
      <Tyre x={1000} y={FLOOR_Y - 50} r={56} rim={false} />
      <Drum x={1060} y={FLOOR_Y - 40} c="#3a3631" />
      <EngineBlock x={930} y={FLOOR_Y - 46} s={0.8} />
      {/* floodlight on a pole */}
      <g>
        <rect x={1088} y={640} width={14} height={FLOOR_Y - 640} fill="#2c3036" stroke="#101215" strokeWidth={2} />
        <line x1={1095} y1={660} x2={990} y2={672} stroke="#2c3036" strokeWidth={8} />
        <g transform="rotate(28 990 680)"><rect x={950} y={662} width={80} height={44} rx={6} fill="#30343a" stroke="#101215" strokeWidth={3} /><rect x={956} y={700} width={68} height={10} rx={3} fill="#ffffff" opacity={fl} /></g>
        <circle cx={985} cy={712} r={70} fill="url(#sa-glow)" opacity={0.9 * fl} />
        <path d={`M955 700 L1012 722 L940 ${FLOOR_Y + 40} L360 ${FLOOR_Y + 40} Z`} fill="url(#sa-cone)" opacity={fl} />
        <ellipse cx={640} cy={FLOOR_Y + 10} rx={330} ry={50} fill="#ffffff" opacity={0.07 * fl} />
      </g>
    </g>
  );
};
const ScrapCard: React.FC<{ t: number }> = ({ t }) => {
  const w = windshieldPoint("junkyard", t), [x, y] = Number.isFinite(w[0]) ? w : SCRAP_CARD_AT, r = -5 + Math.sin(t / 19) * 0.6;
  return (
    <g transform={`rotate(${r} ${x} ${y})`}>
      <rect x={x - 76 + 4} y={y - 50 + 6} width={152} height={100} fill="#000" opacity={0.35} />
      <rect x={x - 76} y={y - 50} width={152} height={100} rx={3} fill="#ecebe6" stroke={INK} strokeWidth={3} />
      <rect x={x - 22} y={y - 60} width={44} height={16} fill="#c9c4b4" opacity={0.85} />
      <T x={x} y={y - 12} s={32} w={900} ls={3}>SCRAP</T>
      <T x={x} y={y + 36} s={46} w={900}>$500</T>
    </g>
  );
};

// ======================================================================== HELP WANTED (old brick garage front, day)
const HelpWantedBack: React.FC<{ t: number }> = ({ t }) => {
  const DX0 = 650, DX1 = 1050, DT = 760, SH = 990; // roller door: x, top, shutter bottom
  const dx = A.helpwanted.door;
  return (
    <g>
      <Outdoor sky="sa-day" ground={<g>
        <rect x={X0} y={WALL_BASE_Y} width={X1 - X0} height={150} fill="url(#sa-walk)" />
        {Array.from({ length: 16 }, (_, i) => <line key={i} x1={-560 + i * 160} y1={WALL_BASE_Y} x2={-560 + i * 160 - 30} y2={1400} stroke="#2e3136" strokeOpacity={0.5} strokeWidth={3} />)}
        <rect x={X0} y={1400} width={X1 - X0} height={14} fill="#6b6f76" />
        <rect x={X0} y={1414} width={X1 - X0} height={FLOOR_FRONT_Y - 1414} fill="url(#sa-road)" />
      </g>} />
      {/* clouds, slow */}
      {[[200, 330, 1], [760, 250, 0.8]].map(([x, y, s], i) => { const cx = x + ((t * 0.3 + i * 200) % 400) - 100; return <g key={i} opacity={0.35}><ellipse cx={cx} cy={y} rx={110 * s} ry={30 * s} fill="#c9ccd1" /><ellipse cx={cx + 50 * s} cy={y - 20 * s} rx={60 * s} ry={32 * s} fill="#c9ccd1" /></g>; })}
      {/* brick facade + parapet */}
      <rect x={X0} y={520} width={X1 - X0} height={WALL_BASE_Y - 520} fill="url(#sa-brick)" />
      <rect x={X0} y={500} width={X1 - X0} height={26} fill="#5d5956" stroke={INK} strokeWidth={3} />
      <rect x={X0} y={WALL_BASE_Y - 40} width={X1 - X0} height={40} fill="#3a3735" />
      {[120, 420, 860].map((x, i) => <rect key={i} x={x} y={526} width={60 + i * 10} height={300} fill="#000" opacity={0.12} filter="url(#sa-blur14)" />)}
      {/* painted sign AL'S AUTO + two gooseneck lamps */}
      <g>
        <rect x={240} y={570} width={600} height={140} fill="#ddd9cf" stroke={INK} strokeWidth={5} />
        <rect x={252} y={582} width={576} height={116} fill="none" stroke={INK} strokeWidth={3} />
        <T x={540} y={680} s={104} f={PAINT} w={400} ls={6}>AL&apos;S AUTO</T>
        {[300, 520, 760].map((x, i) => <rect key={i} x={x} y={590 + i * 20} width={40} height={10} fill="#4a4644" opacity={0.35} />)}
        {[330, 750].map((x, i) => <g key={i}><path d={`M${x} 548 q0 -20 ${i ? -20 : 20} -20`} stroke="#2a2d32" strokeWidth={6} fill="none" /><path d={`M${x - 20} 548 h40 l-8 14 h-24 z`} fill="#2a2d32" /><path d={`M${x - 14} 562 L${x + 14} 562 L${x + 60} 640 L${x - 60} 640 Z`} fill="#fff" opacity={0.08} /></g>)}
      </g>
      {/* industrial window, left */}
      <g>
        <rect x={60} y={770} width={340} height={300} fill="#2a2d33" stroke="#1a1b1e" strokeWidth={8} />
        {Array.from({ length: 4 }, (_, c) => Array.from({ length: 3 }, (_, r) => <rect key={`${c}${r}`} x={70 + c * 82} y={780 + r * 96} width={74} height={88} fill={hash(c * 3 + r) > 0.8 ? "#14161a" : "#3c4249"} />))}
        <path d="M70 780 L230 780 L110 1060 L70 1060 Z" fill="#fff" opacity={0.06} />
        <rect x={52} y={1070} width={356} height={14} fill="#5d5956" stroke={INK} strokeWidth={2} />
      </g>
      {/* the person door with the glass pane */}
      <g>
        <rect x={dx - 78} y={872} width={156} height={WALL_BASE_Y - 872} fill="#2a2c30" />
        <rect x={dx - 68} y={884} width={136} height={WALL_BASE_Y - 884} fill="#53585f" stroke={INK} strokeWidth={4} />
        <rect x={dx - 54} y={904} width={108} height={160} fill="#1c1f24" stroke={INK} strokeWidth={4} />
        <path d={`M${dx - 50} 908 L${dx - 10} 908 L${dx - 50} 990 Z`} fill="#fff" opacity={0.08} />
        <rect x={dx - 54} y={1090} width={108} height={120} fill="none" stroke="#3e4248" strokeWidth={4} />
        <rect x={dx + 40} y={1076} width={22} height={10} rx={4} fill="#9aa0a8" stroke={INK} strokeWidth={2} />
        <rect x={dx - 40} y={1176} width={80} height={14} rx={3} fill="#9aa0a8" stroke={INK} strokeWidth={2} />
      </g>
      {/* roller door, half open: dark bay with a car up on a lift and a tool wall */}
      <g>
        <rect x={DX0 - 18} y={DT - 18} width={DX1 - DX0 + 36} height={WALL_BASE_Y - DT + 18} fill="#2f2d2b" />
        <rect x={DX0} y={SH} width={DX1 - DX0} height={WALL_BASE_Y - SH} fill="url(#sa-interior)" />
        <rect x={DX0 + 20} y={SH} width={DX1 - DX0 - 40} height={140} fill="url(#sa-peg)" opacity={0.35} />
        <g opacity={0.55}>
          <rect x={DX0 + 40} y={SH} width={16} height={WALL_BASE_Y - SH} fill="#3e434a" /><rect x={DX1 - 56} y={SH} width={16} height={WALL_BASE_Y - SH} fill="#3e434a" />
          <path d={`M${DX0 + 70} ${SH + 120} L${DX0 + 80} ${SH + 80} L${DX1 - 90} ${SH + 76} L${DX1 - 64} ${SH + 120} Z`} fill="#30343a" />
          <circle cx={DX0 + 130} cy={SH + 124} r={26} fill="#121317" /><circle cx={DX1 - 130} cy={SH + 124} r={26} fill="#121317" />
          <rect x={DX0 + 60} y={SH + 146} width={DX1 - DX0 - 120} height={8} fill="#55595f" />
        </g>
        <rect x={DX0} y={DT} width={DX1 - DX0} height={SH - DT} fill="url(#sa-slat)" stroke={INK} strokeWidth={4} />
        <rect x={DX0} y={SH - 14} width={DX1 - DX0} height={14} fill="#3b3f45" stroke={INK} strokeWidth={3} />
        <rect x={(DX0 + DX1) / 2 - 30} y={SH - 12} width={60} height={10} rx={3} fill="#9aa0a8" />
        {[[700, 820, 140], [880, 880, 90]].map(([x, y, w], i) => <rect key={i} x={x} y={y} width={w} height={36} fill="#3c2f28" opacity={0.25} />)}
        <rect x={DX0 - 26} y={DT - 40} width={DX1 - DX0 + 52} height={24} fill="#4a4f57" stroke={INK} strokeWidth={3} />
      </g>
      <Tyre x={1095} y={WALL_BASE_Y + 20} r={60} rim={false} />
      <Drum x={1180} y={WALL_BASE_Y + 24} label="OIL" />
    </g>
  );
};
const HelpCard: React.FC<{ t: number }> = ({ t }) => {
  if (t >= 425) return null;
  const [x, y] = HELP_CARD_AT, pull = clamp((t - 414) / 10), lift = ease.in(pull) * 8;
  return (
    <g transform={`rotate(${-3 + pull * 6} ${x} ${y}) translate(0 ${-lift})`}>
      <rect x={x - 50} y={y - 40} width={100} height={80} fill="#f0eee8" stroke={INK} strokeWidth={3} />
      <rect x={x - 14} y={y - 46} width={28} height={10} fill="#c9c4b4" />
      <T x={x} y={y - 6} s={30} w={900}>HELP</T>
      <T x={x} y={y + 26} s={23} w={900}>WANTED</T>
    </g>
  );
};

// ======================================================================== THE OLD GARAGE (redo / night3am / certified)
const Pegboard: React.FC<{ x: number; y: number; w: number; h: number }> = ({ x, y, w, h }) => {
  const tools = [
    "M0 0 v70 m-12 0 h24",
    "M0 0 l0 80 m-14 -80 a14 14 0 1 0 28 0",
    "M-16 0 h32 m-16 0 v76",
    "M0 0 l0 90 m-10 -90 a10 12 0 1 0 20 0",
    "M-8 0 l-6 64 m22 -64 l6 64",
    "M0 0 v60 m-8 0 h16 v20 h-16 z",
  ];
  return (
    <g>
      <rect x={x + 6} y={y + 8} width={w} height={h} fill="#000" opacity={0.3} />
      <rect x={x} y={y} width={w} height={h} fill="url(#sa-peg)" stroke="#2a2926" strokeWidth={5} />
      {Array.from({ length: 10 }, (_, i) => {
        const tx = x + 30 + i * ((w - 60) / 9), ty = y + 28 + (i % 2) * 18, k = i % tools.length;
        return <path key={i} d={tools[k]} transform={`translate(${tx} ${ty}) scale(${0.9 + 0.2 * hash(i)})`} stroke="#b7bcc3" strokeWidth={7} strokeLinecap="round" fill="none" />;
      })}
      {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${x + 40 + i * ((w - 80) / 7)} ${y + h - 70} a18 18 0 1 0 0.1 0`} stroke="#8a8f97" strokeWidth={6} fill="none" />)}
      <rect x={x + 26} y={y + h - 30} width={w - 52} height={16} fill="#3b3a36" />
    </g>
  );
};
const Workbench: React.FC<{ x0: number; x1: number; top: number }> = ({ x0, x1, top }) => (
  <g>
    <rect x={x0} y={top - 210} width={x1 - x0} height={12} fill="#55524c" stroke={INK} strokeWidth={3} />
    {Array.from({ length: 6 }, (_, i) => <g key={i}><rect x={x0 + 14 + i * ((x1 - x0 - 28) / 6)} y={top - 210 - 50 - (i % 3) * 10} width={28} height={50 + (i % 3) * 10} rx={3} fill={i % 2 ? "#7a7f87" : "#5a5f67"} stroke={INK} strokeWidth={2} /><rect x={x0 + 18 + i * ((x1 - x0 - 28) / 6)} y={top - 230 - (i % 3) * 10} width={20} height={10} fill="#d9d9d6" opacity={0.5} /></g>)}
    <rect x={x0} y={top} width={x1 - x0} height={20} fill="#6d6559" stroke={INK} strokeWidth={3} />
    <rect x={x0 + 10} y={top + 20} width={14} height={WALL_BASE_Y + 14 - top - 20} fill="#3e3b36" stroke={INK} strokeWidth={2} />
    <rect x={x1 - 24} y={top + 20} width={14} height={WALL_BASE_Y + 14 - top - 20} fill="#3e3b36" stroke={INK} strokeWidth={2} />
    <rect x={x0 + 10} y={WALL_BASE_Y - 30} width={x1 - x0 - 20} height={10} fill="#3e3b36" />
    <rect x={x1 - 150} y={top + 22} width={124} height={80} fill="#4b4f56" stroke={INK} strokeWidth={2} />
    <rect x={x1 - 150} y={top + 60} width={124} height={3} fill={INK} /><rect x={x1 - 104} y={top + 36} width={30} height={6} rx={2} fill="#9aa0a8" /><rect x={x1 - 104} y={top + 74} width={30} height={6} rx={2} fill="#9aa0a8" />
    <rect x={x0 + 30} y={top - 46} width={70} height={46} fill="#5a5f67" stroke={INK} strokeWidth={3} />
    <rect x={x0 + 18} y={top - 34} width={14} height={8} fill="#9aa0a8" /><line x1={x0 + 2} y1={top - 30} x2={x0 + 32} y2={top - 30} stroke="#9aa0a8" strokeWidth={5} />
    <path d={`M${x0 + 130} ${top} q10 -26 30 -14 q16 -10 22 14 z`} fill="#b9b4a8" stroke={INK} strokeWidth={2} />
    <circle cx={x1 - 70} cy={top - 22} r={22} fill="#6c7178" stroke={INK} strokeWidth={3} strokeDasharray="7 4" /><circle cx={x1 - 70} cy={top - 22} r={7} fill="#2a2d32" />
  </g>
);
const LiftColumn: React.FC<{ x: number }> = ({ x }) => (
  <g>
    <rect x={x - 22} y={720} width={44} height={WALL_BASE_Y + 22 - 720} fill="#5b6068" stroke={INK} strokeWidth={4} />
    <rect x={x - 14} y={736} width={8} height={WALL_BASE_Y - 740} fill="#ffffff" opacity={0.12} />
    <rect x={x - 34} y={WALL_BASE_Y + 10} width={68} height={16} fill="#3b3f45" stroke={INK} strokeWidth={3} />
    <rect x={x - 30} y={1150} width={60} height={30} fill="#3b3f45" stroke={INK} strokeWidth={3} />
    <path d={`M${x - 30} 1166 L${x - 150} 1176`} stroke="#4b5058" strokeWidth={14} strokeLinecap="round" />
  </g>
);
const WallFan: React.FC<{ x: number; y: number; t: number; on?: boolean }> = ({ x, y, t, on = true }) => {
  const a = on ? (t * 11) % 360 : 20;
  return (
    <g>
      <rect x={x - 6} y={y} width={12} height={46} fill="#2a2d32" />
      <circle cx={x} cy={y} r={52} fill="#1c1f24" stroke="#5a5f67" strokeWidth={4} />
      <g transform={`rotate(${a} ${x} ${y})`}>{[0, 120, 240].map((r) => <ellipse key={r} cx={x} cy={y - 24} rx={13} ry={24} fill="#6c7178" opacity={on ? 0.75 : 1} transform={`rotate(${r} ${x} ${y})`} />)}</g>
      {Array.from({ length: 8 }, (_, i) => <line key={i} x1={x} y1={y} x2={x + Math.cos(i * Math.PI / 4) * 52} y2={y + Math.sin(i * Math.PI / 4) * 52} stroke="#5a5f67" strokeWidth={2} />)}
      <circle cx={x} cy={y} r={9} fill="#9aa0a8" />
    </g>
  );
};
const HighWindow: React.FC<{ x: number; y: number; w: number; h: number; night: boolean }> = ({ x, y, w, h, night }) => (
  <g>
    <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} fill="#23262b" />
    <rect x={x} y={y} width={w} height={h} fill={night ? "#0d1016" : "#b9bec5"} />
    {night ? <g><circle cx={x + w * 0.7} cy={y + h * 0.4} r={14} fill="#e9eaec" /><circle cx={x + w * 0.25} cy={y + h * 0.3} r={2} fill="#fff" /><circle cx={x + w * 0.45} cy={y + h * 0.7} r={1.5} fill="#fff" /></g>
      : <g><ellipse cx={x + w * 0.3} cy={y + h * 0.55} rx={w * 0.25} ry={h * 0.12} fill="#e6e8eb" /><path d={`M${x} ${y + h} L${x + w * 0.4} ${y} H${x + w * 0.55} L${x + w * 0.15} ${y + h} Z`} fill="#fff" opacity={0.25} /></g>}
    <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke="#23262b" strokeWidth={6} />
    <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke="#23262b" strokeWidth={6} />
  </g>
);
const OilStains: React.FC = () => (
  <g>
    {[[300, 1300, 90, 12], [640, 1395, 150, 18], [880, 1450, 70, 10], [160, 1470, 60, 8], [980, 1330, 50, 7]].map(([x, y, rx, ry], i) => <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="#0a0b0d" opacity={0.35} />)}
    <path d={`M120 ${WALL_BASE_Y} L-60 ${FLOOR_FRONT_Y}`} stroke="#c9ccd1" strokeOpacity={0.18} strokeWidth={10} />
    <path d={`M1000 ${WALL_BASE_Y} L1180 ${FLOOR_FRONT_Y}`} stroke="#c9ccd1" strokeOpacity={0.18} strokeWidth={10} />
  </g>
);
const CertFrame: React.FC<{ t: number }> = ({ t }) => {
  if (t < CERT_PIN_T - 6) return null;
  const [cx, cy] = A.certified.cert, k = u(t, CERT_PIN_T - 6, CERT_PIN_T + 4);
  const dy = (1 - ease.out(k)) * 36, sc = 1 + (t > CERT_PIN_T + 2 ? Math.sin(clamp((t - (CERT_PIN_T + 2)) / 8) * Math.PI) * 0.05 : 0);
  const glow = clamp((t - CERT_PIN_T) / 10) * (0.85 + 0.15 * Math.sin(t / 6));
  const w = 250, h = 180;
  return (
    <g transform={`translate(${cx} ${cy + dy}) scale(${sc}) translate(${-cx} ${-cy})`}>
      <circle cx={cx} cy={cy} r={230} fill="url(#sa-goldglow)" opacity={glow * 0.8} />
      <rect x={cx - w / 2 + 6} y={cy - h / 2 + 8} width={w} height={h} fill="#000" opacity={0.35} />
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} fill="#2b2d31" stroke={INK} strokeWidth={4} />
      <rect x={cx - w / 2 + 12} y={cy - h / 2 + 12} width={w - 24} height={h - 24} fill="#f3f1ea" />
      <rect x={cx - w / 2 + 20} y={cy - h / 2 + 20} width={w - 40} height={h - 40} fill="none" stroke="#bdb8aa" strokeWidth={2} />
      <T x={cx} y={cy - 22} s={31} w={900} ls={1}>CERTIFIED</T>
      <T x={cx} y={cy + 14} s={31} w={900} ls={1}>MECHANIC</T>
      <line x1={cx - 90} y1={cy + 44} x2={cx + 20} y2={cy + 44} stroke="#6f747c" strokeWidth={3} />
      <path d={`M${cx + 72} ${cy + 46} l-12 40 l14 -8 l8 14 l6 -40 z M${cx + 84} ${cy + 46} l12 40 l-14 -8 l-8 14 l-6 -40 z`} fill="#b58a2a" />
      <circle cx={cx + 78} cy={cy + 40} r={26} fill={GOLD} stroke="#8a6a1f" strokeWidth={3} strokeDasharray="4 3" />
      <circle cx={cx + 78} cy={cy + 40} r={15} fill="none" stroke="#fff2c4" strokeWidth={2} />
      <path d={`M${cx + 70} ${cy + 40} l6 6 l10 -12`} stroke="#8a6a1f" strokeWidth={4} fill="none" />
      <circle cx={cx} cy={cy - h / 2 - 2} r={7} fill="#9aa0a8" stroke={INK} strokeWidth={2} />
    </g>
  );
};
const GarageBack: React.FC<{ id: "redo" | "night3am" | "certified"; t: number }> = ({ id, t }) => {
  const night = id === "night3am";
  const flick = id === "redo" ? (noise1(t / 2.2, 5) > 0.55 ? 0.45 : 1) : 1; // one tired tube flickers
  const lx = 560 + Math.sin(t / 30) * 3;
  return (
    <g>
      <Room lights={[270, 810]} on={night ? 0.22 : 1} />
      {id === "redo" && <rect x={810 - 92} y={CEIL_Y - 24} width={184} height={30} fill={CEIL} opacity={1 - flick} />}
      <rect x={X0} y={1130} width={X1 - X0} height={WALL_BASE_Y - 1130} fill="#30343a" />
      <rect x={X0} y={1124} width={X1 - X0} height={8} fill="#45494f" />
      <HighWindow x={420} y={630} w={150} h={90} night={night} />
      <Pegboard x={600} y={700} w={380} h={250} />
      <Poster x={440} y={790} w={130} h={170} title="MOTOR OIL" kind="oil" rot={2} />
      <Poster x={60} y={600} w={110} h={150} title="TIRES" kind="tyre" rot={-3} />
      {id === "redo" && <Clock c={A.night3am.clock} r={70} h={10} m={10} />}
      <Workbench x0={-20} x1={220} top={1130} />
      <LiftColumn x={1040} />
      <Toolbox x={290} y={WALL_BASE_Y + 12} w={110} h={150} />
      <WallFan x={1000} y={630} t={t} on={!night} />
      <FlatTyre x={-60} y={FLOOR_Y - 30} /><FlatTyre x={-60} y={FLOOR_Y - 74} /><FlatTyre x={-56} y={FLOOR_Y - 118} k={1} />
      <g><circle cx={960} cy={1200} r={30} fill="#2c2f35" stroke={INK} strokeWidth={3} /><circle cx={960} cy={1200} r={18} fill="none" stroke="#8a8f97" strokeWidth={5} /><path d="M960 1230 q-20 30 -60 40" stroke="#1a1b1e" strokeWidth={6} fill="none" /></g>
      <OilStains />
      {night && <rect x={X0} y={CEIL_Y - 60} width={X1 - X0} height={FLOOR_FRONT_Y - CEIL_Y + 60} fill={BG} opacity={0.5} />}
      {night && <Clock c={A.night3am.clock} r={86} h={3} m={0} lit={0.3} />}
      {night && <g>
        {/* the work lamp: a caged hand lamp hung over the car */}
        <line x1={560} y1={CEIL_Y} x2={lx} y2={900} stroke="#0d0e11" strokeWidth={3} />
        <path d={`M${lx} 930 L330 ${FLOOR_Y + 60} L840 ${FLOOR_Y + 60} Z`} fill="url(#sa-lampcone)" />
        <ellipse cx={585} cy={FLOOR_Y + 20} rx={300} ry={56} fill={LAMP} opacity={0.12} />
        <rect x={lx - 12} y={896} width={24} height={40} rx={8} fill={LAMP} stroke="#3a3a3a" strokeWidth={3} />
        <circle cx={lx} cy={918} r={60} fill="url(#sa-lampglow)" />
      </g>}
      {id === "certified" && <CertFrame t={t} />}
    </g>
  );
};

// ======================================================================== OPEN (an empty shop to rent)
const OpenSign: React.FC<{ t: number }> = ({ t }) => {
  const { x, y, w, h, flip } = OPEN_SIGN;
  const k = ease.inOut(u(t, flip[0], flip[1])), c = Math.cos(k * Math.PI), sx = Math.max(0.02, Math.abs(c)), back = c < 0;
  const sway = Math.sin(t / 22) * 6 * 0.3, lit = clamp((t - flip[1]) / 10);
  const pulse = back ? 1 + 0.08 * Math.sin(clamp((t - flip[1]) / 8) * Math.PI) : 1;
  return (
    <g transform={`translate(${x + sway} ${y}) scale(${sx * pulse} ${pulse})`}>
      {back && <circle cx={0} cy={0} r={200} fill="url(#sa-lampglow)" opacity={0.55 * lit} />}
      <rect x={-w / 2 + 5} y={-h / 2 + 7} width={w} height={h} rx={8} fill="#000" opacity={0.35} />
      {!back ? (
        <g>
          <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill="#efede6" stroke={INK} strokeWidth={4} />
          <rect x={-w / 2 + 9} y={-h / 2 + 9} width={w - 18} height={h - 18} rx={5} fill="none" stroke={INK} strokeWidth={2} />
          <T x={0} y={16} s={42} w={900} ls={1}>{SIGNS.open[0]}</T>
        </g>
      ) : (
        <g>
          <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill="#17191d" stroke={LAMP} strokeWidth={4} />
          <T x={0} y={26} s={78} w={900} fill={LAMP} ls={6}>{SIGNS.open[1]}</T>
        </g>
      )}
      <circle cx={-80} cy={-h / 2 + 2} r={5} fill="#9aa0a8" /><circle cx={80} cy={-h / 2 + 2} r={5} fill="#9aa0a8" />
    </g>
  );
};
const OpenBack: React.FC<{ t: number }> = ({ t }) => {
  const [wx, wy] = A.open.window, ww = 380, wh = 420;
  const lit = clamp((t - OPEN_SIGN.flip[1]) / 12);
  const sway = Math.sin(t / 22) * 6, bs = Math.sin(t / 28) * 4;
  return (
    <g>
      <Room lights={[]} />
      <rect x={X0} y={CEIL_Y} width={X1 - X0} height={WALL_BASE_Y - CEIL_Y} fill={LAMP} opacity={0.06 * lit} />
      {[[640, 760, 160, 70], [880, 1000, 90, 120], [120, 1150, 140, 50]].map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx={10} fill="#454a52" opacity={0.6} />)}
      <rect x={640} y={900} width={300} height={200} fill="none" stroke="#2c3036" strokeWidth={6} strokeDasharray="20 10" />
      {/* the big front window: the street outside */}
      <g>
        <rect x={wx - ww / 2 - 14} y={wy - wh / 2 - 14} width={ww + 28} height={wh + 28} fill="#202328" />
        <rect x={wx - ww / 2} y={wy - wh / 2} width={ww} height={wh} fill="url(#sa-street)" />
        <rect x={wx - ww / 2} y={wy + 40} width={ww} height={wh / 2 - 40} fill="#7d828a" />
        {[[-170, 120, 110], [-40, 70, 160], [100, 140, 90]].map(([dx, w, h], i) => <g key={i}><rect x={wx + dx} y={wy + 40 - h} width={w} height={h} fill="#a3a8af" />{Array.from({ length: 3 }, (_, r) => <rect key={r} x={wx + dx + 14} y={wy + 40 - h + 14 + r * 30} width={w - 28} height={14} fill="#8a8f97" />)}</g>)}
        <rect x={wx - ww / 2} y={wy + 40} width={ww} height={10} fill="#5a5f67" />
        <path d={`M${wx - ww / 2} ${wy - wh / 2} L${wx - ww / 2 + 120} ${wy - wh / 2} L${wx - ww / 2 + 20} ${wy + wh / 2} L${wx - ww / 2} ${wy + wh / 2} Z`} fill="#fff" opacity={0.22} />
        <rect x={wx - 5} y={wy - wh / 2} width={10} height={wh} fill="#202328" />
        <rect x={wx - ww / 2 - 20} y={wy + wh / 2 + 10} width={ww + 40} height={16} fill="#4a4f57" stroke={INK} strokeWidth={2} />
        <rect x={wx + 60} y={wy + 110} width={70} height={90} fill="#d9d6cc" opacity={0.85} transform={`rotate(4 ${wx + 95} ${wy + 155})`} />
        {[0, 1, 2].map((i) => <line key={i} x1={wx + 70} y1={wy + 135 + i * 18} x2={wx + 120} y2={wy + 137 + i * 18} stroke="#6f747c" strokeWidth={4} />)}
      </g>
      {/* daylight through the window onto the floor */}
      <path d={`M${wx - ww / 2 + 40} ${WALL_BASE_Y} L${wx + ww / 2 + 30} ${WALL_BASE_Y} L${wx + ww / 2 + 230} ${FLOOR_Y + 110} L${wx - ww / 2 + 160} ${FLOOR_Y + 110} Z`} fill="#ffffff" opacity={0.09} />
      {/* ladder, paint tin, a dust sheet over old furniture */}
      <g>
        <line x1={600} y1={WALL_BASE_Y + 20} x2={660} y2={820} stroke="#6d6559" strokeWidth={12} />
        <line x1={680} y1={WALL_BASE_Y + 20} x2={720} y2={820} stroke="#6d6559" strokeWidth={12} />
        {Array.from({ length: 6 }, (_, i) => { const k = (i + 0.6) / 6.5, yy = WALL_BASE_Y + 20 - (WALL_BASE_Y + 20 - 820) * k; return <line key={i} x1={600 + 60 * k} y1={yy} x2={680 + 40 * k} y2={yy} stroke="#6d6559" strokeWidth={8} />; })}
      </g>
      <g><rect x={1010} y={WALL_BASE_Y - 70} width={70} height={86} rx={4} fill="#7a7f87" stroke={INK} strokeWidth={3} /><ellipse cx={1045} cy={WALL_BASE_Y - 70} rx={35} ry={7} fill="#c9ccd1" stroke={INK} strokeWidth={2} /><path d={`M1012 ${WALL_BASE_Y - 66} q6 30 -2 40`} stroke="#c9ccd1" strokeWidth={6} fill="none" /></g>
      <g><path d={`M-80 ${WALL_BASE_Y + 20} Q-70 1100 20 1090 Q110 1080 130 1140 Q150 1110 200 1130 Q240 1170 250 ${WALL_BASE_Y + 20} Z`} fill="#c4c1b8" stroke={INK} strokeWidth={3} />
        {[0, 60, 150].map((x, i) => <path key={i} d={`M${x} 1100 Q${x + 12} 1180 ${x + 4} ${WALL_BASE_Y + 14}`} stroke="#000" strokeOpacity={0.15} strokeWidth={5} fill="none" />)}</g>
      {/* single bulb (warmer once OPEN) */}
      <Bulb x={600} top={CEIL_Y} len={170} sway={bs} on={0.7 + 0.3 * lit} r={18} />
      <path d={`M${600 + bs - 30} ${CEIL_Y + 190} L${600 + bs + 30} ${CEIL_Y + 190} L900 ${FLOOR_Y + 60} L300 ${FLOOR_Y + 60} Z`} fill="url(#sa-lampcone)" opacity={0.45 + 0.4 * lit} />
      {/* the hanging sign and its chains */}
      <line x1={OPEN_SIGN.x - 80} y1={wy - wh / 2} x2={OPEN_SIGN.x - 80 + sway * 0.3} y2={OPEN_SIGN.y - OPEN_SIGN.h / 2} stroke="#1a1b1e" strokeWidth={3} />
      <line x1={OPEN_SIGN.x + 80} y1={wy - wh / 2} x2={OPEN_SIGN.x + 80 + sway * 0.3} y2={OPEN_SIGN.y - OPEN_SIGN.h / 2} stroke="#1a1b1e" strokeWidth={3} />
      <OpenSign t={t} />
    </g>
  );
};

// ======================================================================== BOOKED (his small shop front, dusk)
const BX0 = 300, BX1 = 820, BT = 830; // booked: the glass bay
const BookedBack: React.FC<{ t: number }> = ({ t }) => {
  const fl = 0.95 + 0.05 * noise1(t / 5, 21);
  return (
    <g>
      <Outdoor sky="sa-dusk" ground={<g>
        <rect x={X0} y={WALL_BASE_Y} width={X1 - X0} height={150} fill="url(#sa-walk)" />
        <path d={`M${BX0} ${WALL_BASE_Y} L${BX1} ${WALL_BASE_Y} L${BX1 + 120} 1400 L${BX0 - 120} 1400 Z`} fill={LAMP} opacity={0.12 * fl} />
        <rect x={X0} y={1400} width={X1 - X0} height={14} fill="#6b6f76" />
        <rect x={X0} y={1414} width={X1 - X0} height={FLOOR_FRONT_Y - 1414} fill="url(#sa-road)" />
        {Array.from({ length: 8 }, (_, i) => <rect key={i} x={-560 + i * 300} y={1490} width={150} height={10} fill="#c9ccd1" opacity={0.35} />)}
      </g>} />
      {/* neighbouring buildings */}
      <rect x={X0} y={600} width={X1 - X0} height={WALL_BASE_Y - 600} fill="#2a2d33" />
      {Array.from({ length: 10 }, (_, i) => -560 + i * 260).filter((x) => x < 60 || x > 1150).map((x, i) => <rect key={i} x={x} y={700} width={110} height={150} fill={hash(i + 4) > 0.5 ? "#3b3f45" : "#4d4a44"} stroke="#1c1e22" strokeWidth={6} />)}
      {/* his shop: clean painted front */}
      <rect x={180} y={560} width={960} height={WALL_BASE_Y - 560} fill="#5a5e65" />
      <rect x={168} y={540} width={984} height={28} fill="#6c7178" stroke={INK} strokeWidth={3} />
      <rect x={180} y={WALL_BASE_Y - 34} width={960} height={34} fill="#3f4349" />
      {/* the sign: wrench icon + AUTO REPAIR, two gooseneck lamps */}
      <g>
        <rect x={250} y={620} width={620} height={130} rx={6} fill="#1c1e22" stroke="#0e0f11" strokeWidth={4} />
        <g transform="translate(318 685) rotate(-40)">
          <rect x={-8} y={-30} width={16} height={60} rx={6} fill={LAMP} />
          <path d="M-22 -40 a22 22 0 1 0 44 0 l-10 0 l0 12 l-24 0 l0 -12 z" fill={LAMP} />
          <circle cx={0} cy={34} r={10} fill={LAMP} />
        </g>
        <T x={600} y={706} s={54} w={900} fill="#efede6" ls={3}>AUTO REPAIR</T>
        {[360, 760].map((x, i) => <g key={i}><path d={`M${x} 610 q0 -40 30 -40`} stroke="#1a1b1e" strokeWidth={6} fill="none" /><path d={`M${x - 22} 610 h44 l-8 12 h-28 z`} fill="#1a1b1e" /><path d={`M${x - 16} 622 L${x + 16} 622 L${x + 80} 760 L${x - 80} 760 Z`} fill={LAMP} opacity={0.1 * fl} /><circle cx={x} cy={620} r={20} fill="url(#sa-lampglow)" opacity={0.7} /></g>)}
      </g>
      {/* the lit glass bay: warm workshop inside */}
      <g>
        <rect x={BX0 - 16} y={BT - 16} width={BX1 - BX0 + 32} height={WALL_BASE_Y - BT + 16} fill="#24262b" />
        <rect x={BX0} y={BT} width={BX1 - BX0} height={WALL_BASE_Y - BT} fill="url(#sa-warmbay)" opacity={fl} />
        <rect x={BX0 + 30} y={BT + 90} width={200} height={110} fill="url(#sa-peg)" opacity={0.6} />
        <rect x={BX1 - 190} y={BT + 120} width={160} height={12} fill="#3e3b36" />
        {Array.from({ length: 4 }, (_, i) => <rect key={i} x={BX1 - 180 + i * 38} y={BT + 86} width={26} height={34} fill="#4a4640" />)}
        <line x1={(BX0 + BX1) / 2} y1={BT + 70} x2={(BX0 + BX1) / 2} y2={BT + 100} stroke="#1a1b1e" strokeWidth={3} />
        <circle cx={(BX0 + BX1) / 2} cy={BT + 110} r={120} fill="url(#sa-lampglow)" opacity={0.8 * fl} />
        <path d={`M${(BX0 + BX1) / 2 - 20} ${BT + 100} h40 l10 16 h-60 z`} fill="#1a1b1e" />
        <rect x={BX0} y={WALL_BASE_Y - 60} width={BX1 - BX0} height={60} fill="#3a342b" />
        <rect x={BX0} y={BT} width={BX1 - BX0} height={70} fill="url(#sa-slat)" opacity={0.9} />
      </g>
      {/* side door with a lit window + porch bulb */}
      <g>
        <rect x={900} y={930} width={150} height={WALL_BASE_Y - 930} fill="#34373d" stroke={INK} strokeWidth={4} />
        <rect x={922} y={952} width={106} height={120} fill="url(#sa-warmbay)" />
        <circle cx={1022} cy={1110} r={7} fill="#9aa0a8" />
        <Bulb x={975} top={880} len={22} on={fl} r={12} />
      </g>
      <Tyre x={240} y={WALL_BASE_Y + 14} r={52} />
    </g>
  );
};
const BookedFront: React.FC = () => {
  const [bx, by] = A.booked.board;
  return (
    <g>
      {/* glass glare + mullions over the bay (sells "through the window") */}
      <g opacity={0.09}>
        <path d={`M${BX0} ${BT + 70} L${BX0 + 150} ${BT + 70} L${BX0 + 20} ${WALL_BASE_Y - 60} L${BX0} ${WALL_BASE_Y - 60} Z`} fill="#fff" />
        <path d={`M${BX0 + 260} ${BT + 70} L${BX0 + 320} ${BT + 70} L${BX0 + 200} ${WALL_BASE_Y - 60} L${BX0 + 140} ${WALL_BASE_Y - 60} Z`} fill="#fff" />
      </g>
      {/* the A-frame chalkboard */}
      <g>
        <line x1={bx - 96} y1={FLOOR_Y + 6} x2={bx - 78} y2={by - 104} stroke="#5b4e3e" strokeWidth={12} strokeLinecap="round" />
        <line x1={bx + 96} y1={FLOOR_Y + 6} x2={bx + 78} y2={by - 104} stroke="#5b4e3e" strokeWidth={12} strokeLinecap="round" />
        <rect x={bx - 98} y={by - 94} width={196} height={180} rx={6} fill="#6b5b48" stroke={INK} strokeWidth={4} />
        <rect x={bx - 86} y={by - 82} width={172} height={156} fill="#1f2421" />
        <path d={`M${bx - 80} ${by - 70} q40 -6 80 0`} stroke="#fff" strokeOpacity={0.08} strokeWidth={14} fill="none" />
        <T x={bx} y={by - 22} s={36} w={800} fill="#efede6" ls={0} f={CHALK}>BOOKED</T>
        <T x={bx} y={by + 32} s={33} w={800} fill="#efede6" ls={0} f={CHALK}>3 WEEKS</T>
        <line x1={bx - 56} y1={by + 50} x2={bx + 56} y2={by + 48} stroke="#efede6" strokeWidth={3} opacity={0.8} />
        <rect x={bx - 40} y={by + 76} width={80} height={6} fill="#c9ccd1" opacity={0.7} />
      </g>
    </g>
  );
};

// ======================================================================== exports
export const SetABack: React.FC<{ id: SceneId; t: number }> = ({ id, t }) => {
  switch (id) {
    case "reunion": return <ReunionBack t={t} />;
    case "junkyard": return <JunkyardBack t={t} />;
    case "helpwanted": return <HelpWantedBack t={t} />;
    case "redo": case "night3am": case "certified": return <GarageBack id={id} t={t} />;
    case "open": return <OpenBack t={t} />;
    case "booked": return <BookedBack t={t} />;
    default: return null;
  }
};
export const SetAFront: React.FC<{ id: SceneId; t: number }> = ({ id, t }) => {
  switch (id) {
    case "junkyard": return <ScrapCard t={t} />;
    case "helpwanted": return <HelpCard t={t} />;
    case "booked": return <BookedFront />;
    default: return null;
  }
};
