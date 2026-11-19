// Scene 4 (podium) of "Make the days count" v6: "It takes 20 years / to make an overnight success." (SCRIPT-make-the-days-count-v6.md)
// t 0-76  CLOSE, night arena: YOU on the top step gets a gold medal from an arm off-frame, flashes pop denser and denser, COUNTING in
//         the front row films on his phone ("LUCKY."), the crowd shouts "OVERNIGHT!", "TALENT."; DAY 7,300 fades in on the step.
//         Camera line: push in, 2.5 s, ease-in-out, towards the medal (z 2.5 -> 2.8).
// t 76    THE DROP: every camera flashes, the crowd's bubbles burst. Camera line: crane up and back, 1.1 s, smootherstep, from the
//         medal to the whole valley (z 2.8 -> 1, a little roll, far layers move less = depth). Behind the podium a winding road of
//         7,299 translucent YOUs, one per training day (rain runs, barbell, falls and get-ups, shadow boxing under a lamp, rope),
//         shrinking to dots at the horizon (DAY 1). The sun rises there and its gold light runs along the road to the podium.
// t 110+  hold wide, slow drift: YOU lifts the medal by its ribbon, COUNTING's "LUCKY." pops, he lowers the phone.
import React from "react";
import { V, clamp, ease, ik2, lerp, lerpV, noise1, poly } from "../../kit/core";
import { BONE, HIP_H, Hero, HeroLook, Pose, mixPose, run, solvePose } from "../../kit/hero";
import { EMOTE, act } from "../../kit/acting";
import { Particles, Rays } from "../../kit/fx";
import { CNT_LOOK, Counter, GOLD, LabelTag, SANS, YOU_LOOK, rnd } from "./common";

const FLIP = 76, CR0 = 76, CR1 = 108, END = 170;
const H = HIP_H, AR = BONE.uArm + BONE.fArm;
const BLUE = "#5aa8ff", GOLD_D = "#b57a10";
// world = the wide frame at z 1 (focus FW sits at screen 540,1150)
const HOR = 790, YN = 1460; // horizon, ground just behind the podium
const PX = 540, PT = 1420, GY = 1480; // podium centre, top-step surface, floor
const S_YOU = 0.3, S_CNT = 0.38;
const CNT: V = [428, 1662];
const Z0 = 2.5, Z1 = 2.8, ZW = 1.14;
const F0: V = [515, 1462], F1: V = [526, 1432], FW: V = [540, 1132];
const KP = 0.5; // parallax: how much a far layer (k = 1) already sits in the wide shot during the move

