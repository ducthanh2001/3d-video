// V6 "Make hay / while the sun shines."  Two stacked frames under one sky (sun top right, fixed where V5's sun was).
// Top NAPS: a man naps on his back on a loose haystack, hands behind his head, one crossed leg swinging.
// Bottom BALES: a man carries bales (string-tied blocks, about hip height) from a field pile onto a stack under a lean-to
// roof, one per beat (5, 6, 7 at local 19/38/57); from 19 a grey storm cloud rolls in from the left and its shadow crawls
// over the fields. Flip (local 76): the cloud covers the sun, lightning far off, slanting rain on both rows. Top: he jumps
// up and runs off holding his head; the hay darkens, slumps and runs with water. Bottom: he throws bale 8 onto the stack
// on the beat and steps under the roof, hands on hips; his stack stays dry and gold.
// Camera: locked; only the cloud's shadow sweeps across.
import React from "react";
import { V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { HIP_H, Hero, POSES, Pose, mixPose, run, walk, STRIDE } from "../../kit/hero";
import { Glow } from "../../kit/fx";
import { GOLD } from "../samehours/StyleFrames";
import { J, reach } from "../pressure/Frames3";
import { Counter, DIM, LOOK, Tag, bump, rnd } from "./common";
import { SUN } from "./Surf";

const S6 = 0.8, GT = 1060, GB = 1500, SEP = 1100;
const BW = 130, BH = 54;
// stack under the roof: left column 740-870, right 870-1000; layers from the ground
const slot = (col: number, layer: number): V => [805 + col * 130, GB - BH / 2 - layer * BH];
const PILE: V[] = [[435, GB - BH * 1.5], [305, GB - BH * 1.5], [435, GB - BH / 2], [305, GB - BH / 2]]; // bales 5..8 in pick order
const TARGET: V[] = [slot(0, 1), slot(0, 2), slot(0, 3), slot(1, 3)]; // where bales 5..8 go
const STACK0: V[] = [slot(1, 0), slot(1, 1), slot(1, 2), slot(0, 0)]; // the 4 already stacked
const PLACE = [19, 38, 57, 76], START = [-34, 19, 38, 57];
const ROOF = { x0: 700, x1: 1080, y0: GB - 300, y1: GB - 330 };

const Bale: React.FC<{ c: V; rot?: number; wet?: number }> = ({ c, rot = 0 }) => (
  <g transform={`translate(${c[0]} ${c[1]}) rotate(${rot})`}>
    <rect x={-BW / 2} y={-BH / 2} width={BW} height={BH} rx={6} fill="url(#dy-hay)" stroke="#000" strokeWidth={3} />
    {Array.from({ length: 6 }, (_, i) => <line key={i} x1={-BW / 2 + 8 + i * 22} y1={-BH / 2 + 6} x2={-BW / 2 + 4 + i * 22} y2={BH / 2 - 6} stroke="#8a6418" strokeWidth={2} opacity={0.6} />)}
    {[-BW / 4, BW / 4].map((x) => <line key={x} x1={x} y1={-BH / 2} x2={x} y2={BH / 2} stroke="#3a2c10" strokeWidth={4} />)}
  </g>
);

/** the haystack on the top row: loose hay, gold; `wet` 0..1 greys it and slumps it */
const Stack: React.FC<{ wet: number; t: number }> = ({ wet, t }) => {
  const h = 135 - 34 * wet, x0 = 200, x1 = 640, xm = 420;
  const d = `M${x0} ${GT} Q${x0 + 40} ${GT - h * 0.85} ${xm} ${GT - h} Q${x1 - 40} ${GT - h * 0.85} ${x1} ${GT} Z`;
  return (
    <g>
      <path d={d} fill="url(#dy-hay)" stroke="#000" strokeWidth={3} />
      {wet > 0 && <path d={d} fill="url(#dy-wet)" opacity={wet} />}
      {Array.from({ length: 22 }, (_, i) => { const x = x0 + 30 + i * 18, top = GT - h * (1 - Math.pow((x - xm) / (xm - x0), 2)) + 8; return <line key={i} x1={x} y1={top} x2={x + (rnd(i) - 0.5) * 18} y2={top + 26 + rnd(i + 3) * 30} stroke={wet > 0.5 ? "#2a2620" : "#9a7020"} strokeWidth={2.5} opacity={0.7} />; })}
      {wet > 0.3 && Array.from({ length: 9 }, (_, i) => { const x = x0 + 40 + i * 45, k = ((t * 1.3 + i * 7) % 18) / 18; return <g key={`w${i}`} opacity={wet}><line x1={x} y1={GT - h * 0.5 + i % 3 * 8} x2={x + 3} y2={GT - 4} stroke="#9fb4c2" strokeWidth={2} opacity={0.5} /><circle cx={x + 3} cy={GT - 6 + k * 14} r={3} fill="#9fb4c2" opacity={1 - k} /></g>; })}
      {wet > 0.3 && <ellipse cx={xm} cy={GT + 6} rx={260 * wet} ry={7} fill="#7f97a6" opacity={0.35} />}
    </g>
  );
};

const Field: React.FC<{ g: number; top: number }> = ({ g, top }) => (
  <g>
    <rect x={0} y={g} width={1080} height={top} fill="#18181c" />
    <rect x={0} y={g - 2} width={1080} height={4} fill="#5a5a62" />
    {Array.from({ length: 30 }, (_, i) => <line key={i} x1={i * 37 + 10} y1={g} x2={i * 37 + 6 + (i % 3) * 3} y2={g - 8 - (i % 4) * 3} stroke="#6a6a50" strokeWidth={2} />)}
  </g>
);

const Cloud: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-330 70 Q-360 10 -280 -6 Q-270 -90 -170 -84 Q-130 -160 -30 -130 Q40 -190 130 -128 Q230 -150 250 -60 Q350 -50 340 40 Q330 90 250 90 L-280 96 Q-330 96 -330 70 Z" fill="#3e4048" stroke="#5a5c64" strokeWidth={5} />
    <path d="M-300 80 Q0 120 320 70 L320 96 L-300 100 Z" fill="#2a2c32" />
  </g>
);

