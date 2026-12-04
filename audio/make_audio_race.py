"""SFX for "WHO REACHES THE TOP?" (src/episodes/race, 810 frames = 27 s).
usage: .venv/Scripts/python.exe audio/make_audio_race.py -> audio/race/sfx_only.wav
FUNK UNIVERSO is laid by the user from 0:00: its 808 drop (20.28 s) ; the drop rise starts 20.04 s = film frame 601 = the boulder bursts into the gold core."""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: laugh, pop, strum, engine, splash, applause, roar, boom, crack, thud, clunk, chunk, whoosh, hiss, swell, chime, note...
OUT = HERE / "race"
OUT.mkdir(exist_ok=True)
LEN = 810
N = int(round(SR * LEN / FPS))

sfx = np.zeros((N, 2))
def keng(g=1.0, dull=0.0):
    """glass impact: bright ring partials + thud; dull>0 damps the ring"""
    parts = [note(f, 0.35 * g * (1 - 0.6 * dull), 0.6 - 0.3 * dull) for f in (1760, 2637, 3520)] + [thud(0.7 * g)]
    n = max(len(x) for x in parts)
    return sum(np.pad(x, (0, n - len(x))) for x in parts)
def rumble(dur, g=1.0):
    """stone ball rolling: low filtered noise with a slow wobble"""
    n = int(dur * SR); t = tt(n)
    return g * lp(noise(n), 220) * (0.7 + 0.3 * np.sin(2 * np.pi * 2.3 * t)) * np.minimum(1, t / 0.15) * np.minimum(1, (dur - t) / 0.25) * 1.6
def thunder(g=1.0):
    parts = [boom(g, 2.2), 0.6 * crack(g), 0.5 * wave(2.0, g)]
    n = max(len(x) for x in parts)
    return sum(np.pad(x, (0, n - len(x))) for x in parts)
def rumble(dur, g=1.0):
    """stone ball rolling: low filtered noise with a slow wobble"""
    n = int(dur * SR); t = tt(n)
    return g * lp(noise(n), 220) * (0.7 + 0.3 * np.sin(2 * np.pi * 2.3 * t)) * np.minimum(1, t / 0.15) * np.minimum(1, (dur - t) / 0.25) * 1.6
def thunder(g=1.0):
    parts = [boom(g, 2.2), 0.6 * crack(g), 0.5 * wave(2.0, g)]
    n = max(len(x) for x in parts)
    return sum(np.pad(x, (0, n - len(x))) for x in parts)
def horn(dur=0.5, g=1.0):
    return engine(dur, g, 233, 233) + engine(dur, g * 0.6, 349, 349)
