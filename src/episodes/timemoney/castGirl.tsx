// TIMEMONEY the girl. OWNED BY THE GIRL agent. One girl, three ages (tl.girlAge), red dress + ponytail + red scrunchie at
// every age, no face: every feeling is in the body. She faces LEFT (toward Dad / the pile) unless she turns to leave.
//  AGE 5  (-22..77): runs in from the right hugging the ball (loop-in 578-600 = t-600), stops at 865 (~14, right of the supply
//         bag: Dad never overlaps her), lifts the ball up to him with both hands on tiptoes, little bounces ("PLAY WITH ME?");
//         50-62 the arms sink, the ball comes down to her chest; 56-75 she follows him LEFT in quick little steps to 670 (behind
//         him, still hoping), 74-77 head and shoulders sink.
//  AGE 12 (77..137): (swap hidden behind Dad at 670) backs up two steps (80-89), squats, winds up and ROLLS the ball (release
//         96) to his foot; watches him step over it (108), shrinks; walks to it (114-123), squats and picks it up (128), stands
//         with it on her hip, head down (swap hidden at ~640).
//  AGE 17 (137..222): holds it in front, looks down at it; steps forward (150-158, toward the camera), squats and sets it down
//         gently at BALL_REST (contact 168, hands off 171); rises, lifts her head to his back (177-184), still; turns away 184-189 and walks right, steps
//         down onto step 1 at the edge (900), out of frame by ~214.
// The ball is drawn INSIDE her figure while she holds it (between her body and her near arm: FigG.ball); ball.tsx draws it
// otherwise. Exports: actorsGirl, handsGirl, headGirl (+ girlBall, ROLL, rollStart, heldRot1 for ball.tsx).
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { armAt } from "../../kit/hero";
import { AR, Gait, H, LEG, PoseX, Ph, SCALE, St, breath, gait, play, pulse, shOf, sm, solveX, figJoints, trem } from "./rig";
import { BALL_R, BALL_REST, CRY, CRY_X, GIRL_DY, GIRL_K, GirlAge, LEVELS, girlAge, groundY } from "./tl";
import { FigG, headOf } from "./figs";

// ---------------------------------------------------------------- scale + helpers
const S: Record<GirlAge, number> = { 5: SCALE.woman * GIRL_K[5], 12: SCALE.woman * GIRL_K[12], 17: SCALE.woman * GIRL_K[17] };
const KID: Record<GirlAge, number> = { 5: 1, 12: 0.5, 17: 0.1 };
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
/** smooth root baseline (the hip glides down a step instead of jumping when the root crosses an edge) */
const baseY = (x: number) => {
  let y = LEVELS[0].y;
  for (let i = 0; i + 1 < LEVELS.length; i++) y += (LEVELS[i + 1].y - LEVELS[i].y) * ease.inOut((x - (LEVELS[i].x1 - 14)) / 60);
  return y;
};
/** her depth on the top face (feet line = groundY + gdy): further back, then a step toward the camera to set the ball down */
const gdyAt = (t: number) => (t < 137 || t >= 578 ? GIRL_DY : lerp(GIRL_DY, -6, sm(150, 158, t)));
/** put the hands on local points (absolute local, root-relative); optional elbow hints relative to the shoulder */
const hands = (p: PoseX, qN: V, qF: V, eN?: V, eF?: V): PoseX => {
  const sh = shOf(p), r: PoseX = { ...p, hN: sub(qN, sh), hF: sub(qF, sh) };
  if (eN) r.eN = add(sh, eN);
  if (eF) r.eF = add(sh, eF);
  return r;
};
const nearHand = (p: PoseX, q: V, e?: V): PoseX => { const sh = shOf(p), r: PoseX = { ...p, hN: sub(q, sh) }; if (e) r.eN = add(sh, e); return r; };

