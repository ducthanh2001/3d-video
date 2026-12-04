// "WEIGHT + WILL = STRENGTH" — the single continuous scene (810 frames = 27 s, 30 fps). Script: SCRIPT-weight-will.md.
// Neon stick figures on a charcoal hillside; music FUNK UNIVERSO from 0:00 (intro 0-240, bass builds 240-549, near-silence
// 549-600, DROP 601). Push cycles sit on the 19.01-frame beat grid (tl.ts CYCLES). One bubble at a time, >= 1.2 s, tail to speaker.
// Files: tl.ts (slope, lanes, boulder paths + rolling angle, weather curves, camera), figs.tsx (neon figures, push poses, contact
// solver, stepping feet, quitters, spirits), boulder.tsx (stone ball, word-rocks, gold cracks, shell break, gold core),
// world.tsx (sky, clouds, lightning, hill, rain, splashes, wind).
//
// TIMELINE (frames)
//   0-180    ATTRITION. Close on 5 pushers in a staggered diagonal (YOU big in front, 4 smaller on the hillside behind), each
//            boulder engraved: MY BODY (violet), MY BUSINESS (cyan), MY MUSIC (white), MY DEGREE (green), YOU = MY DREAM (orange).
//            Frame 0: MY BODY's boulder is ALREADY rolling back down (let go at -14) — dust, bounce. Let-gos: -14, 38, 76, 114;
//            each quitter recoils, sits on the slope, turns flat grey and mocks/points. PUSHERS 5 -> 1 (ticks 0, 50, 88, 126).
//            Bubbles: "TOO HEAVY." 0-36 · "NO RESULTS." 38-74 · "THEY LAUGHED." 76-112 · "LATER." 114-150 · "JUST LET IT GO!" 150-186.
//            Weather: muted low afternoon sun (upper left), long soft shadows, warm grey.
//   168-246  MOTIVATION (blue, labelled) runs up from the lower left (168-188) and pushes beside YOU: the ball surges 188-228.
//            "LET'S GOOO!" 190-224; caption "MOTIVATION FADES." 224-264 as the spirit dissolves into blue sparks (222-246). 236-268 the ball ROLLS BACK
//            and drags YOU down, heels ploughing two grooves in the ground. Clouds start rolling in from the right (236+), wind.
//   262-330  WILL (gold, labelled) walks in, puts a hand on his shoulder (280-290): "AGAIN." 282-318; streams into his chest
//            (300-318); burst ring 318; YOU turns orange-gold with a flame halo. Caption "WILL STAYS." 300-346.
//   318-549  THE GRIND, on-scene time-lapse: half-beat push cycles; DAY 1 -> 365, WEIGHT 100 -> 1,000 KG. Quitters throw
//            word-rocks that STICK and grow the ball: LOSER 368, QUIT 396, GIVE UP 424, NEVER 452, FAIL 480, NOBODY 503, WEAK 526.
//            Gold cracks spread from where his shoulder presses (336 ... 540). Bubbles "HA HA. QUIT!" 372-408,
//            "IT'S TOO BIG!" 458-494. Weather: dark clouds + wind (240-420) -> heavy slanted rain from 414 (splashes, wet
//            sheen, rivulets, puddles) + distant lightning 452 / 488 / 521.
//   549-600  BREATH-HOLD (music silent): one step from the crest the ball slips back (549-566), YOU slides, then braces with one
//            shoulder, knees buckling, trembling; heartbeat pulses in the cracks; storm peak — sideways rain, silent flashes
//            556 / 575 / 591. Camera slowly pushes in.
//   601      DROP: the last drive (598-606) rolls the ball onto the summit; a forked lightning bolt hits it, white-gold flash,
//            the ONLY camera shake (601-623); the stone shell splits into 10 pieces (slow-mo 603-662) around a GOLD CORE.
//            "= STRENGTH". The quitters are now at the valley floor beside their fallen boulders (hidden by the flash).
//   601-700  storm breaks: clouds part, gold shafts; YOU straightens (612-640), walks up to the crest (640-690), faces the core.
//   690-780  camera pulls back wide: summit + gold sun-core top right, the grey quitters sitting silent below, looking up.
//   780-810  camera glides down to the foot of the slope: 5 NEW small glowing pushers starting their boulders (loop).
//            Final text "WEIGHT + WILL = STRENGTH" stays.
//
// Sound cues (frames)
//   Boulder rolling rumble (YOU): continuous low grind under every push cycle 0-182 and 318-549 (a scrape on each drive:
//     cycle starts in tl.ts CYCLES, drive ≈ start + 30%); surge rumble 188-228 (louder, faster); roll-back rumble 236-268.
//   Effort thuds (no grunts): one soft body thud per push drive — 0-180: 12, 31, 50, 69, 88, 107, 126, 145, 164;
//     grind: every 9.5 f from 337 to 546 (tick-tock under the time-lapse).
//   Feet skids / mud: drag 236-268 (long skid + mud squelch), breath-hold slip 549-566 (wet skid), mud kicks on grind drives 430-549.
//   Quitters: let-go gasp/huff + rolling-boulder rumble: -14 (already rolling at 0), 38, 76, 114; each boulder hits the valley
//     floor ~(let-go + 50..70) with a heavy thud + bounces: ≈ 46, 100, 120, 166; laughter 150-186, 372-408.
//   Bubble pops: 0 (no pop, already open), 38, 76, 114, 150, 204, 282, 372, 458.
//   MOTIVATION: bright whoosh-in 168, airy synth swell 188-226, dissolve sparkle 222-246.
//   WILL: low warm hum 262-318, hand-on-shoulder touch 285, stream swirl 300-318, burst + ignite 318.
//   Wind: rises 240-320, gusts 330-549; rain starts 414 (hiss builds to 446), heavy 446-600.
//   Rocks thrown (whoosh) / stuck (stone clack + crunch): 352/368, 381/396, 409/424, 438/452, 466/480, 490/503, 513/526.
//   Cracks: thin crackle at each crack start 336, 360, 384, 404, 424, 442, 460, 478, 494, 510, 526, 540.
//   Distant thunder rolls: 452 (+ ~25 f rumble), 488, 521. Day-counter tick-roll 334-549.
//   Breath-hold: near silence; heartbeat thumps 549, 555, 568, 574, 587, 593; silent flashes 556, 575, 591 (no thunder).
//   601: THE STRIKE — thunder crack + stone shell explosion + 808 hit together; slow-mo debris tinkle 603-660; pieces land 650-700.
//   Gold core hum 606-810 (warm drone); final swell 700-780; loop whoosh as the camera glides down 780-806.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { solvePose } from "../../kit/hero";
import {
  ANCHOR, B, CYCLES, DROP, FRONT, LA, LB, LC, LD, OR, OTHERS, SL, THROWS, W, camera, cycleAt, dayCount, flashAt, fmt, gp, kgShown,
  otherHop, otherRot, otherS, otherV, pushers, shake, tickAt, sm, toScreen, youC, youR, youRot, youS,
} from "./tl";
import {
  Fig, LIFT, MOT_GONE, NEWBIES, WILL_MERGE, liftCore, WILL_STREAM, headWorld, handWorld, motState, newbie, otherC, otherState, willState, youChest,
  youFeet, youHead, youSlides, youState,
} from "./figs";
import { Boulder, BoulderDefs, ContactShadow, Cracks, GoldCore, ShellBreak, StuckRocks, WordRock, heartbeat, rockPath } from "./boulder";
import { BackDetail, Bolt, Clouds, DistantBolts, FrontDetail, Ground, Haze, Rain, Shafts, Sky, Splashes, WindDebris } from "./world";
import type { Lane } from "./tl";

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", Arial, sans-serif';
const RED = "#ff3b30", GOLD = "#ffcf5a", INK = "#0b0b0d", WHITE = "#f6f1ea", BLUE = "#4f93ff";
const ORANGE = "#ff8a2a", OGOLD = "#ffae3a";

