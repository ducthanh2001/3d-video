"""SFX for "YOU CAN DO IT" (src/episodes/youcan, 810 frames = 27 s).
usage: .venv/Scripts/python.exe audio/make_audio_youcan.py -> audio/youcan/sfx_only.wav
FUNK UNIVERSO is laid by the user from song 0:05 (drop 1 = film 450, drop 2 = film 1050): its 808 drop (20.28 s) ; the drop rise starts 20.04 s = film frame 601 = the punch knocks the 'T off."""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: laugh, pop, strum, engine, splash, applause, roar, boom, crack, thud, clunk, chunk, whoosh, hiss, swell, chime, note...
OUT = HERE / "youcan"
OUT.mkdir(exist_ok=True)
LEN = 1170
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
CUES = [(wave(39.0, 0.05), 0, 0.0)]
# label
CUES += [(tick(1.0), 182, 0.0), (tick(1.2), 330, 0.0), (clunk(0.2), 450, 0.0)]
# scene 1 (I'M POSSIBLE): side-profile hang, near-fall 22-31, orbit 44-60, pull-back 60-82, 3 spike hits, climb, gold 182
CUES += [(wave(7.3, 0.14), 0, 0.0), (hiss(0.7, 0.12), 0, 0.0), (hiss(0.5, 0.12), 33, 0.0), (hiss(1.4, 0.15), 0, 0.0), (scrape(0.4, 0.2), 0, 0.0), (pop(0.2), 0, 0.0)]
CUES += [(note(2900, 0.05, 0.25), f, -0.5) for f in (4, 21, 37)] + [(clunk(0.06), f, 0.2) for f in range(0, 13, 4)] + [(whoosh(0.25, 0.25, 1800), f, (0.5 if i % 2 else -0.5)) for i, f in enumerate((2, 12, 24))]
CUES += [(scrape(0.12, 0.15 + 0.04 * i), f, 0.1) for i, f in enumerate((13, 15, 18, 20))] + [(crack(0.3), 18, 0.1), (crack(0.6), 22, 0.1), (hiss(0.15, 0.2), 22, 0.0), (whoosh(0.3, 0.5, 900), 22, 0.0)]
CUES += [(crack(0.35), 30, 0.2), (whoosh(2.0, 0.18, 500), 31, 0.2), (thud(0.4), 31, 0.0), (scrape(0.12, 0.3), 31, 0.0), (scrape(0.9, 0.12), 31, 0.0)] + [(clunk(0.07), f, -0.2) for f in range(36, 61, 5)]
CUES += [(whoosh(0.55, 0.6, 1200), 44, 0.0), (whoosh(0.8, 0.3, 600), 60, 0.0), (pop(0.15), 50, 0.0)] + [(scrape(0.25 + 0.1 * k, 0.12), f, 0.0) for k, f in enumerate((44, 62, 80))]
CUES += [(note(2637, 0.15, 0.25), 88, 0.3), (whoosh(0.5, 0.25, 900), 90, 0.0), (scrape(0.2, 0.4), 94, 0.0), (crack(0.2), 99, 0.0)]
for k, f in enumerate((107.8, 126.8, 145.8)):
    CUES += [(whoosh(0.12, 0.3, 2200), f - 4, 0.0), (keng(0.9 + 0.2 * k, 0.2 * k), f, 0.1), (crack(0.25 + 0.1 * k), f, 0.1), (scrape(0.15, 0.2), f + 1, 0.1)] + [(clunk(0.08), f + d, 0.2) for d in (4, 8, 13)]
