// V5 "If not now, / when?"  The surf scene of "Your idea won't wait." (idea/Film.tsx Scene3: waveD, lipD, facePt, rideP,
// Board, SURF pose, wake trail, paddling), re-staged: he sits astride his board facing out to sea; on each beat a swell lifts
// him and rolls on under the board (WAVES SKIPPED 1 -> 4); a big dark wave rises behind them; flip (local 76): he turns the
// board to the shore, lies down, paddles twice, the wave lifts the tail, he pops up (95) and rides down the face (114)
// throwing a gold-rimmed arc of spray (low sun behind).
// World coordinates follow the idea scene (shore on the LEFT, waves travel left); the whole sea is drawn MIRRORED so on
// screen the wave runs to the right and the camera pans right with the rider. The sun stays fixed on screen (match cut to V6).
import React from "react";
import { V, clamp, ease, lerp, track } from "../../kit/core";
import { Hero, POSES, Pose, mixPose } from "../../kit/hero";
import { Glow } from "../../kit/fx";
import { GOLD } from "../samehours/StyleFrames";
import { Counter, DIM, LOOK, cam } from "./common";

export const SUN: V = [858, 905]; // screen position of the low sun (V5) = the sun of V6
const SL = 1250, S5 = 0.86, SX = 640;
// ---------------------------------------------------------------- the big wave (idea film shapes)
const waveD = (cx: number, h: number) => `M${cx + 1.6 * h} ${SL} Q${cx + 0.7 * h} ${SL} ${cx + 0.05 * h} ${SL - h} C${cx - 0.12 * h} ${SL - 1.04 * h} ${cx - 0.3 * h} ${SL - 0.95 * h} ${cx - 0.28 * h} ${SL - 0.8 * h} Q${cx - 0.2 * h} ${SL - 0.83 * h} ${cx - 0.16 * h} ${SL - 0.72 * h} Q${cx - 0.3 * h} ${SL - 0.1 * h} ${cx - 1.1 * h} ${SL} Z`;
const lipD = (cx: number, h: number) => `M${cx + 0.05 * h} ${SL - h} C${cx - 0.12 * h} ${SL - 1.04 * h} ${cx - 0.3 * h} ${SL - 0.95 * h} ${cx - 0.28 * h} ${SL - 0.8 * h}`;
const Board: React.FC<{ c: V; rot: number; len?: number }> = ({ c, rot, len = 180 }) => (
  <g transform={`translate(${c[0]} ${c[1]}) rotate(${rot})`}>
    <path d={`M${-len / 2} 0 Q${-len / 2} -9 ${-len / 2 + 30} -9 L${len / 2 - 20} -9 Q${len / 2 + 6} -6 ${len / 2 + 6} 0 Q${len / 2 + 6} 6 ${len / 2 - 20} 9 L${-len / 2 + 30} 9 Q${-len / 2} 9 ${-len / 2} 0 Z`} fill="#e8e8ec" stroke="#000" strokeWidth={3} />
    <line x1={-len / 2 + 14} y1={0} x2={len / 2 - 6} y2={0} stroke="#8a8a92" strokeWidth={2} />
  </g>
);
const qb = (a: V, c: V, b: V, u: number): V => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]];
const W5 = { TURN: 76, LIE: 80, LIFT: 88, PUSH: 92, UP: 95, STAND: 114 };
const cxAt = (k: number) => 790 + 14 * (W5.PUSH - k);
const hAt = (k: number) => 460 * ease.inOut(clamp((k - 34) / 58));
const facePt = (k: number, p: number): V => { const c = cxAt(k), h = hAt(k); return qb([c - 0.16 * h, SL - 0.72 * h], [c - 0.3 * h, SL - 0.1 * h], [c - 1.1 * h, SL], p); };
const rideP = (k: number) => track(k, [{ f: W5.LIFT, v: 0.66 }, { f: W5.UP, v: 0.52 }, { f: 104, v: 0.74 }, { f: W5.STAND, v: 0.36 }, { f: 124, v: 0.72 }, { f: 134, v: 0.42 }]);
const ridePos = (k: number): V => facePt(k, rideP(k));
const SURF: Pose = { hip: [0, -130], lean: 6, head: -6, hN: [112, 34], hF: [-112, 6], fN: [64, 0], fF: [-64, 0], elbow: 1 };
const PUSHUP: Pose = { hip: [0, -46], lean: -72, head: -6, hN: [-24, 64], hF: [-12, 64], fN: [150, -8], fF: [140, -8], elbow: 1 };
const CROUCH: Pose = { hip: [0, -92], lean: 32, head: -10, hN: [44, 40], hF: [22, 52], fN: [42, 0], fF: [-50, 0], elbow: 1 };
const SITB = (t: number): Pose => ({ hip: [0, -14], lean: -2 + Math.sin(t * 0.2) * 2, head: -8, hN: [36, 92], hF: [24, 96], fN: [52, 72], fF: [40, 80], elbow: 1 });
const paddle = (k: number): Pose => ({ ...POSES.lie(), hN: [-10 + 44 * Math.sin(k), 58], hF: [-10 - 44 * Math.sin(k), 58] });

