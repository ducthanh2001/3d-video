// V1 + V7: the cell wall. V1: a young man scratches day 16-19 with a spoon, stops, turns the same spoon on the mortar round the stone
// next to his shoulder (three pries, the counter runs a year), shoulders it out: a gold column of sun floods in.
// V7: the same wall 50 years on, floor to ceiling in marks; a grey bent old man adds one more; the camera pulls back from 1.6 to 1.0.
// Camera: V1 locked stage (one impact kick on the stone); V7 one pull-back reveal.
import React from "react";
import { V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { Hero, POSES, Pose } from "../../kit/hero";
import { Dust, Glow, Rays } from "../../kit/fx";
import { GOLD, RED } from "../samehours/StyleFrames";
import { J, reach } from "../pressure/Frames3";
import { Counter, LOOK, LOOK_OLD, bump, cam, fmt, rnd, rollAt } from "./common";

export const G1 = 1400, TOP = 600, S1 = 0.95;
const RH = 68, BW = 136, BASE = 94;
export const HOLE = { x: 858, y: 1196, w: 136, h: 68 };
export const CZ = 1.15, CF: V = [600, 1120]; // the cell camera (V1 and the end of V7)
const HC: V = [HOLE.x + HOLE.w / 2, HOLE.y + HOLE.h / 2];
const WIN = { x: 820, y: 680, w: 124, h: 104 };
const MX = 680;

// ---------------------------------------------------------------- the wall
const SHADES = ["#2c2c31", "#313137", "#28282d", "#35353b", "#2f2f34"];
const Blocks: React.FC<{ skipHole?: boolean }> = ({ skipHole }) => {
  const out: React.ReactNode[] = [];
  for (let r = 0; r < 12; r++) {
    const y0 = G1 - (r + 1) * RH;
    if (y0 + RH < TOP) break;
    const off = -BASE - (r % 2) * (BW / 2);
    for (let k = 0; k < 10; k++) {
      const x0 = off + k * BW;
      if (skipHole && r === 2 && x0 === HOLE.x) continue;
      const y = Math.max(TOP, y0);
      const sh = SHADES[Math.floor(rnd(r * 17 + k * 5) * SHADES.length)];
      out.push(<g key={`${r}-${k}`}>
        <rect x={x0 + 3} y={y + 3} width={BW - 6} height={y0 + RH - y - 6} rx={5} fill={sh} />
        <path d={`M${x0 + 8} ${y + 6} h${BW - 16}`} stroke="#45454c" strokeWidth={2} opacity={0.7} />
        {rnd(r * 7 + k) > 0.55 && <circle cx={x0 + 20 + rnd(r + k * 3) * 90} cy={y + 16 + rnd(r * 3 + k) * 34} r={2.5} fill="#1c1c20" />}
      </g>);
    }
  }
  return <g>{out}</g>;
};
const Window: React.FC<{ a?: number }> = ({ a = 1 }) => (
  <g>
    <path d={`M${WIN.x + 40} ${WIN.y + WIN.h} L${WIN.x + WIN.w} ${WIN.y + WIN.h} L640 ${G1} L300 ${G1} Z`} fill="#dfe2e8" opacity={0.045 * a} />
    <rect x={WIN.x - 8} y={WIN.y - 8} width={WIN.w + 16} height={WIN.h + 16} fill="#141417" />
    <rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} fill="#5d6068" />
    <rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h * 0.45} fill="#7a7d86" />
    {[1, 2, 3].map((i) => <rect key={i} x={WIN.x + (i * WIN.w) / 4 - 5} y={WIN.y} width={10} height={WIN.h} fill="#18181c" />)}
    <rect x={WIN.x} y={WIN.y + WIN.h / 2 - 4} width={WIN.w} height={8} fill="#18181c" />
    <rect x={WIN.x - 14} y={WIN.y + WIN.h + 6} width={WIN.w + 28} height={10} fill="#3a3a40" />
  </g>
);
const Floor: React.FC = () => (
  <g>
    <rect x={-400} y={G1} width={1880} height={700} fill="#17171b" />
    <rect x={-400} y={G1 - 2} width={1880} height={5} fill="#5a5a62" />
    {[0, 1, 2, 3, 4, 5, 6].map((i) => <line key={i} x1={-60 + i * 200} y1={G1 + 4} x2={-160 + i * 200} y2={G1 + 120} stroke="#222228" strokeWidth={3} />)}
  </g>
);
export const Wall: React.FC<{ hole?: boolean }> = ({ hole }) => (
  <g>
    <rect x={-400} y={TOP} width={1880} height={G1 - TOP} fill="#131316" />
    <Blocks skipHole={hole} />
    <rect x={-400} y={TOP - 14} width={1880} height={14} fill="#0e0e10" />
    <Window />
    <Floor />
  </g>
);

