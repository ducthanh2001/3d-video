// CAR3AM. WORLD agent. A rainy 3 AM street in 2.5D: dark sky above a roofline, an apartment facade with the FOUR lit
// window rooms from tl.WINDOWS (bed / party / desk + monitor / small dim room; the QUIET ONE's bulb goes out at
// T.QUIET_OFF), one street lamp with a cone of rain, the wet road (receding seams, puddles, light streak reflections),
// the dead car (side view, facing right, hood open, engine bay + battery), the taxi (far lane, facing left, checker band +
// roof sign). Window FRAMES + glass + rain on glass are in WorldFront (they sit over the window people, never over the road).
// Colour only as meaning: headlights pale warm-white while flickering (0-18), GOLD from 406. Everything else B&W.
// Pure function of t (hash/noise1 only).
import React from "react";
import { clamp, ease, hash, lerp, noise1 } from "../../kit/core";
import {
  CAR, FILM, FLOOR_Y, GOLD, LAMP_POST, T, TAXI, WIN_WARM, WINDOWS, WinId, cam, headlightsAt, u, w2s,
} from "./tl";

const f1 = (n: number) => n.toFixed(1);
type Pt = [number, number];
const pts = (p: Pt[]) => p.map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ");
const PALE = "#fff1d6";

// ---------------------------------------------------------------- layout (world px)
const ROOF_Y = 205;          // roofline (sky above)
const WALL_BASE = 1232;      // facade meets the far sidewalk
const CURB_Y = 1292;         // far curb edge (top face of the curb)
const ROAD_Y = 1306;         // road starts
const NEAR_CURB = 1885;      // near curb
const DASH_Y = 1446;         // lane dashes (between the taxi lane and the car lane)
const FAR_Y = 1424;          // taxi feet line (far lane)
const TAXI_S = 0.88;
const LAMP = { x: LAMP_POST.x, base: 1262, top: 902, hx: 318, hy: 904 }; // post + lamp head (light source at hx,hy)
const CAR_L = 390;
/** the headlight in world coords (car local (386, -84)) */
export const HEAD = { x: CAR.x0 + 386, y: FLOOR_Y - 84 };
/** the battery terminals in world coords (car local (362, -116)) */
export const BATT = { x: CAR.x0 + 362, y: FLOOR_Y - 116 };

// ---------------------------------------------------------------- timing helpers
/** the car creeps a few px while pushed (alone 170-194, rolls back after the slip; together 380-402, stays) */
export const carDx = (t: number) => {
  if (t < 170) return 0;
  if (t < 196) return 5 * ease.inOut(u(t, 170, 194));
  if (t < 380) return 5 * (1 - ease.inOut(u(t, 197, 207)));
  return 9 * ease.inOut(u(t, 380, 402));
};
/** body jolt: coughs at 2 and 9, the engine catching at 404, idle shiver after */
const carDy = (t: number) => {
  let d = 0;
  for (const c of [2, 9]) if (t >= c && t < c + 6) d += -2.4 * Math.sin(((t - c) / 6) * Math.PI) * (1 - (t - c) / 6);
  if (t >= 404) d += t < 410 ? -3 * Math.sin(((t - 404) / 6) * Math.PI) : 0.7 * Math.sin(t * 2.9);
  return d;
};
/** headlight brightness incl. the end flare */
const headI = (t: number) => headlightsAt(t) * (t >= T.FLARE[0] ? 1 + 1.6 * ease.in(u(t, T.FLARE[0], FILM - 1)) : 1);
const headCol = (t: number) => (t < 200 ? PALE : GOLD);

/** room light level per window (0 dark .. 1 full) */
const winLight = (t: number, id: WinId) => {
  if (id === "BEST") return 0.82;
  if (id === "GROUP") return 0.62 + 0.04 * noise1(t * 0.7, 3);
  if (id === "PARTY") { const b = 1 - ((t % 14) / 14); return 0.86 + 0.14 * b * b; }
  // QUIET: smallest, dimmest; the bulb goes out at T.QUIET_OFF (one blink, then dark)
  const off = T.QUIET_OFF;
  if (t < off) return 0.52;
  if (t < off + 1) return 0.12;
  if (t < off + 2) return 0.3;
  return 0;
};

/** taxi: rear x (world, facing LEFT so the front is at rear - 390*S); null when gone */
const taxiRear = (t: number): number | null => {
  const [a, b] = T.TAXI;
  if (t < a || t >= b + 2) return null;
  const L = CAR_L * TAXI_S;
  if (t < 270) return lerp(TAXI.inX + L, TAXI.stopX, ease.out(u(t, a, 270)));
  if (t < 310) return TAXI.stopX;
  return lerp(TAXI.stopX, TAXI.stopX - 1900, ease.in(u(t, 310, b + 1)));
};
const taxiDoor = (t: number) => (t < 271 ? 0 : t < 276 ? ease.out(u(t, 271, 276)) : t < 304 ? 1 : 1 - ease.inOut(u(t, 304, 309)));

// ---------------------------------------------------------------- defs
export const WorldDefs: React.FC = () => (
  <defs>
    <linearGradient id="c3-w-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#040506" /><stop offset="1" stopColor="#15181d" /></linearGradient>
    <linearGradient id="c3-w-wall" gradientUnits="userSpaceOnUse" x1="0" y1={ROOF_Y} x2="0" y2={WALL_BASE}><stop offset="0" stopColor="#0a0b0d" /><stop offset="0.55" stopColor="#141619" /><stop offset="1" stopColor="#1b1d21" /></linearGradient>
    <linearGradient id="c3-w-road" gradientUnits="userSpaceOnUse" x1="0" y1={ROAD_Y} x2="0" y2={NEAR_CURB}><stop offset="0" stopColor="#191b1f" /><stop offset="0.35" stopColor="#101215" /><stop offset="1" stopColor="#08090b" /></linearGradient>
    <linearGradient id="c3-w-walk" gradientUnits="userSpaceOnUse" x1="0" y1={WALL_BASE} x2="0" y2={CURB_Y}><stop offset="0" stopColor="#141518" /><stop offset="1" stopColor="#25272b" /></linearGradient>
    <linearGradient id="c3-w-cone" gradientUnits="userSpaceOnUse" x1="0" y1={LAMP.hy} x2="0" y2={1580}><stop offset="0" stopColor={PALE} stopOpacity="0.26" /><stop offset="0.6" stopColor={PALE} stopOpacity="0.08" /><stop offset="1" stopColor={PALE} stopOpacity="0" /></linearGradient>
    <linearGradient id="c3-w-beamG" gradientUnits="userSpaceOnUse" x1={HEAD.x} y1="0" x2={HEAD.x + 560} y2="0"><stop offset="0" stopColor={GOLD} stopOpacity="0.9" /><stop offset="0.5" stopColor={GOLD} stopOpacity="0.32" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></linearGradient>
    <linearGradient id="c3-w-beamW" gradientUnits="userSpaceOnUse" x1={HEAD.x} y1="0" x2={HEAD.x + 560} y2="0"><stop offset="0" stopColor={PALE} stopOpacity="0.5" /><stop offset="0.5" stopColor={PALE} stopOpacity="0.14" /><stop offset="1" stopColor={PALE} stopOpacity="0" /></linearGradient>
    <linearGradient id="c3-w-taxibeam" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#f4f1ea" stopOpacity="0.35" /><stop offset="1" stopColor="#f4f1ea" stopOpacity="0" /></linearGradient>
    <linearGradient id="c3-w-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2a2e35" /><stop offset="0.5" stopColor="#15171b" /><stop offset="1" stopColor="#0c0d10" /></linearGradient>
    <linearGradient id="c3-w-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0.3" stopColor="#fff" stopOpacity="0" /><stop offset="0.45" stopColor="#fff" stopOpacity="0.1" /><stop offset="0.55" stopColor="#fff" stopOpacity="0.02" /><stop offset="0.62" stopColor="#fff" stopOpacity="0.07" /><stop offset="0.75" stopColor="#fff" stopOpacity="0" /></linearGradient>
    <linearGradient id="c3-w-ao" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0.55" /><stop offset="1" stopColor="#000" stopOpacity="0" /></linearGradient>
    <radialGradient id="c3-w-warm"><stop offset="0" stopColor={WIN_WARM} stopOpacity="0.5" /><stop offset="0.4" stopColor={WIN_WARM} stopOpacity="0.16" /><stop offset="1" stopColor={WIN_WARM} stopOpacity="0" /></radialGradient>
    <radialGradient id="c3-w-pale"><stop offset="0" stopColor={PALE} stopOpacity="0.55" /><stop offset="0.35" stopColor={PALE} stopOpacity="0.18" /><stop offset="1" stopColor={PALE} stopOpacity="0" /></radialGradient>
    <radialGradient id="c3-w-gold"><stop offset="0" stopColor={GOLD} stopOpacity="0.85" /><stop offset="0.35" stopColor={GOLD} stopOpacity="0.3" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></radialGradient>
    <radialGradient id="c3-w-bulb"><stop offset="0" stopColor="#fffaf0" stopOpacity="1" /><stop offset="0.3" stopColor="#fff1d6" stopOpacity="0.5" /><stop offset="1" stopColor="#fff1d6" stopOpacity="0" /></radialGradient>
    <radialGradient id="c3-w-cool"><stop offset="0" stopColor="#e6eef4" stopOpacity="0.5" /><stop offset="0.4" stopColor="#e6eef4" stopOpacity="0.14" /><stop offset="1" stopColor="#e6eef4" stopOpacity="0" /></radialGradient>
    <radialGradient id="c3-w-shadow"><stop offset="0" stopColor="#000" stopOpacity="0.8" /><stop offset="0.6" stopColor="#000" stopOpacity="0.35" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
    <radialGradient id="c3-w-vig" cx="0.5" cy="0.5" r="0.72"><stop offset="0.5" stopColor="#000" stopOpacity="0" /><stop offset="0.82" stopColor="#000" stopOpacity="0.4" /><stop offset="1" stopColor="#000" stopOpacity="0.78" /></radialGradient>
    <radialGradient id="c3-w-flare"><stop offset="0" stopColor="#fff" stopOpacity="1" /><stop offset="0.25" stopColor="#fffaf0" stopOpacity="0.85" /><stop offset="0.6" stopColor="#fff6e2" stopOpacity="0.35" /><stop offset="1" stopColor="#fff6e2" stopOpacity="0" /></radialGradient>
    <filter id="c3-w-b1" x="-0.5" y="-2" width="2" height="5"><feGaussianBlur stdDeviation="1.6 0.8" /></filter>
    <filter id="c3-w-b6" x="-0.5" y="-0.5" width="2" height="2"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="c3-w-b14" x="-0.5" y="-0.5" width="2" height="2"><feGaussianBlur stdDeviation="14" /></filter>
    {WINDOWS.map((w, i) => <clipPath key={i} id={`c3-w-clip-${i}`}><rect x={w.cx - w.w / 2} y={w.top} width={w.w} height={w.sill - w.top} /></clipPath>)}
  </defs>
);

