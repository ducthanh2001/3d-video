// The planar stick rig of this film, in WORLD METRES (y up). A pose lives in the wall plane (or a plane parallel to it) at a
// depth z; every joint is projected through the real camera, so a climber pressed to the wall, a man on the summit and the
// POV legs all foreshorten correctly. Looks: YOU = white neon (glow + white core + solid head), the others = grey tubes with
// a light core. Accessories: sunglasses (TALENT), gold chain + stocky body (MONEY), headset (CONNECTIONS), striped shirt +
// cap + whistle (LIFE). No faces ever: feeling = pose.
import React from "react";
import { V, clamp, ik2, lerp } from "../../kit/core";
import { Basis, SP, V3, f1, proj } from "./cam";
import { GOLD, GREYF, HERO, MUD, RED, mix } from "./tl";

export const BN = { torso: 0.52, neck: 0.07, head: 0.125, ua: 0.3, fa: 0.29, th: 0.43, sh: 0.42, foot: 0.13 };
export const ARM = BN.ua + BN.fa, LEG = BN.th + BN.sh;
const D = Math.PI / 180;

export type Pose = {
  hip: V; lean: number; head: number; // lean: deg, + = the top tilts toward +x; head: extra tilt of the head
  hL: V; hR: V; fL: V; fR: V; // world targets of the hands and feet (metres)
  eL?: number; eR?: number; kL?: number; kR?: number; // bend signs (elbows, knees)
  z?: number; zh?: number; zhL?: number; zhR?: number; zf?: number; zfL?: number; zfR?: number; // depth of the body, the hands, the feet
  tL?: number; tR?: number; // toe direction (deg, 0 = +x, 90 = up)
};
export type Joints = { hip: V; sh: V; neck: V; head: V; eL: V; wL: V; eR: V; wR: V; kL: V; aL: V; kR: V; aR: V; toeL: V; toeR: V };
const dir = (deg: number, len: number): V => [Math.sin(deg * D) * len, Math.cos(deg * D) * len];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
export const solve = (p: Pose): Joints => {
  const sh = add(p.hip, dir(p.lean, BN.torso));
  const neck = add(sh, dir(p.lean + p.head * 0.4, BN.neck));
  const head = add(neck, dir(p.lean + p.head, BN.head * 0.95));
  const aL = ik2(sh, p.hL, BN.ua, BN.fa, p.eL ?? 1), aR = ik2(sh, p.hR, BN.ua, BN.fa, p.eR ?? -1);
  const lL = ik2(p.hip, p.fL, BN.th, BN.sh, p.kL ?? -1), lR = ik2(p.hip, p.fR, BN.th, BN.sh, p.kR ?? 1);
  const tL = p.tL ?? (lL.end[0] < p.hip[0] ? 200 : 340), tR = p.tR ?? (lR.end[0] < p.hip[0] ? 200 : 340);
  const toe = (a: V, ang: number): V => [a[0] + Math.cos(ang * D) * BN.foot, a[1] + Math.sin(ang * D) * BN.foot];
  return { hip: p.hip, sh, neck, head, eL: aL.mid, wL: aL.end, eR: aR.mid, wR: aR.end, kL: lL.mid, aL: lL.end, kR: lR.mid, aR: lR.end, toeL: toe(lL.end, tL), toeR: toe(lR.end, tR) };
};
const lv = (a: V, b: V, u: number): V => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
export const mixPose = (a: Pose, b: Pose, u: number): Pose => ({
  hip: lv(a.hip, b.hip, u), lean: lerp(a.lean, b.lean, u), head: lerp(a.head, b.head, u),
  hL: lv(a.hL, b.hL, u), hR: lv(a.hR, b.hR, u), fL: lv(a.fL, b.fL, u), fR: lv(a.fR, b.fR, u),
  eL: u < 0.5 ? a.eL : b.eL, eR: u < 0.5 ? a.eR : b.eR, kL: u < 0.5 ? a.kL : b.kL, kR: u < 0.5 ? a.kR : b.kR,
  z: lerp(a.z ?? -0.3, b.z ?? -0.3, u), zh: lerp(a.zh ?? -0.04, b.zh ?? -0.04, u), zf: lerp(a.zf ?? -0.07, b.zf ?? -0.07, u),
  zhL: a.zhL !== undefined || b.zhL !== undefined ? lerp(a.zhL ?? a.zh ?? -0.04, b.zhL ?? b.zh ?? -0.04, u) : undefined,
  zhR: a.zhR !== undefined || b.zhR !== undefined ? lerp(a.zhR ?? a.zh ?? -0.04, b.zhR ?? b.zh ?? -0.04, u) : undefined,
  zfL: a.zfL !== undefined || b.zfL !== undefined ? lerp(a.zfL ?? a.zf ?? -0.07, b.zfL ?? b.zf ?? -0.07, u) : undefined,
  zfR: a.zfR !== undefined || b.zfR !== undefined ? lerp(a.zfR ?? a.zf ?? -0.07, b.zfR ?? b.zf ?? -0.07, u) : undefined,
  tL: a.tL === undefined && b.tL === undefined ? undefined : lerp(a.tL ?? 340, b.tL ?? 340, u),
  tR: a.tR === undefined && b.tR === undefined ? undefined : lerp(a.tR ?? 340, b.tR ?? 340, u),
});
/** translate a whole pose */
export const movePose = (p: Pose, d: V): Pose => ({ ...p, hip: add(p.hip, d), hL: add(p.hL, d), hR: add(p.hR, d), fL: add(p.fL, d), fR: add(p.fR, d) });
/** rotate a whole pose about a pivot (deg, + = counter-clockwise on screen = toward -x at the top) */
export const rotPose = (p: Pose, pivot: V, deg: number): Pose => {
  const a = deg * D, c = Math.cos(a), s = Math.sin(a);
  const R = (q: V): V => { const x = q[0] - pivot[0], y = q[1] - pivot[1]; return [pivot[0] + x * c - y * s, pivot[1] + x * s + y * c]; };
  return { ...p, hip: R(p.hip), hL: R(p.hL), hR: R(p.hR), fL: R(p.fL), fR: R(p.fR), lean: p.lean - deg, tL: p.tL !== undefined ? p.tL + deg : undefined, tR: p.tR !== undefined ? p.tR + deg : undefined };
};
/** pose-to-pose: each key is reached by an eased move of `mv` frames that ENDS at `at`, then held */
export type PK = { at: number; p: Pose | ((t: number) => Pose); mv?: number };
export const actPose = (t: number, keys: PK[]): Pose => {
  const ev = (k: PK) => (typeof k.p === "function" ? k.p(t) : k.p);
  if (t <= keys[0].at) return ev(keys[0]);
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i], mv = k.mv ?? 6;
    if (t < k.at - mv) return ev(keys[i - 1]);
    if (t < k.at) { const u = (t - (k.at - mv)) / mv; return mixPose(ev(keys[i - 1]), ev(k), u * u * (3 - 2 * u)); }
  }
  return ev(keys[keys.length - 1]);
};

