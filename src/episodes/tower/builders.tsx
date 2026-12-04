// The four builders: where each one is, what he is doing (pose-to-pose work cycles that read as real construction: dig,
// throw dirt, tie rebar, pour concrete, haul a bucket on a pulley, lay and tap bricks, climb), what he holds, and how he
// feels (body + symbols: sweat, breath puffs, "!", "?", "zzz", trembling). Pure functions of the frame t.
import React from "react";
import { D2R, V, clamp, hash, lerp } from "../../kit/core";
import { climb, run } from "../../kit/hero";
import { EMOTE } from "../../kit/acting";
import { AR, H, P2, Placed, jw, mixP, solve } from "../youcan/figs";
import { DROP, FS, LOT, MOT_BURSTS, MOT_SH, PIT_D, TAL_N, TAL_SH, beatPulse, concreteP, disH, dq, jit, motFloors, pitDepth, sm, talCrown, talFloors, trem } from "./tl";
import { DIS_TOP, MOT_OFF, MOT_SEC_H, TAL_POLE_X, TAL_POST_X, TAL_TOP, motSectionFrame, talDeckY, talHW } from "./towers";
import { HEAP_X, PIT, heapH } from "./world";

export type Emo = { sweat?: number; breath?: number; bang?: number; q?: number; zzz?: number };
export type Actor = { st: Placed; hero?: boolean; look?: object; label: string; labelA?: number; emo: Emo; op?: number; front?: React.ReactNode; back?: React.ReactNode; hidden?: boolean };

// ---------------------------------------------------------------- pose helpers
const ss = (u: number) => u * u * (3 - 2 * u);
/** cyclic pose-to-pose: keys [u, pose] with u in 0..1 (the last key should equal the first) */
const cycleP = (u: number, keys: [number, P2][]): P2 => {
  u = ((u % 1) + 1) % 1;
  let i = 0;
  while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
  const [a, A] = keys[i], [b, Bp] = keys[i + 1];
  return mixP(A, Bp, ss(clamp((u - a) / (b - a))));
};
/** pose-to-pose on absolute frames: [frame, pose]; eased moves of `mv` frames ending on each key */
const actK = (t: number, keys: [number, P2 | ((t: number) => P2), number?][]): P2 => {
  const ev = (k: P2 | ((t: number) => P2)) => (typeof k === "function" ? k(t) : k);
  if (t <= keys[0][0]) return ev(keys[0][1]);
  for (let i = 1; i < keys.length; i++) {
    const [at, p, mv = 6] = keys[i];
    if (t < at - mv) return ev(keys[i - 1][1]);
    if (t < at) return mixP(ev(keys[i - 1][1]), ev(p), ss((t - (at - mv)) / mv));
  }
  return ev(keys[keys.length - 1][1]);
};
const tremble = (p: P2, a: number, t: number, seed: number): P2 => (a <= 0.001 ? p : { ...p, hip: [p.hip[0] + a * 2.4 * jit(t, seed, 4), p.hip[1] + a * 1.2 * jit(t, seed + 3, 5)], hN: [p.hN[0] + a * 3 * jit(t, seed + 5, 5), p.hN[1]], hF: [p.hF[0], p.hF[1] + a * 3 * jit(t, seed + 7, 5)], head: p.head + a * 3 * jit(t, seed + 9, 4) });
/** everybody freezes for half a second at the first tremor (74-88) and looks around */
const FRZ0 = 74, FRZ1 = 88;
const warp = (t: number) => (t < FRZ0 ? t : t < FRZ1 ? FRZ0 : t - (FRZ1 - FRZ0));
const lookAround = (t: number) => (t > FRZ0 - 2 && t < FRZ1 + 4 ? -22 * Math.sin(Math.PI * clamp((t - FRZ0 + 2) / (FRZ1 - FRZ0 + 6))) : 0);

const STANDP = (): P2 => ({ hip: [0, -H], lean: 0, head: 0, hN: [16, AR - 10], hF: [-10, AR - 10], fN: [18, 0], fF: [-18, 0] });

