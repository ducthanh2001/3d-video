// Scene 1 = THE HOOK (drift) of "Every expert was once a beginner." — 300 frames (10 s). Quote (film title): line 1 "Every expert"
// from frame 0, line 2 "was once a beginner." pops on t 151 = the music's 808 drop (the biggest hit). The film loops back here.
// Drawn as a small real-3D world (perspective camera, low-poly cars with ink outlines, 2D kit figures on planes), so the camera can
// move like a film camera. Pure function of t, deterministic. The car is the SAME white mid-engine SUPERCAR in both halves (wedge
// nose, big wheels, side intakes): with an L plate taped on the door in practice, in race trim (wing, stripe, number 1) at night,
// with the old L plate now hanging from the mirror. The driver (YOU, white) sits on the LEFT, the camera side, in both halves.
//
// t 0-151   DAY, a detailed practice lot (patched asphalt, painted bays, old donut marks, cones, a striped kerb, the driving
//           school, fence, light poles, trees), WIDE elevated camera. A RIGHT corner marked by cones. NINE grey onlookers STAND
//           at a crowd barrier in the foreground, laughing and pointing (one doubled over, one filming on a phone); one red
//           HA HA bubble at a time (0-22, 58-74, 96-112, 134-150). Counter FAILS (red).
//   0-37    TRY 1 (frame 0 = mid-crash): braking far too late, the supercar plows straight through the outer cones (cones in
//           the air at frame 0, tyre smoke), skids to a stop at t 9. FAILS 1.
//   37      cut (white blink). TRY 2: too fast, the rear steps out, a 1.1-turn SPIN off the line (beat 56). FAILS 2.
//   75      cut. TRY 3: creeping, jerky... STALLS mid-corner on beat 94; head drops onto the wheel 99-112. FAILS 3.
//   113     cut. FAILS rolls 3 -> 46 (113-124). TRY 47: far too tight, the inside wheels slam the KERB on beat 132 (bounce,
//           roll, apex cones fly). FAILS 47. Lurch again 145.
// t 147-158 white flash (peak 151 = the drop) -> NIGHT: a HIGH AERIAL of a big OVAL stadium circuit: grandstands all round the
//           ring packed with people and camera flashes, floodlight towers, two big screens, banners, walls. The white supercar
//           drifts sideways through the near bend with a PACK of six grey race cars chasing, all smoking.
// t 158-192 the camera zooms down from the sky and settles LOW on the car's LEFT side, tracking alongside: the supercar sliding
//           sideways (35 deg, counter-steer, thick tyre smoke), the white driver relaxed with one hand, the pack behind.
// t 186-222 SLOW-MO through the apex (0.35x 192-212); the nose swings closest to the lens at 205 (the one mild shake).
// t 227     (beat) snaps straight out of the bend and blasts down the straight, pulling away from the pack.
// t 246     (beat) crosses the FINISH line under the chequered gantry: gold flash, gold DRIFT KING, gold confetti, the marshal
//           waves the gold chequered flag, the WHOLE CROWD stands, arms up, flashes x4. 247-262 slides to a stop side-on.
// t 265     (beat) fist out of the window (gold glow), pumps 274 / 282.
// t 268-292 slow push-in on the old L plate swinging from the mirror (gold rim). 292-300 held steady (the shell cuts on).
//
// Sound cues (local frames): practice-lot ambience 0-147 · onlookers' laughter loop 0-147 (bursts 0, 58, 96, 134) · red bubble
//   pops 0, 58, 96, 134 · tyre skid + cone clatter already going at 0 (cones land 4-14), car stops 9 · counter pops 0, 56, 94, 132 ·
//   cut blinks (tape-stop click) 37, 75, 113 · TRY 2 engine rev 37-50, tyre squeal + spin 50-70, cones hit ~55-62 · TRY 3 hesitant
//   engine 75-94, STALL clunk + cough 94, head on the wheel (horn honk) 99 · counter roll ticks 113-124 · TRY 47 engine 113-131,
//   KERB SLAM + suspension crash 132, apex cones clatter 134-140, groan 136 · engine lurch 145 · flash riser 147-151 ·
//   808 DROP + flash hit 151 · stadium crowd roar bed 151-300 · camera-flash clicks throughout · pack of engines + tyre screams
//   151-246 · drone zoom-down whoosh 158-190 · slowed engines + squeal 188-214 · nose whoosh past the lens 203-207 (shake 205) ·
//   back to speed 214-222 · snap straight + turbo blow-off 227 · flyby, pack fading behind 228-246 · FINISH crossing hit + crowd
//   erupts + DRIFT KING whoosh + confetti pops 246 · flag snap loops 246-300 · pack passes the line 252-262 · brake screech +
//   slide 247-262 · suspension settle 262 · fist pumps + crowd cheers 265, 274 · L plate string creak 270, 286 · chant 270-300.
import React from "react";
import { clamp, ease, hash, lerp, rng } from "../../kit/core";
import { BONE, HIP_H, Hero, Pose, mixPose, solvePose } from "../../kit/hero";
import { Glow } from "../../kit/fx";
import { Count, Bubble, GOLD, GREY_LOOK, INK, RED, SANS, YOU_LOOK, shake } from "./common";

type V2 = [number, number];
type V3 = [number, number, number];
const D2R = Math.PI / 180, PI2 = Math.PI * 2;
const FLIP = 151, CY = 1290;
/** the driver is a 2D kit figure on the seat plane: metres per kit unit */
const KIT = 240, KM = 1.0 / KIT;
/** onlookers / marshal: a 1.85 m person */
const KP = 1.85 / 393;

