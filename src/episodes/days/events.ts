// "Don't count the days. Make the days count." timing (frames at 30 fps), SCRIPT-make-the-days-count.md.
// 94.685 BPM -> 1 beat = 19.0104 frames; every cue is round(k x 19.0104). Read by audio/make_audio_days.py.
export const BPM = 94.685;
// vignette starts (S1..S7) and the film length; the last frame cuts back to frame 0 (loop)
export const Q = { S1: 0, S2: 152, S3: 304, S4: 437, S5: 589, S6: 722, S7: 855, LEN: 1008 };
// line 2 of each quote = the frame the object changes (beat 4 of each vignette)
export const F = { F1: 76, F2: 228, F3: 380, F4: 513, F5: 665, F6: 798, F7: 932 };
// absolute cue frames for the sound
export const C = {
  SCRAPE0: 0, MARK17: 11, MARK18: 30, MARK19: 49, STOP: 70, SPOON_IN: 84, PRY1: 95, PRY2: 114, STONE: 133,
  CLIMB: 228, GRIP: 247, PULL: 266,
  TRIP1: 323, TRIP2: 361, DROP: 380,
  BITE: 456, DING: 513, COOKIE2: 518,
  TURN: 665, POPUP: 684, RIDE: 703,
  THUNDER: 798, RAIN: 798, BALE8: 798,
  MARK_OLD1: 874, MARK_OLD2: 893, MARK_OLD3: 912, PULLBACK: 932, SCRAPE7: 989,
};
