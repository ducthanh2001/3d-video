// The world, all in world px (see tl.ts): a night/day sky above the surface, the layered earth (topsoil, clay, gravel, stone,
// dense blue-grey rock), roots and seeping water veins, YOU's shaft (rough walls, pick marks, oil lamps, an uneven floor with
// rubble, rain running down the walls), the faint blue glow under him, THE CAVE (a lake of hundreds of glowing crystals),
// the neighbouring abandoned shafts that each stop one thin layer above their own diamond pocket, and the drop's light column.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import {
  CAVE, CRACK_AT, DROP, HIT_DX, SHW, View, YOU_X, blueGlow, caveCeil, caveFloor, dayLight, depthSmooth, floorY, heartbeat, lakeTop, rain, sm, wet,
} from "./tl";
import { AX, AxeW, Pickaxe, U, heelW, mixHex } from "./figs";

const P = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const pathOf = (pts: V[], close = true) => "M" + pts.map(P).join("L") + (close ? "Z" : "");
const range = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));

export const WorldDefs: React.FC = () => (
  <>
    <radialGradient id="dg-lamp"><stop offset="0%" stopColor="#ffc47a" stopOpacity={0.55} /><stop offset="35%" stopColor="#d98a3a" stopOpacity={0.18} /><stop offset="100%" stopColor="#b06020" stopOpacity={0} /></radialGradient>
    <radialGradient id="dg-blue"><stop offset="0%" stopColor="#bfe2ff" stopOpacity={0.75} /><stop offset="30%" stopColor="#5aa2ff" stopOpacity={0.32} /><stop offset="100%" stopColor="#1d4fa8" stopOpacity={0} /></radialGradient>
    <radialGradient id="dg-cavebg" cx="0.5" cy="0.8" r="0.7"><stop offset="0%" stopColor="#6aaef0" /><stop offset="40%" stopColor="#245192" /><stop offset="100%" stopColor="#0b1428" /></radialGradient>
    <linearGradient id="dg-lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#eaf6ff" /><stop offset="18%" stopColor="#8cc8ff" /><stop offset="60%" stopColor="#2f6fc4" /><stop offset="100%" stopColor="#0f2a55" /></linearGradient>
    <linearGradient id="dg-col" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#4f9dff" stopOpacity={0} /><stop offset="30%" stopColor="#9fd0ff" stopOpacity={0.7} /><stop offset="50%" stopColor="#ffffff" stopOpacity={1} /><stop offset="70%" stopColor="#9fd0ff" stopOpacity={0.7} /><stop offset="100%" stopColor="#4f9dff" stopOpacity={0} /></linearGradient>
    <radialGradient id="dg-pocket"><stop offset="0%" stopColor="#5a95e0" stopOpacity={0.7} /><stop offset="100%" stopColor="#0c1a33" stopOpacity={0} /></radialGradient>
  </>
);

// ---------------------------------------------------------------- sky + surface
type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const css = (c: RGB) => `rgb(${c.map((q) => Math.round(clamp(q, 0, 255))).join(",")})`;
const mixC = (a: RGB, b: RGB, k: number): RGB => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const STARS = Array.from({ length: 160 }, (_, k) => ({ x: (hash(k * 3.7) - 0.5) * 16000, y: -60 - hash(k * 5.3) ** 0.7 * 3600, r: 2 + 4 * hash(k * 9.1), p: hash(k * 1.3) * 6.28 }));
export const Sky: React.FC<{ t: number; v: View }> = ({ t, v }) => {
  if (v.y0 > 0) return null;
  const d = dayLight(t);
  const top = mixC(hex("#05060a"), hex("#232833"), d), hor = mixC(hex("#0e1119"), hex("#454b56"), d);
  const y0 = Math.max(v.y0, -6000);
  return (
    <g>
      <defs>
        <linearGradient id="dg-sky" gradientUnits="userSpaceOnUse" x1="0" y1={-1600} x2="0" y2={0}><stop offset="0%" stopColor={css(top)} /><stop offset="100%" stopColor={css(hor)} /></linearGradient>
      </defs>
      <rect x={v.x0} y={y0} width={v.x1 - v.x0} height={-y0 + 2} fill="url(#dg-sky)" />
      {d < 0.9 && STARS.map((s, k) => (s.x > v.x0 && s.x < v.x1 && s.y > v.y0 ? <circle key={k} cx={s.x} cy={s.y} r={s.r / Math.max(0.35, v.z) * 0.4} fill="#dfe8ff" opacity={(1 - d) * (0.35 + 0.45 * Math.abs(Math.sin(t * 0.05 + s.p)))} /> : null))}
      {/* distant hills */}
      <path d={pathOf([[v.x0, 2], ...range(v.x0, v.x1, 40).map((x) => [x, -40 - 50 * (0.5 + 0.5 * Math.sin(x / 900)) - 30 * Math.sin(x / 310 + 1)] as V), [v.x1, 2]])} fill={css(mixC(hex("#08090d"), hex("#2c3038"), d))} />
    </g>
  );
};
/** a dirt heap (spoil) at the rim */
const heap = (x0: number, x1: number, h: number, seed: number): V[] => range(x0, x1, 18).map((x, i) => {
  const u = (x - x0) / (x1 - x0);
  return [x, -h * Math.pow(Math.sin(Math.PI * u), 0.8) - (i % 2 ? 4 * hash(seed + i) : 0)] as V;
});
export const Surface: React.FC<{ t: number; v: View }> = ({ t, v }) => {
  if (v.y0 > 60 || v.y1 < -400) return null;
  const d = dayLight(t), depth = depthSmooth(Math.min(t, DROP));
  const hh = 26 + 74 * clamp(depth / 99);
  const tuft = v.z > 0.25;
  const ground = css(mixC(hex("#1a1714"), hex("#3a332c"), d));
  return (
    <g>
      <path d={pathOf([...heap(-860, -SHW - 30, hh, 3), [-SHW - 30, 2], [-860, 2]])} fill="#2e251e" stroke="#0e0b09" strokeWidth={3} />
      <path d={pathOf([...heap(SHW + 30, 820, hh * 0.9, 7), [820, 2], [SHW + 30, 2]])} fill="#2e251e" stroke="#0e0b09" strokeWidth={3} />
      <path d={`M${v.x0} 0 L${-SHW - 8} 0 M${SHW + 8} 0 L${v.x1} 0`} stroke={ground} strokeWidth={6} />
      <path d={`M${v.x0} -2 L${-SHW - 8} -2 M${SHW + 8} -2 L${v.x1} -2`} stroke="#8a8174" strokeWidth={2} opacity={0.25 + 0.35 * d} />
      {tuft && Array.from({ length: 70 }, (_, k) => {
        const x = -2400 + k * 70 + hash(k * 3.3) * 40;
        if (Math.abs(x) < SHW + 40 || (Math.abs(x) > SHW + 30 && Math.abs(x) < 840) || x < v.x0 || x > v.x1) return null;
        const h = 10 + 16 * hash(k * 1.9), s = Math.sin(t * 0.08 + k) * 3;
        return <path key={k} d={`M${x - 5} 0 q${s} ${-h * 0.6} ${s - 3} ${-h} M${x} 0 q${s} ${-h * 0.7} ${s + 1} ${-h * 1.2} M${x + 5} 0 q${s} ${-h * 0.6} ${s + 4} ${-h}`} stroke="#3c3d35" strokeWidth={2.5} fill="none" strokeLinecap="round" />;
      })}
    </g>
  );
};

