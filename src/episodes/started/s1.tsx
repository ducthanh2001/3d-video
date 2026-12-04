// S1 PUSH-UPS (0-150, and again 831-839 for the loop): a dark gym, one top lamp, the two figures side-on in two rows.
// MOTIVATION (back row): explosive clap push-ups, hands leave the floor, clap, land; speeds up into shallow turbo pumps
// (counter 1 -> 30 by ~69), trembles, the arms give out at 75, face-plant with a bounce, rolls onto his back panting.
// DISCIPLINE (front row): one slow full-range rep every 19 frames, counter 26 -> 34, never stops.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { BEAT, GREY, WHITE, decay, frac, keyed, mix, sm } from "./tl";
import { Breath, FigS, KP, LOOK_D, LOOK_M, Neon, Sweat, headW } from "./fig";
import { BigCount, Bubble, Label } from "./hud";

// ---------------------------------------------------------------- plank geometry (local units, facing +x, y up = -)
const ANK: V = [-250, -14]; // ankle (on the toes)
const LEGL = 194, TOR = 124;
const thetaOf = (hs: number) => Math.asin(clamp((hs - 14) / (LEGL + TOR), -0.2, 0.99));
const shOf = (hs: number): V => { const th = thetaOf(hs); return [ANK[0] + (LEGL + TOR) * Math.cos(th), -14 - (LEGL + TOR) * Math.sin(th)]; };
const HX = shOf(148)[0] + 6; // the hands' fixed spot on the floor
/** a straight-body plank with the shoulders at height hs; hand = 0 on the floor .. 1 at the clap point */
const plank = (hs: number, clap = 0, head = -6, splay = 0): KP => {
  const th = thetaOf(hs), c = Math.cos(th), s = Math.sin(th);
  const hip: V = [ANK[0] + LEGL * c, -14 - LEGL * s];
  const sh: V = [hip[0] + TOR * c, hip[1] - TOR * s];
  const floorN: V = [HX + splay * 40 - sh[0], -9 - sh[1]], floorF: V = [HX - 10 + splay * 30 - sh[0], -9 - sh[1]];
  const clapP: V = [30, 66];
  return {
    hip, lean: 90 - th * 57.2958, head,
    hN: [lerp(floorN[0], clapP[0], clap), lerp(floorN[1], clapP[1], clap)], hF: [lerp(floorF[0], clapP[0] - 3, clap), lerp(floorF[1], clapP[1] + 2, clap)],
    fN: ANK, fF: [ANK[0] - 10, ANK[1]], eN: 1, eF: 1, kN: -1, kF: -1, tN: 0.2, tF: 0.2,
  };
};
const HS_TOP = 147, HS_BOT = 44;

// ---------------------------------------------------------------- MOTIVATION: rep phase (integrated rate)
const R0 = 1 / 6.2, R1 = 1 / 1.6;
const rateRaw = (t: number) => (t < 16 ? R0 : t < 40 ? lerp(R0, R1, ease.inOut((t - 16) / 24)) : t < 58 ? R1 : lerp(R1, 1 / 5, ease.inOut(clamp((t - 58) / 10))));
const PH0 = 0.68; // frame 0: in the air, clapping
const CUM: number[] = (() => { const c = [0]; for (let f = 0; f < 90; f++) { let s = 0; for (let k = 0; k < 4; k++) s += rateRaw(f + (k + 0.5) / 4) / 4; c.push(c[f] + s); } return c; })();
const DONE_AT = 69; // the 29th rep lands (count 30) here
const SCALE = (29 - PH0) / CUM[DONE_AT];
const phiM = (u: number) => {
  if (u < 0) return PH0 + R0 * SCALE * u;
  if (u >= DONE_AT) return 29;
  const f = Math.floor(u), k = u - f;
  return PH0 + SCALE * lerp(CUM[f], CUM[f + 1], k);
};
const rateM = (u: number) => (u >= DONE_AT ? 0 : (u < 0 ? R0 : rateRaw(u)) * SCALE);
export const countM = (u: number) => 1 + Math.max(0, Math.floor(phiM(u) + 1e-6));

