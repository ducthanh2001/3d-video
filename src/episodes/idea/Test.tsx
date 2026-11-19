// "Your idea won't wait." 6 s motion test of the hook. Visual system: an idea is a DASHED OUTLINE; acting on it turns each part
// SOLID. The handwriting writes itself on a napkin (camera close), the camera pulls back, the sketch runs off the napkin and
// draws a full-size coffee cart outline on the street. Bottom: he walks in and every part solidifies, first cup sold.
// Top: he pockets the napkin and waits; the outline fades year by year.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { V, clamp, ease, lerp } from "../../kit/core";
import { Hero, POSES, Pose, STRIDE, mixPose, walk } from "../../kit/hero";
import { KitDefs, Vignette } from "../../kit/materials";
import { Glow } from "../../kit/fx";
import { BOLD, BOLD_GREY, Defs, GOLD, SANS } from "../samehours/StyleFrames";
import { J, reach } from "../pressure/Frames3";

export const IDEA_TEST_FRAMES = 180;
const S = 0.7, W = "#f2f2f2", DIM = "#8a8a92", G1 = 830, G2 = 1660;
const HAND = '"Segoe Print", "Ink Free", "Comic Sans MS", cursive';
const T = { WRITE0: 4, WRITE1: 32, FOLD: 42, ZOOM0: 34, ZOOM1: 66, DRAW0: 48, DRAW1: 84, STAND: 62, WALK0: 70, WALK1: 96, P1: 100, P2: 112, P3: 124, P4: 136, BUY: 150, SOLD: 158, FADE0: 90 };
const fade = (t: number, a: number, d = 8) => clamp((t - a) / d);
const mix = (a: Pose, b: Pose, u: number) => mixPose(a, b, ease.inOut(clamp(u)));

