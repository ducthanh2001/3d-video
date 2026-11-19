// Scene 1 (pool) of "Your doubters are your future audience." — 280 frames (9.3 s), the hook. Side cutaway of a pool.
// t 0-76    DAY 1, a public pool in grey afternoon light. YOU (white, two bright ORANGE armbands, tag "YOU / LEARNING TO SWIM",
//           a BEGINNERS sign on the wall) flails in the water in the foreground: arms slapping, head tipping back. He goes under
//           at t 3, 31, 58 (head under, bubbles, splash) and claws back up coughing; after sink 3 he claws to the end wall and
//           clings to the edge, head down on his arms. The 4 DOUBTERS stand at the railing of the small gallery BEHIND the pool,
//           doubled over laughing and pointing down at him; red HA HA bubbles (2 per sink), red rings. No shakes / punch-zooms:
//           the camera only pushes in very slowly (z 1.04 -> 1.1) over the whole beat. DAY 1 + red SINKS 1 -> 2 -> 3.
// t 76      FLIP: white flash. SAME frame, SAME water line, the SAME 4 at the SAME spots and size, now seated in the FRONT ROW of
//           a night arena's stands behind the pool (glass barrier, dim strangers, crowd, floodlights, scoreboard), gold FRONT ROW
//           tickets in hand. DOUBTERS -> AUDIENCE (gold) t 78-90, DAY 1 -> DAY 1,000 (gold) t 80-100, SINKS fades.
// t 88-104  smooth pull-out + pan to a WIDE shot of the long pool: YOU crouched on the starting block (cap + goggles).
// t 106     start beep. Dive: drive 106-110, slow-mo flight 110-122 (water entry t 122), glide + pull-out 122-130.
// t 130-190 freestyle, the wide camera tracks him along the whole length (rivals fall behind, the clock runs, the 4 lean
//           forward from 164), then eases back into the doubters' frame t 164-186.
// t 190     LOCK: his hand slaps the wall first, below the 4. Scoreboard "1 YOU" (gold), gold burst, rings, sparks, ONE mild
//           shake, crowd erupts with camera flashes. The 4 recoil (ticket hands flung up) then stand and clap.
// t 190-279 YOU swings upright at the wall, pushes his goggles up (t 210-214), punches one fist up (t 214-220, gold rim light),
//           camera pushes in gently t 198-236, then holds still to the end (the shell whips out).
// Sound cues (local frames): pool-hall ambience + 4 doubters laughing loop 0-75 · hand slaps on the water (soft) 0, 17, 18, 30,
//   45, 46, 56 · sink plunge splash + gulp 3, 31, 58 · underwater bubbles 6, 34, 61 · burst up + gasp 15, 43 · coughs 19, 47 ·
//   HA HA bursts 0 (already on screen), 33, 37, 60, 64 · STOCKY mock-drowning 34-56 · claw to the wall 67-75, hands slap the edge
//   70, 75 · white-flash hit 76 · arena crowd murmur 76 on · label morph ticks 78-90 · DAY roll 80-100 · camera pull-out whoosh
//   (soft) 88-104 · start beep 106 · block push 108 · dive entry splash 122 · YOU's strokes (hand entries) 131, 137, 144, 151, 157,
//   164, 170, 177, 184 · rivals' strokes (quieter, far) 128, 132, 145, 150, 152, 158, 160, 166, 168, 174, 175, 182, 183 ·
//   crowd rises / roar swell 166-186 · wall slap + gold hit + crowd erupts 190 · camera flashes 191-235 · doubters gasp 191 ·
//   applause 200 on · goggles snap 210-214 · fist punch 218 (pumps 220-234) · rivals touch 205, 214.
import React from "react";
import { V, clamp, ease, hash, lerp, lerpV } from "../../kit/core";
import { BONE, HIP_H, Hero, HeroLook, Joints, Pose, mixPose, solvePose } from "../../kit/hero";
import { Glow, Particles, drawSpark } from "../../kit/fx";
import {
  Bubble, Count, DOUBTER_S, DOUBT_LOOK, Doubter, DoubterKind, GOLD, GroupLabel, INK, RED, Rings, SANS, YOU_LOOK, YouTag, bump, fmt, shake,
} from "./common";

const H = HIP_H, AR = BONE.uArm + BONE.fArm, D2R = Math.PI / 180, TAU = Math.PI * 2;
const FLIP = 76, T0 = 106, LOCK = 190, LEN = 280; // T0 = start beep, LOCK = wall touch, LEN = scene length
const SINK = [3, 31, 58];
/** the pool (world = screen at the rest camera): near water line, finish wall (right), bottom, start wall (arena, off left) */
const SURF = 1324, WALL = 940, BOT = 1760, SW = -960, FAR = 1262; // FAR = far edge of the water's surface (perspective band)
/** the gallery / front row behind the pool: G = day-1 gallery floor (they stand), AF = arena front-row floor (they sit, heads land on the same spots) */
const G = 1170, AF = G - 38;

