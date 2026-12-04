// S4 THE DESERT WELL (390-840). The water stays HIDDEN until the cross-section at ~630: the camera stays at or above the
// ground and looks down into holes.
//   A 390-482  midday desert, high-angle ground plane. MOTIVATION digs hole 1 fast, throws the shovel (404) "NO WATER HERE."
//              (405-445), grabs it, runs; time-lapse 420-450: 10 shallow holes dotted across the sand. DISCIPLINE digs ONE
//              hole, deeper and deeper (DEPTH 0 -> 5 M), sinking until only the sand flying out shows. MOTIVATION at hole 10:
//              "STILL THE SAME HOLE? HA HA." (450-490).
//   B 478-552  looking down the shaft: stone courses, DISCIPLINE small at the bottom, buckets hauled up on a rope,
//              DEPTH 5 -> 25 M, DAY 1 -> 300 (day/night flicker); hard rock from 516: sparks, a chipped blade, sweat.
//              MOTIVATION at the rim under a beach umbrella, drinking. 528-552 the camera dives down the shaft.
//   C 549-600  the bottom, 29 M, near silence: one last strike (clink 560), stillness, the blade turns up damp dark sand
//              (574), a single drop glints (586). Heartbeat pulses. No shake.
//   D 600-840  DROP: smash cut outside. A column of water bursts from the well mouth, taller than the screen, slow motion,
//              DISCIPLINE carried up in it, gold sun + rainbow through the spray, the ONE mild shake (600-613), top line 2.
//              615-700 the camera pulls far back and drops into a cross-section: the aquifer under the whole desert, under
//              every one of the 10 shallow holes; "THE WATER WAS UNDER EVERY HOLE." 650-725; dashed "stopped here" lines.
//              705-790 the oasis: grass + palms; the camera comes back up to MOTIVATION, dusty, looking into his 1 m hole,
//              then up at the fountain. 790-830 he grabs his shovel "TOMORROW I START!", "WHICH ONE ARE YOU?" 800-830.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { POSES, Pose, mixPose, run } from "../../kit/hero";
import { EMOTE } from "../../kit/acting";
import { BEAT, DROP, GOLD, WATER, WATER_L, WHITE, bump, decay, mix, sm } from "./tl";
import { Breath, FigS, LOOK_D, LOOK_M, Neon, Sweat, headW, jointW, kp, locW } from "./fig";
import { ShovelW, SandThrows, digAt, holdShovel } from "./shovel";
import { BigLine, Bubble, Label, Meter } from "./hud";

// ================================================================ shared counters
export const depthAt = (t: number) => {
  if (t < 396) return 0;
  if (t < 452) return 0.9 * (t - 396) / 56;
  if (t < 482) return lerp(0.9, 5, ease.in((t - 452) / 30));
  if (t < 546) return lerp(5, 25, (t - 482) / 64);
  if (t < 560) return lerp(25, 29, ease.out((t - 546) / 14));
  return 29;
};
export const dayAt = (t: number) => (t < 482 ? 1 : Math.round(lerp(1, 300, ease.in(clamp((t - 482) / 64)))));
const fmtDepth = (d: number) => (d < 10 ? d.toFixed(1) : String(Math.floor(d)));
const pileShape = (c: V, w: number, h: number) => `M${c[0] - w} ${c[1]} Q${c[0] - w * 0.3} ${c[1] - h * 1.15} ${c[0]} ${c[1] - h} Q${c[0] + w * 0.4} ${c[1] - h * 1.1} ${c[0] + w} ${c[1]} Z`;

// ================================================================ A: the desert surface (high-angle ground plane)
const HZ = 690, G = 710;
const gp = (X: number, Z: number): V => [540 + X / Z, HZ + G / Z];
const S0 = 1.75;
type Hole = { X: number; Z: number; t0: number; t1: number };
export const HOLES: Hole[] = [
  { X: -300, Z: 1.1, t0: 392, t1: 404 },
  { X: -520, Z: 2.4, t0: 422, t1: 425 }, { X: 330, Z: 2.9, t0: 425.4, t1: 428.4 }, { X: -150, Z: 3.4, t0: 428.8, t1: 431.8 },
  { X: 560, Z: 4.0, t0: 432.2, t1: 435.2 }, { X: -720, Z: 4.6, t0: 435.6, t1: 438.6 }, { X: 120, Z: 5.2, t0: 439, t1: 442 },
  { X: -380, Z: 5.9, t0: 442.4, t1: 445.4 }, { X: 430, Z: 6.6, t0: 445.8, t1: 448.8 },
  { X: -110, Z: 1.62, t0: 449.2, t1: 452 },
];
const D_ROOT: V = gp(170, 1);
const D_HOLE: V = [D_ROOT[0] + 60, D_ROOT[1]];
const D_RX = 150, D_RY = 44;
const PX_M = 210 * S0; // px per metre at D's depth
const pileD = (t: number) => Math.min(150, 20 + depthAt(Math.min(t, 482)) * 26);

// --- DISCIPLINE (A)
const dPhaseA = (t: number) => (t < 392 ? 0.84 : t < 452 ? (t - 392) / 18 + 0.84 : (452 - 392) / 18 + 0.84 + (t - 452) / 9);
const dFigA = (t: number) => {
  const dig = digAt(dPhaseA(t), clamp((t - 420) / 60) * 0.6);
  const st = { x: D_ROOT[0], y: D_ROOT[1] + depthAt(t) * PX_M, s: S0, face: 1 };
  return { f: { st, pose: holdShovel(dig.pose, dig.grip, dig.tip) } as FigS, dig };
};
// --- MOTIVATION (A)
const mHoleAt = (t: number) => { let i = 0; for (let k = 1; k < HOLES.length; k++) if (t >= HOLES[k].t0 - 1) i = k; return i; };
const mRootOf = (h: Hole): V => { const c = gp(h.X, h.Z); return [c[0] - 100 / h.Z, c[1]]; };
const THROW_FLY: Pose = { hip: [0, -188], lean: -6, head: -16, hN: [60, -110], hF: [-40, 60], fN: [26, 0], fF: [-30, 0], elbow: 1 };
const ARMS_OUT: Pose = { hip: [0, -186], lean: 6, head: 10, hN: [86, 24], hF: [-60, 40], fN: [30, 0], fF: [-30, 0], elbow: 1 };
const GRAB: Pose = { hip: [-20, -120], lean: 62, head: 10, hN: [70, 116], hF: [40, 120], fN: [40, 0], fF: [-60, 0], elbow: 1 };
const LAUGH = (t: number): Pose => { const b = Math.abs(Math.sin(t * 0.55)); return { hip: [0, -186 + b * 3], lean: -6 + b * 8, head: -14 + b * 10, hN: [130, -14], hF: [-10, 40], fN: [26, 0], fF: [-28, 0], elbow: 1 }; };
type MA = { f: FigS; dig?: ReturnType<typeof digAt>; shovel: "hold" | "fly" | "ground" | "plant" | "carry"; ghost: number };
const mFigA = (t: number): MA => {
  const i = mHoleAt(t), h = HOLES[i], r = mRootOf(h), s = S0 / h.Z;
  const st = { x: r[0], y: r[1], s, face: 1 };
  if (i === 0) {
    if (t < 404) { const dig = digAt((t - 390) / 6.5 + 0.84, 0.2); return { f: { st, pose: holdShovel(dig.pose, dig.grip, dig.tip) }, dig, shovel: "hold", ghost: 0.5 }; }
    if (t < 410) return { f: { st, pose: kp(mixPose(POSES.stand(), THROW_FLY, ease.out((t - 404) / 4))) }, shovel: "fly", ghost: 0 };
    if (t < 413) return { f: { st, pose: kp(mixPose(THROW_FLY, ARMS_OUT, ease.inOut((t - 410) / 3))) }, shovel: "ground", ghost: 0 };
    if (t < 418) return { f: { st, pose: kp(mixPose(ARMS_OUT, GRAB, ease.inOut((t - 413) / 5))) }, shovel: "ground", ghost: 0 };
    // runs off toward hole 2
    const k = clamp((t - 418) / 4), to = mRootOf(HOLES[1]);
    const x = lerp(r[0], to[0], ease.in(k)), y = lerp(r[1], to[1], ease.in(k)), ss = lerp(s, S0 / HOLES[1].Z, k);
    return { f: { st: { x, y, s: ss, face: -1 }, pose: kp({ ...run(k * 1.2), lean: 26 }) }, shovel: "carry", ghost: 0.8 };
  }
  if (i < HOLES.length - 1) { const dig = digAt((t - h.t0) / 1.6, 0); return { f: { st, pose: holdShovel(dig.pose, dig.grip, dig.tip) }, dig, shovel: "hold", ghost: 1 }; }
  if (t < 452) { const dig = digAt((t - h.t0) / 1.4, 0); return { f: { st, pose: holdShovel(dig.pose, dig.grip, dig.tip) }, dig, shovel: "hold", ghost: 0.6 }; }
  // hole 10: leans on the planted shovel and laughs, pointing at DISCIPLINE
  const p = t < 458 ? mixPose(POSES.stand(), LAUGH(t), ease.inOut((t - 452) / 6)) : LAUGH(t);
  return { f: { st, pose: kp(p) }, shovel: "plant", ghost: 0 };
};
const holeDepth = (h: Hole, t: number) => (t < h.t0 ? 0 : sm(h.t0, h.t1, t));

