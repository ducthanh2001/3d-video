// The world of "THEY CHEATED": a vertical granite cliff (blocky jointed rock with cracks, ledges, lichen, chalked holds),
// a 300 m abyss under the start with a misty valley floor, the summit plateau (flag, the trophy's stone block, two winch
// booms), the mud ledge 6 m under the summit, TALENT's cornice, and the taller second cliff behind the summit (hidden in a
// cloud bank until the loop). The rock is drawn as projected cells at several levels of detail: a level is drawn where its
// cells are 70+ px on screen, its colour nests inside the coarser levels so detail fades in without seams.
import React from "react";
import { V, clamp, hash, lerp } from "../../kit/core";
import { Basis, V3, f1, horizonDir, horizonless, lineD, onScreen, polyD, proj, rayZ } from "./cam";
import { CORNICE, FLAG, FLOOR, GOLD, MUD, MUDL, ROPE, START, SUMMIT, T, TROPHY0, WALL2_Z, goldAt, keyed, mix, nightAt, sm, stormAt } from "./tl";

// ================================================================= the light (one palette for sky, rock, fog)
export type Light = { skyTop: string; skyMid: string; skyLow: string; rock: string; rockHi: string; rockLo: string; fog: string; ledgeTop: string; gold: number; night: number; sunEl: number };
const DUSK = { skyTop: "#121829", skyMid: "#353d5c", skyLow: "#b8735a", rock: "#555b67", rockHi: "#a9b0bb", rockLo: "#1d2028", fog: "#4c5268", ledgeTop: "#9aa1ac" };
const DAY = { skyTop: "#47648a", skyMid: "#8aa2bd", skyLow: "#cdd6de", rock: "#7d838d", rockHi: "#c3c8cf", rockLo: "#3a3e46", fog: "#9aa6b6", ledgeTop: "#b8bdc4" };
const NIGHT = { skyTop: "#05070e", skyMid: "#0c1222", skyLow: "#1b2338", rock: "#272b35", rockHi: "#4e5563", rockLo: "#101218", fog: "#161b28", ledgeTop: "#3c424e" };
const STORM = { skyTop: "#10131b", skyMid: "#262a36", skyLow: "#4d4752", rock: "#484d58", rockHi: "#7d8490", rockLo: "#1c1f26", fog: "#373b48", ledgeTop: "#6d737e" };
const SUN = { skyTop: "#2c3a62", skyMid: "#c47a4c", skyLow: "#ffd189", rock: "#646467", rockHi: "#cfc6b6", rockLo: "#232327", fog: "#7c7876", ledgeTop: "#c2b9a8" };
type Pal = typeof DUSK;
const mixPal = (a: Pal, b: Pal, k: number): Pal => {
  const o = { ...a } as Record<string, string>;
  (Object.keys(a) as (keyof Pal)[]).forEach((key) => (o[key] = mix(a[key], b[key], clamp(k))));
  return o as Pal;
};
export const lightAt = (t: number): Light => {
  let p: Pal = DUSK;
  const lapse = t >= T.lapse && t <= T.lapseEnd ? sm(T.lapse, T.lapse + 8, t) * (1 - sm(T.lapseEnd - 8, T.lapseEnd, t)) : 0;
  if (lapse > 0) p = mixPal(p, mixPal(DAY, NIGHT, nightAt(t) / Math.max(0.01, lapse)), lapse);
  p = mixPal(p, STORM, stormAt(t) * 0.8);
  const g = goldAt(t);
  p = mixPal(p, SUN, g);
  const n = lapse > 0 ? nightAt(t) : 0;
  return { ...p, gold: g, night: n, sunEl: keyed(t, [[600, 9], [700, 7], [770, 4.5], [812, -2], [840, -3]]) };
};

// ================================================================= wall geometry
/** the face curves away beyond the climbing area (an amphitheatre): wall depth at x */
export const wz = (x: number) => (x > 30 ? 0.02 * (x - 30) ** 2 : x < -45 ? 0.02 * (x + 45) ** 2 : 0);
const WX0 = -260, WX1 = 220;
/** the summit rim: tiny irregular steps along the edge */
export const rimY = (x: number) => SUMMIT + 0.05 * Math.sin(x * 2.1) + 0.04 * Math.sin(x * 5.3 + 1) - (x > 4 ? 0.12 * Math.min(6, x - 4) : 0) - (x < -9 ? 0.15 * Math.min(8, -9 - x) : 0);
const W3 = (x: number, y: number, dz = 0): V3 => [x, y, wz(x) + dz];

