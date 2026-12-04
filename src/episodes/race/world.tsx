// The world: a charcoal sky that goes low afternoon sun -> rolling storm clouds -> heavy rain + lightning -> the storm breaking
// with gold shafts -> a soft after-rain dawn; the long rocky hillside (gentle / medium / steep wet wall, 4 depth lanes), the glowing
// summit flag "THE TOP 200 M" in its mist, distance posts, rain streaks, splashes, wind debris.
import React from "react";
import { V, clamp, hash, lerp } from "../../kit/core";
import { DROP, FLASHES, Lane, M, S_TOE, SL, W, camera, flashAt, gp, gp0, sm, theta } from "./tl";

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const mixC = (a: RGB, b: RGB, k: number): RGB => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const css = (c: RGB) => `rgb(${c.map((v) => Math.round(clamp(v, 0, 255))).join(",")})`;
const PAL = {
  sun: ["#2a2a30", "#45413f", "#7a6b5a"].map(hex),
  over: ["#1d1e23", "#2b2d33", "#3b3e45"].map(hex),
  storm: ["#08090c", "#101216", "#181b21"].map(hex),
  dawn: ["#1b1d26", "#3d3742", "#93694a"].map(hex),
};
export const skyCols = (t: number) => {
  const w = W(t);
  return [0, 1, 2].map((i) => {
    let c = PAL.sun[i];
    c = mixC(c, PAL.over[i], w.cloud);
    c = mixC(c, PAL.storm[i], w.storm);
    c = mixC(c, PAL.dawn[i], w.clear);
    const f = flashAt(t).a;
    return mixC(c, hex("#8a96b4"), f * 0.55);
  });
};

// ---------------------------------------------------------------- screen-space sky
export const Sky: React.FC<{ t: number; cy: number }> = ({ t, cy }) => {
  const w = W(t), [top, mid, hor] = skyCols(t);
  const par = (cy + 600) * 0.12; // the camera climbing makes the sky drift down a little
  const sunP: V = [200, 760 + par];
  const dawnP: V = [760, 900 + par - 180 * w.dawn];
  return (
    <g>
      <defs>
        <linearGradient id="rc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={css(top)} /><stop offset="45%" stopColor={css(mid)} /><stop offset="70%" stopColor={css(hor)} /><stop offset="100%" stopColor={css(mid)} />
        </linearGradient>
        <radialGradient id="rc-sun"><stop offset="0%" stopColor="#fff0d2" /><stop offset="25%" stopColor="#f0c890" stopOpacity={0.55} /><stop offset="100%" stopColor="#c89060" stopOpacity={0} /></radialGradient>
        <radialGradient id="rc-dawn"><stop offset="0%" stopColor="#ffe2a8" stopOpacity={0.9} /><stop offset="35%" stopColor="#e8a060" stopOpacity={0.35} /><stop offset="100%" stopColor="#a86a40" stopOpacity={0} /></radialGradient>
      </defs>
      <rect x={-100} y={-100} width={1280} height={2120} fill="url(#rc-sky)" />
      {/* the low afternoon sun, soft through haze */}
      {w.sun > 0.01 && (
        <g opacity={w.sun * (1 - 0.6 * w.cloud)}>
          <circle cx={sunP[0]} cy={sunP[1]} r={330} fill="url(#rc-sun)" opacity={0.45} />
          <circle cx={sunP[0]} cy={sunP[1]} r={46} fill="#f6e2c0" opacity={0.75} filter="url(#rc-b6)" />
        </g>
      )}
      {/* after-rain dawn glow on the horizon */}
      {w.dawn > 0.01 && <ellipse cx={dawnP[0]} cy={dawnP[1]} rx={760} ry={420} fill="url(#rc-dawn)" opacity={0.75 * w.dawn} />}
      {/* distant ridges */}
      <path d={`M-100 ${980 + par} L80 ${930 + par} L230 ${960 + par} L380 ${900 + par} L520 ${950 + par} L700 ${905 + par} L860 ${945 + par} L1000 ${915 + par} L1180 ${950 + par} L1180 2100 L-100 2100Z`} fill={css(mixC(mid, hex("#000000"), 0.35))} />
      <path d={`M-100 ${1040 + par} L140 ${1000 + par} L330 ${1030 + par} L560 ${985 + par} L780 ${1025 + par} L1180 ${990 + par} L1180 2100 L-100 2100Z`} fill={css(mixC(mid, hex("#000000"), 0.55))} />
    </g>
  );
};

