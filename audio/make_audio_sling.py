"""SFX for "THEY PULLED HIM BACK." (SCRIPT-franchise3.md "2 v2", src/episodes/sling, FILM read from tl.ts = 660 f = 22.0 s).
SFX ONLY: no music track, no words (the mockers only grunt / hum-laugh; one warm swell + a sunrise chord as sound design).
Sound story (v2): a windy dusk field. Frame 0: TWO ropes snap taut + his body skids through mud. 20-90 he walks, the two
strain (creaks, effort grunts). 90-100 the third puller runs in, knots on, yank at 102, fall 110. THE CRAWL 112-195: wet mud
claws + breath under a low tension tone rising to 195. 195-205 the noose swishes, 205 tightens (a strangled grunt), 207 the
four-rope yank + mud rip. REVEAL 240-290 wood creaks; 290-316 stake wrapping; 316 the group heave + a taut-string hum rising 316-352 (tl.humAt),
SILENCE 330-352 (only the hum + a creak); 352 the 'BUT!' SNAP (band crack + whip + slam, the stake pop inside it) + the big
whoosh 352-366, face-plants 356-390, a wind rush from 360 over the flight to the rooftop thud at
450; a sunrise chord at ~468 (L2A) and a warm swell at ~498 (L2B); a city morning 450-600. 600 cut to the field: mud, a
groan, the empty band's TWANG at 648 rings into frame 0's snap (circular buffer: the loop is sample-exact).
usage: .venv/Scripts/python.exe audio/make_audio_sling.py -> audio/sling/sfx_only.wav (48 kHz, 24-bit, stereo)"""
import pathlib
import re

import numpy as np
import soundfile as sf
from scipy import signal as sps

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "sling"
OUT.mkdir(exist_ok=True)
SR = 48000
TL = (HERE.parent / "src" / "episodes" / "sling" / "tl.ts").read_text(encoding="utf-8")
LEN = int(re.search(r"export const FILM = (\d+);", TL).group(1))
FPS = int(re.search(r"export const FPS = (\d+);", TL).group(1))
assert LEN == 660 and FPS == 30
N = int(round(SR * LEN / FPS))
TF = np.arange(N) * FPS / SR
RG = np.random.default_rng(2026)

SIL = (330, 352)      # silence: only the taut-string hum (tl.humAt) + a rope creak
POP, FIRE, EXIT, LAND, CUT, TWANG = 352, 352, 360, 450, 600, 648   # RELEASE 352 = stake pop = band snap; EXIT 360 = he leaves the pouch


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
        if sig.ndim == 1: s = np.stack([sig * l, sig * r], 1)[:N] * g
        else: s = sig[:N] * g
        i = int(round(f / FPS * SR)) % N
        self.dry[i:i + len(s)] += s
        self.wet[i:i + len(s)] += wet * s
    def fold(self, x): return x[:N] + x[N:]


FIELD, X, CITY = Bus(), Bus(), Bus()   # field cues (ducked in SIL), un-ducked (creak / pop / thwack / flight), the city


# ------------------------------------------------------------------ synths (mono)
def snap(g=1.0):
    """a rope snapping taut: a sharp crack + a low thrum of the rope + a fibre creak tail"""
    n = int(0.6 * SR); t = tt(n)
    crack = bp(noise(n), 900, 7000) * np.exp(-t / 0.006) * 1.2
    thrum = chirp(95 + 60 * np.exp(-t / 0.02), n) * np.exp(-t / 0.12) * np.minimum(1, t / 0.002) * 0.8
    fib = bp(noise(n), 2500, 6000) * (0.5 + 0.5 * np.sin(2 * np.pi * 37 * t)) * np.exp(-t / 0.08) * 0.25
    return g * (crack + thrum + fib)


