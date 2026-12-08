// THEY TURNED OFF THE LIGHTS. WORLD agent. A big dark workshop hall in 2.5D (2.5D style copied from skip/world.tsx: objects
// authored in FIGURE-PLANE coords and scaled about a vanishing point under the camera centre; the back wall at depth QW).
// LIGHT MODEL: the whole hall is first drawn "fully lit", then a near-black overlay covers it through a MASK with soft holes:
// one hole per lit lamp (follows lampK, so the hall drains lamp by lamp = darknessAt), one for the candle, and one gold hole
// centred on HIM that grows with glowAt (his light reveals the world). Inside his hole a gold multiply tint + gold air.
// Lamp cones / pools / bulbs / floor reflections are drawn on top (additive look). Colour = meaning: lamps neutral warm-white;
// GOLD = his glow only. Pure function of t.
import React from "react";
import { clamp, ease, hash, lerp, noise1 } from "../../kit/core";
import {
  BENCH, BG, CANDLE, CEIL_Y, CHAIN_Y, FILM, FLOOR_Y, GOLD, HERO, LAMPS_X, OFFS, ON_AGAIN, SHADE_Y, cam, darknessAt, glowAt, u, w2s,
} from "./tl";

const TAU = Math.PI * 2;
const f1 = (n: number) => n.toFixed(1);
type Pt = [number, number];
const pts = (p: Pt[]) => p.map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ");

// ---------------------------------------------------------------- perspective (as skip/world.tsx)
type VP = { x: number; y: number };
const vpAt = (t: number): VP => { const c = cam(t); return { x: c.cx, y: c.cy - 175 }; };
const QW = 0.74;
const prj = (vp: VP, x: number, y: number, q: number): Pt => [vp.x + (x - vp.x) * q, vp.y + (y - vp.y) * q];
const depthT = (vp: VP, q: number) => `translate(${f1(vp.x)} ${f1(vp.y)}) scale(${q.toFixed(4)}) translate(${f1(-vp.x)} ${f1(-vp.y)})`;
const Dg: React.FC<{ vp: VP; q: number; op?: number; children: React.ReactNode }> = ({ vp, q, op, children }) => (
  <g transform={depthT(vp, q)} opacity={op}>{children}</g>
);
type BoxC = { front: string; top: string; side: string; edge?: string };
const Box: React.FC<{ vp: VP; x0: number; x1: number; y0: number; y1: number; qN: number; qF: number; c: BoxC }> = ({ vp, x0, x1, y0, y1, qN, qF, c }) => {
  const a = prj(vp, x0, y0, qN), b = prj(vp, x1, y0, qN), bf = prj(vp, x1, y0, qF), af = prj(vp, x0, y0, qF);
  const a2 = prj(vp, x0, y1, qN), b2 = prj(vp, x1, y1, qN), bf2 = prj(vp, x1, y1, qF), af2 = prj(vp, x0, y1, qF);
  return (
    <g>
      {vp.x > x1 && <polygon points={pts([b, bf, bf2, b2])} fill={c.side} />}
      {vp.x < x0 && <polygon points={pts([a, af, af2, a2])} fill={c.side} />}
      {y0 > vp.y && <polygon points={pts([a, b, bf, af])} fill={c.top} />}
      <rect x={a[0]} y={a[1]} width={b[0] - a[0]} height={a2[1] - a[1]} fill={c.front} />
      {c.edge && <rect x={a[0]} y={a[1] - 0.8} width={b[0] - a[0]} height={2} fill={c.edge} opacity={0.8} />}
    </g>
  );
};

// ---------------------------------------------------------------- light timing
const offFrame = (i: number) => OFFS.find((o) => o[1] === i)![0];
/** lamp brightness 0..1: on, a 2-frame flicker at its OFFS frame, then dark; lamp 4 flickers back ON at ON_AGAIN */
export const lampK = (i: number, t: number) => {
  if (t >= ON_AGAIN) {
    // integrator: lamp 4 flickers on first; the other nine come back under the white flash (587-590) so frame 599 = frame 0 (all on)
    const d = t - ON_AGAIN;
    if (i !== 4) return d < 3 ? 0 : d < 5 ? 0.6 : 1;
    return d < 1 ? 0.55 : d < 2 ? 0.12 : d < 3 ? 0.8 : 1;
  }
  const o = offFrame(i);
  if (t < o) return 1;
  const d = t - o;
  return d < 1 ? 0.25 : d < 2 ? 0.7 : 0;
};
/** the dying filament: dim orange for a few frames after the lamp goes dark */
const emberK = (i: number, t: number) => {
  if (t >= ON_AGAIN) return 0;
  const d = t - offFrame(i) - 2;
  return d < 0 || d > 22 ? 0 : Math.exp(-d / 6);
};
/** his glow as world light 0..1 */
const goldS = (t: number) => clamp((glowAt(t) - 0.08) / 0.92);
const GC: Pt = [HERO.x, FLOOR_Y - 150];
const goldR = (t: number) => 160 + 1300 * Math.pow(goldS(t), 1.5);
const goldH = (t: number) => 0.9 * Math.pow(goldS(t), 1.45);
/** candle flame 0..1 (leans + shrinks as he blows, out at CANDLE.out) */
const flameK = (t: number) => (t >= CANDLE.out || t >= ON_AGAIN ? 0 : 1 - 0.7 * ease.in(u(t, CANDLE.out - 8, CANDLE.out)));
const flameLean = (t: number) => -10 * ease.in(u(t, CANDLE.out - 8, CANDLE.out));
/** how much the cast is darkened (WorldFront overlay over the figures; 0 = off). The hero always keeps a clear hole. */
const FRONT_DARK = 0.55;
const OVER = 0.965;

// ---------------------------------------------------------------- boat progress
const planksAt = (t: number) => (t >= 360 ? 6 : clamp(1 + Math.floor(t / 60), 1, 6));
const plankPop = (t: number, j: number) => (j === 0 ? 1 : t >= 360 ? 1 : ease.out(u(t, j * 60, j * 60 + 5)));
const finishPop = (t: number) => ease.back(u(t, 352, 362));

