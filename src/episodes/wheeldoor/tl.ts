// THE DOOR WAS NEVER LOCKED.  Shared CONTRACT for the parallel 2D build (you / others / props / world / integrator+hud).
// Script: video-ai/SCRIPT-wheel-door.md -> sections "v2" + "v2.1" at the bottom (approved by the user 2026-11-28).
// 2D SVG, WHITE default stick figures from src/kit (<Hero look={LOOK_WHITE}>; THEM dimmer; NEVER pass `face`).
// Colour only for meaning: RED "COMFORT ZONE" rim label, warm window light of the boss tower (their comfort = our running),
// GOLD dawn outside at the payoff. User rules: actions instantly readable + smooth; every caption/bubble >= 2 s; one new thing at
// a time; cause + effect in one frame; ~11 varied camera shots each >= 2 s.
// 720 f @30 fps (24 s). Music FUNK UNIVERSO from song 0:02 -> near-silence 489-540, DROP at 540 (18 s).
export const FILM = 780; // lead 2026-11-28: 26 s so the followers + old-man help (600-715) and the call (715-775) both fit
export const DROP = 540;
export const SILENCE = [489, 540] as const;
export const S = 0.9; // <Hero s={S}> (~360 px tall)

// ---- world (px, x right, y DOWN; kit <Cam> convention). A raised factory PLATFORM (top y = PLATFORM_Y) carries the wheels.
// Its right EDGE is at EDGE_X; then a GAP (black drop) to GAP_END_X; then a PATH climbing a hill to the right toward the dawn.
export const PLATFORM_Y = 1300;
export const EDGE_X = 380;
export const GAP_END_X = 590; // ~1 m gap (figure 1.75 m ~ 360 px)
/** the outside path: ground height at x (x >= GAP_END_X), rising gently to the hilltop workshop */
export const pathY = (x: number) => PLATFORM_Y - Math.max(0, x - GAP_END_X) * 0.32 + 40 * Math.sin(Math.max(0, x - GAP_END_X) / 380);
export const WORKSHOP = { x: 2500, y: pathY(2500) }; // the dream workshop on the hill (matches the MY DREAM drawing)

// ---- the wheels: giant wooden running wheels (human-size hamster wheels) on stands, side view = circles.
// Red rim label "COMFORT ZONE" on each. Axle at (x, AXLE_Y). The runner's feet are on the INNER rim bottom (y = AXLE_Y + R - rimT).
export const R = 300, RIM_T = 22;
export const AXLE_Y = PLATFORM_Y - R - 30; // stands hold it 30 px above the platform
export type WheelId = "you" | "old" | "w1" | "w2";
export const WHEELS: Record<WheelId, { x: number; runner: string }> = {
  w2: { x: -1500, runner: "worker2" }, w1: { x: -900, runner: "worker1" },
  old: { x: -300, runner: "oldYou" }, // YOU, 30 YEARS LATER: grey, bent, slow shuffle
  you: { x: 300, runner: "you" },      // rightmost, next to the platform edge and the gap
};
/** wheel rim speed in px/frame (positive = runner runs to the RIGHT, rim surface moves left under his feet) */
export const wheelSpeed = (id: WheelId, t: number) => {
  const r = (a: number, b: number, u: number) => a + (b - a) * Math.min(1, Math.max(0, u));
  if (id === "you") {
    if (t < 150) return 16;                       // sprinting
    if (t < 225) return r(16, 7, (t - 150) / 75);  // years pass, he slows
    if (t < 262) return 7;
    if (t < 285) return r(7, 0, (t - 262) / 23);  // stumble 262, stops by 285 (and stays stopped)
    return 0;
  }
  if (id === "old") return 4; // v2.3: the old man NEVER leaves
  // workers keep running until they follow him (stop ~600)
  return 12; // v2.3: the workers keep running day and night, they never leave
};
const ANG: Record<WheelId, number[]> = { you: [], old: [], w1: [], w2: [] };
/** cumulative wheel rotation in radians. DRAW WITH SVG rotate(+wheelAngle*180/PI) = CLOCKWISE on screen (runner goes right, rim moves left under his feet). Pure, cached. */
export const wheelAngle = (id: WheelId, t: number) => {
  const a = ANG[id]; if (!a.length) { let s = 0; for (let f = 0; f <= FILM; f++) { a.push(s); s += wheelSpeed(id, f) / (R - RIM_T); } }
  const f = Math.max(0, Math.min(FILM, t)); const i = Math.floor(f); return a[i] + (a[Math.min(FILM, i + 1)] - a[i]) * (f - i);
};
/** YOU's wheel DOOR: a hatch section of the rim; when the wheel stops (285) the hatch sits at the lower RIGHT, facing the gap.
 *  It was always unlatched: it swings slightly on every turn (subtle, rewatch clue). doorOpen 0..1 (1 = wide open). */
export const DOOR_ANGLE_STOP = 0.55; // rad below the horizontal on the right side where the hatch rests after 285
export const doorOpen = (t: number) => {
  // v2.2 (user: the door must not open by itself). CLOSED until YOU touches it; an OPEN PADLOCK hangs on its latch all film.
  if (t < 286) return 0;                                   // shut (but the padlock on the latch hangs open: never locked)
  if (t < 294) return 0.18 * ((t - 286) / 8);              // he leans his hand on it to steady himself -> it gives a crack
  if (t < 300) return 0.18;                                // he freezes; ECU of the open padlock 292-300
  if (t < 316) return 0.18 + 0.82 * ((t - 300) / 16);      // HE pushes it wide open with his hand
  if (t < 495) return 1;
  if (t < 532) return 1 - 0.97 * ((t - 495) / 37); // v2.3: the boss's lever swings it SHUT in front of him (silence)
  if (t < 540) return 0.03;                         // shut; he winds up the kick
  if (t < 545) return 0.03 + 0.97 * ((t - 540) / 5); // DROP: he KICKS it open, it bangs wide
  return 1;
};
/** the padlock on YOU's hatch latch: hangs OPEN (shackle unclipped) the whole film; jiggles when the hatch moves */
export const PADLOCK = { shown: true, open: true };

