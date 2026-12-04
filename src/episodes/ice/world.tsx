// The set around the ice: the blue-hour sky (stars, a faint moon) that warms into a golden dawn after the drop, a ring of
// pine forest round the lake (far silhouettes + near snowy pines as billboards), the snowy bank with its shadowed edge, the
// checkered finish flag, the coil of rope at its foot, and the falling snow (three parallax layers on the snow clock).
import React from "react";
import { V, clamp, hash, lerp } from "../../kit/core";
import { Basis, SP, V3, horizonY, polyD, proj, projDir } from "./cam";
import { BANK_Y, dawn, lapse, mix, sm, snowT } from "./tl";

export const SUN = { az: -78, el: 3 } as const;
export const MOON = { az: -38, el: 24 } as const;

// ================================================================= sky
const STARS = Array.from({ length: 90 }, (_, i) => ({ az: hash(i * 3.7) * 360, el: 12 + 60 * hash(i * 5.3), r: 0.7 + 1.6 * hash(i * 7.1) ** 3 }));
export const Sky: React.FC<{ B: Basis; t: number }> = ({ B, t }) => {
  const hy = horizonY(B);
  if (hy < 0) return null;
  const dw = dawn(t), dk = lapse(t) * 0.18;
  const c = (blue: string, gold: string) => mix(mix(blue, gold, dw), "#000000", dk);
  const top = c("#07112a", "#22345e"), mid = c("#17305a", "#5d73a6"), low = c("#4f6f99", "#c99a86"), hor = c("#93a9c4", "#f6bd7a");
  const H = Math.min(1920, hy);
  const moon = projDir(B, MOON.az, MOON.el), sun = projDir(B, SUN.az, SUN.el + 6 * sm(660, 800, t));
  return (
    <g>
      <defs>
        <linearGradient id="ic-sky" gradientUnits="userSpaceOnUse" x1={0} y1={Math.min(0, hy - 1400)} x2={0} y2={hy}>
          <stop offset="0" stopColor={top} /><stop offset="0.55" stopColor={mid} /><stop offset="0.86" stopColor={low} /><stop offset="1" stopColor={hor} />
        </linearGradient>
        <radialGradient id="ic-sunglow"><stop offset="0" stopColor="#fff2cc" stopOpacity={1} /><stop offset="0.2" stopColor="#ffcf7a" stopOpacity={0.75} /><stop offset="0.55" stopColor="#ff9f55" stopOpacity={0.25} /><stop offset="1" stopColor="#ff9f55" stopOpacity={0} /></radialGradient>
        <radialGradient id="ic-moonglow"><stop offset="0" stopColor="#eaf2ff" stopOpacity={0.5} /><stop offset="1" stopColor="#eaf2ff" stopOpacity={0} /></radialGradient>
      </defs>
      <rect x={-10} y={-10} width={1100} height={H + 12} fill="url(#ic-sky)" />
      {dw < 0.95 && STARS.map((s, i) => { const p = projDir(B, s.az, s.el); if (!p || p[1] > hy - 60 || p[1] < -5) return null; const tw = 0.6 + 0.4 * Math.sin(t * 0.13 + i * 2.1); return <circle key={i} cx={p[0]} cy={p[1]} r={s.r} fill="#ffffff" opacity={(1 - dw) * 0.55 * tw * clamp((hy - p[1]) / 500)} />; })}
      {moon && moon[1] < hy && (
        <g opacity={1 - dw}>
          <circle cx={moon[0]} cy={moon[1]} r={150} fill="url(#ic-moonglow)" />
          <circle cx={moon[0]} cy={moon[1]} r={24} fill="#eef3fb" opacity={0.92} />
          <circle cx={moon[0] - 6} cy={moon[1] - 4} r={5} fill="#c9d3e2" opacity={0.6} /><circle cx={moon[0] + 7} cy={moon[1] + 6} r={3.5} fill="#c9d3e2" opacity={0.55} />
        </g>
      )}
      {sun && dw > 0.02 && (
        <g opacity={dw}>
          <circle cx={sun[0]} cy={sun[1]} r={700} fill="url(#ic-sunglow)" opacity={0.75} />
          <circle cx={sun[0]} cy={sun[1]} r={46} fill="#fff4d6" />
        </g>
      )}
    </g>
  );
};

