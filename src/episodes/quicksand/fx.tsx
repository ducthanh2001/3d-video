// QUICKSAND · FX (owner: FX). Sand, dust, wood only (sweat/strain puffs are the casts' job). Lane-local coords, pure f(t).
// FxBack  (over WorldBack, under the figures): the far SANDSTORM WALL + the haze it pushes ahead + the world dimming,
//          the warm light it leaves behind.
// FxFront (over everything in the lane): near dust at the wall's edge, blown-sand streaks, the dense pass 810-900,
//          the PARTIAL DUST DIP 570-690 (DISCIPLINE lane only), splashes, flicks, burps, splinters, belt puffs, sheeting.
// Look: clean 2D (Varkyn): flat layered blobs with a lit top + a dark base, crisp wet-sand clumps and rings.
import React from "react";
import { clamp, ease, hash, lerp, noise1 } from "../../kit/core";
import { B, BANK_X, DUNE, GROUND_Y, LANE_H, LAND_X, PIT, ROOT, STORM_HIT, STORM_PASS, Who, laneOf, stormX, u } from "./tl";
import { headA } from "./castA";
import { headB } from "./castB";
import { BRANCH_BREAK, goldAt, sandRing } from "./world";

const TAU = Math.PI * 2;
const frac = (x: number) => x - Math.floor(x);
const f1 = (n: number) => n.toFixed(1);

// ---------------------------------------------------------------- palette
const SAND_WET = "#5a3b1f", SAND_WET_LT = "#9b7445", SAND_WET_DK = "#2f1d0e";
const DUST_LT = "#d6a868", DUST_MID = "#a06c38", DUST_DK = "#5a3519", DUST_DEEP = "#2c1a0b";
const STREAK = "#ecc488", WOOD = "#7a5532", WOOD_LT = "#c49a64", WARM = "#ffcf7a";

// ---------------------------------------------------------------- storm timing
/** rear edge of the storm band: off to the left until it has rolled over, then sweeps right (the lane clears) */
const REAR0 = 860, REAR1 = 920; // rear edge crosses x=0 ~875, the lane is clear by ~905
const rearX = (t: number) => (t < REAR0 ? -9999 : lerp(-260, 1400, ease.inOut(u(t, REAR0, REAR1))));
/** overall wind strength 0..1 */
const wind = (t: number) => (t < STORM_PASS ? 0.35 + 0.65 * ease.in(u(t, 0, STORM_HIT)) : 1 - u(t, STORM_PASS, REAR1 + 10));
/** the partial dip: 1 = heavy dust (DISCIPLINE lane) */
const dipK = (t: number) => ease.inOut(u(t, 560, 592)) * (1 - ease.inOut(u(t, 660, 690)));
/** warm light after the storm */
const warmK = (t: number) => goldAt(t); // matches the sky (WORLD)

/** the wall's front edge at height y: the rolling head leans forward at the top */
const frontEdge = (y: number, t: number, sx: number, seed: number) =>
  sx + 45 * (1 - y / LANE_H) + 22 * noise1(y / 55 + t * 0.06, seed) + 10 * Math.sin(y / 23 + t * 0.21);
const rearEdge = (y: number, t: number, rx: number, seed: number) =>
  rx - 50 * (1 - y / LANE_H) + 30 * noise1(y / 60 + t * 0.07, seed + 7);

const bandPath = (t: number, sx: number, rx: number, seed: number, step: number, rIn: number, fIn: number) => {
  const ys: number[] = [];
  for (let y = -30; y <= LANE_H + 30; y += step) ys.push(y);
  const L = ys.map((y) => (rx < -200 ? -300 : rearEdge(y, t, rx, seed) + rIn));
  const R = ys.map((y) => frontEdge(y, t, sx, seed) - fIn);
  return "M" + ys.map((y, i) => `${f1(R[i])} ${f1(y)}`).join(" L") + " L" + ys.map((_, i) => ys.length - 1 - i).map((i) => `${f1(L[i])} ${f1(ys[i])}`).join(" L") + " Z";
};

