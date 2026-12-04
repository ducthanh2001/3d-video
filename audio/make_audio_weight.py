"""SFX for "WEIGHT + WILL = STRENGTH" (src/episodes/weight, 810 frames = 27 s).
usage: .venv/Scripts/python.exe audio/make_audio_weight.py -> audio/weight/sfx_only.wav
FUNK UNIVERSO is laid by the user from 0:00: its 808 drop (20.28 s) ; the drop rise starts 20.04 s = film frame 601 = the boulder cracks open."""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: laugh, pop, strum, engine, splash, applause, roar, boom, crack, thud, clunk, chunk, whoosh, hiss, swell, chime, note...
OUT = HERE / "weight"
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
CUES = [(wave(27.0, 0.08), 0, 0.0)]
# 0-182 the quitting: rumble, effort thuds, let-go huffs, quitters' boulders crashing into the valley, bubble pops, laughter
CUES += [(rumble(6.0, 0.5), 0, 0.0)] + [(thud(0.35), f, 0.0) for f in (12, 31, 50, 69, 88, 107, 126, 145, 164)]
CUES += [(whoosh(0.3, 0.4), f, 0.3) for f in (0, 38, 76, 114)] + [(rumble(1.6, 0.6), f, 0.4) for f in (0, 38, 76, 114)]
CUES += [(thud(0.8), f, 0.5) for f in (46, 100, 120, 166)] + [(crack(0.4), f, 0.5) for f in (46, 100, 120, 166)]
CUES += [(pop(0.25), f, 0.2) for f in (38, 76, 114, 150, 190, 224, 282, 300, 372, 458)] + [(laugh(0.6, 1.2), 150, 0.5), (laugh(0.55, 1.2), 372, 0.5)]
# MOTIVATION rushes in, surges, fizzles; the ball rolls back and drags YOU
CUES += [(whoosh(0.6, 0.6, 1500), 168, -0.3), (swell(1.3, 0.5), 188, 0.0), (rumble(1.4, 0.7), 188, 0.0)] + [(chime(0.25, f0), 222 + 4 * k, -0.2) for k, f0 in enumerate((2637, 2349, 2093, 1760))]
CUES += [(rumble(1.1, 0.9), 236, 0.0), (scrape(0.7, 1.0), 236, 0.0)]
# WILL walks in: hum, touch, swirl, burst
CUES += [(swell(1.9, 0.35), 262, 0.0), (chime(0.4, 1319), 285, 0.0), (whoosh(0.6, 0.5, 900), 300, 0.0), (boom(0.6, 1.0), 318, 0.0), (chime(0.5, 1568), 318, 0.0)]
# the grind: rumble, effort thuds on every push, word-rocks thrown + stuck, cracks, wind, rain, thunder, mud
CUES += [(rumble(7.8, 0.45), 318, 0.0), (wave(10.3, 0.35), 240, -0.3), (hiss(4.5, 0.45), 414, 0.0), (hiss(3.5, 0.6), 446, 0.0)]
CUES += [(thud(0.3), round(337 + 9.5 * k), 0.0) for k in range(int((546 - 337) / 9.5) + 1)]
CUES += [(whoosh(0.3, 0.4), f, 0.4) for f in (352, 381, 409, 438, 466, 490, 513)] + [(x, f, 0.1) for f in (368, 396, 424, 452, 480, 503, 526) for x in (thud(0.6), clunk(0.3))]
CUES += [(crack(0.25 + 0.02 * k), f, 0.0) for k, f in enumerate((336, 360, 384, 404, 424, 442, 460, 478, 494, 510, 526, 540))]
CUES += [(thunder(0.6), f, 0.2) for f in (452, 488, 521)] + [(splash(0.15, 0.2, 400, 4000), f, 0.0) for f in range(430, 549, 12)]
# held breath: slip back, heartbeats, silent flashes
CUES += [(scrape(0.6, 0.6), 549, 0.0), (rumble(0.6, 0.6), 549, 0.0)] + [(thud(0.5), f, 0.0) for f in (549, 555, 568, 574, 587, 593)]
# THE DROP 601: strike + shell explosion
CUES += [(thunder(1.0), 601, 0.0), (boom(1.0, 1.8), 601, 0.0), (crack(1.0), 601, 0.0), (whoosh(1.2, 0.5, 600), 603, 0.0)]
CUES += [(chime(0.25, f0), 606 + 4 * k, (k % 3 - 1) * 0.5) for k, f0 in enumerate((1568, 2093, 2349, 2637, 3136, 2349, 2637))]
# THE LIFT: the core lands on the summit, he squats, presses it overhead with one arm, "1,000 KG" pops
CUES += [(thud(1.0), 638, 0.0), (boom(0.5, 0.8), 638, 0.0), (scrape(0.4, 0.3), 672, 0.0), (whoosh(0.5, 0.7, 900), 684, 0.0)]
CUES += [(boom(0.8, 1.4), 698, 0.0), (chime(0.6, 1568), 698, 0.0), (chime(0.45, 2093), 700, 0.0), (pop(0.35), 698, 0.0)]
CUES += [(clunk(0.3), f, (0.4 if k % 2 else -0.4)) for k, f in enumerate((650, 662, 671, 683, 694))] + [(swell(6.5, 0.3), 606, 0.0), (swell(2.6, 0.4), 700, 0.0), (whoosh(0.9, 0.5), 780, 0.0)]
for sig, f, pan in CUES: put(sfx, sig, fs(f), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
