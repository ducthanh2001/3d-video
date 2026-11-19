"""SFX for "Work hard in silence. Let success make the noise." (src/episodes/silence, 989 frames = 33.0 s).
usage: .venv/Scripts/python.exe audio/make_audio_silence.py -> audio/silence/sfx_only.wav
FUNK UNIVERSO is laid by the user from song 0:03.2 -> its 808 drop lands on film frame 513 (the hall lights up).
Piano notes stay in F major so they sit under the song."""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
d2 = (HERE / "make_audio_days2.py").read_text(encoding="utf-8")
exec(d2[: d2.index("\nsfx = np.zeros")])  # all synths: shutter crack whoosh thud chunk boom clang swish bounce clunk roar scrape chime swell wave hiss
OUT = HERE / "silence"
OUT.mkdir(exist_ok=True)
LEN = 1019
N = int(round(SR * LEN / FPS))
S = {"fish": 0, "hall": 228, "slope": 563, "bell": 734}
fs = lambda f: f / FPS
R = np.random.default_rng(11)


def blare(g=1.0, dur=0.35):
    """a loud shout as a harsh megaphone-ish buzz (no words)"""
    n = int(dur * SR); t = tt(n); f = 330 + 60 * np.sin(2 * np.pi * 5 * t)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) + 0.4 * bp(noise(n), 800, 3000)
    return g * bp(x, 500, 2600) * np.minimum(1, t / 0.02) * np.minimum(1, (dur - t) / 0.08) * 0.35
def splash(g=1.0, dur=0.5, lo=300, hi=5000):
    n = int(dur * SR); t = tt(n)
    return g * bp(noise(n), lo, hi) * np.exp(-t * 7) * np.minimum(1, t / 0.005) * 0.8
def plop(g=1.0):
    n = int(0.18 * SR); t = tt(n)
    return g * (np.sin(2 * np.pi * np.cumsum(500 + 900 * np.exp(-t * 40)) / SR) * env(n, 0.001, 0.05, 5) * 0.6 + 0.3 * splash(1, 0.18, 800, 4000))
def note(f0, g=1.0, dur=1.2, wob=0.0):
    """a soft piano-like note (decaying harmonics); wob detunes it for the early clumsy nights"""
    n = int(dur * SR); t = tt(n); f = f0 * (1 + wob * np.sin(2 * np.pi * 5.5 * t))
    x = sum(a * np.sin(2 * np.pi * np.cumsum(f * m) / SR) * np.exp(-t * d) for m, a, d in ((1, 1, 3), (2, 0.45, 5), (3, 0.2, 8), (4, 0.1, 11)))
    return g * x * np.minimum(1, t / 0.004) * 0.25
def applause(dur, g=1.0, dens=60):
    n = int(dur * SR); y = np.zeros(n); c = int(0.02 * SR)
    for _ in range(int(dens * dur)):
        i = int(R.integers(0, max(1, n - c))); y[i:i + c] += bp(noise(c), 900, 6000) * np.exp(-np.arange(c) / (0.004 * SR)) * R.uniform(0.3, 1)
    return g * y * np.minimum(1, tt(n) / 0.15) * np.minimum(1, (dur - tt(n)) / 0.5) * 0.5
def bell(g=1.0, f0=98.0, dur=4.0):
    """a big bronze bell: inharmonic partials (hum, prime, tierce, quint, nominal)"""
    n = int(dur * SR); t = tt(n)
    x = sum(a * np.sin(2 * np.pi * f0 * m * t) * np.exp(-t * d) for m, a, d in ((0.5, 0.7, 0.6), (1, 1, 0.8), (1.19, 0.6, 1.1), (1.5, 0.35, 1.5), (2, 0.7, 1.2), (2.5, 0.25, 2.5), (3, 0.2, 3)))
    return g * x * np.minimum(1, t / 0.003) * 0.4
F_MAJ = [349.2, 392.0, 440.0, 466.2, 523.3, 587.3, 659.3, 698.5]

