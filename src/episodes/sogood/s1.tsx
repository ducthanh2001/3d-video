// V1 "Be so good / they can't ignore you.": a street juggler under a lamp. Passers-by stare at their phones (blue) and blur
// past in a time-lapse while the count races up; on 1,000 (gold, the flip) he flicks the ball onto the back of his neck and
// one by one they stop and film him. Also drawn at negative t inside V7 (the loop lands on t = 0).
import React from "react";
import { V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { Hero, Pose, RUN_STRIDE, STRIDE, mixPose, run, walk } from "../../kit/hero";
import { Glow } from "../../kit/fx";
import { BOLD, BOLD_GREY, GOLD } from "../samehours/StyleFrames";
import { BEAT } from "./events";
import { BLUE, Football, JJ, Num, PhoneInHand, Tag, camT, fmt, reachTo, rnd } from "./common";

export const G1 = 1430;
const HX = 520, P = BEAT / 2, BR = 24, CX = HX + 58, CY = G1 - 232, AP = 170;
const FLICK = BEAT * 4, CATCH = 92, ROLL0 = 106, T2 = 114;
const LAMP: V = [420, 612];

// ---------------------------------------------------------------- the juggler
const bump = (d: number, w = 6) => (Math.abs(d) < w ? 0.5 + 0.5 * Math.cos((Math.PI * d) / w) : 0);
/** lift 0..1 of the near / far leg: touches every half beat, legs alternate (k even = near) */
const legLift = (t: number): [number, number] => {
  let lN = 0, lF = 0;
  const seg = (base: number, k0: number, k1: number) => {
    const k = Math.round((t - base) / P);
    for (const kk of [k - 1, k, k + 1]) {
      if (kk < k0 || kk > k1) continue;
      const b = bump(t - (base + kk * P));
      if (((kk % 2) + 2) % 2 === 0) lN = Math.max(lN, b); else lF = Math.max(lF, b);
    }
  };
  seg(0, -99, 8);
  seg(T2, 0, 99);
  return [lN, lF];
};
const juggle = (t: number): Pose => {
  const [lN, lF] = legLift(t), l = Math.max(lN, lF);
  return { hip: [-8 * l, -188 + 3 * l], lean: 4 - 4 * l, head: 24 + 4 * l, hN: [52 + Math.sin(t * 0.31) * 6, 86], hF: [-40, 92 + Math.sin(t * 0.27) * 6], fN: lerpV([16, 0], [100, -98], lN), fF: lerpV([-14, 0], [96, -96], lF), elbow: 1 };
};
const LOOKUP: Pose = { hip: [0, -190], lean: -6, head: -34, hN: [60, 70], hF: [-48, 74], fN: [20, 0], fF: [-18, 0], elbow: 1 };
const BENT: Pose = { hip: [-10, -176], lean: 56, head: 26, hN: [128, -30], hF: [-118, -44], fN: [28, 0], fF: [-28, 0], elbow: 1 };
const ROLLP: Pose = { hip: [-8, -170], lean: 68, head: 44, hN: [80, 30], hF: [-64, 26], fN: [28, 0], fF: [-28, 0], elbow: 1 };
const mix = (a: Pose, b: Pose, u: number) => mixPose(a, b, ease.inOut(clamp(u)));
const poseAt = (t: number): Pose => {
  if (t < FLICK) return juggle(t);
  if (t < 84) return mix(juggle(Math.min(t, FLICK + 3)), LOOKUP, (t - FLICK) / 8);
  if (t < CATCH) return mix(LOOKUP, BENT, (t - 84) / 8);
  if (t < 104) { const w = Math.sin((t - CATCH) * 0.4) * 2; return { ...BENT, lean: BENT.lean + w, hN: [BENT.hN[0], BENT.hN[1] - w * 3], hF: [BENT.hF[0], BENT.hF[1] + w * 3] }; }
  if (t < 110) return mix(BENT, ROLLP, (t - 104) / 6);
  return mix(ROLLP, juggle(t), (t - 110) / 4);
};
/** the hollow at the back of the neck where the ball sits */
const nape = (pose: Pose): V => {
  const j = JJ(HX, G1, pose), dx = j.sh[0] - j.hip[0], dy = j.sh[1] - j.hip[1], L = Math.hypot(dx, dy), up: V = [dx / L, dy / L], n: V = [up[1], -up[0]];
  const b = lerpV(j.sh, j.neck, 0.35);
  return [b[0] + n[0] * (17 + BR) + up[0] * 6, b[1] + n[1] * (17 + BR) + up[1] * 6];
};
const juggleBall = (t: number, base: number): V => {
  const u = (t - base) / P, k = Math.floor(u), tau = u - k;
  return [CX + (k % 2 ? 7 : -5) * Math.sin(Math.PI * tau), CY - 4 * AP * tau * (1 - tau)];
};
const ballAt = (t: number): V => {
  if (t < FLICK) return juggleBall(t, 0);
  if (t < CATCH) { const u = (t - FLICK) / (CATCH - FLICK), n = nape(BENT); return [lerp(CX, n[0], u), lerp(CY, n[1], u) - 4 * 300 * u * (1 - u)]; }
  if (t < ROLL0) return nape(poseAt(t));
  if (t < T2) {
    const u = clamp((t - ROLL0) / (T2 - ROLL0));
    const a = nape(poseAt(ROLL0)), hj = JJ(HX, G1, ROLLP), c: V = [hj.head[0] + 30, hj.head[1] - 90], b: V = [CX, CY];
    const e = u * u;
    return [(1 - e) * (1 - e) * a[0] + 2 * (1 - e) * e * c[0] + e * e * b[0], (1 - e) * (1 - e) * a[1] + 2 * (1 - e) * e * c[1] + e * e * b[1]];
  }
  return juggleBall(t, T2);
};
const countAt = (t: number): number => {
  if (t < 50) return Math.max(1, 1 + Math.floor(t / P));
  if (t < FLICK) {
    const K: [number, number][] = [[50, 6], [57, 7], [62, 20], [66, 80], [70, 240], [73, 610], [76, 1000]];
    for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return Math.round(K[i - 1][1] * Math.pow(K[i][1] / K[i - 1][1], u)); }
    return 1000;
  }
  if (t < T2) return 1000;
  return 1001 + Math.floor((t - T2) / P);
};

