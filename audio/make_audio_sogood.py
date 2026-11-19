"""SFX for "Be so good they can't ignore you." (no voice; the user lays FUNK UNIVERSO under it himself). Cues come from
src/episodes/sogood/events.ts. usage: .venv/Scripts/python.exe audio/make_audio_sogood.py -> audio/sogood/sfx_only.wav
Five SFX (camera shutters on 1,000; the log cracking on the flip; the roll-up door; the slap; a whoosh through the window)
over three very soft beds (night street in V1/V7 so the loop joins, river water in V5, the mosquito's whine in V6)."""
import pathlib
import re

import numpy as np
import soundfile as sf
from scipy import signal

HERE = pathlib.Path(__file__).resolve().parent
src = (HERE.parent / "src" / "episodes" / "sogood" / "events.ts").read_text(encoding="utf-8")
def block(name):
    i0 = src.index(f"export const {name} = {{")
    return {k: int(v) for k, v in re.findall(r"(\w+): (\d+)", src[i0:src.index("};", i0)])}
Q, C = block("Q"), block("C")
FPS, SR = 30, 48000
N = int(round(SR * Q["LEN"] / FPS))
OUT = HERE / "sogood"
OUT.mkdir(exist_ok=True)
rng = np.random.default_rng(11)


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
def fades(x, a=0.2, b=0.3):
    n = len(x); t = tt(n); d = n / SR; return x * np.minimum(1, t / max(a, 1e-4)) * np.minimum(1, (d - t) / max(b, 1e-4))


# ---------------------------------------------------------------- the five SFX
def shutter(g=1.0):
    """a phone camera shutter: two clicks 60 ms apart"""
    n = int(0.16 * SR); out = np.zeros(n)
    for off, a in ((0.0, 1.0), (0.06, 0.7)):
        m = int(0.03 * SR); i = int(off * SR)
        out[i:i + m] += a * (hp(noise(m), 2500) * env(m, 0.0003, 0.006, 5) + 0.5 * np.sin(2 * np.pi * 1800 * tt(m)) * env(m, 0.0003, 0.004, 5))
    return g * out
def crack(g=1.0):
    """a log splitting: a sharp crack, a woody knock, the halves knocking on the ground"""
    n = int(0.6 * SR); t = tt(n); out = np.zeros(n)
    out += bp(noise(n), 1500, 6000) * env(n, 0.0003, 0.03, 5) * 1.4
    out += np.sin(2 * np.pi * np.cumsum(220 + 160 * np.exp(-t * 50)) / SR) * env(n, 0.0005, 0.12, 5)
    for off in (0.22, 0.29):
        m = int(0.1 * SR); i = int(off * SR); tm = tt(m)
        out[i:i + m] += 0.5 * np.sin(2 * np.pi * np.cumsum(160 + 90 * np.exp(-tm * 60)) / SR) * env(m, 0.0005, 0.05, 5)
    return g * out
def rollup(g=1.0):
    """a spring roll-up door: a metal clatter rising fast, a thump at the top"""
    dur = 0.55; n = int(dur * SR); t = tt(n)
    rate = 18 + 40 * t / dur
    clat = np.zeros(n); ph = 0.0
    for i in range(0, n, 64):
        ph += rate[i] * 64 / SR
        if ph >= 1: ph -= 1; m = min(int(0.025 * SR), n - i); clat[i:i + m] += bp(noise(m), 900, 4000) * env(m, 0.0004, 0.01, 5)
    rumble = lp(noise(n), 300) * np.sin(np.pi * t / dur) * 0.6
    out = np.zeros(int(0.9 * SR)); out[:n] += clat * 0.9 + rumble
    m = int(0.3 * SR); i = n - int(0.02 * SR); tm = tt(m)
    out[i:i + m] += 0.8 * np.sin(2 * np.pi * np.cumsum(70 + 80 * np.exp(-tm * 30)) / SR) * env(m, 0.001, 0.12, 5) + 0.3 * bp(noise(m), 500, 3000) * env(m, 0.0005, 0.03, 5)
    return g * out
def slap(g=1.0):
    n = int(0.25 * SR); t = tt(n)
    return g * (bp(noise(n), 700, 5000) * env(n, 0.0003, 0.02, 5) * 1.5 + 0.4 * np.sin(2 * np.pi * 180 * t) * env(n, 0.0005, 0.04, 5))
def whoosh(dur=0.5, g=1.0, lo=2400):
    n = int(dur * SR); t = tt(n); return g * lp(noise(n), lo) * np.sin(np.pi * t / dur) ** 2 * 0.5


# ---------------------------------------------------------------- soft beds
def street(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    x = lp(noise(n), 400) * 0.5 + bp(noise(n), 300, 1500) * 0.12 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.2 * t))
    return g * x
def river(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    return g * fades(bp(noise(n), 200, 3000) * (0.6 + 0.25 * np.sin(2 * np.pi * 0.6 * t) + 0.15 * np.sin(2 * np.pi * 1.7 * t)) * 0.35, 0.05, 0.05)
def whine(dur, g=1.0, near=None):
    n = int(dur * SR); t = tt(n)
    f = 560 + 40 * np.sin(2 * np.pi * 3.1 * t) + 25 * np.sin(2 * np.pi * 7.3 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR)
    a = near if near is not None else np.ones(n)
    return g * fades(bp(x, 400, 3000) * a * 0.12, 0.05, 0.05)


sfx = np.zeros((N, 2))
# V1 + V7's street (the same bed, so the loop 950 -> 0 joins)
put(sfx, fades(street(f2s(Q["S2"]) + 0.1, 0.35), 0.0, 0.1), 0)
put(sfx, fades(street(f2s(Q["LEN"] - C["THROUGH"]), 0.35), 0.15, 0.0), f2s(C["THROUGH"]))
for i, d in enumerate((0, 5, 11, 15, 22, 30, 41)):
    put(sfx, shutter(0.9 - 0.05 * i), f2s(C["SHUTTER"] + d), pan=(-0.5 if i % 2 else 0.5))
# V3: the log cracks on the flip
put(sfx, crack(1.0), f2s(C["CRACK"]), pan=0.1)
# V4: the roll-up door on the drop
put(sfx, rollup(1.0), f2s(C["DOOR"]) - 0.02, pan=0.25)
# V5: the river
put(sfx, river(f2s(Q["S6"] - Q["S5"]), 0.5), f2s(Q["S5"]))
# V6: the whine, louder when it dives to the ear, gone for a moment at the slap
n6 = int(f2s(Q["S7"] - Q["S6"]) * SR); t6 = tt(n6) * FPS
near = 0.35 + 0.65 * np.clip((t6 - 56) / 16, 0, 1) * (t6 < 76) + 0.5 * (t6 >= 76)
near = near * (1 - 0.9 * ((t6 > 86) & (t6 < 92)))
put(sfx, whine(n6 / SR, 1.0, lp(near, 20)), f2s(Q["S6"]), pan=0.2)
put(sfx, slap(1.1), f2s(C["SLAP"]))
# V7: through the window
put(sfx, whoosh(0.5, 0.8), f2s(C["PUSH"]) + 0.05)

def norm(x, p=0.9): m = np.max(np.abs(x)); return x * p / m if m else x
sfx_only = norm(sfx, 0.8)
sfx_only = sfx_only * db(-22) / max(np.sqrt(np.mean(sfx_only ** 2)), 1e-9)
sfx_only = np.tanh(sfx_only / db(-3)) * db(-3)
sf.write(OUT / "sfx_only.wav", sfx_only.astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {len(sfx_only) / SR:.3f}s")
