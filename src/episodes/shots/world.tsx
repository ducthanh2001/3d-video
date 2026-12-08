// 999 SHOTS. WORLD agent. A high-rise rooftop in a night thunderstorm, Look v3 ("3D" = 2.5D parallax depth + a crisp
// MIRROR floor). Far layers (sky, 4 cloud banks, 3 city layers, THE TOWER, the bolts) are authored in world px as seen
// by the AIM camera and drawn with a parallax camera (p < 1), so they move less than the roof. The roof floor reflects
// everything: the far vista + back props flipped about the parapet foot, the front AC about its base, the cast about
// FLOOR_Y. Lightning (BOLTS / flashAt) relights sky, clouds, city rims, props and the floor. Pure function of t.
import React from "react";
import { clamp, hash, lerp, noise1 } from "../../kit/core";
import { BOLTS, Cam, FILM, FLOOR_Y, FREEZE, PreviewKind, ROOF, TOWER, cam, flashAt, stormAt } from "./tl";
import { CastForMirror } from "./cast";

type Pt = [number, number];
const f1 = (n: number) => n.toFixed(1);
const wrap = (t: number) => ((t % FILM) + FILM) % FILM;
const H = (i: number, s = 0) => hash(i * 13.37 + s * 101.9 + 0.123);
const pts = (p: Pt[]) => p.map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ");
const hx = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mix = (a: string, b: string, k: number) => { const A = hx(a), B = hx(b), q = clamp(k); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], q))).join(",")})`; };

/** the parapet foot line: the far vista + back props are mirrored about it */
const BACK = ROOF.backY + 8; // 1388
const PAR_TOP = 1316;        // parapet cap
const RAIL_Y = 1250;         // railing top rail
const FRONT_AC = { x0: 905, x1: 1075, base: 1648, top: 1530 };

// ---------------------------------------------------------------- parallax camera
const REF: Cam = { cx: 800, cy: 980, k: 1.15 }; // far layers are authored as seen by AIM (the bolt at 465 hits the spire exactly)
const parT = (t: number, p: number) => {
  const c = cam(t), kp = lerp(REF.k, c.k, p), cx = lerp(REF.cx, c.cx, p), cy = lerp(REF.cy, c.cy, p);
  return `translate(${f1(c.cx)} ${f1(c.cy)}) scale(${(kp / c.k).toFixed(4)}) translate(${f1(-cx)} ${f1(-cy)})`;
};
const flip = (y: number) => `translate(0 ${2 * y}) scale(1 -1)`;
const view = (t: number) => { const c = cam(t); return { x0: c.cx - 540 / c.k - 30, x1: c.cx + 540 / c.k + 30, y0: c.cy - 960 / c.k - 30, y1: c.cy + 960 / c.k + 30 }; };

// ---------------------------------------------------------------- the city (static, built once)
type Bld = { x: number; w: number; top: number; side: number };
const LAYERS = [
  { seed: 11, x0: -900, x1: 2200, tMin: 990, tMax: 1190, wMin: 40, wMax: 100, step: 0.62, base: 1520, ww: 2, wh: 3, sx: 5, sy: 7, lit: 0.5, body: "#1d1a3e", side: "#16142f", rim: "#7a68c8", win: ["#ffb866", "#ffe2b0", "#c9b8ff"] },
  { seed: 23, x0: -900, x1: 2200, tMin: 890, tMax: 1160, wMin: 60, wMax: 130, step: 0.7, base: 1520, ww: 3, wh: 4.5, sx: 7, sy: 10, lit: 0.48, body: "#141230", side: "#0e0c22", rim: "#8f7ce0", win: ["#ffae4a", "#ffe6bd", "#bfe0ff"] },
  { seed: 37, x0: -900, x1: 2200, tMin: 800, tMax: 1130, wMin: 80, wMax: 170, step: 0.86, base: 1520, ww: 5, wh: 7, sx: 10, sy: 14, lit: 0.5, body: "#0c0b1e", side: "#070614", rim: "#a592ff", win: ["#ffa53e", "#fff0d2", "#cfe6ff"] },
] as const;

const buildLayer = (li: number): Bld[] => {
  const L = LAYERS[li], out: Bld[] = [];
  let x: number = L.x0, i = 0;
  while (x < L.x1) {
    const w = lerp(L.wMin, L.wMax, H(i, L.seed));
    let top = lerp(L.tMin, L.tMax, Math.pow(H(i, L.seed + 1), 0.8));
    if (li === 2) { // keep the near layer clear around the tower (it must read as the tallest) and lower near the frame centre
      if (Math.abs(x + w / 2 - TOWER.x) < 160) top = Math.max(top, 1010);
      if (x + w > 300 && x < 720) top = Math.max(top, 950);
    }
    out.push({ x, w, top, side: lerp(8, 22, H(i, L.seed + 2)) * (li + 1) / 3 });
    x += w * lerp(L.step, L.step + 0.35, H(i, L.seed + 3));
    i++;
  }
  return out;
};
const BLDS = [0, 1, 2].map(buildLayer);
const nearTopAt = (x: number) => { let m = 1100; for (const b of BLDS[2]) if (x >= b.x + 6 && x <= b.x + b.w - 6) m = Math.min(m, b.top); return m; };

type Light = { x: number; y: number; ph: number; r: number };
const AIR: Light[][] = [[], [], []];
const FLICK: { li: number; x: number; y: number; w: number; h: number; seed: number }[] = [];

const buildCityLayer = (li: number) => {
  const L = LAYERS[li], bl = BLDS[li];
  const bodies: React.ReactNode[] = [], winPaths = ["", "", ""], dimPath: string[] = [], rims: string[] = [], deco: React.ReactNode[] = [];
  bl.forEach((b, bi) => {
    const seed = L.seed * 1000 + bi;
    // body + a side face toward the frame centre (2.5D)
    const sideLeft = b.x + b.w / 2 > 700;
    bodies.push(<polygon key={`s${bi}`} points={pts(sideLeft ? [[b.x - b.side, b.top + b.side * 0.35], [b.x, b.top], [b.x, L.base], [b.x - b.side, L.base]] : [[b.x + b.w, b.top], [b.x + b.w + b.side, b.top + b.side * 0.35], [b.x + b.w + b.side, L.base], [b.x + b.w, L.base]])} fill={L.side} />);
    bodies.push(<rect key={`b${bi}`} x={f1(b.x)} y={f1(b.top)} width={f1(b.w)} height={f1(L.base - b.top)} fill={L.body} />);
    // crown variants
    const crown = H(bi, seed + 5);
    if (crown < 0.25 && li > 0) {
      const cw = b.w * 0.55, ch = 18 * (li + 1) / 2;
      bodies.push(<rect key={`c${bi}`} x={f1(b.x + (b.w - cw) / 2)} y={f1(b.top - ch)} width={f1(cw)} height={f1(ch + 1)} fill={L.body} />);
      rims.push(`M${f1(b.x + (b.w - cw) / 2)} ${f1(b.top - ch)}h${f1(cw)}`);
    }
    if (crown > 0.72) { // antenna + red aircraft light
      const ah = lerp(25, 70, H(bi, seed + 6)) * (li + 1) / 2, ax = b.x + b.w * lerp(0.3, 0.7, H(bi, seed + 7));
      deco.push(<line key={`a${bi}`} x1={f1(ax)} y1={f1(b.top)} x2={f1(ax)} y2={f1(b.top - ah)} stroke={L.body} strokeWidth={1 + li * 0.8} />);
      AIR[li].push({ x: ax, y: b.top - ah, ph: H(bi, seed + 8) * 60, r: 1.6 + li * 1.1 });
    } else if (H(bi, seed + 9) < 0.18) AIR[li].push({ x: b.x + 4, y: b.top - 2, ph: H(bi, seed + 10) * 60, r: 1.2 + li * 0.9 });
    rims.push(`M${f1(b.x)} ${f1(b.top)}h${f1(b.w)}`);
    // windows
    const m = Math.max(3, L.sx * 0.6), cols = Math.floor((b.w - 2 * m) / L.sx), rows = Math.floor((1385 - b.top - m) / L.sy);
    const ox = b.x + (b.w - cols * L.sx) / 2 + (L.sx - L.ww) / 2;
    const style = H(bi, seed + 11);
    const rate = style < 0.12 ? L.lit * 0.35 : L.lit;
    for (let r = 0; r < rows; r++) {
      const floorLit = H(r, seed + 12) < 0.16, floorDark = H(r, seed + 13) < 0.2;
      for (let c = 0; c < cols; c++) {
        const v = H(c * 7.1 + r * 131.3, seed + 14);
        let on = v < rate;
        if (floorLit) on = v < 0.92; else if (floorDark) on = v < 0.06;
        if (style > 0.82) on = (c % 3 === 1 && v < 0.85) || v < 0.12; // vertical strips
        const wx = ox + c * L.sx, wy = b.top + m + 6 + r * L.sy;
        const d = `M${f1(wx)} ${f1(wy)}h${L.ww}v${L.wh}h${-L.ww}z`;
        if (on) {
          const k = H(c + r * 3.3, seed + 15);
          winPaths[k < 0.58 ? 0 : k < 0.9 ? 1 : 2] += d;
          if (li > 0 && H(c * 3 + r, seed + 16) < 0.012) FLICK.push({ li, x: wx, y: wy, w: L.ww, h: L.wh, seed: seed + r * 50 + c });
        } else if (li === 2) dimPath.push(d);
      }
    }
  });
  // billboards (mid + near layers): lit gradient panels, no words
  if (li >= 1) {
    const idx = li === 1 ? [9, 21, 30] : [6, 18];
    idx.forEach((bi, j) => {
      const b = bl[bi]; if (!b) return;
      const bw = Math.min(b.w * 0.8, li === 1 ? 90 : 130), bh = bw * 0.55, bx = b.x + (b.w - bw) / 2, by = b.top + (li === 1 ? 40 : 60);
      const g = `sh-w-bb${(li + j) % 4}`;
      deco.push(<g key={`bb${bi}`}>
        <rect x={f1(bx - bw * 0.3)} y={f1(by - bh * 0.4)} width={f1(bw * 1.6)} height={f1(bh * 1.8)} fill={`url(#${g})`} opacity={0.35} filter="url(#sh-w-soft12)" />
        <rect x={f1(bx)} y={f1(by)} width={f1(bw)} height={f1(bh)} fill={`url(#${g})`} />
        <rect x={f1(bx + bw * 0.1)} y={f1(by + bh * 0.25)} width={f1(bw * 0.45)} height={f1(bh * 0.14)} fill="#fff" opacity={0.75} />
        <rect x={f1(bx + bw * 0.1)} y={f1(by + bh * 0.52)} width={f1(bw * 0.3)} height={f1(bh * 0.1)} fill="#fff" opacity={0.5} />
        <circle cx={f1(bx + bw * 0.76)} cy={f1(by + bh * 0.5)} r={f1(bh * 0.28)} fill="#fff" opacity={0.6} />
        <rect x={f1(bx)} y={f1(by + bh)} width={f1(bw)} height={2} fill="#000" opacity={0.6} />
      </g>);
    });
  }
  return {
    body: <g>{bodies}</g>,
    dim: dimPath.length ? <path d={dimPath.join("")} fill="#1b1a36" /> : null,
    win: <g>{winPaths.map((d, i) => (d ? <path key={i} d={d} fill={L.win[i]} /> : null))}</g>,
    rim: rims.join(""),
    deco: <g>{deco}</g>,
  };
};
const CITY = [0, 1, 2].map(buildCityLayer);

