// "Effort + Patience = Breakthrough" v5 - the picture (810 frames, 30 fps). Timing lives in ./events.ts.
// Three stacked ice tunnels cut into a frozen cliff. Each ends in an ice plug (WALL..BACK); behind the plug is the open air and the sun.
//   lane 0 EFFORT: digs fast and deep, stops one thin glowing layer short, says it's the wrong spot, throws the pick, walks off.
//   lane 1 PATIENCE: rolls out a mat, lies down and waits for the ice to melt; frosts over.
//   lane 2 YOU: digs steadily, stops once (tired), digs on; one beat of stillness, a light tap, the layer opens into sunlight.
// Digging carves a real hole: the plug shape is cut by the bore, cracks grow inside the remaining ice (clipped to it),
// the thinner the layer the more the sun glows through it. End: camera back to the wide shot, the sun behind YOU's lane;
// EFFORT and PATIENCE sit with their heads in their hands.
import React from "react";
import { V, clamp, ease, hash, lerp, rng } from "../../kit/core";
import { HIP_H, Hero, HeroLook, LOOK_GREY, LOOK_WHITE, POSES, Pose, mixPose, walk, STRIDE, Joints } from "../../kit/hero";
import { EMOTE } from "../../kit/acting";
import { Cam, CamKey, Flash } from "../../kit/camera";
import { Glow, Particles, Rays, drawShard } from "../../kit/fx";
import { Hills, Sun } from "../../kit/props";
import { DAYS, Q, effDepth, effHits, youDepth, youHits } from "./events";

const H = HIP_H;
const GOLD = "#f2b640", RED = "#ff4b3e", WHITE = "#f4f4f2", INK = "#0b0b0d", ICE = "#9fe3ff";
const COND = 'Impact, "Arial Narrow", "Segoe UI", sans-serif';
const SANS = '"Segoe UI", Arial, sans-serif';
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / Math.max(1e-6, b - a)));

// ---------------------------------------------------------------- layout (world px = screen px in the wide shot)
const LANES = [330, 750, 1170]; // top of each tunnel
const LH = 420;
const floorOf = (k: number) => LANES[k] + LH - 36;
const hitY = (k: number) => floorOf(k) - 170; // chest height: where the pick lands
const FX = 560; // where each digger starts
const S = 0.95;
const WALL = 760; // left face of the ice plugs
const BACK = 1160; // the far side of the plugs = the cliff face, open air beyond
const T = BACK - WALL;
const LIP = 30; // ice left above the bore
const REACH = 248; // root -> pick tip at the strike
const COLX = 180; // label + bars column
const SUN: V = [1250, 1330];
const cliffX = (y: number) => BACK + 9 * Math.sin(y * 0.013) + 5 * Math.sin(y * 0.041 + 1);

// ---------------------------------------------------------------- dig progress (stepped on each hit, from events.ts)
const EH = effHits(), YH = youHits();
const YA = YH.filter((h) => h < Q.tired[0]), YB = YH.filter((h) => h >= Q.digAgain);
const D_A = youDepth(Q.tired[0]), D_B = youDepth(Q.pause[0]);
/** hits landed by f (each hit's chunk falls over 3 frames) */
const landed = (hits: number[], f: number) => hits.reduce((n, h) => n + clamp((f - h + 1) / 3), 0);
const effD = (f: number) => {
  const n = landed(EH, f), i = Math.floor(n);
  if (n <= 0) return 0;
  const at = (j: number) => (j >= EH.length ? Q.effDepth : j <= 0 ? 0 : effDepth(EH[j - 1]));
  return lerp(at(i), at(i + 1), n - i);
};
const youD = (f: number) => {
  if (f >= Q.tap) return 1;
  if (f < Q.digAgain) return (D_A * landed(YA, f)) / YA.length;
  return D_A + ((D_B - D_A) * landed(YB, f)) / YB.length;
};
const endX = (d: number) => WALL + d * T;
const digX = (d: number) => Math.max(FX, endX(d) - REACH);
const effDAfter = (i: number) => (i >= EH.length - 1 ? Q.effDepth : effDepth(EH[i]));
const youDAfter = (i: number) => (i < YA.length ? (D_A * (i + 1)) / YA.length : D_A + ((D_B - D_A) * (i + 1 - YA.length)) / YB.length);

// ---------------------------------------------------------------- the swing
const REST: Pose = { hip: [-4, -H + 10], lean: 10, head: 6, hN: [70, 50], hF: [56, 58], elbow: 1, fN: [32, 0], fF: [-36, 0] };
const RAISED: Pose = { hip: [-6, -H + 6], lean: -8, head: -10, hN: [-18, -126], hF: [-32, -112], elbow: -1, fN: [32, 0], fF: [-36, 0] };
const STRIKE: Pose = { hip: [4, -H + 18], lean: 26, head: 10, hN: [126, 26], hF: [106, 38], elbow: 1, fN: [40, 0], fF: [-40, 0] };
/** ph 0..1 of one swing: wind up, fast strike (hit at 0.62), settle back */
const swing = (ph: number): Pose => {
  ph = ((ph % 1) + 1) % 1;
  if (ph < 0.5) return mixPose(REST, RAISED, ease.inOut(ph / 0.5));
  if (ph < 0.62) return mixPose(RAISED, STRIKE, ease.in((ph - 0.5) / 0.12));
  return mixPose(STRIKE, REST, ease.inOut((ph - 0.62) / 0.38));
};
/** pickaxe in both hands: handle along shoulder -> near hand, head at the tip */
const pick = (j: Joints) => {
  const dx = j.wN[0] - j.sh[0], dy = j.wN[1] - j.sh[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const tip: V = [j.wN[0] + ux * 86, j.wN[1] + uy * 86], tail: V = [j.wN[0] - ux * 70, j.wN[1] - uy * 70];
  const head = `M${tip[0] - nx * 52 - ux * 10} ${tip[1] - ny * 52 - uy * 10} Q${tip[0] + ux * 16} ${tip[1] + uy * 16} ${tip[0] + nx * 52 - ux * 10} ${tip[1] + ny * 52 - uy * 10}`;
  return (
    <g>
      <line x1={tail[0]} y1={tail[1]} x2={tip[0]} y2={tip[1]} stroke="#6b5440" strokeWidth={10} strokeLinecap="round" />
      <path d={head} stroke="#c8d2dc" strokeWidth={12} fill="none" strokeLinecap="round" />
      <path d={head} stroke={INK} strokeWidth={3} fill="none" />
    </g>
  );
};
/** pick standing on its head, both hands on top of the handle (YOU resting) */
const pickLean = (j: Joints) => {
  const x = j.wN[0] + 10;
  return (
    <g>
      <line x1={j.wN[0] - 4} y1={j.wN[1] - 18} x2={x} y2={-14} stroke="#6b5440" strokeWidth={10} strokeLinecap="round" />
      <path d={`M${x - 54} ${-6} Q${x} ${-26} ${x + 50} ${-4}`} stroke="#c8d2dc" strokeWidth={12} fill="none" strokeLinecap="round" />
      <path d={`M${x - 54} ${-6} Q${x} ${-26} ${x + 50} ${-4}`} stroke={INK} strokeWidth={3} fill="none" />
    </g>
  );
};
const pickOnGround = (x: number, y: number, rot = 8) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <line x1={-70} y1={0} x2={80} y2={0} stroke="#6b5440" strokeWidth={9} strokeLinecap="round" />
    <path d="M78 -40 Q96 0 78 40" stroke="#c8d2dc" strokeWidth={11} fill="none" strokeLinecap="round" />
    <path d="M78 -40 Q96 0 78 40" stroke={INK} strokeWidth={2.5} fill="none" />
  </g>
);

