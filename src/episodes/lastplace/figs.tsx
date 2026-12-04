// LAST PLACE — figure drawing. The Power neon look (power/neon.tsx: wide soft halo, coloured tube, white-hot core, hollow dark
// head ring) drawn from SOLVED JOINTS, so the hinted knees / elbows of you.ts (the wrong-way knee at the snap, the crawl) render
// exactly. YOU = orange with the red knee; rivals / officials / fans = dim grey neon.
// Needs the blur filters once in the SVG: <LPDefs /> (ids pw-b4/6/16/30, the same as the Power/StopYou scenes).
import React from "react";
import { V, poly } from "../../kit/core";
import { BONE, Joints } from "../../kit/hero";
import { CastFig } from "./cast";
import { YouState, crackA, snapFlash, solveX, sweatAt, youAt } from "./you";
import { GREY, ORANGE, RED, S, SERIF, WHITE } from "./tl";

const toe = (a: V): V => (a[1] < -2 && a[1] > -24 ? [a[0] + Math.sqrt(Math.max(0, 24 * 24 - a[1] * a[1])), 0] : [a[0] + 20, a[1] + 2]);

export const LPDefs: React.FC = () => (
  <defs>
    <filter id="pw-b4" filterUnits="userSpaceOnUse" x={-3000} y={-3000} width={9000} height={9000}><feGaussianBlur stdDeviation={4} /></filter>
    <filter id="pw-b6" filterUnits="userSpaceOnUse" x={-3000} y={-3000} width={9000} height={9000}><feGaussianBlur stdDeviation={6} /></filter>
    <filter id="pw-b16" filterUnits="userSpaceOnUse" x={-3000} y={-3000} width={9000} height={9000}><feGaussianBlur stdDeviation={16} /></filter>
    <filter id="pw-b30" filterUnits="userSpaceOnUse" x={-3000} y={-3000} width={9000} height={9000}><feGaussianBlur stdDeviation={30} /></filter>
    <filter id="lp-fx" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={10} /></filter>
  </defs>
);

type BodyProps = {
  j: Joints; x: number; y: number; s: number; flip?: boolean; rot?: number; op?: number;
  color: string; core?: string; glow?: number; tube?: number; headFill?: string;
  /** drawn in the figure's local space, under / over the tubes */
  under?: React.ReactNode; over?: React.ReactNode;
};
/** NeonFig's rendering, from joints (identical layers, widths and filters) */
export const NeonBody: React.FC<BodyProps> = ({ j, x, y, s, flip, rot = 0, op = 1, color, core = "#fff4e6", glow = 1, tube = 1, headFill = "#140406", under, over }) => {
  const segs = [poly(j.hip, j.kF, j.aF, toe(j.aF)), poly(j.sh, j.eF, j.wF), poly(j.hip, j.sh, j.neck), poly(j.hip, j.kN, j.aN, toe(j.aN)), poly(j.sh, j.eN, j.wN)].join(" ");
  const R = BONE.head * 1.02, hx = j.head[0], hy = j.head[1];
  const layer = (w: number, c: string, extra: React.SVGProps<SVGGElement> = {}) => (
    <g {...extra}>
      <path d={segs} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={hx} cy={hy} r={R} fill="none" stroke={c} strokeWidth={w} />
    </g>
  );
  return (
    <g opacity={op} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(flip ? -1 : 1) * s} ${s}) rotate(${rot.toFixed(2)})`}>
      {under}
      {layer(36, color, { filter: "url(#pw-b16)", opacity: 0.55 * glow })}
      {layer(17, color, { filter: "url(#pw-b6)", opacity: 0.9 * Math.min(1, glow) })}
      {layer(9 * tube, color)}
      {layer(3.6 * tube, core)}
      {/* the head on top: limbs passing behind it (head resting on the arms) stay hidden */}
      <circle cx={hx} cy={hy} r={R - 4} fill={headFill} opacity={0.96} />
      <circle cx={hx} cy={hy} r={R} fill="none" stroke={color} strokeWidth={9 * tube} />
      <circle cx={hx} cy={hy} r={R} fill="none" stroke={core} strokeWidth={3.6 * tube} />
      <circle cx={j.wN[0]} cy={j.wN[1]} r={9} fill={core} />
      <circle cx={j.wF[0]} cy={j.wF[1]} r={8} fill={core} opacity={0.9} />
      {over}
    </g>
  );
};

/** a race bib on the torso (number upright, never mirrored) */
const Bib: React.FC<{ j: Joints; text: string; color: string; flip?: boolean; w?: number; h?: number; fs?: number }> = ({ j, text, color, flip, w = 34, h = 30, fs = 24 }) => {
  const cx = j.hip[0] + (j.sh[0] - j.hip[0]) * 0.62, cy = j.hip[1] + (j.sh[1] - j.hip[1]) * 0.62;
  const ang = (Math.atan2(j.sh[0] - j.hip[0], -(j.sh[1] - j.hip[1])) * 180) / Math.PI;
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${ang}) scale(${flip ? -1 : 1} 1)`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={5} fill="#141418" stroke={color} strokeWidth={2.5} opacity={0.95} />
      <text x={0} y={fs * 0.36} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} fill={color}>{text}</text>
    </g>
  );
};

