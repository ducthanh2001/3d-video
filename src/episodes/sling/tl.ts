// THEY PULLED HIM BACK. (SCRIPT-franchise3.md #2). THE CONTRACT. INTEGRATOR-owned: agents read, never edit.
// STORY: 4 grey mockers yank the white hero backwards through mud by ropes labelled FIRED / DUMPED / BROKE / MOCKED tied to
// his harness ("GET BACK."). He keeps getting up and leaning toward a GOLD CITY on the horizon; each time a rope snaps tight
// and drags him back. REVEAL (camera pulls back): he is in the leather POUCH of a GIANT SLINGSHOT; the two "dead trees" seen
// since frame 0 are its arms; the band stretches. They stake the ropes and heave the last yank: TENSION 100 %, silence. The
// stake pops: the slingshot fires him over their heads (they face-plant in the mud), he flies to the gold city, lands on a
// rooftop at sunrise: "THEY WERE LOADING HIM." Cut back to the field: the mockers tangled in their ropes, the empty pouch
// springs back with a twang -> match cut to frame 0 (the first yank).
// LOOK: white round-head hero, grey mockers, NO faces; a wide dusk field in 2.5D, mud, the slingshot in dark wood + a pale
// band, a gold city in sunrise haze far right. Colour = meaning: RED = TENSION at its peak, GOLD = the city / the flight.
// COORDINATES: WORLD px, y down. Field feet line GROUND_Y. The city is far right (x 3000+).
import { clamp, ease, lerp } from "../../kit/core";
export const FPS = 30;
export const W = 1080, HGT = 1920;
export const BG = "#050506", INK = "#0b0c10", WHITE = "#f2efe9", GREY = "#8a8f98", GREY_DK = "#5f646c";
export const RED = "#ff2f3a", GOLD = "#ffcf5a";
export const BALL_R = 20; // figs.tsx compatibility
export const FIG_S = 0.78;
export type Cam = { cx: number; cy: number; k: number };
export const FILM = 660; // v2 (user revision): 22 s
export const GROUND_Y = 1500;
export const groundY = (_x: number) => GROUND_Y;
export const SLING = { nearArmX: 760, farArmX: 860, armTopY: 930, forkY: 1180, baseY: 1500 }; // a Y frame (3/4 view): trunk to forkY, two arms up to armTopY; the band runs from the two arm tops back to the POUCH at the hero's back
/** v2: the 4 pullers JOIN ONE BY ONE and stand FAR APART (different distances AND depths) so each rope + label reads on its own.
 *  dy = feet offset from GROUND_Y (negative = further back / higher on screen). join = frame their rope goes taut. */
