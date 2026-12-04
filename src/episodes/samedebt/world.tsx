// SAME DEBT. TWO COUPLES.  WORLD layer (owned by the World agent).
// Lane stages + spotlights, ground/slope, the two small homes (RUN one crushed), the dotted dream house that becomes real,
// the BOULDER with its −$ number (grows with interest / loses chunks), +HOSPITAL BILL rock, rubble, dust, gold dust.
// Every component takes { lane, t } and draws in LANE-LOCAL coords (0..1080 x 0..800). The integrator wraps each lane in
// <g transform={`translate(0 ${LANES[lane].y0})`}><g clipPath="url(#sdw-lane-clip)"> ... </g></g> and renders <SDWorldDefs/> once.
//
// Suggested draw order per lane (see WORLD_DRAW_ORDER / <WorldLane>):
//   LaneStage → DreamHouse → Ground → FloorReflection(Home+Boulder) → Home → HospitalRock → Boulder → LoopRock
//   → [FIGURES] → Rubble → Effects → LaneFront → [HUD]
import React from "react";
import {
  LaneId, LANE_W, LANE_H, GROUND_Y, SLOPE_X0, SUMMIT, groundY, SLOPE_ANGLE, debtAt, rockR, rockX,
  INTEREST_POPS, PUSH_HITS, RED, GOLD, WARM, WHITE, SANS, fmtDebt, sm, DROP, FILM,
} from "./tl";

export type WP = { lane: LaneId; t: number };
export const WORLD_DRAW_ORDER = [
  "LaneStage", "DreamHouse", "Ground", "FloorReflection", "Home", "HospitalRock", "Boulder", "LoopRock",
  "FIGURES (motion agent)", "Rubble", "Effects", "LaneFront", "HUD (hud agent)",
] as const;

const BG = "#0b0b0e";
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const eOut = (u: number) => 1 - Math.pow(1 - cl(u), 3);
const f1 = (n: number) => (Math.round(n * 10) / 10).toString();
const laneCol = (lane: LaneId) => (lane === "run" ? RED : WARM);
const SLOPE_DEG = (-SLOPE_ANGLE * 180) / Math.PI;
const slopeDegAt = (x: number) => (x > SLOPE_X0 && x < SUMMIT.x ? SLOPE_DEG : 0);

// =====================================================================================================================
// ROCK STATE (shared with the motion agent)
// =====================================================================================================================
const HOSPITAL_FUSE = 380;
/** HOLD: debt reaches $0 at the crest (486); the rock keeps a small body, then CRUMBLES into gold dust. */
export const CREST_ZERO = 486;
export const CRUMBLE: [number, number] = [494, 504];
const R_FINAL = 100;
const ROCK_EVENTS: Record<LaneId, number[]> = { run: INTEREST_POPS.slice(), hold: PUSH_HITS.concat([HOSPITAL_FUSE]).sort((a, b) => a - b) };
const lastEv = (lane: LaneId, t: number) => { let e = -1e9; for (const f of ROCK_EVENTS[lane]) if (f <= t) e = f; return e; };

/** Visual rock radius: rockR(debtAt) plus a spring pulse on each growth (interest / hospital) and a quick settle on each chunk break. */
export function rockRadius(lane: LaneId, t: number): number {
  if (lane === "hold" && t >= CREST_ZERO) {
    const r0 = rockR(debtAt("hold", CREST_ZERO - 1));
    const r = lerp(r0, R_FINAL, 1 - Math.exp(-(t - CREST_ZERO) / 2));
    return r * (1 - sm(CRUMBLE[0], CRUMBLE[1], t));
  }
  const target = rockR(debtAt(lane, t));
  const e = lastEv(lane, t);
  if (e < -1e8) return target;
  const prev = rockR(debtAt(lane, e - 1));
  const k = t - e;
  const base = lerp(prev, target, 1 - Math.exp(-k / 2.2));
  if (target > prev) return base + target * 0.14 * Math.sin(k * 0.55) * Math.exp(-k / 5); // swell + overshoot
  return base - target * 0.03 * Math.sin(k * 0.8) * Math.exp(-k / 3);
}
/** centre + radius (no rotation; cheap). */
export function rockCenter(lane: LaneId, t: number) { const cx = rockX(lane, t), r = rockRadius(lane, t); return { cx, cy: groundY(cx) - r, r }; }
const rotMemo = new Map<string, number>();
/** rolling rotation in radians (accumulated path length / radius from frame -30). Positive = clockwise on screen. */
export function rockRot(lane: LaneId, t: number): number {
  const key = lane + ":" + t; const m = rotMemo.get(key); if (m !== undefined) return m;
  let a = 0, px = rockX(lane, -30), py = groundY(px);
  for (let s = -29; ; s++) {
    const ss = Math.min(s, t); const x = rockX(lane, ss), y = groundY(x);
    a += (Math.sign(x - px) * Math.hypot(x - px, y - py)) / Math.max(60, rockRadius(lane, ss)); px = x; py = y;
    if (ss >= t) break;
  }
  if (rotMemo.size > 5000) rotMemo.clear();
  rotMemo.set(key, a); return a;
}
export type RockState = { cx: number; cy: number; r: number; rot: number };
export function rockState(lane: LaneId, t: number): RockState { const c = rockCenter(lane, t); return { ...c, rot: rockRot(lane, t) }; }

// ---- contact helpers for the motion agent (lane-local coords). The silhouette is within ±3 % of r, so hands on the circle read as touching.
/** x of the rock's LEFT face at height y (where the pushers' hands / shoulder go). NaN if y is above/below the rock. */
export function rockLeftFaceX(lane: LaneId, t: number, y: number): number {
  const { cx, cy, r } = rockCenter(lane, t); const dy = y - cy;
  return Math.abs(dy) >= r ? NaN : cx - Math.sqrt(r * r - dy * dy);
}
/** point on the rock face at height y; side -1 = left (default), +1 = right. n = outward unit normal. */
export function rockFacePoint(lane: LaneId, t: number, y: number, side: -1 | 1 = -1) {
  const { cx, cy, r } = rockCenter(lane, t); const dy = cl(y - cy, -r + 0.01, r - 0.01);
  const x = cx + side * Math.sqrt(r * r - dy * dy);
  return { x, y: cy + dy, nx: (x - cx) / r, ny: dy / r };
}
/** point on the rock surface at a polar angle (radians, 0 = right, -PI/2 = top, PI = left). */
export function rockSurfaceAt(lane: LaneId, t: number, angle: number) { const { cx, cy, r } = rockCenter(lane, t); return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r }; }
/** where the HOLD pushers' heels are while they skid (18–45) — Effects draws the furrows/dust here unless `heels` is passed. */
export const holdHeelX = (t: number) => { const f = rockLeftFaceX("hold", cl(t, 18, 45), 625); return [f - 42, f - 78]; };
/** number shown on the rock: counts between debt steps over 10 frames. */
export function rockNumber(lane: LaneId, t: number): number {
  const d = debtAt(lane, t), e = lastEv(lane, t); if (e < -1e8) return d;
  const prev = debtAt(lane, e - 1); const u = e >= CREST_ZERO ? cl((t - e) / 4) : eOut((t - e) / 10); return u >= 1 ? d : Math.round(lerp(prev, d, u) / 100) * 100;
}

// ---- HOME geometry: two-storey family home at the foot (walls x 112–290, floor line y 574, eave y 460, roof peak y 300)
const HW = { l: 112, r: 290, base: GROUND_Y, mid: 574, top: 452, eL: 96, eR: 306, eY: 460, px: 201, py: 300 };
/** RUN lane: frame the rolling rock crushes the house (it reaches the walls; the eave is grazed ~4 f earlier behind the rock). NOT B.homeHit=62. */
export const RUN_HOME_HIT = 35;

// =====================================================================================================================
// DEFS
// =====================================================================================================================
const lg = (id: string, stops: [number, string, number][], v = true) => (
  <linearGradient id={id} x1="0" y1="0" x2={v ? "0" : "1"} y2={v ? "1" : "0"}>{stops.map(([o, c, a], i) => <stop key={i} offset={o} stopColor={c} stopOpacity={a} />)}</linearGradient>
);
const rg = (id: string, stops: [number, string, number][]) => (
  <radialGradient id={id}>{stops.map(([o, c, a], i) => <stop key={i} offset={o} stopColor={c} stopOpacity={a} />)}</radialGradient>
);
export const SDWorldDefs: React.FC = () => (
  <defs>
    <clipPath id="sdw-lane-clip"><rect x={0} y={0} width={LANE_W} height={LANE_H} /></clipPath>
    {lg("sdw-cone-run", [[0, RED, 0.5], [0.45, RED, 0.16], [1, RED, 0.03]])}
    {lg("sdw-cone-hold", [[0, WARM, 0.46], [0.45, WARM, 0.15], [1, WARM, 0.03]])}
    {lg("sdw-cone-gold", [[0, GOLD, 0.5], [0.45, GOLD, 0.18], [1, GOLD, 0.04]])}
    {rg("sdw-haze-run", [[0, RED, 0.16], [1, RED, 0]])}
    {rg("sdw-haze-hold", [[0, WARM, 0.15], [1, WARM, 0]])}
    {rg("sdw-pool-run", [[0, RED, 0.5], [0.5, RED, 0.16], [1, RED, 0]])}
    {rg("sdw-pool-hold", [[0, WARM, 0.5], [0.5, WARM, 0.16], [1, WARM, 0]])}
    {lg("sdw-mass", [[0, "#1a1a20", 1], [0.5, "#121216", 1], [1, "#0b0b0e", 1]])}
    {rg("sdw-dust-run", [[0, "#d6c3bf", 0.55], [0.6, "#a8908c", 0.22], [1, "#a8908c", 0]])}
    {rg("sdw-dust-hold", [[0, "#e2cfae", 0.55], [0.6, "#b59f7e", 0.22], [1, "#b59f7e", 0]])}
    {rg("sdw-dust-gold", [[0, "#fff1c4", 0.9], [0.5, GOLD, 0.35], [1, GOLD, 0]])}
    {rg("sdw-shadow", [[0, "#000", 0.75], [1, "#000", 0]])}
    {rg("sdw-win", [[0, "#ffc46b", 0.55], [1, "#ffc46b", 0]])}
    {rg("sdw-halo", [[0, GOLD, 0.5], [0.5, "#ffb347", 0.16], [1, "#ffb347", 0]])}
    {rg("sdw-golddot", [[0, "#fffbe8", 1], [0.35, GOLD, 0.8], [1, GOLD, 0]])}
    <radialGradient id="sdw-vig" cx="0.5" cy="0.45" r="0.75"><stop offset="0.55" stopColor={BG} stopOpacity={0} /><stop offset="1" stopColor={BG} stopOpacity={0.8} /></radialGradient>
    {lg("sdw-wall", [[0, "#36302a", 1], [1, "#1a1714", 1]])}
    {lg("sdw-roof", [[0, "#2a2623", 1], [1, "#141210", 1]])}
    {lg("sdw-dreamwall", [[0, "#6a5236", 1], [1, "#30251a", 1]])}
    {lg("sdw-glass", [[0, "#fff0c0", 1], [1, "#ffae45", 1]])}
    {lg("sdw-door", [[0, "#463324", 1], [1, "#2a1e15", 1]])}
    {lg("sdw-refl-fade", [[0, "#fff", 1], [1, "#fff", 0]])}
    <mask id="sdw-refl-mask" maskUnits="userSpaceOnUse" x={0} y={GROUND_Y} width={LANE_W} height={LANE_H - GROUND_Y}>
      <rect x={0} y={GROUND_Y + 6} width={SLOPE_X0} height={LANE_H - GROUND_Y} fill="url(#sdw-refl-fade)" />
    </mask>
    <filter id="sdw-glow" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="7" /></filter>
    <filter id="sdw-glow-s" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="3" /></filter>
  </defs>
);