// ---------------------------------------------------------------- YOU
const lerp2 = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
/** zig-zag crack from mid-thigh, across the knee, down the shin (local units) */
const crackPath = (j: Joints): string => {
  const pts: V[] = [];
  const seg = (a: V, b: V, n: number, k0: number, k1: number, side: number) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    for (let i = 0; i <= n; i++) { const k = k0 + ((k1 - k0) * i) / n, o = (i % 2 ? 1 : -1) * (2.5 + (i % 3) * 1.2) * side; const p = lerp2(a, b, k); pts.push([p[0] + nx * o, p[1] + ny * o]); }
  };
  seg(j.hip, j.kN, 2, 0.7, 1, 1);
  seg(j.kN, j.aN, 4, 0.08, 0.7, 1);
  return poly(...pts);
};
export const YouFig: React.FC<{ t: number; st?: YouState; showSweat?: boolean }> = ({ t, st = youAt(t), showSweat = true }) => {
  const j = solveX(st.pose);
  const kg = st.kneeGlow, fl = snapFlash(t), cr = crackA(t), cg = st.crampGlow;
  const pulse = 0.82 + 0.18 * Math.sin(t * 0.35);
  const calf = lerp2(j.kF, j.aF, 0.45);
  // the hurt knee: the tube around it turns red (a short red section of thigh + shin)
  const kneeSeg = poly(lerp2(j.kN, j.hip, 0.3), j.kN, lerp2(j.kN, j.aN, 0.3));
  const under = (
    <>
      {kg > 0 && <circle cx={j.kN[0]} cy={j.kN[1]} r={46} fill={RED} filter="url(#pw-b16)" opacity={0.55 * kg * pulse} />}
      {cg > 0 && <circle cx={calf[0]} cy={calf[1]} r={40} fill={RED} filter="url(#pw-b16)" opacity={0.8 * cg} />}
    </>
  );
  const over = (
    <>
      {kg > 0 && (
        <g opacity={kg}>
          <path d={kneeSeg} fill="none" stroke={RED} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" filter="url(#pw-b6)" opacity={0.9 * pulse} />
          <path d={kneeSeg} fill="none" stroke={RED} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
          <path d={kneeSeg} fill="none" stroke="#ffd0c8" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={j.kN[0]} cy={j.kN[1]} r={9} fill="#fff0ec" />
        </g>
      )}
      {cr > 0 && (
        <g opacity={cr}>
          <path d={crackPath(j)} fill="none" stroke={RED} strokeWidth={6} strokeLinejoin="miter" filter="url(#pw-b4)" />
          <path d={crackPath(j)} fill="none" stroke="#fff0ea" strokeWidth={2} strokeLinejoin="miter" />
        </g>
      )}
      {fl > 0 && (
        <g opacity={fl}>
          <circle cx={j.kN[0]} cy={j.kN[1]} r={26 + 44 * fl} fill={RED} filter="url(#pw-b30)" opacity={0.75} />
          <circle cx={j.kN[0]} cy={j.kN[1]} r={10 + 8 * fl} fill="#fff1ee" filter="url(#pw-b6)" opacity={0.8} />
          {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + 0.3, r0 = 40, r1 = 40 + 70 * fl * (i % 2 ? 0.6 : 1); return <path key={i} d={`M${j.kN[0] + Math.cos(a) * r0} ${j.kN[1] + Math.sin(a) * r0} L${j.kN[0] + Math.cos(a) * r1} ${j.kN[1] + Math.sin(a) * r1}`} stroke="#ffd8d0" strokeWidth={3} strokeLinecap="round" opacity={0.8} />; })}
        </g>
      )}
      {cg > 0 && <circle cx={calf[0]} cy={calf[1]} r={10 + 10 * cg} fill="#ffe6e0" opacity={cg} />}
      <Bib j={j} text="4" color={ORANGE} flip={st.flip} />
    </>
  );
  const drops = showSweat ? sweatAt(t) : [];
  return (
    <g>
      {st.trail && st.trail[1] > st.trail[0] + 2 && <DragTrail x0={st.trail[0]} x1={st.trail[1]} />}
      <NeonBody j={j} x={st.x} y={st.y} s={S} flip={st.flip} rot={st.rot} color={ORANGE} under={under} over={over} />
      {drops.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r * S} fill={WHITE} opacity={0.85 * d.a} />)}
    </g>
  );
};
/** the faint red drag mark the hurt leg leaves on the track (world x0 -> x1, at the track surface) */
export const DragTrail: React.FC<{ x0: number; x1: number }> = ({ x0, x1 }) => (
  <g>
    <defs>
      <linearGradient id="lp-trail" gradientUnits="userSpaceOnUse" x1={x0} y1={0} x2={x1} y2={0}>
        <stop offset="0%" stopColor={RED} stopOpacity={0} />
        <stop offset="25%" stopColor={RED} stopOpacity={0.35} />
        <stop offset="100%" stopColor={RED} stopOpacity={0.6} />
      </linearGradient>
    </defs>
    <rect x={x0} y={-9} width={x1 - x0} height={12} rx={6} fill="url(#lp-trail)" filter="url(#lp-fx)" />
    <rect x={x0} y={-5} width={x1 - x0} height={4} rx={2} fill="url(#lp-trail)" />
  </g>
);

