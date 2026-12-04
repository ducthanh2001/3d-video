// WHO SURVIVES TO THE TOP?  SNOW FX v8 (agent SNOWFX). World coords, drawn inside the camera.
//   SnowBack  (behind the figures): cornice burst, the ROLLING snowball 6-600 down the serac, a hop where the serac meets the shelf, across the
//                                    shelf, a big drop off the LIP + bounce on the face, down to TALENT; the smash powder; the big shatter
//                                    chunks + the stream of chunks past the climbing pair (none after 1020)
//   SnowFront (in front of figures): the SMASH flash + debris at 600, the chunks that HIT someone (tl.HITS), the snapped branch + snow
//                                    shower at FEAR's tree, light drifting snow after the smash.
// Every value is a pure function of t (hash / seeded rng at module load, never Math.random).
// EXPORTS for other agents: ballCenter(t) / ballRadius(t) = exactly where the ball is drawn (null after the smash).
import React from "react";
import { V, clamp, hash, lerp, rng } from "../../kit/core";
import { DOWN, FEAR_TREE_S, LIP, OUT, S1, SHELF_Y, SMASH, SPOT, SW, climbM, climbS, loopT, outAt, rBall, sBall, surf } from "./tl";
import { camAt } from "./cam";

// ---------------------------------------------------------------- helpers
const TAU = Math.PI * 2;
const sm = (a: number, b: number, t: number) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const fr = (x: number) => x - Math.floor(x);
const f1 = (n: number) => n.toFixed(1);
const S2 = S1 + SW; // the LIP (shelf -> face)
/** tangent DOWN the path at s (down the slopes; LEFT on the shelf) */
const tanAt = (s: number): V => (s > S1 && s <= S2 ? [-1, 0] : DOWN);
/** path point at s lifted h px along the local normal */
const so = (s: number, h: number): V => { const p = surf(s), o = outAt(s); return [p[0] + o[0] * h, p[1] + o[1] * h]; };
/** world point -> FACE coords [s, h] (valid below the lip) */
const toSH = (p: V): V => { const dx = p[0] - LIP[0], dy = p[1] - LIP[1]; return [S2 + dx * DOWN[0] + dy * DOWN[1], dx * OUT[0] + dy * OUT[1]]; };
/** direction in the local path frame at s: 0 deg = down the path, 90 = out into the air, 180 = back up the path */
const dirAt = (s: number, deg: number): V => { const a = (deg * Math.PI) / 180, T = tanAt(s), O = outAt(s); return [T[0] * Math.cos(a) + O[0] * Math.sin(a), T[1] * Math.cos(a) + O[1] * Math.sin(a)]; };
const G = 0.55; // gravity px/frame^2 (world +y)
const SN = { lt: "#cad6e5", hi: "#b2c1d5", mid: "#97a8bf", base: "#8396b0", dk: "#65778f", dk2: "#4a596f", ink: "#141b28" };
const CHUNK_COLS = [SN.hi, SN.mid, SN.base, SN.lt, SN.dk];
/** first frame at which sBall reaches s */
const tAtS = (s: number) => { for (let t = 0; t <= SMASH; t += 0.5) if (sBall(t) >= s) return t; return SMASH; };

/** an irregular 5-sided snow crumb (loose debris) */
const chunkD = (c: V, size: number, rotDeg: number, seed: number) => {
  const r0 = (rotDeg * Math.PI) / 180;
  let d = "";
  for (let i = 0; i < 5; i++) {
    const a = r0 + (i / 5) * TAU + (hash(seed + i * 1.7) - 0.5) * 0.7, r = size * (0.65 + 0.45 * hash(seed + i * 2.9 + 4));
    d += `${i ? "L" : "M"}${f1(c[0] + Math.cos(a) * r)} ${f1(c[1] + Math.sin(a) * r)}`;
  }
  return d + "Z";
};
type Part = { p: V; size: number; op: number; rot: number; seed: number; chunk: boolean };
const drawParts = (ps: Part[], key: string) =>
  ps.map((q, i) =>
    q.chunk ? (
      <path key={`${key}${i}`} d={chunkD(q.p, q.size, q.rot, q.seed)} fill={CHUNK_COLS[Math.floor(hash(q.seed + 0.3) * 5)]} stroke={SN.ink} strokeWidth={Math.max(1, q.size * 0.14)} strokeOpacity={0.55} opacity={q.op} />
    ) : (
      <circle key={`${key}${i}`} cx={f1(q.p[0])} cy={f1(q.p[1])} r={f1(q.size * 0.6)} fill={hash(q.seed + 0.7) > 0.5 ? SN.lt : SN.hi} opacity={q.op * 0.85} />
    ),
  );
