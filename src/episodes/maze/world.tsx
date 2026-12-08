// THE MAZE. WORLD agent. A formal hedge maze at sunset, Look v3: layered sunset sky (orange -> magenta -> violet, darkening
// with duskAt), a big low sun sinking behind a tree line, a stone CLOCK TOWER over the exit with a lit face showing the
// time left as real hands, a gold-lit iron GATE in the north border. The floor is wet paving that MIRRORS the sky, sun,
// tower and gate light (flipped copy about the horizon, ~50 % + ripple, clear puddles). Hedges are 2.5D boxes: a slight
// perspective lean (tops scale out from x = 540) so vertical walls show a side face, a lit top with leafy scalloped edges,
// a shaded backlit front face with leaf texture, contact shadow + reflection on the paths. Pure function of t.
import React from "react";
import { clamp, ease, hash, lerp, noise1 } from "../../kit/core";
import { CELL, FILM, GATE, MAZE_X0, MAZE_Y0, cam, clockAt, duskAt, hedgeHAt, revealAt, tiltAt } from "./tl";
import { EXIT_CELL, MAZE_H, MAZE_W, START_CELL, WALLS } from "./mazeData";

type Pt = [number, number];
const f1 = (n: number) => n.toFixed(1);
const H = (i: number, s = 0) => hash(i * 13.37 + s * 101.9 + 0.123);
const pts = (p: Pt[]) => p.map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ");
const hx = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mix = (a: string, b: string, k: number) => { const A = hx(a), B = hx(b), q = clamp(k); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], q))).join(",")})`; };
const wrap = (t: number) => ((t % FILM) + FILM) % FILM;
const uu = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

// ---------------------------------------------------------------- constants
const HZ = 612;          // horizon / mirror line of the far vista (hidden behind the north border)
const TH = 30;           // hedge thickness (plan px)
const CX = 540;          // perspective centre (hedge tops lean out from it)
const GATE_X = MAZE_X0 + (EXIT_CELL[0] + 0.5) * CELL; // 540
const SOUTH_H = 44;      // the south border is a low cut-away box hedge, so the start row stays visible
const WSET = new Set(WALLS.map(([x, y, d]) => `${x},${y},${d}`));
const hasS = (x: number, y: number) => WSET.has(`${x},${y},S`);
const hasE = (x: number, y: number) => (x === -1 || x === MAZE_W - 1 ? true : WSET.has(`${x},${y},E`)); // x = -1: west border
const GOLDS = (d: number) => mix("#ffd56a", "#ffc24a", d);
/** the bench at the start (P sits on it): offset of its centre from the START cell's feet point, seat height, width (world px) */
export const BENCH = { dx: -170, dy: -14, seatH: 30, w: 92 }; // OUTSIDE the entrance (feet row = plan cell y 8.9)

// ---------------------------------------------------------------- parallax camera (far layers authored as seen by MAIN)
const REF = { cx: 540, cy: 1000, k: 1 };
const parT = (t: number, p: number) => {
  const c = cam(t), kp = lerp(REF.k, c.k, p), cx = lerp(REF.cx, c.cx, p), cy = lerp(REF.cy, c.cy, p);
  return `translate(${f1(c.cx)} ${f1(c.cy)}) scale(${(kp / c.k).toFixed(4)}) translate(${f1(-cx)} ${f1(-cy)})`;
};
const parPt = (t: number, p: number, x: number, y: number): Pt => {
  const c = cam(t), kp = lerp(REF.k, c.k, p), cx = lerp(REF.cx, c.cx, p), cy = lerp(REF.cy, c.cy, p), s = kp / c.k;
  return [c.cx + s * (x - cx), c.cy + s * (y - cy)];
};
const toScreen = (t: number, x: number, y: number): Pt => { const c = cam(t); return [c.k * (x - c.cx) + 540, c.k * (y - c.cy) + 960]; };
const flip = (y: number) => `translate(0 ${2 * y}) scale(1 -1)`;

// ---------------------------------------------------------------- time functions
const sunPos = (t: number): Pt => { const d = clamp(duskAt(t) / 0.85); return [800 - 40 * d, lerp(372, 585, ease.inOut(d))]; };
/** gate closure 0 = open, 1 = shut */
const gateC = (t: number) => {
  t = wrap(t);
  if (t < GATE.closing[0]) return 0;
  if (t < 583) return 0.28 * ease.out(uu(t, 540, 560)) + 0.02 * Math.sin(t * 0.9) * uu(t, 545, 560); // he holds it, it strains
  if (t < GATE.clang) return lerp(0.3, 1, ease.in(uu(t, 583, GATE.clang)));
  if (t < 705) return 1 - 0.06 * Math.exp(-(t - 600) / 3) * Math.abs(Math.sin((t - 600) * 1.3));
  return 1 - ease.inOut(uu(t, 705, 738));
};
/** the gold light behind the gate */
const gateL = (t: number) => { t = wrap(t); const c = gateC(t); return (1 - 0.45 * c) * (1 + 0.06 * Math.sin(t * 0.21)) + (t >= 500 && t < 520 ? 0.35 * (1 - uu(t, 500, 520)) : 0); };
const skyCols = (d: number) => ({
  zen: mix("#2a2066", "#080a20", d), hi: mix("#5a2f8a", "#16123a", d), mid: mix("#c63f86", "#3d1f5e", d),
  low: mix("#ff7a45", "#9c3458", d), hor: mix("#ffc56e", "#e06a3e", d),
});

// ---------------------------------------------------------------- static far layers
const HILLS = [0, 1].map((li) => {
  const p: Pt[] = [[-700, HZ + 20]];
  for (let x = -700; x <= 1800; x += 40) p.push([x, HZ - (li ? 70 : 110) - (li ? 40 : 60) * (0.5 + 0.5 * noise1(x / (li ? 260 : 380), 7 + li)) - 18 * noise1(x / 90, 3 + li)]);
  p.push([1800, HZ + 20]);
  return pts(p);
});
type Tree = { x: number; y: number; r: number; kind: number };
const TREES: Tree[] = (() => {
  const out: Tree[] = []; let x = -650, i = 0;
  while (x < 1750) { const r = lerp(22, 46, H(i, 3)); const kind = H(i, 4) < 0.18 ? 1 : 0; out.push({ x, y: HZ - 40 - lerp(20, 80, H(i, 5)) * (Math.abs(x - 540) < 120 ? 0.3 : 1), r: kind ? r * 0.55 : r, kind }); x += r * lerp(0.9, 1.5, H(i, 6)); i++; }
  return out;
})();
const CLOUDS = [
  { x: 180, y: 150, w: 360, h: 26 }, { x: 760, y: 100, w: 420, h: 30 }, { x: 960, y: 250, w: 260, h: 20 },
  { x: 60, y: 300, w: 230, h: 18 }, { x: 420, y: -30, w: 380, h: 28 }, { x: 300, y: 430, w: 300, h: 14 }, { x: 900, y: 420, w: 240, h: 12 },
];
const cloudPath = (c: { x: number; y: number; w: number; h: number }, i: number) => {
  const n = 6; let d = `M${f1(c.x - c.w / 2)} ${f1(c.y)}`;
  for (let k = 0; k < n; k++) { const x0 = c.x - c.w / 2 + (c.w * k) / n, x1 = x0 + c.w / n, hh = c.h * lerp(0.6, 1.5, H(k, i + 40)) * Math.sin(((k + 0.5) / n) * Math.PI); d += `Q${f1((x0 + x1) / 2)} ${f1(c.y - hh * 1.6)} ${f1(x1)} ${f1(c.y)}`; }
  return d + `Q${f1(c.x)} ${f1(c.y + c.h * 0.5)} ${f1(c.x - c.w / 2)} ${f1(c.y)}Z`;
};

// ---------------------------------------------------------------- defs (static)
export const WorldDefs: React.FC = () => {
  const leafF: React.ReactNode[] = [], leafT: React.ReactNode[] = [];
  const fc = ["#123f22", "#174a2a", "#1c5532", "#22603a", "#0f3820"], tc = ["#2f7a40", "#3f8f4f", "#4ca159", "#58b062", "#36854a"];
  for (let i = 0; i < 26; i++) {
    const x = H(i, 1) * 64, y = H(i, 2) * 44, r = lerp(5, 10, H(i, 3)), c = fc[Math.floor(H(i, 4) * fc.length)];
    for (const [ox, oy] of [[0, 0], [64, 0], [-64, 0], [0, 44], [0, -44]]) leafF.push(<g key={`${i}_${ox}_${oy}`}><circle cx={x + ox} cy={y + oy} r={r} fill={c} /><path d={`M${f1(x + ox - r * 0.6)} ${f1(y + oy - r * 0.2)}q${f1(r * 0.6)} ${f1(-r * 0.7)} ${f1(r * 1.1)} ${f1(-r * 0.1)}`} stroke="#2d7444" strokeWidth={1.3} fill="none" opacity={0.55} /></g>);
  }
  for (let i = 0; i < 22; i++) {
    const x = H(i, 11) * 40, y = H(i, 12) * 30, r = lerp(4, 8, H(i, 13)), c = tc[Math.floor(H(i, 14) * tc.length)];
    for (const [ox, oy] of [[0, 0], [40, 0], [-40, 0], [0, 30], [0, -30]]) leafT.push(<g key={`${i}_${ox}_${oy}`}><circle cx={x + ox} cy={y + oy} r={r} fill={c} /><circle cx={x + ox + r * 0.3} cy={y + oy - r * 0.35} r={r * 0.4} fill="#7cc77a" opacity={0.45} /></g>);
  }
  return (
    <defs>
      <pattern id="mz-w-leafF" patternUnits="userSpaceOnUse" width={64} height={44}><rect width={64} height={44} fill="#14432a" />{leafF}</pattern>
      <pattern id="mz-w-leafT" patternUnits="userSpaceOnUse" width={40} height={30}><rect width={40} height={30} fill="#357f45" />{leafT}</pattern>
      <linearGradient id="mz-w-fshade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffb070" stopOpacity={0.28} /><stop offset="0.18" stopColor="#ff9a7a" stopOpacity={0.06} />
        <stop offset="0.55" stopColor="#1a0f30" stopOpacity={0.12} /><stop offset="1" stopColor="#05040c" stopOpacity={0.62} />
      </linearGradient>
      <linearGradient id="mz-w-rfade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#04060a" stopOpacity={0.75} /><stop offset="0.18" stopColor="#0f2a1a" stopOpacity={0.5} /><stop offset="1" stopColor="#0f2a1a" stopOpacity={0} />
      </linearGradient>
      <radialGradient id="mz-w-gold"><stop offset="0" stopColor="#fff2b8" stopOpacity={1} /><stop offset="0.25" stopColor="#ffcf5a" stopOpacity={0.75} /><stop offset="0.6" stopColor="#ff9a2a" stopOpacity={0.22} /><stop offset="1" stopColor="#ff8a20" stopOpacity={0} /></radialGradient>
      <radialGradient id="mz-w-warm"><stop offset="0" stopColor="#ffe2a0" stopOpacity={0.9} /><stop offset="0.4" stopColor="#ffb060" stopOpacity={0.35} /><stop offset="1" stopColor="#ff8040" stopOpacity={0} /></radialGradient>
      <radialGradient id="mz-w-sun"><stop offset="0" stopColor="#fffbe8" /><stop offset="0.55" stopColor="#fff0b8" /><stop offset="0.85" stopColor="#ffd27a" /><stop offset="1" stopColor="#ffb257" /></radialGradient>
      <radialGradient id="mz-w-face"><stop offset="0" stopColor="#fffaf0" /><stop offset="0.7" stopColor="#fff0cc" /><stop offset="1" stopColor="#f3cf8a" /></radialGradient>
      <radialGradient id="mz-w-fire"><stop offset="0" stopColor="#fffbd0" stopOpacity={1} /><stop offset="0.3" stopColor="#e8ff8a" stopOpacity={0.6} /><stop offset="1" stopColor="#c8ff6a" stopOpacity={0} /></radialGradient>
      <radialGradient id="mz-w-vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#05030c" stopOpacity={0.6} /></radialGradient>
      <filter id="mz-w-ripple" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.004 0.07" numOctaves={2} seed={5} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={9} xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id="mz-w-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={1} seed={2} /><feColorMatrix type="saturate" values="0" /></filter>
      <pattern id="mz-w-grass" patternUnits="userSpaceOnUse" width={26} height={14}>
        {Array.from({ length: 9 }, (_, i) => { const x = H(i, 150) * 26, y = H(i, 151) * 14, l = 3 + 4 * H(i, 152), a = (H(i, 153) - 0.5) * 3; return <path key={i} d={`M${f1(x)} ${f1(y)}l${f1(a)} ${f1(-l)}`} stroke={H(i, 154) < 0.5 ? "#4f7a3a" : "#0e2412"} strokeWidth={1.2} strokeLinecap="round" opacity={0.55} />; })}
      </pattern>
      <pattern id="mz-w-stone" patternUnits="userSpaceOnUse" width={34} height={22}>
        <path d="M0 0.5h34M0 11.5h34M0.5 0v11M17.5 11v11" stroke="#000" strokeOpacity={0.22} strokeWidth={1} />
      </pattern>
    </defs>
  );
};

// ---------------------------------------------------------------- the far vista (also drawn mirrored on the floor)
const Sky: React.FC<{ t: number; refl?: boolean }> = ({ t, refl }) => {
  const d = duskAt(t), C = skyCols(d), [sx, sy] = sunPos(t), id = refl ? "r" : "s";
  const stars = clamp((d - 0.45) / 0.4);
  const bt = wrap(t);
  const treeC = mix("#2c1a3a", "#0c0a18", d);
  return (
    <g>
      <defs>
        <linearGradient id={`mz-w-sky${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="-700" x2="0" y2={HZ}>
          <stop offset="0" stopColor={C.zen} /><stop offset="0.35" stopColor={C.hi} /><stop offset="0.66" stopColor={C.mid} /><stop offset="0.86" stopColor={C.low} /><stop offset="1" stopColor={C.hor} />
        </linearGradient>
      </defs>
      <g transform={parT(t, 0.12)}>
        <rect x={-1600} y={-1800} width={4300} height={HZ + 1900} fill={`url(#mz-w-sky${id})`} />
        {stars > 0 && !refl && Array.from({ length: 50 }, (_, i) => <circle key={i} cx={f1(-200 + H(i, 60) * 1500)} cy={f1(-300 + H(i, 61) * 560)} r={0.8 + H(i, 62) * 1.4} fill="#fff" opacity={stars * (0.4 + 0.6 * H(i, 63)) * (0.7 + 0.3 * Math.sin(t * 0.2 + i))} />)}
      </g>
      {/* sun: halo, disc */}
      <g transform={parT(t, 0.2)}>
        <circle cx={sx} cy={sy} r={420} fill="url(#mz-w-warm)" opacity={0.75 * (1 - d * 0.6)} />
        <circle cx={sx} cy={sy} r={150} fill="url(#mz-w-warm)" opacity={0.9} />
        <circle cx={sx} cy={sy} r={92} fill="url(#mz-w-sun)" />
      </g>
      {/* clouds: violet bodies with sunlit undersides */}
      <g transform={parT(t, 0.16)}>
        {CLOUDS.map((c, i) => {
          const dx = 18 * Math.sin((2 * Math.PI * bt) / FILM + i), cc = { ...c, x: c.x + dx };
          return <g key={i}>
            <path d={cloudPath(cc, i)} fill={mix("#7b3a86", "#24184a", d)} opacity={0.85} />
            <path d={cloudPath({ ...cc, y: cc.y + cc.h * 0.25, h: cc.h * 0.35 }, i)} fill={mix("#ffb37a", "#c45a6a", d)} opacity={0.8} />
          </g>;
        })}
      </g>
      {/* birds: cross the sky once per loop */}
      {!refl && <g transform={parT(t, 0.3)}>
        {[0, 1, 2, 3, 4].map((i) => {
          const x = -120 + (bt / FILM) * 1400 + i * 34 - (i % 2) * 12, y = 200 + i * 14 + 10 * Math.sin(bt * 0.05 + i), f = Math.sin(bt * 0.55 + i * 1.7) * 5;
          return <path key={i} d={`M${f1(x - 9)} ${f1(y - f * 0.4)}Q${f1(x - 4)} ${f1(y - 3 - f)} ${f1(x)} ${f1(y)}Q${f1(x + 4)} ${f1(y - 3 - f)} ${f1(x + 9)} ${f1(y - f * 0.4)}`} stroke={mix("#2a1630", "#05040a", d)} strokeWidth={2.2} fill="none" strokeLinecap="round" />;
        })}
      </g>}
      {/* hills */}
      <g transform={parT(t, 0.3)}><polygon points={HILLS[0]} fill={mix("#8a3f7a", "#2a1a44", d)} opacity={0.9} /></g>
      <g transform={parT(t, 0.45)}><polygon points={HILLS[1]} fill={mix("#5a2c62", "#1a1230", d)} /></g>
      {/* tree line, backlit with orange rims */}
      <g transform={parT(t, 0.62)}>
        {TREES.map((tr, i) => tr.kind ? (
          <g key={i}><path d={`M${f1(tr.x)} ${f1(tr.y - tr.r * 5)}Q${f1(tr.x + tr.r)} ${f1(tr.y - tr.r * 2)} ${f1(tr.x + tr.r * 0.7)} ${f1(HZ + 10)}H${f1(tr.x - tr.r * 0.7)}Q${f1(tr.x - tr.r)} ${f1(tr.y - tr.r * 2)} ${f1(tr.x)} ${f1(tr.y - tr.r * 5)}Z`} fill={treeC} />
            <path d={`M${f1(tr.x)} ${f1(tr.y - tr.r * 5)}Q${f1(tr.x + tr.r)} ${f1(tr.y - tr.r * 2)} ${f1(tr.x + tr.r * 0.7)} ${f1(tr.y)}`} stroke={mix("#ff9a5a", "#7a3a50", d)} strokeWidth={2} fill="none" opacity={0.8} /></g>
        ) : (
          <g key={i}>
            <rect x={tr.x - 3} y={tr.y} width={6} height={HZ + 10 - tr.y} fill={treeC} />
            <circle cx={tr.x} cy={tr.y} r={tr.r} fill={treeC} />
            <circle cx={tr.x - tr.r * 0.6} cy={tr.y + tr.r * 0.3} r={tr.r * 0.7} fill={treeC} />
            <circle cx={tr.x + tr.r * 0.65} cy={tr.y + tr.r * 0.25} r={tr.r * 0.75} fill={treeC} />
            <path d={`M${f1(tr.x - tr.r * 0.75)} ${f1(tr.y - tr.r * 0.62)}A${f1(tr.r)} ${f1(tr.r)} 0 0 1 ${f1(tr.x + tr.r * 0.85)} ${f1(tr.y - tr.r * 0.45)}`} stroke={mix("#ffa060", "#6a3450", d)} strokeWidth={2.2} fill="none" opacity={0.75} />
          </g>
        ))}
        <rect x={-800} y={HZ - 70} width={2700} height={90} fill={mix("#ff9a6a", "#6a2a5a", d)} opacity={0.22} />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- the clock tower
const TW = { x: GATE_X, base: 610, w: 176, top: 168, faceY: 318, faceR: 68 };
const Tower: React.FC<{ t: number; refl?: boolean }> = ({ t, refl }) => {
  const d = duskAt(t), rem = clockAt(wrap(t)), { x, w, faceY: fy, faceR: R } = TW, l = x - w / 2, r = x + w / 2;
  const ma = (rem / 3600) * 360, sa = ((rem % 60) / 60) * 360;
  const hand = (a: number, len: number): Pt => { const q = ((a - 90) * Math.PI) / 180; return [x + Math.cos(q) * len, fy + Math.sin(q) * len]; };
  const [mx, my] = hand(ma, R * 0.8), [s2x, s2y] = hand(sa, R * 0.88);
  const sector = rem > 0 ? (() => { const [ex, ey] = hand(ma, R * 0.9); return `M${x} ${fy}L${x} ${fy - R * 0.9}A${R * 0.9} ${R * 0.9} 0 ${ma > 180 ? 1 : 0} 1 ${f1(ex)} ${f1(ey)}Z`; })() : "";
  const urgent = rem < 60 && rem > 0 ? 0.5 + 0.5 * Math.sin(t * 0.8) : 0;
  const stone = mix("#5a3f5e", "#241a34", d), shade = mix("#3a2944", "#140f22", d), rim = mix("#ffad72", "#8a4a5a", d);
  const gl = gateL(t), cornices = [TW.top, fy - R - 22, fy + R + 24];
  return (
    <g>
      <rect x={l} y={TW.top} width={w} height={TW.base - TW.top} fill={stone} />
      <rect x={l} y={TW.top} width={w} height={TW.base - TW.top} fill="url(#mz-w-stone)" />
      <rect x={l} y={TW.top} width={w * 0.42} height={TW.base - TW.top} fill={shade} opacity={0.55} />
      <rect x={r - 7} y={TW.top} width={7} height={TW.base - TW.top} fill={rim} opacity={0.85} />
      {cornices.map((y, i) => <rect key={i} x={l - 10} y={y - 4} width={w + 20} height={14} fill={mix("#7a5a70", "#2c2240", d)} />)}
      {cornices.map((y, i) => <rect key={`r${i}`} x={r + 2} y={y - 4} width={8} height={14} fill={rim} opacity={0.9} />)}
      {[-1, 0, 1].map((k) => <path key={k} d={`M${x + k * 48 - 14} ${TW.top + 66}v-30a14 14 0 0 1 28 0v30z`} fill="#ffc070" opacity={0.65 + 0.35 * d} />)}
      {/* roof: copper-green spire */}
      <polygon points={pts([[l - 14, TW.top - 4], [r + 14, TW.top - 4], [x, TW.top - 150]])} fill={mix("#2f6a60", "#122a2a", d)} />
      <polygon points={pts([[x, TW.top - 150], [r + 14, TW.top - 4], [x + 22, TW.top - 4]])} fill={mix("#5aa08a", "#1d3e3a", d)} />
      <line x1={x} y1={TW.top - 150} x2={x} y2={TW.top - 196} stroke={mix("#ffd27a", "#8a6a3a", d)} strokeWidth={4} />
      <circle cx={x} cy={TW.top - 160} r={7} fill={GOLDS(d)} />
      {/* clock face: glow, ring, remaining-time sector, ticks, hands (minute hand = minutes left on a 60-min dial) */}
      {!refl && <circle cx={x} cy={fy} r={R * 2.2} fill="url(#mz-w-warm)" opacity={0.35 + 0.45 * d} />}
      <circle cx={x} cy={fy} r={R + 9} fill={mix("#d9a24a", "#9a6a2a", d)} />
      <circle cx={x} cy={fy} r={R + 9} fill="none" stroke="#3a2210" strokeWidth={2} />
      <circle cx={x} cy={fy} r={R} fill="url(#mz-w-face)" />
      {sector && <path d={sector} fill={mix("#ff8a3a", "#ff3b3b", urgent)} opacity={0.32 + 0.2 * urgent} />}
      {Array.from({ length: 12 }, (_, i) => { const q = (i * 30 - 90) * Math.PI / 180, a = i % 3 === 0 ? 0.74 : 0.82; return <line key={i} x1={f1(x + Math.cos(q) * R * a)} y1={f1(fy + Math.sin(q) * R * a)} x2={f1(x + Math.cos(q) * R * 0.94)} y2={f1(fy + Math.sin(q) * R * 0.94)} stroke="#2a1a10" strokeWidth={i % 3 === 0 ? 5 : 2.5} strokeLinecap="round" />; })}
      <line x1={x} y1={fy} x2={f1(mx)} y2={f1(my)} stroke="#1a1008" strokeWidth={6} strokeLinecap="round" />
      <line x1={x} y1={fy} x2={f1(s2x)} y2={f1(s2y)} stroke="#d8322a" strokeWidth={2} strokeLinecap="round" />
      <circle cx={x} cy={fy} r={5} fill="#1a1008" />
      {/* base door glowing with the gate light (seen through the gate gap) */}
      <path d={`M${x - 30} ${TW.base}v-58a30 30 0 0 1 60 0v58z`} fill={GOLDS(0)} opacity={clamp(0.55 + 0.45 * gl)} />
    </g>
  );
};

// ---------------------------------------------------------------- floor
const PUDDLES = [[1, 6], [5, 7], [3, 3], [0, 0], [6, 3], [2, 2], [4, 5], [5, 0], [1, 8], [6, 6]].map(([cx, cy], i) => ({ cx: cx + 0.5 + (H(i, 70) - 0.5) * 0.4, cy: cy + 0.55 + (H(i, 71) - 0.5) * 0.3, rx: lerp(30, 52, H(i, 72)) }));
const Floor: React.FC<{ t: number }> = ({ t }) => {
  const tilt = tiltAt(t), d = duskAt(t), rv = revealAt(t), Y = (py: number) => MAZE_Y0 + py * tilt, gl = gateL(t);
  const [sxw, syw] = parPt(t, 0.2, ...sunPos(t));
  const reflOp = 0.5 * (1 - 0.35 * rv);
  // paving: running bond, slabs = half a cell wide, a third of a cell deep
  let joints = "", tint = "";
  const sw = CELL / 2, sd = CELL / 3;
  for (let j = -6, py = -6 * sd; Y(py) < 2300; j++, py += sd) {
    const y = Y(py); joints += `M-300 ${f1(y)}H1400`;
    const off = (j & 1) * sw / 2;
    for (let px = -sw * 6 + off; px < 1400; px += sw) {
      const x = MAZE_X0 + px; joints += `M${f1(x)} ${f1(y)}V${f1(Y(py + sd))}`;
      if (H(j * 31 + Math.round(px), 80) < 0.22) tint += `M${f1(x + 1)} ${f1(y + 1)}h${f1(sw - 2)}v${f1(sd * tilt - 2)}h${f1(-sw + 2)}z`;
    }
  }
  const ry = (rx: number) => rx * 0.42 * tilt / 0.72;
  const [scx, scy] = START_CELL, stx = MAZE_X0 + (scx + 0.5) * CELL, sty = Y((scy + 0.5) * CELL), stoneL = mix("#e8c8a8", "#8a7a90", d);
  const reflected = (<g transform={flip(HZ)}><Sky t={t} refl /></g>);
  // paved maze court (inside the outer hedges + a terrace in front), lawn around, a reflecting pool in front
  const px0 = MAZE_X0 - 26, px1 = MAZE_X0 + MAZE_W * CELL + 26, pyS = Y(MAZE_H * CELL) + 56;
  const pool = { x0: 150, x1: 930, y0: pyS + 26, y1: pyS + 26 + 420 * tilt / 0.72 }, prx = 40;
  const poolD = `M${pool.x0 + prx} ${f1(pool.y0)}H${pool.x1 - prx}Q${pool.x1} ${f1(pool.y0)} ${pool.x1} ${f1(pool.y0 + prx * tilt)}V${f1(pool.y1 - prx * tilt)}Q${pool.x1} ${f1(pool.y1)} ${pool.x1 - prx} ${f1(pool.y1)}H${pool.x0 + prx}Q${pool.x0} ${f1(pool.y1)} ${pool.x0} ${f1(pool.y1 - prx * tilt)}V${f1(pool.y0 + prx * tilt)}Q${pool.x0} ${f1(pool.y0)} ${pool.x0 + prx} ${f1(pool.y0)}Z`;
  const glitter = (y0: number, n: number, sp: number, op: number) => Array.from({ length: n }, (_, i) => {
    const y = y0 + i * sp + (i * i) * 0.4, w = (14 + 46 * H(i, 90)) * (0.5 + 0.5 * Math.abs(noise1(t * 0.12 + i * 0.7, 4))) * (1 + i * 0.03);
    const x = sxw + 30 * noise1(i * 0.9 + t * 0.03, 5);
    return <rect key={i} x={f1(x - w / 2)} y={f1(y)} width={f1(w)} height={2.4} rx={1.2} fill="#ffe7b0" opacity={op * (0.75 - i * 0.015) * (1 - d) * (1 - rv)} />;
  });
  const lawn = mix("#1f3d26", "#0a150e", d);
  return (
    <g>
      <defs>
        <clipPath id="mz-w-floorclip"><rect x={px0} y={HZ} width={px1 - px0} height={pyS - HZ} /></clipPath>
        <clipPath id="mz-w-puddles">{PUDDLES.map((p, i) => <ellipse key={i} cx={MAZE_X0 + p.cx * CELL} cy={Y(p.cy * CELL)} rx={p.rx} ry={ry(p.rx)} />)}</clipPath>
        <clipPath id="mz-w-pool"><path d={poolD} /></clipPath>
        <linearGradient id="mz-w-floorG" gradientUnits="userSpaceOnUse" x1="0" y1={HZ} x2="0" y2={1900}>
          <stop offset="0" stopColor={mix("#4a3e4c", "#16122a", d)} /><stop offset="1" stopColor={mix("#2e2638", "#0c0a18", d)} />
        </linearGradient>
        <linearGradient id="mz-w-lawnG" gradientUnits="userSpaceOnUse" x1="0" y1={HZ} x2="0" y2={2100}>
          <stop offset="0" stopColor={mix("#3a5a30", "#14201a", d)} /><stop offset="1" stopColor={lawn} />
        </linearGradient>
      </defs>
      {/* lawn with fine blades */}
      <rect x={-1200} y={HZ} width={3500} height={3000} fill="url(#mz-w-lawnG)" />
      <rect x={-1200} y={HZ} width={3500} height={3000} fill="url(#mz-w-grass)" opacity={0.5} />
      {/* paved court: base, mirror (ripple), clear puddles, joints */}
      <rect x={px0} y={HZ} width={px1 - px0} height={pyS - HZ} fill="url(#mz-w-floorG)" />
      <g clipPath="url(#mz-w-floorclip)">
        <g opacity={reflOp} filter="url(#mz-w-ripple)">{reflected}</g>
        <g clipPath="url(#mz-w-puddles)"><g opacity={0.85 * (1 - 0.3 * rv)}>{reflected}</g></g>
        {PUDDLES.map((p, i) => <ellipse key={i} cx={MAZE_X0 + p.cx * CELL} cy={Y(p.cy * CELL)} rx={p.rx} ry={ry(p.rx)} fill="none" stroke="#fff" strokeOpacity={0.18} strokeWidth={1.2} />)}
        <path d={tint} fill="#ffffff" opacity={0.035} />
        <path d={joints} stroke="#0a0712" strokeOpacity={0.3} strokeWidth={1.4} fill="none" />
        <path d={joints} stroke="#ffd0b0" strokeOpacity={0.05} strokeWidth={1} fill="none" transform="translate(0 1.4)" />
        {glitter(2 * HZ - syw + 30, 34, 26, 1)}
      </g>
      <rect x={px0} y={pyS - 4} width={px1 - px0} height={8} fill={mix("#8a7a80", "#2a2434", d)} />
      {/* reflecting pool: stone rim, water mirroring the sky + the front hedges, sun glitter, lily pads */}
      <path d={poolD} fill={mix("#9a8890", "#2c2638", d)} transform={`translate(0 ${f1(-7 * tilt)})`} />
      <path d={poolD} fill={mix("#6a5a68", "#1c1828", d)} transform={`translate(0 ${f1(5 * tilt)})`} />
      <g clipPath="url(#mz-w-pool)">
        <path d={poolD} fill="#0c0a1a" />
        <g opacity={0.82}><g transform={`translate(0 ${f1(pool.y0 - HZ - 30)})`}>{reflected}</g></g>
        <g transform={flip(pool.y0 - 10)} opacity={0.5 * (1 - rv)}><HedgeLine t={t} line={MAZE_H - 1} /><HedgeCols t={t} row={MAZE_H - 1} /><HedgeLine t={t} line={MAZE_H} /></g>
        {glitter(pool.y0 + 40, 14, 18, 1.1)}
        {[[260, 0.3, 26], [330, 0.55, 18], [780, 0.4, 30], [700, 0.75, 20], [480, 0.85, 16]].map(([x, q, r], i) => { const y = lerp(pool.y0, pool.y1, q); return <g key={i}><ellipse cx={x} cy={y + 3} rx={r} ry={r * 0.42 * tilt / 0.72} fill="#05040a" opacity={0.35} /><path d={`M${x} ${f1(y)}L${x + r} ${f1(y - r * 0.12)}A${r} ${f1(r * 0.42 * tilt / 0.72)} 0 1 1 ${x + r * 0.95} ${f1(y + r * 0.1)}Z`} fill={mix("#3f8a4a", "#16301e", d)} /><path d={`M${x - r * 0.7} ${f1(y - 2)}q${r * 0.5} -${f1(r * 0.25)} ${r} 0`} stroke="#7cc77a" strokeOpacity={0.5} strokeWidth={1.2} fill="none" /></g>; })}
        <path d={poolD} fill="none" stroke="#000" strokeOpacity={0.5} strokeWidth={10} transform={`translate(0 ${f1(4 * tilt)})`} />
      </g>
      {/* gate light pooled on the floor + a gold streak down the paths */}
      <ellipse cx={GATE_X} cy={MAZE_Y0 + 10} rx={260} ry={150 * tilt} fill="url(#mz-w-gold)" opacity={0.75 * gl} />
      <ellipse cx={GATE_X} cy={MAZE_Y0 + 120} rx={60} ry={230} fill="url(#mz-w-gold)" opacity={0.35 * gl * (1 - rv)} />
      {/* START: stone circle with a compass rose */}
      <ellipse cx={stx} cy={sty} rx={58} ry={58 * tilt} fill={mix("#7a6a78", "#3a3248", d)} opacity={0.55} />
      <ellipse cx={stx} cy={sty} rx={58} ry={58 * tilt} fill="none" stroke={stoneL} strokeOpacity={0.6} strokeWidth={3} />
      <ellipse cx={stx} cy={sty} rx={42} ry={42 * tilt} fill="none" stroke={stoneL} strokeOpacity={0.35} strokeWidth={1.5} />
      <path d={`M${stx} ${f1(sty - 36 * tilt)}L${stx + 8} ${sty}L${stx} ${f1(sty + 36 * tilt)}L${stx - 8} ${sty}Z M${stx - 36} ${sty}L${stx} ${f1(sty - 6 * tilt)}L${stx + 36} ${sty}L${stx} ${f1(sty + 6 * tilt)}Z`} fill={stoneL} opacity={0.45} />
    </g>
  );
};

export const WorldBack: React.FC<{ t: number }> = ({ t }) => {
  const rv = revealAt(t), gl = gateL(t);
  return (
    <g>
      <Sky t={t} />
      <Tower t={t} />
      {/* courtyard behind the gate: the gold source */}
      <ellipse cx={GATE_X} cy={MAZE_Y0 - 50} rx={240} ry={150} fill="url(#mz-w-gold)" opacity={0.9 * gl} />
      <Floor t={t} />
      {/* at the top-down reveal the vista dims so the maze plan pops */}
      {rv > 0 && <rect x={-1200} y={-2000} width={3500} height={MAZE_Y0 + 2000 - 40} fill="#07050f" opacity={0.55 * rv} />}
    </g>
  );
};

// ---------------------------------------------------------------- hedges
/** bumpy (leafy) closed path through the polygon corners (clockwise); outward bumps on each edge */
const bumpy = (p: Pt[], amp: number, seed: number, step = 15) => {
  let s = `M${f1(p[0][0])} ${f1(p[0][1])}`;
  for (let e = 0; e < p.length; e++) {
    const [x0, y0] = p[e], [x1, y1] = p[(e + 1) % p.length], L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / step));
    const nx = L ? (y1 - y0) / L : 0, ny = L ? -(x1 - x0) / L : 0;
    for (let k = 0; k < n; k++) {
      const m = (k + 0.5) / n, b = (k + 1) / n, h = amp * (0.55 + 0.9 * H(seed + e * 97 + k, 21));
      s += `Q${f1(lerp(x0, x1, m) + nx * h * 2)} ${f1(lerp(y0, y1, m) + ny * h * 2)} ${f1(lerp(x0, x1, b))} ${f1(lerp(y0, y1, b))}`;
    }
  }
  return s + "Z";
};

