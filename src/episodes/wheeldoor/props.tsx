// THE DOOR WAS NEVER LOCKED. Props (props agent): the 4 COMFORT ZONE running wheels (+ door hatch, generator, cables),
// the MY DREAM drawing, the boss's glass tower, the +1% PAY coin and the dream workshop on the hill.
// Everything is world-space (tl.ts coordinates, y down) and a pure function of t.
//
// DRAW ORDER (per wheel): <WheelBack id t/> -> <MyDream t part="wall"/> (YOU's wheel only) -> runner -> <WheelFront id t/>
//   then <MyDream t part="held" held={...}/> after YOU's body (in his hands from 470), <Coin t/>, <Tower t/>, <Workshop t/>.
//
// ROTATION: wheelAngle(id, t) is applied as a CLOCKWISE screen rotation (SVG +angle). That is the physical direction for a
// runner running RIGHT inside the wheel: his feet push the bottom of the rim to the LEFT, so the top moves right.
// (tl.ts's comment says "counter-clockwise, top moves left", which contradicts its own "rim moves left under his feet".)
import React from "react";
import { V, clamp, hash, lerp } from "../../kit/core";
import { INK } from "../../kit/props";
import { Glow, Particles } from "../../kit/fx";
import { dreamHeld } from "./you";
import { OTHER_HATCH_ANGLE, coinPath } from "./others";
import {
  AXLE_Y, B, BOSS_BALCONY, COIN, DOOR_ANGLE_STOP, EDGE_X, FILM, GOLD, PLATFORM_Y, R, RED, RIM_T, TOWER, WARM, WHEELS, WORKSHOP,
  WheelId, doorOpen, dreamFade, pathY, sm, towerFloors, towerPower, wheelAngle, wheelSpeed,
} from "./tl";

// ---------------------------------------------------------------- geometry
export const RIN = R - RIM_T; // running surface radius (the runner's feet)
export const RING_IN = 200; // inner edge of the side ring (the board that carries the red label)
export const DOOR_HALF = 0.55; // half the door sector (rad): at rest it spans 0 .. 1.1 rad below the horizontal (sill = you.tsx DOOR_SILL)
const OPEN_MAX = Math.PI - DOOR_ANGLE_STOP; // YOU: swing that makes the stopped hatch hang straight down into the gap
/** where each hatch centre rests once its wheel stops (rad below the horizontal, right side) */
const REST: Record<WheelId, number> = { you: DOOR_ANGLE_STOP, old: OTHER_HATCH_ANGLE, w1: OTHER_HATCH_ANGLE, w2: OTHER_HATCH_ANGLE };
/** frame each wheel comes to rest (its door then sits at DOOR_ANGLE_STOP, lower right, facing the gap) */
const STOP: Record<WheelId, number> = { you: 285, old: 622, w1: 612, w2: 612 };
const PI2 = Math.PI * 2;

const pt = (c: V, r: number, a: number): V => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
const rotAbout = (p: V, o: V, a: number): V => {
  const dx = p[0] - o[0], dy = p[1] - o[1], c = Math.cos(a), s = Math.sin(a);
  return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c];
};
/** annular sector from angle a0 to a1 (a1 > a0, clockwise on screen) */
const sector = (c: V, r0: number, r1: number, a0: number, a1: number) => {
  const lg = a1 - a0 > Math.PI ? 1 : 0;
  const p0 = pt(c, r1, a0), p1 = pt(c, r1, a1), p2 = pt(c, r0, a1), p3 = pt(c, r0, a0);
  return `M${p0[0]} ${p0[1]}A${r1} ${r1} 0 ${lg} 1 ${p1[0]} ${p1[1]}L${p2[0]} ${p2[1]}A${r0} ${r0} 0 ${lg} 0 ${p3[0]} ${p3[1]}Z`;
};
const arcPath = (c: V, r: number, a0: number, a1: number) => {
  const p0 = pt(c, r, a0), p1 = pt(c, r, a1);
  return `M${p0[0]} ${p0[1]}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p1[0]} ${p1[1]}`;
};
const deg = (a: number) => (a * 180) / Math.PI;
const uid = () => React.useId().replace(/:/g, "");

export const axleOf = (id: WheelId): V => [WHEELS[id].x, AXLE_Y];
/** the door sector's centre in wheel-local angle (so it lands at DOOR_ANGLE_STOP when the wheel stops) */
export const doorLocal = (id: WheelId) => REST[id] - wheelAngle(id, STOP[id]);
/** world point at wheel-LOCAL angle `ang` (rad) and radius r (default: the running surface) at time t */
export const rimPoint = (id: WheelId, ang: number, t: number, r = RIN): V => pt(axleOf(id), r, ang + wheelAngle(id, t));

/** the hatch's swing about its hinge (rad, + = clockwise = outward). v2.3: the other wheels' hatches stay SHUT all film
 *  (nobody leaves). YOU's follows tl.doorOpen: crack 286-294 under his hand, pushed wide 300-316, the boss's lever slams it
 *  shut 495-532, YOU KICKS it open 540-545 and it bangs against its stop with a small rebound. */
const KICK = B.kick, KICK_END = B.kick + 5;
export const doorSwing = (id: WheelId, t: number) => {
  if (id !== "you") return 0;
  const wob = t > 316 && t < 495 ? 0.06 * Math.sin((t - 316) * 0.45) * Math.exp(-(t - 316) / 9) : 0; // settles after the push
  const bang = t > KICK_END ? 0.2 * Math.sin((t - KICK_END) * 0.75) * Math.exp(-(t - KICK_END) / 5) : 0; // slam + rebound
  const o = doorOpen(t), f = o <= 0.18 ? o * 0.3 : lerp(0.054, 1, (o - 0.18) / 0.82); // 0.18 = a real CRACK (~8 deg)
  return OPEN_MAX * f + wob + bang;
};
/** door of any wheel in world space. `sill` = lower edge of the doorway on the running surface (toes go here),
 *  `top` = upper edge, `hinge` = hinge on the outer rim, `tip` = the hatch's free outer corner, open 0..1 */
export const doorOf = (id: WheelId, t: number) => {
  const o = axleOf(id), c = doorLocal(id) + wheelAngle(id, t), a1 = c - DOOR_HALF, a2 = c + DOOR_HALF;
  const hinge = pt(o, R, a2), sw = doorSwing(id, t);
  return { hinge, tip: rotAbout(pt(o, R, a1), hinge, sw), sill: pt(o, RIN, a2), top: pt(o, RIN, a1), angle: c, swing: sw, open: clamp(sw / OPEN_MAX) };
};
/** YOU's door: the opening line runs top -> sill (after 285: about (578, 970) -> (426, 1218)) */
export const doorWorld = (t: number) => doorOf("you", t);