// ---------------------------------------------------------------- defs
export const FxDefs: React.FC = () => (
  <>
    <linearGradient id="qsfx-wall" x1="0" y1="0" x2="0" y2={LANE_H} gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#b98448" />
      <stop offset="0.45" stopColor="#8d5b2d" />
      <stop offset="1" stopColor="#3a2210" />
    </linearGradient>
    <linearGradient id="qsfx-dense" x1="0" y1="0" x2="0" y2={LANE_H} gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#8f5f31" />
      <stop offset="1" stopColor="#3a2110" />
    </linearGradient>
    <radialGradient id="qsfx-warm" cx="0.82" cy="0.05" r="0.9">
      <stop offset="0" stopColor={WARM} stopOpacity="0.55" />
      <stop offset="0.5" stopColor="#ffb64e" stopOpacity="0.18" />
      <stop offset="1" stopColor="#ffb64e" stopOpacity="0" />
    </radialGradient>
    <filter id="qsfx-soft" filterUnits="userSpaceOnUse" x={-400} y={-200} width={1900} height={LANE_H + 400}>
      <feGaussianBlur stdDeviation="4" />
    </filter>
    <filter id="qsfx-blur" filterUnits="userSpaceOnUse" x={-400} y={-200} width={1900} height={LANE_H + 400}>
      <feGaussianBlur stdDeviation="9" />
    </filter>
  </>
);

// ---------------------------------------------------------------- the wall (band between rx and sx)
const WallBody: React.FC<{ t: number; sx: number; rx: number; seed: number }> = ({ t, sx, rx, seed }) => {
  if (sx < -200 || rx > 1300) return null;
  const d = bandPath(t, sx, rx, seed, 15, 0, 25);
  // rolling billows along each edge: blobs rise along the face and swell (the head rolls over). Each tone is ONE group
  // (opaque circles inside, opacity on the group) so overlaps merge into one clean shape: flat 2D shading, no bokeh rings.
  const mid: React.ReactNode[] = [], deep: React.ReactNode[] = [], lit: React.ReactNode[] = [], shade: React.ReactNode[] = [];
  const edgeBlobs = (side: 1 | -1, base: number) => {
    const N = 15;
    for (let k = 0; k < N; k++) {
      const h = hash(k * 13 + seed * 7 + base);
      const p = frac(t / (62 + 22 * h) + k / N);
      const y = LANE_H + 60 - p * (LANE_H + 130);
      const ex = side > 0 ? frontEdge(y, t, sx, seed) : rearEdge(y, t, rx, seed);
      const r = (40 + 32 * h) * (0.75 + 0.5 * p);
      const x = ex - side * r * 0.6 + side * 12 * Math.sin(p * TAU + k);
      const key = `${side}-${k}`;
      deep.push(<circle key={key} cx={f1(x - side * (70 + 30 * h))} cy={f1(y + 20)} r={f1(r * 1.15)} />);
      mid.push(<circle key={key} cx={f1(x)} cy={f1(y)} r={f1(r)} />);
      const l = clamp(1.15 - y / LANE_H);
      if (l > 0.05) lit.push(<circle key={key} cx={f1(x - side * r * 0.14)} cy={f1(y - r * 0.3)} r={f1(r * 0.68 * (0.5 + 0.5 * l))} />);
      shade.push(<circle key={key} cx={f1(x + side * r * 0.08)} cy={f1(y + r * 0.42)} r={f1(r * 0.62)} />);
    }
  };
  edgeBlobs(1, 0);
  if (rx > -200) edgeBlobs(-1, 50);
  const blobs = (
    <>
      <g fill="#6e4422">{deep}</g>
      <g fill={DUST_MID}>{mid}</g>
      <g fill={DUST_DK} opacity={0.55}>{shade}</g>
      <g fill={DUST_LT} opacity={0.38}>{lit}</g>
    </>
  );
  // inner texture: lighter sand streams blowing right inside the wall
  const inner: React.ReactNode[] = [];
  const x0 = rx < -200 ? -300 : rx, x1 = sx;
  const span = Math.max(1, x1 - x0 + 200);
  for (let i = 0; i < 16; i++) {
    const h1 = hash(i * 3.1 + seed), h2 = hash(i * 5.7 + seed + 1);
    const x = x0 - 100 + frac((t * (6 + 6 * h1)) / span + h2) * span;
    const y = 15 + h2 * (LANE_H - 20) + 6 * Math.sin(t * 0.1 + i);
    const L = 60 + 90 * h1;
    inner.push(<path key={i} d={`M${f1(x - L)} ${f1(y + 4)} Q${f1(x - L / 2)} ${f1(y - 6)} ${f1(x)} ${f1(y)}`} stroke={i % 3 ? DUST_LT : "#e0b77a"} strokeWidth={4 + 6 * h1} strokeLinecap="round" fill="none" opacity={0.18 + 0.2 * h2} />);
  }
  const bx = rx < -200 ? -300 : rx - 40;
  return (
    <g>
      <g filter="url(#qsfx-soft)">
        <path d={d} fill="url(#qsfx-wall)" />
        {blobs}
      </g>
      <g filter="url(#qsfx-soft)">{inner}</g>
      {/* dark base where the dust drags along the ground */}
      <rect x={bx} y={GROUND_Y - 30} width={Math.max(0, sx + 60 - bx)} height={LANE_H - GROUND_Y + 40} fill={DUST_DEEP} opacity={0.45} filter="url(#qsfx-blur)" />
    </g>
  );
};

