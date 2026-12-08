// TIMEMONEY figure renderer (copied from firemoney; FigureSD = the channel look: white round head, the woman/girl in a red dress). OWNED BY THE GIRL agent (ADD optional fields only, e.g. kid).
// big round head, slim smooth limbs, NO outline and NO face. Soft shading instead: every part is a dark base with lighter
// passes offset toward the light (blurred, so it reads as a smooth gradient); far limbs a step darker. Lit by the fire:
// `light` (0..1) warms the figure toward cream + an orange rim on the side facing `lightX`; with light 0 it is a dim cool
// grey-blue (night). Optional ponytail (default for the woman), snow cap (head + shoulders), side chair, outfits (legacy).
// API (CAST-BOTTOM uses it too): <SDDefs/> once, <FigureSD f={fig}/> per figure (lane-local coords), ShadowSD, SweatSD.
import React from "react";
import { V, clamp, lerp } from "../../kit/core";
import { BONE } from "../../kit/hero";
import { BALL_R, INK, WHITE, groundY } from "./tl";
import { Drop, Fig, HEAD_R, figJoints, headC, solveX } from "./rig";

const hx = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** mix two #rrggbb colours; returns #rrggbb (so results can be mixed again) */
const mixC = (a: string, b: string, k: number) => { const A = hx(a), Bc = hx(b), q = clamp(k); return "#" + A.map((v, i) => Math.round(v + (Bc[i] - v) * q).toString(16).padStart(2, "0")).join(""); };
const P = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const line = (...pts: V[]) => pts.map((q, i) => `${i ? "L" : "M"}${P(q)}`).join(" ");
const poly = (...pts: V[]) => `${line(...pts)} Z`;
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
const unit = (v: V): V => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
const along = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/** clay colours: lit (cream) and night (cool grey-blue) sets; each = base (shade side), mid, near (lit side) */
const CREAM = { sh: "#9b9187", mid: "#d6cec3", near: "#f4eee5" };
const COLD = { sh: "#4a525d", mid: "#7a8592", near: "#a3aebb" };
const WARM = "#ffa860", WARM_TINT = "#ffe2c2", SNOWC = "#eef3f8", SNOW_SH = "#b9c6d4";
const TONE_DIM: Record<string, number> = { white: 0, grey: 0.35, dark: 0.55 };
/** legacy clothing colours (dark greys; colour only with meaning) */
const SUIT = "#4b5059", SUIT_FAR = "#3a3e46", TIE = "#121317", SHIRT = "#d9dbde";
const GREASE = "#26221e";
const OL = 3.4; // legacy outline width (outfits / chair only)
const LW = 20; // limb width (local units): head diameter 84 -> ~1/4.2, like the reference

export const SDDefs: React.FC = () => (
  <defs>
    <filter id="sdf-shadow" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation={6} /></filter>
    <filter id="sdf-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={1.2} /></filter>
    {/* clay shading blur, in the figure's local units (user space: thin limbs have near-zero bounding boxes) */}
    <filter id="sdf-clay" filterUnits="userSpaceOnUse" x={-600} y={-720} width={1200} height={900}><feGaussianBlur stdDeviation={2.4} /></filter>
    <filter id="sdf-clayH" filterUnits="userSpaceOnUse" x={-600} y={-720} width={1200} height={900}><feGaussianBlur stdDeviation={4.5} /></filter>
  </defs>
);

type Shade = { sh: string; mid: string; near: string; rim: string; rimOp: number; L: V; fs: number };
/** the colour set + light direction (local units, after the figure's flip) of one figure */
const shadeOf = (f: Fig, far = false): Shade => {
  const lit = f.light === undefined ? 1 : clamp(f.light);
  const a = f.light === undefined ? 1 : ease01(clamp(lit / 0.5));
  const dim = TONE_DIM[f.tone ?? "white"] ?? 0;
  let sh = mixC(COLD.sh, CREAM.sh, a), mid = mixC(COLD.mid, CREAM.mid, a), near = mixC(COLD.near, CREAM.near, a);
  const warm = f.light === undefined ? 0 : lit;
  if (warm > 0) { mid = mixC(mid, WARM_TINT, 0.28 * warm); near = mixC(near, WARM_TINT, 0.38 * warm); sh = mixC(sh, "#7a5a44", 0.35 * warm); }
  const k = clamp(f.red ?? 0);
  if (k > 0) { sh = mixC(sh, "#9a1c14", k); mid = mixC(mid, "#d42a20", k); near = mixC(near, "#ff3b30", k); }
  const dk = dim + (far ? 0.22 : 0);
  if (dk > 0) { mid = mixC(mid, sh, dk); near = mixC(near, sh, dk * 0.9); }
  const d = f.flip ? -1 : 1;
  // side facing the fire (local): +1 = the figure's front, -1 = its back
  const fs = f.lightX === undefined ? 0.35 : Math.sign((f.lightX - f.x) * d) || 1;
  const L = unit([fs * (0.35 + 0.5 * warm), -1]);
  return { sh, mid, near, rim: mixC(near, WARM, 0.8), rimOp: f.lightX === undefined ? 0 : clamp(warm * 1.25) * (far ? 0.6 : 1), L, fs };
};
const ease01 = (x: number) => x * x * (3 - 2 * x);