// ---------------------------------------------------------------- props in hands (world space)
const nrm = (v: V): V => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
/** a shovel drawn FROM the two hands (top hand = D-grip end, low hand on the shaft); returns the blade tip too */
const shovelGeo = (wTop: V, wLow: V) => {
  const dir = nrm([wLow[0] - wTop[0], wLow[1] - wTop[1]]), s = FS;
  const grip: V = [wTop[0] - dir[0] * 14 * s, wTop[1] - dir[1] * 14 * s];
  const neck: V = [wLow[0] + dir[0] * 120 * s, wLow[1] + dir[1] * 120 * s];
  const tip: V = [neck[0] + dir[0] * 64 * s, neck[1] + dir[1] * 64 * s];
  return { dir, grip, neck, tip };
};
const Shovel: React.FC<{ wTop: V; wLow: V; dirt?: number }> = ({ wTop, wLow, dirt = 0 }) => {
  const { dir, grip, neck, tip } = shovelGeo(wTop, wLow), s = FS, n: V = [-dir[1], dir[0]];
  const bw = 30 * s, at = (p: V, a: number, b: number): V => [p[0] + dir[0] * a + n[0] * b, p[1] + dir[1] * a + n[1] * b];
  const blade = [at(neck, 0, -bw * 0.55), at(neck, 0, bw * 0.55), at(neck, 50 * s, bw * 0.6), at(tip, 0, 0), at(neck, 50 * s, -bw * 0.6)];
  const mid = at(neck, 30 * s, 0);
  return (
    <g>
      <line x1={grip[0]} y1={grip[1]} x2={neck[0]} y2={neck[1]} stroke="#7b5f3e" strokeWidth={9 * s + 1} strokeLinecap="round" />
      <line x1={grip[0]} y1={grip[1]} x2={neck[0]} y2={neck[1]} stroke="#b08a5a" strokeWidth={3 * s + 0.6} strokeLinecap="round" opacity={0.7} />
      <path d={`M${at(grip, 0, -12 * s).join(" ")} L${at(grip, -12 * s, -12 * s).join(" ")} L${at(grip, -12 * s, 12 * s).join(" ")} L${at(grip, 0, 12 * s).join(" ")}`} stroke="#3a3c40" strokeWidth={3} fill="none" />
      <path d={"M" + blade.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L") + "Z"} fill="#8f949b" stroke="#2c2f33" strokeWidth={1.6} />
      <line x1={at(neck, 6 * s, -bw * 0.3)[0]} y1={at(neck, 6 * s, -bw * 0.3)[1]} x2={at(neck, 40 * s, -bw * 0.32)[0]} y2={at(neck, 40 * s, -bw * 0.32)[1]} stroke="#e4e8ec" strokeWidth={2} opacity={0.7} />
      {dirt > 0.05 && <g opacity={dirt}><ellipse cx={mid[0] - n[0] * 4} cy={mid[1] - n[1] * 4 - 4} rx={13 * s + 4} ry={8 * s + 3} fill="#5a4c3c" /><circle cx={mid[0] + 3} cy={mid[1] - 8} r={3} fill="#3d3329" /></g>}
    </g>
  );
};
const Brick: React.FC<{ at: V; rot?: number }> = ({ at, rot = 0 }) => (
  <g transform={`translate(${at[0].toFixed(1)} ${at[1].toFixed(1)}) rotate(${rot.toFixed(1)})`}><rect x={-9} y={-4} width={18} height={8} fill="#a4a09a" stroke="#3a3836" strokeWidth={1.2} /></g>
);
const Trowel: React.FC<{ at: V; ang: number }> = ({ at, ang }) => (
  <g transform={`translate(${at[0].toFixed(1)} ${at[1].toFixed(1)}) rotate(${ang.toFixed(1)})`}>
    <line x1={0} y1={0} x2={7} y2={0} stroke="#6b5236" strokeWidth={3} strokeLinecap="round" />
    <path d="M7 -1 L19 -5 L21 2 L8 2Z" fill="#c4c8cd" stroke="#3a3c40" strokeWidth={1} />
  </g>
);
const Bucket: React.FC<{ at: V; rot?: number; fill?: string; s?: number }> = ({ at, rot = 0, fill = "#8d8c86", s = 1 }) => (
  <g transform={`translate(${at[0].toFixed(1)} ${at[1].toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${s})`}>
    <path d="M-8 -2 Q0 -12 8 -2" stroke="#3a3c40" strokeWidth={1.6} fill="none" />
    <path d="M-9 0 L-7 18 L7 18 L9 0Z" fill="#7a7d84" stroke="#2c2e32" strokeWidth={1.4} />
    <ellipse cx={0} cy={0.5} rx={9} ry={2.4} fill={fill} />
    <line x1={-5} y1={5} x2={-4.5} y2={15} stroke="#a9adb4" strokeWidth={1.5} opacity={0.7} />
  </g>
);

// ================================================================= DISCIPLINE (white hero)
const DX = LOT.dis;
// dig cycle (facing right in local units; he is flipped to face left toward his spoil heap)
const DIG: [number, P2][] = [
  [0, { hip: [-10, -140], lean: 34, head: 30, hN: [12, 142], hF: [-30, 62], elbow: 1, fN: [42, 0], fF: [-52, 0] }], // bite
  [0.14, { hip: [-4, -132], lean: 40, head: 34, hN: [16, 146], hF: [-26, 72], elbow: 1, fN: [84, -30], fF: [-52, 0] }], // foot on the blade, push
  [0.3, { hip: [-24, -124], lean: 42, head: 26, hN: [-4, 136], hF: [-92, 98], elbow: 1, fN: [42, 0], fF: [-56, 0] }], // lever back
  [0.46, { hip: [-8, -164], lean: 16, head: 8, hN: [46, 74], hF: [-26, 44], elbow: 1, fN: [42, 0], fF: [-52, 0] }], // lift the load
  [0.58, { hip: [8, -170], lean: 10, head: -6, hN: [124, -18], hF: [44, 6], elbow: 1, fN: [52, 0], fF: [-44, 0] }], // throw
  [0.78, { hip: [-2, -160], lean: 22, head: 14, hN: [70, 86], hF: [-6, 36], elbow: 1, fN: [44, 0], fF: [-52, 0] }], // swing back
  [1, { hip: [-10, -140], lean: 34, head: 30, hN: [12, 142], hF: [-30, 62], elbow: 1, fN: [42, 0], fF: [-52, 0] }],
];
const POUR: [number, P2][] = [
  [0, { hip: [-14, -118], lean: 40, head: 30, hN: [44, 126], hF: [34, 130], elbow: 1, fN: [40, 0], fF: [-40, 0] }],
  [0.3, { hip: [-16, -168], lean: -6, head: 6, hN: [30, 92], hF: [24, 96], elbow: 1, fN: [40, 0], fF: [-44, 0] }],
  [0.55, { hip: [2, -174], lean: 18, head: 26, hN: [112, 6], hF: [100, 26], elbow: 1, fN: [48, 0], fF: [-40, 0] }],
  [0.78, { hip: [2, -174], lean: 20, head: 28, hN: [116, 10], hF: [104, 30], elbow: 1, fN: [48, 0], fF: [-40, 0] }],
  [1, { hip: [-14, -118], lean: 40, head: 30, hN: [44, 126], hF: [34, 130], elbow: 1, fN: [40, 0], fF: [-40, 0] }],
];
const LAY: [number, P2][] = [
  [0, { hip: [-16, -96], lean: 50, head: 30, hN: [52, 128], hF: [38, 132], elbow: 1, fN: [44, 0], fF: [-36, 0] }], // pick a brick
  [0.32, { hip: [-6, -98], lean: 46, head: 36, hN: [92, 116], hF: [80, 120], elbow: 1, fN: [44, 0], fF: [-36, 0] }], // lay it
  [0.55, { hip: [-6, -102], lean: 40, head: 30, hN: [56, 38], hF: [82, 120], elbow: 1, fN: [44, 0], fF: [-36, 0] }], // trowel up
  [0.7, { hip: [-6, -98], lean: 46, head: 36, hN: [94, 112], hF: [82, 120], elbow: 1, fN: [44, 0], fF: [-36, 0] }], // tap
  [1, { hip: [-16, -96], lean: 50, head: 30, hN: [52, 128], hF: [38, 132], elbow: 1, fN: [44, 0], fF: [-36, 0] }],
];
const TIE = (t: number): P2 => ({ hip: [-6, -104], lean: 32, head: 32, hN: [70, 98 + 6 * Math.sin(t * 1.1)], hF: [58, 104 - 6 * Math.sin(t * 1.1)], elbow: 1, fN: [70, 0], fF: [-92, -4] });
const LOOKUP_T = (t: number): P2 => ({ hip: [0, -H + Math.sin(t * 0.3) * 2.5], lean: -4, head: -38, hN: [10, AR - 8], hF: [-6, AR - 8], fN: [20, 0], fF: [-20, 0] });
const BRACE = (): P2 => ({ hip: [-8, -112], lean: 26, head: 8, hN: [92, 60], hF: [40, 96], elbow: 1, fN: [48, 0], fF: [-48, 0] });
const PROUD = (t: number): P2 => ({ hip: [0, -H + Math.sin(t * 0.09) * 1.4], lean: -5, head: -14, hN: [44, 10], hF: [-8, AR - 10], elbow: -1, fN: [24, 0], fF: [-24, 0] });
const LOOKDOWN = (t: number): P2 => ({ hip: [0, -H + Math.sin(t * 0.09) * 1.4], lean: 6, head: 28, hN: [40, 14], hF: [-8, AR - 10], elbow: -1, fN: [22, 0], fF: [-22, 0] });

/** dig phase (cycles): 30 f per stroke until 92 (bites on 0, 30, 60 and after the freeze), 15 f in the time-lapse */
const digPh = (t: number) => { const w = warp(t); return w < 78 ? w / 30 : 78 / 30 + (w - 78) / 15; };
export const disTopY = (t: number) => DIS_TOP(disH(t));

export const discipline = (t: number): Actor => {
  const s = FS, out: Actor = { st: { x: DX + 45, y: 0, pose: STANDP(), s, flip: true }, hero: true, label: "DISCIPLINE", emo: {} };
  let front: React.ReactNode = null, pose: P2;
  const shovelFor = (st: Placed, dirt: number) => { const j = solve(st.pose); return <Shovel wTop={jw(st, j.wF)} wLow={jw(st, j.wN)} dirt={dirt} />; };
  if (t < 172 || t >= 878) {
    // ---- DIG
    const ph = t >= 878 ? 1 + (t - 900) / 30 : digPh(t), u = ((ph % 1) + 1) % 1;
    pose = cycleP(u, DIG);
    if (t < FRZ1 + 4) pose = { ...pose, head: pose.head + lookAround(t) };
    if (t >= 878 && t < 886) pose = mixP({ ...STANDP(), hN: [40, 70], hF: [-10, 40] }, pose, ss((t - 878) / 8));
    const y = t >= 878 ? 0 : pitDepth(t);
    const st: Placed = { x: DX + 44, y, pose, s, flip: true };
    out.st = st;
    const loaded = u > 0.24 && u < 0.585 ? 1 : 0;
    const j = solve(pose), g = shovelGeo(jw(st, j.wF), jw(st, j.wN));
    front = (
      <g>
        {shovelFor(st, loaded && t < 878 ? 1 : 0)}
        {/* clods kicked up as the blade bites */}
        {u < 0.2 && Array.from({ length: 6 }, (_, k) => { const a = u / 0.2, vx = (hash(k * 3.1 + Math.floor(ph)) - 0.3) * 30, vy = -22 - 18 * hash(k * 5.7); return <circle key={k} cx={g.tip[0] + vx * a} cy={y - 2 + vy * a + 60 * a * a} r={2 + 2 * hash(k)} fill="#4d4034" opacity={1 - a} />; })}
        {/* the clod of the last throw flying onto the heap */}
        {t < 878 && [0, 1].map((back) => {
          const c = Math.floor(ph) - back, tr = c + 0.58, dtp = ph - tr; // phase since release
          const span = t < 92 ? 0.42 : 0.7;
          if (dtp < 0 || dtp > span) return null;
          const a = dtp / span, rel = tr; // release point = the blade at u 0.58 of that cycle
          const relPose = cycleP(0.58, DIG), rst: Placed = { x: DX + 44, y: pitDepth(Math.max(0, t - (ph - rel) * (t < 92 ? 30 : 15))), pose: relPose, s, flip: true };
          const rj = solve(relPose), rg = shovelGeo(jw(rst, rj.wF), jw(rst, rj.wN));
          const tgt: V = [HEAP_X + 10 * (hash(c) - 0.5), -heapH(t) + 4];
          const x = lerp(rg.tip[0], tgt[0], a), yy = lerp(rg.tip[1], tgt[1], a) - Math.sin(Math.PI * a) * 70;
          return (
            <g key={back}>
              <ellipse cx={x} cy={yy} rx={8} ry={5.5} fill="#5a4c3c" transform={`rotate(${a * 200} ${x} ${yy})`} />
              {[0, 1, 2, 3].map((k) => <circle key={k} cx={x + (hash(c * 7 + k) - 0.5) * 26 * a} cy={yy + (hash(c * 3 + k) - 0.5) * 14 * a + 10 * a * a} r={2.2} fill="#4a3e31" />)}
              {a > 0.85 && <ellipse cx={tgt[0]} cy={tgt[1]} rx={10 + 30 * (a - 0.85)} ry={4} fill="#c8bca4" opacity={0.6 * (1 - a)} />}
            </g>
          );
        })}
      </g>
    );
    out.emo = { sweat: t > 100 && t < 172 ? 0.8 : 0 };
  } else if (t < 250) {
    // ---- climb out, hands on knees, wipe the brow, look up at TALENT's tower ("NOT YET."), climb back down
    const ladX = PIT.x1 - 12;
    if (t < 186 || t >= 240) {
      const up = t < 186 ? sm(172, 186, t) : 1 - sm(240, 250, t);
      const y = lerp(PIT_D, -2, up), ph = (t < 186 ? (t - 172) : (250 - t)) / 7;
      pose = climb(ph, 70) as P2;
      out.st = { x: ladX - 14, y, pose, s, flip: false };
    } else {
      pose = actK(t, [
        [186, STANDP()],
        [190, EMOTE.handsOnKnees() as P2, 4],
        [196, (tt: number) => ({ ...(EMOTE.handsOnKnees() as P2), hip: [-14, -H + 30 + Math.sin(tt * 0.9) * 3], lean: 52 + Math.sin(tt * 0.9) * 4 })],
        [201, { ...STANDP(), hN: [44, -62], hF: [-8, AR - 10], head: -6, elbow: -1 } as P2, 5], // wipes his brow
        [205, LOOKUP_T, 5],
        [238, LOOKUP_T],
      ]);
      out.st = { x: PIT.x1 + 22, y: 0, pose, s, flip: true };
    }
    out.emo = { sweat: 1, breath: t > 184 && t < 204 ? 1 : 0.3 };
  } else if (t < 302) {
    // ---- tie the rebar in the pit (kneeling)
    pose = TIE(t);
    out.st = { x: DX + 10 + 30 * Math.sin(t * 0.05), y: PIT_D, pose, s, flip: true };
    const j = solve(pose);
    front = <g>{[0, 1].map((k) => { const w = jw(out.st, k ? j.wF : j.wN); return <circle key={k} cx={w[0]} cy={w[1]} r={2.5} fill="#2e2e32" />; })}</g>;
    out.emo = { sweat: 0.8 };
  } else if (t < 398) {
    // ---- pour concrete from buckets into the footing
    const u = ((t - 302) / 24) % 1;
    pose = cycleP(u, POUR);
    const st: Placed = { x: PIT.x1 + 26, y: 0, pose, s, flip: true };
    out.st = st;
    const j = solve(pose), a = jw(st, j.wN), b = jw(st, j.wF), m: V = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 4];
    const tip = u < 0.3 ? 0 : u < 0.55 ? ss((u - 0.3) / 0.25) : u < 0.8 ? 1 : 1 - ss((u - 0.8) / 0.2);
    const rot = -120 * tip; // flipped figure tips its bucket toward the pit (left)
    const mouth: V = [m[0] - 10 * tip, m[1] + 4];
    const surf = PIT_D * (1 - concreteP(t));
    front = (
      <g>
        {tip > 0.6 && u > 0.5 && u < 0.82 && <path d={`M${mouth[0] - 2} ${mouth[1]} Q${mouth[0] - 10} ${(mouth[1] + surf) / 2} ${mouth[0] - 12} ${surf}`} stroke="#a9a8a2" strokeWidth={7} fill="none" strokeLinecap="round" />}
        {tip > 0.6 && u > 0.55 && u < 0.85 && <ellipse cx={mouth[0] - 12} cy={surf} rx={12} ry={3} fill="#c9c8c2" />}
        <Bucket at={m} rot={rot} fill={tip > 0.8 && u > 0.7 ? "#5a5c60" : "#a9a8a2"} s={1.25} />
      </g>
    );
    out.emo = { sweat: 0.9 };
  } else if (t < 549) {
    // ---- lay his tower course by course, steady as a machine
    const u = ((t - 398) / 12) % 1;
    pose = t < 404 ? mixP(STANDP(), LAY[0][1], ss((t - 398) / 6)) : cycleP(u, LAY);
    const wipe = (t % 70) > 60 && t > 420 ? 1 : 0;
    if (wipe) pose = mixP(pose, { ...STANDP(), hN: [44, -62], head: -6, elbow: -1 } as P2, Math.sin(Math.PI * (((t % 70) - 60) / 10)));
    pose = tremble(pose, trem(t) * 0.5, t, 2);
    const st: Placed = { x: DX + 60, y: disTopY(t), pose, s, flip: true };
    out.st = st;
    const j = solve(pose), wN = jw(st, j.wN), wF = jw(st, j.wF), m: V = [(wN[0] + wF[0]) / 2, (wN[1] + wF[1]) / 2];
    front = <g>{u < 0.34 && !wipe && <Brick at={m} />}{u >= 0.4 && !wipe && <Trowel at={wN} ang={200} />}</g>;
    out.emo = { sweat: 0.9 };
  } else if (t < 600) {
    // ---- the silence: the last brick, laid calmly (contact 585), one tap, he stands
    pose = actK(t, [
      [549, LAY[0][1]],
      [562, LAY[0][1], 6],
      [584, LAY[1][1], 14],
      [589, LAY[2][1], 4],
      [592, LAY[3][1], 3],
      [598, { ...STANDP(), head: -4 } as P2, 6],
    ]);
    const st: Placed = { x: DX + 60, y: disTopY(t), pose, s, flip: true };
    out.st = st;
    const j = solve(pose), wN = jw(st, j.wN), wF = jw(st, j.wF), m: V = [(wN[0] + wF[0]) / 2, (wN[1] + wF[1]) / 2];
    front = <g>{t > 556 && t < 585 && <Brick at={m} />}{t >= 586 && t < 596 && <Trowel at={wN} ang={200} />}</g>;
    out.emo = { sweat: 0.3 };
  } else if (t < 862) {
    // ---- the quake: braces low, a hand on the parapet; then stands and looks down at the others; proud at sunset
    pose = actK(t, [
      [600, { ...STANDP(), head: -4 } as P2],
      [606, BRACE, 5],
      [648, BRACE],
      [660, LOOKDOWN, 10],
      [800, LOOKDOWN],
      [812, PROUD, 10],
    ]);
    const st: Placed = { x: DX + 40, y: disTopY(t), pose, s, flip: true };
    out.st = st;
    if (t >= 650) { const j = solve(pose); front = <Shovel wTop={jw(st, j.wN)} wLow={[jw(st, j.wN)[0] - 2, jw(st, j.wN)[1] + 30]} />; }
    out.emo = {};
  } else {
    // ---- 862-878: down the scaffold and back to the dig spot (time-lapse: next year starts)
    const k = sm(862, 870, t);
    if (t < 870) {
      pose = climb((t - 862) / 2.5, 70) as P2;
      out.st = { x: DX + 108, y: lerp(disTopY(t), 0, k), pose, s, flip: false };
    } else {
      const ph = (t - 870) / 9;
      pose = run(ph) as P2;
      out.st = { x: lerp(DX + 100, DX + 44, sm(870, 878, t)), y: 0, pose, s, flip: true };
    }
  }
  out.front = front;
  return out;
};

