// THEY CALLED IT LUCK — THEM: the 3 archers on the opposite ledge (ARCHER_LEDGE), facing the wall (-x). Pure functions of t.
// v4: 30 arrows. Every normal arrow 1..29 is shot by one archer at the world's releaseF(i) (= landF(i) - flightOf(i)). Each shot
// is a full, unhurried cycle: follow-through of the last shot -> idle (bow low) -> reach to the quiver -> (fire arrows: dip the
// head in his torch) -> nock -> DRAW (~13 f: bow arm rises to the aim, string hand to the jaw) -> aim hold (3 f) -> release.
// The big one laughs + points at YOU in LOSER. (10-50) and GIVE UP! (130-172) and shoots none in those windows.
// Finale (big): 404 drops his bow and swings the giant bow off his back; 417-428 pulls the final arrow from the quiver; 428-431
// turns to his torch; 432-446 lights the head in it (lit 436-442); 446-449 turns back; 448-452 nocks; 452-464 full trembling draw;
// 464-466 hold; 466 release (FINAL_REL). 482-520 stunned; 594-634 turned to the others (HE WAS JUST LUCKY.); then stares at the
// summit. No reload shot. t >= 700: the pose is HELD at 699.9 (loop = camera whip).
//
// Poses are built in WORLD space and solved with the rig of you.ts (fromWorld / jointsOf). Bows, the arrow in hand, quivers and
// torches are geometry the figs draw (ThemFig); the FINAL arrow in his hands is drawn by the world from nock().
import { D2R, V, clamp, ease, lerp, lerpV, noise1 } from "../../kit/core";
import { BONE, HIP_H } from "../../kit/hero";
import { ARCHERS, ARCHER_LEDGE, ARROW_LEN, B, DROP, FINAL, N_ARROWS, S, arrowY, flightOf, isFire } from "./tl";
import { arrowLen, landF, releaseF } from "./world";
import { FigState, JW, WPose, fromWorld, jointsOf, youHead } from "./you";

export const THEM_S = [S * 1.15, S * 0.9, S * 0.9] as const; // the big one is a head taller than the other two
const LY = ARCHER_LEDGE.y;
/** the final arrow's length (as the world draws it) and its release */
export const FINAL_LEN = arrowLen(FINAL);
export const FINAL_REL = landF(FINAL) - flightOf(FINAL); // 466
/** @deprecated v3 name */
export const NEVER_LEN = FINAL_LEN;
export const NEVER_REL = FINAL_REL;
export const LAUGHS: [number, number][] = [[B.loser[0], B.loser[1]], [B.giveUp[0], B.giveUp[1]]];
/** torch stands just behind each archer: base on the ledge, flame point */
export const TORCHES = ARCHERS.map((a) => ({ base: [a.x + 78, LY] as V, flame: [a.x + 78, LY - 214] as V }));
const loopT = (t: number) => (t >= 700 ? 699.9 : t);

// ================================================================ the shot list
export type Shot = { i: number; who: 0 | 1 | 2; rel: number; fire: boolean };
const BIG_BLOCK: [number, number][] = LAUGHS.map(([a, b]) => [a - 4, b + 28]);
const BIG_LAST_MAX = 392;
export const SHOTS: Shot[] = (() => {
  const out: Shot[] = [{ i: 1, who: 0, rel: releaseF(1), fire: isFire(1) }];
  const last = [releaseF(1), -99, -99];
  for (let i = 2; i < N_ARROWS; i++) {
    const rel = releaseF(i), fire = isFire(i);
    let best = -1, bs = -1e9;
    for (let w = 0; w < 3; w++) {
      const gap = rel - last[w], need = fire ? 36 : 28;
      let sc = gap >= need ? 1000 + gap : gap;
      if (w === 0 && (BIG_BLOCK.some(([a, b]) => rel >= a && rel <= b) || rel > BIG_LAST_MAX)) sc -= 5000;
      if (w === 0 && i === 2) sc -= 5000;
      if (sc > bs) { bs = sc; best = w; }
    }
    out.push({ i, who: best as 0 | 1 | 2, rel, fire });
    last[best] = rel;
  }
  return out;
})();
export const shotOf = (i: number) => SHOTS[i - 1];
/** the shooter (0 = big, 1 = a, 2 = b) and release frame of arrow i */
export const shooterOf = (i: number) => (i >= FINAL ? 0 : SHOTS[i - 1].who);
export const releaseOf = (i: number) => (i >= FINAL ? FINAL_REL : SHOTS[i - 1].rel);
const BY: Shot[][] = [0, 1, 2].map((w) => SHOTS.filter((s) => s.who === w));
/** the minimum gap between two shots of one archer (for the report) */
export const MIN_GAP = Math.min(...BY.map((l) => Math.min(...l.slice(1).map((s, k) => s.rel - l[k].rel))));

