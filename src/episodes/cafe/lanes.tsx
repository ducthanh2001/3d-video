// The film's main picture, seen from a high camera: a wide plaza at five o'clock split into two lanes. The far lane ("HOME", painted
// arrow pointing left) is packed with the grey crowd walking left; the near lane is empty and points right. Long dusk shadows, office
// tower with the clock, shops, planters, lamps. Also: the dream café drawn in detail for the thought bubble, and a side-view turn.
import React from "react";
import { clamp, lerp, hash, Hero, STRIDE } from "../../kit";
import type { Pose, HeroLook, Joints } from "../../kit";
import { GOLD, INK, FONT, HAND, sm, greyLook } from "./draw";
import { walkPose, phoneInHand } from "./people";
import { Clock } from "./props";

export type V2 = [number, number];
// ---------------------------------------------------------------- geometry (world = the 1920x1080 frame at zoom 1)
export const FACADE = 380; // where the building fronts meet the ground
export const DIV = [612, 668]; // the planter strip between the lanes
export const NEAR_Y = 840; // feet of a walker in the near lane
export const ROWS = [452, 492, 534, 578]; // feet rows of the far (home) lane
/** figure scale from the feet y (depth) */
export const depthS = (y: number) => lerp(0.5, 1.06, clamp((y - 430) / (NEAR_Y + 20 - 430)));
const VP: V2 = [960, -1700]; // vanishing point of the ground seams (camera tilted down)
const seam = (xb: number, y: number) => lerp(VP[0], xb, (y - VP[1]) / (1400 - VP[1]));

// ---------------------------------------------------------------- long dusk shadow of a figure (sun low behind, on the right)
const SHADOW_LOOK: HeroLook = { body: "#000", far: "#000", ink: "#000", glow: 0 };
export const Shadowed: React.FC<{ x: number; y: number; s: number; pose: Pose; flip?: boolean; look: HeroLook; hold?: (j: Joints) => React.ReactNode; a?: number; children?: React.ReactNode }> = ({ x, y, s, pose, flip, look, hold, a = 0.26, children }) => (
  <g>
    <g transform={`translate(${x} ${y}) matrix(1 0 0.95 -0.26 0 0) translate(${-x} ${-y})`} opacity={a}>
      <Hero x={x} y={y} s={s} pose={pose} flip={flip} look={SHADOW_LOOK} shadow={0} />
    </g>
    <Hero x={x} y={y} s={s} pose={pose} flip={flip} look={look} hold={hold} shadow={0.3} />
    {children}
  </g>
);

