// Figures for "YOU CAN DO IT" (v5): the side-view Fig (soft glow halo, tube, white core, solid round head, label). YOU = white
// (white core + soft white glow, like the channel's earlier films); rivals / crowd / mockers = flat grey silhouettes with
// accessories (cap, ponytail, stocky, hood, headband, glasses, beanie, headphones, bun, mohawk). No faces: feeling = pose.
import React from "react";
import { D2R, V, clamp, ik2, lerp, poly } from "../../kit/core";
import { BONE, HIP_H, Joints, Pose, armAt } from "../../kit/hero";
import { mix } from "./tl";

export const H = HIP_H, AR = BONE.uArm + BONE.fArm;

// ---------------------------------------------------------------- solving (kit solvePose + a knee-direction override)
/** knee = knee bend direction; tN / tF = toe angle in degrees below the forward horizontal (undefined = flat toe) */
export type P2 = Pose & { knee?: number; tN?: number; tF?: number };
const rotUp = (o: V, len: number, deg: number): V => [o[0] + Math.sin(deg * D2R) * len, o[1] - Math.cos(deg * D2R) * len];
export const solve = (p: P2): Joints => {
  const sh = rotUp(p.hip, BONE.torso, p.lean);
  const neck = rotUp(sh, BONE.neck, p.lean + p.head * 0.4);
  const head = rotUp(neck, BONE.head * 0.92, p.lean + p.head);
  const eb = p.elbow ?? 1, kn = p.knee ?? -1;
  const aN = ik2(sh, [sh[0] + p.hN[0], sh[1] + p.hN[1]], BONE.uArm, BONE.fArm, eb);
  const aF = ik2(sh, [sh[0] + p.hF[0], sh[1] + p.hF[1]], BONE.uArm, BONE.fArm, eb);
  const lN = ik2(p.hip, p.fN, BONE.thigh, BONE.shin, kn);
  const lF = ik2(p.hip, p.fF, BONE.thigh, BONE.shin, kn);
  return { hip: p.hip, sh, neck, head, eN: aN.mid, wN: aN.end, eF: aF.mid, wF: aF.end, kN: lN.mid, aN: lN.end, kF: lF.mid, aF: lF.end };
};
export const mixP = (a: P2, b: P2, t: number): P2 => ({
  hip: [lerp(a.hip[0], b.hip[0], t), lerp(a.hip[1], b.hip[1], t)], lean: lerp(a.lean, b.lean, t), head: lerp(a.head, b.head, t),
  hN: [lerp(a.hN[0], b.hN[0], t), lerp(a.hN[1], b.hN[1], t)], hF: [lerp(a.hF[0], b.hF[0], t), lerp(a.hF[1], b.hF[1], t)],
  fN: [lerp(a.fN[0], b.fN[0], t), lerp(a.fN[1], b.fN[1], t)], fF: [lerp(a.fF[0], b.fF[0], t), lerp(a.fF[1], b.fF[1], t)],
  elbow: t < 0.5 ? a.elbow : b.elbow, knee: t < 0.5 ? a.knee : b.knee,
  tN: a.tN === undefined && b.tN === undefined ? undefined : lerp(a.tN ?? 0, b.tN ?? 0, t),
  tF: a.tF === undefined && b.tF === undefined ? undefined : lerp(a.tF ?? 0, b.tF ?? 0, t),
});
/** the same pose rotated by deg about the root (exact: the IK solution rotates with it) */
export const rotPose = (p: P2, deg: number): P2 => {
  const a = deg * D2R, c = Math.cos(a), si = Math.sin(a), R = (v: V): V => [v[0] * c - v[1] * si, v[0] * si + v[1] * c];
  return { ...p, hip: R(p.hip), lean: p.lean + deg, hN: R(p.hN), hF: R(p.hF), fN: R(p.fN), fF: R(p.fF), tN: p.tN === undefined ? undefined : p.tN + deg, tF: p.tF === undefined ? undefined : p.tF + deg };
};
/** a placed figure */
export type Placed = { x: number; y: number; pose: P2; s: number; flip?: boolean; rot?: number };
/** a local joint to world */
export const jw = (st: Placed, p: V): V => {
  const q: V = st.rot ? [p[0] * Math.cos(st.rot * D2R) - p[1] * Math.sin(st.rot * D2R), p[0] * Math.sin(st.rot * D2R) + p[1] * Math.cos(st.rot * D2R)] : p;
  return [st.x + (st.flip ? -1 : 1) * q[0] * st.s, st.y + q[1] * st.s];
};
export const headOf = (st: Placed): V => jw(st, solve(st.pose).head);

