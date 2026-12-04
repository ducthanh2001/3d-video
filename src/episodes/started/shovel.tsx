// The shovel and the dig cycle: set the blade, step on it, lever, lift the load, throw. The shovel is placed first (tip +
// grip, in the figure's LOCAL units), then the hands are put ON it (near hand on the grip, far hand down the shaft).
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { FigS, KP, kp, locW } from "./fig";
import { Pose } from "../../kit/hero";

export const SH_L = 226; // grip -> blade tip (local units, ~1.1 m)
type K = { hip: V; lean: number; head: number; fN: V; fF: V; tip: V; grip: V };
const KEYS: [number, K][] = [
  [0, { hip: [0, -184], lean: 12, head: 22, fN: [56, -46], fF: [-34, 0], tip: [80, 0], grip: [-6, -210] }],
  [0.2, { hip: [0, -168], lean: 20, head: 28, fN: [54, -10], fF: [-34, 0], tip: [82, 36], grip: [2, -170] }],
  [0.4, { hip: [-22, -128], lean: 46, head: 30, fN: [34, 0], fF: [-44, 0], tip: [84, 30], grip: [-36, -150] }],
  [0.58, { hip: [-8, -158], lean: 24, head: 12, fN: [34, 0], fF: [-44, 0], tip: [160, -112], grip: [-40, -186] }],
  [0.7, { hip: [6, -178], lean: 4, head: -2, fN: [36, 0], fF: [-40, 0], tip: [196, -290], grip: [6, -228] }],
  [0.84, { hip: [0, -182], lean: 10, head: 10, fN: [42, 0], fF: [-36, 0], tip: [186, -196], grip: [-16, -212] }],
  [1, { hip: [0, -184], lean: 12, head: 22, fN: [56, -46], fF: [-34, 0], tip: [80, 0], grip: [-6, -210] }],
];
const lv = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
export type Dig = { pose: KP; tip: V; grip: V; load: number; dirt: number };
/** p = cycle phase (any real; integer = blade set), tired 0..1 deepens the bend */
export const digAt = (p: number, tired = 0, dirt = 0.5): Dig => {
  const q = p - Math.floor(p);
  let i = 0; while (i < KEYS.length - 2 && q >= KEYS[i + 1][0]) i++;
  const [qa, a] = KEYS[i], [qb, b] = KEYS[i + 1];
  const k = ease.inOut((q - qa) / (qb - qa));
  const grip = lv(a.grip, b.grip, k);
  let tip = lv(a.tip, b.tip, k);
  const d: V = [tip[0] - grip[0], tip[1] - grip[1]], L = Math.hypot(d[0], d[1]) || 1;
  tip = [grip[0] + (d[0] / L) * SH_L, grip[1] + (d[1] / L) * SH_L];
  const hip = lv(a.hip, b.hip, k);
  const lean = lerp(a.lean, b.lean, k) + tired * 10;
  const pose: Pose = { hip: [hip[0], hip[1] + tired * 10], lean, head: lerp(a.head, b.head, k) + tired * 8, hN: [0, 0], hF: [0, 0], fN: lv(a.fN, b.fN, k), fF: lv(a.fF, b.fF, k), elbow: 1 };
  const load = q > 0.36 && q < 0.7 ? 1 : q >= 0.7 && q < 0.74 ? 1 - (q - 0.7) / 0.04 : 0;
  return { pose: kp(pose, { kN: -1, kF: -1 }), tip, grip, load, dirt };
};
/** put the hands on the shovel (local units): returns the pose with hN / hF set */
export const holdShovel = (pose: KP, grip: V, tip: V): KP => {
  // shoulder position (same maths as solveK, no twist)
  const D = Math.PI / 180;
  const sh: V = [pose.hip[0] + Math.sin(pose.lean * D) * 124, pose.hip[1] - Math.cos(pose.lean * D) * 124];
  const dir: V = [(tip[0] - grip[0]) / SH_L, (tip[1] - grip[1]) / SH_L];
  const far: V = [grip[0] + dir[0] * 92, grip[1] + dir[1] * 92];
  return { ...pose, hN: [grip[0] - sh[0], grip[1] - sh[1]], hF: [far[0] - sh[0], far[1] - sh[1]] };
};
/** the shovel in WORLD space for a placed figure */
export const ShovelW: React.FC<{ f: FigS; grip: V; tip: V; load?: number; wet?: number; chip?: number; light?: number; dirt?: string }> = ({ f, grip, tip, load = 0, wet = 0, chip = 0, light = 1, dirt = "#6b5e4c" }) => {
  const g = locW(f, grip), b = locW(f, tip);
  const dx = b[0] - g[0], dy = b[1] - g[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const s = f.st.s;
  const bl = (k: number, o: number): V => [b[0] - ux * k * s + nx * o * s, b[1] - uy * k * s + ny * o * s];
  const neck = bl(62, 0);
  const blade = `M${P(bl(60, -15))} L${P(bl(60, 15))} L${P(bl(8, 17))} Q${P(bl(-6, 0))} ${P(bl(8, -17))} Z`;
  const notch = chip > 0 ? `M${P(bl(4, -8))} L${P(bl(14, -3))} L${P(bl(4, 3))}` : "";
  const handle: V = [g[0] - ux * 14 * s, g[1] - uy * 14 * s];
  const lc = (c: string) => mixHex(c, "#000000", 1 - light);
  return (
    <g strokeLinejoin="round">
      <path d={`M${P(handle)} L${P(neck)}`} stroke="#07070a" strokeWidth={9 * s} strokeLinecap="round" />
      <path d={`M${P(handle)} L${P(neck)}`} stroke={lc("#8a6a48")} strokeWidth={5.5 * s} strokeLinecap="round" />
      <path d={`M${P([handle[0] + nx * 12 * s, handle[1] + ny * 12 * s])} L${P([handle[0] - nx * 12 * s, handle[1] - ny * 12 * s])}`} stroke={lc("#2a2b30")} strokeWidth={5 * s} strokeLinecap="round" />
      <path d={blade} fill={lc("#9aa1ab")} stroke="#0b0b0d" strokeWidth={2.4 * s} />
      <path d={`M${P(bl(56, -10))} L${P(bl(14, -12))}`} stroke="#e6eaf0" strokeWidth={1.6 * s} opacity={0.7 * light} />
      {chip > 0 && <path d={notch} fill="#0b0b0d" stroke="#0b0b0d" strokeWidth={2} />}
      {load > 0.02 && (() => {
        const c = bl(30, 0), up: V = [-nx, -ny];
        const side = up[1] < 0 ? 1 : -1; // pile sits on the upper face of the blade
        const m: V = [c[0] + nx * -side * 14 * s * load, c[1] + ny * -side * 14 * s * load];
        return (
          <g>
            <ellipse cx={m[0]} cy={m[1]} rx={30 * s * load} ry={14 * s * load} fill={wet > 0 ? mixHex(dirt, "#1a1712", wet * 0.75) : dirt} stroke="#1a140e" strokeWidth={1.5 * s} transform={`rotate(${(Math.atan2(uy, ux) * 57.3).toFixed(1)} ${m[0]} ${m[1]})`} />
            {wet > 0 && [0, 1, 2].map((k) => <circle key={k} cx={m[0] + (k - 1) * 9 * s} cy={m[1] - 4 * s} r={2.2 * s} fill="#cfe6ff" opacity={0.55 * wet} />)}
          </g>
        );
      })()}
    </g>
  );
};
const P = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
export const mixHex = (a: string, b: string, k: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(k)))).join(",")})`;
};

/** sand thrown off the blade: one burst per cycle at phase 0.7; release(e) gives the world release point + direction */
export const SandThrows: React.FC<{ t: number; phase: (t: number) => number; release: (t: number) => { at: V; dir: number; s: number } | null; land: (x: number) => number; seed: number; n?: number; col?: string }> = ({ t, phase, release, land, seed, n = 14, col = "#8c7d66" }) => {
  const out: React.ReactNode[] = [];
  // find release frames in the last 26 frames (phase crossing k + 0.7)
  for (let f = Math.floor(t) - 26; f <= t; f++) {
    const a = phase(f - 1), b = phase(f);
    const ka = Math.floor(a - 0.7), kb = Math.floor(b - 0.7);
    if (kb <= ka) continue;
    const r = release(f);
    if (!r) continue;
    const u = t - f;
    for (let i = 0; i < n; i++) {
      const h1 = hash(f * 3.1 + i * 1.7 + seed), h2 = hash(f * 1.3 + i * 2.9 + seed), h3 = hash(i * 7.7 + f + seed);
      const uu = u - h3 * 2; if (uu < 0) continue;
      const vx = r.dir * (5 + 9 * h1) * r.s, vy = (-9 - 7 * h2) * r.s, g = 0.9 * r.s;
      const x = r.at[0] + vx * uu, yRaw = r.at[1] + vy * uu + 0.5 * g * uu * uu, gy = land(x);
      const landed = yRaw > gy && vy + g * uu > 0;
      const y = landed ? gy : yRaw;
      const op = landed ? Math.max(0, 1 - (uu - 10) / 8) : 1;
      if (op <= 0) continue;
      out.push(<circle key={`${f}_${i}`} cx={x} cy={y} r={(2.5 + 4 * h3) * r.s} fill={col} opacity={op} />);
    }
    if (u < 10) out.push(<circle key={`p${f}`} cx={r.at[0] + r.dir * 30 * r.s} cy={r.at[1] - 20 * r.s} r={(20 + u * 5) * r.s} fill="#a89a84" opacity={0.25 * (1 - u / 10)} filter="url(#st-b6)" />);
  }
  return <g>{out}</g>;
};
