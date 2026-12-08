"""SFX for "THEY TURNED OFF THE LIGHTS." (SCRIPT-franchise3.md #3, src/episodes/lights, FILM read from tl.ts = 600 f = 20.0 s).
SFX ONLY: no voices, no music track (one warm synth chord bed for the drop/ending only). Deterministic (fixed seeds).
Sound story: a big workshop hall: quiet room tone + a faint lamp hum (50 Hz + harmonics) that drops a step at every lamp
off. A crisp chain-pull CLICK at each OFFS frame (frame 4 first). His hammer strikes every 15 f the whole film (wood knock +
a light metal ring), through the dark. The 3 mockers: footsteps + low hummed laughs 0-285. 262: a candle blow + a tiny smoke
hiss. 285-300: near SILENCE, only the hammer. 300-390: a warm swell as his light grows + a gold shimmer. 390-430: stumbles,
bumps + a swinging lamp creak. 430-510: soft shuffling. 430-585: a warm calm chord bed. 585: a chain click ON + a lamp buzz
that resolves into the hum at frame 0 (the seam), whose first click is at frame 4.
Seam: cues are laid on a circular buffer, beds are exactly N samples, reverbs are circular FFT convolutions, the gain
envelopes are circular: the loop is sample-exact.
usage: .venv/Scripts/python.exe audio/make_audio_lights.py -> audio/lights/sfx_only.wav (48 kHz, 24-bit, stereo)"""
import pathlib
import re

import numpy as np
import soundfile as sf
from scipy import signal as sps

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "lights"
OUT.mkdir(exist_ok=True)
SR = 48000

# ------------------------------------------------------------------ read the contract (tl.ts)
TL = (HERE.parent / "src" / "episodes" / "lights" / "tl.ts").read_text(encoding="utf-8")
LEN = int(re.search(r"export const FILM = (\d+);", TL).group(1))
FPS = int(re.search(r"export const FPS = (\d+);", TL).group(1))
OFFS = [(int(f), int(i)) for f, i in re.findall(r"\[(\d+), (\d+), \"[A-Z ]+\"\]", TL)]
LAMPS_X = [int(x) for x in re.search(r"LAMPS_X = \[([\d, ]+)\]", TL).group(1).split(",")]
ON_AGAIN = int(re.search(r"ON_AGAIN = (\d+)", TL).group(1))
CANDLE_OUT = int(re.search(r"CANDLE = \{[^}]*out: (\d+)", TL).group(1))
HERO_X = int(re.search(r"HERO = \{ x: (\d+)", TL).group(1))
def tblock(name): return tuple(int(x) for x in re.search(rf"\b{name}: \[(\d+), (\d+)\]", TL).group(1, 2))
OFFS_T, BLACK, GLOW, STUMBLE, GATHER, LOOP = (tblock(k) for k in ("OFFS", "BLACK", "GLOW", "STUMBLE", "GATHER", "LOOP"))
assert len(OFFS) == 10 and OFFS[0][0] == 4 and LEN == 600, (OFFS, LEN)
SIL = BLACK                                   # 285-300 near silence
pan_x = lambda x: float(np.clip((x - 540) / 600, -0.9, 0.9))

N = int(round(SR * LEN / FPS))
TF = np.arange(N) * FPS / SR
RG = np.random.default_rng(612)


def tt(n): return np.arange(n) / SR
def db(x): return 10 ** (x / 20)
def lp(x, f, o=2): return sps.sosfilt(sps.butter(o, f, "low", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sps.sosfilt(sps.butter(o, f, "high", fs=SR, output="sos"), x)
def bp(x, lo, hi, o=2): return sps.sosfilt(sps.butter(o, [lo, hi], "band", fs=SR, output="sos"), x)
def noise(n): return RG.standard_normal(n)
def chirp(f, n): return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(f, (n,))) / SR)
def imp(n): x = np.zeros(n); x[0] = 1; return x
def res(x, f, r=0.995):
    w = 2 * np.pi * f / SR
    return sps.lfilter([1 - r], [1, -2 * r * np.cos(w), r * r], x)
