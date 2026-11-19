// Scene 5 (glass) of "Make the days count" v6: "The days fall either way." / "Stand on them." (reveal at local 76).
// Close (0-76, warm light from above): fine sand drifts down like snow onto a sand mound. COUNTING (left) sits and counts the
// grains on one raised hand, DAYS runs faster and faster, the sand climbs his knees, hips, chest. YOU (right) treads the sand
// under his feet and rides the top of the pile up. Reveal (76-103): one eased zoom-out about a fixed point: they are inside a
// giant hourglass, the lower bulb nearly full. COUNTING is buried to the neck, still counting; YOU stands on the cone right under
// the neck in the gold light that comes through it and grips the glass at the neck. 110-170: a slow push back in, the light swells.
// World units: the neck centre is (540, 0); the figures are Hero s = 0.42 (about 166 tall). The glass lights up on the reveal.
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { HIP_H, Hero, Pose, armAt, mixPose } from "../../kit/hero";
import { Glow } from "../../kit/fx";
import { reach } from "../pressure/Frames3";
import { CNT_LOOK, Counter, GOLD, LabelTag, YOU_LOOK, fmt, rnd } from "./common";

const H = HIP_H, SF = 0.42, C = 540, FLIP = 76;
const NW = 28; // neck half width (inner)
const SAND_HI = "#cdb187", SAND_MID = "#8c7352", SAND_LO = "#2e251b", GRAIN = "#ead7b0";
const GLASS = "#93a7bc", GLASS_HI = "#d6e2ee";

// ---------------------------------------------------------------- time: sand level, count, treading
/** 0 at the start, 1 at the reveal (accelerating), then a slow creep to ~1.1 */
const level = (t: number) => (t < FLIP ? Math.pow(t / FLIP, 1.6) : 1 + 0.11 * (1 - Math.exp(-(t - FLIP) / 34)));
const RISE = 52, APEX0 = 176 + RISE * 1.11;
const apexY = (t: number) => APEX0 - RISE * level(t);
/** the sand surface: a cone (rounded tip, slope easing off towards the glass) */
const surfAt = (x: number, apex: number) => { const d = Math.hypot(x - C, 30) - 30; return apex + 110 * (1 - Math.exp(-d / 245)); };
/** inner half width of the lower bulb at height y (for grains that must stay inside the glass) */
const HW: V[] = [[16, 28], [63, 92], [120, 193], [191, 300], [283, 385], [400, 420]];
const hwLo = (y: number) => { if (y <= HW[0][0]) return HW[0][1]; for (let i = 1; i < HW.length; i++) if (y <= HW[i][0]) return lerp(HW[i - 1][1], HW[i][1], (y - HW[i - 1][0]) / (HW[i][0] - HW[i - 1][0])); return 420; };
const surfY = (x: number, t: number) => surfAt(x, apexY(t));
/** the grain clock: falls speed up to the reveal, then keep the reveal's pace */
const clock = (t: number) => (t < FLIP ? t + (0.8 * t * t) / FLIP : FLIP * 1.8 + 2.6 * (t - FLIP));
/** the count (continuous) */
const countAt = (t: number) => {
  const f = (u: number) => 1 + u / 8 + 14 * Math.pow(u / 38, 3);
  if (t < FLIP) return f(t);
  const d = 1 / 8 + (42 * FLIP * FLIP) / Math.pow(38, 3);
  return f(FLIP) + d * (t - FLIP);
};
const tapPhase = (t: number) => t / 10 + (t * t) / 1600;
const treadPhase = (t: number) => t / 22 + 0.000249 * t * t;

