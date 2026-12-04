// The two neon figures. Skeleton, IK and head size come from the karate rig (src/episodes/karate/rig.tsx: solveK, HEAD_R 26
// + ring 6.5); the look is the channel's plain neon tube (Power / Weight / Lift): wide soft halo, tube, white-hot core,
// hollow dark head ring, no face. MOTIVATION = grey neon + a headband with two fluttering tails. DISCIPLINE = bright white.
// Props are drawn by the scenes in world space between the body and the near arm (`mid`), so hands really hold them.
import React from "react";
import { V, clamp, hash, lerp } from "../../kit/core";
import { Pose } from "../../kit/hero";
import { HEAD_R, HEAD_RING, KJ, KP, Placed, solveK, toWorld } from "../karate/rig";

export type { KP, Placed };
export const kp = (p: Pose, extra: Partial<KP> = {}): KP => ({ hip: p.hip, lean: p.lean, head: p.head, hN: p.hN, hF: p.hF, fN: p.fN, fF: p.fF, eN: p.elbow ?? 1, eF: p.elbow ?? 1, ...extra });

export type Look = { tube: string; core: string; glow: string; glowA: number; far: string; band?: boolean };
export const LOOK_D: Look = { tube: "#f4f7ff", core: "#ffffff", glow: "#dfe8ff", glowA: 1, far: "#a9b1c0" };
export const LOOK_M: Look = { tube: "#9ba2ae", core: "#d9dde4", glow: "#80868f", glowA: 0.42, far: "#5f656f", band: true };

export type FigS = { st: Placed; pose: KP };
export const jointW = (f: FigS, k: keyof KJ): V => { const j = solveK(f.pose); return toWorld(f.st, j.hip, j[k] as V); };
export const headW = (f: FigS) => jointW(f, "head");
/** local point -> world */
export const locW = (f: FigS, p: V): V => { const j = solveK(f.pose); return toWorld(f.st, j.hip, p); };
/** world point -> local (inverse of toWorld, incl. the whole-body rotation) */
export const worldL = (f: FigS, w: V): V => {
  const { st } = f, j = solveK(f.pose);
  let q: V = [(w[0] - st.x) / (st.face * (st.sx ?? 1) * st.s), (w[1] - st.y) / st.s];
  if (st.rot) { const a = (-st.rot * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), dx = q[0] - j.hip[0], dy = q[1] - j.hip[1]; q = [j.hip[0] + dx * c - dy * s, j.hip[1] + dx * s + dy * c]; }
  return q;
};
/** set the hands of a pose so the wrists land on world points (props are placed first, then the arms reach for them) */
export const reach = (f: FigS, wN: V | null, wF: V | null): FigS => {
  const j = solveK(f.pose);
  const p = { ...f.pose };
  if (wN) { const l = worldL(f, wN); p.hN = [l[0] - j.shN[0], l[1] - j.shN[1]]; }
  if (wF) { const l = worldL(f, wF); p.hF = [l[0] - j.shF[0], l[1] - j.shF[1]]; }
  return { st: f.st, pose: p };
};

const P = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const pl = (...pts: V[]) => pts.map((q, i) => `${i ? "L" : "M"}${P(q)}`).join(" ");

export type NeonProps = {
  f: FigS; look: Look; t: number; op?: number; glow?: number;
  /** drawn in WORLD space between the body and the near arm (a shovel, a match box) */
  mid?: React.ReactNode;
  /** drawn in WORLD space behind everything (a held object behind the far arm) */
  back?: React.ReactNode;
  /** ghost silhouette for motion smear / time-lapse (0..1 alpha) */
  ghost?: number;
  /** red burn glow on the near fingertips 0..1 */
  burn?: number;
  /** headband tail swing (local units per frame of head velocity, x) */
  wind?: number;
  /** extra stroke dim (dusty, tired) 0..1 */
  dim?: number;
  /** dark outline strength 0..1 (separates the grey figure from mid-tone sand) */
  ink?: number;
  fid?: string;
};

