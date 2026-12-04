// LAST PLACE + NEVER QUIT = ?  The WORLD: one night stadium. Charcoal haze sky, the bowl rim, 6 floodlight towers whose
// volumetric beams cut down through the haze onto the home straight, a huge curved grandstand packed with thousands of grey
// neon fans (they cheer, laugh + point, fall silent, then rise as one at the DROP with a storm of phone flashes), the LED
// scoreboard (400 M FINAL -> #4 · DNF? -> flash -> #4 · LAST PLACE), the track (6 lanes in perspective, the FINISH line that
// turns gold at 600), the barrier the fans climb over, and the gold confetti.
//
// Draw order, back to front (every component takes t + cam and places itself; nothing else is needed around it):
//   <defs><WorldDefs/></defs>  Sky  Back  Stands  Scoreboard  Beams  Track  [fans climbing]  Barrier  [runners, fans]  Confetti
//
// Camera: screen = ax + (worldX - cx) * z, same as stopyou/cam.ts. Parallax layers use screen = ax + (u - P*cx) * z (and the
// same for y with P*cy), so every layer shares the lens zoom but slides slower when it is farther.
// Loop: from 800 to 838 the crowd sits back down to the frame-0 state, confetti stops, beams go back to white, the finish line
// back to white and the board back to the running clock, so frame 839 -> 0 is seamless.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { DROP, FINISH_X, GOLD, Mood, ORANGE, RED, SANS, START_X, moodAt, sm } from "./tl";

const TAU = Math.PI * 2;
export type Cam = { cx: number; cy: number; ax: number; ay: number; z: number };
export const toScreen = (c: Cam, p: V): V => [c.ax + (p[0] - c.cx) * c.z, c.ay + (p[1] - c.cy) * c.z];
/** a point of a parallax layer (P = 1 is the world) to screen */
export const toLayer = (c: Cam, p: V, P: number): V => [c.ax + (p[0] - c.cx * P) * c.z, c.ay + (p[1] - c.cy * P) * c.z];
export const camTransform = (c: Cam, P = 1) =>
  `translate(${c.ax.toFixed(2)} ${c.ay.toFixed(2)}) scale(${c.z.toFixed(5)}) translate(${(-c.cx * P).toFixed(2)} ${(-c.cy * P).toFixed(2)})`;
/** visible layer-x range */
export const viewU = (c: Cam, P: number, m = 0): [number, number] => [c.cx * P - c.ax / c.z - m, c.cx * P + (1080 - c.ax) / c.z + m];

// ---------------------------------------------------------------- parallax factors + layout
export const P_RIM = 0.2, P_BACK = 0.3, P_ST = 0.5, P_SCORE = 0.2;
// ---------------------------------------------------------------- track: 6 lanes in perspective (near lanes lower + bigger)
/** lane numbers in depth order, near -> far. YOU (#4) is nearest at y = 0; the winner #1 is right behind him. */
export const LANE_ORDER = [4, 1, 5, 2, 6, 3];
const DEPTH_SC = [1, 0.9, 0.82, 0.75, 0.69, 0.64];
/** lane boundary lines, near edge -> far edge (world y) */
export const LANE_BOUND = [64, -64, -168, -254, -326, -387, -439];
export const TRACK_NEAR = LANE_BOUND[0], TRACK_FAR = LANE_BOUND[6];
const depthOf = (lane: number) => LANE_ORDER.indexOf(lane);
/** LANE_Y[lane - 1] = world y of the lane centre (feet line) for lanes 1..6: lane 4 = 0, the others negative (farther) */
export const LANE_Y: number[] = [1, 2, 3, 4, 5, 6].map((n) => { const d = depthOf(n); return d === 0 ? 0 : (LANE_BOUND[d] + LANE_BOUND[d + 1]) / 2; });
/** LANE_SCALE[lane - 1] = figure scale multiplier for that lane's depth (1 = YOU's lane) */
export const LANE_SCALE: number[] = [1, 2, 3, 4, 5, 6].map((n) => DEPTH_SC[depthOf(n)]);
export const laneY = (lane: number) => LANE_Y[lane - 1];
export const laneScale = (lane: number) => LANE_SCALE[lane - 1];
/** the barrier between the stands and the track (world y of its top rail) */
export const BARRIER_TOP = -528;
/** the start line (blocks just behind it) and the painted lane numbers */
export const START_LINE_X = START_X - 300;

// ---------------------------------------------------------------- shared state over time
/** 0..1: finish line + beams + stands gold (on at the DROP, back to white for the loop) */
export const goldAt = (t: number) => sm(DROP - 0.5, DROP + 5, t) * (1 - sm(800, 832, t));
/** the drop light burst 0..1 (decays) */
const burstAt = (t: number) => (t >= DROP && t < 800 ? Math.exp(-(t - DROP) / 9) : 0);
/** loop blend: 0 normally, -> 1 over 805-838 (crowd back to the frame-0 state) */
const loopAt = (t: number) => sm(805, 838, t);
const mixHex = (a: string, b: string, k: number) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp(k)));
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
};
const f1 = (n: number) => n.toFixed(1);

// ---------------------------------------------------------------- defs
const blur = (id: string, s: number) => (
  <filter id={id} filterUnits="userSpaceOnUse" x={-9000} y={-9000} width={22000} height={20000}><feGaussianBlur stdDeviation={s} /></filter>
);
export const WorldDefs: React.FC = () => (
  <>
    {blur("lp-b1", 0.9)}{blur("lp-b3", 3)}{blur("lp-b6", 6)}{blur("lp-b12", 12)}{blur("lp-b24", 24)}
    <linearGradient id="lp-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#09090c" /><stop offset="25%" stopColor="#111115" /><stop offset="45%" stopColor="#1b1b21" /><stop offset="70%" stopColor="#141418" /><stop offset="100%" stopColor="#09090b" />
    </linearGradient>
    <radialGradient id="lp-dome"><stop offset="0%" stopColor="#4a4a55" stopOpacity={0.55} /><stop offset="45%" stopColor="#34343d" stopOpacity={0.25} /><stop offset="100%" stopColor="#2a2a32" stopOpacity={0} /></radialGradient>
    <radialGradient id="lp-domegold"><stop offset="0%" stopColor="#ffcf6a" stopOpacity={0.4} /><stop offset="50%" stopColor="#d89a3a" stopOpacity={0.14} /><stop offset="100%" stopColor="#a06a20" stopOpacity={0} /></radialGradient>
    <radialGradient id="lp-haze"><stop offset="0%" stopColor="#5a5a66" stopOpacity={0.32} /><stop offset="60%" stopColor="#40404a" stopOpacity={0.1} /><stop offset="100%" stopColor="#30303a" stopOpacity={0} /></radialGradient>
    <radialGradient id="lp-lamp"><stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} /><stop offset="18%" stopColor="#e8eef8" stopOpacity={0.5} /><stop offset="55%" stopColor="#a8b4c8" stopOpacity={0.12} /><stop offset="100%" stopColor="#8090a8" stopOpacity={0} /></radialGradient>
    <radialGradient id="lp-lampgold"><stop offset="0%" stopColor="#fff6d8" stopOpacity={0.95} /><stop offset="18%" stopColor="#ffd77a" stopOpacity={0.5} /><stop offset="55%" stopColor="#e0a040" stopOpacity={0.12} /><stop offset="100%" stopColor="#c08020" stopOpacity={0} /></radialGradient>
    <linearGradient id="lp-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#eef3fb" stopOpacity={0.55} /><stop offset="55%" stopColor="#c8d2e2" stopOpacity={0.2} /><stop offset="100%" stopColor="#a8b4c8" stopOpacity={0.05} /></linearGradient>
    <linearGradient id="lp-beamgold" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fff0c0" stopOpacity={0.6} /><stop offset="55%" stopColor="#ffcf5a" stopOpacity={0.22} /><stop offset="100%" stopColor="#e0a040" stopOpacity={0.06} /></linearGradient>
    <linearGradient id="lp-track" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#141418" /><stop offset="100%" stopColor="#212127" /></linearGradient>
    <linearGradient id="lp-infield" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#131317" /><stop offset="12%" stopColor="#0d0d10" /><stop offset="100%" stopColor="#050506" /></linearGradient>
    <linearGradient id="lp-barrier" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1a1a1f" /><stop offset="100%" stopColor="#0c0c0f" /></linearGradient>
    <radialGradient id="lp-pool"><stop offset="0%" stopColor="#c8d0dc" stopOpacity={0.12} /><stop offset="100%" stopColor="#c8d0dc" stopOpacity={0} /></radialGradient>
    <radialGradient id="lp-poolgold"><stop offset="0%" stopColor="#ffd77a" stopOpacity={0.16} /><stop offset="100%" stopColor="#ffb040" stopOpacity={0} /></radialGradient>
    <radialGradient id="lp-goldglow"><stop offset="0%" stopColor="#fff2c8" stopOpacity={0.9} /><stop offset="22%" stopColor="#ffd36a" stopOpacity={0.45} /><stop offset="60%" stopColor="#ffb040" stopOpacity={0.1} /><stop offset="100%" stopColor="#ff9a30" stopOpacity={0} /></radialGradient>
    <radialGradient id="lp-whiteglow"><stop offset="0%" stopColor="#ffffff" stopOpacity={0.5} /><stop offset="40%" stopColor="#e0e0ea" stopOpacity={0.12} /><stop offset="100%" stopColor="#c0c0cc" stopOpacity={0} /></radialGradient>
    <linearGradient id="lp-curtain" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stopColor="#ffe6a0" stopOpacity={0.7} /><stop offset="40%" stopColor="#ffcf5a" stopOpacity={0.2} /><stop offset="100%" stopColor="#ffcf5a" stopOpacity={0} /></linearGradient>
    <radialGradient id="lp-flash"><stop offset="0%" stopColor="#ffffff" stopOpacity={1} /><stop offset="14%" stopColor="#f4f6ff" stopOpacity={0.75} /><stop offset="40%" stopColor="#dfe6ff" stopOpacity={0.18} /><stop offset="100%" stopColor="#c8d4ff" stopOpacity={0} /></radialGradient>
    <linearGradient id="lp-standfog" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#3c3c46" stopOpacity={0.12} /><stop offset="40%" stopColor="#2a2a32" stopOpacity={0} />
      <stop offset="80%" stopColor="#060608" stopOpacity={0.1} /><stop offset="100%" stopColor="#050506" stopOpacity={0.3} />
    </linearGradient>
    <linearGradient id="lp-uphaze" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#5a5a68" stopOpacity={0.7} /><stop offset="45%" stopColor="#3c3c48" stopOpacity={0.55} /><stop offset="100%" stopColor="#22222a" stopOpacity={0.2} />
    </linearGradient>
    <linearGradient id="lp-board" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0c0c10" /><stop offset="100%" stopColor="#060608" /></linearGradient>
    <pattern id="lp-led" patternUnits="userSpaceOnUse" width={5} height={5}>
      <path d="M0 4.4H5M4.4 0V5" stroke="#000" strokeWidth={1.3} opacity={0.6} />
    </pattern>
  </>
);

