// SKIP. WORLD agent. One room at one camera spot; its CONTENTS change by tl.SETS (hard cuts hidden by the fast-forward
// effect; the hospital fades in, the hall grows). 2.5D like timemoney: objects are authored in FIGURE-PLANE coords and
// drawn at a depth q (q = 1 the figure plane, q < 1 farther, q > 1 nearer) by scaling about a vanishing point under the
// camera centre, so every top face / side face / the back wall swing a little with the camera (parallax).
// The DESK LAMP at tl.LAMP stays at the same place in every set (the warm main light) with the yellow CALL MOM note.
// Colour only as meaning: the yellow note, pale-blue memory (the hospital bed while the ghost holds her hand), the hall's
// cold hollow gold; red/cyan only in the FF RGB split. Everything else B&W. Pure function of t.
import React from "react";
import { clamp, ease, hash, lerp } from "../../kit/core";
import {
  BARBELL_IN, BED, BG, BURST, CRIB_IN, DESK, FILM, FLOOR_Y, GHOST, GHOST_DK, GOLD, HALL_GROW, HERO_X, HOSPITAL_FADE, LAMP,
  MOM_HAND, NIGHT, NOTE_YELLOW, SetId, cam, ffAt, setAt, u, w2s,
} from "./tl";

const TAU = Math.PI * 2;
const f1 = (n: number) => n.toFixed(1);
type Pt = [number, number];
const pts = (p: Pt[]) => p.map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ");

// ---------------------------------------------------------------- perspective
type VP = { x: number; y: number };
const vpAt = (t: number): VP => { const c = cam(t); return { x: c.cx, y: c.cy - 175 }; };
/** the back wall's depth */
const QW = 0.74;
const prj = (vp: VP, x: number, y: number, q: number): Pt => [vp.x + (x - vp.x) * q, vp.y + (y - vp.y) * q];
const depthT = (vp: VP, q: number) => `translate(${f1(vp.x)} ${f1(vp.y)}) scale(${q.toFixed(4)}) translate(${f1(-vp.x)} ${f1(-vp.y)})`;
const Dg: React.FC<{ vp: VP; q: number; op?: number; children: React.ReactNode }> = ({ vp, q, op, children }) => (
  <g transform={depthT(vp, q)} opacity={op}>{children}</g>
);

type BoxC = { front: string; top: string; side: string; edge?: string };
/** a solid box: figure-plane x0..x1, y0 (top) .. y1 (bottom), from depth qN (near face) to qF (far) */
const Box: React.FC<{ vp: VP; x0: number; x1: number; y0: number; y1: number; qN: number; qF: number; c: BoxC; op?: number }> = ({ vp, x0, x1, y0, y1, qN, qF, c, op }) => {
  const a = prj(vp, x0, y0, qN), b = prj(vp, x1, y0, qN), bf = prj(vp, x1, y0, qF), af = prj(vp, x0, y0, qF);
  const a2 = prj(vp, x0, y1, qN), b2 = prj(vp, x1, y1, qN), bf2 = prj(vp, x1, y1, qF), af2 = prj(vp, x0, y1, qF);
  return (
    <g opacity={op}>
      {vp.x > x1 && <polygon points={pts([b, bf, bf2, b2])} fill={c.side} />}
      {vp.x < x0 && <polygon points={pts([a, af, af2, a2])} fill={c.side} />}
      {y0 > vp.y && <polygon points={pts([a, b, bf, af])} fill={c.top} />}
      <rect x={a[0]} y={a[1]} width={b[0] - a[0]} height={a2[1] - a[1]} fill={c.front} />
      {c.edge && <rect x={a[0]} y={a[1] - 0.8} width={b[0] - a[0]} height={2} fill={c.edge} opacity={0.8} />}
    </g>
  );
};

// ---------------------------------------------------------------- set timing
const setOp = (t: number, s: SetId) => {
  const cur = setAt(t);
  const hf = u(t, HOSPITAL_FADE[0], HOSPITAL_FADE[1]);
  if (cur === "hospital") return s === "hospital" ? hf : s === "home2" ? 1 - hf : 0;
  // the hospital (bed + mom + her reaching hand) stays through the ghost's G.BDAY window, then gives way to the empty room
  if (cur === "empty" && t < MEM_END + 3) { const e = u(t, MEM_END, MEM_END + 3); return s === "empty" ? e : s === "hospital" ? 1 - e : 0; }
  return cur === s ? 1 : 0;
};
/** end of the ghost's hospital moment (tl.G.BDAY[1]) */
const MEM_END = 337;
const nightAt = (t: number) => u(t, NIGHT[0], NIGHT[1]);
const tableX1 = (t: number) => lerp(DESK.x1, 1700, ease.inOut(u(t, HALL_GROW[0], HALL_GROW[0] + 34)));
const CHAIR_XS = [660, 860, 1060, 1260, 1460, 1640];
/** chair i (0..11): even = far side, odd = near side; pops in one by one */
const chairPop = (t: number, i: number) => { const j = Math.floor(i / 2), t0 = 364 + j * 6 + (i % 2) * 3; return ease.back(u(t, t0, t0 + 6)); };
const chandY = (t: number) => lerp(-420, 640, ease.out(u(t, 368, 404)));

// ---------------------------------------------------------------- palettes
const WOOD: BoxC = { front: "#211f1b", top: "#3d3a34", side: "#171613", edge: "#5d584f" };
const WOOD_DK: BoxC = { front: "#1a1916", top: "#302e29", side: "#121110", edge: "#4a463f" };
const METAL: BoxC = { front: "#3a3c40", top: "#55585d", side: "#26282b", edge: "#80848a" };
const CLOTH: BoxC = { front: "#7c7a75", top: "#bdb9b1", side: "#5b5955", edge: "#dcd8cf" };

// ---------------------------------------------------------------- defs
export const WorldDefs: React.FC = () => (
  <defs>
    <radialGradient id="sk-w-shadow"><stop offset="0" stopColor="#000" stopOpacity="0.7" /><stop offset="0.6" stopColor="#000" stopOpacity="0.3" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
    <radialGradient id="sk-w-warm"><stop offset="0" stopColor="#fff1d6" stopOpacity="0.32" /><stop offset="0.35" stopColor="#fff1d6" stopOpacity="0.12" /><stop offset="1" stopColor="#fff1d6" stopOpacity="0" /></radialGradient>
    <radialGradient id="sk-w-pool"><stop offset="0" stopColor="#fff4dc" stopOpacity="0.42" /><stop offset="0.5" stopColor="#fff4dc" stopOpacity="0.14" /><stop offset="1" stopColor="#fff4dc" stopOpacity="0" /></radialGradient>
    <radialGradient id="sk-w-bulb"><stop offset="0" stopColor="#fffaf0" stopOpacity="1" /><stop offset="0.4" stopColor="#fff1d6" stopOpacity="0.55" /><stop offset="1" stopColor="#fff1d6" stopOpacity="0" /></radialGradient>
    <radialGradient id="sk-w-white"><stop offset="0" stopColor="#fff" stopOpacity="0.16" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    <radialGradient id="sk-w-cold"><stop offset="0" stopColor="#dbe4ee" stopOpacity="0.2" /><stop offset="0.5" stopColor="#dbe4ee" stopOpacity="0.07" /><stop offset="1" stopColor="#dbe4ee" stopOpacity="0" /></radialGradient>
    <radialGradient id="sk-w-gold"><stop offset="0" stopColor={GOLD} stopOpacity="0.2" /><stop offset="0.45" stopColor="#c9b98f" stopOpacity="0.07" /><stop offset="1" stopColor="#c9b98f" stopOpacity="0" /></radialGradient>
    <radialGradient id="sk-w-ghostglow"><stop offset="0" stopColor={GHOST} stopOpacity="0.28" /><stop offset="1" stopColor={GHOST} stopOpacity="0" /></radialGradient>
    <linearGradient id="sk-w-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1d6" stopOpacity="0.34" /><stop offset="1" stopColor="#fff1d6" stopOpacity="0.04" /></linearGradient>
    <linearGradient id="sk-w-shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e9eef3" stopOpacity="0.1" /><stop offset="1" stopColor="#e9eef3" stopOpacity="0" /></linearGradient>
    <linearGradient id="sk-w-refl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.12" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
    <linearGradient id="sk-w-ao" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0.5" /><stop offset="1" stopColor="#000" stopOpacity="0" /></linearGradient>
    <linearGradient id="sk-w-pilaster" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#0c0d10" /><stop offset="0.3" stopColor="#24262b" /><stop offset="0.7" stopColor="#1a1c20" /><stop offset="1" stopColor="#0b0c0e" /></linearGradient>
    <linearGradient id="sk-w-sky-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#06070a" /><stop offset="1" stopColor="#14171d" /></linearGradient>
    <linearGradient id="sk-w-sky-day" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9dde1" /><stop offset="1" stopColor="#a9b0b6" /></linearGradient>
    <linearGradient id="sk-w-sky-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b3d42" /><stop offset="0.75" stopColor="#7d7c78" /><stop offset="1" stopColor="#9a968e" /></linearGradient>
    <linearGradient id="sk-w-sky-grey" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a4e53" /><stop offset="1" stopColor="#5d6166" /></linearGradient>
    <linearGradient id="sk-w-sky-hall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#090b10" /><stop offset="1" stopColor="#1a1f28" /></linearGradient>
    <linearGradient id="sk-w-walltop" gradientUnits="userSpaceOnUse" x1="0" y1="250" x2="0" y2="1120"><stop offset="0" stopColor={BG} stopOpacity="0.92" /><stop offset="0.55" stopColor={BG} stopOpacity="0.45" /><stop offset="1" stopColor={BG} stopOpacity="0" /></linearGradient>
    <linearGradient id="sk-w-wallside" gradientUnits="userSpaceOnUse" x1="-300" y1="0" x2="1700" y2="0"><stop offset="0" stopColor={BG} stopOpacity="0.7" /><stop offset="0.3" stopColor={BG} stopOpacity="0" /><stop offset="0.7" stopColor={BG} stopOpacity="0" /><stop offset="1" stopColor={BG} stopOpacity="0.75" /></linearGradient>
    <filter id="sk-w-soft2" x="-0.5" y="-0.5" width="2" height="2"><feGaussianBlur stdDeviation="4" /></filter>
    <radialGradient id="sk-w-vig" cx="0.5" cy="0.5" r="0.72">
      <stop offset="0.5" stopColor="#000" stopOpacity="0" /><stop offset="0.82" stopColor="#000" stopOpacity="0.38" /><stop offset="1" stopColor="#000" stopOpacity="0.75" />
    </radialGradient>
    <pattern id="sk-w-scan" width="8" height="6" patternUnits="userSpaceOnUse"><rect width="8" height="2" fill="#fff" opacity="0.5" /></pattern>
  </defs>
);