// ================================================================= TALENT (grey, sunglasses, show-off)
const TX = LOT.tal;
const HAUL = (u: number, oneHand: boolean): P2 => {
  const s = Math.sin(u * Math.PI * 2 * 2);
  return { hip: [-8, -H + 8], lean: -12, head: -10, hN: [70, -46 + 40 * s], hF: oneHand ? [-6, 92] : [66, -46 - 40 * s], elbow: oneHand ? -1 : 1, fN: [30, 0], fF: [-30, 0] };
};
const HIPS = (t: number): P2 => ({ hip: [0, -H + Math.sin(t * 0.2) * 2], lean: -12, head: -16, hN: [-4, 96], hF: [-14, 94], elbow: -1, fN: [26, 0], fF: [-26, 0] });
const MOCK = (t: number): P2 => { const b = Math.abs(Math.sin(t * 0.42)); return { hip: [0, -H + 2 - b * 5], lean: -16 - b * 6, head: 18, hN: [118, 56], hF: [-6, 94], elbow: -1, fN: [26, 0], fF: [-26, 0] }; };
const MOCK_LEAN = (t: number): P2 => { const b = Math.abs(Math.sin(t * 0.45)); return { hip: [4, -H + 4 - b * 4], lean: 14 + b * 5, head: 30, hN: [120, 70], hF: [-4, 92], elbow: -1, fN: [24, 0], fF: [-28, 0] }; };
const LOUNGE = (t: number): P2 => ({ hip: [0, -10], lean: -84, head: -4, hN: [-36, -34], hF: [-28, -40], elbow: -1, fN: [186, -30 + Math.sin(t * 0.07) * 3], fF: [176, -8] });
const SITUP = (t: number): P2 => ({ hip: [0, -12], lean: -10, head: 16 + 10 * Math.sin(t * 0.21), hN: [60, 70], hF: [40, 80], elbow: 1, fN: [120, 30], fF: [110, 34] });
const HUG = (): P2 => ({ hip: [-4, -H + 26], lean: 12, head: 22, hN: [44, -18], hF: [38, -10], elbow: -1, fN: [22, 0], fF: [-26, 0] });
const FLAIL = (t: number): P2 => ({ hip: [0, -H], lean: -20 + 10 * Math.sin(t * 0.8), head: -20, hN: [60 + 30 * Math.sin(t * 1.3), -110], hF: [-50, -90 + 30 * Math.sin(t * 1.1)], elbow: -1, fN: [40, -30 + 20 * Math.sin(t)], fF: [-30, -10] });
const DAZED = (t: number): P2 => ({ hip: [0, -14], lean: 8, head: 18 + 8 * Math.sin(t * 0.18), hN: [60, 80], hF: [40, 90], elbow: 1, fN: [110, 0], fF: [96, 4] });

