"""SFX for "THEY CHEATED. HE KEPT CLIMBING." (src/episodes/cheat, 840 frames = 28 s). FUNK UNIVERSO from song 0:00: drop 20.0 s = frame 600.
usage: .venv/Scripts/python.exe audio/make_audio_cheat.py -> audio/cheat/sfx_only.wav"""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: laugh, pop, strum, engine, splash, applause, roar, boom, crack, thud, clunk, chunk, whoosh, hiss, swell, chime, note...
OUT = HERE / "cheat"
OUT.mkdir(exist_ok=True)
LEN = 840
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
def icesnap(g=1.0, f=1900):
    """lake ice crack: sharp snap + a descending ringing 'pew'"""
    n = int(0.5 * SR); t = tt(n)
    pew = g * 0.35 * np.sin(2 * np.pi * (f * t - 900 * t * t)) * np.exp(-t / 0.12)
    x = crack(0.5 * g); m = max(len(x), n)
    return np.pad(x, (0, m - len(x))) + np.pad(pew, (0, m - n))
def splash_(g=1.0):
    return splash(g) if 'splash' in globals() else hiss(0.6, g)
def whistle(g=1.0, dur=0.25):
    n = int(dur * SR); t = tt(n)
    f = 2900 + 120 * np.sin(2 * np.pi * 38 * t)
    return g * 0.3 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / 0.01) * np.minimum(1, (dur - t) / 0.03)