// ---------------------------------------------------------------- the bowl: shared geometry of the stands
const BOWL_UC = 750, BOWL_W = 3200, BOWL_K = 170;
/** the bowl's curve: rows rise toward the ends (seen from the infield) */
const cv = (u: number, rf: number) => { const q = (u - BOWL_UC) / BOWL_W; return -BOWL_K * q * q * (0.55 + 0.45 * rf); };
type Row = { v: number; R: number; dx: number; off: number; lum: number; rf: number };
// lower tier (near the track): big, bright, readable people; upper tier: small, dark, backlit by the haze
const NROW = 22, BAND_AT = 10;
const ROWS: Row[] = [];
{
  let v = -548;
  for (let r = 0; r < NROW; r++) {
    const R = r < BAND_AT ? 12.2 - r * 0.38 : 6.9 - (r - BAND_AT) * 0.2;
    const lum = r < BAND_AT ? 1 - r * 0.045 : 0.3 - (r - BAND_AT) * 0.012;
    ROWS.push({ v, R, dx: (r < BAND_AT ? 2.2 : 2.05) * R, off: hash(r * 3.7 + 0.2) * 2.2 * R, lum, rf: r / (NROW - 1) });
    v -= (r < BAND_AT ? 2.45 : 2.35) * R + (r === BAND_AT - 1 ? 34 : 0);
  }
}
const TOP = ROWS[NROW - 1];
export const ROOF_V = TOP.v - 2.6 * TOP.R - 16;
const U_MIN = -2600, U_MAX = 4100, AISLE = 640;
const curvePath = (vv: (u: number) => number, uA: number, uB: number, step = 80) => {
  const pts: string[] = [];
  for (let u = uA; u < uB + step; u += step) pts.push(`${f1(u)} ${f1(vv(u))}`);
  return `M${pts.join(" L")}`;
};
/** the same curve as a continuation, walked from uB back to uA (to close a band) */
const revPath = (vv: (u: number) => number, uA: number, uB: number, step = 80) => {
  const pts: string[] = [];
  for (let u = uA; u < uB + step; u += step) pts.push(`${f1(u)} ${f1(vv(u))}`);
  return pts.reverse().join(" L");
};

// ---------------------------------------------------------------- sky (screen space)
export const Sky: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const g = goldAt(t), b = burstAt(t);
  const roof = toLayer(cam, [0, ROOF_V], P_ST)[1];
  const dx = -cam.cx * cam.z * 0.08;
  return (
    <g>
      <rect x={-60} y={-60} width={1200} height={2040} fill="url(#lp-sky)" />
      {/* the stadium's own light glowing up into the night haze */}
      <ellipse cx={540} cy={roof + 40} rx={1150} ry={560 * Math.max(0.5, cam.z)} fill="url(#lp-dome)" opacity={0.9 + 0.4 * b} />
      {g > 0 && <ellipse cx={540} cy={roof + 40} rx={1150} ry={600 * Math.max(0.5, cam.z)} fill="url(#lp-domegold)" opacity={g * (0.7 + 0.6 * b)} />}
      {/* slow drifting haze banks */}
      {[0, 1, 2, 3, 4].map((k) => {
        const w = 1500, x = ((((hash(k * 3.1) * w + dx * (0.6 + 0.3 * k) + t * (0.25 + 0.15 * hash(k))) % w) + w) % w) - 210;
        return <ellipse key={k} cx={x} cy={roof - 120 - 160 * hash(k * 1.7) * cam.z} rx={420 + 160 * hash(k * 2.3)} ry={90 + 50 * hash(k * 4.1)} fill="url(#lp-haze)" opacity={0.8} />;
      })}
    </g>
  );
};

