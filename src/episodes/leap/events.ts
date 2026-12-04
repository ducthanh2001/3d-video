// "Take the leap. Keep walking." (SCRIPT-keep-walking-leap.md v9). 843 frames = 28.1 s at 30 fps, 1080x1920.
// The ONLY time source: the picture (scene.tsx) and the audio builder (audio/make_audio_leap.py) read these frames.
// FUNK UNIVERSO (94.685 BPM, a beat every 19.011 frames) is laid by the user from 0:01.9 of the song (3 beats in), so its
// 808 drop (20.28 s in the song) lands on frame 551 = YOU bursting out of the fog, and the beat grid still sits on frame 0.
export const LEAP_FRAMES = 843;
export const BEAT = 19.011;
export const SONG_OFFSET_S = 1.901;

export const Q = {
  // ---- scene 1: the cliff edge (0-180)
  takeoff: 19, land: 38, // beat 1: he leaves the edge; beat 2: both feet on a pillar nobody could see
  stopSay: [3, 36] as [number, number], // WAITS: "STOP. There's no path."
  keepWalking: 38, // "KEEP WALKING." joins "TAKE THE LEAP."
  hops: [76, 105, 133], // three stones, three days; the third landing is a near miss on the lip
  teeter: [133, 158] as [number, number], // arms windmill, pebbles fall, he steadies
  reveal: [146, 176] as [number, number], // camera pulls far back: thin pillars over a canyon he cannot see
  waitsSit: [140, 172] as [number, number],
  fog1: [168, 192] as [number, number], // fog swallows the frame; the cut to the camp sits at 180
  // ---- scene 2: the camp of the people waiting for the fog to clear (180-387), 1 YEAR IN
  camp: 180, campHop: 194, enter: [198, 216] as [number, number],
  say1: [214, 238] as [number, number], // "When I'm ready."   (one big bubble at a time)
  say2: [238, 262] as [number, number], // "When I'm sure."
  say3: [262, 288] as [number, number], // old man: "When it clears."
  point: [288, 298] as [number, number], // YOU points at the wall behind them
  tilt: [290, 306] as [number, number], tiltBack: [312, 324] as [number, number], // the wall of tally marks, then back to the old man
  forty: [322, 372] as [number, number], // "40 years."
  seatLook: [362, 372] as [number, number], leave: 372, fog2: [376, 398] as [number, number],
  // ---- scene 3: the storm (387-551), 2 YEARS IN
  storm: 387, j2: [390, 399] as [number, number], j3: 409,
  slip: 418, // his feet miss, his fingers catch the lip
  loseGrip: [435, 449] as [number, number], // one hand slips off, grabs again
  climb: [459, 489] as [number, number], toEdge: [491, 507] as [number, number],
  probe: [507, 521] as [number, number], // a foot out over the fog: no next stone
  think: [509, 545] as [number, number], // "Same as day one."
  back: [521, 533] as [number, number], dash: [533, 546] as [number, number], leap2: 546,
  flashes: [389, 413, 504],
  burst: 551, // the drop: through the wall of fog into the sunrise
  // ---- scene 4: the far side (551-679)
  touch: 567, rise: [585, 601] as [number, number], pull: [597, 635] as [number, number], // the pull-back: the pillars light up one by one, back to the cliff
  turn: 631, shout: [641, 677] as [number, number], // "It's here. Take the leap!"
  fog3: [669, 689] as [number, number],
  // ---- epilogue: back at the cliff (679-843)
  cliff2: 679, echo: [685, 717] as [number, number],
  foot: [693, 707] as [number, number], footBack: [707, 725] as [number, number], sit: [725, 738] as [number, number],
  waitsSay: [740, 843] as [number, number], // "When it clears."
  lapse: [740, 801] as [number, number], // one unbroken time-lapse: 2 -> 40 YEARS
  card: 803, end: 843,
};

/** DAY counter of scene 1: 1 on the landing, +1 per stone, then it spins to 365 inside the fog */
export const dayAt = (f: number) => {
  if (f < Q.land) return 0;
  const n = 1 + Q.hops.filter((h) => f >= h).length;
  if (f < Q.fog1[0]) return n;
  return Math.round(n + (365 - n) * Math.min(1, (f - Q.fog1[0]) / (Q.camp - Q.fog1[0])) ** 2);
};
/** years of the epilogue time-lapse */
export const yearsAt = (f: number) => {
  const t = Math.min(1, Math.max(0, (f - Q.lapse[0]) / (Q.lapse[1] - Q.lapse[0])));
  return Math.round(2 + 38 * t * t * (3 - 2 * t));
};

/** sound cues (frame, name) for the audio builder */
export const sfxCues = (): [number, string][] => [
  [0, "run"], [6, "run"], [12, "run"], [Q.stopSay[0], "bubble"], [Q.takeoff, "whoosh"], [Q.land, "stone"], [Q.land + 1, "grunt"],
  ...Q.hops.map((h) => [h, "stone_soft"] as [number, string]), [Q.teeter[0] + 2, "pebbles"], [Q.teeter[0] + 3, "gasp"],
  [Q.reveal[0], "swell_low"], [Q.fog1[0], "wind_up"],
  [Q.camp, "fire"], [Q.say1[0], "bubble"], [Q.say2[0], "bubble"], [Q.say3[0], "bubble"], [Q.tilt[0], "scrape"], [Q.forty[0], "bubble_low"],
  [Q.fog2[0], "wind_up"],
  ...Q.flashes.map((h) => [h + 3, "thunder"] as [number, string]), [Q.storm, "rain"],
  [Q.j2[0], "whoosh"], [Q.j2[1], "stone"], [Q.j3, "whoosh"], [Q.slip, "slip"], [Q.slip + 2, "grunt"],
  [Q.loseGrip[0], "pebbles"], [Q.loseGrip[1], "stone_soft"], [Q.climb[0], "grunt"], [Q.climb[1], "breath"],
  [Q.probe[0] + 4, "pebbles"], [Q.think[0], "bubble"], [Q.back[1] - 2, "silence"], [Q.dash[0], "run"], [Q.dash[0] + 6, "run"], [Q.leap2, "whoosh"],
  [Q.burst, "burst"], [Q.touch, "land_grass"], [Q.rise[0], "chime"], [Q.pull[0] + 4, "chain"], [Q.shout[0], "shout"], [Q.fog3[0], "wind_up"],
  [Q.echo[0], "echo"], [Q.foot[0] + 6, "pebbles"], [Q.sit[1], "sit"], [Q.waitsSay[0], "bubble"], [Q.lapse[0], "lapse"], [Q.card, "chime_soft"],
];
