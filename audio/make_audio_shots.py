"""SFX for "999 SHOTS" (SCRIPT-999shots.md, src/episodes/shots, FILM read from tl.ts = 660 f = 22.0 s).
SFX ONLY: no music track, no words (one warm swell under L2 + a soft gold bell as sound design; the laugh is hummed).
Sound story: a rooftop in a night thunderstorm. Rain + wind bed follows tl.stormAt (full storm, thins from 352, nearly
gone after the freeze, rolls back in from 620 so the circular seam is continuous). Every PRESSES frame = his old camera's
'click-chunk'; the perfectionist's pro camera at P_PRESS = a quiet electronic 'tick'. Thunder after each BOLTS entry
(delay by strength: close = immediate loud crack, far = late low rumble), the 465 bolt a huge crack. 70 dial clicks, 130
umbrella pop + rain drumming on it, 186-206 pigeon flaps + a coo, 312-324 the gust + tripod clatter + his dive/splash,
352 'card full' beeps, 370-405 card swap clicks, SILENCE 420-465 (bed ducked; one deep rumble ~428 + a heartbeat), 466 the
FREEZE: a big 'ka-chunk' + a warm swell + a gold bell under L2, 527-545 his hummed laugh, 545 the pro tick + crickets
(empty sky), 620-660 the rain returning, a far rumble, and the frame-0 shutter right on the seam (circular buffer).
usage: .venv/Scripts/python.exe audio/make_audio_shots.py -> audio/shots/sfx_only.wav (48 kHz, 24-bit, stereo)"""
import pathlib
import re

import numpy as np
import soundfile as sf
from scipy import signal as sps

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "shots"
OUT.mkdir(exist_ok=True)
SR = 48000
TL = (HERE.parent / "src" / "episodes" / "shots" / "tl.ts").read_text(encoding="utf-8")
LEN = int(re.search(r"export const FILM = (\d+);", TL).group(1))
FPS = int(re.search(r"export const FPS = (\d+);", TL).group(1))
assert LEN == 660 and FPS == 30


def rng_pair(name):
    m = re.search(rf"export const {name} = \[(\d+), (\d+)\]", TL); return int(m.group(1)), int(m.group(2))


TOWER_X = float(re.search(r"export const TOWER = \{ x: (\d+)", TL).group(1))
PRESSES = [(int(a), int(b), c) for a, b, c in
           re.findall(r"\[(\d+), (\d+), \"(\w+)\"\]", re.search(r"export const PRESSES[^=]*= \[(.*?)\];", TL, re.S).group(1))]
BOLTS = [(int(a), float(s), float(eval(x.replace("TOWER.x", str(TOWER_X))))) for a, s, x in
         re.findall(r"\[(\d+), ([\d.]+), ([^\]]+)\]", re.search(r"export const BOLTS[^=]*= \[(.*?)\];", TL, re.S).group(1))]
P_PRESS = int(re.search(r"export const P_PRESS = (\d+);", TL).group(1))
PIGEON, TRIPOD, CARDF, SIL, FREEZE = (rng_pair(n) for n in ("PIGEON", "TRIPOD_FALL", "CARD_FULL", "SILENCE", "FREEZE"))
assert PRESSES[0][0] == 0 and len(BOLTS) == 7, (PRESSES, BOLTS)

N = int(round(SR * LEN / FPS))
TF = np.arange(N) * FPS / SR
RG = np.random.default_rng(999)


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
def at(x, sec, n): y = np.zeros(n); i = int(sec * SR); y[i:i + len(x)] += x[:max(0, n - i)]; return y


class Bus:
    """circular: anything past the end wraps to the start (the loop is sample-exact)"""
    def __init__(self):
        self.dry = np.zeros((2 * N, 2)); self.wet = np.zeros((2 * N, 2))
    def put(self, sig, f, pan=0.0, g=1.0, wet=0.15):
        l, r = np.sqrt(np.clip(1 - pan, 0, 1)), np.sqrt(np.clip(1 + pan, 0, 1))
        s = (np.stack([sig * l, sig * r], 1) if sig.ndim == 1 else sig)[:N] * g
        i = int(round(f / FPS * SR)) % N
        self.dry[i:i + len(s)] += s
        self.wet[i:i + len(s)] += wet * s
    def fold(self, x): return x[:N] + x[N:]


