// V2 "Those who say it can't be done / shouldn't interrupt those doing it.": a man in a harness pulls a real box truck on a
// rope, step by step. A grey man stands in the way with a red "Can't be done." bubble; he does not move, so the bumper creeps up
// to his back; on the flip it nudges him, he stumbles and hops out of the way and sits down, the bubble falls and pops, and the
// truck rolls on to the gold tape at 20 m. The camera keeps the puller in place (the painted metre lines scroll).
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { Hero, POSES, Pose, STRIDE, mixPose, walk } from "../../kit/hero";
import { Glow } from "../../kit/fx";
import { stepped } from "../../kit/motion";
import { BOLD, BOLD_GREY, GOLD, RED, SANS } from "../samehours/StyleFrames";
import { BEAT, FLIP } from "./events";
import { INK, JJ, Num, Sweat, Tag } from "./common";

const G = 1420, M = 214, PX = 170, TX = 500, WR = 96;
const E0 = 0.31, E1 = 0.62;
// distance pulled (m) and the walk phase, integrated once
const TAB = (() => {
  const vmax = 2.0 / 35, out: { d: number; ph: number }[] = [];
  let d = 17.4, ph = 0;
  for (let i = 0; i <= 140 * 4; i++) {
    const t = i / 4;
    if (t <= FLIP) { const nd = 17.4 + 0.15 * stepped(t / BEAT); ph += ((nd - d) * M) / (2 * STRIDE * E0); d = nd; }
    else { const v = t < 118 ? vmax * ease.inOut((t - FLIP) / 14) : vmax * (1 - ease.inOut((t - 118) / 14)); const e = lerp(E0, E1, ease.inOut((t - FLIP) / 10)); d += v / 4; ph += (v / 4) * M / (2 * STRIDE * e); }
    out.push({ d, ph });
  }
  return out;
})();
const at = (t: number) => TAB[clamp(Math.round(t * 4), 0, TAB.length - 1)];
const sx = (m: number, d: number) => PX - (m - d) * M;
const MD = 18 - (TX - 22 - PX) / M; // where the doubter stands (m)
const MF = 20 + 90 / M; // the tape (at the puller's chest when he has pulled 20 m)

const pullPose = (ph: number, e: number, t: number): Pose => {
  const w = walk(ph, e), b = Math.sin(t * 0.33) * 2;
  return { hip: [-22, -148 + b], lean: 40 + b, head: -16, hN: [24, 46], hF: [16, 54], fN: [w.fN[0] - 66, w.fN[1] * 2.6], fF: [w.fF[0] - 66, w.fF[1] * 2.6], elbow: 1 };
};