// ---------------------------------------------------------------- sky + facade
const Sky: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={-800} y={-600} width={2800} height={ROOF_Y + 640} fill="url(#c3-w-sky)" />
    {[0, 1, 2, 3].map((i) => (
      <ellipse key={i} cx={((hash(i * 3.1) * 1600 + t * (0.25 + 0.1 * i)) % 1900) - 400} cy={60 + hash(i * 7.3) * 110} rx={260 + hash(i) * 200} ry={50 + hash(i * 2.2) * 30} fill="#2a2e35" opacity={0.25} filter="url(#c3-w-b14)" />
    ))}
    {/* roof silhouettes: AC box, antenna, water tank */}
    <rect x={290} y={ROOF_Y - 44} width={92} height={44} fill="#07080a" />
    <rect x={300} y={ROOF_Y - 38} width={72} height={3} fill="#1b1d21" />
    <line x1={760} y1={ROOF_Y} x2={760} y2={ROOF_Y - 130} stroke="#07080a" strokeWidth={4} />
    {[0, 1, 2].map((i) => <line key={i} x1={740 + i * 6} y1={ROOF_Y - 100 + i * 22} x2={780 - i * 6} y2={ROOF_Y - 100 + i * 22} stroke="#07080a" strokeWidth={3} />)}
    <rect x={985} y={ROOF_Y - 82} width={84} height={70} rx={6} fill="#07080a" />
    <rect x={990} y={ROOF_Y - 14} width={6} height={14} fill="#07080a" /><rect x={1058} y={ROOF_Y - 14} width={6} height={14} fill="#07080a" />
  </g>
);

/** an unlit window: dark glass with a faint sky reflection + frame */
const DarkWindow: React.FC<{ x0: number; y0: number; w: number; h: number; k: number }> = ({ x0, y0, w, h, k }) => (
  <g>
    <rect x={x0 - 8} y={y0 - 8} width={w + 16} height={h + 16} fill="#1f2125" />
    <rect x={x0} y={y0} width={w} height={h} fill="url(#c3-w-glass)" />
    <polygon points={pts([[x0 + w * 0.15, y0], [x0 + w * 0.42, y0], [x0 + w * 0.05, y0 + h], [x0, y0 + h], [x0, y0 + h * 0.6]])} fill="#fff" opacity={0.035 + 0.02 * hash(k)} />
    <rect x={x0} y={y0 + h * 0.17} width={w} height={6} fill="#1f2125" />
    <rect x={x0 + w / 2 - 3} y={y0 + h * 0.17} width={6} height={h * 0.83} fill="#1f2125" />
    <rect x={x0 - 14} y={y0 + h + 6} width={w + 28} height={9} fill="#2b2d31" />
    <rect x={x0 - 14} y={y0 + h + 15} width={w + 28} height={5} fill="#000" opacity={0.5} />
  </g>
);

const Facade: React.FC<{ t: number }> = ({ t }) => {
  const upper = [...WINDOWS.map((w) => ({ cx: w.cx, w: w.w })), { cx: -40, w: 180 }, { cx: 1125, w: 190 }];
  return (
    <g>
      <rect x={-800} y={ROOF_Y} width={2800} height={WALL_BASE - ROOF_Y} fill="url(#c3-w-wall)" />
      {/* concrete panel joints */}
      {Array.from({ length: 22 }, (_, i) => <rect key={i} x={-800} y={ROOF_Y + 22 + i * 47} width={2800} height={1.2} fill="#000" opacity={0.28} />)}
      {/* parapet + floor bands */}
      <rect x={-800} y={ROOF_Y - 6} width={2800} height={18} fill="#24262a" />
      <rect x={-800} y={ROOF_Y + 12} width={2800} height={8} fill="#000" opacity={0.5} />
      <rect x={-800} y={512} width={2800} height={14} fill="#1e2024" />
      <rect x={-800} y={526} width={2800} height={5} fill="#000" opacity={0.45} />
      <rect x={-800} y={840} width={2800} height={18} fill="#1e2024" />
      <rect x={-800} y={840} width={2800} height={1.5} fill="#fff" opacity={0.06} />
      <rect x={-800} y={858} width={2800} height={7} fill="#000" opacity={0.45} />
      {/* upper floor: all dark */}
      {upper.map((w, i) => <DarkWindow key={i} x0={w.cx - w.w / 2} y0={290} w={w.w} h={180} k={i} />)}
      {/* first floor neighbours (dark) */}
      <DarkWindow x0={-130} y0={575} w={180} h={215} k={9} />
      <DarkWindow x0={1030} y0={575} w={190} h={215} k={10} />
      {/* ground floor: the building door (left, a dim light above it), a shop with its shutter down */}
      <rect x={14} y={1030} width={104} height={WALL_BASE - 1030} fill="#08090b" />
      <rect x={22} y={1040} width={88} height={WALL_BASE - 1040} fill="#121418" />
      <rect x={30} y={1050} width={72} height={70} fill="#1c1f24" />
      <rect x={96} y={1130} width={4} height={18} fill="#4a4d52" />
      <rect x={52} y={1006} width={28} height={10} rx={3} fill="#3a3c40" />
      <ellipse cx={66} cy={1020} rx={70} ry={50} fill="url(#c3-w-warm)" opacity={0.35} />
      <rect x={58} y={1014} width={16} height={5} rx={2} fill={WIN_WARM} opacity={0.75} />
      <rect x={330} y={918} width={470} height={34} fill="#1a1c20" />
      <rect x={330} y={952} width={470} height={WALL_BASE - 952} fill="#202226" />
      {Array.from({ length: 30 }, (_, i) => <rect key={i} x={330} y={958 + i * 9.2} width={470} height={2} fill="#000" opacity={0.45} />)}
      <rect x={330} y={WALL_BASE - 10} width={470} height={10} fill="#2c2e33" />
      <rect x={880} y={930} width={120} height={150} fill="#101215" />
      <rect x={886} y={936} width={108} height={138} fill="url(#c3-w-glass)" />
      {/* drainpipe between PARTY and GROUP, water spilling at the foot */}
      <rect x={559} y={ROOF_Y + 10} width={12} height={WALL_BASE - ROOF_Y - 22} fill="#25272b" />
      <rect x={559} y={ROOF_Y + 10} width={3} height={WALL_BASE - ROOF_Y - 22} fill="#fff" opacity={0.06} />
      {[300, 520, 830, 1060].map((y, i) => <rect key={i} x={555} y={y} width={20} height={6} fill="#2e3034" />)}
      <path d={`M565 ${WALL_BASE - 14} q0 8 -12 12`} stroke="#25272b" strokeWidth={12} fill="none" />
      {Array.from({ length: 5 }, (_, i) => { const k = ((t * 0.9 + i * 2.3) % 6) / 6; return <circle key={i} cx={548 - 8 * k} cy={WALL_BASE - 2 + 10 * k * k} r={2.2} fill="#cfd6df" opacity={0.4 * (1 - k)} />; })}
      {/* light on the wall: the lamp + the lit windows */}
      <ellipse cx={LAMP.hx} cy={LAMP.hy + 60} rx={260} ry={220} fill="url(#c3-w-pale)" opacity={0.3} />
      {WINDOWS.map((w, i) => {
        const L = winLight(t, w.id);
        return L > 0.01 ? <ellipse key={i} cx={w.cx} cy={(w.top + w.sill) / 2 + 30} rx={w.w * 0.95} ry={(w.sill - w.top) * 0.95} fill="url(#c3-w-warm)" opacity={0.42 * L} /> : null;
      })}
      {/* far sidewalk + curb */}
      <rect x={-800} y={WALL_BASE} width={2800} height={CURB_Y - WALL_BASE} fill="url(#c3-w-walk)" />
      <rect x={-800} y={WALL_BASE} width={2800} height={10} fill="url(#c3-w-ao)" />
      {Array.from({ length: 30 }, (_, i) => { const x = -800 + i * 100; return <line key={i} x1={x} y1={WALL_BASE} x2={x - 18} y2={CURB_Y} stroke="#000" strokeWidth={1.2} opacity={0.35} />; })}
      <rect x={-800} y={CURB_Y - 2} width={2800} height={3} fill="#4a4d53" opacity={0.7} />
      <rect x={-800} y={CURB_Y + 1} width={2800} height={ROAD_Y - CURB_Y - 1} fill="#2a2c31" />
    </g>
  );
};

