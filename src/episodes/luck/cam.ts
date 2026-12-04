// THEY CALLED IT LUCK — ONE continuous camera (integrator), v4.
// Same Cam as world.tsx: INTERNAL screen = a + (world - c) * z, a = (540, 960). The scene draws the whole world+figures group
// MIRRORED (MIRROR_T), so the TRUE screen x = 1080 - internal x: archers on the LEFT, the wall + YOU on the RIGHT.
// Shots below are written in TRUE screen coordinates with aimT(); toScreen() returns TRUE screen points (bubbles, fog, fx).
//
//   -20..56   CLOSE0 (z 0.8, slow push to 0.84): YOU at the cliff foot (wall face at screen x ~860, ground ~1560), the
//             opening arrows #1-#4 arrive from the upper LEFT and stick around him while he dodges. LOSER. (10-50) sits
//             at the top-left edge, its tail pointing off-screen at the big archer.
//   56-76     whip UP the gorge to the archers' ledge (ARCH, z 0.7): who shoots (#6 passes the camera going down)
//   76-99     the shooters, then the camera RIDES arrow #7 down from the bow to the wall (its word reads in flight),
//             arriving as it sticks above the climbing YOU at 99
//   99-428    FOLLOW: lagged vertical follow on YOU's head (head at screen ~1150, wall at screen x ~760, the gorge + incoming
//             arrows to the left); z 0.8 -> 0.9; graze punch 155; longer lag through the snap (240-266)
//   429-466   the silence: ease out to the TWO-shot (stuck YOU lower right, the empty wall to the lip, the big archer upper
//             left lighting + drawing the fire arrow), then a slow push-in
//   466-480   ride the slow final fire arrow, landing on YOU's head + the shaft at 480 (z 0.95): the ONE mild shake at 480
//   483-506   SWING: z 0.64 framing the full 360 around the shaft + the lip + the flip onto the summit
//   506-528   TOP (z 0.76): YOU lands, lifts the SUCCESS trophy (524 gold burst)
//   528-586   pull back to WIDE (z 0.27): the ladder of 30 gold arrows down the middle, summit at screen ~960, THE LUCK: above
//   586-700   HOLD (z 0.5): YOU + trophy low right, the archers left (LUCKY. bubble), sky above for the caption
//   700-720   the loop: a vertical whip DOWN the cliff; at SWITCH (710, mid-whip, under the blur) the scene clock jumps to
//             t - 720 and the camera arrives (from above, still moving down) on CLOSE0, so frame 719 == frame -1.
import { V, clamp, ease, lerp, track } from "../../kit/core";
import { youHead } from "./you";
import { bowPoint, nock } from "./cast";
import { ARCHER_LEDGE, DROP, FILM, FINAL, SUMMIT_Y, arrowY, flightOf, hitF } from "./tl";
import { Cam, arrowState } from "./world";

export type { Cam };
const AX = 540, AY = 960;
/** the screen mirror applied to the whole world + figures group (scene.tsx) */
export const MIRROR_T = "translate(1080 0) scale(-1 1)";
const C = (cx: number, cy: number, z: number): Cam => ({ cx, cy, ax: AX, ay: AY, z });
export const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), ax: lerp(a.ax, b.ax, k), ay: lerp(a.ay, b.ay, k),
  z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), k)),
});
const sm = (a: number, b: number, t: number) => ease.inOut(clamp((t - a) / (b - a)));
/** 0..1 eased progress of a whip: slow out, very fast through the middle, settle */
export const whip = (t: number, a: number, b: number, p = 2.6) => {
  const u = clamp((t - a) / (b - a));
  return u < 0.5 ? 0.5 * Math.pow(2 * u, p) : 1 - 0.5 * Math.pow(2 - 2 * u, p);
};
/** a camera that puts world point w at INTERNAL screen point s with zoom z */
const aim = (w: V, s: V, z: number): Cam => C(w[0] - (s[0] - AX) / z, w[1] - (s[1] - AY) / z, z);
/** a camera that puts world point w at TRUE (mirrored) screen point s with zoom z */
export const aimT = (w: V, s: V, z: number): Cam => aim(w, [1080 - s[0], s[1]], z);