type BoxOpt = { front: boolean; seed: number; low?: boolean };
/** a hedge box over the plan rect [xa, xb] x [yn, ys] (world base coords), extruded up by hh */
const HedgeBox: React.FC<{ t: number; xa: number; xb: number; yn: number; ys: number; hh: number; o: BoxOpt }> = ({ t, xa, xb, yn, ys, hh, o }) => {
  const d = duskAt(t), rv = revealAt(t), K = 0.1 * hh / 150, M = (x: number) => CX + (x - CX) * (1 + K), sc = hh / 150;
  const top: Pt[] = [[M(xa), yn - hh], [M(xb), yn - hh], [M(xb), ys - hh], [M(xa), ys - hh]];
  const front: Pt[] = [[xa, ys], [xb, ys], [M(xb), ys - hh], [M(xa), ys - hh]];
  const dusk = 0.42 * d, gl = gateL(t);
  const els: React.ReactNode[] = [];
  // AO around the footprint + wet reflection/contact shadow below the front face
  els.push(<rect key="ao" x={xa - 7} y={yn - 4} width={xb - xa + 14} height={ys - yn + 10} rx={6} fill="#05040a" opacity={0.45} />);
  if (o.front) els.push(<rect key="rf" x={xa - 4} y={ys} width={xb - xa + 8} height={Math.max(8, 62 * sc + 18 * (1 - rv))} fill="url(#mz-w-rfade)" />);
  // side faces (the one facing the frame centre)
  if (xa > CX + 1) { const sp: Pt[] = [[xa, yn], [xa, ys], [M(xa), ys - hh], [M(xa), yn - hh]]; els.push(<g key="sw"><polygon points={pts(sp)} fill="url(#mz-w-leafF)" /><polygon points={pts(sp)} fill="#0a0618" opacity={0.42 + dusk} /></g>); }
  if (xb < CX - 1) { const sp: Pt[] = [[xb, yn], [xb, ys], [M(xb), ys - hh], [M(xb), yn - hh]]; els.push(<g key="se"><polygon points={pts(sp)} fill="url(#mz-w-leafF)" /><polygon points={pts(sp)} fill={mix("#ff9a5a", "#6a3a6a", d)} opacity={0.14} /><polygon points={pts(sp)} fill="#0a0618" opacity={0.15 + dusk} /></g>); }
  if (o.front) {
    els.push(<g key="fr"><polygon points={pts(front)} fill="url(#mz-w-leafF)" /><polygon points={pts(front)} fill="url(#mz-w-fshade)" /><polygon points={pts(front)} fill="#0a0618" opacity={dusk} /></g>);
    // light through the leaves: warm sun sparkles near the top, gold gate light near the gate
    const wdt = xb - xa, n = Math.round(wdt / 26);
    const gd = Math.hypot((xa + xb) / 2 - GATE_X, ys - MAZE_Y0), gk = clamp(1 - gd / 430) * gl;
    for (let i = 0; i < n; i++) {
      const fx = xa + wdt * H(o.seed + i, 31), fh = lerp(0.35, 0.92, H(o.seed + i, 32)), x = fx + (M(fx) - fx) * fh, y = ys - hh * fh, r = (1.4 + 2.2 * H(o.seed + i, 33)) * Math.max(0.5, sc);
      const sun = (1 - d) * 0.5 * clamp((fh - 0.55) * 3) * (H(o.seed + i, 34) < 0.5 ? 1 : 0);
      if (gk > 0.03) els.push(<g key={`g${i}`}><circle cx={f1(x)} cy={f1(y)} r={r * 3.2} fill="#ffcf5a" opacity={0.22 * gk} /><circle cx={f1(x)} cy={f1(y)} r={r} fill="#fff0b0" opacity={0.95 * gk} /></g>);
      else if (sun > 0.05) els.push(<circle key={`s${i}`} cx={f1(x)} cy={f1(y)} r={r * 0.8} fill="#ffc890" opacity={sun} />);
    }
  }
  // top face: leafy, lit, sunlit rim on the north (sun) edge and the east edge
  const tb = bumpy(top, (o.low ? 2.5 : 3.6) * Math.max(0.6, sc), o.seed);
  els.push(<g key="tp"><path d={tb} fill="url(#mz-w-leafT)" /><path d={tb} fill={mix("#ffb070", "#5a3a8a", d)} opacity={0.12 + 0.1 * d} /><path d={tb} fill="#0a0618" opacity={dusk * 0.8} /></g>);
  els.push(<path key="rim" d={`M${f1(top[0][0] + 3)} ${f1(top[0][1] + 1.5)}H${f1(top[1][0] - 3)}`} stroke={mix("#ffd08a", "#c07a7a", d)} strokeWidth={2.6} strokeLinecap="round" opacity={0.85 * (1 - 0.6 * d)} />);
  if (ys - yn > 60) els.push(<path key="rimE" d={`M${f1(top[1][0] - 1.5)} ${f1(top[1][1] + 4)}V${f1(top[2][1] - 4)}`} stroke={mix("#ffc07a", "#a06a7a", d)} strokeWidth={2} strokeLinecap="round" opacity={0.5 * (1 - 0.6 * d)} />);
  return <g>{els}</g>;
};

