// HIS AVATAR WAS LEVEL 99. (SCRIPT-avatar99.md v1 + final review). THE CONTRACT. INTEGRATOR-owned: agents read, never edit.
//
// STORY: frame 0 = the climax frozen: PLAYER 2 (LVL 1) blocked by the BOSS, the ball smashed into his face, pixel GAME OVER.
// Rewind -> TRYOUT IN 30 DAYS. Two STACKED rooms: top PLAYER 1 (white hero) trains (+XP pop-ups, levels up, the coach
// says NOT YET), bottom PLAYER 2 (grey) games on the couch; behind him his TV avatar levels up 4 -> 99 (planted). Day 0: both
// SPAWN on the court; P2 is blocked (GAME OVER); P1 beats the boss (BOSS DEFEATED). Back in P2's room: ice pack, gaming;
// push into the TV: the avatar is LEVEL 99 (top line). On the TV the avatar is blocked: GAME OVER -> match cut to frame 0.
//
// LOOK: channel look (white round-head hero, grey others, NO faces), black 2.5D stage like timemoney/skip, a PIXEL-MONO game
// HUD. Colour = meaning: GOLD = XP / level ups (real progress), RED = HP and GAME OVER, TV BLUE glow = the fake world.
//
// COORDINATES: WORLD px, y down. ONE floor line FLOOR_Y for every figure. The PLAYER 1 room is drawn TRANSLATED by
// (0, LANE_DY) (scene.tsx wraps it), so the P1-room world + cast use plain lane-local coords with FLOOR_Y too; to put
// something of the P1 room on screen use w2s(t, x, y + LANE_DY). The P2 room and the COURT are untranslated.
import { clamp, ease, lerp } from "../../kit/core";

export const FPS = 30;
export const FILM = 570; // 19.0 s; 569 -> 0 is a match cut on GAME OVER (TV screen -> real court)
export const W = 1080, HGT = 1920;
export const BG = "#050506", INK = "#0b0c10", WHITE = "#f2efe9", GREY = "#8a8f98", GREY_DK = "#5f646c";
export const RED = "#ff2f3a", GOLD = "#ffcc33", TV_BLUE = "#58b8ff", HP_RED = "#ff3b3b";
export const BALL = "#e8823a"; // the basketball keeps its natural orange (familiar object, like the reference)
export const BALL_R = 22;
export const FLOOR_Y = 1520;
export const groundY = (_x: number) => FLOOR_Y;
export const FIG_S = 0.78;
export const LANE_DY = -520; // the PLAYER 1 room is drawn shifted up by this (its floor appears at y 1000)

// ---------------------------------------------------------------- the rooms (x range 40..1040, both lanes)
export const ROOM = { x0: 40, x1: 1040 };
export const P1 = { bedX0: 110, bedX1: 330, matX0: 400, matX1: 720, x: 520, doorX: 960, hoop: { x: 935, rimY: 1175, r: 26 } };
export const P2 = { couchX0: 320, couchX1: 610, x: 470, sideTableX: 270, tv: { x0: 770, x1: 1010, top: 1285, bot: 1420 } };
export const COACH = { x: 1000 }; // the coach leans in at P1's door (right edge of the top room)

// ---------------------------------------------------------------- the court (x 1800..3400)
export const COURT = { x0: 1800, x1: 3400, hoopPoleX: 3230, rim: { x: 3120, y: 1010, r: 30 }, bossX: 2900 };
export const SPAWN = { p1: 2420, p2: 2560 }; // where the players spawn at day 0 (gold pixel spawn flash)

// ---------------------------------------------------------------- the timeline (frames)
export const T = {
  FREEZE: [0, 30],        // frame 0..30: the court frozen at F_HIT (exact pose of the hit) + GAME OVER
  REWIND: [30, 48],       // tape rewind: court folds into the rooms; counter 0 -> 30 DAYS
  ALARM: [48, 90],        // DAY 30, 5:00 AM: both alarms ring; P1 jumps out of bed (pop at 62); P2 slaps snooze (pop at 66)
  PUSHUPS: [90, 138],     // DAY 28: P1 push-ups on the mat; P2 on the couch with the controller
  SHOTS: [138, 186],      // DAY 24: P1 shoots at the door hoop, misses at 146, 160, 174; P2 eats chips
  COACH: [186, 240],      // DAY 19: coach leans in 190-216 "NOT YET." (192-216); P1 HP drop 200; +50 XP 210; sits 212-226; stands 226-236; LEVEL UP 232
  TIRED: [240, 288],      // DAY 12: P1 dribbles in place, exhausted, keeps going; P2 asleep on the couch holding the controller
  COMBO: [288, 330],      // DAY 5: P1 makes 10 shots in a row on the door hoop (swishes at COMBO_SWISH)
  SPAWN: [330, 360],      // DAY 0: rooms dissolve, both SPAWN on the court (330-346), BOSS FIGHT banner 336-360, boss steps in
  P2_FAIL: [360, 402],    // P2 dribbles in from SPAWN.p2, leaps at 370, BLOCKED at F_HIT, falls 380-400
  P1_WIN: [402, 486],  // live to 467, then the fist-pump pose holds 468-485 under BOSS DEFEATED     // P1: steps up 402, boss lunges 420, crossover 425-440, spin 440-450, shot 452, swish 462
  ROOM_END: [486, 528],   // cut (pixel wipe 466-472) to P2's room: ice pack on his face, gaming; camera pushes toward the TV
  TV_END: [528, 570],     // the TV fills the frame; the avatar leaps and is blocked (540); TV GAME OVER 548; 569 -> frame 0
};
export const F_HIT = 378; // the block: ball into P2's face. Frames 0..30 show EXACTLY this frame's poses (frozen)
export const MISSES = [146, 160, 174];
export const COMBO_SWISH = [292, 295, 299, 302, 306, 309, 313, 316, 320, 324];
export const P1_SWISH = 462;

