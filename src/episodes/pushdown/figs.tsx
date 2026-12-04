// THE HARDER THEY PUSH YOU DOWN — figure drawing in the Power neon look (power/neon.tsx: wide soft halo, coloured tube, white-hot
// core, hollow dark head ring), drawn from SOLVED joints so the hinted knees / elbows of you.ts render exactly. No faces.
// YOU = orange #ff8a2a (+ sweat). THEM = dim grey neon, a small THEM label over the head. The big THEM wears two huge boots.
// Needs the blur filters once in the SVG: <PDDefs /> (ids pdf-b4/6/16/30, filter regions in the FIGURE's local units).
//
// Layering for the integrator: giant (<ThemFig f={big}/>, depth 1) -> weights -> YOU (<YouFig/>) -> <BigBoot t/> (the stomping
// boot, over YOU's head) -> THEM depth 0 / -1. <ThemLayer figs depth={...}/> filters by depth.
import React from "react";
import { D2R, V, poly } from "../../kit/core";
import { BONE, Joints } from "../../kit/hero";
import { BOOT, ThemState, bigBootRots, bootAt } from "./cast";
import { PoseX, YouState, solveX, sweatAt, youAt } from "./you";
import { ORANGE, S, SANS, WHITE } from "./tl";

const F = (id: string, s: number) => (
  <filter id={id} filterUnits="userSpaceOnUse" x={-1600} y={-1600} width={3200} height={3200}><feGaussianBlur stdDeviation={s} /></filter>
);
export const PDDefs: React.FC = () => (
  <defs>
    {F("pdf-b4", 4)}{F("pdf-b6", 6)}{F("pdf-b16", 16)}{F("pdf-b30", 30)}
  </defs>
);

/** the foot: perpendicular to the shin (toward the facing side); if that would dig into the ground it lies back along the shin */
const toe = (k: V, a: V): V => {
  const dx = a[0] - k[0], dy = a[1] - k[1], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
  // standing-ish (shin near vertical, ankle near the ground): toe on the ground (heel may be up)
  if (Math.abs(ux) < 0.55 && uy > 0 && a[1] < -1 && a[1] > -24) return [a[0] + Math.sqrt(Math.max(0, 24 * 24 - a[1] * a[1])), 0];
  const f: V = [a[0] + uy * 22, a[1] - ux * 22];   // shin direction rotated -90 deg
  if (f[1] > -2 && a[1] > -30) return [a[0] + ux * 20, a[1] + uy * 20 > -3 ? -3 : a[1] + uy * 20]; // lies along the plate
  return f;
};
type BodyProps = {
  j: Joints; bow?: number; lean?: number; x: number; y: number; s: number; flip?: boolean; rot?: number; op?: number;
  color: string; core?: string; glow?: number; tube?: number; headFill?: string; noToes?: boolean;
  under?: React.ReactNode; over?: React.ReactNode;
};
/** NeonFig's rendering from joints (+ an optional bowed spine) */
export const NeonBody: React.FC<BodyProps> = ({ j, bow = 0, lean = 0, x, y, s, flip, rot = 0, op = 1, color, core = "#fff4e6", glow = 1, tube = 1, headFill = "#140406", noToes, under, over }) => {
  const L = lean * D2R, n: V = [-Math.cos(L), -Math.sin(L)];
  const mid: V = [(j.hip[0] + j.sh[0]) / 2 + n[0] * bow, (j.hip[1] + j.sh[1]) / 2 + n[1] * bow];
  const spine = bow > 0.5 ? poly(j.hip, [(j.hip[0] + mid[0]) / 2 + n[0] * bow * 0.35, (j.hip[1] + mid[1]) / 2 + n[1] * bow * 0.35], mid, [(mid[0] + j.sh[0]) / 2 + n[0] * bow * 0.35, (mid[1] + j.sh[1]) / 2 + n[1] * bow * 0.35], j.sh, j.neck) : poly(j.hip, j.sh, j.neck);
  const legF = noToes ? poly(j.hip, j.kF, j.aF) : poly(j.hip, j.kF, j.aF, toe(j.kF, j.aF));
  const legN = noToes ? poly(j.hip, j.kN, j.aN) : poly(j.hip, j.kN, j.aN, toe(j.kN, j.aN));
  const segs = [legF, poly(j.sh, j.eF, j.wF), spine, legN, poly(j.sh, j.eN, j.wN)].join(" ");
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
      {glow > 0.02 && layer(36, color, { filter: "url(#pdf-b16)", opacity: 0.55 * glow })}
      {glow > 0.02 && layer(17, color, { filter: "url(#pdf-b6)", opacity: 0.9 * Math.min(1, glow) })}
      {layer(9 * tube, color)}
      {layer(3.6 * tube, core)}
      <circle cx={hx} cy={hy} r={R - 4} fill={headFill} opacity={0.96} />
      <circle cx={hx} cy={hy} r={R} fill="none" stroke={color} strokeWidth={9 * tube} />
      <circle cx={hx} cy={hy} r={R} fill="none" stroke={core} strokeWidth={3.6 * tube} />
      <circle cx={j.wN[0]} cy={j.wN[1]} r={9} fill={core} />
      <circle cx={j.wF[0]} cy={j.wF[1]} r={8} fill={core} opacity={0.9} />
      {over}
    </g>
  );
};
const bodyOf = (p: PoseX) => ({ j: solveX(p), bow: p.bow ?? 0, lean: p.lean });