/** sideways bend of TALENT's tower at height h (wind, the tremors; tall and slender = it sways most at the top) */
export const talFlex = (t: number) => {
  const H0 = 1000, wind = 2.2 * Math.sin(t * 0.045), tr = trem(t);
  const a = wind + tr * 26 * jit(t, 1, 1.15);
  return (h: number) => a * Math.pow(clamp(h / H0), 2);
};
/** the collapse: angle (deg, negative = falling left) about the bottom-left corner of its ground storey */
export const TAL_LAND = 23;
export const talFall = (t: number) => {
  if (t < DROP) return { ang: 0, crack: 0, landed: false };
  const q = dq(t), crack = clamp(q / 4);
  const u = clamp((q - 3.5) / (TAL_LAND - 3.5));
  const wob = q < 3.5 ? 1.2 * Math.sin(q * 2.4) * (q / 3.5) : 0;
  const ang = -90 * Math.pow(u, 2.3) + wob;
  return { ang, crack, landed: q >= TAL_LAND };
};
export const TAL_PIVOT: V = [TX - talHW(14), -14];

export const talent = (t: number): Actor => {
  const s = FS, n = talFloors(t), flex = talFlex(t), out: Actor = { st: { x: TX, y: 0, pose: STANDP(), s }, label: "TALENT", look: { glasses: true }, emo: {} };
  if (t >= 862) {
    // next year: he rebuilds the same way, fast, straight on the ground, and points again (899 matches frame 0)
    const dk = talDeckY(talRebuild(t));
    const pose2 = t < 892 ? cycleP(((t - 862) / 7) % 1, LAY) : mixP(cycleP(0, LAY), MOCK(t), ss(clamp((t - 892) / 6)));
    out.st = { x: TX + 22, y: dk, pose: pose2, s, flip: false };
    return out;
  }
  const deck = talDeckY(n), topFlex = flex(-deck);
  let pose: P2, front: React.ReactNode = null, back: React.ReactNode = null;
  const pulley: V = [TX - talHW(-deck) - 16 + topFlex, deck - 46];
  const bucketGround = -14;
  let bucketY = bucketGround, ropeHand: V | null = null;
  if (t < 600) {
    if (t < 48) {
      // ---- frame 0: on top of his 3 storeys, pointing down at DISCIPLINE, laughing
      pose = MOCK(t);
      out.st = { x: TX + 22 + topFlex, y: deck, pose, s, flip: false };
    } else if (t < 332) {
      // ---- haul a bucket of glass up on the pulley, set the pane, a show-off pose; repeat (faster in the time-lapse)
      const ph = t < 92 ? (t - 48) / 44 : 1 + (t - 92) / 30, u = ((ph % 1) + 1) % 1;
      const oneHand = Math.floor(ph) % 2 === 0;
      if (u < 0.45) pose = HAUL(u / 0.45, oneHand);
      else if (u < 0.78) pose = cycleP((u - 0.45) / 0.33 * 0.7, LAY);
      else pose = HIPS(t);
      if (t < 54) pose = mixP(MOCK(t), pose, ss((t - 48) / 6));
      pose = { ...pose, head: pose.head + (t < FRZ1 + 4 ? lookAround(t) : 0) };
      const st: Placed = { x: TX - 34 + topFlex, y: deck, pose, s, flip: true };
      out.st = st;
      const hp = u < 0.45 ? u / 0.45 : u < 0.6 ? 1 : u < 0.72 ? 1 - ss((u - 0.6) / 0.12) : 0;
      bucketY = lerp(bucketGround, pulley[1] + 22, hp);
      const j = solve(pose);
      if (u < 0.45) ropeHand = jw(st, j.wN);
      if (u >= 0.45 && u < 0.62) { const w = jw(st, j.wN); front = <rect x={w[0] - 7} y={w[1] - 9} width={14} height={18} fill="url(#tw-glass)" stroke="#5b6670" strokeWidth={1.2} />; }
      else if (u >= 0.62 && u < 0.78) front = <Trowel at={jw(st, j.wN)} ang={200} />;
    } else if (t < 386) {
      // ---- "TOO SLOW.": leaning over the terrace edge, pointing down at DISCIPLINE, shoulders bouncing
      pose = actK(t, [[332, HIPS], [340, MOCK_LEAN, 8], [380, MOCK_LEAN]]);
      out.st = { x: TX + 30 + topFlex, y: deck, pose, s, flip: false };
    } else if (t < 482) {
      // ---- the hammock: lounging, hands behind his head; the tremors sit him up ("?")
      const hm = hammockAt(t, flex);
      if (t < 394) pose = mixP(HIPS(t), LOUNGE(t), ss((t - 386) / 8));
      else if (t < 452) pose = LOUNGE(t);
      else pose = mixP(LOUNGE(t), SITUP(t), ss((t - 452) / 8));
      out.st = { x: hm.mid[0] - 10, y: hm.mid[1] + 4, pose, s, flip: false };
      out.emo = { q: t > 456 && t < 480 ? 1 : 0 };
    } else {
      // ---- hugging the flagpole, trembling, "IT'S FINE."
      pose = tremble(HUG(), t < 549 ? 0.6 + 0.6 * trem(t) : 0.15, t, 4);
      if (t < 490) pose = mixP(SITUP(t), pose, ss((t - 482) / 8));
      out.st = { x: TX + TAL_POLE_X - 24 + flex(TAL_TOP + 60), y: deck, pose, s, flip: false };
      out.emo = { bang: 1 };
    }
  } else {
    // ---- the quake: the tower snaps; he leaps clear (right) and lands head first in DISCIPLINE's spoil heap
    const q = dq(t);
    const start: V = [TX + TAL_POLE_X - 24, -TAL_TOP - 8], land: V = [HEAP_X + 4, -heapH(t) + 26];
    if (q < 4) { pose = tremble(HUG(), 1.2, t, 4); out.st = { x: start[0], y: start[1] + 0, pose, s, flip: false }; out.emo = { bang: 1 }; }
    else if (q < 21) {
      const u = (q - 4) / 17, x = lerp(start[0], land[0], u), y = lerp(start[1], land[1], u * u) - 60 * Math.sin(Math.PI * u) * (1 - u);
      pose = FLAIL(t);
      out.st = { x, y, pose, s, flip: false, rot: 160 * ss(u) };
      out.emo = { bang: 1 };
    } else if (t < 664) {
      // legs sticking out of the sand
      pose = { hip: [0, -20], lean: 0, head: 0, hN: [10, 120], hF: [-10, 120], fN: [16 + 6 * Math.sin(t * 0.9), -190], fF: [-14 - 6 * Math.sin(t * 0.8), -186] };
      out.st = { x: land[0], y: land[1] - 10, pose, s, flip: false, rot: 180 };
    } else {
      pose = actK(t, [[664, DAZED], [800, DAZED], [812, (tt: number) => ({ ...DAZED(tt), head: -30, lean: -6 }), 10]]);
      out.st = { x: land[0], y: -heapH(t) + 30, pose, s, flip: true };
      out.emo = { q: t > 668 && t < 720 ? 1 : 0 };
    }
  }
  // the pulley rope + bucket (until the crown is done)
  if (t < 600 && n < TAL_N + 0.01 && talCrown(t) < 0.5) {
    const bx = pulley[0];
    back = (
      <g>
        <line x1={pulley[0] + 14} y1={pulley[1]} x2={pulley[0] + 14 - 34} y2={pulley[1] + 6} stroke="#55585e" strokeWidth={4} />
        <circle cx={pulley[0]} cy={pulley[1]} r={6} fill="#6d7076" stroke="#2c2e32" strokeWidth={1.5} />
        <line x1={pulley[0] - 6} y1={pulley[1]} x2={bx - 6} y2={bucketY - 10} stroke="#d6cfb8" strokeWidth={1.6} />
        {ropeHand && <line x1={pulley[0] + 4} y1={pulley[1] - 4} x2={ropeHand[0]} y2={ropeHand[1]} stroke="#d6cfb8" strokeWidth={1.6} />}
        {ropeHand && <path d={`M${ropeHand[0]} ${ropeHand[1]} q 4 18 -6 30`} stroke="#d6cfb8" strokeWidth={1.6} fill="none" />}
        <Bucket at={[bx - 6, bucketY - 8]} s={1.4} fill="#c9d6e0" />
      </g>
    );
  }
  out.front = front;
  out.back = back;
  return out;
};
/** the rebuild after the quake */
export const talRebuild = (t: number) => 0.4 + 2.6 * sm(864, 896, t);
/** the hammock between the post and the flagpole on TALENT's terrace (world) */
export const hammockAt = (t: number, flex: (h: number) => number) => {
  const yA = -TAL_TOP - 50 + 4, sw = flex(TAL_TOP + 45), swing = 3 * Math.sin(t * 0.08) + (t > 450 ? 10 * trem(t) * jit(t, 6, 1.4) : 0);
  const a: V = [TX + TAL_POST_X + sw, yA], b: V = [TX + TAL_POLE_X + sw, yA];
  const mid: V = [(a[0] + b[0]) / 2 + swing, yA + 24];
  return { a, b, mid };
};