// ---------------------------------------------------------------- the swells he lets go (peak under him 4 frames after each beat)
const SWELLS = [4, 23, 42, 61];
const swellY = (x: number, t: number) => {
  let y = 0;
  for (const tk of SWELLS) { const c = SX - 13 * (t - tk), d = Math.abs(x - c); if (d < 240) y += 64 * (0.5 + 0.5 * Math.cos((Math.PI * d) / 240)); }
  return SL - y;
};
const surfacePath = (t: number, bottom: number) => {
  let d = "";
  for (let x = -600; x <= 1900; x += 20) d += `${x === -600 ? "M" : "L"}${x} ${swellY(x, t).toFixed(1)} `;
  return `${d}L1900 ${bottom} L-600 ${bottom} Z`;
};

export const Scene5: React.FC<{ t: number }> = ({ t }) => {
  const cx = cxAt(t), h = hAt(t);
  let sx = SX, sy = swellY(SX, t) - 4, flip = false, pose: Pose = SITB(t), brot = 0, rot = 0;
  const slope = (x: number) => (Math.atan2(swellY(x + 30, t) - swellY(x - 30, t), 60) * 180) / Math.PI;
  if (t < W5.TURN) { brot = slope(SX); }
  else if (t < W5.LIE) {
    // swings the board round to face the shore
    const u = ease.inOut((t - W5.TURN) / (W5.LIE - W5.TURN));
    flip = u < 0.5; pose = SITB(t); brot = 0;
  } else if (t < W5.LIFT) {
    const u = ease.inOut((t - W5.LIE) / (W5.LIFT - W5.LIE));
    pose = mixPose(POSES.lie(), paddle(t * 0.75), clamp(u * 3)); sx = SX - 50 * u; sy = SL - 8; brot = 0;
  } else if (t < W5.PUSH) {
    const u = ease.inOut((t - W5.LIFT) / (W5.PUSH - W5.LIFT)), f = ridePos(t);
    sx = lerp(SX - 50, f[0], u); sy = lerp(SL - 8, f[1], u); pose = paddle(t * 0.75); brot = -10 * u;
  } else if (t < W5.UP + 4) {
    const u = (t - W5.PUSH) / (W5.UP + 4 - W5.PUSH);
    [sx, sy] = ridePos(t);
    pose = u < 0.5 ? mixPose(POSES.lie(), PUSHUP, ease.inOut(u * 2)) : mixPose(CROUCH, CROUCH, 1); flip = u >= 0.5;
  } else {
    [sx, sy] = ridePos(t); flip = true;
    const st = ease.inOut(clamp((t - (W5.STAND - 12)) / 12));
    const nx = ridePos(t + 1), px = ridePos(t - 1); const turn = nx[1] - 2 * sy + px[1];
    pose = mixPose(CROUCH, { ...SURF, lean: SURF.lean + clamp(turn * 6, -14, 14) }, st);
  }
  const riding = t >= W5.PUSH;
  let bc: V;
  if (riding) {
    const nx = ridePos(t + 1), vx = nx[0] - sx, vy = nx[1] - sy;
    brot = t < W5.UP ? -10 : clamp((-Math.atan2(vy, Math.abs(vx) + 1e-3) * 180) / Math.PI * 0.7, -22, 22);
    bc = [sx, sy + 4];
    if (t >= W5.UP) { rot = -brot; pose = { ...pose, lean: pose.lean + brot }; }
  } else if (t >= W5.LIE) bc = [sx - 24, sy + 4];
  else bc = [sx + 34, sy - 4];
  const wake = t > W5.UP ? Array.from({ length: 12 }, (_, i) => { const k = t - i - 1; return k > W5.UP ? { p: ridePos(k), i } : null; }).filter(Boolean) as { p: V; i: number }[] : [];
  // camera: still while he waits; from the pop-up it follows him (on screen: a pan to the right)
  const fol = ease.inOut(clamp((t - W5.UP + 4) / 22));
  const fx = lerp(SX, sx + 40, fol);
  const skipped = t < 4 ? 0 : t < 23 ? 1 : t < 42 ? 2 : t < 61 ? 3 : 4;
  const spray = clamp((t - (W5.STAND - 2)) / 16);
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#06070a" />
      <Glow at={SUN} r={760} color={GOLD} a={0.2} />
      <circle cx={SUN[0]} cy={SUN[1]} r={70} fill="#ffd98a" opacity={0.95} />
      <g transform="translate(1080 0) scale(-1 1)">
        <g transform={cam(1, fx, SL, 540, 1150)}>
          <path d={surfacePath(t, 2400)} fill="url(#dy-sea)" />
          {Array.from({ length: 12 }, (_, i) => { const x = ((i * 240 + t * 1.6) % 2600) - 500; const y = SL + 30 + (i % 5) * 52; return <line key={i} x1={x} y1={y} x2={x + 110} y2={y} stroke="#4f6b7c" strokeWidth={3} opacity={0.45} />; })}
          <path d={surfacePath(t, 2400).split("L1900")[0]} fill="none" stroke="#5d8597" strokeWidth={4} opacity={0.7} />
          {h > 4 && <g><path d={waveD(cx, h)} fill="url(#dy-wave)" />
            {wake.map(({ p, i }) => <circle key={i} cx={p[0] + 30} cy={p[1] + 4} r={7 - i * 0.45} fill="#eef4f7" opacity={0.75 - i * 0.06} />)}
            <path d={lipD(cx, h)} fill="none" stroke="#f2f6f8" strokeWidth={11} strokeLinecap="round" opacity={0.92} />
            {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={cx - 0.28 * h + Math.sin(t * 0.5 + i) * 10 - i * 3} cy={SL - 0.8 * h + i * 9 + Math.cos(t * 0.4 + i) * 5} r={4 + (i % 3) * 2} fill="#f2f6f8" opacity={0.7} />)}</g>}
          <Board c={bc} rot={riding && flip ? brot + 180 : brot} len={184} />
          {riding && t > W5.UP && <Glow at={[sx, sy - 90]} r={210} color={GOLD} a={0.22} />}
          <Hero x={sx} y={sy} s={S5} look={LOOK} flip={flip} pose={pose} rot={rot} shadow={0} />
          {/* the water in front of his legs while he sits and paddles */}
          {!riding && <path d={surfacePath(t, 2400)} fill="url(#dy-sea)" opacity={0.55} />}
          {t >= W5.LIE && t < W5.UP && [0, 1].map((i) => { const k = (t * 0.75 + i * Math.PI) % (2 * Math.PI); return k < 1.4 ? <path key={i} d={`M${sx - 40 + i * 10} ${sy + 8} q8 -14 16 0`} fill="none" stroke="#eef4f7" strokeWidth={3} opacity={0.8} /> : null; })}
          {/* the arc of spray off the rail, rimmed gold by the low sun */}
          {spray > 0 && spray < 1 && Array.from({ length: 16 }, (_, i) => {
            const a = (-160 + i * 9) * Math.PI / 180, r = 40 + 150 * spray * (0.7 + (i % 3) * 0.15);
            const p: V = [sx + 60 + Math.cos(a) * r * -1, sy + 10 + Math.sin(a) * r + 120 * spray * spray];
            return <circle key={i} cx={p[0]} cy={p[1]} r={7 - 3 * spray} fill="#f2f6f8" stroke={GOLD} strokeWidth={2.5} opacity={1 - spray} />;
          })}
        </g>
      </g>
      {t >= 4 && <Counter x={540} y={840} label="WAVES SKIPPED" value={`${skipped}`} c={DIM} size={56} op={t < W5.TURN ? 1 : 1 - clamp((t - W5.TURN) / 10)} />}
    </g>
  );
};
