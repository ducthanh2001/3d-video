// Scene 2 (sign) of "Your doubters are your future audience." (SCRIPT-doubters-audience.md v3, "Cảnh 2"). 152 f, flip at 76.
// "They said: YOU CAN'T." / "Now they hold the sign."
// 0-76   low angle at night: the four DOUBTERS hold a big wooden sign "YOU CAN'T" (red paint) up on two poles, laughing and
//        rocking it (red HA HA, red rings). YOU climbs the scaffold under the "'T" hand over hand, one rung per beat (0/19/38/57).
// 64-76  push-in on YOU: he grips the separate "'T" plank, two tugs (72, 74), SNAP on 76: the sign reads YOU CAN, letters go gold.
// 76-90  he throws the plank over his shoulder; it tumbles down and CRASHES at the doubters' feet on 90 (big shake + dust).
// 96-148 the floodlights bang on bank by bank (96/98/100/102), big pull-back (z 1 -> 0.42): the sign is a banner in the middle of
//        a packed night stand, the same four hold it up, jumping and cheering; YOU stands on the scaffold top in the gap the
//        'T left ("YOU CAN" + YOU), arms up. Gold rings; DOUBTERS -> AUDIENCE.
// Camera line: low-angle tilt-up 0-62 (ease-out) -> push-in on the 'T 62-73 -> follow the throw down 77-90 -> crash kick 90 ->
// pull-back reveal 96-148 (ease-in-out).
import React from "react";
import { V, clamp, ease, lerp, lerpV, track } from "../../kit/core";
import { BONE, Hero, HeroLook, POSES, Pose, mixPose } from "../../kit/hero";
import { Dust, Glow, Rays } from "../../kit/fx";
import { J, reach } from "../pressure/Frames3";
import { Bubble, Doubter, DOUBTER_S, DoubterKind, EMOTE, GOLD, GroupLabel, INK, Rings, YOU_LOOK, YouTag, cam, rnd, shake } from "./common";

const G = 1640; // the ledge (the doubters' stand row)
const H = BONE.thigh + BONE.shin - 6, AR = BONE.uArm + BONE.fArm;
const SNAP = 76, REL = 79, CRASH = 90, LIGHT = 96, CHEER = 102;
const BEATS = [0, 19, 38, 57];

