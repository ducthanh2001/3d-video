// SOME PEOPLE ARE SANDBAGS.  Shared CONTRACT for the parallel 3D build.
// Script: video-ai/SCRIPT-sandbags.md (v4 story, retimed here to 20 s, approved by the user 2026-11-26).
// Look: REAL 3D (three.js via @remotion/three, see src/videos/bridge/Bridge.tsx for a working ThreeCanvas + postprocessing
// setup). WHITE default stick figures (rig.tsx: tube limbs, sphere head, NO FACE), night field, haze, the burner flame as the
// main light, gold sunrise at the payoff. All TEXT is a flat 2D HUD over the canvas (serif captions, small labels, bubbles).
// 600 f @30 fps (20 s). Music FUNK UNIVERSO added by the user from song 0:02 -> near-silence 489-540, DROP at 540 (18 s).
export const FPS = 30;
export const FILM = 600;
export const DROP = 540;
export const SILENCE = [489, 540] as const;

// ---- world units: METRES, three.js convention: x right, Y UP, z toward the default camera. Ground plane y = 0.
// The balloon's BASKET is centred on x = 0, z = 0. Its FLOOR is at height alt(t) (metres above the grass).
export const BASKET = { w: 1.3, d: 1.3, h: 1.1 }; // square wicker basket, rim at floor + h
export const BURNER_H = 2.5; // burner frame height above the basket floor (flame points up into the envelope mouth)
export const ENVELOPE = { mouthH: 3.4, height: 16, radius: 7.2 }; // envelope mouth above the floor, total height, max radius
export const FIG_H = 1.75; // stick figure standing height

// ---- the three holders (THEM). They SIT on the grass holding a tether rope tied to a basket corner.
// The rope runs from the basket floor corner (cornerOf(id)) down to the holder's hands.
export type HolderId = "gamer" | "jealous" | "self";
export const HOLDERS: Record<HolderId, { x: number; z: number; face: number; corner: [number, number]; label: string }> = {
  // face = yaw (radians) the seated body faces; corners are basket-floor corners in basket-local x,z
  gamer: { x: -3.4, z: 1.9, face: 0.9, corner: [-0.65, 0.65], label: "GAMING BUDDY" },   // holds a game controller, thumbs it, never looks up
  jealous: { x: 3.2, z: 1.5, face: -0.9, corner: [0.65, 0.65], label: "JEALOUS FRIEND" }, // arms crossed / glares up, yanks, points
  self: { x: 0.5, z: -3.4, face: Math.PI, corner: [0.0, -0.65], label: "?" },          // hooded, back to camera; at 436-446 the hood
  // falls: it is YOU (same figure, DIMMER GREY, opacity ~0.75), hugging the rope with both arms. Label changes "?" -> "YOU" at 440.
};
export const cornerOf = (id: HolderId) => HOLDERS[id].corner;
/** frame each rope is CUT (rope snaps, whips down; that holder keeps sitting) */
export const CUT: Record<HolderId, number> = { gamer: 366, jealous: 414, self: 540 };

// ---- the three real sandbags YOU throws overboard (stamped "20 KG"); each lands next to one holder (visual rhyme: they sit like bags)
export const BAGS = [
  { grab: 72, release: 88, land: 106, at: [-2.6, 2.5] as [number, number] }, // next to gamer
  { grab: 150, release: 162, land: 180, at: [3.9, 2.2] as [number, number] }, // next to jealous
  { grab: 180, release: 190, land: 208, at: [1.3, -3.9] as [number, number] }, // next to self
];
/** sandbags hang on the basket's outer rim until grabbed (3 bags, on the rim sides facing the camera) */

