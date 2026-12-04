"""SFX for "HARD WORK BEATS TALENT" karate final (src/episodes/karate, 840 frames = 28 s). FUNK UNIVERSO from song 0:00: drop 20.0 s = frame 600.
usage: .venv/Scripts/python.exe audio/make_audio_karate.py -> audio/karate/sfx_only.wav"""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: laugh, pop, strum, engine, splash, applause, roar, boom, crack, thud, clunk, chunk, whoosh, hiss, swell, chime, note...
OUT = HERE / "karate"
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

CUES = [(wave(28.0, 0.05), 0, 0.0)]
# frame-0 slow-mo heel hit (loop seam continues from 839)
CUES += [(hit(1.0, slow=True), 0, 0.1), (hiss(0.25, 0.2), 1, 0.1), (clunk(0.3), 4, -0.2), (note(988, 0.15, 0.15), 4, -0.2), (crowd(1.0, 0.5), 0, 0.0)]
CUES += [(whoosh(0.2, 0.3, 1800), 9, -0.2), (gisnap(0.8), 12, -0.2), (thud(0.25), 16, -0.2), (squeak(0.6), 14, 0.2), (squeak(0.6), 24, 0.2)]
# footwork
CUES += [(squeak(0.4), f, (-0.2 if f % 2 else 0.2)) for f in (20, 28, 36, 44, 56, 80, 86)] + [(scrape(0.12, 0.15), f, -0.1) for f in (37, 46, 62, 86)] + [(scrape(0.15, 0.3), f, 0.2) for f in (49, 70)]
# combo
CUES += [(whoosh(0.1, 0.3, 3000), 37, -0.1), (block(0.8), 40, 0.1), (gisnap(0.7), 40, -0.1)]
CUES += [(whoosh(0.1, 0.35, 3000), 46, -0.1), (hit(0.8), 49, 0.1), (laugh(0.15, 0.5), 50, 0.4)]
CUES += [(pop(0.3), 58, -0.2)]
CUES += [(whoosh(0.12, 0.25, 2000), 66, -0.1), (whoosh(0.1, 0.35, 2600), 68, 0.0), (hit(1.0), 70, 0.1), (gisnap(0.9), 71, 0.1), (crowd(0.8, 0.5), 70, 0.0)]
CUES += [(scrape(0.4, 0.3), 92, 0.0), (hit(0.6), 98, 0.1), (thud(0.4), 99, 0.1), (crowd(1.4, 0.4), 104, 0.0), (laugh(0.25, 1.0), 108, -0.4)]
# Talent's jumping spin hook kick (slow-mo 138-161)
CUES += [(scrape(0.1, 0.1), 129, -0.1), (hiss(0.12, 0.15), 132, -0.1), (whoosh(0.4, 0.35, 1500), 132, 0.0), (whoosh(0.5, 0.2, 900), 138, 0.0)]
CUES += [(hit(1.1, slow=True), 144, 0.1), (clunk(0.3), 148, -0.2), (note(988, 0.15, 0.15), 148, -0.2), (hiss(0.4, 0.2), 145, 0.1), (crowd(1.2, 0.7), 145, 0.0)]
CUES += [(whoosh(0.45, 0.3, 900), 150, 0.2), (thud(0.8), 163, 0.2), (thud(0.4), 166, 0.2), (thud(0.35), 170, 0.2), (thud(0.3), 172, 0.2), (thud(0.25), 165, -0.2), (squeak(0.3), 167, -0.2), (squeak(0.3), 171, -0.2)]
# it's over + counts + laughter
CUES += [(laugh(0.45, 1.2), 166, -0.3), (laugh(0.35, 1.0), 176, 0.4), (pop(0.3), 174, -0.2), (whistle(0.6, 0.15), 172, 0.3), (count(1.0), 174, 0.3), (count(1.0), 186, 0.3)]
# on-scene rewind + lights off
CUES += [(rewind(0.55, 0.9), 192, 0.0)] + [(clunk(0.35), f, (-0.4 if i % 2 else 0.4)) for i, f in enumerate((195, 197, 199, 202, 204, 206))] + [(whoosh(0.6, 0.25, 900), 197, 0.0), (note(392, 0.2, 1.2), 200, 0.0), (wave(1.5, 0.12), 206, 0.0)]
def rip(g=1.0, dur=0.18):
    """sticky tape pull / tear: crackly high noise burst"""
    n = int(dur * SR); t = tt(n)
    return g * 0.6 * hp(noise(n) * (np.random.default_rng(n + 7).random(n) < 0.35), 2500) * np.minimum(1, t / 0.01) * np.exp(-t / (dur * 0.6))