// ---------------------------------------------------------------- small helpers
const rotV = (p: V, deg: number): V => { const a = deg * D2R, c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
type Fig = { pose: Pose; rot: number; root: V };
/** root that puts the local point `loc` (rotated by rot, scaled by s) on the world point `at` (no flip) */
const anchor = (loc: V, rot: number, s: number, at: V): V => { const q = rotV(loc, rot); return [at[0] - s * q[0], at[1] - s * q[1]]; };
const toW = (f: Fig, s: number, flip = false) => { const k = flip ? -1 : 1; return (p: V): V => { const q = rotV(p, f.rot); return [f.root[0] + k * s * q[0], f.root[1] + s * q[1]]; }; };
const worldJ = (f: Fig, s: number, flip = false) => {
  const j = solvePose(f.pose), w = toW(f, s, flip);
  return { head: w(j.head), neck: w(j.neck), hip: w(j.hip), sh: w(j.sh), wN: w(j.wN), wF: w(j.wF), eN: w(j.eN), aN: w(j.aN), aF: w(j.aF) };
};
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
const herm = (t: number, t0: number, t1: number, x0: number, x1: number, v0: number, v1: number) => {
  const d = t1 - t0, u = clamp((t - t0) / d), u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * x0 + (u3 - 2 * u2 + u) * d * v0 + (-2 * u3 + 3 * u2) * x1 + (u3 - u2) * d * v1;
};

// ---------------------------------------------------------------- day 1: YOU in the water with armbands (faces right)
const YS = 0.95;
/** panicked flailing: arms windmill up and slap down onto the water, head tips back, legs bicycle */
const flail = (t: number, k = 1): Pose => {
  const ph = t * 0.62 + 1.2, a = Math.sin(ph), b = Math.sin(ph + Math.PI), lg = t * 0.8;
  return {
    hip: [0, -H + 6], lean: -14 + 5 * Math.sin(ph * 0.5 + 1), head: -42 + 10 * Math.sin(ph + 0.8),
    hN: [116 + 12 * Math.cos(ph), -10 - 62 * a * k], hF: [-108 - 12 * Math.cos(ph), -10 - 62 * b * k], elbow: 1,
    fN: [26 + 34 * Math.cos(lg), -40 - 30 * Math.sin(lg)], fF: [-10 + 34 * Math.cos(lg + Math.PI), -40 - 30 * Math.sin(lg + Math.PI)],
  };
};
/** going under: arms thrown up, head back */
const sinkP = (t: number): Pose => ({
  hip: [0, -H + 4], lean: -4, head: -32, hN: [44 + 12 * Math.sin(t * 1.3), -AR + 10 + 10 * Math.sin(t * 1.7)], hF: [-34 + 12 * Math.sin(t * 1.5 + 1), -AR + 14], elbow: 1,
  fN: [30 + 18 * Math.sin(t * 0.9), -36], fF: [-20 - 18 * Math.sin(t * 0.9), -20],
});
/** clawing back up: both arms pulled down hard */
const CLAW: Pose = { hip: [0, -H + 8], lean: 8, head: 4, hN: [84, 50], hF: [-50, 64], elbow: 1, fN: [40, -50], fF: [-24, -16] };
/** just surfaced: doubled forward, coughing (jerks) */
const cough = (t: number, u: number): Pose => {
  const f = flail(t, 0.45), j = Math.abs(Math.sin(u * 1.5)) * clamp(1 - (u - 4) / 10);
  return { ...f, lean: f.lean + 18 + 8 * j, head: f.head + 40 + 14 * j };
};
/** clinging to the edge, head down on his arms, shoulders shaking */
const cling = (t: number): Pose => {
  const sob = Math.sin(t * 0.85);
  return { hip: [0, -H + 10], lean: 26 + 2.5 * sob, head: 50 + 3 * sob, hN: [104, -26], hF: [96, -18], elbow: 1, fN: [14, -4], fF: [-14, -10] };
};
/** how deep his head is pushed (px) during a sink, u = frames since it started */
const sinkD = (u: number) =>
  u < 0 ? 0 : u < 6 ? 110 * ease.inOut(u / 6) : u < 10 ? 110 + 3 * Math.sin((u - 6) * 1.2) : u < 15 ? lerp(110, -18, ease.out((u - 10) / 5)) : u < 19 ? lerp(-18, 0, ease.inOut((u - 15) / 4)) : 0;
const youX = (t: number) => 520 + 150 * sm(31, 56, t) + 8 * Math.sin(t * 0.13);
const bob = (t: number) => 5 * Math.sin(t * 0.45);
const CLING_HAND: V = [WALL - 8, SURF - 8];
const byHead = (pose: Pose, at: V): Fig => ({ pose, rot: 0, root: anchor(solvePose(pose).head, 0, YS, at) });
const day1 = (t: number): Fig => {
  let k = -1;
  for (let i = 0; i < SINK.length; i++) if (t >= SINK[i]) k = i;
  const headAt = (dep: number): V => [youX(t), SURF - 64 + dep + bob(t)];
  if (k < 0) return byHead(flail(t), headAt(0));
  const u = t - SINK[k];
  if (k === 2 && u >= 9) {
    const w = ease.inOut(clamp((u - 9) / 8));
    const pose = mixPose(mixPose(sinkP(t), CLAW, ease.inOut(clamp((u - 9) / 4))), cling(t), w);
    const a = byHead(pose, headAt(sinkD(u))).root, b = anchor(solvePose(pose).wN, 0, YS, CLING_HAND);
    return { pose, rot: 0, root: lerpV(a, b, w) };
  }
  let pose: Pose;
  if (u < 3) pose = mixPose(flail(t), sinkP(t), ease.inOut(u / 3));
  else if (u < 10) pose = sinkP(t);
  else if (u < 15) pose = mixPose(sinkP(t), CLAW, ease.inOut((u - 10) / 5));
  else if (u < 19) pose = mixPose(CLAW, cough(t, u - 15), ease.inOut((u - 15) / 4));
  else if (u < 27) pose = mixPose(cough(t, u - 15), flail(t), ease.inOut((u - 19) / 8));
  else pose = flail(t);
  return byHead(pose, headAt(sinkD(u)));
};
/** hand slaps on the water (a hand crossing the surface going down), precomputed */
const SLAPS: { t: number; x: number }[] = (() => {
  const out: { t: number; x: number }[] = [];
  let pN = 0, pF = 0;
  for (let t = -14; t < FLIP; t++) {
    const j = worldJ(day1(t), YS);
    if (t > -14) {
      if (pN < SURF - 3 && j.wN[1] >= SURF - 3) out.push({ t, x: j.wN[0] });
      if (pF < SURF - 3 && j.wF[1] >= SURF - 3) out.push({ t, x: j.wF[0] });
    }
    pN = j.wN[1]; pF = j.wF[1];
  }
  return out;
})();

// ---------------------------------------------------------------- the doubters (face left = flip); same screen spots in both worlds
const DS = 0.74;
const DP: { k: DoubterKind; x: number; y: number }[] = [
  { k: 0, x: 560, y: G }, { k: 1, x: 680, y: G }, { k: 2, x: 800, y: G }, { k: 3, x: 920, y: G },
];
const ORDER = [3, 2, 1, 0]; // one row at the railing
const sinksBy = (t: number) => SINK.filter((f) => t >= f).length;
/** the hard point after each sink: cocks back (-) then thrusts (+), relaxes */
const jabAt = (t: number, i: number) => {
  let j = 0;
  for (const f of SINK) {
    const u = t - f - 1 - i * 0.7;
    if (u > -3 && u < 0) j = Math.min(j, -0.6 * Math.sin(((u + 3) / 3) * Math.PI * 0.5));
    else if (u >= 0 && u < 14) j = Math.max(j, u < 3 ? ease.out(u / 3) : 1 - ease.inOut((u - 3) / 11));
  }
  return j;
};
const laughPose = (t: number, i: number, kind: number): Pose => {
  const I = Math.min(1.5, 0.85 + 0.2 * sinksBy(Math.min(t, 70)));
  const ph = t * (0.5 + 0.06 * I) + i * 1.9, d = 0.5 + 0.5 * Math.sin(ph), jab = jabAt(t, i);
  const lean = lerp(-10, 40, d) * (0.6 + 0.4 * Math.min(1, I)) + jab * 12, L = lean * D2R;
  const head = lerp(-28, 22, d) - jab * 6;
  const hip: V = [lerp(6, -14, d) - jab * 6, -H + lerp(2, 24, d) * I];
  // point down at him in the water below
  const aim = (38 + 10 * d - 4 * jab) * D2R, rl = lerp(104, 141, clamp(0.45 + 0.55 * jab + 0.2 * d));
  const hN: V = [Math.cos(aim) * rl, Math.sin(aim) * rl];
  let hF: V = [-Math.sin(L) * 72 + Math.cos(L) * 30, Math.cos(L) * 72 + Math.sin(L) * 30]; // on the belly
  if (kind === 1) { const a = L + head * 0.7 * D2R; hF = [Math.sin(a) * 40 + Math.cos(a) * 34, -Math.cos(a) * 40 + Math.sin(a) * 34 + 8]; } // hand to the mouth
  if (kind === 3) { const sl = Math.abs(Math.sin(ph * 2)); hF = [-Math.sin(L) * 124 + 38, Math.cos(L) * 124 + 64 - 26 * sl]; } // slaps the knee
  return { hip, lean, head, hN, hF, elbow: 1, fN: [30, 0], fF: [-28, 0] };
};
/** STOCKY mimes drowning: flaps his arms over his head, then pinches his nose and squats "under" */
const mockFlap = (t: number): Pose => {
  const f = Math.sin(t * 1.7);
  return { hip: [0, -H + 6 + 8 * Math.abs(f)], lean: -12, head: -30 + 6 * f, hN: [56 + 26 * f, -104 - 34 * f], hF: [-40 - 20 * f, -104 + 34 * f], elbow: 1, fN: [26, 0], fF: [-26, 0] };
};
const mockNose = (t: number): Pose => {
  const dip = Math.sin(clamp((t - 45) / 8) * Math.PI);
  return { hip: [-6, -132 - 26 * dip], lean: 14, head: 18, hN: [16 + 8 * Math.sin(t * 1.6), -AR + 8], hF: [34, -50], elbow: 1, fN: [54, 0], fF: [-46, 0] };
};
const doubterDay = (t: number, i: number, kind: number): Pose => {
  const base = laughPose(t, i, kind);
  if (kind !== 2 || t < 34 || t > 58) return base;
  const w1 = sm(34, 37, t) * (1 - sm(43, 46, t)), w2 = sm(43, 46, t) * (1 - sm(52, 56, t));
  return mixPose(mixPose(base, mockFlap(t), w1), mockNose(t), w2);
};
/** HA HA bubbles: [doubter, pop frame] — two per sink, never more than two on screen */
const HAHA: [number, number][] = [[0, -8], [2, -2], [1, 33], [3, 37], [0, 60], [3, 64]];

// ---------------------------------------------------------------- the arena: seated doubters
const SIT: Pose = { hip: [0, -106], lean: 6, head: -14, hN: [70, 70], hF: [56, 76], fN: [92, 0], fF: [116, 0] };
const STAND_UP_DX = 86;
const arenaDoubter = (t: number, i: number): { pose: Pose; dx: number } => {
  const sway = Math.sin(t * 0.13 + i * 1.7);
  const show: Pose = { ...SIT, lean: 4 + sway, head: -16, hN: [92, 18 + 4 * sway], hF: [44, 84] }; // ticket held out in front
  const watch: Pose = { ...SIT, lean: 6 + sway, head: -8, hN: [74, 52], hF: [46, 84] };
  const edge: Pose = { ...SIT, hip: [6, -104], lean: 24, head: -26, hN: [84, 40], hF: [62, 60] }; // edge of the seat
  let pose = mixPose(show, watch, sm(98 + i * 2, 110 + i * 2, t));
  pose = mixPose(pose, edge, sm(164 + i * 2, 176 + i * 2, t));
  if (t < LOCK) return { pose, dx: 0 };
  const open = Math.pow(Math.abs(Math.sin(t * 0.42 + i * 0.8)), 0.7); // hands meet when 0
  const standClap: Pose = { hip: [0, -H + 2 - 4 * (1 - open)], lean: 2 - 3 * open, head: -18, hN: [70, 62 + 4 * open], hF: [lerp(66, 16, open), lerp(64, 86, open)], elbow: 1, fN: [26, 0], fF: [-24, 0] };
  const recoil: Pose = { ...SIT, hip: [-8, -106], lean: -20, head: -24, hN: [-10, -AR + 8], hF: [-20, -80], elbow: 1 }; // ticket hand flung up, other hand on the head
  const r0 = LOCK + 1 + i * 1.5, s0 = LOCK + 10 + i * 2;
  const rec = sm(r0, r0 + 4, t), up = sm(s0, s0 + 9, t);
  pose = mixPose(pose, recoil, rec);
  if (up > 0) {
    const standing = mixPose(recoil, standClap, up);
    pose = mixPose({ ...standing, fN: lerpV([92, 0], [26, 0], up), fF: lerpV([116, 0], [-24, 0], up) }, standClap, sm(s0 + 9, s0 + 13, t));
  }
  return { pose, dx: STAND_UP_DX * up };
};

// ---------------------------------------------------------------- the race (arena): YOU + 2 rivals in further lanes
type Lane = { s: number; surf: number; blk: number };
const LANE: Lane[] = [{ s: 0.85, surf: SURF, blk: 1186 }, { s: 0.62, surf: 1299, blk: 1190 }, { s: 0.5, surf: 1281, blk: 1182 }];
const RIVAL_LAG = [0, 0.12, 0.17], RIVAL_DELAY = [0, 5, 8]; // rivals react later off the blocks and swim slower
const SWIM0 = T0 + 24; // surfaces and starts stroking
const P_STROKE = (LOCK - SWIM0) / 4.5; // frames per full arm cycle (4.5 cycles: the near hand lands on the wall at LOCK)
const VS = 20; // swim speed px/frame
const TAKE0: Pose = { hip: [-36, -110], lean: 80, head: 26, hN: [0, 0], hF: [0, 0], elbow: 1, fN: [24, 0], fF: [-62, -2] };
const DRIVE: Pose = { hip: [40, -150], lean: 68, head: -4, hN: [132, -53], hF: [128, -46], elbow: 1, fN: [30, 0], fF: [-10, -40] };
const STREAM: Pose = { hip: [0, -H], lean: 0, head: 8, hN: [8, -AR + 2], hF: [-2, -AR + 4], elbow: 1, fN: [5, 0], fF: [-5, -3] };
const LOOP: V[] = [[12, -AR + 6], [58, -108], [94, -18], [70, 78], [18, 126], [-52, 96], [-94, 10], [-74, -86]];
const cr = (p0: V, p1: V, p2: V, p3: V, u: number): V => {
  const u2 = u * u, u3 = u2 * u;
  const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
};
/** freestyle hand path (shoulder-relative, body local: +x = down into the water, -y = ahead). 0 = entry/extended, 0-0.55 pull, then recovery over the water */
const armLoop = (ph: number): V => {
  ph = ((ph % 1) + 1) % 1;
  const q = ph < 0.55 ? (ph / 0.55) * 4 : 4 + ((ph - 0.55) / 0.45) * 4;
  const i = Math.floor(q) % 8, u = q - Math.floor(q);
  return cr(LOOP[(i + 7) % 8], LOOP[i], LOOP[(i + 1) % 8], LOOP[(i + 2) % 8], u);
};
const swimPose = (pn: number, pf: number, kick: number, dolphin = false): Pose => {
  const f = ((pn % 1) + 1) % 1, br = Math.exp(-Math.pow((f - 0.72) / 0.12, 2));
  const kN = 18 * Math.sin(kick), kF = dolphin ? kN : -kN;
  return { hip: [0, -H], lean: 3 * Math.sin(pn * TAU), head: 10 - 34 * br, hN: armLoop(pn), hF: armLoop(pf), elbow: 1, fN: [kN, -2], fF: [kF, -2] };
};
const blockRoot = (L: Lane): V => [SW - 50 * (L.s / LANE[0].s), L.blk];
/** the take-your-marks crouch, hands gripping the front edge of the block; set = rocked back */
const takePose = (L: Lane, set: number): Pose => {
  const p: Pose = { ...TAKE0, hip: [TAKE0.hip[0] - 6 * set, TAKE0.hip[1] + 2 * set] };
  const sh = solvePose(p).sh, rb = blockRoot(L), front: V = [(SW + 2 - rb[0]) / L.s, 2 / L.s];
  const h: V = [front[0] - sh[0], front[1] - sh[1]];
  return { ...p, hN: h, hF: [h[0] - 6, h[1] - 2] };
};
const ENTRY_X = SW + 420; // where the hands enter the water on the dive
type Keys = { RB: V; HD: V; HE: V; HS: V; HT: V; vE: number; ysw: number };
const keysFor = (L: Lane): Keys => {
  const s = L.s, RB = blockRoot(L);
  const HD: V = [RB[0] + s * DRIVE.hip[0], RB[1] + s * DRIVE.hip[1]];
  const js = solvePose(STREAM), E: V = [ENTRY_X, L.surf];
  const HE = anchor([js.wN[0] - STREAM.hip[0], js.wN[1] - STREAM.hip[1]], 112, s, E);
  const jt = solvePose(swimPose(0, 0.5, 0)), reach = rotV([jt.wN[0] - jt.hip[0], jt.wN[1] - jt.hip[1]], 87);
  const ysw = L.surf - 2 * (s / LANE[0].s);
  const HT: V = [WALL - 2 - s * reach[0], ysw];
  const HS: V = [HT[0] - VS * (LOCK - SWIM0), ysw];
  return { RB, HD, HE, HS, HT, vE: (1.69 * (HE[0] - HD[0])) / 12, ysw };
};
const KEYS = LANE.map(keysFor);
/** a swimmer at lane time tau (up to the touch) */
const raceFig = (li: number, tau: number): Fig => {
  const L = LANE[li], k = KEYS[li], s = L.s;
  let pose: Pose, rot = 0, hip: V;
  if (tau < T0) {
    const set = sm(T0 - 8, T0 - 2, tau) * (1 - sm(T0 - 1, T0 + 0.5, tau));
    pose = takePose(L, set);
    pose = { ...pose, hip: [pose.hip[0], pose.hip[1] + Math.sin(tau * 0.2) * 1.5] };
    return { pose, rot: 0, root: k.RB };
  }
  if (tau < T0 + 4) return { pose: mixPose(takePose(L, 0), DRIVE, ease.inOut((tau - T0) / 4)), rot: 0, root: k.RB };
  if (tau < T0 + 16) {
    const w = (tau - T0 - 4) / 12, u = w + 0.11 * Math.sin(TAU * w);
    hip = [lerp(k.HD[0], k.HE[0], u), lerp(k.HD[1], k.HE[1], u) - 62 * (s / LANE[0].s) * 4 * u * (1 - u)];
    if (tau < T0 + 8) { const e = ease.inOut((tau - T0 - 4) / 4); pose = mixPose(DRIVE, STREAM, e); rot = 68 * e; }
    else { pose = STREAM; rot = lerp(68, 112, ease.inOut((tau - T0 - 8) / 8)); }
  } else if (tau < SWIM0) {
    const w = (tau - T0 - 16) / 8;
    hip = [herm(tau, T0 + 16, SWIM0, k.HE[0], k.HS[0], k.vE, VS), lerp(k.HE[1], k.ysw, ease.inOut(w)) + 84 * (s / LANE[0].s) * Math.sin(Math.PI * w)];
    rot = lerp(112, 87, ease.inOut(w));
    const glide = swimPose(0.5 * ease.inOut(clamp((tau - T0 - 18) / 6)), 0, tau * 0.7, true);
    pose = mixPose(STREAM, glide, ease.inOut(clamp((tau - T0 - 16) / 2)));
  } else {
    const tt = Math.min(tau, LOCK), pn = 0.5 + (tt - SWIM0) / P_STROKE;
    hip = [k.HS[0] + VS * (tt - SWIM0), k.ysw + 2.5 * Math.sin(tau * 0.9)];
    rot = 87 + 1.5 * Math.sin(pn * TAU);
    pose = swimPose(pn, pn + 0.5, tau * 0.95);
  }
  return { pose, rot, root: anchor(pose.hip, rot, s, hip) };
};
/** a rival after his (late) touch: swings upright, hangs on the wall, head down */
const HANG: Pose = { hip: [0, -H + 10], lean: 16, head: 34, hN: [100, -20], hF: [94, -14], elbow: 1, fN: [10, 0], fF: [-16, -6] };
const rivalFig = (li: number, t: number): Fig => {
  const tau = t - Math.min(Math.max(0, t - T0), RIVAL_DELAY[li]) - RIVAL_LAG[li] * Math.max(0, t - T0 - 16);
  if (tau <= LOCK) return raceFig(li, tau);
  const L = LANE[li], f0 = raceFig(li, LOCK), w = ease.inOut(clamp((tau - LOCK) / 10));
  const pose = mixPose(f0.pose, HANG, w), rot = lerp(f0.rot, 6, w);
  const hand = toW(f0, L.s)(solvePose(f0.pose).wN);
  return { pose, rot, root: anchor(solvePose(pose).wN, rot, L.s, hand) };
};
/** YOU after the touch: upright at the wall, goggles up, fist up */
const AS = LANE[0].s, HEAD_R = BONE.head * 1.18;
const youPost = (t: number): { fig: Fig; gog: number; fist: number } => {
  const u = t - LOCK, f0 = raceFig(0, LOCK), j0 = solvePose(f0.pose), S0 = toW(f0, AS)(j0.sh);
  const wv = ease.inOut(clamp((u - 1) / 11)), rot = lerp(f0.rot, 0, wv);
  const SEND: V = [WALL - 104, SURF - 84];
  const shW = lerpV(S0, SEND, ease.inOut(clamp((u - 1) / 13)));
  const lg = t * 0.35;
  const tread: Pose = { hip: [0, -H + 4], lean: -2 + 2 * Math.sin(t * 0.2), head: -14, hN: [0, 0], hF: [0, 0], elbow: 1, fN: [30 + 26 * Math.cos(lg), -46 - 26 * Math.sin(lg)], fF: [-10 + 26 * Math.cos(lg + Math.PI), -46 - 26 * Math.sin(lg + Math.PI)] };
  const base = mixPose(f0.pose, tread, wv), jb = solvePose(base);
  const hd = rotV([jb.head[0] - jb.sh[0], jb.head[1] - jb.sh[1]], rot);
  const headW: V = [shW[0] + AS * hd[0], shW[1] + AS * hd[1]];
  const loc = (p: V): V => rotV([(p[0] - shW[0]) / AS, (p[1] - shW[1]) / AS], -rot);
  const R = HEAD_R * AS;
  const NW: V = [WALL - 6, SURF - 6], FW: V = [WALL - 6, SURF - 12];
  const G1: V = [headW[0] + 1.0 * R, headW[1] - 0.05 * R], G2: V = [headW[0] + 0.3 * R, headW[1] - 1.2 * R];
  const pump = u > 30 ? 16 * Math.abs(Math.sin((u - 30) * 0.42)) * (1 - sm(36, 44, u)) : 0;
  const FIST: V = [shW[0] + 28 * AS, shW[1] - (AR - 8) * AS - pump * AS];
  let hNw: V;
  if (u < 14) hNw = NW;
  else if (u < 19) hNw = lerpV(NW, G1, ease.inOut((u - 14) / 5));
  else if (u < 20) hNw = G1;
  else if (u < 24) hNw = lerpV(G1, G2, ease.inOut((u - 20) / 4));
  else hNw = lerpV(G2, FIST, ease.out(clamp((u - 24) / 6)));
  let hN = loc(hNw);
  if (u < 2) hN = lerpV(f0.pose.hN, hN, ease.inOut(u / 2));
  const hF = lerpV(f0.pose.hF, loc(FW), ease.inOut(clamp((u - 4) / 9)));
  const pose: Pose = { ...base, hN, hF, elbow: 1 };
  const gog = lerp(0.12, 1.2, ease.inOut(clamp((u - 20) / 4)));
  return { fig: { pose, rot, root: anchor(jb.sh, rot, AS, shW) }, gog, fist: sm(25, 29, u) };
};
const youArena = (t: number) => (t <= LOCK ? { fig: raceFig(0, t), gog: 0.12, fist: 0 } : youPost(t));
/** hand entries (strokes) for the splashes + sound, precomputed */
const ENTRIES: { t: number; li: number; arm: 0 | 1 }[] = (() => {
  const out: { t: number; li: number; arm: 0 | 1 }[] = [];
  for (let li = 0; li < 3; li++) {
    let pN = 0, pF = 0;
    for (let t = T0 + 14; t < LEN; t += 0.5) {
      if (li === 0 && t > LOCK) break;
      const f = li === 0 ? raceFig(0, t) : rivalFig(li, t);
      const j = worldJ(f, LANE[li].s), sy = LANE[li].surf;
      if (t > T0 + 14) {
        if (pN < sy - 2 && j.wN[1] >= sy - 2) out.push({ t: Math.round(t), li, arm: 0 });
        if (pF < sy - 2 && j.wF[1] >= sy - 2) out.push({ t: Math.round(t), li, arm: 1 });
      }
      pN = j.wN[1]; pF = j.wF[1];
    }
  }
  return out;
})();

// ---------------------------------------------------------------- camera
type Cam = { z: number; F: V; C: V };
/** the doubters' frame: identical just before and after the flip, and where the race lands */
const C0: Cam = { z: 1.1, F: [600, 1240], C: [540, 1252] };
/** day 1 starts a touch wider and pushes in very slowly onto the laughing gallery (no jolts) */
const DAY0: Cam = { z: 1.04, F: [600, 1240], C: [540, 1252] };
const CAM_END: Cam = { z: 1.25, F: [760, 1060], C: [560, 1180] };
const lerpCam = (a: Cam, b: Cam, u: number): Cam => ({ z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), u)), F: lerpV(a.F, b.F, u), C: lerpV(a.C, b.C, u) });
/** the race: a WIDE tracking shot (RZ) that keeps him on the left third with a long stretch of pool ahead */
const RZ = 0.74;
const raceCam = (t: number): Cam => ({ z: RZ, F: [worldJ(raceFig(0, Math.min(t, LOCK)), AS).hip[0] + 380, 1200], C: [540, 1216] });
const camAt = (t: number): Cam => {
  if (t < FLIP) return lerpCam(DAY0, C0, sm(0, 74, t));
  if (t < 88) return C0;
  if (t < 104) return lerpCam(C0, raceCam(104), ease.inOut((t - 88) / 16));
  if (t < LOCK + 8) return lerpCam(raceCam(t), C0, sm(164, 186, t));
  return lerpCam(C0, CAM_END, sm(LOCK + 8, LOCK + 46, t));
};
const camT = (c: Cam) => `translate(${c.C[0]} ${c.C[1]}) scale(${c.z}) translate(${-c.F[0]} ${-c.F[1]})`;
const camP = (c: Cam, p: V): V => [c.C[0] + (p[0] - c.F[0]) * c.z, c.C[1] + (p[1] - c.F[1]) * c.z];

