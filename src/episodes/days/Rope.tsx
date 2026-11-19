// V3 "Excellence is not an act, / but a habit."  DAY 1: the rope catches his toe twice (forward onto a knee, then down on
// his backside); flip (local 76): a 6-frame dissolve to DAY 100, upright, shoulders low, the rope a fast blur, feet barely
// leaving the floor; 114 one crossover. Counters DAY (1 -> 100) and JUMPS (red on a trip, gold 0 -> 300 after the flip).
// Camera: locked; the day jump is the only trick.
import React from "react";
import { V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { HIP_H, Hero, Pose } from "../../kit/hero";
import { GOLD, RED } from "../samehours/StyleFrames";
import { J, reach } from "../pressure/Frames3";
import { Counter, DIM, LOOK, W, bump, cam, fmt, mix } from "./common";

const G3 = 1400, S3 = 0.95, X3 = 520, H = HIP_H;
const ELL = { cx: X3 + 14, cy: G3 - 206, rx: 158, ry: 206 };
const ellPt = (th: number, k = 1, e = ELL): V => [e.cx + e.rx * k * Math.sin(th), e.cy - e.ry * k * Math.cos(th)];

/** the rope from the two hands out to an apex on the loop (angle th: 0 over the head, PI under the feet) */
const ropePath = (hn: V, hf: V, th: number, e = ELL) => {
  const A = ellPt(th, 1, e);
  const b1 = ellPt(th - 1.0, 1.03, e), b2 = ellPt(th + 1.0, 1.03, e);
  const c1: V = [2 * b1[0] - (hn[0] + A[0]) / 2, 2 * b1[1] - (hn[1] + A[1]) / 2];
  const c2: V = [2 * b2[0] - (hf[0] + A[0]) / 2, 2 * b2[1] - (hf[1] + A[1]) / 2];
  // under the feet the rope can not go through the floor
  const fl = (p: V): V => [p[0], Math.min(p[1], G3 + 30)];
  const Af: V = [A[0], Math.min(A[1], G3 - 2)];
  return `M${hn[0]} ${hn[1]} Q${fl(c1)[0]} ${fl(c1)[1]} ${Af[0]} ${Af[1]} Q${fl(c2)[0]} ${fl(c2)[1]} ${hf[0]} ${hf[1]}`;
};
const Rope: React.FC<{ d: string; c?: string; w?: number; op?: number }> = ({ d, c = W, w = 6, op = 1 }) => (
  <g fill="none" strokeLinecap="round" opacity={op}><path d={d} stroke="#000" strokeWidth={w + 4} /><path d={d} stroke={c} strokeWidth={w} /></g>
);
const Handles: React.FC<{ a: V; b: V }> = ({ a, b }) => <g>{[a, b].map((p, i) => <rect key={i} x={p[0] - 7} y={p[1] - 4} width={14} height={30} rx={6} fill="#3a3a42" stroke="#000" strokeWidth={3} transform={`rotate(-10 ${p[0]} ${p[1]})`} />)}</g>;

const jumpPose = (air: number, low = 0): Pose => ({ hip: [0, -H + 6 + 12 * (1 - air) + low], lean: 5, head: -4, hN: [30, 108], hF: [20, 112], fN: [14, -10 * air], fF: [-6, -14 * air], elbow: 1 });
const lift = (ph: number, h: number) => { const f = ph - Math.floor(ph); return h * Math.pow(Math.max(0, Math.cos(2 * Math.PI * (f - 0.5))), 1.6); };

const Gym: React.FC = () => (
  <g>
    <rect x={-200} y={0} width={1480} height={1920} fill="#0b0b0e" />
    <rect x={-200} y={760} width={1480} height={G3 - 760} fill="#121216" />
    {/* wall bars on the far wall */}
    {[70, 150, 230].map((x) => <rect key={x} x={x - 6} y={800} width={12} height={G3 - 800} fill="#26262c" />)}
    {Array.from({ length: 12 }, (_, i) => <rect key={i} x={64} y={830 + i * 48} width={178} height={7} rx={3} fill="#2e2e35" />)}
    <rect x={0} y={G3 - 26} width={1080} height={26} fill="#1c1c21" />
    <rect x={0} y={G3} width={1080} height={520} fill="#1a1a1f" />
    <rect x={0} y={G3 - 2} width={1080} height={5} fill="#5a5a62" />
    {Array.from({ length: 6 }, (_, i) => <line key={i} x1={0} y1={G3 + 30 + i * i * 14} x2={1080} y2={G3 + 30 + i * i * 14} stroke="#24242a" strokeWidth={3} />)}
  </g>
);

/** DAY 1: two jumps, a trip forward, up, one jump, a trip onto his backside */
const day1 = (t: number) => {
  let pose: Pose, y = G3, rope = "", red = false, jumps = 1;
  const S = S3;
  const T1 = 19, UP0 = 34, UP1 = 40, R0 = 40, T2 = 57;
  if (t < T1) {
    const ph = 0.92 + t / 12; y = G3 - lift(ph, 36);
    pose = jumpPose(clamp((G3 - y) / 20));
    const j = J(X3, y, pose, false, S);
    rope = ropePath(j.wN, j.wF, 2 * Math.PI * ph);
    jumps = ph >= 1.5 ? 2 : 1;
  } else if (t < UP0) {
    // the rope stops at his toe; he pitches forward onto one knee, hands on the floor
    red = true; jumps = 2;
    const u = ease.out(clamp((t - T1) / 7));
    const fall: Pose = { hip: [10, -100], lean: 52, head: 14, hN: [0, 0], hF: [0, 0], fN: [86, 0], fF: [-88, -4], elbow: 1 };
    const base = mix(jumpPose(0), fall, u);
    const reachT = t > 28 ? ease.inOut(clamp((t - 28) / 5)) : 0;
    pose = reach(base, X3, G3, lerpV([X3 + 150, G3 - 4], [X3 + 98, G3 - 26], reachT), [X3 + 130, G3 - 4], false, S);
    const j = J(X3, G3, pose, false, S);
    const toe: V = [j.aN[0] + 14, j.aN[1] + 2];
    rope = `M${j.wN[0]} ${j.wN[1]} Q${(j.wN[0] + toe[0]) / 2 + 30} ${Math.max(j.wN[1], toe[1]) + 10} ${toe[0]} ${toe[1]} m-6 0 a10 7 0 1 0 12 0 a10 7 0 1 0 -12 0 M${toe[0]} ${toe[1]} Q${(j.wF[0] + toe[0]) / 2 - 20} ${toe[1] + 6} ${j.wF[0]} ${j.wF[1]}`;
  } else if (t < R0 + 1) {
    // back on his feet, the rope behind him
    red = false; jumps = 0;
    const u = ease.inOut(clamp((t - UP0) / (UP1 - UP0)));
    const fall: Pose = { hip: [10, -100], lean: 52, head: 14, hN: [70, 120], hF: [60, 124], fN: [86, 0], fF: [-88, -4], elbow: 1 };
    pose = mix(fall, jumpPose(0), u);
    const j = J(X3, G3, pose, false, S);
    rope = ropePath(j.wN, j.wF, lerp(Math.PI * 0.9, Math.PI * 1.5, u));
  } else if (t < T2) {
    const ph = 0.75 + (t - R0) * 0.1029; y = G3 - lift(ph, 36);
    pose = jumpPose(clamp((G3 - y) / 20));
    const j = J(X3, y, pose, false, S);
    rope = ropePath(j.wN, j.wF, 2 * Math.PI * ph);
    jumps = ph >= 1.5 ? 1 : 0;
  } else {
    // second trip: the rope snags, he sits down hard, slumps
    red = true; jumps = 1;
    const u = ease.out(clamp((t - T2) / 7));
    const sitP: Pose = { hip: [-34, -18], lean: lerp(-24, 18, ease.inOut(clamp((t - 66) / 10))), head: lerp(10, 34, ease.inOut(clamp((t - 64) / 10))), hN: [0, 0], hF: [0, 0], fN: [150, 0], fF: [138, -2], elbow: 1 };
    const base = mix(jumpPose(0), sitP, u);
    pose = reach(base, X3, G3, lerpV([X3 + 40, G3 - 150], [X3 - 96, G3 - 4], u), lerpV([X3 + 30, G3 - 140], [X3 - 80, G3 - 4], u), false, S);
    const j = J(X3, G3, pose, false, S);
    const toe: V = [j.aN[0] + 14, j.aN[1]];
    rope = `M${j.wN[0]} ${j.wN[1]} Q${j.wN[0] + 40} ${G3 + 4} ${toe[0] - 40} ${G3 - 2} L${toe[0] + 10} ${G3 - 4} Q${toe[0] + 40} ${G3 - 2} ${toe[0] + 20} ${G3 - 30} Q${toe[0] - 30} ${G3 - 40} ${j.wF[0] + 30} ${G3 - 4} L${j.wF[0]} ${j.wF[1]}`;
  }
  return { pose, y, rope, red, jumps };
};

/** DAY 100: easy, fast, low; the rope a blur; a crossover at local 114 */
const PRO = { per: 7.2, h: 9 };
const day100 = (t: number) => {
  const ph = (t - 76) / PRO.per + 0.5, y = G3 - lift(ph, PRO.h);
  const cross = clamp((t - 112) / 3) * (1 - clamp((t - 121) / 3));
  const p: Pose = { hip: [0, -H + 6 + 8 * (1 - clamp((G3 - y) / 6))], lean: 2, head: -2, hN: [lerp(22, 66, cross), lerp(104, 86, cross)], hF: [lerp(16, 70, cross), lerp(108, 84, cross)], fN: [10, -4], fF: [-6, -6], elbow: 1 };
  return { pose: p, y, ph, cross };
};

export const Scene3: React.FC<{ t: number }> = ({ t }) => {
  const xf = clamp((t - 76) / 6); // the day jump (6-frame dissolve)
  const A = day1(Math.min(t, 82));
  const B = day100(Math.max(t, 76));
  const jA = J(X3, A.y, A.pose, false, S3), jB = J(X3, B.y, B.pose, false, S3);
  const day = t < 76 ? 1 : Math.round(lerp(1, 100, ease.inOut(clamp((t - 76) / 10))));
  const jumps = t < 76 ? A.jumps : Math.round(lerp(0, 300, clamp((t - 78) / 54)));
  const jc = t < 76 ? (A.red ? RED : DIM) : GOLD;
  const e2 = { ...ELL, rx: ELL.rx * (1 - 0.25 * B.cross), cy: ELL.cy + 8, ry: ELL.ry - 8 };
  const th = 2 * Math.PI * B.ph;
  return (
    <g transform={cam(1.15, 540, 1190)}>
      <Gym />
      {xf < 1 && <g opacity={1 - xf}>
        <Hero x={X3} y={A.y} s={S3} look={LOOK} pose={A.pose} shadow={0.3} />
        <Rope d={A.rope} />
        <Handles a={jA.wN} b={jA.wF} />
      </g>}
      {xf > 0 && <g opacity={xf}>
        {/* the blur of the rope: its whole path, gold-edged, plus two ghosts behind the real rope */}
        <ellipse cx={e2.cx} cy={e2.cy} rx={e2.rx} ry={e2.ry} fill="none" stroke={GOLD} strokeWidth={14} opacity={0.22} />
        <ellipse cx={e2.cx} cy={e2.cy} rx={e2.rx} ry={e2.ry} fill="none" stroke="#ffffff" strokeWidth={5} opacity={0.25} />
        {[0.9, 0.55].map((k, i) => <Rope key={i} d={ropePath(jB.wN, jB.wF, th - (i + 1) * 0.5, e2)} c="#ffe2a0" w={4} op={0.25 + 0.15 * i} />)}
        {Array.from({ length: 6 }, (_, i) => { const a = th - 0.3 - i * 0.18, p = ellPt(a, 1.12, e2), q = ellPt(a - 0.12, 1.12, e2); return <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={GOLD} strokeWidth={4} strokeLinecap="round" opacity={0.7 - i * 0.1} />; })}
        <Hero x={X3} y={B.y} s={S3} look={LOOK} pose={B.pose} shadow={0.3} />
        <Rope d={ropePath(jB.wN, jB.wF, th, e2)} c="#fff4d8" />
        <Handles a={jB.wN} b={jB.wF} />
      </g>}
      <Counter x={130} y={1000} label="DAY" value={fmt(day)} size={72} anchor="start" k={bump(t, [76])} />
      <Counter x={950} y={1000} label="JUMPS" value={fmt(jumps)} c={jc} size={60} anchor="end" />
    </g>
  );
};
