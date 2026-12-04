"""SFX for "THEY CALLED IT LUCK." (src/episodes/luck, 720 frames = 24 s). FUNK UNIVERSO from song 0:04: drop 16.0 s = frame 480.
usage: .venv/Scripts/python.exe audio/make_audio_luck.py -> audio/luck/sfx_only.wav"""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: laugh, pop, strum, engine, splash, applause, roar, boom, crack, thud, clunk, chunk, whoosh, hiss, swell, chime, note...
OUT = HERE / "luck"
OUT.mkdir(exist_ok=True)
LEN = 720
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

OPEN = (8, 24, 38, 52)


def hitF(i):
    return 480 if i >= 30 else OPEN[i - 1] if i <= 4 else round(70 + (i - 5) * 350 / 24)


def flightOf(i):
    return 14 if i >= 30 else 20


def isFire(i):
    return 14 <= i <= 19 or i >= 30


CUES = [(wave(24.0, 0.04), 0, 0.0)]
# every normal arrow: bow twang (archers on the LEFT of screen) -> slow flight whoosh -> thunk into rock (right)
for i in range(1, 30):
    h = hitF(i); r = h - flightOf(i); g = 1.0 if i <= 4 else 0.7
    CUES += [(pop(0.15 * g), r, -0.6), (whoosh(0.7, 0.25 * g, 1300), r + 2, -0.2), (mix(thud(0.6 * g), crack(0.3 * g), clunk(0.3 * g)), h, 0.3), (iron(0.08), h + 1, 0.3)]
    if isFire(i):
        CUES += [(sizzle(0.7, 0.35), r + 1, -0.2), (hiss(0.5, 0.12), h, 0.3)]
# opening dodges: jump at 0, land, duck, sidestep, head jerk + LOSER laugh
CUES += [(grunt(0.7, 0.25), 0, 0.2), (whoosh(0.3, 0.3, 900), 1, 0.2), (step(0.6), 16, 0.2), (gasp(0.5), 22, 0.2), (step(0.4), 36, 0.2), (gasp(0.6), 50, 0.2)]
CUES += [(pop(0.35), 10, -0.4), (laugh(0.4, 1.4), 12, -0.5)]
# GIVE UP + graze
CUES += [(pop(0.35), 130, -0.4), (laugh(0.35, 1.3), 132, -0.5), (rip(0.6, 0.15), 155, 0.2), (sting(0.5), 155, 0.2), (grunt(0.7, 0.3), 156, 0.2)]
# fire: torches
CUES += [(mix(strike(0.6), sizzle(0.4, 0.5)), 153, -0.6), (hum(4.5, 0.06, 80), 155, -0.4)]
# snap + fall + catch
CUES += [(mix(crack(1.1), bone(0.6)), 240, 0.2), (gasp(0.9), 241, 0.2), (whoosh(0.5, 0.45, 700), 242, 0.2), (mix(thud(0.7), grunt(0.9, 0.3), creak(0.2, 0.3)), 256, 0.2)]
CUES += [(rumble(4.0, 0.2), 300, -0.3), (swell(4.0, 0.22), 300, 0.0)]
# silence: stuck, final arrow lit, bow creak, heartbeat, slow-mo release
CUES += [(breath(0.6, 0.4), 432, 0.2), (mix(strike(0.5), sizzle(0.8, 0.5)), 438, -0.5), (creak(1.0, 0.5), 452, -0.4), (mix(thud(0.3), scrape(0.2, 0.2)), 445, 0.2)] + [(heart(1.0), f, 0.0) for f in (436, 454, 472)]
CUES += [(mix(pop(0.6), clunk(0.5)), 466, -0.5), (whoosh(0.6, 0.7, 450), 466, -0.2), (sizzle(0.6, 0.4), 467, 0.0), (whoosh(0.2, 0.4, 1500), 474, 0.2), (gasp(0.5), 475, 0.2)]
# DROP 480: final fire arrow impact beside his head
CUES += [(mix(boom(1.1, 2.0), crack(1.0), thud(1.0)), 480, 0.2), (iron(0.7), 480, 0.2), (hiss(0.8, 0.3), 481, 0.2)]
# grab, 360 swing (whooshes at bottom passes), release, flip, landing, trophy
CUES += [(grunt(0.9, 0.3), 482, 0.2), (creak(0.4, 0.4), 484, 0.2), (whoosh(0.4, 0.5, 900), 485, 0.0), (whoosh(0.4, 0.55, 1000), 495, 0.0), (grunt(0.8, 0.3), 499, 0.0)]
CUES += [(whoosh(0.6, 0.45, 1300), 500, 0.0), (thud(0.7), 508, 0.0), (clink(0.5), 516, 0.0), (grunt(0.4, 0.25), 519, 0.0)]
CUES += [(swell(2.0, 0.45), 518, 0.0), (boom(0.6, 1.6), 524, 0.0), (note(2093, 0.25, 1.6), 524, 0.0), (chime(0.5, 1568), 524, 0.0)]
# reveal: gold shimmer climbs the ladder + pull-back whoosh
CUES += [(whoosh(1.0, 0.35, 600), 528, 0.0)] + [(chime(0.13, 1046 + 40 * k), 528 + round(50 * k / 29), 0.2) for k in range(0, 30, 2)] + [(pop(0.4), 536, 0.0), (note(784, 0.2, 1.2), 536, 0.0)]
# JUST LUCKY + caption + loop
CUES += [(pop(0.3), 594, -0.4), (whisper(0.8, 0.3), 596, -0.4), (pop(0.35), 636, 0.0), (note(523, 0.18, 1.0), 636, 0.0)]
CUES += [(whoosh(0.5, 0.45, 700), 702, 0.0), (whoosh(0.15, 0.4, 1400), 714, 0.1)]
for sig, f, pan in CUES: put(sfx, sig, fs(max(0, f)), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
