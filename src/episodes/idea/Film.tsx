// "Your idea won't wait." v2 test film (35 s). No fixed lanes: every vignette compares in its own way (SCRIPT-your-idea-wont-wait.md).
// Visual system: an idea is a DASHED OUTLINE inside a THOUGHT BUBBLE; acting on it pulls it out into the world and turns it SOLID;
// waiting keeps it in the head until the bubble pops. Tags WAITS / STARTS follow the two men through the whole film.
//  S1 two ways in ONE scene (same café table, same napkin; one idea flies out of a head and becomes a cart with a queue)
//  S2 an idea is ice: two IDEA blocks in the sun, one carved into a swan now, the other melts while he waits (1 PM → 5 PM)
//  S3 the wave: one paddles out and rides it, the other sits on the sand waiting for a perfect one; then the sea is flat
//  S4 dominoes: each tips one 1.5x bigger; the smallest ("WHAT YOU HAVE") topples the giant ("YOUR IDEA") he sat in front of
//  S5 the turn: the waiter finds his idea built, holds his 2021 napkin to the sign, queues, pays; his bubble pops
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { V, clamp, ease, lerp, lerpV, track } from "../../kit/core";
import { Hero, HeroLook, POSES, Pose, STRIDE, mixPose, run, walk } from "../../kit/hero";
import { KitDefs, Vignette } from "../../kit/materials";
import { Dust, Glow, Rays, Shards, Sparkle } from "../../kit/fx";
import { BOLD, BOLD_GREY, Defs, GOLD, RED, SANS } from "../samehours/StyleFrames";
import { J, reach } from "../pressure/Frames3";
import { Q } from "./events";

export const IDEA_FILM_FRAMES = Q.LEN;
const S = 0.78, W = "#f2f2f2", DIM = "#8a8a92", G = 1380, PAPER = "#f4f1e6", INK = "#1a1a1e";
const HAND = '"Segoe Print", "Ink Free", "Comic Sans MS", cursive';
const STAND = POSES.stand();
const LOOK_A: HeroLook = { ...BOLD, body: "#d4d4d8", far: "#9a9aa0", glow: 0.1 };
const LOOK_FAR: HeroLook = { ...BOLD_GREY, body: "#66666c", far: "#46464c" };
const ap = (t: number, a: number, d = 8) => ease.out(clamp((t - a) / d));
const mix = (a: Pose, b: Pose, u: number) => mixPose(a, b, ease.inOut(clamp(u)));
const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------------------------------------------------------------- words
const Txt: React.FC<{ t: number; at: number; y: number; children: React.ReactNode; c?: string; size?: number; until?: number }> = ({ t, at, y, children, c = W, size = 62, until = 1e9 }) => {
  if (t < at || t >= until) return null;
  const k = lerp(0.82, 1, ease.back(clamp((t - at) / 9)));
  return (
    <g opacity={ap(t, at, 5)} transform={`translate(540 ${y}) scale(${k}) translate(-540 ${-y})`}>
      <text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={size} fill={c} stroke="#000" strokeWidth={10} paintOrder="stroke">{children}</text>
    </g>
  );
};
const Tag: React.FC<{ x: number; y: number; s: string; op?: number; c?: string; size?: number }> = ({ x, y, s, op = 1, c = DIM, size = 30 }) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={size} letterSpacing={3} fill={c} opacity={op} stroke="#000" strokeWidth={6} paintOrder="stroke">{s}</text>
);

// ---------------------------------------------------------------- the napkin (96 x 34 at s = 1): the same handwriting everywhere in the film
const SKETCH = "M-19 7 h28 l3 -5 h-31 Z M-16.2 10.5 a2.2 2.2 0 1 0 4.4 0 a2.2 2.2 0 1 0 -4.4 0 M2.8 10.5 a2.2 2.2 0 1 0 4.4 0 a2.2 2.2 0 1 0 -4.4 0";
const Napkin: React.FC<{ x: number; y: number; s?: number; written?: number; ink?: number; year?: boolean; rot?: number; skew?: number; sx?: number; sy?: number; worn?: boolean }> = ({ x, y, s = 1, written = 1, ink = 1, year, rot = 0, skew = -10, sx = 1, sy = 1, worn }) => {
  const id = React.useId().replace(/:/g, "");
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s * sx} ${s * sy}) skewX(${skew})`}>
      <path d={worn ? "M-48 -17 L-16 -18.5 L14 -16 L48 -17.5 L49 1 L48 17 L12 18.5 L-20 16 L-48 17.5 L-49 -1 Z" : "M-48 -17 H48 V17 H-48 Z"} fill={worn ? "#e8e2d0" : PAPER} stroke="#000" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
      {worn && <path d="M-14 -18 L-10 16 M18 -16 L15 18 M-48 -1 L48 2" stroke="#a9a28e" strokeWidth={0.7} fill="none" />}
      <clipPath id={id}><rect x={-46} y={-18} width={92 * clamp(written)} height={36} /></clipPath>
      <g clipPath={`url(#${id})`} opacity={ink}>
        <text x={0} y={-1} textAnchor="middle" fontFamily={HAND} fontWeight={800} fontSize={10.5} fill={INK}>COFFEE CART</text>
        <path d={SKETCH} fill="none" stroke={INK} strokeWidth={0.9} />
      </g>
      {year && <text x={44} y={14} textAnchor="end" fontFamily={HAND} fontWeight={700} fontSize={6.5} fill="#5a5448">2021</text>}
    </g>
  );
};
const Cup: React.FC<{ p: V; s?: number }> = ({ p, s = 1 }) => (
  <g transform={`translate(${p[0]} ${p[1]}) scale(${s})`}>
    <path d="M-10 -24 L10 -24 L7 2 L-7 2 Z" fill="#ececf0" stroke="#000" strokeWidth={2} />
    <rect x={-12} y={-29} width={24} height={6} rx={2} fill="#3a3a42" stroke="#000" strokeWidth={1.5} />
    <rect x={-9} y={-14} width={18} height={7} fill="#8a8a92" />
  </g>
);

