"""SFX for "What hits you now will carry you later." (src/episodes/hits, 900 frames = 30 s).
usage: .venv/Scripts/python.exe audio/make_audio_hits.py -> audio/hits/sfx_only.wav
Cue frames come from audio/hits/sfx-cues.json, exported from src/episodes/hits/events.ts (the one time source).
FUNK UNIVERSO is laid by the user from 0:00 of the song: its 808 drop (20.28 s) = frame 608 = YOU stands up on the wave."""
import json
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
d2 = (HERE / "make_audio_days2.py").read_text(encoding="utf-8")
exec(d2[: d2.index("\nsfx = np.zeros")])  # synths: shutter crack whoosh thud chunk boom clang swish bounce clunk roar scrape chime swell wave hiss
OUT = HERE / "hits"
OUT.mkdir(exist_ok=True)
data = json.loads((OUT / "sfx-cues.json").read_text(encoding="utf-8"))
LEN = data["frames"]
N = int(round(SR * LEN / FPS))
fs = lambda f: f / FPS
R = np.random.default_rng(23)
sfx = np.zeros((N, 2))
SC = data["scenes"]


def env_in_out(n, a=0.3, b=0.3):
    t = tt(n); d = n / SR
    return np.minimum(1, t / a) * np.minimum(1, np.maximum(0, (d - t) / b))
def wave_build(g=1.0, dur=2.6):
    n = int(dur * SR); t = tt(n)
    return g * lp(noise(n), 700) * (t / dur) ** 1.6 * 1.6 * env_in_out(n, 0.05, 0.2)
def crash(g=1.0, dur=2.2):
    n = int(dur * SR); t = tt(n)
    return g * (lp(noise(n), 1800) * np.exp(-t * 1.8) * 1.8 + bp(noise(n), 2000, 9000) * np.exp(-t * 3.5) * 0.6 + lp(noise(n), 90) * np.exp(-t * 3) * 2.5)
def plunge(g=1.0, dur=1.2):
    n = int(dur * SR); t = tt(n)
    return g * lp(noise(n), 380) * np.exp(-t * 2.2) * 1.4
def bubbles(g=1.0, dur=1.6):
    n = int(dur * SR); x = np.zeros(n)
    for _ in range(26):
        i = int(R.uniform(0, n * 0.9)); m = int(0.06 * SR); f0 = R.uniform(400, 1200)
        seg = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 2 * tt(m) / 0.06)) / SR) * np.exp(-tt(m) * 50) * R.uniform(0.1, 0.3)
        x[i:i + m] += seg[: n - i]
    return g * lp(x, 1500)
def surface(g=1.0):
    n = int(0.5 * SR); t = tt(n)
    return g * bp(noise(n), 500, 4000) * np.exp(-t * 9) * 0.9
def splash_s(g=1.0):
    n = int(0.4 * SR); t = tt(n)
    return g * bp(noise(n), 800, 6000) * np.exp(-t * 12) * 0.7
def bubble_pop(g=1.0, lo=600):
    n = int(0.12 * SR); t = tt(n); f = lo + 900 * t / 0.12
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30) * 0.3
def hammer(g=1.0):
    n = int(0.25 * SR); t = tt(n)
    return g * (bp(noise(n), 1200, 5000) * np.exp(-t * 60) * 1.2 + np.sin(2 * np.pi * 220 * t) * np.exp(-t * 30) * 0.4)
def creak(g=1.0, dur=0.5):
    n = int(dur * SR); t = tt(n); f = 180 + 60 * np.sin(2 * np.pi * 3 * t)
    return g * np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * bp(noise(n), 300, 1500) * np.sin(np.pi * t / dur) * 0.25
def whoosh_rise(g=1.0, dur=1.6):
    n = int(dur * SR); t = tt(n)
    return g * bp(noise(n), 400, 3000) * (t / dur) ** 1.2 * 0.8 * env_in_out(n, 0.05, 0.3)
