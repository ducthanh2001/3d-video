// V4 "It's what you do in the dark / that puts you in the light.": a cut-away garage at 2:14 AM, one swinging bulb, an old
// sedan with the hood up, a man turning a wrench night after night (NIGHT 1 -> 214, the primer patches go). He shuts the hood,
// crouches at the roll-up door and on the flip yanks it up: morning sun pours in gold over the finished car, the camera pulls
// back and two people outside stop to look.
import React from "react";
import { V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { Hero, Pose, STRIDE, mixPose, walk } from "../../kit/hero";
import { Glow } from "../../kit/fx";
import { BOLD, BOLD_GREY, GOLD, SANS } from "../samehours/StyleFrames";
import { BEAT, FLIP } from "./events";
import { INK, JJ, Sweat, W, camT, reachTo } from "./common";

const GG = 1385, CEIL = 827, GB = 1310, S = 0.75, CARX = 330;
const DX0 = 720, DX1 = 1040, DTOP = 956;
const HINGE: V = [CARX + 168, GG - 132];
const nightAt = (t: number) => (t < 19 ? 1 : t < 38 ? 2 : t < 50 ? 7 : t < 58 ? 60 : 214);
const hoodAng = (t: number) => (t < 56 ? 58 : t < 60 ? 58 * (1 - ease.in((t - 56) / 4)) : 0);
const hoodFront = (a: number): V => { const r = (-a - 4.5) * (Math.PI / 180); return [HINGE[0] + 182 * Math.cos(r), HINGE[1] + 182 * Math.sin(r) + 12]; };
const barY = (t: number) => (t < FLIP ? GB : lerp(GB, 1052, ease.out(clamp((t - FLIP + 2) / 10))));

const Sedan: React.FC<{ hood: number; primer: number; lit: number; t: number }> = ({ hood, primer, lit, t }) => {
  const body = "M-352 -38 L-352 -92 Q-350 -112 -322 -116 L-222 -122 L-150 -214 Q-140 -226 -118 -228 L60 -228 Q84 -226 100 -212 L168 -132 L318 -118 Q352 -112 354 -86 L354 -38 Z";
  const wheel = (cx: number) => (
    <g key={cx} transform={`translate(${cx} -40)`}>
      <circle r={52} fill="#121214" stroke={INK} strokeWidth={3} /><circle r={30} fill="url(#sg-rim)" stroke={INK} strokeWidth={2} />
      {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={18 * Math.cos((a * Math.PI) / 180)} cy={18 * Math.sin((a * Math.PI) / 180)} r={3.5} fill="#55585e" />)}
      <circle r={8} fill="#7a7e86" />
    </g>
  );
  return (
    <g transform={`translate(${CARX} ${GG})`}>
      <ellipse cx={0} cy={2} rx={380} ry={12} fill="#000" opacity={0.6} />
      <path d={body} fill="url(#sg-car)" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d="M-345 -96 L348 -96" stroke="#fff" strokeOpacity={0.18} strokeWidth={4} />
      <path d="M-140 -206 L-30 -206 L-30 -138 L-196 -138 Z M-18 -206 L84 -206 L148 -138 L-18 -138 Z" fill="#22262c" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d="M-120 -200 L-90 -200 L-140 -144 L-170 -144 Z M10 -200 L36 -200 L-6 -144 L-14 -144 Z" fill="#fff" opacity={0.1} />
      <line x1={-36} y1={-132} x2={-40} y2={-44} stroke={INK} strokeWidth={2.5} /><line x1={152} y1={-132} x2={150} y2={-48} stroke={INK} strokeWidth={2.5} />
      <rect x={-12} y={-118} width={26} height={7} rx={3} fill="#3a3a42" /><rect x={-150} y={-118} width={26} height={7} rx={3} fill="#3a3a42" />
      <rect x={334} y={-108} width={20} height={16} rx={4} fill="#e8e4cc" stroke={INK} strokeWidth={2} />
      <rect x={-354} y={-104} width={12} height={16} rx={3} fill="#5a3030" stroke={INK} strokeWidth={2} />
      <rect x={340} y={-72} width={18} height={30} rx={4} fill="#2e2e34" stroke={INK} strokeWidth={2} /><rect x={-358} y={-72} width={18} height={30} rx={4} fill="#2e2e34" stroke={INK} strokeWidth={2} />
      <path d="M-282 -40 A62 62 0 0 1 -158 -40 Z M168 -40 A62 62 0 0 1 292 -40 Z" fill="#0c0c0e" />
      {primer > 0.01 && <g opacity={primer}>
        {[[-260, -80, 46, 22], [40, -170, 36, 18], [200, -96, 50, 20], [-90, -76, 34, 16]].map(([x, y, rx, ry], i) => <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="#5a5c62" stroke="#3a3c42" strokeWidth={2} />)}
      </g>}
      {wheel(-220)}{wheel(230)}
      {/* engine bay + hood */}
      {hood > 0.5 && <g>
        <path d="M170 -132 L320 -118 L330 -96 L174 -96 Z" fill="#0e0e10" stroke={INK} strokeWidth={2} />
        <rect x={196} y={-128} width={70} height={30} rx={4} fill="#3a3c42" stroke={INK} strokeWidth={2} />
        <ellipse cx={290} cy={-118} rx={22} ry={8} fill="#5a5c62" stroke={INK} strokeWidth={2} />
        <path d="M186 -106 q30 -18 60 0" fill="none" stroke="#2a2a30" strokeWidth={5} />
      </g>}
      <g transform={`rotate(${-hood} 168 -132)`}>
        <path d="M168 -134 L318 -120 Q340 -116 350 -104 L344 -100 L166 -124 Z" fill="url(#sg-car)" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      </g>
      {lit > 0 && <path d={body} fill={GOLD} opacity={0.22 * lit} style={{ mixBlendMode: "screen" }} />}
      {lit > 0 && <path d="M-330 -112 L-222 -118 L-150 -210 L60 -224 L100 -208 L168 -128 L318 -114" fill="none" stroke="#ffe6a8" strokeWidth={4} opacity={0.8 * lit} />}
      {lit > 0 && [[-120, -214], [300, -112], [230, -70]].map(([x, y], i) => <path key={i} transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * Math.abs(Math.sin(t * 0.15 + i))})`} d="M0 -16 Q2 -2 16 0 Q2 2 0 16 Q-2 2 -16 0 Q-2 -2 0 -16 Z" fill="#fff4cc" opacity={lit} />)}
    </g>
  );
};

const Ped: React.FC<{ t: number; x0: number; x1: number; t0: number; t1: number; turn?: boolean; seed: number; point?: boolean }> = ({ t, x0, x1, t0, t1, turn, seed, point }) => {
  const s = 0.55, y = 1300, u = clamp((t - t0) / (t1 - t0)), x = lerp(x0, x1, u), flip = x1 < x0;
  let pose: Pose = walk(Math.abs(x - x0) / (2 * STRIDE * s));
  const stopped = t >= t1;
  if (stopped) { const k = ease.inOut(clamp((t - t1) / 6)); pose = mixPose(walk(Math.abs(x1 - x0) / (2 * STRIDE * s)), point ? { hip: [0, -188], lean: -2, head: 6, hN: [128, 6], hF: [-8, 130], fN: [16, 0], fF: [-16, 0], elbow: 1 } : { hip: [0, -188], lean: 2, head: 10 + seed, hN: [10, 130], hF: [-8, 130], fN: [16, 0], fF: [-16, 0] }, k); }
  return <Hero x={x} y={y} s={s} look={BOLD_GREY} flip={stopped && turn ? !flip : flip} pose={pose} shadow={0} />;
};

export const GarageScene: React.FC<{ t: number }> = ({ t }) => {
  const open = t >= FLIP, by = barY(t), sun = open ? ease.out(clamp((t - FLIP + 2) / 8)) : 0;
  const z = open ? lerp(1.4, 1.0, ease.out(clamp((t - FLIP) / 50))) : 1.4;
  const focus: V = open ? lerpV([640, 1140], [545, 1130], ease.out(clamp((t - FLIP) / 50))) : [640, 1140];
  const hood = hoodAng(t), nights = nightAt(t), primer = clamp(1 - (nights - 1) / 120);
  // ---- the man
  let x = 752, flip = true, pose: Pose;
  const work: Pose = { hip: [-10, -176], lean: 52, head: 30, hN: [0, 0], hF: [0, 0], fN: [30, 0], fF: [-40, 0], elbow: 1 };
  const bt = ((t / BEAT) % 1 + 1) % 1, turn = Math.sin(Math.min(1, bt / 0.5) * Math.PI);
  const wrench: V = [CARX + 268 + 18 * Math.cos(turn * 2.2), GG - 116 - 10 * Math.sin(turn * 2.2)];
  const crouch: Pose = { hip: [-14, -104], lean: 40, head: -6, hN: [0, 0], hF: [0, 0], fN: [40, 0], fF: [-34, 0], elbow: 1 };
  const handle: V = [890, GB - 8];
  if (t < 54) pose = reachTo(work, x, GG, wrench, [CARX + 236, GG - 108], true, S);
  else if (t < 62) { const hf = hoodFront(hood); pose = reachTo({ ...work, lean: lerp(52, 40, clamp((t - 54) / 4)) }, x, GG, [hf[0] + 6, hf[1] - 6], [hf[0] + 20, hf[1] - 4], true, S); }
  else if (t < 66) pose = mixPose({ ...work, lean: 30, hN: [40, 50], hF: [30, 56] }, { hip: [0, -188], lean: 6, head: 18, hN: [44, 46], hF: [40, 52], fN: [18, 0], fF: [-16, 0], elbow: 1 }, ease.inOut((t - 62) / 4));
  else if (t < 72) { flip = false; const u = ease.inOut((t - 66) / 6); x = lerp(752, 796, u); pose = walk((x - 752) / (2 * STRIDE * S)); }
  else if (t < FLIP) { flip = false; x = 796; const u = ease.out(clamp((t - 70) / 4)); pose = reachTo(mixPose(walk(44 / (2 * STRIDE * S)), crouch, u), x, GG, handle, [handle[0] - 14, handle[1] + 2], false, S); }
  else {
    flip = false; x = 796;
    const u = ease.out(clamp((t - FLIP + 1) / 6));
    const up: Pose = { hip: [0, -190], lean: -6, head: -16, hN: [0, 0], hF: [0, 0], fN: [26, 0], fF: [-24, 0], elbow: 1 };
    const base = mixPose(crouch, up, u);
    const breath = Math.sin(t * 0.32) * 3;
    const bar: V = [884, Math.max(by, 1046) + 4];
    pose = reachTo({ ...base, lean: base.lean + (t > 90 ? breath * 0.5 : 0) }, x, GG, bar, t < 84 ? [bar[0] - 16, bar[1] + 4] : lerpV([bar[0] - 16, bar[1] + 4], [790, GG - 150 + breath], ease.inOut((t - 84) / 8)), false, S);
  }
  const j = JJ(x, GG, pose, flip, S);
  const sway = Math.sin(t * 0.13) * 9 * (open ? 0.3 : 1), cord = 128, bulb: V = [600 + cord * Math.sin((sway * Math.PI) / 180), CEIL + cord * Math.cos((sway * Math.PI) / 180)];
  const clock = open ? "6:12 AM" : "2:14 AM";
  return (
    <g transform={camT(z, focus)}>
      {/* outside: the morning beyond the right wall */}
      {open && <g opacity={sun}>
        <rect x={1100} y={700} width={600} height={550} fill="url(#sg-dawn)" />
        <rect x={1100} y={1250} width={600} height={60} fill="#2a2620" />
      </g>}
      {/* back wall + floor */}
      <rect x={0} y={CEIL} width={1060} height={GB - CEIL} fill="#121216" />
      {Array.from({ length: 11 }, (_, r) => <line key={r} x1={0} y1={CEIL + 40 + r * 44} x2={1060} y2={CEIL + 40 + r * 44} stroke="#18181d" strokeWidth={2} />)}
      <path d={`M0 ${GB} L1060 ${GB} L1060 1400 L0 1400 Z`} fill="#1b1b20" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <line key={i} x1={i * 170} y1={GB} x2={i * 170 - 40} y2={1400} stroke="#232328" strokeWidth={2} />)}
      {/* pegboard + tools */}
      <rect x={60} y={900} width={250} height={150} fill="#1a1a1f" stroke="#26262c" strokeWidth={3} />
      {[[90, 930, 70], [130, 925, 90], [170, 935, 60], [210, 920, 100], [255, 930, 80]].map(([tx, ty, l], i) => <g key={i}><line x1={tx} y1={ty} x2={tx} y2={ty + l} stroke="#4a4a52" strokeWidth={6} strokeLinecap="round" /><circle cx={tx} cy={ty} r={7} fill="none" stroke="#4a4a52" strokeWidth={4} /></g>)}
      {/* digital clock + night count */}
      <rect x={350} y={872} width={150} height={56} rx={6} fill="#0a0a0c" stroke="#2a2a30" strokeWidth={3} />
      <text x={425} y={912} textAnchor="middle" fontFamily='"Consolas", "Courier New", monospace' fontWeight={700} fontSize={32} fill={W}>{clock}</text>
      <text x={880} y={900} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={34} letterSpacing={2} fill={W} stroke="#000" strokeWidth={5} paintOrder="stroke">NIGHT {nights}</text>
      {/* the door opening: morning outside */}
      <clipPath id="sg-open"><rect x={DX0} y={DTOP} width={DX1 - DX0} height={GB - DTOP} /></clipPath>
      <g clipPath="url(#sg-open)">
        <rect x={DX0} y={DTOP} width={DX1 - DX0} height={GB - DTOP} fill={open ? "url(#sg-dawn)" : "#0a0a0c"} />
        {open && <g opacity={sun}>
          <circle cx={960} cy={1250} r={38} fill="#fff1c0" /><Glow at={[960, 1240]} r={260} color={GOLD} a={0.6} />
          <rect x={DX0} y={1250} width={DX1 - DX0} height={60} fill="#3a3226" /><rect x={DX0} y={1250} width={DX1 - DX0} height={4} fill={GOLD} opacity={0.8} />
          <Ped t={t} x0={1120} x1={968} t0={80} t1={100} seed={0} point />
          <Ped t={t} x0={650} x1={800} t0={84} t1={106} turn seed={8} />
        </g>}
      </g>
      {/* the roll-up door: slats down to the bar */}
      <g>
        <rect x={DX0} y={DTOP} width={DX1 - DX0} height={by - DTOP} fill="#3a3a42" stroke={INK} strokeWidth={3} />
        {Array.from({ length: Math.max(0, Math.floor((by - DTOP) / 22)) }, (_, i) => <line key={i} x1={DX0 + 4} y1={by - 10 - i * 22} x2={DX1 - 4} y2={by - 10 - i * 22} stroke="#24242a" strokeWidth={4} />)}
        <rect x={DX0 - 4} y={by - 12} width={DX1 - DX0 + 8} height={14} fill="#5a5a62" stroke={INK} strokeWidth={2} />
        <rect x={866} y={by - 4} width={48} height={14} rx={5} fill="#8a8a92" stroke={INK} strokeWidth={2} />
        <rect x={DX0 - 10} y={DTOP - 40} width={DX1 - DX0 + 20} height={42} fill="#2a2a30" stroke={INK} strokeWidth={3} />
        <rect x={DX0 - 10} y={DTOP} width={10} height={GB - DTOP} fill="#26262c" /><rect x={DX1} y={DTOP} width={10} height={GB - DTOP} fill="#26262c" />
      </g>
      {/* sunlight on the floor */}
      {open && <g opacity={sun} style={{ mixBlendMode: "screen" }}>
        <path d={`M${DX0} ${GB} L${DX1} ${GB} L${DX1 - 160} 1400 L${DX0 - 300} 1400 Z`} fill={GOLD} opacity={0.35} />
        <path d={`M${DX0} ${by} L${DX1} ${by} L${DX1 - 160} 1400 L${DX0 - 300} 1400 L${DX0 - 300} 1300 Z`} fill="url(#sg-beam)" />
      </g>}
      {/* the bulb */}
      <line x1={600} y1={CEIL} x2={bulb[0]} y2={bulb[1]} stroke="#3a3a42" strokeWidth={3} />
      <path d={`M${bulb[0] - 12} ${bulb[1] + 4} L${bulb[0] + 12} ${bulb[1] + 4} L${bulb[0] + 60 * 6} ${GG + 20} L${bulb[0] - 60 * 6} ${GG + 20} Z`} fill="url(#sg-bulbcone)" opacity={open ? 0.3 : 1} />
      <circle cx={bulb[0]} cy={bulb[1] + 6} r={11} fill="#fff1c8" /><Glow at={[bulb[0], bulb[1] + 8]} r={120} color="#ffd9a0" a={open ? 0.2 : 0.55} />
      <Sedan hood={hood} primer={primer} lit={sun} t={t} />
      {open && <Glow at={[CARX + 200, GG - 140]} r={420} color={GOLD} a={0.28 * sun} />}
      <Hero x={x} y={GG} s={S} look={BOLD} flip={flip} pose={pose} />
      {t < 54 && <g><line x1={j.wN[0]} y1={j.wN[1]} x2={wrench[0] - 30} y2={wrench[1] + 8} stroke={INK} strokeWidth={9} strokeLinecap="round" /><line x1={j.wN[0]} y1={j.wN[1]} x2={wrench[0] - 30} y2={wrench[1] + 8} stroke="#b8bcc4" strokeWidth={5} strokeLinecap="round" /></g>}
      {(t < 60 || t > FLIP + 6) && <Sweat t={t} head={j.head} dir={flip ? 1 : -1} every={13} seed={6} s={0.8} />}
      {/* the cut-away: roof, side walls, floor slab */}
      <rect x={-40} y={780} width={1140} height={47} fill="#2a2a30" stroke="#4a4a52" strokeWidth={3} />
      <rect x={-40} y={780} width={40} height={660} fill="#2a2a30" stroke="#4a4a52" strokeWidth={3} />
      <rect x={1060} y={780} width={40} height={660} fill="#2a2a30" stroke="#4a4a52" strokeWidth={3} />
      <rect x={-40} y={1400} width={1140} height={40} fill="#2a2a30" stroke="#4a4a52" strokeWidth={3} />
      {Array.from({ length: 30 }, (_, i) => <line key={i} x1={-40 + i * 40} y1={827} x2={-40 + i * 40 + 30} y2={780} stroke="#3a3a42" strokeWidth={2} />)}
    </g>
  );
};
