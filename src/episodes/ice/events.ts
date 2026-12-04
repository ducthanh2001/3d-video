// "Effort + Patience = Breakthrough" v5 (SCRIPT-effort-patience-ice.md). 810 frames = 27 s at 30 fps, 1080x1920.
// The ONLY time source: the picture (scene.tsx) and the audio builder (audio/make_audio_ice.py) read these frames.
// YOU's last tap breaks the wall on frame 608 = 20.28 s, the 808 drop of FUNK UNIVERSO (laid by the user in YouTube from 0:00).
export const ICE_FRAMES = 810;

export const Q = {
  // EFFORT: digs fast and deep, stops one thin layer short, quits
  effDig: [0, 146] as [number, number], effPeriod: 9, effDepth: 0.86,
  effStop: 150, effSay: [156, 204] as [number, number], // "Not working. Wrong spot."
  effThrow: 204, effLeave: [212, 252] as [number, number],
  // PATIENCE: rolls out a mat, lies down to wait for the melt
  matRoll: [6, 40] as [number, number], lieDown: [40, 64] as [number, number],
  patSay: [58, 110] as [number, number], // "It'll melt soon. No rush."
  patSay2: [270, 306] as [number, number], // "Any day now..." (frozen, shivering)
  // YOU: steady digging; a tired stop; digs on; the last tap
  youPeriod: 20,
  days: [12, 560] as [number, number], // DAY 1 -> 120 (EFFORT quits around day 30)
  tired: [330, 430] as [number, number], tiredSay: [342, 384] as [number, number], // "So tired..."
  oneMore: [392, 426] as [number, number], // "One more."
  digAgain: 432,
  pause: [578, 604] as [number, number], // stops, looks at the glowing last layer, slowly lifts the pick over his head
  raise: [590, 603] as [number, number],
  tap: 608, // the last blow, straight down from overhead: the wall opens
  celebrate: [628, 698] as [number, number], hopPeriod: 14, // jumps for joy in the sunlight
  walkOut: [700, 742] as [number, number], // walks to the edge of the cliff
  merge: [612, 640] as [number, number], // the two bars become one gold bar: BREAKTHROUGH
  pullBack: [610, 620] as [number, number], // camera pulls back to show the hole, YOU and the sun
  regret: [690, 772] as [number, number],
  regretE: [702, 750] as [number, number], // EFFORT: "Why didn't I keep going?"
  regretP: [722, 770] as [number, number], // PATIENCE: "Why didn't I even try?"
  line: 772, // "It was working the whole time."
  end: 810,
};
export const DAYS = 120;

/** YOU's dig depth 0..1 (1 = through) */
export const youDepth = (f: number) => {
  const seg = (a: number, b: number, d0: number, d1: number) => d0 + (d1 - d0) * Math.min(1, Math.max(0, (f - a) / (b - a)));
  if (f < Q.tired[0]) return seg(0, Q.tired[0], 0, 0.55);
  if (f < Q.digAgain) return 0.55;
  if (f < Q.pause[0]) return seg(Q.digAgain, Q.pause[0], 0.55, 0.965);
  return f < Q.tap ? 0.965 : 1;
};
/** EFFORT's dig depth */
export const effDepth = (f: number) => Q.effDepth * (1 - Math.pow(1 - Math.min(1, f / Q.effDig[1]), 1.6));
/** YOU's hit frames */
export const youHits = () => {
  const out: number[] = [];
  const add = (a: number, b: number) => { for (let f0 = a; f0 + Q.youPeriod * 0.62 < b; f0 += Q.youPeriod) out.push(Math.round(f0 + Q.youPeriod * 0.62)); };
  add(0, Q.tired[0]); add(Q.digAgain, Q.pause[0]);
  return out;
};
export const effHits = () => { const out: number[] = []; for (let f0 = 0; f0 + Q.effPeriod * 0.62 < Q.effDig[1]; f0 += Q.effPeriod) out.push(Math.round(f0 + Q.effPeriod * 0.62)); return out; };

/** sound cues (frame, name) for the audio builder */
export const sfxCues = (): [number, string][] => [
  ...effHits().map((h) => [h, "ice_hit_fast"] as [number, string]),
  ...youHits().map((h, i, a) => [h, i > a.length - 8 ? "ice_hit_big" : "ice_hit"] as [number, string]),
  [Q.matRoll[0], "mat"], [Q.patSay[0], "bubble"], [Q.patSay2[0], "shiver"],
  [Q.effSay[0], "bubble"], [Q.effThrow + 6, "pick_drop"],
  [Q.tired[0], "breath"], [Q.tiredSay[0], "bubble"], [Q.oneMore[0], "bubble"],
  [Q.pause[0], "silence"], [Q.pause[0] + 10, "creak"], [Q.raise[0], "lift"], [Q.tap - 4, "whoosh"], [Q.tap, "tap"], [Q.tap + 2, "burst"],
  ...Array.from({ length: Math.round((Q.celebrate[1] - Q.celebrate[0]) / Q.hopPeriod) }, (_, k) => [Q.celebrate[0] + (k + 1) * Q.hopPeriod, "hop"] as [number, string]), [Q.merge[0] + 6, "chime"],
  [Q.regretE[0], "bubble"], [Q.regretP[0], "bubble"], [Q.line, "chime_soft"],
];
