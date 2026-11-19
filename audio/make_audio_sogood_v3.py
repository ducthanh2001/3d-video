"""SFX for "Be so good" v3 (src/episodes/sogood/Film3.tsx, segments in rise3.ts). Reuses the synths of make_audio_sogood.py.
usage: .venv/Scripts/python.exe audio/make_audio_sogood_v3.py -> audio/sogood/sfx_only_v3.wav
FUNK UNIVERSO is laid by the user from 0:00 (its 808 drop = frame 608 = the arena lights)."""
import json
import pathlib
import re

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
base = (HERE / "make_audio_sogood.py").read_text(encoding="utf-8")
exec(base[: base.index("\nsfx = np.zeros")])  # the synths and helpers only

src = (HERE.parent / "src" / "episodes" / "sogood" / "rise3.ts").read_text(encoding="utf-8")
SEG = {m[0]: {"start": int(m[1]), "len": int(m[2]), "map": json.loads(m[3])}
       for m in re.findall(r'\{ id: "(\w+)", start: (\d+), len: (\d+), map: (\[.*?\]\]) \}', src)}
LEN = int(re.search(r"RISE3_LEN = (\d+)", src)[1])
N = int(round(SR * LEN / FPS))


def at(seg, local):
    """absolute out frame where the scene's own frame `local` is shown"""
    s = SEG[seg]; m = s["map"]
    for a, b in zip(m, m[1:]):
        if local <= b[1]: return s["start"] + a[0] + (local - a[1]) / (b[1] - a[1]) * (b[0] - a[0])
    return s["start"] + m[-1][0] + (local - m[-1][1])
def court(local):
    """the court is first seen through the sofa window (sofa frame = court frame + 134)"""
    return at("court", local) if local >= -16 else at("sofa", local + 134)
fs = lambda f: f / FPS


def thud(g=1.0):
    n = int(0.35 * SR); t = tt(n)
    return g * (np.sin(2 * np.pi * np.cumsum(70 + 60 * np.exp(-t * 30)) / SR) * env(n, 0.001, 0.12, 5) + 0.3 * bp(noise(n), 200, 1500) * env(n, 0.0005, 0.03, 5))
def chunk(g=1.0):
    n = int(0.2 * SR); t = tt(n)
    return g * (bp(noise(n), 400, 2500) * env(n, 0.0003, 0.02, 5) + 0.6 * np.sin(2 * np.pi * np.cumsum(180 + 100 * np.exp(-t * 60)) / SR) * env(n, 0.0005, 0.05, 5))
def boom(g=1.0, dur=1.0):
    n = int(dur * SR); t = tt(n)
    return g * (np.sin(2 * np.pi * np.cumsum(38 + 70 * np.exp(-t * 9)) / SR) * env(n, 0.002, dur * 0.5, 4) + 0.25 * lp(noise(n), 900) * env(n, 0.001, 0.08, 5))
def clang(g=1.0):
    """a ball off the steel rim"""
    n = int(0.7 * SR); t = tt(n)
    x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in ((523, 1, 7), (1187, 0.6, 9), (1873, 0.4, 12), (2711, 0.25, 15)))
    return g * (0.6 * x + 0.5 * thud(1.0)[:n] if n <= int(0.35 * SR) else 0.6 * x + np.pad(0.5 * thud(1.0), (0, n - int(0.35 * SR))))
def swish(g=1.0):
    n = int(0.3 * SR); t = tt(n)
    return g * bp(noise(n), 2500, 9000) * np.sin(np.pi * t / 0.3) ** 2 * 0.8
def bounce(g=1.0):
    n = int(0.18 * SR); t = tt(n)
    return g * (np.sin(2 * np.pi * np.cumsum(120 + 80 * np.exp(-t * 50)) / SR) * env(n, 0.0005, 0.06, 5) + 0.3 * bp(noise(n), 300, 2000) * env(n, 0.0003, 0.01, 5))
def clunk(g=1.0):
    """a floodlight bank switching on"""
    n = int(0.3 * SR)
    return g * (thud(1.0)[:n] * 0.8 + bp(noise(n), 1500, 6000) * env(n, 0.0002, 0.01, 5))