// ---------------------------------------------------------------- the four lit rooms (behind the window people)
const Room: React.FC<{ t: number; i: number }> = ({ t, i }) => {
  const W0 = WINDOWS[i], x0 = W0.cx - W0.w / 2, x1 = W0.cx + W0.w / 2, y0 = W0.top, y1 = W0.sill, w = W0.w, h = y1 - y0, cx = W0.cx;
  const L = winLight(t, W0.id), ins = 13, cy0 = y0 + 22;
  const dark = (1 - L) * 0.9;
  const prop = "#3b352c", propDk = "#26221c", propLt = "#857a68";
  let props: React.ReactNode = null, lights: React.ReactNode = null;
  if (W0.id === "BEST") {
    // a bed (headboard left, pillow, blanket) mostly below the sill + a nightstand with a warm lamp; a frame on the wall
    props = (
      <g>
        <rect x={x0 + 46} y={y0 + 54} width={48} height={36} fill={propDk} /><rect x={x0 + 50} y={y0 + 58} width={40} height={28} fill="#9b927f" />
        <rect x={x0 + ins + 4} y={y1 - 66} width={12} height={66} rx={3} fill={propDk} />
        <rect x={x0 + ins + 4} y={y1 - 66} width={12} height={3} fill={propLt} />
        <rect x={x0 + ins + 16} y={y1 - 16} width={w - 2 * ins - 50} height={16} fill="#8f8676" />
        <rect x={x0 + ins + 16} y={y1 - 16} width={w - 2 * ins - 50} height={3} fill="#c2b8a4" />
        <ellipse cx={x0 + ins + 36} cy={y1 - 16} rx={20} ry={8} fill="#cfc5b0" />
        <rect x={x1 - ins - 32} y={y1 - 34} width={30} height={34} fill={prop} />
        <rect x={x1 - ins - 32} y={y1 - 34} width={30} height={3} fill={propLt} />
        <rect x={x1 - ins - 19} y={y1 - 50} width={4} height={16} fill={propDk} />
      </g>
    );
    lights = (
      <g>
        <circle cx={x1 - ins - 17} cy={y1 - 56} r={60} fill="url(#c3-w-warm)" opacity={0.9} />
        <polygon points={pts([[x1 - ins - 27, y1 - 50], [x1 - ins - 7, y1 - 50], [x1 - ins - 11, y1 - 64], [x1 - ins - 23, y1 - 64]])} fill="#f3e6c8" />
      </g>
    );
  } else if (W0.id === "PARTY") {
    // a party room: string lights, a shelf with bottles, a speaker, two background dancers (silhouettes), a sweeping light
    const dancer = (dx: number, k: number, s: number) => {
      const bob = Math.abs(Math.sin(t * 0.45 + k * 1.7)) * 6, hx = dx + Math.sin(t * 0.22 + k) * 4, hy = y1 - 62 * s - bob;
      const arm = Math.sin(t * 0.45 + k * 1.7) > 0.3;
      return (
        <g key={k} fill="#2c2721">
          <circle cx={hx} cy={hy} r={10 * s} />
          <path d={`M${f1(hx - 15 * s)} ${y1} L${f1(hx - 13 * s)} ${f1(hy + 18 * s)} Q${f1(hx)} ${f1(hy + 8 * s)} ${f1(hx + 13 * s)} ${f1(hy + 18 * s)} L${f1(hx + 15 * s)} ${y1} Z`} />
          {arm && <line x1={hx + 10 * s} y1={hy + 16 * s} x2={hx + 20 * s} y2={hy - 14 * s} stroke="#2c2721" strokeWidth={6 * s} strokeLinecap="round" />}
        </g>
      );
    };
    props = (
      <g>
        <ellipse cx={cx + Math.sin(t * 0.13) * w * 0.32} cy={y0 + 90} rx={46} ry={34} fill="#fff8e6" opacity={0.28} filter="url(#c3-w-b6)" />
        <rect x={x0 + ins + 6} y={y0 + 70} width={52} height={4} fill={propDk} />
        {[0, 1, 2, 3].map((k) => <rect key={k} x={x0 + ins + 9 + k * 12} y={y0 + 52 + (k % 2) * 4} width={6} height={18 - (k % 2) * 4} rx={2} fill={propDk} />)}
        <rect x={x1 - ins - 30} y={y1 - 56} width={26} height={56} fill={propDk} />
        <circle cx={x1 - ins - 17} cy={y1 - 40} r={8} fill="#141210" /><circle cx={x1 - ins - 17} cy={y1 - 40} r={8 * (0.6 + 0.4 * (1 - (t % 14) / 14))} fill="#3d372f" />
        <circle cx={x1 - ins - 17} cy={y1 - 18} r={5} fill="#141210" />
        <g opacity={0.75}>{dancer(x0 + 44, 0, 0.6)}{dancer(x1 - 58, 1, 0.55)}</g>
      </g>
    );
    const strings = [0, 1].map((s) => {
      const ya = y0 + 30 + s * 10, sag = 16 + s * 6, n = 13;
      const p = (q: number): Pt => [lerp(x0 + ins, x1 - ins, q), ya + sag * 4 * q * (1 - q)];
      return (
        <g key={s}>
          <polyline points={pts(Array.from({ length: 21 }, (_, k) => p(k / 20)))} fill="none" stroke="#1d1a16" strokeWidth={1.2} />
          {Array.from({ length: n }, (_, k) => {
            const [bx, by] = p(k / (n - 1)), tw = 0.45 + 0.55 * clamp(0.5 + noise1(t * 0.35 + k * 3.7 + s * 11, 7));
            return <g key={k}><circle cx={bx} cy={by + 3} r={7} fill="url(#c3-w-bulb)" opacity={0.6 * tw} /><circle cx={bx} cy={by + 3} r={2.4} fill="#fff7e4" opacity={0.5 + 0.5 * tw} /></g>;
          })}
        </g>
      );
    });
    lights = <g>{strings}</g>;
  } else if (W0.id === "GROUP") {
    // a desk on the right with a glowing monitor (a game flickering on it), a poster on the left
    const mx = x1 - ins - 74, my = y1 - 74;
    const fl = 0.75 + 0.25 * clamp(0.5 + noise1(t * 0.9, 5));
    props = (
      <g>
        <rect x={x0 + ins + 10} y={y0 + 44} width={34} height={46} fill={propDk} /><rect x={x0 + ins + 13} y={y0 + 47} width={28} height={40} fill="#6e6658" />
        <rect x={cx - 6} y={y1 - 28} width={x1 - ins - cx + 4} height={6} fill={prop} />
        <rect x={cx - 6} y={y1 - 28} width={x1 - ins - cx + 4} height={1.5} fill={propLt} />
        <rect x={mx + 26} y={my + 36} width={6} height={10} fill={propDk} /><rect x={mx + 16} y={y1 - 31} width={26} height={3} fill={propDk} />
        <rect x={x1 - ins - 14} y={y1 - 52} width={10} height={24} fill={propDk} />
      </g>
    );
    lights = (
      <g>
        <ellipse cx={mx + 29} cy={my + 18} rx={90} ry={70} fill="url(#c3-w-cool)" opacity={fl} />
        <rect x={mx - 2} y={my - 2} width={62} height={40} rx={2} fill="#111" />
        <rect x={mx} y={my} width={58} height={36} fill="#cfdae2" opacity={0.85 * fl} />
        {Array.from({ length: 5 }, (_, k) => <rect key={k} x={mx + 3 + hash(k * 3.1 + Math.floor(t / 4)) * 40} y={my + 3 + hash(k * 7.7 + Math.floor(t / 4)) * 24} width={6 + hash(k) * 12} height={4 + hash(k * 2.2) * 6} fill={k % 2 ? "#fff" : "#7f8b94"} opacity={0.7} />)}
      </g>
    );
  } else {
    // QUIET ONE: a small plain room, a single hanging bulb (it goes out), a chair, a small bed corner
    const on = L / 0.52;
    props = (
      <g>
        <rect x={x0 + ins + 6} y={y1 - 52} width={4} height={52} fill={propDk} />
        <rect x={x0 + ins + 6} y={y1 - 26} width={26} height={4} fill={propDk} />
        <rect x={x0 + ins + 28} y={y1 - 26} width={4} height={26} fill={propDk} />
        <rect x={x1 - ins - 46} y={y1 - 12} width={44} height={12} fill="#7c7465" />
        <rect x={x1 - ins - 6} y={y1 - 34} width={6} height={34} fill={propDk} />
      </g>
    );
    lights = (
      <g>
        <line x1={cx + 8} y1={y0} x2={cx + 8} y2={y0 + 40} stroke="#1a1815" strokeWidth={1.5} />
        <circle cx={cx + 8} cy={y0 + 46} r={70} fill="url(#c3-w-warm)" opacity={0.9 * on} />
        <circle cx={cx + 8} cy={y0 + 46} r={16} fill="url(#c3-w-bulb)" opacity={on} />
        <circle cx={cx + 8} cy={y0 + 45} r={5} fill={on > 0.05 ? "#fff6df" : "#2a2824"} opacity={on > 0.05 ? 0.4 + 0.6 * clamp(on) : 1} />
      </g>
    );
  }
  return (
    <g clipPath={`url(#c3-w-clip-${i})`}>
      <rect x={x0} y={y0} width={w} height={h} fill="#16140f" />
      {/* back wall (lit), ceiling + side walls in perspective */}
      <rect x={x0 + ins} y={cy0} width={w - 2 * ins} height={h} fill={WIN_WARM} opacity={0.9} />
      <ellipse cx={cx} cy={y0 + h * 0.45} rx={w * 0.5} ry={h * 0.55} fill="#fff8ea" opacity={0.25} />
      <polygon points={pts([[x0, y0], [x1, y0], [x1 - ins, cy0], [x0 + ins, cy0]])} fill="#6e6454" />
      <polygon points={pts([[x0, y0], [x0 + ins, cy0], [x0 + ins, y1], [x0, y1]])} fill="#8f8470" />
      <polygon points={pts([[x1, y0], [x1 - ins, cy0], [x1 - ins, y1], [x1, y1]])} fill="#857a67" />
      {props}
      {/* curtains (half drawn) */}
      <path d={`M${x0} ${y0} L${x0 + 26} ${y0} Q${x0 + 18} ${y0 + h * 0.5} ${x0 + 30} ${y1} L${x0} ${y1} Z`} fill="#a89c86" />
      <path d={`M${x1} ${y0} L${x1 - 22} ${y0} Q${x1 - 14} ${y0 + h * 0.5} ${x1 - 26} ${y1} L${x1} ${y1} Z`} fill="#a0947e" />
      {[0, 1].map((k) => <line key={k} x1={x0 + 8 + k * 9} y1={y0} x2={x0 + 12 + k * 9} y2={y1} stroke="#000" strokeWidth={1} opacity={0.15} />)}
      <rect x={x0} y={y0} width={w} height={h} fill="#050607" opacity={dark} />
      {lights}
    </g>
  );
};

