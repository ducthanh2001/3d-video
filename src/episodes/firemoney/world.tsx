// FIREMONEY world (WORLD). Lane-local (x 0..1080, y 0..LANE_H). Like the reference: soft black, a dark glossy floor that
// catches the fire's orange, a pale birch LOG bench, a ring of stones; storm (cold + snow) and spring (tufts, slow lane only).
// Everything is lit from FIRE by litAt(lane,t,x,y) (exported so casts / fire can match). Pure function of t.
import React from "react";
import { clamp, hash, noise1 } from "../../kit/core";
import { B, BENCH, FIRE, FIRE_C, GROUND_Y, LANE_H, LaneId, SNOW, fire, u } from "./tl";

// ---------------------------------------------------------------- helpers
const sm = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, k: number) => {
  const A = hex(a), Bc = hex(b), q = clamp(k);
  return "#" + A.map((v, i) => Math.round(v + (Bc[i] - v) * q).toString(16).padStart(2, "0")).join("");
};
const f1 = (n: number) => n.toFixed(1);
/** soft elliptic light: radial gradient (userSpace) squashed vertically by sy; falloff is smooth, no disc edge */
const Glow: React.FC<{ id: string; cx: number; cy: number; r: number; sy: number; color: string; a: number; inner?: number }> = ({ id, cx, cy, r, sy, color, a, inner = 1 }) => (
  <g>
    <defs>
      <radialGradient id={id} cx={cx} cy={cy} r={r} gradientUnits="userSpaceOnUse" gradientTransform={`translate(${f1(cx)} ${f1(cy)}) scale(1 ${sy.toFixed(3)}) translate(${f1(-cx)} ${f1(-cy)})`}>
        <stop offset="0" stopColor={color} stopOpacity={a * inner} />
        <stop offset="0.25" stopColor={color} stopOpacity={a * 0.55} />
        <stop offset="0.55" stopColor={color} stopOpacity={a * 0.18} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
    </defs>
    <ellipse cx={cx} cy={cy} rx={r} ry={r * sy} fill={`url(#${id})`} />
  </g>
);

export const HORIZON = GROUND_Y - 38;     // where the floor plane meets the black (soft line)
const LOG_R = (GROUND_Y - BENCH.y) / 2;    // 35: log radius (top = BENCH.y, rests on GROUND_Y)
const LOG_CY = BENCH.y + LOG_R;
const LANE_SEED: Record<LaneId, number> = { fast: 3, slow: 7 };

/** warm light from the fire at (x,y), 0..1. Bigger fire = brighter and reaches further. */
export const litAt = (lane: LaneId, t: number, x: number, y: number) => {
  const f = fire(lane, t);
  if (f <= 0.001) return 0;
  const cy = FIRE.y - 30 - 50 * f;               // light centre rises with the flames
  const R = 160 + 600 * f;                       // reach
  const dx = x - FIRE.x, dy = (y - cy) * 1.3;
  const d = Math.sqrt(dx * dx + dy * dy) / R;
  const flick = 1 + 0.07 * noise1(t * 0.45, LANE_SEED[lane]) + 0.04 * noise1(t * 1.3, LANE_SEED[lane] + 1);
  return clamp(Math.pow(f, 0.6) * flick / (1 + 2 * d * d) * (1 - sm((d - 1.1) / 0.6)));
};

/** storm: cold amount 0..1 (both lanes) */
export const coldAt = (t: number) => sm(u(t, B.STORM[0], B.STORM[0] + 14)) * (1 - sm(u(t, B.STORM[1], B.STORM[1] + 18)));
/** accumulated snow depth 0..1 (before local melting) */
export const snowAt = (t: number) => sm(u(t, B.STORM[0] + 4, B.STORM[0] + 62)) * (1 - sm(u(t, B.STORM[1] + 2, B.STORM[1] + 34)));
/** radius of the melted circle round the slow fire */
export const meltR = (lane: LaneId, t: number) => (lane === "slow" ? sm(u(t, 400, 432)) * fire(lane, t) * 880 : 0);
/** 0..1 snow kept at x (1 = full cover) */
export const snowKeep = (lane: LaneId, t: number, x: number) => {
  const R = meltR(lane, t);
  return R <= 0 ? 1 : sm((Math.abs(x - FIRE.x) - R) / 170 + 0.6);
};
const springAt = (lane: LaneId, t: number) => (lane === "slow" ? sm(u(t, B.spring[0] + 10, B.spring[0] + 50)) : 0);