AMB, THN, X = Bus(), Bus(), Bus()   # roof cues (ducked in SILENCE + FREEZE), thunder (gated), un-ducked (shutters, freeze, heart...)


# ------------------------------------------------------------------ synths (mono)
def shutter_old(g=1.0, big=False):
    """his scratched old camera: a sharp 'click' (shutter) + the mirror 'chunk' 35 ms later + a small return click"""
    n = int((0.9 if big else 0.4) * SR); t = tt(n)
    click = hp(noise(n), 2500) * np.exp(-t / 0.0012) * 1.2 + res(imp(n), 3400, 0.993) * 20 * np.exp(-t / 0.01)
    d1 = 0.035 if not big else 0.05
    t1 = np.clip(t - d1, 0, None); on1 = t >= d1
    chunk = (bp(noise(n), 350, 2600) * np.exp(-t1 / (0.012 if not big else 0.03)) * 1.1
             + res(imp(n), 880, 0.99) * 0 + chirp(140 + 120 * np.exp(-t1 / 0.01), n) * np.exp(-t1 / (0.03 if not big else 0.09)) * (0.9 if not big else 1.6)) * on1
    ring = res(np.where(np.abs(t - d1) < 1 / SR, 1.0, 0.0), 1250, 0.996) * 14 * on1
    d2 = d1 + (0.06 if not big else 0.11)
    t2 = np.clip(t - d2, 0, None); on2 = t >= d2
    ret = (hp(noise(n), 1800) * np.exp(-t2 / 0.002) * 0.5 + res(np.where(np.abs(t - d2) < 1 / SR, 1.0, 0.0), 2600, 0.99) * 8) * on2
    x = click + chunk + ring * np.exp(-t1 / 0.04) + ret
    if big:  # a heavy body thump + a long metallic ring under the freeze
        x += chirp(55 + 90 * np.exp(-t1 / 0.02), n) * np.exp(-t1 / 0.16) * 1.4 * on1
        x += sum(np.sin(2 * np.pi * f * t1) * np.exp(-t1 / dd) * a for f, dd, a in ((1530, 0.25, 0.12), (2470, 0.18, 0.08), (3890, 0.12, 0.05))) * on1
    return g * x


def tick(g=1.0):
    """the pro camera's electronic shutter: two tiny high ticks 25 ms apart"""
    n = int(0.12 * SR); t = tt(n)
    a = hp(noise(n), 4000) * np.exp(-t / 0.0007) + res(imp(n), 5200, 0.99) * 6 * np.exp(-t / 0.004)
    return g * mix(a, delay(a * 0.6, 0.025))[:n]


def detent(g=1.0, f0=2300):
    n = int(0.06 * SR); t = tt(n)
    return g * (hp(noise(n), 2000) * np.exp(-t / 0.0008) * 0.8 + res(imp(n), f0, 0.99) * 10 * np.exp(-t / 0.005))


def plastic_click(g=1.0, f0=1800):
    n = int(0.1 * SR); t = tt(n)
    return g * (bp(noise(n), 1200, 8000) * np.exp(-t / 0.0015) + res(imp(n), f0, 0.985) * 12 * np.exp(-t / 0.01)
                + res(imp(n), f0 * 2.13, 0.98) * 6 * np.exp(-t / 0.006))


def whoosh(dur, g=1.0, f0=300, f1=2500):
    n = int(dur * SR); t = tt(n); u = t / dur
    x = noise(n); y = np.zeros(n); seg = 12
    for j in range(seg):
        a, b = j * n // seg, (j + 1) * n // seg; fm = f0 + (f1 - f0) * ((j + 0.5) / seg)
        y[a:b] = bp(x, fm * 0.6, min(fm * 1.6, 20000))[a:b]
    return g * y * np.sin(np.pi * u) ** 1.5


