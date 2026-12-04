// YOU'RE NOT BEHIND (garage). SETS-B: the rooms "garage" (HIS big garage, 930-1275) and "street" (outside it at golden hour,
// 1275-1350). Back = behind everything (shell, walls, props, office, stairs); Front = over figures + cars (office glass sheen while he
// is still inside, the mezzanine glass railing, street warm haze). Pure functions of t, no Math.random.
//
// COORDINATES OTHER AGENTS MUST MATCH
//  garage: hall ceiling GCEIL = 420 · wall base 1250 · feet FLOOR_Y 1335 · mezzanine deck (feet) y 860, slab front face 860..898,
//          x 604..1194 · office glass box x 630..1180, y 548..858, glass door x 830..930 (hinge 830), opens 1048-1058, closes 1074-1084
//          · stairs: straight flight A.garage.stairTop (960,860) -> stairBottom (760,1335), 12 risers; stairAt(u) / stepY(x) below
//          · back bays (lifted cars for CARS): BAYS_X = [270, 510] on the back wall, bay floor lines drawn by me
//          · magazine x 186..418, y 456..756 · AUTO WORKS sign x 680..1080, y 430..524 (above the office)
//          · roller door (daylight) x -170..150, y 690..1250 on the left; the tow truck enters at the front plane from x < 0.
//  street: facade base y 1250, sidewalk 1250..1300, curb 1300..1314, road from 1314 (car wheels at 1335 = on the road),
//          garage building x 440..1150, door opening x 500..1070 (driveway apron in front of it: Tom at x 860 stands on it).
import React from "react";
import { V, clamp, hash, lerp, noise1 } from "../../kit/core";
import { A, BG, CEIL, FLOOR_FRONT_Y, GOLD, LAMP, SceneId, WALL_BASE_Y, u } from "./tl";

const SANS = '"Segoe UI", Arial, Helvetica, sans-serif';
const GCEIL = 420;
export const BAYS_X = [270, 510];

// ---------------------------------------------------------------- the stairs (exported for CAST-B)
const ST0 = A.garage.stairTop, ST1 = A.garage.stairBottom;
const NSTEP = 12;
/** world point on the stair centre line, u = 0 (top, mezzanine) .. 1 (bottom, floor). Feet go here. */
export const stairAt = (uu: number): V => { const k = clamp(uu); return [lerp(ST0[0], ST1[0], k), lerp(ST0[1], ST1[1], k)]; };
/** feet y on the stairs for a world x in [760, 960] (the straight tread-nose line); clamps outside */
export const stepY = (x: number): number => stairAt((ST0[0] - x) / (ST0[0] - ST1[0]))[1];
/** the same but snapped to the tread tops (for a planted foot): the y of the nearest tread under x */
export const stepYSnap = (x: number): number => {
  const k = clamp((ST0[0] - x) / (ST0[0] - ST1[0]));
  const i = Math.round(k * NSTEP);
  return lerp(ST0[1], ST1[1], i / NSTEP);
};