/** grip: how the ball sits relative to the (actual, blended) hands: ball = weighted mean of (hand - o). w = 0 -> not held */
type G = { wN: number; wF: number; oN: V; oF: V };
const NOG: G = { wN: 0, wF: 0, oN: [0, 0], oF: [0, 0] };
const mixG = (a: G, b: G, k: number): G => {
  if (b.wN + b.wF === 0) return NOG;          // let go at the start of the phase
  if (a.wN + a.wF === 0) return b;            // grabbed at the start of the phase
  return { wN: lerp(a.wN, b.wN, k), wF: lerp(a.wF, b.wF, k), oN: [lerp(a.oN[0], b.oN[0], k), lerp(a.oN[1], b.oN[1], k)], oF: [lerp(a.oF[0], b.oF[0], k), lerp(a.oF[1], b.oF[1], k)] };
};
type PhG = [number, (t: number) => St, number, G];
const playG = (t: number, phs: PhG[], s: number): { st: St; g: G } => {
  const st = play(t, phs.map((q) => [q[0], q[1], q[2]] as Ph), s);
  let i = 0;
  for (let j = 0; j < phs.length; j++) if (t >= phs[j][0]) i = j;
  const [t0, , bl, g] = phs[i];
  if (i === 0 || bl <= 0 || t >= t0 + bl) return { st, g };
  return { st, g: mixG(phs[i - 1][3], g, ease.inOut((t - t0) / bl)) };
};
/** walk/run x0 -> x1; the gait phase follows the distance along the facing (backward steps run the cycle in reverse) */
const travel = (t0: number, t1: number, x0: number, x1: number, g: Gait, flip: boolean, s: number, e: (u: number) => number, ph0: number, extra?: (t: number, p: PoseX) => PoseX) =>
  (t: number): St => {
    const x = lerp(x0, x1, e(clamp((t - t0) / (t1 - t0))));
    const ph = ph0 + ((x - x0) * (flip ? -1 : 1)) / (s * g.L / g.duty);
    const p = gait(ph, g);
    return { x, pose: extra ? extra(t, p) : p, flip };
  };
const hold = (x: number, flip: boolean, pf: (t: number) => PoseX) => (t: number): St => ({ x, pose: pf(t), flip });
const g2 = (o: [V, V]): G => ({ wN: 1, wF: 1, oN: o[0], oF: o[1] });