/** storm clouds rolling in from the right (wind blows right -> left), lit from below by flashes; they part at the drop */
export const Clouds: React.FC<{ t: number; cy: number }> = ({ t, cy }) => {
  const w = W(t), f = flashAt(t);
  const cover = w.cloud;
  if (cover < 0.01) return null;
  const par = (cy + 600) * 0.12, out: React.ReactNode[] = [];
  const front = lerp(1500, -300, sm(236, 330, t)); // the leading edge of the front
  for (let layer = 0; layer < 3; layer++) {
    const n = 11, speed = (0.6 + 0.5 * layer) * (1 + 1.5 * w.wind);
    for (let i = 0; i < n; i++) {
      const span = 1700;
      let x = ((((hash(i * 4.1 + layer * 9) * span - t * speed) % span) + span) % span) - 300;
      const y = 120 + layer * 170 + (hash(i * 8.9 + layer) - 0.5) * 120 + par * (0.5 + layer * 0.3);
      if (x < front - 200 + hash(i) * 200) continue;
      // parting: after the drop they slide away from the gap over the summit
      const part = sm(DROP, 700, t), side = x > 640 ? 1 : -1;
      x += side * part * (500 + 200 * layer);
      const rx = 190 + hash(i * 2.7 + layer) * 150, ry = 60 + hash(i * 6.3 + layer) * 50;
      const base = layer === 0 ? hex("#14151a") : layer === 1 ? hex("#1d1f25") : hex("#272a31");
      const lit = clamp(f.a * (1 - Math.abs(x - f.x) / 900) * 1.4);
      const gold = sm(DROP + 4, 660, t) * (1 - sm(700, 800, t));
      let col = mixC(base, hex("#a8b4d4"), lit);
      col = mixC(col, hex("#c89a5a"), gold * 0.45);
      out.push(<ellipse key={`${layer}-${i}`} cx={x} cy={y} rx={rx} ry={ry} fill={css(col)} opacity={0.9} />);
      if (layer === 2) out.push(<ellipse key={`u${layer}-${i}`} cx={x} cy={y + ry * 0.6} rx={rx * 0.9} ry={ry * 0.35} fill={css(mixC(col, hex("#000000"), 0.4))} opacity={0.7} />);
    }
  }
  return <g opacity={cover} filter="url(#rc-b16)">{out}</g>;
};

