// CAST-AT: the ACTION TAKER (white, id 'man', FIG_S) with a white chalk stick in his RIGHT hand. Pure function of t.
// Position = cellToWorld(keysAt(AT_KEYS)) smoothed by a 7-frame box (rounded corners, eased stops), plus small plan offsets:
// on the WALK (130-500) he runs 0.25 cell toward the hedge on his RIGHT (right-hand rule) with that arm out to it; at each dead
// end he steps to the end wall and draws the X (strokes: X1 54-62, X2/X3/X5 5 f from their X_MARKS frame, X4 379-385).
// Facing: horizontal travel faces the travel; vertical travel (3/4 run, compressed stride, feet staggered in depth) faces the
// right-hand wall on the WALK (north -> +x, south -> -x), else keeps the last horizontal facing. The RIGHT hand is the near arm
// when facing +x and the far arm when facing -x, so the chalk always stays in the same hand.
// After the maze (keys appended here): out through the gate 500-510 (arms up 510-520), braces at the EAST gate post facing west
// 527-583 pushing the gate leaf (atGateGrip), lets go 583, hands on knees 600-628, stands 628-705; 705 -> back at the start
// (fade 699-711), set pose, accelerates from 744 so 749 -> 0 is seamless (same raw path + gait phase table across the loop).
import React from "react";
import { V, clamp, ease, hash, lerp, lerpV } from "../../kit/core";
import { mixPose } from "../../kit/hero";
import { FigG, FigureSD, SweatSD, headOf } from "./figs";
import { AR, Drop, G_WALK, Gait, H, LEG, P_HANDS_KNEES, P_STAND, Ph, PoseX, St, breath, gait, headC, mixX, play, pulse, shOf, sm, solveX, trem } from "./rig";
import { CELL, CHALK, FIG_S, FILM, MAZE_X0, MAZE_Y0, cam, cellToWorld, keysAt, revealAt, tiltAt } from "./tl";
import { AT_KEYS, MAZE_H, X_MARKS } from "./mazeData";

const S = FIG_S;
const LOOP0 = 705;
// ---------------------------------------------------------------- the route (cell coords, as AT_KEYS) + the gate + the loop pre-roll
const KEYS: [number, number, number][] = [...AT_KEYS, [510, 3, -0.85], [520, 3, -0.85], [527, 3.2, -0.64], [583, 3.2, -0.64], [592, 3.62, -1.0], [LOOP0, 3.62, -1.0]];
const ACC = 6, V0 = (() => { const a = keysAt(AT_KEYS, 0), b = keysAt(AT_KEYS, 1); return Math.hypot(b[0] - a[0], b[1] - a[1]); })();
/** before frame 0 (and 705-749 = t-750): standing at the start, then accelerating east so frame 0 is mid-run */
const pre = (tp: number): V => { const u = clamp(tp + ACC, 0, ACC); return [AT_KEYS[0][1], AT_KEYS[0][2] + (V0 * ACC) / 2 - 0.5 * (V0 / ACC) * u * u]; }; // outside the entrance, sprinting north into the maze
const raw = (t: number): V => (t >= FILM ? raw(t - FILM) : t >= LOOP0 ? pre(t - FILM) : t < 0 ? pre(t) : keysAt(KEYS, t));
const SW = 3;
const segOf = (t: number): [number, number] => (t >= LOOP0 ? [LOOP0, Infinity] : [-Infinity, LOOP0 - 0.001]);
const smooth = (t: number): V => {
  const [a, b] = segOf(t); let x = 0, y = 0;
  for (let i = -SW; i <= SW; i++) { const q = raw(clamp(t + i, a, b)); x += q[0]; y += q[1]; }
  return [x / (2 * SW + 1), y / (2 * SW + 1)];
};
/** derivative of the box-smoothed path (cells / frame) */
const velS = (t: number): V => {
  const [a, b] = segOf(t), p = raw(clamp(t + SW + 0.5, a, b)), q = raw(clamp(t - SW - 0.5, a, b));
  return [(p[0] - q[0]) / (2 * SW + 1), (p[1] - q[1]) / (2 * SW + 1)];
};
// per-frame tables: last travel direction (holds through stops) + last horizontal facing
const TAB = (() => {
  const dir: V[] = [], hf: boolean[] = [];
  let ld: V = [1, 0], lh = false;
  for (let f = 0; f < FILM; f++) {
    const v = velS(f), sp = Math.hypot(v[0], v[1]);
    if (sp > 0.008) ld = [v[0] / sp, v[1] / sp];
    if (Math.abs(ld[0]) >= Math.abs(ld[1]) * 0.72) lh = ld[0] < 0;
    dir.push(ld); hf.push(lh);
  }
  return { dir, hf };
})();
const fi = (t: number) => ((Math.round(t) % FILM) + FILM) % FILM;
const dirAt = (t: number): V => TAB.dir[fi(t)];
const speedPx = (t: number) => { const v = velS(t); return Math.hypot(v[0], v[1]) * CELL; };
const right = (d: V): V => [-d[1], d[0]];

