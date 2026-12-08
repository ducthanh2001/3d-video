"""SFX for "CAR DIES AT 3 AM. WHO SHOWS UP?" (SCRIPT-car3am.md v2.1, src/episodes/car3am, FILM read from tl.ts = 510 f = 17.0 s).
SFX ONLY: no music, no voices with words. Deterministic (fixed seeds).
Sound story: steady rain all film (louder while the camera is down on the road). 0-30 a dying starter with engine coughs at
2 and 9, a hood slap at 22. Phone typing 32-46, a send whoosh 44, four small whooshes to the windows (arrive 52/56/61/66).
BEST FRIEND: a muffled phone buzz 70, sheet rustle 92-110. GROUP CHAT: a ping 124. PUSH: strain grunts + shoe squeaks
166-196, a splash + knee thud 196-204. The plant: a quiet light-switch click at QUIET_OFF (216). TAXI: engine in 252-270,
brakes, door open 270, phone shutters 286 + 294, a hummed mocking laugh 288-300, door slam 305, drives off with a splash
310-318. The phone dies: power-down beep 330. Slipper steps on wet asphalt 348-378 (left -> centre). Cable clamps + sparks
396, the engine catches 404 and roars, idles after; a warm low swell 420; warm hummed laughter 432-470. 496-510 a rising
light whoosh that cuts into frame 0 (the starter + the first cough).
Seam: cues are laid on a circular buffer (negative frames wrap to the end), beds are exactly N samples, reverbs are circular
FFT convolutions, envelopes are circular: the loop is sample-exact.
usage: .venv/Scripts/python.exe audio/make_audio_car3am.py -> audio/car3am/sfx_only.wav (48 kHz, 24-bit, stereo)"""
import pathlib
import re

import numpy as np
import soundfile as sf
from scipy import signal as sps

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "car3am"
OUT.mkdir(exist_ok=True)
SR = 48000

# ------------------------------------------------------------------ read the contract (tl.ts)
TL = (HERE.parent / "src" / "episodes" / "car3am" / "tl.ts").read_text(encoding="utf-8")
LEN = int(re.search(r"export const FILM = (\d+);", TL).group(1))
FPS = int(re.search(r"export const FPS = (\d+);", TL).group(1))
one = lambda name: int(re.search(rf"\b{name}: (\d+),", TL).group(1)) if re.search(rf"\b{name}: (\d+),", TL) else \
    int(re.search(rf"\b{name} = (\d+)", TL).group(1))
s_ = TL.index("export const T = {"); e_ = TL.index("};", s_)
T = {k: (int(a), int(b)) for k, a, b in re.findall(r"(\w+): \[(\d+), (\d+)\]", TL[s_:e_])}
QUIET_OFF = one("QUIET_OFF")
THUMB = tuple(int(x) for x in re.search(r"THUMB: \[(\d+), (\d+)\]", TL).group(1, 2))
SOF = tuple(int(x) for x in re.search(r"SO_FUNNY: \{[^}]*in: (\d+), out: (\d+)", TL).group(1, 2))
L2 = tuple(int(x) for x in re.search(r"L2: \{[^}]*in: (\d+), out: (\d+)", TL).group(1, 2))
BAT = [(int(a), int(b)) for a, b in re.findall(r"\[(\d+), (\d+)\]", re.search(r"export const BATTERY[^=]*= \[(.*?)\];", TL).group(1))]
DIE, TILT, BEST, GROUP, PUSH, SIT, TAXI, PHONE_DIES, RUN_IN, TOGETHER, HOLD, FLARE = (
    T[k] for k in ("DIE", "TILT", "BEST", "GROUP", "PUSH", "SIT", "TAXI", "PHONE_DIES", "RUN_IN", "TOGETHER", "HOLD", "FLARE"))
BAT0 = [f for f, v in BAT if v == 0][0]         # the phone dies (330)
assert LEN == 510 and FPS == 30 and FLARE[1] == LEN

N = int(round(SR * LEN / FPS))
TF = np.arange(N) * FPS / SR
RG = np.random.default_rng(1206)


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
def edge(x, a=0.005, r=0.02):
    n = len(x); t = tt(n); return x * np.minimum(1, t / max(a, 1e-4)) * np.clip((n / SR - t) / max(r, 1e-4), 0, 1)


# ------------------------------------------------------------------ circular buses
class Bus:
    def __init__(self):
        self.dry = np.zeros((2 * N, 2)); self.wet = np.zeros((2 * N, 2))
    def put(self, sig, f, pan=0.0, g=1.0, wet=0.15):
        """pan: a float or an array (per sample, same length as sig)"""
        pan = np.broadcast_to(pan, sig.shape)
        l, r = np.sqrt(np.clip(1 - pan, 0, 1)), np.sqrt(np.clip(1 + pan, 0, 1))
        s = np.stack([sig * l, sig * r], 1)[:N] * g
        i = int(round(f / FPS * SR)) % N
        self.dry[i:i + len(s)] += s
        self.wet[i:i + len(s)] += wet * s
    def fold(self, x): return x[:N] + x[N:]


