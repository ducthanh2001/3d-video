// Scene 2 (bowling) of "Every expert was once a beginner." 229 f (7.6 s). Quote: "Behind every strike" / "are a thousand gutter balls."
// (flip 117). A bowling alley at night in real perspective (camera at 55 deg to the lanes): 8 lanes recede up-right to their lit pin decks,
// lane 0 nearest; glossy wood, gutters, arrows, approach dots, a masking screen ("LANE 7..14") over each pin deck. YOU (white) bowls on lane 0.
// Colour only with meaning: GOLD = strike / success, translucent BLUE = his past self, RED = the gutter-ball counter.
// t 0-22    frame 0: YOU mid-approach, ball swinging back. Top of the backswing 9, slide 13-22, low release 22 (beat).
// t 22-60   the ball touches down, rolls with spin (finger holes turning), drifts out and hooks into the pocket; the camera tracks it down
//           the lane. 60 (beat): it hits the pocket -> the pins EXPLODE (chain reaction by rows, real gravity, bounces, spin, into the pit).
// t 60-82   "STRIKE" pops gold on the masking screen (63), gold light on the deck. Off-screen YOU rises into a fist pump (64-74).
// t 82-114  pull-back in two moves: first straight out from the pin deck (80-94, the STRIKE screen stays whole in frame), then back up the
//           lane and wide (94-114) onto YOU (fist pump, then relaxed, a soft gold glow) and the lanes beside him.
// t 100-112 three translucent blue ghosts of his past self fade in, one per lane beside him, each holding a blue ball. Labels above the
//           heads (screen-space, bold, stroked): gold "YOU / DAY 1,000" (from 104), light-blue "DAY 1", "DAY 7", "DAY 100".
// t 117-190 FLIP 117. One framing holds every ghost, lane and gutter (z 0.50 -> 0.52 slow push). Each ghost throws once, on the beats:
//           DAY 1 releases 117, DAY 7 releases 136, DAY 100 releases 155. Each ball (blue, with a halo and a short trail) rolls, veers left
//           and DROPS INTO THE NEAR GUTTER at 126 / 151 / 172: the gutter strip lights red, a red "GUTTER!" pops over the drop, the ball runs
//           on down the gutter and fades. Each later ghost's ball gets further before it drops (800 / 1600 / 2400 px down the lane).
//           Reactions: DAY 1 hands on head, DAY 7 falls flat on his back right after the release, DAY 100 face in hands.
//           Red "GUTTER BALLS" 1 -> 1,000 (117-175, a bump at each drop; fades 190-198).
// t 180-229 camera moves to YOU + DAY 1 (180-194). YOU turns round to face his ghosts (188-194); DAY 1 stands (190-198), gives a thumbs up
//           (198-204, held) and nods (206-214); YOU nods back (212-220). Hold; the shell whips out.
// Camera: wide on YOU + the lane 0-24 | push down the lane after the ball onto the pin deck 24-58 | hold 58-80 | out 80-94 | back + wide
//         94-114 | hold the ghost framing 114-180 | to YOU + DAY 1 180-194 | hold. No shake. (Spectators were tried in the foreground and
//         dropped: at this angle they covered the pins.)
// Sound cues (local frames): alley ambience (distant rolling + pins) 0-229 · approach footsteps 0, 9, 16 + slide hiss 13-22 · release thud
//   of the ball on the lane 25 · ball rolling rumble 25-60 (rising) · PIN CRASH 60 (main hit) with rattles 61-75 · "STRIKE" chime + gold
//   swell 63 · off-screen crowd cheer + claps 64-110 · pull-back whoosh 80 and 94 · ghost shimmer 100-112 · reveal hit 117 · ghost throws
//   (soft, echoey): releases 117, 136, 155; balls rolling 118-126, 137-151, 156-172; gutter clunk + "GUTTER!" sting 126, 151, 172;
//   DAY 7's body thud on the boards 141 · counter ticks 117-175 · YOU turn (cloth swish) 188 · soft warm tone at the thumbs up 198 ·
//   nods 206, 212.
import React from "react";
import { V, clamp, ease, lerp, rng } from "../../kit/core";
import { BONE, HIP_H, Hero, HeroLook, Joints, POSES, Pose, mixPose, solvePose } from "../../kit/hero";
import { EMOTE } from "../../kit/acting";
import { Glow } from "../../kit/fx";
import { Count, GOLD, INK, RED, YOU_LOOK, bump, fmt } from "./common";

