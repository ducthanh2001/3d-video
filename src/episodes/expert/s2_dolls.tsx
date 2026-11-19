// Scene 2 (dolls, object-only) of "Every expert was once a beginner." 210 f (7 s). Quote: "Open up any expert." / "There's a beginner
// inside." (flip 117). Real two-piece wooden nesting dolls (matryoshka) on a dark table under one spotlight, front view, no faces (the
// face area is a plain painted oval). Paint goes from full gold lacquer (EXPERT) to bare wood (BEGINNER): GOLD = expertise, wood = beginner.
// Dolls k = 0..5: EXPERT (gold, laurel wreath, medal) -> DAY 3,000 -> DAY 1,000 -> DAY 365 -> DAY 30 -> BEGINNER (bare wood, white
// paper label, crooked, trembling). Each is 0.74x the one before.
// t 0-22    EXPERT doll, big, under the spotlight (slow push). Its top half wiggles (16-22).
// t 22/41/60/79 (beats) an opening: the top half lifts off by itself (0-6 f), arcs to the right and sets down on the table with a wobble
//           (+5..+15); the doll inside rises out of the bottom half (+3..+9), the bottom half slides left (+7..+15), the inner doll drops
//           onto the table (+15) with a small wobble. The camera pushes in one step (+5..+17) so the new doll is as big as the last.
// t 98-117  DAY 30 is stuck: its top creaks, jitters and lifts a crack (the bare-wood head peeks through the gap)...
// t 117     FLIP: it pops off (overshoot) and this last opening plays 1.4x faster: the TINIEST doll rises out (118-123, its white
//           "BEGINNER" label clears the rim by ~122) and lands at 128: bare wood, a little crooked, trembling. Camera pushes onto it
//           (120-133); the spotlight narrows onto it (119-134); hold 128-136.
// t 136     sudden PULL-BACK (expo burst, 136-152): the whole row of opened halves on the table, gold on the outside, the beginner in the
//           middle. 155-178 tilt up: the table stands under a wall of shelves; compartment lights switch on in a cascade (158-178, gold):
//           12 big gold expert dolls labelled CHEF, PILOT, DOCTOR, CHAMPION, ... each opened, a tiny bare-wood beginner standing between
//           its halves. 178-210 steady hold (slow drift); the shell whips out at the end.
// No shake. Camera: slow push 0-22 | 5 eased push-in steps (27-39, 46-58, 65-77, 84-96, 120-133) | burst pull-back 136-152 | tilt up
// 155-178 | hold.
// Sound cues (local frames): low room tone + spotlight hum 0-210 · wood wiggle/creak 16 · top-half pops (hollow wooden "tock") 22, 41,
//   60, 79 · soft whoosh of each camera push 27, 46, 65, 84, 120 · wood clacks as pieces land: tops 37, 56, 75, 94; bottoms stop 36, 55,
//   74, 93; inner doll lands 37, 56, 75, 94 · struggle creak + rattle 98-117 · POP + reveal hit 117 · last clacks 128 (top, bottom
//   and the beginner landing together) · tiny wooden tremble rattle 128-136 · spotlight narrowing hum 119-134 · big pull-back whoosh 136 · light switches clicking on in a cascade 158-178 + warm gold
//   swell 160-185 · hold 185-210.
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { Glow } from "../../kit/fx";
import { inertia } from "../../kit/motion";
import { INK } from "./common";

const CY = 1290;
const BLACK = '"Segoe UI Black", "Segoe UI", Arial, sans-serif';
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
const hx = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const h2 = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, "0");
const mc = (a: string, b: string, u: number) => { const A = hx(a), B = hx(b), k = clamp(u); return `#${h2(lerp(A[0], B[0], k))}${h2(lerp(A[1], B[1], k))}${h2(lerp(A[2], B[2], k))}`; };

