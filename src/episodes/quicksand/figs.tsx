// QUICKSAND figure renderer. OWNED BY CAST-A. Fig.neon set -> the Varkyn NEON look (NeonFig below): one solid saturated colour,
// big faceless round head sitting on the neck, thick round limbs with a thin darker outline, far limbs a step darker, a soft
// outer glow of the same colour. Without neon the old tone renderer (white/grey/dark + outfits) is kept for compat.
// slim limbs (about a quarter of the head's width) with a clean dark outline, far limbs a step darker; the hero is pure WHITE, everyone
// else GREY (tone 'grey') or a darker grey (tone 'dark'). Simple outfits on top: suit (jacket + trousers + a dark tie), overalls
// (one-piece over the torso and legs, bib + straps), cap (a flat cap + work bib: the old mechanic), apron. A soft floor shadow under
// every figure. Optional: grease smudges on the hands, explicit open/closed hands, a side-view chair.
// API (CAST-B uses it too): <SDDefs/> once, <FigureSD f={fig}/> per figure (world coords), ShadowSD, SweatSD.
import React from "react";
import { V, clamp, lerp } from "../../kit/core";
import { BONE } from "../../kit/hero";
import { GREY, GREY_DK, INK, WHITE, groundY } from "./tl";
import { Drop, Fig, HEAD_R, NEON_HEAD_R, figJoints, headCenter, solveX } from "./rig";

const hx = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixC = (a: string, b: string, k: number) => { const A = hx(a), Bc = hx(b); return `rgb(${A.map((v, i) => Math.round(v + (Bc[i] - v) * k)).join(",")})`; };
const P = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const line = (...pts: V[]) => pts.map((q, i) => `${i ? "L" : "M"}${P(q)}`).join(" ");
const poly = (...pts: V[]) => `${line(...pts)} Z`;
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
const unit = (v: V): V => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
const along = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/** body colours per tone: near (lit), far (one step darker), shade (head rim) */
const TONE = {
  white: { near: WHITE, far: "#c4c8ce", shade: "#b9bdc4" },
  grey: { near: GREY, far: "#7d828a", shade: "#80858d" },
  dark: { near: GREY_DK, far: "#565b62", shade: "#575c63" },
};
/** clothing colours (dark greys; colour only with meaning) */
const SUIT = "#4b5059", SUIT_FAR = "#3a3e46", TIE = "#121317", SHIRT = "#d9dbde";
const GREASE = "#26221e";
const OL = 3.4; // outline width each side (local units)
const LW = 15.5; // limb width (local units): head diameter 68 -> ~1/4.4

export const SDDefs: React.FC = () => (
  <defs>
    <filter id="sdf-shadow" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation={6} /></filter>
    <filter id="sdf-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={1.2} /></filter>
    <filter id="sdf-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation={11} /></filter>
  </defs>
);

/** one limb (polyline) with an ink outline */
const Limb: React.FC<{ pts: V[]; w: number; fill: string; ol?: number }> = ({ pts, w, fill, ol = OL }) => {
  const d = line(...pts);
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {ol > 0 && <path d={d} stroke={INK} strokeWidth={w + 2 * ol} />}
      <path d={d} stroke={fill} strokeWidth={w} />
    </g>
  );
};

/** the woman's skirt (kept for API compat; this film has no woman) */
const skirt = (j: ReturnType<typeof solveX>): string => {
  const hip = j.hip, u = unit(sub(j.sh, hip)), n: V = [-u[1], u[0]];
  const wc = add(hip, u, 26), len = BONE.thigh * 0.95;
  return poly(add(wc, n, 14), add(wc, n, -14), [hip[0] - 34, hip[1] + len], [hip[0] + 34, hip[1] + len]);
};

