// Scene 2 (plane) of "Your doubters are your future audience." — 228 frames (7.6 s). Quote: "They said it would never fly." /
// "Now they're looking up." (line 2 pops on t 86 = the music's 808 drop).
// t 0-24    TRY 1. A backyard field by day (grey). YOU sits in his homemade biplane (wooden truss, patched fabric wings, a
//           propeller) rolling down a wooden ramp; off the lip t 6.3, it nose-dives and digs in at t 11 (splinters, dust, the
//           propeller flies off, the near lower wing snaps and drops). The tail kicks up and falls back; YOU puts his hands on his
//           head. The 4 DOUBTERS (right, big) laugh doubled over pointing DOWN at the wreck; red "IT'LL NEVER FLY!" 14-34.
// t 24-36   TRY 2 (time-lapse cut): the plane is back on its wheels, patched; YOU pulls on a wrench at the engine (3 pulls).
// t 36-68   it rolls again, leaves the lip t 40.7, CLIMBS (progress!) nose-high, stalls; a wing snaps at t 48.7, it noses over and
//           sticks in the ground vertically at t 62 (splinters, dust). Bubble again 63-84.
// t 68-80   time-lapse: three wreck snapshots (68, 72, 76), each with its own splinters + dust; TRY rolls 3 -> 46.
// t 80-86   TRY 47: rolls down the ramp fast, lifts off the lip nose-up at t 84.6.
// t 86      FLIP (drop): flash + hard cut to an AIR SHOW at dusk. The finished plane (white, gold trim) ROARS in low from the
//           right over the crowd and the same 4 doubters (they duck one after another), trailing thick GOLD smoke.
// t 97-144  it pulls up into a loop-the-loop (closes at t 144); the camera tilts up with it; the 4 come up pointing UP at it, heads back.
// t 144-228 it climbs away up-left (still in frame at the end, small); the camera settles on the held end frame: the 4 big in the foreground (2 pointing up,
//           2 clapping), the gold loop over them; DOUBTERS -> AUDIENCE (gold) 152-164. Counter TRY 47 -> FLIGHT 1 (gold) on 86.
// Camera: steady wide with a slow push 0-86 (no shakes); 86-97 low on the crowd; 97-128 tilt up following the plane;
//         128-168 eases down to the end frame; 168-228 almost still (tiny push). One mild shake on the roar overhead (t 92).
// Sound cues (local frames): field ambience 0-86 · ramp roll rumble 0-6 · engine sputter 0-11 · crash crunch + splinters 11 ·
//   propeller clatter lands 28 · doubters laugh loop 0-86 (bursts 12, 63) · red bubble pops 14, 63 · cut ticks 24, 36 · wrench ratchet pulls 27, 31, 35
//   (clank on each) · ramp roll 36-41 · engine strains 41-49 · wing CRACK 49 · stall whine 50-61 · crash 62 · time-lapse cut
//   crashes 68, 72, 76 · counter ticks 68-80 · ramp roll + engine rev 80-86 · THE ROAR 86 (drop; flash) · engine overhead
//   doppler 90-97 · crowd gasp 92 · engine climb whine 97-118 · over the top 118 · crowd cheer swell 130 · loop closes 144 · applause from 148 ·
//   label morph ticks 152-164 · engine fades away 160-228.
import React from "react";
import { V, clamp, ease, lerp, lerpV, track } from "../../kit/core";
import { BONE, HIP_H, Hero, Pose, solvePose, mixPose } from "../../kit/hero";
import { Glow, Particles, Particle } from "../../kit/fx";
import { Bubble, Count, Doubter, DoubterKind, GOLD, GroupLabel, INK, Rings, YOU_LOOK, YouTag, bump, rnd, shake } from "./common";