// ================================================================= the forest
/** the shoreline (the bank's foot) */
export const shoreX = (z: number) => 0.15 * Math.sin(z * 0.9) + 0.1 * Math.sin(z * 2.3 + 1);
type Line3 = { a: [number, number]; b: [number, number]; step: number; seed: number; hTip: [number, number]; base: number; tone: number };
const RING: Line3[] = [
  { a: [-430, -170], b: [-430, 440], step: 3.5, seed: 1, hTip: [12, 22], base: 0, tone: 0.65 },
  { a: [-430, 440], b: [60, 440], step: 3.5, seed: 2, hTip: [12, 22], base: 0, tone: 0.65 },
  { a: [60, -170], b: [-430, -170], step: 3.5, seed: 3, hTip: [12, 22], base: 0, tone: 0.65 },
  { a: [48, -170], b: [48, 440], step: 2.4, seed: 4, hTip: [12, 20], base: BANK_Y, tone: 0.2 },
  { a: [5, -170], b: [5, -44], step: 2.2, seed: 5, hTip: [9, 16], base: BANK_Y, tone: 0.15 },
  { a: [5, 74], b: [5, 440], step: 2.2, seed: 6, hTip: [9, 16], base: BANK_Y, tone: 0.15 },
];
const ringPolys = RING.map((L) => {
  const dx = L.b[0] - L.a[0], dz = L.b[1] - L.a[1], len = Math.hypot(dx, dz), n = Math.floor(len / L.step);
  const chunks: V3[][] = [];
  for (let c0 = 0; c0 < n; c0 += 24) {
    const base: V3[] = [], tops: V3[] = [];
    for (let k = c0; k <= Math.min(n, c0 + 24); k++) {
      const u = k / n, x = L.a[0] + dx * u, z = L.a[1] + dz * u;
      const tip = k % 2 === 0, h = tip ? lerp(L.hTip[0], L.hTip[1], hash(L.seed * 31 + k * 1.7)) : 0.45 * lerp(L.hTip[0], L.hTip[1], hash(L.seed * 17 + k * 2.3));
      base.push([x, L.base, z]); tops.push([x, L.base + h, z]);
    }
    chunks.push([...base, ...tops.reverse()]);
  }
  return { L, chunks };
});
export const FarForest: React.FC<{ B: Basis; t: number }> = ({ B, t }) => {
  if (B.pitch > 70) return null;
  const dw = dawn(t);
  return (
    <g>
      {ringPolys.map(({ L, chunks }, i) => {
        const col = mix(mix("#0b1726", "#2f4361", L.tone), mix("#1a1622", "#5a4a5a", L.tone), dw);
        return chunks.map((ch, j) => { const d = polyD(B, ch, 3000); return d ? <path key={`${i}_${j}`} d={d} fill={col} /> : null; });
      })}
    </g>
  );
};
// near pines on the bank (billboards, sorted with the figures)
export type Tree = { x: number; z: number; h: number; seed: number };
export const TREES: Tree[] = (() => {
  const out: Tree[] = [];
  for (let i = 0; i < 14; i++) for (let j = 0; j < 34; j++) {
    const s = i * 41 + j * 7;
    if (hash(s * 1.3) < 0.22) continue;
    const x = 3.2 + i * 3.2 + (hash(s * 2.1) - 0.5) * 2.4, z = -42 + j * 3.4 + (hash(s * 3.7) - 0.5) * 2.6;
    // leave the finish area open (flag, rope, the rescue)
    if (x < 6 && z > 4 && z < 16) continue;
    out.push({ x, z, h: 6 + 9 * hash(s * 5.9) + i * 0.25, seed: s });
  }
  return out;
})();
const pineCache = new Map<number, { dark: string; snow: string; trunk: string }>();
const pineD = (tr: Tree) => {
  const c = pineCache.get(tr.seed);
  if (c) return c;
  const h = tr.h, n = 7, dark: string[] = [], snow: string[] = [];
  for (let i = 0; i < n; i++) {
    const yt = -h + i * h * 0.115, yb = yt + h * 0.24 + i * h * 0.012, w = h * (0.05 + i * 0.034) * (0.9 + 0.2 * hash(tr.seed + i));
    const j1 = h * 0.02 * hash(tr.seed * 3 + i), j2 = h * 0.025 * hash(tr.seed * 5 + i);
    dark.push(`M0 ${yt.toFixed(2)}L${(w * 0.55).toFixed(2)} ${(yb - h * 0.05).toFixed(2)}L${(w * 0.45).toFixed(2)} ${(yb - h * 0.04).toFixed(2)}L${w.toFixed(2)} ${(yb + j1).toFixed(2)}L${(w * 0.3).toFixed(2)} ${(yb - h * 0.01).toFixed(2)}L0 ${(yb + j2).toFixed(2)}L${(-w * 0.35).toFixed(2)} ${(yb - h * 0.012).toFixed(2)}L${(-w).toFixed(2)} ${(yb + j2).toFixed(2)}L${(-w * 0.5).toFixed(2)} ${(yb - h * 0.045).toFixed(2)}L${(-w * 0.6).toFixed(2)} ${(yb - h * 0.05).toFixed(2)}Z`);
    const sy = yt + (yb - yt) * 0.42;
    snow.push(`M0 ${(yt + h * 0.01).toFixed(2)}L${(w * 0.62).toFixed(2)} ${(sy + h * 0.03).toFixed(2)}L${(w * 0.25).toFixed(2)} ${(sy + h * 0.005).toFixed(2)}L${(-w * 0.15).toFixed(2)} ${(sy + h * 0.025).toFixed(2)}L${(-w * 0.7).toFixed(2)} ${(sy + h * 0.035).toFixed(2)}Z`);
  }
  const tw = h * 0.022;
  const r = { dark: dark.join(""), snow: snow.join(""), trunk: `M${-tw} 0L${-tw * 0.7} ${-h * 0.2}L${tw * 0.7} ${-h * 0.2}L${tw} 0Z` };
  pineCache.set(tr.seed, r);
  return r;
};
export type Bill = { dz: number; node: React.ReactNode };
export const treeBills = (B: Basis, t: number): Bill[] => {
  const out: Bill[] = [], dw = dawn(t), top = B.pitch > 70;
  const dark = mix("#0a171c", "#1d1a1c", dw * 0.5), snowC = mix("#c4d4e4", "#e9cfb4", dw * 0.7), trunkC = "#1b1512";
  for (const tr of TREES) {
    const s = proj(B, [tr.x, BANK_Y, tr.z]);
    if (!s) continue;
    const k = s[2];
    if (top) {
      if (s[0] < -200 || s[0] > 1280 || s[1] < -200 || s[1] > 2120) continue;
      const r = tr.h * 0.22 * k;
      if (r < 1.5) continue;
      const pts = Array.from({ length: 16 }, (_, q) => { const a = (q / 16) * Math.PI * 2, rr = q % 2 ? r * 0.62 : r; return `${(s[0] + Math.cos(a) * rr).toFixed(1)} ${(s[1] + Math.sin(a) * rr).toFixed(1)}`; });
      out.push({ dz: B.F / k, node: <g key={`t${tr.seed}`}><path d={"M" + pts.join("L") + "Z"} fill={dark} /><circle cx={s[0] - r * 0.15} cy={s[1] - r * 0.15} r={r * 0.45} fill={snowC} opacity={0.75} /></g> });
      continue;
    }
    if (B.F / k < 4) continue;
    const hp = tr.h * k;
    if (hp < 8 || s[0] < -tr.h * 0.5 * k || s[0] > 1080 + tr.h * 0.5 * k || s[1] < 0 || s[1] - hp > 1920) continue;
    const p = pineD(tr), haze = clamp((B.F / k - 30) / 220) * 0.55;
    out.push({
      dz: B.F / k,
      node: (
        <g key={`t${tr.seed}`} transform={`translate(${s[0].toFixed(1)} ${s[1].toFixed(1)}) scale(${k.toFixed(3)})`}>
          <path d={p.trunk} fill={trunkC} />
          <path d={p.dark} fill={mix(dark, "#3a4d66", haze)} />
          <path d={p.snow} fill={mix(snowC, "#6f86a3", haze)} opacity={0.92} />
        </g>
      ),
    });
  }
  return out;
};

