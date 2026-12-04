"""SFX for "What hits you now will carry you later." v9 (src/episodes/carry, 900 frames = 30 s).
usage: .venv/Scripts/python.exe audio/make_audio_carry.py -> audio/carry/sfx_only.wav
Cue frames come from audio/carry/sfx-cues.json, exported from src/episodes/carry/events.ts (the one time source).
FUNK UNIVERSO is laid by the user from 0:00 of the song: its 808 drop (20.28 s) = frame 608 = the giant red rock launches YOU."""
import json
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
d2 = (HERE / "make_audio_days2.py").read_text(encoding="utf-8")
exec(d2[: d2.index("\nsfx = np.zeros")])  # synths: shutter crack whoosh thud chunk boom clang swish bounce clunk roar scrape chime swell wave hiss
OUT = HERE / "carry"
OUT.mkdir(exist_ok=True)
data = json.loads((OUT / "sfx-cues.json").read_text(encoding="utf-8"))
LEN = data["frames"]
N = int(round(SR * LEN / FPS))
fs = lambda f: f / FPS
R = np.random.default_rng(31)
sfx = np.zeros((N, 2))


def env_in_out(n, a=0.3, b=0.3):
    t = tt(n); d = n / SR
    return np.minimum(1, t / a) * np.minimum(1, np.maximum(0, (d - t) / b))
def roll(g=1.0, dur=1.6):
    """a heavy ball rolling fast: a low rumble with a beat"""
    n = int(dur * SR); t = tt(n)
    return g * lp(noise(n), 160) * (0.7 + 0.3 * np.sin(2 * np.pi * 7 * t)) * 2.2 * env_in_out(n, 0.05, 0.4)
def slow(g=1.0, dur=1.2):
    n = int(dur * SR); t = tt(n)
    return g * lp(noise(n), 120) * (1 - t / dur) * 1.6
def creak(g=1.0, dur=0.7):
    n = int(dur * SR); t = tt(n); f = 140 + 40 * np.sin(2 * np.pi * 2 * t)
    return g * np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * bp(noise(n), 200, 1200) * np.sin(np.pi * t / dur) * 0.3
def slam(g=1.0):
    n = int(0.9 * SR); t = tt(n)
    return g * (lp(noise(n), 200) * np.exp(-t * 6) * 2.4 + bp(noise(n), 800, 4000) * np.exp(-t * 25) * 0.6)
def fall(g=1.0, dur=0.55):
    n = int(dur * SR); t = tt(n); f = 900 - 500 * t / dur
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * (t / dur) * 0.12 + g * bp(noise(n), 600, 3000) * (t / dur) ** 2 * 0.3
def whoosh_up(g=1.0, dur=0.6):
    n = int(dur * SR); t = tt(n)
    return g * bp(noise(n), 900, 5000) * np.sin(np.pi * t / dur) * 0.5
def rise(g=1.0, dur=1.6):
    n = int(dur * SR); t = tt(n)
    return g * bp(noise(n), 500, 6000) * np.sin(np.pi * t / dur) ** 0.6 * 0.6
def step(g=1.0):
    n = int(0.14 * SR); t = tt(n)
    return g * lp(noise(n), 300) * np.exp(-t * 40) * 1.2


SYN = {
    "roll": lambda: roll(0.9), "thud_big": lambda: thud(1.0), "whoosh": lambda: whoosh(0.5, 0.5), "land": lambda: thud(0.5), "slow": lambda: slow(0.7),
    "chime": lambda: chime(0.6, 1568), "creak": lambda: creak(0.8), "step": lambda: step(0.8), "thud": lambda: thud(0.8), "slam": lambda: slam(0.9),
    "fall": lambda: fall(0.9), "whoosh_up": lambda: whoosh_up(0.7), "fall_big": lambda: fall(1.0, 0.6), "silence": lambda: np.zeros(10),
    "slam_big": lambda: slam(1.0), "rise": lambda: rise(0.9), "chime_big": lambda: chime(0.8, 1047), "swell": lambda: swell(2.0, 0.6), "chime_soft": lambda: chime(0.4, 1047),
}
for f, name in data["cues"]:
    put(sfx, SYN[name](), fs(f), pan=float(R.uniform(-0.2, 0.2)))
LAUNCH = [f for f, n in data["cues"] if n == "slam_big"][0]
put(sfx, boom(1.0, 1.6), fs(LAUNCH))
# a soft room tone so the black never sounds dead
n = N; tone = lp(noise(n), 400) * 0.02
sfx += np.stack([tone, tone], 1)
a, b = int(fs(592) * SR), int(fs(LAUNCH - 2) * SR)
sfx[a:b] *= np.linspace(1, 0.2, b - a)[:, None]


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