/** days of practice behind the streak: 1 while the count is real, racing to 300 in the time-lapse */
const dayAt = (t: number) => (t < 22 ? 1 : t < FLICK ? Math.round(Math.pow(300, clamp((t - 22) / (FLICK - 22)))) : 300);

// ---------------------------------------------------------------- the passers-by
const kAt = (t: number) => (t < 22 ? 1 : t < 70 ? 1 + 11 * ease.in((t - 22) / 48) : t < 79 ? lerp(12, 1, ease.out((t - 70) / 9)) : 1);
const V0 = 3.0, DT0 = -140, DT1 = 220;
const DARR: number[] = (() => { const a = [0]; for (let t = DT0; t < DT1; t++) a.push(a[a.length - 1] + V0 * kAt(t + 0.5)); return a; })();
const Dist = (t: number) => { const x = clamp(t - DT0, 0, DT1 - DT0 - 1e-6), i = Math.floor(x); return lerp(DARR[i], DARR[i + 1], x - i); };
const SPAN = 1520, wrap = (x: number) => ((((x + 220) % SPAN) + SPAN) % SPAN) - 220;
type Wk = { x: number; y: number; s: number; dir: 1 | -1; stop: number; x0?: number; runner?: boolean; m?: number };
const WK: Wk[] = [
  { x: 296, y: G1 - 38, s: 0.98, dir: 1, stop: 80, x0: 770 },
  { x: 772, y: G1 - 38, s: 0.98, dir: -1, stop: 86, x0: 270 },
  { x: 166, y: G1 - 72, s: 0.9, dir: 1, stop: 95, x0: 640 },
  { x: 886, y: G1 - 72, s: 0.9, dir: -1, stop: 104, x0: 380 },
  { x: 404, y: G1 - 104, s: 0.82, dir: 1, stop: 110, runner: true },
  { x: 650, y: G1 - 104, s: 0.82, dir: -1, stop: 117, runner: true },
  { x: 850, y: G1 - 14, s: 1.02, dir: -1, stop: 125, runner: true },
  { x: 250, y: G1 - 104, s: 0.82, dir: 1, stop: 121, runner: true },
  { x: 900, y: G1 - 104, s: 0.82, dir: -1, stop: 129, runner: true },
  { x: 180, y: G1 - 14, s: 1.02, dir: 1, stop: 134, runner: true },
];
for (const w of WK) if (!w.runner) {
  const dD = Dist(w.stop) - Dist(0), want = w.dir * (w.x - (w.x0 ?? w.x)), n = Math.round((dD - want) / SPAN);
  w.m = (want + n * SPAN) / dD;
}
const RUNV = 14;
const runDist = (tau: number) => (tau <= 0 ? 0 : tau < 8 ? (RUNV * tau * tau) / 16 : RUNV * (tau - 4));
const PHONE_DOWN: Pose = { hip: [0, -186], lean: 8, head: 40, hN: [34, 40], hF: [28, 46], fN: [16, 0], fF: [-16, 0], elbow: 1 };

