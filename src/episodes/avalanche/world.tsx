// WHO SURVIVES TO THE TOP?  WORLD v8 (owned by agent WORLD). World coords (x right, y down), drawn inside the camera.
//   WorldBack:  dusk sky + stars + sun at dawn (screen-anchored), three parallax ranges + the valley far below, the HUGE mountain in profile:
//               the ICE CLIFF (serac, s 0..S1) with blue ice blocks, crevasses, layers and icicles, the CORNICE on its top (cracks 0-6,
//               breaks at 6, block falls 6-15, the stub erodes 30-100); the SUMMIT SHELF (snow, the gold SUCCESS TROPHY on a rock plinth,
//               drawn until 1095); the long rock + snow FACE below the LIP (ridges, gullies, snowpack, outcrops), TALENT's bare rock with
//               holds, OVERTHINKING's ledge, DISCIPLINE's anchor bolts, FEAR's small pine (shakes at the chunk hits ~665), the gold dawn light.
//   WorldFront: cornice chunks + powder, summit spindrift, blowing snow across the frame, cold valley haze, the dawn bloom.
// Pure functions of loopT(t): the last frame == frame 0 (cornice attached, night).
import React from "react";
import { V, hash, noise1 } from "../../kit/core";
import { camAt } from "./cam";
import { loopT, LOOP_AT, sm, B, SUMMIT, ANGLE, DOWN, OUT, S1, SW, SHELF_Y, LIP, TROPHY, surf, outAt, LEDGES, ANCHORS_S, FEAR_TREE_S, SPOT, SNOW, SNOW_DK, ROCK, GOLD, INK } from "./tl";
import { TREE_H, TREE_DIR, TROPHY_REST_C, T_SCALE } from "./castBottom";

const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const n1 = (v: number) => v.toFixed(1);
const pth = (a: V[], close = false) => "M" + a.map((p) => `${n1(p[0])} ${n1(p[1])}`).join(" L") + (close ? " Z" : "");
const hs = (i: number, s: number) => hash(i * 13.17 + s * 101.3);
const R = (i: number, s: number, a: number, b: number) => lerp(a, b, hs(i, s));
const TAN = Math.tan((ANGLE * Math.PI) / 180);
const IN: V = [-OUT[0], -OUT[1]];                                   // into the mountain (down-right) on the 55 deg slopes
const UPS: V = [-DOWN[0], -DOWN[1]];                                // up the slope
/** point at path distance s, offset o along the local surface normal (o > 0: into the air, o < 0: into the snow/rock/ice) */
const sp = (s: number, o = 0): V => { const p = surf(s), n = outAt(s); return [p[0] + n[0] * o, p[1] + n[1] * o]; };
const P1: V = surf(S1);                                            // foot of the serac = right end of the shelf
const S2 = S1 + SW;                                                 // the LIP (top of the face)
const yFace = (x: number) => SHELF_Y + (LIP[0] - x) * TAN;
const ySer = (x: number) => SUMMIT[1] + (SUMMIT[0] - x) * TAN;
const nearSpot = (s: number, d: number) => Object.values(SPOT).some((v) => Math.abs(v - s) < d);
const mod = (a: number, b: number) => ((a % b) + b) % b;

const XL = -3800, XR = 3600, YB = 7000;
const PLAT_X1 = 1620;                                               // flat plateau right of the serac top (groundY = 400)

// ===================================================================================================================== outline
/** the runout at the base: the 55 deg face bends into the valley floor below s ~ 4900 */
const RUNOUT: V[] = (() => {
  const a: V[] = []; let p = surf(4900);
  for (let i = 0; i <= 40; i++) {
    const u = i / 40, ang = lerp(ANGLE, 2, 1 - Math.pow(1 - u, 2.2)) * (Math.PI / 180);
    a.push(p); p = [p[0] - Math.cos(ang) * 30, p[1] + Math.sin(ang) * 30];
  }
  a.push([XL, a[a.length - 1][1] + 6]);
  return a.reverse();
})();
/** the face from s 4880 up to the LIP (x increasing) with the LEDGES cut in, then the flat shelf to P1 */
const FACE: V[] = (() => {
  const a: V[] = [];
  const led = [...LEDGES].sort((p, q) => p.x0 - q.x0);
  let li = 0;
  for (let s = 4880; s > S2; s -= 20) {
    const p = surf(s);
    while (li < led.length && p[0] >= led[li].x0) {
      const l = led[li]; const y0 = yFace(l.x0), y1 = yFace(l.x1);
      a.push([l.x0, y0], [l.x0 + 7, lerp(y0, l.y, 0.55)], [l.x0 + 3, l.y + 12], [l.x0, l.y + 3], [l.x0 + 3, l.y], [l.x1, l.y], [l.x1 - 2, lerp(l.y, y1, 0.5)], [l.x1, y1]);
      li++;
    }
    if (!led.some((l) => p[0] >= l.x0 && p[0] <= l.x1)) a.push(p);
  }
  a.push([LIP[0], LIP[1]]);
  return a;
})();
const SHELF: V[] = Array.from({ length: 11 }, (_, i) => [lerp(LIP[0], P1[0], i / 10), SHELF_Y] as V).slice(1);
const SERAC: V[] = (() => { const a: V[] = []; for (let s = S1 - 20; s >= 0; s -= 20) a.push(surf(s)); return a; })();
const BACK: V[] = (() => {
  const a: V[] = [[PLAT_X1, SUMMIT[1]]];
  for (let x = PLAT_X1 + 40; x <= XR; x += 40) { const u = x - PLAT_X1; a.push([x, SUMMIT[1] + u * 0.12 + u * u * 0.00018 + noise1(x / 90, 4) * 6 * cl(u / 200)]); }
  return a;
})();
const SNOW_TOP: V[] = [...RUNOUT, ...FACE, ...SHELF];
const TOP: V[] = [...SNOW_TOP, ...SERAC, ...BACK];
const D_TOP = pth(TOP);
const D_MASS = pth([...TOP, [XR, YB], [XL, YB]], true);
/** the ICE body: under the serac + the summit cap, down to an irregular base a little below the shelf level */
const ICE_BASE: V[] = (() => { const a: V[] = []; for (let x = P1[0] + 6; x <= XR; x += 30) a.push([x, SHELF_Y + 8 + cl((x - P1[0]) / 120) * (34 + noise1(x / 160, 5) * 26 + noise1(x / 40, 6) * 6) + (x - P1[0]) * 0.03]); return a; })();
const D_ICE = pth([P1, ...SERAC, ...BACK, ...ICE_BASE.slice().reverse()], true);

// ===================================================================================================================== rock interior
const ribbonNo = 0; void ribbonNo;
const STRATA: { d: string; dark: boolean }[] = (() => {
  const out: { d: string; dark: boolean }[] = [];
  let y = 1700, k = 0;
  const line = (y0: number, kk: number): V[] => { const a: V[] = []; for (let x = XL; x <= XR; x += 60) a.push([x, y0 + (x - 0) * -0.16 + noise1(x / 260, kk) * 26 + noise1(x / 70, kk + 9) * 6]); return a; };
  while (y < 6800) {
    const h = 40 + hs(k, 1) * 150; const a = line(y, k), b = line(y + h, k + 1);
    out.push({ d: pth([...a, ...b.reverse()], true), dark: k % 2 === 0 });
    y += h + 20 + hs(k, 2) * 120; k++;
  }
  return out;
})();
/** SPURS: ridges branching off the skyline (face + shelf) and off the ice base, descending down-RIGHT (herringbone): moonlit upper side
 *  holding snow along the crest, shadowed underside, snow gullies between */