// ---- the OPEN PADLOCK on every hatch latch: hangs from the hasp eye on the hatch's free edge, shackle unclipped.
// The other wheels' doors were never locked either (final shot). YOU's lock flies off its hasp when he kicks the door.
const HASP_R = 256, HASP_A = -0.035; // hasp eye: wheel-local radius + angle offset from the hatch's free edge (just past the seam)
const LOCK_S = 1.3, LOCK_L = 30 * LOCK_S; // drawing scale; pivot -> centre of the lock body (pendulum length)
const LOCK_FLY = KICK + 2; // YOU's padlock jumps off its hasp here
/** hasp eye in world space (moves with the wheel and with the hatch) */
const haspEye = (id: WheelId, t: number): V => {
  const d = doorOf(id, t), o = axleOf(id);
  return rotAbout(pt(o, HASP_R, d.angle - DOOR_HALF + HASP_A), d.hinge, d.swing);
};
const LOCK_SIM: Partial<Record<WheelId, number[]>> = {};
/** the lock's swing angle (rad from hanging straight down, + = body moves right): a damped pendulum on the moving eye */
const lockTheta = (id: WheelId, t: number) => {
  let a = LOCK_SIM[id];
  if (!a) {
    const arr: number[] = [];
    const g = 2.2, c = 0.16, n = 4, h = 1 / n; // px/frame^2 (1.75 m = 360 px), damping, substeps
    let th = 0, om = 0;
    const P = (f: number) => haspEye(id, Math.max(0, f));
    for (let f = 0; f <= FILM; f++) {
      arr.push(th);
      for (let k = 0; k < n; k++) {
        const u = f + k * h, p0 = P(u - h), p1 = P(u), p2 = P(u + h);
        const ax = (p2[0] - 2 * p1[0] + p0[0]) / (h * h), ay = (p2[1] - 2 * p1[1] + p0[1]) / (h * h);
        const al = -((g + ay) * Math.sin(th) + ax * Math.cos(th)) / LOCK_L - c * om;
        om += al * h; th += om * h;
        th = clamp(th, -1.5, 1.5);
      }
    }
    a = LOCK_SIM[id] = arr;
  }
  const f = clamp(t, 0, FILM), i = Math.floor(f), j = Math.min(FILM, i + 1);
  return a[i] + (a[j] - a[i]) * (f - i);
};
export type LockState = { pivot: V; body: V; rot: number; theta: number; attached: boolean; hidden: boolean };
/** a padlock in world space: `pivot` = hasp eye, `body` = centre of the lock body (aim ECUs here), `rot` = SVG deg,
 *  `attached` false once YOU's lock has been kicked off (then it tumbles into the gap; `hidden` when far below). */
export const padlockOf = (id: WheelId, t: number): LockState => {
  if (id === "you" && t >= LOCK_FLY) {
    const b0 = padlockOf(id, LOCK_FLY - 0.01).body, r0 = deg(-lockTheta(id, LOCK_FLY));
    const e1 = haspEye(id, LOCK_FLY), e0 = haspEye(id, LOCK_FLY - 1), m = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]) || 1;
    const vx = ((e1[0] - e0[0]) / m) * 11 + 5, vy = ((e1[1] - e0[1]) / m) * 11 - 12, s = t - LOCK_FLY;
    const body: V = [b0[0] + vx * s, b0[1] + vy * s + 1.1 * s * s];
    return { pivot: body, body, rot: r0 + 26 * s, theta: 0, attached: false, hidden: body[1] > 2700 };
  }
  const pivot = haspEye(id, t), th = lockTheta(id, t);
  return { pivot, body: [pivot[0] + LOCK_L * Math.sin(th), pivot[1] + LOCK_L * Math.cos(th)], rot: deg(-th), theta: th, attached: true, hidden: false };
};
/** YOU's padlock (ECU about 292-300 near (575, 1010)) */
export const padlockWorld = (t: number) => padlockOf("you", t);