// ---------------------------------------------------------------- dead ends: dwell windows, the wall, where he stands, the X centre
type DE = { f: number; cell: V; wall: V; a: number; b: number; off: V; dur: number };
const DEAD: DE[] = X_MARKS.map(([f, cx, cy], i) => {
  let a = f, b = f;
  for (const k of AT_KEYS) if (k[1] === cx && k[2] === cy && Math.abs(k[0] - f) < 40) { a = Math.min(a, k[0]); b = Math.max(b, k[0]); }
  const d = TAB.dir[f], wall: V = Math.abs(d[0]) > Math.abs(d[1]) ? [Math.sign(d[0]), 0] : [0, Math.sign(d[1])];
  // where he stands (map.tsx puts the X centred on the cell: on the N end wall's face, else on the dead end's front hedge):
  // N wall -> 0.3 cell west so the X sits beside him; S (the low border) -> right up to it; E/W -> toward the front hedge
  const off: V = wall[1] < 0 ? [-0.3, -0.12] : wall[1] > 0 ? [-0.15, 0.38] : [wall[0] * 0.15, 0.2];
  const dur = 7; // map.tsx: stroke 1 over 3.5 f, stroke 2 over the next 3.5 f
  return { f, cell: [cx, cy] as V, wall, a: a - 3, b: b + 2, off, dur };
});
const envOf = (t: number, a: number, b: number) => sm(a, a + 4, t) * (1 - sm(b - 4, b, t));
const LAT = 0.12;
/** fractional cell position incl. the wall-side / dead-end / gate offsets */
const posCell = (t: number): V => {
  const c = smooth(t); let ox = 0, oy = 0, dw = 0;
  for (const d of DEAD) { const e = envOf(t, d.a, d.b); if (e > 0) { ox += d.off[0] * e; oy += d.off[1] * e; dw = Math.max(dw, e); } }
  const lk = sm(130, 142, t) * (1 - sm(496, 502, t)) * (1 - dw);
  if (lk > 0) { const r = right(dirAt(t)); ox += r[0] * LAT * lk; oy += r[1] * LAT * lk; }
  ox += 0.07 * sm(540, 583, t) * (1 - sm(583, 590, t)); // the closing gate pushes him back a little
  return [c[0] + ox, c[1] + oy];
};
const WP = (t: number): V => { const c = posCell(t); return cellToWorld(c[0], c[1], t); };
// map.tsx geometry (mirrored here so his hand sits ON its chalk): hedge half thickness 15, perspective lean, chalk line 47 px
// right of the route centre line at hip height 80, X centre 100 up a hedge face (22 on the low south border), X half size 26/19
const HT = 15, O_LINE = CELL / 2 - HT - 4, Z_HIP = 80, Z_X = 100, SOUTH_H = 44;
const leanX = (x: number, z: number) => 540 + (x - 540) * (1 + (0.1 * z) / 150);
const zfAt = (t: number) => 1 - revealAt(t);
/** world centre + half size of the chalk X on dead end i (as map.tsx draws it) */
export const atXCentre = (i: number, t: number): V => { const { c } = xGeo(i, t); return c; };
const xGeo = (i: number, t: number): { c: V; s: number } => {
  const d = DEAD[i], [cx, cy] = d.cell, slot = d.wall[1] < 0 ? cy : cy + 1, low = slot >= MAZE_H, zx = (low ? SOUTH_H / 2 : Z_X) * zfAt(t);
  return { c: [leanX(MAZE_X0 + (cx + 0.5) * CELL, zx), MAZE_Y0 + (slot * CELL + HT) * tiltAt(t) - zx], s: low ? 19 : 26 };
};
/** world point of the chalk line on the hedge at his right hand (route centre line + 47 px to the right, hip height) */
const linePt = (t: number): V => {
  const c = smooth(t), r = right(dirAt(t)), px = (c[0] + 0.5) * CELL + r[0] * O_LINE, py = (c[1] + 0.5) * CELL + r[1] * O_LINE, z = Z_HIP * zfAt(t);
  return [leanX(MAZE_X0 + px, z), MAZE_Y0 + py * tiltAt(t) - z];
};