/** a burst: n particles from point c, directions in [a0, a1] (local path-frame degrees at s, see dirAt) */
const burst = (c: V, s: number, age: number, life: number, n: number, a0: number, a1: number, sp0: number, sp1: number, sz: number, seed: number, g = G): Part[] => {
  if (age < 0 || age > life) return [];
  const out: Part[] = [];
  for (let i = 0; i < n; i++) {
    const h1 = hash(seed + i * 3.1), h2 = hash(seed + i * 5.3 + 1), h3 = hash(seed + i * 7.7 + 2);
    const d = dirAt(s, lerp(a0, a1, h1)), sp = lerp(sp0, sp1, h2);
    const p: V = [c[0] + d[0] * sp * age, c[1] + d[1] * sp * age + 0.5 * g * age * age];
    out.push({ p, size: sz * (0.4 + 1.1 * h3 * h3), op: 1 - (age / life) ** 2, rot: age * (8 + 20 * h1) + h2 * 360, seed: seed + i * 13.3, chunk: h3 > 0.35 });
  }
  return out;
};
const Puff: React.FC<{ c: V; r: number; op: number; fill?: string }> = ({ c, r, op, fill = "url(#avPuff)" }) =>
  op > 0.01 && r > 0.5 ? <circle cx={f1(c[0])} cy={f1(c[1])} r={f1(r)} fill={fill} opacity={clamp(op).toFixed(3)} /> : null;

// ---------------------------------------------------------------- defs
export const SnowDefs: React.FC = () => (
  <defs>
    <radialGradient id="avPuff" cx="0.5" cy="0.5" r="0.5" fx="0.45" fy="0.38">
      <stop offset="0" stopColor="#c3d0e0" stopOpacity="0.75" />
      <stop offset="0.55" stopColor="#99aac1" stopOpacity="0.45" />
      <stop offset="1" stopColor="#7d8fa9" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="avPowder" cx="0.5" cy="0.5" r="0.5" fx="0.44" fy="0.26">
      <stop offset="0" stopColor="#d2dce9" stopOpacity="0.97" />
      <stop offset="0.45" stopColor="#9eaec4" stopOpacity="0.95" />
      <stop offset="0.8" stopColor="#62738f" stopOpacity="0.85" />
      <stop offset="1" stopColor="#56667f" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="avBallShade" cx="0.5" cy="0.5" r="0.5" fx="0.33" fy="0.3">
      <stop offset="0" stopColor="#eef4fa" stopOpacity="0.45" />
      <stop offset="0.42" stopColor="#c8d4e3" stopOpacity="0" />
      <stop offset="0.78" stopColor="#2e3d55" stopOpacity="0.35" />
      <stop offset="1" stopColor="#1d2a3f" stopOpacity="0.7" />
    </radialGradient>
    <radialGradient id="avFlash" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#f2f7fc" stopOpacity="1" />
      <stop offset="0.5" stopColor="#d6e2ef" stopOpacity="0.7" />
      <stop offset="1" stopColor="#b8c8dc" stopOpacity="0" />
    </radialGradient>
    {/* billowing edges for the smash powder */}
    <filter id="avBillow" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves={2} seed={7} result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale={60} xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </defs>
);