// ---------------------------------------------------------------- defs
export const WorldDefs: React.FC = () => (
  <defs>
    <radialGradient id="lt-w-hole"><stop offset="0" stopColor="#000" stopOpacity="1" /><stop offset="0.45" stopColor="#000" stopOpacity="0.8" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
    <radialGradient id="lt-w-hole-hard"><stop offset="0" stopColor="#000" stopOpacity="1" /><stop offset="0.6" stopColor="#000" stopOpacity="1" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
    <radialGradient id="lt-w-bulb"><stop offset="0" stopColor="#fffaf0" stopOpacity="1" /><stop offset="0.3" stopColor="#fff1d6" stopOpacity="0.5" /><stop offset="1" stopColor="#fff1d6" stopOpacity="0" /></radialGradient>
    <radialGradient id="lt-w-pool"><stop offset="0" stopColor="#fff4dc" stopOpacity="0.4" /><stop offset="0.5" stopColor="#fff4dc" stopOpacity="0.13" /><stop offset="1" stopColor="#fff4dc" stopOpacity="0" /></radialGradient>
    <radialGradient id="lt-w-wash"><stop offset="0" stopColor="#fff1d6" stopOpacity="0.12" /><stop offset="1" stopColor="#fff1d6" stopOpacity="0" /></radialGradient>
    <radialGradient id="lt-w-ember"><stop offset="0" stopColor="#ff9a4a" stopOpacity="0.9" /><stop offset="1" stopColor="#ff6a2a" stopOpacity="0" /></radialGradient>
    <radialGradient id="lt-w-candle"><stop offset="0" stopColor="#fff3dc" stopOpacity="0.45" /><stop offset="0.4" stopColor="#fff3dc" stopOpacity="0.12" /><stop offset="1" stopColor="#fff3dc" stopOpacity="0" /></radialGradient>
    <radialGradient id="lt-w-goldtint"><stop offset="0" stopColor={GOLD} stopOpacity="1" /><stop offset="0.55" stopColor={GOLD} stopOpacity="0.75" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></radialGradient>
    <radialGradient id="lt-w-goldair"><stop offset="0" stopColor={GOLD} stopOpacity="0.5" /><stop offset="0.35" stopColor={GOLD} stopOpacity="0.18" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></radialGradient>
    <radialGradient id="lt-w-goldpool"><stop offset="0" stopColor="#ffe1a0" stopOpacity="0.55" /><stop offset="0.5" stopColor={GOLD} stopOpacity="0.18" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></radialGradient>
    <radialGradient id="lt-w-shadow"><stop offset="0" stopColor="#000" stopOpacity="0.7" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
    <linearGradient id="lt-w-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1d6" stopOpacity="0.32" /><stop offset="1" stopColor="#fff1d6" stopOpacity="0.03" /></linearGradient>
    <linearGradient id="lt-w-refl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff4dc" stopOpacity="0.22" /><stop offset="1" stopColor="#fff4dc" stopOpacity="0" /></linearGradient>
    <linearGradient id="lt-w-goldrefl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={GOLD} stopOpacity="0.45" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></linearGradient>
    <linearGradient id="lt-w-ao" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0.55" /><stop offset="1" stopColor="#000" stopOpacity="0" /></linearGradient>
    <linearGradient id="lt-w-pilaster" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#141518" /><stop offset="0.3" stopColor="#36383d" /><stop offset="0.7" stopColor="#2a2c30" /><stop offset="1" stopColor="#121316" /></linearGradient>
    <linearGradient id="lt-w-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1c1d20" /><stop offset="1" stopColor="#2e2f33" /></linearGradient>
    <linearGradient id="lt-w-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#262a31" /><stop offset="1" stopColor="#101216" /></linearGradient>
    <linearGradient id="lt-w-shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7a7c82" /><stop offset="0.35" stopColor="#4a4c51" /><stop offset="1" stopColor="#2a2b2e" /></linearGradient>
    <pattern id="lt-w-peg" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#36373c" /><circle cx="7" cy="7" r="1.6" fill="#1b1c1f" /></pattern>
    <filter id="lt-w-soft" x="-0.5" y="-0.5" width="2" height="2"><feGaussianBlur stdDeviation="5" /></filter>
    <filter id="lt-w-soft2" x="-0.5" y="-0.5" width="2" height="2"><feGaussianBlur stdDeviation="2" /></filter>
  </defs>
);

// ---------------------------------------------------------------- the darkness mask
const MaskBody: React.FC<{ t: number; hero: boolean }> = ({ t, hero }) => {
  const s = goldS(t), R = goldR(t), H = goldH(t), fk = flameK(t);
  return (
    <>
      <rect x={-3000} y={-3000} width={8000} height={8000} fill="#fff" />
      {LAMPS_X.map((x, i) => {
        const k = lampK(i, t);
        if (k <= 0.001) return null;
        const flood = i === 4 && t >= ON_AGAIN;
        return <ellipse key={i} cx={x} cy={flood ? 1250 : 1230} rx={flood ? 760 : 180} ry={flood ? 1100 : 580} fill="url(#lt-w-hole)" opacity={(flood ? 0.95 : 0.82) * k} />;
      })}
      {fk > 0 && <ellipse cx={CANDLE.x} cy={CANDLE.y - 30} rx={170} ry={150} fill="url(#lt-w-hole)" opacity={0.5 * fk} />}
      {H > 0.001 && <ellipse cx={GC[0]} cy={GC[1]} rx={R} ry={R * 1.05} fill="url(#lt-w-hole)" opacity={clamp(H)} />}
      {hero && <ellipse cx={HERO.x} cy={FLOOR_Y - 140} rx={200 + 0.3 * R * s} ry={260 + 0.3 * R * s} fill="url(#lt-w-hole-hard)" />}
    </>
  );
};

// ---------------------------------------------------------------- ceiling + back wall + floor
const Ceiling: React.FC<{ vp: VP }> = ({ vp }) => {
  const yW = prj(vp, 0, CEIL_Y, QW)[1];
  const qs = [QW, 0.86, 1.0, 1.18, 1.42, 1.75];
  return (
    <g>
      <rect x={-3000} y={-3000} width={8000} height={3000 + yW} fill="#0f1012" />
      {Array.from({ length: 12 }, (_, k) => {
        const X = -720 + k * 240, a = prj(vp, X, CEIL_Y, QW), b = prj(vp, X, CEIL_Y, 2.4);
        return <line key={k} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#18191c" strokeWidth={7} />;
      })}
      {qs.map((q, k) => {
        const y = prj(vp, 0, CEIL_Y, q)[1], h = 8 + 10 * q;
        return (
          <g key={k}>
            <rect x={-3000} y={y - h} width={8000} height={h} fill="#1f2023" />
            <rect x={-3000} y={y - 1.5} width={8000} height={1.5} fill="#45464c" opacity={0.7} />
          </g>
        );
      })}
    </g>
  );
};

