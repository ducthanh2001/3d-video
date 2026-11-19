// Scenes 1 and 6: the cell (SCRIPT-make-the-days-count-v6.md).
// S1 (190 f, reveal 76): close on two prisoners scratching the same wall with spoons, DAY 1 -> 365. COUNTING's scratches are tally
//   marks; YOU's are horizontal notches. Time-lapse from 40: YOU stands, notches climb, he climbs out of the close frame. 76: the camera
//   pulls back and tilts up: the notches are footholds up to the barred window; he yanks the bars (96), the sun floods in across the
//   tally wall; he climbs out into the light. COUNTING looks up at the light... and scratches mark 366.
// S6 (190 f, reveal 76): extreme close on an old grey hand adding a mark, DAY 18,250. Pull back: the whole cell is marks; next to him the
//   mossy footholds still lead to the open, sunlit window. He drops the spoon and puts his hand on the first foothold.
import React from "react";
import { V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { Hero, POSES, Pose, mixPose } from "../../kit/hero";
import { Dust, Glow, Rays } from "../../kit/fx";
import { stepped } from "../../kit/motion";
import { J, reach } from "../pressure/Frames3";
import { CNT_LOOK, Counter, GOLD, LabelTag, OLD_GREY, RED, YOU_LOOK, bump, cam, fmt, rnd } from "./common";

const G = 1500, TOP = 100, S = 1.0;
const WIN = { x: 805, y: 280, w: 150, h: 130 };
const NX = 880, NW = 100; // the foothold column
const NOTCH_Y = Array.from({ length: 7 }, (_, k) => 1310 - k * 115); // 1310 .. 620
const CX = 430, YX = 720; // COUNTING kneels facing left at CX; YOU kneels facing right at YX

// ---------------------------------------------------------------- the cell
const SH = ["#2b2b30", "#303036", "#27272c", "#34343a", "#2e2e33"];
const Blocks: React.FC = React.memo(() => {
  const out: React.ReactNode[] = [], RH = 72, BW = 150;
  for (let r = 0; ; r++) {
    const y0 = G - (r + 1) * RH;
    if (y0 + RH < TOP) break;
    const off = -400 - (r % 2) * (BW / 2);
    for (let k = 0; k < 14; k++) {
      const x0 = off + k * BW, y = Math.max(TOP, y0);
      out.push(<g key={`${r}-${k}`}>
        <rect x={x0 + 3} y={y + 3} width={BW - 6} height={y0 + RH - y - 6} rx={5} fill={SH[Math.floor(rnd(r * 17 + k * 5) * SH.length)]} />
        <path d={`M${x0 + 8} ${y + 6} h${BW - 16}`} stroke="#44444b" strokeWidth={2} opacity={0.6} />
      </g>);
    }
  }
  return <g>{out}</g>;
});
const Cell: React.FC<{ sun: number; bars: number; barT: number; old?: boolean }> = ({ sun, bars, barT, old }) => {
  const fall = clamp((barT - 96) / 16);
  return (
    <g>
      <rect x={-600} y={-900} width={2280} height={TOP + 900} fill="#0c0c0e" />
      <rect x={-600} y={TOP} width={2280} height={G - TOP} fill="#131316" />
      <Blocks />
      {/* the window: dim night before, gold sky after */}
      <rect x={WIN.x - 12} y={WIN.y - 12} width={WIN.w + 24} height={WIN.h + 24} fill="#0d0d10" />
      <rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} fill="#454852" />
      <rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} fill="url(#d2-sky)" opacity={sun} />
      {/* bars: bend as he pulls (88-96), then fall */}
      {bars > 0 && [1, 2, 3].map((i) => {
        const bx = WIN.x + (i * WIN.w) / 4, bend = clamp((barT - 88) / 8) * (i - 2) * 6;
        const dy = fall * fall * (G - WIN.y - 40), rot = fall * (i === 2 ? 70 : i === 1 ? -50 : 95);
        return <g key={i} transform={fall > 0 ? `translate(${(i - 2) * 60 * fall + 40 * fall} ${dy}) rotate(${rot} ${bx} ${WIN.y + WIN.h / 2})` : undefined}>
          <path d={`M${bx} ${WIN.y - 6} Q${bx + bend} ${WIN.y + WIN.h / 2} ${bx} ${WIN.y + WIN.h + 6}`} stroke="#0b0b0d" strokeWidth={15} fill="none" />
          <path d={`M${bx} ${WIN.y - 6} Q${bx + bend} ${WIN.y + WIN.h / 2} ${bx} ${WIN.y + WIN.h + 6}`} stroke="#5a5c64" strokeWidth={9} fill="none" />
        </g>;
      })}
      <rect x={WIN.x - 20} y={WIN.y + WIN.h + 6} width={WIN.w + 40} height={12} fill="#3a3a40" />
      {old && <g opacity={0.9}>{[0, 1, 2].map((i) => <path key={i} d={`M${WIN.x + 10 + i * 50} ${WIN.y + WIN.h + 18} q8 30 -2 60`} stroke="#3f5a3a" strokeWidth={6} fill="none" />)}</g>}
      {/* floor */}
      <rect x={-600} y={G} width={2280} height={900} fill="#17171b" />
      <rect x={-600} y={G - 2} width={2280} height={5} fill="#5a5a62" />
    </g>
  );
};
const SunBeam: React.FC<{ a: number; t: number; fl?: [number, number] }> = ({ a, t, fl = [40, 640] }) => a <= 0 ? null : (
  <g>
    <path d={`M${WIN.x} ${WIN.y + 10} L${WIN.x + WIN.w} ${WIN.y + WIN.h} L${fl[1]} ${G + 40} L${fl[0]} ${G + 40} Z`} fill="url(#d2-beam)" opacity={0.8 * Math.min(1, a)} style={{ mixBlendMode: "screen" }} />
    <ellipse cx={(fl[0] + fl[1]) / 2} cy={G + 10} rx={300 * Math.min(1, a)} ry={46} fill={GOLD} opacity={0.2 * a} />
    <Glow at={[WIN.x + WIN.w / 2, WIN.y + WIN.h / 2]} r={420} color={GOLD} a={0.6 * a} />
    <Rays f={t} at={[WIN.x + WIN.w / 2, WIN.y + WIN.h / 2]} n={12} len={560} a={0.4 * a} color="#ffd98a" width={5} />
  </g>
);
export const CellDefs: React.FC = () => (
  <defs>
    <linearGradient id="d2-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff2c8" /><stop offset="1" stopColor="#ffb93e" /></linearGradient>
    <linearGradient id="d2-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd77a" stopOpacity={0.75} /><stop offset="1" stopColor="#ffbf3a" stopOpacity={0.08} /></linearGradient>
  </defs>
);