// ---------------------------------------------------------------- defs
export const WorldDefs: React.FC = () => (
  <>
    <filter id="fmw-blur8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8" /></filter>
    <filter id="fmw-blur20" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="20" /></filter>
    <filter id="fmw-blur3" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="2.5" /></filter>
    <linearGradient id="fmw-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#040405" /><stop offset="0.75" stopColor="#09090b" /><stop offset="1" stopColor="#111114" />
    </linearGradient>
    <linearGradient id="fmw-coldsky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#0c1118" stopOpacity="0.5" /><stop offset="1" stopColor="#33435a" stopOpacity="0.45" />
    </linearGradient>
    <linearGradient id="fmw-floor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#1a1a1d" /><stop offset="0.12" stopColor="#121214" /><stop offset="1" stopColor="#060607" />
    </linearGradient>
    <linearGradient id="fmw-logshade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.25" stopColor="#fff" stopOpacity="0.05" />
      <stop offset="0.6" stopColor="#000" stopOpacity="0.18" /><stop offset="1" stopColor="#000" stopOpacity="0.62" />
    </linearGradient>
    <linearGradient id="fmw-reflfade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff" stopOpacity="0.5" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
    </linearGradient>
    <mask id="fmw-reflmask" maskUnits="userSpaceOnUse" x="0" y={GROUND_Y} width="1080" height={LANE_H - GROUND_Y}>
      <rect x={0} y={GROUND_Y} width={1080} height={LANE_H - GROUND_Y} fill="url(#fmw-reflfade)" />
    </mask>
  </>
);

// ---------------------------------------------------------------- pieces
const STARS = Array.from({ length: 16 }, (_, i) => ({ x: 30 + hash(i * 3.1) * 1020, y: 25 + hash(i * 7.7 + 1) * 260, r: 0.8 + hash(i * 5.3) * 1.1, a: 0.12 + hash(i * 9.1) * 0.22 }));
const Stars: React.FC<{ t: number; lane: LaneId }> = ({ t, lane }) => {
  const k = (1 - coldAt(t)) * (1 - 0.55 * fire(lane, t));
  if (k < 0.02) return null;
  return <g>{STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#cfd6e4" opacity={s.a * k * (0.75 + 0.25 * noise1(t * 0.08 + i * 4.3, 9))} />)}</g>;
};

// distant tree-line + low hills: very dark, only just readable against the horizon haze
const treePath = (() => {
  let d = `M0 ${HORIZON + 2} L0 ${HORIZON - 26}`;
  for (let x = 0; x <= 1080; x += 9) {
    const hill = 22 + 16 * noise1(x / 260, 4) + 10 * noise1(x / 90, 5);
    const spike = hash(Math.floor(x / 9) * 1.7) > 0.55 ? 6 + hash(x * 0.37) * 16 : 0; // conifer tips
    d += ` L${x} ${f1(HORIZON - hill - spike)} L${x + 4.5} ${f1(HORIZON - hill - spike * 0.2)}`;
  }
  return d + ` L1080 ${HORIZON + 2} Z`;
})();

const Floor: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const f = fire(lane, t);
  const L = litAt(lane, t, FIRE.x, GROUND_Y);
  return (
    <g>
      <rect x={0} y={HORIZON} width={1080} height={LANE_H - HORIZON} fill="url(#fmw-floor)" />
      {/* soft horizon line */}
      <rect x={0} y={HORIZON - 1} width={1080} height={3} fill="#2a2a2e" opacity={0.55} filter="url(#fmw-blur3)" />
      {/* warm light pool on the floor + glossy reflection streak under the fire */}
      {f > 0.01 && (
        <g>
          <Glow id={`fmw-pool-${lane}`} cx={FIRE.x} cy={GROUND_Y + 2} r={180 + 520 * f} sy={0.13} color={FIRE_C} a={0.75 * L} />
          <Glow id={`fmw-pool2-${lane}`} cx={FIRE.x} cy={GROUND_Y + 3} r={70 + 140 * f} sy={0.16} color="#ffc070" a={0.7 * L} />
          <Glow id={`fmw-refl-${lane}`} cx={FIRE.x} cy={GROUND_Y + 20 + 20 * f} r={50 + 90 * f} sy={0.7} color="#ff9a3c" a={0.45 * L} />
        </g>
      )}
    </g>
  );
};