// ---------------------------------------------------------------- the coffee cart: each part a dashed idea or the solid thing (local size ~ 360 x 290)
type Part = { d: string; solid: React.ReactNode };
const cartParts = (x: number, g: number, rusty: boolean): Part[] => [
  { d: `M${x - 100} ${g - 30} m-30 0 a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0 M${x + 70} ${g - 30} m-30 0 a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0`,
    solid: <g>{[x - 100, x + 70].map((wx) => <g key={wx}><circle cx={wx} cy={g - 30} r={30} fill="#141416" stroke="#000" strokeWidth={3} /><circle cx={wx} cy={g - 30} r={18} fill="none" stroke={rusty ? "#5e5a54" : "#9a9aa2"} strokeWidth={4} />
      {[0, 60, 120].map((a) => <line key={a} x1={wx + 18 * Math.cos(a * Math.PI / 180)} y1={g - 30 + 18 * Math.sin(a * Math.PI / 180)} x2={wx - 18 * Math.cos(a * Math.PI / 180)} y2={g - 30 - 18 * Math.sin(a * Math.PI / 180)} stroke={rusty ? "#5e5a54" : "#9a9aa2"} strokeWidth={2} />)}
      <circle cx={wx} cy={g - 30} r={5} fill="#c4c6cc" /></g>)}</g> },
  { d: `M${x - 140} ${g - 160} h260 v100 h-260 Z M${x - 140} ${g - 130} l-60 -30`,
    solid: <g><rect x={x - 140} y={g - 160} width={260} height={100} rx={6} fill={rusty ? "url(#if-rust)" : "url(#if-body)"} stroke="#000" strokeWidth={4} /><rect x={x - 130} y={g - 150} width={240} height={10} fill="#fff" opacity={rusty ? 0.08 : 0.25} />
      {rusty && [0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx={x - 120 + i * 52 + rnd(i) * 20} cy={g - 90 - rnd(i + 7) * 50} rx={8 + rnd(i + 3) * 10} ry={5 + rnd(i + 5) * 6} fill="#2a2620" opacity={0.6} />)}
      <line x1={x - 140} y1={g - 130} x2={x - 200} y2={g - 160} stroke="#c4c6cc" strokeWidth={8} strokeLinecap="round" /><path d={`M${x + 60} ${g - 172} l-8 -12 h40 l-8 12 Z`} fill="#3a3a42" /></g> },
  { d: `M${x - 130} ${g - 160} V${g - 290} M${x + 110} ${g - 160} V${g - 290} M${x - 160} ${g - 290} h300 l-20 40 h-260 Z`,
    solid: rusty
      ? <g><line x1={x - 130} y1={g - 160} x2={x - 130} y2={g - 270} stroke="#6a6a70" strokeWidth={5} /><line x1={x + 110} y1={g - 160} x2={x + 110} y2={g - 280} stroke="#6a6a70" strokeWidth={5} /><path d={`M${x - 150} ${g - 270} L${x + 130} ${g - 285} L${x + 120} ${g - 255} L${x - 140} ${g - 245} Z`} fill="#5a5a62" stroke="#000" strokeWidth={3} /></g>
      : <g><line x1={x - 130} y1={g - 160} x2={x - 130} y2={g - 290} stroke="#8a8a92" strokeWidth={6} /><line x1={x + 110} y1={g - 160} x2={x + 110} y2={g - 290} stroke="#8a8a92" strokeWidth={6} />
        <path d={`M${x - 160} ${g - 290} h300 l-20 40 h-260 Z`} fill="#e8e8ec" stroke="#000" strokeWidth={3} />{Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${x - 160 + i * 50} ${g - 290} h25 l-3 40 h-25 Z`} fill="#3a3a42" />)}
        {Array.from({ length: 6 }, (_, i) => <path key={`s${i}`} d={`M${x - 140 + i * 43.3} ${g - 250} q21.6 22 43.3 0`} fill="#e8e8ec" stroke="#000" strokeWidth={2} />)}</g> },
  { d: `M${x - 80} ${g - 236} h140 v34 h-140 Z`,
    solid: rusty
      ? <g transform={`rotate(-5 ${x - 10} ${g - 219})`}><rect x={x - 70} y={g - 234} width={120} height={32} fill={PAPER} stroke="#000" strokeWidth={2} /><text x={x - 10} y={g - 210} textAnchor="middle" fontFamily={HAND} fontWeight={800} fontSize={20} fill={INK}>COFFEE</text></g>
      : <g><rect x={x - 80} y={g - 236} width={140} height={34} rx={4} fill="#1a1a1e" stroke="#c4c6cc" strokeWidth={3} /><text x={x - 10} y={g - 211} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={24} fill={W}>COFFEE</text></g> },
];
/** draw 0..1 draws the dashed outline on; solid[i] 0..1 turns part i real; ghost fades the dashes */
const Cart: React.FC<{ x: number; g: number; sc?: number; draw?: number; solid: number[]; ghost?: number; t: number; rusty?: boolean }> = ({ x, g, sc = 1, draw = 1, solid, ghost = 1, t, rusty = false }) => (
  <g transform={`translate(${x} ${g}) scale(${sc}) translate(${-x} ${-g})`}>
    {cartParts(x, g, rusty).map((p, i) => {
      const s = clamp(solid[i] ?? 0), pop = s > 0 && s < 1 ? 1 + 0.1 * Math.sin(s * Math.PI) : 1, cy = g - 150;
      return (
        <g key={i}>
          {s < 1 && draw > 0 && <path d={p.d} pathLength={1} fill="none" stroke={W} strokeWidth={3 / sc} strokeLinecap="round" strokeLinejoin="round"
            strokeDasharray={draw < 1 ? `${draw} 1` : "0.012 0.01"} strokeDashoffset={draw < 1 ? 0 : -t * 0.0015} opacity={(1 - s) * ghost} />}
          {s > 0 && <g opacity={Math.min(1, s * 1.6)} transform={`translate(${x} ${cy}) scale(${pop}) translate(${-x} ${-cy})`}>{p.solid}</g>}
        </g>
      );
    })}
  </g>
);
const cartHandle = (x: number, g: number, sc: number): V => [x - 200 * sc, g - 160 * sc];

// ---------------------------------------------------------------- the street
const Street: React.FC<{ g: number; off?: number; lamp?: number }> = ({ g, off = 0, lamp = 960 }) => {
  const k = Math.floor(off / 170), o = off - k * 170;
  return (
    <g>
      {Array.from({ length: 9 }, (_, i) => { const idx = i + k, h = 470 - (((idx % 3) + 3) % 3) * 40, x = -170 + i * 170 - o;
        return <g key={i}><rect x={x} y={g - h} width={150} height={h} fill="#141419" stroke="#1e1e24" strokeWidth={2} />
          {[0, 1, 2].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={x + 26 + c * 66} y={g - h + 40 + r * 90} width={30} height={40} fill={rnd(idx * 7 + r * 3 + c) > 0.82 ? "#3a3426" : "#24242c"} />))}</g>; })}
      {lamp > -200 && <g><line x1={lamp} y1={g} x2={lamp} y2={g - 400} stroke="#3a3a42" strokeWidth={8} /><path d={`M${lamp} ${g - 400} q-20 0 -36 14`} fill="none" stroke="#3a3a42" strokeWidth={8} /><Glow at={[lamp - 40, g - 380]} r={180} color="#fff4d8" a={0.22} /></g>}
      <rect x={0} y={g} width={1080} height={1920 - g} fill="#16161a" /><rect x={0} y={g - 2} width={1080} height={5} fill="#5a5a62" />
      {Array.from({ length: 10 }, (_, i) => { const x = ((i * 130 - off) % 1300 + 1300) % 1300 - 100; return <line key={i} x1={x} y1={g + 4} x2={x - 40} y2={g + 60} stroke="#232328" strokeWidth={3} />; })}
      <rect x={0} y={g + 60} width={1080} height={8} fill="#2a2a30" />
    </g>
  );
};
const Chair: React.FC<{ x: number; face: 1 | -1 }> = ({ x, face }) => {
  const sy = G - 92 * S, cx = x + face * 18, back = x - face * 30;
  return (
    <g>
      <line x1={cx - 28} y1={sy + 8} x2={cx - 32} y2={G} stroke="#3a3a42" strokeWidth={6} /><line x1={cx + 28} y1={sy + 8} x2={cx + 32} y2={G} stroke="#3a3a42" strokeWidth={6} />
      <line x1={back} y1={sy + 4} x2={back - face * 8} y2={sy - 118} stroke="#4a4a52" strokeWidth={8} strokeLinecap="round" />
      <rect x={cx - 38} y={sy} width={76} height={10} rx={3} fill="#4a4a52" stroke="#000" strokeWidth={2} />
    </g>
  );
};

// ================================================================ thought bubbles: an idea still in someone's head
type Idea = "cart";
const IDEA_D: Record<Idea, string> = {
  cart: "M-42 0 h78 v30 h-78 Z M-42 8 l-18 -9 M-39 0 V-38 M33 0 V-38 M-48 -38 h90 l-6 12 h-78 Z M-30 34 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M12 34 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0",
};
const CLOUD = "M-90 10 a35 35 0 0 1 20 -55 a45 45 0 0 1 70 -20 a45 45 0 0 1 70 15 a35 35 0 0 1 15 60 a35 35 0 0 1 -45 40 a50 50 0 0 1 -75 5 a40 40 0 0 1 -55 -45 Z";
const bubbleC = (head: V, s: number, side: number): V => [head[0] + side * 46 * s, head[1] - 150 * s];
/** a thought bubble over a head; `pop` 0..1 bursts it; `dim` fades the idea inside; `glow` flashes it gold */
const Bubble: React.FC<{ head: V; kind?: Idea; s?: number; op?: number; pop?: number; side?: number; dim?: number; glow?: number; hideIdea?: boolean; t: number }> = ({ head, kind, s = 1, op = 1, pop = 0, side = 1, dim = 1, glow = 0, hideIdea, t }) => {
  if (op <= 0.001 || pop >= 1) return null;
  const c = bubbleC(head, s, side), k = s * (1 + 0.35 * ease.out(pop) + 0.12 * glow), a = op * (1 - ease.in(pop));
  const ink = glow > 0 ? GOLD : W;
  return (
    <g opacity={a}>
      {pop === 0 && [[0.25, 7], [0.55, 11]].map(([u, r], i) => <circle key={i} cx={lerp(head[0] + side * 10 * s, c[0] - side * 34 * s, u)} cy={lerp(head[1] - 46 * s, c[1] + 58 * s, u)} r={r * s} fill="#0b0b0e" stroke={W} strokeWidth={2.5} />)}
      {glow > 0 && <Glow at={c} r={170 * s} color={GOLD} a={0.5 * glow} />}
      <g transform={`translate(${c[0]} ${c[1]}) scale(${k})`}>
        <path d={CLOUD} fill="#0b0b0e" stroke={ink} strokeWidth={3 / k} />
        {kind && !hideIdea && <path d={IDEA_D[kind]} transform={`translate(0 -6) scale(0.72)`} fill="none" stroke={ink} strokeWidth={3.4 / (k * 0.72)} strokeDasharray={`${7 / (k * 0.72)} ${6 / (k * 0.72)}`} strokeDashoffset={-t * 0.6} strokeLinecap="round" strokeLinejoin="round" opacity={dim} />}
      </g>
      {pop > 0 && Array.from({ length: 10 }, (_, i) => { const an = (i / 10) * Math.PI * 2, r0 = 70 * s + 60 * s * pop, r1 = r0 + 26 * s; return <line key={i} x1={c[0] + Math.cos(an) * r0} y1={c[1] + Math.sin(an) * r0 * 0.7} x2={c[0] + Math.cos(an) * r1} y2={c[1] + Math.sin(an) * r1 * 0.7} stroke={W} strokeWidth={3} strokeDasharray="6 5" />; })}
    </g>
  );
};
const popOf = (t: number, at: number) => clamp((t - at) / 10);

// ================================================================ S1: two ways in one scene
const T1 = { W0: 6, W1: 34, Z0: 36, Z1: 66, FOLD: 44, BUB: 54, STAND: 70, FLY0: 80, FLY1: 100, GRAB: 100, P: [106, 116, 126, 136], R0: 148, R1: 174, C0: 144, BUY: 178, Q0: 184 };
const TX = 240, TY = G - 128, AX = TX - 150, BX = TX + 150, CXC = 640, CSC = 0.85, BSV = 850, QX = 960, BS = 0.8;
const slot = (i: number) => ({ x: QX + i * 20, y: G - i * 30, s: S * Math.pow(0.92, i) });

/** the opening insert: the table from above, two hands writing the same words on two napkins */
const Insert: React.FC<{ t: number; written: number }> = ({ t, written }) => {
  const rows: { y: number; from: number }[] = [{ y: 820, from: -1 }, { y: 1240, from: 1 }];
  return (
    <g>
      <rect x={0} y={560} width={1080} height={940} fill="url(#if-table)" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M0 ${600 + i * 104} q540 ${(rnd(i) - 0.5) * 30} 1080 0`} stroke="#000" strokeWidth={2} opacity={0.18} fill="none" />)}
      <ellipse cx={540} cy={1500} rx={760} ry={60} fill="#000" opacity={0.5} />
      {rows.map(({ y, from }, i) => {
        const wig = t > T1.W0 && t < T1.W1 ? Math.sin(t * 1.3 + i) * 10 : 0;
        const tip: V = [540 - 190 + 380 * written + wig, y + 30];
        const hand: V = [tip[0] + 34, tip[1] + 74], root: V = [from < 0 ? -80 : 1160, y + 330];
        return (
          <g key={y}>
            <Napkin x={540} y={y} s={4.4} written={written} skew={0} rot={from * 1.5} />
            <line x1={root[0]} y1={root[1]} x2={hand[0]} y2={hand[1]} stroke="#000" strokeWidth={62} strokeLinecap="round" />
            <line x1={root[0]} y1={root[1]} x2={hand[0]} y2={hand[1]} stroke={i === 0 ? "#d4d4d8" : "#f7f7f5"} strokeWidth={54} strokeLinecap="round" />
            <line x1={hand[0]} y1={hand[1]} x2={tip[0]} y2={tip[1]} stroke="#000" strokeWidth={14} strokeLinecap="round" />
            <line x1={hand[0]} y1={hand[1]} x2={tip[0]} y2={tip[1]} stroke="#3a3a42" strokeWidth={8} strokeLinecap="round" />
            <circle cx={hand[0]} cy={hand[1]} r={34} fill={i === 0 ? "#d4d4d8" : "#f7f7f5"} stroke="#000" strokeWidth={4} />
          </g>
        );
      })}
    </g>
  );
};

