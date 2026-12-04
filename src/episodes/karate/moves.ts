// Karate poses + the fight choreography (present day), all in ACTION time a (tl.ts A(t)).
// Pose-to-pose keys with eased in-betweens: strikes = load (anticipation) -> drive (hips lead, hand/foot snap in last,
// ease-in into contact) -> contact on the key frame -> follow-through -> recoil (ease-out). Strike targets are the
// VICTIM's real joints at the contact frame, and the attacker steps to the distance that makes the strike land, so every
// contact is true. Victims react 1-2 frames after contact (head/torso whip, stagger, slide on the tatami).
import { V, clamp, ease, lerp } from "../../kit/core";
import { A0, BEAT, af } from "./tl";
import { STRIDE, walk } from "../../kit/hero";
import { AR, H, KJ, KP, Look, LOOK_REF, LOOK_TALENT, LOOK_YOU, Placed, addK, lowestY, mixK, solveK, toWorld } from "./rig";

export const FLOOR = 1480; // world y of the fighters' feet (tatami centre line)
export const S_F = 1.7; // fighter scale (~600 px tall)
export const FLOOR_R = 1372, S_R = 1.2; // referee: a step further back on the mat
void AR;

// ---------------------------------------------------------------- keyframing
export type PF = KP | ((a: number) => KP);
export type KK = { a: number; p: PF; e?: (u: number) => number };
const ev = (p: PF, a: number) => (typeof p === "function" ? p(a) : p);
export const seqK = (a: number, ks: KK[]): KP => {
  if (a <= ks[0].a) return ev(ks[0].p, a);
  for (let i = 1; i < ks.length; i++) {
    if (a <= ks[i].a) { const u = (a - ks[i - 1].a) / Math.max(1e-6, ks[i].a - ks[i - 1].a); return mixK(ev(ks[i - 1].p, a), ev(ks[i].p, a), (ks[i].e ?? ease.inOut)(u)); }
  }
  return ev(ks[ks.length - 1].p, a);
};
export type NK = [number, number, ((u: number) => number)?];
export const seqN = (a: number, ks: NK[]) => {
  if (a <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (a <= ks[i][0]) { const u = (a - ks[i - 1][0]) / Math.max(1e-6, ks[i][0] - ks[i - 1][0]); return lerp(ks[i - 1][1], ks[i][1], (ks[i][2] ?? ease.inOut)(u)); }
  return ks[ks.length - 1][1];
};
/** strike easing: accelerates into the contact (the snap) */
export const SNAP = (u: number) => { u = clamp(u); return u * u * (1.6 - 0.6 * u); };
export const OUT = ease.out;
/** the hips lead, the arms and the striking limb arrive last (overlap) */
export const drive = (u: number) => clamp(u);
/** spin squash from a turn angle in degrees (0 = facing forward, 180 = back turned) */
export const sxOf = (deg: number) => { const c = Math.cos((deg * Math.PI) / 180); return (c >= 0 ? 1 : -1) * Math.max(0.2, Math.abs(c)); };

// ---------------------------------------------------------------- pose library (facing +x)
const bnc = (a: number, ph = 0, per = 13) => 0.5 + 0.5 * Math.sin((2 * Math.PI * a) / per + ph);
/** kamae: side-on, knees soft, lead fist forward at chin height, rear fist at the cheek; b = bounce 0 (up, heels off) .. 1 (down) */
export const STANCE = (b = 0.5): KP => ({ hip: [-4, -166 + 8 * b], lean: 7, head: 8, tw: -0.45, hN: [56, -18], hF: [30, -26], fN: [58, -6 * (1 - b)], fF: [-68, -8 * (1 - b)] });
export const stanceAt = (ph = 0, per = 13) => (a: number) => STANCE(bnc(a, ph, per));
/** high guard: covering up, chin tucked */
export const COVER = (b = 0.5): KP => ({ hip: [-8, -160 + 6 * b], lean: 13, head: 20, tw: -0.2, hN: [40, -40], hF: [34, -36], fN: [56, -4 * (1 - b)], fF: [-70, -6 * (1 - b)] });
/** loose, cocky stance: lead hand dropped */
export const COCKY = (b = 0.5): KP => ({ hip: [-2, -170 + 6 * b], lean: 2, head: -4, tw: -0.2, hN: [40, 40], hF: [30, -12], fN: [52, -5 * (1 - b)], fF: [-62, -7 * (1 - b)] });

export const JAB_LOAD = (): KP => ({ hip: [-10, -160], lean: 4, head: 8, tw: -0.25, hN: [40, -12], hF: [30, -26], fN: [60, -2], fF: [-66, -6] });
export const JAB_EXT = (): KP => ({ hip: [18, -160], lean: 14, head: 8, tw: -1, hN: [136, -12], hF: [30, -26], fN: [104, 0], fF: [-46, -8] });
export const GYK_LOAD = (): KP => ({ hip: [-12, -160], lean: 2, head: 8, tw: -0.75, hN: [60, -22], hF: [8, 4], fN: [62, -2], fF: [-70, -6] });
export const GYK_EXT = (): KP => ({ hip: [24, -152], lean: 17, head: 8, tw: 1, hN: [22, -30], hF: [138, -12], fN: [86, 0], fF: [-98, -14] });
/** roundhouse with the rear leg: knee up and forward (chamber), then the shin snaps out, toes pointed */
export const MAW_CH = (): KP => ({ hip: [0, -182], lean: -6, head: 4, tw: 0.4, hN: [50, -24], hF: [20, -2], fN: [14, 0], fF: [76, -168], tF: 0.6, top: 1 });
export const MAW_EXT = (): KP => ({ hip: [10, -188], lean: -26, head: -4, tw: 0.7, hN: [40, -30], hF: [-36, 46], fN: [16, -6], fF: [200, -206], tF: 1, top: 1 });
/** spinning back hook kick, drawn in the turned frame (the kick goes to local -x): heel cocked behind, then out */
export const USH_CH = (): KP => ({ hip: [8, -178], lean: 30, head: -12, hN: [40, 30], hF: [58, 12], fN: [4, -4], fF: [-72, -122], top: 1 });
export const USH_EXT = (): KP => ({ hip: [16, -192], lean: 46, head: -26, hN: [52, 58], hF: [70, 40], fN: [6, -8], fF: [-128, -322], top: 1 });
/** a compact "mid-spin" pose (looks almost the same mirrored, so the flip through edge-on does not pop) */
export const SPIN_MID = (): KP => ({ hip: [0, -180], lean: 4, head: 0, hN: [24, 30], hF: [18, 36], fN: [8, -10], fF: [-6, -40] });
/** foot sweep with the lead (near) foot */
export const SWEEP_LOAD = (): KP => ({ hip: [-6, -170], lean: 0, head: 6, tw: -0.3, hN: [56, -20], hF: [30, -22], fN: [30, -16], fF: [-70, -4] });
export const SWEEP_EXT = (): KP => ({ hip: [-14, -164], lean: -10, head: 4, tw: 0.3, hN: [70, 10], hF: [-30, 20], fN: [150, -18], fF: [-60, 0], tN: 0, top: 2 });
/** blocks */
export const SOTO_UKE = (): KP => ({ hip: [-10, -162], lean: 6, head: 14, tw: -0.6, hN: [46, -64], hF: [26, -20], eN: 1, fN: [56, 0], fF: [-74, -4] });
export const AGE_UKE = (): KP => ({ hip: [-8, -164], lean: 4, head: 16, tw: -0.5, hN: [42, -112], hF: [14, 24], eN: -1, fN: [56, 0], fF: [-72, -4] });
/** jumping: crouched load, tucked in the air, landing */
export const JUMP_LOAD = (): KP => ({ hip: [-10, -122], lean: 28, head: 4, tw: 0, hN: [-30, 70], hF: [-50, 60], fN: [44, 0], fF: [-44, 0] });
export const AIR_TUCK = (): KP => ({ hip: [0, -194], lean: 2, head: -6, hN: [40, -30], hF: [30, -40], fN: [56, -84], fF: [-14, -110] });
export const FLY_CH = (): KP => ({ hip: [6, -194], lean: 22, head: -14, hN: [46, 36], hF: [56, 20], fN: [50, -96], fF: [-66, -150], top: 1 });
export const FLY_EXT = (): KP => ({ hip: [14, -196], lean: 46, head: -28, hN: [54, 56], hF: [66, 36], fN: [44, -96], fF: [-150, -300], top: 1 });
export const LAND = (): KP => ({ hip: [-8, -132], lean: 22, head: 4, tw: -0.3, hN: [50, 10], hF: [30, 0], fN: [52, 0], fF: [-60, 0] });
// ---- reactions
export const HEAD_WHIP = (): KP => ({ hip: [-22, -166], lean: -22, head: -44, tw: 0.6, hN: [10, -96], hF: [-46, -54], fN: [44, -22], fF: [-74, 0] });
export const STAGGER = (): KP => ({ hip: [-20, -150], lean: -4, head: 26, tw: 0.2, hN: [30, 60], hF: [-10, 70], fN: [24, 0], fF: [-96, -4] });
export const CHEST_HIT = (): KP => ({ hip: [-18, -156], lean: -10, head: 24, tw: 0.3, hN: [24, -4], hF: [8, 8], fN: [40, -14], fF: [-84, 0] });
export const RIBS_HIT = (): KP => ({ hip: [-12, -146], lean: 30, head: 30, tw: 0.1, hN: [20, 56], hF: [30, 64], fN: [44, 0], fF: [-80, -4] });
export const HURT_GUARD = (b = 0.5): KP => ({ hip: [-8, -154 + 6 * b], lean: 18, head: 22, tw: -0.2, hN: [46, -10], hF: [14, 56], fN: [54, -4 * (1 - b)], fF: [-74, -6 * (1 - b)] });
export const SWEPT = (): KP => ({ hip: [-30, -140], lean: -36, head: -20, tw: 0.4, hN: [40, -70], hF: [-60, -20], fN: [96, -110], fF: [-30, 0], tN: 0.4 });
export const SIT_FALL = (): KP => ({ hip: [-40, -26], lean: -34, head: 14, hN: [-40, 120], hF: [-60, 110], fN: [110, 0], fF: [80, -30] });
export const KNEE_UP = (): KP => ({ hip: [-10, -106], lean: 20, head: 4, hN: [50, 64], hF: [24, 50], fN: [68, 0], fF: [-94, -4] });
export const FLYBACK = (): KP => ({ hip: [0, -170], lean: -22, head: -40, hN: [70, -100], hF: [20, -128], fN: [90, -70], fF: [64, -36] });
export const TUCK = (): KP => ({ hip: [0, -86], lean: 40, head: 30, hN: [54, 40], hF: [44, 52], fN: [64, -62], fF: [52, -52] });
export const PRONE = (): KP => ({ hip: [0, -18], lean: 86, head: -14, hN: [70, 40], hF: [56, 46], fN: [-186, -10], fF: [-174, -14] });
export const PUSH_UP = (): KP => ({ hip: [-10, -58], lean: 66, head: -14, hN: [64, 116], hF: [52, 118], fN: [-150, 0], fF: [-138, 0] });
export const ONE_KNEE = (): KP => ({ hip: [-6, -104], lean: 20, head: 2, hN: [52, 72], hF: [20, 110], fN: [68, 0], fF: [-92, -4] });
export const LIE = (): KP => ({ hip: [0, -16], lean: -88, head: -6, hN: [-14, 76], hF: [10, 70], fN: [188, -12], fF: [180, -16] });
export const SIT_DAZED = (a: number): KP => ({ hip: [0, -24], lean: -14 + Math.sin(a * 0.07) * 4, head: 22 + Math.sin(a * 0.09) * 6, hN: [14, -54], hF: [2, -50], eN: -1, eF: -1, fN: [150, -10], fF: [130, -8] });
// ---- referee
export const REF_STAND = (a: number): KP => ({ hip: [0, -H + Math.sin(a * 0.09) * 1.2], lean: 2, head: 4, hN: [20, 128], hF: [-14, 128], fN: [26, 0], fF: [-26, 0] });
export const REF_SPLIT = (): KP => ({ hip: [0, -H + 6], lean: 8, head: 6, hN: [118, 10], hF: [-60, 90], fN: [40, 0], fF: [-40, 0] });
/** counting over a fallen fighter: the near forearm chops down on each count */
export const REF_COUNT = (k: number): KP => ({ hip: [-6, -H + 26], lean: 26, head: 16, hN: [78, lerp(-46, 52, k)], hF: [10, 100], eN: 1, fN: [52, 0], fF: [-50, 0] });
export const REF_WAVE = (a: number): KP => { const s = Math.sin(a * 0.55); return { hip: [0, -H + 4], lean: 0, head: -4, hN: [40 + s * 40, -120], hF: [-30 - s * 40, -118], eN: -1, eF: -1, fN: [40, 0], fF: [-40, 0] }; };
export const REF_RAISE = (): KP => ({ hip: [0, -H], lean: -4, head: -8, hN: [36, -134], hF: [-8, 120], eN: -1, fN: [30, 0], fF: [-30, 0] });
export const REF_BEND = (): KP => ({ hip: [-10, -H + 40], lean: 62, head: 30, hN: [70, 120], hF: [30, 110], fN: [50, 0], fF: [-50, 0] });
export const REF_HOLD = (): KP => ({ hip: [0, -H], lean: 0, head: 0, hN: [84, 20], hF: [-10, 124], fN: [26, 0], fF: [-26, 0] });
export const REF_CLAP = (a: number): KP => { const c = Math.abs(Math.sin(a * 0.4)); return { hip: [0, -H], lean: 0, head: -6, hN: [54 - 20 * c, -6], hF: [40 + 20 * c, -2], eN: 1, eF: 1, fN: [26, 0], fF: [-26, 0] }; };
// ---- celebration
export const WIN_RAISED = (a: number): KP => ({ hip: [0, -H + Math.sin(a * 0.2) * 2], lean: -6, head: -14, hN: [30, -134], hF: [30, 70], eN: -1, fN: [30, 0], fF: [-30, 0] });
export const BELT_UP = (a: number): KP => ({ hip: [0, -H + Math.sin(a * 0.2) * 2], lean: -8, head: -26, hN: [36, -128], hF: [-24, -128], eN: -1, eF: -1, fN: [34, 0], fF: [-34, 0] });
export const ARMS_UP = (a: number): KP => { const b = Math.abs(Math.sin(a * 0.22)); return { hip: [0, -H + b * 2], lean: -10, head: -22, hN: [70, -110], hF: [-56, -116], eN: -1, eF: -1, fN: [32, 0], fF: [-32, 0] }; };
export const SHOWOFF = (a: number): KP => { const s = Math.sin(a * 0.25); return { hip: [0, -H + 4], lean: -12, head: -22 + s * 4, hN: [96, -70 + s * 8], hF: [-72, -60 - s * 8], eN: -1, eF: -1, fN: [34, 0], fF: [-34, 0] }; };
export const TURNED_CHEER = (a: number): KP => { const s = Math.sin(a * 0.3); return { hip: [0, -H + 2], lean: -8, head: -18, hN: [40, -126 + s * 6], hF: [-40, -120 - s * 6], eN: -1, eF: -1, fN: [30, 0], fF: [-30, 0] }; };

// ---------------------------------------------------------------- helpers: strikes that really land
export type FS = { st: Placed; pose: KP; look: Look; gold?: boolean };
/** set a hand target (root-local point) on a pose */
export const handTo = (p: KP, side: "N" | "F", local: V): KP => { const j = solveK(p), sh = side === "N" ? j.shN : j.shF; const rel: V = [local[0] - sh[0], local[1] - sh[1]]; return side === "N" ? { ...p, hN: rel } : { ...p, hF: rel }; };
export const footTo = (p: KP, side: "N" | "F", local: V): KP => (side === "N" ? { ...p, fN: local } : { ...p, fF: local });
export const jw = (f: FS, k: keyof KJ): V => { const j = solveK(f.pose); return toWorld(f.st, j.hip, j[k] as V); };
/** chest / ribs points (on the front of the torso) */
export const torsoPt = (f: FS, up: number, front: number): V => {
  const j = solveK(f.pose), p: V = [lerp(j.hip[0], j.sh[0], up) + j.n[0] * front, lerp(j.hip[1], j.sh[1], up) + j.n[1] * front];
  return toWorld(f.st, j.hip, p);
};

// ---------------------------------------------------------------- YOU (right side, facing left) — the opening and the knockdown
const C0 = A0; // frame 0 contact
const F = af; // film frame -> action frame
const YOU_X: NK[] = [
  [C0 - 30, 640], [C0, 640], [F(14), 690, OUT], [F(26), 712, OUT], [F(36), 700],
  [F(40), 700], [F(46), 714, OUT], [F(49), 714], [F(60), 756, OUT],
  [F(70), 756], [F(84), 792, OUT], [F(92), 792], [F(100), 806, OUT], [F(122), 800], [F(144), 800],
];
const youOpen = (a: number): KP => seqK(a, [
  { a: C0 - 30, p: stanceAt(0.4) },
  { a: C0 - 3, p: (q) => addK(STANCE(bnc(q, 0.4)), { hN: [12, -34], hF: [4, 10], head: 6 }) }, // lead glove up to cover the head
  { a: C0, p: (q) => addK(STANCE(bnc(q, 0.4)), { hN: [12, -34], hF: [4, 10], head: 6 }) },
  { a: C0 + 3, p: HEAD_WHIP(), e: OUT }, // head + torso whip
  { a: C0 + 9, p: addK(HEAD_WHIP(), { head: 10, fN: [-30, 14] }) },
  { a: F(16), p: STAGGER(), e: ease.inOut },
  { a: F(24), p: addK(STAGGER(), { hip: [6, -6], fN: [16, 0] }) },
  { a: F(32), p: COVER(0.6) },
  { a: F(37), p: COVER(0.4) },
  { a: F(40), p: SOTO_UKE(), e: OUT }, // blocks the jab
  { a: F(44), p: COVER(0.5) },
  { a: F(49), p: COVER(0.5) },
  { a: F(51), p: CHEST_HIT(), e: OUT }, // the reverse punch lands on the chest
  { a: F(58), p: HURT_GUARD(0.5) },
  { a: F(66), p: COVER(0.4) },
  { a: F(70), p: COVER(0.4) },
  { a: F(72), p: RIBS_HIT(), e: OUT }, // roundhouse to the ribs: he folds
  { a: F(80), p: addK(RIBS_HIT(), { lean: -8, head: -6, hip: [0, -6] }) },
  { a: F(88), p: HURT_GUARD(0.6) },
  { a: F(92), p: HURT_GUARD(0.5) },
  { a: F(95), p: SWEPT(), e: OUT }, // the sweep takes the lead foot
  { a: F(99), p: SIT_FALL(), e: ease.in },
  { a: F(106), p: addK(SIT_FALL(), { head: 10, lean: 6 }) },
  { a: F(113), p: KNEE_UP() },
  { a: F(122), p: HURT_GUARD(0.4) },
  { a: F(130), p: COVER(0.5) },
  { a: F(144), p: COVER(0.5) },
]);

// ---- the knockdown: fly back, hit the mat shoulder first, roll backward over the shoulder, end face-down
const KO_T = F(BEAT.flyT);
export const KO_FALL = { fly: 10, roll: 9, settle: 8 };
const KO_DX = { fly: 150, roll: 90, settle: 10 };
const youKO = (a: number, x0: number): { st: Placed; pose: KP } => {
  const u = a - KO_T, { fly, roll, settle } = KO_FALL;
  let pose: KP, rot: number, dx: number, lift: number;
  if (u < 3) { pose = mixK(COVER(0.5), HEAD_WHIP(), OUT(u / 3)); rot = -8 * (u / 3); dx = 14 * (u / 3); lift = 6 * (u / 3); }
  else if (u < fly) {
    const k = (u - 3) / (fly - 3);
    pose = mixK(HEAD_WHIP(), FLYBACK(), ease.inOut(Math.min(1, k * 1.6)));
    rot = lerp(-8, -100, ease.in(k)); dx = lerp(14, KO_DX.fly, k); lift = 6 + 64 * Math.sin(Math.PI * Math.min(1, k * 0.9));
  } else if (u < fly + roll) {
    const k = (u - fly) / roll;
    pose = k < 0.45 ? mixK(FLYBACK(), TUCK(), ease.inOut(k / 0.45)) : mixK(TUCK(), PRONE(), ease.inOut((k - 0.45) / 0.55));
    rot = lerp(-100, -360, ease.inOut(k)); dx = KO_DX.fly + KO_DX.roll * ease.out(k); lift = 0;
  } else {
    const k = clamp((u - fly - roll) / settle);
    pose = addK(PRONE(), { hip: [0, 4 * Math.sin(Math.PI * k) * (1 - k)] }); rot = 0; dx = KO_DX.fly + KO_DX.roll + KO_DX.settle * ease.out(k); lift = 0;
  }
  const low = lowestY(pose, rot); // keep every part on or above the mat
  const y = FLOOR - Math.max(lift, low + 2) * S_F;
  return { st: { x: x0 + dx * S_F, y, s: S_F, face: -1, rot }, pose };
};
/** where he lies face-down (world root x) */
export const YOU_DOWN_X = 800 + (KO_DX.fly + KO_DX.roll + KO_DX.settle) * S_F;

// ---------------------------------------------------------------- TALENT (left side, facing right) — the opening combo
// strike targets on YOU's body at each contact (YOU's pose there does not depend on Talent: no cycles)
const youPre = (a: number): FS => ({ st: { x: seqN(a, YOU_X), y: FLOOR, s: S_F, face: -1 }, pose: youOpen(a), look: LOOK_YOU });
const T_USH = C0, T_JAB = F(BEAT.jab), T_GYK = F(BEAT.gyaku), T_MAW = F(BEAT.mawashi), T_SWP = F(BEAT.sweep), T_FLY = KO_T;
const tgtHead = (a: number): V => { const f = youPre(a), h = jw(f, "head"); return [h[0] + 12, h[1] + 6]; };
const TGT = {
  ush: ((): V => { const w = jw(youPre(T_USH), "wN"); return [w[0] - 12, w[1] - 4]; })(), // the heel smashes the guard glove into his head
  jab: jw(youPre(T_JAB), "wN"),
  gyk: torsoPt(youPre(T_GYK), 0.72, 26),
  maw: torsoPt(youPre(T_MAW), 0.48, 22),
  swp: jw(youPre(T_SWP), "aN"),
  fly: tgtHead(T_FLY),
};
/** root x that puts a local strike point (x) on the world target, for a facing / spin */
const rootFor = (targetX: number, localX: number, sx = 1) => targetX - sx * S_F * localX;
const localY = (w: V) => (w[1] - FLOOR) / S_F;
// ideal strike geometry (local x of the striking point)
const IX = { ush: -122, jab: 190, gyk: 196, maw: 196, swp: 150, fly: -150 };
const TX = {
  ush: rootFor(TGT.ush[0], IX.ush, -1), jab: rootFor(TGT.jab[0], IX.jab), gyk: rootFor(TGT.gyk[0], IX.gyk),
  maw: rootFor(TGT.maw[0], IX.maw), swp: rootFor(TGT.swp[0], IX.swp), fly: rootFor(TGT.fly[0], IX.fly, -1),
};
const ushExt = (tgt: V) => footTo(USH_EXT(), "F", [IX.ush, localY(tgt)]);
const jabExt = () => handTo(JAB_EXT(), "N", [IX.jab, localY(TGT.jab)]);
const gykExt = () => handTo(GYK_EXT(), "F", [IX.gyk, localY(TGT.gyk)]);
const mawExt = () => footTo(MAW_EXT(), "F", [IX.maw, localY(TGT.maw)]);
const swpExt = () => footTo(SWEEP_EXT(), "N", [IX.swp, localY(TGT.swp)]);
// the jumping spin hook kick: in the air at contact, so the heel height is relative to the lifted root
export const FLY_LIFT = 92; // local units of lift at the contact
const flyExt = (tgt: V, lift = FLY_LIFT) => footTo(FLY_EXT(), "F", [IX.fly, localY(tgt) + lift]);

const T_XK: NK[] = [
  [C0 - 20, TX.ush - 60], [C0 - 8, TX.ush, OUT], [C0 + 12, TX.ush + 10], [F(30), TX.jab - 40],
  [F(36), TX.jab - 30], [T_JAB, TX.jab, SNAP], [F(44), TX.jab - 6, OUT], [T_GYK - 3, TX.gyk - 20], [T_GYK, TX.gyk, SNAP], [F(55), TX.gyk - 8, OUT],
  [F(62), TX.maw - 30], [T_MAW - 4, TX.maw - 18], [T_MAW, TX.maw, SNAP], [F(78), TX.maw - 10, OUT],
  [F(86), TX.swp - 30], [T_SWP - 3, TX.swp - 10], [T_SWP, TX.swp, SNAP], [F(100), TX.swp - 4, OUT],
  [F(108), TX.swp - 20], [F(124), TX.swp - 70], [T_FLY - 16, TX.fly - 120], [T_FLY - 11, TX.fly - 90], [T_FLY, TX.fly, ease.inOut], [T_FLY + 9, TX.fly + 20, OUT], [T_FLY + 20, TX.fly + 30],
];
/** spin angle (deg): 0 facing YOU, 180 back turned */
// (ease-in-out: the edge-on crossing at 90 / 270 sits at the midpoint, where the pose keys switch frames)
const T_SPIN: NK[] = [
  [C0 - 10, 0], [C0 - 4, 180], [C0 + 6, 180], [C0 + 12, 360],
  [T_FLY - 9, 360], [T_FLY - 3, 540], [T_FLY + 5, 540], [T_FLY + 12, 720],
];
const talentOpenPose = (a: number): KP => {
  // spinning back kick around frame 0
  if (a < C0 + 16) {
    return seqK(a, [
      { a: C0 - 20, p: stanceAt(0) },
      { a: C0 - 11, p: addK(STANCE(0.6), { fN: [34, -8], hip: [10, 0] }) }, // step across
      { a: C0 - 7.01, p: SPIN_MID(), e: ease.in }, // the turn: edge-on
      { a: C0 - 7, p: SPIN_MID() },
      { a: C0 - 3, p: USH_CH() },
      { a: C0, p: ushExt(TGT.ush), e: SNAP }, // heel lands (frame 0)
      { a: C0 + 4, p: addK(ushExt(TGT.ush), { fF: [-20, -26], lean: 6 }), e: OUT }, // follow-through
      { a: C0 + 8, p: USH_CH() },
      { a: C0 + 8.99, p: SPIN_MID() },
      { a: C0 + 9, p: SPIN_MID() },
      { a: C0 + 13, p: LAND() },
      { a: C0 + 16, p: STANCE(0.7) },
    ]);
  }
  return seqK(a, [
    { a: C0 + 16, p: STANCE(0.7) },
    { a: F(34), p: stanceAt(0) },
    { a: T_JAB - 4, p: JAB_LOAD() },
    { a: T_JAB, p: jabExt(), e: SNAP },
    { a: T_JAB + 2, p: jabExt() },
    { a: F(44), p: STANCE(0.5), e: OUT },
    { a: T_GYK - 4, p: GYK_LOAD() },
    { a: T_GYK, p: gykExt(), e: SNAP },
    { a: T_GYK + 2, p: gykExt() },
    { a: F(56), p: COCKY(0.5), e: OUT },
    { a: F(62), p: (q) => COCKY(bnc(q)) },
    { a: T_MAW - 5, p: MAW_CH() },
    { a: T_MAW, p: mawExt(), e: SNAP },
    { a: T_MAW + 2, p: addK(mawExt(), { fF: [6, -6] }) },
    { a: T_MAW + 6, p: MAW_CH(), e: OUT },
    { a: F(82), p: COCKY(0.6) },
    { a: F(86), p: (q) => COCKY(bnc(q)) },
    { a: T_SWP - 4, p: SWEEP_LOAD() },
    { a: T_SWP, p: swpExt(), e: SNAP },
    { a: T_SWP + 3, p: addK(swpExt(), { fN: [14, -10] }), e: OUT },
    { a: F(102), p: COCKY(0.5) },
    { a: F(108), p: SHOWOFF },
    { a: F(122), p: SHOWOFF },
    { a: T_FLY - 16, p: stanceAt(0) },
    { a: T_FLY - 12, p: JUMP_LOAD() },
    { a: T_FLY - 9, p: AIR_TUCK(), e: OUT },
    { a: T_FLY - 6.01, p: SPIN_MID() },
    { a: T_FLY - 6, p: SPIN_MID() },
    { a: T_FLY - 3, p: FLY_CH() },
    { a: T_FLY, p: flyExt(TGT.fly), e: SNAP },
    { a: T_FLY + 4, p: addK(flyExt(TGT.fly), { fF: [-16, -30] }), e: OUT },
    { a: T_FLY + 8.5, p: SPIN_MID() },
    { a: T_FLY + 8.51, p: SPIN_MID() },
    { a: T_FLY + 12, p: LAND() },
    { a: T_FLY + 18, p: COCKY(0.5) },
  ]);
};
/** lift of the jumping hook kick (local units) */
const tLift = (a: number) => {
  const u = a - (T_FLY - 9), D = 19;
  if (u <= 0 || u >= D) return 0;
  const k = u / D, peak = 9 / D;
  return k < peak ? FLY_LIFT * Math.sin((Math.PI / 2) * (k / peak)) : FLY_LIFT * Math.cos((Math.PI / 2) * ((k - peak) / (1 - peak)));
};

// ---------------------------------------------------------------- the present (after the flashback)
const G = (f: number) => af(f); // alias
const Y_GET = { twitch: G(458), plant: G(470), push: G(482), knee: G(498), stand: G(514), guard: G(528) };
const YOU_X2 = YOU_DOWN_X; // he lies here
export const T_X2_SHOW = YOU_DOWN_X - 465; // Talent stands over him, back turned, cheering to the crowd
// the silence: Talent attacks, YOU blocks, counters twice, backs up three steps, the flying kick
const S_ATK = G(BEAT.attackT), S_BLK = G(BEAT.block), S_C1 = G(BEAT.c1), S_C2 = G(BEAT.c2), S_KO = G(BEAT.contact);
const youX2 = (a: number) => seqN(a, [
  [G(452), YOU_X2], [Y_GET.stand, YOU_X2 - 20], [Y_GET.guard, YOU_X2 - 40], [S_BLK - 2, YOU_X2 - 40],
  [S_BLK, YOU_X2 - 48, OUT], [S_C1, YOU_X2 - 96, SNAP], [S_C2, YOU_X2 - 130, SNAP], [S_C2 + 2, YOU_X2 - 128],
  // three steps back (right), each a quick shuffle
  [G(576), YOU_X2 - 100], [G(581), YOU_X2 - 64], [G(586), YOU_X2 - 30],
]);
// YOU's three back steps: a shuffle each (feet swap the weight)
const backStep = (a: number) => {
  const k = clamp((a - G(571)) / (G(586) - G(571))) * 3, ph = k >= 3 ? 0 : k % 1;
  return addK(STANCE(0.6), { hip: [0, -6 * Math.sin(Math.PI * ph)], fN: [-10 * Math.sin(Math.PI * ph), -16 * Math.sin(Math.PI * ph)] });
};
const youPre2 = (a: number): FS => ({ st: { x: youX2(a), y: FLOOR, s: S_F, face: -1 }, pose: youPresentPose(a), look: LOOK_YOU });

function youPresentPose(a: number): KP {
  return seqK(a, [
    { a: G(452), p: (q) => addK(PRONE(), { hip: [0, -Math.sin(q * 0.18) * 0.8] }) },
    { a: Y_GET.twitch, p: PRONE() },
    { a: Y_GET.twitch + 3, p: addK(PRONE(), { hN: [8, -4], hF: [0, 0] }) }, // fingers twitch
    { a: Y_GET.twitch + 6, p: PRONE() },
    { a: Y_GET.twitch + 9, p: addK(PRONE(), { hN: [10, -6], hF: [6, -3] }) },
    { a: Y_GET.plant, p: addK(PRONE(), { hN: [-8, 24], hF: [-14, 30], hip: [0, -4] }) }, // hands come under the shoulders
    { a: Y_GET.push, p: (q) => addK(PUSH_UP(), { hip: [0, Math.sin(q * 1.7) * 2], lean: Math.sin(q * 1.3) * 1.5 }) }, // shaking
    { a: Y_GET.push + 6, p: (q) => addK(PUSH_UP(), { hip: [0, Math.sin(q * 1.7) * 2.5] }) },
    { a: Y_GET.knee, p: (q) => addK(ONE_KNEE(), { head: 16 + Math.sin(q * 0.4) * 2, hip: [0, Math.sin(q * 1.5) * 1.5] }) },
    { a: Y_GET.knee + 8, p: (q) => addK(ONE_KNEE(), { head: 4, hip: [0, Math.sin(q * 1.5) * 1.5] }) },
    { a: Y_GET.stand, p: addK(STANCE(0.9), { hN: [20, 70], hF: [10, 80], head: 6 }) }, // stands at "8"
    { a: Y_GET.guard, p: STANCE(0.6) }, // guard up
    { a: G(549), p: STANCE(0.5) },
    { a: S_BLK - 3, p: STANCE(0.5) },
    { a: S_BLK, p: SOTO_UKE(), e: SNAP }, // the first block
    { a: S_BLK + 2, p: SOTO_UKE() },
    { a: S_C1 - 2, p: JAB_LOAD() },
    { a: S_C1, p: (q) => counterExt(q, 1), e: SNAP }, // counter 1: jab to the head
    { a: S_C1 + 2, p: (q) => counterExt(q, 1) },
    { a: S_C2 - 3, p: GYK_LOAD() },
    { a: S_C2, p: (q) => counterExt(q, 2), e: SNAP }, // counter 2: reverse punch
    { a: S_C2 + 2, p: (q) => counterExt(q, 2) },
    { a: G(572), p: STANCE(0.5), e: OUT },
    { a: G(586), p: backStep },
    { a: S_KO - 15, p: STANCE(0.7) },
    { a: S_KO - 12, p: JUMP_LOAD() }, // the leap
    { a: S_KO - 8, p: AIR_TUCK(), e: OUT },
    { a: S_KO - 6.01, p: SPIN_MID() },
    { a: S_KO - 6, p: SPIN_MID() },
    { a: S_KO - 2.5, p: FLY_CH() },
    { a: S_KO, p: (q) => youFlyExt(q), e: SNAP }, // ATTEMPT 1,000: the heel lands
    { a: S_KO + 3, p: (q) => addK(youFlyExt(q), { fF: [-14, -34] }), e: OUT },
    { a: S_KO + 7.5, p: SPIN_MID() },
    { a: S_KO + 7.51, p: SPIN_MID() },
    { a: S_KO + 11, p: LAND() },
    { a: S_KO + 18, p: STANCE(0.5) }, // zanshin: guard up, on his feet
    { a: G(712), p: STANCE(0.5) },
    { a: G(722), p: WIN_RAISED }, // the referee raises his hand
    { a: G(740), p: WIN_RAISED },
    { a: G(746), p: (q) => addK(WIN_RAISED(q), { hF: [60, -70] }) }, // takes the belt
    { a: G(756), p: BELT_UP }, // the gold belt over his head
  ]);
}
// YOU's jumping spin kick: the root lift
const Y_FLY_D = 20;
export const youLift = (a: number) => {
  const u = a - (S_KO - 8), D = Y_FLY_D;
  if (u <= 0 || u >= D) return 0;
  const k = u / D, peak = 8 / D;
  return k < peak ? FLY_LIFT * Math.sin((Math.PI / 2) * (k / peak)) : FLY_LIFT * Math.cos((Math.PI / 2) * ((k - peak) / (1 - peak)));
};
const Y_SPIN: NK[] = [[S_KO - 9, 0], [S_KO - 3, 180], [S_KO + 4, 180], [S_KO + 11, 360]];

// ---- Talent in the present: back turned to YOU cheering, turns "?", attacks, gets countered, staggers, KO
const T_K = { turn: G(524), atk: S_ATK };
const talentPresentX = (a: number) => seqN(a, [
  [G(452), T_X2_SHOW], [T_K.turn + 6, T_X2_SHOW], [G(549), TXP.blk - 90], [S_BLK - 4, TXP.blk - 60], [S_BLK, TXP.blk, SNAP], [S_BLK + 3, TXP.blk + 6],
  [S_C1, TXP.blk - 30, OUT], [S_C2, TXP.blk - 60, OUT], [G(584), TXP.blk - 110, OUT], [S_KO, TXP.blk - 104],
]);
const talentPresentPose0 = (a: number): KP => seqK(a, [
  { a: G(452), p: TURNED_CHEER },
  { a: T_K.turn - 6, p: TURNED_CHEER },
  { a: T_K.turn, p: addK(STANCE(0.4), { hN: [30, 60], hF: [20, 70], head: -6 }) }, // turns: "?"
  { a: G(534), p: addK(STANCE(0.4), { hN: [30, 60], hF: [20, 70], head: -6 }) },
  { a: G(546), p: stanceAt(0.3) }, // guard up, stalks in
  { a: S_BLK - 4, p: stanceAt(0.3) },
  { a: S_BLK - 4, p: JAB_LOAD() },
  { a: S_BLK, p: TPUNCH, e: SNAP }, // the lunge punch, met by the block
  { a: S_BLK + 2, p: addK(TPUNCH(), { hN: [-10, -34] }) }, // knocked up and aside
  { a: S_C1 - 1, p: addK(STANCE(0.5), { lean: 10 }) },
  { a: S_C1 + 2, p: addK(HEAD_WHIP(), { lean: 10, head: 14 }), e: OUT }, // counter 1 lands
  { a: S_C2 - 1, p: addK(STAGGER(), { head: -10 }) },
  { a: S_C2 + 2, p: CHEST_HIT(), e: OUT }, // counter 2 lands
  { a: G(582), p: STAGGER() }, // staggers back: "!"
  { a: S_KO - 6, p: addK(STANCE(0.6), { hN: [30, 20], hF: [20, 30], head: 10, lean: 2 }) }, // dazed, guard half down
  { a: S_KO, p: addK(STANCE(0.6), { hN: [30, 20], hF: [20, 30], head: 10, lean: 2 }) },
]);
const TPUNCH = (): KP => handTo({ ...JAB_EXT(), fN: [118, 0], hip: [26, -150], lean: 18 }, "N", [196, TXP.blkY]);
const TXP = { blk: 0, blkY: -330 };
// Talent's attacking distance: his punch (deflected by YOU's block) ends beside YOU's head
(() => { const f = { st: { x: YOU_X2 - 48, y: FLOOR, s: S_F, face: -1 }, pose: SOTO_UKE(), look: LOOK_YOU } as FS; const w = jw(f, "wN"); TXP.blk = w[0] - 16 - 196 * S_F; TXP.blkY = (w[1] - FLOOR) / S_F; })();
const talentPre2 = (a: number): FS => ({ st: { x: talentPresentX(a), y: FLOOR, s: S_F, face: 1 }, pose: talentPresentPose0(a), look: LOOK_TALENT });
// YOU's counters: true contacts on Talent's head / chest
const counterExt = (a: void | number, k: 1 | 2): KP => {
  const tf = talentPre2(k === 1 ? S_C1 : S_C2), tgt = k === 1 ? jw(tf, "head") : torsoPt(tf, 0.74, 26);
  const x = youX2(k === 1 ? S_C1 : S_C2);
  const lx = (tgt[0] - x) / -S_F, ly = (tgt[1] - FLOOR) / S_F;
  void a;
  return k === 1 ? handTo(JAB_EXT(), "N", [lx - 8, ly + (k === 1 ? 4 : 0)]) : handTo(GYK_EXT(), "F", [lx - 8, ly]);
};
const youFlyExt = (a: number): KP => {
  const tf = talentPre2(S_KO), h = jw(tf, "head");
  void a;
  return footTo(FLY_EXT(), "F", [-150, (h[1] + 4 - FLOOR) / S_F + FLY_LIFT]); // the heel on the head ring
};
// the flying kick's take-off: YOU runs two steps in toward Talent and leaps; place the root so the heel lands
const youFlyRootX = () => { const tf = talentPre2(S_KO), h = jw(tf, "head"); return h[0] + 13 + S_F * 150; };
const YOU_FLY_X: NK[] = [[G(586), YOU_X2 - 30], [S_KO - 12, YOU_X2 - 40], [S_KO - 8, lerp(YOU_X2 - 40, youFlyRootX(), 0.45), ease.in], [S_KO, youFlyRootX(), ease.out], [S_KO + 11, youFlyRootX() - 60, ease.out], [S_KO + 20, youFlyRootX() - 70]];

// ---- Talent knocked out: flies back, the belt comes off, slams down on his back; later sits up dazed
export const TKO = { fly: 22, slam: 5, settle: 10 };
const talentKO = (a: number): { st: Placed; pose: KP; beltOff: number } => {
  const u = a - S_KO, x0 = talentPresentX(S_KO), { fly, slam, settle } = TKO;
  let pose: KP, rot: number, dx: number, lift: number;
  if (u < 3) { pose = mixK(talentPresentPose0(S_KO), HEAD_WHIP(), OUT(u / 3)); rot = -10 * (u / 3); dx = -10 * (u / 3); lift = 4 * (u / 3); }
  else if (u < fly) { const k = (u - 3) / (fly - 3); pose = mixK(HEAD_WHIP(), FLYBACK(), ease.inOut(Math.min(1, k * 1.5))); rot = lerp(-10, -84, ease.inOut(k)); dx = lerp(-10, -300, k); lift = 4 + 80 * Math.sin(Math.PI * k * 0.95); }
  else if (u < fly + slam) { const k = (u - fly) / slam; pose = mixK(FLYBACK(), LIE(), ease.out(k)); rot = lerp(-84, 0, ease.out(k)); dx = -300 - 30 * k; lift = 10 * Math.sin(Math.PI * k); }
  else { const k = clamp((u - fly - slam) / settle); pose = LIE(); rot = 0; dx = -330 - 12 * ease.out(k); lift = 8 * Math.sin(Math.PI * k) * (1 - k); }
  // sits up dazed later
  const sit = clamp((a - G(BEAT.sitUp)) / 12);
  if (sit > 0) pose = mixK(pose, SIT_DAZED(a), ease.inOut(sit));
  const low = lowestY(pose, rot);
  return { st: { x: x0 + dx * S_F, y: FLOOR - Math.max(lift, low + 2) * S_F, s: S_F, face: 1, rot }, pose, beltOff: u >= 4 ? 1 : 0 };
};

// ---------------------------------------------------------------- public states
const LOOK_TALENT_NOBELT: Look = { ...LOOK_TALENT, belt: "#2a2c34", beltRim: "#6a7080", gold: false };
export const talentAt = (a: number): FS => {
  if (a < G(300)) {
    const p = talentOpenPose(a), spin = seqN(a, T_SPIN), lift = tLift(a);
    // after the knockdown: struts over to YOU, stands over him, turns his back and cheers to the crowd
    if (a >= T_FLY + 12) {
      const x1 = seqN(T_FLY + 12, T_XK), w0 = T_FLY + 12, w1 = T_FLY + 21, tt = T_FLY + 25;
      const k = clamp((a - w0) / (w1 - w0)), x = lerp(x1, T_X2_SHOW, ease.inOut(k));
      const dist = (x - x1) / S_F, wp: KP = walk(dist / (2 * STRIDE), 0.8);
      if (a < w1) return { st: { x, y: FLOOR, s: S_F, face: 1 }, pose: mixK(COCKY(0.5), wp, ease.inOut(clamp(k * 4)) * (1 - ease.inOut(clamp((k - 0.8) * 5)))), look: LOOK_TALENT };
      const r = clamp((a - w1) / (tt - w1));
      if (r < 0.5) return { st: { x, y: FLOOR, s: S_F, face: 1, sx: Math.max(0.2, Math.cos(r * Math.PI)) }, pose: COCKY(0.5), look: LOOK_TALENT };
      return { st: { x, y: FLOOR, s: S_F, face: -1, sx: Math.max(0.2, -Math.cos(r * Math.PI)) }, pose: mixK(STANCE(0.5), TURNED_CHEER(a), ease.inOut(clamp((r - 0.5) * 2))), look: LOOK_TALENT };
    }
    return { st: { x: seqN(a, T_XK), y: FLOOR - lift * S_F, s: S_F, face: 1, sx: sxOf(spin) }, pose: p, look: LOOK_TALENT };
  }
  // present
  if (a < S_KO) {
    const f = talentPre2(a);
    // back turned until he turns around with "?"
    const k = clamp((a - (T_K.turn - 6)) / 6);
    if (a < T_K.turn) return { st: { ...f.st, face: k < 0.5 ? -1 : 1, sx: Math.max(0.2, Math.abs(Math.cos(k * Math.PI))) }, pose: f.pose, look: LOOK_TALENT };
    return f;
  }
  const ko = talentKO(a);
  return { st: ko.st, pose: ko.pose, look: ko.beltOff ? LOOK_TALENT_NOBELT : LOOK_TALENT };
};
export const youAt = (a: number): FS => {
  if (a < G(300)) {
    const x = seqN(a, YOU_X);
    if (a >= KO_T) { const k = youKO(a, seqN(KO_T, YOU_X)); return { st: k.st, pose: k.pose, look: LOOK_YOU }; }
    return { st: { x, y: FLOOR, s: S_F, face: -1 }, pose: youOpen(a), look: LOOK_YOU };
  }
  const pose = youPresentPose(a), spin = seqN(a, Y_SPIN);
  const x = a < G(586) ? youX2(a) : seqN(a, YOU_FLY_X);
  return { st: { x, y: FLOOR - youLift(a) * S_F, s: S_F, face: -1, sx: sxOf(spin) }, pose, look: LOOK_YOU };
};

// ---- the referee (behind the fighters)
export const refAt = (a: number): FS => {
  const tx = talentAt(a).st.x, yx = youAt(a).st.x;
  let x: number, pose: KP, face = 1;
  if (a < G(300)) {
    if (a < KO_T + 6) { x = lerp(tx, yx, 0.5) + 30 * Math.sin(a * 0.03); pose = REF_STAND(a); face = 1; }
    else {
      // walks over to YOU and counts (1, 2)
      const k = clamp((a - (KO_T + 6)) / 14);
      x = lerp(lerp(seqN(KO_T, T_XK), seqN(KO_T, YOU_X), 0.5), YOU_DOWN_X - 110, ease.inOut(k));
      const c1 = G(BEAT.count1), c2 = G(BEAT.count2);
      const pump = Math.max(clamp(1 - Math.abs(a - c1) / 4), clamp(1 - Math.abs(a - c2) / 4));
      pose = k < 1 ? mixK(REF_STAND(a), REF_COUNT(0), ease.inOut(k)) : REF_COUNT(pump);
      face = -1;
    }
    return { st: { x, y: FLOOR_R, s: S_R, face }, pose, look: LOOK_REF };
  }
  // present: counting 6, 7, 8 over YOU, steps away, waves it off after the KO, raises YOU's hand, hands over the belt
  const c = [G(BEAT.count6), G(BEAT.count7), G(BEAT.count8)];
  const pump = Math.max(...c.map((q) => clamp(1 - Math.abs(a - q) / 4)));
  const xs = YOU_DOWN_X - 110;
  if (a < G(530)) { x = xs; pose = REF_COUNT(pump); face = -1; }
  else if (a < S_KO) { const k = clamp((a - G(530)) / 16); x = lerp(xs, lerp(tx, yx, 0.5) + 10, ease.inOut(k)); pose = k < 1 ? mixK(REF_COUNT(0), REF_STAND(a), ease.inOut(k)) : REF_STAND(a); }
  else if (a < G(690)) { const k = clamp((a - (S_KO + 8)) / 10); x = lerp(tx, yx, 0.5) + 10; pose = mixK(REF_STAND(a), REF_WAVE(a), ease.inOut(k)); }
  else {
    // picks up the gold belt, walks to YOU, raises his hand, hands him the belt, claps
    const mid = refKoX(), bx = beltRest()[0], yxx = youAt(a).st.x - 170;
    x = seqN(a, [[G(690), mid], [G(700), bx + 40], [G(708), bx + 40], [G(720), yxx]]);
    pose = seqK(a, [
      { a: G(690), p: REF_WAVE }, { a: G(698), p: REF_STAND }, { a: G(704), p: REF_BEND() }, { a: G(708), p: REF_STAND },
      { a: G(716), p: REF_STAND }, { a: G(722), p: REF_RAISE() }, { a: G(740), p: REF_RAISE() }, { a: G(746), p: REF_HOLD() }, { a: G(754), p: REF_CLAP },
    ]);
    // contact is truth: while raising, his near hand holds YOU's wrist
    const hold = clamp((a - G(716)) / 6) * (1 - clamp((a - G(740)) / 5));
    if (hold > 0) {
      const st: Placed = { x, y: FLOOR_R, s: S_R, face }, w = jw(youAt(a), "wN"), j = solveK(pose), sh = toWorld(st, j.hip, j.shN);
      const rel: V = [(w[0] - sh[0]) / (S_R * face), (w[1] + 6 - sh[1]) / S_R];
      pose = { ...pose, hN: [lerp(pose.hN[0], rel[0], hold), lerp(pose.hN[1], rel[1], hold)], eN: -1 };
    }
  }
  return { st: { x, y: FLOOR_R, s: S_R, face }, pose, look: LOOK_REF };
};

const refKoX = () => lerp(talentAt(S_KO + 8).st.x, youAt(S_KO + 8).st.x, 0.5) + 10;
// ---------------------------------------------------------------- the gold belt after the KO: flies off, lands, the
// referee carries it (far hand), YOU takes it and holds it over his head. Returns world points of its two ends + plate.
const BELT_FLY = 18;
export const beltRest = (): V => { const w = jw(talentKOAt(S_KO + 4), "hip"); return [w[0] - 150, FLOOR - 8]; };
const talentKOAt = (a: number): FS => { const k = talentKO(a); return { st: k.st, pose: k.pose, look: LOOK_TALENT }; };
export type BeltState = { a: V; b: V; spin: number; held: boolean } | null;
export const beltAt = (a: number): BeltState => {
  if (a < S_KO + 4) return null;
  const w0 = jw(talentKOAt(S_KO + 4), "hip"), rest = beltRest();
  const u = a - (S_KO + 4);
  if (u < BELT_FLY) {
    const k = u / BELT_FLY, c: V = [lerp(w0[0], rest[0], k), lerp(w0[1], rest[1], k) - 260 * Math.sin(Math.PI * k)];
    const ang = k * 600, r = 60;
    return { a: [c[0] - Math.cos((ang * Math.PI) / 180) * r, c[1] - Math.sin((ang * Math.PI) / 180) * r * 0.5], b: [c[0] + Math.cos((ang * Math.PI) / 180) * r, c[1] + Math.sin((ang * Math.PI) / 180) * r * 0.5], spin: ang, held: false };
  }
  if (a < G(704)) return { a: [rest[0] - 70, rest[1]], b: [rest[0] + 70, rest[1] - 4], spin: 0, held: false };
  const rf = refAt(a), hand = jw(rf, "wF");
  if (a < G(746)) {
    const k = clamp((a - G(704)) / 4);
    const A: V = [lerp(rest[0] - 70, hand[0] - 8, k), lerp(rest[1], hand[1], k)], Bp: V = [lerp(rest[0] + 70, hand[0] + 8, k), lerp(rest[1] - 4, hand[1] + 6, k)];
    return { a: A, b: Bp, spin: 0, held: true };
  }
  const yf = youAt(a), hN = jw(yf, "wN"), hF = jw(yf, "wF"), k = clamp((a - G(746)) / 6);
  return { a: [lerp(hand[0] - 8, hN[0], k), lerp(hand[1], hN[1], k)], b: [lerp(hand[0] + 8, hF[0], k), lerp(hand[1] + 6, hF[1], k)], spin: 0, held: true };
};
// ---------------------------------------------------------------- hits (for impact FX + sweat): action time, world point, direction, colour
export type HitFx = { a: number; at: V; dir: number; col: "red" | "white" | "gold"; size: number; sweat: number };
export const HITS: HitFx[] = [
  { a: C0 - 1.2, at: TGT.ush, dir: 1, col: "red", size: 1.2, sweat: 1.3 }, // already bursting on frame 0 (sweat in the air)
  { a: T_JAB, at: TGT.jab, dir: 1, col: "white", size: 0.6, sweat: 0.2 },
  { a: T_GYK, at: TGT.gyk, dir: 1, col: "red", size: 0.9, sweat: 0.7 },
  { a: T_MAW, at: TGT.maw, dir: 1, col: "red", size: 1.0, sweat: 0.8 },
  { a: T_SWP, at: TGT.swp, dir: 1, col: "white", size: 0.5, sweat: 0 },
  { a: T_FLY, at: TGT.fly, dir: 1, col: "red", size: 1.4, sweat: 1.4 },
  { a: S_BLK, at: [0, 0], dir: -1, col: "white", size: 0.7, sweat: 0.2 },
  { a: S_C1, at: [0, 0], dir: -1, col: "white", size: 0.9, sweat: 0.7 },
  { a: S_C2, at: [0, 0], dir: -1, col: "white", size: 1.0, sweat: 0.8 },
  { a: S_KO, at: [0, 0], dir: -1, col: "gold", size: 1.8, sweat: 1.6 },
];
// fill the present-day contact points (they depend on the states above)
(() => {
  HITS[6].at = jw(youPre2(S_BLK), "wN");
  const tf1 = talentPre2(S_C1), tf2 = talentPre2(S_C2), tf3 = talentPre2(S_KO);
  HITS[7].at = jw(tf1, "head");
  HITS[8].at = torsoPt(tf2, 0.74, 26);
  HITS[9].at = jw(tf3, "head");
})();
export const KEY_A = { C0, T_FLY, S_KO, S_BLK, S_C1, S_C2, KO_T, YOU_X2, T_X2_SHOW, Y_GET };