// birch log: pale grey/beige cylinder, bark marks, rings on the fire-side end; lit by the fire
const BARK = Array.from({ length: 26 }, (_, i) => ({
  x: BENCH.x0 + 18 + hash(i * 2.3 + 0.5) * (BENCH.x1 - BENCH.x0 - 40),
  y: -0.75 + hash(i * 4.1 + 2) * 1.5, w: 6 + hash(i * 6.7) * 18, h: 1.2 + hash(i * 8.9) * 1.6,
}));
const Log: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const { x0, x1 } = BENCH, r = LOG_R, cy = LOG_CY, top = BENCH.y;
  const lA = litAt(lane, t, x0, cy), lM = litAt(lane, t, (x0 + x1) / 2, cy), lB = litAt(lane, t, x1, cy);
  const cold = coldAt(t);
  // unlit = nearly black like the reference; the fire (or the storm's snow-light) brings the birch white up
  const amb = clamp(0.16 + 1.5 * Math.max(lA, lM, lB) + 0.5 * cold);
  const base = mix("#2a2927", mix("#cfc9bd", "#9aa6b6", cold * 0.7), amb);
  const id = `fmw-loglit-${lane}`;
  const capRx = 13;
  const sn = snowAt(t);
  // snow on top of the log (thickness per x)
  let snowD = "";
  if (sn > 0.01) {
    const pts: string[] = [];
    for (let x = x0 + 4; x <= x1 + 6; x += 8) {
      const th = sn * snowKeep(lane, t, x) * (9 + 4 * noise1(x / 23, 2));
      pts.push(`${f1(x)} ${f1(top + 3 - th)}`);
    }
    snowD = `M${x0 + 4} ${top + 5} L${pts.join(" L")} L${x1 + 6} ${top + 5} Z`;
  }
  const kSnowEnd = sn * snowKeep(lane, t, x1);
  const body = `M${x1} ${top} L${x0} ${top} A${capRx} ${r} 0 0 0 ${x0} ${top + 2 * r} L${x1} ${top + 2 * r} Z`;
  return (
    <g>
      <defs>
        <linearGradient id={id} x1={x0} y1="0" x2={x1 + capRx} y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={FIRE_C} stopOpacity={0.55 * lA} />
          <stop offset="0.5" stopColor={FIRE_C} stopOpacity={0.55 * lM} />
          <stop offset="1" stopColor="#ffa24a" stopOpacity={0.6 * lB} />
        </linearGradient>
      </defs>
      {/* contact shadow */}
      <ellipse cx={(x0 + x1) / 2} cy={GROUND_Y + 1} rx={(x1 - x0) / 2 + 22} ry={6} fill="#000" opacity={0.75} filter="url(#fmw-blur3)" />
      {/* glossy-floor reflection */}
      <g mask="url(#fmw-reflmask)" opacity={0.08 + 0.18 * lM}>
        <rect x={x0 - capRx} y={GROUND_Y} width={x1 - x0 + capRx} height={2 * r} rx={capRx} fill={mix(base, FIRE_C, 0.4 * lM)} />
      </g>
      {/* body (left end rounded = the far end cap in shadow) */}
      <path d={body} fill={base} />
      {/* bark: thin dark birch marks + two long cracks */}
      <g fill="#3b3732" opacity={0.55}>
        {BARK.map((b, i) => <rect key={i} x={b.x} y={cy + b.y * r * 0.85 - b.h / 2} width={b.w * (1 - 0.5 * Math.abs(b.y))} height={b.h} rx={b.h / 2} />)}
      </g>
      <path d={`M${x0 + 30} ${cy - 8} Q${(x0 + x1) / 2} ${cy - 13} ${x1 - 30} ${cy - 6}`} stroke="#6c665c" strokeWidth={1} fill="none" opacity={0.45} />
      <path d={`M${x0 + 60} ${cy + 14} Q${(x0 + x1) / 2 + 20} ${cy + 18} ${x1 - 50} ${cy + 12}`} stroke="#5a554d" strokeWidth={1} fill="none" opacity={0.4} />
      {/* a broken-off branch stub on top */}
      <path d={`M${x0 + 92} ${top + 3} L${x0 + 86} ${top - 9} L${x0 + 97} ${top - 10} L${x0 + 104} ${top + 3} Z`} fill={mix(base, "#8e877b", 0.4)} />
      <ellipse cx={x0 + 91.5} cy={top - 9.5} rx={5.5} ry={2} fill="#e3d9c4" opacity={0.8} />
      {/* round shading + fire light */}
      <path d={body} fill="url(#fmw-logshade)" />
      <path d={body} fill={`url(#${id})`} />
      {/* fire-side end: cut face with rings (faces the fire, so it catches the most light) */}
      <ellipse cx={x1} cy={cy} rx={capRx} ry={r} fill={mix(mix("#2c2a27", mix("#d8ccb3", "#a9b4c2", cold * 0.7), clamp(amb + lB)), "#ffb066", 0.75 * lB)} />
      <ellipse cx={x1} cy={cy} rx={capRx} ry={r} fill="none" stroke={mix("#8f8676", "#d47a35", lB)} strokeWidth={2.2} />
      {[0.72, 0.5, 0.3].map((k, i) => (
        <ellipse key={i} cx={x1 + 0.6} cy={cy + 1} rx={capRx * k} ry={r * k} fill="none" stroke={mix("#9c9180", "#c46a2a", lB)} strokeWidth={0.9} opacity={0.7} />
      ))}
      <ellipse cx={x1 + 0.8} cy={cy + 1} rx={1.6} ry={3} fill={mix("#7d7365", "#a5521e", lB)} />
      <path d={`M${x1 + 1} ${cy - 2} L${x1 + 3} ${cy - r * 0.8}`} stroke="#6f6658" strokeWidth={0.9} opacity={0.6} />
      {/* snow on the log */}
      {snowD && <path d={snowD} fill={mix(SNOW, "#ffd2a0", 0.5 * lM)} opacity={0.96} />}
      {kSnowEnd > 0.05 && <ellipse cx={x1} cy={cy} rx={capRx} ry={r} fill={SNOW} opacity={0.35 * kSnowEnd} />}
    </g>
  );
};