const runs = (on: boolean[]) => { const out: [number, number][] = []; let s = -1; on.forEach((v, i) => { if (v && s < 0) s = i; if (!v && s >= 0) { out.push([s, i - 1]); s = -1; } }); if (s >= 0) out.push([s, on.length - 1]); return out; };

/** one gate leaf: hinge at hx, opening toward dir (+1 = right), width lw, swung north by angle a (0 = shut) */
const GateLeaf: React.FC<{ hx: number; yb: number; dir: number; lw: number; gh: number; a: number; tilt: number; d: number }> = ({ hx, yb, dir, lw, gh, a, tilt, d }) => {
  const ex = hx + dir * lw * Math.cos(a), ey = yb - lw * Math.sin(a) * tilt;
  const at = (q: number, v: number): Pt => [lerp(hx, ex, q), lerp(yb, ey, q) - gh * v];
  const arch = (q: number) => 0.8 + 0.2 * Math.sin(q * Math.PI * 0.5);
  const iron = mix("#1c140e", "#0c0a08", d), hi = mix("#ffd27a", "#c89a4a", d);
  const bars = 7, lines: React.ReactNode[] = [];
  for (let i = 0; i <= bars; i++) { const q = i / bars, [x0, y0] = at(q, 0), [x1, y1] = at(q, arch(q)); lines.push(<line key={i} x1={f1(x0)} y1={f1(y0)} x2={f1(x1)} y2={f1(y1 - 6)} stroke={iron} strokeWidth={3.2} />); lines.push(<circle key={`p${i}`} cx={f1(x1)} cy={f1(y1 - 8)} r={2.6} fill={hi} opacity={0.8} />); }
  const rail = (v: number) => { const [x0, y0] = at(0, v), [x1, y1] = at(1, v); return `M${f1(x0)} ${f1(y0)}L${f1(x1)} ${f1(y1)}`; };
  const topRail = Array.from({ length: 9 }, (_, i) => at(i / 8, arch(i / 8))).map(([x, y], i) => `${i ? "L" : "M"}${f1(x)} ${f1(y)}`).join("");
  return (
    <g>
      {lines}
      <path d={`${rail(0.06)}${rail(0.45)}${rail(0.52)}${topRail}`} stroke={iron} strokeWidth={4.5} fill="none" />
      <path d={rail(0.45)} stroke={hi} strokeWidth={1.2} fill="none" opacity={0.7} transform="translate(0 -2)" />
      {[0.3, 0.7].map((q) => { const [x, y] = at(q, 0.485); return <circle key={q} cx={f1(x)} cy={f1(y)} r={gh * 0.06} fill="none" stroke={iron} strokeWidth={2.4} />; })}
    </g>
  );
};

