// "What hits you now will carry you later." v9 - the picture. Minimal 2D on pure black (like the competitor's reel
// "Face problems, and they will disappear"): one white ground line, white stick figures, ONE meaning colour.
// Red = what hits you (labelled), gold = the star you reach. Timing lives in ./events.ts.
//   1 (0-210)   two rows: a red ball REJECTION rolls down at both. FIGHTS IT blocks it and is flattened; YOU jumps on top and it carries him to the star.
//   2 (210-420) two rows: a red wall FAILURE falls. FIGHTS IT holds it up and is pinned; YOU steps back, it lands across the gap as a bridge.
//   3 (420-900) one frame: a plank on a rock. Red rocks fall on the far end and toss YOU higher each time; the giant one (the drop) launches him to the star.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { BONE, HIP_H, Hero, HeroLook, LOOK_GREY, LOOK_WHITE, POSES, Pose, STRIDE, mixPose, solvePose, walk } from "../../kit/hero";
import { EMOTE } from "../../kit/acting";
import { springF } from "../../kit/motion";
import { Glow, Rays } from "../../kit/fx";
import { Q, ROCK_HEIGHT_M, ROCK_WORDS } from "./events";

const H = HIP_H, AR = BONE.uArm + BONE.fArm;
const RED = "#e2382f", RED_D = "#8f1d18", GOLD = "#f2b640", WHITE = "#f4f4f2", INK = "#0b0b0d";
const COND = 'Impact, "Arial Narrow", "Segoe UI", sans-serif';
const SANS = '"Segoe UI", Arial, sans-serif';
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / Math.max(1e-6, b - a)));
const GREY: HeroLook = { ...LOOK_GREY, body: "#9aa0a6", far: "#6b7177", glow: 0 };
const YOU_LOOK: HeroLook = { ...LOOK_WHITE, glow: 0.35 };