// ---------------------------------------------------------------- the dolls
const GOLD_B = "#d4a032", GOLD_L = "#ffe28c", GOLD_D = "#6a460a";
const WOOD_B = "#a88660", WOOD_L = "#cdb08a", WOOD_D = "#5e4630";
type Paint = { g: number; label: string };
const PAINT: Paint[] = [
  { g: 1, label: "EXPERT" }, { g: 0.8, label: "DAY 3,000" }, { g: 0.58, label: "DAY 1,000" },
  { g: 0.36, label: "DAY 365" }, { g: 0.16, label: "DAY 30" }, { g: 0, label: "BEGINNER" },
];
const HS = [0, 1, 2, 3, 4, 5].map((k) => 900 * Math.pow(0.74, k));
const OPEN = [22.1, 41.1, 60.1, 79.1, 117.2];
const SPLIT = 0.45, W_SPLIT = 0.369, RIM_RY = 0.17;
const halfW = (H: number) => 0.41 * H;
/** where the opened halves of doll k end up: bottom at -D[k], top at +D[k] */
const D: number[] = (() => { const d = [0, 0, 0, 0, 0, 0]; for (let k = 4; k >= 0; k--) d[k] = d[k + 1] + halfW(HS[k + 1]) + halfW(HS[k]) + 0.06 * HS[k]; return d; })();

