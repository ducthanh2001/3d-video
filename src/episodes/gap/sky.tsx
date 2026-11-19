// Sky, weather and time-lapse light for "WHO CROSSES THE GAP?" (pure functions of the frame).
// - storm clouds rolling in the top band (y 455-650), lit from below by the flashes
// - DAY 100: distant sheet lightning glowing behind the clouds (no bolts), a faint lift on the lanes
// - DAY 300 storm: 5 big forked bolts (608 = the drop, 627, 665, 703, 741), white core + blue-white glow, 5 frames each,
//   with a full-frame flash (re-strike flicker) that lights the sky/abyss behind the lanes so the figures and bridges cast
//   momentary hard shadows; heavier wind-slanted rain, splashes on cliffs/planks, mist in the abyss
// - time-lapses: quick day/night cycles (backdrop lifts to dark grey and back), a soft light sweep left -> right per cycle,
//   a tiny sun / moon arcing across the top band
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";

const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));

// ---------------------------------------------------------------- lightning
export type Strike = { f: number; from: V; to: V; amp: number; seed: number };
/** the big storm strikes (beats: the drop 608, then 627, 665, 703, 741) */
export const STRIKES: Strike[] = [
  { f: 608, from: [700, 452], to: [905, 872], amp: 1, seed: 3 },
  { f: 627, from: [320, 452], to: [392, 1236], amp: 0.8, seed: 11 },
  { f: 665, from: [880, 452], to: [962, 1192], amp: 0.8, seed: 23 },
  { f: 703, from: [560, 452], to: [597, 1836], amp: 0.9, seed: 37 },
  { f: 741, from: [210, 452], to: [92, 872], amp: 0.75, seed: 51 },
];
/** distant sheet lightning (DAY 100 rain + the storm leaving): glow behind the clouds only */
export const SHEETS: { f: number; x: number; amp: number }[] = [
  { f: 446, x: 760, amp: 0.8 }, { f: 500, x: 300, amp: 1 }, { f: 566, x: 640, amp: 0.8 }, { f: 785, x: 820, amp: 0.6 },
];
/** flash envelope of a strike dt frames after it hits: hit, dip, re-strike, decay */
const strikeEnv = (dt: number) => (dt < 0 ? 0 : dt < 1 ? 1 : dt < 2 ? 0.35 : dt < 3 ? 0.85 : dt < 10 ? 0.6 * (1 - (dt - 3) / 7) ** 2 : 0);
/** the strongest strike flash right now (0..1) and where it came from */
export const strikeFlash = (t: number): { a: number; x: number } => {
  let best = { a: 0, x: 540 };
  for (const s of STRIKES) { const a = strikeEnv(t - s.f) * s.amp; if (a > best.a) best = { a, x: s.to[0] }; }
  return best;
};
const sheetEnv = (dt: number) => (dt < 0 || dt > 14 ? 0 : Math.sin((dt / 14) * Math.PI) * (0.6 + 0.4 * Math.abs(Math.sin(dt * 1.3))));
export const sheetFlash = (t: number) => SHEETS.reduce((a, s) => Math.max(a, sheetEnv(t - s.f) * s.amp), 0);