/** hasp plate on the hatch (rides with it) + the staple on the fixed rim it would close over. World space. */
const Hasp: React.FC<{ id: WheelId; t: number }> = ({ id, t }) => {
  const d = doorOf(id, t), o = axleOf(id), a1 = d.angle - DOOR_HALF;
  const st0 = pt(o, HASP_R, a1 - 0.07);
  const plate = [0.13, 0.02].map((k) => rotAbout(pt(o, HASP_R, a1 + k), d.hinge, d.swing));
  const eye = haspEye(id, t);
  return (
    <g>
      {/* staple on the fixed ring (the hasp's slot would close over it) */}
      <circle cx={st0[0]} cy={st0[1]} r={6} fill="none" stroke={INK} strokeWidth={6} />
      <circle cx={st0[0]} cy={st0[1]} r={6} fill="none" stroke="#b3b8c0" strokeWidth={3} />
      {/* hasp strap with two screws and the eye at its end */}
      <line x1={plate[0][0]} y1={plate[0][1]} x2={eye[0]} y2={eye[1]} stroke={INK} strokeWidth={15} strokeLinecap="round" />
      <line x1={plate[0][0]} y1={plate[0][1]} x2={eye[0]} y2={eye[1]} stroke="#9aa0a8" strokeWidth={10} strokeLinecap="round" />
      {plate.map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r={2.2} fill="#3a3e45" />)}
      <circle cx={eye[0]} cy={eye[1]} r={5.5} fill="#1a1c21" stroke="#c9ced6" strokeWidth={2.5} />
    </g>
  );
};
/** the kick: splinters + dust bursting from YOU's latch at B.kick */
const KickBurst: React.FC<{ t: number }> = ({ t }) => {
  if (t < KICK || t > KICK + 40) return null;
  const at = haspEye("you", KICK);
  return (
    <g>
      <Particles f={t} f0={KICK + 1} n={12} at={at} seed={71} dir={70} cone={120} speed={[6, 15]} gravity={0.7} life={[16, 30]} spin={20}
        draw={(p) => <rect x={-9 * p.s} y={-2 * p.s} width={18 * p.s} height={4 * p.s} rx={1} fill="#9a7650" stroke={INK} strokeWidth={1.2} opacity={p.a} transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`} />} />
      <Particles f={t} f0={KICK + 1} n={14} at={at} seed={73} dir={60} cone={150} speed={[2, 7]} gravity={-0.03} drag={0.93} life={[20, 38]} spin={0} size={[1.5, 3]}
        draw={(p) => <circle cx={p.x} cy={p.y} r={(5 + p.t * 0.45) * p.s} fill="#cfc8bb" opacity={p.a * 0.28} />} />
      {t < KICK + 6 && <circle cx={at[0]} cy={at[1]} r={10 + (t - KICK) * 9} fill="none" stroke="#fff" strokeWidth={4} opacity={0.6 * (1 - (t - KICK) / 6)} />}
    </g>
  );
};
/** the OPEN padlock (local: hangs from the hasp eye at 0,0 along +y). Steel, keyhole, shackle popped open. */
export const Padlock: React.FC<{ id?: WheelId; t: number }> = ({ id = "you", t }) => {
  const l = padlockOf(id, t);
  if (l.hidden) return null;
  return (
    <g transform={l.attached ? `translate(${l.pivot[0]} ${l.pivot[1]}) rotate(${l.rot}) scale(${LOCK_S})` : `translate(${l.body[0]} ${l.body[1]}) rotate(${l.rot}) scale(${LOCK_S}) translate(0 -30)`}>
      {/* shackle: hooked over the eye, long leg into the body (right), short leg popped OUT above its hole (left) */}
      <path d="M7 22 L7 6 A7 7 0 0 0 -7 6 L-7 12" fill="none" stroke={INK} strokeWidth={7.5} strokeLinecap="round" />
      <path d="M7 22 L7 6 A7 7 0 0 0 -7 6 L-7 12" fill="none" stroke="#d5d9df" strokeWidth={4} strokeLinecap="round" />
      <path d="M5.5 20 L5.5 6" stroke="#ffffff" strokeWidth={1.2} opacity={0.7} />
      {/* body */}
      <rect x={-13} y={20} width={26} height={27} rx={5} fill={INK} />
      <rect x={-11.5} y={21.5} width={23} height={24} rx={4} fill="#8f959e" />
      <rect x={-11.5} y={21.5} width={7} height={24} rx={3} fill="#c4c9d0" opacity={0.75} />
      <rect x={4.5} y={21.5} width={7} height={24} rx={3} fill="#5c626b" opacity={0.6} />
      <line x1={-11} y1={26} x2={11} y2={26} stroke="#5c626b" strokeWidth={1.2} />
      {/* empty shackle hole (where the short leg should be locked) */}
      <ellipse cx={-7} cy={21.5} rx={3.4} ry={1.6} fill="#15171b" />
      {/* keyhole */}
      <circle cx={0} cy={33} r={3.3} fill="#15171b" />
      <path d="M-1.6 34 L-2.4 41 L2.4 41 L1.6 34 Z" fill="#15171b" />
    </g>
  );
};

/** generator box + cable route from each wheel's generator to the tower base (SVG path in world px) */
const CABLE_K: Record<WheelId, number> = { you: 0, old: 1, w1: 2, w2: 3 };
const plugAt = (id: WheelId): V => [TOWER.x1 - 34 - CABLE_K[id] * 26, PLATFORM_Y - 70];
export const cablePath = (id: WheelId) => {
  const x = WHEELS[id].x, y = PLATFORM_Y - 7 - CABLE_K[id] * 7, [px, py] = plugAt(id);
  return `M${x - 52} ${AXLE_Y + 66}C${x - 110} ${AXLE_Y + 80} ${x - 120} ${y} ${x - 190} ${y}L${px + 60} ${y}C${px + 20} ${y} ${px} ${y - 10} ${px} ${py}`;
};

// ---------------------------------------------------------------- palette (dark industrial night)
const WOOD_RING = "#33281f", WOOD_BAND = "#77593f", WOOD_HI = "#8c6d4f", WOOD_SEAM = "#1d150f", WOOD_DOOR = "#4b3b2d";
const STEEL = "#262a31", STEEL_HI = "#454b55", STEEL_LO = "#14161a";
const LABEL_FONT = '"Arial Black", "Segoe UI Black", Impact, Arial, sans-serif';
const HAND_FONT = '"Segoe Print", "Comic Sans MS", "Bradley Hand", cursive';

// ---------------------------------------------------------------- wheels
const standFeet = (id: WheelId): [number, number] => {
  const x = WHEELS[id].x;
  return [x - 235, Math.min(x + 235, EDGE_X - 26)];
};

const Beam: React.FC<{ a: V; b: V; w: number }> = ({ a, b, w }) => (
  <g strokeLinecap="round">
    <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={w + 6} />
    <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={STEEL} strokeWidth={w} />
    <line x1={a[0] - 2} y1={a[1] - 2} x2={b[0] - 2} y2={b[1] - 2} stroke={STEEL_HI} strokeWidth={w * 0.25} opacity={0.8} />
  </g>
);

/** the parts of the door hatch (in its CLOSED position; the caller rotates it about the hinge) */
const DoorPiece: React.FC<{ o: V; c: number; part: "ring" | "band" }> = ({ o, c, part }) => {
  const a1 = c - DOOR_HALF, a2 = c + DOOR_HALF;
  if (part === "ring") {
    return (
      <g>
        <path d={sector(o, RING_IN, RIN, a1, a2)} fill={WOOD_DOOR} stroke={INK} strokeWidth={4} />
        {[0.25, 0.5, 0.75].map((k) => { const a = lerp(a1, a2, k), p = pt(o, RING_IN, a), q = pt(o, RIN, a); return <line key={k} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={WOOD_SEAM} strokeWidth={2.5} />; })}
        {/* slat ends of the running surface on the hatch */}
        {Array.from({ length: 8 }, (_, i) => { const a = lerp(a1 + 0.04, a2 - 0.04, i / 7), p = pt(o, RIN - 16, a), q = pt(o, RIN, a); return <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={WOOD_HI} strokeWidth={7} opacity={0.55} />; })}
        {/* handle near the free end */}
        {(() => { const p = pt(o, (RING_IN + RIN) / 2, a1 + 0.12); return <g><circle cx={p[0]} cy={p[1]} r={9} fill="#9aa0a8" stroke={INK} strokeWidth={3} /><circle cx={p[0] - 2} cy={p[1] - 2} r={3} fill="#e8ebef" /></g>; })()}
      </g>
    );
  }
  return (
    <g>
      <path d={sector(o, RIN, R, a1, a2)} fill={WOOD_BAND} stroke={INK} strokeWidth={4} />
      {/* two hinge straps at the hinge end (a2) */}
      {[0.08, 0.3].map((k) => { const a = a2 - k, p = pt(o, RIN - 2, a), q = pt(o, R + 4, a); return <line key={k} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke="#9aa0a8" strokeWidth={9} strokeLinecap="round" />; })}
      {(() => { const p = pt(o, R, a2); return <circle cx={p[0]} cy={p[1]} r={8} fill="#c9ced6" stroke={INK} strokeWidth={3} />; })()}
    </g>
  );
};

/** BACK layer of a wheel (behind the runner): cable, A-frame stand, generator, spokes, hub, side ring with the red
 *  COMFORT ZONE labels, running-surface slats, the door hatch. */
export const WheelBack: React.FC<{ id: WheelId; t: number }> = ({ id, t }) => {
  const g = uid();
  const o = axleOf(id), x = o[0], rot = wheelAngle(id, t), d = doorLocal(id) + rot;
  const [fl, fr] = standFeet(id);
  const spd = Math.abs(wheelSpeed(id, t)), run = clamp(spd / 6);
  const dr = doorOf(id, t), frontBand = dr.swing < 0.45;
  const labels = [d + 1.84, d + 3.99]; // ring layout: door d±0.55, labels, dream at d-0.77
  const SPAN = 1.72, RB = 213;
  return (
    <g>
      <defs>
        <linearGradient id={`${g}l`} gradientUnits="userSpaceOnUse" x1={x} y1={AXLE_Y - R} x2={x} y2={AXLE_Y + R}>
          <stop offset="0" stopColor="#fff" stopOpacity={0.16} /><stop offset="0.45" stopColor="#fff" stopOpacity={0} />
          <stop offset="0.6" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.45} />
        </linearGradient>
        {labels.map((c, i) => <path key={i} id={`${g}t${i}`} d={arcPath(o, RB, c - SPAN / 2, c + SPAN / 2)} />)}
      </defs>
      {/* power cable to the tower; warm pulses travel along it while the wheel turns */}
      <path d={cablePath(id)} fill="none" stroke={INK} strokeWidth={15} strokeLinecap="round" />
      <path d={cablePath(id)} fill="none" stroke="#2b2f36" strokeWidth={9} strokeLinecap="round" />
      <path d={cablePath(id)} fill="none" stroke={WARM} strokeWidth={4} strokeLinecap="round" strokeDasharray="10 70" strokeDashoffset={-wheelAngle(id, t) * RIN * 0.9} opacity={0.75 * run} />
      {/* A-frame stand (far side) */}
      <Beam a={[x, AXLE_Y]} b={[fl, PLATFORM_Y]} w={20} />
      <Beam a={[x, AXLE_Y]} b={[fr, PLATFORM_Y]} w={20} />
      <Beam a={[lerp(x, fl, 0.62), lerp(AXLE_Y, PLATFORM_Y, 0.62)]} b={[lerp(x, fr, 0.62), lerp(AXLE_Y, PLATFORM_Y, 0.62)]} w={12} />
      {/* generator box at the axle */}
      <g>
        <rect x={x - 56} y={AXLE_Y + 8} width={112} height={74} rx={8} fill={STEEL} stroke={INK} strokeWidth={4} />
        <rect x={x - 50} y={AXLE_Y + 12} width={100} height={8} rx={3} fill={STEEL_HI} opacity={0.7} />
        {[0, 1, 2, 3].map((i) => <line key={i} x1={x - 40} y1={AXLE_Y + 36 + i * 11} x2={x + 14} y2={AXLE_Y + 36 + i * 11} stroke={STEEL_LO} strokeWidth={4} />)}
        <circle cx={x + 36} cy={AXLE_Y + 56} r={7} fill={run > 0.05 ? WARM : "#3a3530"} stroke={INK} strokeWidth={2.5} />
        {run > 0.05 && <circle cx={x + 36} cy={AXLE_Y + 56} r={16} fill={WARM} opacity={0.25 * run} />}
      </g>
      {/* spokes + hub */}
      {Array.from({ length: 5 }, (_, i) => {
        const a = d + 0.6 + (i * PI2) / 5, p = pt(o, 30, a), q = pt(o, RING_IN + 4, a);
        return (
          <g key={i} strokeLinecap="round">
            <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={INK} strokeWidth={21} />
            <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={WOOD_RING} strokeWidth={14} />
            <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={WOOD_HI} strokeWidth={3} opacity={0.35} />
          </g>
        );
      })}
      <circle cx={x} cy={AXLE_Y} r={36} fill="url(#k-metal)" stroke={INK} strokeWidth={4} />
      <circle cx={x} cy={AXLE_Y} r={36} fill="#000" opacity={0.35} />
      {Array.from({ length: 5 }, (_, i) => { const p = pt(o, 22, rot + (i * PI2) / 5); return <circle key={i} cx={p[0]} cy={p[1]} r={4} fill="#20232a" />; })}
      <circle cx={x} cy={AXLE_Y} r={10} fill="#1a1c21" stroke="#8d939b" strokeWidth={2} />
      {/* side ring (door sector cut out) */}
      <path d={sector(o, RING_IN, R, d + DOOR_HALF, d + PI2 - DOOR_HALF)} fill={WOOD_RING} stroke={INK} strokeWidth={5} />
      {Array.from({ length: 26 }, (_, i) => {
        const a = d + DOOR_HALF + 0.12 + (i * (PI2 - 2 * DOOR_HALF - 0.24)) / 25, p = pt(o, RING_IN, a), q = pt(o, RIN, a);
        return <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={WOOD_SEAM} strokeWidth={2.2} opacity={0.75} />;
      })}
      <path d={arcPath(o, RING_IN + 6, d + DOOR_HALF, d + PI2 - DOOR_HALF)} fill="none" stroke={WOOD_HI} strokeWidth={2} opacity={0.35} />
      {/* running-surface slats (their ends, seen from the side) */}
      {Array.from({ length: 48 }, (_, i) => {
        const a = d + DOOR_HALF + 0.05 + (i * (PI2 - 2 * DOOR_HALF - 0.1)) / 47, p = pt(o, RIN - 16, a), q = pt(o, RIN, a);
        return <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={WOOD_HI} strokeWidth={7} opacity={0.5} />;
      })}
      {/* RED painted labels, upright when they pass the top */}
      {labels.map((_, i) => (
        <text key={i} fontFamily={LABEL_FONT} fontWeight={900} fontSize={47} fill={RED} stroke="#1b0b08" strokeWidth={3.5} paintOrder="stroke" letterSpacing={1}>
          <textPath href={`#${g}t${i}`} startOffset="50%" textAnchor="middle" textLength={SPAN * RB * 0.97} lengthAdjust="spacingAndGlyphs">COMFORT ZONE</textPath>
        </text>
      ))}
      {/* fixed top light / bottom shade over the turning ring */}
      <path d={sector(o, RING_IN, R, d + DOOR_HALF, d + PI2 - DOOR_HALF)} fill={`url(#${g}l)`} />
      {/* the door hatch */}
      <g transform={`rotate(${deg(dr.swing)} ${dr.hinge[0]} ${dr.hinge[1]})`}>
        <DoorPiece o={o} c={d} part="ring" />
        {!frontBand && <DoorPiece o={o} c={d} part="band" />}
      </g>
    </g>
  );
};