// ---------------------------------------------------------------- small maths
const smoother = (u: number) => { u = clamp(u); return u * u * u * (u * (u * 6 - 15) + 10); };
const hx = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixC = (a: string, b: string, u: number) => { const A = hx(a), B = hx(b), k = clamp(u); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(",")})`; };
const mixP = (a: Pose, b: Pose, u: number) => mixPose(a, b, ease.inOut(clamp(u)));
/** world joints of a posed figure */
const JW = (x: number, y: number, pose: Pose, flip = false, s = 1) => {
  const j = solvePose(pose), k = flip ? -1 : 1, w = (p: V): V => [x + k * p[0] * s, y + p[1] * s];
  return { hip: w(j.hip), sh: w(j.sh), neck: w(j.neck), head: w(j.head), wN: w(j.wN), wF: w(j.wF) };
};
/** aim the near hand of `base` at a world point */
const reachN = (base: Pose, x: number, y: number, tN: V, s: number): Pose => {
  const sh = solvePose(base).sh;
  return { ...base, hN: [(tN[0] - x) / s - sh[0], (tN[1] - y) / s - sh[1]] };
};

// ---------------------------------------------------------------- camera
type Cam = { z: number; F: V; roll: number };
const camAt = (t: number): Cam => {
  if (t < CR0) { const e = ease.inOut(t / CR0); return { z: Math.exp(lerp(Math.log(Z0), Math.log(Z1), e)), F: lerpV(F0, F1, e), roll: 0 }; }
  const u = clamp((t - CR0) / (CR1 - CR0)), e = Math.pow(smoother(u), 0.72);
  const drift = 1 - 0.035 * ease.inOut((t - CR1) / (END - CR1));
  const F = lerpV(F1, FW, e);
  return { z: Math.exp(lerp(Math.log(Z1), Math.log(ZW), e)) * drift, F: [F[0], F[1] - 60 * Math.sin(Math.PI * e)], roll: -2.4 * Math.sin(Math.PI * e) };
};
type Lay = { z: number; F: V };
/** the camera for a layer at depth k (0 = podium, 1 = horizon, < 0 = the crowd in front of the lens) */
const layer = (c: Cam, k: number): Lay => { const a = k * KP; return { z: Math.exp(lerp(Math.log(c.z), Math.log(ZW), a)), F: lerpV(c.F, FW, a) }; };
const sp = (L: Lay, p: V): V => [540 + (p[0] - L.F[0]) * L.z, 1150 + (p[1] - L.F[1]) * L.z];
const tf = (L: Lay) => `translate(540 1150) scale(${L.z}) translate(${-L.F[0]} ${-L.F[1]})`;

// ---------------------------------------------------------------- the road of days
const N_DAYS = 7299, NH = 48; // ghosts behind the podium (day 7,299 .. day 1); the nearest NH are full figures
const zOf = (i: number) => 1.1 * Math.pow(1 + i / 6, 0.72);
const ZMAX = zOf(N_DAYS - 1);
const kOf = (Z: number) => clamp(Math.log(Z) / Math.log(ZMAX));
const roadX = (Z: number) => 250 * Math.pow(Z, 0.72) * Math.cos(2.25 * Math.log(Z) - 0.15);
/** a point on the road (world) at depth Z, `lane` = sideways offset in near units */
const roadP = (Z: number, lane = 0): V => [PX + (roadX(Z) + lane) / Z, HOR + (YN - HOR) / Z];
const GH = (() => {
  const a: { Z: number; lane: number; type: number; flip: boolean; ph: number; k: number }[] = [];
  const first = [1, 0, 2, 3, 4, 1, 0];
  for (let i = 0; i < N_DAYS; i++) {
    const Z = zOf(i), lane = i < 7 ? (i % 2 ? -46 : 40) : (rnd(i * 1.7) - 0.5) * (i < NH ? 150 : 240);
    a.push({ Z, lane, type: i < first.length ? first[i] : Math.floor(rnd(i * 3.3) * 5), flip: rnd(i * 5.1) < 0.35, ph: rnd(i * 7.7) * 100, k: kOf(Z) });
  }
  return a;
})();
/** the light of the sunrise: everything farther than lightZ is lit */
const lightZAt = (t: number) => (t < 82 ? 1e9 : Math.exp(lerp(Math.log(ZMAX * 1.2), Math.log(0.92), ease.inOut((t - 82) / 36))));
const litOf = (Z: number, lz: number) => clamp((Math.log(Z) - Math.log(lz)) / 0.22);

// ghost acting (poses face right)
const BAR_LOW: Pose = { hip: [0, -H + 6], lean: 0, head: -4, hN: [26, -8], hF: [18, -4], elbow: 1, fN: [26, 0], fF: [-26, 0] };
const BAR_UP: Pose = { hip: [0, -H], lean: -2, head: -12, hN: [8, -AR + 6], hF: [2, -AR + 8], elbow: 1, fN: [26, 0], fF: [-26, 0] };
const ROPE: Pose = { hip: [0, -H + 4], lean: 2, head: 6, hN: [34, 104], hF: [22, 108], elbow: 1, fN: [10, -6], fF: [-8, -4] };
const ghostPose = (type: number, f: number): { pose: Pose; lift: number } => {
  if (type === 0) return { pose: run(f / 22), lift: 0 };
  if (type === 1) return { pose: mixPose(BAR_LOW, BAR_UP, 0.5 - 0.5 * Math.cos((2 * Math.PI * f) / 46)), lift: 0 };
  if (type === 2) {
    const c = ((f % 76) + 76) % 76;
    return { pose: act(c, [{ at: 0, pose: EMOTE.resolve() }, { at: 6, pose: EMOTE.flatFront(), move: 7 }, { at: 26, pose: EMOTE.pushUp(), move: 8 }, { at: 40, pose: EMOTE.oneKnee(), move: 8 }, { at: 54, pose: EMOTE.resolve(), move: 8 }]), lift: 0 };
  }
  if (type === 3) { const p = Math.pow(Math.max(0, Math.sin((2 * Math.PI * f) / 20)), 3); return { pose: mixPose(EMOTE.guard(), EMOTE.cross(), p), lift: 0 }; }
  return { pose: ROPE, lift: Math.abs(Math.sin((Math.PI * f) / 16)) * 34 };
};

// ---------------------------------------------------------------- YOU and the medal
const BOW: Pose = { hip: [0, -H + 2], lean: 6, head: 24, hN: [10, AR - 8], hF: [-6, AR - 8], fN: [18, 0], fF: [-18, 0] };
const PROUD: Pose = { hip: [0, -H], lean: -5, head: -12, hN: [22, AR - 22], hF: [-14, AR - 22], elbow: 1, fN: [20, 0], fF: [-20, 0] };
const RAISE: Pose = { hip: [0, -H], lean: -8, head: -24, hN: [34, -AR + 10], hF: [-12, AR - 30], elbow: 1, fN: [22, 0], fF: [-22, 0] };
const MR = 9, LOOP = 22; // medal radius, ribbon loop length (world)
/** where the medal rests on his chest (world) */
const medalRest = (pose: Pose): V => {
  const j = JW(PX, PT, pose, false, S_YOU), dx = j.sh[0] - j.hip[0], dy = j.sh[1] - j.hip[1], L = Math.hypot(dx, dy);
  return [j.sh[0] - (dx / L) * 13 + 7, j.sh[1] - (dy / L) * 13 + 4];
};
const youPose = (t: number): Pose => {
  const br = Math.sin(t * 0.11) * 1.5;
  let p: Pose;
  if (t < 12) p = BOW;
  else if (t < 24) p = mixP(BOW, PROUD, (t - 12) / 10);
  else p = PROUD;
  p = { ...p, lean: p.lean + br * 0.6, hip: [p.hip[0], p.hip[1] + br] };
  if (t >= 108) {
    const rest = medalRest(PROUD);
    const grab = reachN(PROUD, PX, PT, [rest[0], rest[1] - 8], S_YOU);
    if (t < 118) return mixP(p, grab, (t - 108) / 8);
    const up = mixP(grab, RAISE, (t - 118) / 12);
    return t < 132 ? up : { ...RAISE, hN: [RAISE.hN[0] + Math.sin((t - 132) * 0.25) * 4, RAISE.hN[1] + Math.sin((t - 132) * 0.25) * 6] };
  }
  return p;
};
/** the presenter's hand (world) while it brings the medal: t 0-12 down over the head, then away to the right */
const HAND_SH: V = [770, 1336];
const presenterHand = (t: number): V | null => {
  if (t > 30) return null;
  const end = medalRest(BOW);
  const top: V = [end[0] + 16, end[1] - 70];
  if (t < 12) return lerpV(top, [end[0] + 4, end[1] - LOOP - 4], ease.inOut(t / 12));
  return lerpV([end[0] + 4, end[1] - LOOP - 4], [HAND_SH[0] - 40, HAND_SH[1] + 10], ease.in((t - 13) / 17));
};

// ---------------------------------------------------------------- the crowd
type FanD = { x: number; y: number; s: number; tone: string; phone: boolean; i: number };
const ROWS: { k: number; y: number; s: number; x0: number; x1: number; step: number }[] = [
  { k: 0, y: 1592, s: 0.9, x0: 120, x1: 960, step: 36 },
  { k: -0.3, y: 1716, s: 1.25, x0: 60, x1: 1020, step: 54 },
  { k: -0.6, y: 1840, s: 1.7, x0: -40, x1: 1120, step: 76 },
  { k: -0.9, y: 1990, s: 2.3, x0: -120, x1: 1200, step: 104 },
];
const FANS = ROWS.map((r, ri) => {
  const a: FanD[] = [];
  for (let x = r.x0, n = 0; x <= r.x1; x += r.step, n++) {
    const i = ri * 100 + n, xx = x + (ri % 2 ? r.step / 2 : 0) + (rnd(i) - 0.5) * r.step * 0.4;
    if (Math.abs(xx - CNT[0]) < [34, 70, 0, 0][ri]) continue;
    const tones = ri === 0 ? ["#2c2c32", "#34343b", "#28282d", "#3b3b42"] : ["#1d1d22", "#24242a", "#19191d", "#2a2a30"];
    a.push({ x: xx, y: r.y + (rnd(i * 2.3) - 0.5) * 10 * r.s, s: r.s * (0.92 + rnd(i * 4.1) * 0.14), tone: tones[i % 4], phone: Math.abs(xx - CNT[0]) > 150 && rnd(i * 6.7) < (ri < 2 ? 0.16 : 0.08), i });
  }
  return a;
});
const phoneAt = (f: FanD): V => [f.x + 14 * f.s, f.y - 108 * f.s];
const Fan: React.FC<{ f: FanD; t: number }> = ({ f, t }) => {
  const { x, s } = f, y = f.y + Math.sin(t * 0.07 + f.i) * 1.5 * s;
  const ph: V = [phoneAt(f)[0] + Math.sin(t * 0.05 + f.i) * 2 * s, phoneAt(f)[1] + (y - f.y)];
  return (
    <g>
      {f.phone && <g>
        <line x1={x + 12 * s} y1={y - 36 * s} x2={ph[0]} y2={ph[1] + 10 * s} stroke="#0b0b0d" strokeWidth={10 * s} strokeLinecap="round" />
        <line x1={x + 12 * s} y1={y - 36 * s} x2={ph[0]} y2={ph[1] + 10 * s} stroke={f.tone} strokeWidth={6 * s} strokeLinecap="round" />
        <rect x={ph[0] - 7 * s} y={ph[1] - 12 * s} width={14 * s} height={24 * s} rx={2 * s} fill="#15151a" stroke="#0b0b0d" strokeWidth={1.5 * s} />
        <rect x={ph[0] - 5 * s} y={ph[1] - 10 * s} width={10 * s} height={20 * s} rx={1.5 * s} fill={BLUE} opacity={0.85} />
      </g>}
      <path d={`M${x - 26 * s} ${y + 40 * s} L${x - 23 * s} ${y - 28 * s} Q${x} ${y - 46 * s} ${x + 23 * s} ${y - 28 * s} L${x + 26 * s} ${y + 40 * s} Z`} fill={f.tone} stroke="#0b0b0d" strokeWidth={2.5 * s} />
      <circle cx={x} cy={y - 60 * s} r={15 * s} fill={f.tone} stroke="#0b0b0d" strokeWidth={2.5 * s} />
      <path d={`M${x - 12 * s} ${y - 70 * s} Q${x} ${y - 78 * s} ${x + 12 * s} ${y - 70 * s}`} fill="none" stroke="#6a6a72" strokeWidth={2 * s} opacity={0.6} />
    </g>
  );
};
// camera flashes: from fans with phones, denser towards the drop, a volley on the drop, a few after
type Flash = { row: number; at: V; t0: number; s: number };
const FLASHES: Flash[] = (() => {
  const a: Flash[] = [];
  const phones = FANS.flatMap((r, ri) => r.filter(() => ri < 3).map((f) => ({ f, ri })));
  const add = (t0: number, n: number) => { const p = phones[Math.floor(rnd(n * 9.13 + 2) * phones.length)]; a.push({ row: p.ri, at: phoneAt(p.f), t0, s: p.f.s }); };
  for (let n = 0; n < 64; n++) add(Math.floor(FLIP * Math.pow(rnd(n * 3.71 + 1), 0.5)) - 2, n);
  for (let n = 0; n < 14; n++) add(FLIP - 2 + Math.floor(rnd(n * 5.3 + 40) * 4), 200 + n);
  for (let n = 0; n < 26; n++) add(FLIP + 6 + Math.floor(rnd(n * 2.9 + 80) * (END - FLIP - 6)), 400 + n);
  // photographers in the dark beside the podium (before the drop)
  for (let n = 0; n < 18; n++) { const l = rnd(n * 1.9 + 7) < 0.5; a.push({ row: -1, at: [l ? 360 + rnd(n) * 70 : 650 + rnd(n) * 80, 1440 + rnd(n * 4.4) * 40], t0: Math.floor(FLIP * Math.pow(rnd(n * 6.1 + 3), 0.6)), s: 0.8 }); }
  return a;
})();
const flashI = (fl: Flash, t: number) => { const d = t - fl.t0; return d < 0 || d > 5 ? 0 : Math.exp(-d / 1.3); };
const FlashMark: React.FC<{ at: V; s: number; i: number }> = ({ at, s, i }) => (
  <g opacity={i}>
    <circle cx={at[0]} cy={at[1]} r={60 * s} fill="url(#d2s4-flash)" />
    <path transform={`translate(${at[0]} ${at[1]}) scale(${s * (0.7 + 0.5 * i)})`} d="M0 -26 Q3 -3 26 0 Q3 3 0 26 Q-3 3 -26 0 Q-3 -3 0 -26 Z" fill="#ffffff" />
    <circle cx={at[0]} cy={at[1]} r={6 * s} fill="#fff" />
  </g>
);

// ---------------------------------------------------------------- words in screen space
const Bubble: React.FC<{ x: number; y: number; s: string; tail: V; k: number; op?: number }> = ({ x, y, s, tail, k, op = 1 }) => {
  const w = s.length * 30 + 56, h = 76;
  return (
    <g opacity={op} transform={`translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})`}>
      <path d={`M${x - 20} ${y + h / 2 - 6} L${tail[0]} ${tail[1]} L${x + 16} ${y + h / 2 - 6} Z`} fill="#f4f4f4" stroke="#000" strokeWidth={5} strokeLinejoin="round" />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill="#f4f4f4" stroke="#000" strokeWidth={5} />
      <rect x={x - 22} y={y + h / 2 - 9} width={40} height={8} fill="#f4f4f4" />
      <text x={x} y={y + 16} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={46} fill="#0b0b0d">{s}</text>
    </g>
  );
};
/** a bubble that pops in at `a` and bursts at `b` */
const PopBubble: React.FC<{ t: number; a: number; b: number; x: number; y: number; s: string; tail: V; seed: number; scale?: number }> = ({ t, a, b, x, y, s, tail, seed, scale = 1 }) => {
  if (t < a) return null;
  const inK = ease.back(clamp((t - a) / 7)), bob = Math.sin((t - a) * 0.16 + seed) * 4;
  const pd = t - b, out = pd >= 0 ? clamp(pd / 4) : 0;
  const k = (pd >= 0 ? 1 + 0.25 * out : inK) * scale;
  return (
    <g>
      {out < 1 && <Bubble x={x} y={y + bob} s={s} tail={tail} k={k} op={1 - out} />}
      {pd >= 0 && pd < 14 && <g>
        {Array.from({ length: 10 }, (_, q) => { const an = (q / 10) * Math.PI * 2 + seed, r0 = 40 + pd * 14, r1 = r0 + 22 - pd; return <line key={q} x1={x + Math.cos(an) * r0 * 1.6 * scale} y1={y + Math.sin(an) * r0 * scale} x2={x + Math.cos(an) * r1 * 1.6 * scale} y2={y + Math.sin(an) * r1 * scale} stroke="#f4f4f4" strokeWidth={5} strokeLinecap="round" opacity={1 - pd / 14} />; })}
        <Particles f={t} f0={b} n={16} at={[x, y]} seed={seed} speed={[6, 14]} cone={360} gravity={0.7} drag={0.9} life={[12, 20]} spin={20} draw={(p) => <rect x={-6} y={-4} width={12} height={8} transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`} fill="#f4f4f4" stroke="#000" strokeWidth={2} opacity={p.a} />} />
      </g>}
    </g>
  );
};
const DayTag: React.FC<{ x: number; y: number; s: string; op: number; c: string; size?: number }> = ({ x, y, s, op, c, size = 30 }) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={size} letterSpacing={1} fill={c} opacity={op} stroke="#000" strokeWidth={size * 0.22} paintOrder="stroke" strokeLinejoin="round">{s}</text>
);