// ---------------------------------------------------------------- the earth
const STRATA: { y: number; c: string }[] = [
  { y: -10, c: "#2c241f" }, { y: 150, c: "#352b24" }, { y: 480, c: "#302c29" }, { y: 990, c: "#2a292c" },
  { y: 1660, c: "#252529" }, { y: 2330, c: "#202128" }, { y: 2830, c: "#1d1f27" }, { y: 4480, c: "#18191f" },
];
const bnd = (k: number, x: number) => STRATA[k].y + (k ? 26 * Math.sin(x / 380 + k * 1.7) + 12 * Math.sin(x / 117 + k * 3.1) : 0);
const bandAt = (y: number) => { let k = 0; for (let i = 0; i < STRATA.length; i++) if (y > STRATA[i].y) k = i; return k; };
const ROOTS = Array.from({ length: 22 }, (_, k) => {
  const side = k % 2 ? 1 : -1, x0 = side * (SHW - 6 + (k < 8 ? 0 : 80 + hash(k) * 900)), y0 = 8 + hash(k * 2.1) * 60, L = 120 + hash(k * 4.4) * 300;
  const pts: V[] = [[x0, y0]];
  let a = Math.PI / 2 + (k < 8 ? -side * 0.9 : (hash(k * 7) - 0.5) * 0.9);
  for (let i = 0; i < 7; i++) { a += (hash(k * 13 + i) - 0.5) * 0.7; const p = pts[pts.length - 1]; pts.push([p[0] + Math.cos(a) * L / 7, p[1] + Math.sin(a) * L / 7]); }
  return { pts, w: 3 + 5 * hash(k * 5.5), inShaft: k < 8 };
});
export const VEINS = [430, 1190, 1910, 2610];
const veinY = (k: number, x: number) => VEINS[k] + 30 * Math.sin(x / 260 + k * 2) + 10 * Math.sin(x / 70 + k);
export const Earth: React.FC<{ t: number; v: View }> = ({ t, v }) => {
  const n = 48, xs = range(v.x0, v.x1, n), out: React.ReactNode[] = [];
  const yb = Math.max(v.y1, 0) + 10;
  if (v.y1 < -10) return null;
  STRATA.forEach((s, k) => {
    if (bnd(k, 0) - 60 > v.y1) return;
    const top = xs.map((x) => [x, Math.max(bnd(k, x), -2)] as V);
    out.push(<path key={`s${k}`} d={pathOf([...top, [v.x1, yb], [v.x0, yb]])} fill={s.c} />);
    if (k) {
      out.push(<path key={`l${k}`} d={pathOf(top, false)} stroke="#0b0a0a" strokeWidth={4} fill="none" opacity={0.55} />);
      out.push(<path key={`h${k}`} d={pathOf(top.map((p) => [p[0], p[1] + 6] as V), false)} stroke="#6a6158" strokeWidth={2} fill="none" opacity={0.18} />);
    }
  });
  // stones embedded in the layers
  const cell = v.z > 0.55 ? 120 : v.z > 0.2 ? 170 : 520;
  const i0 = Math.floor(v.x0 / cell), i1 = Math.ceil(v.x1 / cell), j0 = Math.max(0, Math.floor(v.y0 / cell)), j1 = Math.ceil(Math.min(v.y1, 9000) / cell);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const h1 = hash(i * 17.3 + j * 91.7 + cell);
    if (h1 > 0.5) continue;
    const cx = (i + hash(i * 3.1 + j * 7.9)) * cell, cy = (j + hash(i * 5.7 + j * 2.3)) * cell;
    if (cy < 30) continue;
    const r = cell * (0.06 + 0.16 * hash(i * 2.9 + j * 4.1) ** 2) * (cy < 480 ? 0.6 : 1);
    const k = bandAt(cy), base = hex(STRATA[k].c);
    const pts = Array.from({ length: 8 }, (_, q) => { const a = (q / 8) * Math.PI * 2, rr = r * (0.75 + 0.45 * hash(i * 9 + j * 3 + q)); return [cx + Math.cos(a) * rr * 1.35, cy + Math.sin(a) * rr * 0.8] as V; });
    out.push(<path key={`r${i}_${j}`} d={pathOf(pts)} fill={css(mixC(base, hex("#6b645c"), 0.22 + 0.2 * hash(i + j)))} stroke="#0d0c0b" strokeWidth={Math.max(2, 1.4 / v.z)} />);
    if (v.z > 0.2) out.push(<path key={`rh${i}_${j}`} d={`M${cx - r} ${cy - r * 0.35} Q${cx} ${cy - r * 0.85} ${cx + r} ${cy - r * 0.4}`} stroke="#9a9086" strokeWidth={2} fill="none" opacity={0.3} />);
  }
  // roots near the top
  if (v.y0 < 700) ROOTS.forEach((r, k) => {
    if (r.inShaft) return;
    out.push(<path key={`ro${k}`} d={pathOf(r.pts, false)} stroke="#43352a" strokeWidth={r.w} fill="none" strokeLinecap="round" />);
  });
  // seeping water veins
  VEINS.forEach((vy, k) => {
    if (vy + 80 < v.y0 || vy - 80 > v.y1) return;
    const pts = range(v.x0, v.x1, 40).map((x) => [x, veinY(k, x)] as V);
    out.push(<path key={`v${k}`} d={pathOf(pts, false)} stroke="#2b3a46" strokeWidth={9} fill="none" opacity={0.8} />);
    out.push(<path key={`vh${k}`} d={pathOf(pts, false)} stroke="#7fa3c0" strokeWidth={2} fill="none" opacity={0.3 + 0.25 * wet(t)} />);
  });
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- YOU's shaft
export const wallL = (y: number) => -SHW + 9 * Math.sin(y / 83) + 6 * Math.sin(y / 31 + 1) - Math.max(0, 40 - y) * 0.7;
export const wallR = (y: number) => SHW + 9 * Math.sin(y / 97 + 2) + 6 * Math.sin(y / 29) + Math.max(0, 40 - y) * 0.7;
/** the floor profile under YOU (bumps + the pit he is digging) */
export const floorAt = (t: number, x: number) => {
  const fy = floorY(t), pitX = YOU_X + HIT_DX;
  const pit = t < 549 ? 20 * Math.exp(-(((x - pitX) / 42) ** 2)) : 0;
  return fy + 4 * Math.sin(x / 23 + fy * 0.01) + 3 * Math.sin(x / 9 + 2) + pit;
};
const LAMPS = Array.from({ length: 8 }, (_, i) => ({ y: 300 + 400 * i, side: i % 2 ? 1 : -1 }));
const lampsOn = (t: number) => LAMPS.filter((l) => l.y < floorY(t) - 170);
export const Shaft: React.FC<{ t: number; v: View; open: boolean }> = ({ t, v, open }) => {
  const fy = floorY(t), bottom = open ? CAVE.top + 40 : fy + 2;
  const ya = Math.max(-2, v.y0 - 20), yb = Math.min(bottom, v.y1 + 20);
  if (yb <= ya) return null;
  const ys = range(ya, yb, 60);
  const L = ys.map((y) => [wallL(y), y] as V), R = ys.map((y) => [wallR(y), y] as V);
  const fl = open ? [] : range(wallR(fy), wallL(fy), 26).map((x) => [x, floorAt(t, x)] as V);
  // L (top -> bottom), the floor (left -> right; fl runs right -> left), R (bottom -> top)
  const interior = [...L, ...(open ? [] : fl.slice().reverse()), ...R.slice().reverse()];
  const d = dayLight(t), out: React.ReactNode[] = [];
  // the back wall: the same strata, darker (it is further away, in the shade)
  out.push(
    <g key="in">
      <defs>
        <linearGradient id="dg-back" gradientUnits="userSpaceOnUse" x1="0" y1={0} x2="0" y2={4000}>
          {STRATA.map((q, k) => <stop key={k} offset={`${clamp(Math.max(0, q.y + 60) / 4000) * 100}%`} stopColor={css(mixC(hex(q.c), hex("#050506"), 0.42))} />)}
        </linearGradient>
      </defs>
      <path d={pathOf(interior)} fill="url(#dg-back)" />
    </g>,
  );
  // pick marks on the back wall
  const r0 = Math.floor(ya / 64), r1 = Math.ceil(yb / 64);
  if (v.z > 0.25) for (let r = r0; r <= r1; r++) for (let q = 0; q < 4; q++) {
    const y = r * 64 + hash(r * 3 + q) * 50, x = lerp(-SHW + 40, SHW - 40, hash(r * 7.1 + q * 1.3));
    if (y > fy - 6 || y < 4) continue;
    const a = (hash(r + q * 9) - 0.5) * 1.2;
    out.push(<path key={`pm${r}_${q}`} d={`M${x} ${y} l${Math.cos(a + 0.8) * 22} ${Math.sin(a + 0.8) * 22}`} stroke="#060607" strokeWidth={3.5} strokeLinecap="round" opacity={0.8} />);
    out.push(<path key={`ph${r}_${q}`} d={`M${x + 2} ${y - 2} l${Math.cos(a + 0.8) * 20} ${Math.sin(a + 0.8) * 20}`} stroke="#4a4540" strokeWidth={1.5} strokeLinecap="round" opacity={0.6} />);
  }
  // water streaks below the veins
  VEINS.forEach((vy, k) => {
    if (vy > fy || vy < ya - 300 || vy > yb) return;
    [wallL(vy) + 18, wallR(vy) - 22].forEach((x, s) => out.push(<path key={`ws${k}${s}`} d={`M${x} ${veinY(k, x)} q${s ? -6 : 6} 120 0 ${Math.min(280, fy - vy)}`} stroke="#0b1116" strokeWidth={22} fill="none" opacity={0.55} strokeLinecap="round" />));
  });
  // daylight falling down the shaft
  out.push(
    <g key="day">
      <defs><linearGradient id="dg-dayfall" gradientUnits="userSpaceOnUse" x1="0" y1={0} x2="0" y2={1500}><stop offset="0%" stopColor="#c8d6ea" stopOpacity={0.2} /><stop offset="35%" stopColor="#9fb2cc" stopOpacity={0.07} /><stop offset="100%" stopColor="#8aa0bf" stopOpacity={0.02} /></linearGradient></defs>
      <path d={pathOf(interior)} fill="url(#dg-dayfall)" opacity={0.25 + 0.75 * d} />
      {/* the time-lapse: daylight pouring down from the (off-frame) rim, coming and going with each day */}
      {t > 236 && t < 490 && (
        <>
          <linearGradient id="dg-daytl" gradientUnits="userSpaceOnUse" x1="0" y1={v.y0} x2="0" y2={v.y0 + (v.y1 - v.y0) * 0.8}><stop offset="0%" stopColor="#d7e4f5" stopOpacity={0.3} /><stop offset="100%" stopColor="#d7e4f5" stopOpacity={0.02} /></linearGradient>
          <path d={pathOf(interior)} fill="url(#dg-daytl)" opacity={d * sm(236, 250, t)} />
          <path d={pathOf(interior)} fill="#05070d" opacity={(1 - d) * 0.35 * sm(236, 250, t)} />
        </>
      )}
    </g>,
  );
  // lamps' light on the back wall and floor
  lampsOn(t).forEach((l, i) => {
    if (l.y < ya - 400 || l.y > yb + 400) return;
    const x = l.side * (SHW - 34), fl2 = 0.9 + 0.1 * Math.sin(t * 0.7 + i * 2) + 0.05 * Math.sin(t * 1.9 + i);
    out.push(<circle key={`lg${i}`} cx={x} cy={l.y + 50} r={340} fill="url(#dg-lamp)" opacity={(0.55 + 0.45 * (1 - d)) * fl2} />);
  });
  // the cut faces: lit edge + inner shadow
  out.push(<path key="sl" d={pathOf(L.map((p) => [p[0] + 14, p[1]] as V), false)} stroke="#000" strokeWidth={26} opacity={0.35} fill="none" />);
  out.push(<path key="sr" d={pathOf(R.map((p) => [p[0] - 14, p[1]] as V), false)} stroke="#000" strokeWidth={26} opacity={0.35} fill="none" />);
  out.push(<path key="el" d={pathOf(L, false)} stroke="#5d544b" strokeWidth={4} fill="none" />);
  out.push(<path key="er" d={pathOf(R, false)} stroke="#5d544b" strokeWidth={4} fill="none" />);
  // roots poking out of the walls near the top
  if (ya < 600) ROOTS.forEach((r, k) => {
    if (!r.inShaft) return;
    const side = Math.sign(r.pts[0][0]);
    const pts = r.pts.map((p, i) => [side * (SHW - 4) - side * i * 9 + (hash(k + i) - 0.5) * 8, p[1] + i * 12] as V);
    out.push(<path key={`rs${k}`} d={pathOf(pts, false)} stroke="#4a3a2c" strokeWidth={r.w * 0.8} fill="none" strokeLinecap="round" />);
  });
  return <g>{out}</g>;
};
/** the lanterns themselves (hung on pegs on the wall) */
export const Lamps: React.FC<{ t: number; v: View }> = ({ t, v }) => (
  <g>
    {lampsOn(t).map((l, i) => {
      if (l.y < v.y0 - 100 || l.y > v.y1 + 100) return null;
      const x = l.side * (SHW - 34), y = l.y, fl = 0.85 + 0.15 * Math.sin(t * 0.9 + i * 2);
      const sw = Math.sin(t * 0.05 + i) * 2;
      return (
        <g key={i} transform={`translate(${x} ${y}) rotate(${sw})`} strokeLinejoin="round">
          <path d={`M${-l.side * 30} -8 L0 -8 L0 2`} stroke="#2a2522" strokeWidth={5} fill="none" />
          <circle cx={0} cy={22} r={26} fill="#ffb15a" opacity={0.35 * fl} filter="url(#dg-b6)" />
          <path d="M-12 4 L12 4 L9 10 L-9 10 Z" fill="#3a332e" stroke="#120f0d" strokeWidth={2.5} />
          <rect x={-11} y={10} width={22} height={28} rx={5} fill="#f4c07a" opacity={0.85} stroke="#120f0d" strokeWidth={2.5} />
          <path d={`M0 ${33} Q-5 ${27} 0 ${18 - 2 * fl} Q5 ${27} 0 33 Z`} fill="#fff4d8" opacity={fl} />
          <path d="M-13 38 L13 38 L10 44 L-10 44 Z" fill="#3a332e" stroke="#120f0d" strokeWidth={2.5} />
          <path d="M-9 12 L-9 36 M9 12 L9 36" stroke="#2a2522" strokeWidth={2} />
        </g>
      );
    })}
  </g>
);
/** loose dirt line, rubble and puddles on the floor */
const RUBBLE = Array.from({ length: 16 }, (_, k) => {
  const left = k < 9, x = left ? -SHW + 22 + hash(k * 3.1) * 110 : YOU_X + HIT_DX - 40 + hash(k * 5.7) * 140;
  return { x, r: (left ? 12 : 7) + (left ? 16 : 9) * hash(k * 2.3), stack: left ? hash(k * 9.9) * 26 * (1 - (x + SHW) / 140) : 0, seed: k };
});
export const Floor: React.FC<{ t: number; v: View }> = ({ t, v }) => {
  if (t >= DROP) return null;
  const fy = floorY(t);
  if (fy < v.y0 - 100 || fy > v.y1 + 100) return null;
  const xs = range(wallL(fy) + 2, wallR(fy) - 2, 30), fl = xs.map((x) => [x, floorAt(t, x)] as V);
  const w = wet(t), out: React.ReactNode[] = [];
  out.push(<path key="dirt" d={pathOf([...fl, ...fl.slice().reverse().map((p) => [p[0], p[1] + 22] as V)])} fill={mixHex("#3b3129", "#262222", w)} />);
  out.push(<path key="fl" d={pathOf(fl, false)} stroke={mixHex("#6d6258", "#7d8a98", w * 0.7)} strokeWidth={4} fill="none" />);
  RUBBLE.forEach((r) => {
    const y = floorAt(t, r.x) - r.r * 0.55 - r.stack;
    const pts = Array.from({ length: 7 }, (_, q) => { const a = (q / 7) * Math.PI * 2, rr = r.r * (0.75 + 0.4 * hash(r.seed * 9 + q)); return [r.x + Math.cos(a) * rr * 1.25, y + Math.sin(a) * rr * 0.8] as V; });
    out.push(<path key={`rb${r.seed}`} d={pathOf(pts)} fill="#4a4540" stroke="#121110" strokeWidth={2.5} />);
    out.push(<path key={`rbh${r.seed}`} d={`M${r.x - r.r * 0.8} ${y - r.r * 0.3} Q${r.x} ${y - r.r * 0.8} ${r.x + r.r * 0.8} ${y - r.r * 0.35}`} stroke={w > 0.3 ? "#cfd9e6" : "#8d847a"} strokeWidth={2} fill="none" opacity={0.35 + 0.3 * w} />);
  });
  if (w > 0.02) [[-200, 48], [190, 40]].forEach(([x, rx], k) => {
    const y = floorAt(t, x) + 3;
    out.push(<ellipse key={`pd${k}`} cx={x} cy={y} rx={rx} ry={6} fill="#4a5a6c" opacity={0.75 * w} />);
    out.push(<ellipse key={`pdh${k}`} cx={x - 10} cy={y - 1} rx={rx * 0.45} ry={1.6} fill="#e6eef8" opacity={0.45 * w} />);
    const rr = rain(t);
    if (rr > 0.05) for (let q = 0; q < 2; q++) { const ph = ((t + q * 7 + k * 5) % 14) / 14; out.push(<ellipse key={`rp${k}${q}`} cx={x + (q ? 14 : -18)} cy={y} rx={4 + 22 * ph} ry={1 + 4 * ph} fill="none" stroke="#cfe0f2" strokeWidth={1.5} opacity={(1 - ph) * rr} />); }
  });
  return <g>{out}</g>;
};
/** rain running down the walls + drops falling through the shaft + vein drips */
export const Water: React.FC<{ t: number; v: View }> = ({ t, v }) => {
  const r = rain(t), fy = floorY(t), out: React.ReactNode[] = [];
  const ya = Math.max(0, v.y0), yb = Math.min(fy, v.y1);
  if (yb <= ya) return null;
  if (r > 0.02) {
    [-1, 1].forEach((side) => [0, 1, 2].forEach((q) => {
      const ys = range(ya, yb, 30), off = 8 + q * 11;
      const pts = ys.map((y) => [(side < 0 ? wallL(y) + off : wallR(y) - off) + 3 * Math.sin(y / 40 + q), y] as V);
      out.push(<path key={`rv${side}${q}`} d={pathOf(pts, false)} stroke="#a9c3da" strokeWidth={q ? 2.5 : 4} fill="none" opacity={0.4 * r} strokeDasharray={`${28 + q * 9} ${46 + q * 13}`} strokeDashoffset={-t * (13 + q * 3)} strokeLinecap="round" />);
    }));
    for (let i = 0; i < 34; i++) {
      const span = Math.max(400, yb - ya + 200), y = ya - 100 + ((hash(i * 4.3) * span + t * (34 + 12 * hash(i))) % span);
      if (y > fy - 4) continue;
      const x = lerp(-SHW + 30, SHW - 30, hash(i * 7.7));
      out.push(<line key={`rd${i}`} x1={x} y1={y} x2={x - 2} y2={y - 34} stroke="#d6e6f6" strokeWidth={2.4} opacity={0.5 * r} strokeLinecap="round" />);
    }
  }
  // vein drips (all film long): one drop every 36 f from each vein exit
  VEINS.forEach((vy, k) => {
    if (vy > fy - 30) return;
    [0, 1].forEach((s) => {
      const x = s ? wallR(vy) - 20 : wallL(vy) + 20, y0 = veinY(k, x), per = 36, ph = (t + k * 11 + s * 17) % per;
      const yy = y0 + 0.5 * 1.6 * ph * ph;
      if (yy < fy - 3) { if (yy > v.y0 && yy < v.y1) out.push(<ellipse key={`dp${k}${s}`} cx={x} cy={yy} rx={3.5} ry={6} fill="#cfe2f5" opacity={0.75} />); }
      else {
        const tl = Math.sqrt((2 * (fy - y0)) / 1.6), age = ph - tl;
        if (age < 8 && fy > v.y0 && fy < v.y1) out.push(<ellipse key={`ds${k}${s}`} cx={x} cy={fy - 1} rx={3 + age * 2} ry={1 + age * 0.4} fill="none" stroke="#cfe2f5" strokeWidth={1.5} opacity={1 - age / 8} />);
      }
      // a drop hanging at the vein exit
      if (y0 > v.y0 && y0 < v.y1) out.push(<ellipse key={`dh${k}${s}`} cx={x} cy={y0 + 4} rx={3} ry={3 + 3 * (ph / per)} fill="#cfe2f5" opacity={0.6} />);
    });
  });
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- the faint blue glow (only the viewer sees it)
const SPECKS = Array.from({ length: 26 }, (_, k) => ({ x: (hash(k * 2.7) - 0.5) * 900, d: hash(k * 6.1), p: hash(k * 3.3) * 6.28 }));
export const BlueGlow: React.FC<{ t: number; v: View }> = ({ t, v }) => {
  const g = blueGlow(t) * (1 - sm(560, 601, t) * 0.4);
  if (g < 0.01 || t >= DROP) return null;
  const fy = floorY(t), cy = CAVE.top + 420;
  return (
    <g style={{ mixBlendMode: "screen" }}>
      <ellipse cx={0} cy={cy} rx={2300} ry={1700} fill="url(#dg-blue)" opacity={Math.min(1, g * 0.85)} />
      {SPECKS.map((s, k) => {
        const y = lerp(fy + 40, CAVE.top + 200, s.d), tw = Math.pow(Math.abs(Math.sin(t * 0.07 + s.p)), 6);
        if (y < v.y0 || y > v.y1) return null;
        return tw < 0.15 ? null : <path key={k} d={`M${s.x} ${y - 7} L${s.x + 2.2} ${y} L${s.x} ${y + 7} L${s.x - 2.2} ${y} Z`} fill="#cfe8ff" opacity={g * tw} />;
      })}
    </g>
  );
};
/** the thin crack under his heel in the silence, leaking blue light */
export const Crack: React.FC<{ t: number }> = ({ t }) => {
  if (t < CRACK_AT || t >= DROP + 1) return null;
  const fy = floorY(t), g = ease.out(clamp((t - CRACK_AT) / 6)), hb = heartbeat(t);
  const h = heelW(), x0 = h[0] - 30, x1 = lerp(h[0], YOU_X + HIT_DX + 40, g);
  const pts: V[] = range(x0, x1, 14).map((x, i) => [x, fy + 3 + (i % 2 ? 5 : -2) * hash(i * 3.3)] as V);
  const d = pathOf(pts, false);
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={d} stroke="#7cc4ff" strokeWidth={34} opacity={0.5 + 0.4 * hb} filter="url(#dg-b6)" />
      <path d={d} stroke="#05070b" strokeWidth={5} />
      <path d={d} stroke="#dff2ff" strokeWidth={3.5} opacity={0.85 + 0.15 * hb} />
      {/* thin rays leaking up onto his heel */}
      {[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M${h[0] - 28 + k * 14} ${fy + 2} l${(k - 2) * 6} ${-90 - 50 * hb}`} stroke="#bfe4ff" strokeWidth={7} opacity={(0.3 + 0.4 * hb) * g} filter="url(#dg-b4)" />)}
      <ellipse cx={h[0]} cy={fy - 10} rx={44} ry={20} fill="#9fd4ff" opacity={(0.5 + 0.45 * hb) * g} filter="url(#dg-b6)" />
    </g>
  );
};

// ---------------------------------------------------------------- THE CAVE
type Cr = { x: number; y: number; h: number; w: number; a: number; b: number; seed: number };
const prism = (c: Cr) => {
  const { w, h } = c, s = w / 6;
  return {
    l: [[-3 * s, 0], [-s, 0], [-s, -h * 0.8], [0, -h], [-3 * s, -h * 0.7]] as V[],
    m: [[-s, 0], [s, 0], [s, -h * 0.8], [0, -h], [-s, -h * 0.8]] as V[],
    r: [[s, 0], [3 * s, 0], [3 * s, -h * 0.7], [0, -h], [s, -h * 0.8]] as V[],
  };
};
const mk = (n: number, seed: number, f: (i: number, r: (k: number) => number) => Cr | null): Cr[] => {
  const out: Cr[] = [];
  for (let i = 0; i < n; i++) { const c = f(i, (k) => hash(seed + i * 13.37 + k * 7.13)); if (c) out.push(c); }
  return out;
};
// back row (dim, in the lake), the lake itself (bright), ceiling + wall crystals, hero crystals, cut diamonds
const BACK = mk(220, 101, (i, r) => { const x = (r(1) - 0.5) * 2 * CAVE.hw * 0.95; const top = lakeTop(x), bot = caveFloor(x); if (bot - top < 30) return null; const h = 60 + 220 * r(2) ** 1.5; return { x, y: top + 30 + r(3) * 40, h, w: h * (0.28 + 0.18 * r(4)), a: (r(5) - 0.5) * 50, b: 0.35 + 0.25 * r(6), seed: i }; });
const LAKE = mk(340, 202, (i, r) => { const x = (r(1) - 0.5) * 2 * CAVE.hw * 0.93; const top = lakeTop(x), bot = caveFloor(x); if (bot - top < 20) return null; const y = lerp(top + 10, bot, r(2) ** 0.6); const h = 40 + 150 * r(3) ** 1.6 * (1 - 0.5 * (y - top) / Math.max(1, bot - top)); return { x, y, h, w: h * (0.3 + 0.2 * r(4)), a: (r(5) - 0.5) * 70, b: 0.55 + 0.45 * r(6) * (1 - 0.6 * (y - top) / Math.max(1, bot - top)), seed: i }; });
const CEIL = mk(170, 303, (i, r) => { const x = (r(1) - 0.5) * 2 * CAVE.hw * 0.96; if (Math.abs(x) < SHW + 30) return null; const h = 50 + 240 * r(2) ** 1.6; return { x, y: caveCeil(x) - 6, h, w: h * (0.3 + 0.15 * r(3)), a: 180 + (r(4) - 0.5) * 40, b: 0.45 + 0.4 * r(5), seed: i }; });
const HERO = mk(22, 404, (i, r) => { const side = i % 2 ? 1 : -1, u = 0.3 + 0.62 * r(1), x = side * CAVE.hw * u; const h = 260 + 420 * r(2); const y = lerp(lakeTop(x) + 30, caveFloor(x), 0.3); return { x, y, h, w: h * (0.24 + 0.08 * r(3)), a: side * (10 + 30 * r(4)) * -1, b: 0.85 + 0.15 * r(5), seed: i }; });
const CUTS = Array.from({ length: 64 }, (_, i) => { const x = (hash(i * 3.9 + 5) - 0.5) * 2 * CAVE.hw * 0.85; return { x, y: lakeTop(x) + 6 + hash(i * 2.2) * 30, s: 22 + 34 * hash(i * 7.4), a: (hash(i * 1.7) - 0.5) * 30, seed: i }; });
const SPARK = Array.from({ length: 90 }, (_, i) => { const pick = [...LAKE, ...HERO, ...CEIL][Math.floor(hash(i * 5.5) * (LAKE.length + HERO.length + CEIL.length))]; const a = (pick.a * Math.PI) / 180; return { x: pick.x + Math.sin(a) * pick.h, y: pick.y - Math.cos(a) * pick.h, per: 28 + 30 * hash(i * 2.1), ph: hash(i * 8.8), s: 30 + 50 * hash(i * 4.4) }; });
const RAYS = Array.from({ length: 14 }, (_, i) => ({ x: (hash(i * 6.6) - 0.5) * 3000, a: -90 + (hash(i * 3.1) - 0.5) * 80, len: 900 + 900 * hash(i * 9.3), w: 60 + 120 * hash(i * 4.2), sp: (hash(i) - 0.5) * 0.01 }));

const crColors = (b: number, I: number) => ({
  l: mixHex("#14294a", "#e4f4ff", clamp(b * I)), m: mixHex("#0f2240", "#9fd2ff", clamp(b * I)), r: mixHex("#0a1830", "#4b8fe0", clamp(b * I)), e: mixHex("#3d6aa8", "#ffffff", clamp(b * I)),
});
const Crystal: React.FC<{ c: Cr; I: number; edge?: number }> = ({ c, I, edge = 2 }) => {
  const f = prism(c), col = crColors(c.b, I);
  return (
    <g transform={`translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${c.a.toFixed(1)})`} strokeLinejoin="round">
      <path d={pathOf(f.r)} fill={col.r} />
      <path d={pathOf(f.m)} fill={col.m} />
      <path d={pathOf(f.l)} fill={col.l} />
      <path d={pathOf([f.l[0], f.l[4], f.l[3], f.r[2], f.r[1]])} fill="none" stroke="#06101f" strokeWidth={edge} opacity={0.8} />
      <path d={pathOf([f.m[4], f.m[3], f.m[2]], false)} fill="none" stroke={col.e} strokeWidth={edge * 0.9} opacity={0.9} />
      <path d={pathOf([f.l[2], f.l[1]], false)} fill="none" stroke={col.e} strokeWidth={edge * 0.6} opacity={0.6} />
    </g>
  );
};
/** a brilliant-cut diamond (side view): crown + pavilion with facet lines */
export const CutDiamond: React.FC<{ x: number; y: number; s: number; a?: number; I?: number; glow?: number }> = ({ x, y, s, a = 0, I = 1, glow = 0 }) => {
  const g = (px: number, py: number): V => [px * s, py * s];
  const out = [g(-0.5, 0), g(-0.32, -0.24), g(0.32, -0.24), g(0.5, 0), g(0, 0.62)];
  const col = (k: number) => mixHex("#16335e", k > 0.5 ? "#ffffff" : "#a8dcff", clamp(I * (0.6 + 0.4 * k)));
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)})`} strokeLinejoin="round">
      {glow > 0 && <circle cx={0} cy={0} r={s * 1.1} fill="#bfe6ff" opacity={0.5 * glow} filter="url(#dg-b16)" />}
      <path d={pathOf([g(-0.5, 0), g(-0.32, -0.24), g(-0.1, -0.24), g(-0.18, 0)])} fill={col(0.9)} />
      <path d={pathOf([g(-0.18, 0), g(-0.1, -0.24), g(0.1, -0.24), g(0.18, 0)])} fill={col(0.7)} />
      <path d={pathOf([g(0.18, 0), g(0.1, -0.24), g(0.32, -0.24), g(0.5, 0)])} fill={col(0.35)} />
      <path d={pathOf([g(-0.5, 0), g(-0.18, 0), g(0, 0.62)])} fill={col(0.6)} />
      <path d={pathOf([g(-0.18, 0), g(0.18, 0), g(0, 0.62)])} fill={col(0.85)} />
      <path d={pathOf([g(0.18, 0), g(0.5, 0), g(0, 0.62)])} fill={col(0.25)} />
      <path d={pathOf(out)} fill="none" stroke="#0a1a33" strokeWidth={Math.max(1.5, s * 0.04)} />
      <path d={`M${P(g(-0.5, 0))} L${P(g(0.5, 0))}`} stroke="#ffffff" strokeWidth={Math.max(1, s * 0.025)} opacity={0.8} />
    </g>
  );
};
const star = (x: number, y: number, s: number) => `M${x} ${y - s} Q${x + s * 0.08} ${y - s * 0.08} ${x + s} ${y} Q${x + s * 0.08} ${y + s * 0.08} ${x} ${y + s} Q${x - s * 0.08} ${y + s * 0.08} ${x - s} ${y} Q${x - s * 0.08} ${y - s * 0.08} ${x} ${y - s} Z`;
export const Sparkle: React.FC<{ x: number; y: number; s: number; a: number }> = ({ x, y, s, a }) => (a > 0.02 ? (
  <g opacity={a}>
    <circle cx={x} cy={y} r={s * 0.35} fill="#bfe6ff" opacity={0.6} filter="url(#dg-b6)" />
    <path d={star(x, y, s)} fill="#ffffff" />
  </g>
) : null);
export const caveI = (t: number) => (t < DROP ? 0.78 + 0.08 * sm(470, 540, t) : 1.0 + 0.9 * Math.exp(-(t - DROP) / 9));
const caveOutline = (): V[] => {
  const xs = range(-CAVE.hw, CAVE.hw, 60);
  return [...xs.map((x) => [x, caveCeil(x)] as V), ...xs.slice().reverse().map((x) => [x, caveFloor(x)] as V)];
};
const CAVE_PTS = caveOutline();
export const Cave: React.FC<{ t: number; v: View }> = ({ t, v }) => {
  const vis = sm(458, 492, t);
  if (vis <= 0 || v.y1 < CAVE.top - 40 || v.y0 > CAVE.bot + 40) return null;
  const I = caveI(t), fine = v.z > 0.16;
  const lake: V[] = [...range(-CAVE.hw, CAVE.hw, 80).map((x) => [x, lakeTop(x)] as V), ...range(CAVE.hw, -CAVE.hw, 40).map((x) => [x, caveFloor(x) + 5] as V)];
  return (
    <g opacity={vis}>
      <defs><clipPath id="dg-caveclip"><path d={pathOf(CAVE_PTS)} /></clipPath></defs>
      <path d={pathOf(CAVE_PTS)} fill="url(#dg-cavebg)" />
      <g clipPath="url(#dg-caveclip)">
        {/* refracted rays */}
        <g style={{ mixBlendMode: "screen" }} opacity={0.5 + 0.5 * clamp(I - 0.8)}>
          {RAYS.map((r, k) => {
            const a = ((r.a + Math.sin(t * 0.02 + k) * 6) * Math.PI) / 180, x0 = r.x, y0 = lakeTop(r.x);
            const p1: V = [x0 + Math.cos(a - 0.04) * r.len, y0 + Math.sin(a - 0.04) * r.len], p2: V = [x0 + Math.cos(a + 0.04) * r.len, y0 + Math.sin(a + 0.04) * r.len];
            return <path key={k} d={pathOf([[x0 - r.w * 0.2, y0], p1, p2, [x0 + r.w * 0.2, y0]])} fill="#cfe9ff" opacity={0.14 + 0.07 * Math.sin(t * 0.05 + k * 2)} filter="url(#dg-b16)" />;
          })}
        </g>
        {CEIL.map((c, k) => <Crystal key={`c${k}`} c={c} I={I * 0.85} edge={fine ? 2 : 4} />)}
        {BACK.map((c, k) => <Crystal key={`b${k}`} c={c} I={I * 0.7} edge={fine ? 2 : 4} />)}
        <path d={pathOf(lake)} fill="url(#dg-lake)" opacity={0.85} />
        <path d={pathOf(range(-CAVE.hw, CAVE.hw, 80).map((x) => [x, lakeTop(x)] as V), false)} stroke="#f4fbff" strokeWidth={6} fill="none" opacity={0.5} filter="url(#dg-b6)" />
        {HERO.map((c, k) => <Crystal key={`h${k}`} c={c} I={I} edge={fine ? 3 : 5} />)}
        {LAKE.map((c, k) => <Crystal key={`l${k}`} c={c} I={I} edge={fine ? 2 : 4} />)}
        {CUTS.map((c, k) => <CutDiamond key={`d${k}`} x={c.x} y={c.y} s={c.s} a={c.a} I={I} />)}
        <ellipse cx={0} cy={CAVE.lake + 120} rx={1800} ry={420} fill="#9fd4ff" opacity={0.2 * I} filter="url(#dg-b30)" style={{ mixBlendMode: "screen" }} />
      </g>
      {/* the rock rim lit blue by the crystals */}
      <path d={pathOf(CAVE_PTS)} fill="none" stroke="#7fbfff" strokeWidth={18} opacity={0.22 * I} filter="url(#dg-b6)" />
      <path d={pathOf(CAVE_PTS)} fill="none" stroke="#06070b" strokeWidth={7} />
      {SPARK.map((s, k) => {
        const ph = ((t / s.per + s.ph) % 1), a = Math.pow(Math.max(0, Math.sin(ph * Math.PI)), 8);
        return <Sparkle key={`s${k}`} x={s.x} y={s.y} s={s.s * (0.6 + 0.6 * a) * (fine ? 1 : 2.4)} a={a * clamp(I)} />;
      })}
    </g>
  );
};
/** the floor layer breaking at the drop: slabs falling into the cave */
const SLABS = Array.from({ length: 7 }, (_, k) => ({ x0: -SHW + k * 77, x1: -SHW + (k + 1) * 77, sp: (hash(k * 3.3) - 0.5) * 6, rot: (hash(k * 5.1) - 0.5) * 18, g: 1.6 + hash(k) }));
export const BrokenFloor: React.FC<{ t: number }> = ({ t }) => {
  if (t < DROP) return null;
  const a = t - DROP;
  if (a > 40) return null;
  const y0 = floorY(DROP - 1), y1 = CAVE.top + 6;
  return (
    <g>
      {SLABS.map((s, k) => {
        const dx = s.sp * a, dy = 0.5 * s.g * a * a, cx = (s.x0 + s.x1) / 2, cy = (y0 + y1) / 2;
        const pts: V[] = [[s.x0, y0 + 3 * hash(k)], [s.x1, y0 + 3 * hash(k + 1)], [s.x1 + 6, y1 - 8 * hash(k + 2)], [s.x0 - 4, y1 - 6 * hash(k + 3)]];
        return <path key={k} d={pathOf(pts)} fill="#24262e" stroke="#06070a" strokeWidth={4} opacity={1 - sm(26, 40, a)} transform={`translate(${dx.toFixed(1)} ${dy.toFixed(1)}) rotate(${(s.rot * a * 0.4).toFixed(1)} ${cx} ${cy})`} />;
      })}
    </g>
  );
};
/** the blue-white light column shooting up the shaft at the drop (it stays: the only lit shaft) */
export const LightColumn: React.FC<{ t: number; v: View }> = ({ t, v }) => {
  if (t < DROP) return null;
  const a = t - DROP, top = Math.max(-3200, CAVE.top + 100 - a * 330), base = CAVE.top + 200;
  const I = 0.55 + 0.45 * Math.exp(-a / 14) + 0.3 * sm(0, 4, a) * Math.exp(-a / 6);
  const fan = clamp((0 - top) / 1200); // spreading into the sky
  const yb = Math.min(base, v.y1 + 50), yt = Math.max(top, v.y0 - 50);
  if (yb <= yt) return null;
  return (
    <g style={{ mixBlendMode: "screen" }}>
      <rect x={-SHW - 140} y={yt} width={2 * SHW + 280} height={yb - yt} fill="#5aa8ff" opacity={0.28 * I} filter="url(#dg-b30)" />
      <rect x={-SHW + 20} y={yt} width={2 * SHW - 40} height={yb - yt} fill="url(#dg-col)" opacity={0.85 * I} />
      <rect x={-70} y={yt} width={140} height={yb - yt} fill="#ffffff" opacity={0.75 * I} filter="url(#dg-b16)" />
      {/* speed streaks rising */}
      {Array.from({ length: 14 }, (_, k) => {
        const x = (hash(k * 3.7) - 0.5) * 2 * (SHW - 40), y = base - ((hash(k * 1.9) * 3600 + a * 260) % 3600), L = 160 + 220 * hash(k);
        if (y < yt || y > yb) return null;
        return <line key={k} x1={x} y1={y} x2={x} y2={y + L} stroke="#ffffff" strokeWidth={6} opacity={0.35 * I} strokeLinecap="round" />;
      })}
      {top < 0 && <path d={pathOf([[-SHW, 4], [SHW, 4], [SHW + 900 * fan, Math.max(top, -3000)], [-SHW - 900 * fan, Math.max(top, -3000)]])} fill="#9fd0ff" opacity={0.3 * I} filter="url(#dg-b30)" />}
      {top < 0 && <ellipse cx={0} cy={0} rx={SHW * 2.4} ry={120} fill="#e8f5ff" opacity={0.45 * I} filter="url(#dg-b16)" />}
    </g>
  );
};