// ---------------------------------------------------------------- water
type Rip = { t0: number; x: number; a: number };
const surfY = (x: number, t: number, rips: Rip[], base: number, calm = 1) => {
  let y = base + calm * (2.4 * Math.sin(x * 0.021 + t * 0.16) + 1.4 * Math.sin(x * 0.051 - t * 0.12));
  for (const r of rips) {
    const a = t - r.t0;
    if (a <= 0 || a > 45) continue;
    const R = a * 7, d = Math.abs(x - r.x);
    if (d > R + 24) continue;
    y += (r.a * Math.exp(-a / 15) * clamp((R + 24 - d) / 48) * Math.sin((d - R) * 0.085)) / (1 + d / 160);
  }
  return y;
};
const surfPts = (x0: number, x1: number, t: number, rips: Rip[], base: number, calm = 1) => {
  const pts: V[] = [];
  for (let x = x0; x < x1; x += 12) pts.push([x, surfY(x, t, rips, base, calm)]);
  pts.push([x1, surfY(x1, t, rips, base, calm)]);
  return pts;
};
const ptsD = (pts: V[]) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
/** splash droplets: ballistic arcs that fall back into the water */
const Drops: React.FC<{ t: number; t0: number; at: V; n: number; seed: number; v?: [number, number]; cone?: number; dir?: number; g?: number; size?: number; surf: number; dark?: boolean }> = ({ t, t0, at, n, seed, v = [5, 12], cone = 80, dir = 0, g = 0.9, size = 5, surf, dark }) => {
  const a = t - t0;
  if (a < 0 || a > 36) return null;
  const out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const h1 = hash(seed * 91.7 + i * 7.31), h2 = hash(seed * 13.3 + i * 3.77), h3 = hash(seed * 5.1 + i * 11.9);
    const ang = (dir + (h1 - 0.5) * cone) * D2R, sp = lerp(v[0], v[1], h2);
    const vx = Math.sin(ang) * sp, vy = -Math.cos(ang) * sp;
    const x = at[0] + vx * a, y = at[1] + vy * a + 0.5 * g * a * a;
    if (a > 2 && y > surf + 2) continue;
    const r = size * (0.5 + h3), va = Math.atan2(vy + g * a, vx) / D2R;
    out.push(<ellipse key={i} cx={x} cy={y} rx={r * 1.35} ry={r} transform={`rotate(${va} ${x} ${y})`} fill={dark ? "#dfe9f2" : "#f2f7fb"} stroke={dark ? "#0d1720" : "#33414d"} strokeWidth={1.4} />);
  }
  return <g>{out}</g>;
};
/** the white water sheet thrown up on both sides of a plunge */
const Crown: React.FC<{ t: number; t0: number; x: number; surf: number; w: number; h: number; dur?: number; op?: number }> = ({ t, t0, x, surf, w, h, dur = 16, op = 0.9 }) => {
  const a = (t - t0) / dur;
  if (a < 0 || a > 1) return null;
  const hh = h * Math.sin(Math.PI * Math.min(1, a * 1.15)), sp = w * (0.55 + 0.9 * ease.out(a));
  const side = (k: number) => `M${x + k * sp * 0.35} ${surf + 2} Q${x + k * sp * 0.75} ${surf - hh * 0.7} ${x + k * (sp + 14)} ${surf - hh} Q${x + k * sp * 0.95} ${surf - hh * 0.45} ${x + k * sp * 1.05} ${surf + 2} Z`;
  return (
    <g opacity={op * (1 - a * a)}>
      <path d={side(-1)} fill="#f4f8fb" stroke="#2a3540" strokeWidth={2} />
      <path d={side(1)} fill="#f4f8fb" stroke="#2a3540" strokeWidth={2} />
      <ellipse cx={x} cy={surf} rx={sp * 0.9} ry={8} fill="#fff" opacity={0.7} />
    </g>
  );
};
const Bubbles: React.FC<{ t: number; t0: number; from: (b: number) => V; surf: number; n?: number; seed?: number }> = ({ t, t0, from, surf, n = 10, seed = 1 }) => {
  const out: React.ReactNode[] = [];
  for (let k = 0; k < n; k++) {
    const b = t0 + k * 1.1, a = t - b;
    if (a < 0 || a > 30) continue;
    const p0 = from(b), r = 4 + hash(seed * 7 + k * 3.1) * 7;
    const y = p0[1] - (2.6 * a + 0.11 * a * a), x = p0[0] + 7 * Math.sin(a * 0.5 + k) + (hash(seed + k) - 0.5) * 30;
    if (y < surf + r) continue;
    out.push(<circle key={k} cx={x} cy={y} r={r} fill="#ffffff" fillOpacity={0.25} stroke="#f4f8fb" strokeWidth={2.2} />);
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- props on the figures
/** an inflatable armband on the upper arm (shoulder -> elbow), in the hero's local coords */
const Armband: React.FC<{ a: V; b: V; far?: boolean }> = ({ a, b, far }) => {
  const c = lerpV(a, b, 0.6), ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  return (
    <g transform={`translate(${c[0]} ${c[1]}) rotate(${ang})`}>
      <rect x={-28} y={-35} width={56} height={70} rx={26} fill={far ? "#d9701a" : "#ff8a1f"} stroke={INK} strokeWidth={5} />
      <line x1={0} y1={-37} x2={0} y2={37} stroke={far ? "#9a4a0c" : "#b85a10"} strokeWidth={5} />
      <rect x={-21} y={-30} width={12} height={26} rx={6} fill="#fff" opacity={far ? 0.2 : 0.55} />
      <rect x={7} y={-48} width={12} height={12} rx={3} fill="#f6f6f6" stroke={INK} strokeWidth={2.5} />
    </g>
  );
};
/** swim cap over the crown + goggles (lens angle gog: 0.12 = on the eyes, 1.2 = pushed up), local coords */
const CapGoggles: React.FC<{ j: Joints; gog: number; dark?: boolean }> = ({ j, gog, dark }) => {
  const [hx, hy] = j.head, R = HEAD_R + 2;
  const ang = (Math.atan2(j.head[0] - j.neck[0], -(j.head[1] - j.neck[1])) * 180) / Math.PI;
  const p = (th: number, r = R): V => [hx + r * Math.cos(th), hy - r * Math.sin(th)];
  const a0 = p(0.5), a1 = p(Math.PI + 0.35), L = p(gog, R - 1), S = p(Math.PI - 0.05 + (gog - 0.12) * 0.55, R - 2);
  const h0 = p(1.2, R - 6), h1 = p(2.0, R - 6);
  return (
    <g transform={`rotate(${ang} ${hx} ${hy})`}>
      <path d={`M${a0[0]} ${a0[1]} A ${R} ${R} 0 0 0 ${a1[0]} ${a1[1]} Z`} fill={dark ? "#3a3a40" : "#e4e4e4"} stroke={INK} strokeWidth={3.5} />
      <path d={`M${h0[0]} ${h0[1]} A ${R - 6} ${R - 6} 0 0 0 ${h1[0]} ${h1[1]}`} fill="none" stroke="#fff" strokeWidth={4} opacity={dark ? 0.2 : 0.6} strokeLinecap="round" />
      <line x1={S[0]} y1={S[1]} x2={L[0]} y2={L[1]} stroke="#1b1b1f" strokeWidth={6} strokeLinecap="round" />
      <g transform={`translate(${L[0]} ${L[1]}) rotate(${-gog / D2R + 90})`}>
        <rect x={-11} y={-5} width={22} height={15} rx={6} fill="#16161a" stroke={INK} strokeWidth={2.5} />
        <line x1={-5} y1={0} x2={3} y2={0} stroke="#fff" strokeWidth={2.5} strokeLinecap="round" opacity={0.8} />
      </g>
    </g>
  );
};
/** theatre seat, side view, facing left: seat, backrest on the right */
const Chair: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-6} y={-108} width={16} height={108} fill="#2a2a30" stroke={INK} strokeWidth={4} />
    <rect x={-78} y={-118} width={118} height={22} rx={8} fill="#3d3d45" stroke={INK} strokeWidth={4} />
    <rect x={26} y={-262} width={26} height={160} rx={10} fill="#3d3d45" stroke={INK} strokeWidth={4} transform="rotate(8 40 -110)" />
  </g>
);
const Ticket: React.FC<{ at: V; s: number; ang: number }> = ({ at, s, ang }) => (
  <g transform={`translate(${at[0]} ${at[1]}) rotate(${ang}) scale(${s})`}>
    <g transform="translate(-122 -35)">
      <rect x={0} y={0} width={132} height={70} rx={7} fill={GOLD} stroke={INK} strokeWidth={4.5} />
      <line x1={104} y1={5} x2={104} y2={65} stroke="#7a4c08" strokeWidth={3} strokeDasharray="6 5" />
      <path d="M118 28 l3.5 7 7.5 1 -5.5 5 1.5 7.5 -7 -3.6 -7 3.6 1.5 -7.5 -5.5 -5 7.5 -1 Z" fill="#7a4c08" />
      <text x={52} y={31} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={25} fill="#2c1c04" letterSpacing={1}>FRONT</text>
      <text x={52} y={58} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={25} fill="#2c1c04" letterSpacing={1}>ROW</text>
    </g>
  </g>
);