const H = HIP_H, AR = BONE.uArm + BONE.fArm;
const CY = 1290;
const BLACK = '"Segoe UI Black", "Segoe UI", Arial, sans-serif';
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
const mix = (a: Pose, b: Pose, u: number) => mixPose(a, b, ease.inOut(clamp(u)));

// ---------------------------------------------------------------- the alley in perspective
// lane coords: X along the lanes (foul line X = 0, head pin X = 4800), d = across the lanes (lane k spans d k..k+1, larger d = farther
// from the camera), Y = height (up = negative). A real perspective camera looks at the lanes at 55 deg: they recede up-right to the pins.
const F = 2400, D0 = 2400, CAMH = 900, LW = 700, ANG = (55 * Math.PI) / 180, SA = Math.sin(ANG), CA = Math.cos(ANG), YS = 2.1, NL = 8, XMIN = -1800;
const zc = (X: number, d: number) => D0 + X * SA + d * LW * CA;
const S = (X: number, d: number) => F / zc(X, d);
const P = (X: number, d: number, Y = 0): V => { const z = zc(X, d); return [(F * (X * CA - d * LW * SA)) / z, (F * (CAMH + Y)) / z]; };
/** screen point + known d -> lane X and height Y */
const unP = (x: number, y: number, d: number) => { const W = d * LW, X = (x * (D0 + W * CA) + F * W * SA) / (F * CA - x * SA); return { X, Y: (y * zc(X, d)) / F - CAMH }; };
const quad = (X1: number, X2: number, d1: number, d2: number) => { const a = P(X1, d1), b = P(X2, d1), c = P(X2, d2), e = P(X1, d2); return `M${a[0]} ${a[1]} L${b[0]} ${b[1]} L${c[0]} ${c[1]} L${e[0]} ${e[1]} Z`; };
const BED = [0.08, 0.82], MID = 0.45, PIN_X = 4800, DECK_END = 5250, BALL_R = 48, PIN_H = 171;
const PINS: [number, number][] = [[0, 0], [1, -0.107], [1, 0.107], [2, -0.214], [2, 0], [2, 0.214], [3, -0.32], [3, -0.107], [3, 0.107], [3, 0.32]];
const pinBase = (i: number): [number, number] => [PIN_X + PINS[i][0] * 118, MID + PINS[i][1]];