def thunder(s, g=1.0, seed=0):
    """a thunder stroke of strength s: close (s ~1) = a tearing crack + boom + long rumble; far = a low late rumble"""
    r = np.random.default_rng(seed)
    dur = 2.5 + 3.0 * s; n = int(dur * SR); t = tt(n)
    sm = lambda x, f: lp(x, f, 2)
    # rumble: low noise with a lumpy slow envelope (rolling)
    lump = sm(np.abs(r.standard_normal(n)), 6) * 8
    lump = 0.4 + lump / (np.max(lump) + 1e-9)
    att = 0.004 if s > 0.75 else 0.06 + 0.25 * (1 - s)
    env = np.minimum(1, t / att) * np.exp(-t / (0.6 + 1.6 * s))
    rumble = lp(r.standard_normal(n), 90 + 260 * s, 4) * lump * env * (2.2 + 1.5 * s)
    x = rumble
    if s > 0.45:  # the tearing crackle (a few hundred ms of ripping noise bursts)
        cr = np.zeros(n)
        for j in range(int(10 + 30 * s)):
            tj = r.uniform(0, 0.08 + 0.3 * s) ** 1.6
            i = int(tj * SR); m = int(r.uniform(0.004, 0.02) * SR)
            cr[i:i + m] += r.standard_normal(m) * np.exp(-np.arange(m) / (m / 3)) * r.uniform(0.4, 1.0) * np.exp(-tj / 0.3)
        x = x + bp(cr, 400, 7000) * (s - 0.4) * 3.0
    if s > 0.75:  # the crack + boom
        crack = hp(r.standard_normal(n), 1500) * np.exp(-t / 0.004) * 2.5 + bp(r.standard_normal(n), 200, 3000) * np.exp(-t / 0.03) * 1.6
        boom = chirp(32 + 70 * np.exp(-t / 0.04), n) * np.exp(-t / 0.45) * np.minimum(1, t / 0.003) * 2.0
        x = x + (crack + boom) * (s - 0.6) * 2.5
    return g * x


def rumble_deep(dur, g=1.0, seed=7):
    """one deep distant roll (no crack): sub + low noise, slow rise and fall"""
    r = np.random.default_rng(seed); n = int(dur * SR); t = tt(n); u = t / dur
    lump = 0.5 + 0.5 * lp(np.abs(r.standard_normal(n)), 4, 2) / 0.2
    x = lp(r.standard_normal(n), 120, 4) * 3.0 * np.clip(lump, 0.3, 1.6) + chirp(38 + 6 * np.sin(2 * np.pi * 0.7 * t), n) * 0.35
    return g * x * np.sin(np.pi * np.minimum(1, u * 1.6)) ** 1.2 * np.clip((1 - u) / 0.6, 0, 1) ** 1.5


def umbrella_pop(g=1.0):
    """an umbrella snapped open: a short whoosh, a nylon 'fwump' and the runner latch click"""
    n = int(0.5 * SR); t = tt(n)
    fw = bp(noise(n), 180, 1600) * np.minimum(1, t / 0.01) * np.exp(-t / 0.06) * 1.3
    snapn = bp(noise(n), 1500, 7000) * np.exp(-t / 0.008) * 0.7
    latch = delay(plastic_click(0.7, 2600), 0.05)[:n]
    return g * mix(fw + snapn, latch)[:n]


def umbrella_rain(dur, g=1.0, rate=55):
    """rain drumming on a taut umbrella: dense taps through the fabric's low resonance"""
    n = int(dur * SR); x = np.zeros(n)
    k = int(rate * dur); idx = RG.integers(0, n, k); x[idx] = RG.uniform(0.3, 1.0, k)
    y = res(x, 720, 0.985) * 4 + res(x, 1500, 0.98) * 2 + hp(x, 3000) * 0.6
    u = tt(n) / dur
    return g * y * np.minimum(1, u / 0.05) * np.minimum(1, (1 - u) / 0.1)


def flaps(dur, g=1.0, rate=9.0):
    """pigeon wing flaps: soft feather 'fwp' bursts at the wing rate"""
    n = int(dur * SR); y = np.zeros(n); k = int(dur * rate)
    for j in range(k):
        m = int(0.05 * SR); tm = tt(m)
        b = bp(noise(m), 350, 3500) * np.sin(np.pi * tm / 0.05) ** 2 * RG.uniform(0.7, 1.0)
        i = int((j / rate + RG.uniform(-0.008, 0.008)) * SR)
        if 0 <= i < n: y[i:i + m] += b[:n - i]
    return g * y