// ---------------------------------------------------------------- level-of-detail rock cells
const LEVELS = [64, 32, 16, 8, 4, 2, 1, 0.5, 0.25];
const ASP = 0.62; // cells are wider than tall (horizontal bedding of the granite)
const hk = (i: number, j: number, k: number) => hash(i * 12.9898 + j * 78.233 + k * 37.719);
const jit = (i: number, j: number, k: number, S: number): V => [(hk(i, j, k + 0.5) - 0.5) * 0.42 * S, (hk(i, j, k + 0.9) - 0.5) * 0.36 * S * ASP];
/** nested tone at a point down to level index L (sum of hashed offsets of every coarser cell) */
const toneAt = (x: number, y: number, L: number) => {
  let v = 0;
  for (let k = 0; k <= L; k++) { const S = LEVELS[k], i = Math.floor(x / S), j = Math.floor(y / (S * ASP)); v += (hk(i, j, k) - 0.5) * (k < 3 ? 0.22 : k < 6 ? 0.17 : 0.1); }
  return v;
};
const shade = (L: Light, v: number) => (v >= 0 ? mix(L.rock, L.rockHi, clamp(v * 1.6)) : mix(L.rock, L.rockLo, clamp(-v * 1.9)));
const fogK = (d: number, L: Light) => clamp(1 - Math.exp(-d / (L.night > 0.5 ? 140 : 210)));

/** the bounding box of the wall that the frame shows (sampled rays) */
const viewBox = (B: Basis, z0 = 0, YL = FLOOR, YH = SUMMIT): { x0: number; x1: number; y0: number; y1: number } => {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  const P: V[] = [];
  for (let i = 0; i <= 6; i++) P.push([i * 180, -40], [i * 180, 1960]);
  for (let i = 1; i < 10; i++) P.push([-40, i * 192], [1120, i * 192]);
  P.push([540, 960]);
  for (const [sx, sy] of P) {
    const h = rayZ(B, sx, sy, z0);
    if (!h) {
      // the ray misses the wall: it looks up (sky), down (valley) or sideways
      const cy = -(sy - B.oy) / B.F, dy = B.u[1] * cy + B.f[1];
      if (dy > 0) y1 = YH; else y0 = YL;
      continue;
    }
    x0 = Math.min(x0, h[0]); x1 = Math.max(x1, h[0]); y0 = Math.min(y0, h[1]); y1 = Math.max(y1, h[1]);
  }
  return { x0: clamp(x0 - 2, WX0, WX1), x1: clamp(x1 + 2, WX0, WX1), y0: clamp(y0 - 2, YL, YH), y1: clamp(y1 + 2, YL, YH) };
};