const Gate: React.FC<{ t: number }> = ({ t }) => {
  const tilt = tiltAt(t), hh = hedgeHAt(t), sc = hh / 150, d = duskAt(t), c = gateC(t), gl = gateL(t), tw = wrap(t);
  const yb = MAZE_Y0, gx0 = MAZE_X0 + EXIT_CELL[0] * CELL, gx1 = gx0 + CELL, pw = 32;
  const lw = (gx1 - gx0 - pw) / 2, gh = 128 * sc, a = (1 - c) * 1.38;
  const pillar = (x: number, k: number) => {
    const ph = 178 * sc, l = x - pw / 2, stone = mix("#6a5266", "#2a2236", d);
    return (
      <g key={k}>
        <rect x={l - 3} y={yb - 4} width={pw + 6} height={10} fill="#05040a" opacity={0.5} />
        <rect x={l} y={yb - ph} width={pw} height={ph} fill={stone} />
        <rect x={l} y={yb - ph} width={pw} height={ph} fill="url(#mz-w-stone)" />
        <rect x={l} y={yb - ph} width={pw * 0.45} height={ph} fill="#0a0618" opacity={0.35} />
        <rect x={l + pw - 4} y={yb - ph} width={4} height={ph} fill={mix("#ffb07a", "#7a4a5a", d)} opacity={0.8} />
        <rect x={l - 5} y={yb - ph - 10} width={pw + 10} height={12} fill={mix("#7e6478", "#30283e", d)} />
        <rect x={x - 9} y={yb - ph - 36 * sc} width={18} height={26 * sc} rx={3} fill="#fff0b8" />
        <path d={`M${x - 12} ${f1(yb - ph - 36 * sc)}L${x} ${f1(yb - ph - 50 * sc)}L${x + 12} ${f1(yb - ph - 36 * sc)}Z`} fill="#1c140e" />
        <circle cx={x} cy={yb - ph - 23 * sc} r={34} fill="url(#mz-w-gold)" opacity={0.55 + 0.35 * d} />
      </g>
    );
  };
  const burst = tw >= 496 && tw < 530 ? Math.sin(Math.PI * uu(tw, 496, 530)) : 0;
  return (
    <g>
      <polygon points={pts([[gx0 + pw / 2, yb - gh], [gx1 - pw / 2, yb - gh], [gx1 + 40, yb + 120], [gx0 - 40, yb + 120]])} fill="url(#mz-w-gold)" opacity={(0.25 + 0.5 * burst) * gl * (1 - c * 0.7)} />
      <rect x={gx0 + pw / 2} y={yb - gh - 20} width={gx1 - gx0 - pw} height={gh + 20} fill="url(#mz-w-gold)" opacity={0.55 * gl} />
      <GateLeaf hx={gx0 + pw / 2} yb={yb} dir={1} lw={lw} gh={gh} a={a} tilt={tilt} d={d} />
      <GateLeaf hx={gx1 - pw / 2} yb={yb} dir={-1} lw={lw} gh={gh} a={a} tilt={tilt} d={d} />
      {tw >= 600 && tw < 612 && Array.from({ length: 10 }, (_, i) => { const q = (tw - 600) / 12, an = -Math.PI * H(i, 50), r = 10 + 70 * q * (0.5 + H(i, 51)); return <circle key={i} cx={f1(GATE_X + Math.cos(an) * r)} cy={f1(yb - gh * 0.5 + Math.sin(an) * r + 60 * q * q)} r={2.2 * (1 - q)} fill="#fff2b0" />; })}
      {pillar(gx0, 0)}{pillar(gx1, 1)}
    </g>
  );
};