// ---------------------------------------------------------------- day 1 world: a public pool hall in grey afternoon light
const Defs1: React.FC = () => (
  <defs>
    <pattern id="pl-tile" width={44} height={44} patternUnits="userSpaceOnUse">
      <rect width={44} height={44} fill="#8d9195" /><rect x={0} y={0} width={44} height={2.5} fill="#74787c" /><rect x={0} y={0} width={2.5} height={44} fill="#74787c" />
    </pattern>
    <pattern id="pl-utile" width={40} height={40} patternUnits="userSpaceOnUse">
      <rect width={40} height={40} fill="#c4ccd2" /><rect x={0} y={0} width={40} height={3} fill="#98a3ab" /><rect x={0} y={0} width={3} height={40} fill="#98a3ab" />
    </pattern>
    <pattern id="pl-atile" width={40} height={40} patternUnits="userSpaceOnUse">
      <rect width={40} height={40} fill="#26323d" /><rect x={0} y={0} width={40} height={3} fill="#1a232c" /><rect x={0} y={0} width={3} height={40} fill="#1a232c" />
    </pattern>
    <pattern id="pl-conc" width={60} height={60} patternUnits="userSpaceOnUse">
      <rect width={60} height={60} fill="#2b2c2f" /><circle cx={12} cy={18} r={3} fill="#36373b" /><circle cx={40} cy={44} r={4} fill="#36373b" /><circle cx={48} cy={10} r={2} fill="#232427" />
    </pattern>
    <linearGradient id="pl-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e4e7ea" /><stop offset="1" stopColor="#aab0b5" /></linearGradient>
    <linearGradient id="pl-shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity={0.16} /><stop offset="1" stopColor="#fff" stopOpacity={0} /></linearGradient>
    <linearGradient id="pl-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity={0.3} /><stop offset="1" stopColor="#ffffff" stopOpacity={0} /></linearGradient>
    <linearGradient id="pl-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7d93a3" /><stop offset="1" stopColor="#3f5464" /></linearGradient>
    <linearGradient id="pl-awater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a4256" /><stop offset="1" stopColor="#0c161f" /></linearGradient>
    <linearGradient id="pl-sb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#141419" /><stop offset="1" stopColor="#0a0a0d" /></linearGradient>
  </defs>
);