// ---------------------------------------------------------------- back: far bowl rim (P_RIM) + floodlight towers (P_BACK)
export const TOWERS_U = [-1020, -500, 20, 540, 1060, 1580];
export const LAMP_V = -1500;
const rimV = (u: number) => { const q = (u - 300) / 2600; return -1130 - 300 * q * q; };
const towerLamp = (cam: Cam, j: number): V => toLayer(cam, [TOWERS_U[j], LAMP_V], P_BACK);
export const Back: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const g = goldAt(t), b = burstAt(t);
  const [rA, rB] = viewU(cam, P_RIM, 200);
  const rim = curvePath(rimV, rA, rB, 100), rim2 = curvePath((u) => rimV(u) - 26, rA, rB, 100);
  const truss: string[] = [];
  for (let u = Math.floor(rA / 70) * 70; u < rB; u += 70) truss.push(`M${u} ${f1(rimV(u))}L${u + 35} ${f1(rimV(u + 35) - 26)}L${u + 70} ${f1(rimV(u + 70))}`);
  const [tA, tB] = viewU(cam, P_BACK, 200);
  const lampC = mixHex("#e9eef6", "#ffe2a0", g);
  return (
    <g>
      {/* the far side of the bowl: a faint roof ring with its truss */}
      <g transform={camTransform(cam, P_RIM)}>
        <path d={`${rim} L${f1(rB)} -400 L${f1(rA)} -400Z`} fill="#101013" />
        <path d={truss.join("")} stroke="#2c2c34" strokeWidth={2} fill="none" />
        <path d={rim2} stroke="#3a3a44" strokeWidth={2.5} fill="none" />
        <path d={rim} stroke="#4a4a55" strokeWidth={2} fill="none" opacity={0.8} />
        {/* small service lights along the far rim */}
        <path d={Array.from({ length: Math.ceil((rB - rA) / 120) }, (_, i) => { const u = Math.floor(rA / 120) * 120 + i * 120; return `M${u} ${f1(rimV(u) + 8)}h3`; }).join("")} stroke={mixHex("#9a9aa6", GOLD, g)} strokeWidth={3} strokeLinecap="round" opacity={0.7} />
      </g>
      {/* the towers: lattice masts rising behind the roof, lamp banks above the frame top at the base framing */}
      <g transform={camTransform(cam, P_BACK)}>
        {TOWERS_U.map((u, j) => {
          if (u < tA - 300 || u > tB + 300) return null;
          const base = -900, top = LAMP_V + 50, w0 = 34, w1 = 12;
          const zig: string[] = [];
          for (let k = 0; k < 14; k++) {
            const y0 = lerp(base, top, k / 14), y1 = lerp(base, top, (k + 1) / 14), a0 = lerp(w0, w1, k / 14), a1 = lerp(w0, w1, (k + 1) / 14);
            zig.push(`M${f1(u - a0)} ${f1(y0)}L${f1(u + a1)} ${f1(y1)}M${f1(u + a0)} ${f1(y0)}L${f1(u - a1)} ${f1(y1)}`);
          }
          const lamps: string[] = [];
          for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) lamps.push(`M${u - 75 + 15 + c * 24} ${LAMP_V - 36 + 14 + r * 24}h6`);
          return (
            <g key={j}>
              <path d={`M${u - w0} ${base}L${u - w1} ${top}M${u + w0} ${base}L${u + w1} ${top}`} stroke="#3a3a44" strokeWidth={3} fill="none" />
              <path d={zig.join("")} stroke="#2a2a32" strokeWidth={1.6} fill="none" />
              {/* lamp bank */}
              <rect x={u - 82} y={LAMP_V - 44} width={164} height={90} rx={4} fill="#121216" stroke="#4a4a55" strokeWidth={2.5} />
              <ellipse cx={u} cy={LAMP_V} rx={300} ry={220} fill={g > 0.5 ? "url(#lp-lampgold)" : "url(#lp-lamp)"} opacity={0.38 + 0.4 * b} />
              <path d={lamps.join("")} stroke={lampC} strokeWidth={14} strokeLinecap="round" />
            </g>
          );
        })}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- crowd mood (per fan: everyone reacts at his own moment)
const crowdMood = (t: number): Mood => moodAt(Math.max(0, t));