// ---------------------------------------------------------------- THE TOWER (near layer, world px at the AIM camera)
const TX = TOWER.x, TB = TOWER.baseY + 140;
const TW = [{ y0: TB, y1: 900, w: 132 }, { y0: 900, y1: 720, w: 104 }, { y0: 720, y1: 600, w: 74 }, { y0: 600, y1: 560, w: 50 }];
const TowerStatic = (() => {
  const parts: React.ReactNode[] = [];
  let win = "", strip = "";
  TW.forEach((s, i) => {
    const x0 = TX - s.w / 2;
    parts.push(<rect key={`tb${i}`} x={x0} y={s.y1} width={s.w} height={s.y0 - s.y1} fill="url(#sh-w-tower)" />);
    parts.push(<rect key={`tr${i}`} x={TX} y={s.y1} width={s.w / 2} height={s.y0 - s.y1} fill="#05040d" opacity={0.42} />);
    parts.push(<rect key={`tc${i}`} x={x0 - 3} y={s.y1 - 3} width={s.w + 6} height={6} fill="#2a2650" />);
    for (let y = s.y1 + 14; y < Math.min(s.y0, 1330) - 6; y += 13) for (let x = x0 + 7; x < x0 + s.w - 8; x += 9) {
      const v = H(x * 0.37 + y * 1.7, 77);
      if (v < 0.55) win += `M${f1(x)} ${f1(y)}h5v7h-5z`;
    }
    strip += `M${f1(x0 + 2)} ${s.y1 + 4}V${Math.min(s.y0, 1360)}M${f1(x0 + s.w - 2)} ${s.y1 + 4}V${Math.min(s.y0, 1360)}`;
  });
  return (
    <g>
      {parts}
      <path d={win} fill="#dfe9ff" opacity={0.78} />
      <path d={strip} stroke="#bcd2ff" strokeWidth={2.4} opacity={0.85} />
      <rect x={TX - 25} y={562} width={50} height={10} fill="#e6eeff" />
      <rect x={TX - 37} y={603} width={74} height={6} fill="#cfdcff" opacity={0.9} />
      <polygon points={pts([[TX - 7, 562], [TX + 7, 562], [TX + 1.2, TOWER.topY + 6], [TX - 1.2, TOWER.topY + 6]])} fill="#5d5888" />
      <polygon points={pts([[TX - 7, 562], [TX, 562], [TX - 0.2, TOWER.topY + 6], [TX - 1.2, TOWER.topY + 6]])} fill="#a9a2dc" />
      <line x1={TX} y1={TOWER.topY + 8} x2={TX} y2={TOWER.topY} stroke="#d9d4ff" strokeWidth={1.4} />
      {[470, 510].map((y) => <rect key={y} x={TX - 5} y={y} width={10} height={3} fill="#cfd6ff" opacity={0.8} />)}
    </g>
  );
})();

// ---------------------------------------------------------------- clouds (static banks, animated transforms)
const BANKS = [
  { seed: 3, y: 250, n: 24, r0: 80, r1: 160, p: 0.1, top: "#6a58b0", bot: "#1d1846", A: 50 },
  { seed: 5, y: 470, n: 24, r0: 65, r1: 140, p: 0.16, top: "#5a4aa0", bot: "#171339", A: 80 },
  { seed: 7, y: 690, n: 22, r0: 55, r1: 115, p: 0.24, top: "#463a86", bot: "#110e2b", A: 110 },
  { seed: 9, y: 880, n: 20, r0: 30, r1: 70, p: 0.32, top: "#3a2f70", bot: "#0c0a20", A: 150 },
];
const bankEl = (bi: number) => {
  const B = BANKS[bi], x0 = -1100, x1 = 2500, bellies: React.ReactNode[] = [];
  let shapes = "";
  for (let i = 0; i < B.n; i++) {
    const r = lerp(B.r0, B.r1, H(i, B.seed)), cx = x0 + ((i + H(i, B.seed + 1) * 0.8) / B.n) * (x1 - x0), cy = B.y - H(i, B.seed + 2) * r * 0.7;
    const r2 = r * lerp(0.45, 0.7, H(i, B.seed + 3)), px = cx + r * lerp(-0.7, 0.7, H(i, B.seed + 4));
    shapes += `M${f1(cx - r * 1.7)} ${f1(cy)}a${f1(r * 1.7)} ${f1(r * 0.85)} 0 1 0 ${f1(r * 3.4)} 0a${f1(r * 1.7)} ${f1(r * 0.85)} 0 1 0 ${f1(-r * 3.4)} 0z`;
    shapes += `M${f1(px - r2 * 1.3)} ${f1(cy - r * 0.55)}a${f1(r2 * 1.3)} ${f1(r2 * 0.8)} 0 1 0 ${f1(r2 * 2.6)} 0a${f1(r2 * 1.3)} ${f1(r2 * 0.8)} 0 1 0 ${f1(-r2 * 2.6)} 0z`;
    const bx = cx + r * 0.4, by = B.y + r * lerp(0.35, 0.6, H(i, B.seed + 5)), brx = r * 1.5, bry = r * 0.36;
    shapes += `M${f1(bx - brx)} ${f1(by)}a${f1(brx)} ${f1(bry)} 0 1 0 ${f1(2 * brx)} 0a${f1(brx)} ${f1(bry)} 0 1 0 ${f1(-2 * brx)} 0z`;
    bellies.push(<ellipse key={i} cx={f1(bx)} cy={f1(by - bry * 0.5)} rx={f1(brx * 0.8)} ry={f1(bry * 0.5)} fill={B.bot} opacity={0.5} />);
  }
  shapes += `M${x0} ${B.y + 10}H${x1}V${B.y + B.r0 * 0.45}H${x0}z`;
  return (
    <g>
      <path d={shapes} fill={mix(B.top, "#ffffff", 0.35)} transform="translate(0 -5)" />
      <path d={shapes} fill={`url(#sh-w-cl${bi})`} />
      {bellies}
    </g>
  );
};
const BANK_EL = BANKS.map((_, i) => bankEl(i));
const STARS = Array.from({ length: 140 }, (_, i) => ({ x: -900 + H(i, 41) * 3200, y: -600 + H(i, 42) * 1500, r: 0.6 + H(i, 43) * 1.6, ph: H(i, 44) * 6 }));