// ---------------------------------------------------------------- shared drawing
const Ground: React.FC<{ d: string; a?: number }> = ({ d, a = 1 }) => (
  <g opacity={a}>
    <path d={d} stroke="#ffffff" strokeOpacity={0.12} strokeWidth={22} fill="none" strokeLinecap="round" />
    <path d={d} stroke="#d9dadc" strokeWidth={5} fill="none" strokeLinecap="round" />
  </g>
);
const Spot: React.FC<{ x: number; y: number; w: number; a?: number }> = ({ x, y, w, a = 0.18 }) => (
  <ellipse cx={x} cy={y} rx={w} ry={w * 0.12} fill="url(#cr-spot)" opacity={a} />
);
const starPath = (cx: number, cy: number, r: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`); }
  return `M${pts.join(" L")} Z`;
};
const Star: React.FC<{ x: number; y: number; r: number; lit: number; f: number }> = ({ x, y, r, lit, f }) => (
  <g>
    <Glow at={[x, y]} r={r * (2.2 + 3 * lit)} color="#ffd36a" a={0.35 + 0.5 * lit} />
    {lit > 0.05 && <Rays f={f} at={[x, y]} n={12} len={r * 9} a={0.5 * lit} color="#fff0c0" speed={0.12} width={6} />}
    <path d={starPath(x, y + Math.sin(f * 0.08) * 3, r)} fill={GOLD} stroke="#fff3c8" strokeWidth={3} strokeLinejoin="round" />
  </g>
);
const Tag: React.FC<{ x: number; y: number; s: string; white?: boolean; a?: number; size?: number }> = ({ x, y, s, white, a = 1, size = 34 }) => a <= 0.01 ? null : (
  <text x={x} y={y} opacity={a} textAnchor="middle" fontFamily={COND} fontSize={size} letterSpacing={4} fill={white ? WHITE : "#a9afb5"}>{s}</text>
);
/** a red labelled object's label: white caps, never rotated with the object */
const RedLabel: React.FC<{ x: number; y: number; s: string; size?: number; rot?: number }> = ({ x, y, s, size = 40, rot = 0 }) => (
  <text x={x} y={y + size * 0.35} textAnchor="middle" fontFamily={COND} fontSize={size} letterSpacing={3} fill={WHITE} transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}>{s}</text>
);

/** world point of a figure's hand (near or far) for a pose drawn at (x, y), scale s, facing */
const handAt = (pose: Pose, x: number, y: number, s: number, flip: boolean, which: "N" | "F" = "N"): V => {
  const j = solvePose(pose), w = which === "N" ? j.wN : j.wF;
  return [x + w[0] * s * (flip ? -1 : 1), y + w[1] * s];
};

// ---------------------------------------------------------------- poses (facing right)
const BRACE: Pose = { hip: [-6, -H + 18], lean: -6, head: -14, hN: [AR - 18, -36], hF: [AR - 30, -10], elbow: 1, fN: [40, 0], fF: [-56, 0] };
const FLAT: Pose = { ...EMOTE.flatBack(), hN: [-60, 40], hF: [40, 60] };
const BALANCE = (f: number): Pose => { const w = Math.sin(f * 0.35) * 10; return { hip: [w * 0.2, -H + 14], lean: w * 0.3, head: -6, hN: [AR - 20, -30 + w], hF: [-AR + 24, -24 - w], fN: [26, 0], fF: [-26, 0] }; };
const BALL_STEP = (ph: number, f: number): Pose => { const w = walk(ph, 0.45), b = BALANCE(f); return { ...w, hN: b.hN, hF: b.hF, lean: b.lean, head: -6 }; };
const REACH_UP: Pose = { hip: [0, -H - 6], lean: -4, head: -30, hN: [16, -AR + 6], hF: [-8, -AR + 10], fN: [18, -6], fF: [-16, 0] };
const HOLD_STAR: Pose = { hip: [0, -H - 10], lean: -8, head: -26, hN: [10, -AR + 4], hF: [-4, -AR + 6], fN: [20, -10], fF: [-24, 10] };
const LOOK_UP: Pose = EMOTE.lookUp();
const PUSH_UP: Pose = { hip: [-8, -H + 16], lean: 18, head: -26, hN: [64, -120], hF: [50, -112], elbow: 1, fN: [44, 0], fF: [-58, 0] };
const KNEEL_PUSH: Pose = { hip: [-6, -104], lean: 12, head: -30, hN: [58, -110], hF: [44, -102], elbow: 1, fN: [70, 0], fF: [-92, -4] };
const LAND: Pose = POSES.jumpLoad();
const AIR: Pose = POSES.jumpAir();

// ---------------------------------------------------------------- scene 1: the red ball REJECTION
const ROW_TOP = [170, 850]; // top of each row band on screen
const ROW_H = 660, G1 = 560; // row height and ground line (row coords)
const R1 = 150, A1: V = [-200, 0], C1: V = [560, G1]; // ball radius, slope start, the corner
const SL = Math.hypot(C1[0] - A1[0], C1[1] - A1[1]), U1: V = [(C1[0] - A1[0]) / SL, (C1[1] - A1[1]) / SL], N1: V = [U1[1], -U1[0]];
const DELTA = Math.atan2(U1[1], U1[0]); // slope angle
const S_ROW = 0.42, FX1 = 660; // figure scale in the rows, where both figures stand
const sBall = (f: number) => { const s0 = 300, v0 = 12, a = (2 * (SL - s0 - v0 * 30)) / 900; if (f <= 30) return s0 + v0 * f + 0.5 * a * f * f; const v1 = v0 + 30 * a, t = Math.min(f - 30, 120); return SL + v1 * t - (0.5 * v1 / 120) * t * t; };
const ballAt = (f: number) => {
  const s = sBall(f), arc = R1 * DELTA;
  let c: V;
  if (s < SL) c = [A1[0] + U1[0] * s + N1[0] * R1, A1[1] + U1[1] * s + N1[1] * R1];
  else if (s < SL + arc) { const a = Math.atan2(N1[1], N1[0]) + (s - SL) / R1; c = [C1[0] + Math.cos(a) * R1, C1[1] + Math.sin(a) * R1]; }
  else c = [C1[0] + (s - SL - arc), G1 - R1];
  return { c, rot: (s / R1) * (180 / Math.PI) };
};
export const BALL_HIT = (() => { for (let f = 0; f < 80; f++) if (ballAt(f).c[0] + R1 * 0.82 >= FX1) return f; return 34; })();
const STOP_X = ballAt(150).c[0];
const camX1 = (f: number) => clamp(ballAt(f).c[0] - 540, 0, STOP_X - 600);
const STAR1: V = [STOP_X + 18, G1 - 2 * R1 - 178];

const Ball: React.FC<{ f: number; shown?: boolean }> = ({ f }) => {
  const b = ballAt(f);
  return (
    <g>
      <circle cx={b.c[0]} cy={b.c[1]} r={R1} fill="url(#cr-ball)" stroke={RED_D} strokeWidth={4} />
      <g transform={`rotate(${b.rot} ${b.c[0]} ${b.c[1]})`} opacity={0.5}>
        {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={b.c[0] + Math.cos((a * Math.PI) / 180) * R1 * 0.62} cy={b.c[1] + Math.sin((a * Math.PI) / 180) * R1 * 0.62} r={R1 * 0.13} fill={RED_D} />)}
      </g>
      <ellipse cx={b.c[0] - R1 * 0.35} cy={b.c[1] - R1 * 0.4} rx={R1 * 0.28} ry={R1 * 0.16} fill="#ffffff" opacity={0.25} transform={`rotate(-30 ${b.c[0] - R1 * 0.35} ${b.c[1] - R1 * 0.4})`} />
      <RedLabel x={b.c[0]} y={b.c[1]} s="REJECTION" size={40} />
    </g>
  );
};
const fights1 = (f: number) => {
  if (f < BALL_HIT) return { x: FX1, y: G1, pose: mixPose(POSES.idle(f), BRACE, sm(4, 14, f)), squash: 1 };
  return { x: FX1 + 30, y: G1, pose: FLAT, squash: lerp(0.55, 1, clamp(springF(f, BALL_HIT + 8, 0.5, 2))) };
};
const you1 = (f: number) => {
  const take = BALL_HIT - 7, land = BALL_HIT + 7;
  if (f < take - 6) return { x: FX1, y: G1, pose: mixPose(POSES.idle(f), LOOK_UP, sm(2, 10, f)) };
  if (f < take) return { x: FX1, y: G1, pose: mixPose(LOOK_UP, LAND, sm(take - 6, take, f)) };
  const top = (g: number): V => { const b = ballAt(g); return [b.c[0], b.c[1] - R1]; };
  if (f < land) { const t = (f - take) / (land - take), tp = top(land); return { x: lerp(FX1, tp[0], t), y: lerp(G1, tp[1], t) - 4 * 150 * t * (1 - t), pose: t < 0.5 ? mixPose(LAND, AIR, t / 0.5) : mixPose(AIR, LAND, (t - 0.5) / 0.5) }; }
  const tp = top(f), sLand = sBall(land);
  if (f < land + 8) return { x: tp[0], y: tp[1], pose: mixPose(LAND, BALANCE(f), sm(land, land + 8, f)) };
  if (f < Q.ballStop) return { x: tp[0], y: tp[1], pose: BALL_STEP((sBall(f) - sLand) / (2 * STRIDE * S_ROW) * 0.5, f) };
  const reach = sm(Q.star1[0], Q.star1[0] + 8, f);
  return { x: tp[0], y: tp[1], pose: mixPose(BALANCE(f), REACH_UP, reach) };
};
const Row1: React.FC<{ f: number; you: boolean }> = ({ f, you }) => {
  const cx = you ? camX1(f) : 0;
  const ground = `M${A1[0] - 400} ${A1[1] - 290} L${C1[0]} ${C1[1]} L${STOP_X + 900} ${G1}`;
  const lit = you ? sm(Q.star1[0] + 2, Q.star1[1], f) : 0;
  return (
    <g transform={`translate(${-cx} 0)`}>
      <Spot x={FX1} y={G1} w={420} />
      <Ground d={ground} />
      {you && <Star x={STAR1[0]} y={STAR1[1]} r={44} lit={lit} f={f} />}
      {!you && (() => { const p = fights1(f); return <g transform={`translate(${p.x} ${p.y}) scale(1 ${p.squash}) translate(${-p.x} ${-p.y})`}><Hero x={p.x} y={p.y} pose={p.pose} s={S_ROW} flip look={GREY} /></g>; })()}
      <Ball f={f} />
      {you && (() => { const p = you1(f); return <Hero x={p.x} y={p.y} pose={p.pose} s={S_ROW} look={{ ...YOU_LOOK, glow: 0.35 + 0.4 * lit, glowColor: lit > 0.1 ? "#ffd98a" : "#ffffff" }} />; })()}
    </g>
  );
};

// ---------------------------------------------------------------- scene 2: the red wall FAILURE
const PIV: V = [330, G1], WALL_H = 560, WALL_T = 70, GAP: [number, number] = [430, 760];
const S2 = 0.42, F_X2 = 520;
/** free fall of a slab tipping over its base corner: theta'' = k sin(theta) (degrees out) */
const fallAngle = (f: number) => {
  if (f <= Q.tip) return 0;
  let th = 0.035, om = 0; const k = 0.0105;
  for (let t = Q.tip; t < f; t++) { om += k * Math.sin(th); th += om; if (th >= Math.PI / 2) return 90; }
  return (th * 180) / Math.PI;
};
export const LANDS = (() => { for (let f = Q.tip; f < Q.tip + 80; f++) if (fallAngle(f) >= 90) return f; return Q.lands; })();
const fights2Pose = (f: number): Pose => {
  const tr = Math.sin(f * 1.3) * 2.5;
  const p = f < Q.tip + 4 ? POSES.idle(f) : mixPose(LOOK_UP, PUSH_UP, sm(Q.tip + 4, Q.tip + 12, f));
  const k = sm(Q.contact + 30, Q.contact + 80, f);
  const q = k > 0 ? mixPose(PUSH_UP, KNEEL_PUSH, k) : p;
  return f > Q.contact ? { ...q, hip: [q.hip[0] + tr, q.hip[1]] } : q;
};
/** the wall angle in the FIGHTS IT row: free fall until it reaches his raised hands, then it rests on them */
const wallTop = (f: number) => {
  const free = fallAngle(f);
  const h = handAt(fights2Pose(f), F_X2, G1, S2, true, "N");
  const stop = (Math.atan2(h[0] - PIV[0], PIV[1] - h[1]) * 180) / Math.PI;
  return Math.min(free, stop);
};
const wallBottom = (f: number) => { const a = fallAngle(f); if (f < LANDS) return a; const t = f - LANDS; return 90 - 5 * Math.exp(-t / 3) * Math.abs(Math.sin(t * 0.9)); };
const you2 = (f: number): { x: number; y: number; pose: Pose; flip?: boolean } => {
  const x0 = 390, xBack = 228;
  if (f < Q.tip) return { x: x0, y: G1, pose: POSES.idle(f) };
  if (f < Q.step[0]) return { x: x0, y: G1, pose: mixPose(POSES.idle(f), LOOK_UP, sm(Q.tip, Q.tip + 5, f)) };
  if (f < Q.step[1]) { const t = sm(Q.step[0], Q.step[1], f), x = lerp(x0, xBack, t); return { x, y: G1, pose: mixPose(LOOK_UP, walk(-(x0 - x) / (2 * STRIDE * S2), 0.9), sm(Q.step[0], Q.step[0] + 3, f)) }; }
  if (f < LANDS + 8) return { x: xBack, y: G1, pose: mixPose(walk(-(x0 - xBack) / (2 * STRIDE * S2), 0.9), EMOTE.shieldUp(), sm(Q.step[1], Q.step[1] + 4, f) * (1 - sm(LANDS + 2, LANDS + 8, f))) };
  const slabTop = G1 - WALL_T, xs = PIV[0] + 14, xe = PIV[0] + WALL_H - 30;
  if (f < Q.climb[0]) { const x = lerp(xBack, xs - 40, sm(LANDS + 8, Q.climb[0], f)); return { x, y: G1, pose: walk((x - xBack) / (2 * STRIDE * S2)) }; }
  if (f < Q.climb[1]) { const t = (f - Q.climb[0]) / (Q.climb[1] - Q.climb[0]); return { x: lerp(xs - 40, xs + 10, t), y: lerp(G1, slabTop, ease.inOut(t)) - 30 * Math.sin(Math.PI * t), pose: t < 0.5 ? mixPose(walk(0.2), LAND, t / 0.5) : mixPose(LAND, POSES.stand(), (t - 0.5) / 0.5) }; }
  if (f < Q.walk2[1]) { const x = lerp(xs + 10, xe, (f - Q.climb[1]) / (Q.walk2[1] - Q.climb[1])); return { x, y: slabTop, pose: walk((x - xs) / (2 * STRIDE * S2)) }; }
  const t = sm(Q.walk2[1], Q.walk2[1] + 8, f), x = lerp(xe, xe + 60, t);
  return { x, y: lerp(slabTop, G1, t), pose: mixPose(mixPose(walk(0.5), POSES.stand(), t), REACH_UP, sm(Q.star2[0], Q.star2[0] + 8, f)) };
};
const STAR2: V = [PIV[0] + WALL_H + 40, G1 - 330];
const Wall: React.FC<{ a: number }> = ({ a }) => (
  <g transform={`rotate(${a} ${PIV[0]} ${PIV[1]})`}>
    <rect x={PIV[0] - WALL_T} y={PIV[1] - WALL_H} width={WALL_T} height={WALL_H} fill="url(#cr-wall)" stroke={RED_D} strokeWidth={4} />
    <path d={`M${PIV[0] - WALL_T + 8} ${PIV[1] - WALL_H + 8} l0 ${WALL_H - 16}`} stroke="#ffffff" strokeOpacity={0.18} strokeWidth={6} />
    <RedLabel x={PIV[0] - WALL_T / 2} y={PIV[1] - WALL_H / 2} s="FAILURE" size={42} rot={-90} />
  </g>
);
const Row2: React.FC<{ f: number; you: boolean }> = ({ f, you }) => {
  const a = you ? wallBottom(f) : wallTop(f);
  const ground = `M-100 ${G1} L${GAP[0]} ${G1} L${GAP[0] - 10} ${ROW_H + 40} M${GAP[1]} ${ROW_H + 40} L${GAP[1] + 10} ${G1} L1200 ${G1}`;
  const lit = you ? sm(Q.star2[0] + 2, Q.star2[1], f) : 0;
  const dust = you && f >= LANDS && f < LANDS + 26 ? f - LANDS : -1;
  return (
    <g>
      <Spot x={420} y={G1} w={460} />
      <Ground d={ground} />
      <rect x={GAP[0]} y={G1 + 2} width={GAP[1] - GAP[0]} height={ROW_H} fill="url(#cr-gap)" />
      {you && <Star x={STAR2[0]} y={STAR2[1]} r={40} lit={lit} f={f} />}
      {!you && <Hero x={F_X2} y={G1} pose={fights2Pose(f)} s={S2} flip look={GREY} />}
      <Wall a={a} />
      {dust >= 0 && [0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={PIV[0] + 80 + i * 90 + dust * (i - 2.5) * 2} cy={G1 - 76 - dust * 1.2} r={10 + dust * 1.4} fill="#cfd2d6" opacity={0.25 * (1 - dust / 26)} />)}
      {you && (() => { const p = you2(f); return <Hero x={p.x} y={p.y} pose={p.pose} s={S2} flip={p.flip} look={{ ...YOU_LOOK, glow: 0.35 + 0.4 * lit, glowColor: lit > 0.1 ? "#ffd98a" : "#ffffff" }} />; })()}
    </g>
  );
};

// ---------------------------------------------------------------- scene 3: the plank and the red rocks
const G3 = 1450, PV: V = [540, 1350], HALF = 350, TH = 22, S3 = 0.55, PX_M = 117;
const PHI0 = Math.asin((G3 - 4 - PV[1]) / HALF); // left end resting on the ground
const ROCK_R = [46, 66, 100, 120];
const GIANT_R = 230;
const REST_X = [968, 1030, 990, 930];
const airT = (i: number) => [16, 24, 32, 38][i];
const plankAt = (f: number) => {
  // +PHI0 = left end down (YOU's weight), -PHI0 = right end down (a rock just landed)
  let phi = PHI0;
  const hits = [...Q.rocks, Q.launch];
  for (let i = 0; i < hits.length; i++) {
    const r = hits[i], back = i < 4 ? r + airT(i) : Infinity;
    if (f >= r && f < back) phi = lerp(PHI0, -PHI0, ease.out(clamp((f - r) / 3)));
    else if (f >= back && f < back + 5) phi = lerp(-PHI0, PHI0, ease.out(clamp((f - back) / 4)));
  }
  return phi;
};
const endPt = (phi: number, side: -1 | 1, inset = 0): V => [PV[0] + side * (HALF - inset) * Math.cos(phi), PV[1] - side * (HALF - inset) * Math.sin(phi) - TH / 2];
const RIGHT_UP_Y = endPt(PHI0, 1)[1];
const STAR3: V = [300, -2700];
const PEAK3 = STAR3[1] + 300;
const you3 = (f: number): { x: number; y: number; pose: Pose; flip?: boolean } => {
  const foot = (phi: number) => endPt(phi, -1, 36);
  if (f < Q.rocks[0]) { const p = foot(plankAt(f)); return { x: p[0], y: p[1], pose: POSES.idle(f) }; }
  for (let i = 0; i < 4; i++) {
    const r = Q.rocks[i], T = airT(i), next = i < 3 ? Q.rocks[i + 1] : Q.launch;
    if (f >= r && f < r + T) { const t = (f - r) / T, p = foot(PHI0), h = ROCK_HEIGHT_M[i] * PX_M; return { x: p[0], y: p[1] - 4 * h * t * (1 - t), pose: t < 0.4 ? mixPose(LAND, AIR, t / 0.4) : t < 0.8 ? AIR : mixPose(AIR, LAND, (t - 0.8) / 0.2) }; }
    if (f >= r + T && f < next) { const p = foot(plankAt(f)); const k = sm(r + T, r + T + 8, f); return { x: p[0], y: p[1], pose: f > Q.giantFall[0] ? mixPose(LAND, LOOK_UP, sm(Q.giantFall[0], Q.giantFall[0] + 6, f)) : mixPose(LAND, POSES.idle(f), k) }; }
  }
  // the launch: up to the star, decelerating; he grabs it at Q.grab
  const p0 = foot(PHI0), T = Q.grab - Q.launch, t = clamp((f - Q.launch) / T);
  const y = lerp(p0[1], PEAK3, 1 - (1 - t) * (1 - t)), x = lerp(p0[0], STAR3[0], ease.inOut(t));
  const pose = f < Q.launch + 4 ? mixPose(LOOK_UP, LAND, (f - Q.launch) / 4) : t < 0.85 ? mixPose(AIR, REACH_UP, sm(Q.launch + 4, Q.grab - 10, f)) : mixPose(REACH_UP, HOLD_STAR, sm(Q.grab - 6, Q.grab + 2, f));
  return { x, y: f >= Q.grab ? PEAK3 + Math.sin((f - Q.grab) * 0.09) * 4 : y, pose };
};
/** FIGHTS IT in scene 3: stands by the far end and tries to catch the red rocks. The first one he holds, the second pushes him
 *  to his knees, the third flattens him under the pile (the same "fight it" as the ball and the wall). */
const F3_X = 1000;
const fights3 = (f: number) => {
  const land = (i: number) => Q.rocks[i] + airT(i) + 14; // when rock i has rolled into him
  if (f < Q.rocks[0] - 14) return { x: F3_X, pose: POSES.idle(f + 20), flip: true, squash: 1 };
  if (f < land(0)) return { x: F3_X, pose: mixPose(POSES.idle(f), BRACE, sm(Q.rocks[0] - 14, Q.rocks[0] - 6, f)), flip: true, squash: 1 };
  if (f < land(1)) return { x: F3_X, pose: mixPose(BRACE, PUSH_UP, sm(land(0), land(0) + 5, f)), flip: true, squash: 1 };
  if (f < land(2)) return { x: F3_X, pose: mixPose(PUSH_UP, KNEEL_PUSH, sm(land(1), land(1) + 6, f)), flip: true, squash: 1 };
  return { x: F3_X + 20, pose: FLAT, flip: true, squash: lerp(0.6, 1, clamp(springF(f, land(2) + 4, 0.5, 2))) };
};
/** the camera of scene 3: static until the launch, then it follows YOU up, then it pulls far back */
const cam3 = (f: number) => {
  const yy = you3(f).y;
  const follow = f < Q.launch ? 0 : Math.max(0, 900 - yy);
  // the reveal: pull back until the star (top) and the plank with the red rocks (bottom) are both in frame
  const k = ease.inOut(sm(Q.reveal[0], Q.reveal[1], f));
  return { dy: lerp(follow, 2000, k), z: lerp(1, 0.3, k) }; // star near the top (y~420), the plank and rocks near the bottom (y~1665)
};
const Rock: React.FC<{ x: number; y: number; r: number; words: string[]; rot?: number; seed: number }> = ({ x, y, r, words, rot = 0, seed }) => {
  const pts: string[] = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, rr = r * (0.84 + 0.22 * hash(seed * 13 + i)); pts.push(`${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`); }
  const fs = clamp(r * (words.length > 1 ? 0.3 : 0.46), 22, 64);
  return (
    <g>
      <path d={`M${pts.join(" L")} Z`} fill="url(#cr-rock)" stroke={RED_D} strokeWidth={4} strokeLinejoin="round" transform={`rotate(${rot} ${x} ${y})`} />
      {words.map((w, i) => <RedLabel key={w} x={x} y={y + (i - (words.length - 1) / 2) * fs * 1.1} s={w} size={fs} />)}
    </g>
  );
};
const rockState = (f: number, i: number) => {
  const r = Q.rocks[i], R = ROCK_R[i], T = airT(i), fall0 = r - 16;
  const yLand = RIGHT_UP_Y - R + 4, xLand = endPt(PHI0, 1, 40)[0];
  if (f < fall0) return null;
  if (f < r) { const t = (f - fall0) / 16; return { x: xLand, y: lerp(-500, yLand, t * t), rot: 0 }; }
  if (f < r + T) { const pe = endPt(plankAt(f), 1, 40); return { x: pe[0], y: pe[1] - R + 6, rot: 0 }; }
  const t = clamp((f - r - T) / 20), xr = REST_X[i];
  return { x: lerp(xLand, xr, ease.out(t)), y: lerp(endPt(-PHI0, 1, 40)[1] - R, G3 - R + 6, t) - 60 * Math.sin(Math.PI * Math.min(1, t * 1.4)), rot: t * 140 };
};
const Scene3: React.FC<{ f: number }> = ({ f }) => {
  const c = cam3(f), phi = plankAt(f), y = you3(f), w = fights3(f);
  const lit = sm(Q.grab - 2, Q.grab + 10, f);
  const peakTag = Q.rocks.map((r, i) => ({ i, a: tri(r + airT(i) * 0.35, r + airT(i) * 0.5, r + airT(i) + 8, f) })).filter((o) => o.a > 0);
  const giant = f >= Q.giantFall[0] ? (f < Q.launch ? { x: endPt(PHI0, 1, 60)[0], y: lerp(-900, RIGHT_UP_Y - GIANT_R + 10, ((f - Q.giantFall[0]) / (Q.launch - Q.giantFall[0])) ** 2) } : { x: endPt(-PHI0, 1, 60)[0], y: endPt(-PHI0, 1, 60)[1] - GIANT_R + 8 }) : null;
  const rise = f >= Q.launch ? Math.round((G3 - y.y) / PX_M) : 0;
  return (
    <g>
      {/* screen-space glow when he reaches the star */}
      <rect x={0} y={0} width={1080} height={1920} fill="url(#cr-gold)" opacity={0.55 * lit} />
      <g transform={`translate(540 ${900}) scale(${c.z}) translate(-540 ${-900 + c.dy})`}>
        {Array.from({ length: 70 }, (_, i) => <circle key={i} cx={hash(i) * 1400 - 160} cy={600 - hash(i + 40) * 4200} r={1.5 + hash(i + 7) * 2} fill="#fff" opacity={0.25 + 0.4 * hash(i + 3)} />)}
        <Spot x={540} y={G3} w={520} />
        <Ground d={`M-1400 ${G3} L2480 ${G3}`} />
        {/* the fulcrum rock */}
        <path d={`M${PV[0] - 90} ${G3} L${PV[0] - 40} ${PV[1] + 6} L${PV[0] + 40} ${PV[1] + 6} L${PV[0] + 90} ${G3} Z`} fill="#3a3d42" stroke="#9a9ea4" strokeWidth={3} strokeLinejoin="round" />
        {/* the plank */}
        <g transform={`rotate(${(-phi * 180) / Math.PI} ${PV[0]} ${PV[1]})`}>
          <rect x={PV[0] - HALF} y={PV[1] - TH} width={HALF * 2} height={TH} rx={4} fill="#c9a77a" stroke="#6b5843" strokeWidth={3} />
          <path d={`M${PV[0] - HALF + 20} ${PV[1] - TH / 2} l${HALF * 2 - 40} 0`} stroke="#8a6f52" strokeWidth={2} strokeDasharray="30 18" />
        </g>
        <g transform={`translate(${w.x} ${G3}) scale(1 ${w.squash}) translate(${-w.x} ${-G3})`}><Hero x={w.x} y={G3} pose={w.pose} s={S3} flip={w.flip} look={GREY} /></g>
        {f < Q.launch && <Tag x={w.x - 70} y={G3 - 270} s="FIGHTS IT" size={36} />}
        {ROCK_WORDS.map((wd, i) => { const s = rockState(f, i); return s && <Rock key={wd} x={s.x} y={s.y} r={ROCK_R[i]} words={[wd]} rot={s.rot} seed={i + 1} />; })}
        {giant && <Rock x={giant.x} y={giant.y} r={GIANT_R} words={ROCK_WORDS} seed={9} />}
        <Star x={STAR3[0]} y={STAR3[1]} r={80} lit={lit} f={f} />
        {f >= Q.launch && f < Q.grab && [0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${y.x - 60 + i * 24} ${y.y + 40 + hash(i) * 60} l0 ${160 + hash(i + 5) * 120}`} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={3} strokeLinecap="round" />)}
        <Hero x={y.x} y={y.y} pose={y.pose} s={S3} look={{ ...YOU_LOOK, glow: 0.35 + 0.5 * lit, glowColor: lit > 0.1 ? "#ffd98a" : "#ffffff" }} />
        {f < Q.launch && <Tag x={y.x} y={y.y - 250} s="YOU" white size={36} />}
        {peakTag.map(({ i, a }) => <text key={i} x={y.x + 150} y={G3 - ROCK_HEIGHT_M[i] * PX_M - 40} opacity={a} fontFamily={COND} fontSize={46} fill={GOLD} letterSpacing={2}>{ROCK_HEIGHT_M[i]} m</text>)}
        {f >= Q.launch && f < Q.grab && <text x={y.x + 170} y={y.y - 120} fontFamily={COND} fontSize={54} fill={GOLD} letterSpacing={2} opacity={1 - sm(Q.grab - 6, Q.grab, f)}>{rise} m</text>}
      </g>
    </g>
  );
};
const tri = (a: number, m: number, b: number, f: number) => (f <= a || f >= b ? 0 : f < m ? sm(a, m, f) : 1 - sm(m, b, f));

