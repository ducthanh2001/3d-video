// V3 "Hard work beats talent / when talent doesn't work hard.": two rows, a chopping stump, a log and an axe each.
// TALENT splits his log in one blow, leans the axe on the stump, sits down on it and scrolls his phone (blue).
// HARD WORK needs 4 blows for the first (chips, then a crack); on the flip it splits; then log after log, faster and faster,
// the split wood stacking behind him to chest height: 1 vs 40 (gold).
import React from "react";
import { V, clamp, ease, lerp, lerpV, track } from "../../kit/core";
import { Hero, POSES, Pose, STRIDE, mixPose, walk } from "../../kit/hero";
import { Glow, Shards } from "../../kit/fx";
import { BOLD, BOLD_GREY, GOLD } from "../samehours/StyleFrames";
import { FLIP } from "./events";
import { BLUE, INK, JJ, Num, PhoneInHand, Sweat, Tag, W, reachTo } from "./common";

const S = 0.82, FX = 300, RG = 105, LH = 150, STUMP = 52, LW = 70;
const GA = 975, GB = 1480;
const dir = (deg: number): V => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
const chopPose = (u: number): Pose => ({ hip: [lerp(-6, 6, u), lerp(-184, -170, u)], lean: lerp(-8, 20, u), head: lerp(-12, 24, u), hN: [0, 0], hF: [0, 0], fN: [42, 0], fF: [-46, 0], elbow: 1 });
const armA = (u: number) => lerp(-96, 34, u), axeA = (u: number) => armA(u) + lerp(-54, -30, u);
// impact geometry -> where the stump stands and how tall the log is
const SH1 = JJ(FX, 0, chopPose(1), false, S).sh; // relative to the ground
const HEAD1: V = [SH1[0] + RG * dir(armA(1))[0] + LH * dir(axeA(1))[0], SH1[1] + RG * dir(armA(1))[1] + LH * dir(axeA(1))[1]];
const LX = HEAD1[0] - 28 * dir(axeA(1) + 90)[0] * -1; // log centre x, under the blade
const LOGTOP = HEAD1[1] + 28 * dir(axeA(1) + 90)[1]; // relative to the ground (negative)
const LOGH = -STUMP - LOGTOP;

/** 0 = axe raised, 1 = impact, for a list of strike frames */
const swingU = (t: number, strikes: number[], stayLast = false): number => {
  let next = Infinity, prev = -Infinity;
  for (const s of strikes) { if (s >= t && s < next) next = s; if (s < t && s > prev) prev = s; }
  const gap = next - prev, down = Math.min(6, isFinite(gap) ? gap * 0.45 : 6);
  if (isFinite(next) && t >= next - down) return ease.in((t - (next - down)) / down);
  if (!isFinite(prev)) return 0;
  if (!isFinite(next) && stayLast) return 1;
  const hold = Math.min(3, isFinite(gap) ? gap * 0.12 : 3);
  if (t < prev + hold) return 1;
  const upEnd = Math.min(prev + hold + 11, isFinite(next) ? next - down : prev + hold + 11);
  if (t < upEnd) return 1 - ease.inOut((t - prev - hold) / Math.max(1, upEnd - prev - hold));
  return 0;
};

