// Scene 2 (hall) of "Work hard in silence" (SCRIPT-work-in-silence-99f.md): "IF NOBODY WAS LISTENING, / WOULD YOU STILL PLAY?"
// From ON the stage, looking out over a grand piano at an empty theatre: rows of folded seats sinking into the dark, a balcony, an
// EXIT sign, one bare ghost light on a stand. YOU plays night after night (NIGHT 1 -> 120 -> 642 -> 999): grey wobbly notes become
// white notes in neat lanes, translucent ghosts of earlier nights (slumped, hesitant) trail behind the same bench, the cold bulb warms.
// t 0-262   slow push-in on YOU and the keys (z 1.18 -> 1.44). NIGHT rolls at t 40-64, 118-146, 186-212 (ghost flurries).
// t 264-281 YOU lifts both hands off the keys and holds (the breath before the drop); notes stop.
// t 285     THE DROP (808): the hands slam a chord, NIGHT 1,000 in gold, every house light bangs on gold, the camera pulls back with a
//           shake, every seat is full; the audience rises (front rows first) and claps; gold sound rings fill the dome. Hold to 304.
import React from "react";
import { D2R, V, clamp, ease, hash, lerp, noise1 } from "../../kit/core";
import { BONE, Hero, HeroLook, Pose } from "../../kit/hero";
import { Glow, Rays } from "../../kit/fx";
import { Caption, Count, GOLD, NoiseRings, W, YOU_LOOK, bump, cam, fmt } from "./common";

const DROP = 285, PLAY_END = 264, LIFT0 = 264, SLAM0 = 281;
const X0 = 300, FL = 1600, S = 1; // YOU's root (under the hip) and the stage floor line, world px at z 1
const SEAT = 120;
const INK = "#0b0b0d";
const toW = (p: V): V => [X0 + p[0] * S, FL + p[1] * S];

// ---------------------------------------------------------------- colour helpers
const hx = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const h2 = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, "0");
/** hex colour lerp */
const mc = (a: string, b: string, u: number) => { const A = hx(a), B = hx(b), k = clamp(u); return `#${h2(lerp(A[0], B[0], k))}${h2(lerp(A[1], B[1], k))}${h2(lerp(A[2], B[2], k))}`; };
const shade = (a: string, f: number) => { const A = hx(a); return `#${h2(A[0] * f)}${h2(A[1] * f)}${h2(A[2] * f)}`; };
const sstep = (a: number, b: number, x: number) => ease.inOut((x - a) / (b - a));

// ---------------------------------------------------------------- the nights
const ROLLS: [number, number, number, number][] = [[40, 64, 1, 120], [118, 146, 120, 642], [186, 212, 642, 999]];
const nightAt = (t: number) => {
  if (t >= DROP) return 1000;
  let v = 1;
  for (const [a, b, n0, n1] of ROLLS) {
    if (t >= b) { v = n1; continue; }
    if (t > a) v = lerp(n0, n1, ease.inOut((t - a) / (b - a)));
    break;
  }
  return v;
};
/** mastery 0..1: posture, tempo, note colour and neatness all read it */
const mAt = (t: number) => (t >= LIFT0 ? 1 : Math.sqrt(clamp((nightAt(t) - 1) / 998)));

// play phase (1 = one note per hand), integrated so the tempo can speed up smoothly with mastery
const PHI: number[] = [];
{ let acc = 0; for (let f = 0; f <= 320; f++) { PHI.push(acc); acc += 1 / lerp(17, 8.5, mAt(Math.min(f, PLAY_END))); } }
const phiAt = (t: number) => { const f = clamp(t, 0, PLAY_END), i = Math.floor(f); return lerp(PHI[i], PHI[Math.min(i + 1, 320)], f - i); };

// ---------------------------------------------------------------- hands on the keys (LOCAL units of the piano group)
// keys: white key tops at y -180 between x 96..136, black keys raised to -188 between x 118..136
const keyOf = (k: number, h: number, seed: number) => {
  const r = hash(k * 3.17 + h * 11.3 + seed * 5.1), black = r > 0.64;
  return { x: (black ? 122 + (r - 0.64) * 30 : 101 + r * 18) - h * 5, y: (black ? -188 : -180) - 12 };
};
const hesitant = (n: number, h: number, m: number, seed: number) => hash(n * 5.31 + h * 7.7 + seed * 2.3) < (1 - m) * 0.42;
/** absolute local hand position for play phase ph: press a key, lift on an arc, land on the next key; low mastery = hovering pauses */
const handAt = (ph: number, h: number, m: number, seed: number, t: number): V => {
  const x = ph + h * 0.5 + seed * 0.37, n = Math.floor(x), u = x - n;
  const k0 = keyOf(n, h, seed), k1 = keyOf(n + 1, h, seed);
  if (hesitant(n, h, m, seed)) {
    const e = ease.inOut(u), s = Math.sin(Math.PI * u);
    return [lerp(k0.x, k1.x, e) - 8 * s, lerp(k0.y, k1.y, e) - 24 * Math.pow(s, 0.6) + Math.sin(t * 1.9 + h * 2) * 1.6 * s];
  }
  const cp = 0.45;
  if (u < cp) return [k0.x, k0.y + 3 * Math.sin((Math.PI * u) / cp)];
  const s = (u - cp) / (1 - cp), e = ease.inOut(s), A = lerp(9, 17, m) * (m > 0.5 && n % 8 === 7 ? 2.2 : 1);
  return [lerp(k0.x, k1.x, e), lerp(k0.y, k1.y, e) - A * Math.sin(Math.PI * s)];
};
const CHORD: [V, V] = [[108, -193], [101, -193]];