const Cells: React.FC<{ B: Basis; L: Light; z0?: number; YL?: number; YH?: number; seed?: number }> = ({ B, L, z0, YL = FLOOR, YH = SUMMIT, seed = 0 }) => {
  const vb = viewBox(B, z0 ?? 0, YL, YH);
  const W3 = (x: number, y: number): V3 => [x, y, z0 === undefined ? wz(x) : z0];
  if (vb.x1 <= vb.x0 || vb.y1 <= vb.y0) return null;
  const out: React.ReactNode[] = [];
  const cz = Math.abs(B.p[2]);
  LEVELS.forEach((S, k) => {
    const SY = S * ASP, minPx = 70;
    // fine levels only near the camera: a cell is >= minPx only closer than F * S / minPx
    const R = (B.F * S) / minPx;
    let x0 = vb.x0, x1 = vb.x1, y0 = vb.y0, y1 = vb.y1;
    if (k > 0) {
      if (R < cz * 0.9) return;
      const rp = Math.sqrt(Math.max(0, R * R - cz * cz)) * 1.4 + S;
      x0 = Math.max(x0, B.p[0] - rp); x1 = Math.min(x1, B.p[0] + rp); y0 = Math.max(y0, B.p[1] - rp); y1 = Math.min(y1, B.p[1] + rp);
    }
    const i0 = Math.floor(x0 / S), i1 = Math.ceil(x1 / S), j0 = Math.floor(y0 / SY), j1 = Math.ceil(y1 / SY);
    if ((i1 - i0) * (j1 - j0) > 5000) return;
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      const cx = (i + 0.5) * S, cy = (j + 0.5) * SY;
      if (cy - SY / 2 > YH || cy + SY / 2 < YL) continue;
      const c = proj(B, W3(cx, Math.min(cy, YH - 0.01)));
      if (!c || !onScreen(c, S * c[2] + 60)) continue;
      const px = S * c[2];
      if (k > 0 && px < minPx) continue;
      const op = k === 0 ? 1 : clamp((px - minPx) / 60);
      const corner = (ii: number, jj: number): V => { const q = jit(ii, jj, k, S); return [ii * S + q[0], clamp(jj * SY + q[1], YL, YH)]; };
      const a = corner(i, j), b = corner(i + 1, j), cc = corner(i + 1, j + 1), d = corner(i, j + 1);
      const pts: V3[] = [W3(a[0], a[1]), W3(b[0], b[1]), W3(cc[0], cc[1]), W3(d[0], d[1])];
      const dd = Math.hypot(cx - B.p[0], cy - B.p[1], (z0 ?? 0) - B.p[2]);
      const v = toneAt(cx + seed, cy, k), fk = fogK(dd, L);
      const fill = mix(shade(L, v), L.fog, fk);
      const path = polyD(B, pts, 300);
      if (!path) continue;
      out.push(<path key={`${k}_${i}_${j}`} d={path} fill={fill} opacity={op} />);
      // joints: a dark crack along the bottom of some blocks, a lit lip above it (top light on the bevel)
      if (px > 110 && hk(i, j, k + 3.3) < 0.62) {
        const w = Math.max(0.8, 0.012 * px);
        const lo = lineD(B, [W3(d[0], d[1]), W3(cc[0], cc[1])]), hi = lineD(B, [W3(d[0], d[1] - 0.012 * S), W3(cc[0], cc[1] - 0.012 * S)]);
        out.push(<path key={`j${k}_${i}_${j}`} d={lo} stroke={mix(L.rockLo, "#000", 0.5)} strokeWidth={w} fill="none" opacity={op * (1 - fk) * 0.9} />);
        out.push(<path key={`h${k}_${i}_${j}`} d={hi} stroke={L.rockHi} strokeWidth={w * 0.6} fill="none" opacity={op * (1 - fk) * 0.45} />);
      }
      if (px > 140 && hk(i, j, k + 7.1) < 0.4) {
        const lt = lineD(B, [W3(a[0], a[1]), W3(d[0], d[1])]);
        out.push(<path key={`v${k}_${i}_${j}`} d={lt} stroke={mix(L.rockLo, "#000", 0.4)} strokeWidth={Math.max(0.6, 0.008 * px)} fill="none" opacity={op * (1 - fk) * 0.7} />);
      }
      // lichen: pale grey-green patches
      if (px > 160 && hk(i, j, k + 11.7) < 0.16) {
        const lc = proj(B, W3(cx + (hk(i, j, k + 2) - 0.5) * S * 0.5, cy + (hk(i, j, k + 4) - 0.5) * SY * 0.5));
        if (lc) out.push(<ellipse key={`l${k}_${i}_${j}`} cx={lc[0]} cy={lc[1]} rx={0.16 * px} ry={0.07 * px} fill={mix("#7d8a72", L.rock, 0.35)} opacity={op * 0.5 * (1 - fk)} />);
      }
    }
  });
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- big cracks + ledges (fixed features)
const jag = (seed: number, x: number, y: number, n: number, step: number, wob: number): V[] => {
  const p: V[] = [[x, y]];
  let a = -Math.PI / 2;
  for (let i = 0; i < n; i++) { a += (hash(seed * 7.1 + i) - 0.5) * 0.8; a = lerp(a, -Math.PI / 2, 0.35); const l = step * (0.6 + 0.8 * hash(seed + i * 3.3)); const q = p[p.length - 1]; p.push([q[0] + Math.cos(a) * l + (hash(seed * 1.3 + i) - 0.5) * wob, q[1] + Math.sin(a) * l]); }
  return p;
};
const CRACKS: V[][] = [
  ...Array.from({ length: 46 }, (_, i) => jag(i + 3, -40 + hash(i * 1.7) * 70, -10 + hash(i * 2.9) * 82, 8 + Math.floor(hash(i) * 10), 1.2 + 2.5 * hash(i * 4.1), 0.5)),
  ...Array.from({ length: 30 }, (_, i) => jag(i + 200, -60 + hash(i * 6.1) * 110, -300 + hash(i * 3.3) * 300, 12, 6 + 8 * hash(i * 2.2), 2)),
  ...Array.from({ length: 40 }, (_, i) => jag(i + 500, -4.5 + hash(i * 6.7) * 6, -1 + hash(i * 8.3) * 71, 5, 0.25 + 0.4 * hash(i * 2.9), 0.12)),
];
type Ledge = { x0: number; x1: number; y: number; d: number; th: number; seed: number };
export const LEDGES: Ledge[] = [
  { x0: START.x0, x1: START.x1, y: START.y, d: START.d, th: 0.32, seed: 1 },
  { x0: -3.25, x1: -2.2, y: 1.15, d: 0.16, th: 0.14, seed: 2 }, // the ledge he catches after the rope is cut
  { x0: -3.55, x1: -2.45, y: 5.35, d: 0.3, th: 0.2, seed: 3 }, // the rubble ledge MONEY's bag hits
  { x0: MUDL.x0, x1: MUDL.x1, y: MUDL.y, d: MUDL.d, th: 0.55, seed: 4 },
  ...Array.from({ length: 70 }, (_, i) => {
    const y = -40 + hash(i * 3.7) * 108, x = -22 + hash(i * 5.1) * 36, w = 0.6 + 2.6 * hash(i * 1.9);
    return { x0: x, x1: x + w, y, d: 0.08 + 0.22 * hash(i * 7.3), th: 0.08 + 0.18 * hash(i * 2.4), seed: 10 + i };
  }).filter((l) => !(l.x1 > -3.4 && l.x0 < 0.4 && l.y > -2 && l.y < 70) && !(l.y > 62 && l.x1 > -7 && l.x0 < 1.5)),
];
const ledgeEdge = (l: Ledge, n = 10): V[] => Array.from({ length: n + 1 }, (_, i) => { const x = lerp(l.x0, l.x1, i / n); return [x, l.y + 0.03 * Math.sin(i * 1.7 + l.seed)] as V; });
export const LedgeP: React.FC<{ B: Basis; L: Light; l: Ledge; mud?: boolean }> = ({ B, L, l, mud }) => {
  const c = proj(B, W3((l.x0 + l.x1) / 2, l.y));
  if (!c || !onScreen(c, (l.x1 - l.x0) * c[2] + 200)) return null;
  const s = c[2];
  if ((l.x1 - l.x0) * s < 6) return null;
  const e = ledgeEdge(l), dd = Math.hypot(c[0] - 540, 0) * 0 + Math.hypot((l.x0 + l.x1) / 2 - B.p[0], l.y - B.p[1], B.p[2]), fk = fogK(dd, L);
  const fz = (x: number) => wz(x) - l.d * (0.85 + 0.15 * Math.sin(x * 3 + l.seed));
  const top = polyD(B, [...e.map(([x, y]) => [x, y, wz(x)] as V3), ...e.slice().reverse().map(([x, y]) => [x, y, fz(x)] as V3)]);
  const front = polyD(B, [...e.map(([x, y]) => [x, y, fz(x)] as V3), ...e.slice().reverse().map(([x, y]) => [x, y - l.th, fz(x) * 0.8] as V3)]);
  const shadow = polyD(B, [...e.map(([x, y]) => [x, y - l.th, wz(x) - 0.002] as V3), ...e.slice().reverse().map(([x, y]) => [x + 0.15, y - l.th - 0.5 - l.d * 1.4, wz(x) - 0.002] as V3)]);
  const lip = lineD(B, e.map(([x, y]) => [x, y, fz(x)] as V3));
  return (
    <g opacity={1 - fk * 0.6}>
      {shadow && <path d={shadow} fill="#000" opacity={0.42} filter={s > 60 ? "url(#yc-b6)" : undefined} />}
      {front && <path d={front} fill={mix(L.rock, L.rockLo, 0.35)} stroke={mix(L.rockLo, "#000", 0.4)} strokeWidth={Math.max(0.6, 0.01 * s)} />}
      {top && <path d={top} fill={mud ? mix(MUD, L.ledgeTop, 0.25) : L.ledgeTop} />}
      {lip && <path d={lip} stroke={L.rockHi} strokeWidth={Math.max(0.8, 0.018 * s)} fill="none" opacity={0.85} />}
    </g>
  );
};
const CracksP: React.FC<{ B: Basis; L: Light }> = ({ B, L }) => {
  const out: React.ReactNode[] = [];
  CRACKS.forEach((cr, i) => {
    const m = cr[Math.floor(cr.length / 2)], c = proj(B, W3(m[0], m[1]));
    if (!c) return;
    const w = 0.035 * c[2];
    if (w < 0.4 || !onScreen(c, 1400)) return;
    const d = lineD(B, cr.map(([x, y]) => W3(x, Math.min(y, SUMMIT))));
    const dd = Math.hypot(m[0] - B.p[0], m[1] - B.p[1], B.p[2]), fk = fogK(dd, L);
    const hi = lineD(B, cr.map(([x, y]) => W3(x + 0.02, Math.min(y, SUMMIT) - 0.025)));
    out.push(<g key={i} opacity={1 - fk}><path d={d} stroke={mix(L.rockLo, "#000", 0.6)} strokeWidth={Math.max(0.6, w)} fill="none" strokeLinejoin="round" /><path d={hi} stroke={L.rockHi} strokeWidth={Math.max(0.4, w * 0.35)} fill="none" opacity={0.4} /></g>);
  });
  return <g>{out}</g>;
};

