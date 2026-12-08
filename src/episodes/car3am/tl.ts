// CAR DIES AT 3 AM. WHO SHOWS UP? (SCRIPT-car3am.md v2.1). THE CONTRACT. INTEGRATOR-owned: agents read, never edit.
//
// STORY: 3 AM, rain. His car coughs, the headlights flicker and die; he slaps the open hood. Camera tilts up: an apartment
// facade with FOUR lit windows, labels BEST FRIEND / PARTY FRIEND / GROUP CHAT / QUIET ONE (smallest, dimmest, far right).
// He texts HELP. CAR DIED.; the bubble flies to all four. Best friend reads it and goes back to sleep; group chat sends a
// thumbs-up and keeps gaming; he tries to push the car alone and slips; the QUIET ONE's window goes DARK (the plant: he left
// to come); a taxi: PARTY FRIEND gets out only to film him ("SO FUNNY."), leaves; the phone dies (battery 0 %); the QUIET ONE
// runs in from the dark in pyjamas + slippers with jumper cables; they push, sparks, the engine catches, headlights blaze
// GOLD; "YOU ONLY NEED ONE."; the headlights flare to white -> frame 0 (headlights flicker out).
//
// LOOK: channel look (white round-head hero, grey friends, NO faces), black rainy night, 2.5D wet road with reflections,
// one street lamp. Colour = meaning: RED = the battery draining, GOLD = the headlights coming back. Everything else B&W.
// COORDINATES: WORLD px, y down. Road feet line FLOOR_Y. Window people are drawn small inside their windows (WIN.s).
import { clamp, ease, lerp } from "../../kit/core";

export const FPS = 30;
export const FILM = 510; // 17.0 s; 509 (white headlight flare) -> 0 (headlights flicker out)
export const W = 1080, HGT = 1920;
export const BG = "#040507", INK = "#0b0c10", WHITE = "#f2efe9", GREY = "#8a8f98", GREY_DK = "#5f646c";
export const RED = "#ff2f3a", GOLD = "#ffcf5a", WIN_WARM = "#d9c9a8";
export const BALL_R = 20; // figs.tsx compatibility
export const FLOOR_Y = 1500;
export const groundY = (_x: number) => FLOOR_Y;
export const FIG_S = 0.78;

// ---------------------------------------------------------------- road + car
export const CAR = { x0: 560, x1: 950, hoodX: 900, frontX: 950 }; // side view, facing RIGHT; hood open at the front
export const HERO = { hoodX: 1000, typeX: 1000, pushX: 505, bumperX: 600 }; // where the hero stands per beat
export const LAMP_POST = { x: 260 };
export const TAXI = { stopX: 1170, inX: 1500 };   // the taxi drives in from the right and stops with its rear at stopX
export const PARTY = { filmX: 1090 };             // where the party friend stands filming
export const QUIET = { runFromX: -120, pushX: 455 };

// ---------------------------------------------------------------- the facade (above the road)
export type WinId = "BEST" | "PARTY" | "GROUP" | "QUIET";
export const WINDOWS: { id: WinId; label: string; cx: number; w: number; top: number; sill: number }[] = [
  { id: "BEST", label: "BEST FRIEND", cx: 205, w: 210, top: 560, sill: 790 },
  { id: "PARTY", label: "PARTY FRIEND", cx: 445, w: 210, top: 560, sill: 790 },
  { id: "GROUP", label: "GROUP CHAT", cx: 685, w: 210, top: 560, sill: 790 },
  { id: "QUIET", label: "QUIET ONE", cx: 905, w: 150, top: 600, sill: 790 },
];
export const WIN = { s: 0.5 }; // people inside the windows are drawn at FIG_S * WIN.s with their feet on the window sill line