// =====================================================================================================================
// STAGE + SPOTLIGHT
// =====================================================================================================================
/** spotlight per lane: centre x, top width, bottom width, intensity, gold mix (HOLD after the drop). RUN dims + tightens on the drop. */
export function spot(lane: LaneId, t: number) {
  if (lane === "run") { const u = sm(DROP, DROP + 24, t); return { x: lerp(470, 300, u), w0: lerp(170, 110, u), w1: lerp(1250, 600, u), a: lerp(1, 0.5, u), gold: 0 }; }
  const u = sm(DROP, DROP + 30, t); return { x: lerp(520, 700, u), w0: lerp(170, 210, u), w1: lerp(1250, 1450, u), a: lerp(1, 1.2, u), gold: u };
}
export const LaneStage: React.FC<WP> = ({ lane, t }) => {
  const s = spot(lane, t);
  const cone = (w0: number, w1: number, op: number, grad: string, k: string) => (
    <polygon key={k} points={`${f1(s.x - w0 / 2)},-30 ${f1(s.x + w0 / 2)},-30 ${f1(s.x + w1 / 2)},${LANE_H} ${f1(s.x - w1 / 2)},${LANE_H}`} fill={`url(#${grad})`} opacity={op} />
  );
  const cones = (grad: string, a: number) => [cone(s.w0, s.w1, 0.5 * a, grad, grad + "a"), cone(s.w0 * 0.75, s.w1 * 0.72, 0.5 * a, grad, grad + "b"), cone(s.w0 * 0.5, s.w1 * 0.45, 0.55 * a, grad, grad + "c")];
  return (
    <g>
      <rect x={0} y={0} width={LANE_W} height={LANE_H} fill={BG} />
      <ellipse cx={s.x} cy={360} rx={660} ry={540} fill={`url(#sdw-haze-${lane})`} opacity={s.a} />
      {cones(`sdw-cone-${lane}`, s.a * (1 - s.gold))}
      {s.gold > 0 && cones("sdw-cone-gold", s.a * s.gold)}
      {/* the lamp */}
      <ellipse cx={s.x} cy={-4} rx={s.w0 * 0.42} ry={14} fill={lane === "run" ? "#ffb3ad" : "#fff0cc"} opacity={0.85 * cl(s.a)} />
      <ellipse cx={s.x} cy={-4} rx={s.w0 * 0.9} ry={34} fill={`url(#sdw-pool-${lane})`} opacity={0.9 * cl(s.a)} />
    </g>
  );
};
/** vignette + thin coloured panel edges (DEMIC stacked panels). Draw after figures, before HUD. */
export const LaneFront: React.FC<WP> = ({ lane, t }) => {
  const col = laneCol(lane), s = spot(lane, t);
  return (
    <g>
      <rect x={0} y={0} width={LANE_W} height={LANE_H} fill="url(#sdw-vig)" />
      <rect x={1} y={1} width={LANE_W - 2} height={LANE_H - 2} fill="none" stroke="#ffffff" strokeOpacity={0.07} strokeWidth={2} />
      <line x1={0} y1={1} x2={LANE_W} y2={1} stroke={col} strokeOpacity={0.35 * cl(s.a)} strokeWidth={2} />
      <line x1={0} y1={LANE_H - 1} x2={LANE_W} y2={LANE_H - 1} stroke={col} strokeOpacity={0.2 * cl(s.a)} strokeWidth={2} />
    </g>
  );
};

// =====================================================================================================================
// GROUND
// =====================================================================================================================
const GL: [number, number][] = [[-20, GROUND_Y], [SLOPE_X0, GROUND_Y], [SUMMIT.x, SUMMIT.y], [LANE_W + 20, SUMMIT.y]];
/** the ground line pushed d px down into the hill */
const offLine = (d: number): [number, number][] => GL.map((p) => [p[0], p[1] + d] as [number, number]);
const pl = (pts: [number, number][]) => pts.map((p) => `${f1(p[0])},${f1(p[1])}`).join(" ");
export const Ground: React.FC<WP> = ({ lane, t }) => {
  const s = spot(lane, t), col = laneCol(lane), id = `sdw-edge-${lane}`;
  const lip = offLine(12);
  const massPts: [number, number][] = [...GL, [LANE_W + 20, LANE_H + 10], [-20, LANE_H + 10]];
  const facePts: [number, number][] = [...GL, ...lip.slice().reverse()];
  const poolA = (x: number) => cl(1 - Math.abs(x - s.x) / (s.w1 * 0.6)) * cl(s.a, 0, 1.2);
  return (
    <g>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={s.x - s.w1 * 0.6} y1={0} x2={s.x + s.w1 * 0.6} y2={0}>
          <stop offset={0} stopColor={col} stopOpacity={0.05} /><stop offset={0.5} stopColor={s.gold > 0.5 ? GOLD : col} stopOpacity={0.95 * cl(s.a)} /><stop offset={1} stopColor={col} stopOpacity={0.05} />
        </linearGradient>
      </defs>
      <polygon points={pl(massPts)} fill="url(#sdw-mass)" />
      {/* faint strata on the hill face */}
      {[70, 150, 250].map((d, i) => <polyline key={i} points={pl(offLine(d))} fill="none" stroke="#ffffff" strokeOpacity={0.03} strokeWidth={2} />)}
      {/* glossy sheen under the lip */}
      {[18, 28, 42].map((d, i) => <polyline key={"g" + i} points={pl(offLine(d))} fill="none" stroke={`url(#${id})`} strokeOpacity={[0.12, 0.07, 0.035][i]} strokeWidth={10} />)}
      {/* top face (3D edge) */}
      <polygon points={pl(facePts)} fill="#24242b" />
      <polygon points={pl(facePts)} fill={`url(#${id})`} opacity={0.28} />
      {/* light pools on the ground */}
      <ellipse cx={230} cy={GROUND_Y + 5} rx={330} ry={22} fill={`url(#sdw-pool-${lane})`} opacity={0.8 * poolA(230)} />
      <ellipse cx={0} cy={0} rx={340} ry={20} fill={`url(#sdw-pool-${lane})`} opacity={0.8 * poolA(670)} transform={`translate(670 ${f1(groundY(670) + 5)}) rotate(${f1(SLOPE_DEG)})`} />
      {/* lit edge line */}
      <polyline points={pl(GL)} fill="none" stroke={`url(#${id})`} strokeWidth={3} strokeLinejoin="round" />
      <polyline points={pl(lip)} fill="none" stroke="#000" strokeOpacity={0.5} strokeWidth={1.5} />
    </g>
  );
};
/** glossy-floor reflection of whatever is passed (e.g. <Home/><Boulder/>), mirrored on the flat floor (x < 380), fading down. */
export const FloorReflection: React.FC<{ children?: React.ReactNode; opacity?: number }> = ({ children, opacity = 0.16 }) => (
  <g mask="url(#sdw-refl-mask)" opacity={opacity}>
    <g transform={`translate(0 ${2 * GROUND_Y + 12}) scale(1 -1)`}>{children}</g>
  </g>
);

// =====================================================================================================================
// ROCK DRAWING
// =====================================================================================================================
type V2 = [number, number];
type RockShape = { pts: V2[]; cracks: V2[][]; facets: { pts: V2[]; light: number }[]; specks: [number, number, number, number][] };
function makeRock(seed: number): RockShape {
  const h = (i: number) => hash(seed * 97.3 + i * 1.71);
  const N = 64, ph = [h(1), h(2), h(3), h(4)].map((v) => v * 6.283);
  const Rf = (a: number) => 1 + 0.03 * Math.sin(3 * a + ph[0]) + 0.02 * Math.sin(5 * a + ph[1]) + 0.012 * Math.sin(9 * a + ph[2]) + 0.006 * Math.sin(17 * a + ph[3]);
  const pts: V2[] = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; const R = Rf(a) + (h(10 + i) - 0.5) * 0.012; pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
  const cracks: V2[][] = [];
  for (let j = 0; j < 6; j++) {
    let a = h(50 + j) * 6.283, rr = 0.97; const c: V2[] = [[Math.cos(a) * rr, Math.sin(a) * rr]];
    const n = 3 + Math.floor(h(60 + j) * 3);
    for (let k = 0; k < n; k++) { rr -= 0.1 + h(70 + j * 7 + k) * 0.12; a += (h(80 + j * 7 + k) - 0.5) * 0.7; c.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    cracks.push(c);
    if (h(90 + j) > 0.5) { const m = c[1]; const b = a + 1.2 * (h(95 + j) - 0.5) * 2; cracks.push([m, [m[0] + Math.cos(b) * 0.18, m[1] + Math.sin(b) * 0.18]]); }
  }
  const facets: { pts: V2[]; light: number }[] = [];
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * 6.283 + h(120 + j) * 0.6, w = 0.6 + h(130 + j) * 0.5, ri = 0.35 + h(140 + j) * 0.25;
    facets.push({ pts: [[Math.cos(a) * 0.96, Math.sin(a) * 0.96], [Math.cos(a + w) * 0.96, Math.sin(a + w) * 0.96], [Math.cos(a + w * 0.5) * ri, Math.sin(a + w * 0.5) * ri]], light: h(150 + j) > 0.5 ? 1 : -1 });
  }
  const specks: [number, number, number, number][] = [];
  for (let j = 0; j < 46; j++) { const a = h(200 + j) * 6.283, rr = Math.sqrt(h(260 + j)) * 0.9; specks.push([Math.cos(a) * rr, Math.sin(a) * rr, 0.006 + h(320 + j) * 0.014, h(380 + j) > 0.45 ? 1 : 0]); }
  return { pts, cracks, facets, specks };
}
const ROCKS: Record<string, RockShape> = { run: makeRock(3), hold: makeRock(11), hosp: makeRock(23) };