const Scene1: React.FC<{ t: number; titles?: boolean }> = ({ t, titles = true }) => {
  const written = ease.inOut(clamp((t - T1.W0) / (T1.W1 - T1.W0)));
  const e = ease.inOut(clamp((t - T1.Z0) / (T1.Z1 - T1.Z0)));
  const z = lerp(2.2, 1, e), focus: V = [lerp(TX, 540, e), lerp(TY - 60, 1150, e)];
  const insert = 1 - clamp((t - 30) / 8);
  const nA: V = [TX - 56, TY - 2], nB: V = [TX + 56, TY - 2];
  const wig = t > T1.W0 && t < T1.W1 ? Math.sin(t * 1.3) * 5 : 0;
  const penX = (n: V) => n[0] - 40 + 76 * written + wig;
  const sitW: Pose = { ...POSES.sit(92), lean: 26, head: 36, hN: [0, 0], hF: [0, 0], elbow: 1 };
  // ---- A: writes, folds the napkin into his wallet, leans back with his arms crossed; the idea stays in his head
  const writeA = reach(sitW, AX, G, [penX(nA), nA[1] - 4], [nA[0] - 44, nA[1] + 8], false, S);
  const foldA = reach(sitW, AX, G, [nA[0], nA[1] - 4], [nA[0] - 30, nA[1] + 4], false, S);
  const pocket: Pose = { ...POSES.sit(92), lean: -4, head: 10, hN: [18, 96], hF: [-10, 96], elbow: 1 };
  const crossed: Pose = { ...POSES.sit(92), lean: -12, head: 4, hN: [34, 46], hF: [44, 38], elbow: -1 };
  let poseA = writeA;
  if (t >= T1.FOLD - 6 && t < T1.FOLD + 6) poseA = mix(writeA, foldA, (t - T1.FOLD + 6) / 6);
  else if (t >= T1.FOLD + 6 && t < T1.FOLD + 16) poseA = mix(foldA, pocket, (t - T1.FOLD - 6) / 8);
  else if (t >= T1.FOLD + 16) poseA = mix(pocket, crossed, (t - T1.FOLD - 16) / 12);
  const jA = J(AX, G, poseA, false, S);
  const fold = ease.inOut(clamp((t - T1.FOLD) / 6)), napAOff = clamp((t - T1.FOLD - 6) / 10);
  // ---- B: writes, stands, his idea flies out of his head onto the street, he takes the handle, it turns real; he serves
  const writeB = reach(sitW, BX, G, [penX(nB), nB[1] - 4], [nB[0] + 44, nB[1] + 8], true, S);
  const roll = ease.inOut(clamp((t - T1.P[0]) / 40)), cartX = CXC - 30 + 30 * roll, hd = cartHandle(cartX, G, CSC);
  let bx = BX, flipB = true, poseB = writeB;
  const look: Pose = { ...STAND, head: -12 };
  if (t >= T1.STAND && t < T1.STAND + 9) poseB = mix(writeB, STAND, (t - T1.STAND) / 9);
  else if (t >= T1.STAND + 9 && t < T1.R0) {
    flipB = false; bx = BX + 30 * roll;
    const legs = walk((30 * roll) / (2 * STRIDE * S), 0.5);
    const push = reach({ ...legs, lean: 22, head: -6, hN: [0, 0], hF: [0, 0], elbow: 1 }, bx, G, [hd[0] + 4, hd[1]], [hd[0] - 10, hd[1] + 8], false, S);
    poseB = t < T1.GRAB ? look : t < T1.GRAB + 8 ? mix(look, push, (t - T1.GRAB) / 8) : push;
  } else if (t >= T1.R0 && t < T1.R1) {
    flipB = false; const u = ease.inOut((t - T1.R0) / (T1.R1 - T1.R0)); bx = lerp(BX + 30, BSV, u); poseB = walk((bx - BX - 30) / (2 * STRIDE * S));
  } else if (t >= T1.R1) {
    flipB = false; bx = BSV;
    const out = clamp((t - (T1.BUY - 8)) / 8) - clamp((t - (T1.BUY + 8)) / 8), cyc = t > T1.BUY + 20 ? Math.max(0, Math.sin((t - T1.BUY) * 0.16)) : 0;
    const tgt = lerpV([BSV + 40, G - 170], [QX - 34, G - 196], Math.max(out, cyc * 0.8));
    poseB = reach({ ...STAND, lean: 6, head: 4, hN: [0, 0], hF: [0, 0], elbow: 1 }, bx, G, tgt, [BSV + 30, G - 140], false, S);
  }
  const jB = J(bx, G, poseB, flipB, S);
  const solid = T1.P.map((a) => ease.out(clamp((t - a) / 10)));
  // the flight of the idea: from B's bubble to full size on the street
  const fly = ease.inOut(clamp((t - T1.FLY0) / (T1.FLY1 - T1.FLY0)));
  const bubB = bubbleC(jB.head, BS, -1);
  const flyC = lerpV(bubB, [CXC - 30 - 20 * CSC, G - 145 * CSC], fly), flyK = lerp(0.2 * BS, CSC, fly);
  const bubIn = ap(t, T1.BUB, 8);
  // ---- customers
  const c0x = lerp(1220, QX, ease.out(clamp((t - T1.C0) / 24)));
  const c0walk = t < T1.C0 + 24;
  const c0reach = clamp((t - (T1.BUY - 6)) / 6) - clamp((t - (T1.BUY + 12)) / 10);
  const c0Pose = c0walk ? walk((1220 - c0x) / (2 * STRIDE * S)) : reach({ ...STAND, lean: 4, hN: [0, 0], hF: [0, 0], elbow: 1 }, QX, G, lerpV([QX - 50, G - 120], [QX - 40, G - 196], c0reach), [QX - 20, G - 120], true, S);
  const c0J = J(c0x, G, c0Pose, true, S);
  const cupAt: V | null = t < T1.R1 ? null : t < T1.BUY + 2 ? [jB.wN[0], jB.wN[1] + 6] : null;
  const sold = t >= T1.BUY + 2;
  const customers = !sold ? 0 : 1 + Math.floor(37 * ease.inOut(clamp((t - T1.Q0) / 40)));
  const lab = ap(t, T1.BUB + 4, 8);
  const bubA = bubbleC(jA.head, BS, 1);
  return (
    <g>
      <g transform={`translate(540 1150) scale(${z}) translate(${-focus[0]} ${-focus[1]})`}>
        <Street g={G} lamp={-999} />
        {Array.from({ length: 9 }, (_, k) => 9 - k).map((i) => {
          const a = T1.Q0 + (i - 1) * 5; if (t < a) return null;
          const sl = slot(i), u = ease.out(clamp((t - a) / 14)), x = lerp(sl.x + 240, sl.x, u);
          return <Hero key={i} x={x} y={sl.y} s={sl.s} look={i > 4 ? LOOK_FAR : BOLD_GREY} flip shadow={0.2} pose={u < 1 ? walk((240 * u) / (2 * STRIDE * sl.s)) : POSES.idle(t + i * 17)} />;
        })}
        <Chair x={AX} face={1} /><Chair x={BX} face={-1} />
        <line x1={TX} y1={TY + 10} x2={TX} y2={G} stroke="#3a3a42" strokeWidth={10} /><ellipse cx={TX} cy={G - 2} rx={46} ry={8} fill="#2a2a30" />
        <ellipse cx={TX} cy={TY} rx={128} ry={30} fill="url(#if-table)" stroke="#000" strokeWidth={3} />
        {[TX - 104, TX + 104].map((cx, i) => <g key={cx}><path d={`M${cx - 10} ${TY - 26} L${cx + 10} ${TY - 26} L${cx + 7} ${TY - 6} L${cx - 7} ${TY - 6} Z`} fill="#e8e8ec" stroke="#000" strokeWidth={2} />
          <path d={`M${cx} ${TY - 32} q-5 -9 0 -16 q5 -7 0 -14`} fill="none" stroke="#fff" strokeWidth={2} opacity={0.3 + 0.15 * Math.sin(t * 0.2 + i)} /></g>)}
        {t < T1.FOLD + 16 && <Napkin x={lerp(nA[0], jA.wN[0], napAOff)} y={lerp(nA[1], jA.wN[1], napAOff)} written={written} sx={1 - 0.5 * fold - 0.3 * napAOff} sy={1 - 0.55 * fold} />}
        {t < T1.STAND + 4 && <Napkin x={nB[0]} y={nB[1]} written={written} />}
        {t >= T1.FLY0 && t < T1.FLY1 && <g transform={`translate(${flyC[0]} ${flyC[1]}) scale(${flyK}) translate(${-(CXC - 30 - 20)} ${-(G - 145)})`}><Cart x={CXC - 30} g={G} sc={1} solid={[0, 0, 0, 0]} t={t} /></g>}
        {t >= T1.FLY1 && <Cart x={cartX} g={G} sc={CSC} solid={solid} t={t} />}
        {sold && <Glow at={[cartX + 120, G - 170]} r={260} color={GOLD} a={0.28} />}
        <Hero x={AX} y={G} s={S} look={LOOK_A} pose={poseA} />
        {t < T1.W1 + 4 && <line x1={jA.wN[0]} y1={jA.wN[1]} x2={jA.wN[0] + 7} y2={jA.wN[1] - 18} stroke="#2a2a30" strokeWidth={3.5} strokeLinecap="round" />}
        {t > T1.C0 && <Hero x={c0x} y={G} s={S} look={BOLD_GREY} flip pose={c0Pose} shadow={0.25} />}
        {sold && <Cup p={[c0J.wN[0], c0J.wN[1] + 6]} s={0.8} />}
        <Hero x={bx} y={G} s={S} look={BOLD} flip={flipB} pose={poseB} />
        {t < T1.W1 + 4 && <line x1={jB.wN[0]} y1={jB.wN[1]} x2={jB.wN[0] - 7} y2={jB.wN[1] - 18} stroke="#2a2a30" strokeWidth={3.5} strokeLinecap="round" />}
        {cupAt && <Cup p={cupAt} s={0.8} />}
        {/* the two bubbles: A keeps his; B's empties as the idea flies out */}
        <Bubble head={jA.head} kind="cart" s={BS} op={bubIn} t={t} />
        <Bubble head={jB.head} kind="cart" s={BS} side={-1} op={bubIn * (1 - clamp((t - T1.FLY1) / 8))} hideIdea={t >= T1.FLY0} t={t} />
        {lab > 0 && <g><Tag x={bubA[0]} y={bubA[1] - 76} s="WAITS" op={lab} size={38} />
          <Tag x={t < T1.FLY1 ? bubB[0] : jB.head[0]} y={t < T1.FLY1 ? bubB[1] - 76 : jB.head[1] - 60} s="STARTS" op={lab} c={W} size={38} /></g>}
      </g>
      {insert > 0 && <g opacity={insert}><rect x={0} y={0} width={1080} height={1920} fill="#000" /><Insert t={t} written={written} /></g>}
      {titles && <>
        <Txt t={t} at={0} y={330}>Same idea.</Txt>
        <Txt t={t} at={16} y={410} c={GOLD}>Who builds it?</Txt>
        {t > T1.Z1 && <g opacity={ap(t, T1.Z1, 8)}><text x={540} y={520} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={54} fill={sold ? GOLD : W}><tspan fontSize={32} fill={DIM}>CUSTOMERS  </tspan>{customers}</text></g>}
      </>}
    </g>
  );
};

