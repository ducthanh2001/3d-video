"""SFX for "They couldn't see the risk. So they jumped." (src/episodes/edge, 900 frames = 30 s).
usage: .venv/Scripts/python.exe audio/make_audio_edge.py -> audio/edge/sfx_only.wav
Cue frames come from audio/edge/sfx-cues.json, exported from src/episodes/edge/events.ts (the one time source) by
scripts/_edge_cues.ts. FUNK UNIVERSO is laid by the user from 0:00: its drop (20.28 s) = frame 608 = the camera bursts
through the fog onto the gold."""
import json
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
d2 = (HERE / "make_audio_days2.py").read_text(encoding="utf-8")
exec(d2[: d2.index("\nsfx = np.zeros")])  # synths: shutter crack whoosh thud chunk boom clang swish bounce clunk roar scrape chime swell wave hiss
OUT = HERE / "edge"
OUT.mkdir(exist_ok=True)
data = json.loads((OUT / "sfx-cues.json").read_text(encoding="utf-8"))
LEN = data["frames"]
N = int(round(SR * LEN / FPS))
fs = lambda f: f / FPS
R = np.random.default_rng(7)
sfx = np.zeros((N, 2))


def env_in_out(n, a=0.3, b=0.3):
    t = tt(n); d = n / SR
    return np.minimum(1, t / a) * np.minimum(1, np.maximum(0, (d - t) / b))
def office(g=1.0, dur=None):
    """air conditioning + a far phone + keyboard ticks, under the whole office part"""
    dur = dur or 19.8
    n = int(dur * SR); t = tt(n)
    x = lp(noise(n), 300) * 0.25
    for k in range(int(dur * 6)):
        i = int(R.uniform(0, n - 400)); x[i:i + 300] += bp(noise(300), 2500, 7000) * 0.15 * np.exp(-np.arange(300) / 60)
    return g * x * env_in_out(n, 0.4, 0.6)
def whoosh_down(g=1.0, dur=0.9):
    n = int(dur * SR); t = tt(n); f = 1400 - 1000 * t / dur
    return g * (bp(noise(n), 300, 2500) * np.sin(np.pi * t / dur) * 0.55 + np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.05 * (1 - t / dur))
def step(g=1.0):
    n = int(0.12 * SR); t = tt(n)
    return g * lp(noise(n), 300) * np.exp(-t * 40) * 1.2
def run_steps(g=1.0, dur=1.5, rate=6.5):
    n = int(dur * SR); x = np.zeros(n)
    for k in range(int(dur * rate)):
        s = step(g * (0.8 + 0.2 * (k % 2))); i = int(k / rate * SR); x[i:i + len(s)] += s[: n - i]
    return x
def shout(g=1.0, dur=0.5):
    n = int(dur * SR); t = tt(n); f = 330 + 60 * np.sin(np.pi * t / dur)
    v = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.25 + np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * 0.2
    return g * bp(v + noise(n) * 0.1, 300, 3000) * np.sin(np.pi * t / dur) ** 0.5
def grab(g=1.0):
    n = int(0.25 * SR); t = tt(n)
    return g * bp(noise(n), 1500, 6000) * np.exp(-t * 18) * 0.7
def crumble(g=1.0, dur=1.1):
    n = int(dur * SR); x = lp(noise(n), 900) * 0.2 * env_in_out(n, 0.02, 0.5)
    for k in range(10):
        i = int(R.uniform(0, n - 3000)); x[i:i + 2000] += bp(noise(2000), 800, 5000) * np.exp(-np.arange(2000) / 300) * 0.8
    return g * x
def gasp(g=1.0, dur=0.45):
    n = int(dur * SR); t = tt(n)
    return g * bp(noise(n), 900, 3500) * np.sin(np.pi * t / dur) * 0.6
def wind(g=1.0, dur=2.2):
    n = int(dur * SR); t = tt(n)
    return g * lp(noise(n), 700) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.6 * t)) * env_in_out(n, 0.6, 0.8) * 0.9