// ---------------------------------------------------------------- the valley behind the podium
const RIDGES = [{ Z: 120, seed: 3 }, { Z: 45, seed: 7 }, { Z: 18, seed: 11 }, { Z: 7.5, seed: 17 }, { Z: 3.2, seed: 23 }];
const Valley: React.FC<{ c: Cam; t: number; dawn: number; lz: number; show: number }> = ({ c, t, dawn, lz, show }) => {
  const Lh = layer(c, 1), hy = sp(Lh, [0, HOR])[1];
  const sunR = 74 * Lh.z, sun = sp(Lh, [PX + 52, HOR + lerp(80, -34, ease.out((t - FLIP) / 44))]);
  // road strip
  const zs = Array.from({ length: 70 }, (_, q) => Math.exp(lerp(Math.log(0.98), Math.log(ZMAX), q / 69)));
  const edge = (side: number, zz: number[]) => zz.map((Z) => sp(layer(c, kOf(Z)), roadP(Z, side * 85)));
  const strip = (zz: number[]) => { const l = edge(-1, zz), r = edge(1, zz).reverse(); return poly(...l, ...r) + " Z"; };
  const litZs = zs.filter((Z) => Z >= lz);
  return (
    <g opacity={show}>
      {/* dawn sky */}
      <ellipse cx={sun[0]} cy={hy} rx={980 * Lh.z} ry={420 * Lh.z} fill="url(#d2s4-dawn)" opacity={dawn} />
      <ellipse cx={sun[0]} cy={hy} rx={420 * Lh.z} ry={170 * Lh.z} fill="url(#d2s4-dawn2)" opacity={dawn} />
      <Rays f={t} at={sun} n={18} len={1100 * Lh.z} a={0.55 * dawn} color="#ffcf7a" speed={0.08} width={5} />
      <circle cx={sun[0]} cy={sun[1]} r={sunR * 1.9} fill="url(#d2s4-sunglow)" opacity={dawn} />
      <circle cx={sun[0]} cy={sun[1]} r={sunR} fill="#ffe7a8" opacity={dawn} />
      {/* ground and ridges (far to near) */}
      <rect x={-600} y={hy} width={2300} height={2200} fill="#07070a" />
      <rect x={-600} y={hy - 3} width={2300} height={10} fill="#ffb84a" opacity={0.55 * dawn} />
      {RIDGES.map((r, q) => {
        const L = layer(c, kOf(r.Z)), base = HOR + (YN - HOR) / r.Z, amp = 300 / Math.pow(r.Z, 0.62);
        const pts: V[] = [];
        for (let sx = -500; sx <= 1600; sx += 30) pts.push(sp(L, [sx, base - amp * (0.55 + 0.45 * noise1(sx / 170, r.seed))]));
        const d = poly(...pts) + ` L${pts[pts.length - 1][0]} 2400 L${pts[0][0]} 2400 Z`;
        const far = 1 - q / (RIDGES.length - 1);
        return (
          <g key={q}>
            <path d={d} fill={mixC("#0a0a0e", "#3a2116", dawn * (0.25 + 0.6 * far))} />
            <path d={poly(...pts)} fill="none" stroke="#ffc062" strokeWidth={2.5 + 2 * (1 - far)} opacity={dawn * (0.25 + 0.5 * far)} />
          </g>
        );
      })}
      {/* the road */}
      <path d={strip(zs)} fill="#17161b" opacity={0.9} />
      {litZs.length > 1 && <path d={strip(litZs)} fill="#6b4515" opacity={0.5 * dawn} />}
    </g>
  );
};