const Lane: React.FC<{ k: number }> = ({ k }) => (
  <g>
    <path d={quad(XMIN, 0, k + BED[0], k + BED[1])} fill="#5e4c3a" />
    <path d={quad(0, 4600, k + BED[0], k + BED[1])} fill="url(#bw-lane)" />
    <path d={quad(4600, DECK_END, k + BED[0], k + BED[1])} fill="#a08868" />
    <path d={quad(DECK_END, 5800, k, k + 1)} fill="#050505" />
    <path d={quad(XMIN, DECK_END, k, k + BED[0])} fill="#1b1b1f" />
    <path d={quad(0, DECK_END, k + BED[1], k + 0.9)} fill="#1b1b1f" />
    <path d={quad(XMIN, DECK_END, k + 0.9, k + 1)} fill="#34343a" />
    <path d={quad(XMIN, DECK_END, k + 0.03, k + 0.06)} fill="#000" opacity={0.5} />
    {/* gloss: a soft light streak down the middle of the bed */}
    <path d={quad(0, 4600, k + 0.36, k + 0.5)} fill="#fff4e0" opacity={0.07} />
    {/* foul line, arrows, approach dots */}
    <path d={quad(-6, 6, k + BED[0], k + BED[1])} fill="#111" />
    {[0.18, 0.28, 0.38, 0.48, 0.58, 0.68].map((dd, i) => { const X = 1700 + Math.abs(i - 2.5) * 70, a = P(X + 90, k + dd), b = P(X, k + dd - 0.025), c = P(X, k + dd + 0.025); return <path key={i} d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]} L${c[0]} ${c[1]} Z`} fill="#2a1f14" opacity={0.85} />; })}
    {[-700, -1300].map((X) => [0.25, 0.45, 0.65].map((dd) => { const p = P(X, k + dd); return <ellipse key={`${X}${dd}`} cx={p[0]} cy={p[1]} rx={9 * S(X, k + dd)} ry={4 * S(X, k + dd)} fill="#2a1f14" />; }))}
    {/* front edge of the lane bed */}
    <path d={quad(XMIN, DECK_END, k + BED[0], k + BED[0] + 0.006)} fill="#2a2018" />
  </g>
);
/** the masking screen over a pin deck (lane 0 shows STRIKE in gold) */
const Masking: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const X = 4560, d1 = k + 0.04, d2 = k + 0.96, Y1 = -1000, Y2 = -640;
  const c: V[] = [P(X, d2, Y1), P(X, d1, Y1), P(X, d1, Y2), P(X, d2, Y2)], s = S(X, k + MID);
  const strike = k === 0 && t >= 62 ? clamp((t - 62) / 3) : 0, pop = k === 0 ? ease.back(clamp((t - 62) / 7)) : 1;
  const m = P(X, k + 0.5, (Y1 + Y2) / 2), ux = (c[1][0] - c[0][0]) / (LW * 0.92), uy = (c[1][1] - c[0][1]) / (LW * 0.92);
  const poly = (q: V[]) => `M${q.map((p) => `${p[0]} ${p[1]}`).join(" L")} Z`;
  return (
    <g>
      <path d={poly(c)} fill="#101014" stroke="#3a3a42" strokeWidth={8 * s} strokeLinejoin="round" />
      <g transform={`matrix(${ux} ${uy} 0 ${s} ${m[0]} ${m[1]})`}>
        {strike > 0 ? (
          <g opacity={strike}>
            <rect x={-300} y={-160} width={600} height={320} rx={18} fill="#2a1d05" />
            <g transform={`translate(0 62) scale(${pop})`}>
              <text x={0} y={0} textAnchor="middle" fontFamily={BLACK} fontWeight={900} fontSize={170} letterSpacing={6} fill={GOLD} stroke="#3a2600" strokeWidth={6} paintOrder="stroke">STRIKE</text>
            </g>
          </g>
        ) : (
          <text x={0} y={34} textAnchor="middle" fontFamily={BLACK} fontWeight={900} fontSize={100} fill="#3a3a44">LANE {k + 7}</text>
        )}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- pins
const PIN_PROF: V[] = [[13, 0], [20, -20], [23, -48], [20, -75], [11, -98], [9, -106], [12, -120], [12, -132], [7, -142], [0, -146]];
const PIN_D = (() => {
  const pts = [...PIN_PROF, ...PIN_PROF.slice(0, -1).reverse().map(([x, y]) => [-x, y] as V)].map(([x, y]) => [x * (PIN_H / 146), y * (PIN_H / 146)] as V);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], e = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c[0]} ${c[1]}`;
  }
  return d + " Z";
})();
const Pin: React.FC<{ x: number; y: number; s: number; rot?: number; op?: number; refl?: boolean }> = ({ x, y, s, rot = 0, op = 1, refl }) => (
  <g opacity={op}>
    {refl && <g transform={`translate(${x} ${y}) scale(${s} ${-s * 0.6})`} opacity={0.18}><path d={PIN_D} fill="#f4f4f2" /></g>}
    <g transform={`translate(${x} ${y}) rotate(${rot} 0 ${-PIN_H * 0.5 * s}) scale(${s})`}>
      <path d={PIN_D} fill="url(#bw-pin)" stroke={INK} strokeWidth={3} />
      <rect x={-13} y={-PIN_H * 0.735} width={26} height={7} fill="#6a6a70" />
      <rect x={-12} y={-PIN_H * 0.69} width={24} height={4} fill="#6a6a70" />
    </g>
  </g>
);
const HIT = 60.1;
type PinState = { X: number; d: number; Y: number; rot: number; op: number };
/** pin i at time t: standing until its hit time, then a simple ballistic simulation with bounces on the deck, into the pit */
const pinAt = (i: number, t: number): PinState => {
  const [X0, d0] = pinBase(i), row = PINS[i][0], r = rng(700 + i);
  const th = HIT + row * 1.4 + r() * 1.2;
  if (t < th) return { X: X0, d: d0, Y: -PIN_H / 2, rot: 0, op: 1 };
  let X = X0, d = d0, Y = -PIN_H / 2, rot = 0;
  let vx = 22 + r() * 36 - row * 4, vd = (d0 - MID) * 0.09 + (r() - 0.5) * 0.05, vy = -(14 + r() * 22), w = (r() < 0.5 ? -1 : 1) * (14 + r() * 24);
  const n = t - th;
  for (let f = 0; f < n; f++) {
    const step = Math.min(1, n - f);
    X += vx * step; d += vd * step; Y += vy * step; rot += w * step; vy += 4.2 * step;
    if (X < DECK_END && Y > -24 && vy > 0) { Y = -24; vy *= -0.32; vx *= 0.75; vd *= 0.7; w *= 0.6; }
    if (X > 5560) { X = 5560; vx *= -0.2; }
    if (d < 0.06) { d = 0.06; vd = Math.abs(vd) * 0.3; }
    if (d > 0.9) { d = 0.9; vd = -Math.abs(vd) * 0.3; }
  }
  return { X, d, Y, rot, op: 1 - clamp((X - DECK_END - 60) / 220) * clamp((Y + 10) / 120) };
};

