// S2 MATCH vs OIL LAMP (150-270): one dark room at night. MOTIVATION (left) strikes a match at 158: a huge flare lights the
// whole room, it dies by ~190, he flicks his burnt fingers (red), strikes another and another; the time-lapse speeds up and
// the heap of burnt matches at his feet grows until he sits on it in the dark corner. DISCIPLINE (right) lights ONE small
// oil lamp at 171 and writes by it all night; the wall clock runs 9 PM -> 6 AM; dawn comes through the window at ~240.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { POSES, Pose, mixPose } from "../../kit/hero";
import { BEAT, COND, WHITE, decay, keyed, mix, sm } from "./tl";
import { FigS, LOOK_D, LOOK_M, Neon, Sweat, headW, jointW, kp, reach } from "./fig";
import { Label } from "./hud";

const FLOOR = 1480, S = 1.75;
const M_X = 262, D_X = 930;
const TABLE = { x0: 548, x1: 836, y: 1172 }, LAMP_X = 608, PAPER: V = [742, TABLE.y - 4];

// ---------------------------------------------------------------- the strikes (film frames) and each one's cycle length
const STR = [158, 204, 227, 240, 248, 254, 259];
const lenOf = (i: number) => (i < STR.length - 1 ? STR[i + 1] - STR[i] : 18);
const kOf = (i: number) => clamp(lenOf(i) / 46, 0.2, 1);
const cycleOf = (t: number) => { let i = 0; for (let j = 1; j < STR.length; j++) if (t >= STR[j] - 8 * kOf(j)) i = j; return i; };
/** phase times of one cycle at full length (46 f): strike 0, raised 3-12, burns 12-31, flick 31-37, drop 33 */
const flameOf = (t: number) => {
  // returns {i, c (cycle-relative frames, compressed), size 0..1, flare 0..1}
  let flare = 0, size = 0, best = -1, bc = 0;
  for (let i = 0; i < STR.length; i++) {
    const k = clamp(lenOf(i) / 46, 0.2, 1), c = (t - STR[i]) / k;
    if (c < 0 || c > 40) continue;
    const sz = c < 2 ? c / 2 : c < 31 ? lerp(1, 0.25, ease.in((c - 2) / 29)) : 0;
    const fl = c < 2 ? c / 2 : c < 31 ? 0.18 + 0.82 * Math.exp(-(c - 2) / 5) : 0;
    if (fl > flare) { flare = fl; size = sz; best = i; bc = c; }
  }
  return { i: best, c: bc, size, flare };
};
export const s2Flare = (t: number) => (t < STR[0] ? 0 : flameOf(t).flare);

// ---------------------------------------------------------------- MOTIVATION
const H = 188;
const REST: Pose = { hip: [0, -H], lean: 4, head: 6, hN: [34, 72], hF: [46, 60], fN: [24, 0], fF: [-24, 0], elbow: 1 };
const PREP: Pose = { ...REST, hN: [58, 52], head: 12 };
const ST0: Pose = { ...REST, hN: [22, 50], lean: 8, head: 14 };
const ST1: Pose = { ...REST, hN: [110, 34], lean: 2, head: 4 };
const RAISE: Pose = { hip: [0, -H - 4], lean: -8, head: -24, hN: [50, -112], hF: [34, 70], fN: [26, 0], fF: [-26, 0], elbow: 1 };
const WATCH: Pose = { hip: [0, -H], lean: 2, head: 4, hN: [76, -26], hF: [40, 66], fN: [24, 0], fF: [-24, 0], elbow: 1 };
const FLICK = (t: number): Pose => ({ hip: [0, -H + 8], lean: 14, head: 22, hN: [58 + Math.sin(t * 2.4) * 22, 40 + Math.cos(t * 2.9) * 14], hF: [40, 70], fN: [26, 0], fF: [-24, 0], elbow: 1 });
const SLUMP = (t: number, seat: number): Pose => {
  const b = Math.sin(t * 0.3);
  return { hip: [0, -seat - 6], lean: 30, head: 40 + b * 2, hN: [64, 70], hF: [58, 78], fN: [86, 0], fF: [104, 0], elbow: 1 };
};
/** heap height (px) of burnt matches */
export const heapH = (t: number) => 22 * sm(192, 200, t) + 14 * sm(214, 222, t) + 112 * Math.pow(sm(226, 260, t), 0.85);
const HEAP_X = M_X + 70;