// ================================================================= sky, far peaks, valley floor, mist, clouds
const Sky: React.FC<{ B: Basis; L: Light }> = ({ B, L }) => {
  // gradient keyed on elevation: screen y of elevation e at the camera's azimuth
  const yAt = (el: number) => { const d = horizonless(B, el); return d; };
  const y0 = yAt(-2), y1 = yAt(12), y2 = yAt(40), y3 = yAt(85);
  const ys = [y0, y1, y2, y3].map((v) => clamp(v, -6000, 8000));
  const lo = Math.min(...ys), hi = Math.max(...ys), span = Math.max(1, hi - lo);
  const st = (y: number) => clamp((y - lo) / span);
  return (
    <g>
      <defs>
        <linearGradient id="ch-sky" gradientUnits="userSpaceOnUse" x1={0} y1={lo} x2={0} y2={hi}>
          {[[ys[3], L.skyTop], [ys[2], L.skyMid], [ys[1], mix(L.skyMid, L.skyLow, 0.6)], [ys[0], L.skyLow]].sort((a, b) => (a[0] as number) - (b[0] as number)).map(([y, c], i) => <stop key={i} offset={st(y as number)} stopColor={c as string} />)}
        </linearGradient>
      </defs>
      <rect x={-200} y={-200} width={1480} height={2320} fill="url(#ch-sky)" />
      {L.night > 0.05 && <rect x={-200} y={-200} width={1480} height={2320} fill="url(#k-stars)" opacity={0.6 * L.night} />}
    </g>
  );
};
/** the sun (payback sunset): a disc low over the peaks behind the summit, with a big glow */
const Sun: React.FC<{ B: Basis; L: Light }> = ({ B, L }) => {
  if (L.gold < 0.02) return null;
  const p = horizonDir(B, 12, L.sunEl);
  if (!p) return null;
  return (
    <g opacity={L.gold}>
      <circle cx={p[0]} cy={p[1]} r={520} fill="url(#ch-sunglow)" />
      <circle cx={p[0]} cy={p[1]} r={Math.max(40, B.F * 0.0095 * 4.5)} fill="#fff1c9" />
    </g>
  );
};
const PEAKS: V[] = Array.from({ length: 61 }, (_, i) => { const az = -60 + i * 2; return [az, 1.2 + 4.5 * Math.abs(Math.sin(i * 0.37 + 1) * 0.6 + Math.sin(i * 0.13) * 0.4) + 1.2 * hash(i * 4.4)] as V; });
const Peaks: React.FC<{ B: Basis; L: Light }> = ({ B, L }) => {
  const pts = PEAKS.map(([az, el]) => horizonDir(B, az, el)).filter((p): p is V => !!p);
  if (pts.length < 3) return null;
  const base = PEAKS.map(([az]) => horizonDir(B, az, -3)).filter((p): p is V => !!p);
  const d = "M" + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join("L") + "L" + base.reverse().map((p) => `${f1(p[0])} ${f1(p[1])}`).join("L") + "Z";
  return <path d={d} fill={mix(L.fog, L.skyMid, 0.35)} opacity={0.9} />;
};
/** the valley floor 300 m down: fields, pine woods, a river and a road, heavy haze (a toy-small world = the height) */
const FIELDS = Array.from({ length: 140 }, (_, i) => ({ x: -500 + hash(i * 3.1) * 900, z: -700 + hash(i * 4.7) * 690, w: 12 + 40 * hash(i * 2.3), h: 10 + 34 * hash(i * 5.9), c: hash(i * 7.7) }));
const WOODS = Array.from({ length: 40 }, (_, i) => ({ x: -450 + hash(i * 8.1) * 800, z: -650 + hash(i * 9.3) * 640, r: 14 + 34 * hash(i * 1.9) }));
const riverX = (z: number) => -60 + 50 * Math.sin(z * 0.008) + 25 * Math.sin(z * 0.021 + 1);
const roadX = (z: number) => 70 + 30 * Math.sin(z * 0.011 + 2);
const Valley: React.FC<{ B: Basis; L: Light }> = ({ B, L }) => {
  const fl = (x: number, z: number): V3 => [x, FLOOR, z];
  const ground = polyD(B, [fl(-3000, -4000), fl(3000, -4000), fl(3000, -0.5), fl(-3000, -0.5)], 400);
  if (!ground) return null;
  const tone = mix(mix("#56604c", L.rock, 0.35), L.fog, 0.3);
  const out: React.ReactNode[] = [<path key="g" d={ground} fill={tone} />];
  FIELDS.forEach((f, i) => { const d = polyD(B, [fl(f.x, f.z), fl(f.x + f.w, f.z), fl(f.x + f.w, f.z + f.h), fl(f.x, f.z + f.h)]); if (d) out.push(<path key={i} d={d} fill={mix(tone, f.c < 0.4 ? "#3b4434" : f.c < 0.7 ? "#7d826a" : "#9a9478", 0.45)} stroke={mix(tone, "#000", 0.3)} strokeWidth={0.6} />); });
  WOODS.forEach((w, i) => { const ring: V3[] = Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * Math.PI * 2, rr = w.r * (0.7 + 0.4 * hash(i * 13 + k)); return fl(w.x + Math.cos(a) * rr * 1.3, w.z + Math.sin(a) * rr); }); const d = polyD(B, ring); if (d) out.push(<path key={`w${i}`} d={d} fill={mix("#1c2320", L.fog, 0.25)} />); });
  const zs = Array.from({ length: 70 }, (_, i) => -2000 + i * 29);
  const band = (fx: (z: number) => number, w: number) => polyD(B, [...zs.map((z) => fl(fx(z) - w, z)), ...zs.slice().reverse().map((z) => fl(fx(z) + w, z))], 400);
  const rd = band(roadX, 2.5);
  if (rd) out.push(<path key="rd" d={rd} fill="#b9b6aa" opacity={0.7} />);
  const rv = band(riverX, 7);
  if (rv) out.push(<path key="rv" d={rv} fill={mix("#cfdbe8", L.skyLow, 0.35)} opacity={0.9} />);
  // the cliff's foot: scree and shadow where the face meets the valley
  const sc = polyD(B, [fl(-300, -40), fl(300, -40), fl(300, -0.5), fl(-300, -0.5)]);
  if (sc) out.push(<path key="sc" d={sc} fill="#000" opacity={0.35} />);
  out.push(<path key="hz" d={ground} fill={mix(L.fog, "#dfe6ee", 0.25)} opacity={0.32} />);
  return <g>{out}</g>;
};
/** soft cloud / mist puffs (world positions, drawn as blurred ellipses sized by distance) */
type Puff = { p: V3; r: number; a: number };
const MIST: Puff[] = [
  ...Array.from({ length: 34 }, (_, i) => ({ p: [-60 + hash(i * 2.2) * 110, -90 - hash(i * 3.3) * 190, -15 - hash(i * 4.4) * 110] as V3, r: 18 + 30 * hash(i * 5.5), a: 0.5 })),
  ...Array.from({ length: 14 }, (_, i) => ({ p: [-40 + hash(i * 6.6) * 70, 30 + hash(i * 7.7) * 45, -3 - hash(i * 8.8) * 12] as V3, r: 3 + 5 * hash(i * 9.9), a: 0.12 })),
];
const BANK: Puff[] = Array.from({ length: 30 }, (_, i) => ({ p: [-120 + hash(i * 1.3) * 220, 95 + hash(i * 2.7) * 220, WALL2_Z + 8 + hash(i * 3.9) * 70] as V3, r: 40 + 50 * hash(i * 4.1), a: 0.85 }));
export const Puffs: React.FC<{ B: Basis; L: Light; list: Puff[]; t: number; a?: number; drift?: number }> = ({ B, L, list, t, a = 1, drift = 0.02 }) => (
  <g>
    {list.map((m, i) => {
      const c = proj(B, [m.p[0] + drift * t * (0.5 + hash(i)), m.p[1], m.p[2]]);
      if (!c) return null;
      const r = m.r * c[2];
      if (r < 6 || r > 4000 || !onScreen(c, r)) return null;
      return <ellipse key={i} cx={c[0]} cy={c[1]} rx={r} ry={r * 0.42} fill={mix(L.fog, "#e8ecf2", 0.35 + 0.2 * L.gold)} opacity={m.a * a} filter="url(#ch-b40)" />;
    })}
  </g>
);

