"""SFX for "Your idea won't wait." v2 (no voice, the user lays FUNK UNIVERSO under it). Cues come from
src/episodes/idea/events.ts. usage: .venv/Scripts/python.exe audio/make_audio_idea.py -> audio/idea/sfx_only.wav
Sound story: café murmur + two pens; a pull-back whoosh; the idea flies out of a bubble; a pop as each cart part turns real; a till bell on the first sale and
a crowd that grows; in the street each dying idea is a soft fizz; the light cuts swap a ticking clock for an engine; a whoosh
down under the pavement, rain on V1; footsteps, then only a heartbeat over the 2021 napkin; the till rings when HE pays; a low
boom under the last line."""
import pathlib
import re

import numpy as np
import soundfile as sf
from scipy import signal

HERE = pathlib.Path(__file__).resolve().parent
src = (HERE.parent / "src" / "episodes" / "idea" / "events.ts").read_text(encoding="utf-8")
def block(name):
    i0 = src.index(f"export const {name} = {{")
    return {k: int(v) for k, v in re.findall(r"(\w+): (\d+)", src[i0:src.index("};", i0)])}
Q, C = block("Q"), block("C")
FPS, SR = 30, 48000
N = int(round(SR * Q["LEN"] / FPS))
OUT = HERE / "idea"
OUT.mkdir(exist_ok=True)
rng = np.random.default_rng(7)


def tt(n): return np.arange(n) / SR
def db(x): return 10 ** (x / 20)
def f2s(f): return f / FPS
def put(buf, sig, t, g=1.0, pan=0.0):
    if sig.ndim == 1:
        l, r = (np.sqrt(1 - pan) if pan > 0 else 1.0), (np.sqrt(1 + pan) if pan < 0 else 1.0)
        sig = np.stack([sig * l, sig * r], 1)
    i = int(round(t * SR))
    if i >= len(buf) or i + len(sig) <= 0: return
    a, b = max(0, -i), min(len(sig), len(buf) - i)
    buf[i + a:i + b] += g * sig[a:b]
def env(n, a=0.002, d=0.2, k=4.0):
    t = tt(n); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * k / max(d, 1e-4))
def lp(x, fc, o=2): return signal.sosfilt(signal.butter(o, fc, "low", fs=SR, output="sos"), x)
def hp(x, fc, o=2): return signal.sosfilt(signal.butter(o, fc, "high", fs=SR, output="sos"), x)
def bp(x, lo, hi, o=2): return signal.sosfilt(signal.butter(o, [lo, hi], "band", fs=SR, output="sos"), x)
def noise(n): return rng.standard_normal(n)
def fit(x, n): return x[:n] if len(x) >= n else np.pad(x, (0, n - len(x)))
def fades(x, a=0.2, b=0.3):
    n = len(x); t = tt(n); d = n / SR; return x * np.minimum(1, t / a) * np.minimum(1, (d - t) / b)


def thud(g=1.0):
    n = int(0.3 * SR); t = tt(n); return g * np.sin(2 * np.pi * np.cumsum(60 + 90 * np.exp(-t * 30)) / SR) * env(n, 0.001, 0.15, 5)
def heartbeat(g=1.0):
    n = int(0.5 * SR); out = np.zeros(n)
    for off, a in ((0.0, 1.0), (0.17, 0.7)):
        k = fit(thud(a), n - int(off * SR)); out[int(off * SR):] += k[: n - int(off * SR)]
    return g * lp(out, 180) * 2.2
def boom(g=1.0):
    n = int(2.4 * SR); t = tt(n)
    x = np.sin(2 * np.pi * np.cumsum(32 + 70 * np.exp(-t * 7)) / SR) * env(n, 0.002, 1.8, 3)
    return g * np.tanh(2 * (x + 0.5 * lp(noise(n), 700) * env(n, 0.001, 0.2, 4)))
def whoosh(dur=0.35, g=1.0, lo=2200): n = int(dur * SR); return g * lp(noise(n), lo) * np.sin(np.pi * tt(n) / dur) ** 2 * 0.5
def scribble(dur, g=1.0):
    n = int(dur * SR); t = tt(n); am = 0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 7 * t + rng.random() * 3)); return g * bp(noise(n), 2500, 7000) * am * 0.14
def pop(g=1.0, f=520):
    n = int(0.16 * SR); t = tt(n); return g * (np.sin(2 * np.pi * np.cumsum(f + 700 * np.exp(-t * 40)) / SR) * env(n, 0.0005, 0.06, 5) * 0.6 + 0.3 * hp(noise(n), 2500) * env(n, 0.0005, 0.008, 5))
def clink(g=1.0):
    n = int(0.4 * SR); t = tt(n)
    return g * (sum(np.sin(2 * np.pi * f * t) for f in (2100, 3170, 4420)) * env(n, 0.0005, 0.25, 5) * 0.18 + 0.3 * hp(noise(n), 4000) * env(n, 0.0005, 0.01, 5))