// ---------------------------------------------------------------- the back wall (drawn in wall space: scale QW about the VP)
type Sky = "night" | "day" | "dusk" | "soft" | "blinds" | "grey";
const WIN = { x0: 110, x1: 340, y0: 560, y1: 900 }; // wall space
const Window: React.FC<{ t: number; sky: Sky; night?: number }> = ({ t, sky, night = 0 }) => {
  const { x0, x1, y0, y1 } = WIN, w = x1 - x0, h = y1 - y0, mx = (x0 + x1) / 2;
  const glass = (fill: string, op = 1) => <rect x={x0} y={y0} width={w} height={h} fill={fill} opacity={op} />;
  const city = (op: number) => (
    <g opacity={op}>
      {[0, 1, 2, 3, 4, 5].map((i) => { const bx = x0 + i * 40 - 6, bh = 70 + hash(i * 3.1) * 120; return <rect key={i} x={bx} y={y1 - bh} width={34 + hash(i) * 12} height={bh} fill="#030304" />; })}
      {Array.from({ length: 16 }, (_, i) => {
        const lx = x0 + 8 + hash(i * 7.7) * (w - 16), ly = y1 - 10 - hash(i * 5.3) * 140, on = hash(i * 2.1 + Math.floor(t / 90)) > 0.25;
        return on ? <rect key={i} x={lx} y={ly} width={4} height={5} fill="#e9e3d2" opacity={0.25 + 0.35 * hash(i)} /> : null;
      })}
      <circle cx={x1 - 52} cy={y0 + 60} r={17} fill="#d9dbe0" opacity={0.75} />
      <circle cx={x1 - 52} cy={y0 + 60} r={40} fill="url(#sk-w-white)" />
    </g>
  );
  return (
    <g>
      {(sky === "day" || sky === "soft" || sky === "blinds") && <ellipse cx={mx} cy={(y0 + y1) / 2} rx={w * 1.4} ry={h * 1.1} fill="url(#sk-w-white)" opacity={sky === "day" ? 1 : 0.6} />}
      <rect x={x0 - 14} y={y0 - 14} width={w + 28} height={h + 28} fill="#26262a" />
      {sky === "night" && <>{glass("url(#sk-w-sky-night)")}{city(1)}</>}
      {sky === "day" && glass("url(#sk-w-sky-day)")}
      {sky === "soft" && <>{glass("url(#sk-w-sky-day)")}{glass("#000", 0.32)}</>}
      {sky === "grey" && glass("url(#sk-w-sky-grey)")}
      {sky === "dusk" && <>{glass("url(#sk-w-sky-dusk)")}{glass("url(#sk-w-sky-night)", night)}{city(night)}</>}
      {sky === "blinds" && <>
        {glass("url(#sk-w-sky-day)")}{glass("#000", 0.15)}
        {Array.from({ length: Math.floor(h / 15) }, (_, i) => <rect key={i} x={x0} y={y0 + 4 + i * 15} width={w} height={8} fill="#8c9196" opacity={0.9} />)}
        <rect x={x0} y={y0} width={w} height={10} fill="#5c6065" />
      </>}
      <rect x={mx - 5} y={y0} width={10} height={h} fill="#1c1c1f" />
      <rect x={x0} y={y0 + h * 0.42} width={w} height={9} fill="#1c1c1f" />
      <rect x={x0 - 14} y={y0 - 14} width={w + 28} height={h + 28} fill="none" stroke="#323236" strokeWidth={3} />
      <rect x={x0 - 26} y={y1 + 14} width={w + 52} height={14} fill="#36363a" />
      <rect x={x0 - 26} y={y1 + 28} width={w + 52} height={6} fill="#000" opacity={0.5} />
    </g>
  );
};
const WALL_DECOR = { x: 980, y: 770 }; // wall space: the clock / diploma / family photos spot (right, above the furniture)
const Clock: React.FC<{ t: number }> = ({ t }) => {
  const { x, y } = WALL_DECOR, R = 48, sec = Math.floor(t / 30) * 6;
  const hand = (deg: number, len: number, wdt: number, col: string) => {
    const a = (deg - 90) * Math.PI / 180;
    return <line x1={x} y1={y} x2={x + Math.cos(a) * len} y2={y + Math.sin(a) * len} stroke={col} strokeWidth={wdt} strokeLinecap="round" />;
  };
  return (
    <g>
      <circle cx={x + 4} cy={y + 6} r={R + 6} fill="#000" opacity={0.4} />
      <circle cx={x} cy={y} r={R + 5} fill="#2d2d31" />
      <circle cx={x} cy={y} r={R} fill="#c9c5bc" />
      {Array.from({ length: 12 }, (_, i) => { const a = i * TAU / 12, r2 = R - (i % 3 ? 9 : 14); return <line key={i} x1={x + Math.cos(a) * (R - 4)} y1={y + Math.sin(a) * (R - 4)} x2={x + Math.cos(a) * r2} y2={y + Math.sin(a) * r2} stroke="#222" strokeWidth={i % 3 ? 2 : 4} />; })}
      {hand(60, R * 0.5, 6, "#151515")}
      {hand(0, R * 0.78, 4, "#151515")}
      {hand(sec, R * 0.82, 1.5, "#555")}
      <circle cx={x} cy={y} r={4} fill="#151515" />
      <text x={x} y={y + R * 0.45} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={700} fontSize={9} fill="#333">2:00</text>
    </g>
  );
};
const Diploma: React.FC = () => {
  const { x, y } = WALL_DECOR, w = 128, h = 96;
  return (
    <g>
      <rect x={x - w / 2 + 6} y={y - h / 2 + 8} width={w} height={h} fill="#000" opacity={0.45} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} fill="#2a2724" />
      <rect x={x - w / 2 + 9} y={y - h / 2 + 9} width={w - 18} height={h - 18} fill="#dcd8ce" />
      <rect x={x - 34} y={y - 30} width={68} height={6} fill="#6d6a64" />
      {[0, 1, 2].map((i) => <rect key={i} x={x - 40 + i * 6} y={y - 12 + i * 10} width={80 - i * 12} height={2.5} fill="#8d8a84" />)}
      <circle cx={x + 30} cy={y + 24} r={9} fill="#8a8680" />
      <path d={`M${x + 26} ${y + 30} l-4 12 l6 -4 l4 5 l2 -12`} fill="#6d6a64" />
    </g>
  );
};
const FamilyFrames: React.FC = () => {
  const { x, y } = WALL_DECOR;
  return (
    <g>
      {[[-40, -10, 56, 70], [34, 8, 48, 60]].map(([dx, dy, w, h], i) => (
        <g key={i}>
          <rect x={x + dx - w / 2} y={y + dy - h / 2} width={w} height={h} fill="#2a2724" />
          <rect x={x + dx - w / 2 + 6} y={y + dy - h / 2 + 6} width={w - 12} height={h - 12} fill="#9a968e" />
          <circle cx={x + dx - 6} cy={y + dy - 4} r={7} fill="#5f646c" />
          <circle cx={x + dx + 9} cy={y + dy + 2} r={5} fill="#5f646c" />
          <rect x={x + dx - 15} y={y + dy + 4} width={18} height={14} rx={6} fill="#5f646c" />
        </g>
      ))}
    </g>
  );
};
const Wall: React.FC<{ fill: string; light?: number }> = ({ fill, light = 0.7 }) => (
  <g>
    <rect x={-2600} y={-2400} width={7400} height={2400 + FLOOR_Y} fill={fill} />
    <ellipse cx={720} cy={900} rx={900} ry={620} fill="url(#sk-w-white)" opacity={light * 0.6} />
    <rect x={-2600} y={-2400} width={7400} height={2650} fill={BG} opacity={0.92} />
    <rect x={-2600} y={250} width={7400} height={FLOOR_Y - 250} fill="url(#sk-w-walltop)" />
    <rect x={-2600} y={-2400} width={7400} height={2400 + FLOOR_Y} fill="url(#sk-w-wallside)" />
    <rect x={-2600} y={FLOOR_Y - 22} width={7400} height={22} fill="#000" opacity={0.35} />
    <rect x={-2600} y={FLOOR_Y - 23} width={7400} height={2} fill="#fff" opacity={0.08} />
  </g>
);