// ================================================================= THE SNOWBALL (6-600)
const ballR = (tt: number) => Math.max(rBall(tt), 32);
const LJ = 57;                     // the drop off the lip: airborne from contact s S2 (~513) to S2 + LJ (lands ~525, synced with the audio)
const BOUNCE_LEN = 130;            // ... then one bounce on the face
const HOP0 = S1, HOP_LEN = 90;     // it SLAMS into the shelf at s 1800 (~423.5, audio hit) and hops
/** where the ball's centre is at frame tt (path-aware: serac -> concave corner -> shelf hop -> lip drop -> face bounce -> face) */
const ballC = (tt: number): V => {
  const s = sBall(tt), r = ballR(tt);
  if (s <= S1 || s > S2 + LJ) {
    if (s <= S1) {
      // concave corner: shift the contact back so the centre path runs smoothly into the shelf offset line (no penetration, no jump)
      const d = r * Math.tan((27.5 * Math.PI) / 180), w = d * sm(0, 1, 1 - Math.abs(s - S1) / (4 * d));
      return so(s - w, r);
    }
    // the face: one big bounce after the drop
    let H = 0;
    if (s < S2 + LJ + BOUNCE_LEN) { const u = (s - S2 - LJ) / BOUNCE_LEN; H = 4 * u * (1 - u) * 0.45 * r; }
    return so(s, r + H);
  }
  if (s <= S2) {
    const d = r * Math.tan((27.5 * Math.PI) / 180), w = d * sm(0, 1, 1 - Math.abs(s - S1) / (4 * d));
    let H = 0;
    if (s > HOP0 && s < HOP0 + HOP_LEN) { const u = (s - HOP0) / HOP_LEN; H = 4 * u * (1 - u) * (0.35 * r + 30); }
    const x = surf(S1)[0] - (s + w - S1);
    return [x, SHELF_Y - r - H];
  }
  // airborne off the lip: quadratic Bezier, launched horizontally, landing on the face at contact S2 + LJ
  const u = (s - S2) / LJ, L: V = [LIP[0], SHELF_Y - r], E = so(S2 + LJ, r), C: V = [L[0] + (E[0] - L[0]) * 0.55, L[1]];
  const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u;
  return [a * L[0] + b * C[0] + c * E[0], a * L[1] + b * C[1] + c * E[1]];
};
const ballV = (tt: number): V => { const a = ballC(tt - 1), b = ballC(tt + 1); return [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2]; };
/** exactly where the ball is drawn (world), null when it is not there */
export const ballCenter = (t: number): V | null => { const tt = loopT(t); return tt >= 6 && tt < SMASH ? ballC(tt) : null; };
export const ballRadius = (t: number) => ballR(loopT(t));
/** rolling angle: integrated distance / radius, exaggerated 1.6x so the roll READS (the user: it looked still). CCW (the path goes left) */
const ROT_GAIN = 1.6, ROT_N = 620;
const ROT: number[] = (() => { const a = [0]; for (let k = 0; k <= ROT_N; k++) a.push(a[k] + (ROT_GAIN * (sBall(k + 1) - sBall(k))) / Math.max(rBall(k + 0.5), 24)); return a; })();
const rotAt = (tt: number) => { const k = clamp(Math.floor(tt), 0, ROT_N); return -(ROT[k] + (ROT[k + 1] - ROT[k]) * clamp(tt - k)); };
const JAG = [0.84, 1.06, 0.72, 0.98, 0.7, 1.08, 0.86];
const outlineD = (rot: number, m: number) => {
  let d = "";
  const N = 44;
  for (let i = 0; i < N; i++) {
    const th = (i / N) * TAU, a = th - rot;
    const q = fr(a / TAU) * 7, j = Math.floor(q), f = q - j;
    const rj = lerp(JAG[j % 7], JAG[(j + 1) % 7], f);
    const lump = 0.955 + 0.03 * Math.sin(5 * a + 1) + 0.018 * Math.sin(9 * a + 2) + 0.012 * Math.sin(14 * a);
    const r = lerp(rj, lump, m);
    d += `${i ? "L" : "M"}${(Math.cos(th) * r).toFixed(4)} ${(Math.sin(th) * r).toFixed(4)}`;
  }
  return d + "Z";
};
const PATCH = Array.from({ length: 14 }, (_, k) => {
  const a = hash(k * 7.3) * TAU, rho = Math.sqrt(hash(k * 3.1 + 1)) * 0.85;
  return { x: Math.cos(a) * rho, y: Math.sin(a) * rho, rx: 0.12 + 0.2 * hash(k + 9), ry: 0.06 + 0.11 * hash(k + 19), ang: hash(k + 29) * 180, col: [SN.lt, SN.mid, SN.dk, SN.hi][k % 4] };
});
/** packed-snow bands wrapped around it: strong curved stripes that make the rotation obvious */
const BANDS = [0, 1, 2].map((k) => {
  const a = k * 2.1 + 0.4, off = -0.45 + k * 0.45;
  const n: V = [Math.cos(a), Math.sin(a)], tg: V = [-n[1], n[0]];
  const p0: V = [n[0] * off - tg[0] * 1.2, n[1] * off - tg[1] * 1.2], p1: V = [n[0] * off + tg[0] * 1.2, n[1] * off + tg[1] * 1.2];
  const m: V = [n[0] * (off + 0.22), n[1] * (off + 0.22)];
  return `M${p0[0].toFixed(3)} ${p0[1].toFixed(3)} Q${m[0].toFixed(3)} ${m[1].toFixed(3)} ${p1[0].toFixed(3)} ${p1[1].toFixed(3)}`;
});
/** dark stones frozen into it (more as it grows): the clearest rotation markers */
const STONES = Array.from({ length: 10 }, (_, k) => {
  const a = hash(k * 9.7 + 3) * TAU, rho = 0.2 + 0.7 * hash(k * 2.3 + 8);
  return { x: Math.cos(a) * rho, y: Math.sin(a) * rho, r: 0.07 + 0.06 * hash(k + 90), from: k < 3 ? 15 : 60 + k * 45 };
});
const BALL_ON = (tt: number) => tt >= 6 && tt < SMASH;