/** a side-view chair (local units, drawn under the figure) */
const Chair: React.FC<{ seat: number; hipX: number }> = ({ seat, hipX }) => {
  const x0 = hipX - 34, x1 = hipX + 36, y = -seat;
  const st = { stroke: INK, strokeWidth: 4, strokeLinejoin: "round" as const };
  const legs = `M${x0 + 8} ${y + 6} L${x0 + 2} 0 M${x1 - 4} ${y + 6} L${x1 + 2} 0`;
  return (
    <g>
      <path d={poly([x0 - 2, y - 128], [x0 + 9, y - 128], [x0 + 11, y], [x0, y])} fill="#2c3037" {...st} />
      <path d={legs} stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d={legs} stroke="#2c3037" strokeWidth={4} strokeLinecap="round" />
      <rect x={x0 + 4} y={y - 4} width={x1 - x0} height={11} rx={3} fill="#3b4048" {...st} />
    </g>
  );
};

/** an explicit hand at the end of a forearm: open = a mitt along the forearm, closed = a round knob */
const Hand: React.FC<{ e: V; w: V; k: number; fill: string; grease: number }> = ({ e, w, k, fill, grease }) => {
  const dv = unit(sub(w, e)), a = (Math.atan2(dv[1], dv[0]) * 180) / Math.PI;
  const off = lerp(9, 3, k), rx = lerp(12.5, 8.6, k), ry = lerp(6.6, 8.6, k), c = add(w, dv, off);
  return (
    <g transform={`translate(${P(c)}) rotate(${a.toFixed(1)})`}>
      <ellipse rx={rx + OL} ry={ry + OL} fill={INK} />
      <ellipse rx={rx} ry={ry} fill={fill} />
      {k < 0.6 && <path d={`M${(rx * 0.1).toFixed(1)} ${(-ry * 0.25).toFixed(1)} L${(rx * 0.85).toFixed(1)} ${(-ry * 0.25).toFixed(1)}`} stroke={INK} strokeWidth={1.4} opacity={0.5 * (1 - k / 0.6)} strokeLinecap="round" />}
      {k > 0.5 && <path d={`M${(-rx * 0.2).toFixed(1)} ${(-ry * 0.9).toFixed(1)} Q${(rx * 0.7).toFixed(1)} ${(-ry * 0.6).toFixed(1)} ${(rx * 0.55).toFixed(1)} ${(ry * 0.5).toFixed(1)}`} fill="none" stroke={INK} strokeWidth={1.6} opacity={(k - 0.5) * 1.4} strokeLinecap="round" />}
      {grease > 0 && (
        <g fill={GREASE} opacity={0.85 * grease}>
          <ellipse cx={-rx * 0.15} cy={ry * 0.25} rx={rx * 0.45} ry={ry * 0.42} />
          <ellipse cx={rx * 0.5} cy={-ry * 0.3} rx={rx * 0.22} ry={ry * 0.3} />
        </g>
      )}
    </g>
  );
};