/** one smooth clay limb (polyline): dark base, lighter passes offset toward the light, a warm rim on the fire side */
const Limb: React.FC<{ pts: V[]; w: number; c: Shade }> = ({ pts, w, c }) => {
  const d = line(...pts);
  const off = (k: V) => `translate(${k[0].toFixed(2)} ${k[1].toFixed(2)})`;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={c.sh} strokeWidth={w} />
      <g filter="url(#sdf-clay)">
        <path d={d} stroke={c.mid} strokeWidth={w * 0.74} transform={off([c.L[0] * w * 0.12, c.L[1] * w * 0.12])} />
        <path d={d} stroke={c.near} strokeWidth={w * 0.42} transform={off([c.L[0] * w * 0.2, c.L[1] * w * 0.2])} />
        {c.rimOp > 0.02 && <path d={d} stroke={c.rim} strokeWidth={w * 0.3} opacity={c.rimOp} transform={off([c.fs * w * 0.3, -w * 0.04])} />}
      </g>
    </g>
  );
};

/** the woman's skirt (legacy; not drawn in this film's look) */
const skirt = (j: ReturnType<typeof solveX>): string => {
  const hip = j.hip, u = unit(sub(j.sh, hip)), n: V = [-u[1], u[0]];
  const wc = add(hip, u, 26), len = BONE.thigh * 0.95;
  return poly(add(wc, n, 14), add(wc, n, -14), [hip[0] - 34, hip[1] + len], [hip[0] + 34, hip[1] + len]);
};
void skirt;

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

/** an explicit hand at the end of a forearm (no outline): open = a small mitt along the forearm, closed = a round knob */
const Hand: React.FC<{ e: V; w: V; k: number; c: Shade; grease: number }> = ({ e, w, k, c, grease }) => {
  const dv = unit(sub(w, e)), a = (Math.atan2(dv[1], dv[0]) * 180) / Math.PI;
  const off = lerp(6, 2, k), rx = lerp(9, 7, k), ry = lerp(5.4, 7, k), cc = add(w, dv, off);
  return (
    <g transform={`translate(${P(cc)}) rotate(${a.toFixed(1)})`}>
      <ellipse rx={rx} ry={ry} fill={c.sh} />
      <ellipse rx={rx * 0.7} ry={ry * 0.62} cy={-ry * 0.18} fill={c.near} filter="url(#sdf-soft)" />
      {grease > 0 && (
        <g fill={GREASE} opacity={0.85 * grease}>
          <ellipse cx={-rx * 0.15} cy={ry * 0.25} rx={rx * 0.45} ry={ry * 0.42} />
          <ellipse cx={rx * 0.5} cy={-ry * 0.3} rx={rx * 0.22} ry={ry * 0.3} />
        </g>
      )}
    </g>
  );
};

