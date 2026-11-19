// V2 "The bad news is time flies. / The good news is you're the pilot."
// A two-seat tandem trainer flying right through cloud, side view. The front seat is EMPTY and its stick wobbles by itself;
// YOU sits in the back gripping the canopy frame. Each beat the nose drops further, the clouds slide up, ALT (red) falls.
// Flip (local 76): YOU unbuckles and climbs over the front seat back; 95 sits, both hands on the stick; 114 pulls it to his
// chest: the nose comes up 12 deg, the ground drops out of frame, a gold sun shows top right, ALT turns gold and climbs.
// Camera: follows the plane (the plane stays mid-frame, the world moves).
import React from "react";
import { V, clamp, ease, lerp, lerpV, track } from "../../kit/core";
import { Hero, Pose } from "../../kit/hero";
import { Glow, SpeedLines } from "../../kit/fx";
import { GOLD, RED } from "../samehours/StyleFrames";
import { J } from "../pressure/Frames3";
import { Counter, LOOK, Tag, fmt, rnd, rotP } from "./common";

const SP = 0.74; // figure scale (the plane is ~3.5 standing figures long)
const P0: V = [545, 1100], PK = 1.2; // screen point of the plane's local origin (middle of the cockpit rim)
const REAR_HIP: V = [-150, -3], FRONT_HIP: V = [62, -3];
const BAR_X = -66;
const STICK_PIV: V = [150, 62], STICK_L = 152;

/** root of a Hero whose hip should sit at `hip` (local) */
const rootFor = (hip: V, p: Pose): V => [hip[0] - p.hip[0] * SP, hip[1] - p.hip[1] * SP];
const seated = (lean: number, head: number): Pose => ({ hip: [0, -106], lean, head, hN: [0, 0], hF: [0, 0], fN: [92, 0], fF: [116, 0], elbow: 1 });
/** aim the hands of a pose rooted at `root` at local points */
const aim = (p: Pose, root: V, hn: V, hf: V): Pose => {
  const sh = J(0, 0, p, false, 1).sh;
  const loc = (q: V): V => [(q[0] - root[0]) / SP - sh[0], (q[1] - root[1]) / SP - sh[1]];
  return { ...p, hN: loc(hn), hF: loc(hf) };
};

const pitchAt = (t: number) => track(t, [{ f: 0, v: 3 }, { f: 19, v: 6.5 }, { f: 38, v: 9.5 }, { f: 57, v: 12.5 }, { f: 114, v: 14 }, { f: 126, v: -12, e: "inOut" }, { f: 160, v: -12 }]);
const riseAt = (t: number) => track(t, [{ f: 0, v: 0, e: "linear" }, { f: 38, v: -70, e: "linear" }, { f: 76, v: -210, e: "linear" }, { f: 114, v: -390, e: "linear" }, { f: 126, v: -330, e: "inOut" }, { f: 160, v: 260, e: "linear" }]);

const CLOUDS = Array.from({ length: 9 }, (_, i) => ({ x: rnd(i * 3 + 1) * 1600, y: 380 + rnd(i * 5 + 2) * 1500, s: 0.8 + rnd(i * 7 + 3) * 1.2, d: 0.5 + rnd(i + 9) * 0.6 }));
const Puff: React.FC<{ x: number; y: number; s: number; a: number }> = ({ x, y, s, a }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={a}>
    <path d="M-150 30 Q-160 -10 -110 -18 Q-100 -70 -40 -62 Q-10 -110 50 -84 Q110 -96 118 -40 Q170 -30 160 30 Z" fill="#2c2f37" />
    <path d="M-110 -18 Q-100 -70 -40 -62 Q-10 -110 50 -84 Q110 -96 118 -40" fill="none" stroke="#4a4e58" strokeWidth={6} />
  </g>
);