// ---------------------------------------------------------------- gait (phase table: feet planted to the smoothed root motion)
const G_DASH: Gait = { L: 110, duty: 0.24, lift: 62, bob: 8, run: true, lean: 20, head: -6, arm: 62, bend: 100, drop: 18 };
const CYC_W = (G_WALK.L / G_WALK.duty) * S, CYC_R = (G_DASH.L / G_DASH.duty) * S;
const runK = (v: number) => clamp((v - 4) / 5);
const PMIN = -60, PMAX = LOOP0 - 1, PH0 = 0.3;
const PHT = (() => {
  const a: number[] = new Array(PMAX - PMIN + 1).fill(0), i0 = -PMIN;
  const inc = (t: number) => { const v = speedPx(t); return v / lerp(CYC_W, CYC_R, runK(v)); };
  a[i0] = PH0;
  for (let f = 1; f <= PMAX; f++) a[i0 + f] = a[i0 + f - 1] + inc(f - 0.5);
  for (let f = -1; f >= PMIN; f--) a[i0 + f] = a[i0 + f + 1] - inc(f + 0.5);
  return a;
})();
const phaseAt = (t: number) => {
  let u = ((t % FILM) + FILM) % FILM; if (u >= LOOP0) u -= FILM;
  const q = clamp(u, PMIN, PMAX), f = Math.floor(q), k = q - f, i = f - PMIN;
  return lerp(PHT[i], PHT[Math.min(i + 1, PHT.length - 1)], k);
};

// ---------------------------------------------------------------- helpers
type ArmK = "hN" | "hF";
const chalkArm = (flip: boolean): ArmK => (flip ? "hF" : "hN");
const setArm = (p: PoseX, k: ArmK, v: V): PoseX => (k === "hN" ? { ...p, hN: v } : { ...p, hF: v });
/** world point -> hand offset from the shoulder (local) */
const handTo = (p: PoseX, flip: boolean, x: number, y: number, w: V): V => { const sh = shOf(p), d = flip ? -1 : 1; return [((w[0] - x) * d) / S - sh[0], (w[1] - y) / S - sh[1]]; };
const dirFlip = (t: number): boolean => {
  const d = dirAt(t);
  if (Math.abs(d[0]) >= Math.abs(d[1]) * 0.72) return d[0] < 0;
  if (t >= 128 && t < 500) return d[1] > 0; // the WALK: face the right-hand wall
  return TAB.hf[fi(t)];
};

