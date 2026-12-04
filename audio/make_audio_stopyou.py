"""SFX for "WHAT WILL STOP YOU?" (src/episodes/stopyou, 840 frames = 28 s). FUNK UNIVERSO from song 0:00: drop 20.0 s = frame 600.
usage: .venv/Scripts/python.exe audio/make_audio_stopyou.py -> audio/stopyou/sfx_only.wav"""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: laugh, pop, strum, engine, splash, applause, roar, boom, crack, thud, clunk, chunk, whoosh, hiss, swell, chime, note...
OUT = HERE / "stopyou"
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

CUES = [(wave(28.0, 0.05), 0, 0.0), (hum(5.0, 0.4), 450, 0.2), (hum(4.0, 1.0, 110), 600, 0.0), (hum(4.0, 0.5, 165), 600, 0.0)]
# FEAR
CUES += [(rattle(1.3, 0.8), 0, -0.1), (rumble(1.5, 0.6), 0, 0.0), (whoosh(0.4, 0.3, 1200), 0, 0.0)]
CUES += [(mix(thud(0.6), scrape(0.25, 0.15)), 24, 0.0), (scrape(0.3, 0.12), 25, 0.0), (clap(0.5), 30, 0.0), (thud(0.35), 34, 0.0), (thud(0.3), 42, 0.0), (scrape(0.15, 0.1), 46, 0.0), (pop(0.3), 30, 0.1)]
CUES += [(step(0.8), int(52 + 13.5 * k), 0.0) for k in range(8)]
# EXCUSES
CUES += [(thud(0.35), 132, 0.2), (airrush(0.7, 0.7), 140, 0.2), (boing(0.9), 150, 0.2), (whoosh(0.2, 0.3, 1500), 160, 0.1), (mix(thud(0.4), whoosh(0.15, 0.2, 800)), 166, 0.0), (creak(1.3, 0.6), 171, 0.0)]
CUES += [(pop(0.3), 170, 0.0), (pop(0.3), 205, 0.0), (breath(0.9, 0.2), 228, 0.0), (breath(0.7, 0.25), 231, 0.0), (rip(1.0, 0.25), 238, 0.0), (hiss(0.3, 0.2), 239, 0.0), (pop(0.35), 238, 0.0)]
CUES += [(hit(1.1), 245, 0.1), (sting(0.8), 245, 0.1), (whoosh(0.7, 0.35, 900), 245, 0.3), (mix(thud(0.6), hiss(0.4, 0.15)), 269, 0.4), (thud(0.25), 257, 0.0)] + [(step(0.8), f, 0.0) for f in (260, 266)]
# THEM
CUES += [(step(0.5), f, -0.3) for f in (250, 256, 262, 268)] + [(rip(0.4, 0.12), 274, -0.1), (scrape(2.8, 0.06), 278, -0.1)]
CUES += [(step(1.2), f, 0.0) for f in (290, 311, 332, 353)] + [(breath(0.7, 0.4), f, 0.0) for f in range(292, 362, 16)]
CUES += [(pop(0.3), 280, -0.2), (pop(0.3), 318, -0.2), (pop(0.35), 350, 0.1), (scrape(0.15, 0.2), 365, -0.2), (thud(0.4), 370, -0.3), (thud(0.4), 372, -0.25)] + [(step(0.8), int(372 + 13.5 * k), 0.0) for k in range(2)]
# FAILED stamps
SL = [398, 428, 455, 478, 498, 515, 529, 540]
CUES += [(whoosh(0.15, 0.35, 1400), f - 5, 0.0) for f in SL] + [(stamp(1.0 if f in (398, 529, 540) else 0.75), f, 0.0) for f in SL] + [(tick(0.25), f + 1, 0.0) for f in SL]
CUES += [(breath(0.6, 0.6), 401, 0.0)] + [(breath(0.5, 0.2), f + 4, 0.0) for f in SL[1:]] + [(pop(0.35), f, 0.1) for f in (432, 480, 516)] + [(whoosh(0.3, 0.3, 900), 543, 0.0)]
# silence
CUES += [(step(0.35), f, 0.2) for f in (548, 558)] + [(whisper(1.35, 1.0), 555, 0.2)] + [(heart(1.0), f, 0.0) for f in (562, 573, 583, 591)] + [(breath(0.6, 0.35), 588, 0.0), (step(0.6), 597, 0.0)]
# DROP
CUES += [(boom(1.0, 2.2), 600, 0.0), (shatter(1.0), 600, 0.0), (clang(0.5), 601, 0.0), (whoosh(0.8, 0.45, 900), 600, 0.0), (hiss(2.5, 0.12), 602, -0.2), (swell(3.5, 0.35), 600, 0.0), (chime(0.45, 1568), 600, 0.0), (note(2093, 0.2, 1.4), 604, 0.0)]
CUES += [(step(0.5), int(620 + 16 * k), 0.0) for k in range(8)] + [(whoosh(3.8, 0.12, 600), 628, 0.0), (pop(0.35), 755, 0.0), (note(392, 0.25, 0.8), 755, 0.0), (whoosh(1.9, 0.2, 900), 752, 0.0)]
CUES += [(step(0.8), int(760 + 11 * k), 0.0) for k in range(5)]
# loop tail into frame 0
CUES += [(crack(0.7), 814, 0.0), (rumble(0.5, 0.5), 824, 0.0), (rattle(0.4, 0.6), 824, -0.1), (breath(0.8, 0.2), 830, 0.0), (whoosh(0.25, 0.2, 2000), 818, 0.0), (whoosh(0.3, 0.3, 1200), 832, 0.0)]
for sig, f, pan in CUES: put(sfx, sig, fs(f), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