// ================================================================= the summit plateau, the second cliff
const Plateau: React.FC<{ B: Basis; L: Light }> = ({ B, L }) => {
  const xs = Array.from({ length: 41 }, (_, i) => -40 + i * 2);
  const edge = xs.map((x) => [x, rimY(x), wz(x)] as V3);
  const back = xs.slice().reverse().map((x) => [x, SUMMIT + 0.2, wz(x) + 60] as V3);
  const d = polyD(B, [...edge, ...back], 400);
  const rim = lineD(B, edge);
  const c = proj(B, [0, SUMMIT, 1]);
  const s = c?.[2] ?? 10;
  return (
    <g>
      {d && <path d={d} fill={mix(L.ledgeTop, "#5d6150", 0.25)} />}
      {/* the back of the plateau fades into the cloud bank */}
      {rim && <path d={rim} stroke={L.rockHi} strokeWidth={Math.max(1, 0.03 * s)} fill="none" opacity={0.9} />}
    </g>
  );
};
/** the taller cliff behind the summit (revealed at the loop): a face at z = WALL2_Z rising into clouds */
const W2_CLOUD: Puff[] = Array.from({ length: 22 }, (_, i) => ({ p: [-30 + hash(i * 4.3) * 50, 100 + hash(i * 6.1) * 70 + i * 3, WALL2_Z - 1 - hash(i * 7.9) * 4] as V3, r: 5 + 8 * hash(i * 2.9), a: 0.5 }));
const Wall2: React.FC<{ B: Basis; L: Light; a: number; t: number }> = ({ B, L, a, t }) => {
  if (a < 0.01) return null;
  const W2 = (y: number) => 14 - (y - SUMMIT) * 0.02;
  const base = polyD(B, [[-W2(SUMMIT) - 4, SUMMIT, WALL2_Z], [W2(SUMMIT), SUMMIT, WALL2_Z], [W2(600), 600, WALL2_Z], [-W2(600) - 4, 600, WALL2_Z]], 400);
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 40; i++) {
    const cr = jag(i + 900, -30 + hash(i * 2.1) * 60, 74 + hash(i * 3.7) * 120, 9, 1 + 2.5 * hash(i), 0.4).map(([x, y]) => [x, Math.max(SUMMIT, y), WALL2_Z - 0.01] as V3);
    const d = lineD(B, cr);
    if (d) out.push(<path key={`c${i}`} d={d} stroke={mix(L.rockLo, "#000", 0.5)} strokeWidth={3} fill="none" opacity={0.7} />);
  }
  return (
    <g opacity={a}>
      {base && <path d={base} fill={L.rock} />}
      {base && <clipPath id="ch-w2clip"><path d={base} /></clipPath>}
      <g clipPath="url(#ch-w2clip)"><Cells B={B} L={L} z0={WALL2_Z} YL={SUMMIT} YH={600} seed={37.3} /></g>
      {(() => { const e = lineD(B, Array.from({ length: 30 }, (_, i) => { const y = SUMMIT + i * 18; return [W2(y), y, WALL2_Z] as V3; })), e2 = lineD(B, Array.from({ length: 30 }, (_, i) => { const y = SUMMIT + i * 18; return [-W2(y) - 4, y, WALL2_Z] as V3; })); return <g>{e && <path d={e} stroke={L.rockHi} strokeWidth={4} fill="none" opacity={0.6} />}{e2 && <path d={e2} stroke={L.rockHi} strokeWidth={4} fill="none" opacity={0.6} />}</g>; })()}
      {out}
      <Puffs B={B} L={L} list={W2_CLOUD} t={t} drift={0.01} />
    </g>
  );
};