def cloth(g=1.0, dur=0.35):
    n = int(dur * SR); t = tt(n)
    return g * bp(noise(n), 2000, 8000) * np.sin(np.pi * t / dur) * 0.4
def throw(g=1.0, dur=0.3):
    n = int(dur * SR); t = tt(n)
    return g * bp(noise(n), 1200, 6000) * np.sin(np.pi * t / dur) * 0.7
def badge_land(g=1.0):
    n = int(0.35 * SR); t = tt(n)
    return g * (bp(noise(n), 1800, 7000) * np.exp(-t * 30) * 0.9 + np.sin(2 * np.pi * 2600 * t) * np.exp(-t * 40) * 0.15)
def skid(g=1.0, dur=0.5):
    n = int(dur * SR); t = tt(n)
    return g * bp(noise(n), 1500, 7000) * (1 - t / dur) * 0.8
def coins(g=1.0, dur=1.6):
    n = int(dur * SR); x = np.zeros(n)
    for k in range(40):
        i = int(R.uniform(0, n - 6000)); f0 = R.uniform(3000, 6500); tk = np.arange(5000) / SR
        x[i:i + 5000] += np.sin(2 * np.pi * f0 * tk) * np.exp(-tk * 40) * 0.12
    return g * x
def cash(g=1.0, dur=3.0):
    """paper notes: many short rustles (thrown fistfuls of banknotes fluttering down)"""
    n = int(dur * SR); x = np.zeros(n)
    for k in range(34):
        L = int(R.uniform(0.08, 0.22) * SR); i = int(R.uniform(0, n - L)); tk = np.arange(L) / SR
        x[i:i + L] += bp(noise(L), R.uniform(1800, 3000), R.uniform(6000, 9000)) * np.sin(np.pi * tk / tk[-1]) ** 2 * 0.22
    return g * x * env_in_out(n, 0.05, 0.4)
def laugh(g=1.0, dur=2.0):
    n = int(dur * SR); t = tt(n); x = np.zeros(n)
    for v in range(4):
        f0 = R.uniform(180, 320); rate = R.uniform(5, 7); ph = R.uniform(0, 6)
        f = f0 * (1 + 0.06 * np.sin(2 * np.pi * 3 * t))
        x += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.maximum(0, np.sin(2 * np.pi * rate * t + ph)) ** 2 * 0.12
    return g * bp(x + noise(n) * 0.02, 200, 3000) * env_in_out(n, 0.1, 0.6)


SYN = {
    "office": lambda: office(0.8), "whoosh_down": lambda: whoosh_down(0.8), "cloth": lambda: cloth(0.7), "chair": lambda: thud(0.35),
    "run": lambda: run_steps(0.7), "shout": lambda: shout(0.6), "grab": lambda: grab(0.8), "shove": lambda: thud(0.7), "crumble": lambda: crumble(0.9),
    "gasp": lambda: gasp(0.7), "thud": lambda: thud(0.7), "wind": lambda: wind(0.8), "throw": lambda: throw(0.8), "badge_land": lambda: badge_land(1.0),
    "skid": lambda: skid(0.9), "silence": lambda: np.zeros(10), "coins": lambda: cash(1.0), "laugh": lambda: laugh(0.9),
    "swell": lambda: swell(2.2, 0.6), "chime": lambda: chime(0.5, 1047),
}
for f, name in data["cues"]:
    put(sfx, SYN[name](), fs(f), pan=float(R.uniform(-0.2, 0.2)))
BURST = [f for f, n in data["cues"] if n == "coins"][0] - 12
put(sfx, boom(1.0, 1.4), fs(BURST))
n = N; tone = lp(noise(n), 400) * 0.015
sfx += np.stack([tone, tone], 1)
a, b = int(fs(592) * SR), int(fs(BURST - 2) * SR)
sfx[a:b] *= np.linspace(1, 0.15, b - a)[:, None]


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