/** a box truck facing left: cab + the front of the box (the rest runs off the right edge); x = front of the bumper */
const Truck: React.FC<{ x: number; g: number; ang: number }> = ({ x, g, ang }) => (
  <g>
    {/* box */}
    <rect x={x + 436} y={g - 214} width={1300} height={44} fill="#26262c" stroke={INK} strokeWidth={3} />
    <rect x={x + 440} y={g - 762} width={1300} height={552} fill="url(#sg-box)" stroke={INK} strokeWidth={4} />
    {Array.from({ length: 18 }, (_, i) => <line key={i} x1={x + 470 + i * 72} y1={g - 752} x2={x + 470 + i * 72} y2={g - 220} stroke="#8e9096" strokeWidth={3} />)}
    <rect x={x + 440} y={g - 762} width={1300} height={18} fill="#e6e7ea" stroke={INK} strokeWidth={3} />
    <rect x={x + 440} y={g - 238} width={1300} height={24} fill="#7a7c84" stroke={INK} strokeWidth={3} />
    {/* cab */}
    <path d={`M${x + 14} ${g - 112} L${x + 14} ${g - 330} Q${x + 16} ${g - 352} ${x + 30} ${g - 364} L${x + 78} ${g - 560} Q${x + 86} ${g - 578} ${x + 108} ${g - 578} L${x + 424} ${g - 578} L${x + 424} ${g - 112} Z`} fill="url(#sg-cab)" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <path d={`M${x + 34} ${g - 372} L${x + 80} ${g - 552} L${x + 100} ${g - 552} L${x + 100} ${g - 372} Z`} fill="#2a2e34" stroke={INK} strokeWidth={3} />
    <rect x={x + 112} y={g - 556} width={210} height={404} rx={8} fill="none" stroke="#55575e" strokeWidth={3} />
    <path d={`M${x + 122} ${g - 540} L${x + 306} ${g - 540} L${x + 306} ${g - 386} L${x + 122} ${g - 386} Z`} fill="#24282e" stroke={INK} strokeWidth={3} />
    <path d={`M${x + 140} ${g - 530} L${x + 190} ${g - 530} L${x + 140} ${g - 450} Z`} fill="#fff" opacity={0.12} />
    <rect x={x + 276} y={g - 368} width={30} height={10} rx={4} fill="#3a3a42" />
    <line x1={x + 112} y1={g - 470} x2={x + 66} y2={g - 470} stroke="#2a2a30" strokeWidth={6} />
    <rect x={x + 48} y={g - 526} width={22} height={86} rx={5} fill="#2a2a30" stroke={INK} strokeWidth={2} />
    {Array.from({ length: 9 }, (_, i) => <line key={i} x1={x + 15} y1={g - 320 + i * 22} x2={x + 26} y2={g - 320 + i * 22} stroke="#2a2a30" strokeWidth={5} />)}
    <rect x={x + 12} y={g - 300} width={16} height={38} rx={3} fill="#efe9cc" stroke={INK} strokeWidth={2} />
    <rect x={x + 150} y={g - 150} width={150} height={14} fill="#3a3a42" stroke={INK} strokeWidth={2} />
    <rect x={x + 318} y={g - 206} width={100} height={78} rx={18} fill="#8a8c94" stroke={INK} strokeWidth={3} />
    <line x1={x + 330} y1={g - 196} x2={x + 410} y2={g - 196} stroke="#c8cad0" strokeWidth={3} />
    {/* bumper + tow hook */}
    <rect x={x} y={g - 162} width={40} height={64} rx={4} fill="#3a3a42" stroke={INK} strokeWidth={3} />
    <circle cx={x - 2} cy={g - 128} r={10} fill="none" stroke="#9ea2aa" strokeWidth={6} />
    {/* wheel */}
    <path d={`M${x + 76} ${g - 100} A114 114 0 0 1 ${x + 304} ${g - 100} Z`} fill="#0e0e10" />
    <g transform={`translate(${x + 190} ${g - WR})`}>
      <circle r={WR} fill="#141416" stroke={INK} strokeWidth={3} />
      <circle r={WR - 14} fill="none" stroke="#24242a" strokeWidth={4} />
      <circle r={52} fill="#8a8e96" stroke={INK} strokeWidth={3} />
      <g transform={`rotate(${ang})`}>{Array.from({ length: 8 }, (_, i) => <circle key={i} cx={34 * Math.cos((i * Math.PI) / 4)} cy={34 * Math.sin((i * Math.PI) / 4)} r={5} fill="#3a3c42" />)}<line x1={-52} y1={0} x2={52} y2={0} stroke="#6a6e76" strokeWidth={3} /></g>
      <circle r={16} fill="#5a5e66" stroke={INK} strokeWidth={2} />
    </g>
  </g>
);

const SpeechRed: React.FC<{ p: V; tail: V; k: number; rot: number; op: number }> = ({ p, tail, k, rot, op }) => (
  <g opacity={op} transform={`translate(${p[0]} ${p[1]}) rotate(${rot}) scale(${k})`}>
    <path d={`M-40 30 L${tail[0] - p[0]} ${tail[1] - p[1]} L0 30 Z`} fill={RED} stroke="#000" strokeWidth={3} strokeLinejoin="round" />
    <rect x={-150} y={-40} width={300} height={76} rx={36} fill={RED} stroke="#000" strokeWidth={4} />
    <text x={0} y={12} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={40} fill="#fff">Can't be done.</text>
  </g>
);

