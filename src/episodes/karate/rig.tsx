// The karate fighters: a side-view neon skeleton (kit bone lengths, 2-bone IK) dressed in costumes drawn AROUND it:
// gi jacket with lapels + skirt, wide sleeves and trousers whose hems flap with the motion, a belt with a knot and two
// swinging tails, karate mitts, shin + instep pads. Looks: YOU (white glowing gi, black belt), TALENT (dark gi with a
// silver rim, RED mitts + pads, GOLD champion belt), YOU training (white tee, gi trousers, taped hands), TALENT casual
// (dark tee + shorts), the REFEREE (navy blazer, white shirt, bow tie, whistle). No faces ever: the head is a hollow
// glowing ring like the channel's Power / Weight films.
//
// LOCAL units: root = ground point under the hip, facing +x, y down. Hands are targets relative to their own shoulder,
// feet are targets relative to the root.
import React from "react";
import { D2R, V, clamp, ik2, lerp } from "../../kit/core";
import { BONE, HIP_H } from "../../kit/hero";
import { mix } from "./tl";

export const H = HIP_H, AR = BONE.uArm + BONE.fArm, LEG = BONE.thigh + BONE.shin;
/** head radius + ring, matched to the channel's Power / Weight / Lift figures: theirs is R 31.6 + a 9 ring (outer 36 =
 *  0.095 of a 381-unit STANDING figure). The fighters spend the film crouched in kamae (~352 high), so the same visual
 *  ratio, checked side by side at equal figure height (karate-head-compare.jpg), needs R 26 + a 6.5 ring. The old karate
 *  head was R 32.2 + a 14-unit black outline. */
export const HEAD_R = 26, HEAD_RING = 6.5; // outer 29.25 (v1: 39 incl. the black outline): side by side at equal figure height it matches Power
const SW = 21; // half shoulder width shown by the twist

export type KP = {
  hip: V; lean: number; head: number;
  hN: V; hF: V; fN: V; fF: V;
  /** elbow bend side per arm: +1 = elbow back/down (default), -1 = forward/up */
  eN?: number; eF?: number;
  /** knee bend side per leg: -1 = knee forward (default), +1 = backward */
  kN?: number; kF?: number;
  /** pointed foot 0..1 (0 = relaxed / flat on the ground, 1 = toes pointed along the shin) */
  tN?: number; tF?: number;
  /** shoulder twist -1..1: + = far (rear) shoulder driven forward (reverse punch), - = near (lead) shoulder forward */
  tw?: number;
  /** draw a leg in front of the jacket: 1 = far leg (rear-leg kick), 2 = near leg */
  top?: number;
};
const dv = (v: number | undefined, d: number) => (v === undefined ? d : v);
export const mixK = (a: KP, b: KP, t: number): KP => ({
  hip: [lerp(a.hip[0], b.hip[0], t), lerp(a.hip[1], b.hip[1], t)], lean: lerp(a.lean, b.lean, t), head: lerp(a.head, b.head, t),
  hN: [lerp(a.hN[0], b.hN[0], t), lerp(a.hN[1], b.hN[1], t)], hF: [lerp(a.hF[0], b.hF[0], t), lerp(a.hF[1], b.hF[1], t)],
  fN: [lerp(a.fN[0], b.fN[0], t), lerp(a.fN[1], b.fN[1], t)], fF: [lerp(a.fF[0], b.fF[0], t), lerp(a.fF[1], b.fF[1], t)],
  eN: t < 0.5 ? a.eN : b.eN, eF: t < 0.5 ? a.eF : b.eF, kN: t < 0.5 ? a.kN : b.kN, kF: t < 0.5 ? a.kF : b.kF,
  tN: lerp(dv(a.tN, 0), dv(b.tN, 0), t), tF: lerp(dv(a.tF, 0), dv(b.tF, 0), t), tw: lerp(dv(a.tw, 0), dv(b.tw, 0), t),
  top: t < 0.5 ? a.top : b.top,
});
/** add offsets to a pose (all optional) */
export const addK = (p: KP, d: Partial<{ hip: V; lean: number; head: number; hN: V; hF: V; fN: V; fF: V; tw: number }>): KP => ({
  ...p,
  hip: d.hip ? [p.hip[0] + d.hip[0], p.hip[1] + d.hip[1]] : p.hip, lean: p.lean + (d.lean ?? 0), head: p.head + (d.head ?? 0),
  hN: d.hN ? [p.hN[0] + d.hN[0], p.hN[1] + d.hN[1]] : p.hN, hF: d.hF ? [p.hF[0] + d.hF[0], p.hF[1] + d.hF[1]] : p.hF,
  fN: d.fN ? [p.fN[0] + d.fN[0], p.fN[1] + d.fN[1]] : p.fN, fF: d.fF ? [p.fF[0] + d.fF[0], p.fF[1] + d.fF[1]] : p.fF,
  tw: dv(p.tw, 0) + (d.tw ?? 0),
});