const PIL = [-260, 120, 500, 880, 1260];
const Saw: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    <path d={`M${x} ${y} L${x + 18} ${y} L${x + 14} ${y + 110} L${x + 2} ${y + 120} Z`} fill="#6c6f75" />
    <path d={`M${x - 4} ${y - 26} h26 v28 h-26 Z M${x + 3} ${y - 19} h12 v12 h-12 Z`} fill="#4b4d52" fillRule="evenodd" />
  </g>
);
const Hammer: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g><rect x={x - 3} y={y} width={6} height={70} rx={2} fill="#55575c" /><rect x={x - 16} y={y - 4} width={32} height={12} rx={2} fill="#6c6f75" /></g>
);
const Wrench: React.FC<{ x: number; y: number; l: number }> = ({ x, y, l }) => (
  <g><rect x={x - 3} y={y + 8} width={6} height={l} rx={3} fill="#5f6268" /><path d={`M${x - 9} ${y} a9 9 0 1 0 18 0 l-5 0 l0 6 l-8 0 l0 -6 Z`} fill="#5f6268" /></g>
);
const Square: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <path d={`M${x} ${y} h10 v80 h50 v10 h-60 Z`} fill="#6c6f75" />
);
const Clamp: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g fill="none" stroke="#5f6268" strokeWidth={6}><path d={`M${x + 30} ${y} h-30 v60 h30`} /><line x1={x + 22} y1={y + 6} x2={x + 22} y2={y + 54} strokeWidth={3} /></g>
);
const Rope: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g fill="none" stroke="#5a5c61" strokeWidth={4}><ellipse cx={x} cy={y + 30} rx={24} ry={30} /><ellipse cx={x} cy={y + 30} rx={18} ry={25} /><ellipse cx={x} cy={y + 30} rx={12} ry={20} /></g>
);
const Pegboard: React.FC<{ x0: number; x1: number; alt: boolean }> = ({ x0, x1, alt }) => {
  const y0 = 930, y1 = 1170;
  return (
    <g>
      <rect x={x0 + 6} y={y0 + 8} width={x1 - x0} height={y1 - y0} fill="#000" opacity={0.45} />
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="url(#lt-w-peg)" />
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="none" stroke="#45474c" strokeWidth={4} />
      {alt ? (
        <g><Saw x={x0 + 30} y={y0 + 34} /><Hammer x={x0 + 100} y={y0 + 30} /><Hammer x={x0 + 140} y={y0 + 40} /><Wrench x={x0 + 185} y={y0 + 28} l={70} /><Wrench x={x0 + 210} y={y0 + 28} l={58} /><Wrench x={x0 + 233} y={y0 + 28} l={46} /><Rope x={x0 + 285} y={y0 + 30} /><Square x={x0 + 90} y={y0 + 120} /><Clamp x={x0 + 190} y={y0 + 140} /><Clamp x={x0 + 250} y={y0 + 140} /></g>
      ) : (
        <g><Clamp x={x0 + 24} y={y0 + 28} /><Clamp x={x0 + 70} y={y0 + 28} /><Square x={x0 + 130} y={y0 + 24} /><Saw x={x0 + 230} y={y0 + 40} /><Hammer x={x0 + 290} y={y0 + 34} />{[0, 1, 2, 3, 4].map((k) => <rect key={k} x={x0 + 30 + k * 16} y={y0 + 130} width={6} height={60 - k * 6} rx={2} fill="#5f6268" />)}<Rope x={x0 + 170} y={y0 + 128} /></g>
      )}
    </g>
  );
};
const Shelf: React.FC<{ x0: number; x1: number; y: number; seed: number }> = ({ x0, x1, y, seed }) => (
  <g>
    <rect x={x0} y={y} width={x1 - x0} height={9} fill="#3d3e43" />
    <rect x={x0} y={y + 9} width={x1 - x0} height={6} fill="#000" opacity={0.4} />
    {Array.from({ length: 7 }, (_, k) => {
      const w = 24 + hash(seed + k * 3.1) * 30, h = 26 + hash(seed + k * 5.7) * 44, x = x0 + 12 + k * ((x1 - x0 - 24) / 7);
      const round = hash(seed + k) > 0.6;
      return round
        ? <g key={k}><rect x={x} y={y - h} width={w * 0.7} height={h} rx={5} fill="#4a4c51" /><rect x={x} y={y - h} width={w * 0.7} height={6} fill="#5d6065" /></g>
        : <g key={k}><rect x={x} y={y - h} width={w} height={h} fill="#3f4146" /><rect x={x} y={y - h} width={w} height={3} fill="#55575c" /></g>;
    })}
  </g>
);
const Wall: React.FC = () => (
  <g>
    <rect x={-3000} y={CEIL_Y} width={8000} height={FLOOR_Y - CEIL_Y} fill="url(#lt-w-wall)" />
    {/* high windows (night) */}
    {PIL.slice(0, -1).map((p, k) => {
      const x0 = p + 23 + 46, x1 = PIL[k + 1] - 23 - 46, y0 = 690, y1 = 850;
      return (
        <g key={k}>
          <rect x={x0 - 10} y={y0 - 10} width={x1 - x0 + 20} height={y1 - y0 + 20} fill="#2a2b2f" />
          <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="url(#lt-w-glass)" />
          {[1, 2, 3].map((m) => <rect key={m} x={x0 + ((x1 - x0) * m) / 4 - 3} y={y0} width={6} height={y1 - y0} fill="#2a2b2f" />)}
          <rect x={x0} y={(y0 + y1) / 2 - 3} width={x1 - x0} height={6} fill="#2a2b2f" />
          <rect x={x0 - 14} y={y1 + 10} width={x1 - x0 + 28} height={8} fill="#38393e" />
        </g>
      );
    })}
    <rect x={-3000} y={882} width={8000} height={20} fill="#2c2d31" />
    <rect x={-3000} y={902} width={8000} height={5} fill="#000" opacity={0.4} />
    {/* bay 0: shelves + cabinet */}
    <Shelf x0={-220} x1={80} y={1010} seed={1} />
    {/* bay 1: pegboard */}
    <Pegboard x0={160} x1={460} alt />
    {/* bay 2 (behind the boat): one jars shelf only, kept clean; timber planks lean in bay 0 */}
    <Shelf x0={540} x1={840} y={1000} seed={17} />
    {[0, 1, 2, 3, 4].map((k) => (
      <g key={k} transform={`rotate(${(-6 + k * 1.2).toFixed(1)} ${-190 + k * 30} ${FLOOR_Y})`}>
        <rect x={-190 + k * 30} y={FLOOR_Y - 430 + k * 12} width={22} height={430 - k * 12} fill={k % 2 ? "#47443e" : "#3e3b36"} />
        <rect x={-190 + k * 30} y={FLOOR_Y - 430 + k * 12} width={4} height={430 - k * 12} fill="#5c5850" />
      </g>
    ))}
    {/* bay 3: pegboard + cabinet */}
    <Pegboard x0={920} x1={1220} alt={false} />
    {[[920, 1220]].map(([x0, x1], k) => (
      <g key={k}>
        <rect x={x0} y={1260} width={x1 - x0} height={FLOOR_Y - 1260} fill="#2b2c30" />
        <rect x={x0} y={1260} width={x1 - x0} height={6} fill="#4a4b50" />
        {[0, 1, 2].map((d) => <g key={d}><rect x={x0 + 10} y={1278 + d * 72} width={x1 - x0 - 20} height={62} fill="#323338" /><rect x={(x0 + x1) / 2 - 18} y={1304 + d * 72} width={36} height={6} rx={3} fill="#5a5c61" /></g>)}
      </g>
    ))}
    {PIL.map((p) => <rect key={p} x={p - 23} y={CEIL_Y} width={46} height={FLOOR_Y - CEIL_Y} fill="url(#lt-w-pilaster)" />)}
    <rect x={-3000} y={FLOOR_Y - 24} width={8000} height={24} fill="#000" opacity={0.35} />
  </g>
);
const Floor: React.FC<{ vp: VP }> = ({ vp }) => {
  const yb = prj(vp, 0, FLOOR_Y, QW)[1], Y2 = 2800, qB = (Y2 - vp.y) / (FLOOR_Y - vp.y);
  const lines: React.ReactNode[] = [];
  for (let X = -1440, k = 0; X <= 2600; X += 160, k++) {
    const a = prj(vp, X, FLOOR_Y, QW), b = prj(vp, X, FLOOR_Y, qB);
    lines.push(<line key={`v${k}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#0d0d0f" strokeWidth={1.6} opacity={0.8} />);
  }
  [0.8, 0.88, 0.98, 1.1, 1.26, 1.48, 1.8].forEach((q, r) => { const y = prj(vp, 0, FLOOR_Y, q)[1]; lines.push(<line key={`h${r}`} x1={-3000} y1={y} x2={5000} y2={y} stroke="#0d0d0f" strokeWidth={1.4} opacity={0.7} />); });
  for (let i = 0; i < 10; i++) {
    const p = prj(vp, -200 + hash(i * 3.3) * 1500, FLOOR_Y, QW + 0.05 + hash(i * 7.1) * 0.6);
    lines.push(<ellipse key={`s${i}`} cx={p[0]} cy={p[1]} rx={30 + 60 * hash(i)} ry={5 + 8 * hash(i * 2)} fill="#000" opacity={0.18} />);
  }
  return (
    <g>
      <defs>
        <linearGradient id="lt-w-floor" gradientUnits="userSpaceOnUse" x1="0" y1={yb} x2="0" y2={yb + 760}>
          <stop offset="0" stopColor="#2a2b2e" /><stop offset="0.3" stopColor="#36373b" /><stop offset="0.7" stopColor="#1a1b1d" /><stop offset="1" stopColor={BG} />
        </linearGradient>
      </defs>
      <rect x={-3000} y={yb} width={8000} height={Y2 - yb} fill="url(#lt-w-floor)" />
      {lines}
      <rect x={-3000} y={yb} width={8000} height={18} fill="url(#lt-w-ao)" />
    </g>
  );
};

// ---------------------------------------------------------------- lamps (hardware) + chains + tags
const chainAngle = (i: number, t: number) => {
  const d = t - offFrame(i);
  if (t >= ON_AGAIN && i === 4) { const e = t - ON_AGAIN; return e < 0 ? 0 : 0.1 * Math.exp(-e / 20) * Math.sin(e * 0.4); }
  if (d < 0 || t >= ON_AGAIN) return 0;
  return 0.13 * Math.exp(-d / 26) * Math.sin(d * 0.36 + 0.4);
};
/** the chain stretches down as a mocker yanks it */
const chainDip = (i: number, t: number) => {
  const pull = (f: number) => { const d = t - f; return d < -4 || d > 2 ? 0 : d <= 0 ? ease.out((d + 4) / 4) : 1 - d / 2; };
  return 18 * Math.max(pull(offFrame(i)), i === 4 ? pull(ON_AGAIN) : 0);
};
const tagX = (x: number) => clamp(x, 70, 1050);
const Lamp: React.FC<{ t: number; i: number }> = ({ t, i }) => {
  const x = LAMPS_X[i], k = lampK(i, t), e = emberK(i, t);
  const label = OFFS.find((o) => o[1] === i)![2];
  const sway = Math.sin(t / 37 + i * 1.3) * 0.6;
  const piv: Pt = [x + 5, SHADE_Y - 6], len = CHAIN_Y - piv[1] + chainDip(i, t), ang = chainAngle(i, t);
  const tw = label.length * 9.4 + 14, th = 22, tdrop = i % 2 ? 30 : 10, tx = tagX(x + 5) - (x + 5);
  return (
    <g>
      <rect x={x - 9} y={CEIL_Y - 4} width={18} height={8} rx={2} fill="#2c2d31" />
      <line x1={x} y1={CEIL_Y} x2={x + sway} y2={SHADE_Y - 38} stroke="#27282b" strokeWidth={3} />
      <g transform={`translate(${f1(sway)} 0)`}>
        <rect x={x - 6} y={SHADE_Y - 42} width={12} height={10} rx={2} fill="#3a3b3f" />
        <path d={`M${x - 15} ${SHADE_Y - 34} L${x + 15} ${SHADE_Y - 34} L${x + 40} ${SHADE_Y} L${x - 40} ${SHADE_Y} Z`} fill="url(#lt-w-shade)" />
        <path d={`M${x - 40} ${SHADE_Y} L${x + 40} ${SHADE_Y} L${x + 38} ${SHADE_Y + 4} L${x - 38} ${SHADE_Y + 4} Z`} fill="#8a8c92" />
        <circle cx={x} cy={SHADE_Y + 4} r={9} fill={k > 0.05 ? "#fffaf0" : "#3c3d41"} opacity={k > 0.05 ? 0.5 + 0.5 * k : 1} />
      </g>
      <g transform={`rotate(${(ang * 180 / Math.PI).toFixed(2)} ${piv[0]} ${piv[1]})`}>
        <line x1={piv[0]} y1={piv[1]} x2={piv[0]} y2={piv[1] + len} stroke="#9a9ca1" strokeWidth={2.6} strokeDasharray="2.2 2" strokeLinecap="round" />
        <rect x={piv[0] - 3.5} y={piv[1] + len - 2} width={7} height={13} rx={3} fill="#b8b5ae" />
        <line x1={piv[0]} y1={piv[1] + len + 11} x2={piv[0] + tx} y2={piv[1] + len + 11 + tdrop} stroke="#77787d" strokeWidth={1.2} />
        <g transform={`translate(${f1(piv[0] + tx)} ${f1(piv[1] + len + 11 + tdrop)})`}>
          <rect x={-tw / 2 + 2} y={2} width={tw} height={th} rx={3} fill="#000" opacity={0.45} />
          <rect x={-tw / 2} y={0} width={tw} height={th} rx={3} fill="#dcd8cf" stroke="#2a2a2c" strokeWidth={1} />
          <circle cx={0} cy={4} r={1.8} fill="#2a2a2c" />
          <text x={0} y={17} textAnchor="middle" fontFamily="'Arial Black', Arial, sans-serif" fontWeight={900} fontSize={13.5} fill="#141518" letterSpacing={0.3}>{label}</text>
        </g>
      </g>
      {e > 0 && <circle cx={x + sway} cy={SHADE_Y + 4} r={7} fill="#c8662a" opacity={0.8 * e} />}
    </g>
  );
};
/** the light a lamp throws (drawn above the darkness) */
const LampLight: React.FC<{ t: number; i: number; vp: VP }> = ({ t, i, vp }) => {
  const x = LAMPS_X[i], k = lampK(i, t), e = emberK(i, t);
  const flood = i === 4 && t >= ON_AGAIN;
  return (
    <g>
      {k > 0.001 && (
        <g opacity={k}>
          <Dg vp={vp} q={QW}><ellipse cx={vp.x + (x - vp.x) / QW} cy={1080} rx={flood ? 520 : 150} ry={flood ? 520 : 300} fill="url(#lt-w-wash)" /></Dg>
          <polygon points={pts([[x - 36, SHADE_Y + 2], [x + 36, SHADE_Y + 2], [x + (flood ? 240 : 128), FLOOR_Y + 12], [x - (flood ? 240 : 128), FLOOR_Y + 12]])} fill="url(#lt-w-cone)" filter="url(#lt-w-soft)" opacity={flood ? 1 : 0.85} />
          <ellipse cx={x} cy={FLOOR_Y + 22} rx={flood ? 420 : 160} ry={flood ? 80 : 34} fill="url(#lt-w-pool)" />
          <rect x={x - 12} y={FLOOR_Y + 6} width={24} height={430} fill="url(#lt-w-refl)" filter="url(#lt-w-soft2)" />
          <ellipse cx={x} cy={FLOOR_Y + 300} rx={12} ry={46} fill="#fff4dc" opacity={0.12} filter="url(#lt-w-soft)" />
          <circle cx={x} cy={SHADE_Y + 6} r={flood ? 110 : 64} fill="url(#lt-w-bulb)" />
          <ellipse cx={x} cy={SHADE_Y + 3} rx={36} ry={4} fill="#fff6e4" opacity={0.85} />
        </g>
      )}
      {e > 0 && <circle cx={x} cy={SHADE_Y + 4} r={26} fill="url(#lt-w-ember)" opacity={0.7 * e} />}
    </g>
  );
};

// ---------------------------------------------------------------- the workbench, the boat, the candle
const WOOD: BoxC = { front: "#2f2c27", top: "#57524a", side: "#1f1d1a", edge: "#7a7368" };
const LEG: BoxC = { front: "#2a2723", top: "#3a3631", side: "#1b1916", edge: "#4a453e" };
const Bench: React.FC<{ vp: VP }> = ({ vp }) => {
  const { x0, x1, top } = BENCH;
  return (
    <g>
      <ellipse cx={(x0 + x1) / 2} cy={FLOOR_Y + 6} rx={170} ry={16} fill="url(#lt-w-shadow)" />
      {[x0 + 10, x1 - 26].map((lx) => <Box key={`b${lx}`} vp={vp} x0={lx} x1={lx + 16} y0={top + 20} y1={FLOOR_Y} qN={0.88} qF={0.86} c={LEG} />)}
      <Box vp={vp} x0={x0 + 10} x1={x1 - 10} y0={1440} y1={1450} qN={0.99} qF={0.87} c={WOOD} />
      {/* toolbox + offcuts on the lower shelf */}
      <Dg vp={vp} q={0.93}>
        <rect x={520} y={1398} width={84} height={42} fill="#34363a" /><rect x={520} y={1398} width={84} height={6} fill="#4f5156" /><rect x={548} y={1388} width={28} height={10} rx={3} fill="none" stroke="#4f5156" strokeWidth={4} />
        {[0, 1, 2].map((k) => <rect key={k} x={620 + k * 4} y={1428 - k * 9} width={60} height={9} fill={k % 2 ? "#4a463f" : "#3e3a34"} />)}
      </Dg>
      {[x0 + 8, x1 - 24].map((lx) => <Box key={`f${lx}`} vp={vp} x0={lx} x1={lx + 16} y0={top + 20} y1={FLOOR_Y} qN={1.0} qF={0.98} c={LEG} />)}
      <Box vp={vp} x0={x0} x1={x1} y0={top} y1={top + 22} qN={1.0} qF={0.84} c={WOOD} />
      {/* bench top: a plane, chisels, shavings at the back */}
      <Dg vp={vp} q={0.87}>
        <path d={`M${x0 + 14} ${top} l6 -14 h40 l6 14 Z`} fill="#4b4d52" /><rect x={x0 + 30} y={top - 22} width={14} height={9} rx={3} fill="#3a3c40" />
        {[0, 1, 2].map((k) => <rect key={k} x={x1 - 70 + k * 14} y={top - 4} width={44} height={3} rx={1.5} fill="#6c6f75" transform={`rotate(-4 ${x1 - 70 + k * 14} ${top})`} />)}
      </Dg>
      <Dg vp={vp} q={0.98}>
        {[0, 1, 2, 3, 4].map((k) => { const sx = x0 + 40 + hash(k * 4.1) * 160; return <path key={k} d={`M${f1(sx)} ${top} q6 -9 12 0 q-3 -5 -6 -2`} stroke="#9a948a" strokeWidth={1.4} fill="none" opacity={0.7} />; })}
      </Dg>
    </g>
  );
};
/** the boat, side view, bow to the right; keel bottom at (BX, BY) */
const BX = 586, BY = 1352, BL = 150, BH = 44;
const sheerY = (xr: number) => BY - BH + 9 * xr * xr - (xr > 0 ? 7 * xr * xr : 0);
const keelY = (xr: number) => BY - (xr > 0 ? 42 * Math.pow(xr, 3) : 25 * Math.pow(-xr, 2.2));
const hullX = (xr: number) => BX + xr * BL / 2;
const strake = (a: number, b: number, n = 18): Pt[] => {
  const top: Pt[] = [], bot: Pt[] = [];
  for (let j = 0; j <= n; j++) {
    const xr = -1 + (2 * j) / n, ys = sheerY(xr), yk = keelY(xr);
    top.push([hullX(xr), yk + (ys - yk) * b]);
    bot.push([hullX(xr), yk + (ys - yk) * a]);
  }
  return [...top, ...bot.reverse()];
};
const sheerPts = (): Pt[] => Array.from({ length: 19 }, (_, j) => { const xr = -1 + j / 9; return [hullX(xr), sheerY(xr)] as Pt; });
const Boat: React.FC<{ t: number }> = ({ t }) => {
  const n = planksAt(t), fp = finishPop(t);
  return (
    <g>
      <ellipse cx={BX} cy={BY + 12} rx={90} ry={6} fill="url(#lt-w-shadow)" />
      {[-0.5, 0.45].map((xr) => <path key={xr} d={`M${f1(hullX(xr) - 14)} ${BY + 13} L${f1(hullX(xr) + 14)} ${BY + 13} L${f1(hullX(xr) + 9)} ${BY - 3} L${f1(hullX(xr) - 9)} ${BY - 3} Z`} fill="#3a3732" />)}
      {/* ribs */}
      {Array.from({ length: 9 }, (_, k) => {
        const xr = -0.8 + k * 0.2, yk = keelY(xr), ys = sheerY(xr) - 5;
        return <line key={k} x1={hullX(xr)} y1={yk} x2={hullX(xr) + 2} y2={ys} stroke="#7d786e" strokeWidth={4} strokeLinecap="round" />;
      })}
      {/* planks (strakes) from the keel up */}
      {Array.from({ length: n }, (_, j) => {
        const p = plankPop(t, j);
        return <polygon key={j} points={pts(strake(j / 6, (j + p) / 6))} fill={j % 2 ? "#a29e95" : "#b3afa6"} stroke="#3a3834" strokeWidth={0.9} opacity={0.4 + 0.6 * p} />;
      })}
      {/* backbone: keel, stem, transom */}
      <polyline points={pts(Array.from({ length: 19 }, (_, j) => { const xr = -1 + j / 9; return [hullX(xr), keelY(xr) + 2] as Pt; }))} fill="none" stroke="#5e5a52" strokeWidth={5} strokeLinecap="round" />
      <path d={`M${f1(hullX(0.96))} ${f1(keelY(0.96))} Q${f1(hullX(1.04))} ${f1(sheerY(1) + 6)} ${f1(hullX(1.06))} ${f1(sheerY(1) - 8)}`} stroke="#6e695f" strokeWidth={5} fill="none" strokeLinecap="round" />
      <line x1={hullX(-1)} y1={keelY(-1)} x2={hullX(-1) - 2} y2={sheerY(-1) - 2} stroke="#6e695f" strokeWidth={5} strokeLinecap="round" />
      {fp > 0.001 && (
        <g>
          <polyline points={pts(sheerPts())} fill="none" stroke="#4a463f" strokeWidth={4} strokeLinecap="round" opacity={clamp(fp)} />
          <g transform={`translate(${BX + 6} ${f1(sheerY(0.08))}) scale(1 ${fp.toFixed(3)}) translate(${-(BX + 6)} ${f1(-sheerY(0.08))})`}>
            <line x1={BX + 6} y1={sheerY(0.08)} x2={BX + 6} y2={BY - 128} stroke="#6e695f" strokeWidth={4} strokeLinecap="round" />
            <path d={`M${BX + 10} ${BY - 122} L${BX + 10} ${BY - 56} L${BX + 62} ${BY - 56} Z`} fill="#d9d5cc" stroke="#3a3834" strokeWidth={1} />
            <path d={`M${BX + 2} ${BY - 112} L${BX + 2} ${BY - 56} L${BX - 36} ${BY - 56} Z`} fill="#c9c5bc" stroke="#3a3834" strokeWidth={1} />
          </g>
        </g>
      )}
    </g>
  );
};
const BOAT_Q = 0.96;
const CandleBody: React.FC = () => {
  const { x, y } = CANDLE;
  return (
    <g>
      <ellipse cx={x} cy={y - 1} rx={15} ry={3.5} fill="#55565a" />
      <rect x={x - 6} y={y - 36} width={12} height={34} fill="#d8d4cc" />
      <rect x={x - 6} y={y - 36} width={4} height={34} fill="#fff" opacity={0.25} />
      <ellipse cx={x} cy={y - 36} rx={6} ry={1.8} fill="#ece8df" />
      <path d={`M${x + 3} ${y - 36} q2 8 0 12 q-2 -4 -1 -12 Z`} fill="#ece8df" />
      <line x1={x} y1={y - 36} x2={x} y2={y - 42} stroke="#222" strokeWidth={1.4} />
    </g>
  );
};
const CandleLight: React.FC<{ t: number }> = ({ t }) => {
  const { x, y } = CANDLE, fk = flameK(t), lean = flameLean(t);
  const fl = 1 + 0.12 * noise1(t * 0.45, 3);
  const nodes: React.ReactNode[] = [];
  if (fk > 0) {
    const h = 20 * fk * fl, w = 6 * fk, bx = x, by = y - 42;
    nodes.push(
      <g key="f">
        <circle cx={bx} cy={by - 6} r={90 * fk} fill="url(#lt-w-candle)" />
        <path d={`M${bx - w} ${by} Q${bx - w} ${by - h * 0.5} ${bx + lean} ${by - h} Q${bx + w} ${by - h * 0.5} ${bx + w} ${by} Q${bx} ${by + 4} ${bx - w} ${by} Z`} fill="#fff0d6" />
        <path d={`M${bx - w * 0.45} ${by} Q${bx - w * 0.4} ${by - h * 0.35} ${bx + lean * 0.6} ${by - h * 0.62} Q${bx + w * 0.45} ${by - h * 0.35} ${bx + w * 0.45} ${by} Z`} fill="#ffffff" />
      </g>,
    );
  }
  // the wick ember + smoke wisp after it is blown out
  if (t >= CANDLE.out && t < CANDLE.out + 90 && t < ON_AGAIN) {
    const d = t - CANDLE.out;
    if (d < 14) nodes.push(<circle key="e" cx={x} cy={y - 42} r={2} fill="#ff8a3a" opacity={1 - d / 14} />);
    const p: Pt[] = [];
    for (let k = 0; k <= 14; k++) {
      const v = k / 14, hgt = Math.min(1, d / 28) * 190 * v;
      p.push([x - 4 * v + 10 * Math.sin(v * 7 - d * 0.12) * v + 6 * noise1(v * 3 + d * 0.05, 7), y - 44 - hgt]);
    }
    nodes.push(<polyline key="s" points={pts(p)} fill="none" stroke="#c9c9c9" strokeWidth={3.2} strokeLinecap="round" opacity={0.45 * (1 - d / 90)} filter="url(#lt-w-soft2)" />);
  }
  return <g>{nodes}</g>;
};

// ---------------------------------------------------------------- his gold light on the world (drawn above the darkness)
const GoldLight: React.FC<{ t: number; vp: VP }> = ({ t, vp }) => {
  const s = goldS(t), R = goldR(t), g = glowAt(t);
  if (g <= 0.001) return null;
  const gleam = t >= 356 && t < ON_AGAIN ? clamp(u(t, 356, 366)) : 0;
  const sweep = u(t, 362, 392);
  return (
    <g>
      <ellipse cx={GC[0]} cy={FLOOR_Y + 22} rx={120 + 820 * s} ry={26 + 150 * s} fill="url(#lt-w-goldpool)" opacity={clamp(0.18 + 1.1 * s)} />
      <rect x={GC[0] - 34} y={FLOOR_Y + 8} width={68} height={420} fill="url(#lt-w-goldrefl)" filter="url(#lt-w-soft)" opacity={clamp(0.1 + 0.9 * s)} />
      <ellipse cx={BENCH.x0 + 70} cy={BENCH.top - 4} rx={60 + 160 * s} ry={10 + 16 * s} fill="url(#lt-w-goldpool)" opacity={clamp(0.12 + 1.0 * s)} />
      {/* rim light on the lamps nearest to him (the side facing him) */}
      {LAMPS_X.map((x, i) => {
        const d = Math.abs(x - GC[0]), r = clamp(0.1 + 1.2 * s) * clamp(1 - d / (R * 0.9 + 60));
        if (r < 0.02) return null;
        const side = x > GC[0] ? -1 : 1;
        return (
          <g key={i} opacity={r}>
            <line x1={x + side * 15} y1={SHADE_Y - 34} x2={x + side * 40} y2={SHADE_Y} stroke={GOLD} strokeWidth={2.4} />
            <line x1={x + side * 1.5} y1={CEIL_Y + 120} x2={x + side * 1.5} y2={SHADE_Y - 40} stroke={GOLD} strokeWidth={1} opacity={0.6} />
          </g>
        );
      })}
      {/* the boat catches his light: planks edged gold, gleaming when finished */}
      <Dg vp={vp} q={BOAT_Q}>
        <polyline points={pts(sheerPts())} fill="none" stroke={GOLD} strokeWidth={1.6 + 1.4 * gleam} strokeLinecap="round" opacity={clamp(0.12 + 0.8 * s)} />
        {Array.from({ length: planksAt(t) }, (_, j) => (
          <polyline key={j} points={pts(strake(j / 6, (j + plankPop(t, j)) / 6, 18).slice(0, 19))} fill="none" stroke={GOLD} strokeWidth={0.9} opacity={clamp(0.05 + 0.6 * s) * 0.8} />
        ))}
        {gleam > 0 && sweep > 0 && sweep < 1 && (() => {
          const xr = -1 + 2 * sweep, px = hullX(xr), py = sheerY(xr) + 4;
          return <g opacity={Math.sin(sweep * Math.PI)}><ellipse cx={px} cy={py} rx={26} ry={6} fill="#fff4cf" filter="url(#lt-w-soft2)" /><path d={`M${f1(px - 16)} ${f1(py)} L${f1(px)} ${f1(py - 3)} L${f1(px + 16)} ${f1(py)} L${f1(px)} ${f1(py + 3)} Z M${f1(px)} ${f1(py - 12)} L${f1(px + 2)} ${f1(py)} L${f1(px)} ${f1(py + 12)} L${f1(px - 2)} ${f1(py)} Z`} fill="#fffbe9" /></g>;
        })()}
      </Dg>
    </g>
  );
};

// ---------------------------------------------------------------- WorldBack
export const WorldBack: React.FC<{ t: number }> = ({ t }) => {
  const vp = vpAt(t), s = goldS(t), R = goldR(t);
  return (
    <g>
      <defs>
        <mask id="lt-w-dmask" maskUnits="userSpaceOnUse" x={-3000} y={-3000} width={8000} height={8000}><MaskBody t={t} hero={false} /></mask>
      </defs>
      <rect x={-3000} y={-3000} width={8000} height={8000} fill={BG} />
      {/* the fully-lit hall */}
      <Ceiling vp={vp} />
      <Dg vp={vp} q={QW}><Wall /></Dg>
      <Floor vp={vp} />
      {LAMPS_X.map((_, i) => <Lamp key={i} t={t} i={i} />)}
      <Bench vp={vp} />
      <Dg vp={vp} q={BOAT_Q}><Boat t={t} /></Dg>
      <CandleBody />
      {/* darkness through the light holes */}
      <rect x={-3000} y={-3000} width={8000} height={8000} fill="#000" opacity={OVER} mask="url(#lt-w-dmask)" />
      {/* inside his light the world turns gold */}
      {s > 0.001 && <ellipse cx={GC[0]} cy={GC[1]} rx={R} ry={R * 1.05} fill="url(#lt-w-goldtint)" opacity={clamp(1.6 * s) * 0.85} style={{ mixBlendMode: "multiply" }} />}
      {glowAt(t) > 0.001 && <ellipse cx={GC[0]} cy={GC[1]} rx={R * 0.85} ry={R * 0.9} fill="url(#lt-w-goldair)" opacity={0.12 + 0.4 * s} style={{ mixBlendMode: "screen" }} />}
      {/* light sources on top */}
      {LAMPS_X.map((_, i) => <LampLight key={i} t={t} i={i} vp={vp} />)}
      <CandleLight t={t} />
      <GoldLight t={t} vp={vp} />
    </g>
  );
};

// ---------------------------------------------------------------- WorldFront
const Motes: React.FC<{ t: number }> = ({ t }) => {
  const nodes: React.ReactNode[] = [];
  LAMPS_X.forEach((x, i) => {
    const k = lampK(i, t);
    if (k < 0.05) return;
    for (let j = 0; j < 7; j++) {
      const h1 = hash(i * 31 + j * 3.17 + 1), h2 = hash(i * 17 + j * 5.71 + 2), h3 = hash(i * 7 + j * 8.13 + 3);
      const v = (h1 + (t / FILM) * (0.6 + h3)) % 1, y = SHADE_Y + 30 + (FLOOR_Y - SHADE_Y - 60) * v;
      const xx = x + (h2 * 2 - 1) * (30 + 90 * v) + 6 * Math.sin((t / FILM) * TAU * (2 + (j % 3)) + h3 * TAU);
      const fade = clamp(v / 0.15) * clamp((1 - v) / 0.15);
      nodes.push(<circle key={`${i}_${j}`} cx={xx} cy={y} r={0.8 + 1.4 * h3} fill="#fff6e4" opacity={(0.2 + 0.45 * h3) * fade * k} />);
    }
  });
  const s = goldS(t), R = goldR(t), g = glowAt(t);
  if (t >= 286 && g > 0.01) {
    for (let j = 0; j < 46; j++) {
      const h1 = hash(j * 2.37 + 11), h2 = hash(j * 6.11 + 12), h3 = hash(j * 9.53 + 13);
      const v = (h1 + t * (0.0018 + 0.002 * h3)) % 1;
      const rad = (0.15 + 0.85 * h2) * Math.min(R * 0.7, 640);
      const a = h3 * TAU + 0.3 * Math.sin(t / 50 + j);
      const xx = GC[0] + Math.cos(a) * rad, y = GC[1] + Math.sin(a) * rad * 0.8 - 160 * v;
      const fade = clamp(v / 0.2) * clamp((1 - v) / 0.25);
      nodes.push(<circle key={`g${j}`} cx={xx} cy={y} r={1 + 1.8 * h3} fill={j % 4 ? GOLD : "#fff1c4"} opacity={(0.25 + 0.6 * h1) * fade * clamp(s * 1.3) * clamp(g * 1.2)} />);
    }
  }
  return <g>{nodes}</g>;
};
/** in front of the figures: the dark over the cast (mockers fade into the dark; the hero keeps a clear hole), the bench's
 *  front edge (darkened like the world), dust in the cones + gold dust in his light */
export const WorldFront: React.FC<{ t: number }> = ({ t }) => {
  const { x0, x1, top } = BENCH, s = goldS(t);
  return (
    <g>
      <defs>
        <mask id="lt-w-fmask" maskUnits="userSpaceOnUse" x={-3000} y={-3000} width={8000} height={8000}><MaskBody t={t} hero /></mask>
      </defs>
      {FRONT_DARK > 0 && <rect x={-3000} y={-3000} width={8000} height={8000} fill="#000" opacity={FRONT_DARK * OVER} mask="url(#lt-w-fmask)" />}
      <g>
        <rect x={x0} y={top} width={x1 - x0} height={22} fill={WOOD.front} />
        <rect x={x0} y={top - 0.8} width={x1 - x0} height={2.2} fill={WOOD.edge} />
        <rect x={x0} y={top + 19} width={x1 - x0} height={3} fill="#000" opacity={0.4} />
        <rect x={x0 - 2} y={top - 2} width={x1 - x0 + 4} height={26} fill="#000" opacity={OVER} mask="url(#lt-w-dmask)" />
        {s > 0.001 && <rect x={x0} y={top - 1} width={x1 - x0} height={23} fill={GOLD} opacity={0.35 * clamp(s * 1.5)} style={{ mixBlendMode: "multiply" }} />}
        <line x1={x0} y1={top} x2={lerp(x0 + 60, x1, clamp(s * 2))} y2={top} stroke={GOLD} strokeWidth={1.6} opacity={clamp(0.15 + 0.8 * s)} />
      </g>
      <Motes t={t} />
    </g>
  );
};

// ---------------------------------------------------------------- ScreenFX (screen space)
export const ScreenFX: React.FC<{ t: number }> = ({ t }) => {
  const seed = ((Math.round(t) % 12) + 12) % 12;
  const dk = darknessAt(t) / 100, s = goldS(t);
  const deep = dk * (1 - 0.55 * s);
  const bloom = u(t, 300, 330) * (1 - u(t, 480, 510)) * glowAt(t);
  const [hx, hy] = w2s(t, GC[0], GC[1]);
  const d = t - ON_AGAIN, flash = d < 0 || d >= 6 ? 0 : [0.55, 0.15, 0.9, 0.5, 0.25, 0.08][Math.floor(d)];
  return (
    <g pointerEvents="none">
      <defs>
        <radialGradient id="lt-w-vig" cx="0.5" cy="0.5" r="0.72">
          <stop offset="0.5" stopColor="#000" stopOpacity="0" /><stop offset="0.82" stopColor="#000" stopOpacity="0.4" /><stop offset="1" stopColor="#000" stopOpacity="0.78" />
        </radialGradient>
        <radialGradient id="lt-w-vig2" cx="0.5" cy="0.5" r="0.62">
          <stop offset="0.25" stopColor="#000" stopOpacity="0" /><stop offset="0.7" stopColor="#000" stopOpacity="0.5" /><stop offset="1" stopColor="#000" stopOpacity="0.92" />
        </radialGradient>
        <radialGradient id="lt-w-bloom"><stop offset="0" stopColor="#ffe4a3" stopOpacity="0.55" /><stop offset="0.4" stopColor={GOLD} stopOpacity="0.18" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></radialGradient>
        <filter id={`lt-w-grain-${seed}`} x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={seed + 1} result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 2.2 -1.05" />
        </filter>
      </defs>
      {bloom > 0.001 && <circle cx={hx} cy={hy} r={760} fill="url(#lt-w-bloom)" opacity={0.6 * bloom} style={{ mixBlendMode: "screen" }} />}
      <rect width={1080} height={1920} fill="url(#lt-w-vig)" />
      {deep > 0.001 && <rect width={1080} height={1920} fill="url(#lt-w-vig2)" opacity={0.85 * deep} />}
      {flash > 0 && <rect width={1080} height={1920} fill="#fffaf0" opacity={flash} />}
      <rect width={1080} height={1920} filter={`url(#lt-w-grain-${seed})`} opacity={0.055} />
    </g>
  );
};
