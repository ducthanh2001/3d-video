// S3 MARATHON (270-390): a road at dawn, both at a start line. MOTIVATION sprints off flat out (276), turns and runs backwards
// taunting "SEE YOU AT THE FINISH!" (290-330), his legs give out and he crashes onto his back (332-342). The camera pulls
// back (335-360): a big roadside sign MARATHON 42 KM, and he lies panting beside the KM 1 post. DISCIPLINE jogs past him at
// a steady pace (passes ~375). 384-390 the camera settles on the KM 1 post = the match cut into S4 (a shovel handle).
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { BONE, Pose, RUN_STRIDE, mixPose, run } from "../../kit/hero";
import { BEAT, COND, RED, WHITE, mix, sm } from "./tl";
import { Breath, FigS, LOOK_D, LOOK_M, Neon, Sweat, headW, kp } from "./fig";
import { Bubble, Label } from "./hud";

const S = 1.7, AR = BONE.uArm + BONE.fArm;
// ---------------------------------------------------------------- MOTIVATION's path (world x of the root)
const vM = (t: number) => {
  if (t < BEAT.go) return 0;
  if (t < BEAT.go + 9) return 44 * ease.inOut((t - BEAT.go) / 9);
  if (t < BEAT.turn) return 44;
  if (t < BEAT.turn + 8) return lerp(44, 24, ease.inOut((t - BEAT.turn) / 8));
  if (t < 326) return 24;
  if (t < BEAT.mDown) return 24 * (1 - ease.out((t - 326) / (BEAT.mDown - 326)));
  return 0;
};
const XM: number[] = (() => { const a: number[] = []; let x = 0; for (let f = 0; f <= 400; f++) { a[f] = x; if (f >= 270) x += vM(f + 0.5); } return a; })();
export const xM = (t: number) => { const f = Math.floor(clamp(t, 0, 399)), k = t - f; return lerp(XM[f], XM[f + 1], k); };
const X_END = XM[399];
const KM1_X = Math.round(X_END + 170), SIGN_X = KM1_X + 700;
// ---------------------------------------------------------------- DISCIPLINE's path: a steady jog from 280
const D_X0 = -300, D_V = 19.5;
export const xD = (t: number) => D_X0 + D_V * Math.max(0, t - 280) * (t < 286 ? (t - 280) / 12 : 1) - (t >= 286 ? D_V * 3 : 0);

const jog = (phase: number): Pose => {
  const p = run(phase), k = 0.62;
  return { ...p, hip: [p.hip[0], lerp(-188, p.hip[1], 0.55)], lean: 9, head: -2, fN: [p.fN[0] * k, p.fN[1] * 0.55], fF: [p.fF[0] * k, p.fF[1] * 0.55] };
};
const SET: Pose = { hip: [-20, -150], lean: 46, head: -24, hN: [34, 96], hF: [-30, 90], fN: [60, 0], fF: [-80, -8], elbow: 1 };
const READY_D: Pose = { hip: [0, -186], lean: 6, head: -4, hN: [30, 120], hF: [-10, 126], fN: [30, 0], fF: [-40, 0], elbow: 1 };
const SIT_FALL: Pose = { hip: [10, -60], lean: -34, head: 20, hN: [-70, 70], hF: [-56, 80], fN: [150, -30], fF: [120, -10], elbow: 1 };
const supineBack = (t: number): Pose => {
  const b = Math.sin(t * 0.55);
  return { hip: [0, -17], lean: -87 + b * 2.4, head: 10 + b * 3, hN: [52, -10 - b * 6], hF: [-112, 16], fN: [120, 0], fF: [150, 0], elbow: 1 };
};