/** YOU at the piano: lean/head from mastery, hands IK'd to world-fixed keys (the shoulder moves, the hands stay on the keys) */
const pianist = (t: number, m: number, seed: number, ph: number, lift = 0, chord = 0, follow = 0): Pose => {
  const strike = Math.sin(ph * Math.PI * 2);
  const lean = lerp(18, 3, m) + Math.sin(t * 0.07 + seed * 2) * lerp(0.8, 2.6, m) + strike * 1.3 * m - lift * 8 + follow * 8;
  const head = lerp(36, -6, m) + Math.sin(t * 0.13 + seed) * lerp(1.5, 3, m) - lift * 12 - follow * 4;
  const hip: V = [lerp(-6, 0, m), -SEAT - 6];
  const sh: V = [hip[0] + Math.sin(lean * D2R) * BONE.torso, hip[1] - Math.cos(lean * D2R) * BONE.torso];
  let a = handAt(ph, 0, m, seed, t), b = handAt(ph, 1, m, seed, t);
  if (chord > 0) { a = [lerp(a[0], CHORD[0][0], chord), lerp(a[1], CHORD[0][1], chord)]; b = [lerp(b[0], CHORD[1][0], chord), lerp(b[1], CHORD[1][1], chord)]; }
  if (lift > 0) { a = [a[0] - 12 * lift, a[1] - 80 * lift]; b = [b[0] - 16 * lift, b[1] - 72 * lift]; }
  return { hip, lean, head, hN: [a[0] - sh[0], a[1] - sh[1]], hF: [b[0] - sh[0], b[1] - sh[1]], fN: [124, -7], fF: [94, 0], elbow: 1 };
};

// ---------------------------------------------------------------- notes and ghosts (precomputed, pure)
type NoteEv = { f: number; h: number; n: number; m: number };
const NOTES: NoteEv[] = [];
for (let f = 1; f <= PLAY_END; f++) for (let h = 0; h < 2; h++) {
  const x0 = PHI[f - 1] + h * 0.5, x1 = PHI[f] + h * 0.5;
  if (Math.floor(x1) > Math.floor(x0)) { const n = Math.floor(x1), m = mAt(f); if (!hesitant(n, h, m, 0)) NOTES.push({ f, h, n, m }); }
}
type GhostEv = { t0: number; m: number; seed: number; peak: number; life: number };
const GHOSTS: GhostEv[] = [];
ROLLS.forEach(([a, b], r) => { for (let j = 0; j < 5; j++) { const s = a + ((j + 0.2) * (b - a)) / 5; GHOSTS.push({ t0: s, m: clamp(mAt(s) - 0.12 - 0.12 * (4 - j) / 4), seed: 1 + r * 5 + j, peak: 0.6, life: 26 }); } });
[[66, 118], [148, 186], [214, 262]].forEach(([a, b], r) => {
  for (let s = a, j = 0; s < b - 8; s += 13, j++) GHOSTS.push({ t0: s, m: clamp(mAt(s) - 0.25 - 0.2 * hash(s * 1.7)), seed: 20 + r * 9 + j, peak: 0.3, life: 20 });
});
const ghostOp = (g: GhostEv, t: number) => (t < g.t0 ? 0 : g.peak * ease.out(clamp((t - g.t0) / 3)) * (1 - ease.inOut(clamp((t - g.t0 - 3) / g.life))));
const GHOST_LOOK: HeroLook = { ...YOU_LOOK, body: "#b8c6dc", far: "#7c8aa0", glow: 0 };