def mix(*parts):
    n = max(len(x) for x in parts)
    return sum(np.pad(x, (0, n - len(x))) for x in parts)
def delay(x, sec): return np.pad(x, (int(sec * SR), 0))


class Bus:
    def __init__(self):
        self.dry = np.zeros((2 * N, 2)); self.wet = np.zeros((2 * N, 2))
    def put(self, sig, f, pan=0.0, g=1.0, wet=0.15):
        l, r = np.sqrt(np.clip(1 - pan, 0, 1)), np.sqrt(np.clip(1 + pan, 0, 1))
        s = np.stack([sig * l, sig * r], 1)[:N] * g
        i = int(round(f / FPS * SR)) % N
        self.dry[i:i + len(s)] += s
        self.wet[i:i + len(s)] += wet * s
    def fold(self, x): return x[:N] + x[N:]


ROOM, HAMMER, WARM = Bus(), Bus(), Bus()   # the hall cues (ducked in SIL), the un-ducked hammer, the drop / ending


# ------------------------------------------------------------------ synths (mono)
def chain_click(g=1.0, on=False):
    """a pull-chain switch: a tiny bead-chain rattle, then the crisp metal snap of the switch (+ a small spring ring)"""
    n = int(0.25 * SR); t = tt(n)
    rattle = np.zeros(n)
    for j in range(5):
        i = int(RG.uniform(0, 0.035) * SR); m = int(0.004 * SR)
        rattle[i:i + m] += hp(noise(m), 4000) * RG.uniform(0.15, 0.4) * np.exp(-tt(m) / 0.0015)
    i0 = int(0.045 * SR)
    snap = np.zeros(n); m = n - i0; ts = tt(m)
    f0 = 3200 if not on else 2700
    snap[i0:] = bp(noise(m), 2000, 11000) * np.exp(-ts / 0.0015) * 1.0 + res(imp(m), f0, 0.994) * 34 * np.exp(-ts / 0.02) \
        + res(imp(m), 1150, 0.99) * 20 * np.exp(-ts / 0.012)
    return g * (rattle + snap * 0.6)


def hammer(g=1.0):
    """a hammer on a small wooden boat: a dry wood knock + a short light ring from the steel head"""
    n = int(0.5 * SR); t = tt(n)
    knock = chirp(180 + 260 * np.exp(-t / 0.004), n) * np.exp(-t / 0.018) * np.minimum(1, t / 0.0006)
    wood = (res(imp(n), RG.uniform(560, 620), 0.985) * 18 + res(imp(n), RG.uniform(1150, 1250), 0.98) * 10) * np.exp(-t / 0.03)
    tick_ = bp(noise(n), 2500, 9000) * np.exp(-t / 0.002) * 0.5
    ring = (np.sin(2 * np.pi * 2637 * t) * 0.6 + np.sin(2 * np.pi * 2637 * 2.71 * t) * 0.25) * np.exp(-t / 0.09) * 0.10
    return g * (knock * 0.8 + wood * 0.5 + tick_ + ring)


def step(g=1.0, size=1.0):
    """a shoe on a hard workshop floor"""
    n = int(0.18 * SR); t = tt(n)
    th = chirp(80 / size ** 0.5 + 60 * np.exp(-t / 0.01), n) * np.exp(-t / (0.03 * size)) * 0.9
    tk = bp(noise(n), 1500, 6500) * np.exp(-t / 0.004) * 0.35
    scuff = bp(noise(n), 800, 3500) * np.exp(-t / 0.03) * 0.12
    return g * (th + tk + scuff)


def shuffle(g=1.0, dur=0.45):
    """a slow sliding foot (blind, feeling the floor)"""
    n = int(dur * SR); t = tt(n)
    return g * (bp(noise(n), 500, 3000) * 0.5 + bp(noise(n), 3000, 7000) * 0.12) * np.sin(np.pi * t / dur) ** 2