const AxeDraw: React.FC<{ grip: V; ang: number; op?: number }> = ({ grip, ang, op = 1 }) => {
  const d = dir(ang), end: V = [grip[0] + d[0] * LH, grip[1] + d[1] * LH], start: V = [grip[0] - d[0] * 14, grip[1] - d[1] * 14];
  return (
    <g opacity={op}>
      <line x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <line x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} stroke="#b08a5a" strokeWidth={7} strokeLinecap="round" />
      <g transform={`translate(${end[0]} ${end[1]}) rotate(${ang})`}>
        <path d="M-12 -16 L10 -16 L14 6 L20 28 L-20 28 L-12 6 Z" fill="url(#sg-steel)" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <line x1={-19} y1={26} x2={19} y2={26} stroke="#f2f2f2" strokeWidth={3} />
      </g>
    </g>
  );
};
const Stump: React.FC<{ g: number }> = ({ g }) => (
  <g>
    <path d={`M${LX - 62} ${g} L${LX - 54} ${g - STUMP} L${LX + 54} ${g - STUMP} L${LX + 62} ${g} Z`} fill="#4a3e32" stroke={INK} strokeWidth={3} />
    {[-36, -12, 14, 38].map((x) => <line key={x} x1={LX + x} y1={g - STUMP + 8} x2={LX + x * 1.08} y2={g - 4} stroke="#2e261e" strokeWidth={3} />)}
    <ellipse cx={LX} cy={g - STUMP} rx={54} ry={11} fill="#8a7458" stroke={INK} strokeWidth={3} />
    <ellipse cx={LX} cy={g - STUMP} rx={30} ry={6} fill="none" stroke="#6a5842" strokeWidth={2} />
  </g>
);
const Log: React.FC<{ g: number; crack?: number; drop?: number }> = ({ g, crack = 0, drop = 0 }) => {
  const top = g - STUMP - LOGH - drop;
  return (
    <g>
      <rect x={LX - LW / 2} y={top} width={LW} height={LOGH} fill="#5a4a3a" stroke={INK} strokeWidth={3} />
      {[-18, -4, 12].map((x) => <line key={x} x1={LX + x} y1={top + 8} x2={LX + x + 2} y2={top + LOGH - 6} stroke="#3a3026" strokeWidth={3} />)}
      <ellipse cx={LX} cy={top} rx={LW / 2} ry={7} fill="#c8a878" stroke={INK} strokeWidth={2.5} />
      <ellipse cx={LX} cy={top} rx={LW / 4} ry={3.5} fill="none" stroke="#9a7c56" strokeWidth={1.5} />
      {crack > 0 && <path d={`M${LX - 2} ${top - 2} L${LX + 4} ${top + LOGH * 0.25 * crack} L${LX - 3} ${top + LOGH * 0.5 * crack} L${LX + 2} ${top + LOGH * 0.75 * crack}`} fill="none" stroke="#000" strokeWidth={3 + 2 * crack} />}
    </g>
  );
};
/** the two halves of a split log, flying off the stump; side -1 left, +1 right; `far` = how far it lands */
const Half: React.FC<{ g: number; t: number; t0: number; side: number; far?: number; op?: number }> = ({ g, t, t0, side, far = 60, op = 1 }) => {
  const u = clamp((t - t0 + 2) / 11), base: V = [LX + side * LW / 4, g - STUMP];
  const x = base[0] + side * far * ease.out(u), y = base[1] + (STUMP - LW / 2 + LOGH / 2 - 14) * ease.in(u) - Math.sin(u * Math.PI) * 30;
  const a = side * 90 * ease.inOut(u);
  return (
    <g opacity={op} transform={`translate(${x} ${y}) rotate(${a})`}>
      <rect x={-LW / 4} y={-LOGH} width={LW / 2} height={LOGH} fill="#5a4a3a" stroke={INK} strokeWidth={3} />
      <rect x={side < 0 ? LW / 4 - 8 : -LW / 4} y={-LOGH} width={8} height={LOGH} fill="#d8bc8c" />
    </g>
  );
};

// ---------------------------------------------------------------- one man swinging
const chopper = (t: number, g: number, strikes: number[], stayLast = false) => {
  const u = swingU(t, strikes, stayLast);
  const base = chopPose(u);
  const sh = JJ(FX, g, base, false, S).sh;
  const grip: V = [sh[0] + RG * dir(armA(u))[0], sh[1] + RG * dir(armA(u))[1]];
  const pose = reachTo(base, FX, g, grip, [grip[0] - 4, grip[1] + 6], false, S);
  return { pose, grip, ang: axeA(u), u };
};

