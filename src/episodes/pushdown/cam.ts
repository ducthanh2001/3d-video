// THE HARDER THEY PUSH YOU DOWN — ONE continuous camera (integrator). Same Cam as world.tsx:
//   screen = ax + (world - c) * z.  ax / ay stay 540 / 960, so (cx, cy) is the world point at the centre of the frame and
//   world.altitude(cam) = cy / TOP_Y drives the dawn.
//
//   -60..6    frame-0 framing (CLOSE0, z 1.0): the boot on YOU's head, the giant's legs, the trophy proxy up the pole, LAUNCH 2 M
//   6-28      burst pull-out to WIDE (z 0.5): the giant revealed head to boots on the ledge ("STAY DOWN." by his head)
//   46-68     moves in to the STAGE (z 0.64) while BILLS falls: ledge + THEM, YOU, the spring, LAUNCH, the gauge
//   232-298   back out to WIDE for the giant's "HA HA." + THEM leaping onto the stack;  298-326 the stage again
//   326-372   "IS THAT ALL?": slight push-in on YOU's raised head (HEAD, z 0.74)
//   372-388   WIDE3 (z 0.5): the giant's "YOU ASKED FOR IT." + the crane swinging in
//   388-416   the hand stomp: a quick push toward the lever hand (HAND, z 0.8, ease-out), back out
//   430-494   the crane: tilted up so GIVE UP. reads while it is lowered, then following it down onto the stack
//   505-600   slow, low push-in on the glowing spring, YOU's face-down head, the hand on the lever + the LAUNCH 1,000 M screen
//   600       the drop: the ONE mild shake (600-612); the camera rides up with YOU (lagged follow, pulls back) to the top by 662
//   662-690   the top: YOU grabs the trophy, the gold sunrise
//   690-702   tilt-whip DOWN to the pit far below (vertical blur);  702-750 the pit: THEM among their weights, "HOW?"
//   750-762   whip back UP to the top;  762-812 the caption over the sunrise, YOU + trophy low in frame
//   814-834   the loop: a vertical whip UP along the new pole; at SWITCH (824) the scene clock jumps to t - 840 and the camera
//             arrives (from below, still moving up) on the frame-0 framing, so frame 839 == frame -1 and 839 -> 0 loops.
import { V, clamp, ease, lerp, track } from "../../kit/core";
import { youAt } from "./you";
import { DROP, FILM, TOP_Y } from "./tl";
import { Cam } from "./world";

export type { Cam };
const AX = 540, AY = 960;
const C = (cx: number, cy: number, z: number): Cam => ({ cx, cy, ax: AX, ay: AY, z });
const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), ax: lerp(a.ax, b.ax, k), ay: lerp(a.ay, b.ay, k),
  z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), k)),
});
const sm = (a: number, b: number, t: number) => ease.inOut(clamp((t - a) / (b - a)));

// ---------------------------------------------------------------- before the drop: named shots, eased one into the next
/** frame 0: the boot on YOU's head (close), the giant's legs, the trophy proxy up the pole, LAUNCH 2 M */
export const CLOSE0 = C(480, -310, 1.0);
/** the giant revealed head to boots (he stomped from the ledge), YOU + the spring + LAUNCH below him */
const WIDE = C(700, -860, 0.5);
/** the stage: ledge + THEM, YOU on the plate, the spring, the LAUNCH screen, the gauge */
const STAGE = C(420, -300, 0.64);
const STAGE_T = C(420, -280, 0.64);
/** "IS THAT ALL?": YOU's raised head + THEM on the stack above it */
const HEAD = C(430, -60, 0.74);
/** "YOU ASKED FOR IT.": the giant's head + the crane swinging in from the right + the stack */
const WIDE3 = C(620, -820, 0.5);
/** the hand stomp: the lever hand, c's heel, YOU's head */
const HAND = C(470, -100, 0.8);
/** the crane lowers GIVE UP.: tilted up (high), then following it down onto the stack */
const CRANE_A = C(430, -470, 0.6), CRANE_B = C(420, -360, 0.62);
/** the slow low push-in: glowing coils, YOU face-down, the hand on the lever, LAUNCH 1,000 M */
const PUSH0 = C(420, -250, 0.66), PUSH1 = C(524, 85, 1.1);
type Shot = { f: number; c: Cam; e?: (u: number) => number };
const SHOTS: Shot[] = [
  { f: -60, c: CLOSE0 }, { f: 6, c: CLOSE0 }, { f: 28, c: WIDE, e: ease.out }, { f: 46, c: WIDE }, { f: 68, c: STAGE }, { f: 232, c: STAGE },
  { f: 252, c: WIDE }, { f: 298, c: WIDE }, { f: 320, c: STAGE_T }, { f: 326, c: STAGE_T }, { f: 340, c: HEAD }, { f: 372, c: HEAD },
  { f: 383, c: WIDE3 }, { f: 388, c: WIDE3 }, { f: 393, c: HAND, e: ease.out }, { f: 404, c: HAND }, { f: 416, c: WIDE3 },
  { f: 430, c: WIDE3 }, { f: 452, c: CRANE_A }, { f: 494, c: CRANE_B }, { f: 512, c: PUSH0 }, { f: 598, c: PUSH1, e: (u) => u * u * (3 - 2 * u) },
];
const preDrop = (t: number): Cam => {
  if (t <= SHOTS[0].f) return SHOTS[0].c;
  for (let i = 1; i < SHOTS.length; i++) {
    const s = SHOTS[i];
    if (t <= s.f) { const p = SHOTS[i - 1]; return mixCam(p.c, s.c, (s.e ?? ease.inOut)((t - p.f) / (s.f - p.f))); }
  }
  return SHOTS[SHOTS.length - 1].c;
};