const mPoseAt = (t: number): { pose: Pose; burn: number } => {
  if (t < STR[0] - 8) return { pose: mixPose(REST, PREP, sm(150, 152, t)), burn: 0 };
  const sitK = sm(258, 266, t);
  const { i } = { i: cycleOf(t) };
  const k = clamp(lenOf(i) / 46, 0.2, 1), c = (t - STR[i]) / k;
  let p: Pose, burn = 0;
  if (c < -8) p = REST;
  else if (c < -3) p = mixPose(REST, PREP, ease.inOut((c + 8) / 5));
  else if (c < 0) p = mixPose(PREP, ST0, ease.inOut((c + 3) / 3));
  else if (c < 2) p = mixPose(ST0, ST1, ease.in(c / 2));
  else if (c < 9) p = mixPose(ST1, RAISE, ease.out((c - 2) / 7));
  else if (c < 20) p = RAISE;
  else if (c < 30) p = mixPose(RAISE, WATCH, ease.inOut((c - 20) / 8));
  else if (c < 31) p = WATCH;
  else if (c < 39) { p = mixPose(WATCH, FLICK(t), ease.out((c - 31) / 3)); burn = 1; }
  else { p = mixPose(FLICK(t), REST, ease.inOut(clamp((c - 39) / 6))); burn = 1 - clamp((c - 39) / 10); }
  if (i === 0 && c >= 31) burn = Math.max(burn, 1 - sm(200, 214, t));
  if (sitK > 0) p = mixPose(p, SLUMP(t, heapH(t) / S - 6), sitK);
  return { pose: p, burn };
};
const mFig = (t: number): FigS => {
  const sit = sm(258, 266, t);
  return { st: { x: M_X, y: FLOOR - heapH(t) * 0.8 * (1 - sit), s: S, face: 1 }, pose: kp(mPoseAt(t).pose) };
};

// ---------------------------------------------------------------- DISCIPLINE: sits, lights the lamp, writes all night
const SEAT = 116;
const D_BASE: Pose = { ...POSES.sit(SEAT), lean: 12, head: 22, elbow: 1, fN: [92, 0], fF: [112, 0] };
const dFig = (t: number): FigS => {
  const st = { x: D_X, y: FLOOR, s: S, face: -1 };
  const breathe = Math.sin(t * 0.12) * 1.2;
  let base: Pose = { ...D_BASE, lean: D_BASE.lean + breathe, head: D_BASE.head + Math.sin(t * 0.05) * 2 };
  // looking at the lamp while lighting it
  const lightK = sm(160, 166, t) * (1 - sm(178, 186, t));
  base = { ...base, head: lerp(base.head, 30, lightK) };
  const f0: FigS = { st, pose: kp(base) };
  // the writing hand: small loops over the paper; the lamp-lighting reach 162-180
  const w = t * 0.9;
  const pen: V = [PAPER[0] + 30 + Math.sin(w) * 14 + ((t * 2.2) % 40) - 20, PAPER[1] - 10 + Math.cos(w * 1.7) * 4];
  const wick: V = [LAMP_X + 4, TABLE.y - 70];
  const near: V = lightK > 0 ? [lerp(pen[0], wick[0] + 26, lightK), lerp(pen[1], wick[1] + 6, lightK)] : pen;
  const far: V = [PAPER[0] + 70, TABLE.y - 6];
  return reach(f0, near, far);
};
const LAMP_ON = BEAT.dLamp;