// ---------------------------------------------------------------- named shots (true screen)
/** frame 0: YOU at the cliff foot (ground at screen ~1560), wall face at screen x ~760; arrows arrive from the upper left */
export const CLOSE0 = aimT([0, 0], [860, 1560], 0.8);
const CLOSE1 = aimT([0, 0], [820, 1580], 0.84);
/** the archers on their ledge (ledge at screen ~1200, the big one right, nearest the gorge) */
const ARCH = aimT([1180, ARCHER_LEDGE.y], [560, 1200], 0.7);
/** the silence two-shot: YOU stuck lower right under the empty wall + lip, the big archer upper left */
const TWO = aimT([0, SUMMIT_Y], [830, 1010], 0.6);
const TWO_IN = aimT([300, SUMMIT_Y - 60], [700, 990], 0.68);
/** the swing: the shaft of #30 near the centre, the whole circle + the lip + the summit landing in frame */
const SWING = aimT([40, SUMMIT_Y + 230], [660, 1080], 0.64);
/** the summit after the vault (YOU standing ~x -180), room above for the lifted trophy */
const TOP = aimT([-180, SUMMIT_Y], [700, 1380], 0.76);
/** the reveal: the whole cliff + the ladder down the middle (summit at screen ~1010), the archers' ledge left */
export const WIDE = aimT([0, SUMMIT_Y], [610, 960], 0.27);
/** caption hold: YOU + trophy low right (summit at ~1580), the archers left, the sky above for the bubble + caption */
export const HOLD = aimT([0, SUMMIT_Y], [640, 1580], 0.5);
const HOLD2 = aimT([0, SUMMIT_Y], [640, 1570], 0.52);

// ---------------------------------------------------------------- the follow (99..429)
/** where YOU's head sits on screen during the follow */
const HEAD_SY = 1150;
/** wall face TRUE screen x in the follow */
const WALL_SX = 760;
const followZ = (t: number) => track(t, [{ f: 60, v: 0.8 }, { f: 120, v: 0.82 }, { f: 300, v: 0.85 }, { f: 426, v: 0.9 }, { f: 440, v: 0.9 }])
  * (1 + 0.05 * Math.exp(-Math.max(0, t - 155) / 5) * (t >= 155 ? 1 : 0)); // the graze punch
/** lag time constant: normal 3 f, longer through the snap + fall so the camera trails him down, then catches */
const tau = (t: number) => 3 + 4 * sm(238, 242, t) * (1 - sm(256, 266, t));
const headY = (f: number) => youHead(clamp(f, 0, 699))[1];
const laggedHeadY = (t: number) => {
  const T = tau(t);
  let y = 0, w = 0;
  for (let k = 0; k <= 5 * T; k++) { const q = Math.exp(-k / T); y += headY(t - k) * q; w += q; }
  return y / w;
};
const follow = (t: number): Cam => {
  const z = followZ(t);
  return C(-((1080 - WALL_SX) - AX) / z, laggedHeadY(t) - (HEAD_SY - AY) / z, z);
};

// ---------------------------------------------------------------- arrow rides
/** head of arrow i along the world's own flight path (bow -> arc -> flat approach -> wall), averaged over +-1 f */
const flyHead = (i: number, t: number): V => {
  let x = 0, y = 0;
  for (const k of [-1, 0, 1]) { const h = arrowState(i, t + k, bowPoint, nock).head; x += h[0]; y += h[1]; }
  return [x / 3, y / 3];
};
/** ride arrow #7 down (the shooters reveal ends on the climber) */
const RIDE_I = 7;
const ride = (t: number): Cam => {
  const u = clamp((t - (hitF(RIDE_I) - flightOf(RIDE_I))) / flightOf(RIDE_I));
  return aimT(flyHead(RIDE_I, t), [lerp(560, 760, u), lerp(860, 1000, u)], lerp(0.72, 0.8, u));
};
/** ride the final fire arrow; it ends on the impact framing */
const rideFinal = (t: number): Cam => {
  const u = clamp((t - (DROP - flightOf(FINAL))) / flightOf(FINAL));
  return aimT(flyHead(FINAL, t), [lerp(520, 760, u), lerp(900, 1000, u)], lerp(0.72, 0.92, u));
};
/** the impact at 480: YOU's head + the shaft beside it */
const HIT = (t: number): Cam => {
  const h = youHead(clamp(t, 0, 699));
  return aimT([lerp(h[0], 0, 0.35), lerp(h[1], arrowY(FINAL), 0.35)], [660, 1020], 0.95);
};

