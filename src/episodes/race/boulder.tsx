// Boulders: a textured stone ball whose craters, moss and chips all rotate with the rolling angle (no slipping); the shading stays
// fixed to the light. At the drop YOU's stone shell splits into pieces around a gold core. Also: the wedge stone TALENT uses.
import React from "react";
import { V, clamp, hash, lerp } from "../../kit/core";
import { DROP, sm, youC, youR, youRot } from "./tl";
import { liftCore } from "./figs";

const SANS = '"Segoe UI", Arial, sans-serif';
const P = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;

/** an irregular round outline (normalised radius 1) */
const blob = (seed: number, n = 14, j = 0.08): V[] =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, r = 1 + (hash(seed * 13 + i) - 0.5) * 2 * j; return [Math.cos(a) * r, Math.sin(a) * r]; });
const closed = (pts: V[]) => "M" + pts.map(P).join("L") + "Z";

export type BoulderProps = {
  c: V; r: number; rot: number; seed: number; label?: string; labelSize?: number;
  /** 0..1 light from the low sun (upper left), storm darkness, wetness, gold under-light */
  sun: number; dark: number; wet: number; gold?: number; flash?: number; op?: number; children?: React.ReactNode;
};
export const BoulderDefs: React.FC = () => (
  <>
    <radialGradient id="rc-stone" cx="0.36" cy="0.32" r="0.78">
      <stop offset="0%" stopColor="#8a8580" /><stop offset="45%" stopColor="#56524f" /><stop offset="85%" stopColor="#2a2928" /><stop offset="100%" stopColor="#1a1a1a" />
    </radialGradient>
    <radialGradient id="rc-shade" cx="0.3" cy="0.28" r="0.85">
      <stop offset="0%" stopColor="#000" stopOpacity={0} /><stop offset="55%" stopColor="#000" stopOpacity={0.1} /><stop offset="100%" stopColor="#000" stopOpacity={0.75} />
    </radialGradient>
    <radialGradient id="rc-core" cx="0.42" cy="0.38" r="0.7">
      <stop offset="0%" stopColor="#fffbe8" /><stop offset="30%" stopColor="#ffe9a6" /><stop offset="70%" stopColor="#ffc24a" /><stop offset="100%" stopColor="#d88a14" />
    </radialGradient>
    <radialGradient id="rc-coreglow"><stop offset="0%" stopColor="#ffd77a" stopOpacity={0.9} /><stop offset="45%" stopColor="#ffb340" stopOpacity={0.35} /><stop offset="100%" stopColor="#ff9a2a" stopOpacity={0} /></radialGradient>
    <linearGradient id="rc-wetsheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#dfe6f0" stopOpacity={0.55} /><stop offset="40%" stopColor="#dfe6f0" stopOpacity={0} /></linearGradient>
  </>
);