def laugh(g=1.0, seed=1, f0=120.0):
    """a low hummed laugh: 'hm-hm-hm' pulses with closed lips (nasal, low-passed), falling pitch"""
    r = np.random.default_rng(seed)
    k = r.integers(3, 6); n = int((0.16 * k + 0.25) * SR); y = np.zeros(n)
    for j in range(k):
        ln = r.uniform(0.09, 0.13); m = int(ln * SR); tl_ = tt(m)
        f = f0 * (1.12 - 0.04 * j) * (1 - 0.08 * tl_ / ln)
        ph = np.cumsum(f) / SR
        src = sum(np.sin(2 * np.pi * h * ph) / h ** 1.2 for h in range(1, 12))
        nas = lp(src, 900) + bp(src, 230, 320) * 0.8
        e = np.sin(np.pi * tl_ / ln) ** 1.3
        i = int(j * 0.16 * SR); y[i:i + m] += nas * e
    return g * y * 0.5


def blow(g=1.0):
    """a short strong breath out (the candle) + a tiny wick hiss after"""
    n = int(0.9 * SR); t = tt(n)
    b = bp(noise(n), 300, 3500) * 0.8 + bp(noise(n), 3500, 9000) * 0.2
    eb = np.minimum(1, t / 0.03) * np.exp(-np.maximum(0, t - 0.08) / 0.12) * (t < 0.5)
    hiss = bp(noise(n), 5000, 12000) * np.exp(-np.maximum(0, t - 0.25) / 0.25) * np.clip((t - 0.2) / 0.05, 0, 1) * 0.08
    return g * (b * eb + hiss)


def bump(g=1.0):
    """two bodies bumping: a dull thump + a cloth swish"""
    n = int(0.4 * SR); t = tt(n)
    th = chirp(70 + 60 * np.exp(-t / 0.01), n) * np.exp(-t / 0.06) * np.minimum(1, t / 0.003)
    cl = bp(noise(n), 600, 4000) * np.sin(np.pi * np.clip(t / 0.3, 0, 1)) ** 1.5 * 0.25
    return g * (th + lp(noise(n), 500) * np.exp(-t / 0.02) * 0.4 + cl)


def creak(g=1.0, dur=1.3, seed=4):
    """a swinging lamp: the cord/hook creaks in two slow swings (a stick-slip buzz with a wandering pitch)"""
    r = np.random.default_rng(seed)
    n = int(dur * SR); t = tt(n)
    sw = np.abs(np.sin(np.pi * t / (dur / 2)))
    f = 330 + 140 * np.sin(np.pi * t / (dur / 2)) + 25 * np.sin(2 * np.pi * 9 * t)
    rate = 55 + 40 * sw
    pulses = (np.sin(2 * np.pi * np.cumsum(rate) / SR) > 0.85).astype(float)
    x = bp(chirp(f, n) * pulses + 0.2 * r.standard_normal(n) * pulses, 300, 2500)
    return g * x * sw ** 1.5 * 0.6


def shimmer(dur, g=1.0, seed=9):
    """a gold shimmer: high soft bell partials twinkling in and out"""
    r = np.random.default_rng(seed)
    n = int(dur * SR); t = tt(n); y = np.zeros(n)
    for _ in range(26):
        f = r.choice([1760, 2217.5, 2637, 3520, 4434, 5274]) * r.uniform(0.997, 1.003)
        i = int(r.uniform(0, dur - 0.4) * SR); m = n - i; tm = tt(m)
        y[i:] += np.sin(2 * np.pi * f * tm) * np.exp(-tm / r.uniform(0.25, 0.6)) * np.minimum(1, tm / 0.01) * r.uniform(0.3, 1)
    return g * y * np.sin(np.pi * t / dur) ** 0.6 * 0.15


def pad_note(f0, dur, g=1.0, att=1.0, rel=1.5, seed=0):
    """a soft warm pad voice: 3 detuned saws, low-passed, slow attack"""
    r = np.random.default_rng(seed)
    n = int(dur * SR); t = tt(n)
    x = 0
    for d in (-0.004, 0.0, 0.0045):
        ph = (np.cumsum(np.full(n, f0 * (1 + d))) / SR + r.random()) % 1
        x = x + (2 * ph - 1)
    x = lp(lp(x, 1400), 2200) * 0.35
    e = np.minimum(1, t / att) ** 2 * np.clip((dur - t) / rel, 0, 1) ** 1.3
    return g * x * e