// ---------------------------------------------------------------- 3-D joints
export type J3 = { [K in keyof Joints]: V3 };
export const joints3 = (p: Pose): J3 => {
  const j = solve(p), z = p.z ?? -0.3, zh = p.zh ?? -0.04, zf = p.zf ?? -0.07;
  const zL = p.zhL ?? zh, zR = p.zhR ?? zh, zfl = p.zfL ?? zf, zfr = p.zfR ?? zf;
  const o = (q: V, zz: number): V3 => [q[0], q[1], zz];
  return {
    hip: o(j.hip, z), sh: o(j.sh, z + 0.02), neck: o(j.neck, z + 0.02), head: o(j.head, z + 0.01),
    eL: o(j.eL, lerp(z, zL, 0.5) - 0.07), wL: o(j.wL, zL), eR: o(j.eR, lerp(z, zR, 0.5) - 0.07), wR: o(j.wR, zR),
    kL: o(j.kL, lerp(z, zfl, 0.5) - 0.12), aL: o(j.aL, zfl), kR: o(j.kR, lerp(z, zfr, 0.5) - 0.12), aR: o(j.aR, zfr),
    toeL: o(j.toeL, zfl), toeR: o(j.toeR, zfr),
  };
};

// ---------------------------------------------------------------- drawing
export type Look = { glasses?: boolean; chain?: boolean; stocky?: boolean; headset?: boolean; ref?: boolean; muddy?: number };
export type FigStyle = { hero?: boolean; look?: Look; blood?: number; op?: number; glow?: number; ghost?: number; legs?: boolean };
const SEGS: [keyof Joints, keyof Joints][] = [
  ["hip", "kL"], ["kL", "aL"], ["aL", "toeL"], ["hip", "kR"], ["kR", "aR"], ["aR", "toeR"],
  ["hip", "sh"], ["sh", "neck"], ["sh", "eL"], ["eL", "wL"], ["sh", "eR"], ["eR", "wR"],
];
export type FigProj = { j: { [K in keyof Joints]: SP | null }; s: number; head: SP | null };
export const projFig = (B: Basis, p: Pose): FigProj => {
  const J = joints3(p);
  const j = {} as FigProj["j"];
  (Object.keys(J) as (keyof Joints)[]).forEach((k) => (j[k] = proj(B, J[k])));
  const s = j.hip?.[2] ?? j.sh?.[2] ?? 0;
  return { j, s, head: j.head };
};
const seg = (a: SP | null, b: SP | null) => (a && b ? `M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}` : "");
/** draws one figure: each segment gets the width of its own depth (strong perspective tapers the limbs) */
export const Figure: React.FC<{ B: Basis; p: Pose; st: FigStyle }> = ({ B, p, st }) => {
  const P = projFig(B, p);
  const { j } = P;
  if (!j.hip || P.s < 2) return null;
  const hero = !!st.hero, look = st.look ?? {};
  const W = (a: SP | null, b: SP | null) => ((a?.[2] ?? 0) + (b?.[2] ?? 0)) / 2;
  const col = hero ? HERO : GREYF, core = hero ? "#ffffff" : "#c9c9ce";
  const segs = (st.legs ? SEGS.slice(0, 6) : SEGS).map(([a, b]) => ({ d: seg(j[a], j[b]), s: W(j[a], j[b]), torso: a === "hip" && b === "sh" })).filter((q) => q.d && q.s > 0);
  const out: React.ReactNode[] = [];
  const glow = (st.glow ?? 1) * (hero ? 1 : 0);
  const hr = BN.head * (j.head?.[2] ?? P.s);
  const torsoW = look.stocky ? 0.2 : look.ref ? 0.16 : 0.0;
  if (glow > 0.02) {
    const big = P.s * 0.07 > 5 ? "url(#yc-b16)" : "url(#yc-b6)";
    out.push(<g key="g1" filter={big} opacity={0.5 * glow}>{segs.map((q, i) => <path key={i} d={q.d} stroke={col} strokeWidth={Math.max(3, 0.16 * q.s)} strokeLinecap="round" fill="none" />)}{j.head && !st.legs && <circle cx={j.head[0]} cy={j.head[1]} r={hr * 1.25} fill={col} />}</g>);
    out.push(<g key="g2" filter="url(#yc-b6)" opacity={0.8 * glow}>{segs.map((q, i) => <path key={i} d={q.d} stroke={col} strokeWidth={Math.max(2, 0.085 * q.s)} strokeLinecap="round" fill="none" />)}</g>);
  }
  // dark outline, tube, core
  out.push(<g key="o">{segs.map((q, i) => <path key={i} d={q.d} stroke="#060607" strokeWidth={Math.max(2.4, (0.068 + (q.torso ? torsoW : 0)) * q.s + 3)} strokeLinecap="round" fill="none" opacity={0.75} />)}</g>);
  out.push(<g key="t">{segs.map((q, i) => <path key={i} d={q.d} stroke={q.torso && look.stocky ? mix(col, "#000", 0.18) : col} strokeWidth={Math.max(1.6, (0.06 + (q.torso ? torsoW : 0)) * q.s)} strokeLinecap="round" fill="none" />)}</g>);
  if (look.ref && j.hip && j.sh) {
    // the referee's shirt: black and white vertical stripes along the torso
    const s = W(j.hip, j.sh), w = (0.06 + torsoW) * s, d = seg(j.hip, j.sh), dx = j.sh[0] - j.hip[0], dy = j.sh[1] - j.hip[1], n = Math.hypot(dx, dy) || 1;
    const nx = -dy / n, ny = dx / n;
    out.push(<path key="rs0" d={d} stroke="#e9e9ec" strokeWidth={w} strokeLinecap="butt" fill="none" />);
    [-0.3, 0.05, 0.38].forEach((k, i) => out.push(<path key={`rs${i}`} d={`M${f1(j.hip![0] + nx * w * k)} ${f1(j.hip![1] + ny * w * k)}L${f1(j.sh![0] + nx * w * k)} ${f1(j.sh![1] + ny * w * k)}`} stroke="#111114" strokeWidth={w * 0.17} fill="none" />));
  }
  out.push(<g key="c" opacity={hero ? 1 : 0.8}>{segs.map((q, i) => (q.torso && (look.ref || look.stocky) ? null : <path key={i} d={q.d} stroke={core} strokeWidth={Math.max(0.8, 0.024 * q.s)} strokeLinecap="round" fill="none" />))}</g>);
  // hands: small round fists (they read as gripping); YOU's go red with blood
  (st.legs ? [] : (["wL", "wR"] as const)).forEach((k) => {
    const h = j[k];
    if (!h || h[2] > 500) return;
    const r = Math.max(1.5, 0.045 * h[2]);
    out.push(<circle key={k} cx={h[0]} cy={h[1]} r={r} fill={col} stroke="#060607" strokeWidth={Math.max(0.8, r * 0.18)} />);
    if (hero && (st.blood ?? 0) > 0.02) out.push(<circle key={`${k}b`} cx={h[0]} cy={h[1] + r * 0.15} r={r * 0.95} fill={RED} opacity={0.85 * clamp(st.blood ?? 0)} />);
  });
  if (j.head && !st.legs && j.head[2] < 1500) {
    const [hx, hy] = j.head;
    out.push(<circle key="h" cx={hx} cy={hy} r={hr + 0.012 * j.head[2]} fill={col} stroke="#060607" strokeWidth={Math.max(1, 0.006 * j.head[2])} strokeOpacity={0.7} />);
    out.push(<circle key="hh" cx={hx - hr * 0.22} cy={hy - hr * 0.25} r={hr * 0.62} fill={core} opacity={hero ? 0.55 : 0.3} />);
    out.push(<Acc key="acc" P={P} look={look} />);
  }
  if (look.muddy && look.muddy > 0.01 && j.hip) {
    // mud caked on the lower body and splattered up the torso
    const m = look.muddy;
    out.push(<g key="mud" opacity={0.92 * m}>{segs.slice(0, 7).map((q, i) => <path key={i} d={q.d} stroke={MUD} strokeWidth={Math.max(1.4, 0.07 * q.s)} strokeLinecap="round" fill="none" strokeDasharray={i === 6 ? `${(0.05 * q.s).toFixed(1)} ${(0.04 * q.s).toFixed(1)}` : undefined} />)}</g>);
    if (j.head) out.push(<path key="mudh" d={`M${f1(j.head[0] - hr)} ${f1(j.head[1])}A${f1(hr)} ${f1(hr)} 0 0 0 ${f1(j.head[0] + hr)} ${f1(j.head[1])}Z`} fill={MUD} opacity={0.75 * m} />);
  }
  return <g opacity={st.op ?? 1}>{out}</g>;
};