const mFig = (t: number): FigS => {
  const x = xM(t);
  let pose: Pose, face = 1, sx = 1;
  const dist = x;
  if (t < BEAT.go) pose = SET;
  else if (t < BEAT.go + 5) pose = mixPose(SET, run(0.15), ease.out((t - BEAT.go) / 5));
  else if (t < BEAT.turn) { pose = run(0.15 + dist / (2 * RUN_STRIDE * S)); pose = { ...pose, lean: 24 }; }
  else {
    // turn round (a quick spin: sx 1 -> -1) and run backwards, pointing back at D
    const k = clamp((t - BEAT.turn) / 7);
    face = k < 0.5 ? 1 : -1; sx = Math.abs(Math.cos(Math.PI * k));
    const back = run(0.15 - (dist - xM(BEAT.turn)) / (2 * RUN_STRIDE * S * 0.8));
    const bk: Pose = { ...back, lean: -4, head: -6, fN: [back.fN[0] * 0.8, back.fN[1] * 0.7], fF: [back.fF[0] * 0.8, back.fF[1] * 0.7], hN: [AR - 16, -26 + Math.sin(t * 0.8) * 6] };
    if (t < BEAT.turn + 7) pose = mixPose(run(0.15 + dist / (2 * RUN_STRIDE * S)), bk, ease.inOut(k));
    else if (t < 326) pose = bk;
    else if (t < BEAT.mFall) pose = mixPose(bk, { ...bk, lean: -12, hN: [60, 40], head: 8 }, ease.inOut((t - 326) / (BEAT.mFall - 326)));
    else if (t < 337) pose = mixPose(bk, SIT_FALL, ease.in((t - BEAT.mFall) / 5));
    else if (t < 342) pose = mixPose(SIT_FALL, supineBack(t), ease.out((t - 337) / 5));
    else pose = supineBack(t);
  }
  const bounce = t >= 341 && t < 347 ? -10 * Math.sin(Math.PI * (t - 341) / 6) : 0;
  return { st: { x, y: bounce, s: S, face, sx }, pose: kp(pose) };
};
const dFig = (t: number): FigS => {
  const x = xD(t);
  if (t < 280) return { st: { x, y: 0, s: S, face: 1 }, pose: kp(READY_D) };
  const ph = (x - D_X0) / (2 * RUN_STRIDE * 0.62 * S);
  const p = jog(ph);
  return { st: { x, y: 0, s: S, face: 1 }, pose: kp(t < 286 ? mixPose(READY_D, p, ease.inOut((t - 280) / 6)) : p) };
};

// ---------------------------------------------------------------- camera (world -> screen: (w - c) * z + [540, 1150])
type Cam = { x: number; y: number; z: number };
const smX = (t: number) => { let s = 0; for (let k = 0; k < 6; k++) s += xM(t - k * 2); return s / 6; };
export const camS3 = (t: number): Cam => {
  const start: Cam = { x: -120, y: -260, z: 1.0 };
  const follow: Cam = { x: smX(t) + 140, y: -260, z: 1.0 };
  const wide: Cam = { x: KM1_X + 290, y: -540, z: 0.5 };
  const post: Cam = { x: KM1_X, y: -110, z: 0.92 };
  if (t < BEAT.go) return start;
  if (t < BEAT.go + 12) { const k = ease.inOut((t - BEAT.go) / 12); return { x: lerp(start.x, follow.x, k), y: -260, z: 1 }; }
  const atPull: Cam = { x: Math.min(smX(Math.min(t, BEAT.pull)) + 140, X_END + 140), y: -260, z: 1 };
  if (t < BEAT.pull) return atPull;
  if (t < 362) { const k = ease.inOut((t - BEAT.pull) / 27); return { x: lerp(atPull.x, wide.x, k), y: lerp(atPull.y, wide.y, k), z: lerp(1, wide.z, ease.out((t - BEAT.pull) / 27)) }; }
  if (t < 376) return wide;
  const k = ease.inOut(clamp((t - 376) / 13));
  return { x: lerp(wide.x, post.x, k), y: lerp(wide.y, post.y, k), z: lerp(wide.z, post.z, k) };
};
const C0: V = [540, 1150];
export const toS3 = (c: Cam, w: V): V => [(w[0] - c.x) * c.z + C0[0], (w[1] - c.y) * c.z + C0[1]];