// ---------------------------------------------------------------- AGE 5 (s .38): the run-in, the ask, the sink
const S5 = S[5], X5A = 865, X5 = 670; // asks at X5A (right of the supply bag, clear of Dad), follows him to X5 for the GROW cover
const G_KID: Gait = { L: 66, duty: 0.36, lift: 54, bob: 12, run: true, lean: 9, head: -10, arm: 62, bend: 100, drop: 10 };
/** run-in position: constant speed (x ~1113 at t -22), then a 10-frame stop at X5A at frame 14 */
const V5 = 8, runX = (t: number) => (t >= 14 ? X5A : t >= 4 ? X5A + (V5 * (14 - t) * (14 - t)) / 20 : X5A + V5 * 5 + V5 * (4 - t));
const HUG5_B: V = [60, 72]; // ball relative to the shoulder while hugged in the near arm
const HUG5_O: V = [24, 24];
const hug5 = (p: PoseX): PoseX => { const B = add(shOf(p), HUG5_B); return nearHand(p, add(B, HUG5_O), [-4, 70]); };
const RUN5 = (t: number): St => {
  const x = runX(t), ph = (runX(-30) - x) / (S5 * G_KID.L / G_KID.duty);
  return { x, pose: hug5(gait(ph, G_KID)), flip: true };
};
const STAND5 = (t: number): PoseX => {
  const b = breath(t, 1, 0.16);
  return hug5({ hip: [0, -H + 3 + b], lean: 2 + b * 0.6, head: -16, hN: [8, AR - 8], hF: [-6, AR - 8], fN: [15, 0], fF: [-12, 0], elbow: 1 });
};
const LIFT_O: [V, V] = [[-12, 50], [-22, 44]];
const LIFT5 = (t: number): PoseX => {
  const amp = 7 * (1 - sm(30, 44, t)), hop = amp * Math.abs(Math.sin((Math.PI * (t - 17)) / 6.5)) * (t > 17 ? 1 : 0);
  const sway = Math.sin(t * 0.21) * 2;
  const p: PoseX = { hip: [3, -H - 5 - hop], lean: -5 + sway, head: -26 - sway, hN: [0, 0], hF: [0, 0], fN: [15, -9 - hop], fF: [-9, -9 - hop], elbow: -1 };
  const B = add(shOf(p), [58, -150 + hop * 0.4]);
  return hands(p, add(B, LIFT_O[0]), add(B, LIFT_O[1]), [44, -36], [36, -40]);
};
const MID_O: [V, V] = [[22, 26], [6, 36]];
const G_KIDWALK: Gait = { L: 70, duty: 0.55, lift: 22, bob: 4, lean: 6, head: -10, arm: 0, bend: 20 };
const mid5 = (p: PoseX): PoseX => { const B = add(shOf(p), [52, 70]); return hands(p, add(B, MID_O[0]), add(B, MID_O[1])); };
/** arms come down: the ball at her chest, still looking up at him */
const MID5 = (t: number): PoseX => {
  const b = breath(t, 2, 0.12);
  const p: PoseX = { hip: [0, -H + 3 + b], lean: 3, head: -14, hN: [0, 0], hF: [0, 0], fN: [14, 0], fF: [-11, 0], elbow: 1 };
  const B = add(shOf(p), [52, 70]);
  return hands(p, add(B, MID_O[0]), add(B, MID_O[1]));
};
/** head down, shoulders forward, knees soft, the ball low against her tummy */
const SAD5 = (t: number): PoseX => {
  const b = breath(t, 3, 0.07);
  const p: PoseX = { hip: [-2, -H + 8 + b], lean: 11 + b * 0.8, head: 36 + b, hN: [0, 0], hF: [0, 0], fN: [11, 0], fF: [-11, 0], elbow: 1 };
  const B = add(shOf(p), [48, 84]);
  return hands(p, add(B, MID_O[0]), add(B, MID_O[1]));
};
const GHUG5: G = { wN: 1, wF: 0, oN: HUG5_O, oF: [0, 0] };
const PH5: PhG[] = [
  [-99, RUN5, 0, GHUG5],
  [9, hold(X5A, true, STAND5), 7, GHUG5],
  [16, hold(X5A, true, LIFT5), 9, g2(LIFT_O)],
  [50, hold(X5A, true, MID5), 12, g2(MID_O)],
  // still hoping: quick little steps after him, behind him on her back depth, the ball at her chest, looking up at him
  [56, travel(56, 75, X5A, X5, G_KIDWALK, true, S5, ease.inOut, 0.3, (t, p) => mid5({ ...p, head: -12 })), 5, g2(MID_O)],
  [74, hold(X5, true, SAD5), 10, g2(MID_O)],
];

