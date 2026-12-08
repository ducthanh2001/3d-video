"""SFX for "Take the leap. Keep walking." (src/episodes/leap, 843 frames = 28.1 s).
usage: .venv/Scripts/python.exe audio/make_audio_leap.py -> audio/leap/sfx_only.wav
Cue frames come from audio/leap/sfx-cues.json, exported from src/episodes/leap/events.ts (the one time source).
FUNK UNIVERSO is laid by the user in YouTube from 0:01.9 of the song: its 808 drop then lands on frame 551 = YOU bursting out of the fog."""
import json
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
d2 = (HERE / "make_audio_days2.py").read_text(encoding="utf-8")
exec(d2[: d2.index("\nsfx = np.zeros")])  # synths: shutter crack whoosh thud chunk boom clang swish bounce clunk roar scrape chime swell wave hiss
OUT = HERE / "leap"
OUT.mkdir(exist_ok=True)
data = json.loads((OUT / "sfx-cues.json").read_text(encoding="utf-8"))
LEN = data["frames"]
N = int(round(SR * LEN / FPS))
fs = lambda f: f / FPS
R = np.random.default_rng(11)
sfx = np.zeros((N, 2))
CUE = {}
for f, name in data["cues"]:
    CUE.setdefault(name, []).append(f)


def step(g=1.0, bright=1.0):
    """a boot on grass or rock: a short low thump with a little grit"""
    n = int(0.16 * SR); t = tt(n)
    return g * (lp(noise(n), 260) * np.exp(-t * 34) * 1.4 + bp(noise(n), 900, 3500 * bright) * np.exp(-t * 60) * 0.35)
def run_steps(g=1.0):
    out = np.zeros(int(0.22 * SR)); a = step(g); out[: len(a)] += a[: len(out)]
    b = step(g * 0.9); i = int(0.1 * SR); out[i:] += b[: len(out) - i]
    return out
def stone(g=1.0):
    """boots landing on a rock pillar: a knock, a short stony ring"""
    n = int(0.4 * SR); t = tt(n)
    knock = lp(noise(n), 500) * np.exp(-t * 26) * 1.5 + bp(noise(n), 1200, 4200) * np.exp(-t * 55) * 0.5
    ring = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in ((410, 30), (670, 42))) * 0.2
    return g * (knock + ring)
def grunt(g=1.0, f0=150):
    n = int(0.22 * SR); t = tt(n); f = f0 * (1 - 0.3 * t / 0.22)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.4 + bp(noise(n), 400, 1600) * 0.5
    return g * lp(x, 1400) * np.sin(np.pi * t / 0.22) ** 1.5 * 0.5
def breath(g=1.0, dur=1.0):
    n = int(dur * SR); t = tt(n)
    return g * bp(noise(n), 300, 2200) * np.sin(np.pi * t / dur) ** 2 * 0.35
def bubble_pop(g=1.0, lo=600):
    n = int(0.12 * SR); t = tt(n); f = lo + 900 * t / 0.12
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30) * 0.3
def pebbles(g=1.0, dur=0.9):
    n = int(dur * SR); x = np.zeros(n)
    for _ in range(9):
        i = int(R.uniform(0, n * 0.6)); m = int(0.05 * SR)
        x[i:i + m] += bp(noise(m), 1500, 6000) * np.exp(-tt(m) * 90) * R.uniform(0.2, 0.6)
    return g * x
def thunder(g=1.0, dur=2.6):
    n = int(dur * SR); t = tt(n)
    crack_ = bp(noise(n), 800, 5000) * np.exp(-t * 16) * 0.9
    rumble = lp(noise(n), 110) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.7 * t)) * np.exp(-t * 1.5) * 3.0
    return g * (crack_ + rumble)
def fire(g=1.0, dur=6.8):
    n = int(dur * SR); x = lp(noise(n), 500) * 0.1
    for _ in range(int(dur * 16)):
        i = int(R.uniform(0, n - 500)); x[i:i + 500] += bp(noise(500), 1500, 6000) * np.exp(-tt(500) * 80) * R.uniform(0.1, 0.5)
    env = np.minimum(1, tt(n) / 0.5) * np.minimum(1, (dur - tt(n)) / 0.6)
    return g * x * env
def slip(g=1.0):
    n = int(0.5 * SR); t = tt(n)
    return g * (bp(noise(n), 700, 3000) * np.exp(-t * 9) * 0.8 + lp(noise(n), 300) * np.exp(-t * 20) * 1.4)
def voice(g=1.0, dur=0.7, f0=210):
    """a wordless shout: two vowel formants over a falling pitch"""
    n = int(dur * SR); t = tt(n); f = f0 * (1.1 - 0.25 * t / dur)
    src = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR))
    x = bp(src, 500, 1100) + 0.6 * bp(src, 1500, 2600)
    return g * x * np.sin(np.pi * np.minimum(1, t / dur)) ** 0.7 * 0.25