def coo(g=1.0):
    """a pigeon's 'croo-oo': a throaty low glide with a burr"""
    n = int(0.75 * SR); t = tt(n); y = np.zeros(n)
    for a, d, f0, f1 in ((0.0, 0.28, 330, 420), (0.33, 0.38, 430, 300)):
        m = int(d * SR); tm = tt(m)
        f = f0 + (f1 - f0) * tm / d
        s = chirp(f, m) * (1 + 0.6 * np.sin(2 * np.pi * 34 * tm)) + 0.3 * chirp(f * 2, m)
        s = lp(s, 1200) * np.sin(np.pi * tm / d) ** 0.8
        i = int(a * SR); y[i:i + m] += s
    return g * y


def clank(g=1.0, base=None, seed=None):
    """a light aluminium tripod leg hitting concrete: inharmonic metal partials + a knock"""
    r = np.random.default_rng(seed) if seed is not None else RG
    n = int(0.45 * SR); t = tt(n); base = base or r.uniform(700, 1100)
    x = sum(np.sin(2 * np.pi * base * m * t + r.uniform(0, 6)) * np.exp(-t / (0.12 / m ** 0.5)) * a
            for m, a in ((1, 0.8), (1.71, 0.5), (2.63, 0.35), (3.79, 0.2)))
    knock = bp(r.standard_normal(n), 300, 4000) * np.exp(-t / 0.006) * 1.2
    return g * (x * np.minimum(1, t / 0.0005) + knock)


def splash(g=1.0, dur=0.6):
    """a body diving into a shallow puddle: a wet slap + a spray of droplets"""
    n = int(dur * SR); t = tt(n)
    slap = bp(noise(n), 250, 5000) * np.exp(-t / 0.04) * 1.2 + lp(noise(n), 400) * np.exp(-t / 0.08) * 0.8
    drops = np.zeros(n)
    for j in range(40):
        m = int(0.012 * SR); tm = tt(m); f = RG.uniform(1500, 4500)
        s = np.sin(2 * np.pi * (f + 3000 * tm / 0.012) * tm) * np.exp(-tm / 0.004)
        i = int((0.03 + RG.exponential(0.12)) * SR)
        if i < n - m: drops[i:i + m] += s * RG.uniform(0.2, 0.7)
    return g * (slap + drops)


def slide(dur, g=1.0):
    """his body sliding on the wet roof"""
    n = int(dur * SR); u = tt(n) / dur
    return g * (lp(noise(n), 1500) * 0.7 + bp(noise(n), 2000, 6000) * 0.15) * np.sin(np.pi * u) ** 0.8


def beep(g=1.0, f=2400, dur=0.08):
    n = int(dur * SR); t = tt(n)
    x = np.sign(np.sin(2 * np.pi * f * t)) * 0.35 + np.sin(2 * np.pi * f * t) * 0.65
    return g * lp(x, 6000) * np.minimum(1, t / 0.002) * np.clip((dur - t) / 0.004, 0, 1)


def heartbeat(g=1.0):
    n = int(0.6 * SR); t = tt(n)
    def thump(t0, a, f0):
        tm = np.clip(t - t0, 0, None)
        return chirp(f0 + 40 * np.exp(-tm / 0.02), n) * np.exp(-tm / 0.07) * np.minimum(1, tm / 0.006) * (t >= t0) * a
    return g * lp(thump(0, 1.0, 48) + thump(0.2, 0.7, 56), 180)


def breath(g=1.0, dur=0.5, inhale=True):
    n = int(dur * SR); u = tt(n) / dur
    x = bp(noise(n), 700, 3500) * 0.6 + bp(noise(n), 2500, 6000) * 0.25
    return g * x * (u if inhale else 1 - u) ** 0.8 * np.sin(np.pi * u) ** 0.5