// ---------------------------------------------------------------- the sign (board-local = world coords before its transform)
const C: V = [525, 865]; // rotation centre of the board
const POLE_X = [230, 640], POLE_TOP = 990, POLE_LEN = 500;
const BLK_C: V = [851, 876], PIVOT: V = [786, 772];
const PAINT = "#d42a22";

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixC = (a: string, b: string, u: number) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], clamp(u)))).join(",")})`; };
const rotAbout = (p: V, c: V, deg: number): V => {
  const a = (deg * Math.PI) / 180, dx = p[0] - c[0], dy = p[1] - c[1];
  return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a)];
};

// timing envelopes
const laughK = (t: number) => (0.65 + 0.35 * clamp(t / 70)) * (1 - ease.inOut(clamp((t - SNAP) / 6)));
const shockK = (t: number) => ease.inOut(clamp((t - SNAP) / 6)) * (1 - ease.inOut(clamp((t - CHEER) / 7)));
const flinchK = (t: number) => (t >= CRASH && t < CRASH + 12 ? Math.sin(Math.PI * clamp((t - CRASH) / 12)) : 0);
const cheerK = (t: number) => ease.inOut(clamp((t - CHEER) / 8));

/** how far pole p is lifted (px, up = +): the holders' pumping before the flip, a damped wobble after it, jumps + a hoist at the end */
const poleLift = (p: number, t: number) => {
  const A = (10 + 12 * clamp(t / 70)) * (1 - ease.out(clamp((t - SNAP) / 8)));
  const pump = A * Math.sin(0.5 * t + p * 2.2);
  const wob = t >= SNAP && t < SNAP + 24 ? 7 * Math.exp(-(t - SNAP) / 6) * Math.sin((t - SNAP) * 1.1 + p) : 0;
  const ck = cheerK(t), jump = ck * Math.abs(Math.sin(0.3 * (t - CHEER) + p * 1.2)) * 26;
  return { pump: pump + wob, jump, raise: 30 * ck, total: pump + wob + jump + 30 * ck };
};
const boardAt = (t: number) => {
  const l0 = poleLift(0, t).total, l1 = poleLift(1, t).total;
  const th = (l0 - l1) / (POLE_X[1] - POLE_X[0]);
  const dy = -l1 - (POLE_X[1] - C[0]) * th;
  const deg = (th * 180) / Math.PI;
  const bx = (p: V): V => { const q = rotAbout(p, C, deg); return [q[0], q[1] + dy]; };
  const dir: V = [-Math.sin(th), Math.cos(th)];
  return { deg, dy, bx, dir, tr: `translate(0 ${dy}) rotate(${deg} ${C[0]} ${C[1]})`, top: POLE_X.map((x) => bx([x, POLE_TOP])) };
};
type BoardS = ReturnType<typeof boardAt>;
/** point on pole p at world height y */
const onPole = (b: BoardS, p: number, y: number): V => { const a = b.top[p], k = (y - a[1]) / b.dir[1]; return [a[0] + b.dir[0] * k, y]; };

/** the "'T" plank: world centre + angle */
const tugRot = (t: number) => 5 * ease.out(clamp((t - 72) / 2)) + 6 * ease.out(clamp((t - 74) / 2));
const C79: V = [775, 960], LAND: V = [445, 1516], GRAV = 4.9, FLY = CRASH - REL;
const VEL: V = [(LAND[0] - C79[0]) / FLY, (LAND[1] - C79[1] - (GRAV * FLY * FLY) / 2) / FLY];
const blockAt = (t: number): { c: V; a: number; on: boolean } => {
  if (t < SNAP) {
    const b = boardAt(t), r = tugRot(t);
    return { c: b.bx(rotAbout(BLK_C, PIVOT, r)), a: b.deg - 1.5 + r, on: true };
  }
  if (t < REL) {
    const s = blockAt(SNAP - 0.001), u = ease.in(clamp((t - SNAP) / (REL - SNAP)));
    return { c: lerpV(s.c, C79, u), a: lerp(s.a, -24, u), on: false };
  }
  if (t < CRASH) {
    const d = t - REL;
    return { c: [C79[0] + VEL[0] * d, C79[1] + VEL[1] * d + (GRAV * d * d) / 2], a: -24 - (340 * d) / FLY, on: false };
  }
  const d = t - CRASH, hop = 16 * Math.sin(Math.PI * clamp(d / 7)), wob = 7 * Math.exp(-d / 4) * Math.sin(d * 1.3);
  return { c: [LAND[0], LAND[1] - hop], a: -4 + wob, on: false };
};
const blockPt = (bl: { c: V; a: number }, p: V): V => { const q = rotAbout(p, BLK_C, bl.a); return [q[0] - BLK_C[0] + bl.c[0], q[1] - BLK_C[1] + bl.c[1]]; };

// ---------------------------------------------------------------- drawings
const WOOD = "#5b4a3a", WOOD_D = "#2e251d", WOOD_L = "#7a6550";
const LETTER = '"Segoe UI Black", "Arial Black", "Segoe UI", Arial, sans-serif';
const Grain: React.FC<{ x0: number; x1: number; y: number; seed: number }> = ({ x0, x1, y, seed }) => (
  <g fill="none" stroke="#6f5b47" strokeWidth={2.5} opacity={0.7}>
    {[0, 1, 2].map((k) => { const yy = y + 16 + k * 22 + rnd(seed + k) * 8, w = (x1 - x0) / 3; return <path key={k} d={`M${x0 + 10} ${yy} Q${x0 + w} ${yy - 6} ${x0 + 1.6 * w} ${yy + 2} T${x1 - 10} ${yy - 3}`} />; })}
  </g>
);
const Board: React.FC<{ gold: number; snapped: boolean }> = ({ gold, snapped }) => {
  const col = mixC(PAINT, GOLD, gold);
  return (
    <g>
      <path d="M126 986 L774 986 L766 1008 L134 1008 Z" fill="#2b221a" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <rect x={120} y={740} width={660} height={250} rx={6} fill={WOOD} stroke={INK} strokeWidth={6} />
      {[740, 823, 906].map((y, k) => <g key={y}>{k > 0 && <line x1={124} y1={y} x2={776} y2={y} stroke={WOOD_D} strokeWidth={5} />}<line x1={128} y1={y + 6} x2={772} y2={y + 6} stroke={WOOD_L} strokeWidth={3} opacity={0.6} /><Grain x0={120} x1={780} y={y} seed={k * 7} /></g>)}
      {POLE_X.flatMap((x) => [770, 850, 935].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r={5} fill="#a2a2a8" stroke={INK} strokeWidth={2} />))}
      {/* drips under the paint */}
      {[[196, 22], [318, 34], [452, 16], [586, 28], [700, 20]].map(([x, l], k) => <path key={k} d={`M${x - 5} 924 L${x - 4} ${924 + l} Q${x} ${932 + l} ${x + 4} ${924 + l} L${x + 5} 924 Z`} fill={col} />)}
      {gold > 0 && <Glow at={[450, 868]} r={420} color={GOLD} a={0.5 * gold} />}
      <text x={450} y={930} textAnchor="middle" fontFamily={LETTER} fontWeight={900} fontSize={160} textLength={590} lengthAdjust="spacingAndGlyphs"
        fill={col} stroke="#160505" strokeWidth={7} paintOrder="stroke" strokeLinejoin="round">YOU CAN</text>
      {snapped && <g>{/* the torn edge: bent nails and splinters where the 'T was */}
        {[772, 980].map((y) => <path key={y} d={`M776 ${y} l14 -3 l6 -9`} fill="none" stroke="#b4b4ba" strokeWidth={4} strokeLinecap="round" />)}
        <path d="M780 760 l10 14 l-8 10 l9 16 M780 940 l9 10 l-6 12 l8 12" fill="none" stroke={WOOD_L} strokeWidth={4} strokeLinecap="round" />
      </g>}
    </g>
  );
};
/** the separate "'T" plank, drawn around BLK_C */
const Block: React.FC<{ bl: { c: V; a: number }; crack: number }> = ({ bl, crack }) => (
  <g transform={`translate(${bl.c[0] - BLK_C[0]} ${bl.c[1] - BLK_C[1]}) rotate(${bl.a} ${BLK_C[0]} ${BLK_C[1]})`}>
    <path d="M776 996 L926 996 L920 1016 L782 1016 Z" fill="#2b221a" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <rect x={772} y={752} width={158} height={248} rx={5} fill="#665240" stroke={INK} strokeWidth={6} />
    <line x1={776} y1={876} x2={926} y2={876} stroke={WOOD_D} strokeWidth={5} />
    <Grain x0={772} x1={930} y={752} seed={41} /><Grain x0={772} x1={930} y={876} seed={47} />
    {[772, 980].map((y) => <circle key={y} cx={786} cy={y} r={5} fill="#a2a2a8" stroke={INK} strokeWidth={2} />)}
    <path d="M806 924 L807 948 Q811 956 815 948 L816 924 Z" fill={PAINT} />
    <text x={851} y={930} textAnchor="middle" fontFamily={LETTER} fontWeight={900} fontSize={160} textLength={116} lengthAdjust="spacingAndGlyphs"
      fill={PAINT} stroke="#160505" strokeWidth={7} paintOrder="stroke" strokeLinejoin="round">'T</text>
    {crack > 0 && <path d={`M851 752 L838 ${lerp(752, 812, crack)} L866 ${lerp(752, 860, crack)} L842 ${lerp(752, 930, crack)} L860 ${lerp(752, 1000, crack)}`} fill="none" stroke="#0b0b0d" strokeWidth={6} strokeLinejoin="round" />}
  </g>
);
const Pole: React.FC<{ top: V; dir: V }> = ({ top, dir }) => {
  const a: V = [top[0] - dir[0] * 220, top[1] - dir[1] * 220], b: V = [top[0] + dir[0] * POLE_LEN, top[1] + dir[1] * POLE_LEN];
  return (
    <g strokeLinecap="round">
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={30} />
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#4b3d30" strokeWidth={22} />
      <line x1={a[0] - 5} y1={a[1]} x2={b[0] - 5} y2={b[1]} stroke="#6a5644" strokeWidth={5} />
    </g>
  );
};
const RUNG = 88, rungY = (k: number) => G - RUNG * k;
const Scaffold: React.FC = React.memo(() => (
  <g>
    {[0, 1, 2, 3, 4, 5, 6].map((k) => <line key={`b${k}`} x1={k % 2 ? 958 : 872} y1={rungY(k)} x2={k % 2 ? 872 : 958} y2={rungY(k + 1)} stroke="#2a2119" strokeWidth={8} />)}
    {[866, 950].map((x) => <rect key={x} x={x} y={1018} width={14} height={G - 1018} fill="#4a3c2f" stroke={INK} strokeWidth={3} />)}
    {[1, 2, 3, 4, 5, 6].map((k) => <rect key={k} x={858} y={rungY(k) - 6} width={114} height={12} rx={3} fill="#5e4c3a" stroke={INK} strokeWidth={3} />)}
    <rect x={850} y={1012} width={130} height={18} rx={3} fill="#5e4c3a" stroke={INK} strokeWidth={3} />
    {[860, 944].map((x) => <rect key={`f${x}`} x={x} y={G - 8} width={26} height={8} fill="#3a3a40" stroke={INK} strokeWidth={2} />)}
  </g>
));

// ---------------------------------------------------------------- the stadium
const SHADES = ["#34343a", "#2c2c32", "#3a3a41", "#28282d"];
type FanT = { x: number; y: number; s: number; i: number; films: boolean };
const rowFans = (y: number, s: number, r: number): FanT[] => {
  const out: FanT[] = [], gap = 36 * s;
  for (let x = -980 + (r % 2) * gap * 0.5, k = 0; x < 2060; x += gap, k++) {
    const i = r * 100 + k;
    out.push({ x: x + (rnd(i * 1.7) - 0.5) * gap * 0.3, y: y + (rnd(i * 2.3) - 0.5) * 6, s: s * (0.92 + rnd(i * 3.1) * 0.14), i, films: rnd(i * 5.3) > 0.72 });
  }
  return out;
};
const BACK = Array.from({ length: 7 }, (_, k) => { const r = k + 1, y = G - 170 * r, s = 1.8 * (1 - 0.045 * r); return { y, fans: rowFans(y, s, r) }; }).reverse();
const FRONT = Array.from({ length: 8 }, (_, k) => { const y = G + 330 + 170 * k, s = 1.8 * (1 + 0.035 * (k + 1)); return { y, fans: rowFans(y, s, 20 + k) }; });
/** one supporter, head-and-shoulders over the row in front; arms up and bouncing when cheering, some filming with a lit phone */
const Fan: React.FC<{ f: FanT; t: number; cheer: number }> = ({ f, t, cheer }) => {
  const { x, y, s, i, films } = f, shade = SHADES[i % 4];
  const up = clamp(cheer * 1.6 - rnd(i) * 0.6), bob = up > 0 ? Math.abs(Math.sin(t * 0.42 + i * 0.7)) * 10 * s * up : 0;
  const yy = y - bob, shY = yy - 64 * s;
  const arms = up > 0.03 || (films && cheer > 0);
  const hand = (k: number): V => (films && k === 1 && cheer > 0 ? [x + 8 * s, yy - 118 * s] : [x + (k ? 1 : -1) * (16 + 12 * up) * s + Math.sin(t * 0.3 + i * 1.7) * 10 * s * up, lerp(yy - 26 * s, yy - 126 * s, up)]);
  const sh = (k: number): V => [x + (k ? 15 : -15) * s, shY + 8 * s];
  const flash = films && cheer > 0.5 && rnd(i * 7.7 + Math.floor(t / 3)) > 0.86;
  return (
    <g>
      {arms && [0, 1].map((k) => <line key={k} x1={sh(k)[0]} y1={sh(k)[1]} x2={hand(k)[0]} y2={hand(k)[1]} stroke={INK} strokeWidth={10 * s} strokeLinecap="round" />)}
      {arms && [0, 1].map((k) => <line key={`a${k}`} x1={sh(k)[0]} y1={sh(k)[1]} x2={hand(k)[0]} y2={hand(k)[1]} stroke={shade} strokeWidth={6 * s} strokeLinecap="round" />)}
      <path d={`M${x - 27 * s} ${y} L${x - 24 * s} ${shY + 10 * s} Q${x} ${shY - 8 * s} ${x + 24 * s} ${shY + 10 * s} L${x + 27 * s} ${y} Z`} fill={shade} stroke={INK} strokeWidth={2.5} />
      <circle cx={x} cy={yy - 86 * s} r={15 * s} fill={shade} stroke={INK} strokeWidth={2.5} />
      {films && cheer > 0 && <g><rect x={hand(1)[0] - 6 * s} y={hand(1)[1] - 12 * s} width={12 * s} height={20 * s} rx={2} fill="#dfe9f5" stroke={INK} strokeWidth={1.5} />
        {flash && <circle cx={hand(1)[0]} cy={hand(1)[1] - 4 * s} r={7 * s} fill="#fff" opacity={0.9} />}</g>}
    </g>
  );
};
const Riser: React.FC<{ y: number; h: number; lit: number }> = ({ y, h, lit }) => (
  <g>
    <rect x={-1000} y={y - 30} width={3100} height={h + 30} fill={mixC("#0d0d10", "#1d1d23", lit)} />
    <rect x={-1000} y={y - 30} width={3100} height={6} fill={mixC("#1a1a1f", "#3c3c45", lit)} />
  </g>
);
const NEIGH = [-860, -720, -580, -440, -300, -160, 10, 1070, 1210, 1350, 1490, 1630, 1770, 1910];
const NEIGH_LOOK: HeroLook = { width: 1.85, head: 1.18, glow: 0, body: "#404047", far: "#2e2e33" };
const BANKS = [-430, 170, 890, 1490];

// ---------------------------------------------------------------- the doubters
const DS = 0.74;
const DB: { kind: DoubterKind; x: number; flip: boolean; pole: number; both: boolean }[] = [
  { kind: 0, x: 152, flip: false, pole: 0, both: true }, // CAP: both hands on the left pole, pumping it
  { kind: 1, x: 336, flip: true, pole: 0, both: false }, // PONY: one hand on the pole, doubled over, slapping her knee
  { kind: 3, x: 552, flip: false, pole: 1, both: false }, // BEANIE: one hand on the pole, pointing up at YOU
  { kind: 2, x: 724, flip: true, pole: 1, both: true }, // STOCKY: both hands on the right pole, pumping it
];
const W_ = 0.8; // laugh speed (rad / frame)
const doubterAt = (i: number, t: number, b: BoardS, youHip: V) => {
  const d = DB[i], s = DS * DOUBTER_S[d.kind], ph = i * 1.3, L = laughK(t), lift = poleLift(d.pole, t);
  const sw = Math.sin(W_ * t + ph), sw2 = Math.sin(W_ * t + ph + 0.7);
  const rootY = G - lift.jump;
  // ---- laugh key (the free hand differs per person)
  let laugh: Pose;
  if (d.kind === 1) laugh = { hip: [-8, -H + 30], lean: 30 + 12 * sw * L, head: 16 + 10 * sw2 * L, hN: [0, 0], hF: [34, 100 + 12 * Math.max(0, Math.sin(2 * W_ * t))], fN: [40, 0], fF: [-36, 0], elbow: 1 };
  else if (d.kind === 3) {
    const sh = J(d.x, rootY, { hip: [0, -H + 8], lean: -12, head: -30, hN: [0, 0], hF: [0, 0], fN: [36, 0], fF: [-34, 0] }, d.flip, s).sh;
    const dx = youHip[0] - sh[0], dy = youHip[1] - sh[1], n = Math.hypot(dx, dy) || 1, jab = 128 + 10 * Math.sin(2 * W_ * t);
    laugh = { hip: [0, -H + 8], lean: -12 + 7 * sw * L, head: -30 + 10 * sw2 * L, hN: [0, 0], hF: [(dx / n) * jab, (dy / n) * jab], fN: [36, 0], fF: [-34, 0], elbow: -1 };
  } else laugh = { hip: [0, -H + 12], lean: -8 + 9 * sw * L, head: -22 + 14 * sw2 * L, hN: [0, 0], hF: [0, 0], fN: [36, 0], fF: [-34, 0], elbow: 1 };
  const pumpBody = (lift.pump * 0.35) / s;
  laugh = { ...laugh, hip: [laugh.hip[0], laugh.hip[1] - (d.both ? pumpBody : 0)] };
  const shock: Pose = { hip: [0, -H + 6], lean: -8, head: -40, hN: [0, 0], hF: d.both ? [0, 0] : [6, -66], fN: [34, 0], fF: [-32, 0], elbow: -1 };
  const flinch: Pose = { hip: [-16, -H + 40], lean: 22, head: 26, hN: [0, 0], hF: d.both ? [0, 0] : [62, -34], fN: [40, 0], fF: [-40, 0], elbow: 1 };
  const beat = Math.max(0, Math.sin(0.3 * (t - CHEER) + d.pole * 1.2 + 0.6));
  const cheer: Pose = { hip: [0, -H + 4], lean: -8, head: -26, hN: [0, 0], hF: [24 + 10 * beat, -AR + 14 - 8 * beat], fN: [26, -10 * Math.min(1, lift.jump / 10)], fF: [-26, -6 * Math.min(1, lift.jump / 10)], elbow: 1 };
  let p = mixPose(laugh, shock, shockK(t));
  p = mixPose(p, flinch, flinchK(t) * (i === 1 || i === 2 ? 1 : 0.6));
  p = mixPose(p, cheer, cheerK(t));
  // ---- hands on the pole: they ride with the pole (the pump / the hoist), at heights set from the body's rest shoulder
  const sh0 = J(d.x, G, { ...p, hip: [p.hip[0], -H + 8] }, d.flip, s).sh;
  const at = (o: number) => sh0[1] + o - (lift.total - lift.jump);
  const tN = onPole(b, d.pole, at(d.both ? -42 : -14) - lift.jump);
  const tF = onPole(b, d.pole, at(30) - lift.jump);
  const r = reach(p, d.x, rootY, tN, tF, d.flip, s);
  const wF = d.both ? 1 - cheerK(t) : 0;
  const pose: Pose = { ...p, hN: r.hN, hF: lerpV(p.hF, r.hF, wF) };
  return { d, s, rootY, pose, j: J(d.x, rootY, pose, d.flip, s) };
};

// ---------------------------------------------------------------- YOU
const YX = 846, SY = 0.72;
type Move = [number, number, number, number]; // t0, t1, from rung, to rung
const sched = (t: number, moves: Move[], r0: number) => {
  let r = r0;
  for (const [a, b, f, to] of moves) {
    if (t >= b) r = to;
    else if (t >= a) { const u = ease.inOut((t - a) / (b - a)); return { y: lerp(rungY(f), rungY(to), u), u }; }
  }
  return { y: rungY(r), u: -1 };
};
const FOOT_A: Move[] = [[4, 11, 0, 2], [42, 49, 2, 4]], FOOT_B: Move[] = [[23, 30, 1, 3], [61, 68, 3, 5]];
const HAND_N: Move[] = [[30, 36, 3, 5]], HAND_F: Move[] = [[11, 17, 2, 4], [49, 55, 4, 6]];
const toL = (root: V, p: V): V => [(p[0] - root[0]) / SY, (p[1] - root[1]) / SY];
const climbBase = (t: number): Pose => {
  let eff = 0, dip = 0;
  for (const b of BEATS) { eff = Math.max(eff, Math.sin(Math.PI * clamp((t - b - 3) / 7))); dip = Math.max(dip, Math.sin(Math.PI * clamp((t - b) / 4))); }
  return { hip: [-26, -166 + 10 * dip], lean: 8 + 8 * eff, head: lerp(-32, -14, eff), hN: [0, 0], hF: [0, 0], fN: [0, 0], fF: [0, 0], elbow: 1 };
};
const youAt = (t: number): { root: V; pose: Pose } => {
  const handX = [906, 934];
  if (t < 66) {
    let f = 0;
    for (const b of BEATS) f += ease.inOut(clamp((t - b - 3) / 7));
    const root: V = [YX, G - RUNG * f];
    const fa = sched(t, FOOT_A, 0), fb = sched(t, FOOT_B, 1), hn = sched(t, HAND_N, 3), hf = sched(t, HAND_F, 2);
    const arcX = (u: number) => (u < 0 ? 0 : -30 * Math.sin(Math.PI * u));
    const base = climbBase(t);
    const pose = reach({ ...base, fN: toL(root, [884 + arcX(fa.u), fa.y]), fF: toL(root, [894 + arcX(fb.u), fb.y]) }, root[0], root[1], [handX[0] + arcX(hn.u), hn.y - 4], [handX[1] + arcX(hf.u), hf.y - 4], false, SY);
    return { root, pose };
  }
  if (t < LIGHT + 2) {
    const root: V = [YX, rungY(4)];
    const feet = { fN: toL(root, [884, rungY(4)]), fF: toL(root, [894, rungY(5)]) };
    const hang = ease.inOut(clamp((t - 64) / 6));
    const tug = (t >= 72 && t < 74 ? Math.sin((Math.PI * (t - 72)) / 2) : 0) + (t >= 74 && t < 77 ? 1.4 * Math.sin((Math.PI * (t - 74)) / 3) : 0);
    const thr = ease.inOut(clamp((t - SNAP) / 3)), rec = ease.out(clamp((t - REL) / 7));
    const look = ease.inOut(clamp((t - 82) / 6)) * (1 - ease.inOut(clamp((t - LIGHT) / 6)));
    let p: Pose = mixPose(climbBase(66), { hip: [-36, -150], lean: -12, head: -30, hN: [0, 0], hF: [0, 0], fN: [0, 0], fF: [0, 0], elbow: 1 }, hang);
    p = { ...p, lean: p.lean - 8 * tug, hip: [p.hip[0], p.hip[1] + 10 * tug] };
    p = mixPose(p, { ...p, lean: -24, head: -6, hip: [-40, -146] }, thr * (1 - rec));
    p = mixPose(p, { ...climbBase(66), head: lerp(-20, 26, look) }, rec);
    p = { ...p, ...feet };
    const bl = blockAt(Math.min(t, REL));
    const gN = blockPt(bl, [828, 996]), gF = blockPt(bl, [872, 996]);
    const rungN: V = [handX[0], rungY(5) - 4], rungF: V = [handX[1], rungY(6) - 4];
    const toBlkN = ease.inOut(clamp((t - 67) / 4)), toBlkF = ease.inOut(clamp((t - 68) / 4));
    let hN = lerpV(rungN, gN, toBlkN), hF = lerpV(rungF, gF, toBlkF);
    if (t >= REL) { hN = lerpV(gN, [handX[0], rungY(6) - 4], rec); hF = lerpV(gF, [handX[1], rungY(7) - 4], rec); }
    return { root, pose: reach(p, root[0], root[1], hN, hF, false, SY) };
  }
  // up onto the scaffold top (into the gap the 'T left), stand, arms up
  const m1 = ease.inOut(clamp((t - 98) / 9)), m2 = ease.inOut(clamp((t - 108) / 9)), up = ease.inOut(clamp((t - 117) / 6)), wide = ease.inOut(clamp((t - 121) / 6));
  const root = lerpV(lerpV([YX, rungY(4)], [848, 1160], m1), [906, 1018], m2);
  const climbP: Pose = { ...climbBase(110), fN: toL(root, [884, lerp(rungY(4), rungY(6), m1)]), fF: toL(root, [894, rungY(5)]) };
  const crouch: Pose = { ...POSES.crouch(), head: -20 };
  let p = mixPose(climbP, crouch, m2);
  if (t < 118) p = reach(p, root[0], root[1], [lerp(900, 930, m2), 1010], [lerp(924, 950, m2), 1010], false, SY);
  const k = t - 127, beat = k > 0 ? Math.abs(Math.sin(k * 0.3)) : 0;
  const cheer: Pose = mixPose(EMOTE.armsWide(), { ...EMOTE.fistPump(), hF: [-60, -AR + 26] }, beat * 0.6);
  p = mixPose(p, EMOTE.resolve(), up);
  p = mixPose(p, { ...cheer, hip: [0, -H - beat * 10] }, wide);
  return { root, pose: p };
};

// ---------------------------------------------------------------- camera
const camAt = (t: number) => {
  const z = track(t, [{ f: 0, v: 1 }, { f: 62, v: 1.1, e: "out" }, { f: 73, v: 1.45 }, { f: 77, v: 1.45 }, { f: CRASH, v: 1.0 }, { f: LIGHT, v: 1.0 }, { f: 148, v: 0.47 }]);
  const fx = track(t, [{ f: 0, v: 560 }, { f: 62, v: 610, e: "out" }, { f: 73, v: 790 }, { f: 77, v: 790 }, { f: CRASH, v: 540 }, { f: LIGHT, v: 540 }, { f: 148, v: 540 }]);
  const fy = track(t, [{ f: 0, v: 1230 }, { f: 62, v: 1170, e: "out" }, { f: 73, v: 1080 }, { f: 77, v: 1080 }, { f: CRASH, v: 1250 }, { f: LIGHT, v: 1250 }, { f: 148, v: 1215 }]);
  const sk = [...BEATS.map((x) => shake(t, x, 4, 8)), shake(t, 72, 5, 6), shake(t, 74, 7, 6), shake(t, SNAP, 14, 10), shake(t, CRASH, 38, 20), ...[0, 1, 2, 3].map((k) => shake(t, LIGHT + 2 * k, 7, 6))];
  const s: V = [sk.reduce((a, v) => a + v[0], 0), sk.reduce((a, v) => a + v[1], 0)];
  return { z, fx, fy, s, scr: (p: V): V => [540 + z * (p[0] - fx) + s[0], 1150 + z * (p[1] - fy) + s[1]] };
};

const pulse = (t: number, cues: number[]) => 1 + 0.14 * Math.max(0, ...cues.map((x) => (t >= x && t < x + 8 ? Math.sin(((t - x) / 8) * Math.PI) : 0)));

// ---------------------------------------------------------------- scene
export const Scene2: React.FC<{ t: number }> = ({ t }) => {
  const cm = camAt(t), b = boardAt(t), bl = blockAt(t);
  const gold = ease.out(clamp((t - SNAP) / 5)), snapped = t >= SNAP;
  const lit = ease.out(clamp((t - LIGHT) / 10)), crowd = ease.out(clamp((t - CHEER + 2) / 10));
  const banks = BANKS.map((_, k) => clamp((t - LIGHT - 2 * k) / 1.5));
  const bang = banks.reduce((m, v, k) => Math.max(m, v > 0 ? Math.max(0, 1 - (t - LIGHT - 2 * k) / 5) : 0), 0);
  const you = youAt(t), yj = J(you.root[0], you.root[1], you.pose, false, SY);
  const ds = DB.map((_, i) => doubterAt(i, t, b, yj.hip));
  const fanOp = 0.06 + 0.94 * lit;
  const crack = clamp((t - CRASH) / 3);
  // labels (screen space)
  const gl = cm.scr([445, G + 62]);
  const ytK = ease.inOut(clamp((t - 108) / 10));
  const ytP = lerpV(cm.scr([1012, yj.head[1] + 16]), cm.scr([yj.head[0], yj.head[1] - 64]), ytK);
  const out = 1 - ease.in(clamp((t - SNAP) / 5));
  const kA = ease.back(clamp(t / 6)) * pulse(t, [0, 38]) * out, kB = ease.back(clamp((t - 12) / 6)) * pulse(t, [19, 57]) * out;
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#060608" />
      <defs>
        <radialGradient id="db2-focus" gradientUnits="userSpaceOnUse" cx={540} cy={1250} r={1500}>
          <stop offset="0" stopColor="#000" stopOpacity={0} /><stop offset="0.4" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.62} />
        </radialGradient>
        <linearGradient id="db2-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6dc" stopOpacity={0.2} /><stop offset="1" stopColor="#fff6dc" stopOpacity={0.05} /></linearGradient>
      </defs>
      <g transform={`translate(${cm.s[0]} ${cm.s[1]})`}>
        <g transform={cam(cm.z, cm.fx, cm.fy)}>
          {/* night + the stand's back wall and roof */}
          <rect x={-1200} y={-1400} width={3500} height={1650} fill="#050507" />
          <rect x={-1200} y={250} width={3500} height={G - 250} fill={mixC("#09090b", "#16161b", lit)} />
          <rect x={-1200} y={186} width={3500} height={64} fill="#111115" stroke={INK} strokeWidth={4} />
          {BANKS.map((x, k) => banks[k] > 0 && <g key={x}>
            <path d={`M${x - 90} 240 L${x + 90} 240 L${x + 620} 3200 L${x - 620} 3200 Z`} fill="#fff6d8" opacity={0.035 * banks[k]} />
            <rect x={x - 100} y={196} width={200} height={50} rx={5} fill="#24242a" stroke={INK} strokeWidth={3} />
            {[0, 1, 2, 3].map((q) => <rect key={q} x={x - 90 + q * 46} y={203} width={38} height={36} rx={3} fill="#fffbe8" opacity={banks[k]} />)}
            <Glow at={[x, 222]} r={330} color="#fff6d8" a={0.45 * banks[k]} />
          </g>)}
          {/* rows behind the doubters */}
          <g opacity={fanOp}>
            {BACK.map((row, k) => <g key={k}>{row.fans.map((f) => <Fan key={f.i} f={f} t={t} cheer={crowd} />)}<Riser y={row.y} h={170} lit={lit} /></g>)}
          </g>
          {/* the doubters' row: neighbours */}
          <g opacity={fanOp}>
            {NEIGH.map((x, k) => {
              const c = clamp(crowd * 1.5 - rnd(k * 9) * 0.5);
              const pose = mixPose(POSES.idle(t + k * 13), POSES.celebrate(t * 1.1 + k * 5), c);
              return <Hero key={x} x={x} y={G} s={0.7} pose={pose} look={NEIGH_LOOK} flip={x > 500} shadow={0} />;
            })}
          </g>
          {/* cold light on the sign from below (the night) */}
          <Glow at={[520, 900]} r={620} color="#c8d4ff" a={0.12 * (1 - lit)} />
          {t >= SNAP && t < SNAP + 30 && <Rays f={t} at={b.bx([450, 868])} n={14} len={900} a={0.55 * (1 - clamp((t - SNAP) / 30))} color="#ffd98a" width={5} />}
          {lit > 0 && <g opacity={lit}>
            <path d="M380 240 L660 240 L1060 1660 L-20 1660 Z" fill="url(#db2-cone)" />
            <Glow at={[520, 1250]} r={640} color="#fff3d6" a={0.22} />
          </g>}
          {/* the banner's shadow on the rows behind it: keeps the four holders readable against the crowd */}
          {lit > 0 && <path d="M110 1000 L790 1000 L860 1640 L60 1640 Z" fill="#000" opacity={0.5 * lit} />}
          {/* poles, board, the 'T plank while it is nailed on */}
          {b.top.map((tp, p) => <Pole key={p} top={tp} dir={b.dir} />)}
          <g transform={b.tr}><Board gold={gold} snapped={snapped} /></g>
          {bl.on && <Block bl={bl} crack={0} />}
          <Scaffold />
          {/* the ledge they stand on */}
          <rect x={-1200} y={G} width={3500} height={74} fill={mixC("#141418", "#26262d", lit)} />
          <rect x={-1200} y={G} width={3500} height={5} fill={mixC("#2e2e35", "#55555e", lit)} />
          <rect x={-1200} y={G + 74} width={3500} height={256} fill="#050507" />
          {/* the plank in flight / on the floor: behind the doubters' legs */}
          {!bl.on && <Block bl={bl} crack={crack} />}
          {t >= CRASH && t < CRASH + 34 && <g><Dust f={t} f0={CRASH} at={[LAND[0], G - 6]} n={18} seed={5} /><Dust f={t} f0={CRASH + 1} at={[LAND[0] - 60, G - 4]} n={10} seed={8} /><Dust f={t} f0={CRASH + 1} at={[LAND[0] + 60, G - 4]} n={10} seed={9} /></g>}
          {t >= CRASH && t < CRASH + 22 && Array.from({ length: 10 }, (_, k) => {
            const d = t - CRASH, a = (rnd(k * 3.3) - 0.5) * 2.6, v = 8 + rnd(k * 1.9) * 10;
            const x = LAND[0] + Math.sin(a) * v * d, y = Math.min(G - 3, G - 10 - Math.cos(a) * v * d + 0.9 * d * d);
            return <rect key={k} x={x - 7} y={y - 2} width={14} height={4} fill="#7a6550" stroke={INK} strokeWidth={1.5} transform={`rotate(${d * 30 + k * 40} ${x} ${y})`} opacity={1 - d / 22} />;
          })}
          {t >= CRASH && t < CRASH + 14 && <ellipse cx={LAND[0]} cy={G} rx={lerp(60, 330, ease.out((t - CRASH) / 14))} ry={lerp(10, 40, ease.out((t - CRASH) / 14))} fill="none" stroke="#e8e8ec" strokeWidth={6} opacity={1 - (t - CRASH) / 14} />}
          {/* the four doubters */}
          {ds.map((x) => <Doubter key={x.d.kind} kind={x.d.kind} x={x.d.x} y={x.rootY} pose={x.pose} s={DS} flip={x.d.flip} shadow={0.3} />)}
          {/* YOU */}
          {gold > 0 && <Glow at={[yj.head[0], yj.head[1] + 40]} r={260} color={GOLD} a={0.35 * gold} />}
          <Hero x={you.root[0]} y={you.root[1]} s={SY} pose={you.pose} look={YOU_LOOK} shadow={0} />
          {/* mocking: HA HA + red rings (before the flip) */}
          {t < SNAP + 5 && <g>
            {BEATS.map((x, k) => <Rings key={x} t={t} t0={x} at={ds[k % 2 ? 2 : 1].j.head} n={2} r1={170} dur={18} />)}
            {kA > 0.01 && <Bubble x={262} y={1180} s="HA HA" tail={[ds[1].j.head[0] + 6, ds[1].j.head[1] - 40]} red k={kA} />}
            {kB > 0.01 && <Bubble x={470} y={1150} s="HA HA!" tail={[ds[2].j.head[0] - 10, ds[2].j.head[1] - 40]} red k={kB} />}
          </g>}
          {/* gold: the flip, then applause */}
          <Rings t={t} t0={SNAP} at={b.bx([450, 868])} gold n={3} r1={560} dur={24} w={10} />
          {[CHEER + 4, CHEER + 23, CHEER + 42].map((x) => <Rings key={x} t={t} t0={x} at={b.bx([520, 880])} gold n={3} r1={1100} dur={26} w={16} squash={0.8} />)}
          {/* rows in front (below the aisle) */}
          <g opacity={fanOp}>
            {FRONT.map((row, k) => <g key={k}>{k > 0 && <Riser y={FRONT[k - 1].y} h={170} lit={lit} />}{row.fans.map((f) => <Fan key={f.i} f={f} t={t} cheer={crowd} />)}</g>)}
          </g>
          {lit > 0 && <rect x={-1500} y={-600} width={4100} height={4400} fill="url(#db2-focus)" opacity={lit} />}
        </g>
      </g>
      <GroupLabel x={gl[0]} y={gl[1]} k={ease.inOut(clamp((t - 110) / 26))} size={46} />
      <YouTag x={ytP[0]} y={ytP[1]} gold={gold > 0.5} size={lerp(50, 44, ytK)} />
      {bang > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#fffbe8" opacity={0.32 * bang} />}
    </g>
  );
};