// ---------------------------------------------------------------- looks (silhouettes)
export type Look = {
  hat?: "cap" | "beanie" | "hood" | "headphones" | "headband";
  hair?: "ponytail" | "bun" | "mohawk";
  glasses?: boolean;
  stocky?: boolean;
};
const Accessory: React.FC<{ j: Joints; look: Look; col: string; sway: number }> = ({ j, look, col, sway }) => {
  const R = BONE.head * 1.02, c = j.head;
  const dx = c[0] - j.neck[0], dy = c[1] - j.neck[1], n = Math.hypot(dx, dy) || 1;
  const u: V = [dx / n, dy / n], f: V = [-u[1], u[0]];
  const at = (deg: number, r: number): V => { const a = deg * D2R; return [c[0] + r * (Math.cos(a) * f[0] + Math.sin(a) * u[0]), c[1] + r * (Math.cos(a) * f[1] + Math.sin(a) * u[1])]; };
  const off = (p: V, a: number, b: number): V => [p[0] + f[0] * a + u[0] * b, p[1] + f[1] * a + u[1] * b];
  const arc = (a0: number, a1: number, r: number, n = 14) => Array.from({ length: n + 1 }, (_, i) => at(lerp(a0, a1, i / n), r));
  const fill = "#26262b";
  const out: React.ReactNode[] = [];
  if (look.hair === "ponytail") {
    const s0 = at(150, R * 0.95), c1 = off(s0, -34, 6), e = off(s0, -30 + sway * 0.6, -64 + Math.abs(sway) * 0.2);
    out.push(<path key="pt" d={`M${s0[0]} ${s0[1]} Q${c1[0]} ${c1[1]} ${e[0]} ${e[1]}`} stroke={col} strokeWidth={13} fill="none" strokeLinecap="round" />);
    out.push(<path key="pt2" d={`M${s0[0]} ${s0[1]} Q${c1[0]} ${c1[1]} ${e[0]} ${e[1]}`} stroke={fill} strokeWidth={5} fill="none" strokeLinecap="round" />);
    const tie = off(s0, -12, 2);
    out.push(<circle key="tie" cx={tie[0]} cy={tie[1]} r={7} fill={col} />);
  }
  if (look.hair === "bun") { const b = at(140, R + 9); out.push(<circle key="bun" cx={b[0]} cy={b[1]} r={14} fill={fill} stroke={col} strokeWidth={5} />); }
  if (look.hair === "mohawk") {
    const pts: V[] = [];
    for (let k = 0; k <= 6; k++) { const a = lerp(55, 160, k / 6); pts.push(at(a, R), at(a + 8, R + 22 - Math.abs(k - 3) * 3)); }
    out.push(<path key="mh" d={poly(...pts)} stroke={col} strokeWidth={5} fill="none" strokeLinejoin="round" />);
  }
  if (look.hat === "cap") {
    const dome = arc(-8, 192, R + 4);
    const b0 = at(-6, R + 3), b1 = off(b0, 34, -4), b2 = off(b0, 32, 3);
    out.push(<path key="cap" d={poly(...dome) + "Z"} fill={fill} stroke={col} strokeWidth={6} strokeLinejoin="round" />);
    out.push(<path key="brim" d={poly(at(-14, R + 2), b1, b2, at(-2, R - 2))} fill={col} stroke={col} strokeWidth={6} strokeLinejoin="round" />);
    const btn = at(90, R + 7);
    out.push(<circle key="btn" cx={btn[0]} cy={btn[1]} r={5} fill={col} />);
  }
  if (look.hat === "beanie") {
    out.push(<path key="bn" d={poly(...arc(-12, 192, R + 6)) + "Z"} fill={fill} stroke={col} strokeWidth={6} />);
    out.push(<path key="bnb" d={poly(...arc(-12, 192, R + 6, 2).slice(0, 1), at(192, R + 6))} stroke={col} strokeWidth={10} />);
    const pp = at(90, R + 17);
    out.push(<circle key="pom" cx={pp[0]} cy={pp[1]} r={10} fill={col} />);
  }
  if (look.hat === "hood") {
    const a = arc(28, 245, R + 13, 18), back = off(at(240, R + 13), -6, -40), sh = j.sh;
    out.push(<path key="hd" d={poly(...a, back, [sh[0] - 6 * f[0], sh[1] - 6 * f[1]])} stroke={col} strokeWidth={8} fill="none" strokeLinejoin="round" strokeLinecap="round" />);
    out.push(<path key="hd2" d={poly(...arc(28, 245, R + 7, 18))} stroke={fill} strokeWidth={6} fill="none" />);
    const pk = at(36, R + 15);
    out.push(<circle key="pk" cx={pk[0]} cy={pk[1]} r={5} fill={col} />);
  }
  if (look.hat === "headphones") {
    out.push(<path key="hb" d={poly(...arc(40, 150, R + 7, 10))} stroke={col} strokeWidth={7} fill="none" strokeLinecap="round" />);
    const e = at(120, R * 0.15);
    out.push(<ellipse key="cup" cx={e[0]} cy={e[1]} rx={12} ry={15} fill={fill} stroke={col} strokeWidth={5} />);
  }
  if (look.hat === "headband") {
    out.push(<path key="hbd" d={poly(...arc(-20, 200, R + 1, 14))} stroke={col} strokeWidth={9} fill="none" />);
    const k0 = at(205, R), k1 = off(k0, -26, -14 + sway * 0.4), k2 = off(k0, -30, 6 + sway * 0.3);
    out.push(<path key="hbt" d={`M${k0[0]} ${k0[1]} L${k1[0]} ${k1[1]} M${k0[0]} ${k0[1]} L${k2[0]} ${k2[1]}`} stroke={col} strokeWidth={6} strokeLinecap="round" />);
  }
  if (look.glasses) {
    const g0 = at(14, R * 0.55), g1 = at(8, R + 4);
    out.push(<path key="gl" d={poly(at(20, R * 0.15), g0)} stroke={col} strokeWidth={4} />);
    out.push(<rect key="gl2" x={g1[0] - 8} y={g1[1] - 6} width={16} height={12} rx={4} fill="#3a3a40" stroke={col} strokeWidth={4} transform={`rotate(${(Math.atan2(u[1], u[0]) / D2R + 90).toFixed(1)} ${g1[0]} ${g1[1]})`} />);
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- the side-view neon figure
export type FigProps = Placed & {
  color: string; core?: string; glow?: number; grey?: number; op?: number; tube?: number; sq?: number;
  look?: Look; sway?: number; label?: { text: string; color: string; a?: number }; flame?: number; t?: number;
  /** colour of the flame halo (default: the body colour) */
  flameC?: string;
  /** solid round head (default true): filled with the body colour, lit from the top left */
  solid?: boolean;
};
export const Fig: React.FC<FigProps> = ({ x, y, pose, s, flip, rot = 0, sq = 1, op = 1, color, core = "#ffffff", glow = 1, grey = 0, tube = 1, look, sway = 0, label, flame = 0, t = 0, solid = true, flameC }) => {
  const j = solve(pose);
  const toe = (a: V, ang?: number): V => (ang === undefined ? [a[0] + 22, a[1] + (a[1] > -3 ? 0 : 2)] : [a[0] + 22 * Math.cos(ang * D2R), a[1] + 22 * Math.sin(ang * D2R)]);
  const segs = [poly(j.hip, j.kF, j.aF, toe(j.aF, pose.tF)), poly(j.sh, j.eF, j.wF), poly(j.hip, j.sh, j.neck), poly(j.hip, j.kN, j.aN, toe(j.aN, pose.tN)), poly(j.sh, j.eN, j.wN)].join(" ");
  const R = BONE.head * 1.02, hx = j.head[0], hy = j.head[1];
  const col = grey > 0 ? mix(color, "#8b8b91", grey) : color;
  const cor = grey > 0 ? mix(core, "#a9a9ae", grey) : core;
  const gl = glow * (1 - grey);
  const torso = poly(j.hip, j.sh);
  const layer = (w: number, c: string, extra: React.SVGProps<SVGGElement> = {}) => (
    <g {...extra}>
      <path d={segs} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
      {look?.stocky && <path d={torso} fill="none" stroke={c} strokeWidth={w + 30} strokeLinecap="round" />}
      <circle cx={hx} cy={hy} r={R} fill="none" stroke={c} strokeWidth={w} />
    </g>
  );
  return (
    <g opacity={op} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${((flip ? -1 : 1) * sq * s).toFixed(4)} ${s.toFixed(4)}) rotate(${rot.toFixed(2)})`}>
      {flame > 0 && <g opacity={Math.min(1, flame) * (0.75 + 0.25 * Math.sin(t * 0.9))}>{layer(70, flameC ?? color, { filter: "url(#yc-b30)" })}</g>}
      {gl > 0.02 && layer(36, col, { filter: "url(#yc-b16)", opacity: 0.5 * gl })}
      {gl > 0.02 && layer(17, col, { filter: "url(#yc-b6)", opacity: 0.85 * Math.min(1, gl) })}
      {!solid && <circle cx={hx} cy={hy} r={R - 4} fill="#0d0d10" opacity={0.94} />}
      {look?.stocky && <path d={torso} fill="none" stroke="#0d0d10" strokeWidth={30} strokeLinecap="round" opacity={0.94} />}
      {layer(9 * tube + 4, "#060607", { opacity: 0.6 })}
      {look?.stocky && <path d={torso} fill="none" stroke={solid ? mix(col, "#000", 0.25) : "#141417"} strokeWidth={30} strokeLinecap="round" />}
      {layer(9 * tube, col)}
      {look?.stocky && <path d={torso} fill="none" stroke={solid ? mix(col, "#000", 0.12) : "#141417"} strokeWidth={24} strokeLinecap="round" />}
      {layer(3.6 * tube, cor, { opacity: 1 - 0.6 * grey })}
      {solid && <circle cx={hx} cy={hy} r={R + 4.5 * tube} fill={col} stroke="#060607" strokeWidth={2} strokeOpacity={0.6} />}
      {solid && <circle cx={hx - R * 0.22} cy={hy - R * 0.25} r={R * 0.62} fill={cor} opacity={0.55 - 0.4 * grey} />}
      {look && <Accessory j={j} look={look} col={col} sway={sway} />}
      {label && (
        <g transform={`translate(${hx} ${hy - R - 26}) rotate(${-rot}) scale(${((flip ? -1 : 1) / Math.max(0.5, s)) * 0.8} ${(1 / Math.max(0.5, s)) * 0.8})`} opacity={label.a ?? 1}>
          <text x={0} y={0} textAnchor="middle" fontFamily='Georgia, "Times New Roman", serif' fontWeight={700} fontSize={40} letterSpacing={3} fill={label.color} stroke="#000" strokeWidth={6} paintOrder="stroke">{label.text}</text>
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- shared poses
// ---------------------------------------------------------------- the run gait (v4 sprint mechanics; v5 uses it for the jogger)
/** A gait. One cycle (phase 0..1) = two steps; foot N touches down at 0, foot F at 0.5. Each foot is on the ground for `st`
 *  of the cycle (< 0.5, so there are two flight phases with both feet off the ground). During stance the BALL of the foot
 *  slides back exactly `lc` local units while the body travels `lc / st` per cycle: drive the phase with
 *  distance / gaitLen(g) (x figure scale) and the stance foot stays planted on the track. */
export type Gait = {
  st: number; lc: number; cx: number; // stance share, contact length, contact centre (toe x rel. to the hip; lands at cx + lc/2)
  hip: number; bob: number; lean: number; head: number; // hip height, vertical bob, torso lean (deg fwd), head tilt (rel. to the torso, no bob)
  knee: number; heel: number; reach: number; // knee drive height, heel recovery height, front reach (1 = sprint)
  armC: number; arm: number; bend: number; // arm swing centre + amplitude (deg from straight down), elbow bend
};
export const GAIT = {
  /** top-speed sprint: lean from the ankles, high knees, heel to the butt, full push-off, hands cheek-to-hip */
  sprint: { st: 0.23, lc: 140, cx: -28, hip: 172, bob: 7, lean: 18, head: -4, knee: 1, heel: 1, reach: 1, armC: 6, arm: 61, bend: 92 } as Gait,
  /** tired: short stride, low knees, low heels, longer ground contact, hunched heavy shoulders, head down, short low arm swing */
  tired: { st: 0.34, lc: 118, cx: -18, hip: 168, bob: 10, lean: 24, head: 16, knee: 0.35, heel: 0.35, reach: 0.55, armC: -8, arm: 26, bend: 68 } as Gait,
  /** spent: a shuffling jog that almost stops */
  spent: { st: 0.46, lc: 64, cx: -10, hip: 164, bob: 8, lean: 30, head: 24, knee: 0.15, heel: 0.15, reach: 0.35, armC: -14, arm: 12, bend: 48 } as Gait,
  /** the "I CAN!" drive: deeper lean, higher knees, bigger arms, shorter contact */
  drive: { st: 0.2, lc: 150, cx: -32, hip: 170, bob: 8, lean: 27, head: -8, knee: 1.15, heel: 1.1, reach: 1.1, armC: 9, arm: 70, bend: 96 } as Gait,
  /** an easy road jog: upright, mid knees, relaxed arms bent ~90 deg, short flight */
  jog: { st: 0.3, lc: 126, cx: -14, hip: 178, bob: 6, lean: 9, head: -2, knee: 0.5, heel: 0.6, reach: 0.65, armC: 2, arm: 32, bend: 86 } as Gait,
  /** the jog slowed right down (he eases off to look): longer contact, low feet, small arms */
  ease: { st: 0.45, lc: 82, cx: -6, hip: 181, bob: 3, lean: 4, head: 0, knee: 0.22, heel: 0.25, reach: 0.4, armC: 0, arm: 16, bend: 76 } as Gait,
};
export const mixG = (a: Gait, b: Gait, t: number): Gait => {
  const o = { ...a } as Record<string, number>;
  (Object.keys(a) as (keyof Gait)[]).forEach((k) => (o[k] = lerp(a[k], b[k], clamp(t))));
  return o as unknown as Gait;
};
export const withG = (g: Gait, d: Partial<Gait>): Gait => ({ ...g, ...d });
/** body travel per cycle in local units (multiply by the figure scale for world units) */
export const gaitLen = (g: Gait) => g.lc / g.st;
type FK = [number, number, number, number]; // u, x, y, toe angle
const hermite = (k: FK[], u: number, m0: V, m1: V): [number, number, number] => {
  let i = 0;
  while (i < k.length - 2 && u > k[i + 1][0]) i++;
  const a = k[i], b = k[i + 1], h = b[0] - a[0], s = clamp((u - a[0]) / h);
  const tan = (j: number, c: 1 | 2): number => {
    if (j === 0) return c === 1 ? m0[0] : m0[1];
    if (j === k.length - 1) return c === 1 ? m1[0] : m1[1];
    return (k[j + 1][c] - k[j - 1][c]) / (k[j + 1][0] - k[j - 1][0]);
  };
  const h00 = 2 * s ** 3 - 3 * s * s + 1, h10 = s ** 3 - 2 * s * s + s, h01 = -2 * s ** 3 + 3 * s * s, h11 = s ** 3 - s * s;
  const ss = s * s * (3 - 2 * s);
  return [h00 * a[1] + h10 * h * tan(i, 1) + h01 * b[1] + h11 * h * tan(i + 1, 1), h00 * a[2] + h10 * h * tan(i, 2) + h01 * b[2] + h11 * h * tan(i + 1, 2), lerp(a[3], b[3], ss)];
};
/** one foot: p = this foot's phase (0 = touchdown). Returns the ankle (local) and the toe angle. */
const sprintFoot = (p: number, g: Gait): { a: V; toe: number } => {
  p = ((p % 1) + 1) % 1;
  const xL = g.cx + g.lc / 2, xT = g.cx - g.lc / 2, TL = 22;
  const stanceAng = (k: number) => 10 + 8 * k + 40 * k ** 4;
  const ankleOf = (toeX: number, ang: number): V => [toeX - TL * Math.cos(ang * D2R), -TL * Math.sin(ang * D2R)];
  if (p < g.st) {
    const k = p / g.st, ang = stanceAng(k);
    return { a: ankleOf(xL - k * g.lc, ang), toe: ang };
  }
  const u = (p - g.st) / (1 - g.st);
  const off = ankleOf(xT, stanceAng(1)), land = ankleOf(xL, stanceAng(0));
  const K: FK[] = [
    [0, off[0], off[1], stanceAng(1)],
    [0.16, off[0] - 18 * g.heel, -(14 + 45 * g.heel), 80],
    [0.36, -50 * Math.min(1, g.heel + 0.3), -(25 + 100 * g.heel), 100],
    [0.58, 40 * g.reach - 10, -(30 + 75 * g.knee), 40],
    [0.74, 80 * g.reach, -(20 + 55 * g.knee), 12],
    [0.88, xL + 34 * g.reach - 16 - TL, -(18 + 16 * g.reach), -10],
    [1, land[0], land[1], stanceAng(0)],
  ];
  const vx = (-g.lc / g.st) * (1 - g.st); // the ground speed in u units: leaves and meets the track without a skid
  const r = hermite(K, u, [vx, -60], [vx, 30]);
  return { a: [r[0], r[1]], toe: r[2] };
};
/** the sprint pose at a cycle phase */
export const sprintP = (phase: number, g: Gait): P2 => {
  const ph = ((phase % 1) + 1) % 1;
  const n = sprintFoot(ph, g), f = sprintFoot(ph + 0.5, g);
  const bob = g.bob * Math.cos(4 * Math.PI * (ph - g.st / 2)); // lowest at mid-stance, highest mid-flight
  const sw = Math.cos(2 * Math.PI * (ph - g.st)); // +1 = near arm forward (near leg pushing off behind)
  const arm = (s: number): V => armAt(g.armC + g.lean * 0.4 + s * g.arm, g.bend + 12 * s);
  return {
    hip: [0, -g.hip + bob], lean: g.lean, head: g.head,
    hN: arm(sw), hF: arm(-sw), elbow: 1,
    fN: n.a, fF: f.a, tN: n.toe, tF: f.toe,
  };
};
/** pose-to-pose: each key is reached by an eased move of `mv` frames that ENDS at `at`, then held until the next key's move */
export type AK = { at: number; p: P2 | ((t: number) => P2); mv?: number };
export const actP = (t: number, keys: AK[]): P2 => {
  const ev = (k: AK) => (typeof k.p === "function" ? k.p(t) : k.p);
  if (t <= keys[0].at) return ev(keys[0]);
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i], mv = k.mv ?? 6;
    if (t < k.at - mv) return ev(keys[i - 1]);
    if (t < k.at) { const u = (t - (k.at - mv)) / mv; return mixP(ev(keys[i - 1]), ev(k), u * u * (3 - 2 * u)); }
  }
  return ev(keys[keys.length - 1]);
};
export const STAND = (): P2 => ({ hip: [0, -H], lean: 0, head: 0, hN: [16, AR - 10], hF: [-10, AR - 10], fN: [18, 0], fF: [-18, 0] });
export const clamp01 = clamp;