// ---------------------------------------------------------------- blown sand streaks (ahead of the wall and through it)
const Streaks: React.FC<{ t: number; from: number; to: number; n: number; a: number; seed: number; speed?: number }> = ({ t, from, to, n, a, seed, speed = 1 }) => {
  if (a <= 0.01 || to <= from) return null;
  const span = to - from + 200;
  const out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const h1 = hash(i * 7.3 + seed * 3), h2 = hash(i * 1.9 + seed * 5 + 2), h3 = hash(i * 4.1 + seed);
    const v = (16 + 16 * h1) * speed;
    const x = from - 100 + frac((t * v) / span + h2) * span;
    const y = LANE_H * (1 - Math.pow(h3, 1.6) * 0.95) + 5 * Math.sin(t * 0.25 + i * 1.3);
    const L = 18 + 50 * h1 * speed;
    const fade = clamp(1 - (x - from) / Math.max(1, to - from)) * 0.8 + 0.2;
    out.push(<line key={i} x1={f1(x - L)} y1={f1(y + L * 0.06)} x2={f1(x)} y2={f1(y)} stroke={STREAK} strokeWidth={f1(0.8 + 1.3 * h3)} strokeLinecap="round" opacity={a * fade * (0.35 + 0.5 * h2)} />);
    if (i % 2 === 0) out.push(<circle key={`g${i}`} cx={f1(x + 18 + 30 * h3)} cy={f1(y - 4 + 8 * h1)} r={f1(1 + 1.4 * h2)} fill={STREAK} opacity={a * fade * 0.7} />);
  }
  return <g>{out}</g>;
};

/** horizontal bands of dust blobs scrolling right (the dip, the dense pass) */
const DustBands: React.FC<{ t: number; a: number; seed: number; x0?: number; x1?: number; speed?: number; dark?: boolean }> = ({ t, a, seed, x0 = -150, x1 = 1230, speed = 1, dark }) => {
  if (a <= 0.01 || x1 <= x0) return null;
  const layers: React.ReactNode[][] = [[], [], []];
  const span = x1 - x0;
  for (let b = 0; b < 4; b++) {
    for (let k = 0; k < 9; k++) {
      const h = hash(b * 31 + k * 7 + seed * 11), h2 = hash(b * 17 + k * 3 + seed);
      const x = x0 + frac((t * (9 + 5 * b) * speed) / 1400 + k / 9 + h * 0.08) * span;
      const y = 30 + b * 80 + 25 * Math.sin(k * 2.1 + t * 0.03 + b) + 15 * h2;
      const r = 60 + 50 * h;
      const li = (b + k) % 3 === 0 ? 2 : (b + k) % 3 === 1 ? 1 : 0;
      layers[li].push(<ellipse key={`${b}-${k}`} cx={f1(x)} cy={f1(y)} rx={f1(r * 1.6)} ry={f1(r)} />);
    }
  }
  const out = (
    <>
      <g fill={dark ? DUST_DEEP : DUST_DK} opacity={0.75}>{layers[0]}</g>
      <g fill={dark ? DUST_DK : DUST_MID} opacity={0.7}>{layers[1]}</g>
      <g fill={dark ? DUST_MID : DUST_LT} opacity={dark ? 0.35 : 0.45}>{layers[2]}</g>
    </>
  );
  return <g filter="url(#qsfx-blur)" opacity={a}>{out}</g>;
};

