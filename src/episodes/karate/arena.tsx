// The grand arena at night, neon-on-charcoal: a roof truss with hanging spotlights and volumetric beams, a giant screen,
// tiered stands packed with ~900 silhouettes that react to the story (cheer / laugh / fall silent / erupt, flags, phone
// lights, camera flashes; they walk backward out of the stands in the rewind), LED boards reading FINAL, the judges'
// table, the square tatami with a cool spotlight pool, gold confetti. World coordinates; the stage camera applies
// parallax per layer (see scene.tsx). Pure functions of the action clock a / film frame t.
import React from "react";
import { V, clamp, hash, lerp } from "../../kit/core";
import { BEAT, COOL, GOLD, RED, SANS, crowdMood, mix, sm } from "./tl";
import { FLOOR } from "./moves";

export const HZ = 760; // horizon (world y) for the floor perspective
export const MAT_FAR = 1300; // far edge of the tatami
export const WX0 = -900, WX1 = 2100; // world extent drawn

// ---------------------------------------------------------------- defs
export const ArenaDefs: React.FC = () => (
  <>
    <linearGradient id="ka-wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#07080b" /><stop offset="45%" stopColor="#101218" /><stop offset="70%" stopColor="#14161d" /><stop offset="100%" stopColor="#0b0c10" />
    </linearGradient>
    <linearGradient id="ka-beam" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f4f8ff" stopOpacity={0.55} /><stop offset="45%" stopColor="#dfe8ff" stopOpacity={0.16} /><stop offset="100%" stopColor="#dfe8ff" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="ka-beamG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#fff1c4" stopOpacity={0.6} /><stop offset="45%" stopColor="#ffd77a" stopOpacity={0.18} /><stop offset="100%" stopColor="#ffcf5a" stopOpacity={0} />
    </linearGradient>
    <radialGradient id="ka-pool" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#e9f0ff" stopOpacity={0.42} /><stop offset="55%" stopColor="#c9d6f2" stopOpacity={0.14} /><stop offset="100%" stopColor="#c9d6f2" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="ka-poolG" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#ffe6a6" stopOpacity={0.45} /><stop offset="60%" stopColor="#ffcf5a" stopOpacity={0.12} /><stop offset="100%" stopColor="#ffcf5a" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="ka-shadow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#000" stopOpacity={0.75} /><stop offset="100%" stopColor="#000" stopOpacity={0} />
    </radialGradient>
    <linearGradient id="ka-mat" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1a1d25" /><stop offset="35%" stopColor="#22252f" /><stop offset="100%" stopColor="#101217" />
    </linearGradient>
    <linearGradient id="ka-screen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1b2130" /><stop offset="100%" stopColor="#0d1018" />
    </linearGradient>
    <linearGradient id="ka-tier" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1a1c23" /><stop offset="100%" stopColor="#0f1015" />
    </linearGradient>
  </>
);

/** text that stays readable when the world is mirrored (the reverse-angle replay) */
const MText: React.FC<{ x: number; y: number; mir: boolean; children: React.ReactNode } & React.SVGProps<SVGTextElement>> = ({ x, y, mir, children, ...rest }) => (
  <g transform={mir ? `translate(${2 * x} 0) scale(-1 1)` : undefined}>
    <text x={x} y={y} {...rest}>{children}</text>
  </g>
);

// ---------------------------------------------------------------- lights (state of the rig)
/** how much each hanging spotlight is on (0..1): dies one by one in the rewind, a single work light in the flashback */
export const lightOn = (t: number, i: number) => {
  if (t < BEAT.rewind[0] + 2) return 1;
  if (t < BEAT.back - 12) { const off = BEAT.rewind[0] + 3 + i * 2.2; const k = 1 - sm(off, off + 2, t); return k > 0.05 ? k * (0.7 + 0.3 * Math.sin(t * 3 + i)) : 0; }
  const on = BEAT.back - 12 + i * 1.5;
  return sm(on, on + 3, t);
};
export const FIXTURES = [-520, -180, 160, 500, 840, 1180, 1520, 1860];
const TRUSS_Y = 140;

