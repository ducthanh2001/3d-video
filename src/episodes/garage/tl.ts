// YOU'RE NOT BEHIND. YOU'RE ON YOUR OWN CLOCK.  (SCRIPT-own-clock.md v5)  THE CONTRACT. INTEGRATOR-owned: agents read, never edit.
// Competitor grammar (Simply Animated "The Best Revenge Is Success" 3.2M / "Bet on Yourself"): 2.5D lit ROOMS seen from the side
// (back wall, ceiling strip lights with soft light cones, perspective floor), static stage camera with a slow push, WHIP-PAN blur
// between rooms; the hero is the ONLY WHITE figure, everyone else GREY; speech bubbles ONLY in the first scene and the last scene;
// the middle rooms are wordless, each named by a real SIGN. No labels, no ages, no title card.
//
// COORDINATES: every scene has its OWN world = a 1080 x 1920 page (x right, y down). At camera z = 1 centred on (540, 960) the
// world IS the screen. The room box: ceiling line CEIL_Y, back-wall base WALL_BASE_Y, figures' feet on FLOOR_Y, floor front edge
// FLOOR_FRONT_Y; above the ceiling and below the floor fade to near-black (the competitor's letterbox look).
// TIME: global frame t (30 fps). A scene component must render sensibly for t in [scene.start - 8, scene.end + 8] (held first/last
// pose outside its range) because the whip-pan shows both rooms for ~10 frames.
import { V, clamp } from "../../kit/core";

export const FPS = 30;
export const FILM = 1350; // 45.0 s; 1349 loops into 0
export const W = 1080, HGT = 1920;

// ---------------------------------------------------------------- room geometry (shared by every room)
export const CEIL_Y = 560;
export const WALL_BASE_Y = 1250;
export const FLOOR_Y = 1335;       // feet line of the main figures
export const FLOOR_FRONT_Y = 1560;
export const groundY = (_x: number) => FLOOR_Y;

// ---------------------------------------------------------------- palette (B&W rooms; colour only with meaning)
export const INK = "#101216";          // outlines
export const WHITE = "#f4f4f2";        // the hero
export const GREY = "#9ea3ab";         // everyone else
export const GREY_DK = "#6f747c";
export const DRESS = "#a8161b";        // (rig compat; unused)
export const WALL = "#3a3f47", WALL_DK = "#2a2e35", FLOOR = "#24272d", CEIL = "#1b1e23";
export const RED = "#d8332b";          // REDO, Tom's car (it dies), smoke-warning
export const GOLD = "#e7b440";         // success only: Tom's key fob, the certificate seal, BEST GARAGE frame, the restored car trim
export const LAMP = "#fff3d6";         // warm light
export const BG = "#07080b";

// ---------------------------------------------------------------- scenes
export type SceneId = "reunion" | "junkyard" | "helpwanted" | "redo" | "night3am" | "certified" | "open" | "booked" | "garage" | "street";
export type Scene = { id: SceneId; start: number; end: number; note: string };
export const SCENES: Scene[] = [
  { id: "reunion", start: 0, end: 300, note: "CLASS REUNION · 10 YEARS. Tom mocks him: the wound (2 bubbles)" },
  { id: "junkyard", start: 300, end: 390, note: "night junkyard: he pays $500 for the rusted classic car (stage 0)" },
  { id: "helpwanted", start: 390, end: 480, note: "an old garage front: he pulls the HELP WANTED card and walks in; the old mechanic looks up" },
  { id: "redo", start: 480, end: 570, note: "his first engine job sputters black smoke; the old mechanic chalks REDO on the hood" },
  { id: "night3am", start: 570, end: 660, note: "3:00 on the wall clock; asleep against the classic (stage 2), wakes, slides back under it" },
  { id: "certified", start: 660, end: 750, note: "the old mechanic pins CERTIFIED MECHANIC on the wall; he throws both fists up; classic in primer (stage 3)" },
  { id: "open", start: 750, end: 840, note: "an empty shop: he flips FOR RENT -> OPEN; the classic (stage 3.5) inside" },
  { id: "booked", start: 840, end: 930, note: "his small shop front: cars queue, chalkboard BOOKED 3 WEEKS; inside he paints the classic (stage 4)" },
  { id: "garage", start: 930, end: 1275, note: "his BIG garage: Tom's dead red sports car towed in; ASK THE OWNER; he comes down the stairs; one-minute fix (6 bubbles)" },
  { id: "street", start: 1275, end: 1350, note: "outside: the restored classic (stage 5) gleams at the curb; he drives off; Tom in the doorway with his key" },
];
export const sceneAt = (t: number): Scene => SCENES.find((s) => t >= s.start && t < s.end) ?? (t < 0 ? SCENES[0] : SCENES[SCENES.length - 1]);
export const WHIP = 6; // frames on each side of a cut for the whip-pan (integrator draws it)