/** FRONT layer (in front of the runner's feet): the near rim band of planks, the door's rim plank + hinges, the base frame */
export const WheelFront: React.FC<{ id: WheelId; t: number }> = ({ id, t }) => {
  const g = uid();
  const o = axleOf(id), x = o[0], d = doorLocal(id) + wheelAngle(id, t);
  const [fl, fr] = standFeet(id);
  const dr = doorOf(id, t);
  return (
    <g>
      <defs>
        <linearGradient id={`${g}l`} gradientUnits="userSpaceOnUse" x1={x} y1={AXLE_Y - R} x2={x} y2={AXLE_Y + R}>
          <stop offset="0" stopColor="#fff" stopOpacity={0.22} /><stop offset="0.5" stopColor="#fff" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.4} />
        </linearGradient>
      </defs>
      <path d={sector(o, RIN, R, d + DOOR_HALF, d + PI2 - DOOR_HALF)} fill={WOOD_BAND} stroke={INK} strokeWidth={4} />
      {Array.from({ length: 40 }, (_, i) => {
        const a = d + DOOR_HALF + 0.06 + (i * (PI2 - 2 * DOOR_HALF - 0.12)) / 39, p = pt(o, RIN, a), q = pt(o, R, a), n = pt(o, (RIN + R) / 2, a + 0.03);
        return <g key={i}><line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={WOOD_SEAM} strokeWidth={2.2} /><circle cx={n[0]} cy={n[1]} r={1.8} fill="#b9b2a6" opacity={0.6} /></g>;
      })}
      <path d={arcPath(o, R - 3, d + DOOR_HALF, d + PI2 - DOOR_HALF)} fill="none" stroke={WOOD_HI} strokeWidth={2.5} opacity={0.5} />
      <path d={arcPath(o, RIN + 2, d + DOOR_HALF, d + PI2 - DOOR_HALF)} fill="none" stroke="#c29a70" strokeWidth={3} opacity={0.8} />
      <path d={sector(o, RIN, R, d + DOOR_HALF, d + PI2 - DOOR_HALF)} fill={`url(#${g}l)`} />
      {dr.swing < 0.45 && <g transform={`rotate(${deg(dr.swing)} ${dr.hinge[0]} ${dr.hinge[1]})`}><DoorPiece o={o} c={d} part="band" /></g>}
      <Hasp id={id} t={t} />
      <Padlock id={id} t={t} />
      {id === "you" && <KickBurst t={t} />}
      {/* near base frame on the platform */}
      <rect x={fl - 30} y={PLATFORM_Y - 16} width={fr - fl + 60} height={16} fill={STEEL} stroke={INK} strokeWidth={4} />
      <rect x={fl - 26} y={PLATFORM_Y - 14} width={fr - fl + 52} height={4} fill={STEEL_HI} opacity={0.8} />
      {[fl, fr].map((fx) => <g key={fx}><rect x={fx - 34} y={PLATFORM_Y - 26} width={68} height={26} rx={3} fill={STEEL} stroke={INK} strokeWidth={4} /><circle cx={fx - 20} cy={PLATFORM_Y - 13} r={4} fill="#8d939b" /><circle cx={fx + 20} cy={PLATFORM_Y - 13} r={4} fill="#8d939b" /></g>)}
    </g>
  );
};

