// V6 "Think you're too small to make a difference? / Try sleeping with a mosquito.": a big close-up of a real mosquito, a fast
// pull back to a dark bedroom at 3:12 AM. The sleeper swats once, pulls the blanket over his head, the mosquito dives to his ear.
// On the flip he sits bolt upright, the lamp goes on, he stands on the bed slapping the air, his own cheek, the wall; the
// clock runs on (4:05 AM). A gold YOU tag points at the mosquito.
import React from "react";
import { V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { Hero, POSES, Pose, mixPose } from "../../kit/hero";
import { Glow } from "../../kit/fx";
import { BOLD, GOLD, SANS } from "../samehours/StyleFrames";
import { FLIP } from "./events";
import { INK, JJ, Sweat, WARM, camT, reachTo } from "./common";

const GF = 1460, MT = 1342, HB = 236, BED1 = 730, ROOT: V = [490, MT];
const ROOMF: V = [450, 1150];

const mosAt = (t: number, head: V): V => {
  const wander: V = [560 + 40 * Math.sin(0.13 * t) + 18 * Math.sin(0.37 * t), 1110 + 26 * Math.sin(0.21 * t + 1) + 12 * Math.sin(0.5 * t)];
  if (t < 56) return wander;
  const ear: V = [318 + 6 * Math.sin(t * 1.3), 1268 + 5 * Math.cos(t * 1.7)];
  if (t < 72) return lerpV(wander, ear, ease.inOut((t - 56) / 16));
  if (t < FLIP) return ear;
  const a = (t - FLIP) * 0.33, circ: V = [head[0] + 80 * Math.cos(a) + 8 * Math.sin(t * 1.1), head[1] - 50 + 46 * Math.sin(a) + 6 * Math.cos(t * 1.3)];
  if (t < 84) return lerpV(ear, circ, ease.out((t - FLIP) / 8));
  return circ;
};
const Mosquito: React.FC<{ p: V; t: number; k?: number; flip?: boolean }> = ({ p, t, k = 1, flip }) => {
  const beat = Math.sin(t * 2.7);
  return (
    <g transform={`translate(${p[0]} ${p[1]}) scale(${(flip ? -1 : 1) * k} ${k})`}>
      {[-1, 0, 1].map((i) => <ellipse key={i} cx={10} cy={-9} rx={16} ry={4.5} transform={`rotate(${-28 + i * 16 + beat * 6} 0 -4)`} fill="#e8eef2" opacity={0.18} stroke="#cfd8de" strokeWidth={0.5} />)}
      {/* legs */}
      {[[-3, 1, -14, 10, -20, 24], [0, 2, -4, 14, -6, 28], [3, 2, 12, 12, 20, 27], [-2, 1, -16, 4, -26, 14], [1, 2, 6, 15, 10, 29], [4, 1, 18, 8, 30, 20]].map(([x0, y0, x1, y1, x2, y2], i) => <polyline key={i} points={`${x0},${y0} ${x1},${y1} ${x2},${y2}`} fill="none" stroke="#c8ccd2" strokeWidth={0.9} strokeLinejoin="round" />)}
      {/* abdomen, thorax, head, proboscis */}
      <path d="M3 -1 Q14 -6 26 -2 Q30 0 26 2 Q14 4 3 2 Z" fill="#8a8e96" stroke={INK} strokeWidth={0.8} transform="rotate(12 3 0)" />
      {[8, 13, 18, 23].map((x) => <line key={x} x1={x} y1={-4} x2={x} y2={3} stroke="#d8dce2" strokeWidth={1} transform="rotate(12 3 0)" />)}
      <ellipse cx={0} cy={-1} rx={5.5} ry={4.6} fill="#a8acb4" stroke={INK} strokeWidth={0.8} />
      <circle cx={-6.5} cy={0} r={3} fill="#6a6e76" stroke={INK} strokeWidth={0.7} />
      <line x1={-8.5} y1={1.2} x2={-24} y2={6} stroke="#c8ccd2" strokeWidth={0.9} />
      <path d="M-8 -2 q-4 -5 -9 -6 M-8 -1 q-5 -2 -10 -1" fill="none" stroke="#c8ccd2" strokeWidth={0.6} />
    </g>
  );
};

const LIE = (b: number): Pose => ({ ...POSES.lie(), hip: [0, -14 + b], hN: [20, 40], hF: [30, 40] });
const SITUP: Pose = { hip: [0, -14], lean: 4, head: -18, hN: [56, 30], hF: [48, 40], fN: [190, -12], fF: [184, -14], elbow: 1 };
const STAND_BED: Pose = { hip: [0, -188], lean: 4, head: -14, hN: [60, -60], hF: [-40, -70], fN: [26, 0], fF: [-26, 0], elbow: -1 };
const DEFEAT = (t: number): Pose => ({ hip: [0, -182], lean: 14, head: 26 + Math.sin(t * 0.2) * 3, hN: [34, -92], hF: [-6, -98], fN: [26, 0], fF: [-26, 0], elbow: -1 });

export const MosquitoScene: React.FC<{ t: number }> = ({ t }) => {
  const zp = ease.out(clamp(t / 56)), z = lerp(6, 1, zp);
  // ---- the man
  const x = ROOT[0], y = ROOT[1];
  let flip = false, pose: Pose = LIE(Math.sin(t * 0.12) * 1.5), cover = 0;
  const lamp = t >= FLIP;
  if (t >= 60 && t < 66) { const u = Math.sin(((t - 60) / 6) * Math.PI); pose = { ...pose, hN: lerpV([20, 40], [-40, -110], u) }; }
  if (t >= 66 && t < FLIP) cover = ease.inOut(clamp((t - 66) / 5));
  if (t >= FLIP && t < 80) { pose = mixPose(LIE(0), SITUP, ease.out((t - FLIP + 1) / 3)); }
  else if (t >= 80 && t < 86) { pose = mixPose(SITUP, STAND_BED, ease.inOut((t - 80) / 6)); }
  else if (t >= 86) pose = STAND_BED;
  const headNow = JJ(x, y, pose, flip, 1).head;
  // slaps: the air (82, 92), his own cheek (86), the wall (98-104)
  if (t >= 86 && t < 98) {
    const cheek = t < 92 ? ease.inOut(clamp((t - 84) / 2)) * (1 - ease.inOut(clamp((t - 89) / 3))) : 0;
    const air = Math.sin((t - 86) * 0.9);
    const hN: V = cheek > 0 ? lerpV([headNow[0] + 70, headNow[1] - 80], [headNow[0] + 26, headNow[1] + 4], cheek) : [headNow[0] + 60 + 40 * air, headNow[1] - 40 - 50 * Math.abs(air)];
    pose = reachTo({ ...STAND_BED, lean: 8 + 6 * air }, x, y, hN, [headNow[0] - 70 - 30 * air, headNow[1] - 60], false, 1);
  } else if (t >= 98 && t < 110) {
    flip = true; const u = Math.sin(clamp((t - 98) / 8) * Math.PI);
    pose = reachTo({ ...STAND_BED, lean: 10 + 20 * u, fN: [40, 0], fF: [-30, 0] }, x, y, lerpV([x - 60, y - 330], [262, 1086], u), [x + 40, y - 250], true, 1);
  } else if (t >= 110) { flip = true; pose = mixPose(STAND_BED, DEFEAT(t), ease.inOut((t - 110) / 8)); }
  const j = JJ(x, y, pose, flip, 1);
  const mos = mosAt(t, j.head);
  const focus = lerpV(mosAt(0, j.head), ROOMF, zp);
  // trail
  const trail = z < 2.6 ? Array.from({ length: 22 }, (_, i) => mosAt(t - 1 - i * 1.2, j.head)) : [];
  // clock
  const mins = 12 + Math.round(53 * clamp((t - FLIP) / 56)), hh = 3 + Math.floor(mins / 60), mm = mins % 60;
  const tag = ap(t, 106);
  const cheekHit = t >= 86 && t < 92, wallHit = t >= 102 && t < 107;
  return (
    <g transform={camT(z, focus)}>
      {/* room */}
      <rect x={-300} y={500} width={1700} height={GF - 500} fill={lamp ? "#16130f" : "#0c0c0f"} />
      <rect x={-300} y={GF} width={1700} height={400} fill="#121215" /><rect x={-300} y={GF - 2} width={1700} height={4} fill="#2e2e34" />
      <rect x={204} y={1030} width={110} height={84} fill="#16161a" stroke="#2c2c32" strokeWidth={4} transform={wallHit ? `rotate(${Math.sin(t * 3) * 3} 259 1072)` : undefined} />
      <path d="M216 1100 l26 -36 l20 22 l16 -14 l24 28 Z" fill="#26262c" transform={wallHit ? `rotate(${Math.sin(t * 3) * 3} 259 1072)` : undefined} />
      {lamp && <Glow at={[190, 1210]} r={560} color={WARM} a={0.28} />}
      {/* bedside table, clock, lamp */}
      <rect x={60} y={MT - 8} width={150} height={20} fill="#3a3a42" stroke={INK} strokeWidth={3} />
      <rect x={70} y={MT + 12} width={130} height={GF - MT - 12} fill="#26262c" stroke={INK} strokeWidth={3} />
      <line x1={80} y1={MT + 60} x2={190} y2={MT + 60} stroke={INK} strokeWidth={2} />
      <rect x={72} y={MT - 70} width={100} height={60} rx={8} fill="#1c1414" stroke={INK} strokeWidth={3} />
      <text x={122} y={MT - 29} textAnchor="middle" fontFamily='"Consolas", "Courier New", monospace' fontWeight={700} fontSize={30} fill="#ff4a3a">{`${hh}:${String(mm).padStart(2, "0")}`}</text>
      <text x={122} y={MT - 15} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={11} fill="#ff4a3a">AM</text>
      <rect x={186} y={MT - 30} width={8} height={22} fill="#4a4a52" />
      <path d={`M168 ${MT - 30} L212 ${MT - 30} L204 ${MT - 76} L176 ${MT - 76} Z`} fill={lamp ? "#ffe6b0" : "#4a4a52"} stroke={INK} strokeWidth={3} />
      {lamp && <Glow at={[190, MT - 56]} r={150} color={WARM} a={0.8} />}
      {/* bed */}
      <rect x={HB} y={1236} width={24} height={GF - 1236} rx={6} fill="#3a3a42" stroke={INK} strokeWidth={3} />
      <rect x={BED1 - 16} y={1310} width={20} height={GF - 1310} rx={5} fill="#3a3a42" stroke={INK} strokeWidth={3} />
      <rect x={HB + 24} y={MT + 46} width={BED1 - HB - 40} height={30} fill="#2e2e34" stroke={INK} strokeWidth={3} />
      <rect x={HB + 24} y={MT} width={BED1 - HB - 36} height={48} rx={10} fill="#8a8a92" stroke={INK} strokeWidth={3} />
      <path d={`M${HB + 30} ${MT} q10 -40 60 -38 q40 0 56 36 Z`} fill="#c8c8ce" stroke={INK} strokeWidth={3} />
      {/* the man + blanket */}
      {t < 86 && <Hero x={x} y={y} s={1} look={BOLD} flip={flip} pose={pose} shadow={0} />}
      {t < 80 && (() => { const l = lerp(HB + 120, HB + 34, cover), top = MT - 46 - 10 * cover;
        return <path d={`M${l} ${MT + 4} Q${l - 4} ${top} ${l + 50} ${top + 2} L${BED1 - 40} ${MT - 34} Q${BED1 - 6} ${MT - 30} ${BED1 - 8} ${MT + 30} L${l + 8} ${MT + 30} Z`} fill={lamp ? "#9a968c" : "#5e5e66"} stroke={INK} strokeWidth={3} />; })()}
      {t >= 80 && <path d={`M${x - 20} ${MT + 4} Q${x + 10} ${MT - 40} ${x + 70} ${MT - 30} L${BED1 - 40} ${MT - 20} Q${BED1 - 6} ${MT - 18} ${BED1 - 8} ${MT + 30} L${x - 10} ${MT + 30} Z`} fill="#9a968c" stroke={INK} strokeWidth={3} opacity={t < 86 ? 1 : 0} />}
      {t >= 86 && <path d={`M${HB + 40} ${MT + 6} Q${BED1 - 260} ${MT - 26} ${BED1 - 60} ${MT - 12} Q${BED1 - 10} ${MT - 4} ${BED1 - 12} ${MT + 30} L${HB + 40} ${MT + 30} Z`} fill="#9a968c" stroke={INK} strokeWidth={3} />}
      {t >= 86 && <Hero x={x} y={y} s={1} look={BOLD} flip={flip} pose={pose} shadow={0} />}
      {t >= FLIP && <Sweat t={t} head={j.head} dir={flip ? 1 : -1} every={8} seed={4} />}
      {cheekHit && <g>{[0, 60, 120, 180, 240, 300].map((a) => { const r = (a * Math.PI) / 180; return <line key={a} x1={j.head[0] + 30 + Math.cos(r) * 26} y1={j.head[1] + Math.sin(r) * 26} x2={j.head[0] + 30 + Math.cos(r) * 46} y2={j.head[1] + Math.sin(r) * 46} stroke="#fff" strokeWidth={4} strokeLinecap="round" />; })}</g>}
      {wallHit && <g>{[0, 60, 120, 180, 240, 300].map((a) => { const r = (a * Math.PI) / 180; return <line key={a} x1={262 + Math.cos(r) * 22} y1={1086 + Math.sin(r) * 22} x2={262 + Math.cos(r) * 42} y2={1086 + Math.sin(r) * 42} stroke="#fff" strokeWidth={4} strokeLinecap="round" />; })}</g>}
      {/* the mosquito + its zig-zag trail */}
      {trail.map((p, i) => i % 2 === 0 ? <circle key={i} cx={p[0]} cy={p[1]} r={2.6 / Math.max(1, z * 0.6)} fill="#c8ccd2" opacity={0.6 * (1 - i / 22)} /> : null)}
      <Mosquito p={mos} t={t} k={1.4} flip={mos[0] > mosAt(t - 1, j.head)[0]} />
      {tag > 0 && <g opacity={tag}>
        <line x1={mos[0] + 18} y1={mos[1] - 12} x2={mos[0] + 96} y2={mos[1] - 86} stroke={GOLD} strokeWidth={3} />
        <text x={mos[0] + 104} y={mos[1] - 92} fontFamily={SANS} fontWeight={800} fontSize={48} letterSpacing={3} fill={GOLD} stroke="#000" strokeWidth={6} paintOrder="stroke">YOU</text>
      </g>}
    </g>
  );
};
const ap = (t: number, a: number, d = 6) => ease.out(clamp((t - a) / d));