// ---------------------------------------------------------------- the street lamp
const Lamp: React.FC = () => {
  const { x, base, top, hx, hy } = LAMP;
  return (
    <g>
      <ellipse cx={x} cy={base + 2} rx={24} ry={5} fill="url(#c3-w-shadow)" />
      <rect x={x - 7} y={base - 34} width={14} height={34} fill="#1b1d21" />
      <rect x={x - 4.5} y={top} width={9} height={base - top - 30} fill="#25272b" />
      <rect x={x + 1} y={top} width={2} height={base - top - 30} fill="#fff" opacity={0.12} />
      <path d={`M${x} ${top + 6} q0 -16 18 -16 L${hx + 20} ${hy - 12}`} stroke="#25272b" strokeWidth={7} fill="none" />
      <path d={`M${hx - 26} ${hy - 4} L${hx + 30} ${hy - 4} L${hx + 24} ${hy - 14} L${hx - 18} ${hy - 14} Z`} fill="#2e3035" />
      <rect x={hx - 22} y={hy - 4} width={48} height={5} rx={2} fill="#fffaf0" />
      <ellipse cx={hx + 2} cy={hy} rx={60} ry={34} fill="url(#c3-w-bulb)" opacity={0.75} />
    </g>
  );
};
const LampCone: React.FC<{ op?: number }> = ({ op = 1 }) => (
  <polygon points={pts([[LAMP.hx - 22, LAMP.hy], [LAMP.hx + 26, LAMP.hy], [LAMP.hx + 270, 1580], [LAMP.hx - 280, 1580]])} fill="url(#c3-w-cone)" opacity={op} />
);