// ================================================================ cycle timing
const CYC = { ft: 5, qd: 7, fd: 9, nd: 5, dd: 13, hd: 3 };
type Phases = { P: number; R: number; f1: number; q0: number; q1: number; dp1: number; n1: number; d0: number; d1: number };
const phasesOf = (P: number, R: number, fire: boolean): Phases => {
  const G = R - P;
  let { ft, qd, fd, nd, dd, hd } = CYC;
  if (!fire) fd = 0;
  const want = ft + qd + fd + nd + dd + hd + 2;
  if (want > G) { const k = G / want; ft *= k; qd *= k; fd *= k; nd *= k; dd *= k; hd *= k; }
  const d1 = R - hd, d0 = d1 - dd, n1 = d0, dp1 = n1 - nd, q1 = dp1 - fd, q0 = q1 - qd;
  return { P, R, f1: P + ft, q0, q1, dp1, n1, d0, d1 };
};
/** the torches: lit a little before the first fire dip (all three), the small ones go out after the fire volley; big's burns on */
const FIRST_DIP = (() => {
  let m = 1e9;
  for (const w of [0, 1, 2]) { const L = BY[w]; for (let k = 0; k < L.length; k++) if (L[k].fire) { m = Math.min(m, phasesOf(k > 0 ? L[k - 1].rel : -60, L[k].rel, true).q1); break; } }
  return m;
})();
export const TORCH_ON = Math.round(Math.min(B.torches, FIRST_DIP - 8));
export const TORCH_LIT: [number, number] = [TORCH_ON, 302];
export const torchLit = (w: number, t0: number) => {
  const t = loopT(t0), end = w === 0 ? 1e9 : TORCH_LIT[1];
  return t >= TORCH_ON && t < end ? Math.min(1, (t - TORCH_ON) / 5, (end - t) / 6) : 0;
};

// ================================================================ body geometry helpers (world)
const sw = (w: number) => THEM_S[w];
const armOf = (w: number) => (BONE.uArm + BONE.fArm) * sw(w);
const shOf = (hip: V, lean: number, s: number, face: number): V => [hip[0] + face * Math.sin(lean * D2R) * BONE.torso * s, hip[1] - Math.cos(lean * D2R) * BONE.torso * s];
const norm = (v: V): V => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };
const rotV = (v: V, a: number): V => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
const tremble = (t: number, amp: number, seed = 0) => amp * (noise1(t * 1.6, seed) * 0.7 + Math.sin(t * 2.7 + seed) * 0.3);
/** the aim of a shot: shoulder -> target, lifted a little for the arc */
const aimDir = (sh: V, tgt: V, lift = 7): V => { const d = norm([tgt[0] - sh[0], tgt[1] - sh[1]]); return rotV(d, (d[0] < 0 ? 1 : -1) * lift * D2R); };
/** how far the torso bends to aim down (deg) */
const leanFor = (a: V) => clamp(Math.atan2(a[1], Math.abs(a[0])) / D2R * 0.34, -6, 26);

// ================================================================ archer state
/** a bow: grip point, dir = the way an arrow on it would fly, k = draw 0..1; slung = on his back; size = half height */
export type Bow = { grip: V; dir: V; k: number; giant: boolean; held: boolean; twang?: number; slung?: boolean; size?: number };
export type Nocked = { tail: V; head: V; fire: boolean; lit: number; giant?: boolean };
export type Archer = {
  id: "big" | "a" | "b"; w: 0 | 1 | 2; st: FigState; j: JW;
  bows: Bow[]; nocked: Nocked | null; quiver: number; quiverMax: number; laugh: number;
};
/** the arrow in the string hand: "nock" = on the string (points at the bow), else carried along `dir`, held at `grab` (0 tail..1 head) */
type InHand = { mode: "nock" | "carry"; dir?: V; grab: number; fire: boolean; lit: number; final?: boolean };
type Arm = { bow: V; str: V; bdir: V; k: number; arrow: InHand | null; lean: number; head: number; hipDy: number; elbowUp?: boolean };

const ROOT = (w: number): V => [ARCHERS[w].x, LY];
const hipBase = (w: number): V => [ROOT(w)[0] + 4, LY - HIP_H * sw(w) + 6];
const STANCE = (w: number): [V, V] => { const s = sw(w); return [[ROOT(w)[0] - 40 * s, LY - 9 * s], [ROOT(w)[0] + 38 * s, LY - 9 * s]]; };
/** the target of shot i (its embed point) */
const tgtOf = (i: number): V => [0, arrowY(i)];

const restArm = (w: number, lean = 6): Arm => {
  const s = sw(w), sh = shOf(hipBase(w), lean, s, -1);
  return { bow: [sh[0] - 52 * s, sh[1] + 118 * s], str: [sh[0] + 16 * s, sh[1] + 140 * s], bdir: norm([-1, 0.55]), k: 0, arrow: null, lean, head: 4, hipDy: 0 };
};