// ---------------------------------------------------------------- floors (figure-plane space; the wall base is depth QW)
type FloorKind = "wood" | "vinyl" | "marble";
const Floor: React.FC<{ vp: VP; kind: FloorKind; tone?: number }> = ({ vp, kind, tone = 1 }) => {
  const yb = prj(vp, 0, FLOOR_Y, QW)[1], Y2 = 2700, qB = (Y2 - vp.y) / (FLOOR_Y - vp.y);
  const id = `sk-w-floor-${kind}`;
  const c = kind === "marble" ? ["#26282d", "#34373d", "#16171a"] : kind === "vinyl" ? ["#2c2e30", "#3b3d40", "#121314"] : ["#1e1c19", "#34312c", "#100f0e"];
  const lines: React.ReactNode[] = [];
  if (kind === "wood") {
    const BW = 46;
    for (let X = -1400, k = 0; X <= 2600; X += BW, k++) {
      const a = prj(vp, X, FLOOR_Y, QW), b = prj(vp, X, FLOOR_Y, qB);
      lines.push(<line key={`b${k}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#0c0b0a" strokeWidth={1.6} opacity={0.75} />);
      for (let r = 0; r < 4; r++) {
        const q = QW + (0.1 + r * 0.17 + hash(k * 3.3 + r) * 0.12) * (1.25 - QW) * 1.4, p0 = prj(vp, X, FLOOR_Y, q), p1 = prj(vp, X + BW, FLOOR_Y, q);
        lines.push(<line key={`e${k}_${r}`} x1={p0[0]} y1={p0[1]} x2={p1[0]} y2={p1[1]} stroke="#0c0b0a" strokeWidth={1.2} opacity={0.6} />);
      }
    }
  } else {
    const TW = kind === "marble" ? 170 : 90, lc = kind === "marble" ? "#4a4d54" : "#1a1b1d";
    const qs: number[] = []; for (let i = 0; i < 14; i++) { const q = 1 / (1 / QW - i * (kind === "marble" ? 0.16 : 0.09)); if (q > 0 && q < qB) qs.push(q); }
    qs.push(qB);
    for (let X = -1400 + (kind === "marble" ? 50 : 0), k = 0; X <= 2800; X += TW, k++) {
      if (kind === "marble") {
        for (let r = 0; r < qs.length - 1; r++) {
          if ((k + r) % 2) continue;
          const p: Pt[] = [prj(vp, X, FLOOR_Y, qs[r]), prj(vp, X + TW, FLOOR_Y, qs[r]), prj(vp, X + TW, FLOOR_Y, qs[r + 1]), prj(vp, X, FLOOR_Y, qs[r + 1])];
          lines.push(<polygon key={`t${k}_${r}`} points={pts(p)} fill="#000" opacity={0.22} />);
        }
      }
      const a = prj(vp, X, FLOOR_Y, QW), b = prj(vp, X, FLOOR_Y, qB);
      lines.push(<line key={`b${k}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={lc} strokeWidth={1.2} opacity={0.6} />);
    }
    qs.forEach((q, r) => { const y = prj(vp, 0, FLOOR_Y, q)[1]; lines.push(<line key={`h${r}`} x1={-3000} y1={y} x2={5000} y2={y} stroke={lc} strokeWidth={1.2} opacity={0.5} />); });
    if (kind === "marble") {
      for (let i = 0; i < 9; i++) {
        const X = -300 + i * 330 + hash(i * 9.1) * 120, q0 = QW + hash(i * 2.7) * 0.2, q1 = q0 + 0.25 + hash(i * 4.4) * 0.3;
        const p0 = prj(vp, X, FLOOR_Y, q0), p1 = prj(vp, X + 140 * (hash(i) - 0.3), FLOOR_Y, q1), pm = prj(vp, X + 60, FLOOR_Y, (q0 + q1) / 2);
        lines.push(<path key={`v${i}`} d={`M${f1(p0[0])} ${f1(p0[1])} Q${f1(pm[0] + 30)} ${f1(pm[1])} ${f1(p1[0])} ${f1(p1[1])}`} stroke="#8d929a" strokeWidth={1} fill="none" opacity={0.18} />);
      }
    }
  }
  return (
    <g>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={yb} x2="0" y2={yb + 620}>
          <stop offset="0" stopColor={c[0]} /><stop offset="0.25" stopColor={c[1]} /><stop offset="0.6" stopColor={c[2]} /><stop offset="1" stopColor={BG} />
        </linearGradient>
      </defs>
      <rect x={-3000} y={yb} width={8000} height={Y2 - yb} fill={`url(#${id})`} />
      <g opacity={tone}>{lines}</g>
      <rect x={-3000} y={yb} width={8000} height={16} fill="url(#sk-w-ao)" />
    </g>
  );
};

// ---------------------------------------------------------------- furniture pieces
/** a table/desk: a top slab + 4 legs (+ optional drawer block on the right) */
const Desk: React.FC<{ vp: VP; x0: number; x1: number; top: number; c: BoxC; legC?: BoxC; thick?: number; qN?: number; qF?: number; drawer?: boolean; legW?: number }> = ({ vp, x0, x1, top, c, legC, thick = 16, qN = 1.06, qF = 0.86, drawer, legW = 12 }) => {
  const L = legC ?? c, qn = qN - 0.01, qf = qF + 0.01;
  return (
    <g>
      <Box vp={vp} x0={x0 + 6} x1={x0 + 6 + legW} y0={top + thick} y1={FLOOR_Y} qN={qf + 0.02} qF={qf} c={L} />
      <Box vp={vp} x0={x1 - 6 - legW} x1={x1 - 6} y0={top + thick} y1={FLOOR_Y} qN={qf + 0.02} qF={qf} c={L} />
      {drawer && <Box vp={vp} x0={x1 - 110} x1={x1 - 6} y0={top + thick} y1={FLOOR_Y} qN={qn} qF={qf} c={c} />}
      {[x0 + 12, x1 - 12].map((x, i) => { const p = prj(vp, x, FLOOR_Y, (qn + qf) / 2); return <ellipse key={i} cx={p[0]} cy={p[1]} rx={22} ry={5} fill="url(#sk-w-shadow)" />; })}
      <Box vp={vp} x0={x0 + 6} x1={x0 + 6 + legW} y0={top + thick} y1={FLOOR_Y} qN={qn} qF={qn - 0.02} c={L} />
      {!drawer && <Box vp={vp} x0={x1 - 6 - legW} x1={x1 - 6} y0={top + thick} y1={FLOOR_Y} qN={qn} qF={qn - 0.02} c={L} />}
      {drawer && (() => { const a = prj(vp, x1 - 100, top + thick + 30, qn), b = prj(vp, x1 - 16, top + thick + 30, qn); return <g><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#000" strokeWidth={2} opacity={0.6} /><rect x={(a[0] + b[0]) / 2 - 10} y={a[1] - 14} width={20} height={4} rx={2} fill="#6d685f" /></g>; })()}
      <Box vp={vp} x0={x0} x1={x1} y0={top} y1={top + thick} qN={qN} qF={qF} c={c} />
    </g>
  );
};
/** a cabinet / dresser / open shelf */
const Cabinet: React.FC<{ vp: VP; x0: number; x1: number; top: number; c: BoxC; kind: "drawers" | "doors" | "shelf" }> = ({ vp, x0, x1, top, c, kind }) => {
  const qN = 1.0, qF = 0.84, a = prj(vp, x0, top, qN), b = prj(vp, x1, FLOOR_Y - 10, qN);
  return (
    <g>
      <ellipse cx={(a[0] + b[0]) / 2} cy={b[1] + 6} rx={(b[0] - a[0]) * 0.6} ry={8} fill="url(#sk-w-shadow)" />
      {kind === "shelf" ? (
        <g>
          <Box vp={vp} x0={x0} x1={x1} y0={top} y1={FLOOR_Y - 6} qN={qF + 0.02} qF={qF} c={{ ...c, front: "#151412" }} />
          {[top, top + 62].map((y, i) => <Box key={i} vp={vp} x0={x0} x1={x1} y0={y} y1={y + 10} qN={qN} qF={qF} c={c} />)}
          <Box vp={vp} x0={x0} x1={x1} y0={FLOOR_Y - 14} y1={FLOOR_Y - 4} qN={qN} qF={qF} c={c} />
          {[0, 1, 2, 3, 4].map((i) => { const bx = x0 + 18 + i * 15, bh = 42 + hash(i * 3.3) * 12; const p = prj(vp, bx, top + 62, 0.93), p2 = prj(vp, bx + 12, top + 62 - bh + 72, 0.93); const pb = prj(vp, bx, FLOOR_Y - 14, 0.93); return <rect key={i} x={p[0]} y={p2[1] - 0} width={p2[0] - p[0]} height={pb[1] - p2[1]} fill={["#6b6862", "#3c3a36", "#8d8a84", "#4d4a45", "#a29e96"][i]} />; })}
          {(() => { const p = prj(vp, x1 - 70, FLOOR_Y - 14, 0.93); return <g><rect x={p[0]} y={p[1] - 40} width={44} height={40} fill="#5a5752" /><rect x={p[0] + 4} y={p[1] - 36} width={36} height={4} fill="#000" opacity={0.4} /></g>; })()}
          <Box vp={vp} x0={x0} x1={x0 + 10} y0={top} y1={FLOOR_Y - 4} qN={qN} qF={qF} c={c} />
          <Box vp={vp} x0={x1 - 10} x1={x1} y0={top} y1={FLOOR_Y - 4} qN={qN} qF={qF} c={c} />
        </g>
      ) : (
        <g>
          <Box vp={vp} x0={x0} x1={x1} y0={top + 12} y1={FLOOR_Y - 10} qN={qN - 0.01} qF={qF + 0.01} c={c} />
          <Box vp={vp} x0={x0 - 6} x1={x1 + 6} y0={top} y1={top + 12} qN={qN + 0.015} qF={qF} c={{ ...c, front: c.top }} />
          {kind === "drawers" && [0, 1, 2].map((i) => {
            const y = top + 16 + i * 40, p = prj(vp, x0 + 8, y, qN - 0.01), p2 = prj(vp, x1 - 8, y + 34, qN - 0.01);
            return <g key={i}><rect x={p[0]} y={p[1]} width={p2[0] - p[0]} height={p2[1] - p[1]} fill="none" stroke="#000" strokeWidth={1.6} opacity={0.6} /><circle cx={(p[0] + p2[0]) / 2} cy={(p[1] + p2[1]) / 2} r={3.5} fill="#77726a" /></g>;
          })}
          {kind === "doors" && [0, 1].map((i) => {
            const xm = (x0 + x1) / 2, p = prj(vp, i ? xm + 3 : x0 + 8, top + 18, qN - 0.01), p2 = prj(vp, i ? x1 - 8 : xm - 3, FLOOR_Y - 18, qN - 0.01);
            return <g key={i}><rect x={p[0]} y={p[1]} width={p2[0] - p[0]} height={p2[1] - p[1]} fill="none" stroke="#000" strokeWidth={1.6} opacity={0.6} /><rect x={i ? p[0] + 6 : p2[0] - 9} y={(p[1] + p2[1]) / 2 - 10} width={3} height={20} fill="#77726a" /></g>;
          })}
          {[x0 + 4, x1 - 14].map((x, i) => <Box key={i} vp={vp} x0={x} x1={x + 10} y0={FLOOR_Y - 10} y1={FLOOR_Y} qN={qN - 0.02} qF={qN - 0.04} c={WOOD_DK} />)}
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- props
const BOOKS = Array.from({ length: 11 }, (_, i) => ({ h: 13 + hash(i * 7.1) * 10, w: 74 + hash(i * 3.7) * 26, dx: (hash(i * 5.9) - 0.5) * 14, pages: hash(i * 2.3) > 0.45, tone: hash(i * 9.9) }));
const BookTower: React.FC<{ vp: VP }> = ({ vp }) => {
  let y = DESK.top;
  const cx = 648;
  return (
    <Dg vp={vp} q={0.97}>
      <ellipse cx={cx} cy={DESK.top + 2} rx={56} ry={6} fill="url(#sk-w-shadow)" />
      {BOOKS.map((b, i) => {
        y -= b.h;
        const x = cx - b.w / 2 + b.dx, col = b.pages ? "#d6d1c6" : ["#3b3935", "#57534d", "#2b2a27", "#6d6962"][Math.floor(b.tone * 4)];
        return (
          <g key={i}>
            <rect x={x} y={y} width={b.w} height={b.h} rx={1.5} fill={col} />
            {b.pages ? <>
              {[0.3, 0.55, 0.8].map((k) => <line key={k} x1={x + 4} y1={y + b.h * k} x2={x + b.w - 4} y2={y + b.h * k} stroke="#9c978d" strokeWidth={0.7} />)}
              <rect x={x} y={y} width={b.w} height={2.5} fill="#55524c" /><rect x={x} y={y + b.h - 2.5} width={b.w} height={2.5} fill="#55524c" />
            </> : <>
              <rect x={x + 6} y={y + b.h * 0.3} width={b.w - 12} height={Math.max(2, b.h * 0.18)} fill="#fff" opacity={0.12} />
              <rect x={x} y={y} width={b.w} height={1.5} fill="#fff" opacity={0.15} />
            </>}
            <rect x={x} y={y + b.h - 1.2} width={b.w} height={1.2} fill="#000" opacity={0.5} />
          </g>
        );
      })}
    </Dg>
  );
};
const Laptop: React.FC<{ vp: VP }> = ({ vp }) => (
  <Dg vp={vp} q={0.96}>
    <ellipse cx={650} cy={DESK.top + 1} rx={46} ry={5} fill="url(#sk-w-shadow)" />
    <rect x={612} y={DESK.top - 6} width={78} height={6} rx={2} fill="#9a9ea4" />
    <polygon points={pts([[684, DESK.top - 6], [690, DESK.top - 6], [712, DESK.top - 86], [705, DESK.top - 88]])} fill="#b9bdc2" />
    <polygon points={pts([[681, DESK.top - 6], [684, DESK.top - 6], [705, DESK.top - 88], [701, DESK.top - 86]])} fill="#fff" opacity={0.5} />
    <rect x={588} y={DESK.top - 26} width={18} height={26} rx={3} fill="#cfcbc3" />
    <path d={`M587 ${DESK.top - 20} q-9 2 -7 9 q2 6 8 5`} stroke="#cfcbc3" strokeWidth={3} fill="none" />
  </Dg>
);
const Barbell: React.FC<{ vp: VP; t: number }> = ({ vp, t }) => {
  if (t < BARBELL_IN) return null;
  const a = t - BARBELL_IN, fall = clamp(a / 7), dy = -170 * (1 - ease.in(fall)) - (a >= 7 && a < 13 ? 10 * Math.sin(((a - 7) / 6) * Math.PI) * (1 - (a - 7) / 6) : 0);
  const R = 37, yA = FLOOR_Y - R, x0 = 540, x1 = 800;
  const plate = (x: number, w: number, r: number, k: number) => (
    <g key={k}>
      <rect x={x} y={yA - r + dy} width={w} height={r * 2} rx={3} fill="#2a2b2e" />
      <rect x={x + 1.5} y={yA - r + 2 + dy} width={2.5} height={r * 2 - 4} fill="#fff" opacity={0.18} />
    </g>
  );
  return (
    <Dg vp={vp} q={1.1}>
      <ellipse cx={(x0 + x1) / 2} cy={FLOOR_Y + 2} rx={140 * (0.5 + 0.5 * fall)} ry={8} fill="url(#sk-w-shadow)" opacity={0.4 + 0.6 * fall} />
      <rect x={x0} y={yA - 3 + dy} width={x1 - x0} height={6} rx={3} fill="#8f9399" />
      <rect x={x0} y={yA - 3 + dy} width={x1 - x0} height={2} fill="#fff" opacity={0.3} />
      {plate(574, 13, R, 0)}{plate(588, 10, R - 9, 1)}{plate(743, 13, R, 2)}{plate(732, 10, R - 9, 3)}
      <rect x={568} y={yA - 7 + dy} width={6} height={14} fill="#5f646c" /><rect x={756} y={yA - 7 + dy} width={6} height={14} fill="#5f646c" />
      {a >= 7 && a < 20 && Array.from({ length: 8 }, (_, j) => {
        const k = (a - 7) / 13, dir = (j / 7) * 2 - 1, x = (j < 4 ? 581 : 749) + dir * 30 * ease.out(k);
        return <circle key={j} cx={x} cy={FLOOR_Y - 4 - 12 * ease.out(k) * hash(j)} r={4 + 8 * k} fill="#8f8a82" opacity={0.3 * (1 - k)} />;
      })}
    </Dg>
  );
};
/** the crib with the crying baby (home, from CRIB_IN) */
const Crib: React.FC<{ vp: VP; t: number }> = ({ vp, t }) => {
  if (t < CRIB_IN) return null;
  const op = clamp((t - CRIB_IN + 1) / 4), x0 = 640, x1 = 820, rail = 1088, bot = 1178, mat = 1160;
  const slats = (q: number, k: string, light: number) => (
    <Dg vp={vp} q={q}>
      <rect x={x0} y={rail} width={x1 - x0} height={8} rx={3} fill="#d0ccc4" opacity={light} />
      <rect x={x0} y={bot} width={x1 - x0} height={8} rx={2} fill="#bdb9b1" opacity={light} />
      {Array.from({ length: 13 }, (_, i) => <rect key={`${k}${i}`} x={x0 + 8 + i * 13.3} y={rail + 6} width={4.5} height={bot - rail - 4} fill="#c9c5bc" opacity={light} />)}
      <rect x={x0 - 4} y={rail - 6} width={9} height={FLOOR_Y - rail + 6} rx={3} fill="#d6d2ca" opacity={light} />
      <rect x={x1 - 5} y={rail - 6} width={9} height={FLOOR_Y - rail + 6} rx={3} fill="#d6d2ca" opacity={light} />
    </Dg>
  );
  const ph = t * 0.9, cry = (Math.floor(t / 6) % 2) === 0;
  const bx = 715, by = mat - 12;
  const arm = (s: number, k: number) => {
    const a = -1.2 + Math.sin(ph * (1 + 0.3 * k) + k * 2) * 0.7, l = 16;
    const sx = bx + 22 + k * 6, sy = by - 6;
    return <line key={k} x1={sx} y1={sy} x2={sx + Math.cos(a) * l * s} y2={sy + Math.sin(a) * l} stroke="#e7e3da" strokeWidth={5} strokeLinecap="round" />;
  };
  return (
    <g opacity={op}>
      <ellipse cx={(x0 + x1) / 2} cy={FLOOR_Y + 6} rx={110} ry={8} fill="url(#sk-w-shadow)" />
      {slats(0.86, "f", 0.55)}
      <Box vp={vp} x0={x0 + 4} x1={x1 - 4} y0={mat} y1={mat + 16} qN={1.03} qF={0.87} c={{ front: "#bdb9b1", top: "#e2ded5", side: "#8d8a84" }} />
      <Dg vp={vp} q={0.95}>
        <ellipse cx={bx} cy={by + 9} rx={34} ry={5} fill="#000" opacity={0.25} />
        <ellipse cx={bx} cy={by} rx={30} ry={11} fill="#ece8df" />
        <path d={`M${bx - 24} ${by - 2} q20 6 46 -2`} stroke="#bdb9b1" strokeWidth={1.5} fill="none" />
        {arm(1, 0)}{arm(0.8, 1)}
        <circle cx={bx + 36} cy={by - 6} r={10} fill="#f2efe9" />
        {cry && [-0.9, -0.4, 0.1].map((a, i) => <line key={i} x1={bx + 36 + Math.cos(a - 0.6) * 15} y1={by - 6 + Math.sin(a - 0.6) * 15} x2={bx + 36 + Math.cos(a - 0.6) * 25} y2={by - 6 + Math.sin(a - 0.6) * 25} stroke="#f2efe9" strokeWidth={2.5} strokeLinecap="round" />)}
      </Dg>
      {slats(1.04, "n", 1)}
    </g>
  );
};
const Toys: React.FC<{ vp: VP }> = ({ vp }) => (
  <Dg vp={vp} q={1.12}>
    {([[600, 0, "#cfcbc3"], [628, 0, "#8a8f98"], [612, 1, "#e6e2d9"]] as [number, number, string][]).map(([x, r, c], i) => (
      <g key={i}>
        <rect x={x} y={FLOOR_Y - 26 - r * 26} width={26} height={26} fill={c} />
        <rect x={x} y={FLOOR_Y - 26 - r * 26} width={26} height={4} fill="#fff" opacity={0.3} />
        <rect x={x + 7} y={FLOOR_Y - 19 - r * 26} width={12} height={12} fill="none" stroke="#000" strokeWidth={1.5} opacity={0.35} />
      </g>
    ))}
    <ellipse cx={625} cy={FLOOR_Y + 1} rx={40} ry={5} fill="url(#sk-w-shadow)" />
    <ellipse cx={750} cy={FLOOR_Y + 1} rx={44} ry={5} fill="url(#sk-w-shadow)" />
    <rect x={712} y={FLOOR_Y - 34} width={52} height={22} rx={3} fill="#9a9ea4" />
    <path d={`M764 ${FLOOR_Y - 12} L764 ${FLOOR_Y - 40} L782 ${FLOOR_Y - 40} L790 ${FLOOR_Y - 26} L790 ${FLOOR_Y - 12} Z`} fill="#d6d2ca" />
    <rect x={769} y={FLOOR_Y - 36} width={12} height={10} fill="#2a2b2e" />
    {[728, 776].map((x) => <g key={x}><circle cx={x} cy={FLOOR_Y - 9} r={9} fill="#1b1c1e" /><circle cx={x} cy={FLOOR_Y - 9} r={3.5} fill="#8a8f98" /></g>)}
    <circle cx={850} cy={FLOOR_Y - 15} r={15} fill="#cfcbc3" />
    <path d={`M836 ${FLOOR_Y - 18} q14 8 28 0`} stroke="#5f646c" strokeWidth={2.5} fill="none" />
  </Dg>
);

// ---------------------------------------------------------------- the hospital bed + mom
/** mom's near hand (figure plane): rests on the blanket, reaches out to MOM_HAND during 286-298, stays there */
const momHand = (t: number): Pt => {
  const k = ease.inOut(u(t, 286, 298));
  return [lerp(718, MOM_HAND.x, k), lerp(1124, MOM_HAND.y, k)];
};
type BedPal = { mem: boolean; box: (c: BoxC) => BoxC; skin: string; cloth: string; clothDk: string; line: string; pillow: string; matt: BoxC };
const REAL: BedPal = { mem: false, box: (c) => c, skin: "#8a8f98", cloth: "#bdb9b1", clothDk: "#8d8a84", line: "#0b0c10", pillow: "#dedad1", matt: { front: "#a9a59d", top: "#cfcbc3", side: "#77736d" } };
const Bed: React.FC<{ vp: VP; t: number; pal: BedPal; monitor?: boolean }> = ({ vp, t, pal, monitor }) => {
  const { x0, x1, top, pillowX } = BED, qN = 1.06, qF = 0.8;
  // mom is drawn at depth 0.93; her hand must land on MOM_HAND in the world, so un-project it into her depth
  const hw = momHand(t), hq: Pt = [vp.x + (hw[0] - vp.x) / 0.93, vp.y + (hw[1] - vp.y) / 0.93];
  const head: Pt = [pillowX - 6, 1104], sh: Pt = [798, 1116], r = u(t, 286, 298);
  const el: Pt = [lerp(760, (sh[0] + hq[0]) / 2 + 20, r), lerp(1130, Math.min(sh[1], hq[1]) - 8, r)];
  const armD = `M${f1(sh[0])} ${f1(sh[1])} Q${f1(el[0])} ${f1(el[1])} ${f1(hq[0])} ${f1(hq[1])}`;
  return (
    <g>
      {!pal.mem && <ellipse cx={(x0 + x1) / 2} cy={FLOOR_Y + 8} rx={190} ry={10} fill="url(#sk-w-shadow)" />}
      {[x0 + 14, x1 - 24].map((x, i) => <Box key={i} vp={vp} x0={x} x1={x + 8} y0={top + 40} y1={FLOOR_Y - 12} qN={qF + 0.02} qF={qF} c={pal.box(METAL)} />)}
      <Box vp={vp} x0={x1} x1={x1 + 12} y0={1040} y1={top + 42} qN={qN} qF={qF} c={pal.box(METAL)} />
      <Box vp={vp} x0={x0} x1={x1} y0={top + 22} y1={top + 42} qN={qN} qF={qF} c={pal.box(METAL)} />
      <Box vp={vp} x0={x0 + 4} x1={x1 - 2} y0={top} y1={top + 22} qN={qN - 0.01} qF={qF + 0.01} c={pal.matt} />
      <Dg vp={vp} q={0.9}><ellipse cx={pillowX + 4} cy={top - 18} rx={36} ry={22} fill={pal.pillow} /><path d={`M${pillowX - 26} ${top - 10} q30 8 60 -2`} stroke="#000" strokeWidth={1.5} opacity={0.2} fill="none" /></Dg>
      <Dg vp={vp} q={0.93}>
        <circle cx={head[0] + 20} cy={head[1] - 6} r={9} fill={pal.skin} stroke={pal.line} strokeWidth={3} />
        <circle cx={head[0]} cy={head[1]} r={22} fill={pal.skin} stroke={pal.line} strokeWidth={3.4} />
        <path d={`M${x0 + 8} ${top + 26} L${x0 + 8} ${top - 2} Q${x0 + 12} ${top - 38} ${x0 + 34} ${top - 34} Q${x0 + 70} ${top - 24} ${x0 + 110} ${top - 32} Q${x0 + 150} ${top - 42} ${x0 + 185} ${top - 36} Q${x0 + 215} ${top - 44} ${x0 + 236} ${top - 38} L${x0 + 246} ${top - 24} L${x0 + 244} ${top + 26} Z`} fill={pal.cloth} stroke={pal.line} strokeWidth={2.5} />
        <path d={`M${x0 + 8} ${top - 2} Q${x0 + 120} ${top + 6} ${x0 + 244} ${top - 4}`} stroke={pal.clothDk} strokeWidth={2} fill="none" />
        {[0.3, 0.55, 0.78].map((k) => <path key={k} d={`M${x0 + 244 * k} ${top - 14} q4 18 -2 36`} stroke={pal.clothDk} strokeWidth={1.6} fill="none" />)}
        <path d={armD} stroke={pal.line} strokeWidth={17} strokeLinecap="round" fill="none" />
        <path d={armD} stroke={pal.skin} strokeWidth={11} strokeLinecap="round" fill="none" />
        <ellipse cx={hq[0] - 3} cy={hq[1]} rx={8} ry={6} fill={pal.skin} stroke={pal.line} strokeWidth={2.5} />
        <path d={`M${x0 + 214} ${top - 40} Q${x0 + 240} ${top - 46} ${x0 + 254} ${top - 28} L${x0 + 250} ${top - 6} L${x0 + 210} ${top - 12} Z`} fill={pal.cloth} />
      </Dg>
      {[x0 + 14, x1 - 24].map((x, i) => { const p = prj(vp, x + 4, FLOOR_Y - 7, qN); return <g key={i}><Box vp={vp} x0={x} x1={x + 8} y0={top + 42} y1={FLOOR_Y - 12} qN={qN} qF={qN - 0.02} c={pal.box(METAL)} /><circle cx={p[0]} cy={p[1]} r={7} fill={pal.mem ? GHOST_DK : "#141516"} stroke={pal.mem ? GHOST : "#55585d"} strokeWidth={2} /></g>; })}
      <Box vp={vp} x0={x0 - 10} x1={x0} y0={1100} y1={top + 42} qN={qN + 0.01} qF={qF} c={pal.box(METAL)} />
      <Box vp={vp} x0={x1} x1={x1 + 12} y0={1040} y1={1050} qN={qN + 0.01} qF={qF} c={pal.box(METAL)} />
      {monitor && (() => {
        const mx = 905, my = 905, mw = 70, mh = 54;
        const beat: string[] = [];
        for (let i = 0; i <= 56; i++) {
          const ph = ((i + t * 1.6) % 28) / 28, y = ph > 0.42 && ph < 0.47 ? -16 : ph >= 0.47 && ph < 0.52 ? 9 : ph > 0.6 && ph < 0.7 ? -3 * Math.sin((ph - 0.6) * 31.4) : 0;
          beat.push(`${i ? "L" : "M"}${f1(mx - mw / 2 + 7 + i)} ${f1(my + 4 + y)}`);
        }
        return (
          <Dg vp={vp} q={0.86}>
            <rect x={mx - 3} y={my + mh / 2} width={6} height={FLOOR_Y - my - mh / 2} fill="#3a3c40" />
            <ellipse cx={mx} cy={FLOOR_Y - 2} rx={30} ry={6} fill="#26282b" />
            <rect x={mx - mw / 2 - 4} y={my - mh / 2 - 4} width={mw + 8} height={mh + 8} rx={6} fill="#2a2c30" />
            <rect x={mx - mw / 2} y={my - mh / 2} width={mw} height={mh} rx={3} fill="#07080a" />
            <path d={beat.join(" ")} stroke="#f2efe9" strokeWidth={2} fill="none" />
            <circle cx={mx + mw / 2 - 9} cy={my - mh / 2 + 9} r={3} fill="#f2efe9" opacity={((t * 1.6) % 28) < 14 ? 0.9 : 0.2} />
          </Dg>
        );
      })()}
    </g>
  );
};
/** the empty room: her framed photo with a black ribbon */
const Photo: React.FC<{ vp: VP }> = ({ vp }) => {
  const x = 640, y = DESK.top, w = 62, h = 80;
  return (
    <Dg vp={vp} q={0.93}>
      <ellipse cx={x} cy={y + 1} rx={40} ry={5} fill="url(#sk-w-shadow)" />
      <rect x={x - w / 2} y={y - h} width={w} height={h} fill="#d8d4cb" />
      <rect x={x - w / 2 + 7} y={y - h + 7} width={w - 14} height={h - 14} fill="#a9a59d" />
      <circle cx={x + 9} cy={y - h + 26} r={5} fill="#5f646c" />
      <circle cx={x} cy={y - h + 31} r={11} fill="#5f646c" />
      <path d={`M${x - 20} ${y - 7} Q${x - 18} ${y - 40} ${x} ${y - 40} Q${x + 18} ${y - 40} ${x + 20} ${y - 7} Z`} fill="#5f646c" />
      <polygon points={pts([[x + w / 2 - 22, y - h], [x + w / 2 - 10, y - h], [x + w / 2, y - h + 10], [x + w / 2, y - h + 22]])} fill="#000" />
      <path d={`M${x + w / 2 - 14} ${y - h + 10} l-9 -6 l1 10 Z M${x + w / 2 - 12} ${y - h + 12} l4 11 l4 -8 Z`} fill="#000" />
      <rect x={x - w / 2} y={y - h} width={w} height={h} fill="none" stroke="#fff" strokeWidth={1} opacity={0.25} />
    </Dg>
  );
};

// ---------------------------------------------------------------- the hall
const HALL_WIN = [-500, 0, 500, 1000, 1500, 2000, 2500];
const HallWall: React.FC<{ t: number }> = ({ t }) => {
  const wop = clamp(u(t, 360, 376));
  return (
    <g>
      <rect x={-2600} y={-2400} width={7400} height={2400 + FLOOR_Y} fill="#121317" />
      <g opacity={wop}>
        {HALL_WIN.map((X, i) => (
          <g key={i}>
            <rect x={X + 215} y={-700} width={70} height={700 + FLOOR_Y} fill="url(#sk-w-pilaster)" />
            <path d={`M${X - 70} 1020 L${X - 70} 250 A70 70 0 0 1 ${X + 70} 250 L${X + 70} 1020 Z`} fill="#26272b" />
            <path d={`M${X - 56} 1006 L${X - 56} 254 A56 56 0 0 1 ${X + 56} 254 L${X + 56} 1006 Z`} fill="url(#sk-w-sky-hall)" />
            <rect x={X - 3} y={200} width={6} height={806} fill="#26272b" />
            {[420, 620, 820].map((y) => <rect key={y} x={X - 56} y={y} width={112} height={5} fill="#26272b" />)}
            {i === 3 && <circle cx={X + 24} cy={330} r={14} fill="#cfd6df" opacity={0.6} />}
          </g>
        ))}
        <rect x={-2600} y={-60} width={7400} height={26} fill="#1e2024" />
        <rect x={-2600} y={1060} width={7400} height={8} fill="#24262b" />
        {Array.from({ length: 30 }, (_, i) => <rect key={i} x={-1460 + i * 160} y={1084} width={130} height={FLOOR_Y - 1112} fill="none" stroke="#24262b" strokeWidth={4} />)}
      </g>
      <rect x={-2600} y={-2400} width={7400} height={2400 + FLOOR_Y} fill="url(#sk-w-walltop)" opacity={0.55} />
    </g>
  );
};
const HallChair: React.FC<{ x: number; pop: number; near: boolean }> = ({ x, pop, near }) => {
  if (pop <= 0.001) return null;
  const s = 0.7 + 0.3 * pop, gold = "#b7a77e";
  const backTop = near ? FLOOR_Y - 176 : FLOOR_Y - 205, seatY = FLOOR_Y - 92;
  return (
    <g opacity={clamp(pop * 1.4)} transform={`translate(${x} ${FLOOR_Y}) scale(${s.toFixed(3)}) translate(${-x} ${-FLOOR_Y})`}>
      <ellipse cx={x} cy={FLOOR_Y + 2} rx={44} ry={6} fill="url(#sk-w-shadow)" />
      {[-26, 22].map((d) => <rect key={d} x={x + d} y={seatY} width={6} height={FLOOR_Y - seatY} fill="#1c1d20" />)}
      <rect x={x - 34} y={backTop + 8} width={68} height={seatY - backTop} rx={6} fill="#26272b" />
      <path d={`M${x - 34} ${backTop + 18} Q${x} ${backTop - 12} ${x + 34} ${backTop + 18}`} fill="#26272b" />
      <rect x={x - 24} y={backTop + 22} width={48} height={seatY - backTop - 32} rx={4} fill="#3a3c41" />
      <path d={`M${x - 30} ${backTop + 18} Q${x} ${backTop - 6} ${x + 30} ${backTop + 18}`} stroke={gold} strokeWidth={2} fill="none" opacity={0.55} />
      <rect x={x - 38} y={seatY} width={76} height={10} rx={3} fill="#2f3034" />
    </g>
  );
};
const Chandelier: React.FC<{ t: number }> = ({ t }) => {
  if (t < 366) return null;
  const x = 1130, y = chandY(t), sw = Math.sin((t - 366) * 0.12) * 4 * (1 - u(t, 400, 440)), g = "#bfae80", gd = "#7d7254";
  const cx = x + sw;
  return (
    <g>
      <line x1={x} y1={-2000} x2={cx} y2={y - 70} stroke="#3a3832" strokeWidth={4} />
      <ellipse cx={cx} cy={y} rx={260} ry={200} fill="url(#sk-w-gold)" />
      <path d={`M${cx} ${y - 70} L${cx} ${y + 40}`} stroke={g} strokeWidth={8} />
      <circle cx={cx} cy={y - 20} r={10} fill={g} />
      <ellipse cx={cx} cy={y + 46} rx={14} ry={10} fill={gd} />
      {[-1, 1].map((sd) => [60, 115].map((r, k) => (
        <g key={`${sd}${k}`}>
          <path d={`M${cx} ${y + 10 - k * 18} Q${cx + sd * r * 0.6} ${y + 46 - k * 18} ${cx + sd * r} ${y + 4 - k * 18}`} stroke={g} strokeWidth={4} fill="none" />
          <rect x={cx + sd * r - 4} y={y - 18 - k * 18} width={8} height={22} fill="#d9d4c6" />
          <ellipse cx={cx + sd * r} cy={y + 4 - k * 18} rx={12} ry={4} fill={gd} />
          <ellipse cx={cx + sd * r} cy={y - 24 - k * 18} rx={5} ry={8} fill="#f4efe2" opacity={0.75} />
          <circle cx={cx + sd * r} cy={y - 24 - k * 18} r={16} fill="url(#sk-w-bulb)" opacity={0.35} />
          {[0.35, 0.7].map((q) => <line key={q} x1={cx + sd * r * q} y1={y + 30 - k * 18} x2={cx + sd * r * q} y2={y + 52 - k * 18} stroke="#cfd6df" strokeWidth={2} opacity={0.5} />)}
        </g>
      )))}
    </g>
  );
};
const HallTable: React.FC<{ vp: VP; t: number }> = ({ vp, t }) => {
  const x0 = DESK.x0, x1 = tableX1(t), top = DESK.top, qN = 1.08, qF = 0.84;
  const ps = (qq: number, i: number) => {
    const x = CHAIR_XS[Math.floor(i / 2)];
    if (x > x1 - 30) return null;
    const p = prj(vp, x, top, qq);
    return (
      <g key={`p${i}`} opacity={clamp(chairPop(t, i) * 1.5)}>
        <ellipse cx={p[0]} cy={p[1]} rx={24} ry={4} fill="#e6e2d9" /><ellipse cx={p[0]} cy={p[1] - 1} rx={14} ry={2} fill="#bdb9b1" />
        <path d={`M${p[0] + 32} ${p[1]} l0 -2 l3 -12 l-6 -8 l12 0 l-6 8 l3 12 Z`} fill="#cfd6df" opacity={0.7} />
      </g>
    );
  };
  const a = prj(vp, x0, top, qN), b = prj(vp, x1, 1178, qN);
  return (
    <g>
      {[x0 + 20, x1 - 30].map((x, i) => <Box key={i} vp={vp} x0={x} x1={x + 12} y0={1176} y1={FLOOR_Y} qN={qN - 0.02} qF={qN - 0.05} c={WOOD_DK} />)}
      <Box vp={vp} x0={x0} x1={x1} y0={top} y1={1178} qN={qN} qF={qF} c={CLOTH} />
      <rect x={a[0]} y={a[1]} width={b[0] - a[0]} height={b[1] - a[1]} fill="url(#sk-w-ao)" opacity={0.35} />
      {Array.from({ length: Math.max(0, Math.floor((b[0] - a[0]) / 48)) }, (_, i) => <line key={i} x1={a[0] + 24 + i * 48} y1={a[1] + 8} x2={a[0] + 24 + i * 48} y2={b[1]} stroke="#55534f" strokeWidth={2} opacity={0.35} />)}
      <rect x={a[0]} y={b[1] - 3} width={b[0] - a[0]} height={3} fill="#4d4b47" />
      {[0, 2, 4, 6, 8, 10].map((i) => ps(0.9, i))}
      {[1, 3, 5, 7, 9, 11].map((i) => ps(1.02, i))}
      {[0.42, 0.78].map((k, i) => { const x = x0 + (x1 - x0) * k; if (x1 < 1100) return null; const p = prj(vp, x, top, 0.95); return (
        <g key={i}><rect x={p[0] - 3} y={p[1] - 60} width={6} height={60} fill="#a99b74" /><ellipse cx={p[0]} cy={p[1] - 2} rx={10} ry={3} fill="#7d7254" /><rect x={p[0] - 2.5} y={p[1] - 80} width={5} height={22} fill="#d9d4c6" /></g>
      ); })}
    </g>
  );
};

// ---------------------------------------------------------------- one room per set
const Room: React.FC<{ t: number; vp: VP; s: SetId }> = ({ t, vp, s }) => {
  const n = nightAt(t);
  if (s === "hall") {
    return (
      <g>
        <Dg vp={vp} q={QW}><HallWall t={t} /></Dg>
        <Floor vp={vp} kind="marble" />
        <Dg vp={vp} q={QW}>{HALL_WIN.map((X) => <rect key={X} x={X - 50} y={FLOOR_Y + 4} width={100} height={260} fill="url(#sk-w-refl)" opacity={0.5 * clamp(u(t, 360, 380))} />)}</Dg>
        {t >= 380 && <ellipse cx={1130} cy={FLOOR_Y + 150} rx={210} ry={60} fill="url(#sk-w-gold)" opacity={clamp(u(t, 380, 404))} />}
        <g opacity={0.6 * clamp(u(t, 366, 390))}>
          {[1000, 1500].map((X) => { const a = prj(vp, X - 56, 600, QW), b = prj(vp, X + 56, 600, QW), c = prj(vp, X + 260, FLOOR_Y, 1.05), d = prj(vp, X + 80, FLOOR_Y, 1.05); return <polygon key={X} points={pts([a, b, c, d])} fill="url(#sk-w-shaft)" />; })}
        </g>
        <Dg vp={vp} q={0.82}>{[0, 2, 4, 6, 8, 10].map((i) => <HallChair key={i} x={CHAIR_XS[i / 2]} pop={chairPop(t, i)} near={false} />)}</Dg>
        <HallTable vp={vp} t={t} />
        <Dg vp={vp} q={0.96}><Chandelier t={t} /></Dg>
      </g>
    );
  }
  const wall = s === "study" ? "#0f0f12" : s === "apartment" ? "#19191c" : s === "home" ? (n > 0.5 ? "#141416" : "#19191b") : s === "home2" ? "#1a1a1c" : s === "hospital" ? "#1b1d20" : "#0f1012";
  const sky: Sky = s === "study" ? "night" : s === "apartment" ? "day" : s === "home" ? "dusk" : s === "home2" ? "soft" : s === "hospital" ? "blinds" : "grey";
  const light = s === "apartment" ? 1 : s === "hospital" ? 0.9 : s === "home" ? 0.7 - 0.4 * n : s === "home2" ? 0.75 : s === "study" ? 0.45 : 0.35;
  return (
    <g>
      <Dg vp={vp} q={QW}>
        <Wall fill={wall} light={light} />
        <Window t={t} sky={sky} night={n} />
        {s === "study" && <Clock t={t} />}
        {s === "apartment" && <Diploma />}
        {s === "home2" && <FamilyFrames />}
        {s === "hospital" && <g><rect x={720} y={760} width={420} height={40} rx={6} fill="#2b2e32" />{[780, 860, 940].map((x) => <rect key={x} x={x} y={770} width={22} height={18} rx={3} fill="#15171a" />)}</g>}
      </Dg>
      <Floor vp={vp} kind={s === "hospital" ? "vinyl" : "wood"} tone={s === "apartment" ? 1 : 0.85} />
      {(s === "apartment" || s === "home2" || s === "hospital") && (() => {
        const a = prj(vp, WIN.x0, FLOOR_Y, QW + 0.02), b = prj(vp, WIN.x1, FLOOR_Y, QW + 0.02), c = prj(vp, WIN.x1 + 200, FLOOR_Y, 0.98), d = prj(vp, WIN.x0 + 160, FLOOR_Y, 0.98);
        return <polygon points={pts([a, b, c, d])} fill="#e9eef3" opacity={s === "apartment" ? 0.09 : 0.05} filter="url(#sk-w-soft2)" />;
      })()}
      {s === "study" && <><Desk vp={vp} x0={DESK.x0} x1={DESK.x1} top={DESK.top} c={WOOD} drawer /><BookTower vp={vp} /></>}
      {s === "apartment" && <><Desk vp={vp} x0={DESK.x0} x1={DESK.x1 + 20} top={DESK.top} thick={9} c={{ front: "#2a2b2e", top: "#4c4e52", side: "#1d1e20", edge: "#8a8e94" }} legC={METAL} legW={6} /><Laptop vp={vp} /><Barbell vp={vp} t={t} /></>}
      {s === "home" && <><Cabinet vp={vp} x0={DESK.x0} x1={DESK.x1} top={DESK.top} c={WOOD} kind="drawers" /><Crib vp={vp} t={t} /></>}
      {s === "home2" && <><Cabinet vp={vp} x0={DESK.x0} x1={DESK.x1} top={DESK.top} c={WOOD} kind="shelf" /><Toys vp={vp} /></>}
      {s === "hospital" && <>
        <Box vp={vp} x0={DESK.x1 + 6} x1={DESK.x1 + 14} y0={DESK.top + 8} y1={FLOOR_Y - 6} qN={0.8} qF={0.78} c={METAL} />
        <Box vp={vp} x0={DESK.x0 + 100} x1={DESK.x1 + 20} y0={DESK.top} y1={DESK.top + 8} qN={0.9} qF={0.74} c={{ front: "#3a3c40", top: "#6a6d72", side: "#26282b", edge: "#9a9ea4" }} />
        <Bed vp={vp} t={t} pal={REAL} monitor />
      </>}
      {s === "empty" && <><Cabinet vp={vp} x0={DESK.x0} x1={DESK.x1} top={DESK.top} c={WOOD_DK} kind="doors" /><Photo vp={vp} /></>}
    </g>
  );
};

// ---------------------------------------------------------------- the lamp + its light + the CALL MOM note
const SHADE_ROT = -16;
const lampK = (t: number) => {
  const s = setAt(t);
  const base = s === "apartment" ? 0.75 : s === "hall" ? 0.85 : s === "hospital" ? 0.85 : 1;
  return base * (hash(Math.floor(t / 3) * 1.7) > 0.93 ? 0.95 : 1);
};
const LampLight: React.FC<{ t: number }> = ({ t }) => {
  const k = lampK(t), { x, shadeY } = LAMP;
  const r0: Pt = [x - 32, shadeY + 22], r1: Pt = [x + 22, shadeY + 8];
  return (
    <g opacity={k}>
      <ellipse cx={x - 10} cy={shadeY + 20} rx={420} ry={340} fill="url(#sk-w-warm)" />
      <polygon points={pts([r0, r1, [x + 70, DESK.top + 4], [x - 175, DESK.top + 4]])} fill="url(#sk-w-cone)" filter="url(#sk-w-soft2)" />
      <ellipse cx={x - 60} cy={DESK.top - 2} rx={150} ry={22} fill="url(#sk-w-pool)" />
      <ellipse cx={x - 60} cy={FLOOR_Y + 30} rx={300} ry={60} fill="url(#sk-w-pool)" opacity={0.5} />
    </g>
  );
};
const NOTE = { dx: 6, dy: 2, w: 24, h: 22 }; // on the shade, local to the shade pivot
const Lamp: React.FC<{ t: number }> = ({ t }) => {
  const { x, baseY, shadeY } = LAMP, faded = clamp(u(t, MEM_END, MEM_END + 12)), k = lampK(t);
  const sway = Math.sin((t / FILM) * TAU * 3) * 1.2;
  const nCol = faded > 0 ? "#cbbf88" : NOTE_YELLOW, ink = faded > 0 ? "#6d6544" : "#2b2410";
  const font = "'Comic Sans MS', 'Segoe Print', Arial, sans-serif";
  return (
    <g>
      <ellipse cx={x + 12} cy={baseY + 1} rx={30} ry={5} fill="url(#sk-w-shadow)" />
      <path d={`M${x - 8} ${baseY} Q${x + 12} ${baseY - 12} ${x + 32} ${baseY} Z`} fill="#2e2d2a" />
      <rect x={x - 8} y={baseY - 3} width={40} height={4} rx={2} fill="#4a4843" />
      <path d={`M${x + 14} ${baseY - 6} L${x + 18} ${shadeY + 30} Q${x + 20} ${shadeY - 26} ${x + 2} ${shadeY - 16}`} stroke="#3c3a36" strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d={`M${x + 13} ${baseY - 6} L${x + 17} ${shadeY + 30}`} stroke="#8a857c" strokeWidth={1.2} opacity={0.5} />
      <circle cx={x + 18} cy={shadeY + 30} r={4} fill="#4a4843" />
      <g transform={`translate(${x} ${shadeY}) rotate(${(SHADE_ROT + sway).toFixed(2)})`}>
        <ellipse cx={0} cy={18} rx={30} ry={7} fill="url(#sk-w-bulb)" opacity={k} />
        <path d="M-12 -18 L12 -18 L31 16 L-31 16 Z" fill="#34322e" />
        <path d="M-12 -18 L-4 -18 L-22 16 L-31 16 Z" fill="#fff" opacity={0.08} />
        <path d="M-31 16 L31 16 L29 19 L-29 19 Z" fill="#7a756c" />
        <ellipse cx={0} cy={17} rx={27} ry={3.5} fill="#fff6e4" opacity={0.85 * k} />
        <rect x={-5} y={-24} width={10} height={7} rx={2} fill="#3c3a36" />
        <g transform={`translate(${NOTE.dx} ${NOTE.dy}) rotate(${(8 + faded * 16).toFixed(2)})`}>
          <rect x={-NOTE.w / 2 + 1.5} y={-NOTE.h / 2 + 2} width={NOTE.w} height={NOTE.h} fill="#000" opacity={0.35} />
          <path d={faded > 0 ? `M${-NOTE.w / 2} ${-NOTE.h / 2} L${NOTE.w / 2} ${-NOTE.h / 2} L${NOTE.w / 2} ${NOTE.h / 2 - 7 * faded} L${NOTE.w / 2 - 7 * faded} ${NOTE.h / 2} L${-NOTE.w / 2} ${NOTE.h / 2} Z` : `M${-NOTE.w / 2} ${-NOTE.h / 2} h${NOTE.w} v${NOTE.h} h${-NOTE.w} Z`} fill={nCol} />
          {faded > 0 && <path d={`M${NOTE.w / 2} ${NOTE.h / 2 - 7 * faded} L${NOTE.w / 2 - 7 * faded} ${NOTE.h / 2} L${NOTE.w / 2 - 6 * faded} ${NOTE.h / 2 - 6 * faded} Z`} fill="#e6dcae" />}
          <rect x={-NOTE.w / 2} y={-NOTE.h / 2} width={NOTE.w} height={4} fill="#000" opacity={0.08} />
          <text x={0} y={-1} textAnchor="middle" fontFamily={font} fontWeight={700} fontSize={7.2} fill={ink} opacity={1 - 0.35 * faded}>CALL</text>
          <text x={0} y={7.5} textAnchor="middle" fontFamily={font} fontWeight={700} fontSize={7.2} fill={ink} opacity={1 - 0.35 * faded}>MOM</text>
        </g>
      </g>
    </g>
  );
};

const SETS_ORDER: SetId[] = ["study", "apartment", "home", "home2", "hospital", "empty", "hall"];
/** everything behind the figures */
export const WorldBack: React.FC<{ t: number }> = ({ t }) => {
  const vp = vpAt(t);
  return (
    <g>
      <rect x={-3000} y={-3000} width={8000} height={8000} fill={BG} />
      {SETS_ORDER.map((s) => { const op = setOp(t, s); return op > 0.001 ? <g key={s} opacity={op}><Room t={t} vp={vp} s={s} /></g> : null; })}
      <LampLight t={t} />
      <Lamp t={t} />
    </g>
  );
};

// ---------------------------------------------------------------- foreground
const Motes: React.FC<{ t: number }> = ({ t }) => {
  const k = lampK(t);
  return (
    <g>
      {Array.from({ length: 22 }, (_, j) => {
        const h1 = hash(j * 3.17 + 1), h2 = hash(j * 5.71 + 2), h3 = hash(j * 8.13 + 3);
        const v = (h1 + (t / FILM) * (1 + (j % 2))) % 1, y = LAMP.shadeY + 20 + (DESK.top - LAMP.shadeY - 24) * v;
        const x = LAMP.x - 10 - 80 * v + (h2 * 2 - 1) * (20 + 90 * v) + 6 * Math.sin((t / FILM) * TAU * (2 + (j % 3)) + h3 * TAU);
        const fade = clamp(v / 0.15) * clamp((1 - v) / 0.15);
        return <circle key={j} cx={x} cy={y} r={0.6 + 1.2 * h3} fill="#fff6e4" opacity={(0.2 + 0.5 * h3) * fade * k} />;
      })}
    </g>
  );
};
/** in front of the figures: the hall's near-side chairs (low), dust in the lamp light */
export const WorldFront: React.FC<{ t: number }> = ({ t }) => {
  const vp = vpAt(t), hall = setAt(t) === "hall";
  return (
    <g>
      {hall && <Dg vp={vp} q={1.2}>{[1, 3, 5, 7, 9, 11].map((i) => <HallChair key={i} x={CHAIR_XS[(i - 1) / 2] + 50} pop={chairPop(t, i)} near />)}</Dg>}
      <Motes t={t} />
    </g>
  );
};

// ---------------------------------------------------------------- screen space
const LAST_BURST = BURST[BURST.length - 1] + 8;
const burstOn = (t: number) => (t >= BURST[0] && t < LAST_BURST ? clamp((t - BURST[0]) / 3) * clamp((LAST_BURST - t) / 4) : 0);
/** screen-space effects: the fast-forward on every press (streaks, an RGB-split band, the ▶▶ glyph), vignette, grain */
export const ScreenFX: React.FC<{ t: number }> = ({ t }) => {
  const seed = ((Math.round(t) % 12) + 12) % 12;
  const bo = burstOn(t), ff = Math.max(ffAt(t), 0.55 * bo), fr = Math.round(t);
  // keep the AGE label under his feet clear
  const ageY = w2s(t, HERO_X, FLOOR_Y)[1], clear0 = ageY + 4, clear1 = ageY + 150;
  const gx = 70, gy = 292;
  const tri = (dx: number, col: string, o: number, key: string) => (
    <g key={key} opacity={o}>
      <polygon points={pts([[gx + dx, gy], [gx + dx + 22, gy + 15], [gx + dx, gy + 30]])} fill={col} />
      <polygon points={pts([[gx + dx + 20, gy], [gx + dx + 42, gy + 15], [gx + dx + 20, gy + 30]])} fill={col} />
    </g>
  );
  const by = 300 + ((hash(Math.floor(t / 2) * 3.7) * 1200 + t * 37) % 1300), bh = 46 + 40 * hash(fr * 1.3);
  const bandOk = !(by + bh > clear0 && by < clear1);
  return (
    <g pointerEvents="none">
      <defs>
        <filter id={`sk-w-grain-${seed}`} x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={seed + 1} result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 2.2 -1.05" />
        </filter>
      </defs>
      {ff > 0.01 && (
        <g>
          <rect width={1080} height={1920} fill="#e8eef5" opacity={0.2 * ff * ff} />
          <rect width={1080} height={1920} fill="url(#sk-w-scan)" opacity={0.06 * ff} />
          {Array.from({ length: 34 }, (_, i) => {
            const y = hash(i * 13.7 + fr * 0.61) * 1920;
            if (y > clear0 && y < clear1) return null;
            const len = 120 + hash(i * 3.3 + fr) * 760, x = 1200 - ((hash(i * 7.1) * 2000 + fr * (90 + 60 * hash(i))) % 2400), h = 1 + hash(i * 5.1 + fr * 0.3) * 3.5;
            const col = i % 7 === 0 ? "#ff6b6e" : i % 7 === 3 ? GHOST : "#ffffff";
            return <rect key={i} x={x} y={y} width={len} height={h} fill={col} opacity={ff * (0.15 + 0.45 * hash(i * 2.9 + fr))} />;
          })}
          {bandOk && (
            <g style={{ mixBlendMode: "screen" }} opacity={ff}>
              <rect x={-20 + 10 * ff} y={by} width={1120} height={bh} fill="#ff2a2f" opacity={0.14} />
              <rect x={-20 - 10 * ff} y={by + 4} width={1120} height={bh} fill="#2ad4ff" opacity={0.12} />
              {Array.from({ length: 6 }, (_, j) => <rect key={j} x={hash(j + fr) * 600} y={by + hash(j * 3 + fr) * bh} width={200 + hash(j * 7 + fr) * 500} height={1.5} fill="#fff" opacity={0.5} />)}
            </g>
          )}
          <g opacity={clamp(ff * 3) * (bo > 0 && Math.floor(t / 3) % 2 ? 0.6 : 1)}>
            {tri(-3, "#ff2a2f", 0.6, "r")}{tri(3, "#2ad4ff", 0.6, "c")}{tri(0, "#ffffff", 1, "w")}
          </g>
        </g>
      )}
      <rect width={1080} height={1920} fill="url(#sk-w-vig)" />
      <rect width={1080} height={1920} filter={`url(#sk-w-grain-${seed})`} opacity={0.05} />
    </g>
  );
};