const BallBody: React.FC<{ tt: number }> = ({ tt }) => {
  const r = ballR(tt), c = ballC(tt), rot = rotAt(tt), m = sm(12, 32, tt);
  const d = outlineD(rot, m), deg = ((rot * 180) / Math.PI).toFixed(2);
  const strain = sm(586, 599, tt);
  return (
    <g transform={`translate(${f1(c[0])} ${f1(c[1])}) scale(${r.toFixed(3)})`}>
      <clipPath id="avBallClip"><path d={d} /></clipPath>
      <path d={d} fill={SN.hi} />
      <g clipPath="url(#avBallClip)">
        <g transform={`rotate(${deg})`}>
          {PATCH.map((p, i) => <ellipse key={i} cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} transform={`rotate(${p.ang.toFixed(1)} ${p.x.toFixed(3)} ${p.y.toFixed(3)})`} fill={p.col} opacity={0.75} />)}
          {BANDS.map((b, i) => <path key={`b${i}`} d={b} fill="none" stroke={i === 1 ? "#dbe5f0" : SN.dk} strokeWidth={0.07} strokeLinecap="round" opacity={0.75} />)}
          {STONES.filter((l) => tt > l.from).map((l, i) => (
            <path key={`s${i}`} d={chunkD([l.x, l.y], l.r, i * 40, i * 7 + 3)} fill="#343b4a" stroke="#0e131c" strokeWidth={0.015} opacity={sm(l.from, l.from + 15, tt)} />
          ))}
          {m < 0.99 && <path d="M-0.2 -0.9 L0.35 -0.1 L-0.1 0.6 M0.35 -0.1 L0.95 0.1" fill="none" stroke={SN.dk2} strokeWidth={0.05} opacity={1 - m} />}
        </g>
        <circle r={1.1} fill="url(#avBallShade)" />
        <circle r={0.93} fill="none" stroke="#e8f0f8" strokeWidth={0.06} strokeDasharray="1.9 4.1" transform="rotate(170)" opacity={0.85} />
        {strain > 0 && <path d="M-0.9 -0.3 L-0.4 -0.1 L-0.15 0.25 L0.3 0.2 L0.55 0.6 M-0.4 -0.1 L-0.2 -0.6 L0.2 -0.75 M0.3 0.2 L0.8 -0.1" fill="none" stroke="#0c121d" strokeWidth={0.04} strokeLinejoin="round" opacity={strain} />}
      </g>
      <path d={d} fill="none" stroke={SN.ink} strokeWidth={(2.8 / r).toFixed(4)} opacity={0.85} />
    </g>
  );
};
/** impacts of the ball: [s at which it lands, strength] -> bursts at the frame it reaches that s */
/** keyed by POSITION (sBall), so they match the audio: shelf slam 1800 (~423.5), hop landing, face landing S2+LJ (~525), bounce landing */
const IMPACTS: [number, number][] = [[S1, 1.3], [HOP0 + HOP_LEN, 0.6], [S2 + LJ, 1.5], [S2 + LJ + BOUNCE_LEN, 0.7]];
const IMPACT_T = IMPACTS.map(([s]) => tAtS(s));
const Ball: React.FC<{ tt: number }> = ({ tt }) => {
  if (!BALL_ON(tt)) return null;
  const r = ballR(tt), s = sBall(tt), c = ballC(tt);
  const sh = surf(s), T = tanAt(s), shDeg = (Math.atan2(T[1], T[0]) * 180) / Math.PI;
  const lift = Math.hypot(c[0] - so(s, r)[0], c[1] - so(s, r)[1]);
  // dust kicked up behind it, hugging the surface
  const dust: React.ReactNode[] = [];
  for (let k = 7; k >= 1; k--) {
    const ta = tt - 2.5 * k;
    if (ta < 10) continue;
    const sa = sBall(ta), ra = ballR(ta), p = so(sa - ra * 0.25, ra * 0.35 + k * 6);
    dust.push(<Puff key={`d${k}`} c={[p[0], p[1] - k * 4]} r={ra * (0.5 + 0.13 * k)} op={0.6 * (1 - k / 8)} />);
  }
  // loose snow flung off the top/back as it rolls
  const trail: Part[] = [];
  const L = 22;
  for (let i = 0; i < 48; i++) {
    const ph = hash(i * 3.17 + 0.5) * L, cyc = Math.floor((tt + ph) / L), age = tt + ph - cyc * L, tau = tt - age;
    if (tau < 8 || tau >= SMASH) continue;
    const id = i * 977 + cyc * 131, h1 = hash(id), h2 = hash(id + 1.3), h3 = hash(id + 2.9);
    const sT = sBall(tau), c0 = ballC(tau), r0 = ballR(tau), vb = ballV(tau), dd = dirAt(sT, 55 + 120 * h1), sp = 1.5 + 4.5 * h2;
    const p: V = [c0[0] + dd[0] * r0 * 0.95 + (vb[0] * 0.4 + dd[0] * sp) * age, c0[1] + dd[1] * r0 * 0.95 + (vb[1] * 0.4 + dd[1] * sp) * age + 0.5 * G * age * age];
    trail.push({ p, size: (2.5 + 9 * h3 * h3) * (0.7 + r0 / 220), op: 1 - (age / L) ** 2, rot: age * 15 + h1 * 360, seed: id, chunk: h3 > 0.45 });
  }
  // impact bursts (shelf hop landing, the drop off the lip, the bounce on the face)
  const bursts: Part[] = [];
  const bpuffs: React.ReactNode[] = [];
  IMPACTS.forEach(([si, k], bi) => {
    const ag = tt - IMPACT_T[bi], rb = ballR(IMPACT_T[bi]);
    bursts.push(...burst(surf(si), si, ag, 26, Math.round(16 * k), 15, 165, 3, 10 * k, 7 + rb * 0.05, 500 + bi * 70));
    if (ag >= 0 && ag < 28) for (let j = 0; j < 5; j++) {
      const dd = dirAt(si, 10 + j * 40), p0 = so(si, rb * 0.25);
      bpuffs.push(<Puff key={`ip${bi}${j}`} c={[p0[0] + dd[0] * ag * 3.5 * k, p0[1] + dd[1] * ag * 3.5 * k]} r={rb * (0.4 + ag * 0.05) * k} op={0.8 * (1 - ag / 28)} />);
    }
  });
  return (
    <g>
      <ellipse cx={f1(sh[0])} cy={f1(sh[1])} rx={f1(r * 1.1)} ry={f1(r * 0.18)} transform={`rotate(${shDeg.toFixed(1)} ${f1(sh[0])} ${f1(sh[1])})`} fill="#0b111c" opacity={(0.45 * (1 - clamp(lift / (r * 1.2)) * 0.7)).toFixed(3)} />
      {dust}
      {drawParts(trail, "tr")}
      <BallBody tt={tt} />
      {bpuffs}
      {drawParts(bursts, "bu")}
    </g>
  );
};