def buzzer(g=1.0, dur=0.9):
    n = int(dur * SR); t = tt(n)
    x = np.sign(np.sin(2 * np.pi * 196 * t)) + 0.5 * np.sign(np.sin(2 * np.pi * 247 * t))
    return g * lp(x, 2500) * np.minimum(1, t / 0.01) * np.minimum(1, (dur - t) / 0.05) * 0.25
def roar(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    x = bp(noise(n), 300, 3500) * (0.7 + 0.3 * np.sin(2 * np.pi * 1.3 * t)) + 0.4 * bp(noise(n), 900, 2200) * (0.5 + 0.5 * np.sin(2 * np.pi * 3.1 * t))
    return g * x * np.minimum(1, t / 0.25) * np.minimum(1, (dur - t) / 0.4)


sfx = np.zeros((N, 2))
# 1 the juggler: night street, then the shutters of the phones
put(sfx, fades(street(fs(SEG["truck"]["start"]) + 0.1, 0.35), 0.0, 0.1), 0)
rr = np.random.default_rng(3)
for k, f in enumerate([80, 86, 90, 95, 99, 104, 108, 112, 117, 120, 125, 129, 133, 138, 142, 147, 151, 156, 160]):
    put(sfx, shutter(0.85), fs(f + rr.integers(0, 3)), pan=(-0.5 if k % 2 else 0.5))
put(sfx, whoosh(0.32, 0.9, 3500), fs(SEG["truck"]["start"]) - 0.22)
# 2 truck: the bumper, the doubter on the kerb; out on a white flash
put(sfx, thud(1.0), fs(at("truck", 76)))
put(sfx, thud(0.6), fs(at("truck", 91)), pan=-0.3)
# 3 chop: three bites, the crack on the flip, the pile racing up, TALENT's phone on the ground
for k, l in enumerate((19, 38, 57)): put(sfx, chunk(0.7 + 0.1 * k), fs(at("chop", l)), pan=0.15)
put(sfx, crack(1.1), fs(at("chop", 76)), pan=0.1)
for l in (95, 105, 113, 119, 122, 125): put(sfx, crack(0.45), fs(at("chop", l)), pan=0.1)
put(sfx, bounce(0.5), fs(at("chop", 137)), pan=-0.2)
# 4 sofa: silence; through the window
put(sfx, whoosh(0.5, 0.8), fs(at("sofa", 63)) + 0.05)
# 5 court: misses in the dark, the lights (the drop), the buzzer while the ball flies, the swish, the crowd
for c in (-60, -30, 0):
    hit = court(c + 32)
    if c < 0: put(sfx, clang(0.7), fs(hit), pan=0.4); put(sfx, bounce(0.5), fs(hit + 14), pan=0.1)
    else: put(sfx, swish(0.6), fs(hit), pan=0.4)
L0 = court(40)
put(sfx, boom(1.0, 1.2), fs(L0))
for k in range(4): put(sfx, clunk(0.8), fs(court(40 + 2 * k)), pan=(-0.6, -0.2, 0.2, 0.6)[k])
put(sfx, buzzer(0.6), fs(court(46)))
SW = court(66)
put(sfx, swish(1.2), fs(SW), pan=0.35)
put(sfx, boom(0.7, 0.9), fs(SW))
put(sfx, roar(fs(LEN - SW), 0.9), fs(SW))
for k, d in enumerate(range(4, int(LEN - SW), 6)): put(sfx, shutter(0.6), fs(SW + d + rr.integers(0, 3)), pan=(-0.6 if k % 2 else 0.6))

def norm(x, p=0.9): m = np.max(np.abs(x)); return x * p / m if m else x
y = norm(sfx, 0.8)
y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
y = np.tanh(y / db(-3)) * db(-3)
sf.write(OUT / "sfx_only_v3.wav", y.astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only_v3.wav {len(y) / SR:.3f}s  lights {L0:.1f}  swish {SW:.1f}")