def voice(f0, dur, g=1.0, vowel="u", glide=0.0, breath_=0.1, seed=None):
    """a wordless vocal noise: a buzzy glottal pulse through vowel formants (hums, laughs)"""
    r = np.random.default_rng(seed) if seed is not None else RG
    n = int(dur * SR); t = tt(n); u = t / dur
    f = f0 * (1 + glide * u) * (1 + 0.01 * np.sin(2 * np.pi * 5.5 * t))
    ph = np.cumsum(f) / SR
    src = (2 * (ph % 1) - 1) ** 3 + breath_ * r.standard_normal(n)
    F = {"u": ((300, 0.9), (870, 0.4), (2240, 0.15)), "a": ((700, 1.0), (1220, 0.6), (2600, 0.2)),
         "m": ((250, 1.0), (1000, 0.08), (2200, 0.03))}[vowel]
    x = sum(a * bp(src, fm * 0.85, fm * 1.18) for fm, a in F)
    return g * x * np.minimum(1, t / 0.02) * np.clip((dur - t) / 0.06, 0, 1)


def hum_laugh(g=1.0, f0=150, k=5, gap=0.14):
    """'hm-hm-hm-hm': a happy closed-mouth laugh, each pulse a touch lower"""
    y = np.zeros(int((k * gap + 0.25) * SR))
    for j in range(k):
        s = voice(f0 * (1 - 0.03 * j), 0.1, 1 - 0.1 * j, "m", 0.05, 0.3); i = int(j * gap * SR); y[i:i + len(s)] += s
    return g * y


def pad(freqs, dur, g=1.0, att=0.6, rel=1.0, bright=1800):
    """a warm swell: detuned saws through a soft low-pass"""
    n = int(dur * SR); t = tt(n); x = np.zeros(n)
    for f in freqs:
        for d in (-0.004, 0.0, 0.005):
            ph = np.cumsum(np.full(n, f * (1 + d))) / SR
            x += 2 * (ph % 1) - 1
    x = lp(x, bright, 2) / len(freqs)
    return g * x * np.minimum(1, t / att) ** 1.6 * np.clip((dur - t) / rel, 0, 1) ** 1.3


def bell(g=1.0, f0=1046.5, dur=2.5):
    n = int(dur * SR); t = tt(n)
    x = sum(np.sin(2 * np.pi * f0 * m * t) * np.exp(-t / (dur / (1 + 2 * j))) * a
            for j, (m, a) in enumerate(((1, 1.0), (2.0, 0.4), (2.76, 0.25), (5.4, 0.1))))
    return g * x * np.minimum(1, t / 0.002)


def cricket(dur, g=1.0, f=4600, seed=0):
    """a field cricket: chirps of 3-4 pulses at ~30 Hz, a chirp every ~0.55 s"""
    r = np.random.default_rng(seed); n = int(dur * SR); t = tt(n); y = np.zeros(n)
    per = r.uniform(0.5, 0.62); c = r.uniform(0, per)
    while c < dur - 0.2:
        for p in range(r.integers(3, 5)):
            m = int(0.018 * SR); tm = tt(m)
            i = int((c + p * 0.034) * SR)
            if i + m < n: y[i:i + m] += np.sin(2 * np.pi * f * tm) * np.sin(np.pi * tm / 0.018) ** 2
        c += per * r.uniform(0.95, 1.05)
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
def cdrops(rate, f_lo, f_hi, seed):
    """rain drops / puddle plips placed on the circle (wrapping)"""
    r = np.random.default_rng(seed); y = np.zeros(N); k = int(rate * N / SR)
    m = int(0.01 * SR); tm = tt(m)
    for i in r.integers(0, N, k):
        f = r.uniform(f_lo, f_hi)
        s = np.sin(2 * np.pi * (f + 2500 * tm / 0.01) * tm) * np.exp(-tm / 0.0025) * r.uniform(0.2, 1.0) ** 2
        j = (i + np.arange(m)) % N; y[j] += s
    return y


def storm_at(t):  # == tl.stormAt
    lerp = lambda a, b, u: a + (b - a) * u
    return np.where(t < 352, 1.0, np.where(t < 420, lerp(1, 0.45, (t - 352) / 68), np.where(t < 466, 0.45, np.where(
        t < 530, lerp(0.45, 0, (t - 466) / 64), np.where(t < 620, 0.0, np.clip((t - 620) / 40, 0, 1))))))