// ---------------------------------------------------------------- tally marks
const MY = 1082, MH = 78, MS = 18, GW = 94, X0 = 238;
const markPath = (x: number, top: number, h: number, p: number, seed: number) => {
  const dx = (rnd(seed) - 0.5) * 6, b = top + h * p;
  return `M${x} ${top} L${x + dx * p} ${b}`;
};
const diagPath = (gx: number, top: number, h: number, span: number, p: number) => {
  const a: V = [gx - 10, top + h - 8], b: V = [gx + span + 12, top + 10];
  const e = lerpV(a, b, p);
  return `M${a[0]} ${a[1]} L${e[0]} ${e[1]}`;
};
const Scratch: React.FC<{ d: string; w?: number; c?: string }> = ({ d, w = 6, c = "#dcdcd4" }) => (
  <g fill="none" strokeLinecap="round"><path d={d} stroke="#0c0c0e" strokeWidth={w + 4} /><path d={d} stroke={c} strokeWidth={w} /><path d={d} stroke="#6a6a66" strokeWidth={w * 0.3} /></g>
);
/** V1 marks: `n` complete marks (1-based count), the next one drawn to `p` */
const markX = (n: number) => X0 + Math.floor(n / 5) * GW + (n % 5) * MS; // n = 0-based index of a vertical mark
const Tally: React.FC<{ n: number; p: number }> = ({ n, p }) => {
  let d = "";
  for (let i = 0; i < n; i++) {
    const g = Math.floor(i / 5), k = i % 5;
    d += k < 4 ? markPath(markX(i), MY, MH, 1, i) : diagPath(X0 + g * GW, MY, MH, 3 * MS, 1);
  }
  if (p > 0) d += markPath(markX(n), MY, MH, p, n);
  return <Scratch d={d} />;
};

// ---------------------------------------------------------------- the spoon (bowl at the tip, handle in the hand)
const Spoon: React.FC<{ hand: V; tip: V }> = ({ hand, tip }) => {
  const dx = tip[0] - hand[0], dy = tip[1] - hand[1], L = Math.hypot(dx, dy) || 1, u: V = [dx / L, dy / L];
  const tail: V = [hand[0] - u[0] * 12, hand[1] - u[1] * 12], neck: V = [tip[0] - u[0] * 18, tip[1] - u[1] * 18];
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <g>
      <line x1={tail[0]} y1={tail[1]} x2={neck[0]} y2={neck[1]} stroke="#000" strokeWidth={9} strokeLinecap="round" />
      <line x1={tail[0]} y1={tail[1]} x2={neck[0]} y2={neck[1]} stroke="#c9cbd1" strokeWidth={5} strokeLinecap="round" />
      <ellipse cx={tip[0] - u[0] * 9} cy={tip[1] - u[1] * 9} rx={12} ry={8} transform={`rotate(${ang} ${tip[0] - u[0] * 9} ${tip[1] - u[1] * 9})`} fill="#d6d8de" stroke="#000" strokeWidth={2.5} />
    </g>
  );
};

// ================================================================ V1
// beats: 19/38/57 one mark each; 70 the hand stops before the cross stroke; 76 he looks at the spoon and turns;
// 95/114/133 three pries; 133 the stone goes; 140-151 he kneels in the sun, one hand out of the hole
const MARKS: [number, number][] = [[-8, 6], [11, 19], [30, 38], [49, 57]]; // [start, end] of marks 16..19
const kneelL: Pose = { ...POSES.kneel(), lean: 14, head: 8, hN: [0, 0], hF: [0, 0], elbow: 1 };
const kneelR: Pose = { ...POSES.kneel(), lean: 30, head: 6, hN: [0, 0], hF: [0, 0], elbow: 1 };