// ---------------------------------------------------------------- wet sand splash pieces
/** thick wet splash: crown + clumps + ring. s = size */
const Splash: React.FC<{ t: number; f0: number; x: number; y?: number; s?: number; seed: number; n?: number; dir?: number }> = ({ t, f0, x, y = PIT.y, s = 1, seed, n = 12, dir = 0 }) => {
  const dt = t - f0;
  if (dt < 0 || dt > 40) return null;
  const out: React.ReactNode[] = [];
  // ring on the surface
  const rp = clamp(dt / 30);
  out.push(<ellipse key="r1" cx={x} cy={y + 2} rx={f1((24 + 120 * ease.out(rp)) * s)} ry={f1((5 + 18 * ease.out(rp)) * s)} fill="none" stroke={SAND_WET_DK} strokeWidth={f1(5 * s * (1 - rp) + 0.5)} opacity={1 - rp} />);
  out.push(<ellipse key="r2" cx={x} cy={y} rx={f1((18 + 90 * ease.out(rp)) * s)} ry={f1((4 + 13 * ease.out(rp)) * s)} fill="none" stroke={SAND_WET_LT} strokeWidth={f1(3 * s * (1 - rp) + 0.3)} opacity={0.8 * (1 - rp)} />);
  // crown: a thick wet sheet with spikes, up then down
  const cp = dt / 16;
  if (cp < 1) {
    const hgt = 62 * s * Math.sin(Math.PI * clamp(cp));
    const w = (34 + 44 * ease.out(clamp(cp * 1.5))) * s;
    const J = 7;
    let d = `M${f1(x - w)} ${f1(y)}`;
    for (let j = 0; j < J; j++) {
      const fx = x - w + (2 * w * (j + 0.5)) / J, h = hash(j * 9 + seed);
      const edge = Math.abs(j - (J - 1) / 2) / ((J - 1) / 2);
      const tipH = hgt * (0.55 + 0.45 * h) * (1 - 0.45 * edge);
      d += ` Q${f1(fx - w / J)} ${f1(y - tipH * 0.35)} ${f1(fx + (fx - x) * 0.25 + dir * 6)} ${f1(y - tipH)} Q${f1(fx + (w / J) * 0.4)} ${f1(y - tipH * 0.3)} ${f1(fx + w / J)} ${f1(y - hgt * 0.22)}`;
    }
    d += ` L${f1(x + w)} ${f1(y)} Z`;
    out.push(<path key="crown" d={d} fill={SAND_WET} stroke={SAND_WET_LT} strokeWidth={2.2 * s} strokeLinejoin="round" opacity={clamp(1.4 - cp)} />);
  }
  // clumps: ballistic, plop back into the pit
  const g = 0.9;
  for (let i = 0; i < n; i++) {
    const h1 = hash(i * 3.7 + seed * 13), h2 = hash(i * 8.1 + seed * 5), h3 = hash(i * 2.3 + seed);
    const vx = ((h1 - 0.5) * 9 + dir * 3) * s, vy = (6 + 8 * h2) * Math.sqrt(s);
    const tl = (2 * vy) / g;
    const x0 = x + (h3 - 0.5) * 50 * s;
    const r = (3.5 + 5 * h3) * s;
    if (dt < tl) {
      const px = x0 + vx * dt, py = y - 8 * s - vy * dt + 0.5 * g * dt * dt;
      const ang = (Math.atan2(-vy + g * dt, vx) * 180) / Math.PI;
      out.push(
        <g key={`c${i}`} transform={`translate(${f1(px)} ${f1(py)}) rotate(${f1(ang)})`}>
          <ellipse rx={f1(r * 1.35)} ry={f1(r)} fill={SAND_WET} />
          <ellipse cx={f1(-r * 0.2)} cy={f1(-r * 0.35)} rx={f1(r * 0.6)} ry={f1(r * 0.35)} fill={SAND_WET_LT} opacity={0.8} />
        </g>,
      );
    } else if (dt < tl + 9) {
      const q = (dt - tl) / 9;
      out.push(<ellipse key={`p${i}`} cx={f1(x0 + vx * tl)} cy={y + 1} rx={f1(r * (1 + 2.2 * q))} ry={f1(r * 0.35 * (1 + q))} fill="none" stroke={SAND_WET_DK} strokeWidth={1.5} opacity={1 - q} />);
    }
  }
  return <g>{out}</g>;
};

/** light spray of small clumps + grains from a point (flicks, rips) */
const Flick: React.FC<{ t: number; f0: number; x: number; y?: number; s?: number; seed: number; n?: number; dir?: number; up?: number }> = ({ t, f0, x, y = PIT.y, s = 1, seed, n = 6, dir = 0, up = 1 }) => {
  const dt = t - f0;
  if (dt < 0 || dt > 30) return null;
  const out: React.ReactNode[] = [];
  const g = 1.1;
  for (let i = 0; i < n; i++) {
    const h1 = hash(i * 5.3 + seed * 7), h2 = hash(i * 2.9 + seed * 3), h3 = hash(i * 6.1 + seed);
    const vx = ((h1 - 0.5) * 8 + dir * 5) * s, vy = (5 + 8 * h2) * s * up;
    const tl = (2 * vy) / g + 1;
    if (dt > tl) continue;
    const px = x + vx * dt, py = y - 4 - vy * dt + 0.5 * g * dt * dt;
    const r = (2 + 3.2 * h3) * s;
    out.push(<ellipse key={i} cx={f1(px)} cy={f1(py)} rx={f1(r * 1.3)} ry={f1(r)} fill={i % 3 ? SAND_WET : SAND_WET_LT} />);
    out.push(<line key={`l${i}`} x1={f1(px)} y1={f1(py)} x2={f1(px - vx * 1.6)} y2={f1(py + (vy - g * dt) * 1.6)} stroke={SAND_WET_LT} strokeWidth={f1(r * 0.7)} strokeLinecap="round" opacity={0.45} />);
  }
  return <g>{out}</g>;
};