CUES += [(crack(0.4), 146, 0.0), (whoosh(0.9, 0.3, 600), 147, 0.0), (whoosh(0.5, 0.2, 800), 150, -0.2), (thud(0.2), 157, 0.0), (scrape(0.3, 0.2), 158, 0.0), (clunk(0.15), 171, 0.0), (hiss(0.3, 0.15), 172, 0.0)]
CUES += [(swell(0.4, 0.3), 176, 0.0), (chime(0.55, 1568), 182, 0.0), (chime(0.35, 2093), 186, 0.0), (whoosh(1.1, 0.25, 500), 174, 0.0), (pop(0.2), 185, 0.0), (pop(0.2), 197, 0.0)]
CUES += [(whoosh(0.4, 0.7, 2000), 219, 0.0)]
# scene 2 echo -> the same jump twice
CUES += [(wave(9.7, 0.3), 225, 0.0), (hiss(0.5, 0.08), 232, 0.0), (pop(0.1), 232, 0.0), (pop(0.2), 275, 0.0), (pop(0.2), 355, 0.0)]
for k, (go, hit, back, pan) in enumerate(((269, 280, 292, 0.5), (300, 318, 330, -0.4), (343, 356, 370, 0.1))):
    CUES += [(whoosh(0.35, 0.4), go, pan), (thud(0.4 + 0.15 * k) if k < 2 else boom(0.4, 0.8), hit, pan), (hiss(0.3, 0.15), hit, pan), (laugh(0.35 + 0.1 * k, 0.5), hit + 3, pan), (thud(0.25 + 0.1 * k), back, 0.0)]
CUES += [(scrape(0.12, 0.2), f, 0.0) for f in (303, 307, 311)] + [(thud(0.15 + 0.03 * i), f, 0.0) for i, f in enumerate((314, 322, 330))]
CUES += [(scrape(0.45, 0.35), 330, 0.0)] + [(whoosh(0.12, 0.2, 1800), f, 0.0) for f in (336, 341)] + [(clunk(0.06), f, 0.1) for f in (331, 335, 339)] + [(clunk(0.03), f, 0.1) for f in (362, 372, 384, 395)] + [(scrape(0.12, 0.2), 346, 0.0)]
CUES += [(scrape(0.1, 0.15), f, 0.0) for f in (354, 358, 363, 368)] + [(thud(0.2), 370, 0.0)]
CUES += [(pop(0.15), 400, 0.0), (thud(0.3), 416, 0.0), (scrape(0.1, 0.15), 443, 0.0), (scrape(0.1, 0.15), 447, 0.0), (hiss(0.3, 0.2), 440, 0.0)]
CUES += [(roar(0.5, 0.4), 450, 0.0), (pop(0.3), 450, 0.0), (chime(0.5, 1568), 450, 0.0), (whoosh(0.35, 0.4), 462, 0.5), (chime(0.45, 2093), 472, 0.5), (chime(0.5, 1568), 480, 0.0)]
CUES += [(hiss(0.25, 0.15), 462, 0.0)] + [(thud(0.2), f, 0.0) for f in (470, 477, 484)] + [(thud(0.35), 486, 0.0), (clunk(0.1), 487, 0.2), (whoosh(0.9, 0.5, 400), 486, 0.0), (wave(0.9, 0.25), 486, 0.0)]
CUES += [(chime(0.5, 2637), 507, 0.0), (thud(0.6), 510, 0.0), (hiss(0.3, 0.25), 510, 0.0), (scrape(0.15, 0.2), 520, 0.0), (pop(0.2), 512, 0.0), (scrape(0.3, 0.25), 511, 0.0), (hiss(0.1, 0.15), 511, 0.0), (whoosh(0.12, 0.2, 1800), 511, 0.0), (whoosh(0.12, 0.2, 1800), 514, 0.0), (scrape(0.12, 0.2), 516, 0.0)] + [(clunk(0.05), f, 0.2) for f in (512, 515, 531)]
CUES += [(crack(0.6), 515, 0.0), (rumble(1.0, 0.8), 519, 0.0), (boom(0.6, 1.0), 522, 0.0), (hiss(0.6, 0.3), 531, 0.0)]
# scene 3 wall: storm, insults, get-up
CUES += [(hiss(15.5, 0.4), 536, 0.0), (hiss(1.6, 0.12), 1002, 0.0)] + [(thunder(0.6), f, 0.2) for f in (548, 597, 662, 724, 845, 902, 957)] + [(laugh(0.5, 1.6), 545, 0.4)]
for p, l, s in ((602, 624, 637), (645, 667, 680), (688, 711, 723)):
    CUES += [(pop(0.25), p, 0.3), (whoosh(0.4, 0.4, 900), l, 0.2), (whoosh(0.4, 0.15, 500), l, 0.0), (thud(0.5), s, 0.0), (boom(0.3, 0.6), s, 0.0)]
