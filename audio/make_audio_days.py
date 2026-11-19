"""SFX for "Don't count the days. Make the days count." (no voice; the user lays FUNK UNIVERSO under it from 0:07.60).
Cues come from src/episodes/days/events.ts. usage: .venv/Scripts/python.exe audio/make_audio_days.py -> audio/days/sfx_only.wav
The script's five SFX: (1) spoon scraping stone at f0, (2) the stone falling out at f133, (3) the timer ding at f513,
(4) thunder at f798, (5) the old man's spoon scraping at f989, running into (1) when the film loops.
Plus soft beds: cell room tone, quieter scrapes for the next marks and the pries, wind in the plane, the sea, the rain."""
import pathlib
import re

import numpy as np
import soundfile as sf
from scipy import signal

HERE = pathlib.Path(__file__).resolve().parent
src = (HERE.parent / "src" / "episodes" / "days" / "events.ts").read_text(encoding="utf-8")
def block(name):
    i0 = src.index(f"export const {name} = {{")
    return {k: int(v) for k, v in re.findall(r"(\w+): (\d+)", src[i0:src.index("};", i0)])}
Q, F, C = block("Q"), block("F"), block("C")
FPS, SR = 30, 48000
N = int(round(SR * Q["LEN"] / FPS))
OUT = HERE / "days"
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
    n = len(x); t = tt(n); d = n / SR; return x * np.minimum(1, t / a) * np.minimum(1, (d - t) / b)


def scrape(dur, g=1.0, fade_out=True):
    """metal dragged on stone: band noise with a rough, stick-slip grain"""
    n = int(dur * SR); t = tt(n)
    grain = 0.55 + 0.45 * np.abs(np.sin(2 * np.pi * 38 * t + 3 * np.sin(2 * np.pi * 5 * t)))
    x = bp(noise(n), 1800, 6500) * grain * 0.5 + bp(noise(n), 500, 1400) * 0.15
    x *= np.minimum(1, t / 0.02) * (np.minimum(1, (dur - t) / 0.06) if fade_out else np.minimum(1, (dur - t) / 0.004))
    return g * x
def grit(g=1.0):
    n = int(0.35 * SR); grains = (rng.random(n) < 0.03) * noise(n)
    return g * (hp(grains, 1500) * 1.4 + bp(noise(n), 700, 2500) * 0.2) * env(n, 0.005, 0.25, 3)
def thud(g=1.0, f0=55):
    n = int(0.9 * SR); t = tt(n)
    body = np.sin(2 * np.pi * np.cumsum(f0 + 80 * np.exp(-t * 25)) / SR) * env(n, 0.001, 0.5, 4)
    crack = bp(noise(n), 300, 2500) * env(n, 0.0005, 0.05, 5) * 0.6
    debris = sum(fit(bp(noise(int(0.08 * SR)), 1500, 5000) * env(int(0.08 * SR), 0.001, 0.05, 5), n, int((0.12 + 0.07 * k) * SR)) * (0.25 - 0.04 * k) for k in range(5))
    return g * np.tanh(1.6 * (body + crack + debris))
def fit(x, n, off=0):
    out = np.zeros(n); m = min(len(x), n - off)
    if m > 0: out[off:off + m] = x[:m]
    return out
def ding(g=1.0):
    n = int(2.2 * SR); t = tt(n)
    return g * sum(np.sin(2 * np.pi * f * t) * a * np.exp(-t * d) for f, a, d in ((1760, 0.6, 1.8), (3520 * 1.003, 0.25, 3.5), (5280 * 1.01, 0.12, 6))) * 0.5
def thunder(g=1.0):
    n = int(4.5 * SR); t = tt(n)
    crack = hp(noise(n), 1200) * env(n, 0.002, 0.12, 4) * 0.9
    roll = lp(noise(n), 160, 4) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.3 * t + 1) * np.sin(2 * np.pi * 0.7 * t)) * np.minimum(1, t / 0.08) * np.exp(-t * 0.8) * 5
    return g * np.tanh(1.4 * (crack + roll))
