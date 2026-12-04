// THEY CUT HIS ROPES. The film's camera (integrator). Kit convention (src/kit/camera.tsx): the state {x, y, z, r} puts world
// (x, y) at the frame centre (540, 960) with zoom z and roll r (deg):  screen = 540 + (wx - x) * z, 960 + (wy - y) * z (+ roll).
// Shot list (user: many angles that fit the setting; every shot >= 2 s; story beats keep cause + effect in one frame;
// no move repeats the one before it):
//   1   0-75    ECU on the red knife sawing JOB at its stake (moving from frame 0), then an eased pull-back that tracks
//               along the rope out over the abyss to YOU in the dark.
//   2   75-150  STAGE wide, locked + drift: boss, stakes, 3 ropes, YOU (snap 138, YOU jerks UP).
//   3   150-210 DUTCH: tilted medium-close on the boss's head + shoulder, YOU risen in the background; the roll creeps.
//   4   210-300 LOW ground-level: stakes, hands, knives big, the EX sawing, ropes running away to YOU; slow truck right.
//   5   300-330 STAGE wide again for the 2nd snap + lift.
//   6   330-420 PHONE POV: the scene through friendB's phone (inner camera inside a phone frame, REC + timer); outer = dim stage.
//   7   420-489 slow push-in on YOU from slightly below: pilot flame above his head, the dark envelope edge over him.
//   8   489-540 silence: ECU on the last rope at the FRIENDS stake, a slow downward creep; heads lean into the top.
//   9   540-600 DROP: cut from the ECU (z 2.3) to wide (z 0.6 -> 0.52): the balloon ignites next to the tiny cliff. Flash + the ONE mild shake.
//   10  600-675 tilt up following the balloon into the gold dawn (continuous from 9), cliff tiny below.
//   11  675-689 fast whip back to the shot-1 knife ECU; the scene clock jumps to t - 690 at SWITCH so 689 flows into 0.
import { V, clamp, lerp } from "../../kit/core";
import { CamState, Kick } from "../../kit/camera";
import { BASKET, FILM, GROUND_Y, STAKES, STAKE_TOP, basketY } from "./tl";

const ss = (a: number, b: number, t: number) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
/** inertia-style ease (35 % linear + 65 % smoothstep): moving on the first frame */
const inr = (a: number, b: number, t: number) => { const u = clamp((t - a) / (b - a)); return 0.35 * u + 0.65 * u * u * (3 - 2 * u); };
const C = (x: number, y: number, z: number, r = 0): CamState => ({ x, y, z, r });
const mix = (a: CamState, b: CamState, k: number): CamState => ({
  x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), k)), r: lerp(a.r, b.r, k),
});

export const STAGE = C(755, 1010, 0.84);
const JX = STAKES.job.x, FX = STAKES.friends.x;
// 1: knife ECU -> along the rope -> YOU
const KNIFE_A = C(JX + 40, STAKE_TOP - 30, 2.3), KNIFE_B = C(JX + 55, STAKE_TOP - 34, 2.4);
const ROPE_END = C(BASKET.x - 170, basketY(72) - 30, 1.02);
// 3: dutch on the boss, YOU over his shoulder
const DUTCH_A = C(735, 985, 0.98, -9), DUTCH_B = C(740, 975, 1.04, -12);
// 4: low, ground level at the stakes
const LOW_A = C(775, GROUND_Y - 320, 1.05), LOW_B = C(810, GROUND_Y - 320, 1.05);
// 7: push-in from slightly below YOU
const PUSH_A = C(BASKET.x - 110, 900, 1.05), PUSH_B = C(BASKET.x - 85, 840, 1.42);
// 8: ECU on the FRIENDS rope at its stake
const ECU8_A = C(FX + 40, STAKE_TOP - 36, 2.1), ECU8_B = C(FX + 40, STAKE_TOP - 26, 2.3);
// 9-10: the drop and the ride
const WIDE9_A = C(880, 780, 0.6), WIDE9_B = C(900, 700, 0.52);

export const CUTS = [75, 150, 210, 300, 330, 420, 489, 540] as const;
export const PHONE: [number, number] = [330, 420];
export const WHIP: [number, number] = [675, 686];
/** the scene clock switches to t - FILM here (middle of the whip) */
export const SWITCH = 680;

/** hand-held drift in world px; integer cycles over FILM so 689 meets 0 */
const driftV = (t: number, amp: number): V => {
  const w = (2 * Math.PI) / FILM;
  return [amp * (Math.sin(w * 3 * t + 0.7) * 0.7 + Math.sin(w * 7 * t + 2.1) * 0.3), amp * (Math.sin(w * 4 * t + 1.9) * 0.6 + Math.sin(w * 9 * t + 0.3) * 0.4)];
};
const dr = (c: CamState, t: number, amp = 3): CamState => { const d = driftV(t, amp); return { ...c, x: c.x + d[0], y: c.y + d[1] }; };