/** arms of archer w for one shot cycle; t between the previous release P and this release R */
const cycleArms = (w: number, t: number, P: number, R: Shot | null, prev: Shot | null): Arm => {
  const s = sw(w), hip = hipBase(w), A = armOf(w), face = -1;
  const aimFor = (sh: Shot | null): V => (sh ? aimDir(shOf(hip, 12, s, face), tgtOf(sh.i)) : norm([-1, 0.5]));
  const aR = aimFor(R), aP = aimFor(prev);
  const lR = leanFor(aR), lP = leanFor(aP);
  const shR = shOf(hip, lR, s, face), shP = shOf(hip, lP, s, face);
  const anchor = (sh: V, a: V): V => [sh[0] + a[0] * 14 * s + 4 * s, sh[1] - 30 * s + a[1] * 10 * s];
  const drawn = (sh: V, a: V) => ({ bow: [sh[0] + a[0] * A * 0.97, sh[1] + a[1] * A * 0.97] as V, str: anchor(sh, a) });
  const ready = (sh: V): { bow: V; str: V; bdir: V } => {
    const bdir = norm([-1, 0.75]), bow: V = [sh[0] - 66 * s, sh[1] + 100 * s];
    return { bow, str: [bow[0] + 22 * s, bow[1] - 16 * s], bdir };
  };
  const quiv = (sh: V): V => [sh[0] + 24 * s, sh[1] - 50 * s];
  const ph = phasesOf(P, R ? R.rel : 1e9, !!R?.fire);
  const fire = !!R?.fire;
  const rest = restArm(w, 6);
  // release + follow-through: the string hand flies back past the ear, the bow arm holds out, then both settle to rest
  if (prev && t < ph.f1) {
    const dP = drawn(shP, aP), flown: V = [dP.str[0] + 40 * s - aP[0] * 24 * s, dP.str[1] - 14 * s];
    const u = ease.out(clamp((t - P) / 2)), hold = ease.inOut(clamp((t - P - 2) / Math.max(1, ph.f1 - P - 2)));
    const bowF: V = [dP.bow[0] + 6 * s * u, dP.bow[1] - 10 * s * u];
    return { bow: lerpV(bowF, rest.bow, hold * 0.6), str: lerpV(lerpV(dP.str, flown, u), rest.str, hold * 0.5), bdir: norm(lerpV(aP, rest.bdir, hold * 0.6)), k: 0, arrow: null, lean: lerp(lP, 6, hold), head: lerp(-6, 0, hold), hipDy: 0 };
  }
  const rd = ready(shR);
  // idle between shots: bow low, string hand at the side (blend in from the follow-through end)
  if (t < ph.q0) {
    if (!prev) return rest;
    const dP = drawn(shP, aP), flown: V = [dP.str[0] + 40 * s - aP[0] * 24 * s, dP.str[1] - 14 * s];
    const from: Arm = { bow: lerpV([dP.bow[0] + 6 * s, dP.bow[1] - 10 * s], rest.bow, 0.6), str: lerpV(flown, rest.str, 0.5), bdir: norm(lerpV(aP, rest.bdir, 0.6)), k: 0, arrow: null, lean: 6, head: 0, hipDy: 0 };
    return mixArm(from, rest, ease.inOut(clamp((t - ph.f1) / 6)));
  }
  const torch = TORCHES[w].flame;
  // reach over the shoulder to the quiver, the bow comes up to ready
  if (t < ph.q1) {
    const u = ease.inOut(clamp((t - ph.q0) / Math.max(1, ph.q1 - ph.q0)));
    const str = u < 0.6 ? lerpV(rest.str, quiv(shR), ease.inOut(u / 0.6)) : quiv(shR);
    const pull = clamp((u - 0.6) / 0.4);
    return { bow: lerpV(rest.bow, rd.bow, u), str: lerpV(str, [quiv(shR)[0] + 6 * s, quiv(shR)[1] + 30 * s], pull), bdir: norm(lerpV(rest.bdir, rd.bdir, u)), k: 0,
      arrow: u > 0.55 ? { mode: "carry", dir: norm([-0.25, -1]), grab: 0.15, fire: false, lit: 0 } : null, lean: lerp(6, 8, u), head: lerp(4, -2, u), hipDy: 0 };
  }
  // fire: the arrowhead dipped in the torch behind him (string hand low and back, head down into the flame)
  if (fire && t < ph.dp1) {
    const u = clamp((t - ph.q1) / Math.max(1, ph.dp1 - ph.q1)), e = ease.inOut(clamp(u * 2.2)), back = ease.inOut(clamp((u - 0.7) / 0.3));
    const dir = norm([torch[0] - shR[0], torch[1] - shR[1] + 60 * s]);
    const dipHand: V = [torch[0] - dir[0] * ARROW_LEN * 0.7, torch[1] - dir[1] * ARROW_LEN * 0.7];
    const str = lerpV(lerpV(quiv(shR), dipHand, e), rd.str, back);
    return { bow: rd.bow, str, bdir: rd.bdir, k: 0, arrow: { mode: "carry", dir: norm(lerpV(lerpV([-0.25, -1], dir, e), norm([rd.bow[0] - rd.str[0], rd.bow[1] - rd.str[1]]), back)), grab: 0.3 * (1 - back), fire: true, lit: clamp((u - 0.35) * 4) }, lean: lerp(8, 2, e), head: lerp(-2, 16, e) * (1 - back), hipDy: 4 * e * (1 - back) };
  }
  // nock onto the string at the bow
  if (t < ph.n1) {
    const u = ease.inOut(clamp((t - (fire ? ph.dp1 : ph.q1)) / Math.max(1, ph.n1 - (fire ? ph.dp1 : ph.q1))));
    const from = fire ? rd.str : [quiv(shR)[0] + 6 * s, quiv(shR)[1] + 30 * s] as V;
    return { bow: rd.bow, str: lerpV(from, rd.str, u), bdir: rd.bdir, k: 0, arrow: u > 0.7 ? { mode: "nock", grab: 0, fire, lit: fire ? 1 : 0 } : { mode: "carry", dir: norm(lerpV(fire ? norm([rd.bow[0] - rd.str[0], rd.bow[1] - rd.str[1]]) : [-0.25, -1], norm([rd.bow[0] - rd.str[0], rd.bow[1] - rd.str[1]]), u)), grab: 0.15 * (1 - u), fire, lit: fire ? 1 : 0 }, lean: 8, head: 2, hipDy: 0 };
  }
  // draw: the bow arm rises to the aim (first 60 %), the string hand pulls back to the jaw; then the aim hold (a hair of shake)
  const dR = drawn(shR, aR);
  const u = ease.inOut(clamp((t - ph.d0 - (ph.d1 - ph.d0) * 0.12) / Math.max(1, (ph.d1 - ph.d0) * 0.88)));
  const ub = ease.out(clamp((t - ph.d0) / Math.max(1, (ph.d1 - ph.d0) * 0.6)));
  const hold = t >= ph.d1 ? 1 : 0, tr = hold * 0.8 + u * 0.4;
  const bow: V = [lerp(rd.bow[0], dR.bow[0], ub) + tremble(t, tr, w), lerp(rd.bow[1], dR.bow[1], ub) + tremble(t, tr, w + 3)];
  const str = lerpV(lerpV(rd.str, [bow[0] + 24 * s, bow[1] - 6 * s], 1 - ub), dR.str, u);
  return { bow, str, bdir: norm(lerpV(rd.bdir, aR, ub)), k: u, arrow: { mode: "nock", grab: 0, fire, lit: fire ? 1 : 0 }, lean: lerp(8, lR, ub), head: lerp(0, -6, u), hipDy: 0, elbowUp: true };
};

