// The enemies, each a giant RED word made physical (or a dim grey neon figure): the EXCUSES sofa (inflates out of the word, puffy
// cushion arms that wrap him, kicked away to land upside down), FAMILY + FRIENDS (grab him from behind, heels ploughing),
// the FAILED rubber stamp (handle, block, rubber pad, shadow), and his grey self at the gate (shatters into ash on the drop).
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { BONE, HIP_H, POSES, Pose, mixPose, solvePose, walk, STRIDE } from "../../kit/hero";
import { springF } from "../../kit/motion";
import { NeonFig } from "../power/neon";
import {
  DROP, GREY_X, GX, LT, S, SEAT_Y, SLAMS, SLAM_X, SX, T_HOLD, T_KICK, T_LOSE, runP, sm, youJ, youState, youWorld,
} from "./you";
import { RED, SERIF } from "./world";

const H = HIP_H, AR = BONE.uArm + BONE.fArm;
const MAROON = "#2a0b0e", MAROON2 = "#3d1216", SEAM = "#7a1c1c";

// ---------------------------------------------------------------- EXCUSES: the sofa
export const SOFA_IN = 136;
export const SOFA_REST = SX + 1000;
/** inflation 0..~1.1 (spring) */
const inflate = (t: number) => (t < SOFA_IN ? 0 : springF(t, SOFA_IN + 4, 0.45, 1.8));
/** after the kick: flies off tumbling, lands upside down behind the road */
export const sofaPose = (t: number) => {
  const u = clamp((t - T_KICK) / 24);
  if (t < T_KICK) return { cx: SX, cy: -280, rot: 0, k: 1, landed: false };
  const e = ease.out(u);
  const cy = lerp(-280, -262, u) - 560 * Math.sin(Math.PI * Math.min(1, u * 1.05));
  return { cx: lerp(SX, SOFA_REST, e), cy, rot: 180 * ease.inOut(u), k: lerp(1, 0.42, ease.inOut(u)), landed: u >= 1 };
};
const outline = (d: string, key: string, w = 4, a = 1) => (
  <g key={key} fill="none" strokeLinejoin="round" strokeLinecap="round">
    <path d={d} stroke={RED} strokeWidth={w * 3.2} opacity={0.32 * a} filter="url(#pw-b6)" />
    <path d={d} stroke={RED} strokeWidth={w} opacity={a} />
    <path d={d} stroke="#ffb0a0" strokeWidth={w * 0.3} opacity={0.8 * a} />
  </g>
);
const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y} L${x + w - r} ${y} Q${x + w} ${y} ${x + w} ${y + r} L${x + w} ${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} L${x + r} ${y + h} Q${x} ${y + h} ${x} ${y + h - r} L${x} ${y + r} Q${x} ${y} ${x + r} ${y}Z`;
const LETTERS = "EXCUSES".split("");
/** the sofa drawn in its own local frame (origin = road under its centre). part: back (behind YOU) / front (over YOU) / all */
const SofaBody: React.FC<{ t: number; part: "back" | "front" | "all"; inf: number }> = ({ t, part, inf }) => {
  const back = part !== "front", front = part !== "back";
  const out: React.ReactNode[] = [];
  const body = clamp(inf * 1.4 - 0.15); // the cushions puff up a beat after the letters
  const inSeat = t >= 168 && t < 244;
  if (back) {
    // legs
    [-410, -150, 150, 410].forEach((x, i) => out.push(<path key={`leg${i}`} d={`M${x - 16} -26 L${x + 16} -26 L${x + 10} 0 L${x - 10} 0Z`} fill="#140507" stroke={SEAM} strokeWidth={2} />));
    // backrest pad + seat top face
    const bp = rr(-360, -400, 720, 170, 46);
    out.push(<path key="bp" d={bp} fill={MAROON} />, outline(bp, "bpo", 4, body));
    [-120, 120].forEach((x, i) => out.push(<path key={`bs${i}`} d={`M${x} -392 Q${x + 6} -320 ${x} -236`} stroke={SEAM} strokeWidth={4} fill="none" />));
    const st = rr(-360, -252, 720, 60, 26);
    out.push(<path key="st" d={st} fill={MAROON2} />, outline(st, "sto", 3, body));
    // the word itself = the inflated letters standing on the backrest
    out.push(
      <g key="word" transform={`translate(0 -396)`}>
        <text x={0} y={0} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={152} letterSpacing={2} fill={RED} filter="url(#pw-b16)" opacity={inSeat ? 0.3 : 0.55}>EXCUSES</text>
        <text x={0} y={0} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={152} letterSpacing={2} fill={inSeat ? "#8e1a16" : "#d82a22"} stroke="#5a0c10" strokeWidth={22 * body + 4} strokeLinejoin="round" paintOrder="stroke">EXCUSES</text>
        <text x={0} y={0} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={152} letterSpacing={2} fill="none" stroke="#ffb0a0" strokeWidth={2} opacity={0.7}>EXCUSES</text>
        {/* soft highlights: they are cushions */}
        {LETTERS.map((_, i) => <ellipse key={i} cx={-318 + i * 106} cy={-92} rx={22} ry={9} fill="#ff8a7a" opacity={0.35 * body} />)}
      </g>,
    );
  }
  if (front) {
    // seat front face (YOU sinks behind it) + the two roll arms
    const sf = rr(-360, -206, 720, 182, 30);
    out.push(<path key="sf" d={sf} fill={MAROON} />, outline(sf, "sfo", 4, body));
    out.push(<path key="sfs" d="M0 -196 L0 -34" stroke={SEAM} strokeWidth={4} />);
    out.push(<path key="pip" d="M-340 -190 Q0 -170 340 -190" stroke="#5a1a1e" strokeWidth={3} fill="none" />);
    for (const s of [-1, 1]) {
      const a = rr(s < 0 ? -470 : 350, -350, 120, 326, 58);
      out.push(<path key={`arm${s}`} d={a} fill={MAROON2} />, outline(a, `armo${s}`, 4, body));
      out.push(<ellipse key={`armc${s}`} cx={s * 410} cy={-300} rx={36} ry={30} fill="none" stroke={SEAM} strokeWidth={4} />);
    }
  }
  void t;
  return <g>{out}</g>;
};
export const Sofa: React.FC<{ t: number; part: "back" | "front" }> = ({ t, part }) => {
  if (t < SOFA_IN - 4) return null;
  const sp = sofaPose(t);
  if (sp.rot !== 0 && part === "front") return null; // after the kick it is drawn whole, behind
  const inf = inflate(t);
  // before it inflates: the plain red word drops onto the road ahead
  const pre = clamp((t - (SOFA_IN - 4)) / 6);
  const k = lerp(0.34, 1, clamp(inf)) * (inf > 1 ? 1 + (inf - 1) * 0.6 : 1);
  const sx = k * (1 + 0.04 * Math.sin(t * 0.5) * (1 - sm(150, 170, t))), sy = k;
  return (
    <g opacity={pre * (1 - 0.6 * sm(T_KICK + 20, T_KICK + 34, t))} transform={`translate(${sp.cx.toFixed(1)} ${sp.cy.toFixed(1)}) rotate(${sp.rot.toFixed(1)}) scale(${(sp.k * sx).toFixed(4)} ${(sp.k * sy).toFixed(4)}) translate(0 280)`}>
      <SofaBody t={t} part={sp.rot !== 0 ? "all" : part} inf={inf} />
    </g>
  );
};
/** the cushion arms: shoot out of the seat, wrap his waist and chest, stretch, then tear */
export const Tendrils: React.FC<{ t: number }> = ({ t }) => {
  if (t < 160 || t > 250) return null;
  const st = youState(t), j = youJ(st);
  const chest = youWorld(st, [lerp(j.hip[0], j.sh[0], 0.62), lerp(j.hip[1], j.sh[1], 0.62)]);
  const waist = youWorld(st, [lerp(j.hip[0], j.sh[0], 0.18), lerp(j.hip[1], j.sh[1], 0.18)]);
  const grow = ease.out(clamp((t - 160) / 6)), snap = clamp((t - 238) / 7);
  const len = grow * (1 - ease.in(snap));
  if (len <= 0.01) return null;
  const arms: { a: V; c: V; b: V; w: number }[] = [
    { a: [chest[0] - 190, SEAT_Y - 6], c: [chest[0] + 150, chest[1] + 40], b: [chest[0] - 46, chest[1] - 14], w: 50 },
    { a: [waist[0] + 210, SEAT_Y - 6], c: [waist[0] - 150, waist[1] + 10], b: [waist[0] + 40, waist[1] - 30], w: 46 },
  ];
  return (
    <g>
      {arms.map((m, i) => {
        const d = `M${m.a[0]} ${m.a[1]} Q${m.c[0]} ${m.c[1]} ${m.b[0]} ${m.b[1]}`;
        const da = { pathLength: 1, strokeDasharray: `${len.toFixed(3)} 2` } as const;
        return (
          <g key={i} fill="none" strokeLinecap="round">
            <path d={d} {...da} stroke={RED} strokeWidth={m.w + 16} opacity={0.3} filter="url(#pw-b6)" />
            <path d={d} {...da} stroke={RED} strokeWidth={m.w + 6} />
            <path d={d} {...da} stroke={MAROON2} strokeWidth={m.w} />
            <path d={d} {...da} stroke="#6a2328" strokeWidth={8} transform="translate(0 -9)" />
          </g>
        );
      })}
      {/* stuffing bursting out where they tear */}
      {snap > 0 && snap < 1 && Array.from({ length: 14 }, (_, k) => {
        const p = arms[k % 2].b, a = hash(k * 3.3) * Math.PI * 2, r = 30 + 160 * ease.out(snap) * hash(k);
        return <circle key={k} cx={p[0] + Math.cos(a) * r} cy={p[1] + Math.sin(a) * r - 40 * snap} r={7 + 6 * hash(k * 2)} fill="#e8dcd6" opacity={0.8 * (1 - snap)} />;
      })}
    </g>
  );
};

// ---------------------------------------------------------------- THEM: FAMILY + FRIENDS
type TS = { x: number; y: number; pose: Pose; s: number; op: number };
const PULL = (t: number, i: number): Pose => ({ hip: [14, -H + 34], lean: -26 + 2 * Math.sin(t * 0.3 + i), head: -4, hN: [60, 20], hF: [50, 30], elbow: 1, fN: [78, 4], fF: [-24, 0] });
const SIT = (t: number, i: number): Pose => ({ hip: [0, -22], lean: -16, head: 34 + Math.sin(t * 0.05 + i) * 3, hN: [-40, 118], hF: [-62, 112], elbow: 1, fN: [128, 0], fF: [108, -4] });
const OFF = [420, 172]; // behind YOU: FAMILY holds his arm, FRIENDS his waist
const S_T = [S * 0.98, S * 0.95];
const handLocal = (x: number, y: number, s: number, p: Pose, w: V): V => { const sh = solvePose(p).sh; return [(w[0] - x) / s - sh[0], (w[1] - y) / s - sh[1]]; };
export const themState = (i: number, t: number): TS | null => {
  if (t < 250) return null;
  const s = S_T[i], dy = i === 1 ? -12 : -4;
  const you = youState(Math.min(t, T_LOSE)), j = youJ(you);
  const target = (tt: number) => youState(tt).x - OFF[i];
  if (t < T_HOLD) {
    const x = target(t) - 900 * (1 - ease.out((t - 250) / (T_HOLD - 250)));
    return { x, y: dy, pose: runP(x * 1.3 + i * 140), s, op: sm(250, 258, t) };
  }
  if (t < T_LOSE) {
    const x = target(t), base = PULL(t, i);
    const grip = i === 1 ? youWorld(you, [lerp(j.hip[0], j.sh[0], 0.1), lerp(j.hip[1], j.sh[1], 0.1)]) : youWorld(you, j.wF);
    const hN = handLocal(x, dy, s, base, [grip[0] + 18, grip[1]]), hF = handLocal(x, dy, s, base, [grip[0] - 6, grip[1] + 10]);
    const into = sm(T_HOLD, T_HOLD + 4, t);
    const p = mixPose(runP(x * 1.3 + i * 140), { ...base, hN, hF }, into);
    return { x, y: dy, pose: p, s, op: 1 };
  }
  // they lose their grip and land sitting
  const x0 = target(T_LOSE), u = t - T_LOSE;
  const x = x0 - 30 * ease.out(clamp(u / 10));
  const p = u < 5 ? mixPose(PULL(t, i), POSES.fallBack(), ease.out(u / 5)) : mixPose(POSES.fallBack(), SIT(t, i), ease.out(clamp((u - 5) / 7)));
  return { x, y: dy, pose: p, s, op: 1 };
};
export const ThemFig: React.FC<{ i: number; t: number; dim?: number }> = ({ i, t, dim = 0 }) => {
  const st = themState(i, t);
  if (!st) return null;
  const label = { text: i === 0 ? "FAMILY" : "FRIENDS", color: "#b4b4bc", a: 1 - sm(640, 690, t) * 0.6 };
  return <NeonFig x={st.x} y={st.y} pose={st.pose} s={st.s} color="#7c7c85" core="#a9a9b1" glow={0.22 * (1 - dim)} op={st.op * (i === 1 ? 0.9 : 1) * (1 - 0.4 * dim)} label={label} />;
};
export const themHead = (i: number, t: number): V | null => {
  const st = themState(i, t);
  if (!st) return null;
  const j = solvePose(st.pose);
  return [st.x + j.head[0] * st.s, st.y + j.head[1] * st.s];
};
/** heels ploughing two furrows in the dirt + clods kicked up */
export const Furrows: React.FC<{ t: number }> = ({ t }) => {
  if (t < T_HOLD + 4) return null;
  const out: React.ReactNode[] = [];
  for (const i of [0, 1]) {
    const tt = Math.min(t, T_LOSE);
    const a = themState(i, T_HOLD + 4)!, b = themState(i, tt)!;
    const fa = a.x + a.pose.fN[0] * a.s, fb = b.x + b.pose.fN[0] * b.s;
    if (fb - fa < 4) continue;
    out.push(<path key={`f${i}`} d={`M${fa} ${-6 + i * 3} L${fb} ${-4 + i * 3}`} stroke="#060607" strokeWidth={9} strokeLinecap="round" />);
    out.push(<path key={`fh${i}`} d={`M${fa} ${-12 + i * 3} L${fb} ${-10 + i * 3}`} stroke="#4a4a54" strokeWidth={2} />);
    if (t < T_LOSE) for (let k = 0; k < 5; k++) {
      const ph = ((t * 0.7 + k * 7 + i * 3) % 14) / 14;
      out.push(<circle key={`c${i}${k}`} cx={fb + 10 - ph * 60 - k * 6} cy={-14 - Math.sin(ph * Math.PI) * (30 + 20 * hash(k))} r={4 + 3 * hash(k + i)} fill="#55555e" opacity={0.7 * (1 - ph)} />);
    }
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- FAILED: the stamp
const D = [7, 6, 6, 5, 5, 4, 4, 4];
const HOV = [1750, 1750, 1750, 1700, 1650, 1600, 1550, 1500];
const STAMP_W = 300;
export const stampState = (t: number): { x: number; h: number; sq: number } | null => {
  if (t < 380 || t > 556) return null;
  const n = SLAMS.length, X = (i: number) => SLAM_X[i] + 10;
  const ds = (i: number) => SLAMS[i] - D[i];
  if (t < ds(0)) return { x: X(0), h: lerp(2600, HOV[0], ease.out((t - 380) / (ds(0) - 380))), sq: 1 };
  for (let i = 0; i < n; i++) {
    if (t < SLAMS[i]) return { x: X(i), h: HOV[i] * (1 - ease.in((t - ds(i)) / D[i])), sq: 1 };
    const endPress = SLAMS[i] + LT;
    if (t < endPress) return { x: X(i), h: 0, sq: lerp(0.86, 1, ease.out((t - SLAMS[i]) / LT)) };
    if (i === n - 1) return { x: X(i), h: lerp(0, 2600, ease.in(clamp((t - endPress) / 9))), sq: 1 };
    if (t < ds(i + 1)) { const k = (t - endPress) / (ds(i + 1) - endPress); return { x: lerp(X(i), X(i + 1), ease.inOut(k)), h: HOV[i + 1] * ease.out(k), sq: 1 }; }
  }
  return null;
};
export const Stamp: React.FC<{ t: number; floor: number }> = ({ t, floor }) => {
  const s = stampState(t);
  if (!s) return null;
  const h = Math.max(s.h, floor);
  const sh = clamp(1 - h / 1600);
  return (
    <g>
      {/* its shadow on the road, sharper as it comes down */}
      <ellipse cx={s.x} cy={-22} rx={STAMP_W * (0.6 + 0.5 * sh)} ry={26} fill="#000" opacity={0.25 + 0.5 * sh * sh} filter="url(#pw-b6)" />
      <g transform={`translate(${s.x.toFixed(1)} ${(-h).toFixed(1)}) scale(1 ${s.sq.toFixed(3)})`}>
        {/* rubber pad */}
        <path d={rr(-STAMP_W + 8, -26, STAMP_W * 2 - 16, 26, 6)} fill="#b3211c" />
        <path d={rr(-STAMP_W + 8, -26, STAMP_W * 2 - 16, 26, 6)} fill="none" stroke="#ff6a5a" strokeWidth={2} />
        {/* the block with the word on its face */}
        <path d={rr(-STAMP_W, -210, STAMP_W * 2, 186, 18)} fill="#241011" />
        {outline(rr(-STAMP_W, -210, STAMP_W * 2, 186, 18), "blk", 5)}
        <path d={`M${-STAMP_W + 20} -196 L${STAMP_W - 20} -196`} stroke="#4a1e20" strokeWidth={5} />
        <text x={0} y={-66} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={132} letterSpacing={6} fill={RED} filter="url(#pw-b16)" opacity={0.7}>FAILED</text>
        <text x={0} y={-66} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={132} letterSpacing={6} fill="#e8302a" stroke="#ffb0a0" strokeWidth={1.5}>FAILED</text>
        {/* neck + knob (dark wood, red rim light) */}
        <path d="M-56 -210 L56 -210 L44 -360 L-44 -360Z" fill="#1c1012" stroke="#6a2024" strokeWidth={3} />
        <ellipse cx={0} cy={-420} rx={150} ry={82} fill="#1f1214" />
        {outline("M-150 -420 A150 82 0 0 1 150 -420 A150 82 0 0 1 -150 -420", "knob", 4)}
        <ellipse cx={-50} cy={-452} rx={50} ry={16} fill="#5a2a2e" opacity={0.6} />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- the grey self at the gate
const BLOCK = (t: number): Pose => ({ hip: [0, -H + Math.sin(t * 0.12) * 1.5], lean: -3, head: 8, hN: [AR - 8, -8 + Math.sin(t * 0.2) * 3], hF: [-(AR - 8), -8], elbow: 1, fN: [40, 0], fF: [-40, 0] });
export const greyState = (t: number): { x: number; pose: Pose; op: number } | null => {
  if (t < 548 || t >= DROP) return null;
  const k = sm(548, 566, t), x = lerp(GX - 20, GREY_X, k);
  const w = walk((GX - 20 - x) / (2 * STRIDE * 0.8 * S), 0.8);
  const p = t < 562 ? w : mixPose(w, BLOCK(t), sm(562, 572, t));
  return { x, pose: p, op: sm(548, 562, t) };
};
export const GreySelf: React.FC<{ t: number }> = ({ t }) => {
  const g = greyState(t);
  if (!g) return null;
  return <NeonFig x={g.x} y={0} pose={g.pose} s={S} flip color="#9d9da6" core="#d9d9df" glow={0.35} op={g.op} label={{ text: "YOU", color: "#a9a9b2", a: sm(560, 572, t) }} />;
};
export const greyHead = (t: number): V => { const g = greyState(Math.min(t, DROP - 1)) ?? { x: GREY_X, pose: BLOCK(t) }; const j = solvePose(g.pose); return [g.x - j.head[0] * S, j.head[1] * S]; };
/** the shatter: the grey figure breaks into ash + sparks blown back down the road by the light from the gate */
const SHARDS = (() => {
  const p = BLOCK(DROP - 1), j = solvePose(p);
  const segs: [V, V][] = [[j.hip, j.kN], [j.kN, j.aN], [j.hip, j.kF], [j.kF, j.aF], [j.hip, j.sh], [j.sh, j.eN], [j.eN, j.wN], [j.sh, j.eF], [j.eF, j.wF], [j.sh, j.head]];
  const out: { p: V; v: V; spark: boolean; life: number; r: number }[] = [];
  for (let k = 0; k < 170; k++) {
    const sg = segs[k % segs.length], u = hash(k * 1.7), q: V = [lerp(sg[0][0], sg[1][0], u), lerp(sg[0][1], sg[1][1], u)];
    if (k % segs.length === 9) { const a = hash(k) * Math.PI * 2; q[0] = j.head[0] + Math.cos(a) * BONE.head; q[1] = j.head[1] + Math.sin(a) * BONE.head; }
    const w: V = [GREY_X - q[0] * S, q[1] * S];
    out.push({ p: w, v: [-(3 + 12 * hash(k * 3.1)), -(1 + 6 * hash(k * 5.3)) + (hash(k * 7) - 0.5) * 3], spark: k % 4 === 0, life: 34 + 70 * hash(k * 2.3), r: 2.5 + 5 * hash(k * 4.1) });
  }
  return out;
})();
export const Shatter: React.FC<{ t: number }> = ({ t }) => {
  const d = t - DROP;
  if (d < 0 || d > 110) return null;
  return (
    <g>
      {d < 8 && <circle cx={GREY_X} cy={-300} r={80 + 400 * ease.out(d / 8)} fill="none" stroke="#fff3d6" strokeWidth={18 * (1 - d / 8)} opacity={0.6 * (1 - d / 8)} filter="url(#pw-b4)" />}
      {SHARDS.map((s, k) => {
        if (d > s.life) return null;
        const a = 1 - d / s.life, drag = 1 - Math.exp(-d / 26);
        const x = s.p[0] + s.v[0] * 26 * drag - d * 1.2, y = s.p[1] + s.v[1] * 26 * drag - d * 0.4 + Math.sin(d * 0.2 + k) * 6;
        return s.spark
          ? <circle key={k} cx={x} cy={y} r={s.r * 0.8} fill="#ffe2a0" opacity={a} filter={k % 8 === 0 ? "url(#pw-b4)" : undefined} />
          : <rect key={k} x={x} y={y} width={s.r * 1.6} height={s.r} fill={k % 3 ? "#8e8e98" : "#5e5e66"} opacity={a * 0.9} transform={`rotate(${(d * 8 + k * 37) % 360} ${x} ${y})`} />;
      })}
    </g>
  );
};