export const TruckScene: React.FC<{ t: number; you?: boolean }> = ({ t, you }) => {
  const { d, ph } = at(t);
  const e = t < FLIP ? E0 : lerp(E0, E1, ease.inOut((t - FLIP) / 10));
  const pose = pullPose(ph, e, t);
  const jp = JJ(PX, G, pose, true, 1);
  const shake = t > FLIP + 1 && t < FLIP + 10 ? Math.sin(t * 2.7) * 8 * (1 - (t - FLIP - 1) / 9) : 0;
  // harness ring at the back of the belt
  const bx = jp.sh[0] - jp.hip[0], by = jp.sh[1] - jp.hip[1], bl = Math.hypot(bx, by), up: V = [bx / bl, by / bl], back: V = [-up[1], up[0]];
  const belt = (u: number, o = 0): V => [jp.hip[0] + bx * u + back[0] * o, jp.hip[1] + by * u + back[1] * o];
  const ring = belt(0.14, 20), hook: V = [TX - 2, G - 128];
  const ang = (d * M * 180) / (Math.PI * WR) * -1;
  // ---- the doubter
  const beatPh = (((t / BEAT) % 1) + 1) % 1, pointing = t < FLIP && beatPh < 0.5;
  const crossed: Pose = { hip: [0, -188], lean: -4, head: -8, hN: [34, 46], hF: [44, 38], fN: [18, 0], fF: [-16, 0], elbow: -1 };
  const point: Pose = { hip: [0, -188], lean: 4, head: -6, hN: [136, -6], hF: [40, 46], fN: [22, 0], fF: [-18, 0], elbow: 1 };
  const STUMBLE: Pose = { hip: [6, -178], lean: 36, head: -24, hN: [70, -96], hF: [-30, -110], fN: [56, -6], fF: [-60, -24], elbow: -1 };
  const SITF: Pose = { hip: [0, -12], lean: -16, head: you ? -26 : 12, hN: [-54, 118], hF: [-40, 122], fN: [150, -4], fF: [136, -2], elbow: 1 };
  let dx = sx(MD, d), dy = G - 24, ds = 0.94, dPose: Pose = mixPose(crossed, point, ease.inOut(clamp(Math.sin(beatPh * Math.PI) * 2 - 0.3)));
  if (!pointing && t < FLIP) dPose = crossed;
  const front = t >= 84;
  if (t >= FLIP) {
    const x76 = sx(MD, at(FLIP).d), xl = x76 - 110 + (at(t).d - at(92).d) * M;
    if (t < 80) { dx = x76 - 14 * ((t - FLIP) / 4); dPose = mixPose(crossed, STUMBLE, ease.out((t - FLIP) / 4)); }
    else if (t < 92) { const u = (t - 80) / 12; dx = lerp(x76 - 14, x76 - 110, u); dy = lerp(G - 24, G + 150, ease.inOut(u)) - Math.sin(u * Math.PI) * 70; ds = lerp(0.94, 1.02, u); dPose = u < 0.6 ? mixPose(STUMBLE, POSES.tuck(), u / 0.6) : mixPose(POSES.tuck(), SITF, (u - 0.6) / 0.4); }
    else { dx = xl; dy = G + 150; ds = 1.02; dPose = { ...SITF, head: SITF.head + Math.sin(t * 0.2) * 4 }; }
  }
  const jd = JJ(dx, dy, dPose, true, ds);
  const doubter = <Hero x={dx} y={dy} s={ds} look={BOLD_GREY} flip pose={dPose} shadow={0.25} />;
  // bubble: bounces on the beat, falls and pops after the nudge
  const bounce = t < FLIP ? 1 + 0.07 * Math.max(0, Math.cos(beatPh * Math.PI * 2)) : 1;
  const fall = t >= FLIP ? t - FLIP : 0, popAt = 11;
  const bp: V = t < FLIP ? [jd.head[0] + 10, jd.head[1] - 140] : [sx(MD, at(FLIP).d) + 10 - fall * 4, JJ(sx(MD, at(FLIP).d), G - 24, crossed, true, 0.94).head[1] - 140 + 0.9 * fall * fall];
  const bp0: V = [sx(MD, at(FLIP).d) + 10, JJ(sx(MD, at(FLIP).d), G - 24, crossed, true, 0.94).head[1] - 140];
  // ---- finish tape
  const fxp = sx(MF, d), broke = d >= 20;
  const farTop: V = [fxp + 22, G - 300], nearTop: V = [fxp - 22, G - 214];
  const shown = Math.min(d, 20);
  return (
    <g transform={`translate(${shake} 0)`}>
      {/* far warehouses (slow parallax) */}
      {Array.from({ length: 7 }, (_, i) => { const x = ((i * 300 + d * M * 0.25) % 2100) - 500; return <rect key={i} x={x} y={G - 420 - (i % 3) * 60} width={240} height={380 + (i % 3) * 60} fill="#111115" stroke="#1a1a20" strokeWidth={2} />; })}
      {/* the road */}
      <rect x={-200} y={G - 50} width={1500} height={196} fill="#1e1e23" />
      <rect x={-200} y={G - 52} width={1500} height={4} fill="#3a3a42" />
      <rect x={-200} y={G + 146} width={1500} height={8} fill="#3a3a42" />
      <rect x={-200} y={G + 154} width={1500} height={700} fill="#0c0c0f" />
      {Array.from({ length: 12 }, (_, i) => { const m = 13 + i; if (m >= 20 || m < 15) return null; const x = sx(m + 90 / M, d); return <g key={m}><line x1={x + 22} y1={G - 46} x2={x - 30} y2={G + 142} stroke="#d8d8dc" strokeWidth={5} opacity={0.5} /><text x={x - 40} y={G + 134} textAnchor="end" fontFamily={SANS} fontWeight={800} fontSize={26} fill="#8a8a92">{m} m</text></g>; })}
      <line x1={fxp + 22} y1={G - 46} x2={fxp - 30} y2={G + 142} stroke={GOLD} strokeWidth={9} />
      <text x={fxp - 40} y={G + 134} textAnchor="end" fontFamily={SANS} fontWeight={800} fontSize={30} fill={GOLD}>20 m</text>
      {/* far post */}
      <rect x={farTop[0] - 6} y={farTop[1]} width={12} height={G - 40 - farTop[1]} fill="#5a5a62" stroke={INK} strokeWidth={2} />
      {!front && doubter}
      <Truck x={TX} g={G} ang={ang} />
      {/* rope (taut) */}
      <line x1={ring[0]} y1={ring[1]} x2={hook[0]} y2={hook[1]} stroke={INK} strokeWidth={12} strokeLinecap="round" />
      <line x1={ring[0]} y1={ring[1]} x2={hook[0]} y2={hook[1]} stroke="#cdbf9a" strokeWidth={7} strokeLinecap="round" />
      <line x1={ring[0]} y1={ring[1]} x2={hook[0]} y2={hook[1]} stroke="#7a6e52" strokeWidth={2} strokeDasharray="6 8" />
      <Hero x={PX} y={G} s={1} look={BOLD} flip pose={pose} />
      {/* harness: belt + shoulder straps */}
      <line x1={belt(0.1, -20)[0]} y1={belt(0.1, -20)[1]} x2={belt(0.14, 22)[0]} y2={belt(0.14, 22)[1]} stroke="#2a2a30" strokeWidth={14} strokeLinecap="round" />
      <line x1={belt(0.14, 4)[0]} y1={belt(0.14, 4)[1]} x2={belt(0.92, 6)[0]} y2={belt(0.92, 6)[1]} stroke="#2a2a30" strokeWidth={8} strokeLinecap="round" />
      <circle cx={ring[0]} cy={ring[1]} r={8} fill="none" stroke="#9ea2aa" strokeWidth={4} />
      <Sweat t={t} head={jp.head} dir={1} every={8} seed={3} />
      {/* near post + tape */}
      <rect x={nearTop[0] - 7} y={nearTop[1]} width={14} height={G + 110 - nearTop[1]} fill="#6a6a72" stroke={INK} strokeWidth={2} />
      {!broke ? <line x1={farTop[0]} y1={farTop[1] + 8} x2={nearTop[0]} y2={nearTop[1] + 8} stroke={GOLD} strokeWidth={7} />
        : <g><path d={`M${farTop[0]} ${farTop[1] + 8} q-10 60 -4 120`} fill="none" stroke={GOLD} strokeWidth={7} /><path d={`M${nearTop[0]} ${nearTop[1] + 8} q12 50 6 110`} fill="none" stroke={GOLD} strokeWidth={7} /></g>}
      {broke && <Glow at={[jp.sh[0], jp.sh[1]]} r={260} color={GOLD} a={0.35} />}
      {front && doubter}
      {t < FLIP + popAt && <SpeechRed p={bp} tail={t < FLIP ? [jd.head[0] - 6, jd.head[1] - 50] : [bp[0] + 20, bp[1] + 70]} k={bounce} rot={fall * 7} op={1} />}
      {t >= FLIP + popAt && t < FLIP + popAt + 8 && (() => { const u = (t - FLIP - popAt) / 8, c: V = [bp0[0] - 11 * 4 - 10, bp0[1] + 0.9 * popAt * popAt]; return <g opacity={1 - u}>{Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2, r0 = 30 + 70 * u; return <line key={i} x1={c[0] + Math.cos(a) * r0} y1={c[1] + Math.sin(a) * r0 * 0.6} x2={c[0] + Math.cos(a) * (r0 + 26)} y2={c[1] + Math.sin(a) * (r0 + 26) * 0.6} stroke={RED} strokeWidth={6} strokeLinecap="round" />; })}</g>; })()}
      {you && <Tag x={jp.head[0]} y={jp.head[1] - 70} s="YOU" size={52} c={broke ? GOLD : "#f2f2f2"} />}
      {you && <text x={fxp + 100} y={G + 190} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={40} letterSpacing={4} fill={GOLD} stroke="#000" strokeWidth={7} paintOrder="stroke">FINISH</text>}
      {!you && <Num x={250} y={790} s={`${shown.toFixed(1)} m`} c={broke ? GOLD : "#f2f2f2"} size={broke ? 100 : 88} pop={broke ? 1 + 0.2 * Math.max(0, 1 - (t - 118) / 8) : 1} />}
    </g>
  );
};