def lamp_buzz(g=1.0, dur=0.6):
    """a lamp coming on: a bright 100 Hz electrical buzz burst that settles"""
    n = int(dur * SR); t = tt(n)
    x = sum(np.sign(np.sin(2 * np.pi * 100 * h * t)) / h ** 1.5 for h in (1, 2, 3)) * 0.3
    x = bp(x, 150, 4000) + bp(noise(n), 2000, 8000) * 0.1 * np.exp(-t / 0.05)
    e = np.minimum(1, t / 0.005) * (0.3 + 0.7 * np.exp(-t / 0.12)) * np.clip((dur - t) / 0.25, 0, 1)
    return g * x * e


# ------------------------------------------------------------------ circular beds
FR = np.fft.rfftfreq(N, 1 / SR)
def cband(lo, hi, order=2, seed=0):
    X = np.fft.rfft(np.random.default_rng(seed).standard_normal(N)); H = np.ones_like(FR)
    if lo: H /= np.sqrt(1 + (lo / np.maximum(FR, 1e-3)) ** (2 * order))
    if hi: H /= np.sqrt(1 + (FR / hi) ** (2 * order))
    x = np.fft.irfft(X * H, N)
    return x / np.sqrt(np.mean(x ** 2))
def csmooth(x, frames=2.0):
    return np.fft.irfft(np.fft.rfft(x) * np.exp(-0.5 * (2 * np.pi * FR * frames / FPS) ** 2), N)
def curve(keys, sm=1.0):
    k = list(keys)
    if k[0][0] > 0: k = [(0, k[0][1])] + k
    if k[-1][0] < LEN: k = k + [(LEN, k[-1][1])]
    return csmooth(np.interp(TF, [a for a, _ in k], [v for _, v in k]), sm)
def sine_bed(f):
    cyc = max(1, round(f * LEN / FPS)); return np.sin(2 * np.pi * cyc * np.arange(N) / N)


room = np.stack([cband(30, 400, 2, 11) * 0.8 + cband(400, 4000, 2, 12) * 0.1,
                 cband(30, 400, 2, 13) * 0.8 + cband(400, 4000, 2, 14) * 0.1], 1) * 0.012
hum1 = sine_bed(100) * 0.5 + sine_bed(200) * 0.3 + sine_bed(300) * 0.14 + sine_bed(400) * 0.06
hum = np.stack([hum1, hum1 * 0.97], 1) * 0.02

# ================================================================== cues
# the chain pulls: a crisp click at each OFFS frame, panned to the lamp
for f, i in OFFS:
    ROOM.put(chain_click(1.0), f, pan_x(LAMPS_X[i]), 0.85 if f != SIL[0] else 1.0, 0.25)

# his hammer: every 15 f all film (0, 15, ... 585), a slight variation per strike; through the dark (own bus, never ducked)
for f in range(0, LEN, 15):
    HAMMER.put(hammer(RG.uniform(0.85, 1.0)), f, pan_x(HERO_X + 80), 0.42, 0.22)

# the mockers walk the row: footsteps 0..285 (three walkers, offset), quieter in the distance
walkers = [(0, 9.5, -0.5), (3, 10.5, 0.3), (6, 11.0, 0.65)]
for w, (off, gap, p0) in enumerate(walkers):
    f = off
    while f < SIL[0] - 4:
        p = float(np.clip(p0 + 0.35 * np.sin(f / 70 + w), -0.85, 0.85))
        ROOM.put(step(RG.uniform(0.6, 0.85), RG.uniform(0.95, 1.1)), f + RG.uniform(-0.4, 0.4), p, 0.22, 0.3)
        f += gap * RG.uniform(0.9, 1.1)
# hummed laughs after some pulls (low, nasal)
for j, f in enumerate([OFFS[1][0] + 6, OFFS[3][0] + 5, OFFS[5][0] + 7, OFFS[7][0] + 4, OFFS[8][0] + 6, CANDLE_OUT + 8]):
    ROOM.put(laugh(1.0, 30 + j, [118, 135, 105][j % 3]), f, [-0.4, 0.5, 0.2][j % 3], 0.32, 0.3)

