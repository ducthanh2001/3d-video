// Scene 4 (fireworks) of "Your doubters are your future audience." (SCRIPT-doubters-audience.md v3, Cảnh 4). Local t 0..151.
// Quote: "They said it would never fly." / "Now they're looking up." (line 2 pops on t 57 = the music's 808 drop).
// Beat (muted test): YOU keeps firing test shells from a mortar tube in a small-town square; they fizzle and thud (TRY 1 -> 47
// in a time-lapse) while the four doubters laugh doubled over ("IT'LL NEVER FLY!"). He loads a big shell, lights the fuse
// (sparks run along the ground and up the tube), backs off and covers his ears: 3·2·1. On the drop it launches; it blooms into
// a gold chrysanthemum; the whole sky fills with bursts and the whole town, the four doubters first, looks up and claps.
// Camera lines:
//   0-40    locked wide on the square, slow drift, a kick on the thud
//   40-57   push-in, ease-in, from the square to the tube mouth (tension)
//   57-73   tilt up, fastest first, chasing the shell's trail into the sky (the camera lags the shell)
//   73-93   FREEZE: the chrysanthemum stops mid-bloom; the camera orbits it (3D sparks -> parallax), rolls a little, creeps in
//   93-151  time resumes on a hard shake + fast pull-back (burst ease) to the whole sky full of bursts over the whole town
// Sound cues (local frames): dud thud 17 · time-lapse pops 24, 28.7, 33.3 · shell drops into the tube 40 · lighter 44.5 ·
// fuse hiss 46-55 · ticks 46/50/54 · LAUNCH thump + whistle 57 (drop) · BANG 68 · freeze (sound sucks out) 73 · BOOM 93 ·
// bursts 94, 96, 100, 103, 108, 112, 121, 127, 131, 136, 141, 144, 146 · crowd gasp 93, applause from 113.
import React from "react";
import { D2R, V, clamp, ease, lerp } from "../../kit/core";
import { HIP_H, Hero, Pose, mixPose, walk } from "../../kit/hero";
import { Glow } from "../../kit/fx";
import { act } from "../../kit/acting";
import { J, reach } from "../pressure/Frames3";
import { Bubble, Count, Doubter, DoubterKind, EMOTE, GOLD, GroupLabel, INK, Rings, SANS, YOU_LOOK, YouTag, rnd, shake } from "./common";

// ---------------------------------------------------------------- world
const SC = 0.78, H = HIP_H, AR = 142;
const GY = 1600, BACK = 1420; // the square's ground line / the street line in front of the houses
const TX = 430, TH = 150, BASE = 16, MOUTH: V = [TX, GY - BASE - TH];
const FLIP = 57, BURST = 68, FZ0 = 73, FZ1 = 93, FZ = FZ1 - FZ0;
const BX = 540, BY = 330; // where the big shell bursts
const DX = [612, 736, 860, 984]; // the four doubters (CAP, PONY, STOCKY, BEANIE)
const RED_F = "#ff4a3d", WHITE_F = "#fff3dc", WARM = "#ffd98e";
/** effective time for everything in the sky: stops during the freeze */
const te = (t: number) => (t < FZ0 ? t : t < FZ1 ? FZ0 : t - FZ);

const hex = (c: string): [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const toHex = (r: number[]) => "#" + r.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
const mixC = (a: string, b: string, u: number) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => lerp(v, B[i], clamp(u)))); };

// ---------------------------------------------------------------- camera
type CamS = { z: number; fx: number; fy: number; cy: number; roll: number; sx: number; sy: number; yaw: number; pitch: number };
const camAt = (t: number): CamS => {
  let z = 1.1, fx = 610, fy = 1500, cy = 1660, roll = 0, yaw = 0, pitch = 0;
  const drift = Math.sin(t * 0.06) * 6;
  if (t < 40) { fx += drift; }
  else if (t < FLIP) { const u = Math.pow(clamp((t - 40) / 17), 1.7); z = lerp(1.1, 1.45, u); fx = lerp(610, 420, u) + drift; fy = lerp(1500, 1450, u); cy = lerp(1660, 1380, u); }
  else if (t < FZ0) { const k = 1 - Math.pow(1 - clamp((t - 57.5) / 14), 2.6); z = lerp(1.45, 1.42, k); fx = lerp(420 + Math.sin(57 * 0.06) * 6, BX, k); fy = lerp(1450, BY, k); cy = lerp(1380, 1150, k); }
  else if (t < FZ1) { const u = ease.inOut((t - FZ0) / FZ); z = lerp(1.42, 1.62, u); fx = BX; fy = BY; cy = 1150; roll = lerp(0, -7, u); yaw = 55 * u; pitch = 16 * u; }
  else {
    const k = ease.burst((t - FZ1) / 26);
    z = 1.62 * Math.pow(0.78 / 1.62, k); fx = lerp(BX, 560, k); fy = lerp(BY, 703, k); cy = 1150; roll = lerp(-7, 0, ease.out((t - FZ1) / 20)); yaw = 55; pitch = 16;
    z *= 1 + 0.035 * ease.inOut((t - 118) / 33);
  }
  const s = [shake(t, 17, 12, 10), shake(t, FLIP, 24, 12), shake(t, BURST, 14, 8), shake(t, FZ1, 52, 22), shake(t, 121, 10, 8), shake(t, 136, 10, 8)];
  return { z, fx, fy, cy, roll, yaw, pitch, sx: s.reduce((a, v) => a + v[0], 0), sy: s.reduce((a, v) => a + v[1], 0) };
};
const camT = (c: CamS) => `translate(${c.sx} ${c.sy}) rotate(${c.roll} 540 1150) translate(540 ${c.cy}) scale(${c.z}) translate(${-c.fx} ${-c.fy})`;
const toScreen = (c: CamS, p: V): V => {
  const x = 540 + (p[0] - c.fx) * c.z, y = c.cy + (p[1] - c.fy) * c.z, a = c.roll * D2R, dx = x - 540, dy = y - 1150;
  return [540 + dx * Math.cos(a) - dy * Math.sin(a) + c.sx, 1150 + dx * Math.sin(a) + dy * Math.cos(a) + c.sy];
};