const Hall: React.FC = () => (
  <g>
    <rect x={-400} y={200} width={1900} height={1060} fill="url(#pl-tile)" />
    {[40, 420, 800].map((x) => (
      <g key={x}>
        <rect x={x} y={640} width={300} height={226} fill="#3a3c40" />
        <rect x={x + 10} y={650} width={280} height={206} fill="url(#pl-glass)" />
        {[1, 2].map((k) => <rect key={k} x={x + (k * 300) / 3 - 4} y={650} width={8} height={206} fill="#3a3c40" />)}
        <rect x={x + 10} y={750} width={280} height={7} fill="#3a3c40" />
        <rect x={x - 8} y={864} width={316} height={14} fill="#a7abaf" stroke={INK} strokeWidth={3} />
      </g>
    ))}
    {/* light shafts from the windows onto the water */}
    {[40, 420, 800].map((x) => <path key={x} d={`M${x + 10} 654 L${x + 290} 654 L${x + 120} 1324 L${x - 200} 1324 Z`} fill="url(#pl-shaft)" />)}
    {/* BEGINNERS sign + lifebuoy on the wall (left of the gallery) */}
    <g transform="translate(200 930)">
      <rect x={-112} y={-30} width={224} height={60} rx={6} fill="#f2f2f2" stroke={INK} strokeWidth={4} />
      <text x={0} y={12} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={32} fill="#1c1c20" letterSpacing={2}>BEGINNERS</text>
    </g>
    <g transform="translate(200 1080)">
      <circle r={52} fill="none" stroke={INK} strokeWidth={30} />
      <circle r={52} fill="none" stroke="#e9e9e9" strokeWidth={24} />
      {[0, 90, 180, 270].map((a) => <path key={a} transform={`rotate(${a + 45})`} d="M40 -10 L64 -10 L64 10 L40 10 Z" fill="#8a8d91" stroke={INK} strokeWidth={2} />)}
    </g>
  </g>
);
/** the public-pool gallery behind the far side of the water: bleacher steps, a floor at G, a concrete front face */
const GX0 = 410;
const Gallery: React.FC = () => (
  <g>
    {[3, 2, 1, 0].map((k) => {
      const y = G - 64 * (k + 1);
      return (
        <g key={k}>
          <rect x={GX0} y={y} width={1300} height={64} fill={k % 2 ? "#45484c" : "#4e5155"} />
          <rect x={GX0} y={y} width={1300} height={12} fill="#6c7074" stroke={INK} strokeWidth={2} />
        </g>
      );
    })}
    <rect x={GX0 - 26} y={G - 270} width={26} height={1240 - G + 270} fill="#5f6367" stroke={INK} strokeWidth={3} />
    <rect x={GX0} y={G} width={1300} height={1240 - G} fill="#3f4246" />
    <rect x={GX0} y={G - 4} width={1300} height={8} fill="#c4c7ca" stroke={INK} strokeWidth={2} />
  </g>
);
/** the gallery railing, in front of the doubters (they lean on it) */
const Railing: React.FC = () => (
  <g>
    {Array.from({ length: 16 }, (_, k) => <rect key={k} x={GX0 + 6 + k * 86} y={G - 96} width={5} height={96} fill="#2c2e32" />)}
    <rect x={GX0} y={G - 50} width={1300} height={4} fill="#2c2e32" />
    <rect x={GX0} y={G - 102} width={1300} height={10} rx={5} fill="#4a4d52" stroke={INK} strokeWidth={2.5} />
  </g>
);
/** the deck to the right of the finish wall + the cut face below it (day or night palette) */
const Deck: React.FC<{ night?: boolean; x0?: number; x1?: number }> = ({ night, x0 = WALL, x1 = 1900 }) => {
  const top = night ? "#2a2c31" : "#b4b7ba", line = night ? "#1c1d21" : "#8d9094", edge = night ? "#4a4d54" : "#d9dbdd";
  return (
    <g>
      <path d={`M${x0} 1240 L${x1} 1240 L${x1} 1330 L${x0} 1330 Z`} fill={top} />
      {Array.from({ length: 16 }, (_, k) => <line key={k} x1={x0 + 20 + k * 60} y1={1240} x2={x0 + k * 66} y2={1330} stroke={line} strokeWidth={2.5} />)}
      {[1262, 1290].map((y) => <line key={y} x1={x0} y1={y} x2={x1} y2={y} stroke={line} strokeWidth={2} />)}
      <rect x={x0 - 6} y={1316} width={x1 - x0 + 6} height={16} rx={6} fill={edge} stroke={INK} strokeWidth={3} />
      <rect x={x0} y={1332} width={x1 - x0} height={1100} fill="url(#pl-conc)" />
      <line x1={x0} y1={1332} x2={x0} y2={BOT + 40} stroke={INK} strokeWidth={5} />
    </g>
  );
};
const PoolShell: React.FC<{ night?: boolean; x0: number }> = ({ night, x0 }) => (
  <g>
    {/* the far wall of the pool, seen through the water */}
    <rect x={x0} y={FAR} width={WALL - x0} height={BOT - FAR} fill={night ? "url(#pl-atile)" : "url(#pl-utile)"} />
    {/* far deck + far edge, then the water's top surface seen at a grazing angle (lighter band) */}
    <rect x={x0 - 1400} y={1240} width={WALL - x0 + 2400} height={FAR - 1240} fill={night ? "#202228" : "#a3a7aa"} />
    <rect x={x0 - 1400} y={FAR - 6} width={WALL - x0 + 1400} height={8} fill={night ? "#3a3d44" : "#d4d7d9"} stroke={INK} strokeWidth={2} />
    <rect x={x0} y={FAR + 2} width={WALL - x0} height={SURF - FAR + 4} fill={night ? "#1c3245" : "#aebfcb"} />
    {[0, 1, 2, 3].map((k) => <line key={k} x1={x0} y1={FAR + 12 + k * 14} x2={WALL} y2={FAR + 12 + k * 14} stroke="#fff" strokeWidth={1.5} opacity={night ? 0.08 : 0.25} />)}
    {/* floor slab under the pool */}
    <rect x={x0 - 1400} y={BOT} width={WALL - x0 + 2400} height={900} fill="url(#pl-conc)" />
    <line x1={x0 - 200} y1={BOT} x2={WALL} y2={BOT} stroke={INK} strokeWidth={5} />
  </g>
);