/** a sucking burp: a wet dome swells on the surface and pops */
const Burp: React.FC<{ t: number; f0: number; x: number; s?: number; seed: number }> = ({ t, f0, x, s = 1, seed }) => {
  const dt = t - f0, T = 9;
  if (dt < 0 || dt > T + 14) return null;
  const y = PIT.y;
  if (dt < T) {
    const r = (4 + 11 * ease.out(dt / T)) * s;
    return (
      <g>
        <path d={`M${f1(x - r)} ${y + 1} A${f1(r)} ${f1(r * 0.85)} 0 0 1 ${f1(x + r)} ${y + 1} Z`} fill={SAND_WET} stroke={SAND_WET_LT} strokeWidth={1.6} />
        <ellipse cx={f1(x - r * 0.35)} cy={f1(y - r * 0.5)} rx={f1(r * 0.25)} ry={f1(r * 0.14)} fill="#c9a274" opacity={0.85} />
      </g>
    );
  }
  const q = clamp((dt - T) / 12);
  return (
    <g>
      <ellipse cx={x} cy={y + 1} rx={f1((12 + 30 * q) * s)} ry={f1((3 + 6 * q) * s)} fill="none" stroke={SAND_WET_DK} strokeWidth={f1(2.5 * (1 - q) + 0.3)} opacity={1 - q} />
      <Flick t={t} f0={f0 + T} x={x} s={0.55 * s} seed={seed} n={4} />
    </g>
  );
};

/** calm ripple (DISCIPLINE) */
const Ripple: React.FC<{ t: number; f0: number; x: number; s?: number; dur?: number }> = ({ t, f0, x, s = 1, dur = 42 }) => {
  const dt = t - f0;
  if (dt < 0 || dt > dur) return null;
  const q = dt / dur;
  return <ellipse cx={f1(x)} cy={PIT.y + 1} rx={f1((14 + 60 * ease.out(q)) * s)} ry={f1((2.5 + 8 * ease.out(q)) * s)} fill="none" stroke={SAND_WET_LT} strokeWidth={1.4} opacity={0.5 * (1 - q)} />;
};

/** dry dust puff (belt buckle on the root, dune kick) */
const Puff: React.FC<{ t: number; f0: number; x: number; y: number; s?: number; seed: number; color?: string }> = ({ t, f0, x, y, s = 1, seed, color = DUST_LT }) => {
  const dt = t - f0, T = 22;
  if (dt < 0 || dt > T) return null;
  const q = dt / T;
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 7; i++) {
    const h = hash(i * 4.4 + seed), a = Math.PI + (i / 6) * Math.PI + (h - 0.5) * 0.5;
    const d = (8 + 34 * ease.out(q)) * s * (0.6 + 0.6 * h);
    out.push(<circle key={i} cx={f1(x + Math.cos(a) * d)} cy={f1(y + Math.sin(a) * d * 0.7 - 6 * q * s)} r={f1((7 + 12 * q) * s * (0.7 + 0.5 * h))} fill={color} opacity={0.75 * (1 - q)} />);
  }
  return <g>{out}<Flick t={t} f0={f0} x={x} y={y} s={0.5 * s} seed={seed + 3} n={5} /></g>;
};