type Flash = { x: number; y: number; r: number; k: number; star: boolean };
/** rim-light tones: cool floodlight, neutral, warm (sodium spill) */
const RIM_TONES = ["#8f9ab0", "#a2a2ac", "#bca07c"];
/** clothing shades (dark, night): near-black, charcoal, cool slate, warm brown */
const SHADES = ["#0c0c10", "#16161b", "#161a20", "#1d1a17"];
const SIGN_WORDS = ["GO 4", "", "#4", "RUN!", "", "GO!"];
export const Stands: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const [vA, vB] = viewU(cam, P_ST, 60);
  const uA = Math.max(U_MIN, vA), uB = Math.min(U_MAX, vB);
  const lb = loopAt(t), g = goldAt(t), b = burstAt(t);
  const post = t >= DROP;
  const F = post ? lerp(1, 0.3, lb) : crowdMood(t).flash;
  const youSX = cam.ax; // YOU is roughly where the camera aims: fans point toward that screen x
  const light = 0.85 + 0.35 * b + (post ? 0.12 * (1 - lb) : 0);
  const flashes: Flash[] = [];
  const torches: string[] = [], torchHalo: string[] = [], phones: string[] = [], phoneHalo: string[] = [];
  const extras: React.ReactNode[] = []; // flags + signs (lower tier, drawn with their row)
  const upper: React.ReactNode[] = [], lower: React.ReactNode[] = [];
  const aisleSteps: string[] = [];
  for (let r = NROW - 1; r >= 0; r--) {
    const row = ROWS[r], R = row.R, dx = row.dx, far = r >= BAND_AT;
    const out = far ? upper : lower;
    if (r === BAND_AT - 1) {
      // the concourse band between the lower and upper tier, with its LED ribbon (goes gold at the drop)
      const bot = (u: number) => ROWS[BAND_AT].v + cv(u, ROWS[BAND_AT].rf) + 1.2 * ROWS[BAND_AT].R, top = (u: number) => bot(u) + 26;
      const dTop = curvePath(bot, uA - 40, uB + 40);
      const dMid = curvePath((u) => bot(u) + 12, uA - 40, uB + 40);
      lower.push(
        <g key="band">
          <path d={`${dTop} L${f1(uB + 120)} ${f1(top(uB + 120) + 30)} L${f1(uA - 120)} ${f1(top(uA - 120) + 30)}Z`} fill="#0a0a0d" />
          <path d={dTop} stroke="#3a3a44" strokeWidth={1.6} fill="none" />
          <path d={dMid} stroke={mixHex("#2e2e37", GOLD, g)} strokeWidth={3} fill="none" opacity={0.6 + 0.4 * g} />
          {g > 0 && <path d={dMid} stroke={GOLD} strokeWidth={9} fill="none" opacity={g * (0.35 + 0.5 * b)} filter="url(#lp-b6)" />}
        </g>,
      );
    }
    const goldTint = g * 0.35;
    const rimC = RIM_TONES.map((c) => mixHex(mixHex("#1a1a20", c, row.lum * light), "#d0ae6a", goldTint));
    const fills: string[][] = SHADES.map(() => []), rims: string[][] = RIM_TONES.map(() => []);
    const limbs: string[] = [], limbRims: string[] = [], scarves: string[] = [], scarfBars: string[] = [];
    const i0 = Math.floor((uA - row.off) / dx) - 1, i1 = Math.ceil((uB - row.off) / dx) + 1;
    for (let i = i0; i <= i1; i++) {
      const k = r * 7919 + i * 13 + 0.5;
      const h1 = hash(k * 1.13), h2 = hash(k * 2.71), h3 = hash(k * 3.97), h4 = hash(k * 5.31), h5 = hash(k * 6.17), h6 = hash(k * 8.39), h7 = hash(k * 9.71);
      const u0 = i * dx + row.off + (h6 - 0.5) * 0.7 * dx;
      const am = (((u0 - 120) % AISLE) + AISLE) % AISLE;
      const inAisle = am < 1.4 * dx;
      // the aisles are empty except a few people standing on the steps
      if (inAisle && !(r < BAND_AT && h7 < 0.1 && am > 0.3 * dx && am < 1.1 * dx)) continue;
      if (!inAisle && h5 < 0.03) continue; // a few empty seats
      const u = u0;
      const Rk = R * (0.82 + 0.36 * h2);           // head size
      const shW = (1.3 + 0.5 * h7) * Rk;           // shoulder half-width
      const torso = (1.25 + 0.45 * h3) * Rk;       // sitting height
      let yb = row.v + cv(u, row.rf) + (h3 - 0.5) * 0.7 * R;
      // fans of the front rows leave their seats to rush the track (610-640), back for the loop
      if (post && r < 3 && h4 < 0.55) {
        const lv = sm(610 + h1 * 18, 622 + h1 * 18, t) * (1 - sm(800, 828, t));
        if (lv >= 1) continue;
        yb += lv * 2.2 * Rk;
      }
      const ph = h4 * TAU, fq = 0.36 + 0.26 * h6, ph2 = h1 * TAU;
      // each fan reacts a little late or early: his own mood clock
      const M = crowdMood(t - h6 * 16);
      let st: number, bob = 0, lean = (h1 - 0.5) * 0.35 * Rk, drop = 0, headLag = 0;
      let mode: "none" | "cheer" | "up" | "laugh" | "point" | "gasp" | "scarf" | "sign" | "flag" = "none";
      const postMode = post && h5 * 0.97 + 0.03 >= lb;
      const special = !far && r > 0 && r < 9 ? (h7 > 0.988 ? "flag" : h7 > 0.982 ? "sign" : h7 > 0.966 ? "scarf" : "") : "";
      if (postMode) {
        // everyone rises at once (tiny stagger, overshoot) and throws both arms up
        st = h1 < 0.3 || inAisle ? 1 : ease.back((t - DROP - h2 * 5) / 8);
        mode = special === "flag" || special === "sign" || special === "scarf" ? special : h3 < 0.32 ? "cheer" : "up";
        if (h4 < 0.5) bob = -Math.abs(Math.sin(t * fq + ph)) * 0.9 * Rk;
        headLag = 0.12 * Rk * Math.sin(t * fq + ph - 0.9);
      } else {
        const standW = post ? 0.3 : M.stand;
        st = inAisle ? 1 : clamp((standW - h1) * 12);
        const c = M.cheer * 0.62, l = M.laugh * 0.82, gs = t < 300 ? M.silent * 0.75 : 0;
        if (special === "flag") mode = "flag";
        else if (special === "sign" && M.silent < 0.5) mode = "sign";
        else if (h3 < c) mode = special === "scarf" ? "scarf" : "cheer";
        else if (h3 < c + l) mode = h2 < 0.32 ? "point" : "laugh";
        else if (h3 < c + l + gs) mode = "gasp";
        const energy = M.cheer + M.laugh * 0.8;
        if (mode === "cheer" || mode === "scarf") { bob = -Math.abs(Math.sin(t * fq + ph)) * (0.25 + 0.25 * h2) * Rk; headLag = 0.1 * Rk * Math.sin(t * fq + ph - 0.8); }
        else if (mode === "laugh" || mode === "point") {
          bob = -Math.abs(Math.sin(t * fq * 1.25 + ph)) * (0.35 + 0.3 * h2) * Rk;
          lean += 0.3 * Rk * Math.sin(t * fq * 0.6 + ph2);
          headLag = -0.18 * Rk * Math.abs(Math.sin(t * fq * 1.25 + ph - 0.6)); // head thrown back
        } else if (mode === "sign" || mode === "flag") bob = -Math.abs(Math.sin(t * fq + ph)) * 0.2 * Rk * energy;
        else bob = 0.04 * Rk * Math.sin(t * 0.07 + ph) * (1 - M.silent); // a still crowd
        if (t >= 300) drop = (0.3 + 0.2 * h6) * Rk * M.silent; // heads slightly lowered
      }
      const lift = st * (2.1 + 0.4 * h6) * Rk;
      const x = u;
      const ysh = yb - torso - lift + bob + drop * 0.35;
      const hx = x + lean + (h7 - 0.5) * 0.25 * Rk, yh = ysh - (0.95 + 0.12 * h1) * Rk + drop + headLag;
      const sh = Math.floor(h5 * 4) % 4, tone = Math.floor(h2 * 3) % 3;
      // body: shoulders + torso (the row in front hides the rest); aisle standers get legs down to the step
      const q = 0.55 * Rk, slope = (0.4 + 0.25 * h4) * Rk;
      const top = `M${f1(x - shW)} ${f1(ysh + slope + 0.2 * Rk)}Q${f1(x - shW)} ${f1(ysh)} ${f1(x - q)} ${f1(ysh)}H${f1(x + q)}Q${f1(x + shW)} ${f1(ysh)} ${f1(x + shW)} ${f1(ysh + slope + 0.2 * Rk)}`;
      const bottom = inAisle ? ysh + 2.4 * Rk : yb + Rk;
      fills[sh].push(`${top}V${f1(bottom)}H${f1(x - shW)}Z`);
      if (inAisle) limbs.push(`M${f1(x - 0.5 * Rk)} ${f1(bottom)}L${f1(x - 0.7 * Rk)} ${f1(yb + 2.2 * Rk)}M${f1(x + 0.5 * Rk)} ${f1(bottom)}L${f1(x + 0.6 * Rk)} ${f1(yb + 2.2 * Rk)}`);
      // head (+ a cap brim or a bun on some) in the clothes' shade
      fills[sh].push(`M${f1(hx - Rk)} ${f1(yh)}a${f1(Rk)} ${f1(Rk * 1.06)} 0 1 0 ${f1(2 * Rk)} 0a${f1(Rk)} ${f1(Rk * 1.06)} 0 1 0 ${f1(-2 * Rk)} 0`);
      if (h6 > 0.9) fills[sh].push(`M${f1(hx - 0.2 * Rk)} ${f1(yh - 1.1 * Rk)}a${f1(0.45 * Rk)} ${f1(0.45 * Rk)} 0 1 0 0.1 0Z`);
      // rim light from the floodlights above: the lit side of the head and the shoulder line
      const side = h4 < 0.5 ? -1 : 1, a0 = side < 0 ? Math.PI * 1.08 : Math.PI * 1.32, a1 = side < 0 ? Math.PI * 1.68 : Math.PI * 1.92;
      rims[tone].push(`M${f1(hx + Math.cos(a0) * Rk)} ${f1(yh + Math.sin(a0) * Rk)}A${f1(Rk)} ${f1(Rk)} 0 0 1 ${f1(hx + Math.cos(a1) * Rk)} ${f1(yh + Math.sin(a1) * Rk)}`);
      rims[tone].push(side < 0 ? `M${f1(x - shW)} ${f1(ysh + slope)}Q${f1(x - shW)} ${f1(ysh)} ${f1(x - q)} ${f1(ysh)}H${f1(x)}` : `M${f1(x)} ${f1(ysh)}H${f1(x + q)}Q${f1(x + shW)} ${f1(ysh)} ${f1(x + shW)} ${f1(ysh + slope)}`);
      if (h6 > 0.82 && h6 <= 0.9) rims[tone].push(`M${f1(hx - side * 0.2 * Rk)} ${f1(yh - 0.35 * Rk)}h${f1(side * 1.5 * Rk)}`); // cap brim
      const sL: V = [x - 0.9 * shW, ysh + 0.25 * Rk], sR: V = [x + 0.9 * shW, ysh + 0.25 * Rk];
      const arm = (s: V, e: V, h: V) => { const d = `M${f1(s[0])} ${f1(s[1])}L${f1(e[0])} ${f1(e[1])}L${f1(h[0])} ${f1(h[1])}`; limbs.push(d); if (!far) limbRims.push(d); };
      let hand: V | null = null;
      const p = Math.sin(t * fq * 1.15 + ph2), p2 = Math.sin(t * fq * 1.05 + ph2 + 1.3 + h3);
      if (mode === "cheer") {
        const two = h2 > 0.35 || postMode;
        const hR: V = [sR[0] + (0.4 + 0.2 * p) * Rk, sR[1] - (1.9 + 0.7 * p) * Rk];
        arm(sR, [sR[0] + 0.9 * Rk, sR[1] - (0.8 + 0.35 * p) * Rk], hR);
        if (two) arm(sL, [sL[0] - 0.9 * Rk, sL[1] - (0.8 + 0.35 * p2) * Rk], [sL[0] - (0.4 + 0.2 * p2) * Rk, sL[1] - (1.9 + 0.7 * p2) * Rk]);
        hand = hR;
      } else if (mode === "up") {
        const w = Math.sin(t * fq * 0.8 + ph2);
        const hL: V = [sL[0] - (0.7 + 0.4 * w) * Rk, sL[1] - (2.4 + 0.2 * h1) * Rk + 0.25 * Rk * Math.abs(w)], hR: V = [sR[0] + (0.7 - 0.4 * w) * Rk, sR[1] - (2.4 + 0.2 * h3) * Rk + 0.25 * Rk * Math.abs(w)];
        arm(sL, [sL[0] - 0.6 * Rk, sL[1] - 1.25 * Rk], hL);
        arm(sR, [sR[0] + 0.6 * Rk, sR[1] - 1.25 * Rk], hR);
        hand = h1 < 0.5 ? hL : hR;
      } else if (mode === "point") {
        // one arm straight out and down toward the track, toward YOU; the other hand on the belly
        const sx = cam.ax + (x - cam.cx * P_ST) * cam.z, dir = sx < youSX ? 1 : -1, s = dir > 0 ? sR : sL, o = dir > 0 ? sL : sR;
        const jab = 0.25 * Rk * Math.sin(t * fq * 2.2 + ph2);
        arm(s, [s[0] + dir * 1.3 * Rk, s[1] + 0.25 * Rk], [s[0] + dir * (2.7 * Rk + jab), s[1] + (0.55 + 0.2 * h3) * Rk]);
        arm(o, [o[0] - dir * 0.2 * Rk, o[1] + 1.1 * Rk], [x - dir * 0.1 * Rk, o[1] + 1.3 * Rk]);
      } else if (mode === "laugh") {
        // doubled over: hands on the belly / slapping the knee
        const sl = 0.3 * Rk * Math.abs(Math.sin(t * fq * 1.25 + ph));
        arm(sL, [sL[0] - 0.25 * Rk, sL[1] + 1.1 * Rk], [x - 0.3 * Rk, sL[1] + 1.35 * Rk + sl]);
        if (h1 > 0.5) arm(sR, [sR[0] + 0.25 * Rk, sR[1] + 1.1 * Rk], [x + 0.3 * Rk, sR[1] + 1.35 * Rk + sl]);
      } else if (mode === "gasp") {
        // hands on the head, each fan at his own moment
        const up = clamp((t - 34 - h6 * 30) / 5);
        if (up > 0) {
          arm(sL, [lerp(sL[0] - 0.3 * Rk, x - 1.9 * Rk, up), lerp(sL[1] + Rk, yh, up)], [lerp(sL[0], hx - 0.75 * Rk, up), lerp(sL[1] + 1.4 * Rk, yh - 0.75 * Rk, up)]);
          arm(sR, [lerp(sR[0] + 0.3 * Rk, x + 1.9 * Rk, up), lerp(sR[1] + Rk, yh, up)], [lerp(sR[0], hx + 0.75 * Rk, up), lerp(sR[1] + 1.4 * Rk, yh - 0.75 * Rk, up)]);
        }
      } else if (mode === "scarf") {
        // a supporters' scarf stretched above the head
        const yS = yh - (1.6 + 0.35 * p) * Rk, xL = x - 2.1 * Rk, xR = x + 2.1 * Rk;
        arm(sL, [sL[0] - 0.7 * Rk, sL[1] - 0.9 * Rk], [xL, yS]);
        arm(sR, [sR[0] + 0.7 * Rk, sR[1] - 0.9 * Rk], [xR, yS]);
        scarves.push(`M${f1(xL - 0.6 * Rk)} ${f1(yS - 0.3 * Rk)}H${f1(xR + 0.6 * Rk)}v${f1(0.65 * Rk)}H${f1(xL - 0.6 * Rk)}Z`);
        for (let s = 0; s < 4; s++) scarfBars.push(`M${f1(xL + (s + 0.25) * 1.05 * Rk)} ${f1(yS - 0.3 * Rk)}v${f1(0.65 * Rk)}`);
      } else if (mode === "sign" || mode === "flag") {
        const raise = mode === "sign" ? 1 : 1 - 0.4 * M.silent;
        const hy = yh - (1.5 * raise + 0.25 * p) * Rk;
        if (mode === "sign") {
          arm(sL, [sL[0] - 0.6 * Rk, sL[1] - 0.9 * Rk], [x - 1.3 * Rk, hy]);
          arm(sR, [sR[0] + 0.6 * Rk, sR[1] - 0.9 * Rk], [x + 1.3 * Rk, hy]);
          const w = 5.2 * Rk, hh = 2.9 * Rk, word = SIGN_WORDS[Math.floor(h1 * SIGN_WORDS.length)];
          extras.push(
            <g key={`s${k}`} transform={`translate(${f1(x)} ${f1(hy - hh * 0.55)}) rotate(${f1((h3 - 0.5) * 10 + 3 * p)})`}>
              <rect x={-w / 2} y={-hh / 2} width={w} height={hh} fill={mixHex("#26262d", "#6c6c76", row.lum * light)} stroke={rimC[1]} strokeWidth={0.12 * R} />
              {word && <text x={0} y={hh * 0.22} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={1.6 * Rk} fill="#121216">{word}</text>}
            </g>,
          );
        } else {
          // a flag on a pole, waving with the crowd's energy
          const en = clamp(M.cheer + M.laugh * 0.6 + (postMode ? 1 : 0)), hxF = x + 0.9 * Rk;
          arm(sR, [sR[0] + 0.5 * Rk, sR[1] - 0.9 * Rk], [hxF, hy]);
          const pt = hy - 6.5 * Rk, fw = 5 * Rk, fh = 3 * Rk;
          limbs.push(`M${f1(hxF)} ${f1(hy + 2 * Rk)}V${f1(pt)}`);
          const wv = (s: number) => (0.5 + 0.5 * en) * Rk * 0.8 * Math.sin(t * 0.22 + ph - s * 2.4) * s;
          const sag = (1 - en) * 1.6 * Rk;
          const pts: string[] = [];
          for (let s = 0; s <= 4; s++) pts.push(`${f1(hxF + (s / 4) * fw * (1 - 0.25 * (1 - en)))} ${f1(pt + wv(s / 4) + sag * (s / 4))}`);
          const bot: string[] = [];
          for (let s = 4; s >= 0; s--) bot.push(`${f1(hxF + (s / 4) * fw * (1 - 0.25 * (1 - en)))} ${f1(pt + fh + wv(s / 4) + sag * (s / 4) * 1.4)}`);
          extras.push(
            <g key={`f${k}`}>
              <path d={`M${pts.join(" L")} L${bot.join(" L")}Z`} fill={mixHex("#1c1c22", "#4a4a54", row.lum * light)} stroke={rimC[tone]} strokeWidth={0.1 * R} />
              <path d={`M${f1(hxF)} ${f1(pt + fh * 0.5 + wv(0))}L${f1(hxF + fw * 0.95)} ${f1(pt + fh * 0.5 + wv(0.95) + sag)}`} stroke="#101014" strokeWidth={0.6 * Rk} opacity={0.6} />
            </g>,
          );
        }
      }
      // a few phone screens held up to film (before the drop: small, cool)
      if (!post && !far && h6 < 0.018 && mode !== "gasp") {
        const px = x + side * 0.6 * Rk, py = ysh - 0.4 * Rk + bob * 0.3;
        if (!hand) arm(side < 0 ? sL : sR, [px + side * 0.9 * Rk, ysh + 1.2 * Rk], [px, py + 0.4 * Rk]);
        phones.push(`M${f1(px - 0.35 * Rk)} ${f1(py - 0.55 * Rk)}h${f1(0.7 * Rk)}v${f1(1.1 * Rk)}h${f1(-0.7 * Rk)}Z`);
        phoneHalo.push(`M${f1(px - 2.2 * Rk)} ${f1(py)}a${f1(2.2 * Rk)} ${f1(2.2 * Rk)} 0 1 0 ${f1(4.4 * Rk)} 0a${f1(2.2 * Rk)} ${f1(2.2 * Rk)} 0 1 0 ${f1(-4.4 * Rk)} 0`);
      }
      // phone torches held up after the drop
      if (postMode && hand && h2 < 0.16 && st > 0.5 && r > 2) {
        torches.push(`M${f1(hand[0] - 0.3 * Rk)} ${f1(hand[1] - 0.3 * Rk)}h${f1(0.6 * Rk)}`);
        torchHalo.push(`M${f1(hand[0] - 1.3 * Rk)} ${f1(hand[1] - 0.3 * Rk)}a${f1(1.3 * Rk)} ${f1(1.3 * Rk)} 0 1 0 ${f1(2.6 * Rk)} 0a${f1(1.3 * Rk)} ${f1(1.3 * Rk)} 0 1 0 ${f1(-2.6 * Rk)} 0`);
      }
      // camera / phone flashes
      const fp: V = hand ? [hand[0], hand[1] - 0.4 * Rk] : [hx + (h1 - 0.5) * Rk, yh - 1.4 * Rk];
      if (hash(k * 9.13) < 0.36 * F + 0.006) {
        const per = 44 - 16 * F, fr = (t + hash(k * 7.31) * per) % per;
        if (fr < 1.6) flashes.push({ x: fp[0], y: fp[1], r: Rk, k: 1 - fr / 1.6, star: hash(k * 3.3) < 0.3 });
      }
      if (post && t < DROP + 20 && hash(k * 4.1) < 0.4) {
        const t0 = DROP + Math.pow(hash(k * 6.6), 1.6) * 16, fr = t - t0;
        if (fr >= 0 && fr < 2) flashes.push({ x: fp[0], y: fp[1], r: Rk, k: 1 - fr / 2, star: hash(k * 3.3) < 0.4 });
      }
    }
    // aisle stairs of this row
    for (let a0 = Math.floor((uA - 120) / AISLE) * AISLE + 120; a0 < uB + AISLE; a0 += AISLE) {
      const ac = a0 + 0.7 * dx;
      aisleSteps.push(`M${f1(ac - 0.7 * dx)} ${f1(row.v + cv(ac, row.rf) + 0.9 * R)}h${f1(1.4 * dx)}`);
    }
    const limbShade = far ? "#0e0e12" : "#17171c";
    out.push(
      <g key={r}>
        {fills.map((d, s) => (d.length ? <path key={s} d={d.join("")} fill={far ? mixHex(SHADES[s], "#08080a", 0.4) : SHADES[s]} /> : null))}
        <path d={limbs.join("")} fill="none" stroke={limbShade} strokeWidth={0.42 * R} strokeLinecap="round" strokeLinejoin="round" />
        {scarves.length > 0 && <path d={scarves.join("")} fill={mixHex("#22222a", "#585862", row.lum * light)} />}
        {scarfBars.length > 0 && <path d={scarfBars.join("")} stroke="#141418" strokeWidth={0.3 * R} opacity={0.8} />}
        {(!far || cam.z >= 0.75) && rims.map((d, s) => (d.length ? <path key={s} d={d.join("")} fill="none" stroke={rimC[s]} strokeWidth={(far ? 0.16 : 0.2) * R} strokeLinecap="round" /> : null))}
        {limbRims.length > 0 && <path d={limbRims.join("")} fill="none" stroke={rimC[1]} strokeWidth={0.12 * R} strokeLinecap="round" strokeLinejoin="round" opacity={0.75} transform={`translate(0 ${f1(-0.12 * R)})`} />}
        {extras.splice(0)}
      </g>,
    );
  }
  const facadeTop = (u: number) => ROWS[0].v + cv(u, 0) - 0.15 * ROWS[0].R;
  const roofBot = (u: number) => ROOF_V + cv(u, 1);
  const bandV = (u: number) => ROWS[BAND_AT].v + cv(u, ROWS[BAND_AT].rf) + 1.2 * ROWS[BAND_AT].R;
  const lightsRoof: string[] = [];
  for (let u = Math.floor(uA / 90) * 90; u < uB; u += 90) lightsRoof.push(`M${u} ${f1(roofBot(u) - 5)}h4`);
  const fogTop = ROOF_V - 30, fogBot = -400;
  const roofD = curvePath(roofBot, vA - 100, vB + 100);
  return (
    <g transform={camTransform(cam, P_ST)}>
      {/* the back wall of the tiers (what shows between heads) */}
      <path d={`${roofD} L${f1(vB + 100)} -380 L${f1(vA - 100)} -380Z`} fill="#0c0c0f" />
      {/* the bright haze behind the upper tier: those fans read as silhouettes against it */}
      <path d={`${roofD} L${revPath(bandV, vA - 100, vB + 100)}Z`} fill="url(#lp-uphaze)" />
      <path d={aisleSteps.join("")} stroke="#2a2a32" strokeWidth={2} />
      {cam.z >= 0.75 ? <g filter="url(#lp-b1)">{upper}</g> : upper}
      {/* haze in front of the upper tier pushes it back */}
      <path d={`${roofD} L${revPath(bandV, vA - 100, vB + 100)}Z`} fill="#3a3a46" opacity={0.16} />
      {lower}
      {/* the roof canopy */}
      <path d={`${roofD} L${f1(vB + 100)} ${f1(roofBot(vB + 100) - 120)} L${f1(vA - 100)} ${f1(roofBot(vA - 100) - 120)}Z`} fill="#0a0a0d" />
      <path d={curvePath((u) => roofBot(u) - 22, vA - 100, vB + 100)} stroke="#2e2e36" strokeWidth={2} fill="none" />
      <path d={roofD} stroke="#50505c" strokeWidth={2.4} fill="none" />
      <path d={lightsRoof.join("")} stroke={mixHex("#b8bcc8", GOLD, g)} strokeWidth={4} strokeLinecap="round" opacity={0.75} />
      {/* depth haze: lighter high up, a little darker at the very front so the runners read */}
      <rect x={vA - 100} y={fogTop} width={vB - vA + 200} height={fogBot - fogTop} fill="url(#lp-standfog)" />
      {/* the front wall of the stands */}
      <path d={`${curvePath(facadeTop, vA - 100, vB + 100)} L${f1(vB + 100)} -380 L${f1(vA - 100)} -380Z`} fill="#0b0b0e" />
      <path d={curvePath(facadeTop, vA - 100, vB + 100)} stroke="#4c4c58" strokeWidth={2.2} fill="none" />
      {/* phones + flashes */}
      {phoneHalo.length > 0 && <path d={phoneHalo.join("")} fill="#c8d6f0" opacity={0.1} />}
      {phones.length > 0 && <path d={phones.join("")} fill="#dfe8f8" opacity={0.85} />}
      {torchHalo.length > 0 && <path d={torchHalo.join("")} fill="#fff2c8" opacity={0.16 * (1 - lb)} />}
      {torches.length > 0 && <path d={torches.join("")} stroke="#fffbea" strokeWidth={0.75 * ROWS[6].R} strokeLinecap="round" opacity={0.85 * (1 - lb)} />}
      {flashes.map((f, i) => <circle key={i} cx={f1(f.x)} cy={f1(f.y)} r={f1(f.r * (3.5 + 3.5 * f.k))} fill="url(#lp-flash)" opacity={f.k} />)}
      {flashes.some((f) => f.star) && (
        <path d={flashes.filter((f) => f.star).map((f) => { const L = f.r * 3.4 * f.k; return `M${f1(f.x - L)} ${f1(f.y)}h${f1(2 * L)}M${f1(f.x)} ${f1(f.y - L)}v${f1(2 * L)}`; }).join("")} stroke="#ffffff" strokeWidth={1.2} opacity={0.9} />
      )}
    </g>
  );
};