/** the MISDIRECT: gold light blazing through the hedge just north of dead end (4,2) */
const leakAt = (t: number) => { t = wrap(t); return 0.35 + 0.65 * (uu(t, 360, 378) - uu(t, 402, 420)); };

export const HedgeLine: React.FC<{ t: number; line: number }> = ({ t, line }) => {
  const tilt = tiltAt(t), Y = (py: number) => MAZE_Y0 + py * tilt;
  const on = Array.from({ length: MAZE_W }, (_, x) => line === 0 ? x !== EXIT_CELL[0] : line === MAZE_H ? x !== START_CELL[0] : hasS(x, line - 1)); // south border: open ENTRANCE at the start column
  const low = line === MAZE_H, hh = low ? Math.min(SOUTH_H, hedgeHAt(t)) : hedgeHAt(t), py = line * CELL;
  const els = runs(on).map(([a, b]) => (
    <HedgeBox key={a} t={t} xa={MAZE_X0 + a * CELL - TH / 2} xb={MAZE_X0 + (b + 1) * CELL + TH / 2} yn={Y(py - TH / 2)} ys={Y(py + TH / 2)} hh={hh} o={{ front: true, seed: line * 50 + a, low }} />
  ));
  let leak: React.ReactNode = null;
  if (line === 2) {
    const k = leakAt(t) * gateL(t), x = MAZE_X0 + 4.55 * CELL, y = Y(py + TH / 2) - hedgeHAt(t) * 0.5, r = hedgeHAt(t) / 150;
    leak = <g>
      <ellipse cx={x} cy={y} rx={70 * r} ry={60 * r} fill="url(#mz-w-gold)" opacity={0.9 * k} />
      {[-0.5, -0.15, 0.2, 0.55].map((q, i) => <polygon key={i} points={pts([[x + q * 18, y], [x + q * 70 - 14, y + 120 * r], [x + q * 70 + 14, y + 120 * r]])} fill="#ffe08a" opacity={0.22 * k} />)}
      {[[-14, -10, 7], [8, -22, 5], [2, 6, 9], [20, 10, 5], [-24, 16, 4], [-4, -32, 4]].map(([dx, dy, rr], i) => <circle key={`c${i}`} cx={x + dx * r} cy={y + dy * r} r={rr * r} fill="#fff6c8" opacity={k} />)}
    </g>;
  }
  return <g>{els}{leak}{line === 0 && <Gate t={t} />}</g>;
};

