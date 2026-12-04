// SOME PEOPLE ARE SANDBAGS.  The ONE camera (integrator). camAt(t) -> { pos, target, fov, roll } in world metres (Y up).
// Film frame t drives the camera; the WORLD runs on sceneT(t) (slow-mo 540-549 then a speed ramp that catches up by 560).
// Shot plan (cuts between shots, eased moves inside each):
//   0-54     HOOK: low, just outside the front rim, looking up at YOU + roaring flame + glowing envelope; push-in, ease-out from 0
//   54-70    tilt up with his look to the envelope / sky glow, and back down
//   72-219   medium on YOU at basket level (ground below kept out of frame); drifts to follow each throw; slow push on the slump
//   219-285  TWIST 1: tilt + crane DOWN past the basket floor, pulling back and up to a high 3/4 view: 3 taut ropes -> 3 holders
//   285-318  over-the-shoulder, top-down from behind YOU leaning over the front rim
//   318-354  GAMING BUDDY, ground level 3/4, slow push
//   354-378  close insert on the knife at the gamer corner; snap 366, the basket jumps (camera follows half)
//   378-426  low on JEALOUS FRIEND, tilting up his pointing arm to the basket; the rope goes slack at 414
//   426-462  TWIST 2: low angle in front of the hooded holder, the light swings onto him, the hood falls (dutch roll)
//   462-489  reverse from below (over the self's shoulder) up at the basket: YOU frozen, the balloon dragged down
//   489-515  SILENCE: extreme close-up on the knife + fibres at the self corner
//   515-540  side two-shot: YOU up in the basket, the grey YOU down on the grass, looking at each other
//   540-575  CLIMAX: the snap (slow-mo via sceneT), ONE mild shake at 540, low angle as it rockets, then riding up beside the
//            basket through the clouds into the sunrise, YOU arms wide
//   575-585  FAST FLY-BACK to a high aerial: tiny balloon in a huge gold sky
//   585-600  LOOP: push from the aerial into the burner flame, landing on the frame-0 pose (frame 600 == frame 0)
import { B, DROP, alt, basketToWorld, HOLDERS, CUT } from "./tl";

export type V3 = [number, number, number];
export type Cam = { pos: V3; target: V3; fov: number; roll: number };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const l3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const io = (u: number) => { const c = clamp(u); return c * c * (3 - 2 * c); };
const out = (u: number) => { const c = clamp(u); return 1 - (1 - c) * (1 - c) * (1 - c); };
const inn = (u: number) => { const c = clamp(u); return c * c * c; };
const seg = (a: number, b: number, t: number) => clamp((t - a) / (b - a));

// ---------------------------------------------------------------- scene time (slow-mo snap)
/** world clock: 1:1 except the snap: 540-549 at 1/3 speed (540 -> 543), then a ramp 549-560 that catches up (543 -> 560) */
export const sceneT = (t: number) => {
  if (t < DROP || t >= 560) return t;
  if (t < 549) return DROP + (t - DROP) / 3;
  // cubic Hermite 549 -> 560 from 543 (slope 1/3) to 560 (slope 1)
  const h = 11, u = (t - 549) / h, p0 = 543, p1 = 560, m0 = (1 / 3) * h, m1 = 1 * h;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1;
};

// basket-relative helpers (world point of a basket-local point at scene time s, and the floor-centre height)
const bw = (p: V3, s: number) => basketToWorld(p, s);
const up = (p: V3, s: number): V3 => [p[0], p[1] + alt(s), p[2]];

/** frame-0 framing (basket-local offsets, added to the floor centre): the loop lands exactly here at frame 600 */
const H0 = { pos: [0.55, 0.95, 2.35] as V3, target: [0, 2.45, -0.35] as V3, fov: 60 };
const H1 = { pos: [0.42, 1.0, 1.95] as V3, target: [0, 2.4, -0.25] as V3, fov: 57 };