/** shot 1 (also used at negative t for the loop tail) */
const shot1 = (t: number): CamState => {
  if (t < 34) return dr(mix(KNIFE_A, KNIFE_B, ss(-20, 34, t)), t, 1.5);
  return dr(mix(KNIFE_B, ROPE_END, inr(34, 74, t)), t, 1.5);
};
/** after the drop: the wide reveal, then the tilt that follows the rim */
const rimLag = (t: number, tau = 4) => {
  let s = 0, w = 0;
  for (let k = 0; k <= 5 * tau; k++) { const q = Math.exp(-k / tau); s += basketY(Math.max(540, t - k)) * q; w += q; }
  return s / w;
};
const rideZ = (t: number) => lerp(0.52, 0.4, ss(596, 675, t));
const rideSY = (t: number) => lerp(1180, 1100, ss(596, 675, t));
const ride = (t: number): CamState => {
  const wide = mix(WIDE9_A, WIDE9_B, inr(540, 600, t));
  const z = rideZ(t);
  const follow = C(lerp(900, 980, ss(596, 675, t)), rimLag(t) - (rideSY(t) - 960) / z, z);
  // the follow takes over smoothly once the rising rim nears its screen line
  return dr(mix(wide, follow, ss(572, 612, t)), t, 2);
};
const whipK = (t: number) => {
  const u = clamp((t - WHIP[0]) / (WHIP[1] - WHIP[0]));
  return u < 0.5 ? 0.5 * Math.pow(2 * u, 3) : 1 - 0.5 * Math.pow(2 - 2 * u, 3);
};

export const camAt = (t: number): CamState => {
  if (t < 75) return shot1(t);
  if (t < 150) return dr(STAGE, t);
  if (t < 210) return dr(mix(DUTCH_A, DUTCH_B, ss(150, 210, t)), t, 2);
  if (t < 300) return dr(mix(LOW_A, LOW_B, inr(210, 300, t)), t, 2);
  if (t < 330) return dr(STAGE, t);
  if (t < 420) return dr(STAGE, t); // outer frame behind the phone (dimmed)
  if (t < 489) return dr(mix(PUSH_A, PUSH_B, ss(420, 489, t)), t, 2);
  if (t < 540) return dr(mix(ECU8_A, ECU8_B, ss(489, 540, t)), t, 1);
  if (t < WHIP[0]) return ride(t);
  return mix(ride(WHIP[0]), shot1(t - FILM), whipK(t));
};

// ---------------------------------------------------------------- shot 6: the phone POV
/** the phone's screen rect on the frame (screen px) */
export const PHONE_RECT = { x: 100, y: 470, w: 880, h: 1240, r: 64 };
export const phoneOn = (t: number) => t >= PHONE[0] && t < PHONE[1];
/** the inner (phone) camera, in world terms; it renders into the 1080x1920 virtual frame that is then fitted into PHONE_RECT
 *  (scale PHONE_RECT.w / 1080, centred). A slow hand-held reframe from the friends to YOU and back. */
export const phoneCamAt = (t: number): CamState => {
  const a = C(760, 1020, 0.95, -1.5), b = C(860, 1000, 0.92, 1.0);
  const k = ss(330, 380, t) * (1 - ss(392, 420, t) * 0.4);
  const c = mix(a, b, k);
  const w = (2 * Math.PI) / 90;
  return { ...c, x: c.x + 4 * Math.sin(w * 2 * t), y: c.y + 3 * Math.sin(w * 3 * t + 1), r: c.r + 0.6 * Math.sin(w * t) };
};
/** virtual 1080x1920 frame -> phone screen transform */
export const PHONE_K = PHONE_RECT.w / 1080;
export const phoneXf = () => {
  const k = PHONE_K, ox = PHONE_RECT.x, oy = PHONE_RECT.y + PHONE_RECT.h / 2 - 960 * k;
  return { k, ox, oy, str: `translate(${ox} ${oy.toFixed(2)}) scale(${k.toFixed(5)})` };
};

/** the scene's clock: real t, or t - FILM after the switch (so 689 renders t = -1 and flows into 0) */
export const sceneT = (t: number) => (t >= SWITCH ? t - FILM : t);
/** camera speed blur factor (0 on hard cuts, small on the ride so the payoff stays sharp, full in the whip) */
export const blurAt = (t: number) => ((CUTS as readonly number[]).includes(t) || t === 0 ? 0 : t >= WHIP[0] ? 0.6 : t >= 540 ? 0.1 : t < 75 ? 0.25 : 0.3);
/** the ONE mild shake: the drop */
export const KICKS: Kick[] = [{ f: 540, amp: 9, dur: 14, rot: 0.4 }];

/** world -> screen through a camera state (roll included) */
export const toScreen = (c: CamState, p: V): V => {
  const dx = (p[0] - c.x) * c.z, dy = (p[1] - c.y) * c.z, a = (c.r * Math.PI) / 180;
  return [540 + dx * Math.cos(a) - dy * Math.sin(a), 960 + dx * Math.sin(a) + dy * Math.cos(a)];
};
/** world -> screen as the viewer sees it at t (through the phone during shot 6) */
export const project = (t: number, p: V): V => {
  if (!phoneOn(t)) return toScreen(camAt(t), p);
  const q = toScreen(phoneCamAt(t), p), x = phoneXf();
  return [x.ox + q[0] * x.k, x.oy + q[1] * x.k];
};