// ---------------------------------------------------------------- the neighbouring abandoned shafts (seen at the end)
export const NEIGH = (() => {
  const out: { x: number; w: number; depth: number; prx: number; pry: number; off: number; seed: number }[] = [];
  for (const side of [-1, 1]) for (let k = 0; k < 24; k++) {
    const seed = k * 10 + (side > 0 ? 5 : 0);
    out.push({ x: side * (2420 + k * 205 + (hash(seed * 3.3) - 0.5) * 40), w: 46 + 18 * hash(seed * 5.1), depth: 1300 + 2700 * hash(seed * 7.7 + 1), prx: 120 + 70 * hash(seed * 2.2), pry: 80 + 40 * hash(seed * 9.1), off: (hash(seed * 4.4) - 0.5) * 60, seed });
  }
  return out;
})();
const NCR = (seed: number, rx: number, ry: number) => Array.from({ length: 14 }, (_, i) => { const r = (k: number) => hash(seed * 31 + i * 7.7 + k * 3.1); const x = (r(1) - 0.5) * rx * 1.5, h = 24 + 70 * r(2); return { x, y: ry * (0.55 + 0.35 * r(3)) * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)), h, w: h * 0.35, a: (r(4) - 0.5) * 60, b: 0.3 + 0.3 * r(5), seed: i } as Cr; });
export const Neighbours: React.FC<{ t: number; v: View }> = ({ t, v }) => {
  if (v.x0 > -2300 && v.x1 < 2300) return null;
  return (
    <g>
      {NEIGH.map((n, k) => {
        if (n.x + 400 < v.x0 || n.x - 400 > v.x1) return null;
        const ys = range(0, n.depth, 16);
        const L = ys.map((y) => [n.x - n.w + 6 * Math.sin(y / 70 + n.seed), y] as V), R = ys.map((y) => [n.x + n.w + 6 * Math.sin(y / 61 + n.seed * 2), y] as V);
        const py = n.depth + 70 + n.pry, px = n.x + n.off;
        const fl: V[] = range(n.x + n.w, n.x - n.w, 8).map((x, i) => [x, n.depth + 5 * Math.sin(i * 1.7 + n.seed)] as V);
        const lean: AxeW = (() => {
          const head: V = [n.x + n.w - 22, n.depth - 14], butt: V = [n.x - n.w + 8, n.depth - Math.sqrt(Math.max(0, AX.len ** 2 - (head[0] - n.x + n.w - 8) ** 2)) - 10];
          const ang = (Math.atan2(head[1] - butt[1], head[0] - butt[0]) * 180) / Math.PI;
          const u = U(ang);
          return { butt: [head[0] - u[0] * AX.len, head[1] - u[1] * AX.len], ang, side: -1, op: 1 };
        })();
        const crs = NCR(n.seed, n.prx, n.pry);
        return (
          <g key={k}>
            <path d={pathOf([...heap(n.x - n.w - 260, n.x - n.w - 10, 40 + n.depth / 60, n.seed), [n.x - n.w - 10, 2]])} fill="#2a221c" stroke="#0e0b09" strokeWidth={4} />
            <path d={pathOf([...L, ...fl.slice().reverse(), ...R.slice().reverse()])} fill="#18191e" />
            <path d={pathOf(L, false)} stroke="#4e463e" strokeWidth={8} fill="none" />
            <path d={pathOf(R, false)} stroke="#4e463e" strokeWidth={8} fill="none" />
            <path d={pathOf(fl, false)} stroke="#6a6056" strokeWidth={10} fill="none" />
            <g transform={`translate(${lean.butt[0]} ${lean.butt[1]}) scale(1.5) translate(${-lean.butt[0]} ${-lean.butt[1]})`}><Pickaxe a={lean} dim={0.25} /></g>
            {/* its own diamond pocket, one thin layer below the floor */}
            <ellipse cx={px} cy={py} rx={n.prx * 2.2} ry={n.pry * 2.4} fill="url(#dg-pocket)" />
            <ellipse cx={px} cy={py} rx={n.prx} ry={n.pry} fill="#16305a" stroke="#05060a" strokeWidth={8} />
            <g>
              <defs><clipPath id={`dg-pk${k}`}><ellipse cx={px} cy={py} rx={n.prx} ry={n.pry} /></clipPath></defs>
              <g clipPath={`url(#dg-pk${k})`}>
                {crs.map((c, q) => <Crystal key={q} c={{ ...c, x: c.x + px, y: c.y + py, b: c.b + 0.35 }} I={0.85 + 0.1 * Math.sin(t * 0.05 + q)} edge={5} />)}
              </g>
            </g>
            {(() => { const ph = ((t / 40 + hash(n.seed)) % 1), a = Math.pow(Math.max(0, Math.sin(ph * Math.PI)), 8); return <Sparkle x={px + (hash(n.seed * 2) - 0.5) * n.prx} y={py + n.pry * 0.2} s={110} a={a * 0.9} />; })()}
          </g>
        );
      })}
    </g>
  );
};
export { heap };