// ring of stones round the pit: back half behind the fire, front half in front of it
const STONES = Array.from({ length: 13 }, (_, i) => {
  const a = (i / 13) * Math.PI * 2 + 0.2;
  return { a, x: FIRE.x + Math.cos(a) * 80, y: FIRE.y - 3 + Math.sin(a) * 13, rx: 13 + hash(i * 3.3) * 6, ry: 8 + hash(i * 5.9) * 4, tilt: (hash(i * 7.1) - 0.5) * 18, front: Math.sin(a) > 0 };
});
const Stones: React.FC<{ lane: LaneId; t: number; front: boolean }> = ({ lane, t, front }) => {
  const cold = coldAt(t), sn = snowAt(t);
  const list = STONES.filter((s) => s.front === front).sort((p, q) => p.y - q.y);
  return (
    <g>
      {list.map((s, i) => {
        const l = litAt(lane, t, s.x, s.y - 6);
        const amb = clamp(0.25 + 0.5 * cold);
        const body = mix(mix("#1c1b1a", mix("#57534e", "#5c6672", cold), amb), "#b5663a", (front ? 0.45 : 0.85) * l);
        const rim = mix(mix("#2a2927", "#8c8780", amb), "#ffb36a", l);
        const ks = sn * snowKeep(lane, t, s.x);
        return (
          <g key={i} transform={`rotate(${f1(s.tilt)} ${f1(s.x)} ${f1(s.y)})`}>
            <ellipse cx={s.x} cy={s.y + s.ry * 0.55} rx={s.rx + 3} ry={3} fill="#000" opacity={0.6} />
            <path d={`M${f1(s.x - s.rx)} ${f1(s.y + s.ry * 0.5)} Q${f1(s.x - s.rx)} ${f1(s.y - s.ry)} ${f1(s.x)} ${f1(s.y - s.ry)} Q${f1(s.x + s.rx)} ${f1(s.y - s.ry)} ${f1(s.x + s.rx)} ${f1(s.y + s.ry * 0.5)} Z`} fill={body} />
            {/* light on the top edge (front stones are backlit by the flames) */}
            <path d={`M${f1(s.x - s.rx * 0.8)} ${f1(s.y - s.ry * 0.35)} Q${f1(s.x)} ${f1(s.y - s.ry * 1.1)} ${f1(s.x + s.rx * 0.8)} ${f1(s.y - s.ry * 0.35)}`} stroke={rim} strokeWidth={2} fill="none" opacity={0.35 + 0.6 * l} />
            {ks > 0.03 && <path d={`M${f1(s.x - s.rx * 0.9)} ${f1(s.y - s.ry * 0.25)} Q${f1(s.x)} ${f1(s.y - s.ry - 7 * ks)} ${f1(s.x + s.rx * 0.9)} ${f1(s.y - s.ry * 0.25)} Q${f1(s.x)} ${f1(s.y - s.ry * 0.6)} ${f1(s.x - s.rx * 0.9)} ${f1(s.y - s.ry * 0.25)} Z`} fill={SNOW} opacity={ks} />}
          </g>
        );
      })}
    </g>
  );
};

