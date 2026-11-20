// People of the café film: YOU (white, tagged), grey passers-by, the five o'clock crowd lanes, and poses for the jobs
// (riding a bike, carrying up stairs, washing dishes, sleeping on the bus). Feet stay planted: walk phase = distance / (2*STRIDE).
import React from "react";
import { Hero, LOOK_WHITE, POSES, EMOTE, walk, mixPose, BONE, HIP_H, hash, STRIDE } from "../../kit";
import type { Pose, Joints, HeroLook } from "../../kit";
import { YouTag, greyLook, INK, BLUE } from "./draw";

const AR = BONE.uArm + BONE.fArm;
export const HEAD_TOP = 392; // root to top of the head at s=1 (standing)

/** YOU: the white hero with the YOU tag */
export const You: React.FC<{ x: number; y: number; pose: Pose; s?: number; flip?: boolean; hold?: (j: Joints) => React.ReactNode; behind?: (j: Joints) => React.ReactNode; tag?: number; rot?: number; tagDy?: number }> = ({ x, y, pose, s = 1, flip, hold, behind, tag = 1, rot = 0, tagDy = 0 }) => (
  <g>
    <Hero x={x} y={y} pose={pose} s={s} flip={flip} look={LOOK_WHITE} hold={hold} behind={behind} rot={rot} />
    {tag > 0 && <YouTag x={x + pose.hip[0] * s * (flip ? -1 : 1)} y={y - (HEAD_TOP + 30) * s + (pose.hip[1] + HIP_H) * s + tagDy} s={Math.max(0.6, s * 0.9)} a={tag} />}
  </g>
);

