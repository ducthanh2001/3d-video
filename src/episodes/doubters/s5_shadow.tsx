// Scene 5 (shadow) of "Your doubters are your future audience." (SCRIPT-doubters-audience.md v3, Cảnh 5).
// One real law of light: the closer the light, the bigger the shadow. Four torches labelled HA HA / LOSER / GIVE UP / NEVER
// step in on a small cowering YOU every beat; his shadow on the white wall grows by the real projection ratio
// (shadow scale = light→wall / light→figure). On the flip (t 76) the torches are right on him: the shadow fills the wall,
// YOU stands up with both arms raised, the giant shadow stands up with him, the light turns gold and the labels read FANS.
// Sound cues: torch steps (stand clack) 19, 38, 57; FLIP boom + shadow "stand up" 76; label flips 76/78/80/82; gold rings 76, 96.
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { HIP_H, Hero, HeroLook, Pose, mixPose, solvePose } from "../../kit/hero";
import { Glow, Rays } from "../../kit/fx";
import { springF } from "../../kit/motion";
import { EMOTE, GOLD, RED, SANS, Rings, YOU_LOOK, YouTag, shake } from "./common";

const FLIP = 76;
const XC = 540; // YOU's x (and the axis of the light cluster)
const WB = 1250; // wall base line (world y)
const FY = 1500; // YOU's feet (world y): he stands in front of the wall
const S = 0.62; // YOU scale (≈ 220 px tall)
const LY = 30; // effective light height above the floor (low torches aimed up at him) → his whole shadow stands on the wall
const GAP = 330; // figure → wall distance, same units as D
const PERSP = 0.85; // the wall is farther from the camera, so it is drawn a bit smaller
const H = HIP_H;

// light → figure distance after each step (the torches land on the beat)
const STEPS: [number, number][] = [[0, 1000], [19, 560], [38, 320], [57, 170], [FLIP, 66]];
const STEP_LEN = 9;
const stepU = (t: number, b: number) => clamp((t - (b - STEP_LEN)) / STEP_LEN);
const distAt = (t: number) => {
  let d = STEPS[0][1];
  for (let i = 1; i < STEPS.length; i++) {
    const [b, v] = STEPS[i], u = stepU(t, b);
    if (u >= 1) d = v; else { if (u > 0) d = lerp(d, v, ease.inOut(u)); break; }
  }
  return d;
};
/** the torches' little stomp hop during a step */
const hopAt = (t: number) => {
  for (let i = 1; i < STEPS.length; i++) { const u = stepU(t, STEPS[i][0]); if (u > 0 && u < 1) return Math.sin(u * Math.PI) * 16; }
  return 0;
};

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixHex = (a: string, b: string, u: number) => {
  const A = hex(a), B = hex(b), k = clamp(u);
  return "#" + A.map((x, i) => Math.round(lerp(x, B[i], k)).toString(16).padStart(2, "0")).join("");
};

// ------------------------------------------------------------------ acting
const COWER: Pose = { hip: [-18, -H + 78], lean: 36, head: 38, hN: [52, -50], hF: [42, -36], elbow: 1, fN: [44, 0], fF: [-60, 0] };
const LOAD: Pose = { hip: [-10, -H + 90], lean: 26, head: 6, hN: [26, 44], hF: [12, 54], elbow: 1, fN: [48, 0], fF: [-58, 0] };
const TALL: Pose = EMOTE.armsWide();
/** cower depth after each torch step (flinch 2 f after the stomp lands) */
const CW: [number, number][] = [[0, 0], [21, 0.4], [40, 0.72], [59, 1]];
const youPose = (t: number): { pose: Pose; lift: number } => {
  if (t < FLIP - 7) {
    let c = 0;
    for (const [f, v] of CW) { if (t >= f + 5) c = v; else if (t > f) { c = lerp(c, v, ease.out((t - f) / 5)); break; } else break; }
    const p = mixPose(EMOTE.shieldUp(), COWER, c);
    // jolt back on each stomp, decaying
    let j = 0;
    for (const [f] of CW.slice(1)) if (t >= f && t < f + 12) j = Math.max(j, Math.sin(clamp((t - f) / 4) * Math.PI * 0.5) * (1 - clamp((t - f - 4) / 8)));
    const tr = Math.sin(t * 1.9) * (0.8 + c * 1.4); // trembling
    return { pose: { ...p, hip: [p.hip[0] - 12 * j + tr, p.hip[1] + 6 * j], lean: p.lean + 7 * j, head: p.head + 6 * j }, lift: 0 };
  }
  if (t < FLIP) return { pose: mixPose(COWER, LOAD, ease.inOut((t - (FLIP - 7)) / 7)), lift: 0 }; // gathering: arms drop, head comes up
  // the rise: fast, overshooting, a small hop of power
  const u = (t - FLIP) / 9;
  if (u < 1) return { pose: mixPose(LOAD, TALL, ease.back(u)), lift: Math.sin(clamp(u) * Math.PI) * 26 };
  const b = Math.sin((t - FLIP - 9) * 0.11), sp = springF(t, FLIP + 9, 0.45, 1.6);
  return { pose: { ...TALL, lean: TALL.lean + b * 2 - (1 - sp) * 3, head: TALL.head + b * 3, hN: [TALL.hN[0] + b * 4, TALL.hN[1] - b * 5], hF: [TALL.hF[0] - b * 4, TALL.hF[1] - b * 5] }, lift: 0 };
};