// ---------------------------------------------------------------- AGE 12 (s .54): the roll, the step-over, the pick-up
const S12 = S[12], R12 = BALL_R / S12, X12 = 670, XB = 730, XP = 640;
/** the roll (ball.tsx): release at T0 from her hands, hits Dad's back foot at T1 (x1), rebounds to xRest, she grabs it at PICK */
export const ROLL = { T0: 96, T1: 104, x1: 590, y1: 1135, xRest: 596, PICK: 128 };
const CHEST12_O: [V, V] = [[16, 24], [2, 32]];
const chest12 = (p: PoseX): PoseX => { const B = add(shOf(p), [52, 82]); return hands(p, add(B, CHEST12_O[0]), add(B, CHEST12_O[1])); };
const STAND12 = (t: number): PoseX => { const b = breath(t, 4, 0.12); return chest12({ hip: [0, -H + 2 + b], lean: 2, head: -8, hN: [0, 0], hF: [0, 0], fN: [14, 0], fF: [-12, 0], elbow: 1 }); };
const G_BACK: Gait = { L: 58, duty: 0.62, lift: 15, bob: 2.5, lean: 2, head: -6, arm: 0, bend: 20 };
const ROLL_O: [V, V] = [[-R12 * 0.92, -6], [-R12 * 0.78, -18]];
/** squat behind the ball on the floor (bx = ball local x), looking at him */
const crouch12 = (bx: number, hipX: number, lean: number) => (): PoseX => {
  const p: PoseX = { hip: [hipX, -84], lean, head: -30, hN: [0, 0], hF: [0, 0], fN: [26, 0], fF: [-16, 0], kN: [62, -86], kF: [44, -92], elbow: 1 };
  const B: V = [bx, -R12];
  return hands(p, add(B, ROLL_O[0]), add(B, ROLL_O[1]), [30, 50], [24, 56]);
};
const FOLLOW12 = (t: number): PoseX => {
  // arms stay out after the push, she stays low and watches it go
  const p: PoseX = { hip: [-10, -88], lean: 56, head: -34 + Math.sin(t * 0.3) * 1.5, hN: [0, 0], hF: [0, 0], fN: [26, 0], fF: [-16, 0], kN: [62, -86], kF: [44, -92], elbow: 1 };
  return hands(p, [72, -48], [62, -58], [34, 40], [28, 46]);
};
/** up again, watching; when he steps over it (108) she shrinks: hands together in front, head lowers */
const WATCH12 = (t: number): PoseX => {
  const b = breath(t, 5, 0.12), k = sm(108, 116, t);
  const p: PoseX = { hip: [0, -H + 3 + 4 * k + b], lean: 2 + 7 * k, head: -6 + 30 * k, hN: [0, 0], hF: [0, 0], fN: [14, 0], fF: [-12, 0], elbow: 1 };
  const sh = shOf(p);
  return hands(p, add(sh, [lerp(14, 20, k), lerp(AR - 8, 116, k)]), add(sh, [lerp(-6, 12, k), lerp(AR - 8, 120, k)]));
};
const G_WALK12: Gait = { L: 80, duty: 0.6, lift: 18, bob: 3, lean: 8, head: 22, arm: 12, bend: 18 };
const PICK_B: V = [(ROLL.xRest - XP) / -S12, (ROLL.y1 - (LEVELS[0].y + GIRL_DY)) / S12];
const PICK_O: [V, V] = [[-4, -6], [4, -10]];
const PICK12 = (): PoseX => {
  const p: PoseX = { hip: [-34, -80], lean: 60, head: 30, hN: [0, 0], hF: [0, 0], fN: [22, 0], fF: [-18, 0], kN: [60, -84], kF: [40, -90], elbow: 1 };
  return hands(p, add(PICK_B, PICK_O[0]), add(PICK_B, PICK_O[1]), [10, 60], [6, 64]);
};
const HIP12_O: V = [18, 24];
/** standing, the ball on her hip under the near arm, the far arm hanging, head down */
const HIP12 = (t: number): PoseX => {
  const b = breath(t, 6, 0.08);
  const p: PoseX = { hip: [0, -H + 5 + b], lean: 7 + b * 0.6, head: 30 + b, hN: [0, 0], hF: armAt(-4, 10), fN: [12, 0], fF: [-12, 0], elbow: 1 };
  const B = add(p.hip, [30, -8]);
  return nearHand(p, add(B, HIP12_O), [-8, 64]);
};
const PH12: PhG[] = [
  [77, hold(X12, true, STAND12), 0, g2(CHEST12_O)],
  [80, travel(80, 89, X12, XB, G_BACK, true, S12, ease.inOut, 0.1, (t, p) => chest12({ ...p, head: -8 })), 3, g2(CHEST12_O)],
  [88, hold(XB, true, crouch12(60, -26, 52)), 6, g2(ROLL_O)],
  [93, hold(XB, true, crouch12(88, -12, 58)), 3, g2(ROLL_O)],
  [ROLL.T0, hold(XB, true, FOLLOW12), 4, NOG],
  [104, hold(XB, true, WATCH12), 10, NOG],
  [114, travel(114, 123, XB, XP, G_WALK12, true, S12, ease.inOut, 0.55), 3, NOG],
  [121, hold(XP, true, PICK12), 7, NOG],
  [ROLL.PICK, hold(XP, true, PICK12), 0, g2(PICK_O)],
  [130, hold(XP, true, HIP12), 7, { wN: 1, wF: 0, oN: HIP12_O, oF: [0, 0] }],
];