# the candle: blown out at 262 + a tiny smoke hiss
ROOM.put(blow(1.0), CANDLE_OUT - 4, 0.25, 0.55, 0.15)

# the drop 300-390: a warm swell (low pad + octave) as his light grows, a gold shimmer on top
g0, g1 = GLOW
for k, (f0, gg) in enumerate([(87.31, 0.9), (130.81, 0.6), (174.61, 0.55), (220.0, 0.4), (261.63, 0.3)]):   # F major, rooted low
    WARM.put(pad_note(f0, (g1 - g0) / FPS + 1.0, gg, 1.6, 1.4, 50 + k), g0, (-0.3, 0.3, -0.15, 0.2, 0.0)[k], 0.55, 0.45)
WARM.put(shimmer((g1 - g0) / FPS, 1.0, 9), g0 + 10, 0.0, 1.0, 0.6)

# stumbles + bumps + a swinging lamp creak 390-430
s0, s1 = STUMBLE
for f, p in ((s0 + 2, -0.3), (s0 + 9, 0.35), (s0 + 15, -0.1), (s0 + 24, 0.4), (s0 + 31, -0.4)):
    ROOM.put(step(0.8, 1.1), f, p, 0.3, 0.35)
ROOM.put(bump(1.0), s0 + 12, 0.1, 0.55, 0.35)
ROOM.put(bump(0.8), s0 + 27, -0.25, 0.45, 0.35)
ROOM.put(creak(1.0, 1.3, 4), s0 + 14, 0.45, 0.28, 0.4)
# soft shuffling 430-510 (three blind walkers sliding toward his light)
a0, a1 = GATHER
for w in range(3):
    f = a0 + w * 4
    while f < a1 - 6:
        ROOM.put(shuffle(RG.uniform(0.6, 0.9), RG.uniform(0.35, 0.55)), f, (-0.55, 0.5, 0.15)[w], 0.18, 0.35)
        f += RG.uniform(11, 16)

# the calm chord bed 430-585 (F major add9, soft), fading into the chain click at 585
for k, (f0, gg) in enumerate([(87.31, 0.7), (174.61, 0.45), (220.0, 0.35), (261.63, 0.3), (392.0, 0.14)]):
    WARM.put(pad_note(f0, (ON_AGAIN - a0) / FPS + 0.2, gg, 2.2, 1.6, 70 + k), a0, (-0.25, 0.25, -0.1, 0.15, 0.0)[k], 0.4, 0.5)

# 585: the chain click ON + a lamp buzz that settles into the room hum (frame 0)
ROOM.put(chain_click(1.0, on=True), ON_AGAIN, pan_x(LAMPS_X[4]), 0.95, 0.25)
ROOM.put(lamp_buzz(1.0, 0.55), ON_AGAIN + 1, pan_x(LAMPS_X[4]), 0.16, 0.2)

# ================================================================== reverbs (circular), envelopes, master
def make_ir(rt, bright, pre, seed):
    n = int((rt * 1.3 + pre) * SR); t = tt(n); r = np.random.default_rng(seed)
    out = []
    for c in range(2):
        x = lp(r.standard_normal(n), bright) * np.exp(-6.91 * t / rt)
        x[:int(pre * SR)] = 0
        out.append(x / np.sqrt(np.sum(x ** 2)))
    return np.stack(out, 1)
def reverb(wet, ir):
    out = np.zeros_like(wet)
    for c in range(2):
        out[:, c] = np.fft.irfft(np.fft.rfft(wet[:, c]) * np.fft.rfft(np.pad(ir[:, c], (0, N - len(ir)))), N)
    return out


IR_HALL = make_ir(1.8, 4000, 0.025, 1)
sigR = ROOM.fold(ROOM.dry) + reverb(ROOM.fold(ROOM.wet), IR_HALL) * 1.2
sigH = HAMMER.fold(HAMMER.dry) + reverb(HAMMER.fold(HAMMER.wet), IR_HALL) * 1.2
sigW = WARM.fold(WARM.dry) + reverb(WARM.fold(WARM.wet), make_ir(2.6, 3500, 0.04, 2)) * 1.0