export const scene1State = (t: number) => {
  // ---- before the flip: facing left, scratching
  let flip = true, pose: Pose = kneelL, tip: V = [markX(15), MY], hold = true, n = 15, p = 0;
  const braceL: V = [470, 1214];
  if (t < 70) {
    let k = 0;
    for (let i = 0; i < MARKS.length; i++) if (t >= MARKS[i][0]) k = i;
    const [a, b] = MARKS[k];
    const u = clamp((t - a) / (b - a));
    n = 15 + k; p = u;
    const x = markX(15 + k);
    if (t <= b) tip = [x, MY + MH * ease.inOut(u) + Math.sin(t * 2.1) * 1.5];
    else {
      // between marks: lift the spoon to the next mark's top
      const nx = k + 1 < MARKS.length ? MARKS[k + 1][0] : 70, w = clamp((t - b) / Math.max(1, nx - b));
      n = 16 + k; p = 0;
      const to: V = k + 1 < MARKS.length ? [markX(16 + k), MY] : [markX(15) - 8, MY + MH - 6];
      tip = lerpV([x, MY + MH], to, ease.inOut(w));
      if (k + 1 >= MARKS.length) tip = lerpV([x, MY + MH], [markX(15) - 4, MY + MH - 20], ease.inOut(clamp((t - 57) / 10)));
    }
    if (t >= 57) n = 19;
    pose = reach(kneelL, MX, G1, [tip[0] + 34, tip[1] + 30], braceL, true, S1);
  } else if (t < 79) {
    // stops before the cross stroke; brings the spoon in front of his face and looks at it
    n = 19;
    const u = ease.inOut(clamp((t - 70) / 7));
    const look: V = [MX - 70, 1150];
    tip = lerpV([markX(15) - 4, MY + MH - 20], [look[0] - 30, look[1] - 30], u);
    const lp: Pose = { ...kneelL, head: lerp(8, 30, u), lean: lerp(14, 8, u) };
    pose = reach(lp, MX, G1, [tip[0] + 30, tip[1] + 30], lerpV(braceL, [MX - 40, 1290], u), true, S1);
  } else {
    n = 19; flip = false;
    // turned right: the spoon goes into the bottom joint under the stone
    const seat: V = [HOLE.x + 2, HOLE.y + 36];
    const pryPhase = (b: number) => { const d = t - (b - 12); return d < 0 || d > 16 ? 0 : d < 12 ? ease.in(d / 12) : 1 - ease.out((d - 12) / 4); };
    const pr = Math.max(pryPhase(95), pryPhase(114), pryPhase(133 - 4) * (t < 128 ? 1 : 0));
    if (t < 88) {
      const u = ease.inOut(clamp((t - 79) / 9));
      tip = lerpV([MX + 40, 1120], seat, u);
      const hand: V = [tip[0] - 46, tip[1] + 20];
      pose = reach({ ...kneelR, lean: lerp(10, 30, u), head: lerp(26, 10, u) }, MX, G1, hand, [hand[0] + 6, hand[1] - 4], false, S1);
    } else if (t < 128) {
      tip = seat;
      const hand: V = [seat[0] - 46 + 8 * pr, seat[1] + 20 + 26 * pr];
      pose = reach({ ...kneelR, lean: 30 + 14 * pr, head: 8 + 6 * pr, hip: [-6 + 6 * pr, -104 + 8 * pr] }, MX, G1, hand, [hand[0] + 10, hand[1] - 6], false, S1);
    } else if (t < 140) {
      // the shoulder push: both hands flat on the stone, the whole body behind it
      hold = false;
      const u = ease.inOut(clamp((t - 128) / 5)), give = ease.in(clamp((t - 133) / 5));
      const base: Pose = { ...kneelR, lean: lerp(34, 52, u) + 8 * give, head: lerp(8, -4, u), hip: [lerp(-6, 6, u) + 10 * give, -104] };
      pose = reach(base, MX, G1, [HC[0] - 24 + 30 * give, HC[1] - 8], [HC[0] - 30 + 30 * give, HC[1] + 14], false, S1);
    } else {
      hold = false;
      const u = ease.inOut(clamp((t - 140) / 8));
      const base: Pose = { ...kneelR, lean: lerp(52, 22, u), head: lerp(-4, -24, u), hip: [lerp(16, 0, u), -104] };
      pose = reach(base, MX, G1, lerpV([HC[0] + 6, HC[1] - 8], [HC[0] + 20, HC[1] - 4], u), lerpV([HC[0], HC[1] + 14], [MX + 70, 1300], u), false, S1);
    }
  }
  return { flip, pose, tip, hold, n, p };
};