// ---------------------------------------------------------------- the world
export const RoadDefs: React.FC = () => (
  <>
    <linearGradient id="s3-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#07090f" /><stop offset="55%" stopColor="#1b2130" /><stop offset="85%" stopColor="#4a4f5c" /><stop offset="100%" stopColor="#8c8a86" /></linearGradient>
    <radialGradient id="s3-dawn" cx="0.5" cy="1" r="0.6"><stop offset="0%" stopColor="#f2e8d6" stopOpacity={0.55} /><stop offset="100%" stopColor="#f2e8d6" stopOpacity={0} /></radialGradient>
  </>
);
const Road: React.FC<{ t: number; c: Cam }> = ({ t, c }) => {
  const out: React.ReactNode[] = [];
  const layer = (d: number) => `translate(${C0[0]} ${C0[1]}) scale(${c.z}) translate(${-c.x * d} ${-c.y})`;
  // sky (screen fixed) + dawn glow
  out.push(<rect key="sky" x={0} y={0} width={1080} height={1920} fill="url(#s3-sky)" />);
  const hy = toS3(c, [0, -330])[1];
  out.push(<ellipse key="dg" cx={760} cy={hy} rx={900} ry={420} fill="url(#s3-dawn)" />);
  // skyline far (parallax 0.25), hills (0.5)
  const sk: React.ReactNode[] = [];
  for (let k = -12; k < 40; k++) { const x = k * 150, h = 120 + 260 * hash(k * 2.3); sk.push(<rect key={k} x={x} y={-330 - h} width={110 + 40 * hash(k)} height={h} fill="#10131b" />); }
  out.push(<g key="sk" transform={layer(0.25)}>{sk}{Array.from({ length: 50 }, (_, k) => <rect key={`wl${k}`} x={-1800 + k * 117} y={-330 - 90 * hash(k * 9.1)} width={8} height={10} fill="#e8e0c8" opacity={0.25 * (1 - sm(320, 380, t))} />)}</g>);
  const hl = Array.from({ length: 60 }, (_, k) => { const x = -3000 + k * 140; return `${k ? "L" : "M"}${x} ${-330 + 40 - 70 * (0.5 + 0.5 * Math.sin(x / 700)) - 30 * Math.sin(x / 230)}`; }).join(" ");
  out.push(<path key="hills" transform={layer(0.5)} d={`${hl} L5400 400 L-3000 400 Z`} fill="#0b0d12" />);
  // the road and the roadside (parallax 1)
  const w = (k: number) => k;
  out.push(<g key="road" transform={layer(1)}>
    <rect x={-3000} y={-330} width={9000} height={290} fill="#0e1015" />
    {/* roadside lamp posts (off at dawn) */}
    {Array.from({ length: 14 }, (_, k) => { const x = -1500 + k * 600; return <g key={k}><rect x={x} y={-820} width={14} height={790} fill="#1c1f27" /><path d={`M${x + 7} -820 q40 -30 110 -10`} stroke="#1c1f27" strokeWidth={10} fill="none" /><rect x={x + 100} y={-826} width={44} height={14} rx={6} fill="#2a2e38" /></g>; })}
    <rect x={-3000} y={-40} width={9000} height={330} fill="#1a1c22" />
    <rect x={-3000} y={-46} width={9000} height={10} fill="#3a3d46" />
    {Array.from({ length: 40 }, (_, k) => <rect key={k} x={-2000 + k * 220} y={112} width={120} height={10} fill="#c9ccd2" opacity={0.55} />)}
    <rect x={-3000} y={280} width={9000} height={14} fill="#4a4d55" />
    <rect x={-3000} y={294} width={9000} height={900} fill="#0c0d10" />
    {/* the start line + a bare start gantry */}
    <path d={`M${w(70)} -40 L${w(150)} 280 L${w(180)} 280 L${w(94)} -40 Z`} fill="#e8e8e4" opacity={0.45} />
    <rect x={-60} y={-900} width={18} height={860} fill="#2a2e38" /><rect x={250} y={-900} width={18} height={860} fill="#2a2e38" />
    <rect x={-70} y={-930} width={350} height={44} fill="#1c1f27" stroke="#3a3f4b" strokeWidth={3} />
    {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={-20 + i * 70} cy={-908} r={9} fill={t < BEAT.go ? "#555a66" : "#e8ecf3"} opacity={t < BEAT.go ? 1 : 0.9} />)}
  </g>);
  // the sign + the KM 1 post
  out.push(<g key="sign" transform={layer(1)}>
    <rect x={SIGN_X - 300} y={-700} width={22} height={660} fill="#2a2e38" /><rect x={SIGN_X + 280} y={-700} width={22} height={660} fill="#2a2e38" />
    <rect x={SIGN_X - 360} y={-1140} width={720} height={440} rx={14} fill="#f2f1ec" stroke="#0b0b0d" strokeWidth={10} />
    <rect x={SIGN_X - 340} y={-1120} width={680} height={400} rx={8} fill="none" stroke="#1a1b20" strokeWidth={4} />
    <text x={SIGN_X} y={-960} textAnchor="middle" fontFamily={COND} fontSize={150} letterSpacing={4} fill="#121318">MARATHON</text>
    <text x={SIGN_X} y={-760} textAnchor="middle" fontFamily={COND} fontSize={200} letterSpacing={6} fill="#121318">42 KM</text>
    <g>
      <rect x={KM1_X - 26} y={-230} width={52} height={230} fill="#e8e8e4" stroke="#0b0b0d" strokeWidth={5} />
      <rect x={KM1_X - 62} y={-330} width={124} height={110} rx={8} fill="#f4f3ee" stroke="#0b0b0d" strokeWidth={6} />
      <text x={KM1_X} y={-292} textAnchor="middle" fontFamily={COND} fontSize={40} fill={RED}>KM</text>
      <text x={KM1_X} y={-232} textAnchor="middle" fontFamily={COND} fontSize={64} fill={RED}>1</text>
    </g>
  </g>);
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- the scene
const LINE = { a: BEAT.turn, b: 330, s: "SEE YOU AT THE FINISH!" };
export const S3: React.FC<{ t: number }> = ({ t }) => {
  const c = camS3(t);
  const M = mFig(t), D = dFig(t);
  const tf = `translate(${C0[0]} ${C0[1]}) scale(${c.z}) translate(${-c.x} ${-c.y})`;
  const sprint = t >= BEAT.go && t < 300 ? clamp(vM(t) / 44) : 0;
  const sc = (w: V) => toS3(c, w);
  const smH = (fn: (q: number) => FigS) => { let x = 0, y = 0; for (let k = 0; k < 5; k++) { const h = headW(fn(t - k)); x += h[0]; y += h[1]; } return sc([x / 5, y / 5]); };
  const mh = smH(mFig), dh = smH(dFig);
  const down = sm(BEAT.mFall, BEAT.mDown, t);
  const imp = t >= 341 && t < 356 ? Math.exp(-(t - 341) / 4) : 0;
  return (
    <g>
      <Road t={t} c={c} />
      <g transform={tf}>
        {/* shadows */}
        <ellipse cx={xD(t)} cy={6} rx={110} ry={14} fill="#000" opacity={0.5} />
        <ellipse cx={xM(t)} cy={6} rx={130} ry={14} fill="#000" opacity={0.5} />
        {sprint > 0.2 && [1.2, 2.4].map((g, i) => <Neon key={i} f={mFig(t - g)} look={LOOK_M} t={t} ghost={0.18 * sprint * (1 - i * 0.4)} />)}
        {sprint > 0.2 && Array.from({ length: 6 }, (_, i) => { const y = -60 - hash(i * 3.1) * 520, L = 120 + 160 * hash(i * 7.7); const x = xM(t) - 140 - hash(i + Math.floor(t / 3)) * 80; return <path key={`sl${i}`} d={`M${x} ${y} L${x - L} ${y}`} stroke="#cfd6e2" strokeWidth={5} strokeLinecap="round" opacity={0.45 * sprint} />; })}
        {t >= BEAT.go && t < 300 && Array.from({ length: 8 }, (_, i) => { const e = BEAT.go + i * 2.4, u = t - e; if (u < 0 || u > 16) return null; return <circle key={`du${i}`} cx={xM(e) - 30 - u * 4} cy={-10 - u * 2.5} r={10 + u * 2.2} fill="#9aa0aa" opacity={0.3 * (1 - u / 16)} />; })}
        <Neon f={D} look={LOOK_D} t={t} />
        <Neon f={M} look={LOOK_M} t={t} wind={sprint * 1.2} dim={down * 0.5} />
        <Sweat t={t} headAt={(e) => headW(mFig(e))} k={(e) => (e > 315 ? 1 : 0)} every={5} seed={31} s={1.7} floor={0} />
        {t > 342 && <Breath t={t} at={headW(M)} dir={-1} k={1} period={11} s={1.7} />}
        {imp > 0.02 && <ellipse cx={X_END} cy={0} rx={300 * (1.4 - imp * 0.4)} ry={26} fill="none" stroke={RED} strokeWidth={6} opacity={0.7 * imp} />}
      </g>
      <Label at={[mh[0], mh[1] - 56 * c.z * 1.3]} text="MOTIVATION" col="#b9bfca" fs={44 * lerp(0.8, 1, c.z)} />
      <Label at={[dh[0], dh[1] - 56 * c.z * 1.3]} text="DISCIPLINE" col={WHITE} fs={44 * lerp(0.8, 1, c.z)} a={dh[0] > -100 && dh[0] < 1180 ? 1 : 0} />
      <Bubble l={LINE} t={t} head={[mh[0], mh[1] - 90]} minY={330} fs={58} />
      {void mix}
    </g>
  );
};