// ---------------------------------------------------------------- the cast
const CAST_GREY = "#b8b8c2", CAST_CORE = "#eeeef4";
export const CastFigure: React.FC<{ f: CastFig }> = ({ f }) => {
  const j = solveX(f.pose);
  const dim = f.kind === "fan" ? 0.5 : 0.62;
  let over: React.ReactNode = null, under: React.ReactNode = null;
  if (f.kind === "rival" && f.n != null) over = <Bib j={j} text={String(f.n)} color={GREY} flip={f.flip} />;
  if (f.kind === "official") {
    // a dark vest round the torso, OFFICIAL written up it
    const a = lerp2(j.hip, j.sh, 0.08), b = lerp2(j.hip, j.sh, 0.92);
    const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    over = (
      <g transform={`translate(${a[0]} ${a[1]}) rotate(${ang})`}>
        <rect x={0} y={-17} width={L} height={34} rx={9} fill="#202026" stroke={CAST_GREY} strokeWidth={2.5} opacity={0.96} />
        <g transform={`translate(${L / 2} 0) scale(${f.flip ? -1 : 1} 1)`}>
          <text x={0} y={6} textAnchor="middle" fontFamily='"Segoe UI", Arial, sans-serif' fontWeight={800} fontSize={16} letterSpacing={1.5} fill="#e9e9ef">OFFICIAL</text>
        </g>
      </g>
    );
  }
  return <NeonBody j={j} x={f.x} y={f.y} s={f.s} flip={f.flip} rot={f.rot} op={f.op} color={CAST_GREY} core={CAST_CORE} glow={dim} tube={f.kind === "fan" ? 0.85 : 0.95} headFill="#0c0c10" under={under} over={over} />;
};
/** draw a list of cast figures far-to-near */
export const CastLayer: React.FC<{ figs: CastFig[] }> = ({ figs }) => (
  <g>{[...figs].sort((a, b) => b.depth - a.depth).map((f) => <CastFigure key={`${f.kind}${f.id}`} f={f} />)}</g>
);