// ---------------------------------------------------------------- camera: world anchor a at screen s, zoom z
type Cam = { z: number; a: V; s: V };
const focus = (z: number, fx: number, fy: number, cx = 540, cy = 1150): Cam => ({ z, a: [fx, fy], s: [cx, cy] });
/** a pure zoom between two framings (about their common fixed point), zoom interpolated in log space */
const zoomBetween = (A: Cam, B: Cam, u: number): Cam => {
  const fx = (i: 0 | 1) => (A.a[i] * A.z - B.a[i] * B.z - A.s[i] + B.s[i]) / (A.z - B.z);
  const w: V = [fx(0), fx(1)];
  const s: V = [(w[0] - A.a[0]) * A.z + A.s[0], (w[1] - A.a[1]) * A.z + A.s[1]];
  return { z: Math.exp(lerp(Math.log(A.z), Math.log(B.z), u)), a: w, s };
};
const CLOSE0 = focus(2.2, 456, 205), CLOSE1 = focus(2.3, 460, 182);
const WIDE = focus(0.9, 540, 0, 540, 1120);
const PUSH: Cam = { z: 1.22, a: [560, 150], s: [(560 - 540) * 0.9 + 540, 150 * 0.9 + 1120] };
const camAt = (t: number): Cam => {
  if (t < FLIP) { const u = ease.inOut(t / FLIP); return { z: lerp(CLOSE0.z, CLOSE1.z, u), a: [lerp(CLOSE0.a[0], CLOSE1.a[0], u), lerp(CLOSE0.a[1], CLOSE1.a[1], u)], s: CLOSE0.s }; }
  if (t < 103) { const k = clamp((t - FLIP) / 27); return zoomBetween(CLOSE1, WIDE, k * k * k * (k * (6 * k - 15) + 10)); }
  if (t < 110) return WIDE;
  return zoomBetween(WIDE, PUSH, ease.inOut((t - 110) / 60));
};
const toScreen = (c: Cam, p: V): V => [(p[0] - c.a[0]) * c.z + c.s[0], (p[1] - c.a[1]) * c.z + c.s[1]];

// ---------------------------------------------------------------- the hourglass
const BULB = (() => {
  const R = (dx: number) => C + dx, L = (dx: number) => C - dx;
  return `M${R(300)} -760 C${R(360)} -750 ${R(420)} -620 ${R(420)} -400 C${R(420)} -180 ${R(90)} -90 ${R(NW)} -16 L${R(NW)} 16 C${R(90)} 90 ${R(420)} 180 ${R(420)} 400 C${R(420)} 620 ${R(360)} 750 ${R(300)} 760 `
    + `L${L(300)} 760 C${L(360)} 750 ${L(420)} 620 ${L(420)} 400 C${L(420)} 180 ${L(90)} 90 ${L(NW)} 16 L${L(NW)} -16 C${L(90)} -90 ${L(420)} -180 ${L(420)} -400 C${L(420)} -620 ${L(360)} -750 ${L(300)} -760 Z`;
})();
/** the long highlight down the left of each bulb and a thin one on the right */
const HL_L_LO = `M${C - 150} 70 C${C - 330} 170 ${C - 392} 300 ${C - 392} 420 C${C - 392} 560 ${C - 350} 660 ${C - 300} 715`;
const HL_L_UP = `M${C - 300} -715 C${C - 350} -660 ${C - 392} -560 ${C - 392} -420 C${C - 392} -300 ${C - 330} -170 ${C - 150} -70`;
const HL_R_LO = `M${C + 395} 330 C${C + 402} 420 ${C + 398} 520 ${C + 375} 600`;
const HL_R_UP = `M${C + 375} -600 C${C + 398} -520 ${C + 402} -420 ${C + 395} -330`;

const Post: React.FC<{ x: number }> = ({ x }) => (
  <g>
    <rect x={x - 13} y={-760} width={26} height={1520} fill="url(#g5-wood)" stroke="#000" strokeWidth={3} />
    {[-740, -380, 0, 380, 740].map((y) => <ellipse key={y} cx={x} cy={y} rx={22} ry={14} fill="url(#g5-wood)" stroke="#000" strokeWidth={3} />)}
    <rect x={x - 7} y={-740} width={4} height={1480} fill="#a07a58" opacity={0.25} />
  </g>
);
const Plate: React.FC<{ y: number; top?: boolean }> = ({ y, top }) => (
  <g>
    <rect x={C - 490} y={y} width={980} height={66} rx={12} fill="url(#g5-wood)" stroke="#000" strokeWidth={4} />
    <rect x={C - 474} y={y + (top ? 50 : 8)} width={948} height={6} rx={3} fill="#b08860" opacity={0.35} />
    <rect x={C - 520} y={y + (top ? -14 : 66)} width={1040} height={18} rx={8} fill="#2a1d13" stroke="#000" strokeWidth={3} />
  </g>
);