// ---------------------------------------------------------------- fireworks
type Shell = { x: number; y: number; R: number; tb: number; col: string; n: number; seed: number; trail: number; pistil?: string; main?: boolean };
const MAIN: Shell = { x: BX, y: BY, R: 620, tb: BURST, col: GOLD, n: 130, seed: 1, trail: 9, pistil: WHITE_F, main: true };
const SKY: Shell[] = [
  { x: 40, y: 260, R: 380, tb: 94, col: RED_F, n: 90, seed: 2, trail: 6 },
  { x: 1090, y: 300, R: 400, tb: 96, col: WHITE_F, n: 90, seed: 3, trail: 7 },
  { x: -60, y: 650, R: 320, tb: 100, col: GOLD, n: 80, seed: 4, trail: 8 },
  { x: 1180, y: 660, R: 320, tb: 103, col: RED_F, n: 80, seed: 5, trail: 5 },
  { x: 320, y: 770, R: 230, tb: 108, col: WHITE_F, n: 60, seed: 6, trail: 3 },
  { x: 880, y: 760, R: 260, tb: 112, col: GOLD, n: 70, seed: 7, trail: 6 },
  { x: 320, y: 320, R: 470, tb: 121, col: GOLD, n: 120, seed: 8, trail: 10, pistil: RED_F },
  { x: 1050, y: 200, R: 400, tb: 127, col: RED_F, n: 90, seed: 9, trail: 6, pistil: WHITE_F },
  { x: -40, y: 300, R: 340, tb: 131, col: WHITE_F, n: 90, seed: 10, trail: 6 },
  { x: 770, y: 500, R: 420, tb: 136, col: GOLD, n: 110, seed: 11, trail: 9, pistil: WHITE_F },
  { x: 140, y: 720, R: 270, tb: 141, col: RED_F, n: 70, seed: 12, trail: 4 },
  { x: 1150, y: 780, R: 270, tb: 144, col: GOLD, n: 70, seed: 13, trail: 5 },
  { x: 540, y: 560, R: 400, tb: 146, col: GOLD, n: 110, seed: 14, trail: 8, pistil: WHITE_F }, // ends on a full bloom
];
const LIFE = 64;
const tauOf = (s: Shell, t: number) => (s.main ? te(t) : t) - s.tb;
const lightOf = (s: Shell, t: number) => {
  const tau = tauOf(s, t);
  if (tau < 0 || tau > LIFE) return 0;
  return (tau < 1.5 ? 1 : Math.exp(-(tau - 1.5) / 16)) * clamp((LIFE - tau) / 20) * (s.R / 500);
};
/** the colour the sky throws on the town at t, and its strength */
const skyLight = (t: number): { col: string; I: number } => {
  let r = 0, g = 0, b = 0, w = 0;
  for (const s of [MAIN, ...SKY]) { const L = lightOf(s, t); if (L <= 0) continue; const c = hex(s.col); r += c[0] * L; g += c[1] * L; b += c[2] * L; w += L; }
  if (w <= 0) return { col: "#ffffff", I: 0 };
  return { col: toHex([r / w, g / w, b / w]), I: clamp(w * 0.75) };
};

/** one shell's sparks on a 3D sphere: radial trails that slow down, droop and fade; the camera yaw turns the sphere (parallax) */
const Burst: React.FC<{ s: Shell; t: number; yaw: number; pitch?: number; R?: number; col?: string; n?: number; trail?: number; seed?: number; inner?: boolean }> = ({ s, t, yaw, pitch = 0, R = s.R, col = s.col, n = s.n, trail = s.trail, seed = s.seed, inner }) => {
  const tau = tauOf(s, t);
  if (tau < 0 || tau > LIFE) return null;
  const cyw = Math.cos(yaw * D2R), syw = Math.sin(yaw * D2R), g = (R / 600) * 0.1;
  const rAt = (tt: number) => R * (1 - Math.exp(-Math.max(0, tt) / 6));
  const drop = (tt: number) => g * Math.max(0, tt - 6) ** 2;
  const fade = clamp((LIFE - tau) / 24) * (inner ? clamp((40 - tau) / 14) : 1);
  const sp: { d: string; d2: string; h: V; z: number; a: number; w: number; i: number }[] = [];
  for (let i = 0; i < n; i++) {
    const yv = 1 - (2 * (i + 0.5)) / n, rr = Math.sqrt(1 - yv * yv), th = i * 2.39996 + seed * 1.7;
    const k = 0.84 + 0.2 * rnd(seed * 97 + i);
    const proj = (tt: number): [number, number, number] => {
      const r = rAt(tt) * k, X = Math.cos(th) * rr * r, Y = yv * r, Z = Math.sin(th) * rr * r;
      const x2 = X * cyw + Z * syw, z2 = -X * syw + Z * cyw, cp = Math.cos(pitch * D2R), spp = Math.sin(pitch * D2R);
      const y3 = Y * cp - z2 * spp, z3 = Y * spp + z2 * cp, pf = 1500 / (1500 - z3);
      return [s.x + x2 * pf, s.y + y3 * pf + drop(tt), z3];
    };
    const t0 = Math.max(0, tau - trail), P = [0, 1, 2, 3, 4].map((q) => proj(lerp(t0, tau, q / 4)));
    const depth = clamp((P[4][2] / (R * k + 1) + 1) / 2);
    const glit = tau > 26 && !inner ? 0.35 + 0.65 * rnd(i * 13 + Math.floor(tau * 0.8) + seed) : 1;
    const f = (p: [number, number, number]) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    sp.push({ d: `M${f(P[0])} L${f(P[1])} L${f(P[2])}`, d2: `M${f(P[2])} L${f(P[3])} L${f(P[4])}`, h: [P[4][0], P[4][1]], z: P[4][2], a: fade * (0.4 + 0.6 * depth) * glit, w: (R / 500) * (0.55 + 0.7 * depth), i });
  }
  sp.sort((a, b) => a.z - b.z);
  const flash = tau < 5 && !inner ? 1 - tau / 5 : 0;
  return (
    <g>
      {sp.map((p) => (
        <g key={p.i} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={`${p.d} ${p.d2.replace("M", "L")}`} stroke={col} strokeWidth={12 * p.w} opacity={0.14 * p.a} />
          <path d={p.d} stroke={col} strokeWidth={2.6 * p.w} opacity={0.4 * p.a} />
          <path d={p.d2} stroke={col} strokeWidth={4.4 * p.w} opacity={p.a} />
          <circle cx={p.h[0]} cy={p.h[1]} r={4.6 * p.w} fill="#fffbea" opacity={p.a} />
        </g>
      ))}
      {flash > 0 && <Glow at={[s.x, s.y]} r={R * 0.55} color="#fffbea" a={flash} />}
    </g>
  );
};
const ShellFx: React.FC<{ s: Shell; t: number; yaw: number; pitch?: number }> = ({ s, t, yaw, pitch = 0 }) => {
  const tau = tauOf(s, t);
  // the rising comet before a sky shell bursts (the main one is the launched shell, drawn separately)
  if (!s.main && tau < 0 && tau > -10) {
    const x0 = s.x + (rnd(s.seed * 5) - 0.5) * 120, pos = (u: number): V => [lerp(x0, s.x, u), lerp(1330, s.y, 1 - Math.pow(1 - u, 1.8))];
    const u = (tau + 10) / 10, h = pos(u);
    return (
      <g>
        {[1, 2, 3, 4, 5].map((q) => { const a = pos(Math.max(0, u - (q - 1) * 0.05)), b = pos(Math.max(0, u - q * 0.05)); return <line key={q} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={GOLD} strokeWidth={9 - q * 1.4} strokeLinecap="round" opacity={0.9 - q * 0.15} />; })}
        <circle cx={h[0]} cy={h[1]} r={7} fill="#fffbea" />
      </g>
    );
  }
  if (tau < 0 || tau > LIFE) return null;
  const L = lightOf(s, t);
  return (
    <g>
      <Glow at={[s.x, s.y]} r={s.R * 1.7} color={s.col} a={clamp(0.5 * L)} />
      {s.pistil && <Burst s={s} t={t} yaw={yaw} pitch={pitch} R={s.R * 0.42} col={s.pistil} n={Math.round(s.n * 0.4)} trail={3} seed={s.seed + 50} inner />}
      <Burst s={s} t={t} yaw={yaw} pitch={pitch} />
      {s.main && <NearEmbers s={s} t={t} yaw={yaw} pitch={pitch} />}
    </g>
  );
};

/** a few embers drifting right in front of the lens (between camera and burst): during the frozen orbit they slide across
 *  the frame much faster than the burst behind them, which is what sells the orbit (parallax) */