/** frame 2-26: the cornice breaks off, powder bursts, chunks drop */
const CorniceBurst: React.FC<{ tt: number }> = ({ tt }) => {
  const age = tt - 2;
  if (age < 0 || age > 24) return null;
  const p0 = so(-12, 26);
  const puffs = Array.from({ length: 7 }, (_, k) => {
    const dd = dirAt(0, 40 + k * 28), sp = 2 + 2.5 * hash(k + 3);
    return <Puff key={k} c={[p0[0] + dd[0] * sp * age, p0[1] + dd[1] * sp * age - 0.4 * age]} r={16 + age * (2.6 + 1.5 * hash(k))} op={0.85 * (1 - age / 24)} />;
  });
  return <g>{puffs}{drawParts(burst(p0, 0, age, 24, 14, 20, 200, 1.5, 6, 7, 77), "cb")}</g>;
};

// ================================================================= THE SMASH (600) + the hard CHUNKS (600-1020)
// A chunk = a chain of hops along the path (s, h along the local normal), each hop a parabola with peak pk. Built once with a seeded rng.
type Hop = { t: number; s: number; h: number; pk: number };
type Chunk = { size: number; seed: number; hops: Hop[]; spin: number; rot0: number; front: boolean; tEnd: number; nv: number };
const BALL_AT_SMASH = ballC(SMASH - 1), SH_SM = toSH(BALL_AT_SMASH), S_SM = SH_SM[0], H_SM = SH_SM[1], R_SM = ballR(SMASH - 1);
const STREAM_END = 1020; // no chunks after this frame
const pushHops = (c: Chunk, speed: number, tStop: number, sStop: number, r: () => number) => {
  let last = c.hops[c.hops.length - 1];
  while (last.t < tStop && last.s < sStop) {
    const P = lerp(9, 17, r()) * (0.75 + c.size / 140), len = speed * P * lerp(0.8, 1.2, r());
    last = { t: last.t + P, s: last.s + len, h: c.size * 0.72, pk: len * lerp(0.05, 0.18, r()) };
    c.hops.push(last);
  }
};
/** route a chunk from (t0, s0, h0) so it is at (sT, hT) exactly at frame tH, then it rebounds and keeps tumbling */
const routed = (size: number, t0: number, s0: number, h0: number, tH: number, sT: number, hT: number, speedAfter: number, tStop: number, r: () => number): Chunk => {
  const c: Chunk = { size, seed: Math.floor(r() * 1e5), hops: [{ t: t0, s: s0, h: h0, pk: 0 }], spin: lerp(6, 14, r()) * (r() > 0.5 ? 1 : -1), rot0: r() * 360, front: true, tEnd: tStop, nv: 6 + Math.floor(r() * 3) };
  const n = Math.max(1, Math.round((tH - t0) / 13));
  for (let k = 1; k <= n; k++) {
    const u = k / n, len = (sT - s0) / n;
    c.hops.push({ t: t0 + (tH - t0) * u, s: s0 + (sT - s0) * u + (k < n ? (r() - 0.5) * len * 0.2 : 0), h: k < n ? size * 0.72 : hT, pk: Math.abs(len) * lerp(0.06, 0.16, r()) + (k === n ? 25 : 0) });
  }
  c.hops.push({ t: tH + 10, s: sT + speedAfter * 10, h: size * 0.72, pk: 40 + size * 0.6 });
  pushHops(c, speedAfter * 1.4, tStop, 5200, r);
  return c;
};
/** FEAR's tree: mirrors world.tsx (root surf(FEAR_TREE_S); TR2 = root + OUT*66 + (0,-110); TR3 top = root + OUT*50 + (0,-215)).
 *  (world.tsx has no treeTop() export yet; swap TREE_TOP for it once it exists) */