/** distant bolts (silent flashes) in the sky behind the hill */
const boltPath = (seed: number, from: V, to: V, jag = 60): { d: string; w: number }[] => {
  const out: { d: string; w: number }[] = [], n = 12, pts: V[] = [];
  const dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
  for (let i = 0; i <= n; i++) { const u = i / n, j = i === 0 || i === n ? 0 : (hash(seed * 7 + i) - 0.5) * jag; pts.push([from[0] + dx * u + nx * j, from[1] + dy * u + ny * j]); }
  out.push({ d: pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "), w: 1 });
  for (const bi of [3, 5, 8]) {
    let p = pts[bi]; const side = hash(seed + bi) > 0.5 ? 1 : -1;
    let d = `M${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    const m = 4 + Math.floor(hash(seed * 3 + bi) * 3), st = L / 30;
    for (let k = 1; k <= m; k++) { p = [p[0] + side * (st * 0.8 + hash(seed + bi * 5 + k) * st), p[1] + st + hash(seed + bi * 9 + k) * st]; d += ` L${p[0].toFixed(1)} ${p[1].toFixed(1)}`; }
    out.push({ d, w: 0.45 });
  }
  return out;
};
export const Bolt: React.FC<{ seed: number; from: V; to: V; a: number; w?: number; jag?: number }> = ({ seed, from, to, a, w = 1, jag = 60 }) => (
  <g opacity={a} strokeLinecap="round" strokeLinejoin="round" fill="none">
    {boltPath(seed, from, to, jag).map((p, i) => (
      <g key={i}>
        <path d={p.d} stroke="#9fc0ff" strokeWidth={26 * p.w * w} opacity={0.35} filter="url(#rc-b16)" />
        <path d={p.d} stroke="#d6e4ff" strokeWidth={10 * p.w * w} opacity={0.7} filter="url(#rc-b4)" />
        <path d={p.d} stroke="#ffffff" strokeWidth={3.8 * p.w * w} />
      </g>
    ))}
  </g>
);
export const DistantBolts: React.FC<{ t: number; cy: number }> = ({ t, cy }) => {
  const par = (cy + 600) * 0.12;
  return (
    <g>
      {FLASHES.filter((f) => f.bolt).map((f, k) => {
        const dt = t - f.f;
        if (dt < 0 || dt > 4) return null;
        const a = [1, 0.4, 0.9, 0.5, 0.2][Math.floor(dt)] ?? 0;
        return <Bolt key={k} seed={11 + k * 7} from={[f.x + 60, 60]} to={[f.x - 40, 960 + par]} a={a * f.a} w={0.6} jag={90} />;
      })}
    </g>
  );
};

/** gold shafts through the parting clouds */
export const Shafts: React.FC<{ t: number; to: V }> = ({ t, to }) => {
  const a = sm(DROP + 6, 660, t) * (1 - 0.5 * sm(720, 800, t));
  if (a <= 0) return null;
  return (
    <g opacity={a} filter="url(#rc-b16)" style={{ mixBlendMode: "screen" }}>
      {[0, 1, 2, 3, 4].map((k) => {
        const x0 = 520 + k * 120 + Math.sin(t * 0.02 + k) * 15, w0 = 40 + 20 * hash(k);
        const x1 = to[0] - 420 + k * 210, w1 = 120 + 60 * hash(k + 3);
        return <path key={k} d={`M${x0 - w0} -50 L${x0 + w0} -50 L${x1 + w1} ${to[1] + 300} L${x1 - w1} ${to[1] + 300}Z`} fill="#ffd98a" opacity={0.1 + 0.06 * Math.sin(t * 0.05 + k * 2)} />;
      })}
    </g>
  );
};

// ---------------------------------------------------------------- the hill (world space)
const D = 180 / Math.PI;
/** the outline of a lane's ground, from far left over the summit and down the far side */
const laneTop = (L: Lane): V[] => {
  const pts: V[] = [];
  for (let s = -7000; s < -1400; s += 400) pts.push(gp(s, L));
  for (let s = -1400; s <= SL + 1800; s += 40) pts.push(gp(s, L));
  const e = gp(SL + 1800, L);
  pts.push([e[0] + 1200, e[1] + 1800]);
  return pts;
};
const toD = (pts: V[]) => "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L");
/** tone: 0 = front, 1 = farthest lane (lighter, hazier) */
export const Ground: React.FC<{ t: number; L: Lane; tone: number }> = ({ t, L, tone }) => {
  const w = W(t), f = flashAt(t).a;
  const top = laneTop(L);
  const fill: V[] = [...top, [top[top.length - 1][0], 6000], [-9000, 6000]];
  const base = mixC(hex("#151518"), hex("#2e2e34"), tone);
  let col = mixC(base, hex("#2b2622"), (1 - w.cloud) * 0.25);
  col = mixC(col, hex("#08090b"), w.storm * 0.5);
  col = mixC(col, hex("#24201d"), w.dawn * 0.4);
  col = mixC(col, hex("#5a6478"), f * 0.35);
  const front = L.lift === 0;
  const rim = w.sun > 0.2 ? "#d8b890" : "#c6d0e0";
  const rimA = 0.18 + 0.35 * w.sun * (1 - w.cloud) + 0.5 * w.wet + 0.5 * f + 0.3 * w.dawn;
  return (
    <g>
      <path d={toD(fill)} fill={css(col)} />
      <path d={toD(top)} stroke={w.dawn > 0.3 ? "#e8c08a" : rim} strokeWidth={front ? 3 : 2.4} fill="none" opacity={rimA * (front ? 1 : 0.7)} />
      {!front && <path d={toD(top)} stroke="#000" strokeWidth={30} fill="none" opacity={0.15} transform="translate(0 16)" />}
    </g>
  );
};
/** rocks, pebbles, strata, grass on the front slope; wetness darkens and adds sheen + puddles + rivulets */
const ROCKS = Array.from({ length: 110 }, (_, k) => ({ s: -2400 + k * 76 + hash(k * 3.1) * 50, r: 10 + 34 * hash(k * 7.3) ** 2, sink: 0.3 + 0.4 * hash(k * 2.2), seed: k }));
const TUFTS = Array.from({ length: 90 }, (_, k) => ({ s: -2300 + k * 88 + hash(k * 5.9) * 40, h: 14 + 22 * hash(k * 1.9) }));
export const FrontDetail: React.FC<{ t: number }> = ({ t }) => {
  const w = W(t), out: React.ReactNode[] = [];
  // strata under the surface (parallel to the slope)
  for (let k = 0; k < 6; k++) {
    const d = 60 + k * 70 + hash(k) * 30;
    const pts: V[] = [];
    for (let s = -3000; s <= SL; s += 200) { const p = gp0(s); pts.push([p[0] - d * 0.2, p[1] + d]); }
    out.push(<path key={`st${k}`} d={toD(pts)} stroke="#000" strokeOpacity={0.35} strokeWidth={3} fill="none" />);
  }
  ROCKS.forEach((q, k) => {
    if (q.s > SL + 400) return;
    const p = gp0(q.s), ang = -theta(q.s) * D;
    const pts = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2, rr = q.r * (0.75 + 0.5 * hash(q.seed * 9 + i)); return [Math.cos(a) * rr * 1.3, Math.sin(a) * rr * 0.75] as V; });
    out.push(
      <g key={`r${k}`} transform={`translate(${p[0].toFixed(1)} ${(p[1] + q.r * q.sink).toFixed(1)}) rotate(${ang.toFixed(1)})`}>
        <path d={toD(pts) + "Z"} fill="#26262a" stroke="#0a0a0b" strokeWidth={2} />
        <path d={`M${-q.r} ${-q.r * 0.4} Q0 ${-q.r * 0.95} ${q.r} ${-q.r * 0.45}`} stroke={w.wet > 0.2 ? "#d8e0ec" : "#8a8076"} strokeOpacity={0.25 + 0.4 * w.wet} strokeWidth={2.5} fill="none" />
      </g>,
    );
  });
  const bend = -6 - 30 * w.wind;
  TUFTS.forEach((q, k) => {
    if (q.s > SL + 300) return;
    const p = gp0(q.s), sl = Math.tan(theta(q.s)), sway = Math.sin(t * (0.2 + 0.5 * w.wind) + k) * (3 + 10 * w.wind);
    const blades = [-6, 0, 6].map((dx, i) => `M${p[0] + dx} ${p[1] - dx * sl} q${(bend + sway) * 0.4} ${-q.h * 0.6} ${bend + sway + i * 3} ${-q.h}`).join(" ");
    out.push(<path key={`g${k}`} d={blades} stroke="#3a3c36" strokeWidth={2.5} fill="none" strokeLinecap="round" opacity={0.9} />);
  });
  if (w.wet > 0.05) {
    [S_TOE - 600, S_TOE - 300, S_TOE - 90, SL + 120, SL + 300].forEach((s, k) => {
      const p = gp0(s), rx = 60 + 40 * hash(k);
      out.push(<ellipse key={`pd${k}`} cx={p[0]} cy={p[1] + 4} rx={rx} ry={7} fill={w.dawn > 0.2 ? "#b88a5a" : "#5d6676"} opacity={0.55 * w.wet} />);
      out.push(<ellipse key={`pdh${k}`} cx={p[0] - rx * 0.2} cy={p[1] + 3} rx={rx * 0.5} ry={2} fill="#e8eefa" opacity={0.35 * w.wet} />);
    });
    // rivulets running down the slope (thicker on the steep wet wall)
    for (let k = 0; k < 40; k++) {
      const s0 = -800 + k * 165 + hash(k) * 60, ph = ((t * 3 + k * 40) % 140) / 140, s1 = s0 - ph * 90, p = gp0(s1), a = theta(s1);
      const wall = s0 > M(178) ? 1.8 : 1;
      out.push(<path key={`rv${k}`} d={`M${p[0]} ${p[1] + 3} l${-40 * Math.cos(a)} ${40 * Math.sin(a)}`} stroke="#c8d4e6" strokeWidth={2 * wall} opacity={0.35 * w.wet * w.rain * wall} strokeLinecap="round" />);
    }
    // the wet wall: a glossy sheen on the steep final section
    const wallPts: V[] = [];
    for (let s = M(178); s <= SL; s += 30) wallPts.push(gp0(s));
    out.push(<path key="wall" d={toD(wallPts)} stroke="#e6eefa" strokeWidth={14} fill="none" opacity={0.22 * w.wet} filter="url(#rc-b6)" />);
    const sh: V[] = [];
    for (let s = -3000; s <= SL; s += 100) sh.push(gp0(s));
    out.push(<path key="sheen" d={toD(sh)} stroke="#dfe6f2" strokeWidth={6} fill="none" opacity={0.18 * w.wet} filter="url(#rc-b4)" />);
  }
  return <g>{out}</g>;
};
export const BackDetail: React.FC<{ L: Lane; seed: number }> = ({ L, seed }) => (
  <g>
    {Array.from({ length: 80 }, (_, k) => {
      const s = -2000 + k * 95 + hash(k * 2.7 + seed) * 60;
      if (s > SL + 300) return null;
      const p = gp(s, L), r = (8 + 20 * hash(k * 5.5 + seed) ** 2) * L.k;
      return <ellipse key={k} cx={p[0]} cy={p[1] + r * 0.3} rx={r * 1.4} ry={r * 0.7} fill="#18181b" transform={`rotate(${(-theta(s) * D).toFixed(1)} ${p[0]} ${p[1]})`} />;
    })}
  </g>
);
/** distance posts on the front lane: START, 50 M, 100 M, 150 M (sized up in wide shots so they stay readable) */
export const Posts: React.FC<{ t: number; b: number }> = ({ t, b }) => {
  const w = W(t);
  return (
    <g>
      {[0, 50, 100, 150].map((m) => {
        const p = gp0(M(m) - 40), s = Math.min(b, 2.2), txt = m === 0 ? "START" : `${m} M`;
        const wd = (txt.length * 26 + 30) * s;
        return (
          <g key={m}>
            <line x1={p[0]} y1={p[1] + 6} x2={p[0]} y2={p[1] - 170 * s} stroke="#5c5650" strokeWidth={8 * s} strokeLinecap="round" />
            <rect x={p[0] - wd / 2} y={p[1] - 230 * s} width={wd} height={62 * s} rx={8 * s} fill="#d9d2c6" opacity={0.88 - 0.25 * w.storm} stroke="#111" strokeWidth={3 * s} />
            <text x={p[0]} y={p[1] - 186 * s} textAnchor="middle" fontFamily={SANS_W} fontWeight={900} fontSize={40 * s} fill="#141210">{txt}</text>
          </g>
        );
      })}
    </g>
  );
};
const SANS_W = '"Segoe UI", Arial, sans-serif';
/** the summit flag: a glowing gold banner "THE TOP · 200 M" on a pole; big enough to read in the whole-slope view */
export const FLAG_S = SL + 455;
export const Flag: React.FC<{ t: number }> = ({ t }) => {
  const z = camera(t).z, fb = Math.max(0.7, Math.min(2.4, 0.52 / z));
  const g = gp0(FLAG_S), H = 600 * fb, W0 = 400 * fb, Hc = 210 * fb;
  const top: V = [g[0], g[1] - H];
  const wv = (x: number, ph: number) => Math.sin(t * 0.22 + x / (90 * fb) + ph) * 12 * fb * (x / W0);
  const edge = (y: number): V[] => Array.from({ length: 11 }, (_, i) => { const x = (i / 10) * W0; return [top[0] + x, top[1] + y + wv(x, y * 0.01)]; });
  const tp = edge(0), bt = edge(Hc).reverse();
  const cloth = "M" + [...tp, ...bt].map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") + "Z";
  const pulse = 0.85 + 0.15 * Math.sin(t * 0.15);
  return (
    <g>
      <circle cx={top[0] + W0 * 0.5} cy={top[1] + Hc * 0.5} r={W0 * 1.1} fill="url(#rc-flagglow)" opacity={0.8 * pulse} />
      <line x1={g[0]} y1={g[1] + 4} x2={top[0]} y2={top[1] - 20 * fb} stroke="#e9e2d2" strokeWidth={10 * fb} strokeLinecap="round" />
      <circle cx={top[0]} cy={top[1] - 24 * fb} r={13 * fb} fill="#fff4d6" />
      <path d={cloth} fill="#ffc94a" filter="url(#rc-b16)" opacity={0.75 * pulse} />
      <path d={cloth} fill="#ffcf5a" stroke="#3a2400" strokeWidth={4 * fb} />
      <g transform={`translate(${(top[0] + W0 / 2).toFixed(1)} ${(top[1] + wv(W0 / 2, 0)).toFixed(1)})`}>
        <text x={0} y={Hc * 0.47} textAnchor="middle" fontFamily={'Georgia, "Times New Roman", serif'} fontWeight={700} fontSize={78 * fb} fill="#1a1000">THE TOP</text>
        <text x={0} y={Hc * 0.85} textAnchor="middle" fontFamily={SANS_W} fontWeight={900} fontSize={58 * fb} fill="#1a1000" letterSpacing={4 * fb}>200 M</text>
      </g>
    </g>
  );
};
/** mist banks around the summit: the top sits "high in the clouds" even in the sun */
export const SummitMist: React.FC<{ t: number }> = ({ t }) => {
  const w = W(t), g = gp0(SL), out: React.ReactNode[] = [];
  for (let i = 0; i < 9; i++) {
    const x = g[0] - 1500 + ((hash(i * 3.3) * 2600 + t * (1.2 + 2.5 * w.wind) * (i % 2 ? 1 : -0.6)) % 2600 + 2600) % 2600;
    const y = g[1] - 380 + hash(i * 7.1) * 520;
    out.push(<ellipse key={i} cx={x} cy={y} rx={420 + 260 * hash(i)} ry={70 + 40 * hash(i * 2)} fill={w.dawn > 0.3 ? "#8a6a52" : "#4a4d56"} opacity={0.35 + 0.2 * hash(i * 5)} />);
  }
  return <g filter="url(#rc-b30)" opacity={0.8 - 0.4 * w.clear}>{out}</g>;
};

// ---------------------------------------------------------------- particles (screen space)
export const Rain: React.FC<{ t: number }> = ({ t }) => {
  const w = W(t);
  if (w.rain < 0.01) return null;
  const slant = -(0.22 + 0.5 * w.wind + 0.6 * w.storm); // wind from the right: drops fall down-left
  const n = Math.round((150 + 120 * w.storm) * w.rain), out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const sp = 46 + hash(i * 3.3) * 20 + 20 * w.storm, L = (36 + hash(i * 8.1) * 34) * (1 + 0.5 * w.storm);
    const y = ((hash(i * 5.1) * 2100 + t * sp) % 2100) - 90;
    const x = ((((hash(i * 1.7) * 1500 + y * slant) % 1500) + 1500) % 1500) - 200;
    out.push(<line key={i} x1={x} y1={y} x2={x - slant * L} y2={y - L} stroke="#dfe7f5" strokeWidth={i % 4 === 0 ? 2.8 : 1.8} opacity={(0.18 + 0.28 * hash(i * 2.9)) * (0.6 + 0.4 * w.rain)} />);
  }
  return <g strokeLinecap="round">{out}</g>;
};
/** rain crowns on world surfaces: samples along the front slope + on top of given balls */
export const Splashes: React.FC<{ t: number; balls: { c: V; r: number }[]; s0: number; s1: number }> = ({ t, balls, s0, s1 }) => {
  const w = W(t);
  if (w.rain < 0.05) return null;
  const out: React.ReactNode[] = [], n = Math.round(46 * w.rain);
  for (let i = 0; i < n; i++) {
    const per = 7 + Math.floor(hash(i * 31) * 6), ph = (t + hash(i * 17) * per) % per, cyc = Math.floor((t + hash(i * 17) * per) / per);
    if (ph > 4) continue;
    const u = ph / 4, rr = 4 + 10 * u;
    let p: V;
    if (i % 4 === 0 && balls.length) {
      const b = balls[cyc % balls.length], a = -Math.PI / 2 + (hash(i * 7.7 + cyc) - 0.5) * 2.2;
      p = [b.c[0] + Math.cos(a) * b.r, b.c[1] + Math.sin(a) * b.r];
    } else p = gp(lerp(s0, s1, hash(i * 13 + cyc * 3.1)));
    out.push(
      <g key={i} opacity={(1 - u) * 0.75} stroke="#e8eefa" strokeWidth={2} fill="none" strokeLinecap="round">
        <path d={`M${p[0] - rr} ${p[1] - 1} l${-4 - 5 * u} ${-6 - 8 * u} M${p[0] + rr} ${p[1] - 1} l${4 + 5 * u} ${-6 - 8 * u} M${p[0]} ${p[1] - 2} l0 ${-8 - 10 * u}`} />
        <ellipse cx={p[0]} cy={p[1]} rx={rr} ry={rr * 0.25} />
      </g>,
    );
  }
  return <g>{out}</g>;
};
/** wind-blown dust, grass bits and leaves streaking right -> left (240-470) */
export const WindDebris: React.FC<{ t: number }> = ({ t }) => {
  const w = W(t), a = w.wind * (1 - 0.6 * w.rain);
  if (a < 0.02) return null;
  return (
    <g>
      {Array.from({ length: 46 }, (_, k) => {
        const sp = 18 + 22 * hash(k * 2.2), x = 1200 - ((t * sp + hash(k * 3.9) * 1500) % 1500), y = 500 + hash(k * 4.7) * 1400 + Math.sin(t * 0.2 + k) * 30;
        if (k % 3 === 0) return <path key={k} d={`M${x} ${y} q6 -5 14 -2 q-6 6 -14 2`} fill="#8a8170" opacity={0.55 * a} transform={`rotate(${(t * 12 + k * 40) % 360} ${x + 7} ${y})`} />;
        return <line key={k} x1={x} y1={y} x2={x + 26 + 30 * hash(k)} y2={y - 3} stroke="#a59c8e" strokeWidth={k % 2 ? 1.5 : 2.5} opacity={0.3 * a} strokeLinecap="round" />;
      })}
    </g>
  );
};
/** mist/haze band low on the hill */
export const Haze: React.FC<{ t: number }> = ({ t }) => {
  const w = W(t);
  return (
    <g filter="url(#rc-b30)" opacity={0.25 + 0.3 * w.rain + 0.2 * w.dawn}>
      {[0, 1, 2].map((k) => <ellipse key={k} cx={((t * (0.6 + k * 0.3) * (1 + w.wind) * -1 + k * 500) % 1600 + 1600) % 1600 - 300} cy={1300 + k * 160} rx={520} ry={70} fill={w.dawn > 0.3 ? "#6a5a50" : "#3a3d46"} />)}
    </g>
  );
};