// ================================================================ S2: an idea is ice: one man carves his block now, the other waits in the sun
const ICE_ROUGH = "M-85 0 V-60 L-70 -92 L-22 -96 L8 -82 L18 -150 L4 -198 L44 -210 L62 -186 L46 -150 L52 -92 L80 -62 L85 0 Z";
const ICE_SWAN = "M-80 0 L-80 -14 Q-84 -66 -36 -78 Q-4 -84 18 -66 Q34 -110 14 -150 Q2 -190 34 -200 Q58 -204 58 -184 L76 -176 L54 -170 Q40 -160 46 -120 Q54 -80 80 -50 Q90 -20 80 -14 L80 0 Z";
const BENCH = G - 170;
const IceLabel: React.FC<{ x: number; y: number; op: number }> = ({ x, y, op }) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={40} letterSpacing={3} fill="#5f7d90" opacity={op}>IDEA</text>
);
const Scene2: React.FC<{ t: number }> = ({ t }) => {
  const melt = ease.inOut(clamp((t - 12) / 135));
  const stage = clamp((t - 16) / 118);
  const hits = Array.from({ length: 10 }, (_, i) => 18 + i * 12);
  const lx = 380, rx = 650, ax = 190, bx = 880;
  // the sun crosses the sky: 1 PM → 5 PM
  const su = clamp((t - 6) / 150), sun: V = [lerp(930, 160, su), lerp(680, 900, su) - Math.sin(su * Math.PI) * 50];
  const hour = 1 + Math.floor(su * 4.0001);
  // WAITS on a stool: arms crossed, now and then he checks his watch
  const wk = Math.pow(Math.max(0, Math.sin(t * 0.07 - 1)), 6);
  const crossed: Pose = { ...POSES.sit(92), lean: -10, head: 6, hN: [34, 46], hF: [44, 38], elbow: -1 };
  const watch: Pose = { ...POSES.sit(92), lean: -2, head: 30, hN: [44, 30], hF: [56, 4], elbow: -1 };
  const poseA = mixPose(crossed, watch, wk);
  const jA = J(ax, G, poseA, false, S);
  // STARTS: chisel in the far hand on the block, the mallet in the near hand swings down on it
  const ph = t < 18 ? 0.5 : t > hits[hits.length - 1] ? 0.5 : ((t - 18) % 12) / 12;
  const lift = Math.sin(ph * Math.PI);
  const chisel: V = [rx + 112, BENCH - 112], tip: V = [rx + 80, BENCH - 110];
  const near = lerpV([chisel[0] + 18, chisel[1] - 6], [chisel[0] + 66, chisel[1] - 120], lift);
  const poseB = reach({ ...STAND, lean: 16, head: 18, hN: [0, 0], hF: [0, 0], elbow: 1, fN: [30, 0], fF: [-36, 0] }, bx, G, near, chisel, true, S);
  const jB = J(bx, G, poseB, true, S);
  const sw = (a: number, b: number) => clamp((stage - a) / (b - a));
  const done = ap(t, 140, 10);
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#08080a" />
      <Rays f={t} at={sun} n={14} len={260} a={0.35} color="#ffd98a" width={5} /><circle cx={sun[0]} cy={sun[1]} r={58} fill="#ffd98a" /><circle cx={sun[0]} cy={sun[1]} r={44} fill="#fff1c8" /><Glow at={sun} r={420} color="#ffcf6a" a={0.4} />
      <rect x={0} y={G} width={1080} height={1920 - G} fill="#16161a" /><rect x={0} y={G - 2} width={1080} height={5} fill="#5a5a62" />
      <text x={540} y={530} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={54} fill={DIM}>{hour}:00 PM</text>
      <g transform="translate(540 1150) scale(1.15) translate(-560 -1150)">
      {/* the workbench */}
      <rect x={250} y={BENCH} width={560} height={22} fill="#4a4a52" stroke="#000" strokeWidth={3} />
      {[270, 790].map((x) => <rect key={x} x={x - 8} y={BENCH + 22} width={16} height={G - BENCH - 22} fill="#3a3a42" />)}
      {/* the waiting block melts: it sinks, rounds off, the puddle spreads and drips off the end of the bench */}
      {(() => { const h = 210 * (1 - 0.9 * melt), w = 170 * (1 + 0.15 * melt), r = 6 + 50 * melt, pw = 90 + 160 * melt;
        return <g>
          <ellipse cx={lx} cy={BENCH + 1} rx={Math.min(pw, lx - 250 + 4)} ry={3 + 7 * melt} fill="#a9c3d3" opacity={0.6} />
          <rect x={lx - w / 2} y={BENCH - h} width={w} height={h} rx={Math.min(r, h / 2)} fill="url(#if-ice)" stroke="#cfe2ee" strokeWidth={3} opacity={1 - 0.6 * clamp((melt - 0.85) / 0.15)} />
          <path d={`M${lx - w / 2 + 14} ${BENCH - h + 16} v${Math.max(0, h - 40)}`} stroke="#ffffff" strokeWidth={6} opacity={0.5 * (1 - melt)} strokeLinecap="round" />
          <IceLabel x={lx} y={BENCH - h / 2 + 14 * (1 - melt)} op={1 - clamp(melt * 1.6)} />
          {melt > 0.45 && Array.from({ length: 3 }, (_, i) => { const k = ((t + i * 9) % 26) / 26; return <circle key={i} cx={252} cy={lerp(BENCH + 6, G - 4, k * k)} r={4} fill="#a9c3d3" opacity={0.8} />; })}
          {melt > 0.45 && <ellipse cx={240} cy={G + 2} rx={20 + 70 * clamp((melt - 0.45) / 0.55)} ry={5} fill="#a9c3d3" opacity={0.5} />}
        </g>; })()}
      {/* the carved block: block → rough → swan */}
      <g transform={`translate(${rx} ${BENCH})`}>
        {sw(0, 0.4) < 1 && <rect x={-85} y={-210} width={170} height={210} rx={6} fill="url(#if-ice)" stroke="#cfe2ee" strokeWidth={3} opacity={1 - sw(0.3, 0.4)} />}
        {stage > 0.3 && stage < 0.8 && <path d={ICE_ROUGH} fill="url(#if-ice)" stroke="#cfe2ee" strokeWidth={3} opacity={sw(0.3, 0.4) * (1 - sw(0.7, 0.8))} />}
        {stage > 0.7 && <g opacity={sw(0.7, 0.8)}><path d={ICE_SWAN} fill="url(#if-ice)" stroke="#e6f2f8" strokeWidth={3} /><path d="M-56 -48 Q-14 -70 34 -40" fill="none" stroke="#ffffff" strokeWidth={4} opacity={0.6} /><circle cx={44} cy={-188} r={4} fill="#5f7d90" /></g>}
        <IceLabel x={0} y={-90} op={1 - sw(0.25, 0.35)} />
      </g>
      {done > 0 && <><Glow at={[rx, BENCH - 110]} r={240} color={GOLD} a={0.3 * done} /><Sparkle f={t} at={[rx + 40, BENCH - 190]} s={1.4} color={GOLD} /></>}
      {hits.map((h) => t >= h && t < h + 18 && <Shards key={h} f={t} f0={h} at={tip} n={7} seed={h} />)}
      <Chair x={ax} face={1} />
      <Hero x={ax} y={G} s={S} look={LOOK_A} pose={poseA} />
      <Hero x={bx} y={G} s={S} look={BOLD} flip pose={poseB} />
      <line x1={jB.wF[0]} y1={jB.wF[1]} x2={tip[0]} y2={tip[1]} stroke="#c4c6cc" strokeWidth={7} strokeLinecap="round" />
      {(() => { const dx = jB.wN[0] - jB.sh[0], dy = jB.wN[1] - jB.sh[1], L = Math.hypot(dx, dy) || 1, e: V = [jB.wN[0] - (dx / L) * 6 - (dy / L) * 0, jB.wN[1]], hd: V = [jB.wN[0] - 34, jB.wN[1] + 10];
        return <g><line x1={e[0]} y1={e[1]} x2={hd[0]} y2={hd[1]} stroke="#8a6a3a" strokeWidth={7} strokeLinecap="round" /><rect x={hd[0] - 16} y={hd[1] - 14} width={30} height={28} rx={4} fill="#6a6a72" stroke="#000" strokeWidth={2} transform={`rotate(-20 ${hd[0]} ${hd[1]})`} /></g>; })()}
      <Tag x={jA.head[0]} y={jA.head[1] - 60} s="WAITS" size={34} />
      <Tag x={jB.head[0]} y={jB.head[1] - 60} s="STARTS" c={W} size={34} />
      </g>
      <Txt t={t} at={0} y={330}>An idea is ice.</Txt>
      <Txt t={t} at={96} y={410} c={GOLD}>Shape it before it melts.</Txt>
    </g>
  );
};