// ---------------------------------------------------------------- floodlight beams (screen space, in front of the stands)
/** world x on the track where tower j's two beams land (they sweep at the drop) */
export const beamTargets = (t: number, j: number): [number, number] => {
  const sw = sm(DROP, DROP + 14, t) * (1 - sm(800, 832, t));
  const base = TOWERS_U[j] + 1050;
  const s = sw * 520 * Math.sin((t - DROP) * 0.045 + j * 1.7);
  return [base - 300 + s, base + 320 - s * 0.7];
};
export const Beams: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const g = goldAt(t), b = burstAt(t);
  const out: React.ReactNode[] = [];
  TOWERS_U.forEach((_, j) => {
    const S = towerLamp(cam, j);
    beamTargets(t, j).forEach((tx, k) => {
      const T = toScreen(cam, [tx, -230]);
      if (Math.max(S[0], T[0]) < -500 || Math.min(S[0], T[0]) > 1580) return;
      const dx = T[0] - S[0], dy = T[1] - S[1], n = Math.hypot(dx, dy) || 1, px = -dy / n, py = dx / n;
      const w0 = 46 * cam.z, w1 = 300 * cam.z, wc = 0.35;
      const quad = (a: number, c: number) => `M${f1(S[0] + px * a)} ${f1(S[1] + py * a)}L${f1(T[0] + px * c)} ${f1(T[1] + py * c)}L${f1(T[0] - px * c)} ${f1(T[1] - py * c)}L${f1(S[0] - px * a)} ${f1(S[1] - py * a)}Z`;
      const flick = 0.92 + 0.08 * Math.sin(t * 0.07 + j * 2 + k);
      const op = (0.2 + 0.1 * k) * flick * (1 + 1.2 * b);
      out.push(
        <g key={`${j}-${k}`}>
          <path d={quad(w0, w1)} fill="url(#lp-beam)" opacity={op * (1 - g)} />
          <path d={quad(w0 * wc, w1 * wc)} fill="url(#lp-beam)" opacity={op * 0.8 * (1 - g)} />
          {g > 0 && <path d={quad(w0, w1)} fill="url(#lp-beamgold)" opacity={op * g * 1.1} />}
          {g > 0 && <path d={quad(w0 * wc, w1 * wc)} fill="url(#lp-beamgold)" opacity={op * 0.9 * g} />}
        </g>,
      );
    });
  });
  return <g filter="url(#lp-b12)" style={{ mixBlendMode: "screen" }}>{out}</g>;
};

