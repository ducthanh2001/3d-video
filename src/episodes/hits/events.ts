// "What hits you now will carry you later." (SCRIPT-what-hits-you.md v3.2). 900 frames = 30 s at 30 fps, 1080x1920.
// The ONLY time source: the 3D sets (sets/*.tsx), the 2D figures (figures.tsx), the words (words.tsx) and the audio builder read these frames.
// FUNK UNIVERSO is laid by the user from 0:00 of the song: its 808 drop (20.28 s) = frame 608 = YOU stands up on the biggest wave.
export const HITS_FRAMES = 896; // 29.87 s: two phone parts of 14.93 s (cut at frame 448)
export const BEAT = 19.011;

export const SCENES = { sea1: [0, 180], village: [180, 360], cliff: [360, 510], sea2: [510, 900] } as const;

export const Q = {
  // ---- 1 · the wave (0-180): FIGHTS IT stands up into it, YOU dives under it
  boast: [6, 40] as [number, number], // FIGHTS IT: "Watch this."
  standUp: [24, 40] as [number, number], // FIGHTS IT pops up on his board, chest out, facing the wave
  duck: [56, 70] as [number, number], // YOU pushes the nose down and dives
  crash: 74, // the lip hits the water
  dive: [76, 98] as [number, number], // the camera goes under the surface
  under: [98, 150] as [number, number], // calm blue under the chaos; FIGHTS IT tumbles in the foam above
  through: 112, // "GO THROUGH IT."
  surface: [150, 162] as [number, number], // YOU pops up behind the wave and paddles on
  // ---- 2 · the storm (180-360): BUILDS WALLS boards up, YOU raises a windmill
  walls: 190, // "SOME BUILD WALLS."
  boards: [196, 262] as [number, number], // he nails boards over the windows, stacks sandbags
  shut: [232, 268] as [number, number], // "Shut it out."
  hoist: [214, 280] as [number, number], // YOU hauls the rotor up the mast on a rope
  release: 286, // pulls the pin
  spin: [290, 330] as [number, number], // a gust: the blades start, speed up
  flicker: [300, 314] as [number, number], bulbOn: 314,
  windmills: 318, // "SOME BUILD WINDMILLS."
  crane: [316, 352] as [number, number], // the camera flies up: the whole village dark, one house lit
  lightning: [206, 251, 296, 341],
  // ---- 3 · the crack (360-510): WALKS AWAY slides off the smooth wall, YOU climbs the crack
  broken: 364, // "IT LOOKS BROKEN."
  slide1: [370, 386] as [number, number], slide2: [390, 404] as [number, number],
  brokenSay: [406, 438] as [number, number], // WALKS AWAY: "It's broken."
  leave: 432,
  climb: [400, 510] as [number, number], // YOU hand-jams up the crack
  pull: [452, 490] as [number, number], // fast pull-back: the crack is the only line to the top
  wayUp: 468, // "IT'S THE WAY UP."
  // ---- 4 · the ride (510-900): the waves he went under, the biggest one, the tube, the beach
  montage: [513, 532, 551, 570], // BILLS, REJECTED, ALONE, FAILED: one under-dive each, on the beat
  rise: [589, 606] as [number, number], // the biggest wave rises behind him with all four words; he turns and paddles
  silence: [592, 606] as [number, number],
  pop: 608, // the drop: he stands up and drops in
  tube: [618, 690] as [number, number], // inside the barrel, sunlight through the lip
  exit: 690,
  shore: [700, 760] as [number, number], // rides in to the beach
  witness: [744, 800] as [number, number], // beach people turn; FIGHTS IT soaked with a broken board
  carry: 796, // "WILL CARRY YOU LATER."
  lookBack: [820, 900] as [number, number], // board in the sand, he looks out: a new wall of water rises (= frame 0)
  end: 900,
};

/** the wave labels of the ride scene, in order */
export const WAVE_WORDS = ["BILLS", "REJECTED", "ALONE", "FAILED"];

/** sound cues (frame, name) for the audio builder (audio/make_audio_hits.py); the beds are laid there from SCENES */
export const sfxCues = (): [number, string][] => [
  [0, "wave_build"], [Q.boast[0], "bubble"], [Q.standUp[0] + 4, "splash_s"], [Q.duck[0] + 4, "splash_s"], [Q.crash, "crash"],
  [Q.dive[0] + 2, "plunge"], [Q.under[0] + 2, "bubbles"], [Q.through, "chime_soft"], [Q.surface[0] + 2, "surface"],
  [Q.walls, "bubble_low"], ...Array.from({ length: 6 }, (_, i) => [Q.boards[0] + 4 + i * 11, "hammer"] as [number, string]),
  [Q.shut[0], "bubble"], ...Array.from({ length: 4 }, (_, i) => [Q.hoist[0] + 6 + i * 16, "creak"] as [number, string]),
  [Q.release, "clunk"], [Q.spin[0], "whoosh_rise"], [Q.flicker[0], "buzz"], [Q.bulbOn, "chime"], [Q.windmills, "chime_soft"], [Q.crane[0], "swell"],
  ...Q.lightning.map((h) => [h + 3, "thunder"] as [number, string]),
  [Q.broken, "bubble_low"], [Q.slide1[0] + 4, "scrape"], [Q.slide2[0] + 4, "scrape"], [Q.brokenSay[0], "bubble"],
  ...Array.from({ length: 5 }, (_, i) => [Q.climb[0] + 8 + i * 22, "stone_tap"] as [number, string]), [Q.pull[0], "swell"], [Q.wayUp, "chime_soft"],
  ...Q.montage.flatMap((h) => [[h - 2, "crash"], [h + 2, "plunge"]] as [number, string][]),
  [Q.rise[0], "wave_build"], [Q.silence[0], "silence"], [Q.pop, "burst"], [Q.tube[0], "roar"], [Q.exit, "whoosh"],
  [Q.shore[1] - 6, "splash_s"], [Q.witness[0], "gasp"], [Q.carry, "chime"], [Q.lookBack[0] + 20, "wave_build"],
];