type Spur = { lit: string; shade: string; snow: string; crest: string; gully: string; gw: number };
const every = (line: V[], d0: number, d1: number, xa: number, xb: number, seed: number): V[] => {
  const a: V[] = []; let acc = 0;
  for (let i = 1; i < line.length; i++) {
    const p = line[i], q = line[i - 1]; acc += Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (p[0] < xa || p[0] > xb) continue;
    if (acc > d0 + hs(a.length, seed) * (d1 - d0)) { a.push(p); acc = 0; }
  }
  return a;
};
const SKY_PTS: V[] = [...every(SNOW_TOP, 200, 320, -3000, P1[0], 9), ...every(ICE_BASE, 220, 340, P1[0] + 60, 3300, 19).map((p) => [p[0], p[1] + 10] as V)];
const SPURS: Spur[] = SKY_PTS.map((p0, i) => {
  const major = hs(i, 7) > 0.6;
  const a0 = 28 + hs(i, 1) * 18, a1 = a0 + 18 + hs(i, 2) * 22;
  const len = (major ? 1300 : 600) + hs(i, 3) * 900;
  const c: V[] = [[p0[0] + IN[0] * 14, p0[1] + IN[1] * 14]];
  for (let k = 1; k <= 22; k++) {
    const u = k / 22, ang = (lerp(a0, a1, u) * Math.PI) / 180, st = len / 22;
    const q = c[k - 1]; c.push([q[0] + Math.cos(ang) * st, q[1] + Math.sin(ang) * st + noise1(u * 7, i * 3) * 9]);
  }
  const hS = (major ? 150 : 90) + hs(i, 4) * 90, hL = 90 + hs(i, 5) * 110;
  const tap = (k: number) => Math.min(1, (k / 22) * 5 + 0.15) * (1 - Math.pow(k / 22, 3) * 0.6);
  const shadeLo = c.map((q, k) => [q[0] - 10 * tap(k), q[1] + hS * tap(k) * (0.75 + 0.5 * (noise1(k * 0.4, i + 11) * 0.5 + 0.5))] as V);
  const litHi = c.map((q, k) => [q[0] - hL * 0.45 * tap(k), q[1] - hL * tap(k) * (0.7 + 0.6 * (noise1(k * 0.35, i + 21) * 0.5 + 0.5))] as V);
  const nS = 15 + Math.floor(hs(i, 8) * 7);
  const snowHi = c.slice(0, nS).map((q, k) => { const u = k / nS; const w = (16 + hs(i, 6) * 26) * (1 - u * 0.8) * (0.4 + 0.9 * Math.abs(noise1(k * 0.7, i + 31))); return [q[0] - w * 0.5, q[1] - w] as V; });
  const g: V[] = shadeLo.slice(3).map((q, k) => [q[0] + 4, q[1] + 8 + noise1(k * 0.5, i + 41) * 5] as V);
  return { lit: pth([...c, ...litHi.slice().reverse()], true), shade: pth([...c, ...shadeLo.slice().reverse()], true), snow: pth([...c.slice(0, nS), ...snowHi.reverse()], true), crest: pth(c), gully: pth(g), gw: 6 + hs(i, 6) * 14 };
});
const D_SHELVES: string = (() => {
  const out: string[] = [];
  for (let i = 0; i < 46; i++) {
    const p0 = SKY_PTS[Math.floor(hs(i, 21) * SKY_PTS.length)];
    const x = p0[0] + 60 + hs(i, 22) * 500, y = p0[1] + 200 + hs(i, 23) * 900;
    const w = R(i, 24, 30, 90), h = R(i, 25, 5, 12), tilt = R(i, 26, -0.2, 0.1);
    const a: V[] = [];
    for (let k = 0; k <= 6; k++) { const u = k / 6; a.push([x + w * u, y + tilt * w * u - Math.sin(u * Math.PI) * h * 0.3]); }
    for (let k = 6; k >= 0; k--) { const u = k / 6; a.push([x + w * u, y + tilt * w * u + h * Math.sin(u * Math.PI) * (0.6 + hs(k, i) * 0.8)]); }
    out.push(pth(a, true));
  }
  return out.join(" ");
})();
const JOINTS: string = (() => {
  let d = "";
  for (let i = 0; i < 110; i++) {
    const s = R(i, 41, S2 + 40, 4900), dep = R(i, 42, 90, 2600);
    const p = surf(s); let x = p[0] + IN[0] * dep, y = p[1] + IN[1] * dep;
    const a: V[] = [[x, y]]; const len = R(i, 43, 40, 160);
    for (let k = 0; k < len; k += 14) { x += (hs(k, i + 3) - 0.62) * 12; y += 10 + hs(k, i + 4) * 6; a.push([x, y]); }
    d += pth(a) + " ";
  }
  return d;
})();

// ===================================================================================================================== snowpack (face + shelf + plateau) and the ice crust (serac)
const packOf = (seg: V[], layers: [number, number, number][]): string[] => {
  const nrm = seg.map((p, i) => { const a = seg[Math.max(0, i - 1)], b = seg[Math.min(seg.length - 1, i + 1)]; const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; return [-ty / l, tx / l] as V; });
  return layers.map(([dep, jit, seed]) => {
    const inner = seg.map((p, i) => { const d = dep * (1 + jit * noise1(i / 9, seed) + jit * 0.5 * noise1(i / 2.5, seed + 1)); return [p[0] + nrm[i][0] * d, p[1] + nrm[i][1] * d] as V; });
    return pth([...seg, ...inner.reverse()], true);
  });
};
const PACK_SNOW = packOf([...SNOW_TOP, P1], [[150, 0.45, 1], [105, 0.35, 2], [64, 0.3, 3], [30, 0.3, 4], [10, 0.4, 5]]);
const PACK_PLAT = packOf([SUMMIT, ...BACK], [[56, 0.6, 11], [34, 0.5, 12], [16, 0.4, 13], [7, 0.4, 14]]);
const PACK_O = [0.55, 0.7, 0.75, 0.8, 0.85];
const CRUST_SER = packOf([P1, ...SERAC, SUMMIT], [[22, 0.5, 21], [9, 0.5, 22]]);
const SASTRUGI: { d: string; light: boolean; w: number }[] = (() => {
  const out: { d: string; light: boolean; w: number }[] = [];
  for (let i = 0; i < 190; i++) {
    const s0 = R(i, 51, S1 + 20, 4880), len = R(i, 52, 40, 170), dep = R(i, 53, 6, 70);
    const a: V[] = [];
    for (let k = 0; k <= 6; k++) { const s = Math.min(4880, s0 + (len * k) / 6); a.push(sp(s, -dep - Math.sin((k / 6) * Math.PI) * R(i, 54, -4, 7))); }
    out.push({ d: pth(a), light: hs(i, 55) > 0.45, w: R(i, 56, 1, 2.6) });
  }
  return out;
})();
const OUTCROPS: { d: string; lit: string }[] = [2470, 3110, 3500, 3910, 4300, 4700, 4850].filter((s) => !nearSpot(s, 150)).map((s, i) => {
  const w = R(i, 61, 18, 40), h = R(i, 62, 8, 18);
  const a: V[] = [sp(s + w, -6), sp(s + w * 0.6, h * 0.55), sp(s + w * 0.15, h), sp(s - w * 0.3, h * 0.8), sp(s - w * 0.7, h * 0.35), sp(s - w, -6)];
  return { d: pth(a, true), lit: pth(a.slice(0, 4)) };
});
/** TALENT's bare rock with small holds (around SPOT.talent) */
const TAL = (() => {
  const s0 = SPOT.talent - 180, s1 = SPOT.talent + 170, dep = 64, seed = 7;
  const top: V[] = [], bot: V[] = [];
  for (let s = s0; s <= s1; s += 15) top.push(sp(s, 0));
  for (let s = s1; s >= s0; s -= 25) { const e = Math.min(1, Math.min(s - s0, s1 - s) / 90); bot.push(sp(s, -(8 + (dep - 8) * e) * (0.75 + 0.5 * (noise1(s / 60, seed) * 0.5 + 0.5)))); }
  const holds: { d: string; lit: string }[] = [];
  for (let s = s0 + 30, i = 0; s < s1 - 20; s += 30 * (0.7 + hs(i, seed) * 0.6), i++) {
    const w = 5 + hs(i, seed + 1) * 5, h = 4 + hs(i, seed + 2) * 4;
    const a: V[] = [sp(s + w, -1), sp(s + w * 0.2, h), sp(s - w * 0.6, h * 0.7), sp(s - w, -1)];
    holds.push({ d: pth(a, true), lit: pth(a.slice(1, 3)) });
  }
  let cracks = "";
  for (let i = 0; i < 7; i++) { const s = s0 + 20 + hs(i, seed + 5) * (s1 - s0 - 40), d0 = 2 + hs(i, seed + 6) * 8; cracks += pth([sp(s, -d0), sp(s - 6 - hs(i, seed + 7) * 10, -d0 - 14), sp(s - 2 - hs(i, seed + 8) * 14, -d0 - 30)]) + " "; }
  return { d: pth([...top, ...bot], true), edge: pth(top), holds, cracks };
})();

