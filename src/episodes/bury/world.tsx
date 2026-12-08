// THEY TRIED TO BURY HIM. WORLD agent. A night field in 2.5D with a CUTAWAY: the grass surface (a perspective strip from the
// horizon HZ down to the front lip at GROUND_Y) and the soil section below it (strata, stones, old roots) down to ~2300.
// The PIT is a hole in the section; its settled fill rises one layer per LOADS frame and heaps into the MOUND above the lip,
// stamped flat 195-230. Buried clumps (with their dark words) are drawn here once landed (BURIED). Underground time-lapse
// 255-330: rain/frost/rain on the surface, gold roots from the seed (SEED_AT) wrap the clumps and turn them gold. 330-360 the
// mound top cracks (hand by CAST). 380-440 the gold TREE bursts up beside the hill top and lifts the R.I.P. sign into a branch.
// Colour = meaning: GOLD only for the roots, the gold clumps, the tree and its light. Pure function of t.
import React from "react";
import { clamp, ease, hash, lerp, noise1 } from "../../kit/core";
import { GOLD, GROUND_Y, LOADS, PIT, T, TREE, cam, u, w2s } from "./tl";

const TAU = Math.PI * 2;
const f1 = (n: number) => n.toFixed(1);
type Pt = [number, number];
const pts = (p: Pt[]) => p.map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ");
const pathOf = (p: Pt[]) => p.map(([x, y], i) => `${i ? "L" : "M"}${f1(x)} ${f1(y)}`).join(" ");
const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mix = (a: string, b: string, k: number) => {
  const A = hex(a), B = hex(b), kk = clamp(k);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], kk))).join(",")})`;
};
/** 0 -> 1 -> 0 envelope over [a,b] with f-frame fades */
const env = (t: number, a: number, b: number, f = 3) => clamp((t - a) / f) * clamp((b - t) / f);
const FONT = '"Arial Black", "Arial", sans-serif';
const GOLD_HI = "#fff0b8", GOLD_DK = "#b8862a";

// ---------------------------------------------------------------- perspective
/** horizon (world y). Ground depth q: 1 = the front lip at GROUND_Y, q -> 0 = the horizon. */
const HZ = 1135;
type VP = { x: number; y: number };
const vpAt = (t: number): VP => ({ x: cam(t).cx, y: HZ });
const prj = (vp: VP, x: number, y: number, q: number): Pt => [vp.x + (x - vp.x) * q, vp.y + (y - vp.y) * q];
const depthT = (vp: VP, q: number) => `translate(${f1(vp.x)} ${f1(vp.y)}) scale(${q.toFixed(4)}) translate(${f1(-vp.x)} ${f1(-vp.y)})`;
const Dg: React.FC<{ vp: VP; q: number; op?: number; children: React.ReactNode }> = ({ vp, q, op, children }) => (
  <g transform={depthT(vp, q)} opacity={op}>{children}</g>
);

// ---------------------------------------------------------------- the fill + mound
/** the settled fill level (world y) before load 0 and after each of the 7 loads; final = GROUND_Y - 150 (the hill top) */
const LV = [PIT.bottom, 1462, 1402, 1342, 1281, 1221, 1160, GROUND_Y - 150];
const levelAt = (t: number) => {
  let y = LV[0];
  for (let i = 0; i < LOADS.length; i++) { const a = LOADS[i][0]; y = lerp(y, LV[i + 1], ease.out(u(t, a, a + 5))); }
  return y;
};
const loadsIn = (t: number) => LOADS.filter(([f]) => t >= f).length;
const stampAt = (t: number) => ease.inOut(u(t, T.STAMP[0], T.STAMP[0] + 30));
const MX0 = 430, MX1 = 775; // mound base
const smooth = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const moundShape = (x: number, s: number) => {
  const d = (x - 590) / 175;
  const bell = Math.abs(d) >= 1 ? 0 : Math.pow(0.5 + 0.5 * Math.cos(Math.PI * d), 0.7);
  const flat = smooth(MX0, 505, x) * (1 - smooth(705, MX1, x));
  return lerp(bell, flat, s);
};
/** the top of the settled dirt at x (world y): inside the pit below the lip, the mound above it. Exported for CAST. */
export const fillTopY = (x: number, t: number) => {
  const lv = levelAt(t), s = stampAt(t), lump = (2 + 6 * (1 - s)) * noise1(x / 22, 3) + 3 * (1 - s) * noise1(x / 9, 5);
  if (lv >= GROUND_Y) return lv + lump;
  const H = GROUND_Y - lv, sh = moundShape(x, s);
  return GROUND_Y - H * sh + lump * sh;
};
/** buried clump rest centres (world): clump i is drawn here from LOADS[i][0]. Exported for CAST (the flight should end here). */
export const BURIED: Pt[] = [[585, 1494], [540, 1432], [615, 1372], [535, 1311], [622, 1251], [530, 1190], [640, 1132]];
const CLUMP_W = 84, CLUMP_H = 44;
/** where the seed is pressed into the soil beside his chest (the root origin) */
export const SEED_AT: Pt = [548, 1527];
const PIT_POLY: Pt[] = (() => {
  const p: Pt[] = [];
  for (let i = 0; i <= 12; i++) { const k = i / 12, y = lerp(GROUND_Y - 2, PIT.bottom - 14, k); p.push([lerp(PIT.x0 - 8, PIT.x0 + 8, k) + 5 * noise1(i * 1.7, 11), y]); }
  for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10); p.push([575 + Math.cos(a) * ((PIT.x1 - PIT.x0) / 2 - 8), PIT.bottom - 14 + Math.sin(a) * 18]); }
  for (let i = 12; i >= 0; i--) { const k = i / 12, y = lerp(GROUND_Y - 2, PIT.bottom - 14, k); p.push([lerp(PIT.x1 + 10, PIT.x1 - 8, k) + 5 * noise1(i * 1.3, 17), y]); }
  return p;
})();

// ---------------------------------------------------------------- roots (precomputed, pure)
const bez = (a: Pt, b: Pt, c: Pt, d: Pt, s: number): Pt => {
  const m = 1 - s;
  return [m * m * m * a[0] + 3 * m * m * s * b[0] + 3 * m * s * s * c[0] + s * s * s * d[0], m * m * m * a[1] + 3 * m * m * s * b[1] + 3 * m * s * s * c[1] + s * s * s * d[1]];
};
type Root = { p: Pt[]; L: number[]; t0: number; t1: number; w: number };
const mkRoot = (p: Pt[], t0: number, t1: number, w: number): Root => {
  const L = [0];
  for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return { p, L, t0, t1, w };
};
const partial = (r: Root, k: number): Pt[] => {
  const tot = r.L[r.L.length - 1] * clamp(k), out: Pt[] = [r.p[0]];
  for (let i = 1; i < r.p.length; i++) {
    if (r.L[i] <= tot) { out.push(r.p[i]); continue; }
    const a = (tot - r.L[i - 1]) / Math.max(1e-6, r.L[i] - r.L[i - 1]);
    out.push([lerp(r.p[i - 1][0], r.p[i][0], a), lerp(r.p[i - 1][1], r.p[i][1], a)]);
    break;
  }
  return out;
};
/** clump i: the frame its root reaches and wraps it (the word dissolves from then) */
const REACH = BURIED.map((_, i) => 286 + i * 4);
const CLUMP_ROOTS: Root[] = BURIED.map((c, i) => {
  const S = SEED_AT, side = i % 2 ? -1 : 1;
  const ex: Pt = [c[0] - side * 30, c[1] + 22];
  const p: Pt[] = [];
  for (let j = 0; j <= 22; j++) {
    const s = j / 22, q = bez(S, [S[0] + side * 60, S[1] - 30], [ex[0] + side * 50, ex[1] + 40], ex, s);
    p.push([q[0] + 5 * noise1(s * 6, i + 20) * Math.sin(Math.PI * s), q[1]]);
  }
  const a0 = Math.atan2(ex[1] - c[1], ex[0] - c[0]);
  for (let j = 1; j <= 34; j++) {
    const a = a0 - side * (j / 34) * TAU * 1.25, rr = 1 - 0.12 * (j / 34);
    p.push([c[0] + Math.cos(a) * (CLUMP_W / 2 + 6) * rr, c[1] + Math.sin(a) * (CLUMP_H / 2 + 5) * rr]);
  }
  return mkRoot(p, 268 + i * 3, REACH[i] + 14, 3.6 - i * 0.15);
});
const walk = (o: Pt, heading: number, n: number, step: number, seed: number): Pt[] => {
  const p: Pt[] = [o];
  let [x, y] = o, h = heading;
  for (let j = 0; j < n; j++) { h += 0.32 * noise1(j * 0.45, seed); x += Math.cos(h) * step; y += Math.sin(h) * step; p.push([x, y]); }
  return p;
};
const SOIL_ROOTS: Root[] = [];
[
  [Math.PI * 0.95, 30], [Math.PI * 0.75, 26], [Math.PI * 0.55, 22], [Math.PI * 0.4, 24], [Math.PI * 0.12, 30],
  [Math.PI * 1.1, 26], [-Math.PI * 0.05, 28], [Math.PI * 0.62, 34], [Math.PI * 0.85, 34],
].forEach(([h, n], i) => {
  const main = walk(SEED_AT, h, n, 13, 40 + i);
  SOIL_ROOTS.push(mkRoot(main, 280 + i * 2.5, 326, 2.4));
  [0.35, 0.6, 0.85].forEach((k, j) => {
    const o = main[Math.floor(k * (main.length - 1))], hh = h + (j % 2 ? 0.9 : -0.9) + 0.4 * noise1(i + j, 9);
    SOIL_ROOTS.push(mkRoot(walk(o, hh, 5 + Math.floor(hash(i * 7 + j) * 5), 9, 60 + i * 3 + j), 296 + i * 2 + j * 4, 330, 1.2));
  });
});
/** the tree's own root: from its base down through the hill into the network */
const TREE_ROOT = mkRoot(
  Array.from({ length: 30 }, (_, j) => { const s = j / 29, q = bez([TREE.x - 4, TREE.rootY + 14], [TREE.x - 10, 1250], [520, 1330], SEED_AT, s); return [q[0] + 6 * noise1(s * 7, 77), q[1]] as Pt; }),
  376, 400, 4.2,
);

// ---------------------------------------------------------------- the gold tree (precomputed)
type Br = { a: Pt; c: Pt; b: Pt; w: number; t0: number };
const TREE_TOP = TREE.rootY - TREE.height;
const trunkX = (f: number) => TREE.x + 16 * Math.sin(f * 3.2) - 10 * f;
const trunkPt = (f: number): Pt => [trunkX(f), lerp(TREE.rootY + 12, TREE_TOP, f)];
const trunkGrow = (t: number) => ease.out(u(t, T.TREE[0], T.TREE[0] + 44));
const BRANCHES: Br[] = (() => {
  const out: Br[] = [];
  const main: [number, number, number][] = [[0.44, 1, 300], [0.5, -1, 290], [0.6, 1, 270], [0.66, -1, 280], [0.76, 1, 230], [0.83, -1, 220], [0.92, 1, 160], [0.97, -1, 140]];
  main.forEach(([f, side, len], i) => {
    const a = trunkPt(f), ang = side * (0.95 - f * 0.45 + 0.1 * hash(i)), t0 = T.TREE[0] + 6 + f * 30;
    const b: Pt = [a[0] + Math.sin(ang) * len, a[1] - Math.cos(ang) * len];
    const c: Pt = [a[0] + Math.sin(ang) * len * 0.55, a[1] - Math.cos(ang) * len * 0.3];
    const w = lerp(16, 6, f);
    out.push({ a, c, b, w, t0 });
    [0.45, 0.75].forEach((k, j) => {
      const o = bez(a, c, c, b, k), a2 = ang + (j ? -1 : 1) * 0.6 * side, l2 = len * (0.45 - j * 0.1);
      const b2: Pt = [o[0] + Math.sin(a2) * l2, o[1] - Math.cos(a2) * l2];
      out.push({ a: o, c: [lerp(o[0], b2[0], 0.5), lerp(o[1], b2[1], 0.5) - 10], b: b2, w: w * 0.5, t0: t0 + 8 + j * 4 });
    });
  });
  return out;
})();
const LEAVES = (() => {
  const out: { x: number; y: number; r: number; a: number; tone: number; t0: number }[] = [];
  BRANCHES.forEach((br, i) => {
    for (let j = 0; j < 16; j++) {
      const k = 0.45 + 0.55 * hash(i * 13 + j), o = bez(br.a, br.c, br.c, br.b, k), rr = 62 * Math.sqrt(hash(i * 5.3 + j * 1.7));
      const an = hash(i * 3.1 + j * 7.7) * TAU;
      out.push({ x: o[0] + Math.cos(an) * rr, y: o[1] + Math.sin(an) * rr * 0.8, r: 11 + 9 * hash(i + j * 2.2), a: hash(i * 9 + j) * 180, tone: hash(i * 2 + j * 5), t0: br.t0 + 12 + 10 * hash(i * 4 + j) });
    }
  });
  return out;
})();
/** bark grooves on the trunk: start height, length (trunk fractions), side offset (x per trunk width) */
const BARK = Array.from({ length: 9 }, (_, i) => ({ f0: hash(i * 3.3) * 0.7, len: 0.08 + 0.14 * hash(i * 5.1), dx: (hash(i * 7.7) - 0.5) * 0.6 }));
/** the branch that carries the R.I.P. sign: from the trunk to the hanging point */
const SIGN_HANG: Pt = [858, 724];
const SIGN_BASE_X = 655;

// ---------------------------------------------------------------- soil section (precomputed)
const STRATA = [GROUND_Y, 1290, 1405, 1565, 1735, 1905, 2085];
const STRATA_COL = ["#26231f", "#211e1b", "#2a2622", "#1c1a18", "#24211e", "#161514", "#0f0f0f"];
const strataY = (k: number, x: number) => (k === 0 ? GROUND_Y : STRATA[k] + 16 * noise1(x / 130, k) + 6 * noise1(x / 41, k + 9));
const inPitZone = (x: number, y: number, pad = 0) => x > PIT.x0 - 30 - pad && x < PIT.x1 + 30 + pad && y < PIT.bottom + 30 + pad;
const STONES = Array.from({ length: 70 }, (_, i) => {
  const x = -380 + hash(i * 3.7) * 1900, y = 1300 + hash(i * 5.1 + 2) * 950, r = 7 + 22 * Math.pow(hash(i * 1.9), 2);
  return { x, y, r, ry: r * (0.55 + 0.3 * hash(i * 8.3)), a: (hash(i * 4.4) - 0.5) * 40, tone: hash(i * 6.6) };
}).filter((s) => !inPitZone(s.x, s.y, s.r));
const SPECKS = Array.from({ length: 420 }, (_, i) => ({ x: -400 + hash(i * 2.3 + 7) * 1950, y: GROUND_Y + 8 + hash(i * 9.1) * 1050, r: 0.8 + 2.2 * hash(i * 1.1), tone: hash(i * 4.9) }));
const OLD_ROOTS: Pt[][] = Array.from({ length: 34 }, (_, i) => {
  const x = -360 + hash(i * 11.3) * 1880;
  return walk([x, GROUND_Y + 4], Math.PI / 2 + (hash(i * 2.2) - 0.5) * 0.8, 4 + Math.floor(hash(i * 5.5) * 10), 12, 120 + i);
}).filter((p) => !p.some(([x, y]) => inPitZone(x, y, 10)));
/** the dead tree's old roots under x ~ 1000 */
const DEAD_ROOTS: Pt[][] = Array.from({ length: 7 }, (_, i) => walk([1010 + (i - 3) * 6, GROUND_Y + 2], Math.PI / 2 + (i - 3) * 0.32, 14 + i * 2, 13, 200 + i));

// ---------------------------------------------------------------- dead tree (figure plane, drawn at depth 0.82)
type Seg = { a: Pt; b: Pt; w: number };
const DEAD: Seg[] = (() => {
  const out: Seg[] = [];
  const grow = (a: Pt, ang: number, len: number, w: number, d: number, seed: number) => {
    const b: Pt = [a[0] + Math.sin(ang) * len, a[1] - Math.cos(ang) * len];
    out.push({ a, b, w });
    if (d >= 4) return;
    const n = d === 0 ? 3 : 2;
    for (let j = 0; j < n; j++) {
      const s = seed * 7 + j * 13 + d;
      grow(b, ang + (j - (n - 1) / 2) * (0.75 + 0.3 * hash(s)) + 0.2 * (hash(s + 1) - 0.5), len * (0.6 + 0.15 * hash(s + 2)), w * 0.62, d + 1, s);
    }
  };
  grow([1120, GROUND_Y], -0.08, 230, 26, 0, 3);
  return out;
})();

// ---------------------------------------------------------------- defs
export const WorldDefs: React.FC = () => (
  <defs>
    <linearGradient id="bu-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#040507" /><stop offset="0.7" stopColor="#0d0f13" /><stop offset="1" stopColor="#1f2228" /></linearGradient>
    <linearGradient id="bu-field" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a3d42" /><stop offset="1" stopColor="#15171a" /></linearGradient>
    <linearGradient id="bu-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e6ecf3" stopOpacity="0.02" /><stop offset="0.6" stopColor="#e6ecf3" stopOpacity="0.07" /><stop offset="1" stopColor="#e6ecf3" stopOpacity="0.1" /></linearGradient>
    <linearGradient id="bu-soildark" gradientUnits="userSpaceOnUse" x1="0" y1={GROUND_Y} x2="0" y2="2300"><stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset="0.15" stopColor="#000" stopOpacity="0.15" /><stop offset="1" stopColor="#000" stopOpacity="0.7" /></linearGradient>
    <linearGradient id="bu-pitwall" gradientUnits="userSpaceOnUse" x1="0" y1={GROUND_Y} x2="0" y2={PIT.bottom}><stop offset="0" stopColor="#24221f" /><stop offset="0.35" stopColor="#121110" /><stop offset="1" stopColor="#060606" /></linearGradient>
    <linearGradient id="bu-trunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={GOLD_HI} /><stop offset="0.45" stopColor={GOLD} /><stop offset="1" stopColor={GOLD_DK} /></linearGradient>
    <radialGradient id="bu-moon"><stop offset="0" stopColor="#eef2f6" stopOpacity="0.5" /><stop offset="0.3" stopColor="#dfe6ee" stopOpacity="0.14" /><stop offset="1" stopColor="#dfe6ee" stopOpacity="0" /></radialGradient>
    <radialGradient id="bu-mist"><stop offset="0" stopColor="#d6dbe1" stopOpacity="0.16" /><stop offset="1" stopColor="#d6dbe1" stopOpacity="0" /></radialGradient>
    <radialGradient id="bu-pool"><stop offset="0" stopColor="#e9eef3" stopOpacity="0.16" /><stop offset="1" stopColor="#e9eef3" stopOpacity="0" /></radialGradient>
    <radialGradient id="bu-gold"><stop offset="0" stopColor={GOLD} stopOpacity="0.55" /><stop offset="0.4" stopColor={GOLD} stopOpacity="0.18" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></radialGradient>
    <radialGradient id="bu-goldsoft"><stop offset="0" stopColor={GOLD} stopOpacity="0.3" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></radialGradient>
    <radialGradient id="bu-vig" cx="0.5" cy="0.5" r="0.72"><stop offset="0.5" stopColor="#000" stopOpacity="0" /><stop offset="0.82" stopColor="#000" stopOpacity="0.4" /><stop offset="1" stopColor="#000" stopOpacity="0.78" /></radialGradient>
    <filter id="bu-blur6" x="-0.5" y="-0.5" width="2" height="2"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="bu-blur14" x="-0.5" y="-0.5" width="2" height="2"><feGaussianBlur stdDeviation="14" /></filter>
    <clipPath id="bu-pitclip"><polygon points={pts(PIT_POLY)} /></clipPath>
  </defs>
);

// ---------------------------------------------------------------- weather / time-lapse
const rainAt = (t: number) => env(t, T.LAPSE[0], 281, 3) + env(t, 304, T.LAPSE[1] + 2, 3);
const frostAt = (t: number) => env(t, 279, 306, 4);
/** day/night sweep of the time-lapse: 0 night .. 1 grey day */
const dayAt01 = (t: number) => (t < T.LAPSE[0] || t > T.LAPSE[1] ? 0 : env(t, T.LAPSE[0], T.LAPSE[1], 4) * Math.pow(0.5 + 0.5 * Math.sin(((t - T.LAPSE[0]) / 7.5) * TAU - Math.PI / 2), 1.5));
const treeGlow = (t: number) => ease.inOut(u(t, 372, 430));

// ---------------------------------------------------------------- pieces
const Sky: React.FC<{ t: number }> = ({ t }) => {
  const c = cam(t), px = (c.cx - 600) * 0.85, py = (c.cy - 1200) * 0.7, day = dayAt01(t), g = treeGlow(t);
  return (
    <g>
      <rect x={-900} y={-900} width={3000} height={HZ + 60 + 900} fill="url(#bu-sky)" />
      <g transform={`translate(${f1(px)} ${f1(py)})`}>
        {Array.from({ length: 90 }, (_, i) => {
          const x = -300 + hash(i * 3.3) * 1700, y = -300 + hash(i * 7.9) * 1350, tw = 0.5 + 0.5 * Math.sin(t * 0.2 + i * 1.7);
          return <circle key={i} cx={x} cy={y} r={0.8 + 1.4 * hash(i * 2.1)} fill="#e9edf2" opacity={(0.2 + 0.5 * hash(i * 5.7)) * (0.6 + 0.4 * tw) * (1 - day)} />;
        })}
        <circle cx={250} cy={560} r={190} fill="url(#bu-moon)" opacity={1 - 0.6 * day} />
        <circle cx={250} cy={560} r={36} fill="#e8ecf0" opacity={0.92 - 0.5 * day} />
        <circle cx={262} cy={552} r={8} fill="#c9ced5" opacity={0.5} /><circle cx={238} cy={572} r={5} fill="#c9ced5" opacity={0.45} />
      </g>
      <rect x={-900} y={-900} width={3000} height={HZ + 60 + 900} fill="#8d939b" opacity={0.42 * day} />
      {g > 0 && <ellipse cx={700} cy={640} rx={1100} ry={900} fill="url(#bu-goldsoft)" opacity={0.4 * g} />}
    </g>
  );
};

const FarHills: React.FC<{ vp: VP }> = ({ vp }) => {
  const line = (seed: number, base: number, amp: number) => {
    const p: Pt[] = [[-3200, GROUND_Y + 20]];
    for (let x = -3200; x <= 4200; x += 80) p.push([x, base - amp * (0.5 + 0.5 * noise1(x / 520, seed)) - 0.3 * amp * noise1(x / 170, seed + 3)]);
    p.push([4200, GROUND_Y + 20]);
    return p;
  };
  return (
    <g>
      <Dg vp={vp} q={0.22}><polygon points={pts(line(1, GROUND_Y - 120, 520))} fill="#14161a" /></Dg>
      <Dg vp={vp} q={0.34}><polygon points={pts(line(2, GROUND_Y - 60, 300))} fill="#0e0f12" /></Dg>
      <ellipse cx={vp.x} cy={HZ + 6} rx={1500} ry={46} fill="url(#bu-mist)" />
    </g>
  );
};

const Field: React.FC<{ t: number; vp: VP }> = ({ t, vp }) => {
  const qF = 0.18, yF = prj(vp, 0, GROUND_Y, qF)[1], frost = frostAt(t), fill = clamp((PIT.bottom - levelAt(t)) / (PIT.bottom - GROUND_Y));
  const op: Pt[] = [[PIT.x0 - 8, GROUND_Y], [PIT.x1 + 10, GROUND_Y], prj(vp, PIT.x1 + 2, GROUND_Y, 0.86), prj(vp, PIT.x0, GROUND_Y, 0.86)];
  return (
    <g>
      <rect x={-1200} y={yF} width={3600} height={GROUND_Y - yF + 1} fill="url(#bu-field)" />
      <ellipse cx={560} cy={GROUND_Y - 22} rx={560} ry={34} fill="url(#bu-pool)" />
      {Array.from({ length: 300 }, (_, i) => {
        const q = 0.22 + 0.78 * Math.pow(hash(i * 1.37), 0.6), x = -900 + hash(i * 4.71) * 3000;
        const [X, Y] = prj(vp, x, GROUND_Y, q), h = (5 + 9 * hash(i * 2.9)) * q, lean = (hash(i * 6.1) - 0.5) * 6 * q + 1.5 * q * Math.sin(t * 0.07 + i);
        if (q > 0.84 && X > MX0 - 10 && X < MX1 + 10) return null;
        return <line key={i} x1={X} y1={Y} x2={X + lean} y2={Y - h} stroke={mix("#2c3035", "#7b8088", q * 0.55 + 0.2 * hash(i))} strokeWidth={0.6 + 1.4 * q} opacity={0.75} />;
      })}
      <polygon points={pts(op)} fill={mix("#050505", "#3d3731", fill)} />
      {frost > 0 && <rect x={-1200} y={yF} width={3600} height={GROUND_Y - yF + 1} fill="#dfe6ee" opacity={0.28 * frost} />}
    </g>
  );
};

const DeadTree: React.FC<{ vp: VP }> = ({ vp }) => (
  <Dg vp={vp} q={0.82}>
    {DEAD.map((s, i) => <line key={i} x1={s.a[0]} y1={s.a[1]} x2={s.b[0]} y2={s.b[1]} stroke="#101114" strokeWidth={s.w} strokeLinecap="round" />)}
    {DEAD.filter((s) => s.w > 4).map((s, i) => <line key={`r${i}`} x1={s.a[0] - s.w * 0.32} y1={s.a[1]} x2={s.b[0] - s.w * 0.32} y2={s.b[1]} stroke="#5d6269" strokeWidth={Math.max(1, s.w * 0.14)} strokeLinecap="round" opacity={0.7} />)}
    <ellipse cx={1120} cy={GROUND_Y + 2} rx={60} ry={8} fill="#000" opacity={0.5} />
  </Dg>
);

const MoonCone: React.FC = () => (
  <polygon points={pts([[120, -600], [430, -600], [1080, GROUND_Y + 400], [80, GROUND_Y + 400]])} fill="url(#bu-cone)" filter="url(#bu-blur14)" style={{ mixBlendMode: "screen" }} />
);

const Soil: React.FC<{ t: number }> = ({ t }) => {
  const band = (k: number) => {
    const p: Pt[] = [];
    for (let x = -1100; x <= 2300; x += 40) p.push([x, strataY(k, x)]);
    p.push([2300, 2600], [-1100, 2600]);
    return <polygon key={k} points={pts(p)} fill={STRATA_COL[k]} />;
  };
  const fr = frostAt(t);
  return (
    <g>
      {STRATA.map((_, k) => band(k))}
      {STRATA.slice(1).map((_, k) => {
        const p: Pt[] = [];
        for (let x = -1100; x <= 2300; x += 40) p.push([x, strataY(k + 1, x) - 1.5]);
        return <path key={`e${k}`} d={pathOf(p)} fill="none" stroke="#4a453e" strokeWidth={1.5} opacity={0.35} />;
      })}
      {SPECKS.map((s, i) => (inPitZone(s.x, s.y) ? null : <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={s.tone > 0.5 ? "#4b463f" : "#0c0b0a"} opacity={0.6} />))}
      {Array.from({ length: 160 }, (_, i) => {
        const x = -900 + hash(i * 3.9) * 2800, len = 6 + 22 * hash(i * 1.3);
        if (x > PIT.x0 - 14 && x < PIT.x1 + 16) return null;
        return <line key={`f${i}`} x1={x} y1={GROUND_Y + 2} x2={x + (hash(i * 7) - 0.5) * 6} y2={GROUND_Y + 2 + len} stroke="#3e3a34" strokeWidth={1} opacity={0.6} />;
      })}
      {OLD_ROOTS.map((p, i) => <path key={`o${i}`} d={pathOf(p)} fill="none" stroke="#3b3731" strokeWidth={1.4 + 1.6 * hash(i * 3.3)} strokeLinecap="round" opacity={0.8} />)}
      {DEAD_ROOTS.map((p, i) => <path key={`d${i}`} d={pathOf(p)} fill="none" stroke="#34302b" strokeWidth={5 - i * 0.4} strokeLinecap="round" />)}
      {STONES.map((s, i) => (
        <g key={`s${i}`} transform={`translate(${f1(s.x)} ${f1(s.y)}) rotate(${f1(s.a)})`}>
          <ellipse rx={s.r} ry={s.ry} fill={mix("#2f2d2a", "#55524c", s.tone)} />
          <ellipse cy={-s.ry * 0.3} rx={s.r * 0.75} ry={s.ry * 0.45} fill="#77736b" opacity={0.35} />
          <ellipse cy={s.ry * 0.85} rx={s.r * 0.9} ry={s.ry * 0.25} fill="#000" opacity={0.35} />
        </g>
      ))}
      <rect x={-1100} y={GROUND_Y} width={3400} height={1400} fill="url(#bu-soildark)" />
      <rect x={-1100} y={GROUND_Y - 1} width={3400} height={3} fill="#5c5952" opacity={0.6} />
      {fr > 0 && <rect x={-1100} y={GROUND_Y - 2} width={3400} height={6} fill="#e8eef4" opacity={0.6 * fr} />}
    </g>
  );
};

/** the open pit: a hole in the section; its far wall is darker and recedes */
const PitVoid: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <polygon points={pts(PIT_POLY)} fill="url(#bu-pitwall)" />
    <g clipPath="url(#bu-pitclip)">
      {STRATA.slice(1, 4).map((s, k) => <line key={k} x1={PIT.x0 - 20} y1={GROUND_Y + (s - GROUND_Y) * 0.86 + 6 * noise1(k, 2)} x2={PIT.x1 + 20} y2={GROUND_Y + (s - GROUND_Y) * 0.86} stroke="#36322d" strokeWidth={1.4} opacity={0.4} />)}
      <ellipse cx={600} cy={GROUND_Y + 40} rx={110} ry={50} fill="url(#bu-pool)" opacity={0.7 * (1 - dayAt01(t) * 0.3)} />
      <polygon points={pts(PIT_POLY)} fill="none" stroke="#000" strokeWidth={22} opacity={0.55} filter="url(#bu-blur6)" />
    </g>
    <polygon points={pts(PIT_POLY)} fill="none" stroke="#48433c" strokeWidth={1.6} opacity={0.6} />
    {PIT_BITS.map((p, i) => <path key={`h${i}`} d={pathOf(p)} fill="none" stroke="#3b3731" strokeWidth={1.6} strokeLinecap="round" opacity={0.85} />)}
    {[[PIT.x0 - 2, 1330, 9], [PIT.x1 + 2, 1420, 12], [PIT.x0 + 4, 1480, 7], [PIT.x1 - 2, 1290, 6]].map(([x, y, r], i) => <ellipse key={`w${i}`} cx={x} cy={y} rx={r} ry={r * 0.7} fill="#4a4741" />)}
  </g>
);
/** old roots poking out of the pit walls */
const PIT_BITS: Pt[][] = Array.from({ length: 8 }, (_, i) => {
  const left = i % 2 === 0, y = GROUND_Y + 20 + hash(i * 4.7) * 230;
  return walk([left ? PIT.x0 - 6 : PIT.x1 + 8, y], left ? 0.35 : Math.PI - 0.35, 2 + Math.floor(hash(i * 2.9) * 3), 9, 300 + i);
});

const LAYER_COL = ["#3b352e", "#433c34", "#383229", "#40392f", "#363029", "#3e372f", "#433b32"];
const Clump: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const [cx, cy] = BURIED[i], land = LOADS[i][0], sq = 1 - 0.22 * (1 - ease.out(u(t, land, land + 5)));
  const gd = ease.inOut(u(t, REACH[i], REACH[i] + 22)), shine = treeGlow(t);
  const p: Pt[] = Array.from({ length: 14 }, (_, j) => {
    const a = (j / 14) * TAU, r = 1 + 0.13 * (hash(i * 17 + j) - 0.5) * 2;
    return [Math.cos(a) * (CLUMP_W / 2) * r, Math.sin(a) * (CLUMP_H / 2) * r];
  });
  const body = mix("#7a7268", GOLD, gd), top = mix("#958c80", GOLD_HI, gd);
  return (
    <g transform={`translate(${cx} ${f1(cy + (CLUMP_H / 2) * (1 - sq))}) scale(${f1(2 - sq)} ${sq.toFixed(3)})`}>
      {gd > 0 && <ellipse rx={CLUMP_W * 0.75} ry={CLUMP_H * 0.8} fill="url(#bu-gold)" opacity={0.8 * gd + 0.2 * shine} />}
      <polygon points={pts(p)} fill={body} stroke={mix("#2b2722", GOLD_DK, gd)} strokeWidth={2} />
      <ellipse cy={-CLUMP_H * 0.2} rx={CLUMP_W * 0.36} ry={CLUMP_H * 0.16} fill={top} opacity={0.5} />
      {Array.from({ length: 6 }, (_, j) => <circle key={j} cx={(hash(i * 3 + j) - 0.5) * CLUMP_W * 0.8} cy={(hash(i * 5 + j * 2) - 0.5) * CLUMP_H * 0.7} r={1.6} fill={mix("#4b453d", GOLD_DK, gd)} />)}
      <text y={6} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={16} letterSpacing={1} fill="#16130f" opacity={1 - gd}>{LOADS[i][1]}</text>
      {gd > 0 && gd < 1 && Array.from({ length: 7 }, (_, j) => {
        const k = clamp(gd * 1.4 - hash(i * 7 + j) * 0.4), x = (hash(i + j * 3.3) - 0.5) * 54, y = 4 - k * 34;
        return <circle key={`g${j}`} cx={x} cy={y} r={2.2 * (1 - k) + 0.6} fill={GOLD_HI} opacity={Math.sin(k * Math.PI)} />;
      })}
    </g>
  );
};

const Fill: React.FC<{ t: number }> = ({ t }) => {
  const n = loadsIn(t);
  if (n === 0) return null;
  const surf: Pt[] = [];
  for (let x = MX0 - 10; x <= MX1 + 10; x += 5) surf.push([x, fillTopY(x, t)]);
  const shape: Pt[] = [...surf, [MX1 + 10, PIT.bottom + 30], [MX0 - 10, PIT.bottom + 30]];
  const lv = levelAt(t), gT = treeGlow(t);
  return (
    <g>
      <clipPath id="bu-fillshape"><polygon points={pts(shape)} /></clipPath>
      <clipPath id="bu-fillzone"><polygon points={pts(PIT_POLY)} /><rect x={-500} y={-600} width={2200} height={GROUND_Y + 600 + 0.5} /></clipPath>
      <g clipPath="url(#bu-fillzone)">
        <g clipPath="url(#bu-fillshape)">
          {Array.from({ length: n }, (_, k) => {
            const y0 = k === LOADS.length - 1 ? GROUND_Y - 400 : LV[k + 1], y1 = LV[k] + (k === 0 ? 40 : 0);
            return <rect key={k} x={MX0 - 20} y={y0 - 2} width={MX1 - MX0 + 40} height={y1 - y0 + 4} fill={LAYER_COL[k]} />;
          })}
          {Array.from({ length: n }, (_, k) => (k === 0 ? null : <path key={`b${k}`} d={pathOf(Array.from({ length: 30 }, (_, j) => [MX0 - 10 + j * 13, LV[k] + 4 * noise1(j * 0.7, k + 30)] as Pt))} fill="none" stroke="#2a2520" strokeWidth={2} opacity={0.7} />))}
          {Array.from({ length: 140 }, (_, j) => {
            const x = MX0 + hash(j * 3.1 + 1) * (MX1 - MX0), y = lv - 10 + hash(j * 7.3) * (PIT.bottom - lv + 20);
            return <circle key={`p${j}`} cx={x} cy={y} r={1 + 2.4 * hash(j)} fill={hash(j * 2.7) > 0.5 ? "#5a524a" : "#1f1b17"} opacity={0.7} />;
          })}
          <path d={pathOf(surf.map(([x, y]) => [x, y + 5] as Pt))} fill="none" stroke={mix("#77706a", GOLD, gT)} strokeWidth={8} opacity={0.35 + 0.25 * gT} />
          <polygon points={pts(PIT_POLY)} fill="none" stroke="#000" strokeWidth={18} opacity={0.4} filter="url(#bu-blur6)" />
        </g>
      </g>
      {lv < GROUND_Y - 1 && <path d={pathOf(surf)} fill="none" stroke={mix("#9a948c", GOLD_HI, gT)} strokeWidth={2} opacity={0.7} />}
    </g>
  );
};

const RootPath: React.FC<{ r: Root; t: number; glow?: boolean }> = ({ r, t, glow }) => {
  const k = ease.out(u(t, r.t0, r.t1));
  if (k <= 0) return null;
  const p = partial(r, k), d = pathOf(p);
  return glow
    ? <path d={d} fill="none" stroke={GOLD} strokeWidth={r.w * 3.2} strokeLinecap="round" opacity={0.55} />
    : <g>
        <path d={d} fill="none" stroke={GOLD_DK} strokeWidth={r.w + 1.6} strokeLinecap="round" strokeLinejoin="round" />
        <path d={d} fill="none" stroke={GOLD} strokeWidth={r.w} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={p[p.length - 1][0]} cy={p[p.length - 1][1]} r={r.w * 0.9 + 1} fill={GOLD_HI} opacity={k < 1 ? 1 : 0} />
      </g>;
};
const ALL_ROOTS = [...CLUMP_ROOTS, ...SOIL_ROOTS, TREE_ROOT];
const Roots: React.FC<{ t: number }> = ({ t }) => {
  if (t < 262) return null;
  const seedOn = clamp((t - 262) / 4), pulse = 0.7 + 0.3 * Math.sin(t * 0.5), light = ease.inOut(u(t, 270, 330));
  return (
    <g>
      <circle cx={SEED_AT[0]} cy={SEED_AT[1] - 120} r={360} fill="url(#bu-goldsoft)" opacity={light * 0.9} />
      <g filter="url(#bu-blur6)">{ALL_ROOTS.map((r, i) => <RootPath key={i} r={r} t={t} glow />)}</g>
      {ALL_ROOTS.map((r, i) => <RootPath key={i} r={r} t={t} />)}
      <circle cx={SEED_AT[0]} cy={SEED_AT[1]} r={26} fill="url(#bu-gold)" opacity={seedOn * pulse} />
      <ellipse cx={SEED_AT[0]} cy={SEED_AT[1]} rx={6} ry={4.5} fill={GOLD_HI} opacity={seedOn} />
    </g>
  );
};

/** 330-400: the mound top cracks where the hand breaks through; the hole stays; crumbs bounce down the slopes */
const HX = 585;
const Crack: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.HAND[0]) return null;
  const top = fillTopY(HX, t), cr = ease.out(u(t, T.HAND[0], T.HAND[0] + 8)), hole = ease.out(u(t, 336, 348));
  const cracks = Array.from({ length: 6 }, (_, i) => {
    const a = Math.PI * (0.08 + 0.84 * (i / 5)) + 0.15 * (hash(i) - 0.5), len = 30 + 26 * hash(i * 3.3);
    const p: Pt[] = [[HX, top + 2]];
    for (let j = 1; j <= 4; j++) { const s = (j / 4) * len * cr; p.push([HX - Math.cos(a) * s + 4 * (hash(i * 9 + j) - 0.5), top + 2 + Math.sin(a) * s * 0.7]); }
    return p;
  });
  const crumbs = Array.from({ length: 26 }, (_, i) => {
    const born = (i < 16 ? 336 : 362) + hash(i * 2.2) * 8, a = t - born;
    if (a < 0) return null;
    const vx = (hash(i * 5.1) - 0.5) * 7, vy = -3 - 5 * hash(i * 1.7), r = 2 + 4 * hash(i * 3.9);
    const x = HX + (hash(i * 7.3) - 0.5) * 30 + vx * Math.min(a, 26), yFree = top - 4 + vy * a + 0.32 * a * a;
    const y = Math.min(yFree, fillTopY(x, t) - r * 0.6);
    return <circle key={i} cx={x} cy={y} r={r} fill={hash(i) > 0.4 ? "#5b544b" : "#2e2924"} />;
  });
  return (
    <g>
      {cracks.map((p, i) => <path key={i} d={pathOf(p)} fill="none" stroke="#0d0c0b" strokeWidth={2.4} strokeLinecap="round" opacity={1 - 0.5 * hole} />)}
      {hole > 0 && <>
        <ellipse cx={HX} cy={top + 1} rx={38 * hole} ry={11 * hole} fill="#6a6258" />
        <ellipse cx={HX} cy={top + 2} rx={30 * hole} ry={8 * hole} fill="#050505" />
      </>}
      {crumbs}
    </g>
  );
};

/** the R.I.P. sign: pushed into the mound top at 222, carried up by a gold branch 400-440, then hangs and swings */
const Sign: React.FC<{ t: number }> = ({ t }) => {
  if (t < 212) return null;
  const push = ease.out(u(t, 212, 222)), lift = ease.inOut(u(t, 400, 440));
  const baseY = fillTopY(SIGN_BASE_X, t) + 16;
  const groundTop: Pt = [SIGN_BASE_X, baseY - 74 - (1 - push) * 70];
  const top: Pt = lift > 0 ? bez(groundTop, [SIGN_BASE_X + 30, 900], [SIGN_HANG[0] - 40, SIGN_HANG[1] + 120], [SIGN_HANG[0], SIGN_HANG[1] + 34], lift) : groundTop;
  const swing = lift > 0 ? (1 - lift) * 6 + lift * (5 * Math.sin((t - 420) * 0.09) + 2 * Math.sin(t * 0.21)) : 6;
  const attach = trunkPt(0.36), tipK = Math.max(lift, 0.001);
  const br = `M${f1(attach[0])} ${f1(attach[1])} Q${f1(lerp(attach[0], top[0], 0.5))} ${f1(Math.min(attach[1], top[1]) - 50 * tipK)} ${f1(top[0])} ${f1(top[1] - 34 * tipK)}`;
  return (
    <g>
      {lift > 0 && (
        <g>
          <path d={br} fill="none" stroke={GOLD} strokeWidth={11} strokeLinecap="round" opacity={0.4} filter="url(#bu-blur6)" />
          <path d={br} fill="none" stroke={GOLD} strokeWidth={7} strokeLinecap="round" />
          <line x1={top[0]} y1={top[1] - 34 * tipK} x2={top[0]} y2={top[1] + 2} stroke={GOLD} strokeWidth={2.5} />
        </g>
      )}
      <g transform={`translate(${f1(top[0])} ${f1(top[1])}) rotate(${f1(swing)})`} opacity={clamp((t - 212) / 3)}>
        <rect x={-4} y={0} width={8} height={78} fill="#5d554b" stroke="#1e1b17" strokeWidth={1.5} />
        <rect x={-34} y={12} width={68} height={26} rx={2} fill="#7d7468" stroke="#1e1b17" strokeWidth={2} />
        <rect x={-34} y={12} width={68} height={6} fill="#a39a8c" opacity={0.45} />
        <text y={31} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={15} letterSpacing={1} fill="#15120f">R.I.P.</text>
        {lift > 0.6 && <path d="M-12 16 Q0 4 12 16" fill="none" stroke={GOLD} strokeWidth={2.4} opacity={clamp((lift - 0.6) * 3)} />}
      </g>
    </g>
  );
};

const GoldTree: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.TREE[0]) return null;
  const g = trunkGrow(t), N = 24, glow = treeGlow(t);
  const fTop = Math.max(0.02, g);
  const L: Pt[] = [], R: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    const f = (i / N) * fTop, [x, y] = trunkPt(f), w = lerp(48, 9, f / Math.max(fTop, 0.2)) * (0.5 + 0.5 * clamp(g * 2));
    L.push([x - w / 2, y]); R.push([x + w / 2, y]);
  }
  const trunk = [...L, ...R.reverse()];
  const vis = BRANCHES.map((b) => ({ b, k: ease.out(u(t, b.t0, b.t0 + 16)) })).filter((o) => o.k > 0);
  const brPath = (b: Br, k: number) => { const e = bez(b.a, b.c, b.c, b.b, k), c = bez(b.a, b.c, b.c, b.b, k * 0.5); return `M${f1(b.a[0])} ${f1(b.a[1])} Q${f1(c[0])} ${f1(c[1] - 8)} ${f1(e[0])} ${f1(e[1])}`; };
  const canopy: Pt = [TREE.x - 10, TREE_TOP + 240];
  return (
    <g>
      <circle cx={canopy[0]} cy={canopy[1]} r={560} fill="url(#bu-gold)" opacity={0.6 * glow} />
      <g filter="url(#bu-blur14)" opacity={0.6}>
        <polygon points={pts(trunk)} fill={GOLD} />
        {vis.map(({ b, k }, i) => <path key={i} d={brPath(b, k)} fill="none" stroke={GOLD} strokeWidth={b.w * 2.4} strokeLinecap="round" />)}
      </g>
      {vis.map(({ b, k }, i) => <path key={`d${i}`} d={brPath(b, k)} fill="none" stroke={GOLD_DK} strokeWidth={b.w + 3} strokeLinecap="round" />)}
      <polygon points={pts(trunk)} fill="url(#bu-trunk)" stroke={GOLD_DK} strokeWidth={2} />
      {vis.map(({ b, k }, i) => <path key={`b${i}`} d={brPath(b, k)} fill="none" stroke={GOLD} strokeWidth={b.w} strokeLinecap="round" />)}
      {BARK.map((bk, i) => bk.f0 > fTop ? null : <path key={`k${i}`} d={pathOf(Array.from({ length: 6 }, (_, j) => { const f = Math.min(fTop, bk.f0 + (j / 5) * bk.len), [x, y] = trunkPt(f); return [x + bk.dx * lerp(48, 9, f), y] as Pt; }))} fill="none" stroke={GOLD_DK} strokeWidth={1.6} opacity={0.7} />)}
      {LEAVES.map((l, i) => {
        const k = ease.back(u(t, l.t0, l.t0 + 8));
        if (k <= 0) return null;
        const sway = 3 * Math.sin(t * 0.06 + i * 0.7);
        return <ellipse key={`l${i}`} cx={l.x + sway} cy={l.y} rx={l.r * k} ry={l.r * 0.58 * k} transform={`rotate(${f1(l.a)} ${f1(l.x + sway)} ${f1(l.y)})`} fill={l.tone > 0.85 ? GOLD_HI : mix(GOLD_DK, GOLD, l.tone * 1.15)} stroke={GOLD_DK} strokeWidth={1} opacity={0.95} />;
      })}
    </g>
  );
};

const Mist: React.FC<{ t: number; front?: boolean }> = ({ t, front }) => (
  <g>
    {Array.from({ length: front ? 5 : 7 }, (_, i) => {
      const w = 900 + 500 * hash(i * 3.3 + (front ? 9 : 0)), x = ((hash(i * 1.7) * 2600 + t * (0.5 + 0.6 * hash(i))) % 2600) - 800;
      const y = front ? GROUND_Y - 18 - 30 * hash(i * 2.9) : GROUND_Y - 70 - 90 * hash(i * 5.3);
      return <ellipse key={i} cx={x} cy={y} rx={w / 2} ry={front ? 26 : 40} fill="url(#bu-mist)" opacity={front ? 0.7 : 1} />;
    })}
  </g>
);

// ---------------------------------------------------------------- exports
export const WorldBack: React.FC<{ t: number }> = ({ t }) => {
  const vp = vpAt(t);
  return (
    <g>
      <Sky t={t} />
      <FarHills vp={vp} />
      <MoonCone />
      <Mist t={t} />
      <Field t={t} vp={vp} />
      <DeadTree vp={vp} />
      <GoldTree t={t} />
      <Soil t={t} />
      <PitVoid t={t} />
      <Fill t={t} />
      {BURIED.map((_, i) => (t >= LOADS[i][0] ? <Clump key={i} i={i} t={t} /> : null))}
      <Roots t={t} />
      <Crack t={t} />
      <Sign t={t} />
      <Mist t={t} front />
    </g>
  );
};

/** rain / frost (the time-lapse), grass overhanging the cut lip, foreground clods, drifting gold leaves, the gold light */
export const WorldFront: React.FC<{ t: number }> = ({ t }) => {
  const vp = vpAt(t), rain = rainAt(t), frost = frostAt(t), gl = treeGlow(t), c = cam(t);
  const x0 = c.cx - 600, x1 = c.cx + 600;
  return (
    <g pointerEvents="none">
      {rain > 0 && Array.from({ length: 140 }, (_, i) => {
        const sp = 70 + 30 * hash(i * 1.3), y = 700 + ((hash(i * 3.1) * 600 + t * sp) % 600), x = x0 + hash(i * 7.7) * (x1 - x0) - (y - 700) * 0.18;
        if (y > GROUND_Y) return null;
        return <line key={i} x1={x} y1={y} x2={x + 7} y2={y - 38} stroke="#c9d0d8" strokeWidth={1.4} opacity={0.4 * rain} />;
      })}
      {rain > 0 && Array.from({ length: 24 }, (_, i) => {
        const ph = (t * 0.5 + hash(i * 2.3) * 7) % 1, x = x0 + hash(i * 5.9 + Math.floor(t * 0.5 + hash(i * 2.3) * 7)) * (x1 - x0);
        return <ellipse key={`s${i}`} cx={x} cy={Math.min(GROUND_Y - 1, fillTopY(x, t) - 1)} rx={3 + 9 * ph} ry={1.5 + 2 * ph} fill="none" stroke="#d6dce3" strokeWidth={1} opacity={0.5 * rain * (1 - ph)} />;
      })}
      {frost > 0 && Array.from({ length: 70 }, (_, i) => {
        const y = 720 + ((hash(i * 4.1) * 540 + t * (4 + 3 * hash(i))) % 540), x = x0 + hash(i * 2.7) * (x1 - x0) + 12 * Math.sin(t * 0.15 + i);
        return <circle key={`f${i}`} cx={x} cy={y} r={1.4 + 1.6 * hash(i)} fill="#eef3f8" opacity={0.6 * frost} />;
      })}
      {frost > 0 && Array.from({ length: 40 }, (_, i) => {
        const x = MX0 - 40 + hash(i * 6.3) * (MX1 - MX0 + 80);
        return <circle key={`r${i}`} cx={x} cy={Math.min(GROUND_Y, fillTopY(x, t)) - 1.5} r={1.5 + hash(i) * 1.5} fill="#eef3f8" opacity={0.75 * frost} />;
      })}
      {/* grass overhanging the cut lip (outside the pit/mound) */}
      {Array.from({ length: 90 }, (_, i) => {
        const x = -700 + hash(i * 2.13) * 2600;
        if (x > MX0 - 15 && x < MX1 + 15) return null;
        const h = 8 + 14 * hash(i * 3.7), d = (hash(i * 9.1) - 0.5) * 10;
        return <path key={`g${i}`} d={`M${f1(x)} ${GROUND_Y - 1} q${f1(d * 0.4)} ${f1(-h * 0.6)} ${f1(d)} ${f1(-h)} M${f1(x + 3)} ${GROUND_Y} q${f1(d * 0.3 + 3)} ${f1(h * 0.3)} ${f1(d * 0.5 + 6)} ${f1(h * 0.55)}`} fill="none" stroke={mix("#2f3338", "#8d9299", hash(i * 5.5))} strokeWidth={1.6} opacity={0.85} />;
      })}
      {/* crumbs trickling off the cut lip */}
      {Array.from({ length: 6 }, (_, i) => {
        const per = 40 + 30 * hash(i), a = (t + hash(i * 3.3) * per) % per, x = -200 + hash(i * 8.1) * 1500;
        if (x > MX0 - 20 && x < MX1 + 20) return null;
        return <circle key={`c${i}`} cx={x} cy={GROUND_Y + 2 + 0.25 * a * a} r={1.6 + hash(i) * 1.4} fill="#4d473f" opacity={clamp(1 - (a / per) * 1.3)} />;
      })}
      {/* foreground clods, nearer than the section (parallax) */}
      <Dg vp={{ x: vp.x, y: 1500 }} q={1.18}>
        {Array.from({ length: 12 }, (_, i) => {
          const x = -400 + i * 170 + 60 * hash(i * 1.9), y = 2040 + 30 * hash(i * 3.1), r = 60 + 50 * hash(i * 2.5);
          return <ellipse key={`k${i}`} cx={x} cy={y} rx={r} ry={r * 0.6} fill="#070707" />;
        })}
      </Dg>
      {/* drifting gold leaves */}
      {gl > 0.5 && Array.from({ length: 10 }, (_, i) => {
        const per = 150, a = (((t - 430 + hash(i * 4.4) * per) % per) + per) % per;
        const x = 420 + hash(i * 2.2) * 560 + 40 * Math.sin(a * 0.06 + i), y = 520 + a * 4.2;
        if (y > GROUND_Y + 10) return null;
        return <ellipse key={`lv${i}`} cx={x} cy={y} rx={7} ry={4} transform={`rotate(${f1(a * 3 + i * 40)} ${f1(x)} ${f1(y)})`} fill={GOLD} opacity={0.8 * clamp(a / 10) * (gl - 0.5) * 2} />;
      })}
      {gl > 0 && <circle cx={TREE.x} cy={900} r={1100} fill="url(#bu-goldsoft)" opacity={0.22 * gl} style={{ mixBlendMode: "screen" }} />}
    </g>
  );
};

/** vignette, grain, the time-lapse light flicker (255-330), the gold bloom from 372 */
export const ScreenFX: React.FC<{ t: number }> = ({ t }) => {
  const seed = ((Math.round(t) % 12) + 12) % 12;
  const lap = env(t, T.LAPSE[0], T.LAPSE[1], 4), day = dayAt01(t), flick = lap * (0.5 * day + 0.25 * hash(Math.round(t) * 1.7));
  const bloom = ease.inOut(u(t, 372, 420)), [bx, by] = w2s(t, TREE.x - 10, TREE_TOP + 260);
  return (
    <g pointerEvents="none">
      <defs>
        <filter id={`bu-grain-${seed}`} x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={seed + 1} result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 2.2 -1.05" />
        </filter>
      </defs>
      {flick > 0.002 && <rect width={1080} height={1920} fill="#e8edf2" opacity={0.14 * flick} style={{ mixBlendMode: "screen" }} />}
      {lap > 0 && <rect width={1080} height={1920} fill="#000" opacity={0.16 * lap * (1 - day)} />}
      {bloom > 0 && <circle cx={bx} cy={by} r={900} fill="url(#bu-goldsoft)" opacity={0.32 * bloom * (0.92 + 0.08 * Math.sin(t * 0.1))} style={{ mixBlendMode: "screen" }} />}
      <rect width={1080} height={1920} fill="url(#bu-vig)" />
      <rect width={1080} height={1920} filter={`url(#bu-grain-${seed})`} opacity={0.05} />
    </g>
  );
};