// ---------------------------------------------------------------- AGE 17 (s .66): set it down, look, leave
const S17 = S[17], X17 = 668, XS = 664;
const HOLD17_O: [V, V] = [[14, 20], [2, 28]];
const HOLD17 = (t: number): PoseX => {
  const b = breath(t, 7, 0.09);
  const p: PoseX = { hip: [0, -H + 2 + b], lean: 3 + b * 0.5, head: 26 + b, hN: [0, 0], hF: [0, 0], fN: [13, 0], fF: [-13, 0], elbow: 1 };
  const B = add(shOf(p), [44, 94]);
  return hands(p, add(B, HOLD17_O[0]), add(B, HOLD17_O[1]));
};
/** BALL_REST in her local frame at XS (feet line moved forward to groundY - 6) */
const PLACE_B: V = [(BALL_REST[0] - XS) / -S17, (BALL_REST[1] - BALL_R - (LEVELS[0].y - 6)) / S17];
const PLACE_O: [V, V] = [[-12, -14], [-4, -20]];
const PLACE17 = (): PoseX => {
  const p: PoseX = { hip: [-32, -74], lean: 66, head: 22, hN: [0, 0], hF: [0, 0], fN: [22, 0], fF: [-20, 0], kN: [58, -80], kF: [38, -86], elbow: 1 };
  return hands(p, add(PLACE_B, PLACE_O[0]), add(PLACE_B, PLACE_O[1]), [6, 60], [2, 64]);
};
/** hands linger on the ball a beat, then come off it */
const OFF17 = (t: number): PoseX => {
  const p = PLACE17(), k = sm(171, 175, t);
  return { ...p, hip: [p.hip[0], p.hip[1] - 4 * k], lean: p.lean - 6 * k, hN: add(p.hN, [-8 * k, -14 * k]), hF: add(p.hF, [-6 * k, -16 * k]) };
};
const STAND17 = (t: number, head: number): PoseX => {
  const b = breath(t, 8, 0.07);
  return { hip: [0, -H + 3 + b], lean: 3 + b * 0.5, head: head + b * 0.6, hN: [6, AR - 6], hF: [-4, AR - 6], fN: [13, 0], fF: [-13, 0], elbow: 1 };
};
const G_TEEN: Gait = { L: 104, duty: 0.6, lift: 18, bob: 3, lean: 7, head: 14, arm: 13, bend: 16 };
/** exit position fraction: accelerates over the first 18% then keeps a steady pace (she never slows: out of frame) */
const exitE = (u: number) => { const a = 0.18; return u < a ? (u * u) / (2 * a) / (1 - a / 2) : (u - a / 2) / (1 - a / 2); };
const EXIT_T: [number, number] = [186, 222], EXIT_X1 = 1150;
const PH17: PhG[] = [
  [137, hold(X17, true, HOLD17), 0, g2(HOLD17_O)],
  [150, hold(XS, true, HOLD17), 8, g2(HOLD17_O)],
  [158, hold(XS, true, PLACE17), 10, g2(PLACE_O)],
  [168, hold(XS, true, OFF17), 0, g2(PLACE_O)],
  [171, hold(XS, true, OFF17), 0, NOG],
  [174, hold(XS, true, (t) => STAND17(t, 18)), 7, NOG],
  [177, hold(XS, true, (t) => STAND17(t, -5)), 6, NOG],     // lifts her head: looks at his back (he heaves at the pile), still
  [EXIT_T[0] - 2, hold(XS, false, (t) => STAND17(t, 10)), 5, NOG], // turns away
  [EXIT_T[0] + 1, travel(EXIT_T[0] + 1, EXIT_T[1], XS, EXIT_X1, G_TEEN, false, S17, exitE, 0.05), 4, NOG],
];

