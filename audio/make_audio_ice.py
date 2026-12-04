"""SFX for "Effort + Patience = Breakthrough" (src/episodes/ice, 810 frames = 27 s).
usage: .venv/Scripts/python.exe audio/make_audio_ice.py -> audio/ice/sfx_only.wav
Cue frames come from audio/ice/sfx-cues.json, exported from src/episodes/ice/events.ts (the one time source).
FUNK UNIVERSO is laid by the user in YouTube from 0:00 of the song: its 808 drop (20.28 s) = frame 608 = the wall bursting."""
import json
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
d2 = (HERE / "make_audio_days2.py").read_text(encoding="utf-8")
exec(d2[: d2.index("\nsfx = np.zeros")])  # synths: shutter crack whoosh thud chunk boom clang swish bounce clunk roar scrape chime swell wave hiss
OUT = HERE / "ice"
OUT.mkdir(exist_ok=True)
data = json.loads((OUT / "sfx-cues.json").read_text(encoding="utf-8"))
LEN = data["frames"]
N = int(round(SR * LEN / FPS))
fs = lambda f: f / FPS
R = np.random.default_rng(5)
sfx = np.zeros((N, 2))


def ice_hit(g=1.0, bright=1.0):
    """a pick into hard ice: a sharp click, a short crunch, a glassy ring"""
    n = int(0.45 * SR); t = tt(n)
    click = bp(noise(n), 2500, 9000) * np.exp(-t * 70)
    crunch = bp(noise(n), 600, 3000) * np.exp(-t * 22) * 0.6
    ring = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in ((2300 * bright, 18), (3400 * bright, 24))) * 0.12
    return g * (click + crunch + ring) * 0.9
def creak(g=1.0, dur=1.4):
    """ice under strain: a slow, low groan with grit"""
    n = int(dur * SR); t = tt(n); f = 70 + 30 * np.sin(2 * np.pi * 0.7 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * bp(noise(n), 40, 200)) + 0.3 * bp(noise(n), 300, 1200)
    return g * x * np.sin(np.pi * t / dur) ** 2 * 0.5
def shatter(g=1.0, dur=2.2):
    """the wall goes: a deep boom, a wide crackle, a long shower of tinkling shards"""
    n = int(dur * SR); t = tt(n)
    tink = np.zeros(n)
    for _ in range(140):
        i = int(R.uniform(0, n * 0.85)); m = int(0.12 * SR); f = R.uniform(2500, 7000)
        seg = np.sin(2 * np.pi * f * tt(m)) * np.exp(-tt(m) * R.uniform(25, 60)) * R.uniform(0.05, 0.2)
        tink[i:i + m] += seg[: n - i]
    crackle = bp(noise(n), 1500, 8000) * np.exp(-t * 3.5) * 0.7
    return g * (crackle + tink * np.exp(-t * 0.6))
def heartbeat(g=1.0, beats=3, bpm=70):
    out = np.zeros(int((beats * 60 / bpm + 0.5) * SR))
    for k in range(beats):
        for dt, a in ((0.0, 1.0), (0.18, 0.7)):
            s = thud(0.5 * a); i = int((k * 60 / bpm + dt) * SR); out[i:i + len(s)] += s[: len(out) - i]
    return g * out
def fire(g=1.0, dur=0.8):
    n = int(dur * SR); x = np.zeros(n)
    for _ in range(int(dur * 40)):
        i = int(R.uniform(0, n - 400)); x[i:i + 400] += bp(noise(400), 1500, 6000) * np.exp(-tt(400) * 80) * R.uniform(0.1, 0.4)
    return g * (x + lp(noise(n), 600) * 0.15) * np.sin(np.pi * tt(n) / dur)
def breath(g=1.0, dur=1.2):
    n = int(dur * SR); t = tt(n)
    return g * bp(noise(n), 300, 2200) * np.sin(np.pi * t / dur) ** 2 * 0.35
def cup(g=1.0):
    n = int(0.5 * SR); t = tt(n)
    return g * (bp(noise(n), 400, 2500) * np.exp(-t * 18) + lp(noise(n), 900) * np.exp(-t * 6) * 0.4)
def bubble_pop(g=1.0):
    n = int(0.12 * SR); t = tt(n); f = 600 + 900 * t / 0.12
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30) * 0.3
def shiver(g=1.0, dur=1.0):
    n = int(dur * SR); t = tt(n)
    return g * bp(noise(n), 2000, 6000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 14 * t))) * 0.12

def mat_roll(g=1.0, dur=1.1):
    """a foam mat unrolling on ice: a soft brushing slide that slows down, a small flop at the end"""
    n = int(dur * SR); t = tt(n)
    x = bp(noise(n), 200, 1500) * np.exp(-t * 1.6) * 0.5
    end = int(0.95 * SR); x[end:end + int(0.1 * SR)] += lp(noise(int(0.1 * SR)), 300)[: n - end] * np.exp(-tt(int(0.1 * SR)) * 40)[: n - end] * 0.8
    return g * x

SYN = {
    "ice_hit_fast": lambda: ice_hit(0.55, 1.1), "ice_hit": lambda: ice_hit(0.7), "ice_hit_big": lambda: ice_hit(1.0, 0.85),
    "bubble": lambda: bubble_pop(0.8), "pick_drop": lambda: clang(0.45), "shiver": lambda: shiver(0.8, 0.9),
    "fire": lambda: fire(0.7, 0.8), "whoosh": lambda: whoosh(0.5, 0.6), "kneel": lambda: thud(0.5),
    "heartbeat": lambda: heartbeat(0.9, 3, 66), "dive": lambda: whoosh(0.7, 0.9, 900), "creak": lambda: creak(0.9, 1.6),
    "whoosh_out": lambda: whoosh(0.5, 0.6, 1600), "breath": lambda: breath(0.9, 1.2), "crack": lambda: crack(0.9),
    "cup_drop": lambda: cup(0.8), "silence": lambda: np.zeros(10), "burst": lambda: shatter(1.0, 2.4),
    "chime": lambda: chime(0.6, 1568), "steps": lambda: np.zeros(10), "chime_soft": lambda: chime(0.4, 1047),
    "mat": lambda: mat_roll(0.8), "tap": lambda: ice_hit(1.0, 0.8), "lift": lambda: breath(0.7, 0.9), "hop": lambda: thud(0.35),
}
for f, name in data["cues"]:
    put(sfx, SYN[name](), fs(f), pan=float(R.uniform(-0.2, 0.2)))
put(sfx, boom(1.0, 1.6), fs(608))
put(sfx, swell(1.6, 0.5), fs(600))  # the tap at 608 = the drop
# the cave: low wind under everything until the wall goes, then open air
bed_n = int(fs(608) * SR)
wind = lp(noise(bed_n), 500) * 0.06 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.13 * tt(bed_n)))
sfx[:bed_n] += np.stack([wind, wind], 1)
air_n = N - bed_n
air = lp(noise(air_n), 2500) * 0.03 * np.minimum(1, tt(air_n) / 1.0)
sfx[bed_n:] += np.stack([air, air], 1)
# the held breath before the last hit: duck everything 578-606
a, b = int(fs(578) * SR), int(fs(606) * SR)
sfx[a:b] *= np.linspace(1, 0.15, b - a)[:, None]


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