// ===================================================================================================================== the ICE CLIFF texture
/** serac blocks: slope-aligned ice slabs inside the ice body, lit top edge (facing the air), dark side */
const ICE_BLOCKS: { d: string; lit: string; light: boolean; o: number }[] = Array.from({ length: 12 }, (_, i) => {
  const s = R(i, 201, 520, S1 - 40), d = 220 + Math.pow(hs(i, 202), 1.2) * 600;
  const c = sp(s, -d), w = R(i, 203, 70, 190), h = R(i, 204, 40, 110), sk = R(i, 205, -0.25, 0.25);
  const at = (u: number, v: number): V => [c[0] + DOWN[0] * w * u + IN[0] * h * v + (hs(i * 7 + u * 3 + v, 206) - 0.5) * 10, c[1] + DOWN[1] * w * u + IN[1] * h * v + sk * w * u * 0.3];
  const q = [at(-0.5, -0.5), at(0.5, -0.5), at(0.5, 0.5), at(-0.5, 0.5)];
  return { d: pth(q, true), lit: pth([q[0], q[1]]), light: hs(i, 207) > 0.45, o: R(i, 208, 0.16, 0.36) };
});
/** crevasses: dark fractures from the surface into the ice */
/** fracture lines from the serac surface deep into the ice (each a polyline from the surface inward, bending down-slope) */
const CREVASSES_RAW: V[][] = Array.from({ length: 15 }, (_, k) => {
  const s = -40 + k * 130 + (k > 0 && k < 14 ? (hs(k, 211) - 0.5) * 50 : 0), bend = R(k, 213, -0.25, 0.1);
  const a: V[] = [];
  for (let j = 0; j <= 8; j++) { const u = j / 8; const b = sp(s + bend * 900 * u * u, -900 * u); a.push([b[0] + noise1(u * 4, k + 30) * 10, b[1]]); }
  return a;
});
/** the visible crevasses: dark wedges, wide at the surface, closing inside the ice */
const CREVASSES: { d: string; edge: string; w: number }[] = CREVASSES_RAW.slice(1, -1).map((a, k) => {
  const L = R(k, 212, 0.25, 0.55), w = R(k, 214, 8, 16), n = Math.max(2, Math.round(8 * L));
  const seg = a.slice(0, n + 1);
  const left = seg.map((p, j) => [p[0] - UPS[0] * w * (1 - j / n) * 0.5, p[1] - UPS[1] * w * (1 - j / n) * 0.5] as V);
  const right = seg.map((p, j) => [p[0] + UPS[0] * w * (1 - j / n) * 0.5, p[1] + UPS[1] * w * (1 - j / n) * 0.5] as V);
  return { d: pth([...left, ...right.reverse()], true), edge: pth(left), w };
});
/** serac SLABS: the ice between consecutive crevasses, alternately lit / shaded, fading with depth (a stack of tilted ice towers) */
const SLABS: { d: string; light: boolean; top: string }[] = (() => {
  const cut = (k: number) => { const c = CREVASSES_RAW[k]; return c; };
  const out: { d: string; light: boolean; top: string }[] = [];
  for (let k = 0; k < CREVASSES_RAW.length - 1; k++) {
    const a = cut(k), b = cut(k + 1);
    out.push({ d: pth([...a, ...b.slice().reverse()], true), light: k % 2 === 0, top: pth([a[0], b[0]]) });
  }
  return out;
})();
/** annual layers in the summit ice cap */
const ICE_LAYERS: string = (() => { let d = ""; for (let k = 0; k < 22; k++) { const y0 = 470 + k * 68 + hs(k, 221) * 20; const a: V[] = []; for (let x = 200; x <= XR; x += 60) a.push([x, y0 + (x - 1300) * 0.04 + noise1(x / 220, k + 40) * 14]); d += pth(a) + " "; } return d; })();
/** icicles hanging from the ice edge over the rock below */
const ICICLES: string = (() => {
  let d = "";
  ICE_BASE.forEach((p, i) => {
    if (i < 2) return;
    for (let j = 0; j < 2; j++) {
      const x = p[0] + j * 15 + (hs(i * 2 + j, 231) - 0.5) * 8, w = R(i * 2 + j, 232, 4, 11), L = 8 + Math.pow(hs(i * 2 + j, 233), 2.2) * 80;
      d += `M${n1(x - w / 2)} ${n1(p[1] - 2)} L${n1(x + w / 2)} ${n1(p[1] - 2)} L${n1(x + (hs(i, 234) - 0.5) * 3)} ${n1(p[1] + L)} Z `;
    }
  });
  return d;
})();
const ICE_GLINTS = Array.from({ length: 40 }, (_, i) => ({ p: sp(R(i, 241, 20, S1 - 20), -R(i, 242, 4, 260)), r: R(i, 243, 1.2, 3), ph: hs(i, 244) * 6.28 }));

// ===================================================================================================================== OVERTHINKING's ledge, anchors, FEAR's tree
const Ledges: React.FC = () => (
  <g>
    {LEDGES.map((l, i) => (
      <g key={i}>
        <path d={pth([[l.x0 + 1, l.y + 4], [l.x0 + 5, l.y + 18], [l.x0 + 9, l.y + 40]])} fill="none" stroke="#0a0c12" strokeWidth={4} opacity={0.6} />
        <path d={pth([[l.x0 - 3, l.y + 3], [l.x0 - 1, l.y - 3], [l.x0 + 20, l.y - 4], [l.x1 - 20, l.y - 3], [l.x1 + 1, l.y - 2], [l.x1 + 1, l.y + 6], [l.x0 + 10, l.y + 7]], true)} fill={SNOW} />
        <path d={pth([[l.x0 - 1, l.y - 3], [l.x1, l.y - 2.5]])} fill="none" stroke="#c2cee0" strokeWidth={2} />
        <path d={pth([[l.x1 - 2, l.y - 6], [l.x1 - 1, yFace(l.x1) + 8]])} fill="none" stroke="#11141c" strokeWidth={5} opacity={0.55} />
      </g>
    ))}
  </g>
);
const ANG_DOWN = (Math.atan2(DOWN[1], DOWN[0]) * 180) / Math.PI;
const Anchors: React.FC = () => (
  <g>
    {ANCHORS_S.map((s, i) => {
      const L = LEDGES.find((l) => { const x = surf(s)[0]; return x >= l.x0 && x <= l.x1; });
      const lift = L ? L.y - surf(s)[1] : 0;
      const p = sp(s, 1.5), r = sp(s - 7, 9);
      return (
        <g key={i} transform={lift ? `translate(0 ${n1(lift)})` : undefined}>
          <path d={pth([sp(s + 16, -3), sp(s + 8, 4), sp(s - 6, 5), sp(s - 18, 2), sp(s - 20, -4), sp(s - 4, -9), sp(s + 12, -7)], true)} fill="#2e2d36" />
          <path d={pth([sp(s + 16, -3), sp(s + 8, 4), sp(s - 6, 5), sp(s - 18, 2)])} fill="none" stroke="#8790a6" strokeWidth={1.6} />
          <g transform={`translate(${n1(p[0])} ${n1(p[1])}) rotate(${n1(ANG_DOWN)})`}><rect x={-6} y={-3} width={12} height={5} rx={1.5} fill="#7e8794" stroke="#1a1d24" strokeWidth={1} /></g>
          <circle cx={r[0]} cy={r[1]} r={7} fill="none" stroke="#1a1d24" strokeWidth={5.5} />
          <circle cx={r[0]} cy={r[1]} r={7} fill="none" stroke="#d6dee9" strokeWidth={3} />
          <circle cx={r[0] - 2} cy={r[1] - 3} r={1.2} fill="#ffffff" opacity={0.9} />
        </g>
      );
    })}
  </g>
);
/** FEAR's small pine (matches castBottom): trunk base at surf(FEAR_TREE_S), straight along TREE_DIR for TREE_H; FEAR hangs on its air
 *  side holding trunk(0.5..0.62), so the branches sit mostly ABOVE him (u >= 0.68). The crown (u > 0.66) shakes at the chunk hits; the
 *  lower trunk he holds stays put. */