/** the stone ball itself */
export const Boulder: React.FC<BoulderProps> = ({ c, r, rot, seed, label, labelSize = 0.25, sun, dark, wet, gold = 0, flash = 0, op = 1, children }) => {
  const outline = blob(seed, 22, 0.035).map((q) => [q[0] * r, q[1] * r] as V);
  const deg = (rot * 180) / Math.PI;
  const craters = Array.from({ length: 9 }, (_, k) => {
    const a = hash(seed + k * 3.1) * Math.PI * 2, d = 0.25 + 0.6 * hash(seed + k * 7.7), s = 0.07 + 0.11 * hash(seed + k * 5.3);
    return { x: Math.cos(a) * d * r, y: Math.sin(a) * d * r, s: s * r, e: 0.6 + 0.4 * hash(seed + k) };
  });
  const moss = Array.from({ length: 4 }, (_, k) => { const a = hash(seed * 2 + k * 9.1) * Math.PI * 2, d = 0.55 + 0.35 * hash(seed + k * 2.9); return { x: Math.cos(a) * d * r, y: Math.sin(a) * d * r, s: (0.12 + 0.1 * hash(seed + k * 4.4)) * r, a }; });
  const id = `rcclip${seed}`;
  return (
    <g opacity={op}>
      <defs><clipPath id={id}><path d={closed(outline.map((q) => [q[0] + c[0], q[1] + c[1]] as V))} /></clipPath></defs>
      <path d={closed(outline.map((q) => [q[0] + c[0], q[1] + c[1]] as V))} fill="url(#rc-stone)" />
      <g clipPath={`url(#${id})`}>
        <g transform={`translate(${c[0].toFixed(1)} ${c[1].toFixed(1)}) rotate(${deg.toFixed(2)})`}>
          {/* strata bands + texture that roll with the ball */}
          {[-0.55, -0.15, 0.3, 0.7].map((y, k) => <path key={`b${k}`} d={`M${-r * 1.1} ${(y * r).toFixed(1)} Q0 ${(y * r + r * 0.18 * (k % 2 ? 1 : -1)).toFixed(1)} ${r * 1.1} ${(y * r).toFixed(1)}`} stroke="#000" strokeOpacity={0.22} strokeWidth={r * 0.03} fill="none" />)}
          {moss.map((m, k) => <path key={`m${k}`} d={closed(blob(seed + k * 17, 9, 0.3).map((q) => [m.x + q[0] * m.s * 1.4, m.y + q[1] * m.s * 0.8] as V))} fill="#3f4a36" opacity={0.55} />)}
          {craters.map((q, k) => (
            <g key={`c${k}`}>
              <ellipse cx={q.x} cy={q.y} rx={q.s} ry={q.s * q.e} fill="#1c1b1a" opacity={0.65} />
              <ellipse cx={q.x + q.s * 0.15} cy={q.y + q.s * 0.15} rx={q.s * 0.8} ry={q.s * q.e * 0.75} fill="#3a3836" opacity={0.7} />
              <path d={`M${q.x - q.s} ${q.y} A${q.s} ${q.s * q.e} 0 0 1 ${q.x + q.s} ${q.y}`} stroke="#a29b93" strokeOpacity={0.35} strokeWidth={r * 0.012} fill="none" />
            </g>
          ))}
          {Array.from({ length: 26 }, (_, k) => { const a = hash(seed + k * 1.7) * 6.283, d = hash(seed + k * 2.3) * 0.95 * r; return <circle key={`p${k}`} cx={Math.cos(a) * d} cy={Math.sin(a) * d} r={r * (0.008 + 0.014 * hash(k + seed))} fill={k % 3 ? "#1b1a19" : "#9d968e"} opacity={0.6} />; })}
          {label && (
            <g transform={`translate(${(r * 0.26).toFixed(1)} ${(r * 0.4).toFixed(1)})`}>
              <text x={0} y={r * labelSize * 0.36} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={r * labelSize} letterSpacing={r * 0.01} fill="#c9c2b8" opacity={0.5} transform={`translate(${-r * 0.012} ${-r * 0.012})`}>{label}</text>
              <text x={0} y={r * labelSize * 0.36} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={r * labelSize} letterSpacing={r * 0.01} fill="#0e0d0c" opacity={0.92}>{label}</text>
            </g>
          )}
          {children}
        </g>
        {/* fixed light: dark side away from the sun, storm darkening, wet sheen on top */}
        <circle cx={c[0]} cy={c[1]} r={r * 1.05} fill="url(#rc-shade)" />
        {dark > 0 && <circle cx={c[0]} cy={c[1]} r={r * 1.05} fill="#05060a" opacity={dark * 0.55} />}
        {wet > 0 && <ellipse cx={c[0] - r * 0.25} cy={c[1] - r * 0.55} rx={r * 0.55} ry={r * 0.32} fill="url(#rc-wetsheen)" opacity={wet} />}
        {gold > 0 && <circle cx={c[0] - r * 0.9} cy={c[1] + r * 0.25} r={r * 0.9} fill="#ffb84a" opacity={0.28 * gold} filter="url(#rc-b30)" />}
        {flash > 0 && <circle cx={c[0]} cy={c[1] - r * 0.3} r={r} fill="#dfe8ff" opacity={0.45 * flash} filter="url(#rc-b16)" />}
      </g>
      {/* rim light from the sun / sky */}
      <path d={`M${c[0] - r * 0.92} ${c[1] - r * 0.36} A${r} ${r} 0 0 1 ${c[0] + r * 0.36} ${c[1] - r * 0.93}`} stroke={sun > 0.3 ? "#e9d6b8" : "#c9d2e0"} strokeWidth={r * 0.02} strokeOpacity={0.25 + 0.3 * Math.max(sun, wet)} fill="none" strokeLinecap="round" />
    </g>
  );
};