// ---- BURNER intensity 0..1 (flame size + the orange point light). Frame 0 is already mid-blast.
export const BURNS: [number, number, number][] = [ // [start, end, peak]
  [-10, 40, 1.0], [60, 72, 0.6], [128, 146, 0.7], [196, 232, 1.0], [240, 256, 1.2 /* flare that lights the reveal */],
  [300, 312, 0.5], [356, 372, 0.8], [404, 420, 0.8], [426, 444, 0.9 /* light swings onto the hooded one */],
  [520, 530, 0.4], [540, 590, 1.3 /* full blast on the climb */], [588, 600, 1.0 /* loop: push into the flame */],
];
export const burner = (t: number) => {
  let v = 0.08; // pilot light
  for (const [a, b, p] of BURNS) if (t >= a - 3 && t <= b + 6) {
    const up = Math.min(1, (t - (a - 3)) / 3), dn = Math.min(1, (b + 6 - t) / 6);
    v = Math.max(v, p * Math.min(up, dn));
  }
  return v;
};

// ---- ALTITUDE of the basket floor (metres). The rope jerks it back; cuts make it jump; the self drags it down; then the rocket.
const ease = (u: number) => { const c = Math.min(1, Math.max(0, u)); return c * c * (3 - 2 * c); };
const bob = (t: number, at: number, h: number) => { // a quick rise then a hard jerk back with a small rebound
  const u = t - at; if (u < 0 || u > 22) return 0;
  return u < 8 ? h * ease(u / 8) : h * Math.exp(-(u - 8) / 2.2) * Math.cos((u - 8) * 0.9);
};
export const alt = (t: number) => {
  if (t >= DROP) { // rocket: 1.5 m -> ~320 m by 585 (clouds at CLOUD_Y), keeps climbing slowly after
    const u = (t - DROP) / 45; const g = u < 0.1 ? 5 * u * u : u - 0.05; // quick launch, then a steady climb: ~104 m at 556 (cloud punch)
    return 1.5 + 335 * Math.min(g, 0.95) + Math.max(0, t - 585) * 0.6;
  }
  let a = 1.0;
  a += bob(t, 0, 0.12) + bob(t, 60, 0.08) + bob(t, 88, 0.3) + bob(t, 130, 0.08) + bob(t, 162, 0.3) + bob(t, 190, 0.3) + bob(t, 200, 0.12);
  if (t >= CUT.gamer) a += 1.0 * (1 - Math.exp(-(t - CUT.gamer) / 5)) + 0.25 * Math.exp(-(t - CUT.gamer) / 9) * Math.sin((t - CUT.gamer) * 0.5);
  if (t >= CUT.jealous) a += 1.0 * (1 - Math.exp(-(t - CUT.jealous) / 5)) + 0.25 * Math.exp(-(t - CUT.jealous) / 9) * Math.sin((t - CUT.jealous) * 0.5);
  if (t >= 466) a -= 1.5 * ease((t - 466) / 23); // the self leans back and drags it down 3 -> 1.5 m
  if (t >= 489) a += 0.03 * Math.sin(t * 0.7); // trembling hold in the silence
  return a;
};
/** small basket sway (radians about x and z) after each rope jerk / cut; the whole balloon (basket+envelope) tilts about the
 *  envelope mouth. YOU is authored in BASKET-LOCAL coordinates (floor centre = origin, Y up) and placed by basketToWorld. */