const TALENT_STRIKES = [5];
const SHOCK = 128; // TALENT drops the phone when the pile hits 40
const Talent: React.FC<{ t: number; you?: boolean }> = ({ t, you }) => {
  const g = GA;
  let x = FX, pose: Pose, grip: V, ang: number, flipped = false, phone = 0;
  const restHead: V = [LX - 64, g - 18], restAng = 110, restGrip: V = [restHead[0] - dir(restAng)[0] * LH, restHead[1] - dir(restAng)[1] * LH];
  if (t < 10) { const c = chopper(t, g, TALENT_STRIKES, true); pose = c.pose; grip = c.grip; ang = c.ang; }
  else if (t < 22) {
    const c = chopper(9, g, TALENT_STRIKES, true), u = ease.inOut(clamp((t - 10) / 10));
    const endD = dir(axeA(1)), head1: V = [c.grip[0] + endD[0] * LH, c.grip[1] + endD[1] * LH];
    const headNow = lerpV(head1, restHead, u); ang = lerp(axeA(1), restAng + 360 * 0, u);
    grip = [headNow[0] - dir(ang)[0] * LH, headNow[1] - dir(ang)[1] * LH];
    const bend: Pose = { ...chopPose(1), lean: lerp(40, 30, u) };
    pose = reachTo(bend, FX, g, grip, [grip[0] - 4, grip[1] + 6], false, S);
    if (t >= 20) pose = mixPose(pose, POSES.stand(), (t - 20) / 2);
  } else {
    grip = restGrip; ang = restAng;
    const wx = LX - 6;
    if (t < 36) { const u = ease.inOut((t - 22) / 14); x = lerp(FX, wx, u); pose = walk((x - FX) / (2 * STRIDE * S)); }
    else {
      x = wx;
      const seat: Pose = { ...POSES.sit(STUMP / S - 4), lean: 20, head: 38, hN: [44, 44], hF: [36, 50], elbow: 1 };
      pose = t < 44 ? mixPose(POSES.stand(), { ...seat, hN: [20, 120], hF: [10, 120] }, ease.inOut((t - 36) / 8)) : mixPose({ ...seat, hN: [20, 120], hF: [10, 120] }, seat, ease.inOut((t - 44) / 6));
      phone = clamp((t - 44) / 6);
      if (t > 50) pose = { ...seat, hN: [44 + Math.sin(t * 0.5) * 2, 42], head: 38 + Math.sin(t * 0.07) * 2 };
      if (you && t >= SHOCK) {
        const up: Pose = { hip: [0, -186], lean: -10, head: -22, hN: [70, 40], hF: [-56, 44], fN: [24, 0], fF: [-22, 0], elbow: 1 };
        pose = mixPose({ ...seat, hN: [44, 42], head: 38 }, up, ease.out(clamp((t - SHOCK) / 7)));
        phone = 1 - clamp((t - SHOCK) / 3);
      }
    }
  }
  const j = JJ(x, g, pose, flipped, S);
  const holding = t < 21;
  const pp: V = [(j.wN[0] + j.wF[0]) / 2 + 4, (j.wN[1] + j.wF[1]) / 2 - 8];
  return (
    <g>
      <Half g={g} t={t} t0={5} side={-1} far={150} />
      <Half g={g} t={t} t0={5} side={1} far={130} />
      <Stump g={g} />
      {t < 5 && <Log g={g} />}
      {t >= 5 && t < 14 && <Shards f={t} f0={5} at={[LX, g - STUMP - 10]} n={8} seed={4} />}
      {!holding && <AxeDraw grip={grip} ang={ang} />}
      <Hero x={x} y={g} s={S} look={you ? BOLD_GREY : BOLD} pose={pose} flip={flipped} />
      {holding && <AxeDraw grip={grip} ang={ang} />}
      {phone > 0 && <g><Glow at={[pp[0] + 4, pp[1] - 30]} r={you ? 120 : 70} color={BLUE} a={(you ? 0.85 : 0.6) * phone} /><PhoneInHand p={pp} s={you ? 1.5 : 0.95} rot={-30} screen={phone} /></g>}
      {you && t >= SHOCK && (() => { const u = clamp((t - SHOCK) / 9), y = lerp(pp[1], g - 12, u * u), x = pp[0] + 30 * u; return <PhoneInHand p={[x, y]} s={1.5} rot={-30 + 200 * u} screen={0.3} />; })()}
      <Tag x={j.head[0]} y={j.head[1] - 62} s="TALENT" size={you ? 44 : 36} />
      <Num x={960} y={g - 110} s={t < 5 ? "0" : "1"} size={100} />
    </g>
  );
};