// ---------------------------------------------------------------- vectors
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul3 = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm3 = (a: V3): V3 => mul3(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
/** a damped kick released at u = 0 (0 before) */
const jolt = (u: number, fr = 0.5, dec = 0.16) => (u < 0 ? 0 : Math.sin(u * fr) * Math.exp(-u * dec));
const f1 = (n: number) => n.toFixed(1);

// ---------------------------------------------------------------- perspective camera (world: z up, metres)
type Cam = { p: V3; yaw: number; pitch: number; roll: number; F: number; cx: number; cy: number; ox: number; oy: number };
const lookAt = (p: V3, tg: V3, F: number, roll = 0): Cam => {
  const dx = tg[0] - p[0], dy = tg[1] - p[1];
  return { p, yaw: Math.atan2(dy, dx), pitch: Math.atan2(tg[2] - p[2], Math.hypot(dx, dy)), roll, F, cx: 540, cy: CY, ox: 0, oy: 0 };
};
const NEAR = 0.12;
/** camera space: x right, y up, z forward */
const toCam = (c: Cam, q: V3): V3 => {
  const cw = Math.cos(c.yaw), sw = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
  const dx = q[0] - c.p[0], dy = q[1] - c.p[1], dz = q[2] - c.p[2], fh = dx * cw + dy * sw;
  return [dx * sw - dy * cw, -fh * sp + dz * cp, fh * cp + dz * sp];
};
const toScr = (c: Cam, k: V3): V2 => {
  const x = (c.F * k[0]) / k[2], y = (-c.F * k[1]) / k[2], cr = Math.cos(c.roll), sr = Math.sin(c.roll);
  return [c.cx + x * cr - y * sr + c.ox, c.cy + x * sr + y * cr + c.oy];
};
const proj = (c: Cam, q: V3): V2 | null => { const k = toCam(c, q); return k[2] < NEAR ? null : toScr(c, k); };
const zOf = (c: Cam, q: V3) => toCam(c, q)[2];
const projPoly = (c: Cam, pts: V3[]): V2[] | null => {
  const k = pts.map((p) => toCam(c, p)), out: V3[] = [];
  for (let i = 0; i < k.length; i++) {
    const a = k[i], b = k[(i + 1) % k.length], ia = a[2] >= NEAR, ib = b[2] >= NEAR;
    if (ia) out.push(a);
    if (ia !== ib) { const u = (NEAR - a[2]) / (b[2] - a[2]); out.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u), NEAR]); }
  }
  return out.length < 3 ? null : out.map((q) => toScr(c, q));
};
const dP = (p: V2[]) => `M${p.map((q) => `${f1(q[0])} ${f1(q[1])}`).join(" L")} Z`;
const hull = (p: V2[]): V2[] => {
  const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (s.length < 3) return s;
  const cr = (o: V2, a: V2, b: V2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: V2[] = [], up: V2[] = [];
  for (const q of s) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = s.length - 1; i >= 0; i--) { const q = s[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  up.pop(); lo.pop();
  return lo.concat(up);
};
const hull3 = (c: Cam, p: V3[]): V2[] | null => { const s: V2[] = []; for (const q of p) { const r = proj(c, q); if (!r) return null; s.push(r); } return hull(s); };
/** an affine SVG matrix that draws a flat plane at world point o: local +x along ax, local +y along ay, `unit` metres per local unit */
const planeM = (c: Cam, o: V3, ax: V3, ay: V3, unit: number): string | null => {
  const k0 = toCam(c, o);
  if (k0[2] < 0.25) return null;
  const p0 = toScr(c, k0), px = proj(c, add3(o, mul3(ax, unit * 10))), py = proj(c, add3(o, mul3(ay, unit * 10)));
  if (!px || !py) return null;
  return `matrix(${(px[0] - p0[0]) / 10} ${(px[1] - p0[1]) / 10} ${(py[0] - p0[0]) / 10} ${(py[1] - p0[1]) / 10} ${f1(p0[0])} ${f1(p0[1])})`;
};
/** a standing / sitting person always drawn side-on to the camera */
const billboard = (c: Cam, base: V3, unit: number) => planeM(c, base, [Math.sin(c.yaw), -Math.cos(c.yaw), 0], [0, 0, -1], unit);
const box = (o: V3, ax: V3, ay: V3, w: number, d: number, h0: number, h1: number): V3[] => {
  const out: V3[] = [];
  for (const a of [-w / 2, w / 2]) for (const b of [-d / 2, d / 2]) for (const z of [h0, h1]) out.push([o[0] + ax[0] * a + ay[0] * b, o[1] + ax[1] * a + ay[1] * b, z]);
  return out;
};
const LDIR = nrm3([0.3, -0.5, 0.82]);
const grey = (g: number) => { const v = Math.round(clamp(g, 0, 255)); return `rgb(${v},${v},${v})`; };
/** a ribbon of ground quads along a polyline (road, track lines, rubber marks) as one path */
const ribbon = (c: Cam, pts: V3[], w: number) => {
  const d: string[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = ((-dy / L) * w) / 2, ny = ((dx / L) * w) / 2;
    const s = projPoly(c, [[a[0] + nx, a[1] + ny, a[2]], [b[0] + nx, b[1] + ny, b[2]], [b[0] - nx, b[1] - ny, b[2]], [a[0] - nx, a[1] - ny, a[2]]]);
    if (s) d.push(dP(s));
  }
  return d.join(" ");
};
const offsetPts = (pts: V3[], off: number): V3[] => pts.map((p, i) => {
  const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  return [p[0] - (dy / L) * off, p[1] + (dx / L) * off, p[2]];
});

/** a solid ground band (road / track) as ONE polygon (no seams); closed = a loop drawn as two rings (evenodd) */
const band = (c: Cam, pts: V3[], w: number, closed = false) => {
  const L = offsetPts(pts, w / 2), R = offsetPts(pts, -w / 2);
  if (!closed) { const s = projPoly(c, [...L, ...R.reverse()]); return s ? dP(s) : ""; }
  const a = projPoly(c, L), b = projPoly(c, R);
  return (a ? dP(a) : "") + " " + (b ? dP(b) : "");
};

// ---------------------------------------------------------------- the supercar: smooth (Catmull-Rom) side profiles (x fwd, z up) extruded across y,
// lit per strip with diffuse + a glossy specular + a little fresnel, so the curved panels read sleek
type Model = { lower: V2[]; lw: number; cab: V2[]; cw: number; isGlass: (mid: V3, n: V3) => boolean; wins: V2[][]; wx: [number, number]; wr: number; wy: number; tw: number; body: number; cabG: number; seat: V3; mirror: V3 };
const catmull = (pts: V2[], per = 4): V2[] => {
  const n = pts.length, out: V2[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      const cr = (j: 0 | 1) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
      out.push([cr(0), cr(1)]);
    }
  }
  return out;
};
const LOWER_CP: V2[] = [[-2.2, 0.19], [-1.6, 0.17], [1.5, 0.17], [2.17, 0.2], [2.33, 0.3], [2.29, 0.4], [1.9, 0.5], [1.25, 0.62], [0.55, 0.72], [-0.4, 0.79], [-1.45, 0.86], [-2.05, 0.84], [-2.31, 0.68], [-2.34, 0.42]];
const CAB_CP: V2[] = [[-1.5, 0.8], [0.6, 0.71], [0.18, 0.92], [-0.22, 1.08], [-0.78, 1.13], [-1.22, 1.0], [-1.55, 0.86]];
const SUPER = (body: number): Model => ({
  lower: catmull(LOWER_CP, 4), lw: 0.98, cab: catmull(CAB_CP, 4), cw: 0.7,
  isGlass: (mid, n) => (mid[0] > -0.3 && n[0] > 0.25 && mid[2] > 0.74) || (mid[0] < -0.95 && n[0] < -0.25 && mid[2] > 0.84),
  wins: [[[0.42, 0.77], [0.1, 0.93], [-0.24, 1.04], [-0.76, 1.08], [-1.14, 0.97], [-1.3, 0.82]]],
  wx: [-1.45, 1.4], wr: 0.36, wy: 0.86, tw: 0.34, body, cabG: 34,
  seat: [-0.36, 0.36, 0.22], mirror: [-0.05, 0, 1.02],
});
const CAR = SUPER(236), CAR_A = SUPER(214);
type CarPose = { x: number; y: number; h: number; roll: number; pitch: number; lift: number; steer: number; spinF: number; spinR: number };
type XF = (l: V3) => V3;
/** body transform: pitch (+ = nose down) and roll (+ = right side down) about z 0.5, then heading + position */
const bodyXf = (cp: CarPose): XF => {
  const cP = Math.cos(cp.pitch), sP = Math.sin(cp.pitch), cR = Math.cos(cp.roll), sR = Math.sin(cp.roll), ch = Math.cos(cp.h), sh = Math.sin(cp.h);
  return ([x, y, z]) => {
    z -= 0.5;
    const x1 = x * cP + z * sP, z1 = -x * sP + z * cP, y1 = y * cR - z1 * sR, z2 = y * sR + z1 * cR + 0.5 + cp.lift;
    return [cp.x + x1 * ch - y1 * sh, cp.y + x1 * sh + y1 * ch, z2];
  };
};
const flatXf = (cp: CarPose, lift = 0): XF => {
  const ch = Math.cos(cp.h), sh = Math.sin(cp.h);
  return ([x, y, z]) => [cp.x + x * ch - y * sh, cp.y + x * sh + y * ch, z + lift];
};
const strips = (prof: V2[], w: number) => {
  let a = 0;
  prof.forEach((p, i) => { const q = prof[(i + 1) % prof.length]; a += p[0] * q[1] - q[0] * p[1]; });
  const sg = a > 0 ? 1 : -1;
  return prof.map((p, i) => {
    const q = prof[(i + 1) % prof.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1;
    const quad: V3[] = [[p[0], w, p[1]], [q[0], w, q[1]], [q[0], -w, q[1]], [p[0], -w, p[1]]];
    return { i, p, q, quad, n: [(sg * dz) / L, 0, (-sg * dx) / L] as V3, mid: [(p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2] as V3 };
  });
};
/** height of the upper surface of the lower body at x (front part) */
const topZ = (x: number) => { const pts = catmull(LOWER_CP, 4).filter((p) => p[1] > 0.35); let best = pts[0]; for (const p of pts) if (Math.abs(p[0] - x) < Math.abs(best[0] - x)) best = p; return best[1]; };
const NOSE_Z = topZ(2.0), NOSE_Z2 = topZ(1.78);
type CarOpts = { amb: number; inside?: (xf: XF) => React.ReactNode; details?: (xf: XF, nearS: number, sw: number) => React.ReactNode; night?: boolean; race?: boolean; blur?: number; dirty?: boolean; flame?: number; plain?: boolean };
const drawCar = (c: Cam, m: Model, cp: CarPose, o: CarOpts): React.ReactNode => {
  const xf = bodyXf(cp), wf = flatXf(cp, cp.lift * 0.6), o0 = xf([0, 0, 0.5]);
  const nW = (n: V3) => sub3(xf(add3([0, 0, 0.5], n)), o0);
  const faces = (pL: V3, nL: V3) => dot3(nW(nL), sub3(c.p, xf(pL))) > 0;
  const sw = clamp((2.9 * c.F) / Math.max(0.5, zOf(c, o0)) / 170, 0.8, 3.8);
  const nearS = faces([0, -m.cw, 1], [0, -1, 0]) ? -1 : 1;
  const Lk = o.night ? nrm3([0.15, 0.1, 1]) : LDIR;
  const shade = (g: number, nL: V3, pL: V3) => {
    const n = nrm3(nW(nL)), V = nrm3(sub3(c.p, xf(pL))), Hh = nrm3(add3(Lk, V));
    const d = o.amb + (1 - o.amb) * Math.max(0, dot3(n, Lk)), sp = Math.pow(Math.max(0, dot3(n, Hh)), 26) * (o.plain ? 0.35 : 0.8), fr = Math.pow(1 - Math.max(0, dot3(n, V)), 3);
    return grey(g * d * (1 - sp) + 255 * sp + 60 * fr);
  };
  const els: React.ReactNode[] = [];
  let k = 0;
  const P = (pl: V3[]) => projPoly(c, pl.map(xf));
  const face = (pl: V3[], fill: string, op = 1, ink = true) => { const s = P(pl); if (s) els.push(<path key={k++} d={dP(s)} fill={fill} fillOpacity={op} stroke={ink ? INK : fill} strokeWidth={ink ? sw : 0.9} strokeLinejoin="round" />); };
  const onSide = (pts: V2[], off = 0.004) => P(pts.map(([x, z]) => [x, nearS * (m.lw + off), z] as V3));
  const blur = clamp(o.blur ?? 0);
  const wheel = (wi: number, side: number) => {
    const front = wi === 1, x0 = m.wx[wi], st = front ? cp.steer : 0, spin = front ? cp.spinF : cp.spinR, yc = side * m.wy;
    const pt = (a: number, rr: number, dy: number): V3 => {
      const lx = Math.cos(a) * rr, lz = Math.sin(a) * rr;
      return wf([x0 + lx * Math.cos(st) - dy * Math.sin(st), yc + lx * Math.sin(st) + dy * Math.cos(st), m.wr + lz]);
    };
    const N = 22, oy = (side * m.tw) / 2, ring = (rr: number, dy: number, n = N) => Array.from({ length: n }, (_, i) => pt((i / n) * PI2, rr, dy));
    const tyre = hull3(c, [...ring(m.wr, oy), ...ring(m.wr, -oy)]);
    if (!tyre) return;
    els.push(<path key={k++} d={dP(tyre)} fill="#111114" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />);
    const cen = pt(0, 0, oy), vis = dot3(sub3(pt(0, 0, oy * 2), cen), sub3(c.p, cen)) > 0, fy = vis ? oy : -oy;
    const rim = projPoly(c, ring(m.wr * 0.8, fy));
    if (!rim) return;
    if (!vis) { els.push(<path key={k++} d={dP(rim)} fill="#222227" />); return; }
    const metal = o.night ? "#b3b7c0" : "#c9ccd3";
    const barrel = projPoly(c, ring(m.wr * 0.74, fy)), disc = projPoly(c, ring(m.wr * 0.6, fy));
    const cal = projPoly(c, [...Array.from({ length: 7 }, (_, i) => pt((118 + i * 9) * D2R, m.wr * 0.62, fy)), ...Array.from({ length: 7 }, (_, i) => pt((172 - i * 9) * D2R, m.wr * 0.4, fy))]);
    const spokes: string[] = [];
    for (let s = 0; s < 5; s++) for (const da of [-0.11, 0.11]) {
      const a = -spin + (s / 5) * PI2 + da, p1 = proj(c, pt(a, m.wr * 0.15, fy)), p2 = proj(c, pt(a + da * 0.6, m.wr * 0.76, fy));
      if (p1 && p2) spokes.push(`M${f1(p1[0])} ${f1(p1[1])} L${f1(p2[0])} ${f1(p2[1])}`);
    }
    const hub = projPoly(c, ring(m.wr * 0.13, fy, 10)), rings = blur > 0.05 ? [0.32, 0.5, 0.68].map((r) => projPoly(c, ring(m.wr * r, fy))) : [];
    els.push(
      <g key={k++}>
        <path d={dP(rim)} fill={metal} stroke={INK} strokeWidth={sw * 0.8} />
        {barrel && <path d={dP(barrel)} fill="#2e3036" />}
        {disc && <path d={dP(disc)} fill="#686a72" stroke="#3d3f45" strokeWidth={sw * 0.5} />}
        {cal && <path d={dP(cal)} fill={o.race ? GOLD : "#4d4e55"} stroke={INK} strokeWidth={sw * 0.5} />}
        <path d={spokes.join(" ")} stroke={metal} strokeWidth={sw * 1.7} strokeLinecap="round" opacity={1 - 0.8 * blur} />
        {rings.map((r, i) => r && <path key={i} d={dP(r)} fill="none" stroke={metal} strokeWidth={sw * 1.2} opacity={0.55 * blur} />)}
        {blur > 0.05 && <path d={dP(rim)} fill={metal} opacity={0.22 * blur} />}
        {hub && <path d={dP(hub)} fill="#1d1e22" stroke={metal} strokeWidth={sw * 0.5} />}
      </g>,
    );
  };
  for (const wi of [0, 1]) wheel(wi, -nearS);
  face(m.cab.map(([x, z]) => [x, -nearS * m.cw, z] as V3), "#131317");
  const cabS = strips(m.cab, m.cw);
  cabS.forEach((s) => { if (!faces(s.mid, s.n)) face(s.quad, "#1a1a1f", 1, false); });
  if (o.inside) els.push(<g key={k++}>{o.inside(xf)}</g>);
  // lower body: curved strips far -> near (glossy), the racing stripe over the top, then the near side + its paint reflections
  strips(m.lower, m.lw).filter((s) => s.n[2] > -0.6 && faces(s.mid, s.n)).sort((a, b) => zOf(c, xf(b.mid)) - zOf(c, xf(a.mid))).forEach((s) => {
    face(s.quad, shade(m.body, s.n, s.mid), 1, false);
    if (o.race && s.n[2] > 0.3) face([[s.p[0], 0.17, s.p[1] + 0.002], [s.q[0], 0.17, s.q[1] + 0.002], [s.q[0], -0.17, s.q[1] + 0.002], [s.p[0], -0.17, s.p[1] + 0.002]], "#141418", 1, false);
  });
  face(m.lower.map(([x, z]) => [x, nearS * m.lw, z] as V3), shade(m.body, [0, nearS, 0.15], [0, nearS * m.lw, 0.5]));
  const ov = (pts: V2[], fill: string, op: number) => { const s = onSide(pts); if (s) els.push(<path key={k++} d={dP(s)} fill={fill} opacity={op} />); };
  ov([[-2.15, 0.18], [2.1, 0.18], [2.16, 0.27], [-2.2, 0.3]], "#000", 0.38); // dark sill
  ov([[-2.2, 0.37], [2.2, 0.33], [2.15, 0.43], [-2.24, 0.49]], "#000", 0.13); // horizon reflection band
  ov([[1.95, 0.48], [0.6, 0.655], [-1.4, 0.785], [-2.15, 0.74], [-2.15, 0.715], [-1.4, 0.755], [0.6, 0.625], [1.95, 0.465]], "#fff", o.plain ? 0.3 : 0.6); // shoulder highlight
  ov(Array.from({ length: 14 }, (_, i) => { const a = ((i < 7 ? 25 + i * 20 : 145 - (i - 7) * 20) * D2R), r = m.wr + (i < 7 ? 0.14 : 0.19); return [m.wx[0] + Math.cos(a) * r, m.wr + Math.sin(a) * r] as V2; }), "#fff", o.plain ? 0.15 : 0.3); // rear haunch
  if (o.dirty) [[1.6, 0.3, 0.22], [0.9, 0.26, 0.3], [-0.2, 0.28, 0.25], [-1.9, 0.33, 0.2]].forEach(([x, z, r], i) => ov(Array.from({ length: 8 }, (_, j) => [x + Math.cos((j / 8) * PI2) * r, z + Math.sin((j / 8) * PI2) * r * 0.45] as V2), "#5a5348", 0.25 + 0.05 * i));
  for (const wx of m.wx) {
    const arch: V3[] = Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return [wx + Math.cos(a) * (m.wr + 0.06), nearS * (m.lw + 0.003), m.wr + Math.sin(a) * (m.wr + 0.06)] as V3; });
    const s = projPoly(c, arch.map(xf));
    if (s) els.push(<path key={k++} d={dP(s)} fill="#0b0b0e" />);
  }
  const intake = onSide([[-0.66, 0.31], [-1.22, 0.31], [-1.42, 0.68], [-0.8, 0.6]], 0.005);
  if (intake) els.push(<path key={k++} d={dP(intake)} fill="#0e0e11" stroke={INK} strokeWidth={sw * 0.7} strokeLinejoin="round" />);
  const fins = [0.42, 0.5, 0.58].map((zz) => onSide([[-0.72, zz], [-1.26 - (zz - 0.31) * 0.5, zz], [-1.28 - (zz - 0.31) * 0.5, zz + 0.02], [-0.74, zz + 0.02]], 0.006));
  fins.forEach((s) => s && els.push(<path key={k++} d={dP(s)} fill="#3a3b42" />));
  // glasshouse: roof (+ stripe) and glass, then the near side with the window hole
  cabS.filter((s) => faces(s.mid, s.n)).sort((a, b) => zOf(c, xf(b.mid)) - zOf(c, xf(a.mid))).forEach((s) => {
    if (m.isGlass(s.mid, s.n)) { face(s.quad, "#0d0f14", 0.45, false); return; }
    face(s.quad, shade(m.cabG, s.n, s.mid), 1, false);
  });
  const outer = projPoly(c, m.cab.map(([x, z]) => xf([x, nearS * m.cw, z])));
  const holes = m.wins.map((w) => projPoly(c, w.map(([x, z]) => xf([x, nearS * m.cw, z])))).filter((h): h is V2[] => !!h);
  if (outer) {
    els.push(<path key={k++} d={dP(outer) + " " + holes.map(dP).join(" ")} fillRule="evenodd" fill={shade(m.cabG + 26, [0, nearS, 0.2], [0, nearS * m.cw, 0.95])} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />);
    holes.forEach((h) => els.push(<path key={k++} d={dP(h)} fill="#dfe6ee" fillOpacity={0.07} />));
    const st = projPoly(c, ([[0.02, 1.0], [-0.22, 1.03], [-0.62, 0.8], [-0.4, 0.79]] as V2[]).map(([x, z]) => xf([x, nearS * (m.cw + 0.004), z])));
    if (st) els.push(<path key={k++} d={dP(st)} fill="#fff" fillOpacity={0.1} />);
  }
  for (const wi of [0, 1]) wheel(wi, nearS);
  // mirror, LED headlight strips, tail-light strip, diffuser + quad exhausts (+ flames)
  const fx = nrm3(nW([1, 0, 0])), seesFront = dot3(fx, sub3(c.p, xf([2.2, 0, 0.4]))) > 0, seesRear = dot3(mul3(fx, -1), sub3(c.p, xf([-2.3, 0, 0.4]))) > 0;
  const mir = hull3(c, box(xf([0.32, nearS * (m.cw + 0.16), 0]), fx, nrm3(nW([0, 1, 0])), 0.2, 0.1, xf([0.32, nearS * (m.cw + 0.16), 0.8])[2], xf([0.32, nearS * (m.cw + 0.16), 0.89])[2]));
  if (mir) els.push(<path key={k++} d={dP(mir)} fill={shade(m.body, [0.3, nearS, 0.5], [0.32, nearS, 0.85])} stroke={INK} strokeWidth={sw * 0.7} strokeLinejoin="round" />);
  for (const sd of [-1, 1]) {
    const led = P([[2.22, sd * 0.88, NOSE_Z + 0.014], [1.8, sd * 0.6, NOSE_Z2 + 0.014], [1.79, sd * 0.66, NOSE_Z2 + 0.014], [2.19, sd * 0.93, NOSE_Z + 0.014]]);
    if (led) els.push(<path key={k++} d={dP(led)} fill="#fbfbff" stroke={INK} strokeWidth={sw * 0.5} />);
  }
  if (seesRear) {
    const tl = P([[-2.33, -0.88, 0.6], [-2.33, 0.88, 0.6], [-2.31, 0.88, 0.66], [-2.31, -0.88, 0.66]]);
    if (tl) els.push(<path key={k++} d={dP(tl)} fill={o.night ? "#ff8f8f" : "#c46e6e"} stroke={INK} strokeWidth={sw * 0.5} />);
    const dif = P([[-2.25, -0.75, 0.18], [-2.25, 0.75, 0.18], [-2.33, 0.75, 0.32], [-2.33, -0.75, 0.32]]);
    if (dif) els.push(<path key={k++} d={dP(dif)} fill="#16161a" />);
    [-0.32, -0.18, 0.18, 0.32].forEach((y) => { const e = P(Array.from({ length: 8 }, (_, i) => [-2.34, y + Math.cos((i / 8) * PI2) * 0.045, 0.36 + Math.sin((i / 8) * PI2) * 0.045] as V3)); if (e) els.push(<path key={k++} d={dP(e)} fill="#0a0a0c" stroke="#8d9097" strokeWidth={sw * 0.6} />); });
  }
  if ((o.flame ?? 0) > 0.02) [-0.25, 0.25].forEach((y) => { const a = proj(c, xf([-2.5, y, 0.36])), z = zOf(c, xf([-2.5, y, 0.36])); if (a) els.push(<g key={k++}><Glow at={a} r={Math.min(220, (0.7 * c.F) / z)} color={GOLD} a={0.8 * (o.flame ?? 0)} /><circle cx={a[0]} cy={a[1]} r={Math.max(2, (0.07 * c.F) / z)} fill="#fff8e0" opacity={o.flame} /></g>); });
  if (o.night && seesFront) for (const sd of [-1, 1]) { const a = proj(c, xf([2.05, sd * 0.78, NOSE_Z])), z = zOf(c, xf([2.05, sd * 0.78, NOSE_Z])); if (a) els.push(<Glow key={k++} at={a} r={Math.min(150, (0.55 * c.F) / z)} a={0.55} />); }
  if (o.night && seesRear) { const a = proj(c, xf([-2.33, 0, 0.63])), z = zOf(c, xf([-2.33, 0, 0.63])); if (a) els.push(<Glow key={k++} at={a} r={Math.min(240, (1.2 * c.F) / z)} color="#ff7a7a" a={0.35} />); }
  if (o.details) els.push(<g key={k++}>{o.details(xf, nearS, sw)}</g>);
  return <g>{els}</g>;
};
/** headlight beams on the ground ahead of the car (night) */
const beams = (c: Cam, cp: CarPose) => { const s = projPoly(c, ([[2.3, -0.75], [14, -4.2], [14, 4.2], [2.3, 0.75]] as V2[]).map(([x, y]) => flatXf(cp)([x, y, 0.01]))); return s ? <path d={dP(s)} fill="#fff" opacity={0.07} filter="url(#k-blur10)" /> : null; };
/** the "YOU" tag floating above the driver */
const youTag = (c: Cam, cp: CarPose, gold: boolean, op = 1) => {
  if (op <= 0.01) return null;
  const w = bodyXf(cp)(add3(CAR.seat, [0, 0, 1.45])), s = proj(c, w);
  if (!s || s[1] < 680) return null;
  return <text x={s[0]} y={s[1]} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={46} letterSpacing={3} opacity={op} fill={gold ? GOLD : "#f4f4f4"} stroke="#000" strokeWidth={9} paintOrder="stroke" strokeLinejoin="round">YOU</text>;
};
/** the seat plane: matrices for a side figure (car x-z plane) and a front figure (car y-z plane) */
const seatPlane = (c: Cam, xf: XF, seat: V3) => {
  const o = xf(seat), ax = nrm3(sub3(xf(add3(seat, [1, 0, 0])), o)), ay = nrm3(sub3(o, xf(add3(seat, [0, 0, 1])))), ar = nrm3(sub3(xf(add3(seat, [0, -1, 0])), o));
  const v = sub3(c.p, o), vx = dot3(v, ax), vr = dot3(v, ar);
  return { o, ax, ay, ar, side: planeM(c, o, ax, ay, KM), front: planeM(c, o, ar, ay, KM), wFront: sm(0.72, 0.93, Math.abs(vx) / (Math.hypot(vx, vr) || 1)) };
};

// ---------------------------------------------------------------- the driver (hip = root at the seat; kit units, hip-relative targets)
const AR = BONE.uArm + BONE.fArm;
const WC: V2 = [100, -112]; // steering-wheel centre (a supercar: sitting low, wheel high)
const seated = (lean: number, head: number, hn: V2, hf: V2, elbow = 1): Pose => {
  const sh: V2 = [Math.sin(lean * D2R) * BONE.torso, -Math.cos(lean * D2R) * BONE.torso];
  return { hip: [0, 0], lean, head, hN: [hn[0] - sh[0], hn[1] - sh[1]], hF: [hf[0] - sh[0], hf[1] - sh[1]], elbow, fN: [196, 34], fF: [184, 44] };
};
const GRIP = (j: number) => seated(8 + 16 * j, -2 + 28 * j, [WC[0] - 12, WC[1] - 38], [WC[0] - 4, WC[1] - 22]);
const SLUMP = seated(40, 44, [WC[0] - 8, WC[1] - 34], [WC[0], WC[1] - 20]);
const PANIC = (t: number) => seated(-6, -14 + 8 * Math.sin(t * 0.7), [30, -228], [14, -222], -1);
const CONF = (t: number) => seated(-14 + Math.sin(t * 0.1) * 1.5, -6, [WC[0] - 18 + 6 * Math.sin(t * 0.12), WC[1] - 42], [46, -10]);
const FIST = (u: number) => seated(-8, -16, [40, -300 + 26 * u], [WC[0] - 4, WC[1] - 22]);

const SideWheel: React.FC = () => (
  <g strokeLinecap="round">
    <line x1={WC[0] + 20} y1={WC[1] + 10} x2={WC[0] + 120} y2={WC[1] + 66} stroke={INK} strokeWidth={16} />
    <line x1={WC[0] + 20} y1={WC[1] + 10} x2={WC[0] + 120} y2={WC[1] + 66} stroke="#3a3a42" strokeWidth={9} />
    <line x1={WC[0] - 14} y1={WC[1] - 44} x2={WC[0] + 14} y2={WC[1] + 44} stroke={INK} strokeWidth={19} />
    <line x1={WC[0] - 14} y1={WC[1] - 44} x2={WC[0] + 14} y2={WC[1] + 44} stroke="#46464e" strokeWidth={11} />
  </g>
);
const cap = (d: string, w: number, fill = "#f7f7f5") => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={INK} strokeWidth={w + 6} /><path d={d} stroke={fill} strokeWidth={w} /></g>
);
const FrontFig: React.FC<{ steer: number }> = ({ steer }) => {
  const w = BONE.width * 1.85, R = 44, a1 = -150 * D2R + steer, a2 = -30 * D2R + steer;
  const h1: V2 = [Math.cos(a1) * R, WC[1] + Math.sin(a1) * R], h2: V2 = [Math.cos(a2) * R, WC[1] + Math.sin(a2) * R];
  return (
    <g>
      {cap("M0 0 L0 -124", w * 1.06)}
      <circle cx={0} cy={-170} r={BONE.head * 1.18} fill="#f7f7f5" stroke={INK} strokeWidth={3} />
      <circle cx={0} cy={WC[1]} r={R} fill="none" stroke={INK} strokeWidth={15} />
      <circle cx={0} cy={WC[1]} r={R} fill="none" stroke="#3c3c44" strokeWidth={8} />
      {cap(`M-34 -112 L-66 -70 L${f1(h1[0])} ${f1(h1[1])}`, w * 0.94)}
      {cap(`M34 -112 L66 -70 L${f1(h2[0])} ${f1(h2[1])}`, w * 0.94)}
    </g>
  );
};
const Driver = (c: Cam, xf: XF, seat: V3, pose: Pose, steer: number) => {
  const pl = seatPlane(c, xf, seat);
  return (
    <g>
      {pl.wFront < 1 && pl.side && <g transform={pl.side} opacity={1 - pl.wFront}><SideWheel /><Hero x={0} y={0} pose={pose} look={YOU_LOOK} shadow={0} /></g>}
      {pl.wFront > 0 && pl.front && <g transform={pl.front} opacity={pl.wFront}><FrontFig steer={steer} /></g>}
    </g>
  );
};
/** the fist out of the window, drawn over the door and roof */
const FistArm = (c: Cam, xf: XF, pose: Pose) => {
  const pl = seatPlane(c, xf, CAR.seat), j = solvePose(pose);
  if (!pl.side || pl.wFront > 0.5) return null;
  return <g transform={pl.side}>{cap(`M${f1(j.sh[0])} ${f1(j.sh[1])} L${f1(j.eN[0])} ${f1(j.eN[1])} L${f1(j.wN[0])} ${f1(j.wN[1])}`, BONE.width * 1.85 * 0.94)}<circle cx={j.wN[0]} cy={j.wN[1]} r={19} fill="#f7f7f5" stroke={INK} strokeWidth={3} /></g>;
};
/** the L plate (cm units, origin = top-left), red L on white; tape = strips of tape at the corners */
const LPlate: React.FC<{ s?: number; gold?: number; tape?: boolean }> = ({ s = 30, gold = 0, tape }) => (
  <g>
    {gold > 0 && <rect x={-3} y={-3} width={s + 6} height={s + 6} rx={3} fill="none" stroke={GOLD} strokeWidth={3.2} opacity={gold} />}
    <rect x={0} y={0} width={s} height={s} rx={1.5} fill="#f8f8f6" stroke={INK} strokeWidth={s * 0.05} />
    <path d={`M${s * 0.3} ${s * 0.16} h${s * 0.16} v${s * 0.5} h${s * 0.26} v${s * 0.16} h${-s * 0.42} Z`} fill={RED} />
    {tape && [[-3, -2, 35], [s - 7, -2, -35], [-3, s - 3, -35], [s - 7, s - 3, 35]].map(([x, y, r], i) => <rect key={i} x={x} y={y} width={10} height={4.5} fill="#d9d6c8" opacity={0.9} transform={`rotate(${r} ${x + 5} ${y + 2})`} />)}
  </g>
);
/** a traffic cone (grey + white band) at its centre of mass `at`, tumbled ph rad forward along `fwd` */
const coneEl = (c: Cam, key: string, at: V3, ph: number, fwd: V2, amb: number, sw: number) => {
  const cp = Math.cos(ph), sp = Math.sin(ph), lat: V2 = [-fwd[1], fwd[0]];
  const W = (x: number, y: number, z: number): V3 => { const x1 = x * cp + z * sp, z1 = -x * sp + z * cp; return [at[0] + fwd[0] * x1 + lat[0] * y, at[1] + fwd[1] * x1 + lat[1] * y, at[2] + z1]; };
  const ring = (r: number, z: number) => Array.from({ length: 12 }, (_, i) => W(Math.cos((i / 12) * PI2) * r, Math.sin((i / 12) * PI2) * r, z));
  const rz = (z: number) => 0.14 - ((z + 0.17) * 0.115) / 0.65;
  const base = hull3(c, [W(-0.18, -0.18, -0.2), W(0.18, -0.18, -0.2), W(0.18, 0.18, -0.2), W(-0.18, 0.18, -0.2), W(-0.18, -0.18, -0.17), W(0.18, -0.18, -0.17), W(0.18, 0.18, -0.17), W(-0.18, 0.18, -0.17)]);
  const body = hull3(c, [...ring(0.14, -0.17), ...ring(0.022, 0.48)]);
  const band2 = hull3(c, [...ring(rz(0.02), 0.02), ...ring(rz(0.15), 0.15)]);
  const baseFront = zOf(c, W(0, 0, -0.18)) < zOf(c, W(0, 0, 0.4));
  const b = base && <path key="b" d={dP(base)} fill="#2a2a2f" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />;
  return (
    <g key={key}>
      {!baseFront && b}
      {body && <path d={dP(body)} fill={grey(150 * (amb + 0.25))} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />}
      {band2 && <path d={dP(band2)} fill="#f2f2f2" stroke={INK} strokeWidth={sw * 0.6} strokeLinejoin="round" />}
      {baseFront && b}
    </g>
  );
};
/** standing onlooker poses (kit, root on the ground), facing +x */
const H = HIP_H;
const crowdPose = (t: number, i: number, loud: number): Pose => {
  const r = Math.sin(t * 0.95 + i * 1.7), b = Math.abs(Math.sin(t * 0.5 + i)) * 6 * loud;
  switch (i % 4) {
    case 0: return { hip: [0, -H + b], lean: -12 + 8 * r * loud, head: -24 * loud + 8 * r, hN: [AR - 12, -40 + 8 * r], hF: [26, 36], elbow: 1, fN: [22, 0], fF: [-22, 0] }; // pointing, holding belly
    case 1: return { hip: [-10, -H + 26 + b], lean: 46 + 10 * r * loud, head: 22 + 10 * r, hN: [30, 100], hF: [16, 106], elbow: 1, fN: [36, 0], fF: [-30, 0] }; // doubled over, hands on knees
    case 2: return { hip: [0, -H + b * 1.4], lean: -18 + 6 * r, head: -30 * loud, hN: [70, -AR + 30 + 10 * r], hF: [-50, -AR + 34], elbow: -1, fN: [26, 0], fF: [-26, 0] }; // arms up, cracking up
    default: return { hip: [0, -H + b * 0.5], lean: -4 + 4 * r, head: 6, hN: [64, -54], hF: [52, -40], elbow: 1, fN: [20, 0], fF: [-20, 0] }; // filming on a phone
  }
};