const H = HIP_H, AR = BONE.uArm + BONE.fArm, D2R = Math.PI / 180;
const FLIP = 86, LEN = 228;
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
const rotV = (p: V, deg: number): V => { const a = deg * D2R, c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const herm = (t: number, t0: number, t1: number, x0: number, x1: number, v0: number, v1: number) => {
  const d = t1 - t0, u = clamp((t - t0) / d), u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * x0 + (u3 - 2 * u2 + u) * d * v0 + (-2 * u3 + 3 * u2) * x1 + (u3 - u2) * d * v1;
};
const P2 = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;

// ---------------------------------------------------------------- the plane (local: faces +x, origin = centre of gravity, y down)
const WHEEL: V = [62, 132], NOSE: V = [170, -2], HUB: V = [160, -3], TAIL_SMOKE: V = [-282, -6];
const DSP: V = [46, -28]; // far half-span seen at a slant
const PIL_S = 0.86 / 1.15; // the pilot's scale inside the plane
type PlaneSt = { c: V; rot: number; s: number; spin: number; inv?: boolean; fin?: boolean; propOff?: boolean; lowOff?: boolean; gearOff?: boolean; fold?: number; patched?: boolean; pilot?: Pose | null };
const toW = (st: PlaneSt, p: V): V => { const q = rotV([p[0] * st.s, p[1] * st.s * (st.inv ? -1 : 1)], st.rot); return [st.c[0] + q[0], st.c[1] + q[1]]; };
/** centre that puts local point `loc` on world point `at` */
const placeBy = (loc: V, rot: number, s: number, at: V): V => { const q = rotV([loc[0] * s, loc[1] * s], rot); return [at[0] - q[0], at[1] - q[1]]; };

const half = (x0: number, x1: number, y: number, dv: V) => `M${x1} ${y} L${x1 + dv[0]} ${y + dv[1]} L${x0 + dv[0]} ${y + dv[1]} L${x0} ${y} Z`;
const WingHalf: React.FC<{ x0: number; x1: number; y: number; dv: V; fin?: boolean; patched?: boolean; seed: number }> = ({ x0, x1, y, dv, fin, patched, seed }) => {
  const fab = fin ? "#f3f3f1" : "#d8d3c6", rib = fin ? "#c4c4c4" : "#9d9483";
  const px = lerp(x0, x1, 0.6) + dv[0] * 0.5, py = y + dv[1] * 0.5;
  return (
    <g>
      <path d={half(x0, x1, y, dv)} fill={fab} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      {[0.25, 0.5, 0.75].map((f) => <line key={f} x1={x0 + dv[0] * f} y1={y + dv[1] * f} x2={x1 + dv[0] * f} y2={y + dv[1] * f} stroke={rib} strokeWidth={2} />)}
      {fin && <path d={half(x0 + dv[0] * 0.82, x1 + dv[0] * 0.82, y + dv[1] * 0.82, [dv[0] * 0.18, dv[1] * 0.18])} fill={GOLD} stroke={INK} strokeWidth={2} />}
      {!fin && <rect x={lerp(x0, x1, 0.3 + 0.3 * rnd(seed)) + dv[0] * 0.4} y={y + dv[1] * 0.4 - 6} width={28} height={12} fill="#bdb39e" stroke="#6d6556" strokeWidth={1.5} />}
      {patched && <g stroke="#f7f7f7" strokeWidth={5} strokeLinecap="round"><line x1={px - 14} y1={py - 8} x2={px + 14} y2={py + 8} /><line x1={px - 14} y1={py + 8} x2={px + 14} y2={py - 8} /></g>}
      <line x1={x1} y1={y} x2={x1 + dv[0]} y2={y + dv[1]} stroke={INK} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
};
const pilotRoot = (p: Pose): V => [-125 - p.hip[0] * PIL_S, -4 - p.hip[1] * PIL_S];

const Plane: React.FC<{ st: PlaneSt; t: number }> = ({ st, t }) => {
  const { fin, patched } = st, fold = st.fold ?? 0;
  const wood = "#8c7b62", woodD = "#5e5242", fab = fin ? "#f3f3f1" : "#d8d3c6";
  const nearUp: V = lerpV([-DSP[0], -DSP[1]], [-6, -74], fold);
  const strut = (x: number, k: number, key: string) => <line key={key} x1={x + DSP[0] * k} y1={36 + DSP[1] * k} x2={x + 20 + DSP[0] * k} y2={-120 + DSP[1] * k} stroke={fin ? "#555" : wood} strokeWidth={6} strokeLinecap="round" />;
  const fuse = "M150 -30 L-40 -36 L-270 -18 L-270 2 L-40 34 L150 28 Z";
  const a = t * 2.3, pr = st.pilot ? pilotRoot(st.pilot) : null;
  return (
    <g transform={`translate(${P2(st.c)}) rotate(${st.rot.toFixed(2)}) scale(${st.s} ${st.inv ? -st.s : st.s})`}>
      {/* far halves */}
      <WingHalf x0={-50} x1={112} y={36} dv={DSP} fin={fin} seed={1} />
      <WingHalf x0={-30} x1={128} y={-120} dv={DSP} fin={fin} seed={2} />
      {strut(-6, 0.85, "f1")}{strut(78, 0.85, "f2")}
      <path d={half(-296, -232, -8, [DSP[0] * 0.5, DSP[1] * 0.5])} fill={fab} stroke={INK} strokeWidth={3} />
      {!st.gearOff && <g><line x1={100} y1={28} x2={78} y2={94} stroke={woodD} strokeWidth={6} /><circle cx={78} cy={94} r={26} fill="#1c1c20" stroke={INK} strokeWidth={3} /></g>}
      {/* pilot (his hips hide inside the fuselage) */}
      {st.pilot && pr && <Hero x={pr[0]} y={pr[1]} s={PIL_S} pose={st.pilot} look={YOU_LOOK} shadow={0} />}
      {/* fuselage */}
      {fin ? <g>
        <path d={fuse} fill="#f1f1ef" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <path d="M150 -2 L-40 -4 L-270 -9 L-270 -3 L-40 6 L150 8 Z" fill={GOLD} stroke={INK} strokeWidth={2} />
        <path d="M-270 -18 L-286 -94 L-250 -98 L-226 -24 Z" fill="#f1f1ef" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <path d="M-280 -66 L-284 -88 L-252 -92 L-244 -70 Z" fill={GOLD} stroke={INK} strokeWidth={2} />
        <path d="M110 -30 Q150 -32 158 -18 L160 14 Q150 30 110 28 Z" fill="#2a2b30" stroke={INK} strokeWidth={3} />
        <path d="M158 -18 Q182 -6 158 12 Z" fill={GOLD} stroke={INK} strokeWidth={2.5} />
        <path d="M-150 -32 L-96 -34 L-84 -58 L-74 -36" fill="none" stroke="#bfd0d8" strokeWidth={4} />
      </g> : <g>
        <path d="M-40 -36 L-270 -18 L-270 2 L-40 34 Z" fill={fab} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        {[-80, -130, -180, -230].map((x) => <line key={x} x1={x} y1={-34 + (x + 40) * -0.08} x2={x} y2={32 + (x + 40) * 0.14} stroke="#a89e8a" strokeWidth={2} />)}
        <rect x={-210} y={-14} width={34} height={20} fill="#bdb39e" stroke="#6d6556" strokeWidth={1.5} />
        <path d="M150 -30 L-40 -36 M150 28 L-40 34" stroke={woodD} strokeWidth={9} strokeLinecap="round" />
        <path d="M150 -30 L-40 -36 M150 28 L-40 34" stroke={wood} strokeWidth={5} strokeLinecap="round" />
        {[100, 50, 5, -40].map((x, k) => <g key={x}>
          <line x1={x} y1={-32} x2={x} y2={31} stroke={wood} strokeWidth={5} />
          {k < 3 && <line x1={x} y1={k % 2 ? -32 : 31} x2={x - 45} y2={k % 2 ? 32 : -34} stroke={wood} strokeWidth={3.5} />}
        </g>)}
        <path d="M-270 -18 L-286 -94 L-250 -98 L-226 -24 Z" fill={fab} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <line x1={-262} y1={-20} x2={-276} y2={-92} stroke="#9d9483" strokeWidth={2} />
        <rect x={112} y={-26} width={38} height={48} rx={4} fill="#3a3b40" stroke={INK} strokeWidth={3} />
        {[-16, -6, 4, 14].map((y) => <line key={y} x1={116} y1={y} x2={146} y2={y} stroke="#6c6f76" strokeWidth={3} />)}
      </g>}
      {/* cabane struts, tail skid, gear */}
      <line x1={14} y1={-35} x2={18} y2={-118} stroke={fin ? "#555" : wood} strokeWidth={5} />
      <line x1={84} y1={-32} x2={90} y2={-118} stroke={fin ? "#555" : wood} strokeWidth={5} />
      <line x1={-262} y1={2} x2={-272} y2={22} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      {!st.gearOff ? <g>
        <line x1={40} y1={30} x2={62} y2={106} stroke={fin ? "#444" : woodD} strokeWidth={7} strokeLinecap="round" />
        <line x1={96} y1={28} x2={62} y2={106} stroke={fin ? "#444" : woodD} strokeWidth={7} strokeLinecap="round" />
        <circle cx={62} cy={106} r={26} fill="#1c1c20" stroke={INK} strokeWidth={3} /><circle cx={62} cy={106} r={9} fill={fin ? GOLD : "#8a8a90"} stroke={INK} strokeWidth={2} />
      </g> : <g><line x1={40} y1={30} x2={52} y2={56} stroke={woodD} strokeWidth={7} strokeLinecap="round" /><line x1={96} y1={28} x2={84} y2={54} stroke={woodD} strokeWidth={7} strokeLinecap="round" /></g>}
      {/* near halves */}
      {!st.lowOff ? <WingHalf x0={-50} x1={112} y={36} dv={[-DSP[0], -DSP[1]]} fin={fin} patched={patched} seed={3} />
        : <path d="M-50 36 L112 36 L100 46 L84 40 L66 50 L40 42 L14 52 L-12 42 L-34 50 Z" fill="#d8d3c6" stroke={INK} strokeWidth={3} />}
      <path d={half(-296, -232, -8, [-DSP[0] * 0.5, -DSP[1] * 0.5])} fill={fab} stroke={INK} strokeWidth={3} />
      {fold < 0.05 && !st.lowOff && <g>{strut(-6, -0.85, "n1")}{strut(78, -0.85, "n2")}</g>}
      <WingHalf x0={-30} x1={128} y={-120} dv={nearUp} fin={fin} patched={patched} seed={4} />
      {fold > 0.05 && <path d="M-30 -120 l12 10 l10 -12 l14 12 l12 -10 l16 12 l14 -12" fill="none" stroke={INK} strokeWidth={3} />}
      {/* propeller */}
      {st.propOff ? <path d="M156 -12 L166 -16 L170 8 L158 10 Z" fill="#6e5a40" stroke={INK} strokeWidth={2.5} />
        : st.spin > 0.05 ? <g>
          <ellipse cx={HUB[0] + 6} cy={HUB[1]} rx={9} ry={92} fill="#9a9aa0" opacity={0.28 * st.spin} />
          <line x1={HUB[0] + 6} y1={HUB[1] - 88 * Math.cos(a)} x2={HUB[0] + 6} y2={HUB[1] + 88 * Math.cos(a)} stroke={fin ? "#2a2b30" : "#6e5a40"} strokeWidth={7} strokeLinecap="round" opacity={0.55} />
          <line x1={HUB[0] + 6} y1={HUB[1] - 88 * Math.sin(a)} x2={HUB[0] + 6} y2={HUB[1] + 88 * Math.sin(a)} stroke={fin ? "#2a2b30" : "#6e5a40"} strokeWidth={7} strokeLinecap="round" opacity={0.3} />
        </g> : <path d={`M${HUB[0] + 4} ${HUB[1] - 86} L${HUB[0] + 12} ${HUB[1] - 84} L${HUB[0] + 10} ${HUB[1] + 86} L${HUB[0] + 2} ${HUB[1] + 84} Z`} fill="#6e5a40" stroke={INK} strokeWidth={3} />}
      <circle cx={HUB[0] + 6} cy={HUB[1]} r={7} fill="#3a3b40" stroke={INK} strokeWidth={2} />
    </g>
  );
};

// ---------------------------------------------------------------- shared bits
const Puff: React.FC<{ at: V; age: number; n?: number; r0?: number; r1?: number; dur?: number; seed?: number; col: string; a?: number; up?: number; spread?: number }> = ({ at, age, n = 7, r0 = 10, r1 = 50, dur = 28, seed = 1, col, a = 0.55, up = 30, spread = 70 }) => {
  if (age < 0 || age > dur) return null;
  const u = age / dur, e = 1 - Math.pow(1 - u, 2);
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const ang = (rnd(seed * 31 + i) - 0.5) * Math.PI * 1.3, d = spread * e * (0.5 + rnd(seed * 17 + i));
        return <circle key={i} cx={at[0] + Math.sin(ang) * d} cy={at[1] - Math.cos(ang) * d * 0.5 - up * e} r={lerp(r0, r1, e) * (0.7 + 0.5 * rnd(seed * 7 + i))} fill={col} opacity={a * (1 - u) * (u < 0.08 ? u / 0.08 : 1)} />;
      })}
    </g>
  );
};
const drawSplinter = (p: Particle) => (
  <g transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.rot.toFixed(0)}) scale(${p.s})`} opacity={p.a}>
    {p.i % 3 === 0 ? <path d="M-12 -7 L10 -9 L13 6 L-9 8 Z" fill="#d8d3c6" stroke={INK} strokeWidth={2} /> : <rect x={-17} y={-3.5} width={34} height={7} rx={1.5} fill="#8c7b62" stroke={INK} strokeWidth={2} />}
  </g>
);
type Cam = { z: number; F: V; C: V; sh: V };
const camT = (c: Cam) => `translate(${c.C[0] + c.sh[0]} ${c.C[1] + c.sh[1]}) scale(${c.z}) translate(${-c.F[0]} ${-c.F[1]})`;
const camP = (c: Cam, p: V): V => [c.C[0] + c.sh[0] + (p[0] - c.F[0]) * c.z, c.C[1] + c.sh[1] + (p[1] - c.F[1]) * c.z];
/** world joints of a hero */
const WJ = (x: number, y: number, pose: Pose, flip: boolean, s: number) => {
  const j = solvePose(pose), k = flip ? -1 : 1, w = (p: V): V => [x + k * p[0] * s, y + p[1] * s];
  return { head: w(j.head), sh: w(j.sh), wN: w(j.wN), wF: w(j.wF), hip: w(j.hip) };
};
const handTo = (base: Pose, x: number, y: number, flip: boolean, s: number, tN: V, tF?: V): Pose => {
  const sh = solvePose(base).sh, k = flip ? -1 : 1, loc = (q: V): V => [((q[0] - x) * k) / s - sh[0], (q[1] - y) / s - sh[1]];
  return { ...base, hN: loc(tN), hF: tF ? loc(tF) : base.hF };
};

// ================================================================ PART A: the backyard
const GY = 1700, PS = 1.15, YS = 0.86;
const Crash: React.FC<{ t: number; t0: number; at: V; seed: number; big?: boolean }> = ({ t, t0, at, seed, big }) => (
  <g>
    <Puff at={[at[0], at[1] - 10]} age={t - t0} n={big ? 10 : 8} r0={14} r1={big ? 80 : 64} dur={big ? 34 : 26} seed={seed} col="#b9b6ae" a={0.6} up={50} spread={big ? 120 : 90} />
    <Particles f={t} f0={t0} n={big ? 22 : 16} at={at} seed={seed} speed={[6, 16]} cone={150} dir={0} gravity={1.1} drag={0.97} life={[18, 30]} spin={14} size={[0.8, 1.2]} draw={drawSplinter} floor={GY + 10} />
  </g>
);
const ALPHA = 28, DIR: V = [Math.cos(ALPHA * D2R), Math.sin(ALPHA * D2R)], LIP: V = [380, 1640];
const deck = (s: number): V => [LIP[0] + DIR[0] * s, LIP[1] + DIR[1] * s];
const onDeck = (s: number) => ({ c: placeBy(WHEEL, ALPHA, PS, deck(s)), rot: ALPHA });
const lipT = (s0: number, v0: number, a: number) => (-v0 + Math.sqrt(v0 * v0 - 4 * a * s0)) / (2 * a);
type Fly = (t: number) => { c: V; rot: number };
const noseY = (f: { c: V; rot: number }) => f.c[1] + rotV([NOSE[0] * PS, NOSE[1] * PS], f.rot)[1];
const solveCrash = (fly: Fly, from: number) => {
  let t = from;
  while (t < from + 40 && noseY(fly(t)) < GY + 4) t += 0.05;
  const f = fly(t);
  return { tc: t, rotC: f.rot, P: [f.c[0] + rotV([NOSE[0] * PS, NOSE[1] * PS], f.rot)[0], GY + 4] as V };
};
/** after a crash the nose stays dug in and the body pivots about it */
const dug = (P: V, rot: number) => ({ c: placeBy(NOSE, rot, PS, P), rot });

// TRY 1: rolling at t 0, off the lip, nose-dive
const T1 = { s0: -150, v0: 18, a: 0.9 };
const T1L = lipT(T1.s0, T1.v0, T1.a), V1 = T1.v0 + 2 * T1.a * T1L;
const fly1: Fly = (t) => {
  if (t < T1L) return onDeck(T1.s0 + T1.v0 * t + T1.a * t * t);
  const u = t - T1L, c0 = onDeck(0).c;
  return { c: [c0[0] + V1 * DIR[0] * u, c0[1] + V1 * DIR[1] * u + 0.75 * u * u], rot: ALPHA + 3.2 * u + 0.45 * u * u };
};
const C1 = solveCrash(fly1, T1L), TC1 = C1.tc;
const rot1 = (t: number) => track(t - TC1, [{ f: 0, v: C1.rotC }, { f: 4, v: C1.rotC + 24, e: "out" }, { f: 10, v: 54 }, { f: 13, v: 57 }, { f: 16, v: 54 }]);

// TRY 2: from t 36, climbs nose-high, stalls, a wing snaps, noses over into the ground
const T2S = 36, T2 = { s0: -170, v0: 32, a: 0.9 };
const T2L = T2S + lipT(T2.s0, T2.v0, T2.a), V2 = T2.v0 + 2 * T2.a * (T2L - T2S), SNAP = T2L + 8;
const PEAK: V = [onDeck(0).c[0] + 80, onDeck(0).c[1] - 120];
const fly2: Fly = (t) => {
  if (t < T2L) { const u = t - T2S; return onDeck(T2.s0 + T2.v0 * u + T2.a * u * u); }
  const c0 = onDeck(0).c;
  if (t < SNAP) return { c: [herm(t, T2L, SNAP, c0[0], PEAK[0], V2 * DIR[0], 4), herm(t, T2L, SNAP, c0[1], PEAK[1], V2 * DIR[1], -2)], rot: lerp(ALPHA, -25, sm(T2L, T2L + 6, t)) + 2 * Math.sin(t * 0.9) };
  const u = t - SNAP, r0 = -25 + 2 * Math.sin(SNAP * 0.9);
  return { c: [PEAK[0] + 3 * u, PEAK[1] - 2 * u + u * u], rot: r0 + 2 * u + 0.48 * u * u };
};
const C2 = solveCrash(fly2, SNAP), TC2 = C2.tc;
const rot2 = (t: number) => track(t - TC2, [{ f: 0, v: C2.rotC }, { f: 3, v: C2.rotC + 9, e: "out" }, { f: 8, v: 91 }, { f: 12, v: 96 }]);

// time-lapse wrecks + TRY 47
const LAPSE = [68, 72, 76], T47 = 80;
const WRECKS: { P: V; rot: number; belly?: boolean }[] = [{ P: [610, GY + 4], rot: 64 }, { P: [520, GY], rot: 3, belly: true }, { P: [700, GY + 4], rot: 38 }];
const T47P = { s0: -230, v0: 44, a: 1.2 };
const T47L = T47 + lipT(T47P.s0, T47P.v0, T47P.a), V47 = T47P.v0 + 2 * T47P.a * (T47L - T47);
const REST_AT = placeBy(WHEEL, -18, PS, [450, GY]); // the plane on its wheels for the repair

// pilot poses (seated, in the plane)
const P_GO: Pose = { hip: [0, -60], lean: 12, head: -10, hN: [66, 44], hF: [56, 50], elbow: 1, fN: [118, 10], fF: [108, 14] };
const P_JOLT: Pose = { hip: [0, -60], lean: 52, head: 22, hN: [96, 30], hF: [84, 40], elbow: 1, fN: [118, 10], fF: [108, 14] };
const P_HEAD: Pose = { hip: [0, -60], lean: 24, head: 30, hN: [6, -50], hF: [16, -58], elbow: -1, fN: [118, 10], fF: [108, 14] };
const P_SLUMP: Pose = { hip: [0, -60], lean: 38, head: 44, hN: [40, 96], hF: [30, 100], elbow: 1, fN: [118, 10], fF: [108, 14] };
const P_WAVE: Pose = { hip: [0, -60], lean: -6, head: -14, hN: [34, -AR + 16], hF: [60, 48], elbow: 1, fN: [118, 10], fF: [108, 14] };

type AState = { st: PlaneSt; mode: "fly" | "repair" };
const planeA = (t: number): AState => {
  const base = { s: PS, spin: 1 };
  if (t < 24) {
    if (t < TC1) { const f = fly1(t); return { mode: "fly", st: { ...base, ...f, pilot: P_GO } }; }
    const u = t - TC1, pil = u < 2 ? mixPose(P_GO, P_JOLT, u / 2) : u < 7 ? mixPose(P_JOLT, P_HEAD, ease.inOut((u - 3) / 4)) : P_HEAD;
    return { mode: "fly", st: { ...base, ...dug(C1.P, rot1(t)), spin: 0, propOff: true, lowOff: true, pilot: pil } };
  }
  if (t < T2S) return { mode: "repair", st: { c: REST_AT, rot: -18, s: PS, spin: 0, patched: true, pilot: null } };
  if (t < LAPSE[0]) {
    if (t < TC2) { const f = fly2(t); return { mode: "fly", st: { ...base, ...f, patched: true, fold: sm(SNAP, SNAP + 3, t), pilot: t < SNAP ? P_GO : mixPose(P_GO, P_HEAD, sm(SNAP + 1, SNAP + 5, t)) } }; }
    return { mode: "fly", st: { ...base, ...dug(C2.P, rot2(t)), spin: 0, propOff: true, fold: 1, patched: true, pilot: mixPose(P_HEAD, P_SLUMP, sm(TC2 + 3, TC2 + 8, t)) } };
  }
  if (t < T47) {
    const k = Math.min(2, Math.floor((t - LAPSE[0]) / 4)), w = WRECKS[k];
    if (w.belly) return { mode: "fly", st: { c: placeBy([0, 40], w.rot, PS, [w.P[0], w.P[1]]), rot: w.rot, s: PS, spin: 0, propOff: true, gearOff: true, lowOff: true, pilot: P_HEAD } };
    return { mode: "fly", st: { ...base, ...dug(w.P, w.rot), spin: 0, propOff: k === 0, lowOff: k === 2, fold: k === 2 ? 1 : 0, pilot: k === 0 ? P_SLUMP : P_HEAD } };
  }
  if (t < T47L) { const u = t - T47; return { mode: "fly", st: { ...base, ...onDeck(T47P.s0 + T47P.v0 * u + T47P.a * u * u), pilot: P_GO } }; }
  const u = t - T47L, c0 = onDeck(0).c;
  return { mode: "fly", st: { ...base, c: [c0[0] + V47 * DIR[0] * u, c0[1] + V47 * DIR[1] * u - 1.4 * u * u], rot: ALPHA - 10 * u, pilot: P_GO } };
};

// the doubters (face left, point down at the wreck)
const DXA = [885, 970, 1055, 1140], DYA = [GY, GY + 10, GY, GY + 12], DSA = 0.86;
const JABS = [TC1, TC2, ...LAPSE];
const jabAt = (t: number, i: number) => {
  let j = 0;
  for (const f of JABS) {
    const u = t - f - 1 - i * 0.7;
    if (u > -3 && u < 0) j = Math.min(j, -0.6 * Math.sin(((u + 3) / 3) * Math.PI * 0.5));
    else if (u >= 0 && u < 14) j = Math.max(j, u < 3 ? ease.out(u / 3) : 1 - ease.inOut((u - 3) / 11));
  }
  return j;
};
const laughA = (t: number, i: number, kind: number): Pose => {
  const n = JABS.filter((f) => t >= f).length, I = Math.min(1.5, 0.9 + 0.15 * n);
  const lt = t + (clamp(t, 66, 80) - 66) * 1.4; // faster in the time-lapse
  const ph = lt * 0.55 + i * 1.9, d = 0.5 + 0.5 * Math.sin(ph), jab = jabAt(t, i);
  const lean = lerp(-10, 40, d) * (0.6 + 0.4 * Math.min(1, I)) + jab * 12, L = lean * D2R;
  const head = lerp(-28, 22, d) - jab * 6;
  const hip: V = [lerp(6, -14, d) - jab * 6, -H + lerp(2, 24, d) * I];
  const down = t >= 24 && t < 36 ? 18 : 40; // at YOU during the repair, at the wreck otherwise
  const aim = (down + 10 * d - 4 * jab) * D2R, rl = lerp(104, 141, clamp(0.45 + 0.55 * jab + 0.2 * d));
  const hN: V = [Math.cos(aim) * rl, Math.sin(aim) * rl];
  let hF: V = [-Math.sin(L) * 72 + Math.cos(L) * 30, Math.cos(L) * 72 + Math.sin(L) * 30];
  if (kind === 1) { const a = L + head * 0.7 * D2R; hF = [Math.sin(a) * 40 + Math.cos(a) * 34, -Math.cos(a) * 40 + Math.sin(a) * 34 + 8]; }
  if (kind === 3) { const sl = Math.abs(Math.sin(ph * 2)); hF = [-Math.sin(L) * 124 + 38, Math.cos(L) * 124 + 64 - 26 * sl]; }
  return { hip, lean, head, hN, hF, elbow: 1, fN: [30, 0], fF: [-28, 0] };
};

// YOU at the repair: standing right of the nose, facing left, pulling a wrench on the propeller hub
const YX = 600, YY = GY + 14;
const hubRest = toW({ c: REST_AT, rot: -18, s: PS, spin: 0 }, HUB);
const WORK: Pose = { hip: [0, -H + 12], lean: 20, head: 18, hN: [60, 0], hF: [30, 60], elbow: 1, fN: [34, 0], fF: [-36, 0] };
const youRepair = (t: number) => {
  const k = clamp(Math.floor((t - 25) / 4), 0, 2), p = t - 25 - k * 4;
  const pull = t < 25 ? 0 : p < 2.5 ? ease.in(p / 2.5) : 1 - ease.inOut((p - 2.5) / 1.5);
  const hand: V = [hubRest[0] + lerp(30, 44, pull), hubRest[1] + lerp(-70, 50, pull)];
  const pose = handTo({ ...WORK, lean: WORK.lean + 14 * pull, hip: [0, -H + 12 + 16 * pull] }, YX, YY, true, YS, hand, [hubRest[0] + 70, hubRest[1] + 70]);
  return { pose, hand, pull };
};
const CLANKS = [27.5, 31.5, 35.5];

// the falling pieces after TRY 1
const st1 = (): PlaneSt => ({ ...dug(C1.P, C1.rotC), s: PS, spin: 0 });
const propPiece = (t: number) => {
  const u = t - TC1, h0 = toW(st1(), HUB), fl = 17;
  if (u < fl) return { p: [h0[0] + 10 * u, h0[1] - 16 * u + 0.94 * u * u] as V, rot: u * 40 };
  const g = Math.min(u - fl, 8);
  return { p: [h0[0] + 10 * fl + 4 * g - 0.25 * g * g, GY + 6] as V, rot: fl * 40 + g * 10 };
};
const wingPiece = (t: number) => {
  const u = t - TC1, p0 = toW(st1(), [30, 50]);
  const land = Math.max(1, Math.sqrt(Math.max(0, GY - 8 - p0[1]) / 0.7));
  const uu = Math.min(u, land);
  return { p: [p0[0] - 4 * uu, p0[1] + 0.7 * uu * uu] as V, rot: lerp(C1.rotC, 6, clamp(uu / land)) };
};
const PropBlade: React.FC<{ p: V; rot: number }> = ({ p, rot }) => (
  <g transform={`translate(${P2(p)}) rotate(${rot})`}><rect x={-96} y={-6} width={192} height={12} rx={6} fill="#6e5a40" stroke={INK} strokeWidth={3} /><circle r={8} fill="#3a3b40" /></g>
);

const WorldA: React.FC<{ t: number }> = ({ t }) => {
  const A = planeA(t);
  const crashes = JABS.filter((f) => t >= f).length;
  return (
    <g>
      <defs><linearGradient id="dbp-skyA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5f636a" /><stop offset="1" stopColor="#9a9da2" /></linearGradient></defs>
      <rect x={-800} y={-400} width={2800} height={2000} fill="url(#dbp-skyA)" />
      {[[120, 900, 1.4], [760, 820, 1.1], [1150, 1000, 1.3]].map(([x, y, s], k) => <g key={k} opacity={0.5}>{[0, 1, 2].map((q) => <ellipse key={q} cx={x + (q - 1) * 80 * s} cy={y - (q === 1 ? 26 : 0) * s} rx={90 * s} ry={40 * s} fill="#b4b6ba" />)}</g>)}
      <path d="M-800 1480 Q-300 1380 200 1440 Q600 1400 1000 1430 Q1400 1390 2000 1450 L2000 1600 L-800 1600 Z" fill="#4b4f54" />
      {/* tree line + shed */}
      {Array.from({ length: 16 }, (_, k) => { const x = -300 + k * 110 + rnd(k) * 40, r = 60 + rnd(k * 3) * 40; return <circle key={k} cx={x} cy={1520 - r * 0.6} r={r} fill="#3c4044" stroke={INK} strokeWidth={3} />; })}
      <rect x={-800} y={1500} width={2800} height={70} fill="#3c4044" />
      <g>
        <rect x={170} y={1380} width={250} height={180} fill="#55585d" stroke={INK} strokeWidth={4} />
        <path d="M150 1384 L295 1300 L440 1384 Z" fill="#33363a" stroke={INK} strokeWidth={4} />
        <rect x={250} y={1430} width={100} height={130} fill="#1b1c1f" stroke={INK} strokeWidth={3} />
      </g>
      {/* field */}
      <rect x={-800} y={1560} width={2800} height={800} fill="#6e716d" />
      <rect x={-800} y={1560} width={2800} height={10} fill="#5a5d5a" />
      {Array.from({ length: 60 }, (_, k) => { const x = -200 + rnd(k * 2.1) * 1600, y = 1580 + rnd(k * 4.3) * 420; return <path key={k} d={`M${x} ${y} l-5 -14 M${x + 4} ${y} l1 -16 M${x + 8} ${y} l6 -12`} stroke="#4e514e" strokeWidth={2.5} />; })}
      <ellipse cx={640} cy={GY + 8} rx={240} ry={26} fill="#7d776b" opacity={0.8} />
      {/* wreck pile: grows with every crash */}
      {Array.from({ length: Math.min(14, crashes * 3) }, (_, k) => <g key={k} transform={`translate(${480 + rnd(k * 3.3) * 300} ${GY + 6 + rnd(k * 1.7) * 30}) rotate(${(rnd(k) - 0.5) * 60})`}>
        {k % 3 === 0 ? <path d="M-16 -6 L14 -8 L18 6 L-12 8 Z" fill="#d8d3c6" stroke={INK} strokeWidth={2} /> : <rect x={-22} y={-4} width={44} height={8} fill="#8c7b62" stroke={INK} strokeWidth={2} />}
      </g>)}
      {/* ramp */}
      <path d={`M${P2(deck(-900))} L${P2(deck(0))} L${LIP[0]} ${LIP[1] + 22} L${deck(-900)[0]} ${deck(-900)[1] + 22} Z`} fill="#8c7b62" stroke={INK} strokeWidth={4} />
      {[-120, -380, -640].map((s) => { const p = deck(s); return <g key={s}>
        <rect x={p[0] - 8} y={p[1] + 20} width={16} height={GY - p[1] - 20} fill="#6e5f4a" stroke={INK} strokeWidth={3} />
        <line x1={p[0]} y1={p[1] + 40} x2={p[0] + 110} y2={GY} stroke="#6e5f4a" strokeWidth={6} />
      </g>; })}
      {[-860, -700, -540, -380, -220, -60].map((s) => { const p = deck(s); return <line key={s} x1={p[0]} y1={p[1]} x2={p[0]} y2={p[1] + 22} stroke="#5e5242" strokeWidth={2.5} />; })}
      {/* toolbox */}
      <rect x={280} y={GY - 40} width={90} height={42} fill="#2e2f33" stroke={INK} strokeWidth={3} /><path d="M305 1660 Q325 1640 345 1660" fill="none" stroke={INK} strokeWidth={5} />
      {/* the plane */}
      <Plane st={A.st} t={t} />
      {/* crash fx */}
      {t >= TC1 && t < 24 && <g>
        {(() => { const w = wingPiece(t); return <g transform={`translate(${P2(w.p)}) rotate(${w.rot}) scale(${PS})`}><path d={half(-80, 80, 0, [-DSP[0], -DSP[1]])} fill="#d8d3c6" stroke={INK} strokeWidth={3} /></g>; })()}
        <PropBlade {...propPiece(t)} />
        <Crash t={t} t0={TC1} at={C1.P} seed={11} big />
      </g>}
      {t >= 24 && t < 68 && <PropBlade {...propPiece(40)} />}
      {t >= TC2 && t < 68 && <Crash t={t} t0={TC2} at={C2.P} seed={23} big />}
      {LAPSE.map((f, k) => t >= f && t < f + 4 && <Crash key={k} t={t + 4} t0={f} at={WRECKS[k].P} seed={31 + k} />)}
      {t >= SNAP && t < SNAP + 10 && <Particles f={t} f0={SNAP} n={8} at={toW(planeA(SNAP + 0.5).st, [10, -130])} seed={41} speed={[3, 9]} cone={200} gravity={1} life={[10, 18]} draw={drawSplinter} />}
      {/* YOU at the repair */}
      {A.mode === "repair" && (() => {
        const y = youRepair(t), j = WJ(YX, YY, y.pose, true, YS);
        return <g>
          <Hero x={YX} y={YY} s={YS} flip pose={y.pose} look={YOU_LOOK} shadow={0.35} />
          <line x1={hubRest[0]} y1={hubRest[1]} x2={j.wN[0]} y2={j.wN[1]} stroke={INK} strokeWidth={13} strokeLinecap="round" />
          <line x1={hubRest[0]} y1={hubRest[1]} x2={j.wN[0]} y2={j.wN[1]} stroke="#a9acb2" strokeWidth={7} strokeLinecap="round" />
          <circle cx={hubRest[0]} cy={hubRest[1]} r={13} fill="none" stroke="#a9acb2" strokeWidth={7} />
          {CLANKS.map((c) => t >= c && t < c + 3 && <g key={c}>{Array.from({ length: 6 }, (_, q) => { const an = q * 1.05 + c, l = 14 + 18 * (t - c); return <line key={q} x1={hubRest[0] + Math.cos(an) * 10} y1={hubRest[1] + Math.sin(an) * 10} x2={hubRest[0] + Math.cos(an) * l} y2={hubRest[1] + Math.sin(an) * l} stroke="#fff6c8" strokeWidth={3} strokeLinecap="round" />; })}</g>)}
        </g>;
      })()}
      {/* the doubters */}
      {DXA.map((x, i) => <Doubter key={i} kind={i as DoubterKind} x={x} y={DYA[i]} s={DSA} flip pose={laughA(t, i, i)} shadow={0.35} />)}
    </g>
  );
};
const camA = (t: number): Cam => {
  const u = sm(0, 86, t);
  return { z: lerp(1.1, 1.14, u), F: lerpV([705, 1640], [715, 1640], u), C: [540, 1640], sh: [0, 0] };
};

// ================================================================ PART B: the air show
const GB = 1830, DXB = [210, 430, 650, 870], DYB = [GB, GB + 12, GB, GB + 16], DSB = 0.9;
const RL = 285, DT = 0.25;
type PP = { x: number; y: number; th: number; s: number };
const PATH = (() => {
  const out: PP[] = [];
  let x = 1150, y = 1150, th = 172, acc = 0, phase = 0, tExit = 1e9;
  for (let k = 0; ; k++) {
    const t = FLIP + k * DT;
    if (t > LEN + 2) break;
    let v = 0;
    if (phase === 0 && t >= 97) phase = 1;
    if (phase === 0) { v = lerp(60, 48, clamp((t - FLIP) / 11)); th = lerp(172, 180, sm(FLIP, 96, t)); }
    if (phase === 1) {
      const f = acc / 360; v = 47 - 16 * Math.sin(Math.PI * f) ** 2;
      acc += (v / RL / D2R) * DT; th = 180 + acc;
      if (acc >= 360) { phase = 2; tExit = t; th = 540; }
    }
    if (phase === 2) { const u = t - tExit; v = 24 * Math.exp(-u / 18) + 2; th = 540 + 45 * ease.inOut(clamp(u / 20)); }
    const s = t < tExit ? lerp(1.3, 0.95, sm(96, 110, t)) : lerp(0.95, 0.5, ease.out(clamp((t - tExit) / 70)));
    out.push({ x, y, th, s });
    x += v * Math.cos(th * D2R) * DT; y += v * Math.sin(th * D2R) * DT;
  }
  return out;
})();
const pathAt = (t: number): PP => {
  const f = clamp((t - FLIP) / DT, 0, PATH.length - 1), i = Math.floor(f), u = f - i, a = PATH[i], b = PATH[Math.min(PATH.length - 1, i + 1)];
  return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), th: lerp(a.th, b.th, u), s: lerp(a.s, b.s, u) };
};
const plB = (t: number): PlaneSt => { const p = pathAt(t); return { c: [p.x, p.y], rot: p.th, s: p.s, spin: 1, inv: true, fin: true, pilot: t < 99 || t > 165 ? P_WAVE : P_GO }; };
const smokeAt = (t: number): V => toW(plB(t), TAIL_SMOKE);

const camB = (t: number): Cam => {
  const K0: Cam = { z: 1.12, F: [600, 1330], C: [540, 1150], sh: [0, 0] };
  let py = 0; for (let k = 0; k < 6; k++) py += pathAt(t - 3 - k).y; py /= 6;
  const TR: Cam = { z: 1.05, F: [560, clamp(py + 240, 880, 1330)], C: [540, 1150], sh: [0, 0] };
  const E: Cam = { z: lerp(0.96, 0.985, sm(170, 228, t)), F: [540, 1113], C: [540, 1150], sh: [0, 0] };
  const mixC = (a: Cam, b: Cam, u: number): Cam => ({ z: lerp(a.z, b.z, u), F: lerpV(a.F, b.F, u), C: a.C, sh: [0, 0] });
  const c = mixC(mixC(K0, TR, sm(97, 112, t)), E, sm(128, 168, t));
  return { ...c, sh: shake(t, 92, 9, 12) };
};

const LOOK_PT = (t: number, x: number, y: number, bounce: number): Pose => {
  const base: Pose = { hip: [0, -H - bounce], lean: -14, head: -40, hN: [60, -110], hF: [-10, AR - 24], elbow: 1, fN: [24, -bounce], fF: [-26, -bounce] };
  const sh = WJ(x, y, base, true, DSB).sh, p = pathAt(t - 2), dx = p.x - sh[0], dy = p.y - sh[1], L = Math.hypot(dx, dy) || 1;
  return { ...base, hN: [(-dx / L) * 136, (dy / L) * 136] };
};
const DUCK: Pose = { hip: [-6, -H + 56], lean: 34, head: 34, hN: [10, -58], hF: [22, -50], elbow: -1, fN: [44, 0], fF: [-46, 0] };
const CROSSED: Pose = { hip: [0, -H], lean: -4, head: 6, hN: [34, 46], hF: [42, 40], elbow: 1, fN: [18, 0], fF: [-18, 0] };
const JAW: Pose = { hip: [-20, -H + 10], lean: -20, head: -44, hN: [14, -72], hF: [40, -60], elbow: -1, fN: [40, 0], fF: [-56, 0] };
const doubterB = (t: number, i: number): Pose => {
  const x = DXB[i], y = DYB[i], tD = [100, 98, 95, 92][i];
  const look = LOOK_PT(t, x, y, 0);
  const o = Math.abs(Math.sin(((t - 150) / 9.5) * Math.PI));
  const clap: Pose = { hip: [0, -H], lean: -8, head: -40, hN: [60 + 16 * o, -64 - 6 * o], hF: [52 - 16 * o, -58 + 4 * o], elbow: 1, fN: [22, 0], fF: [-22, 0] };
  const b = Math.abs(Math.sin(((t - 150) / 19) * Math.PI * 2 + i)) * 12;
  const finalPose = i === 0 || i === 3 ? LOOK_PT(t, x, y, t > 150 ? b : 0) : clap;
  let p = mixPose(CROSSED, DUCK, sm(tD - 2, tD + 1, t));
  p = mixPose(p, look, sm(tD + 5, tD + 10, t));
  if (i === 1 || i === 2) p = mixPose(p, JAW, sm(116 + i, 121 + i, t) * (1 - sm(146, 152, t)));
  return mixPose(p, finalPose, sm(146 + i, 153 + i, t));
};

const TONES = ["#3c3c45", "#474751", "#33333b", "#52525c"];
const Person: React.FC<{ x: number; y: number; s: number; i: number; t: number }> = ({ x, y, s, i, t }) => {
  const tone = TONES[i % 4], k = Math.floor(rnd(i * 7.3) * 4), ph = rnd(i * 3.1) * 6, up = sm(96 + (i % 7), 104 + (i % 7), t);
  const hip: V = [x, y - 70 * s], sh: V = [x, hip[1] - 50 * s], hd: V = [x + (rnd(i) - 0.5) * 6 * s, sh[1] - 24 * s - 4 * s * up];
  const wv = Math.sin(t * 0.3 + ph) * 10 * s;
  const hands: [V, V] = up < 0.5 || k === 0 ? [[x - 13 * s, hip[1] + 6 * s], [x + 13 * s, hip[1] + 6 * s]]
    : k === 1 ? [[x - 13 * s, hip[1] + 6 * s], [x + 22 * s, sh[1] - 56 * s]] : k === 2 ? [[x - 26 * s + wv, sh[1] - 50 * s], [x + 26 * s + wv, sh[1] - 50 * s]]
    : [[x - 6 * s, sh[1] - 40 * s], [x + 6 * s, sh[1] - 40 * s]];
  const Ln = (a: V, b: V, w: number, c: string) => <g strokeLinecap="round"><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={w + 4} /><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={w} /></g>;
  return (
    <g>
      {Ln([x - 8 * s, y], hip, 9 * s, tone)}{Ln([x + 8 * s, y], hip, 9 * s, tone)}{Ln(hip, sh, 15 * s, tone)}
      {Ln([sh[0] - 7 * s, sh[1] + 4 * s], hands[0], 7 * s, tone)}{Ln([sh[0] + 7 * s, sh[1] + 4 * s], hands[1], 7 * s, tone)}
      <circle cx={hd[0]} cy={hd[1]} r={14 * s} fill="#6a6a72" stroke={INK} strokeWidth={2.5} />
    </g>
  );
};

const WorldB: React.FC<{ t: number }> = ({ t }) => {
  const pl = plB(t), glow = sm(140, 172, t);
  const trail: V[] = [];
  for (let tt = FLIP; tt <= t; tt += 0.5) trail.push(smokeAt(tt));
  trail.push(smokeAt(t));
  const d = trail.map((p, i) => `${i ? "L" : "M"}${P2(p)}`).join(" ");
  return (
    <g>
      <defs><linearGradient id="dbp-skyB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d2027" /><stop offset="0.6" stopColor="#3c404a" /><stop offset="1" stopColor="#8a877e" /></linearGradient></defs>
      <rect x={-1000} y={-800} width={3200} height={2380} fill="url(#dbp-skyB)" />
      {[[-100, 420, 1.6], [820, 300, 1.3], [300, 120, 1.2], [1000, 900, 1.1], [-60, 1050, 1.2], [620, -200, 1.5]].map(([x, y, s], k) => <g key={k} opacity={0.55}>{[0, 1, 2].map((q) => <ellipse key={q} cx={x + (q - 1) * 90 * s} cy={y - (q === 1 ? 30 : 0) * s} rx={110 * s} ry={42 * s} fill="#4c505a" />)}</g>)}
      {glow > 0 && <Glow at={[560, 880]} r={720} color={GOLD} a={0.28 * glow} />}
      {/* airfield */}
      <rect x={-1000} y={1560} width={3200} height={900} fill="#3a3c40" />
      <rect x={-1000} y={1556} width={3200} height={14} fill="#55575c" />
      <path d="M760 1560 L760 1440 Q955 1330 1150 1440 L1150 1560 Z" fill="#2b2d33" stroke={INK} strokeWidth={4} />
      <rect x={880} y={1470} width={150} height={90} fill="#1a1b1f" stroke={INK} strokeWidth={3} />
      <rect x={60} y={1360} width={56} height={200} fill="#2b2d33" stroke={INK} strokeWidth={4} /><rect x={40} y={1320} width={96} height={46} fill="#5a5d64" stroke={INK} strokeWidth={4} />
      <line x1={-120} y1={1560} x2={-120} y2={1400} stroke="#5a5d64" strokeWidth={6} />
      <path d={`M-120 1404 L-40 ${1414 + 4 * Math.sin(t * 0.3)} L-40 ${1434 + 4 * Math.sin(t * 0.3)} L-120 1440 Z`} fill="#d8d8d8" stroke={INK} strokeWidth={3} />
      {/* crowd behind the fence */}
      {Array.from({ length: 34 }, (_, k) => <Person key={`b${k}`} x={-120 + k * 40 + (rnd(k * 9) - 0.5) * 14} y={1612} s={0.72} i={300 + k} t={t} />)}
      {Array.from({ length: 30 }, (_, k) => <Person key={`a${k}`} x={-100 + k * 44 + (rnd(k * 5) - 0.5) * 16} y={1645} s={0.86} i={200 + k} t={t} />)}
      {/* fence + bunting */}
      <rect x={-1000} y={1590} width={3200} height={8} fill="#6c6f76" stroke={INK} strokeWidth={2} />
      <rect x={-1000} y={1630} width={3200} height={8} fill="#6c6f76" stroke={INK} strokeWidth={2} />
      {Array.from({ length: 16 }, (_, k) => <rect key={k} x={-200 + k * 110} y={1570} width={10} height={100} fill="#55585e" stroke={INK} strokeWidth={2} />)}
      {Array.from({ length: 40 }, (_, k) => <path key={k} d={`M${-200 + k * 38} 1592 l30 0 l-15 26 Z`} fill={k % 2 ? "#e6e6e6" : "#9a9ca2"} stroke={INK} strokeWidth={1.5} />)}
      <rect x={-1000} y={1670} width={3200} height={800} fill="#2e3034" />
      {/* the smoke trail */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} stroke={GOLD} strokeWidth={70} opacity={0.16} />
        <path d={d} stroke={GOLD} strokeWidth={34} opacity={0.5} />
        <path d={d} stroke="#ffe3a0" strokeWidth={12} opacity={0.9} />
      </g>
      {trail.filter((_, i) => i % 4 === 0).map((p, i) => { const age = t - (FLIP + i * 2); return <circle key={i} cx={p[0] - age * 0.12} cy={p[1] - age * 0.1} r={Math.min(46, 14 + age * 0.35)} fill={GOLD} opacity={0.22 * Math.exp(-age / 200)} />; })}
      {/* the plane */}
      {t < FLIP + 12 && <g opacity={0.5}>{Array.from({ length: 8 }, (_, k) => { const y = pl.c[1] - 90 + k * 26; return <line key={k} x1={pl.c[0] + 200 + rnd(k) * 80} y1={y} x2={pl.c[0] + 520 + rnd(k * 3) * 200} y2={y} stroke="#fff" strokeWidth={3} />; })}</g>}
      <Plane st={pl} t={t} />
      {/* the doubters */}
      {DXB.map((x, i) => <Doubter key={i} kind={i as DoubterKind} x={x} y={DYB[i]} s={DSB} flip pose={doubterB(t, i)} shadow={0.35} />)}
      {glow > 0 && DXB.map((x, i) => <Glow key={i} at={[x - 20, DYB[i] - 330]} r={120} color={GOLD} a={0.25 * glow} />)}
    </g>
  );
};

// ================================================================ the scene
export const ScenePlane: React.FC<{ t: number }> = ({ t }) => {
  const a = t < FLIP, c = a ? camA(t) : camB(t), S = (p: V) => camP(c, p);
  const tries = t < 24 ? 1 : t < LAPSE[0] ? 2 : t < T47 ? Math.round(3 + 43 * clamp((t - LAPSE[0]) / (T47 - LAPSE[0] - 1))) : 47;
  const cuts = [24, T2S, ...LAPSE, T47];
  const flash = Math.max(0, ...cuts.map((f) => (t >= f && t < f + 3 ? 0.3 * (1 - (t - f) / 3) : 0)), t >= FLIP && t < FLIP + 8 ? 0.8 * (1 - (t - FLIP) / 8) : 0);
  let gl: V, you: V, gk = 0;
  if (a) {
    gl = S([1010, GY + 78]);
    const A = planeA(t);
    if (A.mode === "repair") { const h = WJ(YX, YY, youRepair(t).pose, true, YS).head; you = S([h[0], h[1] - 70]); }
    else { const hp = toW(A.st, [-125, -150]); you = S([hp[0], hp[1] - 50]); }
  } else {
    gl = S([540, GB + 60]); gk = clamp((t - 152) / 12);
    const p = plB(t), hp = toW(p, [-120, -40]);
    you = S([hp[0], hp[1] - 150 * p.s]);
  }
  const lead = (k: number) => WJ(DXA[k], DYA[k], laughA(t, k, k), true, DSA).head;
  const bubK = (t0: number, t1: number) => Math.min(ease.back(clamp((t - t0) / 5)), clamp((t1 - t) / 3)) * (1 + 0.04 * Math.sin(t * 0.7));
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill={a ? "#6a6e74" : "#1d2027"} />
      <g transform={camT(c)}>{a ? <WorldA t={t} /> : <WorldB t={t} />}</g>
      {a && JABS.map((f, k) => <Rings key={k} t={t} t0={f} at={S([1000, 1440])} n={3} r1={200} squash={0.55} w={5} />)}
      {t >= 14 && t < 34 && (() => { const h = S(lead(0)); return <Bubble x={700} y={h[1] - 250} s="IT'LL NEVER FLY!" tail={[h[0] - 10, h[1] - 40]} red k={bubK(14, 34)} size={40} />; })()}
      {t >= 63 && t < 84 && (() => { const h = S(lead(3)); return <Bubble x={720} y={h[1] - 250} s="IT'LL NEVER FLY!" tail={[h[0] - 10, h[1] - 40]} red k={bubK(63, 84)} size={40} />; })()}
      <GroupLabel x={gl[0]} y={gl[1]} k={gk} size={50} />
      <YouTag x={clamp(you[0], 70, 1010)} y={clamp(you[1], 700, 1880)} size={50} gold={!a} />
      {a ? <Count x={56} y={738} label="TRY" value={String(tries)} anchor="start" size={62} k={bump(t, cuts, 8)} />
        : <Count x={56} y={738} label="FLIGHT" value="1" anchor="start" size={62} c={GOLD} k={bump(t, [FLIP], 10)} />}
      {flash > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#fffaf0" opacity={flash} />}
    </g>
  );
};