// ================================================================ S3: the wave: one paddles out and rides it, the other waits for a perfect one
const SL = 1250;
/** a peeling wave travelling left: a long back slope, a crest, a small curling lip, then an open concave face down to the toe */
const waveD = (cx: number, h: number) => `M${cx + 1.6 * h} ${SL} Q${cx + 0.7 * h} ${SL} ${cx + 0.05 * h} ${SL - h} C${cx - 0.12 * h} ${SL - 1.04 * h} ${cx - 0.3 * h} ${SL - 0.95 * h} ${cx - 0.28 * h} ${SL - 0.8 * h} Q${cx - 0.2 * h} ${SL - 0.83 * h} ${cx - 0.16 * h} ${SL - 0.72 * h} Q${cx - 0.3 * h} ${SL - 0.1 * h} ${cx - 1.1 * h} ${SL} Z`;
const lipD = (cx: number, h: number) => `M${cx + 0.05 * h} ${SL - h} C${cx - 0.12 * h} ${SL - 1.04 * h} ${cx - 0.3 * h} ${SL - 0.95 * h} ${cx - 0.28 * h} ${SL - 0.8 * h}`;
const Board: React.FC<{ c: V; rot: number; len?: number }> = ({ c, rot, len = 170 }) => (
  <g transform={`translate(${c[0]} ${c[1]}) rotate(${rot})`}>
    <path d={`M${-len / 2} 0 Q${-len / 2} -9 ${-len / 2 + 30} -9 L${len / 2 - 20} -9 Q${len / 2 + 6} -6 ${len / 2 + 6} 0 Q${len / 2 + 6} 6 ${len / 2 - 20} 9 L${-len / 2 + 30} 9 Q${-len / 2} 9 ${-len / 2} 0 Z`} fill="#e8e8ec" stroke="#000" strokeWidth={3} />
    <line x1={-len / 2 + 14} y1={0} x2={len / 2 - 6} y2={0} stroke="#8a8a92" strokeWidth={2} />
  </g>
);
const qb = (a: V, c: V, b: V, u: number): V => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]];
const beachY = (x: number) => (x < 240 ? SL - 40 + ((x + 300) / 540) * 14 : SL - 26 + (Math.min(x, 420) - 240) / 180 * 27);
const W3 = { RUN1: 18, DIVE: 24, OUT: 56, TURN: 64, LIFT: 80, UP: 88, RIDE1: 128, KICK: 142, FLAT: 146 };
const cxAt = (k: number) => lerp(1760, 640, clamp((k - 8) / 140));
const hAt = (k: number) => 420 * ease.inOut(clamp((k - 8) / 52)) * (1 - ease.in(clamp((k - 134) / 18)));
/** a point on the open face of the wave at time k: p = 0 just under the lip, 1 at the toe */
const facePt = (k: number, p: number): V => { const c = cxAt(k), h = hAt(k); return qb([c - 0.16 * h, SL - 0.72 * h], [c - 0.3 * h, SL - 0.1 * h], [c - 1.1 * h, SL], p); };
const rideP = (k: number) => track(k, [{ f: W3.LIFT, v: 0.62 }, { f: W3.UP, v: 0.46 }, { f: 98, v: 0.74 }, { f: 108, v: 0.26 }, { f: 118, v: 0.7 }, { f: W3.RIDE1, v: 0.3 }]);
const ridePos = (k: number): V => facePt(k, rideP(k));
const SURF: Pose = { hip: [0, -130], lean: 6, head: -6, hN: [112, 34], hF: [-112, 6], fN: [64, 0], fF: [-64, 0], elbow: 1 };
const PUSHUP: Pose = { hip: [0, -46], lean: -72, head: -6, hN: [-24, 64], hF: [-12, 64], fN: [150, -8], fF: [140, -8], elbow: 1 };
const CROUCH: Pose = { hip: [0, -92], lean: 32, head: -10, hN: [44, 40], hF: [22, 52], fN: [42, 0], fF: [-50, 0], elbow: 1 };
const SITBOARD = (f: number): Pose => ({ hip: [0, -14], lean: -6, head: -16, hN: [26 + Math.sin(f * 0.4) * 8, -124], hF: [-30, 60], fN: [70, 60], fF: [52, 66], elbow: -1 });
const Scene3: React.FC<{ t: number }> = ({ t }) => {
  const cx = cxAt(t), h = hAt(t);
  const brk = clamp((t - 134) / 40);
  const paddle = (k: number): Pose => ({ ...POSES.lie(), hN: [-10 + 44 * Math.sin(k), 58], hF: [-10 - 44 * Math.sin(k), 58] });
  // ---- STARTS: runs in with his board, dives on it, paddles out, turns, the wave lifts him, pops up, rides, kicks out
  let sx = 260, sy = beachY(260), flip = false, pose: Pose = STAND, brot = 0, bc: V = [0, 0], rot = 0, carry = false;
  if (t < W3.RUN1) { const u = t / W3.RUN1; sx = lerp(260, 430, u); sy = beachY(sx); pose = run(t * 0.09); carry = true; }
  else if (t < W3.DIVE) { const u = (t - W3.RUN1) / (W3.DIVE - W3.RUN1); sx = lerp(430, 480, u); sy = lerp(beachY(430), SL - 8, u); pose = mixPose(run(W3.RUN1 * 0.09), POSES.lie(), ease.out(u)); flip = true; }
  else if (t < W3.OUT) { const u = (t - W3.DIVE) / (W3.OUT - W3.DIVE); sx = lerp(480, 900, ease.inOut(u)); sy = SL - 8 + Math.sin(t * 0.3) * 2; pose = paddle(t * 0.5); flip = true; }
  else if (t < W3.TURN) { sx = 900; sy = SL - 8; pose = paddle(t * 0.3); flip = (t - W3.OUT) < 4; }
  else if (t < W3.LIFT) { const u = ease.inOut((t - W3.TURN) / (W3.LIFT - W3.TURN)); const f = facePt(t, 0.62); sx = lerp(900 - 2 * (t - W3.TURN), f[0], u); sy = lerp(SL - 8, f[1], u); pose = paddle(t * 0.7); }
  else if (t < W3.UP) { const u = (t - W3.LIFT) / (W3.UP - W3.LIFT); [sx, sy] = ridePos(t); pose = u < 0.5 ? mixPose(POSES.lie(), PUSHUP, ease.inOut(u * 2)) : mixPose(CROUCH, SURF, ease.inOut(u * 2 - 1)); flip = u >= 0.5; }
  else if (t < W3.RIDE1) { [sx, sy] = ridePos(t); flip = true; const nx = ridePos(t + 1), px = ridePos(t - 1); const turn = (nx[1] - 2 * sy + px[1]); pose = { ...SURF, lean: SURF.lean + clamp(turn * 6, -14, 14) }; }
  else if (t < W3.KICK) { const u = ease.inOut((t - W3.RIDE1) / (W3.KICK - W3.RIDE1)), a = ridePos(W3.RIDE1), h0 = hAt(W3.RIDE1); sx = lerp(a[0], a[0] + 220, u); sy = lerp(a[1], SL - 8, u) - Math.sin(u * Math.PI) * 0.32 * h0; pose = mixPose(SURF, CROUCH, u); flip = true; }
  else { const a = ridePos(W3.RIDE1); sx = a[0] + 220; sy = SL - 6 + Math.sin(t * 0.25) * 2; pose = t < W3.FLAT ? mixPose(CROUCH, SITBOARD(t), (t - W3.KICK) / 4) : SITBOARD(t); flip = true; }
  // the board: under the body when paddling, along the direction of travel when riding
  const riding = t >= W3.LIFT && t < W3.KICK + 2;
  if (carry) { bc = [sx + 14, sy - 120]; brot = -8; }
  else if (riding) {
    const nx = t < W3.RIDE1 ? ridePos(t + 1) : [sx + 16, sy - 2] as V, px: V = [sx, sy];
    const vx = nx[0] - px[0], vy = nx[1] - px[1];
    brot = t < W3.UP ? -10 : clamp((-Math.atan2(vy, Math.abs(vx) + 1e-3) * 180) / Math.PI * 0.7, -22, 22);
    if (t >= W3.RIDE1) brot = lerp(18, 0, clamp((t - W3.RIDE1) / 14));
    bc = [sx, sy + 4];
    // feet on the board: the whole body turns with it (mirrored when facing left), the torso leans back to stay upright
    if (t >= W3.UP - 4) { rot = flip ? -brot : brot; pose = { ...pose, lean: pose.lean + brot }; }
  } else bc = [sx + (flip ? 24 : -24), sy + 4];
  // the wake: where the board has just been on the face
  const wake = t > W3.UP && t < W3.RIDE1 + 6 ? Array.from({ length: 12 }, (_, i) => { const k = t - i - 1; return k > W3.UP && k < W3.RIDE1 ? { p: ridePos(k), i } : null; }).filter(Boolean) as { p: V; i: number }[] : [];
  // ---- WAITS: sits on the sand watching; stands too late; walks down; the foam reaches his feet; head in his hands
  let wx = 140, wPose: Pose = POSES.hugKnees();
  if (t >= 96 && t < 108) wPose = mixPose(POSES.hugKnees(), STAND, ease.inOut((t - 96) / 12));
  else if (t >= 108 && t < 136) { const u = (t - 108) / 28; wx = lerp(140, 350, ease.inOut(u)); wPose = walk((wx - 140) / (2 * STRIDE * S)); }
  else if (t >= 136) { wx = 350; wPose = t < W3.FLAT ? { ...STAND, head: 10 } : mixPose({ ...STAND, head: 10 }, { ...POSES.headInHands(), head: 30 + Math.sin(t * 0.3) * 4 }, ease.out((t - W3.FLAT) / 10)); }
  const wy = beachY(wx);
  const jW = J(wx, wy, wPose, false, S), jS = J(sx, sy, pose, flip, S);
  const z = 0.72;
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#06070a" />
      <g transform={`translate(540 1150) scale(${z}) translate(-640 -1150)`}>
        <circle cx={1180} cy={SL} r={80} fill="#ffd98a" opacity={0.9} /><Glow at={[1180, SL - 10]} r={760} color={GOLD} a={0.22} />
        <rect x={-400} y={SL} width={2200} height={1200} fill="url(#if-sea)" />
        {Array.from({ length: 9 }, (_, i) => { const x = ((i * 260 + t * 1.6) % 2200) - 500; return <line key={i} x1={x} y1={SL + 26 + (i % 5) * 46} x2={x + 110} y2={SL + 26 + (i % 5) * 46} stroke="#4f6b7c" strokeWidth={3} opacity={0.45} />; })}
        {h > 4 && <g><path d={waveD(cx, h)} fill="url(#if-wave)" />
          {wake.map(({ p, i }) => <circle key={i} cx={p[0] + 30} cy={p[1] + 4} r={7 - i * 0.45} fill="#eef4f7" opacity={0.75 - i * 0.06} />)}
          <path d={lipD(cx, h)} fill="none" stroke="#f2f6f8" strokeWidth={11} strokeLinecap="round" opacity={0.92} />
          {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={cx - 0.28 * h + Math.sin(t * 0.5 + i) * 10 - i * 3} cy={SL - 0.8 * h + i * 9 + Math.cos(t * 0.4 + i) * 5} r={4 + (i % 3) * 2} fill="#f2f6f8" opacity={0.7} />)}</g>}
        {brk > 0 && brk < 1 && Array.from({ length: 14 }, (_, i) => <ellipse key={i} cx={lerp(560, 360, brk) + i * 30 - 120} cy={SL - 4 - (i % 3) * 6} rx={34 + 30 * brk} ry={11} fill="#f2f6f8" opacity={0.75 * (1 - brk)} />)}
        {/* the beach */}
        <path d={`M-400 ${SL - 42} L240 ${SL - 26} Q330 ${SL - 14} 420 ${SL + 1} L-400 ${SL + 1} Z`} fill="#5a5a60" />
        <path d={`M-400 ${SL - 42} L240 ${SL - 26} Q330 ${SL - 14} 420 ${SL + 1}`} fill="none" stroke="#7a7a80" strokeWidth={4} />
        <path d={`M300 ${SL - 2} Q380 ${SL - 6} 470 ${SL}`} fill="none" stroke="#e8eef2" strokeWidth={4} opacity={0.6} />
        <g transform={`translate(40 ${beachY(40) + 4}) rotate(-8)`}><path d="M-13 0 Q-15 -160 0 -182 Q15 -160 13 0 Z" fill="#e8e8ec" stroke="#000" strokeWidth={3} /></g>
        <Hero x={wx} y={wy} s={S} look={LOOK_A} pose={wPose} shadow={0.2} />
        {!carry && <Board c={bc} rot={riding && flip ? brot + 180 : brot} len={180} />}
        {riding && t > W3.UP && <Glow at={[sx, sy - 90]} r={210} color={GOLD} a={0.22} />}
        <Hero x={sx} y={sy} s={S} look={BOLD} flip={flip} pose={pose} rot={rot} shadow={0} />
        {t >= W3.KICK && <rect x={sx - 140} y={SL + 3} width={280} height={90} fill="#24404f" />}
        {carry && <Board c={bc} rot={brot} len={180} />}
        {t < W3.LIFT && t >= W3.DIVE && [0, 1].map((i) => { const k = (t * 0.5 + i * Math.PI) % (2 * Math.PI); return k < 1.4 ? <path key={i} d={`M${sx + (flip ? 40 : -40) + i * 10} ${SL + 2} q8 -14 16 0`} fill="none" stroke="#eef4f7" strokeWidth={3} opacity={0.8} /> : null; })}
        <Tag x={jW.head[0]} y={jW.head[1] - 66} s="WAITS" size={46} />
        <Tag x={jS.head[0]} y={jS.head[1] - 66} s="STARTS" c={W} size={46} />
      </g>
      <Txt t={t} at={0} y={330}>Waiting for the perfect wave?</Txt>
      <Txt t={t} at={W3.FLAT + 2} y={410}>It already came.</Txt>
    </g>
  );
};