type RockBodyP = { id: string; shape: RockShape; cx: number; cy: number; r: number; rot: number; col: string; lit: number; crackGlow?: number; tint?: string };
/** a real-looking boulder: irregular silhouette, stone gradient lit from above, facets, specks, cracks, coloured rim light. */
export const RockBody: React.FC<RockBodyP> = ({ id, shape, cx, cy, r, rot, col, lit, crackGlow = 0, tint }) => {
  if (r < 1) return null;
  const c = Math.cos(rot), s = Math.sin(rot);
  const X = (p: V2) => cx + (p[0] * c - p[1] * s) * r, Y = (p: V2) => cy + (p[0] * s + p[1] * c) * r;
  const P = (p: V2) => `${f1(X(p))},${f1(Y(p))}`;
  const d = "M" + shape.pts.map(P).join("L") + "Z";
  const cw = Math.max(1.6, r * 0.017);
  return (
    <g>
      <defs>
        <radialGradient id={id + "b"} gradientUnits="userSpaceOnUse" cx={cx - r * 0.12} cy={cy - r * 0.55} r={r * 1.55}>
          <stop offset={0} stopColor={tint ?? "#77706a"} /><stop offset={0.32} stopColor="#3e3934" /><stop offset={0.7} stopColor="#1c1a18" /><stop offset={1} stopColor="#0c0b0a" />
        </radialGradient>
        <linearGradient id={id + "l"} gradientUnits="userSpaceOnUse" x1={0} y1={cy - r} x2={0} y2={cy - r * 0.05}>
          <stop offset={0} stopColor={col} stopOpacity={0.5 * lit} /><stop offset={1} stopColor={col} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={id + "r"} gradientUnits="userSpaceOnUse" x1={0} y1={cy - r} x2={0} y2={cy + r * 0.15}>
          <stop offset={0} stopColor={col} stopOpacity={Math.min(1, lit)} /><stop offset={0.55} stopColor={col} stopOpacity={0.35 * lit} /><stop offset={1} stopColor={col} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={id + "o"} gradientUnits="userSpaceOnUse" x1={0} y1={cy + r * 0.1} x2={0} y2={cy + r}>
          <stop offset={0} stopColor="#000" stopOpacity={0} /><stop offset={1} stopColor="#000" stopOpacity={0.6} />
        </linearGradient>
      </defs>
      <path d={d} fill={`url(#${id}b)`} />
      {shape.facets.map((f, i) => <polygon key={"f" + i} points={f.pts.map(P).join(" ")} fill={f.light > 0 ? "#ffffff" : "#000000"} opacity={f.light > 0 ? 0.045 : 0.12} />)}
      {shape.specks.map((p, i) => <circle key={"s" + i} cx={f1(X([p[0], p[1]]))} cy={f1(Y([p[0], p[1]]))} r={f1(p[2] * r)} fill={p[3] ? "#8d857b" : "#050505"} opacity={p[3] ? 0.35 : 0.5} />)}
      {shape.cracks.map((k, i) => {
        const pts = k.map(P).join(" ");
        return (
          <g key={"c" + i}>
            <polyline points={k.map((p) => `${f1(X(p) + 0.8)},${f1(Y(p) + 1.6)}`).join(" ")} fill="none" stroke="#9a9186" strokeOpacity={0.28} strokeWidth={cw * 0.7} strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={pts} fill="none" stroke="#050505" strokeWidth={cw} strokeLinecap="round" strokeLinejoin="round" />
            {crackGlow > 0 && <polyline points={pts} fill="none" stroke={GOLD} strokeOpacity={crackGlow} strokeWidth={cw * 1.6} strokeLinecap="round" strokeLinejoin="round" />}
            {crackGlow > 0 && <polyline points={pts} fill="none" stroke={GOLD} strokeOpacity={crackGlow * 0.8} strokeWidth={cw * 6} filter="url(#sdw-glow-s)" />}
          </g>
        );
      })}
      <path d={d} fill={`url(#${id}l)`} />
      <path d={d} fill={`url(#${id}o)`} />
      <path d={d} fill="none" stroke={`url(#${id}r)`} strokeWidth={Math.max(3, r * 0.03)} strokeLinejoin="round" />
    </g>
  );
};
/** soft contact shadow under a rock (follows the slope). */
const RockShadow: React.FC<{ cx: number; r: number; op?: number }> = ({ cx, r, op = 1 }) => (
  r < 1 ? null : <ellipse cx={0} cy={0} rx={r * 1.05} ry={r * 0.13} fill="url(#sdw-shadow)" opacity={0.9 * op} transform={`translate(${f1(cx)} ${f1(groundY(cx) + 2)}) rotate(${f1(slopeDegAt(cx))})`} />
);
const estW = (s: string) => { let w = 0; for (const ch of s) w += ch === "," ? 0.28 : ch === "−" ? 0.62 : 0.58; return w; };
/** the BIG upright number on the rock face. */
export const RockNumber: React.FC<{ x: number; y: number; r: number; value: number; op?: number; scale?: number }> = ({ x, y, r, value, op = 1, scale = 1 }) => {
  const txt = fmtDebt(value), gold = value >= 0;
  const fs = (gold ? 96 : cl(r * 0.46, 66, 86)) * scale;
  const nat = fs * estW(txt), maxW = Math.max(1.84 * r, 2.1 * Math.min(r, 130));
  const tl = !gold && nat > maxW ? maxW : undefined;
  const col = gold ? GOLD : RED;
  const common = { x: f1(x), y: f1(y + fs * 0.35), textAnchor: "middle" as const, fontFamily: SANS, fontWeight: 900, fontSize: f1(fs), letterSpacing: -1, textLength: tl ? f1(tl) : undefined, lengthAdjust: tl ? ("spacingAndGlyphs" as const) : undefined };
  return (
    <g opacity={op}>
      <text {...common} fill={col} opacity={0.85} filter="url(#sdw-glow)">{txt}</text>
      <text {...common} fill={col} stroke={gold ? "#2a1a00" : "#160405"} strokeWidth={fs * 0.075} strokeLinejoin="round" paintOrder="stroke">{txt}</text>
    </g>
  );
};

// =====================================================================================================================
// BOULDER (main) + HOSPITAL ROCK + LOOP ROCK
// =====================================================================================================================
export const Boulder: React.FC<WP & { showNumber?: boolean }> = ({ lane, t, showNumber = true }) => {
  const st = rockState(lane, t), s = spot(lane, t), col = lane === "hold" && t >= CREST_ZERO ? GOLD : laneCol(lane);
  const crackGlow = lane === "hold" ? sm(CREST_ZERO - 2, CREST_ZERO + 6, t) : 0;
  const value = rockNumber(lane, t);
  // number: on the rock; HOLD after the crumble the gold $0 floats up and fades
  let nx = st.cx, ny = st.cy - st.r * 0.04, nop = 1, nsc = 1;
  if (lane === "hold" && t >= CRUMBLE[0]) {
    const c0 = rockCenter("hold", CRUMBLE[0] - 0.01);
    const k = t - CRUMBLE[0], u = eOut(k / 22); nx = lerp(c0.cx, DW.eL - 110, u); ny = lerp(c0.cy, 120, u); nop = 1 - sm(526, 548, t); nsc = 1 + 0.12 * Math.sin(Math.min(k, 8) * 0.39);
  }
  if (lane === "hold" && t >= CREST_ZERO && t < CREST_ZERO + 8) nsc = 1 + 0.18 * Math.sin(((t - CREST_ZERO) / 8) * Math.PI);
  return (
    <g>
      <RockShadow cx={st.cx} r={st.r} />
      <RockBody id={`sdw-rk-${lane}`} shape={ROCKS[lane]} cx={st.cx} cy={st.cy} r={st.r} rot={st.rot} col={col} lit={cl(s.a, 0.35, 1.15)} crackGlow={crackGlow}
        tint={lane === "hold" && crackGlow > 0 ? "#8a7a5c" : undefined} />
      {showNumber && <RockNumber x={nx} y={ny} r={Math.max(st.r, 110)} value={value} op={nop} scale={nsc} />}
    </g>
  );
};

const HOSP_R = 72, HOSP_T0 = 362, HOSP_X0 = 1170;
const HOSP_CONTACT_X = (() => {
  const mx = rockX("hold", HOSPITAL_FUSE), mr = rockR(debtAt("hold", HOSPITAL_FUSE - 1)), my = groundY(mx) - mr;
  let a = mx, b = HOSP_X0;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; const d = Math.hypot(m - mx, groundY(m) - HOSP_R - my); if (d < mr + HOSP_R * 0.92) a = m; else b = m; }
  return b;
})();
/** HOLD only: the +HOSPITAL BILL rock — rolls from beyond the summit 362→380, fuses into the main rock 380–388. null when not visible. */
export function hospitalState(t: number) {
  if (t < HOSP_T0 || t > HOSPITAL_FUSE + 9) return null;
  if (t <= HOSPITAL_FUSE) {
    const u = cl((t - HOSP_T0) / (HOSPITAL_FUSE - HOSP_T0)); const x = lerp(HOSP_X0, HOSP_CONTACT_X, Math.pow(u, 1.6));
    return { cx: x, cy: groundY(x) - HOSP_R, r: HOSP_R, rot: (x - HOSP_X0) / HOSP_R, fuse: 0 };
  }
  const k = cl((t - HOSPITAL_FUSE) / 8); const m = rockCenter("hold", t);
  const c0x = HOSP_CONTACT_X + (m.cx - rockX("hold", HOSPITAL_FUSE)), c0y = groundY(HOSP_CONTACT_X) - HOSP_R + (m.cy - (groundY(rockX("hold", HOSPITAL_FUSE)) - rockR(debtAt("hold", HOSPITAL_FUSE - 1))));
  const e = k * k;
  return { cx: lerp(c0x, m.cx + m.r * 0.35, e), cy: lerp(c0y, m.cy - m.r * 0.1, e), r: HOSP_R * (1 - 0.75 * e), rot: (HOSP_CONTACT_X - HOSP_X0) / HOSP_R - k * 0.3, fuse: k };
}
export const HOSPITAL_TAG = "+HOSPITAL BILL";
/** HOLD only. `showTag` draws the red "+HOSPITAL BILL" tag riding above the rock (fades after the fuse). */
export const HospitalRock: React.FC<WP & { showTag?: boolean }> = ({ lane, t, showTag = true }) => {
  if (lane !== "hold") return null;
  const h = hospitalState(t); const tagOn = t >= HOSP_T0 - 2 && t < 410;
  if (!h && !tagOn) return null;
  // tag position: above the small rock, then above the main rock, rising + fading after the fuse
  let tx: number, ty: number, top = 1, tsc = 1;
  if (h && h.fuse === 0) { tx = h.cx; ty = h.cy - h.r - 26; tsc = 0.7 + 0.3 * eOut((t - HOSP_T0) / 6); }
  else { const m = rockCenter("hold", t); const k = (t - HOSPITAL_FUSE) / 30; tx = m.cx + 40; ty = m.cy - m.r - 30 - 30 * eOut(k); top = 1 - sm(395, 410, t); tsc = 1 + 0.12 * Math.sin(cl(k * 4) * Math.PI); }
  tx = Math.min(tx, LANE_W - 222);
  return (
    <g>
      {h && <RockShadow cx={h.cx} r={h.r} op={1 - h.fuse} />}
      {h && (
        <g opacity={1 - h.fuse * 0.6}>
          <RockBody id="sdw-rk-hosp" shape={ROCKS.hosp} cx={h.cx} cy={h.cy} r={h.r} rot={h.rot} col={WARM} lit={1} />
          {/* red cross mark so the chunk reads as medical even before the tag is read */}
          <g transform={`translate(${f1(h.cx)} ${f1(h.cy)}) scale(${f1(h.r / HOSP_R)})`} opacity={1 - h.fuse}>
            <rect x={-9} y={-28} width={18} height={56} rx={3} fill={RED} />
            <rect x={-28} y={-9} width={56} height={18} rx={3} fill={RED} />
          </g>
        </g>
      )}
      {showTag && tagOn && (
        <g transform={`translate(${f1(tx)} ${f1(ty)}) scale(${f1(tsc)})`} opacity={top}>
          <text x={0} y={0} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={50} fill={RED} filter="url(#sdw-glow)" opacity={0.8}>{HOSPITAL_TAG}</text>
          <text x={0} y={0} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={50} fill={RED} stroke="#160405" strokeWidth={4} paintOrder="stroke">{HOSPITAL_TAG}</text>
        </g>
      )}
    </g>
  );
};