// ---------------------------------------------------------------- the whole film (scene time)
type Shot = { f: number; c: Cam | ((t: number) => Cam); e?: (u: number) => number };
const at = (s: Cam | ((t: number) => Cam), t: number) => (typeof s === "function" ? s(t) : s);
const rel7 = hitF(RIDE_I) - flightOf(RIDE_I), hit7 = hitF(RIDE_I);
const relF = DROP - flightOf(FINAL);
/** blends shot to shot; a shot can be a moving camera (the follow, the rides) */
const SHOTS: Shot[] = [
  { f: -60, c: CLOSE0 }, { f: 0, c: CLOSE0 }, { f: 56, c: CLOSE1, e: (u) => u },
  { f: 76, c: ARCH, e: (u) => whip(u, 0, 1) }, { f: rel7, c: ARCH },
  { f: rel7 + 5, c: ride, e: ease.in }, { f: hit7 - 2, c: ride },
  { f: hit7 + 10, c: follow }, { f: 429, c: follow },
  { f: 450, c: TWO }, { f: relF, c: TWO_IN, e: (u) => u * u * (3 - 2 * u) },
  { f: relF + 3, c: rideFinal, e: ease.in }, { f: DROP - 1, c: rideFinal },
  { f: DROP + 1, c: HIT, e: ease.out }, { f: DROP + 3, c: HIT },
  { f: DROP + 8, c: SWING }, { f: 506, c: SWING, e: (u) => u },
  { f: 514, c: TOP }, { f: 528, c: TOP, e: (u) => u },
  { f: 552, c: WIDE, e: (u) => 1 - Math.pow(1 - clamp(u), 2.4) }, { f: 586, c: WIDE },
  { f: 604, c: HOLD }, { f: 700, c: HOLD2, e: (u) => u },
];
const shotCam = (t: number): Cam => {
  if (t <= SHOTS[0].f) return at(SHOTS[0].c, t);
  for (let i = 1; i < SHOTS.length; i++) {
    const s = SHOTS[i];
    if (t <= s.f) {
      const p = SHOTS[i - 1];
      const u = (t - p.f) / (s.f - p.f);
      return mixCam(at(p.c, t), at(s.c, t), (s.e ?? ease.inOut)(u));
    }
  }
  return at(SHOTS[SHOTS.length - 1].c, t);
};

// ---------------------------------------------------------------- the loop
export const LOOP: [number, number] = [700, 720];
/** the scene clock jumps to t - FILM here (middle of the whip, under the blur) */
export const SWITCH = 710;
const WHIP_D = 4200; // how far (world y) the whip travels on each side of the switch
/** the scene's clock: the real frame, or (after the switch) frame - 720 so 719 renders frame -1 */
export const sceneT = (t: number) => (t >= SWITCH ? t - FILM : t);
const loopCam = (t: number): Cam => {
  const [a, b] = LOOP, k = whip(t, a, b, 2.2);
  if (t < SWITCH) {
    const c = shotCam(a);
    // camera rushes DOWN (content streams up): cy increases
    return { ...c, cy: c.cy + WHIP_D * (k / 0.5) };
  }
  const c = shotCam(t - FILM);
  return { ...c, cy: c.cy - WHIP_D * ((1 - k) / 0.5) };
};

export const camAt = (t: number): Cam => (t >= LOOP[0] ? loopCam(t) : shotCam(t));
/** vertical camera speed (screen px / frame), for the whip blur */
export const camSpeedY = (t: number): number => {
  if ((t - 0.5 < SWITCH) !== (t + 0.5 < SWITCH)) return camSpeedY(t + 1);
  const a = camAt(t - 0.5), b = camAt(t + 0.5);
  return (b.cy - a.cy) * (a.z + b.z) / 2;
};
/** the single mild shake of the film: the final fire arrow's impact (480-490) */
export const SHAKE_F = DROP;
export const shakeAt = (t: number): V => {
  const u = (t - SHAKE_F) / 10;
  if (u < 0 || u > 1) return [0, 0];
  const a = 8 * (1 - u) * (1 - u);
  return [Math.sin(t * 2.9) * a, Math.cos(t * 3.7) * a * 0.7];
};
/** world point -> INTERNAL (unmirrored) screen point: what world.tsx draws with */
export const toInner = (c: Cam, p: V): V => [c.ax + (p[0] - c.cx) * c.z, c.ay + (p[1] - c.cy) * c.z];
/** world point -> TRUE screen point (mirror applied): bubble anchors, screen-space effects */
export const toScreen = (c: Cam, p: V): V => { const q = toInner(c, p); return [1080 - q[0], q[1]]; };