/** the doll outline: right-side profile (half-width, height) as fractions of H, joined by a Catmull-Rom spline */
const PROF: V[] = [[0.3, 0], [0.355, 0.025], [0.395, 0.12], [0.41, 0.25], [0.395, 0.38], [0.35, 0.5], [0.29, 0.585], [0.262, 0.635], [0.272, 0.69], [0.282, 0.77], [0.262, 0.86], [0.2, 0.94], [0.11, 0.985], [0, 1]];
const LOOP: V[] = [...PROF, ...PROF.slice(0, -1).reverse().map(([w, h]) => [-w, h] as V)];
const dollPath = (H: number) => {
  const p = LOOP.map(([w, h]) => [w * H, -h * H] as V), n = p.length, f = (v: number) => v.toFixed(1);
  let d = `M${f(-0.3 * H)} 0 L${f(0.3 * H)} 0`;
  for (let i = 0; i < n - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(n - 1, i + 2)];
    d += ` C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + " Z";
};

/** a doll piece in local coords (base centre = 0,0; up = -y). part: whole / bottom (below the split) / top (above it) */
const DollBody: React.FC<{ k: number; H: number; part: "whole" | "bottom" | "top"; uid: string; label?: string }> = ({ k, H, part, uid, label }) => {
  const g = PAINT[k].g, lab = label ?? PAINT[k].label, d = dollPath(H), ys = -SPLIT * H, rx = W_SPLIT * H, ry = rx * RIM_RY, W = H;
  const gloss = k === 5 ? 0.06 : 0.25 + 0.75 * g, sw = 1.5 + H * 0.006;
  const trim = mc(WOOD_D, GOLD_D, g), deep = mc(WOOD_B, "#b07818", g);
  const clipD = part === "bottom" ? `M${-W} ${ys} L${-rx} ${ys} A${rx} ${ry} 0 0 0 ${rx} ${ys} L${W} ${ys} L${W} ${H * 0.05} L${-W} ${H * 0.05} Z`
    : part === "top" ? `M${-W} ${-H * 1.05} L${W} ${-H * 1.05} L${W} ${ys} L${rx} ${ys} A${rx} ${ry} 0 0 1 ${-rx} ${ys} L${-W} ${ys} Z` : null;
  const leaves: React.ReactNode[] = [];
  const nl = Math.round(7 * g);
  for (let i = 0; i < nl; i++) for (const side of [-1, 1]) {
    const a = ((side < 0 ? 236 - i * 17 : -56 + i * 17) * Math.PI) / 180, R = 0.215 * H;
    const x = Math.cos(a) * R, y = -0.25 * H + Math.sin(a) * R * 0.86, rot = (a * 180) / Math.PI + 90;
    leaves.push(<ellipse key={`${side}${i}`} cx={x} cy={y} rx={0.03 * H} ry={0.012 * H} transform={`rotate(${rot} ${x} ${y})`} fill={mc(WOOD_D, "#7a5206", g)} />);
  }
  const grain = g < 0.5 ? [-0.24, -0.12, 0, 0.12, 0.24].map((x, i) => (
    <path key={i} d={`M${x * H} ${-0.02 * H} q${0.03 * H} ${-0.25 * H} ${-0.01 * H} ${-0.5 * H} q${-0.03 * H} ${-0.22 * H} ${0.012 * H} ${-0.45 * H}`} fill="none" stroke={WOOD_D} strokeWidth={0.006 * H} opacity={(1 - g * 2) * 0.45} />
  )) : null;
  const body = (
    <g>
      <defs><clipPath id={`${uid}s`}><path d={d} /></clipPath></defs>
      <path d={d} fill={`url(#dl-g${k})`} />
      <g clipPath={`url(#${uid}s)`}>
        {grain}
        {g > 0 && <line x1={-0.4 * H} y1={-0.05 * H} x2={0.4 * H} y2={-0.05 * H} stroke={trim} strokeWidth={0.014 * H} opacity={0.4 + 0.6 * g} />}
        {g > 0 && <line x1={-0.4 * H} y1={-0.55 * H} x2={0.4 * H} y2={-0.55 * H} stroke={trim} strokeWidth={0.01 * H} opacity={0.4 + 0.6 * g} />}
        {g > 0.1 && <ellipse cx={0} cy={-0.25 * H} rx={0.28 * H} ry={0.19 * H} fill={deep} stroke={trim} strokeWidth={0.007 * H} opacity={0.35 + 0.65 * g} />}
      </g>
      {leaves}
      {/* the face area: a plain painted oval (bare-wood doll: only a faint pencil line) */}
      {g > 0 ? <ellipse cx={0} cy={-0.8 * H} rx={0.155 * H} ry={0.13 * H} fill={mc(WOOD_L, "#f3e8cf", Math.min(1, g * 3))} stroke={trim} strokeWidth={0.007 * H} />
        : <ellipse cx={0} cy={-0.8 * H} rx={0.155 * H} ry={0.13 * H} fill="none" stroke="#6e5638" strokeWidth={0.005 * H} opacity={0.35} />}
      {g > 0 && <path d={`M${-0.25 * H} ${-0.655 * H} Q0 ${-0.58 * H} ${0.25 * H} ${-0.655 * H}`} fill="none" stroke={trim} strokeWidth={0.01 * H} opacity={0.5 + 0.5 * g} />}
      {k === 0 && (
        <g>
          <path d={`M${-0.05 * H} ${-0.62 * H} L0 ${-0.535 * H} L${0.05 * H} ${-0.62 * H}`} fill="none" stroke="#7a1f1f" strokeWidth={0.018 * H} />
          <circle cx={0} cy={-0.51 * H} r={0.042 * H} fill={GOLD_L} stroke={GOLD_D} strokeWidth={0.008 * H} />
          <path d={`M0 ${-0.535 * H} L${0.008 * H} ${-0.515 * H} L${0.026 * H} ${-0.513 * H} L${0.012 * H} ${-0.5 * H} L${0.017 * H} ${-0.482 * H} L0 ${-0.492 * H} L${-0.017 * H} ${-0.482 * H} L${-0.012 * H} ${-0.5 * H} L${-0.026 * H} ${-0.513 * H} L${-0.008 * H} ${-0.515 * H} Z`} fill={GOLD_D} />
        </g>
      )}
      {/* the label */}
      {lab && (k < 5 ? (
        <g>
          <path d={`M${-0.27 * H} ${-0.29 * H} L${-0.235 * H} ${-0.25 * H} L${-0.27 * H} ${-0.21 * H} L${0.27 * H} ${-0.21 * H} L${0.235 * H} ${-0.25 * H} L${0.27 * H} ${-0.29 * H} Z`} fill="#f7f0e0" stroke={INK} strokeWidth={0.005 * H} strokeLinejoin="round" />
          <text x={0} y={-0.229 * H} textAnchor="middle" fontFamily={BLACK} fontWeight={900} fontSize={0.06 * H} fill="#17120a">{lab}</text>
        </g>
      ) : (
        <g transform={`rotate(-4 0 ${-0.26 * H})`}>
          <rect x={-0.3 * H} y={-0.31 * H} width={0.6 * H} height={0.11 * H} rx={0.01 * H} fill="#ffffff" stroke="#9a9a9a" strokeWidth={0.005 * H} />
          <text x={0} y={-0.228 * H} textAnchor="middle" fontFamily={BLACK} fontWeight={900} fontSize={0.075 * H} fill="#111">{lab}</text>
        </g>
      ))}
      {/* lacquer shine */}
      <path d={`M${-0.33 * H} ${-0.1 * H} Q${-0.385 * H} ${-0.26 * H} ${-0.31 * H} ${-0.42 * H}`} fill="none" stroke="#fff" strokeWidth={0.03 * H} strokeLinecap="round" opacity={0.55 * gloss} />
      <path d={`M${-0.19 * H} ${-0.85 * H} Q${-0.18 * H} ${-0.95 * H} ${-0.08 * H} ${-0.975 * H}`} fill="none" stroke="#fff" strokeWidth={0.022 * H} strokeLinecap="round" opacity={0.5 * gloss} />
      <circle cx={-0.25 * H} cy={-0.36 * H} r={0.012 * H} fill="#fff" opacity={0.8 * gloss} />
      <path d={d} fill="none" stroke={INK} strokeWidth={sw} />
    </g>
  );
  if (!clipD) return body;
  return (
    <g>
      <defs><clipPath id={uid}><path d={clipD} /></clipPath></defs>
      <g clipPath={`url(#${uid})`}>{body}</g>
      <path d={`M${-rx} ${ys} A${rx} ${ry} 0 0 0 ${rx} ${ys}`} fill="none" stroke={INK} strokeWidth={sw} />
      <path d={`M${-rx * 0.97} ${ys + 1} A${rx * 0.97} ${ry * 0.9} 0 0 0 ${rx * 0.97} ${ys + 1}`} fill="none" stroke="#e2c79a" strokeWidth={H * 0.006} opacity={0.8} />
    </g>
  );
};
/** the inside of an opened bottom half: the far rim and the dark hollow */
const RimBack: React.FC<{ H: number }> = ({ H }) => {
  const ys = -SPLIT * H, rx = W_SPLIT * H, ry = rx * RIM_RY;
  return (
    <g>
      <ellipse cx={0} cy={ys} rx={rx} ry={ry} fill="#c9a878" stroke={INK} strokeWidth={1.5 + H * 0.006} />
      <ellipse cx={0} cy={ys + ry * 0.12} rx={rx * 0.93} ry={ry * 0.82} fill="#1c120a" />
    </g>
  );
};
const Shadow: React.FC<{ H: number; a?: number }> = ({ H, a = 0.55 }) => <ellipse cx={0} cy={2} rx={0.42 * H} ry={0.035 * H} fill="#000" opacity={a} />;