/** a jagged branching bolt path (main channel + side branches), deterministic per seed */
const boltPaths = (s: Strike): { d: string; w: number }[] => {
  const out: { d: string; w: number }[] = [];
  const n = 12, pts: V[] = [];
  const dx = s.to[0] - s.from[0], dy = s.to[1] - s.from[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
  for (let i = 0; i <= n; i++) {
    const u = i / n, j = i === 0 || i === n ? 0 : (hash(s.seed * 7 + i) - 0.5) * 70;
    pts.push([s.from[0] + dx * u + nx * j, s.from[1] + dy * u + ny * j]);
  }
  out.push({ d: pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "), w: 1 });
  for (const bi of [3, 6, 8]) {
    let p = pts[bi];
    const side = hash(s.seed + bi) > 0.5 ? 1 : -1;
    let d = `M${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    const m = 4 + Math.floor(hash(s.seed * 3 + bi) * 3);
    for (let k = 1; k <= m; k++) {
      p = [p[0] + side * (18 + hash(s.seed + bi * 5 + k) * 26), p[1] + 22 + hash(s.seed + bi * 9 + k) * 26];
      d += ` L${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    }
    out.push({ d, w: 0.5 });
  }
  return out;
};
export const Bolts: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {STRIKES.map((s, k) => {
      const dt = t - s.f;
      if (dt < 0 || dt > 4) return null;
      const a = [1, 0.45, 0.95, 0.6, 0.25][dt] ?? 0;
      return (
        <g key={k} opacity={a} strokeLinecap="round" strokeLinejoin="round" fill="none">
          {boltPaths(s).map((p, i) => (
            <g key={i}>
              <path d={p.d} stroke="#9fc4ff" strokeWidth={22 * p.w} opacity={0.35} filter="url(#gapBoltBlur)" />
              <path d={p.d} stroke="#cfe0ff" strokeWidth={9 * p.w} opacity={0.7} />
              <path d={p.d} stroke="#ffffff" strokeWidth={3.6 * p.w} />
            </g>
          ))}
        </g>
      );
    })}
  </g>
);

// ---------------------------------------------------------------- clouds
/** how much cloud cover: rolls in with the DAY 100 lapse, thickens for the storm, clears before DAY 365 */
export const cloudCover = (t: number) => Math.max(0.75 * sm(404, 424, t) * (1 - sm(584, 600, t)), sm(584, 606, t) * (1 - sm(790, 830, t)));
export const Clouds: React.FC<{ t: number; lit: number; sheet: number; sheetX: number }> = ({ t, lit, sheet, sheetX }) => {
  const c = cloudCover(t);
  if (c <= 0.01) return null;
  const storm = sm(584, 606, t) * (1 - sm(790, 830, t));
  const blobs: React.ReactNode[] = [];
  for (let layer = 0; layer < 2; layer++) {
    const speed = (layer ? 0.9 : 0.5) * (1 + 1.6 * storm), y0 = layer ? 560 : 505, n = 9;
    for (let i = 0; i < n; i++) {
      const w = 1500, x = ((((hash(i * 4.1 + layer) * w - t * speed) % w) + w) % w) - 210;
      const rx = 110 + hash(i * 2.7 + layer) * 90, ry = 34 + hash(i * 6.3 + layer) * 26, y = y0 + (hash(i * 8.9 + layer) - 0.5) * 50;
      const base = layer ? [28, 29, 35] : [20, 21, 26], litC = [150, 160, 185];
      const k = clamp(lit * 0.9 + sheet * 0.6 * clamp(1 - Math.abs(x - sheetX) / 420));
      const col = `rgb(${base.map((b, j) => Math.round(lerp(b, litC[j], k))).join(",")})`;
      blobs.push(<ellipse key={`${layer}-${i}`} cx={x} cy={y} rx={rx} ry={ry} fill={col} />);
    }
  }
  return <g opacity={c} filter="url(#gapCloudBlur)">{blobs}</g>;
};
/** the glow of distant sheet lightning behind the clouds */
export const SheetGlow: React.FC<{ a: number; x: number }> = ({ a, x }) =>
  a <= 0.01 ? null : <ellipse cx={x} cy={540} rx={420} ry={150} fill="url(#gapSheet)" opacity={a} />;

// ---------------------------------------------------------------- time-lapse sky
export type LapseSky = { p: number; cycles: number; env: number };
/** backdrop lift (0..1) for the day half of each quick cycle */
export const dayLift = (s: LapseSky) => { const f = (s.p * s.cycles) % 1; return f < 0.5 ? Math.sin(f * 2 * Math.PI) * s.env : 0; };
export const SunMoon: React.FC<{ s: LapseSky }> = ({ s }) => {
  if (s.env <= 0.01) return null;
  const f = (s.p * s.cycles) % 1, day = f < 0.5, h = day ? f / 0.5 : (f - 0.5) / 0.5;
  const x = lerp(120, 960, h), y = 600 - Math.sin(h * Math.PI) * 110;
  return (
    <g opacity={s.env * Math.sin(h * Math.PI)}>
      {day ? (
        <><circle cx={x} cy={y} r={46} fill="url(#gapSunGlow)" /><circle cx={x} cy={y} r={15} fill="#f6f4ea" /></>
      ) : (
        <><circle cx={x} cy={y} r={13} fill="#cfd3dc" /><circle cx={x + 6} cy={y - 4} r={11} fill="#000" /></>
      )}
    </g>
  );
};
/** the soft light sweep crossing the lanes left -> right once per cycle (screen blend) */
export const Sweep: React.FC<{ s: LapseSky }> = ({ s }) => {
  if (s.env <= 0.01) return null;
  const f = (s.p * s.cycles) % 1, x = lerp(-420, 1500, f);
  return <rect x={x - 200} y={470} width={400} height={1450} fill="url(#gapSweep)" opacity={0.55 * s.env} style={{ mixBlendMode: "screen" }} />;
};

// ---------------------------------------------------------------- rain, splashes, mist
export const Rain: React.FC<{ t: number; I: number; storm: number }> = ({ t, I, storm }) => {
  if (I <= 0.01) return null;
  const slant = 0.12 + 0.36 * storm, n = Math.round((130 + 90 * storm) * I), out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const sp = 40 + hash(i * 3.3) * 18 + 14 * storm, L = (30 + hash(i * 8.1) * 30) * (1 + 0.5 * storm);
    const y = ((hash(i * 5.1) * 1600 + t * sp) % 1600) + 340;
    const x = ((((hash(i * 1.7) * 1300 + (y - 340) * slant) % 1300) + 1300) % 1300) - 110;
    out.push(<line key={i} x1={x} y1={y} x2={x - slant * L} y2={y - L} stroke="#e8eefa" strokeWidth={storm > 0.5 && i % 3 === 0 ? 2.6 : 2} opacity={0.16 + 0.24 * hash(i * 2.9)} />);
  }
  return <g strokeLinecap="round">{out}</g>;
};
/** little rain crowns on a lane's walkable surfaces (cliff tops + whatever bridge exists); world coordinates */
export const Splashes: React.FC<{ t: number; G: number; I: number; onSurface: (x: number) => boolean; seed: number }> = ({ t, G, I, onSurface, seed }) => {
  if (I <= 0.05) return null;
  const out: React.ReactNode[] = [], n = Math.round(30 * I);
  for (let i = 0; i < n; i++) {
    const per = 7 + Math.floor(hash(seed * 31 + i) * 6), ph = (t + hash(seed * 17 + i) * per) % per, cyc = Math.floor((t + hash(seed * 17 + i) * per) / per);
    const x = hash(seed * 13 + i * 7.7 + cyc * 3.1) * 1080;
    if (ph > 4 || !onSurface(x)) continue;
    const u = ph / 4, r = 3 + 9 * u, y = G - 3 - hash(i + cyc) * 10;
    out.push(
      <g key={i} opacity={(1 - u) * 0.8} stroke="#e8eefa" strokeWidth={1.6} fill="none" strokeLinecap="round">
        <path d={`M${x - r} ${y - 1} l${-3 - 4 * u} ${-5 - 6 * u} M${x + r} ${y - 1} l${3 + 4 * u} ${-5 - 6 * u} M${x} ${y - 2} l0 ${-6 - 8 * u}`} />
        <ellipse cx={x} cy={y} rx={r} ry={r * 0.25} />
      </g>,
    );
  }
  return <g>{out}</g>;
};
/** drifting mist in the abyss of a lane (world coordinates) */
export const Mist: React.FC<{ t: number; G: number; a: number; seed: number }> = ({ t, G, a, seed }) => {
  if (a <= 0.01) return null;
  return (
    <g opacity={a} filter="url(#gapCloudBlur)">
      {[0, 1, 2, 3].map((i) => {
        const x = ((((hash(seed + i * 3.3) * 1200 - t * (1.2 + i * 0.3)) % 1200) + 1200) % 1200) - 60;
        return <ellipse key={i} cx={x} cy={G + 30 + i * 9} rx={170} ry={20} fill="#8d93a3" opacity={0.35} />;
      })}
    </g>
  );
};

/** all defs used above */
export const SkyDefs: React.FC = () => (
  <>
    <filter id="gapCloudBlur" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation={9} /></filter>
    <filter id="gapBoltBlur" x="-50%" y="-20%" width="200%" height="140%"><feGaussianBlur stdDeviation={7} /></filter>
    <radialGradient id="gapSheet"><stop offset="0" stopColor="#c8d4f0" stopOpacity={0.75} /><stop offset="0.5" stopColor="#8796be" stopOpacity={0.25} /><stop offset="1" stopColor="#8796be" stopOpacity={0} /></radialGradient>
    <radialGradient id="gapSunGlow"><stop offset="0" stopColor="#ffffff" stopOpacity={0.6} /><stop offset="1" stopColor="#ffffff" stopOpacity={0} /></radialGradient>
    <linearGradient id="gapSweep" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffffff" stopOpacity={0} /><stop offset="0.5" stopColor="#ffffff" stopOpacity={0.22} /><stop offset="1" stopColor="#ffffff" stopOpacity={0} /></linearGradient>
    <linearGradient id="gapAbyssLit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9c4dc" stopOpacity={0.85} /><stop offset="1" stopColor="#b9c4dc" stopOpacity={0.1} /></linearGradient>
  </>
);