// ---------------------------------------------------------------- the ball
const Ball: React.FC<{ x: number; y: number; r: number; spin: number; ghost?: boolean; op?: number }> = ({ x, y, r, spin, ghost, op = 1 }) => (
  <g opacity={op}>
    <circle cx={x} cy={y} r={r} fill={ghost ? "url(#bw-gball)" : "url(#bw-ball)"} stroke={ghost ? "#1d5a9a" : INK} strokeWidth={3} />
    {[0, 0.5, 2.7].map((a, i) => { const ang = spin + a; return <ellipse key={i} cx={x + Math.cos(ang) * r * 0.48} cy={y + Math.sin(ang) * r * 0.48} rx={r * (i === 2 ? 0.13 : 0.1)} ry={r * (i === 2 ? 0.13 : 0.1)} fill={ghost ? "#2a6ab0" : "#000"} />; })}
    <ellipse cx={x - r * 0.35} cy={y - r * 0.4} rx={r * 0.3} ry={r * 0.16} fill="#fff" opacity={ghost ? 0.4 : 0.35} transform={`rotate(-30 ${x - r * 0.35} ${y - r * 0.4})`} />
  </g>
);

// ---------------------------------------------------------------- bowling poses (facing right)
const WALK3: Pose = { hip: [0, -H + 8], lean: 14, head: -6, hN: [-60, 126], hF: [66, 84], elbow: 1, fN: [-40, 0], fF: [56, -14] };
const BACK: Pose = { hip: [0, -H + 20], lean: 24, head: -8, hN: [-120, -44], hF: [104, 40], elbow: 1, fN: [34, 0], fF: [-66, -26] };
const DOWN: Pose = { hip: [6, -H + 60], lean: 34, head: -6, hN: [-8, 140], hF: [-72, 40], elbow: 1, fN: [-150, -10], fF: [74, -4] };
const REL: Pose = { hip: [10, -H + 80], lean: 38, head: -4, hN: [56, 130], hF: [-84, 28], elbow: 1, fN: [-178, -6], fF: [88, 0] };
const FOLLOW: Pose = { hip: [12, -H + 70], lean: 30, head: -14, hN: [118, -88], hF: [-88, 26], elbow: 1, fN: [-178, -8], fF: [88, 0] };
const CELEB: Pose = { hip: [0, -H], lean: -6, head: -22, hN: [30, -AR + 18], hF: [26, 64], elbow: 1, fN: [24, 0], fF: [-24, 0] };
const RELAX: Pose = { hip: [0, -H], lean: 2, head: -4, hN: [14, AR - 12], hF: [-10, AR - 12], elbow: 1, fN: [20, 0], fF: [-20, 0] };
/** the swing up to the release, at swing time c (0 = start of step 3, 9 = top of backswing, 19 = release) */
const swing = (c: number): Pose => (c < 9 ? mix(WALK3, BACK, c / 9) : c < 16 ? mix(BACK, DOWN, (c - 9) / 7) : mix(DOWN, REL, (c - 16) / 3));