def bleep(f0=880, g=1.0):
    n = int(0.07 * SR); t = tt(n)
    return g * 0.12 * np.sign(np.sin(2 * np.pi * f0 * t)) * np.exp(-t / 0.05)
def breath(g=1.0, dur=0.3):
    n = int(dur * SR); t = tt(n)
    return g * 0.4 * hp(lp(noise(n), 2500), 400) * np.sin(np.pi * t / dur) ** 2
def plip(g=1.0):
    return note(1800 + 300 * np.random.default_rng(int(g * 1000)).random(), 0.08 * g, 0.08)
# split opens + flashback beat 1 (TALENT top / YOU bottom)
CUES += [(clunk(0.3), 206, 0.0), (whoosh(0.4, 0.2, 1200), 206, 0.0)]
CUES += [(alarm(0.6, 0.8), 210, 0.2), (scrape(0.2, 0.2), 213, 0.2), (breath(0.8, 0.25), 213, 0.2), (thud(0.2), 220, 0.2), (pop(0.3), 220, -0.2), (whoosh(0.15, 0.15, 1500), 224, -0.2)]
CUES += [(rip(0.5, 0.25), f, 0.2) for f in (228, 233, 238, 243)] + [(rip(1.0, 0.12), 252, 0.2), (clunk(0.2), 254, 0.2), (scrape(0.2, 0.15), 255, 0.2), (rain(0.5, 0.15), 258, 0.2)] + [(thud(0.15), f, 0.2) for f in (257, 261, 265)]
# day ticker 222-445 + time-lapse whooshes
CUES += [(tick(0.12), f, 0.0) for f in range(222, 446, 6)] + [(whoosh(0.4, 0.15, 900), f, 0.0) for f in (270, 330, 390)]
# beat 2: snacks/doze (top) + stadium track in the rain (bottom)
CUES += [(crunch(0.6), f, -0.2) for f in (277, 291, 305)] + [(snore(0.7, 0.3), 310, -0.2), (rain(2.0, 0.35), 270, 0.0), (wave(2.0, 0.06), 270, 0.0)]
CUES += [(mix(thud(0.18), 0.4 * splash(0.35, 0.12)), f, 0.2) for f in (271, 278, 286, 293, 314, 321, 328)] + [(breath(0.6, 0.2), f, 0.2) for f in range(272, 330, 10)] + [(tick(0.06), f, 0.0) for f in range(272, 330, 3)]
CUES += [(squeak(0.7), 297, 0.2), (splash(0.6, 0.25), 301, 0.2), (thud(0.35), 301, 0.2), (breath(1.0, 0.25), 302, 0.2), (thud(0.15), 306, 0.2), (thud(0.15), 312, 0.2)]
# beat 3: video games (top) + hard montage (bottom)
CUES += [(bleep(880 if k % 3 else 1320, 0.8), f, -0.2) for k, f in enumerate(range(328, 392, 4))] + [(clunk(0.05), f, -0.2) for f in range(330, 390, 3)] + [(laugh(0.3, 0.6), 336, -0.3), (laugh(0.3, 0.7), 362, -0.3)]
CUES += [(whoosh(0.1, 0.3, 2600), 332, 0.2), (hit(0.7), 334, 0.2), (whoosh(0.1, 0.3, 2600), 339, 0.2), (hit(0.75), 341, 0.2), (scrape(0.3, 0.1), 335, 0.2)] + [(thud(0.3), f, 0.2) for f in (344, 345, 346)]
CUES += [(thud(0.35), f, 0.0) for f in (346, 362, 377)]
CUES += [(breath(0.9, 0.22), f, 0.2) for f in (349, 356)] + [(plip(0.6), int(346 + 2.5 * k), 0.2) for k in range(6)] + [(clunk(0.04 + 0.01 * k), f, 0.2) for k, f in enumerate(range(348, 362, 2))]
CUES += [(mix(whoosh(0.06, 0.25, 4000), 0.5 * clunk(0.15)), f, 0.2) for f in (362, 367.5, 373)] + [(breath(1.0, 0.3), 377, 0.2), (thud(0.6), 385, 0.2), (breath(0.8, 0.35), 385, 0.2), (scrape(0.15, 0.2), 387, 0.2)]
# beat 4: attempts
CUES += [(snore(1.8, 0.3), 396, -0.2)] + [(squeak(0.3), f, 0.2) for f in (386, 389, 392)] + [(breath(0.7, 0.15), 392, 0.2), (whoosh(0.4, 0.3, 1500), 392, 0.2), (thud(0.6), 408, 0.2), (fail(1.0), 408, 0.2)] + [(plip(0.5), f, 0.2) for f in range(420, 448, 7)]
CUES += [(mix(thud(0.3), fail(0.6)), f, 0.3) for f in (411.5, 414.5, 417.5)] + [(tick(0.15), f, 0.0) for f in range(410, 423, 2)]
CUES += [(whoosh(0.45, 0.3, 1500), 424, 0.3), (thud(0.75), 440, 0.3), (fail(1.0), 440, 0.3), (chime(0.45, 784), 444, 0.0), (note(392, 0.25, 1.0), 444, 0.0)]
# back to the present: the get-up
CUES += [(whoosh(0.5, 0.3, 900), 450, 0.0), (crowd(0.5, 0.25), 452, 0.0)] + [(count(1.0), f, 0.3) for f in (458, 488, 520)]
CUES += [(scrape(0.1, 0.2), 460, 0.1), (thud(0.35), 470, 0.1)] + [(hiss(0.25, 0.08), f, 0.1) for f in range(474, 528, 14)] + [(whoosh(0.4, 0.22, 800), f, 0.0) for f in (472, 482, 492, 502)] + [(thud(0.4), 498, 0.1), (whoosh(0.3, 0.2, 1200), 514, 0.1), (gisnap(1.0), 528, 0.1), (pop(0.3), 528, -0.3)]
# near-silence: block, two counters, steps back
CUES += [(heart(1.0), f, 0.0) for f in (551, 563, 575, 587)]
CUES += [(whoosh(0.12, 0.35, 2600), 554, -0.1), (block(1.1), 557, 0.0), (note(1568, 0.12, 0.8), 557, 0.0), (hit(0.9), 563, -0.1), (hit(1.0), 569, -0.1)]
CUES += [(clunk(0.3), 565, 0.2), (note(1318, 0.15, 0.2), 565, 0.2), (clunk(0.3), 571, 0.2), (note(1568, 0.15, 0.2), 571, 0.2), (pop(0.3), 571, -0.3)] + [(swell(0.3, 0.12), f, 0.0) for f in (557, 563, 569)]
CUES += [(squeak(0.5), f, 0.1) for f in (576, 581, 586)] + [(note(784, 0.2, 0.4), 584, 0.0), (pop(0.25), 584, 0.0), (hiss(0.3, 0.15), 591, 0.0), (thud(0.3), 595, 0.1)]
# DROP + KO
CUES += [(boom(0.6, 1.0), 600, 0.0), (whoosh(0.45, 0.4, 900), 600, 0.0), (whoosh(0.3, 0.2, 1500), 604, 0.0), (gisnap(0.6), 606, 0.0)]
CUES += [(hit(1.4, slow=True), 613, 0.0), (boom(1.0, 2.2), 613, 0.0), (crack(0.9), 613, 0.0), (hiss(0.5, 0.2), 614, 0.0), (roar(5.0, 0.55), 613, 0.0), (applause(5.0, 0.5), 616, 0.0)]
CUES += [(clang(0.5), 618, 0.0), (chime(0.4, 1568), 618, 0.0), (whistle(0.8, 0.5), 621, 0.3), (gisnap(0.8), 628, -0.2), (firework(0.4), 627, -0.4), (firework(0.4), 630, 0.4)]
CUES += [(whoosh(0.8, 0.25, 700), 640, -0.2), (thud(0.4), 655, 0.2), (boom(0.4, 0.8), 675, -0.2), (thud(0.7), 675, -0.2), (thud(0.3), 680, -0.2), (clunk(0.25), 675, 0.0)]
CUES += [(thud(0.2), f, 0.0) for f in range(640, 772, 15)]
# celebration
CUES += [(roar(2.8, 0.4), 690, 0.0), (applause(2.8, 0.45), 690, 0.0), (gisnap(0.5), 704, 0.0), (swell(1.0, 0.3), 716, 0.0), (crowd(1.0, 0.5), 716, 0.0), (gisnap(0.6), 742, 0.0), (chime(0.45, 1568), 756, 0.0), (note(2093, 0.2, 0.8), 756, 0.0), (pop(0.25), 746, -0.3)]
# ending + loop
CUES += [(pop(0.3), 772, 0.0), (pop(0.35), 780, 0.0), (note(311, 0.2, 0.4), 780, 0.0), (rewind(0.7, 0.8), 776, 0.0), (wave(1.5, 0.15), 796, 0.0), (whoosh(1.4, 0.35, 700), 796, 0.0), (swell(1.3, 0.3), 800, 0.0)]
for sig, f, pan in CUES: put(sfx, sig, fs(f), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