const hold = (h: holder, _s: number): V3 => [HOLDERS[h].x, 0, HOLDERS[h].z];
type holder = keyof typeof HOLDERS;
const fwdOf = (h: holder): V3 => [Math.sin(HOLDERS[h].face), 0, Math.cos(HOLDERS[h].face)];
const rightOf = (h: holder): V3 => [Math.cos(HOLDERS[h].face), 0, -Math.sin(HOLDERS[h].face)];
const at = (h: holder, f: number, r: number, y: number): V3 => {
  const o = hold(h, 0), F = fwdOf(h), R = rightOf(h);
  return [o[0] + F[0] * f + R[0] * r, y, o[2] + F[2] * f + R[2] * r];
};

type Shot = { a: number; b: number; cam: (t: number, s: number) => Cam };
const C = (pos: V3, target: V3, fov: number, roll = 0): Cam => ({ pos, target, fov, roll });

/** the aerial (offset from the basket floor): the balloon sits in the lower third, under the final caption */
const AER: V3 = [40, 60, 200], AER_T: V3 = [0, 38, 0];
/** the sun (behind-right, -z +x): the climax camera sits opposite it so YOU's arms-wide reads against the sunrise */
const SUN_H: V3 = [Math.sin(0.42), 0, -Math.cos(0.42)];
/** medium on YOU (front-left, basket level, a touch above the rim): the self behind the basket stays hidden by the basket */
const MED: V3 = [-1.15, 1.75, 3.7], MED_T: V3 = [0.05, 1.55, 0.1];