// ---------------------------------------------------------------- the house (world px at z 1)
const VPY = 603; // vanishing point of the stage boards / aisles
const fasciaY = (x: number) => 705 + 60 * ((x - 540) / 600) ** 2;
type Seat = { x: number; y: number; k: number };
type Row = { i: number; w: number; balc: boolean; seats: Seat[] };
const ROWS: Row[] = [];
{
  for (let j = 3; j >= 0; j--) { // balcony, far first
    const w = 30 - j * 2, seats: Seat[] = [];
    for (let k = -24; k <= 24; k++) { const x = 540 + k * w * 1.02; if (x < -40 || x > 1120) continue; seats.push({ x, y: fasciaY(x) - 2 - j * 20, k }); }
    ROWS.push({ i: 14 + j, w, balc: true, seats });
  }
  const orch: Row[] = [];
  let yb = 1290;
  for (let i = 0; i < 14; i++) {
    const w = 84 * Math.pow(0.93, i);
    if (i > 0) yb -= 0.62 * w;
    const seats: Seat[] = [];
    for (let k = -11; k <= 11; k++) {
      const x = 540 + w * (k + Math.sign(k) * (Math.abs(k) > 4 ? 0.9 : 0)), u = (x - 540) / w;
      if (x < -60 || x > 1140) continue;
      seats.push({ x, y: yb + 0.012 * w * u * u, k });
    }
    orch.push({ i, w, balc: false, seats });
  }
  for (let i = 13; i >= 0; i--) ROWS.push(orch[i]);
}

/** one audience member facing the stage: rise 0 = seated, 1 = standing; clapping hands in front of the chest (or over the head) */
const Person: React.FC<{ x: number; yb: number; w: number; rise: number; t: number; ph: number; rate: number; up: boolean; c: string }> = ({ x, yb, w, rise, t, ph, rate, up, c }) => {
  const sy = yb - lerp(0.6, 1.3, rise) * w, hr = 0.25 * w, hy = sy - 0.37 * w, sw = 0.32 * w, ow = Math.max(1.2, w * 0.05);
  const clap = Math.abs(Math.sin(t * rate + ph)), hxo = 0.035 * w + 0.2 * w * clap;
  const hand: V[] = up ? [[x - hxo, hy - 0.62 * w], [x + hxo, hy - 0.62 * w]] : [[x - hxo, sy + 0.16 * w], [x + hxo, sy + 0.16 * w]];
  const elb: V[] = up ? [[x - 0.42 * w, sy - 0.22 * w], [x + 0.42 * w, sy - 0.22 * w]] : [[x - 0.42 * w, sy + 0.44 * w], [x + 0.42 * w, sy + 0.44 * w]];
  const shp: V[] = [[x - sw * 0.8, sy + 0.08 * w], [x + sw * 0.8, sy + 0.08 * w]];
  const arm = (i: number) => {
    const d = `M${shp[i][0]} ${shp[i][1]} L${elb[i][0]} ${elb[i][1]} L${hand[i][0]} ${hand[i][1]}`;
    return <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={INK} strokeWidth={0.13 * w + ow * 2} /><path d={d} stroke={c} strokeWidth={0.13 * w} /></g>;
  };
  const dark = shade(c, 0.78);
  return (
    <g>
      <path d={`M${x - sw} ${yb + 0.3 * w} L${x - sw} ${sy + 0.12 * w} Q${x - sw} ${sy} ${x - sw + 0.12 * w} ${sy} L${x + sw - 0.12 * w} ${sy} Q${x + sw} ${sy} ${x + sw} ${sy + 0.12 * w} L${x + sw} ${yb + 0.3 * w} Z`} fill={dark} stroke={INK} strokeWidth={ow} />
      <circle cx={x} cy={hy} r={hr} fill={c} stroke={INK} strokeWidth={ow} />
      {arm(0)}{arm(1)}
    </g>
  );
};

const Fascia: React.FC<{ L: number }> = ({ L }) => {
  const pts: string[] = [], pts2: string[] = [];
  for (let x = -60; x <= 1140; x += 30) { pts.push(`${x} ${fasciaY(x)}`); pts2.push(`${x} ${fasciaY(x) + 46}`); }
  const top = `M${pts.join(" L")}`;
  const d = `${top} L${[...pts2].reverse().join(" L")} Z`;
  const lamps: React.ReactNode[] = [];
  for (let x = 60; x <= 1020; x += 120) {
    const y = fasciaY(x) + 23;
    lamps.push(<circle key={x} cx={x} cy={y} r={6} fill={mc("#2a2a30", "#fff4d0", L)} stroke={INK} strokeWidth={1.5} />);
    if (L > 0) lamps.push(<Glow key={`g${x}`} at={[x, y]} r={70} color={GOLD} a={0.75 * L} />);
  }
  return (
    <g>
      <path d={d} fill={mc("#141418", "#6a3a1a", L)} stroke={INK} strokeWidth={2} />
      <path d={top} fill="none" stroke={mc("#2e2e36", "#f2bc62", L)} strokeWidth={3} />
      {lamps}
    </g>
  );
};