// ================================================================= props on the summit
const FlagP: React.FC<{ B: Basis; L: Light; t: number }> = ({ B, L, t }) => {
  const base: V3 = [FLAG.x, SUMMIT, FLAG.z], top: V3 = [FLAG.x, SUMMIT + 3.2, FLAG.z];
  const pb = proj(B, base), pt = proj(B, top);
  if (!pb || !pt || !onScreen(pb, 600)) return null;
  const s = pb[2];
  const cloth: V3[] = [];
  for (let i = 0; i <= 8; i++) { const u = i / 8; cloth.push([FLAG.x + 1.3 * u, SUMMIT + 3.15 - 0.05 * u + 0.12 * Math.sin(t * 0.35 - u * 4) * u, FLAG.z - 0.25 * Math.sin(t * 0.2 - u * 3) * u]); }
  for (let i = 8; i >= 0; i--) { const u = i / 8; cloth.push([FLAG.x + 1.3 * u, SUMMIT + 2.35 - 0.1 * u + 0.12 * Math.sin(t * 0.35 - u * 4 - 0.6) * u, FLAG.z - 0.25 * Math.sin(t * 0.2 - u * 3 - 0.4) * u]); }
  const d = polyD(B, cloth);
  return (
    <g>
      <path d={`M${f1(pb[0])} ${f1(pb[1])}L${f1(pt[0])} ${f1(pt[1])}`} stroke="#1a1a1d" strokeWidth={Math.max(1.5, 0.07 * s)} />
      <path d={`M${f1(pb[0])} ${f1(pb[1])}L${f1(pt[0])} ${f1(pt[1])}`} stroke="#c9c9ce" strokeWidth={Math.max(0.8, 0.035 * s)} />
      {d && <path d={d} fill={mix("#e9e7e1", L.rockHi, 0.2)} stroke="#111" strokeWidth={Math.max(0.8, 0.012 * s)} strokeLinejoin="round" />}
      <circle cx={pt[0]} cy={pt[1]} r={Math.max(1.5, 0.06 * s)} fill={GOLD} />
    </g>
  );
};
/** the trophy's stone block */
export const Pedestal: React.FC<{ B: Basis; L: Light }> = ({ B, L }) => {
  const x = TROPHY0.x, z = TROPHY0.z, h = 0.55, w = 0.32;
  const front = polyD(B, [[x - w, SUMMIT, z - w], [x + w, SUMMIT, z - w], [x + w, SUMMIT + h, z - w], [x - w, SUMMIT + h, z - w]]);
  const top = polyD(B, [[x - w, SUMMIT + h, z - w], [x + w, SUMMIT + h, z - w], [x + w, SUMMIT + h, z + w], [x - w, SUMMIT + h, z + w]]);
  return <g>{front && <path d={front} fill={mix(L.rock, L.rockLo, 0.2)} stroke="#000" strokeWidth={1} />}{top && <path d={top} fill={L.rockHi} />}</g>;
};
/** a winch on the summit with its boom out over the edge (the line hangs from the boom tip) */
export const boomTip = (x: number): V3 => [x, SUMMIT + 1.05, ROPE.z];
export const Winch: React.FC<{ B: Basis; L: Light; x: number; crank: number; broken?: number }> = ({ B, L, x, crank, broken = 0 }) => {
  const c = proj(B, [x, SUMMIT + 0.5, 1.2]);
  if (!c || !onScreen(c, 500)) return null;
  const s = c[2], out: React.ReactNode[] = [];
  const L2 = (a: V3, b: V3, w: number, col: string) => { const d = lineD(B, [a, b]); if (d) out.push(<path key={out.length} d={d} stroke={col} strokeWidth={Math.max(1, w * s)} strokeLinecap="round" fill="none" />); };
  const zB = 1.2;
  // the frame: two A-legs, the drum, the boom (a steel arm out over the edge), the crank
  L2([x - 0.35, SUMMIT, zB + 0.4], [x - 0.35, SUMMIT + 0.7, zB], 0.07, "#141416");
  L2([x + 0.35, SUMMIT, zB + 0.4], [x + 0.35, SUMMIT + 0.7, zB], 0.07, "#141416");
  L2([x - 0.35, SUMMIT, zB - 0.4], [x - 0.35, SUMMIT + 0.7, zB], 0.07, "#141416");
  L2([x + 0.35, SUMMIT, zB - 0.4], [x + 0.35, SUMMIT + 0.7, zB], 0.07, "#141416");
  L2([x - 0.38, SUMMIT + 0.7, zB], [x + 0.38, SUMMIT + 0.7, zB], 0.22, "#2a2a2e");
  L2([x - 0.38, SUMMIT + 0.7, zB], [x + 0.38, SUMMIT + 0.7, zB], 0.1, mix("#8d8f96", L.rockHi, 0.3));
  L2([x, SUMMIT + 0.7, zB], boomTip(x), 0.09, "#1d1d20");
  L2([x, SUMMIT + 0.7, zB], boomTip(x), 0.04, "#b9bbc2");
  L2([x, SUMMIT, zB - 0.6], [x, SUMMIT + 0.95, ROPE.z * 0.55], 0.06, "#1d1d20");
  const a = crank + broken * 0, hx = x + 0.45, cr: V3 = [hx + 0.0, SUMMIT + 0.7 + 0.28 * Math.sin(a), zB + 0.28 * Math.cos(a)];
  L2([x + 0.38, SUMMIT + 0.7, zB], [hx, SUMMIT + 0.7, zB], 0.05, "#111");
  L2([hx, SUMMIT + 0.7, zB], cr, 0.05, "#111");
  L2(cr, [cr[0] + 0.15, cr[1], cr[2]], 0.06, "#d0d0d4");
  return <g>{out}</g>;
};