/** laugh + point at YOU (big): bow down at his side, free hand pointing, shoulders bouncing, head thrown back */
const laughArms = (w: number, t: number): Arm => {
  const s = sw(w), hip = hipBase(w), A = armOf(w);
  const b = Math.abs(Math.sin(t * 0.55));
  const lean = -14 + 7 * Math.sin(t * 1.1);
  const sh = shOf([hip[0], hip[1] - 5 * b], lean, s, -1);
  const yh = youHead(clamp(t, 0, 699));
  const p0 = norm([yh[0] - sh[0], yh[1] - sh[1]]), pa = Math.min(Math.atan2(p0[1], -p0[0]), 38 * D2R);
  const pd: V = [-Math.cos(pa), Math.sin(pa)]; // pointing down at him, the arm never just hanging
  return { bow: [sh[0] - 18 * s, sh[1] + 128 * s], str: [sh[0] + pd[0] * A * 0.97, sh[1] + pd[1] * A * 0.97 + 6 * s * b], bdir: norm([-1, 0.05]), k: 0, arrow: null, lean, head: -30 + 22 * b, hipDy: -9 * b };
};

const mixArm = (a: Arm, b: Arm, k: number): Arm => {
  if (k <= 0) return a; if (k >= 1) return b;
  return { bow: lerpV(a.bow, b.bow, k), str: lerpV(a.str, b.str, k), bdir: norm(lerpV(a.bdir, b.bdir, k)), k: lerp(a.k, b.k, k), arrow: k < 0.5 ? a.arrow : b.arrow, lean: lerp(a.lean, b.lean, k), head: lerp(a.head, b.head, k), hipDy: lerp(a.hipDy, b.hipDy, k), elbowUp: k < 0.5 ? a.elbowUp : b.elbowUp };
};

const cycleAt = (w: number, t: number) => {
  const L = BY[w];
  let pi = -1; for (let k = 0; k < L.length; k++) if (L[k].rel <= t) pi = k; else break;
  const prev = pi >= 0 ? L[pi] : null, next = pi + 1 < L.length ? L[pi + 1] : null;
  const P = prev ? prev.rel : -60;
  return { prev, next, P, ph: phasesOf(P, next ? next.rel : 1e9, !!next?.fire) };
};
/** the big one's laugh weight at t (0..1): inside a LAUGHS window, only while idle between shots */
export const laughAt = (t0: number) => {
  const t = loopT(t0);
  if (t < -20) return 0;
  const { ph } = cycleAt(0, t);
  let m = 0;
  for (const [l0, l1] of LAUGHS) {
    const s0 = Math.max(l0, ph.f1 + 1), s1 = Math.min(l1, ph.q0 - 1);
    if (s1 - s0 >= 8) m = Math.max(m, ease.inOut(clamp((t - s0) / 5)) * (1 - ease.inOut(clamp((t - s1 + 5) / 5))));
  }
  return m;
};
/** normal shooting for archer w at t (with the big one's laughs in the idle gaps) */
const shootingArms = (w: number, t: number): Arm => {
  const { prev, next, P } = cycleAt(w, t);
  let a = cycleArms(w, t, P, next, prev);
  if (w === 0) { const k = laughAt(t); if (k > 0) a = mixArm(a, laughArms(w, t), k); }
  return a;
};

