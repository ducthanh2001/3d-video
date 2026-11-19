"""SFX for "Make the days count" v6 (src/episodes/days2, 1064 frames). Reuses the synths of make_audio_sogood.py / _v3.py.
usage: .venv/Scripts/python.exe audio/make_audio_days2.py -> audio/days2/sfx_only.wav (+ the 3 phone parts)
FUNK UNIVERSO is laid by the user from 0:00: its 808 drop (20.28 s) = frame 608 = the scene-4 crane reveal."""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
v3 = (HERE / "make_audio_sogood_v3.py").read_text(encoding="utf-8")
exec(v3[: v3.index("\nsfx = np.zeros")])  # synths + helpers (SEG/at/court of v3 are unused here)
OUT = HERE / "days2"
OUT.mkdir(exist_ok=True)

LEN = 1064
N = int(round(SR * LEN / FPS))
S = {"walls": 0, "coins": 190, "tide": 361, "podium": 532, "glass": 703, "old": 874}
fs = lambda f: f / FPS


def scrape(g=1.0, dur=0.28):
    """a spoon dragged on stone: gritty band noise with a little pitch"""
    n = int(dur * SR); t = tt(n)
    x = bp(noise(n), 1800, 6500) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 37 * t))) + 0.25 * np.sin(2 * np.pi * (900 + 300 * t) * t)
    return g * x * np.minimum(1, t / 0.02) * np.minimum(1, (dur - t) / 0.08) * 0.6
def chime(g=1.0, f0=1568):
    n = int(1.2 * SR); t = tt(n)
    return g * sum(a * np.sin(2 * np.pi * f0 * m * t) * np.exp(-t * d) for m, a, d in ((1, 1, 4), (2.01, 0.4, 6), (3.02, 0.2, 9))) * 0.35
def swell(dur=1.2, g=1.0):
    """light flooding in: a soft rising air + low sine"""
    n = int(dur * SR); t = tt(n)
    x = lp(noise(n), 2500) * 0.25 + 0.5 * np.sin(2 * np.pi * 110 * t) + 0.3 * np.sin(2 * np.pi * 165 * t)
    return g * x * np.minimum(1, t / (dur * 0.5)) * np.minimum(1, (dur - t) / (dur * 0.4))
def wave(dur=1.4, g=1.0):
    n = int(dur * SR); t = tt(n)
    return g * lp(noise(n), 1400) * np.sin(np.pi * t / dur) ** 2 * 0.7
def hiss(dur, g=1.0):
    n = int(dur * SR)
    return g * bp(noise(n), 3000, 9000) * 0.18


sfx = np.zeros((N, 2))
# ---- 1 the cell: both spoons on the beats, the time-lapse rush, the reveal, the bars, the sun, mark 366
a = S["walls"]
for b in (0, 19):
    put(sfx, scrape(0.8), fs(a + b), pan=-0.4); put(sfx, scrape(0.7), fs(a + b + 2), pan=0.4)
for k, f in enumerate(range(30, 88, 4)): put(sfx, scrape(0.32 + 0.02 * k, 0.12), fs(a + f), pan=(-0.4 if k % 2 else 0.4))
put(sfx, whoosh(0.5, 0.6), fs(a + 30))                                # the camera pulls back
put(sfx, scrape(0.5, 0.5), fs(a + 88), pan=0.5)                      # the bars strain
put(sfx, whoosh(0.5, 0.8), fs(a + 93))
put(sfx, clang(0.9), fs(a + 95), pan=0.5)                           # they give
put(sfx, clang(0.5), fs(a + 111), pan=0.3)                          # and hit the floor
put(sfx, swell(1.6, 0.9), fs(a + 94))
put(sfx, scrape(0.6), fs(a + 160), pan=-0.4)                        # mark 366
# ---- 2-5: added after the scenes are built (see below)
EXTRA = []
# ---- 2 the TODAY coin: coins land, one saved (click) one pressed into the hill (thud), the midnight crumble, the year, the summit
a = S["coins"]
EXTRA += [(chime(0.5, 1319), a + 10, -0.3), (chime(0.5, 1568), a + 11, 0.3), (thud(0.5), a + 22, 0.3), (bounce(0.4), a + 24, -0.3), (thud(0.4), a + 34, 0.3)]
EXTRA += [(crack(0.7), a + 57, -0.3), (hiss(0.9, 0.9), a + 60, -0.3), (whoosh(0.4, 0.5), a + 84, 0.0)]
EXTRA += [(chime(0.18, 1568 + 40 * k), a + 88 + 5 * k, 0.3) for k in range(11)]
EXTRA += [(swell(1.2, 0.7), a + 140, 0.2), (whoosh(0.4, 0.6), a + 168, 0.0)]
# ---- 3 the tide: a wave each night, a rock set down each day, the drone rise, the wave that takes DAY 365
a = S["tide"]
EXTRA += [(wave(1.0, 0.8), a + b, -0.2) for b in (22, 40, 54, 65)]
EXTRA += [(thud(0.55), a + b, 0.4) for b in (14, 34, 50, 61, 71)]
EXTRA += [(whoosh(0.8, 0.7, 1800), a + 74, 0.0), (wave(1.8, 0.9), a + 112, -0.3), (whoosh(0.5, 0.6), a + 163, 0.0)]
# ---- 4 the podium: shutters thicker to the drop, the shouts, the crane on the drop, the light along the ghosts, LUCKY. pops
a = S["podium"]
EXTRA += [(shutter(0.5 + 0.4 * k / 18), a + int(6 + 70 * (1 - (1 - k / 18) ** 1.6)), (-0.6 if k % 2 else 0.6)) for k in range(19)]
EXTRA += [(slap(0.25), a + b, 0.0) for b in (6, 22, 40)]
EXTRA += [(boom(1.0, 1.4), a + 76, 0.0), (whoosh(1.0, 0.9, 1500), a + 76, 0.0), (slap(0.3), a + 80, 0.3), (slap(0.3), a + 84, -0.3)]
EXTRA += [(swell(1.4, 0.8), a + 82, 0.0), (chime(0.6, 1047), a + 118, 0.0), (crack(0.4), a + 140, -0.4), (roar(2.0, 0.5), a + 110, 0.0)]
# ---- 5 the hourglass: sand all through, the pull back, the glint on the glass, the light swells
a = S["glass"]
EXTRA += [(hiss(5.6, 0.7), a, 0.0), (whoosh(0.9, 0.7, 1800), a + 74, 0.0), (chime(0.5, 2093), a + 88, -0.3), (swell(1.6, 0.7), a + 110, 0.2)]
# ---- 6 the old cell: three slow scrapes, the pull back, the spoon on the floor, the hand on the foothold
a = S["old"]
for b in (4, 30, 56): put(sfx, scrape(0.55, 0.6), fs(a + b), pan=-0.2)
put(sfx, swell(2.0, 0.6), fs(a + 74))
put(sfx, clang(0.35), fs(a + 140), pan=-0.2)
put(sfx, chime(0.6, 1047), fs(a + 176))
put(sfx, swell(1.2, 0.7), fs(a + 166))
for sig, f, pan in EXTRA: put(sfx, sig, fs(f), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