// ---------------------------------------------------------------- bubbles (screen space, one at a time)
type Line = { a: number; b: number; who: number | "mot" | "will"; s: string; key?: string; dx?: number };
const LINES: Line[] = [
  { a: 0, b: 36, who: 0, s: "TOO [HEAVY.]", dx: -170 },
  { a: 38, b: 74, who: 1, s: "NO [RESULTS.]" },
  { a: 76, b: 112, who: 2, s: "THEY [LAUGHED.]" },
  { a: 114, b: 150, who: 3, s: "[LATER.]" },
  { a: 150, b: 186, who: 2, s: "JUST [LET IT GO!]" },
  { a: 190, b: 224, who: "mot", s: "LET'S [GOOO!]", key: BLUE },
  { a: 282, b: 318, who: "will", s: "[AGAIN.]", key: GOLD },
  { a: 372, b: 408, who: 1, s: "HA HA. [QUIT!]" },
  { a: 458, b: 494, who: 3, s: "IT'S [TOO BIG!]" },
];
const capsW = (str: string, fs: number) => [...str].reduce((w, c) => w + fs * (c === " " ? 0.3 : "I.'!,".includes(c) ? 0.34 : c === "?" ? 0.6 : "WM".includes(c) ? 0.98 : 0.74), 0);
const Bubble: React.FC<{ l: Line; t: number; head: V }> = ({ l, t, head }) => {
  const parts = l.s.split(/(\[[^\]]+\])/).filter(Boolean), plain = l.s.replace(/[[\]]/g, "");
  const fs = 42, w = capsW(plain, fs) + 54, h = 72;
  const op = (l.a === 0 ? 1 : sm(l.a, l.a + 3, t)) * (1 - sm(l.b - 6, l.b, t)), pop = l.a === 0 ? 1 : ease.back(clamp((t - l.a) / 8));
  const hx = clamp(head[0], 40, 1040), hy = clamp(head[1], 640, 1860);
  const labelled = typeof l.who === "string";
  const x0 = clamp(hx - w * 0.5 + (l.dx ?? 0), 24, 1056 - w);
  const yc = clamp(hy - (labelled ? 160 : 110), 600, 1800);
  const tip: V = [hx, hy - (labelled ? 70 : 30)];
  const ty = yc + h / 2 - 2, tx = clamp(tip[0], x0 + 30, x0 + w - 30);
  return (
    <g opacity={op} transform={`translate(${tip[0]} ${tip[1]}) scale(${pop.toFixed(3)}) translate(${-tip[0]} ${-tip[1]})`}>
      <path d={`M${tx - 15} ${ty - 4} L${tip[0]} ${tip[1]} L${tx + 15} ${ty - 4} Z`} fill="#ffffff" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <rect x={x0} y={yc - h / 2} width={w} height={h} rx={22} fill="#ffffff" stroke={INK} strokeWidth={3} />
      <path d={`M${tx - 13} ${ty - 3} L${tip[0]} ${tip[1]} L${tx + 13} ${ty - 3} Z`} fill="#ffffff" />
      <text x={x0 + w / 2} y={yc + 15} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={0.5}>
        {parts.map((q, i) => (q.startsWith("[") ? <tspan key={i} fill={l.key ?? RED}>{q.slice(1, -1)}</tspan> : <tspan key={i} fill={INK}>{q}</tspan>))}
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- HUD
const Equation: React.FC<{ t: number }> = ({ t }) => {
  const will = t < 270 ? 0.55 : lerp(0.55, 1, sm(270, 290, t));
  const pw = t >= DROP ? ease.back(clamp((t - DROP) / 12)) : 0;
  const line1 = (
    <>
      <tspan fill="#d8d6d2">WEIGHT</tspan>
      <tspan fill={WHITE} fillOpacity={0.85}> + </tspan>
      <tspan fill={will < 0.99 ? "#b8ab8a" : GOLD} fillOpacity={will}>WILL</tspan>
    </>
  );
  return (
    <g>
      <text x={540} y={262} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={84} letterSpacing={3} filter="url(#wt-b6)" opacity={0.5}>{line1}</text>
      <text x={540} y={262} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={84} letterSpacing={3} stroke="#000" strokeWidth={6} paintOrder="stroke">{line1}</text>
      {t < DROP ? (
        <text x={540} y={366} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={82} fill={WHITE} opacity={0.9 + 0.1 * Math.sin(t * 0.2)} stroke="#000" strokeWidth={6} paintOrder="stroke">= ?</text>
      ) : (
        <g transform={`translate(540 366) scale(${pw.toFixed(3)})`}>
          <text x={0} y={10} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={112} letterSpacing={4} fill="#ffcf5a" filter="url(#wt-b16)" opacity={0.9}>= STRENGTH</text>
          <text x={0} y={10} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={112} letterSpacing={4} fill="#fff4d6" stroke="#3a1a00" strokeWidth={5} paintOrder="stroke">= STRENGTH</text>
        </g>
      )}
    </g>
  );
};
const Counters: React.FC<{ t: number }> = ({ t }) => {
  const op = 1 - sm(650, 668, t);
  if (op <= 0) return null;
  const pA = 1 - sm(318, 330, t), dA = sm(326, 338, t);
  const n = pushers(t), lastTick = OTHERS.map(tickAt).filter((q) => q <= t).pop() ?? -99;
  const hot = Math.exp(-(t - lastTick) / 8);
  return (
    <g opacity={op}>
      {pA > 0 && (
        <text x={540} y={456} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={40} letterSpacing={3} opacity={pA} stroke="#000" strokeWidth={6} paintOrder="stroke">
          <tspan fill="#c9c4bd">STILL PUSHING </tspan><tspan fill={hot > 0.05 ? RED : WHITE} fontWeight={900} fontSize={40 + 14 * hot}>{n}</tspan>
        </text>
      )}
      {dA > 0 && (
        <text x={540} y={456} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={40} letterSpacing={3} opacity={dA} stroke="#000" strokeWidth={6} paintOrder="stroke">
          <tspan fill="#c9c4bd">DAY </tspan><tspan fill={WHITE} fontWeight={900}>{dayCount(t)}</tspan><tspan fill="#6d6862">{"   ·   "}</tspan>
          <tspan fill="#c9c4bd">WEIGHT </tspan><tspan fill={t >= 540 ? GOLD : WHITE} fontWeight={900}>{fmt(kgShown(t))} KG</tspan>
        </text>
      )}
    </g>
  );
};
/** "1,000 KG" pops over the core the moment he locks it out overhead */
const KgTag: React.FC<{ t: number }> = ({ t }) => {
  if (t < LIFT.up - 2 || t > 772) return null;
  const { c, r } = liftCore(t), p = toScreen(t, [c[0], c[1] - r - 30]), z = camera(t).z;
  const op = sm(LIFT.up - 2, LIFT.up + 4, t) * (1 - sm(762, 772, t)), pop = ease.back(clamp((t - LIFT.up + 2) / 9));
  const fs = 64 * Math.max(0.75, z / 0.84);
  return (
    <g opacity={op} transform={`translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(${pop.toFixed(3)})`}>
      <text x={0} y={0} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={2} fill={GOLD} filter="url(#wt-b6)" opacity={0.7}>1,000 KG</text>
      <text x={0} y={0} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={2} fill="#fff4d6" stroke="#3a1a00" strokeWidth={6} paintOrder="stroke">1,000 KG</text>
    </g>
  );
};
/** the two sub-captions that explain why the equation says WILL, not MOTIVATION */
const CAPS: { a: number; b: number; w: string; k: string; c: string }[] = [
  { a: 224, b: 264, w: "MOTIVATION ", k: "FADES.", c: "#7fb0ff" },
  { a: 300, b: 346, w: "WILL ", k: "STAYS.", c: GOLD },
];
const Caption: React.FC<{ t: number }> = ({ t }) => {
  const q = CAPS.find((c) => t >= c.a && t <= c.b);
  if (!q) return null;
  const op = sm(q.a, q.a + 6, t) * (1 - sm(q.b - 6, q.b, t)), pop = ease.back(clamp((t - q.a) / 8));
  return (
    <g transform={`translate(540 530) scale(${pop.toFixed(3)}) translate(-540 -530)`}>
      <text x={540} y={530} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={52} letterSpacing={2} opacity={op} stroke="#000" strokeWidth={7} paintOrder="stroke">
        <tspan fill={WHITE}>{q.w}</tspan><tspan fill={q.c}>{q.k}</tspan>
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- particles (world space)
/** dust (dry) / mud (wet) kicked at a ground point; emitted over the last 16 frames whenever `at(frame)` returns a point */
const Kick: React.FC<{ t: number; at: (t: number) => V | null; seed: number; amt: number; dir?: number }> = ({ t, at, seed, amt, dir = -1 }) => {
  const out: React.ReactNode[] = [];
  for (let k = 0; k < 16; k++) {
    const te = Math.floor(t) - k, p0 = at(te);
    if (!p0) continue;
    const wet = W(te).wet;
    const n = Math.max(1, Math.round(3 * amt));
    for (let i = 0; i < n; i++) {
      const h1 = hash(seed + te * 3.1 + i * 7.7), h2 = hash(seed + te * 5.3 + i * 2.9), age = t - te;
      if (wet > 0.4) {
        const vx = dir * (2 + 6 * h1), vy = -(4 + 6 * h2), x = p0[0] + vx * age, y = p0[1] + vy * age + 0.5 * 0.9 * age * age;
        if (y > p0[1] + 10) continue;
        out.push(<circle key={`${k}-${i}`} cx={x} cy={y} r={(3 + 4 * h1) * amt} fill="#2a241e" stroke="#6b5f52" strokeWidth={1} opacity={0.9 * (1 - age / 16)} />);
      } else {
        const x = p0[0] + dir * (1 + 3 * h1) * age, y = p0[1] - (0.6 + 1.6 * h2) * age;
        out.push(<circle key={`${k}-${i}`} cx={x} cy={y} r={(8 + 2.2 * age * (0.5 + h1)) * amt} fill="#7a7066" opacity={0.16 * (1 - age / 16)} />);
      }
    }
  }
  return <g>{out}</g>;
};
/** sweat drops flung from his head on each drive */
const Sweat: React.FC<{ t: number }> = ({ t }) => {
  if (t > 600) return null;
  const out: React.ReactNode[] = [];
  const { i } = cycleAt(t);
  for (let k = Math.max(0, i - 2); k <= i; k++) {
    const te = CYCLES[k] + 0.55 * ((CYCLES[k + 1] ?? CYCLES[k] + B) - CYCLES[k]);
    const age = t - te;
    if (age < 0 || age > 18 || te < 0 || (te > 182 && te < 318 && te > 228)) continue;
    const hd = youHead(te);
    for (let q = 0; q < 2; q++) {
      const vx = -(3 + 3 * hash(k * 3 + q)), vy = -(5 + 4 * hash(k * 7 + q));
      const x = hd[0] + vx * age, y = hd[1] + vy * age + 0.5 * 0.8 * age * age;
      out.push(<ellipse key={`${k}-${q}`} cx={x} cy={y} rx={4} ry={6} fill="#e8f2ff" opacity={0.85 * (1 - age / 18)} transform={`rotate(${(Math.atan2(vy + 0.8 * age, vx) * 180) / Math.PI + 90} ${x} ${y})`} />);
    }
  }
  // the breath-hold: drops falling straight off him
  if (t >= 556 && t < 600) {
    for (let q = 0; q < 3; q++) {
      const te = 556 + q * 14, age = t - te;
      if (age < 0 || age > 16) continue;
      const hd = youHead(te);
      out.push(<ellipse key={`h${q}`} cx={hd[0] - 6} cy={hd[1] + 20 + 0.5 * 0.9 * age * age} rx={4} ry={7} fill="#e8f2ff" opacity={0.9 * (1 - age / 16)} />);
    }
  }
  return <g>{out}</g>;
};
/** furrows his heels plough when the ball drags him back */
const Grooves: React.FC<{ t: number }> = ({ t }) => {
  const segs: [number, number][] = [[236, 268], [549, 568]];
  const out: React.ReactNode[] = [];
  segs.forEach(([a, b], k) => {
    if (t < a || t > 700) return;
    const te = Math.min(t, b);
    const f0 = youFeet(a), f1 = youFeet(te);
    [0, 1].forEach((j) => {
      const p0 = f0[j], p1 = f1[j];
      if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < 4) return;
      out.push(
        <g key={`${k}-${j}`}>
          <path d={`M${p0[0] + 10} ${p0[1] + 2} L${p1[0] + 10} ${p1[1] + 2}`} stroke="#060606" strokeWidth={14} strokeLinecap="round" opacity={0.9} />
          <path d={`M${p0[0] + 10} ${p0[1] - 6} L${p1[0] + 10} ${p1[1] - 6}`} stroke={W(t).wet > 0.3 ? "#55606e" : "#5a5248"} strokeWidth={3} strokeLinecap="round" opacity={0.7} />
        </g>,
      );
    });
  });
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- spirits fx
const Spirits: React.FC<{ t: number }> = ({ t }) => {
  const out: React.ReactNode[] = [];
  const m = motState(t);
  if (m && m.op > 0.01) out.push(<Fig key="mot" x={m.x} y={m.y} pose={m.pose} s={m.s} color={BLUE} core="#eaf2ff" glow={1.4} op={m.op} label={{ text: "MOTIVATION", color: "#7fb0ff" }} />);
  // MOTIVATION dissolving: blue sparks drifting up and away
  if (t > 218 && t < MOT_GONE + 20) {
    const m0 = motState(Math.min(t, 236));
    if (m0) {
      const j = solvePose(m0.pose), pts = [j.head, j.sh, j.hip, j.wN, j.kN, j.kF, j.eN];
      pts.forEach((p, k) => {
        for (let q = 0; q < 4; q++) {
          const st = 220 + q * 6 + hash(k + q) * 6, age = t - st;
          if (age < 0 || age > 30) continue;
          const x = m0.x + p[0] * m0.s - 3 * age * hash(k * 3 + q), y = m0.y + p[1] * m0.s - 4 * age * (0.5 + hash(k + q * 5));
          out.push(<circle key={`ms${k}-${q}`} cx={x} cy={y} r={5 * (1 - age / 30) + 1} fill="#9cc4ff" opacity={1 - age / 30} />);
        }
      });
    }
  }
  const w = willState(t);
  if (w && w.op > 0.01) out.push(<Fig key="will" x={w.x} y={w.y} pose={w.pose} s={w.s} color={GOLD} core="#fff8e6" glow={1.4} op={w.op} label={{ text: "WILL", color: GOLD }} />);
  // WILL streams into his chest
  if (t >= WILL_STREAM && t < WILL_MERGE + 2) {
    const c = youChest(t), w0 = willState(WILL_STREAM)!, from = headWorld(w0);
    const a0 = Math.atan2(from[1] + 100 - c[1], from[0] - c[0]), r0 = Math.hypot(from[0] - c[0], from[1] + 100 - c[1]);
    const at = (uu: number): V => { const e = ease.in(clamp(uu)), a = a0 + 2.2 * Math.PI * e, r = r0 * Math.pow(1 - e, 1.1); return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * 0.75]; };
    const u = (t - WILL_STREAM) / (WILL_MERGE - WILL_STREAM);
    const pts = Array.from({ length: 14 }, (_, q) => u - q * 0.03).filter((v) => v >= 0).map(at);
    if (pts.length > 1) {
      const d = "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L");
      out.push(<path key="sg" d={d} stroke={GOLD} strokeWidth={28} fill="none" strokeLinecap="round" opacity={0.6} filter="url(#wt-b6)" />);
      out.push(<path key="sc" d={d} stroke="#fff6e6" strokeWidth={7} fill="none" strokeLinecap="round" />);
    }
  }
  if (t >= WILL_MERGE - 2 && t < WILL_MERGE + 20) {
    const c = youChest(t), p1 = clamp((t - WILL_MERGE + 2) / 9), p2 = clamp((t - WILL_MERGE) / 18);
    out.push(<circle key="b1" cx={c[0]} cy={c[1]} r={30 + 260 * ease.out(p1)} fill="none" stroke="#fff3dc" strokeWidth={14 * (1 - p1)} opacity={1 - p1} />);
    out.push(<circle key="b2" cx={c[0]} cy={c[1]} r={30 + 360 * ease.out(p2)} fill="none" stroke={GOLD} strokeWidth={10 * (1 - p2)} opacity={1 - p2} />);
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- the scene
const LANE_ORDER: Lane[] = [LD, LC, LA, LB];
export const WeightScene: React.FC<{ t: number }> = ({ t }) => {
  const w = W(t), fl = flashAt(t), cam = camera(t), [sx, sy] = shake(t);
  const you = youState(t), yc = youC(t), yr = youR(t);
  const youHeadW = youHead(t);
  const others = OTHERS.map((o) => ({ o, st: otherState(o, t, you.x), c: otherC(o, t), r: OR * o.lane.k }));
  const willIn = sm(WILL_MERGE - 2, WILL_MERGE + 8, t);
  const youCol = willIn > 0 ? OGOLD : ORANGE;
  const flame = t < WILL_MERGE ? 0 : t < DROP ? (0.35 + 0.35 * sm(330, 549, t)) * sm(WILL_MERGE, WILL_MERGE + 10, t) : 0.7;
  const youGlow = t < WILL_MERGE ? 1 : 1.15 + 0.35 * sm(330, 549, t);
  const dark = clamp(w.storm * 0.8 + w.cloud * 0.25 - w.clear * 0.3);
  const ballGold = t < WILL_MERGE ? 0 : 0.3 + 0.5 * sm(330, 549, t) + heartbeat(t) * 0.6;
  const brk = t >= DROP; // the shell is open
  const strike = t >= DROP && t < DROP + 5 ? [1, 0.5, 1, 0.6, 0.3][Math.floor(t - DROP)] : 0;
  const ballScreen = toScreen(t, [yc[0], yc[1] - yr]);
  const summitScreen = toScreen(t, gp(SL));
  const dropFlash = t >= DROP ? Math.exp(-(t - DROP) / 4.5) : 0;
  const newA = sm(764, 786, t);

  const speaker = (l: Line): V => {
    if (l.who === "mot") { const m = motState(t); return toScreen(t, m ? headWorld(m) : youHeadW); }
    if (l.who === "will") { const q = willState(t); return toScreen(t, q ? headWorld(q) : youHeadW); }
    return toScreen(t, headWorld(others[l.who].st));
  };
  const laneThings = (L: Lane) => (
    <g>
      {others.filter((q) => q.o.lane === L).map(({ o, c, r }) => {
        const i = OTHERS.indexOf(o);
        const hop = t >= o.quit ? otherHop(o, t) : 0, cc: V = [c[0], c[1] - hop];
        const rolling = t >= o.quit && Math.abs(otherV(o, t)) > 0.5;
        return (
          <g key={`b${i}`}>
            <ContactShadow p={gp(otherS(o, t), L)} r={r} sun={w.sun * (1 - w.cloud)} />
            <Boulder c={cc} r={r} rot={otherRot(o, t)} seed={i * 7 + 3} label={o.label} labelSize={o.label.length > 8 ? 0.21 : 0.26} sun={w.sun} dark={dark} wet={w.wet} flash={fl.a} />
            {rolling && <Kick t={t} seed={i * 31} amt={L.k} at={(te) => (te >= o.quit && Math.abs(otherV(o, te)) > 1 ? gp(otherS(o, te), L) : null)} dir={1} />}
          </g>
        );
      })}
      {newA > 0 && NEWBIES.map((n, k) => {
        if (n.lane !== L) return null;
        const q = newbie(k, t);
        return (
          <g key={`n${k}`} opacity={newA}>
            <Boulder c={q.bc} r={q.r} rot={q.rot} seed={50 + k} sun={0} dark={0} wet={w.wet} />
            <Fig x={q.st.x} y={q.st.y} pose={q.st.pose} s={q.st.s} color={q.color} glow={1} />
          </g>
        );
      })}
      {others.filter((q) => q.o.lane === L).map(({ o, st }) => (
        <Fig key={`f${OTHERS.indexOf(o)}`} x={st.x} y={st.y} pose={st.pose} s={st.s} flip={st.flip} color={o.color} grey={st.grey} glow={st.glow} gs={st.gs} />
      ))}
    </g>
  );

  return (
    <g>
      <defs>
        {[4, 6, 16, 30].map((s) => (
          <filter key={s} id={`wt-b${s}`} filterUnits="userSpaceOnUse" x={-4000} y={-4000} width={9000} height={9000}><feGaussianBlur stdDeviation={s} /></filter>
        ))}
        <BoulderDefs />
        <radialGradient id="wt-vig" cx="0.5" cy="0.6" r="0.75"><stop offset="55%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.7} /></radialGradient>
      </defs>
      <Sky t={t} cy={cam.c[1]} />
      <DistantBolts t={t} cy={cam.c[1]} />
      <Clouds t={t} cy={cam.c[1]} />
      <Shafts t={t} to={summitScreen} />
      <g transform={`translate(${sx.toFixed(2)} ${sy.toFixed(2)}) translate(${ANCHOR[0]} ${ANCHOR[1]}) scale(${cam.z.toFixed(4)}) translate(${(-cam.c[0]).toFixed(1)} ${(-cam.c[1]).toFixed(1)})`}>
        {LANE_ORDER.map((L, i) => (
          <g key={i}>
            {L.ground && <Ground t={t} L={L} tone={1} />}
            {L.ground && <BackDetail L={L} />}
            {laneThings(L)}
          </g>
        ))}
        <Ground t={t} L={FRONT} tone={1} />
        <FrontDetail t={t} />
        {newA > 0 && NEWBIES.map((n, k) => {
          if (n.lane !== FRONT) return null;
          const q = newbie(k, t);
          return (
            <g key={`nf${k}`} opacity={newA}>
              <Boulder c={q.bc} r={q.r} rot={q.rot} seed={50 + k} sun={0} dark={0} wet={w.wet} />
              <Fig x={q.st.x} y={q.st.y} pose={q.st.pose} s={q.st.s} color={q.color} glow={1} />
            </g>
          );
        })}
        <Grooves t={t} />
        {/* YOU's ball */}
        {!brk && <ContactShadow p={gp(youS(t))} r={yr} sun={w.sun * (1 - w.cloud)} />}
        {!brk && (
          <Boulder c={yc} r={yr} rot={youRot(t)} seed={1} label="MY DREAM" labelSize={0.22} sun={w.sun} dark={dark} wet={w.wet} gold={ballGold} flash={fl.a}>
            <StuckRocks t={t} r={yr} />
            <Cracks t={t} r={yr} />
          </Boulder>
        )}
        {/* the press point glows gold once WILL is in him */}
        {!brk && t > WILL_MERGE && (() => {
          const j = solvePose(you.pose), sh: V = [you.x + j.sh[0], you.y + j.sh[1]];
          return <circle cx={sh[0]} cy={sh[1]} r={40 + 30 * heartbeat(t)} fill="#ffc24a" opacity={0.25 + 0.2 * sm(330, 549, t) + 0.4 * heartbeat(t)} filter="url(#wt-b16)" />;
        })()}
        <Kick t={t} seed={5} amt={1.4} at={(te) => {
          if (te >= DROP || te < 0) return null;
          const v = youS(te) - youS(te - 1);
          return Math.abs(v) > 2.2 ? gp(youS(te)) : null;
        }} dir={1} />
        {/* mud / dust from his feet: back foot on each drive (wet), both when dragged */}
        <Kick t={t} seed={9} amt={1} at={(te) => {
          if (te < 0 || te >= 600) return null;
          if (youSlides(te)) return youFeet(te)[1];
          const { u } = cycleAt(te);
          return te >= 318 && te < 549 && u > 0.32 && u < 0.5 && W(te).wet > 0.3 ? youFeet(te)[1] : null;
        }} dir={-1} />
        <GoldCore t={t} />
        <Spirits t={t} />
        <Fig x={you.x} y={you.y} pose={you.pose} s={you.s} flip={you.flip} color={youCol} core={willIn > 0 ? "#fffaf0" : "#fff1e0"} glow={youGlow} flame={flame} t={t} gs={you.gs ?? -0.5095}
          label={{ text: "YOU", color: "#ffb36a", a: clamp((1 - sm(164, 172, t)) + sm(246, 256, t) * (1 - sm(334, 346, t))) }} />
        <Sweat t={t} />
        {THROWS.map((th, k) => {
          if (t < th.at || t >= th.hit) return null;
          const qs = otherState(OTHERS[th.by], th.at, youState(th.at).x), from = handWorld(qs);
          const p = rockPath(k, t, from), spin = (t - th.at) * 30;
          return <g key={k} transform={`translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${spin})`}><WordRock word={th.word} k={k} s={1.25} /></g>;
        })}
        <ShellBreak t={t} lit={brk ? 1 : 0} />
        <Splashes t={t} balls={brk ? [] : [{ c: yc, r: yr }, ...others.map((q) => ({ c: q.c, r: q.r }))]} s0={youS(Math.min(t, 600)) - 900} s1={youS(Math.min(t, 600)) + 500} />
      </g>
      {/* THE STRIKE (screen space): from the clouds onto the ball */}
      {strike > 0 && <Bolt seed={5} from={[ballScreen[0] + 160, -40]} to={ballScreen} a={strike} w={1.6} jag={110} />}
      <Haze t={t} />
      <WindDebris t={t} />
      <Rain t={t} />
      {fl.a > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill="#cfdcff" opacity={fl.a * 0.22} />}
      {dropFlash > 0.004 && <rect x={0} y={0} width={1080} height={1920} fill="#fff6dc" opacity={Math.min(1, dropFlash * 1.1)} />}
      {w.storm > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill="url(#wt-vig)" opacity={w.storm} />}
      {LINES.map((l, i) => (t >= l.a && t <= l.b ? <Bubble key={i} l={l} t={t} head={speaker(l)} /> : null))}
      <Equation t={t} />
      <Counters t={t} />
      <Caption t={t} />
      <KgTag t={t} />
    </g>
  );
};