const TB: V = surf(FEAR_TREE_S);
const trunkAt = (u: number): V => [TB[0] + TREE_DIR[0] * TREE_H * u, TB[1] + TREE_DIR[1] * TREE_H * u];
/** world point of the tree's base (roots) */
export const treeBase = (): V => [TB[0], TB[1]];
/** world point of the tree's top (unshaken) = base + TREE_DIR * TREE_H */
export const treeTop = (): V => trunkAt(1);
const TNRM: V = [-TREE_DIR[1], TREE_DIR[0]];                         // perpendicular to the trunk (points right/face side)
const CROWN_U = 0.66;
const trunkPoly = (u0: number, u1: number, w0: number, w1: number): string => {
  const a = trunkAt(u0), b = trunkAt(u1);
  return pth([[a[0] - TNRM[0] * w0, a[1] - TNRM[1] * w0], [b[0] - TNRM[0] * w1, b[1] - TNRM[1] * w1], [b[0] + TNRM[0] * w1, b[1] + TNRM[1] * w1], [a[0] + TNRM[0] * w0, a[1] + TNRM[1] * w0]], true);
};
const D_TRUNK_LO = trunkPoly(-0.02, CROWN_U + 0.02, 9, 5.5);
const D_TRUNK_HI = trunkPoly(CROWN_U, 1.0, 5.5, 1.2);
/** drooping pine tiers: [u along trunk, length air side (left), length face side (right)] */
const TIERS: [number, number, number][] = [[0.42, 0, 34], [0.7, 84, 58], [0.79, 70, 48], [0.87, 54, 38], [0.94, 36, 24], [0.99, 18, 12]];
const BRANCHES: { d: string; snow: string; crown: boolean }[] = (() => {
  const out: { d: string; snow: string; crown: boolean }[] = [];
  TIERS.forEach(([u, lenL, lenR], k) => {
    const c = trunkAt(u);
    ([[-1, lenL], [1, lenR]] as [number, number][]).forEach(([side, len0]) => {
      if (len0 <= 0) return;
      const len = len0 * (0.9 + hs(k * 2 + (side + 1) / 2, 301) * 0.2);
      const pts: V[] = [c];
      for (let j = 1; j <= 5; j++) { const v = j / 5; pts.push([c[0] + side * len * v, c[1] + 4 + v * v * 16 - (j % 2 ? 6 : 0)]); }
      const tip: V = [c[0] + side * len, c[1] + 20 + len * 0.1];
      const under: V[] = []; for (let j = 5; j >= 0; j--) { const v = j / 5; under.push([c[0] + side * len * v * 0.95, c[1] + 12 + v * 20 + (j % 2 ? 4 : 0)]); }
      out.push({ d: pth([...pts, tip, ...under], true), snow: pth([[c[0] + side * 4, c[1] + 1], [c[0] + side * len * 0.55, c[1] + 2], [c[0] + side * len * 0.9, c[1] + 12], [c[0] + side * len * 0.5, c[1] + 7]], true), crown: u >= CROWN_U });
    });
  });
  return out;
})();
/** crown sway (deg, about trunk(CROWN_U)): a gentle breeze, trembling while FEAR screams, kicks at the chunk hits 659/665/671 */
const crownAngle = (tt: number) => {
  let a = 1.2 * Math.sin(tt * 0.05);
  if ((tt >= 110 && tt <= 195) || (tt >= 640 && tt <= 690)) a += 1.8 * Math.sin(tt * 2.1);
  for (const [h, amp] of [[659, 8], [665, 12], [671, 8]] as [number, number][]) { const k = tt - h; if (k >= 0 && k < 40) a += amp * Math.exp(-k / 8) * Math.sin(k * 1.35); }
  return a;
};
const Tree: React.FC<{ tt: number }> = ({ tt }) => {
  const pc = trunkAt(CROWN_U), ang = crownAngle(tt);
  return (
    <g>
      {/* the crack it grows from + roots */}
      <path d={pth([sp(FEAR_TREE_S - 46, -3), sp(FEAR_TREE_S - 20, -8), sp(FEAR_TREE_S, -4), sp(FEAR_TREE_S + 22, -9), sp(FEAR_TREE_S + 50, -4)])} fill="none" stroke="#0a0b10" strokeWidth={3} />
      <path d={pth([TB, sp(FEAR_TREE_S - 22, 3), sp(FEAR_TREE_S - 40, -2)])} fill="none" stroke="#3a2e26" strokeWidth={3.4} strokeLinecap="round" />
      <path d={pth([TB, sp(FEAR_TREE_S + 18, 3), sp(FEAR_TREE_S + 36, -1)])} fill="none" stroke="#3a2e26" strokeWidth={2.8} strokeLinecap="round" />
      <path d={D_TRUNK_LO} fill="#4a3a2e" stroke="#120e0c" strokeWidth={2} strokeLinejoin="round" />
      {BRANCHES.filter((b) => !b.crown).map((b, i) => <g key={"l" + i}><path d={b.d} fill="#253530" stroke="#0c1210" strokeWidth={1.6} strokeLinejoin="round" /><path d={b.snow} fill={SNOW} opacity={0.85} /></g>)}
      <g transform={`rotate(${n1(ang)} ${n1(pc[0])} ${n1(pc[1])})`}>
        <path d={D_TRUNK_HI} fill="#4a3a2e" stroke="#120e0c" strokeWidth={2} strokeLinejoin="round" />
        {BRANCHES.filter((b) => b.crown).map((b, i) => <path key={i} d={b.d} fill="#253530" stroke="#0c1210" strokeWidth={1.6} strokeLinejoin="round" />)}
        {BRANCHES.filter((b) => b.crown).map((b, i) => <path key={"s" + i} d={b.snow} fill={SNOW} opacity={0.85} />)}
        {(() => { const tp = trunkAt(1); return <path d={pth([[tp[0] - 6, tp[1] + 14], [tp[0], tp[1] - 8], [tp[0] + 6, tp[1] + 14]], true)} fill="#253530" stroke="#0c1210" strokeWidth={1.4} />; })()}
      </g>
    </g>
  );
};