ROAD, FAR = Bus(), Bus()   # the road (street slap reverb), the windows up the facade (muffled, roomy)

# window pans (screen x at the FULL camera: BEST 177, PARTY 397, GROUP 618, QUIET 820 of 1080)
PAN = dict(BEST=-0.6, PARTY=-0.25, GROUP=0.12, QUIET=0.48, HERO=0.45, CAR=0.3)


# ------------------------------------------------------------------ synths (mono)
def stft_sweep(dur, f0, f1, bw=0.6, g=1.0, curve=1.0, seed=0):
    """a whoosh: noise through a moving gaussian spectral band (f0 -> f1, log), sin swell"""
    r = np.random.default_rng(seed); n = int(dur * SR)
    x = r.standard_normal(n + 2048)
    f, tseg, Z = sps.stft(x, SR, nperseg=1024, noverlap=768)
    uu = np.clip(tseg / dur, 0, 1) ** curve
    fc = np.exp(np.log(f0) + (np.log(f1) - np.log(f0)) * uu)
    mask = np.exp(-0.5 * (np.log(np.maximum(f[:, None], 1) / fc[None, :]) / bw) ** 2)
    _, y = sps.istft(Z * mask, SR, nperseg=1024, noverlap=768)
    y = y[:n]; y /= np.sqrt(np.mean(y ** 2)) + 1e-9
    return g * y * np.sin(np.pi * np.clip(tt(n) / dur, 0, 1)) ** 1.2 * 0.3


def starter(dur, g=1.0, r0=7.5, r1=3.5, dying=True):
    """a weak starter motor: 'rr-rr-rr' compression strokes slowing r0 -> r1 Hz, motor whine sagging in pitch"""
    n = int(dur * SR); t = tt(n); u = t / dur
    rate = r0 + (r1 - r0) * u ** 1.3
    ph = np.cumsum(rate) / SR
    stroke = np.clip(np.sin(2 * np.pi * ph), 0, 1) ** 0.6           # load on every compression
    fm = 210 - 70 * u if dying else 210
    whine = chirp(fm * (0.85 + 0.15 * stroke), n)
    saw = 2 * ((np.cumsum(fm * 0.5 * (0.85 + 0.15 * stroke)) / SR) % 1) - 1
    body = lp(saw, 900) * 0.6 + whine * 0.25 + bp(noise(n), 300, 2500) * 0.35
    gear = bp(noise(n), 2000, 7000) * 0.12 * stroke
    e = (0.35 + 0.65 * stroke) * np.minimum(1, t / 0.04) * np.clip((dur - t) / 0.12, 0, 1) * (1 - 0.4 * u)
    return g * (body + gear) * e * 0.5


def cough(g=1.0, pops=3, seed=1):
    """the engine almost fires: a low boom + 2-3 exhaust pops, then nothing"""
    r = np.random.default_rng(seed); n = int(0.6 * SR); y = np.zeros(n)
    for i in range(pops):
        j = int((0.0 + i * r.uniform(0.06, 0.1)) * SR); m = int(0.25 * SR); t = tt(m)
        a = (1.0 if i == 0 else r.uniform(0.35, 0.6))
        boom = chirp(48 + 70 * np.exp(-t / 0.012), m) * np.exp(-t / 0.06)
        burst = lp(r.standard_normal(m), 700) * np.exp(-t / 0.03) * 0.8 + bp(r.standard_normal(m), 900, 3500) * np.exp(-t / 0.008) * 0.3
        y[j:j + m] += a * (boom + burst)[:n - j]
    return g * y * 0.7


def engine(fcurve, bright, g=1.0, seed=3):
    """a running engine: a firing pulse train at fcurve (Hz, per sample), each pulse a decaying exhaust thump.
    bright: lowpass mix 0..1 per sample (revs open the sound up)"""
    r = np.random.default_rng(seed); n = len(fcurve)
    jit = 1 + 0.03 * lp(r.standard_normal(n), 8) * 8
    ph = np.cumsum(fcurve * jit) / SR; fr = ph % 1
    pulse = np.exp(-fr * 7.0)
    tone = pulse - np.mean(pulse)
    exhaust = lp(tone, 160, 2) * 2.2 + bp(tone, 120, 600) * 0.9
    roughn = bp(r.standard_normal(n), 300, 2400) * pulse * 0.35
    hi = bp(tone, 600, 3000) * 0.5 + bp(r.standard_normal(n), 1500, 6000) * pulse * 0.12
    return g * (exhaust + roughn * (0.5 + 0.5 * bright) + hi * bright) * 0.5


def metal_slap(g=1.0):
    """a palm slapping the open hood: flesh smack + sheet-metal ring"""
    n = int(0.9 * SR); t = tt(n)
    smack = bp(noise(n), 400, 5000) * np.exp(-t / 0.006) * 0.9 + lp(noise(n), 300) * np.exp(-t / 0.02) * 0.5
    ring = sum(a * res(imp(n), f, 0.9993) for f, a in ((187, 1.0), (311, 0.8), (523, 0.6), (870, 0.4), (1420, 0.25))) * 18
    return g * (smack + ring * np.exp(-t / 0.25) * 0.5)