// ---------------------------------------------------------------- the big one's finale
const BIG_LAST = BY[0][BY[0].length - 1].rel;
const BIG_SMALL_DROP = Math.max(BIG_LAST + 10, 404), GIANT_PICK: [number, number] = [BIG_SMALL_DROP + 2, BIG_SMALL_DROP + 9];
const F_QUIVER: [number, number] = [417, 428], F_TURN1: [number, number] = [428, 431], F_LIGHT: [number, number] = [B.lightFinal[0], B.lightFinal[1] - 2];
const F_TURN2: [number, number] = [446, 449], F_NOCK: [number, number] = [448, 452], F_DRAW: [number, number] = [452, 464];
const SMALL_ON_GROUND: V = [ARCHERS[0].x - 64, LY - 5];
const GIANT_SIZE = clamp(FINAL_LEN * 0.45, 140, 300);
const FINAL_AIM = (() => { const s = sw(0); return aimDir(shOf(hipBase(0), 10, s, -1), tgtOf(FINAL), 5); })();
/** the final arrow's flame 0..1 */
export const finalLit = (t0: number) => { const t = loopT(t0); return t < FINAL_REL + 20 ? ease.inOut(clamp((t - 436) / 6)) : 1; };
type BigState = { arm: Arm; hip: V; flip: boolean; bows: Bow[]; legs?: [V, V] };
const bigFinale = (t: number): BigState | null => {
  if (t < BIG_SMALL_DROP - 3) return null;
  const s = sw(0), A = armOf(0), hip0 = hipBase(0);
  const giantHeld = (grip: V, dir: V, k = 0, twang = 0): Bow => ({ grip, dir, k, giant: true, held: true, twang, size: GIANT_SIZE });
  const lying = (p: V, giant: boolean): Bow => ({ grip: p, dir: [0, -1], k: 0, giant, held: false, size: giant ? GIANT_SIZE : undefined });
  const falling = (from: Bow, to: V, u: number): Bow => { const e = ease.in(clamp(u)); return { grip: lerpV(from.grip, to, e), dir: norm(lerpV(from.dir, [0, -1], e)), k: 0, giant: from.giant, held: false }; };
  const sh = (lean: number, dy = 0, face = -1) => shOf([hip0[0], hip0[1] + dy], lean, s, face);
  const fArrow = (mode: "nock" | "carry", dir?: V, grab = 0): InHand => ({ mode, dir, grab, fire: true, lit: finalLit(t), final: true });
  // ---- the small bow drops; he reaches over his shoulder and swings the giant bow off his back, over his head, to the front
  if (t < F_QUIVER[0]) {
    const a0 = shootingArms(0, BIG_SMALL_DROP - 3);
    const u = ease.inOut(clamp((t - BIG_SMALL_DROP) / 4));
    const shB = sh(lerp(4, -6, u));
    const overShoulder: V = [shB[0] + 18 * s, shB[1] - 56 * s], overhead: V = [shB[0] - 34 * s, shB[1] - 96 * s], front: V = [shB[0] - 60 * s, shB[1] + 100 * s];
    const k1 = ease.inOut(clamp((t - GIANT_PICK[0] + 1) / 3)), k2 = ease.inOut(clamp((t - GIANT_PICK[0] - 2) / 3)), k3 = ease.inOut(clamp((t - GIANT_PICK[0] - 4) / 3));
    const bowHand = t < GIANT_PICK[0] - 1 ? lerpV(a0.bow, [shB[0] - 30 * s, shB[1] + 110 * s], u) : lerpV(lerpV(lerpV([shB[0] - 30 * s, shB[1] + 110 * s], overShoulder, k1), overhead, k2), front, k3);
    const giant: Bow = t < GIANT_PICK[0] + 2 ? { grip: [0, 0], dir: [1, 0], k: 0, giant: true, held: false, slung: true, size: GIANT_SIZE } : giantHeld(bowHand, norm(lerpV([-0.2, -1], [-1, 0.6], k3)));
    const smallBow: Bow = t < BIG_SMALL_DROP ? { grip: a0.bow, dir: a0.bdir, k: 0, giant: false, held: true } : falling({ grip: a0.bow, dir: a0.bdir, k: 0, giant: false, held: false }, SMALL_ON_GROUND, (t - BIG_SMALL_DROP) / 5);
    const arm: Arm = { ...a0, bow: t < BIG_SMALL_DROP ? a0.bow : bowHand, str: lerpV(a0.str, [shB[0] + 24 * s, shB[1] + 120 * s], u), k: 0, arrow: null, lean: lerp(4, -6, u), head: -8 * k2, hipDy: 0 };
    return { arm, hip: hip0, flip: true, bows: [smallBow, giant] };
  }
  const front0: V = [sh(-6)[0] - 60 * s, sh(-6)[1] + 100 * s];
  // ---- 417-428: the final arrow out of the quiver (string hand over the shoulder, pulls it up and out)
  if (t < F_TURN1[0]) {
    const lean = lerp(-6, 4, ease.inOut(clamp((t - F_QUIVER[0]) / 6))), shQ = sh(lean);
    const quiv: V = [shQ[0] + 28 * s, shQ[1] - 60 * s], out: V = [shQ[0] + 20 * s, shQ[1] - 150 * s];
    const u1 = ease.inOut(clamp((t - F_QUIVER[0]) / 5)), u2 = ease.inOut(clamp((t - F_QUIVER[0] - 5) / 6));
    const str = lerpV(lerpV([shQ[0] + 24 * s, shQ[1] + 120 * s], quiv, u1), out, u2);
    const arm: Arm = { bow: lerpV(front0, [shQ[0] - 40 * s, shQ[1] + 120 * s], u1), str, bdir: norm([-1, 0.6]), k: 0, arrow: t >= F_QUIVER[0] + 4 ? fArrow("carry", norm([0.1, -1]), lerp(0.05, 0.4, u2)) : null, lean, head: lerp(-4, -14, u2), hipDy: 0 };
    return { arm, hip: hip0, flip: true, bows: [lying(SMALL_ON_GROUND, false), giantHeld(arm.bow, arm.bdir)] };
  }
  // ---- 428-449: turns to his torch, holds the head in the flame (lit 436-442), turns back
  if (t < F_TURN2[1] - 0.5 && t < F_NOCK[0] + 1) {
    const torch = TORCHES[0].flame;
    const flipNow = t >= F_TURN1[0] + 1.5 && t < F_TURN2[0] + 1.5; // facing +x (the torch)
    const turn = ease.inOut(clamp((t - F_TURN1[0]) / 3)) * (1 - ease.inOut(clamp((t - F_TURN2[0]) / 3)));
    const face = lerp(-1, 1, turn); // continuous facing for the offsets (the rig flips at mid-turn)
    const dip = ease.inOut(clamp((t - F_LIGHT[0]) / 4)) * (1 - ease.inOut(clamp((t - F_LIGHT[1] + 2) / 4)));
    const lean = lerp(4, 18, dip), shL = sh(lean, 10 * dip, face);
    const dirD = norm([torch[0] - shL[0], torch[1] - shL[1]]);
    const handD: V = [torch[0] - dirD[0] * FINAL_LEN * 0.42, torch[1] - dirD[1] * FINAL_LEN * 0.42];
    const up: V = [shL[0] + face * 30 * s, shL[1] - 130 * s];
    const str = lerpV(up, handD, dip);
    const dir = norm(lerpV([0.1 * face, -1], dirD, dip));
    const bowSide: V = [shL[0] - face * 40 * s, shL[1] + 120 * s];
    const flick = (t >= 438 && t < 446) ? 2 * Math.sin((t - 438) * 1.3) * (1 - (t - 438) / 8) : 0; // the flame catches
    const arm: Arm = { bow: bowSide, str: [str[0], str[1] + flick], bdir: norm([-face, 0.6]), k: 0, arrow: fArrow("carry", dir, 0.58 * dip + 0.4 * (1 - dip)), lean, head: lerp(-10, 22, dip) - 6 * (1 - turn), hipDy: 10 * dip };
    return { arm, hip: [hip0[0], hip0[1] + 10 * dip], flip: !flipNow, bows: [lying(SMALL_ON_GROUND, false), giantHeld(bowSide, arm.bdir)] };
  }
  // ---- 448-466: nock, the long trembling draw at YOU's head, release at FINAL_REL
  if (t < FINAL_REL + 14) {
    const a = FINAL_AIM, lean = 9, shN = sh(lean);
    const bowFull: V = [shN[0] + a[0] * A * 0.98, shN[1] + a[1] * A * 0.98];
    const anchor: V = [shN[0] + a[0] * 14 * s + 4 * s, shN[1] - 30 * s + a[1] * 10 * s];
    const ready: V = [shN[0] - 60 * s, shN[1] + 100 * s];
    const raise = ease.inOut(clamp((t - F_NOCK[0]) / 7));
    const draw = ease.inOut(clamp((t - F_DRAW[0]) / (F_DRAW[1] - F_DRAW[0])));
    const tr = t < FINAL_REL ? 0.5 + 3.4 * draw : 0;
    let bow = lerpV(ready, bowFull, raise), str: V;
    const onString: V = [bow[0] + 26 * s, bow[1] - 4 * s];
    if (t < F_DRAW[0]) str = lerpV([shN[0] + 30 * s, shN[1] - 130 * s], onString, ease.inOut(clamp((t - F_NOCK[0] + 1) / 4)));
    else str = lerpV(onString, anchor, draw);
    let twang = 0;
    if (t >= FINAL_REL) {
      const u = ease.out(clamp((t - FINAL_REL) / 3));
      str = lerpV(anchor, [anchor[0] + 50 * s, anchor[1] - 16 * s], u);
      bow = [bowFull[0] + 10 * s * u, bowFull[1] - 22 * s * u];
      twang = Math.exp(-(t - FINAL_REL) / 4);
    }
    bow = [bow[0] + tremble(t, tr, 1), bow[1] + tremble(t, tr, 2)];
    str = [str[0] + tremble(t, tr * 0.8, 3), str[1] + tremble(t, tr * 0.8, 4)];
    const k = t < F_DRAW[0] ? 0 : t < FINAL_REL ? draw : 0;
    const bdir = norm(lerpV([-1, 0.6], a, raise));
    const onS = t >= F_NOCK[0] + 3;
    const arrow: InHand | null = t < FINAL_REL ? (onS ? fArrow("nock") : fArrow("carry", norm(lerpV([0.1, -1], a, clamp((t - F_NOCK[0]) / 3))), 0.4 * (1 - clamp((t - F_NOCK[0]) / 3)))) : null;
    const arm: Arm = { bow, str, bdir, k, arrow, lean: lean + tremble(t, tr * 0.4, 5), head: -4 - 4 * draw, hipDy: 4 * draw, elbowUp: true };
    return { arm, hip: [hip0[0] + 6 * draw, hip0[1] + 4 * draw], flip: true, bows: [lying(SMALL_ON_GROUND, false), giantHeld(bow, bdir, k, twang)], legs: wide(0, Math.max(draw, t >= FINAL_REL ? 1 - clamp((t - FINAL_REL - 4) / 10) : 0)) };
  }
  // ---- 480-594 shock (the arrow MISSED him), stunned while he swings + lands + lifts the trophy: the bow sinks, stares
  const stun = (tt: number): Arm => {
    const shk = ease.out(clamp((tt - 484) / 8)) * (1 - ease.inOut(clamp((tt - 520) / 24)));
    const lean = -12 * shk + 3, shS = sh(lean);
    const low = ease.inOut(clamp((tt - 490) / 22));
    const bowUp: V = [shS[0] + FINAL_AIM[0] * A * 0.9, shS[1] + FINAL_AIM[1] * A * 0.9];
    const bowDown: V = [shS[0] - 92 * s, shS[1] + 140 * s];
    const strUp: V = [shS[0] + 46 * s, shS[1] - 24 * s];
    return { bow: lerpV(bowUp, bowDown, low), str: lerpV(strUp, [shS[0] + 12 * s, shS[1] + 138 * s], ease.inOut(clamp((tt - 488) / 16))), bdir: norm(lerpV(FINAL_AIM, [-1, 0.12], low)), k: 0, arrow: null, lean, head: lerp(-14, -22, ease.inOut(clamp((tt - 500) / 10))) + lerp(0, 16, ease.inOut(clamp((tt - 530) / 30))) + 3 * Math.sin(tt * 0.07), hipDy: 0 };
  };
  const giantStun = (a: Arm): Bow => giantHeld(a.bow, a.bdir);
  const J = B.justLucky;
  if (t < J[0]) {
    const a0 = stun(t);
    // blend from the release follow-through into the stun
    const rel = bigFinale(FINAL_REL + 13.9)!;
    const a = mixArm(rel.arm, a0, ease.inOut(clamp((t - FINAL_REL - 14) / 6)));
    return { arm: a, hip: hip0, flip: true, bows: [lying(SMALL_ON_GROUND, false), giantStun(a)] };
  }
  // ---- 594-634: turns to the others (faces +x): HE WAS JUST LUCKY. A dismissive flick back toward the summit. Turns back.
  const T0 = J[0], T1 = J[1];
  const flipNow = t >= T0 + 3 && t < T1 + 3;
  const turnK = ease.inOut(clamp((t - T0) / 6)) * (1 - ease.inOut(clamp((t - T1) / 6)));
  const base = stun(T0);
  const face = flipNow ? 1 : -1;
  const lean = lerp(base.lean, 2, turnK), head = lerp(base.head, -4, turnK) + (flipNow ? 3 * Math.sin((t - T0 - 3) * 0.5) * clamp((t - T0 - 5) / 4) * (1 - clamp((t - T1 + 6) / 4)) : 0);
  const shT = shOf(hip0, lean, s, face);
  const bowT: V = [shT[0] + face * 80 * s, shT[1] + 140 * s];
  const flick = ease.inOut(clamp((t - T0 - 12) / 5)) * (1 - ease.inOut(clamp((t - T0 - 26) / 8)));
  const chest: V = [shT[0] + face * 40 * s, shT[1] + 70 * s], back: V = [shT[0] - face * 86 * s, shT[1] + 10 * s];
  const strT = lerpV(lerpV(base.str, chest, turnK), back, flick);
  const a: Arm = { bow: lerpV(base.bow, bowT, turnK), str: strT, bdir: base.bdir, k: 0, arrow: null, lean, head, hipDy: 0 };
  return { arm: a, hip: hip0, flip: !flipNow, bows: [lying(SMALL_ON_GROUND, false), giantHeld(a.bow, a.bdir)] };
};
/** the giant bow slung across his back (before he takes it off) */
const slungOn = (j: JW, s: number, face: number): Bow => {
  const up = norm([j.sh[0] - j.hip[0], j.sh[1] - j.hip[1]]), back = -face;
  const axis = rotV(up, back * 24 * D2R);
  let dir: V = [-axis[1], axis[0]]; if (dir[0] * back < 0) dir = [-dir[0], -dir[1]];
  const g: V = [j.hip[0] + (j.sh[0] - j.hip[0]) * 0.6 + back * 22 * s, j.hip[1] + (j.sh[1] - j.hip[1]) * 0.6];
  return { grip: g, dir, k: 0, giant: true, held: false, slung: true, size: GIANT_SIZE };
};
/** a wider, braced stance for the giant draw */
const wide = (w: number, k: number): [V, V] => { const [a, b] = STANCE(w), s = sw(w); return [[a[0] - 22 * s * k, a[1]], [b[0] + 20 * s * k, b[1]]]; };