export const Roof: React.FC<{ t: number; a: number; mir: boolean }> = ({ t, a, mir }) => {
  void mir;
  const out: React.ReactNode[] = [];
  // dark roof structure + truss
  out.push(<rect key="wall" x={WX0} y={-400} width={WX1 - WX0} height={1800} fill="url(#ka-wall)" />);
  // roof girders (perspective-ish diagonals)
  for (let k = 0; k < 14; k++) {
    const x = WX0 + k * 230;
    out.push(<path key={`g${k}`} d={`M${x} ${-200} L${x + 120} ${TRUSS_Y - 30}`} stroke="#1d2029" strokeWidth={10} />);
  }
  out.push(<rect key="tr1" x={WX0} y={TRUSS_Y - 26} width={WX1 - WX0} height={8} fill="#2a2e38" />);
  out.push(<rect key="tr2" x={WX0} y={TRUSS_Y + 8} width={WX1 - WX0} height={8} fill="#2a2e38" />);
  const zig = Array.from({ length: 70 }, (_, k) => `${k ? "L" : "M"}${WX0 + k * 44} ${k % 2 ? TRUSS_Y + 10 : TRUSS_Y - 20}`).join(" ");
  out.push(<path key="zig" d={zig} stroke="#262a33" strokeWidth={4} fill="none" />);
  // the fixtures
  FIXTURES.forEach((x, i) => {
    const on = lightOn(t, i);
    out.push(
      <g key={`f${i}`}>
        <path d={`M${x} ${TRUSS_Y + 16} L${x} ${TRUSS_Y + 40}`} stroke="#30343e" strokeWidth={5} />
        <rect x={x - 26} y={TRUSS_Y + 40} width={52} height={46} rx={8} fill="#1a1c22" stroke="#3a3f4a" strokeWidth={2} />
        <ellipse cx={x} cy={TRUSS_Y + 88} rx={22} ry={8} fill={on > 0.05 ? "#f6f9ff" : "#2a2d35"} opacity={0.4 + 0.6 * on} />
        {on > 0.05 && <ellipse cx={x} cy={TRUSS_Y + 90} rx={60} ry={26} fill="#eef4ff" opacity={0.35 * on} filter="url(#kt-b16)" />}
      </g>,
    );
  });
  void a;
  return <g>{out}</g>;
};

/** volumetric beams from each fixture onto the fight */
export const Beams: React.FC<{ t: number; a: number; target: number; gold: number }> = ({ t, a, target, gold }) => {
  const out: React.ReactNode[] = [];
  FIXTURES.forEach((x, i) => {
    const on = lightOn(t, i);
    if (on <= 0.02) return;
    // sweep during the eruption
    const sweep = gold > 0 ? Math.sin(a * 0.05 + i * 1.7) * 260 * gold : Math.sin(a * 0.012 + i) * 30;
    const tx = target + (i - 3.5) * 70 + sweep, top: V = [x, TRUSS_Y + 90], w0 = 20, w1 = 220;
    const d = `M${top[0] - w0} ${top[1]} L${top[0] + w0} ${top[1]} L${tx + w1} ${FLOOR + 20} L${tx - w1} ${FLOOR + 20} Z`;
    out.push(<path key={i} d={d} fill={gold > 0.5 && i % 2 === 0 ? "url(#ka-beamG)" : "url(#ka-beam)"} opacity={0.55 * on} filter="url(#kt-b16)" style={{ mixBlendMode: "screen" }} />);
  });
  // dust motes drifting in the light
  const motes = Array.from({ length: 50 }, (_, k) => {
    const x = target - 600 + hash(k * 3.1) * 1200 + Math.sin(a * 0.02 + k) * 30, y = 260 + ((hash(k * 7.7) * 1100 + a * (0.4 + hash(k) * 0.6)) % 1100);
    return <circle key={`m${k}`} cx={x} cy={y} r={1.2 + 1.6 * hash(k * 2.2)} fill="#e8eeff" opacity={0.25 * (0.5 + 0.5 * Math.sin(a * 0.2 + k))} />;
  });
  return <g>{out}<g opacity={lightOn(t, 3)}>{motes}</g></g>;
};