// ---------------------------------------------------------------- scratches
const Scratch: React.FC<{ d: string; w?: number; c?: string }> = ({ d, w = 5, c = "#dcdcd4" }) => (
  <g fill="none" strokeLinecap="round"><path d={d} stroke="#0c0c0e" strokeWidth={w + 4} /><path d={d} stroke={c} strokeWidth={w} /></g>
);
const MH = 38;
type Mark = { x: number; y: number; diag: boolean; seed: number };
/** COUNTING's tally region (S1): groups of 5, nearest to his hand first */
const MARKS1: Mark[] = (() => {
  const groups: { x: number; y: number; d: number }[] = [];
  for (let r = 0; r < 11; r++) for (let g = 0; g < 8; g++) {
    const x = 40 + g * 50 + (r % 2) * 10, y = 1270 - r * 52;
    groups.push({ x, y, d: Math.hypot(x + 20 - 330, (y - 1270) * 1.3) });
  }
  groups.sort((a, b) => a.d - b.d);
  const out: Mark[] = [];
  groups.forEach((gp, gi) => { for (let i = 0; i < 5; i++) out.push({ x: gp.x + (i < 4 ? i * 10 : 0), y: gp.y, diag: i === 4, seed: gi * 5 + i }); });
  return out;
})();
const markD = (m: Mark, p = 1, h = MH) => {
  if (m.diag) { const a: V = [m.x - 7, m.y + h - 6], b: V = [m.x + 37, m.y + 6], e = lerpV(a, b, p); return `M${a[0]} ${a[1]} L${e[0]} ${e[1]} `; }
  const dx = (rnd(m.seed) - 0.5) * 5;
  return `M${m.x} ${m.y} L${m.x + dx * p} ${m.y + h * p} `;
};
const Tallies: React.FC<{ n: number }> = ({ n }) => {
  let d = "";
  const k = Math.min(MARKS1.length, Math.floor(n));
  for (let i = 0; i < k; i++) d += markD(MARKS1[i]);
  return <Scratch d={d} />;
};
/** S6: the whole cell in marks (everything but the foothold column and the window) */
const ALL_MARKS = (() => {
  let d = "";
  for (let r = 0; r < 26; r++) for (let g = 0; g < 22; g++) {
    const x = -20 + g * 50 + (r % 2) * 14, y = 1440 - r * 52;
    if (x > NX - NW / 2 - 70 && x < NX + NW / 2 + 10) continue;
    if (y < WIN.y + WIN.h + 40 && x > WIN.x - 70 && x < WIN.x + WIN.w + 20) continue;
    if (y < TOP + 20) continue;
    for (let i = 0; i < 5; i++) d += markD({ x: x + (i < 4 ? i * 10 : 0), y, diag: i === 4, seed: r * 300 + g * 5 + i });
  }
  return d;
})();