def bell(g=1.0):
    n = int(1.0 * SR); t = tt(n)
    return g * sum(np.sin(2 * np.pi * f * t) * a * np.exp(-t * d) for f, a, d in ((2637, 0.5, 4), (3951, 0.3, 6), (5274, 0.2, 8))) * 0.35
def till(g=1.0):
    """a drawer slides out (noise sweep), then the bell"""
    n = int(1.2 * SR); out = np.zeros(n); sl = int(0.18 * SR)
    out[:sl] += bp(noise(sl), 300, 2500) * np.sin(np.pi * tt(sl) / 0.18) * 0.35
    out[sl:sl + int(0.3 * SR)] += fit(thud(0.6), int(0.3 * SR))
    o = int(0.12 * SR); out[o:] += fit(bell(1.0), n - o)
    return g * out
def chime(f=1318.5, g=1.0):
    n = int(1.2 * SR); t = tt(n)
    return g * sum(np.sin(2 * np.pi * f * h * t) * (0.5 / h) * np.exp(-t * (2 + h)) for h in (1, 2.01, 3.02)) * 0.5
def fizz(g=1.0):
    n = int(0.6 * SR); t = tt(n); dn = np.sin(2 * np.pi * np.cumsum(900 * np.exp(-t * 4)) / SR) * env(n, 0.003, 0.3, 4) * 0.2
    return g * (hp(noise(n), 3000) * env(n, 0.005, 0.3, 4) * 0.25 + dn)
def murmur(dur, g=1.0, grow=0.0):
    n = int(dur * SR); t = tt(n); am = 0.75 + 0.25 * np.sin(2 * np.pi * 0.7 * t) * np.sin(2 * np.pi * 0.31 * t + 1)
    return g * fades(bp(noise(n), 300, 2500) * am * (1 + grow * t / dur) * 0.2, 0.4, 0.3)
def step(g=1.0):
    n = int(0.12 * SR); return g * lp(noise(n), 1200) * env(n, 0.001, 0.04, 5) * 0.6
def tick(f0=3000, g=1.0):
    n = int(0.025 * SR); return g * (0.6 * hp(noise(n), 3000) * env(n, 0.0003, 0.004, 5) + 0.5 * np.sin(2 * np.pi * f0 * tt(n)) * env(n, 0.0005, 0.01, 6))
def engine(dur, g=1.0):
    n = int(dur * SR); t = tt(n); f = 55 + 45 * np.minimum(1, t / 0.6)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.5 + lp(noise(n), 500) * 0.6
    return g * fades(lp(x, 900), 0.04, 0.06) * 0.5
def idle(dur, g=1.0):
    n = int(dur * SR); t = tt(n); x = np.sign(np.sin(2 * np.pi * 32 * t)) * 0.4 + lp(noise(n), 200) * 0.4
    return g * fades(lp(x, 400), 0.04, 0.06) * 0.35
def rain(dur, g=1.0): n = int(dur * SR); return g * fades(bp(noise(n), 2500, 9000) * 0.12, 0.3, 0.3)
def paper(g=1.0):
    n = int(0.45 * SR); t = tt(n); grains = (rng.random(n) < 0.05) * noise(n)
    return g * (hp(grains, 2500) * 1.2 + bp(noise(n), 3000, 9000) * 0.15) * np.sin(np.pi * t / 0.45)
def wrench(g=1.0):
    n = int(0.3 * SR); t = tt(n); return g * (sum(np.sin(2 * np.pi * f * t) for f in (1900, 2850)) * env(n, 0.0005, 0.08, 6) * 0.15 + 0.2 * hp(noise(n), 3000) * env(n, 0.0005, 0.006, 5))


sfx = np.zeros((N, 2))
def wood(g=1.0):
    n = int(0.25 * SR); t = tt(n)
    return g * (np.sin(2 * np.pi * np.cumsum(180 + 120 * np.exp(-t * 60)) / SR) * env(n, 0.0005, 0.08, 5) + 0.4 * bp(noise(n), 800, 3000) * env(n, 0.0005, 0.02, 5))
def deflate(g=1.0):
    n = int(0.7 * SR); t = tt(n); return g * (np.sin(2 * np.pi * np.cumsum(500 * np.exp(-t * 3) + 60) / SR) * env(n, 0.005, 0.5, 3) * 0.3 + hp(noise(n), 2000) * env(n, 0.001, 0.05, 5) * 0.4)