/** running / walking / standing, with the 3/4 treatment on vertical travel and the chalk arm on the right hedge (WALK) */
const runSt = (t: number, flipOver?: boolean): St => {
  const [x] = WP(t), v = speedPx(t), ph = phaseAt(t), d = dirAt(t);
  let p: PoseX = mixPose(gait(ph, G_WALK), gait(ph, G_DASH), runK(v));
  const idle = 1 - clamp(v / 1.2);
  if (idle > 0) p = mixPose(p, P_STAND(t, 1), idle);
  const vt = ease.inOut(clamp(((Math.abs(d[1]) * 0.72) / (Math.abs(d[0]) + Math.abs(d[1]) * 0.72 + 1e-6) - 0.35) / 0.4));
  if (vt > 0) {
    const q = 1 - 0.6 * vt, north = d[1] < 0 ? 1 : -1;
    const tq = (f: V): V => [f[0] * q, f[1] - f[0] * 0.42 * vt * north];
    p = { ...p, fN: tq(p.fN), fF: tq(p.fF), hip: [p.hip[0] * q, p.hip[1] + 6 * vt], lean: p.lean * (1 - 0.45 * vt), hN: [p.hN[0] * q, p.hN[1]], hF: [p.hF[0] * q, p.hF[1]] };
  }
  const flip = flipOver ?? dirFlip(t);
  // the right hand ON the right hedge: the hand sits on map.tsx's chalk line point (hip height, 47 px right of the route)
  const lk = sm(140, 146, t) * (1 - sm(496, 502, t));
  if (lk > 0) {
    const k = chalkArm(flip), [, y] = WP(t);
    p = setArm(p, k, lerpV(p[k], handTo(p, flip, x, y, linePt(t)), lk));
  }
  return { x, pose: p, flip };
};

/** draw the X on dead end i: stance at the wall, big strokes TL->BR, hop, TR->BL (screen), then the hand drops */
const xSt = (i: number, breathIn = 0) => (t: number): St => {
  // facing: toward the X (E/W dead ends: the X is on the front hedge back at the cell centre, so he turns to it)
  const D = DEAD[i], [x, y] = WP(t), flip = D.wall[1] === 0 ? D.wall[0] > 0 : false, q = t - D.f, b = breath(t, i, 0.45);
  // the stroke path exactly as map.tsx draws it: a -> b over 3.5 f, then c -> dd over 3.5 f (ease.out)
  const { c, s: R } = xGeo(i, t);
  const A: V = [-R, -0.86 * R], B: V = [R * 1.04, 0.9 * R], C: V = [R * 0.98, -0.92 * R], DD: V = [-R * 0.96, 0.84 * R];
  const o: V = q < 0 ? A : q < 3.5 ? lerpV(A, B, ease.out(q / 3.5)) : q < 4 ? lerpV(B, C, (q - 3.5) / 0.5) : lerpV(C, DD, ease.out((q - 4) / 3));
  const tgt: V = [c[0] + o[0], c[1] + o[1]];
  const reach = (o[0] * (flip ? -1 : 1)) / R; // -1..1 (toward the wall side)
  const low = D.wall[1] > 0; // the low south border: down on one knee
  let p: PoseX = low
    ? { hip: [-6 + 4 * reach, -96 + b * 2], lean: 34 + 5 * reach + b, head: 12, hN: [8, AR - 8], hF: [30, AR - 20], fN: [34, 0], fF: [-58, -2], kF: [-30, -4], elbow: 1 }
    : { hip: [4 + 3 * reach, -H + 5 + b * 2], lean: 11 + 4 * reach + b, head: 0, hN: [8, AR - 8], hF: [-6 + b * 2, AR - 9], fN: [24, 0], fF: [-18, 0], elbow: 1 };
  const k = chalkArm(flip), ht = handTo(p, flip, x, y, tgt), rest: V = [10, AR - 10];
  const drop = sm(D.f + D.dur, D.f + D.dur + 5, t);
  p = setArm({ ...p, head: low ? p.head : clamp(ht[1] / 3, -25, 32) * (1 - drop) + 14 * drop }, k, lerpV(ht, rest, drop));
  if (breathIn > 0) {
    // dead end #1: he stops, hands on his knees, chest heaving, straightens up to draw, then bends to breathe again
    const hk = ((1 - sm(50.5, 53.5, t)) + sm(62, 66, t) * 0.55) * breathIn;
    if (hk > 0) p = mixX(p, P_HANDS_KNEES(t, 4), hk);
  }
  return { x, pose: p, flip };
};

