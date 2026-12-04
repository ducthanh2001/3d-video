// SAME DEBT. TWO COUPLES.  Shared CONTRACT for the parallel build (motion / world / hud + integrator).
// Script: video-ai/SCRIPT-same-debt.md -> the LAST section "v4" is the approved version (boulder "-$40,000", RUN vs HOLD).
// Look: DEMIC style (user's reference): dark stage, TWO stacked lanes, each lit by its own coloured spotlight,
// solid WHITE stick figures with thick rounded limbs and solid round heads (no faces), the woman in a RED DRESS.
// 600 f @30 fps (20 s). Music (FUNK UNIVERSO started at song 0:04 by the user): near-silence 429-480, DROP at 480 (16 s).
export const FILM = 600;
export const DROP = 480;
export const SILENCE = [429, 480];

// ---- screen layout (1080x1920). Title band y 40-250. Each lane is a fixed stage drawn in LANE-LOCAL coords.
export const LANE_W = 1080, LANE_H = 800;
export const LANES = { run: { y0: 265, color: "#ff3b30", label: "RUN" }, hold: { y0: 1085, color: "#ffb347", label: "HOLD" } } as const;
export type LaneId = keyof typeof LANES;
// lane-local coordinates: x 0..1080 right, y 0..800 DOWN (SVG). Ground: flat at y 700 for x < 380, then a straight slope up to
// the summit plateau at (960, 300), flat after. The small HOME stands at x 110-320 on the flat; the couple stands at x ~360.
export const GROUND_Y = 700, SLOPE_X0 = 380, SUMMIT = { x: 960, y: 300 };
export const groundY = (x: number) => (x <= SLOPE_X0 ? GROUND_Y : x >= SUMMIT.x ? SUMMIT.y : GROUND_Y + (SUMMIT.y - GROUND_Y) * ((x - SLOPE_X0) / (SUMMIT.x - SLOPE_X0)));
export const SLOPE_ANGLE = Math.atan2(GROUND_Y - SUMMIT.y, SUMMIT.x - SLOPE_X0); // ~0.6 rad
export const HOME = { x0: 110, x1: 320, roofY: 470 };       // the couple's small house at the foot (both lanes; RUN lane's gets crushed)
export const DREAM = { x0: 880, x1: 1060, roofY: 70 };      // dotted dream house on the summit (HOLD lane: becomes real at the drop)

// ---- the debt (signed dollars, negative = debt). Rock radius follows |debt|. Every agent uses these.
type K = [number, number][];
const lin = (k: K, t: number) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [a, va] = k[i - 1], [b, vb] = k[i]; const u = (t - a) / (b - a); return va + (vb - va) * (u * u * (3 - 2 * u)); } return k[k.length - 1][1]; };
const step = (k: K, t: number) => { let v = k[0][1]; for (const [f, d] of k) if (t >= f) v = d; return v; };
// RUN lane: interest pops make it GROW in steps; HOLD lane: each push breaks a chunk off (steps), +HOSPITAL BILL at 380.
export const INTEREST_POPS = [130, 175, 220, 265, 310, 355, 400];
export const PUSH_HITS = [128, 150, 172, 194, 216, 290, 312, 334, 356, 486]; // HOLD lane: a chunk breaks off on each
export const debtAt = (lane: LaneId, t: number): number => lane === "run"
  ? step([[0, -40000], [130, -42000], [175, -44000], [220, -46000], [265, -48000], [310, -50000], [355, -51000], [400, -52000]], t)
  : step([[0, -40000], [128, -37000], [150, -34000], [172, -31000], [194, -28000], [216, -25000], [290, -18000], [312, -14000], [334, -11000],
      [356, -9000], [380, -15000], [486, 0]], t);
// linear in |debt| so the size change is OBVIOUS (coordinator change): 165 at -40K, ~197 at -52K, ~99 at -15K, ~84 at -9K
export const rockR = (debt: number) => (debt >= 0 ? 0 : 60 + 105 * (-debt / 40000));
/** rock centre x (lane-local); y = groundY(x) - r (it rests on the ground / slope). Rolling rotation = distance / r. */
export const rockX = (lane: LaneId, t: number): number => lane === "run"
  ? lin([[-30, 760], [0, 640], [55, 330], [70, 290], [600, 290]], t) // rolls down, slams the home at ~60-70, stays on the rubble
  : lin([[-30, 760], [0, 640], [18, 470], [45, 420], [120, 420], [220, 560], [235, 548], [285, 560], [360, 800], [380, 820], [405, 700], [470, 712], [492, 1000], [520, 1180]], t);
// HOLD: caught 18, skids to a stop at 45 just before the door; pushed up 120-220; slips back a bit 220-235 (one person down);
// pushed 285-360 near the top; +HOSPITAL BILL chunk joins 380 -> slides back to 700 by 405; held; final push 470-492 over the crest,
// then it tips off the far side and CRUMBLES into gold dust 492-520 (the debt hits $0 at 486).

// ---- beats (frames)
export const B = {
  run: [8, 40], homeHit: 62, homeCollapse: [62, 90], catch: 18, skidStop: 45, labels: 48, together: [70, 112],
  yourFault: [120, 162], noYours: [150, 195], pushStart: 120, aloneA: [215, 250], aloneB: [250, 285],
  slip: 222, iGotYou: [232, 282], getUp: 280, turnAway: [300, 360], dreamAppear: [320, 380], hospital: [362, 380], slideBack: [380, 405],
  lookNod: [432, 470], shoulder: [465, 480], crest: [480, 495], dust: [492, 520], houseReal: [495, 525], hug: [518, 545],
  caption1: [510, 540], caption2: [540, 568], loop: [570, 600],
} as const;

// Colours
export const RED = "#ff3b30", GOLD = "#ffcf5a", WARM = "#ffb347", WHITE = "#f4f1ea", DRESS = "#e0262b", INK = "#0d0d10";
export const SERIF = 'Georgia, "Times New Roman", serif';
export const SANS = '"Segoe UI", Arial, sans-serif';
export const MONO = '"Courier New", Consolas, monospace'; // the typed caption (DEMIC style typewriter)
export const fmtDebt = (d: number) => (d >= 0 ? "$0" : `−$${Math.round(-d).toLocaleString("en-US")}`);
export const sm = (a: number, b: number, t: number) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
