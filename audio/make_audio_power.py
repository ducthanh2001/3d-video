"""SFX for "PAIN + PURPOSE = POWER" (src/episodes/power, 810 frames = 27 s).
usage: .venv/Scripts/python.exe audio/make_audio_power.py -> audio/power/sfx_only.wav
FUNK UNIVERSO is laid by the user from 0:00: its 808 drop (20.28 s) ; the drop rise starts 20.04 s = film frame 601 = the glass shatters."""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: laugh, pop, strum, engine, splash, applause, roar, boom, crack, thud, clunk, chunk, whoosh, hiss, swell, chime, note...
OUT = HERE / "power"
OUT.mkdir(exist_ok=True)
LEN = 810
N = int(round(SR * LEN / FPS))

sfx = np.zeros((N, 2))
def keng(g=1.0, dull=0.0):
    """glass impact: bright ring partials + thud; dull>0 damps the ring"""
    parts = [note(f, 0.35 * g * (1 - 0.6 * dull), 0.6 - 0.3 * dull) for f in (1760, 2637, 3520)] + [thud(0.7 * g)]
    n = max(len(x) for x in parts)
    return sum(np.pad(x, (0, n - len(x))) for x in parts)
CUES = [(hiss(27.0, 0.05), 0, 0.0)]
# PAIN alone: four KENGs, each duller; winces, drips, knees, breathing
CUES += [(keng(1.0 - 0.15 * k, 0.2 * k), f, 0.0) for k, f in enumerate((0, 19, 38, 57))] + [(whoosh(0.2, 0.3), f, 0.0) for f in (10, 29, 48)]
CUES += [(pop(0.08), f, 0.0) for f in (24, 43, 62)] + [(thud(0.5), 28, 0.3), (laugh(0.6, 1.3), 2, 0.4), (thud(0.5), 96, 0.0), (hiss(1.3, 0.12), 100, 0.0)]
# voices / bubble pops (thoughts get a soft chime)
CUES += [(pop(0.25), f, 0.2) for f in (0, 46, 86, 158, 230, 266, 302, 322, 400, 438, 478, 514, 700)] + [(chime(0.35, 1319), f, 0.0) for f in (122, 194)]
# spirits: PAIN walks off, PURPOSE walks in, shoulder touch, merge streams, burst + flame, explode up
CUES += [(whoosh(1.5, 0.15, 500), 100, -0.4), (chime(0.4, 1568), 150, 0.4), (swell(5.0, 0.3), 150, 0.0), (chime(0.25, 1047), 228, 0.0)]
CUES += [(whoosh(0.6, 0.5, 900), 284, 0.0), (boom(0.7, 1.0), 302, 0.0), (chime(0.5, 2093), 302, 0.0), (whoosh(0.2, 0.5), 296, 0.0)]
# the grind (stage 1-2 KENGs, first crack + camera push; stage 3 heavier with crackle; stage 4 thud + glass groan)
CUES += [(keng(0.8), f, 0.0) for f in (304, 323, 342, 380, 399)] + [(keng(0.95), 361, 0.0), (chime(0.4, 3136), 362, 0.0), (whoosh(0.3, 0.3), 363, 0.0), (whoosh(0.3, 0.25), 398, 0.0)]
CUES += [(laugh(0.55, 1.2), 322, 0.3)] + [(x, f, 0.0) for f in (418, 428, 437, 447, 456, 466, 475, 485) for x in (keng(1.0), crack(0.35))]
CUES += [(x, f, 0.0) for f in (494, 504, 513, 523, 532, 542) for x in (thud(0.9), crack(0.5), keng(0.6, 0.5))]
CUES += [(scrape(0.6, 0.5), f, 0.0) for f in (503, 523, 542)] + [(hiss(2.3, 0.15), 424, 0.0), (hiss(3.5, 0.1), 494, 0.0), (scrape(0.2, 2.4), 476, 0.3)]
CUES += [(pop(0.05), f, 0.2) for f in range(304, 549, 3)] + [(whoosh(0.3, 0.25, 900), f, 0.0) for f in (311, 348, 384, 421, 457, 494, 530)]
# breath-hold: heartbeats + charge whine
CUES += [(thud(0.5), f, 0.0) for f in (549, 555, 568, 574, 587, 593)] + [(engine(1.2, 0.18, 300, 900), 565, 0.0)]
# THE DROP: shatter + glitter + falling + soft dawn
CUES += [(boom(1.0, 1.8), 601, 0.0), (crack(1.0), 601, 0.0)] + [(chime(0.25, f0), 605 + 4 * k, (k % 3 - 1) * 0.5) for k, f0 in enumerate((2637, 3136, 3520, 2349, 2794, 3951, 2637, 3136, 3520, 4186, 2349, 2794, 3520))]
CUES += [(whoosh(1.2, 0.5, 600), 606, 0.0), (thud(0.6), 664, 0.0)] + [(clunk(0.2), f, 0.3) for f in (668, 676, 684, 690)] + [(crack(0.25), f, -0.3) for f in range(660, 700, 8)]
CUES += [(swell(3.5, 0.35), 610, 0.0), (chime(0.6, 1568), 790, 0.0)]
for sig, f, pan in CUES: put(sfx, sig, fs(f), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
