// "What hits you now will carry you later." v9 (SCRIPT-what-hits-you.md, top section). 900 frames = 30 s at 30 fps, 1080x1920.
// Minimal 2D on pure black: red = what hits you (labelled), gold = the star. The ONLY time source for the picture and the audio.
// FUNK UNIVERSO is laid by the user from 0:00: its 808 drop (20.28 s) = frame 608 = the giant red rock launches YOU to the star.
export const CARRY_FRAMES = 900;

export const Q = {
  title: [0, 52] as [number, number], // "WHAT HITS YOU NOW" big at the top
  // ---- 1 · the red ball REJECTION (0-210), two rows: FIGHTS IT on top, YOU below
  s1: 0,
  ballHit: 26, // the ball reaches both figures
  youJump: [16, 32] as [number, number], // YOU crouches and leaps onto the ball
  ballStop: 150, // the ball rolls to a stop under the star
  star1: [154, 166] as [number, number], // YOU reaches up and touches the star
  // ---- 2 · the red wall FAILURE (210-420)
  s2: 210,
  tip: 228, // the wall starts to tip
  step: [232, 246] as [number, number], // YOU steps back behind the base
  contact: 252, // the wall reaches FIGHTS IT's raised hands
  lands: 272, // the wall lands across the gap: a bridge
  climb: [288, 302] as [number, number], walk2: [302, 356] as [number, number],
  star2: [358, 370] as [number, number],
  // ---- 3 · the plank and the red rocks (420-900)
  s3: 420,
  rocks: [452, 480, 515, 556] as number[], // BILLS, DOUBT, REJECTION, FAILURE land on the far end
  giantFall: [590, 608] as [number, number], silence: [592, 606] as [number, number],
  launch: 608, // the drop
  grab: 656, // YOU reaches the star
  hold: [656, 700] as [number, number],
  reveal: [700, 780] as [number, number], // zoom out: the long way up, the plank and the red rocks far below
  final: 790, // "WHAT HITS YOU NOW / WILL CARRY YOU LATER."
  end: 900,
};
export const ROCK_WORDS = ["BILLS", "DOUBT", "REJECTION", "FAILURE"]; // the last two call back to the ball and the wall
/** how high each rock throws YOU (metres; 67 px per metre) */
export const ROCK_HEIGHT_M = [1, 3, 6, 9];

/** sound cues (frame, name) for the audio builder */
export const sfxCues = (): [number, string][] => [
  [0, "roll"], [Q.ballHit, "thud_big"], [Q.youJump[0] + 4, "whoosh"], [Q.ballHit + 4, "land"], [Q.ballStop - 10, "slow"], [Q.star1[0] + 4, "chime"],
  [Q.tip, "creak"], [Q.step[0], "step"], [Q.contact, "thud"], [Q.lands, "slam"], [Q.climb[0], "step"], [Q.star2[0] + 4, "chime"],
  ...Q.rocks.flatMap((r) => [[r - 16, "fall"], [r, "slam"], [r + 2, "whoosh_up"]] as [number, string][]),
  [Q.giantFall[0], "fall_big"], [Q.silence[0], "silence"], [Q.launch, "slam_big"], [Q.launch + 1, "rise"], [Q.grab, "chime_big"], [Q.reveal[0], "swell"], [Q.final, "chime_soft"],
];
