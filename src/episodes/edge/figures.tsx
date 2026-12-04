// The 2D stick figures of "Edge", drawn in an SVG layer above the 3D canvas at the screen point of their world feet
// (motion.ts), with the same camera (cam.ts). Grey blindfolded co-workers (red band over the eyes), YOU in white.
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { BONE, HIP_H, Hero, HeroLook, Joints, LOOK_GREY, LOOK_WHITE, POSES, Pose, mixPose, run, walk } from "../../kit/hero";
import { EMOTE } from "../../kit/acting";
import { Cam3, figS, project } from "../hits/engine";
import { Bubble } from "../hits/figures";
import { Q } from "./events";
import { BADGE_REST, GOLD_SPOTS, GROUND, JUMP_FROM, V3, WalkerState, YouState, walkerAt, youAt } from "./motion";

const H = HIP_H, AR = BONE.uArm + BONE.fArm, INK = "#0b0b0d", RED = "#e2382f";
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / Math.max(1e-6, b - a)));
const GREY: HeroLook = { ...LOOK_GREY, body: "#a3a8ad", far: "#6d7378" };

// ---------------------------------------------------------------- props on the body (local coords, facing right)
/** the red blindfold: b = 1 over the eyes, 0 = pulled down round the neck; off = 1 when it has been taken off (in the hand) */
const blindfold = (j: Joints, b: number, f: number, inHand?: number) => {
  const R = BONE.head;
  const ang = (Math.atan2(j.head[0] - j.neck[0], -(j.head[1] - j.neck[1])) * 180) / Math.PI;
  if (inHand !== undefined) {
    const [x, y] = j.wN, fl = Math.sin(f * 0.7) * 10;
    return <g opacity={clamp(1 - inHand)}><path d={`M${x} ${y} q${-20} ${16 + fl} ${-44} ${8 + fl} M${x} ${y} q${-10} ${24 - fl} ${-30} ${30 - fl}`} stroke={RED} strokeWidth={9} fill="none" strokeLinecap="round" /></g>;
  }
  const cx = lerp(j.neck[0], j.head[0], 0.15 + 0.85 * b), cy = lerp(j.neck[1] + 8, j.head[1] - 4, 0.12 + 0.88 * b);
  const w = lerp(R * 1.5, R * 2 + 6, b), tail = Math.sin(f * 0.5) * 6;
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${ang})`}>
      <path d={`M${-w / 2 + 4} -2 q-18 ${10 + tail} -30 ${22 + tail} M${-w / 2 + 4} 2 q-10 ${16 - tail} -14 ${30 - tail}`} stroke="#b42a22" strokeWidth={7} fill="none" strokeLinecap="round" />
      <rect x={-w / 2} y={-9} width={w} height={18} rx={7} fill={RED} stroke={INK} strokeWidth={3} />
    </g>
  );
};
/** the 9 TO 5 badge on its lanyard: at the chest, or in the near hand */
const badge = (j: Joints, where: "neck" | "hand", lift = 0) => {
  const chest: V = [lerp(j.sh[0], j.hip[0], 0.3) + 12, lerp(j.sh[1], j.hip[1], 0.3)];
  const c: V = where === "hand" ? [j.wN[0] + 4, j.wN[1] + 14] : [lerp(chest[0], j.head[0], lift), lerp(chest[1], j.head[1] - 30, lift)];
  const n1: V = [j.neck[0] - 6, j.neck[1] + 2], n2: V = [j.neck[0] + 8, j.neck[1] + 4];
  return (
    <g>
      {where === "neck" ? <path d={`M${n1[0]} ${n1[1]} L${c[0] - 5} ${c[1] - 12} M${n2[0]} ${n2[1]} L${c[0] + 5} ${c[1] - 12}`} stroke="#2a3a5a" strokeWidth={4} /> :
        <path d={`M${c[0] - 4} ${c[1] - 12} q-18 -40 -2 -62 M${c[0] + 4} ${c[1] - 12} q14 -36 -2 -62`} stroke="#2a3a5a" strokeWidth={4} fill="none" />}
      <rect x={c[0] - 11} y={c[1] - 14} width={22} height={30} rx={3} fill="#fbfbf8" stroke={INK} strokeWidth={2.5} />
      <rect x={c[0] - 11} y={c[1] - 14} width={22} height={7} rx={2} fill={RED} />
      <circle cx={c[0]} cy={c[1] + 3} r={4.5} fill="#9aa0a6" />
    </g>
  );
};

// ---------------------------------------------------------------- poses (facing right)
const SIT_TYPE = (f: number): Pose => ({ hip: [0, -106], lean: 8, head: 6, hN: [86 + 3 * Math.sin(f * 1.7), 64], hF: [76, 68 + 3 * Math.sin(f * 1.3 + 1)], fN: [92, 0], fF: [116, 0] });
const SIT_PULL = (u: number): Pose => ({ hip: [0, -106], lean: lerp(8, -6, u), head: lerp(6, -8, u), hN: [34, lerp(-46, -6, u)], hF: [22, lerp(-42, -2, u)], elbow: -1, fN: [92, 0], fF: [116, 0] });
const STARTLED: Pose = { hip: [0, -H + 4], lean: -10, head: -10, hN: [40, 20], hF: [-30, 30], fN: [24, 0], fF: [-22, 0] };
const GRAB: Pose = { hip: [-16, -H + 28], lean: -20, head: -4, hN: [AR - 14, -8], hF: [AR - 24, 2], fN: [48, 0], fF: [-74, 0] };
const BLOCK_UP: Pose = { hip: [0, -H + 8], lean: 12, head: -6, hN: [94, -66], hF: [-58, -84], fN: [30, 0], fF: [-40, 0] };
const TEETER = (t: number): Pose => {
  const a = t * 0.42, l = Math.sin(t * 0.27);
  return { hip: [-8 * l, -H + 12], lean: -16 + 12 * l, head: -14 + 8 * l, hN: [Math.cos(a) * 96, Math.sin(a) * 96 - 50], hF: [Math.cos(a + 2.4) * 92, Math.sin(a + 2.4) * 92 - 50], fN: [26, 0], fF: [-48, -14 - 12 * Math.max(0, l)] };
};
const LUNGE: Pose = { hip: [10, -128], lean: 34, head: -2, hN: [70, 50], hF: [-50, 30], fN: [70, -10], fF: [-90, 0] };
const KNEEL_REACH: Pose = { ...EMOTE.oneKnee(), hN: [AR - 12, -16], head: -6 };
const PEEK: Pose = { ...EMOTE.pushUp(), head: 38 };
const LOOK_OFFICE: Pose = { hip: [0, -H + 4], lean: 6, head: 12, hN: [10, AR - 6], hF: [-6, AR - 6], fN: [18, 0], fF: [-18, 0] };
const LANYARD_UP: Pose = { hip: [0, -H], lean: -2, head: 12, hN: [26, -112], hF: [12, -106], elbow: -1, fN: [20, 0], fF: [-18, 0] };
const LOOK_BADGE: Pose = { hip: [0, -H], lean: 8, head: 28, hN: [58, -2], hF: [-6, AR - 8], fN: [20, 0], fF: [-18, 0] };
const WIND_UP: Pose = { hip: [-6, -H + 6], lean: -12, head: 6, hN: [-24, -116], hF: [40, 30], elbow: -1, fN: [34, 0], fF: [-34, 0] };
const SLAM_DOWN: Pose = { hip: [6, -H + 22], lean: 26, head: 30, hN: [AR - 30, 74], hF: [-40, 60], fN: [44, 0], fF: [-44, 0] };
const LOOK_DOWN: Pose = { hip: [-10, -H + 16], lean: 20, head: 42, hN: [-40, 52], hF: [-72, 30], fN: [32, 0], fF: [-30, 0] };
const SCRATCH = (f: number, head = 16): Pose => ({ hip: [0, -H], lean: 4, head, hN: [16 + 7 * Math.sin(f * 0.9), -66], hF: [-6, AR - 8], elbow: -1, fN: [18, 0], fF: [-16, 0] });
const MARCH = (f: number): Pose => { const s = Math.sin(f * 0.37); return { hip: [0, -H + 4], lean: 10, head: 4, hN: [AR - 34, -8], hF: [AR - 44, 4], fN: [10, -34 * Math.max(0, s)], fF: [-10, -34 * Math.max(0, -s)] }; };
const FALLING = (t: number): Pose => { const k = Math.sin(t * 0.6) * 18; return { hip: [0, -H], lean: -8, head: -18, hN: [44, -118 + k], hF: [-34, -112 - k], fN: [34, -30 + k], fF: [-26, 6 - k] }; };
const GOLD_SIT: Pose = { hip: [0, -34], lean: -6, head: -6, hN: [62, 46], hF: [-24, 62], fN: [112, -8], fF: [132, -4] };
const PULL_OFF: Pose = { hip: [0, -34], lean: -10, head: -14, hN: [26, -96], hF: [-24, 62], elbow: -1, fN: [112, -8], fF: [132, -4] };
/** one hop on the money: tc 0-6 on the ground (crouch, arms swing down), 6..P in the air (arms up, knees tuck) */
const HOP = (tc: number, P: number, f: number, k: number): Pose => {
  const w = Math.sin(f * 0.6 + k) * 12, UPN: V = [48 + w, -AR + 14], UPF: V = [-40 - w, -AR + 14];
  if (tc < GROUND) {
    const d = Math.sin((Math.PI * tc) / GROUND);
    return { hip: [0, -H - 6 + 52 * d], lean: 14 * d, head: -20 + 22 * d, hN: [lerp(UPN[0], 52, d), lerp(UPN[1], 30, d)], hF: [lerp(UPF[0], -34, d), lerp(UPF[1], 40, d)], fN: [22, 0], fF: [-24, 0] };
  }
  const s = Math.sin((Math.PI * (tc - GROUND)) / (P - GROUND));
  return { hip: [0, -H - 6], lean: -6, head: -20, hN: UPN, hF: UPF, fN: [22, -30 * s], fF: [-24, -20 * s] };
};

// ---------------------------------------------------------------- OVERTHINKING (red tag over YOU's head)
/** 0..1: the tag is his name tag: on once the opening words are gone ("YOU CAN." names him first), hidden while he shouts */
export const overA = (f: number) => sm(Q.header[1] - 4, Q.header[1], f) * (f >= Q.stop[0] - 2 && f < Q.drop[1] ? 0 : 1);
const POP_AT = [Q.drop[1]];
export const OverTag: React.FC<{ f: number; x: number; y: number; size?: number }> = ({ f, x, y, size = 46 }) => {
  const a = overA(f);
  if (a <= 0.01) return null;
  const s = "OVERTHINKING", w = s.length * size * 0.5 + 34, h = size * 1.32;
  const t0 = POP_AT.filter((p) => p <= f).pop() ?? POP_AT[0], k = 0.6 + 0.4 * ease.back(clamp((f - t0) / 9));
  const cx = clamp(x, w / 2 + 24, 950 - w / 2), dots = [0, 1, 2].map((i) => 0.5 + 0.5 * Math.sin(f * 0.35 - i * 0.9));
  return (
    <g opacity={a} transform={`translate(${cx} ${y}) scale(${k.toFixed(3)})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill={RED} stroke={INK} strokeWidth={4} />
      <text x={0} y={size * 0.36} textAnchor="middle" fontFamily='Impact, "Arial Narrow", sans-serif' fontSize={size} letterSpacing={2} fill="#fff">{s}</text>
      {dots.map((d, i) => <circle key={i} cx={(x - cx) * 0.6 - 10 + i * 10} cy={h / 2 + 12 + i * 12} r={5 - i} fill="#fff" stroke={INK} strokeWidth={2} opacity={0.5 + 0.5 * d} />)}
    </g>
  );
};