const Walker: React.FC<{ w: Wk; i: number; t: number; flashAll?: boolean }> = ({ w, i, t, flashAll }) => {
  const s = w.s, flip = w.dir < 0;
  let x: number, pose: Pose, speed = 0, filming = 0;
  if (w.runner) {
    if (t < 76) return null;
    const tau = w.stop - t, d = runDist(tau);
    x = w.x - w.dir * d; speed = tau > 8 ? RUNV : tau > 0 ? (RUNV * tau) / 8 : 0;
    const legs = run((runDist(w.stop - 60) - d) / ((RUN_STRIDE * 0.84 * s) / 0.36));
    const moving: Pose = { ...legs, head: 10, hN: [40, 20], hF: [30, 30] };
    pose = moving; filming = clamp((t - w.stop + 2) / 6);
    if (filming > 0) pose = mixPose(moving, { ...PHONE_DOWN, head: -6, lean: 0 }, ease.inOut(filming));
  } else {
    const m = w.m ?? 1, tt = Math.min(t, w.stop);
    x = wrap(w.x - w.dir * m * (Dist(w.stop) - Dist(tt)));
    speed = t < w.stop ? m * V0 * kAt(t) : 0;
    const legs = walk((m * Dist(tt)) / (2 * STRIDE * s));
    const moving: Pose = { ...legs, lean: 8, head: 40, hN: [34, 40], hF: [28, 46], elbow: 1 };
    filming = clamp((t - w.stop) / 7);
    pose = filming > 0 ? mixPose(moving, { ...PHONE_DOWN, fN: legs.fN, fF: legs.fF, head: -6, lean: 0 }, ease.inOut(filming)) : moving;
  }
  const y = w.y;
  // filming: both hands raise the phone at arm's length toward the juggler
  let j = JJ(x, y, pose, flip, s);
  if (filming > 0) {
    const ph: V = [j.head[0] + w.dir * 70 * s, j.head[1] - 18 * s];
    const lo: V = [j.sh[0] + w.dir * 30 * s, j.sh[1] + 40 * s];
    const tgt = lerpV(lo, ph, ease.inOut(filming));
    pose = reachTo(pose, x, y, tgt, [tgt[0] - w.dir * 6 * s, tgt[1] + 6 * s], flip, s);
    j = JJ(x, y, pose, flip, s);
  }
  const phoneP: V = [(j.wN[0] + j.wF[0]) / 2, (j.wN[1] + j.wF[1]) / 2 - 6 * s];
  // flashes once filming
  const fl = filming >= 1 ? (() => { const per = 11 + Math.floor(rnd(i) * 7), ph = (t - w.stop - 2 - i * 2 + 400 * per) % per; return ph < 4 ? 1 - ph / 4 : 0; })() : 0;
  const flv = flashAll && filming >= 1 && i % 2 === 0 ? 0.9 : fl;
  const ghosts = speed > 7 ? [3, 2, 1] : [];
  const body = (gx: number, op: number, k: number) => <Hero key={k} x={gx} y={y} s={s} look={BOLD_GREY} flip={flip} pose={pose} shadow={op === 1 ? 0.2 : 0} opacity={op} />;
  return (
    <g>
      {ghosts.map((g) => body(x - w.dir * speed * 0.55 * g, 0.16 + 0.06 * (3 - g), g))}
      {body(x, 1, 0)}
      {filming < 1 && <Glow at={[lerp(phoneP[0], j.head[0], 0.4), lerp(phoneP[1], j.head[1], 0.45)]} r={50 * s} color={BLUE} a={0.55 * (1 - filming)} />}
      {filming < 0.5 && <PhoneInHand p={phoneP} s={s * 1.1} rot={w.dir * 60} screen={1 - 0.6 * filming} />}
      {filming >= 0.5 && <FilmPhone p={phoneP} s={s} dir={w.dir} on={ease.out(clamp((filming - 0.5) * 2))} fl={flv} />}
    </g>
  );
};