/** CONFUSED: slow walk back up, looking left / right, then scratching his head (chalk still in that hand) */
const confSt = (flip: boolean, look: number, scratch = false) => (t: number): St => {
  const s = runSt(t, flip);
  let p: PoseX = { ...s.pose, head: look + Math.sin(t * 0.21) * 4, lean: s.pose.lean - 3 };
  if (scratch) {
    const j = solveX(p), hc = headC(j, "man"), sh = shOf(p);
    const tgt: V = [hc[0] - 6 + Math.sin(t * 1.25) * 7, hc[1] - 30 + Math.cos(t * 1.25) * 3];
    p = { ...p, hN: [tgt[0] - sh[0], tgt[1] - sh[1]], eN: [sh[0] + 44, sh[1] - 12], head: 18 };
  }
  return { ...s, pose: p };
};

/** METHOD 128-150: he faces the RIGHT (east) hedge, steps to it, presses the chalk on it, sets off with the arm out */
const methodSt = (t: number): St => {
  const [x, y] = WP(t), [x0] = WP(129), [x1] = WP(143), b = breath(t, 2, 0.3);
  const step = (a: number, c: number, base: number) => { const u = sm(a, c, t); return { fx: (lerp(x0, x1, u) - x) / S + base, lift: Math.sin(Math.PI * clamp((t - a) / (c - a))) * 20 }; };
  const n = step(131, 136, 16), f = step(135, 141, -14);
  const press = sm(133, 139, t), go = sm(143, 150, t);
  const p: PoseX = { hip: [2 + 8 * go, -H + 4 + b + 8 * go], lean: 4 + 6 * press + 8 * go, head: 14 * press - 6 * go, hN: [10, AR - 8], hF: [-8, AR - 9], fN: [n.fx, -n.lift], fF: [f.fx, -f.lift], elbow: 1 };
  const lp = linePt(t), on = handTo(p, false, x, y, [lp[0] + trem(t, 1.2, 3), lp[1]]);
  return { x, pose: { ...p, hN: lerpV(p.hN, on, press) }, flip: false };
};

/** MISDIRECT: peers through the gap at the gold gate light (both hands parting the leaves), slams his palm, head drops */
const peerSt = (t: number): St => {
  const [x, y] = WP(t), c = atXCentre(3, t), b = breath(t, 5, 0.5);
  const p: PoseX = { hip: [10, -H + 8 + b], lean: 20 + b, head: -8, hN: [0, 0], hF: [0, 0], fN: [30, 0], fF: [-22, 0], elbow: -1 };
  return { x, pose: { ...p, hN: handTo(p, false, x, y, [c[0] + 18, c[1] - 6]), hF: handTo(p, false, x, y, [c[0] - 14, c[1] - 4]) }, flip: false };
};
const SLAM = 395;
const slamSt = (t: number): St => {
  const [x, y] = WP(t), c = atXCentre(3, t), b = breath(t, 6, 0.6);
  const wind = sm(391, 394, t) * (1 - sm(394.5, SLAM, t)), hit = pulse(t, SLAM, 1, 4), sag = sm(396, 400, t);
  const p: PoseX = { hip: [4 + 6 * hit, -H + 6 + b + 6 * sag], lean: 12 + 10 * hit + 10 * sag, head: -4 - 8 * wind + 34 * sag, hN: [0, 0], hF: [-4, AR - 8], fN: [26, 0], fF: [-20, 0], elbow: 1 };
  const onWall = handTo(p, false, x, y, [c[0] + 14, c[1]]), back: V = [-30, -40];
  return { x, pose: { ...p, hN: lerpV(lerpV(onWall, back, wind), [12, AR - 6], sag * 0.7) }, flip: false };
};