// ---------------------------------------------------------------- the bale worker
const H = HIP_H;
const akimbo: Pose = { hip: [0, -H], lean: -2, head: -6, hN: [-14, 96], hF: [-20, 94], elbow: 1, fN: [26, 0], fF: [-24, 0] };
const worker = (t: number) => {
  // which cycle
  let k = 0;
  while (k < 3 && t >= PLACE[k]) k++;
  const P = PLACE[k], S = START[k], u = clamp((t - S) / (P - S));
  const grab = PILE[k], tgt = TARGET[k];
  const gx = grab[0] + 125, sx = 640;
  let x = sx, flip = false, pose: Pose = POSES.stand(), bale: V | null = null, rot = 0;
  if (t >= 76) {
    // the last bale is up; he steps in under the roof and stands, hands on hips
    const w = ease.inOut(clamp((t - 80) / 14)), xs = lerp(640, 690, w);
    return { x: xs, flip: false, pose: w > 0 && w < 1 ? walk((xs - 640) / (2 * STRIDE * S6)) : t < 80 ? mixPose(POSES.armsUp(), akimbo, clamp((t - 76) / 4)) : akimbo, bale: null as V | null, rot: 0 };
  }
  if (u < 0.26) { // walk back to the pile
    const w = ease.inOut(u / 0.26); x = lerp(sx, gx, w); flip = true; pose = walk(Math.abs(x - sx) / (2 * STRIDE * S6));
  } else if (u < 0.47) { // bend and take hold
    const w = ease.inOut((u - 0.26) / 0.21); x = gx; flip = true;
    pose = reach({ hip: [0, -H + 40 * w + (grab[1] > GB - BH ? 20 * w : 0)], lean: 20 + 34 * w, head: 20, hN: [0, 0], hF: [0, 0], fN: [40, 0], fF: [-40, 0], elbow: 1 }, x, GB, lerpV([x - 60, GB - 200], [grab[0] + 54, grab[1] - 14], w), lerpV([x - 50, GB - 190], [grab[0] + 40, grab[1] - 20], w), true, S6);
    if (w > 0.95) bale = grab;
  } else if (u < 0.68) { // lift it to the chest and turn round
    const w = ease.inOut((u - 0.47) / 0.21); x = gx; flip = w < 0.5;
    const chest: V = flip ? [x - 70, GB - 175] : [x + 70, GB - 175];
    const b: V = lerpV(grab, chest, w);
    bale = b;
    pose = reach({ hip: [0, -H + 30 * (1 - w)], lean: 30 * (1 - w) + 8, head: 6, hN: [0, 0], hF: [0, 0], fN: [30, 0], fF: [-30, 0], elbow: 1 }, x, GB, [b[0] + (flip ? 50 : -50), b[1] - 16], [b[0] + (flip ? 40 : -40), b[1] - 10], flip, S6);
  } else if (u < 0.92) { // carry it to the stack
    const w = ease.inOut((u - 0.68) / 0.24); x = lerp(gx, sx, w);
    bale = [x + 70, GB - 178];
    pose = reach({ ...walk(Math.abs(x - gx) / (2 * STRIDE * S6), 0.8), lean: -6, head: 4, hN: [0, 0], hF: [0, 0] }, x, GB, [bale[0] - 50, bale[1] - 16], [bale[0] - 40, bale[1] - 10], false, S6);
  } else { // push it up onto its place (the last one is thrown up)
    const w = ease.inOut((u - 0.92) / 0.08);
    const b = lerpV([sx + 70, GB - 178], tgt, w);
    bale = b;
    if (k === 3) rot = -12 * Math.sin(w * Math.PI);
    pose = reach({ hip: [0, -H + 6], lean: 10, head: -14, hN: [0, 0], hF: [0, 0], fN: [40, 0], fF: [-44, -6], elbow: 1 }, sx, GB, k === 3 ? lerpV([b[0] - 50, b[1] - 16], [sx + 80, GB - 360], w) : [b[0] - 60, b[1] - 10], k === 3 ? lerpV([b[0] - 40, b[1] - 10], [sx + 70, GB - 350], w) : [b[0] - 56, b[1] + 6], false, S6);
  }
  return { x, flip, pose, bale, rot };
};