// ---------------------------------------------------------------- the buildings (local units: ground at y 0, a door is 200 tall)
const Tower: React.FC<{ x: number; w: number; f: number; clock: [number, number] }> = ({ x, w, f, clock }) => (
  <g>
    <rect x={x} y={-2600} width={w} height={2600} fill="#3b3e47" />
    <rect x={x} y={-2600} width={w} height={2600} fill="url(#ln-glass)" />
    {Array.from({ length: Math.floor(w / 70) }, (_, c) => Array.from({ length: 18 }, (_, r) => {
      const on = hash(c * 17 + r * 31 + 5) < 0.42;
      return <rect key={`${c}-${r}`} x={x + 18 + c * 70} y={-560 - r * 92} width={52} height={66} fill={on ? "#e9d7ae" : "#20232a"} opacity={on ? 0.55 + 0.25 * hash(c + r) : 0.85} />;
    })).flat()}
    {Array.from({ length: Math.floor(w / 70) + 1 }, (_, c) => <rect key={c} x={x + 8 + c * 70} y={-2600} width={6} height={2600 - 250} fill="#2a2c33" />)}
    {/* lobby: lit glass, revolving door, canopy, the clock */}
    <rect x={x + 30} y={-240} width={w - 60} height={240} fill="#f0dcae" opacity={0.72} />
    {Array.from({ length: 9 }, (_, i) => <rect key={i} x={x + 30 + i * ((w - 60) / 8) - 3} y={-240} width={6} height={240} fill="#2a2c33" />)}
    <rect x={x + w / 2 - 90} y={-210} width={180} height={210} fill="#c9b384" stroke="#2a2c33" strokeWidth={6} />
    {[0, 1].map((k) => { const q = ((f * 0.012 + k * 0.5) % 1); return <line key={k} x1={x + w / 2 + Math.cos(q * Math.PI) * 88} y1={-210} x2={x + w / 2 + Math.cos(q * Math.PI) * 88} y2={0} stroke="#2a2c33" strokeWidth={6} />; })}
    <rect x={x + 10} y={-282} width={w - 20} height={42} fill="#22242a" />
    <text x={x + w / 2} y={-252} textAnchor="middle" fontFamily={FONT} fontSize={28} letterSpacing={12} fill="#9a9ca4">ONE PARK PLAZA</text>
    <circle cx={x + w / 2} cy={-420} r={90} fill="#e9e3d2" opacity={0.15} filter="url(#k-blur30)" />
    <Clock x={x + w / 2} y={-420} r={74} h={clock[0]} m={clock[1]} />
  </g>
);
const Shop: React.FC<{ x: number; w: number; name: string; tone: number; awn?: boolean; seed: number; lit?: number }> = ({ x, w, name, tone, awn = true, seed, lit = 0.7 }) => {
  const g = Math.round(tone * 255), col = `rgb(${g},${g},${Math.round(g * 1.05)})`;
  return (
    <g>
      <rect x={x} y={-1700} width={w} height={1700} fill={col} />
      {Array.from({ length: 50 }, (_, r) => <rect key={r} x={x} y={-1700 + r * 34} width={w} height={2} fill="#000" opacity={0.12} />)}
      <rect x={x} y={-1700} width={6} height={1700} fill="#000" opacity={0.25} />
      {Array.from({ length: Math.floor((w - 30) / 90) }, (_, c) => Array.from({ length: 12 }, (_, r) => {
        const on = hash(seed + c * 7 + r * 13) < 0.4;
        return <g key={`${c}-${r}`}><rect x={x + 26 + c * 90} y={-470 - r * 110} width={52} height={74} fill={on ? "#e6d2a6" : "#1d1f25"} opacity={on ? 0.6 : 0.9} /><rect x={x + 20 + c * 90} y={-396 - r * 110} width={64} height={8} fill="#000" opacity={0.3} />
          {on && hash(seed + c + r * 3) < 0.4 && <rect x={x + 30 + c * 90} y={-466 - r * 110} width={20} height={70} fill="#7a6a58" opacity={0.6} />}</g>;
      })).flat()}
      {/* fire escape */}
      {hash(seed) < 0.6 && <g stroke="#1b1c21" strokeWidth={5} fill="none">{[0, 1, 2, 3].map((r) => <g key={r}><rect x={x + w * 0.18} y={-410 - r * 110} width={w * 0.56} height={12} /><line x1={x + w * 0.2} y1={-410 - r * 110} x2={x + w * 0.72} y2={-300 - r * 110} />{Array.from({ length: 6 }, (_, k) => <line key={k} x1={x + w * 0.18 + k * w * 0.11} y1={-410 - r * 110} x2={x + w * 0.18 + k * w * 0.11} y2={-440 - r * 110} />)}</g>)}</g>}
      {/* shop front: lit window with shelves, door, awning, sign */}
      <rect x={x + 16} y={-210} width={w - 120} height={210} fill="#1a1b20" />
      <rect x={x + 16} y={-210} width={w - 120} height={210} fill="#f2d79a" opacity={0.5 * lit} />
      {[0, 1].map((r) => <rect key={r} x={x + 30} y={-150 + r * 70} width={w - 150} height={6} fill="#2a241c" opacity={0.6} />)}
      {Array.from({ length: Math.floor((w - 150) / 34) }, (_, i) => <rect key={i} x={x + 34 + i * 34} y={-150 - 26 - (hash(seed + i) * 14)} width={18} height={26 + hash(seed + i) * 14} fill={hash(seed + i * 3) < 0.5 ? "#6d5f4c" : "#4c463c"} opacity={0.7 * lit + 0.2} />)}
      <path d={`M${x + 26} ${-200} L${x + 120} ${-200} L${x + 40} ${-60} Z`} fill="#fff" opacity={0.08} />
      <rect x={x + 16} y={-210} width={w - 120} height={210} fill="none" stroke="#1d1f25" strokeWidth={10} />
      <rect x={x + w - 92} y={-196} width={70} height={196} fill="#1d1f25" />
      <rect x={x + w - 84} y={-186} width={54} height={90} fill="#f2d79a" opacity={0.35 * lit} />
      <circle cx={x + w - 36} cy={-96} r={5} fill="#9a9ca4" />
      {awn && <g>
        <path d={`M${x + 6} ${-290} L${x + w - 6} ${-290} L${x + w + 14} ${-222} L${x - 14} ${-222} Z`} fill="#4c4f58" />
        {Array.from({ length: Math.floor(w / 40) }, (_, i) => i % 2 ? null : <path key={i} d={`M${x + 6 + i * 40} ${-290} l40 0 l4 68 l-48 0 Z`} fill="#6c6f78" />)}
        {Array.from({ length: Math.floor((w + 28) / 40) }, (_, i) => <path key={i} d={`M${x - 14 + i * 40} -222 q20 18 40 0`} fill={i % 2 ? "#4c4f58" : "#6c6f78"} />)}
      </g>}
      <rect x={x + w / 2 - 120} y={-358} width={240} height={56} fill="#16171b" stroke="#000" strokeWidth={3} />
      <text x={x + w / 2} y={-318} textAnchor="middle" fontFamily={FONT} fontSize={34} letterSpacing={6} fill="#d9d2c0">{name}</text>
      <rect x={x + w / 2 - 120} y={-358} width={240} height={56} fill="#f2d79a" opacity={0.08 * lit} filter="url(#k-blur30)" />
    </g>
  );
};
/** the row of buildings: ground at world y g, local units scaled by k, shifted by dx */
export const Facades: React.FC<{ g: number; k: number; f: number; clock: [number, number]; dx?: number; dusk?: number }> = ({ g, k, f, clock, dx = 0, dusk = 1 }) => (
  <g transform={`translate(${dx} ${g}) scale(${k})`}>
    <Shop x={-2300} w={420} name="TAILOR" tone={0.2} seed={43} />
    <Shop x={-1880} w={440} name="LAUNDRY" tone={0.24} seed={3} />
    <Shop x={-1440} w={360} name="BUS" tone={0.2} seed={7} awn={false} lit={0.3} />
    <Shop x={-1080} w={420} name="DELI" tone={0.27} seed={11} />
    <Shop x={-660} w={420} name="BOOKS" tone={0.22} seed={19} />
    <Tower x={-240} w={760} f={f} clock={clock} />
    <Shop x={520} w={420} name="PHARMACY" tone={0.25} seed={23} />
    <Shop x={940} w={380} name="FLOWERS" tone={0.21} seed={29} />
    <Shop x={1320} w={460} name="STEAKHOUSE" tone={0.18} seed={31} lit={0.45} />
    <Shop x={1780} w={420} name="HARDWARE" tone={0.24} seed={37} />
    <Shop x={2200} w={460} name="TAILOR" tone={0.2} seed={41} />
    <Shop x={2660} w={420} name="BAKERY" tone={0.23} seed={47} />
    <Shop x={3080} w={440} name="DINER" tone={0.19} seed={53} />
    <rect x={-2400} y={-2700} width={6000} height={2700} fill="url(#ln-dusk)" opacity={dusk} />
  </g>
);