// ---------------------------------------------------------------- the timeline (frames)
export const T = {
  DIE: [0, 30],          // the engine coughs (2, 9), headlights flicker and die by 18; he slaps the hood at 22
  TILT: [30, 66],        // camera tilts up; he types (32-46); the text bubble flies from his phone to the 4 windows 44-66
  BEST: [66, 114],       // BEST FRIEND: phone lights 70, reads 74-90, turns over and sleeps 92-112
  GROUP: [114, 162],     // GROUP CHAT: a big thumbs-up icon pops at 124 (holds to 160), he keeps gaming
  PUSH: [162, 210],      // the hero pushes the car alone 166-196 (it creeps a few px), slips in a puddle 196-204
  QUIET_OFF: 216,        // the QUIET ONE's window light goes OUT (he leaves to come). Before that he sits up reading his phone (200-214)
  SIT: [210, 252],       // the hero sits on the rear bumper, soaked
  TAXI: [252, 318],      // taxi in 252-270; PARTY FRIEND steps out 270-282; films 282-300 (flashes 286, 294); back in 300-310; taxi leaves 310-318
  PHONE_DIES: [318, 348],// battery 1 % -> 0 % at 330; his head drops 332-346
  RUN_IN: [348, 378],    // the QUIET ONE runs in from the left (pyjamas, slippers, jumper cables) to QUIET.pushX
  TOGETHER: [378, 432],  // both push 378-400; cables spark 396; the engine catches 404; headlights GOLD from 406
  HOLD: [432, 496],      // both soaked, laughing (bodies), slap shoulders; above: three windows (sleeping / gaming / party light)
  FLARE: [496, 510],     // the headlights flare to full white (screen) -> frame 0
};
export const PARTY_LEAVES_WINDOW = 238; // PARTY FRIEND leaves his party window (he is coming down by taxi)
export const BATTERY: [number, number][] = [[0, 10], [66, 8], [114, 6], [162, 5], [210, 3], [252, 2], [318, 1], [330, 0]];
export const batteryAt = (t: number) => { let v = BATTERY[0][1]; for (const [f, x] of BATTERY) if (t >= f) v = x; return v; };

// ---------------------------------------------------------------- words
export const WORDS = {
  L1A: { text: "CAR DIES AT 3 AM.", in: 0, out: 160 },    // fully visible at frame 0
  L1B: { text: "WHO SHOWS UP?", in: 30, out: 160 },
  BUBBLE: { text: "HELP. CAR DIED.", in: 40, out: 70 },    // flies from his phone up to the 4 windows (4 copies at 52-66)
  THUMB: [124, 160] as const,                              // the GROUP CHAT thumbs-up icon (drawn, not an emoji)
  SO_FUNNY: { text: "SO FUNNY.", in: 288, out: 312 },
  L2: { text: "YOU ONLY NEED ONE.", in: 420, out: 496 },
  LABELS: [30, 510] as const,                              // the 4 window labels under the windows
  BATTERY: [0, 348] as const,                              // battery icon + % (red), top area under the lines
};

// ---------------------------------------------------------------- camera
export type Cam = { cx: number; cy: number; k: number };
const CAR0: Cam = { cx: 900, cy: 1330, k: 1.45 };
const FULL: Cam = { cx: 600, cy: 970, k: 0.92 };
const PUSH: Cam = { cx: 620, cy: 1300, k: 1.3 };
const CAM_KEYS: [number, Cam][] = [
  [0, CAR0], [28, CAR0], [62, FULL], [348, FULL], [384, PUSH], [440, PUSH], [476, FULL], [510, FULL],
];
export const cam = (t: number): Cam => {
  t = ((t % FILM) + FILM) % FILM;
  let i = 0;
  for (let j = 0; j < CAM_KEYS.length; j++) if (t >= CAM_KEYS[j][0]) i = j;
  const [a, A] = CAM_KEYS[i], nx = CAM_KEYS[Math.min(i + 1, CAM_KEYS.length - 1)];
  if (nx[0] <= a) return A;
  const u = ease.inOut(clamp((t - a) / (nx[0] - a))), B2 = nx[1];
  return { cx: lerp(A.cx, B2.cx, u), cy: lerp(A.cy, B2.cy, u), k: lerp(A.k, B2.k, u) };
};
export const w2s = (t: number, x: number, y: number): [number, number] => { const c = cam(t); return [c.k * (x - c.cx) + 540, c.k * (y - c.cy) + 960]; };
export const camTransform = (t: number) => { const c = cam(t); return `translate(540 960) scale(${c.k.toFixed(4)}) translate(${(-c.cx).toFixed(2)} ${(-c.cy).toFixed(2)})`; };
export const u = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
/** headlight state 0 (dead) .. 1 (on): flicker during DIE, dead 18-406, gold on from 406 */
export const headlightsAt = (t: number) => (t < 18 ? (0.5 + 0.5 * Math.sin(t * 2.3)) * (1 - t / 18) : t < 406 ? 0 : clamp((t - 406) / 6));