# lamp hum: 10 lamps on -> one step down per lamp off (each step = -1/10 of the level), gone in the dark, back at 585
lamps_on = lambda f: (10 - sum(1 for o, _ in OFFS if f >= o)) if f < ON_AGAIN else 10
hum_keys = [(0, 1.0)]
for f, _ in OFFS:
    hum_keys += [(f - 0.01, lamps_on(f - 1) / 10), (f + 0.5, lamps_on(f) / 10)]
hum_keys += [(ON_AGAIN, 0.0), (ON_AGAIN + 1, 1.25), (ON_AGAIN + 8, 1.0), (LEN, 1.0)]
envHum = curve(hum_keys, 0.25)
# the hall room tone: steady, near silent in SIL, swells a bit warmer after; full again from 585
duck = curve([(0, 1), (SIL[0] + 2, 1), (SIL[0] + 7, 0.04), (SIL[1] - 1, 0.04), (SIL[1] + 4, 1), (LEN, 1)], 0.3)
envRoom = curve([(0, 1), (SIL[0], 1), (SIL[0] + 3, 0.12), (SIL[1], 0.12), (SIL[1] + 20, 0.6), (ON_AGAIN, 0.6), (ON_AGAIN + 2, 1), (LEN, 1)], 0.4)
# the hammer: a touch louder in the silence (it is all there is), slightly under the swell
envHam = curve([(0, 1), (SIL[0], 1), (SIL[0] + 2, 1.35), (SIL[1], 1.35), (SIL[1] + 10, 0.9), (GLOW[1], 0.9), (GATHER[0], 0.8), (LEN, 1)], 0.5)
# the warm bus: gone at 585 (the light floods back, his glow vanishes)
envWarm = curve([(0, 0), (GLOW[0] - 1, 0), (GLOW[0], 1), (ON_AGAIN - 2, 1), (ON_AGAIN + 6, 0), (LEN, 0)], 0.6)

sfx = sigR * duck[:, None] + sigH * envHam[:, None] + sigW * envWarm[:, None] + room * envRoom[:, None] + hum * envHum[:, None]
sfx -= np.mean(sfx, 0)


def master(y):
    ref = np.percentile(np.abs(y), 99.995)
    y = y * 0.62 / ref
    return np.tanh(y / db(-1.0)) * db(-1.0)


out = master(sfx)
assert len(out) == N == int(LEN / FPS * SR)
sf.write(OUT / "sfx_only.wav", out.astype(np.float32), SR, subtype="PCM_24")
pk_ = np.max(np.abs(out)); rms = np.sqrt(np.mean(out ** 2))
w_ = lambda a, b: 20 * np.log10(np.sqrt(np.mean(out[int(a / FPS * SR):int(b / FPS * SR)] ** 2)) + 1e-12)
pkw = lambda a, b: 20 * np.log10(np.max(np.abs(out[int(a / FPS * SR):int(b / FPS * SR)])) + 1e-12)
print(f"sfx_only.wav {len(out) / SR:.3f}s ({len(out) / SR * FPS:.1f} frames) {SR} Hz, peak {20 * np.log10(pk_):.1f} dBFS, RMS {20 * np.log10(rms):.1f} dBFS")
print(f"offs {[f for f, _ in OFFS]}  candle {CANDLE_OUT}  silence {SIL}  glow {GLOW}  stumble {STUMBLE}  gather {GATHER}  on {ON_AGAIN}")
for k, (a, b) in dict(pulls=(0, 250), candle=(255, 285), SILENCE=(SIL[0] + 3, SIL[1]), swell=(300, 390), stumble=STUMBLE,
                      gather=GATHER, calm=(510, 585), on=(585, 600)).items():
    print(f"  {k:8s} {a:4d}-{b:4d}  RMS {w_(a, b):6.1f}  peak {pkw(a, b):6.1f}")
print(f"seam: step {np.max(np.abs(out[0] - out[-1])):.5f} vs median |diff| {np.median(np.abs(np.diff(out[:, 0]))):.5f}")