// ---------------------------------------------------------------- lightning
const boltCache = new Map<string, { main: string; br: string[] }>();
const walk = (seed: number, a: Pt, b: Pt, n: number, jit: number): Pt[] => {
  const out: Pt[] = [a];
  let off = 0;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
  for (let i = 1; i < n; i++) {
    const u = i / n;
    off = off * 0.72 + (H(i, seed) - 0.5) * jit;
    const e = Math.sin(u * Math.PI);
    out.push([lerp(a[0], b[0], u) + nx * off * e, lerp(a[1], b[1], u) + ny * off * e]);
  }
  out.push(b);
  return out;
};
const toD = (p: Pt[]) => p.map(([x, y], i) => `${i ? "L" : "M"}${f1(x)} ${f1(y)}`).join("");
const boltGeo = (seed: number, a: Pt, b: Pt, big: boolean) => {
  const key = `${seed}|${a}|${b}|${big}`;
  const hit = boltCache.get(key); if (hit) return hit;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const main = walk(seed, a, b, Math.round(len / 26), big ? 70 : 55);
  const br: string[] = [];
  const nb = big ? 7 : 3 + Math.floor(H(seed, 3) * 2);
  for (let k = 0; k < nb; k++) {
    const i = Math.floor(lerp(0.12, 0.75, H(k, seed + 5)) * main.length);
    const p = main[i], side = H(k, seed + 6) < 0.5 ? -1 : 1, bl = len * lerp(0.18, big ? 0.5 : 0.35, H(k, seed + 7));
    const ang = Math.PI / 2 + side * lerp(0.35, 0.9, H(k, seed + 8));
    const end: Pt = [p[0] + Math.cos(ang) * bl, p[1] + Math.sin(ang) * bl];
    const w = walk(seed + 31 * k, p, end, Math.max(4, Math.round(bl / 22)), 40);
    br.push(toD(w));
    if (big && H(k, seed + 9) < 0.6) {
      const j = Math.floor(w.length * 0.5), q = w[j], e2: Pt = [q[0] + side * bl * 0.35, q[1] + bl * 0.3];
      br.push(toD(walk(seed + 91 * k, q, e2, 5, 26)));
    }
  }
  const g = { main: toD(main), br };
  boltCache.set(key, g);
  return g;
};
type BoltSpec = { seed: number; a: Pt; b: Pt; s: number; big: boolean; op: number };
const Bolt: React.FC<{ B: BoltSpec; gold?: boolean }> = ({ B, gold }) => {
  const g = boltGeo(B.seed, B.a, B.b, B.big), sc = (B.big ? 2.1 : 1.35) * (gold ? 1.25 : 1);
  const glow = gold ? "#ffb15a" : "#8f6dff", mid = gold ? "#ffe1a8" : "#c7b6ff";
  return (
    <g opacity={B.op}>
      <circle cx={B.b[0]} cy={B.b[1]} r={70 * sc} fill="url(#sh-w-strike)" />
      <g filter="url(#sh-w-soft8)">
        <path d={g.main} stroke={glow} strokeWidth={18 * sc} fill="none" strokeLinejoin="round" opacity={0.75} />
        {g.br.map((d, i) => <path key={i} d={d} stroke={glow} strokeWidth={8 * sc} fill="none" opacity={0.6} />)}
      </g>
      <path d={g.main} stroke={mid} strokeWidth={6 * sc} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      {g.br.map((d, i) => <path key={i} d={d} stroke={mid} strokeWidth={2.6 * sc} fill="none" strokeLinejoin="round" strokeLinecap="round" />)}
      <path d={g.main} stroke="#ffffff" strokeWidth={2.4 * sc} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      {g.br.map((d, i) => <path key={`c${i}`} d={d} stroke="#fff" strokeWidth={1 * sc} fill="none" strokeLinejoin="round" />)}
    </g>
  );
};
/** bolts alive at t (world): visible 0-3 f, a re-strike flicker, then a quick fade */
const liveBolts = (t: number): BoltSpec[] => {
  const out: BoltSpec[] = [];
  BOLTS.forEach(([f, s, x], i) => {
    const d = wrap(t) - f;
    if (d < 0 || d >= 9) return;
    const op = d < 2 ? 1 : d < 3 ? 0.35 : d < 4 ? 0.85 : clamp(1 - (d - 4) / 5) * 0.4;
    const big = s >= 0.99;
    const b: Pt = big ? [TOWER.x, TOWER.topY] : [x, nearTopAt(x) + 4];
    const a: Pt = big ? [TOWER.x - 140, -260] : [x + (H(i, 61) - 0.5) * 260, 430 + H(i, 62) * 160];
    out.push({ seed: 500 + i * 17, a, b, s, big, op: op * lerp(0.6, 1, s) });
  });
  return out;
};
const lastBoltX = (t: number) => { let x = TOWER.x, best = 99; for (const [f, , bx] of BOLTS) { const d = wrap(t) - f; if (d >= 0 && d < best) { best = d; x = bx; } } return x; };

// ---------------------------------------------------------------- the far vista (sky, clouds, city, tower, bolts)
type SkyMode = "storm" | "final" | "empty";
type VistaOpt = { t: number; par: boolean; storm: number; flash: number; bolts: BoltSpec[]; mode: SkyMode; flashX: number };
const Lay: React.FC<{ o: VistaOpt; p: number; children: React.ReactNode }> = ({ o, p, children }) => (o.par ? <g transform={parT(o.t, p)}>{children}</g> : <g>{children}</g>);

const Vista: React.FC<{ o: VistaOpt }> = ({ o }) => {
  const { t, storm: s, flash: fl, mode } = o;
  const T = wrap(t);
  const final = mode === "final", empty = mode === "empty";
  const blink = (ph: number) => ((T + ph) % 46 < 9 ? 1 : 0.18);
  return (
    <g>
      {/* SKY */}
      <Lay o={o} p={0.08}>
        <rect x={-2600} y={-2200} width={6200} height={4200} fill={empty ? "url(#sh-w-skyGrey)" : final ? "url(#sh-w-skyFinal)" : "url(#sh-w-sky)"} />
        {!final && !empty && <rect x={-2600} y={-2200} width={6200} height={4200} fill="url(#sh-w-skyClear)" opacity={clamp(1 - s * 1.6)} />}
        {!final && !empty && <g opacity={clamp(1 - s * 1.5)}>
          {STARS.map((st, i) => <circle key={i} cx={f1(st.x)} cy={f1(st.y)} r={st.r} fill="#e9e6ff" opacity={0.45 + 0.4 * Math.sin(T * 0.12 + st.ph)} />)}
        </g>}
        {!final && !empty && <g opacity={lerp(1, 0.25, s)}>
          <circle cx={470} cy={300} r={120} fill="url(#sh-w-moonGlow)" />
          <circle cx={470} cy={300} r={38} fill="url(#sh-w-moon)" />
          <circle cx={458} cy={290} r={7} fill="#b9b4c8" opacity={0.5} /><circle cx={484} cy={312} r={5} fill="#b9b4c8" opacity={0.45} /><circle cx={476} cy={284} r={3.5} fill="#b9b4c8" opacity={0.4} />
        </g>}
        {fl > 0 && <ellipse cx={o.flashX} cy={final ? 380 : 520} rx={final ? 650 : 1100} ry={final ? 520 : 800} fill={final ? "url(#sh-w-cglowGold)" : "url(#sh-w-cglow)"} opacity={final ? 0.55 : Math.min(1, fl * 1.2)} />}
      </Lay>
      {/* CLOUD BANKS (density = storm) */}
      {BANKS.map((B, i) => {
        const th = [0, 0.1, 0.25, 0.4][i];
        const op = empty ? 0.3 : clamp(((s - th) / (1 - th)) * 1.3);
        if (op <= 0.01) return null;
        const dx = B.A * Math.sin((2 * Math.PI * T) / FILM + i * 1.7), dy = -(1 - s) * (260 + 120 * i);
        return (
          <Lay key={i} o={o} p={B.p}>
            <g transform={`translate(${f1(dx)} ${f1(dy)})`} opacity={op}>
              {BANK_EL[i]}
              {!empty && [0, 1, 2, 3, 4].map((k) => {
                const n = noise1(T * 0.33 + k * 5.1, 70 + i * 9 + k);
                const lit = clamp((n - 0.45) * 3) * s * 0.8;
                const gx = -300 + H(k, 80 + i) * 1800;
                return lit > 0.02 ? <ellipse key={k} cx={f1(gx)} cy={B.y - 30} rx={220} ry={110} fill="url(#sh-w-cglow)" opacity={lit} /> : null;
              })}
              {fl > 0 && <ellipse cx={o.flashX} cy={B.y - 20} rx={final ? 420 : 700} ry={final ? 170 : 260} fill={final ? "url(#sh-w-cglowGold)" : "url(#sh-w-cglow)"} opacity={final ? 0.7 : Math.min(1, fl * 1.6)} />}
            </g>
          </Lay>
        );
      })}
      {final && <Lay o={o} p={0.62}>
        <ellipse cx={TOWER.x} cy={TOWER.topY} rx={520} ry={400} fill="url(#sh-w-goldBloom)" />
        {Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2 + 0.2, L = 700 + H(i, 601) * 500, w = 0.035 + H(i, 602) * 0.03;
          return <polygon key={i} points={pts([[TOWER.x, TOWER.topY], [TOWER.x + Math.cos(a - w) * L, TOWER.topY + Math.sin(a - w) * L], [TOWER.x + Math.cos(a + w) * L, TOWER.topY + Math.sin(a + w) * L]])} fill="#ffd98a" opacity={0.07 + H(i, 603) * 0.06} />; })}
      </Lay>}
      {/* FAR + MID city, each with an aerial-perspective haze */}
      {[0, 1].map((li) => (
        <Lay key={li} o={o} p={li === 0 ? 0.36 : 0.5}>
          <g>
            {CITY[li].body}
            <path d={CITY[li].rim} stroke={final ? "#ffc27a" : LAYERS[li].rim} strokeWidth={li + 1} opacity={0.35 + fl * 0.65} />
            {CITY[li].win}
            {CITY[li].deco}
            {AIR[li].map((a, i) => <circle key={i} cx={f1(a.x)} cy={f1(a.y)} r={a.r} fill="#ff3b3b" opacity={blink(a.ph)} />)}
            {FLICK.filter((w) => w.li === li).map((w, i) => (noise1(T * 0.5, w.seed) > 0.1 ? <rect key={i} x={w.x} y={w.y} width={w.w} height={w.h} fill="#120f26" /> : null))}
          </g>
          <rect x={-2000} y={700} width={5000} height={900} fill={empty ? "url(#sh-w-hazeGrey)" : final ? "url(#sh-w-hazeFinal)" : "url(#sh-w-haze)"} opacity={li === 0 ? 0.75 : 0.55} />
        </Lay>
      ))}
      {/* NEAR city + THE TOWER + the bolts */}
      <Lay o={o} p={0.62}>
        <g>
          <ellipse cx={TOWER.x} cy={700} rx={170} ry={420} fill="url(#sh-w-towerGlow)" opacity={final ? 0 : 0.5} />
          {TowerStatic}
          {final && TW.map((sg, i) => <rect key={i} x={TX - sg.w / 2} y={sg.y1} width={3} height={sg.y0 - sg.y1} fill="#ffd27a" opacity={0.9} />)}
          {final && <polygon points={pts([[TX - 7, 562], [TX - 3, 562], [TX - 0.6, TOWER.topY + 6], [TX - 1.2, TOWER.topY + 6]])} fill="#fff1c8" />}
          <rect x={TX - 2} y={TOWER.topY - 2} width={4} height={4} fill="#ff3b3b" opacity={blink(3)} />
          <circle cx={TX} cy={TOWER.topY} r={9} fill="#ff3b3b" opacity={0.3 * blink(3)} />
          {CITY[2].body}
          {CITY[2].dim}
          <path d={CITY[2].rim} stroke={final ? "#ffc27a" : LAYERS[2].rim} strokeWidth={3} opacity={0.4 + fl * 0.6} />
          {CITY[2].win}
          {CITY[2].deco}
          {AIR[2].map((a, i) => <g key={i} opacity={blink(a.ph)}><circle cx={f1(a.x)} cy={f1(a.y)} r={a.r * 3} fill="#ff3b3b" opacity={0.25} /><circle cx={f1(a.x)} cy={f1(a.y)} r={a.r} fill="#ff5a5a" /></g>)}
          {FLICK.filter((w) => w.li === 2).map((w, i) => (noise1(T * 0.5, w.seed) > 0.1 ? <rect key={i} x={w.x} y={w.y} width={w.w} height={w.h} fill="#120f26" /> : null))}
          {fl > 0 && !final && <rect x={-2000} y={300} width={5000} height={1300} fill="#bfb0ff" opacity={fl * 0.16} />}
        </g>
        <rect x={-2000} y={1150} width={5000} height={450} fill="url(#sh-w-streetGlow)" opacity={empty ? 0.3 : 0.9} />
        {o.bolts.map((b, i) => <Bolt key={i} B={b} gold={final} />)}
      </Lay>
    </g>
  );
};