// ---------------------------------------------------------------- the game numbers
/** [frame, value]; values hold until the next key */
export const P1_LVL: [number, number][] = [[0, 12], [48, 1], [124, 2], [180, 3], [232, 5], [270, 8], [324, 12], [470, 13]];
export const P2_LVL: [number, number][] = [[0, 1]];
/** the TV avatar's level (P2's game), shown on the TV screen: the planted detail */
export const TV_LVL: [number, number][] = [[0, 1], [48, 4], [120, 9], [170, 15], [220, 33], [266, 58], [310, 80], [350, 92], [480, 99]];
export const P1_XP: [number, number][] = [[48, 0.05], [62, 0.2], [100, 0.35], [112, 0.5], [124, 0.1], [146, 0.3], [160, 0.5], [174, 0.7], [210, 1.0], [232, 0.15], [270, 0.6], [324, 0.2], [462, 1.0], [464, 0.1]];
export const P1_HP: [number, number][] = [[48, 1.0], [100, 0.9], [124, 0.8], [200, 0.35], [236, 0.6], [250, 0.3], [288, 0.55], [330, 0.9]];
export const P2_XP: [number, number][] = [[0, 0.02]];
export const P2_HP: [number, number][] = [[0, 1.0], [378, 0.0]];
export const keyAt = (keys: [number, number][], t: number) => { let v = keys[0][1]; for (const [f, x] of keys) if (t >= f) v = x; return v; };
/** XP / HP bars animate toward the key value (6 f ease) */
export const barAt = (keys: [number, number][], t: number) => {
  let v = keys[0][1], prev = v, f0 = keys[0][0];
  for (const [f, x] of keys) if (t >= f) { prev = v; v = x; f0 = f; }
  return lerp(prev, v, ease.out(clamp((t - f0) / 6)));
};
/** floating pop-ups: [frame, who, text, colour] (who = "p1" | "p2" | "court1" | "court2") */
export const POPS: [number, string, string, "gold" | "grey" | "red"][] = [
  [62, "p1", "+10 XP", "gold"], [66, "p2", "+0", "grey"],
  [100, "p1", "+15 XP", "gold"], [112, "p1", "+15 XP", "gold"], [124, "p1", "+15 XP", "gold"],
  [146, "p1", "+5 XP", "gold"], [160, "p1", "+5 XP", "gold"], [174, "p1", "+5 XP", "gold"],
  [150, "p2", "+0", "grey"],
  [200, "p1", "-40 HP", "red"], [210, "p1", "+50 XP", "gold"],
  [462, "court1", "+1000 XP", "gold"],
];
export const LEVEL_UPS = [124, 180, 232, 270, 324, 470]; // P1 LEVEL UP flash (gold) at these frames
export const DAY_KEYS: [number, number][] = [[0, 0], [30, 0], [48, 30], [90, 28], [138, 24], [186, 19], [240, 12], [288, 5], [330, 0]];
export const dayAt = (t: number) => { if (t >= T.REWIND[0] && t < T.REWIND[1]) return Math.round(lerp(0, 30, ease.inOut((t - 30) / 18))); return keyAt(DAY_KEYS, t); };

// ---------------------------------------------------------------- words
export const WORDS = {
  GAME_OVER: [[0, 30], [380, 402], [548, 570]] as [number, number][], // big red pixel, SAME screen spot every time (match cut)
  GAME_OVER_POS: { x: 540, y: 760, size: 118 },
  COUNTER: [30, 336] as const,             // "TRYOUT IN" + big "n DAYS" in the strip between the two rooms
  NOT_YET: [192, 216] as const,            // the coach's bubble
  COMBO: [292, 330] as const,              // "COMBO xN" counting up at each COMBO_SWISH
  BOSS_FIGHT: [336, 360] as const,
  BOSS_DEFEATED: [463, 485] as const,
  LINE: { text: "HIS AVATAR WAS LEVEL 99.", in: 494, out: 544 },
  HUD_ON: [48, 486] as const,              // name tags + LVL + XP + HP over P1 (top room / court) and P2; on the court 330-468 too
};

// ---------------------------------------------------------------- camera
export type Cam = { cx: number; cy: number; k: number };
const CHIT: Cam = { cx: 2830, cy: 1250, k: 1.5 };
const ROOMS: Cam = { cx: 560, cy: 1150, k: 1.18 };
const CRT: Cam = { cx: 2660, cy: 1250, k: 1.0 };
const CRT_P1: Cam = { cx: 2790, cy: 1240, k: 1.15 };
const P2ROOM: Cam = { cx: 660, cy: 1390, k: 1.6 };
const TV_IN: Cam = { cx: (P2.tv.x0 + P2.tv.x1) / 2, cy: (P2.tv.top + P2.tv.bot) / 2, k: 4.4 };
const CAM_KEYS: [number, Cam][] = [
  [0, CHIT], [30, CHIT], [31, ROOMS], [330, ROOMS], [331, CRT], [402, CRT], [420, CRT_P1], [485, CRT_P1],
  [486, P2ROOM], [508, P2ROOM], [562, TV_IN], [570, TV_IN],
];
// NB: 30 -> 31 and 330 -> 331 and 485 -> 486 are hard cuts hidden by the rewind / spawn / pixel-wipe effects.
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
/** which stage is on screen */
export const stageAt = (t: number): "court" | "rooms" | "p2room" => (t < 31 || (t >= 331 && t < 486) ? "court" : t < 331 ? "rooms" : "p2room");