/** front undefined = both layers (no runner), true = front only, false = back only */
export const Wheel: React.FC<{ id: WheelId; t: number; front?: boolean }> = ({ id, t, front }) => (
  <g>{front !== true && <WheelBack id={id} t={t} />}{front !== false && <WheelFront id={id} t={t} />}</g>
);

// ---------------------------------------------------------------- MY DREAM
export type Held = { x: number; y: number; rot?: number; s?: number; crumple?: number };
const DREAM_W = 116, DREAM_H = 92, DREAM_R = 228;
/** just above the door's top edge: at rest (285-470) its centre is ~(522, 920) and you.tsx DREAM_RIM_SPOT (566, 951) is on its lower right part */
const dreamLocal = () => doorLocal("you") - 0.77;
/** a fallback path for the drawing after the rip, if you.tsx gives none (rough guess at YOU's hands) */
export const dreamHeldFallback = (t: number): Held => {
  const a = rimPoint("you", dreamLocal(), 470, DREAM_R);
  if (t < 480) { const k = sm(470, 480, t); return { x: lerp(a[0], 340, k), y: lerp(a[1], 1060, k), rot: lerp(-59, 0, k), s: 1, crumple: 0.3 * k }; }
  if (t < 540) { const k = sm(489, 500, t); return { x: lerp(340, 395, k), y: lerp(1060, 1110, k), rot: 0, s: 1, crumple: lerp(0.3, 1, k) }; }
  if (t < 575) { const k = sm(540, 575, t); return { x: lerp(395, 1020, k), y: lerp(1110, pathY(1020) - 250, k), rot: 0, s: 1, crumple: 1 - 0.6 * sm(565, 575, t) }; }
  const k = sm(575, 590, t);
  return { x: 1020 + (t - 575) * 2, y: pathY(1020) - 250 - 110 * k, rot: -4 * k, s: 1 + 0.35 * k, crumple: 0.4 * (1 - k) };
};
/** where the drawing is: on the wheel (attached, t < ripDream) or held */
export const dreamWorld = (t: number, held?: Held): Held & { attached: boolean; hidden?: boolean } => {
  if (t < B.ripDream) {
    const c = dreamLocal() + wheelAngle("you", t), p = pt(axleOf("you"), DREAM_R, c);
    return { x: p[0], y: p[1], rot: deg(c), s: 1, crumple: 0, attached: true }; // upright when it passes his face (right side)
  }
  let h = held, hidden = false;
  if (!h) { const y = dreamHeld(t); h = y ? { x: y.pos[0], y: y.pos[1], rot: y.rot, s: 1, crumple: y.crush } : dreamHeldFallback(t); hidden = !y; }
  const k = sm(B.ripDream, B.ripDream + 5, t); // pulled off the wall into the hand
  if (k < 1) { const c = dreamLocal() + wheelAngle("you", B.ripDream), p = pt(axleOf("you"), DREAM_R, c); h = { ...h, x: lerp(p[0], h.x, k), y: lerp(p[1], h.y, k), rot: lerp(deg(c), h.rot ?? 0, k) }; }
  return { ...h, attached: false, hidden };
};

/** the sketch on the sheet: the SAME cabin as <Workshop/> (door left with a lamp, window right, chimney right) at 0.22 scale */
const Sketch: React.FC<{ a: number; ink: string }> = ({ a, ink }) => (
  <g opacity={a} transform="scale(0.88)" fill="none" stroke={ink} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d="M-58 40 C-30 30 -10 31 0 34 C14 37 34 31 58 38" />
    <path d="M-25 35 L-25 6 L25 6 L25 35" />
    <path d="M-31 7 L0 -16 L31 7" />
    <path d="M14 -6 L14 -15 L20 -15 L20 -1" />
    <path d="M-18 35 L-18 15 L-7 15 L-7 35" />
    <rect x={5} y={13} width={12} height={10} />
    <path d="M11 13 L11 23 M5 18 L17 18" strokeWidth={1.2} />
    <circle cx={-12.5} cy={10.5} r={2.2} fill={ink} />
    <path d="M-12.5 6 L-12.5 3.5 M-17 8 L-19 6.5 M-8 8 L-6 6.5" strokeWidth={1.3} />
    <text x={0} y={-24} textAnchor="middle" fontFamily={HAND_FONT} fontSize={19} fontWeight={700} fill={ink} stroke="none" transform="rotate(-3)">MY DREAM</text>
  </g>
);