// =================================================================== PART A: the practice corner (day, wide). Built in "plan" coordinates
// (approach along +X on y = 0, a LEFT corner) and drawn MIRRORED in y (my) so the corner turns right and the camera sees the car's left side.
const RA = 6, CA: V2 = [0, RA];
const roadA = (s: number, r = RA): { p: V2; dir: number } => {
  if (s < 0) return { p: [s, 0], dir: 0 };
  const a = -Math.PI / 2 + s / r;
  return { p: [CA[0] + r * Math.cos(a), CA[1] + r * Math.sin(a)], dir: a + Math.PI / 2 };
};
const ATT = [0, 37, 75, 113, 151];
const attIdx = (t: number) => (t < 37 ? 0 : t < 75 ? 1 : t < 113 ? 2 : 3);
const poseA = (x: number, y: number, h: number, o: Partial<CarPose> = {}): CarPose => ({ x, y, h, roll: 0, pitch: 0, lift: 0, steer: 0, spinF: 0, spinR: 0, ...o });
const att1 = (t: number) => {
  const u = clamp(t + 16, 0, 25), x = -0.4 + 0.55 * u - 0.011 * u * u;
  return poseA(x, 0.12 * sm(-10, 9, t), 0.1 * sm(-8, 9, t), { pitch: 0.05 * sm(-16, -13, t) * (1 - sm(7, 11, t)) - 0.03 * jolt(t - 9, 0.5, 0.15), steer: 0.4, spinF: x / CAR.wr, spinR: x / CAR.wr });
};
const att2 = (t: number) => {
  const u = t - 37, v = clamp(u - 14, 0, 21);
  const s = u < 14 ? -7 + 0.45 * u : -0.7 + 0.45 * v - 0.0105 * v * v;
  const { p, dir } = roadA(Math.max(-12, s)), out: V2 = s < 0 ? [0, -1] : [(p[0] - CA[0]) / RA, (p[1] - CA[1]) / RA], off = 3.0 * ease.inOut(v / 21);
  return poseA(p[0] + out[0] * off, p[1] + out[1] * off, dir + PI2 * 1.1 * ease.out(v / 21), { roll: -0.05 * Math.sin(Math.PI * clamp(v / 21)), steer: u < 14 ? 0.3 : -0.45 * Math.sin(v * 0.5) * (1 - v / 21), spinF: s / 0.36, spinR: s / 0.36 + v * 0.5 });
};
const att3 = (t: number) => {
  const u = t - 75, uu = Math.min(u, 19);
  const s = 0.9 + 0.2 * uu - (0.1 / 0.6) * (Math.cos(0.6 * uu) - 1) + 0.14 * ease.out(clamp((u - 19) / 3));
  const { p, dir } = roadA(s);
  return poseA(p[0], p[1], dir, { pitch: 0.012 * Math.sin(uu * 0.6) + 0.055 * jolt(u - 21, 0.55, 0.17), steer: 0.35, spinF: s / 0.36, spinR: s / 0.36 });
};
const att4 = (t: number) => {
  const u = t - 113, v = clamp(u - 19, 0, 12);
  const s = u < 19 ? -4.5 + 0.42 * u : 3.48 + 0.42 * v - 0.0175 * v * v + 0.25 * sm(145, 149, t);
  const r = RA - 1.7 * sm(0, 3.5, s) - 0.9 * sm(3.6, 6, s), a = -Math.PI / 2 + Math.max(0, s) / RA;
  const p: V2 = s < 0 ? [s, 0] : [CA[0] + r * Math.cos(a), CA[1] + r * Math.sin(a)];
  const k = jolt(t - 132, 0.75, 0.15);
  return poseA(p[0], p[1], (s < 0 ? 0 : a + Math.PI / 2) + 0.25 * sm(0, 4, s), { roll: -0.12 * k, lift: 0.1 * Math.max(0, k), pitch: 0.04 * jolt(t - 133, 0.5, 0.15), steer: 0.55 * sm(-2, 2, s), spinF: s / 0.36, spinR: s / 0.36 });
};
const ATTS = [att1, att2, att3, att4];
/** plan -> drawn world (mirror in y) */
const my = (p: CarPose): CarPose => ({ ...p, y: -p.y, h: -p.h, roll: -p.roll, steer: -p.steer });
const carA = (t: number): CarPose => my(ATTS[attIdx(t)](t));
const youA = (t: number): Pose => {
  const i = attIdx(t);
  if (i === 0) return mixPose(GRIP(1.2 * jolt(t + 3, 0.5, 0.13) + 0.6 * jolt(t - 9, 0.5, 0.15)), SLUMP, sm(14, 20, t) * 0.8);
  if (i === 1) return mixPose(GRIP(0), PANIC(t), sm(51, 55, t) * (1 - sm(68, 74, t) * 0.4));
  if (i === 2) return mixPose(GRIP(1.3 * jolt(t - 94, 0.5, 0.15)), SLUMP, sm(99, 104, t));
  return mixPose(GRIP(1.4 * jolt(t - 132, 0.5, 0.14) + 0.6 * jolt(t - 145, 0.5, 0.15)), PANIC(t), sm(134, 138, t) * (1 - sm(142, 146, t)));
};
const CONE_P: V2[] = [
  ...Array.from({ length: 10 }, (_, i) => { const a = (-90 + i * 10) * D2R; return [CA[0] + 9 * Math.cos(a), CA[1] + 9 * Math.sin(a)] as V2; }),
  ...Array.from({ length: 5 }, (_, i) => { const a = (-80 + i * 17.5) * D2R; return [CA[0] + 2.4 * Math.cos(a), CA[1] + 2.4 * Math.sin(a)] as V2; }),
  ...[-13, -9.5, -6, -2.5].flatMap((x) => [[x, -3], [x, 3]] as V2[]),
  ...[9.5, 13].flatMap((y) => [[3, y], [9, y]] as V2[]),
];
type ConeS = { x: number; z: number; ph: number };
const coneSim = (vx: number, vz: number, w: number, n: number): ConeS[] => {
  const out: ConeS[] = [], pts: V2[] = [[0, 0.5], [0.18, -0.2], [-0.18, -0.2]];
  let x = 0, z = 0.2, ph = 0, VX = vx, VZ = vz, W = w;
  for (let f = 0; f <= n; f++) {
    out.push({ x, z, ph });
    for (let s = 0; s < 4; s++) {
      VZ -= 0.0109 / 4; x += VX / 4; z += VZ / 4; ph += W / 4;
      const minz = Math.min(...pts.map(([px, pz]) => -px * Math.sin(ph) + pz * Math.cos(ph)));
      if (z + minz < 0) {
        z = -minz;
        if (VZ < 0) { VZ = -VZ * 0.3; VX *= 0.72; W *= 0.6; }
        const rest = Math.abs(ph) > 0.6 ? Math.sign(ph) * 1.22 : 0;
        W += (rest - ph) * 0.012; W *= 0.92; VX *= 0.975;
      }
    }
  }
  return out;
};
type Hit = { t0: number; dir: V2; sim: ConeS[] };
const HITS: (Hit | null)[][] = [0, 1, 2, 3].map((k) => CONE_P.map((p, ci) => {
  const t0 = k === 0 ? -16 : ATT[k], t1 = ATT[k + 1], fn = ATTS[k];
  for (let t = t0; t < t1; t++) {
    const q = fn(t), dx = p[0] - q.x, dy = p[1] - q.y, ch = Math.cos(q.h), sh = Math.sin(q.h), lx = dx * ch + dy * sh, ly = -dx * sh + dy * ch;
    if (Math.abs(lx) < 2.4 && Math.abs(ly) < 1.1) {
      const n = fn(t + 1), vx = n.x - q.x, vy = n.y - q.y, sp = Math.hypot(vx, vy), r = hash(ci * 7 + k * 31);
      const dir: V2 = sp > 1e-3 ? [vx / sp + (r - 0.5) * 0.5, vy / sp + (hash(ci + k) - 0.5) * 0.5] : [ch, sh];
      const L = Math.hypot(dir[0], dir[1]);
      return { t0: t, dir: [dir[0] / L, dir[1] / L], sim: coneSim(sp * 1.35 + 0.03, 0.05 + 0.05 * r, 0.14 + 0.14 * r, Math.max(2, t1 - t + 2)) };
    }
  }
  return null;
}));
const coneStateA = (ci: number, t: number) => {
  const h = HITS[attIdx(t)][ci], p = CONE_P[ci];
  if (!h || t <= h.t0) return { p: [p[0], -p[1], 0.2] as V3, ph: 0, dir: [1, 0] as V2 };
  const u = t - h.t0, i = Math.min(Math.floor(u), h.sim.length - 2), f = Math.min(1, u - i), a = h.sim[i], b = h.sim[i + 1], x = lerp(a.x, b.x, f);
  return { p: [p[0] + h.dir[0] * x, -(p[1] + h.dir[1] * x), lerp(a.z, b.z, f)] as V3, ph: lerp(a.ph, b.ph, f), dir: [h.dir[0], -h.dir[1]] as V2 };
};
// the crowd of onlookers standing behind a barrier (drawn world: camera side is +y)
const BAR_Y = 5.9;
const PEOPLE: { x: number; y: number; ph: number }[] = [-1.7, -0.6, 0.3, 3.0, 3.9, 4.8].map((x, i) => ({ x, y: BAR_Y + 0.5 + (i % 2) * 0.5, ph: i }));
const BUB: { on: [number, number]; who: number; s: string }[] = [
  { on: [-10, 22], who: 2, s: "HA HA" }, { on: [58, 74], who: 3, s: "HA HA" }, { on: [96, 112], who: 1, s: "HA HA" }, { on: [134, 150], who: 4, s: "HA HA HA" },
];
const camA = (t: number): Cam => {
  const k = sm(0, 151, t) * 0.07, p0: V3 = [1.4, 13.6, 4.4], tg: V3 = [2.0, -2.2, 0.3];
  const c = lookAt(lerp3(p0, tg, k), tg, 1120), [sx, sy] = shake(t, 132, 10, 12);
  c.ox = sx; c.oy = sy;
  return c;
};
// lot details (drawn world)
const PATCHES = Array.from({ length: 46 }, (_, i) => { const r = rng(900 + i); const x = -22 + r() * 40, y = -20 + r() * 26, w = 0.8 + r() * 2.6, d = 0.5 + r() * 1.8, a = r() * 3; return { x, y, w, d, a, dark: r() > 0.45 }; });
const DONUTS: { c: V2; r: number }[] = [{ c: [-9, -8], r: 2.2 }, { c: [-6.5, -9.5], r: 1.6 }, { c: [11, -9], r: 2.6 }, { c: [-14, 2.5], r: 1.9 }];
const POLES: V2[] = [[-12, -14], [6, -16], [16, -6]];