// ---------------------------------------------------------------- placement
type Placed = { x: number; y: number; s: number; flip: boolean; head: V; depth: number };
const place = (c: Cam3, feet: V3, heading: 1 | -1, heightM = 1.8): Placed | null => {
  const p = project(c, feet);
  if (p.behind || p.z < 0.6) return null;
  const q = project(c, [feet[0] + heading * 0.6, feet[1], feet[2]]);
  const s = figS(c, feet, heightM);
  const hp = project(c, [feet[0], feet[1] + 2.2 * (heightM / 1.8), feet[2]]);
  return { x: p.x, y: p.y, s, flip: q.x < p.x, head: [hp.x, hp.y - 26 * Math.min(1.4, s)], depth: p.z };
};

// ---------------------------------------------------------------- YOU's pose
const youPose = (y: YouState, f: number): Pose => {
  const u = y.u, t = y.t;
  switch (y.mode) {
    case "sit": {
      const a = Q.blindOff[0], b = Q.blindOff[1];
      if (f < a - 4) return SIT_TYPE(f);
      if (f < a + 2) return mixPose(SIT_TYPE(f), SIT_PULL(0), sm(a - 4, a + 2, f));
      return mixPose(SIT_PULL(sm(a + 4, b - 2, f)), mixPose(POSES.sit(100), STARTLED, 0.3), sm(b - 2, Q.standUp[0], f));
    }
    case "stand": return mixPose(mixPose(POSES.sit(100), STARTLED, 0.3), STARTLED, ease.out(u));
    case "run": return mixPose(STARTLED, run(y.phase), sm(Q.run[0], Q.run[0] + 6, f));
    case "grab": {
      const w = walk(-y.phase * 0.6, 0.6);
      return mixPose(run(y.phase), { ...GRAB, fN: [GRAB.fN[0] + w.fN[0] * 0.3, w.fN[1] * 0.4], fF: [GRAB.fF[0] + w.fF[0] * 0.3, w.fF[1] * 0.4] }, sm(Q.grab[0], Q.grab[0] + 5, f));
    }
    case "shrugged": return mixPose(GRAB, BLOCK_UP, sm(Q.grab[1] + 2, Q.block[0], f));
    case "block": {
      const w = walk(-y.phase, 0.7), push = sm(156, 160, f);
      return { ...mixPose(BLOCK_UP, { ...BLOCK_UP, lean: 22, head: -2 }, push), fN: push > 0 ? w.fN : BLOCK_UP.fN, fF: push > 0 ? w.fF : BLOCK_UP.fF };
    }
    case "teeter": return mixPose(BLOCK_UP, TEETER(t), sm(0, 5, t));
    case "sidestep": return u < 0.45 ? mixPose(TEETER(t), LUNGE, sm(0, 0.45, u)) : mixPose(LUNGE, KNEEL_REACH, sm(0.45, 1, u));
    case "kneel": return mixPose(KNEEL_REACH, { ...KNEEL_REACH, hN: [AR - 4, -30], head: -10 }, sm(0, 0.5, u));
    case "crawl": return mixPose(KNEEL_REACH, PEEK, sm(0, 0.3, u));
    case "rise": return u < 0.5 ? mixPose(EMOTE.oneKnee(), POSES.stand(), sm(0, 0.5, u)) : mixPose(POSES.stand(), LOOK_OFFICE, sm(0.5, 0.8, u));
    case "badge": return u < 0.35 ? mixPose(LOOK_OFFICE, LANYARD_UP, sm(0, 0.3, u)) : u < 0.75 ? mixPose(LANYARD_UP, LOOK_BADGE, sm(0.35, 0.5, u)) : mixPose(LOOK_BADGE, WIND_UP, sm(0.75, 0.95, u));
    case "throw": return mixPose(WIND_UP, SLAM_DOWN, sm(0, 4, t));
    case "lookDown": return { ...LOOK_DOWN, head: 42 + 4 * Math.sin(f * 0.07), lean: 20 + 3 * Math.sin(f * 0.05) };
    case "top": return mixPose(LOOK_DOWN, SCRATCH(f, 30), sm(Q.laugh[0] + 40, Q.laugh[0] + 60, f));
  }
  return POSES.idle(f);
};