// ---------------------------------------------------------------- the road
const PUDDLES = [
  { x: 495, y: 1510, rx: 78, ry: 10 }, { x: 1080, y: 1566, rx: 120, ry: 12 }, { x: 300, y: 1648, rx: 160, ry: 15 },
  { x: 780, y: 1720, rx: 190, ry: 17 }, { x: 1190, y: 1800, rx: 140, ry: 14 }, { x: -10, y: 1560, rx: 90, ry: 10 }, { x: 640, y: 1395, rx: 110, ry: 8 },
];
/** a vertical shimmering light reflection on the wet road: a soft column + thin broken ripples */
const Streak: React.FC<{ t: number; x: number; y0: number; y1: number; w: number; col: string; op: number; seed: number }> = ({ t, x, y0, y1, w, col, op, seed }) => {
  if (op < 0.005) return null;
  const n = 40, out: React.ReactNode[] = [], tq = Math.floor(t / 2);
  for (let j = 0; j < n; j++) {
    const k = (j + hash(j * 7.3 + seed) * 0.6) / n, y = lerp(y0, y1, k), ww = w * (0.25 + 0.9 * hash(j * 3.7 + seed + tq * 0.37)) * (1 + 0.6 * k);
    const dx = noise1(j * 0.6 + t * 0.15, seed) * 9 * (0.4 + k);
    out.push(<rect key={j} x={x + dx - ww / 2} y={y} width={ww} height={1.5 + 2.5 * hash(j * 2.3 + seed)} rx={1} fill={col} opacity={op * Math.pow(1 - k, 0.9) * (0.35 + 0.65 * hash(j * 1.9 + seed * 7 + tq))} />);
  }
  return (
    <g>
      <rect x={x - w * 0.35} y={y0} width={w * 0.7} height={(y1 - y0) * 0.75} fill={col} opacity={op * 0.35} filter="url(#c3-w-b14)" />
      <g filter="url(#c3-w-b1)">{out}</g>
    </g>
  );
};
const Road: React.FC<{ t: number }> = ({ t }) => {
  const c = cam(t), vp = { x: c.cx, y: c.cy - 560 };
  const q = (ROAD_Y - vp.y) / (NEAR_CURB - vp.y);
  const h = headI(t), hc = headCol(t);
  return (
    <g>
      <rect x={-800} y={ROAD_Y} width={2800} height={NEAR_CURB - ROAD_Y} fill="url(#c3-w-road)" />
      <rect x={-800} y={ROAD_Y} width={2800} height={14} fill="url(#c3-w-ao)" />
      {/* receding asphalt seams (converge to the eye's vanishing point: they swing with the camera) */}
      {[-900, -300, 300, 900, 1500, 2100].map((X, i) => {
        const xf = vp.x + (X - vp.x) * q;
        return <line key={i} x1={xf} y1={ROAD_Y} x2={X} y2={NEAR_CURB} stroke="#000" strokeWidth={2} opacity={0.4} />;
      })}
      {/* lane dashes */}
      {Array.from({ length: 14 }, (_, i) => { const x = -700 + i * 190; return <polygon key={i} points={pts([[x, DASH_Y], [x + 96, DASH_Y], [x + 100, DASH_Y + 7], [x + 2, DASH_Y + 7]])} fill="#8d9097" opacity={0.28} />; })}
      {/* puddles (lighter, reflective) */}
      {PUDDLES.map((p, i) => <g key={i}><ellipse cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} fill="#262a31" opacity={0.8} /><ellipse cx={p.x - p.rx * 0.2} cy={p.y - p.ry * 0.25} rx={p.rx * 0.5} ry={p.ry * 0.35} fill="#fff" opacity={0.04} /></g>)}
      {/* light pools */}
      <ellipse cx={LAMP.hx} cy={1560} rx={340} ry={60} fill="url(#c3-w-pale)" opacity={0.55} />
      {h > 0.01 && <ellipse cx={HEAD.x + 200} cy={1535} rx={t < 200 ? 320 : 420} ry={t < 200 ? 46 : 62} fill={t < 200 ? "url(#c3-w-pale)" : "url(#c3-w-gold)"} opacity={0.9 * clamp(h)} />}
      {/* reflections: the lamp, the lit windows, the headlights */}
      <Streak t={t} x={LAMP.hx} y0={ROAD_Y + 8} y1={1880} w={30} col={PALE} op={0.2} seed={1} />
      {WINDOWS.map((w, i) => <Streak key={i} t={t} x={w.cx} y0={ROAD_Y + 6} y1={1720} w={w.w * 0.42} col={WIN_WARM} op={0.09 * winLight(t, w.id)} seed={10 + i} />)}
      <Streak t={t} x={HEAD.x + carDx(t)} y0={FLOOR_Y + 4} y1={1880} w={t < 200 ? 26 : 40} col={hc} op={(t < 200 ? 0.5 : 0.8) * clamp(h)} seed={30} />
      {/* near curb + sidewalk */}
      <rect x={-800} y={NEAR_CURB} width={2800} height={4} fill="#4a4d53" opacity={0.8} />
      <rect x={-800} y={NEAR_CURB + 4} width={2800} height={16} fill="#24262a" />
      <rect x={-800} y={NEAR_CURB + 20} width={2800} height={400} fill="#0f1013" />
      {Array.from({ length: 30 }, (_, i) => { const x = -800 + i * 110; return <line key={i} x1={x} y1={NEAR_CURB + 20} x2={x + 30} y2={NEAR_CURB + 400} stroke="#000" strokeWidth={1.5} opacity={0.5} />; })}
    </g>
  );
};

// ---------------------------------------------------------------- cars (local coords: rear x 0 .. front x 390, ground y 0, facing right)
type CarOpt = { body: string; top: string; low: string; hood?: number; sedan?: boolean; taxi?: boolean; head?: number; headCol?: string; door?: number };
const CarShape: React.FC<CarOpt> = ({ body, top, low, hood = 0, sedan, taxi, head = 0, headCol: hcol = PALE, door = 0 }) => {
  const sil = sedan
    ? "M6 -16 L2 -60 Q2 -96 14 -102 L70 -108 L108 -164 Q114 -172 126 -172 L232 -170 Q244 -169 250 -162 L292 -110 L370 -102 Q392 -98 391 -74 L389 -24 Q388 -14 378 -14 L6 -14 Z"
    : "M6 -16 L2 -60 Q2 -98 14 -106 L54 -166 Q60 -175 72 -175 L206 -174 Q220 -173 228 -164 L292 -110 L370 -102 Q392 -98 391 -74 L389 -24 Q388 -14 378 -14 L6 -14 Z";
  const glass: Pt[] = sedan ? [[78, -110], [112, -160], [236, -160], [282, -112]] : [[22, -110], [60, -162], [206, -164], [278, -112]];
  const bpx = sedan ? 168 : 150;
  const wheel = (cx: number, k: number) => (
    <g key={k}>
      <circle cx={cx} cy={-34} r={42} fill="#060708" />
      <circle cx={cx} cy={-34} r={34} fill="#111215" />
      <circle cx={cx} cy={-34} r={20} fill="#5d6168" />
      <circle cx={cx} cy={-34} r={20} fill="none" stroke="#2a2c30" strokeWidth={3} />
      {[0, 1, 2, 3, 4].map((s) => { const a = s * 1.2566; return <line key={s} x1={cx} y1={-34} x2={cx + Math.cos(a) * 17} y2={-34 + Math.sin(a) * 17} stroke="#3e4147" strokeWidth={4} />; })}
      <circle cx={cx} cy={-34} r={5} fill="#8a8e95" />
    </g>
  );
  // hood: hinge at the windshield base (292,-110), swings up by hood*58 deg
  const ha = (-58 * hood * Math.PI) / 180, hl = 84;
  const hp = (dx: number, dy: number): Pt => [292 + dx * Math.cos(ha) - dy * Math.sin(ha), -110 + dx * Math.sin(ha) + dy * Math.cos(ha)];
  const dw = 96 * (1 - 0.55 * door);
  return (
    <g>
      <path d={sil} fill={body} />
      <rect x={10} y={-110} width={282} height={6} fill={top} opacity={0.8} />
      <rect x={6} y={-40} width={382} height={26} fill={low} opacity={0.9} />
      <polygon points={pts(glass)} fill="url(#c3-w-glass)" />
      <polygon points={pts([[glass[1][0] + 30, glass[1][1]], [glass[1][0] + 70, glass[1][1]], [glass[1][0] + 10, glass[0][1]], [glass[1][0] - 25, glass[0][1]]])} fill="#fff" opacity={0.07} />
      <rect x={bpx} y={-166} width={10} height={58} fill={body} />
      {/* roof highlight (the lamp) */}
      <path d={sedan ? "M112 -170 L240 -168" : "M60 -173 L214 -172"} stroke="#9ba0a8" strokeWidth={2.5} opacity={0.5} />
      {/* door seams + handle + mirror */}
      <path d={`M${bpx + 4} -108 L${bpx + 4} -22 M${sedan ? 286 : 268} -108 Q${sedan ? 296 : 278} -60 ${sedan ? 286 : 268} -22`} stroke="#000" strokeWidth={1.6} opacity={0.6} fill="none" />
      {sedan && <path d="M70 -108 L70 -22" stroke="#000" strokeWidth={1.6} opacity={0.6} />}
      <rect x={bpx + 22} y={-94} width={20} height={5} rx={2} fill={top} />
      <path d={`M${sedan ? 280 : 272} -112 l14 -14 l8 2 l-4 14 Z`} fill={low} />
      {/* bumpers */}
      <rect x={0} y={-44} width={14} height={18} rx={4} fill={low} />
      <rect x={376} y={-44} width={16} height={18} rx={4} fill={low} />
      {taxi && (
        <g>
          {Array.from({ length: 24 }, (_, k) => <rect key={k} x={40 + k * 12.5} y={-78} width={12.5} height={7} fill={k % 2 ? "#141414" : "#e8e5de"} />)}
          {Array.from({ length: 24 }, (_, k) => <rect key={`b${k}`} x={40 + k * 12.5} y={-71} width={12.5} height={7} fill={k % 2 ? "#e8e5de" : "#141414"} />)}
          <rect x={150} y={-194} width={56} height={20} rx={3} fill="#f4efe2" />
          <rect x={150} y={-194} width={56} height={20} rx={3} fill="none" stroke="#3a3a3a" strokeWidth={1.5} />
          <text x={178} y={-179} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={800} fontSize={13} fill="#202020" transform="translate(356 0) scale(-1 1)">TAXI</text>
          <rect x={172} y={-174} width={12} height={4} fill="#333" />
        </g>
      )}
      {/* rear door open: dark gap + the door swung toward us */}
      {door > 0.01 && (
        <g>
          <rect x={72} y={-106} width={96} height={86} fill="#050506" opacity={door} />
          <polygon points={pts([[168, -108], [168 - dw, -108 + 16 * door], [168 - dw, -18 + 22 * door], [168, -20]])} fill={body} />
          <polygon points={pts([[168, -108], [168 - dw, -108 + 16 * door], [168 - dw, -70 + 18 * door], [168, -70]])} fill="url(#c3-w-glass)" />
        </g>
      )}
      {wheel(82, 0)}{wheel(312, 1)}
      {/* lights: tail (dark grey, dead) + head */}
      <rect x={2} y={-96} width={10} height={22} rx={3} fill="#3a3335" />
      <path d="M372 -96 L388 -94 Q391 -86 389 -76 L372 -78 Z" fill={head > 0.02 ? hcol : "#55585e"} opacity={head > 0.02 ? 0.5 + 0.5 * clamp(head) : 1} />
      {/* engine bay (hood open) */}
      {hood > 0.01 && (
        <g>
          <polygon points={pts([[294, -110], [372, -102], [372, -90], [294, -96]])} fill="#060708" />
          <rect x={300} y={-112} width={40} height={16} rx={3} fill="#4a4d52" />
          {[0, 1, 2, 3].map((k) => <rect key={k} x={304 + k * 9} y={-116} width={5} height={6} fill="#5d6168" />)}
          <circle cx={322} cy={-118} r={8} fill="#2e3034" />
          <rect x={348} y={-114} width={22} height={16} rx={2} fill="#26282c" />
          <rect x={350} y={-118} width={5} height={4} fill="#9a9ea4" /><rect x={363} y={-118} width={5} height={4} fill="#9a9ea4" />
          <line x1={356} y1={-104} x2={hp(66, 0)[0]} y2={hp(66, 0)[1]} stroke="#6b6f76" strokeWidth={2} />
          {/* the open hood: underside face (lighter) + edge */}
          <polygon points={pts([hp(0, 0), hp(hl, 6), hp(hl, -6), hp(0, -4)])} fill="#4f535a" />
          <polygon points={pts([hp(0, 0), hp(hl, 6), hp(hl - 3, 12), hp(2, 5)])} fill={body} />
          <line x1={hp(4, -4)[0]} y1={hp(4, -4)[1]} x2={hp(hl - 2, -6)[0]} y2={hp(hl - 2, -6)[1]} stroke="#9ba0a8" strokeWidth={1.5} opacity={0.6} />
        </g>
      )}
      {hood <= 0.01 && <path d="M292 -110 L370 -102" stroke={top} strokeWidth={3} opacity={0.6} />}
    </g>
  );
};