// ---------------------------------------------------------------- the world
/** light during the days montage: 1 day, lower at night */
const daylight = (f: number) => {
  if (f < Q.days[0] || f > Q.days[1]) return 1;
  const t = (f - Q.days[0]) / (Q.days[1] - Q.days[0]);
  return 0.7 + 0.3 * Math.cos(t * Math.PI * 2 * 9);
};
export const dayAt = (f: number) => (f < Q.days[0] ? 1 : f < Q.days[1] ? 1 + Math.floor(((f - Q.days[0]) / (Q.days[1] - Q.days[0])) * (DAYS - 1)) : f < Q.tap ? DAYS : DAYS + 1);

/** open air beyond the cliff: sky, the sun, low hills */
const Outside: React.FC<{ f: number; day: number; open: number }> = ({ f, day, open }) => (
  <g>
    <rect x={BACK - 40} y={-900} width={2400} height={3600} fill="url(#ic-sky)" />
    <Glow at={SUN} r={620 + 260 * open} color="#ffe2a0" a={0.55 + 0.35 * open} />
    {[0, 1].map((k) => <Glow key={k} at={[BACK + 70, hitY(k)]} r={260} color="#ffe6ae" a={0.55} />)}
    <Sun x={SUN[0]} y={SUN[1]} r={92} f={f} color="#ffdf96" />
    <Hills y={1760} x={BACK - 60} w={1800} amp={60} color="#55684e" seed={4} />
    <Hills y={1820} x={BACK - 60} w={1800} amp={40} color="#3f5239" seed={9} />
    <rect x={BACK - 60} y={1820} width={2400} height={900} fill="#34472f" />
    <rect x={BACK - 40} y={-900} width={2400} height={3600} fill="#0b1630" opacity={(1 - day) * 0.5} />
  </g>
);