/** wood splinters off the snapping branch */
const Splinters: React.FC<{ t: number; f0: number; x: number; y: number; seed: number }> = ({ t, f0, x, y, seed }) => {
  const dt = t - f0;
  if (dt < 0 || dt > 40) return null;
  const out: React.ReactNode[] = [];
  const g = 0.75;
  for (let i = 0; i < 11; i++) {
    const h1 = hash(i * 3.3 + seed), h2 = hash(i * 7.7 + seed + 1), h3 = hash(i * 1.7 + seed + 2);
    const vx = (h1 - 0.5) * 11, vy = 3 + 7 * h2;
    const px = x + vx * dt, py = y - vy * dt + 0.5 * g * dt * dt;
    if (py > PIT.y) continue;
    const L = 6 + 14 * h3, rot = h1 * 180 + dt * (h2 - 0.5) * 40;
    out.push(
      <g key={i} transform={`translate(${f1(px)} ${f1(py)}) rotate(${f1(rot)})`}>
        <path d={`M${f1(-L / 2)} -1.8 L${f1(L / 2)} 0 L${f1(-L / 2)} 1.8 Z`} fill={i % 2 ? WOOD : WOOD_LT} stroke="#2a1a0c" strokeWidth={0.8} />
      </g>,
    );
  }
  const q = clamp(dt / 16);
  if (q < 1) for (let i = 0; i < 5; i++) {
    const h = hash(i * 9.1 + seed);
    out.push(<circle key={`b${i}`} cx={f1(x + (h - 0.5) * 40 * (0.3 + q))} cy={f1(y + (hash(i + seed) - 0.5) * 24 * q)} r={f1(4 + 9 * q)} fill={WOOD_LT} opacity={0.55 * (1 - q)} />);
  }
  if (dt < 4) out.push(<circle key="fl" cx={x} cy={y} r={10 + dt * 6} fill="#fff4dc" opacity={0.7 * (1 - dt / 4)} />);
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- DISCIPLINE sliding out 740-812
const discX = (t: number) => sandRing("discipline", Math.min(t, B.rollOut[0] - 1)).x;

const Sheeting: React.FC<{ t: number; seed: number }> = ({ t, seed }) => {
  const out: React.ReactNode[] = [];
  const bx = discX(t);
  // wake: the trough he leaves, closing up behind him
  const wk = clamp(u(t, 742, 760)) * (1 - u(t, 805, 830));
  if (wk > 0 && bx - 60 > LAND_X - 40) {
    out.push(<path key="wake" d={`M${f1(LAND_X - 40)} ${PIT.y + 1} Q${f1((LAND_X + bx) / 2)} ${PIT.y + 7} ${f1(bx - 60)} ${PIT.y + 1}`} stroke={SAND_WET_DK} strokeWidth={4} fill="none" opacity={0.7 * wk} />);
    out.push(<path key="wake2" d={`M${f1(LAND_X - 30)} ${PIT.y - 1} L${f1(bx - 60)} ${PIT.y - 2}`} stroke={SAND_WET_LT} strokeWidth={1.5} opacity={0.6 * wk} />);
  }
  // grains + clumps peeling off his back, legs and arms; each born at a frame, falls for ~10 frames
  for (let b = 740; b < 815; b++) {
    const dt = t - b;
    if (dt < 0 || dt > 11) continue;
    for (let j = 0; j < 3; j++) {
      const h1 = hash(b * 3 + j * 17 + seed), h2 = hash(b * 7 + j * 5 + seed + 1);
      const x0 = discX(b) - 80 + 130 * h1;
      const y0 = PIT.y - 10 - 16 * h2;
      const py = y0 + 0.45 * dt * dt;
      if (py > PIT.y + 1) continue;
      const r = 1.5 + 2.8 * h2;
      out.push(<ellipse key={`${b}-${j}`} cx={f1(x0 - dt * 0.4)} cy={f1(py)} rx={f1(r * 1.2)} ry={f1(r)} fill={j ? SAND_WET : SAND_WET_LT} />);
    }
  }
  // thin sheets pouring off his side
  const sk = clamp(u(t, 742, 750)) * (1 - u(t, 800, 812));
  if (sk > 0) for (let i = 0; i < 4; i++) {
    const x = bx - 70 + i * 32 + 4 * Math.sin(t * 0.5 + i);
    out.push(<path key={`sh${i}`} d={`M${f1(x)} ${PIT.y - 14} q -3 7 -1 14`} stroke={SAND_WET_LT} strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.6 * sk} />);
  }
  // rolling onto the bank: a small puff of dry sand
  out.push(<Puff key="bank" t={t} f0={806} x={BANK_X + 20} y={GROUND_Y} s={0.9} seed={seed + 2} />);
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- per-lane action FX
const headOf = (who: Who, t: number) => (who === "ego" || who === "panic" ? headA(who, t) : headB(who, t));

const LaneAction: React.FC<{ who: Who; t: number; seed: number }> = ({ who, t, seed }) => {
  const out: React.ReactNode[] = [];
  // dune kick + the landing splash, all lanes
  out.push(<Puff key="dune" t={t} f0={B.leap[0]} x={DUNE.x - 10} y={GROUND_Y - DUNE.h * 0.4} s={0.8} seed={seed + 40} />);
  out.push(<Splash key="land" t={t} f0={B.SPLASH} x={LAND_X} s={1.15} seed={seed + 1} n={14} dir={0.6} />);

  if (who === "ego") {
    out.push(<Flick key="rip" t={t} f0={172} x={LAND_X + 14} s={1.2} seed={seed + 5} n={9} up={1.2} />);
    out.push(<Ripple key="ripr" t={t} f0={172} x={LAND_X + 14} s={1.2} dur={24} />);
    out.push(<Flick key="take" t={t} f0={302} x={LAND_X} s={1} seed={seed + 6} n={8} />);
    out.push(<Splash key="crash" t={t} f0={318} x={LAND_X} s={1.7} seed={seed + 7} n={18} />);
    out.push(<Splash key="face" t={t} f0={440} x={LAND_X + 55} s={1.25} seed={seed + 8} n={13} dir={1} />);
    // he keeps yanking after the face-plant: small flicks
    for (let f = 455; f < 800; f += 37) out.push(<Flick key={`y${f}`} t={t} f0={f} x={LAND_X + 20 + 20 * hash(f)} s={0.6} seed={f} n={4} />);
  }

  if (who === "panic") {
    const h = headOf(who, t);
    const cx = h ? h[0] : sandRing(who, t).x;
    // frantic: a new burst from alternating arms every 4 frames
    for (let f = B.panicThrash[0]; f < 362; f += 4) {
      if (t < f || t > f + 30) continue;
      const side = (f / 4) % 2 ? 1 : -1;
      out.push(<Flick key={`th${f}`} t={t} f0={f} x={cx + side * (38 + 25 * hash(f))} s={0.85 + 0.3 * hash(f + 1)} seed={f * 3} n={5} dir={side * 0.8} up={1.1} />);
    }
    // going under: burps, then one last one
    [360, 367, 374, 380, 386, 395].forEach((f, i) =>
      out.push(<Burp key={`bp${f}`} t={t} f0={f} x={LAND_X + (i === 5 ? 0 : (hash(f) - 0.5) * 60)} s={i === 5 ? 1.5 : 0.8 + 0.4 * hash(f + 2)} seed={f} />));
  }

  if (who === "overthinking") {
    out.push(<Splinters key="snap" t={t} f0={B.BRANCH_SNAP} x={BRANCH_BREAK.x} y={BRANCH_BREAK.y} seed={seed + 9} />);
    out.push(<Splash key="fall" t={t} f0={B.BRANCH_SNAP + 9} x={LAND_X - 15} s={1.2} seed={seed + 10} n={12} dir={-0.8} />);
    // the snapped branch end hits the sand
    out.push(<Flick key="stick" t={t} f0={B.BRANCH_SNAP + 18} x={LAND_X + 120} s={0.7} seed={seed + 11} n={5} />);
    // claws out after the storm
    for (let f = 885; f < 930; f += 9) out.push(<Flick key={`cl${f}`} t={t} f0={f} x={sandRing(who, f).x + 20} s={0.6} seed={f + 1} n={4} dir={-0.5} />);
  }

  if (who === "discipline") {
    // calm: no splashes at all (WORLD's collar carries the tiny ripples)
    // throw 1 falls short on the wet sand, throw 2 hits the root
    out.push(<Puff key="miss" t={t} f0={703} x={745} y={PIT.y} s={0.6} seed={seed + 12} color={SAND_WET_LT} />);
    out.push(<Ripple key="missr" t={t} f0={703} x={745} s={0.6} dur={26} />);
    out.push(<Puff key="hit" t={t} f0={730} x={ROOT.x} y={ROOT.y} s={1} seed={seed + 13} />);
    // sliding out 740-812: sand sheeting off his body + a wake behind him
    if (t >= 738 && t < 830) out.push(<Sheeting key="sheet" t={t} seed={seed + 14} />);
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- exports
export const FxBack: React.FC<{ who: Who; t: number }> = ({ who, t }) => {
  const seed = laneOf(who) + 1;
  const sx = stormX(t), rx = rearX(t);
  const near = t < STORM_PASS ? ease.in(u(t, 150, STORM_HIT)) : 1 - warmK(t);
  const hz = `qsfx-haze-${seed}`;
  return (
    <g>
      {/* the world dims and browns as the storm nears */}
      <rect width={1080} height={LANE_H} fill="#26140a" opacity={0.12 * near} />
      {/* haze pushed ahead of the wall */}
      {t < REAR1 && (
        <>
          <defs>
            <linearGradient id={hz} gradientUnits="userSpaceOnUse" x1={sx} y1={0} x2={sx + 520} y2={0}>
              <stop offset="0" stopColor="#a8743f" stopOpacity={0.18} />
              <stop offset="0.4" stopColor="#a8743f" stopOpacity={0.08} />
              <stop offset="1" stopColor="#a8743f" stopOpacity={0} />
            </linearGradient>
          </defs>
          <rect x={Math.max(-50, sx - 20)} width={1180} height={LANE_H} fill={`url(#${hz})`} />
        </>
      )}
      <WallBody t={t} sx={sx} rx={rx} seed={seed} />
      {/* warm light the storm leaves behind */}
      {warmK(t) > 0 && <rect width={1080} height={LANE_H} fill="url(#qsfx-warm)" opacity={warmK(t)} />}
    </g>
  );
};

export const FxFront: React.FC<{ who: Who; t: number }> = ({ who, t }) => {
  const seed = laneOf(who) + 1;
  const sx = stormX(t), rx = rearX(t);
  const w = wind(t);
  const out: React.ReactNode[] = [];

  out.push(<LaneAction key="act" who={who} t={t} seed={seed * 100} />);

  // near dust at the wall's leading edge (it passes OVER the figures once it reaches them)
  if (sx > -250 && rx < 1250) {
    const N = 8, blobs: React.ReactNode[] = [];
    for (let k = 0; k < N; k++) {
      const h = hash(k * 19 + seed * 3);
      const p = frac(t / (44 + 16 * h) + k / N);
      const y = LANE_H + 40 - p * (LANE_H + 80);
      const x = frontEdge(y, t, sx, seed) - 20 + 20 * p;
      const r = 26 + 26 * h;
      blobs.push(<circle key={k} cx={f1(x)} cy={f1(y)} r={f1(r)} fill={k % 2 ? DUST_MID : DUST_LT} opacity={0.28 * (1 - p * 0.6)} />);
    }
    out.push(<g key="near" filter="url(#qsfx-soft)">{blobs}</g>);
  }

  // the dense pass: dust over everything between the rear edge and the front edge
  const passA = 0.88 * clamp(u(t, 803, 818));
  if (passA > 0 && rx < 1250) {
    const d = bandPath(t, sx, rx, seed, 20, 20, 10);
    out.push(
      <g key="pass">
        <path d={d} fill="url(#qsfx-dense)" opacity={passA} filter="url(#qsfx-soft)" />
        <DustBands t={t} a={passA * 0.9} seed={seed + 20} x0={rx < -200 ? -200 : rx - 100} x1={Math.min(1300, sx + 50)} speed={2.2} />
      </g>,
    );
  }

  // blown sand flying right, ahead of the wall and (during the pass) through it
  if (t < REAR1 + 10) {
    const from = rx < -200 ? Math.min(sx - 300, -100) : rx;
    out.push(<Streaks key="st" t={t} from={from} to={sx + 650} n={Math.round(16 + 24 * w)} a={0.4 + 0.35 * w} seed={seed} />);
  }

  // the partial dust dip: heavy only over DISCIPLINE, light gusts elsewhere
  const dk = dipK(t);
  if (dk > 0) {
    if (who === "discipline") {
      out.push(
        <g key="dip">
          <rect width={1080} height={LANE_H} fill="#2a170a" opacity={0.3 * dk} />
          <DustBands t={t} a={0.5 * dk} seed={seed + 30} speed={1.8} dark />
          <Streaks t={t} from={-100} to={1180} n={60} a={dk} seed={seed + 31} speed={1.6} />
        </g>,
      );
    } else {
      out.push(
        <g key="gust">
          <DustBands t={t} a={0.28 * dk} seed={seed + 30} speed={1.6} />
          <Streaks t={t} from={-100} to={1180} n={18} a={0.6 * dk} seed={seed + 31} speed={1.4} />
        </g>,
      );
    }
  }

  // light dimming over the figures too (gentle, so the neon still reads)
  const near = t < STORM_PASS ? ease.in(u(t, 300, STORM_HIT)) : 0;
  if (near > 0) out.push(<rect key="dim" width={1080} height={LANE_H} fill="#3a200c" opacity={0.08 * near} />);

  // after the storm: fine dust drifting in warm light
  const wk = warmK(t);
  if (wk > 0) {
    const motes: React.ReactNode[] = [];
    const x0 = Math.max(-50, rx - 40);
    for (let i = 0; i < 46; i++) {
      const h1 = hash(i * 2.7 + seed * 9), h2 = hash(i * 6.3 + seed), h3 = hash(i * 9.9 + seed * 2);
      const x = frac(h1 + t * (0.0006 + 0.0012 * h2)) * 1140 - 30;
      if (x < x0) continue;
      const y = LANE_H * (0.08 + 0.9 * h2) - 10 * noise1(t * 0.02 + i, seed) - (t - 890) * 0.05 * h3;
      motes.push(<circle key={i} cx={f1(x)} cy={f1(y)} r={f1(0.9 + 1.8 * h3)} fill="#ffe2a8" opacity={wk * (0.35 + 0.5 * Math.abs(Math.sin(t * 0.05 + i)))} />);
    }
    out.push(<g key="motes">{motes}</g>);
    // last thin haze trailing behind the departing rear edge
    if (t < 1000) out.push(<rect key="trail" width={1080} height={LANE_H} fill="#c89a5e" opacity={0.18 * (1 - u(t, REAR1, 1000)) * clamp(u(t, REAR0, REAR0 + 20))} />);
  }
  return <g>{out}</g>;
};