def tap(g=1.0):
    """a fingertip on a phone screen"""
    n = int(0.04 * SR); t = tt(n)
    return g * (bp(noise(n), 1500, 6000) * np.exp(-t / 0.0015) + res(imp(n), RG.uniform(900, 1300), 0.98) * 6 * np.exp(-t / 0.006))


def buzz(g=1.0, dur=0.28):
    """a phone vibrating on a nightstand (muffled behind glass)"""
    n = int(dur * SR); t = tt(n)
    m = np.sign(np.sin(2 * np.pi * 165 * t)) * (0.7 + 0.3 * np.sin(2 * np.pi * 330 * t))
    rattle = bp(noise(n), 600, 2500) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 165 * t)))
    return g * lp(m * 0.6 + rattle * 0.3, 1400) * np.minimum(1, t / 0.01) * np.clip((dur - t) / 0.02, 0, 1) * 0.4


def cloth(g=1.0, dur=0.3, seed=0):
    r = np.random.default_rng(seed); n = int(dur * SR); t = tt(n)
    flut = np.clip(1 + 0.6 * lp(r.standard_normal(n), 12) * 10, 0.2, 2)
    return g * (bp(r.standard_normal(n), 700, 4500) * 0.6 + bp(r.standard_normal(n), 200, 800) * 0.3) * flut * np.sin(np.pi * t / dur) ** 1.5