// ---------------------------------------------------------------- YOU
const D_YOU = 0.55, REL_T = 22.1, TURN = [188, 194];
const youX = (t: number) => -90 - 410 * Math.pow(1 - clamp(t / 22), 1.7);
const youPose = (t: number): Pose => {
  if (t < REL_T) return swing(Math.max(0, t) * (19 / REL_T));
  let p = mix(REL, FOLLOW, (t - REL_T) / 9);
  p = { ...p, head: p.head - 8 * sm(32, 50, t) };
  if (t >= 64) {
    const pump = Math.sin(Math.max(0, t - 74) * 0.45) * sm(74, 78, t) * (1 - sm(98, 106, t));
    const c = { ...CELEB, hN: [CELEB.hN[0], CELEB.hN[1] + 22 * pump] as V, hip: [0, -H + 6 * Math.abs(pump)] as V };
    p = mix(p, c, (t - 64) / 10);
    p = mix(p, RELAX, (t - 100) / 12);
  }
  if (t >= 188) { const nod = Math.sin(clamp((t - 212) / 8) * Math.PI); p = { ...p, head: p.head - 6 * sm(194, 200, t) + 16 * nod }; }
  return p;
};
/** ball in hand: offset below the near hand (world, unflipped figure) */
const handBall = (j: Joints, x: number, y: number, s: number): V => [x + (j.wN[0] + 6) * s, y + (j.wN[1] + 34) * s];
const youRoot = (t: number) => P(youX(t), D_YOU);
const ballRelease = (() => {
  const [x, y] = youRoot(REL_T), s = YS * S(youX(REL_T), D_YOU), j = solvePose(youPose(REL_T));
  return handBall(j, x, y, s);
})();
const D_BALL0 = 0.5;
const ballLane = unP(ballRelease[0], ballRelease[1], D_BALL0);
const BALL_HIT_X = PIN_X - BALL_R - 26, ACC = 0.6, V0 = (BALL_HIT_X - ballLane.X + 0.5 * ACC * (HIT - REL_T) ** 2) / (HIT - REL_T);
const ballAt = (t: number) => {
  const u = t - REL_T;
  let X = ballLane.X + V0 * u - 0.5 * ACC * u * u, Y: number;
  const tl = 4; // touches the lane after 4 f
  if (u < tl) Y = lerp(ballLane.Y, -BALL_R, (u / tl) ** 2);
  else Y = -BALL_R - 10 * Math.max(0, Math.sin(((u - tl) / 6) * Math.PI)) * (u < tl + 6 ? 1 : 0);
  if (t > HIT) { const v = t - HIT; X = BALL_HIT_X + 70 * v - 1.2 * v * v; Y = -BALL_R + (X > DECK_END ? 4.2 * (v - (DECK_END - BALL_HIT_X) / 70) ** 2 : 0); }
  const d = D_BALL0 + 0.1 * ease.out(clamp(X / 2400)) - 0.16 * ease.in(clamp((X - 2400) / (BALL_HIT_X - 2400))) + (t > HIT ? 0.02 * (t - HIT) : 0);
  return { X, Y, d, spin: (X - ballLane.X) / BALL_R };
};

