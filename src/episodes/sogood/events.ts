// "Be so good they can't ignore you." timing (frames at 30 fps, SCRIPT-be-so-good.md). Read by audio/make_audio_sogood.py.
// Every vignette is 7 beats (vignette 1: 8); its flip (line 2 + the object change) sits on its 4th beat = local frame 76.
export const BPM = 94.685;
export const BEAT = 19.01;
export const FLIP = 76;
// vignette starts
export const Q = { S1: 0, S2: 152, S3: 285, S4: 418, S5: 551, S6: 684, S7: 817, LEN: 951 };
// absolute cue frames for the sound
export const C = {
  FLICK: 76, SHUTTER: 84, BUMP: 228, CRACK: 361, CHOP1: 304, CHOP2: 323, CHOP3: 342,
  SLAM: 478, DOOR: 494, DOCK: 627, LAMP: 760, SLAP: 770, PUSH: 880, THROUGH: 893,
};