// ================================================================= the bank
export const Bank: React.FC<{ B: Basis; t: number }> = ({ B, t }) => {
  const dw = dawn(t), hy = Math.max(0, horizonY(B));
  const near = B.p[2], z0 = near - 70, z1 = near + 90;
  const foot: V3[] = [], lip: V3[] = [];
  for (let z = z0; z <= z1; z += 0.5) { const x = shoreX(z); foot.push([x - 0.05, 0.0, z]); lip.push([x + 0.3, BANK_Y, z]); }
  const land: V3[] = [[shoreX(z0) + 0.3, BANK_Y, -400], ...lip, [shoreX(z1) + 0.3, BANK_Y, 600], [400, BANK_Y, 600], [400, BANK_Y, -400]];
  const landD = polyD(B, land, 4000), faceD = polyD(B, [...foot, ...[...lip].reverse()], 4000);
  const snowNear = mix("#b6c7da", "#b9b4c4", dw * 0.8), snowFar = mix("#71889f", "#d8a98a", dw * 0.7);
  // a few soft drifts on the bank
  const drifts: React.ReactNode[] = [];
  for (let i = 0; i < 26; i++) {
    const x = 1 + 30 * hash(i * 3.1) ** 1.6, z = z0 + (z1 - z0) * hash(i * 7.3), r = 0.6 + 2.2 * hash(i * 5.5);
    const pts: V3[] = Array.from({ length: 9 }, (_, q) => { const a = (q / 9) * Math.PI * 2; return [x + Math.cos(a) * r * 1.8, BANK_Y + 0.005, z + Math.sin(a) * r * (0.7 + 0.4 * hash(i + q))]; });
    const d = polyD(B, pts);
    if (d) drifts.push(<path key={i} d={d} fill={hash(i * 9.1) > 0.5 ? "#ffffff" : "#5d7690"} opacity={0.14} />);
  }
  return (
    <g>
      <defs>
        <linearGradient id="ic-land" gradientUnits="userSpaceOnUse" x1={0} y1={hy} x2={0} y2={1920}><stop offset="0" stopColor={snowFar} /><stop offset="0.35" stopColor={mix(snowFar, snowNear, 0.6)} /><stop offset="1" stopColor={snowNear} /></linearGradient>
      </defs>
      {landD && <path d={landD} fill={B.pitch > 70 ? snowNear : "url(#ic-land)"} />}
      {drifts}
      {faceD && <path d={faceD} fill={mix("#4f6480", "#9a7a6a", dw * 0.6)} />}
      {faceD && <path d={polyD(B, lip.map((p) => [p[0] + 0.02, p[1] + 0.002, p[2]] as V3).concat(lip.map((p) => [p[0] + 0.12, p[1] + 0.002, p[2]] as V3).reverse()), 4000)} fill={mix("#e6eef7", "#fff0d8", dw)} opacity={0.8} />}
    </g>
  );
};