export type KJ = {
  hip: V; sh: V; shN: V; shF: V; neck: V; head: V; n: V; u: V;
  eN: V; wN: V; eF: V; wF: V; kN: V; aN: V; kF: V; aF: V; toeN: V; toeF: V;
};
const rotUp = (o: V, len: number, deg: number): V => [o[0] + Math.sin(deg * D2R) * len, o[1] - Math.cos(deg * D2R) * len];
const norm = (v: V): V => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
const rotV = (v: V, deg: number): V => { const a = deg * D2R, c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
const FL = 26; // foot length
const footOf = (k: V, a: V, pointed: number): V => {
  const d = norm([a[0] - k[0], a[1] - k[1]]);
  const y = a[1];
  // near the ground: the toe rests on the floor (heel up when the ankle is lifted)
  const gy = Math.min(-0.01, y), gx = Math.sqrt(Math.max(0, FL * FL - gy * gy));
  const ground: V = y > -FL + 1 ? [gx, -y] : [0, -FL];
  const flex = rotV(d, -88), air = norm([lerp(flex[0], d[0], pointed), lerp(flex[1], d[1], pointed)]);
  const w = clamp((-y - 14) / 18);
  const dir = norm([lerp(ground[0] / FL, air[0], w), lerp(ground[1] / FL, air[1], w)]);
  return [a[0] + dir[0] * FL, a[1] + dir[1] * FL];
};
export const solveK = (p: KP): KJ => {
  const sh = rotUp(p.hip, BONE.torso, p.lean);
  const u: V = [Math.sin(p.lean * D2R), -Math.cos(p.lean * D2R)], n: V = [-u[1], u[0]];
  const tw = dv(p.tw, 0);
  const shN: V = [sh[0] - n[0] * tw * SW, sh[1] - n[1] * tw * SW], shF: V = [sh[0] + n[0] * tw * SW, sh[1] + n[1] * tw * SW];
  const neck = rotUp(sh, BONE.neck, p.lean + p.head * 0.4);
  const head = rotUp(neck, BONE.head * 0.92, p.lean + p.head);
  const aN = ik2(shN, [shN[0] + p.hN[0], shN[1] + p.hN[1]], BONE.uArm, BONE.fArm, dv(p.eN, 1));
  const aF = ik2(shF, [shF[0] + p.hF[0], shF[1] + p.hF[1]], BONE.uArm, BONE.fArm, dv(p.eF, 1));
  const lN = ik2(p.hip, p.fN, BONE.thigh, BONE.shin, dv(p.kN, -1));
  const lF = ik2(p.hip, p.fF, BONE.thigh, BONE.shin, dv(p.kF, -1));
  return {
    hip: p.hip, sh, shN, shF, neck, head, n, u,
    eN: aN.mid, wN: aN.end, eF: aF.mid, wF: aF.end, kN: lN.mid, aN: lN.end, kF: lF.mid, aF: lF.end,
    toeN: footOf(lN.mid, lN.end, dv(p.tN, 0)), toeF: footOf(lF.mid, lF.end, dv(p.tF, 0)),
  };
};

// ---------------------------------------------------------------- placement
/** a placed figure: root (x, y) in world px, scale s, facing (+1 right / -1 left), spin squash sx (1 .. -1), whole-body
 *  rotation rot (deg, about the hip, local sense: negative = falling backward) */
export type Placed = { x: number; y: number; s: number; face: number; sx?: number; rot?: number };
export const toWorld = (st: Placed, hip: V, p: V): V => {
  let q = p;
  if (st.rot) { const r = rotV([p[0] - hip[0], p[1] - hip[1]], st.rot); q = [hip[0] + r[0], hip[1] + r[1]]; }
  return [st.x + st.face * (st.sx ?? 1) * q[0] * st.s, st.y + q[1] * st.s];
};
/** the world point of a named joint */
export const jointW = (st: Placed, p: KP, name: keyof KJ): V => { const j = solveK(p); return toWorld(st, j.hip, j[name] as V); };
/** lowest local y of the body after the whole-body rotation (for keeping a falling body on the floor) */
export const lowestY = (p: KP, rot: number) => {
  const j = solveK(p), pts: V[] = [j.head, j.sh, j.hip, j.kN, j.kF, j.aN, j.aF, j.wN, j.wF, j.eN, j.eF, j.toeN, j.toeF];
  let m = -1e9;
  for (const q of pts) { const r = rot ? rotV([q[0] - j.hip[0], q[1] - j.hip[1]], rot) : [q[0] - j.hip[0], q[1] - j.hip[1]]; const y = j.hip[1] + r[1] + (q === j.head ? BONE.head : 0); m = Math.max(m, y); }
  return m;
};

// ---------------------------------------------------------------- looks
export type Outfit = "gi" | "train" | "casual" | "ref";
export type Look = {
  outfit: Outfit;
  tube: string; core: string; glow: string; glowA: number;
  cloth: string; clothFar: string; rim: string; fold: string;
  belt: string; beltRim: string; gold?: boolean;
  mitt: string; mittRim: string; pad: string; padRim: string;
  shirt?: string; pants?: string;
};
export const LOOK_YOU: Look = {
  outfit: "gi", tube: "#f4f7ff", core: "#ffffff", glow: "#e9f0ff", glowA: 0.75,
  cloth: "#eef2f8", clothFar: "#bfc6d2", rim: "#ffffff", fold: "#9aa3b4",
  belt: "#121318", beltRim: "#7d8494",
  mitt: "#f3f5f9", mittRim: "#8c95a6", pad: "#e6eaf1", padRim: "#8c95a6",
};
export const LOOK_TALENT: Look = {
  outfit: "gi", tube: "#c3c9d4", core: "#f1f3f7", glow: "#9aa3b4", glowA: 0.45,
  cloth: "#1c1e25", clothFar: "#121318", rim: "#a9b2c4", fold: "#3a3e4a",
  belt: "#ffcf5a", beltRim: "#fff0b8", gold: true,
  mitt: "#ff3b30", mittRim: "#ffb0a8", pad: "#e0352b", padRim: "#ff9e94",
};
/** training clothes: grey tank top (sweat-darkened), black shorts, running shoes, taped hands, NO belt */
export const LOOK_YOU_TRAIN: Look = { ...LOOK_YOU, outfit: "train", shirt: "#8f96a3", pants: "#20232b", rim: "#e8edf6", fold: "#5b616d" };
export const LOOK_TALENT_CASUAL: Look = { ...LOOK_TALENT, outfit: "casual", shirt: "#2a2d36", pants: "#3a3e4a", glowA: 0.35 };
export const LOOK_REF: Look = {
  outfit: "ref", tube: "#a3b1c8", core: "#dfe6f0", glow: "#6a7c9c", glowA: 0.2,
  cloth: "#1b2335", clothFar: "#141a28", rim: "#8ea2c2", fold: "#2c3852",
  belt: "#1b2335", beltRim: "#8ea2c2",
  mitt: "#a9b7cc", mittRim: "#e6ecf5", pad: "#1a1a1f", padRim: "#555a66",
  shirt: "#eef1f6", pants: "#4a4e58",
};

// ---------------------------------------------------------------- drawing helpers
const P = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const pl = (...pts: V[]) => pts.map((q, i) => `${i ? "L" : "M"}${P(q)}`).join(" ");
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
const at = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const perp = (d: V): V => [-d[1], d[0]];
const cap = (v: V, m: number): V => { const l = Math.hypot(v[0], v[1]); return l > m ? [(v[0] / l) * m, (v[1] / l) * m] : v; };

/** velocities of hanging cloth anchors (local units per action frame), for flapping hems, cuffs and belt tails */
export type Vel = { wN: V; wF: V; aN: V; aF: V; hip: V };
export const ZERO_VEL: Vel = { wN: [0, 0], wF: [0, 0], aN: [0, 0], aF: [0, 0], hip: [0, 0] };
export const velOf = (now: KP, prev: KP, dt = 1.5): Vel => {
  const a = solveK(now), b = solveK(prev), d = (k: keyof KJ): V => [((a[k] as V)[0] - (b[k] as V)[0]) / dt, ((a[k] as V)[1] - (b[k] as V)[1]) / dt];
  return { wN: d("wN"), wF: d("wF"), aN: d("aN"), aF: d("aF"), hip: d("hip") };
};

type Shape = { d: string; w: number; fill?: string; stroke?: string; rim?: string; rimW?: number; glow?: boolean; core?: string; op?: number };

/** build every shape of the costume in draw order (local units) */
const build = (j: KJ, p: KP, L: Look, vel: Vel, t: number, tape: number): Shape[] => {
  const S: Shape[] = [];
  const far = (c: string) => mix(c, "#000000", 0.32);
  const flap = (v: V, k: number, m: number): V => cap([-v[0] * k, -v[1] * k + 2], m);
  const flut = (ph: number) => Math.sin(t * 0.9 + ph) * 1.5;
  const isGi = L.outfit === "gi";

  // ---- one arm
  const arm = (sh: V, e: V, w: V, side: "N" | "F") => {
    const isFar = side === "F", vel0 = isFar ? vel.wF : vel.wN;
    const cloth = isFar ? L.clothFar : L.cloth;
    const fa = norm(sub(w, e));
    if (L.outfit === "gi" || L.outfit === "ref") {
      const cuffK = L.outfit === "ref" ? 0.86 : 0.7, c = at(e, w, cuffK);
      S.push({ d: pl(sh, e, c), w: L.outfit === "ref" ? 25 : 31, stroke: cloth, rim: isFar ? far(L.rim) : L.rim, rimW: 2.2, glow: true });
      // the cuff: a flared, flapping hem
      const pp = perp(fa), fl = flap(vel0, 1.4, 12), hw = L.outfit === "ref" ? 13 : 17;
      const q1 = add(c, pp, hw - 3), q2 = add(add(add(c, pp, hw + 2), fa, 5), fl), q3 = add(add(add(c, pp, -hw - 2), fa, 5), fl), q4 = add(c, pp, -hw + 3);
      S.push({ d: pl(q1, q2, q3, q4) + "Z", w: 0, fill: cloth, rim: isFar ? far(L.rim) : L.rim, rimW: 1.6 });
      if (L.outfit === "gi") S.push({ d: pl(add(e, fa, -14), add(add(e, fa, 6), pp, 7)), w: 1.6, stroke: L.fold, op: 0.8 });
      // bare forearm to the wrist, then the mitt
      S.push({ d: pl(add(c, fa, 4), w), w: 9, stroke: isFar ? far(L.tube) : L.tube, core: L.core, glow: true });
    } else {
      // tee sleeve to mid upper arm (casual) / bare arm out of a tank top (training), neon arm tube
      const sl = at(sh, e, L.outfit === "train" ? 0.12 : 0.5);
      S.push({ d: pl(sh, e, w), w: 9, stroke: isFar ? far(L.tube) : L.tube, core: L.core, glow: true });
      if (L.outfit !== "train") S.push({ d: pl(sh, sl), w: 29, stroke: isFar ? far(L.shirt ?? L.cloth) : (L.shirt ?? L.cloth), rim: isFar ? far(L.rim) : L.rim, rimW: 1.6, glow: true });
    }
    // the hand
    const hc = add(w, fa, 8), ang = Math.atan2(fa[1], fa[0]) / D2R;
    if (L.outfit === "gi") {
      const mc = isFar ? far(L.mitt) : L.mitt;
      S.push({ d: ellipseD(hc, 17, 14, ang), w: 0, fill: mc, rim: isFar ? far(L.mittRim) : L.mittRim, rimW: 2, glow: true });
      S.push({ d: pl(add(hc, rotV([6, -11], ang)), add(hc, rotV([6, 11], ang))), w: 2, stroke: isFar ? far(L.mittRim) : L.mittRim, op: 0.85 });
    } else if (L.outfit === "train") {
      S.push({ d: ellipseD(hc, 12, 11, ang), w: 0, fill: isFar ? far("#f2f2f0") : "#f7f7f4", rim: "#9aa0aa", rimW: 1.5, glow: true });
      // tape wraps
      for (let k = 0; k < 3; k++) { const c0 = add(w, fa, -2 + k * 6); S.push({ d: pl(add(c0, perp(fa), 10), add(add(c0, perp(fa), -10), fa, 3)), w: 1.4, stroke: "#9aa0aa", op: 0.9 }); }
      // torn tape strips flapping off the knuckles
      if (tape > 0) {
        for (let k = 0; k < 2; k++) {
          const base = add(hc, rotV([4, -6 + k * 10], ang)), fl = flap(vel0, 2.2, 22), len = 16 + 10 * tape;
          const tip = add(add(base, rotV([-len * 0.7, 6 + k * 4], ang)), fl);
          const mid = add(at(base, tip, 0.5), [Math.sin(t * 1.3 + k * 2) * 4, Math.cos(t * 1.1 + k) * 3]);
          S.push({ d: `M${P(base)} Q${P(mid)} ${P(tip)}`, w: 4 * tape, stroke: "#f2f2ee", op: 0.95 });
        }
      }
    } else {
      S.push({ d: ellipseD(hc, 10, 9, ang), w: 0, fill: isFar ? far(L.tube) : L.tube, rim: L.core, rimW: 1.4, glow: true });
    }
  };

  // ---- one leg
  const leg = (k: V, a: V, toe: V, side: "N" | "F") => {
    const isFar = side === "F", vel0 = isFar ? vel.aF : vel.aN;
    const hip = j.hip, sd = norm(sub(a, k)), td = norm(sub(k, hip));
    const tubeC = isFar ? far(L.tube) : L.tube;
    if (isGi || L.outfit === "ref") {
      const pc = L.outfit === "ref" ? (isFar ? far(L.pants ?? L.cloth) : (L.pants ?? L.cloth)) : (isFar ? L.clothFar : L.cloth);
      const hemK = L.outfit === "ref" ? 0.93 : 0.8, hem = at(k, a, hemK);
      // bare/padded lower shin + foot first (the trouser hem sits over it)
      if (L.outfit === "gi") {
        S.push({ d: pl(at(k, a, 0.62), a), w: 21, stroke: isFar ? far(L.pad) : L.pad, rim: isFar ? far(L.padRim) : L.padRim, rimW: 1.6, glow: true });
        S.push({ d: pl(a, at(a, toe, 0.95)), w: 13, stroke: tubeC, core: L.core, glow: true });
        S.push({ d: pl(at(a, toe, 0.05), at(a, toe, 0.78)), w: 19, stroke: isFar ? far(L.pad) : L.pad, rim: isFar ? far(L.padRim) : L.padRim, rimW: 1.6 });
      } else if (L.outfit === "ref") {
        S.push({ d: pl(a, toe), w: 15, stroke: "#0d0e12", rim: "#5a6070", rimW: 1.5 });
      } else {
        S.push({ d: pl(at(k, a, 0.7), a, toe), w: 10, stroke: tubeC, core: L.core, glow: true });
      }
      S.push({ d: pl(hip, k), w: L.outfit === "ref" ? 30 : 41, stroke: pc, rim: isFar ? far(L.rim) : L.rim, rimW: 2.2, glow: true });
      S.push({ d: pl(k, hem), w: L.outfit === "ref" ? 27 : 36, stroke: pc, rim: isFar ? far(L.rim) : L.rim, rimW: 2.2, glow: true });
      if (L.outfit !== "ref") {
        const pp = perp(sd), fl = flap(vel0, 1.2, 12);
        const q1 = add(hem, pp, 15), q2 = add(add(add(hem, pp, 21), sd, 6), fl), q3 = add(add(add(hem, pp, -21), sd, 6), fl), q4 = add(hem, pp, -15);
        S.push({ d: pl(q1, q2, q3, q4) + "Z", w: 0, fill: pc, rim: isFar ? far(L.rim) : L.rim, rimW: 1.6 });
        // knee crease
        S.push({ d: pl(add(k, td, -10), add(add(k, sd, 12), perp(sd), -8)), w: 1.6, stroke: L.fold, op: 0.75 });
      }
    } else {
      // shorts + bare legs (casual barefoot, training in running shoes)
      S.push({ d: pl(hip, k, a, toe), w: 10, stroke: tubeC, core: L.core, glow: true });
      if (L.outfit === "train") {
        const fd = norm(sub(toe, a)), heel = add(a, fd, -9), tip = add(toe, fd, 5);
        S.push({ d: pl(heel, tip), w: 17, stroke: isFar ? "#1a1c22" : "#2a2d36", rim: isFar ? "#6a707c" : "#aab2c0", rimW: 1.6 });
        S.push({ d: pl(add(heel, perp(fd), 8), add(tip, perp(fd), 8)), w: 3, stroke: "#e8ecf2", op: isFar ? 0.5 : 0.9 });
      }
      S.push({ d: pl(hip, at(hip, k, 0.62)), w: 40, stroke: isFar ? far(L.pants ?? L.cloth) : (L.pants ?? L.cloth), rim: isFar ? far(L.rim) : L.rim, rimW: 1.6, glow: true });
    }
  };

  // ---- the torso garment
  const torso = () => {
    const { u, n, sh, hip } = j;
    const thighAvg = norm(add(norm(sub(j.kN, hip)), norm(sub(j.kF, hip))));
    const sk = perp(thighAvg); // skirt width direction
    const hipVel = vel.hip;
    if (L.outfit === "gi" || L.outfit === "ref") {
      const skirtLen = L.outfit === "ref" ? 26 : 44;
      const fl = flap(hipVel, 1.0, 10);
      const sF = add(sh, n, 22), sB = add(sh, n, -21), chest = add(add(sh, u, -44), n, 27), back = add(add(sh, u, -50), n, -24);
      const wF = add(add(hip, u, 16), n, 23), wB = add(add(hip, u, 16), n, -23);
      const hc = add(hip, thighAvg, skirtLen);
      const hF = add(add(hc, sk, -29), fl), hB = add(add(hc, sk, 29), fl);
      // order the skirt corners by side (front = along n)
      const fFront = (q: V) => (q[0] - hip[0]) * n[0] + (q[1] - hip[1]) * n[1];
      const [hem1, hem2] = fFront(hF) > fFront(hB) ? [hF, hB] : [hB, hF];
      const d = `M${P(sB)} Q${P(add(sh, u, 10))} ${P(sF)} Q${P(add(chest, n, 4))} ${P(chest)} L${P(wF)} L${P(add(hem1, n, 3))} Q${P(at(hem1, hem2, 0.5))} ${P(hem2)} L${P(wB)} L${P(back)} Z`;
      S.push({ d, w: 0, fill: L.cloth, rim: L.rim, rimW: 2.4, glow: true });
      if (L.outfit === "gi") {
        // lapels: from behind the neck down across the chest to the belt
        const l0 = add(add(sh, u, 6), n, -6), l1 = add(add(sh, u, -30), n, 18), l2 = add(add(hip, u, 22), n, 20);
        S.push({ d: `M${P(l0)} Q${P(l1)} ${P(l2)}`, w: 9, stroke: mix(L.cloth, L.fold, 0.35), rim: L.fold, rimW: 1.2 });
        S.push({ d: `M${P(add(l0, n, 8))} Q${P(add(l1, n, 6))} ${P(add(l2, n, 3))}`, w: 1.6, stroke: L.fold, op: 0.9 });
        // a fold at the back
        S.push({ d: pl(add(add(sh, u, -30), n, -12), add(add(hip, u, 30), n, -16)), w: 1.6, stroke: L.fold, op: 0.6 });
      } else {
        // referee: white shirt V + bow tie + whistle on a lanyard
        const v0 = add(add(sh, u, 4), n, 12), v1 = add(add(sh, u, -48), n, 23), v2 = add(add(sh, u, 2), n, 22);
        S.push({ d: pl(v0, v1, v2) + "Z", w: 0, fill: L.shirt ?? "#eee" });
        const bt = add(add(sh, u, -4), n, 19);
        S.push({ d: `${pl(add(bt, [-7, -5]), add(bt, [7, 5]), add(bt, [7, -5]), add(bt, [-7, 5]))}Z`, w: 0, fill: "#0c0e14", rim: "#8ea2c2", rimW: 1 });
        const wh = add(add(sh, u, -40), n, 26);
        S.push({ d: pl(add(bt, [0, 3]), wh), w: 1.5, stroke: "#c9d2e0", op: 0.9 });
        S.push({ d: ellipseD(wh, 6, 4, 0), w: 0, fill: "#dfe5ef", rim: "#ffffff", rimW: 1 });
        // lapel line of the blazer
        S.push({ d: pl(add(add(sh, u, 2), n, 8), add(add(sh, u, -60), n, 21)), w: 2, stroke: L.rim, op: 0.7 });
      }
    } else {
      // a tee: shoulders to just below the waist
      const col = L.shirt ?? L.cloth;
      const sF = add(sh, n, 21), sB = add(sh, n, -20), chest = add(add(sh, u, -44), n, 25), back = add(add(sh, u, -50), n, -22);
      const wF = add(add(hip, u, 2), n, 22), wB = add(add(hip, u, 2), n, -22);
      const d = `M${P(sB)} Q${P(add(sh, u, 9))} ${P(sF)} Q${P(add(chest, n, 3))} ${P(chest)} L${P(wF)} L${P(add(wB, [0, 0]))} L${P(back)} Z`;
      S.push({ d, w: 0, fill: col, rim: L.rim, rimW: 1.8, glow: true });
      if (L.outfit === "train") {
        // tank top: the armhole cut-out + dark sweat patches on the chest and the back
        S.push({ d: `M${P(add(add(sh, u, 2), n, 9))} Q${P(add(add(sh, u, -26), n, 2))} ${P(add(add(sh, u, -40), n, -10))}`, w: 3, stroke: "#5b616d", op: 0.9 });
        S.push({ d: ellipseD(add(add(sh, u, -36), n, 15), 11, 22, Math.atan2(u[1], u[0]) / D2R + 90), w: 0, fill: mix(col, "#000000", 0.38), op: 0.85 });
        S.push({ d: ellipseD(add(add(sh, u, -48), n, -13), 8, 26, Math.atan2(u[1], u[0]) / D2R + 90), w: 0, fill: mix(col, "#000000", 0.32), op: 0.8 });
      }
    }
  };

  // ---- belt with a knot and two tails
  const belt = () => {
    if (L.outfit !== "gi") return;
    const { u, n, hip } = j;
    const b0 = add(add(hip, u, 14), n, -24), b1 = add(add(hip, u, 14), n, 25);
    const bw = L.gold ? 17 : 11;
    S.push({ d: pl(b0, b1), w: bw, stroke: L.belt, rim: L.beltRim, rimW: L.gold ? 2 : 1.4, glow: !!L.gold });
    const knot = add(add(hip, u, 14), n, 22);
    if (L.gold) {
      // the champion plate
      S.push({ d: rectD(add(knot, n, -6), 26, 24, Math.atan2(u[1], u[0]) / D2R + 90), w: 0, fill: "#ffe39a", rim: "#fff6d6", rimW: 2, glow: true });
      S.push({ d: ellipseD(add(knot, n, -6), 6, 6, 0), w: 0, fill: "#c98a00" });
    }
    // tails: hang down from the knot, swing opposite to the hip's motion, flutter
    const sw = clamp(-vel.hip[0] * 3.2, -55, 55) + Math.sin(t * 0.45) * 4;
    for (let k = 0; k < 2; k++) {
      const len = L.gold ? 30 : 38 + k * 6, base = add(knot, n, k * 3);
      const dir = rotV([0, 1], sw + (k ? 8 : -6) + Math.sin(t * 0.7 + k) * 3 + clamp(-vel.hip[1] * 2, -20, 20));
      const tip = add(base, dir, len), mid = add(at(base, tip, 0.5), [Math.sin(t * 0.8 + k) * 2.5, 0]);
      S.push({ d: `M${P(base)} Q${P(mid)} ${P(tip)}`, w: L.gold ? 9 : 8, stroke: L.belt, rim: L.beltRim, rimW: 1.2, glow: !!L.gold });
    }
    S.push({ d: ellipseD(knot, L.gold ? 7 : 7, L.gold ? 7 : 6, 0), w: 0, fill: L.belt, rim: L.beltRim, rimW: 1.4 });
    void flut;
  };

  // order: far arm, far leg (unless kicking), near leg (unless lifted in front), torso, belt, top leg, near arm
  arm(j.shF, j.eF, j.wF, "F");
  const top = p.top ?? 0;
  if (top !== 1) leg(j.kF, j.aF, j.toeF, "F");
  if (top !== 2) leg(j.kN, j.aN, j.toeN, "N");
  // neck
  S.push({ d: pl(j.sh, j.neck), w: 9, stroke: L.tube, core: L.core, glow: true });
  torso();
  belt();
  if (top === 1) leg(j.kF, j.aF, j.toeF, "F");
  if (top === 2) leg(j.kN, j.aN, j.toeN, "N");
  arm(j.shN, j.eN, j.wN, "N");
  return S;
};

export const ellipseD = (c: V, rx: number, ry: number, deg: number) => {
  const pts: V[] = [];
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; const q = rotV([Math.cos(a) * rx, Math.sin(a) * ry], deg); pts.push([c[0] + q[0], c[1] + q[1]]); }
  return pl(...pts) + "Z";
};
const rectD = (c: V, w: number, h: number, deg: number) => {
  const cs: V[] = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map((q) => { const r = rotV(q as V, deg); return [c[0] + r[0], c[1] + r[1]] as V; });
  return pl(...cs) + "Z";
};

