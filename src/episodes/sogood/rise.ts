// "Be so good" RISE cut: the same seven vignettes re-ordered as an emotional climb and re-timed per scene.
// Read by audio/make_audio_sogood_rise.py (keep one segment per line: { id, start, len, map }).
// map = [out frame inside the segment, the scene's own frame] keys, piecewise linear: fast before the flip,
// slow motion on it. Every flip and every cut lands on a beat of FUNK UNIVERSO started at 0:03.45 (drop = frame 505).
export const BPM = 94.685;
export const RISE = [
  { id: "truck", start: 0, len: 106, map: [[0, 0], [49, 76], [63, 84], [106, 132]] },
  { id: "mosquito", start: 106, len: 114, map: [[0, 0], [57, 76], [65, 82], [114, 132]] },
  { id: "chop", start: 220, len: 95, map: [[0, 0], [38, 76], [46, 80], [95, 132]] },
  { id: "river", start: 315, len: 114, map: [[0, 0], [57, 76], [67, 81], [114, 132]] },
  { id: "garage", start: 429, len: 152, map: [[0, 0], [76, 76], [96, 86], [152, 132]] },
  { id: "sofa", start: 581, len: 114, map: [[0, 0], [44, 63], [57, 76], [114, 134]] },
  { id: "juggle", start: 695, len: 171, map: [[0, 0], [76, 76], [104, 90], [171, 152]] },
];
export const RISE_LEN = 866;
/** the scene's own frame at out frame o of a segment (linear past the last key) */
export const mapT = (map: number[][], o: number) => {
  for (let i = 1; i < map.length; i++) if (o <= map[i][0]) { const [a, b] = [map[i - 1], map[i]]; return a[1] + ((o - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); }
  const l = map[map.length - 1]; return l[1] + (o - l[0]);
};