/** squash the figure through 0 when he turns round, instead of popping the mirror */
const turnSquash = (f: number) => {
  const h = youAt(f).heading;
  for (let k = 1; k <= 3; k++) if (youAt(f - k).heading !== h || youAt(f + k).heading !== h) return 0.25 + 0.25 * (k - 1);
  return 1;
};

const walkerPose = (w: WalkerState, f: number, i: number): Pose => {
  switch (w.mode) {
    case "walk": { const p = walk(w.phase, 0.9); return w.held > 0 ? mixPose(p, { ...p, hF: [-AR + 30, 12], lean: 14 }, w.held) : { ...p, head: 4 }; }
    case "march": return MARCH(f);
    case "fall": return mixPose(walk(w.phase, 0.9), FALLING(w.t), sm(0, 6, w.t));
    case "gold": {
      const t = w.t, P = GOLD_SPOTS[i].P;
      if (t < 3) return GOLD_SIT;
      if (t < 10) return mixPose(GOLD_SIT, PULL_OFF, sm(3, 7, t));
      if (t < JUMP_FROM) return mixPose(PULL_OFF, HOP(3, P, f, i), sm(10, JUMP_FROM, t));
      return HOP(w.phase, P, f, i);
    }
  }
  return POSES.stand();
};

/** the figure layer. goldTopY comes from the set (the pile surface). */
export const EdgeFigures: React.FC<{ f: number; cam: Cam3; goldTopY: (x: number, z: number) => number; hideYou?: boolean }> = ({ f, cam, goldTopY, hideYou }) => {
  const items: { d: number; node: React.ReactNode }[] = [];
  // ---- the six blindfolded co-workers
  for (let i = 0; i < Q.walkers; i++) {
    const w = walkerAt(i, f, goldTopY);
    if (w.mode === "gone") continue;
    if (f >= Q.dive[0] && f < Q.burst + 6) continue;
    const p = place(cam, w.feet, w.heading);
    if (!p) continue;
    const pose = walkerPose(w, f, i);
    const fallOp = w.mode === "fall" ? clamp(1 - (-w.feet[1] - 0.4) / 1.8) : 1;
    const g = w.mode === "gold" ? w.t : -1;
    const bandOff = g >= 7; // the band leaves the head into the hand, then is thrown away
    const hold = (j: Joints) => (
      <g>
        {!bandOff && blindfold(j, w.mode === "gold" ? 1 - sm(3, 7, g) * 0.15 : 1, f + i * 7)}
        {bandOff && g < 18 && blindfold(j, 0, f + i * 7, sm(10, 18, g))}
        {w.mode === "gold" && g > 12 && cashFan(j, f + i * 11, sm(12, 18, g))}
      </g>
    );
    items.push({ d: p.depth, node: <Hero key={`w${i}`} x={p.x} y={p.y} pose={pose} s={p.s} flip={p.flip} look={GREY} hold={hold} shadow={w.mode === "walk" || w.mode === "march" ? 0.3 : 0} opacity={fallOp} /> });
  }
  // ---- YOU
  const y = youAt(f);
  const hidden = hideYou || (f >= Q.burst - 3 && f < Q.laugh[0]) || (f >= Q.insert[0] && f < Q.insert[1]);
  const py = hidden ? null : place(cam, y.feet, y.heading);
  if (py) {
    const pose = youPose(y, f), sq = turnSquash(f);
    const tiny = py.s < 0.2;
    const hold = (j: Joints) => (
      <g>
        {blindfold(j, y.blind, f)}
        {y.badge !== "thrown" && badge(j, y.badge === "hand" ? "hand" : "neck", y.mode === "badge" ? sm(0.05, 0.3, y.u) : 0)}
      </g>
    );
    items.push({
      d: py.depth - 0.01, node: (
        <g key="you">
          {tiny && <circle cx={py.x} cy={py.y - 190 * py.s} r={34} fill="#fff" opacity={0.22} />}
          <g transform={`translate(${py.x} 0) scale(${sq} 1) translate(${-py.x} 0)`}>
            <Hero x={py.x} y={py.y} pose={pose} s={Math.max(py.s, 0.07)} flip={py.flip} look={LOOK_WHITE} hold={hold} shadow={y.mode === "sit" ? 0 : 0.3} />
          </g>
          <OverTag f={f} x={py.head[0]} y={py.head[1] - (tiny ? 44 : 22)} size={tiny ? 40 : clamp(46 * Math.min(1.2, py.s * 2), 32, 50)} />
          <Bubble f={f} a={Q.stop[0]} b={Q.stop[1]} at={[py.head[0] - 40, py.head[1] - 130]} tip={[py.head[0], py.head[1] - 30]} s="STOP!" fs={64} />
          <Bubble f={f} a={Q.drop[0]} b={Q.drop[1]} at={[py.head[0] + 30, py.head[1] - 130]} tip={[py.head[0], py.head[1] - 30]} s="IT'S A DROP." fs={56} />
        </g>
      ),
    });
  }
  // ---- the thrown badge, left on the carpet (evidence)
  if (f >= Q.insert[1] && f < Q.burst) {
    const pts = ([[-0.06, -0.08], [0.06, -0.08], [0.06, 0.08], [-0.06, 0.08]] as V[]).map(([dx, dz]) => project(cam, [BADGE_REST[0] + dx, BADGE_REST[1], BADGE_REST[2] + dz]));
    if (pts.every((q) => !q.behind)) items.push({ d: pts[0].z, node: <path key="badge" d={`M${pts.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(" L")} Z`} fill="#fbfbf8" stroke={INK} strokeWidth={2} /> });
  }
  items.sort((a, b) => b.d - a.d);
  return <g>{items.map((it) => it.node)}</g>;
};

/** a fan of banknotes in each hand (picked up from the pile while getting up) */
const NOTE = "#9fc58c", NOTE_DK = "#3f6e45";
const cashFan = (j: Joints, f: number, a: number) => (
  <g opacity={a}>
    {[j.wN, j.wF].map(([x, y], h) => (
      <g key={h} transform={`translate(${x} ${y}) rotate(${-30 + h * 60 + Math.sin(f * 0.5 + h) * 8})`}>
        {[-26, 0, 26].map((r, k) => (
          <g key={k} transform={`rotate(${r}) translate(0 -18)`}>
            <rect x={-11} y={-26} width={22} height={44} rx={2} fill={NOTE} stroke={INK} strokeWidth={2.5} />
            <rect x={-6} y={-19} width={12} height={30} rx={5} fill="none" stroke={NOTE_DK} strokeWidth={2} />
          </g>
        ))}
      </g>
    ))}
  </g>
);