// ---------------------------------------------------------------- sand
const profile = (apex: number, x0 = 90, x1 = 990, step = 10) => {
  let d = "";
  for (let x = x0; x <= x1; x += step) d += `${x === x0 ? "M" : "L"}${x} ${surfAt(x, apex).toFixed(1)} `;
  return d;
};
const SPECKS = Array.from({ length: 420 }, (_, i) => ({ x: 110 + rnd(i * 3 + 1) * 860, y: 120 + rnd(i * 3 + 2) * 660, r: 1.2 + rnd(i * 3 + 3) * 2.4, l: rnd(i * 7 + 5) > 0.5 }));
const STRATA = [-44, -30, -16, 22, 48, 84, 130, 190, 260];

const Sand: React.FC<{ t: number }> = ({ t }) => {
  const apex = apexY(t), top = profile(apex);
  const body = `${top} L990 800 L90 800 Z`;
  return (
    <g>
      <defs>
        <clipPath id="g5-sand"><path d={body} /></clipPath>
        <linearGradient id="g5-sandg" gradientUnits="userSpaceOnUse" x1="0" y1={apex} x2="0" y2={apex + 520}>
          <stop offset="0" stopColor={SAND_HI} /><stop offset="0.28" stopColor={SAND_MID} /><stop offset="1" stopColor={SAND_LO} />
        </linearGradient>
        <radialGradient id="g5-sandlit" gradientUnits="userSpaceOnUse" cx={C + 10} cy={apex} r={330}>
          <stop offset="0" stopColor="#ffd894" stopOpacity={0.5} /><stop offset="1" stopColor="#ffd894" stopOpacity={0} />
        </radialGradient>
      </defs>
      <path d={body} fill="url(#g5-sandg)" />
      <path d={body} fill="url(#g5-sandlit)" />
      <g clipPath="url(#g5-sand)">
        {STRATA.map((o) => APEX0 + o > apex + 6 && <path key={o} d={profile(APEX0 + o, 90, 990, 20)} fill="none" stroke={o < 0 ? "#a88d64" : "#6b583e"} strokeWidth={2} opacity={0.35} />)}
        {SPECKS.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={p.l ? "#e2cba2" : "#4e3f2c"} opacity={0.35} />)}
      </g>
      {/* the lit crest of the surface */}
      <path d={top} fill="none" stroke="#e8d3a8" strokeWidth={3} opacity={0.8} />
      {/* grains rolling down both flanks from the tip */}
      {Array.from({ length: 46 }, (_, i) => {
        const side = i % 2 ? 1 : -1, ph = (clock(t) / (38 + rnd(i) * 24) + rnd(i + 50)) % 1, d = 6 + ph * ph * 360;
        const x = C + side * d;
        return <circle key={i} cx={x} cy={surfAt(x, apex) - 1.8} r={1.6 + rnd(i + 9)} fill={GRAIN} opacity={0.75 * (1 - ph)} />;
      })}
    </g>
  );
};

/** the remnant in the top bulb: a shallow crater draining into the neck */
const TopSand: React.FC<{ t: number }> = ({ t }) => {
  const lv = -126 + 14 * (t / 170);
  let d = "";
  for (let x = 100; x <= 980; x += 12) d += `${x === 100 ? "M" : "L"}${x} ${Math.max(lv, -18 - 0.35 * Math.abs(x - C) - 0.004 * (x - C) * (x - C)).toFixed(1)} `;
  return (
    <g>
      <path d={`${d} L980 20 L100 20 Z`} fill="url(#g5-topsand)" />
      <path d={d} fill="none" stroke="#e2cda4" strokeWidth={3} opacity={0.7} />
    </g>
  );
};