CUES = [(wave(28.0, 0.06), 0, 0.0)]
# hook
CUES += [(whoosh(0.13, 0.35, 900), 0, 0.0), (thud(0.9), 4, 0.0), (crack(0.7), 4, 0.0), (scrape(0.3, 0.3), 5, 0.1), (hiss(0.25, 0.2), 6, 0.0), (pop(0.25), 6, 0.0)] + [(clunk(0.06), f, 0.2) for f in range(4, 15, 3)]
CUES += [(whoosh(0.35, 0.3, 700), 12, 0.0), (wave(1.0, 0.3), 18, 0.0), (note(880, 0.2, 0.25), 18, 0.0)] + [(clunk(0.03), f, 0.1) for f in (20, 27, 34, 40)]
CUES += [(whoosh(0.3, 0.25, 900), 26, 0.0), (scrape(0.3, 0.08), 27, 0.3), (whistle(1.0), 31, 0.3), (pop(0.25), 32, 0.3)]
# swing, winches, LIFE
CUES += [(hiss(0.6, 0.12), 41, 0.0), (scrape(0.9, 0.06), 41, 0.0)] + [(tick(0.18), f, (-0.4 if (f // 4) % 2 else 0.4)) for f in range(46, 100, 4)] + [(tick(0.12), f, 0.3) for f in range(100, 170, 8)]
CUES += [(whistle(0.9, 0.12), 68, 0.3), (whistle(0.9, 0.12), 73, 0.3), (pop(0.25), 70, 0.3), (thud(0.25), 74, 0.0), (scrape(0.4, 0.15), 86, 0.0)]
# rope cut, fall
CUES += [(thud(0.12), f, 0.0) for f in range(102, 122, 7)] + [(scrape(0.3, 0.1), 122, 0.0), (note(3400, 0.15, 0.2), 126, -0.3), (whoosh(0.08, 0.3, 3000), 126, -0.3), (crack(0.5), 133, -0.2), (pop(0.25), 135, -0.3), (whoosh(0.7, 0.4, 800), 133, 0.0), (thud(0.5), 155, 0.0), (scrape(0.2, 0.2), 155, 0.0), (hiss(0.6, 0.12), 158, 0.0)]
# money bag + rocks + laughs
CUES += [(whoosh(0.3, 0.2, 800), 176, 0.3), (thud(0.5), 186, 0.3), (rumble(0.4, 0.35), 187, 0.2)] + [(thud(0.55), f, 0.1) for f in (198, 211, 224)] + [(hiss(0.12, 0.2), f + 1, 0.0) for f in (198, 211, 224)] + [(laugh(0.35, 1.4), 196, 0.4)]
# time-lapse
CUES += [(tick(0.2 + 0.004 * (f - 240)), f, 0.0) for f in [240 + int(84 * (1 - (1 - k / 22) ** 1.6)) for k in range(22)]] + [(tick(1.0), 324, 0.0)] + [(whoosh(0.4, 0.12, 700), f, 0.0) for f in range(246, 330, 18)] + [(thud(0.4), 262, 0.1), (thud(0.4), 290, 0.1), (laugh(0.2, 0.6), 264, 0.5)]
# kick, one finger
CUES += [(pop(0.25), 336, 0.0), (whoosh(0.2, 0.3, 1200), 350, 0.0), (crack(0.7), 360, 0.0), (thud(0.6), 360, 0.0), (scrape(0.25, 0.25), 361, 0.0), (hiss(0.15, 0.2), 366, 0.0), (whoosh(1.6, 0.2, 500), 366, 0.0), (laugh(0.3, 0.8), 368, 0.3)]
CUES += [(wave(4.0, 0.15), 420, 0.0)] + [(scrape(0.1, 0.1), f, 0.0) for f in (440, 480, 520)] + [(clunk(0.04), f, 0.1) for f in range(430, 549, 12)] + [(laugh(0.3, 0.7), 436, 0.4), (note(2637, 0.15, 0.4), 436, 0.4), (tick(0.2), 474, 0.3), (tick(0.2), 482, 0.3), (tick(0.3), 500, 0.3), (tick(0.3), 520, 0.3), (whistle(1.0, 0.7), 492, 0.3), (pop(0.25), 494, 0.3)]
# silence, heartbeat
CUES += [(thud(0.5), f, 0.0) for f in (553, 569, 584, 596)] + [(thud(0.3), f + 4, 0.0) for f in (553, 569, 584)] + [(scrape(1.5, 0.05), 550, 0.0), (swell(0.6, 0.2), 556, 0.0), (hiss(0.45, 0.15), 586, 0.0)]
# drop + payback
CUES += [(whoosh(0.4, 0.5, 700), 598, 0.0), (boom(1.0, 2.0), 600, 0.0), (crack(0.8), 600, 0.0), (rumble(0.4, 0.5), 600, 0.0)]
CUES += [(crack(0.7), 612, -0.3), (note(1200, 0.3, 0.5), 612, -0.3), (scrape(0.6, 0.15), 612, -0.4), (thud(0.3), 620, -0.4), (crack(0.6), 626, 0.3), (rumble(0.5, 0.4), 627, 0.3), (laugh(0.15, 1.6), 612, -0.3), (thud(0.4), 648, 0.0)]
CUES += [(splash_(0.9), 668, -0.3), (boom(0.3, 0.5), 668, -0.3), (splash_(0.9), 684, 0.3), (boom(0.3, 0.5), 684, 0.3), (whoosh(2.0, 0.15, 700), 627, 0.0), (thud(0.25), 690, 0.2)]
CUES += [(swell(2.5, 0.35), 690, 0.0), (hiss(0.5, 0.1), 700, 0.0)] + [(thud(0.1), f, 0.2) for f in (714, 718, 722, 726)] + [(pop(0.3), 730, 0.2), (note(2637, 0.25, 0.4), 738, 0.0), (chime(0.4, 1568), 738, 0.0)]
# ending + loop
CUES += [(pop(0.3), 762, 0.0), (note(2093, 0.2, 0.3), 792, 0.0), (pop(0.3), 794, 0.0), (rumble(0.6, 0.3), 800, 0.0), (swell(0.5, 0.2), 800, 0.0), (hiss(0.1, 0.15), 805, 0.0), (scrape(0.1, 0.12), 807, 0.0), (thud(0.25), 812, 0.0), (whoosh(0.3, 0.35, 900), 812, 0.0), (thud(0.2), 826, 0.0), (scrape(0.5, 0.08), 822, 0.0), (whoosh(0.9, 0.35, 600), 812, 0.0)]
for sig, f, pan in CUES: put(sfx, sig, fs(f), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