export const Scene1: React.FC<{ t: number }> = ({ t }) => {
  const st = scene1State(t);
  const j = J(MX, G1, st.pose, st.flip, S1);
  const out = clamp((t - 133) / 6); // the stone slides out
  const sun = ease.out(clamp((t - 133) / 10));
  const kick = t >= 133 && t < 145 ? Math.sin((t - 133) * 2.6) * 12 * (1 - (t - 133) / 12) : 0;
  const groove = t < 84 ? 0 : clamp(rollAt(t, 0, [[95, 0.35], [114, 0.7], [128, 1]], 6));
  const day = t < 76 ? rollAt(t, 16, [[19, 17], [38, 18], [57, 19]], 1) : rollAt(t, 19, [[95, 120], [114, 260], [133, 365]], 10);
  const spoonFall = clamp((t - 128) / 7);
  const spoonFloor: V = [MX + 90, G1 - 4];
  return (
    <g transform={`translate(${kick} ${kick * 0.4}) ${cam(CZ, CF[0], CF[1])}`}>
      <Wall hole={out > 0} />
      {/* the hole and the sun behind it */}
      {out > 0 && <g>
        <rect x={HOLE.x} y={HOLE.y} width={HOLE.w} height={HOLE.h} fill="url(#dy-sun)" />
        {out < 1 && <rect x={HOLE.x + 3 + 12 * out} y={HOLE.y + 3 + 8 * out + 14 * out * out} width={(HOLE.w - 6) * (1 - 0.2 * out)} height={(HOLE.h - 6) * (1 - 0.2 * out)} rx={5} fill="#2a2a2f" opacity={1 - out * 0.6} />}
      </g>}
      {/* the joint round the stone: darker and deeper with every pry */}
      {out === 0 && groove > 0 && <rect x={HOLE.x} y={HOLE.y} width={HOLE.w} height={HOLE.h} fill="none" stroke="#050506" strokeWidth={4 + 6 * groove} />}
      {[95, 114, 128].map((b, i) => t >= b - 2 && t < b + 26 && <Dust key={b} f={t} f0={b - 2} at={[HOLE.x + 2, HOLE.y + 20 + i * 14]} n={9} seed={b} />)}
      <Tally n={st.n} p={st.p} />
      <Counter x={400} y={1040} label="DAY" value={fmt(day)} k={bump(t, [19, 38, 57, 95, 114, 133])} />
      {/* the sun column */}
      {sun > 0 && <g>
        <path d={`M${HOLE.x} ${HOLE.y} L${HOLE.x + HOLE.w} ${HOLE.y} L1080 ${G1 + 60} L520 ${G1 + 60} Z`} fill="url(#dy-beam)" opacity={0.75 * sun} style={{ mixBlendMode: "screen" }} />
        <ellipse cx={780} cy={G1 + 20} rx={260 * sun} ry={40} fill={GOLD} opacity={0.22 * sun} />
        <Glow at={HC} r={340} color={GOLD} a={0.55 * sun} />
        <Rays f={t} at={HC} n={12} len={520} a={0.45 * sun} color="#ffd98a" width={5} />
      </g>}
      <Hero x={MX} y={G1} s={S1} look={LOOK} flip={st.flip} pose={st.pose} />
      {sun > 0 && <Glow at={[j.head[0], j.head[1] + 60]} r={200} color={GOLD} a={0.25 * sun} />}
      {st.hold && <Spoon hand={j.wN} tip={st.tip} />}
      {!st.hold && <Spoon hand={lerpV(j.wN, [spoonFloor[0] - 40, spoonFloor[1] - 2], ease.in(spoonFall))} tip={lerpV([HOLE.x + 2, HOLE.y + 36], spoonFloor, ease.in(spoonFall))} />}
    </g>
  );
};

