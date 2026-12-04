// Timeline + geometry for "PAIN + PATIENCE = DIAMONDS": the shaft, the depth curve, every pickaxe impact on the 19.01-frame beat
// grid, the day / rain / pain / patience curves and the camera. Everything is a pure function of the frame t.
// World px, y grows down, the surface is y = 0 and YOU's shaft is centred on x = 0.
import { V, clamp, ease, lerp } from "../../kit/core";

export const B = 19.01; // one beat of FUNK UNIVERSO (super slowed) in frames
export const HB = B / 2;
export const DROP = 601;
export const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
/** eased between keys */
export const keyed = (t: number, keys: [number, number][]) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return lerp(va, vb, ease.inOut((t - a) / (b - a))); }
  return keys[keys.length - 1][1];
};
/** linear between keys (counters) */
export const lin = (t: number, keys: [number, number][]) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return lerp(va, vb, (t - a) / (b - a)); }
  return keys[keys.length - 1][1];
};

// ---------------------------------------------------------------- the shaft
export const SHW = 270; // half width of YOU's shaft
export const YOU_X = -60; // his root while digging (faces +x)
export const HIT_DX = 215; // where the pick lands, in front of his root
export const S_YOU = 1;
/** floor depth in world px for a depth in metres (stylised: 1 -> 5 m is a close, visible step; 99 m is the cave roof) */
export const floorOfM = (m: number) => (m <= 5 ? 440 + (m - 1) * 40 : 600 + ((m - 5) * (2985 - 600)) / 94);
/** the giant diamond cave right under the 98 m floor: a thin rock layer (70 px) between them */
export const CAVE = { top: floorOfM(98) + 70, hw: 2000, edge: 3720, bot: 4600, lake: 3960 };
export const caveCeil = (x: number) => CAVE.top + (CAVE.edge - CAVE.top) * (x / CAVE.hw) ** 2 + 18 * Math.sin(x / 70) * clamp((Math.abs(x) - 300) / 200);
export const caveFloor = (x: number) => CAVE.bot - (CAVE.bot - CAVE.edge - 40) * (x / CAVE.hw) ** 2;
/** the top of the crystal lake */
export const lakeTop = (x: number) => Math.min(caveFloor(x) - 20, CAVE.lake + 200 * (x / CAVE.hw) ** 2 + 16 * Math.sin(x / 55));

// ---------------------------------------------------------------- impacts (on the beat grid)
export type Swing = { at: number; shake: boolean };
export const SWINGS: Swing[] = (() => {
  const s: number[] = [];
  for (let k = -1; k <= 9; k++) s.push(k * B); // the intro: one hit per beat (0 = frame 0, the hook) ... 171
  // the time-lapse: half beats from 12.5 B; from DAY 30 every 4th slot is skipped so the hand can shake out the sting
  for (let j = 0; j <= 16; j++) { const at = 12.5 * B + j * HB; if (at >= 270 && j % 4 === 3) continue; s.push(at); }
  // DAY 200+: tired, full beats; 437 skipped (leans on the pickaxe, panting)
  for (const k of [21, 22, 24, 25, 26]) s.push(k * B);
  return s.map((at, i) => ({ at, shake: at >= 268 && (s[i + 1] ?? at + 99) - at > 17 }));
})();
export const IMPACTS: number[] = [...SWINGS.map((q) => q.at), DROP];
export const lastImpactIdx = (t: number) => { let i = -1; for (let k = 0; k < IMPACTS.length; k++) if (IMPACTS[k] <= t) i = k; return i; };

// ---------------------------------------------------------------- depth, days
const DEP: [number, number][] = [[-40, 0.5], [0, 1], [171, 5], [237, 5], [330, 40], [398, 95], [456, 96.5], [494.3, 98], [DROP, 99]];
export const depthSmooth = (t: number) => lin(t, DEP);
/** metres under YOU: steps down on each hit (a quick step in the intro, spread over the gap in the time-lapse) */
export const floorM = (t: number) => {
  if (t >= DROP) return 98;
  const i = lastImpactIdx(t);
  if (i < 1) return depthSmooth(t);
  const I = IMPACTS[i], P = IMPACTS[i - 1], N = IMPACTS[i + 1] ?? I + B;
  const dur = I < 200 ? 5 : Math.min(N - I, B) * 0.95;
  const u = clamp((t - I) / dur);
  return lerp(depthSmooth(P), depthSmooth(I), I < 200 ? ease.out(u) : u);
};
export const floorY = (t: number) => floorOfM(floorM(t));
/** the counter on screen */
export const depthShown = (t: number) => (t >= DROP + 1 ? 99 : Math.max(1, Math.round(floorM(t))));
export const dayN = (t: number) => (t < 240 ? 1 : Math.max(1, Math.round(lin(t, [[240, 1], [270, 30], [330, 100], [400, 200], [470, 300]]))));