const TREE_BASE = surf(FEAR_TREE_S);
const TREE_TOP: V = [TREE_BASE[0] + OUT[0] * 50, TREE_BASE[1] + OUT[1] * 50 - 215];
const TREE_CROWN: V = [TREE_BASE[0] + OUT[0] * 60, TREE_BASE[1] + OUT[1] * 60 - 165];
const TREE_HITS: [number, number, V][] = [[659, 50, [TREE_TOP[0] + 10, TREE_TOP[1] + 5]], [665, 62, [TREE_CROWN[0] - 5, TREE_CROWN[1]]], [671, 42, [TREE_CROWN[0] + 15, TREE_CROWN[1] + 55]]];
const CHUNKS: Chunk[] = (() => {
  const r = rng(4242), out: Chunk[] = [];
  // 1) BIG shards of the ball (600-700): fly out of the burst, then tumble down the face fast
  for (let i = 0; i < 13; i++) {
    const size = lerp(34, 78, r());
    const a = r() * TAU, rr = R_SM * Math.sqrt(r()) * 0.8;
    const s0 = S_SM + Math.cos(a) * rr, h0 = Math.max(size, H_SM + Math.sin(a) * rr);
    const c: Chunk = { size, seed: Math.floor(r() * 1e5), hops: [{ t: SMASH, s: s0, h: h0, pk: 0 }], spin: lerp(5, 12, r()) * (r() > 0.5 ? 1 : -1), rot0: r() * 360, front: false, tEnd: 700, nv: 6 + Math.floor(r() * 3) };
    c.hops.push({ t: SMASH + lerp(10, 20, r()), s: s0 + lerp(150, 450, r()), h: size * 0.72, pk: lerp(40, 130, r()) });
    pushHops(c, lerp(16, 30, r()), 700, 5200, r);
    out.push(c);
  }
  // 2) HIT chunks (tl.HITS), drawn in front of the figures
  {  // 628 OVERTHINKING's body (on his ledge at SPOT.overthinking)
    const p = surf(SPOT.overthinking), [sT, hT] = toSH([p[0], p[1] - 150]);
    out.push(routed(56, SMASH, S_SM + 60, H_SM - 30, 628, sT, hT, 14, 700, r));
  }
  // 659 / 665 / 671 FEAR's tree: three big chunks crash into / around its crown
  TREE_HITS.forEach(([tH, size, p], k) => {
    const [sT, hT] = toSH(p);
    out.push(routed(size, SMASH + 3 + k * 3, S_SM + 80 + k * 30, H_SM - 40 * k, tH, sT, hT, 9, 712, r));
  });
  {  // 740 DISCIPLINE's arm
    const s = climbS(740), [sT, hT] = toSH(so(s, 80));
    out.push(routed(30, 740 - 44, sT - 44 * 22, 22, 740, sT, hT, 16, 870, r));
  }
  {  // 848 MOTIVATION's head
    const [sT, hT] = toSH(so(climbM(848), 130));
    out.push(routed(21, 848 - 40, Math.max(S2 + 10, sT - 40 * 22), 15, 848, sT, hT, 16, 960, r));
  }
  // 3) the STREAM past the climbing pair: medium 690-850, small 850-1000; they enter above the camera (or tumble over the lip near the top)
  let t0 = 690;
  while (t0 < 1000) {
    const small = t0 >= 850;
    const size = small ? lerp(9, 19, r()) : lerp(20, 36, r());
    const speed = lerp(17, 28, r());
    const top = Math.min(climbS(t0 + 40), climbM(t0 + 40));
    const s0 = Math.max(S2 - 60, top - lerp(950, 1150, r()));
    const c: Chunk = { size, seed: Math.floor(r() * 1e5), hops: [{ t: t0, s: s0, h: size * 0.72, pk: 0 }], spin: lerp(6, 16, r()) * (r() > 0.5 ? 1 : -1), rot0: r() * 360, front: r() < 0.18, tEnd: STREAM_END + 2, nv: 5 + Math.floor(r() * 3) };
    pushHops(c, speed, t0 + 120, 5200, r);
    out.push(c);
    t0 += small ? lerp(2.6, 4.4, r()) : lerp(4, 7, r());
  }
  return out;
})();
const chunkAt = (c: Chunk, tt: number): { s: number; h: number } | null => {
  const hs = c.hops;
  if (tt < hs[0].t || tt > hs[hs.length - 1].t || tt > c.tEnd) return null;
  let i = 0;
  while (i < hs.length - 2 && tt > hs[i + 1].t) i++;
  const a = hs[i], b = hs[i + 1], u = clamp((tt - a.t) / Math.max(1e-6, b.t - a.t));
  return { s: lerp(a.s, b.s, u), h: lerp(a.h, b.h, u) + 4 * u * (1 - u) * b.pk };
};
/** a hard, angular snow/ice block: dark blue-grey body, the up-facing facet lit, an ice glint on its top edge */
const BODY_COLS = ["#5f7190", "#6b7e9b", "#566782", "#7386a2"];
const HardChunk: React.FC<{ c: Chunk; tt: number; op: number }> = ({ c, tt, op }) => {
  const q = chunkAt(c, tt);
  if (!q || op <= 0.01) return null;
  const ctr = so(q.s, q.h), rot = ((c.rot0 + c.spin * (tt - c.hops[0].t)) * Math.PI) / 180;
  const vs: V[] = [];
  for (let i = 0; i < c.nv; i++) {
    const a = rot + (i / c.nv) * TAU + (hash(c.seed + i * 1.9) - 0.5) * 0.6, rr = c.size * (0.68 + 0.4 * hash(c.seed + i * 3.7 + 2));
    vs.push([ctr[0] + Math.cos(a) * rr, ctr[1] + Math.sin(a) * rr]);
  }
  let top = 0, best = Infinity;
  for (let i = 0; i < c.nv; i++) { const y = vs[i][1] + vs[(i + 1) % c.nv][1]; if (y < best) { best = y; top = i; } }
  const A = vs[top], B = vs[(top + 1) % c.nv], Cn = vs[(top + 2) % c.nv], Dn = vs[(top + 3) % c.nv];
  const mid: V = [(ctr[0] * 2 + A[0] + B[0]) / 4, (ctr[1] * 2 + A[1] + B[1]) / 4];
  const d = vs.map((p, i) => `${i ? "L" : "M"}${f1(p[0])} ${f1(p[1])}`).join("") + "Z";
  const sw = Math.max(1.6, c.size * 0.07);
  return (
    <g opacity={op.toFixed(3)}>
      <path d={d} fill={BODY_COLS[c.seed % 4]} stroke={SN.ink} strokeWidth={sw} strokeLinejoin="round" />
      <path d={`M${f1(A[0])} ${f1(A[1])}L${f1(B[0])} ${f1(B[1])}L${f1(Cn[0] * 0.3 + mid[0] * 0.7)} ${f1(Cn[1] * 0.3 + mid[1] * 0.7)}L${f1(mid[0])} ${f1(mid[1])}Z`} fill="#a9bbd2" opacity={0.9} />
      <path d={`M${f1(A[0])} ${f1(A[1])}L${f1(B[0])} ${f1(B[1])}`} stroke="#e6f2fd" strokeWidth={Math.max(1.4, c.size * 0.09)} strokeLinecap="round" />
      {c.size > 30 && <path d={`M${f1(ctr[0])} ${f1(ctr[1])}L${f1((Dn[0] + ctr[0]) / 2)} ${f1((Dn[1] + ctr[1]) / 2)}`} stroke="#3c4a62" strokeWidth={sw * 0.8} strokeLinecap="round" />}
    </g>
  );
};
const chunkOp = (c: Chunk, tt: number) => (1 - sm(c.tEnd - 10, c.tEnd, tt)) * (1 - sm(STREAM_END - 12, STREAM_END, tt));
/** the hard chunks: front = false -> SnowBack (behind the figures), true -> SnowFront (the hits + a few of the stream) */
const Chunks: React.FC<{ tt: number; front: boolean }> = ({ tt, front }) => {
  if (tt < SMASH || tt > STREAM_END + 2) return null;
  const kicks: React.ReactNode[] = [];
  const out: React.ReactNode[] = [];
  CHUNKS.forEach((c, i) => {
    if (c.front !== front) return;
    const op = chunkOp(c, tt);
    if (op <= 0.01 || !chunkAt(c, tt)) return;
    out.push(<HardChunk key={i} c={c} tt={tt} op={op} />);
    if (c.size > 18) for (let k = 1; k < c.hops.length; k++) {
      const ag = tt - c.hops[k].t;
      if (ag >= 0 && ag < 10) kicks.push(<Puff key={`k${i}_${k}`} c={so(c.hops[k].s, c.size * 0.4 + ag * 1.5)} r={c.size * (0.6 + ag * 0.09)} op={0.55 * (1 - ag / 10) * op} />);
    }
  });
  return <g>{kicks}{out}</g>;
};
/** the SMASH powder: a billowing burst, drawn BEHIND the figures and the hard chunks so the chunks read on top of it */
const SmashPowder: React.FC<{ tt: number }> = ({ tt }) => {
  const age = tt - SMASH;
  if (age < 0 || age > 60) return null;
  const c = BALL_AT_SMASH, R = R_SM;
  const puffs: React.ReactNode[] = [];
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU + hash(k + 3) * 0.4, sp = 3 + 4 * hash(k + 11), e = 1 - Math.exp(-age / 14);
    const p: V = [c[0] + Math.cos(a) * (R * 0.4 + sp * 12 * e), c[1] + Math.sin(a) * (R * 0.4 + sp * 12 * e) - age * 0.8];
    puffs.push(<Puff key={k} c={p} r={R * (0.3 + 0.2 * hash(k + 5)) + age * 2.4} op={0.75 * (1 - sm(12, 58, age))} fill="url(#avPowder)" />);
  }
  return <g filter="url(#avBillow)">{puffs}</g>;
};
/** the SMASH in front: the flash and the ball's shell bursting into flying debris */
const Smash: React.FC<{ tt: number }> = ({ tt }) => {
  const age = tt - SMASH;
  if (age < 0 || age > 34) return null;
  const c = BALL_AT_SMASH, R = R_SM;
  const debris = burst(c, S_SM, age, 32, 30, -40, 220, 5, 17, 14, 4100, 0.6);
  return (
    <g>
      {age < 7 && <circle cx={f1(c[0])} cy={f1(c[1])} r={f1(R * (1.0 + age * 0.15))} fill="url(#avFlash)" opacity={(0.85 * (1 - age / 7)).toFixed(3)} />}
      {drawParts(debris, "sm")}
    </g>
  );
};
/** FEAR's tree at 665: a branch SNAPS off and falls, the crown sheds a shower of snow (659-700) */
const TreeHit: React.FC<{ tt: number }> = ({ tt }) => {
  const out: React.ReactNode[] = [];
  TREE_HITS.forEach(([tH, , p], k) => {
    const ag = tt - tH;
    if (ag >= 0 && ag < 30) {
      out.push(<Puff key={`tp${k}`} c={[p[0], p[1] + ag * 1.5]} r={40 + ag * 3} op={0.75 * (1 - ag / 30)} />);
      out.push(<g key={`ts${k}`}>{drawParts(burst(p, FEAR_TREE_S, ag, 30, 14, -60, 60, 1, 5, 6, 3300 + k * 50, 0.5), `ts${k}`)}</g>);
    }
  });
  // the snapped branch: a dark bough with snow on it, spinning down past him
  const ag = tt - 665;
  if (ag >= 0 && ag < 45) {
    const p: V = [TREE_CROWN[0] - 20 - ag * 2.2, TREE_CROWN[1] + 30 + ag * 2 + 0.5 * 0.45 * ag * ag];
    const rot = 20 + ag * 9;
    out.push(
      <g key="branch" transform={`translate(${f1(p[0])} ${f1(p[1])}) rotate(${rot.toFixed(1)})`} opacity={(1 - sm(32, 45, ag)).toFixed(3)}>
        <path d="M-58 4 L58 -4" stroke="#2a211c" strokeWidth={9} strokeLinecap="round" />
        <path d="M-20 2 L-38 -22 M10 0 L-6 -26 M34 -2 L22 -24 M-8 2 L-24 24 M24 -2 L12 22" stroke="#2a211c" strokeWidth={5} strokeLinecap="round" />
        <path d="M-50 -4 Q-20 -16 10 -8 Q30 -14 52 -10 L52 -4 L-50 2 Z" fill={SN.hi} stroke={SN.ink} strokeWidth={2} />
        <path d="M58 -4 l8 -6 l-2 8 l8 2 z" fill="#d9c39a" />
      </g>,
    );
  }
  return <g>{out}</g>;
};