// ---- the BOSS's glass TOWER (far left), powered by the wheels through cables along the platform to its base.
export const TOWER = { x0: -2700, x1: -2080, top: -650, floors: 14 }; // base at PLATFORM_Y; floors grow 150-225 (from 9 to 14)
export const BOSS_BALCONY = { x: -2150, y: -650 }; // the boss lounges on the top-floor balcony, faces RIGHT toward the wheels
/** tower power 0..1 (window glow): flickers when YOU stops, dark when everyone leaves */
export const towerPower = (t: number) => {
  let p = 1;
  if (t >= 302 && t < 326) p = 0.55 + 0.45 * Math.abs(Math.sin(t * 1.9)); // flicker (v2.2: after he opens the door)
  if (t >= 326) p = 0.8; // one floor stays dark
  // v2.3: no blackout, the others keep it running
  return p;
};
export const towerFloors = (t: number) => Math.round(9 + 5 * Math.min(1, Math.max(0, (t - 150) / 75)));

// ---- props
export const YEARS = (t: number) => (t < 150 ? 1 : t < 225 ? 1 + Math.round(9 * (t - 150) / 75) : 10); // counter YEARS n
/** MY DREAM drawing taped inside YOU's rim (rotates with the wheel); fades 150-225; ripped off at 470, held by YOU after */
export const dreamFade = (t: number) => Math.min(0.65, Math.max(0, (t - 150) / 75) * 0.65);
export const COIN = { toss: 440, land: 455, kick: 482, label: "+1% PAY" }; // boss tosses it from the balcony -> lands by YOU's feet at the door
export const LEVER = { pull: 495 }; // boss pulls the door lever on the balcony

// ---- beats (frames)
export const B = {
  hook: [0, 75], craneUp: [75, 150], timelapse: [150, 225], twist1: [225, 285], stumble: 262, youStops: 285,
  flicker: [302, 326], handOnDoor: [285, 294], padlockECU: [292, 300], pushDoor: [300, 316], mirror: [360, 435], oldTurns: 368, coin: [440, 482], lookAround: [455, 470], ripDream: 470,
  kickCoin: 482, silence: [489, 540], toesAtSill: [489, 540], leap: [540, 560], land: 560, sunrise: [545, 600],
  kick: 540, joy: [562, 605], shout: [565, 625], holdDream: [605, 640], runAway: [640, 700], stillRunning: [640, 700], call: [700, 775], loop: [775, 780],
} as const;

// ---- HUD text (exact words). Every item >= 2 s; max 2 text items at once (caption + one bubble/label); counter small.
export const CAPTIONS: { from: number; to: number; text: string; gold?: boolean }[] = [
  { from: 0, to: 150, text: "HE RAN EVERY DAY." },
  { from: 150, to: 292, text: "HE NEVER MOVED." },
  { from: 292, to: 365, text: "THE DOOR WAS NEVER LOCKED." },
  { from: 365, to: 489, text: "SAFETY COST HIM 30 YEARS." },
  { from: 549, to: 640, text: "HE WASN'T STUCK." },
  { from: 579, to: 640, text: "HE WAS SCARED.", gold: true }, // second line under the first (user pick 2026-11-28)
  { from: 640, to: 700, text: "THE OTHERS ARE STILL RUNNING." },
  { from: 703, to: 775, text: "YOUR DOOR IS OPEN TOO.", gold: true },
];
export const BUBBLES: { from: number; to: number; who: "boss" | "oldYou" | "you"; text: string }[] = [
  { from: 6, to: 70, who: "boss", text: "FASTER." },
  { from: 306, to: 368, who: "boss", text: "GET BACK TO WORK." },
  { from: 374, to: 436, who: "oldYou", text: "I WAS GOING TO LEAVE TOO." },
  { from: 565, to: 625, who: "you", text: "I'M FREE!" }, // v2.3: he jumps for joy and shouts
];
export const LABELS: { from: number; to: number; on: string; text: string }[] = [
  { from: 0, to: 780, on: "wheelRim", text: "COMFORT ZONE" }, // painted on every rim (props draw it)
  { from: 0, to: 225, on: "dream", text: "MY DREAM" },       // on the drawing (props draw it)
  { from: 90, to: 150, on: "boss", text: "THE BOSS" },
  { from: 368, to: 435, on: "oldYou", text: "YOU, 30 YEARS LATER" },
  { from: 455, to: 489, on: "coin", text: "+1% PAY" },
];

export const WHITE = "#f7f7f5", GREY = "#9d9d9d", OLD_GREY = "#8c8c88", RED = "#ff3b30", GOLD = "#ffcf5a", WARM = "#ffb760", NIGHT = "#0b0d12";
export const SERIF = 'Georgia, "Times New Roman", serif';
export const SANS = '"Segoe UI", Arial, sans-serif';
const ease = (u: number) => { const c = Math.min(1, Math.max(0, u)); return c * c * (3 - 2 * c); };
export const sm = (a: number, b: number, t: number) => ease((t - a) / (b - a));