// ---------------------------------------------------------------- the plaza: ground, lanes, planters, lamps
const Plaza: React.FC<{ f: number; homeLabel?: boolean }> = ({ f, homeLabel = true }) => (
  <g>
    <rect x={-3000} y={FACADE} width={8000} height={1600} fill="url(#ln-ground)" />
    {/* sidewalk slabs: seams into depth + rows that widen toward the camera */}
    {Array.from({ length: 70 }, (_, i) => { const xb = -4200 + i * 150; return <line key={i} x1={seam(xb, FACADE)} y1={FACADE} x2={seam(xb, 1400)} y2={1400} stroke="#000" strokeWidth={2} opacity={0.13} />; })}
    {Array.from({ length: 22 }, (_, k) => { const y = FACADE + 8 + Math.pow(k, 1.45) * 9.5; return <rect key={k} x={-3000} y={y} width={8000} height={2} fill="#000" opacity={0.12} />; })}
    {/* warm sun wash from the right */}
    <rect x={-3000} y={FACADE} width={8000} height={1600} fill="url(#ln-sun)" />
    {/* painted lane marks */}
    {homeLabel && <g transform={`translate(560 ${(ROWS[1] + ROWS[2]) / 2 + 6}) scale(1 0.42)`} opacity={0.42}>
      <path d="M-260 0 L-170 -70 L-170 -30 L-40 -30 L-40 30 L-170 30 L-170 70 Z" fill="#e9e6dc" />
      <text x={130} y={36} textAnchor="middle" fontFamily={FONT} fontSize={118} letterSpacing={18} fill="#e9e6dc">HOME</text>
    </g>}
    <g transform={`translate(1280 ${NEAR_Y - 70}) scale(1 0.42)`} opacity={0.32}>
      <path d="M260 0 L170 -80 L170 -34 L-120 -34 L-120 34 L170 34 L170 80 Z" fill="#e9e6dc" />
    </g>
    {/* the divider: curb, planters with shrubs, bollards */}
    <rect x={-3000} y={DIV[0]} width={8000} height={DIV[1] - DIV[0]} fill="#2f3138" />
    <rect x={-3000} y={DIV[0]} width={8000} height={8} fill="#5b5e67" />
    <rect x={-3000} y={DIV[1] - 6} width={8000} height={6} fill="#1d1e22" />
    {Array.from({ length: 16 }, (_, i) => {
      const x = -1100 + i * 330;
      return i % 2 === 0
        ? <g key={i}><rect x={x - 70} y={DIV[0] - 30} width={140} height={58} fill="#3c3f47" stroke={INK} strokeWidth={4} /><rect x={x - 70} y={DIV[0] - 30} width={140} height={10} fill="#585b64" />
            {[-46, -14, 18, 46].map((dx, k) => <circle key={k} cx={x + dx} cy={DIV[0] - 46 - (k % 2) * 10} r={26 + (k % 2) * 6} fill={k % 2 ? "#4a4f4a" : "#3d423e"} stroke={INK} strokeWidth={3} />)}</g>
        : <g key={i}><rect x={x - 8} y={DIV[0] - 26} width={16} height={46} rx={6} fill="#4a4c55" stroke={INK} strokeWidth={3} /><rect x={x - 8} y={DIV[0] - 16} width={16} height={6} fill="#c9b384" opacity={0.6} /></g>;
    })}
    {/* near-lane details: manholes, a bench, bike rack, bins, tree grates with young trees (kept off YOU's path at y ~ 840) */}
    {[-300, 900, 2100].map((x, i) => <ellipse key={i} cx={x} cy={NEAR_Y - 40 + i * 6} rx={46} ry={16} fill="#2c2d33" stroke="#1f2025" strokeWidth={4} />)}
    {Array.from({ length: 8 }, (_, i) => {
      const x = -1500 + i * 640, kind = i % 4, y = 975;
      return <g key={i} transform={`translate(${x} ${y})`}>
        <g transform="matrix(1 0 0.95 -0.26 0 0)" opacity={0.22}><rect x={-40} y={-130} width={80} height={130} fill="#000" /></g>
        {kind === 0 && <g><rect x={-120} y={-74} width={240} height={14} rx={4} fill="#4a453e" stroke={INK} strokeWidth={3} /><rect x={-120} y={-50} width={240} height={18} rx={4} fill="#3e3a34" stroke={INK} strokeWidth={3} /><rect x={-104} y={-32} width={10} height={32} fill="#24262b" /><rect x={94} y={-32} width={10} height={32} fill="#24262b" /></g>}
        {kind === 1 && <g><rect x={-60} y={-8} width={120} height={14} fill="#24262b" /><path d="M-6 0 L-8 -190" stroke="#2a2621" strokeWidth={12} strokeLinecap="round" />{[[-50, -220, 60], [30, -240, 66], [-6, -280, 70]].map(([dx, dy, r], k) => <circle key={k} cx={dx} cy={dy} r={r} fill={k % 2 ? "#3a3f3a" : "#323632"} />)}</g>}
        {kind === 2 && <g>{[-60, -20, 20, 60].map((dx) => <path key={dx} d={`M${dx - 16} 0 L${dx - 16} -50 Q${dx} -70 ${dx + 16} -50 L${dx + 16} 0`} stroke="#5b5e67" strokeWidth={6} fill="none" />)}</g>}
        {kind === 3 && <g><path d="M-30 -96 L30 -96 L25 0 L-25 0 Z" fill="#3c3f47" stroke={INK} strokeWidth={4} /><rect x={-36} y={-106} width={72} height={12} rx={5} fill="#4a4c55" stroke={INK} strokeWidth={3} /></g>}
      </g>;
    })}
    {/* curb to the road at the bottom */}
    <rect x={-3000} y={1000} width={8000} height={14} fill="#5b5e67" />
    <rect x={-3000} y={1014} width={8000} height={600} fill="#1a1b20" />
    {Array.from({ length: 20 }, (_, i) => <rect key={i} x={-3000 + i * 420 - ((f * 6) % 420) * 0} y={1080} width={200} height={12} fill="#c9b384" opacity={0.5} />)}
  </g>
);
const Lamp: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={4} rx={160} ry={34} fill="#ffe4b0" opacity={0.16} />
    <g transform="matrix(1 0 0.95 -0.26 0 0)" opacity={0.2}><rect x={-6} y={-420} width={12} height={420} fill="#000" /></g>
    <rect x={-7} y={-420} width={14} height={420} fill="#24262c" />
    <rect x={-16} y={-20} width={32} height={20} fill="#24262c" />
    <path d="M0 -420 q36 -34 70 -8" stroke="#24262c" strokeWidth={10} fill="none" />
    <rect x={52} y={-432} width={40} height={22} rx={6} fill="#fff1cf" />
    <circle cx={72} cy={-418} r={46} fill="#ffe4b0" opacity={0.4} filter="url(#k-blur30)" />
  </g>
);