// ---------------------------------------------------------------- choreography (all pure functions of t)
/** the last opening (DAY 30 -> BEGINNER) plays 1.4x faster so the beginner lands at 128 and gets a hold before the pull-back */
const SP = (k: number) => (k === 4 ? 0.7 : 1);
const kt = (k: number, t: number) => (t <= OPEN[k] ? t : OPEN[k] + (t - OPEN[k]) / SP(k));
const LANDT = (k: number) => OPEN[k] + 15 * SP(k);
const liftA = (k: number, t: number) => (k === 4 ? ease.back(clamp((t - OPEN[k]) / 6)) : ease.out(clamp((t - OPEN[k]) / 6)));
const topState = (k: number, t0: number) => {
  const t = kt(k, t0), B = OPEN[k], H = HS[k], rest = SPLIT * H - W_SPLIT * H * RIM_RY;
  if (t < B) {
    if (k === 4) { const s = sm(98.2, B, t0); return { x: 0, y: -0.035 * H * s * (0.55 + 0.45 * Math.abs(Math.sin(t * 1.9))), rot: s * 3.2 * Math.sin(t * 2.3) }; }
    const a = clamp((t - (B - 6)) / 6);
    return { x: 0, y: -0.012 * H * Math.sin(a * Math.PI), rot: 2.4 * Math.sin(a * Math.PI * 3) * Math.sin(a * Math.PI) };
  }
  if (t < B + 5) { const e = liftA(k, t); return { x: 0, y: -0.42 * H * e, rot: 7 * e }; }
  const u = clamp((t - B - 5) / 10), e = ease.inOut(u), y5 = -0.42 * H * liftA(k, B + 5);
  let rot = 7 * (1 - e);
  if (t > B + 15) rot += 5 * Math.exp(-(t - B - 15) / 4) * Math.sin((t - B - 15) * 1.5);
  return { x: D[k] * e, y: lerp(y5, rest, e) - 0.12 * H * Math.sin(Math.PI * u), rot };
};
const botState = (k: number, t0: number) => {
  const t = kt(k, t0), B = OPEN[k];
  if (t < B + 7) return { x: 0, rot: 0 };
  const u = clamp((t - B - 7) / 8);
  let rot = -3 * Math.sin(Math.PI * u);
  if (t > B + 15) rot += 3 * Math.exp(-(t - B - 15) / 4) * Math.sin((t - B - 15) * 1.4);
  return { x: -D[k] * ease.inOut(u), rot };
};
/** base height of doll k+1 while it comes out of doll k */
const innerY = (k: number, t0: number) => {
  const t = kt(k, t0), B = OPEN[k], H = HS[k], r0 = k === 4 ? 1 : 3, u3 = clamp((t - B - r0) / 6), u4 = clamp((t - B - 9) / 6);
  return -0.03 * H - 0.5 * H * ease.out(u3) + 0.53 * H * ease.in(u4);
};
/** the doll's own wobble after it lands (and the beginner's crooked lean + tremble) */
const landRot = (k: number, t: number) => {
  if (k === 0) return 0;
  const L = LANDT(k - 1);
  let r = t > L ? 2.5 * Math.exp(-(t - L) / 4) * Math.sin((t - L) * 1.6) : 0;
  if (k === 5) r += 3.5 * sm(L, L + 10, t) + 0.9 * Math.sin(t * 2.6) * sm(L, L + 6, t);
  return r;
};
/** draw doll k (and, nested inside its opened bottom half, everything that is still in it) */
const unit = (k: number, t: number, y0: number): React.ReactNode[] => {
  const H = HS[k], out: React.ReactNode[] = [], rot0 = landRot(k, t);
  if (k === 5) {
    out.push(<g key="d5" transform={`translate(0 ${y0}) rotate(${rot0})`}><Shadow H={H} /><DollBody k={5} H={H} part="whole" uid="dl5w" /></g>);
    return out;
  }
  const bs = botState(k, t), tp = topState(k, t);
  const open = tp.y < -0.5 || tp.x > 0.5;
  const nested = open && t < LANDT(k);
  const bt = `translate(${bs.x} ${y0}) rotate(${bs.rot + rot0})`;
  out.push(<g key={`r${k}`} transform={bt}><Shadow H={H} />{open && <RimBack H={H} />}</g>);
  const inner = open ? unit(k + 1, t, t < OPEN[k] ? y0 - 0.03 * H : innerY(k, t)) : [];
  if (nested) out.push(...inner);
  out.push(<g key={`b${k}`} transform={bt}><DollBody k={k} H={H} part="bottom" uid={`dl${k}b`} /></g>);
  const onTable = clamp((kt(k, t) - OPEN[k] - 12) / 3);
  out.push(
    <g key={`t${k}`} transform={`translate(${tp.x} ${y0 + tp.y}) rotate(${tp.rot + (open ? 0 : rot0)} 0 ${-SPLIT * H})`}>
      {onTable > 0 && <g transform={`translate(0 ${SPLIT * H - W_SPLIT * H * RIM_RY})`}><Shadow H={H * 0.8} a={0.5 * onTable} /></g>}
      <DollBody k={k} H={H} part="top" uid={`dl${k}t`} />
    </g>,
  );
  if (!nested) out.push(...inner);
  return out;
};