def creak(dur, g=1.0, f0=420, rate=(25, 70), seed=None):
    """friction creak (rope fibres / wood): an irregular stick-slip pulse train through two body resonances"""
    r = np.random.default_rng(seed) if seed is not None else RG
    n = int(dur * SR); t = tt(n); u = t / dur
    rr = rate[0] + (rate[1] - rate[0]) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.7 + r.random()) * t + r.random() * 6))
    ph = np.cumsum(rr * (1 + 0.15 * r.standard_normal(n).cumsum() / np.sqrt(np.arange(1, n + 1)))) / SR
    pulses = (np.diff(np.floor(ph), prepend=0) > 0).astype(float) * (0.6 + 0.4 * r.random(n))
    x = res(pulses, f0, 0.992) * 6 + res(pulses, f0 * 2.3, 0.985) * 3 + bp(r.standard_normal(n), 1500, 4000) * pulses * 0.5
    return g * x * np.sin(np.pi * u) ** 0.6


def squelch(g=1.0, dur=0.35, f0=None):
    """wet mud: a low gloopy formant sweep + a sucking release"""
    n = int(dur * SR); t = tt(n); u = t / dur
    f0 = f0 or RG.uniform(180, 320)
    src = lp(noise(n), 1200)
    f = f0 * (1 + 1.5 * u ** 1.5)
    y = np.zeros(n)
    for a, b in ((0, n // 3), (n // 3, 2 * n // 3), (2 * n // 3, n)):
        fm = float(np.mean(f[a:b])); y[a:b] = bp(src, fm * 0.7, fm * 1.4)[a:b]
    pop_ = res(imp(n), f0 * 2.2, 0.98) * 15 * np.exp(-np.maximum(t - dur * 0.7, 0) / 0.02) * (t > dur * 0.7)
    return g * (y * np.sin(np.pi * u) ** 0.7 + pop_ * 0.4)


def skid(dur, g=1.0):
    """a body skidding through mud: wet brown noise with lumpy gusts + small squelches"""
    n = int(dur * SR); t = tt(n); u = t / dur
    lump = 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 7 * t + 3 * np.sin(2 * np.pi * 1.3 * t)))
    x = lp(noise(n), 900) * 0.8 + bp(noise(n), 1500, 4000) * 0.12
    y = g * x * lump * (1 - u) ** 1.2 * np.minimum(1, t / 0.01)
    for k in range(int(dur * 6)):
        s = squelch(0.5, 0.2); i = int(RG.uniform(0, 0.85) * n); y[i:i + len(s)] += (s * g * (1 - i / n))[:n - i]
    return y


def thud(g=1.0, f0=60, d=0.1):
    n = int(0.6 * SR); t = tt(n)
    body = chirp(f0 + 80 * np.exp(-t / 0.012), n) * np.exp(-t / d) * np.minimum(1, t / 0.002)
    slap = lp(noise(n), 900) * np.exp(-t / 0.02) * 0.5
    return g * (body + slap)


def voice(f0, dur, g=1.0, vowel="u", glide=0.0, breath=0.1, seed=None):
    """a wordless male vocal noise: a buzzy glottal pulse through vowel formants (grunts, hums, groans)"""
    r = np.random.default_rng(seed) if seed is not None else RG
    n = int(dur * SR); t = tt(n); u = t / dur
    f = f0 * (1 + glide * u) * (1 + 0.01 * np.sin(2 * np.pi * 5.5 * t))
    ph = np.cumsum(f) / SR
    src = (2 * (ph % 1) - 1) ** 3 + breath * r.standard_normal(n)
    F = {"u": ((300, 0.9), (870, 0.4), (2240, 0.15)), "a": ((700, 1.0), (1220, 0.6), (2600, 0.2)),
         "m": ((250, 1.0), (1000, 0.08), (2200, 0.03)), "e": ((500, 0.9), (1700, 0.5), (2500, 0.2))}[vowel]
    x = sum(a * bp(src, fm * 0.85, fm * 1.18) for fm, a in F)
    e = np.minimum(1, t / 0.03) * np.clip((dur - t) / 0.08, 0, 1)
    return g * x * e