/** the work apron: brown canvas so it reads at once. Folded over the shoulder: */
export const APRON = "#8b5a2b", APRON_D = "#5e3b1a";
// (the user wants the apron only while working: nothing is carried over the shoulder on the way)
export const apronOnShoulder = (_j: Joints): React.ReactNode => null;
/** worn (side view): neck strap, bib down the chest, skirt to above the knee, a pocket, the waist tie and its bow at the back */
export const apronWorn = (j: Joints) => {
  const ux = j.sh[0] - j.hip[0], uy = j.sh[1] - j.hip[1], L = Math.hypot(ux, uy) || 1;
  const u: [number, number] = [ux / L, uy / L], n: [number, number] = [-u[1], u[0]];
  const P = (s: number, off: number) => `${(j.hip[0] + u[0] * s + n[0] * off).toFixed(1)} ${(j.hip[1] + u[1] * s + n[1] * off).toFixed(1)}`;
  const hx = j.hip[0], hy = j.hip[1];
  return (
    <g>
      <path d={`M${P(L - 18, 8)} Q${j.neck[0] - 4} ${j.neck[1] - 6} ${j.neck[0] - 10} ${j.neck[1] + 4}`} stroke={APRON_D} strokeWidth={5} fill="none" />
      <path d={`M${P(L - 20, 4)} L${P(L - 20, 20)} L${P(L * 0.45, 22)} L${P(4, 24)} L${hx + 30} ${hy + 104} Q${hx + 10} ${hy + 112} ${hx - 10} ${hy + 102} L${P(0, -6)} L${P(L * 0.45, 2)} Z`} fill={APRON} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M${P(L * 0.45, 20)} L${P(L * 0.45, 4)}`} stroke={APRON_D} strokeWidth={3} />
      <path d={`M${hx + 6} ${hy + 30} L${hx + 28} ${hy + 30} L${hx + 30} ${hy + 64} L${hx + 6} ${hy + 64} Z`} fill="none" stroke={APRON_D} strokeWidth={3} />
      <path d={`M${P(6, 24)} L${P(6, -14)}`} stroke={APRON_D} strokeWidth={6} />
      <path d={`M${P(6, -14)} q-16 -12 -18 4 q2 14 18 -4 q-8 18 -4 30 M${P(6, -14)} q-10 12 -2 28`} stroke={APRON_D} strokeWidth={4} fill="none" />
    </g>
  );
};
/** putting the apron on, p 0..1: holds it out, loops the strap over the head, ties it behind the back */
export const apronTie = (p: number, base: Pose = POSES.stand()): { pose: Pose; hold: (j: Joints) => React.ReactNode } => {
  const hold1: Pose = { ...base, head: 18, hN: [70, 30], hF: [56, 36], elbow: 1 };
  const over: Pose = { ...base, head: 6, hN: [30, -70], hF: [16, -76], elbow: -1 };
  const tie: Pose = { ...base, head: 14, lean: 4, hN: [-34, 118], hF: [-46, 116], elbow: 1 };
  const done: Pose = { ...base, head: -4 };
  const k = (a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
  const pose = p < 0.3 ? mixPose(base, hold1, k(0, 0.15)) : p < 0.5 ? mixPose(hold1, over, k(0.3, 0.45)) : p < 0.85 ? mixPose(over, tie, k(0.5, 0.6)) : mixPose(tie, done, k(0.85, 1));
  const hanging = (j: Joints) => (
    <g>
      <path d={`M${j.wN[0]} ${j.wN[1]} L${j.wF[0]} ${j.wF[1]}`} stroke={APRON_D} strokeWidth={5} />
      <path d={`M${(j.wN[0] + j.wF[0]) / 2 - 22} ${(j.wN[1] + j.wF[1]) / 2} l44 0 l10 150 q-32 10 -64 0 z`} fill={APRON} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
  return { pose, hold: p < 0.45 ? hanging : apronWorn };
};
export const phoneInHand = (j: Joints) => <g><rect x={j.wN[0] - 6} y={j.wN[1] - 30} width={22} height={38} rx={4} fill="#111" stroke="#444" strokeWidth={2} /><rect x={j.wN[0] - 3} y={j.wN[1] - 27} width={16} height={30} fill={BLUE} opacity={0.9} /><circle cx={j.wN[0] + 5} cy={j.wN[1] - 12} r={40} fill={BLUE} opacity={0.25} filter="url(#k-blur30)" /></g>;
export const coatOn = (c = "#6c6c6c") => (j: Joints) => <path d={`M${j.sh[0] - 22} ${j.sh[1]} L${j.hip[0] - 44} ${j.hip[1] + 120} L${j.hip[0] + 40} ${j.hip[1] + 120} L${j.sh[0] + 20} ${j.sh[1]} Z`} fill={c} stroke={INK} strokeWidth={4} />;
export const chefHat = (j: Joints) => <g transform={`translate(${j.head[0]} ${j.head[1] - 30})`}><rect x={-22} y={-10} width={44} height={22} fill="#f2f2ee" stroke={INK} strokeWidth={3} /><circle cx={-14} cy={-18} r={16} fill="#f2f2ee" stroke={INK} strokeWidth={3} /><circle cx={12} cy={-20} r={18} fill="#f2f2ee" stroke={INK} strokeWidth={3} /></g>;
export const braceOn = (j: Joints) => <rect x={j.wN[0] - 16} y={j.wN[1] - 30} width={32} height={46} rx={8} fill="#2b2f3a" stroke="#9aa3b5" strokeWidth={3} transform={`rotate(20 ${j.wN[0]} ${j.wN[1]})`} />;

/** walk with an optional phone held up and a heavier lean against the flow */
export const walkPose = (phase: number, opts: { phone?: boolean; push?: number; energy?: number } = {}): Pose => {
  let p = walk(phase, opts.energy ?? 1);
  if (opts.phone) p = { ...p, head: 22, hN: [34, 40], elbow: 1 };
  if (opts.push) p = { ...p, lean: p.lean + 14 * opts.push, head: p.head + 10 * opts.push };
  return p;
};

/** the five o'clock crowd. Each walker loops over [xMin, xMax]; dir -1 = walking left (home), a share `withYou` walks right. */
export type LaneOpts = { t: number; n: number; seed: number; xMin: number; xMax: number; ground: number; s?: number; tone?: number; speed?: number; phones?: number; withYou?: number; ySpread?: number; warmWithYou?: boolean };
export const Lane: React.FC<LaneOpts> = ({ t, n, seed, xMin, xMax, ground, s = 1, tone = 150, speed = 4.2, phones = 0.5, withYou = 0, ySpread = 0, warmWithYou }) => {
  const span = xMax - xMin;
  const people = Array.from({ length: n }, (_, i) => {
    const r1 = hash(seed + i * 3.1), r2 = hash(seed + i * 7.7), r3 = hash(seed + i * 11.3);
    const dir = r3 < withYou ? 1 : -1;
    const sp = speed * (0.82 + r1 * 0.36) * dir;
    const x0 = xMin + ((i + r2 * 0.6) / n) * span;
    const travel = sp * t;
    const x = xMin + ((((x0 - xMin + travel) % span) + span) % span);
    const sc = s * (0.92 + r2 * 0.14);
    const phase = Math.abs(travel) / (2 * STRIDE * 0.9 * sc) + r2; // stride scales with the figure: feet stay planted
    const g = Math.round(tone * (0.78 + r1 * 0.3));
    return { i, x, y: ground + (r1 - 0.5) * ySpread, phase, flip: dir < 0, g, sc, phone: hash(seed + i * 5.3) < phones && dir < 0, mine: dir > 0 };
  });
  return (
    <g>
      {people.sort((a, b) => a.y - b.y).map((p) => {
        const look: HeroLook = p.mine && warmWithYou ? { ...greyLook(p.g), body: "#e6d3a3", far: "#a8946a" } : greyLook(p.g);
        return <Hero key={p.i} x={p.x} y={p.y} pose={walkPose(p.phase, { phone: p.phone, energy: 0.9 })} s={p.sc} flip={p.flip} look={look} shadow={0.25} hold={p.phone ? phoneInHand : undefined} />;
      })}
    </g>
  );
};

/** riding a bike: crank angle a (deg). Root = ground under the crank. drowsy 0..1 drops the head */
export const bikePose = (a: number, drowsy = 0): Pose => {
  const r = (a * Math.PI) / 180, cr = 30;
  return {
    hip: [-62, -196], lean: 34 - drowsy * 8, head: 6 + drowsy * 46,
    hN: [84 - drowsy * 10, 104 + drowsy * 8], hF: [78, 108], elbow: 1,
    fN: [Math.cos(r) * cr - 30, -70 + Math.sin(r) * cr], fF: [Math.cos(r + Math.PI) * cr - 30, -70 + Math.sin(r + Math.PI) * cr],
  };
};

/** washing dishes at a sink: scrub cycle */
export const scrubPose = (t: number): Pose => {
  const k = Math.sin(t * 0.35);
  return { hip: [0, -HIP_H], lean: 18, head: 26, hN: [70 + k * 16, 40 + Math.abs(k) * 6], hF: [58 - k * 10, 50], elbow: 1, fN: [18, 0], fF: [-18, 0] };
};

/** sitting slumped asleep (bus seat height `seat`) */
export const sleepSit = (seat: number, t: number): Pose => {
  const b = Math.sin(t * 0.06) * 2;
  return { ...POSES.sit(seat), lean: -6, head: 58 + b, hN: [30, AR - 30], hF: [20, AR - 26] };
};

/** carrying something overhead up a slope (stairs): pose with arms up and walk legs bent by the slope */
export const carryUp = (phase: number, slope: number): Pose => {
  const p = walk(phase, 0.75);
  const fy = (q: [number, number]): [number, number] => [q[0], q[1] - q[0] * slope];
  return { ...p, lean: 18, head: -6, hN: [40, -AR + 50], hF: [26, -AR + 56], elbow: -1, fN: fy(p.fN), fF: fy(p.fF) };
};

export const sitFloor = (): Pose => ({ hip: [0, -18], lean: -8, head: 34, hN: [70, 60], hF: [56, 70], elbow: 1, fN: [150, 0], fF: [130, -40] });
export const lookDown = (p: Pose, k = 1): Pose => ({ ...p, head: p.head + 24 * k });
export { POSES, EMOTE, mixPose, walk, HIP_H, AR };