// ================================================================= the finish flag + the rope coil
export const FLAG = { x: 1.9, z: 9.9, h: 2.7 } as const;
export const COIL = { x: 1.55, z: 9.45 } as const;
export const flagBill = (B: Basis, t: number): Bill | null => {
  const base = proj(B, [FLAG.x, BANK_Y, FLAG.z]), topP = proj(B, [FLAG.x, BANK_Y + FLAG.h, FLAG.z]);
  if (!base || !topP) return null;
  const k = base[2], W = 0.95, Hh = 0.62, nx = 8, ny = 5;
  const pt = (u: number, v: number): V3 => {
    const wave = Math.sin(t * 0.22 - u * 5.5) * 0.09 * u + Math.sin(t * 0.13 - u * 3) * 0.04 * u;
    return [FLAG.x + u * W * (1 - 0.04 * Math.abs(wave) * 8), BANK_Y + FLAG.h - 0.04 - v * Hh - u * 0.05 + wave * 0.3, FLAG.z + wave];
  };
  const quads: React.ReactNode[] = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const d = polyD(B, [pt(i / nx, j / ny), pt((i + 1) / nx, j / ny), pt((i + 1) / nx, (j + 1) / ny), pt(i / nx, (j + 1) / ny)], 600);
    if (!d) continue;
    const shade = 0.82 + 0.18 * Math.sin(t * 0.22 - (i / nx) * 5.5 + 1);
    quads.push(<path key={`${i}_${j}`} d={d} fill={(i + j) % 2 ? mix("#101012", "#000000", 0) : mix("#f2f2ee", "#8b8b8b", 1 - shade)} stroke={(i + j) % 2 ? "#101012" : "#d8d8d4"} strokeWidth={0.6} />);
  }
  return {
    dz: B.F / k,
    node: (
      <g key="flag">
        <line x1={base[0]} y1={base[1]} x2={topP[0]} y2={topP[1]} stroke="#2a2a2c" strokeWidth={Math.max(2, 0.05 * k)} strokeLinecap="round" />
        <line x1={base[0]} y1={base[1]} x2={topP[0]} y2={topP[1]} stroke="#b9bcc2" strokeWidth={Math.max(0.8, 0.018 * k)} strokeLinecap="round" opacity={0.7} />
        <circle cx={topP[0]} cy={topP[1]} r={Math.max(2, 0.04 * k)} fill="#d8d8d8" />
        {quads}
      </g>
    ),
  };
};
/** the coil of rope at the flag's foot (drawn until he picks it up) */
export const coilBill = (B: Basis, t: number, picked: boolean): Bill | null => {
  if (picked) return null;
  const s = proj(B, [COIL.x, BANK_Y, COIL.z]);
  if (!s) return null;
  const rings: React.ReactNode[] = [];
  for (let q = 0; q < 4; q++) {
    const pts: V3[] = Array.from({ length: 18 }, (_, k) => { const a = (k / 18) * Math.PI * 2; return [COIL.x + Math.cos(a) * (0.22 - q * 0.02), BANK_Y + 0.02 + q * 0.025, COIL.z + Math.sin(a) * (0.22 - q * 0.02)]; });
    const d = polyD(B, pts, 300);
    if (d) rings.push(<path key={q} d={d} fill="none" stroke={q % 2 ? "#b9a684" : "#d8c7a2"} strokeWidth={Math.max(1.2, 0.03 * s[2])} />);
  }
  return { dz: B.F / s[2], node: <g key="coil">{rings}</g> };
};