// ---------------------------------------------------------------- the film
const Rows: React.FC<{ f: number; Row: React.FC<{ f: number; you: boolean }> }> = ({ f, Row }) => (
  <g>
    {[0, 1].map((k) => (
      <g key={k} transform={`translate(0 ${ROW_TOP[k]})`} clipPath={`url(#cr-row${k})`}>
        <Row f={f} you={k === 1} />
      </g>
    ))}
    <Tag x={540} y={ROW_TOP[0] + 50} s="FIGHTS IT" size={38} />
    <Tag x={540} y={ROW_TOP[1] + 50} s="YOU" white size={38} />
  </g>
);
export const CarryScene: React.FC<{ f: number }> = ({ f }) => {
  if (f < Q.s2) return <Rows f={f} Row={Row1} />;
  if (f < Q.s3) return <Rows f={f} Row={Row2} />;
  return <Scene3 f={f} />;
};

/** the hit / carry state of the subtitle line: which words light up */
const subState = (f: number) => {
  const hitAt = [BALL_HIT, Q.contact, LANDS, ...Q.rocks, Q.launch];
  const hit = hitAt.some((h) => f >= h && f < h + 14);
  const carry = (f >= BALL_HIT + 10 && f < Q.s2) || (f >= Q.climb[1] && f < Q.s3) || f >= Q.launch + 4;
  return { hit, carry };
};
export const CarryWords: React.FC<{ f: number }> = ({ f }) => {
  const st = { stroke: "#000", strokeWidth: 10, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };
  const s = subState(f), subA = 1 - sm(Q.final - 12, Q.final, f);
  return (
    <g textAnchor="middle">
      {f < Q.title[1] && <text x={540} y={112} fontFamily={COND} fontSize={76} letterSpacing={3} fill={WHITE} {...st} opacity={1 - sm(Q.title[1] - 10, Q.title[1], f)}>WHAT HITS YOU NOW</text>}
      {subA > 0.01 && <text x={540} y={1528} fontFamily={SANS} fontWeight={600} fontSize={34} opacity={subA}>
        <tspan fill="#d6d8db">What </tspan><tspan fill={s.hit ? RED : "#d6d8db"} fontWeight={s.hit ? 900 : 600}>hits you</tspan><tspan fill="#d6d8db"> now </tspan>
        <tspan fill={s.carry ? GOLD : "#d6d8db"} fontWeight={s.carry ? 900 : 600}>will carry you later.</tspan>
      </text>}
      {f >= Q.final && <g opacity={sm(Q.final, Q.final + 10, f)}>
        <text x={540} y={950} fontFamily={COND} fontSize={96} letterSpacing={3} fill={WHITE} {...st}>WHAT HITS YOU NOW</text>
        <text x={540} y={1070} fontFamily={COND} fontSize={104} letterSpacing={3} fill={GOLD} {...st} transform={`translate(540 1040) scale(${(0.85 + 0.15 * ease.back(clamp((f - Q.final) / 10))).toFixed(3)}) translate(-540 -1040)`}>WILL CARRY YOU LATER.</text>
      </g>}
    </g>
  );
};