assert abs(storm_at(np.array([LEN - 1e-6]))[0] - storm_at(np.array([0.0]))[0]) < 0.01   # the seam is continuous

# rain: a bright hiss + a body + dense drops on the roof / puddles; wind: low gusting band + a thin whistle
rain = np.stack([cband(1800, 11000, 2, 1) * 0.55 + cband(250, 1600, 2, 2) * 0.35 + cdrops(380, 1800, 5000, 3) * 0.9,
                 cband(1800, 11000, 2, 4) * 0.55 + cband(250, 1600, 2, 5) * 0.35 + cdrops(380, 1800, 5000, 6) * 0.9], 1)
gust = np.clip(1 + 0.4 * sine_bed(0.3) + 0.25 * sine_bed(0.8) + 0.12 * sine_bed(1.7), 0.25, None)
wind = np.stack([cband(45, 650, 2, 11) * 0.8 + cband(900, 1150, 4, 12) * 0.12,
                 cband(45, 650, 2, 13) * 0.8 + cband(860, 1100, 4, 14) * 0.12], 1) * gust[:, None]

# ================================================================== cues
pan_x = lambda x: float(np.clip((x - 540) / 540 * 0.75, -0.85, 0.85))
HERO, PERFP = 0.28, -0.4

# his camera at every press (frame 0 sits on the seam: circular); the #999 press = the freeze's big ka-chunk at 466
for f, n, kind in PRESSES:
    if kind == "final":
        continue
    X.put(shutter_old(1.0), f, HERO, 1.0, 0.12)
X.put(shutter_old(1.0, big=True), FREEZE[0], 0.0, 1.0, 0.45)
X.put(tick(1.0), P_PRESS, PERFP, 0.3, 0.15)

# thunder after each bolt: delay by strength (s 1 = now, s 0.3 = ~1.1 s late); the 465 bolt = the huge crack
for j, (f, s, x) in enumerate(BOLTS):
    d = (1 - s) * 1.6 * FPS
    THN.put(thunder(s, seed=100 + j), f + d, pan_x(x), 0.3 + 0.3 * s ** 2 + (0.35 if s >= 1 else 0), 0.25)
# a far rumble as the storm rolls back in for the loop
THN.put(thunder(0.35, seed=150), 628, -0.5, 0.5, 0.3)

# ~66-72 he turns a dial: 4 detents
for j, f in enumerate((64, 66, 68, 70)):
    AMB.put(detent(0.9, 2200 + 120 * j), f, HERO, 0.35, 0.1)
# the perfectionist's focus ring / meter fiddles (tiny, left)
for f in (40, 52, 90, 104, 150, 240, 285):
    AMB.put(detent(0.5, 1700), f, PERFP, 0.18, 0.1)
# ~130 the umbrella pop, then rain drumming on it while he holds it (132-192)
AMB.put(whoosh(0.18, 0.8, 400, 1800), 125, HERO, 0.35, 0.1)
AMB.put(umbrella_pop(1.0), 130, HERO, 0.6, 0.15)
AMB.put(umbrella_rain(2.0, 1.0), 132, HERO + 0.05, 0.16, 0.1)
# 186-206 the pigeon: flaps in (186-192), lands, a coo (~196), flaps off (204-210)
p0, p1 = PIGEON
AMB.put(flaps((192 - p0) / FPS, 1.0, 9.5), p0, HERO + 0.3, 0.42, 0.15)
AMB.put(plastic_click(0.4, 1400), 192, HERO, 0.25, 0.1)
AMB.put(coo(1.0), 194, HERO + 0.05, 0.3, 0.15)
AMB.put(flaps(0.25, 1.2, 12.0), p1 - 2, HERO + 0.1, 0.5, 0.15)
AMB.put(whoosh(0.35, 0.8, 500, 2500), p1, HERO + 0.4, 0.3, 0.15)
# 312-324 the gust, the tripod clatter, his dive + splash (the camera fires at 320 inside it)
t0, t1 = TRIPOD
AMB.put(whoosh(0.9, 1.0, 150, 1400), t0 - 6, -0.2, 0.75, 0.2)
AMB.put(whoosh(0.5, 0.7, 400, 3500), t0 - 1, 0.1, 0.4, 0.2)
for j, (f, b) in enumerate(((t0 + 2, 820), (t0 + 3.5, 1040), (t0 + 5, 760), (t0 + 6.2, 930))):
    AMB.put(clank(1.0 - 0.15 * j, b, seed=200 + j), f, HERO + 0.15, 0.4, 0.15)
