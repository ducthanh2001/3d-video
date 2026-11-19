// V5 "Don't wish it were easier. / Wish you were better.": a river flowing left -> right, two wooden rowboats side by side
// heading upstream (left). EASIER ships his oars, leans back with his hands behind his head and the current carries him away
// (his distance to the dock grows, red) until he drifts out of frame. BETTER rows one hard stroke per beat through a rapid; the
// camera travels with him, the dock comes in from the left, and on the flip his bow touches the gold-lit dock (0 m, gold).
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { Hero, Pose } from "../../kit/hero";
import { Glow } from "../../kit/fx";
import { BOLD, GOLD, RED } from "../samehours/StyleFrames";
import { BEAT, FLIP } from "./events";
import { INK, JJ, Num, Sweat, Tag, W, reachTo, rnd } from "./common";

const WL1 = 1010, WL2 = 1350, SN = 1.0, SF = 0.86, QB = 1.25, QE = 1.08, DOCK = -1050, PXM = 215, SB = 1560, BANK = 800;
const GAINS = [0, 300, 520, 760, 1050];
const bowB = (t: number) => {
  if (t >= FLIP) return DOCK;
  const n = Math.max(0, t / BEAT), i = Math.min(3, Math.floor(n)), f = ease.inOut(clamp((n - i) / 0.55));
  return -(GAINS[i] + (GAINS[i + 1] - GAINS[i]) * f);
};
const E0 = -330;
const driftE = (t: number) => { let d = 0; for (let k = 10; k < t; k++) d += 6.5 * ease.inOut(clamp((k - 10) / 16)); return d; };
const bowE = (t: number) => E0 - 30 * ease.inOut(clamp(t / 10)) + driftE(t);
const focusX = (t: number) => 138 + 0.82 * bowB(t);