// ---------------------------------------------------------------- crowd of the far lane
export type Walker = { x: number; y: number; s: number; pose: Pose; flip: boolean; look: HeroLook; phone: boolean; key: string };
/** grey crowd walking left in the home lane; `t` = crowd clock; `gapAt`/`gapW` opens a hole around a point so nobody walks through YOU */
export const homeCrowd = (t: number, dens = 1, speed = 3.3): Walker[] => {
  const out: Walker[] = [];
  ROWS.forEach((y, r) => {
    const n = Math.round((15 + r * 2) * dens);
    const s0 = depthS(y), span = 3600, xMin = -900;
    for (let i = 0; i < n; i++) {
      const h1 = hash(r * 97 + i * 3.1), h2 = hash(r * 31 + i * 7.7);
      const sp = speed * s0 * (0.85 + h1 * 0.3);
      const x0 = xMin + ((i + h2 * 0.7) / n) * span;
      const x = xMin + ((((x0 - xMin - sp * t) % span) + span) % span);
      const s = s0 * (0.92 + h2 * 0.14);
      const g = Math.round(lerp(105, 175, r / 3) * (0.82 + h1 * 0.3));
      const phone = hash(r * 13 + i * 5.3) < 0.45;
      out.push({ x, y: y + (h1 - 0.5) * 10, s, pose: walkPose((sp * t) / (2 * STRIDE * s * 0.9) + h2, { phone, energy: 0.9 }), flip: true, look: greyLook(g), phone, key: `h${r}-${i}` });
    }
  });
  return out;
};
/** people who later walk YOUR way (near lane, to the right, warm) */
export const nearCrowd = (t: number, n: number, x0: number, speed = 3.4): Walker[] =>
  Array.from({ length: n }, (_, i) => {
    const h1 = hash(i * 5.7 + 2), y = NEAR_Y - 60 + h1 * 120, s = depthS(y) * (0.93 + hash(i * 3.3) * 0.12);
    const x = x0 - i * 210 - h1 * 60 + speed * t;
    return { x, y, s, pose: walkPose((speed * t) / (2 * STRIDE * s * 0.9) + h1), flip: false, look: { ...greyLook(170), body: "#e6d3a3", far: "#a8946a" }, phone: false, key: `n${i}` };
  });