// ---------------------------------------------------------------- drawing
export const RoomDefs: React.FC = () => (
  <>
    <linearGradient id="s2-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#08090c" /><stop offset="100%" stopColor="#14151a" /></linearGradient>
    <radialGradient id="s2-warm" cx="0.5" cy="0.5" r="0.5"><stop offset="0%" stopColor="#ffe9bf" stopOpacity={0.55} /><stop offset="40%" stopColor="#ffd59a" stopOpacity={0.16} /><stop offset="100%" stopColor="#ffd59a" stopOpacity={0} /></radialGradient>
    <radialGradient id="s2-flare" cx="0.5" cy="0.5" r="0.5"><stop offset="0%" stopColor="#fff6e2" stopOpacity={0.9} /><stop offset="30%" stopColor="#ffe7bd" stopOpacity={0.35} /><stop offset="100%" stopColor="#ffe7bd" stopOpacity={0} /></radialGradient>
    <linearGradient id="s2-shaft" x1="1" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#e8eefc" stopOpacity={0.35} /><stop offset="100%" stopColor="#e8eefc" stopOpacity={0} /></linearGradient>
  </>
);
const flameD = (c: V, h: number, w: number, t: number) => {
  const sw = Math.sin(t * 1.7) * w * 0.25;
  return `M${c[0] - w} ${c[1]} Q${c[0] - w} ${c[1] - h * 0.55} ${c[0] + sw} ${c[1] - h} Q${c[0] + w} ${c[1] - h * 0.55} ${c[0] + w} ${c[1]} Q${c[0]} ${c[1] + w * 0.9} ${c[0] - w} ${c[1]} Z`;
};
const Flame: React.FC<{ at: V; size: number; t: number; big?: number }> = ({ at, size, t, big = 0 }) => {
  if (size <= 0.01) return null;
  const h = 34 * size + 60 * big, w = 10 * size + 14 * big;
  return (
    <g>
      <circle cx={at[0]} cy={at[1] - h * 0.4} r={h * 1.2} fill="#ffe2a8" opacity={0.35 * size} filter="url(#st-b16)" />
      <path d={flameD(at, h, w, t)} fill="#ffd27a" opacity={0.95} />
      <path d={flameD([at[0], at[1] - 1], h * 0.6, w * 0.55, t + 1)} fill="#fffaf0" />
    </g>
  );
};
const hourAt = (t: number) => 9 + 9 * Math.pow(clamp((t - 150) / 112), 1.7);
const hourLabel = (h: number) => { const H24 = (21 + Math.floor(h + 1e-6) - 9) % 24, h12 = ((H24 + 11) % 12) + 1; return `${h12} ${H24 >= 12 ? "PM" : "AM"}`; };