// ================================================================= MOTIVATION (grey, headband, bouncy)
const MX = LOT.mot;
export const motTopY = (t: number) => {
  const f = motFloors(t), j = Math.min(2, Math.floor(f / 5 - 1e-6)), within = (f - 5 * Math.max(0, j)) * MOT_SH;
  const fr = motSectionFrame(Math.max(0, j));
  return { x: MX + fr.x + Math.sin(fr.a * D2R) * within, y: fr.y - Math.cos(fr.a * D2R) * within, f };
};
const HOP = (t: number): P2 => ({ ...(run(t / 11) as P2), hN: [44, 48], hF: [36, 54], elbow: 1, lean: 8 });
const LIE = (t: number): P2 => ({ hip: [0, -14 + Math.sin(t * 0.08) * 1.2], lean: -88, head: -6, hN: [-10, 70], hF: [10, 70], fN: [190, -12], fF: [184, -14] });
const SCARED_STAND = (): P2 => ({ hip: [-8, -H + 20], lean: -10, head: 26, hN: [50, -40], hF: [36, -30], elbow: -1, fN: [22, 0], fF: [-30, 0] });
const SIT_LOOK = (t: number): P2 => ({ hip: [0, -16], lean: -14, head: -30 + Math.sin(t * 0.1) * 2, hN: [-40, 120], hF: [-30, 124], elbow: 1, fN: [100, 0], fF: [86, -6] });
export const motivation = (t: number): Actor => {
  const s = FS, out: Actor = { st: { x: MX, y: 0, pose: STANDP(), s }, label: "MOTIVATION", look: { hat: "headband" }, emo: {} };
  let pose: P2, front: React.ReactNode = null;
  const top = motTopY(t);
  const inBurst = MOT_BURSTS.findIndex(([a, b]) => t >= a - 2 && t < b + 2);
  if (t < 106) {
    // ---- jogging in with an armful of bricks, bouncing
    const w = warp(t), x = lerp(MX + 250, MX + 4, clamp(w / 96));
    pose = t > FRZ0 && t < FRZ1 ? { ...STANDP(), hN: [44, 48], hF: [36, 54], elbow: 1, head: lookAround(t) } : HOP(w);
    const hop = t > FRZ0 && t < FRZ1 ? 0 : Math.abs(Math.sin(w * 0.29)) * 10;
    out.st = { x, y: -hop, pose, s, flip: true };
    const j = solve(pose), m = jw(out.st, j.wN);
    front = <g>{[0, 1, 2, 3].map((k) => <Brick key={k} at={[m[0] - 4, m[1] - 4 - k * 8]} />)}</g>;
  } else if (inBurst >= 0) {
    // ---- a burst: laying at triple speed, rising with his wall
    const [a] = MOT_BURSTS[inBurst], u = ((t - a) / (inBurst === 2 ? 8 : 6)) % 1;
    pose = cycleP(u, LAY);
    pose = { ...pose, hip: [pose.hip[0], pose.hip[1] - 6 * Math.abs(Math.sin(t * 0.6))] };
    out.st = { x: top.x - 8, y: top.y, pose, s, flip: inBurst === 1 };
    const j = solve(pose), wN = jw(out.st, j.wN), wF = jw(out.st, j.wF);
    front = <g>{u < 0.34 && <Brick at={[(wN[0] + wF[0]) / 2, (wN[1] + wF[1]) / 2]} />}{u >= 0.4 && <Trowel at={wN} ang={inBurst === 1 ? -20 : 200} />}</g>;
    out.emo = { sweat: 0.6 };
  } else if (t < 450) {
    // ---- between bursts and after quitting: flat on his back on the top, asleep
    const after = MOT_BURSTS.filter(([, b]) => t >= b + 2).length;
    const end = MOT_BURSTS[after - 1][1] + 2;
    const k = ss(clamp((t - end) / 8));
    const tossed = after === 3 && t < end + 12;
    pose = tossed ? mixP(LAY[2][1], { ...STANDP(), hN: [120, -80], hF: [-20, 60], lean: -6 } as P2, ss(clamp((t - end) / 5))) : mixP(LAY[0][1], LIE(t), k);
    if (after === 3 && t >= end + 12) pose = mixP({ ...STANDP(), hN: [120, -80] } as P2, LIE(t), ss(clamp((t - end - 12) / 8)));
    out.st = { x: top.x - 24, y: top.y, pose, s, flip: false };
    out.emo = { zzz: t > end + 14 ? 1 : 0 };
    if (tossed) { const q = (t - end) / 12; front = <Trowel at={[top.x + 20 + q * 90, top.y - 50 - 80 * q + 160 * q * q]} ang={q * 700} />; }
  } else if (t < 530) {
    // ---- the tremors wake him: he sits up confused, then stands scared on his wobbling tower
    pose = actK(t, [[450, LIE], [462, SIT_LOOK, 10], [484, SIT_LOOK], [492, SCARED_STAND, 8]]);
    pose = tremble(pose, t > 488 ? 0.5 + 0.6 * trem(t) : 0, t, 7);
    out.st = { x: top.x - 24 + motSway(t, top.y), y: top.y, pose, s, flip: t > 486 };
    out.emo = { q: t > 462 && t < 486 ? 1 : 0, bang: t >= 488 ? 1 : 0 };
  } else if (t < 549) {
    // ---- down the ladder, fast
    const k = sm(530, 548, t);
    pose = climb((t - 530) / 3, 70) as P2;
    out.st = { x: lerp(top.x - 50, MX - 96, k), y: lerp(top.y, 0, k), pose, s, flip: false };
    out.emo = { bang: 1 };
  } else if (t < 600) {
    pose = { ...SCARED_STAND(), head: -30 };
    out.st = { x: MX - 104, y: 0, pose, s, flip: false };
    out.emo = { bang: 1 };
  } else {
    pose = actK(t, [[600, () => ({ ...SCARED_STAND(), head: -30 })], [606, EMOTE.shieldUp() as P2, 5], [650, EMOTE.shieldUp() as P2], [664, (tt: number) => ({ ...SIT_LOOK(tt), head: 10 }), 10], [800, (tt: number) => ({ ...SIT_LOOK(tt), head: 10 })], [812, SIT_LOOK, 10]]);
    out.st = { x: MX - 104, y: 0, pose, s, flip: true };
    out.emo = { bang: t < 660 ? 1 : 0 };
  }
  out.front = front;
  return out;
};
/** MOTIVATION's tower sways at its joints (screen px at height y) */
export const motSway = (t: number, y: number) => trem(t) * 8 * jit(t, 9, 1.3) * clamp(-y / 570);