/** out through the gate into the gold light: arms up */
const armsUpSt = (t: number): St => {
  const [x] = WP(t), b = breath(t, 7, 0.5), u = sm(508, 513, t);
  const p: PoseX = { hip: [0, -H + 3 + b * 2], lean: -6 + b, head: -26, hN: lerpV([20, AR - 10], [38, -128], u), hF: lerpV([-10, AR - 10], [-22, -132], u), fN: [22, 0], fF: [-24, 0], elbow: -1 };
  return { x, pose: p, flip: false };
};
// world.tsx gate: two leaves hinged at the posts (gx0 + 16, gx1 - 16), 49 px wide, swung north by (1 - closure) * 1.38 rad;
// while he holds it the closure is 0.28 * ease.out((t - 540) / 20). He stands in the opening against the EAST leaf's free
// edge (his back) and pushes the WEST leaf's free edge with both palms, so both leaves stay open.
const leafEnd = (t: number): V => {
  const c = 0.28 * ease.out(clamp((t - 540) / 20)), a = (1 - c) * 1.38, hx = MAZE_X0 + 3 * CELL + 16, gh = 128 * (1 - revealAt(t));
  return [hx + 49 * Math.cos(a), MAZE_Y0 - 49 * Math.sin(a) * tiltAt(t) - gh * 0.5];
};
/** braces his whole body against the closing gate (facing west, both palms on the west leaf's edge) */
const holdSt = (t: number): St => {
  const [x, y] = WP(t), k = sm(538, 560, t), tr = trem(t, 0.8 + 3.2 * k, 7), b = breath(t, 8, 0.55);
  const p: PoseX = { hip: [-4, -H + 18 + 4 * k + tr * 0.5], lean: 12 + 6 * k + tr + b, head: 4 + 8 * k, hN: [0, 0], hF: [0, 0], fN: [40, 0], fF: [-56 - 6 * k, 0], elbow: -1 };
  const le = leafEnd(t);
  return { x, pose: { ...p, hN: handTo(p, true, x, y, [le[0] + 2, le[1] - 4 + tr]), hF: handTo(p, true, x, y, [le[0] + 4, le[1] + 8 - tr]) }, flip: true, strain: 0.4 + 0.6 * k };
};
/** lets go, stumbles back from the gate (walking backwards, still facing it) */
const releaseSt = (t: number): St => {
  const [x] = WP(t), ph = phaseAt(t), v = speedPx(t);
  let p: PoseX = mixPose(gait(-ph, G_WALK), P_STAND(t, 3, -10), 1 - clamp(v / 1.5));
  p = { ...p, lean: p.lean - 8, head: -14, hN: lerpV([AR * 0.6, -20], [10, AR - 8], sm(583, 590, t)), hF: lerpV([AR * 0.6, -10], [-8, AR - 8], sm(583, 591, t)) };
  return { x, pose: p, flip: true };
};
const breatheSt = (t: number): St => {
  const [x] = WP(t), p = P_HANDS_KNEES(t, 9), fl = pulse(t, 600, 1, 5);
  return { x, pose: { ...p, head: p.head - 22 * fl, hip: [p.hip[0] - 6 * fl, p.hip[1]] }, flip: true };
};
const standSt = (t: number): St => { const [x] = WP(t); return { x, pose: P_STAND(t, 10, 8), flip: true }; };
/** 705-744: set at the start, ready to sprint (the run takes over at 742) */
const readySt = (t: number): St => {
  const [x] = WP(t), b = breath(t, 11, 0.3), k = sm(732, 742, t);
  const p: PoseX = { hip: [-6, -H + 22 + 6 * k + b], lean: 18 + 8 * k + b, head: -8, hN: [-34, AR - 34], hF: [40, AR - 40], fN: [34, 0], fF: [-36, 0], elbow: 1 };
  return { x, pose: p, flip: false };
};