// ------------------------------------------------------------------ torches
type TorchDef = { side: -1 | 1; front: boolean; label: string };
const TORCHES: TorchDef[] = [
  { side: -1, front: false, label: "HA HA" },
  { side: 1, front: false, label: "NEVER" },
  { side: -1, front: true, label: "LOSER" },
  { side: 1, front: true, label: "GIVE UP" },
];
const torchPlace = (t: number, d: TorchDef, i: number, D: number) => {
  const off = 165 + 140 * Math.sqrt(D / 1000) + (d.front ? 52 : 0);
  // back row: tall stands aimed at his head; front row: short stands aimed at his hips
  const fy = d.front ? 1650 : 1552, s = d.front ? 1.06 : 0.94, stand = d.front ? 62 : 128;
  const mock = t < FLIP ? Math.sin(t * 0.55 + i * 1.7) * 3 : Math.sin(t * 0.08 + i) * 1.2; // "laughing" jiggle, calm after the flip
  const x = XC + d.side * off, py = fy - stand * s - hopAt(t + i * 0.8) + mock;
  return { x, fy, py, s };
};
const LENS = 98;

const TorchBody: React.FC<{ a: number; s: number; label: string; flipU: number; lit: string; gold: number }> = ({ a, s, label, flipU, lit, gold }) => {
  const id = React.useId().replace(/:/g, "");
  const sy = Math.abs(Math.cos(flipU * Math.PI)), shown = flipU < 0.5 ? label : "FANS", isFan = flipU >= 0.5;
  const upside = Math.cos((a * Math.PI) / 180) < 0;
  const fs = shown.length > 5 ? 22 : 26;
  return (
    <g transform={`rotate(${a}) scale(${s})`}>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a8a92" /><stop offset="0.35" stopColor="#4a4a52" /><stop offset="1" stopColor="#1c1c22" /></linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9c9ca4" /><stop offset="0.4" stopColor="#55555d" /><stop offset="1" stopColor="#202026" /></linearGradient>
      </defs>
      {/* tail cap */}
      <rect x={-112} y={-21} width={18} height={42} rx={6} fill="#26262c" stroke="#000" strokeWidth={3} />
      {/* body tube */}
      <rect x={-100} y={-25} width={142} height={50} rx={11} fill={`url(#${id}b)`} stroke="#000" strokeWidth={3.5} />
      {[-94, -88].map((gx) => <line key={gx} x1={gx} y1={-22} x2={gx} y2={22} stroke="#000" strokeWidth={2} opacity={0.6} />)}
      {/* switch */}
      <rect x={-6} y={-33} width={22} height={10} rx={3} fill="#2a2a30" stroke="#000" strokeWidth={2.5} />
      {/* head cone + bezel + lens */}
      <path d={`M40 -27 L84 -44 L84 44 L40 27 Z`} fill={`url(#${id}h)`} stroke="#000" strokeWidth={3.5} strokeLinejoin="round" />
      <rect x={82} y={-48} width={15} height={96} rx={6} fill="#c3c3ca" stroke="#000" strokeWidth={3} />
      <ellipse cx={LENS} cy={0} rx={7} ry={41} fill={lit} stroke="#000" strokeWidth={2} />
      <ellipse cx={LENS + 1} cy={0} rx={4} ry={26} fill="#fff" opacity={0.9} />
      {/* the label: a strip of tape on the body (red, then gold FANS) */}
      <g transform={`translate(-12 0) ${upside ? "rotate(180)" : ""} scale(1 ${Math.max(0.04, sy)})`}>
        <rect x={-52} y={-18} width={104} height={36} rx={4} fill={isFan ? GOLD : RED} stroke="#000" strokeWidth={2.5} />
        <text x={0} y={fs * 0.36} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={1} fill={isFan ? "#1a1205" : "#fff"}>{shown}</text>
      </g>
      {gold > 0 && <ellipse cx={LENS} cy={0} rx={10} ry={44} fill="none" stroke={GOLD} strokeWidth={3} opacity={gold * 0.8} />}
    </g>
  );
};
const Stand: React.FC<{ x: number; fy: number; py: number; s: number }> = ({ x, fy, py, s }) => (
  <g stroke="#000" strokeLinecap="round">
    {[-34, 34, 0].map((dx, k) => <line key={k} x1={x} y1={fy - 30 * s} x2={x + dx * s} y2={fy + (k === 2 ? 6 : 0)} strokeWidth={9 * s} />)}
    {[-34, 34, 0].map((dx, k) => <line key={`i${k}`} x1={x} y1={fy - 30 * s} x2={x + dx * s} y2={fy + (k === 2 ? 6 : 0)} strokeWidth={4.5 * s} stroke="#55555c" />)}
    <line x1={x} y1={fy - 28 * s} x2={x} y2={py + 8} strokeWidth={11 * s} />
    <line x1={x} y1={fy - 28 * s} x2={x} y2={py + 8} strokeWidth={5.5 * s} stroke="#6a6a72" />
    <circle cx={x} cy={py} r={10 * s} fill="#2a2a30" strokeWidth={3} />
  </g>
);