/** contact shadow on the slope, stretched by the low sun */
export const ContactShadow: React.FC<{ p: V; r: number; sun: number; ang: number }> = ({ p, r, sun, ang }) => (
  <g transform={`translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${(-ang * 57.2958).toFixed(1)})`}>
    <ellipse cx={r * 0.5 * sun} cy={2} rx={r * (0.75 + 0.9 * sun)} ry={r * 0.09} fill="#000" opacity={0.55} filter="url(#rc-b6)" />
    <ellipse cx={0} cy={1} rx={r * 0.35} ry={r * 0.04} fill="#000" opacity={0.8} />
  </g>
);

/** heartbeat pulses in the breath-hold (music near-silent) */
const BEATS = [552, 562, 571, 581, 590, 596];
export const heartbeat = (t: number) => BEATS.reduce((a, b) => Math.max(a, t >= b ? Math.exp(-(t - b) / 3.5) : 0), 0);
/** the wedge stone (a chock) */
export const Wedge: React.FC<{ p: V; s: number; a?: number; op?: number }> = ({ p, s, a = 0, op = 1 }) => (
  <g opacity={op} transform={`translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${(-22 + a).toFixed(1)}) scale(${s.toFixed(3)})`}>
    <path d="M-46 0 L40 0 L20 -40 L-30 -26 Z" fill="#4a4643" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
    <path d="M-30 -26 L20 -40 L14 -30 L-24 -20 Z" fill="#7a746d" opacity={0.7} />
  </g>
);

