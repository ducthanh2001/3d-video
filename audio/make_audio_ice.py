"""SFX for "WHO MAKES IT OFF THE ICE?" (src/episodes/ice, 900 frames = 30 s). FUNK UNIVERSO from song 0:00: drop 20.0 s = frame 600 = the lake shatters.
usage: .venv/Scripts/python.exe audio/make_audio_ice.py -> audio/ice/sfx_only.wav"""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: laugh, pop, strum, engine, splash, applause, roar, boom, crack, thud, clunk, chunk, whoosh, hiss, swell, chime, note...
OUT = HERE / "ice"
OUT.mkdir(exist_ok=True)
LEN = 900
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
def tick(g=1.0):
    x, y = 0.6 * crack(0.25 * g), note(3520, 0.12 * g, 0.12)
    n = max(len(x), len(y))
    return np.pad(x, (0, n - len(x))) + np.pad(y, (0, n - len(y)))
def icesnap(g=1.0, f=1900):
    """lake ice crack: sharp snap + a descending ringing 'pew'"""
    n = int(0.5 * SR); t = tt(n)
    pew = g * 0.35 * np.sin(2 * np.pi * (f * t - 900 * t * t)) * np.exp(-t / 0.12)
    x = crack(0.5 * g); m = max(len(x), n)
    return np.pad(x, (0, m - len(x))) + np.pad(pew, (0, m - n))
def splash_(g=1.0):
    return splash(g) if 'splash' in globals() else hiss(0.6, g)
CUES = [(wave(30.0, 0.05), 0, 0.0), (hiss(30.0, 0.03), 0, 0.0)]
CUES += [(thud(0.3), 0, -0.2), (thud(0.3), 2, 0.2), (icesnap(1.0), 0, 0.0), (scrape(0.8, 0.12), 2, 0.0), (pop(0.3), 3, 0.0), (pop(0.2), 6, 0.2), (scrape(0.2, 0.2), 8, -0.1), (scrape(0.2, 0.2), 10, 0.2)]
CUES += [(rumble(1.4, 0.25), 40, 0.0)] + [(icesnap(0.25, 2400 + 200 * (k % 3)), f, ((k * 5) % 9 - 4) / 5) for k, f in enumerate(range(44, 81, 6))]
CUES += [(thud(0.18), f, 0.3) for f in range(44, 125, 5)] + [(tick(0.25), f + 1, 0.3) for f in range(84, 125, 5)] + [(hiss(1.6, 0.12), 76, 0.3)]
CUES += [(rumble(1.0, 0.35), 96, 0.0), (hiss(0.8, 0.1), 100, 0.0), (pop(0.2), 118, 0.0)] + [(thud(0.15), f, -0.2) for f in range(152, 167, 5)]
CUES += [(whoosh(0.3, 0.3, 900), 168, 0.0), (whoosh(0.8, 0.2, 500), 170, 0.0), (thud(0.6), 190, 0.0), (icesnap(0.9, 1700), 190, 0.0), (crack(0.8), 194, 0.0), (boom(0.3, 0.6), 194, 0.0), (splash_(0.9), 194, 0.0), (hiss(0.7, 0.18), 195, 0.0), (splash_(0.35), 205, 0.1)]
CUES += [(icesnap(0.5, 2100), 222, -0.3), (scrape(0.8, 0.1), 222, -0.3), (pop(0.15), 224, -0.3), (pop(0.25), 240, -0.3), (scrape(1.3, 0.15), 250, -0.3), (hiss(1.0, 0.06), 262, -0.3)]
CUES += [(scrape(0.18, 0.12), f, 0.0) for f in range(292, 336, 11)] + [(hiss(0.25, 0.06), f, 0.0) for f in (296, 318)] + [(tick(0.12), f, 0.1) for f in (300, 314, 328)]
CUES += [(pop(0.25), 340, 0.3), (laugh(0.25, 0.4), 342, 0.3)] + [(thud(0.18), f, 0.2) for f in range(392, 431, 5)] + [(icesnap(0.8, 1800), 431, 0.2), (crack(0.7), 436, 0.2), (splash_(0.9), 436, 0.2), (hiss(0.8, 0.15), 437, 0.2), (splash_(0.3), 452, 0.2), (splash_(0.3), 462, 0.2)]
CUES += [(whoosh(1.2, 0.2, 700), 462, 0.0)] + [(scrape(0.06, 0.1), f, 0.0) for f in range(464, 500, 4)]
CUES += [(hiss(0.9, 0.18), 506, 0.0)] + [(icesnap(0.3 + 0.05 * k, 2200), f, 0.0) for k, f in enumerate(range(508, 534, 5))] + [(icesnap(0.9, 2600), 533, 0.0), (hiss(1.1, 0.06), 515, 0.0)]
CUES += [(icesnap(0.18, 1500), f, 0.0) for f in (551, 560, 569, 578, 587)] + [(scrape(0.1, 0.07), f, 0.0) for f in range(549, 593, 11)] + [(pop(0.25), 562, 0.2)]
CUES += [(boom(1.0, 2.2), 600, 0.0), (crack(1.0), 600, 0.0), (icesnap(1.2, 1600), 600, 0.0), (rumble(2.0, 0.9), 600, 0.0), (roar(0.4, 0.4), 600, 0.0)] + [(icesnap(0.4, 1800 + 150 * (k % 4)), f, ((k * 7) % 9 - 4) / 5) for k, f in enumerate(range(603, 641, 4))] + [(hiss(1.5, 0.2), 604, 0.0)]
CUES += [(thud(0.25), f, 0.0) for f in (640, 650, 660)] + [(hiss(0.2, 0.15), f, 0.0) for f in (642, 652)] + [(thud(0.35), 668, 0.0), (scrape(0.2, 0.2), 676, 0.0)]
CUES += [(scrape(0.5, 0.2), 684, 0.0), (hiss(0.6, 0.15), 686, 0.0), (splash_(0.4), 690, 0.0), (thud(0.25), 697, 0.0)]
CUES += [(tick(0.1), f, -0.2) for f in range(704, 790, 5)] + [(swell(3.0, 0.4), 716, 0.0), (scrape(0.15, 0.15), 722, 0.2), (whoosh(0.4, 0.3, 1100), 732, 0.2), (splash_(0.3), 746, 0.4)] + [(scrape(0.15, 0.15), f, 0.3) for f in range(752, 787, 9)] + [(pop(0.12), 748, -0.5), (scrape(0.4, 0.2), 786, 0.3)]
CUES += [(pop(0.3), 796, 0.0), (chime(0.5, 1568), 796, 0.0), (pop(0.3), 862, 0.0), (chime(0.5, 2093), 862, 0.0), (whoosh(0.7, 0.2, 800), 860, 0.0), (icesnap(0.8, 1900), 878, 0.0), (scrape(0.7, 0.1), 880, 0.0)]
for sig, f, pan in CUES: put(sfx, sig, fs(f), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