def ping(g=1.0):
    """a chat notification: two quick bright tones"""
    n = int(0.6 * SR); t = tt(n)
    def tone(f, d): x = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * np.exp(-t / d) * np.minimum(1, t / 0.003); return x
    return g * mix(tone(1318.5, 0.12)[:n // 2], delay(tone(1975.5, 0.2), 0.075)[:n]) * 0.4


def ha(f0, dur=0.12, nasal=False, seed=0):
    """one voiced laugh pulse (no words): a glottal buzz through formants (+ a closed-mouth nasal hum if nasal)"""
    r = np.random.default_rng(seed); n = int(dur * SR); t = tt(n)
    f = f0 * (1 + 0.03 * np.sin(2 * np.pi * 6 * t)) * (1 - 0.15 * t / dur)
    buzz_ = 2 * ((np.cumsum(f) / SR) % 1) - 1
    if nasal:
        v = bp(buzz_, 200, 380) * 1.4 + bp(buzz_, 900, 1300) * 0.3 + bp(buzz_, 2200, 2800) * 0.2 + bp(r.standard_normal(n), 2000, 5000) * 0.12
    else:
        v = bp(buzz_, 600, 900) * 1.2 + bp(buzz_, 1100, 1500) * 0.7 + bp(r.standard_normal(n), 800, 3000) * 0.25
    return v * np.sin(np.pi * np.minimum(1, t / dur)) ** 0.7


def laugh(f0=210, k=4, gap=0.15, nasal=False, seed=0, dur=0.12):
    out = np.zeros(int((k * gap + 0.3) * SR))
    for i in range(k):
        s = ha(f0 * (1 - 0.04 * i), dur, nasal, seed + i); j = int(i * gap * SR); out[j:j + len(s)] += s * (1 - 0.1 * i)
    return out


def strain(dur, g=1.0, f0=118, seed=0):
    """a closed-mouth effort grunt 'nnnngh' (no words): rough low voice, pitch climbing, nasal"""
    r = np.random.default_rng(seed); n = int(dur * SR); t = tt(n); u = t / dur
    f = f0 * (1 + 0.25 * u) * (1 + 0.02 * lp(r.standard_normal(n), 30) * 10)
    src = 2 * ((np.cumsum(f) / SR) % 1) - 1
    src = src * (1 + 0.35 * lp(r.standard_normal(n), 60) * 6)      # strained roughness
    v = bp(src, 180, 360) * 1.3 + bp(src, 900, 1400) * 0.35 + bp(src, 2300, 3000) * 0.18 + bp(r.standard_normal(n), 400, 2000) * 0.05
    e = np.minimum(1, t / 0.08) * np.clip((dur - t) / 0.15, 0, 1) * (0.7 + 0.3 * u)
    return g * v * e


def squeak(g=1.0, seed=0):
    """a wet rubber sole skidding on asphalt"""
    r = np.random.default_rng(seed); d = r.uniform(0.07, 0.13); n = int(d * SR); t = tt(n)
    f = r.uniform(1500, 2100) * (1 + 0.35 * t / d) * (1 + 0.04 * np.sin(2 * np.pi * 70 * t))
    x = chirp(f, n) + 0.4 * chirp(f * 2.02, n) + bp(r.standard_normal(n), 1500, 5000) * 0.3
    return g * x * np.sin(np.pi * t / d) ** 0.8 * 0.35


def splash(g=1.0, dur=0.45, seed=0, big=1.0):
    """water: a slap burst + spray + scattered droplets"""
    r = np.random.default_rng(seed); n = int(dur * SR); t = tt(n)
    burst = bp(r.standard_normal(n), 300, 5000) * np.exp(-t / (0.05 * big)) + lp(r.standard_normal(n), 400) * np.exp(-t / 0.03) * 0.6 * big
    spray = bp(r.standard_normal(n), 2500, 10000) * np.exp(-t / (0.12 * big)) * 0.35
    drops = np.zeros(n)
    for _ in range(int(14 * big)):
        j = int(r.uniform(0.03, dur * 0.8) * SR); m = int(0.03 * SR)
        fd = r.uniform(900, 2600); tm = tt(m)
        drops[j:j + m] += (np.sin(2 * np.pi * np.cumsum(fd * (1 + 1.5 * tm / 0.03)) / SR) * np.exp(-tm / 0.008))[:n - j] * r.uniform(0.1, 0.35)
    return g * (burst + spray + drops) * 0.6


def thud(g=1.0, f0=55):
    n = int(0.5 * SR); t = tt(n)
    body = chirp(f0 + 70 * np.exp(-t / 0.012), n) * np.exp(-t / 0.08) * np.minimum(1, t / 0.003)
    return g * (body + lp(noise(n), 700) * np.exp(-t / 0.02) * 0.5)


def switch_click(g=1.0):
    """a wall light switch (far, behind glass)"""
    n = int(0.08 * SR); t = tt(n)
    x = bp(noise(n), 1200, 6000) * np.exp(-t / 0.0015) + res(imp(n), 1700, 0.985) * 8 * np.exp(-t / 0.008)
    return g * mix(x, delay(x * 0.3, 0.012)[:n])


def tyre_hiss(dur, speed, g=1.0, seed=0):
    """wet tyres: band noise scaled by speed (per-sample array)"""
    r = np.random.default_rng(seed); n = int(dur * SR)
    return g * (bp(r.standard_normal(n), 700, 7000) * 0.5 + bp(r.standard_normal(n), 150, 700) * 0.3) * speed[:n]


def brake(g=1.0, dur=0.55):
    n = int(dur * SR); t = tt(n); u = t / dur
    f = 2450 * (1 - 0.06 * u) * (1 + 0.006 * np.sin(2 * np.pi * 9 * t))
    sq = (chirp(f, n) + 0.3 * chirp(f * 1.5, n)) * np.sin(np.pi * np.clip(u * 1.1, 0, 1)) ** 1.5 * 0.25
    return g * (sq + bp(noise(n), 800, 4000) * (1 - u) * 0.25) * np.clip((dur - t) / 0.05, 0, 1)


def door_open(g=1.0):
    n = int(0.5 * SR); t = tt(n)
    latch = bp(noise(n), 1500, 7000) * np.exp(-t / 0.004) + res(imp(n), 1250, 0.99) * 10 * np.exp(-t / 0.02)
    pop_ = lp(noise(n), 500) * np.exp(-(t - 0.02).clip(0) / 0.03) * (t > 0.02) * 0.4
    return g * (latch + pop_ + bp(noise(n), 300, 1500) * np.exp(-t / 0.2) * 0.08)


def door_slam(g=1.0):
    n = int(0.9 * SR); t = tt(n)
    body = chirp(52 + 90 * np.exp(-t / 0.01), n) * np.exp(-t / 0.09) * np.minimum(1, t / 0.002)
    clunk = sum(a * res(imp(n), f, 0.996) for f, a in ((230, 1.0), (410, 0.7), (760, 0.4))) * 14 * np.exp(-t / 0.08)
    rattle = bp(noise(n), 1500, 6000) * np.exp(-t / 0.03) * 0.5
    return g * (body * 1.2 + clunk * 0.5 + rattle)


def shutter(g=1.0):
    """a phone camera shutter: two crisp clicks"""
    n = int(0.12 * SR); t = tt(n)
    def c(a): return a * (bp(noise(n), 2000, 9000) * np.exp(-t / 0.002) + res(imp(n), 3100, 0.985) * 8 * np.exp(-t / 0.006))
    return g * mix(c(1.0), delay(c(0.7), 0.045)[:n])


def powerdown(g=1.0):
    """a phone's dying beep: three descending soft tones"""
    out = np.zeros(int(0.9 * SR))
    for i, f in enumerate((880.0, 698.5, 523.3)):
        d = 0.16 if i < 2 else 0.32; n = int(d * SR); t = tt(n)
        x = (np.sin(2 * np.pi * f * t) + 0.15 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / 0.006) * np.clip((d - t) / 0.04, 0, 1)
        j = int(i * 0.19 * SR); out[j:j + n] += x
    return g * out * 0.4


def slipper(g=1.0, seed=0):
    """a slipper on wet asphalt: the sole slap, the slipper flapping back on the heel, a small splash"""
    r = np.random.default_rng(seed); n = int(0.22 * SR); t = tt(n)
    sole = bp(r.standard_normal(n), 400, 4500) * np.exp(-t / 0.012) + chirp(90 + 60 * np.exp(-t / 0.01), n) * np.exp(-t / 0.025) * 0.5
    flap = delay(bp(r.standard_normal(n), 900, 5000) * np.exp(-t / 0.006) * 0.6, r.uniform(0.05, 0.07))[:n]
    wet = bp(r.standard_normal(n), 2000, 9000) * np.exp(-t / 0.05) * 0.25
    return g * (sole + flap + wet) * 0.7


def clamp_clack(g=1.0):
    """a spring-loaded jumper-cable clamp biting a battery terminal"""
    n = int(0.3 * SR); t = tt(n)
    x = bp(noise(n), 1800, 8000) * np.exp(-t / 0.003) + sum(a * res(imp(n), f, 0.995) for f, a in ((2300, 1.0), (3700, 0.6))) * 10 * np.exp(-t / 0.03)
    return g * (x + thud(0.2, 120)[:n] * 0.3)


def sparks(g=1.0, dur=0.35, k=14, seed=0):
    r = np.random.default_rng(seed); n = int((dur + 0.05) * SR); y = np.zeros(n)
    for _ in range(k):
        i = int(r.random() ** 1.7 * dur * SR); m = int(r.uniform(0.002, 0.009) * SR)
        y[i:i + m] += hp(r.standard_normal(m), 3000) * r.uniform(0.3, 1.0) * np.exp(-tt(m) / 0.002)
    t = tt(n)
    return g * (y + bp(r.standard_normal(n), 4000, 12000) * np.exp(-t / 0.08) * 0.15 + lp(r.standard_normal(n), 200) * np.exp(-t / 0.02) * 0.3)


def pad(freqs, dur, g=1.0, att=0.9, rel=1.8):
    """a warm low swell (detuned saws, lowpassed)"""
    n = int(dur * SR); t = tt(n); x = np.zeros(n)
    for f in freqs:
        for d in (-0.15, 0.15):
            ff = f * (1 + d / 100 * 6)
            x += sum(np.sin(2 * np.pi * ff * k * t) / k for k in range(1, 9) if ff * k < 5000)
    x = lp(x, 900, 2) + lp(x, 250) * 0.5
    e = np.minimum(1, t / att) ** 2 * np.clip((dur - t) / rel, 0, 1) ** 1.3
    return g * x * e / len(freqs) * 0.3


def shimmer(dur, g=1.0):
    """a rising light: bright sine partials gliding up an octave"""
    n = int(dur * SR); t = tt(n); u = t / dur
    x = sum(a * chirp(f * 2 ** (u ** 1.5), n) for f, a in ((880, 0.5), (1318.5, 0.35), (1760, 0.3), (2637, 0.15)))
    return g * x * u ** 2 * 0.25


# ------------------------------------------------------------------ circular beds (exactly N samples)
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


# rain: a hiss layer + a patter layer with slow circular gusts, plus individual drops on the car / puddles (circular cues)
g0 = csmooth(cband(0, 3, 1, 41), 4); gust = 1 + 0.15 * g0 / np.max(np.abs(g0))
rainL = cband(1200, 9000, 2, 31) * 0.55 + cband(250, 1500, 2, 32) * 0.35 + cband(60, 250, 2, 33) * 0.12
rainR = cband(1200, 9000, 2, 34) * 0.55 + cband(250, 1500, 2, 35) * 0.35 + cband(60, 250, 2, 36) * 0.12
rain = np.stack([rainL, rainR], 1) * gust[:, None] * 0.05
DROPS = Bus()
for i in range(int(LEN / FPS * 55)):
    f = RG.uniform(0, LEN); n = int(0.03 * SR); tm = tt(n)
    if RG.random() < 0.35:   # on the car roof: a tiny metallic tick
        x = res(imp(n), RG.uniform(1800, 3200), 0.99) * 8 * np.exp(-tm / 0.006) + bp(noise(n), 3000, 9000) * np.exp(-tm / 0.002) * 0.3
        DROPS.put(x, f, PAN["CAR"] + RG.uniform(-0.25, 0.25), RG.uniform(0.04, 0.1), 0.2)
    else:                    # in a puddle: a little plip
        fd = RG.uniform(700, 1800)
        x = np.sin(2 * np.pi * np.cumsum(fd * (1 + 1.2 * tm / 0.03)) / SR) * np.exp(-tm / 0.006)
        DROPS.put(x, f, RG.uniform(-0.9, 0.9), RG.uniform(0.02, 0.06), 0.3)

# ================================================================== cues
# ---- 0-30: the dying starter, coughs at 2 and 9, the hood slap at 22 (the starter starts 2 f before the loop: wraps)
ROAD.put(starter((DIE[0] + 19 + 2) / FPS, 1.0, 7.5, 3.2), DIE[0] - 2, PAN["CAR"], 0.55, 0.15)
ROAD.put(cough(1.0, 3, 1), DIE[0] + 2, PAN["CAR"], 0.8, 0.2)
ROAD.put(cough(0.7, 2, 2), DIE[0] + 9, PAN["CAR"], 0.7, 0.2)
ROAD.put(cloth(0.6, 0.3, 3), DIE[0] + 19, PAN["HERO"], 0.25, 0.2)
ROAD.put(metal_slap(1.0), DIE[0] + 22, PAN["HERO"], 0.75, 0.3)

# ---- typing 32-46, send whoosh 44, four small whooshes to the windows (arrive 52 / 56 / 61 / 66) + a tiny tick each
for f in np.arange(TILT[0] + 2, 44, 1.6):
    ROAD.put(tap(RG.uniform(0.6, 1.0)), f + RG.uniform(-0.3, 0.3), PAN["HERO"], 0.22, 0.05)
ROAD.put(stft_sweep(0.32, 600, 4000, 0.5, 1.0, 0.8, 5), 43.5, PAN["HERO"], 0.55, 0.2)
for wid, arr in (("QUIET", 52), ("GROUP", 56), ("PARTY", 61), ("BEST", 66)):
    d = 0.3; n = int(d * SR)
    ROAD.put(stft_sweep(d, 900, 3500, 0.45, 1.0, 1.0, arr), arr - d * FPS * 0.75, np.linspace(PAN["HERO"], PAN[wid], n), 0.3, 0.25)
    FAR.put(tap(0.8), arr, PAN[wid], 0.15, 0.3)

# ---- BEST FRIEND: buzz 70 (two pulses), sheet rustle 92-110
FAR.put(buzz(1.0), BEST[0] + 4, PAN["BEST"], 0.5, 0.3)
FAR.put(buzz(1.0), BEST[0] + 15, PAN["BEST"], 0.45, 0.3)
FAR.put(cloth(1.0, (110 - 92) / FPS, 11), 92, PAN["BEST"], 0.45, 0.3)
FAR.put(cloth(0.6, 0.25, 12), 106, PAN["BEST"], 0.3, 0.3)

# ---- GROUP CHAT: the ping at 124 + a faint game-controller clicking after it
FAR.put(ping(1.0), THUMB[0], PAN["GROUP"], 0.55, 0.35)
for f in np.arange(THUMB[0] + 12, GROUP[1] - 2, 3.3):
    FAR.put(tap(0.6), f + RG.uniform(-0.6, 0.6), PAN["GROUP"], 0.08, 0.2)

# ---- PUSH 166-196: two strain grunts, shoe squeaks, a tyre creak; the slip: squeak, splash + knee thud 196-204
ROAD.put(strain(0.75, 1.0, 118, 21), PUSH[0] + 4, 0.0, 0.32, 0.15)
ROAD.put(strain(0.9, 1.0, 124, 22), PUSH[0] + 21, 0.0, 0.36, 0.15)
for i, f in enumerate((169, 175, 182, 188, 193)):
    ROAD.put(squeak(1.0, 30 + i), f, -0.05 + 0.03 * i, 0.3, 0.15)
ROAD.put(squeak(1.2, 40), 196, 0.0, 0.42, 0.15)
ROAD.put(splash(1.0, 0.6, 41, 1.3), 198, 0.0, 0.6, 0.25)
ROAD.put(thud(0.9, 50), 201, 0.0, 0.6, 0.2)
ROAD.put(cloth(0.8, 0.35, 42), 202, 0.0, 0.3, 0.2)

# ---- the plant: the QUIET ONE's light switch (quiet, far right) at QUIET_OFF
FAR.put(switch_click(1.0), QUIET_OFF - 0.5, PAN["QUIET"], 0.14, 0.35)

# ---- TAXI 252-318
t0, tstop = TAXI[0], 270
dur_in = (tstop - t0 + 6) / FPS; n_in = int(dur_in * SR); uu = np.clip(tt(n_in) / ((tstop - t0) / FPS), 0, 1)
f_in = 34 - 10 * uu ** 1.5; sp = (1 - uu ** 1.3) * 0.9 + 0.1
eng_in = engine(f_in, 0.5 * (1 - uu) + 0.2, 1.0, 51) * (0.3 + 0.7 * np.minimum(1, uu * 1.6)) * edge(np.ones(n_in), 0.4, 0.05)
pan_in = 0.95 - 0.35 * uu
ROAD.put(eng_in, t0, pan_in, 0.5, 0.2)
ROAD.put(tyre_hiss(dur_in, np.clip(sp * np.minimum(1, uu * 3 + 0.1), 0, 1), 1.0, 52), t0, pan_in, 0.3, 0.2)
ROAD.put(brake(1.0, 0.5), tstop - 12, 0.6, 0.18, 0.2)
# idling while he's out (270-310) under the scene, quiet
idle_d = (310 - tstop + 2) / FPS; n_id = int(idle_d * SR)
ROAD.put(edge(engine(np.full(n_id, 24.0), np.full(n_id, 0.15), 1.0, 53), 0.1, 0.1), tstop - 0.5, 0.6, 0.22, 0.15)
ROAD.put(door_open(1.0), tstop, 0.6, 0.5, 0.25)
ROAD.put(splash(0.5, 0.3, 54, 0.5), tstop + 6, 0.65, 0.3, 0.2)               # steps out into a puddle
ROAD.put(shutter(1.0), 286, 0.65, 0.5, 0.2)
ROAD.put(shutter(1.0), 294, 0.65, 0.5, 0.2)
ml = mix(laugh(205, 4, 0.13, True, 60, 0.11), delay(laugh(230, 4, 0.11, True, 64, 0.1), 0.62))
ROAD.put(ml[:int((300 - 288 + 2) / FPS * SR)] * edge(np.ones(int((300 - 288 + 2) / FPS * SR)), 0.01, 0.12), SOF[0], 0.6, 0.4, 0.2)
ROAD.put(door_slam(1.0), 305, 0.6, 0.65, 0.3)
d_off = (TAXI[1] - 310 + 18) / FPS; n_off = int(d_off * SR); uo = np.clip(tt(n_off) / ((TAXI[1] - 310) / FPS), 0, 1.6)
f_off = 26 + 26 * np.minimum(1, uo) ** 0.8
eng_off = engine(f_off, 0.3 + 0.5 * np.minimum(1, uo), 1.0, 55) * np.clip(1.25 - 0.8 * uo, 0, 1) * edge(np.ones(n_off), 0.05, 0.2)
pan_off = np.clip(0.6 + 0.4 * uo, -1, 1)
ROAD.put(eng_off, 310, pan_off, 0.6, 0.2)
ROAD.put(tyre_hiss(d_off, np.clip(np.minimum(1, uo * 1.5) * np.clip(1.4 - 0.8 * uo, 0, 1), 0, 1), 1.0, 56), 310, pan_off, 0.35, 0.2)
ROAD.put(splash(1.0, 0.7, 57, 1.5), 312, 0.75, 0.55, 0.25)

# ---- the phone dies: power-down beep at BAT0 (330); his head drops
ROAD.put(powerdown(1.0), BAT0, PAN["HERO"] - 0.2, 0.6, 0.2)
ROAD.put(cloth(0.5, 0.4, 70), 334, 0.0, 0.2, 0.2)

# ---- RUN_IN 348-378: slipper steps on wet asphalt, from the left, getting louder
r0, r1 = RUN_IN
for i, f in enumerate(np.arange(r0 + 1, r1 - 1, 4.4)):
    uq = (f - r0) / (r1 - r0)
    ROAD.put(slipper(RG.uniform(0.8, 1.0), 80 + i), f + RG.uniform(-0.3, 0.3), -0.85 + 0.75 * uq, 0.2 + 0.4 * uq, 0.2)
ROAD.put(splash(0.6, 0.35, 99, 0.6), r1 - 3, -0.1, 0.35, 0.2)

# ---- TOGETHER: both strain (two voices), clamps 390 + 396, sparks 396, the engine catches 404 and roars, idles after
ROAD.put(strain(0.8, 1.0, 116, 101), TOGETHER[0] + 2, -0.1, 0.3, 0.15)
ROAD.put(strain(0.8, 1.0, 98, 102), TOGETHER[0] + 4, -0.2, 0.26, 0.15)
ROAD.put(clamp_clack(1.0), 389, PAN["CAR"], 0.45, 0.2)
ROAD.put(clamp_clack(1.0), 395, PAN["CAR"], 0.5, 0.2)
ROAD.put(sparks(1.0, 0.35, 16, 103), 396, PAN["CAR"], 0.42, 0.25)
ROAD.put(starter(0.25, 1.0, 9, 8, False), 398, PAN["CAR"], 0.5, 0.15)
ROAD.put(cough(1.0, 2, 104), 402, PAN["CAR"], 0.7, 0.2)
CATCH = 404
d_run = (FLARE[1] - CATCH) / FPS; n_run = int(d_run * SR); tr = tt(n_run)
f_run = 26 + 46 * np.exp(-((tr - 0.55) / 0.42) ** 2) + 12 * np.minimum(1, tr / 0.15) * np.exp(-tr / 0.4)   # catch -> roar -> idle
f_run = np.maximum(f_run, 14 + 12 * np.minimum(1, tr / 0.12))
bright = np.clip((f_run - 24) / 40, 0, 1) * 0.9 + 0.12
run = engine(f_run, bright, 1.0, 105)
run_env = np.minimum(1, tr / 0.03) * np.interp(tr, [0, 0.5, 1.5, (FLARE[0] - CATCH) / FPS, d_run], [1, 1.25, 0.55, 0.5, 0.0])
ROAD.put(run * run_env, CATCH, PAN["CAR"], 0.7, 0.2)

# ---- the warm low swell at L2 (420): F major, low
ROAD.put(pad([87.31, 130.81, 174.61, 220.0], (HOLD[1] - L2[0] + 10) / FPS, 1.0, 0.9, 1.6), L2[0], 0.0, 0.55, 0.4)

# ---- HOLD 432-470: warm hummed laughter (two voices, wordless) + a shoulder slap
ROAD.put(laugh(185, 6, 0.14, False, 110, 0.12), HOLD[0] + 1, -0.15, 0.32, 0.25)
ROAD.put(laugh(150, 5, 0.16, True, 120, 0.13), HOLD[0] + 6, -0.3, 0.3, 0.25)
ROAD.put(laugh(195, 5, 0.13, False, 130, 0.11), HOLD[0] + 22, -0.15, 0.26, 0.25)
ROAD.put(laugh(145, 4, 0.17, True, 140, 0.13), HOLD[0] + 26, -0.3, 0.24, 0.25)
ROAD.put(mix(thud(0.35, 110), splash(0.25, 0.3, 150, 0.3)), HOLD[0] + 16, -0.2, 0.4, 0.2)   # the shoulder slap (wet jacket)
ROAD.put(laugh(175, 4, 0.15, False, 160, 0.1), 458, -0.15, 0.18, 0.3)

# ---- FLARE 496-510: a rising light whoosh + shimmer, cut on the seam (frame 0 = starter + cough)
dfl = (FLARE[1] - FLARE[0]) / FPS
wf = stft_sweep(dfl * 2, 250, 9000, 0.6, 1.0, 1.0, 170)[:int(dfl * SR)]      # the first half of a full sweep = a rise
nfl = len(wf); wf = wf * np.linspace(0.4, 1.0, nfl) ** 1.5
wf[-int(0.006 * SR):] *= np.linspace(1, 0, int(0.006 * SR))
sh = shimmer(dfl, 1.0); sh[-int(0.006 * SR):] *= np.linspace(1, 0, int(0.006 * SR))
ROAD.put(wf, FLARE[0], 0.0, 0.75, 0.15)
ROAD.put(sh, FLARE[0], 0.0, 0.45, 0.2)


# ================================================================== reverbs (circular), envelopes, master
def make_ir(rt, bright, pre, seed, slap=None):
    n = int((rt * 1.3 + pre) * SR); t = tt(n); r = np.random.default_rng(seed)
    out = []
    for c in range(2):
        x = lp(r.standard_normal(n), bright) * np.exp(-6.91 * t / rt)
        x[:int(pre * SR)] = 0
        if slap: x[int(slap * SR) + c * 40] += 6.0                     # the facade's slap echo
        out.append(x / np.sqrt(np.sum(x ** 2)))
    return np.stack(out, 1)
def reverb(wet, ir):
    out = np.zeros_like(wet)
    for c in range(2):
        out[:, c] = np.fft.irfft(np.fft.rfft(wet[:, c]) * np.fft.rfft(np.pad(ir[:, c], (0, N - len(ir)))), N)
    return out


sigRoad = ROAD.fold(ROAD.dry) + reverb(ROAD.fold(ROAD.wet), make_ir(0.9, 4000, 0.01, 1, slap=0.09)) * 1.0
farDry = FAR.fold(FAR.dry)
farDry = np.stack([lp(farDry[:, c], 3500) for c in range(2)], 1)     # behind glass (tails are tiny: no wrap issue)
sigFar = farDry * 0.8 + reverb(FAR.fold(FAR.wet), make_ir(0.6, 3000, 0.02, 2)) * 1.2
sigDrops = DROPS.fold(DROPS.dry) + reverb(DROPS.fold(DROPS.wet), make_ir(0.9, 4000, 0.01, 3)) * 0.8

# rain louder while the camera is on the road (0-28 low, 348-476 push-in), a touch softer at the facade; equal at the seam
envRain = curve([(0, 1.0), (28, 1.0), (62, 0.72), (210, 0.72), (216, 0.8), (252, 0.8), (348, 0.78), (384, 1.0), (440, 1.0),
                 (476, 0.85), (496, 0.85), (LEN, 1.0)], 1.0)
sfx = sigRoad + sigFar + (rain + sigDrops) * envRain[:, None]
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
print(f"T {T}  QUIET_OFF {QUIET_OFF}  THUMB {THUMB}  SO_FUNNY {SOF}  L2 {L2}  phone dies {BAT0}")
for k, (a, b) in dict(die=(0, 30), typing=(30, 50), whooshes=(50, 70), best=(66, 114), ping=(122, 140), push=(162, 196),
                      slip=(196, 210), sit_rain=(204, 252), taxi_in=(252, 272), filming=(282, 300), slam=(303, 310),
                      leaves=(310, 330), beep=(330, 346), run=(348, 378), sparks=(392, 404), roar=(404, 432), hold=(432, 496),
                      flare=FLARE, seam=(LEN - 6, LEN)).items():
    print(f"  {k:9s} {a:4d}-{b:4d}  RMS {w_(a, b):6.1f}  peak {pkw(a, b):6.1f}")
print(f"seam: last {out[-1]}, first {out[0]}, step {np.max(np.abs(out[0] - out[-1])):.5f} vs median |diff| {np.median(np.abs(np.diff(out[:, 0]))):.5f}")