const Exhaust: React.FC<{ t: number; x: number; y: number }> = ({ t, x, y }) => {
  const puffs: [number, number][] = [[2, 1], [9, 1.2], [404, 1.5]];
  for (let s = 412; s < 500; s += 12) puffs.push([s, 0.45]);
  const out: React.ReactNode[] = [];
  puffs.forEach(([s, k], i) => {
    const a = t - s;
    if (a < 0 || a > 28) return;
    const q = a / 28;
    for (let j = 0; j < 3; j++) {
      out.push(<circle key={`${i}_${j}`} cx={x - (a * 3.2 + j * 10) * k} cy={y - a * 0.9 * k - j * 4} r={(6 + a * 1.4 + j * 4) * k} fill={s < 20 ? "#6e7177" : "#9ea2a8"} opacity={(0.42 - 0.12 * j) * (1 - q) * (s < 20 ? 1 : 0.7)} />);
    }
  });
  return <g filter="url(#c3-w-b6)">{out}</g>;
};

const Sparks: React.FC<{ t: number }> = ({ t }) => {
  const a = t - 396;
  if (a < 0 || a > 12) return null;
  const x = BATT.x + carDx(t), y = BATT.y;
  return (
    <g>
      <circle cx={x} cy={y} r={50 * (1 - a / 12)} fill="url(#c3-w-bulb)" opacity={a < 3 ? 1 : 0.6 * (1 - a / 12)} />
      {Array.from({ length: 16 }, (_, i) => {
        const ang = -Math.PI * (0.1 + 0.8 * hash(i * 3.3)), sp = 5 + hash(i * 7.1) * 7, tt = a + (i % 3) * 0.6;
        const px = x + Math.cos(ang) * sp * tt, py = y + Math.sin(ang) * sp * tt + 0.45 * tt * tt;
        const vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp + 0.9 * tt;
        return <line key={i} x1={px} y1={py} x2={px - vx * 0.9} y2={py - vy * 0.9} stroke={i % 3 ? "#fff6d0" : "#ffffff"} strokeWidth={2.2} strokeLinecap="round" opacity={1 - a / 12} />;
      })}
    </g>
  );
};

const Beam: React.FC<{ t: number; op?: number }> = ({ t, op = 1 }) => {
  const h = headI(t);
  if (h < 0.01) return null;
  const x = HEAD.x + carDx(t), y = HEAD.y + carDy(t);
  return (
    <polygon points={pts([[x, y - 10], [x + 620, y - 120], [x + 640, FLOOR_Y + 70], [x, y + 8]])} fill={t < 200 ? "url(#c3-w-beamW)" : "url(#c3-w-beamG)"} opacity={clamp(h * op)} />
  );
};

const DeadCar: React.FC<{ t: number }> = ({ t }) => {
  const dx = carDx(t), dy = carDy(t), h = headI(t), hc = headCol(t);
  return (
    <g>
      {/* soft reflection of the car body on the wet road */}
      <g transform={`translate(${f1(CAR.x0 + dx)} ${FLOOR_Y}) scale(1 -0.55)`} opacity={0.18}>
        <CarShape body="#2e3136" top="#4b4f56" low="#1b1d21" hood={1} head={h} headCol={hc} />
      </g>
      <ellipse cx={CAR.x0 + dx + 196} cy={FLOOR_Y + 2} rx={220} ry={14} fill="url(#c3-w-shadow)" />
      <g transform={`translate(${f1(CAR.x0 + dx)} ${f1(FLOOR_Y + dy)})`}>
        <CarShape body="#33363c" top="#575b62" low="#1d1f23" hood={1} head={h} headCol={hc} />
      </g>
      {h > 0.01 && <circle cx={HEAD.x + dx} cy={HEAD.y + dy} r={t < 200 ? 40 : 120 + 60 * clamp(h - 1)} fill={t < 200 ? "url(#c3-w-bulb)" : "url(#c3-w-gold)"} opacity={clamp(h)} />}
      {t >= 406 && (
        <g opacity={clamp(h)}>
          {/* gold catches the wet front fender, bumper and the open hood edge */}
          <path d={`M${f1(CAR.x0 + dx + 300)} ${f1(FLOOR_Y + dy - 106)} L${f1(CAR.x0 + dx + 372)} ${f1(FLOOR_Y + dy - 100)} Q${f1(CAR.x0 + dx + 392)} ${f1(FLOOR_Y + dy - 96)} ${f1(CAR.x0 + dx + 391)} ${f1(FLOOR_Y + dy - 74)} L${f1(CAR.x0 + dx + 389)} ${f1(FLOOR_Y + dy - 24)}`} stroke={GOLD} strokeWidth={3} fill="none" opacity={0.75} />
          <circle cx={HEAD.x + dx} cy={HEAD.y + dy} r={30} fill="url(#c3-w-bulb)" />
        </g>
      )}
      <Exhaust t={t} x={CAR.x0 + dx + 4} y={FLOOR_Y - 20} />
    </g>
  );
};

