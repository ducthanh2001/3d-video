// THEY CALLED IT LUCK.  Shared CONTRACT v4 for the parallel build (motion / world / integrator+hud).
// v4 (user revision 2026-11-26): 30 arrows instead of 100, SLOW visible flights, bigger arrows + words, spaced rungs;
// ARCHERS ON THE LEFT shooting at YOU on the right (done with a SCREEN MIRROR, see MIRROR); first shot YOU jumps and dodges,
// 3-4 arrows stick around him, THEN he climbs on them; the last arrow (#30 NEVER) has a FIRE head, lands near the lip just above
// his head (near-miss = tension), he grabs it, swings a full 360 loop around it, flips up onto the summit and lifts a gold
// SUCCESS trophy. Look: Power/Push-down look (charcoal haze, thin neon stick figures: YOU orange, THEM dim grey, serif title).
// 720 f @30 fps (24 s). Music FUNK UNIVERSO from song 0:04: near-silence 429-480, DROP at 480 (16 s).
export const FILM = 720;
export const DROP = 480;
export const SILENCE = [429, 480];
export const S = 1.45; // neon figure scale (~550 px standing at zoom 1)

// ---- world (units = px at zoom 1; x right, y DOWN), INTERNAL coordinates unchanged from v3:
// cliff face = vertical line x = 0, rock at x < 0, shafts stick out to +x, YOU on the +x side facing -x, ground y = 0,
// summit plateau at y = SUMMIT_Y extending to x < 0, archers' opposite cliff at x > 0.
// MIRROR: the integrator draws the whole world+figures group mirrored horizontally on screen (translate(1080 0) scale(-1 1)),
// so on screen the ARCHERS ARE ON THE LEFT and the wall is on the right. Any TEXT drawn in world space (arrow words, SUCCESS)
// must be counter-flipped locally with readable() so it reads left-to-right. Screen-space layers (Sky, HUD) are not mirrored
// by the world itself (the integrator decides; Sky may be mirrored, it has no text).
export const MIRROR = true;
/** wrap world-space text: returns an SVG transform that un-mirrors text anchored at (x, y) */
export const readable = (x: number, y: number) => (MIRROR ? `translate(${x} ${y}) scale(-1 1) translate(${-x} ${-y})` : "");
export const WALL_X = 0;
export const SUMMIT_Y = -3300;
export const ARCHER_LEDGE = { x0: 900, x1: 1500, y: -3450 };
export const ARCHERS = [{ id: "big", x: 960 }, { id: "a", x: 1220 }, { id: "b", x: 1440 }] as const;

// ---- the 30 arrows. Arrow i (1..30) embeds in the wall at hitF(i), at (0, arrowY(i)), shaft out to +x, length ARROW_LEN,
// angle ARROW_ANG above horizontal. Each flies for flightOf(i) frames before hitF (SLOW and VISIBLE: the viewer must be able
// to read the red word while it flies). #30 = the final FIRE arrow "NEVER" (a bit bigger, burning head).
export const N_ARROWS = 30;
export const FINAL = 30;
export const ARROW_LEN = 230;
export const ARROW_ANG = 0.3;
export const FLIGHT = 20;
export const flightOf = (i: number) => (i >= FINAL ? 14 : FLIGHT);
const OPEN_HITS = [8, 24, 38, 52]; // #1-#4: shot AT him while he is still on the ground; he dodges each
/** landing frame: #1-4 = opening dodges; #5-#29 every ~14.6 f from 70 to 420; #30 = DROP */
export const hitF = (i: number) => (i >= FINAL ? DROP : i <= 4 ? OPEN_HITS[i - 1] : Math.round(70 + ((i - 5) * 350) / 24));
const OPEN_Y = [-110, -270, -420, -560]; // where he WAS (shins / hip / chest / head) when he dodged
/** embed height: #1-4 around his body at the foot, #5..#29 an even ladder up to SUMMIT_Y+520, #30 at SUMMIT_Y+300 (near the lip) */
export const arrowY = (i: number) => (i >= FINAL ? SUMMIT_Y + 300 : i <= 4 ? OPEN_Y[i - 1] : -680 - ((i - 5) * 2100) / 24); // #29 = -2780 = SUMMIT_Y + 520
export const arrowsHit = (t: number) => { let n = 0; for (let i = 1; i <= N_ARROWS; i++) if (t >= hitF(i)) n++; return n; }; // counter "ARROWS n / 30"
const WORDS = ["NO", "REJECTED", "BROKE", "FAILED", "LOSER", "NOBODY", "TOO LATE", "QUIT", "LAUGHED AT", "NOT GOOD ENOUGH",
  "IGNORED", "WEAK", "ALONE", "DOUBT", "FIRED", "BURNED OUT", "IN DEBT", "MOCKED", "DENIED", "NO TALENT", "GIVE UP", "SLOW",
  "FORGOTTEN", "STUCK", "HATED", "DROPOUT", "UNLUCKY", "TOO OLD", "IMPOSSIBLE"];