// ================================================================ S4: dominoes: each knocks over one 1.5× bigger; the small push topples the giant
const DOM = (() => { const out: { x: number; h: number; w: number }[] = []; let x = 120; for (let i = 0; i < 8; i++) { const h = 36 * Math.pow(1.5, i), w = 0.42 * h; out.push({ x, h, w }); x += w * 1.3; } return out; })();
const DT = (() => { const out: { T: number; d: number }[] = []; let T = 48; for (const dm of DOM) { const d = 7 * Math.sqrt(dm.h / 30); out.push({ T, d }); T += 0.35 * d; } return out; })();
const LAND = DT[7].T + DT[7].d;
const PIPS: V[][] = [[[0.3, 0.2], [0.5, 0.33], [0.7, 0.46]], [[0.3, 0.62], [0.7, 0.62], [0.3, 0.86], [0.7, 0.86]]];
const Domino: React.FC<{ x: number; h: number; w: number; a: number; gold: number; label?: boolean }> = ({ x, h, w, a, gold, label }) => {
  const ink = gold > 0 ? GOLD : "#e8e8ec";
  return (
    <g transform={`rotate(${a} ${x + w} ${G})`}>
      <rect x={x} y={G - h} width={w} height={h} rx={w * 0.12} fill="#121214" stroke={ink} strokeWidth={Math.max(1.6, w * 0.035)} />
      <line x1={x + w * 0.14} y1={G - h / 2} x2={x + w * 0.86} y2={G - h / 2} stroke={ink} strokeWidth={Math.max(1.2, w * 0.03)} />
      {label
        ? <g><text x={x + w / 2} y={G - h * 0.74} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={54} fill={W}>YOUR</text><text x={x + w / 2} y={G - h * 0.62} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={54} fill={W}>IDEA</text>
            {PIPS[1].map((p, i) => <circle key={i} cx={x + w * p[0]} cy={G - h + h * p[1]} r={w * 0.07} fill="#e8e8ec" />)}</g>
        : PIPS.flat().map((p, i) => <circle key={i} cx={x + w * p[0]} cy={G - h + h * p[1]} r={w * 0.075} fill="#e8e8ec" />)}
    </g>
  );
};
const Scene4: React.FC<{ t: number }> = ({ t }) => {
  // camera: wide, push in on the smallest domino, the flick, then pull back with the chain
  const zin = ease.inOut(clamp((t - 26) / 18)), zout = ease.inOut(clamp((t - 52) / 48));
  const shake = t > LAND && t < LAND + 10 ? Math.sin(t * 3) * 10 * (1 - (t - LAND) / 10) : 0;
  const wide: V = [560, 1130], close: V = [150, G - 70], end: V = [600, 1110];
  const zfin = ease.inOut(clamp((t - (LAND - 22)) / 26));
  const z = lerp(lerp(lerp(1, 2.4, zin), 0.92, zout), 0.78, zfin);
  const focus = lerpV(lerpV(lerpV(wide, close, zin), end, zout), [930, 1110], zfin);
  const ang = DOM.map((_, i) => (i === 7 ? 90 : 56) * ease.in(clamp((t - DT[i].T) / DT[i].d)));
  // STARTS kneels at the smallest one and flicks it
  const d0 = DOM[0], flick = clamp((t - 44) / 4);
  const kx = 14;
  const poseS = reach({ ...POSES.kneel(), lean: 52, head: 34, hN: [0, 0], hF: [0, 0], elbow: 1 }, kx, G, [d0.x - 2 + 10 * flick, G - d0.h + 4], [kx + 50, G - 60], false, S);
  const jS = J(kx, G, poseS, false, S);
  // WAITS sits hugging his knees in front of the giant; the crash makes him jump up and look
  const wx = 860, wy = G + 60;
  const poseW = t < LAND ? POSES.hugKnees() : mixPose(POSES.hugKnees(), { ...STAND, head: -26, lean: -10, hN: [30, 40], hF: [20, 50] }, ease.out((t - LAND) / 8));
  const jW = J(wx, wy, poseW, true, 0.84);
  const big = DOM[7];
  return (
    <g>
      <g transform={`translate(${540 + shake} 1150) scale(${z}) translate(${-focus[0]} ${-focus[1]})`}>
        <rect x={-600} y={0} width={2400} height={1920} fill="#08080a" />
        <rect x={-600} y={G} width={2400} height={900} fill="#16161a" /><rect x={-600} y={G - 2} width={2400} height={5} fill="#5a5a62" />
        <Glow at={[big.x + big.w / 2, G - 300]} r={520} color="#ffffff" a={0.08} />
        {DOM.map((dm, i) => <Domino key={i} {...dm} a={ang[i]} gold={ang[i] > 2 ? 1 : 0} label={i === 7} />)}
        {t < 60 && <g><line x1={d0.x + d0.w / 2} y1={G + 14} x2={d0.x + d0.w / 2} y2={G + 34} stroke={GOLD} strokeWidth={3} /><text x={d0.x + d0.w / 2 + 10} y={G + 58} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={20} fill={GOLD}>WHAT YOU HAVE</text></g>}
        {t > LAND && <><Dust f={t} f0={LAND} at={[big.x + big.w + big.h * 0.6, G]} n={18} /><Glow at={[big.x + big.w + 200, G - 60]} r={360} color={GOLD} a={0.3 * (1 - clamp((t - LAND) / 40))} /></>}
        <Hero x={kx} y={G} s={S} look={BOLD} pose={poseS} />
        <Hero x={wx} y={wy} s={0.84} look={LOOK_A} flip pose={poseW} />
        <Tag x={jW.head[0]} y={jW.head[1] - 64} s="WAITS" size={36} op={1 - zin + zout} />
        <Tag x={jS.head[0] + 10} y={jS.head[1] - 60} s="STARTS" c={W} size={36 / Math.max(1, z * 0.7)} />
      </g>
      <Txt t={t} at={0} y={330}>Too big to start?</Txt>
      <Txt t={t} at={LAND + 6} y={410} c={GOLD}>Start with the small one.</Txt>
    </g>
  );
};