// ---------------------------------------------------------------- the carried object: the classic car restoration stage 0..5
// 0 rusted shell on blocks, no wheels, broken glass · 1 wheels on, still rust · 2 doors + glass back, patchwork panels · 3 grey primer
// 3.5 primer, sanded, masking tape · 4 painted (deep black), no chrome yet · 5 gleaming: black, chrome, gold pinstripe, lights on
export const carStage = (t: number): number =>
  t < 480 ? 0 : t < 570 ? 1 : t < 660 ? 2 : t < 750 ? 3 : t < 840 ? 3.5 : t < 930 ? 4 : 5;

// ---------------------------------------------------------------- anchors (world x on FLOOR_Y unless noted)
export const A = {
  reunion: { tomFrom: 150, tomStop: 560, heroSeat: 790, table: 830, banner: [540, 700] as V, groupsX: [150, 330] },
  junkyard: { car: 620, hero: 330, junkman: 170 },
  helpwanted: { door: 560, heroFrom: -70, heroCard: 430, oldMech: 830 },
  redo: { car: 600, hero: 420, oldMech: 840 },
  night3am: { car: 620, hero: 410, clock: [250, 760] as V },
  certified: { cert: [300, 820] as V, oldMech: 230, hero: 520, car: 820 },
  open: { window: [300, 900] as V, hero: 420, car: 760 },
  booked: { shopDoor: 560, queue: [120, 330], board: [860, 1180] as V, car: 560 },
  // the big garage: a glass OFFICE on a mezzanine at the upper right, stairs down along the right wall
  garage: { towFrom: -700, carStop: 470, carFrontX: 720, tomOut: 260, mech: 930, officeFloorY: 860, officeDoor: [880, 860] as V, stairTop: [960, 860] as V, stairBottom: [760, FLOOR_Y] as V, heroHood: 800 },
  street: { classic: 380, tomDoor: 860, driveTo: -700 },
};

// ---------------------------------------------------------------- beats inside the long scenes (frames)
export const B = {
  // reunion
  tomWalk: [0, 45] as const, grabClock: [0, 0] as const, keyDangle: [130, 215] as const, laugh: [140, 205] as const, tomLeaves: [215, 270] as const, fist: [240, 295] as const,
  // garage
  tow: [930, 975] as const, tomOut: [975, 990] as const, point: [1045, 1080] as const, heroDown: [1060, 1110] as const, toHood: [1110, 1140] as const,
  hoodOpen: [1140, 1150] as const, wrench: [1150, 1166] as const, ROAR: 1168, hoodClose: [1205, 1215] as const, keyToss: [1215, 1236] as const,
  // street
  heroToCar: [1278, 1300] as const, driveOff: [1305, 1345] as const,
};
export const DROP = B.ROAR; // the engine roars = music drop (38.9 s)

// ---------------------------------------------------------------- speech bubbles (ONLY first + last scene; one at a time)
export type Who = "hero" | "tom" | "mech";
export type Line = { who: Who; from: number; to: number; text: string; red?: string };
export const LINES: Line[] = [
  { who: "tom", from: 45, to: 125, text: "STILL PLAYING WITH OLD CARS?" },
  { who: "tom", from: 135, to: 215, text: "MAN, YOU'RE SO FAR BEHIND.", red: "BEHIND" },
  { who: "tom", from: 985, to: 1040, text: "IT DIED ON THE HIGHWAY. THREE SHOPS COULDN'T FIX IT." },
  { who: "mech", from: 1045, to: 1082, text: "ASK THE OWNER." },
  { who: "tom", from: 1110, to: 1150, text: "...YOU OWN THIS?" },
  { who: "tom", from: 1175, to: 1212, text: "ONE MINUTE? THAT'S IT?" },
  { who: "hero", from: 1218, to: 1270, text: "ONE MINUTE. AND TEN YEARS." },
];

// ---------------------------------------------------------------- signs (drawn by the SETS agents, words exactly as here)
export const SIGNS = {
  reunion: "CLASS REUNION · 10 YEARS",
  junkyard: "SCRAP $500",
  helpwanted: "HELP WANTED",
  redo: "REDO",
  night3am: "3:00",
  certified: "CERTIFIED MECHANIC",
  open: ["FOR RENT", "OPEN"],
  booked: "BOOKED 3 WEEKS",
  garageAward: "BEST GARAGE IN THE CITY",
};

export const u = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