// ---------------------------------------------------------------- the giant screen
export const Jumbotron: React.FC<{ t: number; mir: boolean; ko: number }> = ({ t, mir, ko }) => {
  const x = 700, y = 300, w = 560, h = 230;
  const on = lightOn(t, 4);
  const empty = t >= BEAT.rewind[1] && t < BEAT.back - 6;
  return (
    <g>
      <path d={`M${x - w * 0.3} ${TRUSS_Y + 16} L${x - w * 0.3} ${y - h / 2} M${x + w * 0.3} ${TRUSS_Y + 16} L${x + w * 0.3} ${y - h / 2}`} stroke="#2d313b" strokeWidth={5} />
      <rect x={x - w / 2 - 14} y={y - h / 2 - 14} width={w + 28} height={h + 28} rx={10} fill="#14161c" stroke="#353a46" strokeWidth={3} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} fill="url(#ka-screen)" />
      {!empty && (
        <g opacity={0.35 + 0.65 * on}>
          <rect x={x - w / 2} y={y - h / 2} width={w} height={h} fill="#9fb4e0" opacity={0.06} />
          {ko > 0 ? (
            <MText x={x} y={y + 52} mir={mir} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontSize={150} fill={GOLD} opacity={0.6 + 0.4 * Math.abs(Math.sin(t * 0.25))}>K.O.</MText>
          ) : (
            <MText x={x} y={y + 50} mir={mir} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontSize={150} letterSpacing={14} fill="#e6edff" opacity={0.9}>FINAL</MText>
          )}
          {/* scanlines */}
          {Array.from({ length: 23 }, (_, k) => <rect key={k} x={x - w / 2} y={y - h / 2 + k * 10} width={w} height={2} fill="#000" opacity={0.25} />)}
        </g>
      )}
      <rect x={x - w / 2 - 40} y={y - h / 2 - 40} width={w + 80} height={h + 80} rx={30} fill="#cfdcff" opacity={empty ? 0 : 0.05 * on} filter="url(#kt-b16)" />
    </g>
  );
};