export const basketRot = (t: number): { x: number; z: number } => {
  let x = 0, z = 0;
  const kick = (at: number, ax: number, az: number) => { const u = t - at; if (u < 0) return; const k = Math.exp(-u / 14) * Math.sin(u * 0.35); x += ax * k; z += az * k; };
  kick(CUT.gamer, 0.05, -0.06); kick(CUT.jealous, 0.05, 0.06); kick(466, -0.04, 0); kick(DROP, -0.06, 0.03);
  for (const b of BAGS) kick(b.release, 0.015, 0);
  return { x, z };
};
/** basket-local point -> world point at frame t (rotation about the basket floor centre is close enough for these angles) */
export const basketToWorld = (p: [number, number, number], t: number): [number, number, number] => {
  const r = basketRot(t); const [x0, y0, z0] = p;
  const y1 = y0 * Math.cos(r.x) - z0 * Math.sin(r.x), z1 = y0 * Math.sin(r.x) + z0 * Math.cos(r.x);
  const x2 = x0 * Math.cos(r.z) - y1 * Math.sin(r.z), y2 = x0 * Math.sin(r.z) + y1 * Math.cos(r.z);
  return [x2, y2 + alt(t), z1];
};
export const CLOUD_Y = 100; // cloud deck height (m); alt() reaches it at ~ frame 555 (B.cloudPunch 556)
/** the HUD counter value (metres) - the HUD shows ALTITUDE n m; explodes to 3,000 in gold after the drop */
export const counterM = (t: number) => (t < DROP ? Math.max(1, Math.round(alt(t))) : Math.round(1.5 + 2998.5 * ease((t - DROP - 4) / 30)));

// ---- beats (frames)
export const B = {
  hook: [0, 54], lookUpGlow: [54, 70], bag1: [72, 100], offBetter: [108, 148], lookOver: [115, 145], bag2: [150, 172],
  bag3: [180, 200], fullBurn: [196, 232], slump: [205, 219], offGame: [196, 219],
  twist1: [219, 285], craneDown: [219, 264], labels: [248, 260, 272], letGo: [288, 316], gamerLine: [320, 352],
  knifeOut: [354, 362], cutGamer: 366, jealousYank: [380, 400], jealousLine: [382, 412], cutJealous: 414,
  twist2: [426, 462], lightSwing: [426, 440], hoodFalls: [436, 446], selfLine: [440, 462], youLine: [462, 489],
  dragDown: [466, 489], silence: [489, 540], cutSelf: 540, slowmo: [540, 549], selfFades: [542, 575], shake: 540,
  cloudPunch: 556, sunrise: [556, 575], armsWide: [560, 585], flyBack: [562, 585], cap1: 548, cap2: 560, loop: [585, 600],
} as const;

// ---- HUD text (exact words; integrator/HUD owns layout). Max 2 text items on screen at once (caption + 1 bubble/label).
export const CAPTIONS: [number, string][] = [ // top caption track, swaps in place
  [0, "WHY WON'T IT RISE?"], [90, "20 KG GONE."], [164, "40 KG GONE."], [192, "60 KG GONE."], [222, "THE REAL WEIGHT:"],
  [318, "3 ROPES."], [366, "2 ROPES LEFT."], [414, "1 ROPE LEFT."], [548, "SOME PEOPLE ARE SANDBAGS.|SOMETIMES IT'S YOU."],
];
export const CAPTION_RED_FROM = 436; // "1 ROPE LEFT." turns red when the self is revealed
export const BUBBLES: { from: number; to: number; who: "you" | HolderId | "below"; text: string }[] = [
  { from: 108, to: 148, who: "below", text: "THINK YOU'RE BETTER?" }, // off-screen, tail pointing down out of frame
  { from: 196, to: 219, who: "below", text: "ONE MORE GAME." },
  { from: 288, to: 316, who: "you", text: "LET GO." },
  { from: 320, to: 352, who: "gamer", text: "ONE MORE GAME." },
  { from: 382, to: 412, who: "jealous", text: "YOU'LL BE BACK." },
  { from: 440, to: 462, who: "self", text: "WHAT IF WE FALL?" },
  { from: 462, to: 489, who: "you", text: "WHY AM I DOWN THERE?" },
];

export const WHITE = "#f2f0ea", GREY_SELF = "#8d8f96", RED = "#ff3b30", GOLD = "#ffcf5a", FLAME = "#ff9a2e", NIGHT = "#0d1016";
export const SERIF = 'Georgia, "Times New Roman", serif';
export const SANS = '"Segoe UI", Arial, sans-serif';
export const sm = (a: number, b: number, t: number) => ease((t - a) / (b - a));