// ---------------------------------------------------------------- the café table seen a little from above (so the napkin reads)
const TX = 250;
const Cafe: React.FC<{ g: number; written: number; folded: number; t: number }> = ({ g, written, folded, t }) => {
  const ty = g - 112, nap: V = [TX + 6, ty - 2];
  return (
    <g>
      <line x1={TX} y1={ty + 10} x2={TX} y2={g} stroke="#3a3a42" strokeWidth={10} /><ellipse cx={TX} cy={g - 2} rx={44} ry={8} fill="#2a2a30" />
      <ellipse cx={TX} cy={ty} rx={120} ry={30} fill="url(#id-table)" stroke="#000" strokeWidth={3} />
      {/* a coffee cup with a wisp of steam */}
      <path d={`M${TX + 70} ${ty - 22} L${TX + 96} ${ty - 22} L${TX + 92} ${ty - 2} L${TX + 74} ${ty - 2} Z`} fill="#e8e8ec" stroke="#000" strokeWidth={2} />
      <path d={`M${TX + 82} ${ty - 28} q-6 -10 0 -18 q6 -8 0 -16`} fill="none" stroke="#ffffff" strokeWidth={2} opacity={0.35 + 0.15 * Math.sin(t * 0.2)} />
      {/* the napkin, skewed onto the table top; the words write themselves (a clip opening left to right) */}
      <g transform={`translate(${nap[0]} ${nap[1]}) scale(1 ${1 - folded}) skewX(-10)`}>
        <rect x={-76} y={-24} width={152} height={48} rx={2} fill="#f4f1e6" stroke="#000" strokeWidth={1.5} />
        <clipPath id={`id-w${g}`}><rect x={-70} y={-24} width={140 * written} height={48} /></clipPath>
        <g clipPath={`url(#id-w${g})`}>
          <text x={0} y={-2} textAnchor="middle" fontFamily={HAND} fontWeight={800} fontSize={17} fill="#1a1a1e">COFFEE CART</text>
          <path d="M-36 12 h56 l5 -9 h-61 Z M-28 17 a3.5 3.5 0 1 0 0.1 0 M12 17 a3.5 3.5 0 1 0 0.1 0" fill="none" stroke="#1a1a1e" strokeWidth={1.4} />
        </g>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- the coffee cart: each part drawn as a dashed idea or as the solid thing
const CX = 720;
type Part = { d: string; solid: React.ReactNode };
const cartParts = (g: number): Part[] => {
  const x = CX;
  return [
    { d: `M${x - 100} ${g - 30} m-30 0 a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0 M${x + 70} ${g - 30} m-30 0 a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0`,
      solid: <g>{[x - 100, x + 70].map((wx) => <g key={wx}><circle cx={wx} cy={g - 30} r={30} fill="#141416" stroke="#000" strokeWidth={3} /><circle cx={wx} cy={g - 30} r={18} fill="none" stroke="#9a9aa2" strokeWidth={4} /><circle cx={wx} cy={g - 30} r={5} fill="#c4c6cc" /></g>)}</g> },
    { d: `M${x - 140} ${g - 160} h260 v100 h-260 Z M${x - 140} ${g - 130} l-60 -30`,
      solid: <g><rect x={x - 140} y={g - 160} width={260} height={100} rx={6} fill="url(#id-body)" stroke="#000" strokeWidth={4} /><rect x={x - 130} y={g - 150} width={240} height={10} fill="#fff" opacity={0.25} /><line x1={x - 140} y1={g - 130} x2={x - 200} y2={g - 160} stroke="#c4c6cc" strokeWidth={8} strokeLinecap="round" /><path d={`M${x + 60} ${g - 172} l-8 -12 h40 l-8 12 Z`} fill="#3a3a42" /></g> },
    { d: `M${x - 130} ${g - 160} V${g - 290} M${x + 110} ${g - 160} V${g - 290} M${x - 160} ${g - 290} h300 l-20 40 h-260 Z`,
      solid: <g><line x1={x - 130} y1={g - 160} x2={x - 130} y2={g - 290} stroke="#8a8a92" strokeWidth={6} /><line x1={x + 110} y1={g - 160} x2={x + 110} y2={g - 290} stroke="#8a8a92" strokeWidth={6} />
        <path d={`M${x - 160} ${g - 290} h300 l-20 40 h-260 Z`} fill="#e8e8ec" stroke="#000" strokeWidth={3} />{Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${x - 160 + i * 50} ${g - 290} h25 l-3 40 h-25 Z`} fill="#3a3a42" />)}
        {Array.from({ length: 6 }, (_, i) => <path key={`s${i}`} d={`M${x - 140 + i * 43.3} ${g - 250} q21.6 22 43.3 0`} fill="#e8e8ec" stroke="#000" strokeWidth={2} />)}</g> },
    { d: `M${x - 80} ${g - 236} h140 v34 h-140 Z`,
      solid: <g><rect x={x - 80} y={g - 236} width={140} height={34} rx={4} fill="#1a1a1e" stroke="#c4c6cc" strokeWidth={3} /><text x={x - 10} y={g - 211} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={24} fill={W}>COFFEE</text></g> },
  ];
};
/** the cart: `draw` 0..1 draws the outline on; `solidAt[i]` 0..1 turns part i solid; `ghost` fades the dashed idea away */
const Cart: React.FC<{ g: number; draw: number; solid: number[]; ghost: number; t: number }> = ({ g, draw, solid, ghost, t }) => (
  <g>
    {cartParts(g).map((p, i) => {
      const s = clamp(solid[i] ?? 0), pop = s > 0 && s < 1 ? 1 + 0.08 * Math.sin(s * Math.PI) : 1;
      const cx = CX, cy = g - 150;
      return (
        <g key={i}>
          {s < 1 && <path d={p.d} pathLength={1} fill="none" stroke={W} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"
            strokeDasharray={draw < 1 ? `${draw} 1` : "0.012 0.01"} strokeDashoffset={draw < 1 ? 0 : -t * 0.0015} opacity={(1 - s) * ghost} />}
          {s > 0 && <g opacity={s} transform={`translate(${cx} ${cy}) scale(${pop}) translate(${-cx} ${-cy})`}>{p.solid}</g>}
        </g>
      );
    })}
  </g>
);

// ---------------------------------------------------------------- one lane
const Lane: React.FC<{ g: number; acts: boolean; t: number }> = ({ g, acts, t }) => {
  const written = ease.inOut(clamp((t - T.WRITE0) / (T.WRITE1 - T.WRITE0)));
  const folded = acts ? 0 : ease.inOut(clamp((t - T.FOLD) / 8));
  const napkin: V = [TX + 6, g - 114];
  // the camera: close on the napkin, then a pull-back to the whole street
  const z = lerp(3.2, 1, ease.inOut(clamp((t - T.ZOOM0) / (T.ZOOM1 - T.ZOOM0))));
  const focus: V = [lerp(napkin[0], 540, ease.inOut(clamp((t - T.ZOOM0) / (T.ZOOM1 - T.ZOOM0)))), lerp(napkin[1], g - 230, ease.inOut(clamp((t - T.ZOOM0) / (T.ZOOM1 - T.ZOOM0))))];
  const anchor: V = [540, g - 200];
  const draw = ease.inOut(clamp((t - T.DRAW0) / (T.DRAW1 - T.DRAW0)));
  // the line that leaves the napkin and runs to the street, drawn on just before the cart outline
  const runner = `M${napkin[0] + 40} ${napkin[1] - 6} Q${napkin[0] + 220} ${g - 420} ${CX - 140} ${g - 290}`;
  const run = ease.inOut(clamp((t - (T.DRAW0 - 10)) / 18)), runOff = fade(t, T.DRAW1, 10);
  // the people
  const seatX = TX - 150;
  const writePose = reach({ ...POSES.sit(92), lean: 26, head: 36, hN: [0, 0], hF: [0, 0], elbow: 1 }, seatX, g, [napkin[0] - 60 + Math.sin(t * 0.9) * 10 * (1 - written), napkin[1] - 2], [napkin[0] - 90, napkin[1] + 4]);
  let you: React.ReactNode, ghost = 1, years = 0, sold = 0;
  const solid = [T.P1, T.P2, T.P3, T.P4].map((a) => (acts ? ease.out(clamp((t - a) / 10)) : 0));
  if (acts) {
    let x = seatX, pose: Pose = writePose;
    const handle: V = [CX - 196, g - 158];
    if (t > T.STAND && t <= T.WALK0) pose = mix(writePose, POSES.stand(), (t - T.STAND) / 8);
    else if (t > T.WALK0 && t <= T.WALK1) { const u = (t - T.WALK0) / (T.WALK1 - T.WALK0); x = lerp(seatX, CX - 300, ease.inOut(u)); pose = walk(((x - seatX) / (2 * STRIDE * S)) * 0.9); }
    else if (t > T.WALK1) {
      x = CX - 300;
      const working = reach({ ...POSES.stand(), lean: 14, head: 10, hN: [0, 0], hF: [0, 0], elbow: 1, fN: [30, 0], fF: [-40, 0] }, x, g, [handle[0] + Math.sin(t * 0.5) * 6, handle[1]], [handle[0] - 14, handle[1] + 8]);
      const serve = reach({ ...POSES.stand(), lean: 4, head: 0, hN: [0, 0], hF: [0, 0], elbow: 1 }, x + 140, g, [CX + 170, g - 170], [x + 150, g - 70]);
      pose = t < T.BUY ? mix(POSES.stand(), working, (t - T.WALK1) / 6) : mix(working, serve, (t - T.BUY) / 8);
      if (t >= T.BUY) x = lerp(CX - 300, CX + 30, ease.inOut(clamp((t - T.BUY) / 8)));
    }
    const pj = J(x, g, pose);
    you = <g><Hero x={x} y={g} s={S} look={BOLD} pose={pose} />{t >= T.BUY + 4 && <path d={`M${pj.wN[0] - 8} ${pj.wN[1] - 18} L${pj.wN[0] + 10} ${pj.wN[1] - 18} L${pj.wN[0] + 7} ${pj.wN[1]} L${pj.wN[0] - 5} ${pj.wN[1]} Z`} fill="#e8e8ec" stroke="#000" strokeWidth={2} />}</g>;
    sold = fade(t, T.SOLD, 6);
  } else {
    const pocket: Pose = { ...POSES.sit(92), lean: -10, head: 4, hN: [10, 100], hF: [-20, 96], elbow: 1 };
    const pose = t < T.FOLD ? writePose : t < T.FOLD + 14 ? mix(writePose, { ...pocket, hN: [-30, 96] }, (t - T.FOLD) / 8) : mix({ ...pocket, hN: [-30, 96] }, { ...pocket, lean: -14, head: 10, hN: [40, -40], hF: [50, -60], elbow: -1 }, (t - T.FOLD - 14) / 10);
    you = <Hero x={seatX} y={g} s={S} look={BOLD} pose={pose} />;
    ghost = 1 - 0.85 * ease.inOut(clamp((t - T.FADE0) / (180 - T.FADE0)));
    years = Math.min(3, Math.floor(clamp((t - T.FADE0) / (175 - T.FADE0)) * 4));
  }
  const customer = acts && t > T.SOLD - 40;
  const cuX = lerp(1160, CX + 230, ease.out(clamp((t - (T.SOLD - 40)) / 28)));
  return (
    <g>
      <clipPath id={`id-lane${g}`}><rect x={0} y={g - 560} width={1080} height={730} /></clipPath>
      <g clipPath={`url(#id-lane${g})`}>
        <rect x={0} y={g - 560} width={1080} height={730} fill="#0b0b0e" />
        <g transform={`translate(${anchor[0]} ${anchor[1]}) scale(${z}) translate(${-focus[0]} ${-focus[1]})`}>
          {/* the street: a far row of buildings, a lamp post, the kerb */}
          {Array.from({ length: 7 }, (_, i) => <rect key={i} x={-40 + i * 170} y={g - 470 + (i % 3) * 40} width={150} height={470 - (i % 3) * 40} fill="#141419" stroke="#1e1e24" strokeWidth={2} />)}
          {Array.from({ length: 14 }, (_, i) => <rect key={`w${i}`} x={-10 + (i % 7) * 170 + 30} y={g - 420 + Math.floor(i / 7) * 80 + ((i % 7) % 3) * 40} width={28} height={36} fill="#2a2a32" />)}
          <line x1={1000} y1={g} x2={1000} y2={g - 400} stroke="#3a3a42" strokeWidth={8} /><path d={`M1000 ${g - 400} q-20 0 -36 14`} fill="none" stroke="#3a3a42" strokeWidth={8} /><Glow at={[960, g - 380]} r={180} color="#fff4d8" a={0.25} />
          <rect x={0} y={g} width={1080} height={170} fill="#18181c" /><rect x={0} y={g - 2} width={1080} height={5} fill="#5a5a62" />
          {!(t < T.STAND || !acts) && <Cafe g={g} written={written} folded={folded} t={t} />}
          {run > 0 && runOff < 1 && <path d={runner} pathLength={1} fill="none" stroke={W} strokeWidth={2.5} strokeDasharray={`${run} 1`} opacity={1 - runOff} />}
          <Cart g={g} draw={draw} solid={solid} ghost={ghost} t={t} />
          {customer && <Hero x={cuX} y={g} s={S * 0.95} look={BOLD_GREY} pose={cuX > CX + 240 ? walk(t * 0.05) : { ...POSES.stand(), hN: [70, 30], hF: [10, 120] }} flip shadow={0.2} />}
          {you}
          {(t < T.STAND || !acts) && <Cafe g={g} written={written} folded={folded} t={t} />}
          {sold > 0 && <Glow at={[CX + 120, g - 170]} r={160} color={GOLD} a={0.35 * sold} />}
        </g>
        {/* counters, outside the camera so they stay put */}
        {t > T.ZOOM1 && <g opacity={fade(t, T.ZOOM1, 8)}>
          {acts
            ? <text x={1010} y={g - 470} textAnchor="end" fontFamily={SANS} fontWeight={800} fontSize={44} fill={sold > 0 ? GOLD : W}><tspan fontSize={26} fill={DIM}>CUSTOMERS </tspan>{sold > 0 ? 1 : 0}</text>
            : <text x={1010} y={g - 470} textAnchor="end" fontFamily={SANS} fontWeight={800} fontSize={44} fill={W}>{2021 + years}</text>}
        </g>}
      </g>
    </g>
  );
};

const LaneLabel: React.FC<{ y: number; t: string }> = ({ y, t }) => (
  <g><rect x={0} y={y - 50} width={1080} height={70} fill="#000" opacity={0.6} /><text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={600} fontSize={44} fill={W}>{t}</text></g>
);
export const IdeaTest: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs /><Defs />
        <defs>
          <linearGradient id="id-table" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6a6a72" /><stop offset="1" stopColor="#2a2a30" /></linearGradient>
          <linearGradient id="id-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c4c6cc" /><stop offset="1" stopColor="#5a5c64" /></linearGradient>
        </defs>
        <Lane g={G1} acts={false} t={t} />
        <Lane g={G2} acts t={t} />
        <LaneLabel y={230} t="Waits for the right time" />
        <LaneLabel y={1010} t="Starts with what he has" />
        <text x={540} y={110} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={56} fill={W}>Same idea.</text>
        <text x={540} y={172} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={56} fill={GOLD}>Who builds it?</text>
        <Vignette a={0.3} />
      </svg>
    </AbsoluteFill>
  );
};
