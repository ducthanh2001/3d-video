// V5 (rise v3) "It's what you do in the dark / that puts you in the light.": an empty court at night, one caged lamp, YOU
// shooting alone from a ball cart (NIGHT 1 -> 214, misses then makes). On the flip (CF) he is rising into the same jump shot
// when the arena floodlights bang on bank by bank: full stands, the scoreboard reads 0.1 s with HOME 97 : 99 AWAY. The ball
// leaves his hands, swishes, HOME 100 in gold, the crowd jumps with phones flashing, the camera pulls back to the whole arena.
// Negative t is drawn too (seen through the sofa window in V4).
import React from "react";
import { V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { Hero, Pose, mixPose } from "../../kit/hero";
import { Glow } from "../../kit/fx";
import { BOLD, GOLD, RED, SANS } from "../samehours/StyleFrames";
import { INK, JJ, Num, Sweat, Tag, camT, rnd } from "./common";

export const CF = 40; // the lights bang on
const GC = 1450, HX = 300, S = 0.8, RIM: V = [872, 945], RR = 36, BR = 26, BOARD = 912;
const CART: V = [168, GC];
const LAST = 30; // the start of the decisive shot cycle
const REL_P = 16;
const SET: Pose = { hip: [-4, -160], lean: 14, head: -6, hN: [44, 34], hF: [36, 40], fN: [30, 0], fF: [-26, 0], elbow: 1 };
const RISE: Pose = { hip: [0, -186], lean: 0, head: -16, hN: [34, -44], hF: [24, -40], fN: [18, 0], fF: [-16, 0], elbow: 1 };
const REL: Pose = { hip: [0, -190], lean: -4, head: -20, hN: [54, -116], hF: [30, -98], fN: [14, 6], fF: [-12, 8], elbow: 1 };
const LAND: Pose = { hip: [0, -178], lean: 2, head: -24, hN: [62, -74], hF: [22, -22], fN: [22, 0], fF: [-22, 0], elbow: 1 };
const PICK: Pose = { hip: [-10, -150], lean: 48, head: 24, hN: [-40, 112], hF: [-52, 104], fN: [26, 0], fF: [-30, 0], elbow: 1 };
const CHEER: Pose = { hip: [0, -192], lean: -8, head: -26, hN: [74, -150], hF: [-46, -150], fN: [32, 0], fF: [-30, 0], elbow: 1 };
const mix = (a: Pose, b: Pose, u: number) => mixPose(a, b, ease.inOut(clamp(u)));

/** the shot cycle at t: its start c and phase p (cycles of 30 frames until the decisive one) */
const cyc = (t: number) => { const c = t < LAST ? Math.floor(t / 30) * 30 : LAST; return { c, p: t - c }; };
const makes = (c: number) => c >= 0 || ((c / 30) % 2 === 0 && c < -60);
const flyDur = (c: number) => (c === LAST ? 20 : 16);
const jumpY = (p: number) => -38 * Math.sin(Math.PI * clamp((p - 10) / 12));
const poseOf = (c: number, p: number): Pose => {
  if (p < 6) return mix(PICK, SET, p / 6);
  if (p < 12) return mix(SET, RISE, (p - 6) / 6);
  if (p < REL_P + 2) return mix(RISE, REL, (p - 12) / 6);
  if (p < 24) return mix(REL, LAND, (p - REL_P - 2) / 6);
  if (c === LAST) return p < 36 ? LAND : mix(LAND, CHEER, (p - 36) / 7);
  return mix(LAND, PICK, (p - 24) / 6);
};
const handsBall = (c: number, p: number): V => {
  const j = JJ(HX, GC + jumpY(p), poseOf(c, p), false, S);
  return [(j.wN[0] + j.wF[0]) / 2 + 8, (j.wN[1] + j.wF[1]) / 2 - 12];
};
const qb = (a: V, k: V, b: V, u: number): V => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * k[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * k[1] + u * u * b[1]];
/** the flying ball of cycle c at phase p (null while in his hands) */
const flight = (c: number, p: number): { b: V; through: number } | null => {
  if (p < REL_P) return null;
  const R = handsBall(c, REL_P), D = flyDur(c), u = (p - REL_P) / D, mk = makes(c);
  const tgt: V = mk ? [RIM[0], RIM[1] - 6] : [RIM[0] - RR + 4, RIM[1] - BR + 4];
  const k: V = [lerp(R[0], tgt[0], 0.55), Math.min(R[1], tgt[1]) - 230];
  if (u <= 1) return { b: qb(R, k, tgt, u), through: 0 };
  const a = p - REL_P - D;
  if (mk) { const y = Math.min(GC - BR, tgt[1] + 6 * a + 0.9 * a * a); return { b: [tgt[0] - a * 0.6, y], through: clamp(a / 6) }; }
  // a miss: off the front of the rim, back toward him, bounces on the floor
  let y = tgt[1] - 7 * a + 0.9 * a * a; const x = tgt[0] - 7 * a;
  if (y > GC - BR) { const a0 = (7 + Math.sqrt(49 + 3.6 * (GC - BR - tgt[1]))) / 1.8, a1 = a - a0; y = GC - BR - Math.max(0, 9 * a1 - 0.9 * a1 * a1); }
  return { b: [x, y], through: 0 };
};
const nightAt = (t: number) => Math.max(1, Math.round(Math.pow(214, clamp((t + 58) / (CF - 2 + 58)))));

const Ball: React.FC<{ p: V; spin?: number; dim?: number }> = ({ p, spin = 0, dim = 0 }) => (
  <g transform={`translate(${p[0]} ${p[1]}) rotate(${spin})`}>
    <circle r={BR} fill="#c8743a" stroke={INK} strokeWidth={3} />
    <path d={`M${-BR} 0 L${BR} 0 M0 ${-BR} L0 ${BR} M${-BR * 0.7} ${-BR * 0.7} Q0 0 ${-BR * 0.7} ${BR * 0.7} M${BR * 0.7} ${-BR * 0.7} Q0 0 ${BR * 0.7} ${BR * 0.7}`} stroke={INK} strokeWidth={2} fill="none" />
    {dim > 0 && <circle r={BR} fill="#000" opacity={dim} />}
  </g>
);

/** one supporter in the stands: shoulders + head, arms up after the swish, some film with a flashing phone */
const Fan: React.FC<{ x: number; y: number; s: number; i: number; t: number; lit: number; cheer: number }> = ({ x, y, s, i, t, lit, cheer }) => {
  const shade = ["#46464d", "#3d3d44", "#4e4e56", "#37373d"][i % 4], films = rnd(i * 3.1) > 0.55;
  const up = clamp(cheer * 1.4 - rnd(i) * 0.4), bob = cheer > 0 ? Math.abs(Math.sin(t * 0.5 + i)) * 8 * up : 0;
  const yy = y - bob, sh: V[] = [[x - 15 * s, yy - 38 * s], [x + 15 * s, yy - 38 * s]];
  const wave = Math.sin(t * 0.32 + i * 1.7) * 26 * s * up, sway = Math.sin(t * 0.18 + i) * 10 * s;
  const hand = (k: number): V => films && k === 1 ? [x + 10 * s + sway, yy - 96 * s] : [sh[k][0] + (k ? 14 : -14) * s * up + wave, lerp(yy - 10 * s, yy - 100 * s, up)];
  const torch = films ? clamp(cheer * 1.6 - rnd(i * 5) * 0.6) : 0;
  const hp = hand(1);
  return (
    <g opacity={lit}>
      {((films && cheer > 0) || up > 0.05) && [0, 1].map((k) => <line key={k} x1={sh[k][0]} y1={sh[k][1]} x2={hand(k)[0]} y2={hand(k)[1]} stroke={INK} strokeWidth={9 * s} strokeLinecap="round" />)}
      {((films && cheer > 0) || up > 0.05) && [0, 1].map((k) => <line key={`a${k}`} x1={sh[k][0]} y1={sh[k][1]} x2={hand(k)[0]} y2={hand(k)[1]} stroke={shade} strokeWidth={5 * s} strokeLinecap="round" />)}
      <path d={`M${x - 24 * s} ${yy + 30 * s} L${x - 22 * s} ${yy - 30 * s} Q${x} ${yy - 46 * s} ${x + 22 * s} ${yy - 30 * s} L${x + 24 * s} ${yy + 30 * s} Z`} fill={shade} stroke={INK} strokeWidth={2.5} />
      <circle cx={x} cy={yy - 58 * s} r={14 * s} fill={shade} stroke={INK} strokeWidth={2.5} />
      {films && cheer > 0 && <rect x={hp[0] - 6 * s} y={hp[1] - 12 * s} width={12 * s} height={20 * s} rx={2} fill="#dcecff" stroke={INK} strokeWidth={1.5} />}
      {torch > 0 && <g><Glow at={[hp[0], hp[1] - 6 * s]} r={34 * s} color="#fffbe8" a={0.7 * torch} /><circle cx={hp[0]} cy={hp[1] - 8 * s} r={3.5 * s} fill="#fff" opacity={torch} /></g>}
    </g>
  );
};
const FANS = (() => {
  const a: { x: number; y: number; s: number; i: number }[] = [];
  for (let r = 6; r >= 0; r--) { const y = 1350 - r * 76, s = 1 - r * 0.06, n = 26; for (let k = 0; k < n; k++) a.push({ x: -60 + k * 46 + (r % 2) * 23 + (rnd(r * 50 + k) - 0.5) * 10, y, s, i: r * 50 + k }); }
  return a;
})();

export const CourtScene: React.FC<{ t: number }> = ({ t }) => {
  const { c, p } = cyc(t);
  const banks = [0, 1, 2, 3].map((k) => clamp((t - CF - k * 2) / 1.5));
  const lit = ease.out(clamp((t - CF) / 8)), bang = banks.reduce((m, b, k) => Math.max(m, b > 0 ? Math.max(0, 1 - (t - CF - k * 2) / 5) : 0), 0);
  const swish = LAST + REL_P + flyDur(LAST), won = t >= swish, cheer = ease.out(clamp((t - swish) / 6));
  // camera: close in the dark, pulls back to the whole arena after the lights
  const back = ease.inOut(clamp((t - swish - 4) / 50));
  const z = lerp(1.25, 1.0, back), focus: V = lerpV([600, 1210], [560, 1120], back);
  const jy = jumpY(p), pose = poseOf(c, p), j = JJ(HX, GC + jy, pose, false, S);
  const fly = flight(c, p), prev = c > -1e9 && t < LAST + 1 && p < 12 ? flight(c - 30, p + 30) : null;
  const inHands = p < REL_P || (c !== LAST && p >= 26);
  const net = (k: number) => { const sw = fly && fly.through > 0 && fly.through < 1 ? Math.sin(fly.through * Math.PI) : 0; return k * (1 - 0.3 * sw) + sw * 6; };
  const dark = 1 - lit;
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <g transform={camT(z, focus, 1150)}>
        {/* the arena behind (only when lit) */}
        {lit > 0 && <g opacity={lit}>
          <rect x={-400} y={420} width={1880} height={1000} fill="#121216" />
          {FANS.map((f) => <Fan key={f.i} {...f} t={t} lit={1} cheer={cheer} />)}
          <rect x={-400} y={1370} width={1880} height={14} fill="#2a2a30" />
          {/* floodlight banks */}
          {[60, 360, 720, 1020].map((x, k) => banks[k] > 0 && <g key={x}><rect x={x - 90} y={560} width={180} height={64} rx={6} fill="#2a2a30" stroke={INK} strokeWidth={3} />
            {[0, 1, 2, 3].map((q) => [0, 1].map((r) => <rect key={`${q}${r}`} x={x - 80 + q * 42} y={568 + r * 28} width={34} height={22} rx={3} fill="#fffbe8" opacity={banks[k]} />))}
            <Glow at={[x, 590]} r={200} color="#fff6d8" a={0.35 * banks[k]} />
            <path d={`M${x - 80} 624 L${x + 80} 624 L${x + 340} 1460 L${x - 340} 1460 Z`} fill="#fff6d8" opacity={0.03 * banks[k]} /></g>)}
          {/* scoreboard */}
          <g transform="translate(540 760)">
            <rect x={-230} y={-62} width={460} height={124} rx={10} fill="#0e0e12" stroke="#4a4a52" strokeWidth={5} />
            <text x={-150} y={-20} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={26} fill="#9a9aa2">HOME</text>
            <text x={150} y={-20} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={26} fill="#9a9aa2">AWAY</text>
            <text x={-150} y={44} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={64} fill={won ? GOLD : "#f2f2f2"}>{won ? 100 : 97}</text>
            <text x={150} y={44} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={64} fill="#f2f2f2">99</text>
            <text x={0} y={30} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={54} fill={RED}>{t < LAST + REL_P ? "0.1" : "0.0"}</text>
          </g>
        </g>}
        {/* the court floor */}
        <rect x={-400} y={1384} width={1880} height={700} fill={lit > 0.5 ? "#3a3632" : "#141416"} />
        <rect x={-400} y={1384} width={1880} height={700} fill="#3a3632" opacity={lit} />
        <path d={`M${-400} 1498 L1480 1498`} stroke="#d8d8dc" strokeWidth={4} opacity={0.25 + 0.5 * lit} />
        <path d={`M${RIM[0] - 330} 1384 Q${RIM[0] - 360} 1440 ${RIM[0] - 300} 1520`} fill="none" stroke="#d8d8dc" strokeWidth={4} opacity={0.2 + 0.5 * lit} />
        {/* the lone caged lamp (the dark) */}
        {dark > 0 && <g opacity={dark}>
          <line x1={520} y1={420} x2={520} y2={760} stroke="#2a2a30" strokeWidth={5} />
          <path d="M490 760 L550 760 L540 790 L500 790 Z" fill="#3a3a42" stroke={INK} strokeWidth={2} />
          <ellipse cx={520} cy={792} rx={16} ry={5} fill="#fff3c8" />
          <path d="M500 792 L540 792 L800 1460 L220 1460 Z" fill="url(#sg-bulbcone)" />
          <Glow at={[520, 800]} r={160} color="#ffd9a0" a={0.45} />
          <ellipse cx={500} cy={1452} rx={330} ry={46} fill="#ffd9a0" opacity={0.08} />
        </g>}
        {/* hoop: pole, arm, backboard, rim, net */}
        <rect x={1006} y={760} width={22} height={GC - 760} fill="#3a3a42" stroke={INK} strokeWidth={3} />
        <rect x={BOARD + 6} y={830} width={92} height={14} fill="#3a3a42" stroke={INK} strokeWidth={3} />
        <rect x={BOARD} y={790} width={12} height={184} fill="#d8d8dc" stroke={INK} strokeWidth={3} />
        {[-RR, -RR * 0.5, 0, RR * 0.5, RR].map((dx, k) => <line key={k} x1={RIM[0] + dx} y1={RIM[1] + 2} x2={RIM[0] + dx * 0.55 + (k - 2) * 0} y2={RIM[1] + net(62)} stroke="#e8e8ec" strokeWidth={2.5} opacity={0.85} />)}
        {[22, 44].map((yy) => <line key={yy} x1={RIM[0] - RR * (1 - yy / 140)} y1={RIM[1] + net(yy)} x2={RIM[0] + RR * (1 - yy / 140)} y2={RIM[1] + net(yy)} stroke="#e8e8ec" strokeWidth={2} opacity={0.7} />)}
        {/* ball cart */}
        <g>
          <rect x={CART[0] - 56} y={GC - 120} width={112} height={8} fill="#5a5a62" stroke={INK} strokeWidth={2} />
          <rect x={CART[0] - 56} y={GC - 60} width={112} height={8} fill="#5a5a62" stroke={INK} strokeWidth={2} />
          {[-50, 50].map((dx) => <rect key={dx} x={CART[0] + dx - 4} y={GC - 124} width={8} height={116} fill="#5a5a62" stroke={INK} strokeWidth={2} />)}
          {[-27, 27].map((dx) => <Ball key={`u${dx}`} p={[CART[0] + dx, GC - 120 - BR + 2]} dim={0.25 * dark} />)}
          {[-27, 27].map((dx) => <Ball key={`l${dx}`} p={[CART[0] + dx, GC - 60 - BR + 2]} dim={0.25 * dark} />)}
          {[-36, 36].map((dx) => <circle key={dx} cx={CART[0] + dx} cy={GC - 4} r={7} fill="#2a2a30" stroke={INK} strokeWidth={2} />)}
        </g>
        {won && <Glow at={[j.head[0], j.head[1] + 60]} r={300} color={GOLD} a={0.3 * cheer} />}
        <Hero x={HX} y={GC + jy} s={S} look={BOLD} pose={pose} shadow={0.25} />
        <Sweat t={t} head={j.head} dir={-1} every={9} seed={8} s={0.8} />
        {inHands && <Ball p={handsBall(c, p)} spin={0} />}
        {fly && lit > 0 && <Glow at={fly.b} r={80} color="#ffffff" a={0.45 * lit} />}
        {fly && <Ball p={fly.b} spin={(p - REL_P) * -24} />}
        {prev && <Ball p={prev.b} spin={(p + 30 - REL_P) * -24} />}
        {/* the rim in front of the ball */}
        <path d={`M${RIM[0] - RR} ${RIM[1]} A${RR} 8 0 0 0 ${RIM[0] + RR} ${RIM[1]}`} fill="none" stroke="#d0603a" strokeWidth={6} />
        <path d={`M${RIM[0] - RR} ${RIM[1]} A${RR} 8 0 0 1 ${RIM[0] + RR} ${RIM[1]}`} fill="none" stroke="#a04a2c" strokeWidth={4} />
        {won && cheer < 1 && <Glow at={RIM} r={200} color={GOLD} a={0.6 * (1 - cheer)} />}
        <Tag x={j.head[0]} y={j.head[1] - 58} s="YOU" size={46} c={won ? GOLD : "#f2f2f2"} />
      </g>
      {bang > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#fffbe8" opacity={0.4 * bang} />}
      {t < CF && <Num x={70} y={560} s={`NIGHT ${nightAt(t)}`} c="#bdbdc4" size={50} anchor="start" />}
    </g>
  );
};
