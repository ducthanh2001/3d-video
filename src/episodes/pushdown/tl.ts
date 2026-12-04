// THE HARDER THEY PUSH YOU DOWN... / ...THE HIGHER YOU GO.  Shared CONTRACT for the parallel build (motion / world / hud + integrator).
// Script: video-ai/SCRIPT-push-down.md -> v1 table + the "Bản sửa v2" section (v2 overrides: LAUNCH screen, real-life weights,
// "IS THAT ALL?", hand stomp "NOT SO FAST."). 840 f @30 fps, music drop at 600.
// World units: 1 unit = 1 px at zoom 1. x right, y DOWN positive (SVG). The plate's top surface at rest is y = 0. Pole at x = 0.
export const FILM = 840;
export const DROP = 600;
export const SILENCE = [549, 600];
export const S = 1.45;                 // NeonFig / kit figure scale (~550 px standing)

// ---- geometry
export const POLE_X = 0;                // the steel pole: vertical, from the pit (y ~ +700) up to the trophy
export const PLATE_W = 520;             // plate width (centered on POLE_X + 260: the plate sits to the RIGHT of the pole, pole is its left guide)
export const PLATE_CX = 260;            // YOU stands on the plate centre
export const SPRING_REST = 520;         // spring height under the plate at rest (pit bottom at y = SPRING_REST)
export const LEVER = { x: 560, y: -40 }; // gold release lever on the plate's right edge (world, at rest; moves down with the plate)
export const LEDGE = { x: 900, y: -560 };// rock ledge right of the pole where THEM stand and drop weights from
export const TROPHY_Y = -11000;          // gold SUCCESS trophy on top of the pole (seen as a small glow far above at frame 0)
export const TOP_Y = TROPHY_Y + 200;     // YOU's feet when he lands on the pole-top platform
export const NEXT_POLE = { x: 0, y: TOP_Y }; // loop: the next, taller pole starts from the top platform

// ---- plate depth d(t): how far the plate has sunk (world units, + = down). Key frames: every agent uses plateDepth().
const D_KEYS: [number, number][] = [
  [0, 0], [3, 40],          // boot stomp impact at 0 (lands 0-3)
  [58, 40], [64, 84],       // BILLS lands 60
  [133, 84], [139, 140],    // REJECTED lands 135
  [208, 140], [214, 210],   // NO MONEY lands 210
  [238, 210], [244, 280],   // ALONE lands 240
  [288, 280], [312, 330],   // three THEM jump on (land 290 / 300 / 310)
  [498, 330], [506, 400],   // GIVE UP lands 500 (crane)
  [600, 400], [606, -40],   // DROP: release, plate shoots up past rest (spring overshoot) then settles
  [640, 0],
];
const lin = (k: [number, number][], t: number) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [a, va] = k[i - 1], [b, vb] = k[i]; const u = (t - a) / (b - a); return va + (vb - va) * (u * u * (3 - 2 * u)); } return k[k.length - 1][1]; };
export const plateDepth = (t: number) => (t < 640 ? lin(D_KEYS, t) : 0);
/** HEIGHT display: 0 M at rest, -10 M at max (d 400). After the drop the integrator shows YOU's real height (0 -> +1,000 M). */
export const heightM = (d: number) => -Math.round(d / 40);

// ---- the weights (stacked on YOU's shoulders/back). Real-life pressures; red words on dark iron. Each one clearly bigger than the last.
export const WEIGHTS = [
  { word: "BILLS", kg: 50, drop: 45, land: 60, w: 200, h: 80 },
  { word: "REJECTED", kg: 150, drop: 120, land: 135, w: 300, h: 110 },
  { word: "NO MONEY", kg: 300, drop: 195, land: 210, w: 420, h: 140 },
  { word: "ALONE", kg: 500, drop: 225, land: 240, w: 560, h: 175 },
  { word: "GIVE UP.", kg: 2000, drop: 440, land: 500, w: 820, h: 300, crane: true }, // lowered by a crane 440-500
];
export const pressureKg = (t: number) => {
  let kg = 0; for (const w of WEIGHTS) if (t >= w.land) kg += w.kg;
  if (t >= 290) kg += 80; if (t >= 300) kg += 80; if (t >= 310) kg += 90;   // the three THEM standing on the stack (250 kg)
  return t >= DROP ? 0 : kg;
};
/** LAUNCH screen (gold, beside the spring): predicted launch height. Only the viewer notices it. */
const L_KEYS: [number, number][] = [[0, 2], [60, 10], [135, 50], [210, 120], [240, 200], [312, 260], [500, 1000]];
export const launchM = (t: number) => { let v = 2; for (const [f, m] of L_KEYS) if (t >= f) v = m; return v; };

// ---- the THEM mockers (grey neon, label THEM): big one on the ledge from frame 0; two more appear 200-230
export const THEM = 3;
// ---- beats (frames)
export const B = {
  stomp: 0, stayDown: [4, 42], bills: 60, rejected: 135, notYet: [150, 192], noMoney: 210, alone: 240, haha: [244, 285],
  jumpOn: [270, 312], jumpJump: [300, 342], bounce: [312, 420], isThatAll: [330, 372], askedForIt: [372, 412],
  handStomp: 392, notSoFast: [392, 428], handSwap: [428, 442], craneIn: [380, 440], craneLower: [440, 500], giveUpLands: 500,
  max: 505, chant: [505, 547], silence: [549, 600], lookUp: [556, 580], grip: [585, 598],
  release: 600, launch: [600, 660], scatter: [600, 650], grabTrophy: 668, sunrise: [660, 700],
  lookDown: [690, 760], how: [700, 752], caption: [760, 812], loopTail: [810, 840],
} as const;

// Colours (Power/Weight neon palette)
export const ORANGE = "#ff8a2a", RED = "#ff3b30", GOLD = "#ffcf5a", WHITE = "#f6f1ea", GREY = "#a4a4ac";
export const SERIF = 'Georgia, "Times New Roman", serif';
export const SANS = '"Segoe UI", Arial, sans-serif';
export const sm = (a: number, b: number, t: number) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