const House: React.FC<{ t: number; L: number; warm: number }> = ({ t, L, warm }) => {
  const full = t >= DROP;
  const out: React.ReactNode[] = [];
  for (const row of ROWS) {
    const { w, i, balc } = row;
    const far = balc ? 0.3 : lerp(1, 0.34, i / 13), under = !balc && i >= 10 ? 0.72 : 1, dk = balc ? 1 : i / 13;
    const warmNear = balc ? 0 : warm * 0.5 * clamp(1 - i / 7);
    const back = mc(mc(shade("#2c2c33", far), shade("#4a3424", far), warmNear), shade("#7a2622", lerp(1, 0.72, dk) * under), L);
    const rim = mc(mc(shade("#56565f", far), shade("#8a6a48", far), warmNear), shade("#f0b060", lerp(1, 0.8, dk) * under), L);
    const fold = mc(shade("#1d1d22", far), shade("#561a17", under), L), arm = mc(shade("#141417", far), shade("#3a120f", under), L);
    const pc = mc(shade("#8e8e95", lerp(1, 0.66, dk) * under), "#a89a86", 0.2);
    const seatEls: React.ReactNode[] = [], ppl: React.ReactNode[] = [];
    for (const s of row.seats) {
      const { x, y } = s;
      seatEls.push(
        <g key={s.k}>
          <rect x={x - 0.43 * w} y={y - 0.98 * w} width={0.86 * w} height={0.98 * w} rx={0.22 * w} fill={back} stroke={INK} strokeWidth={Math.max(1, w * 0.04)} />
          <path d={`M${x - 0.3 * w} ${y - 0.9 * w} L${x + 0.3 * w} ${y - 0.9 * w}`} stroke={rim} strokeWidth={Math.max(1.2, w * 0.07)} strokeLinecap="round" />
          {!full && <rect x={x - 0.32 * w} y={y - 0.52 * w} width={0.64 * w} height={0.44 * w} rx={0.12 * w} fill={fold} stroke={INK} strokeWidth={Math.max(1, w * 0.03)} />}
          <rect x={x + 0.46 * w} y={y - 0.44 * w} width={0.09 * w} height={0.44 * w} fill={arm} />
        </g>,
      );
      if (full) {
        const key = s.k * 31 + i * 7, delay = balc ? 5 + hash(key) * 6 : 1 + i * 0.45 + hash(key) * 5;
        const rise = ease.inOut(clamp((t - DROP - delay) / 9));
        ppl.push(<Person key={s.k} x={x + (hash(key * 3) - 0.5) * w * 0.12} yb={y} w={w} rise={rise} t={t} ph={hash(key * 5) * 6.28} rate={0.48 + hash(key * 7) * 0.22} up={hash(key * 11) < 0.1} c={pc} />);
      }
    }
    out.push(<g key={`r${i}`}>{seatEls}{ppl}</g>);
    if (balc && i === 14) out.push(<Fascia key="fascia" L={L} />);
  }
  return <g>{out}</g>;
};

const Chandelier: React.FC<{ t: number; L: number }> = ({ t, L }) => {
  const cx = 540, cy = 520, metal = mc("#1c1c22", "#b8812e", L), bulb = mc("#2a2a30", "#fff3cf", L);
  const arms: React.ReactNode[] = [];
  for (let i = -3; i <= 3; i++) {
    const x = cx + i * 30, y = cy + 26 - Math.abs(i) * 4;
    arms.push(<path key={`a${i}`} d={`M${cx} ${cy + 10} Q${(cx + x) / 2} ${cy + 40} ${x} ${y}`} fill="none" stroke={metal} strokeWidth={4} />);
    arms.push(<circle key={`b${i}`} cx={x} cy={y - 7} r={5.5} fill={bulb} />);
  }
  return (
    <g>
      {L > 0 && <Rays f={t} at={[cx, cy + 10]} n={18} len={900} a={0.4 * L} color="#ffd98a" speed={0.25} width={5} />}
      {L > 0 && <Glow at={[cx, cy + 10]} r={300} color="#ffd27a" a={0.8 * L} />}
      <line x1={cx} y1={-60} x2={cx} y2={cy - 30} stroke={metal} strokeWidth={3} />
      <path d={`M${cx - 26} ${cy - 30} L${cx + 26} ${cy - 30} L${cx + 12} ${cy + 14} L${cx - 12} ${cy + 14} Z`} fill={metal} stroke={INK} strokeWidth={2} />
      {arms}
      <path d={`M${cx - 8} ${cy + 14} L${cx + 8} ${cy + 14} L${cx} ${cy + 48} Z`} fill={metal} />
    </g>
  );
};