/** a light beam from the lens toward the target, spreading and fading past it */
const Beam: React.FC<{ from: V; to: V; col: string; a: number; w0: number }> = ({ from, to, col, a, w0 }) => {
  const id = React.useId().replace(/:/g, "");
  const dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const len = L + 300, w1 = w0 + len * 0.42;
  const E: V = [from[0] + ux * len, from[1] + uy * len];
  const d = `M${from[0] + nx * w0} ${from[1] + ny * w0} L${E[0] + nx * w1} ${E[1] + ny * w1} L${E[0] - nx * w1} ${E[1] - ny * w1} L${from[0] - nx * w0} ${from[1] - ny * w0} Z`;
  return (
    <g style={{ mixBlendMode: "screen" }}>
      <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1={from[0]} y1={from[1]} x2={E[0]} y2={E[1]}>
        <stop offset="0" stopColor={col} stopOpacity={a} /><stop offset="0.55" stopColor={col} stopOpacity={a * 0.45} /><stop offset="1" stopColor={col} stopOpacity={0} />
      </linearGradient></defs>
      <path d={d} fill={`url(#${id})`} />
    </g>
  );
};

const SHADOW_LOOK: HeroLook = { body: "#07070a", far: "#07070a", ink: "#07070a", glow: 0, width: YOU_LOOK.width, head: YOU_LOOK.head };

// ------------------------------------------------------------------ camera
const camAt = (t: number) => {
  let z: number, fy: number;
  if (t < FLIP) { const u = ease.inOut(t / FLIP); z = lerp(1.2, 1.0, u); fy = lerp(1430, 1390, u); }
  else if (t < FLIP + 16) { const u = ease.burst((t - FLIP) / 16); z = lerp(1.0, 0.72, u); fy = lerp(1390, 1030, u); }
  else { const u = ease.inOut((t - FLIP - 16) / (151 - FLIP - 16)); z = lerp(0.72, 0.77, u); fy = lerp(1030, 1040, u); }
  let [sx, sy] = shake(t, FLIP + 1, 34, 22);
  for (const [b] of STEPS.slice(1, 4)) { const [a1, a2] = shake(t, b, 6, 8); sx += a1; sy += a2; }
  return { z, fy, sx, sy };
};