/** a phone held up to film: big, screen lit toward the holder, lens toward the juggler; fl = flash 0..1 */
const FilmPhone: React.FC<{ p: V; s: number; dir: number; on: number; fl: number }> = ({ p, s, dir, on, fl }) => {
  const k = s * lerp(1.2, 2.3, on), lens: V = [p[0] + dir * 3 * k, p[1] - 11 * k];
  return (
    <g>
      <Glow at={[p[0] - dir * 30 * k, p[1]]} r={60 * k} color="#cfe4ff" a={0.35 * on} />
      <g transform={`translate(${p[0]} ${p[1]}) scale(${k})`}>
        <rect x={-9} y={-16} width={18} height={32} rx={3} fill="#1c1c22" stroke="#000" strokeWidth={2} />
        <rect x={-6.5} y={-13} width={13} height={26} rx={2} fill="#dcecff" opacity={0.95} />
        <circle cx={dir * 3} cy={-11} r={2} fill="#000" />
      </g>
      {fl > 0 && <g>
        <Glow at={lens} r={210 * s} color="#ffffff" a={0.95 * fl} />
        <circle cx={lens[0]} cy={lens[1]} r={16 * s * fl} fill="#fff" />
        {[0, 90, 45, 135].map((a, n) => { const L = (n < 2 ? 120 : 64) * s * fl; return <line key={a} x1={lens[0]} y1={lens[1] - L} x2={lens[0]} y2={lens[1] + L} stroke="#fff" strokeWidth={n < 2 ? 5 : 3} strokeLinecap="round" transform={`rotate(${a} ${lens[0]} ${lens[1]})`} opacity={fl} />; })}
      </g>}
    </g>
  );
};

// ---------------------------------------------------------------- the street
const Street1: React.FC<{ off?: boolean }> = ({ off }) => (
  <g>
    {Array.from({ length: 8 }, (_, i) => { const h = 560 - ((i * 37) % 3) * 70, x = -120 + i * 190, b = G1 - 120;
      return <g key={i}><rect x={x} y={b - h} width={176} height={h} fill="#111116" stroke="#1c1c22" strokeWidth={2} />
        {[0, 1, 2, 3].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={x + 30 + c * 76} y={b - h + 46 + r * 110} width={36} height={52} fill={rnd(i * 9 + r * 3 + c) > 0.8 ? "#2e2a20" : "#1d1d24"} />))}</g>; })}
    <rect x={-400} y={G1 - 120} width={1880} height={182} fill="#1b1b20" />
    <rect x={-400} y={G1 - 122} width={1880} height={4} fill="#34343a" />
    {Array.from({ length: 14 }, (_, i) => <line key={i} x1={-200 + i * 120} y1={G1 - 118} x2={-240 + i * 120} y2={G1 + 60} stroke="#26262c" strokeWidth={3} />)}
    {[G1 - 80, G1 - 30].map((y) => <line key={y} x1={-400} y1={y} x2={1480} y2={y} stroke="#24242a" strokeWidth={2} />)}
    <rect x={-400} y={G1 + 60} width={1880} height={16} fill="#3a3a42" />
    <rect x={-400} y={G1 + 76} width={1880} height={800} fill="#0d0d10" />
    {/* the lamp: post on the back edge of the pavement, arm over the pavement, a warm cone */}
    {!off && <path d={`M${LAMP[0] - 16} ${LAMP[1] + 8} L${LAMP[0] + 16} ${LAMP[1] + 8} L${HX + 290} ${G1 + 40} L${LAMP[0] - 300} ${G1 + 40} Z`} fill="url(#sg-cone)" />}
    {!off && <ellipse cx={LAMP[0] + 20} cy={G1 - 30} rx={330} ry={70} fill="#ffd9a0" opacity={0.08} />}
    <rect x={232} y={LAMP[1] - 10} width={14} height={G1 - 120 - LAMP[1] + 10} fill="#2c2c32" stroke="#000" strokeWidth={2} />
    <rect x={226} y={G1 - 150} width={26} height={32} fill="#2c2c32" stroke="#000" strokeWidth={2} />
    <path d={`M239 ${LAMP[1] - 6} Q240 ${LAMP[1] - 46} 300 ${LAMP[1] - 40} L${LAMP[0]} ${LAMP[1] - 26}`} fill="none" stroke="#2c2c32" strokeWidth={10} />
    <path d={`M${LAMP[0] - 36} ${LAMP[1] - 18} L${LAMP[0] + 36} ${LAMP[1] - 18} L${LAMP[0] + 22} ${LAMP[1] + 4} L${LAMP[0] - 22} ${LAMP[1] + 4} Z`} fill="#34343a" stroke="#000" strokeWidth={2} />
    <ellipse cx={LAMP[0]} cy={LAMP[1] + 5} rx={20} ry={6} fill={off ? "#4a4a50" : "#fff3c8"} />
    {!off && <Glow at={[LAMP[0], LAMP[1] + 10]} r={150} color="#ffd9a0" a={0.5} />}
  </g>
);