/** ending loop (556–600): a fresh −$40,000 rock drops onto the slope at 570 and starts rolling, matching frame 0 exactly at 600. */
export const LOOP_T0 = 556, LOOP_LAND = 570;
export function loopRockState(lane: LaneId, t: number): RockState | null {
  if (t < LOOP_T0) return null;
  const r = rockR(-40000);
  if (t < LOOP_LAND) { const x = rockX(lane, -30), u = (t - LOOP_T0) / (LOOP_LAND - LOOP_T0); return { cx: x, cy: groundY(x) - r - (1 - u * u) * 760, r, rot: 0 }; }
  const tt = t - FILM; const x = rockX(lane, tt); return { cx: x, cy: groundY(x) - r, r, rot: rockRot(lane, tt) };
}
export const LoopRock: React.FC<WP> = ({ lane, t }) => {
  const st = loopRockState(lane, t); if (!st) return null;
  const land = sm(LOOP_LAND - 6, LOOP_LAND, t);
  return (
    <g>
      <RockShadow cx={st.cx} r={st.r} op={land} />
      <RockBody id={`sdw-rk-loop-${lane}`} shape={ROCKS[lane]} cx={st.cx} cy={st.cy} r={st.r} rot={st.rot} col={laneCol(lane)} lit={1} />
      <RockNumber x={st.cx} y={st.cy - st.r * 0.04} r={st.r} value={-40000} />
    </g>
  );
};

// =====================================================================================================================
// HOME (two-storey family home at the foot) — RUN: crushed from RUN_HOME_HIT; floors pancake, pieces end as a rubble heap
// =====================================================================================================================
type PieceKind = "roofL" | "roofR" | "chim" | "plank" | "beam" | "door" | "win" | "attic";
type Piece = { kind: PieceKind; i?: number; w?: readonly number[]; pts: V2[]; end: [number, number, number]; delay: number; dur: number; front?: boolean; pancake?: boolean };
const PW = (HW.r - HW.l) / 5;
const rectPts = (x0: number, y0: number, x1: number, y1: number): V2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const plankPts = (i: number, y0: number, y1: number): V2[] => rectPts(HW.l + i * PW, y0, HW.l + (i + 1) * PW, y1);
const DOOR = [184, 624, 220, HW.base] as const;
const WIN = { gL: [128, 600, 164, 640], gR: [240, 600, 276, 640], uL: [128, 482, 164, 524], uC: [184, 482, 220, 524], uR: [240, 482, 276, 524] } as const;
const ATTIC = { x: HW.px, y: 402, r: 15 };
const roofRY = (x: number) => HW.py + ((x - HW.px) * (HW.eY - HW.py)) / (HW.eR - HW.px);
const CHIM = [246, 324, 268, roofRY(268) + 6] as const;
const LIE = HW.base - PW / 2 - 1; // centre y of a plank lying flat on the ground
const PIECES: Piece[] = [
  { kind: "chim", pts: rectPts(CHIM[0], CHIM[1], CHIM[2], CHIM[3]), end: [22, 688, 90], delay: 6, dur: 26 },
  // ground floor: knocked out right-to-left by the rock
  { kind: "plank", i: 4, pts: plankPts(4, HW.mid, HW.base), end: [234, LIE, 88], delay: 0, dur: 14 },
  { kind: "plank", i: 3, pts: plankPts(3, HW.mid, HW.base), end: [192, LIE, -86], delay: 3, dur: 18 },
  { kind: "plank", i: 2, pts: plankPts(2, HW.mid, HW.base), end: [150, LIE, 92], delay: 8, dur: 22 },
  { kind: "plank", i: 1, pts: plankPts(1, HW.mid, HW.base), end: [100, LIE, -90], delay: 12, dur: 24 },
  { kind: "plank", i: 0, pts: plankPts(0, HW.mid, HW.base), end: [46, LIE, 88], delay: 16, dur: 26 },
  // upper floor: drops straight down onto the ground floor (pancake), then spills onto the heap
  { kind: "plank", i: 4, pts: plankPts(4, HW.top, HW.mid), end: [212, 664, 80], delay: 4, dur: 22, pancake: true },
  { kind: "plank", i: 3, pts: plankPts(3, HW.top, HW.mid), end: [168, 662, -95], delay: 9, dur: 26, pancake: true },
  { kind: "plank", i: 2, pts: plankPts(2, HW.top, HW.mid), end: [126, 656, 84], delay: 14, dur: 28, pancake: true },
  { kind: "plank", i: 1, pts: plankPts(1, HW.top, HW.mid), end: [80, 660, -78], delay: 18, dur: 30, pancake: true },
  { kind: "plank", i: 0, pts: plankPts(0, HW.top, HW.mid), end: [36, 648, 58], delay: 22, dur: 30, front: true, pancake: true },
  { kind: "beam", pts: rectPts(HW.l - 6, HW.mid - 5, HW.r + 6, HW.mid + 5), end: [116, 640, -11], delay: 10, dur: 28, pancake: true },
  { kind: "roofR", pts: [[HW.px, HW.py], [HW.eR, HW.eY], [HW.px, HW.eY]], end: [224, 640, -10], delay: 2, dur: 22, pancake: true },
  { kind: "roofL", pts: [[HW.eL, HW.eY], [HW.px, HW.py], [HW.px, HW.eY]], end: [108, 612, -14], delay: 20, dur: 32, pancake: true },
  { kind: "attic", pts: rectPts(ATTIC.x - ATTIC.r, ATTIC.y - ATTIC.r, ATTIC.x + ATTIC.r, ATTIC.y + ATTIC.r), end: [150, 600, 25], delay: 20, dur: 32, pancake: true },
  { kind: "door", pts: rectPts(DOOR[0], DOOR[1], DOOR[2], DOOR[3]), end: [62, 666, -82], delay: 14, dur: 22 },
  { kind: "win", w: WIN.gR, pts: rectPts(WIN.gR[0], WIN.gR[1], WIN.gR[2], WIN.gR[3]), end: [205, 684, -40], delay: 1, dur: 14 },
  { kind: "win", w: WIN.uR, pts: rectPts(WIN.uR[0], WIN.uR[1], WIN.uR[2], WIN.uR[3]), end: [196, 648, 50], delay: 6, dur: 22, pancake: true },
  { kind: "win", w: WIN.uC, pts: rectPts(WIN.uC[0], WIN.uC[1], WIN.uC[2], WIN.uC[3]), end: [150, 636, -30], delay: 16, dur: 26, pancake: true },
  { kind: "win", w: WIN.uL, pts: rectPts(WIN.uL[0], WIN.uL[1], WIN.uL[2], WIN.uL[3]), end: [72, 634, 20], delay: 24, dur: 28, pancake: true },
  { kind: "win", w: WIN.gL, pts: rectPts(WIN.gL[0], WIN.gL[1], WIN.gL[2], WIN.gL[3]), end: [24, 672, 30], delay: 18, dur: 24, front: true },
];
const centroid = (pts: V2[]): V2 => { let x = 0, y = 0; for (const p of pts) { x += p[0]; y += p[1]; } return [x / pts.length, y / pts.length]; };
const pieceXf = (p: Piece, lane: LaneId, t: number) => {
  if (lane !== "run") return { tr: "", k: 0 };
  const k = cl((t - RUN_HOME_HIT - p.delay) / p.dur); if (k <= 0) return { tr: "", k: 0 };
  const [px, py] = centroid(p.pts), [ex, ey, er] = p.end;
  const fy = k < 0.82 ? Math.pow(k / 0.82, 2) : 1 - 0.07 * Math.sin(((k - 0.82) / 0.18) * Math.PI);
  const fx = p.pancake ? k * k : eOut(k), fr = p.pancake ? k * k : 1 - Math.pow(1 - k, 2);
  return { tr: `translate(${f1((ex - px) * fx)} ${f1((ey - py) * fy)}) rotate(${f1(er * fr)} ${f1(px)} ${f1(py)})`, k };
};
const windowsLit = (lane: LaneId, t: number) => (lane === "hold" ? true : t < RUN_HOME_HIT + 2 || (t < RUN_HOME_HIT + 8 && Math.floor(t) % 2 === 0));
const WindowArt: React.FC<{ w: readonly number[]; lit: boolean }> = ({ w, lit }) => {
  const cx = (w[0] + w[2]) / 2, cy = (w[1] + w[3]) / 2;
  return (
    <g>
      <rect x={w[0] - 3} y={w[1] - 3} width={w[2] - w[0] + 6} height={w[3] - w[1] + 6} fill="#120f0d" />
      <rect x={w[0]} y={w[1]} width={w[2] - w[0]} height={w[3] - w[1]} fill={lit ? "url(#sdw-glass)" : "#0f0e0d"} />
      {!lit && <polyline points={`${w[0] + 4},${w[1] + 6} ${cx},${cy} ${w[2] - 3},${w[3] - 8}`} fill="none" stroke="#6c665e" strokeOpacity={0.6} strokeWidth={1.2} />}
      <line x1={cx} y1={w[1]} x2={cx} y2={w[3]} stroke="#120f0d" strokeWidth={3} />
      <line x1={w[0]} y1={cy} x2={w[2]} y2={cy} stroke="#120f0d" strokeWidth={3} />
      <rect x={w[0] - 5} y={w[3] + 2} width={w[2] - w[0] + 10} height={4} fill="#2e2925" />
    </g>
  );
};
const PieceArt: React.FC<{ p: Piece; lane: LaneId; t: number; lit: boolean; k: number }> = ({ p, lane, t, lit, k }) => {
  const col = laneCol(lane), s = spot(lane, t), edge = cl(s.a) * (1 - cl(k * 2.5));
  const broken = k > 0 ? "#5d4d3e" : "none";
  switch (p.kind) {
    case "chim": return <g><polygon points={pl(p.pts)} fill="#221e1b" stroke={broken} strokeWidth={1.5} /><rect x={CHIM[0] - 3} y={CHIM[1] - 7} width={CHIM[2] - CHIM[0] + 6} height={8} fill="#2c2724" /><line x1={CHIM[0] - 3} y1={CHIM[1] - 7} x2={CHIM[2] + 3} y2={CHIM[1] - 7} stroke={col} strokeOpacity={0.7 * edge} strokeWidth={2} /></g>;
    case "plank": {
      const x0 = p.pts[0][0], x1 = p.pts[1][0], y0 = p.pts[0][1], y1 = p.pts[2][1];
      const lines: number[] = []; for (let y = y0 + 18; y < y1 - 4; y += 18) lines.push(y);
      return (
        <g>
          <polygon points={pl(p.pts)} fill="url(#sdw-wall)" stroke={broken} strokeWidth={1.5} />
          {lines.map((y) => <line key={y} x1={x0} y1={y} x2={x1} y2={y} stroke="#000" strokeOpacity={0.28} strokeWidth={1.5} />)}
          <line x1={x0} y1={y0} x2={x0} y2={y1} stroke="#000" strokeOpacity={p.i === 0 ? 0.6 : 0.18} strokeWidth={1.5} />
          {p.i === 4 && <line x1={x1} y1={y0} x2={x1} y2={y1} stroke="#000" strokeOpacity={0.6} strokeWidth={1.5} />}
        </g>
      );
    }
    case "beam": return <g><polygon points={pl(p.pts)} fill="#3a3129" stroke={broken === "none" ? "#141110" : broken} strokeWidth={1.5} /><line x1={p.pts[0][0]} y1={p.pts[0][1]} x2={p.pts[1][0]} y2={p.pts[1][1]} stroke={col} strokeOpacity={0.35 * edge} strokeWidth={1.5} /></g>;
    case "roofL": case "roofR": {
      const left = p.kind === "roofL"; const eX = left ? HW.eL : HW.eR;
      const xAt = (y: number) => eX + ((HW.eY - y) / (HW.eY - HW.py)) * (HW.px - eX);
      return (
        <g>
          <polygon points={pl(p.pts)} fill="url(#sdw-roof)" />
          {[340, 372, 404, 436].map((y) => <line key={y} x1={xAt(y)} y1={y} x2={HW.px} y2={y} stroke="#000" strokeOpacity={0.35} strokeWidth={1.5} />)}
          <line x1={eX} y1={HW.eY} x2={HW.px} y2={HW.py} stroke={col} strokeOpacity={0.9 * edge} strokeWidth={4} strokeLinecap="round" />
          <line x1={eX} y1={HW.eY} x2={HW.px} y2={HW.eY} stroke="#000" strokeOpacity={0.5} strokeWidth={3} />
          {k > 0 && <polygon points={pl(p.pts)} fill="none" stroke="#5d4d3e" strokeWidth={1.5} />}
        </g>
      );
    }
    case "attic": return <g><circle cx={ATTIC.x} cy={ATTIC.y} r={ATTIC.r + 3} fill="#120f0d" /><circle cx={ATTIC.x} cy={ATTIC.y} r={ATTIC.r} fill={lit ? "url(#sdw-glass)" : "#0f0e0d"} /><line x1={ATTIC.x - ATTIC.r} y1={ATTIC.y} x2={ATTIC.x + ATTIC.r} y2={ATTIC.y} stroke="#120f0d" strokeWidth={3} /><line x1={ATTIC.x} y1={ATTIC.y - ATTIC.r} x2={ATTIC.x} y2={ATTIC.y + ATTIC.r} stroke="#120f0d" strokeWidth={3} /></g>;
    case "door": return (
      <g>
        <rect x={DOOR[0]} y={DOOR[1]} width={DOOR[2] - DOOR[0]} height={DOOR[3] - DOOR[1]} fill="url(#sdw-door)" stroke="#0a0806" strokeWidth={2} />
        <rect x={DOOR[0] + 6} y={DOOR[1] + 8} width={DOOR[2] - DOOR[0] - 12} height={24} fill="none" stroke="#000" strokeOpacity={0.35} strokeWidth={1.5} />
        <rect x={DOOR[0] + 6} y={DOOR[1] + 38} width={DOOR[2] - DOOR[0] - 12} height={26} fill="none" stroke="#000" strokeOpacity={0.35} strokeWidth={1.5} />
        <circle cx={DOOR[2] - 8} cy={DOOR[1] + 38} r={2.6} fill="#e0b867" />
        {k === 0 && <circle cx={DOOR[2] + 9} cy={DOOR[1] + 6} r={4} fill="#ffd27a" />}
      </g>
    );
    case "win": return <WindowArt w={p.w ?? WIN.gL} lit={lit} />;
  }
  return null;
};
const HomePieces: React.FC<WP & { front: boolean }> = ({ lane, t, front }) => {
  const lit = windowsLit(lane, t);
  return (
    <g>
      {PIECES.filter((p) => (lane === "run" && t >= RUN_HOME_HIT ? !!p.front === front : !front)).map((p, i) => {
        const { tr, k } = pieceXf(p, lane, t);
        return <g key={i} transform={tr || undefined}><PieceArt p={p} lane={lane} t={t} lit={lit} k={k} /></g>;
      })}
    </g>
  );
};
// the heap of broken floors/bricks that rises under the falling pieces (RUN), so "the house is gone" reads around the rock
const MOUND: V2[] = [[-10, 702], [-4, 640], [22, 596], [62, 566], [104, 558], [150, 576], [200, 616], [250, 660], [300, 702]];
const MOUND_R: V2[] = [[322, 702], [346, 670], [384, 652], [420, 640], [452, 634], [476, 634], [380, 702]];
/** the two-storey family home (walls x 112–290, roof peak y 300). HOLD: intact, windows warm all film.
 *  RUN: crushed from RUN_HOME_HIT (35): ground floor knocked out, upper floor + roof pancake down, heap settles by ~90. */
