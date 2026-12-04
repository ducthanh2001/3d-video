"""SFX for "MOTIVATION GETS YOU STARTED. / DISCIPLINE KEEPS YOU GOING." (src/episodes/started, 840 frames = 28 s). FUNK UNIVERSO from song 0:00: drop 20.0 s = frame 600.
usage: .venv/Scripts/python.exe audio/make_audio_started.py -> audio/started/sfx_only.wav"""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: laugh, pop, strum, engine, splash, applause, roar, boom, crack, thud, clunk, chunk, whoosh, hiss, swell, chime, note...
OUT = HERE / "started"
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
def mix(*parts):
    n = max(len(x) for x in parts)
    return sum(np.pad(x, (0, n - len(x))) for x in parts)
def delay(x, sec):
    return np.pad(x, (int(sec * SR), 0))
def hit(g=1.0, slow=False):
    """glove/heel impact: body thud + snap; slow = heavy boom tail"""
    return mix(thud(g), 0.5 * crack(0.6 * g), *([boom(0.5 * g, 1.2)] if slow else []))
def block(g=1.0):
    return crack(0.45 * g)
def squeak(g=1.0):
    n = int(0.07 * SR); t = tt(n)
    return g * 0.18 * np.sin(2 * np.pi * (2400 * t + 9000 * t * t)) * np.exp(-t / 0.03)
def gisnap(g=1.0):
    return 0.6 * whoosh(0.08, 0.5 * g, 5000)
def count(g=1.0):
    """referee count: low tone + pop"""
    return mix(note(196, 0.45 * g, 0.5), pop(0.25 * g))
def heart(g=1.0):
    return mix(thud(0.55 * g), delay(thud(0.3 * g), 0.14))