/** a foothold notch: a dark horizontal slot with a lit lip under it */
const Notch: React.FC<{ y: number; p: number; moss?: boolean }> = ({ y, p, moss }) => p <= 0 ? null : (
  <g>
    <rect x={NX - (NW / 2) * (0.5 + 0.5 * p)} y={y - 6 - 16 * p} width={NW * (0.5 + 0.5 * p)} height={8 + 22 * p} rx={6} fill="#050506" stroke="#000" strokeWidth={3} />
    <rect x={NX - (NW / 2) * (0.5 + 0.5 * p)} y={y + 2 + 4 * p} width={NW * (0.5 + 0.5 * p)} height={6} rx={3} fill="#8a8a92" opacity={0.95 * p} />
    {moss && <g>{[0, 1, 2].map((i) => <circle key={i} cx={NX - 26 + i * 24 + rnd(y + i) * 8} cy={y + 8} r={5 + rnd(y * 3 + i) * 4} fill="#3e5a3a" />)}</g>}
  </g>
);
const Spoon: React.FC<{ hand: V; tip: V }> = ({ hand, tip }) => {
  const dx = tip[0] - hand[0], dy = tip[1] - hand[1], L = Math.hypot(dx, dy) || 1, u: V = [dx / L, dy / L];
  const tail: V = [hand[0] - u[0] * 12, hand[1] - u[1] * 12], neck: V = [tip[0] - u[0] * 16, tip[1] - u[1] * 16];
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <g>
      <line x1={tail[0]} y1={tail[1]} x2={neck[0]} y2={neck[1]} stroke="#000" strokeWidth={9} strokeLinecap="round" />
      <line x1={tail[0]} y1={tail[1]} x2={neck[0]} y2={neck[1]} stroke="#c9cbd1" strokeWidth={5} strokeLinecap="round" />
      <ellipse cx={tip[0] - u[0] * 8} cy={tip[1] - u[1] * 8} rx={11} ry={7} transform={`rotate(${ang} ${tip[0] - u[0] * 8} ${tip[1] - u[1] * 8})`} fill="#d6d8de" stroke="#000" strokeWidth={2.5} />
    </g>
  );
};

// ---------------------------------------------------------------- poses
const kneelL: Pose = { ...POSES.kneel(), lean: 14, head: 8, hN: [0, 0], hF: [0, 0], elbow: 1 };
const kneelR: Pose = { ...POSES.kneel(), lean: 18, head: 0, hN: [0, 0], hF: [0, 0], elbow: 1 };
const standR: Pose = { ...POSES.stand(), lean: 4, head: -6 };
const climbP = (c: number): Pose => ({ hip: [-6, -176], lean: -2, head: -14, hN: [0, 0], hF: [0, 0], fN: [44, 0], fF: [40, -90 + 30 * Math.sin(c * Math.PI)], elbow: 1 });
const scratchWave = (t: number, per = 19) => { const ph = (((t % per) + per) % per) / per; return ph < 0.6 ? ease.inOut(ph / 0.6) : 1 - ease.inOut((ph - 0.6) / 0.4); };