const SHOTS: Shot[] = [
  { a: -1000, b: 54, cam: (t, s) => { // HOOK: push-in, ease-out from frame 0 (already moving at 0)
    const u = out(t / 54);
    return C(up(l3(H0.pos, H1.pos, u), s), up(l3(H0.target, H1.target, u), s), lerp(H0.fov, H1.fov, u));
  } },
  { a: 54, b: 72, cam: (t, s) => { // tilt up with his look past the envelope edge to the gold glow (-z, 55 deg up), then down
    const k = io(seg(54, 61, t)) * (1 - io(seg(65, 72, t)));
    const pos = l3(H1.pos, [8.6, 1.0, 4.2], k); // swings out past the envelope's edge...
    const tgt = l3(H1.target, [8.2, 17.4, -7.2], k); // ...looking along GLOW_DIR (55 deg up, -z)
    return C(up(pos, s), up(tgt, s), lerp(H1.fov, 66, k));
  } },
  { a: 72, b: 219, cam: (t, s) => { // MEDIUM: front-left at basket level; follows each throw a little; push on the slump
    const d1 = io(seg(82, 92, t)) * (1 - io(seg(104, 120, t))); // bag 1 flies out front-left
    const d2 = io(seg(156, 166, t)) * (1 - io(seg(172, 182, t))); // bag 2 front-right
    const d3 = io(seg(184, 192, t)) * (1 - io(seg(198, 206, t))); // bag 3 right side
    let pos = add(MED, [-0.25 * d1 + 0.35 * d2 + 0.3 * d3, 0.1 * (d1 + d2 + d3), 0]);
    let tgt = add(MED_T, [-0.45 * d1 + 0.5 * d2 + 0.5 * d3, -0.25 * (d1 + d2 + d3), 0.3 * (d1 + d2)]);
    const drift = seg(72, 203, t); pos = add(pos, [0.2 * drift, 0, -0.35 * drift]);
    const p = io(seg(203, 219, t)); // slow push-in on the slump (he hangs off the valve)
    pos = l3(pos, [-0.75, 1.75, 2.5], p); tgt = l3(tgt, [0.1, 1.55, 0], p);
    return C(up(pos, s), up(tgt, s), lerp(52, 48, p));
  } },
  { a: 219, b: 285, cam: (t, s) => { // TWIST 1: tilt + crane DOWN past the basket floor, then back + up to the high 3/4 reveal
    const u = seg(219, 262, t);
    const startP = up([-0.75, 1.75, 2.5], s), startT = up([0.1, 1.55, 0], s);
    const midP: V3 = [-1.0, 0.9, 4.6], midT: V3 = [0.0, 0.5, 0.6]; // dropping below the floor: the ropes run off downward
    const endP: V3 = [5.6, 5.4, 11.2], endT: V3 = [-0.3, 0.3, -0.9];
    const k1 = io(u / 0.4), k2 = io((u - 0.28) / 0.72);
    let pos = l3(l3(startP, midP, k1), endP, k2), tgt = l3(l3(startT, midT, k1), endT, k2);
    const drift = seg(262, 285, t); pos = add(pos, [-0.4 * drift, 0.15 * drift, -0.6 * drift]);
    return C(pos, tgt, lerp(52, 60, k2));
  } },
  { a: 285, b: 318, cam: (t, s) => { // over the shoulder, top-down from behind YOU leaning over the front rim, onto the gamer
    const u = io(seg(285, 318, t));
    const pos = bw([lerp(0.35, 0.25, u), lerp(2.85, 2.7, u), lerp(-0.6, -0.4, u)], s);
    const tgt: V3 = [lerp(-1.5, -1.9, u), 0.3, lerp(1.9, 2.0, u)];
    return C(pos, tgt, 64);
  } },
  { a: 318, b: 354, cam: (t) => { // GAMING BUDDY: ground level 3/4, slow push
    const u = io(seg(318, 354, t));
    const g = hold("gamer", 0);
    return C(l3(at("gamer", 2.4, -1.0, 0.85), at("gamer", 1.9, -0.8, 0.8), u), [g[0] + 0.25, lerp(1.05, 1.0, u), g[2] + 0.1], 52);
  } },
  { a: 354, b: 378, cam: (t, s) => { // close insert on the knife at the gamer corner; follows the basket jump half-way
    const s0 = Math.min(s, CUT.gamer);
    const c0 = bw([HOLDERS.gamer.corner[0], 0.62, HOLDERS.gamer.corner[1]], s0);
    const lift = (alt(s) - alt(s0)) * 0.5;
    const u = io(seg(354, 378, t));
    const pos = add(c0, [-1.25, 0.05 + lift, 1.45 - 0.2 * u]);
    const tgt = add(c0, [-0.35, -0.3 + lift * 0.7, 0.2]);
    return C(pos, tgt, 52);
  } },
  { a: 378, b: 426, cam: (t, s) => { // low behind JEALOUS FRIEND: him in the foreground, the basket above; tilts with his point
    const j = hold("jealous", 0);
    const u = io(seg(384, 398, t)) * (1 - 0.5 * io(seg(406, 416, t)));
    const pos = l3([5.3, 0.35, 3.5], [5.0, 0.4, 3.2], seg(378, 426, t));
    const tgt = l3([lerp(j[0], 0, 0.25), 1.0, lerp(j[2], 0, 0.25)], [lerp(j[0], 0, 0.6), alt(s) + 0.9, lerp(j[2], 0, 0.6)], u);
    return C(pos, tgt, 58);
  } },
  { a: 426, b: 462, cam: (t) => { // TWIST 2: low angle in front of the hooded holder; slow push; dutch roll settles
    const u = io(seg(426, 462, t));
    const sp = hold("self", 0);
    const pos = l3(at("self", 3.1, -1.3, 0.45), at("self", 2.6, -1.1, 0.5), u);
    return C(pos, [sp[0], lerp(1.15, 1.05, u), sp[2]], 52, lerp(0.07, 0.02, u));
  } },
  { a: 462, b: 489, cam: (t, s) => { // reverse from low behind the self (over his shoulder) up at the basket: YOU frozen, dragged down
    const u = io(seg(462, 489, t));
    const pos: V3 = [lerp(1.1, 1.0, u), 0.5, lerp(-5.2, -5.0, u)];
    const tgt: V3 = [0.15, lerp(alt(s) + 0.9, alt(s) + 0.6, u), -0.6];
    return C(pos, tgt, 56);
  } },
  { a: 489, b: 515, cam: (t, s) => { // SILENCE: extreme close-up on the knife + fibres at the self corner (outside, -z side)
    const u = io(seg(489, 515, t));
    const c = bw([HOLDERS.self.corner[0], 0.62, HOLDERS.self.corner[1]], s);
    return C(add(c, [0.5 - 0.08 * u, 0.16, -0.6 + 0.1 * u]), add(c, [0, -0.04, 0]), 40);
  } },
  { a: 515, b: 540, cam: (t, s) => { // side two-shot: YOU up in the basket (faces -z), the grey YOU on the grass (faces +z)
    const u = io(seg(515, 540, t));
    return C([lerp(8.0, 7.6, u), 1.2, -2.25], [0.3, lerp(1.7, 1.75, u), -2.25], 54);
  } },
  { a: 540, b: 575, cam: (t, s) => { // CLIMAX: low angle on the snap / launch, a whip up to ride beside the basket (sun behind him)
    const base = up([0, 0, 0], s);
    const k = io(seg(549, 554, t));
    const lowP: V3 = [-2.4, 0.5, 4.4], lowT: V3 = [0, alt(s) + 2.0, -0.4];
    const ride: V3 = [-SUN_H[0] * 4.6, 0.3, -SUN_H[2] * 4.6];
    const rise = io(seg(560, 575, t));
    const rideP = add(base, add(ride, [-0.3 * rise, -0.6 * rise, 0.9 * rise])), rideT = add(base, [0.2, 2.5 + 0.5 * rise, -0.2]);
    return C(l3(lowP, rideP, k), l3(lowT, rideT, k), lerp(60, 64, k));
  } },
  { a: 575, b: 585, cam: (t, s) => { // FAST FLY-BACK: tiny balloon in a huge gold sky, below the caption
    const base = up([0, 0, 0], s);
    const u = out(seg(575, 584, t));
    const near: V3 = add([-SUN_H[0] * 4.6, 0.3, -SUN_H[2] * 4.6], [-0.3, -0.6, 0.9]);
    const w = (Math.exp(Math.log(60) * u) - 1) / 59; // geometric fly-back: fast start, settles
    return C(add(base, l3(near, AER, w)), add(base, l3([0.2, 3.0, -0.2], AER_T, w)), lerp(64, 50, u));
  } },
  { a: 585, b: 100000, cam: (t, s) => { // LOOP: push from the aerial into the burner flame; lands on H0 at 600 == frame 0
    const base = up([0, 0, 0], s);
    const u = clamp((t - 585) / 15);
    const e = inn(u) * 0.35 + io(u) * 0.65;
    const w = Math.exp(Math.log(1e-3) * e) * (1 - u); // 1 -> 0 geometrically
    return C(add(base, l3(H0.pos, AER, w)), add(base, l3(H0.target, AER_T, w)), lerp(H0.fov, 50, w));
  } },
];

/** the ONE mild shake in the film: at 540 (the snap), ~12 frames, small */
const shake = (t: number): V3 => {
  const u = t - B.shake; if (u < 0 || u > 14) return [0, 0, 0];
  const a = 0.06 * Math.exp(-u / 4);
  return [a * Math.sin(u * 2.9), a * Math.sin(u * 3.7 + 1), a * 0.5 * Math.sin(u * 2.3 + 2)];
};

export const camAt = (t: number): Cam => {
  const s = sceneT(t);
  const sh = SHOTS.find((q) => t >= q.a && t < q.b) ?? SHOTS[SHOTS.length - 1];
  const c = sh.cam(t, s);
  const k = shake(t);
  return { ...c, pos: add(c.pos, k), target: add(c.target, [k[0] * 0.5, k[1] * 0.5, k[2] * 0.5]) };
};

/** shot boundaries (for the report / tests) */
export const CUTS = SHOTS.map((q) => q.a).filter((a) => a > 0);