// ---------------------------------------------------------------- the rooftop: back props (mirrored about BACK)
const Railing = (() => {
  const posts: React.ReactNode[] = [];
  for (let x = -460; x < 1700; x += 92) posts.push(<rect key={x} x={x} y={RAIL_Y} width={5} height={PAR_TOP - RAIL_Y} fill="#3a3850" />);
  return (
    <g>
      {posts}
      <rect x={-480} y={RAIL_Y - 2} width={2200} height={6} fill="#4a4866" />
      <rect x={-480} y={RAIL_Y - 2} width={2200} height={1.6} fill="#c2bbef" opacity={0.7} />
      <rect x={-480} y={RAIL_Y + 30} width={2200} height={3.5} fill="#3d3b56" />
      <rect x={-480} y={RAIL_Y + 30} width={2200} height={1.2} fill="#a49ddb" opacity={0.5} />
    </g>
  );
})();
const Parapet = (() => {
  let joints = "", streaks = "";
  for (let x = -460; x < 1700; x += 170) joints += `M${x} ${PAR_TOP + 8}V${BACK}`;
  for (let i = 0; i < 70; i++) { const x = -460 + H(i, 91) * 2160; streaks += `M${f1(x)} ${PAR_TOP + 9}v${f1(10 + H(i, 92) * 50)}`; }
  return (
    <g>
      <rect x={-480} y={PAR_TOP} width={2200} height={BACK - PAR_TOP} fill="url(#sh-w-parapet)" />
      <path d={streaks} stroke="#0a0914" strokeWidth={3} opacity={0.5} />
      <path d={joints} stroke="#0b0a14" strokeWidth={2} />
      <rect x={-490} y={PAR_TOP - 8} width={2220} height={12} fill="#3a374f" />
      <rect x={-490} y={PAR_TOP - 8} width={2220} height={2.2} fill="#b2abe0" opacity={0.65} />
      <rect x={-490} y={PAR_TOP + 4} width={2220} height={4} fill="#000" opacity={0.45} />
    </g>
  );
})();
const Hut: React.FC<{ fl: number; t: number }> = ({ fl, t }) => {
  const x0 = -150, x1 = 150, top = 1110, bulbOn = 0.85 + 0.15 * noise1(wrap(t) * 0.8, 5);
  return (
    <g>
      <path d={`M60 ${top}L60 830M44 ${top}L60 900L76 ${top}M48 1040h24M52 960h16`} stroke="#3c3a55" strokeWidth={4} fill="none" />
      <path d={`M58 ${top}L58 830`} stroke="#a7a0dc" strokeWidth={1.2} opacity={0.6 + fl * 0.4} />
      <path d={`M60 900L420 ${RAIL_Y}M60 900L-300 ${RAIL_Y}`} stroke="#2a2840" strokeWidth={1.6} />
      <g transform={`translate(110 ${top - 6}) rotate(-28)`}><path d="M-26 0A26 14 0 0 0 26 0Z" fill="#4a4766" /><path d="M-26 0A26 14 0 0 0 26 0" stroke="#bdb6ea" strokeWidth={1.5} fill="none" opacity={0.6} /><rect x={-2} y={0} width={4} height={14} fill="#2e2c44" /></g>
      <polygon points={pts([[x1, top], [x1 + 38, top + 14], [x1 + 38, BACK + 4], [x1, BACK]])} fill="#14131e" />
      <rect x={x0} y={top} width={x1 - x0} height={BACK - top} fill="url(#sh-w-hut)" />
      <rect x={x0 - 10} y={top - 14} width={x1 - x0 + 50} height={16} fill="#2c2a3e" />
      <rect x={x0 - 10} y={top - 14} width={x1 - x0 + 50} height={2.4} fill="#c8c1f2" opacity={0.55 + fl * 0.45} />
      <rect x={14} y={1210} width={96} height={BACK - 1210} fill="#0b0a10" />
      <rect x={18} y={1214} width={22} height={BACK - 1214} fill="#ffb562" opacity={0.85 * bulbOn} />
      <polygon points={pts([[40, 1214], [104, 1206], [104, BACK + 4], [40, BACK]])} fill="#262433" />
      <circle cx={92} cy={1300} r={3} fill="#8a84b0" />
      <circle cx={62} cy={1188} r={150} fill="url(#sh-w-bulbGlow)" opacity={bulbOn} />
      <rect x={56} y={1172} width={12} height={8} fill="#3a374f" />
      <circle cx={62} cy={1188} r={8} fill="#fff1cc" opacity={bulbOn} />
      <path d="M53 1182A10 10 0 0 0 71 1182M54 1192h16" stroke="#3a374f" strokeWidth={1.5} fill="none" />
      <polygon points={pts([[50, 1196], [74, 1196], [190, BACK], [-60, BACK]])} fill="url(#sh-w-cone)" opacity={0.55 * bulbOn} />
      {/* green exit lamp over the door, red extinguisher cabinet on the wall */}
      <rect x={34} y={1146} width={56} height={20} rx={3} fill="#38ff8f" opacity={0.95} /><rect x={40} y={1151} width={18} height={10} fill="#eafff2" opacity={0.8} />
      <ellipse cx={62} cy={1156} rx={70} ry={34} fill="#38ff8f" opacity={0.14} />
      <rect x={-104} y={1230} width={40} height={62} rx={3} fill="#c81e2a" /><rect x={-104} y={1230} width={40} height={3} fill="#ff8a8a" opacity={0.8} /><rect x={-98} y={1240} width={28} height={44} fill="#8a0f18" /><rect x={-90} y={1246} width={12} height={32} rx={5} fill="#ff3b3b" />
      <rect x={-110} y={top - 70} width={26} height={70} fill="#24223a" /><rect x={-116} y={top - 78} width={38} height={10} fill="#33314b" /><rect x={-116} y={top - 78} width={38} height={1.6} fill="#c8c1f2" opacity={0.5} />
    </g>
  );
};
const AC: React.FC<{ x0: number; x1: number; base: number; top: number; fl: number; t: number; seed: number }> = ({ x0, x1, base, top, fl, t, seed }) => {
  const w = x1 - x0, h = base - top, fr = Math.min(w, h) * 0.34, cx = x0 + w * 0.36, cy = top + h * 0.52, depth = h * 0.22;
  const spin = (wrap(t) * 9 + seed * 40) % 360;
  return (
    <g>
      <rect x={x0 + 6} y={base - 4} width={w} height={8} fill="#000" opacity={0.5} />
      <polygon points={pts([[x0, top], [x0 + depth * 0.6, top - depth], [x1 + depth * 0.6, top - depth], [x1, top]])} fill="#a7a4c2" />
      <polygon points={pts([[x1, top], [x1 + depth * 0.6, top - depth], [x1 + depth * 0.6, base - depth], [x1, base]])} fill="#3a3850" />
      <rect x={x0} y={top} width={w} height={h} fill="url(#sh-w-metal)" />
      <rect x={x0} y={top} width={w} height={2} fill="#d6d0ff" opacity={0.55 + fl * 0.45} />
      <polygon points={pts([[x0, top], [x0 + depth * 0.6, top - depth], [x1 + depth * 0.6, top - depth]])} fill="none" stroke="#c9c2f5" strokeWidth={1.2} opacity={0.35 + fl * 0.5} />
      <circle cx={cx} cy={cy} r={fr} fill="#0d0c16" />
      <g transform={`translate(${f1(cx)} ${f1(cy)}) rotate(${f1(spin)})`}>{[0, 120, 240].map((a) => <ellipse key={a} cx={0} cy={-fr * 0.45} rx={fr * 0.22} ry={fr * 0.5} fill="#2e2c44" transform={`rotate(${a})`} />)}</g>
      <circle cx={cx} cy={cy} r={fr} fill="none" stroke="#5c5a7c" strokeWidth={3} />
      {[-0.5, 0, 0.5].map((k) => <line key={k} x1={cx - fr} y1={cy + fr * k} x2={cx + fr} y2={cy + fr * k} stroke="#4a4866" strokeWidth={1.2} />)}
      {Array.from({ length: 6 }, (_, i) => <rect key={i} x={x0 + w * 0.7} y={top + h * (0.18 + i * 0.12)} width={w * 0.22} height={h * 0.05} fill="#15141f" />)}
      <rect x={x0 + 8} y={base - 3} width={14} height={6} fill="#26243a" /><rect x={x1 - 22} y={base - 3} width={14} height={6} fill="#26243a" />
    </g>
  );
};
const Tank: React.FC<{ fl: number }> = ({ fl }) => {
  const cx = 1080, r = 72, b0 = 1110, b1 = 1250;
  let staves = ""; for (let k = -0.8; k <= 0.81; k += 0.2) staves += `M${f1(cx + k * r)} ${b0 + 4}V${b1 - 2}`;
  return (
    <g>
      <path d={`M${cx - 58} ${BACK}L${cx - 50} ${b1}M${cx + 58} ${BACK}L${cx + 50} ${b1}M${cx - 18} ${BACK}L${cx - 16} ${b1}M${cx + 18} ${BACK}L${cx + 16} ${b1}`} stroke="#2a2840" strokeWidth={7} />
      <path d={`M${cx - 56} ${BACK - 10}L${cx + 50} ${b1 + 20}M${cx + 56} ${BACK - 10}L${cx - 50} ${b1 + 20}M${cx - 54} ${1320}H${cx + 54}`} stroke="#24223a" strokeWidth={3} />
      <rect x={cx - r - 6} y={b1 - 4} width={2 * r + 12} height={10} fill="#1d1c2c" />
      <rect x={cx - r} y={b0} width={2 * r} height={b1 - b0} fill="url(#sh-w-tank)" />
      <path d={staves} stroke="#120f1e" strokeWidth={1.4} opacity={0.6} />
      {[b0 + 30, b0 + 75, b0 + 120].map((y) => <rect key={y} x={cx - r} y={y} width={2 * r} height={4} fill="#3c3956" />)}
      <polygon points={pts([[cx - r - 8, b0 + 2], [cx, b0 - 46], [cx + r + 8, b0 + 2]])} fill="#2e2b44" />
      <polygon points={pts([[cx - r - 8, b0 + 2], [cx, b0 - 46], [cx - 10, b0 + 2]])} fill="#4c4870" />
      <line x1={cx - r} y1={b0 + 6} x2={cx - r} y2={b1} stroke="#c9c2f5" strokeWidth={2} opacity={0.45 + fl * 0.55} />
      <path d={`M${cx - r - 8} ${b0 + 2}L${cx} ${b0 - 46}`} stroke="#d6d0ff" strokeWidth={1.4} opacity={0.5 + fl * 0.5} />
      <path d={`M${cx + 40} ${b0 - 18}V${b1 + 40}M${cx + 52} ${b0 - 12}V${b1 + 40}`} stroke="#3a3850" strokeWidth={2} />
    </g>
  );
};
const Cables = <path d={`M185 1360C260 1400 330 1396 420 1394S700 1400 790 1392M-150 1340C-60 1392 60 1398 120 1394M905 1600C860 1660 760 1690 640 1700`} stroke="#07060c" strokeWidth={4} fill="none" />;
const BackProps: React.FC<{ t: number; fl: number }> = ({ t, fl }) => (
  <g>
    {Railing}
    {Parapet}
    <Tank fl={fl} />
    <AC x0={770} x1={890} base={BACK + 6} top={1318} fl={fl} t={t} seed={1} />
    <Hut fl={fl} t={t} />
    {/* a tarp-covered crate stack by the tank */}
    <rect x={928} y={1338} width={74} height={BACK - 1338} fill="#1e5a8a" /><path d={`M926 1340Q965 1328 1004 1340L1004 1352Q965 1344 926 1352Z`} fill="#4a9ad0" /><path d="M940 1342V1388M985 1342V1388" stroke="#0e2f4a" strokeWidth={2} />
    <rect x={938} y={1300} width={52} height={40} fill="#8a5a2a" /><rect x={938} y={1300} width={52} height={3} fill="#e0a868" opacity={0.7} /><path d="M938 1320H990" stroke="#4a2e12" strokeWidth={2} />
    {[[470, 1360], [540, 1372]].map(([x, y]) => <g key={x}><rect x={x} y={y} width={10} height={BACK - y} fill="#24223a" /><rect x={x - 8} y={y - 8} width={26} height={9} rx={3} fill="#3a3852" /><rect x={x - 8} y={y - 8} width={26} height={1.5} fill="#c8c1f2" opacity={0.5} /></g>)}
  </g>
);
const Cone: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-22} y={-6} width={44} height={8} rx={2} fill="#d2561a" />
    <polygon points="-15,-6 15,-6 4,-62 -4,-62" fill="#ff7a2a" />
    <polygon points="-11,-22 11,-22 8.5,-34 -8.5,-34" fill="#f4f1ea" />
    <polygon points="-6.5,-44 6.5,-44 5,-52 -5,-52" fill="#f4f1ea" />
    <polygon points="-15,-6 -4,-62 -1,-62 -8,-6" fill="#ffb27a" opacity={0.6} />
  </g>
);
const FrontProps: React.FC<{ t: number; fl: number }> = ({ t, fl }) => (
  <g>
    <Cone x={120} y={1452} s={0.9} />
    <Cone x={1110} y={1500} s={1} />
    <AC x0={FRONT_AC.x0} x1={FRONT_AC.x1} base={FRONT_AC.base} top={FRONT_AC.top} fl={fl} t={t} seed={2} />
    <rect x={-300} y={1700} width={420} height={14} fill="#2c2a40" /><rect x={-300} y={1700} width={420} height={2.4} fill="#cfc8f8" opacity={0.45 + fl * 0.5} />
    {[-240, -100, 40].map((x) => <rect key={x} x={x} y={1712} width={8} height={26} fill="#1c1b2a" />)}
  </g>
);