// ================================================================ V7: the same wall, a lifetime of marks
const B7 = Array.from({ length: 9 }, (_, b) => 662 + b * 84); // band tops, band 5 = 1082 (the young man's row)
const MH7 = 64, MS7 = 15, GW7 = 80;
const OLD_X = [475, 490, 505, 520]; // the marks he adds (3 on the beats, the 4th starts at f989 = local 134)
const OldMarks: React.FC = () => {
  let d = "";
  B7.forEach((top, b) => {
    const start = b === 5 ? 75 : 26 + (b % 2) * 22, end = b === 5 ? 470 : 1060;
    for (let g = 0; ; g++) {
      const gx = start + g * GW7;
      if (gx + 3 * MS7 > end) break;
      if (gx + 60 > WIN.x - 20 && gx < WIN.x + WIN.w + 20 && top < WIN.y + WIN.h + 24) continue;
      for (let i = 0; i < 4; i++) d += markPath(gx + i * MS7, top, MH7, 1, b * 100 + g * 5 + i);
      d += diagPath(gx, top, MH7, 3 * MS7, 1);
    }
  });
  return <Scratch d={d} w={4.5} c="#a4a49c" />;
};
const kneelOld: Pose = { ...POSES.kneel(), lean: 32, head: 30, hN: [0, 0], hF: [0, 0], elbow: 1 };
const OLD_MARKS: [number, number][] = [[3, 19], [22, 38], [41, 57]];
export const Scene7: React.FC<{ t: number }> = ({ t }) => {
  const pull = ease.inOut(clamp((t - 77) / 38));
  const z = lerp(1.6 * CZ, CZ, pull), focus = lerpV([560, 1110], CF, pull);
  const bend = ease.inOut(clamp((t - 77) / 40));
  // the hand: three slow marks, then rest; from 128 the trembling hand lifts to the next mark and starts it at 134
  let tip: V = [OLD_X[0], B7[5]], done = 0, p = 0;
  for (let i = 0; i < OLD_MARKS.length; i++) {
    const [a, b] = OLD_MARKS[i];
    if (t >= a) { done = i; p = clamp((t - a) / (b - a)); }
  }
  const [a0, b0] = OLD_MARKS[done];
  const shake = Math.sin(t * 1.9) * 2.2 + Math.sin(t * 3.7) * 1.2;
  if (t < a0) tip = [OLD_X[0], B7[5]];
  else if (t <= b0) tip = [OLD_X[done], B7[5] + MH7 * ease.inOut(p)];
  else if (done < 2) { const w = ease.inOut(clamp((t - b0) / (OLD_MARKS[done + 1][0] - b0))); tip = lerpV([OLD_X[done], B7[5] + MH7], [OLD_X[done + 1], B7[5]], w); }
  else if (t < 120) tip = lerpV([OLD_X[2], B7[5] + MH7], [OLD_X[2] + 30, B7[5] + MH7 + 40], ease.inOut(clamp((t - 57) / 14)));
  else if (t < 134) tip = lerpV([OLD_X[2] + 30, B7[5] + MH7 + 40], [OLD_X[3], B7[5]], ease.inOut(clamp((t - 120) / 14)));
  else tip = [OLD_X[3], B7[5] + MH7 * 0.45 * ease.inOut(clamp((t - 134) / 19))];
  tip = [tip[0] + shake * 0.6, tip[1] + shake * 0.4];
  const pose = reach({ ...kneelOld, lean: 32 + 12 * bend, head: 30 + 8 * bend, hip: [-6, -104 + 6 * bend] }, MX, G1, [tip[0] + 34, tip[1] + 30], [470, 1250], true, S1);
  const j = J(MX, G1, pose, true, S1);
  const newCount = t < 19 ? 0 : t < 38 ? 1 : t < 57 ? 2 : 3;
  const day = t < 77 ? 9125 + newCount : lerp(9128, 18250, ease.inOut(clamp((t - 79) / 34)));
  let d = "";
  for (let i = 0; i < 3; i++) {
    const [a, b] = OLD_MARKS[i];
    if (t >= a) d += markPath(OLD_X[i], B7[5], MH7, i < done || t > b ? 1 : clamp((t - a) / (b - a)), 900 + i);
  }
  if (t >= 134) d += markPath(OLD_X[3], B7[5], MH7, 0.45 * ease.inOut(clamp((t - 134) / 19)), 903);
  return (
    <g>
    <g transform={cam(z, focus[0], focus[1])}>
      <Wall />
      <OldMarks />
      {d && <Scratch d={d} w={5} c="#e6e6de" />}
      {/* the cane against the wall */}
      <g>
        <path d={`M985 ${G1} L948 1150 Q944 1122 920 1124 Q904 1128 906 1146`} fill="none" stroke="#000" strokeWidth={14} strokeLinecap="round" />
        <path d={`M985 ${G1} L948 1150 Q944 1122 920 1124 Q904 1128 906 1146`} fill="none" stroke="#7c7c82" strokeWidth={8} strokeLinecap="round" />
      </g>
      <Counter x={400} y={1040} label="DAY" value={fmt(day)} c={t < 77 ? "#f2f2f2" : RED} k={bump(t, [19, 38, 57])} />
      <Hero x={MX} y={G1} s={S1} look={LOOK_OLD} flip pose={pose} />
      <Spoon hand={j.wN} tip={tip} />
    </g>
    {/* keep the words readable over the marks in the close-up */}
    <rect x={0} y={0} width={1080} height={640} fill="url(#dy-top)" />
    </g>
  );
};