/** the far ghosts: one path per stroke width (thousands of tiny figures and dots) */
const FarGhosts: React.FC<{ c: Cam; lz: number; show: number }> = ({ c, lz, show }) => {
  const groups = new Map<string, string[]>();
  const heads: React.ReactNode[] = [];
  for (let i = N_DAYS - 1; i >= NH; i--) {
    const g = GH[i], L = layer(c, g.k), p = sp(L, roadP(g.Z, g.lane)), h = (395 * S_YOU * L.z) / g.Z;
    if (p[0] < -20 || p[0] > 1100 || p[1] > 1960) continue;
    const lit = litOf(g.Z, lz) > 0.5 ? 1 : 0, w = Math.max(1.3, Math.round(h * 0.2 * 2) / 2);
    const key = `${lit}|${w}`;
    const lean = (rnd(i * 2.1) - 0.5) * h * 0.35;
    const seg = h > 7 ? `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${(p[0] + lean).toFixed(1)} ${(p[1] - h * 0.72).toFixed(1)}` : `M${p[0].toFixed(1)} ${p[1].toFixed(1)}v${(-Math.max(1.2, h * 0.8)).toFixed(1)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(seg);
    if (h > 7) heads.push(<circle key={i} cx={p[0] + lean * 1.1} cy={p[1] - h * 0.86} r={h * 0.13} fill={lit ? "#ffd27a" : "#c6cfda"} />);
  }
  return (
    <g opacity={show}>
      {[...groups.entries()].map(([k, segs]) => { const [lit, w] = k.split("|"); return <path key={k} d={segs.join("")} stroke={lit === "1" ? "#ffcf72" : "#b7c1cf"} strokeWidth={Number(w)} strokeLinecap="round" fill="none" opacity={lit === "1" ? 0.9 : 0.55} />; })}
      <g opacity={0.8}>{heads}</g>
    </g>
  );
};

const GHOST_DARK: HeroLook = { width: 1.85, head: 1.18, glow: 0, body: "#dfe6ee", far: "#7d8692", ink: "#0b0b0d" };
const NearGhost: React.FC<{ i: number; c: Cam; t: number; lz: number; show: number }> = ({ i, c, t, lz, show }) => {
  const g = GH[i], L = layer(c, g.k), p = sp(L, roadP(g.Z, g.lane)), s = (S_YOU * L.z) / g.Z;
  const lit = litOf(g.Z, lz), f = t + g.ph;
  const { pose, lift } = ghostPose(g.type, f);
  const look: HeroLook = { ...GHOST_DARK, body: mixC("#dfe6ee", "#fff3d2", lit), far: mixC("#7d8692", "#c99a4a", lit) };
  const op = show * lerp(0.55, 0.36, i / NH) * (1 + 0.35 * lit);
  const prop = (j: ReturnType<typeof solvePose>) => {
    if (g.type === 1) { const y = (j.wN[1] + j.wF[1]) / 2 - 4, x = (j.wN[0] + j.wF[0]) / 2; return <g><line x1={x - 92} y1={y} x2={x + 92} y2={y} stroke="#0b0b0d" strokeWidth={13} strokeLinecap="round" /><line x1={x - 92} y1={y} x2={x + 92} y2={y} stroke={look.body} strokeWidth={7} strokeLinecap="round" />{[-1, 1].map((d) => <rect key={d} x={x + d * 74 - 9} y={y - 34} width={18} height={68} rx={5} fill={look.far} stroke="#0b0b0d" strokeWidth={4} />)}</g>; }
    if (g.type === 4) {
      const th = (2 * Math.PI * f) / 16, cy = (j.wN[1] + j.wF[1]) / 2, cx = (j.wN[0] + j.wF[0]) / 2, ct = Math.cos(th);
      const ctrl: V = [cx + Math.sin(th) * 60, cy + (ct > 0 ? 250 * ct : 700 * ct)];
      return <path d={`M${j.wN[0]} ${j.wN[1]} Q${ctrl[0]} ${ctrl[1]} ${j.wF[0]} ${j.wF[1]}`} fill="none" stroke={look.body} strokeWidth={5} />;
    }
    return null;
  };
  const behind = () => {
    if (g.type === 0) return <g stroke="#b9c8da" strokeWidth={5} strokeLinecap="round" opacity={0.7}>{Array.from({ length: 16 }, (_, q) => { const x = -170 + rnd(q + i * 31) * 340, y = ((rnd(q * 7 + i) * 520 + f * 26) % 520) - 500; return <line key={q} x1={x} y1={y} x2={x - 10} y2={y + 44} />; })}</g>;
    if (g.type === 3) return <g><path d="M-150 0 L-150 -470 Q-150 -500 -110 -500 L-70 -500" fill="none" stroke="#0b0b0d" strokeWidth={14} /><path d="M-150 0 L-150 -470 Q-150 -500 -110 -500 L-70 -500" fill="none" stroke={look.far} strokeWidth={8} /><path d="M-90 -496 L-50 -496 L120 0 L-230 0 Z" fill="#fff3c8" opacity={0.16} /><circle cx={-70} cy={-492} r={12} fill="#fff6d8" /></g>;
    return null;
  };
  return (
    <g>
      {lit > 0 && <circle cx={p[0]} cy={p[1] - 200 * s} r={260 * s} fill="url(#d2s4-ghostglow)" opacity={lit * show * 0.8} />}
      <Hero x={p[0]} y={p[1] - lift * s} s={s} pose={pose} flip={g.flip} look={look} shadow={0} opacity={op} hold={prop} behind={behind} />
    </g>
  );
};

// ---------------------------------------------------------------- the podium
const Podium: React.FC<{ glow: number; dayOp: number; gold: number }> = ({ glow, dayOp, gold }) => {
  const step = (x0: number, x1: number, y0: number, n?: string) => (
    <g>
      <rect x={x0} y={y0} width={x1 - x0} height={GY - y0} fill="url(#d2s4-step)" stroke="#0b0b0d" strokeWidth={2} />
      <rect x={x0 + 1} y={y0 + 1} width={x1 - x0 - 2} height={3} fill={mixC("#8a8a94", "#ffd27a", glow)} />
      {n && <text x={(x0 + x1) / 2} y={y0 + (GY - y0) * 0.72} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={16} fill="#5a5a63">{n}</text>}
    </g>
  );
  return (
    <g>
      <ellipse cx={PX} cy={GY + 2} rx={170} ry={10} fill="#000" opacity={0.6} />
      {step(400, 491, 1444, "2")}
      {step(589, 680, 1454, "3")}
      {step(490, 590, PT)}
      <Counter x={PX} y={PT + 38} label="DAY" value="7,300" size={19} op={dayOp} c={mixC("#f2f2f2", GOLD, gold)} />
    </g>
  );
};
/** an arm (dark sleeve) from the shoulder to the hand, two bones */
const Arm: React.FC<{ sh: V; hand: V }> = ({ sh, hand }) => {
  const { mid, end } = ik2(sh, hand, 112, 110, 1), d = poly(sh, mid, end);
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke="#0b0b0d" strokeWidth={17} />
      <path d={d} stroke="#4a4a53" strokeWidth={11} />
      <path d={poly(lerpV(mid, end, 0.82), end)} stroke="#d8d8dc" strokeWidth={11} />
    </g>
  );
};
const Medal: React.FC<{ at: V; tops: [V, V]; glint: number; t: number }> = ({ at, tops, glint, t }) => (
  <g>
    {tops.map((tp, q) => <line key={q} x1={tp[0]} y1={tp[1]} x2={at[0] + (q ? 3 : -3)} y2={at[1] - MR + 1} stroke="#0b0b0d" strokeWidth={5.5} strokeLinecap="round" />)}
    {tops.map((tp, q) => <line key={`r${q}`} x1={tp[0]} y1={tp[1]} x2={at[0] + (q ? 3 : -3)} y2={at[1] - MR + 1} stroke={GOLD_D} strokeWidth={3.2} strokeLinecap="round" />)}
    <circle cx={at[0]} cy={at[1]} r={MR * 2.6} fill="url(#d2s4-medalglow)" opacity={0.5 + 0.5 * glint} />
    <circle cx={at[0]} cy={at[1]} r={MR} fill="url(#sh-gold)" stroke="#5a3a06" strokeWidth={1.6} />
    <circle cx={at[0]} cy={at[1]} r={MR * 0.62} fill="none" stroke="#fff2b8" strokeWidth={1.1} opacity={0.8} />
    <text x={at[0]} y={at[1] + 3.6} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={10} fill="#7a5208">1</text>
    {glint > 0.05 && <path transform={`translate(${at[0] - 3} ${at[1] - 4}) rotate(${t * 3}) scale(${0.4 + glint * 0.9})`} d="M0 -14 Q1.5 -1.5 14 0 Q1.5 1.5 0 14 Q-1.5 1.5 -14 0 Q-1.5 -1.5 0 -14 Z" fill="#fff" opacity={glint} />}
  </g>
);

// ---------------------------------------------------------------- COUNTING
const FILM: Pose = { hip: [0, -H], lean: -4, head: -14, hN: [70, -AR + 52], hF: [-6, AR - 12], elbow: 1, fN: [18, 0], fF: [-18, 0] };
const LOWER: Pose = { hip: [0, -H + 4], lean: 2, head: -22, hN: [40, 40], hF: [-6, AR - 10], elbow: 1, fN: [18, 0], fF: [-18, 0] };
const cntPose = (t: number): Pose => {
  const br = Math.sin(t * 0.09 + 1) * 1.2;
  const p = t < 146 ? FILM : mixP(FILM, LOWER, (t - 146) / 14);
  return { ...p, hip: [p.hip[0], p.hip[1] + br], hN: [p.hN[0] + Math.sin(t * 0.13) * 2, p.hN[1] + Math.cos(t * 0.11) * 2] };
};
const Phone: React.FC<{ j: ReturnType<typeof solvePose>; on: number }> = ({ j, on }) => (
  <g transform={`translate(${j.wN[0] + 6} ${j.wN[1] - 18})`}>
    <circle cx={0} cy={0} r={70} fill="url(#d2s4-blue)" opacity={on} />
    <rect x={-24} y={-40} width={48} height={80} rx={7} fill="#17171c" stroke="#0b0b0d" strokeWidth={4} />
    <rect x={-19} y={-34} width={38} height={68} rx={4} fill={BLUE} opacity={0.35 + 0.6 * on} />
    {/* on the screen: a tiny figure on a podium with a gold dot */}
    <rect x={-10} y={14} width={20} height={10} fill="#e8f2ff" opacity={0.8 * on} />
    <line x1={0} y1={14} x2={0} y2={-6} stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={on} />
    <circle cx={0} cy={-13} r={6} fill="#fff" opacity={on} />
    <circle cx={3} cy={2} r={3} fill={GOLD} opacity={on} />
  </g>
);

// ---------------------------------------------------------------- the scene
export const Scene4: React.FC<{ t: number }> = ({ t }) => {
  const c = camAt(t), L0 = layer(c, 0);
  const show = ease.out(clamp((t - FLIP) / 7)), dawn = ease.inOut(clamp((t - FLIP) / 40)), lz = lightZAt(t);
  const arrive = litOf(1.02, lz), night = 1 - dawn;
  // YOU and the medal
  const yp = youPose(t), yj = JW(PX, PT, yp, false, S_YOU);
  const ph = presenterHand(t);
  let medal: V, tops: [V, V];
  const neckL: V = [yj.neck[0] - 5, yj.neck[1] + 1], neckR: V = [yj.neck[0] + 4, yj.neck[1] + 3];
  if (t < 12 && ph) { medal = [ph[0], ph[1] + LOOP]; tops = [[ph[0] - 2, ph[1]], [ph[0] + 2, ph[1]]]; }
  else if (t < 118) {
    const rest = medalRest(yp), d = t - 12, sw = (14 * Math.exp(-d / 11) * Math.sin(d * 0.55) * Math.PI) / 180;
    const piv = yj.neck, rx = rest[0] - piv[0], ry = rest[1] - piv[1];
    medal = [piv[0] + rx * Math.cos(sw) - ry * Math.sin(sw), piv[1] + rx * Math.sin(sw) + ry * Math.cos(sw)];
    tops = [neckL, neckR];
  } else {
    const hand = yj.wN, u = ease.inOut(clamp((t - 118) / 9)), d = t - 118;
    const hang: V = [hand[0] + Math.sin(d * 0.3) * 3 * Math.exp(-d / 20), hand[1] + LOOP + 6];
    medal = lerpV(medalRest(yp), hang, u);
    tops = [lerpV(neckL, [hand[0] - 2, hand[1]], u), lerpV(neckR, [hand[0] + 2, hand[1]], u)];
  }
  // flashes
  const fl = FLASHES.map((f) => ({ f, i: flashI(f, t) })).filter((q) => q.i > 0.02);
  const wash = Math.min(0.6, fl.reduce((m, q) => m + q.i * (q.f.row <= 0 ? 0.1 : 0.06), 0));
  const glint = Math.max(...fl.map((q) => q.i * 0.9), arrive * (0.6 + 0.4 * Math.sin(t * 0.3)), 0) * (t < 12 ? 0 : 1);
  // COUNTING
  const cp = cntPose(t), cj = JW(CNT[0], CNT[1], cp, false, S_CNT);
  const ys = sp(L0, yj.head), cs = sp(L0, cj.head), headR = 31 * 1.18 * S_YOU * L0.z, cHeadR = 31 * 1.18 * S_CNT * L0.z;
  const wide = clamp((t - CR0) / (CR1 - CR0));
  const volley = t >= FLIP && t < FLIP + 7 ? Math.exp(-(t - FLIP) / 2) : 0;
  // bubbles anchors (screen)
  const oa = FANS[0].reduce((b, f) => (Math.abs(f.x - 690) < Math.abs(b.x - 690) ? f : b));
  const ta = FANS[1].reduce((b, f) => (Math.abs(f.x - 640) < Math.abs(b.x - 640) ? f : b));
  const oS = sp(L0, [oa.x, oa.y - 80 * oa.s]), tS = sp(layer(c, ROWS[1].k), [ta.x, ta.y - 84 * ta.s]);
  const cb: V = [clamp(cs[0] - lerp(80, 30, wide), 150, 900), cs[1] - cHeadR - lerp(115, 140, wide)];
  return (
    <g transform={`rotate(${c.roll} 540 1150)`}>
      <defs>
        <radialGradient id="d2s4-flash"><stop offset="0" stopColor="#fff" stopOpacity={0.9} /><stop offset="0.3" stopColor="#fff" stopOpacity={0.35} /><stop offset="1" stopColor="#fff" stopOpacity={0} /></radialGradient>
        <radialGradient id="d2s4-dawn"><stop offset="0" stopColor="#ff9a3a" stopOpacity={0.75} /><stop offset="0.45" stopColor="#b8441e" stopOpacity={0.3} /><stop offset="1" stopColor="#3a1010" stopOpacity={0} /></radialGradient>
        <radialGradient id="d2s4-dawn2"><stop offset="0" stopColor="#ffe08a" stopOpacity={0.9} /><stop offset="1" stopColor="#ff9a3a" stopOpacity={0} /></radialGradient>
        <radialGradient id="d2s4-sunglow"><stop offset="0.45" stopColor="#ffd77a" stopOpacity={0.9} /><stop offset="1" stopColor="#ff9a3a" stopOpacity={0} /></radialGradient>
        <radialGradient id="d2s4-ghostglow"><stop offset="0" stopColor="#ffc35a" stopOpacity={0.4} /><stop offset="1" stopColor="#ffc35a" stopOpacity={0} /></radialGradient>
        <radialGradient id="d2s4-medalglow"><stop offset="0" stopColor="#ffd060" stopOpacity={0.7} /><stop offset="1" stopColor="#ffd060" stopOpacity={0} /></radialGradient>
        <radialGradient id="d2s4-gold"><stop offset="0" stopColor={GOLD} stopOpacity={0.55} /><stop offset="1" stopColor={GOLD} stopOpacity={0} /></radialGradient>
        <radialGradient id="d2s4-white"><stop offset="0" stopColor="#fff" stopOpacity={0.5} /><stop offset="1" stopColor="#fff" stopOpacity={0} /></radialGradient>
        <radialGradient id="d2s4-blue"><stop offset="0" stopColor={BLUE} stopOpacity={0.55} /><stop offset="1" stopColor={BLUE} stopOpacity={0} /></radialGradient>
        <linearGradient id="d2s4-step" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a3a42" /><stop offset="1" stopColor="#15151a" /></linearGradient>
        <linearGradient id="d2s4-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity={0} /><stop offset="1" stopColor="#fff" stopOpacity={0.13} /></linearGradient>
      </defs>
      <rect x={-300} y={-300} width={1680} height={2520} fill="#030305" />
      {/* the valley of days (appears on the drop) */}
      {show > 0 && <Valley c={c} t={t} dawn={dawn} lz={lz} show={show} />}
      {show > 0 && <FarGhosts c={c} lz={lz} show={show} />}
      {show > 0 && Array.from({ length: NH }, (_, q) => NH - 1 - q).map((i) => <NearGhost key={i} i={i} c={c} t={t} lz={lz} show={show} />)}
      {show > 0 && lz < ZMAX && lz > 1 && (() => { const L = layer(c, kOf(lz)), p = sp(L, roadP(lz)); return <circle cx={p[0]} cy={p[1] - (40 * L.z) / lz} r={(260 * L.z) / lz + 40} fill="url(#d2s4-gold)" opacity={dawn} />; })()}
      {/* the arena: podium, YOU, the front row */}
      <g transform={tf(L0)}>
        <rect x={-800} y={GY} width={2700} height={900} fill={mixC("#09090c", "#141016", dawn)} />
        <ellipse cx={PX} cy={GY + 4} rx={260} ry={26} fill="#fff" opacity={0.05 * night} />
        {/* the spotlight from above */}
        <path d={`M${PX - 26} ${900} L${PX + 26} ${900} L${PX + 120} ${GY} L${PX - 120} ${GY} Z`} fill="url(#d2s4-beam)" opacity={night} />
        {arrive > 0 && <circle cx={PX} cy={PT - 60} r={210} fill="url(#d2s4-gold)" opacity={arrive} />}
        {fl.filter((q) => q.f.row === -1).map((q, n) => <FlashMark key={`p${n}`} at={q.f.at} s={q.f.s * 0.5} i={q.i} />)}
        <Podium glow={arrive} dayOp={lerp(0.12, 1, ease.inOut(clamp((t - 14) / 56)))} gold={clamp((t - FLIP) / 6)} />
        {wash > 0.01 && <circle cx={yj.sh[0]} cy={yj.sh[1]} r={110} fill="url(#d2s4-white)" opacity={wash * 1.6} />}
        <Hero x={PX} y={PT} s={S_YOU} pose={yp} look={{ ...YOU_LOOK, glowColor: arrive > 0.5 ? "#ffe2a0" : "#ffffff", glow: 0.3 + 0.3 * arrive }} shadow={0.4} />
        <Medal at={medal} tops={tops} glint={glint} t={t} />
        {ph && <Arm sh={HAND_SH} hand={ph} />}
        {/* front row + COUNTING */}
        {FANS[0].map((f) => <Fan key={f.i} f={f} t={t} />)}
        <Hero x={CNT[0]} y={CNT[1]} s={S_CNT} pose={cp} look={CNT_LOOK} shadow={0} hold={(j) => <Phone j={j} on={1} />} />
        <rect x={-800} y={1606} width={2700} height={200} fill="#0e0e12" />
        <rect x={-800} y={1606} width={2700} height={4} fill="#3a3a44" />
        {fl.filter((q) => q.f.row === 0).map((q, n) => <FlashMark key={`a${n}`} at={q.f.at} s={q.f.s} i={q.i} />)}
      </g>
      {/* the crowd in front of the lens */}
      {[1, 2, 3].map((ri) => (
        <g key={ri} transform={tf(layer(c, ROWS[ri].k))}>
          {FANS[ri].map((f) => <Fan key={f.i} f={f} t={t} />)}
          {fl.filter((q) => q.f.row === ri).map((q, n) => <FlashMark key={n} at={q.f.at} s={q.f.s * 0.6} i={q.i} />)}
        </g>
      ))}
      {/* words (screen space) */}
      {show > 0 && [0, 1, 2].map((i) => { const g = GH[i], L = layer(c, g.k), p = sp(L, roadP(g.Z, g.lane)), hh = (395 * S_YOU * L.z) / g.Z; return <DayTag key={i} x={p[0]} y={p[1] - hh - 16} s={`DAY ${(7299 - i).toLocaleString("en-US")}`} op={ease.out(clamp((t - 96 - i * 4) / 8))} c={mixC("#e6e9ef", "#ffd98a", litOf(g.Z, lz))} size={36 - i * 3} />; })}
      {show > 0 && (() => { const g = GH[N_DAYS - 1], p = sp(layer(c, 1), roadP(g.Z, g.lane)); return <DayTag x={p[0]} y={p[1] - 22} s="DAY 1" op={ease.out(clamp((t - 100) / 10))} c="#fff1cc" size={26} />; })()}
      <LabelTag x={ys[0]} y={ys[1] - headR - 24} who="you" gold={t >= FLIP} size={lerp(50, 42, wide)} />
      <LabelTag x={cs[0] - lerp(105, 12, wide)} y={cs[1] - lerp(cHeadR - 10, cHeadR + 22, wide)} who="counting" size={lerp(42, 34, wide)} />
      <PopBubble t={t} a={6} b={140} x={cb[0]} y={cb[1]} s="LUCKY." tail={[cs[0] + 8, cs[1] - cHeadR - 40]} seed={1} scale={lerp(1, 0.8, wide)} />
      <PopBubble t={t} a={22} b={80} x={clamp(oS[0] + 40, 160, 880)} y={oS[1] - 120} s="OVERNIGHT!" tail={oS} seed={2} />
      <PopBubble t={t} a={40} b={84} x={clamp(tS[0] + 60, 160, 900)} y={tS[1] - 110} s="TALENT." tail={tS} seed={3} />
      {volley > 0 && <rect x={-300} y={-300} width={1680} height={2520} fill="#ffffff" opacity={0.45 * volley} />}
    </g>
  );
};
