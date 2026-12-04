"""SFX for "PAIN + PATIENCE = DIAMONDS" (src/episodes/dig, 810 frames = 27 s).
usage: .venv/Scripts/python.exe audio/make_audio_dig.py -> audio/dig/sfx_only.wav
FUNK UNIVERSO is laid by the user from 0:00: its 808 drop (20.28 s) ; the drop rise starts 20.04 s = film frame 601 = the last rock breaks into the diamond cave."""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: laugh, pop, strum, engine, splash, applause, roar, boom, crack, thud, clunk, chunk, whoosh, hiss, swell, chime, note...
OUT = HERE / "dig"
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
def cheng(g=1.0):
    """pickaxe on rock: a short metallic ring + crack + stone thud"""
    parts = [note(f, 0.22 * g, 0.25) for f in (2350, 3520)] + [0.6 * crack(0.5 * g), thud(0.45 * g)]
    n = max(len(x) for x in parts)
    return sum(np.pad(x, (0, n - len(x))) for x in parts)
def drip(g=1.0):
    return chime(0.12 * g, 2800)
HITS = [0, 19, 38, 57, 76, 95, 114, 133, 152, 171, 238, 247, 257, 266, 276, 285, 295, 314, 323, 333, 352, 361, 371, 390, 399, 418, 456, 475, 494]
CUES = [(wave(27.0, 0.06), 0, 0.0)]
CUES += [(cheng(1.0 if f < 240 else 0.8 if f < 399 else 0.65), f, 0.0) for f in HITS] + [(whoosh(0.12, 0.25, 2500), f - 3, 0.0) for f in HITS if f >= 3]
CUES += [(clunk(0.25), f + 4, 0.1) for f in HITS]
CUES += [(pop(0.08), f, 0.2) for f in (301, 339, 377, 405, 424, 462, 481, 500)]  # pain shakes
# mockers
CUES += [(laugh(0.5, 1.1), 0, 0.4), (laugh(0.55, 1.1), 46, -0.4), (laugh(0.5, 1.2), 300, 0.4), (laugh(0.35, 1.0), 390, -0.3), (laugh(0.6, 1.3), 150, 0.3)]
CUES += [(pop(0.25), f, 0.2) for f in (46, 150, 300, 390, 556, 650)] + [(chime(0.3, 1319), f, 0.0) for f in (96, 262, 500)]
# dirt pour
CUES += [(scrape(0.4, 0.3), f, 0.3) for f in (150, 158, 166)] + [(whoosh(0.5, 0.6, 900), 168, 0.0), (rumble(1.4, 0.8), 180, 0.0)] + [(thud(0.3), f, 0.0) for f in range(192, 214, 4)] + [(scrape(0.3, 0.3), 218, 0.0)]
# water, wind, rain, DAY counter, shimmer
CUES += [(drip(1.0), f, (0.5 if (f // 36) % 2 else -0.5)) for f in range(20, 549, 36)] + [(hiss(4.3, 0.35), 330, 0.0), (wave(10.3, 0.25), 240, -0.2)]
CUES += [(chime(0.08, f0), f, 0.0) for f, f0 in zip(range(330, 470, 14), (3136, 3520, 2637, 3951, 3136, 2794, 3520, 4186, 3136, 3520))]
CUES += [(swell(2.6, 0.45), 470, 0.0)] + [(chime(0.18, f0), 474 + 7 * k, (k % 3 - 1) * 0.6) for k, f0 in enumerate((2637, 3136, 3520, 3951, 4186, 3520, 3136, 3951, 4699, 3520, 3136))]
# silence
CUES += [(clunk(0.5), 562, 0.0), (clunk(0.2), 564, 0.0), (thud(0.15), 563, 0.0), (thud(0.15), 567, 0.0), (thud(0.25), 572, 0.0), (scrape(0.2, 0.2), 576, 0.0), (chime(0.4, 3951), 575, 0.0)]
CUES += [(thud(0.5), f, 0.0) for f in (560, 571, 580, 589, 596)] + [(scrape(0.25, 0.15), 589, 0.0), (whoosh(0.2, 0.5), 594, 0.0)]
# THE DROP 601
CUES += [(cheng(1.3), 601, 0.0), (boom(1.0, 1.8), 601, 0.0), (crack(1.0), 601, 0.0)] + [(chime(0.3, f0), 602 + 3 * k, (k % 3 - 1) * 0.6) for k, f0 in enumerate((2637, 3136, 3520, 3951, 4186, 4699, 3520, 3951))]
CUES += [(clunk(0.3), f, (0.4 if k % 2 else -0.4)) for k, f in enumerate(range(604, 640, 6))] + [(whoosh(0.8, 0.8, 1200), 603, 0.0), (swell(1.0, 0.6), 605, 0.0), (boom(0.5, 0.8), 610, 0.0)]
CUES += [(thud(0.5), f, (0.5 if k % 2 else -0.5)) for k, f in enumerate((633, 634, 637, 638))] + [(thud(0.7), 635, 0.0)]
# cave, diamond, ending
CUES += [(whoosh(0.9, 0.5), 662, 0.0), (chime(0.6, 2637), 684, 0.0), (swell(0.6, 0.5), 686, 0.0), (chime(0.5, 1568), 700, 0.0), (swell(6.0, 0.25), 606, 0.0)]
CUES += [(whoosh(2.3, 0.35, 700), 722, 0.0), (pop(0.3), 726, 0.0), (chime(0.4, 1319), 726, 0.0), (pop(0.3), 766, 0.0), (chime(0.5, 1568), 766, 0.0), (chime(0.4, 2093), 770, 0.0)]
for sig, f, pan in CUES: put(sfx, sig, fs(f), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
