"""SFX for "THEY CUT HIS ROPES." (src/episodes/cutropes, 690 frames = 23 s). FUNK UNIVERSO from song 0:02: drop 18.0 s = frame 540.
usage: .venv/Scripts/python.exe audio/make_audio_cutropes.py -> audio/cutropes/sfx_only.wav"""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: laugh, pop, strum, engine, splash, applause, roar, boom, crack, thud, clunk, chunk, whoosh, hiss, swell, chime, note...
OUT = HERE / "cutropes"
OUT.mkdir(exist_ok=True)
LEN = 690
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

def saw(a, b, rate=12, g=0.35, pan=-0.3):  # knife sawing a rope: back-and-forth rasps
    return [(scrape(g, 0.11), f, pan) for f in range(a, b, rate)]


CUES = [(wave(23.0, 0.035), 0, 0.0), (hum(23.0, 0.03, 52), 0, 0.0)]  # night wind + abyss drone
# boss saws JOB 0-138, snap, the twist lift
CUES += saw(6, 136, 6, 0.3, -0.45) + [(pop(0.3), 8, 0.4), (pop(0.3), 75, -0.4)]
CUES += [(mix(crack(1.0), rip(0.5, 0.12)), 138, -0.3), (whoosh(0.4, 0.4, 800), 139, 0.2), (creak(0.5, 0.45), 141, 0.4), (boing(0.25, 0.4), 140, 0.4)]
CUES += [(pop(0.3), 152, -0.4), (note(330, 0.12, 0.8), 152, 0.0)]  # HUH?
# ex shoves boss, saws LOVE, snap, lift
CUES += [(mix(thud(0.5), grunt(0.4, 0.2)), 211, -0.4), (step(0.4), 215, -0.4), (step(0.4), 220, -0.4), (step(0.4), 226, -0.4), (pop(0.3), 222, -0.3)] + saw(242, 298, 6, 0.3, -0.35)
CUES += [(mix(crack(1.0), rip(0.5, 0.12)), 300, -0.2), (whoosh(0.4, 0.45, 850), 301, 0.2), (creak(0.5, 0.5), 303, 0.4), (boing(0.25, 0.45), 302, 0.4)]
# fake friends: snicker, rush, saw hard, phone clicks
CUES += [(laugh(0.3, 1.2), 160, -0.5), (laugh(0.3, 1.0), 260, -0.5)] + [(step(0.35), f, -0.3) for f in (332, 337, 342)] + [(pop(0.3), 348, -0.2), (laugh(0.35, 1.2), 352, -0.4)]
CUES += saw(355, 534, 5, 0.34, -0.2) + [(tick(0.15), f, -0.5) for f in (360, 395, 430)]
# the clue: pilot flame flicker, YOU's WAIT
CUES += [(sizzle(1.2, 0.15), 430, 0.4), (pop(0.3), 440, 0.4), (breath(0.5, 0.4), 450, 0.4)]
# SILENCE: heartbeat + fibre pops, they lean over grinning
CUES += [(heart(1.0), f, 0.0) for f in (494, 512, 530)] + [(tick(0.28), f, -0.1) for f in (498, 505, 511, 516, 520, 524, 527, 530, 532)] + [(laugh(0.15, 0.8), 500, -0.4)]
# 534 last snap, then IGNITION at the drop 540: burner roar + boom + flash
CUES += [(mix(crack(1.1), rip(0.6, 0.15)), 534, -0.1), (whoosh(0.3, 0.3, 900), 535, 0.2)]
CUES += [(roar(4.5, 0.6), 540, 0.3), (hiss(4.0, 0.35), 540, 0.3), (boom(1.1, 2.2), 540, 0.0), (rumble(3.0, 0.4), 541, 0.2), (swell(2.0, 0.45), 542, 0.0)]
# they fall back
CUES += [(mix(thud(0.5), gasp(0.5)), f, -0.4) for f in (553, 557, 561, 565)] + [(clink(0.3), 583, -0.4)]
# rise + dawn + captions
CUES += [(airrush(2.5, 0.4), 556, 0.0), (note(2093, 0.22, 1.8), 560, 0.0), (chime(0.45, 1568), 562, 0.0), (pop(0.35), 549, 0.0), (pop(0.35), 594, 0.0), (note(784, 0.2, 1.4), 594, 0.0)]
# loop whip back to frame 0 (saw resumes at 0)
CUES += [(whoosh(0.5, 0.5, 700), 675, 0.0), (whoosh(0.15, 0.4, 1400), 684, 0.0), (whoosh(0.6, 0.3, 600), 34, 0.0), (whoosh(0.9, 0.3, 500), 540, 0.0)] + [(tick(0.12), f, 0.5) for f in range(330, 420, 15)] + [(pop(0.25), f, 0.0) for f in (150, 210, 330)]
for sig, f, pan in CUES: put(sfx, sig, fs(max(0, f)), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