const HW_STRIKES = [-5, 19, 38, 57, 76, 95, 105, 113, 119, 122, 125];
const HW_SPLITS = [76, 95, 105, 113, 119, 122, 125];
const hwCount = (t: number) => (t < FLIP ? 0 : Math.round(track(t, [{ f: 76, v: 1 }, { f: 95, v: 2, e: "linear" }, { f: 105, v: 3, e: "linear" }, { f: 113, v: 5, e: "linear" }, { f: 119, v: 9, e: "linear" }, { f: 122, v: 18, e: "linear" }, { f: 125, v: 40, e: "linear" }])));
const PILE = (n: number, g: number, t: number, lastAt: number) => Array.from({ length: n }, (_, i) => {
  const row = Math.floor(i / 6), col = i % 6, x = 46 + col * 33 + (row % 2) * 16, y = g - 16 - row * 29;
  const k = i === n - 1 ? clamp((t - lastAt) / 3) : 1;
  return <g key={i} transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * k})`}><path d="M-16 8 A16 16 0 0 1 16 8 Z" fill="#c8a878" stroke={INK} strokeWidth={2.5} /><path d="M-9 8 A9 9 0 0 1 9 8" fill="none" stroke="#9a7c56" strokeWidth={1.5} /><rect x={-16} y={8} width={32} height={6} fill="#5a4a3a" stroke={INK} strokeWidth={2} /></g>;
});
const HardWork: React.FC<{ t: number; you?: boolean }> = ({ t, you }) => {
  const g = GB;
  const c = chopper(t, g, HW_STRIKES, true);
  const split = HW_SPLITS.filter((s) => s <= t), last = split.length ? split[split.length - 1] : -99;
  const k = split.length; // logs done
  const prevGap = k > 0 ? (HW_SPLITS[k] ?? 140) - last : 99;
  const appear = k === 0 ? -999 : last + Math.min(4, prevGap * 0.35);
  const logOn = k < HW_SPLITS.length && t >= appear;
  const n = hwCount(t), gold = n >= 40;
  const fast = t > 100 && t < 126;
  const ghosts = fast ? [2, 1] : [];
  const crack = t >= 57 && k === 0 ? clamp((t - 57) / 4) : 0;
  const j = JJ(FX, g, c.pose, false, S);
  return (
    <g>
      {PILE(Math.min(40, n), g, t, t)}
      {gold && <Glow at={[150, g - 110]} r={200} color={GOLD} a={0.25} />}
      <Stump g={g} />
      {logOn && <Log g={g} crack={crack} drop={k > 0 ? 20 * (1 - clamp((t - appear) / 2)) : 0} />}
      {split.slice(-1).map((s) => t < s + 10 && <Shards key={`c${s}`} f={t} f0={s - 1} at={[LX, g - STUMP - LOGH * 0.6]} n={10} seed={s + 3} />)}
      {split.slice(-2).map((s) => <g key={s}><Half g={g} t={t} t0={s} side={-1} far={60} op={1 - clamp((t - s - 6) / 6)} /><Half g={g} t={t} t0={s} side={1} far={60} op={1 - clamp((t - s - 6) / 6)} /></g>)}
      {HW_STRIKES.filter((s) => s >= 0 && s <= t && t < s + 14 && !HW_SPLITS.includes(s)).map((s) => <Shards key={s} f={t} f0={s} at={[LX - 10, g - STUMP - LOGH]} n={9} seed={s} />)}
      {ghosts.map((gg) => { const cg = chopper(t - gg * 1.2, g, HW_STRIKES, true); return <g key={gg} opacity={0.22}><Hero x={FX} y={g} s={S} look={BOLD} pose={cg.pose} shadow={0} /><AxeDraw grip={cg.grip} ang={cg.ang} /></g>; })}
      <Hero x={FX} y={g} s={S} look={BOLD} pose={c.pose} />
      <AxeDraw grip={c.grip} ang={c.ang} />
      <Sweat t={t} head={j.head} dir={-1} every={7} seed={5} s={0.85} />
      <Tag x={j.head[0] - 10} y={Math.min(j.head[1], g - 330) - 62} s={you ? "YOU" : "HARD WORK"} size={you ? 50 : 36} c={you && gold ? GOLD : W} />
      <Num x={960} y={g - 110} s={`${n}`} c={gold ? GOLD : W} size={gold ? 120 : 100} pop={gold ? 1 + 0.25 * Math.max(0, 1 - (t - 125) / 6) : 1} />
    </g>
  );
};

export const ChopScene: React.FC<{ t: number; you?: boolean }> = ({ t, you }) => (
  <g>
    {[GA, GB].map((g) => <g key={g}><rect x={0} y={g} width={1080} height={8} fill="#4a4a52" /><rect x={0} y={g + 8} width={1080} height={g === GA ? 34 : 300} fill="#141418" /></g>)}
    <Talent t={t} you={you} />
    <HardWork t={t} you={you} />
  </g>
);