// ---------------------------------------------------------------- floor
const PUDDLES: [number, number, number, number][] = [[430, 1622, 170, 22], [830, 1712, 210, 26], [140, 1850, 240, 32], [700, 1975, 280, 36], [1000, 1478, 120, 13], [300, 1450, 120, 12], [-120, 1560, 180, 20]];
const vistaOpt = (t: number): VistaOpt => ({ t, par: true, storm: stormAt(wrap(t)), flash: flashAt(wrap(t)), bolts: liveBolts(t), mode: "storm", flashX: lastBoltX(t) });

export const WorldDefs: React.FC = () => (
  <defs>
    <linearGradient id="sh-w-sky" gradientUnits="userSpaceOnUse" x1="0" y1="-300" x2="0" y2="1350">
      <stop offset="0" stopColor="#060820" /><stop offset="0.35" stopColor="#12143e" /><stop offset="0.62" stopColor="#2a1d5c" /><stop offset="0.82" stopColor="#4a2a72" /><stop offset="0.94" stopColor="#7a3f7e" /><stop offset="1" stopColor="#a8587c" />
    </linearGradient>
    <linearGradient id="sh-w-skyClear" gradientUnits="userSpaceOnUse" x1="0" y1="-300" x2="0" y2="1350">
      <stop offset="0" stopColor="#03051a" /><stop offset="0.5" stopColor="#0c1240" /><stop offset="0.8" stopColor="#2a2462" /><stop offset="1" stopColor="#6a4a8a" />
    </linearGradient>
    <linearGradient id="sh-w-skyFinal" gradientUnits="userSpaceOnUse" x1="0" y1="-200" x2="0" y2="1350">
      <stop offset="0" stopColor="#0c0630" /><stop offset="0.3" stopColor="#2a1260" /><stop offset="0.55" stopColor="#56207a" /><stop offset="0.78" stopColor="#8a2f7a" /><stop offset="0.92" stopColor="#c0507a" /><stop offset="1" stopColor="#e0806a" />
    </linearGradient>
    <linearGradient id="sh-w-skyGrey" gradientUnits="userSpaceOnUse" x1="0" y1="-300" x2="0" y2="1350">
      <stop offset="0" stopColor="#4a4d55" /><stop offset="0.6" stopColor="#6c7079" /><stop offset="1" stopColor="#8c9098" />
    </linearGradient>
    {BANKS.map((B, i) => (
      <linearGradient key={i} id={`sh-w-cl${i}`} gradientUnits="userSpaceOnUse" x1="0" y1={B.y - B.r1 * 1.3} x2="0" y2={B.y + B.r0}>
        <stop offset="0" stopColor={mix(B.top, "#ffffff", 0.12)} /><stop offset="0.3" stopColor={B.top} /><stop offset="0.8" stopColor={B.bot} />
      </linearGradient>
    ))}
    <radialGradient id="sh-w-cglow"><stop offset="0" stopColor="#efe8ff" stopOpacity="0.95" /><stop offset="0.35" stopColor="#a78bff" stopOpacity="0.55" /><stop offset="1" stopColor="#6a4cff" stopOpacity="0" /></radialGradient>
    <radialGradient id="sh-w-cglowGold"><stop offset="0" stopColor="#fff4d8" stopOpacity="1" /><stop offset="0.35" stopColor="#ffb15a" stopOpacity="0.6" /><stop offset="1" stopColor="#c0508a" stopOpacity="0" /></radialGradient>
    <radialGradient id="sh-w-goldBloom"><stop offset="0" stopColor="#fff6dd" stopOpacity="0.95" /><stop offset="0.18" stopColor="#ffcf5a" stopOpacity="0.6" /><stop offset="0.55" stopColor="#ff8a4a" stopOpacity="0.22" /><stop offset="1" stopColor="#a03a8a" stopOpacity="0" /></radialGradient>
    <radialGradient id="sh-w-strike"><stop offset="0" stopColor="#ffffff" stopOpacity="1" /><stop offset="0.25" stopColor="#d9ccff" stopOpacity="0.7" /><stop offset="1" stopColor="#8f6dff" stopOpacity="0" /></radialGradient>
    <radialGradient id="sh-w-moon" cx="0.4" cy="0.4"><stop offset="0" stopColor="#fbf8ff" /><stop offset="0.7" stopColor="#dcd8ea" /><stop offset="1" stopColor="#b9b4cc" /></radialGradient>
    <radialGradient id="sh-w-moonGlow"><stop offset="0" stopColor="#d8d0ff" stopOpacity="0.5" /><stop offset="1" stopColor="#d8d0ff" stopOpacity="0" /></radialGradient>
    <radialGradient id="sh-w-towerGlow"><stop offset="0" stopColor="#9fb4ff" stopOpacity="0.55" /><stop offset="1" stopColor="#6a5aff" stopOpacity="0" /></radialGradient>
    <linearGradient id="sh-w-tower" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#3a3670" /><stop offset="0.12" stopColor="#24214c" /><stop offset="1" stopColor="#0f0d24" /></linearGradient>
    <linearGradient id="sh-w-haze" gradientUnits="userSpaceOnUse" x1="0" y1="700" x2="0" y2="1600"><stop offset="0" stopColor="#5a3a86" stopOpacity="0" /><stop offset="0.45" stopColor="#5a3a86" stopOpacity="0.25" /><stop offset="0.7" stopColor="#8a4a7e" stopOpacity="0.55" /><stop offset="1" stopColor="#3a2250" stopOpacity="0.9" /></linearGradient>
    <linearGradient id="sh-w-hazeFinal" gradientUnits="userSpaceOnUse" x1="0" y1="700" x2="0" y2="1600"><stop offset="0" stopColor="#6a2a7a" stopOpacity="0" /><stop offset="0.5" stopColor="#7a3070" stopOpacity="0.25" /><stop offset="1" stopColor="#2a0f3a" stopOpacity="0.85" /></linearGradient>
    <linearGradient id="sh-w-hazeGrey" gradientUnits="userSpaceOnUse" x1="0" y1="700" x2="0" y2="1600"><stop offset="0" stopColor="#8a8e96" stopOpacity="0" /><stop offset="1" stopColor="#8a8e96" stopOpacity="0.8" /></linearGradient>
    <linearGradient id="sh-w-streetGlow" gradientUnits="userSpaceOnUse" x1="0" y1="1150" x2="0" y2="1600"><stop offset="0" stopColor="#ff9a52" stopOpacity="0" /><stop offset="0.5" stopColor="#d8724e" stopOpacity="0.28" /><stop offset="1" stopColor="#7a3a5a" stopOpacity="0.6" /></linearGradient>
    {[["#ff4fa0", "#7a2cff"], ["#1fd4ff", "#2a5cff"], ["#ffb02e", "#ff4a3a"], ["#7dff9a", "#1fa0ff"]].map(([a, b], i) => (
      <linearGradient key={i} id={`sh-w-bb${i}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
    ))}
    <linearGradient id="sh-w-parapet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c2a3e" /><stop offset="1" stopColor="#14131e" /></linearGradient>
    <linearGradient id="sh-w-hut" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#1c1b28" /><stop offset="0.7" stopColor="#2a2838" /><stop offset="1" stopColor="#36344a" /></linearGradient>
    <linearGradient id="sh-w-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8f8ca8" /><stop offset="0.45" stopColor="#64617e" /><stop offset="1" stopColor="#34324a" /></linearGradient>
    <linearGradient id="sh-w-tank" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#4c4870" /><stop offset="0.3" stopColor="#38345a" /><stop offset="1" stopColor="#15132a" /></linearGradient>
    <radialGradient id="sh-w-bulbGlow"><stop offset="0" stopColor="#ffd38a" stopOpacity="0.85" /><stop offset="0.25" stopColor="#ffa94a" stopOpacity="0.35" /><stop offset="1" stopColor="#ff8a3a" stopOpacity="0" /></radialGradient>
    <linearGradient id="sh-w-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffc879" stopOpacity="0.5" /><stop offset="1" stopColor="#ffa94a" stopOpacity="0.08" /></linearGradient>
    <linearGradient id="sh-w-floor" gradientUnits="userSpaceOnUse" x1="0" y1={BACK} x2="0" y2="2400"><stop offset="0" stopColor="#0d0c1a" /><stop offset="0.4" stopColor="#08070f" /><stop offset="1" stopColor="#030306" /></linearGradient>
    <linearGradient id="sh-w-fadeG" gradientUnits="userSpaceOnUse" x1="0" y1={BACK} x2="0" y2="2350"><stop offset="0" stopColor="#fff" stopOpacity="1" /><stop offset="0.55" stopColor="#fff" stopOpacity="0.7" /><stop offset="1" stopColor="#fff" stopOpacity="0.2" /></linearGradient>
    <mask id="sh-w-fade" maskUnits="userSpaceOnUse" x="-3000" y={BACK} width="8000" height="3000"><rect x={-3000} y={BACK} width={8000} height={3000} fill="url(#sh-w-fadeG)" /></mask>
    <mask id="sh-w-dry" maskUnits="userSpaceOnUse" x="-3000" y={BACK} width="8000" height="3000">
      <rect x={-3000} y={BACK} width={8000} height={3000} fill="#fff" />
      {PUDDLES.map(([x, y, rx, ry], i) => <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="#000" />)}
    </mask>
    <pattern id="sh-w-hazard" patternUnits="userSpaceOnUse" width="32" height="12" patternTransform="skewX(-40)"><rect width="32" height="12" fill="#f2c21a" /><rect width="16" height="12" fill="#141218" /></pattern>
    <clipPath id="sh-w-floorClip"><rect x={-3000} y={BACK} width={8000} height={3000} /></clipPath>
    <radialGradient id="sh-w-vign" cx="0.5" cy="0.48" r="0.75"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.62" /></radialGradient>
    <radialGradient id="sh-w-drop" cx="0.42" cy="0.38"><stop offset="0" stopColor="#ffffff" stopOpacity="0.05" /><stop offset="0.7" stopColor="#cfc6ff" stopOpacity="0.12" /><stop offset="0.92" stopColor="#ffffff" stopOpacity="0.5" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></radialGradient>
    <radialGradient id="sh-w-dropDark" cx="0.55" cy="0.6"><stop offset="0" stopColor="#000" stopOpacity="0.25" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
    <filter id="sh-w-refl" filterUnits="userSpaceOnUse" x="-1200" y={BACK - 20} width="3800" height="1400">
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.09" numOctaves="1" seed="4" result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" result="d" />
      <feGaussianBlur in="d" stdDeviation="0.6 0.9" />
    </filter>
    <filter id="sh-w-soft8" x="-60%" y="-20%" width="220%" height="140%"><feGaussianBlur stdDeviation="8" /></filter>
    <filter id="sh-w-soft12" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12" /></filter>
    <filter id="sh-w-soft2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.5" /></filter>
    <filter id="sh-w-soft6" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="7" /></filter>
    <filter id="sh-w-smear" x="-20%" y="-10%" width="140%" height="120%"><feGaussianBlur stdDeviation="34 3" /></filter>
    <filter id="sh-w-grey"><feColorMatrix type="saturate" values="0.08" /></filter>
    <filter id="sh-w-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="1" /><feColorMatrix type="saturate" values="0" /></filter>
    <radialGradient id="sh-w-pgBody" cx="0.35" cy="0.35"><stop offset="0" stopColor="#b9bcc4" /><stop offset="0.55" stopColor="#8d9099" /><stop offset="1" stopColor="#4a4c54" /></radialGradient>
    <radialGradient id="sh-w-pgNeck" cx="0.4" cy="0.5"><stop offset="0" stopColor="#4fae8a" /><stop offset="0.5" stopColor="#7a4f9a" /><stop offset="1" stopColor="#5a5d66" stopOpacity="0" /></radialGradient>
  </defs>
);

/** sky, clouds, lightning, city, the tower, the rooftop + dressing + the mirror floor reflection */
export const WorldBack: React.FC<{ t: number }> = ({ t }) => {
  const T = wrap(t), o = vistaOpt(t), fl = o.flash, s = o.storm, v = view(t), c = cam(t);
  const vpX = c.cx, vpY = 1120;
  let seams = "";
  for (let x = -1400; x < 2600; x += 150) { const k = (2400 - vpY) / (BACK - vpY); seams += `M${x} ${BACK}L${f1(vpX + (x - vpX) * k)} 2400`; }
  for (let j = 0; j < 9; j++) { const y = vpY + (BACK - vpY) * Math.pow(1.32, j + 1); if (y > 2400) break; seams += `M-3000 ${f1(y)}H5000`; }
  const rip: React.ReactNode[] = [];
  const nR = Math.round(46 * s);
  for (let i = 0; i < nR; i++) {
    const per = 16 + Math.floor(H(i, 201) * 10), ph = Math.floor(H(i, 202) * per), cyc = Math.floor((T + ph) / per), a = ((T + ph) % per) / per;
    const x = lerp(v.x0, v.x1, H(i * 7 + cyc, 203)), y = lerp(BACK + 20, Math.min(v.y1, 2300), Math.pow(H(i * 7 + cyc, 204), 0.8));
    const sc = 0.6 + (y - BACK) / 900;
    rip.push(<ellipse key={i} cx={f1(x)} cy={f1(y)} rx={f1(a * 22 * sc)} ry={f1(a * 5 * sc)} fill="none" stroke="#cfc6ff" strokeWidth={1.2} opacity={(1 - a) * 0.55} />);
  }
  return (
    <g>
      <Vista o={o} />
      <rect x={-3000} y={BACK} width={8000} height={3000} fill="url(#sh-w-floor)" />
      {/* THE MIRROR: everything, flipped about its own base, blurred a hair, rippled, fading toward the front */}
      <g mask="url(#sh-w-fade)">
        <g clipPath="url(#sh-w-floorClip)" opacity={0.62}>
          <g filter="url(#sh-w-refl)">
            <g transform={flip(BACK)}><Vista o={o} /><BackProps t={t} fl={fl} /></g>
            <g transform={flip(FRONT_AC.base)}><FrontProps t={t} fl={fl} /></g>
            <g transform={flip(FLOOR_Y)}><CastForMirror t={t} /></g>
          </g>
        </g>
      </g>
      <g mask="url(#sh-w-dry)"><rect x={-3000} y={BACK} width={8000} height={3000} fill="#0b0a14" opacity={0.3} /></g>
      <path d={seams} stroke="#000" strokeWidth={2} opacity={0.35} clipPath="url(#sh-w-floorClip)" />
      <rect x={-600} y={BACK + 16} width={2400} height={12} fill="url(#sh-w-hazard)" opacity={0.85} />
      <rect x={-600} y={BACK + 16} width={2400} height={1.5} fill="#fff3a0" opacity={0.5} />
      {PUDDLES.map(([x, y, rx, ry], i) => <path key={i} d={`M${x - rx} ${y}A${rx} ${ry} 0 0 1 ${x + rx} ${y}`} fill="none" stroke="#b9b0ee" strokeWidth={1.3} opacity={0.22 + fl * 0.4} />)}
      <ellipse cx={70} cy={BACK + 40} rx={220} ry={46} fill="url(#sh-w-bulbGlow)" opacity={0.5} />
      <rect x={-3000} y={BACK} width={8000} height={10} fill="#000" opacity={0.55} />
      {fl > 0 && <rect x={-3000} y={BACK} width={8000} height={3000} fill="#c8bbff" opacity={fl * 0.14} />}
      <g>{rip}</g>
      <BackProps t={t} fl={fl} />
      <FrontProps t={t} fl={fl} />
      {Cables}
    </g>
  );
};

/** rain streaks, splashes, drips off the railing (in front of the figures; thin, never hiding bodies) */
export const WorldFront: React.FC<{ t: number }> = ({ t }) => {
  const T = wrap(t), s = stormAt(T), v = view(t);
  if (s <= 0.01) return null;
  const W = v.x1 - v.x0, Hh = v.y1 - v.y0, n = Math.round(240 * s), wind = 0.22 + 0.08 * Math.sin(T * 0.05);
  let streaks = "", bright = "";
  for (let i = 0; i < n; i++) {
    const sp = 38 + H(i, 301) * 26, len = 34 + H(i, 302) * 46;
    const y = v.y0 + ((H(i, 303) * Hh + T * sp) % (Hh + 100)) - 50;
    const x = v.x0 + ((H(i, 304) * W + (y - v.y0) * wind) % W);
    const d = `M${f1(x)} ${f1(y)}l${f1(-len * wind)} ${f1(-len)}`;
    if (H(i, 305) < 0.25) bright += d; else streaks += d;
  }
  const spl: React.ReactNode[] = [];
  for (let i = 0; i < Math.round(36 * s); i++) {
    const per = 9, ph = Math.floor(H(i, 311) * per), cyc = Math.floor((T + ph) / per), a = ((T + ph) % per) / per;
    const x = lerp(v.x0, v.x1, H(i * 5 + cyc, 312)), y = lerp(BACK + 10, Math.min(v.y1, 2200), H(i * 5 + cyc, 313));
    const h = 10 * Math.sin(a * Math.PI) * (0.6 + (y - BACK) / 800);
    spl.push(<path key={i} d={`M${f1(x - 6)} ${f1(y)}q-2 ${f1(-h)} -5 ${f1(-h * 0.6)}M${f1(x + 6)} ${f1(y)}q2 ${f1(-h)} 5 ${f1(-h * 0.6)}M${f1(x)} ${f1(y - 1)}v${f1(-h * 1.2)}`} stroke="#ddd6ff" strokeWidth={1.4} fill="none" opacity={(1 - a) * 0.6} />);
  }
  let drips = "";
  for (let i = 0; i < 26; i++) {
    const x = -460 + i * 92 + 2.5, per = 22 + Math.floor(H(i, 321) * 18), a = ((T + H(i, 322) * per) % per) / per;
    const y = RAIL_Y + 6 + a * a * (PAR_TOP - RAIL_Y - 10);
    if (x > v.x0 && x < v.x1) drips += `M${f1(x)} ${f1(y)}v5`;
  }
  return (
    <g>
      <path d={streaks} stroke="#b8b0e6" strokeWidth={1.4} opacity={0.32} strokeLinecap="round" />
      <path d={bright} stroke="#e8e4ff" strokeWidth={1.8} opacity={0.5} strokeLinecap="round" />
      {drips && <path d={drips} stroke="#d8d2ff" strokeWidth={2.4} opacity={0.7 * s} strokeLinecap="round" />}
      {spl}
    </g>
  );
};

/** screen space: lightning wash, vignette, grain, raindrops on the lens. Nothing during FREEZE (the HUD owns the screen). */
export const ScreenFX: React.FC<{ t: number }> = ({ t }) => {
  const T = wrap(t);
  if (T >= FREEZE[0] && T <= FREEZE[1]) return null;
  const fl = flashAt(T), s = stormAt(T);
  const drops: React.ReactNode[] = [];
  for (let i = 0; i < Math.round(12 * s); i++) {
    const per = 70 + Math.floor(H(i, 401) * 60), ph = Math.floor(H(i, 402) * per), cyc = Math.floor((T + ph) / per), a = ((T + ph) % per) / per;
    const x = 60 + H(i * 3 + cyc, 403) * 960, y0 = 120 + H(i * 3 + cyc, 404) * 1600, r = 9 + H(i * 3 + cyc, 405) * 22;
    const y = y0 + (a > 0.6 ? (a - 0.6) * 260 : 0), op = Math.min(1, a * 6, (1 - a) * 4) * 0.9;
    if (Math.abs(x - 540) < 200 && y > 700 && y < 1500) continue;
    drops.push(<g key={i} opacity={op}><ellipse cx={f1(x + 1)} cy={f1(y + 2)} rx={r} ry={r * 1.08} fill="url(#sh-w-dropDark)" /><ellipse cx={f1(x)} cy={f1(y)} rx={r} ry={r * 1.08} fill="url(#sh-w-drop)" /><ellipse cx={f1(x - r * 0.35)} cy={f1(y - r * 0.4)} rx={r * 0.22} ry={r * 0.14} fill="#fff" opacity={0.7} /></g>);
  }
  return (
    <g pointerEvents="none">
      {fl > 0 && <rect width={1080} height={1920} fill="#d6ccff" opacity={fl * 0.2} style={{ mixBlendMode: "screen" }} />}
      {drops}
      <rect width={1080} height={1920} fill="url(#sh-w-vign)" />
      <rect width={1080} height={1920} filter="url(#sh-w-grain)" opacity={0.045} transform={`translate(${(T * 37) % 13} ${(T * 53) % 11})`} />
    </g>
  );
};

// ---------------------------------------------------------------- PhotoScene: the view toward the tower, as a photo
const Pigeon: React.FC<{ x: number; y: number; w: number; h: number }> = ({ x, y, w, h }) => {
  const cx = x + w * 0.58, cy = y + h * 0.62, R = Math.max(w, h) * 0.5;
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={R * 0.78} ry={R * 0.9} fill="url(#sh-w-pgBody)" />
      <ellipse cx={cx - R * 0.12} cy={cy - R * 0.68} rx={R * 0.5} ry={R * 0.38} fill="url(#sh-w-pgNeck)" />
      <ellipse cx={cx - R * 0.2} cy={cy - R * 0.9} rx={R * 0.34} ry={R * 0.3} fill="#6d7078" />
      <path d={`M${cx + R * 0.05} ${cy - R * 0.35}C${cx + R * 0.7} ${cy - R * 0.4} ${cx + R * 0.95} ${cy + R * 0.2} ${cx + R * 0.9} ${cy + R * 0.95}L${cx + R * 0.1} ${cy + R * 0.9}C${cx - R * 0.05} ${cy + R * 0.3} ${cx - R * 0.05} ${cy - R * 0.1} ${cx + R * 0.05} ${cy - R * 0.35}Z`} fill="#7b7f88" />
      {[0.15, 0.4, 0.62].map((k, i) => <path key={i} d={`M${cx + R * (0.05 + k * 0.2)} ${cy + R * (k - 0.1)}Q${cx + R * 0.55} ${cy + R * (k + 0.05)} ${cx + R * 0.92} ${cy + R * (k + 0.1)}`} stroke="#3a3c44" strokeWidth={R * 0.07} fill="none" opacity={0.85} />)}
      {Array.from({ length: 7 }, (_, i) => <path key={`f${i}`} d={`M${cx + R * (0.15 + i * 0.11)} ${cy + R * 0.95}q${R * 0.05} ${R * 0.12} ${R * 0.11} 0`} stroke="#5a5d66" strokeWidth={R * 0.02} fill="#8a8e97" />)}
      <ellipse cx={cx - R * 0.45} cy={cy - R * 0.1} rx={R * 0.18} ry={R * 0.5} fill="#c8cbd2" opacity={0.35} />
    </g>
  );
};

const PHOTO_BOLT_TOWER: BoltSpec = { seed: 919, a: [TOWER.x - 150, -260], b: [TOWER.x, TOWER.topY], s: 1, big: true, op: 1 };
/** a PHOTO of the view toward the tower drawn into a w x h box at (0,0) */
export const PhotoScene: React.FC<{ kind: PreviewKind; w: number; h: number; t: number }> = ({ kind, w, h }) => {
  const asp = w / h;
  let sh = kind === "empty" ? 2000 : kind === "final" ? 1160 : 1000;
  const cy = kind === "empty" ? 820 : kind === "final" ? 640 : 820, cx = kind === "final" ? TOWER.x : TOWER.x - 20;
  let sw = sh * asp;
  if (sw > 2600) { sw = 2600; sh = sw / asp; }
  const box = { x: cx - sw / 2, y: cy - sh / 2 };
  const vb = `${f1(box.x)} ${f1(box.y)} ${f1(sw)} ${f1(sh)}`;
  const base: VistaOpt = { t: 200, par: false, storm: 1, flash: 0, bolts: [], mode: "storm", flashX: TOWER.x };
  let body: React.ReactNode;
  switch (kind) {
    case "smear":
      body = <g filter="url(#sh-w-smear)" transform={`rotate(-4 ${cx} ${cy})`}><Vista o={{ ...base, t: 12 }} /></g>;
      break;
    case "black":
      body = <g>
        <rect x={box.x} y={box.y} width={sw} height={sh} fill="#040307" />
        <g opacity={0.09}><Vista o={{ ...base, t: 80 }} /></g>
        {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={f1(box.x + H(i, 501) * sw)} cy={f1(box.y + sh * (0.45 + H(i, 502) * 0.5))} r={2 + H(i, 503) * 3} fill="#ffb866" opacity={0.18 + H(i, 504) * 0.2} />)}
      </g>;
      break;
    case "rain":
      body = <g>
        <g filter="url(#sh-w-soft2)"><Vista o={{ ...base, t: 140 }} /></g>
        {Array.from({ length: 16 }, (_, i) => {
          const x = box.x + H(i, 511) * sw, y = box.y + H(i, 512) * sh, r = sw * (0.05 + H(i, 513) * 0.09);
          return <g key={i}><path d={`M${f1(x)} ${f1(y)}v${f1(r * 2.5)}`} stroke="#cfc6ff" strokeWidth={r * 0.35} opacity={0.12} strokeLinecap="round" /><ellipse cx={f1(x)} cy={f1(y)} rx={r} ry={r * 1.1} fill="url(#sh-w-drop)" /><ellipse cx={f1(x)} cy={f1(y)} rx={r} ry={r * 1.1} fill="#a59ce0" opacity={0.16} /><ellipse cx={f1(x - r * 0.3)} cy={f1(y - r * 0.4)} rx={r * 0.2} ry={r * 0.12} fill="#fff" opacity={0.75} /></g>;
        })}
      </g>;
      break;
    case "pigeon":
      body = <g>
        <g filter="url(#sh-w-soft6)"><Vista o={{ ...base, t: 195 }} /></g>
        <Pigeon x={box.x + sw * 0.05} y={box.y + sh * 0.12} w={sw * 0.95} h={sh * 0.95} />
      </g>;
      break;
    case "nobolt":
      body = <g><Vista o={{ ...base, t: 258 }} />
        <ellipse cx={box.x + sw * 1.02} cy={box.y + sh * 0.2} rx={sw * 0.35} ry={sh * 0.3} fill="url(#sh-w-cglow)" opacity={0.35} />
      </g>;
      break;
    case "tilted":
      body = <g transform={`rotate(40 ${cx} ${cy}) translate(${cx} ${cy}) scale(1.75) translate(${-cx} ${-cy})`}><Vista o={{ ...base, t: 320 }} /></g>;
      break;
    case "final":
      body = <g>
        <Vista o={{ ...base, t: 465, storm: 0.85, flash: 0.75, mode: "final", flashX: TOWER.x, bolts: [PHOTO_BOLT_TOWER] }} />
        <circle cx={TOWER.x} cy={TOWER.topY} r={48} fill="#fff" opacity={0.9} filter="url(#sh-w-soft12)" />
        <circle cx={TOWER.x} cy={TOWER.topY} r={14} fill="#fff" />
      </g>;
      break;
    case "empty":
    default:
      body = <g filter="url(#sh-w-grey)"><Vista o={{ ...base, t: 545, storm: 0.05, mode: "empty" }} /></g>;
  }
  return (
    <svg x={0} y={0} width={w} height={h} viewBox={vb} preserveAspectRatio="xMidYMid slice" overflow="hidden">
      <rect x={box.x - 10} y={box.y - 10} width={sw + 20} height={sh + 20} fill="#05060b" />
      {body}
    </svg>
  );
};