// ---------------------------------------------------------------- the break: shell pieces + gold core
const rate = (t: number) => (t < 603 ? 1 : t < 607 ? lerp(1, 0.28, (t - 603) / 4) : t < 640 ? 0.28 : t < 662 ? lerp(0.28, 1, (t - 640) / 22) : 1);
const TAUS: number[] = (() => { const a: number[] = []; let acc = 0; for (let f = 0; f <= 820; f++) { a[f] = acc; for (let k = 0; k < 4; k++) acc += rate(f + (k + 0.5) / 4) / 4; } return a; })();
const tau = (t: number) => { const tt = clamp(t, 0, 819), f = Math.floor(tt); return TAUS[f] + (TAUS[f + 1] - TAUS[f]) * (tt - f); };
export const dtau = (t: number) => Math.max(0, tau(t) - tau(DROP));
const NP = 8;
/** core centre: rises a little and floats after the break */
export const coreC = (t: number): V => liftCore(t).c;
export const coreR = (t: number) => liftCore(t).r;
export const ShellBreak: React.FC<{ t: number; lit: number }> = ({ t, lit }) => {
  if (t < DROP) return null;
  const T = dtau(t), R = youR(DROP), c0 = youC(Math.min(t, 612)), rot0 = youRot(DROP);
  const pieces: React.ReactNode[] = [];
  // irregular cut angles so the chunks are uneven
  const cuts = Array.from({ length: NP + 1 }, (_, k) => (k === NP ? Math.PI * 2 : (k / NP) * Math.PI * 2 + (k ? (hash(k * 4.4) - 0.5) * 0.45 : 0)));
  for (let k = 0; k < NP; k++) {
    const a0 = cuts[k] + rot0, a1 = cuts[k + 1] + rot0;
    const pts: V[] = [];
    const m = 7;
    for (let i = 0; i <= m; i++) { const a = lerp(a0, a1, i / m); pts.push([Math.cos(a) * R * (1 + (hash(k * 9 + i) - 0.5) * 0.03), Math.sin(a) * R * (1 + (hash(k * 9 + i) - 0.5) * 0.03)]); }
    // jagged radial edge in, ragged inner face, jagged edge out
    const inner = (i: number) => 0.5 + 0.2 * hash(k * 3 + i);
    const e1: V = [Math.cos(a1 + 0.05) * R * 0.78, Math.sin(a1 + 0.05) * R * 0.78];
    pts.push(e1);
    for (let i = m; i >= 0; i--) { const a = lerp(a0, a1, i / m); pts.push([Math.cos(a) * R * inner(i), Math.sin(a) * R * inner(i)]); }
    pts.push([Math.cos(a0 - 0.05) * R * 0.76, Math.sin(a0 - 0.05) * R * 0.76]);
    const am = (a0 + a1) / 2, sp = 13 + 9 * hash(k * 1.3);
    const dx = Math.cos(am) * sp * T, dy = Math.sin(am) * sp * T - 6 * T + 0.55 * T * T;
    const spin = (hash(k * 7.7) - 0.5) * 9 * T;
    const fade = 1 - sm(30, 60, T);
    if (fade <= 0) continue;
    const mid: V = [Math.cos(am) * R * 0.8, Math.sin(am) * R * 0.8];
    pieces.push(
      <g key={k} opacity={fade} transform={`translate(${(c0[0] + dx).toFixed(1)} ${(c0[1] + dy).toFixed(1)}) rotate(${spin.toFixed(1)} ${mid[0].toFixed(1)} ${mid[1].toFixed(1)})`}>
        <path d={closed(pts)} fill="url(#rc-stone)" stroke="#121110" strokeWidth={4} />
        <path d={closed(pts)} fill="#000" opacity={0.25} />
        <path d={"M" + pts.slice(m + 1).map(P).join("L")} stroke="#ffcf6a" strokeWidth={7} fill="none" opacity={0.9 * lit} strokeLinejoin="round" />
      </g>,
    );
  }
  // small chips flying out
  for (let k = 0; k < 22; k++) {
    const a = hash(k * 2.1) * Math.PI * 2, sp = 16 + 18 * hash(k * 3.3);
    const x = c0[0] + Math.cos(a) * (R * 0.9 + sp * T), y = c0[1] + Math.sin(a) * (R * 0.9 + sp * T) - 4 * T + 0.5 * T * T;
    const f = 1 - sm(20, 45, T);
    if (f <= 0) continue;
    pieces.push(<rect key={`c${k}`} x={x} y={y} width={10 + 12 * hash(k)} height={8 + 8 * hash(k + 1)} fill="#4a4643" stroke="#111" strokeWidth={2} opacity={f} transform={`rotate(${T * 20 * (hash(k) - 0.5) * 4} ${x} ${y})`} />);
  }
  return <g>{pieces}</g>;
};
export const GoldCore: React.FC<{ t: number }> = ({ t }) => {
  if (t < DROP) return null;
  const c = coreC(t), r = coreR(t), a = sm(DROP, DROP + 3, t), pulse = 1 + 0.03 * Math.sin(t * 0.2);
  return (
    <g opacity={a}>
      <circle cx={c[0]} cy={c[1]} r={r * 3.0 * pulse} fill="url(#rc-coreglow)" opacity={0.85} />
      <g opacity={0.35 + 0.15 * Math.sin(t * 0.1)}>
        {Array.from({ length: 16 }, (_, k) => {
          const ang = (k / 16) * Math.PI * 2 + t * 0.004, L = r * (2.2 + 0.8 * hash(k));
          const p1: V = [c[0] + Math.cos(ang - 0.05) * r, c[1] + Math.sin(ang - 0.05) * r], p2: V = [c[0] + Math.cos(ang + 0.05) * r, c[1] + Math.sin(ang + 0.05) * r];
          return <path key={k} d={`M${P(p1)} L${P([c[0] + Math.cos(ang) * L, c[1] + Math.sin(ang) * L])} L${P(p2)}Z`} fill="#ffe2a0" opacity={0.35} filter="url(#rc-b6)" />;
        })}
      </g>
      <circle cx={c[0]} cy={c[1]} r={r * 1.25} fill="#ffcf6a" opacity={0.55} filter="url(#rc-b16)" />
      <circle cx={c[0]} cy={c[1]} r={r * pulse} fill="url(#rc-core)" />
      <circle cx={c[0] - r * 0.3} cy={c[1] - r * 0.32} r={r * 0.28} fill="#fffef6" opacity={0.6} filter="url(#rc-b16)" />
    </g>
  );
};