export const arrowWord = (i: number) => (i >= FINAL ? "NEVER" : WORDS[i - 1]);
/** fire arrows mid-climb (the dirty trick) + the final one */
export const isFire = (i: number) => (i >= 14 && i <= 19) || i >= FINAL;
/** YOU hangs on arrow SNAP_I (landed 216); it SNAPS at SNAP_F; he drops ~1 rung and catches the one below */
export const SNAP_I = 15, SNAP_F = 240;
/** arrow #11 grazes YOU's shoulder just before embedding (red streak) */
export const GRAZE_I = 11, GRAZE_F = 155;

// ---- YOU (motion agent owns the exact path)
// 0-56 on the GROUND at the foot: f0 he is already springing up (arrow #1 in flight, released -12), #1 sticks where his shins were
// at 8; he lands, #2 (24) he ducks, #3 (38) he sidesteps / leans away, #4 (52) he jerks his head aside. 56-70 he looks at the
// stuck arrows, steps onto #1, grabs #3/#4: climb begins. 70-428 climbs the ladder (never grabs an arrow before it lands).
// 429-466 hangs on the top rungs #28/#29, the lip 520 above his hands and NO rung left: he looks up (stuck). 466-480 the final
// fire arrow flies at his head in slow-mo; he jerks aside at ~476; it embeds at 480 right beside his head. 481-484 grabs the
// shaft with both hands (inner part, away from the flame). 484-500 FULL 360 deg giant swing around the shaft. 500 lets go at the
// top of the swing, flies up over the lip with a flip, 508 lands on the summit next to the trophy. 512-524 picks up the gold
// SUCCESS trophy and lifts it overhead (524 = gold burst). Then stands holding it, calm, back to THEM.
export const YOU_TOP_F = 508;
export const TROPHY = { x: -230, y: SUMMIT_Y, h: 170 }; // gold cup on the summit, word "SUCCESS" on its body; glints faintly all film
export const TROPHY_LIFT = [512, 524];

// ---- beats (frames)
export const B = {
  dodge: [0, 56], loser: [10, 50], climbStart: 60, giveUp: [130, 172], graze: 155, torches: 190, fire: [200, 300],
  snap: 240, drop: [240, 256], regrab: 256, push: [300, 428], silence: [429, 480], stuck: [429, 446], lightFinal: [432, 448],
  drawFinal: [448, 466], release: 466, finalHit: 480, grab: 482, swing: [484, 500], flip: [500, 508], land: 508,
  trophy: [512, 524], burst: 524, reveal: [528, 588], theLuck: [536, 590], justLucky: [594, 634], caption: [636, 696],
  loop: [700, 720],
} as const;

export const ORANGE = "#ff8a2a", RED = "#ff3b30", GOLD = "#ffcf5a", WHITE = "#f6f1ea", GREY = "#a4a4ac", FIRE = "#ff9a1f";
export const SERIF = 'Georgia, "Times New Roman", serif';
export const SANS = '"Segoe UI", Arial, sans-serif';
export const sm = (a: number, b: number, t: number) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