// ---------------------------------------------------------------- night arena (world layers)
const CROWD = (() => {
  const a: { x: number; y: number; s: number; i: number; tone: number }[] = [];
  for (let r = 0; r < 13; r++) {
    const y = 470 + r * 48, s = 0.72 + r * 0.04;
    for (let c = 0; c < 90; c++) {
      const i = r * 100 + c, j = (hash(i) - 0.5) * 8;
      a.push({ x: -1000 + c * 33 * s + (r % 2) * 16 + j, y, s, i, tone: 14 + r * 2 });
    }
  }
  return a;
})();
const PAR = 0.55; // the stands move at 45% of the camera pan (depth)
const Crowd: React.FC<{ t: number; up: number; flash: number; vis: [number, number] }> = ({ t, up, flash, vis }) => (
  <g>
    {CROWD.map((f) => {
      if (f.x < vis[0] - 40 || f.x > vis[1] + 40) return null;
      const st = clamp(up * 1.4 - hash(f.i * 3.3) * 0.4), bobY = Math.abs(Math.sin(t * 0.45 + f.i)) * 6 * st;
      const yy = f.y - st * 14 * f.s - bobY, c = `rgb(${f.tone + 10},${f.tone + 10},${f.tone + 16})`, armUp = st > 0.5 && hash(f.i * 7.7) < 0.55;
      const fl = hash(f.i * 13.1 + Math.floor(t / 2) * 0.731) < flash;
      return (
        <g key={f.i}>
          {armUp && <path d={`M${f.x - 9 * f.s} ${yy - 20 * f.s} L${f.x - 16 * f.s} ${yy - 52 * f.s - Math.sin(t * 0.5 + f.i) * 6} M${f.x + 9 * f.s} ${yy - 20 * f.s} L${f.x + 16 * f.s} ${yy - 52 * f.s - Math.cos(t * 0.5 + f.i) * 6}`} stroke={c} strokeWidth={6 * f.s} strokeLinecap="round" />}
          <path d={`M${f.x - 17 * f.s} ${yy + 16} L${f.x - 15 * f.s} ${yy - 14 * f.s} Q${f.x} ${yy - 24 * f.s} ${f.x + 15 * f.s} ${yy - 14 * f.s} L${f.x + 17 * f.s} ${yy + 16} Z`} fill={c} stroke={INK} strokeWidth={2} />
          <circle cx={f.x} cy={yy - 32 * f.s} r={10 * f.s} fill={c} stroke={INK} strokeWidth={2} />
          {fl && <g><circle cx={f.x + 6} cy={yy - 46 * f.s} r={22} fill="#fff" opacity={0.22} /><circle cx={f.x + 6} cy={yy - 46 * f.s} r={6} fill="#fff" /></g>}
        </g>
      );
    })}
  </g>
);
const raceClock = (t: number) => {
  const sec = t < T0 ? 0 : (Math.min(t, LOCK) - T0) * (21.42 / (LOCK - T0));
  return `${Math.floor(sec)}.${String(Math.floor((sec % 1) * 100)).padStart(2, "0")}`;
};
/** hangs above the stands (parallax layer): x 300-720, y 690-900 */
const Scoreboard: React.FC<{ t: number }> = ({ t }) => {
  const won = t >= LOCK, blink = won && t < LOCK + 24 ? (Math.floor((t - LOCK) / 3) % 2 === 0 ? 1 : 0.35) : 1;
  return (
    <g transform="translate(230 -80)">
      <line x1={150} y1={460} x2={150} y2={770} stroke="#2c2c34" strokeWidth={5} /><line x1={410} y1={460} x2={410} y2={770} stroke="#2c2c34" strokeWidth={5} />
      <rect x={70} y={770} width={420} height={210} rx={10} fill="url(#pl-sb)" stroke="#3c3c46" strokeWidth={5} />
      <text x={280} y={812} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={28} fill="#c9c9d0" letterSpacing={3}>FINAL · 50 m</text>
      <line x1={92} y1={826} x2={468} y2={826} stroke="#2e2e36" strokeWidth={3} />
      {!won && <text x={280} y={912} textAnchor="middle" fontFamily='"Consolas", "Courier New", monospace' fontWeight={700} fontSize={80} fill="#f2f2f2">{raceClock(t)}</text>}
      {won && <g opacity={blink}>
        <rect x={84} y={838} width={392} height={128} rx={8} fill={GOLD} opacity={0.16} />
        <text x={110} y={930} fontFamily={SANS} fontWeight={900} fontSize={84} fill={GOLD} stroke="#000" strokeWidth={6} paintOrder="stroke">1</text>
        <text x={190} y={930} fontFamily={SANS} fontWeight={900} fontSize={84} fill={GOLD} stroke="#000" strokeWidth={6} paintOrder="stroke" letterSpacing={4}>YOU</text>
        <text x={466} y={926} textAnchor="end" fontFamily='"Consolas", "Courier New", monospace' fontWeight={700} fontSize={34} fill={GOLD}>{raceClock(LOCK)}</text>
      </g>}
    </g>
  );
};
/** stands, lights, scoreboard: drawn in the parallax layer */
const ArenaBack: React.FC<{ t: number; erupt: number; flash: number; vis: [number, number] }> = ({ t, erupt, flash, vis }) => (
  <g>
    <rect x={-1600} y={100} width={4000} height={1180} fill="#07070a" />
    {Array.from({ length: 13 }, (_, r) => <rect key={r} x={-1600} y={480 + r * 48} width={4000} height={6} fill="#121217" />)}
    <Crowd t={t} up={erupt} flash={flash} vis={vis} />
    {/* floodlight truss */}
    <rect x={-1600} y={380} width={4000} height={22} fill="#18181e" stroke="#2c2c34" strokeWidth={3} />
    {Array.from({ length: 13 }, (_, k) => {
      const x = -1000 + k * 250;
      return (
        <g key={k}>
          <path d={`M${x - 26} 406 L${x + 26} 406 L${x + 260} 1262 L${x - 260} 1262 Z`} fill="url(#pl-beam)" opacity={0.45} style={{ mixBlendMode: "screen" }} />
          <rect x={x - 34} y={396} width={68} height={22} rx={5} fill="#fbfbff" stroke="#2c2c34" strokeWidth={3} />
          <Glow at={[x, 408]} r={110} color="#ffffff" a={0.55} />
        </g>
      );
    })}
    <Scoreboard t={t} />
  </g>
);
/** lane ropes: alternating white / grey floats */
const Rope: React.FC<{ y: number; s: number; x0: number; x1: number; t: number }> = ({ y, s, x0, x1, t }) => {
  const step = 34 * s, n = Math.ceil((x1 - x0) / step), out: React.ReactNode[] = [<line key="c" x1={x0} y1={y} x2={x1} y2={y} stroke="#1a1c20" strokeWidth={4 * s} />];
  for (let k = 0; k <= n; k++) {
    const x = x0 + k * step, yy = y + 1.6 * Math.sin(x * 0.02 + t * 0.2);
    out.push(<rect key={k} x={x - 11 * s} y={yy - 10 * s} width={22 * s} height={20 * s} rx={7 * s} fill={k % 2 ? "#6c7076" : "#c9cdd2"} stroke={INK} strokeWidth={2} />);
  }
  return <g>{out}</g>;
};
const Block: React.FC<{ L: Lane; dim?: boolean }> = ({ L, dim }) => {
  const k = L.s / LANE[0].s, x1 = SW + 6, x0 = SW - 92 * k, top = L.blk;
  const f = dim ? "#2d2f35" : "#5a5d64", e = dim ? "#45474e" : "#c9ccd0";
  return (
    <g>
      <rect x={x0 + 26 * k} y={top + 10} width={28 * k} height={1300 - top} fill="#1d1e22" stroke={INK} strokeWidth={3} />
      <path d={`M${x0} ${top - 6 * k} L${x1} ${top + 2} L${x1} ${top + 18 * k} L${x0} ${top + 14 * k} Z`} fill={f} stroke={INK} strokeWidth={3.5} />
      <line x1={x0 + 4} y1={top - 4 * k} x2={x1 - 4} y2={top + 3} stroke={e} strokeWidth={3} />
      <path d={`M${x0 + 8} ${top - 5 * k} L${x0 + 30 * k} ${top - 24 * k} L${x0 + 40 * k} ${top - 3 * k} Z`} fill={f} stroke={INK} strokeWidth={2.5} />
    </g>
  );
};

