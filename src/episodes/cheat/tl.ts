// Timeline + world layout for "THEY CHEATED. HE KEPT CLIMBING." (SCRIPT-they-cheated.md, approved with the user's hook +
// loop changes). ONE continuous scene on a vertical granite cliff, 840 frames = 28 s, 30 fps. FUNK UNIVERSO from song 0:00:
// bass build 240-525, near-silence 549-600, DROP = frame 600 (YOU explodes over the lip). Everything is a pure function of t.
//
// WORLD (metres): x = right along the wall, y = UP (altitude: 0 = the start ledge, 70 = the summit edge, -300 = the valley
// floor), z = depth (the wall face is z = 0, the camera side is negative z, the summit plateau runs back to z > 0).
import { V, clamp, ease, lerp } from "../../kit/core";
export { mix, capsW } from "../youcan/tl";

export const FRAMES = 840;
export const DROP = 600;
export const SIL = [549, 600] as const;
export const B = 19.01; // one beat of the bed (frames), anchored on the drop
export const beatPulse = (t: number, k = 3.5) => { const u = (((t - DROP) % B) + B) % B; return Math.exp(-u / k); };

export const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
export const keyed = (t: number, keys: [number, number][], e: (u: number) => number = ease.inOut) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return lerp(va, vb, e((t - a) / (b - a))); }
  return keys[keys.length - 1][1];
};
export const lin = (t: number, keys: [number, number][]) => keyed(t, keys, (u) => clamp(u));
export const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)));
/** damped wobble after an impact at `at` (starts 0, first swing +1) */
export const jolt = (t: number, at: number, per = 6, dec = 5) => (t < at ? 0 : Math.sin(((t - at) / per) * Math.PI * 2) * Math.exp(-(t - at) / dec));
export const G = 9.81 / 900; // gravity, metres per frame^2

// ---------------------------------------------------------------- colour = meaning only
export const RED = "#ff3b30"; // injury, danger, negative words
export const GOLD = "#ffcf5a"; // the trophy, payback, positive words
export const WHITE = "#f4f1ec";
export const INK = "#0b0b0d";
export const HERO = "#f4f3ee"; // YOU: the white neon figure
export const GREYF = "#9a9aa1"; // the cheaters, the referee, the friends
export const MUD = "#4a3626";
export const SANS = '"Segoe UI", Arial, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';

// ---------------------------------------------------------------- the beats (frames)
export const T = {
  stomp: 4, // the boot lands on his fingers
  tiltA: 12, tiltB: 26, // POV flips down past his legs to the abyss
  pullA: 26, pullB: 38, // the camera pulls out to the medium
  lifeIn: 27, whistle1: 31, thumb: 34,
  slip: 41, // the stomped hand lets go (pain shake), he swings on one arm
  haul: 46, // the winches start: MONEY + CONNECTIONS rise
  whistle2: 68, // LIFE whistles + points at YOU
  regrab: 74, mantle: 86, // grabs the lip again, mantles onto the ledge
  climb1: 100, // climbing with his own safety rope
  lean: 122, // he sits back on the rope
  knife: 126, cut: 133, // CONNECTIONS cuts it
  fallEnd: 155, // catches the ledge 3 m lower
  bag: 186, // MONEY heaves a money bag onto the loose rocks
  rock1: 198, rock2: 211, rock3: 224,
  lapse: 240, lapseEnd: 330,
  lapseHit1: 262, lapseHit2: 290,
  kickWind: 350, kick: 360, oneFinger: 366,
  orbit: 420, trophyUp: 436, selfie: 474, whistle3: 492,
  look: 566, // in the silence he looks down at the 300 days below him
  leap: 600,
  snap: 611, // the winch cable snaps (story time)
  cornice: 618, // the cornice under TALENT cracks (story time) and breaks at 630
  sunTop: 700, handOver: 726,
  cheated: 760, setDown: 790, spit: 804, grip: 812, whip: 812, loop: 820,
};

// ---------------------------------------------------------------- slow motion for the payback (story time)
/** the speed of story time: 1 until the leap, eases down to 0.32 for the payback, back to 1 for the sunset */
const SPEED: [number, number][] = [[0, 1], [604, 1], [612, 0.45], [670, 0.45], [684, 1], [1000, 1]];
const speedAt = (t: number) => keyed(t, SPEED);
/** story time tau(t): actions in 600-700 are written in tau; outside the window tau = t + offset */
const TAU_TABLE: number[] = (() => { const a: number[] = [0]; let s = 0; for (let f = 1; f <= 900; f++) { s += (speedAt(f - 0.5)); a.push(s); } return a; })();
export const tau = (t: number) => { if (t <= 604) return t; const i = Math.min(899, Math.floor(t)), u = t - i; return lerp(TAU_TABLE[i], TAU_TABLE[i + 1], u); };

// ---------------------------------------------------------------- the world layout
export const SUMMIT = 70;
export const FLOOR = -300;
/** the start ledge: a narrow shelf YOU hangs from at frame 0; TALENT stands on it */
export const START = { x0: -4.9, x1: -1.7, y: 0, d: 0.42 };
/** YOU's route: x as a function of altitude */
export const routeX = (y: number) => lerp(-2.6, -0.62, clamp(y / 68)) + 0.22 * Math.sin(y * 0.21) * (1 - sm(60, 68, y));
/** the winch lines hang from booms that hold them 1.7 m off the wall */
export const ROPE = { con: -3.45, mon: -4.45, z: -1.7 };
/** the mud ledge 6 m under the summit (left of YOU's line): the cheaters land in its pool */
export const MUDL = { x0: -6.4, x1: -2.75, y: 64, d: 1.55, pool: [-5.9, -2.95] as V };
/** TALENT's cornice: a jutting slab at the summit edge he stands on; he kicks rocks from under it */
export const CORNICE = { x0: -1.7, x1: -0.25, d: 0.75 };
/** the last big handhold under the cornice that TALENT kicks away, and the crack YOU keeps one finger in */
export const LASTHOLD: V = [-0.78, 69.32];
export const CRIMP: V = [-0.5, 68.62];
export const TROPHY0 = { x: -2.1, z: 1.1 };
export const FLAG = { x: 0.9, z: 1.2 };
/** the second, taller cliff behind the summit (the loop) */
export const WALL2_Z = 1.65;

// ---------------------------------------------------------------- the days and the altitude
/** DAY counter of the time-lapse: 1 -> 300, accelerating */
export const dayAt = (t: number) => Math.round(lin(t, [[T.lapse, 1], [T.lapse + 20, 6], [T.lapse + 50, 70], [T.lapseEnd - 6, 300]]));
/** night amount during the time-lapse (day / night sweeps, 5 cycles) */
export const nightAt = (t: number) => {
  if (t < T.lapse || t > T.lapseEnd) return 0;
  const u = (t - T.lapse) / (T.lapseEnd - T.lapse), env = sm(0, 0.08, u) * (1 - sm(0.9, 1, u));
  return env * (0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 5 - Math.PI / 2));
};

// ---------------------------------------------------------------- the light (one grade drives sky, rock and figures)
/** gold = 1 in the payback sunset; dusk = the frame-0 look (also the loop end) */
export const goldAt = (t: number) => keyed(t, [[0, 0], [598, 0], [606, 1], [770, 1], [812, 0.06], [818, 0], [900, 0]]);
export const stormAt = (t: number) => keyed(t, [[0, 0.15], [300, 0.2], [340, 0.6], [560, 0.85], [600, 0.85], [606, 0], [900, 0]]);