def rewind(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    f = 900 + 700 * np.sin(2 * np.pi * 6 * t)
    return g * (0.12 * np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.25 * hp(lp(noise(n), 5000), 1500)) * np.minimum(1, t / 0.05) * np.minimum(1, (dur - t) / 0.08)
def alarm(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    gate = (np.sin(2 * np.pi * 8 * t) > 0) * ((t % 0.5) < 0.3)
    return g * 0.25 * np.sin(2 * np.pi * 2093 * t) * gate
def rain(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    return g * 0.5 * hp(lp(noise(n), 7000), 1200) * np.minimum(1, t / 0.2) * np.minimum(1, (dur - t) / 0.2)
def crunch(g=1.0):
    n = int(0.12 * SR)
    return g * 0.6 * hp(noise(n) * (np.random.default_rng(n).random(n) < 0.15), 2000) * np.exp(-tt(n) / 0.05)
def snore(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    env = np.maximum(0, np.sin(2 * np.pi * 0.45 * t)) ** 2
    return g * 0.5 * lp(noise(n), 400) * env * (1 + 0.5 * np.sin(2 * np.pi * 32 * t))
def fail(g=1.0):
    return mix(note(311, 0.3 * g, 0.35), delay(note(233, 0.3 * g, 0.45), 0.1))
def crowd(dur, g=1.0):
    return mix(roar(dur, 0.5 * g), applause(dur, 0.6 * g))

def rip(g=1.0, dur=0.18):
    n = int(dur * SR); t = tt(n)
    return g * 0.6 * hp(noise(n) * (np.random.default_rng(n + 7).random(n) < 0.35), 2500) * np.minimum(1, t / 0.01) * np.exp(-t / (dur * 0.6))
def breath(g=1.0, dur=0.3):
    n = int(dur * SR); t = tt(n)
    return g * 0.4 * hp(lp(noise(n), 2500), 400) * np.sin(np.pi * t / dur) ** 2
def clap(g=1.0):
    n = int(0.06 * SR); t = tt(n)
    return g * 0.7 * hp(noise(n), 1200) * np.exp(-t / 0.012)
def strike(g=1.0):
    """match strike: scratch then flare"""
    return mix(rip(0.7 * g, 0.12), delay(whoosh(0.4, 0.35 * g, 3000), 0.06), delay(hiss(0.5, 0.15 * g), 0.1))
def sizzle(g=1.0, dur=0.3):
    n = int(dur * SR); t = tt(n)
    return g * 0.3 * hp(noise(n) * (np.random.default_rng(n).random(n) < 0.2), 3000) * np.exp(-t / (dur * 0.5))
def clocktick(g=1.0):
    return note(2400, 0.08 * g, 0.05)
def step(g=1.0):
    return mix(thud(0.18 * g), 0.5 * scrape(0.15 * g, 0.05))
def bite(g=1.0):
    """shovel into sand"""
    return mix(0.8 * scrape(0.35 * g, 0.12), thud(0.2 * g))
def throw_(g=1.0):
    return mix(whoosh(0.18, 0.2 * g, 1800), delay(hiss(0.25, 0.12 * g), 0.1))
def clink(g=1.0):
    return mix(note(2793, 0.3 * g, 0.4), note(4186, 0.15 * g, 0.25), 0.4 * crack(0.4 * g))
def gush(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    return g * 0.8 * lp(noise(n), 2500) * np.minimum(1, t / 0.05) * np.minimum(1, (dur - t) / 0.6) * (1 + 0.2 * np.sin(2 * np.pi * 3 * t))
def birds(dur, g=1.0):
    n = int(dur * SR); t = tt(n); y = np.zeros(n)
    for k in range(int(dur * 4)):
        a = int((k * 0.23 + 0.05 * np.sin(k)) * SR) % max(1, n - 4000)
        m = int(0.08 * SR); tm = tt(m)
        y[a:a + m] += 0.08 * np.sin(2 * np.pi * (3200 + 900 * np.sin(k)) * tm * (1 + 2 * tm)) * np.exp(-tm / 0.03)
    return g * y

CUES = [(wave(28.0, 0.04), 0, 0.0)]
# S1 push-ups (Motivation top = slight left, Discipline bottom = slight right)
CUES += [(mix(clap(0.9), thud(0.25)), f, -0.25) for f in (0, 6, 12, 18)]
_f = 20.0; _k = 0
while _f < 68:
    CUES += [(mix(clap(0.6), thud(0.15)), int(_f), -0.25), (tick(0.06), int(_f), -0.25)]
    _f += max(1.6, 4.0 - 0.06 * _k); _k += 1
CUES += [(breath(0.5, 0.35), f, 0.25) for f in (5, 24, 43, 62, 81, 100, 119, 138)] + [(tick(0.06), f, 0.25) for f in (14, 33, 52, 71, 90, 109, 128, 147)]
CUES += [(pop(0.3), 8, -0.25), (breath(0.7, 0.2), 69, -0.25), (thud(0.6), 79, -0.25), (thud(0.25), 84, -0.25), (scrape(0.2, 0.25), 88, -0.25), (pop(0.3), 85, -0.25)]
CUES += [(breath(0.6, 0.25), f, -0.25) for f in range(100, 150, 14)] + [(sizzle(0.3, 0.2), 144, 0.0), (clunk(0.3), 149, 0.0)]
# S2 match vs lamp
CUES += [(scrape(0.1, 0.1), 152, -0.3), (strike(1.0), 158, -0.3), (sizzle(0.6, 0.3), 189, -0.3), (breath(0.6, 0.25), 191, -0.3), (tick(0.05), 197, -0.3)]
CUES += [(strike(0.8), f, -0.3) for f in (204, 227, 240, 248, 254, 259)] + [(sizzle(0.4, 0.2), f, -0.3) for f in (219, 236)]
CUES += [(strike(0.4), 162, 0.3), (whoosh(0.25, 0.15, 900), 171, 0.3), (breath(0.3, 0.2), 176, 0.3), (scrape(1.0, 0.04), 186, 0.3), (scrape(1.5, 0.04), 220, 0.3)]
CUES += [(clocktick(0.8), f, 0.0) for f in [150 + int(115 * (k / 40) ** 0.7) for k in range(40)]] + [(note(1046, 0.12, 0.5), f, 0.0) for f in (181, 196, 209, 220, 229, 238, 247, 255, 262)]
CUES += [(birds(0.6, 0.8), 250, 0.2), (whoosh(0.3, 0.35, 1500), 264, 0.0)]
# S3 marathon
CUES += [(wave(4.0, 0.06), 270, 0.0), (clunk(0.25), 276, 0.0), (whoosh(0.2, 0.25, 2000), 277, -0.2)]
CUES += [(step(1.0), f, -0.2) for f in range(278, 291, 7)] + [(step(0.8), f, -0.1) for f in range(296, 327, 10)] + [(step(0.7), int(286 + 9.5 * k), 0.2) for k in range(11)]
CUES += [(pop(0.3), 290, -0.2), (scrape(0.2, 0.2), 326, -0.1), (whoosh(0.25, 0.25, 1200), 332, 0.0), (thud(0.5), 341, -0.1), (thud(0.2), 345, -0.1)]
CUES += [(breath(0.6, 0.3), f, -0.1) for f in range(345, 390, 13)] + [(whoosh(0.8, 0.2, 800), 335, 0.0), (step(1.0), 373, 0.2), (step(1.0), 377, 0.2)]
# S4 desert surface
CUES += [(wave(5.0, 0.08), 390, 0.0), (clink(0.3), 390, 0.0)] + [(bite(0.9), f, -0.2) for f in (391, 397, 403)] + [(throw_(0.8), f, -0.2) for f in (395, 401)]
CUES += [(bite(0.8), f, 0.2) for f in (399, 417, 435, 453, 462, 471, 480)] + [(throw_(0.7), f, 0.2) for f in (408, 426, 444)]
CUES += [(clunk(0.3), 404, -0.2), (scrape(0.2, 0.2), 410, -0.2), (scrape(0.1, 0.15), 416, -0.2)] + [(step(0.6), f, -0.2) for f in (418, 420, 422)]
CUES += [(mix(bite(0.5), pop(0.12)), f, -0.3) for f in (422, 425, 429, 432, 436, 439, 442, 446, 449)] + [(pop(0.3), 405, -0.2), (pop(0.3), 450, -0.2), (laugh(0.4, 1.2), 452, -0.3)]
# S4 shaft
CUES += [(whoosh(0.3, 0.3, 900), 478, 0.0)] + [(tick(0.1), f, 0.0) for f in range(482, 547, 3)]
CUES += [(bite(0.9), f, 0.0) for f in (484, 494, 504, 514)] + [(mix(clink(0.6), crack(0.3)), f, 0.0) for f in (524, 534, 544)]
CUES += [(mix(scrape(0.3, 0.1), thud(0.2)), f, 0.1) for f in (504, 526, 548)] + [(hiss(0.25, 0.08), f, -0.3) for f in (491, 521)] + [(whoosh(0.7, 0.3, 700), 528, 0.0)]
# S4 bottom, near-silence
CUES += [(clink(1.0), 560, 0.0), (scrape(0.3, 0.12), 572, 0.0), (mix(thud(0.15), 0.5 * splash(0.2, 0.15)), 574, 0.0), (note(3520, 0.2, 0.5), 586, 0.0)] + [(heart(1.0), f, 0.0) for f in (563, 571, 579, 587, 595)]
# DROP 600
CUES += [(boom(1.0, 2.2), 600, 0.0), (gush(3.5, 0.9), 600, 0.0), (splash(0.9, 1.0), 600, 0.0), (whoosh(0.6, 0.4, 900), 598, 0.0)]
CUES += [(plop(0.12), f, (0.3 if f % 2 else -0.3)) for f in range(602, 730, 7)] + [(chime(0.4, 1568), 604, 0.0), (note(2093, 0.25, 1.2), 610, 0.0), (note(2637, 0.2, 1.2), 612, 0.0), (clunk(0.2), 606, -0.3), (thud(0.15), 612, -0.3)]
CUES += [(whoosh(1.6, 0.3, 700), 615, 0.0), (pop(0.35), 664, 0.0), (note(392, 0.25, 1.0), 664, 0.0)] + [(tick(0.12), f, 0.0) for f in range(676, 695, 2)]
CUES += [(gush(1.8, 0.35), 690, 0.0), (splash(0.5, 0.4), 736, 0.2), (swell(1.8, 0.25), 705, 0.0)] + [(breath(0.5, 0.35), f, -0.2) for f in range(730, 790, 16)]
# ending + loop
CUES += [(pop(0.3), 790, -0.2), (scrape(0.25, 0.2), 792, -0.2), (pop(0.35), 800, 0.0), (note(311, 0.2, 0.5), 800, 0.0), (whoosh(0.25, 0.4, 1500), 831, 0.0), (clap(0.8), 838, -0.25)]
for sig, f, pan in CUES: put(sfx, sig, fs(f), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