const Room: React.FC<{ t: number; light: number; dawn: number }> = ({ t, light, dawn }) => {
  const out: React.ReactNode[] = [];
  const amb = 0.12 + 0.88 * light;
  const wallC = mix("#0b0c10", "#5c5648", light * 0.9);
  out.push(<rect key="w" x={-300} y={-300} width={1680} height={FLOOR + 300} fill="url(#s2-wall)" />);
  out.push(<rect key="wl" x={-300} y={-300} width={1680} height={FLOOR + 300} fill={wallC} opacity={0.6 * light} />);
  // wallpaper stripes + the corner
  for (let k = 0; k < 14; k++) out.push(<rect key={`ws${k}`} x={-40 + k * 84} y={300} width={2} height={FLOOR - 300} fill={mix("#15161c", "#8a8170", light)} opacity={0.5} />);
  out.push(<path key="corner" d={`M70 260 L70 ${FLOOR}`} stroke="#050507" strokeWidth={6} opacity={0.8} />);
  out.push(<rect key="cl" x={-300} y={260} width={370} height={FLOOR - 260} fill="#000" opacity={0.35} />);
  out.push(<rect key="mold" x={-300} y={FLOOR - 30} width={1680} height={30} fill={mix("#0e0f13", "#4a4438", light)} />);
  // the window (right): night sky -> dawn
  const wx = 650, wy = 500, ww = 300, wh = 400;
  const sky = mix("#0a0e18", "#c9d3e2", dawn), low = mix("#0d1220", "#f1eadb", dawn);
  out.push(<g key="win">
    <defs><linearGradient id="s2-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={sky} /><stop offset="100%" stopColor={low} /></linearGradient></defs>
    <rect x={wx - 16} y={wy - 16} width={ww + 32} height={wh + 32} fill={mix("#14151a", "#6a6252", light)} stroke="#050507" strokeWidth={3} />
    <rect x={wx} y={wy} width={ww} height={wh} fill="url(#s2-sky)" />
    {dawn < 0.7 && <circle cx={wx + 210} cy={wy + 90} r={26} fill="#dfe6f2" opacity={0.55 * (1 - dawn)} />}
    <path d={`M${wx} ${wy + wh * 0.72} Q${wx + 90} ${wy + wh * 0.62} ${wx + 170} ${wy + wh * 0.7} T${wx + ww} ${wy + wh * 0.66} L${wx + ww} ${wy + wh} L${wx} ${wy + wh} Z`} fill={mix("#06080d", "#8d96a6", dawn * 0.8)} />
    <rect x={wx + ww / 2 - 6} y={wy} width={12} height={wh} fill={mix("#14151a", "#3a3b40", dawn)} />
    <rect x={wx} y={wy + wh / 2 - 6} width={ww} height={12} fill={mix("#14151a", "#3a3b40", dawn)} />
    <rect x={wx - 30} y={wy + wh + 14} width={ww + 60} height={16} fill={mix("#14151a", "#6a6252", Math.max(light, dawn * 0.6))} />
  </g>);
  if (dawn > 0.01) out.push(<path key="shaft" d={`M${wx} ${wy} L${wx + ww} ${wy} L${wx + ww - 120} ${FLOOR + 200} L${wx - 520} ${FLOOR + 200} Z`} fill="url(#s2-shaft)" opacity={dawn} filter="url(#st-b16)" />);
  // the clock + its hour label
  const h = hourAt(t), cx = 300, cy = 470, R = 92;
  const ha = ((h % 12) / 12) * 360, ma = ((h % 1) * 360);
  const hand = (a: number, L: number, w: number) => <path d={`M${cx} ${cy} L${cx + Math.sin(a * Math.PI / 180) * L} ${cy - Math.cos(a * Math.PI / 180) * L}`} stroke="#e8e6e0" strokeWidth={w} strokeLinecap="round" />;
  out.push(<g key="clock" opacity={0.55 + 0.45 * Math.max(amb, 0.6)}>
    <circle cx={cx} cy={cy} r={R + 10} fill="#1a1b20" stroke="#050507" strokeWidth={4} />
    <circle cx={cx} cy={cy} r={R} fill={mix("#262830", "#d9d3c4", light * 0.8)} stroke="#8d929c" strokeWidth={3} />
    {Array.from({ length: 12 }, (_, k) => { const a = k * 30 * Math.PI / 180; return <path key={k} d={`M${cx + Math.sin(a) * (R - 14)} ${cy - Math.cos(a) * (R - 14)} L${cx + Math.sin(a) * (R - 4)} ${cy - Math.cos(a) * (R - 4)}`} stroke="#9ca1ab" strokeWidth={k % 3 ? 3 : 6} />; })}
    {hand(ha, 50, 9)}{hand(ma, 74, 5)}
    <circle cx={cx} cy={cy} r={8} fill="#e8e6e0" />
  </g>);
  out.push(<text key="hl" x={cx} y={cy + R + 72} textAnchor="middle" fontFamily={COND} fontSize={58} letterSpacing={2} fill={WHITE} stroke="#000" strokeWidth={10} paintOrder="stroke">{hourLabel(h)}</text>);
  // floor boards
  out.push(<rect key="fl" x={-300} y={FLOOR} width={1680} height={700} fill={mix("#101115", "#4a4235", light * 0.8)} />);
  for (let k = 0; k < 6; k++) out.push(<path key={`fb${k}`} d={`M-300 ${FLOOR + 30 + k * k * 12 + k * 40} L1380 ${FLOOR + 30 + k * k * 12 + k * 40}`} stroke="#07080a" strokeWidth={3} opacity={0.7} />);
  return <g>{out}</g>;
};