export const HedgeCols: React.FC<{ t: number; row: number }> = ({ t, row }) => {
  const tilt = tiltAt(t), Y = (py: number) => MAZE_Y0 + py * tilt, hh = hedgeHAt(t), d = duskAt(t);
  const els: React.ReactNode[] = [];
  // outside in: boxes nearer the centre are drawn last
  const xs = Array.from({ length: MAZE_W + 1 }, (_, i) => i - 1).filter((x) => hasE(x, row));
  xs.sort((a, b) => Math.abs((b + 1) * CELL + MAZE_X0 - CX) - Math.abs((a + 1) * CELL + MAZE_X0 - CX));
  for (const x of xs) {
    const px = MAZE_X0 + (x + 1) * CELL, cont = row < MAZE_H - 1 && hasE(x, row + 1);
    els.push(<HedgeBox key={x} t={t} xa={px - TH / 2} xb={px + TH / 2} yn={Y(row * CELL - TH / 2)} ys={Y((row + 1) * CELL + (cont ? 0 : TH / 2))} hh={hh} o={{ front: !cont, seed: 1000 + row * 30 + x }} />);
  }
  // START row: the bench + the lamp post (after this row's back hedge so they stand in front of it)
  if (row === START_CELL[1]) {
    const cx = MAZE_X0 + (START_CELL[0] + 0.5) * CELL, cy = Y((START_CELL[1] + 0.5) * CELL), s = Math.max(0.25, hh / 150);
    const iron = "#15100c", lx = cx + 50, ly = cy - 34, lh = 150 * s, lamp = 0.55 + 0.45 * clamp(d * 1.4);
    els.push(<g key="lamp">
      <ellipse cx={lx} cy={ly} rx={10} ry={4} fill="#05040a" opacity={0.5} />
      <rect x={lx - 2.5} y={ly - lh} width={5} height={lh} fill={iron} />
      <rect x={lx - 1} y={ly - lh} width={1.5} height={lh} fill={mix("#ffb07a", "#6a4a5a", d)} opacity={0.6} />
      <circle cx={lx} cy={ly - lh - 12} r={60} fill="url(#mz-w-warm)" opacity={0.7 * lamp} />
      <rect x={lx - 8} y={ly - lh - 22} width={16} height={20} rx={3} fill="#fff0c0" opacity={0.6 + 0.4 * lamp} />
      <path d={`M${lx - 11} ${ly - lh - 22}L${lx} ${ly - lh - 32}L${lx + 11} ${ly - lh - 22}Z`} fill={iron} />
      <ellipse cx={lx} cy={ly + 30} rx={40} ry={14} fill="#ffcf7a" opacity={0.2 * lamp} />
      <rect x={lx - 6} y={ly + 4} width={12} height={70} fill="#ffd890" opacity={0.18 * lamp} />
    </g>);
  }
  return <g>{els}</g>;
};