/** the two small archers after their last shot: watch the final draw, flinch back at the miss, stunned, look to big */
const watchArms = (w: number, t: number, base: Arm): Arm => {
  const s = sw(w), hip = hipBase(w);
  const lean = 4 - 12 * ease.out(clamp((t - 484) / 8)) * (1 - ease.inOut(clamp((t - 520) / 25)));
  const shW = shOf(hip, lean, s, -1);
  const J = B.justLucky;
  const down: Arm = { bow: [shW[0] - 30 * s, shW[1] + 140 * s], str: [shW[0] + 10 * s, shW[1] + 138 * s], bdir: norm([-1, 0.12]), k: 0, arrow: null, lean, head: (t > J[0] + 2 && t < J[1] + 2 ? -2 : 6) + 2 * Math.sin(t * 0.06 + w), hipDy: 0 };
  return mixArm(base, down, ease.inOut(clamp((t - (lastRel(w) + 8)) / 10)));
};

const lastRel = (w: number) => BY[w][BY[w].length - 1].rel;
const QMAX = [BY[0].length + 1, BY[1].length, BY[2].length];

/** the 3 archers at t (world). t >= 700: held at 699.9 (the loop is a camera whip). */
export const themAt = (t0: number): Archer[] => {
  const t = loopT(t0);
  return [0, 1, 2].map((w) => {
    const s = sw(w);
    let arm: Arm, hip = hipBase(w), flip = true, bows: Bow[] = [], legs = STANCE(w);
    const fin = w === 0 ? bigFinale(t) : null;
    if (fin) { arm = fin.arm; hip = fin.hip; flip = fin.flip; bows = fin.bows; if (fin.legs) legs = fin.legs; }
    else {
      arm = shootingArms(w, t);
      if (w !== 0 && t > lastRel(w) + 6) arm = watchArms(w, t, arm);
      const twang = (() => { const L = BY[w]; for (let k = L.length - 1; k >= 0; k--) if (L[k].rel <= t) return Math.exp(-(t - L[k].rel) / 3); return 0; })();
      bows = [{ grip: arm.bow, dir: arm.bdir, k: arm.k, giant: false, held: true, twang }];
      if (w === 0) bows.push({ grip: [0, 0], dir: [1, 0], k: 0, giant: true, held: false, slung: true, size: GIANT_SIZE });
    }
    hip = [hip[0], hip[1] + (fin ? 0 : arm.hipDy)];
    const face = flip ? -1 : 1;
    const lean = arm.lean;
    const shp = shOf(hip, lean, s, face);
    // bow arm = near hand (hN), string hand = far hand (hF); the draw elbow up and back
    const eF: V = [shp[0] - face * 60 * s, shp[1] - 20 * s];
    const wp: WPose = { hip, lean, head: arm.head, hN: arm.bow, hF: arm.str, fN: legs[0], fF: legs[1], eF: arm.elbowUp ? eF : undefined };
    const st = fromWorld(wp, flip, s);
    const j = jointsOf(st);
    // the bow sits in the real (IK-solved) bow hand; the arrow in the real string hand
    bows = bows.map((b) => (b.held ? { ...b, grip: j.wN } : b.slung ? slungOn(j, s, face) : b));
    let nocked: Nocked | null = null;
    if (arm.arrow) {
      const ar = arm.arrow, held = bows.find((b) => b.held);
      const L0 = ar.final ? FINAL_LEN : ARROW_LEN;
      if (ar.mode === "nock" && held) {
        const dv: V = [held.grip[0] - j.wF[0], held.grip[1] - j.wF[1]], dl = Math.hypot(dv[0], dv[1]);
        const d = dl > 20 * s ? norm(dv) : norm(held.dir);
        const L = ar.final ? L0 : Math.max(L0, dl + 16 * s);
        nocked = { tail: j.wF, head: [j.wF[0] + d[0] * L, j.wF[1] + d[1] * L], fire: ar.fire, lit: ar.lit, giant: ar.final };
      } else {
        const d = norm(ar.dir ?? [0, -1]);
        const tail: V = [j.wF[0] - d[0] * L0 * ar.grab, j.wF[1] - d[1] * L0 * ar.grab];
        nocked = { tail, head: [tail[0] + d[0] * L0, tail[1] + d[1] * L0], fire: ar.fire, lit: ar.lit, giant: ar.final };
      }
    }
    // quiver: arrows left
    const shot = t < -60 ? 0 : BY[w].filter((q) => q.rel <= t).length + (w === 0 && t >= F_QUIVER[0] + 4 ? 1 : 0);
    const inHand = nocked && !nocked.giant ? 1 : 0;
    return { id: ARCHERS[w].id, w: w as 0 | 1 | 2, st, j, bows, nocked, quiver: Math.max(0, QMAX[w] - shot - inHand), quiverMax: QMAX[w], laugh: w === 0 ? laughAt(t) : 0 };
  });
};