// ---------------------------------------------------------------- ghosts of his past self: 3, one per lane beside YOU, one throw each
const GHOST_LOOK: HeroLook = { width: 1.85, head: 1.18, body: "#a6d8ff", far: "#62a4e4", ink: "#1d5a9a", glow: 0.9, glowColor: "#4aa8ff" };
const GH = [
  { k: 1, label: "DAY 1", sad: () => ({ ...EMOTE.handsOnHead(), lean: 16, head: 26 }) as Pose },
  { k: 2, label: "DAY 7", sad: () => POSES.lie() }, // falls flat on his back after the release
  { k: 3, label: "DAY 100", sad: () => EMOTE.faceInHands() },
];
const G_X0 = [-250, -420, -590], G_DX = 180, DROP_X = [800, 1600, 2400], DROP_UF = [9, 15, 17];
const G_REL = (i: number) => 117.2 + 19 * i; // releases on the beats 117, 136, 155, 174
const G_DROP = (i: number) => G_REL(i) + DROP_UF[i];
const READY: Pose = { hip: [0, -H], lean: 6, head: 2, hN: [44, 44], hF: [52, 50], elbow: 1, fN: [18, 0], fF: [-18, 0] };
const DAY1_STAND: Pose = { ...RELAX, head: -6 };
const THUMBS: Pose = { hip: [0, -H], lean: 2, head: -4, hN: [74, -24], hF: [-10, AR - 12], elbow: 1, fN: [20, 0], fF: [-20, 0] };
const ghostState = (i: number, t: number) => {
  const L = G_REL(i), c = t - (L - 19), g = GH[i];
  const dx = G_DX * ease.out(clamp(c / 19));
  let pose: Pose, inHand = true;
  if (c < 0) { const b = Math.sin(t * 0.09 + i); pose = { ...READY, lean: READY.lean + b, hip: [0, -H + b * 1.5] }; }
  else if (c < 19) pose = c < 4 ? mix(READY, swing(c), c / 4) : swing(c);
  else {
    inHand = false;
    const u = c - 19;
    if (i === 1) pose = mix(REL, g.sad(), u / 7);
    else { pose = mix(REL, FOLLOW, u / 6); pose = mix(pose, g.sad(), (u - DROP_UF[i] - 1) / 7); }
  }
  if (i === 0 && t >= 190) {
    pose = mix(pose, DAY1_STAND, (t - 190) / 8);
    pose = mix(pose, THUMBS, (t - 198) / 6);
    pose = { ...pose, head: pose.head + 16 * Math.sin(clamp((t - 206) / 8) * Math.PI) };
  }
  return { pose, dx, inHand };
};
/** each ghost ball: released from the hand, veers left and drops into the near gutter, rolls on down the gutter and fades */
const G_BALL = GH.map((g, i) => {
  const X = G_X0[i] + G_DX, d = g.k + D_YOU, r = P(X, d), s = YS * S(X, d);
  const hb = handBall(solvePose(REL), r[0], r[1], s);
  return unP(hb[0], hb[1], g.k + 0.5);
});
const gBallAt = (i: number, t: number) => {
  const k = GH[i].k, u = t - G_REL(i), b0 = G_BALL[i], ud = DROP_UF[i], v = (DROP_X[i] - b0.X) / ud;
  const X = b0.X + v * u - 0.25 * v * Math.max(0, u - ud) ** 2 / 10;
  const inG = u >= ud;
  const d = inG ? k + 0.04 : k + 0.5 - 0.46 * ease.in(clamp(u / ud));
  const Y = u < 4 ? lerp(b0.Y, -BALL_R, (u / 4) ** 2) : -BALL_R + 24 * sm(ud - 1, ud + 1, u);
  return { X, d, Y, op: 1 - clamp((u - 24) / 6) };
};
const ghostRoot = (i: number, t: number): { r: V; s: number; z: number } => {
  const st = ghostState(i, t), X = G_X0[i] + st.dx, d = GH[i].k + D_YOU;
  return { r: P(X, d), s: YS * S(X, d), z: zc(X, d) };
};

// ---------------------------------------------------------------- camera (in projected world space)
type C = { z: number; fx: number; fy: number };
const lerpC = (a: C, b: C, u: number): C => ({ z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), u)), fx: lerp(a.fx, b.fx, u), fy: lerp(a.fy, b.fy, u) });
const panel = P(4560, 0.5, -820), pinDeck = P(4960, MID);
const C0: C = { z: 0.53, fx: 30, fy: 610 }, C0b: C = { z: 0.56, fx: 60, fy: 600 };
const CP: C = { z: 1.9, fx: (panel[0] + pinDeck[0]) / 2 + 20, fy: (panel[1] + pinDeck[1]) / 2 + 10 };
const CPo: C = { ...CP, z: 0.95 };
/** a framing that holds ghost i and the spot where its ball drops into the gutter */
const CW: C = { z: 0.5, fx: -840, fy: 450 }, CW2: C = { z: 0.52, fx: -830, fy: 450 };
const CZ: C = { z: 0.95, fx: -560, fy: 455 };
const camAt = (t: number): C => {
  if (t < REL_T + 2) return lerpC(C0, C0b, sm(0, REL_T + 2, t));
  if (t < 80) return lerpC(C0b, CP, ease.inOut((t - REL_T - 2) / (58 - REL_T - 2)));
  if (t < 94) return lerpC(CP, CPo, ease.inOut((t - 80) / 14));
  if (t < 114) return lerpC(CPo, CW, ease.inOut((t - 94) / 20));
  if (t < 180) return lerpC(CW, CW2, sm(114, 180, t));
  return lerpC(CW2, CZ, sm(180, 194, t));
};

