"""SFX for "SOME PEOPLE ARE SANDBAGS." (src/episodes/sandbags, 600 frames = 20 s). FUNK UNIVERSO from song 0:02: drop 18.0 s = frame 540.
usage: .venv/Scripts/python.exe audio/make_audio_sandbags.py -> audio/sandbags/sfx_only.wav"""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: laugh, pop, strum, engine, splash, applause, roar, boom, crack, thud, clunk, chunk, whoosh, hiss, swell, chime, note...
OUT = HERE / "sandbags"
OUT.mkdir(exist_ok=True)
LEN = 600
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

def rattle(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    return g * 0.5 * hp(noise(n) * (np.random.default_rng(n + 3).random(n) < 0.06), 900) * np.minimum(1, (dur - t) / 0.2)
def boing(g=1.0):
    n = int(0.35 * SR); t = tt(n)
    return g * 0.25 * np.sin(2 * np.pi * (180 + 120 * np.sin(2 * np.pi * 9 * t) * np.exp(-t / 0.15)) * t) * np.exp(-t / 0.12)
def airrush(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    return g * 0.5 * (lp(noise(n), 1500) * (1 - t / dur) + lp(noise(n), 4000) * (t / dur)) * np.minimum(1, t / 0.05) * np.minimum(1, (dur - t) / 0.1)
def creak(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    return g * 0.18 * np.sign(np.sin(2 * np.pi * (70 + 20 * np.sin(2 * np.pi * 1.3 * t)) * t)) * lp(noise(n) * 0.3 + 1, 900) * np.minimum(1, t / 0.1) * np.minimum(1, (dur - t) / 0.2)
def sting(g=1.0):
    return mix(note(1568, 0.18 * g, 0.3), note(2093, 0.12 * g, 0.25), 0.6 * crack(0.4 * g))
def stamp(g=1.0):
    return mix(thud(1.0 * g), boom(0.35 * g, 0.5), 0.5 * hiss(0.25, 0.25 * g), sting(0.6 * g))
def whisper(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    return g * 0.35 * hp(lp(noise(n), 4500), 1500) * (0.6 + 0.4 * np.sin(2 * np.pi * 3.2 * t)) ** 2 * np.minimum(1, t / 0.15) * np.minimum(1, (dur - t) / 0.3)
def shatter(g=1.0):
    parts = [note(f, 0.18 * g, 0.7) for f in (2637, 3136, 3951, 4699)] + [crack(0.8 * g), hiss(0.8, 0.3 * g)]
    return mix(*parts)
def hum(dur, g=1.0, f0=110):
    n = int(dur * SR); t = tt(n)
    return g * 0.08 * (np.sin(2 * np.pi * f0 * t) + 0.5 * np.sin(2 * np.pi * 2 * f0 * t) + 0.3 * np.sin(2 * np.pi * 3 * f0 * t)) * np.minimum(1, t / 0.5) * np.minimum(1, (dur - t) / 0.5)

def bone(g=1.0):
    """knee crack: sharp dry snap + low crunch"""
    return mix(crack(1.0 * g), 0.6 * crunch(0.9 * g), delay(thud(0.3 * g), 0.02))
def gasp(g=1.0):
    """crowd gasp: short breathy rising noise swell"""
    n = int(0.7 * SR); t = tt(n)
    return g * 0.6 * hp(lp(noise(n), 3500), 500) * np.sin(np.pi * np.minimum(1, t / 0.7)) ** 1.5
def flap(g=1.0):
    return mix(0.6 * clunk(0.2 * g), tick(0.15 * g))
def grunt(g=1.0, dur=0.22):
    n = int(dur * SR); t = tt(n)
    return g * 0.35 * lp(noise(n) * (1 + np.sin(2 * np.pi * 110 * t)), 900) * np.sin(np.pi * t / dur)

def iron(g=1.0):
    """iron weight landing on shoulders: heavy clank + body thud"""
    return mix(clang(0.45 * g), thud(0.9 * g), boom(0.3 * g, 0.5), 0.5 * crunch(0.5 * g))
def coil(dur, g=1.0, f0=60):
    """spring compressing: metallic groan"""
    n = int(dur * SR); t = tt(n)
    return g * 0.18 * np.sin(2 * np.pi * (f0 + 25 * np.sin(2 * np.pi * 0.7 * t)) * t) * (1 + 0.4 * np.sin(2 * np.pi * 7 * t)) * np.minimum(1, t / 0.1) * np.minimum(1, (dur - t) / 0.2)
def boing(g=1.0, dur=0.9):
    n = int(dur * SR); t = tt(n)
    return g * 0.35 * np.sin(2 * np.pi * (140 + 220 * np.exp(-t / 0.08)) * t + 3 * np.sin(2 * np.pi * 11 * t) * np.exp(-t / 0.3)) * np.exp(-t / 0.35)
def rollticks(a, b, n, g=0.12):
    return [(tick(g), int(a + (b - a) * k / max(1, n - 1)), 0.3) for k in range(n)]

BURNS = [(-10, 40, 1.0), (60, 72, 0.6), (128, 146, 0.7), (196, 232, 1.0), (240, 256, 1.2), (300, 312, 0.5), (356, 372, 0.8),
         (404, 420, 0.8), (426, 444, 0.9), (520, 530, 0.4), (540, 590, 1.3), (588, 600, 1.0)]


def burn(dur, g=1.0):  # propane burner: a roaring hiss with a low rumble body
    return mix(hiss(dur, 0.55 * g), roar(dur, 0.35 * g) if True else 0, rumble(dur, 0.3 * g))


CUES = [(wave(20.0, 0.03), 0, 0.0), (hum(20.0, 0.025, 55), 0, 0.0)]  # night air bed
# burner blasts (the main recurring sound)
for a, b, p in BURNS:
    CUES += [(burn((b - max(a, 0) + 6) / FPS, 0.55 * p), max(0, a), 0.0)]
# frame 0 jerk + creaks
CUES += [(mix(creak(0.4, 0.4), thud(0.4)), 40, 0.0), (grunt(0.4, 0.2), 41, 0.0)]
# three sandbags: grab rustle, heave grunt, whoosh, thud on grass + rope jerk on each bob
for g_, r_, l_ in ((72, 88, 106), (150, 162, 180), (180, 190, 208)):
    CUES += [(scrape(0.25, 0.2), g_, 0.1), (grunt(0.7, 0.28), r_ - 3, 0.0), (whoosh(0.35, 0.3, 700), r_, 0.0), (mix(thud(0.9), crunch(0.3)), l_, 0.1), (creak(0.35, 0.35), r_ + 8, 0.0)]
# off-screen voices from below: muffled pops
CUES += [(pop(0.25), 108, 0.0), (whisper(0.9, 0.18), 110, 0.0), (pop(0.25), 196, 0.0), (whisper(0.6, 0.18), 198, 0.0)]
# slump: breathing
CUES += [(breath(0.7, 0.5), 205, 0.0), (breath(0.6, 0.45), 214, 0.0)]
# TWIST 1: crane down sting + flare
CUES += [(whoosh(1.4, 0.35, 500), 219, 0.0), (sting(0.6), 238, 0.0), (note(196, 0.18, 1.6), 240, 0.0)] + [(pop(0.3), f, 0.0) for f in (248, 260, 272)]
# LET GO / gamer clicks
CUES += [(pop(0.3), 288, 0.0)] + [(tick(0.18), f, -0.4) for f in range(318, 366, 5)] + [(pop(0.3), 320, -0.4)]
# knife out + cut gamer
CUES += [(clink(0.4), 356, 0.0), (mix(crack(0.9), rip(0.5, 0.12)), 366, -0.3), (whoosh(0.4, 0.4, 900), 367, 0.0), (creak(0.5, 0.4), 370, 0.0), (thud(0.3), 380, -0.4)]
# jealous yanks, point, cut
CUES += [(mix(creak(0.3, 0.45), thud(0.4)), f, 0.4) for f in (382, 394)] + [(pop(0.3), 382, 0.4), (mix(crack(0.9), rip(0.5, 0.12)), 414, 0.3), (whoosh(0.45, 0.45, 950), 415, 0.0), (thud(0.35), 426, 0.4)]
# TWIST 2: the light swings, hood falls, low drone
CUES += [(sting(0.7), 438, 0.0), (hum(1.6, 0.12, 73), 438, 0.0), (rip(0.3, 0.1), 440, 0.0), (pop(0.3), 440, 0.0)]
# drag down + YOU's line
CUES += [(creak(0.8, 0.55), 466, 0.0), (pop(0.3), 462, 0.0), (gasp(0.6), 463, 0.0)]
# SILENCE: heartbeat + single fibre pops
CUES += [(heart(1.0), f, 0.0) for f in (494, 512, 530)] + [(tick(0.25), f, 0.0) for f in (500, 507, 515, 521, 526, 533, 537)] + [(breath(0.6, 0.4), 525, 0.0)]
# DROP 540: snap, boom, rush up, one shake
CUES += [(mix(crack(1.2), rip(0.6, 0.15)), 540, 0.0), (boom(1.1, 2.0), 540, 0.0), (whoosh(1.6, 0.8, 700), 541, 0.0), (airrush(1.6, 0.5), 543, 0.0)]
# cloud punch + sunrise swell + counter + captions
CUES += [(whoosh(0.6, 0.5, 1200), 554, 0.0), (swell(1.6, 0.5), 556, 0.0), (note(2093, 0.22, 1.6), 558, 0.0), (chime(0.45, 1568), 560, 0.0)] + rollticks(544, 574, 12, 0.12)
CUES += [(pop(0.35), 548, 0.0), (note(784, 0.2, 1.2), 548, 0.0), (pop(0.35), 560, 0.0)]
# loop: push into the flame, roar carries over the cut
CUES += [(whoosh(0.8, 0.45, 800), 575, 0.0), (whoosh(0.5, 0.4, 600), 585, 0.0), (thud(0.3), 552, 0.0)] + [(tick(0.16), f, -0.4) for f in range(3, 200, 11)]
for sig, f, pan in CUES: put(sfx, sig, fs(max(0, f)), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