/** the scene without words. thumb = the neck catch with all seven filming */
export const StreetScene: React.FC<{ t: number; thumb?: boolean; you?: boolean; dark?: boolean; jt0?: number; bare?: boolean }> = ({ t, thumb, you, dark, jt0, bare }) => {
  const jt = jt0 ?? (thumb ? 98 : t), ct = thumb ? 150 : t;
  const pose = poseAt(jt), ball = ballAt(jt), spin = jt * 14;
  const n = thumb ? 1000 : countAt(t), gold = n >= 1000;
  const z = thumb ? 1 : t < FLICK ? 1 : lerp(1, 1.1, ease.inOut(clamp((t - FLICK) / 75)));
  const focus: V = [lerp(540, HX + 30, clamp((t - FLICK) / 75)), 1170];
  const order = WK.map((w, i) => ({ w, i })).sort((a, b) => a.w.y - b.w.y);
  const spot = thumb ? 1 : ease.out(clamp((t - FLICK) / 3));
  const numOp = clamp((t + 16) / 4), pop = gold && !thumb ? 1 + 0.25 * Math.max(0, 1 - (t - FLICK) / 8) : 1;
  return (
    <g transform={camT(z, focus, 1170)}>
      <Street1 off={dark} />
      {dark && <rect x={-400} y={0} width={1880} height={2400} fill="#000" opacity={0.35} />}
      {dark && spot > 0 && <g>
        <path d={`M${HX - 40} 140 L${HX + 40} 140 L${HX + 250} ${G1 + 30} L${HX - 250} ${G1 + 30} Z`} fill="url(#sg-spot)" opacity={spot} />
        <ellipse cx={HX + 10} cy={G1 - 2} rx={260} ry={54} fill="#fff4d6" opacity={0.22 * spot} />
        <Glow at={[HX, 150]} r={180} color="#fff4d6" a={0.6 * spot} />
      </g>}
      {you && !dark && t > 22 && t < FLICK - 4 && <rect x={-400} y={0} width={1880} height={G1 - 120} fill="#8090a8" opacity={Math.sin(t * 1.9) > 0 ? 0.13 : 0} />}
      {order.filter(({ w }) => w.y < G1 - 20).map(({ w, i }) => <Walker key={i} w={w} i={i} t={ct} flashAll={thumb} />)}
      <Hero x={HX} y={G1} s={1} look={BOLD} pose={pose} />
      {dark && spot > 0 && <Glow at={[HX, G1 - 200]} r={260} color="#fff4d6" a={0.25 * spot} />}
      {you && (() => { const h = JJ(HX, G1, pose).head; return <Tag x={HX - 10} y={Math.min(h[1] - 64, G1 - 480)} s="YOU" size={46} c={gold ? GOLD : "#f2f2f2"} />; })()}
      {order.filter(({ w }) => w.y >= G1 - 20).map(({ w, i }) => <Walker key={i} w={w} i={i} t={ct} flashAll={thumb} />)}
      <Football p={ball} r={BR} spin={spin} />
      {gold && <Glow at={[770, 930]} r={200} color={GOLD} a={0.3} />}
      {you && !thumb && !bare && <Num x={250} y={900} s={`DAY ${dayAt(t)}`} c={gold ? GOLD : "#bdbdc4"} size={54} anchor="start" op={numOp} />}
      {!bare && <Num x={770} y={968} s={fmt(n)} c={gold ? GOLD : "#f2f2f2"} size={gold ? 108 : 96} op={numOp} pop={pop} />}
    </g>
  );
};