// ---------------------------------------------------------------- the stands + crowd
type Row = { y: number; r: number; x0: number; n: number; gap: number; tone: number };
const ROWS: Row[] = (() => {
  const ys = [1214, 1128, 1046, 968, 896, 830, 770, 716, 668, 626];
  return ys.map((y, i) => { const r = 17 - i * 1.15, gap = r * 2.65; const x0 = WX0 + 10, n = Math.floor((WX1 - WX0) / gap); return { y, r, x0, n, gap, tone: 1 - i * 0.07 }; });
})();
export const Stands: React.FC<{ t: number; a: number; mir: boolean; focusX: number }> = ({ t, a, mir, focusX }) => {
  const m = crowdMood(t);
  const out: React.ReactNode[] = [];
  // tiers (back to front so the front rows overlap)
  for (let ri = ROWS.length - 1; ri >= 0; ri--) {
    const R = ROWS[ri], r = R.r;
    const stepTop = R.y + r * 2.2;
    // the tier riser
    out.push(<rect key={`t${ri}`} x={WX0} y={stepTop} width={WX1 - WX0} height={(ri === 0 ? 60 : ROWS[ri - 1].y - R.y) + 6} fill="url(#ka-tier)" />);
    out.push(<path key={`te${ri}`} d={`M${WX0} ${stepTop} L${WX1} ${stepTop}`} stroke="#2e323d" strokeWidth={1.5} />);
    let bodies = "", heads = "", arms = "", rims = "", seats = "";
    const flags: React.ReactNode[] = [], lights: React.ReactNode[] = [];
    for (let k = 0; k < R.n; k++) {
      const id = ri * 1000 + k, h1 = hash(id * 1.37), h2 = hash(id * 2.71), h3 = hash(id * 5.13);
      const x0 = R.x0 + k * R.gap + (h1 - 0.5) * r * 0.6;
      // empty seats (always drawn; people sit over them)
      seats += `M${(x0 - r * 1.1).toFixed(1)} ${(stepTop - 2).toFixed(1)} L${(x0 - r * 1.1).toFixed(1)} ${(stepTop - r * 1.4).toFixed(1)} L${(x0 + r * 1.1).toFixed(1)} ${(stepTop - r * 1.4).toFixed(1)} L${(x0 + r * 1.1).toFixed(1)} ${(stepTop - 2).toFixed(1)} `;
      // presence: in the rewind the crowd walks backward up the stairs, row by row (front rows last)
      let pres = 1, dx = 0, dy = 0;
      if (m.present < 1) {
        const ord = (ROWS.length - ri) / ROWS.length * 0.6 + h2 * 0.4; // back rows leave first
        const leaving = t < BEAT.back - 12;
        const p = leaving ? clamp((1 - m.present) * 1.6 - ord * 0.6) : clamp(1 - (m.present * 1.6 - ord * 0.6));
        pres = 1 - p; dy = -p * r * 7; dx = (h3 - 0.5) * p * r * 6;
        if (pres < 0.03) continue;
      }
      // mood -> pose
      const ph = h1 * 6.28;
      const cheerOn = h2 < m.cheer * 0.85 || h2 < m.erupt * 0.97;
      const stand = Math.max(m.erupt * (h3 < 0.95 ? 1 : 0), m.cheer > 0.8 ? (h3 < 0.5 ? 1 : 0) : 0, m.gasp * (h3 < 0.4 ? 1 : 0));
      let bob = 0;
      if (cheerOn) bob = Math.abs(Math.sin(a * (0.28 + 0.12 * h3) + ph)) * r * (0.5 + 0.8 * m.erupt);
      if (m.laugh > 0) bob += Math.abs(Math.sin(a * 1.1 + ph)) * r * 0.25 * m.laugh;
      if (m.silent > 0) bob *= 1 - m.silent;
      const lean = m.gasp * r * 0.4 * (h1 - 0.3);
      const x = x0 + dx + lean, y = R.y - stand * r * 1.4 - bob + dy;
      bodies += `M${(x - r * 1.85).toFixed(1)} ${(y + r * 3.4).toFixed(1)} L${(x - r * 1.55).toFixed(1)} ${(y + r * 1.7).toFixed(1)} Q${x.toFixed(1)} ${(y + r * 1.05).toFixed(1)} ${(x + r * 1.55).toFixed(1)} ${(y + r * 1.7).toFixed(1)} L${(x + r * 1.85).toFixed(1)} ${(y + r * 3.4).toFixed(1)} Z `;
      heads += `M${(x + r).toFixed(1)} ${y.toFixed(1)} A${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(x - r).toFixed(1)} ${y.toFixed(1)} A${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(x + r).toFixed(1)} ${y.toFixed(1)} `;
      rims += `M${(x - r * 0.8).toFixed(1)} ${(y - r * 0.55).toFixed(1)} Q${x.toFixed(1)} ${(y - r * 1.25).toFixed(1)} ${(x + r * 0.8).toFixed(1)} ${(y - r * 0.55).toFixed(1)} `;
      // arms: cheering (up, waving), laughing (one pointing at the mat)
      if (cheerOn && m.silent < 0.5) {
        const wv = Math.sin(a * (0.4 + 0.2 * h1) + ph) * r * 0.9;
        const up = r * (2.4 + 0.6 * h3);
        arms += `M${(x - r * 1.3).toFixed(1)} ${(y + r * 1.8).toFixed(1)} L${(x - r * 1.9 + wv * 0.5).toFixed(1)} ${(y - up).toFixed(1)} M${(x + r * 1.3).toFixed(1)} ${(y + r * 1.8).toFixed(1)} L${(x + r * 1.9 + wv).toFixed(1)} ${(y - up + r * 0.2).toFixed(1)} `;
        if (h1 > 0.93) {
          // a flag on a stick
          const fx = x + r * 1.9 + wv, fy = y - up - r * 2.2, fl = Math.sin(a * 0.5 + ph) * r * 0.5;
          flags.push(<g key={`fl${id}`}><path d={`M${fx} ${fy + r * 2.4} L${fx} ${fy - r * 0.4}`} stroke="#8a90a0" strokeWidth={r * 0.18} /><path d={`M${fx} ${fy - r * 0.4} Q${fx + r * 1.2} ${fy - r * 0.2 + fl} ${fx + r * 2.6} ${fy + fl} L${fx + r * 2.6} ${fy + r * 1.4 + fl} Q${fx + r * 1.2} ${fy + r * 1.2 + fl * 0.6} ${fx} ${fy + r * 1.1} Z`} fill={m.erupt > 0.5 && h2 > 0.5 ? GOLD : "#d8dde8"} opacity={0.85} /></g>);
        }
      } else if (m.laugh > 0.3 && h3 > 0.55) {
        const dirx = Math.sign(focusX - x) || 1;
        arms += `M${(x + dirx * r * 1.3).toFixed(1)} ${(y + r * 1.8).toFixed(1)} L${(x + dirx * r * 3.4).toFixed(1)} ${(y + r * 2.2).toFixed(1)} `;
      }
      // phone lights + camera flashes
      if (h3 > 0.9 && (m.cheer > 0.5 || m.erupt > 0.3) && m.silent < 0.5) {
        const lx = x + r * 1.9, ly = y - r * 1.6;
        lights.push(<rect key={`p${id}`} x={lx - r * 0.35} y={ly - r * 0.6} width={r * 0.7} height={r * 1.2} rx={r * 0.15} fill="#f4f8ff" opacity={0.85} />);
      }
      const fl0 = Math.floor(a / 9 + h1 * 30), fp = (a / 9 + h1 * 30) % 1;
      if (hash(id * 9.1 + fl0 * 3.3) > 0.985 && (m.cheer > 0.6 || m.erupt > 0.4) && m.silent < 0.5 && fp < 0.35) {
        const fa = 1 - fp / 0.35;
        lights.push(<g key={`c${id}`} opacity={fa}><circle cx={x} cy={y - r} r={r * 2.6} fill="#ffffff" opacity={0.35} filter="url(#kt-b6)" /><path d={`M${x - r * 2.2} ${y - r} L${x + r * 2.2} ${y - r} M${x} ${y - r * 3.2} L${x} ${y + r * 1.2}`} stroke="#fff" strokeWidth={r * 0.18} /></g>);
      }
      void pres;
    }
    const tone = R.tone, bodyC = mix("#262932", "#15171c", 1 - tone), rimC = mix("#7d869a", "#3c414e", 1 - tone);
    const pres = m.present < 1 ? clamp(m.present * 1.4) : 1;
    out.push(
      <g key={`r${ri}`}>
        <path d={seats} fill="#15171d" stroke="#262a33" strokeWidth={1} />
        <g opacity={pres}>
          <path d={arms} stroke={rimC} strokeWidth={r * 0.75} strokeLinecap="round" fill="none" opacity={0.9} />
          <path d={arms} stroke={bodyC} strokeWidth={r * 0.45} strokeLinecap="round" fill="none" />
          <path d={bodies} fill={bodyC} />
          <path d={heads} fill={bodyC} />
          <path d={rims} stroke={rimC} strokeWidth={r * 0.22} fill="none" strokeLinecap="round" />
          {flags}
          {lights}
        </g>
      </g>,
    );
  }
  void mir;
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- the barrier, LED boards, judges' table
export const Barrier: React.FC<{ t: number; a: number; mir: boolean }> = ({ t, a, mir }) => {
  const y = 1236, h = 58, on = Math.max(0.25, lightOn(t, 2));
  const words: React.ReactNode[] = [];
  for (let k = 0; k < 9; k++) {
    const x = WX0 + 170 + k * 340 + ((a * 1.2) % 340);
    words.push(<MText key={k} x={x} y={y + 42} mir={mir} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontSize={40} letterSpacing={8} fill="#cfe0ff" opacity={0.75 * on}>FINAL</MText>);
  }
  return (
    <g>
      <rect x={WX0} y={y} width={WX1 - WX0} height={h} fill="#0c0e14" />
      <rect x={WX0} y={y + 4} width={WX1 - WX0} height={h - 8} fill="#141a28" opacity={on} />
      <g clipPath="url(#ka-ledclip)">{words}</g>
      <defs><clipPath id="ka-ledclip"><rect x={WX0} y={y} width={WX1 - WX0} height={h} /></clipPath></defs>
      <path d={`M${WX0} ${y} L${WX1} ${y} M${WX0} ${y + h} L${WX1} ${y + h}`} stroke="#3a4152" strokeWidth={2} />
      <rect x={WX0} y={y + 4} width={WX1 - WX0} height={h - 8} fill="#9fbaff" opacity={0.05 * on} filter="url(#kt-b6)" />
    </g>
  );
};
/** the judges' table at the back edge of the mat: three seated judges with red / white flags */
export const Judges: React.FC<{ t: number; a: number; erupt: number }> = ({ t, a, erupt }) => {
  const x0 = 40, y = 1296;
  const empty = t >= BEAT.rewind[1] && t < BEAT.back - 6;
  return (
    <g>
      {!empty && [0, 1, 2].map((k) => {
        const x = x0 + 70 + k * 105, b = Math.sin(a * 0.07 + k) * 1.5;
        const up = erupt > 0 ? clamp(erupt * 2 - k * 0.2) : 0;
        const fy = y - 40 - up * 50 + b;
        return (
          <g key={k}>
            <circle cx={x} cy={y - 62 + b} r={15} fill="#0f0c10" stroke="#8ea2c2" strokeWidth={4} />
            <path d={`M${x - 22} ${y - 18} Q${x} ${y - 52 + b} ${x + 22} ${y - 18} Z`} fill="#1b2335" stroke="#6f84a6" strokeWidth={2} />
            {/* flags */}
            <path d={`M${x - 18} ${y - 20} L${x - 26} ${fy}`} stroke="#8a90a0" strokeWidth={2} />
            <rect x={x - 40} y={fy - 16} width={16} height={12} fill={RED} opacity={0.85} />
            <path d={`M${x + 18} ${y - 20} L${x + 26} ${fy - up * 10}`} stroke="#8a90a0" strokeWidth={2} />
            <rect x={x + 24} y={fy - 16 - up * 10} width={16} height={12} fill="#f2f2f2" opacity={0.9} />
          </g>
        );
      })}
      <rect x={x0} y={y - 20} width={360} height={46} rx={4} fill="#151821" stroke="#3a4152" strokeWidth={2} />
      <rect x={x0 + 8} y={y - 14} width={344} height={10} fill="#202533" />
    </g>
  );
};

// ---------------------------------------------------------------- the tatami
const VX = 700;
const matY = (z: number) => HZ + (MAT_FAR - HZ) / z;
const matX = (X: number, y: number) => VX + (X - VX) * ((y - HZ) / (MAT_FAR - HZ));
export const Tatami: React.FC<{ t: number; focusX: number; pool: number; gold: number }> = ({ t, focusX, pool, gold }) => {
  const out: React.ReactNode[] = [];
  out.push(<rect key="base" x={WX0} y={MAT_FAR} width={WX1 - WX0} height={1400} fill="url(#ka-mat)" />);
  // tile rows
  const zs = [1, 0.86, 0.74, 0.64, 0.555, 0.48, 0.415, 0.36, 0.31];
  zs.forEach((z, i) => { const y = matY(z); out.push(<path key={`h${i}`} d={`M${WX0} ${y} L${WX1} ${y}`} stroke="#2c303b" strokeWidth={1.5 + i * 0.3} />); });
  for (let k = -10; k <= 14; k++) {
    const X = VX + k * 150, yb = 2400;
    out.push(<path key={`v${k}`} d={`M${matX(X, MAT_FAR)} ${MAT_FAR} L${matX(X, yb)} ${yb}`} stroke="#2a2e38" strokeWidth={1.5} />);
  }
  // the competition square: a lighter border band (8 m area), alternating tone tiles inside
  const xl = 40, xr = 1500;
  for (let i = 0; i < zs.length - 1; i++) {
    for (let k = -10; k <= 14; k++) {
      if ((i + k) % 2) continue;
      const y0 = matY(zs[i]), y1 = matY(zs[i + 1]), X0 = VX + k * 150, X1 = X0 + 150;
      if (X1 < xl - 300 || X0 > xr + 300) continue;
      out.push(<path key={`q${i}_${k}`} d={`M${matX(X0, y0)} ${y0} L${matX(X1, y0)} ${y0} L${matX(X1, y1)} ${y1} L${matX(X0, y1)} ${y1} Z`} fill="#ffffff" opacity={0.022} />);
    }
  }
  const ya = matY(0.95), yb = matY(0.4);
  out.push(<path key="sq" d={`M${matX(xl, ya)} ${ya} L${matX(xr, ya)} ${ya} L${matX(xr, yb)} ${yb} L${matX(xl, yb)} ${yb} Z`} fill="none" stroke="#5a6478" strokeWidth={5} opacity={0.6} />);
  // start lines (white tape)
  [520, 900].forEach((X, k) => { const y0 = matY(0.8), y1 = matY(0.68); out.push(<path key={`s${k}`} d={`M${matX(X, y0)} ${y0} L${matX(X, y1)} ${y1}`} stroke="#d8dde8" strokeWidth={6} opacity={0.5} />); });
  // the spotlight pool on the fighters
  if (pool > 0) {
    out.push(<ellipse key="pool" cx={focusX} cy={FLOOR + 10} rx={760} ry={190} fill="url(#ka-pool)" opacity={pool} />);
    if (gold > 0) out.push(<ellipse key="poolg" cx={focusX} cy={FLOOR + 10} rx={700} ry={180} fill="url(#ka-poolG)" opacity={gold} />);
  }
  void t;
  return <g>{out}</g>;
};
export const Shadow: React.FC<{ x: number; w: number; a?: number }> = ({ x, w, a = 1 }) => <ellipse cx={x} cy={FLOOR + 6} rx={w} ry={w * 0.16} fill="url(#ka-shadow)" opacity={a} />;

// ---------------------------------------------------------------- gold confetti (front layer), from the KO on
export const Confetti: React.FC<{ t: number; cx: number; front: boolean }> = ({ t, cx, front }) => {
  const t0 = BEAT.contact + 14;
  if (t < t0) return null;
  const out: React.ReactNode[] = [];
  const N = front ? 70 : 110;
  for (let i = 0; i < N; i++) {
    const s = front ? 100 + i : i, h1 = hash(s * 1.3), h2 = hash(s * 2.9), h3 = hash(s * 4.7);
    const start = t0 + h1 * 60, u = t - start;
    if (u < 0) continue;
    const vy = (front ? 7 : 4.5) + h2 * 4, y = -60 + ((u * vy + h3 * 400) % 2100);
    const x = cx - 900 + h3 * 1800 + Math.sin(u * 0.06 + s) * 50;
    const w = (front ? 22 : 12) * (0.7 + 0.6 * h1), hh = w * 0.55, flip = Math.cos(u * (0.15 + 0.1 * h2) + s);
    const col = h2 > 0.25 ? GOLD : "#fff2c4";
    out.push(<rect key={i} x={x - w / 2} y={y - (hh * Math.abs(flip)) / 2} width={w} height={Math.max(1, hh * Math.abs(flip))} fill={col} opacity={front ? 0.95 : 0.75} transform={`rotate(${((u * 3 + s * 40) % 360).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})`} />);
  }
  return <g>{out}</g>;
};
void COOL; void lerp;