// ===================================================================================================================== the SUCCESS trophy on its plinth (world draws it until B.trophy[0]; CAST-BOTTOM after)
const TX = TROPHY[0], TY = TROPHY[1];
const PL_W = 136, PL_TOP = TROPHY_REST_C[1] + 63 * T_SCALE, PL_H = TY - PL_TOP;   // plinth top = the trophy's base bottom (~40 px up)
const Plinth: React.FC<{ dawn: number }> = ({ dawn }) => (
  <g>
    <ellipse cx={TX + 8} cy={TY + 2} rx={86} ry={7} fill="#05060a" opacity={0.5} />
    <path d={pth([[TX - PL_W / 2, TY + 4], [TX - PL_W / 2 + 2, PL_TOP + 6], [TX - PL_W / 2 + 10, PL_TOP], [TX + PL_W / 2 - 8, PL_TOP + 1], [TX + PL_W / 2, PL_TOP + 8], [TX + PL_W / 2 - 1, TY + 4]], true)} fill="#3a3843" stroke="#0e0e13" strokeWidth={2.5} strokeLinejoin="round" />
    <path d={pth([[TX - PL_W / 2 + 4, PL_TOP + 5], [TX - PL_W / 2 + 10, PL_TOP + 1], [TX + PL_W / 2 - 8, PL_TOP + 2]])} fill="none" stroke={dawn > 0.01 ? "#ffd27a" : "#8a93a8"} strokeWidth={2.4} />
    {/* the engraved gold plaque */}
    <rect x={TX - 56} y={PL_TOP + PL_H * 0.16} width={112} height={PL_H * 0.66} rx={3} fill="url(#avw-goldh)" stroke="#2a1d06" strokeWidth={2} />
    <text x={TX} y={PL_TOP + PL_H * 0.16 + PL_H * 0.66 * 0.5 + 7} textAnchor="middle" fontFamily='"Segoe UI", Arial, sans-serif' fontWeight={900} fontSize={20} letterSpacing={2} fill="#2a1d06">SUCCESS</text>
    <path d={pth([[TX + 30, TY + 4], [TX + 46, TY - 6], [TX + 70, TY + 4]], true)} fill={SNOW} />
  </g>
);
/** the trophy at rest: the SAME drawing as castBottom's (cup centre TROPHY_REST_C, scale T_SCALE) so the hand-off at 1108 is seamless */
const Trophy: React.FC<{ tt: number; dawn: number }> = ({ tt, dawn }) => {
  const c = TROPHY_REST_C, gl = 0.35 + 0.65 * dawn;
  const k = mod(tt, 70) / 70, tw = Math.max(0, Math.sin(k * Math.PI)) * gl, r = 10 + 8 * dawn;
  const sx = c[0] + 30, sy = c[1] - 44;
  return (
    <g>
      <circle cx={c[0]} cy={c[1]} r={170} fill="url(#avw-bloom)" opacity={0.25 + 0.75 * dawn} />
      <g transform={`translate(${n1(c[0])} ${n1(c[1])}) scale(${T_SCALE})`}>
        <circle r={90} fill={GOLD} opacity={0.18 * (0.3 + 0.7 * dawn)} />
        <path d="M-30 -24 C-58 -26 -58 14 -26 16" fill="none" stroke={INK} strokeWidth={11} />
        <path d="M30 -24 C58 -26 58 14 26 16" fill="none" stroke={INK} strokeWidth={11} />
        <path d="M-30 -24 C-58 -26 -58 14 -26 16" fill="none" stroke="#e8b13a" strokeWidth={6} />
        <path d="M30 -24 C58 -26 58 14 26 16" fill="none" stroke="#e8b13a" strokeWidth={6} />
        <path d="M-34 -36 L34 -36 C34 4 22 24 0 28 C-22 24 -34 4 -34 -36 Z" fill={GOLD} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
        <path d="M-22 -30 C-22 -2 -14 12 -4 18" fill="none" stroke="#fff3c2" strokeWidth={4} strokeLinecap="round" opacity={0.85} />
        <rect x={-6} y={27} width={12} height={16} fill="#e8b13a" stroke={INK} strokeWidth={3} />
        <rect x={-24} y={42} width={48} height={12} rx={3} fill={GOLD} stroke={INK} strokeWidth={3} />
        <rect x={-31} y={53} width={62} height={10} rx={3} fill="#c7922a" stroke={INK} strokeWidth={3} />
        <text x={0} y={-8} textAnchor="middle" fontFamily='"Segoe UI", Arial, sans-serif' fontWeight={900} fontSize={11} fill="#7a4f0c" letterSpacing={0.5}>SUCCESS</text>
      </g>
      <path d={`M${n1(sx - r)} ${n1(sy)} L${n1(sx)} ${n1(sy - 2)} L${n1(sx + r)} ${n1(sy)} L${n1(sx)} ${n1(sy + 2)} Z M${n1(sx)} ${n1(sy - r)} L${n1(sx + 2)} ${n1(sy)} L${n1(sx)} ${n1(sy + r)} L${n1(sx - 2)} ${n1(sy)} Z`} fill="#ffffff" opacity={tw} />
    </g>
  );
};