// ---------------------------------------------------------------- the wall of experts (behind the table)
const SHELF_H = 820, ROW_H = 1560, ROW0 = -760, COLS = [-1800, 0, 1800];
const JOBS = [["CHEF", "PILOT", "DOCTOR"], ["CHAMPION", "PIANIST", "SURGEON"], ["CODER", "PAINTER", "BOXER"], ["ARCHITECT", "CLIMBER", "TEACHER"]];
const litAt = (t: number, r: number, c: number) => sm(158 + r * 4 + Math.abs(c) * 3, 165 + r * 4 + Math.abs(c) * 3, t);
const Shelves: React.FC<{ t: number }> = ({ t }) => {
  const H = SHELF_H, Hb = H * 0.36, rest = SPLIT * H - W_SPLIT * H * RIM_RY, out: React.ReactNode[] = [];
  out.push(<rect key="bg" x={-3200} y={ROW0 - ROW_H * 4 - 400} width={6400} height={ROW_H * 4 + 400} fill="#0f0b07" />);
  JOBS.forEach((row, r) => row.forEach((job, ci) => {
    const c = ci - 1, cx = COLS[ci], yb = ROW0 - r * ROW_H, lit = litAt(t, r, c), id = `sh${r}${ci}`;
    out.push(
      <g key={id}>
        <rect x={cx - 860} y={yb - ROW_H + 60} width={1720} height={ROW_H - 60} fill={mc("#0f0b07", "#3a2810", lit)} />
        <Glow at={[cx, yb - 420]} r={900} color={GOLD_B} a={0.45 * lit} />
        <g transform={`translate(${cx - 560} ${yb})`}><Shadow H={H} /><RimBack H={H} /><DollBody k={0} H={H} part="bottom" uid={`${id}b`} label={job} /></g>
        <g transform={`translate(${cx + 560} ${yb + rest})`}><DollBody k={0} H={H} part="top" uid={`${id}t`} label="" /></g>
        <Glow at={[cx, yb - Hb * 0.5]} r={Hb * 1.3} color="#fff1d0" a={0.5 * lit} />
        <g transform={`translate(${cx} ${yb}) rotate(3)`}><Shadow H={Hb} /><DollBody k={5} H={Hb} part="whole" uid={`${id}w`} label="" /></g>
        <rect x={cx - 860} y={yb - ROW_H + 60} width={1720} height={ROW_H - 60} fill="#000" opacity={0.9 * (1 - lit)} />
      </g>,
    );
  }));
  // boards, uprights and the name plaques
  for (let r = 0; r < 4; r++) {
    const yb = ROW0 - r * ROW_H;
    out.push(<rect key={`bd${r}`} x={-2760} y={yb} width={5520} height={60} fill="#3a2a1a" stroke={INK} strokeWidth={6} />);
    COLS.forEach((cx, ci) => {
      const lit = litAt(t, r, ci - 1);
      out.push(
        <g key={`pl${r}${ci}`} opacity={lit}>
          <rect x={cx - 430} y={yb + 4} width={860} height={190} rx={18} fill="#1a140c" stroke={GOLD_B} strokeWidth={10} />
          <text x={cx} y={yb + 150} textAnchor="middle" fontFamily={BLACK} fontWeight={900} fontSize={150} letterSpacing={8} fill={GOLD_L}>{JOBS[r][ci]}</text>
        </g>,
      );
    });
  }
  [-2740, -900, 900, 2740].forEach((x) => out.push(<rect key={`up${x}`} x={x - 40} y={ROW0 - ROW_H * 4} width={80} height={ROW_H * 4 + 60} fill="#2e2114" stroke={INK} strokeWidth={6} />));
  out.push(<rect key="hide" x={-3200} y={ROW0 - ROW_H * 4 - 400} width={6400} height={ROW_H * 4 + 460} fill="#060504" opacity={0.93 * (1 - sm(146, 160, t))} />);
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- camera
type C = { z: number; fx: number; fy: number };
const lerpC = (a: C, b: C, u: number): C => ({ z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), u)), fx: lerp(a.fx, b.fx, u), fy: lerp(a.fy, b.fy, u) });
const camK = (k: number): C => { const H = HS[k], z = (k === 5 ? 640 : 760) / H; return { z, fx: 0, fy: -0.5 * H - 40 / z }; };
const PUSH: [number, number][] = [[27.1, 39.1], [46.1, 58.1], [65.1, 77.1], [84.1, 96.1], [120.2, 133.2]];
const CRW: C = { z: 0.205, fx: 0, fy: -300 }, CF: C = { z: 0.195, fx: 0, fy: -2350 }, CF2: C = { z: 0.2, fx: 0, fy: -2330 };
const camAt = (t: number): C => {
  if (t >= 155.2) return t < 178 ? lerpC(CRW, CF, ease.inOut((t - 155.2) / 22.8)) : lerpC(CF, CF2, sm(178, 210, t));
  let c = lerpC({ ...camK(0), z: camK(0).z * 0.93 }, camK(0), inertia(clamp(t / 22)));
  PUSH.forEach(([a, b], i) => { if (t >= a) c = lerpC(camK(i), camK(i + 1), ease.inOut(clamp((t - a) / (b - a)))); });
  if (t >= 133.2) c = { ...c, z: c.z * (1 + 0.03 * sm(133.2, 136.2, t)) };
  if (t >= 136.2) c = lerpC({ ...camK(5), z: camK(5).z * 1.03 }, CRW, ease.burst((t - 136.2) / 16));
  return c;
};