// snow on the floor (masked out by the melt circle in the slow lane)
const FloorSnow: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const sn = snowAt(t);
  if (sn < 0.01) return null;
  const R = meltR(lane, t), id = `fmw-melt-${lane}`;
  const L = litAt(lane, t, FIRE.x, GROUND_Y);
  let top = `M0 ${LANE_H} L0 ${HORIZON + 2}`;
  for (let x = 0; x <= 1080; x += 20) top += ` L${x} ${f1(HORIZON + 2 - sn * (3 + 3 * noise1(x / 70, 6)))}`;
  top += ` L1080 ${LANE_H} Z`;
  return (
    <g>
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="1080" height={LANE_H}>
          <rect x={0} y={0} width={1080} height={LANE_H} fill="#fff" />
          {R > 1 && (
            <>
              <radialGradient id={`${id}-g`} cx={FIRE.x} cy={GROUND_Y + 6} r={R} gradientUnits="userSpaceOnUse" gradientTransform={`translate(${FIRE.x} ${GROUND_Y + 6}) scale(1 0.2) translate(${-FIRE.x} ${-(GROUND_Y + 6)})`}>
                <stop offset="0" stopColor="#000" stopOpacity={1} /><stop offset="0.8" stopColor="#000" stopOpacity={1} /><stop offset="1" stopColor="#000" stopOpacity={0} />
              </radialGradient>
              <ellipse cx={FIRE.x} cy={GROUND_Y + 6} rx={R} ry={R * 0.2} fill={`url(#${id}-g)`} />
            </>
          )}
        </mask>
        <linearGradient id={`fmw-snowg-${lane}`} x1="0" y1={HORIZON} x2="0" y2={LANE_H} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#b9c4d1" /><stop offset="0.35" stopColor="#8794a4" /><stop offset="1" stopColor="#4a5563" />
        </linearGradient>
      </defs>
      <g mask={`url(#${id})`} opacity={0.92 * sn}>
        <path d={top} fill={`url(#fmw-snowg-${lane})`} />
        {/* wind-blown streaks across the snow */}
        {Array.from({ length: 7 }, (_, i) => {
          const y = HORIZON + 12 + hash(i * 2.7) * 90, w = 90 + hash(i * 4.4) * 160;
          const x = ((hash(i * 6.1) * 1400 + t * (14 + 8 * hash(i))) % 1400) - 200;
          return <rect key={i} x={x} y={y} width={w} height={2} rx={1} fill="#eef3f8" opacity={0.35 * coldAt(t)} />;
        })}
      </g>
      {/* the melted edge glows warm */}
      {R > 1 && <ellipse cx={FIRE.x} cy={GROUND_Y + 6} rx={R * 0.9} ry={R * 0.18} fill="none" stroke="#ffb46a" strokeWidth={6} opacity={0.3 * L * sn} filter="url(#fmw-blur8)" />}
    </g>
  );
};