// ================================================================ for the world
/** where arrow i leaves the bow at its release (the arrowhead on the bow) */
const BOWPT: V[] = (() => {
  const out: V[] = [];
  for (let i = 1; i <= N_ARROWS; i++) {
    const rel = releaseOf(i), w = shooterOf(i);
    if (i >= FINAL) { const n = nock(rel - 0.01); out.push(n ? n.head : [ARCHERS[0].x - 40, LY - 160]); continue; }
    const a = themAt(rel - 0.01)[w];
    out.push(a.nocked ? a.nocked.head : a.bows[0].grip);
  }
  return out;
})();
export function bowPoint(i: number): V { return BOWPT[Math.max(1, Math.min(N_ARROWS, i)) - 1]; }
/** the FINAL arrow while it is in the big one's hands (~421..466: out of the quiver, lit at the torch 432-446, nocked + drawn
 *  448-466). head = head/shaft joint, ang = head -> nock (radians, SVG), lit = its flame 0..1. null otherwise. */
export function nock(t0: number): { head: V; ang: number; lit: number } | null {
  const t = loopT(t0);
  if (t < F_QUIVER[0] || t >= FINAL_REL) return null;
  const n = themAt(t)[0].nocked;
  if (!n || !n.giant) return null;
  return { head: n.head, ang: Math.atan2(n.tail[1] - n.head[1], n.tail[0] - n.head[0]), lit: n.lit };
}