const NearEmbers: React.FC<{ s: Shell; t: number; yaw: number; pitch: number }> = ({ s, t, yaw, pitch }) => {
  const tau = tauOf(s, t);
  if (tau < 1 || tau > LIFE) return null;
  const cyw = Math.cos(yaw * D2R), syw = Math.sin(yaw * D2R), cp = Math.cos(pitch * D2R), spp = Math.sin(pitch * D2R);
  const grow = 1 - Math.exp(-tau / 6), fade = clamp((LIFE - tau) / 24) * clamp((tau - 1) / 3);
  return (
    <g>
      {Array.from({ length: 18 }, (_, i) => {
        const X = (rnd(i * 4.1 + 3) - 0.5) * s.R * 1.5 * grow, Y = (rnd(i * 6.7 + 1) - 0.5) * s.R * 1.6 * grow, Z = 420 + rnd(i * 2.3) * 520;
        const x2 = X * cyw + Z * syw, z2 = -X * syw + Z * cyw, y3 = Y * cp - z2 * spp, z3 = Y * spp + z2 * cp, pf = 1500 / Math.max(300, 1500 - z3);
        const p: V = [s.x + x2 * pf, s.y + y3 * pf + 0.05 * Math.max(0, tau - 6) ** 2], r = 5 * pf;
        return <g key={i} opacity={fade * (0.5 + 0.5 * rnd(i * 9))}><circle cx={p[0]} cy={p[1]} r={r * 3.2} fill={GOLD} opacity={0.18} /><circle cx={p[0]} cy={p[1]} r={r} fill="#fff4c8" /></g>;
      })}
    </g>
  );
};

/** the big shell's flight from the tube mouth to the burst point (sky time) */
const rocketPos = (tt: number): V => {
  const u = clamp((tt - FLIP) / (BURST - FLIP)), k = 1 - Math.pow(1 - u, 2.2);
  return [lerp(TX, BX, k) + Math.sin(u * 7) * 8 * (1 - u), lerp(MOUTH[1], BY, k)];
};

// ---------------------------------------------------------------- smoke
const Puff: React.FC<{ at: V; age: number; n?: number; r0?: number; r1?: number; dur?: number; seed?: number; col: string; a?: number; up?: number; spread?: number }> = ({ at, age, n = 6, r0 = 10, r1 = 46, dur = 28, seed = 1, col, a = 0.5, up = 30, spread = 50 }) => {
  if (age < 0 || age > dur) return null;
  const u = age / dur, e = 1 - Math.pow(1 - u, 2);
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const ang = (rnd(seed * 31 + i) - 0.5) * Math.PI * 1.2, d = spread * e * (0.5 + rnd(seed * 17 + i));
        return <circle key={i} cx={at[0] + Math.sin(ang) * d} cy={at[1] - Math.cos(ang) * d * 0.6 - up * e} r={lerp(r0, r1, e) * (0.7 + 0.5 * rnd(seed * 7 + i))} fill={col} opacity={a * (1 - u) * (u < 0.1 ? u / 0.1 : 1)} />;
      })}
    </g>
  );
};

// ---------------------------------------------------------------- the town
type Bld = { x: number; w: number; h: number; flat: boolean; tone: string; i: number; balc: boolean; tower: boolean };
const BLDS: Bld[] = (() => {
  const a: Bld[] = []; let x = -560, i = 0;
  while (x < 1660) {
    const tower = x > 1100 && !a.some((b) => b.tower);
    const w = tower ? 140 : 170 + rnd(i * 5.1) * 110, h = tower ? 760 : 270 + rnd(i * 3.7 + 1) * 250;
    a.push({ x, w, h, flat: !tower && rnd(i * 9.3) < 0.62, tone: ["#1b1b22", "#202028", "#17171d"][i % 3], i, balc: !tower && rnd(i * 2.9) < 0.6, tower });
    x += w + 5; i++;
  }
  return a;
})();
const TONES = ["#3c3c45", "#474751", "#33333b", "#52525c"];
/** a townsperson facing us, looking up at the sky (head tipped back, lit by the bursts). feet at (x, y); s = 1 is ~150 tall */
const Person: React.FC<{ x: number; y: number; s: number; i: number; t: number; sky: string; I: number; kind?: number }> = ({ x, y, s, i, t, sky, I, kind }) => {
  const tone = TONES[i % 4], k = kind ?? Math.floor(rnd(i * 7.3) * 4), ph = rnd(i * 3.1) * 6;
  const bob = k >= 2 ? Math.abs(Math.sin(t * 0.33 + ph)) * 5 * s : 0;
  const hip: V = [x, y - 70 * s - bob], sh: V = [x, hip[1] - 50 * s], hd: V = [x + (rnd(i) - 0.5) * 6 * s, sh[1] - 24 * s];
  const o = Math.abs(Math.sin(t * 0.33 + ph)), wv = Math.sin(t * 0.3 + ph) * 10 * s;
  const hands: [V, V] = k === 0 ? [[x - 13 * s, hip[1] + 6 * s], [x + 13 * s, hip[1] + 6 * s]]
    : k === 1 ? [[x - 13 * s, hip[1] + 6 * s], [x + 22 * s, sh[1] - 56 * s]]
    : k === 2 ? [[x - 26 * s + wv, sh[1] - 50 * s], [x + 26 * s + wv, sh[1] - 50 * s]]
    : [[x - (3 + 12 * o) * s, sh[1] - 14 * s], [x + (3 + 12 * o) * s, sh[1] - 14 * s]];
  const lit = mixC(tone, sky, clamp(0.15 + 0.55 * I)), face = mixC("#6a6a72", sky, clamp(0.35 + 0.6 * I));
  const L = (a: V, b: V, w: number, c: string) => <g strokeLinecap="round"><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={w + 4} /><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={w} /></g>;
  return (
    <g>
      {L([x - 8 * s, y], hip, 9 * s, tone)}{L([x + 8 * s, y], hip, 9 * s, tone)}
      {L(hip, sh, 15 * s, lit)}
      {L([sh[0] - 7 * s, sh[1] + 4 * s], hands[0], 7 * s, lit)}{L([sh[0] + 7 * s, sh[1] + 4 * s], hands[1], 7 * s, lit)}
      <circle cx={hd[0]} cy={hd[1]} r={14 * s} fill={face} stroke={INK} strokeWidth={2.5} />
    </g>
  );
};
const Building: React.FC<{ b: Bld; t: number; post: boolean; sky: string; I: number }> = ({ b, t, post, sky, I }) => {
  const top = BACK - b.h, rows: number[] = [], cols: number[] = [];
  for (let y = top + 50; y < BACK - 90; y += 76) rows.push(y);
  const nc = Math.max(1, Math.floor((b.w - 30) / 58)); for (let c = 0; c < nc; c++) cols.push(b.x + b.w / 2 + (c - (nc - 1) / 2) * 58);
  const people: React.ReactNode[] = [];
  if (post && b.flat) { const n = Math.max(2, Math.floor(b.w / 62)); for (let k = 0; k < n; k++) people.push(<Person key={`r${k}`} x={b.x + 28 + (k + 0.5) * ((b.w - 56) / n) + (rnd(b.i * 11 + k) - 0.5) * 16} y={top - 8} s={0.62} i={b.i * 10 + k} t={t} sky={sky} I={I} />); }
  const by = rows.length > 1 ? rows[1] + 46 : -1;
  return (
    <g>
      {!b.tower && <rect x={b.x} y={top} width={b.w} height={b.h + 4} fill={b.tone} stroke={INK} strokeWidth={4} />}
      {!b.tower && !b.flat && <path d={`M${b.x - 10} ${top} L${b.x + b.w / 2} ${top - 74} L${b.x + b.w + 10} ${top} Z`} fill="#141419" stroke={INK} strokeWidth={4} />}
      {!b.tower && !b.flat && <rect x={b.x + b.w * 0.7} y={top - 66} width={20} height={40} fill="#141419" stroke={INK} strokeWidth={3} />}
      {!b.tower && b.flat && <rect x={b.x - 5} y={top - 10} width={b.w + 10} height={12} fill="#26262e" stroke={INK} strokeWidth={3} />}
      {b.tower && <g>
        <rect x={b.x} y={top} width={b.w} height={b.h + 4} fill="#1e1e25" stroke={INK} strokeWidth={4} />
        <path d={`M${b.x - 8} ${top} L${b.x + b.w / 2} ${top - 190} L${b.x + b.w + 8} ${top} Z`} fill="#141419" stroke={INK} strokeWidth={4} />
        <circle cx={b.x + b.w / 2} cy={top + 80} r={44} fill={post ? "#efe6cf" : "#bdb6a2"} stroke={INK} strokeWidth={4} />
        <line x1={b.x + b.w / 2} y1={top + 80} x2={b.x + b.w / 2} y2={top + 50} stroke={INK} strokeWidth={4} /><line x1={b.x + b.w / 2} y1={top + 80} x2={b.x + b.w / 2 + 22} y2={top + 80} stroke={INK} strokeWidth={4} />
        <path d={`M${b.x + 40} ${top + 250} L${b.x + 40} ${top + 190} Q${b.x + b.w / 2} ${top + 150} ${b.x + b.w - 40} ${top + 190} L${b.x + b.w - 40} ${top + 250} Z`} fill="#0c0c10" stroke={INK} strokeWidth={3} />
      </g>}
      {!b.tower && rows.map((y, r) => cols.map((x, c) => {
        const q = b.i * 37 + r * 7 + c, on = post ? rnd(q) < 0.8 : rnd(q) < 0.22, sil = post && on && rnd(q * 3.3) < 0.5 && !(b.balc && r === 1);
        return <g key={`${r}-${c}`}>
          <rect x={x - 14} y={y} width={28} height={42} fill={on ? WARM : "#0c0c10"} opacity={on ? 0.82 : 1} stroke={INK} strokeWidth={2.5} />
          {sil && <g><path d={`M${x - 12} ${y + 42} Q${x} ${y + 22} ${x + 12} ${y + 42} Z`} fill="#24242b" /><circle cx={x + (rnd(q) - 0.5) * 6} cy={y + 18} r={8} fill={mixC("#2c2c33", sky, 0.5 * I)} /></g>}
        </g>;
      }))}
      {post && b.balc && by > 0 && <g>
        {[0, 1, 2].map((k) => <Person key={`b${k}`} x={b.x + b.w * (0.3 + 0.2 * k)} y={by} s={0.55} i={b.i * 10 + 5 + k} t={t} sky={sky} I={I} kind={(b.i + k) % 4} />)}
      </g>}
      {b.balc && by > 0 && <g>
        <rect x={b.x + 14} y={by} width={b.w - 28} height={9} fill="#2c2c34" stroke={INK} strokeWidth={2.5} />
        <line x1={b.x + 16} y1={by - 34} x2={b.x + b.w - 16} y2={by - 34} stroke="#5a5a64" strokeWidth={4} />
        {Array.from({ length: Math.floor((b.w - 28) / 16) + 1 }, (_, k) => <line key={k} x1={b.x + 16 + k * 16} y1={by - 34} x2={b.x + 16 + k * 16} y2={by} stroke="#4a4a54" strokeWidth={2.5} />)}
      </g>}
      {people}
      {I > 0.01 && <rect x={b.x} y={top} width={b.w} height={b.h} fill={sky} opacity={0.18 * I} style={{ mixBlendMode: "screen" }} />}
    </g>
  );
};
const Lamp: React.FC<{ x: number; h?: number }> = ({ x, h = 250 }) => (
  <g>
    <ellipse cx={x} cy={BACK + 20} rx={170} ry={30} fill="#ffd9a0" opacity={0.06} />
    <rect x={x - 5} y={BACK + 14 - h} width={10} height={h} fill="#2a2a31" stroke={INK} strokeWidth={2.5} />
    <path d={`M${x - 16} ${BACK + 14 - h} L${x + 16} ${BACK + 14 - h} L${x + 11} ${BACK - 30 - h} L${x - 11} ${BACK - 30 - h} Z`} fill="#ffe2a8" stroke={INK} strokeWidth={3} />
    <path d={`M${x - 18} ${BACK - 30 - h} L${x + 18} ${BACK - 30 - h} L${x} ${BACK - 48 - h} Z`} fill="#2a2a31" stroke={INK} strokeWidth={3} />
    <Glow at={[x, BACK - 8 - h]} r={150} color="#ffd9a0" a={0.42} />
  </g>
);
const STARS = Array.from({ length: 140 }, (_, i) => ({ x: -1600 + rnd(i * 3.3) * 4300, y: -1700 + rnd(i * 5.7) * 2600, r: 1.2 + rnd(i * 1.9) * 1.8, ph: rnd(i) * 6 }));