export const Scene6: React.FC<{ t: number }> = ({ t }) => {
  const rain = clamp((t - 75) / 3);
  const wet = ease.inOut(clamp((t - 78) / 40));
  const cloudX = lerp(-420, SUN[0] + 20, ease.inOut(clamp((t - 19) / 57))) + Math.max(0, t - 76) * 1.5;
  const shadowX = cloudX + 250;
  const flash = t >= 76 && t < 82 ? (t < 78 ? 1 : (82 - t) / 4) : 0;
  const placed = PLACE.filter((p) => t >= p).length;
  const count = 4 + placed;
  // ---------------- NAPS
  const lieBase: Pose = { ...POSES.lie(), head: 4, fN: [120 + 8 * Math.sin(t * 0.3), -74 + 6 * Math.sin(t * 0.3)], fF: [150, 58], hN: [0, 0], hF: [0, 0], elbow: -1 };
  const NR: V = [452, GT - 122];
  let nx = NR[0], ny = NR[1], nflip = false, npose: Pose = lieBase, nrot = 0;
  if (t < 76) {
    const hd = J(NR[0], NR[1], lieBase, false, S6).head;
    npose = reach(lieBase, NR[0], NR[1], [hd[0] + 10, hd[1] + 30], [hd[0] - 18, hd[1] + 26], false, S6);
    nrot = -6;
  } else if (t < 84) {
    // jolts up, sits, jumps down off the left of the stack
    const u = ease.inOut((t - 76) / 8);
    nflip = true;
    nx = lerp(NR[0] - 120, 236, u); ny = lerp(GT - 112, GT, u) - Math.sin(u * Math.PI) * 50;
    npose = mixPose({ ...POSES.crouch(), hN: [6, -60], hF: [-6, -64], elbow: -1 }, { ...POSES.headInHands(), hN: [6, -60], hF: [-6, -64] }, u);
  } else {
    // runs off to the left, hands on his head
    nflip = true;
    nx = 236 - (t - 84) * 13; ny = GT;
    npose = { ...run((t - 84) * 13 / ((176 * 0.84) / 0.36) / S6), hN: [10, -66], hF: [-6, -64], elbow: -1, head: 18 };
  }
  // ---------------- BALES
  const w = worker(t);
  const flyB = t >= 76 ? null : w.bale;
  const roofMaskId = "dy-roofmask";
  return (
    <g>
      <defs>
        <mask id={roofMaskId}>
          <rect x={0} y={0} width={1080} height={1920} fill="#fff" />
          <path d={`M${ROOF.x0} ${ROOF.y0} L${ROOF.x1} ${ROOF.y1} L${ROOF.x1} ${GB} L${ROOF.x0 - 40} ${GB} Z`} fill="#000" />
        </mask>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#08080b" />
      <defs><linearGradient id="dy-shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity={0.55} /><stop offset="0.75" stopColor="#000" stopOpacity={0.55} /><stop offset="1" stopColor="#000" stopOpacity={0} /></linearGradient></defs>
      {/* the sky with the sun (top row) */}
      <Glow at={SUN} r={620} color={GOLD} a={0.24 * (1 - 0.8 * rain)} />
      <circle cx={SUN[0]} cy={SUN[1]} r={70} fill="#ffd98a" />
      <Cloud x={cloudX} y={SUN[1] - 30} />
      {flash > 0 && <path d={`M200 ${SUN[1] + 40} l-26 60 l24 -6 l-30 70 l20 -4 l-24 54`} fill="none" stroke="#f4f6ff" strokeWidth={5} opacity={flash} />}
      {/* top row: NAPS */}
      <Field g={GT} top={SEP - GT} />
      {t >= 19 && <rect x={-100} y={GT - 4} width={Math.max(0, shadowX + 100)} height={SEP - GT + 4} fill="url(#dy-shade)" />}
      <Stack wet={wet} t={t} />
      <Hero x={nx} y={ny} s={S6} look={LOOK} flip={nflip} pose={npose} rot={nrot} shadow={t < 76 ? 0 : 0.3} />
      {/* bottom row: BALES */}
      <rect x={0} y={SEP} width={1080} height={4} fill="#3a3a42" />
      <rect x={0} y={SEP + 4} width={1080} height={GB - SEP - 4} fill="#0d0d10" />
      <Field g={GB} top={420} />
      {t >= 19 && <rect x={-100} y={GB - 4} width={Math.max(0, shadowX - 60 + 100)} height={40} fill="url(#dy-shade)" />}
      {/* the lean-to */}
      <rect x={ROOF.x0 + 8} y={ROOF.y0} width={12} height={GB - ROOF.y0} fill="#3a3a42" stroke="#000" strokeWidth={2} />
      <rect x={1040} y={ROOF.y1} width={14} height={GB - ROOF.y1} fill="#3a3a42" stroke="#000" strokeWidth={2} />
      <rect x={720} y={ROOF.y1 + 10} width={340} height={GB - ROOF.y1 - 10} fill="#141418" />
      {STACK0.map((c, i) => <Bale key={i} c={c} />)}
      {TARGET.map((c, i) => t >= PLACE[i] && <Bale key={`t${i}`} c={c} />)}
      {PILE.map((c, i) => t < START[i] + (PLACE[i] - START[i]) * 0.46 && <Bale key={`p${i}`} c={c} />)}
      <path d={`M${ROOF.x0 - 40} ${ROOF.y0 + 10} L${ROOF.x1} ${ROOF.y1} L${ROOF.x1} ${ROOF.y1 - 18} L${ROOF.x0 - 40} ${ROOF.y0 - 8} Z`} fill="#4a4a52" stroke="#000" strokeWidth={3} />
      <Hero x={w.x} y={GB} s={S6} look={LOOK} flip={w.flip} pose={w.pose} />
      {flyB && <Bale c={flyB} rot={w.rot} />}
      {/* the rain: everywhere except under the roof */}
      {rain > 0 && <g mask={`url(#${roofMaskId})`} opacity={rain}>
        <rect x={0} y={620} width={1080} height={GB - 620} fill="#000" opacity={0.18} />
        {Array.from({ length: 90 }, (_, i) => { const x0 = rnd(i) * 1300 - 150, y = 620 + ((rnd(i + 50) * 900 + t * 46) % 900); return <line key={i} x1={x0} y1={y} x2={x0 + 14} y2={y + 46} stroke="#b9c6d0" strokeWidth={2.5} opacity={0.55} />; })}
      </g>}
      {flash > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#dfe6ff" opacity={0.05 * flash} />}
      <Tag x={110} y={690} s="NAPS" c={DIM} size={40} />
      <Tag x={124} y={SEP + 70} s="BALES" c={DIM} size={40} />
      <Counter x={880} y={ROOF.y1 - 24} label="BALES" value={`${count}`} c={GOLD} size={52} k={bump(t, PLACE)} />
    </g>
  );
};