// ================================================================= the whole static world
export type WorldOpts = { wall2: number; bank: number };
export const World: React.FC<{ B: Basis; L: Light; t: number; o: WorldOpts; mid?: React.ReactNode }> = ({ B, L, t, o, mid }) => {
  const base: React.ReactNode[] = [];
  // the base face: vertical strips (so the amphitheatre curve shows), fogged with distance
  for (let k = 0; k < 48; k++) {
    const x0 = WX0 + (k * (WX1 - WX0)) / 48, x1 = WX0 + ((k + 1) * (WX1 - WX0)) / 48;
    const xs = [x0, (x0 + x1) / 2, x1];
    const d = polyD(B, [...xs.map((x) => [x, rimY(x), wz(x)] as V3), ...xs.slice().reverse().map((x) => [x, FLOOR, wz(x)] as V3)], 400);
    if (!d) continue;
    const dd = Math.hypot((x0 + x1) / 2 - B.p[0], clamp(B.p[1], FLOOR, SUMMIT) - B.p[1], wz((x0 + x1) / 2) - B.p[2]);
    base.push(<path key={k} d={d} fill={mix(L.rock, L.fog, fogK(dd, L) * 0.8)} />);
  }
  return (
    <g>
      <Sky B={B} L={L} />
      <Sun B={B} L={L} />
      <Peaks B={B} L={L} />
      <Wall2 B={B} L={L} a={o.wall2} t={t} />
      <Puffs B={B} L={L} list={BANK} t={t} a={o.bank} drift={0.03} />
      <Plateau B={B} L={L} />
      <FlagP B={B} L={L} t={t} />
      <g>{base}</g>
      <Cells B={B} L={L} />
      <CracksP B={B} L={L} />
      {/* the face goes darker toward the bottom (less sky light reaches it) */}
      {LEDGES.map((l, i) => <LedgeP key={i} B={B} L={L} l={l} mud={l.seed === 4} />)}
      {mid}
      <Valley B={B} L={L} />
      <Puffs B={B} L={L} list={MIST} t={t} />
    </g>
  );
};
export { CORNICE };