/** the whole picture. `extra` items are drawn in depth order with the crowd (YOU, helpers): give them a feet y. */
export const TwoLanes: React.FC<{ f: number; t: number; dens?: number; extra?: { y: number; node: React.ReactNode }[]; near?: Walker[]; clock?: [number, number]; homeLabel?: boolean; crowdA?: number; hole?: [number, number, number] }> = ({ f, t, dens = 1, extra = [], near = [], clock = [5, 0], homeLabel = true, crowdA = 1, hole }) => {
  const crowd = homeCrowd(t, dens).filter((w) => !hole || Math.abs(w.y - hole[1]) > 26 || Math.abs(w.x - hole[0]) > hole[2]);
  const items: { y: number; node: React.ReactNode }[] = [
    ...crowd.map((w) => ({ y: w.y, node: <g key={w.key} opacity={crowdA}><Shadowed x={w.x} y={w.y} s={w.s} pose={w.pose} flip look={w.look} hold={w.phone ? phoneInHand : undefined} /></g> })),
    ...near.map((w) => ({ y: w.y, node: <Shadowed key={w.key} x={w.x} y={w.y} s={w.s} pose={w.pose} look={w.look} /> })),
    ...[-700, -40, 620, 1280, 1940, 2600].map((x, i) => ({ y: DIV[0] + 1, node: <Lamp key={`l${i}`} x={x} y={DIV[0] + 1} s={0.82} /> })),
    ...extra,
  ].sort((a, b) => a.y - b.y);
  return (
    <g>
      <rect x={-3000} y={-2000} width={8000} height={2000 + FACADE} fill="#2a2c33" />
      <Facades g={FACADE} k={0.62} f={f} clock={clock} dx={560} />
      <Plaza f={f} homeLabel={homeLabel} />
      {items.map((it) => it.node)}
    </g>
  );
};
export const LaneDefs: React.FC = () => (
  <defs>
    <linearGradient id="ln-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5a5b60" /><stop offset="35%" stopColor="#4a4b51" /><stop offset="100%" stopColor="#36373d" /></linearGradient>
    <linearGradient id="ln-sun" x1="1" y1="0" x2="0" y2="0.4"><stop offset="0%" stopColor="#f2c98a" stopOpacity={0.22} /><stop offset="55%" stopColor="#f2c98a" stopOpacity={0.05} /><stop offset="100%" stopColor="#000" stopOpacity={0.12} /></linearGradient>
    <linearGradient id="ln-dusk" x1="1" y1="0" x2="0" y2="0"><stop offset="0%" stopColor="#f0b870" stopOpacity={0.16} /><stop offset="100%" stopColor="#1a1c26" stopOpacity={0.3} /></linearGradient>
    <linearGradient id="ln-glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#fff" stopOpacity={0.02} /><stop offset="70%" stopColor="#fff" stopOpacity={0.08} /><stop offset="100%" stopColor="#f2c98a" stopOpacity={0.18} /></linearGradient>
    <radialGradient id="dc-lamp" cx="50%" cy="0%" r="100%"><stop offset="0%" stopColor="#ffe6b3" stopOpacity={0.9} /><stop offset="100%" stopColor="#ffe6b3" stopOpacity={0} /></radialGradient>
    <linearGradient id="dc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2c3048" /><stop offset="100%" stopColor="#c08a5c" /></linearGradient>
  </defs>
);

