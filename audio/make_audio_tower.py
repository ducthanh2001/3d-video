"""SFX for "WHOSE TOWER SURVIVES?" (src/episodes/tower, 900 frames = 30 s). FUNK UNIVERSO from song 0:00: drop 20.0 s = frame 600 = the quake.
usage: .venv/Scripts/python.exe audio/make_audio_tower.py -> audio/tower/sfx_only.wav"""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: laugh, pop, strum, engine, splash, applause, roar, boom, crack, thud, clunk, chunk, whoosh, hiss, swell, chime, note...
OUT = HERE / "tower"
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
CUES = [(wave(30.0, 0.04), 0, 0.0)]
# build-up: shovel bites, dirt throws, pulley, glass clinks, trowel taps
for f in (0, 30, 60, 98, 113, 128, 143, 158):
    CUES += [(thud(0.35), f, 0.15), (scrape(0.12, 0.25), f, 0.15)]
for f in [17, 47, 91, 107] + list(range(122, 168, 15)):
    CUES += [(hiss(0.15, 0.12), f, 0.2), (clunk(0.08), f + 8, 0.25)]
for a, b in [(48, 68)] + [(s, s + 13) for s in range(92, 331, 30)]:
    CUES += [(scrape((b - a) / 30, 0.08), a, -0.15), (note(2637, 0.05, 0.2), b + 6, -0.15)]
CUES += [(tick(0.25), f, -0.1) for f in range(115, 400, 30)]
# motivation bursts + HYPE
CUES += [(clunk(0.1), f, 0.45) for f in list(range(106, 141, 6)) + list(range(248, 281, 6)) + list(range(304, 327, 8))]
CUES += [(whoosh(0.3, 0.3, 1800), f, 0.45) for f in (108, 250, 306)] + [(chime(0.25, 2637), f, 0.45) for f in (108, 250, 306)] + [(clunk(0.2), 340, 0.45)]
CUES += [(thud(0.08), f, 0.45) for f in list(range(0, 75, 9)) + list(range(88, 106, 9))]
# discipline: climbs, panting, rebar, concrete pours, even brick rhythm
CUES += [(clunk(0.07), f, 0.1) for f in list(range(172, 187, 4)) + list(range(240, 251, 4))] + [(hiss(0.6, 0.18), 184, 0.1), (whoosh(0.15, 0.12, 1500), 197, 0.1), (pop(0.15), 198, 0.0)]
CUES += [(note(3200, 0.04, 0.08), f, 0.1) for f in range(250, 303, 7)]
CUES += [(clunk(0.15), f - 8, 0.1) for f in (315, 339, 363, 387)] + [(hiss(0.5, 0.2), f, 0.1) for f in (315, 339, 363, 387)]
CUES += [(clunk(0.12), f, 0.1) for f in range(412, 546, 12)]
# excuses signs, chair, day ticks
CUES += [(scrape(0.08, 0.2), f, -0.45) for f in (210, 340)] + [(scrape(0.2, 0.08), f, -0.45) for f in (198, 328)] + [(note(1568, 0.06, 0.15), f, 0.0) for f in (185, 291, 397, 503)]
# bubbles
CUES += [(pop(0.2), 0, 0.0), (pop(0.2), 334, -0.1), (pop(0.2), 482, -0.1)]
# first tremor + rising tremors on the beat
CUES += [(rumble(0.7, 0.35), 68, 0.0)] + [(clunk(0.05), f, 0.0) for f in range(70, 81, 3)]
CUES += [(rumble(3.4, 0.25), 450, 0.0)] + [(thud(0.35 + 0.08 * k), f, 0.0) for k, f in enumerate((468, 487, 506, 525, 544))] + [(note(2349, 0.04 + 0.01 * k, 0.1), f + 3, 0.2) for k, f in enumerate(range(452, 548, 8))]
CUES += [(whoosh(0.8, 0.25, 1400), 470, 0.3), (scrape(1.6, 0.1), 480, -0.1)]
CUES += [(note(1760, 0.3, 0.15), 500, 0.0), (note(1760, 0.33, 0.15), 516, 0.0), (note(1760, 0.36, 0.15), 532, 0.0), (note(1760, 0.3, 0.6), 549, 0.0)]
# silence: pebble, last brick
CUES += [(clunk(0.06), f, 0.0) for f in (570, 582, 594)] + [(clunk(0.25), 585, 0.1), (tick(0.4), 591, 0.1)]
# THE QUAKE 600
CUES += [(boom(1.0, 2.0), 600, 0.0), (rumble(2.2, 1.0), 600, 0.0), (crack(0.8), 600, 0.0), (crack(0.6), 607, -0.2), (crack(0.5), 611, 0.4), (roar(0.4, 0.4), 600, 0.0)]
CUES += [(scrape(1.4, 0.15), 607, -0.2), (whoosh(0.3, 0.4, 900), 608, -0.1), (hiss(0.2, 0.2), 649, 0.0)]
CUES += [(boom(0.7, 1.2), 654, -0.35), (keng(1.2, 0.0), 654, -0.35), (keng(0.8, 0.3), 658, -0.4), (rumble(0.6, 0.6), 654, -0.35)]
CUES += [(boom(0.5, 0.8), 637, 0.45), (boom(0.5, 0.8), 644, 0.45), (rumble(0.6, 0.4), 645, 0.45)]
CUES += [(scrape(1.6, 0.08), 600, 0.1), (thud(0.3), 650, 0.1)] + [(clunk(0.1 + 0.05 * ((f * 7) % 3)), f, ((f * 13) % 9 - 4) / 5) for f in range(605, 691, 5)]
# excuses crawls out
CUES += [(scrape(0.5, 0.15), 660, -0.4), (hiss(0.12, 0.15), 676, -0.4), (pop(0.2), 660, -0.3)] + [(thud(0.08), f, -0.4) for f in (678, 683, 688)]
# underground reveal
CUES += [(whoosh(1.4, 0.35, 500), 692, 0.0), (rumble(1.2, 0.2), 692, 0.0), (swell(1.1, 0.35), 698, 0.0)] + [(chime(0.3, 1568 + 260 * k), f, 0.0) for k, f in enumerate((710, 719, 728, 737, 746))] + [(pop(0.25), 726, 0.0)]
# rise + ending + reset/loop
CUES += [(whoosh(2.0, 0.3, 700), 786, 0.0), (pop(0.3), 798, 0.0), (chime(0.5, 2093), 798, 0.0), (note(1760, 0.25, 0.3), 860, 0.0)]
CUES += [(clunk(0.08), f, -0.1) for f in range(864, 893, 4)] + [(clunk(0.07), f, 0.1) for f in (862, 866, 870, 874, 878)] + [(whoosh(0.3, 0.3, 1200), 890, 0.1)]
for sig, f, pan in CUES: put(sfx, sig, fs(f), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