// ---------------------------------------------------------------- NEON (Varkyn) look
const NLW = 19;   // limb width (local units): ~8 px at FIG_S 0.42, bold enough for a phone
const NOL = 2.4;  // thin darker outline each side
/** a figure's shadow on the ground under it (world coords) */
const shadowOf = (f: Fig): React.ReactNode => {
  if (f.noShadow || f.op <= 0) return null;
  const J = figJoints(f), gy = f.y;
  const low = Math.max(J.footN[1], J.footF[1], J.hip[1]);
  const lift = Math.max(0, gy - low - 4), op = 0.5 * clamp(1 - lift / 140);
  const cx = (J.footN[0] + J.footF[0] + J.hip[0] * 2) / 4, rx = 44 * f.s + Math.abs(J.footN[0] - J.footF[0]) * 0.45;
  if (op <= 0.01) return null;
  return <ellipse cx={cx} cy={gy + 3} rx={rx * (1 - clamp(lift / 220) * 0.35)} ry={8 * f.s + 3} fill="#000" opacity={op} filter="url(#sdf-shadow)" />;
};
const NeonFig: React.FC<{ f: Fig }> = ({ f }) => {
  const c = f.neon as string, far = mixC(c, "#000000", 0.3), ol = mixC(c, "#000000", 0.62), olFar = mixC(c, "#000000", 0.72);
  const j = solveX(f.pose), d = f.flip ? -1 : 1, hc = headCenter(j, true), R = NEON_HEAD_R;
  const legN = line(j.hip, j.kN, j.aN), legF = line(j.hip, j.kF, j.aF);
  const armN = line(j.sh, j.eN, j.wN), armF = line(j.sh, j.eF, j.wF);
  const torso = line(j.hip, j.sh, j.neck);
  const glow = clamp(f.glow ?? 1);
  const st = (dd: string, col: string, w: number, k: string) => <path key={k} d={dd} stroke={col} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
  const tw = NLW * 1.12;
  return (
    <g opacity={f.op}>
      {shadowOf(f)}
      <g transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) scale(${(d * f.s).toFixed(4)} ${f.s.toFixed(4)}) rotate(${f.rot})`}>
        {/* soft outer glow: the whole silhouette fat + blurred */}
        {glow > 0 && (
          <g opacity={0.42 * glow} filter="url(#sdf-glow)">
            {[legF, armF, torso, legN, armN].map((dd, i) => st(dd, c, NLW + 22, `g${i}`))}
            <circle cx={hc[0]} cy={hc[1]} r={R + 12} fill={c} />
          </g>
        )}
        {/* far limbs: a step darker */}
        {st(legF, olFar, NLW + 2 * NOL, "lfo")}{st(legF, far, NLW, "lf")}
        {st(armF, olFar, NLW * 0.95 + 2 * NOL, "afo")}{st(armF, far, NLW * 0.95, "af")}
        {/* near side: all outlines first, then all fills (joints merge into one clean silhouette, like Varkyn) */}
        {st(torso, ol, tw + 2 * NOL, "to")}{st(legN, ol, NLW + 2 * NOL, "lno")}{st(armN, ol, NLW + 2 * NOL, "ano")}
        <circle cx={hc[0]} cy={hc[1]} r={R + NOL} fill={ol} />
        {st(torso, c, tw, "t")}{st(legN, c, NLW, "ln")}{st(armN, c, NLW, "an")}
        <circle cx={hc[0]} cy={hc[1]} r={R} fill={c} />
      </g>
    </g>
  );
};

export const FigureSD: React.FC<{ f: Fig; sep?: number }> = ({ f }) => {
  if (f.neon) return <NeonFig f={f} />;
  const tone = TONE[f.tone ?? "white"], k = clamp(f.red ?? 0);
  const NEAR = k > 0 ? mixC(tone.near, "#ff3b30", k) : tone.near, FAR = k > 0 ? mixC(tone.far, "#d42a20", k) : tone.far;
  const j = solveX(f.pose), d = f.flip ? -1 : 1, woman = f.id === "woman", R = HEAD_R[f.id];
  const outfit = f.outfit ?? "none", grease = clamp(f.grease ?? 0);
  const w = woman ? LW - 1 : LW, tw = w * 1.18;
  const legN = [j.hip, j.kN, j.aN] as V[], legF = [j.hip, j.kF, j.aF] as V[];
  const armN = [j.sh, j.eN, j.wN] as V[], armF = [j.sh, j.eF, j.wF] as V[];
  const torso = [j.hip, j.sh, j.neck] as V[];
  // torso frame: u = up the spine, n = forward
  const u = unit(sub(j.sh, j.hip)), n: V = [-u[1], u[0]];
  const suit = outfit === "suit", overalls = outfit === "overalls" || outfit === "cap", apron = outfit === "apron";
  const cloth = overalls ? mixC(tone.near, "#16181c", 0.55) : SUIT, clothFar = overalls ? mixC(tone.far, "#16181c", 0.55) : SUIT_FAR;
  const legCol = (near: boolean) => (suit || overalls ? (near ? cloth : clothFar) : near ? NEAR : FAR);
  // sleeves (suit): shoulder -> elbow -> 80% of the forearm
  const sleeve = (a: V[]) => [a[0], a[1], along(a[1], a[2], 0.8)] as V[];
  // head frame: hu = up the head, hf = forward
  const ha = Math.atan2(j.head[1] - j.neck[1], j.head[0] - j.neck[0]);
  const hu: V = [Math.cos(ha), Math.sin(ha)], hf: V = [-hu[1], hu[0]];
  const hp = (fw: number, up: number): V => [j.head[0] + hf[0] * fw + hu[0] * up, j.head[1] + hf[1] * fw + hu[1] * up];

  // ---- shadow (world coords)
  let shadow: React.ReactNode = null;
  if (!f.noShadow && f.op > 0) {
    const J = figJoints(f), gy = f.y;
    const low = Math.max(J.footN[1], J.footF[1], J.hip[1]);
    const lift = Math.max(0, gy - low - 4), op = 0.5 * clamp(1 - lift / 140);
    const cx = (J.footN[0] + J.footF[0] + J.hip[0] * 2) / 4, rx = 44 * f.s + Math.abs(J.footN[0] - J.footF[0]) * 0.45 + (f.seat ? 26 * f.s : 0);
    if (op > 0.01) shadow = <ellipse cx={cx} cy={gy + 3} rx={rx * (1 - clamp(lift / 220) * 0.35)} ry={8 * f.s + 3} fill="#000" opacity={op} filter="url(#sdf-shadow)" />;
  }

  const lit = hp(1.6, 2.6);
  const head = (
    <g>
      <circle cx={j.head[0]} cy={j.head[1]} r={R + OL} fill={INK} />
      <circle cx={j.head[0]} cy={j.head[1]} r={R} fill={tone.shade} />
      <circle cx={lit[0]} cy={lit[1]} r={R * 0.9} fill={NEAR} />
      {outfit === "cap" && (() => {
        const pts: V[] = [];
        for (let i = 0; i <= 10; i++) { const ph = ((18 + ((196 - 18) * i) / 10) * Math.PI) / 180; pts.push(hp(Math.cos(ph) * (R + 2.5), Math.sin(ph) * (R + 2.5) * 0.92 + 2)); }
        const b0 = hp(R * 0.82, R * 0.36), b1 = hp(R + 19, R * 0.18), b2 = hp(R + 17, R * 0.04), b3 = hp(R * 0.7, R * 0.16);
        return (
          <g stroke={INK} strokeWidth={3} strokeLinejoin="round">
            <path d={poly(b0, b1, b2, b3)} fill="#2a2d33" />
            <path d={poly(...pts)} fill="#41454d" />
            <path d={line(hp(-R * 0.1, R + 1), hp(R * 0.6, R * 0.55))} stroke="#2a2d33" strokeWidth={2} fill="none" />
          </g>
        );
      })()}
    </g>
  );

  const hands = f.fist !== undefined;
  return (
    <g opacity={f.op}>
      {shadow}
      <g transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) scale(${(d * f.s).toFixed(4)} ${f.s.toFixed(4)}) rotate(${f.rot})`}>
        {f.seat !== undefined && <Chair seat={f.seat} hipX={j.hip[0]} />}
        {/* far side */}
        <Limb pts={legF} w={w} fill={legCol(false)} />
        <Limb pts={armF} w={w * 0.96} fill={FAR} />
        {suit && <Limb pts={sleeve(armF)} w={w * 1.2} fill={SUIT_FAR} ol={0} />}
        {hands && <Hand e={j.eF} w={j.wF} k={clamp(f.fist ?? 0)} fill={FAR} grease={grease} />}
        {/* torso */}
        <Limb pts={torso} w={tw} fill={NEAR} />
        {woman && <path d={skirt(j)} fill={FAR} stroke={INK} strokeWidth={OL * 2} strokeLinejoin="round" />}
        {suit && (
          <g strokeLinejoin="round">
            <path d={poly(add(add(j.sh, n, -13), u, 4), add(add(j.sh, n, 13), u, 4), add(add(j.hip, n, 15), u, -20), add(add(j.hip, n, -14), u, -20))} fill={SUIT} stroke={INK} strokeWidth={OL * 1.6} />
            <path d={poly(add(add(j.sh, n, 3), u, 3), add(add(j.sh, n, 12.5), u, 3), add(add(j.sh, n, 9), u, -44))} fill={SHIRT} stroke={INK} strokeWidth={1.6} />
            <path d={poly(add(add(j.sh, n, 8.5), u, 0), add(add(j.sh, n, 12), u, -12), add(add(j.sh, n, 11.5), u, -62), add(add(j.sh, n, 7.5), u, -70), add(add(j.sh, n, 6.5), u, -12))} fill={TIE} stroke={INK} strokeWidth={1.2} />
          </g>
        )}
        {overalls && (
          <g strokeLinejoin="round">
            <path d={poly(add(add(j.hip, n, -11.5), u, -8), add(add(j.hip, n, 12.5), u, -8), add(add(j.sh, n, 12), u, -30), add(add(j.sh, n, -10), u, -30))} fill={cloth} stroke={INK} strokeWidth={OL * 1.4} />
            <path d={line(add(add(j.sh, n, 9), u, -30), add(add(j.sh, n, 4), u, 2))} stroke={cloth} strokeWidth={5} fill="none" strokeLinecap="round" />
            <rect x={-6} y={-6} width={12} height={10} rx={2} fill="none" stroke={INK} strokeOpacity={0.45} strokeWidth={1.4}
              transform={`translate(${P(add(add(j.sh, n, 4), u, -52))}) rotate(${((Math.atan2(n[1], n[0]) * 180) / Math.PI).toFixed(1)})`} />
          </g>
        )}
        {apron && (
          <path d={poly(add(add(j.sh, n, 13), u, -22), add(add(j.sh, n, 2), u, -22), add(j.hip, n, 6), [j.hip[0] + 4, j.hip[1] + 82], [j.hip[0] + 26, j.hip[1] + 80], add(j.hip, n, 17))} fill={mixC(tone.near, "#16181c", 0.5)} stroke={INK} strokeWidth={OL * 1.3} strokeLinejoin="round" />
        )}
        {head}
        {/* near side */}
        <Limb pts={legN} w={w} fill={legCol(true)} />
        {suit && <path d={line(add(j.hip, n, -14), add(j.hip, n, 15))} stroke={SUIT} strokeWidth={12} strokeLinecap="round" />}
        <Limb pts={armN} w={w} fill={NEAR} />
        {suit && <Limb pts={sleeve(armN)} w={w * 1.22} fill={SUIT} ol={0} />}
        {grease > 0 && !hands && <circle cx={j.wN[0]} cy={j.wN[1]} r={w * 0.42} fill={GREASE} opacity={0.8 * grease} />}
        {grease > 0 && <path d={line(along(j.eN, j.wN, 0.62), along(j.eN, j.wN, 0.8))} stroke={GREASE} strokeWidth={w * 0.55} strokeLinecap="round" opacity={0.7 * grease} />}
        {hands && <Hand e={j.eN} w={j.wN} k={clamp(f.fist ?? 0)} fill={NEAR} grease={grease} />}
      </g>
    </g>
  );
};

