// "Be so good" v3 (5 vignettes, one rule: grey people ignore or doubt YOU, on the flip they have to look). Read by
// audio/make_audio_sogood_v3.py (keep one segment per line: { id, start, len, map }). map = [out frame inside the segment,
// the scene's own frame] keys, piecewise linear. FUNK UNIVERSO from 0:00: every cut and flip is on a beat (19.01 frames),
// the 808 drop (song 20.28 s) = frame 608 = the arena lights.
export const RISE3 = [
  { id: "juggle", start: 0, len: 171, map: [[0, 0], [171, 171]] },
  { id: "truck", start: 171, len: 152, map: [[0, 0], [57, 76], [71, 84], [152, 150]] },
  { id: "chop", start: 323, len: 152, map: [[0, 0], [57, 76], [67, 80], [152, 150]] },
  { id: "sofa", start: 475, len: 76, map: [[0, 0], [30, 63], [42, 76], [76, 118]] },
  { id: "court", start: 551, len: 200, map: [[0, -16], [57, 40], [63, 46], [93, 66], [200, 173]] },
];
export const RISE3_LEN = 751;