/** accessories in screen space around the projected head (the head's up direction = neck -> head) */
const Acc: React.FC<{ P: FigProj; look: Look }> = ({ P, look }) => {
  const { j } = P;
  if (!j.head || !j.neck) return null;
  const c = j.head, r = BN.head * c[2];
  const dx = c[0] - j.neck[0], dy = c[1] - j.neck[1], n = Math.hypot(dx, dy) || 1;
  const u: V = [dx / n, dy / n], f: V = [-u[1], u[0]]; // u = up along the head, f = sideways
  const at = (a: number, b: number): V => [c[0] + f[0] * a * r + u[0] * b * r, c[1] + f[1] * a * r + u[1] * b * r];
  const ang = (Math.atan2(u[1], u[0]) * 180) / Math.PI + 90;
  const out: React.ReactNode[] = [];
  if (look.glasses) {
    const L = [at(-0.95, 0.42), at(0.95, 0.42), at(0.86, -0.05), at(0.12, -0.12), at(0, 0.08), at(-0.12, -0.12), at(-0.86, -0.05)];
    out.push(<path key="gl" d={"M" + L.map((p) => `${f1(p[0])} ${f1(p[1])}`).join("L") + "Z"} fill="#0c0c0e" stroke="#000" strokeWidth={Math.max(1, r * 0.06)} strokeLinejoin="round" />);
    const g0 = at(-0.6, 0.3), g1 = at(-0.25, 0.3);
    out.push(<path key="gl2" d={`M${f1(g0[0])} ${f1(g0[1])}L${f1(g1[0])} ${f1(g1[1])}`} stroke="#fff" strokeWidth={Math.max(1, r * 0.1)} opacity={0.75} strokeLinecap="round" />);
  }
  if (look.headset) {
    const arc = Array.from({ length: 11 }, (_, i) => { const a = (-160 + 140 * (i / 10)) * D; return at(Math.cos(a) * 1.12, -Math.sin(a) * 1.12); });
    out.push(<path key="hb" d={"M" + arc.map((p) => `${f1(p[0])} ${f1(p[1])}`).join("L")} stroke="#1b1b1f" strokeWidth={Math.max(1.5, r * 0.22)} fill="none" strokeLinecap="round" />);
    const cup = at(-1.02, -0.05);
    out.push(<ellipse key="cup" cx={cup[0]} cy={cup[1]} rx={r * 0.32} ry={r * 0.42} fill="#1b1b1f" stroke="#c9c9ce" strokeWidth={Math.max(1, r * 0.08)} transform={`rotate(${f1(ang)} ${f1(cup[0])} ${f1(cup[1])})`} />);
    const m0 = at(-0.9, -0.35), m1 = at(0.35, -0.85);
    out.push(<path key="mic" d={`M${f1(m0[0])} ${f1(m0[1])}Q${f1(at(-0.4, -0.95)[0])} ${f1(at(-0.4, -0.95)[1])} ${f1(m1[0])} ${f1(m1[1])}`} stroke="#1b1b1f" strokeWidth={Math.max(1, r * 0.1)} fill="none" />);
    out.push(<circle key="mic2" cx={m1[0]} cy={m1[1]} r={r * 0.13} fill="#1b1b1f" />);
  }
  if (look.ref) {
    // a flat black cap + a whistle on a cord
    const capA = Array.from({ length: 9 }, (_, i) => { const a = (-180 + 180 * (i / 8)) * D; return at(Math.cos(a) * 1.08, -Math.sin(a) * 1.08); });
    out.push(<path key="cap" d={"M" + capA.map((p) => `${f1(p[0])} ${f1(p[1])}`).join("L") + "Z"} fill="#141417" stroke="#000" strokeWidth={Math.max(1, r * 0.05)} />);
    const b0 = at(0.9, 0.05), b1 = at(1.75, -0.08), b2 = at(1.7, 0.1);
    out.push(<path key="brim" d={`M${f1(b0[0])} ${f1(b0[1])}L${f1(b1[0])} ${f1(b1[1])}L${f1(b2[0])} ${f1(b2[1])}Z`} fill="#141417" />);
  }
  if (look.chain && j.sh) {
    // a heavy gold chain hanging on the chest + a round medallion
    const s0 = j.sh[2], dn: V = [-u[0], -u[1]];
    const L: V = [j.sh[0] - f[0] * 0.12 * s0, j.sh[1] - f[1] * 0.12 * s0], R: V = [j.sh[0] + f[0] * 0.12 * s0, j.sh[1] + f[1] * 0.12 * s0];
    const bot: V = [j.sh[0] + dn[0] * 0.2 * s0, j.sh[1] + dn[1] * 0.2 * s0];
    const d = `M${f1(L[0])} ${f1(L[1])}Q${f1(bot[0] - f[0] * 0.06 * s0)} ${f1(bot[1] + 0.02 * s0)} ${f1(bot[0])} ${f1(bot[1])}Q${f1(bot[0] + f[0] * 0.06 * s0)} ${f1(bot[1] + 0.02 * s0)} ${f1(R[0])} ${f1(R[1])}`;
    out.push(<path key="ch0" d={d} stroke="#3a2a06" strokeWidth={Math.max(2, 0.035 * s0)} fill="none" strokeLinecap="round" />);
    out.push(<path key="ch1" d={d} stroke={GOLD} strokeWidth={Math.max(1.4, 0.022 * s0)} fill="none" strokeLinecap="round" strokeDasharray={`${(0.018 * s0).toFixed(1)} ${(0.008 * s0).toFixed(1)}`} />);
    out.push(<circle key="med" cx={bot[0] + dn[0] * 0.035 * s0} cy={bot[1] + dn[1] * 0.035 * s0} r={Math.max(2, 0.045 * s0)} fill={GOLD} stroke="#3a2a06" strokeWidth={Math.max(1, 0.01 * s0)} />);
  }
  return <g>{out}</g>;
};

/** the head's screen point + scale of a pose (for labels, bubbles, symbols) */
export const headOf = (B: Basis, p: Pose): SP | null => projFig(B, p).head;