const WorldA: React.FC<{ t: number }> = ({ t }) => {
  const c = camA(t), cp = carA(t), amb = 0.66;
  const hy = c.cy + c.F * Math.tan(c.pitch) + c.oy;
  const P = (pts: V3[], fill: string, key: string | number, extra: React.SVGProps<SVGPathElement> = {}) => { const s = projPoly(c, pts); return s ? <path key={key} d={dP(s)} fill={fill} {...extra} /> : null; };
  const quadXZ = (x0: number, x1: number, y: number, z0: number, z1: number): V3[] => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
  const BY = -40;
  const bld: React.ReactNode[] = [P(quadXZ(-34, 38, BY, 0, 9), "#b2b3b8", "bw", { stroke: INK, strokeWidth: 2 })];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) bld.push(P(quadXZ(-32 + i * 4.4, -30 + i * 4.4, BY + 0.1, 1.5 + r * 3.4, 3.7 + r * 3.4), "#8c8d94", `w${r}${i}`, { stroke: INK, strokeWidth: 1.5 }));
  bld.push(P(quadXZ(-7, 13, BY + 0.2, 7.0, 8.7), "#2a2a30", "sg", { stroke: INK, strokeWidth: 2 }));
  const signM = planeM(c, [3, BY + 0.3, 7.85], [-1, 0, 0], [0, 0, -1], 1);
  const fence: React.ReactNode[] = [];
  for (let x = -28; x <= 34; x += 3) { const a = proj(c, [x, -24, 0]), b = proj(c, [x, -24, 1.8]); if (a && b) fence.push(<line key={`f${x}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#6c6d74" strokeWidth={2.5} />); }
  for (const z of [0.9, 1.8]) { const a = proj(c, [-28, -24, z]), b = proj(c, [34, -24, z]); if (a && b) fence.push(<line key={`r${z}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#6c6d74" strokeWidth={2.5} />); }
  const trees = [[-16, -30], [-4, -33], [12, -31], [24, -28]].map(([x, y], i) => {
    const a = proj(c, [x, y, 0]), b = proj(c, [x, y, 4.6]), z = zOf(c, [x, y, 3]);
    if (!a || !b) return null;
    const r = (2.5 * c.F) / z;
    return <g key={`t${i}`}><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#5d5e65" strokeWidth={(0.32 * c.F) / z} /><circle cx={b[0]} cy={b[1] - r * 0.4} r={r} fill="#9d9ea5" stroke={INK} strokeWidth={2} /><circle cx={b[0] - r * 0.5} cy={b[1] + r * 0.1} r={r * 0.7} fill="#a8a9af" stroke={INK} strokeWidth={2} /><circle cx={b[0] + r * 0.45} cy={b[1] - r * 0.05} r={r * 0.6} fill="#95969d" stroke={INK} strokeWidth={2} /></g>;
  });
  const poles = POLES.map(([x, y], i) => {
    const a = proj(c, [x, y, 0]), b = proj(c, [x, y, 6.5]), hd = proj(c, [x + 0.9, y, 6.4]), z = zOf(c, [x, y, 3]);
    if (!a || !b || !hd) return null;
    return <g key={`p${i}`}><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#4c4d54" strokeWidth={Math.max(2, (0.18 * c.F) / z)} /><line x1={b[0]} y1={b[1]} x2={hd[0]} y2={hd[1]} stroke="#4c4d54" strokeWidth={Math.max(2, (0.12 * c.F) / z)} /><ellipse cx={hd[0]} cy={hd[1] + 3} rx={Math.max(4, (0.35 * c.F) / z)} ry={Math.max(2, (0.12 * c.F) / z)} fill="#e9e9ec" stroke={INK} strokeWidth={1.5} /></g>;
  });
  // ground: patches, painted parking bays, old donut marks, the road + edge lines + kerb
  const patches = PATCHES.map((q, i) => { const ca = Math.cos(q.a), sa = Math.sin(q.a); const pts: V3[] = [[-q.w, -q.d], [q.w, -q.d * 0.7], [q.w * 0.8, q.d], [-q.w * 0.9, q.d * 0.8]].map(([u, v]) => [q.x + u * ca - v * sa, q.y + u * sa + v * ca, 0.002]); return P(pts, q.dark ? "#000" : "#fff", `pt${i}`, { opacity: q.dark ? 0.07 : 0.06 }); });
  const bays: string[] = [];
  for (let x = -20; x <= 20; x += 2.8) { const s = projPoly(c, [[x, -15, 0.004], [x + 0.12, -15, 0.004], [x + 0.12, -20, 0.004], [x, -20, 0.004]]); if (s) bays.push(dP(s)); }
  { const s = projPoly(c, [[-20, -15, 0.004], [20.1, -15, 0.004], [20.1, -15.12, 0.004], [-20, -15.12, 0.004]]); if (s) bays.push(dP(s)); }
  const donuts = DONUTS.map((d) => ribbon(c, Array.from({ length: 41 }, (_, i) => [d.c[0] + Math.cos((i / 40) * PI2) * d.r, d.c[1] + Math.sin((i / 40) * PI2) * d.r * 0.8, 0.004] as V3), 0.22)).join(" ");
  const centre: V3[] = [];
  for (let s = -30; s <= RA * (Math.PI / 2) + 24; s += 0.5) { const q = s <= RA * (Math.PI / 2) ? roadA(s).p : [CA[0] + RA, CA[1] + (s - RA * (Math.PI / 2))] as V2; centre.push([q[0], -q[1], 0.003]); }
  const road = band(c, centre, 7.6), edges = ribbon(c, offsetPts(centre, 3.5), 0.14) + " " + ribbon(c, offsetPts(centre, -3.5), 0.14);
  const dash: string[] = [];
  for (let i = 0; i + 3 < centre.length; i += 6) { const s = ribbon(c, centre.slice(i, i + 3), 0.12); if (s) dash.push(s); }
  const kerb = ["", ""];
  for (let i = 0; i < 14; i++) {
    const a0 = (-90 + i * 6.5) * D2R, a1 = a0 + 6.5 * D2R, q = (a: number, r: number): V3 => [CA[0] + r * Math.cos(a), -(CA[1] + r * Math.sin(a)), 0.006];
    const s = projPoly(c, [q(a0, 3.0), q(a1, 3.0), q(a1, 3.6), q(a0, 3.6)]);
    if (s) kerb[i % 2] += dP(s);
  }
  const shadow = projPoly(c, [[-2.3, -1.1], [2.3, -1.1], [2.3, 1.1], [-2.3, 1.1]].map(([x, y]) => flatXf(cp)([x, y, 0.004])));
  // exhaust coughs (stall, kerb, restart)
  const puffs: React.ReactNode[] = [];
  [94, 132, 145].forEach((e, j) => {
    const u = t - e; if (u < 0 || u > 26 || attIdx(e) !== attIdx(t)) return;
    const ex = bodyXf(carA(e))([-2.3, 0.4, 0.35]);
    for (let i = 0; i < 4; i++) {
      const v = u - i * 1.5; if (v < 0) continue;
      const q = proj(c, [ex[0] - 0.05 * v * (1 + i * 0.25), ex[1] - 0.02 * v * (i - 1.5), ex[2] + 0.012 * v]), z = zOf(c, ex);
      if (q) puffs.push(<circle key={`x${j}${i}`} cx={q[0]} cy={q[1]} r={((0.08 + 0.022 * v) * c.F) / z} fill="#55565c" opacity={0.55 * (1 - v / 26)} />);
    }
  });
  const skid: React.ReactNode[] = [];
  const skidOn = (tt: number) => (tt < 10 ? 1 - sm(4, 10, tt) : tt >= 50 && tt < 72 ? 1 - sm(64, 72, tt) : tt >= 131 && tt < 140 ? 1 - sm(134, 140, tt) : 0);
  for (let e = t - 24; e <= t; e++) {
    if (attIdx(e) !== attIdx(t) || skidOn(e) <= 0.02) continue;
    const q = carA(e), age = t - e;
    for (const side of [-1, 1]) {
      const w = flatXf(q)([-1.45, side * 0.86, 0.2]), s = proj(c, [w[0], w[1], w[2] + 0.02 * age]);
      if (s) skid.push(<circle key={`${e}${side}`} cx={s[0]} cy={s[1]} r={((0.25 + 0.05 * age) * c.F) / zOf(c, w)} fill="#e2e2e6" opacity={0.4 * skidOn(e) * (1 - age / 24)} />);
    }
  }
  // fresh skid marks of the current try
  const marks: string[] = [];
  for (const side of [-1, 1]) {
    const pts: V3[] = [];
    for (let e = ATT[attIdx(t)] - (attIdx(t) === 0 ? 16 : 0); e <= t; e++) if (skidOn(e) > 0.1) { const w = flatXf(carA(e))([-1.45, side * 0.86, 0.005]); pts.push(w); }
    if (pts.length > 1) marks.push(ribbon(c, pts, 0.3));
  }
  const cones = CONE_P.map((_, ci) => ({ ci, s: coneStateA(ci, t) })).map((q) => ({ ...q, z: zOf(c, q.s.p) }));
  const carZ = zOf(c, [cp.x, cp.y, 0.6]);
  const coneEls = (sel: (z: number) => boolean) => cones.filter((q) => sel(q.z)).sort((a, b) => b.z - a.z).map((q) => coneEl(c, `c${q.ci}`, q.s.p, q.s.ph, q.s.dir, amb, clamp((2.4 * c.F) / q.z / 170, 1, 2.8)));
  const youPose = youA(t);
  const details = (xf: XF, nearS: number) => {
    const ax = nrm3(sub3(xf([1, 0, 0]), xf([0, 0, 0]))), ay = nrm3(sub3(xf([0, 0, 0]), xf([0, 0, 1])));
    const plate = planeM(c, xf([nearS < 0 ? -0.05 : 0.31, nearS * (CAR.lw + 0.006), 0.66]), nearS < 0 ? ax : mul3(ax, -1), ay, 0.01);
    return <g>{plate && <g transform={plate}><LPlate s={36} tape /></g>}</g>;
  };
  const pv = attIdx(t - 1) === attIdx(t) ? carA(t - 1) : cp, spdA = Math.hypot(cp.x - pv.x, cp.y - pv.y);
  const carEl = drawCar(c, CAR_A, cp, { amb, inside: (xf) => Driver(c, xf, CAR.seat, youPose, cp.steer * 4), details, plain: true, dirty: true, blur: clamp((spdA - 0.12) / 0.3) });
  // the barrier + the standing crowd
  const barrier: React.ReactNode[] = [];
  for (let x = -4.6; x <= 8; x += 2.1) {
    const q = hull3(c, box([x + 1.05, BAR_Y, 0], [1, 0, 0], [0, 1, 0], 2.0, 0.06, 0.95, 1.05)), l1 = proj(c, [x + 0.1, BAR_Y, 0]), l2 = proj(c, [x + 0.1, BAR_Y, 1.0]);
    if (l1 && l2) barrier.push(<line key={`bl${x}`} x1={l1[0]} y1={l1[1]} x2={l2[0]} y2={l2[1]} stroke="#55565d" strokeWidth={4} />);
    for (const z of [0.3, 0.6]) { const a = proj(c, [x + 0.1, BAR_Y, z]), b = proj(c, [x + 2.0, BAR_Y, z]); if (a && b) barrier.push(<line key={`bv${x}${z}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#7a7b82" strokeWidth={2.5} />); }
    if (q) barrier.push(<path key={`bt${x}`} d={dP(q)} fill="#b8b9bf" stroke={INK} strokeWidth={2} />);
  }
  const heads: (V2 | null)[] = [];
  const people = PEOPLE.map((o, i) => ({ o, i, z: zOf(c, [o.x, o.y, 1]) })).sort((a, b) => b.z - a.z).map(({ o, i }) => {
    const loud = BUB.some((b) => b.who === i && t >= b.on[0] && t <= b.on[1]) ? 1 : 0.6;
    const base: V3 = [o.x, o.y, 0], m = billboard(c, base, KP), pose = crowdPose(t, i, loud), j = solvePose(pose), flip = o.x > 1.5;
    const hd = proj(c, add3(base, [0, 0, -j.head[1] * KP])), hx = (j.head[0] * (flip ? -1 : 1) * c.F * KP) / zOf(c, base);
    heads[i] = hd ? [hd[0] + hx, hd[1]] : null;
    return m && <g key={i} transform={m}><Hero x={0} y={0} pose={pose} look={{ ...GREY_LOOK, body: "#b9b9bf", far: "#88888f" }} flip={flip} shadow={0.25} hold={i % 4 === 3 ? (jj) => <rect x={jj.wN[0] - 6} y={jj.wN[1] - 22} width={12} height={22} rx={2} fill="#1b1b20" stroke={INK} strokeWidth={2} /> : undefined} /></g>;
  });
  const b = BUB.find((q) => t >= q.on[0] && t <= q.on[1]);
  let bubble: React.ReactNode = null;
  if (b && heads[b.who]) {
    const h = heads[b.who] as V2, out = 1 - ease.in(clamp((t - b.on[1] + 3) / 3)), k = b.on[0] < 0 ? out : lerp(0.6, 1, ease.back(clamp((t - b.on[0]) / 6))) * out;
    bubble = <Bubble x={h[0]} y={h[1] - 140} s={b.s} tail={[h[0] + 4, h[1] - 52]} size={58} k={k} red />;
  }
  const fails = t < 56 ? 1 : t < 94 ? 2 : t < 113 ? 3 : t < 132 ? Math.round(lerp(3, 46, ease.inOut(clamp((t - 113) / 11)))) : 47;
  const pop = [56, 94, 132].reduce((a, e) => Math.max(a, t >= e && t < e + 8 ? Math.sin(((t - e) / 8) * Math.PI) : 0), 0);
  return (
    <g>
      <defs><linearGradient id="dr-skyA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c4c5ca" /><stop offset="1" stopColor="#e3e4e8" /></linearGradient>
        <linearGradient id="dr-gndA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#97989e" /><stop offset="1" stopColor="#7b7c82" /></linearGradient></defs>
      <rect x={-50} y={-50} width={1180} height={hy + 50} fill="url(#dr-skyA)" />
      {bld}
      {signM && <g transform={signM}><text x={0} y={0.36} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={1.05} fill="#f0f0f0" letterSpacing={0.08}>DRIVING SCHOOL</text></g>}
      {trees}
      <rect x={-50} y={hy} width={1180} height={2000} fill="url(#dr-gndA)" />
      {fence}
      {poles}
      {patches}
      <path d={bays.join(" ")} fill="#ececee" opacity={0.75} />
      <path d={donuts} fill="#1a1a1e" opacity={0.28} />
      <path d={road} fill="#67686e" stroke="#67686e" strokeWidth={1} />
      <path d={edges} fill="#ececee" opacity={0.9} />
      <path d={dash.join(" ")} fill="#ececee" opacity={0.7} />
      <path d={kerb[0]} fill="#f0f0f0" /><path d={kerb[1]} fill="#3a3a40" />
      <path d={marks.join(" ")} fill="#18181c" opacity={0.6} />
      {shadow && <path d={dP(shadow)} fill="#000" opacity={0.3} filter="url(#k-blur10)" />}
      {coneEls((z) => z > carZ + 1)}
      {puffs.length > 0 && <g filter="url(#k-blur4)">{puffs}</g>}
      {skid.length > 0 && <g filter="url(#k-blur10)">{skid}</g>}
      {carEl}
      {coneEls((z) => z <= carZ + 1)}
      {barrier}
      {people}
      {youTag(c, cp, false)}
      {bubble}
      <Count x={64} y={770} label="FAILS" value={`${fails}`} c={RED} anchor="start" size={84} k={1 + 0.22 * pop} />
    </g>
  );
};

// =================================================================== PART B: the oval stadium (night)
const T0B = FLIP;
const rateB = (t: number) => (t < 186 ? 1 : t < 192 ? lerp(1, 0.35, ease.inOut((t - 186) / 6)) : t < 212 ? 0.35 : t < 222 ? lerp(0.35, 1, ease.inOut((t - 212) / 10)) : 1);
const TAUS: number[] = (() => { const a = [0]; let acc = 0; for (let f = 0; f < 160; f++) { for (let k = 0; k < 8; k++) acc += rateB(T0B + f + (k + 0.5) / 8) / 8; a.push(acc); } return a; })();
const tauAt = (t: number) => { if (t <= T0B) return t - T0B; const u = t - T0B, i = Math.min(Math.floor(u), TAUS.length - 2); return lerp(TAUS[i], TAUS[i + 1], u - i); };
const tOfTau = (tau: number) => {
  if (tau <= 0) return T0B + tau;
  let lo = 0, hi = TAUS.length - 1;
  if (tau >= TAUS[hi]) return T0B + hi + (tau - TAUS[hi]);
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (TAUS[mid] <= tau) lo = mid; else hi = mid; }
  return T0B + lo + (tau - TAUS[lo]) / (TAUS[hi] - TAUS[lo]);
};
// the oval (counter-clockwise = left turns): bottom straight (+X), the near bend (centre (LS/2, 0)), top straight (-X), the far bend
const LS = 120, RO = 40, TW = 16, PER = 2 * LS + 2 * Math.PI * RO;
/** s = 0 at the start of the near bend; wraps around the oval */
const ovalAt = (s0: number): { p: V2; dir: number } => {
  let s = ((s0 % PER) + PER) % PER;
  const B = Math.PI * RO;
  if (s < B) { const a = -Math.PI / 2 + s / RO; return { p: [LS / 2 + RO * Math.cos(a), RO * Math.sin(a)], dir: a + Math.PI / 2 }; }
  s -= B;
  if (s < LS) return { p: [LS / 2 - s, RO], dir: Math.PI };
  s -= LS;
  if (s < B) { const a = Math.PI / 2 + s / RO; return { p: [-LS / 2 + RO * Math.cos(a), RO * Math.sin(a)], dir: a + Math.PI / 2 }; }
  s -= B;
  return { p: [-LS / 2 + s, -RO], dir: 0 };
};
const leftOf = (dir: number): V2 => [-Math.sin(dir), Math.cos(dir)];
const TSNAP = tauAt(227), TC = tauAt(246), TSTOP = 16, VD = 1.4, V1 = 1.9, S0 = 30;
const vAt = (tau: number) => (tau < TSNAP ? VD : tau < TC ? lerp(VD, V1, ease.inOut((tau - TSNAP) / 10)) : V1 * Math.max(0, 1 - (tau - TC) / TSTOP));
const ST0 = -60, SDT = 0.25;
const STAB: number[] = (() => { const a: number[] = []; let s = S0 + VD * ST0; for (let i = 0; i <= (200 - ST0) / SDT; i++) { a.push(s); const tau = ST0 + i * SDT; s += ((vAt(tau) + vAt(tau + SDT)) / 2) * SDT; } return a; })();
const sAt = (tau: number) => { const u = (tau - ST0) / SDT, i = clamp(Math.floor(u), 0, STAB.length - 2); return lerp(STAB[i], STAB[i + 1], u - i); };
const BETA0 = 35 * D2R;
const betaAt = (t: number) => BETA0 * (1 - sm(227, 234, t));
const stopYaw = (t: number) => 0.3 * Math.sin(Math.PI * clamp((t - 247) / 16)) + 0.08 * sm(247, 263, t);
const carB = (t: number): CarPose & { s: number; tau: number; dir: number } => {
  const tau = tauAt(t), s = sAt(tau), { p, dir } = ovalAt(s), b = betaAt(t), st = Math.sin(Math.PI * clamp((t - 247) / 16));
  const steer = -b * 0.8 + 0.04 * Math.sin(t * 0.21) * (b / BETA0) - 0.3 * st;
  const roll = 0.045 * (b / BETA0) + 0.04 * st;
  const pitch = -0.035 * jolt(t - 227, 0.3, 0.1) + 0.045 * sm(244, 248, t) * (1 - sm(257, 262, t)) - 0.03 * jolt(t - 261, 0.45, 0.14);
  return { x: p[0], y: p[1], h: dir + b + stopYaw(t), roll, pitch, lift: 0, steer, spinF: s / CAR.wr, spinR: s / CAR.wr + 0.9 * (tau + 60), s, tau, dir };
};
// the chasing pack (grey race cars): behind him on the line, drifting a beat later, dropping back after he snaps straight
const PACK = [{ ds: -10, lat: -2.6, g: 168 }, { ds: -16, lat: 2.8, g: 140 }, { ds: -23, lat: -0.6, g: 186 }, { ds: -30, lat: 3.4, g: 120 }, { ds: -36, lat: -3.2, g: 155 }, { ds: -43, lat: 1.0, g: 132 }];
const packAt = (t: number, i: number): CarPose & { s: number } => {
  const q = PACK[i], tt = Math.min(t, 246), sLead = sAt(tauAt(tt));
  const s = sLead + q.ds * (0.6 + 0.4 * sm(222, 238, tt)) * (1 + 0.7 * sm(227, 246, tt)) + (t > 246 ? 2.2 * (t - 246) : 0);
  const { p, dir } = ovalAt(s), l = leftOf(dir), b = BETA0 * (0.85 + 0.15 * Math.sin(i * 2.1)) * (1 - sm(232 + i * 2, 240 + i * 2, t));
  return { x: p[0] + l[0] * q.lat, y: p[1] + l[1] * q.lat, h: dir + b, roll: 0.04, pitch: 0, lift: 0, steer: -b * 0.8, spinF: s / CAR.wr, spinR: s / CAR.wr * 1.5, s };
};
const smokeK = (t: number) => (t < 227 ? 1 : t < 240 ? 0.75 * (1 - sm(232, 240, t)) : 0) + (t >= 246 ? 0.38 * sm(246, 249, t) * (1 - sm(256, 264, t)) : 0);
const rearW = (cp: CarPose, side: number): V3 => flatXf(cp)([CAR.wx[0] - 0.12, side * (CAR.wy + 0.05), 0.1]);
type Puff = { p: V3; r: number; a: number };
const SM_DT = 0.5, SM_LIFE = 90;
const smokeAt = (t: number): Puff[] => {
  const tauN = tauAt(t), out: Puff[] = [];
  for (let i = Math.ceil((tauN - SM_LIFE) / SM_DT); i <= Math.floor(tauN / SM_DT); i++) {
    const ti = i * SM_DT, tr = tOfTau(ti), k = smokeK(tr);
    if (k < 0.04) continue;
    const age = tauN - ti, cp = carB(tr), cq = carB(tOfTau(ti + 0.5)), vel: V2 = [(cq.x - cp.x) * 2, (cq.y - cp.y) * 2];
    for (const side of [-1, 1]) {
      const r = rng(i * 13 + (side > 0 ? 7 : 3)), e = rearW(cp, side), drag = 1 - Math.exp(-age / 6);
      const p: V3 = [e[0] + vel[0] * 2.2 * drag + (r() - 0.5) * 0.06 * age, e[1] + vel[1] * 2.2 * drag + (r() - 0.5) * 0.06 * age, 0.25 + 0.6 * (1 - Math.exp(-age / 18)) + 0.01 * age + r() * 0.2];
      const rad = (0.35 + 1.15 * (1 - Math.exp(-age / 14)) + 0.01 * age) * (0.75 + 0.5 * r()) * Math.sqrt(k);
      out.push({ p, r: rad, a: 0.45 * (1 - 0.35 * sm(182, 190, t) * (1 - sm(240, 250, t))) * k * Math.pow(1 - age / SM_LIFE, 1.4) * clamp(age / 1.2) });
    }
  }
  return out;
};
/** a short cheap smoke trail for a pack car (points back along its own path) */
const packSmoke = (t: number, i: number): Puff[] => {
  const out: Puff[] = [];
  for (let k = 0; k < 9; k++) {
    const tt = t - k * 2.2, q = packAt(tt, i), on = 1 - sm(232 + i * 2, 240 + i * 2, tt);
    if (on < 0.05) continue;
    const e = rearW(q, k % 2 ? 1 : -1);
    out.push({ p: [e[0], e[1], 0.3 + k * 0.06], r: (0.5 + k * 0.22) * on, a: 0.3 * on * (1 - k / 9) });
  }
  return out;
};
const S_LINE = sAt(TC) + 2.1;
const LINE = ovalAt(S_LINE), LINE_P = LINE.p, DIRS: V2 = [Math.cos(LINE.dir), Math.sin(LINE.dir)], LAT = leftOf(LINE.dir);
const LOOP: V3[] = Array.from({ length: 241 }, (_, i) => { const q = ovalAt((i / 240) * PER).p; return [q[0], q[1], 0.003] as V3; });
const PLATE_L: V3 = [CAR.mirror[0], 0.02, CAR.mirror[2] - 0.1];
const swingAt = (t: number) => 0.14 * Math.sin(t * 0.13) * (1 - sm(222, 230, t)) - 0.55 * jolt(t - 227, 0.3, 0.05) + 0.5 * jolt(t - 247, 0.3, 0.045) - 0.42 * jolt(t - 261, 0.28, 0.03);
// camera: high aerial over the near bend -> zoom down to a low camera on the car's LEFT, tracking alongside -> push-in on the plate
const AERIAL_P: V3 = [LS / 2 + 150, -40, 135], AERIAL_T: V3 = [LS / 2 - 30, 0, 0];
const alongP = (t: number): { p: V3; tg: V3 } => {
  const q = carB(Math.min(t, 263)), l = leftOf(q.dir), f: V2 = [Math.cos(q.dir), Math.sin(q.dir)], d = 8.6 - 1.6 * sm(196, 205, t) * (1 - sm(206, 218, t)), back = 4.5 * (1 - sm(236, 256, t)), ahead = 5.5 * (1 - sm(240, 262, t)) + 1.0;
  const fin: V3 = [q.x + l[0] * d + f[0] * ahead, q.y + l[1] * d + f[1] * ahead, 1.0 + 0.5 * (1 - sm(240, 262, t))], finT: V3 = [q.x - f[0] * back, q.y - f[1] * back, 0.62];
  // through the bend: 6.3 m away on a bearing 62 deg left of the travel line, looking slightly back -> the car big, nose-in, the pack behind it
  const br = 62 * D2R, R = 6.3, bend: V3 = [q.x + (f[0] * Math.cos(br) + l[0] * Math.sin(br)) * R, q.y + (f[1] * Math.cos(br) + l[1] * Math.sin(br)) * R, 1.75], bendT: V3 = [q.x - f[0] * 0.5, q.y - f[1] * 0.5, 0.55];
  const w = sm(234, 248, t);
  return { p: lerp3(bend, fin, w), tg: lerp3(bendT, finT, w) };
};
const camB = (t: number): Cam => {
  const cp = carB(t), carT: V3 = [cp.x, cp.y, 0.62];
  const z = sm(158, 194, t), a = alongP(t);
  let pos = lerp3(AERIAL_P, a.p, z);
  pos[2] = lerp(AERIAL_P[2], a.p[2], Math.pow(z, 0.8));
  let tg = lerp3(lerp3(AERIAL_T, carT, sm(151, 170, t) * 0.6), a.tg, sm(160, 190, t));
  const F = lerp(900, 1000, z);
  const pin = sm(268, 292, t);
  if (pin > 0) {
    const plate = bodyXf(cp)(PLATE_L), d: V2 = [pos[0] - plate[0], pos[1] - plate[1]], L = Math.hypot(d[0], d[1]) || 1;
    pos = lerp3(pos, [plate[0] + (d[0] / L) * 4.6, plate[1] + (d[1] / L) * 4.6, plate[2] + 0.35], pin);
    tg = lerp3(tg, [plate[0], plate[1], plate[2] + 0.3], pin);
  }
  const c = lookAt(pos, tg, F);
  const s1 = shake(t, 205, 8, 12);
  c.ox = s1[0]; c.oy = s1[1];
  return c;
};

// ---------------------------------------------------------------- stadium pieces (stands follow the oval)
const STAND: V3[] = Array.from({ length: 73 }, (_, i) => { const q = ovalAt((i / 72) * PER); return [q.p[0], q.p[1], q.dir] as V3; });
const outward = (i: number): V2 => { const l = leftOf(STAND[i][2]); return [-l[0], -l[1]]; };
const sPt = (i: number, off: number, z: number): V3 => { const o = outward(i); return [STAND[i][0] + o[0] * off, STAND[i][1] + o[1] * off, z]; };
const NTOW = 8;
const TOWERS: V3[] = Array.from({ length: NTOW }, (_, i) => sPt(Math.round((i + 0.5) * (72 / NTOW)) % 72, 48, 34));
const Stadium: React.FC<{ c: Cam; t: number }> = ({ c, t }) => {
  const items: { z: number; el: React.ReactNode }[] = [];
  const up = sm(244, 250, t), rate = 0.008 + 0.024 * up;
  for (let i = 0; i < 72; i++) {
    const A = sPt(i, 14, 1.8), B = sPt(i + 1, 14, 1.8), C = sPt(i + 1, 34, 16), D = sPt(i, 34, 16);
    const cm = lerp3(lerp3(A, B, 0.5), lerp3(C, D, 0.5), 0.5), zc = zOf(c, cm);
    if (zc < 1) continue;
    const sc = proj(c, cm);
    if (!sc || sc[0] < -1200 || sc[0] > 2280) continue;
    const wall = projPoly(c, [sPt(i, 9, 0), sPt(i + 1, 9, 0), sPt(i + 1, 9, 1.2), sPt(i, 9, 1.2)]);
    const bank = projPoly(c, [A, B, C, D]), back = projPoly(c, [D, C, sPt(i + 1, 34.5, 20), sPt(i, 34.5, 20)]), roof = projPoly(c, [sPt(i, 22, 21), sPt(i + 1, 22, 21), sPt(i + 1, 35, 21), sPt(i, 35, 21)]);
    const tones = ["", "", ""], heads: string[] = [], arms: string[] = [], flashes: React.ReactNode[] = [];
    const NR = 12, NC = 16;
    for (let r = 0; r < NR; r++) for (let q = 0; q < NC; q++) {
      const u = (q + 0.5 + (r % 2) * 0.4) / NC, v = (r + 0.5) / NR, kk = i * 1000 + r * 40 + q;
      const P3 = lerp3(lerp3(A, B, u), lerp3(D, C, u), v), k3 = toCam(c, P3);
      if (k3[2] < 1) continue;
      const pm = c.F / k3[2], s2 = toScr(c, k3);
      if (s2[0] < -40 || s2[0] > 1120 || s2[1] < -40 || s2[1] > 1960) continue;
      const jump = up * (0.15 + 0.2 * Math.max(0, Math.sin(t * 0.55 + hash(kk) * 6))) * pm, h = (0.45 + 0.3 * up) * pm, w = 0.42 * pm, hd = 0.12 * pm;
      const x = s2[0], y = s2[1] - jump;
      tones[Math.floor(hash(kk * 3.1) * 3)] += `M${f1(x - w / 2)} ${f1(y)}h${f1(w)}v${f1(-h)}h${f1(-w)}Z`;
      heads.push(`M${f1(x - hd)} ${f1(y - h - hd * 0.7)}a${f1(hd)} ${f1(hd)} 0 1 0 ${f1(2 * hd)} 0a${f1(hd)} ${f1(hd)} 0 1 0 ${f1(-2 * hd)} 0`);
      if (up > 0.2 && pm > 4) { const ay = y - h * 0.9, wa = Math.sin(t * 0.6 + kk) * 0.15 * pm; arms.push(`M${f1(x - w * 0.45)} ${f1(ay)}l${f1(-0.12 * pm + wa)} ${f1(-0.5 * pm * up)}M${f1(x + w * 0.45)} ${f1(ay)}l${f1(0.12 * pm + wa)} ${f1(-0.5 * pm * up)}`); }
      if (hash(kk * 1.37 + Math.floor(t / 2) * 7.11) < rate) {
        const fr = Math.max(2.2, 0.16 * pm);
        flashes.push(<g key={kk}><circle cx={x} cy={y - h * 0.8} r={fr * 3.2} fill="#fff" opacity={0.3} /><circle cx={x} cy={y - h * 0.8} r={fr} fill="#fff" /></g>);
      }
    }
    const tg = nrm3(sub3(sPt(i + 1, 9, 0), sPt(i, 9, 0)));
    const banner = i % 3 === 1 ? planeM(c, lerp3(sPt(i, 8.95, 0.6), sPt(i + 1, 8.95, 0.6), 0.5), mul3(tg, -1), [0, 0, -1], 1) : null;
    const aw = Math.max(1, (0.06 * c.F) / zc);
    items.push({
      z: zc,
      el: (
        <g key={`s${i}`}>
          {back && <path d={dP(back)} fill="#09090b" />}
          {bank && <path d={dP(bank)} fill="#17171c" />}
          <path d={tones[0]} fill="#3c3c44" /><path d={tones[1]} fill="#56565f" /><path d={tones[2]} fill="#6e6e78" />
          <path d={arms.join("")} stroke="#8a8a94" strokeWidth={aw} strokeLinecap="round" />
          <path d={heads.join("")} fill="#8a8a94" />
          {flashes}
          {roof && <path d={dP(roof)} fill="#1f1f25" stroke="#2c2c33" strokeWidth={1} />}
          {wall && <path d={dP(wall)} fill="#7e7e86" stroke={INK} strokeWidth={1.2} />}
          {banner && <g transform={banner}><rect x={-2.6} y={-0.4} width={5.2} height={0.8} fill="#111114" stroke="#f0f0f0" strokeWidth={0.05} /><text x={0} y={0.2} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={0.52} fill="#f0f0f0" letterSpacing={0.06}>DRIFT FINAL</text></g>}
        </g>
      ),
    });
  }
  TOWERS.forEach((top, i) => {
    const zt = zOf(c, top);
    if (zt < 2) return;
    const a = proj(c, [top[0], top[1], 0]), b = proj(c, top);
    if (!a || !b || b[0] < -500 || b[0] > 1580) return;
    const lamps: React.ReactNode[] = [];
    for (let r = 0; r < 2; r++) for (let q = 0; q < 4; q++) { const L = proj(c, add3(top, [(-2.4 + q * 1.6) * 0.7, (-2.4 + q * 1.6) * 0.7, 0.6 + r * 1.3])); if (L) lamps.push(<circle key={`${r}${q}`} cx={L[0]} cy={L[1]} r={Math.max(2, (0.5 * c.F) / zt)} fill="#fff" />); }
    const glowAt = proj(c, add3(top, [0, 0, 1.2]));
    items.push({ z: zt, el: <g key={`t${i}`}><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#2a2a30" strokeWidth={Math.max(2, (0.7 * c.F) / zt)} />{lamps}{glowAt && <Glow at={glowAt} r={Math.min(520, (14 * c.F) / zt)} a={0.55} />}</g> });
  });
  // two big screens in the infield
  [-1, 1].forEach((sd) => {
    const o: V3 = [sd * 26, sd * 8, 0], ax: V3 = [sd, 0, 0], q = projPoly(c, [add3(o, [-6 * sd, 0, 7]), add3(o, [6 * sd, 0, 7]), add3(o, [6 * sd, 0, 14]), add3(o, [-6 * sd, 0, 14])]);
    const leg = [proj(c, o), proj(c, add3(o, [0, 0, 7]))], zs = zOf(c, add3(o, [0, 0, 10]));
    if (!q || zs < 2) return;
    const m = planeM(c, add3(o, [0, 0, 10.5]), mul3(ax, -1), [0, 0, -1], 1);
    items.push({ z: zs, el: <g key={`scr${sd}`}>{leg[0] && leg[1] && <line x1={leg[0][0]} y1={leg[0][1]} x2={leg[1][0]} y2={leg[1][1]} stroke="#2c2c33" strokeWidth={Math.max(2, (0.6 * c.F) / zs)} />}<path d={dP(q)} fill="#cfd2d9" stroke="#111" strokeWidth={2} />{m && <g transform={m}><text x={0} y={0.6} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={2.2} fill="#16161b">LIVE</text></g>}</g> });
  });
  items.sort((p, q) => q.z - p.z);
  return <g>{items.map((x) => x.el)}</g>;
};
const FlagK: React.FC<{ hand: V2; ang: number; t: number }> = ({ hand, ang, t }) => {
  const u: V2 = [Math.cos(ang), Math.sin(ang)], top: V2 = [hand[0] + u[0] * 150, hand[1] + u[1] * 150], n: V2 = [-u[1], u[0]];
  const cells: React.ReactNode[] = [], NX = 4, NY = 3;
  const pt = (i: number, j: number): V2 => { const along = (i / NX) * 120, down = (j / NY) * 80, wv = Math.sin(t * 0.6 - i * 0.9) * 12 * (i / NX); return [top[0] - n[0] * along - u[0] * (down + wv), top[1] - n[1] * along - u[1] * (down + wv)]; };
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) cells.push(<path key={`${i}${j}`} d={dP([pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)])} fill={(i + j) % 2 ? "#111" : GOLD} />);
  return (
    <g>
      <line x1={hand[0]} y1={hand[1]} x2={top[0]} y2={top[1]} stroke={INK} strokeWidth={9} strokeLinecap="round" /><line x1={hand[0]} y1={hand[1]} x2={top[0]} y2={top[1]} stroke="#cfcfd4" strokeWidth={4} strokeLinecap="round" />
      {cells}
      <path d={dP([pt(0, 0), pt(NX, 0), pt(NX, NY), pt(0, NY)])} fill="none" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
};
const CONFETTI = Array.from({ length: 70 }, (_, i) => ({ x: hash(i * 3.3) * 1080, d: hash(i * 7.7) * 22, v: 7 + hash(i * 1.9) * 7, ph: hash(i * 5.1) * 6, s: 0.8 + hash(i * 2.3) * 0.7 }));

const WorldB: React.FC<{ t: number }> = ({ t }) => {
  const c = camB(t), cp = carB(t), amb = 0.5;
  const hy = c.cy + c.F * Math.tan(c.pitch) + c.oy;
  const carZ = zOf(c, [cp.x, cp.y, 0.6]);
  const tauN = tauAt(t);
  const rub: V3[][] = [[], []], mk: string[] = [];
  for (let ti = Math.max(-60, tauN - 70); ti <= tauN; ti += 0.6) {
    const tr = tOfTau(ti), on = smokeK(tr) > 0.2, q = carB(tr);
    [-1, 1].forEach((side, j) => {
      if (on) { const e = rearW(q, side); rub[j].push([e[0], e[1], 0.006]); }
      else if (rub[j].length) { mk.push(ribbon(c, rub[j], 0.26)); rub[j] = []; }
    });
  }
  rub.forEach((r) => { if (r.length > 1) mk.push(ribbon(c, r, 0.26)); });
  const track = band(c, LOOP, TW, true), edges = ribbon(c, offsetPts(LOOP, TW / 2 - 0.4), 0.25) + " " + ribbon(c, offsetPts(LOOP, -TW / 2 + 0.4), 0.25);
  const apron = band(c, offsetPts(LOOP, TW / 2 + 1.5), 3, true);
  const innerWall: string[] = [];
  const IW = offsetPts(LOOP, TW / 2 + 3.2);
  for (let i = 0; i < IW.length - 1; i++) { const s = projPoly(c, [IW[i], IW[i + 1], add3(IW[i + 1], [0, 0, 0.8]), add3(IW[i], [0, 0, 0.8])]); if (s) innerWall.push(dP(s)); }
  const LP = (lat: number, along: number, z = 0.007): V3 => [LINE_P[0] + LAT[0] * lat + DIRS[0] * along, LINE_P[1] + LAT[1] * lat + DIRS[1] * along, z];
  const white = projPoly(c, [LP(-8, -0.4), LP(8, -0.4), LP(8, 0.4), LP(-8, 0.4)]), chq: string[] = [];
  for (let i = 0; i < 40; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) { const s = projPoly(c, [LP(-8 + i * 0.4, -0.4 + j * 0.4, 0.008), LP(-7.6 + i * 0.4, -0.4 + j * 0.4, 0.008), LP(-7.6 + i * 0.4, j * 0.4, 0.008), LP(-8 + i * 0.4, j * 0.4, 0.008)]); if (s) chq.push(dP(s)); }
  const refl: React.ReactNode[] = [];
  TOWERS.forEach((tp, i) => {
    const b = proj(c, [tp[0], tp[1], 0]), m = proj(c, [tp[0], tp[1], -34]);
    if (b && m && Math.abs(b[0] - 540) < 900) { const zt = zOf(c, [tp[0], tp[1], 0]); refl.push(<ellipse key={i} cx={(b[0] + m[0]) / 2} cy={Math.max(hy, (b[1] + m[1]) / 2)} rx={Math.max(10, (2.2 * c.F) / zt)} ry={Math.abs(m[1] - b[1]) / 2} fill="#fff" opacity={0.13} />); }
  });
  const props: { z: number; el: React.ReactNode }[] = [];
  const ax3: V3 = [LAT[0], LAT[1], 0], dz3: V3 = [DIRS[0], DIRS[1], 0];
  for (const side of [-1, 1]) {
    const o = LP(side * 9.6, 0, 0), h = hull3(c, box(o, ax3, dz3, 0.6, 0.6, 0, 6.2));
    if (h) props.push({ z: zOf(c, add3(o, [0, 0, 3])), el: <path key={`gp${side}`} d={dP(h)} fill="#2c2c32" stroke={INK} strokeWidth={2} /> });
  }
  {
    const beam = hull3(c, box(LP(0, 0, 0), ax3, dz3, 19.8, 0.6, 5.2, 6.2));
    const vis = dot3(dz3, sub3(c.p, LP(0, 0, 5))) > 0, fo = LP(vis ? -9.9 : 9.9, vis ? 0.31 : -0.31, 6.2);
    const m = planeM(c, fo, vis ? ax3 : mul3(ax3, -1), [0, 0, -1], 1), cells: React.ReactNode[] = [];
    for (let i = 0; i < 40; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 && (i < 15 || i > 24)) cells.push(<rect key={`${i}${j}`} x={i * 0.5} y={j * 0.5} width={0.5} height={0.5} fill="#111" />);
    if (beam) props.push({
      z: zOf(c, LP(0, 0, 5.7)),
      el: <g key="beam"><path d={dP(beam)} fill="#202026" stroke={INK} strokeWidth={2} />{m && <g transform={m}><rect x={0} y={0} width={19.8} height={1} fill="#f2f2f2" />{cells}<rect x={7.4} y={0} width={5} height={1} fill="#0e0e10" /><text x={9.9} y={0.8} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={0.78} fill={t >= 246 ? GOLD : "#f2f2f2"} letterSpacing={0.1}>FINISH</text></g>}</g>,
    });
  }
  {
    const o = LP(-11.2, 1.4, 0), plat = hull3(c, box(o, ax3, dz3, 1.8, 1.8, 0, 1.4));
    const camR: V3 = [Math.sin(c.yaw), -Math.cos(c.yaw), 0], faceR = dot3(ax3, camR) > 0;
    const bm = billboard(c, add3(o, [0, 0, 1.4]), KP), wv = sm(240, 245, t), ph = (t - 240) * 0.42;
    const pose: Pose = { hip: [0, -190], lean: -4, head: -12, hN: [lerp(30, 40 + 46 * Math.cos(ph), wv), lerp(30, -AR + 20 + 34 * Math.sin(ph), wv)], hF: [-10, 120], elbow: -1, fN: [24, 0], fF: [-24, 0] };
    const fang = lerp(-Math.PI / 2 + 0.5, -Math.PI / 2 + 0.55 * Math.sin(ph), wv);
    props.push({ z: zOf(c, add3(o, [0, 0, 1])), el: <g key="marshal">{plat && <path d={dP(plat)} fill="#34343b" stroke={INK} strokeWidth={2} />}{bm && <g transform={bm}><Hero x={0} y={0} pose={pose} look={GREY_LOOK} flip={!faceR} shadow={0} hold={(j) => <FlagK hand={j.wN} ang={fang} t={t} />} /></g>}</g> });
  }
  const smokeLayer = (puffs: { k: V3; q: Puff }[], key: string) => (
    <g key={key} filter="url(#k-blur10)">
      {puffs.sort((a, b) => b.k[2] - a.k[2]).map((x, i) => {
        const s = toScr(c, x.k), r = Math.min(900, (x.q.r * c.F) / x.k[2]);
        if (s[0] < -r || s[0] > 1080 + r || s[1] < -r || s[1] > 1920 + r) return null;
        return <g key={i}><circle cx={s[0]} cy={s[1]} r={r * 1.25} fill="#c9c9cf" opacity={x.q.a * 0.45} /><circle cx={s[0]} cy={s[1]} r={r * 0.8} fill="#e6e6ea" opacity={x.q.a} /></g>;
      })}
    </g>
  );
  // the pack
  PACK.forEach((pk, i) => {
    const q = packAt(t, i), z = zOf(c, [q.x, q.y, 0.6]);
    if (z < 1) return;
    const ps = packSmoke(t, i).map((p) => ({ k: toCam(c, p.p), q: p })).filter((x) => x.k[2] > 0.5);
    props.push({ z, el: <g key={`pk${i}`}>{smokeLayer(ps, "ps")}{drawCar(c, SUPER(pk.g), q, { amb, night: true, race: true, blur: 0.8, details: (xf, nearS, sw) => { const wing = hull3(c, box(xf([-2.05, 0, 0]), nrm3(sub3(xf([1, 0, 0]), xf([0, 0, 0]))), nrm3(sub3(xf([0, 1, 0]), xf([0, 0, 0]))), 0.34, 1.8, xf([-2.05, 0, 1.0])[2], xf([-2.05, 0, 1.06])[2])); const fx = nrm3(sub3(xf([1, 0, 0]), xf([0, 0, 0]))), hz = zOf(c, xf([2.1, 0, 0.5])), lights = dot3(fx, sub3(c.p, xf([2.1, 0, 0.5]))) > 0 ? [-0.6, 0.6].map((y) => proj(c, xf([2.2, y, 0.48]))) : []; return <g>{wing && <path d={dP(wing)} fill="#1c1c22" stroke={INK} strokeWidth={sw} />}{lights.map((h, k) => h && <g key={k}><Glow at={h} r={Math.min(260, (1.3 * c.F) / hz)} a={0.85} /><circle cx={h[0]} cy={h[1]} r={Math.max(2, (0.07 * c.F) / hz)} fill="#fff" /></g>)}</g>; } })}</g> });
  });
  const fistU = sm(264, 270, t), pump = t > 270 && t < 286 ? Math.max(0, Math.sin(((t - 270) / 8) * Math.PI)) : 0;
  const youPose = fistU > 0 ? mixPose(CONF(t), FIST(pump), ease.back(fistU)) : mixPose(GRIP(0), CONF(t), sm(156, 168, t));
  const gold = sm(265, 276, t);
  let plateScr: V2 | null = null;
  const inside = (xf: XF) => {
    const pl = seatPlane(c, xf, CAR.seat), pm = planeM(c, xf(CAR.mirror), pl.ax, pl.ay, 0.01);
    plateScr = proj(c, xf(PLATE_L));
    return (
      <g>
        {pm && <g transform={pm}>
          <rect x={-9} y={-4} width={18} height={5} rx={2} fill="#2a2a30" stroke={INK} strokeWidth={1} />
          <g transform={`rotate(${(-swingAt(t) * 180) / Math.PI})`}><line x1={0} y1={0} x2={0} y2={8} stroke="#d8d8dc" strokeWidth={0.8} /><g transform="translate(-8 8)"><LPlate s={16} gold={gold} /></g></g>
        </g>}
        {Driver(c, xf, CAR.seat, youPose, -cp.steer * 5)}
      </g>
    );
  };
  const details = (xf: XF, nearS: number, sw: number) => {
    const ax = nrm3(sub3(xf([1, 0, 0]), xf([0, 0, 0]))), ay = nrm3(sub3(xf([0, 0, 0]), xf([0, 0, 1]))), ayl = nrm3(sub3(xf([0, 1, 0]), xf([0, 0, 0])));
    const stripe = projPoly(c, ([[2.25, 0.33], [2.25, 0.41], [-2.28, 0.47], [-2.28, 0.39]] as V2[]).map(([x, z]) => xf([x, nearS * (CAR.lw + 0.004), z])));
    const wing = hull3(c, box(xf([-2.05, 0, 0]), ax, ayl, 0.34, 1.8, xf([-2.05, 0, 1.02])[2], xf([-2.05, 0, 1.08])[2]));
    const legs = [-0.55, 0.55].map((y) => hull3(c, box(xf([-2.0, y, 0]), ax, ayl, 0.08, 0.05, xf([-2.0, y, 0.78])[2], xf([-2.0, y, 1.02])[2])));
    const num = planeM(c, xf([nearS < 0 ? 0.55 : 0.95, nearS * (CAR.lw + 0.006), 0.62]), nearS < 0 ? ax : mul3(ax, -1), ay, 0.01);
    return (
      <g>
        {stripe && <path d={dP(stripe)} fill="#141418" />}
        {num && <g transform={num}><circle cx={20} cy={14} r={15} fill="#f6f6f6" stroke={INK} strokeWidth={2.5} /><text x={20} y={22} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={22} fill="#111">1</text></g>}
        {legs.map((l, i) => l && <path key={i} d={dP(l)} fill="#1a1a1f" stroke={INK} strokeWidth={sw * 0.6} />)}
        {wing && <path d={dP(wing)} fill="#1c1c22" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />}
        {fistU > 0 && FistArm(c, xf, youPose)}
      </g>
    );
  };
  const puffs = smokeAt(t).map((q) => ({ k: toCam(c, q.p), q })).filter((x) => x.k[2] > 0.35);
  const pv = carB(t - 1), spd = Math.hypot(cp.x - pv.x, cp.y - pv.y), flame = t >= 226 && t < 236 ? 1 - sm(231, 236, t) : t > 160 && t < 226 && hash(Math.floor(t / 3) * 3.7) > 0.82 ? 0.6 : 0;
  const carEl = drawCar(c, CAR, cp, { amb, inside, details, night: true, race: true, blur: clamp((spd - 0.15) / 0.4), flame });
  const gy = proj(c, [cp.x, cp.y, 0]);
  const reflEl = gy && c.p[2] < 8 ? <g transform={`translate(0 ${f1(2 * gy[1])}) scale(1 -1)`} opacity={0.2} filter="url(#k-blur4)">{drawCar(c, CAR, cp, { amb, night: true, race: true })}</g> : null;
  props.push({ z: carZ, el: <g key="car">{beams(c, cp)}{smokeLayer(puffs.filter((x) => x.k[2] > carZ + 0.6), "sb")}{reflEl}{carEl}{smokeLayer(puffs.filter((x) => x.k[2] <= carZ + 0.6), "sf")}</g> });
  props.sort((p, q) => q.z - p.z);
  const lineS = proj(c, LP(0, 0, 0.3)), flashG = t >= 246 ? Math.exp(-(t - 246) / 9) : 0;
  const pScr = plateScr as V2 | null;
  const conf = t >= 246 ? CONFETTI.map((q, i) => {
    const u = t - 246 - q.d; if (u < 0) return null;
    const y = 600 + u * q.v, x = q.x + Math.sin(u * 0.2 + q.ph) * 34;
    if (y > 1960) return null;
    return <rect key={i} x={-7} y={-3.5} width={14} height={7} fill={i % 3 ? GOLD : "#fff3c4"} transform={`translate(${f1(x)} ${f1(y)}) rotate(${f1(u * 9 + q.ph * 50)}) scale(${q.s} ${q.s * Math.cos(u * 0.35 + q.ph)})`} />;
  }) : null;
  return (
    <g>
      <rect x={-50} y={-50} width={1180} height={2020} fill="#050507" />
      <defs><linearGradient id="dr-gndB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#24262b" /><stop offset="0.5" stopColor="#1b1c21" /><stop offset="1" stopColor="#131418" /></linearGradient></defs>
      <rect x={-600} y={hy} width={2280} height={2600} fill="url(#dr-gndB)" />
      <path d={apron} fill="#2c2d33" fillRule="evenodd" />
      <path d={track} fill="#0c0d10" fillRule="evenodd" />
      <g filter="url(#k-blur10)">{refl}</g>
      <path d={edges} fill="#d8d8dc" opacity={0.8} />
      <path d={innerWall.join(" ")} fill="#6a6a72" />
      {white && <path d={dP(white)} fill="#ececec" />}
      <path d={chq.join(" ")} fill="#111" />
      <path d={mk.join(" ")} fill="#020203" opacity={0.85} />
      <Stadium c={c} t={t} />
      {props.map((p) => p.el)}
      {lineS && flashG > 0.01 && <Glow at={lineS} r={700} color={GOLD} a={0.75 * flashG} />}
      {pScr && gold > 0 && <Glow at={pScr} r={150 + 50 * sm(276, 292, t)} color={GOLD} a={0.55 * gold} />}
      {youTag(c, cp, true, (1 - sm(258, 266, t)) * clamp((30 - carZ) / 8))}
      {conf}
    </g>
  );
};

export const SceneDrift: React.FC<{ t: number }> = ({ t }) => {
  const white = t < FLIP ? ease.in(clamp((t - 147) / 4)) * 0.95 : 0.95 * (1 - ease.out(clamp((t - FLIP) / 7)));
  const blink = [37, 75, 113].reduce((a, e) => Math.max(a, t >= e - 1 && t < e + 3 ? 0.55 * (1 - Math.abs(t - e) / 3) : 0), 0);
  return (
    <g>
      {t < FLIP ? <WorldA t={t} /> : <WorldB t={t} />}
      {t >= 246 && <Count x={64} y={770} label="" value="DRIFT KING" c={GOLD} anchor="start" size={84} k={lerp(0.6, 1, ease.back(clamp((t - 246) / 7)))} />}
      {blink > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill="#fffaf0" opacity={blink} />}
      {white > 0.005 && <rect x={0} y={0} width={1080} height={1920} fill="#fffaf0" opacity={white} />}
    </g>
  );
};