// ---------------------------------------------------------------- small helpers
const gearPath = (cx: number, cy: number, ro: number, ri: number, n: number, rot = 0) => {
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a0 = rot + (i / n) * Math.PI * 2, w = (Math.PI * 2) / n;
    const seq: [number, number][] = [[a0, ri], [a0 + w * 0.12, ro], [a0 + w * 0.45, ro], [a0 + w * 0.57, ri]];
    for (const [a, r] of seq) pts.push(`${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return "M" + pts.join(" L") + " Z";
};

/** the brand emblem: a gear with a wrench across it */
const Emblem: React.FC<{ x: number; y: number; r: number; fg?: string; bg?: string; rot?: number }> = ({ x, y, r, fg = "#f2f2ee", bg = "#14171c", rot = 0 }) => (
  <g>
    <path d={gearPath(x, y, r, r * 0.8, 10, rot)} fill={fg} />
    <circle cx={x} cy={y} r={r * 0.52} fill={bg} />
    <g transform={`rotate(-45 ${x} ${y})`}>
      <rect x={x - r * 1.05} y={y - r * 0.13} width={r * 2.1} height={r * 0.26} rx={r * 0.1} fill={fg} stroke={bg} strokeWidth={r * 0.07} />
      <circle cx={x - r * 1.1} cy={y} r={r * 0.3} fill={fg} stroke={bg} strokeWidth={r * 0.07} />
      <rect x={x - r * 1.48} y={y - r * 0.1} width={r * 0.42} height={r * 0.2} fill={bg} />
      <circle cx={x + r * 1.1} cy={y} r={r * 0.3} fill={fg} stroke={bg} strokeWidth={r * 0.07} />
      <rect x={x + r * 1.06} y={y - r * 0.1} width={r * 0.42} height={r * 0.2} fill={bg} />
    </g>
  </g>
);

/** "AUTO WORKS" with one flickering letter */
const Brand: React.FC<{ x: number; y: number; fs: number; t: number; glow?: string }> = ({ x, y, fs, t, glow = "#ffffff" }) => {
  const word = "AUTO WORKS".split("");
  const fl = noise1(t * 0.9, 7) > 0.55 && hash(Math.floor(t / 2)) > 0.35 ? 0.35 : 1; // the "K" stutters now and then
  const adv = fs * 0.66;
  const x0 = x - (word.length * adv) / 2;
  return (
    <g fontFamily={SANS} fontWeight={800} fontSize={fs} textAnchor="middle">
      <g filter="url(#sb-glow)" opacity={0.7}>
        {word.map((c, i) => <text key={i} x={x0 + adv * (i + 0.5)} y={y} fill={glow} opacity={i === 8 ? fl : 1}>{c}</text>)}
      </g>
      {word.map((c, i) => <text key={i} x={x0 + adv * (i + 0.5)} y={y} fill="#ffffff" opacity={i === 8 ? fl : 1}>{c}</text>)}
    </g>
  );
};

export const SetBDefs: React.FC = () => (
  <defs>
    <linearGradient id="sb-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c3038" /><stop offset="0.3" stopColor="#444a53" /><stop offset="0.8" stopColor="#3b4048" /><stop offset="1" stopColor="#2b2f36" /></linearGradient>
    <linearGradient id="sb-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a4f57" /><stop offset="0.45" stopColor="#363a41" /><stop offset="1" stopColor="#1e2126" /></linearGradient>
    <linearGradient id="sb-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity="0.24" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></linearGradient>
    <linearGradient id="sb-warmcone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={LAMP} stopOpacity="0.38" /><stop offset="1" stopColor={LAMP} stopOpacity="0" /></linearGradient>
    <linearGradient id="sb-refl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity="0.22" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></linearGradient>
    <linearGradient id="sb-day" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cfdbe6" /><stop offset="0.7" stopColor="#f1ede2" /><stop offset="1" stopColor="#e6dcc8" /></linearGradient>
    <linearGradient id="sb-dayspill" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fffaf0" stopOpacity="0.3" /><stop offset="1" stopColor="#fffaf0" stopOpacity="0" /></linearGradient>
    <linearGradient id="sb-office" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6a5f52" /><stop offset="0.5" stopColor="#544b42" /><stop offset="1" stopColor="#3e3832" /></linearGradient>
    <linearGradient id="sb-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#dfefff" stopOpacity="0.16" /><stop offset="0.5" stopColor="#dfefff" stopOpacity="0.04" /><stop offset="1" stopColor="#dfefff" stopOpacity="0.12" /></linearGradient>
    <linearGradient id="sb-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6b717b" /><stop offset="0.25" stopColor="#3b4048" /><stop offset="1" stopColor="#24272d" /></linearGradient>
    <linearGradient id="sb-under" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0.45" /><stop offset="1" stopColor="#000" stopOpacity="0.1" /></linearGradient>
    <linearGradient id="sb-fadeBot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={BG} stopOpacity="0" /><stop offset="1" stopColor={BG} /></linearGradient>
    <linearGradient id="sb-fadeTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={BG} /><stop offset="1" stopColor={BG} stopOpacity="0" /></linearGradient>
    <radialGradient id="sb-pool" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#ffffff" stopOpacity="0.16" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></radialGradient>
    <radialGradient id="sb-warmpool" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={LAMP} stopOpacity="0.32" /><stop offset="1" stopColor={LAMP} stopOpacity="0" /></radialGradient>
    {/* street */}
    <linearGradient id="sb-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#120f26" /><stop offset="0.35" stopColor="#2f2350" /><stop offset="0.6" stopColor="#7a3f62" />
      <stop offset="0.8" stopColor="#e07a45" /><stop offset="0.92" stopColor="#f6b25c" /><stop offset="1" stopColor="#fbd88e" />
    </linearGradient>
    <radialGradient id="sb-sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff4cf" stopOpacity="1" /><stop offset="0.12" stopColor="#ffd98a" stopOpacity="0.9" /><stop offset="0.45" stopColor="#f39a4a" stopOpacity="0.35" /><stop offset="1" stopColor="#f39a4a" stopOpacity="0" /></radialGradient>
    <linearGradient id="sb-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a3a3c" /><stop offset="0.35" stopColor="#2a2329" /><stop offset="1" stopColor="#141217" /></linearGradient>
    <linearGradient id="sb-hall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8c8780" /><stop offset="0.6" stopColor="#b9b2a6" /><stop offset="1" stopColor="#e9e2d2" /></linearGradient>
    <linearGradient id="sb-doorspill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={LAMP} stopOpacity="0.42" /><stop offset="1" stopColor={LAMP} stopOpacity="0" /></linearGradient>
    <linearGradient id="sb-haze" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffb860" stopOpacity="0.22" /><stop offset="0.5" stopColor="#ffb860" stopOpacity="0.05" /><stop offset="1" stopColor="#ffb860" stopOpacity="0" /></linearGradient>
    <linearGradient id="sb-rim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={GOLD} stopOpacity="0.9" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></linearGradient>
    <filter id="sb-glow" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="7" /></filter>
    <filter id="sb-blur12" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12" /></filter>
    <filter id="sb-blur30" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30" /></filter>
    <pattern id="sb-peg" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#30343b" /><circle cx="11" cy="11" r="2.2" fill="#1d2025" /></pattern>
    <pattern id="sb-hatch" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="28" height="28" fill="#141414" /><rect width="14" height="28" fill="#e2b736" /></pattern>
  </defs>
);

// ================================================================= GARAGE
const LIGHTS = [100, 420, 760, 1060];

const StripLight: React.FC<{ x: number; y: number; w?: number; on?: number }> = ({ x, y, w = 170, on = 1 }) => (
  <g opacity={on}>
    <rect x={x - w / 2 - 12} y={y - 22} width={w + 24} height={22} rx={8} fill="#ffffff" opacity={0.3} filter="url(#sb-blur12)" />
    <rect x={x - w / 2} y={y - 14} width={w} height={8} rx={3} fill="#fbfcfd" />
    <rect x={x - w / 2 + 6} y={y - 6} width={w - 12} height={2} fill="#ffffff" opacity={0.6} />
  </g>
);

const GarageShell: React.FC = () => {
  const x0 = -700, x1 = 1800;
  return (
    <g>
      <rect x={x0} y={GCEIL - 1100} width={x1 - x0} height={1100} fill={BG} />
      <rect x={x0} y={GCEIL - 70} width={x1 - x0} height={70} fill={CEIL} />
      {Array.from({ length: 14 }, (_, i) => { const x = -400 + i * 180; return <rect key={i} x={x} y={GCEIL - 66} width={10} height={66} fill="#262a31" />; })}
      <rect x={x0} y={GCEIL - 70} width={x1 - x0} height={5} fill="#2c3037" />
      <rect x={x0} y={GCEIL} width={x1 - x0} height={WALL_BASE_Y - GCEIL} fill="url(#sb-wall)" />
      {/* insulated wall panels: vertical seams */}
      {Array.from({ length: 26 }, (_, i) => { const x = -480 + i * 96; return <g key={i}><rect x={x} y={GCEIL} width={2} height={WALL_BASE_Y - GCEIL - 170} fill="#000" opacity={0.18} /><rect x={x + 2} y={GCEIL} width={1} height={WALL_BASE_Y - GCEIL - 170} fill="#fff" opacity={0.05} /></g>; })}
      {/* painted dado (darker, washable) */}
      <rect x={x0} y={WALL_BASE_Y - 170} width={x1 - x0} height={170} fill="#22262c" opacity={0.75} />
      <rect x={x0} y={WALL_BASE_Y - 172} width={x1 - x0} height={4} fill="#5b616a" opacity={0.7} />
      {LIGHTS.map((x, i) => (
        <path key={i} d={`M${x - 80} ${GCEIL} L${x + 80} ${GCEIL} L${x + 260} ${WALL_BASE_Y} L${x - 260} ${WALL_BASE_Y} Z`} fill="url(#sb-cone)" />
      ))}
      {LIGHTS.map((x, i) => <StripLight key={i} x={x} y={GCEIL} />)}
    </g>
  );
};

const GarageFloor: React.FC = () => {
  const persp = (x: number) => 540 + (x - 540) * 1.6;
  const Y0 = WALL_BASE_Y, Y1 = FLOOR_FRONT_Y;
  const bayLines = [140, 390, 630];
  return (
    <g>
      <rect x={-700} y={Y0 - 6} width={2500} height={8} fill="#1a1d22" />
      <rect x={-700} y={Y0} width={2500} height={Y1 - Y0} fill="url(#sb-floor)" />
      {Array.from({ length: 22 }, (_, i) => { const x = -560 + i * 100; return <line key={i} x1={x} y1={Y0} x2={persp(x)} y2={Y1} stroke="#000" strokeOpacity={0.1} strokeWidth={2} />; })}
      {[1300, 1385, 1490].map((y, i) => <rect key={i} x={-700} y={y} width={2500} height={2} fill="#000" opacity={0.08} />)}
      {/* reflections: ceiling lights as soft vertical streaks, office glow */}
      {LIGHTS.map((x, i) => <rect key={i} x={x - 70} y={Y0 + 4} width={140} height={230} fill="url(#sb-refl)" filter="url(#sb-blur12)" />)}
      {LIGHTS.map((x, i) => <ellipse key={`p${i}`} cx={x} cy={1380} rx={270} ry={70} fill="url(#sb-pool)" />)}
      <rect x={640} y={Y0 + 4} width={520} height={60} fill={LAMP} opacity={0.06} filter="url(#sb-blur12)" />
      {/* bay lines (yellow) with a hatched lead-in at the wall */}
      {bayLines.map((x, i) => {
        const xb = persp(x), w0 = 7, w1 = 11;
        const xm = lerp(x, xb, 0.22), ym = lerp(Y0, Y1, 0.22);
        return (
          <g key={i}>
            <path d={`M${x - w0 / 2} ${Y0} L${x + w0 / 2} ${Y0} L${xb + w1 / 2} ${Y1} L${xb - w1 / 2} ${Y1} Z`} fill="#d9b33c" opacity={0.75} />
            <path d={`M${x - 9} ${Y0} L${x + 9} ${Y0} L${xm + 10} ${ym} L${xm - 10} ${ym} Z`} fill="url(#sb-hatch)" />
          </g>
        );
      })}
      {BAYS_X.map((x, i) => (
        <text key={i} x={x} y={Y0 + 34} fontFamily={SANS} fontWeight={800} fontSize={44} fill="#d9b33c" opacity={0.6} textAnchor="middle" transform={`translate(0 ${Y0 + 34}) scale(1 0.55) translate(0 ${-(Y0 + 34)})`}>{`BAY ${7 + i}`}</text>
      ))}
      <rect x={-700} y={Y1 - 90} width={2500} height={90} fill="url(#sb-fadeBot)" />
      <rect x={-700} y={Y1} width={2500} height={900} fill={BG} />
    </g>
  );
};

/** the open roller door on the left: daylight outside */
const RollerDoor: React.FC<{ t: number }> = ({ t }) => {
  const xl = -170, xr = 150, yt = 690, yb = WALL_BASE_Y;
  return (
    <g>
      <rect x={xl} y={yt} width={xr - xl} height={yb - yt} fill="url(#sb-day)" />
      {/* across the street: a pale building + a tree, washed out by daylight */}
      <rect x={xl} y={yt + 120} width={190} height={yb - yt - 160} fill="#c9cdd1" />
      {Array.from({ length: 3 }, (_, r) => Array.from({ length: 3 }, (_, c) => <rect key={`${r}${c}`} x={xl + 22 + c * 56} y={yt + 150 + r * 90} width={34} height={52} fill="#aeb6bf" />))}
      <circle cx={xr - 60} cy={yt + 230} r={70} fill="#b9c2b5" />
      <rect x={xr - 66} y={yt + 280} width={12} height={yb - yt - 320} fill="#a39d92" />
      <rect x={xl} y={yb - 40} width={xr - xl} height={40} fill="#d8d1c0" />
      {/* shutter rolled up: housing + last slats + guide rail */}
      <rect x={xl - 10} y={yt - 44} width={xr - xl + 20} height={44} rx={6} fill="#1c1f24" />
      {[0, 1, 2].map((i) => <rect key={i} x={xl} y={yt + i * 12} width={xr - xl} height={10} fill="#5a6069" stroke="#2a2e34" strokeWidth={2} />)}
      <rect x={xr} y={yt - 44} width={16} height={yb - yt + 44} fill="#23262c" />
      <rect x={xr + 3} y={yt} width={3} height={yb - yt} fill="#6b717b" opacity={0.6} />
      {/* daylight spill on the floor and in the air */}
      <path d={`M${xl} ${yb} L${xr} ${yb} L${xr + 340} ${FLOOR_FRONT_Y} L${xl + 60} ${FLOOR_FRONT_Y} Z`} fill="url(#sb-dayspill)" />
      <path d={`M${xr} ${yt} L${xr + 240} ${yt + 160} L${xr + 380} ${FLOOR_FRONT_Y} L${xr} ${yb} Z`} fill="#fffaf0" opacity={0.05} filter="url(#sb-blur12)" />
      {/* dust motes in the beam */}
      {Array.from({ length: 14 }, (_, i) => {
        const ph = hash(i * 3.1), sp = 0.25 + hash(i * 7.7) * 0.35;
        const x = xr + 10 + ((ph * 300 + t * sp) % 300);
        const y = yt + 120 + hash(i * 1.9) * 420 + Math.sin(t * 0.05 + i) * 12;
        return <circle key={i} cx={x} cy={y} r={1.6 + hash(i) * 1.4} fill="#fffaf0" opacity={0.35 * (1 - (x - xr) / 320)} />;
      })}
    </g>
  );
};

const WallSign: React.FC<{ t: number }> = ({ t }) => {
  const x = 680, y = 430, w = 400, h = 94; // hangs above the office roof
  return (
    <g>
      <rect x={x + 60} y={GCEIL} width={4} height={y - GCEIL} fill="#5a606a" />
      <rect x={x + w - 64} y={GCEIL} width={4} height={y - GCEIL} fill="#5a606a" />
      <rect x={x - 14} y={y - 10} width={w + 28} height={h + 20} rx={18} fill="#ffffff" opacity={0.08} filter="url(#sb-blur12)" />
      <rect x={x} y={y} width={w} height={h} rx={12} fill="#14171c" stroke="#5a606a" strokeWidth={3} />
      <rect x={x + 6} y={y + 6} width={w - 12} height={h - 12} rx={8} fill="none" stroke="#2a2e35" strokeWidth={2} />
      <Emblem x={x + 54} y={y + h / 2} r={30} rot={t * 0.004} />
      <Brand x={x + 232} y={y + 54} fs={40} t={t} />
      <text x={x + 232} y={y + 79} fontFamily={SANS} fontWeight={700} fontSize={13} letterSpacing={2.5} fill="#9ea3ab" textAnchor="middle">SERVICE · REPAIR · RESTORE</text>
    </g>
  );
};

/** framed magazine cover, gold frame: BEST GARAGE IN THE CITY */
const Magazine: React.FC = () => {
  const x = 186, y = 456, w = 232, h = 300, f = 13; // bottom 756: clear of Tom's bubbles
  const ix = x + f, iy = y + f, iw = w - 2 * f, ih = h - 2 * f;
  return (
    <g>
      <ellipse cx={x + w / 2} cy={y + 70} rx={150} ry={120} fill="#fff4d8" opacity={0.12} filter="url(#sb-blur30)" />
      <rect x={x + w / 2 - 60} y={y - 26} width={120} height={10} rx={5} fill="#2a2e35" />
      <rect x={x + w / 2 - 52} y={y - 17} width={104} height={4} rx={2} fill="#fff6dc" />
      <rect x={x + 6} y={y + 8} width={w} height={h} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} fill={GOLD} />
      <rect x={x} y={y} width={w} height={h} fill="none" stroke="#fff2c0" strokeWidth={2} opacity={0.7} />
      <rect x={x + f - 3} y={y + f - 3} width={iw + 6} height={ih + 6} fill="#8a6418" />
      <rect x={ix} y={iy} width={iw} height={ih} fill="#f2efe8" />
      <rect x={ix} y={iy} width={iw} height={42} fill="#15171b" />
      <text x={ix + iw / 2} y={iy + 33} fontFamily={SANS} fontWeight={900} fontSize={34} letterSpacing={6} fill="#ffffff" textAnchor="middle">MOTOR</text>
      {/* cover photo: a garage front with a lit door */}
      <rect x={ix + 12} y={iy + 52} width={iw - 24} height={96} fill="#2b2f36" />
      <rect x={ix + 12} y={iy + 52} width={iw - 24} height={40} fill="#4b4f57" />
      <rect x={ix + 50} y={iy + 92} width={iw - 100} height={56} fill="#e8d7a8" />
      <Emblem x={ix + iw / 2} y={iy + 72} r={11} fg="#f2efe8" bg="#4b4f57" />
      <text x={ix + iw / 2} y={iy + 184} fontFamily={SANS} fontWeight={900} fontSize={31} fill="#15171b" textAnchor="middle" textLength={iw - 18} lengthAdjust="spacingAndGlyphs">BEST GARAGE</text>
      <text x={ix + iw / 2} y={iy + 222} fontFamily={SANS} fontWeight={900} fontSize={31} fill="#15171b" textAnchor="middle" textLength={iw - 18} lengthAdjust="spacingAndGlyphs">IN THE CITY</text>
      <rect x={ix + 40} y={iy + 236} width={iw - 80} height={4} fill={GOLD} />
      <text x={ix + iw / 2} y={iy + 260} fontFamily={SANS} fontWeight={700} fontSize={13} letterSpacing={2} fill="#555a62" textAnchor="middle">READERS' CHOICE</text>
      <path d={`M${ix} ${iy + 30} L${ix + 60} ${iy} L${ix + 100} ${iy} L${ix} ${iy + 70} Z`} fill="#ffffff" opacity={0.18} />
    </g>
  );
};

/** hanging work lamp with a warm cone */
const WorkLamp: React.FC<{ x: number; top: number; y: number; floor: number; spread?: number; t: number; seed: number }> = ({ x, top, y, floor, spread = 150, t, seed }) => {
  const lx = x + Math.sin(t * 0.035 + seed) * 2.5; // a lazy sway
  return (
    <g>
      <path d={`M${lx - 24} ${y + 18} L${lx + 24} ${y + 18} L${lx + spread} ${floor} L${lx - spread} ${floor} Z`} fill="url(#sb-warmcone)" />
      <ellipse cx={lx} cy={floor + 40} rx={spread * 1.3} ry={44} fill="url(#sb-warmpool)" />
      <line x1={x} y1={top} x2={lx} y2={y} stroke="#15171b" strokeWidth={3} />
      <path d={`M${lx - 8} ${y} L${lx + 8} ${y} L${lx + 28} ${y + 22} L${lx - 28} ${y + 22} Z`} fill="#2a2e35" stroke="#15171b" strokeWidth={2} />
      <ellipse cx={lx} cy={y + 22} rx={22} ry={5} fill={LAMP} />
      <ellipse cx={lx} cy={y + 24} rx={40} ry={14} fill={LAMP} opacity={0.35} filter="url(#sb-blur12)" />
    </g>
  );
};

/** a big ceiling fan seen from the side, turning */
const CeilingFan: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  const L = 120;
  return (
    <g>
      <rect x={x - 3} y={GCEIL} width={6} height={y - GCEIL} fill="#1a1d22" />
      {Array.from({ length: 5 }, (_, k) => {
        const a = t * 0.11 + (k * Math.PI * 2) / 5;
        const ex = x + Math.cos(a) * L, ey = y + 4 + Math.sin(a) * L * 0.1;
        return <line key={k} x1={x} y1={y + 4} x2={ex} y2={ey} stroke={Math.sin(a) > 0 ? "#3a3f47" : "#1c1f24"} strokeWidth={9} strokeLinecap="round" />;
      })}
      <ellipse cx={x} cy={y + 4} rx={18} ry={9} fill="#15171b" />
    </g>
  );
};

/** under the mezzanine: pegboard tool wall, workbench, tool chest, tyre rack */
const ToolWall: React.FC = () => {
  const px = 664, py = 935, pw = 300, ph = 170;
  const wr = (x: number, y: number, len: number, k: number) => (
    <g key={`w${k}`}>
      <rect x={x - 3.5} y={y} width={7} height={len} rx={3} fill="#c9ced6" />
      <circle cx={x} cy={y} r={8} fill="#c9ced6" /><rect x={x - 3} y={y - 9} width={6} height={8} fill="#30343b" />
      <circle cx={x} cy={y + len} r={7} fill="none" stroke="#c9ced6" strokeWidth={4} />
    </g>
  );
  return (
    <g>
      <rect x={px} y={py} width={pw} height={ph} fill="url(#sb-peg)" stroke="#1a1d22" strokeWidth={4} />
      {Array.from({ length: 7 }, (_, k) => wr(px + 22 + k * 20, py + 22, 44 + k * 9, k))}
      {Array.from({ length: 5 }, (_, k) => {
        const x = px + 184 + k * 22;
        return <g key={`s${k}`}><rect x={x - 6} y={py + 20} width={12} height={34} rx={4} fill={k % 2 ? "#8b9099" : "#e8e8e4"} /><rect x={x - 1.5} y={py + 54} width={3} height={36 + k * 4} fill="#c9ced6" /></g>;
      })}
      <rect x={px + 40} y={py + 130} width={90} height={8} rx={3} fill="#c9ced6" /><rect x={px + 120} y={py + 118} width={16} height={32} rx={3} fill="#e8e8e4" />
      <path d={`M${px + 190} ${py + 108} L${px + 214} ${py + 160} M${px + 214} ${py + 108} L${px + 190} ${py + 160}`} stroke="#c9ced6" strokeWidth={6} strokeLinecap="round" />
      <path d={`M${px + 240} ${py + 112} L${px + 262} ${py + 160} M${px + 262} ${py + 112} L${px + 240} ${py + 160}`} stroke="#8b9099" strokeWidth={6} strokeLinecap="round" />
      {/* under-mezzanine strip light over the bench */}
      <rect x={px + 40} y={905} width={220} height={6} rx={3} fill="#fbfcfd" />
      <path d={`M${px + 40} 911 L${px + 260} 911 L${px + 320} 1160 L${px - 20} 1160 Z`} fill="url(#sb-cone)" opacity={0.8} />
      {/* workbench */}
      <rect x={px - 12} y={1142} width={pw + 24} height={16} fill="#8a8f98" />
      <rect x={px - 12} y={1142} width={pw + 24} height={3} fill="#c9ced6" />
      <rect x={px} y={1158} width={10} height={92} fill="#2a2e35" /><rect x={px + pw - 10} y={1158} width={10} height={92} fill="#2a2e35" />
      <rect x={px} y={1210} width={pw} height={8} fill="#2a2e35" />
      <rect x={px + 18} y={1112} width={46} height={30} fill="#5a606a" /><rect x={px + 12} y={1104} width={58} height={10} fill="#7d838c" />
      <rect x={px + 190} y={1120} width={60} height={22} rx={6} fill="#4a4f57" /><circle cx={px + 220} cy={1118} r={10} fill="#7d838c" />
      {/* tool chest on wheels */}
      <rect x={985} y={1095} width={118} height={140} rx={6} fill="#1c1f24" stroke="#4a4f57" strokeWidth={2} />
      {Array.from({ length: 6 }, (_, k) => <g key={k}><rect x={991} y={1101 + k * 22} width={106} height={19} fill="#2a2e35" /><rect x={1015} y={1108 + k * 22} width={58} height={4} rx={2} fill="#c9ced6" /></g>)}
      <circle cx={998} cy={1242} r={7} fill="#111" /><circle cx={1090} cy={1242} r={7} fill="#111" />
      {/* tyre rack (right wall, runs off screen) */}
      {[1010, 1080].map((y, r) => (
        <g key={r}>
          {Array.from({ length: 4 }, (_, k) => {
            const x = 1120 + k * 42;
            return <g key={k}><rect x={x} y={y - 64} width={36} height={84} rx={14} fill="#121316" /><rect x={x + 5} y={y - 46} width={26} height={2} fill="#2f3238" /><rect x={x + 5} y={y - 26} width={26} height={2} fill="#2f3238" /><rect x={x + 5} y={y - 6} width={26} height={2} fill="#2f3238" /></g>;
          })}
          <rect x={1110} y={y + 20} width={220} height={7} fill="#6b717b" />
        </g>
      ))}
      <rect x={1110} y={930} width={7} height={320} fill="#6b717b" />
    </g>
  );
};

// ---------------------------------------------------------------- office on the mezzanine
const OX0 = 630, OX1 = 1180, OY0 = 548, OY1 = 858, DX0 = 830, DX1 = 930;
/** office door 0 shut .. 1 open */
export const officeDoor = (t: number) => (t < 1074 ? u(t, 1048, 1058) : 1 - u(t, 1074, 1084));

const Steam: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => (
  <g>
    {[0, 1, 2].map((i) => {
      const ph = ((t * 0.9 + i * 22) % 66) / 66;
      const yy = y - ph * 54;
      const xx = x + Math.sin(t * 0.08 + i * 2 + ph * 5) * 6;
      return <path key={i} d={`M${xx} ${yy} q 6 -8 0 -16 q -6 -8 0 -16`} stroke="#ffffff" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.5 * Math.sin(ph * Math.PI)} />;
    })}
  </g>
);

const Office: React.FC<{ t: number }> = ({ t }) => {
  const d = officeDoor(t);
  const w = (DX1 - DX0) * (1 - 0.78 * d), dx1 = DX0 + w, sk = 10 * d;
  return (
    <g>
      <rect x={OX0 - 40} y={OY0 - 30} width={OX1 - OX0 + 80} height={OY1 - OY0 + 60} fill={LAMP} opacity={0.08} filter="url(#sb-blur30)" />
      {/* interior */}
      <rect x={OX0} y={OY0} width={OX1 - OX0} height={OY1 - OY0} fill="url(#sb-office)" />
      <rect x={OX0} y={OY0} width={OX1 - OX0} height={14} fill="#2a2622" />
      <rect x={OX0 + 120} y={OY0 + 14} width={300} height={5} fill="#fff6e0" />
      <path d={`M${OX0 + 120} ${OY0 + 19} L${OX0 + 420} ${OY0 + 19} L${OX0 + 520} ${OY1} L${OX0 + 20} ${OY1} Z`} fill={LAMP} opacity={0.08} />
      {/* back wall: blinds window, a photo of the junk car (where it began), a shelf with a small trophy */}
      <rect x={OX0 + 30} y={OY0 + 50} width={150} height={110} fill="#2e2a27" />
      {Array.from({ length: 9 }, (_, i) => <rect key={i} x={OX0 + 34} y={OY0 + 54 + i * 12} width={142} height={7} fill="#cfc4b0" opacity={0.75} />)}
      <rect x={OX0 + 400} y={OY0 + 62} width={86} height={64} fill="#1c1a18" />
      <rect x={OX0 + 406} y={OY0 + 68} width={74} height={52} fill="#a58c6a" />
      <path d={`M${OX0 + 414} ${OY0 + 108} l8 -12 h30 l10 10 h10 v6 h-58 Z`} fill="#5c4630" />
      <circle cx={OX0 + 424} cy={OY0 + 112} r={4} fill="#2b2118" /><circle cx={OX0 + 460} cy={OY0 + 112} r={4} fill="#2b2118" />
      <rect x={OX0 + 230} y={OY0 + 118} width={130} height={5} fill="#2a2622" />
      <path d={`M${OX0 + 252} ${OY0 + 118} v-8 h-8 v-6 h22 v6 h-8 v8 Z M${OX0 + 245} ${OY0 + 104} q11 -24 22 0`} fill={GOLD} />
      <rect x={OX0 + 290} y={OY0 + 92} width={18} height={26} fill="#7d838c" /><rect x={OX0 + 312} y={OY0 + 98} width={14} height={20} fill="#5a606a" />
      {/* plant */}
      <path d={`M${OX0 + 40} ${OY1} l6 -46 h28 l6 46 Z`} fill="#2a2622" />
      {[-30, -12, 8, 24, 40].map((a, i) => <path key={i} d={`M${OX0 + 60} ${OY1 - 46} q ${a * 0.6} -40 ${a} -${70 + (i % 2) * 18}`} stroke="#5f6a58" strokeWidth={9} fill="none" strokeLinecap="round" />)}
      {/* desk, monitor, chair, coffee */}
      <rect x={OX0 + 330} y={OY1 - 92} width={220} height={12} fill="#2a2622" />
      <rect x={OX0 + 340} y={OY1 - 80} width={10} height={80} fill="#2a2622" /><rect x={OX0 + 520} y={OY1 - 80} width={10} height={80} fill="#2a2622" />
      <rect x={OX0 + 440} y={OY1 - 160} width={84} height={56} rx={4} fill="#15171b" />
      <rect x={OX0 + 446} y={OY1 - 154} width={72} height={44} fill="#3a4a5a" />
      <rect x={OX0 + 452} y={OY1 - 146} width={40} height={4} fill="#9fb3c6" /><rect x={OX0 + 452} y={OY1 - 136} width={54} height={4} fill="#9fb3c6" opacity={0.6} />
      <rect x={OX0 + 476} y={OY1 - 104} width={12} height={12} fill="#15171b" />
      <rect x={OX0 + 378} y={OY1 - 106} width={16} height={14} rx={2} fill="#efeae0" />
      <path d={`M${OX0 + 394} ${OY1 - 102} q8 2 0 9`} stroke="#efeae0" strokeWidth={3} fill="none" />
      <Steam x={OX0 + 386} y={OY1 - 110} t={t} />
      <path d={`M${OX0 + 290} ${OY1 - 120} h30 v52 h-30 Z`} fill="#1c1a18" />
      <rect x={OX0 + 280} y={OY1 - 70} width={56} height={10} fill="#1c1a18" />
      <rect x={OX0 + 304} y={OY1 - 60} width={6} height={44} fill="#1c1a18" /><rect x={OX0 + 284} y={OY1 - 16} width={48} height={5} fill="#1c1a18" />
      {/* doorway darkens as the door swings out */}
      <rect x={DX0} y={OY0 + 42} width={DX1 - DX0} height={OY1 - OY0 - 42} fill="#2a2622" opacity={0.6 * d} />
      {/* glass front: tint, mullions, transom */}
      <rect x={OX0} y={OY0} width={OX1 - OX0} height={OY1 - OY0} fill="url(#sb-glass)" />
      {[OX0, 760, DX0, DX1, 1050, OX1].map((x, i) => <rect key={i} x={x - 4} y={OY0} width={8} height={OY1 - OY0} fill="#2b2f36" />)}
      <rect x={OX0} y={OY0 + 36} width={OX1 - OX0} height={6} fill="#2b2f36" />
      <rect x={OX0 - 10} y={OY0 - 16} width={OX1 - OX0 + 20} height={18} fill="url(#sb-steel)" />
      {/* door panel (hinge at DX0): swings out, looks narrower */}
      <path d={`M${DX0} ${OY0 + 42} L${dx1} ${OY0 + 42 - sk} L${dx1} ${OY1 + sk} L${DX0} ${OY1} Z`} fill="#dfefff" fillOpacity={0.12} stroke="#2b2f36" strokeWidth={6} />
      <rect x={dx1 - 16} y={OY0 + 160} width={5} height={60} rx={2} fill="#c9ced6" />
      {d < 0.3 && <g><rect x={DX0 + 22} y={OY0 + 70} width={56} height={20} rx={3} fill="#15171b" opacity={0.85} /><text x={DX0 + 50} y={OY0 + 85} fontFamily={SANS} fontWeight={800} fontSize={12} letterSpacing={1.5} fill="#e8e8e4" textAnchor="middle">OFFICE</text></g>}
      {/* fixed reflection streaks */}
      <path d={`M${OX0 + 40} ${OY1} L${OX0 + 150} ${OY0 + 42} L${OX0 + 180} ${OY0 + 42} L${OX0 + 70} ${OY1} Z`} fill="#ffffff" opacity={0.06} />
      <path d={`M1060 ${OY1} L1150 ${OY0 + 42} L1164 ${OY0 + 42} L1074 ${OY1} Z`} fill="#ffffff" opacity={0.06} />
    </g>
  );
};

/** the mezzanine slab + posts (back plane) */
const Mezzanine: React.FC = () => (
  <g>
    <rect x={610} y={898} width={570} height={WALL_BASE_Y - 898} fill="url(#sb-under)" />
    {[640, 1150].map((x, i) => <g key={i}><rect x={x - 9} y={898} width={18} height={WALL_BASE_Y - 898} fill="#2b2f36" /><rect x={x - 9} y={898} width={4} height={WALL_BASE_Y - 898} fill="#5a606a" opacity={0.6} /></g>)}
  </g>
);
const MezzSlab: React.FC = () => (
  <g>
    <rect x={604} y={856} width={590} height={42} fill="url(#sb-steel)" />
    <rect x={604} y={856} width={590} height={4} fill="#9aa1ab" />
    <rect x={604} y={894} width={590} height={4} fill="#15171b" />
    {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={630 + i * 50} cy={878} r={2.5} fill="#8b929c" />)}
  </g>
);

/** stairs: straight steel flight, open risers, wide treads seen at 3/4 so they read as steps */
const Stairs: React.FC = () => {
  const half = 74;
  const [tx, ty] = ST0, [bx, by] = ST1;
  const treads = Array.from({ length: NSTEP - 1 }, (_, i) => stairAt((i + 1) / NSTEP));
  const rail = 150;
  const posts = [0, 3, 6, 9, 12].map((i) => stairAt(i / NSTEP));
  return (
    <g>
      <path d={`M${tx - half} ${ty + 40} L${tx + half} ${ty + 40} L${bx + half + 30} ${WALL_BASE_Y} L${bx - half - 60} ${WALL_BASE_Y} Z`} fill="#000" opacity={0.12} />
      {/* far handrail (right) */}
      {posts.map(([x, y], i) => <rect key={`fp${i}`} x={x + half - 3} y={y - rail} width={5} height={rail} fill="#4a4f57" />)}
      <line x1={tx + half} y1={ty - rail} x2={bx + half} y2={by - rail} stroke="#8b929c" strokeWidth={7} strokeLinecap="round" />
      {/* far stringer */}
      <path d={`M${tx + half} ${ty} L${bx + half} ${by} L${bx + half} ${by + 18} L${tx + half} ${ty + 30} Z`} fill="#2b2f36" />
      {treads.map(([x, y], i) => (
        <g key={i}>
          <rect x={x - half} y={y} width={2 * half} height={12} fill="#555b64" />
          <rect x={x - half} y={y} width={2 * half} height={3} fill="#b4bbc4" />
          <rect x={x - half} y={y + 12} width={2 * half} height={3} fill="#1c1f24" />
        </g>
      ))}
      <rect x={bx - half - 6} y={by - 2} width={2 * half + 12} height={6} fill="#555b64" />
      {/* near stringer */}
      <path d={`M${tx - half} ${ty} L${bx - half} ${by} L${bx - half} ${by + 14} L${tx - half} ${ty + 30} Z`} fill="#3b4048" />
      <line x1={tx - half} y1={ty + 2} x2={bx - half} y2={by + 2} stroke="#8b929c" strokeWidth={2} />
      {/* near handrail (left), behind the walker */}
      {posts.map(([x, y], i) => <rect key={`np${i}`} x={x - half - 3} y={y - rail} width={5} height={rail} fill="#5a606a" />)}
      <line x1={tx - half} y1={ty - rail} x2={bx - half} y2={by - rail} stroke="#aab1ba" strokeWidth={6} strokeLinecap="round" />
    </g>
  );
};

const GarageBack: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <GarageShell />
    <RollerDoor t={t} />
    <CeilingFan x={20} y={GCEIL + 40} t={t} />
    <WallSign t={t} />
    <Magazine />
    <WorkLamp x={500} top={GCEIL} y={900} floor={WALL_BASE_Y + 40} spread={170} t={t} seed={1} />
    <Mezzanine />
    <ToolWall />
    <Office t={t} />
    <MezzSlab />
    <GarageFloor />
    <Stairs />
  </g>
);

const GarageFront: React.FC<{ t: number }> = ({ t }) => {
  const sheen = 1 - u(t, 1052, 1060); // glass in front of him only while he is still inside
  return (
    <g>
      {sheen > 0 && (
        <g opacity={sheen}>
          <rect x={OX0} y={OY0 + 42} width={OX1 - OX0} height={OY1 - OY0 - 42} fill="#dfefff" opacity={0.08} />
          <path d={`M${OX0 + 220} ${OY1} L${OX0 + 330} ${OY0 + 42} L${OX0 + 380} ${OY0 + 42} L${OX0 + 270} ${OY1} Z`} fill="#ffffff" opacity={0.08} />
        </g>
      )}
      {/* glass railing along the mezzanine edge (gap at the stair head 885..1040) */}
      {[[612, 885], [1040, 1194]].map(([a, b], i) => (
        <g key={i}>
          <rect x={a} y={742} width={b - a} height={114} fill="#dfefff" opacity={0.08} />
          <rect x={a} y={736} width={b - a} height={7} rx={3} fill="#aab1ba" />
          {Array.from({ length: Math.floor((b - a) / 90) + 1 }, (_, k) => <rect key={k} x={a + k * 90} y={736} width={4} height={120} fill="#6b717b" />)}
          <rect x={b - 4} y={736} width={4} height={120} fill="#6b717b" />
        </g>
      ))}
    </g>
  );
};

// ================================================================= STREET
const Skyline: React.FC<{ t: number }> = ({ t }) => {
  const far = Array.from({ length: 22 }, (_, i) => ({ x: -260 + i * 72 + hash(i * 2.3) * 30, w: 60 + hash(i * 5.1) * 60, h: 140 + hash(i * 9.7) * 300 }));
  const near = Array.from({ length: 14 }, (_, i) => ({ x: -240 + i * 110 + hash(i * 4.4) * 40, w: 80 + hash(i * 6.2) * 70, h: 90 + hash(i * 3.3) * 220 }));
  const base = 1205;
  return (
    <g>
      {far.map((b, i) => <rect key={`f${i}`} x={b.x} y={base - b.h} width={b.w} height={b.h} fill="#3a2b4c" opacity={0.85} />)}
      {near.map((b, i) => (
        <g key={`n${i}`}>
          <rect x={b.x} y={base - b.h + 30} width={b.w} height={b.h} fill="#1e1830" />
          {Array.from({ length: Math.floor(b.h / 34) }, (_, r) => Array.from({ length: Math.floor(b.w / 26) }, (_, c) => {
            const id = i * 100 + r * 10 + c;
            if (hash(id * 1.7) <= 0.62) return null;
            const tw = 0.75 + 0.25 * Math.sin(t * 0.07 + id);
            return <rect key={`${r}${c}`} x={b.x + 8 + c * 26} y={base - b.h + 46 + r * 34} width={12} height={16} fill="#ffc977" opacity={0.7 * tw} />;
          }))}
        </g>
      ))}
    </g>
  );
};

const StreetLamp: React.FC<{ x: number; t: number }> = ({ x, t }) => {
  const on = 0.55 + 0.45 * u(t, 1290, 1300) * (t < 1300 ? (hash(Math.floor(t)) > 0.4 ? 1 : 0.3) : 1);
  const hy = 770;
  return (
    <g>
      <path d={`M${x + 70} ${hy + 20} L${x + 100} ${hy + 20} L${x + 230} 1300 L${x - 60} 1300 Z`} fill="url(#sb-warmcone)" opacity={on * 0.8} />
      <ellipse cx={x + 85} cy={1290} rx={170} ry={22} fill={LAMP} opacity={0.18 * on} filter="url(#sb-blur12)" />
      <rect x={x - 7} y={hy} width={14} height={1300 - hy} fill="#141218" />
      <rect x={x - 3} y={hy} width={3} height={1300 - hy} fill={GOLD} opacity={0.45} />
      <rect x={x - 14} y={1270} width={28} height={30} fill="#141218" />
      <path d={`M${x} ${hy + 6} q 10 -40 70 -36 h 40`} stroke="#141218" strokeWidth={8} fill="none" />
      <path d={`M${x + 60} ${hy - 34} h70 l-12 22 h-46 Z`} fill="#141218" />
      <ellipse cx={x + 95} cy={hy - 10} rx={28} ry={6} fill={LAMP} opacity={on} />
      <ellipse cx={x + 95} cy={hy - 6} rx={60} ry={30} fill={LAMP} opacity={0.4 * on} filter="url(#sb-blur12)" />
    </g>
  );
};

/** the garage seen from outside */
const Facade: React.FC<{ t: number }> = ({ t }) => {
  const bx0 = 440, bx1 = 1150, roof = 520, base = WALL_BASE_Y;
  const dx0 = 500, dx1 = 1070, dTop = 905;
  return (
    <g>
      <rect x={bx0} y={roof} width={bx1 - bx0} height={base - roof} fill="#26252d" />
      <rect x={bx0} y={roof} width={bx1 - bx0} height={14} fill="#36343e" />
      {/* gold rim light on the sun side */}
      <rect x={bx0} y={roof} width={26} height={base - roof} fill="url(#sb-rim)" opacity={0.55} />
      <rect x={bx0} y={roof} width={3} height={base - roof} fill={GOLD} opacity={0.8} />
      {Array.from({ length: 7 }, (_, i) => <rect key={i} x={bx0 + 100 + i * 96} y={roof + 14} width={2} height={170} fill="#000" opacity={0.25} />)}
      {/* the sign */}
      <rect x={bx0 + 30} y={roof + 30} width={540} height={150} rx={18} fill="#ffffff" opacity={0.06} filter="url(#sb-blur12)" />
      <rect x={bx0 + 40} y={roof + 40} width={520} height={130} rx={12} fill="#121318" stroke="#4a4f57" strokeWidth={3} />
      <Emblem x={bx0 + 114} y={roof + 105} r={42} fg="#f6efe0" bg="#121318" />
      <Brand x={bx0 + 345} y={roof + 124} fs={54} t={t} glow={LAMP} />
      {/* upper glazing = the mezzanine office glowing */}
      <rect x={dx0} y={roof + 200} width={dx1 - dx0} height={150} fill="#1a1820" />
      <rect x={dx0 + 8} y={roof + 208} width={dx1 - dx0 - 16} height={134} fill={LAMP} opacity={0.82} />
      <rect x={dx0 + 8} y={roof + 290} width={dx1 - dx0 - 16} height={52} fill="#d8c49a" opacity={0.6} />
      {Array.from({ length: 6 }, (_, i) => <rect key={i} x={dx0 + 20} y={roof + 216 + i * 10} width={130} height={5} fill="#b59f74" />)}
      <rect x={dx0 + 300} y={roof + 300} width={150} height={8} fill="#3e3630" /><rect x={dx0 + 380} y={roof + 262} width={52} height={34} fill="#2e2924" />
      <path d={`M${dx0 + 200} ${roof + 342} l4 -26 h18 l4 26 Z`} fill="#3e3630" /><circle cx={dx0 + 213} cy={roof + 300} r={18} fill="#4e5446" />
      {Array.from({ length: 6 }, (_, i) => <rect key={`m${i}`} x={dx0 + i * 100 - 3} y={roof + 200} width={6} height={150} fill="#1a1820" />)}
      <rect x={dx0} y={roof + 270} width={dx1 - dx0} height={4} fill="#1a1820" />
      <rect x={dx0 - 6} y={roof + 350} width={dx1 - dx0 + 12} height={10} fill="#3a3842" />
      {/* the big door: the lit hall inside */}
      <rect x={dx0} y={dTop} width={dx1 - dx0} height={base - dTop} fill="url(#sb-hall)" />
      {[dx0 + 110, dx0 + 380].map((x, i) => <g key={i}><rect x={x - 70} y={dTop + 30} width={140} height={6} rx={3} fill="#ffffff" /><path d={`M${x - 60} ${dTop + 36} L${x + 60} ${dTop + 36} L${x + 150} ${base} L${x - 150} ${base} Z`} fill="#ffffff" opacity={0.15} /></g>)}
      {/* inside: a tool wall, a lift with a car, the stairs to the mezzanine */}
      <rect x={dx0 + 30} y={dTop + 120} width={150} height={80} fill="#6f6a62" />
      {Array.from({ length: 6 }, (_, i) => <rect key={i} x={dx0 + 40 + i * 24} y={dTop + 130} width={6} height={30 + (i % 3) * 10} fill="#4b4740" />)}
      <rect x={dx0 + 230} y={dTop + 120} width={10} height={base - dTop - 120} fill="#55524b" /><rect x={dx0 + 440} y={dTop + 120} width={10} height={base - dTop - 120} fill="#55524b" />
      <path d={`M${dx0 + 250} ${dTop + 210} q 20 -50 80 -54 h 60 q 40 4 50 50 v 22 h -190 Z`} fill="#3a3833" />
      <circle cx={dx0 + 290} cy={dTop + 232} r={16} fill="#22201d" /><circle cx={dx0 + 400} cy={dTop + 232} r={16} fill="#22201d" />
      <rect x={dx0 + 240} y={dTop + 246} width={210} height={8} fill="#55524b" />
      {Array.from({ length: 7 }, (_, i) => <rect key={`s${i}`} x={dx1 - 100 + i * 12} y={dTop + 120 + i * 32} width={40} height={5} fill="#6f6a62" />)}
      <rect x={dx0} y={base - 40} width={dx1 - dx0} height={40} fill="#f6efdf" opacity={0.7} />
      {/* rolled shutter + frame */}
      <rect x={dx0 - 14} y={dTop - 34} width={dx1 - dx0 + 28} height={36} rx={6} fill="#17161b" />
      {[0, 1].map((i) => <rect key={i} x={dx0} y={dTop + i * 11} width={dx1 - dx0} height={9} fill="#4a4852" />)}
      <rect x={dx0 - 14} y={dTop} width={14} height={base - dTop} fill="#17161b" /><rect x={dx1} y={dTop} width={14} height={base - dTop} fill="#17161b" />
      <rect x={bx0} y={base - 10} width={bx1 - bx0} height={10} fill="#18171c" />
    </g>
  );
};

const StreetBack: React.FC<{ t: number }> = ({ t }) => {
  const cloudDx = (t - 1275) * 0.25;
  return (
    <g>
      <rect x={-700} y={-600} width={2500} height={1900} fill="url(#sb-sky)" />
      <circle cx={70} cy={1120} r={520} fill="url(#sb-sun)" />
      {([[-120, 640, 520, 16], [260, 720, 380, 12], [-60, 860, 640, 14], [420, 560, 300, 9]] as const).map(([x, y, w, h], i) => (
        <rect key={i} x={x + cloudDx * (0.6 + i * 0.2)} y={y} width={w} height={h} rx={h / 2} fill={i % 2 ? "#f2a36a" : "#c66a6a"} opacity={0.55} />
      ))}
      <Skyline t={t} />
      <rect x={-700} y={1150} width={2500} height={60} fill="#ffb860" opacity={0.08} filter="url(#sb-blur12)" />
      <StreetLamp x={150} t={t} />
      <Facade t={t} />
      {/* sidewalk, curb, driveway apron, road */}
      <rect x={-700} y={WALL_BASE_Y} width={2500} height={50} fill="#5b4a4c" />
      {Array.from({ length: 24 }, (_, i) => <rect key={i} x={-600 + i * 110} y={WALL_BASE_Y} width={2} height={50} fill="#000" opacity={0.2} />)}
      <rect x={-700} y={WALL_BASE_Y} width={2500} height={3} fill="#f0b46a" opacity={0.35} />
      <rect x={-700} y={1300} width={2500} height={14} fill="#7a6462" />
      <rect x={-700} y={1300} width={2500} height={3} fill="#ffd28a" opacity={0.6} />
      <path d={`M480 ${WALL_BASE_Y} L1090 ${WALL_BASE_Y} L1140 1316 L440 1316 Z`} fill="#6b5a58" />
      <rect x={-700} y={1314} width={2500} height={FLOOR_FRONT_Y - 1314 + 200} fill="url(#sb-road)" />
      <ellipse cx={120} cy={1390} rx={520} ry={70} fill="#ffb860" opacity={0.14} filter="url(#sb-blur12)" />
      <path d={`M500 ${WALL_BASE_Y} L1070 ${WALL_BASE_Y} L1210 1480 L400 1480 Z`} fill="url(#sb-doorspill)" />
      {Array.from({ length: 12 }, (_, i) => <rect key={i} x={-660 + i * 230} y={1470} width={120} height={8} fill="#d8c8a8" opacity={0.45} />)}
      <rect x={-700} y={FLOOR_FRONT_Y - 80} width={2500} height={80} fill="url(#sb-fadeBot)" />
      <rect x={-700} y={FLOOR_FRONT_Y} width={2500} height={900} fill={BG} />
    </g>
  );
};

const StreetFront: React.FC = () => (
  <g>
    {/* warm haze from the low sun, light enough to keep the figures readable */}
    <rect x={-700} y={-200} width={1400} height={2000} fill="url(#sb-haze)" />
    <rect x={-700} y={-600} width={2500} height={700} fill="url(#sb-fadeTop)" opacity={0.6} />
  </g>
);

export const SetBBack: React.FC<{ id: SceneId; t: number }> = ({ id, t }) =>
  id === "garage" ? <GarageBack t={t} /> : id === "street" ? <StreetBack t={t} /> : null;
export const SetBFront: React.FC<{ id: SceneId; t: number }> = ({ id, t }) =>
  id === "garage" ? <GarageFront t={t} /> : id === "street" ? <StreetFront /> : null;