/** back wall, dome ribs, under-balcony doors and the EXIT sign */
const Walls: React.FC<{ L: number }> = ({ L }) => {
  const ribs: React.ReactNode[] = [];
  for (let i = 0; i < 4; i++) {
    const rx = 640 + i * 150, ry = 420 + i * 90;
    ribs.push(<path key={i} d={`M${540 - rx} 700 A${rx} ${ry} 0 0 1 ${540 + rx} 700`} fill="none" stroke={mc("#121216", "#9a6a2c", L)} strokeWidth={5} opacity={0.6 + 0.4 * L} />);
  }
  const door = (x: number, y = 792) => <rect key={x} x={x - 24} y={y} width={48} height={y === 792 ? 70 : 64} fill={mc("#040405", "#1c0e06", L)} stroke={mc("#1a1a1f", "#7a5426", L)} strokeWidth={3} />;
  return (
    <g>
      <rect x={-200} y={-200} width={1480} height={2400} fill={mc("#08080b", "#3a2210", L)} />
      {L > 0 && <Glow at={[540, 620]} r={900} color="#ffbf5a" a={0.32 * L} />}
      {ribs}
      <rect x={-200} y={740} width={1480} height={180} fill={mc("#050507", "#1e1009", L)} />
      {door(378)}{door(702)}{door(80, 872)}
      <rect x={54} y={849} width={52} height={22} rx={3} fill="#0d2a18" stroke="#000" strokeWidth={2} />
      <text x={80} y={866} textAnchor="middle" fontFamily='"Segoe UI Black", Arial, sans-serif' fontWeight={900} fontSize={15} fill="#5dff9a">EXIT</text>
      <Glow at={[80, 860]} r={60} color="#3cff88" a={0.35} />
    </g>
  );
};

const Stage: React.FC<{ L: number; warm: number }> = ({ L, warm }) => {
  const planks: React.ReactNode[] = [];
  for (let k = -14; k <= 14; k++) {
    const xb = 540 + k * 110, x1 = 540 + (xb - 540) * ((1312 - VPY) / (1920 - VPY));
    planks.push(<line key={k} x1={x1} y1={1312} x2={xb} y2={1920} stroke={mc("#1e1e23", "#7a5430", L)} strokeWidth={2} />);
  }
  const joints = [1360, 1430, 1530, 1680, 1880].map((y) => <line key={y} x1={-100} y1={y} x2={1180} y2={y} stroke={mc("#18181c", "#6a4626", L)} strokeWidth={1.5} opacity={0.6} />);
  const foot: React.ReactNode[] = [];
  for (let x = 40; x <= 1040; x += 100) {
    foot.push(<rect key={x} x={x - 16} y={1306} width={32} height={10} rx={3} fill={mc("#202026", "#fff0c4", L)} stroke={INK} strokeWidth={1.5} />);
    if (L > 0) foot.push(<Glow key={`g${x}`} at={[x, 1300]} r={80} color={GOLD} a={0.7 * L} />);
  }
  return (
    <g>
      <rect x={-200} y={1290} width={1480} height={24} fill="#030304" />
      <rect x={-200} y={1312} width={1480} height={800} fill={mc(mc("#111114", "#1a1612", warm), "#3a2210", L)} />
      {planks}{joints}
      <line x1={-200} y1={1312} x2={1280} y2={1312} stroke={mc("#3a3a42", "#e2a85a", L)} strokeWidth={4} />
      {foot}
    </g>
  );
};

/** proscenium: velvet curtain legs at the frame edges and a scalloped valance (seen mainly in the wide reveal) */
const Curtains: React.FC<{ L: number }> = ({ L }) => {
  const base = mc("#101013", "#4a1014", L), hi = mc("#1c1c21", "#7e2228", L), lo = mc("#060607", "#28080a", L);
  const leg = (x0: number, dir: number) => {
    const xl = dir > 0 ? x0 : x0 - 120, edge = dir > 0 ? x0 + 120 : x0 - 120;
    return (
      <g key={x0}>
        <rect x={xl} y={-60} width={120} height={1390} fill={base} />
        {[0, 1, 2, 3].map((i) => <rect key={i} x={xl + 8 + i * 28} y={-60} width={10} height={1390} fill={i % 2 ? lo : hi} opacity={0.9} />)}
        <line x1={edge} y1={-60} x2={edge} y2={1330} stroke={INK} strokeWidth={3} />
      </g>
    );
  };
  let d = "M-100 -60 L1180 -60 L1180 140";
  for (let x = 1180; x > -100; x -= 120) d += ` Q${x - 60} 196 ${x - 120} 140`;
  return (
    <g>
      {leg(-62, 1)}{leg(1142, -1)}
      <path d={`${d} Z`} fill={base} stroke={INK} strokeWidth={3} />
      <path d={d.replace("M-100 -60 L1180 -60 L", "M")} fill="none" stroke={mc("#202026", "#e0a84e", L)} strokeWidth={5} />
    </g>
  );
};