AMB.put(slide(0.25, 1.0), 317, HERO - 0.05, 0.45, 0.1)
AMB.put(splash(1.0), 320.5, HERO, 0.55, 0.2)
AMB.put(voice(118, 0.2, 0.9, "a", -0.2, 0.5, seed=210), 318, HERO, 0.12, 0.15)
# 352 CARD FULL: two beeps; 370-405 the card swap (door open, eject, insert, door shut); his shaky breath
c0, c1 = CARDF
X.put(beep(1.0, 2400), c0, HERO, 0.22, 0.1)
X.put(beep(1.0, 2400), c0 + 4, HERO, 0.22, 0.1)
X.put(beep(1.0, 1600, 0.16), c0 + 8, HERO, 0.18, 0.1)
for f, f0, g in ((372, 1500, 0.7), (380, 3100, 0.9), (381.5, 2200, 0.5), (394, 2600, 0.8), (403, 1400, 0.8)):
    X.put(plastic_click(g, f0), f, HERO - 0.05, 0.32, 0.1)
X.put(bp(noise(int(0.12 * SR)), 2000, 7000) * np.sin(np.pi * tt(int(0.12 * SR)) / 0.12), 391, HERO, 0.05, 0.1)
X.put(breath(0.8, 0.6, True), 375, HERO, 0.06, 0.15)
X.put(breath(0.8, 0.7, False), 388, HERO, 0.06, 0.15)
# SILENCE 420-465: one deep rumble ~428 + a heartbeat (accelerating) + his held breath
X.put(rumble_deep(2.2, 1.0), 426, -0.2, 0.4, 0.3)
for f in (432, 450, 463):
    X.put(heartbeat(1.0), f, 0.0, 0.42, 0.05)
X.put(breath(0.9, 0.7, True), 440, HERO, 0.07, 0.15)
# the FREEZE: (466 ka-chunk above) a warm swell under L2 (F add9) + a soft gold bell as the rim lands
fz0, fz1 = FREEZE
X.put(pad([87.31, 130.81, 174.61, 220.0, 261.63, 392.0, 523.25], (fz1 + 8 - (fz0 + 1)) / FPS, 1.0, 0.7, 0.45, 2200), fz0 + 1, 0.0, 0.2, 0.5)
X.put(bell(1.0, 1046.5, 2.6), fz0 + 7, 0.1, 0.05, 0.5)
X.put(bell(1.0, 1568.0, 2.2), fz0 + 9, -0.1, 0.03, 0.5)
X.put(whoosh(0.35, 0.5, 2500, 9000), fz0, 0.0, 0.2, 0.3)
# 527-545 back on the roof: his hummed laugh (soaked, fist up)
X.put(hum_laugh(1.0, 158, 5), 528, HERO, 0.22, 0.2)
X.put(breath(0.9, 0.35, False), 536, HERO, 0.07, 0.15)
X.put(hum_laugh(1.0, 150, 4, 0.13), 539, HERO, 0.18, 0.2)
# 545 the perfectionist's quiet tick (above) + crickets in the empty sky (548 -> fading as the rain returns)
for j, (f, pan, fr) in enumerate(((548, -0.6, 4600), (556, 0.55, 4300), (566, -0.1, 4900))):
    cr = cricket((640 - f) / FPS, 1.0, fr, seed=300 + j)
    X.put(cr * np.clip((((f + tt(len(cr)) * FPS) - f) / 6), 0, 1) * np.clip((640 - (f + tt(len(cr)) * FPS)) / 24, 0, 1), f, pan, 0.035, 0.25)