const RUN = (t: number) => runSt(t);
const xPhases: Ph[] = [1, 2, 4].flatMap((i): Ph[] => [[DEAD[i].a + 1, xSt(i), 3], [DEAD[i].b - 3, RUN, 3]]);
const PHASES: Ph[] = ([
  [0, RUN],
  [49, xSt(0, 1), 4],
  [66, confSt(true, -14), 6], [80, confSt(false, -14), 6], [93, confSt(true, -10), 6], [104, confSt(false, 6, true), 6],
  [126, methodSt, 4],
  [149, RUN, 5],
  ...xPhases,
  [373, xSt(3), 3], [385, peerSt, 3], [391, slamSt, 2], [399, RUN, 3],
  [507, armsUpSt, 4], [519, RUN, 3], [525, holdSt, 4],
  [583, releaseSt, 3], [597, breatheSt, 5], [628, standSt, 10],
  [LOOP0, readySt], [742, RUN, 4],
] as Ph[]).sort((a, b) => a[0] - b[0]);

// ---------------------------------------------------------------- the figure
const LL = LEG - 1.5;
const fixLegs = (p: PoseX): PoseX => {
  const q = { ...p };
  for (const k of ["fN", "fF"] as const) {
    const f = q[k], dx = f[0] - q.hip[0], dy = f[1] - q.hip[1], dist = Math.hypot(dx, dy);
    if (dist <= LL) continue;
    if (Math.abs(dx) >= LL) q[k] = [q.hip[0] + (dx / dist) * LL, q.hip[1] + (dy / dist) * LL];
    else q.hip = [q.hip[0], Math.max(q.hip[1], f[1] - Math.sqrt(LL * LL - dx * dx))];
  }
  return q;
};
const opAt = (t: number) => (t < LOOP0 ? 1 - sm(699, LOOP0, t) : sm(LOOP0, 711, t));
let memoT = NaN, memoF: FigG | null = null;
const figAt = (t: number): FigG => {
  if (t === memoT && memoF) return memoF;
  const st = play(t, PHASES, S), [, y] = WP(t);
  const f: FigG = { id: "man", x: st.x, y, s: S, pose: fixLegs(st.pose), flip: st.flip, rot: 0, op: opAt(t), strain: clamp(st.strain ?? 0), vx: 0, z: 0, tone: "white" };
  memoT = t; memoF = f;
  return f;
};
const handW = (f: FigG): { hand: V; elb: V } => {
  const j = solveX(f.pose), d = f.flip ? -1 : 1, w = (p: V): V => [f.x + d * f.s * p[0], f.y + f.s * p[1]];
  return f.flip ? { hand: w(j.wF), elb: w(j.eF) } : { hand: w(j.wN), elb: w(j.eN) };
};

/** world chalk tip + whether it touches the hedge (the line on the WALK, the X strokes) */
export const atChalk = (t: number): { x: number; y: number; on: boolean } => {
  const { hand, elb } = handW(figAt(t)), ux = hand[0] - elb[0], uy = hand[1] - elb[1], l = Math.hypot(ux, uy) || 1;
  const onX = DEAD.some((D) => t >= D.f && t <= D.f + D.dur);
  const on = (t >= 142 && t < 498 && speedPx(t) > 4) || onX || (t >= 136 && t < 150);
  return { x: hand[0] + (ux / l) * 6.5, y: hand[1] + (uy / l) * 6.5, on };
};
/** world point of his palms on the gate leaf while he holds it (527-583), else null */
export const atGateGrip = (t: number): { x: number; y: number } | null => {
  if (t < 527 || t >= 584) return null;
  const f = figAt(t), j = solveX(f.pose), d = f.flip ? -1 : 1;
  return { x: f.x + (d * f.s * (j.wN[0] + j.wF[0])) / 2, y: f.y + (f.s * (j.wN[1] + j.wF[1])) / 2 };
};