/** one clap push-up: p 0..1, amp 1 = full range + airtime, smaller = shallow turbo pumps */
const clapRep = (p: number, amp: number): KP => {
  const bot = lerp(HS_TOP, HS_BOT, amp);
  if (p < 0.35) return plank(lerp(HS_TOP, bot, ease.inOut(p / 0.35)));
  if (p < 0.5) return plank(lerp(bot, HS_TOP + 2, ease.out((p - 0.35) / 0.15)));
  if (p < 0.85) {
    const k = (p - 0.5) / 0.35;
    const air = 62 * amp * Math.sin(Math.PI * k);
    const clap = k < 0.35 ? ease.out(k / 0.35) : k < 0.55 ? 1 : 1 - ease.in((k - 0.55) / 0.45);
    return plank(HS_TOP + 2 + air, clap * clamp(amp * 1.4), -10);
  }
  const k = (p - 0.85) / 0.15;
  return plank(HS_TOP - 16 * amp * Math.sin(Math.PI * k));
};
const ampOf = (r: number) => clamp(1 - (r - 0.2) / 0.42, 0.3, 1);

/** lying on the back, knees up, one hand on the heaving chest */
const supine = (u: number): KP => {
  const per = lerp(11, 17, clamp((u - 100) / 50)), b = Math.sin((u * 2 * Math.PI) / per);
  const hipX = ANK[0] + LEGL;
  return {
    hip: [hipX, -17], lean: 90 - 3 - b * 2.2, head: -12 - b * 3,
    hN: [-48, -6 - b * 5], hF: [118, 16], fN: [hipX - 118, 0], fF: [hipX - 146, 0], eN: 1, eF: 1, kN: 1, kF: 1, tN: 0, tF: 0,
  };
};
const proneP = (bounce: number, splay: number): KP => plank(27 + bounce, 0, 14, splay);

export const mPose = (u: number): KP => {
  if (u < DONE_AT) { const ph = phiM(u); return clapRep(frac(ph), ampOf(rateM(u))); }
  if (u < BEAT.mCollapse) {
    // at the top, shaking, sinking: he tries one more
    const k = (u - DONE_AT) / (BEAT.mCollapse - DONE_AT);
    return plank(lerp(HS_TOP, 108, ease.inOut(k)) + Math.sin(u * 3.1) * 3 * k, 0, 4 * k);
  }
  if (u < BEAT.mFloor) { const k = (u - BEAT.mCollapse) / (BEAT.mFloor - BEAT.mCollapse); return plank(lerp(108, 27, ease.in(k)), 0, lerp(4, 14, k), ease.in(k) * 0.3); }
  if (u < BEAT.mRoll[0]) {
    const v = u - BEAT.mFloor;
    const b = v < 5 ? 12 * Math.sin((Math.PI * v) / 5) : v < 8 ? 3 * Math.sin((Math.PI * (v - 5)) / 3) : 0;
    return proneP(b, 0.3 + 0.7 * ease.out(clamp(v / 5)));
  }
  const pr = proneP(0, 1);
  if (u < BEAT.mRoll[1]) {
    const k = ease.inOut((u - BEAT.mRoll[0]) / (BEAT.mRoll[1] - BEAT.mRoll[0]));
    const sp = supine(BEAT.mRoll[1]);
    const m = mixK(pr, sp, k);
    const lift = Math.sin(Math.PI * k);
    return { ...m, hip: [m.hip[0], m.hip[1] - 22 * lift], hN: [m.hN[0] + 10 * lift, m.hN[1] - 150 * lift], eN: 1, kN: k < 0.4 ? -1 : 1, kF: k < 0.4 ? -1 : 1 };
  }
  return supine(u);
};
const mixK = (a: KP, b: KP, t: number): KP => ({
  hip: [lerp(a.hip[0], b.hip[0], t), lerp(a.hip[1], b.hip[1], t)], lean: lerp(a.lean, b.lean, t), head: lerp(a.head, b.head, t),
  hN: [lerp(a.hN[0], b.hN[0], t), lerp(a.hN[1], b.hN[1], t)], hF: [lerp(a.hF[0], b.hF[0], t), lerp(a.hF[1], b.hF[1], t)],
  fN: [lerp(a.fN[0], b.fN[0], t), lerp(a.fN[1], b.fN[1], t)], fF: [lerp(a.fF[0], b.fF[0], t), lerp(a.fF[1], b.fF[1], t)],
  eN: t < 0.5 ? a.eN : b.eN, eF: t < 0.5 ? a.eF : b.eF, kN: t < 0.5 ? a.kN : b.kN, kF: t < 0.5 ? a.kF : b.kF, tN: lerp(a.tN ?? 0, b.tN ?? 0, t), tF: lerp(a.tF ?? 0, b.tF ?? 0, t),
});