// ---------------------------------------------------------------- the scene
const dayAt = (t: number) => (t < 80 ? 1 : t >= 100 ? 1000 : Math.round(Math.exp(lerp(0, Math.log(1000), ease.inOut((t - 80) / 20)))));
const RIVAL_LOOK: HeroLook[] = [YOU_LOOK, { ...DOUBT_LOOK, body: "#7a7a82", far: "#55555d" }, { ...DOUBT_LOOK, body: "#626269", far: "#46464d" }];
const DIM_LOOK: HeroLook = { ...DOUBT_LOOK, body: "#2f2f35", far: "#24242a", ink: "#050506" };
/** dim strangers in the arena front row, left and right of the four */
const STRANGERS = [140, 280, 1180, 0, -140, -280, -420, -560, -700, -840];
const GROUP_X = 740; // centre of the four

const DayWorld: React.FC<{ t: number }> = ({ t }) => {
  const you = day1(t), yj = worldJ(you, YS);
  const rips: Rip[] = [
    ...SINK.flatMap((s) => [{ t0: s, x: youX(s), a: 10 }, { t0: s + 12, x: youX(s + 12), a: 7 }]),
    ...SLAPS.map((s) => ({ t0: s.t, x: s.x, a: 4 })),
  ];
  const pts = surfPts(-400, WALL, t, rips, SURF);
  return (
    <g>
      <Hall />
      <Gallery />
      {/* the four in the gallery, laughing and pointing down at him */}
      {SINK.map((f) => (t >= f - 12 && t < f + 34) && <Rings key={`r${f}`} t={t} t0={f === 3 ? -7 : f + 2} at={[GROUP_X, G - 150]} n={3} r1={300} dur={24} squash={0.7} />)}
      {ORDER.map((i) => {
        const d = DP[i];
        return <Doubter key={i} kind={d.k} x={d.x} y={d.y} s={DS} pose={doubterDay(t, i, d.k)} flip shadow={0.3} />;
      })}
      <Railing />
      <PoolShell x0={-400} />
      {/* YOU, then the water in front of him (his submerged half is seen through it) */}
      <Hero x={you.root[0]} y={you.root[1]} s={YS} pose={you.pose} look={YOU_LOOK} shadow={0}
        behind={(j) => <Armband a={j.sh} b={j.eF} far />} hold={(j) => <Armband a={j.sh} b={j.eN} />} />
      <path d={`${ptsD(pts)} L${WALL} ${BOT} L-400 ${BOT} Z`} fill="url(#pl-water)" opacity={0.62} />
      <path d={ptsD(pts)} fill="none" stroke="#eef4f8" strokeWidth={5} opacity={0.85} />
      <path d={ptsD(pts.map(([x, y]) => [x, y + 16 + 3 * Math.sin(x * 0.03 + t * 0.2)] as V))} fill="none" stroke="#dfe8ee" strokeWidth={2.5} opacity={0.35} />
      {/* bubbles from his head while under */}
      {SINK.map((s) => <Bubbles key={s} t={t} t0={s + 3} from={(b) => worldJ(day1(b), YS).head} surf={SURF} seed={s} />)}
      {/* splashes */}
      {SLAPS.map((s, i) => <Drops key={`sl${i}`} t={t} t0={s.t} at={[s.x, SURF - 2]} n={5} seed={i + 3} v={[3, 7]} cone={110} g={0.8} size={4} surf={SURF} />)}
      {SINK.map((s) => (
        <g key={`sk${s}`}>
          <Crown t={t} t0={s + 1} x={youX(s)} surf={SURF} w={70} h={86} dur={18} />
          <Drops t={t} t0={s + 1} at={[youX(s), SURF - 6]} n={20} seed={s * 3} v={[6, 13]} cone={90} g={0.85} size={6} surf={SURF} />
          <Drops t={t} t0={s + 12} at={[youX(s + 12), SURF - 6]} n={12} seed={s * 3 + 1} v={[5, 10]} cone={100} g={0.85} size={5} surf={SURF} />
        </g>
      ))}
      {/* coughed spray */}
      {[13, 41].map((c) => <Drops key={`c${c}`} t={t} t0={c + 4} at={[yj.head[0] + 20, yj.head[1] + 10]} n={6} seed={c} v={[4, 7]} cone={50} dir={70} g={0.7} size={3} surf={SURF} />)}
      <Deck />
      {HAHA.map(([i, pop], n) => {
        const u = t - pop;
        if (u < 0 || u > 26) return null;
        const d = DP[i], f: Fig = { pose: doubterDay(t, i, d.k), rot: 0, root: [d.x, d.y] }, hj = worldJ(f, DS * DOUBTER_S[d.k], true);
        const k = ease.back(clamp(u / 6)) * (1 - ease.in(clamp((u - 20) / 6)));
        return <Bubble key={n} x={hj.head[0] - 30} y={hj.head[1] - 80 + Math.sin(u * 0.5) * 2} s={n % 2 ? "HA HA!" : "HA HA"} tail={[hj.head[0] - 10, hj.head[1] - 34]} size={40} k={k} red />;
      })}
    </g>
  );
};