/** the theatre's ghost light: a bare caged bulb on a pole with a tripod base */
const GhostLight: React.FC<{ t: number; L: number; warm: number }> = ({ t, L, warm }) => {
  const x = 150, top = 1212, base = 1580, gy = 1662, metal = mc("#3a3a42", "#8a6a40", L);
  const glowC = mc("#bcd2ff", "#ffcf8a", warm), fl = 1 + 0.04 * Math.sin(t * 0.9) + 0.03 * noise1(t * 0.4, 3);
  const legs = [-56, 58, 8];
  return (
    <g>
      <path d={`M${x + 4} ${base - 30} Q${x - 40} ${gy + 10} ${x - 260} ${gy + 30}`} fill="none" stroke="#050506" strokeWidth={5} />
      {legs.map((dx) => <line key={dx} x1={x} y1={base} x2={x + dx} y2={gy} stroke={metal} strokeWidth={6} strokeLinecap="round" />)}
      {legs.map((dx) => <circle key={`c${dx}`} cx={x + dx} cy={gy + 3} r={6} fill="#18181c" stroke={metal} strokeWidth={2} />)}
      <line x1={x} y1={base} x2={x} y2={top + 18} stroke={INK} strokeWidth={13} strokeLinecap="round" />
      <line x1={x} y1={base} x2={x} y2={top + 18} stroke={metal} strokeWidth={8} strokeLinecap="round" />
      <rect x={x - 9} y={top + 6} width={18} height={18} rx={3} fill="#222228" stroke={INK} strokeWidth={2} />
      <Glow at={[x, top - 12]} r={300 * fl} color={glowC} a={(0.55 + 0.15 * warm) * (1 - 0.6 * L)} />
      <circle cx={x} cy={top - 12} r={15} fill={mc("#eef4ff", "#fff3d8", warm)} />
      <circle cx={x} cy={top - 12} r={8} fill="#ffffff" />
      {[-1, -0.35, 0.35, 1].map((k) => <path key={k} d={`M${x} ${top + 6} Q${x + k * 30} ${top - 12} ${x} ${top - 40}`} fill="none" stroke="#5a5a62" strokeWidth={2} />)}
      <circle cx={x} cy={top - 42} r={4} fill="#5a5a62" />
    </g>
  );
};

// ---------------------------------------------------------------- piano and bench (LOCAL units, root under YOU's hip)
const Bench: React.FC<{ L: number }> = ({ L }) => {
  const wood = mc("#141417", "#2a1a10", L), hi = mc("#4c4c56", "#c08a4a", L);
  const leg = (x: number, far: boolean) => <rect key={x} x={x - 5} y={-104} width={10} height={104} rx={3} fill={far ? "#0a0a0c" : wood} stroke={hi} strokeWidth={far ? 0 : 1.5} />;
  return (
    <g>
      {leg(-40, true)}{leg(52, true)}
      <rect x={-58} y={-106} width={116} height={12} fill={wood} stroke={INK} strokeWidth={2} />
      <rect x={-60} y={-122} width={120} height={18} rx={7} fill={mc("#1c1c21", "#3a2416", L)} stroke={INK} strokeWidth={2} />
      <path d="M-54 -120 L54 -120" stroke={hi} strokeWidth={2.5} strokeLinecap="round" />
      {leg(-48, false)}{leg(44, false)}
    </g>
  );
};

const Piano: React.FC<{ L: number; warm: number; press: number }> = ({ L, warm, press }) => {
  const body = "#0c0c0f", rim = mc(mc("#626674", "#9a8a7a", warm * 0.6), "#ffd08a", L), lidC = mc("#17171c", "#2c1c10", L);
  const brass = mc("#7a6a3a", "#f0c060", L);
  const leg = (x: number, far: boolean) => (
    <g key={x}>
      <path d={`M${x} -152 L${x + 26} -152 L${x + 20} -16 L${x + 6} -16 Z`} fill={far ? "#070709" : body} stroke={far ? "#000" : rim} strokeWidth={far ? 1 : 1.8} />
      <circle cx={x + 13} cy={-8} r={7} fill="#111" stroke={far ? "#000" : rim} strokeWidth={1.5} />
    </g>
  );
  const lidEdge = "M300 -432 Q360 -478 440 -470 Q512 -462 540 -400 Q566 -330 562 -252";
  return (
    <g>
      <ellipse cx={330} cy={3} rx={290} ry={12} fill="#000" opacity={0.6} />
      {leg(198, true)}
      {/* lyre: two rods and the pedal box, pedals reaching toward the bench */}
      <line x1={142} y1={-152} x2={142} y2={-24} stroke="#0a0a0c" strokeWidth={6} />
      <line x1={154} y1={-152} x2={154} y2={-24} stroke="#0a0a0c" strokeWidth={6} />
      <rect x={128} y={-26} width={36} height={16} rx={3} fill="#0d0d10" stroke={rim} strokeWidth={1.2} />
      <rect x={112} y={-16} width={22} height={5} rx={2} fill={brass} />
      {/* lid (propped open) and its stick */}
      <path d={`M182 -250 L300 -432 ${lidEdge.slice(10)} Z`} fill={lidC} stroke={INK} strokeWidth={3} />
      <path d={lidEdge} fill="none" stroke={rim} strokeWidth={2.5} opacity={0.85} />
      <path d="M190 -252 L300 -424" stroke={rim} strokeWidth={1.5} opacity={0.4} />
      <line x1={404} y1={-246} x2={428} y2={-458} stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <line x1={404} y1={-246} x2={428} y2={-458} stroke={mc("#3a3a42", "#8a6a3a", L)} strokeWidth={4} strokeLinecap="round" />
      {/* case */}
      <path d="M136 -246 L522 -246 Q568 -246 568 -200 Q568 -152 522 -152 L136 -152 Z" fill={body} stroke={INK} strokeWidth={3} />
      <path d="M140 -244 L520 -244 Q562 -244 565 -206" fill="none" stroke={rim} strokeWidth={3} strokeLinecap="round" />
      <path d="M150 -200 L520 -200" stroke={rim} strokeWidth={1.2} opacity={0.25} />
      <path d="M140 -154 L522 -154" stroke={rim} strokeWidth={1.4} opacity={0.5} />
      {/* music desk */}
      <path d="M150 -246 L176 -306 L184 -303 L160 -246 Z" fill="#141418" stroke={rim} strokeWidth={1.4} />
      {/* fallboard, keys, key slip */}
      <path d="M134 -190 L146 -218 L152 -216 L142 -186 Z" fill="#101013" stroke={rim} strokeWidth={1.2} />
      <rect x={94} y={-172} width={44} height={20} rx={2} fill={body} stroke={rim} strokeWidth={1.4} />
      <rect x={96} y={-181 + press} width={42} height={9} rx={1.5} fill="#f4f2ec" stroke={INK} strokeWidth={1.5} />
      <rect x={118} y={-189 + press * 0.5} width={20} height={8} rx={1.5} fill="#151518" stroke="#6a6a72" strokeWidth={1} />
      <rect x={90} y={-190} width={8} height={38} rx={3} fill={body} stroke={rim} strokeWidth={1.2} />
      {leg(150, false)}{leg(500, false)}
    </g>
  );
};