// ---------------------------------------------------------------- curves (0..1)
/** 1 = day, 0 = night; the time-lapse sweeps day/night through the rim, night from the reveal on */
export const dayLight = (t: number) => {
  const cyc = 0.5 + 0.5 * Math.cos((2 * Math.PI * (t - 240)) / 23);
  return lerp(1, cyc, sm(236, 250, t)) * (1 - sm(452, 484, t));
};
export const rain = (t: number) => sm(330, 342, t) * (1 - sm(440, 458, t));
export const wet = (t: number) => sm(332, 364, t) * (1 - 0.55 * sm(470, 560, t));
export const tired = (t: number) => sm(395, 500, t);
/** how much his hands hurt / bleed */
export const pain = (t: number) => lin(t, [[0, 0.14], [171, 0.36], [270, 0.46], [330, 0.6], [470, 0.92], [DROP, 1]]);
export const wraps = (t: number) => sm(262, 272, t); // DAY 30: white cloth wraps
export const seep = (t: number) => sm(330, 478, t); // DAY 100+: red seeps through
export const patience = (t: number) => (t < 240 ? 0.08 : clamp(dayN(t) / 300));
/** the faint blue glow under him (330-470): only the viewer sees it; it grows with every hit */
export const blueGlow = (t: number) => {
  if (t < 326) return 0;
  let n = 0, last = -99;
  for (const I of IMPACTS) if (I >= 330 && I <= t && I < DROP) { n++; last = I; }
  return clamp(0.16 + 0.075 * n) * sm(326, 344, t) + 0.3 * Math.exp(-(t - last) / 5);
};
/** heartbeats in the silence */
export const BEATS = [560, 571, 580, 589, 596];
export const heartbeat = (t: number) => BEATS.reduce((a, b) => Math.max(a, t >= b ? Math.exp(-(t - b) / 3.2) : 0), 0);
/** the crack under his heel */
export const CRACK_AT = 575;

// ---------------------------------------------------------------- camera
export const ANCHOR: V = [540, 1180];
export type Cam = { c: V; z: number };
/** zoom in log space; the centre follows so the move reads as one smooth dolly */
export const lerpCam = (a: Cam, b: Cam, e: number): Cam => {
  const z = a.z * Math.pow(b.z / a.z, e);
  const w = Math.abs(b.z - a.z) < 1e-4 ? e : (1 / z - 1 / a.z) / (1 / b.z - 1 / a.z);
  return { c: [lerp(a.c[0], b.c[0], w), lerp(a.c[1], b.c[1], w)], z };
};
const camFloor = (t: number) => { let s = 0; for (let k = -4; k <= 4; k++) s += floorY(Math.min(t + k, DROP - 1)); return s / 9; };
/** feet at screen y `feet` with zoom z */
const follow = (t: number, z: number, feet: number, cx = 0): Cam => ({ c: [cx, camFloor(t) - (feet - ANCHOR[1]) / z], z });
export const RIM: Cam = { c: [0, -150], z: 1.28 };
export const REVEAL: Cam = { c: [0, 2240], z: 0.296 };
export const LAYER: Cam = { c: [YOU_X + 70, floorOfM(98) - 40], z: 1.5 };
export const TOPCAM: Cam = { c: [0, -260], z: 0.6 };
export const CAVECAM: Cam = { c: [YOU_X + 20, CAVE.lake - 250], z: 1.12 };
export const ENDCAM: Cam = { c: [0, 5220], z: 0.12 };
export const camera = (t: number): Cam => {
  if (t < 150) return follow(t, 1.9, 1790);
  if (t < 200) {
    const a = lerpCam(follow(t, 1.9, 1790), RIM, sm(150, 168, t));
    return lerpCam(a, follow(t, 1.6, 1760), sm(178, 200, t));
  }
  if (t < 470) return follow(t, keyed(t, [[200, 1.6], [240, 1.55], [330, 1.25], [470, 1.05]]), keyed(t, [[200, 1760], [240, 1720], [330, 1640], [470, 1600]]));
  const rv: Cam = { c: REVEAL.c, z: REVEAL.z * (1 + 0.035 * sm(500, 549, t)) };
  if (t < 549) return lerpCam(follow(470, 1.05, 1600), rv, sm(470, 502, t));
  if (t < 603) return lerpCam({ c: REVEAL.c, z: REVEAL.z * 1.035 }, LAYER, sm(549, 600, t));
  if (t < 662) return lerpCam(LAYER, { c: TOPCAM.c, z: TOPCAM.z * (1 + 0.04 * sm(630, 662, t)) }, sm(603, 622, t));
  const top: Cam = { c: TOPCAM.c, z: TOPCAM.z * 1.04 };
  if (t < 722) return lerpCam(top, { c: CAVECAM.c, z: CAVECAM.z * (1 + 0.04 * sm(690, 722, t)) }, sm(662, 690, t));
  const cv: Cam = { c: CAVECAM.c, z: CAVECAM.z * 1.04 };
  return lerpCam(cv, { c: ENDCAM.c, z: ENDCAM.z * (1 - 0.06 * sm(790, 810, t)) }, ease.out(clamp((t - 722) / 68)));
};
/** the only shake in the film: one mild shake on the drop */
export const shake = (t: number): V => {
  const u = (t - DROP) / 18;
  if (u < 0 || u > 1) return [0, 0];
  const a = 13 * (1 - u) * (1 - u);
  return [Math.sin(t * 2.9) * a, Math.cos(t * 3.7) * a * 0.7];
};
export const toScreen = (t: number, p: V): V => { const { c, z } = camera(t); return [(p[0] - c[0]) * z + ANCHOR[0], (p[1] - c[1]) * z + ANCHOR[1]]; };
export type View = { x0: number; x1: number; y0: number; y1: number; z: number };
export const viewOf = (t: number): View => {
  const { c, z } = camera(t), m = 60 / z;
  return { x0: c[0] - ANCHOR[0] / z - m, x1: c[0] + (1080 - ANCHOR[0]) / z + m, y0: c[1] - ANCHOR[1] / z - m, y1: c[1] + (1920 - ANCHOR[1]) / z + m, z };
};