const ArenaWorld: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const erupt = 0.3 * sm(166, 184, t) + 0.7 * sm(LOCK, LOCK + 10, t), boom = t >= LOCK ? clamp(1 - (t - LOCK) / 14) : 0;
  const flash = t < LOCK ? 0.003 + 0.01 * sm(166, 184, t) : lerp(0.1, 0.025, clamp((t - LOCK) / 45));
  const par = PAR * (cam.F[0] - 540);
  const vis: [number, number] = [cam.F[0] - 560 / cam.z - par, cam.F[0] + 560 / cam.z - par];
  const ya = youArena(t), you = ya.fig, yj = worldJ(you, AS);
  const rivals = [1, 2].map((li) => ({ li, f: rivalFig(li, t) }));
  const rips: Rip[] = [
    { t0: T0 + 16, x: ENTRY_X, a: 10 }, { t0: LOCK, x: WALL - 20, a: 8 },
    ...ENTRIES.filter((e) => e.li === 0).map((e) => ({ t0: e.t, x: worldJ(raceFig(0, e.t), AS)[e.arm ? "wF" : "wN"][0], a: 4 })),
  ];
  const pts = surfPts(SW, WALL, t, rips, SURF, 0.8);
  const swimming = t >= SWIM0 && t < LOCK + 4;
  const head = yj.head, feet: V = lerpV(yj.aN, yj.aF, 0.5);
  const goldK = sm(LOCK + 22, LOCK + 32, t);
  const youLook: HeroLook = t >= LOCK ? { ...YOU_LOOK, glowColor: GOLD, glow: 0.3 + 0.6 * goldK } : YOU_LOOK;
  return (
    <g>
      <g transform={`translate(${par} 0)`}><ArenaBack t={t} erupt={erupt} flash={flash} vis={vis} /></g>
      {/* the front row of the stands behind the pool: floor at AF, dark front face down to the far deck */}
      <rect x={-1700} y={AF} width={3800} height={1240 - AF} fill="#141418" />
      <rect x={-1700} y={AF - 3} width={3800} height={6} fill="#2e2f36" />
      <Glow at={[GROUP_X, AF - 150]} r={360} color="#fff3dc" a={0.16 + 0.12 * erupt} />
      {STRANGERS.map((x, k) => {
        const fp = arenaDoubter(t + 9 * k + 3, (k + 5) % 4), s = DS * 0.95;
        return <g key={x}><Chair x={x} y={AF} s={s} /><Hero x={x - fp.dx * s} y={AF} s={s} pose={fp.pose} flip look={DIM_LOOK} shadow={0.25} /></g>;
      })}
      {ORDER.map((i) => {
        const d = DP[i], ad = arenaDoubter(t, i), s = DS * DOUBTER_S[d.k], x = d.x - ad.dx * s;
        const j = worldJ({ pose: ad.pose, rot: 0, root: [x, AF] }, s, true);
        return (
          <g key={i}>
            <Chair x={d.x} y={AF} s={s * 0.98} />
            <Doubter kind={d.k} x={x} y={AF} s={DS} pose={ad.pose} flip shadow={0.3} />
            <Ticket at={j.wN} s={s * 0.95} ang={0.5 * clamp(Math.atan2(-(j.wN[1] - j.eN[1]), -(j.wN[0] - j.eN[0])) / D2R, -40, 90) + 4 * Math.sin(t * 0.42 + i)} />
          </g>
        );
      })}
      {/* glass barrier in front of the front row */}
      <rect x={-1700} y={AF - 70} width={3800} height={70} fill="#cfe0ff" opacity={0.07} />
      <rect x={-1700} y={AF - 74} width={3800} height={7} rx={3} fill="#5a5d64" stroke={INK} strokeWidth={2} />
      <rect x={-1700} y={AF - 12} width={3800} height={4} fill={GOLD} opacity={0.3 + 0.5 * erupt} />
      <PoolShell night x0={SW} />
      {/* far lanes: rope, rival 2, water, rope, rival 1, water, rope */}
      <Rope y={1272} s={0.5} x0={SW} x1={WALL} t={t} />
      {rivals.slice().reverse().map(({ li, f }) => (
        <g key={li}>
          <Block L={LANE[li]} dim />
          <Hero x={f.root[0]} y={f.root[1]} s={LANE[li].s} pose={f.pose} rot={f.rot} look={RIVAL_LOOK[li]} shadow={0} hold={(j) => <CapGoggles j={j} gog={0.12} dark />} />
          <rect x={SW} y={LANE[li].surf} width={WALL - SW} height={BOT - LANE[li].surf} fill="#0f1a24" opacity={0.28} />
          <Rope y={li === 2 ? 1290 : 1308} s={li === 2 ? 0.62 : 0.78} x0={SW} x1={WALL} t={t} />
        </g>
      ))}
      <Block L={LANE[0]} />
      {/* start light on the block: flashes white on the beep */}
      {t >= T0 && t < T0 + 12 && <Glow at={[SW - 40, LANE[0].blk + 30]} r={170} color="#ffffff" a={0.8 * (1 - (t - T0) / 12)} />}
      <Hero x={you.root[0]} y={you.root[1]} s={AS} pose={you.pose} rot={you.rot} look={youLook} shadow={0}
        hold={(j) => <g><CapGoggles j={j} gog={ya.gog} />{ya.fist > 0 && <circle cx={j.wN[0]} cy={j.wN[1]} r={21 * ya.fist} fill="#f7f7f5" stroke={INK} strokeWidth={3} />}</g>} />
      <path d={`${ptsD(pts)} L${WALL} ${BOT} L${SW} ${BOT} Z`} fill="url(#pl-awater)" opacity={0.6} />
      <path d={ptsD(pts)} fill="none" stroke="#dfe9f2" strokeWidth={4} opacity={0.75} />
      {/* floodlight glints on the water */}
      {Array.from({ length: 12 }, (_, k) => {
        const x = SW + 120 + k * 160 + par * 0.3 + 30 * Math.sin(t * 0.07 + k);
        return x > SW && x < WALL - 20 ? <ellipse key={k} cx={x} cy={SURF - 4} rx={60} ry={4} fill="#fff" opacity={0.5} /> : null;
      })}
      {/* swimming: bow wave at the head, white water at the kick, splashes at each hand entry */}
      {swimming && <g>
        <path d={`M${head[0] - 10} ${SURF - 2} Q${head[0] + 30} ${SURF - 22} ${head[0] + 66} ${SURF} Z`} fill="#f4f8fb" opacity={0.85} stroke="#2a3540" strokeWidth={2} />
        {Array.from({ length: 6 }, (_, k) => {
          const h = hash(k * 3.3 + Math.floor(t / 2) * 1.7);
          return <ellipse key={k} cx={feet[0] - 10 - k * 22 + h * 14} cy={SURF - 3 - h * 6} rx={16 - k * 1.6} ry={7 - k * 0.6} fill="#f4f8fb" opacity={0.75 - k * 0.1} />;
        })}
      </g>}
      {ENTRIES.map((e, n) => {
        if (t < e.t || t > e.t + 30) return null;
        const L = LANE[e.li], f = e.li === 0 ? raceFig(0, e.t) : rivalFig(e.li, e.t), p = worldJ(f, L.s)[e.arm ? "wF" : "wN"];
        return <Drops key={`e${n}`} t={t} t0={e.t} at={[p[0], L.surf - 4]} n={e.li === 0 ? 8 : 4} seed={n + 40} v={[4, 9]} cone={70} dir={-10} g={0.85} size={e.li === 0 ? 5 : 3.5} surf={L.surf} dark />;
      })}
      <Crown t={t} t0={T0 + 16} x={ENTRY_X} surf={SURF} w={60} h={70} dur={16} op={0.85} />
      <Drops t={t} t0={T0 + 16} at={[ENTRY_X, SURF - 6]} n={18} seed={77} v={[5, 12]} cone={80} g={0.85} size={5} surf={SURF} dark />
      <Bubbles t={t} t0={T0 + 17} from={(b) => worldJ(raceFig(0, b), AS).head} surf={SURF} n={8} seed={9} />
      {/* start deck (left) + finish wall touch pad */}
      <path d={`M${SW - 1200} 1240 L${SW} 1240 L${SW} 1330 L${SW - 1200} 1330 Z`} fill="#2a2c31" />
      <rect x={SW - 1200} y={1316} width={1206} height={16} rx={6} fill="#4a4d54" stroke={INK} strokeWidth={3} />
      <rect x={SW - 1200} y={1332} width={1200} height={1100} fill="url(#pl-conc)" />
      <line x1={SW} y1={1332} x2={SW} y2={BOT + 40} stroke={INK} strokeWidth={5} />
      <rect x={WALL - 12} y={1296} width={12} height={130} fill={t >= LOCK ? GOLD : "#3c3f46"} stroke={INK} strokeWidth={3} />
      <Deck night />
      {/* the win */}
      {t >= LOCK && <g>
        <Glow at={[WALL - 10, SURF - 20]} r={460 * (0.6 + 0.4 * ease.out(clamp((t - LOCK) / 10)))} color={GOLD} a={0.55 * (0.4 + 0.6 * boom)} />
        <Rings t={t} t0={LOCK} at={[WALL - 10, SURF - 10]} gold n={3} r1={380} dur={26} w={9} squash={0.55} />
        <Rings t={t} t0={LOCK + 26} at={[WALL - 70, SURF - 150]} gold n={2} r1={300} dur={24} w={7} />
        <Particles f={t} f0={LOCK} n={28} at={[WALL - 10, SURF - 10]} seed={41} speed={[8, 18]} cone={140} dir={-20} gravity={0.35} drag={0.93} life={[16, 30]} spin={0} draw={drawSpark} />
        <Drops t={t} t0={LOCK} at={[WALL - 14, SURF - 6]} n={16} seed={57} v={[6, 13]} cone={70} dir={-25} g={0.85} size={5.5} surf={SURF} dark />
        {goldK > 0 && <Glow at={[yj.head[0], yj.head[1] - 30]} r={260} color={GOLD} a={0.35 * goldK} />}
      </g>}
      {boom > 0 && <rect x={-3000} y={-500} width={7000} height={4000} fill="#fff4d6" opacity={0.16 * boom} />}
    </g>
  );
};

/** small caption under the YOU tag on day 1 */
const Note: React.FC<{ x: number; y: number; s: string; op: number }> = ({ x, y, s, op }) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={30} letterSpacing={2} opacity={op}
    fill="#f4f4f4" stroke="#000" strokeWidth={7} paintOrder="stroke" strokeLinejoin="round">{s}</text>
);

export const ScenePool: React.FC<{ t: number }> = ({ t }) => {
  const day = t < FLIP, cam = camAt(t);
  const shk = shake(t, LOCK, 10, 12); // the only shake: a mild one on the wall touch
  const toScr = (p: V): V => { const q = camP(cam, p); return [q[0] + shk[0], q[1] + shk[1]]; };
  // labels
  const gPos = toScr([GROUP_X - 70, G + 46]); // on the gallery / stand front face, right under their feet
  const gk = clamp((t - (FLIP + 2)) / 12);
  let uPos: V, uOp = 1;
  if (day) {
    let x = 0;
    for (let k = 0; k < 6; k++) x += worldJ(day1(Math.max(0, t - k * 1.5)), YS).head[0];
    uPos = toScr([x / 6 - 200, SURF - 74]);
  } else {
    const yj = worldJ(youArena(t).fig, AS);
    const post = sm(LOCK, LOCK + 12, t), race = Math.min(yj.head[1] - 96, t < T0 + 4 ? 1e9 : SURF - 130);
    const ty = lerp(race, yj.head[1] - 40, post), tx = yj.head[0] + 150 * post;
    uPos = toScr([tx, ty]);
    uOp = sm(92, 100, t);
  }
  const cut = t >= 74 && t < 84 ? (t < 76 ? (t - 74) / 2 : 1 - ease.out((t - 76) / 8)) : 0;
  return (
    <g>
      <Defs1 />
      <rect x={0} y={0} width={1080} height={1920} fill={day ? "#55585c" : "#060608"} />
      <g transform={`translate(${shk[0]} ${shk[1]})`}>
        <g transform={camT(cam)}>
          {day ? <DayWorld t={t} /> : <ArenaWorld t={t} cam={cam} />}
        </g>
      </g>
      {/* words */}
      <GroupLabel x={gPos[0]} y={gPos[1]} k={gk} size={50} />
      <YouTag x={clamp(uPos[0], 70, 1010)} y={uPos[1]} size={50} gold={t >= LOCK} op={uOp} />
      {day && <Note x={clamp(uPos[0], 160, 920)} y={uPos[1] + 40} s="LEARNING TO SWIM" op={1} />}
      <Count x={56} y={738} label="DAY" value={fmt(dayAt(t))} anchor="start" size={62} c={t >= 100 ? GOLD : "#f2f2f2"} k={bump(t, [100], 10)} />
      <Count x={1024} y={738} label="SINKS" value={`${Math.max(1, sinksBy(t))}`} anchor="end" size={62} c={RED} k={bump(t, SINK, 9)} op={1 - sm(FLIP + 2, FLIP + 12, t)} />
      {cut > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#fffaf0" opacity={cut} />}
    </g>
  );
};