const Sheet: React.FC<{ h: Held; fade: number; t: number; tape?: boolean }> = ({ h, fade, t, tape }) => {
  const c = clamp(h.crumple ?? 0), s = h.s ?? 1;
  const back = sm(570, 584, t) * (1 - sm(640, 660, t)); // backlit by the dawn when held up
  const paper = back > 0.01 ? "#f7e3b2" : fade > 0 ? `rgb(${lerp(236, 190, fade / 0.65)},${lerp(234, 178, fade / 0.65)},${lerp(226, 146, fade / 0.65)})` : "#ecebe4";
  // outline: rectangle blending into a crumpled ball
  const N = 16, pts: string[] = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * PI2, ca = Math.abs(Math.cos(a)), sa = Math.abs(Math.sin(a));
    const rr = Math.min(DREAM_W / 2 / Math.max(1e-3, ca), DREAM_H / 2 / Math.max(1e-3, sa));
    const ball = 30 * (0.75 + 0.5 * hash(i * 7.3 + 1));
    const r = lerp(rr, ball, c);
    pts.push(`${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`);
  }
  const curl = clamp(fade / 0.65) * (1 - c) * 34;
  return (
    <g transform={`translate(${h.x} ${h.y}) rotate(${h.rot ?? 0}) scale(${s})`}>
      {back > 0.01 && <Glow at={[0, 0]} r={170} color={GOLD} a={0.55 * back} />}
      <polygon points={pts.join(" ")} fill="#000" opacity={0.35} transform="translate(5 6)" />
      <polygon points={pts.join(" ")} fill={paper} stroke="#3a372f" strokeWidth={2} strokeLinejoin="round" />
      {c < 0.9 && <Sketch a={(1 - fade * 1.05) * (1 - c * 1.3) * (back > 0.01 ? 1 : 1)} ink={back > 0.01 ? "#3d2a10" : "#2b2b33"} />}
      {c > 0.15 && Array.from({ length: 6 }, (_, i) => {
        const a = hash(i * 3.1) * PI2, r = 34 * (1 - c * 0.5);
        return <line key={i} x1={0} y1={0} x2={r * Math.cos(a)} y2={r * Math.sin(a)} stroke="#6d6658" strokeWidth={1.5} opacity={c} />;
      })}
      {curl > 1 && (
        <g>
          <path d={`M${DREAM_W / 2} ${DREAM_H / 2 - curl} L${DREAM_W / 2 - curl} ${DREAM_H / 2} L${DREAM_W / 2} ${DREAM_H / 2} Z`} fill="#0b0d12" />
          <path d={`M${DREAM_W / 2} ${DREAM_H / 2 - curl} Q${DREAM_W / 2 - curl * 0.9} ${DREAM_H / 2 - curl * 0.9} ${DREAM_W / 2 - curl} ${DREAM_H / 2} Z`} fill="#a89c7c" stroke="#3a372f" strokeWidth={1.5} />
        </g>
      )}
      {tape && [-1, 1].map((k) => <rect key={k} x={k * (DREAM_W / 2 - 4) - 13} y={-DREAM_H / 2 - 9} width={26} height={16} fill="#d9d2b0" opacity={0.6} transform={`rotate(${k * 28} ${k * (DREAM_W / 2 - 4)} ${-DREAM_H / 2})`} />)}
      {back > 0.01 && <rect x={-DREAM_W / 2} y={-DREAM_H / 2} width={DREAM_W} height={DREAM_H} fill={GOLD} opacity={0.12 * back} style={{ mixBlendMode: "screen" }} />}
    </g>
  );
};

/** The MY DREAM drawing. part "wall": taped inside YOU's rim (t < 470) + the torn tape left after; draw it right after
 *  WheelBack("you"). part "held": the ripped sheet (t >= 470) + tear burst; draw it after YOU's body. No part = both. */