// ---------------------------------------------------------------- camera: close -> the same wide shot of the cell (S1 and S6)
const WIDE = { z: 0.8, f: [540, 860] as V };

// ================================================================ S1
// 0-28 close on both hands; 28-64 the camera pulls back to the whole cell; from 30 YOU carves a foothold, steps up, carves the next
// (one every 8 frames, the DAY counter racing) while COUNTING keeps adding tally marks; 84-95 he grips and yanks the bars;
// 95 = the reveal (beat 5, quote line 2): the bars go, the sun floods in; 95-150 he climbs out; 120-150 COUNTING looks up; 160 mark 366.
const REV1 = 95;
const dayAt1 = (t: number) => (t < 30 ? 1 + Math.floor(t / 19) : t < REV1 ? Math.round(lerp(2, 365, ease.in(clamp((t - 30) / (REV1 - 30))))) : t < 168 ? 365 : 366);
export const Scene1: React.FC<{ t: number; bare?: boolean }> = ({ t, bare }) => {
  const pull = ease.inOut(clamp((t - 28) / 36)), drift = ease.inOut(clamp((t - 64) / 126));
  const z = t < 64 ? lerp(lerp(1.7, 1.76, clamp(t / 28)), 0.84, pull) : lerp(0.84, 0.88, drift);
  const f: V = t < 64 ? lerpV([565, 1305], [560, 840], pull) : [560, 840 + 20 * drift];
  const sun = ease.out(clamp((t - REV1) / 10));
  const day = dayAt1(t);

  // ---- COUNTING: kneels facing left, scratching near his hand; looks up at the light 120-150; mark 366 from 160
  const lookUp = ease.inOut(clamp((t - 118) / 10)) * (1 - ease.inOut(clamp((t - 150) / 10)));
  const scr = t < 30 ? scratchWave(t) : t < REV1 ? scratchWave(t, 6) : t < 112 ? scratchWave(t, 19) * 0.5 : t >= 160 ? scratchWave(t - 160, 30) : 0;
  const cHand: V = [lerp(345, 352, scr) + Math.sin(t * 0.7) * 2, lerp(1268, 1310, scr) - 26 * lookUp];
  const cPose = reach({ ...kneelL, head: lerp(8, -38, lookUp), lean: lerp(14, -2, lookUp) }, CX, G, [cHand[0] + 30, cHand[1] + 28], [CX - 70, 1380], true, S);
  const cj = J(CX, G, cPose, true, S);

  // ---- YOU: notch 0 kneeling (0-30); then a foothold every 8 frames: his hands carve notch k, his feet stand 2.2 notches lower
  const NS = 8, top = NOTCH_Y.length - 1;
  const carve = (k: number) => (k === 0 ? clamp(t / 28) : clamp((t - (30 + (k - 1) * NS)) / 5));
  const cIdx = t < 30 ? 0 : Math.min(top, 1 + (t - 30) / NS);
  const fIdx = stepped(Math.max(-1, cIdx - 2.2)); // -1 = the floor
  const notchY = (x: number) => (x < 0 ? lerp(G, NOTCH_Y[0], x + 1) : lerp(NOTCH_Y[Math.min(top, Math.floor(x))], NOTCH_Y[Math.min(top, Math.floor(x) + 1)], x - Math.floor(x)));
  let yPose: Pose, yRoot: V, hN: V, hF: V, yOp = 1, ys = S;
  if (t < 30) {
    yRoot = [YX, G];
    const w = scratchWave(t);
    hN = [lerp(NX - 30, NX + 26, w), NOTCH_Y[0] + 2]; hF = [NX - 20, NOTCH_Y[0] + 30];
    yPose = reach(kneelR, YX, G, hN, hF, false, S);
  } else if (t < REV1 + 4) {
    const stand = ease.inOut(clamp((t - 30) / 7));
    const fy = notchY(fIdx);
    yRoot = [lerp(YX, 812, stand), fIdx < 0 ? G : fy];
    const k = Math.min(top, Math.floor(cIdx)), w = scratchWave(t, NS);
    const toBars = clamp((t - 84) / 6);
    hN = lerpV([lerp(NX - 26, NX + 22, w), NOTCH_Y[k] + 2], [WIN.x + WIN.w * 0.5, WIN.y + WIN.h * 0.62], toBars);
    hF = lerpV([NX - 12, NOTCH_Y[Math.max(0, k - 1)] + 4], [WIN.x + WIN.w * 0.75, WIN.y + WIN.h * 0.66], toBars);
    const yank = t >= 88 && t < REV1 + 2 ? Math.sin(((t - 88) / (REV1 + 2 - 88)) * Math.PI) : 0;
    const base = fIdx < -0.5 ? mixPose(kneelR, standR, stand) : climbP(fIdx);
    yPose = reach({ ...base, lean: base.lean - 14 * yank }, yRoot[0], yRoot[1], hN, hF, false, S);
  } else {
    // up onto the sill and out into the light
    const u = ease.inOut(clamp((t - (REV1 + 4)) / 26)), out = ease.in(clamp((t - 128) / 22));
    const r0 = lerpV([812, notchY(fIdx)], [WIN.x + WIN.w / 2, WIN.y + WIN.h + 4], u);
    yRoot = [r0[0], r0[1] - 60 * out];
    hN = [WIN.x + WIN.w - 10, WIN.y + 20]; hF = [WIN.x + 30, WIN.y + 30];
    ys = S * lerp(1, 0.86, u);
    yPose = reach(mixPose(climbP(0.5), { ...POSES.crouch(), hN: [0, 0], hF: [0, 0] }, u), yRoot[0], yRoot[1], hN, hF, false, ys);
    yOp = 1 - out;
  }
  const yj = J(yRoot[0], yRoot[1], yPose, false, ys);
  const tagK = Math.min(1.6, 1.15 / z);

  return (
    <g>
      <CellDefs />
      <g transform={cam(z, f[0], f[1])}>
        <Cell sun={sun} bars={1} barT={t + 96 - REV1} />
        <SunBeam a={sun} t={t} />
        {NOTCH_Y.map((y, k) => <Notch key={k} y={y} p={carve(k)} />)}
        {NOTCH_Y.map((y, k) => k > 0 && t >= 30 + (k - 1) * NS && t < 42 + (k - 1) * NS && <Dust key={k} f={t} f0={30 + (k - 1) * NS} at={[NX, y + 6]} n={5} seed={k + 3} />)}
        {[6, 25].map((a) => t >= a && t < a + 14 && <Dust key={a} f={t} f0={a} at={[NX, NOTCH_Y[0] + 6]} n={4} seed={a} />)}
        <Tallies n={day} />
        {/* COUNTING */}
        <Hero x={CX} y={G} s={S} look={CNT_LOOK} flip pose={cPose} />
        {(t < 112 || t >= 152) && <Spoon hand={cj.wN} tip={[cHand[0] - 4, cHand[1] - 10]} />}
        <LabelTag x={cj.head[0]} y={cj.head[1] - 70} who="counting" size={42 * tagK} />
        {sun > 0 && <Glow at={[cj.head[0], cj.head[1] + 40]} r={170} color={GOLD} a={0.18 * sun} />}
        {/* YOU */}
        <g opacity={yOp}>
          <Hero x={yRoot[0]} y={yRoot[1]} s={ys} look={YOU_LOOK} pose={yPose} />
          {t < 84 && <Spoon hand={yj.wN} tip={[hN[0] + 16, hN[1] - 2]} />}
          <LabelTag x={yj.head[0]} y={yj.head[1] - 72} who="you" gold={sun > 0.5} size={48 * tagK} />
          {sun > 0 && <Glow at={[yj.head[0], yj.head[1] + 60]} r={220} color={GOLD} a={0.35 * sun} />}
        </g>
      </g>
      {!bare && <Counter x={540} y={760} label="DAY" value={fmt(day)} size={80} c={t >= REV1 && t < 168 ? GOLD : "#f2f2f2"} k={bump(t, [19, REV1, 168])} />}
    </g>
  );
};