// ---------------------------------------------------------------- the scene
export const SceneDolls: React.FC<{ t: number }> = ({ t }) => {
  const c = camAt(t);
  const toS = (p: V): V => [540 + (p[0] - c.fx) * c.z, CY + (p[1] - c.fy) * c.z];
  const hView = 760 / c.z; // world height the spotlight should cover
  const narrow = sm(119, 134, t) * (1 - sm(136, 146, t));
  const beg = toS([0, -HS[5] * 0.5]);
  const gold = sm(158, 185, t);
  return (
    <g>
      <defs>
        {PAINT.map((p, k) => {
          const base = mc(WOOD_B, GOLD_B, p.g), light = mc(WOOD_L, GOLD_L, p.g), dark = mc(WOOD_D, GOLD_D, p.g);
          return (
            <linearGradient key={k} id={`dl-g${k}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={dark} /><stop offset="0.22" stopColor={light} /><stop offset="0.5" stopColor={base} /><stop offset="0.85" stopColor={mc(base, dark, 0.55)} /><stop offset="1" stopColor={dark} />
            </linearGradient>
          );
        })}
        <linearGradient id="dl-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff4dc" stopOpacity={0.02} /><stop offset="1" stopColor="#fff4dc" stopOpacity={0.16} /></linearGradient>
        <linearGradient id="dl-table" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a2a1c" /><stop offset="1" stopColor="#1a120b" /></linearGradient>
        <radialGradient id="dl-narrow" cx={beg[0]} cy={beg[1]} r={lerp(1300, 700, narrow)} gradientUnits="userSpaceOnUse"><stop offset="0.42" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.7} /></radialGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#060504" />
      <g transform={`translate(540 ${CY}) scale(${c.z}) translate(${-c.fx} ${-c.fy})`}>
        <Shelves t={t} />
        {/* the table */}
        <rect x={-3200} y={-36} width={6400} height={50} fill="#4a3624" />
        <line x1={-3200} y1={-36} x2={3200} y2={-36} stroke="#22180f" strokeWidth={3} />
        <rect x={-3200} y={14} width={6400} height={700} fill="url(#dl-table)" />
        <line x1={-3200} y1={14} x2={3200} y2={14} stroke="#7a5a3a" strokeWidth={4} />
        {/* the spotlight: a soft beam and a pool on the table */}
        <path d={`M${-0.12 * hView} ${-3.2 * hView} L${0.12 * hView} ${-3.2 * hView} L${0.75 * hView} 0 L${-0.75 * hView} 0 Z`} fill="url(#dl-beam)" opacity={1 - 0.75 * gold} />
        <Glow at={[0, -6]} r={hView * 0.9} color="#fff1d0" a={0.45} />
        {unit(0, t, 0)}
        <Glow at={[0, -HS[0] * 0.45]} r={HS[0] * 2.2} color={GOLD_B} a={0.12 + 0.2 * gold} />
      </g>
      {narrow > 0 && <rect x={0} y={0} width={1080} height={1920} fill="url(#dl-narrow)" opacity={narrow} />}
    </g>
  );
};