def grunt(g=1.0, f0=None):
    f0 = f0 or RG.uniform(95, 125)
    return voice(f0, RG.uniform(0.22, 0.32), g, "a", -0.25, 0.35)


def hum_laugh(g=1.0, f0=None, k=4):
    """'hm-hm-hm-hm': closed-mouth hummed laugh, falling"""
    f0 = f0 or RG.uniform(110, 140); y = np.zeros(int((k * 0.16 + 0.2) * SR))
    for j in range(k):
        s = voice(f0 * (1 - 0.04 * j), 0.11, 1 - 0.12 * j, "m", -0.1, 0.25); i = int(j * 0.16 * SR); y[i:i + len(s)] += s
    return g * y


def rub(dur, g=1.0):
    """rope rubbing round a wooden stake: a gritty friction swish"""
    n = int(dur * SR); t = tt(n); u = t / dur
    return g * (bp(noise(n), 400, 2500) * 0.6 + creak(dur, 0.15, 650)[:n]) * np.sin(np.pi * u) ** 1.2


def mud_pop(g=1.0):
    """the stake sucked out of the mud: a low suction sweep up + a wet pop"""
    n = int(0.5 * SR); t = tt(n)
    suck = bp(noise(n), 150, 600) * np.minimum(1, t / 0.12) * (t < 0.14) * 0.7
    pop_ = chirp(120 + 900 * np.exp(-(t - 0.14).clip(0) / 0.01), n) * np.exp(-(t - 0.14).clip(0) / 0.05) * (t >= 0.14)
    return g * mix(lp(suck, 800) + pop_ * 0.9, delay(squelch(0.6, 0.25, 260), 0.15))[:n]


def thwack(g=1.0):
    """the giant band releasing: a huge low slam + leather slap + a ringing band twang"""
    n = int(1.6 * SR); t = tt(n)
    slam = chirp(42 + 110 * np.exp(-t / 0.02), n) * np.exp(-t / 0.25) * np.minimum(1, t / 0.002) * 1.3
    slap = bp(noise(n), 500, 6000) * np.exp(-t / 0.012) * 1.1
    return g * mix(slam + slap, twang(0.5, 82.4, 1.4))[:n]