export const Scene5: React.FC<{ t: number }> = ({ t }) => {
  const D = distAt(t);
  const kk = 1 + GAP / D; // real projection ratio: light→wall / light→figure
  const ks = PERSP * kk; // on screen
  const g = ease.inOut(clamp((t - FLIP) / 5)); // red → gold
  const flash = t >= FLIP ? Math.exp(-(t - FLIP) / 4) : 0;
  const beamCol = mixHex("#ff3b30", GOLD, g);
  const lensCol = mixHex("#ffb0a6", "#fff3cf", g);
  const wallTint = mixHex("#e9b5ae", "#ffe9b8", g);
  const { pose, lift } = youPose(t);
  const jY = solvePose(pose);
  const headW: V = [XC + S * jY.head[0], FY - lift + S * jY.head[1]];
  const chest: V = [XC + S * jY.sh[0] * 0.8, FY - lift + S * (jY.sh[1] * 0.75 + jY.hip[1] * 0.25)];
  // shadow: a point h px above the floor lands at wall height LY + (h - LY)·kk; drawn ×PERSP
  const shRootY = WB + PERSP * LY * (kk - 1) - PERSP * kk * lift;
  const shHead: V = [XC + (headW[0] - XC) * ks, shRootY + S * ks * jY.head[1]];
  const poolR = 320 + 120 * kk, poolY = WB - PERSP * LY - 46 * kk, poolA = clamp(0.5 + 0.045 * kk + flash * 0.3, 0, 1);
  const c = camAt(t);
  const places = TORCHES.map((d, i) => torchPlace(t, d, i, D));
  const aimHead: V = [headW[0] - 6, headW[1] + 6], aimHip: V = [XC + S * jY.hip[0], FY - lift + S * jY.hip[1] - 10];
  const aimOf = (i: number): V => (TORCHES[i].front ? aimHip : aimHead);

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#050506" />
      <g transform={`translate(${540 + c.sx} ${1300 + c.sy}) scale(${c.z}) translate(${-XC} ${-c.fy})`}>
        <defs>
          <radialGradient id="s5pool" cx={XC} cy={poolY} r={poolR} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={wallTint} stopOpacity={poolA} />
            <stop offset="0.45" stopColor={wallTint} stopOpacity={poolA * 0.72} />
            <stop offset="1" stopColor={wallTint} stopOpacity={0} />
          </radialGradient>
          <radialGradient id="s5floor" cx={XC} cy={FY + 30} r={520} gradientUnits="userSpaceOnUse" gradientTransform={`translate(${XC} ${FY + 30}) scale(1 0.32) translate(${-XC} ${-FY - 30})`}>
            <stop offset="0" stopColor={beamCol} stopOpacity={0.38 + 0.2 * g} />
            <stop offset="1" stopColor={beamCol} stopOpacity={0} />
          </radialGradient>
          <linearGradient id="s5fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2a2f" /><stop offset="1" stopColor="#0c0c0e" /></linearGradient>
          <linearGradient id="s5fs" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#000" stopOpacity={0.75} /><stop offset="1" stopColor="#000" stopOpacity={0.55} /></linearGradient>
          <clipPath id="s5wall"><rect x={-1400} y={-2400} width={3900} height={WB + 2400} /></clipPath>
          <filter id="s5blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={1.5 + 0.5 * ks} /></filter>
        </defs>

        {/* the back wall: plain white, lit by the torches */}
        <rect x={-1400} y={-2400} width={3900} height={WB + 2400} fill="#4a4a50" />
        <rect x={-1400} y={-2400} width={3900} height={WB + 2400} fill="url(#s5pool)" />
        {g > 0 && <Rays f={t} at={shHead} n={18} len={1500} a={0.4 * g} color={GOLD} speed={0.12} width={6} />}

        {/* YOUR SHADOW on the wall (same pose, projected); two faint ghosts from the outer torches */}
        <g clipPath="url(#s5wall)">
          <g filter="url(#s5blur)">
            {[-1, 1].map((sd) => (
              <Hero key={sd} x={XC + sd * (5 + 3.2 * ks)} y={shRootY} s={S * ks} pose={pose} look={SHADOW_LOOK} shadow={0} opacity={0.22} />
            ))}
            <Hero x={XC} y={shRootY} s={S * ks} pose={pose} look={SHADOW_LOOK} shadow={0} opacity={0.88} />
          </g>
        </g>
        {/* skirting + floor */}
        <rect x={-1400} y={WB - 14} width={3900} height={14} fill="#1c1c20" />
        <rect x={-1400} y={WB} width={3900} height={1600} fill="url(#s5fl)" />
        <rect x={-1400} y={WB} width={3900} height={3} fill="#5c5c62" opacity={0.6} />
        <ellipse cx={XC} cy={FY + 30} rx={520} ry={170} fill="url(#s5floor)" />
        {/* floor shadow: from his feet straight back to the wall */}
        <path d={`M${XC - 30} ${FY} L${XC + 30} ${FY} L${XC + 24 * ks} ${WB} L${XC - 24 * ks} ${WB} Z`} fill="url(#s5fs)" opacity={0.85} />

        {/* beams (behind him, light passes him to reach the wall) */}
        {places.map((p, i) => {
          const aim = aimOf(i), a = Math.atan2(aim[1] - p.py, aim[0] - p.x), lens: V = [p.x + Math.cos(a) * LENS * p.s, p.py + Math.sin(a) * LENS * p.s];
          return <Beam key={i} from={lens} to={aim} col={beamCol} a={0.42 + 0.15 * g + flash * 0.3} w0={34 * p.s} />;
        })}

        {/* YOU */}
        {g > 0 && <Glow at={chest} r={260} color={GOLD} a={0.55 * g} />}
        <Hero x={XC} y={FY - lift} s={S} pose={pose} look={YOU_LOOK} shadow={0.5} />
        {/* sweat flicks on each flinch */}
        {CW.slice(1).map(([f], k) => [0, 1].map((q) => {
          const u = (t - f) / 14;
          if (u < 0 || u > 1) return null;
          const x = headW[0] - 10 - u * (30 + q * 22), y = headW[1] - 18 - Math.sin(u * Math.PI) * (26 + q * 10) + u * 30;
          return <path key={`${k}${q}`} d={`M${x} ${y - 9} Q${x + 6} ${y} ${x} ${y + 4} Q${x - 6} ${y} ${x} ${y - 9} Z`} fill="#dfe8f2" stroke="#000" strokeWidth={1.5} opacity={1 - u} />;
        }))}
        <Rings t={t} t0={FLIP} at={chest} gold n={3} r1={300} dur={24} w={9} />
        <Rings t={t} t0={FLIP + 20} at={chest} gold n={2} r1={240} dur={24} w={6} />
        <YouTag x={XC} y={FY + 58} gold={g > 0.5} size={46} />{/* under his feet: above him is his shadow's space */}

        {/* the four torches on their stands (back row, then front row) */}
        {places.map((p, i) => {
          const d = TORCHES[i];
          const aim = aimOf(i), a = (Math.atan2(aim[1] - p.py, aim[0] - p.x) * 180) / Math.PI;
          const lens: V = [p.x + Math.cos((a * Math.PI) / 180) * LENS * p.s, p.py + Math.sin((a * Math.PI) / 180) * LENS * p.s];
          const fU = clamp((t - (FLIP + i * 2)) / 6);
          return (
            <g key={i}>
              <ellipse cx={p.x} cy={p.fy + 4} rx={48 * p.s} ry={9 * p.s} fill="#000" opacity={0.6} />
              <Stand x={p.x} fy={p.fy} py={p.py} s={p.s} />
              <g transform={`translate(${p.x} ${p.py})`}><TorchBody a={a} s={p.s} label={d.label} flipU={fU} lit={lensCol} gold={g} /></g>
              <Glow at={lens} r={70 + 30 * g + flash * 50} color={beamCol} a={0.85} />
            </g>
          );
        })}
      </g>
      {flash > 0.02 && <rect x={0} y={0} width={1080} height={1920} fill="#fff4d6" opacity={flash * 0.35} style={{ mixBlendMode: "screen" }} />}
    </g>
  );
};