// ===================================================================================================================== the CORNICE (top of the serac)
const CRBREAK = 6;
const CORN_CREST: V[] = [[1640, 401], [1590, 396], [1540, 387], [1490, 375], [1440, 362], [1395, 350], [1350, 340], [1310, 334], [1286, 333]];
const BLOCK_TOP: V[] = [[1286, 333], [1256, 333], [1226, 337], [1198, 345], [1176, 356], [1160, 369], [1154, 381], [1158, 390]];
const BLOCK_UNDER: V[] = [[1170, 395], [1192, 398], [1216, 400], [1238, 404], [1256, 409], [1266, 414]];
const BREAK_LINE: V[] = [[1286, 333], [1279, 345], [1286, 357], [1277, 369], [1283, 382], [1273, 394], [1276, 404], [1266, 414]];
const STUB_UNDER: V[] = [[1266, 414], [1278, 417], [1286, 420]];
const SEAT: V[] = [[1300, 416], [1640, 416]];
const D_CORNICE = pth([...CORN_CREST, ...BLOCK_TOP.slice(1), ...BLOCK_UNDER, ...STUB_UNDER.slice(1), ...SEAT], true);
const low = (a: V[], k: number): V[] => a.map((p) => (p[1] < 400 ? [p[0], 400 - (400 - p[1]) * (1 - 0.72 * k)] : p) as V);
const stubD = (k: number) => pth([...low(CORN_CREST, k), ...low(BREAK_LINE.slice(1), k), ...STUB_UNDER.slice(1), ...SEAT], true);
const BLOCK: V[] = [...BLOCK_TOP, ...BLOCK_UNDER, ...BREAK_LINE.slice().reverse().slice(0, -1)];
const BLOCK_C: V = [1218, 372];
const BALL15: V = (() => { const p = surf(40); return [p[0] + OUT[0] * 28, p[1] + OUT[1] * 28]; })();
const D_BLOCK_LOCAL = pth(BLOCK.map((p) => [p[0] - BLOCK_C[0], p[1] - BLOCK_C[1]] as V), true);
const CRACKS2: V[][] = [
  [[1284, 338], [1304, 345], [1326, 342], [1350, 351], [1378, 354], [1404, 364], [1436, 372], [1466, 383]],
  [[1280, 363], [1262, 367], [1242, 363], [1222, 370], [1200, 368], [1182, 375]],
  [[1281, 386], [1300, 390], [1322, 386], [1344, 394], [1368, 392]],
];
const partial = (a: V[], u: number): V[] => {
  if (u <= 0) return [];
  const L: number[] = [0]; for (let i = 1; i < a.length; i++) L.push(L[i - 1] + Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]));
  const tgt = L[L.length - 1] * cl(u); const out: V[] = [a[0]];
  for (let i = 1; i < a.length; i++) { if (L[i] <= tgt) out.push(a[i]); else { const f = (tgt - L[i - 1]) / (L[i] - L[i - 1]); out.push([lerp(a[i - 1][0], a[i][0], f), lerp(a[i - 1][1], a[i][1], f)]); break; } }
  return out;
};
const Cornice: React.FC<{ tt: number; dawn: number }> = ({ tt, dawn }) => {
  const broken = tt >= CRBREAK;
  const grow = tt < 0 ? 0 : 0.22 + 0.78 * sm(0, 5.5, tt);
  const g2 = tt < 0 ? 0 : sm(0.5, 6, tt);
  const ero = sm(30, 100, tt);
  return (
    <g>
      <path d={broken ? stubD(ero) : D_CORNICE} fill="url(#avw-cornice)" />
      <path d={pth(broken ? low(CORN_CREST, ero) : [...CORN_CREST, ...BLOCK_TOP.slice(1)])} fill="none" stroke="#c4d0e2" strokeWidth={2.4} opacity={0.85} strokeLinecap="round" />
      {!broken && <path d={pth([...BLOCK_TOP.slice(4), ...BLOCK_UNDER, ...STUB_UNDER.slice(1), [1296, 404], [1262, 396], [1228, 388], [1196, 380], [1172, 374]], true)} fill="#5f7088" opacity={0.75} />}
      {broken && <path d={pth([...low(BREAK_LINE.slice(3), ero), ...STUB_UNDER.slice(1), [1296, 404], [1284, 392]], true)} fill="#5f7088" opacity={0.6} />}
      {broken && <path d={pth(low(BREAK_LINE, ero).map((p) => [p[0] + 3, p[1]] as V))} fill="none" stroke="#5d6f8a" strokeWidth={4} opacity={0.6} />}
      {broken && <path d={pth(low(BREAK_LINE, ero))} fill="none" stroke="#e2e9f3" strokeWidth={2} opacity={0.75} />}
      {!broken && grow > 0 && <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={pth(partial(BREAK_LINE, grow))} stroke="#0c1220" strokeWidth={4.2} />
        <path d={pth(partial(BREAK_LINE, grow).map((p) => [p[0] - 1.6, p[1] - 0.6] as V))} stroke="#e8eef6" strokeWidth={0.9} opacity={0.7} />
        {CRACKS2.map((c, i) => g2 > i * 0.18 && <path key={i} d={pth(partial(c, (g2 - i * 0.18) / (1 - i * 0.18)))} stroke="#101828" strokeWidth={2.8 - i * 0.5} />)}
      </g>}
      {broken && tt < 15 && (() => {
        const u = (tt - CRBREAK) / (15 - CRBREAK), e = u * u;
        const x = lerp(BLOCK_C[0], BALL15[0], e), y = lerp(BLOCK_C[1], BALL15[1], e) - Math.sin(u * Math.PI) * 4;
        return (
          <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(-80 * e)}) scale(${lerp(1, 0.55, e).toFixed(3)})`} opacity={1 - sm(12, 15, tt) * 0.6}>
            <path d={D_BLOCK_LOCAL} fill="url(#avw-cornice)" stroke="#2a3348" strokeWidth={1.5} />
            <path d={pth(BLOCK_TOP.map((p) => [p[0] - BLOCK_C[0], p[1] - BLOCK_C[1]] as V))} fill="none" stroke="#c4d0e2" strokeWidth={2} />
          </g>
        );
      })()}
      {dawn > 0.01 && <path d={pth(low(CORN_CREST, ero))} fill="none" stroke={GOLD} strokeWidth={3} opacity={0.8 * dawn} strokeLinecap="round" />}
    </g>
  );
};
const CHUNKS = Array.from({ length: 12 }, (_, i) => ({
  x0: 1262 + hs(i, 81) * 16, y0: 362 + hs(i, 82) * 44, vx: -1.8 + hs(i, 83) * 2.4, vy: -1.2 + hs(i, 84) * 1.6, r: 2 + Math.pow(hs(i, 85), 1.6) * 6, d: hs(i, 86) * 3,
}));
const Chunks: React.FC<{ tt: number }> = ({ tt }) => {
  if (tt < CRBREAK || tt > 26) return null;
  return (
    <g>
      {[0, 1, 2, 3].map((j) => {
        const k = tt - CRBREAK - j * 1.5; if (k < 0) return null; const u = k / 16; if (u > 1) return null;
        return <circle key={j} cx={1262 - j * 14 - u * 30} cy={384 + j * 6 - u * 10} r={14 + 46 * (1 - Math.pow(1 - u, 3)) * (0.7 + j * 0.15)} fill="url(#avw-puff)" opacity={(1 - u) * 0.9} />;
      })}
      {CHUNKS.map((c, i) => {
        const k = tt - CRBREAK - c.d; if (k < 0) return null;
        const x = c.x0 + c.vx * k, y = c.y0 + c.vy * k + 0.45 * k * k;
        const yy = Math.min(y, ySer(x) - c.r), o = 1 - cl((k - 12) / 8);
        return <g key={i} opacity={o} transform={`translate(${n1(x)} ${n1(yy)}) rotate(${n1(k * 30 * (hs(i, 87) - 0.5))})`}>
          <path d={`M${n1(-c.r)} ${n1(c.r * 0.3)} L${n1(-c.r * 0.3)} ${n1(-c.r * 0.8)} L${n1(c.r)} ${n1(-c.r * 0.2)} L${n1(c.r * 0.4)} ${n1(c.r * 0.8)} Z`} fill="#a9b8ce" stroke="#4a5a74" strokeWidth={0.8} />
        </g>;
      })}
    </g>
  );
};

// ===================================================================================================================== parallax
const REF = { cx: -72, cy: 1814, z: 0.62 };                         // mid-reveal (frame 74): far layers designed as seen from here
const parT = (t: number, d: number) => {
  const c = camAt(t); const k = (REF.z * Math.pow(c.z / REF.z, 1 - d)) / c.z;
  const ax = REF.cx + (c.cx - REF.cx) * (1 - d), ay = REF.cy + (c.cy - REF.cy) * (1 - d);
  return `translate(${n1(c.cx)} ${n1(c.cy)}) scale(${k.toFixed(5)}) translate(${n1(-ax)} ${n1(-ay)})`;
};
const scrT = (t: number) => { const c = camAt(t); return `translate(${n1(c.cx)} ${n1(c.cy)}) scale(${(1 / c.z).toFixed(5)}) translate(-540 -960)`; };
const range = (x0: number, x1: number, base: number, top: number, amp: number, sc: number, seed: number): { d: string; caps: string; rim: string } => {
  const a: V[] = [];
  for (let x = x0; x <= x1; x += 24) {
    const ridge = noise1(x / sc, seed) * 0.5 + 0.5, sharp = Math.abs(noise1(x / (sc * 0.35), seed + 2));
    a.push([x, top + (1 - ridge) * amp - sharp * amp * 0.45 + noise1(x / 18, seed + 5) * amp * 0.03]);
  }
  const capH = amp * 0.35, lim = top + amp * 0.75;
  const caps: string[] = []; let run: V[] = [];
  const flush = () => { if (run.length > 2) caps.push(pth([...run, ...run.slice().reverse().map((p) => [p[0], p[1] + capH * (0.35 + 0.65 * Math.abs(noise1(p[0] / 40, seed + 7))) * cl((lim - p[1]) / (amp * 0.4))] as V)], true)); run = []; };
  a.forEach((p) => { if (p[1] < lim) run.push(p); else flush(); }); flush();
  return { d: pth([...a, [x1, base], [x0, base]], true), caps: caps.join(" "), rim: pth(a) };
};
const FAR = range(-2600, 2200, 4400, 2700, 540, 300, 11);
const MID = range(-2600, 2200, 4800, 3150, 440, 220, 23);
const NEAR = range(-3000, 2600, 5400, 3560, 340, 160, 37);

// ===================================================================================================================== defs
const lg = (id: string, x1: number, y1: number, x2: number, y2: number, stops: [number, string, number][]) => (
  <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>
    {stops.map(([o, c, a], i) => <stop key={i} offset={o} stopColor={c} stopOpacity={a} />)}
  </linearGradient>
);
const rgd = (id: string, stops: [number, string, number][]) => (
  <radialGradient id={id}>{stops.map(([o, c, a], i) => <stop key={i} offset={o} stopColor={c} stopOpacity={a} />)}</radialGradient>
);
export const AVWorldDefs: React.FC = () => (
  <defs>
    <clipPath id="avw-mass"><path d={D_MASS} /></clipPath>
    <clipPath id="avw-ice"><path d={D_ICE} /></clipPath>
    {lg("avw-sky", 0, 0, 0, 1920, [[0, "#02040b", 1], [0.35, "#071027", 1], [0.7, "#0f1d3e", 1], [0.9, "#1a2d55", 1], [1, "#22385f", 1]])}
    {lg("avw-skydawn", 0, 0, 0, 1920, [[0, "#141a3c", 1], [0.35, "#3a2f58", 1], [0.55, "#8a4f5c", 1], [0.72, "#e0874a", 1], [0.86, "#ffc46a", 1], [1, "#ffe0a0", 1]])}
    {lg("avw-rock", 0, 1700, 0, 5600, [[0, "#3b3c48", 1], [0.1, ROCK, 1], [0.45, "#1d1c24", 1], [0.8, "#121218", 1], [1, "#0b0c12", 1]])}
    {lg("avw-ice", 0, 300, 0, 2000, [[0, "#78a4cf", 1], [0.25, "#5684b4", 1], [0.7, "#335f8e", 1], [1, "#1d3a62", 1]])}
    {lg("avw-litfacet", 0, 1700, 0, 5200, [[0, "#5a6078", 0.6], [0.5, "#3c4052", 0.45], [1, "#23252f", 0.3]])}
    {lg("avw-cornice", 0, 330, 0, 420, [[0, "#c3cfe1", 1], [0.45, "#a9b9d0", 1], [0.8, SNOW, 1], [1, "#8d9fba", 1]])}
    {lg("avw-deep", 0, 3000, 0, 5400, [[0, "#05070c", 0], [1, "#05070c", 0.65]])}
    {lg("avw-faraway", 0, 2600, 0, 4400, [[0, "#2a3a5e", 1], [1, "#17223c", 1]])}
    {lg("avw-midrange", 0, 3100, 0, 4800, [[0, "#1d2a46", 1], [1, "#0f1830", 1]])}
    {lg("avw-nearrange", 0, 3500, 0, 5400, [[0, "#0d1426", 1], [1, "#070a14", 1]])}
    <linearGradient id="avw-hazeband" x1={0} y1={0} x2={0} y2={1}><stop offset={0} stopColor="#5d74a0" stopOpacity={0} /><stop offset={0.6} stopColor="#5d74a0" stopOpacity={0.22} /><stop offset={1} stopColor="#6d86b4" stopOpacity={0.35} /></linearGradient>
    <linearGradient id="avw-goldh" x1={0} y1={0} x2={1} y2={0}><stop offset={0} stopColor="#7a5410" /><stop offset={0.28} stopColor="#e2b240" /><stop offset={0.45} stopColor="#ffe48a" /><stop offset={0.7} stopColor="#c8962a" /><stop offset={1} stopColor="#6e4a0e" /></linearGradient>
    {lg("avw-valleyfog", 0, 3900, 0, 5400, [[0, "#6c82a6", 0], [0.55, "#6c82a6", 0.12], [1, "#7b93ba", 0.22]])}
    {lg("avw-goldface", 0, 300, 0, 2700, [[0, GOLD, 0.75], [0.45, "#ffa94a", 0.4], [1, "#ff9a3c", 0]])}
    {lg("avw-goldmass", 0, 330, 0, 2500, [[0, "#ffc060", 0.3], [1, "#ff9a3c", 0]])}
    {rgd("avw-moon", [[0, "#9cb6e0", 0.22], [0.5, "#7f9cc8", 0.08], [1, "#7f9cc8", 0]])}
    {rgd("avw-star", [[0, "#ffffff", 1], [0.3, "#dfe8ff", 0.5], [1, "#dfe8ff", 0]])}
    {rgd("avw-sun", [[0, "#fffbe8", 1], [0.12, "#fff1c4", 1], [0.2, "#ffd77a", 0.75], [0.45, "#ffab4a", 0.3], [1, "#ff8a3c", 0]])}
    {rgd("avw-bloom", [[0, "#ffd77a", 0.45], [0.4, "#ffb04a", 0.14], [1, "#ff9a3c", 0]])}
    {rgd("avw-puff", [[0, "#c6d2e4", 0.75], [0.55, "#9fb0c8", 0.3], [1, "#9fb0c8", 0]])}
    {rgd("avw-wisp", [[0, "#b9c7dc", 0.5], [1, "#b9c7dc", 0]])}
    {rgd("avw-dark", [[0, "#000", 0.5], [1, "#000", 0]])}
  </defs>
);

// ===================================================================================================================== sky + far ranges
const STARS = Array.from({ length: 110 }, (_, i) => ({ x: hs(i, 1) * 1080, y: Math.pow(hs(i, 2), 1.4) * 1500, r: 0.7 + Math.pow(hs(i, 3), 3) * 2.2, b: 0.25 + hs(i, 4) * 0.65, ph: hs(i, 5) * 6.28 }));
/** the sun: screen-anchored, LEFT of the serac (which fills the right side of the summit shot), rising through the dawn */
const sunPos = (tt: number): V => [300, lerp(1420, 860, sm(B.dawn[0], B.dawn[1] + 60, tt))];
const Sky: React.FC<{ t: number; tt: number; dawn: number }> = ({ t, tt, dawn }) => {
  const [sx, sy] = sunPos(tt);
  return (
    <g transform={scrT(t)}>
      <rect x={-200} y={-200} width={1480} height={2320} fill="url(#avw-sky)" />
      <ellipse cx={160} cy={160} rx={900} ry={760} fill="url(#avw-moon)" opacity={1 - dawn} />
      {STARS.map((s, i) => {
        const o = s.b * (0.7 + 0.3 * Math.sin(tt * 0.15 + s.ph)) * (1 - dawn);
        if (o < 0.03) return null;
        return s.r > 2 ? <circle key={i} cx={s.x} cy={s.y} r={s.r * 3} fill="url(#avw-star)" opacity={o} /> : <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#e3eaff" opacity={o} />;
      })}
      {dawn > 0.001 && <g opacity={dawn}>
        <rect x={-200} y={-200} width={1480} height={2320} fill="url(#avw-skydawn)" opacity={0.92} />
        <circle cx={sx} cy={sy} r={620} fill="url(#avw-sun)" opacity={0.55} />
        <circle cx={sx} cy={sy} r={230} fill="url(#avw-sun)" />
        <circle cx={sx} cy={sy} r={44} fill="#fff6d8" />
      </g>}
    </g>
  );
};
const FarRanges: React.FC<{ t: number; dawn: number }> = ({ t, dawn }) => (
  <g>
    <g transform={parT(t, 0.9)}>
      <path d={FAR.d} fill="url(#avw-faraway)" />
      <path d={FAR.caps} fill="#5d7299" opacity={0.5} />
      <path d={FAR.rim} fill="none" stroke="#9fb3d4" strokeWidth={2.5} opacity={0.35 * (1 - dawn)} />
      {dawn > 0.01 && <path d={FAR.rim} fill="none" stroke={GOLD} strokeWidth={4} opacity={0.75 * dawn} />}
      {dawn > 0.01 && <path d={FAR.caps} fill="#ffbf6a" opacity={0.4 * dawn} />}
      <rect x={-3000} y={3200} width={6000} height={1300} fill="url(#avw-hazeband)" />
    </g>
    <g transform={parT(t, 0.75)}>
      <path d={MID.d} fill="url(#avw-midrange)" />
      <path d={MID.caps} fill="#3e5072" opacity={0.55} />
      {dawn > 0.01 && <path d={MID.rim} fill="none" stroke="#ffb04a" strokeWidth={3} opacity={0.55 * dawn} />}
      <rect x={-3000} y={3800} width={6000} height={1000} fill="url(#avw-hazeband)" opacity={0.8} />
    </g>
    <g transform={parT(t, 0.5)}>
      <path d={NEAR.d} fill="url(#avw-nearrange)" />
      <path d={NEAR.caps} fill="#34425e" opacity={0.55} />
      <rect x={-3400} y={4200} width={7000} height={1200} fill="url(#avw-hazeband)" opacity={0.75} />
    </g>
  </g>
);

// ===================================================================================================================== the mountain
const Mountain: React.FC<{ tt: number; dawn: number }> = ({ tt, dawn }) => (
  <g>
    <path d={D_MASS} fill="url(#avw-rock)" />
    <g clipPath="url(#avw-mass)">
      {STRATA.map((s, i) => <path key={i} d={s.d} fill={s.dark ? "#000" : "#8a90a8"} opacity={s.dark ? 0.14 : 0.04} />)}
      {SPURS.map((s, i) => <path key={"g" + i} d={s.gully} fill="none" stroke={SNOW_DK} strokeWidth={s.gw} opacity={0.55} strokeLinecap="round" strokeLinejoin="round" />)}
      {SPURS.map((s, i) => <g key={i}>
        <path d={s.lit} fill="url(#avw-litfacet)" />
        <path d={s.shade} fill="#05060a" opacity={0.5} />
        <path d={s.snow} fill="#8496b3" opacity={0.8} />
        <path d={s.crest} fill="none" stroke="#a9b6cc" strokeWidth={1.6} opacity={0.22} />
      </g>)}
      <path d={JOINTS} fill="none" stroke="#06070a" strokeWidth={1.4} opacity={0.4} />
      <path d={D_SHELVES} fill="#7a8cab" opacity={0.55} />
      <ellipse cx={-1600} cy={1700} rx={3200} ry={2800} fill="url(#avw-moon)" />
      <rect x={XL} y={3000} width={XR - XL} height={YB - 3000} fill="url(#avw-deep)" />
      {/* icicles off the ice edge over the rock */}
      <path d={ICICLES} fill="#8fb2d0" opacity={0.85} stroke="#1d3350" strokeWidth={1} />
      {/* the ICE CLIFF */}
      <path d={D_ICE} fill="url(#avw-ice)" />
      <g clipPath="url(#avw-ice)">
        <path d={ICE_LAYERS} fill="none" stroke="#b8d2ea" strokeWidth={2} opacity={0.16} />
        {SLABS.map((b, i) => <path key={"sl" + i} d={b.d} fill={b.light ? "#b4d0ea" : "#0c1d38"} opacity={b.light ? 0.2 : 0.3} />)}
        {CREVASSES_RAW.slice(1, -1).map((a, i) => <path key={"cr" + i} d={pth(a)} fill="none" stroke="#0e2240" strokeWidth={2} opacity={0.55} />)}
        {ICE_BLOCKS.map((b, i) => <g key={i}>
          <path d={b.d} fill={b.light ? "#a8c6e0" : "#14294a"} opacity={b.o * 0.7} />
          <path d={b.lit} fill="none" stroke="#d6e8f6" strokeWidth={2.2} opacity={b.light ? 0.45 : 0.2} />
        </g>)}
        {CREVASSES.map((c, i) => <g key={i}>
          <path d={c.d} fill="#081426" />
          <path d={c.edge} fill="none" stroke="#cfe2f4" strokeWidth={1.8} opacity={0.7} />
        </g>)}
        <path d={pth([P1, ...SERAC, SUMMIT])} fill="none" stroke="#cfe3f4" strokeWidth={60} opacity={0.12} />
        {ICE_GLINTS.map((g, i) => <circle key={i} cx={g.p[0]} cy={g.p[1]} r={g.r} fill="#eaf4ff" opacity={0.35 + 0.35 * Math.sin(tt * 0.12 + g.ph)} />)}
      </g>
      <path d={pth(ICE_BASE)} fill="none" stroke="#a9c6e0" strokeWidth={2.4} opacity={0.6} />
      {/* snowpack: face + shelf + plateau; a thin crust on the serac */}
      {PACK_SNOW.map((d, i) => <path key={"s" + i} d={d} fill={i < 2 ? SNOW_DK : SNOW} opacity={PACK_O[i]} />)}
      {PACK_PLAT.map((d, i) => <path key={"p" + i} d={d} fill={i < 1 ? SNOW_DK : SNOW} opacity={PACK_O[i + 1]} />)}
      {CRUST_SER.map((d, i) => <path key={"c" + i} d={d} fill={SNOW} opacity={i ? 0.85 : 0.45} />)}
      {SASTRUGI.map((s, i) => <path key={i} d={s.d} fill="none" stroke={s.light ? "#b2c0d6" : "#4f5f78"} strokeWidth={s.w} opacity={0.45} strokeLinecap="round" />)}
      {dawn > 0.01 && <g opacity={dawn}>
        <rect x={XL} y={200} width={XR - XL} height={2400} fill="url(#avw-goldmass)" opacity={0.6} />
        <path d={D_TOP} fill="none" stroke="url(#avw-goldface)" strokeWidth={130} strokeLinejoin="round" />
      </g>}
    </g>
    <path d={D_TOP} fill="none" stroke="#bccadd" strokeWidth={2.6} opacity={0.75} strokeLinejoin="round" />
    {dawn > 0.01 && <path d={D_TOP} fill="none" stroke="url(#avw-goldface)" strokeWidth={4} opacity={dawn} strokeLinejoin="round" />}
  </g>
);
const FaceFeatures: React.FC<{ tt: number }> = ({ tt }) => (
  <g>
    {OUTCROPS.map((o, i) => <g key={i}><path d={o.d} fill="#2a2a33" /><path d={o.lit} fill="none" stroke="#8a96ae" strokeWidth={2} strokeLinejoin="round" /></g>)}
    <path d={TAL.d} fill="#2e2d36" />
    <path d={TAL.cracks} fill="none" stroke="#0a0a0e" strokeWidth={1.5} opacity={0.8} />
    <path d={TAL.edge} fill="none" stroke="#7f889c" strokeWidth={2.6} strokeLinejoin="round" />
    {TAL.holds.map((h, i) => <g key={i}><path d={h.d} fill="#3a3944" /><path d={h.lit} fill="none" stroke="#a6aec0" strokeWidth={1.4} /></g>)}
    <Ledges />
    <Anchors />
    <Tree tt={tt} />
  </g>
);

// ===================================================================================================================== WorldBack
export const WorldBack: React.FC<{ t: number }> = ({ t }) => {
  const tt = loopT(t);
  const dawn = sm(B.dawn[0], B.dawn[1], tt);
  return (
    <g>
      <Sky t={t} tt={tt} dawn={dawn} />
      <FarRanges t={t} dawn={dawn} />
      <Mountain tt={tt} dawn={dawn} />
      <FaceFeatures tt={tt} />
      <Plinth dawn={dawn} />
      {tt < B.trophy[0] && <Trophy tt={tt} dawn={dawn} />}
      <Cornice tt={tt} dawn={dawn} />
    </g>
  );
};

// ===================================================================================================================== WorldFront
const PLUME = Array.from({ length: 44 }, (_, i) => ({ ph: hs(i, 91), x0: 1290 + hs(i, 92) * 260, y0: 352 + hs(i, 93) * 46, r: 8 + hs(i, 94) * 22, life: 40 + hs(i, 95) * 40, dist: 280 + hs(i, 96) * 420 }));
const FLAKES = Array.from({ length: 60 }, (_, i) => ({ x: hs(i, 101) * 1180, y: hs(i, 102) * 2020, v: 4 + hs(i, 103) * 9, vy: 1 + hs(i, 104) * 3, r: 0.9 + hs(i, 105) * 1.8, o: 0.2 + hs(i, 106) * 0.35, ph: hs(i, 107) * 6.28 }));
export const WorldFront: React.FC<{ t: number }> = ({ t }) => {
  const tt = loopT(t);
  const dawn = sm(B.dawn[0], B.dawn[1], tt);
  const c = camAt(t);
  const high = 1 - cl((c.cy - 900) / 1400);
  const [sx, sy] = sunPos(tt);
  const bloomO = dawn * (1 - sm(LOOP_AT - 8, LOOP_AT, tt));
  return (
    <g>
      <Chunks tt={tt} />
      {PLUME.map((p, i) => {
        const u = mod(tt / p.life + p.ph, 1);
        const x = p.x0 - u * p.dist, y = p.y0 - u * 40 + u * u * 70 + noise1(tt / 20 + i, 3) * 10;
        return <ellipse key={i} cx={x} cy={y} rx={p.r * (1.6 + u * 2.6)} ry={p.r * (0.28 + u * 0.22)} transform={`rotate(-8 ${n1(x)} ${n1(y)})`} fill="url(#avw-wisp)" opacity={Math.sin(u * Math.PI) * 0.22} />;
      })}
      <rect x={XL} y={3900} width={XR - XL} height={1500} fill="url(#avw-valleyfog)" />
      <g transform={scrT(t)}>
        {FLAKES.map((f, i) => {
          const x = mod(f.x - tt * f.v, 1180) - 50, y = mod(f.y + tt * f.vy + Math.sin(tt * 0.07 + f.ph) * 8, 2020) - 50;
          return <path key={i} d={`M${n1(x)} ${n1(y)} l${n1(f.v * 1.6)} ${n1(-f.vy * 1.2)}`} stroke="#c7d3e6" strokeWidth={f.r} strokeLinecap="round" opacity={f.o * (0.45 + 0.55 * high)} />;
        })}
        {bloomO > 0.01 && <g opacity={bloomO}>
          <circle cx={sx} cy={sy} r={460} fill="url(#avw-bloom)" />
          <rect x={-100} y={-100} width={1280} height={2120} fill="#ffb04a" opacity={0.03} />
        </g>}
      </g>
    </g>
  );
};
void UPS;
