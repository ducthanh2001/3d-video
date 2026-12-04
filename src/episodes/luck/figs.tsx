// THEY CALLED IT LUCK — figure drawing in the Power neon look (power/neon.tsx: wide soft halo, coloured tube, white-hot core,
// hollow dark head ring), drawn straight from WORLD joints (you.ts youJ / cast.ts themAt), so put these inside the camera group.
// YOU = thin orange neon. THEM = dim grey neon, with their bows (+ string), the nocked arrow (fire tip when lit), quiver and torch.
// The NEVER arrow itself is drawn by the world (from cast.nock); the bows that shoot it are drawn here.
// Needs <LKDefs /> once inside the <svg> (filter ids lkm-*).
import React from "react";
import { V, poly } from "../../kit/core";
import { BONE } from "../../kit/hero";
import { Archer, Bow, Nocked, TORCHES, torchLit } from "./cast";
import { JW, youJ } from "./you";
import { FIRE, GRAZE_F, ORANGE, RED, S } from "./tl";

export const LKDefs: React.FC = () => (
  <defs>
    <filter id="lkm-b6" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation={6 * S} /></filter>
    <filter id="lkm-b16" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation={16 * S} /></filter>
    <filter id="lkm-b3" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation={3 * S} /></filter>
    <filter id="lkm-fl" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation={9} /></filter>
  </defs>
);

type BodyProps = { j: JW; s: number; color: string; core?: string; glow?: number; tube?: number; headFill?: string; op?: number; under?: React.ReactNode; over?: React.ReactNode };
/** the neon stick body from world joints (widths in local units * s, like NeonFig) */
export const NeonW: React.FC<BodyProps> = ({ j, s, color, core = "#fff4e6", glow = 1, tube = 1, headFill = "#140406", op = 1, under, over }) => {
  const segs = [poly(j.hip, j.kF, j.aF, j.tF), poly(j.sh, j.eF, j.wF), poly(j.hip, j.sh, j.neck), poly(j.hip, j.kN, j.aN, j.tN), poly(j.sh, j.eN, j.wN)].join(" ");
  const R = BONE.head * 1.02 * s, hx = j.head[0], hy = j.head[1];
  const layer = (w: number, c: string, extra: React.SVGProps<SVGGElement> = {}) => (
    <g {...extra}>
      <path d={segs} fill="none" stroke={c} strokeWidth={w * s} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={hx} cy={hy} r={R} fill="none" stroke={c} strokeWidth={w * s} />
    </g>
  );
  return (
    <g opacity={op}>
      {under}
      {layer(36, color, { filter: "url(#lkm-b16)", opacity: 0.55 * glow })}
      {layer(17, color, { filter: "url(#lkm-b6)", opacity: 0.9 * Math.min(1, glow) })}
      {layer(9 * tube, color)}
      {layer(3.6 * tube, core)}
      <circle cx={hx} cy={hy} r={R - 4 * s} fill={headFill} opacity={0.96} />
      <circle cx={hx} cy={hy} r={R} fill="none" stroke={color} strokeWidth={9 * tube * s} />
      <circle cx={hx} cy={hy} r={R} fill="none" stroke={core} strokeWidth={3.6 * tube * s} />
      <circle cx={j.wN[0]} cy={j.wN[1]} r={9 * s} fill={core} />
      <circle cx={j.wF[0]} cy={j.wF[1]} r={8 * s} fill={core} opacity={0.9} />
      {over}
    </g>
  );
};

// ---------------------------------------------------------------- YOU
const lerp2 = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
/** YOU: orange neon. A thin red scratch on the near upper arm after the graze (fades to a dim mark). */
export const YouFig: React.FC<{ t: number; j?: JW; graze?: boolean }> = ({ t, j = youJ(t), graze = true }) => {
  const tt = t >= 700 ? 699.9 : t;
  const g = graze && tt >= GRAZE_F ? 0.45 + 0.55 * Math.exp(-(tt - GRAZE_F) / 20) : 0;
  const a = lerp2(j.sh, j.eN, 0.2), b = lerp2(j.sh, j.eN, 0.62);
  const over = g > 0 ? (
    <g opacity={g}>
      <path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke={RED} strokeWidth={12} strokeLinecap="round" filter="url(#lkm-b3)" opacity={0.9} />
      <path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke="#ffd2cc" strokeWidth={3.5} strokeLinecap="round" />
    </g>
  ) : null;
  return <NeonW j={j} s={S} color={ORANGE} over={over} />;
};