const Ground: React.FC<{ y: number; t: number }> = ({ y, t }) => {
  if (y > 1960) return null;
  const off = (t * 14) % 260;
  return (
    <g>
      <rect x={0} y={y} width={1080} height={2000 - y + 400} fill="#141418" />
      <rect x={0} y={y - 2} width={1080} height={4} fill="#4a4a52" />
      {Array.from({ length: 7 }, (_, i) => <line key={i} x1={-260 + i * 260 - off} y1={y + 6} x2={-330 + i * 260 - off} y2={y + 400} stroke="#24242a" strokeWidth={4} />)}
      {Array.from({ length: 9 }, (_, i) => { const x = ((i * 170 - t * 14) % 1530 + 1530) % 1530 - 200; return <g key={`tr${i}`}><line x1={x} y1={y} x2={x} y2={y - 16} stroke="#2a2a30" strokeWidth={4} /><circle cx={x} cy={y - 26} r={14 + (i % 3) * 4} fill="#2a2a30" /></g>; })}
    </g>
  );
};

const Seat: React.FC<{ x: number; c: string }> = ({ x, c }) => (
  <g>
    <path d={`M${x} 40 L${x - 8} -118 Q${x - 6} -134 ${x + 10} -134 L${x + 22} -134 Q${x + 32} -130 ${x + 30} -116 L${x + 26} 40 Z`} fill={c} stroke="#000" strokeWidth={4} />
    <rect x={x - 4} y={-150} width={36} height={26} rx={8} fill={c} stroke="#000" strokeWidth={4} />
  </g>
);