def rain(dur, g=1.0):
    n = int(dur * SR); drops = (rng.random(n) < 0.004) * noise(n)
    return g * fades(bp(noise(n), 2500, 9000) * 0.1 + hp(drops, 3000) * 0.5, 0.15, 0.6)
def wind(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    eng = np.sign(np.sin(2 * np.pi * 42 * t)) * 0.12
    return g * fades(lp(noise(n), 700) * 0.35 * (0.8 + 0.2 * np.sin(2 * np.pi * 0.4 * t)) + lp(eng, 300), 0.3, 0.3)
def sea(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    return g * fades(lp(noise(n), 900) * 0.3 * (0.6 + 0.4 * np.sin(2 * np.pi * (1 / (19 / 30)) * t / 2) ** 2), 0.2, 0.3)
def room(dur, g=1.0):
    n = int(dur * SR); return g * fades(lp(noise(n), 220, 3) * 0.25, 0.1, 0.2)
def whoosh(dur=0.5, g=1.0, lo=1800): n = int(dur * SR); return g * lp(noise(n), lo) * np.sin(np.pi * tt(n) / dur) ** 2 * 0.4


sfx = np.zeros((N, 2))
# V1: the cell
put(sfx, room(f2s(Q["S2"] + 4)), 0, 0.5)
put(sfx, scrape(f2s(7), 1.0), f2s(C["SCRAPE0"]), pan=0.1)                            # (1) mid-stroke on day 16
for a in (C["MARK17"], C["MARK18"], C["MARK19"]): put(sfx, scrape(f2s(8), 0.55), f2s(a), pan=0.1)
put(sfx, grit(0.5), f2s(C["SPOON_IN"]), pan=0.3)
for a in (C["PRY1"], C["PRY2"]): put(sfx, scrape(0.3, 0.5), f2s(a - 9), pan=0.35); put(sfx, grit(0.9), f2s(a), pan=0.35)
put(sfx, thud(1.0), f2s(C["STONE"]), pan=0.35)                                      # (2) the stone goes
put(sfx, whoosh(1.2, 0.4, 900), f2s(C["STONE"] + 2), pan=0.3)
# V2: wind and a small engine (soft bed)
put(sfx, wind(f2s(Q["S3"] - Q["S2"] + 4), 0.45), f2s(Q["S2"] - 4))
# V4: the timer
put(sfx, ding(1.0), f2s(C["DING"]))                                                   # (3)
# V5: the sea
put(sfx, sea(f2s(Q["S6"] - Q["S5"]), 0.5), f2s(Q["S5"]))
# V6: thunder and rain
put(sfx, thunder(1.0), f2s(C["THUNDER"]), pan=-0.3)                                  # (4)
put(sfx, rain(f2s(Q["S7"] + 6 - C["RAIN"]), 0.6), f2s(C["RAIN"]))
# V7: the cell again
put(sfx, room(f2s(Q["LEN"] - Q["S7"] + 5)), f2s(Q["S7"] - 5), 0.5)
for a in (C["MARK_OLD1"], C["MARK_OLD2"], C["MARK_OLD3"]): put(sfx, scrape(f2s(16), 0.4), f2s(a - 16), pan=0.1)
put(sfx, scrape(f2s(Q["LEN"] - C["SCRAPE7"]), 0.9, fade_out=False), f2s(C["SCRAPE7"]), pan=0.1)  # (5) runs into (1) on the loop

def norm(x, p=0.9): m = np.max(np.abs(x)); return x * p / m if m else x
sfx_only = norm(sfx, 0.8)
sfx_only = sfx_only * db(-22) / max(np.sqrt(np.mean(sfx_only ** 2)), 1e-9)
sfx_only = np.tanh(sfx_only / db(-3)) * db(-3)
sf.write(OUT / "sfx_only.wav", sfx_only.astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {len(sfx_only) / SR:.3f}s")