// ================================================================ S6
const kneelOld: Pose = { ...POSES.kneel(), lean: 34, head: 30, hN: [0, 0], hF: [0, 0], elbow: 1 };
const OX = 760; // the old man kneels near the footholds now: he has filled the wall up to them
export const Scene6: React.FC<{ t: number }> = ({ t }) => {
  const pull = ease.inOut(clamp((t - 76) / 42)), push = ease.inOut(clamp((t - 128) / 62));
  const z = t < 118 ? lerp(2.15, WIDE.z, pull) : lerp(WIDE.z, 1.02, push);
  const f: V = t < 118 ? lerpV([655, 1300], WIDE.f, pull) : lerpV(WIDE.f, [760, 1120], push);
  const shake = Math.sin(t * 1.9) * 2.2 + Math.sin(t * 3.7) * 1.2;
  // marks: three slow ones close up, then rest; looks up 108; drops the spoon 132; turns and reaches for the first foothold 142-178
  const scr = t < 70 ? scratchWave(t, 23) : 0;
  const look = ease.inOut(clamp((t - 108) / 14));
  const turn = ease.inOut(clamp((t - 142) / 16));
  const reachK = ease.inOut(clamp((t - 152) / 26));
  let pose: Pose, flip = true, hand: V;
  if (t < 142) {
    hand = [lerp(640, 648, scr) + shake * 0.6, lerp(1262, 1300, scr) + shake * 0.4 - 30 * look];
    pose = reach({ ...kneelOld, head: lerp(30, -30, look), lean: lerp(34, 14, look) }, OX, G, [hand[0] + 30, hand[1] + 28], [OX - 70, 1400], true, S);
  } else {
    flip = false;
    hand = lerpV([OX + 70, 1360], [NX - 6, NOTCH_Y[0] + 4 + shake * 0.3], reachK);
    pose = reach({ ...kneelOld, lean: lerp(14, 30, turn), head: lerp(-30, -14, turn) }, OX, G, hand, [OX + 40, 1400], false, S);
  }
  const j = J(OX, G, pose, flip, S);
  const sunK = 1 + 0.5 * ease.inOut(clamp((t - 166) / 20));
  const spoonFall = clamp((t - 132) / 8);
  let d = "";
  [[4, 26], [30, 52], [56, 78]].forEach(([a, b], i) => { if (t >= a) d += markD({ x: 600 + i * 11, y: 1262, diag: false, seed: 900 + i }, clamp((t - a) / (b - a))); });
  const day = t < 76 ? 18247 + (t >= 26 ? 1 : 0) + (t >= 52 ? 1 : 0) : 18250;
  return (
    <g>
      <CellDefs />
      <g transform={cam(z, f[0], f[1])}>
        <Cell sun={1} bars={0} barT={0} old />
        <Scratch d={ALL_MARKS} w={4} c="#9c9c95" />
        {d && <Scratch d={d} w={5} c="#e6e6de" />}
        {NOTCH_Y.map((y, k) => <Notch key={k} y={y} p={1} moss />)}
        <SunBeam a={sunK} t={t} fl={[470, 1010]} />
        {/* the cane against the wall */}
        <path d={`M560 ${G} L536 1250 Q532 1224 512 1226 Q498 1230 500 1246`} fill="none" stroke="#000" strokeWidth={14} strokeLinecap="round" />
        <path d={`M560 ${G} L536 1250 Q532 1224 512 1226 Q498 1230 500 1246`} fill="none" stroke="#7c7c82" strokeWidth={8} strokeLinecap="round" />
        <Hero x={OX} y={G} s={S} look={OLD_GREY} flip={flip} pose={pose} />
        {t < 132 && <Spoon hand={j.wN} tip={[hand[0] - 4, hand[1] - 10]} />}
        {t >= 132 && <Spoon hand={lerpV(j.wN, [OX - 60, G - 4], ease.in(spoonFall))} tip={lerpV(hand, [OX - 100, G - 2], ease.in(spoonFall))} />}
        <Glow at={j.wN} r={150} color={GOLD} a={0.3 * look * sunK} />
        <LabelTag x={j.head[0]} y={j.head[1] - 70} who="counting" size={42 * Math.min(1.5, 1.1 / z)} />
      </g>
      <Counter x={540} y={760} label="DAY" value={fmt(day)} size={80} c={t >= 76 ? RED : "#f2f2f2"} k={bump(t, [26, 52, 76])} />
    </g>
  );
};