B = 19.01
CUES = [(wave(27.0, 0.07), 0, 0.0)]
# start: horn tail, YOU's ball grinds back onto him, TALENT laughs, strain, getting up
CUES += [(horn(0.45, 0.5), 0, 0.0), (rumble(0.8, 0.8), 0, 0.0), (thud(0.7), 24, 0.0), (laugh(0.7, 1.3), 0, 0.4), (scrape(0.3, 1.2), 88, 0.0)]
CUES += [(thud(0.15), f, -0.4) for f in range(4, 150, 9)]  # MOTIVATION's footfalls
CUES += [(whoosh(0.2, 0.3), 44, 0.4), (clunk(0.4), 58, 0.4), (clunk(0.4), 274, 0.4), (clunk(0.4), 391, 0.4)]
# push thuds: YOU and DISCIPLINE
CUES += [(thud(0.3), f, 0.0) for f in (133, 143, 152, 162, 171, 181, 190)] + [(thud(0.3), round(228 + k * B / 2), 0.0) for k in range(10)]
CUES += [(thud(0.3), round(333 + k * B / 3), 0.0) for k in range(int((516 - 333) / (B / 3)) + 1)] + [(thud(0.35), f, 0.0) for f in (523, 532, 542)]
CUES += [(thud(0.18), round(100 + k * B / 2), 0.3) for k in range(int((333 - 100) / (B / 2)))] + [(scrape(0.25, 1.0), f, 0.3) for f in (470, 520, 570)]
# MOTIVATION quits: wheeze, gasp, slump; his ball bounces down and slams YOU's
CUES += [(hiss(0.8, 0.3), 150, -0.3), (whoosh(0.25, 0.4), 174, -0.3), (thud(0.4), 186, -0.3)]
CUES += [(thud(0.6), f, -0.1) for f in (195, 201, 206)] + [(boom(0.7, 0.9), 211, 0.0), (crack(0.6), 211, 0.0), (whoosh(0.4, 0.7), 215, 0.0), (thud(0.8), 224, 0.2)]
CUES += [(thud(0.4), f, 0.3) for f in (231, 235)] + [(rumble(1.2, 0.6), 224, 0.3)]
# TALENT: yawn, climb, snore, wake, slip, mud slide, his ball slams, mocking laugh
CUES += [(swell(0.8, 0.15), 92, 0.4), (scrape(0.2, 0.4), 280, 0.4)] + [(wave(0.9, 0.15), f, 0.4) for f in range(296, 370, 26)]
CUES += [(pop(0.25), f, 0.2) for f in (44, 84, 120, 156, 250, 372, 410, 460, 505, 640)]
CUES += [(scrape(0.4, 0.25), f, 0.4) for f in (390, 393)] + [(whoosh(0.3, 0.5), 397, 0.3), (scrape(0.5, 1.6), 397, 0.2), (whoosh(0.4, 0.6), 428, 0.0), (thud(0.8), 450, -0.2), (rumble(2.0, 0.5), 450, -0.2)]
CUES += [(laugh(0.5, 1.2), 505, -0.4)]
# leaderboard swaps (tick), quitters (buzz)
CUES += [(chime(0.25, 1760), f, 0.5) for f in (109, 355, 415)] + [(engine(0.25, 0.35, 110, 90), f, 0.5) for f in (174, 432)]
# weather
CUES += [(wave(10.3, 0.35), 240, -0.3), (hiss(11.3, 0.45), 330, 0.0)] + [(thunder(0.55), f, 0.2) for f in (352, 394, 437, 471)] + [(thunder(1.0), 500, -0.3), (crack(0.9), 500, -0.3)]
# silence: heartbeats, slip, knee, spirits
CUES += [(thud(0.5), f, 0.0) for f in (552, 562, 571, 581, 590, 596)] + [(scrape(0.4, 0.5), 551, 0.0), (thud(0.5), 566, 0.0)]
CUES += [(whoosh(0.6, 0.4, 900), f - 14, 0.0) for f in (567, 580, 592)] + [(chime(0.45, f0), f, 0.0) for f, f0 in ((567, 1319), (580, 1568), (592, 2093))]
# THE DROP 601
CUES += [(whoosh(0.15, 0.6), 598, 0.0), (thunder(1.0), 601, 0.0), (boom(1.0, 1.8), 601, 0.0), (crack(1.0), 601, 0.0), (chime(0.6, 2637), 604, 0.0)]
CUES += [(thud(0.35), f, 0.0) for f in range(604, 617, 4)] + [(chime(0.22, f0), 606 + 4 * k, (k % 3 - 1) * 0.5) for k, f0 in enumerate((1568, 2093, 2349, 2637, 3136, 2349))]
CUES += [(clunk(0.3), f, (0.4 if k % 2 else -0.4)) for k, f in enumerate((650, 662, 676, 690))]
# summit: core settles, footsteps, lift, "#1", crane, final texts
CUES += [(thud(0.9), 638, 0.0), (boom(0.5, 0.8), 638, 0.0)] + [(thud(0.15), f, 0.0) for f in range(632, 662, 9)]
CUES += [(scrape(0.4, 0.3), 672, 0.0), (whoosh(0.5, 0.7, 900), 684, 0.0), (boom(0.8, 1.4), 698, 0.0), (chime(0.6, 1568), 698, 0.0), (pop(0.35), 698, 0.0)]
CUES += [(swell(6.5, 0.3), 606, 0.0), (swell(2.3, 0.4), 704, 0.0), (pop(0.3), 706, 0.0), (chime(0.4, 1319), 706, 0.0), (pop(0.3), 752, 0.0), (chime(0.5, 1568), 752, 0.0)]
for sig, f, pan in CUES: put(sfx, sig, fs(f), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