export const S4Defs: React.FC = () => (
  <>
    <linearGradient id="s4-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0d0f14" /><stop offset="70%" stopColor="#2c2c2e" /><stop offset="100%" stopColor="#6c6458" /></linearGradient>
    <linearGradient id="s4-sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5e5548" /><stop offset="35%" stopColor="#3e382f" /><stop offset="100%" stopColor="#201d19" /></linearGradient>
    <radialGradient id="s4-hole" cx="0.5" cy="0.4" r="0.6"><stop offset="0%" stopColor="#050405" /><stop offset="100%" stopColor="#1a1612" /></radialGradient>
    <radialGradient id="s4-sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0%" stopColor="#ffffff" stopOpacity={0.9} /><stop offset="20%" stopColor="#f6f2e8" stopOpacity={0.45} /><stop offset="100%" stopColor="#f6f2e8" stopOpacity={0} /></radialGradient>
    <radialGradient id="s4-sunG" cx="0.5" cy="0.5" r="0.5"><stop offset="0%" stopColor="#fff4cf" stopOpacity={1} /><stop offset="18%" stopColor="#ffd970" stopOpacity={0.6} /><stop offset="100%" stopColor="#ffcf5a" stopOpacity={0} /></radialGradient>
    <linearGradient id="s4-aq" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#bfe6ff" /><stop offset="12%" stopColor="#5fb0ff" /><stop offset="100%" stopColor="#123a7a" /></linearGradient>
    <linearGradient id="s4-jet" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#4fa8ff" stopOpacity={0.25} /><stop offset="30%" stopColor="#a9dcff" stopOpacity={0.85} /><stop offset="50%" stopColor="#ffffff" stopOpacity={0.95} /><stop offset="70%" stopColor="#a9dcff" stopOpacity={0.85} /><stop offset="100%" stopColor="#4fa8ff" stopOpacity={0.25} /></linearGradient>
    <radialGradient id="s4-vig" cx="0.5" cy="0.55" r="0.7"><stop offset="55%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.85} /></radialGradient>
  </>
);

const Dunes: React.FC<{ t: number }> = ({ t }) => {
  const out: React.ReactNode[] = [];
  out.push(<rect key="sky" x={-100} y={-100} width={1280} height={HZ + 100} fill="url(#s4-sky)" />);
  out.push(<circle key="sun" cx={850} cy={480} r={230} fill="url(#s4-sun)" />);
  out.push(<circle key="sund" cx={850} cy={480} r={44} fill="#fbfaf6" />);
  const dune = (y0: number, amp: number, ph: number, c: string, k: string) => {
    const pts = Array.from({ length: 30 }, (_, i) => { const x = -100 + i * 45; return `${i ? "L" : "M"}${x} ${y0 - amp * (0.5 + 0.5 * Math.sin(x / 160 + ph)) - amp * 0.4 * Math.sin(x / 61 + ph * 2)}`; }).join(" ");
    return <path key={k} d={`${pts} L1250 ${HZ + 4} L-100 ${HZ + 4} Z`} fill={c} />;
  };
  out.push(dune(HZ - 10, 70, 0.3, "#3a352e", "d1"), dune(HZ, 40, 2.1, "#4a443a", "d2"));
  out.push(<rect key="g" x={-100} y={HZ} width={1280} height={1400} fill="url(#s4-sand)" />);
  for (let k = 0; k < 16; k++) {
    const Z = 1 + k * 0.45, y = HZ + G / Z;
    out.push(<path key={`rp${k}`} d={`M-100 ${y} Q300 ${y - 8 / Z} 540 ${y} T1180 ${y}`} stroke="#000" strokeWidth={2} fill="none" opacity={0.18} />);
  }
  for (let k = 0; k < 5; k++) {
    const y = HZ - 14 - k * 9;
    const d = Array.from({ length: 28 }, (_, i) => `${i ? "L" : "M"}${-100 + i * 48} ${y + Math.sin(i * 1.3 + t * 0.6 + k) * 3}`).join(" ");
    out.push(<path key={`sh${k}`} d={d} stroke="#c9c2b4" strokeWidth={2} fill="none" opacity={0.12} />);
  }
  return <g>{out}</g>;
};
const ShallowHole: React.FC<{ h: Hole; t: number }> = ({ h, t }) => {
  const k = holeDepth(h, t);
  if (k <= 0) return null;
  const c = gp(h.X, h.Z), rx = 104 / h.Z, ry = rx * 0.3;
  const pc: V = [c[0] + rx * 1.5, c[1] + 2];
  const pop = h.t1 - h.t0 < 4 && t < h.t1 + 6 ? decay(t, h.t0, 3) : 0;
  return (
    <g>
      <ellipse cx={c[0]} cy={c[1]} rx={rx * (0.4 + 0.6 * k)} ry={ry * (0.4 + 0.6 * k)} fill="#15120f" stroke="#0a0908" strokeWidth={2} />
      <ellipse cx={c[0] + rx * 0.08} cy={c[1] + ry * 0.25} rx={rx * 0.62 * k} ry={ry * 0.5 * k} fill="#4a4237" />
      <path d={pileShape(pc, rx * 0.8 * (0.5 + 0.5 * k), ry * 2.2 * k)} fill="#57503f" stroke="#1d1a15" strokeWidth={2} />
      {pop > 0.02 && <circle cx={c[0]} cy={c[1] - 20 / h.Z} r={(60 + 40 * (1 - pop)) / h.Z} fill="#b0a48e" opacity={0.4 * pop} filter="url(#st-b6)" />}
    </g>
  );
};
const shovelFlat = (s: number) => (
  <g transform={`scale(${s})`}>
    <path d="M-120 0 L80 0" stroke="#07070a" strokeWidth={9} strokeLinecap="round" /><path d="M-120 0 L80 0" stroke="#8a6a48" strokeWidth={5.5} strokeLinecap="round" />
    <path d="M78 -15 L130 -16 Q142 0 130 16 L78 15 Z" fill="#9aa1ab" stroke="#0b0b0d" strokeWidth={2.4} />
  </g>
);
export const ViewA: React.FC<{ t: number }> = ({ t }) => {
  const depth = depthAt(t);
  const D = dFigA(t);
  const M = mFigA(t);
  const holeC = D_HOLE, rimY = holeC[1];
  const hk = clamp(depth / 0.6);
  const rx = lerp(60, D_RX, hk), ry = lerp(18, D_RY, hk);
  const pd = pileD(t), pileC: V = [holeC[0] + 250, rimY + 6];
  const landD = (x: number) => (Math.abs(x - pileC[0]) < 190 ? pileC[1] - pd * (1 - ((x - pileC[0]) / 190) ** 2) : rimY + 30);
  const mHole = HOLES[mHoleAt(t)], mc = gp(mHole.X, mHole.Z);
  const landM = () => mc[1] + 4;
  const dShovel = <ShovelW f={D.f} grip={D.dig.grip} tip={D.dig.tip} load={D.dig.load} />;
  let mShovel: React.ReactNode = null;
  if (M.shovel === "hold" && M.dig) mShovel = <ShovelW f={M.f} grip={M.dig.grip} tip={M.dig.tip} load={M.dig.load * 0.6} />;
  const h0 = mRootOf(HOLES[0]), s0 = S0 / HOLES[0].Z;
  let looseShovel: React.ReactNode = null;
  if (M.shovel === "fly") {
    const k = (t - 404) / 6;
    looseShovel = <g transform={`translate(${lerp(h0[0] + 60, h0[0] + 230, k)} ${h0[1] - 230 * s0 * Math.sin(Math.PI * Math.min(1, k)) - 20}) rotate(${-40 + 300 * k})`}>{shovelFlat(s0)}</g>;
  } else if (M.shovel === "ground") {
    const bounce = t < 413 ? 10 * Math.sin(Math.PI * (t - 410) / 3) : 0;
    looseShovel = <g transform={`translate(${h0[0] + 230} ${h0[1] - 8 - bounce}) rotate(8)`}>{shovelFlat(s0)}</g>;
  }
  if (M.shovel === "carry") { const w = jointW(M.f, "wN"); mShovel = <g transform={`translate(${w[0]} ${w[1]}) rotate(-30)`}>{shovelFlat(M.f.st.s)}</g>; }
  let mF = M.f;
  if (M.shovel === "plant") {
    // the shovel stands in the sand beside him, his far hand on its grip
    const s = M.f.st.s, base: V = [M.f.st.x - 70 * s, M.f.st.y + 4], a = (-84 * Math.PI) / 180;
    const gripW: V = [base[0] + Math.cos(a) * 190 * s, base[1] + Math.sin(a) * 190 * s];
    mShovel = <g transform={`translate(${base[0]} ${base[1]}) rotate(-84) scale(${s})`}><path d="M-6 0 L196 0" stroke="#07070a" strokeWidth={9} strokeLinecap="round" /><path d="M-6 0 L196 0" stroke="#8a6a48" strokeWidth={5.5} strokeLinecap="round" /><path d="M196 -12 L196 12" stroke="#2a2b30" strokeWidth={5} strokeLinecap="round" /><path d="M-6 -14 L-40 -14 L-40 14 L-6 14 Z" fill="#9aa1ab" stroke="#0b0b0d" strokeWidth={2.4} /></g>;
    const loc: V = [(gripW[0] - mF.st.x) / s, (gripW[1] - mF.st.y) / s];
    const D2 = Math.PI / 180, sh: V = [mF.pose.hip[0] + Math.sin(mF.pose.lean * D2) * 124, mF.pose.hip[1] - Math.cos(mF.pose.lean * D2) * 124];
    mF = { st: mF.st, pose: { ...mF.pose, hF: [loc[0] - sh[0], loc[1] - sh[1]] } };
  }
  const ghosts: React.ReactNode[] = [];
  if (t >= 418 && t < 452) for (let g = 1; g <= 3; g++) { const gm = mFigA(t - g * 1.2); ghosts.push(<Neon key={`g${g}`} f={gm.f} look={LOOK_M} t={t} ghost={0.22 * (1 - g * 0.25)} />); }
  const dGhost = t >= 452 && t < 482 ? [1, 2].map((g) => { const q = dFigA(t - g * 1.5); return <Neon key={`dg${g}`} f={q.f} look={LOOK_D} t={t} ghost={0.18} />; }) : null;
  const mBehind = M.f.st.y < D_ROOT[1] - 30;
  return (
    <g>
      <defs>
        <clipPath id="s4-dclip"><rect x={-200} y={-400} width={1500} height={rimY + 400} /><ellipse cx={holeC[0]} cy={holeC[1]} rx={rx - 3} ry={ry - 2} /></clipPath>
      </defs>
      <Dunes t={t} />
      {HOLES.slice(1).map((h, i) => <ShallowHole key={i} h={h} t={t} />)}
      <g>{ghosts}</g>
      {mBehind && <Neon f={mF} look={LOOK_M} t={t} mid={mShovel} wind={M.ghost} ink={0.9} glow={1.6} />}
      <ShallowHole h={HOLES[0]} t={t} />
      <path d={pileShape(pileC, 150 + pd * 0.6, pd)} fill="#5a5141" stroke="#1d1a15" strokeWidth={2} />
      <ellipse cx={holeC[0]} cy={holeC[1]} rx={rx} ry={ry} fill="url(#s4-hole)" stroke="#0a0908" strokeWidth={3} />
      <ellipse cx={holeC[0]} cy={holeC[1] - ry * 0.25} rx={rx * 0.96} ry={ry * 0.6} fill="none" stroke="#6b6152" strokeWidth={3} opacity={0.5} />
      <g clipPath="url(#s4-dclip)">{dGhost}<Neon f={D.f} look={LOOK_D} t={t} mid={dShovel} /></g>
      <SandThrows t={t} phase={dPhaseA} release={(e) => { if (e < 392) return null; const q = dFigA(e); const tp = locW(q.f, q.dig.tip); return { at: [tp[0], Math.min(tp[1], rimY - 10)], dir: 1, s: 1.3 }; }} land={landD} seed={3} />
      <Sweat t={t} headAt={(e) => headW(dFigA(e).f)} k={(e) => (e > 430 && depthAt(e) < 1.4 ? 0.8 : 0)} every={8} seed={41} s={1.6} floor={rimY} />
      {!mBehind && <Neon f={mF} look={LOOK_M} t={t} mid={mShovel} ink={0.9} glow={1.6} />}
      {looseShovel}
      {t < 452 && <SandThrows t={t} phase={(e) => (e < 404 ? (e - 390) / 6.5 + 0.84 : e < 422 ? 3 : (e - 422) / 1.6 + 3)} release={(e) => { const q = mFigA(e); if (!q.dig) return null; const tp = locW(q.f, q.dig.tip); return { at: tp, dir: 1, s: q.f.st.s * 0.8 }; }} land={landM} seed={5} n={10} />}
      <Sweat t={t} headAt={(e) => headW(mFigA(e).f)} k={(e) => (e < 418 ? 0.9 : 0)} every={5} seed={43} s={1.4} floor={1400} />
    </g>
  );
};