// ---------------------------------------------------------------- THEM
const THEM_GREY = "#b8b8c2", THEM_CORE = "#eeeef4", WOOD = "#d9d4cc";
const norm = (v: V): V => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };
/** bow geometry: tips + limb curve + string (nock point if drawn) */
export const bowGeom = (b: Bow, nockPt?: V) => {
  const h = b.size ?? (b.giant ? 300 : 118), a = norm(b.dir), n: V = [-a[1], a[0]];
  const lift = b.held || b.slung ? 0 : 0.22 * h; // a bow lying on the ledge rests on its tips
  const G: V = [b.grip[0] + a[0] * lift, b.grip[1] + a[1] * lift];
  const back = 0.22 * h + 0.16 * h * b.k, close = 1 - 0.07 * b.k;
  const tA: V = [G[0] + n[0] * h * close - a[0] * back, G[1] + n[1] * h * close - a[1] * back];
  const tB: V = [G[0] - n[0] * h * close - a[0] * back, G[1] - n[1] * h * close - a[1] * back];
  const cA: V = [G[0] + n[0] * h * 0.55 + a[0] * 0.08 * h, G[1] + n[1] * h * 0.55 + a[1] * 0.08 * h];
  const cB: V = [G[0] - n[0] * h * 0.55 + a[0] * 0.08 * h, G[1] - n[1] * h * 0.55 + a[1] * 0.08 * h];
  const limbs = `M${tA[0].toFixed(1)} ${tA[1].toFixed(1)} Q${cA[0].toFixed(1)} ${cA[1].toFixed(1)} ${G[0].toFixed(1)} ${G[1].toFixed(1)} Q${cB[0].toFixed(1)} ${cB[1].toFixed(1)} ${tB[0].toFixed(1)} ${tB[1].toFixed(1)}`;
  return { G, tA, tB, limbs, a, nockPt };
};
const BowDraw: React.FC<{ b: Bow; nockPt?: V; t: number }> = ({ b, nockPt, t }) => {
  const g = bowGeom(b, nockPt);
  const tw = b.twang ? b.twang * 7 * Math.sin(t * 3.1) : 0;
  const mid: V = nockPt ?? [(g.tA[0] + g.tB[0]) / 2 + g.a[0] * tw, (g.tA[1] + g.tB[1]) / 2 + g.a[1] * tw];
  const w = b.giant ? Math.max(8, (b.size ?? 300) * 0.047) : 7;
  return (
    <g>
      <path d={g.limbs} fill="none" stroke={WOOD} strokeWidth={w * 2.4} strokeLinecap="round" opacity={0.18} />
      <path d={g.limbs} fill="none" stroke={WOOD} strokeWidth={w} strokeLinecap="round" />
      <path d={g.limbs} fill="none" stroke="#fbf8f2" strokeWidth={w * 0.32} strokeLinecap="round" opacity={0.8} />
      <path d={poly(g.tA, mid, g.tB)} fill="none" stroke="#f4f1ea" strokeWidth={b.giant ? 3.2 : 2} opacity={0.85} />
    </g>
  );
};
const Flame: React.FC<{ p: V; r: number; t: number; seed?: number; a?: number }> = ({ p, r, t, seed = 0, a = 1 }) => {
  const f = 1 + 0.18 * Math.sin(t * 1.7 + seed) + 0.1 * Math.sin(t * 3.3 + seed * 2);
  const h = r * 2.3 * f, x = p[0], y = p[1];
  const d = `M${x - r} ${y} Q${x - r * 0.9} ${y - h * 0.55} ${x + r * 0.15 * Math.sin(t * 2 + seed)} ${y - h} Q${x + r * 0.9} ${y - h * 0.5} ${x + r} ${y} Q${x} ${y + r * 0.9} ${x - r} ${y}Z`;
  return (
    <g opacity={a}>
      <circle cx={x} cy={y - r * 0.6} r={r * 2.6} fill={FIRE} opacity={0.35} filter="url(#lkm-fl)" />
      <path d={d} fill={FIRE} />
      <path d={d} fill="#ffe2a8" transform={`translate(${x} ${y}) scale(0.5) translate(${-x} ${-y})`} />
    </g>
  );
};
const ArrowOnBow: React.FC<{ n: Nocked; t: number }> = ({ n, t }) => {
  if (n.giant) return null; // the world draws NEVER
  const d = norm([n.head[0] - n.tail[0], n.head[1] - n.tail[1]]), q: V = [-d[1], d[0]];
  const h = n.head, hb: V = [h[0] - d[0] * 16, h[1] - d[1] * 16];
  const tl = n.tail, f0: V = [tl[0] + d[0] * 4, tl[1] + d[1] * 4], f1: V = [tl[0] + d[0] * 26, tl[1] + d[1] * 26];
  return (
    <g>
      <path d={poly(tl, hb)} stroke="#e8e3da" strokeWidth={3.4} strokeLinecap="round" />
      <path d={`M${h[0]} ${h[1]} L${hb[0] + q[0] * 6} ${hb[1] + q[1] * 6} L${hb[0] - q[0] * 6} ${hb[1] - q[1] * 6}Z`} fill="#f2efe8" />
      {[1, -1].map((sd) => <path key={sd} d={`M${f1[0]} ${f1[1]} L${f0[0] + q[0] * 8 * sd} ${f0[1] + q[1] * 8 * sd}`} stroke="#ffffff" strokeWidth={3} opacity={0.85} strokeLinecap="round" />)}
      {n.fire && n.lit > 0 && <Flame p={[h[0] - d[0] * 6, h[1] - d[1] * 6]} r={9} t={t} seed={h[0] * 0.01} a={n.lit} />}
    </g>
  );
};
const Quiver: React.FC<{ a: Archer }> = ({ a }) => {
  const j = a.j, s = a.st.s, back = a.st.flip ? 1 : -1;
  const p0: V = [j.hip[0] + (j.sh[0] - j.hip[0]) * 0.2 + back * 16 * s, j.hip[1] + (j.sh[1] - j.hip[1]) * 0.2];
  const p1: V = [j.sh[0] + back * 26 * s, j.sh[1] - 30 * s];
  const d = norm([p1[0] - p0[0], p1[1] - p0[1]]);
  const n = Math.min(7, a.quiver);
  return (
    <g>
      <path d={poly(p0, p1)} stroke="#1c1c22" strokeWidth={17 * s} strokeLinecap="round" />
      <path d={poly(p0, p1)} stroke="#6c6c76" strokeWidth={17 * s} strokeLinecap="round" fill="none" opacity={0.5} strokeDasharray="1 0" />
      <path d={poly(p0, p1)} stroke="#2a2a31" strokeWidth={11 * s} strokeLinecap="round" />
      {Array.from({ length: n }, (_, k) => {
        const sp = (k - (n - 1) / 2) * 3.2 * s, base: V = [p1[0] + -d[1] * sp, p1[1] + d[0] * sp];
        const tip: V = [base[0] + d[0] * 22 * s + -d[1] * sp * 0.6, base[1] + d[1] * 22 * s + d[0] * sp * 0.6];
        return <path key={k} d={poly(base, tip)} stroke="#f1eee8" strokeWidth={3.2} strokeLinecap="round" opacity={0.9} />;
      })}
    </g>
  );
};
export const Torch: React.FC<{ w: number; t: number }> = ({ w, t }) => {
  const T = TORCHES[w], lit = torchLit(w, t);
  return (
    <g>
      <path d={poly(T.base, [T.flame[0], T.flame[1] + 18])} stroke="#3a3530" strokeWidth={9} strokeLinecap="round" />
      <path d={`M${T.flame[0] - 14} ${T.flame[1] + 4} L${T.flame[0] + 14} ${T.flame[1] + 4} L${T.flame[0] + 8} ${T.flame[1] + 22} L${T.flame[0] - 8} ${T.flame[1] + 22}Z`} fill="#4a443d" />
      {lit > 0 && <Flame p={[T.flame[0], T.flame[1] + 4]} r={15} t={t} seed={w * 3} a={lit} />}
    </g>
  );
};
/** one archer: torch (behind him), quiver, lying bows, body, held bow + string, the arrow on the string */
export const ThemFig: React.FC<{ a: Archer; t: number; torch?: boolean }> = ({ a, t, torch = true }) => {
  const held = a.bows.find((b) => b.held);
  const lying = a.bows.filter((b) => !b.held && !b.slung), slung = a.bows.filter((b) => b.slung);
  const nockPt = held && a.nocked && !a.nocked.giant && held.k > 0.02 ? a.nocked.tail : held && a.nocked?.giant && held.k > 0.02 ? a.nocked.tail : undefined;
  return (
    <g>
      {torch && <Torch w={a.w} t={t} />}
      {lying.map((b, k) => <BowDraw key={k} b={b} t={t} />)}
      {slung.map((b, k) => <BowDraw key={`s${k}`} b={b} t={t} />)}
      <Quiver a={a} />
      <NeonW j={a.j} s={a.st.s} color={THEM_GREY} core={THEM_CORE} glow={0.62} tube={0.95} headFill="#0c0c10" />
      {held && <BowDraw b={held} nockPt={nockPt} t={t} />}
      {a.nocked && <ArrowOnBow n={a.nocked} t={t} />}
    </g>
  );
};
export const ThemLayer: React.FC<{ archers: Archer[]; t: number }> = ({ archers, t }) => <g>{archers.map((a) => <ThemFig key={a.id} a={a} t={t} />)}</g>;