export const MyDream: React.FC<{ t: number; held?: Held; part?: "wall" | "held" }> = ({ t, held, part }) => {
  const wall = part !== "held", hand = part !== "wall";
  const dw = dreamWorld(t, held);
  const rip = B.ripDream;
  return (
    <g>
      {wall && dw.attached && <Sheet h={dw} fade={dreamFade(t)} t={t} tape />}
      {wall && t >= rip && (() => {
        // torn corners left under the tape, still turning with the wheel
        const c = dreamLocal() + wheelAngle("you", t), p = pt(axleOf("you"), DREAM_R, c);
        return (
          <g transform={`translate(${p[0]} ${p[1]}) rotate(${deg(c)})`}>
            {[-1, 1].map((k) => <g key={k}><path d={`M${k * DREAM_W / 2} ${-DREAM_H / 2} l${-k * 22} 0 l${k * 6} 9 l${k * 5} -3 l${k * 6} 10 l${k * 5} -4 Z`} fill="#c9bf9d" stroke="#3a372f" strokeWidth={1.4} /><rect x={k * (DREAM_W / 2 - 4) - 13} y={-DREAM_H / 2 - 9} width={26} height={16} fill="#d9d2b0" opacity={0.6} transform={`rotate(${k * 28} ${k * (DREAM_W / 2 - 4)} ${-DREAM_H / 2})`} /></g>)}
          </g>
        );
      })()}
      {hand && !dw.attached && !dw.hidden && <Sheet h={dw} fade={dreamFade(t) * (1 - sm(570, 584, t))} t={t} />}
      {hand && t >= rip && t < rip + 30 && (
        <Particles f={t} f0={rip} n={11} at={pt(axleOf("you"), DREAM_R, dreamLocal() + wheelAngle("you", rip))} seed={47} speed={[3, 9]} cone={160} gravity={0.45} life={[16, 28]} spin={14} flutter={3}
          draw={(p) => <rect x={-5 * p.s} y={-3 * p.s} width={10 * p.s} height={6 * p.s} fill="#e4e0d2" stroke="#3a372f" strokeWidth={1} opacity={p.a} transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`} />} />
      )}
    </g>
  );
};

// ---------------------------------------------------------------- the boss's glass tower
const FH = (PLATFORM_Y - TOWER.top) / TOWER.floors; // ~139 px per floor
const DARK_FLOOR = 6; // the floor that stays dark after YOU stops
/** glazed floors (continuous): 9 -> 14 over 150-225. Floors above are bare steel until glazed (the boss's deck stays at
 *  BOSS_BALCONY, so the tower's height is fixed and it "grows" by being glazed + lit floor by floor, bottom up). */
export const towerBuilt = (t: number) => 9 + 5 * clamp((t - 150) / 75);
void towerFloors;
export const Tower: React.FC<{ t: number }> = ({ t }) => {
  const g = uid();
  const { x0, x1, top } = TOWER, w = x1 - x0, bays = 8, bw = w / bays;
  const built = towerBuilt(t), p0 = towerPower(t);
  const floors: React.ReactNode[] = [];
  for (let i = 0; i < TOWER.floors; i++) {
    const yb = PLATFORM_Y - i * FH, yt = yb - FH, glaze = clamp(built - i);
    const pf = clamp(towerPower(t - i * 0.7) * (t >= 326 && i === DARK_FLOOR ? 0 : 1)); // one floor dark after the flicker
    const lit = glaze * pf;
    const flash = glaze > 0 && glaze < 1 ? 1 - glaze : 0;
    floors.push(
      <g key={i}>
        {/* bare steel skeleton (always there; glass covers it once glazed) */}
        {glaze < 1 && <g opacity={1}>
          <rect x={x0} y={yt} width={w} height={FH} fill="#101318" />
          {Array.from({ length: bays }, (_, b) => <path key={b} d={`M${x0 + b * bw} ${yt} L${x0 + (b + 1) * bw} ${yb} M${x0 + (b + 1) * bw} ${yt} L${x0 + b * bw} ${yb}`} stroke="#2a2f37" strokeWidth={3} />)}
        </g>}
        {glaze > 0 && <g opacity={glaze}>
          <rect x={x0} y={yt} width={w} height={FH} fill="#141b26" />
          {Array.from({ length: bays }, (_, b) => {
            const hv = hash(i * 13 + b * 7.7), on = hv > 0.12 ? 0.55 + 0.45 * hash(i * 3.3 + b) : 0.12;
            const wx = x0 + b * bw + 7, wy = yt + 14, ww = bw - 14, wh = FH - 34;
            return (
              <g key={b}>
                <rect x={wx} y={wy} width={ww} height={wh} fill="#1b2533" />
                <rect x={wx} y={wy} width={ww} height={wh} fill={WARM} opacity={on * lit} />
                {lit * on > 0.2 && <rect x={wx} y={wy + wh * 0.62} width={ww} height={wh * 0.38} fill="#ffd9a0" opacity={0.35 * lit * on} />}
                <line x1={wx + ww * 0.15} y1={wy + wh} x2={wx + ww * 0.55} y2={wy} stroke="#fff" strokeWidth={3} opacity={0.06} />
              </g>
            );
          })}
        </g>}
        {/* floor slab */}
        <rect x={x0 - 10} y={yb - 10} width={w + 20} height={12} fill={i === 0 ? STEEL : "#2b313b"} stroke={INK} strokeWidth={2} />
        {flash > 0 && <rect x={x0} y={yt} width={w} height={FH} fill={WARM} opacity={0.5 * flash} />}
      </g>,
    );
  }
  const glowA = p0, BY = BOSS_BALCONY.y, railR = x1 - 12;
  return (
    <g>
      <defs>
        <linearGradient id={`${g}gl`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity={0.45} /><stop offset="0.35" stopColor="#000" stopOpacity={0} /><stop offset="0.8" stopColor="#fff" stopOpacity={0.05} /><stop offset="1" stopColor="#000" stopOpacity={0.3} /></linearGradient>
      </defs>
      {glowA > 0.01 && <Glow at={[(x0 + x1) / 2, (top + PLATFORM_Y) / 2]} r={1300} color={WARM} a={0.22 * glowA} />}
      {glowA > 0.01 && <Glow at={[(x0 + x1) / 2, PLATFORM_Y]} r={520} color={WARM} a={0.25 * glowA} />}
      {/* columns */}
      {floors}
      {Array.from({ length: bays + 1 }, (_, b) => <rect key={b} x={x0 + b * bw - 4} y={top} width={8} height={PLATFORM_Y - top} fill="#2e3540" />)}
      <rect x={x0} y={top} width={w} height={PLATFORM_Y - top} fill={`url(#${g}gl)`} />
      <rect x={x0} y={top} width={w} height={PLATFORM_Y - top} fill="none" stroke={INK} strokeWidth={6} />
      <rect x={x0 - 6} y={top} width={12} height={PLATFORM_Y - top} fill={STEEL_HI} />
      <rect x={x1 - 6} y={top} width={12} height={PLATFORM_Y - top} fill={STEEL_HI} />
      {/* lobby + plug box at the base, cables come in from the right */}
      <rect x={x0 + w * 0.36} y={PLATFORM_Y - 110} width={w * 0.28} height={110} fill={WARM} opacity={0.35 * glowA} />
      <rect x={x0 + w * 0.36} y={PLATFORM_Y - 110} width={w * 0.28} height={110} fill="none" stroke={INK} strokeWidth={5} />
      <rect x={x1 - 130} y={PLATFORM_Y - 112} width={124} height={60} rx={6} fill={STEEL} stroke={INK} strokeWidth={4} />
      {(["you", "old", "w1", "w2"] as WheelId[]).map((id) => { const [px, py] = plugAt(id); return <g key={id}><rect x={px - 9} y={py - 14} width={18} height={18} rx={3} fill="#15171b" stroke="#6a707a" strokeWidth={2} /><circle cx={px} cy={py - 22} r={4} fill={WARM} opacity={glowA * (Math.abs(wheelSpeed(id, t)) > 1 ? 1 : 0.15)} /></g>; })}
      {/* roof deck (floor at BOSS_BALCONY.y) + railing. The deck chair, lever, megaphone and boss are drawn by others.tsx (BossSet). */}
      <rect x={x0 - 20} y={BY} width={w + 40} height={20} fill="#3a414c" stroke={INK} strokeWidth={4} />
      <rect x={x0 - 16} y={BY + 2} width={w + 32} height={4} fill="#6a717c" />
      <path d={`M${x0 + 30} ${BY} L${x0 + 30} ${BY - 62} L${railR} ${BY - 62} L${railR} ${BY}`} fill="none" stroke="#7d838c" strokeWidth={6} />
      {Array.from({ length: 15 }, (_, i) => { const xx = lerp(x0 + 30, railR, i / 14); return <line key={i} x1={xx} y1={BY - 62} x2={xx} y2={BY} stroke="#7d838c" strokeWidth={3} opacity={0.8} />; })}
      {/* antenna */}
      <line x1={x0 + 90} y1={BY} x2={x0 + 90} y2={BY - 200} stroke="#5a606a" strokeWidth={6} />
      <circle cx={x0 + 90} cy={BY - 204} r={7} fill={WARM} opacity={0.3 + 0.7 * glowA * (Math.floor(t / 20) % 2)} />
    </g>
  );
};

// ---------------------------------------------------------------- the +1% PAY coin
export type CoinPose = { x: number; y: number; flip?: number; rot?: number } | null;
const COIN_R = 30;
/** fallback: toss from the balcony (440) -> lands by YOU's door at (EDGE_X - 30, PLATFORM_Y) at 455, wobbles,
 *  kicked at 482 over the edge into the gap */
export const coinPathFallback = (t: number): CoinPose => {
  if (t < COIN.toss) return null;
  const L: V = [EDGE_X - 30, PLATFORM_Y - COIN_R];
  if (t < COIN.land) {
    const u = (t - COIN.toss) / (COIN.land - COIN.toss), a: V = [BOSS_BALCONY.x + 40, BOSS_BALCONY.y - 120];
    return { x: lerp(a[0], L[0], u), y: lerp(a[1], L[1], u) - 700 * 4 * u * (1 - u), flip: t * 0.9, rot: 0 };
  }
  if (t < COIN.kick) {
    const s = t - COIN.land, bounce = Math.abs(Math.sin(s * 0.5)) * 34 * Math.exp(-s / 4);
    return { x: L[0] + Math.min(s, 6) * 1.5, y: L[1] - bounce, flip: Math.max(0, 6 - s) * 0.9 + 0.0, rot: 14 * Math.sin(s * 0.9) * Math.exp(-s / 6) };
  }
  const s = t - COIN.kick, x0 = L[0] + 9;
  return { x: x0 + s * 9, y: L[1] - 22 * s + 0.95 * s * s, flip: s * 0.7, rot: s * 16 };
};
/** the coin following others.tsx coinPath (positions only; it stays face-on at rest so "+1% PAY" reads). Bottom-anchored. */
export const coinPose = (t: number, rest?: V): CoinPose => {
  const c = coinPath(t);
  if (!c.visible) return null;
  if (rest) { // retarget the landing spot (e.g. you.COIN_AT_FEET): the offset grows over the toss, then stays
    const u = t < COIN.toss ? 0 : clamp((t - COIN.toss) / (COIN.land - COIN.toss)), base = coinPath(COIN.land + 12).pos;
    c.pos = [c.pos[0] + (rest[0] - base[0]) * u, c.pos[1] + (rest[1] - base[1]) * u];
  }
  const b = t - COIN.land, k = t - COIN.kick;
  const flipDeg = t < COIN.land ? c.rot : t < COIN.kick ? 1440 + 40 * Math.sin(b * 1.2) * Math.exp(-b / 4) : 1440 + k * 40;
  const rot = t >= COIN.land && t < COIN.kick ? 10 * Math.sin(b * 0.9) * Math.exp(-b / 5) : t >= COIN.kick ? k * 14 : 0;
  return { x: c.pos[0], y: c.pos[1] - COIN_R + 3, flip: (flipDeg * Math.PI) / 180, rot };
};
/** draw it INSTEAD of the others.tsx coin (pass drawCoin={false} to <Others/>) */
export const Coin: React.FC<{ t: number; path?: (t: number) => CoinPose; rest?: V }> = ({ t, path, rest }) => {
  const c = path ? path(t) : coinPose(t, rest);
  if (!c) return null;
  const sx = Math.max(0.12, Math.abs(Math.cos(c.flip ?? 0)));
  const flash = clamp(1 - Math.abs(t - COIN.land) / 6);
  return (
    <g transform={`translate(${c.x} ${c.y}) rotate(${c.rot ?? 0})`}>
      <Glow at={[0, 0]} r={70} color={GOLD} a={0.35 + 0.4 * flash} />
      <g transform={`scale(${sx} 1)`}>
        <circle r={COIN_R + 3} fill="#7a5410" />
        <circle r={COIN_R} fill={GOLD} stroke="#5c3d08" strokeWidth={4} />
        <circle r={COIN_R - 7} fill="none" stroke="#fff1b8" strokeWidth={2} opacity={0.8} />
        {sx > 0.45 && <text y={2} textAnchor="middle" fontFamily={LABEL_FONT} fontWeight={900} fontSize={13.5} fill="#5c3d08">+1%</text>}
        {sx > 0.45 && <text y={15} textAnchor="middle" fontFamily={LABEL_FONT} fontWeight={900} fontSize={10} fill="#5c3d08">PAY</text>}
        <path d={`M${-COIN_R * 0.6} ${-COIN_R * 0.55} A${COIN_R} ${COIN_R} 0 0 1 ${COIN_R * 0.3} ${-COIN_R * 0.8}`} fill="none" stroke="#fff" strokeWidth={3} opacity={0.6} />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- the dream workshop on the hill
/** the cabin (local coords, ground at y 0): walls 228 x 132, door left with a lamp, window right, chimney right */
export const Workshop: React.FC<{ t: number }> = ({ t }) => {
  const dawn = sm(545, 585, t), light = sm(586, 596, t);
  const { x, y } = WORKSHOP;
  const wall = dawn > 0 ? `rgb(${lerp(22, 74, dawn)},${lerp(24, 56, dawn)},${lerp(30, 34, dawn)})` : "#16181e";
  const line = dawn > 0 ? `rgb(${lerp(90, 255, dawn)},${lerp(95, 207, dawn)},${lerp(106, 90, dawn)})` : "#5a5f6a";
  return (
    <g transform={`translate(${x} ${y})`}>
      {dawn > 0 && <Glow at={[60, -150]} r={520} color={GOLD} a={0.35 * dawn} />}
      {/* chimney */}
      <rect x={64} y={-268} width={27} height={70} fill={wall} stroke={line} strokeWidth={4} />
      {/* roof */}
      <path d="M-141 -128 L0 -232 L141 -128 Z" fill={dawn > 0 ? `rgb(${lerp(18, 60, dawn)},${lerp(19, 40, dawn)},${lerp(24, 26, dawn)})` : "#121318"} stroke={line} strokeWidth={5} strokeLinejoin="round" />
      {/* walls */}
      <rect x={-114} y={-132} width={228} height={132} fill={wall} stroke={line} strokeWidth={5} />
      {Array.from({ length: 5 }, (_, i) => <line key={i} x1={-114} y1={-110 + i * 24} x2={114} y2={-110 + i * 24} stroke={line} strokeWidth={1.5} opacity={0.35} />)}
      {/* gold rim light on the sun side (right) */}
      {dawn > 0 && <g opacity={dawn}><path d="M0 -232 L141 -128" stroke={GOLD} strokeWidth={8} strokeLinecap="round" /><line x1={114} y1={-128} x2={114} y2={0} stroke={GOLD} strokeWidth={8} /><rect x={-114} y={-132} width={228} height={132} fill={GOLD} opacity={0.12} /></g>}
      {/* door + lamp */}
      <rect x={-82} y={-91} width={50} height={91} fill={light > 0 ? `rgba(255,207,90,${0.25 * light})` : "#0e0f13"} stroke={line} strokeWidth={4} />
      <circle cx={-42} cy={-46} r={4} fill={line} />
      <line x1={-57} y1={-128} x2={-57} y2={-118} stroke={line} strokeWidth={4} />
      <circle cx={-57} cy={-112} r={9} fill={light > 0 ? GOLD : "#2a2c33"} stroke={line} strokeWidth={3} />
      {light > 0 && <Glow at={[-57, -112]} r={110} color={GOLD} a={0.75 * light} />}
      {/* window */}
      <rect x={23} y={-100} width={54} height={45} fill={light > 0 ? GOLD : "#0e0f13"} opacity={light > 0 ? 0.35 + 0.65 * light : 1} stroke={line} strokeWidth={4} />
      <path d="M50 -100 L50 -55 M23 -77 L77 -77" stroke={line} strokeWidth={3} />
      {light > 0 && <Glow at={[50, -77]} r={160} color={GOLD} a={0.7 * light} />}
      {light > 0 && <path d="M23 0 L77 0 L130 60 L-30 60 Z" fill={GOLD} opacity={0.08 * light} />}
    </g>
  );
};