# insults turn into power: jolt, crack, burn, absorb chime rising per insult, a warm hum layer per charge
for k, s in enumerate((637, 680, 723)):
    CUES += [(thud(0.35 + 0.08 * k), s, 0.0), (hiss(0.15, 0.2), s, 0.0), (tick(0.6), s, 0.0), (hiss(0.3, 0.22), s + 2, 0.0), (chime(0.4 + 0.05 * k, (1047, 1319, 1568)[k]), s + 6, 0.0), (swell(4.4 - 1.4 * k, 0.06 + 0.02 * k), s + 8, 0.0)]
CUES += [(whoosh(0.35, 0.12, 700), f, 0.0) for f in (651, 694)]
CUES += [(swell(0.5, 0.4), 726, 0.0), (hiss(0.3, 0.2), 744, 0.0), (chime(0.5, 1568), 752, 0.0), (swell(0.6, 0.4), 760, 0.0)]
CUES += [(thud(0.2), 780, 0.0), (thud(0.2), 784, 0.0), (whoosh(0.3, 0.4), 788, 0.0), (boom(0.4, 0.7), 788, 0.0), (chime(0.4, 1568), 788, 0.0), (chime(0.4, 2093), 790.5, 0.0), (chime(0.45, 2637), 793, 0.0), (laugh(0.5, 0.9), 790, 0.4), (pop(0.25), 790, 0.3)]
PUNCH = [811.2, 830.2, 849.2, 868.2, 887.2, 896.7, 906.3, 915.8, 925.3, 934.8, 944.3, 953.8, 963.3, 972.8, 982.3]
for k, f in enumerate(PUNCH):
    f = round(f)
    CUES += [(whoosh(0.1, 0.35, 2500), f - 3, 0.0), (thud(0.7), f, 0.0), (crack(0.3 + 0.03 * k), f, 0.0)] + [(clunk(0.12), f + 12, 0.2), (tick(0.35 + 0.03 * k), f + 1, 0.15)]
CUES += [(clunk(0.15), f, 0.0) for f in range(796, 988, 6)] + [(tick(1.0), 988, 0.0), (pop(0.25), 930, 0.3), (hiss(0.5, 0.25), 925, 0.0), (laugh(0.3, 1.0), 930, -0.3)] + [(thud(0.4), f, 0.2) for f in (950, 966, 982)]
# silence 2
CUES += [(hiss(0.4, 0.15), 990, 0.0), (pop(0.25), 1004, 0.3), (scrape(0.15, 0.25), 1004, 0.0)] + [(x, f, 0.0) for f in (1006, 1017, 1028, 1038, 1046) for x in (thud(0.5),)] + [(thud(0.3), f + 4, 0.0) for f in (1006, 1017, 1028, 1038)]
CUES += [(engine(1.15, 0.15, 60, 160), 1012, 0.0), (whoosh(0.12, 0.7), 1046, 0.0)]
# DROP 2 = THE PUNCH 1050
CUES += [(boom(1.0, 2.0), 1050, 0.0), (crack(1.0), 1050, 0.0), (tick(1.5), 1050, 0.0), (rumble(1.4, 1.0), 1050, 0.0)] + [(clunk(0.35), f, (0.5 if f % 2 else -0.5)) for f in range(1066, 1110, 5)]
CUES += [(laugh(0.3, 1.0), 1050, 0.4), (hiss(1.4, 0.3), 1056, 0.0), (swell(3.0, 0.4), 1050, 0.0), (thud(0.2), 1076, 0.0), (pop(0.3), 1080, 0.0), (chime(0.5, 1568), 1080, 0.0), (pop(0.3), 1130, 0.0), (chime(0.6, 2093), 1130, 0.0)]
for sig, f, pan in CUES: put(sfx, sig, fs(f), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