export const Home: React.FC<WP> = ({ lane, t }) => {
  const lit = windowsLit(lane, t);
  const mk = lane === "run" ? sm(RUN_HOME_HIT + 8, RUN_HOME_HIT + 52, t) : 0;
  const winGlow = (w: readonly number[], k: string) => <circle key={k} cx={(w[0] + w[2]) / 2} cy={(w[1] + w[3]) / 2} r={50} fill="url(#sdw-win)" />;
  return (
    <g>
      {mk > 0 && (
        <g transform={`translate(0 ${f1(702 * (1 - mk))}) scale(1 ${f1(mk)})`}>
          <polygon points={pl(MOUND)} fill="#1d1814" stroke="#5d4d3e" strokeWidth={2} />
          <polygon points={pl(MOUND_R)} fill="#1d1814" stroke="#5d4d3e" strokeWidth={2} />
          <polyline points={pl(MOUND.slice(1, 6))} fill="none" stroke={laneCol(lane)} strokeOpacity={0.55} strokeWidth={3} strokeLinejoin="round" />
          <polyline points={pl(MOUND_R.slice(1, 6))} fill="none" stroke={laneCol(lane)} strokeOpacity={0.55} strokeWidth={3} strokeLinejoin="round" />
          {[[30, 650, 70, 640], [90, 620, 150, 628], [150, 660, 230, 676], [20, 685, 120, 676]].map(([a, b, c, d], i) => <line key={i} x1={a} y1={b} x2={c} y2={d} stroke="#3e342b" strokeWidth={3} />)}
        </g>
      )}
      <HomePieces lane={lane} t={t} front={false} />
      {lit && (lane === "hold" || t < RUN_HOME_HIT + 1) && (
        <g>
          {winGlow(WIN.gL, "a")}{winGlow(WIN.gR, "b")}{winGlow(WIN.uL, "c")}{winGlow(WIN.uC, "d")}{winGlow(WIN.uR, "e")}
          <circle cx={ATTIC.x} cy={ATTIC.y} r={32} fill="url(#sdw-win)" />
          <circle cx={DOOR[2] + 9} cy={DOOR[1] + 6} r={22} fill="url(#sdw-win)" />
          <ellipse cx={HW.px} cy={GROUND_Y + 4} rx={140} ry={10} fill="url(#sdw-win)" opacity={0.7} />
        </g>
      )}
    </g>
  );
};
const RUBBLE_STONES = Array.from({ length: 30 }, (_, i) => { const x = 4 + hash(500 + i) * 470; return { x, y: groundY(x), s: 4 + hash(520 + i) * 10, r: hash(540 + i) * 360 }; });
/** RUN lane rubble that sits IN FRONT of the rock (leaning plank, broken window, stones, splinters). Draw after the figures. */
export const Rubble: React.FC<WP> = ({ lane, t }) => {
  if (lane !== "run" || t < RUN_HOME_HIT) return null;
  const k = sm(RUN_HOME_HIT + 10, RUN_HOME_HIT + 40, t);
  return (
    <g>
      <HomePieces lane={lane} t={t} front={true} />
      <g opacity={k}>
        {RUBBLE_STONES.map((p, i) => (
          <g key={i} transform={`translate(${f1(p.x)} ${f1(p.y - p.s * 0.55)}) rotate(${f1(p.r)})`}>
            <polygon points={`${-p.s},${-p.s * 0.4} ${-p.s * 0.2},${-p.s * 0.8} ${p.s * 0.9},${-p.s * 0.3} ${p.s * 0.7},${p.s * 0.6} ${-p.s * 0.6},${p.s * 0.6}`} fill="#3d3833" stroke="#151311" strokeWidth={1} />
          </g>
        ))}
        {[[40, 668, -14, 56], [196, 680, 22, 56], [110, 690, 4, 56], [250, 690, -8, 56], [70, 600, 30, 56], [30, 590, -58, 130], [96, 572, 14, 110], [402, 640, -62, 120], [446, 628, 18, 90], [360, 668, 40, 70]].map(([x, y, r, w], i) => (
          <g key={"sp" + i} transform={`rotate(${r} ${x} ${y})`}>
            <rect x={x - w / 2} y={y - (w > 60 ? 6 : 3)} width={w} height={w > 60 ? 12 : 6} fill="#4a3f35" stroke="#141110" strokeWidth={1} />
            <line x1={x - w / 2} y1={y - (w > 60 ? 6 : 3)} x2={x + w / 2} y2={y - (w > 60 ? 6 : 3)} stroke={laneCol(lane)} strokeOpacity={0.6 * cl(spot(lane, t).a)} strokeWidth={2} />
          </g>
        ))}
      </g>
    </g>
  );
};
// =====================================================================================================================
// DREAM HOUSE (summit, two storeys, ~1.4x the contract DREAM box; its left end overhangs the top of the slope on a stone plinth):
// dotted outline → RUN erases (120–480) / HOLD fills (320–480) → real house (495–525)
// =====================================================================================================================
const DW = { l: 826, r: 1058, base: SUMMIT.y, mid: 222, eY: 146, eL: 806, eR: 1076, px: 942, py: 42, plinthX: 820 };
const D_DOOR = [970, 236, 1012, 300] as const;
const D_WINS = [[846, 244, 886, 282], [904, 244, 944, 282], [842, 162, 882, 202], [896, 162, 936, 202], [950, 162, 990, 202], [1004, 162, 1044, 202]] as const;
const D_ATTIC = { x: DW.px, y: 100, r: 15 };
const D_PORCH = [956, 228, 1026] as const; // canopy x0, y, x1
const D_LAMP = { x: 1024, y: 248 };
const roofYat = (x: number) => (x < DW.px ? DW.eY - ((x - DW.eL) / (DW.px - DW.eL)) * (DW.eY - DW.py) : DW.py + ((x - DW.px) / (DW.eR - DW.px)) * (DW.eY - DW.py));
const D_CHIM = [1008, 58, 1030] as const;
type Seg = [number, number, number, number];
const rectSegs = (w: readonly number[], open = false): Seg[] => {
  const s: Seg[] = [[w[0], w[3], w[0], w[1]], [w[0], w[1], w[2], w[1]], [w[2], w[1], w[2], w[3]]]; if (!open) s.push([w[2], w[3], w[0], w[3]]); return s;
};
const winSegs = (w: readonly number[]): Seg[] => [...rectSegs(w), [(w[0] + w[2]) / 2, w[1], (w[0] + w[2]) / 2, w[3]], [w[0], (w[1] + w[3]) / 2, w[2], (w[1] + w[3]) / 2]];
// order = build order (HOLD fills in this order; RUN erases in reverse)
const DREAM_SEGS: Seg[] = [
  [DW.plinthX, groundY(DW.plinthX), DW.plinthX, DW.base], [DW.plinthX, DW.base, SUMMIT.x, DW.base],
  [DW.l, DW.base, DW.l, DW.eY], [DW.r, DW.base, DW.r, DW.eY], [DW.l, DW.mid, DW.r, DW.mid],
  ...rectSegs(D_DOOR, true), [D_PORCH[0], D_PORCH[1], D_PORCH[2], D_PORCH[1]],
  ...D_WINS.reduce<Seg[]>((a, w) => a.concat(winSegs(w)), []),
  [DW.eL, DW.eY, DW.eR, DW.eY], [DW.eL, DW.eY, DW.px, DW.py], [DW.px, DW.py, DW.eR, DW.eY],
  [D_CHIM[0], roofYat(D_CHIM[0]), D_CHIM[0], D_CHIM[1]], [D_CHIM[0], D_CHIM[1], D_CHIM[2], D_CHIM[1]], [D_CHIM[2], D_CHIM[1], D_CHIM[2], roofYat(D_CHIM[2])],
];
const DREAM_DOTS: { x: number; y: number }[] = (() => {
  const out: { x: number; y: number }[] = [];
  for (const [x0, y0, x1, y1] of DREAM_SEGS) { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 11)); for (let k = 0; k <= n; k++) out.push({ x: lerp(x0, x1, k / n), y: lerp(y0, y1, k / n) }); }
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; out.push({ x: D_ATTIC.x + Math.cos(a) * D_ATTIC.r, y: D_ATTIC.y + Math.sin(a) * D_ATTIC.r }); }
  out.push({ x: D_LAMP.x, y: D_LAMP.y });
  return out;
})();
export const DREAM_REAL: [number, number] = [495, 525];
/** lights in the real dream house (sound: "house lights on"). winL = ground-floor windows, upper = upper windows one by one. */
export const DREAM_LIGHTS = { winL: 505, upper: [507, 509, 511, 513], winR: 510, attic: 515, door: 519, porch: 519 };
export const DreamHouse: React.FC<WP> = ({ lane, t }) => {
  const N = DREAM_DOTS.length, appear = sm(40, 70, t);
  if (appear <= 0) return null;
  if (lane === "run") {
    return (
      <g>
        {DREAM_DOTS.map((d, i) => {
          const te = 120 + (360 * (N - 1 - i)) / N; const g = sm(te, te + 10, t); if (g >= 1) return null;
          return <circle key={i} cx={f1(d.x)} cy={f1(d.y + 14 * g * g)} r={3.1 * (1 - 0.5 * g)} fill={WHITE} opacity={0.5 * appear * (1 - g)} />;
        })}
      </g>
    );
  }
  const real = sm(DREAM_REAL[0], DREAM_REAL[0] + 17, t), dotsOut = sm(505, 528, t), pulse = t >= 480 && t < 495 ? 0.25 * Math.sin(((t - 480) / 15) * Math.PI) : 0;
  return (
    <g>
      {real > 0 && <RealDreamHouse t={t} real={real} />}
      {dotsOut < 1 && DREAM_DOTS.map((d, i) => {
        const tf = 320 + (150 * i) / N; const on = sm(tf, tf + 8, t); const sparse = i % 2 === 0 ? 0.24 : 0.07;
        const op = (lerp(sparse, 0.95, on) + pulse) * appear * (1 - dotsOut);
        const pop = on > 0 && on < 1 ? 1 + 0.7 * Math.sin(on * Math.PI) : 1;
        return <circle key={i} cx={f1(d.x)} cy={f1(d.y)} r={f1(3.2 * pop)} fill={on > 0.5 ? GOLD : "#f3e6c8"} opacity={cl(op)} />;
      })}
    </g>
  );
};
const RealDreamHouse: React.FC<{ t: number; real: number }> = ({ t, real }) => {
  const top = groundY(DW.plinthX) + 4, h = (top - DW.py + 24) * real;
  const L = (on: number) => sm(on, on + 5, t);
  const gw = L(DREAM_LIGHTS.winL), at = L(DREAM_LIGHTS.attic), dr = L(DREAM_LIGHTS.door), lamp = L(DREAM_LIGHTS.porch);
  const lightOf = (i: number) => (i < 2 ? gw : L(DREAM_LIGHTS.upper[i - 2]));
  const halo = sm(DREAM_REAL[0], DREAM_REAL[1] + 5, t);
  const win = (w: readonly number[], on: number, k: string) => {
    const cx = (w[0] + w[2]) / 2, cy = (w[1] + w[3]) / 2;
    return (
      <g key={k}>
        <rect x={w[0] - 3} y={w[1] - 3} width={w[2] - w[0] + 6} height={w[3] - w[1] + 6} fill="#1a130d" />
        <rect x={w[0]} y={w[1]} width={w[2] - w[0]} height={w[3] - w[1]} fill="#17120d" />
        <rect x={w[0]} y={w[1]} width={w[2] - w[0]} height={w[3] - w[1]} fill="url(#sdw-glass)" opacity={on} />
        <line x1={cx} y1={w[1]} x2={cx} y2={w[3]} stroke="#1a130d" strokeWidth={3} />
        <line x1={w[0]} y1={cy} x2={w[2]} y2={cy} stroke="#1a130d" strokeWidth={3} />
        <rect x={w[0] - 5} y={w[3] + 2} width={w[2] - w[0] + 10} height={4} fill="#4a3a2a" />
      </g>
    );
  };
  const roofLine = (y: number) => { const u = (DW.eY - y) / (DW.eY - DW.py); return [DW.eL + u * (DW.px - DW.eL), DW.eR - u * (DW.eR - DW.px)]; };
  return (
    <g>
      <ellipse cx={DW.px} cy={190} rx={300} ry={230} fill="url(#sdw-halo)" opacity={halo} />
      <clipPath id="sdw-dream-rise"><rect x={DW.plinthX - 20} y={top - h} width={LANE_W - DW.plinthX + 40} height={h + 4} /></clipPath>
      <g clipPath="url(#sdw-dream-rise)">
        {/* stone plinth where the house overhangs the slope */}
        <polygon points={`${DW.plinthX},${DW.base} ${SUMMIT.x},${DW.base} ${DW.plinthX},${f1(groundY(DW.plinthX))}`} fill="#2b251f" stroke="#4a3d31" strokeWidth={2} />
        {[322, 346, 370].map((y) => <line key={y} x1={DW.plinthX} y1={y} x2={DW.plinthX + ((groundY(DW.plinthX) - y) / (groundY(DW.plinthX) - DW.base)) * (SUMMIT.x - DW.plinthX)} y2={y} stroke="#000" strokeOpacity={0.35} strokeWidth={1.5} />)}
        <rect x={D_CHIM[0]} y={D_CHIM[1]} width={D_CHIM[2] - D_CHIM[0]} height={60} fill="#3a2e24" />
        <rect x={D_CHIM[0] - 3} y={D_CHIM[1] - 6} width={D_CHIM[2] - D_CHIM[0] + 6} height={7} fill="#4a3b2e" />
        <rect x={DW.l} y={DW.eY - 6} width={DW.r - DW.l} height={DW.base - DW.eY + 6} fill="url(#sdw-dreamwall)" />
        {[164, 182, 200, 240, 258, 276, 294].map((y) => <line key={y} x1={DW.l} y1={y} x2={DW.r} y2={y} stroke="#000" strokeOpacity={0.22} strokeWidth={1.5} />)}
        <rect x={DW.l - 4} y={DW.mid - 4} width={DW.r - DW.l + 8} height={8} fill="#5a4630" stroke="#1a130d" strokeWidth={1.5} />
        <polygon points={`${DW.eL},${DW.eY} ${DW.px},${DW.py} ${DW.eR},${DW.eY}`} fill="url(#sdw-roof)" />
        {[70, 98, 124].map((y) => { const [xa, xb] = roofLine(y); return <line key={y} x1={xa} y1={y} x2={xb} y2={y} stroke="#000" strokeOpacity={0.3} strokeWidth={1.5} />; })}
        <polyline points={`${DW.eL},${DW.eY} ${DW.px},${DW.py} ${DW.eR},${DW.eY}`} fill="none" stroke={GOLD} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
        <line x1={DW.eL} y1={DW.eY} x2={DW.eR} y2={DW.eY} stroke="#000" strokeOpacity={0.5} strokeWidth={3} />
        <circle cx={D_ATTIC.x} cy={D_ATTIC.y} r={D_ATTIC.r + 3} fill="#1a130d" />
        <circle cx={D_ATTIC.x} cy={D_ATTIC.y} r={D_ATTIC.r} fill="url(#sdw-glass)" opacity={at} />
        {D_WINS.map((w, i) => win(w, lightOf(i), "w" + i))}
        <rect x={D_DOOR[0] - 3} y={D_DOOR[1] - 3} width={D_DOOR[2] - D_DOOR[0] + 6} height={D_DOOR[3] - D_DOOR[1] + 3} fill="#1a130d" />
        <rect x={D_DOOR[0]} y={D_DOOR[1]} width={D_DOOR[2] - D_DOOR[0]} height={D_DOOR[3] - D_DOOR[1]} fill="url(#sdw-door)" />
        <rect x={D_DOOR[0]} y={D_DOOR[1]} width={D_DOOR[2] - D_DOOR[0]} height={D_DOOR[3] - D_DOOR[1]} fill="url(#sdw-glass)" opacity={dr} />
        <circle cx={D_DOOR[0] + 7} cy={D_DOOR[1] + 36} r={2.6} fill="#5a3d1c" />
        {/* porch canopy + lamp */}
        <polygon points={`${D_PORCH[0] - 4},${D_PORCH[1] + 6} ${D_PORCH[2] + 4},${D_PORCH[1] + 6} ${D_PORCH[2] - 6},${D_PORCH[1] - 3} ${D_PORCH[0] + 6},${D_PORCH[1] - 3}`} fill="#3a2e24" stroke={GOLD} strokeOpacity={0.6} strokeWidth={1.5} />
        <rect x={D_LAMP.x - 4} y={D_LAMP.y - 7} width={8} height={12} rx={2} fill="#1a130d" />
        <circle cx={D_LAMP.x} cy={D_LAMP.y} r={3.5} fill="#fff2c8" opacity={lamp} />
      </g>
      {/* window / door / porch glow + light spilling on the summit */}
      {D_WINS.map((w, i) => <circle key={"g" + i} cx={(w[0] + w[2]) / 2} cy={(w[1] + w[3]) / 2} r={56} fill="url(#sdw-win)" opacity={lightOf(i)} />)}
      <circle cx={D_ATTIC.x} cy={D_ATTIC.y} r={34} fill="url(#sdw-win)" opacity={at} />
      <circle cx={D_LAMP.x} cy={D_LAMP.y} r={46} fill="url(#sdw-win)" opacity={lamp} />
      <polygon points={`${D_DOOR[0]},${DW.base} ${D_DOOR[2]},${DW.base} ${D_DOOR[2] + 50},${DW.base + 13} ${D_DOOR[0] - 90},${DW.base + 13}`} fill="#ffcf7a" opacity={0.45 * dr} />
      <circle cx={(D_DOOR[0] + D_DOOR[2]) / 2} cy={266} r={72} fill="url(#sdw-win)" opacity={dr} />
    </g>
  );
};
// =====================================================================================================================
// EFFECTS: dust, pebbles, chunks, +INTEREST pops, gold flash, gold dust, sparkles, confetti
// =====================================================================================================================
type Frag = { x: number; y: number; rot: number; op: number };
/** frame-stepped particle: gravity, bounces on the ground, slides downhill on the slope, optional bounce off a lane's rock. */
function simFrag(t0: number, t: number, x0: number, y0: number, vx0: number, vy0: number, size: number, life: number, rockLane?: LaneId, g = 0.9): Frag | null {
  const age = t - t0; if (age < 0 || age > life) return null;
  let x = x0, y = y0, vx = vx0, vy = vy0, rot = 0;
  const n = Math.ceil(age);
  for (let i = 0; i < n; i++) {
    const dt = Math.min(1, age - i);
    vy += g * dt; x += vx * dt; y += vy * dt; rot += vx * 5 * dt;
    const gy = groundY(x) - size * 0.6;
    if (y > gy) { y = gy; if (vy > 0) vy = -vy * 0.36; vx *= 0.78; if (x > SLOPE_X0 && x < SUMMIT.x) vx -= 1.1 * dt; }
    if (rockLane) {
      const c = rockCenter(rockLane, t0 + i); const dx = x - c.cx, dy = y - c.cy, d = Math.hypot(dx, dy), m = c.r + size * 0.5;
      if (d < m && d > 0.01) { const nx = dx / d, ny = dy / d; x = c.cx + nx * m; y = c.cy + ny * m; const vn = vx * nx + vy * ny; if (vn < 0) { vx -= 1.45 * vn * nx; vy -= 1.45 * vn * ny; } }
    }
  }
  return { x, y, rot, op: 1 - sm(life - 12, life, age) };
}
const stonePts = (seed: number, s: number) => {
  const n = 6, out: string[] = [];
  for (let k = 0; k < n; k++) { const a = (k / n) * 6.283 + hash(seed + k) * 0.6, rr = s * (0.65 + hash(seed + 10 + k) * 0.45); out.push(`${f1(Math.cos(a) * rr)},${f1(Math.sin(a) * rr)}`); }
  return out.join(" ");
};
const Stone: React.FC<{ f: Frag; s: number; seed: number; col: string; fill?: string }> = ({ f, s, seed, col, fill = "#47423c" }) => (
  <g transform={`translate(${f1(f.x)} ${f1(f.y)}) rotate(${f1(f.rot)})`} opacity={f.op}>
    <polygon points={stonePts(seed, s)} fill={fill} stroke="#121110" strokeWidth={1} />
    <polygon points={stonePts(seed, s * 0.55)} fill="#6a635b" opacity={0.35} transform={`translate(${f1(-s * 0.15)} ${f1(-s * 0.2)})`} />
    <line x1={-s * 0.6} y1={-s * 0.55} x2={s * 0.5} y2={-s * 0.6} stroke={col} strokeOpacity={0.7} strokeWidth={Math.max(1, s * 0.12)} strokeLinecap="round" />
  </g>
);
const Puff: React.FC<{ x: number; y: number; t0: number; t: number; life: number; size: number; grad: string; dx?: number; rise?: number }> = ({ x, y, t0, t, life, size, grad, dx = 0, rise = 20 }) => {
  const k = (t - t0) / life; if (k < 0 || k > 1) return null;
  return <circle cx={f1(x + dx * eOut(k))} cy={f1(y - rise * eOut(k))} r={f1(size * (0.35 + 0.9 * eOut(k)))} fill={`url(#${grad})`} opacity={f1(Math.pow(1 - k, 1.4))} />;
};