// ---------------------------------------------------------------- YOU
export const YouFig: React.FC<{ t: number; st?: YouState; showSweat?: boolean }> = ({ t, st = youAt(t), showSweat = true }) => {
  const b = bodyOf(st.pose);
  // strain: the tube runs a touch hotter (whiter core, brighter halo) under the load
  const glow = 1 + 0.35 * st.strain;
  const drops = showSweat ? sweatAt(t) : [];
  return (
    <g>
      <NeonBody {...b} x={st.x} y={st.y} s={S} flip={st.flip} rot={st.rot} color={ORANGE} glow={glow} />
      {drops.map((d, i) => <ellipse key={i} cx={d.x} cy={d.y} rx={d.r * S * 0.8} ry={d.r * S} fill={WHITE} opacity={0.85 * d.a} />)}
    </g>
  );
};

// ---------------------------------------------------------------- THEM
const T_GREY = "#b8b8c2", T_CORE = "#eeeef4";
/** the boot profile in the giant's local units, ankle at (0,0), toe toward +x, sole bottom at y = BOOT.h */
const Boot: React.FC<{ rot?: number; glow?: number }> = ({ rot = 0, glow = 0.6 }) => {
  const { heel, toe: tx, h, top } = BOOT;
  const upper = `M${heel + 2} ${h - 6} L${heel} ${top + 10} Q${heel} ${top} ${heel + 12} ${top} L${10} ${top} Q${16} ${top + 14} ${30} ${4} L${tx - 10} ${10} Q${tx + 2} ${14} ${tx + 2} ${h - 6} Z`;
  const sole = `M${heel - 3} ${h - 7} L${tx + 4} ${h - 7} Q${tx + 6} ${h} ${tx} ${h} L${heel} ${h} Q${heel - 4} ${h} ${heel - 3} ${h - 7} Z`;
  const tread = Array.from({ length: 8 }, (_, i) => { const xx = heel + 4 + i * ((tx - heel) / 8); return `M${xx} ${h} l4 -4 l4 4`; }).join(" ");
  const laces = [0, 1, 2].map((i) => `M${-2 + i * 9} ${top + 6 + i * 5} l10 -4`).join(" ");
  return (
    <g transform={`rotate(${rot.toFixed(2)})`}>
      <path d={upper} fill="none" stroke={T_GREY} strokeWidth={12} filter="url(#pdf-b6)" opacity={0.8 * glow} />
      <path d={upper} fill="#202027" stroke={T_GREY} strokeWidth={3.4} strokeLinejoin="round" />
      <path d={sole} fill="#2c2c34" stroke={T_GREY} strokeWidth={3} strokeLinejoin="round" />
      <path d={tread} fill="none" stroke="#7d7d88" strokeWidth={1.6} />
      <path d={laces} fill="none" stroke={T_CORE} strokeWidth={1.8} strokeLinecap="round" opacity={0.8} />
    </g>
  );
};
export const ThemFig: React.FC<{ f: ThemState; t: number; label?: boolean; nearBoot?: boolean }> = ({ f, t, label = true, nearBoot = false }) => {
  const b = bodyOf(f.pose);
  const j = b.j;
  let over: React.ReactNode = null;
  if (f.big) {
    const [rn, rf] = bigBootRots(t);
    over = (
      <>
        <g transform={`translate(${j.aF[0]} ${j.aF[1]})`}><Boot rot={rf} /></g>
        {nearBoot && <g transform={`translate(${j.aN[0]} ${j.aN[1]})`}><Boot rot={rn} /></g>}
      </>
    );
  }
  const R = BONE.head * 1.02 * f.s;
  const fs = f.big ? 52 : 30;
  return (
    <g opacity={f.op}>
      <NeonBody {...b} x={f.x} y={f.y} s={f.s} flip={f.flip} rot={f.rot} color={T_GREY} core={T_CORE} glow={f.big ? 0.55 : 0.6} tube={f.big ? 0.9 : 0.95} headFill="#0c0c10" noToes={f.big} over={over} />
      {label && (
        <text x={f.head[0]} y={f.head[1] - R - fs * 0.6} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={fs} letterSpacing={fs * 0.12} fill="#d4d4dc" stroke="#0a0a0c" strokeWidth={fs * 0.16} paintOrder="stroke" opacity={0.92}>THEM</text>
      )}
    </g>
  );
};
/** the big THEM's stomping (near) boot on its own, for drawing OVER YOU (bootAt = sole bottom centre + world rotation) */
export const BigBoot: React.FC<{ t: number }> = ({ t }) => {
  const b = bootAt(t);
  if (b.op <= 0.01) return null;
  const cx = (BOOT.heel + BOOT.toe) / 2;
  return (
    <g opacity={b.op} transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.rot.toFixed(2)}) scale(${-b.s} ${b.s}) translate(${-cx} ${-BOOT.h})`}>
      <Boot />
    </g>
  );
};
/** draw THEM of one depth (1 = giant behind the weights, 0 = on the ledge / pit, -1 = on top of the stack) */
export const ThemLayer: React.FC<{ figs: ThemState[]; t: number; depth?: number }> = ({ figs, t, depth }) => (
  <g>{figs.filter((f) => depth === undefined || f.depth === depth).map((f) => <ThemFig key={f.id} f={f} t={t} />)}</g>
);