/** grains drifting down from the neck like snow; they fan out as they fall and land on the surface */
const Falling: React.FC<{ t: number; z: number }> = ({ t, z }) => {
  const ck = clock(t), w = 1.7 / Math.min(1.6, Math.max(0.55, z / 1.6));
  return (
    <g strokeLinecap="round">
      {Array.from({ length: 190 }, (_, i) => {
        const sg = rnd(i * 5 + 1) > 0.5 ? 1 : -1, fr = 0.86 * Math.pow(rnd(i * 5 + 2), 0.8);
        const P = 58 + rnd(i * 5 + 3) * 40, p = (((ck + rnd(i * 5 + 4) * P) / P) % 1 + 1) % 1;
        // each grain keeps its share of the glass width as it falls (a widening veil), landing on the surface below it
        let yl = surfY(C + sg * fr * hwLo(apexY(t) + 60), t);
        yl = surfY(C + sg * fr * hwLo(yl), t);
        const at = (q: number): V => {
          const y = 16 + Math.pow(q, 1.25) * (yl - 16);
          return [C + sg * fr * hwLo(y) + Math.sin(q * 6 + i) * 5 * q, y];
        };
        const a = at(p), b = at(Math.max(0, p - (i % 2 ? 0.018 : 0.006)));
        const op = clamp(p / 0.08) * clamp((1 - p) / 0.05);
        return <line key={i} x1={b[0]} y1={b[1]} x2={a[0]} y2={a[1]} stroke={GRAIN} strokeWidth={w * (0.8 + rnd(i) * 0.9)} opacity={0.85 * op} />;
      })}
    </g>
  );
};

/** the stream from the neck to the tip of the cone */
const Stream: React.FC<{ t: number }> = ({ t }) => {
  const y1 = apexY(t) + 2, ck = clock(t);
  return (
    <g>
      <rect x={C - 3} y={0} width={6} height={y1} fill="#d6bf94" opacity={0.85} />
      <line x1={C} y1={0} x2={C} y2={y1} stroke="#fff3d8" strokeWidth={2.4} strokeDasharray="3 7 1 5" strokeDashoffset={-ck * 9} opacity={0.9} />
      {Array.from({ length: 10 }, (_, i) => {
        const ph = (ck / 9 + rnd(i + 3)) % 1, sd = (rnd(i + 11) - 0.5) * 2;
        return <circle key={i} cx={C + sd * 26 * ph} cy={y1 - Math.sin(ph * Math.PI) * 14} r={1.8} fill={GRAIN} opacity={1 - ph} />;
      })}
    </g>
  );
};

// ---------------------------------------------------------------- the two figures
const CNT_X = 345, CNT_Y = surfAt(CNT_X, APEX0) + 4;
const YOU_X = 600;

const countPose = (t: number): Pose => {
  const tp = tapPhase(t), tap = Math.sin(tp * 2 * Math.PI), lv = clamp(level(t));
  return {
    hip: [0, -10], lean: -6 - 8 * lv, head: -24 - 10 * lv + tap * 3,
    hN: [70 + tap * 6, -112 + tap * 14], hF: [70, 40 - 20 * lv], fN: [92, -2], fF: [108, 2], elbow: 1,
  };
};

const tread = (ph: number): Pose => {
  const k = (((ph * 2) % 1) + 1) % 1, nearUp = Math.floor(ph * 2) % 2 === 0, u = Math.sin(k * Math.PI);
  const foot = (up: boolean, x: number): V => (up ? [x + 30 * u, -64 * u] : [x - 4, 0]);
  const sw = Math.sin(ph * 2 * Math.PI);
  return { hip: [6, -H + 20 - 8 * u], lean: 12, head: -16, hN: armAt(-sw * 30 + 8, 60), hF: armAt(sw * 30 + 8, 60), fN: foot(nearUp, 16), fF: foot(!nearUp, -14), elbow: 1 };
};
/** both hands on the glass just under the neck */
const youPose = (t: number, y: number): Pose => {
  const tr = tread(treadPhase(t));
  if (t < FLIP - 2) return tr;
  const pull = ease.inOut((t - 112) / 40);
  // facing the neck (left): both arms stretched up-left, hands on the neck lip, feet braced up the slope
  const base: Pose = { hip: [2, -H + 6 - 8 * pull], lean: 2 - 4 * pull, head: -40, hN: [0, 0], hF: [0, 0], fN: [36, -10], fF: [-28, 6], elbow: -1 };
  const grip = reach(base, YOU_X, y, [C + NW + 1, 18], [C + NW + 9, 30], true, SF);
  return mixPose(tr, grip, ease.inOut((t - (FLIP - 2)) / 16));
};