export type ThemEvent = { f: number; kind: string; who: string; arrow?: number };
export const THEM_EVENTS: ThemEvent[] = (() => {
  const ev: ThemEvent[] = [];
  for (const w of [0, 1, 2]) {
    const L = BY[w];
    for (let k = 0; k < L.length; k++) {
      const sh = L[k], who = ARCHERS[w].id, ph = phasesOf(k > 0 ? L[k - 1].rel : -60, sh.rel, sh.fire);
      if (sh.rel > 0) {
        ev.push({ f: Math.round(ph.q0), kind: "reach-quiver", who, arrow: sh.i });
        if (sh.fire) ev.push({ f: Math.round(ph.q1 + 3), kind: "dip-fire", who, arrow: sh.i });
        ev.push({ f: Math.round(ph.d0), kind: "draw", who, arrow: sh.i });
      }
      ev.push({ f: sh.rel, kind: sh.fire ? "release-fire" : "release", who, arrow: sh.i });
    }
  }
  for (const [a, b] of LAUGHS) {
    let s0 = -1, s1 = -1;
    for (let f = a; f <= b; f++) { const l = laughAt(f); if (l > 0.5 && s0 < 0) s0 = f; if (l > 0.5) s1 = f; }
    if (s0 >= 0) ev.push({ f: s0, kind: "laugh-start", who: "big" }, { f: s1, kind: "laugh-end", who: "big" });
  }
  ev.push({ f: TORCH_ON, kind: "torches-lit", who: "all" }, { f: TORCH_LIT[1], kind: "small-torches-out", who: "a+b" });
  ev.push({ f: BIG_SMALL_DROP, kind: "drop-bow", who: "big" }, { f: GIANT_PICK[0] + 2, kind: "lift-giant-bow", who: "big" },
    { f: F_QUIVER[0] + 4, kind: "final-arrow-from-quiver", who: "big" }, { f: F_TURN1[0], kind: "turn-to-torch", who: "big" },
    { f: 434, kind: "final-head-in-flame", who: "big" }, { f: 438, kind: "final-arrow-ignites", who: "big" }, { f: F_TURN2[0], kind: "turn-back", who: "big" },
    { f: F_NOCK[0] + 3, kind: "nock-final", who: "big" }, { f: F_DRAW[0], kind: "draw-final-start", who: "big" }, { f: F_DRAW[1], kind: "full-draw", who: "big" },
    { f: FINAL_REL, kind: "release-final", who: "big" }, { f: 485, kind: "flinch-back (all)", who: "all" },
    { f: B.justLucky[0], kind: "turn-to-others", who: "big" }, { f: B.justLucky[0] + 13, kind: "dismissive-flick", who: "big" }, { f: B.justLucky[1], kind: "turn-back", who: "big" });
  ev.sort((a, b) => a.f - b.f);
  return ev;
})();
void DROP;
