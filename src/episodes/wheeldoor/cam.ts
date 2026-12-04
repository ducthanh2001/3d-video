// THE DOOR WAS NEVER LOCKED. The film's camera (integrator). Kit convention (src/kit/camera.tsx): the state {x, y, z, r} puts
// world (x, y) at the frame centre (540, 960) with zoom z and roll r (deg).
// Shot list (user: ~11 varied shots, each >= 2 s with its own eased move, never the same move twice in a row, one mild shake):
//   1   0-75    CLOSE LOW on YOU sprinting in his wheel, small push-in (moving from frame 0, inertia ease).
//   2   75-150  PULL BACK + CRANE UP over the wheel row and cables to the boss's glowing tower (ease-in-out).
//   3   150-225 SPLIT, LOCKED: top = YOU's wheel (dream fading), bottom = the tower growing floors; big YEAR counter in the bottom sky.
//   4   225-300 SIDE TRACKING right along YOU's wheel (exhausted, the hatch SHUT with its open padlock), stumble 262, stop 285,
//               hand on the hatch 285-292; a push-in on detail (282-293) to a close of his hand + the latch + the open padlock (293-300) as the
//               hatch gives a crack; "THE DOOR WAS NEVER LOCKED." lands at 292.
//   5   300-365 STAGE WIDE (hard cut): he pushes the hatch wide (300-316), the gold glow hits him, the tower flickers (302-326)
//               and the boss shouts; YOU + tower in one frame; a very slow pull-out.
//   6   365-435 PUSH IN on the OLD YOU in the next wheel, YOU at the right frame edge looking at him.
//   7   435-489 LOW at YOU's door, a slow creeping dutch roll (coin lands, rip, kick).
//   8   489-540 CLOSE on YOU in his doorway, a slow push: the boss's lever swings the hatch SHUT in front of him; he steps back,
//               glares, winds up 532-540 (silence).
//   9   540-640 THE DROP, one continuous shot: hard cut to a low side wide; the KICK bangs the hatch open at 540 (the ONE shake),
//               the leap across the gap, landing 560; a slight follow while he jumps for joy ("I'M FREE!" 565-625); then an
//               ease-in-out pull-back (598-636) that leaves the red wheel BEHIND him and opens the gold hill + workshop ahead.
//   10  640-700 Cut back INSIDE: stage wide of the row, cold blue grade (scene.tsx), a slow lateral truck left: the workers + the
//               old man still running, the tower glowing, the boss in his deck chair. "THE OTHERS ARE STILL RUNNING."
//   11  700-771 Slow push-in on w1's wheel; its SHUT hatch with the OPEN padlock (props.padlockOf) rides round into the close
//               frame (720-775) while the worker keeps running behind it.
//   12  771-779 whip into YOU's spinning wheel (shot 1, 779 is already sharp = frame -1); the scene clock jumps to t - FILM at
//               SWITCH so 779 flows into 0.
import { V, clamp, lerp } from "../../kit/core";
import { CamState, Kick } from "../../kit/camera";
import { padlockOf, padlockWorld } from "./props";
import { youDoorHand } from "./you";
import { AXLE_Y, FILM, GAP_END_X, PLATFORM_Y, TOWER, WHEELS, pathY } from "./tl";

const ss = (a: number, b: number, t: number) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
/** inertia-style ease (35 % linear + 65 % smoothstep): moving on the first frame */
const inr = (a: number, b: number, t: number) => { const u = clamp((t - a) / (b - a)); return 0.35 * u + 0.65 * u * u * (3 - 2 * u); };
/** ease-out (fastest at the start, settles): the hook's push */
const eout = (a: number, b: number, t: number) => { const u = clamp((t - a) / (b - a)); return 1 - Math.pow(1 - u, 2.2); };
const C = (x: number, y: number, z: number, r = 0): CamState => ({ x, y, z, r });
export const mix = (a: CamState, b: CamState, k: number): CamState => ({
  x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), k)), r: lerp(a.r, b.r, k),
});