// ---------------------------------------------------------------- DISCIPLINE: steady reps (complete at 14 + 19k)
const D_PER = 19, D_FIRST = 14, D_C0 = 26;
const phiD = (u: number) => (u - D_FIRST) / D_PER + 1;
export const countD = (u: number) => D_C0 + Math.max(0, Math.floor(phiD(u) + 1e-6));
const dPose = (u: number): KP => {
  const p = frac(phiD(u));
  const hs = p < 0.45 ? lerp(HS_TOP, HS_BOT, ease.inOut(p / 0.45)) : p < 0.53 ? HS_BOT : lerp(HS_BOT, HS_TOP, ease.inOut((p - 0.53) / 0.47));
  return plank(hs, 0, -4);
};

// ---------------------------------------------------------------- placement
const M_ST = { x: 620, y: 965, s: 2.0, face: 1 };
const D_ST = { x: 700, y: 1585, s: 2.42, face: 1 };
const mFig = (u: number): FigS => ({ st: M_ST, pose: mPose(u) });
const dFig = (u: number): FigS => ({ st: D_ST, pose: dPose(u) });
const smHead = (fn: (u: number) => FigS, u: number, n = 8): V => {
  let x = 0, y = 0;
  for (let k = 0; k <= n; k++) { const h = headW(fn(u - k)); x += h[0]; y += h[1]; }
  return [x / (n + 1), y / (n + 1)];
};
/** head positions for labels (smoothed) */
const TOP_M = headW({ st: { x: 620, y: 965, s: 2.0, face: 1 }, pose: plank(HS_TOP + 64) });
const TOP_D = headW({ st: { x: 700, y: 1585, s: 2.42, face: 1 }, pose: plank(HS_TOP) });
export const s1Heads = (u: number) => {
  // labels ride a steady line above the top of each rep (no bobbing); MOTIVATION's drops to his head once he collapses
  const lie = smHead(mFig, Math.max(u, BEAT.mFloor + 2), 6), k = u < 0 ? 0 : sm(BEAT.mCollapse - 2, BEAT.mFloor + 8, u);
  const m: V = [lerp(TOP_M[0], lie[0], k), lerp(TOP_M[1], lie[1], k)];
  return { m, d: TOP_D };
};

