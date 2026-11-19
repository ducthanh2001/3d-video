// "Your idea won't wait." v2 timing (frames at 30 fps). Read by audio/make_audio_idea.py.
export const BPM = 94.685;
// scene starts (S5 has three shots: A+B walk/napkin, C in the line from 875, D paying from 920)
export const Q = { S1: 0, S2: 225, S3: 390, S4: 570, S5: 750, C5: 875, D5: 920, END: 985, LEN: 1035 };
// absolute cue frames for the sound
export const C = {
  WRITE0: 6, WRITE1: 34, PULL: 36, BUB: 54, FLY: 80, P1: 106, P2: 116, P3: 126, P4: 136, SALE: 178, QUEUE: 184,
  CHISEL0: 243, DRIP: 300, SWAN: 365,
  PADDLE1: 390, WAVE0: 398, CRASH: 526, FLAT: 536,
  PUSHIN: 596, FLICK: 616, D0: 626, D1: 630, D2: 635, D3: 642, D4: 650, D5: 660, D6: 672, D7: 687,
  STOP: 796, MATCH: 808, LIFT: 832, PAY: 936, CUP: 946, POP: 954, FINAL: 985,
};