def echo(g=1.0):
    v = voice(1.0, 0.6, 200); out = np.zeros(int(2.2 * SR))
    for k, a in enumerate((0.5, 0.3, 0.17, 0.09)):
        i = int(k * 0.42 * SR); out[i:i + len(v)] += lp(v, 2400 - k * 450)[: len(out) - i] * a
    return g * out
def lapse(g=1.0, dur=2.0):
    """forty years in two seconds: a rising rush with a clock ticking faster and faster"""
    n = int(dur * SR); t = tt(n); x = bp(noise(n), 500, 4000) * (t / dur) ** 2 * 0.35
    k = 0.0
    while k < dur - 0.03:
        i = int(k * SR); m = int(0.02 * SR); x[i:i + m] += np.sin(2 * np.pi * 2400 * tt(m)) * np.exp(-tt(m) * 200) * 0.5
        k += max(0.035, 0.22 * (1 - k / dur))
    return g * x


def chain(g=1.0, n=11, dur=1.25):
    """the pillars lighting up one after another: a run of soft rising pings"""
    out = np.zeros(int((dur + 0.6) * SR))
    for k in range(n):
        c = chime(0.35 + 0.04 * k, 880 * 2 ** (k / 12 * 1.6)); i = int(k * dur / n * SR); out[i:i + len(c)] += c[: len(out) - i]
    return g * out
def gasp(g=1.0):
    n = int(0.35 * SR); t = tt(n)
    return g * bp(noise(n), 600, 3200) * np.sin(np.pi * t / 0.35) ** 0.8 * np.exp(-t * 3) * 0.5


SYN = {
    "run": lambda: run_steps(0.8), "bubble": lambda: bubble_pop(0.8), "bubble_low": lambda: bubble_pop(1.0, 320),
    "whoosh": lambda: whoosh(0.55, 0.6), "stone": lambda: stone(1.0), "stone_soft": lambda: stone(0.55), "grunt": lambda: grunt(0.7),
    "swell_low": lambda: swell(2.4, 0.5), "wind_up": lambda: whoosh(0.6, 1.0, 700), "fire": lambda: fire(0.8, 6.8),
    "scrape": lambda: scrape(0.5, 0.5), "thunder": lambda: thunder(0.9), "rain": lambda: np.zeros(10), "slip": lambda: slip(1.0),
    "pebbles": lambda: pebbles(0.7), "breath": lambda: breath(0.9, 1.0), "silence": lambda: np.zeros(10),
    "burst": lambda: whoosh(0.9, 1.4, 1800), "land_grass": lambda: step(1.1, 0.5), "chime": lambda: chime(0.6, 1568),
    "shout": lambda: voice(1.0, 0.8), "echo": lambda: echo(0.9), "sit": lambda: step(0.6, 0.4), "lapse": lambda: lapse(0.9, 2.0),
    "chime_soft": lambda: chime(0.4, 1047), "chain": lambda: chain(0.8), "gasp": lambda: gasp(0.8),
}
for f, name in data["cues"]:
    put(sfx, SYN[name](), fs(f), pan=float(R.uniform(-0.2, 0.2)))

BURST = CUE["burst"][0]
put(sfx, boom(1.0, 1.6), fs(BURST))
put(sfx, swell(1.4, 0.5), fs(BURST - 8))
# beds: fog wind over the cliff scenes, rain over the storm, open air and birds on the far side
def bed(a, b, sig_fn, g):
    n = int((fs(b) - fs(a)) * SR); x = sig_fn(n) * g
    env = np.minimum(1, tt(n) / 0.4) * np.minimum(1, (n / SR - tt(n)) / 0.4)
    i = int(fs(a) * SR); sfx[i:i + n] += np.stack([x * env, x * env], 1)[: N - i]
wind = lambda n: lp(noise(n), 450) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.11 * tt(n)))
bed(0, CUE["fire"][0] + 4, wind, 0.07)
bed(CUE["fire"][0], CUE["rain"][0] + 6, wind, 0.03)
bed(CUE["rain"][0], BURST, lambda n: bp(noise(n), 1500, 9000) * 0.6 + lp(noise(n), 400) * 1.2, 0.07)
bed(BURST, CUE["echo"][0], lambda n: lp(noise(n), 2500), 0.025)
bed(CUE["echo"][0] - 6, LEN, wind, 0.07)
for k in range(4):  # two birds over the meadow
    n = int(0.16 * SR); t = tt(n); chirp = np.sin(2 * np.pi * np.cumsum(3000 + 1500 * np.sin(2 * np.pi * 14 * t)) / SR) * np.sin(np.pi * t / 0.16) * 0.08
    put(sfx, chirp, fs(BURST + 50 + k * 17), pan=0.4 - 0.25 * k)
# the held breath before the second leap: duck everything from the silence cue to just before the burst
a, b = int(fs(CUE["silence"][0]) * SR), int(fs(BURST - 3) * SR)
sfx[a:b] *= np.linspace(1, 0.25, b - a)[:, None]


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