const Table: React.FC<{ t: number; light: number; lamp: number }> = ({ t, light, lamp }) => {
  const c = mix("#17181d", "#6b5d48", Math.max(light * 0.8, lamp * 0.45)), rim = mix("#2a2c34", "#c7b391", Math.max(light, lamp * 0.6));
  const y = TABLE.y;
  return (
    <g>
      {/* stool under D */}
      <rect x={D_X - 70} y={FLOOR - SEAT * S + 4} width={150} height={16} rx={4} fill={c} stroke={rim} strokeWidth={2} />
      <path d={`M${D_X - 56} ${FLOOR - SEAT * S + 20} L${D_X - 70} ${FLOOR} M${D_X + 66} ${FLOOR - SEAT * S + 20} L${D_X + 80} ${FLOOR}`} stroke={c} strokeWidth={12} />
      {/* the table */}
      <rect x={TABLE.x0} y={y} width={TABLE.x1 - TABLE.x0} height={18} rx={3} fill={c} stroke={rim} strokeWidth={2} />
      <path d={`M${TABLE.x0 + 20} ${y + 18} L${TABLE.x0 + 26} ${FLOOR} M${TABLE.x1 - 20} ${y + 18} L${TABLE.x1 - 26} ${FLOOR}`} stroke={c} strokeWidth={14} />
      {/* paper + the burnt match dish */}
      <path d={`M${PAPER[0] - 40} ${y} L${PAPER[0] + 92} ${y} L${PAPER[0] + 84} ${y - 6} L${PAPER[0] - 34} ${y - 6} Z`} fill={mix("#3a3a3e", "#f1ead8", Math.max(light, lamp * 0.8))} />
      {Array.from({ length: Math.floor(clamp((t - 186) / 60) * 6) }, (_, k) => <path key={k} d={`M${PAPER[0] - 30 + k * 18} ${y - 3} l12 0`} stroke="#555" strokeWidth={1.5} />)}
    </g>
  );
};
const Lamp: React.FC<{ t: number; on: number }> = ({ t, on }) => {
  const x = LAMP_X, y = TABLE.y;
  const fl = 1 + 0.06 * Math.sin(t * 0.9) + 0.04 * Math.sin(t * 2.3);
  return (
    <g>
      {on > 0 && <circle cx={x} cy={y - 74} r={260 * fl} fill="url(#s2-warm)" opacity={on} />}
      {/* base, fount, collar, chimney, handle */}
      <path d={`M${x - 40} ${y} Q${x - 42} ${y - 16} ${x - 30} ${y - 22} L${x + 30} ${y - 22} Q${x + 42} ${y - 16} ${x + 40} ${y} Z`} fill="#2a2a2e" stroke="#8b8f98" strokeWidth={2} />
      <ellipse cx={x} cy={y - 40} rx={34} ry={20} fill="#33343a" stroke="#9aa0aa" strokeWidth={2} />
      <rect x={x - 14} y={y - 62} width={28} height={8} fill="#55575e" />
      <path d={`M${x - 14} ${y - 56} Q${x - 30} ${y - 86} ${x - 14} ${y - 116} L${x - 10} ${y - 136} L${x + 10} ${y - 136} L${x + 14} ${y - 116} Q${x + 30} ${y - 86} ${x + 14} ${y - 56} Z`} fill={on > 0 ? "#fff4dc" : "#9aa3b4"} opacity={on > 0 ? 0.22 : 0.14} stroke="#c9ced8" strokeWidth={2} />
      <path d={`M${x - 36} ${y - 34} Q${x - 50} ${y - 90} ${x} ${y - 150} Q${x + 50} ${y - 90} ${x + 36} ${y - 34}`} fill="none" stroke="#6a6e78" strokeWidth={3} />
      {on > 0 && <Flame at={[x, y - 64]} size={0.62 * on * fl} t={t} />}
    </g>
  );
};
/** the heap of burnt matches (+ the first few single sticks on the floor) */
const Heap: React.FC<{ t: number; light: number }> = ({ t, light }) => {
  const h = heapH(t);
  const out: React.ReactNode[] = [];
  const stick = (x: number, y: number, a: number, k: number) => (
    <g key={k} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(0)})`}>
      <rect x={-22} y={-2.5} width={44} height={5} rx={2} fill={mix("#3a3430", "#9b8a6c", light)} />
      <ellipse cx={22} cy={0} rx={5.5} ry={4.5} fill="#121010" />
    </g>
  );
  if (h > 1) {
    const w = 70 + h * 2.4;
    const d = `M${HEAP_X - w} ${FLOOR} Q${HEAP_X - w * 0.45} ${FLOOR - h * 1.05} ${HEAP_X} ${FLOOR - h} Q${HEAP_X + w * 0.45} ${FLOOR - h * 1.05} ${HEAP_X + w} ${FLOOR} Z`;
    out.push(<path key="m" d={d} fill={mix("#18161a", "#5a4f40", light * 0.8)} stroke="#050507" strokeWidth={3} />);
    const n = Math.floor(10 + h * 1.6);
    for (let k = 0; k < n; k++) {
      const u = hash(k * 1.7) * 2 - 1, v = hash(k * 3.1);
      const x = HEAP_X + u * w * 0.92, top = FLOOR - h * (1 - u * u) * 1.0;
      const y = lerp(top + 6, FLOOR - 4, v * v);
      out.push(stick(x, y, hash(k * 5.3) * 180 - 90, k));
    }
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- the scene
export const S2: React.FC<{ t: number }> = ({ t }) => {
  const fx = flameOf(t), flare = t < STR[0] ? 0 : fx.flare;
  const dawn = sm(BEAT.dawn, 266, t);
  const lamp = t < LAMP_ON ? 0 : sm(LAMP_ON, LAMP_ON + 4, t);
  const light = Math.max(flare * 0.95, 0) + lamp * 0.05;
  const M = mFig(t), D = dFig(t);
  const mp = mPoseAt(t);
  const lapse = sm(222, 236, t) * (1 - sm(256, 262, t));
  // the match in the near hand / the box in the far hand (world)
  const wN = jointW(M, "wN"), eN = jointW(M, "eN"), wF = jointW(M, "wF");
  const fa: V = (() => { const dx = wN[0] - eN[0], dy = wN[1] - eN[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; })();
  const holding = fx.i >= 0 && fx.c < 33;
  const mHead: V = [wN[0] + fa[0] * 44, wN[1] + fa[1] * 44];
  const matchNode = holding || (t > STR[0] - 6 && fx.i < 0) ? (
    <g>
      <path d={`M${wN[0] + fa[0] * 4} ${wN[1] + fa[1] * 4} L${mHead[0]} ${mHead[1]}`} stroke="#d9c7a2" strokeWidth={6} strokeLinecap="round" />
      <circle cx={mHead[0]} cy={mHead[1]} r={6} fill={fx.size > 0 ? "#2a1a10" : "#b8322a"} />
    </g>
  ) : null;
  const boxNode = t < 258 ? (
    <g transform={`translate(${wF[0]} ${wF[1] - 6})`}>
      <rect x={-34} y={-20} width={68} height={40} rx={4} fill="#3b3d45" stroke="#c9ced8" strokeWidth={2.5} />
      <rect x={-34} y={14} width={68} height={6} fill="#141416" />
    </g>
  ) : null;
  const dropping = STR.map((s, i) => ({ s, i })).filter(({ s, i }) => { const k = clamp(lenOf(i) / 46, 0.2, 1), c = (t - s) / k; return c > 33 && c < 40 && i < 3; });
  const D_lit = Math.max(lamp, flare);
  const dMatch = t >= 162 && t < 182;
  const dW = jointW(D, "wN");
  const ghosts = lapse > 0.05 ? [2, 4].map((g, i) => <Neon key={i} f={mFig(t - g)} look={LOOK_M} t={t} ghost={0.16 * lapse * (1 - i * 0.4)} />) : null;
  const mh = headW(M), dh = headW(D);
  return (
    <g>
      <Room t={t} light={light} dawn={dawn} />
      {flare > 0.01 && <circle cx={mHead[0]} cy={mHead[1]} r={900} fill="url(#s2-flare)" opacity={flare} />}
      <Table t={t} light={light} lamp={lamp} />
      <Lamp t={t} on={lamp} />
      <Heap t={t} light={light} />
      {dropping.map(({ s, i }) => { const k = clamp(lenOf(i) / 46, 0.2, 1), c = (t - s) / k - 33; return <g key={i} transform={`translate(${mHead[0] + c * 4} ${Math.min(FLOOR - 6, mHead[1] + 0.9 * c * c * 3)}) rotate(${c * 40})`}><rect x={-22} y={-2.5} width={44} height={5} fill="#9b8a6c" /><ellipse cx={22} cy={0} rx={5} ry={4} fill="#121010" /></g>; })}
      <g opacity={0.55 + 0.45 * Math.max(light, 0.35)}>
        {ghosts}
        <Neon f={M} look={LOOK_M} t={t} glow={0.6 + 0.6 * flare} burn={mp.burn} mid={<g>{boxNode}{matchNode}</g>} dim={sm(250, 266, t) * 0.6} />
        {holding && fx.size > 0 && <Flame at={mHead} size={fx.size} big={fx.flare * 0.8} t={t} />}
        {mp.burn > 0.05 && <g opacity={mp.burn * Math.exp(-Math.max(0, fx.c - 31) / 8)}>{[0, 1, 2].map((k) => <path key={k} d={`M${wN[0] + k * 8 - 8} ${wN[1] - 14} q-6 -14 0 -28 q6 -14 0 -28`} fill="none" stroke="#b9bcc4" strokeWidth={3} opacity={0.5} transform={`translate(0 ${-((t * 2 + k * 9) % 20)})`} />)}</g>}
        <Sweat t={t} headAt={(e) => headW(mFig(e))} k={(e) => (e > 186 && e < 262 ? 0.7 : 0)} every={7} seed={21} s={1.6} floor={FLOOR} />
      </g>
      <g opacity={0.45 + 0.55 * Math.max(D_lit, dawn * 0.8)}>
        <Neon f={D} look={LOOK_D} t={t} glow={0.55 + 0.45 * lamp} mid={dMatch ? <g><path d={`M${dW[0]} ${dW[1]} L${dW[0] - 34} ${dW[1] - 6}`} stroke="#d9c7a2" strokeWidth={5} strokeLinecap="round" />{t < 176 && <Flame at={[dW[0] - 36, dW[1] - 6]} size={0.35} t={t} />}</g> : null} />
        {/* the pen */}
        {!dMatch && <path d={`M${dW[0]} ${dW[1]} L${dW[0] - 8} ${dW[1] + 20}`} stroke="#e8e6e0" strokeWidth={4} strokeLinecap="round" />}
      </g>
      <Label at={[mh[0], mh[1] - 56]} text="MOTIVATION" col="#b9bfca" />
      <Label at={[dh[0], dh[1] - 56]} text="DISCIPLINE" col={WHITE} />
      {void decay}{void keyed}
    </g>
  );
};