// ---------------------------------------------------------------- finalize (her own scale + smooth step-down)
type BallW = { x: number; y: number; rot: number };
type Frame = { fig: FigG; ball: BallW | null };
const stateAt = (t: number): { st: St; g: G; a: GirlAge } => {
  const a = girlAge(t), T = t >= 578 ? t - 600 : t;
  const { st, g } = a === 5 ? playG(T, PH5, S5) : a === 12 ? playG(T, PH12, S12) : playG(T, PH17, S17);
  return { st, g, a };
};
const LL = LEG - 1.5;
/** ball rotation (radians) while it is in her hands before the roll; ball.tsx continues from it */
export const HELD_ROT0 = 0.5;
let rollRel: { x: number; y: number } | null = null;
/** where the roll starts (centre, on her feet line) = where her hands let go */
export const rollStart = (): { x: number; y: number } => {
  if (!rollRel) {
    rollRel = { x: 690, y: LEVELS[0].y + GIRL_DY - BALL_R };
    const b = frameAt(ROLL.T0 - 1).ball;
    if (b) rollRel = { x: b.x - 2, y: LEVELS[0].y + GIRL_DY - BALL_R };
  }
  return rollRel;
};
/** rotation after the roll (constant from the rest on: she holds it, sets it down, Dad picks it up) */
export const heldRot1 = () => {
  const r = rollStart();
  return HELD_ROT0 - (r.x - ROLL.x1) / BALL_R + (ROLL.xRest - ROLL.x1) / BALL_R;
};
const cache = new Map<number, Frame>();
const frameAt = (t: number): Frame => {
  const hit = cache.get(t);
  if (hit) return hit;
  const { st, g, a } = stateAt(t), s = S[a], d = st.flip ? -1 : 1;
  const prev = stateAt(t - 1), vx = prev.a === a ? st.x - prev.st.x : 0;
  const g0 = baseY(st.x), gdy = gdyAt(t);
  const p: PoseX = { ...st.pose };
  const terr = (f: V): V => [f[0], f[1] + (groundY(st.x + d * s * f[0]) - g0) / s];
  p.fN = terr(p.fN); p.fF = terr(p.fF);
  for (const k of ["fN", "fF"] as const) { const f = p[k], gl = (groundY(st.x + d * s * f[0]) - g0) / s; if (f[1] > gl) p[k] = [f[0], gl]; }
  if (p.kN) p.kN = terr(p.kN);
  if (p.kF) p.kF = terr(p.kF);
  for (const k of ["fN", "fF"] as const) {
    const f = p[k], dx = f[0] - p.hip[0], dy = f[1] - p.hip[1], dist = Math.hypot(dx, dy);
    if (dist <= LL) continue;
    if (Math.abs(dx) >= LL) p[k] = [p.hip[0] + (dx / dist) * LL, p.hip[1] + (dy / dist) * LL];
    else p.hip = [p.hip[0], Math.max(p.hip[1], f[1] - Math.sqrt(LL * LL - dx * dx))];
  }
  // ponytail: trails back with forward speed, bounces with the run
  const fwd = (vx * d) / s, run = a === 5 && (t < 14 || t >= 578) ? 1 : 0;
  const sway = clamp(fwd / 34, -0.8, 1.2) + run * 0.22 * Math.sin(t * 1.5) + 0.06 * Math.sin(t * 0.07);
  const fig: FigG = { id: "woman", x: st.x, y: g0 + gdy, s, pose: p, flip: st.flip, rot: 0, op: 1, strain: 0, vx, z: 1, kid: KID[a], gdy, sway, ponytail: true };
  let ball: BallW | null = null;
  const wsum = g.wN + g.wF;
  if (wsum > 0) {
    const j = solveX(p);
    const bl: V = [(g.wN * (j.wN[0] - g.oN[0]) + g.wF * (j.wF[0] - g.oF[0])) / wsum, (g.wN * (j.wN[1] - g.oN[1]) + g.wF * (j.wF[1] - g.oF[1])) / wsum];
    const T = t >= 578 ? t - 600 : t;
    const rot = T < ROLL.T0 ? HELD_ROT0 + 0.05 * Math.sin(T * 0.13) : heldRot1();
    ball = { x: st.x + d * s * bl[0], y: fig.y + s * bl[1], rot };
    // the set-down lands exactly on BALL_REST (ball.tsx takes over at 171)
    if (a === 17) { const k = sm(160, 168, t); ball = { x: lerp(ball.x, BALL_REST[0], k), y: lerp(ball.y, BALL_REST[1] - BALL_R, k), rot }; }
    fig.ball = ball;
  }
  const out = { fig, ball };
  if (cache.size > 400) cache.clear();
  cache.set(t, out);
  return out;
};
const gone = (t: number) => t > EXIT_T[1] && t < 578;