/** the bench OUTSIDE the maze entrance (the perfectionist plans here); scene draws it after the south border */
export const OutsideBench: React.FC<{ t: number }> = ({ t }) => {
  if (revealAt(t) > 0.98) return null;
  const tilt = tiltAt(t), Y = (py: number) => MAZE_Y0 + py * tilt, d = duskAt(t);
  const cx = MAZE_X0 + (START_CELL[0] + 0.5) * CELL, cy = Y((8.9 + 0.5) * CELL);
  const bx = cx + BENCH.dx, by = cy + BENCH.dy, bw = BENCH.w / 2, sh = BENCH.seatH, wood = mix("#8a5a3a", "#3a2a2a", d), woodL = mix("#c88a5a", "#5a4040", d), iron = "#15100c";
  return (<g key="bench">
      <ellipse cx={bx} cy={by + 3} rx={bw + 8} ry={9} fill="#05040a" opacity={0.45} />
      {[-bw + 8, bw - 8].map((ox, i) => <rect key={i} x={bx + ox - 3} y={by - sh - 38} width={6} height={sh + 38} fill={iron} />)}
      <rect x={bx - bw} y={by - sh - 34} width={bw * 2} height={9} rx={2} fill={wood} />
      <rect x={bx - bw} y={by - sh - 21} width={bw * 2} height={9} rx={2} fill={wood} />
      <rect x={bx - bw} y={by - sh - 34} width={bw * 2} height={2} fill={woodL} />
      <polygon points={pts([[bx - bw - 3, by - sh - 9], [bx + bw + 3, by - sh - 9], [bx + bw + 5, by - sh + 2], [bx - bw - 5, by - sh + 2]])} fill={woodL} />
      <rect x={bx - bw - 5} y={by - sh + 2} width={bw * 2 + 10} height={5} fill={wood} />
    </g>
  );
};

