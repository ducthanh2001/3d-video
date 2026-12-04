// WHO FALLS FIRST? figure renderer (copied from samesalary/figs.tsx). Fig.red (0..1) tints the body toward red.  The figures, DEMIC look: solid white stick people, thick rounded limbs, a solid round head with no face,
// the woman in a red A-line dress (bodice + a skirt from the waist to the knee that swings behind the motion).
// Drawn in LANE-LOCAL coords (the integrator wraps a lane in translate(0, LANES[lane].y0)). Put <SDDefs/> once inside the <svg>.
//
//   <ShadowSD f={fig}/>          soft contact shadows on the ground (draw under the figures, after the ground)
//   <FigureSD f={fig}/>          one figure (draw after the rock)
//   <SweatSD drops={sweatAt(lane, t)}/>
//   <CastSD lane t/>             all of the above for one lane, in order
import React from "react";
import { V, clamp } from "../../kit/core";
import { BONE } from "../../kit/hero";
import { DRESS, INK, WHITE, groundY } from "./tl";
import { Drop, Fig, HEAD_R, figJoints, solveX } from "./rig";

const FAR0 = "#d3cfc6", UNDER0 = "#bdb8ae", DRESS_DK = "#a8161b";
const hx = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixC = (a: string, b: string, k: number) => { const A = hx(a), Bc = hx(b); return `rgb(${A.map((v, i) => Math.round(v + (Bc[i] - v) * k)).join(",")})`; };
const P = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const line = (...pts: V[]) => pts.map((q, i) => `${i ? "L" : "M"}${P(q)}`).join(" ");

export const SDDefs: React.FC = () => (
  <defs>
    <filter id="sdf-shadow" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation={5} /></filter>
    <filter id="sdf-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={1.2} /></filter>
  </defs>
);

/** a limb as a fat round-capped stroke with a darker underside (shading = the same stroke shifted down, under the lit one) */
const Limb: React.FC<{ pts: V[]; w: number; fill: string; under: string; sep: number }> = ({ pts, w, fill, under, sep }) => {
  const d = line(...pts);
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {sep > 0 && <path d={d} stroke={INK} strokeOpacity={0.9} strokeWidth={w + sep} />}
      <path d={d} stroke={under} strokeWidth={w} transform="translate(0 2.2)" />
      <path d={d} stroke={fill} strokeWidth={w - 1.5} />
    </g>
  );
};

/** the skirt: waist (on the torso, a little above the hip) -> a hem at knee level across the mean thigh direction, A-line flare,
 *  capped width (so a deep lunge drapes instead of fanning out), the hem trailing the motion */
const skirt = (j: ReturnType<typeof solveX>, vx: number, s: number, flip: boolean): string => {
  const hip = j.hip, sh = j.sh;
  const ax = sh[0] - hip[0], ay = sh[1] - hip[1], al = Math.hypot(ax, ay) || 1, ux = ax / al, uy = ay / al; // torso up-vector
  const wc: V = [hip[0] + ux * 30, hip[1] + uy * 30];
  const nx = -uy, ny = ux;
  const wa: V = [wc[0] + nx * 16, wc[1] + ny * 16], wb: V = [wc[0] - nx * 16, wc[1] - ny * 16];
  // mean thigh direction (hip -> knees), blended toward straight down so the cloth hangs
  const t1 = [j.kN[0] - hip[0], j.kN[1] - hip[1]], t2 = [j.kF[0] - hip[0], j.kF[1] - hip[1]];
  let mx = (t1[0] + t2[0]) / 2, my = (t1[1] + t2[1]) / 2 + 30;
  const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
  const len = BONE.thigh * 0.95;
  const hc: V = [hip[0] + mx * len, hip[1] + my * len];
  const px = -my, py = mx; // across the hem
  const spread = Math.abs((t1[0] - t2[0]) * px + (t1[1] - t2[1]) * py);
  const half = clamp(spread / 2 + 16, 34, 50);
  const lag = clamp((-vx / s) * (flip ? -1 : 1) * 2.2, -26, 26);
  const ea: V = [hc[0] + px * half + lag, hc[1] + py * half - Math.abs(lag) * 0.2];
  const eb: V = [hc[0] - px * half + lag, hc[1] - py * half - Math.abs(lag) * 0.2];
  // keep the polygon untwisted: wa pairs with the nearer hem end
  const swap = Math.hypot(ea[0] - wa[0], ea[1] - wa[1]) + Math.hypot(eb[0] - wb[0], eb[1] - wb[1]) > Math.hypot(eb[0] - wa[0], eb[1] - wa[1]) + Math.hypot(ea[0] - wb[0], ea[1] - wb[1]);
  const [e1, e2] = swap ? [eb, ea] : [ea, eb];
  const mid: V = [hc[0] + mx * 8 + lag * 1.1, hc[1] + my * 8];
  return `M${P(wa)} L${P(e1)} Q${P(mid)} ${P(e2)} L${P(wb)} Z`;
};