// ---------------------------------------------------------------- the gym
const lampOn = (u: number) => {
  if (u < 144) return 1;
  const fl = [1, 0.25, 0.85, 0.1, 0.5, 0, 0];
  return fl[Math.min(fl.length - 1, Math.floor(u - 144))];
};
export const GymDefs: React.FC = () => (
  <>
    <linearGradient id="s1-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#07080b" /><stop offset="60%" stopColor="#12141a" /><stop offset="100%" stopColor="#181a21" /></linearGradient>
    <linearGradient id="s1-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#15171d" /><stop offset="100%" stopColor="#0c0d11" /></linearGradient>
    <linearGradient id="s1-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f2f6ff" stopOpacity={0.34} /><stop offset="55%" stopColor="#dfe8ff" stopOpacity={0.08} /><stop offset="100%" stopColor="#dfe8ff" stopOpacity={0.02} /></linearGradient>
    <radialGradient id="s1-pool" cx="0.5" cy="0.5" r="0.5"><stop offset="0%" stopColor="#e9f0ff" stopOpacity={0.3} /><stop offset="60%" stopColor="#c9d6f2" stopOpacity={0.08} /><stop offset="100%" stopColor="#c9d6f2" stopOpacity={0} /></radialGradient>
    <radialGradient id="s1-shadow" cx="0.5" cy="0.5" r="0.5"><stop offset="0%" stopColor="#000" stopOpacity={0.7} /><stop offset="100%" stopColor="#000" stopOpacity={0} /></radialGradient>
  </>
);
const WALL_Y = 760;
const Gym: React.FC<{ u: number; L: number }> = ({ u, L }) => {
  const out: React.ReactNode[] = [];
  out.push(<rect key="w" x={-200} y={-200} width={1480} height={WALL_Y + 200} fill="url(#s1-wall)" />);
  // wall panels + a skirting board
  for (let k = 0; k < 7; k++) out.push(<rect key={`p${k}`} x={-60 + k * 200} y={380} width={180} height={WALL_Y - 420} rx={6} fill="none" stroke="#1d2028" strokeWidth={3} />);
  out.push(<rect key="sk" x={-200} y={WALL_Y - 26} width={1480} height={26} fill="#101217" stroke="#232731" strokeWidth={2} />);
  // wall bars (left)
  const wb = mix("#20232b", "#3c414d", L);
  out.push(<g key="wb">{[0, 1, 2, 3].map((i) => <rect key={i} x={36 + i * 64} y={330} width={10} height={WALL_Y - 350} fill={wb} />)}{Array.from({ length: 9 }, (_, i) => <rect key={`r${i}`} x={30} y={360 + i * 42} width={214} height={6} rx={3} fill={wb} />)}</g>);
  // dumbbell rack (right)
  const rk = mix("#1c1f26", "#353a45", L);
  out.push(<g key="rk">
    <rect x={770} y={WALL_Y - 150} width={270} height={10} fill={rk} /><rect x={770} y={WALL_Y - 80} width={270} height={10} fill={rk} />
    <rect x={782} y={WALL_Y - 150} width={10} height={124} fill={rk} /><rect x={1018} y={WALL_Y - 150} width={10} height={124} fill={rk} />
    {[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x={800 + i * 46} y={WALL_Y - 176} width={12} height={26} rx={3} fill={rk} stroke="#0a0b0e" strokeWidth={2} /><rect x={822 + i * 46} y={WALL_Y - 176} width={12} height={26} rx={3} fill={rk} stroke="#0a0b0e" strokeWidth={2} /><rect x={808 + i * 46} y={WALL_Y - 166} width={20} height={6} fill={rk} /></g>)}
    {[0, 1, 2, 3].map((i) => <g key={`b${i}`}><circle cx={812 + i * 58} cy={WALL_Y - 98} r={17} fill={rk} stroke="#0a0b0e" strokeWidth={2} /><circle cx={812 + i * 58} cy={WALL_Y - 98} r={5} fill="#0a0b0e" /></g>)}
  </g>);
  // the floor: rubber tiles, near-orthographic perspective
  out.push(<rect key="f" x={-200} y={WALL_Y} width={1480} height={1400} fill="url(#s1-floor)" />);
  const VP: V = [540, -2600];
  for (let k = -6; k <= 12; k++) { const x = -100 + k * 150; const x1 = lerp(VP[0], x, (2200 - VP[1]) / (WALL_Y - VP[1])); out.push(<path key={`fl${k}`} d={`M${x} ${WALL_Y} L${x1} ${2200}`} stroke="#1b1e25" strokeWidth={3} />); }
  for (let k = 0; k < 10; k++) { const y = WALL_Y + 40 + k * k * 14 + k * 70; out.push(<path key={`fh${k}`} d={`M-200 ${y} L1280 ${y}`} stroke="#1b1e25" strokeWidth={3} />); }
  // the lamp + its light
  out.push(<g key="cone" opacity={L}><path d={`M480 318 L600 318 L1320 ${1720} L-240 ${1720} Z`} fill="url(#s1-cone)" filter="url(#st-b16)" /></g>);
  out.push(<ellipse key="pm" cx={560} cy={968} rx={560} ry={70} fill="url(#s1-pool)" opacity={L} />);
  out.push(<ellipse key="pd" cx={540} cy={1590} rx={640} ry={96} fill="url(#s1-pool)" opacity={L} />);
  out.push(<g key="lamp">
    <path d="M540 0 L540 290" stroke="#2a2e38" strokeWidth={4} />
    <path d="M492 318 Q540 262 588 318 Z" fill="#1b1e25" stroke="#3a3f4b" strokeWidth={3} />
    <ellipse cx={540} cy={318} rx={48} ry={9} fill={mix("#2a2e38", "#ffffff", L)} />
    {L > 0.05 && <ellipse cx={540} cy={322} rx={70} ry={26} fill="#eef4ff" opacity={0.5 * L} filter="url(#st-b16)" />}
  </g>);
  void u;
  return <g>{out}</g>;
};
const Shadow: React.FC<{ x: number; y: number; w: number; a?: number }> = ({ x, y, w, a = 1 }) => <ellipse cx={x} cy={y + 4} rx={w} ry={w * 0.09} fill="url(#s1-shadow)" opacity={a} />;