// ---------------------------------------------------------------- front: fireflies, foreground leaves
const LEAVES = Array.from({ length: 16 }, (_, i) => ({ side: i < 9 ? -1 : 1, y: i < 9 ? 1500 + i * 52 : 1560 + (i - 9) * 55, len: lerp(60, 130, H(i, 120)), ang: lerp(-50, 30, H(i, 121)), ph: H(i, 122) * 6 }));
export const WorldFront: React.FC<{ t: number }> = ({ t }) => {
  const d = duskAt(t), rv = revealAt(t), c = cam(t), ff = clamp((d - 0.35) / 0.35) * (1 - rv * 0.5);
  const leafCol = mix("#0d2a18", "#050c08", d), rim = mix("#ff9a5a", "#5a3a4a", d);
  // foreground foliage, screen-anchored with a slight extra parallax
  const inv = `translate(${f1(c.cx)} ${f1(c.cy)}) scale(${(1 / c.k).toFixed(4)}) translate(${f1(-540 - (c.cx - 540) * 0.35 * c.k)} ${f1(-960 - (c.cy - 1000) * 0.35 * c.k)})`;
  const topiary = (x: number, y: number, k: number) => {
    const pot = mix("#b0603a", "#4a2a22", d), potL = mix("#e0905a", "#6a3a2a", d), g = mix("#ffb070", "#5a3a6a", d);
    return <g key={k} opacity={1 - rv}>
      <ellipse cx={x} cy={y + 4} rx={46} ry={12} fill="#05040a" opacity={0.5} />
      <path d={`M${x - 30} ${y - 52}H${x + 30}L${x + 22} ${y}H${x - 22}Z`} fill={pot} />
      <rect x={x - 34} y={y - 60} width={68} height={12} rx={3} fill={potL} />
      <rect x={x + 14} y={y - 48} width={6} height={46} fill="#000" opacity={0.18} />
      {[[0, -92, 34], [0, -150, 27], [0, -196, 19]].map(([dx, dy, r], i) => <g key={i}>
        <circle cx={x + dx} cy={y + dy} r={r} fill="url(#mz-w-leafF)" />
        <circle cx={x + dx} cy={y + dy} r={r} fill="#0a0618" opacity={0.25 + 0.4 * d} />
        <path d={`M${x + dx - r * 0.8} ${y + dy - r * 0.55}A${r} ${r} 0 0 1 ${x + dx + r * 0.95} ${y + dy - r * 0.2}`} stroke={g} strokeWidth={2.4} fill="none" opacity={0.75} />
      </g>)}
      <rect x={x - 2} y={y - 220} width={4} height={14} fill="#2a1a10" />
    </g>;
  };
  const pyS = MAZE_Y0 + MAZE_H * CELL * tiltAt(t) + 56;
  return (
    <g>
      {topiary(78, pyS + 230, 0)}{topiary(1004, pyS + 230, 1)}
      {ff > 0 && Array.from({ length: 28 }, (_, i) => {
        const x = MAZE_X0 + H(i, 130) * MAZE_W * CELL + 40 * noise1(t * 0.02 + i, 6), y = MAZE_Y0 + H(i, 131) * MAZE_H * CELL * tiltAt(t) - 40 - 50 * H(i, 133) + 25 * noise1(t * 0.025 + i * 3, 7);
        const fl = 0.5 + 0.5 * Math.sin(t * 0.25 + i * 2.1);
        return <g key={i}><circle cx={f1(x)} cy={f1(y)} r={9} fill="url(#mz-w-fire)" opacity={ff * fl} /><circle cx={f1(x)} cy={f1(y)} r={1.8} fill="#fbffd8" opacity={ff * fl} /></g>;
      })}
      <g transform={inv} opacity={1 - rv}>
        {LEAVES.map((l, i) => {
          const bx = l.side < 0 ? -10 : 1090, sway = 4 * Math.sin(t * 0.07 + l.ph), a = ((l.side < 0 ? l.ang : 180 - l.ang) + sway) * Math.PI / 180;
          const tx = bx + Math.cos(a) * l.len, ty = l.y + Math.sin(a) * l.len, nx = -Math.sin(a) * l.len * 0.22, ny = Math.cos(a) * l.len * 0.22;
          const mx = (bx + tx) / 2, my = (l.y + ty) / 2;
          const dd = `M${f1(bx)} ${f1(l.y)}Q${f1(mx + nx)} ${f1(my + ny)} ${f1(tx)} ${f1(ty)}Q${f1(mx - nx)} ${f1(my - ny)} ${f1(bx)} ${f1(l.y)}Z`;
          return <g key={i}><path d={dd} fill={leafCol} /><path d={`M${f1(bx)} ${f1(l.y)}Q${f1(mx - nx)} ${f1(my - ny)} ${f1(tx)} ${f1(ty)}`} stroke={rim} strokeWidth={1.6} fill="none" opacity={0.55} /></g>;
        })}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- screen space
export const ScreenFX: React.FC<{ t: number }> = ({ t }) => {
  const d = duskAt(t), rv = revealAt(t), tw = wrap(t);
  const [swx, swy] = parPt(t, 0.2, ...sunPos(t)), [sx, sy] = toScreen(t, swx, swy), [gx, gy] = toScreen(t, GATE_X, MAZE_Y0 - 50);
  const bloom = (1 - d) * (1 - rv);
  const flash = tw >= 498 && tw < 520 ? (tw < 503 ? uu(tw, 498, 503) : 1 - uu(tw, 503, 520)) : 0;
  const flare = (q: number, r: number, o: number) => <circle cx={f1(lerp(sx, 540, q))} cy={f1(lerp(sy, 960, q))} r={r} fill="#ffd8a0" opacity={o * bloom} />;
  return (
    <g style={{ pointerEvents: "none" }}>
      <circle cx={f1(sx)} cy={f1(sy)} r={300} fill="url(#mz-w-warm)" opacity={0.45 * bloom} style={{ mixBlendMode: "screen" }} />
      <g style={{ mixBlendMode: "screen" }}>{flare(0.55, 22, 0.12)}{flare(0.9, 40, 0.07)}{flare(1.35, 14, 0.12)}</g>
      {flash > 0 && <g style={{ mixBlendMode: "screen" }}>
        <circle cx={f1(gx)} cy={f1(gy)} r={480} fill="url(#mz-w-gold)" opacity={0.6 * flash} />
        {Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2 + 0.2, L = 1400, w = 0.05 + 0.04 * H(i, 160); return <polygon key={i} points={pts([[gx, gy], [gx + Math.cos(a - w) * L, gy + Math.sin(a - w) * L], [gx + Math.cos(a + w) * L, gy + Math.sin(a + w) * L]])} fill="#ffd46a" opacity={0.12 * flash} />; })}
        <rect width={1080} height={1920} fill="#ffcf6a" opacity={0.04 * flash} />
      </g>}
      <rect width={1080} height={1920} fill="url(#mz-w-vig)" />
      <rect width={1080} height={1920} filter="url(#mz-w-grain)" opacity={0.05} style={{ mixBlendMode: "overlay" }} />
    </g>
  );
};