export const CarryDefs: React.FC = () => (
  <defs>
    <radialGradient id="cr-ball" cx="38%" cy="34%" r="70%"><stop offset="0%" stopColor="#ff6a5c" /><stop offset="55%" stopColor={RED} /><stop offset="100%" stopColor="#7a1712" /></radialGradient>
    <linearGradient id="cr-wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#ff5a4c" /><stop offset="60%" stopColor={RED} /><stop offset="100%" stopColor="#8f1d18" /></linearGradient>
    <radialGradient id="cr-rock" cx="38%" cy="34%" r="75%"><stop offset="0%" stopColor="#ff6a5c" /><stop offset="60%" stopColor={RED} /><stop offset="100%" stopColor="#6e1410" /></radialGradient>
    <radialGradient id="cr-spot" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#ffffff" stopOpacity={1} /><stop offset="100%" stopColor="#ffffff" stopOpacity={0} /></radialGradient>
    <linearGradient id="cr-gap" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1a1c20" /><stop offset="100%" stopColor="#000" /></linearGradient>
    <radialGradient id="cr-gold" cx="30%" cy="35%" r="80%"><stop offset="0%" stopColor="#ffcf6a" stopOpacity={0.9} /><stop offset="45%" stopColor="#c98a2a" stopOpacity={0.4} /><stop offset="100%" stopColor="#000" stopOpacity={0} /></radialGradient>
    {ROW_TOP.map((t, k) => <clipPath key={k} id={`cr-row${k}`}><rect x={0} y={0} width={1080} height={ROW_H} /></clipPath>)}
  </defs>
);
void INK;