# 620-660 the storm rolls back in: a gust swell into the frame-0 shutter
AMB.put(whoosh(1.4, 0.8, 120, 1100), 618, -0.3, 0.45, 0.2)

# ================================================================== reverbs (circular), envelopes, master
def make_ir(rt, bright, pre, seed):
    n = int((rt * 1.3 + pre) * SR); t = tt(n); r = np.random.default_rng(seed); out = []
    for c in range(2):
        x = lp(r.standard_normal(n), bright) * np.exp(-6.91 * t / rt); x[:int(pre * SR)] = 0
        out.append(x / np.sqrt(np.sum(x ** 2)))
    return np.stack(out, 1)
def reverb(wet, ir):
    out = np.zeros_like(wet)
    for c in range(2):
        out[:, c] = np.fft.irfft(np.fft.rfft(wet[:, c]) * np.fft.rfft(np.pad(ir[:, c], (0, N - len(ir)))), N)
    return out


sigA = AMB.fold(AMB.dry) + reverb(AMB.fold(AMB.wet), make_ir(1.2, 4000, 0.02, 1))
sigT = THN.fold(THN.dry) + reverb(THN.fold(THN.wet), make_ir(3.2, 2500, 0.05, 2))
sigX = X.fold(X.dry) + reverb(X.fold(X.wet), make_ir(2.2, 4000, 0.03, 3))

storm = np.clip(csmooth(storm_at(TF), 2.0), 0, 1)
s0, s1 = SIL
duck = curve([(0, 1), (s0 - 2, 1), (s0 + 4, 0.1), (s1 - 0.5, 0.1), (s1, 0.6), (fz0 - 0.5, 0.6), (fz0, 0.05), (fz1, 0.05), (fz1 + 1, 1), (LEN, 1)], 0.3)
thGate = curve([(0, 1), (s0 - 1, 1), (s0 + 2, 0.3), (s1 - 0.6, 0.3), (s1 - 0.3, 1), (fz0 + 1, 1), (fz0 + 5, 0.3), (fz1, 0.3), (fz1 + 3, 1), (LEN, 1)], 0.15)
bed = (rain * 0.11 * storm[:, None] ** 0.8 + wind * 0.1 * (0.04 + 0.96 * storm)[:, None]) * duck[:, None]

sfx = bed + sigA * duck[:, None] + sigT * thGate[:, None] + sigX
sfx -= np.mean(sfx, 0)


def master(y):
    ref = np.percentile(np.abs(y), 99.97)
    y = y * 0.62 / ref
    return np.tanh(y / db(-1.0)) * db(-1.0)


out = master(sfx)
assert len(out) == N == int(LEN / FPS * SR)
sf.write(OUT / "sfx_only.wav", out.astype(np.float32), SR, subtype="PCM_24")
pk_ = np.max(np.abs(out)); rms = np.sqrt(np.mean(out ** 2))
w_ = lambda a, b: 20 * np.log10(np.sqrt(np.mean(out[int(a / FPS * SR):int(b / FPS * SR)] ** 2)) + 1e-12)
pkw = lambda a, b: 20 * np.log10(np.max(np.abs(out[int(a / FPS * SR):int(b / FPS * SR)])) + 1e-12)
print(f"sfx_only.wav {len(out) / SR:.3f}s ({len(out) / SR * FPS:.1f} frames) {SR} Hz, peak {20 * np.log10(pk_):.1f} dBFS, RMS {20 * np.log10(rms):.1f} dBFS")
for k, (a, b) in dict(hook=(0, 75), dial=(75, 130), umbrella=(130, 186), pigeon=(186, 258), nobolt=(258, 312), dive=(312, 352),
                      cardfull=(352, 420), SILENCE=(421, 465), crack=(465, 470), freeze=(470, 526), laugh=(527, 545),
                      crickets=(548, 620), storm_back=(620, LEN)).items():
    print(f"  {k:10s} {a:4d}-{b:4d}  RMS {w_(a, b):6.1f}  peak {pkw(a, b):6.1f}")
print(f"seam: step {np.max(np.abs(out[0] - out[-1])):.5f} vs median |diff| {np.median(np.abs(np.diff(out[:, 0]))):.5f}")