export const Neon: React.FC<NeonProps> = ({ f, look, t, op = 1, glow = 1, mid, back, ghost, burn = 0, wind = 0, dim = 0, ink = 0, fid = "st" }) => {
  const { st } = f, j = solveK(f.pose);
  const sx = st.sx ?? 1;
  const tf = `translate(${st.x.toFixed(1)} ${st.y.toFixed(1)}) scale(${(st.face * sx * st.s).toFixed(4)} ${st.s.toFixed(4)})${st.rot ? ` rotate(${st.rot.toFixed(2)} ${j.hip[0].toFixed(1)} ${j.hip[1].toFixed(1)})` : ""}`;
  const R = HEAD_R, hx = j.head[0], hy = j.head[1];
  const farD = [pl(j.hip, j.kF, j.aF, j.toeF), pl(j.shF, j.eF, j.wF)].join(" ");
  const bodyD = [pl(j.hip, j.kN, j.aN, j.toeN), pl(j.hip, j.sh, j.neck)].join(" ");
  const nearD = pl(j.shN, j.eN, j.wN);
  const tube = dim > 0 ? mixC(look.tube, "#5a5248", dim * 0.55) : look.tube;
  if (ghost !== undefined) {
    return (
      <g transform={tf} opacity={ghost * op}>
        <path d={[farD, bodyD, nearD].join(" ")} fill="none" stroke={look.glow} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={hx} cy={hy} r={R} fill="none" stroke={look.glow} strokeWidth={12} />
      </g>
    );
  }
  const g = look.glowA * glow;
  const layers = (d: string, col: string, coreA: number, head = false) => (
    <g>
      {g > 0.01 && <g filter={`url(#${fid}-b16)`} opacity={Math.min(1, 0.55 * g)}><path d={d} fill="none" stroke={look.glow} strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" />{head && <circle cx={hx} cy={hy} r={R} fill="none" stroke={look.glow} strokeWidth={22} />}</g>}
      {g > 0.01 && <g filter={`url(#${fid}-b6)`} opacity={Math.min(1, 0.9 * g)}><path d={d} fill="none" stroke={col} strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" />{head && <circle cx={hx} cy={hy} r={R} fill="none" stroke={col} strokeWidth={13} />}</g>}
      <path d={d} fill="none" stroke="#050506" strokeWidth={14 + 8 * ink} strokeLinecap="round" strokeLinejoin="round" opacity={0.55 + 0.4 * ink} />
      {head && ink > 0 && <circle cx={hx} cy={hy} r={R} fill="none" stroke="#050506" strokeWidth={HEAD_RING + 10} opacity={0.9 * ink} />}
      <path d={d} fill="none" stroke={col} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={look.core} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" opacity={coreA} />
    </g>
  );
  // headband: a band round the head a third down from the crown, knot at the back, two tails trailing
  let band: React.ReactNode = null;
  if (look.band) {
    const ux = (j.head[0] - j.neck[0]), uy = (j.head[1] - j.neck[1]), ul = Math.hypot(ux, uy) || 1;
    const u: V = [ux / ul, uy / ul], bk: V = [u[1], -u[0]]; // bk = the back of the head (facing +x)
    const c: V = [hx + u[0] * R * 0.32, hy + u[1] * R * 0.32];
    const hl = Math.sqrt(R * R - (R * 0.32) ** 2) + 3;
    const a: V = [c[0] - bk[0] * hl, c[1] - bk[1] * hl], b: V = [c[0] + bk[0] * hl, c[1] + bk[1] * hl];
    const knot: V = [b[0] + bk[0] * 3, b[1] + bk[1] * 3];
    const tails = [0, 1].map((k) => {
      const sw = clamp(wind, -1.5, 1.5);
      const dir: V = [bk[0] * 0.8 - u[0] * 0.35 * (1 - Math.abs(sw)) , bk[1] * 0.8 - u[1] * 0.35 + 0.5];
      const L = 30 + k * 7, fl = Math.sin(t * 0.7 + k * 1.9) * 4;
      const tip: V = [knot[0] + dir[0] * L + bk[0] * sw * 14, knot[1] + dir[1] * L + (k ? 8 : -2) + fl];
      const m: V = [lerp(knot[0], tip[0], 0.5) + fl * 0.6, lerp(knot[1], tip[1], 0.5) - 3];
      return <path key={k} d={`M${P(knot)} Q${P(m)} ${P(tip)}`} stroke="#c9ced6" strokeWidth={6} fill="none" strokeLinecap="round" />;
    });
    band = (
      <g>
        {tails}
        <path d={pl(a, b)} stroke="#050506" strokeWidth={13} strokeLinecap="round" opacity={0.7} />
        <path d={pl(a, b)} stroke="#d4d8df" strokeWidth={9} strokeLinecap="round" />
        <path d={pl(a, b)} stroke="#7d838d" strokeWidth={2} strokeLinecap="round" />
        <circle cx={knot[0]} cy={knot[1]} r={5} fill="#c9ced6" stroke="#050506" strokeWidth={1.5} />
      </g>
    );
  }
  return (
    <g opacity={op}>
      {back}
      <g transform={tf}>
        {layers(farD, look.far, 0.55)}
        {layers(bodyD, tube, 1, true)}
        <circle cx={hx} cy={hy} r={R - 3} fill="#0e0d11" opacity={0.92} />
        <circle cx={hx} cy={hy} r={R} fill="none" stroke="#050506" strokeWidth={HEAD_RING + 3} opacity={0.6} />
        <circle cx={hx} cy={hy} r={R} fill="none" stroke={tube} strokeWidth={HEAD_RING} />
        <circle cx={hx} cy={hy} r={R} fill="none" stroke={look.core} strokeWidth={HEAD_RING * 0.36} />
        {band}
        <circle cx={j.wF[0]} cy={j.wF[1]} r={8} fill={look.far} />
      </g>
      {mid}
      <g transform={tf}>
        {layers(nearD, tube, 1)}
        <circle cx={j.wN[0]} cy={j.wN[1]} r={9} fill={look.core} />
        {burn > 0.01 && (
          <g opacity={burn}>
            <circle cx={j.wN[0] + (j.wN[0] - j.eN[0]) * 0.12} cy={j.wN[1] + (j.wN[1] - j.eN[1]) * 0.12} r={20} fill="#ff3b30" filter={`url(#${fid}-b6)`} />
            <circle cx={j.wN[0] + (j.wN[0] - j.eN[0]) * 0.12} cy={j.wN[1] + (j.wN[1] - j.eN[1]) * 0.12} r={8} fill="#ff6a5c" />
          </g>
        )}
      </g>
    </g>
  );
};

const mixC = (a: string, b: string, k: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(k)))).join(",")})`;
};

// ---------------------------------------------------------------- sweat, breath
/** sweat drops thrown off the head: emitted every `every` frames while k(t) > 0; each drop flies out and falls */
export const Sweat: React.FC<{ t: number; headAt: (t: number) => V; k: (t: number) => number; every?: number; seed?: number; s?: number; floor?: number }> = ({ t, headAt, k, every = 7, seed = 1, s = 1, floor = 1e9 }) => {
  const out: React.ReactNode[] = [];
  const LIFE = 22;
  for (let e = Math.floor((t - LIFE) / every) * every; e <= t; e += every) {
    const a = k(e);
    if (a <= 0.05) continue;
    const u = t - e;
    if (u < 0 || u > LIFE) continue;
    const h1 = hash(e * 1.37 + seed), h2 = hash(e * 2.11 + seed * 3), h3 = hash(e * 0.73 + seed * 7);
    const h = headAt(e);
    const dir = h1 > 0.5 ? 1 : -1;
    const vx = dir * (1.5 + 3 * h2) * s, vy = (-4 - 3 * h3) * s, g = 0.55 * s;
    const x = h[0] + dir * 22 * s + vx * u, y = Math.min(floor, h[1] - 10 * s + vy * u + 0.5 * g * u * u);
    const op = a * (1 - u / LIFE);
    const ang = Math.atan2(vy + g * u, vx) * 57.3 - 90;
    out.push(<path key={e} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(0)}) scale(${(s * (0.9 + 0.5 * h3)).toFixed(2)})`} d="M0 -10 Q7 2 0 7 Q-7 2 0 -10 Z" fill="#d6ecff" stroke="#0b0b0d" strokeWidth={1.5} opacity={op} />);
  }
  return <g>{out}</g>;
};
/** breath puffs in front of the mouth while panting */
export const Breath: React.FC<{ t: number; at: V; dir: number; k: number; period?: number; s?: number }> = ({ t, at, dir, k, period = 14, s = 1 }) => {
  if (k <= 0.02) return null;
  const out: React.ReactNode[] = [];
  for (let n = 0; n < 2; n++) {
    const u = ((t + n * period * 0.5) % period) / period;
    const x = at[0] + dir * (14 + 50 * u) * s, y = at[1] - 6 * s - 16 * u * s;
    out.push(<circle key={n} cx={x} cy={y} r={(6 + 16 * u) * s} fill="#e6ecf5" opacity={k * 0.32 * Math.sin(Math.PI * u)} filter="url(#st-b6)" />);
  }
  return <g>{out}</g>;
};