/** sand kicked up where a foot plants */
const Puffs: React.FC<{ t: number; y: number }> = ({ t, y }) => {
  if (t > FLIP + 10) return null;
  const ph = treadPhase(t), n = Math.floor(ph * 2), rate = 2 * (1 / 22 + 0.000498 * t), age = (ph * 2 - n) / rate;
  if (n < 1 || age > 14) return null;
  const nearPlanted = (n - 1) % 2 === 0, fx = YOU_X - (nearPlanted ? 12 : -18) * SF;
  return (
    <g>
      {Array.from({ length: 8 }, (_, i) => {
        const vx = (rnd(n * 13 + i) - 0.5) * 5, vy = -1.5 - rnd(n * 7 + i) * 2.5;
        return <circle key={i} cx={fx + vx * age} cy={y - 2 + vy * age + 0.22 * age * age} r={1.6} fill={GRAIN} opacity={0.9 * (1 - age / 14)} />;
      })}
    </g>
  );
};

// ---------------------------------------------------------------- the scene
export const Scene5: React.FC<{ t: number }> = ({ t }) => {
  const c = camAt(t), z = c.z;
  const reveal = ease.inOut((t - FLIP) / 27);
  const glassA = 0.1 + 0.9 * ease.inOut((t - 80) / 16);
  const swell = 0.55 + 0.25 * ease.out((t - FLIP) / 20) + 0.4 * ease.inOut((t - 112) / 50);
  const youY = surfY(YOU_X, t) + 3, yp = youPose(t, youY);
  const glint = clamp((t - 82) / 24);
  const n = Math.floor(countAt(t));
  // screen positions for the labels
  const cntHead = toScreen(c, [CNT_X + 6, CNT_Y - 90]), youHead = toScreen(c, [YOU_X - 4, youY - 168]);
  const tagK = lerp(1, 1.12, reveal);
  return (
    <g>
      <defs>
        <linearGradient id="g5-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a412c" /><stop offset="0.5" stopColor="#3b2a1c" /><stop offset="1" stopColor="#1e150d" /></linearGradient>
        <linearGradient id="g5-topsand" x1="0" y1="-130" x2="0" y2="20" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#c2a77e" /><stop offset="1" stopColor="#7a6446" /></linearGradient>
        <linearGradient id="g5-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={GOLD} stopOpacity={0.55} /><stop offset="1" stopColor={GOLD} stopOpacity={0} /></linearGradient>
        <linearGradient id="g5-beamup" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={GOLD} stopOpacity={0} /><stop offset="1" stopColor={GOLD} stopOpacity={0.3} /></linearGradient>
        <radialGradient id="g5-amb" gradientUnits="userSpaceOnUse" cx={C} cy={-20} r={760}><stop offset="0" stopColor="#ffb257" stopOpacity={0.2} /><stop offset="1" stopColor="#ffb257" stopOpacity={0} /></radialGradient>
        <clipPath id="g5-bulb"><path d={BULB} /></clipPath>
        <filter id="g5-soft" x="-50%" y="-20%" width="200%" height="140%"><feGaussianBlur stdDeviation={14} /></filter>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#070605" />
      <g transform={`translate(${c.s[0]} ${c.s[1]}) scale(${z}) translate(${-c.a[0]} ${-c.a[1]})`}>
        <rect x={-1400} y={-1600} width={3900} height={3600} fill="#070605" />
        <ellipse cx={C} cy={850} rx={640} ry={40} fill="#000" opacity={0.8} />
        <Post x={C - 452} /><Post x={C + 452} />
        {/* the light: from above, through the top bulb, squeezed through the neck, opening onto YOU */}
        <path d={BULB} fill="#0f0e0c" opacity={glassA} />
        <path d={BULB} fill={GLASS} opacity={0.035 * glassA} />
        <g style={{ mixBlendMode: "screen" }}>
          <circle cx={C} cy={-20} r={760} fill="url(#g5-amb)" />
          <path d={`M${C - 250} -770 L${C + 250} -770 L${C + NW} -16 L${C - NW} -16 Z`} fill="url(#g5-beamup)" filter="url(#g5-soft)" opacity={0.5 + 0.5 * swell} />
        </g>
        <g clipPath="url(#g5-bulb)">
          <g opacity={glassA}><TopSand t={t} /></g>
          <g style={{ mixBlendMode: "screen" }}>
            <path d={`M${C - NW} 10 L${C + NW} 10 L${YOU_X + 150} ${youY + 20} L${YOU_X - 170} ${youY + 20} Z`} fill="url(#g5-beam)" filter="url(#g5-soft)" opacity={swell} />
          </g>
          <Hero x={CNT_X} y={CNT_Y} s={SF} look={CNT_LOOK} pose={countPose(t)} shadow={0} />
          <Stream t={t} />
          <Sand t={t} />
          <Falling t={t} z={z} />
        </g>
        <Glow at={[YOU_X - 6, youY - 100]} r={110 + 70 * swell} color={GOLD} a={0.32 * swell} />
        <Hero x={YOU_X} y={youY} s={SF} flip look={YOU_LOOK} pose={yp} shadow={0.25} />
        <Puffs t={t} y={youY} />
        <Glow at={[C, 6]} r={70 + 30 * swell} color={GOLD} a={0.75} />
        <Glow at={[C, 4]} r={22} color="#fff6dc" a={0.9} />
        {/* the glass in front of everything */}
        <g opacity={glassA} fill="none" strokeLinecap="round">
          <path d={BULB} stroke="#000" strokeWidth={9} opacity={0.5} />
          <path d={BULB} stroke={GLASS} strokeWidth={4.5} opacity={0.75} />
          {[HL_L_LO, HL_L_UP].map((d, i) => <path key={i} d={d} stroke={GLASS_HI} strokeWidth={9} opacity={0.22} />)}
          {[HL_L_LO, HL_L_UP].map((d, i) => <path key={`b${i}`} d={d} stroke={GLASS_HI} strokeWidth={2.5} opacity={0.5} transform="translate(16 0)" />)}
          {[HL_R_LO, HL_R_UP].map((d, i) => <path key={`r${i}`} d={d} stroke={GLASS_HI} strokeWidth={3} opacity={0.35} />)}
          {glint > 0 && glint < 1 && [HL_L_UP, HL_L_LO].map((d, i) => (
            <path key={`g${i}`} d={d} pathLength={100} stroke="#ffffff" strokeWidth={10} strokeDasharray="10 200" strokeDashoffset={lerp(10, -100, clamp(glint * 1.3 - i * 0.3))} opacity={0.9} />
          ))}
          <rect x={C - NW - 7} y={-18} width={14} height={36} rx={5} fill={GLASS} opacity={0.35} />
          <rect x={C + NW - 7} y={-18} width={14} height={36} rx={5} fill={GLASS} opacity={0.35} />
        </g>
        <Plate y={-826} top /><Plate y={760} />
      </g>
      {/* labels and the count, in screen space so they stay readable after the pull-back */}
      <Counter x={cntHead[0]} y={cntHead[1] - 128 * tagK} label="DAYS" value={fmt(n)} c="#c4c4cc" size={56} k={tagK} />
      <LabelTag x={cntHead[0]} y={cntHead[1] - 58 * tagK} who="counting" size={42 * tagK} />
      <LabelTag x={youHead[0] + 110 * reveal} y={youHead[1] - 40 * (1 - reveal) + 30 * reveal} who="you" gold={t > 100} size={50 * tagK} />
    </g>
  );
};