// ================================================================ the shop (S4, S5): local x, B serves from the hatch
const HATCH = { x0: 250, x1: 490 }, WIN = { x0: 550, x1: 890 };
const Shop: React.FC<{ g: number; serve: number; cup: boolean; tag?: number }> = ({ g, serve, cup, tag = 0 }) => {
  const id = React.useId().replace(/:/g, "");
  const hy0 = g - 330, hy1 = g - 165, wy0 = g - 330, wy1 = g - 60, bxx = 360;
  const bp = reach({ ...STAND, lean: 8, head: 6, hN: [0, 0], hF: [0, 0], elbow: 1 }, bxx, g, lerpV([430, g - 200], [530, g - 186], serve), [410, g - 175], false, S);
  const jb = J(bxx, g, bp, false, S);
  return (
    <g>
      <rect x={130} y={g - 860} width={780} height={300} fill="#141419" stroke="#1e1e24" strokeWidth={2} />
      {Array.from({ length: 10 }, (_, i) => <rect key={i} x={170 + (i % 5) * 150} y={g - 830 + Math.floor(i / 5) * 130} width={60} height={80} fill={rnd(i + 40) > 0.7 ? "#3a3426" : "#24242c"} />)}
      <rect x={HATCH.x0} y={hy0} width={HATCH.x1 - HATCH.x0} height={hy1 - hy0} fill="url(#if-warm)" />
      <rect x={WIN.x0} y={wy0} width={WIN.x1 - WIN.x0} height={wy1 - wy0} fill="url(#if-warm)" />
      {[0, 1, 2].map((i) => <g key={i} fill="#5a3c10"><circle cx={600 + i * 110} cy={g - 200} r={20} /><rect x={584 + i * 110} y={g - 180} width={32} height={70} rx={10} /><rect x={570 + i * 110 + 30} y={g - 130} width={60} height={8} /></g>)}
      {[620, 720, 820].map((x) => <g key={x}><line x1={x} y1={wy0} x2={x} y2={wy0 + 40} stroke="#5a3c10" strokeWidth={2} /><circle cx={x} cy={wy0 + 46} r={8} fill="#fff4d8" /></g>)}
      <clipPath id={id}><rect x={HATCH.x0} y={hy0} width={HATCH.x1 - HATCH.x0 + 200} height={hy1 - hy0 + 6} /></clipPath>
      <g clipPath={`url(#${id})`}><Hero x={bxx} y={g} s={S} look={BOLD} pose={bp} shadow={0} />{cup && <Cup p={[jb.wN[0], jb.wN[1] + 6]} s={0.8} />}</g>
      <path fillRule="evenodd" d={`M140 ${g - 560} H900 V${g} H140 Z M${HATCH.x0} ${hy0} H${HATCH.x1} V${hy1} H${HATCH.x0} Z M${WIN.x0} ${wy0} H${WIN.x1} V${wy1} H${WIN.x0} Z`} fill="#1d1d22" stroke="#000" strokeWidth={3} />
      <rect x={HATCH.x0 - 12} y={hy1} width={HATCH.x1 - HATCH.x0 + 40} height={14} fill="#4a4a52" stroke="#000" strokeWidth={2} />
      <line x1={(WIN.x0 + WIN.x1) / 2} y1={wy0} x2={(WIN.x0 + WIN.x1) / 2} y2={wy1} stroke="#1d1d22" strokeWidth={8} />
      <rect x={160} y={g - 492} width={720} height={96} rx={6} fill={PAPER} stroke="#000" strokeWidth={4} />
      <text x={460} y={g - 424} textAnchor="middle" fontFamily={HAND} fontWeight={800} fontSize={58} fill={INK}>COFFEE CART</text>
      <g transform={`translate(790 ${g - 452}) scale(3.4)`}><path d={SKETCH} fill="none" stroke={INK} strokeWidth={1} /></g>
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${160 + i * 80} ${g - 396} h80 v36 q-40 18 -80 0 Z`} fill={i % 2 ? "#3a3a42" : "#e8e8ec"} stroke="#000" strokeWidth={2} />)}
      <Glow at={[560, g - 200]} r={420} color={GOLD} a={0.32} />
      <rect x={0} y={g} width={1080} height={8} fill="#5a5a62" />
      {tag > 0 && <Tag x={370} y={g - 345} s="STARTS" c={W} size={34} op={tag} />}
    </g>
  );
};
const qslot = (i: number) => 590 + i * 88;

// ================================================================ S5: the waiter finds his idea built; he queues and pays for it; his bubble pops
const G5 = 1300, SA = 0.84, YA = G5 + 46;
const T5 = { STOP: 46, MATCH: 58, LIFT: 82, C: 125, D: 170, STEP: 172, PAY: 186, CUP: 196, POP: 204, END: 235 };
const Scene5: React.FC<{ t: number }> = ({ t }) => {
  const k5 = 0.92 * S;
  if (t < T5.C) {
    // ---- shots A + B: he walks in with his idea in his head, stops under the sign; the napkin comes out next to it
    const ax = t < T5.STOP ? lerp(1260, 800, t / T5.STOP) : 800;
    let pose: Pose = walk((1260 - ax) / (2 * STRIDE * SA));
    const up: Pose = { ...STAND, head: -22 };
    if (t >= T5.STOP) pose = mix(pose, up, (t - T5.STOP) / 8);
    const raise = reach({ ...STAND, lean: 2, head: -6, hN: [0, 0], hF: [0, 0], elbow: 1 }, ax, YA, [ax - 120, YA - 330 + Math.sin(t * 0.9) * 1.5], [ax - 40, YA - 200], true, SA);
    if (t >= T5.LIFT) pose = mix(up, raise, (t - T5.LIFT) / 12);
    const j = J(ax, YA, pose, true, SA);
    const open = ease.out(clamp((t - T5.LIFT - 6) / 10));
    const zp = ease.inOut(clamp((t - T5.LIFT - 4) / 30));
    const z = lerp(1.05, 1.75, zp), focus: V = lerpV([600, 1080], [700, 900], zp);
    const glow = clamp((t - T5.MATCH) / 6) * (1 - clamp((t - T5.MATCH - 30) / 20));
    const nap: V = [j.wN[0] - 30, j.wN[1] - 34];
    return (
      <g>
        <g transform={`translate(540 1100) scale(${z}) translate(${-focus[0]} ${-focus[1]})`}>
          <Street g={G5} lamp={-999} />
          <Shop g={G5} serve={Math.max(0, Math.sin(t * 0.1))} cup={false} />
          {glow > 0 && <Glow at={[520, G5 - 444]} r={420} color={GOLD} a={0.35 * glow} />}
          {Array.from({ length: 9 }, (_, kk) => 8 - kk).map((i) => <Hero key={i} x={qslot(i)} y={G5} s={k5} look={i < 3 ? BOLD_GREY : LOOK_FAR} flip pose={POSES.idle(t + i * 13)} shadow={0.2} />)}
          <Hero x={ax} y={YA} s={SA} look={LOOK_A} flip pose={pose} />
          {t >= T5.LIFT + 4 && <Napkin x={nap[0]} y={nap[1]} s={2.5 * (0.5 + 0.5 * open)} sy={open} skew={0} rot={-4} worn ink={0.6} year />}
          <Bubble head={j.head} kind="cart" s={0.9} side={1} dim={0.55} glow={glow} t={t} />
          <Tag x={bubbleC(j.head, 0.9, 1)[0] + 140} y={bubbleC(j.head, 0.9, 1)[1] + 12} s="WAITS" size={38} op={1 - zp} />
        </g>
        {t >= T5.LIFT + 14 && <g><rect x={0} y={250} width={1080} height={124} fill="#000" opacity={0.85} /><Txt t={t} at={T5.LIFT + 14} y={334}>Same idea.</Txt></g>}
      </g>
    );
  }
  // ---- shots C + D: he is in the line; it moves; he pays the man who started; his bubble pops
  const inD = t >= T5.D;
  const step = inD ? ease.inOut(clamp((t - T5.STEP) / 12)) : 0;
  const mySlot = inD ? 1 : 3;
  const ax = lerp(qslot(mySlot), qslot(mySlot - 1), step);
  const pay = clamp((t - T5.PAY) / 6);
  const got = t >= T5.CUP;
  const bow = ap(t, T5.POP + 2, 14);
  let pose: Pose = POSES.idle(t);
  if (step > 0 && step < 1) pose = walk((88 * step) / (2 * STRIDE * k5));
  if (inD && t >= T5.PAY - 4) {
    const reachP = reach({ ...STAND, lean: 6, head: 4, hN: [0, 0], hF: [0, 0], elbow: 1 }, ax, G5, [qslot(0) - 72, G5 - 186], [ax - 20, G5 - 120], true, k5);
    const holdP: Pose = { ...STAND, lean: 6 + 8 * bow, head: 4 + 36 * bow, hN: [36, 44], hF: [26, 60], elbow: 1 };
    pose = t < T5.CUP + 4 ? mix(POSES.idle(t), reachP, (t - T5.PAY + 4) / 6) : mix(reachP, holdP, (t - T5.CUP - 4) / 10);
  }
  const j = J(ax, G5, pose, true, k5);
  const serve = inD ? clamp((t - T5.PAY - 2) / 8) - clamp((t - T5.CUP - 2) / 10) : Math.max(0, Math.sin(t * 0.12));
  const leave = inD ? ease.inOut(clamp((t - T5.D) / 22)) : 0;
  const z = inD ? lerp(1.55, 1.68, clamp((t - T5.D) / 60)) : 1.02;
  const focus: V = inD ? [470, G5 - 190] : [700, 1080];
  const pz = popOf(t, T5.POP), cA = bubbleC(j.head, 0.75, 1);
  return (
    <g>
      <g transform={`translate(540 ${inD ? 1200 : 1100}) scale(${z}) translate(${-focus[0]} ${-focus[1]})`}>
        <Street g={G5} lamp={-999} />
        <Shop g={G5} serve={serve} cup={inD ? t > T5.PAY - 4 && !got : serve > 0.2} tag={1} />
        {Array.from({ length: 9 }, (_, kk) => 9 - kk).filter((i) => i !== mySlot && !(inD && i === 0)).map((i) => <Hero key={i} x={qslot(i) - 88 * step * (i > mySlot ? 1 : 0)} y={G5} s={k5} look={i < 5 ? BOLD_GREY : LOOK_FAR} flip pose={step > 0 && step < 1 && i > mySlot ? walk((88 * step) / (2 * STRIDE * k5) + i * 0.3) : POSES.idle(t + i * 13)} shadow={0.2} />)}
        {inD && leave < 1 && (() => { const cx = lerp(qslot(0), -200, leave), p = walk((qslot(0) - cx) / (2 * STRIDE * k5)), jj = J(cx, G5, p, true, k5); return <g><Hero x={cx} y={G5} s={k5} look={BOLD_GREY} flip pose={p} /><Cup p={[jj.wN[0], jj.wN[1] + 6]} s={0.75} /></g>; })()}
        <Hero x={ax} y={G5} s={k5} look={LOOK_A} flip pose={pose} />
        {inD && pay > 0 && !got && <g transform={`translate(${j.wN[0] - 8} ${j.wN[1] - 4}) rotate(-12)`}><rect x={-22} y={-11} width={44} height={22} rx={2} fill="#d9ddd0" stroke="#000" strokeWidth={2} /><ellipse cx={0} cy={0} rx={7} ry={7} fill="none" stroke="#6a6e64" strokeWidth={2} /></g>}
        {got && <Cup p={[j.wN[0], j.wN[1] + 6]} s={0.75} />}
        <Bubble head={j.head} kind="cart" s={0.75} side={1} dim={0.5} pop={pz} t={t} />
        {pz < 1 && !inD && <Tag x={cA[0] + 130} y={cA[1] + 10} s="WAITS" size={34} />}
      </g>
      <rect x={0} y={240} width={1080} height={inD ? 270 : 190} fill="#000" opacity={0.85} />
      <Txt t={t} at={T5.C} y={322}>Same idea.</Txt>
      <Txt t={t} at={T5.C + 14} y={402} c={GOLD}>One built it.</Txt>
      <Txt t={t} at={T5.POP} y={482} c={RED}>One buys it.</Txt>
    </g>
  );
};

// ================================================================ the film
const BOUNDS = [Q.S2, Q.S3, Q.S4, Q.S5, Q.S5 + T5.C, Q.S5 + T5.D, Q.END];
export const IdeaFilm: React.FC = () => {
  const t = useCurrentFrame();
  const dip = Math.max(0, ...BOUNDS.map((b) => clamp(1 - Math.abs(t - b + 0.5) / 5)));
  let scene: React.ReactNode;
  if (t < Q.S2) scene = <Scene1 t={t - Q.S1} />;
  else if (t < Q.S3) scene = <Scene2 t={t - Q.S2} />;
  else if (t < Q.S4) scene = <Scene3 t={t - Q.S3} />;
  else if (t < Q.S5) scene = <Scene4 t={t - Q.S4} />;
  else if (t < Q.END) scene = <Scene5 t={t - Q.S5} />;
  else scene = (
    <g>
      <Scene1 t={0} titles={false} />
      <rect x={0} y={0} width={1080} height={1920} fill="#000" opacity={0.35} />
      <Txt t={t - Q.END} at={4} y={330}>Your idea won't wait.</Txt>
      <Txt t={t - Q.END} at={16} y={414} c={GOLD}>Start with what you have.</Txt>
    </g>
  );
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs /><Defs />
        <defs>
          <linearGradient id="if-table" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6a6a72" /><stop offset="1" stopColor="#2a2a30" /></linearGradient>
          <linearGradient id="if-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c4c6cc" /><stop offset="1" stopColor="#5a5c64" /></linearGradient>
          <linearGradient id="if-rust" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7a756c" /><stop offset="1" stopColor="#3a3630" /></linearGradient>
          <linearGradient id="if-ice" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f2f8fc" /><stop offset="1" stopColor="#9fb9ca" /></linearGradient>
          <linearGradient id="if-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#24404f" /><stop offset="1" stopColor="#081016" /></linearGradient>
          <linearGradient id="if-wave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5d8597" /><stop offset="0.5" stopColor="#2c4a5a" /><stop offset="1" stopColor="#14242e" /></linearGradient>
          <linearGradient id="if-warm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd77a" /><stop offset="1" stopColor="#b8771c" /></linearGradient>
        </defs>
        {scene}
        <Vignette a={0.3} />
        {dip > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#000" opacity={dip} />}
      </svg>
    </AbsoluteFill>
  );
};

/** the thumbnail: the waiter holds his 2021 napkin up under the sign of the shop built on the same idea */
export const IdeaThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><Defs />
      <defs>
        <linearGradient id="if-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c4c6cc" /><stop offset="1" stopColor="#5a5c64" /></linearGradient>
        <linearGradient id="if-warm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd77a" /><stop offset="1" stopColor="#b8771c" /></linearGradient>
      </defs>
      <g transform="translate(0 120)"><Scene5 t={94} /></g>
      <rect x={0} y={0} width={1080} height={560} fill="#000" />
      <rect x={0} y={560} width={1080} height={120} fill="url(#k-vig)" opacity={0} />
      <text x={540} y={300} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={150} fill={W} stroke="#000" strokeWidth={14} paintOrder="stroke">SAME IDEA.</text>
      <text x={540} y={470} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={120} fill={RED} stroke="#000" strokeWidth={14} paintOrder="stroke">HE WAITED.</text>
      <Vignette a={0.25} />
    </svg>
  </AbsoluteFill>
);