export const Scene2: React.FC<{ t: number }> = ({ t }) => {
  const pitch = pitchAt(t), rise = riseAt(t);
  // ---- the stick: wobbling on its own until he takes it (92-95); pulled back at 114
  const grabbed = t >= 92;
  const wob = 13 * Math.sin(t * 0.42) + 6 * Math.sin(t * 1.1 + 1);
  const pull = ease.inOut(clamp((t - 114) / 8));
  const stickA = grabbed ? lerp(lerp(13 * Math.sin(92 * 0.42) + 6 * Math.sin(92 * 1.1 + 1), 4, clamp((t - 92) / 3)), -22, pull) : wob; // + = forward
  const grip: V = [STICK_PIV[0] + Math.sin((stickA * Math.PI) / 180) * STICK_L, STICK_PIV[1] - Math.cos((stickA * Math.PI) / 180) * STICK_L];
  // ---- YOU: grips the canopy bar; 76 unbuckles; 80-92 climbs over the front seat; 92-96 sits; then flies
  let hip: V = REAR_HIP, pose: Pose = seated(8, 10), hn: V = [BAR_X, -104], hf: V = [BAR_X + 4, -76];
  if (t < 76) pose = seated(8 + Math.sin(t * 1.3) * 1.5, 10);
  else if (t < 80) { const u = (t - 76) / 4; pose = seated(lerp(8, 14, u), 18); hn = lerpV([BAR_X, -104], [-120, -40], u); hf = lerpV([BAR_X + 4, -76], [-112, -30], u); }
  else if (t < 92) {
    const u = ease.inOut((t - 80) / 12);
    hip = [lerp(REAR_HIP[0], FRONT_HIP[0] - 10, u), REAR_HIP[1] - Math.sin(u * Math.PI) * 62];
    const lift = Math.sin(u * Math.PI);
    pose = { hip: [0, -106], lean: 18 + 46 * lift, head: -10, hN: [0, 0], hF: [0, 0], fN: [92 + 30 * lift, -150 * lift], fF: [60, -20 * lift], elbow: 1 };
    hn = lerpV([BAR_X + 10, -120], [130, -48], u); hf = lerpV([BAR_X + 20, -100], [150, -40], u);
  } else if (t < 96) {
    const u = ease.out((t - 92) / 4);
    hip = lerpV([FRONT_HIP[0] - 10, REAR_HIP[1]], FRONT_HIP, u);
    pose = seated(lerp(30, 14, u), lerp(-6, -4, u)); hn = [grip[0] - 2, grip[1] - 4]; hf = [grip[0] + 4, grip[1] + 6];
  } else {
    hip = FRONT_HIP;
    pose = seated(lerp(16, -6, pull), lerp(-4, -14, pull)); hn = [grip[0] - 2, grip[1] - 4]; hf = [grip[0] + 4, grip[1] + 6];
  }
  const root = rootFor(hip, pose);
  const posed = aim(pose, root, hn, hf);
  const jj = J(root[0], root[1], posed, false, SP);
  const toScreen = (q: V): V => { const r = rotP(q, [0, 0], pitch); return [P0[0] + r[0] * PK, P0[1] + r[1] * PK]; };
  const tagAt = toScreen([jj.head[0], -228]);
  const alt = t < 114 ? track(t, [{ f: 0, v: 3000 }, { f: 19, v: 2800 }, { f: 38, v: 2550 }, { f: 57, v: 2300 }, { f: 76, v: 2200 }, { f: 95, v: 2130 }, { f: 113, v: 2100 }]) : track(t, [{ f: 114, v: 2100 }, { f: 152, v: 3500, e: "in" }]);
  const climb = t >= 114;
  const sun = ease.out(clamp((t - 114) / 12));
  const sunY = 730 + 40 * (1 - sun);
  const prop = t * 1.9;
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#0a0b0f" />
      {CLOUDS.map((c, i) => {
        const x = ((c.x - t * 11 * c.d) % 1700 + 1700) % 1700 - 300, y = ((c.y + rise * c.d - 300) % 1700 + 1700) % 1700 + 150;
        return <Puff key={i} x={x} y={y} s={c.s} a={0.5 + 0.4 * c.d} />;
      })}
      {sun > 0 && <g opacity={sun}><Glow at={[905, sunY]} r={360} color={GOLD} a={0.45} /><circle cx={905} cy={sunY} r={62} fill="#ffd98a" /><circle cx={905} cy={sunY} r={48} fill="#fff1c8" /></g>}
      <Ground y={2050 + rise} t={t} />
      <SpeedLines f={t} at={[P0[0] - 560, P0[1]]} dir={pitch + 180} n={8} len={200} spread={420} a={0.35} seed={4} />
      <g transform={`translate(${P0[0]} ${P0[1]}) rotate(${pitch}) scale(${PK})`}>
        {/* cockpit interior behind the glass */}
        <path d="M-232 -38 Q-216 -150 -120 -176 L100 -180 Q200 -170 264 -38 Z" fill="#15181d" />
        {/* the seats: rear (YOU) and the EMPTY front one */}
        <Seat x={-206} c="#5a5c64" />
        <Seat x={12} c="#c9cbd2" />
        <line x1={BAR_X} y1={-40} x2={BAR_X + 8} y2={-178} stroke="#000" strokeWidth={13} />
        <line x1={BAR_X} y1={-40} x2={BAR_X + 8} y2={-178} stroke="#8e9198" strokeWidth={7} />
        {/* the front stick */}
        <line x1={STICK_PIV[0]} y1={STICK_PIV[1]} x2={grip[0]} y2={grip[1]} stroke="#000" strokeWidth={17} strokeLinecap="round" />
        <line x1={STICK_PIV[0]} y1={STICK_PIV[1]} x2={grip[0]} y2={grip[1]} stroke="#d4d6dc" strokeWidth={10} strokeLinecap="round" />
        <rect x={grip[0] - 11} y={grip[1] - 24} width={22} height={36} rx={9} fill="#222" stroke="#000" strokeWidth={3} transform={`rotate(${stickA} ${grip[0]} ${grip[1]})`} />
        {!grabbed && [0, 1].map((i) => <path key={i} d={`M${STICK_PIV[0] - 46 - i * 14} ${-96 - i * 12} Q${STICK_PIV[0]} ${-124 - i * 16} ${STICK_PIV[0] + 46 + i * 14} ${-96 - i * 12}`} fill="none" stroke="#e8e8ec" strokeWidth={3} opacity={0.55} strokeDasharray="8 7" />)}
        {/* the instrument panel */}
        <path d="M232 -40 L214 -96 L236 -100 L262 -40 Z" fill="#2a2c32" stroke="#000" strokeWidth={3} />
        {/* YOU */}
        <Hero x={root[0]} y={root[1]} s={SP} look={LOOK} pose={posed} shadow={0} />
        {t < 78 && <path d={`M${jj.sh[0] + 6} ${jj.sh[1] + 4} L${jj.hip[0] + 16} ${jj.hip[1] - 4}`} stroke="#3a3a42" strokeWidth={6} strokeLinecap="round" />}
        {/* the fuselage covers everything under the rim */}
        <path d="M-420 -26 L-226 -40 L262 -40 L290 -50 Q370 -54 402 -26 L402 30 Q370 70 290 72 L-60 84 Q-260 60 -420 8 Z" fill="url(#dy-hull)" stroke="#000" strokeWidth={4} />
        <path d="M270 -48 L270 70 M-120 -38 L-118 82 M-290 -32 L-290 50" stroke="#6c6e76" strokeWidth={3} />
        <path d="M-400 -10 L-200 -10 L270 -12" stroke="#ffffff" strokeWidth={3} opacity={0.35} />
        <rect x={320} y={18} width={34} height={8} rx={3} fill="#3a3a42" />
        {/* tail: fin + rudder, stabiliser */}
        <path d="M-300 -30 L-372 -198 L-420 -198 L-426 -20 Z" fill="url(#dy-hull)" stroke="#000" strokeWidth={4} />
        <path d="M-392 -196 L-398 -22" stroke="#6c6e76" strokeWidth={3} />
        <path d="M-300 -6 L-462 -14 Q-470 -6 -462 0 L-300 2 Z" fill="#b8bac2" stroke="#000" strokeWidth={3} />
        {/* low wing (seen edge-on), fixed gear with spats, tail wheel */}
        <path d="M-90 70 Q-104 80 -88 88 L170 84 Q186 78 170 70 Z" fill="#b8bac2" stroke="#000" strokeWidth={3} />
        <line x1={70} y1={84} x2={86} y2={150} stroke="#000" strokeWidth={10} /><line x1={70} y1={84} x2={86} y2={150} stroke="#8e9098" strokeWidth={5} />
        <circle cx={88} cy={164} r={20} fill="#18181c" stroke="#000" strokeWidth={3} />
        <path d="M58 164 Q60 140 92 140 Q124 142 122 164 Z" fill="#c9cbd2" stroke="#000" strokeWidth={3} />
        <line x1={-396} y1={8} x2={-402} y2={30} stroke="#8e9098" strokeWidth={5} /><circle cx={-402} cy={34} r={8} fill="#18181c" stroke="#000" strokeWidth={2} />
        {/* spinner + propeller (blurred disc) */}
        <path d="M402 -28 Q456 0 402 28 Z" fill="#d6d8de" stroke="#000" strokeWidth={3} />
        <ellipse cx={430} cy={0} rx={10} ry={150} fill="#e8e8ec" opacity={0.12} />
        <line x1={430} y1={-150 * Math.cos(prop)} x2={430} y2={150 * Math.cos(prop)} stroke="#c9cbd2" strokeWidth={9} strokeLinecap="round" opacity={0.5} />
        {/* the canopy glass on top */}
        <path d="M-232 -38 Q-216 -150 -120 -176 L100 -180 Q200 -170 264 -38" fill="url(#dy-glass)" stroke="#cfd6dc" strokeWidth={5} />
        <path d="M-180 -120 Q-150 -158 -90 -166 M120 -162 Q170 -150 210 -110" fill="none" stroke="#ffffff" strokeWidth={4} opacity={0.4} strokeLinecap="round" />
      </g>
      <Tag x={tagAt[0]} y={tagAt[1]} s="YOU" size={46} />
      <Counter x={520} y={1450} label="ALT" value={`${fmt(Math.round(alt / 10) * 10)} ft`} c={climb ? GOLD : RED} size={64} />
      <path d={climb ? "M772 1446 l18 -30 l18 30 Z" : "M772 1416 l18 30 l18 -30 Z"} fill={climb ? GOLD : RED} stroke="#000" strokeWidth={3} />
    </g>
  );
};