// ================================================================ B: down the shaft (a hand-dug, brick-lined well seen from above)
// The camera looks straight down the round shaft (a slight tilt so a sliver of the far wall shows). A wall ring at distance
// s (m) below the camera has radius KB / s, centred on (540, cyB(s)): concentric courses that shrink toward the bottom, the
// wall darkening with depth. 480-494 the camera hangs 2.5 m above the rim (the rim, the windlass beam, MOTIVATION on the sand
// beside the well); 494-512 it drops into the shaft and then rides 4.2 m above DISCIPLINE so he stays big on a phone.
const KB = 1075; // px * m (rim radius 430 px seen from 2.5 m)
const cyB = (s: number) => 1010 - 300 / Math.max(0.05, s);
const dPhaseB = (t: number) => (t - 482) / 10;
const dayLight = (t: number) => (t < 482 ? 1 : t > 549 ? 0.55 : 0.62 + 0.38 * Math.cos(((dayAt(t) - 1) / 300) * Math.PI * 2 * 9));
/** camera depth (m, negative = above the rim) */
const camB = (t: number) => {
  const follow = depthAt(t) - 4.2;
  if (t < 494) return -2.5;
  if (t < 512) return lerp(-2.5, follow, ease.inOut((t - 494) / 18));
  return follow;
};
/** world point on a horizontal plane at depth d, offset (X, Y) metres from the shaft axis -> screen */
const onB = (cd: number, d: number, X: number, Y: number): V => { const s = d - cd, k = KB / s; return [540 + X * k, cyB(s) + Y * k]; };
/** DISCIPLINE at the bottom: root on the floor just below the centre, height ~2.1 x the floor radius (160-400 px) */
const dFigB = (t: number) => {
  const cd = camB(t), sb = depthAt(t) - cd, rb = KB / sb;
  const h = clamp(2.1 * rb, 160, 400), s = h / 378;
  const tired = 0.6 + 0.4 * clamp((t - 516) / 30);
  const dig = digAt(dPhaseB(t), tired);
  const f: FigS = { st: { x: 540 - 20 * s, y: cyB(sb) + rb * 0.42, s, face: 1 }, pose: holdShovel(dig.pose, dig.grip, dig.tip) };
  return { f, dig, tired, rb, sb };
};
const BRICK = 0.32; // m per course
const ViewB: React.FC<{ t: number; fade: number; tf?: string }> = ({ t, fade, tf }) => {
  const depth = depthAt(t), L = dayLight(t), cd = camB(t);
  const out: React.ReactNode[] = [];
  // the sand around the rim (only while the camera is above it)
  if (cd < -0.2) {
    const sr = -cd, kr = KB / sr;
    out.push(<rect key="sand" x={-200} y={-200} width={1500} height={2400} fill={mix("#1a1814", "#4e463a", L)} />);
    for (let k = 0; k < 14; k++) out.push(<path key={`rp${k}`} d={`M-100 ${300 + k * 120} Q540 ${280 + k * 120} 1180 ${310 + k * 120}`} stroke="#000" strokeWidth={2} opacity={0.14} fill="none" />);
    // spoil heap beside the well (right) + the rim stones
    const sp = onB(cd, 0, 1.75, -0.9);
    out.push(<ellipse key="spoil" cx={sp[0]} cy={sp[1]} rx={(0.55 + depth * 0.02) * kr} ry={(0.75 + depth * 0.02) * kr} fill={mix("#2a2620", "#6a5f4c", L)} stroke="#14120e" strokeWidth={3} />);
    const rc = onB(cd, 0, 0, 0);
    out.push(<circle key="rimS" cx={rc[0]} cy={rc[1]} r={1.22 * kr} fill={mix("#2a2620", "#7a6e5c", L)} stroke="#0a0907" strokeWidth={4} />);
    for (let j = 0; j < 22; j++) { const a = (j / 22) * Math.PI * 2; out.push(<path key={`rs${j}`} d={`M${rc[0] + Math.cos(a) * 1.0 * kr} ${rc[1] + Math.sin(a) * 1.0 * kr} L${rc[0] + Math.cos(a) * 1.22 * kr} ${rc[1] + Math.sin(a) * 1.22 * kr}`} stroke="#0a0907" strokeWidth={3} />); }
  } else {
    out.push(<rect key="dark" x={-200} y={-200} width={1500} height={2400} fill="#0d0c0a" />);
  }
  // the brick courses, nearest first (each a filled disc: the band between two discs is one course of wall)
  const d0 = Math.max(0, Math.ceil((cd + 0.25) / BRICK) * BRICK);
  const courses: React.ReactNode[] = [];
  for (let d = d0, i = 0; d < depth - 1e-6; d += BRICK, i++) {
    const s = d - cd, r = KB / s, c = cyB(s);
    if (r > 2600) continue;
    const rock = d > 17, n = Math.round(d / BRICK);
    const lit = Math.exp(-Math.max(0, s - 0.4) / 2.6) * (0.55 + 0.45 * L) * (1 - 0.45 * clamp(d / 25));
    const base = rock ? (n % 2 ? "#5b5850" : "#525049") : (n % 2 ? "#6b5c48" : "#5f5241");
    courses.push(<circle key={`c${n}`} cx={540} cy={c} r={r} fill={mix("#050404", base, lit)} stroke="#050404" strokeWidth={Math.max(1, 0.06 * r / s)} />);
    // vertical joints of this course (staggered), drawn as short radial ticks down to the next course
    const rn = KB / (s + BRICK), cn = cyB(s + BRICK), m = rock ? 9 : 16;
    if (r - rn > 2.5) for (let j = 0; j < m; j++) {
      const a = ((j + (n % 2) * 0.5) / m) * Math.PI * 2;
      courses.push(<path key={`j${n}_${j}`} d={`M${540 + Math.cos(a) * r} ${c + Math.sin(a) * r} L${540 + Math.cos(a) * rn} ${cn + Math.sin(a) * rn}`} stroke="#050404" strokeWidth={Math.max(1, Math.min(4, (r - rn) * 0.12))} opacity={0.8} />);
    }
  }
  out.push(<g key="courses">{courses}</g>);
  // the bottom: dirt floor with a soft pool of the light falling from the sky disc far above (behind the camera)
  const { f: df, dig, tired, rb, sb } = dFigB(t);
  const bc: V = [540, cyB(sb)];
  out.push(<circle key="floor" cx={bc[0]} cy={bc[1]} r={rb} fill={mix("#0b0a09", depth > 17 ? "#3c3a35" : "#3a3228", 0.7 * (0.5 + 0.5 * L))} />);
  out.push(<circle key="pool" cx={bc[0]} cy={bc[1] - rb * 0.1} r={rb * 0.8} fill="#e8eef8" opacity={0.1 + 0.06 * L} filter="url(#st-b16)" />);
  for (let i = 0; i < 12; i++) out.push(<path key={`ch${i}`} d={`M${bc[0] + (hash(i) - 0.5) * rb * 1.4} ${bc[1] + (hash(i * 3) - 0.5) * rb * 1.2} l${rb * 0.05} ${-rb * 0.02} l${rb * 0.03} ${rb * 0.04} Z`} fill="#4a4236" />);
  // the rope (and the windlass beam while the camera is above the rim) + a bucket on its way up the centre
  const topS = cd < 0 ? -cd - 0.05 : 0.35;
  const ropeTop: V = [540, Math.max(-60, cyB(topS))];
  out.push(<path key="rope" d={`M${ropeTop[0]} ${ropeTop[1]} L${bc[0]} ${bc[1] - rb * 0.05}`} stroke="#c9bda5" strokeWidth={3.5} opacity={0.85} />);
  const per = 22, u = (((t - 482) % per) + per) % per / per;
  const bD = lerp(depth - 0.4, Math.min(-0.3, cd + 0.2), ease.inOut(u)), bs = bD - cd;
  if (bs > 1.4) {
    const k = KB / bs, c: V = [540, cyB(bs)];
    out.push(<g key="bucket" opacity={clamp((bs - 1.4) / 0.8)}><circle cx={c[0]} cy={c[1]} r={0.2 * k} fill={mix("#1a1c20", "#6c717c", L)} stroke="#0b0b0d" strokeWidth={3} /><circle cx={c[0]} cy={c[1]} r={0.16 * k} fill="#3a3228" /><path d={`M${c[0] - 0.2 * k} ${c[1]} Q${c[0]} ${c[1] - 0.1 * k} ${c[0] + 0.2 * k} ${c[1]}`} stroke="#9aa0aa" strokeWidth={3} fill="none" /></g>);
  }
  if (cd < -0.2) {
    const a = onB(cd, -0.9, -1.45, 0), b = onB(cd, -0.9, 1.45, 0);
    out.push(<g key="beam"><path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke="#0b0b0d" strokeWidth={30} /><path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke={mix("#2a2016", "#7a5c3c", L)} strokeWidth={22} /><circle cx={a[0]} cy={a[1]} r={20} fill={mix("#2a2016", "#6b5236", L)} stroke="#0b0b0d" strokeWidth={3} /><circle cx={b[0]} cy={b[1]} r={20} fill={mix("#2a2016", "#6b5236", L)} stroke="#0b0b0d" strokeWidth={3} /></g>);
  }
  // DISCIPLINE + sparks + sweat
  out.push(<g key="dg">
    <circle cx={df.st.x} cy={df.st.y - 180 * df.st.s} r={260 * df.st.s} fill="#dfe8ff" opacity={0.1} filter="url(#st-b16)" />
    {[1, 2].map((g) => { const q = digAt(dPhaseB(t - g * 1.6), tired); return <Neon key={g} f={{ st: df.st, pose: holdShovel(q.pose, q.grip, q.tip) }} look={LOOK_D} t={t} ghost={0.14} />; })}
    <Neon f={df} look={LOOK_D} t={t} glow={0.6 + 0.4 * L} mid={<ShovelW f={df} grip={dig.grip} tip={dig.tip} load={dig.load} chip={t > 524 ? 1 : 0} />} />
  </g>);
  if (t > 516) {
    const phs = dPhaseB(t), k0 = Math.floor(phs - 0.2), uu = (phs - 0.2 - k0) * 10;
    if (uu < 6) {
      const tip = locW(df, digAt(k0 + 0.2, tired).tip), sc = df.st.s * 1.6;
      for (let i = 0; i < 10; i++) { const a = -Math.PI * (0.1 + 0.8 * hash(i + k0 * 3)), v = (6 + 8 * hash(i * 2.3 + k0)) * sc; out.push(<path key={`sp${i}`} d={`M${tip[0] + Math.cos(a) * v * uu} ${tip[1] + Math.sin(a) * v * uu + 0.6 * uu * uu} l${Math.cos(a) * 10 * sc} ${Math.sin(a) * 10 * sc}`} stroke="#fff6dc" strokeWidth={3} strokeLinecap="round" opacity={1 - uu / 6} />); }
      out.push(<circle key="spf" cx={tip[0]} cy={tip[1]} r={30 * sc} fill="#ffffff" opacity={0.5 * (1 - uu / 6)} filter="url(#st-b6)" />);
    }
  }
  out.push(<g key="sw"><Sweat t={t} headAt={() => headW(df)} k={(e) => (e > 508 ? 1 : 0)} every={4} seed={51} s={df.st.s} /></g>);
  // MOTIVATION on the sand beside the well: beach chair + umbrella, sipping (only while the rim is in view)
  let mLabel: React.ReactNode = null;
  if (cd < -0.6) {
    const kr = KB / -cd, base = onB(cd, 0, 0.95, 1.55), ms = 0.62 * kr / 430;
    const sip = bump((((t - 478) % 30) + 30) % 30, 4, 22);
    const mf: FigS = { st: { x: base[0], y: base[1], s: ms, face: -1 }, pose: kp({ ...POSES.sit(70), lean: -22, head: -10 - sip * 18, hN: [lerp(60, 34, sip), lerp(30, -64, sip)], hF: [60, 60], elbow: 1, fN: [110, 0], fF: [130, 0] }) };
    const cup = jointW(mf, "wN"), X = (q: number) => base[0] - q * ms, Y = (q: number) => base[1] + q * ms;
    out.push(<g key="m">
      <path d={`M${X(-90)} ${Y(0)} L${X(90)} ${Y(0)} M${X(-80)} ${Y(0)} L${X(-30)} ${Y(-86)} M${X(80)} ${Y(0)} L${X(40)} ${Y(-140)}`} stroke={mix("#1b1d22", "#8a909c", L)} strokeWidth={8 * ms} />
      <path d={`M${X(-60)} ${Y(-84)} L${X(40)} ${Y(-140)} L${X(90)} ${Y(-80)} L${X(-10)} ${Y(-48)} Z`} fill={mix("#15161a", "#c9ced8", L * 0.8)} stroke="#0b0b0d" strokeWidth={3} />
      <Neon f={mf} look={LOOK_M} t={t} ink={0.9} glow={1.6} mid={<g><rect x={cup[0] - 9 * ms} y={cup[1] - 24 * ms} width={18 * ms} height={26 * ms} rx={3} fill="#e8ecf2" stroke="#0b0b0d" strokeWidth={2} /></g>} />
      <path d={`M${X(-10)} ${Y(-10)} L${X(-10)} ${Y(-330)}`} stroke="#2a2d34" strokeWidth={8 * ms} />
      <path d={`M${X(-170)} ${Y(-300)} Q${X(-10)} ${Y(-440)} ${X(150)} ${Y(-300)} Z`} fill={mix("#1c1e24", "#d8dce3", L * 0.85)} stroke="#0b0b0d" strokeWidth={4} />
    </g>);
    const mh = headW(mf);
    mLabel = <Label at={[mh[0], mh[1] - 44 * Math.max(0.7, ms)]} text="MOTIVATION" col="#b9bfca" fs={38} />;
  }
  const dh = headW(df);
  return (
    <g opacity={fade} transform={tf}>
      {out}
      {mLabel}
      <Label at={[dh[0], dh[1] - 34 - 28 * df.st.s]} text="DISCIPLINE" col={WHITE} fs={40} />
    </g>
  );
};
/** where B draws DISCIPLINE's root and scale (for the hand-off into the bottom view) */
const bRoot = (t: number) => { const { f } = dFigB(t); return { x: f.st.x, y: f.st.y, s: f.st.s }; };
/** MOTIVATION's head in B (for the HA HA bubble) */
const mHeadB = (t: number): V => { const cd = camB(t), base = onB(cd, 0, 0.95, 1.55), ms = 0.62 * (KB / -cd) / 430; return [base[0] - 20 * ms, base[1] - 300 * ms]; };