// ================================================================= falling snow (screen space)
const FLAKES = [0, 1, 2].flatMap((L) => Array.from({ length: [110, 55, 14][L] }, (_, i) => ({ L, x: hash(i * 3.3 + L * 100) * 1180, y: hash(i * 7.9 + L * 50) * 2020, ph: hash(i * 2.1 + L) * 6.28, s: hash(i * 5.7 + L * 9) })));
export const Snowfall: React.FC<{ t: number; a?: number }> = ({ t, a = 1 }) => {
  const T = snowT(t);
  const sp = [1.3, 2.4, 4.2], wind = [0.35, 0.6, 1.0], r = [1.6, 2.8, 6.5], op = [0.5, 0.7, 0.55];
  return (
    <g opacity={a}>
      {FLAKES.map((f, i) => {
        const x = ((f.x + wind[f.L] * T + 22 * Math.sin(T * 0.03 + f.ph)) % 1180 + 1180) % 1180 - 50;
        const y = ((f.y + sp[f.L] * (0.7 + 0.6 * f.s) * T) % 2020 + 2020) % 2020 - 50;
        return <circle key={i} cx={x} cy={y} r={r[f.L] * (0.6 + 0.6 * f.s)} fill="#f2f6fb" opacity={op[f.L]} filter={f.L === 2 ? "url(#yc-b4)" : undefined} />;
      })}
    </g>
  );
};
export type { SP, V };