const Taxi: React.FC<{ t: number }> = ({ t }) => {
  const r = taxiRear(t);
  if (r === null) return null;
  const S = TAXI_S, front = r - CAR_L * S, mv = t < 270 || t >= 310;
  const v = t < 270 ? 1 - u(t, T.TAXI[0], 270) : t >= 310 ? clamp(u(t, 310, T.TAXI[1]) * 2) : 0;
  const bounce = t >= 270 && t < 276 ? -2 * Math.sin(((t - 270) / 6) * Math.PI) : 0;
  return (
    <g>
      <ellipse cx={(r + front) / 2} cy={FAR_Y + 2} rx={190} ry={11} fill="url(#c3-w-shadow)" />
      {/* its headlights point left */}
      <polygon points={pts([[front + 4, FAR_Y - 76 * S], [front - 360, FAR_Y - 130], [front - 380, FAR_Y + 40], [front + 4, FAR_Y - 60 * S]])} fill="url(#c3-w-taxibeam)" />
      <g transform={`translate(${f1(r)} ${f1(FAR_Y + bounce)}) scale(${-S} ${S})`}>
        <CarShape body="#8e9095" top="#c3c5c9" low="#4a4c51" sedan taxi head={1} headCol="#f4f1ea" door={taxiDoor(t)} />
      </g>
      {mv && v > 0.05 && Array.from({ length: 6 }, (_, k) => (
        <rect key={k} x={front + 20 + k * 50} y={FAR_Y - 150 + k * 22} width={160 * v} height={2} fill="#cfd3d9" opacity={0.25 * v} />
      ))}
    </g>
  );
};
/** water thrown by the taxi wheels (arrival braking, leaving) */
const TaxiSpray: React.FC<{ t: number }> = ({ t }) => {
  const out: React.ReactNode[] = [];
  const spray = (t0: number, dur: number, xw: number, dir: number, key: string) => {
    const a = t - t0;
    if (a < 0 || a > dur) return;
    const q = a / dur;
    for (let i = 0; i < 18; i++) {
      const sp = 4 + hash(i * 3.1 + t0) * 9, ang = Math.PI * (0.15 + 0.35 * hash(i * 5.7 + t0));
      const px = xw + dir * Math.cos(ang) * sp * a, py = FAR_Y - 6 - Math.sin(ang) * sp * a + 0.8 * a * a;
      if (py > FAR_Y + 4) continue;
      out.push(<circle key={`${key}${i}`} cx={px} cy={py} r={2 + hash(i) * 2.5} fill="#d6dde6" opacity={0.55 * (1 - q)} />);
    }
    out.push(<ellipse key={`${key}m`} cx={xw + dir * 40 * q} cy={FAR_Y - 10} rx={40 + 60 * q} ry={14 + 10 * q} fill="#c9d0d9" opacity={0.18 * (1 - q)} filter="url(#c3-w-b6)" />);
  };
  spray(262, 12, TAXI.stopX - 312 * TAXI_S, -1, "a"); // braking: forward-left from the front wheel
  spray(310, 13, TAXI.stopX - 82 * TAXI_S, 1, "l");   // leaving: a rooster tail behind the rear wheel
  return <g>{out}</g>;
};

/** the slip splash in the puddle by the rear bumper (197-211) */
const SlipSplash: React.FC<{ t: number }> = ({ t }) => {
  const a = t - 197;
  if (a < 0 || a > 14) return null;
  const x = PUDDLES[0].x, y = PUDDLES[0].y, q = a / 14;
  return (
    <g>
      {[0, 1].map((k) => <ellipse key={k} cx={x} cy={y} rx={20 + (70 + k * 40) * q} ry={(20 + (70 + k * 40) * q) * 0.14} fill="none" stroke="#cfd6df" strokeWidth={2} opacity={0.5 * (1 - q)} />)}
      {Array.from({ length: 16 }, (_, i) => {
        const dir = i % 2 ? 1 : -1, sp = 3 + hash(i * 4.4) * 6, up = 5 + hash(i * 2.9) * 7;
        const px = x + dir * sp * a, py = y - up * a + 0.75 * a * a;
        return py < y + 2 ? <circle key={i} cx={px} cy={py} r={2 + hash(i) * 2} fill="#dde3ea" opacity={0.7 * (1 - q)} /> : null;
      })}
    </g>
  );
};

/** behind the figures: sky, facade + the 4 window interiors (rooms, props, light on/off), street lamp, wet road, the car (hood, headlights), the taxi */
export const WorldBack: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <Sky t={t} />
    <Facade t={t} />
    {WINDOWS.map((_, i) => <Room key={i} t={t} i={i} />)}
    <Road t={t} />
    <Lamp />
    <LampCone />
    <Taxi t={t} />
    <TaxiSpray t={t} />
    <Beam t={t} />
    <DeadCar t={t} />
    <Sparks t={t} />
    <SlipSplash t={t} />
  </g>
);

// ---------------------------------------------------------------- front: window frames + glass, rain, splashes
const WindowFrames: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {WINDOWS.map((W0, i) => {
      const x0 = W0.cx - W0.w / 2, y0 = W0.top, w = W0.w, h = W0.sill - W0.top, L = winLight(t, W0.id), ty = y0 + h * 0.15;
      return (
        <g key={i}>
          <rect x={x0} y={y0} width={w} height={h} fill="url(#c3-w-sheen)" />
          {/* rain on the glass: drops lit from behind + a few trickles */}
          {Array.from({ length: 14 }, (_, k) => {
            const per = 60 + hash(k * 9.1 + i) * 80, tt = t + hash(k * 3.3 + i * 7) * per, ph = (tt % per) / per, cyc = Math.floor(tt / per);
            const dx = x0 + 8 + hash(k * 5.7 + i * 3 + cyc) * (w - 16);
            const dy = y0 + 6 + (k < 4 ? ph * (h - 12) : hash(k * 2.1 + i + cyc) * (h - 12));
            return (
              <g key={k}>
                {k < 4 && <line x1={dx} y1={y0 + 6 + Math.max(0, ph - 0.25) * (h - 12)} x2={dx} y2={dy} stroke="#fff" strokeWidth={1.2} opacity={0.12 + 0.1 * L} />}
                <circle cx={dx} cy={dy} r={1.6 + hash(k * 1.3) * 1.6} fill="#fff" opacity={0.18 + 0.3 * L} />
              </g>
            );
          })}
          <rect x={x0 - 9} y={y0 - 9} width={w + 18} height={9} fill="#2a2c31" />
          <rect x={x0 - 9} y={y0} width={9} height={h} fill="#232529" />
          <rect x={x0 + w} y={y0} width={9} height={h} fill="#26282c" />
          <rect x={x0} y={ty} width={w} height={6} fill="#26282c" />
          <rect x={x0} y={ty + 6} width={w} height={1.5} fill="#fff" opacity={0.08 + 0.12 * L} />
          <rect x={x0} y={y0} width={w} height={h} fill="none" stroke="#000" strokeWidth={1.5} opacity={0.6} />
          <rect x={x0 - 18} y={W0.sill} width={w + 36} height={10} fill="#34363b" />
          <rect x={x0 - 18} y={W0.sill} width={w + 36} height={2} fill="#fff" opacity={0.12 + 0.2 * L} />
          <rect x={x0 - 18} y={W0.sill + 10} width={w + 36} height={6} fill="#000" opacity={0.5} />
        </g>
      );
    })}
  </g>
);