// ---------------------------------------------------------------- the scene
const LINES = {
  slow: { a: 8, b: 60, s: "TOO SLOW." },
  monday: { a: 85, b: 145, s: "I'LL START {r:MONDAY.}" },
};
export const S1: React.FC<{ u: number }> = ({ u }) => {
  const L = lampOn(u);
  const M = mFig(u), D = dFig(u);
  const r = rateM(u);
  const ghosts = r > 0.24 ? [0.3, 0.6, 0.9].map((k, i) => ({ st: M_ST, pose: mPose(u - k), a: 0.2 * clamp((r - 0.24) / 0.3) * (1 - i * 0.25) })) : [];
  const hd = s1Heads(u);
  const sweatM = (e: number) => (e < 0 ? 0.3 : e < 40 ? 0.3 + 0.5 * e / 40 : e < BEAT.mFloor ? 1 : 1 - 0.5 * sm(110, 150, e));
  const imp = u >= BEAT.mFloor && u < BEAT.mFloor + 14 ? decay(u, BEAT.mFloor, 3.5) : 0;
  const cM = countM(u), cD = countD(u);
  const cMAt = (() => { let f = u; while (f > u - 20 && countM(f - 1) === cM) f--; return f; })();
  const cDAt = (() => { let f = u; while (f > u - 25 && countD(f - 1) === cD) f--; return f; })();
  const panting = u > BEAT.mRoll[1] - 6 ? 1 : 0;
  const mHead = headW(M);
  return (
    <g>
      <Gym u={u} L={L} />
      <g opacity={lerp(0.25, 1, L)}>
        <Shadow x={M_ST.x - 100} y={M_ST.y} w={430} a={L} />
        {ghosts.map((g, i) => <Neon key={i} f={{ st: g.st, pose: g.pose }} look={LOOK_M} t={u} ghost={g.a} />)}
        <Neon f={M} look={LOOK_M} t={u} wind={r * 3} glow={lerp(0.6, 1, L)} />
        <Sweat t={u} headAt={(e) => headW(mFig(e))} k={sweatM} every={u < 40 ? 6 : 4} seed={11} s={2} floor={M_ST.y} />
        {panting > 0 && <Breath t={u} at={mHead} dir={1} k={1 - sm(120, 150, u) * 0.4} period={13} s={2} />}
        {imp > 0.02 && <g opacity={imp}>{Array.from({ length: 12 }, (_, i) => { const a = hash(i * 3.3), x = 520 + (a - 0.5) * 760, up = (u - BEAT.mFloor) * (2 + 4 * hash(i * 7.1)); return <circle key={i} cx={x} cy={M_ST.y - up + 0.4 * (u - BEAT.mFloor) ** 2} r={4 + 5 * hash(i)} fill="#b7bcc6" opacity={0.6} />; })}<ellipse cx={560} cy={M_ST.y} rx={420 * (1 + (u - BEAT.mFloor) / 10)} ry={22} fill="none" stroke="#cfd6e2" strokeWidth={5} opacity={0.6} /></g>}
        <Shadow x={D_ST.x - 120} y={D_ST.y} w={520} a={L} />
        <Neon f={D} look={LOOK_D} t={u} glow={lerp(0.5, 1, L)} />
      </g>
      {/* labels + counters + words */}
      <Label at={[hd.m[0], hd.m[1] - 72]} text="MOTIVATION" col="#b9bfca" />
      <Label at={[hd.d[0], hd.d[1] - 62]} text="DISCIPLINE" col={WHITE} />
      <BigCount x={190} y={770} n={cM} changedAt={cMAt} t={u} col={GREY} a={u < 2 ? 0 : sm(2, 7, u)} />
      <BigCount x={190} y={1400} n={cD} changedAt={cDAt} t={u} col={WHITE} a={u < 2 ? 0 : sm(2, 7, u)} />
      <Bubble l={LINES.slow} t={u} head={[hd.m[0] - 40, hd.m[1] - 100]} minY={330} fs={64} />
      <Bubble l={LINES.monday} t={u} head={[hd.m[0] - 60, hd.m[1] - 100]} minY={330} fs={60} />
      {void keyed}
    </g>
  );
};