const Chalk: React.FC<{ t: number; f: FigG }> = ({ t, f }) => {
  const { hand, elb } = handW(f), d = f.flip ? -1 : 1;
  const l = Math.hypot(hand[0] - elb[0], hand[1] - elb[1]) || 1, ux = (hand[0] - elb[0]) / l, uy = (hand[1] - elb[1]) / l;
  const a: V = [hand[0] - ux * 2, hand[1] - uy * 2], b: V = [hand[0] + ux * 6.5, hand[1] + uy * 6.5];
  const on = atChalk(t).on;
  return (
    <g opacity={f.op}>
      <circle cx={b[0]} cy={b[1]} r={on ? 6 : 4} fill={CHALK} opacity={on ? 0.4 : 0.18} filter="url(#sdf-shadow)" />
      <path d={`M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}`} stroke={CHALK} strokeWidth={3.2} strokeLinecap="round" />
      {on && [0, 1, 2].map((i) => {
        const age = (t * 0.7 + i / 3) % 1, h = hash(Math.floor(t * 0.7 + i / 3) * 7 + i);
        return <circle key={i} cx={b[0] - d * age * 10 + (h - 0.5) * 6} cy={b[1] + age * 9} r={1.3 * (1 - age) + 0.4} fill={CHALK} opacity={0.8 * (1 - age)} />;
      })}
    </g>
  );
};
const sweat = (t: number, f: FigG): Drop[] => {
  if (!((t >= 548 && t < 584) || (t >= 600 && t < 626))) return [];
  const h = headOf(f), out: Drop[] = [];
  for (let i = 0; i < 3; i++) {
    const per = 11, age = ((t + i * 4) % per) / per, n = Math.floor((t + i * 4) / per), r = hash(n * 13 + i);
    const ang = -Math.PI / 2 + (r - 0.5) * 2.2, sp = 14;
    out.push({ x: h.x + Math.cos(ang) * (h.r + sp * age), y: h.y + Math.sin(ang) * (h.r + sp * age) + 16 * age * age, r: 2.4, op: 1 - age, ang });
  }
  return out;
};

/** the ACTION TAKER (+ chalk in hand, contact shadow, floor label); scene draws it in the row slot atRow(t) */
export const ATLabel: React.FC<{ t: number }> = ({ t }) => {
  const f = figAt(t);
  if (f.op <= 0.01) return null;
  const k = cam(t).k, lop = t < 630 ? 1 - sm(624, 630, t) : t >= 715 ? sm(715, 721, t) : 0;
  const fs = 22 / Math.max(1, k);
  const xHide = 1 - sm(44, 50, t) * (1 - sm(76, 84, t)); // the X#1 close-up: the label would sit on the X
  if (lop * xHide <= 0.01) return null;
  return (
    <text x={f.x} y={f.y + 4 + fs} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={700} fontSize={fs} letterSpacing={fs * 0.09}
      fill="#ffffff" opacity={0.9 * lop * xHide * f.op} stroke="#05060b" strokeWidth={fs * 0.16} strokeOpacity={0.6} paintOrder="stroke">ACTION TAKER</text>
  );
};
export const AT: React.FC<{ t: number; noLabel?: boolean }> = ({ t, noLabel }) => {
  const f = figAt(t);
  if (f.op <= 0.01) return null;
  const k = cam(t).k, lop = t < 630 ? 1 - sm(624, 630, t) : t >= 715 ? sm(715, 721, t) : 0;
  const fs = 22 / Math.max(1, k);
  return (
    <g>
      <ellipse cx={f.x} cy={f.y + 1} rx={22} ry={5.5} fill="#000" opacity={0.38 * f.op} filter="url(#sdf-shadow)" />
      {!noLabel && lop > 0.01 && (
        <text x={f.x} y={f.y + 4 + fs} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={700} fontSize={fs} letterSpacing={fs * 0.09}
          fill="#ffffff" opacity={0.9 * lop * f.op} stroke="#05060b" strokeWidth={fs * 0.16} strokeOpacity={0.6} paintOrder="stroke">ACTION TAKER</text>
      )}
      {f.flip && <Chalk t={t} f={f} />}
      <FigureSD f={f} />
      {!f.flip && <Chalk t={t} f={f} />}
      <SweatSD drops={sweat(t, f)} />
    </g>
  );
};
/** row slot = floor of the feet's plan row (scene floors + clamps) */
export const atRow = (t: number): number => posCell(t)[1] + 0.5;
export const atHead = (t: number): { x: number; y: number; r: number } | null => { const f = figAt(t); return f.op > 0.05 ? headOf(f) : null; };