/** an eighth note */
const NOTE_D = "M11 -2 L11 -54 C18 -44 34 -40 27 -20 C26 -32 18 -38 11 -40";
const Note: React.FC<{ x: number; y: number; s: number; rot: number; c: string; op: number }> = ({ x, y, s, rot, c, op }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={op}>
    <path d={NOTE_D} fill="none" stroke={INK} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />
    <path d={NOTE_D} fill="none" stroke={c} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
    <ellipse cx={0} cy={0} rx={13.5} ry={9.5} transform="rotate(-22)" fill={c} stroke={INK} strokeWidth={3} />
  </g>
);

const Notes: React.FC<{ t: number }> = ({ t }) => {
  const LIFE = 84, out: React.ReactNode[] = [];
  for (const e of NOTES) {
    const a = t - e.f;
    if (a < 0 || a > LIFE) continue;
    const neat = sstep(0.15, 0.9, e.m), r1 = hash(e.n * 1.3 + e.h * 9), r2 = hash(e.n * 2.9 + e.h * 4), wob = 1 - neat;
    const lane = (((2 * e.n - e.h) % 6) + 6) % 6;
    const bx = lerp(240 + r1 * 240, 236 + lane * 50, neat);
    const sour = wob > 0.5 && r2 < 0.3; // some early notes sag and die
    const sp = lerp(2.6 + r2 * 2.4, 4.2, neat);
    const x = X0 + bx + wob * (Math.sin(a * 0.17 + e.n) * 26 + (r2 - 0.5) * a * 1.1);
    const y = FL - 262 - a * sp + (sour ? a * a * 0.02 : 0);
    const rot = wob * ((r1 - 0.5) * 70 + Math.sin(a * 0.13 + e.n) * 16);
    const life = sour ? LIFE * 0.5 : LIFE;
    const op = ease.out(clamp(a / 5)) * (1 - ease.in(clamp((a - life * 0.6) / (life * 0.4)))) * lerp(0.7, 1, neat);
    if (op <= 0) continue;
    out.push(<Note key={`${e.f}-${e.h}`} x={x} y={y} s={lerp(0.65 + r1 * 0.55, 1.05, neat)} rot={rot} c={mc("#5c5c64", W, neat)} op={op} />);
  }
  // the drop: a burst of gold notes out of the open lid
  if (t >= DROP) for (let i = 0; i < 14; i++) {
    const a = t - DROP, ang = (-160 + (i / 13) * 140 + (hash(i * 3.3) - 0.5) * 10) * D2R, sp = 15 + hash(i * 7.1) * 9;
    const d = sp * (1 - Math.exp(-a / 8)) * 32;
    out.push(<Note key={`g${i}`} x={X0 + 360 + Math.cos(ang) * d} y={FL - 280 + Math.sin(ang) * d} s={1.25} rot={Math.sin(a * 0.3 + i) * 10} c={GOLD} op={1 - ease.in(clamp((a - 10) / 10))} />);
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- camera
const Z0 = 1.18, Z1 = 1.44, ZW = 1.04;
const camAt = (t: number) => {
  const p = 0.84 * ease.inOut(clamp(t / 262)) + 0.16 * ease.in(clamp((t - 248) / 37));
  let z = lerp(Z0, Z1, p), fx = lerp(510, 440, p), fy = lerp(1360, 1418, p);
  if (t >= DROP) {
    const q = ease.out(clamp((t - DROP) / 15));
    z = lerp(Z1, ZW, q); fx = lerp(440, 540, q); fy = lerp(1418, 1170, q);
  }
  const A = t >= DROP ? 16 * (1 - ease.out(clamp((t - DROP) / 18))) : 0;
  return { z, fx, fy, sx: noise1(t * 0.9, 1) * A, sy: noise1(t * 0.9, 2) * A, rot: noise1(t * 0.7, 3) * A * 0.06 };
};

export const Scene2: React.FC<{ t: number }> = ({ t }) => {
  const L = t >= DROP ? ease.out(clamp((t - DROP) / 3)) : 0;
  const warm = sstep(20, 262, t) * (t >= LIFT0 && t < DROP ? 0.85 : 1);
  const m = mAt(t), ph = phiAt(t);
  const lift = t < LIFT0 ? 0 : t < SLAM0 ? ease.inOut((t - LIFT0) / 12) : t < DROP ? 1 - ease.in((t - SLAM0) / (DROP - SLAM0)) : 0;
  const chord = t < LIFT0 ? 0 : ease.inOut((t - LIFT0) / 10);
  const follow = t >= DROP ? Math.sin(clamp((t - DROP) / 10) * Math.PI) : 0;
  const press = t >= DROP && t < DROP + 6 ? 2 : 0;
  const pose = pianist(t, m, 0, ph, lift, chord, follow);
  if (t >= DROP + 8) pose.head = pose.head - 10 * ease.inOut((t - DROP - 8) / 8);
  const c = camAt(t);
  const flash = t >= DROP ? 0.6 * (1 - ease.out(clamp((t - DROP) / 9))) : 0;
  const night = nightAt(t);
  const k = t >= DROP ? 1 + 0.4 * (1 - ease.out(clamp((t - DROP) / 12))) : bump(t, ROLLS.map((r) => r[1]), 8);
  const ringAt: V = [X0 + 330, FL - 320];
  return (
    <g>
      <g transform={`translate(${c.sx} ${c.sy}) rotate(${c.rot} 540 960) ${cam(c.z, c.fx, c.fy)}`}>
        <Walls L={L} />
        <Chandelier t={t} L={L} />
        <House t={t} L={L} warm={warm} />
        <Stage L={L} warm={warm} />
        <Curtains L={L} />
        {/* stage wash: the cold bulb's pool warming, then the house's gold */}
        <g transform={`translate(${X0} ${FL + 40}) scale(1 0.24)`}><Glow at={[0, 0]} r={620} color={mc("#9fb8ff", "#ffc777", warm)} a={0.22 + 0.2 * warm} /></g>
        <Glow at={[X0 + 160, FL - 220]} r={520} color={mc("#9fb8ff", "#ffc777", warm)} a={0.08 + 0.12 * warm} />
        {L > 0 && <Glow at={[540, 980]} r={900} color="#ffcf7a" a={0.18 * L} />}
        <GhostLight t={t} L={L} warm={warm} />
        <g transform={`translate(${X0} ${FL}) scale(${S})`}>
          <Bench L={L} />
          <Piano L={L} warm={warm} press={press} />
          {GHOSTS.map((g, i) => {
            const op = ghostOp(g, t);
            if (op <= 0.004) return null;
            return <Hero key={i} x={0} y={0} pose={pianist(t, g.m, g.seed, phiAt(t) + g.seed * 0.31)} look={GHOST_LOOK} shadow={0} opacity={op} />;
          })}
          <Hero x={0} y={0} pose={pose} look={YOU_LOOK} shadow={0} />
        </g>
        <Notes t={t} />
        {t >= DROP && [0, 7, 14].map((d) => <NoiseRings key={d} t={t} t0={DROP + d} at={ringAt} gold n={3} r1={1250} dur={24} w={12} squash={0.66} />)}
        {t >= DROP && <NoiseRings t={t} t0={DROP} at={toW([112, -200])} gold n={2} r1={220} dur={14} w={8} />}
      </g>
      {flash > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#fff1cf" opacity={flash} />}
      <Caption t={t} at={-8} lines={["IF NOBODY WAS LISTENING,"]} y={300} />
      <Caption t={t} at={114} lines={["WOULD YOU STILL PLAY?"]} y={365} />
      <Count x={540} y={1745} label="NIGHT" value={fmt(night)} c={t >= DROP ? GOLD : W} size={84} k={k} />
    </g>
  );
};