export const PULLERS = [
  { label: "FIRED", x: 150, dy: -60, join: 0 },        // pulling from frame 0
  { label: "BROKE", x: 330, dy: 70, join: 0 },         // pulling from frame 0
  { label: "MOCKED", x: 20, dy: 10, join: 102 },       // runs in from the left 90-100, ties on, yanks at 102
  { label: "SELF-DOUBT", x: 240, dy: -150, join: 205 },// throws a NOOSE round his NECK 195-205 (lands 205), all yank 205-215
];
export const MOCK_X = PULLERS.map((p) => p.x);
export const ROPES = PULLERS.map((p) => p.label);
export const NOOSE = { throw: [195, 205] as const, yank: [205, 215] as const };
export const STAKE = { x: 200 };
/** the hero's x (pouch position) over time: dragged back toward the mockers; he always LEANS RIGHT toward the city */
export const HERO_X: [number, number][] = [[0, 560], [20, 530], [90, 610], [102, 600], [112, 500], [195, 553], [205, 553], [215, 480], [240, 460], [290, 430], [316, 430], [345, 360], [352, 360]]; // v2: the crawl 112-195 brings his hand to ~x 745, an inch from the trunk (SLING.nearArmX 760)
export const CITY = { x0: 3000, x1: 3700, roofX: 3250, roofY: 1180 };
export const T = {
  YANK: [0, 20],        // frame 0: TWO pullers (FIRED, BROKE) yank him off his feet backwards, skidding in mud
  WALK: [20, 90],       // gets up 20-40, walks/leans toward the trunk + city, gains ground (ropes strain, the two lean back hard)
  THIRD: [90, 112],     // MOCKED runs in from the left 90-100, ties his rope to the harness, yanks at 102: dragged back to ~500, falls on his belly
  CRAWL: [112, 195],    // THE CRAWL: on his belly, fingers clawing the mud, inch by inch to x ~700: his reaching hand ends a hand's width from the trunk (close-up)
  NOOSE: [195, 215],    // NOT ENOUGH throws a NOOSE round his neck (lands 205); all four yank 205-215; his fingers slip; he is ripped back
  DRAG: [215, 240],     // dragged far back on his belly
  REVEAL: [240, 290],   // camera pulls back: the trunk he crawled to is the slingshot; he is in its pouch; the band stretches
  STAKE: [290, 352],    // the pullers wrap their ropes round a stake at STAKE.x; the FINAL HEAVE 316-345 drags him (crouched in the pouch, heels sliding) back to MAXPULL; 345-352 HOLD at full stretch: the band is RED and hums/trembles like a guitar string
  SILENCE: [330, 352],
  POP: [352, 360],      // RELEASE: the stake pops at 352 = the band lets go ("BUT!" snap); 352-360 the pouch + hero are flung forward along the band (launchPouch)
  FIRE: [352, 390],     // the ropes go slack at 352: all four pullers lurch forward and face-plant 356-390; he leaves the pouch at the fork at 360 and flies free
  FLY: [360, 450],      // he soars right to the city
  LAND: [450, 480],     // lands on the rooftop, stands
  HOLD: [480, 600],     // stands in the sunrise (L2a 470, L2b 500), looks back left ~580
  FIELD: [600, 660],    // cut to the field: the four tangled in their ropes; the empty pouch swings, twang at 648; 659 -> 0
};
export const TENSION: [number, number][] = [[0, 10], [60, 20], [102, 30], [195, 45], [210, 65], [290, 85], [316, 88], [345, 100]];
export const DIST: [number, number][] = [[360, 0], [450, 1000]];
export const WORDS = {
  L1: { text: "THEY PULLED HIM BACK.", in: 0, out: 160 },  // fully visible at frame 0
  GET_BACK: { text: "GET BACK.", in: 206, out: 250 },      // v2: shouted by NOT ENOUGH as the noose yanks him back
  TENSION: [0, 360] as const,                              // counter TENSION n % (red + flashing at 100)
  DISTANCE: [360, 460] as const,                           // counter DISTANCE n M
  L2A: { text: "EVERY TIME LIFE DRAGGED YOU BACK,", in: 470, out: 596 },
  L2B: { text: "THINK OF IT AS FUEL FOR YOUR NEXT LEVEL.", in: 505, out: 596 }, // after L2A; auto-wrapped to 2 lines by the HUD; "NEXT LEVEL." in GOLD
};
const CLOSE: Cam = { cx: 520, cy: 1340, k: 1.4 };
const MAIN: Cam = { cx: 440, cy: 1300, k: 0.98 };   // wide enough for the far-apart pullers; the slingshot arms read as a dead tree on the right
const CRAWL: Cam = { cx: 660, cy: 1400, k: 1.5 };   // his clawing hand + the trunk an inch away
const WIDE: Cam = { cx: 560, cy: 1180, k: 0.72 };   // the whole slingshot + all four pullers
export const FLY1: Cam = { cx: 900, cy: 1000, k: 0.7 };
export const FLY2: Cam = { cx: 2600, cy: 950, k: 0.7 };
const ROOF: Cam = { cx: 3250, cy: 1060, k: 1.15 };
const FIELD: Cam = { cx: 500, cy: 1300, k: 0.9 };
const CAM_KEYS: [number, Cam][] = [
  [0, CLOSE], [12, CLOSE], [44, MAIN], [140, MAIN], [175, CRAWL], [204, CRAWL], [216, MAIN], [244, MAIN], [286, WIDE], [358, WIDE],
  [460, ROOF], [599, ROOF], [600, FIELD], [658, FIELD], [660, CLOSE],
];