const YX = WHEELS.you.x, OX = WHEELS.old.x, W1 = WHEELS.w1.x;
// 1: close + low on YOU (feet at AXLE_Y + R - RIM_T ~ 1248; head ~ 920)
const HOOK_A = C(YX + 10, 975, 1.9), HOOK_B = C(YX + 10, 965, 2.12);
// 2: crane up + pull back to the tower (boss balcony on screen ~ y 600)
const TOWER_SHOT = C(-1880, 260, 0.38);
// 3: split panels (each renders into a 1080 x 960 half; the camera centre lands on the half's centre)
export const SPLIT: [number, number] = [150, 225];
export const SPLIT_TOP = C(YX + 10, AXLE_Y - 190, 0.85);
export const SPLIT_BOT = C(-2060, 330, 0.42);
// 4: side tracking from YOU to the door + the gap + the path beyond
const TRACK_A = C(YX - 10, 1010, 1.25), TRACK_B = C(YX + 170, 1055, 1.25);
/** the latch + open padlock on YOU's hatch (props.padlockWorld at the ECU), cached */
let LATCH: V | null = null;
const latchCam = (): CamState => {
  if (!LATCH) {
    const p = padlockWorld(296), h = youDoorHand(292) ?? p.pivot;
    LATCH = [(p.pivot[0] + p.body[0]) / 2 * 0.6 + h[0] * 0.4, (p.pivot[1] + p.body[1]) / 2 * 0.6 + h[1] * 0.4];
  }
  return C(LATCH[0], LATCH[1] + 20, 2.3);
};
// 5: the stage (tower .. YOU's wheel)
export const STAGE_A = C(-1050, 330, 0.3), STAGE_B = C(-1050, 335, 0.29);
// 6: push in on the old you, YOU at the right edge
const MIRROR_A = C(OX + 220, 1000, 0.92), MIRROR_B = C(OX + 160, 980, 1.12);
// 7: low at YOU's door, creeping roll
const DOOR_A = C(470, 1010, 1.38, 0), DOOR_B = C(485, 1000, 1.46, -3.5);
// 8: close on YOU in the doorway, the hatch swinging shut in front of him
const SHUT_A = C(470, 1075, 1.55), SHUT_B = C(462, 1080, 1.75);
// 9: the kick + leap (low side wide), the joy (slight follow), the pull back to the hill
const LEAP_A = C(560, 1080, 0.95), JOY = C(700, 1040, 0.88);
const HILL = C(1350, 870, 0.34);
// 10: inside again: the stage, truck left
const INSIDE_A = C(-980, 340, 0.3), INSIDE_B = C(-1130, 330, 0.3);
// 11: push in on w1's hatch + open padlock
const W1_WIDE = C(W1 + 40, AXLE_Y + 20, 0.95);
/** w1's padlock as seen during the push (averaged over a few frames so the camera never jitters with the turning wheel) */
const w1Lock = (t: number): V => {
  let x = 0, y = 0, n = 0;
  for (let k = -6; k <= 6; k += 3) { const p = padlockOf("w1", t + k); x += (p.pivot[0] + p.body[0]) / 2; y += (p.pivot[1] + p.body[1]) / 2; n++; }
  return [x / n, y / n];
};

export const CUTS = [150, 225, 300, 365, 435, 489, 540, 640, 700] as const;
export const WHIP: [number, number] = [771, 779];
/** the scene clock switches to t - FILM here (middle of the whip) */
export const SWITCH = 775;

/** hand-held drift in world px; integer cycles over FILM so the seam meets */
const driftV = (t: number, amp: number): V => {
  const w = (2 * Math.PI) / FILM;
  return [amp * (Math.sin(w * 3 * t + 0.7) * 0.7 + Math.sin(w * 7 * t + 2.1) * 0.3), amp * (Math.sin(w * 4 * t + 1.9) * 0.6 + Math.sin(w * 9 * t + 0.3) * 0.4)];
};
const dr = (c: CamState, t: number, amp = 3): CamState => { const d = driftV(t, amp); return { ...c, x: c.x + d[0] / c.z, y: c.y + d[1] / c.z }; };