/** RUN: anchor of each "+INTEREST" pop (top-right of the rock at the pop frame), for the HUD if it draws them instead. */
export const interestPopAnchor = (p: number) => { const c = rockCenter("run", p + 6); return { x: c.cx + c.r * 0.45, y: c.cy - c.r - 34 }; };

export const Effects: React.FC<WP & { interestPops?: boolean; heels?: number[] }> = ({ lane, t, interestPops = true, heels }) => {
  const col = laneCol(lane), dustG = `sdw-dust-${lane}`;
  const out: React.ReactNode[] = [];
  // 1) rolling dust trail + pebbles kicked ahead while the rock barrels down (both lanes)
  const rollEnd = lane === "run" ? RUN_HOME_HIT + 2 : 18;
  for (let e = -20; e <= Math.min(t, rollEnd); e += 2) {
    const x = rockX(lane, e); const r = rockR(-40000);
    out.push(<Puff key={"rd" + e} x={x + r * 0.25} y={groundY(x) - 6} t0={e} t={t} life={22} size={34 + hash(e) * 18} grad={dustG} dx={30} rise={26} />);
  }
  for (let j = 0; j < 6; j++) {
    const t0 = -14 + j * 4, x0 = rockX(lane, t0) - rockR(-40000) * 0.7, s = 5 + hash(700 + j) * 6;
    const f = simFrag(t0, t, x0, groundY(x0) - 10, -7 - hash(710 + j) * 5, -4 - hash(720 + j) * 4, s, 40);
    if (f) out.push(<Stone key={"rp" + j} f={f} s={s} seed={730 + j * 13} col={col} />);
  }
  if (lane === "run") {
    // 2) the crash: big dust + debris
    const H = RUN_HOME_HIT;
    for (let j = 0; j < 24; j++) {
      out.push(<Puff key={"cd" + j} x={40 + hash(800 + j) * 300} y={430 + hash(820 + j) * 265} t0={H + hash(840 + j) * 16} t={t} life={30 + hash(860 + j) * 22} size={45 + hash(880 + j) * 60} grad={dustG} dx={-30 - hash(890 + j) * 40} rise={40} />);
    }
    // second, heavier wave as the upper floor and the roof pancake onto the heap (~55-90)
    for (let j = 0; j < 22; j++) {
      out.push(<Puff key={"cw" + j} x={-10 + hash(1700 + j) * 280} y={560 + hash(1720 + j) * 130} t0={H + 18 + hash(1740 + j) * 34} t={t} life={34 + hash(1760 + j) * 24} size={50 + hash(1780 + j) * 55} grad={dustG} dx={-20 - hash(1790 + j) * 30} rise={50} />);
    }
    for (let j = 0; j < 24; j++) {
      const s = 4 + hash(900 + j) * 9;
      const f = simFrag(H + hash(910 + j) * 30, t, 120 + hash(920 + j) * 170, 430 + hash(930 + j) * 230, -2 - hash(940 + j) * 8, -3 - hash(950 + j) * 9, s, 55, "run");
      if (f) out.push(<Stone key={"cp" + j} f={f} s={s} seed={960 + j * 7} col={col} fill="#3f362d" />);
    }
    // 3) +INTEREST pops: red ring + floating tag
    for (const p of INTEREST_POPS) {
      const k = (t - p) / 34; if (k < 0 || k > 1) continue;
      const c = rockCenter("run", p + 3);
      const kr = cl((t - p) / 14);
      if (kr < 1) out.push(<circle key={"ir" + p} cx={c.cx} cy={c.cy} r={f1(c.r * (1.02 + 0.32 * eOut(kr)))} fill="none" stroke={RED} strokeWidth={f1(7 * (1 - kr) + 1)} opacity={f1(0.85 * (1 - kr))} />);
      if (interestPops) {
        const a = interestPopAnchor(p); const sc = k < 0.18 ? 0.6 + 0.6 * Math.sin((k / 0.18) * Math.PI * 0.5) : 1.2 - 0.2 * cl((k - 0.18) / 0.15);
        out.push(
          <g key={"it" + p} transform={`translate(${f1(a.x)} ${f1(a.y - 34 * eOut(k))}) scale(${f1(sc)})`} opacity={f1(1 - sm(0.7, 1, k))}>
            <text x={0} y={0} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={64} fill={RED} filter="url(#sdw-glow)" opacity={0.8}>+INTEREST</text>
            <text x={0} y={0} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={64} fill={RED} stroke="#160405" strokeWidth={5} paintOrder="stroke">+INTEREST</text>
          </g>,
        );
      }
    }
  } else {
    // 4) the catch/skid: heels plough two furrows 18–45, dust at heels + under the rock
    const hx = heels ?? holdHeelX(t);
    const hx0 = holdHeelX(18);
    if (t >= 18) {
      const fade = 1 - sm(260, 320, t);
      hx.forEach((x, i) => {
        const x0 = hx0[i] ?? x;
        out.push(<g key={"fw" + i} opacity={fade}>
          <line x1={x0} y1={GROUND_Y + 4 + i * 4} x2={Math.min(x0, x)} y2={GROUND_Y + 4 + i * 4} stroke="#050506" strokeWidth={4} strokeLinecap="round" />
          <line x1={x0} y1={GROUND_Y + 2 + i * 4} x2={Math.min(x0, x)} y2={GROUND_Y + 2 + i * 4} stroke={col} strokeOpacity={0.25} strokeWidth={1} />
          <ellipse cx={Math.min(x0, x) - 8} cy={GROUND_Y + 1} rx={11} ry={5} fill="#2a241e" />
          <ellipse cx={Math.min(x0, x) - 9} cy={GROUND_Y - 1} rx={7} ry={2} fill={col} opacity={0.35} />
        </g>);
      });
    }
    for (let e = 18; e <= Math.min(t, 45); e += 2) {
      const hxe = heels ?? holdHeelX(e);
      hxe.forEach((x, i) => out.push(<Puff key={"sk" + e + i} x={x - 6} y={GROUND_Y - 8} t0={e} t={t} life={26} size={30 + hash(e * 3 + i) * 16} grad={dustG} dx={-28} rise={24} />));
      const rx = rockX("hold", e); out.push(<Puff key={"sr" + e} x={rx} y={groundY(rx) - 6} t0={e} t={t} life={24} size={36} grad={dustG} dx={-20} rise={20} />);
      if (e % 4 === 0) for (let j = 0; j < 2; j++) {
        const s = 3 + hash(e * 7 + j) * 4; const f = simFrag(e, t, hxe[j % 2] - 10, GROUND_Y - 6, -3 - hash(e + j * 9) * 5, -3 - hash(e * 2 + j) * 5, s, 30);
        if (f) out.push(<Stone key={"kd" + e + j} f={f} s={s} seed={e * 5 + j} col={col} fill="#3a3129" />);
      }
    }
    // 5) slips: rock slides back (222–235 small, 380–405 big) → dust at its contact point
    for (const [a, b] of [[220, 236], [380, 405]] as [number, number][]) {
      for (let e = a; e <= Math.min(t, b); e += 2) { const rx = rockX("hold", e); out.push(<Puff key={"sl" + e} x={rx} y={groundY(rx) - 4} t0={e} t={t} life={24} size={32 + hash(e) * 14} grad={dustG} dx={-18} rise={22} />); }
    }
    // 6) a chunk breaks off on each push hit: a big chunk + pebbles bounce down the rock face and the slope
    for (const hit of PUSH_HITS) {
      if (t < hit || t > hit + 52) continue;
      const c = rockCenter("hold", hit - 0.5); const gold = hit >= CREST_ZERO;
      for (let j = 0; j < 7; j++) {
        const big = j === 0, s = big ? c.r * 0.22 : j < 3 ? 9 + hash(hit + j) * 6 : 4 + hash(hit + j * 3) * 4;
        const a = ((-125 + hash(hit * 3 + j) * 70) * Math.PI) / 180;
        const f = simFrag(hit, t, c.cx + Math.cos(a) * c.r * 0.95, c.cy + Math.sin(a) * c.r * 0.95, -1.5 - hash(hit * 5 + j) * 5.5, -5 - hash(hit * 7 + j) * 6, s, 50, "hold");
        if (f) out.push(<Stone key={"ch" + hit + "_" + j} f={f} s={s} seed={hit * 11 + j * 17} col={gold ? GOLD : col} fill={gold ? "#5e5038" : "#47423c"} />);
      }
      for (let j = 0; j < 3; j++) out.push(<Puff key={"chd" + hit + j} x={c.cx - c.r * 0.5 + j * 20} y={c.cy - c.r * 0.75 + j * 14} t0={hit} t={t} life={20} size={26 + j * 6} grad={dustG} dx={-20} rise={10} />);
    }
    // 7) hospital fuse: burst of dust where the two rocks meet
    if (t >= HOSPITAL_FUSE && t < HOSPITAL_FUSE + 34) {
      const m = rockCenter("hold", HOSPITAL_FUSE);
      for (let j = 0; j < 6; j++) out.push(<Puff key={"hf" + j} x={m.cx + m.r * 0.8 + hash(1100 + j) * 30} y={m.cy - 40 + hash(1110 + j) * 120} t0={HOSPITAL_FUSE + j} t={t} life={26} size={40 + hash(1120 + j) * 20} grad={dustG} dx={20} rise={22} />);
    }
    // 8) the drop: a soft gold flash, then the rock crumbles into gold dust + sparkles; confetti drifts over the house
    if (t >= DROP && t < DROP + 18) out.push(<rect key="flash" x={0} y={0} width={LANE_W} height={LANE_H} fill={GOLD} opacity={f1(0.24 * Math.exp(-(t - DROP) / 4.5))} />);
    if (t >= CRUMBLE[0]) {
      const c = rockCenter("hold", CRUMBLE[0] - 0.01), age = t - CRUMBLE[0];
      if (age < 16) out.push(<circle key="cb" cx={c.cx} cy={c.cy} r={f1(c.r * (0.8 + 1.6 * eOut(age / 16)))} fill="url(#sdw-dust-gold)" opacity={f1(1 - age / 16)} />);
      for (let j = 0; j < 12; j++) {
        const a = hash(1200 + j) * 6.283, sp = 5 + hash(1210 + j) * 8, s = 8 + hash(1220 + j) * 14;
        const f = simFrag(CRUMBLE[0], t, c.cx + Math.cos(a) * c.r * 0.5, c.cy + Math.sin(a) * c.r * 0.5, Math.cos(a) * sp, Math.sin(a) * sp - 3, s, 40, undefined, 0.7);
        if (f) out.push(<Stone key={"cs" + j} f={f} s={s} seed={1230 + j * 9} col={GOLD} fill="#5a4b33" />);
      }
      for (let j = 0; j < 80; j++) {
        const life = 45 + hash(1300 + j) * 45; if (age > life) continue;
        const a = hash(1310 + j) * 6.283, sp = 3 + hash(1320 + j) * 13, d = 0.9, k = age;
        const travel = (sp * (1 - Math.pow(d, k))) / (1 - d);
        const x = c.cx + Math.cos(a) * (c.r * 0.4 + travel), y = c.cy + Math.sin(a) * (c.r * 0.4 + travel) - 0.35 * k + 0.004 * k * k * 10;
        const tw = 0.55 + 0.45 * Math.sin(k * 0.6 + j);
        const big = j % 6 === 0, rr = big ? 9 : 1.6 + hash(1330 + j) * 2.8;
        out.push(<circle key={"gd" + j} cx={f1(x)} cy={f1(y)} r={f1(rr)} fill={big ? "url(#sdw-golddot)" : j % 3 ? GOLD : "#fff4cf"} opacity={f1(tw * (1 - sm(life * 0.6, life, age)))} />);
      }
      for (let j = 0; j < 14; j++) {
        const st = CRUMBLE[0] + 2 + hash(1400 + j) * 60, k = (t - st) / 16; if (k < 0 || k > 1 || t > 590) continue;
        const x = 780 + hash(1410 + j) * 290, y = 60 + hash(1420 + j) * 230, s = (10 + hash(1430 + j) * 12) * Math.sin(k * Math.PI);
        out.push(<path key={"sp" + j} d={`M${f1(x)},${f1(y - s)} Q${f1(x)},${f1(y)} ${f1(x + s)},${f1(y)} Q${f1(x)},${f1(y)} ${f1(x)},${f1(y + s)} Q${f1(x)},${f1(y)} ${f1(x - s)},${f1(y)} Q${f1(x)},${f1(y)} ${f1(x)},${f1(y - s)}Z`} fill="#fff6d8" opacity={0.95} />);
      }
    }
    if (t >= 498) {
      for (let j = 0; j < 40; j++) {
        const t0 = 498 + hash(1500 + j) * 50, age = t - t0; if (age < 0) continue;
        const x = 560 + hash(1510 + j) * 520 + 18 * Math.sin(age * 0.08 + j), y = -20 + age * (2.2 + hash(1520 + j) * 2.2);
        if (y > groundY(x) - 2) continue;
        const spin = age * (0.12 + hash(1530 + j) * 0.12) + j;
        out.push(<rect key={"cf" + j} x={-6} y={-3} width={12} height={6} rx={1} fill={j % 3 === 0 ? "#fff1c2" : j % 3 === 1 ? GOLD : WARM}
          transform={`translate(${f1(x)} ${f1(y)}) rotate(${f1(spin * 57)}) scale(${f1(Math.cos(spin * 1.7))} 1)`} opacity={f1(0.9 * (1 - sm(585, 600, t)))} />);
      }
    }
  }
  // 9) loop rock landing thud (both lanes)
  if (t >= LOOP_LAND && t < LOOP_LAND + 26) {
    const x = rockX(lane, -30);
    for (let j = 0; j < 5; j++) out.push(<Puff key={"ll" + j} x={x - 120 + j * 60} y={groundY(x - 120 + j * 60) - 6} t0={LOOP_LAND} t={t} life={26} size={40} grad={dustG} dx={(j - 2) * 16} rise={18} />);
  }
  return <g>{out}</g>;
};

// =====================================================================================================================
// convenience: one whole lane in the suggested order with a slot for the figures (and HUD)
// =====================================================================================================================
export const WorldLane: React.FC<WP & { figures?: React.ReactNode; hud?: React.ReactNode; interestPops?: boolean; heels?: number[] }> = ({ lane, t, figures, hud, interestPops, heels }) => (
  <g>
    <LaneStage lane={lane} t={t} />
    <DreamHouse lane={lane} t={t} />
    <Ground lane={lane} t={t} />
    <FloorReflection><Home lane={lane} t={t} /><Boulder lane={lane} t={t} showNumber={false} /></FloorReflection>
    <Home lane={lane} t={t} />
    <HospitalRock lane={lane} t={t} />
    <Boulder lane={lane} t={t} />
    <LoopRock lane={lane} t={t} />
    {figures}
    <Rubble lane={lane} t={t} />
    <Effects lane={lane} t={t} interestPops={interestPops} heels={heels} />
    <LaneFront lane={lane} t={t} />
    {hud}
  </g>
);