export const FigureSD: React.FC<{ f: Fig; sep?: number }> = ({ f, sep = 6 }) => {
  const k = clamp(f.red ?? 0), WHITE_ = k > 0 ? mixC(WHITE, "#ff3b30", k) : WHITE, FAR = k > 0 ? mixC(FAR0, "#d42a20", k) : FAR0, UNDER = k > 0 ? mixC(UNDER0, "#a3160f", k) : UNDER0;
  const j = solveX(f.pose), d = f.flip ? -1 : 1, woman = f.id === "woman";
  const w = woman ? 25 : 27, R = HEAD_R[f.id];
  const legN = [j.hip, j.kN, j.aN] as V[], legF = [j.hip, j.kF, j.aF] as V[];
  const armN = [j.sh, j.eN, j.wN] as V[], armF = [j.sh, j.eF, j.wF] as V[];
  const torso = [j.hip, j.sh, j.neck] as V[];
  const sk = woman ? skirt(j, f.vx, f.s, f.flip) : "";
  return (
    <g transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) scale(${(d * f.s).toFixed(4)} ${f.s.toFixed(4)}) rotate(${f.rot})`} opacity={f.op}>
      {/* separation halo (only visible where the figure overlaps something light) */}
      <g opacity={0.9}>
        <Limb pts={legF} w={w * 0.97} fill={INK} under={INK} sep={sep} />
        <Limb pts={armF} w={w * 0.9} fill={INK} under={INK} sep={sep} />
        <Limb pts={torso} w={w * 1.12} fill={INK} under={INK} sep={sep} />
        <circle cx={j.head[0]} cy={j.head[1]} r={R + sep / 2} fill={INK} />
        {woman && <path d={sk} fill={INK} stroke={INK} strokeWidth={sep} strokeLinejoin="round" />}
        <Limb pts={legN} w={w} fill={INK} under={INK} sep={sep} />
        <Limb pts={armN} w={w * 0.94} fill={INK} under={INK} sep={sep} />
      </g>
      <Limb pts={legF} w={w * 0.97} fill={FAR} under={UNDER} sep={0} />
      <Limb pts={armF} w={w * 0.9} fill={FAR} under={UNDER} sep={0} />
      {woman && <Limb pts={legN} w={w} fill={WHITE_} under={UNDER} sep={0} />}
      {woman ? (
        <g>
          <Limb pts={torso} w={w * 1.22} fill={DRESS} under={DRESS_DK} sep={0} />
          <path d={sk} fill={DRESS} stroke={DRESS} strokeWidth={4} strokeLinejoin="round" />
          <path d={sk} fill="none" stroke={DRESS_DK} strokeWidth={3} strokeLinejoin="round" opacity={0.5} transform="translate(0 2)" clipPath="none" />
        </g>
      ) : (
        <Limb pts={torso} w={w * 1.12} fill={WHITE_} under={UNDER} sep={0} />
      )}
      <circle cx={j.head[0]} cy={j.head[1] + 2} r={R} fill={UNDER} />
      <circle cx={j.head[0]} cy={j.head[1]} r={R - 0.6} fill={WHITE_} />
      {!woman && <Limb pts={legN} w={w} fill={WHITE_} under={UNDER} sep={0} />}
      <Limb pts={armN} w={w * 0.94} fill={WHITE_} under={UNDER} sep={0} />
    </g>
  );
};

/** soft contact shadows under both feet (and a wider one under the hip), fading as the foot lifts */
const gyBad = (_x: number) => false; // (slope: shadows handled by the casts if wanted)
export const ShadowSD: React.FC<{ f: Fig }> = ({ f }) => {
  const J = figJoints(f);
  const one = (p: V, rx: number, k: string) => {
    if (gyBad(p[0])) return null;
    const gy = groundY(p[0]), lift = gy - p[1], op = 0.55 * clamp(1 - lift / 90);
    if (op <= 0.01) return null;
    const a = (Math.atan2(groundY(p[0] + 10) - groundY(p[0] - 10), 20) * 180) / Math.PI;
    return <ellipse key={k} cx={0} cy={0} rx={rx * (1 - clamp(lift / 160) * 0.4)} ry={6} fill="#000" opacity={op} transform={`translate(${p[0].toFixed(1)} ${(gy + 2).toFixed(1)}) rotate(${a.toFixed(1)})`} filter="url(#sdf-shadow)" />;
  };
  return <g>{one(J.hip, 62 * f.s, "h")}{one(J.footN, 30 * f.s, "n")}{one(J.footF, 30 * f.s, "f")}</g>;
};

/** sweat: small white teardrops flying off the head */
export const SweatSD: React.FC<{ drops: Drop[] }> = ({ drops }) => (
  <g>
    {drops.map((q, i) => (
      <path key={i} d="M0 -1.4 C0.7 -0.6 1 0.1 1 0.5 A1 1 0 0 1 -1 0.5 C-1 0.1 -0.7 -0.6 0 -1.4 Z" fill={WHITE} opacity={q.op * 0.92}
        transform={`translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) rotate(${((q.ang * 180) / Math.PI + 90 + 180).toFixed(1)}) scale(${q.r.toFixed(2)})`} />
    ))}
  </g>
);