sfx = np.zeros((N, 2))
ev = []
# ---- 1 LOUD / QUIET fishing
a = S["fish"]
ev += [(blare(0.7), a + max(0, f), -0.5) for f in (0, 31, 70, 100, 156, 176)]
ev += [(thud(0.6), a + f, -0.5) for f in (14, 22, 50, 58, 88, 167)]
ev += [(whoosh(0.3, 0.4), a + 134, -0.4), (splash(0.7, 0.6), a + 146, -0.3)]
ev += [(splash(0.35, 0.3, 1200, 6000), a + f, 0.5) for f in (25, 55, 85, 111, 135, 157)]
ev += [(chime(0.35, 1568), a + f, 0.5) for f in (36, 66, 96, 122, 146, 168)]
ev += [(plop(0.4), a + f, 0.5) for f in (46, 76, 106, 132, 156, 178)]
ev += [(scrape(0.4, 0.4), a + 184, 0.5), (whoosh(0.4, 0.7, 1500), a + 189, 0.3), (whoosh(0.4, 0.7), a + 201, 0.3)]
ev += [(splash(1.1, 1.0), a + 205, 0.4), (boom(0.6, 0.8), a + 205, 0.0), (chime(0.6, 1047), a + 214, 0.4), (swell(1.0, 0.5), a + 205, 0.3)]
# ---- 2 the empty hall: clumsy wobbly notes -> clean notes -> the chord on the drop + applause
a = S["hall"]
for k, f in enumerate(range(2, 264, 9)):
    early = f < 130
    if early and R.random() < 0.3: continue  # clumsy, uneven
    p = F_MAJ[int(R.integers(0, len(F_MAJ)))] * (0.5 if R.random() < 0.3 else 1)
    ev.append((note(p, 0.35 if early else 0.5, 1.0, 0.012 if early else 0.0), a + f + (int(R.integers(-3, 4)) if early else 0), 0.1))
for p in (174.6, 220.0, 261.6, 349.2, 440.0): ev.append((note(p, 0.6, 2.4), a + 285, 0.0))
ev += [(boom(0.9, 1.4), a + 285, 0.0), (applause(2.0, 1.0, 90), a + 287, 0.0), (roar(1.9, 0.4), a + 289, 0.0)]
EXTRA_TAIL = ev  # scenes 3 and 4 are appended below once built

# ---- 3 LOUD / QUIET on the ski slope: he shouts "WATCH ME!", the other jumps once, every camera swings over
a = S["slope"]
ev += [(blare(0.7), a + 8, -0.5), (blare(0.65), a + 46, -0.5), (blare(0.45), a + 140, -0.5)]
ev += [(shutter(0.45), a + f, -0.5) for f in (2, 9, 49, 53, 88)]
ev += [(bounce(0.35), a + f, -0.5) for f in (61, 67, 73)]
ev += [(clunk(0.3), a + 7, 0.5), (hiss(2.6, 0.5), a + 17, 0.4), (whoosh(0.3, 0.5), a + 69, 0.2)]
ev += [(whoosh(0.6, 0.8, 1500), a + 95, 0.3), (swell(0.8, 0.4), a + 101, 0.2)]
ev += [(thud(0.8), a + 128, 0.4), (splash(0.6, 0.5, 2000, 8000), a + 128, 0.4), (chime(0.6, 1319), a + 128, 0.4), (hiss(0.4, 0.5), a + 133, 0.4)]
ev += [(roar(1.4, 0.5), a + 120, 0.0)] + [(shutter(0.5), a + f, (0.6 if k % 2 else -0.2)) for k, f in enumerate(range(119, 165, 5))]
# ---- 4 the bell foundry -> the bell rings over the city
a = S["bell"]
ev += [(hiss(1.1, 0.7), a + 0, 0.3), (swell(1.0, 0.4), a + 0, 0.3), (clunk(0.4), a + 40, 0.4)]
ev += [(chunk(0.8), a + 63, 0.0), (crack(0.9), a + 82, 0.0), (bounce(0.4), a + 90, -0.2)]
ev += [(clang(0.55 + 0.05 * k), a + f, 0.1) for k, f in enumerate((101, 120, 139, 158, 177))]
ev += [(clang(0.9), a + 196, 0.0), (whoosh(0.4, 0.6), a + 194, 0.0)]
ev += [(bell(1.0, 98.0, 4.5), a + 215, 0.0), (bell(0.8, 98.0, 2.6), a + 241, 0.0), (bell(0.7, 98.0, 1.6), a + 267, 0.0), (swell(2.0, 0.5), a + 213, 0.0)]

for sig, f, pan in EXTRA_TAIL: put(sfx, sig, fs(f), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
