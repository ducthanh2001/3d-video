// V4 "Discipline is choosing between what you want now / and what you want most." The Stanford cookie test.
// Two small faceless kids at two little tables, one big cookie each, a kitchen timer between them (15:00 -> 0:00).
// NOW (left) grabs and eats his; MOST (right) sits on his hands, turns his chair round, holds his head, rocks.
// Flip (local 76): 0:00, ding; an adult's arm (grey sleeve) puts a SECOND cookie on MOST's plate; both flash gold;
// MOST turns back and lifts both cookies high; NOW leans over to look, then his shoulders drop.
// Camera: locked double frame (one shot, both kids side by side).
import React from "react";
import { V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { Hero, POSES, Pose } from "../../kit/hero";
import { Glow } from "../../kit/fx";
import { GOLD } from "../samehours/StyleFrames";
import { J, reach } from "../pressure/Frames3";
import { DIM, LOOK_KID, Tag, W, cam, mix, rnd } from "./common";

const G4 = 1400, KS = 0.6, NX = 215, MXK = 640, TOPY = G4 - 119, TX = 500;
const PLATE_L: V = [300, TOPY - 3], PLATE_R: V = [727, TOPY - 3];
const SIT: Pose = { ...POSES.sit(96), hN: [0, 0], hF: [0, 0], elbow: 1 };

const Cookie: React.FC<{ c: V; bites?: number; gold?: number; k?: number }> = ({ c, bites = 0, gold = 0, k = 1 }) => {
  const id = React.useId().replace(/:/g, "");
  const rx = 30 * k, ry = 14 * k;
  if (bites >= 4) return null;
  return (
    <g>
      <mask id={id}><rect x={c[0] - 60} y={c[1] - 40} width={120} height={80} fill="#fff" />
        {Array.from({ length: bites }, (_, i) => <circle key={i} cx={c[0] + rx * (0.95 - i * 0.55)} cy={c[1] - ry * (0.2 - (i % 2) * 0.4)} r={rx * 0.62} fill="#000" />)}</mask>
      <g mask={`url(#${id})`}>
        {gold > 0 && <ellipse cx={c[0]} cy={c[1]} rx={rx + 8} ry={ry + 6} fill={GOLD} opacity={0.5 * gold} />}
        <ellipse cx={c[0]} cy={c[1] + 3 * k} rx={rx} ry={ry} fill="#5a5448" stroke="#000" strokeWidth={2.5} />
        <ellipse cx={c[0]} cy={c[1]} rx={rx} ry={ry} fill={gold > 0.5 ? "#f2c766" : "#d4cbb6"} stroke="#000" strokeWidth={2.5} />
        {Array.from({ length: 7 }, (_, i) => <ellipse key={i} cx={c[0] + (rnd(i * 3) - 0.5) * rx * 1.4} cy={c[1] + (rnd(i * 5 + 1) - 0.5) * ry * 1.2} rx={3.4 * k} ry={2.4 * k} fill="#2e241c" />)}
      </g>
    </g>
  );
};
const Plate: React.FC<{ c: V }> = ({ c }) => <g><ellipse cx={c[0]} cy={c[1] + 2} rx={46} ry={9} fill="#9a9aa2" stroke="#000" strokeWidth={2.5} /><ellipse cx={c[0]} cy={c[1]} rx={34} ry={5} fill="#c8c8d0" /></g>;
const Table: React.FC<{ x0: number; x1: number }> = ({ x0, x1 }) => (
  <g>
    {[x0 + 12, x1 - 12].map((x) => <rect key={x} x={x - 6} y={TOPY + 8} width={12} height={G4 - TOPY - 8} fill="#3a3a42" stroke="#000" strokeWidth={2} />)}
    <rect x={x0} y={TOPY} width={x1 - x0} height={12} rx={3} fill="#5a5a62" stroke="#000" strokeWidth={3} />
  </g>
);
/** a child's chair facing +x (seat top 58 above the floor), drawn in local space */
const KidChair: React.FC<{ x: number }> = ({ x }) => (
  <g stroke="#000" strokeWidth={2.5} fill="#4a4a52">
    <rect x={x - 34} y={G4 - 58} width={64} height={9} rx={3} />
    <rect x={x - 30} y={G4 - 49} width={7} height={49} /><rect x={x + 20} y={G4 - 49} width={7} height={49} />
    <rect x={x - 40} y={G4 - 150} width={9} height={100} rx={3} />
    <rect x={x - 42} y={G4 - 148} width={13} height={36} rx={4} fill="#5a5a62" />
  </g>
);
const Timer: React.FC<{ t: number }> = ({ t }) => {
  const sec = Math.ceil(900 * (1 - clamp(t / 76)));
  const s = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  const ring = t >= 76 && t < 92 ? 1 - (t - 76) / 16 : 0;
  const x = TX, y = TOPY - 4;
  return (
    <g>
      <rect x={x - 40} y={TOPY + 8} width={80} height={G4 - TOPY - 8} fill="#2e2e34" stroke="#000" strokeWidth={2} />
      <rect x={x - 54} y={TOPY} width={108} height={12} rx={3} fill="#5a5a62" stroke="#000" strokeWidth={3} />
      <rect x={x - 70} y={y - 92} width={140} height={92} rx={14} fill="#d8d8de" stroke="#000" strokeWidth={4} />
      <rect x={x - 14} y={y - 104} width={28} height={14} rx={4} fill="#8a8a92" stroke="#000" strokeWidth={3} />
      <rect x={x - 56} y={y - 78} width={112} height={56} rx={6} fill="#141418" />
      <text x={x} y={y - 35} textAnchor="middle" fontFamily='"Consolas", "Courier New", monospace' fontWeight={800} fontSize={40} fill={t >= 76 ? (Math.floor(t / 4) % 2 ? W : DIM) : W}>{s}</text>
      {ring > 0 && [0, 1, 2].map((i) => <path key={i} d={`M${x - 30 - i * 16} ${y - 116 - i * 12} q${30 + i * 16} ${-18 - i * 6} ${60 + i * 32} 0`} fill="none" stroke={W} strokeWidth={4} opacity={ring} strokeLinecap="round" />)}
    </g>
  );
};

export const Scene4: React.FC<{ t: number }> = ({ t }) => {
  // ---------------- NOW (left, facing right)
  let pN: Pose = SIT, held = false, bites = 0;
  const mouth = (j: ReturnType<typeof J>): V => [j.head[0] + 24, j.head[1] + 14];
  const jBase = J(NX, G4, { ...SIT, lean: 10, head: 6 }, false, KS);
  const lap: V = [NX + 40, G4 - 66];
  if (t < 14) {
    const u = ease.inOut(clamp(t / 14));
    pN = reach({ ...SIT, lean: lerp(14, 22, u), head: 14 }, NX, G4, lerpV([PLATE_L[0] - 34, TOPY - 22], [PLATE_L[0] - 2, TOPY - 10], u), lap, false, KS);
  } else if (t < 50) {
    held = true;
    const u = ease.inOut(clamp((t - 14) / 5));
    const chew = t > 19 ? Math.sin((t - 19) * 0.9) * 3 : 0;
    const m = mouth(jBase);
    pN = reach({ ...SIT, lean: lerp(22, 8, u), head: lerp(14, 4, u) }, NX, G4, lerpV([PLATE_L[0] - 2, TOPY - 10], [m[0] + 6, m[1] + 4 + chew], u), lap, false, KS);
    bites = t < 21 ? 0 : t < 30 ? 1 : t < 40 ? 2 : t < 47 ? 3 : 4;
  } else if (t < 114) {
    bites = 4;
    // full: leans back, rubs his belly
    const u = ease.inOut(clamp((t - 50) / 8));
    const rub = t > 58 ? Math.sin((t - 58) * 0.35) : 0;
    const belly: V = [NX + 22 + rub * 8, G4 - 96 + Math.cos((t - 58) * 0.35) * 5];
    const look = t > 78 ? ease.inOut(clamp((t - 78) / 8)) : 0;
    pN = reach({ ...SIT, lean: lerp(8, -16, u) + 8 * look, head: lerp(4, 10, u) - 16 * look }, NX, G4, lerpV([mouth(jBase)[0], mouth(jBase)[1]], belly, u), [NX + 14, G4 - 84], false, KS);
  } else {
    bites = 4;
    // leans across to look at the two cookies, then slumps
    const u = ease.inOut(clamp((t - 114) / 10)), d = ease.inOut(clamp((t - 128) / 12));
    pN = reach({ ...SIT, lean: lerp(lerp(-8, 34, u), 16, d), head: lerp(lerp(-6, -14, u), 40, d), hip: [0, -102 + 6 * d] }, NX, G4, lerpV([NX + 80, TOPY - 4], [NX + 36, G4 - 70], d), lerpV([NX + 70, TOPY - 2], [NX + 30, G4 - 66], d), false, KS);
  }
  const jN = J(NX, G4, pN, false, KS);
  // ---------------- MOST (right): `dir` +1 faces his table (right), -1 turned away; drawn mirrored about MXK
  const dir = t < 14 ? 1 : t < 20 ? lerp(1, -1, ease.inOut((t - 14) / 6)) : t < 89 ? -1 : t < 95 ? lerp(-1, 1, ease.inOut((t - 89) / 6)) : 1;
  const loc = (w: V): V => w;
  let pM: Pose = SIT, rock = 0, hasCookies = false;
  if (t < 20) pM = reach({ ...SIT, lean: 2, head: 12 }, MXK, G4, [MXK + 14, G4 - 62], [MXK - 4, G4 - 62], false, KS);
  else if (t < 50) {
    const u = ease.inOut(clamp((t - 30) / 8));
    pM = mix(reach({ ...SIT, lean: 2, head: 12 }, MXK, G4, [MXK + 14, G4 - 62], [MXK - 4, G4 - 62], false, KS), { ...SIT, lean: 16, head: 26, hN: [16, -60], hF: [-4, -58], elbow: -1 }, u);
  } else if (t < 89) {
    rock = t < 76 ? Math.sin((t - 50) * 0.38) * 7 * ease.inOut(clamp((t - 50) / 6)) : 0;
    const look = t >= 76 ? ease.inOut(clamp((t - 76) / 6)) : 0;
    pM = reach({ ...SIT, lean: lerp(-6, -14, look), head: lerp(4, -18, look) }, MXK, G4, [MXK + 30, G4 - 60], [MXK - 26, G4 - 60], false, KS);
  } else if (t < 108) {
    const u = ease.inOut(clamp((t - 96) / 10));
    const c1 = loc([PLATE_R[0] - 14, TOPY - 10]), c2 = loc([PLATE_R[0] + 16, TOPY - 10]);
    pM = reach({ ...SIT, lean: lerp(4, 26, u), head: 10 }, MXK, G4, lerpV([MXK + 30, G4 - 70], c1, u), lerpV([MXK + 20, G4 - 70], c2, u), false, KS);
  } else {
    hasCookies = true;
    const u = ease.out(clamp((t - 108) / 6)), bob = t > 116 ? Math.sin((t - 116) * 0.35) * 6 : 0;
    const c1 = loc([PLATE_R[0] - 14, TOPY - 10]), c2 = loc([PLATE_R[0] + 16, TOPY - 10]);
    pM = reach({ ...SIT, lean: lerp(26, -10, u), head: lerp(10, -24, u) }, MXK, G4, lerpV(c1, [MXK + 74, G4 - 286 + bob], u), lerpV(c2, [MXK - 40, G4 - 296 - bob], u), false, KS);
  }
  const jM = J(MXK, G4, pM, false, KS);
  const toWorld = (p: V): V => [MXK + (p[0] - MXK) * dir, p[1]];
  // ---------------- the adult's arm puts the second cookie down
  const armIn = ease.inOut(clamp((t - 62) / 14)), armOut = ease.inOut(clamp((t - 82) / 12));
  const handA = lerpV(lerpV([1240, 980], [PLATE_R[0] + 20, TOPY - 32], armIn), [1240, 980], armOut);
  const placed = t >= 76;
  const gold = ease.out(clamp((t - 76) / 6));
  const crumbs = t >= 36 && t < 70;
  const cookieN = held ? [jN.wN[0] + 6, jN.wN[1] - 4] as V : [PLATE_L[0], PLATE_L[1] - 8] as V;
  const mostHands = [toWorld(jM.wN), toWorld(jM.wF)];
  return (
    <g transform={cam(1.38, 500, 1270)}>
      <rect x={-200} y={0} width={1480} height={1920} fill="#0b0b0e" />
      <rect x={-200} y={820} width={1480} height={G4 - 820} fill="#121216" />
      <rect x={-200} y={G4} width={1480} height={600} fill="#1a1a1f" />
      <rect x={-200} y={G4 - 2} width={1480} height={5} fill="#5a5a62" />
      {/* the left kid: NOW */}
      <KidChair x={NX} />
      <Hero x={NX} y={G4} s={KS} look={LOOK_KID} pose={pN} shadow={0.3} />
      <Table x0={240} x1={400} />
      <Plate c={PLATE_L} />
      {bites < 4 && <Cookie c={cookieN} bites={bites} />}
      {crumbs && Array.from({ length: 8 }, (_, i) => { const k = ((t - 36) * 0.9 + i * 4) % 22 / 22; return <circle key={i} cx={jN.head[0] + 30 + (rnd(i) - 0.5) * 30} cy={lerp(jN.head[1] + 30, G4 - 4, k)} r={3} fill="#bdb4a0" opacity={1 - k * 0.5} />; })}
      {/* the timer */}
      <Timer t={t} />
      {/* the right kid: MOST (mirrored when he faces the table) */}
      <Table x0={665} x1={825} />
      <Plate c={PLATE_R} />
      {!hasCookies && <><Cookie c={[PLATE_R[0] - 14, PLATE_R[1] - 8]} gold={gold} />{placed && <Cookie c={[PLATE_R[0] + 18, PLATE_R[1] - 10]} gold={gold} />}</>}
      {gold > 0 && !hasCookies && <Glow at={[PLATE_R[0], PLATE_R[1] - 10]} r={120} color={GOLD} a={0.5 * gold} />}
      <g transform={`translate(${MXK} 0) scale(${dir} 1) translate(${-MXK} 0) rotate(${rock} ${MXK - 40} ${G4})`}>
        <KidChair x={MXK} />
        <Hero x={MXK} y={G4} s={KS} look={LOOK_KID} pose={pM} shadow={0.3} />
      </g>
      {hasCookies && <><Glow at={[(mostHands[0][0] + mostHands[1][0]) / 2, mostHands[0][1]]} r={150} color={GOLD} a={0.45} /><Cookie c={[mostHands[0][0], mostHands[0][1] - 10]} gold={1} /><Cookie c={[mostHands[1][0], mostHands[1][1] - 10]} gold={1} /></>}
      {/* the adult's arm */}
      {armIn > 0 && armOut < 1 && <g>
        <line x1={1320} y1={960} x2={handA[0] + 30} y2={handA[1] - 12} stroke="#000" strokeWidth={50} strokeLinecap="round" />
        <line x1={1320} y1={960} x2={handA[0] + 30} y2={handA[1] - 12} stroke="#6e6e76" strokeWidth={42} strokeLinecap="round" />
        <rect x={handA[0] + 14} y={handA[1] - 36} width={14} height={40} rx={4} transform={`rotate(-62 ${handA[0] + 21} ${handA[1] - 16})`} fill="#4a4a52" stroke="#000" strokeWidth={2} />
        {!placed && <Cookie c={[handA[0] - 2, handA[1] + 22]} />}
        <circle cx={handA[0]} cy={handA[1]} r={20} fill="#d8d8dc" stroke="#000" strokeWidth={3} />
      </g>}
      <Tag x={jN.head[0]} y={jN.head[1] - 52} s="NOW" c={DIM} size={40} />
      <Tag x={toWorld(jM.head)[0]} y={Math.min(toWorld(jM.head)[1] - 52, hasCookies ? Math.min(mostHands[0][1], mostHands[1][1]) - 44 : 1e9)} s="MOST" c={t >= 76 ? GOLD : DIM} size={40} />
    </g>
  );
};