// ---------------------------------------------------------------- the dream café (inside the thought bubble), 760 x 520 box
/** p: 0..1 build-up (the picture draws itself: building, window, lights, tables, sign, people). f drives steam and flicker. */
export const DreamCafe: React.FC<{ p: number; f: number; sign?: string }> = ({ p, f, sign = "YOUR NAME" }) => {
  const st = (i: number, n = 8) => clamp(p * n - i);
  return (
    <g>
      <rect x={0} y={0} width={760} height={520} rx={40} fill="url(#dc-sky)" />
      {/* neighbours */}
      <rect x={0} y={90} width={130} height={360} fill="#4b4552" /><rect x={630} y={60} width={130} height={390} fill="#453f4b" />
      {[0, 1, 2].map((r) => <g key={r}><rect x={30} y={120 + r * 90} width={34} height={46} fill="#e6c78c" opacity={0.6} /><rect x={680} y={100 + r * 90} width={34} height={46} fill="#e6c78c" opacity={0.4} /></g>)}
      {/* the café building */}
      <g opacity={st(0)}>
        <rect x={130} y={110} width={500} height={340} fill="#5a4a3e" />
        {Array.from({ length: 10 }, (_, r) => Array.from({ length: 9 }, (_, c) => <rect key={`${r}-${c}`} x={130 + c * 56 + (r % 2) * 28} y={110 + r * 22} width={52} height={18} fill="#64523f" opacity={0.6} />)).flat()}
        <rect x={120} y={98} width={520} height={18} fill="#3b3028" />
      </g>
      {/* awning */}
      <g opacity={st(1)}>
        <path d="M140 212 L620 212 L640 262 L120 262 Z" fill="#2e4a3a" />
        {Array.from({ length: 13 }, (_, i) => i % 2 ? null : <path key={i} d={`M${140 + i * 37} 212 l37 0 l2 50 l-41 0 Z`} fill="#e8e0cc" />)}
        {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${120 + i * 40} 262 q20 16 40 0`} fill={i % 2 ? "#2e4a3a" : "#e8e0cc"} />)}
      </g>
      {/* sign */}
      <g opacity={st(2)}>
        <rect x={250} y={138} width={260} height={58} rx={8} fill="#1d1712" stroke="#c9a35a" strokeWidth={4} />
        <text x={380} y={178} textAnchor="middle" fontFamily={HAND} fontSize={30} fontWeight={700} fill={GOLD}>{sign}</text>
        <rect x={250} y={138} width={260} height={58} fill={GOLD} opacity={0.2 * st(2)} filter="url(#k-blur30)" />
      </g>
      {/* big window with six tables and lamps */}
      <g opacity={st(3)}>
        <rect x={160} y={276} width={330} height={160} fill="#2a2018" />
        <rect x={160} y={276} width={330} height={160} fill="#f2b640" opacity={0.18 + 0.5 * st(4)} />
        {[220, 325, 430].map((x, i) => <g key={i} opacity={st(4)}><line x1={x} y1={276} x2={x} y2={300} stroke="#1d1712" strokeWidth={3} /><path d={`M${x - 16} 300 L${x + 16} 300 L${x + 10} 290 L${x - 10} 290 Z`} fill="#1d1712" /><circle cx={x} cy={304} r={7} fill="#fff1cf" /><circle cx={x} cy={318} r={40} fill="url(#dc-lamp)" opacity={0.8} /></g>)}
        {[0, 1].map((r) => [0, 1, 2].map((c) => { const x = 205 + c * 108, y = 380 + r * 34; return <g key={`${r}${c}`} opacity={st(5)}><ellipse cx={x} cy={y} rx={30 - r * 4} ry={6} fill="#1d1712" /><rect x={x - 3} y={y} width={6} height={22 - r * 6} fill="#1d1712" /><rect x={x - 6} y={y - 12} width={10} height={12} fill="#f3ece2" /></g>; })).flat()}
        <g opacity={st(6)}>
          <Hero x={262} y={430} s={0.16} pose={{ hip: [0, -112], lean: 6, head: 8, hN: [70, 50], hF: [60, 56], fN: [76, 0], fF: [96, 0] }} look={{ ...greyLook(60), glow: 0 }} shadow={0} />
          <Hero x={400} y={400} s={0.14} flip pose={{ hip: [0, -112], lean: 6, head: -6, hN: [70, 40], hF: [60, 56], fN: [76, 0], fF: [96, 0] }} look={{ ...greyLook(50), glow: 0 }} shadow={0} />
        </g>
        <rect x={160} y={276} width={330} height={160} fill="none" stroke="#1d1712" strokeWidth={8} />
        <line x1={325} y1={276} x2={325} y2={436} stroke="#1d1712" strokeWidth={6} />
        <path d="M170 286 L230 286 L180 340 Z" fill="#fff" opacity={0.12} />
      </g>
      {/* door with a little bell and warm glass */}
      <g opacity={st(3)}>
        <rect x={515} y={280} width={90} height={170} fill="#3a2b20" stroke="#1d1712" strokeWidth={6} />
        <rect x={528} y={294} width={64} height={80} fill="#f2b640" opacity={0.25 + 0.45 * st(4)} />
        <circle cx={590} cy={380} r={5} fill="#c9a35a" />
        <path d="M560 276 q0 -14 8 -14 q8 0 8 14 Z" fill="#c9a35a" />
      </g>
      {/* string lights + sidewalk table with a steaming cup + a plant */}
      <g opacity={st(6)}>
        <path d="M140 266 Q380 300 620 266" stroke="#1d1712" strokeWidth={2} fill="none" />
        {Array.from({ length: 11 }, (_, i) => { const x = 160 + i * 44, y = 266 + Math.sin((i / 10) * Math.PI) * 26; return <g key={i}><circle cx={x} cy={y + 6} r={5} fill="#fff1cf" opacity={0.7 + 0.3 * Math.sin(f * 0.2 + i)} /><circle cx={x} cy={y + 6} r={14} fill={GOLD} opacity={0.35} filter="url(#k-blur30)" /></g>; })}
      </g>
      <g opacity={st(7)}>
        <ellipse cx={660} cy={470} rx={44} ry={8} fill="#1d1712" /><rect x={656} y={470} width={8} height={40} fill="#1d1712" />
        <rect x={648} y={452} width={20} height={18} fill="#f3ece2" />
        {[0, 1].map((i) => { const q = (f * 0.03 + i / 2) % 1; return <path key={i} d={`M${654 + i * 8} ${448 - q * 30} q6 -8 0 -16`} stroke="#fff" strokeWidth={3} fill="none" opacity={(1 - q) * 0.7} />; })}
        <rect x={84} y={420} width={40} height={40} fill="#3a2b20" /><circle cx={104} cy={406} r={26} fill="#3e5a44" /><circle cx={92} cy={392} r={16} fill="#4b6b50" />
      </g>
      <rect x={0} y={450} width={760} height={70} fill="#3a3a40" />
      <rect x={0} y={450} width={760} height={4} fill="#55575f" />
      <ellipse cx={330} cy={470} rx={260} ry={20} fill={GOLD} opacity={0.22 * st(4)} />
    </g>
  );
};

// ---------------------------------------------------------------- a turn in side view (squash through the profile)
/** scale x for a figure turning from facing `from` (1 right, -1 left) over [t0, t0+dur] */
export const turnScale = (t: number, t0: number, dur: number, from: 1 | -1) => {
  const k = clamp((t - t0) / dur);
  const e = k * k * (3 - 2 * k);
  return from * Math.cos(e * Math.PI);
};
export const keepLanes = { FONT, sm };