// ---------------------------------------------------------------- props
const Tube: React.FC = () => (
  <g>
    <rect x={TX - 92} y={GY - BASE} width={184} height={BASE} fill="#5b4a36" stroke={INK} strokeWidth={3} />
    <rect x={TX - 32} y={MOUTH[1]} width={64} height={TH} fill="#2c2c33" stroke={INK} strokeWidth={3.5} />
    <rect x={TX - 22} y={MOUTH[1] + 6} width={9} height={TH - 12} fill="#5a5a64" opacity={0.7} />
    {[MOUTH[1] + 22, GY - BASE - 34].map((y) => <rect key={y} x={TX - 33} y={y} width={66} height={11} fill="#8a8a92" stroke={INK} strokeWidth={2} />)}
    <ellipse cx={TX} cy={MOUTH[1]} rx={32} ry={9} fill="#08080a" stroke={INK} strokeWidth={3} />
    {[-66, 66].map((dx) => <ellipse key={dx} cx={TX + dx} cy={GY - BASE - 14} rx={34} ry={17} fill="#6e6756" stroke={INK} strokeWidth={3} />)}
    <ellipse cx={TX - 40} cy={GY - BASE - 34} rx={24} ry={14} fill="#7a7362" stroke={INK} strokeWidth={3} />
  </g>
);
const DudBall: React.FC<{ p: V; r?: number; rot?: number }> = ({ p, r = 13, rot = 0 }) => (
  <g transform={`translate(${p[0]} ${p[1]}) rotate(${rot})`}>
    <circle r={r} fill="#7a6a52" stroke={INK} strokeWidth={2.5} />
    <path d={`M${-r} 0 Q0 ${r * 0.35} ${r} 0`} fill="none" stroke="#4c4134" strokeWidth={2} />
    <line x1={0} y1={-r} x2={r * 0.3} y2={-r - 9} stroke="#3c342a" strokeWidth={2.5} />
  </g>
);
/** the big shell: kraft paper ball with a leader fuse */
const BigShell: React.FC<{ p: V }> = ({ p }) => (
  <g transform={`translate(${p[0]} ${p[1]})`}>
    <circle r={27} fill="#8a7556" stroke={INK} strokeWidth={3} />
    <path d="M-27 0 Q0 10 27 0 M0 -27 Q8 0 0 27" fill="none" stroke="#5c4d38" strokeWidth={2.5} />
    <path d="M0 -27 Q-14 -44 -30 -40" fill="none" stroke="#6a5a44" strokeWidth={4} strokeLinecap="round" />
  </g>
);
// the leader fuse after loading: out of the mouth, down the tube's left side, along the ground to where YOU lights it
const FUSE: V[] = [[TX - 22, MOUTH[1] + 2], [TX - 38, MOUTH[1] + 16], [TX - 38, GY - BASE - 40], [TX - 50, GY - 8], [TX - 90, GY - 4], [330, GY - 7], [298, GY - 3], [276, GY - 5]];
const FUSE_LEN = FUSE.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - FUSE[i][0], p[1] - FUSE[i][1]), 0);
/** the point at arc length d from the mouth end, plus the polyline up to it */
const fuseAt = (d: number): { p: V; pts: V[] } => {
  const pts: V[] = [FUSE[0]]; let acc = 0;
  for (let i = 1; i < FUSE.length; i++) {
    const a = FUSE[i - 1], b = FUSE[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (acc + l >= d) { const u = (d - acc) / l, p: V = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; pts.push(p); return { p, pts }; }
    acc += l; pts.push(b);
  }
  return { p: FUSE[FUSE.length - 1], pts };
};
const LIT = 46, BURN_END = 55.5;
const burnD = (t: number) => FUSE_LEN * (1 - clamp((t - LIT) / (BURN_END - LIT)));

// ---------------------------------------------------------------- the dud shells
const DUD1 = -8; // the first dud's launch (frame 0 shows it at its peak)
const dud1 = (t: number): { p: V; rot: number } => {
  const a = t - DUD1, land = 24.6;
  if (a < land) return { p: [TX + 2.6 * a, MOUTH[1] - 15.9 * a + 0.9 * a * a], rot: a * 14 };
  const b = a - land, hop = b < 5.6 ? 5 * b - 0.9 * b * b : 0, roll = 26 * (1 - Math.exp(-b / 6));
  return { p: [TX + 2.6 * land + roll, GY - 13 - Math.max(0, hop)], rot: land * 14 + roll * 4 };
};
const THUD = DUD1 + 24.6; // ~16.6
const TL0 = 21, CL = 14 / 3, POPS = [0, 1, 2].map((c) => TL0 + c * CL + 2.6); // time-lapse pops
const PILE: V[] = Array.from({ length: 10 }, (_, k) => { const row = k < 4 ? 0 : k < 7 ? 1 : k < 9 ? 2 : 3, ii = k - [0, 4, 7, 9][row]; return [TX + 62 + ii * 25 + row * 12.5, GY - BASE - 13 - row * 21]; });
const pileN = (t: number) => (t < THUD + 6 ? 0 : 1) + POPS.filter((p) => t >= p + 4.5).length * 3;

// ---------------------------------------------------------------- YOU
const HOPE: Pose = { hip: [0, -H], lean: 6, head: -24, hN: [40, 16], hF: [34, 22], elbow: 1, fN: [22, 0], fF: [-20, 0] };
const FLINCH: Pose = { hip: [-10, -H + 12], lean: -12, head: -4, hN: [46, -36], hF: [26, -26], elbow: -1, fN: [26, 0], fF: [-32, 0] };
const KNEEL: Pose = { hip: [-6, -104], lean: 16, head: 14, hN: [40, 40], hF: [30, 40], fN: [70, 0], fF: [-92, -4] };
const LIFT: Pose = { hip: [-16, -118], lean: 48, head: 22, hN: [0, 0], hF: [0, 0], elbow: 1, fN: [42, 0], fF: [-44, 0] };
const HOLD: Pose = { hip: [0, -H], lean: 10, head: 18, hN: [0, 0], hF: [0, 0], elbow: 1, fN: [24, 0], fF: [-26, 0] };
const LIGHT: Pose = { hip: [-22, -66], lean: 44, head: 28, hN: [0, 0], hF: [0, 0], elbow: 1, fN: [58, 0], fF: [-74, -2] };
const BRACE: Pose = { hip: [-14, -H + 48], lean: 20, head: 18, hN: [18, -34], hF: [10, -30], elbow: -1, fN: [46, 0], fF: [-52, 0] };
const AWE: Pose = { hip: [-6, -H + 4], lean: -12, head: -42, hN: [40, -10], hF: [24, 0], elbow: 1, fN: [28, 0], fF: [-30, 0] };
const BACKS = [EMOTE.rubNeck(), EMOTE.handsOnHead(), EMOTE.slump()];
const tubeHands = (c: number): [V, V] => [[TX - 34, MOUTH[1] + 50 + 30 * rnd(c * 3)], [TX - 30, MOUTH[1] + 6 + 14 * rnd(c * 5)]];
const SHELL0: V = [262, GY - 27];

type YouS = { x: number; pose: Pose; shell?: V; lighter?: number };
const youAt = (t: number): YouS => {
  if (t < THUD) { const u = clamp((t - 1) / (THUD - 1)); return { x: 186, pose: { ...HOPE, head: lerp(-30, 14, ease.in(u)), lean: lerp(4, 12, u), hN: [40 + 4 * Math.sin(t * 0.5), 16], hF: [34, 22] }, shell: SHELL0 }; }
  if (t < TL0) return { x: 186, pose: act(t, [{ at: 0, pose: { ...HOPE, head: 14, lean: 12 } }, { at: THUD, pose: FLINCH, move: 2 }, { at: THUD + 2, pose: EMOTE.handsOnHead(), move: 2.4 }]), shell: SHELL0 };
  if (t < TL0 + 3 * CL) {
    // time-lapse: kneel at the tube and fiddle -> step back -> pop -> a different "again?" pose. One cycle = 4.67 frames.
    const c = Math.floor((t - TL0) / CL), p = t - TL0 - c * CL, prevB = c === 0 ? EMOTE.handsOnHead() : BACKS[(c - 1) % 3];
    const kn = reach(KNEEL, 318, GY, ...tubeHands(c), false, SC);
    if (p < 0.9) { const u = ease.inOut(p / 0.9); return { x: lerp(186, 318, u), pose: mixPose(prevB, kn, u), shell: SHELL0 }; }
    if (p < 2.1) { const kn2 = reach(KNEEL, 318, GY, ...tubeHands(c + 7), false, SC); return { x: 318, pose: mixPose(kn, kn2, ease.inOut((p - 0.9) / 1.2)), shell: SHELL0 }; }
    const kn2 = reach(KNEEL, 318, GY, ...tubeHands(c + 7), false, SC);
    if (p < 3.0) { const u = ease.inOut((p - 2.1) / 0.9); return { x: lerp(318, 186, u), pose: mixPose(kn2, FLINCH, u), shell: SHELL0 }; }
    return { x: 186, pose: mixPose(FLINCH, BACKS[c % 3], ease.out((p - 3) / 1.2)), shell: SHELL0 };
  }
  const T0 = TL0 + 3 * CL; // 35: load the big shell
  const lift = reach(LIFT, 204, GY, [SHELL0[0] - 4, SHELL0[1] + 4], [SHELL0[0] + 14, SHELL0[1] - 10], false, SC);
  const holdP = (y: number) => reach(HOLD, 338, GY, [TX - 14, y + 4], [TX + 6, y - 6], false, SC);
  const fe = FUSE[FUSE.length - 1];
  const lightP = reach(LIGHT, 204, GY, [fe[0] + 2, fe[1] - 4], [fe[0] - 16, fe[1] - 18], false, SC);
  if (t < T0 + 1.6) { const u = ease.inOut((t - T0) / 1.6); return { x: lerp(186, 204, u), pose: mixPose(BACKS[2], lift, u), shell: SHELL0 }; }
  if (t < T0 + 4) { // lift and carry it over the mouth
    const u = ease.inOut((t - T0 - 1.6) / 2.4), sy = lerp(SHELL0[1], MOUTH[1] - 70, u), sx = lerp(SHELL0[0], TX, u);
    const pose = mixPose(lift, holdP(MOUTH[1] - 70), u), x = lerp(204, 338, u);
    return { x, pose: reach(pose, x, GY, [sx - 14, sy + 4], [sx + 6, sy - 6], false, SC), shell: [sx, sy] };
  }
  if (t < T0 + 6) { // lower it into the tube
    const u = ease.in((t - T0 - 4) / 2), sy = lerp(MOUTH[1] - 70, MOUTH[1] + 40, u);
    return { x: 338, pose: holdP(Math.min(sy, MOUTH[1] - 20)), shell: [TX, sy] };
  }
  if (t < LIT - 2) { // kneel at the fuse end
    const u = ease.inOut((t - T0 - 6) / (LIT - 2 - T0 - 6));
    return { x: lerp(338, 204, u), pose: mixPose(holdP(MOUTH[1] - 20), lightP, u) };
  }
  if (t < LIT + 1.5) return { x: 204, pose: { ...lightP, head: lightP.head + Math.sin(t) * 2 }, lighter: clamp((t - (LIT - 1.5)) / 1) };
  // rise, back off two steps watching the fuse, then brace with hands over the ears
  const STAND: Pose = { ...EMOTE.resolve(), lean: 8, head: 20 };
  if (t < LIT + 3.5) return { x: 204, pose: mixPose(lightP, STAND, ease.inOut((t - LIT - 1.5) / 2)) };
  if (t < 52) {
    const u = ease.inOut((t - LIT - 3.5) / (52 - LIT - 3.5)), x = lerp(204, 104, u), ph = -((204 - x) / SC) / (2 * 104);
    const w = walk(ph, 0.75);
    return { x, pose: { ...w, lean: 4, head: 18, hN: [30, 60], hF: [24, 66] } };
  }
  if (t < FLIP) { const w = walk(-((100) / SC) / 208, 0.75); return { x: 104, pose: mixPose({ ...w, lean: 4, head: 18, hN: [30, 60], hF: [24, 66] }, BRACE, ease.inOut((t - 52) / 3.5)) }; }
  // the launch: flinch up into awe, then (when the camera comes back) arms flung wide, bouncing to the beat
  const bounce = Math.abs(Math.sin(((t - 105) / 19) * Math.PI * 2)) * 18;
  const wide: Pose = { ...EMOTE.armsWide(), hip: [0, -H - (t > 105 ? bounce : 0)] };
  return { x: 104, pose: act(t, [{ at: FLIP, pose: BRACE }, { at: FLIP, pose: AWE, move: 5 }, { at: 98, pose: wide, move: 7 }]) };
};

// ---------------------------------------------------------------- the doubters
const LAUGH_BEND: Pose = { hip: [-10, -H + 24], lean: 46, head: 18, hN: [AR - 18, 30], hF: [-28, 54], elbow: 1, fN: [30, 0], fF: [-34, 0] };
const LAUGH_BACK: Pose = { hip: [6, -H], lean: -16, head: -26, hN: [AR - 14, -16], hF: [-16, 66], elbow: 1, fN: [26, 0], fF: [-26, 0] };
const KNEE_SLAP: Pose = { hip: [-10, -H + 36], lean: 54, head: 26, hN: [38, 118], hF: [-26, 56], elbow: 1, fN: [46, 0], fF: [-30, 0] };
const CROSSED: Pose = { hip: [0, -H], lean: -4, head: 10, hN: [34, 46], hF: [42, 40], elbow: 1, fN: [18, 0], fF: [-18, 0] };
const STARTLE: Pose = { hip: [-16, -H + 6], lean: -16, head: -38, hN: [40, -36], hF: [22, -28], elbow: -1, fN: [34, 0], fF: [-44, 0] };
const JAWDROP: Pose = { hip: [-28, -H + 14], lean: -22, head: -44, hN: [14, -72], hF: [46, -56], elbow: -1, fN: [44, 0], fF: [-64, 0] };
const BEND_BELLY: Pose = { hip: [-10, -H + 26], lean: 50, head: 22, hN: [-22, 58], hF: [-32, 52], elbow: 1, fN: [30, 0], fF: [-34, 0] };
const BACK_BELLY: Pose = { hip: [8, -H], lean: -18, head: -30, hN: [-20, 62], hF: [-10, 66], elbow: 1, fN: [26, 0], fF: [-26, 0] };
const BACK_HIGH: Pose = { hip: [6, -H], lean: -12, head: -24, hN: [AR - 34, -64], hF: [-18, 64], elbow: 1, fN: [26, 0], fF: [-26, 0] };
/** each doubter laughs his own way (two poses he swaps between), so the four never tangle: only CAP and BEANIE point */
const LAUGH_PAIR: Pose[][] = [[LAUGH_BEND, LAUGH_BACK], [BACK_BELLY, BEND_BELLY], [KNEE_SLAP, BEND_BELLY], [BACK_HIGH, BEND_BELLY]];
const doubterAt = (i: number, t: number): Pose => {
  const ph = i * 1.7, shook = Math.sin(t * 1.25 + ph), [A, B] = LAUGH_PAIR[i];
  const laugh = (p: Pose, amt = 1): Pose => ({ ...p, lean: p.lean + 5 * shook * amt, head: p.head + 7 * shook * amt, hip: [p.hip[0], p.hip[1] + 4 * Math.abs(shook) * amt] });
  if (t < TL0) return laugh(act(t, [{ at: 0, pose: i % 2 ? B : A }, { at: 6 + i * 1.5, pose: i % 2 ? A : B, move: 5 }, { at: THUD + 1 + i * 0.7, pose: i === 3 ? BEND_BELLY : A, move: 3 }]));
  if (t < TL0 + 3 * CL) { // time-lapse: a new laugh every cycle
    const c = Math.floor((t - TL0) / CL), p = t - TL0 - c * CL, P = [A, B];
    return laugh(mixPose(P[(c + i + 1) % 2], P[(c + i) % 2], ease.inOut(p / 1.4)));
  }
  const c0 = 42 + i * 1.2;
  if (t < c0) return laugh(act(t, [{ at: 0, pose: [A, B][(3 + i) % 2] }, { at: 37 + i, pose: A, move: 4 }]));
  if (t < FLIP) { const sway = Math.sin(t * 0.2 + ph) * 3; return mixPose(laugh(A, 0.5), { ...CROSSED, lean: CROSSED.lean + sway, head: CROSSED.head + (i % 2 ? 8 : -2) }, ease.inOut((t - c0) / 6)); }
  // after the launch
  const o = Math.abs(Math.sin(((t - 113) / 9.5) * Math.PI)); // claps on eighth notes
  const clap: Pose = { hip: [0, -H], lean: -6, head: -36, hN: [62 + 16 * o, -34 - 6 * o], hF: [54 - 16 * o, -28 + 4 * o], elbow: 1, fN: [22, 0], fF: [-22, 0] };
  const b = Math.abs(Math.sin(((t - 113) / 19) * Math.PI * 2 + i));
  const raise: Pose = { hip: [0, -H - b * 16], lean: -10, head: -38, hN: [64, -AR + 26 - b * 8], hF: [-38, -AR + 30], elbow: 1, fN: [24, -b * 16], fF: [-24, -b * 16] };
  const tremble = t < 112 ? Math.sin(t * 2.1 + ph) * 2 : 0;
  const pose = act(t, [
    { at: FLIP, pose: CROSSED }, { at: FLIP + 1 + i * 0.8, pose: STARTLE, move: 4 },
    { at: FZ1 + i * 0.6, pose: JAWDROP, move: 4 },
    { at: 111 + i * 1.3, pose: i === 0 || i === 3 ? raise : clap, move: 6 },
  ]);
  return { ...pose, head: pose.head + tremble };
};

// ---------------------------------------------------------------- the scene
export const Scene4: React.FC<{ t: number }> = ({ t }) => {
  const c = camAt(t), T = te(t), post = t > 75, { col: sky, I } = skyLight(t);
  const you = youAt(t), yj = J(you.x, GY, you.pose, false, SC);
  const ghosts = t >= TL0 && t < TL0 + 3 * CL ? [1.3, 2.6].map((d) => youAt(t - d)) : [];
  const dj = DX.map((x, i) => J(x, GY, doubterAt(i, t), true, SC));
  const smokeC = mixC("#6c6c76", sky, 0.45 * I), smokeL = mixC("#9a9aa4", sky, 0.25 * I);
  const launched = T >= FLIP;
  // the fuse
  const showFuse = t >= 39.5 && t < BURN_END + 1, bd = burnD(t), fz = fuseAt(bd), burning = t >= LIT && t < BURN_END;
  // countdown 3·2·1
  const cd = [[46, "3"], [50, "2"], [54, "1"]] as const;
  const tilt = t >= FLIP && t < BURST + 2 ? clamp(1 - Math.abs(t - 61) / 8) : 0;
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#05060b" />
      <g transform={camT(c)}>
        {/* night sky */}
        <defs><linearGradient id="db4-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#020308" /><stop offset="0.75" stopColor="#0b0d16" /><stop offset="1" stopColor="#151826" /></linearGradient></defs>
        <rect x={-1800} y={-2200} width={4800} height={3700} fill="url(#db4-sky)" />
        <g transform={`translate(${-c.yaw * D2R * 520} 0)`}>
          {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#e8ecf8" opacity={(0.35 + 0.4 * Math.sin(t * 0.15 + s.ph)) * (1 - 0.6 * I)} />)}
        </g>
        {/* fireworks (behind the town) */}
        {SKY.map((s) => <ShellFx key={s.seed} s={s} t={t} yaw={c.yaw} pitch={c.pitch} />)}
        <ShellFx s={MAIN} t={t} yaw={c.yaw} pitch={c.pitch} />
        {/* the big shell's smoke trail (sky time: frozen with the burst) */}
        {launched && Array.from({ length: 24 }, (_, k) => {
          const ts = FLIP + k * 0.5; if (ts > T) return null;
          const age = T - ts, p = rocketPos(ts);
          return <circle key={k} cx={p[0] + Math.sin(ts * 3) * age * 0.3} cy={p[1] - age * 0.25} r={7 + Math.min(54, age * 0.9)} fill={smokeC} opacity={0.26 * clamp(1 - age / 95)} />;
        })}
        {/* the rising shell */}
        {T >= FLIP && T < BURST && (() => {
          const h = rocketPos(T);
          return <g>
            {[1, 2, 3, 4, 5, 6].map((q) => { const a = rocketPos(T - (q - 1) * 0.45), b = rocketPos(T - q * 0.45); return <line key={q} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={q < 3 ? "#fff3c8" : GOLD} strokeWidth={16 - q * 2} strokeLinecap="round" opacity={1 - q * 0.12} />; })}
            {Array.from({ length: 16 }, (_, k) => { const ts = T - k * 0.35; if (ts < FLIP) return null; const a = T - ts, p = rocketPos(ts); return <circle key={k} cx={p[0] + (rnd(k * 7 + Math.floor(ts * 3)) - 0.5) * 10 * a} cy={p[1] + 0.9 * a * a + 4 * a} r={3} fill={GOLD} opacity={1 - a / 6} />; })}
            <Glow at={h} r={120} color="#fff1c8" a={0.8} />
            <circle cx={h[0]} cy={h[1]} r={10} fill="#ffffff" />
          </g>;
        })()}
        {/* the town */}
        {BLDS.map((b) => <Building key={b.i} b={b} t={t} post={post} sky={sky} I={I} />)}
        <rect x={-1800} y={BACK} width={4800} height={22} fill="#24242b" stroke={INK} strokeWidth={3} />
        {post && Array.from({ length: 30 }, (_, k) => {
          const x = k < 15 ? -520 + k * 36 : 1070 + (k - 15) * 36;
          return <Person key={k} x={x + (rnd(k * 9) - 0.5) * 14} y={BACK + 40 + (k % 2) * 16} s={0.95} i={200 + k} t={t} sky={sky} I={I} />;
        })}
        {/* the square */}
        <rect x={-1800} y={BACK + 22} width={4800} height={1400} fill="#18181d" />
        {[1458, 1488, 1522, 1562, 1608, 1660, 1718, 1782].map((y, r) => <g key={y}>
          <line x1={-1800} y1={y} x2={3000} y2={y} stroke="#0e0e12" strokeWidth={3} />
          {Array.from({ length: 70 }, (_, k) => { const sp = 40 + r * 9, x = -1800 + k * sp + (r % 2) * sp * 0.5; return <line key={k} x1={x} y1={y} x2={x} y2={y + 14 + r * 5} stroke="#0e0e12" strokeWidth={2.5} />; })}
        </g>)}
        {I > 0.01 && <rect x={-1800} y={BACK + 22} width={4800} height={1400} fill={sky} opacity={0.16 * I} style={{ mixBlendMode: "screen" }} />}
        <Lamp x={560} /><Lamp x={-260} /><Lamp x={1330} />
        <ellipse cx={560} cy={1560} rx={420} ry={60} fill="#ffd9a0" opacity={0.05} />
        {/* dud shells: the pile, the first dud, the time-lapse pops */}
        {PILE.slice(0, pileN(t)).map((p, k) => <DudBall key={k} p={p} rot={k * 47} />)}
        {t < THUD + 6 && (() => { const d = dud1(t); return <g>
          {t < THUD && <g><circle cx={d.p[0] - 6} cy={d.p[1] + 10} r={4} fill={GOLD} opacity={0.4 + 0.5 * rnd(Math.floor(t * 2))} />{[0, 1, 2].map((k) => <circle key={k} cx={d.p[0] - 6 + (rnd(k + Math.floor(t * 3)) - 0.5) * 16} cy={d.p[1] + 14 + k * 7} r={2} fill="#ffd36a" opacity={0.7} />)}</g>}
          <DudBall p={d.p} rot={d.rot} />
        </g>; })()}
        {POPS.map((p0, k) => { const a = (t - p0) * 4; if (a < 0 || a > 19) return null; return <DudBall key={k} p={[TX + 3 * a * (k % 2 ? 1.2 : 0.9), MOUTH[1] - 9 * a + 0.9 * a * a]} rot={a * 30} />; })}
        <Puff at={[MOUTH[0], MOUTH[1] - 6]} age={t - DUD1} seed={3} col={smokeC} r1={54} dur={40} />
        <Puff at={[dud1(THUD).p[0], GY - 6]} age={t - THUD} seed={4} col="#8a8a92" r0={6} r1={26} dur={16} up={8} spread={36} a={0.45} />
        {POPS.map((p0, k) => <Puff key={k} at={[MOUTH[0], MOUTH[1] - 6]} age={(t - p0) * 2.4} seed={10 + k} col={smokeC} r1={44} dur={40} />)}
        {/* the big shell (behind the tube: it drops into it), the tube, the fuse */}
        {you.shell && you.shell[1] < MOUTH[1] + 30 && <BigShell p={you.shell} />}
        <Tube />
        {showFuse && <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={`M${FUSE.map((p) => p.join(" ")).join(" L")}`} stroke="#3a3a40" strokeWidth={3} opacity={0.8} />
          <path d={`M${fz.pts.map((p) => p.join(" ")).join(" L")}`} stroke={INK} strokeWidth={7} />
          <path d={`M${fz.pts.map((p) => p.join(" ")).join(" L")}`} stroke="#8a7350" strokeWidth={4} />
        </g>}
        {burning && <g>
          <Glow at={fz.p} r={60} color="#ffcf6a" a={0.9} />
          {Array.from({ length: 10 }, (_, k) => { const a = rnd(k * 5 + Math.floor(t * 4)) * Math.PI * 2, l = 8 + rnd(k * 3 + Math.floor(t * 4)) * 22; return <line key={k} x1={fz.p[0]} y1={fz.p[1]} x2={fz.p[0] + Math.cos(a) * l} y2={fz.p[1] + Math.sin(a) * l - 6} stroke="#ffe9a8" strokeWidth={2.5} strokeLinecap="round" />; })}
          <circle cx={fz.p[0]} cy={fz.p[1]} r={5} fill="#fff" />
        </g>}
        {t >= BURN_END && t < FLIP + 1 && <Glow at={[MOUTH[0], MOUTH[1] - 4]} r={70} color="#ffcf6a" a={0.6} />}
        {/* launch: muzzle flash + a big cloud */}
        {T >= FLIP && <g>
          <Puff at={[MOUTH[0], MOUTH[1] - 10]} age={T - FLIP} n={14} r0={24} r1={86} dur={110} seed={21} col={smokeL} a={0.34} up={300} spread={150} />
          {T < FLIP + 5 && <g><Glow at={MOUTH} r={420} color="#fff1c8" a={1 - (T - FLIP) / 5} /><path d={`M${TX - 30} ${MOUTH[1]} L${TX} ${MOUTH[1] - 260 * (1 - (T - FLIP) / 5)} L${TX + 30} ${MOUTH[1]} Z`} fill="#fff6d8" opacity={1 - (T - FLIP) / 5} /></g>}
        </g>}
        {/* YOU */}
        {ghosts.map((g, k) => <Hero key={k} x={g.x} y={GY} s={SC} pose={g.pose} look={YOU_LOOK} shadow={0} opacity={0.22 - k * 0.09} />)}
        <Hero x={you.x} y={GY} s={SC} pose={you.pose} look={YOU_LOOK} shadow={0.35} hold={you.lighter !== undefined ? (j) => (
          <g transform={`translate(${j.wN[0]} ${j.wN[1]})`}>
            <rect x={-6} y={-10} width={12} height={20} rx={3} fill="#c0392b" stroke={INK} strokeWidth={2} />
            {(you.lighter ?? 0) > 0 && <path d={`M0 -12 Q7 -24 0 -36 Q-7 -24 0 -12 Z`} fill="#ffcf6a" stroke="#ff9a3a" strokeWidth={2} />}
          </g>
        ) : undefined} />
        {(you.lighter ?? 0) > 0 && <Glow at={[yj.wN[0], yj.wN[1] - 20]} r={80} color="#ffcf6a" a={0.7} />}
        {/* the four doubters, lit by the sky */}
        {DX.map((x, i) => <Doubter key={i} kind={i as DoubterKind} x={x} y={GY} s={SC} flip pose={doubterAt(i, t)} shadow={0.35} />)}
        {I > 0.01 && dj.map((j, i) => <Glow key={i} at={[j.head[0], j.head[1] + 10]} r={90} color={sky} a={clamp(0.55 * I)} />)}
        {I > 0.01 && <Glow at={[yj.head[0], yj.head[1] + 10]} r={90} color={sky} a={clamp(0.5 * I)} />}
      </g>
      {/* screen-space: tilt streaks, flashes, words */}
      {tilt > 0.02 && Array.from({ length: 14 }, (_, k) => { const x = 60 + rnd(k * 3.7) * 960, y = ((rnd(k * 1.3) * 1920 + t * 260) % 2400) - 300; return <rect key={k} x={x} y={y} width={3 + rnd(k) * 3} height={180 + rnd(k * 2) * 260} fill="#fff" opacity={0.22 * tilt} />; })}
      {t >= FLIP && t < FLIP + 4 && <rect x={0} y={0} width={1080} height={1920} fill="#fff8e6" opacity={0.55 * (1 - (t - FLIP) / 4)} />}
      {t >= BURST && t < BURST + 4 && <rect x={0} y={0} width={1080} height={1920} fill="#fff8e6" opacity={0.35 * (1 - (t - BURST) / 4)} />}
      {t >= FZ0 && t < FZ0 + 3 && <rect x={0} y={0} width={1080} height={1920} fill="#ffffff" opacity={0.18 * (1 - (t - FZ0) / 3)} />}
      {t >= FZ1 && t < FZ1 + 6 && <rect x={0} y={0} width={1080} height={1920} fill="#fff8e6" opacity={0.5 * (1 - (t - FZ1) / 6)} />}
      <Words t={t} c={c} yj={yj} dj={dj} />
      {cd.map(([f, s]) => { const a = t - f; if (a < 0 || a > 3.8) return null; const p = toScreen(c, [TX + 96, MOUTH[1] - 70]), k = lerp(0.6, 1, ease.back(clamp(a / 2.5))); return <text key={s} x={p[0]} y={p[1]} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={68} fill="#f4f4f4" stroke="#000" strokeWidth={10} paintOrder="stroke" opacity={clamp((3.8 - a) / 1.2)} transform={`translate(${p[0]} ${p[1]}) scale(${k}) translate(${-p[0]} ${-p[1]})`}>{s}</text>; })}
    </g>
  );
};

/** labels, bubble, rings, the TRY counter: in screen space, pinned to world points */
const Words: React.FC<{ t: number; c: CamS; yj: ReturnType<typeof J>; dj: ReturnType<typeof J>[] }> = ({ t, c, yj, dj }) => {
  const S = (p: V) => toScreen(c, p);
  const top = Math.min(...dj.map((j) => j.head[1])), grp: V = [(dj[0].head[0] + dj[3].head[0]) / 2, top];
  const gl = S([grp[0], grp[1] - 70]), yt = S([yj.head[0], yj.head[1] - 70]), ring = S([grp[0], grp[1] - 10]);
  const bub = S([grp[0] - 30, grp[1] - 230]), tail = S([dj[1].head[0] - 10, dj[1].head[1] - 40]);
  const bk = 1 + 0.06 * Math.sin(t * 0.7), bop = clamp((44 - t) / 4);
  const tries = t < TL0 ? 1 : Math.round(1 + 46 * Math.pow(clamp((t - TL0) / (3 * CL)), 1.3));
  const won = t >= FLIP, ck = won ? 1 + 0.25 * Math.sin(Math.PI * clamp((t - FLIP) / 6)) : 1 + 0.12 * Math.max(0, ...POPS.map((p) => (t >= p && t < p + 4 ? Math.sin(((t - p) / 4) * Math.PI) : 0)));
  const labOp = t < FLIP + 3 ? 1 : clamp((t - 100) / 6);
  const morph = clamp((t - 118) / 12);
  return (
    <g>
      {[-9, THUD, ...POPS].map((r, k) => <Rings key={k} t={t} t0={r} at={ring} n={3} r1={210} squash={0.55} w={5} />)}
      {bop > 0 && <Bubble x={bub[0]} y={bub[1]} s="IT'LL NEVER FLY!" tail={tail} red k={bk} op={bop} size={40} />}
      {labOp > 0 && <GroupLabel x={gl[0]} y={gl[1]} k={morph} op={labOp} size={46} />}
      {labOp > 0 && <YouTag x={yt[0]} y={yt[1]} gold={t > 100} op={labOp} />}
      {t < FLIP + 14 && <Count x={64} y={770} anchor="start" label="TRY" value={String(won ? 48 : tries)} c={won ? GOLD : "#f2f2f2"} size={72} k={ck} op={won ? clamp((FLIP + 14 - t) / 5) : 1} />}
    </g>
  );
};