/** a clinker-built wooden rowboat, bow to the left, 540 long at q = 1; (x, y) = bow tip at the waterline. inner = seat + inside, outer = side planks */
const Hull: React.FC<{ x: number; y: number; q: number; part: "inner" | "outer"; rot?: number }> = ({ x, y, q, part, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot} ${270 * q} 0) scale(${q})`}>
    {part === "inner"
      ? <g><path d="M0 -64 Q60 -58 140 -56 L540 -58 L540 -46 L10 -50 Z" fill="#3a2e24" stroke={INK} strokeWidth={2} />
          <rect x={250} y={-60} width={60} height={10} fill="#6a5440" stroke={INK} strokeWidth={2} /></g>
      : <g>
          <path d="M0 -66 Q70 -50 200 -48 L536 -50 L544 8 L70 8 Q20 -14 0 -66 Z" fill="url(#sg-wood)" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          {[-34, -18].map((yy) => <path key={yy} d={`M14 ${yy - 22} Q80 ${yy} 200 ${yy} L540 ${yy}`} fill="none" stroke="#3a2e22" strokeWidth={2.5} />)}
          <path d="M0 -66 Q70 -50 200 -48 L536 -50" fill="none" stroke="#c8a878" strokeWidth={5} />
          <rect x={530} y={-56} width={14} height={62} fill="#5a4636" stroke={INK} strokeWidth={2} />
        </g>}
  </g>
);

type Rower = { pose: Pose; hand: V; lock: V; blade: V; inWater: boolean };
/** one rowing stroke per beat: drive (pull) then recovery; seat at (sx, sy) on screen, figure faces right (toward the stern) */
const rowAt = (t: number, sx: number, sy: number, k: number, strong: number): Rower => {
  const ph = (((t / BEAT) % 1) + 1) % 1, drive = ph < 0.42;
  const u = drive ? ease.inOut(ph / 0.42) : 1 - ease.inOut((ph - 0.42) / 0.58);
  const lock: V = [sx + 60 * k, sy - 2];
  const catchP: V = [lock[0] + 84 * k, lock[1] - 40 * k], fin: V = [lock[0] - 50 * k, lock[1] - 58 * k];
  const hand: V = [lerp(catchP[0], fin[0], u), lerp(catchP[1], fin[1], u) + (drive ? 0 : 26 * k * Math.sin(Math.PI * u))];
  const lean = lerp(30, -26 * strong, u);
  const base: Pose = { hip: [0, -6], lean, head: lerp(14, -10, u), hN: [0, 0], hF: [0, 0], fN: [150, 34], fF: [142, 38], elbow: 1 };
  const pose = reachTo(base, sx, sy, hand, [hand[0] - 6, hand[1] + 4], false, k);
  const dv: V = [lock[0] - hand[0], lock[1] - hand[1]];
  const blade: V = [lock[0] + dv[0] * 1.7, lock[1] + dv[1] * 1.7];
  return { pose, hand, lock, blade, inWater: drive };
};
const Oar: React.FC<{ r: Rower; k: number }> = ({ r, k }) => {
  const dx = r.blade[0] - r.hand[0], dy = r.blade[1] - r.hand[1], ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <g>
      <line x1={r.hand[0]} y1={r.hand[1]} x2={r.blade[0]} y2={r.blade[1]} stroke={INK} strokeWidth={10 * k} strokeLinecap="round" />
      <line x1={r.hand[0]} y1={r.hand[1]} x2={r.blade[0]} y2={r.blade[1]} stroke="#c8a878" strokeWidth={6 * k} strokeLinecap="round" />
      <g transform={`translate(${r.blade[0]} ${r.blade[1]}) rotate(${ang})`}><rect x={-14} y={-9 * k} width={56 * k} height={18 * k} rx={6} fill="#b8946a" stroke={INK} strokeWidth={3} /></g>
      <circle cx={r.lock[0]} cy={r.lock[1]} r={6} fill="#8a8e96" stroke={INK} strokeWidth={2} />
    </g>
  );
};
const Splash: React.FC<{ at: V; t: number; seed: number; a?: number }> = ({ at, t, seed, a = 1 }) => (
  <g opacity={a}>{Array.from({ length: 7 }, (_, i) => { const r = rnd(seed * 7 + i + Math.floor(t / 3)), ang = -Math.PI * (0.15 + 0.7 * rnd(i + seed)); const d = 12 + 30 * r; return <circle key={i} cx={at[0] + Math.cos(ang) * d} cy={at[1] + Math.sin(ang) * d} r={3 + 3 * r} fill="#eef4f7" opacity={0.85} />; })}</g>
);

export const RiverScene: React.FC<{ t: number }> = ({ t }) => {
  const fx = focusX(Math.min(t, FLIP)), X = (w: number) => 540 + (w - fx);
  // ---- BETTER (near lane)
  const bb = bowB(t), inRapid = bb < -260 && bb > -760 && t < FLIP;
  const rot = inRapid ? Math.sin(t * 0.45) * 3 : 0;
  const seatB: V = [X(bb) + 285 * QB, WL2 - 44 * QB];
  let rB = rowAt(t, seatB[0], seatB[1], SN, 1);
  const docked = t >= FLIP;
    if (docked) {
    const br = Math.sin(t * 0.33) * 3;
    const rest: Pose = { hip: [0, -6], lean: -4 + br, head: -10, hN: [0, 0], hF: [0, 0], fN: [150, 34], fF: [142, 38], elbow: 1 };
    const lockP: V = [seatB[0] + 60, seatB[1] - 2];
    const hold: V = [lockP[0] - 40, lockP[1] - 30 + br];
    const pose = reachTo({ ...rest, head: -22 + br }, seatB[0], seatB[1], hold, [hold[0] - 6, hold[1] + 4], false, SN);
    rB = { pose, hand: hold, lock: lockP, blade: [lockP[0] + 40 * 1.7, lockP[1] + 32 * 1.7], inWater: false };
  }
  const jB = JJ(seatB[0], seatB[1], rB.pose, false, SN);
  // ---- EASIER (far lane)
  const be = bowE(t), seatE: V = [X(be) + 285 * QE, WL1 - 44 * QE];
  const easy = t >= 12;
  let rE = rowAt(Math.min(t, 11.9), seatE[0], seatE[1], SF, 1);
  if (easy) {
    const u = ease.inOut(clamp((t - 12) / 8));
    const lounge: Pose = { hip: [0, -6], lean: -34, head: -16, hN: [-26, -62], hF: [-36, -58], fN: [176, -30], fF: [168, -24], elbow: -1 };
    const pose = u < 1 ? { ...rE.pose, lean: lerp(rE.pose.lean, -34, u), head: lerp(rE.pose.head, -16, u), hN: [lerp(rE.pose.hN[0], -26, u), lerp(rE.pose.hN[1], -62, u)] as V, hF: [lerp(rE.pose.hF[0], -36, u), lerp(rE.pose.hF[1], -58, u)] as V, fN: [lerp(150, 176, u), lerp(34, -30, u)] as V, fF: [lerp(142, 168, u), lerp(38, -24, u)] as V, elbow: u > 0.5 ? -1 : 1 } : lounge;
    const lock: V = [seatE[0] + 52 * SF / SN, seatE[1] - 2];
    rE = { pose, hand: [lock[0] + 70, lock[1] - 4], lock, blade: [lock[0] - 150, lock[1] + 14], inWater: false };
  }
  const jE = JJ(seatE[0], seatE[1], rE.pose, false, SF);
  const dB = Math.max(0, (bb - DOCK) / PXM), dE = (be - DOCK) / PXM;
  const eRed = clamp((dE - (E0 - DOCK) / PXM - 0.2) / 0.3);
  const dockGlow = 0.3 + 0.35 * ease.out(clamp((t - FLIP) / 8));
  return (
    <g>
      {/* far bank */}
      <rect x={0} y={0} width={1080} height={1920} fill="#060708" />
      {Array.from({ length: 12 }, (_, i) => { const x = ((((i * 150 - fx * 0.5) % 1800) + 1800) % 1800) - 300, h = 90 + rnd(i) * 70; return <path key={i} d={`M${x} ${BANK} L${x + 10} ${BANK - h * 0.4} Q${x - 50} ${BANK - h * 0.5} ${x + 20} ${BANK - h} Q${x + 90} ${BANK - h * 0.5} ${x + 30} ${BANK - h * 0.4} L${x + 40} ${BANK} Z`} fill="#16181a" stroke="#202326" strokeWidth={2} />; })}
      <rect x={0} y={BANK - 6} width={1080} height={12} fill="#2a2c2e" />
      {/* water */}
      <rect x={0} y={BANK + 4} width={1080} height={SB - BANK} fill="url(#sg-river)" />
      {Array.from({ length: 26 }, (_, i) => { const lane = i % 6, y = BANK + 40 + lane * 120 + (i % 4) * 9, x = ((((i * 211 + t * 8 - fx) % 1500) + 1500) % 1500) - 200; return <line key={i} x1={x} y1={y} x2={x + 70 + (i % 3) * 40} y2={y} stroke="#9fb4c2" strokeWidth={3} opacity={0.28} strokeLinecap="round" />; })}
      {/* the rapid in the near lane */}
      {[[-340, 0], [-430, 1], [-520, 2], [-610, 3], [-480, 4]].map(([wx, i]) => { const x = X(wx), y = WL2 + 18 + (i % 2) * 16; return <g key={i}><path d={`M${x - 34} ${y + 6} Q${x - 20} ${y - 26} ${x + 6} ${y - 20} Q${x + 30} ${y - 18} ${x + 38} ${y + 6} Z`} fill="#2e3034" stroke={INK} strokeWidth={3} />{Array.from({ length: 5 }, (_, k) => <ellipse key={k} cx={x + 40 + k * 14 + ((t * 3 + k * 7) % 14)} cy={y - 2 + Math.sin(t * 0.6 + k) * 3} rx={14} ry={5} fill="#eef4f7" opacity={0.75} />)}</g>; })}
      {Array.from({ length: 14 }, (_, i) => { const x = X(-300 - i * 26) + Math.sin(t * 0.5 + i) * 6, y = WL2 + 4 + (i % 3) * 10; return <path key={i} d={`M${x - 16} ${y} q8 -10 16 0 q8 -10 16 0`} fill="none" stroke="#eef4f7" strokeWidth={3} opacity={0.7} />; })}
      {/* the dock */}
      <Glow at={[X(DOCK - 60), WL2 - 140]} r={360} color={GOLD} a={dockGlow} />
      <rect x={X(DOCK) - 700} y={WL2 + 6} width={700} height={40} fill={GOLD} opacity={0.12 * (dockGlow / 0.65)} />
      {[0, 150, 300, 450].map((o) => <rect key={o} x={X(DOCK) - 22 - o} y={WL2 - 84} width={22} height={130} fill="#4a3a2c" stroke={INK} strokeWidth={3} />)}
      <rect x={X(DOCK) - 720} y={WL2 - 88} width={706} height={28} fill="url(#sg-wood)" stroke={INK} strokeWidth={3} />
      {Array.from({ length: 10 }, (_, i) => <line key={i} x1={X(DOCK) - 30 - i * 70} y1={WL2 - 88} x2={X(DOCK) - 30 - i * 70} y2={WL2 - 60} stroke="#3a2e22" strokeWidth={2} />)}
      <rect x={X(DOCK - 60) - 7} y={WL2 - 350} width={14} height={264} fill="#3a2e24" stroke={INK} strokeWidth={2} />
      <path d={`M${X(DOCK - 60) - 20} ${WL2 - 366} h40 l-6 44 h-28 Z`} fill="#ffd77a" stroke={INK} strokeWidth={3} />
      <Glow at={[X(DOCK - 60), WL2 - 346]} r={120} color={GOLD} a={0.7} />
      {/* EASIER (far lane) */}
      <Hull x={X(be)} y={WL1} q={QE} part="inner" />
      <Hero x={seatE[0]} y={seatE[1]} s={SF} look={BOLD} pose={rE.pose} shadow={0} />
      {!easy && <Oar r={rE} k={SF} />}
      {easy && <line x1={rE.hand[0]} y1={rE.hand[1]} x2={rE.blade[0]} y2={rE.blade[1]} stroke="#c8a878" strokeWidth={6} />}
      <Hull x={X(be)} y={WL1} q={QE} part="outer" />
      <rect x={X(be) - 20} y={WL1 + 4} width={600} height={34} fill="url(#sg-river)" opacity={0.85} />
      {!easy && rE.inWater && <Splash at={rE.blade} t={t} seed={2} />}
      {/* BETTER (near lane) */}
      <Hull x={X(bb)} y={WL2} q={QB} part="inner" rot={rot} />
      <Hero x={seatB[0]} y={seatB[1]} s={SN} look={BOLD} pose={rB.pose} shadow={0} />
      <Oar r={rB} k={SN} />
      <Hull x={X(bb)} y={WL2} q={QB} part="outer" rot={rot} />
      <rect x={X(bb) - 20} y={WL2 + 8} width={720} height={40} fill="url(#sg-river)" opacity={0.85} />
      {!docked && rB.inWater && <Splash at={[rB.blade[0], WL2 + 4]} t={t} seed={5} />}
      {inRapid && <Splash at={[X(bb) + 10, WL2 - 20]} t={t} seed={9} />}
      {!docked && <Sweat t={t} head={jB.head} dir={1} every={9} seed={2} s={0.8} />}
      {docked && <Glow at={[jB.sh[0], jB.sh[1]]} r={240} color={GOLD} a={0.25} />}
      {/* labels + distance to the dock */}
      <Tag x={jE.head[0]} y={jE.head[1] - 56} s="EASIER" size={34} />
      <Tag x={jB.head[0]} y={jB.head[1] - 60} s="BETTER" size={36} />
      {(() => { const x = Math.min(1000, jE.head[0] - 130), pinned = jE.head[0] - 130 > 1000; return <Num x={x} y={jE.head[1] - 6} s={`${pinned ? "" : "← "}${dE.toFixed(1)} m${pinned ? " →" : ""}`} c={eRed > 0.5 ? RED : W} size={46} anchor={pinned ? "end" : "middle"} />; })()}
      <Num x={jB.head[0] - 150} y={jB.head[1] + 4} s={docked ? "0 m" : `← ${dB.toFixed(1)} m`} c={docked ? GOLD : W} size={docked ? 64 : 50} pop={docked ? 1 + 0.25 * Math.max(0, 1 - (t - FLIP) / 7) : 1} />
      {/* near bank */}
      <rect x={0} y={SB} width={1080} height={400} fill="#0e0f10" />
      {Array.from({ length: 30 }, (_, i) => { const x = ((((i * 47 - fx) % 1500) + 1500) % 1500) - 200; return <line key={i} x1={x} y1={SB + 4} x2={x + 6 + (i % 3) * 4} y2={SB - 40 - (i % 4) * 14} stroke="#2a2c2a" strokeWidth={4} strokeLinecap="round" />; })}
    </g>
  );
};
