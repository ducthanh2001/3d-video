"""SFX for "WHO CROSSES THE GAP?" (src/episodes/gap, 1200 frames = 40 s).
usage: .venv/Scripts/python.exe audio/make_audio_gap.py -> audio/gap/sfx_only.wav
FUNK UNIVERSO is laid by the user from 0:00: its 808 drop (20.28 s) = film frame 608 = the DAY 300 storm."""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: laugh, pop, strum, engine, splash, applause, roar, boom, crack, thud, clunk, chunk, whoosh, hiss, swell, chime, note...
OUT = HERE / "gap"
OUT.mkdir(exist_ok=True)
LEN = 1200
N = int(round(SR * LEN / FPS))

sfx = np.zeros((N, 2))
CUES = [(hiss(14.0, 0.06), 0, 0.0), (laugh(0.6, 1.7), 0, -0.3)]
# DAY 1-30: MOTIVATION's frantic hammer, DISCIPLINE's single plank + test taps, hammock creaks, TALENT's hops
CUES += [(chunk(0.25), f, 0.2) for f in range(0, 146, 5)] + [(thud(0.25), f, 0.2) for f in range(0, 141, 10)] + [(pop(0.3), 150, 0.2)]
CUES += [(thud(0.4), f, -0.2) for f in (20, 300, 470)] + [(clunk(0.35), f, -0.2) for f in (30, 40, 310, 320, 480, 490)]
CUES += [(scrape(0.2, 0.6), f, 0.2) for f in (250, 300, 350, 400)] + [(thud(0.15), f, -0.4) for f in (272, 304, 336, 368, 400)]
# time-lapses (rolling day counter, light sweeps, plank pops)
LAPSES = [(228, 250, 252, (228, 236, 244), (239,)), (404, 422, 424, (404, 411, 417), (409, 413, 418)),
          (588, 604, None, (588, 594, 600), (590, 592, 593, 594, 595, 596, 597, 598, 599, 600, 601, 602)), (810, 826, 834, (810, 818, 826), (814, 817, 820, 823))]
for a, b, land, sweeps, pops in LAPSES:
    CUES += [(whoosh(0.35, 0.5, 1500), a, 0.0)] + [(pop(0.07), f, 0.3) for f in range(a, b, 2)] + [(whoosh(0.25, 0.25, 900), f, 0.0) for f in sweeps]
    CUES += [(clunk(0.3), f, -0.2) for f in pops] + ([(thud(0.5), land, 0.0)] if land else [])
CUES += [(chunk(0.15), f, -0.2) for f in range(589, 604, 3)] + [(thud(0.12), f, -0.2) for f in (827, 830, 833)]
# DAY 100 rain: MOTIVATION's 5 panic planks, TALENT's leap, the fall into the shaft, the stakes, OUT
CUES += [(hiss(6.0, 0.15), 420, 0.0)] + [(chunk(0.3), f, 0.2) for f in range(432, 461, 4)] + [(thud(0.25), f, 0.2) for f in (430, 437, 444, 451, 458)] + [(clunk(0.3), 466, 0.2)]
CUES += [(thud(0.15), f, -0.4) for f in (448, 456, 464, 472, 477, 482, 487)] + [(whoosh(0.5, 0.6), 490, -0.4), (thud(0.6), 516, -0.4), (scrape(0.2, 0.4), 516, -0.4)]
CUES += [(whoosh(1.3, 0.6, 600), 522, 0.0), (whoosh(1.2, 0.4, 400), 526, 0.0), (crack(0.8), 560, 0.0), (thud(1.0), 560, 0.0), (note(110, 0.4, 0.6), 561, 0.0), (whoosh(0.7, 0.4, 900), 576, 0.0), (pop(0.5), 594, 0.0)]
# DAY 300 storm on the drop: 5 big strikes (703 hits DISCIPLINE's bridge), MOTIVATION's snap, the one-hand hang
CUES += [(hiss(6.0, 0.5), 608, 0.0)] + [(x, f, 0.0) for f in (608, 627, 665, 703, 741) for x in (crack(1.0), boom(0.9, 1.6))] + [(boom(0.5, 2.0), f + 20, 0.0) for f in (608, 627, 665, 703, 741)]
CUES += [(boom(0.25, 2.0), f, 0.0) for f in (446, 500, 566, 785)]
CUES += [(scrape(0.3, 0.4), f, 0.2) for f in (622, 632, 642)] + [(thud(0.2), f, 0.2) for f in (634, 640, 646)] + [(crack(1.0), 652, 0.2), (thud(0.9), 652, 0.2)] + [(clunk(0.3), f, 0.2) for f in range(656, 681, 6)] + [(slap(0.5), 660, 0.2)]
CUES += [(thud(0.15), f, -0.2) for f in (690, 697)] + [(crack(0.9), 704, -0.2)] + [(clunk(0.3), f, -0.2) for f in (705, 709, 714)] + [(thud(0.5), 706, -0.2), (slap(0.7), 711, -0.2)]
CUES += [(scrape(0.15, 0.4), f, -0.2) for f in (716, 730, 740)] + [(scrape(0.3, 0.6), 724, -0.2), (slap(0.6), 747, -0.2), (scrape(0.5, 0.5), 752, -0.2), (thud(0.4), 800, -0.2), (clunk(0.3), 802, -0.2)]
# DAY 365: the walk, the slip, the catch, the click, the gold
CUES += [(thud(0.12), round(842 + 8.5 * k), 0.0) for k in range(12)] + [(scrape(0.3, 0.4), 952, 0.0), (whoosh(0.4, 0.5), 966, 0.0), (thud(0.6), 972, 0.0), (slap(0.9), 980, 0.0)]
CUES += [(scrape(0.35, 0.5), 990, 0.0), (thud(0.3), 1004, 0.0), (clunk(0.9), 1008, 0.0), (boom(0.8, 1.2), 1008, 0.0), (swell(2.4, 0.6), 1010, 0.0), (chime(0.6, 1568), 1010, 0.0)]
CUES += [(thud(0.2), f, 0.0) for f in (1022, 1027, 1032)] + [(whoosh(0.3, 0.5), 1040, 0.0), (chime(0.7, 2093), 1044, 0.0), (applause(1.0, 0.25, 30), 1044, 0.0), (laugh(0.25, 1.0), 1048, -0.2)]
CUES += [(whoosh(1.6, 0.6, 700), 1080, 0.0), (boom(0.6, 1.4), 1140, 0.0), (chime(0.5, 1047), 1140, 0.0)]
CUES += [(hiss(0.35, 0.08), f, 0.2) for f in list(range(236, 250, 12)) + list(range(306, 424, 12))]  # snoring puffs
CUES += [(pop(0.25), f, 0.0) for f in (0, 52, 96, 140, 188, 252, 304, 356, 428, 524, 762, 1048)]  # speech-bubble pops
for sig, f, pan in CUES: put(sfx, sig, fs(f), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