const RAIN_LAYERS = [
  { n: 150, l0: 26, l1: 44, sw: 1.3, op: 0.12, s0: 52, s1: 66 },
  { n: 85, l0: 48, l1: 78, sw: 2, op: 0.18, s0: 74, s1: 92 },
  { n: 16, l0: 120, l1: 170, sw: 3.4, op: 0.2, s0: 115, s1: 135 },
];
const SLANT = 0.2; // the wind blows the rain down-left
const RX0 = -250, RW = 1650, RY0 = -150, RH = 2400;
const Rain: React.FC<{ t: number }> = ({ t }) => {
  const out: React.ReactNode[] = [];
  RAIN_LAYERS.forEach((Ly, li) => {
    for (let i = 0; i < Ly.n; i++) {
      const s = i * 7.13 + li * 1000, sp = lerp(Ly.s0, Ly.s1, hash(s * 1.3)), L = lerp(Ly.l0, Ly.l1, hash(s * 2.7));
      const y = RY0 + ((hash(s * 5.1) * RH + t * sp) % RH);
      const x = RX0 + ((((hash(s * 1.7) * RW - (y - RY0) * SLANT) % RW) + RW) % RW);
      out.push(<line key={`${li}_${i}`} x1={x + SLANT * L} y1={y - L} x2={x} y2={y} stroke="#dfe5ee" strokeWidth={Ly.sw} opacity={Ly.op * (0.6 + 0.4 * hash(s * 9.9))} />);
    }
  });
  return <g strokeLinecap="round">{out}</g>;
};
/** rain lit inside a light: the lamp cone (pale) and the headlight beam (pale flicker / GOLD from 406) */
const LitRain: React.FC<{ t: number }> = ({ t }) => {
  const out: React.ReactNode[] = [];
  const H = 1580 - LAMP.hy;
  for (let i = 0; i < 70; i++) {
    const sp = 60 + hash(i * 3.7) * 30, L = 30 + hash(i * 2.2) * 34, raw = hash(i * 5.3) * H + t * sp;
    const y = LAMP.hy + 10 + (raw % H), k = (y - LAMP.hy) / H;
    const xl = lerp(LAMP.hx - 22, LAMP.hx - 280, k), xr = lerp(LAMP.hx + 26, LAMP.hx + 270, k), x = lerp(xl, xr, hash(i * 1.9 + Math.floor(raw / H) * 0.37));
    out.push(<line key={`c${i}`} x1={x + SLANT * L} y1={y - L} x2={x} y2={y} stroke={PALE} strokeWidth={1.8} opacity={(0.38 - 0.22 * k) * (0.6 + 0.4 * hash(i))} />);
  }
  const h = headI(t);
  if (h > 0.02) {
    const hx = HEAD.x + carDx(t), hy = HEAD.y, col = t < 200 ? PALE : GOLD;
    for (let i = 0; i < 60; i++) {
      const sp = 60 + hash(i * 8.7) * 30, L = 26 + hash(i * 4.2) * 30;
      const dx = 30 + hash(i * 6.1) * 560, k = dx / 600;
      const top = hy - 10 - 110 * k, bot = hy + 8 + (FLOOR_Y + 70 - hy - 8) * k, HH = bot - top + 60;
      const y = top - 30 + ((hash(i * 2.9) * HH + t * sp) % HH);
      out.push(<line key={`b${i}`} x1={hx + dx + SLANT * L} y1={y - L} x2={hx + dx} y2={y} stroke={col} strokeWidth={2} opacity={clamp(h) * (0.55 - 0.4 * k) * (0.5 + 0.5 * hash(i * 3.3))} />);
    }
  }
  return <g strokeLinecap="round">{out}</g>;
};
/** crowns on the road, ripples on puddles, drops bouncing off the car roof / hood and the taxi roof */
const Splashes: React.FC<{ t: number }> = ({ t }) => {
  const out: React.ReactNode[] = [];
  const crown = (key: string, x: number, y: number, ph: number, s: number, op: number) => {
    const q = ph / 4, rr = (4 + 10 * q) * s;
    out.push(
      <g key={key} opacity={(1 - q) * op} stroke="#e3e9f1" strokeWidth={1.6} fill="none" strokeLinecap="round">
        <path d={`M${f1(x - rr)} ${f1(y - 1)} l${f1((-3 - 4 * q) * s)} ${f1((-5 - 7 * q) * s)} M${f1(x + rr)} ${f1(y - 1)} l${f1((3 + 4 * q) * s)} ${f1((-5 - 7 * q) * s)} M${f1(x)} ${f1(y - 2)} l0 ${f1((-6 - 8 * q) * s)}`} />
        <ellipse cx={x} cy={y} rx={rr} ry={rr * 0.22} />
      </g>,
    );
  };
  const tr = taxiRear(t), dx = carDx(t);
  for (let i = 0; i < 56; i++) {
    const per = 6 + Math.floor(hash(i * 31) * 6), tt = t + hash(i * 17) * per, ph = tt % per, cyc = Math.floor(tt / per);
    if (ph > 4) continue;
    const r1 = hash(i * 13 + cyc * 3.1), r2 = hash(i * 7.7 + cyc * 1.37);
    if (i % 7 === 0) { // the car roof / rear deck
      const x = CAR.x0 + dx + (r1 < 0.75 ? lerp(66, 214, r1 / 0.75) : lerp(10, 40, (r1 - 0.75) / 0.25)), y = FLOOR_Y + carDy(t) - (r1 < 0.75 ? 175 : 106);
      crown(`r${i}`, x, y, ph, 0.8, 0.8);
      continue;
    }
    if (i % 11 === 0 && tr !== null) { crown(`t${i}`, tr - (110 + r1 * 130) * TAXI_S, FAR_Y - 172 * TAXI_S, ph, 0.7, 0.7); continue; }
    // road: the near half (in front of everyone's feet) + the far strip behind the car lane
    let x = RX0 + 100 + r1 * 1500, y: number;
    if (r2 < 0.75) y = FLOOR_Y + 8 + (r2 / 0.75) * (NEAR_CURB - FLOOR_Y - 10);
    else {
      y = ROAD_Y + 6 + ((r2 - 0.75) / 0.25) * 110;
      if (x > CAR.x0 - 20 && x < CAR.x1 + 120) x -= 700;
    }
    const s = 0.55 + (0.7 * (y - ROAD_Y)) / (NEAR_CURB - ROAD_Y);
    const inP = PUDDLES.find((p) => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < 1);
    if (inP) {
      const q = ph / 4;
      out.push(<ellipse key={`p${i}`} cx={x} cy={y} rx={(3 + 16 * q) * s} ry={(3 + 16 * q) * s * 0.22} fill="none" stroke="#e3e9f1" strokeWidth={1.4} opacity={0.6 * (1 - q)} />);
    } else crown(`g${i}`, x, y, ph, s, 0.55);
  }
  return <g>{out}</g>;
};

/** the gold headlight light spilling back over the car front and whoever stands there (screen-blended) */
const GoldSpill: React.FC<{ t: number }> = ({ t }) => {
  const h = t >= 406 ? clamp(headI(t)) : 0;
  if (h < 0.01) return null;
  return <ellipse cx={HEAD.x + carDx(t) + 40} cy={HEAD.y + 10} rx={300} ry={170} fill="url(#c3-w-gold)" opacity={0.6 * h} />;
};

/** in front of the figures: rain streaks, splashes, foreground puddle reflections */
export const WorldFront: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <WindowFrames t={t} />
    <LampCone op={0.25} />
    <g style={{ mixBlendMode: "screen" }}><Beam t={t} op={0.5} /><GoldSpill t={t} /></g>
    <Rain t={t} />
    <LitRain t={t} />
    <Splashes t={t} />
  </g>
);

// ---------------------------------------------------------------- screen space
/** screen space: the white headlight flare 496-510 + frame-0 flicker continuity, vignette, grain */
export const ScreenFX: React.FC<{ t: number }> = ({ t }) => {
  const seed = ((Math.round(t) % 12) + 12) % 12;
  const [hx, hy] = w2s(t, HEAD.x + carDx(t), HEAD.y);
  const fk = t >= T.FLARE[0] ? ease.in(u(t, T.FLARE[0], FILM - 1)) : 0;
  const head0 = t < 5 ? 0.45 * (1 - t / 5) * (0.6 + (0.4 * headlightsAt(t)) / 0.5) : 0; // the flare's tail at the loop start
  // rain on the lens: a few drops sliding slowly
  const drops = Array.from({ length: 8 }, (_, i) => {
    const per = 150 + hash(i * 3.1) * 120, tt = t + hash(i * 5.7) * per, ph = (tt % per) / per, cyc = Math.floor(tt / per);
    const x = 60 + hash(i * 9.3 + cyc) * 960, y = 120 + hash(i * 4.1 + cyc) * 1500 + ph * 160, r = 9 + hash(i * 2.7) * 14;
    return (
      <g key={i} opacity={Math.sin(ph * Math.PI) * 0.8}>
        <circle cx={x} cy={y} r={r} fill="#fff" opacity={0.035} />
        <circle cx={x} cy={y} r={r} fill="none" stroke="#fff" strokeWidth={1.2} opacity={0.12} />
        <path d={`M${f1(x - r * 0.55)} ${f1(y - r * 0.2)} q${f1(r * 0.2)} ${f1(-r * 0.5)} ${f1(r * 0.7)} ${f1(-r * 0.55)}`} stroke="#fff" strokeWidth={1.6} fill="none" opacity={0.3} />
      </g>
    );
  });
  return (
    <g pointerEvents="none">
      <defs>
        <filter id={`c3-w-grain-${seed}`} x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={seed + 1} result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 2.2 -1.05" />
        </filter>
      </defs>
      {drops}
      <rect width={1080} height={1920} fill="url(#c3-w-vig)" opacity={1 - fk} />
      <rect width={1080} height={1920} filter={`url(#c3-w-grain-${seed})`} opacity={0.05} />
      {fk > 0 && (
        <g>
          <circle cx={hx} cy={hy} r={160 + 1900 * fk} fill="url(#c3-w-flare)" opacity={clamp(fk * 2.2)} />
          <rect width={1080} height={1920} fill="#fffdf6" opacity={0.95 * Math.pow(fk, 1.6)} />
        </g>
      )}
      {head0 > 0 && <circle cx={hx} cy={hy} r={420} fill="url(#c3-w-flare)" opacity={head0} />}
    </g>
  );
};