export const FigureClay: React.FC<{ f: Fig; sep?: number }> = ({ f }) => {
  const C = shadeOf(f), CF = shadeOf(f, true);
  const j0 = solveX(f.pose), j = { ...j0, head: headC(j0, f.id) }, d = f.flip ? -1 : 1, woman = f.id === "woman", R = HEAD_R[f.id];
  const outfit = f.outfit ?? "none", grease = clamp(f.grease ?? 0), snow = clamp(f.snow ?? 0);
  const ponytail = f.ponytail ?? woman;
  const w = woman ? LW - 1.2 : LW, tw = w * 1.55;
  const legN = [j.hip, j.kN, j.aN] as V[], legF = [j.hip, j.kF, j.aF] as V[];
  const armN = [j.sh, j.eN, j.wN] as V[], armF = [j.sh, j.eF, j.wF] as V[];
  // torso: from a little below the hip joint (pelvis) to the neck, slightly tapered (two strokes)
  const u = unit(sub(j.sh, j.hip)), n: V = [-u[1], u[0]];
  const pelvis = add(j.hip, u, -4);
  const suit = outfit === "suit", overalls = outfit === "overalls" || outfit === "cap", apron = outfit === "apron";
  const NEARC = C.near, cloth = overalls ? mixC(NEARC, "#16181c", 0.55) : SUIT, clothFar = overalls ? mixC(CF.near, "#16181c", 0.55) : SUIT_FAR;
  const sleeve = (a: V[]) => [a[0], a[1], along(a[1], a[2], 0.8)] as V[];
  // head frame: hu = up the head, hf = forward
  const ha = Math.atan2(j.head[1] - j.neck[1], j.head[0] - j.neck[0]);
  const hu: V = [Math.cos(ha), Math.sin(ha)], hf: V = [-hu[1], hu[0]];
  const hp = (fw: number, up: number): V => [j.head[0] + hf[0] * fw + hu[0] * up, j.head[1] + hf[1] * fw + hu[1] * up];

  // ---- shadow (lane-local coords)
  let shadow: React.ReactNode = null;
  if (!f.noShadow && f.op > 0) {
    const J = figJoints(f), gy = f.y;
    const low = Math.max(J.footN[1], J.footF[1], J.hip[1]);
    const lift = Math.max(0, gy - low - 4), op = 0.55 * clamp(1 - lift / 140);
    const cx = (J.footN[0] + J.footF[0] + J.hip[0] * 2) / 4, rx = 40 * f.s + Math.abs(J.footN[0] - J.footF[0]) * 0.45 + (f.seat ? 26 * f.s : 0);
    if (op > 0.01) shadow = <ellipse cx={cx} cy={gy + 3} rx={rx * (1 - clamp(lift / 220) * 0.35)} ry={7 * f.s + 3} fill="#000" opacity={op} filter="url(#sdf-shadow)" />;
  }

  // ---- head: dark base disc, lighter discs toward the light, warm crescent toward the fire (all soft) -> clay ball
  const Lh: V = [C.L[0], C.L[1]];
  const at = (k: number): V => [j.head[0] + Lh[0] * k, j.head[1] + Lh[1] * k];
  const rimC: V = [j.head[0] + C.fs * R * 0.22, j.head[1] - R * 0.04];
  const bun = ponytail ? (() => {
    const b = hp(-R * 0.9, R * 0.22), tail0 = hp(-R * 1.12, R * 0.05), tail1 = hp(-R * 1.18, -R * 0.42);
    return (
      <g>
        <path d={line(b, tail0, tail1)} stroke={C.sh} strokeWidth={R * 0.34} strokeLinecap="round" fill="none" />
        <circle cx={b[0]} cy={b[1]} r={R * 0.36} fill={C.sh} />
        <circle cx={b[0] + Lh[0] * R * 0.06} cy={b[1] + Lh[1] * R * 0.06} r={R * 0.24} fill={C.mid} filter="url(#sdf-clay)" />
      </g>
    );
  })() : null;
  const snowCap = snow > 0.02 ? (() => {
    // a chord across the top of the head (depth grows with snow), a lumpy underside; also lumps on the shoulder + knees-up tops
    const dep = R * (0.25 + 0.5 * snow), c0 = R - dep, a0 = Math.sqrt(Math.max(0, (R + 2) ** 2 - c0 * c0));
    const L0 = hp(-a0, c0), R0 = hp(a0, c0), r1 = R + 2 + 3 * snow;
    const lump = (k: number) => hp(lerp(-a0, a0, k), c0 - 3 - 4 * snow * Math.sin(k * Math.PI * 3) ** 2);
    const flipSweep = 1; // local frame: the arc runs over the top
    const dTop = `M${P(L0)} A${r1.toFixed(1)} ${r1.toFixed(1)} 0 0 ${flipSweep} ${P(R0)} Q${P(lump(0.8))} ${P(lump(0.62))} Q${P(lump(0.45))} ${P(lump(0.3))} Q${P(lump(0.15))} ${P(L0)} Z`;
    const shp = add(j.sh, u, 5);
    return (
      <g>
        <path d={dTop} fill={SNOW_SH} />
        <path d={dTop} fill={SNOWC} transform={`translate(0 ${(-1.5).toFixed(1)})`} />
        <ellipse cx={shp[0]} cy={shp[1]} rx={12 + 6 * snow} ry={3 + 5 * snow} fill={SNOWC}
          transform={`rotate(${((Math.atan2(n[1], n[0]) * 180) / Math.PI).toFixed(1)} ${P(shp)})`} />
        {[j.kN, j.kF].map((kk, i) => (kk[1] < j.hip[1] - 20 ? <ellipse key={i} cx={kk[0]} cy={kk[1] - w * 0.55} rx={9 + 5 * snow} ry={2 + 4 * snow} fill={SNOWC} opacity={i ? 0.8 : 1} /> : null))}
      </g>
    );
  })() : null;
  const head = (
    <g>
      {bun}
      <circle cx={j.head[0]} cy={j.head[1]} r={R} fill={C.sh} />
      <g filter="url(#sdf-clayH)">
        <circle cx={at(R * 0.07)[0]} cy={at(R * 0.07)[1]} r={R * 0.86} fill={C.mid} />
        {C.rimOp > 0.02 && <circle cx={rimC[0]} cy={rimC[1]} r={R * 0.72} fill={C.rim} opacity={C.rimOp * 0.9} />}
        <circle cx={at(R * 0.24)[0]} cy={at(R * 0.24)[1]} r={R * 0.52} fill={C.near} />
      </g>
      {outfit === "cap" && (() => {
        const pts: V[] = [];
        for (let i = 0; i <= 10; i++) { const ph = ((18 + ((196 - 18) * i) / 10) * Math.PI) / 180; pts.push(hp(Math.cos(ph) * (R + 2.5), Math.sin(ph) * (R + 2.5) * 0.92 + 2)); }
        const b0 = hp(R * 0.82, R * 0.36), b1 = hp(R + 19, R * 0.18), b2 = hp(R + 17, R * 0.04), b3 = hp(R * 0.7, R * 0.16);
        return (
          <g stroke={INK} strokeWidth={3} strokeLinejoin="round">
            <path d={poly(b0, b1, b2, b3)} fill="#2a2d33" />
            <path d={poly(...pts)} fill="#41454d" />
          </g>
        );
      })()}
    </g>
  );

  const hands = f.fist !== undefined;
  const legC = (far: boolean): Shade => (suit || overalls ? { ...(far ? CF : C), sh: far ? clothFar : cloth, mid: far ? clothFar : cloth, near: far ? clothFar : cloth } : far ? CF : C);
  return (
    <g opacity={f.op}>
      {shadow}
      <g transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) scale(${(d * f.s).toFixed(4)} ${f.s.toFixed(4)}) rotate(${f.rot})`}>
        {f.seat !== undefined && <Chair seat={f.seat} hipX={j.hip[0]} />}
        {/* far side */}
        <Limb pts={legF} w={w} c={legC(true)} />
        <Limb pts={armF} w={w * 0.94} c={CF} />
        {suit && <path d={line(...sleeve(armF))} stroke={SUIT_FAR} strokeWidth={w * 1.2} fill="none" strokeLinecap="round" />}
        {hands && <Hand e={j.eF} w={j.wF} k={clamp(f.fist ?? 0)} c={CF} grease={grease} />}
        {/* torso (pelvis -> chest wider, tapering to the neck) */}
        <Limb pts={[pelvis, along(pelvis, j.sh, 0.55), j.sh]} w={tw} c={C} />
        <Limb pts={[along(pelvis, j.sh, 0.7), j.sh, j.neck]} w={tw * 0.86} c={C} />
        {suit && (
          <g strokeLinejoin="round">
            <path d={poly(add(add(j.sh, n, -13), u, 4), add(add(j.sh, n, 13), u, 4), add(add(j.hip, n, 15), u, -20), add(add(j.hip, n, -14), u, -20))} fill={SUIT} stroke={INK} strokeWidth={OL * 1.6} />
            <path d={poly(add(add(j.sh, n, 3), u, 3), add(add(j.sh, n, 12.5), u, 3), add(add(j.sh, n, 9), u, -44))} fill={SHIRT} stroke={INK} strokeWidth={1.6} />
            <path d={poly(add(add(j.sh, n, 8.5), u, 0), add(add(j.sh, n, 12), u, -12), add(add(j.sh, n, 11.5), u, -62), add(add(j.sh, n, 7.5), u, -70), add(add(j.sh, n, 6.5), u, -12))} fill={TIE} stroke={INK} strokeWidth={1.2} />
          </g>
        )}
        {overalls && (
          <path d={poly(add(add(j.hip, n, -11.5), u, -8), add(add(j.hip, n, 12.5), u, -8), add(add(j.sh, n, 12), u, -30), add(add(j.sh, n, -10), u, -30))} fill={cloth} strokeLinejoin="round" />
        )}
        {apron && (
          <path d={poly(add(add(j.sh, n, 13), u, -22), add(add(j.sh, n, 2), u, -22), add(j.hip, n, 6), [j.hip[0] + 4, j.hip[1] + 82], [j.hip[0] + 26, j.hip[1] + 80], add(j.hip, n, 17))} fill={mixC(C.near, "#16181c", 0.5)} strokeLinejoin="round" />
        )}
        {head}
        {/* near side */}
        <Limb pts={legN} w={w} c={legC(false)} />
        <Limb pts={armN} w={w} c={C} />
        {suit && <path d={line(...sleeve(armN))} stroke={SUIT} strokeWidth={w * 1.22} fill="none" strokeLinecap="round" />}
        {grease > 0 && !hands && <circle cx={j.wN[0]} cy={j.wN[1]} r={w * 0.42} fill={GREASE} opacity={0.8 * grease} />}
        {grease > 0 && <path d={line(along(j.eN, j.wN, 0.62), along(j.eN, j.wN, 0.8))} stroke={GREASE} strokeWidth={w * 0.55} strokeLinecap="round" opacity={0.7 * grease} />}
        {hands && <Hand e={j.eN} w={j.wN} k={clamp(f.fist ?? 0)} c={C} grease={grease} />}
        {snowCap}
      </g>
    </g>
  );
};

/** soft contact shadows under both feet (FigureSD already draws one; kept for API compat) */
// ------------------------------------------------------------------ CHANNEL LOOK (user 2026-12-05: "like our old episodes")
// The DEMIC/Same-salary figures: solid white stick people, thick rounded limbs, a solid round head with no face, the woman in
// a red A-line dress. Kept from the clay version: the warm fire side (light/lightX), the cold grey-blue when the fire is out,
// and the snow cap. (FigureClay above is the previous look, unused.)
const DRESS_C = "#d42a2a", DRESS_DK2 = "#9c1a1a";
const skirtPath = (j: ReturnType<typeof solveX>, vx: number, s: number, flip: boolean, kid = 0): string => {
  const hip = j.hip, sh = j.sh;
  const ax = sh[0] - hip[0], ay = sh[1] - hip[1], al = Math.hypot(ax, ay) || 1, ux = ax / al, uy = ay / al;
  const wc: V = [hip[0] + ux * 30, hip[1] + uy * 30], nx = -uy, ny = ux, ww = 16 * (1 + 0.15 * kid);
  const wa: V = [wc[0] + nx * ww, wc[1] + ny * ww], wb: V = [wc[0] - nx * ww, wc[1] - ny * ww];
  const t1 = [j.kN[0] - hip[0], j.kN[1] - hip[1]], t2 = [j.kF[0] - hip[0], j.kF[1] - hip[1]];
  let mx = (t1[0] + t2[0]) / 2, my = (t1[1] + t2[1]) / 2 + 30; const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
  const len = BONE.thigh * (0.95 - 0.3 * kid), hc: V = [hip[0] + mx * len, hip[1] + my * len], px = -my, py = mx;
  const spread = Math.abs((t1[0] - t2[0]) * px + (t1[1] - t2[1]) * py), half = clamp(spread / 2 + 16, 34, 50) * (1 + 0.12 * kid);
  const lag = clamp((-vx / s) * (flip ? -1 : 1) * 2.2, -26, 26);
  const ea: V = [hc[0] + px * half + lag, hc[1] + py * half - Math.abs(lag) * 0.2], eb: V = [hc[0] - px * half + lag, hc[1] - py * half - Math.abs(lag) * 0.2];
  const swap = Math.hypot(ea[0] - wa[0], ea[1] - wa[1]) + Math.hypot(eb[0] - wb[0], eb[1] - wb[1]) > Math.hypot(eb[0] - wa[0], eb[1] - wa[1]) + Math.hypot(ea[0] - wb[0], ea[1] - wb[1]);
  const [e1, e2] = swap ? [eb, ea] : [ea, eb], mid: V = [hc[0] + mx * 8 + lag * 1.1, hc[1] + my * 8];
  return `M${P(wa)} L${P(e1)} Q${P(mid)} ${P(e2)} L${P(wb)} Z`;
};
const lineOf = (pts: V[]) => pts.map((q, i) => `${i ? "L" : "M"}${P(q)}`).join(" ");
const W_FILL = "#f4f3ef", W_UNDER = "#bdb8ae", W_FAR = "#d3cfc6";
const CH_COLD = "#9aa6b4", CH_COLD_UNDER = "#5f6a78";
const WARM_RIM = "#ffb36b";
const STRIPE_C = "#3f444c", SLIPPER_C = "#d8d6d0", SLIPPER_DK = "#7d7a74";
/** CAR3AM (CAST): a flat slipper under one ankle (local units, toes toward +x) */
const SlipperSD: React.FC<{ a: V; k: V }> = ({ a }) => (
  <g>
    <ellipse cx={a[0] + 9} cy={a[1] + 3} rx={21} ry={7} fill={SLIPPER_DK} />
    <ellipse cx={a[0] + 9} cy={a[1] + 1} rx={20} ry={6} fill={SLIPPER_C} />
  </g>
);
/** one limb: rim on the fire side (offset toward the fire), darker underside, lit fill */
const ChLimb: React.FC<{ pts: V[]; w: number; fill: string; under: string; rim: number; rx: number; stripe?: number }> = ({ pts, w, fill, under, rim, rx, stripe }) => {
  const d = lineOf(pts);
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {rim > 0.02 && <path d={d} stroke={WARM_RIM} strokeWidth={w + 2} opacity={rim} transform={`translate(${rx.toFixed(2)} -0.6)`} />}
      <path d={d} stroke={under} strokeWidth={w} transform="translate(0 2.2)" />
      <path d={d} stroke={fill} strokeWidth={w - 1.5} />
      {stripe !== undefined && stripe > 0.01 && <path d={d} stroke={STRIPE_C} strokeWidth={w - 2} strokeLinecap="butt" strokeDasharray="6 8" opacity={stripe} />}
    </g>
  );
};
/** optional extras for the GIRL (all optional: a plain Fig renders exactly as before).
 *  kid: 0 adult .. 1 small child (bigger head, thicker limbs, rounder dress, shorter skirt) · gdy: her feet line = groundY + gdy
 *  (she walks further back on the top face; the floor shadow follows) · ball: a red ball held in her arms, WORLD px, drawn
 *  between her body and her near arm · sway: ponytail swing (local, + = trails back) · ponytail is drawn when ponytail or kid is set. */
export type FigG = Fig & { kid?: number; gdy?: number; ball?: { x: number; y: number; rot: number; sq?: number }; sway?: number;
  /** SKIP (CAST-HERO): `seat` (Fig) now draws a side chair behind the figure; seatX = its local x (default: the hip x, so it
   *  follows the hip; set it to keep the chair still while the figure rises), seatOp = its opacity (default 1) */
  seatX?: number; seatOp?: number;
  /** SKIP: outfit 'suit' on the man = a dark tie on the chest; tieLoose 0..1 drops the knot and swings the tie (loosened) */
  tieLoose?: number;
  /** SKIP: 0..1 broader chest + thicker arms (the fit years) */
  bulk?: number;
  /** CAR3AM (CAST): 0..1 opacity of dark bands across the limbs + torso (striped pyjamas). Optional. */
  stripes?: number;
  /** CAR3AM (CAST): flat slippers under both feet. Optional. */
  slippers?: boolean };
/** a side chair in the channel look (local units, seat top at y = -seat, back on the -x side of cx) */
const ChairSD: React.FC<{ seat: number; cx: number }> = ({ seat, cx }) => {
  const x0 = cx - 38, x1 = cx + 36, y = -seat, back = 132;
  const leg = (xa: number, xb: number) => `M${xa} ${y + 8} L${xb} 0`;
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d={`${leg(x0 + 7, x0 + 3)} ${leg(x1 - 6, x1 - 1)}`} stroke="#15171b" strokeWidth={10} fill="none" />
      <path d={`${leg(x0 + 7, x0 + 3)} ${leg(x1 - 6, x1 - 1)}`} stroke="#4a4f58" strokeWidth={6} fill="none" />
      <path d={`M${x0 + 2} ${y + 2} L${x0 - 6} ${y - back} L${x0 + 5} ${y - back} L${x0 + 12} ${y + 2} Z`} fill="#3d424b" stroke="#15171b" strokeWidth={3} />
      <rect x={x0 - 4} y={y - 6} width={x1 - x0 + 8} height={12} rx={4} fill="#555b65" stroke="#15171b" strokeWidth={3} />
      <rect x={x0} y={y - 4.5} width={x1 - x0} height={3} rx={1.5} fill="#7a808a" opacity={0.7} />
    </g>
  );
};
/** head radius (local units) and drawn head centre (local) of a figure, kid-aware */
const headLocal = (f: FigG, j0: ReturnType<typeof solveX>): { c: V; R: number } => {
  const k = clamp(f.kid ?? 0), R = HEAD_R[f.id] * (1 + 0.5 * k);
  const dx = j0.head[0] - j0.neck[0], dy = j0.head[1] - j0.neck[1], l = Math.hypot(dx, dy) || 1, q = (R - 33 - 3 * k) / l;
  return { c: [j0.head[0] + dx * q, j0.head[1] + dy * q], R };
};
/** world head centre + radius of a figure (kid-aware; bubbles, the dip, HUD) */
export const headOf = (f: FigG): { x: number; y: number; r: number } => {
  const j0 = solveX(f.pose), { c, R } = headLocal(f, j0), d = f.flip ? -1 : 1;
  const cr = Math.cos((f.rot * Math.PI) / 180), sr = Math.sin((f.rot * Math.PI) / 180);
  const x = c[0] * cr - c[1] * sr, y = c[0] * sr + c[1] * cr;
  return { x: f.x + d * f.s * x, y: f.y + f.s * y, r: R * f.s };
};
/** the red ball (TIME): soft top-left light, darker bottom, a seam that turns with `rot` (radians); sq = squash 0..1 */
export const BallShape: React.FC<{ x: number; y: number; r: number; rot: number; sq?: number }> = ({ x, y, r, rot, sq = 0 }) => {
  const sy = 1 - 0.22 * sq, sx = 1 + 0.18 * sq;
  const seam = (a: number) => `M${(-r * 0.97).toFixed(1)} ${(-r * 0.12).toFixed(1)} Q0 ${(r * a).toFixed(1)} ${(r * 0.97).toFixed(1)} ${(-r * 0.12).toFixed(1)}`;
  return (
    <g transform={`translate(${x.toFixed(1)} ${(y + r * (1 - sy)).toFixed(1)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`}>
      <defs>
        <radialGradient id="tm-ball-g" cx="0.38" cy="0.34" r="0.72">
          <stop offset="0" stopColor="#ff6a5a" />
          <stop offset="0.45" stopColor="#e0262b" />
          <stop offset="1" stopColor="#7c0e12" />
        </radialGradient>
      </defs>
      <circle r={r} fill="url(#tm-ball-g)" />
      <g transform={`rotate(${((rot * 180) / Math.PI).toFixed(1)})`} fill="none" strokeLinecap="round">
        <path d={seam(0.42)} stroke="#5e0a0d" strokeWidth={Math.max(1.2, r * 0.07)} opacity={0.75} />
        <path d={seam(-0.62)} stroke="#5e0a0d" strokeWidth={Math.max(1, r * 0.05)} opacity={0.45} />
      </g>
      <ellipse cx={-r * 0.34} cy={-r * 0.4} rx={r * 0.26} ry={r * 0.16} fill="#ffd6cc" opacity={0.55} transform={`rotate(-35 ${(-r * 0.34).toFixed(1)} ${(-r * 0.4).toFixed(1)})`} />
    </g>
  );
};
export const FigureSD: React.FC<{ f: FigG; sep?: number }> = ({ f }) => {
  const j0 = solveX(f.pose), d = f.flip ? -1 : 1, woman = f.id === "woman";
  const kd = clamp(f.kid ?? 0), hl = headLocal(f, j0), j = { ...j0, head: hl.c };
  const bk = clamp(f.bulk ?? 0), w = (woman ? 25 : 27) * (1 + 0.3 * kd) * (1 + 0.14 * bk), R = hl.R;
  const lit = f.light === undefined ? 1 : clamp(f.light), warm = f.light === undefined ? 0 : lit;
  const a = f.light === undefined ? 1 : ease01(clamp(lit / 0.45));               // 0 = cold night, 1 = lit
  const fill = mixC(mixC(CH_COLD, W_FILL, a), "#ffe4c8", 0.35 * warm);
  const far = mixC(mixC(CH_COLD_UNDER, W_FAR, a), "#f0c9a4", 0.3 * warm);
  const under = mixC(CH_COLD_UNDER, W_UNDER, a);
  const dress = mixC(mixC("#6b2a2e", DRESS_C, a), "#ff5a3a", 0.18 * warm), dressDk = mixC("#3e1a1c", DRESS_DK2, a);
  const fs = f.lightX === undefined ? 0 : Math.sign((f.lightX - f.x) * d) || 1;   // fire side in local x
  const rim = f.lightX === undefined ? 0 : clamp(warm * 1.3) * 0.85, rx = fs * 3.2;
  const legN = [j.hip, j.kN, j.aN] as V[], legF = [j.hip, j.kF, j.aF] as V[];
  const armN = [j.sh, j.eN, j.wN] as V[], armF = [j.sh, j.eF, j.wF] as V[];
  const torso = [j.hip, j.sh, j.neck] as V[];
  const sk = woman ? skirtPath(j0, f.vx, f.s, f.flip, kd) : "";
  const snow = clamp(f.snow ?? 0);
  const tail = woman && (f.ponytail ?? f.kid !== undefined) ? (() => {
    // head frame: hu = up the head, hf = forward; the tail hangs from the back of the head and trails with `sway`
    const ha = Math.atan2(j.head[1] - j.neck[1], j.head[0] - j.neck[0]), hu: V = [Math.cos(ha), Math.sin(ha)], hf: V = [-hu[1], hu[0]];
    const hp = (fw: number, up: number): V => [j.head[0] + hf[0] * fw + hu[0] * up, j.head[1] + hf[1] * fw + hu[1] * up];
    const sw = clamp(f.sway ?? 0, -1, 1.4), b = hp(-R * 0.86, R * 0.42);
    const m: V = [b[0] - R * (0.32 + 0.35 * sw), b[1] + R * (0.42 - 0.12 * sw)], e: V = [b[0] - R * (0.3 + 0.75 * sw), b[1] + R * (1.02 - 0.3 * Math.abs(sw))];
    const dd = `M${P(b)} Q${P(m)} ${P(e)}`;
    return (
      <g fill="none" strokeLinecap="round">
        <path d={dd} stroke={under} strokeWidth={R * 0.46} transform="translate(0 1.5)" />
        <path d={dd} stroke={fill} strokeWidth={R * 0.4} />
        <circle cx={b[0]} cy={b[1]} r={R * 0.2} fill={DRESS_C} />
      </g>
    );
  })() : null;
  const T = `translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) scale(${(d * f.s).toFixed(4)} ${f.s.toFixed(4)}) rotate(${f.rot})`;
  const body = (
    <>
      {f.seat !== undefined && (f.seatOp ?? 1) > 0.01 && <g opacity={f.seatOp ?? 1}><ChairSD seat={f.seat} cx={f.seatX ?? j.hip[0]} /></g>}
      <ChLimb pts={legF} w={w * 0.97} fill={far} under={under} rim={rim * 0.6} rx={rx} stripe={f.stripes} />
      {f.slippers && <SlipperSD a={j.aF} k={j.kF} />}
      <ChLimb pts={armF} w={w * 0.9} fill={far} under={under} rim={rim * 0.6} rx={rx} stripe={f.stripes} />
      {woman && <ChLimb pts={legN} w={w} fill={fill} under={under} rim={rim} rx={rx} />}
      {woman ? (
        <g>
          {rim > 0.02 && <path d={sk} fill={WARM_RIM} opacity={rim * 0.7} transform={`translate(${rx.toFixed(2)} 0)`} />}
          <ChLimb pts={torso} w={w * 1.22 * (1 + 0.12 * kd)} fill={dress} under={dressDk} rim={rim} rx={rx} />
          <path d={sk} fill={dress} stroke={dress} strokeWidth={4} strokeLinejoin="round" />
          <path d={sk} fill="none" stroke={dressDk} strokeWidth={3} strokeLinejoin="round" opacity={0.5} transform="translate(0 2)" />
        </g>
      ) : (
        <ChLimb pts={torso} w={w * 1.12 * (1 + 0.3 * bk)} fill={fill} under={under} rim={rim} rx={rx} stripe={f.stripes} />
      )}
      {!woman && f.outfit === "suit" && (() => {
        // a dark tie on the chest front; loosened = the knot slides down and the blade swings
        const lo = clamp(f.tieLoose ?? 0), uu = unit(sub(j.sh, j.hip)), nn: V = [-uu[1], uu[0]], fw = w * 0.5 * (1 + 0.3 * bk);
        const knot = add(add(j.sh, uu, 6 - 16 * lo), nn, fw), ang = (10 + 16 * lo) * (Math.PI / 180);
        const dn: V = [-uu[0] * Math.cos(ang) + nn[0] * Math.sin(ang), -uu[1] * Math.cos(ang) + nn[1] * Math.sin(ang)];
        const side: V = [-dn[1], dn[0]], tip = add(knot, dn, 64 - 6 * lo);
        const blade = poly(add(knot, side, 3.2), add(add(knot, dn, 40), side, 6.5), tip, add(add(knot, dn, 40), side, -6.5), add(knot, side, -3.2));
        const kn = poly(add(add(knot, side, 5), dn, -5), add(add(knot, side, -5), dn, -5), add(add(knot, side, -3.4), dn, 4), add(add(knot, side, 3.4), dn, 4));
        return (
          <g strokeLinejoin="round">
            {lo > 0.3 && <path d={line(add(add(j.neck, nn, fw - 2), uu, 2), add(knot, dn, -4))} stroke="#2a2d33" strokeWidth={2.4} opacity={lo} fill="none" />}
            <path d={blade} fill="#1b1e24" stroke="#0b0c10" strokeWidth={1.4} />
            <path d={kn} fill="#2a2e36" stroke="#0b0c10" strokeWidth={1.4} />
          </g>
        );
      })()}
      {tail}
      {rim > 0.02 && <circle cx={j.head[0] + rx} cy={j.head[1] - 0.6} r={R + 1} fill={WARM_RIM} opacity={rim} />}
      <circle cx={j.head[0]} cy={j.head[1] + 2} r={R} fill={under} />
      <circle cx={j.head[0]} cy={j.head[1]} r={R - 0.6} fill={fill} />
      {!woman && <ChLimb pts={legN} w={w} fill={fill} under={under} rim={rim} rx={rx} stripe={f.stripes} />}
      {f.slippers && <SlipperSD a={j.aN} k={j.kN} />}
    </>
  );
  const nearArm = <ChLimb pts={armN} w={w * 0.94} fill={fill} under={under} rim={rim} rx={rx} stripe={f.stripes} />;
  const snowG = snow > 0.03 && (
    <g opacity={snow}>
      <path d={`M${P([j.head[0] - R * 0.92, j.head[1] - R * 0.35])} Q${P([j.head[0], j.head[1] - R - 8 * snow])} ${P([j.head[0] + R * 0.92, j.head[1] - R * 0.35])} Q${P([j.head[0], j.head[1] - R * 0.72])} ${P([j.head[0] - R * 0.92, j.head[1] - R * 0.35])} Z`} fill={SNOWC} />
      <circle cx={j.sh[0]} cy={j.sh[1] - w * 0.45} r={w * 0.55 * snow} fill={SNOWC} />
    </g>
  );
  if (f.ball) {
    const bl = f.ball;
    return (
      <g opacity={f.op}>
        <g transform={T}>{body}</g>
        <BallShape x={bl.x} y={bl.y} r={BALL_R} rot={bl.rot} sq={bl.sq} />
        <g transform={T}>{nearArm}{snowG}</g>
      </g>
    );
  }
  return (
    <g transform={T} opacity={f.op}>
      {body}
      {nearArm}
      {snowG}
    </g>
  );
};

export const ShadowSD: React.FC<{ f: FigG }> = ({ f }) => {
  const J = figJoints(f), gd = f.gdy ?? 0;
  const one = (p: V, rx: number, k: string) => {
    const gy = groundY(p[0]) + gd, lift = gy - p[1], op = 0.55 * clamp(1 - lift / 90);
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