/** soft contact shadows under both feet (FigureSD already draws one; kept for API compat) */
export const ShadowSD: React.FC<{ f: Fig }> = ({ f }) => {
  const J = figJoints(f);
  const one = (p: V, rx: number, k: string) => {
    const gy = groundY(p[0]), lift = gy - p[1], op = 0.55 * clamp(1 - lift / 90);
    if (op <= 0.01) return null;
    return <ellipse key={k} cx={p[0]} cy={gy + 2} rx={rx * (1 - clamp(lift / 160) * 0.4)} ry={6} fill="#000" opacity={op} filter="url(#sdf-shadow)" />;
  };
  return <g>{one(J.hip, 62 * f.s, "h")}{one(J.footN, 30 * f.s, "n")}{one(J.footF, 30 * f.s, "f")}</g>;
};

/** sweat: small white teardrops flying off the head */
export const SweatSD: React.FC<{ drops: Drop[] }> = ({ drops }) => (
  <g>
    {drops.map((q, i) => (
      <path key={i} d="M0 -1.4 C0.7 -0.6 1 0.1 1 0.5 A1 1 0 0 1 -1 0.5 C-1 0.1 -0.7 -0.6 0 -1.4 Z" fill={WHITE} stroke={INK} strokeWidth={0.25} opacity={q.op * 0.92}
        transform={`translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) rotate(${((q.ang * 180) / Math.PI + 90 + 180).toFixed(1)}) scale(${q.r.toFixed(2)})`} />
    ))}
  </g>
);