/** light drifting snow after the smash (world-anchored cells around the camera view) */
const Drift: React.FC<{ t: number; tt: number }> = ({ t, tt }) => {
  const op = sm(604, 640, tt) * (1 - sm(1160, 1196, tt));
  if (op <= 0.01) return null;
  const c = camAt(t), hw = 600 / c.z, hh = 1020 / c.z, cell = 260;
  const out: React.ReactNode[] = [];
  const i0 = Math.floor((c.cx - hw) / cell), i1 = Math.floor((c.cx + hw) / cell), j0 = Math.floor((c.cy - hh) / cell), j1 = Math.floor((c.cy + hh) / cell);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = 0; k < 2; k++) {
    const sd = i * 17.13 + j * 3.71 + k * 0.53;
    const x = i * cell + hash(sd) * cell + Math.sin(tt * 0.05 + sd) * 12;
    const y = j * cell + fr(hash(sd + 2) + ((tt - 600) * (0.5 + 0.7 * hash(sd + 4))) / cell) * cell;
    out.push(<circle key={`f${i}_${j}_${k}`} cx={f1(x)} cy={f1(y)} r={f1((1.8 + 2.6 * hash(sd + 6)) / Math.max(0.8, c.z))} fill="#cfdae7" opacity={(0.6 * op).toFixed(3)} />);
  }
  return <g>{out}</g>;
};

// ================================================================= exports
/** behind the figures: the rolling snowball, the smash powder, the big shatter chunks, the stream of chunks past the climbing pair */
export const SnowBack: React.FC<{ t: number }> = ({ t }) => {
  const tt = loopT(t);
  if (tt < 0) return null;
  return (
    <g>
      <Ball tt={tt} />
      <CorniceBurst tt={tt} />
      <SmashPowder tt={tt} />
      <Chunks tt={tt} front={false} />
    </g>
  );
};
/** in front of the figures: the smash flash + debris, the chunks that hit someone, FEAR's tree hit, light drifting snow */
export const SnowFront: React.FC<{ t: number }> = ({ t }) => {
  const tt = loopT(t);
  if (tt < 0) return null;
  return (
    <g>
      <Chunks tt={tt} front />
      <Smash tt={tt} />
      <TreeHit tt={tt} />
      <Drift t={t} tt={tt} />
    </g>
  );
};