// ================================================================ C: the bottom, 29 m
const CF = 1460;
const C_ROOT: V = [470, CF];
const cDig = (t: number) => {
  // set -> strike 560 (blade in) -> hold, still -> lever 572-582 (the load comes up) -> holds it, looking at it
  const ph = t < 552 ? lerp(-0.16, 0, clamp((t - 549) / 3)) : t < 560 ? lerp(0, 0.2, ease.in((t - 552) / 8)) : t < 572 ? 0.2 : t < 582 ? lerp(0.2, 0.5, ease.inOut((t - 572) / 10)) : 0.5 + 0.03 * sm(582, 600, t);
  return digAt(ph, 0.9);
};
const ViewC: React.FC<{ t: number; fade: number }> = ({ t, fade }) => {
  const dig = cDig(t);
  const f: FigS = { st: { x: C_ROOT[0], y: C_ROOT[1], s: 1.75, face: 1 }, pose: holdShovel(dig.pose, dig.grip, dig.tip) };
  const wet = t >= BEAT.damp ? 1 : 0;
  const heart = [563, 571, 579, 587, 595].reduce((a, h) => Math.max(a, bump(t, h, h + 6)), 0);
  const tip = locW(f, dig.tip);
  const clink = t >= BEAT.last && t < BEAT.last + 8 ? 1 - (t - BEAT.last) / 8 : 0;
  const drop = t >= BEAT.drip ? sm(BEAT.drip, BEAT.drip + 6, t) : 0;
  const edge = locW(f, [dig.tip[0] - 6, dig.tip[1] + 6]);
  const head = headW(f);
  return (
    <g opacity={fade}>
      <rect x={-100} y={-100} width={1300} height={2200} fill="#0b0a09" />
      <ellipse cx={540} cy={200} rx={120} ry={46} fill="#cfd3d8" opacity={0.3} />
      <path d={`M420 200 L120 ${CF} L960 ${CF} L660 200 Z`} fill="#dfe6ef" opacity={0.07} filter="url(#st-b16)" />
      {Array.from({ length: 16 }, (_, i) => { const y = 260 + i * 78, w = lerp(130, 520, i / 15); return <g key={i}><path d={`M${540 - w} ${y} Q540 ${y - 40 * (w / 520)} ${540 + w} ${y}`} stroke="#1e1b17" strokeWidth={4} fill="none" />{Array.from({ length: 5 }, (_, j) => <path key={j} d={`M${540 - w + (j + 0.5 + (i % 2) * 0.5) * (2 * w / 5.5)} ${y - 12 * (w / 520)} l0 -60`} stroke="#1e1b17" strokeWidth={3} />)}</g>; })}
      <path d={`M0 0 L0 ${CF} L60 ${CF} L380 0 Z M1080 0 L1080 ${CF} L1020 ${CF} L700 0 Z`} fill="#060505" />
      <ellipse cx={540} cy={CF} rx={500} ry={120} fill="#211d18" stroke="#0a0907" strokeWidth={4} />
      {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M${200 + hash(i) * 680} ${CF - 60 + hash(i * 3) * 120} l${8 + 14 * hash(i * 5)} -6 l6 10 Z`} fill="#3a342c" />)}
      {wet > 0 && <ellipse cx={C_ROOT[0] + 150} cy={CF + 8} rx={80 * sm(BEAT.damp, BEAT.damp + 10, t)} ry={20} fill="#0d0b09" />}
      <circle cx={C_ROOT[0]} cy={CF - 300} r={360} fill="#dfe8ff" opacity={0.08} filter="url(#st-b30)" />
      <Neon f={f} look={LOOK_D} t={t} mid={<ShovelW f={f} grip={dig.grip} tip={dig.tip} load={t >= 574 ? 1 : 0} wet={wet} chip={1} dirt="#3d3326" />} />
      <Sweat t={t} headAt={() => head} k={(e) => (e < 572 ? 1 : 0.3)} every={6} seed={61} s={1.7} floor={CF} />
      {clink > 0 && <g opacity={clink}><circle cx={tip[0]} cy={tip[1]} r={50} fill="#ffffff" opacity={0.5} filter="url(#st-b6)" />{Array.from({ length: 8 }, (_, i) => { const a = -Math.PI * (0.1 + 0.8 * hash(i * 1.9)), uu = (t - BEAT.last) * 5; return <path key={i} d={`M${tip[0] + Math.cos(a) * uu} ${tip[1] + Math.sin(a) * uu} l${Math.cos(a) * 18} ${Math.sin(a) * 18}`} stroke="#fff6dc" strokeWidth={3} strokeLinecap="round" />; })}</g>}
      {drop > 0 && (
        <g>
          <path transform={`translate(${edge[0]} ${edge[1] + 8 * drop}) scale(1.6)`} d="M0 -9 Q6 0 0 6 Q-6 0 0 -9 Z" fill={WATER_L} stroke="#0b0b0d" strokeWidth={1.2} opacity={drop} />
          {t > BEAT.drip + 4 && (() => { const g = 0.6 + 0.4 * Math.sin((t - BEAT.drip) * 0.6), c: V = [edge[0] - 3, edge[1] + 8]; return <g opacity={g}><circle cx={c[0]} cy={c[1]} r={24} fill={WATER} opacity={0.4} filter="url(#st-b6)" /><path d={`M${c[0] - 24} ${c[1]} L${c[0] + 24} ${c[1]} M${c[0]} ${c[1] - 24} L${c[0]} ${c[1] + 24}`} stroke="#ffffff" strokeWidth={2.5} /></g>; })()}
        </g>
      )}
      <rect x={-100} y={-100} width={1300} height={2200} fill="url(#s4-vig)" opacity={0.55 + 0.35 * heart} />
      <Label at={[head[0], head[1] - 62]} text="DISCIPLINE" col={WHITE} />
    </g>
  );
};

// ================================================================ D: outside + the cross-section (world: 1 m = 210, surface y = 0)
const M2 = 210;
const AQ_TOP = 29 * M2, AQ_BOT = 36 * M2;
const XHOLES = [-3000, -2460, -1900, -1360, -860, -400, 820, 1380, 1940, 2520];
type CamD = { x: number; y: number; z: number };
const camD = (t: number): CamD => {
  const a: CamD = { x: 0, y: -820, z: 0.95 };
  const b: CamD = { x: 0, y: -300, z: 0.3 };
  const c: CamD = { x: 0, y: 2480, z: 0.162 };
  const d: CamD = { x: -323, y: -363, z: 1.35 };
  const lz = (p: number, q: number, k: number) => Math.exp(lerp(Math.log(p), Math.log(q), k));
  if (t < BEAT.reveal) return { ...a, y: a.y - 40 * sm(DROP, BEAT.reveal, t) };
  if (t < 640) { const k = ease.inOut((t - BEAT.reveal) / 25); return { x: 0, y: lerp(a.y - 40, b.y, k), z: lz(a.z, b.z, k) }; }
  if (t < 700) { const k = ease.inOut(clamp((t - 640) / 38)); return { x: 0, y: lerp(b.y, c.y, k), z: lz(b.z, c.z, k) }; }
  if (t < 728) return c;
  if (t < 768) { const k = ease.inOut((t - 728) / 40); return { x: lerp(c.x, d.x, k), y: lerp(c.y, d.y, k), z: lz(c.z, d.z, k) }; }
  return d;
};
const toD = (c: CamD, w: V): V => [(w[0] - c.x) * c.z + 540, (w[1] - c.y) * c.z + 960];
const jetH = (t: number) => (t < DROP ? 0 : t < 618 ? 3600 * ease.out((t - DROP + 2) / 20) : t < 690 ? 3600 : lerp(3600, 560, ease.inOut(clamp((t - 690) / 50))));
const dD = (t: number): FigS => {
  const up = t < 630 ? lerp(260, -820, ease.out(clamp((t - DROP + 1) / 30))) : t < 690 ? -820 - 40 * Math.sin((t - 630) * 0.1) : lerp(-820, 0, ease.inOut(clamp((t - 690) / 46)));
  const x = t < 690 ? 0 : lerp(0, -150, ease.inOut(clamp((t - 690) / 46)));
  const pose = t < 690 ? EMOTE.armsWide() : t < 736 ? mixPose(EMOTE.armsWide(), POSES.jumpAir(), 0.4) : mixPose(EMOTE.fistPump(), EMOTE.armsWide(), 0.5 + 0.5 * Math.sin((t - 736) * 0.08));
  return { st: { x, y: up, s: 1.0, face: 1 }, pose: kp(pose) };
};
const M_UMB_X = -460;
const mD = (t: number): { f: FigS; shovel: "ground" | "held" } => {
  if (t < 700) {
    const k = sm(DROP, DROP + 6, t);
    const p = mixPose({ ...POSES.sit(70), lean: -22, head: -10, hN: [40, -40], hF: [60, 60], fN: [110, 0], fF: [130, 0], elbow: 1 }, { ...POSES.sit(70), lean: -40, head: -30, hN: [90, -90], hF: [-40, -60], fN: [130, -40], fF: [150, -30], elbow: 1 }, k);
    return { f: { st: { x: M_UMB_X, y: 0, s: 1.0, face: 1 }, pose: kp(p) }, shovel: "ground" };
  }
  const look: Pose = { hip: [0, -180], lean: 28, head: 44, hN: [20, 120], hF: [6, 126], fN: [30, 0], fF: [-30, 0], elbow: 1 };
  const up: Pose = { hip: [0, -186], lean: -4, head: -26, hN: [24, 100], hF: [-30, -150], fN: [30, 0], fF: [-30, 0], elbow: -1 };
  const grab: Pose = { hip: [-10, -130], lean: 58, head: 6, hN: [90, 110], hF: [70, 116], fN: [50, 0], fF: [-60, 0], elbow: 1 };
  const raise: Pose = { hip: [0, -190], lean: -6, head: -22, hN: [40, -134], hF: [80, -100], fN: [40, 0], fF: [-40, 0], elbow: 1 };
  let p: Pose = look;
  if (t >= 764) p = mixPose(look, up, ease.inOut((t - 764) / 8));
  if (t >= BEAT.grab) p = mixPose(up, grab, ease.inOut((t - BEAT.grab) / 6));
  if (t >= BEAT.grab + 8) p = mixPose(grab, raise, ease.out((t - BEAT.grab - 8) / 7));
  if (t >= BEAT.grab + 15) p = { ...raise, hN: [40 + Math.sin(t * 0.7) * 8, -134 + Math.abs(Math.sin(t * 0.35)) * 10] };
  return { f: { st: { x: -560, y: 0, s: 1.0, face: 1 }, pose: kp(p) }, shovel: t >= BEAT.grab + 8 ? "held" : "ground" };
};
const greenK = (t: number, x: number) => clamp((t - BEAT.oasis - Math.abs(x) / 60) / 26);

export const ViewD: React.FC<{ t: number }> = ({ t }) => {
  const c = camD(t);
  const shake: V = t >= DROP && t < DROP + 14 ? (() => { const a = 12 * (1 - (t - DROP) / 14) ** 2; return [Math.sin(t * 2.7) * a, Math.cos(t * 3.4) * a * 0.6]; })() : [0, 0];
  const tf = `translate(${(540 + shake[0]).toFixed(1)} ${(960 + shake[1]).toFixed(1)}) scale(${c.z.toFixed(4)}) translate(${(-c.x).toFixed(1)} ${(-c.y).toFixed(1)})`;
  const z = c.z;
  const W0 = c.x - 560 / z - 200, W1 = c.x + 560 / z + 200, Y0 = c.y - 1000 / z - 200;
  const jh = jetH(t), slow = t < 640;
  const out: React.ReactNode[] = [];
  out.push(<rect key="sky" x={W0} y={Y0} width={W1 - W0} height={Math.max(0, -Y0)} fill="url(#s4-sky)" />);
  if (t >= DROP) out.push(<g key="gsun" opacity={sm(DROP, DROP + 8, t)}><circle cx={420} cy={-1250} r={900} fill="url(#s4-sunG)" /><circle cx={420} cy={-1250} r={110} fill="#fff1c2" /></g>);
  // the dunes far behind
  out.push(<path key="dn" d={`M${W0} 0 ${Array.from({ length: 30 }, (_, i) => { const x = -4400 + i * 300; return `L${x} ${-160 - 120 * (0.5 + 0.5 * Math.sin(x / 600))}`; }).join(" ")} L${W1} 0 Z`} fill="#3a352e" />);
  const layers: [number, number, string][] = [[0, 3 * M2, "#4a4236"], [3 * M2, 12 * M2, "#332d26"], [12 * M2, 22 * M2, "#2a2723"], [22 * M2, AQ_TOP, "#221f1c"], [AQ_BOT, AQ_BOT + 40 * M2, "#141312"]];
  for (const [a, b, col] of layers) out.push(<rect key={`L${a}`} x={W0} y={a} width={W1 - W0} height={b - a} fill={col} />);
  for (let k = 0; k < 40; k++) { const y = (k + 0.5) * 0.75 * M2; if (y > AQ_TOP) break; const d = Array.from({ length: 24 }, (_, i) => { const x = -4200 + i * 360; return `${i ? "L" : "M"}${x} ${y + Math.sin(x / 700 + k) * 30}`; }).join(" "); out.push(<path key={`st${k}`} d={d} stroke="#000" strokeWidth={6} opacity={0.2} fill="none" />); }
  for (let k = 0; k < 160; k++) { const x = -4200 + hash(k * 1.3) * 8400, y = 200 + hash(k * 2.7) * (AQ_TOP - 300), r = 20 + 60 * hash(k * 4.1); out.push(<ellipse key={`stn${k}`} cx={x} cy={y} rx={r} ry={r * 0.6} fill="#000" opacity={0.18} />); }
  // THE AQUIFER (below every frame shown before the reveal)
  out.push(<g key="aq">
    <path d={`M${W0} ${AQ_TOP} ${Array.from({ length: 40 }, (_, i) => { const x = -4400 + i * 230; return `L${x} ${AQ_TOP + Math.sin(x / 300 + t * 0.15) * 26}`; }).join(" ")} L${W1} ${AQ_TOP} L${W1} ${AQ_BOT} L${W0} ${AQ_BOT} Z`} fill="url(#s4-aq)" />
    {Array.from({ length: 70 }, (_, i) => <circle key={i} cx={-4200 + hash(i * 3.3) * 8400} cy={AQ_TOP + 120 + hash(i * 7.1) * (AQ_BOT - AQ_TOP - 200)} r={30 + 40 * hash(i)} fill="#cfe9ff" opacity={0.18} />)}
    <rect x={W0} y={AQ_TOP - 30} width={W1 - W0} height={60} fill="#dff2ff" opacity={0.35} filter="url(#st-b16)" />
  </g>);
  out.push(<g key="shaft">
    <rect x={-150} y={0} width={300} height={AQ_TOP + 40} fill="#0d0c0a" stroke="#5a5144" strokeWidth={18} />
    {Array.from({ length: 30 }, (_, i) => <path key={i} d={`M-150 ${i * M2} L150 ${i * M2}`} stroke="#5a5144" strokeWidth={8} opacity={0.6} />)}
    <rect x={-132} y={0} width={264} height={AQ_TOP + 40} fill={WATER} opacity={0.85} />
    <rect x={-40} y={0} width={80} height={AQ_TOP} fill="#e8f6ff" opacity={0.4} />
  </g>);
  XHOLES.forEach((x, i) => {
    out.push(<g key={`h${i}`}>
      <path d={`M${x - 110} 0 Q${x - 100} ${M2} ${x} ${M2} Q${x + 100} ${M2} ${x + 110} 0 Z`} fill="#0f0d0b" stroke="#6b5f4e" strokeWidth={10} />
      <path d={pileShape([x + 250, 0], 130, 110)} fill="#5a5141" stroke="#1d1a15" strokeWidth={6} />
    </g>);
    const k = clamp((t - 676 - i * 2) / 18) * (1 - sm(735, 748, t));
    if (k > 0) out.push(<path key={`dl${i}`} d={`M${x} ${M2 + 40} L${x} ${M2 + 40 + (AQ_TOP - M2 - 80) * k}`} stroke="#e8ecf2" strokeWidth={14} strokeDasharray="60 50" opacity={0.6} />);
  });
  out.push(<rect key="surf" x={W0} y={-14} width={W1 - W0} height={20} fill="#6b6152" />);
  out.push(<g key="ring"><rect x={-210} y={-90} width={420} height={96} rx={16} fill="#5d5547" stroke="#0b0b0d" strokeWidth={8} />{[0, 1, 2, 3].map((i) => <path key={i} d={`M${-200 + i * 105} -90 L${-200 + i * 105} 6`} stroke="#0b0b0d" strokeWidth={5} />)}</g>);
  const pool = t < DROP ? 0 : sm(DROP + 10, 700, t);
  if (pool > 0) out.push(<ellipse key="pool" cx={0} cy={-6} rx={900 * pool} ry={50 * pool} fill={WATER} opacity={0.8} />);
  if (t > BEAT.oasis) {
    // a subtle oasis: muted grass tufts round the well and the pool, a few small palms far back on the dunes
    const MG = "#5f8f62", g: React.ReactNode[] = [];
    for (let k = 0; k < 38; k++) {
      const x = -1100 + k * 60 + hash(k * 1.9) * 24; if (Math.abs(x + 560) < 90 || Math.abs(x + 400) < 130 || Math.abs(x + 150) < 60) continue;
      const gk = greenK(t, x); if (gk <= 0) continue;
      const h = (26 + 26 * hash(k * 3.1)) * gk;
      g.push(<g key={k}>{[-10, 0, 10].map((o, j) => <path key={j} d={`M${x + o} -6 q${o * 0.6} ${-h * 0.6} ${o * 1.6} ${-h * (j === 1 ? 1.1 : 0.8)}`} stroke={MG} strokeWidth={6} strokeLinecap="round" fill="none" />)}</g>);
    }
    out.push(<g key="grass" opacity={0.9}>{g}</g>);
    ([[-730, 0, 0.7], [-1500, 6, 1], [1150, 8, 0.85], [-2200, 16, 0.7], [1900, 22, 0.75]] as [number, number, number][]).forEach(([x, dl, sc], i) => {
      const k = clamp((t - BEAT.oasis - 10 - dl) / 34); if (k <= 0) return;
      const Hh = 300 * sc * ease.out(k), base: V = [x, -170], top: V = [x + 30 * sc * k, base[1] - Hh];
      const fr = Array.from({ length: 5 }, (_, j) => { const a = (-150 + j * 30) * Math.PI / 180, Lf = 120 * sc * ease.out(clamp(k * 1.3 - 0.3)); return `M${top[0]} ${top[1]} Q${top[0] + Math.cos(a) * Lf * 0.6} ${top[1] + Math.sin(a) * Lf * 0.6 - 30 * sc} ${top[0] + Math.cos(a) * Lf} ${top[1] + Math.sin(a) * Lf + 30 * sc}`; }).join(" ");
      out.push(<g key={`palm${i}`} opacity={0.85}><path d={`M${base[0]} ${base[1]} Q${base[0] + 8 * sc} ${base[1] - Hh * 0.5} ${top[0]} ${top[1]}`} stroke="#4a4036" strokeWidth={14 * sc} fill="none" strokeLinecap="round" /><path d={fr} stroke="#557d58" strokeWidth={12 * sc} fill="none" strokeLinecap="round" /></g>);
    });
  }
  if (t < 728) out.push(<g key="umb" opacity={1 - sm(700, 728, t)}><path d={`M${M_UMB_X - 20} 0 L${M_UMB_X - 20} -560`} stroke="#2a2d34" strokeWidth={14} /><path d={`M${M_UMB_X - 300} -540 Q${M_UMB_X - 20} -760 ${M_UMB_X + 260} -540 Z`} fill="#c9ced8" stroke="#0b0b0d" strokeWidth={8} />{[0, 1, 2].map((i) => <path key={i} d={`M${M_UMB_X - 300 + i * 190} -540 Q${M_UMB_X - 200 + i * 190} -640 ${M_UMB_X - 20} -700 Q${M_UMB_X - 220 + i * 190} -620 ${M_UMB_X - 205 + i * 190} -540 Z`} fill="#6f757f" />)}</g>);
  const D = dD(t), M = mD(t);
  const mHand = jointW(M.f, "wN");
  if (M.shovel === "ground" && t > 700) out.push(<g key="ms" transform="translate(-700 -8) rotate(4)">{shovelFlat(1)}</g>);
  out.push(<Neon key="m" f={M.f} look={LOOK_M} t={t} ink={0.9} glow={1.6} dim={t > 700 ? 0.5 : 0} mid={M.shovel === "held" ? <g transform={`translate(${mHand[0]} ${mHand[1]}) rotate(-70)`}><path d="M-60 0 L170 0" stroke="#07070a" strokeWidth={9} strokeLinecap="round" /><path d="M-60 0 L170 0" stroke="#8a6a48" strokeWidth={5.5} strokeLinecap="round" /><path d="M166 -15 L218 -16 Q230 0 218 16 L166 15 Z" fill="#9aa1ab" stroke="#0b0b0d" strokeWidth={2.4} /></g> : null} />);
  if (t > 700) out.push(<g key="dust" opacity={0.6}>{Array.from({ length: 8 }, (_, i) => { const u = ((t * 0.6 + i * 9) % 40) / 40; return <circle key={i} cx={-560 + (hash(i) - 0.5) * 120 + u * 40} cy={-120 - hash(i * 3) * 260 - u * 40} r={6 + 8 * u} fill="#a89a84" opacity={0.5 * (1 - u)} />; })}</g>);
  if (t < 700) {
    const cp: V = t < DROP + 2 ? jointW(M.f, "wN") : [M_UMB_X + 160 + (t - DROP) * 3, Math.min(-10, -120 + 0.8 * (t - DROP) ** 2)];
    out.push(<g key="cup" transform={`translate(${cp[0]} ${cp[1]}) rotate(${t < DROP ? 0 : (t - DROP) * 14})`}><rect x={-9} y={-24} width={18} height={26} rx={3} fill="#e8ecf2" stroke="#0b0b0d" strokeWidth={2} /></g>);
  }
  if (jh > 0) {
    const wTop = 190 + jh * 0.035, sway = Math.sin(t * 0.2 * (slow ? 0.35 : 1)) * 30;
    out.push(<g key="jet">
      <path d={`M-140 0 C-150 ${-jh * 0.4} ${-wTop * 0.5 + sway} ${-jh * 0.8} ${-wTop + sway} ${-jh} L${wTop + sway} ${-jh} C${wTop * 0.5 + sway} ${-jh * 0.8} 150 ${-jh * 0.4} 140 0 Z`} fill="url(#s4-jet)" />
      <path d={`M-40 0 L${-60 + sway} ${-jh} L${60 + sway} ${-jh} L40 0 Z`} fill="#ffffff" opacity={0.6} />
      {Array.from({ length: 90 }, (_, i) => {
        const ph = (hash(i * 1.7) + (t - DROP) * 0.012 * (0.5 + hash(i)) * (slow ? 0.6 : 1.4)) % 1;
        const side = hash(i * 3.3) - 0.5, x = sway + side * wTop * 2.6 * ph * 1.4, y = -jh + jh * ph * ph * 1.1 - 200 * Math.sin(Math.PI * ph);
        if (t > 700 || (jh < 1500 && i % 3)) return null; return <circle key={i} cx={x} cy={y} r={(14 + 26 * hash(i * 5.5)) * clamp(jh / 3600, 0.35, 1)} fill={i % 3 ? WATER_L : "#ffffff"} opacity={0.75 * (1 - ph * 0.6)} />;
      })}
      <ellipse cx={sway} cy={-jh} rx={wTop * 1.4} ry={wTop * 0.6} fill="#e6f4ff" opacity={0.5 * (1 - sm(690, 740, t))} filter="url(#st-b30)" />
      <ellipse cx={0} cy={-40} rx={420} ry={110} fill="#e6f4ff" opacity={0.45} filter="url(#st-b30)" />
    </g>);
  }
  out.push(<Neon key="d" f={D} look={LOOK_D} t={t} glow={t >= DROP && t < 700 ? 1.4 : 1} />);
  if (t > 720) out.push(<Sweat key="drip" t={t} headAt={() => headW(D)} k={() => 1} every={3} seed={71} s={1.2} floor={0} />);
  const dHead = toD(c, headW(D)), mHead = toD(c, headW(M.f));
  const rain = t >= DROP ? sm(DROP, DROP + 10, t) * (1 - sm(690, 730, t)) : 0;
  return (
    <g>
      <rect x={-100} y={-100} width={1300} height={2200} fill="#14161c" />
      <g transform={tf}>{out}</g>
      {t >= DROP + 4 && t < 735 && (() => {
        const ctr = toD(c, [380, -400]), R = 2300 * z, a = sm(DROP + 4, DROP + 20, t) * (1 - sm(700, 735, t));
        const cols = ["#ff5a4f", "#ffa64a", "#ffe066", "#6fe08a", "#5aa8ff", "#8a6cff"];
        return <g opacity={0.42 * a}>{cols.map((col, i) => <path key={i} d={`M${ctr[0] - R + i * 26 * z} ${ctr[1]} A${R - i * 26 * z} ${R - i * 26 * z} 0 0 1 ${ctr[0] + R - i * 26 * z} ${ctr[1]}`} stroke={col} strokeWidth={30 * z} fill="none" />)}</g>;
      })()}
      {rain > 0.02 && Array.from({ length: 40 }, (_, i) => { const y = ((hash(i * 2.1) * 1920 + (t - DROP) * (6 + 6 * hash(i))) % 2000) - 40, x = hash(i * 4.7) * 1080; return <path key={i} d={`M${x} ${y} l2 ${18 + 16 * hash(i)}`} stroke={WATER_L} strokeWidth={4} strokeLinecap="round" opacity={0.55 * rain} />; })}
      {(() => { const fs = lerp(30, 44, clamp(z)), my = mHead[1] - Math.max(30, 70 * z), dy = dHead[1] - Math.max(30, 70 * z);
        const clash = Math.abs(mHead[0] - dHead[0]) < fs * 8.5 && Math.abs(my - dy) < fs * 1.2;
        return <Label at={[mHead[0], clash ? Math.min(my, dy) - fs * 1.15 : my]} text="MOTIVATION" col="#b9bfca" fs={fs} />; })()}
      <Label at={[dHead[0], dHead[1] - Math.max(30, 70 * z)]} text="DISCIPLINE" col={WHITE} fs={lerp(30, 44, clamp(z))} />
      {t > 720 && <Breath t={t} at={mHead} dir={1} k={sm(730, 745, t) * (1 - sm(790, 800, t))} period={16} s={1.2} />}
    </g>
  );
};
export const mHeadD = (t: number) => toD(camD(t), headW(mD(t).f));

// ================================================================ S4 root: views + their hand-offs
const LINES = {
  noWater: { a: 405, b: 445, s: "NO WATER HERE." },
  haha: { a: 450, b: 490, s: "STILL THE SAME HOLE? {r:HA HA.}" },
  tomorrow: { a: 790, b: 830, s: "TOMORROW I {r:START!}" },
};
const mHeadA = (t: number): V => { let x = 0, y = 0; for (let k = 0; k < 8; k++) { const h = headW(mFigA(t - k).f); x += h[0]; y += h[1]; } return [x / 8, y / 8]; };
export const S4: React.FC<{ t: number }> = ({ t }) => {
  const views: React.ReactNode[] = [];
  if (t < 484) {
    // dive into DISCIPLINE's hole: the hole slides to where B draws the rim and grows to its size
    const e = t < 472 ? 0 : ease.in((t - 472) / 12), rimC = onB(-2.5, 0, 0, 0);
    const z = 1 + (KB / 2.5 / D_RX - 1) * e;
    const tx = lerp(D_HOLE[0], rimC[0], e), ty = lerp(D_HOLE[1], rimC[1], e);
    views.push(<g key="A" opacity={t < 477 ? 1 : 1 - (t - 477) / 7} transform={`translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${z.toFixed(4)}) translate(${-D_HOLE[0]} ${-D_HOLE[1]})`}><ViewA t={t} /></g>);
  }
  if (t >= 476 && t < 552) {
    // 536-551: push in on DISCIPLINE so he lands where (and as big as) the bottom view draws him
    const e = t < 536 ? 0 : ease.inOut((t - 536) / 15), r = bRoot(Math.min(t, 551)), zc = 1.75 / r.s;
    const z = lerp(1, zc, e), tx = lerp(r.x, C_ROOT[0], e), ty = lerp(r.y, C_ROOT[1], e);
    const tf = `translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${z.toFixed(4)}) translate(${(-r.x).toFixed(1)} ${(-r.y).toFixed(1)})`;
    views.push(<ViewB key="B" t={t} tf={tf} fade={t < 482 ? (t - 476) / 6 : t > 547 ? 1 - (t - 547) / 5 : 1} />);
  }
  if (t >= 547 && t < DROP) views.push(<ViewC key="C" t={t} fade={t < 551 ? (t - 547) / 4 : 1} />);
  if (t >= DROP) views.push(<ViewD key="D" t={t} />);
  const dropFlash = t >= DROP ? Math.exp(-(t - DROP) / 3) * 0.6 : 0;
  const depth = depthAt(t);
  const meterA = t < 396 ? 0 : t < DROP + 4 ? sm(396, 402, t) : 1 - sm(DROP + 4, DROP + 12, t);
  const mh = t < 492 ? mHeadA(Math.min(t, 483)) : null;
  return (
    <g>
      {views}
      {dropFlash > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill="#fffdf2" opacity={dropFlash} />}
      <Meter x={1040} y={350} label="DEPTH" value={fmtDepth(depth)} unit="M" a={meterA} anchor="end" fs={62} />
      <Meter x={40} y={350} label="DAY" value={String(dayAt(t))} a={t < 482 ? 0 : meterA} anchor="start" fs={62} />
      {mh && t < 474 && <Label at={[mh[0], mh[1] - 56 * clamp(S0 / HOLES[mHoleAt(t)].Z, 0.6, 1)]} text="MOTIVATION" col="#b9bfca" fs={44 * clamp(S0 / HOLES[mHoleAt(t)].Z / 1.4, 0.7, 1)} />}
      {t < 474 && (() => { const h = headW(dFigA(t).f); return <Label at={[h[0], Math.min(h[1] - 62, D_ROOT[1] - 60)]} text="DISCIPLINE" col={WHITE} />; })()}
      {mh && <Bubble l={LINES.noWater} t={t} head={[mh[0], mh[1] - 80]} minY={400} fs={56} />}
      {mh && (() => { const a: V = [mh[0], mh[1] - 80], k = t < 478 ? 0 : ease.inOut(clamp((t - 478) / 7)), b = k > 0 ? mHeadB(t) : a; return <Bubble l={LINES.haha} t={t} head={[lerp(a[0], b[0], k), lerp(a[1], b[1], k)]} minY={400} fs={52} />; })()}
      {t >= 780 && (() => { const h = mHeadD(t); return <Bubble l={LINES.tomorrow} t={t} head={[h[0] - 30, Math.min(h[1] - 170, 770)]} minY={580} fs={48} dx={-90} />; })()}
      <BigLine t={t} a={BEAT.caption} b={732} y={980} fs={78}><tspan fill={WHITE}>THE WATER WAS UNDER</tspan></BigLine>
      <BigLine t={t} a={BEAT.caption + 8} b={732} y={1076} fs={96}><tspan fill={WATER_L}>EVERY HOLE.</tspan></BigLine>
      <BigLine t={t} a={800} b={831} y={520} fs={104}><tspan fill={WHITE}>WHICH ONE ARE </tspan><tspan fill={GOLD}>YOU?</tspan></BigLine>
    </g>
  );
};