// ================================================================= EXCUSES (grey, beanie, sits with his arms crossed)
const EX = LOT.exc;
export const EX_CHAIR = EX + 86, EX_SIGN = EX + 36, EX_TABLE = EX + 142;
const SITX = (t: number): P2 => ({ hip: [0, -112 + Math.sin(t * 0.08) * 1.2], lean: -10, head: 4 + Math.sin(t * 0.05) * 3, hN: [34, 40], hF: [28, 34], elbow: 1, fN: [98, -8], fF: [104, 0] });
const REACH = (): P2 => ({ hip: [0, -H + 4], lean: 4, head: -32, hN: [AR - 30, -60], hF: [-8, AR - 10], elbow: 1, fN: [18, 0], fF: [-18, 0] });
const LOOKQ = (t: number): P2 => ({ ...SITX(t), head: -14 + 22 * Math.sin(t * 0.16), hN: [60, 76], hF: [50, 80] });
const DUST = (t: number): P2 => ({ hip: [0, -H], lean: 4, head: 10, hN: [10 + 14 * Math.sin(t * 1.3), -20], hF: [-8, AR - 8], elbow: -1, fN: [18, 0], fF: [-18, 0] });
const SMUG = (): P2 => ({ hip: [0, -H + 2], lean: -8, head: -6, hN: [34, 40], hF: [28, 34], elbow: 1, fN: [18, 0], fF: [-18, 0] });
const SITRUB = (t: number): P2 => ({ ...SITX(t), hip: [0, -24], fN: [110, 10], fF: [100, 14], head: -30 });
/** the sign card flips: NO TIME -> BAD BRICKS (at ~210) -> MONDAY (at ~340) */
export const SIGN_FLIPS = [210, 340];
export const excuses = (t: number): Actor => {
  const s = FS, out: Actor = { st: { x: EX_CHAIR - 4, y: 0, pose: SITX(t), s, flip: false }, label: "EXCUSES", look: { hat: "beanie" }, emo: {} };
  let pose: P2;
  const flipNear = SIGN_FLIPS.find((f) => t > f - 12 && t < f + 14);
  if (t < 600) {
    if (flipNear !== undefined) {
      const f = flipNear;
      pose = actK(t, [[f - 12, SITX], [f - 6, { ...STANDP(), head: -8 } as P2, 6], [f - 1, REACH, 5], [f + 4, REACH], [f + 9, STANDP(), 5], [f + 14, SITX, 5]]);
      const up = t > f - 8 && t < f + 10;
      out.st = { x: up ? EX_CHAIR - 26 : EX_CHAIR - 4, y: 0, pose, s, flip: up };
    } else if (t > 466 && t < 549) {
      pose = tremble(LOOKQ(t), 0.4 + trem(t), t, 3);
      out.st.pose = pose;
      out.emo = { q: t > 470 && t < 506 ? 1 : 0 };
    } else {
      pose = { ...SITX(t), head: SITX(t).head + (t < FRZ1 + 4 ? lookAround(t) : 0) };
      out.st.pose = pose;
    }
  } else {
    const q = dq(t);
    if (q < TAL_LAND) {
      pose = actK(q, [[0, SITX(t)], [4, { ...(EMOTE.shieldUp() as P2), head: -30 } as P2, 4]]);
      out.st = { x: EX_CHAIR - 4, y: 0, pose, s, flip: true };
      out.emo = { bang: 1 };
    } else if (t < 660) {
      out.hidden = true;
      out.st = { x: EX_CHAIR - 10, y: -40, pose: EMOTE.flatFront() as P2, s, flip: false };
    } else {
      pose = actK(t, [[660, EMOTE.flatFront() as P2], [665, EMOTE.pushUp() as P2, 5], [670, EMOTE.oneKnee() as P2, 5], [676, STANDP(), 6], [678, DUST], [690, DUST], [696, SMUG, 6], [790, SMUG], [800, SITRUB, 10]]);
      const y = t < 676 ? lerp(-34, -58, sm(660, 676, t)) : -58;
      out.st = { x: EX_CHAIR - 10, y, pose, s, flip: false };
    }
  }
  return out;
};
/** the moss on the bricks grows with the days */
export const mossAt = (t: number) => clamp((t - 150) / 330);

/** all four */
export const actors = (t: number) => ({ dis: discipline(t), tal: talent(t), mot: motivation(t), exc: excuses(t) });
export { beatPulse, MOT_OFF, MOT_SEC_H, TAL_SH };