// ---------------------------------------------------------------- the scene
const LABEL = (x: number, y: number, s: string, fill: string, op = 1, size = 40) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={BLACK} fontWeight={900} fontSize={size} letterSpacing={2} fill={fill} stroke="#000" strokeWidth={9} paintOrder="stroke" strokeLinejoin="round" opacity={op}>{s}</text>
);
export const SceneBowling: React.FC<{ t: number }> = ({ t }) => {
  const c = camAt(t);
  const toS = (p: V): V => [540 + (p[0] - c.fx) * c.z, CY + (p[1] - c.fy) * c.z];
  const ghostA = sm(100, 112, t);
  const items: { d: number; z: number; el: React.ReactNode }[] = [];
  const labels: React.ReactNode[] = [];
  // lane 0 pins and the ball
  for (let i = 0; i < 10; i++) {
    const ps = pinAt(i, t), p = P(ps.X, ps.d, ps.Y + PIN_H / 2), s = S(ps.X, ps.d);
    if (ps.op > 0.01) items.push({ d: ps.d, z: zc(ps.X, ps.d), el: <Pin key={`p0${i}`} x={p[0]} y={p[1]} s={s} rot={ps.rot} op={ps.op} refl={t < HIT + 1} /> });
  }
  for (let k = 1; k < NL; k++) for (let i = 0; i < 10; i++) {
    const [X, d] = pinBase(i), p = P(X, k + d), s = S(X, k + d);
    items.push({ d: k + d, z: zc(X, k + d), el: <Pin key={`p${k}${i}`} x={p[0]} y={p[1]} s={s} refl /> });
  }
  if (t >= REL_T && t < HIT + 14) {
    const b = ballAt(t), p = P(b.X, b.d, b.Y), op = 1 - clamp((b.X - DECK_END) / 200);
    items.push({ d: b.d, z: zc(b.X, b.d) - 30, el: <Ball key="ball" x={p[0]} y={p[1]} r={BALL_R * S(b.X, b.d)} spin={b.spin} op={op} /> });
  }
  // YOU
  {
    const pose = youPose(t), r = youRoot(t), s = YS * S(youX(t), D_YOU);
    const turn = sm(TURN[0], TURN[1], t), fl0 = Math.cos(turn * Math.PI), fl = Math.abs(fl0) < 0.08 ? 0.08 * Math.sign(fl0 || 1) : fl0;
    const look: HeroLook = { ...YOU_LOOK, glowColor: t > 70 ? GOLD : "#ffffff", glow: t > 70 ? 0.3 + 0.35 * sm(100, 120, t) : 0.3 };
    const j = solvePose(pose);
    const bb = handBall(j, r[0], r[1], s);
    items.push({
      d: D_YOU, z: zc(youX(t), D_YOU), el: (
        <g key="you">
          {t > 70 && <Glow at={[r[0], r[1] - 200 * s]} r={300 * s} color={GOLD} a={0.2 * sm(100, 120, t)} />}
          <g transform={`translate(${r[0]} 0) scale(${fl} 1) translate(${-r[0]} 0)`}>
            <Hero x={r[0]} y={r[1]} s={s} pose={pose} look={look} shadow={0.45} />
          </g>
          {t < REL_T && <Ball x={bb[0]} y={bb[1]} r={BALL_R * S(youX(t), D_BALL0)} spin={t * 0.15} />}
        </g>
      ),
    });
    if (t >= 104) { const h = toS([r[0] + j.head[0] * s * fl, r[1] + j.head[1] * s]); labels.push(<g key="ly">{LABEL(h[0] + 60, h[1] - 104 * c.z * s, "YOU", GOLD, sm(104, 112, t), 48)}{LABEL(h[0] + 60, h[1] - 58 * c.z * s, "DAY 1,000", GOLD, sm(104, 112, t), 34)}</g>); }
  }
  // the ghosts, their balls and the gutters
  const gutterGlow: Record<number, number> = {};
  if (ghostA > 0) GH.forEach((g, i) => {
    const st = ghostState(i, t), { r, s, z } = ghostRoot(i, t), d = g.k + D_YOU, j = solvePose(st.pose), hb = handBall(j, r[0], r[1], s);
    items.push({
      d, z, el: (
        <g key={`g${i}`} opacity={0.72 * ghostA}>
          <Hero x={r[0]} y={r[1]} s={s} pose={st.pose} look={GHOST_LOOK} shadow={0}
            hold={i === 0 && t >= 198 ? (jj) => <path d={`M${jj.wN[0]} ${jj.wN[1] - 6} l2 -26`} stroke="#a6d8ff" strokeWidth={9} strokeLinecap="round" /> : undefined} />
          {st.inHand && <Ball x={hb[0]} y={hb[1]} r={BALL_R * S(G_X0[i] + st.dx, d)} spin={0.3 + i} ghost />}
        </g>
      ),
    });
    const u = t - G_REL(i);
    if (u >= 0 && u < 30) {
      const b = gBallAt(i, t), p = P(b.X, b.d, b.Y), rr = BALL_R * 1.3 * S(b.X, b.d);
      const trail = [3, 6].map((dt) => { const q = gBallAt(i, Math.max(G_REL(i), t - dt)), pq = P(q.X, q.d, q.Y); return <circle key={dt} cx={pq[0]} cy={pq[1]} r={rr * (1 - dt / 12)} fill="#6ab8ff" opacity={0.25 * b.op * (1 - dt / 8)} />; });
      items.push({ d: b.d + 0.001, z: zc(b.X, b.d), el: <g key={`gb${i}`}>{trail}<circle cx={p[0]} cy={p[1]} r={rr * 1.9} fill="#4aa8ff" opacity={0.3 * b.op} /><Ball x={p[0]} y={p[1]} r={rr} spin={b.X / BALL_R} ghost op={0.9 * b.op} /></g> });
    }
    const du = t - G_DROP(i);
    gutterGlow[g.k] = sm(0, 2, du) * (1 - sm(14, 24, du));
    if (du >= 0 && du < 22) {
      const b = gBallAt(i, G_DROP(i)), q = toS(P(b.X, b.d, -BALL_R * 2.2));
      labels.push(<g key={`gt${i}`} transform={`translate(${clamp(q[0] - 50, 140, 930)} ${q[1]}) scale(${ease.back(clamp(du / 6))})`}>{LABEL(0, 0, "GUTTER!", RED, 1 - sm(16, 22, du), 60)}</g>);
    }
    const h = toS([r[0] + j.head[0] * s, r[1] + j.head[1] * s]);
    labels.push(<g key={`lg${i}`}>{LABEL(h[0] - (g.k === 1 ? 55 : 0), h[1] - 62 * c.z * s, g.label, "#8fd0ff", ghostA)}</g>);
  });
  items.sort((a, b) => b.z - a.z);
  // lanes back to front, each lane's objects drawn right after it
  const layers: React.ReactNode[] = [];
  for (let k = NL - 1; k >= -1; k--) {
    if (k >= 0) {
      layers.push(<Lane key={`l${k}`} k={k} />);
      if (gutterGlow[k] > 0) layers.push(<path key={`gg${k}`} d={quad(300, 4300, k, k + BED[0])} fill={RED} opacity={0.6 * gutterGlow[k]} />);
      layers.push(<Masking key={`m${k}`} k={k} t={t} />);
      layers.push(<Glow key={`gl${k}`} at={P(4960, k + MID, -60)} r={900 * S(4960, k)} color="#fff3dc" a={0.32} />);
    }
    items.filter((it) => (k >= 0 ? it.d >= k && it.d < k + 1 : it.d < 0)).forEach((it) => layers.push(it.el));
  }
  const gold = sm(60, 64, t) * (1 - sm(90, 110, t));
  const drops = GH.map((_, i) => G_DROP(i));
  const gb = Math.round(Math.pow(1000, clamp((t - 117) / 58)));
  return (
    <g>
      <defs>
        <linearGradient id="bw-lane" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7a634a" /><stop offset="0.5" stopColor="#8e7556" /><stop offset="1" stopColor="#9a8262" /></linearGradient>
        <linearGradient id="bw-pin" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#c8c8c6" /><stop offset="0.35" stopColor="#ffffff" /><stop offset="1" stopColor="#a8a8a6" /></linearGradient>
        <radialGradient id="bw-ball" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#5a5a62" /><stop offset="0.55" stopColor="#1e1e24" /><stop offset="1" stopColor="#060608" /></radialGradient>
        <radialGradient id="bw-gball" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#bfe4ff" /><stop offset="1" stopColor="#3a86d4" /></radialGradient>
        <linearGradient id="bw-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#050506" /><stop offset="1" stopColor="#15151a" /></linearGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#050506" />
      <g transform={`translate(540 ${CY}) scale(${c.z}) translate(${-c.fx} ${-c.fy})`}>
        <rect x={-6000} y={-3000} width={12000} height={3000 + P(6000, NL)[1]} fill="url(#bw-wall)" />
        {layers}
        <Glow at={P(4960, MID, -100)} r={420} color={GOLD} a={0.75 * gold} />
      </g>
      {labels}
      <Count x={540} y={760} label="GUTTER BALLS" value={fmt(gb)} c={RED} size={80} k={bump(t, drops, 10)} op={sm(116, 119, t) * (1 - sm(190, 198, t))} />
    </g>
  );
};