// ---------------------------------------------------------------- spring tufts (slow lane)
const TUFTS = [
  { x: 228, s: 1.0 }, { x: 258, s: 0.75 }, { x: 572, s: 0.9 }, { x: 742, s: 0.8 }, { x: 958, s: 0.85 }, { x: 982, s: 0.6 }, { x: 150, s: 0.7 }, { x: 1010, s: 0.7 },
];
const FLOWERS = [{ x: 750, h: 22, c: "#f4efe2" }, { x: 242, h: 18, c: "#ffd86b" }];
const Spring: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const g = springAt(lane, t);
  if (g < 0.01) return null;
  return (
    <g>
      {TUFTS.map((tf, i) => {
        const l = litAt(lane, t, tf.x, GROUND_Y - 10);
        const col = mix("#2f4a23", "#9bbf4a", 0.25 + 0.75 * l);
        const gi = sm((g - i * 0.05) / 0.7);
        const sway = 2 * noise1(t * 0.05 + i, 11);
        return (
          <g key={i}>
            {Array.from({ length: 6 }, (_, k) => {
              const dx = (k - 2.5) * 3.2 * tf.s, h = (12 + hash(i * 9 + k) * 10) * tf.s * gi;
              const lean = (k - 2.5) * 2.2 + sway;
              return <path key={k} d={`M${f1(tf.x + dx)} ${GROUND_Y + 2} Q${f1(tf.x + dx + lean * 0.4)} ${f1(GROUND_Y - h * 0.6)} ${f1(tf.x + dx + lean)} ${f1(GROUND_Y - h)}`} stroke={col} strokeWidth={1.8} strokeLinecap="round" fill="none" />;
            })}
          </g>
        );
      })}
      {FLOWERS.map((fl, i) => {
        const gi = sm((g - 0.35 - i * 0.12) / 0.5);
        if (gi < 0.02) return null;
        const l = litAt(lane, t, fl.x, GROUND_Y - fl.h);
        const top = GROUND_Y - fl.h * gi;
        return (
          <g key={i}>
            <path d={`M${fl.x} ${GROUND_Y + 2} Q${fl.x - 2} ${f1((GROUND_Y + top) / 2)} ${fl.x + 1} ${f1(top)}`} stroke={mix("#3a5a2a", "#8fb24a", l)} strokeWidth={1.4} fill="none" />
            {[0, 1, 2, 3, 4].map((p) => <circle key={p} cx={fl.x + 1 + Math.cos(p * 1.2566) * 2.8 * gi} cy={top + Math.sin(p * 1.2566) * 2.8 * gi} r={2.1 * gi} fill={mix(fl.c, "#ffc38a", 0.4 * l)} />)}
            <circle cx={fl.x + 1} cy={top} r={1.4 * gi} fill="#e2a33a" />
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- exports
export const WorldBack: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const f = fire(lane, t), cold = coldAt(t);
  const L = litAt(lane, t, FIRE.x, FIRE.y - 60);
  return (
    <g>
      <rect width={1080} height={LANE_H} fill="url(#fmw-sky)" />
      <Stars lane={lane} t={t} />
      {/* faint warm haze behind the fire */}
      {f > 0.01 && <Glow id={`fmw-haze-${lane}`} cx={FIRE.x} cy={FIRE.y - 70} r={300 + 450 * f} sy={0.62} color="#8a3a10" a={0.55 * L} inner={1.2} />}
      <path d={treePath} fill={mix("#050506", "#1a0f08", 0.5 * L)} />
      <Floor lane={lane} t={t} />
      <FloorSnow lane={lane} t={t} />
      {cold > 0.01 && <rect width={1080} height={HORIZON} fill="url(#fmw-coldsky)" opacity={cold} />}
      <Log lane={lane} t={t} />
      <Stones lane={lane} t={t} front={false} />
    </g>
  );
};

export const WorldFront: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const cold = coldAt(t), sn = snowAt(t);
  const R = meltR(lane, t), fl = fire(lane, t);
  const gid = `fmw-coldg-${lane}`;
  // front snow drift lip (low, at the bottom edge of the lane)
  let drift = "";
  if (sn > 0.01) {
    const pts: string[] = [];
    for (let x = 0; x <= 1080; x += 15) {
      const keep = snowKeep(lane, t, x);
      const y = LANE_H - 6 - sn * keep * (60 + 10 * noise1(x / 60, 8) + 6 * noise1(x / 17, 12));
      pts.push(`${x} ${f1(y)}`);
    }
    drift = `M0 ${LANE_H} L${pts.join(" L")} L1080 ${LANE_H} Z`;
  }
  return (
    <g>
      <Stones lane={lane} t={t} front={true} />
      <Spring lane={lane} t={t} />
      {drift && <path d={drift} fill="#7f8b9a" opacity={0.95} />}
      {drift && <path d={drift} fill="none" stroke="#e6edf4" strokeWidth={2} opacity={0.6 * sn} />}
      {/* storm: the lane goes cold blue-grey, except inside the warm circle round a living fire */}
      {cold > 0.01 && (
        <g>
          <defs>
            <radialGradient id={gid} cx={FIRE.x} cy={FIRE.y - 60} r={Math.max(60, R * 1.15 + 120 * fl)} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#22303f" stopOpacity={R > 1 ? 0 : 0.24} />
              <stop offset="0.6" stopColor="#22303f" stopOpacity={R > 1 ? 0.04 : 0.24} />
              <stop offset="1" stopColor="#22303f" stopOpacity={0.24} />
            </radialGradient>
          </defs>
          <rect width={1080} height={LANE_H} fill={`url(#${gid})`} opacity={cold} />
        </g>
      )}
    </g>
  );
};