/** v2.1 flight camera 356-460: follows the hero's real flight (cast.heroFlyAt samples) with a smooth Catmull-Rom track */
const FLY_TRACK: [number, Cam][] = [
  [356, { cx: 560, cy: 1180, k: 0.72 }], [362, { cx: 900, cy: 900, k: 0.7 }], [368, { cx: 1380, cy: 560, k: 0.62 }],
  [376, { cx: 1880, cy: 330, k: 0.58 }], [390, { cx: 2420, cy: 300, k: 0.6 }], [405, { cx: 2800, cy: 430, k: 0.68 }],
  [422, { cx: 3040, cy: 680, k: 0.82 }], [440, { cx: 3190, cy: 940, k: 1.0 }], [460, { cx: 3250, cy: 1060, k: 1.15 }],
];
const cr = (a: number, b: number, c: number, d: number, u: number) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
const flyCam = (t: number): Cam => {
  let i = 0; for (let j = 0; j < FLY_TRACK.length - 1; j++) if (t >= FLY_TRACK[j][0]) i = j;
  const P = (n: number) => FLY_TRACK[Math.max(0, Math.min(FLY_TRACK.length - 1, n))][1];
  const u = Math.min(1, Math.max(0, (t - FLY_TRACK[i][0]) / (FLY_TRACK[i + 1][0] - FLY_TRACK[i][0])));
  const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
  return { cx: cr(a.cx, b.cx, c.cx, d.cx, u), cy: cr(a.cy, b.cy, c.cy, d.cy, u), k: cr(a.k, b.k, c.k, d.k, u) };
};
export const cam = (t: number): Cam => {
  t = ((t % FILM) + FILM) % FILM;
  if (t >= 356 && t < 460) return flyCam(t);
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
export const keyAt = (keys: [number, number][], t: number) => { let v = keys[0][1]; for (const [f, x] of keys) if (t >= f) v = x; return v; };

// ---------------------------------------------------------------- THE SHOT (v2.1, user: "tight as a guitar string, pulled back, then SNAP")
// One shared physics so the band (WORLD), the hero (CAST) and the counters (HUD/AUDIO) stay in sync and the motion is smooth.
export const MAXPULL = { x: 360, y: GROUND_Y - 68 };       // the pouch centre at full stretch (hero crouched low, heels dug in), reached at 345, held to 352
export const FORK = { x: (SLING.nearArmX + SLING.farArmX) / 2, y: SLING.armTopY + 10 }; // the band's rest point between the arm tops
export const RELEASE = 352, EXIT = 360;                     // the band lets go at RELEASE; the pouch reaches the fork (max speed) at EXIT
/** 0..1: how red / how tight the band is (pale until 290, red at 345, back to pale right after the release) */
export const bandRedAt = (t: number) => (t < 290 ? 0 : t < 345 ? (t - 290) / 55 : t < RELEASE + 2 ? 1 : Math.max(0, 1 - (t - RELEASE - 2) / 10));
/** string vibration amplitude (world px) during the hold: a fast hum, growing to the release */
export const humAt = (t: number) => (t < 330 || t >= RELEASE ? 0 : 1.5 + 3.5 * ((t - 330) / (RELEASE - 330)));
/** the pouch during the shot (RELEASE..EXIT): a released spring = cosine from MAXPULL to FORK; fastest at the fork */
export const launchPouch = (t: number): { x: number; y: number } => {
  const tau = Math.min(1, Math.max(0, (t - RELEASE) / (EXIT - RELEASE))), c = Math.cos((Math.PI / 2) * tau);
  return { x: FORK.x + (MAXPULL.x - FORK.x) * c, y: FORK.y + (MAXPULL.y - FORK.y) * c };
};
/** the hero's velocity when he leaves the pouch at EXIT (world px / frame) = the spring's top speed at the fork; the flight MUST start with it */
export const LAUNCH_V = (() => {
  const k = (Math.PI / 2) / (EXIT - RELEASE);
  return { x: (FORK.x - MAXPULL.x) * k, y: (FORK.y - MAXPULL.y) * k };
})();