// ---------------------------------------------------------------- the LED scoreboard
export const SCORE_U = 530, SCORE_V = -870, SCORE_W = 560, SCORE_H = 250;
const flapChars = "ABCDEFGHIJKLMNOPRSTUVWXYZ0123456789#";
/** board state for sound: "clock" | "dnf" | "flash" | "last" */
export const boardState = (t: number) => (t < 40 || t >= 815 ? "clock" : t < DROP ? "dnf" : t < 640 ? "flash" : "last");
export const Scoreboard: React.FC<{ t: number; cam: Cam; u?: number; v?: number; P?: number }> = ({ t, cam, u = SCORE_U, v = SCORE_V, P = P_SCORE }) => {
  const W = SCORE_W, H = SCORE_H, st = boardState(t);
  const flick = (a: number) => t >= a && t < a + 3; // a short blank while the board switches
  const blank = flick(40) || flick(815);
  const glowT = (s: string, x: number, y: number, size: number, fill: string, anchor: "middle" | "start" = "middle", ls = 2) => (
    <g>
      <text x={x} y={y} textAnchor={anchor} fontFamily={SANS} fontWeight={800} fontSize={size} letterSpacing={ls} fill={fill} filter="url(#lp-b6)" opacity={0.75}>{s}</text>
      <text x={x} y={y} textAnchor={anchor} fontFamily={SANS} fontWeight={800} fontSize={size} letterSpacing={ls} fill={fill}>{s}</text>
    </g>
  );
  let body: React.ReactNode = null;
  if (!blank && st === "clock") {
    const tt = t >= 815 ? t - 840 : t, secs = 31.2 + tt / 30;
    const clock = `0:${secs.toFixed(2).padStart(5, "0")}`;
    body = (
      <g>
        {glowT(clock, 0, 48, 92, "#e8e8f0", "middle", 6)}
        {[1, 2, 3, 4, 5, 6].map((n, i) => <g key={n}>{glowT(String(n), -150 + i * 60, 100, 30, n === 4 ? ORANGE : "#9a9aa6")}</g>)}
      </g>
    );
  } else if (!blank && st === "dnf") {
    const on = (t - 40) % 26 < 17;
    body = (
      <g>
        {[0, 1].map((L) => (
          <text key={L} x={0} y={78} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={96} letterSpacing={4} filter={L ? undefined : "url(#lp-b6)"} opacity={L ? 1 : 0.75}>
            <tspan fill="#ececf2">#4 · </tspan><tspan fill={RED} fillOpacity={on ? 1 : 0.07}>DNF?</tspan>
          </text>
        ))}
      </g>
    );
  } else if (st === "last") {
    const s = "#4 · LAST PLACE", cw = 34;
    body = (
      <g>
        {s.split("").map((ch, i) => {
          const p = clamp((t - 640 - i * 1.6) / 7);
          const x = (i - (s.length - 1) / 2) * cw;
          const tile = <rect x={x - cw / 2 + 2} y={20} width={cw - 4} height={74} rx={3} fill="#121216" stroke="#2a2a32" strokeWidth={1} />;
          if (p <= 0) return <g key={i}>{tile}</g>;
          const flipping = p < 0.6, g2 = flipping ? flapChars[Math.floor(hash(i * 7 + Math.floor(t)) * flapChars.length)] : ch;
          const sy = flipping ? Math.abs(Math.cos(p * 10)) : ease.back((p - 0.6) / 0.4);
          return (
            <g key={i}>
              {tile}
              {ch !== " " && <g transform={`translate(${x} 57) scale(1 ${Math.max(0.02, sy).toFixed(3)}) translate(${-x} -57)`}>{glowT(g2, x, 79, 60, flipping ? "#c8b070" : GOLD, "middle", 0)}</g>}
              <path d={`M${x - cw / 2 + 2} 57h${cw - 4}`} stroke="#000" strokeWidth={1.6} opacity={0.8} />
            </g>
          );
        })}
      </g>
    );
  }
  // the drop flash: strobing, decaying, then a gold halo that stays
  const fl = t >= DROP && t < 670 ? Math.exp(-(t - DROP) / 22) * (Math.floor((t - DROP) / 2) % 2 ? 0.35 : 1) : 0;
  const halo = goldAt(t) * (st === "last" || st === "flash" ? 1 : 0);
  return (
    <g transform={camTransform(cam, P)}>
      <g transform={`translate(${u} ${v})`}>
        {/* hung from the roof */}
        <path d={`M${-W * 0.35} ${-H / 2}V${ROOF_V - v - 20}M${W * 0.35} ${-H / 2}V${ROOF_V - v - 20}`} stroke="#3a3a44" strokeWidth={3} />
        {halo > 0 && <ellipse cx={0} cy={0} rx={W * 0.95} ry={H * 1.2} fill="url(#lp-goldglow)" opacity={halo * (0.35 + 0.65 * fl)} />}
        <rect x={-W / 2 - 10} y={-H / 2 - 10} width={W + 20} height={H + 20} rx={10} fill="#0a0a0d" stroke="#55555f" strokeWidth={3} />
        <rect x={-W / 2} y={-H / 2} width={W} height={H} rx={4} fill="url(#lp-board)" />
        {glowT("400 M FINAL", 0, -H / 2 + 50, 36, st === "last" ? GOLD : "#c8c8d2", "middle", 8)}
        <path d={`M${-W / 2 + 20} ${-H / 2 + 70}H${W / 2 - 20}`} stroke="#3a3a44" strokeWidth={2} />
        {body}
        {fl > 0 && <rect x={-W / 2} y={-H / 2} width={W} height={H} rx={4} fill={t < DROP + 8 ? "#ffffff" : "#ffe08a"} opacity={0.85 * fl} />}
        <rect x={-W / 2} y={-H / 2} width={W} height={H} rx={4} fill="url(#lp-led)" />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- the track (world space)
/** ground perspective: a point of the track drawn at depth y slides toward the frame's vanishing point (YOU's lane y = 0 never
 *  moves). Used for the lines that cross the lanes (finish, start, lane numbers, blocks); export so far-lane figures can use it. */
export const PERSP_K = 0.1;
export const perspX = (cam: Cam, x: number, y: number) => x + (cam.cx + (540 - cam.ax) / cam.z - x) * PERSP_K * (y / TRACK_FAR);
const finishPoly = (cam: Cam, x: number, w0: number, w1: number) => {
  const n = perspX(cam, x, TRACK_NEAR), f = perspX(cam, x, TRACK_FAR);
  return `M${f1(n - w0)} ${TRACK_NEAR}L${f1(n + w0)} ${TRACK_NEAR}L${f1(f + w1)} ${TRACK_FAR}L${f1(f - w1)} ${TRACK_FAR}Z`;
};
export const Track: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const [a, b0] = viewU(cam, 1, 400);
  const x0 = Math.max(-3200, a), x1 = Math.min(5800, b0);
  const g = goldAt(t), bu = burstAt(t);
  const lines: React.ReactNode[] = [];
  LANE_BOUND.forEach((y, i) => {
    const s = i === 0 ? 1 : DEPTH_SC[i - 1] ?? 0.62, w = 3.4 * s * s;
    lines.push(<path key={i} d={`M${x0} ${y}H${x1}`} stroke="#d0d0da" strokeWidth={w} opacity={i === 6 ? 0.35 : 0.62 - i * 0.05} />);
  });
  // distance marks every 100 (on the near kerb and the first lane line), longer every 500
  const ticks: string[] = [];
  for (let x = Math.ceil(x0 / 100) * 100; x <= x1; x += 100) {
    const big = x % 500 === 0;
    ticks.push(`M${x} ${TRACK_NEAR + 2}v${big ? 22 : 11}M${x} ${LANE_BOUND[1] - (big ? 8 : 4)}v${big ? 16 : 8}`);
  }
  // light pools under the beams
  const pools: React.ReactNode[] = [];
  TOWERS_U.forEach((_, j) => beamTargets(t, j).forEach((tx, k) => {
    if (tx < x0 - 600 || tx > x1 + 600) return;
    pools.push(<ellipse key={`${j}${k}`} cx={tx} cy={-190} rx={520} ry={210} fill="url(#lp-pool)" opacity={(1 - g) * (1 + bu)} />);
    if (g > 0) pools.push(<ellipse key={`g${j}${k}`} cx={tx} cy={-190} rx={520} ry={210} fill="url(#lp-poolgold)" opacity={g * (1 + bu)} />);
  }));
  const numbers = (x: number, key: string, op: number) => LANE_ORDER.map((n, d) => {
    const yc = d === 0 ? 0 : (LANE_BOUND[d] + LANE_BOUND[d + 1]) / 2, s = DEPTH_SC[d];
    return (
      <text key={`${key}${n}`} x={0} y={0} transform={`translate(${f1(perspX(cam, x, yc))} ${yc + 22 * s}) scale(1 0.4)`} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={112 * s} fill="#c4c4ce" opacity={op}>{n}</text>
    );
  });
  // starting blocks (side view: a rail and two raked pedals) just behind the start line
  const blocks: string[] = [];
  LANE_ORDER.forEach((_, d) => {
    const yc = d === 0 ? 0 : (LANE_BOUND[d] + LANE_BOUND[d + 1]) / 2, s = DEPTH_SC[d], X = perspX(cam, START_LINE_X, yc) - 40 * s;
    blocks.push(`M${f1(X - 150 * s)} ${f1(yc)}H${f1(X)}`);
    for (const p of [60, 115]) blocks.push(`M${f1(X - p * s)} ${f1(yc)}l${f1(-14 * s)} ${f1(-30 * s)}l${f1(9 * s)} ${f1(-3 * s)}l${f1(14 * s)} ${f1(32 * s)}`);
  });
  const FX = FINISH_X;
  const ring = t >= DROP && t < DROP + 30 ? (t - DROP) / 30 : -1;
  const breathe = 0.85 + 0.15 * Math.sin(t * 0.15);
  return (
    <g transform={camTransform(cam)}>
      <rect x={x0} y={TRACK_FAR} width={x1 - x0} height={TRACK_NEAR - TRACK_FAR} fill="url(#lp-track)" />
      {pools}
      {lines}
      <path d={ticks.join("")} stroke="#c8c8d2" strokeWidth={2.4} opacity={0.5} />
      {/* the inner kerb + the dark infield in front of the camera */}
      <rect x={x0} y={TRACK_NEAR + 2} width={x1 - x0} height={3000} fill="url(#lp-infield)" />
      {/* faint mowing stripes on the infield grass */}
      <path d={Array.from({ length: Math.ceil((x1 - x0) / 360) + 2 }, (_, i) => { const X = Math.floor(x0 / 360) * 360 + i * 360; return `M${X} ${TRACK_NEAR + 16}h180l340 3000h-180Z`; }).join("")} fill="#ffffff" opacity={0.018} />
      <rect x={x0} y={TRACK_NEAR + 2} width={x1 - x0} height={14} fill="#1e1e24" />
      <path d={`M${x0} ${TRACK_NEAR + 2}H${x1}M${x0} ${TRACK_NEAR + 16}H${x1}`} stroke="#5a5a66" strokeWidth={1.6} />
      {/* lane numbers: behind the start line + just past the finish line */}
      {START_LINE_X - 260 > x0 - 300 && START_LINE_X - 260 < x1 + 300 && numbers(START_LINE_X - 260, "s", 0.5)}
      {FX + 130 > x0 - 300 && FX + 130 < x1 + 300 && numbers(FX + 130, "f", 0.45)}
      {/* the start line + blocks (the loop shot) */}
      {START_LINE_X > x0 - 400 && START_LINE_X < x1 + 400 && (
        <g>
          <path d={finishPoly(cam, START_LINE_X, 6, 3)} fill="#b8b8c4" opacity={0.75} />
          <path d={blocks.join("")} stroke="#8c8c98" strokeWidth={3} fill="none" strokeLinejoin="round" />
        </g>
      )}
      {/* THE FINISH LINE: white, bursts gold at the drop and keeps glowing */}
      {FX > x0 - 1200 && FX < x1 + 1200 && (
        <g>
          {g > 0 && <ellipse cx={perspX(cam, FX, -190)} cy={-190} rx={620} ry={330} fill="url(#lp-goldglow)" opacity={g * (0.45 * breathe + 0.55 * bu)} />}
          {g > 0 && <rect x={perspX(cam, FX, TRACK_FAR) - 70} y={-1500} width={140} height={1500 + TRACK_FAR + 10} fill="url(#lp-curtain)" opacity={g * (0.25 + 0.75 * bu)} filter="url(#lp-b12)" />}
          {ring >= 0 && <ellipse cx={perspX(cam, FX, -190)} cy={-190} rx={60 + ring * 1500} ry={(60 + ring * 1500) * 0.3} fill="none" stroke={GOLD} strokeWidth={10 * (1 - ring) + 2} opacity={0.75 * (1 - ring)} filter="url(#lp-b3)" />}
          <path d={finishPoly(cam, FX, 22, 12)} fill={g > 0 ? GOLD : "#ffffff"} opacity={0.35 + 0.3 * g} filter="url(#lp-b6)" />
          <path d={finishPoly(cam, FX, 9, 4.5)} fill="#f4f4f8" />
          {g > 0 && <path d={finishPoly(cam, FX, 9, 4.5)} fill={GOLD} opacity={g} />}
          {g > 0 && <path d={finishPoly(cam, FX, 3, 1.5)} fill="#fff6d8" opacity={g} />}
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- the barrier between stands and track (fans climb over it)
export const Barrier: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const [a, b0] = viewU(cam, 1, 400);
  const x0 = Math.max(-3200, a), x1 = Math.min(5800, b0);
  const g = goldAt(t), bu = burstAt(t);
  const seps: string[] = [];
  for (let x = Math.ceil(x0 / 320) * 320; x <= x1; x += 320) seps.push(`M${x} ${BARRIER_TOP + 4}V${TRACK_FAR}`);
  const FX = FINISH_X;
  return (
    <g transform={camTransform(cam)}>
      {/* the photo-finish post behind the barrier, on the line */}
      {FX > x0 - 200 && FX < x1 + 200 && (
        <g>
          <path d={`M${FX + 30} ${BARRIER_TOP}V-640`} stroke="#4a4a55" strokeWidth={5} />
          <rect x={FX + 6} y={-678} width={48} height={38} rx={4} fill="#141418" stroke="#6a6a76" strokeWidth={2.4} />
          <circle cx={FX + 30} cy={-659} r={8} fill="#0a0a0c" stroke={g > 0 ? GOLD : "#8a8a96"} strokeWidth={2} />
        </g>
      )}
      <rect x={x0} y={BARRIER_TOP} width={x1 - x0} height={TRACK_FAR - BARRIER_TOP} fill="url(#lp-barrier)" />
      <path d={seps.join("")} stroke="#25252c" strokeWidth={2} />
      {/* LED strip along the boards (gold at the drop) */}
      <path d={`M${x0} ${BARRIER_TOP + 44}H${x1}`} stroke={mixHex("#2c2c34", GOLD, g)} strokeWidth={3} opacity={0.5 + 0.5 * g} />
      {g > 0 && <path d={`M${x0} ${BARRIER_TOP + 44}H${x1}`} stroke={GOLD} strokeWidth={10} opacity={g * (0.3 + 0.5 * bu)} filter="url(#lp-b6)" />}
      {/* the top rail, rim-lit by the floodlights */}
      <path d={`M${x0} ${BARRIER_TOP}H${x1}`} stroke="#8a8a96" strokeWidth={7} opacity={0.35} filter="url(#lp-b3)" />
      <path d={`M${x0} ${BARRIER_TOP}H${x1}`} stroke="#9a9aa6" strokeWidth={2.6} />
      <path d={`M${x0} ${TRACK_FAR}H${x1}`} stroke="#3a3a44" strokeWidth={2} />
    </g>
  );
};

// ---------------------------------------------------------------- gold confetti (screen space, draw in front of everything)
export const Confetti: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  if (t < 608) return null;
  const fade = 1 - sm(796, 816, t);
  if (fade <= 0) return null;
  const pcs: React.ReactNode[] = [];
  const shift = -cam.cx * cam.z * 0.6;
  for (let k = 0; k < 170; k++) {
    const vy = 2.4 + 3.2 * hash(k * 1.7), L = (t - 608) * vy - hash(k * 2.9) * 900;
    if (L < 0) continue;
    const y = -40 + (L % 2020);
    const x = ((((hash(k * 3.3) * 1240 + shift + 40 * Math.sin(t * 0.05 + k)) % 1240) + 1240) % 1240) - 80;
    const sz = 0.7 + 0.8 * hash(k * 5.9), spin = Math.cos(t * (0.15 + 0.2 * hash(k * 6.1)) + k);
    const c = k % 7 === 0 ? "#fff6dc" : k % 3 === 0 ? "#e0a83a" : GOLD;
    pcs.push(
      <rect key={k} x={-5 * sz} y={-8 * sz} width={10 * sz} height={16 * sz} fill={c}
        transform={`translate(${f1(x)} ${f1(y)}) rotate(${f1((t * (2 + 4 * hash(k)) + k * 40) % 360)}) scale(1 ${Math.max(0.08, Math.abs(spin)).toFixed(2)})`}
        opacity={(0.55 + 0.45 * Math.abs(spin)) * fade} />,
    );
  }
  return <g>{pcs}</g>;
};