# 1 · the café, two pens, the pull-back, the bubbles, the idea flies out, the cart turns real, the first sale, the line
put(sfx, murmur(f2s(Q["S2"]), 0.5, 1.6), 0)
put(sfx, scribble(f2s(C["WRITE1"] - C["WRITE0"]), 1.0), f2s(C["WRITE0"]), pan=-0.4)
put(sfx, scribble(f2s(C["WRITE1"] - C["WRITE0"]), 0.9), f2s(C["WRITE0"] + 2), pan=0.4)
put(sfx, whoosh(0.9, 0.8, 1500), f2s(C["PULL"]))
put(sfx, pop(0.6, 700), f2s(C["BUB"]), pan=-0.4); put(sfx, pop(0.6, 760), f2s(C["BUB"] + 2), pan=0.1)
put(sfx, whoosh(0.7, 0.9, 3000), f2s(C["FLY"])); put(sfx, chime(1046.5, 0.4), f2s(C["FLY"] + 18))
for i, k in enumerate(("P1", "P2", "P3", "P4")): put(sfx, pop(0.9, 420 + 90 * i), f2s(C[k]), pan=0.2)
put(sfx, till(1.0), f2s(C["SALE"] - 2), pan=0.3)
for i in range(9):
    for s_ in range(3): put(sfx, step(0.35), f2s(C["QUEUE"] + i * 5 + s_ * 5), pan=0.6)
# 2 · the ice: ten chisel strikes, chips; the other block drips; a glint on the swan
put(sfx, rain(f2s(165), 0.25), f2s(Q["S2"]))
for i in range(10): put(sfx, clink(0.8), f2s(C["CHISEL0"] + i * 12), pan=0.4); put(sfx, step(0.4), f2s(C["CHISEL0"] + i * 12), pan=0.4)
for k in range(C["DRIP"], Q["S3"] - 4, 9): put(sfx, pop(0.25, 1200), f2s(k), pan=-0.5)
put(sfx, chime(2093, 0.8), f2s(C["SWAN"]))
# 3 · the wave: the sea, paddling, the swell builds, it breaks; then flat water
def surf(dur, g=1.0, grow=0.0):
    n = int(dur * SR); t = tt(n); return g * fades(lp(noise(n), 900) * 0.35 * (0.6 + grow * t / dur + 0.3 * np.sin(2 * np.pi * 0.25 * t)), 0.3, 0.4)
put(sfx, surf(f2s(Q["S4"] - Q["S3"]), 0.6), f2s(Q["S3"]))
for k in range(Q["S3"] + 2, Q["S3"] + 64, 9): put(sfx, fizz(0.35), f2s(k), pan=0.3)
put(sfx, surf(f2s(C["CRASH"] - C["WAVE0"]), 0.8, 1.6), f2s(C["WAVE0"]), pan=0.3)
put(sfx, boom(0.5), f2s(C["CRASH"])); put(sfx, surf(1.6, 1.4), f2s(C["CRASH"]))
put(sfx, heartbeat(0.7), f2s(C["FLAT"] + 4))
# 4 · the dominoes: push in, the flick, each one lands a little lower and louder, the giant crashes
put(sfx, whoosh(0.5, 0.6, 3000), f2s(C["PUSHIN"]))
put(sfx, tick(3200, 0.8), f2s(C["FLICK"]))
for i in range(7): put(sfx, wood(0.35 + 0.1 * i), f2s(C[f"D{i}"]), pan=-0.4 + 0.12 * i)
put(sfx, boom(1.0), f2s(C["D7"])); put(sfx, thud(1.0), f2s(C["D7"]))
put(sfx, chime(1568, 0.8), f2s(C["D7"] + 8))
# 5 · footsteps; he sees the sign (his bubble flashes), the napkin, a heartbeat; in the line; the till; his bubble pops
put(sfx, murmur(f2s(Q["C5"] - Q["S5"]), 0.3), f2s(Q["S5"]))
for k in range(Q["S5"] + 4, C["STOP"], 13): put(sfx, step(0.6), f2s(k))
put(sfx, chime(1568, 0.8), f2s(C["MATCH"]))
put(sfx, paper(0.9), f2s(C["LIFT"] + 4))
for k in range(6): put(sfx, heartbeat(1.0), f2s(C["MATCH"] + 6) + k * 0.82)
put(sfx, murmur(f2s(Q["END"] - Q["C5"]), 0.25), f2s(Q["C5"]))
put(sfx, step(0.5), f2s(Q["D5"] + 38)); put(sfx, step(0.5), f2s(Q["D5"] + 44))
put(sfx, till(1.3), f2s(C["PAY"]), pan=-0.2)
put(sfx, clink(0.5), f2s(C["CUP"]))
put(sfx, deflate(1.3), f2s(C["POP"]))
put(sfx, heartbeat(0.8), f2s(C["POP"] + 8))
# the end
put(sfx, boom(0.8), f2s(C["FINAL"])); put(sfx, chime(1046.5, 0.7), f2s(C["FINAL"] + 16))
for b in (Q["S2"], Q["S3"], Q["S4"], Q["S5"], Q["C5"], Q["D5"]): put(sfx, whoosh(0.35, 0.5), f2s(b) - 0.17)

def norm(x, p=0.9): m = np.max(np.abs(x)); return x * p / m if m else x
sfx_only = norm(sfx, 0.8)
sfx_only = sfx_only * db(-22) / max(np.sqrt(np.mean(sfx_only ** 2)), 1e-9)
sfx_only = np.tanh(sfx_only / db(-3)) * db(-3)
sf.write(OUT / "sfx_only.wav", sfx_only.astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {len(sfx_only) / SR:.3f}s")