def buzz(g=1.0, dur=0.5):
    n = int(dur * SR); t = tt(n)
    return g * np.sign(np.sin(2 * np.pi * 120 * t)) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 9 * t))) * 0.08
def thunder(g=1.0, dur=2.6):
    n = int(dur * SR); t = tt(n)
    return g * (bp(noise(n), 800, 5000) * np.exp(-t * 16) * 0.9 + lp(noise(n), 110) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.7 * t)) * np.exp(-t * 1.5) * 3.0)
def stone_tap(g=1.0):
    n = int(0.3 * SR); t = tt(n)
    return g * (bp(noise(n), 1000, 4000) * np.exp(-t * 45) + lp(noise(n), 400) * np.exp(-t * 30)) * 0.6
def gasp(g=1.0):
    out = np.zeros(int(1.0 * SR))
    for k in range(6):
        n = int(0.4 * SR); s = bp(noise(n), 500 + k * 120, 2600) * np.sin(np.pi * tt(n) / 0.4) * 0.25
        i = int(R.uniform(0, 0.4) * SR); out[i:i + n] += s[: len(out) - i]
    return g * out
def wave_roar(g=1.0, dur=2.6):
    n = int(dur * SR)
    return g * (lp(noise(n), 900) * 1.3 + bp(noise(n), 2000, 7000) * 0.3) * env_in_out(n, 0.2, 0.6)


SYN = {
    "wave_build": lambda: wave_build(0.9), "crash": lambda: crash(1.0), "plunge": lambda: plunge(0.9), "bubbles": lambda: bubbles(0.8),
    "surface": lambda: surface(0.8), "splash_s": lambda: splash_s(0.8), "bubble": lambda: bubble_pop(0.8), "bubble_low": lambda: bubble_pop(0.9, 320),
    "chime_soft": lambda: chime(0.4, 1047), "chime": lambda: chime(0.6, 1568), "hammer": lambda: hammer(0.8), "creak": lambda: creak(0.8),
    "clunk": lambda: clunk(0.7), "whoosh_rise": lambda: whoosh_rise(0.8), "buzz": lambda: buzz(1.0), "swell": lambda: swell(1.6, 0.5),
    "thunder": lambda: thunder(0.9), "scrape": lambda: scrape(0.6, 0.5), "stone_tap": lambda: stone_tap(0.7), "silence": lambda: np.zeros(10),
    "burst": lambda: whoosh(0.9, 1.4, 1800), "roar": lambda: wave_roar(0.9, 2.6), "whoosh": lambda: whoosh(0.6, 0.7), "gasp": lambda: gasp(0.8),
}
for f, name in data["cues"]:
    put(sfx, SYN[name](), fs(f), pan=float(R.uniform(-0.2, 0.2)))
POP = [f for f, n in data["cues"] if n == "burst"][0]
put(sfx, boom(1.0, 1.6), fs(POP))


def bed(a, b, sig_fn, g):
    """a background bed from frame a to b with soft edges"""
    n = int((fs(b) - fs(a)) * SR); x = sig_fn(n) * g * env_in_out(n, 0.25, 0.25)
    i = int(fs(a) * SR); sfx[i:i + n] += np.stack([x, x], 1)[: N - i]


surf = lambda n: lp(noise(n), 1200) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.15 * tt(n)))
bed(SC["sea1"][0], 98, surf, 0.08)
bed(98, 150, lambda n: lp(noise(n), 250), 0.12)  # under water
bed(150, SC["sea1"][1], surf, 0.08)
bed(SC["village"][0], SC["village"][1], lambda n: lp(noise(n), 500) * 1.4 + bp(noise(n), 2000, 9000) * 0.5, 0.08)  # wind + rain
bed(SC["cliff"][0], SC["cliff"][1], lambda n: bp(noise(n), 300, 1600) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.2 * tt(n))), 0.05)  # dry wind
bed(SC["sea2"][0], LEN, surf, 0.08)
# the held breath before the drop
a, b = int(fs(592) * SR), int(fs(POP - 2) * SR)
sfx[a:b] *= np.linspace(1, 0.2, b - a)[:, None]


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