// ---------------------------------------------------------------- after the drop
/** where the camera wants YOU's body centre on screen while he rides up (lower-middle third) */
const RIDE_SY = 1180;
const rideTarget = (t: number): V => {
  const s = youAt(t);
  return [s.x, s.y - 290];
};
/** lagged follow (pure: an exponential kernel over the past frames) */
const lagged = (t: number, tau: number): V => {
  let x = 0, y = 0, w = 0;
  for (let k = 0; k <= 5 * tau; k++) {
    const f = Math.max(DROP, t - k), q = Math.exp(-k / tau), p = rideTarget(f);
    x += p[0] * q; y += p[1] * q; w += q;
  }
  return [x / w, y / w];
};
const RIDE_Z = (t: number) => track(t, [{ f: 600, v: 1.1 }, { f: 610, v: 0.66 }, { f: 650, v: 0.62 }, { f: 664, v: 0.84 }]);
const rideCam = (t: number): Cam => {
  const z = RIDE_Z(t), p = lagged(t, 2.2);
  return C(lerp(p[0], 160, sm(640, 664, t)), p[1] - (RIDE_SY - AY) / z, z);
};
/** the top: platform (TOP_Y) at screen 1250, YOU + the raised trophy above it */
const TOP_A = C(120, TOP_Y - 290 / 0.84, 0.84);
/** the caption framing: YOU + trophy low (platform at screen ~1580), the new pole rising above, the caption between */
const TOP_B = C(130, TOP_Y - 620 / 0.7, 0.7);
/** the far pit: THEM among their weights (side view, small) */
const PIT = C(-10, -150, 0.5);   // centred left a little so GIVE UP. teetering on the left rim + the right pile are both fully in

/** 0..1 eased progress of a whip: slow out, very fast through the middle, settle */
const whip = (t: number, a: number, b: number) => {
  const u = clamp((t - a) / (b - a));
  return u < 0.5 ? 0.5 * Math.pow(2 * u, 2.6) : 1 - 0.5 * Math.pow(2 - 2 * u, 2.6);
};
export const LOOK_DOWN: [number, number] = [690, 702];
export const LOOK_UP: [number, number] = [750, 762];
const postDrop = (t: number): Cam => {
  if (t < 664) return mixCam(preDrop(DROP), rideCam(t), sm(600, 603, t));
  // 664-690 settle on the top
  let c = mixCam(rideCam(664), TOP_A, sm(664, 676, t));
  if (t >= LOOK_DOWN[0]) c = mixCam(c, PIT, whip(t, LOOK_DOWN[0], LOOK_DOWN[1]));
  if (t >= LOOK_UP[0]) c = mixCam(PIT, TOP_B, whip(t, LOOK_UP[0], LOOK_UP[1]));
  return c;
};

// ---------------------------------------------------------------- the loop
export const LOOP_WHIP: [number, number] = [814, 834];
/** the scene clock jumps to t - FILM here (middle of the whip, under the blur) */
export const SWITCH = 824;
const WHIP_D = 5200; // how far (world y) the whip travels on each side of the switch
/** the scene's clock: the real frame, or (after the switch) frame - 840 so 839 renders frame -1 */
export const sceneT = (t: number) => (t >= SWITCH ? t - FILM : t);
const loopCam = (t: number): Cam => {
  const [a, b] = LOOP_WHIP, k = whip(t, a, b);
  if (t < SWITCH) {
    const c = postDrop(Math.min(t, a));
    // camera rushes UP (content streams down): cy decreases
    return { ...c, cy: c.cy - WHIP_D * (k / 0.5) };
  }
  const c = preDrop(t - FILM);
  return { ...c, cy: c.cy + WHIP_D * ((1 - k) / 0.5) };
};

export const camAt = (t: number): Cam => {
  if (t < DROP) return preDrop(t);
  if (t >= LOOP_WHIP[0]) return loopCam(t);
  return postDrop(t);
};
/** vertical camera speed (screen px / frame), for the whip blur + streaks */
export const camSpeedY = (t: number): number => {
  const a = camAt(t - 0.5), b = camAt(t + 0.5);
  if ((t - 0.5 < SWITCH) !== (t + 0.5 < SWITCH)) return camSpeedY(t + 1);
  return (b.cy - a.cy) * (a.z + b.z) / 2;
};
/** the single mild shake of the film: the drop (600-612) */
export const shakeAt = (t: number): V => {
  const u = (t - DROP) / 12;
  if (u < 0 || u > 1) return [0, 0];
  const a = 11 * (1 - u) * (1 - u);
  return [Math.sin(t * 2.9) * a, Math.cos(t * 3.7) * a * 0.7];
};
export const toScreen = (c: Cam, p: V): V => [c.ax + (p[0] - c.cx) * c.z, c.ay + (p[1] - c.cy) * c.z];