/** shot 1 (also used at negative t for the loop tail) */
const shot1 = (t: number): CamState => dr(mix(HOOK_A, HOOK_B, eout(-8, 75, t)), t, 2);
const shot2 = (t: number): CamState => {
  const a = mix(HOOK_A, HOOK_B, 1);
  // pull back first (zoom leads), the crane/pan follows: zoom on ss, position on a slightly later ease
  const kz = ss(75, 146, t), kp = ss(80, 150, t);
  const z = Math.exp(lerp(Math.log(a.z), Math.log(TOWER_SHOT.z), kz));
  return dr({ x: lerp(a.x, TOWER_SHOT.x, kp), y: lerp(a.y, TOWER_SHOT.y, kp), z, r: 0 }, t, 2);
};
const shot9 = (t: number): CamState => {
  const near = mix(LEAP_A, JOY, inr(548, 590, t));
  return dr(mix(near, HILL, ss(598, 636, t)), t, 2);
};
const whipK = (t: number) => {
  const u = clamp((t - WHIP[0]) / (WHIP[1] - WHIP[0]));
  return u < 0.5 ? 0.5 * Math.pow(2 * u, 3) : 1 - 0.5 * Math.pow(2 - 2 * u, 3);
};
const shot11 = (t: number): CamState => {
  // the hatch rides round with the running wheel: push to the wheel's right half (where the lock passes 720-775) and lean
  // only a quarter of the way toward the lock, so the frame stays calm while the open padlock comes round into it
  const L = w1Lock(t), k = ss(700, 770, t);
  const end = C(lerp(-700, L[0], 0.25), lerp(1010, L[1], 0.25), 1.65);
  return dr(mix(W1_WIDE, end, k), t, 1.5);
};

/** the main camera (shot 3 uses the split cameras instead; this returns the top panel's camera there) */
export const camAt = (t: number): CamState => {
  if (t < 75) return shot1(t);
  if (t < 150) return shot2(t);
  if (t < 225) return SPLIT_TOP;
  if (t < 300) return dr(mix(mix(TRACK_A, TRACK_B, inr(225, 284, t)), latchCam(), ss(282, 293, t)), t, 1.2);
  if (t < 365) return dr(mix(STAGE_A, STAGE_B, ss(300, 365, t)), t, 2);
  if (t < 435) return dr(mix(MIRROR_A, MIRROR_B, inr(365, 435, t)), t, 2);
  if (t < 489) return dr(mix(DOOR_A, DOOR_B, ss(435, 489, t)), t, 2);
  if (t < 540) return dr(mix(SHUT_A, SHUT_B, ss(489, 540, t)), t, 0.8);
  if (t < 640) return shot9(t);
  if (t < 700) return dr(mix(INSIDE_A, INSIDE_B, inr(640, 700, t)), t, 1.5);
  if (t < WHIP[0]) return shot11(t);
  return mix(shot11(WHIP[0]), shot1(t - FILM), whipK(t));
};
export const splitOn = (t: number) => t >= SPLIT[0] && t < SPLIT[1];

/** the scene's clock: real t, or t - FILM after the switch (so 779 renders t = -1 and flows into 0) */
export const sceneT = (t: number) => (t >= SWITCH ? t - FILM : t);
/** camera speed blur factor (0 on hard cuts) */
export const blurAt = (t: number) => ((CUTS as readonly number[]).includes(t) || t === 0 ? 0 : t >= WHIP[1] ? 0 : t >= WHIP[1] - 2 ? 0.2 : t >= WHIP[0] ? 0.5 : t >= 700 && t < WHIP[0] ? 0.1 : t >= 280 && t < 300 ? 0.12 : t >= 75 && t < 150 ? 0.15 : 0.3);
/** the ONE mild shake: the kick that bangs the hatch open (the DROP) */
export const KICKS: Kick[] = [{ f: 540, amp: 8, dur: 12, rot: 0.35 }];

/** world -> screen through a camera state (roll included) */
export const toScreen = (c: CamState, p: V): V => {
  const dx = (p[0] - c.x) * c.z, dy = (p[1] - c.y) * c.z, a = (c.r * Math.PI) / 180;
  return [540 + dx * Math.cos(a) - dy * Math.sin(a), 960 + dx * Math.sin(a) + dy * Math.cos(a)];
};
/** split panels: top half y 0..960, bottom half 960..1920; each camera's centre lands on its half's centre */
export const PANEL_DY = { top: -480, bot: 480 };
/** world -> screen as the viewer sees it at t (main camera; in the split, the top panel) */
export const project = (t: number, p: V, panel: "top" | "bot" = "top"): V => {
  if (!splitOn(t)) return toScreen(camAt(t), p);
  const q = toScreen(panel === "top" ? SPLIT_TOP : SPLIT_BOT, p);
  return [q[0], q[1] + PANEL_DY[panel]];
};
void GAP_END_X; void PLATFORM_Y; void TOWER; void pathY;