def twang(g=1.0, f0=110.0, dur=1.2):
    """a thick rubber band twang: a plucked string with a downward pitch bend + 'wow' body"""
    n = int(dur * SR); t = tt(n)
    f = f0 * (1 + 0.35 * np.exp(-t / 0.05)) * (1 + 0.012 * np.sin(2 * np.pi * 7 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(k * ph) / k ** 1.3 * np.exp(-t * (2.5 + k * 1.2)) for k in range(1, 9))
    x = lp(x, 2500) + bp(noise(n), 1500, 5000) * np.exp(-t / 0.006) * 0.4
    return g * x * np.minimum(1, t / 0.001)


def whoosh(dur, g=1.0, f0=300, f1=2500):
    n = int(dur * SR); t = tt(n); u = t / dur
    x = noise(n); y = np.zeros(n); seg = 12
    for j in range(seg):
        a, b = j * n // seg, (j + 1) * n // seg; fm = f0 + (f1 - f0) * ((j + 0.5) / seg)
        y[a:b] = bp(x, fm * 0.6, min(fm * 1.6, 20000))[a:b]
    return g * y * np.sin(np.pi * u) ** 1.5


def pad(freqs, dur, g=1.0, att=0.6, rel=1.0, bright=1800):
    """a warm swell: detuned saws through a soft low-pass"""
    n = int(dur * SR); t = tt(n)
    x = np.zeros(n)
    for f in freqs:
        for d in (-0.004, 0.0, 0.005):
            ph = np.cumsum(np.full(n, f * (1 + d))) / SR
            x += 2 * (ph % 1) - 1
    x = lp(x, bright, 2) / len(freqs)
    e = np.minimum(1, t / att) ** 1.6 * np.clip((dur - t) / rel, 0, 1) ** 1.3
    return g * x * e


def bird(g=1.0):
    """a small morning chirp: 2-4 quick pitch-swept sine notes"""
    k = RG.integers(2, 5); y = np.zeros(int(0.6 * SR)); pos = 0
    f0 = RG.uniform(2800, 4200)
    for j in range(k):
        d = RG.uniform(0.04, 0.09); n = int(d * SR); t = tt(n)
        f = f0 * (1 + RG.uniform(-0.25, 0.3) * t / d)
        s = chirp(f, n) * np.sin(np.pi * t / d) ** 2; y[pos:pos + n] += s; pos += n + int(RG.uniform(0.02, 0.06) * SR)
    return g * y


# ------------------------------------------------------------------ circular beds (exactly N samples)
FR = np.fft.rfftfreq(N, 1 / SR)
def cband(lo, hi, order=2, seed=0):
    Xf = np.fft.rfft(np.random.default_rng(seed).standard_normal(N)); H = np.ones_like(FR)
    if lo: H /= np.sqrt(1 + (lo / np.maximum(FR, 1e-3)) ** (2 * order))
    if hi: H /= np.sqrt(1 + (FR / hi) ** (2 * order))
    x = np.fft.irfft(Xf * H, N)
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


# the dusk field wind: low band noise with slow circular gusts + a thin whistle
gust = np.clip(1 + 0.35 * sine_bed(0.25) + 0.2 * sine_bed(0.65) + 0.1 * sine_bed(1.4), 0.3, None)
windbed = np.stack([cband(60, 700, 2, 11) * 0.8 + cband(900, 1100, 4, 12) * 0.15,
                    cband(60, 700, 2, 13) * 0.8 + cband(850, 1050, 4, 14) * 0.15], 1) * gust[:, None] * 0.05
# the city morning: distant traffic air (low rumble) + a soft high air
citybed = np.stack([cband(30, 250, 2, 21) + cband(1500, 5000, 2, 22) * 0.12,
                    cband(30, 250, 2, 23) + cband(1500, 5000, 2, 24) * 0.12], 1) * 0.022
# the flight wind rush (stereo, swept by its envelope)
rushbed = np.stack([cband(200, 3000, 2, 31), cband(200, 3000, 2, 32)], 1) * 0.09

# ================================================================== cues (v2 timing, tl.ts T)
def breath(g=1.0, dur=0.5, inhale=True):
    """a strained breath through the teeth (no voice)"""
    n = int(dur * SR); t = tt(n); u = t / dur
    x = bp(noise(n), 700, 3500) * 0.6 + bp(noise(n), 2500, 6000) * 0.25
    e = (u if inhale else 1 - u) ** 0.8 * np.sin(np.pi * u) ** 0.5
    return g * x * e


def tension_tone(dur, g=1.0, f0=55.0, f1=82.4):
    """a low rising drone (two detuned sines + a fifth), swelling toward its end"""
    n = int(dur * SR); t = tt(n); u = t / dur
    f = f0 * (f1 / f0) ** (u ** 1.4)
    x = chirp(f, n) + 0.7 * chirp(f * 1.006, n) + 0.35 * chirp(f * 1.5, n) + 0.15 * chirp(f * 3.01, n)
    return g * x * u ** 1.6 * np.minimum(1, (dur - t) / 0.03)


def swish(g=1.0, dur=0.22):
    """a rope loop swung through the air"""
    return whoosh(dur, g, 500, 2200)


# frame 0: TWO ropes snap taut (FIRED, BROKE) + body skids in mud (0-20); the 648 twang rings into it across the seam
FIELD.put(snap(1.0), 0, -0.3, 0.7, 0.15)
FIELD.put(snap(0.9), 0.6, -0.05, 0.55, 0.15)
FIELD.put(creak(0.5, 0.5, 380, seed=1), 1, -0.3, 0.3, 0.2)
FIELD.put(skid(0.7, 1.0), 1, 0.05, 0.55, 0.1)
FIELD.put(grunt(0.9, 105), 2, -0.5, 0.22, 0.2)
FIELD.put(grunt(0.8, 122), 3, -0.15, 0.16, 0.2)
# 20-90: he gets up and walks toward the trunk; the two strain (rope creaks, effort grunts), his mud steps
for f in (22, 30, 37):
    FIELD.put(squelch(0.8), f, 0.1, 0.32, 0.12)
for f in np.arange(44, 90, 8.5):
    FIELD.put(squelch(0.7, 0.28), f + RG.uniform(-0.5, 0.5), 0.15, 0.28, 0.12)
for j, (f, d, f0) in enumerate(((40, 0.9, 400), (58, 0.8, 440), (74, 0.9, 380))):
    FIELD.put(creak(d, 0.6, f0, seed=20 + j), f, -0.3, 0.32, 0.2)
for f, f0, pan in ((48, 104, -0.5), (63, 120, -0.15), (79, 108, -0.5)):
    FIELD.put(voice(f0, 0.4, 0.8, "u", -0.1, 0.45), f, pan, 0.14, 0.2)
FIELD.put(breath(0.8, 0.45), 52, 0.15, 0.12, 0.15)
FIELD.put(breath(0.8, 0.45, False), 68, 0.15, 0.12, 0.15)
# 90-100: MOCKED runs in from the left (mud steps), 100 knot on the harness, 102 the yank (3 ropes), fall at 110
for j, f in enumerate(np.arange(90, 100, 2.6)):
    FIELD.put(squelch(0.8, 0.18), f, -0.9 + 0.12 * j, 0.32, 0.1)
FIELD.put(rub(0.18, 1.0), 99.5, -0.2, 0.35, 0.15)
FIELD.put(hum_laugh(0.9, 132, 3), 93, -0.8, 0.18, 0.25)
FIELD.put(snap(1.0), 102, -0.2, 0.85, 0.15)
FIELD.put(grunt(1.0, 100), 102, -0.6, 0.26, 0.2)
FIELD.put(grunt(0.9, 116), 102.6, -0.3, 0.2, 0.2)
FIELD.put(skid(0.3, 1.0), 103, 0.0, 0.55, 0.1)
FIELD.put(thud(1.0, 58, 0.12), 110, 0.0, 0.7, 0.2)
FIELD.put(squelch(1.0, 0.45, 200), 110.5, 0.0, 0.5, 0.15)
# THE CRAWL 112-195: wet mud claws, his breath, rope creaks; a low tension tone rising toward 195
for j, f in enumerate(np.arange(116, 193, 7.0)):
    FIELD.put(squelch(RG.uniform(0.65, 0.95), 0.32, RG.uniform(170, 260)), f + RG.uniform(-0.8, 0.8), 0.1 + 0.08 * (j % 2), 0.36, 0.12)
    if j % 2 == 0:
        FIELD.put(breath(0.9, 0.38, j % 4 == 0), f + 3, 0.1, 0.13, 0.15)
for j, f in enumerate((125, 152, 176)):
    FIELD.put(creak(0.7, 0.5, 420 + 30 * j, seed=30 + j), f, -0.35, 0.28, 0.2)
FIELD.put(hum_laugh(0.8, 126, 4), 140, -0.6, 0.14, 0.25)
FIELD.put(tension_tone((196 - 125) / FPS, 1.0), 125, 0.0, 0.11, 0.3)
# 195-205: the NOOSE swings and flies (swishes), lands 205
for f in (195, 198.5, 202):
    FIELD.put(swish(0.9), f, -0.3, 0.28, 0.15)
# 205-240: rope tightens, his strangled (not choking) grunt, the big four-rope yank + mud rip, dragged far back
FIELD.put(creak(0.4, 0.9, 520, (50, 90), seed=40), 205, -0.1, 0.4, 0.2)
FIELD.put(voice(118, 0.32, 1.0, "e", -0.3, 0.6, seed=41), 206, 0.1, 0.2, 0.15)
FIELD.put(snap(1.0), 207, -0.2, 0.95, 0.2)
FIELD.put(thud(0.9, 50, 0.15), 207.5, 0.0, 0.45, 0.2)
for j, f0 in enumerate((98, 110, 120, 104)):
    FIELD.put(grunt(0.9, f0), 207 + j * 0.5, -0.8 + 0.2 * j, 0.2, 0.2)
FIELD.put(skid(1.1, 1.3), 208, 0.0, 0.7, 0.12)                  # the mud rip
FIELD.put(bp(noise(int(0.5 * SR)), 200, 1500) * np.exp(-tt(int(0.5 * SR)) / 0.15), 208, 0.0, 0.4, 0.15)
FIELD.put(skid(0.8, 0.7), 222, -0.1, 0.45, 0.1)
FIELD.put(hum_laugh(1.0, 120, 5), 230, -0.6, 0.22, 0.25)
# REVEAL 240-290: the slingshot's wood creaks (deep, slow) + the band's rubber stretch
for f, d, f0, pan in ((242, 0.9, 210, 0.35), (260, 1.1, 180, 0.45), (276, 1.0, 240, 0.3)):
    FIELD.put(creak(d, 1.0, f0, (12, 30), seed=int(f)), f, pan, 0.45, 0.35)
FIELD.put(creak(1.6, 0.35, 520, (40, 80), seed=9), 248, 0.2, 0.25, 0.3)
# 290-316: ropes wrapped round the stake (rubs) + grunts
for f in (292, 299, 306, 312):
    FIELD.put(rub(0.3, 1.0), f, -0.4, 0.4, 0.2)
FIELD.put(grunt(0.7, 115), 302, -0.6, 0.16, 0.2)
# 316: the group HEAVE (4 voices + creak), strain to 329; then SILENCE 330-352
for j, f0 in enumerate((96, 108, 118, 130)):
    FIELD.put(voice(f0, 0.3, 1.0, "u", -0.2, 0.4, seed=40 + j), 316 + j * 0.4, -0.75 + 0.15 * j, 0.22, 0.25)
    FIELD.put(voice(f0 * 0.95, 0.28, 0.7, "e", 0.0, 0.5, seed=50 + j), 320 + j * 0.3, -0.75 + 0.15 * j, 0.15, 0.25)
FIELD.put(creak(0.35, 0.8, 300, (30, 60), seed=11), 316, 0.2, 0.4, 0.3)
FIELD.put(snap(0.7), 316.5, -0.2, 0.4, 0.2)
# 316-352: the taut-string HUM (bowed wire + rope creaks), growing with tl.humAt; cut dead by the snap at 352 (un-ducked)
def hum_env(f):  # tl.humAt (0 before 330, 1.5 -> 5 over 330-352), normalised to 0..1, plus a soft lead-in from 316
    lead = np.clip((f - 316) / (330 - 316), 0, 1) ** 2 * 0.3
    return np.where(f < 330, lead, (1.5 + 3.5 * np.clip((f - 330) / (POP - 330), 0, 1)) / 5.0) * (f < POP)
def string_hum(f0, f1, dur, seed=70):
    """a bowed, over-tightened wire: a rising buzzy tone (stick-slip saw + beating partials + bow grit), hard-cut at the end"""
    r = np.random.default_rng(seed); n = int(dur * SR); t = tt(n); u = t / dur
    f = f0 * (f1 / f0) ** (u ** 1.3) * (1 + 0.004 * np.sin(2 * np.pi * 6.5 * t))
    ph = np.cumsum(f) / SR
    saw = sum(np.sin(2 * np.pi * k * ph) / k ** 1.1 for k in range(1, 14))
    beat = 0.5 * np.sin(2 * np.pi * np.cumsum(f * 2.004) / SR)
    grit = bp(r.standard_normal(n), 1500, 6000) * (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.35
    x = bp(saw + beat, 80, 4000) + grit
    e = hum_env(316 + t * FPS)
    e[-int(0.002 * SR):] *= np.linspace(1, 0, int(0.002 * SR))
    return x * e
X.put(string_hum(98.0, 196.0, (POP - 316) / FPS), 316, 0.05, 0.22, 0.15)
X.put(creak(0.7, 0.9, 520, (30, 70), seed=12), 334, -0.3, 0.24, 0.3)
X.put(creak(0.5, 1.0, 600, (60, 110), seed=15), 344, -0.2, 0.3, 0.3)
# 352: the 'BUT!' SNAP = the band lets go (rubber crack + whip + low slam + band twang), the stake pop inside it
def band_snap(g=1.0):
    n = int(1.6 * SR); t = tt(n)
    crack = hp(noise(n), 1200) * np.exp(-t / 0.0025) * 2.0                          # the sharp rubber crack
    whip = chirp(5200 * np.exp(-t / 0.012) + 300, n) * np.exp(-t / 0.03) * 0.5      # the whip-crack sweep
    slam = chirp(42 + 120 * np.exp(-t / 0.015), n) * np.exp(-t / 0.22) * np.minimum(1, t / 0.0015) * 1.3
    slap = bp(noise(n), 500, 6000) * np.exp(-t / 0.01) * 0.9
    return g * mix(crack + whip + slam + slap, twang(0.45, 82.4, 1.4))[:n]
X.put(band_snap(1.0), POP, 0.1, 1.0, 0.35)
pop_ = mud_pop(0.9)[int(0.13 * SR):]                                                 # the stake's wet pop, no suction lead-in
X.put(pop_, POP, -0.4, 0.55, 0.2)
X.put(whoosh((366 - POP) / FPS + 0.15, 1.0, 400, 3200), POP, 0.0, 0.7, 0.2)        # the big whoosh 352-366
# the four face-plant in the mud 356-390
for j, f in enumerate((357, 363, 371, 381)):
    FIELD.put(thud(0.8, 70, 0.07), f, -0.7 + 0.2 * j, 0.42, 0.15)
    FIELD.put(squelch(1.0, 0.4, 220), f + 0.3, -0.7 + 0.2 * j, 0.45, 0.15)
# a warm gold glow over the end of the flight into the landing (F major add9)
X.put(pad([87.31, 130.81, 174.61, 220.0, 261.63, 392.0], (LAND + 6 - 395) / FPS, 1.0, 1.4, 0.4, 1600), 395, 0.0, 0.09, 0.4)
# the rooftop landing thud at 450
CITY.put(thud(1.0, 55, 0.14), LAND, 0.0, 0.8, 0.25)
CITY.put(bp(noise(int(0.2 * SR)), 300, 3000) * np.exp(-tt(int(0.2 * SR)) / 0.03), LAND + 0.3, 0.0, 0.2, 0.2)
# the sunrise chord ~470 under L2A, a warm swell at 500 under L2B (higher voicing), both ringing out by ~600
X.put(pad([174.61, 220.0, 261.63, 349.23, 392.0], 4.4, 1.0, 0.6, 2.4, 2400), 468, 0.0, 0.11, 0.5)
X.put(pad([87.31, 174.61, 261.63, 349.23, 440.0, 523.25, 783.99], 3.4, 1.0, 1.0, 1.6, 3000), 498, 0.0, 0.11, 0.5)
# city birds
for f in np.arange(458, 596, 9.5):
    CITY.put(bird(RG.uniform(0.5, 1.0)), f + RG.uniform(-3, 3), RG.uniform(-0.8, 0.8), 0.05, 0.4)
# 600: cut to the field: mud, a groan, tangled-rope creaks, the empty band's TWANG at 648
FIELD.put(squelch(1.0, 0.4, 230), CUT + 2, -0.4, 0.45, 0.15)
FIELD.put(voice(92, 0.9, 1.0, "u", -0.25, 0.3, seed=60), CUT + 6, -0.5, 0.32, 0.25)
FIELD.put(creak(0.6, 0.5, 420, seed=13), CUT + 14, -0.4, 0.3, 0.2)
FIELD.put(squelch(0.8, 0.35), CUT + 24, -0.55, 0.35, 0.15)
FIELD.put(voice(110, 0.6, 0.8, "m", -0.3, 0.3, seed=61), CUT + 30, -0.7, 0.14, 0.25)
FIELD.put(creak(0.7, 0.5, 260, (10, 25), seed=14), 630, 0.35, 0.3, 0.3)
FIELD.put(twang(1.0, 98.0, 1.3), TWANG, 0.25, 0.6, 0.3)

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


sigF = FIELD.fold(FIELD.dry) + reverb(FIELD.fold(FIELD.wet), make_ir(1.4, 3500, 0.03, 1))
sigX = X.fold(X.dry) + reverb(X.fold(X.wet), make_ir(2.4, 3500, 0.04, 2)) * 1.2
sigC = CITY.fold(CITY.dry) + reverb(CITY.fold(CITY.wet), make_ir(1.8, 5000, 0.03, 3))

duck = curve([(0, 1), (SIL[0] - 1, 1), (SIL[0] + 1, 0.02), (SIL[1], 0.02), (SIL[1] + 1, 1), (LEN, 1)], 0.3)
envWind = curve([(0, 1), (SIL[0] - 1, 1), (SIL[0] + 1, 0.08), (SIL[1], 0.08), (FIRE, 0.4), (FIRE + 6, 0.2), (LAND, 0),
                 (CUT - 0.5, 0), (CUT, 1), (LEN, 1)], 0.4)
envRush = curve([(0, 0), (EXIT - 1, 0), (EXIT + 2, 0.5), (EXIT + 60, 0.9), (LAND - 4, 1.25), (LAND + 1, 0.0), (LEN, 0)], 0.6)
envCity = curve([(0, 0), (LAND - 8, 0), (LAND + 6, 0.8), (LAND + 30, 1), (CUT - 0.5, 1), (CUT, 0), (LEN, 0)], 0.3)
cityCut = curve([(0, 0), (LAND - 2, 0), (LAND, 1), (CUT - 0.5, 1), (CUT, 0), (LEN, 0)], 0.1)
# field cues get silenced across the city part (only their tails are cut)
fieldGate = curve([(0, 1), (LAND - 4, 1), (LAND + 2, 0.0), (CUT - 0.5, 0), (CUT, 1), (LEN, 1)], 0.2)

sfx = sigF * (duck * fieldGate)[:, None] + sigX + sigC * cityCut[:, None] + windbed * envWind[:, None] \
    + citybed * envCity[:, None] + rushbed * envRush[:, None]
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
for k, (a, b) in dict(yank0=(0, 20), walk=(20, 90), third=(90, 112), crawl=(112, 195), noose=(195, 240),
                      reveal=(240, 290), stake=(290, 330), SILENCE=(331, 352), snap=(352, 360), whoosh=(360, 390),
                      flight=(390, 450), land=(450, 466), L2A=(470, 500), L2B=(500, 560), hold=(560, 600), field=(600, 646),
                      twang=(646, LEN)).items():
    print(f"  {k:9s} {a:4d}-{b:4d}  RMS {w_(a, b):6.1f}  peak {pkw(a, b):6.1f}")
print(f"seam: step {np.max(np.abs(out[0] - out[-1])):.5f} vs median |diff| {np.median(np.abs(np.diff(out[:, 0]))):.5f}")
