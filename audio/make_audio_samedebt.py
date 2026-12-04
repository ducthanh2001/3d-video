"""SFX for "SAME DEBT. TWO COUPLES." (src/episodes/samedebt, 600 frames = 20 s). FUNK UNIVERSO from song 0:04: drop 16.0 s = frame 480.
usage: .venv/Scripts/python.exe audio/make_audio_samedebt.py -> audio/samedebt/sfx_only.wav"""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: laugh, pop, strum, engine, splash, applause, roar, boom, crack, thud, clunk, chunk, whoosh, hiss, swell, chime, note...
OUT = HERE / "samedebt"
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


def roll(dur, g=1.0):
    """heavy rock rolling: low rumble + gravel crackle"""
    return mix(rumble(dur, 0.8 * g), 0.4 * rattle(dur, 0.6 * g))
def house_crash(g=1.0):
    return mix(boom(0.8 * g, 1.4), crack(0.9 * g), delay(rattle(1.2, 0.8 * g), 0.05), delay(thud(0.6 * g), 0.12), delay(clunk(0.4 * g), 0.3))
def chunk(g=1.0):
    return mix(crack(0.6 * g), delay(thud(0.3 * g), 0.05), delay(rattle(0.5, 0.35 * g), 0.06))
def coin(g=1.0):
    return mix(note(2637, 0.15 * g, 0.25), note(3520, 0.1 * g, 0.2))

CUES = [(wave(20.0, 0.04), 0, 0.0)]
# frame 0: both rocks rolling down at the couples
CUES += [(roll(1.6, 1.0), 0, -0.1), (roll(1.4, 0.9), 0, 0.1), (whoosh(0.4, 0.3, 900), 0, 0.0)]
# RUN lane: leaps, crash on the home
CUES += [(step(0.7), f, (-0.4 if k % 2 else 0.4)) for k, f in enumerate((10, 14, 18, 22, 26, 30))] + [(breath(0.6, 0.2), 9, -0.2), (breath(0.6, 0.2), 11, 0.3)]
CUES += [(house_crash(1.0), 35, -0.3), (rattle(1.0, 0.5), 45, -0.3), (note(3136, 0.12, 0.3), 38, -0.3)]
# HOLD lane: catch + skid
CUES += [(mix(thud(0.9), grunt(0.8, 0.3)), 14, 0.2), (scrape(1.0, 0.35), 15, 0.2), (scrape(0.5, 0.2), 30, 0.2), (thud(0.3), 45, 0.2)]
CUES += [(breath(0.5, 0.35), f, 0.2) for f in range(50, 118, 16)] + [(pop(0.3), 70, 0.2)]
# blame
CUES += [(pop(0.35), 120, -0.3), (pop(0.35), 150, 0.3)] + [(mix(note(311, 0.16, 0.3), pop(0.15)), f, -0.3) for f in (130, 175, 220, 265, 310, 355, 400)]
# HOLD pushes: chunk breaks + coin chime (debt down)
CUES += [(mix(chunk(0.8), grunt(0.5, 0.2)), f, 0.2) for f in (128, 150, 172, 194, 216, 290, 312, 334, 356)] + [(coin(0.8), f + 2, 0.2) for f in (128, 150, 172, 194, 216, 290, 312, 334, 356)]
# alone attempts (RUN), slip + I GOT YOU (HOLD)
CUES += [(scrape(0.5, 0.15), 222 - 7, -0.3), (scrape(0.5, 0.15), 255, 0.3), (breath(0.6, 0.3), 248, -0.3), (breath(0.6, 0.3), 283, 0.3)]
CUES += [(scrape(0.3, 0.2), 222, 0.2), (thud(0.6), 231, 0.2), (pop(0.35), 232, 0.2), (breath(0.8, 0.3), 240, 0.2), (breath(0.8, 0.3), 262, 0.2), (grunt(0.7, 0.3), 280, 0.2)]
# walk away (RUN)
CUES += [(step(0.35), f, (-0.5 if k % 2 else 0.5)) for k, f in enumerate(range(302, 360, 9))]
# HOSPITAL BILL
CUES += [(roll(0.8, 0.6), 362, 0.3), (mix(clang(0.4), thud(0.8), sting(0.6)), 380, 0.2), (scrape(0.8, 0.3), 381, 0.2), (grunt(1.0, 0.35), 383, 0.2), (pop(0.35), 362, 0.3)]
# silence: heartbeat, look, nod
CUES += [(heart(1.0), f, 0.0) for f in (434, 452, 470)] + [(breath(0.5, 0.3), 445, 0.2), (scrape(0.1, 0.12), 466, 0.2)]
# DROP 480: final push over the crest, crumble into gold, house lights, hug
CUES += [(boom(0.9, 2.0), 480, 0.0), (grunt(1.2, 0.4), 480, 0.2), (chunk(1.0), 486, 0.2), (coin(1.2), 486, 0.2), (whoosh(0.8, 0.4, 900), 482, 0.2)]
CUES += [(roll(0.6, 0.6), 490, 0.4), (hiss(1.2, 0.25), 495, 0.3), (firework(0.4), 497, 0.3), (chime(0.5, 1568), 500, 0.2), (note(2093, 0.25, 1.6), 505, 0.2), (swell(2.0, 0.35), 495, 0.0)]
CUES += [(clunk(0.15), f, 0.3) for f in (505, 510, 515)] + [(breath(0.6, 0.5), 520, 0.2)]
# typed caption (typewriter clicks)
CUES += [(tick(0.18), int(510 + k * 30 / 27), 0.0) for k in range(27)] + [(tick(0.18), int(540 + k * 28 / 13), 0.0) for k in range(13)]
# loop tail: a new rock starts rolling
CUES += [(whoosh(0.4, 0.3, 900), 556, 0.0), (thud(0.7), 570, 0.0), (roll(1.0, 0.6), 572, 0.0)]
for sig, f, pan in CUES: put(sfx, sig, fs(max(0, f)), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