// ---------------------------------------------------------------- the figure
export type FighterProps = {
  st: Placed; pose: KP; look: Look; t: number; vel?: Vel; op?: number;
  /** a ghost: silhouette only (smear frames, afterimages) */
  ghost?: { color: string; a: number; w?: number };
  /** extra glow 0..2 */
  glow?: number;
  /** torn tape on the hands 0..1 (training) */
  tape?: number;
  /** blur id prefix for filters */
  fid?: string;
};
export const Fighter: React.FC<FighterProps> = ({ st, pose, look, t, vel = ZERO_VEL, op = 1, ghost, glow = 1, tape = 0, fid = "kt" }) => {
  const j = solveK(pose);
  const R = HEAD_R, hx = j.head[0], hy = j.head[1];
  const sx = st.sx ?? 1;
  const tf = `translate(${st.x.toFixed(1)} ${st.y.toFixed(1)}) scale(${(st.face * sx * st.s).toFixed(4)} ${st.s.toFixed(4)})${st.rot ? ` rotate(${st.rot.toFixed(2)} ${j.hip[0].toFixed(1)} ${j.hip[1].toFixed(1)})` : ""}`;
  if (ghost) {
    // silhouette: limbs as thick strokes + torso + head
    const w = ghost.w ?? 30;
    const d = [pl(j.shN, j.eN, j.wN), pl(j.shF, j.eF, j.wF), pl(j.hip, j.kN, j.aN, j.toeN), pl(j.hip, j.kF, j.aF, j.toeF), pl(j.hip, j.sh, j.neck)].join(" ");
    return (
      <g transform={tf} opacity={ghost.a * op}>
        <path d={d} fill="none" stroke={ghost.color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
        <path d={pl(j.hip, j.sh)} fill="none" stroke={ghost.color} strokeWidth={w + 18} strokeLinecap="round" />
        <circle cx={hx} cy={hy} r={R + w * 0.2} fill={ghost.color} />
      </g>
    );
  }
  const shapes = build(j, pose, look, vel, t, tape);
  const gl = look.glowA * glow;
  return (
    <g transform={tf} opacity={op}>
      {/* soft neon halo around the whole costume */}
      {gl > 0.01 && (
        <g opacity={Math.min(1, gl)} filter={`url(#${fid}-b16)`}>
          {shapes.filter((s) => s.glow).map((s, i) => (s.w > 0 ? <path key={i} d={s.d} fill="none" stroke={look.glow} strokeWidth={s.w + 16} strokeLinecap="round" strokeLinejoin="round" /> : <path key={i} d={s.d} fill={look.glow} stroke={look.glow} strokeWidth={16} strokeLinejoin="round" />))}
          <circle cx={hx} cy={hy} r={R + 4} fill="none" stroke={look.glow} strokeWidth={13} />
        </g>
      )}
      {gl > 0.01 && (
        <g opacity={Math.min(1, gl * 1.1)} filter={`url(#${fid}-b6)`}>
          <circle cx={hx} cy={hy} r={R} fill="none" stroke={look.tube} strokeWidth={10} />
          {shapes.filter((s) => s.core).map((s, i) => <path key={i} d={s.d} fill="none" stroke={look.tube} strokeWidth={s.w + 8} strokeLinecap="round" strokeLinejoin="round" />)}
        </g>
      )}
      {/* dark outline under everything (crisp edges on the bright arena) */}
      {shapes.map((s, i) => (s.op === 0 ? null : s.w > 0 && !s.rim && !s.core ? null : (
        <path key={`o${i}`} d={s.d} fill={s.w > 0 ? "none" : "#07070a"} stroke="#07070a" strokeWidth={s.w > 0 ? s.w + (s.rimW ?? 0) * 2 + 5 : (s.rimW ?? 0) + 6} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
      )))}
      {shapes.map((s, i) => {
        if (s.op === 0) return null;
        if (s.w > 0) {
          return (
            <g key={i} opacity={s.op ?? 1}>
              {s.rim && <path d={s.d} fill="none" stroke={s.rim} strokeWidth={s.w + (s.rimW ?? 2) * 2} strokeLinecap="round" strokeLinejoin="round" />}
              <path d={s.d} fill="none" stroke={s.stroke} strokeWidth={s.w} strokeLinecap="round" strokeLinejoin="round" />
              {s.core && <path d={s.d} fill="none" stroke={s.core} strokeWidth={s.w * 0.38} strokeLinecap="round" strokeLinejoin="round" />}
            </g>
          );
        }
        return <path key={i} d={s.d} fill={s.fill} stroke={s.rim ?? "none"} strokeWidth={s.rimW ?? 0} strokeLinejoin="round" opacity={s.op ?? 1} />;
      })}
      {/* head: hollow glowing ring */}
      <circle cx={hx} cy={hy} r={R - 3} fill="#120e12" opacity={0.9} />
      <circle cx={hx} cy={hy} r={R} fill="none" stroke="#07070a" strokeWidth={HEAD_RING + 2.5} opacity={0.55} />
      <circle cx={hx} cy={hy} r={R} fill="none" stroke={look.tube} strokeWidth={HEAD_RING} />
      <circle cx={hx} cy={hy} r={R} fill="none" stroke={look.core} strokeWidth={HEAD_RING * 0.36} />
    </g>
  );
};