/** the girl this frame ([] once she has left), world px, z = 1 */
export const actorsGirl = (t: number): FigG[] => (gone(t) ? [] : [frameAt(t).fig]);
/** her wrists [near, far] world px */
export const handsGirl = (t: number): [V, V] => { const J = figJoints(frameAt(t).fig); return [J.handN, J.handF]; };
/** her head centre + radius (world px), null when gone */
export const headGirl = (t: number): { x: number; y: number; r: number } | null => (gone(t) ? null : headOf(frameAt(t).fig));
/** the ball while SHE holds it (world centre + rotation), else null */
export const girlBall = (t: number): BallW | null => (gone(t) ? null : frameAt(t).ball);

/** the crying child behind Death at the end (tl.CRY), drawn BEFORE Death (so his robe is in front). STUB until the girl agent fills it. */
// Curled on her side on the bottom floor, head toward Death (left), knees to her chest, both forearms over her head. Built as
// an upright balled-up pose tipped forward onto its side with Fig.rot (the dress rotates with the body), then lowered so the
// lowest part (head / knees / feet) rests on the floor. Crying = irregular sobs (hash-timed, ~18-30 f apart): a quick 4 f
// heave of the back and shoulders, a slower 9 f release, the arms shaking over her head.
const SOBS: number[] = (() => { const o: number[] = []; let x = CRY[0] - 4; for (let i = 0; x < CRY[1] + 30; i++) { o.push(x); x += 18 + 12 * hash(i * 3.7 + 1.3); } return o; })();
const sobAt = (t: number) => Math.min(1, SOBS.reduce((a, q, i) => a + (0.65 + 0.35 * hash(i * 5.1)) * pulse(t, q + 4, 4, 9), 0));
const CRY_HIP = CRY_X + 58, CRY_GDY = -10, CRY_ROT = 38; // hip nudged right so her head clears the robe hem
const CURL = (t: number): PoseX => {
  const sob = sobAt(t), b = breath(t, 11, 0.21), sh = (k: number) => trem(t, 1.2 + 3.5 * sob, k);
  const p: PoseX = {
    hip: [0, -70 - 3 * sob], lean: 35 - 7 * sob + b, head: 46 - 6 * sob, hN: [0, 0], hF: [0, 0],
    fN: [38, -40], fF: [28, -46], kN: [56, -128], kF: [46, -134], elbow: 1,
  };
  const s0 = shOf(p);
  return { ...p, hN: [80 + sh(1), -46 + sh(2)], hF: [72 + sh(3), -58 + sh(4)], eN: add(s0, [34, -62]), eF: add(s0, [26, -66]) };
};
/** the crying child behind Death at the end (tl.CRY), drawn BEFORE Death (so his robe is in front) */
export const actorsGirlEnd = (t: number): FigG[] => {
  if (t < CRY[0] || t >= CRY[1]) return [];
  const s = S[5] * 1.2, floor = LEVELS[3].y + CRY_GDY, sob = sobAt(t); // x1.2 (integrator): readable at the pan framing
  const f: FigG = { id: "woman", x: 0, y: floor, s, pose: CURL(t), flip: true, rot: CRY_ROT - 3 * sob, op: sm(CRY[0], CRY[0] + 20, t), strain: 0, vx: 0, z: 1,
    kid: 1, gdy: CRY_GDY, sway: 0.1 + 0.15 * sob, ponytail: true };
  // put the hip at CRY_HIP and the lowest part on the floor
  const J = figJoints(f), hd = headOf(f), lw = 16 * s;
  const low = Math.max(hd.y + hd.r, J.kneeN[1] + lw, J.kneeF[1] + lw, J.footN[1] + lw, J.footF[1] + lw, J.hip[1] + 20 * s, J.elbowN[1] + lw);
  return [{ ...f, x: CRY_HIP - J.hip[0], y: floor - (low - floor) }];
};