/** the frozen cliff everything is cut into */
const Mountain: React.FC = () => {
  const ys = Array.from({ length: 60 }, (_, i) => -900 + i * 60);
  const d = `M-900 -900 ${ys.map((y) => `L${cliffX(y).toFixed(1)} ${y}`).join(" ")} L-900 ${ys[ys.length - 1]} Z`;
  return (
    <g>
      <path d={d} fill="#0a1420" />
      {Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${-200 + i * 80} ${LANES[2] + LH + 34 + (i % 3) * 44} l60 -18 l50 22`} stroke="#1f3448" strokeWidth={6} fill="none" />)}
      {Array.from({ length: 12 }, (_, i) => <path key={`t${i}`} d={`M${-120 + i * 100} ${200 - (i % 3) * 50} l70 -22 l50 26`} stroke="#1a2c3e" strokeWidth={6} fill="none" />)}
      <path d={ys.map((y, i) => `${i ? "L" : "M"}${cliffX(y).toFixed(1)} ${y}`).join(" ")} stroke="#cfefff" strokeWidth={6} fill="none" opacity={0.3} />
    </g>
  );
};

/** the dug hole's end, top -> floor (concave, deepest at chest height, a little ragged) */
const boreEnd = (k: number, d: number): V[] => {
  const top = LANES[k] + LIP, fl = floorOf(k), E = endX(d), seed = Math.floor(d * 40);
  return Array.from({ length: 9 }, (_, i) => {
    const y = lerp(top, fl, i / 8), u = (y - hitY(k)) / (fl - top);
    return [E - 120 * u * u - (hash(seed * 9 + i + k * 31) - 0.5) * 10 * Math.min(1, d * 6), y] as V;
  });
};
/** the plug outline with the bore cut out (or the two pieces left above and below a hole that went through) */
const plugShape = (k: number, d: number, through: boolean) => {
  const y0 = LANES[k], y1 = y0 + LH, top = y0 + LIP, fl = floorOf(k), r = rng(40 + k);
  const left = Array.from({ length: 9 }, (_, i) => [WALL + (r() - 0.5) * 22, y0 + (i / 8) * LH] as V);
  const lx = (y: number) => left[Math.min(8, Math.round(((y - y0) / LH) * 8))][0];
  const right = Array.from({ length: 9 }, (_, i) => [cliffX(y0 + (i / 8) * LH), y0 + (i / 8) * LH] as V);
  const P = (pts: V[]) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  if (d <= 0) return P([...left, ...right.slice().reverse()]) + " Z";
  if (through) {
    const rg = rng(70 + k), jag = (y: number) => Array.from({ length: 6 }, (_, i) => [lerp(cliffX(y) - 4, lx(y), i / 5), y + (rg() - 0.5) * 14] as V);
    return P([[lx(y0), y0], [cliffX(y0), y0], ...jag(top + 6)]) + " Z " + P([[lx(fl), fl], ...jag(fl - 6).reverse(), [cliffX(y1), y1], [lx(y1), y1]]) + " Z";
  }
  const end = boreEnd(k, d);
  return P([[lx(y0), y0], ...right, [lx(y1), y1], [lx(fl), fl], ...end.slice().reverse(), [lx(top), top]]) + " Z";
};

type Seg = { pts: V[]; born: number; w: number };
/** cracks made by each hit: they start at the bore end of that moment and run into the ice ahead; deeper = longer */
const buildCracks = (k: number, hits: number[], dAfter: (i: number) => number): Seg[] => {
  const out: Seg[] = [];
  const grow = (p0: V, a: number, L: number, n: number, r: () => number, wob = 30): V[] => {
    const pts: V[] = [p0];
    for (let s = 1; s <= n; s++) { a += (r() - 0.5) * wob; const p = pts[s - 1]; pts.push([p[0] + (Math.cos((a * Math.PI) / 180) * L) / n, p[1] + (Math.sin((a * Math.PI) / 180) * L) / n]); }
    return pts;
  };
  hits.forEach((h, i) => {
    const d = dAfter(i), E = endX(d), r = rng(900 + k * 97 + i * 13);
    const n = 2 + (r() < 0.55 ? 1 : 0);
    for (let c = 0; c < n; c++) {
      const y0 = hitY(k) + (r() - 0.5) * 100, a = (c === 0 ? -38 : c === 1 ? 32 : (r() - 0.5) * 24) + (r() - 0.5) * 22;
      const L = (40 + 230 * Math.pow(d, 1.3)) * (0.65 + r() * 0.6);
      const pts = grow([E - 8, y0], a, L, 6, r);
      out.push({ pts, born: h, w: 2.2 + 2.2 * d });
      if (r() < 0.65) out.push({ pts: grow(pts[3], a + (r() < 0.5 ? -55 : 55), L * 0.45, 3, r), born: h + 3, w: 1.4 + d });
    }
  });
  return out;
};
const partial = (pts: V[], q: number) => {
  if (q >= 1) return pts;
  const n = pts.length - 1, t = q * n, i = Math.floor(t);
  const out = pts.slice(0, i + 1);
  if (i < n) out.push([lerp(pts[i][0], pts[i + 1][0], t - i), lerp(pts[i][1], pts[i + 1][1], t - i)]);
  return out;
};
const CRACKS = [buildCracks(0, EH, effDAfter), [] as Seg[], buildCracks(2, YH, youDAfter)];
/** during YOU's still beat the last layer cracks top to bottom by itself (the creak) */
const PAUSE_CRACKS: Seg[] = (() => {
  const r = rng(321), out: Seg[] = [], E = endX(D_B);
  for (let i = 0; i < 9; i++) {
    const y0 = hitY(2) + (r() - 0.5) * 60, up = i % 2 === 0, pts: V[] = [[E - 4 + r() * 8, y0]];
    let a = up ? -90 + (r() - 0.5) * 40 : 90 + (r() - 0.5) * 40;
    for (let s = 1; s <= 6; s++) { a += (r() - 0.5) * 36; const p = pts[s - 1]; pts.push([clamp(p[0] + Math.cos((a * Math.PI) / 180) * 26, E - 10, BACK + 4), p[1] + Math.sin((a * Math.PI) / 180) * 30]); }
    out.push({ pts, born: Q.pause[0] + 4 + i * 2.4, w: 3 });
  }
  return out;
})();

/** one tunnel: cave, icicles, floor; the bore goes as far as the dig */
const Tunnel: React.FC<{ k: number; day: number; d: number; through: boolean }> = ({ k, day, d, through }) => {
  const y0 = LANES[k], fl = floorOf(k), reach = through ? BACK + 14 : endX(d) + 20;
  return (
    <g>
      <rect x={-900} y={y0} width={reach + 900} height={LH} fill="#0d1a2a" />
      <rect x={-900} y={y0} width={WALL + 900} height={LH} fill="url(#ic-cave)" opacity={0.5 + 0.5 * day} />
      {Array.from({ length: 16 }, (_, i) => { const x = -160 + i * 56 + hash(i + k * 9) * 20, h = 18 + hash(i * 3 + k) * 46; return x < WALL - 20 ? <path key={i} d={`M${x - 10} ${y0} L${x} ${y0 + h} L${x + 10} ${y0} Z`} fill="#bfe9ff" opacity={0.55} /> : null; })}
      <rect x={-900} y={fl} width={WALL + 900} height={LH - (fl - y0)} fill="#16283a" />
      <rect x={-900} y={fl} width={WALL + 900} height={6} fill="#cfefff" opacity={0.35} />
      {Array.from({ length: 12 }, (_, i) => <ellipse key={i} cx={-60 + i * 70} cy={fl + 14 + (i % 2) * 6} rx={26} ry={4} fill="#cfefff" opacity={0.12} />)}
    </g>
  );
};

/** the ice plug of lane k, dug to depth d: hole, cracks inside the ice, sunlight through the thin end */
const Plug: React.FC<{ f: number; k: number; d: number; through: boolean; day: number; extra?: Seg[] }> = ({ f, k, d, through, day, extra = [] }) => {
  const id = React.useId().replace(/:/g, "");
  const y0 = LANES[k], fl = floorOf(k), top = y0 + LIP, E = endX(d);
  const shape = plugShape(k, d, through);
  const thin = clamp((d - 0.5) / 0.5), g = thin * thin; // how much sun shows through
  const segs = CRACKS[k].concat(extra).filter((s) => f >= s.born);
  const end = d > 0 && !through ? boreEnd(k, d) : [];
  return (
    <g>
      {/* the dug hole: ice-blue inside so it reads as a cut into the block */}
      {d > 0 && !through && <path d={`M${WALL - 6} ${top} L${end.map((p) => p.join(" ")).join(" L")} L${WALL - 6} ${fl} Z`} fill="#245d82" opacity={0.6} />}
      {through && <rect x={WALL - 6} y={top} width={BACK - WALL + 20} height={fl - top} fill="#245d82" opacity={0.35} />}
      <defs><clipPath id={`${id}c`}><path d={shape} /></clipPath></defs>
      <g clipPath={`url(#${id}c)`}>
        <rect x={WALL - 40} y={y0} width={T + 90} height={LH} fill={k === 2 ? "#7fcfee" : "#6cc0e4"} opacity={0.94} />
        <rect x={WALL - 40} y={y0} width={T + 90} height={LH} fill="url(#ic-ice)" />
        {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${WALL + 20 + i * 40} ${y0 + 10} l${14 + hash(i + k) * 26} ${LH - 20}`} stroke="#fff" strokeWidth={3 + (i % 2) * 3} opacity={0.16} />)}
        {/* light through the thin end */}
        <rect x={E - 30} y={y0} width={BACK - E + 60} height={LH} fill="#ffe6ae" opacity={g * 0.75 * (0.6 + 0.4 * day)} />
        <Glow at={[BACK + 10, hitY(k)]} r={150 + 180 * thin} color="#ffe3a0" a={(0.25 + 0.6 * g) * (0.55 + 0.45 * day)} />
        {/* cracks */}
        {segs.map((s, i) => {
          const q = ease.out(clamp((f - s.born) / 7)), pts = partial(s.pts, q).map((p) => p.join(",")).join(" ");
          const fresh = 1 - clamp((f - s.born) / 10);
          return (
            <g key={i}>
              {g > 0.15 && <polyline points={pts} fill="none" stroke={GOLD} strokeWidth={s.w + 6} strokeLinecap="round" opacity={0.35 * g} />}
              <polyline points={pts} fill="none" stroke={g > 0.5 ? "#fff3cc" : "#ffffff"} strokeWidth={s.w + fresh * 2} strokeLinecap="round" opacity={0.92} />
            </g>
          );
        })}
      </g>
      {/* rims: the original face and the fresh-cut end, gold when the sun is close */}
      {end.length > 0 && <polyline points={end.map((p) => p.join(",")).join(" ")} fill="none" stroke={g > 0.2 ? GOLD : "#e8f8ff"} strokeWidth={4 + 3 * g} opacity={0.5 + 0.5 * g} />}
      <path d={`M${WALL} ${y0} L${WALL} ${d > 0 ? top : y0 + LH}`} stroke="#e8f8ff" strokeWidth={6} opacity={0.6} />
      {/* chips piled on the bore floor */}
      {d > 0.02 && <path d={`M${E - 190} ${fl} Q${E - 110} ${fl - 8 - 18 * d} ${E - 30} ${fl} Z`} fill="#bfe9ff" opacity={0.75} />}
    </g>
  );
};

/** two bars: EFFORT and PATIENCE (0..1). merge 0..1 turns them into one gold BREAKTHROUGH bar */
const Meters: React.FC<{ x: number; y: number; e: number; p: number; merge?: number; s?: number; f: number }> = ({ x, y, e, p, merge = 0, s = 1, f }) => {
  const W = 170, bar = (yy: number, v: number, label: string) => (
    <g>
      <text x={-W / 2 - 8} y={yy + 13} textAnchor="end" fontFamily={COND} fontSize={20} letterSpacing={1} fill="#dfe8f0">{label}</text>
      <rect x={-W / 2} y={yy} width={W} height={16} rx={8} fill="#0b0f16" stroke="#dfe8f0" strokeWidth={2} />
      <rect x={-W / 2 + 2} y={yy + 2} width={Math.max(0, (W - 4) * clamp(v))} height={12} rx={6} fill={v < 0.3 ? (Math.sin(f * 0.6) > 0 ? RED : "#a8322a") : WHITE} />
      {v < 0.04 && <rect x={-W / 2 + 2} y={yy + 2} width={10} height={12} rx={6} fill={Math.sin(f * 0.6) > 0 ? RED : "#a8322a"} />}
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {merge < 1 && <g opacity={1 - merge} transform={`translate(0 ${merge * 12})`}>{bar(-22, e, "EFFORT")}{bar(4, p, "PATIENCE")}</g>}
      {merge > 0 && (
        <g opacity={merge} transform={`scale(${0.8 + 0.2 * ease.back(clamp(merge))})`}>
          <circle r={140} fill={GOLD} opacity={0.18 * merge} />
          <rect x={-W / 2 - 50} y={-24} width={W + 100} height={34} rx={17} fill={GOLD} stroke="#fff6d8" strokeWidth={3} />
          <text x={0} y={2} textAnchor="middle" fontFamily={COND} fontSize={26} letterSpacing={3} fill={INK}>BREAKTHROUGH</text>
        </g>
      )}
    </g>
  );
};
const Label: React.FC<{ x: number; y: number; s: string; sub?: string; white?: boolean }> = ({ x, y, s, sub, white }) => (
  <g textAnchor="middle">
    <text x={x} y={y} fontFamily={COND} fontSize={40} letterSpacing={3} fill={white ? WHITE : "#a9b0b8"} stroke="#000" strokeWidth={8} paintOrder="stroke">{s}</text>
    {sub && <text x={x} y={y + 30} fontFamily={COND} fontSize={22} letterSpacing={2} fill="#dfe8f0" stroke="#000" strokeWidth={5} paintOrder="stroke">{sub}</text>}
  </g>
);
const Bubble: React.FC<{ f: number; a: number; b: number; at: V; tip: V; s: string; fs?: number; think?: boolean }> = ({ f, a, b, at, tip, s, fs = 34, think }) => {
  if (f < a || f > b) return null;
  const w = s.length * fs * 0.56 + 44, h = fs * 1.7;
  const op = sm(a, a + 3, f) * (1 - sm(b - 6, b, f)), pop = ease.back(clamp((f - a) / 8));
  return (
    <g opacity={op} transform={`translate(${tip[0]} ${tip[1]}) scale(${pop.toFixed(3)}) translate(${-tip[0]} ${-tip[1]})`}>
      {think
        ? [0.3, 0.6, 0.85].map((q, i) => <circle key={i} cx={lerp(at[0], tip[0], q)} cy={lerp(at[1] + h / 2, tip[1], q)} r={9 - i * 2.5} fill="#fff" stroke={INK} strokeWidth={3} />)
        : <path d={`M${at[0] - 14} ${at[1] + h / 2 - 2} L${tip[0]} ${tip[1]} L${at[0] + 14} ${at[1] + h / 2 - 2} Z`} fill="#fff" stroke={INK} strokeWidth={3} strokeLinejoin="round" />}
      <rect x={at[0] - w / 2} y={at[1] - h / 2} width={w} height={h} rx={think ? h / 2 : 18} fill="#fff" stroke={INK} strokeWidth={3} />
      {!think && <path d={`M${at[0] - 12} ${at[1] + h / 2 - 3} L${at[0] + 12} ${at[1] + h / 2 - 3}`} stroke="#fff" strokeWidth={6} />}
      <text x={at[0]} y={at[1] + fs * 0.36} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} fill={INK}>{s}</text>
    </g>
  );
};

// ---------------------------------------------------------------- the three figures
const frostLook = (k: number): HeroLook => ({ ...LOOK_GREY, body: `rgb(${Math.round(lerp(157, 205, k))},${Math.round(lerp(157, 230, k))},${Math.round(lerp(157, 245, k))})`, far: `rgb(${Math.round(lerp(111, 150, k))},${Math.round(lerp(111, 182, k))},${Math.round(lerp(111, 200, k))})` });
/** sitting on the floor, head in both hands (the regret) */
const SIT_HEAD: Pose = { hip: [0, -10], lean: 34, head: 34, hN: [44, -36], hF: [56, -44], elbow: -1, fN: [100, 0], fF: [114, 0] };
const LIE_REST: Pose = { ...POSES.lie(), head: -10, hN: [-36, -34], hF: [-24, -44], elbow: -1, fN: [186, -12], fF: [116, 0] };
const LEAN_PICK: Pose = { hip: [-8, -H + 18], lean: 30, head: 30, hN: [74, 112], hF: [66, 116], elbow: 1, fN: [26, 0], fF: [-34, 0] };
const PUSH_ROLL = (ph: number): Pose => { const w = walk(ph, 0.7); return { ...w, hip: [w.hip[0], w.hip[1] + 46], lean: 48, head: 4, hN: [96, 74], hF: [84, 80], elbow: 1 }; };

const EFF_STOP = EH[EH.length - 1] + Q.effPeriod * 0.38;
const EFF_X = digX(Q.effDepth);
const EFF_SIT_X = 430;
/** EFFORT (lane 0) */
const effortFig = (f: number): { x: number; pose: Pose; flip?: boolean; pick?: boolean } | null => {
  if (f < EFF_STOP) return { x: digX(effD(f)), pose: { ...swing(f / Q.effPeriod), head: 14 }, pick: true };
  const look: Pose = { ...POSES.stand(), lean: 8, head: 4, hN: [44, 60], hF: [30, 66], elbow: 1 };
  if (f < Q.effThrow) {
    const shake = f > Q.effSay[0] ? Math.sin((f - Q.effSay[0]) * 0.55) * 12 * (1 - sm(Q.effSay[0] + 20, Q.effSay[0] + 30, f)) : 0;
    const palm = sm(Q.effSay[0] + 14, Q.effSay[0] + 20, f) * (1 - sm(Q.effThrow - 10, Q.effThrow - 4, f));
    const p = mixPose(REST, look, sm(Q.effStop - 4, Q.effStop + 6, f));
    return { x: EFF_X, pose: { ...p, head: p.head + shake, hF: [lerp(p.hF[0], 64, palm), lerp(p.hF[1], -6, palm)] as V }, pick: true };
  }
  if (f < Q.effLeave[0]) return { x: EFF_X, pose: mixPose(mixPose(look, POSES.throw(), sm(Q.effThrow, Q.effThrow + 3, f)), POSES.stand(), sm(Q.effThrow + 4, Q.effLeave[0], f)), pick: f < Q.effThrow + 2 };
  const dist = (f - Q.effLeave[0]) * 6.5, x = EFF_X - dist;
  if (f < 600) return x > -160 ? { x, pose: { ...walk(dist / (2 * STRIDE * S)), head: 10 }, flip: true } : null;
  return { x: EFF_SIT_X, pose: { ...SIT_HEAD, head: SIT_HEAD.head + Math.sin(f * 0.07) * 3 } };
};
const PAT_X0 = 300, PAT_X1 = 570, MAT_X0 = 380, MAT_X1 = 740;
/** PATIENCE (lane 1): carries the rolled mat, pushes it out, lies down; frosts; sits up with his head in his hands at the end */
const patFig = (f: number): { x: number; pose: Pose; flip?: boolean; roll?: boolean } => {
  const [r0, r1] = Q.matRoll, [l0, l1] = Q.lieDown;
  if (f < r0 + 6) return { x: PAT_X0, pose: mixPose({ ...POSES.idle(f), hN: [30, 20], hF: [20, 26], elbow: 1 }, PUSH_ROLL(0), sm(r0, r0 + 6, f)), roll: true };
  if (f < r1) { const d = lerp(0, PAT_X1 - PAT_X0, sm(r0 + 6, r1, f)); return { x: PAT_X0 + d, pose: PUSH_ROLL(d / (2 * STRIDE * 0.7 * S)) }; }
  const sit: Pose = { ...POSES.sit(10), hip: [0, -16], lean: 4, head: 0, hN: [-20, 80], hF: [-30, 84], elbow: 1, fN: [110, 0], fF: [124, 0] };
  if (f < l1) return { x: PAT_X1, pose: f < (l0 + l1) / 2 ? mixPose(PUSH_ROLL(0), sit, sm(l0, (l0 + l1) / 2, f)) : mixPose(sit, LIE_REST, sm((l0 + l1) / 2, l1, f)) };
  const shiver = f > Q.patSay2[0] - 20 && f < 640 ? Math.sin(f * 2.3) * 1.6 : 0;
  const talk = f > Q.patSay[0] && f < Q.patSay[1] ? { hN: [30, -20] as V } : {};
  const lying: Pose = { ...LIE_REST, ...talk, head: LIE_REST.head + Math.sin(f * 0.05) * 2 };
  if (f < 640) return { x: PAT_X1 + shiver, pose: lying };
  return { x: PAT_X1, pose: mixPose(lying, { ...SIT_HEAD, head: SIT_HEAD.head + Math.sin(f * 0.07) * 3 }, sm(640, 672, f)) };
};

const YOU_STOP_A = YA[YA.length - 1] + Q.youPeriod * 0.38, YOU_STOP_B = YB[YB.length - 1] + Q.youPeriod * 0.38;
const YOU_X_END = digX(D_B), YOU_X_OUT = 1085;
const LOOK_IN: Pose = { ...REST, lean: 18, head: -4, hN: [62, 58], hF: [50, 64] };
const OVERHEAD: Pose = { ...RAISED, lean: -12, head: -14, hN: [-24, -134], hF: [-38, -120] };
const CHOP: Pose = { hip: [6, -H + 24], lean: 34, head: 16, hN: [118, 70], hF: [100, 78], elbow: 1, fN: [40, 0], fF: [-40, 0] };
const SHIELD: Pose = { ...POSES.stand(), lean: -14, head: -16, hN: [56, -64], hF: [34, -40], elbow: -1 };
const OUT_LOOK: Pose = { ...POSES.stand(), lean: -4, head: -14 };
/** YOU (lane 2) */
const youFig = (f: number): { x: number; pose: Pose; hold: "pick" | "lean" | null } => {
  const per = Q.youPeriod;
  if (f < YOU_STOP_A) return { x: digX(youD(f)), pose: swing(f / per), hold: "pick" };
  const xA = digX(D_A);
  if (f < Q.oneMore[0] - 6) {
    const t = sm(YOU_STOP_A, Q.tired[0] + 12, f), pant = Math.sin(f * 0.42);
    const lean = { ...LEAN_PICK, hip: [LEAN_PICK.hip[0], LEAN_PICK.hip[1] + pant * 3] as V, lean: LEAN_PICK.lean + pant * 2 };
    return { x: xA, pose: mixPose(REST, lean, t), hold: t < 0.5 ? "pick" : "lean" };
  }
  if (f < Q.digAgain) {
    const up = sm(Q.oneMore[0] - 6, Q.oneMore[0] + 10, f), ready = sm(Q.oneMore[1] - 6, Q.digAgain, f);
    const p = mixPose(mixPose(LEAN_PICK, { ...EMOTE.resolve(), head: -8 }, up), REST, ready);
    return { x: xA, pose: p, hold: up < 0.4 ? "lean" : "pick" };
  }
  if (f < YOU_STOP_B) return { x: digX(youD(f)), pose: swing((f - Q.digAgain) / per), hold: "pick" };
  if (f < Q.pause[0]) return { x: YOU_X_END, pose: REST, hold: "pick" };
  if (f < Q.tap) {
    // look at the glowing layer, lift the pick slowly over the head, hold one beat, then bring it straight down
    const [r0, r1] = Q.raise;
    const p = f < r0 ? mixPose(REST, LOOK_IN, sm(Q.pause[0], r0 - 2, f)) : f < Q.tap - 4 ? mixPose(LOOK_IN, OVERHEAD, sm(r0, r1, f)) : mixPose(OVERHEAD, CHOP, ease.in(clamp((f - (Q.tap - 4)) / 4)));
    return { x: YOU_X_END, pose: p, hold: "pick" };
  }
  const [c0, c1] = Q.celebrate, P = Q.hopPeriod;
  if (f < c0) return { x: YOU_X_END, pose: mixPose(CHOP, SHIELD, sm(Q.tap + 3, Q.tap + 14, f)), hold: f < Q.tap + 12 ? "pick" : null };
  if (f < c1) {
    const hop = POSES.celebrate((4 * Math.PI * (f - c0)) / P);
    return { x: YOU_X_END, pose: mixPose(SHIELD, hop, sm(c0, c0 + 5, f)), hold: null };
  }
  const [w0, w1] = Q.walkOut;
  if (f < w1) {
    const d = (YOU_X_OUT - YOU_X_END) * clamp((f - w0) / (w1 - w0));
    return { x: YOU_X_END + d, pose: mixPose(POSES.celebrate(4 * Math.PI * ((c1 - c0) / P)), walk(d / (2 * STRIDE * S)), sm(c1, w0 + 8, f)), hold: null };
  }
  return { x: YOU_X_OUT, pose: mixPose(walk((YOU_X_OUT - YOU_X_END) / (2 * STRIDE * S)), { ...OUT_LOOK, hip: [0, -H + Math.sin(f * 0.09) * 1.5] }, sm(Q.walkOut[1], Q.walkOut[1] + 12, f)), hold: null };
};

// ---------------------------------------------------------------- the bars over time
const effBars = (f: number) => ({ e: 1, p: lerp(0.5, 0, clamp(f / Q.effStop)) });
const youBars = (f: number) => ({
  e: f < Q.tired[0] ? 1 : f < Q.oneMore[0] ? lerp(1, 0.18, sm(Q.tired[0], Q.tired[0] + 24, f)) : lerp(0.18, 1, sm(Q.oneMore[0], Q.oneMore[0] + 24, f)),
  p: 1,
  merge: sm(Q.merge[0], Q.merge[1], f),
});

// ---------------------------------------------------------------- camera
const camKeys = (): CamKey[] => [
  { f: 0, x: 540, y: 960, z: 1 },
  { f: 138, x: 540, y: 960, z: 1 },
  // EFFORT: close, and far enough right to see the sun behind his last thin layer
  { f: 158, x: 930, y: 560, z: 1.55, e: "inOut" },
  { f: 208, x: 925, y: 566, z: 1.6, e: "inOut" },
  // he walks off left; the camera follows him, then cranes down past PATIENCE to YOU
  { f: 246, x: 760, y: 600, z: 1.42, e: "inOut" },
  { f: 288, x: 700, y: 960, z: 1.4, e: "inOut" },
  { f: 326, x: 760, y: 1380, z: 1.95, e: "inOut" },
  { f: 430, x: 790, y: 1380, z: 2.0, e: "inOut" },
  { f: 578, x: 900, y: 1385, z: 2.0, e: "inOut" },
  { f: 603, x: 905, y: 1370, z: 1.9, e: "inOut" },
  // the blow: pull back to see the hole, YOU and the sun
  { f: Q.pullBack[1], x: 990, y: 1330, z: 1.32, e: "out" },
  { f: 690, x: 1000, y: 1330, z: 1.28, e: "inOut" },
  // the two behind
  { f: 706, x: 455, y: 780, z: 1.22, e: "inOut" },
  { f: 770, x: 460, y: 790, z: 1.26, e: "inOut" },
  { f: 790, x: 700, y: 990, z: 0.82, e: "inOut" },
];
/** world labels + bars show only in the wide shots */
const labelsA = (f: number) => Math.max(1 - sm(132, 146, f), sm(690, 704, f));

/** sunlight leaking through the cracked thin end into the tunnel (soft beams) */
const LightLeak: React.FC<{ f: number; k: number; d: number }> = ({ f, k, d }) => {
  const a = clamp((d - 0.6) / 0.35);
  if (a <= 0) return null;
  const E = endX(d), y = hitY(k);
  return (
    <g style={{ mixBlendMode: "screen" }}>
      {[-70, -30, 10, 50, 90].map((o, i) => {
        const fl = 0.75 + 0.25 * Math.sin(f * 0.07 + i * 1.7), y0 = y + o * 0.6, len = 520 + i * 40;
        return <path key={i} d={`M${E - 20} ${y0 - 8} L${E - len} ${y0 + o * 1.4 - 40} L${E - len} ${y0 + o * 1.4 + 40} L${E - 20} ${y0 + 8} Z`} fill="url(#ic-leak)" opacity={a * 0.5 * fl} />;
      })}
      <Glow at={[E - 10, y]} r={120 + 60 * a} color="#ffe6ae" a={0.5 * a} />
    </g>
  );
};

export const IceScene: React.FC<{ f: number }> = ({ f }) => {
  const day = daylight(f);
  const through = f >= Q.tap;
  const open = sm(Q.tap, Q.tap + 30, f);
  const dE = effD(f), dY = youD(f);
  const ef = effortFig(f), pf = patFig(f), yf = youFig(f);
  const frost = sm(Q.lieDown[1], Q.patSay2[1], f);
  const eb = effBars(f), yb = youBars(f);
  const recentY = YH.filter((h) => f >= h && f < h + 26);
  const recentE = EH.filter((h) => f >= h && f < h + 22);
  const la = labelsA(f);
  const youLook: HeroLook = through ? { ...LOOK_WHITE, glow: 0.5 + 0.3 * open, glowColor: "#ffd98a" } : LOOK_WHITE;
  const matLen = (MAT_X1 - MAT_X0) * sm(Q.matRoll[0] + 6, Q.matRoll[1], f);
  return (
    <Cam f={f} keys={camKeys()} kicks={[{ f: Q.tap, amp: 26, dur: 16 }, ...YB.map((h) => ({ f: h, amp: 3, dur: 6 }))]} drift={3} blur={f > Q.pause[0] && f < Q.tap + 24 ? 0.12 : 0.4}>
      <Outside f={f} day={day} open={open} />
      <Mountain />
      <Tunnel k={0} day={day} d={dE} through={false} />
      <Tunnel k={1} day={day} d={0} through={false} />
      <Tunnel k={2} day={day} d={dY} through={through} />
      {/* sunlight pouring into YOU's tunnel once it is open */}
      {through && <rect x={-900} y={LANES[2]} width={BACK + 900} height={LH} fill="url(#ic-warm)" opacity={0.75 * open} />}
      <Plug f={f} k={0} d={dE} through={false} day={day} />
      <Plug f={f} k={1} d={0} through={false} day={day} />
      <Plug f={f} k={2} d={dY} through={through} day={day} extra={PAUSE_CRACKS} />
      <LightLeak f={f} k={0} d={dE} />
      {!through && <LightLeak f={f} k={2} d={dY} />}
      {LANES.map((y, k) => <rect key={k} x={-900} y={y + LH - 6} width={BACK + 900} height={12} fill="#05080d" />)}

      {/* lane 0: EFFORT */}
      {f >= Q.effThrow + 6 && pickOnGround(EFF_X + 150, floorOf(0) - 8, 10)}
      {ef && <Hero x={ef.x} y={floorOf(0)} s={S} pose={ef.pose} flip={ef.flip} look={LOOK_GREY} hold={ef.pick ? pick : undefined} />}
      {recentE.map((h) => <Particles key={h} f={f} f0={h} n={8} at={[endX(effD(h + 3)) - 6, hitY(0)]} seed={50 + h} speed={[4, 10]} dir={-60} cone={70} gravity={0.5} life={[14, 22]} draw={drawShard} />)}

      {/* lane 1: PATIENCE on his mat; his pick unused against the wall */}
      {pickOnGround(WALL - 36, floorOf(1) - 70, -72)}
      {matLen > 1 && <g><rect x={MAT_X0} y={floorOf(1) - 12} width={matLen} height={12} rx={4} fill="#6d8796" stroke={INK} strokeWidth={3} />{Array.from({ length: Math.floor(matLen / 40) }, (_, i) => <line key={i} x1={MAT_X0 + 20 + i * 40} y1={floorOf(1) - 11} x2={MAT_X0 + 20 + i * 40} y2={floorOf(1) - 1} stroke="#4f6573" strokeWidth={3} />)}</g>}
      {f < Q.matRoll[1] + 2 && (() => {
        const r = 8 + 20 * Math.sqrt(1 - matLen / (MAT_X1 - MAT_X0)), carried = !!pf.roll;
        const cx = carried ? pf.x + 40 : MAT_X0 + matLen, cy = carried ? floorOf(1) - 190 : floorOf(1) - r;
        return <g transform={`rotate(${carried ? 0 : matLen * 2.2} ${cx} ${cy})`}><circle cx={cx} cy={cy} r={r} fill="#6d8796" stroke={INK} strokeWidth={3} /><path d={`M${cx} ${cy} m-${r * 0.5} 0 a${r * 0.5} ${r * 0.5} 0 1 1 ${r * 0.5} ${r * 0.5}`} fill="none" stroke="#4f6573" strokeWidth={3} /></g>;
      })()}
      <Hero x={pf.x} y={floorOf(1)} s={S} pose={pf.pose} flip={pf.flip} look={frostLook(frost)} shadow={f > Q.lieDown[1] ? 0.2 : 0.35} hold={(j) => <g>
        {frost > 0.25 && <path d={`M${j.head[0] - 30} ${j.head[1] - 18} q30 -26 60 0 l-6 8 q-24 -16 -48 0 z`} fill="#eef9ff" opacity={frost} transform={`rotate(${f > Q.lieDown[1] && f < 640 ? -80 : 0} ${j.head[0]} ${j.head[1]})`} />}
        {frost > 0.5 && [0, 1, 2].map((i) => <path key={i} d={`M${j.wN[0] - 8 + i * 8} ${j.wN[1] + 6} l4 ${10 + i * 6} l4 ${-10 - i * 6}`} fill="#dff4ff" opacity={frost} />)}
      </g>} />
      {frost > 0.6 && f < 650 && <rect x={PAT_X1 - 190} y={floorOf(1) - 96} width={400} height={92} rx={30} fill="#bfeaff" opacity={(frost - 0.6) * 0.8 * (1 - sm(636, 650, f))} stroke="#e8f8ff" strokeWidth={4} />}
      {f >= 636 && f < 680 && <Particles f={f} f0={638} n={22} at={[PAT_X1, floorOf(1) - 60]} seed={88} speed={[3, 9]} dir={0} cone={160} gravity={0.5} life={[18, 30]} draw={drawShard} />}

      {/* lane 2: YOU */}
      {f >= Q.tap + 12 && pickOnGround(YOU_X_END + 120, floorOf(2) - 8, 6)}
      <Hero x={yf.x} y={floorOf(2)} s={S} pose={yf.pose} look={youLook} hold={yf.hold === "pick" ? pick : yf.hold === "lean" ? pickLean : undefined} />
      {recentY.map((h) => <Particles key={h} f={f} f0={h} n={h >= Q.digAgain ? 14 : 9} at={[endX(youD(h + 3)) - 6, hitY(2)]} seed={h} speed={[4, 12]} dir={-65} cone={80} gravity={0.5} life={[14, 26]} draw={drawShard} />)}
      {/* the tap: the last layer goes */}
      {f >= Q.tap && f < Q.tap + 90 && <g>
        <Particles f={f} f0={Q.tap} n={110} at={[endX(D_B) + 10, hitY(2)]} seed={77} speed={[5, 22]} dir={80} cone={150} gravity={0.35} drag={0.97} life={[30, 60]} spin={10} size={[0.7, 2.0]} draw={drawShard} />
        <Particles f={f} f0={Q.tap} n={40} at={[endX(D_B), hitY(2)]} seed={78} speed={[3, 10]} dir={-80} cone={60} gravity={0.45} life={[24, 40]} draw={drawShard} />
      </g>}
      {through && <Rays f={f} at={[BACK + 20, hitY(2)]} n={18} len={1600} a={0.35 + 0.6 * (1 - sm(Q.tap + 20, Q.tap + 70, f))} color="#ffe6a8" />}
      {through && <Glow at={[BACK, hitY(2)]} r={420 + 200 * open} color={GOLD} a={0.35 + 0.4 * (1 - sm(Q.tap + 20, Q.tap + 80, f))} />}

      {/* labels and bars (wide shots only) */}
      {la > 0.01 && <g opacity={la}>
        <Label x={COLX} y={LANES[0] + 62} s="EFFORT" />
        <Label x={COLX} y={LANES[1] + 62} s="PATIENCE" />
        <Label x={COLX} y={LANES[2] + 62} s="YOU" sub="EFFORT + PATIENCE" white />
        <Meters x={COLX + 90} y={LANES[0] + 160} e={eb.e} p={eb.p} f={f} s={1.5} />
        <Meters x={COLX + 90} y={LANES[1] + 160} e={0} p={1} f={f} s={1.5} />
        <Meters x={COLX + 90} y={LANES[2] + 190} e={yb.e} p={yb.p} merge={yb.merge} f={f} s={1.5} />
      </g>}

      {/* speech */}
      <Bubble f={f} a={Q.patSay[0]} b={Q.patSay[1]} at={[560, LANES[1] + 150]} tip={[440, LANES[1] + 290]} s="It'll melt soon. No rush." fs={32} />
      <Bubble f={f} a={Q.effSay[0]} b={Q.effSay[1]} at={[860, LANES[0] + 100]} tip={[EFF_X + 30, LANES[0] + 170]} s="Not working. Wrong spot." fs={30} />
      <Bubble f={f} a={Q.patSay2[0]} b={Q.patSay2[1]} at={[580, LANES[1] + 160]} tip={[470, LANES[1] + 290]} s="Any day now..." fs={34} />
      <Bubble f={f} a={Q.tiredSay[0]} b={Q.tiredSay[1]} at={[540, LANES[2] + 64]} tip={[digX(D_A) + 30, LANES[2] + 120]} s="So tired..." fs={30} />
      <Bubble f={f} a={Q.oneMore[0]} b={Q.oneMore[1]} at={[560, LANES[2] + 64]} tip={[digX(D_A) + 40, LANES[2] + 120]} s="One more." fs={32} />
      <Bubble f={f} a={Q.regretE[0]} b={Q.regretE[1]} at={[560, LANES[0] + 96]} tip={[EFF_SIT_X + 60, LANES[0] + 180]} s="Why didn't I keep going?" fs={32} />
      <Bubble f={f} a={Q.regretP[0]} b={Q.regretP[1]} at={[600, LANES[1] + 96]} tip={[PAT_X1 + 50, LANES[1] + 180]} s="Why didn't I even try?" fs={32} />
    </Cam>
  );
};

// ---------------------------------------------------------------- screen words: title, day counter, YOU's bars, last line
export const IceWords: React.FC<{ f: number }> = ({ f }) => {
  const st = { stroke: "#000", strokeWidth: 12, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };
  const titleA = 1 - sm(128, 146, f);
  const day = dayAt(f);
  const wide = f < 146;
  const yb = youBars(f);
  const barsA = sm(318, 328, f) * (1 - sm(682, 694, f));
  return (
    <g fontFamily={COND} textAnchor="middle" letterSpacing={2}>
      <Flash f={f} at={Q.tap} dur={9} color="#fff6d8" />
      {titleA > 0 && <g opacity={titleA}>
        <text x={540} y={118} fontSize={88} fill={WHITE} {...st}>EFFORT + PATIENCE</text>
        <text x={540} y={214} fontSize={88} {...st}><tspan fill={WHITE}>= </tspan><tspan fill={GOLD}>BREAKTHROUGH</tspan></text>
      </g>}
      {f < Q.regret[0] && <g transform={`translate(${wide ? 540 : 800} ${wide ? 290 : 300})`}>
        <rect x={-110} y={-36} width={220} height={58} rx={14} fill="#000" opacity={0.65} />
        <text x={0} y={10} fontSize={44} fill={day > DAYS ? GOLD : WHITE}>DAY {day}</text>
      </g>}
      {barsA > 0 && <g opacity={barsA}><Meters x={520} y={1450} e={yb.e} p={yb.p} merge={yb.merge} f={f} s={1.7} /></g>}
      {f >= Q.line && <g opacity={sm(Q.line, Q.line + 10, f)}>
        <text x={540} y={118} fontSize={88} fill={WHITE} {...st}>IT WAS WORKING</text>
        <text x={540} y={214} fontSize={88} fill={GOLD} {...st}>THE WHOLE TIME.</text>
      </g>}
    </g>
  );
};

export const IceDefs: React.FC = () => (
  <defs>
    <linearGradient id="ic-ice" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#ffffff" stopOpacity={0.35} /><stop offset="50%" stopColor={ICE} stopOpacity={0.05} /><stop offset="100%" stopColor="#ffffff" stopOpacity={0.25} /></linearGradient>
    <linearGradient id="ic-cave" x1="1" y1="0" x2="0" y2="0"><stop offset="0%" stopColor="#3f8fbf" stopOpacity={0.9} /><stop offset="60%" stopColor="#173149" stopOpacity={0.4} /><stop offset="100%" stopColor="#0d1a2a" stopOpacity={0} /></linearGradient>
    <linearGradient id="ic-warm" x1="1" y1="0" x2="0" y2="0"><stop offset="0%" stopColor="#ffd98a" stopOpacity={0.95} /><stop offset="45%" stopColor="#ffcf7a" stopOpacity={0.35} /><stop offset="100%" stopColor="#ffcf7a" stopOpacity={0.05} /></linearGradient>
    <linearGradient id="ic-leak" x1="1" y1="0" x2="0" y2="0"><stop offset="0%" stopColor="#ffe6ae" stopOpacity={0.9} /><stop offset="100%" stopColor="#ffe6ae" stopOpacity={0} /></linearGradient>
    <linearGradient id="ic-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5d86c4" /><stop offset="55%" stopColor="#f2c98a" /><stop offset="75%" stopColor="#f7dfae" /><stop offset="100%" stopColor="#f2d39a" /></linearGradient>
  </defs>
);
