"""SFX for "THEY TRIED TO BURY HIM." (SCRIPT-franchise3.md #1, src/episodes/bury, FILM read from tl.ts = 600 f = 20.0 s).
SFX ONLY: no music track, no words (the mockers' laughs are hummed). Deterministic (fixed seeds).
Sound story: a night field: soft wind + crickets all film. Frame 0: a shove grunt, a falling whoosh, the body thud at 14.
Every LOADS frame: a shovel scrape (blade into earth) a few frames before, a dirt toss, an earth WHOOMP on landing, heavier
load after load. Hummed mocker chuckles 40-250. Stamps 195-230, a high-five clap ~215, the R.I.P. sign thunk at 222,
footsteps leaving 230-255 (to the left). LAPSE 255-330: the surface goes quiet (beds ducked), rain / frost / rain
time-lapse whooshes, a slow heartbeat, a soft gold shimmer as the roots grow 270-330. The earth CRACK at 336, dirt crumbles
as he climbs 360-400, a deep rising swell into the DROP (boom + the tree's rustling burst) at TREE[0], leaves in the wind
from then on. Footsteps return 440-470 (from the left), a warm chord at 470 (F major), a tiny seed tick in his palm at
SEED_DROP[1], his fist closes at 590, and a soft whoosh carries across the seam into the frame-0 fall + thud.
Seam: cues are laid on a circular buffer (negative frames wrap to the end), beds are exactly N samples, reverbs are circular
FFT convolutions, the gain envelopes are circular: the loop is sample-exact.
usage: .venv/Scripts/python.exe audio/make_audio_bury.py -> audio/bury/sfx_only.wav (48 kHz, 24-bit, stereo)"""
import pathlib
import re

import numpy as np
import soundfile as sf
from scipy import signal as sps

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "bury"
OUT.mkdir(exist_ok=True)
SR = 48000

# ------------------------------------------------------------------ read the contract (tl.ts)
TL = (HERE.parent / "src" / "episodes" / "bury" / "tl.ts").read_text(encoding="utf-8")
LEN = int(re.search(r"export const FILM = (\d+);", TL).group(1))
FPS = int(re.search(r"export const FPS = (\d+);", TL).group(1))
LOADS = [int(f) for f, _ in re.findall(r"\[(\d+), \"([A-Z]+)\"\]", re.search(r"export const LOADS[^\n]*", TL).group(0))]
def tseg(name): return tuple(int(x) for x in re.search(rf"\b{name}: \[(\d+), (\d+)\]", TL).group(1, 2))
FALL, SHOVEL, STAMP, LEAVE, LAPSE, HAND, CLIMB, TREE, RETURN, LOOP = (tseg(n) for n in
    ("FALL", "SHOVEL", "STAMP", "LEAVE", "LAPSE", "HAND", "CLIMB", "TREE", "RETURN", "LOOP"))
SEED_DROP = tuple(int(x) for x in re.search(r"SEED_DROP = \[(\d+), (\d+)\]", TL).group(1, 2))
LAND = 14                     # "lands 14" (T.FALL comment)
RIP = 222                     # R.I.P. sign pushed in (T.STAMP comment)
CLAP = 215                    # the high-five
CRACK = 336                   # the hand breaks the surface (T.HAND comment)
STOP_LOOK = 470               # the mockers stop and look UP (T.RETURN comment)
FIST = 590                    # his fist closes (T.LOOP comment)
assert len(LOADS) == 7 and LEN == 600, (LOADS, LEN)

N = int(round(SR * LEN / FPS))
TF = np.arange(N) * FPS / SR  # frame time of every sample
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
def slow_rand(n, rate, r):
    k = int(n / SR * rate) + 4; v = r.standard_normal(k)
    return np.interp(tt(n) * rate, np.arange(k), v)


# ------------------------------------------------------------------ circular buses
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


SURF, UNDER, DROPB = Bus(), Bus(), Bus()   # the surface (ducked in the lapse), underground (heart, shimmer), the drop/chord


# ------------------------------------------------------------------ synths (mono)
def voice(f0, dur, formants, g=1.0, breath=0.15, seed=0):
    """a short voiced sound: band-limited glottal pulse train through formants (f0 is an array or a number)"""
    r = np.random.default_rng(seed)
    n = int(dur * SR)
    f = np.broadcast_to(f0, (n,)).astype(float)
    ph = 2 * np.pi * np.cumsum(f) / SR
    src = sum(np.sin(k * ph) / k ** 1.1 for k in range(1, 30)) + breath * r.standard_normal(n)
    return g * sum(a * bp(src, fc * 0.85, fc * 1.18) for fc, a in formants)


def grunt(g=1.0):
    """the shove: a short strained 'hnh' (pitch drops), breath first"""
    n = int(0.32 * SR); t = tt(n); u = t / 0.32
    f0 = 135 - 40 * u
    v = voice(f0, 0.32, ((420, 1.0), (1200, 0.5), (2500, 0.15)), 1.0, 0.35, 11)
    e = np.minimum(1, t / 0.03) * np.clip((0.32 - t) / 0.12, 0, 1) ** 1.3
    br = bp(noise(n), 800, 3500) * np.exp(-t / 0.05) * 0.4
    return g * (v * e + br) * 0.8


def chuckle(f_base, syl=5, g=1.0, seed=0):
    """a hummed wordless 'hm-hm-hm-hm' chuckle: nasal voiced bursts, pitch stepping down"""
    r = np.random.default_rng(seed)
    rate = r.uniform(5.2, 6.6); sl = 1 / rate
    n = int((syl * sl + 0.25) * SR); y = np.zeros(n)
    for i in range(syl):
        d = sl * r.uniform(0.62, 0.8); m = int(d * SR); t = tt(m)
        f0 = f_base * (1.22 - 0.05 * i) * (1 + 0.04 * np.sin(np.pi * t / d)) * r.uniform(0.97, 1.03)
        v = voice(f0, d, ((260, 1.0), (900, 0.25), (2300, 0.08)), 1.0, 0.08, seed * 31 + i)
        e = np.minimum(1, t / 0.012) * np.clip((d - t) / 0.05, 0, 1) * (1 - 0.1 * i)
        h = bp(r.standard_normal(m), 600, 3000) * np.exp(-t / 0.02) * 0.25        # the breathy 'h' onset
        j = int(i * sl * SR); y[j:j + m] += lp(v, 1400) * e + h
    return g * y * 0.9


def thud(g=1.0, f0=58, decay=0.09, grit=0.4):
    """a body / earth impact: a low falling sine thump + muffled noise + dirt grit"""
    n = int(0.7 * SR); t = tt(n)
    body = chirp(f0 + 70 * np.exp(-t / 0.012), n) * np.exp(-t / decay) * np.minimum(1, t / 0.002)
    slap = lp(noise(n), 500) * np.exp(-t / 0.025) * 0.6
    gr = crumble(0.35, 1.0, 12)[:n] * grit
    return g * mix(body + slap, gr)


def crumble(dur=0.4, g=1.0, k=14):
    """dirt grains pattering: tiny filtered ticks with a falling density + a soft hiss"""
    n = int((dur + 0.06) * SR); y = np.zeros(n)
    for _ in range(k):
        i = int(RG.random() ** 1.8 * dur * SR); m = int(RG.uniform(0.004, 0.015) * SR)
        y[i:i + m] += bp(noise(m), RG.uniform(500, 1500), RG.uniform(2500, 6000)) * RG.uniform(0.2, 1.0) * np.exp(-tt(m) / 0.004)
    t = tt(n)
    hiss = bp(noise(n), 900, 5000) * np.exp(-t / (dur * 0.35)) * 0.12
    return g * (y + hiss)


def scrape(g=1.0, dur=0.28):
    """a steel shovel blade pushed into earth: gritty band noise with two ringing metal partials"""
    n = int(dur * SR); t = tt(n); u = t / dur
    am = 0.6 + 0.4 * np.abs(slow_rand(n, 60, RG))
    grit = bp(noise(n), 1200, 7000) * am
    ring = (res(noise(n) * 0.04, RG.uniform(1700, 1900), 0.9995) + res(noise(n) * 0.03, RG.uniform(3000, 3300), 0.9995)) * 6
    e = np.minimum(1, t / 0.03) * np.clip((dur - t) / 0.06, 0, 1) * (0.6 + 0.4 * u)
    crunch = lp(noise(n), 900) * e * 0.5
    return g * ((grit * 0.55 + ring) * e + crunch) * 0.7


def toss(g=1.0, dur=0.25):
    """the dirt flying off the shovel: a soft airy swish"""
    n = int(dur * SR); t = tt(n); u = t / dur
    x = bp(noise(n), 400, 2500) * np.sin(np.pi * u) ** 1.5
    return g * x * 0.35


def whoomp(g=1.0, heavy=1.0):
    """earth landing on a body in a pit: a deep soft whump + a long crumble"""
    n = int(0.9 * SR); t = tt(n)
    body = chirp(42 + 55 * heavy * np.exp(-t / 0.02), n) * np.exp(-t / (0.11 + 0.05 * heavy)) * np.minimum(1, t / 0.003)
    mass = lp(noise(n), 260) * np.exp(-t / (0.05 + 0.03 * heavy)) * 0.9
    return g * mix(body + mass, delay(crumble(0.45 + 0.15 * heavy, 0.9, int(14 + 8 * heavy)), 0.03))


def whoosh(dur, g=1.0, f0=300, f1=1800, seed=0):
    """an airy whoosh whose band sweeps f0 -> f1, swelling in and out"""
    r = np.random.default_rng(seed)
    n = int(dur * SR); t = tt(n); u = t / dur
    x = r.standard_normal(n); y = np.zeros(n); blk = 2048
    for i in range(0, n, blk):
        fc = f0 + (f1 - f0) * (i / n)
        y[i:i + blk] = bp(x[max(0, i - 512):i + blk], fc * 0.6, min(fc * 1.7, 20000))[-len(x[i:i + blk]):]
    return g * y * np.sin(np.pi * u) ** 1.4


def step(g=1.0, size=1.0):
    """a foot on packed earth / grass"""
    n = int(0.2 * SR); t = tt(n)
    th = chirp(75 / size ** 0.5 + 50 * np.exp(-t / 0.01), n) * np.exp(-t / (0.03 * size)) * 0.8
    cr = bp(noise(n), 700, 5000) * np.exp(-t / 0.025) * 0.35
    return g * (th + cr)


def stamp(g=1.0):
    """a boot stamping dirt flat: a heavier step + a grit spray"""
    return g * mix(step(1.0, 1.4) * 1.1, crumble(0.2, 0.5, 6))


def clap(g=1.0):
    """a high-five: one sharp hand slap"""
    n = int(0.18 * SR); t = tt(n)
    x = bp(noise(n), 900, 5000) * np.exp(-t / 0.009) + res(imp(n), 1100, 0.97) * 8 * np.exp(-t / 0.01)
    return g * x


def wood_thunk(g=1.0):
    """the R.I.P. sign stake driven into the mound: a hollow wooden knock + earth thud"""
    n = int(0.5 * SR); t = tt(n)
    knock = res(imp(n), 310, 0.993) * 22 * np.exp(-t / 0.06) + res(imp(n), 720, 0.99) * 9 * np.exp(-t / 0.03)
    click = bp(noise(n), 1500, 6000) * np.exp(-t / 0.004) * 0.6
    return g * mix(knock + click, thud(0.6, 60, 0.07, 0.3))


def heartbeat(g=1.0):
    """lub-dub: two low muffled thumps"""
    n = int(0.5 * SR); t = tt(n)
    def th(a, f0, d):
        return a * chirp(f0 + 25 * np.exp(-t / 0.01), n) * np.exp(-t / d) * np.minimum(1, t / 0.004)
    lub = th(1.0, 50, 0.07) + lp(noise(n), 180) * np.exp(-t / 0.03) * 0.3
    dub = th(0.65, 62, 0.05)
    return g * mix(lub, delay(dub, 0.17)[:n])


def bell(f, dur=1.2, g=1.0, att=0.004):
    """a soft glassy twinkle (sine + inharmonic partials)"""
    n = int(dur * SR); t = tt(n)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / (dur * 0.35)) + 0.3 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / (dur * 0.12)) \
        + 0.15 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / (dur * 0.05))
    return g * x * np.minimum(1, t / att) * 0.4


def pad(freqs, dur, g=1.0, att=0.6, rel=1.5, bright=2500, seed=0):
    """a warm soft chord: detuned saws through a low-pass, slow attack"""
    r = np.random.default_rng(seed)
    n = int(dur * SR); t = tt(n); y = np.zeros(n)
    for f in freqs:
        for d in (-0.004, 0.0, 0.0045):
            ph = 2 * np.pi * np.cumsum(np.full(n, f * (1 + d))) / SR + r.uniform(0, 6.28)
            y += sum(np.sin(k * ph) / k for k in range(1, 12) if k * f < 9000) * 0.3
    y = lp(y, bright, 2)
    e = np.minimum(1, t / att) ** 1.6 * np.clip((dur - t) / rel, 0, 1) ** 1.4
    return g * y * e / len(freqs)


def rustle(dur, g=1.0, seed=0, flutter=40):
    """leaves: band noise chopped by fast random grain envelopes (a lot of little leaf flaps)"""
    r = np.random.default_rng(seed)
    n = int(dur * SR)
    x = bp(r.standard_normal(n), 1800, 9000) * 0.7 + bp(r.standard_normal(n), 500, 1800) * 0.3
    grain = np.clip(slow_rand(n, flutter, r), 0, None) ** 1.5 + 0.15
    return g * x * grain


def crack(g=1.0):
    """the surface breaking: a sharp split + a short earthy rumble + falling clods"""
    n = int(1.0 * SR); t = tt(n)
    snap = hp(noise(n), 1200) * np.exp(-t / 0.006) * 1.2 + bp(noise(n), 300, 2000) * np.exp(-t / 0.03) * 0.6
    rumble = lp(noise(n), 120, 3) * np.exp(-t / 0.25) * 2.5
    return g * mix(snap + rumble, delay(crumble(0.6, 0.9, 24), 0.05))


def boom(g=1.0):
    """the drop: a sub boom (falling 60 -> 38 Hz) with a soft air burst"""
    n = int(2.4 * SR); t = tt(n)
    sub = chirp(38 + 30 * np.exp(-t / 0.08), n) * np.exp(-t / 0.7) * np.minimum(1, t / 0.004)
    air = bp(noise(n), 200, 3000) * np.exp(-t / 0.12) * 0.25
    return g * (sub + air)


def rain(dur, g=1.0, seed=0, frost=False):
    """a time-lapse weather swell: rain hiss + droplets (frost: a crystalline crackle + high glassy hiss)"""
    r = np.random.default_rng(seed)
    n = int(dur * SR); t = tt(n); u = t / dur
    if not frost:
        x = bp(r.standard_normal(n), 1200, 9000) * 0.5 + bp(r.standard_normal(n), 300, 1200) * 0.25
        for _ in range(int(dur * 120)):
            i = r.integers(0, n - 400); m = int(r.uniform(0.002, 0.006) * SR)
            x[i:i + m] += bp(r.standard_normal(m), 2000, 8000) * r.uniform(0.2, 0.8) * np.exp(-tt(m) / 0.0015)
    else:
        x = bp(r.standard_normal(n), 5000, 14000) * 0.35
        for _ in range(int(dur * 70)):
            i = r.integers(0, n - 400); m = int(r.uniform(0.001, 0.004) * SR)
            x[i:i + m] += hp(r.standard_normal(m), 4000) * r.uniform(0.3, 1.0) * np.exp(-tt(m) / 0.001)
    return g * x * np.sin(np.pi * u) ** 1.2


def cloth(g=1.0, dur=0.3):
    n = int(dur * SR); t = tt(n)
    return g * (bp(noise(n), 700, 4500) * 0.6 + bp(noise(n), 200, 800) * 0.3) * np.sin(np.pi * t / dur) ** 1.5


def seed_tick(g=1.0):
    """a tiny seed landing in a palm: a small bright tick + a soft skin pat"""
    n = int(0.25 * SR); t = tt(n)
    tk = res(imp(n), 3400, 0.985) * 14 * np.exp(-t / 0.012) + hp(noise(n), 3000) * np.exp(-t / 0.002) * 0.4
    pat = lp(noise(n), 900) * np.exp(-t / 0.012) * 0.4
    return g * (tk + pat)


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
def cslow(rate, seed):  # a slow circular random wobble (whole cycles over the loop), unit RMS
    r = np.random.default_rng(seed); X = np.zeros(len(FR), complex)
    kmax = max(2, int(rate * LEN / FPS))
    X[1:kmax] = r.standard_normal(kmax - 1) + 1j * r.standard_normal(kmax - 1)
    x = np.fft.irfft(X, N); return x / np.sqrt(np.mean(x ** 2))


# the night wind: low hollow band noise with slow circular gusts + a faint whistle
gust = np.clip(1 + 0.4 * cslow(0.5, 31) + 0.15 * cslow(2.0, 32), 0.25, None)
windb = np.stack([cband(90, 700, 2, 41) * 0.8 + cband(1500, 4000, 2, 42) * 0.08,
                  cband(90, 700, 2, 43) * 0.8 + cband(1500, 4000, 2, 44) * 0.08], 1) * gust[:, None] * 0.03
# leaves in the wind (from the drop on): rustle shaped by the same gusts
leafb = np.stack([cband(1800, 8000, 2, 51), cband(1800, 8000, 2, 52)], 1)
leafb *= (np.clip(cslow(30, 53), 0, None) ** 1.4 + 0.2)[:, None] * gust[:, None] * 0.012
# crickets: 3 crickets, each a 4.3-4.9 kHz tone gated in 3-4 fast pulses per chirp, chirps laid on a circular bus
CRK = Bus()
def cricket_chirp(f, pulses, g):
    n = int(0.16 * SR); t = tt(n); y = np.zeros(n)
    for p in range(pulses):
        a = p * 0.034; m = (t >= a) & (t < a + 0.022)
        y[m] += np.sin(np.pi * (t[m] - a) / 0.022) ** 2
    return g * y * (np.sin(2 * np.pi * f * t) + 0.15 * np.sin(4 * np.pi * f * t))
for ci, (f, period, pan) in enumerate(((4650, 0.62, -0.6), (4320, 0.81, 0.55), (4910, 1.07, 0.15))):
    r = np.random.default_rng(70 + ci); s = r.uniform(0, period)
    while s < LEN / FPS:
        CRK.put(cricket_chirp(f * r.uniform(0.995, 1.005), int(r.integers(3, 5)), r.uniform(0.6, 1.0)), s * FPS, pan, 1.0, 0.3)
        s += period * r.uniform(0.92, 1.08)

# ================================================================== cues
# frame 0: the shove grunt (mocker, left) + his falling whoosh; the soft whoosh starts before the seam (wraps to the end)
SURF.put(grunt(1.0), 0.5, -0.35, 0.55, 0.15)
SURF.put(cloth(0.8, 0.25), 0, -0.1, 0.35, 0.1)
SURF.put(whoosh((LAND + 12) / FPS, 1.0, 1400, 280, 5), -12, 0.0, 0.4, 0.2)      # 588 -> 14: across the seam, falling
SURF.put(thud(1.0, 55, 0.13, 0.6), LAND, 0.0, 1.9, 0.2)                          # the hook: the loudest hit before the drop

# the shovels: scrape (blade into the pile) ~9 f before, the toss ~4 f before, the WHOOMP on landing, heavier each time
for i, f in enumerate(LOADS):
    u = i / (len(LOADS) - 1)
    pan = (-0.45, 0.4, 0.55, -0.45, 0.4, 0.55, -0.45)[i]
    if f - 9 >= 0: SURF.put(scrape(1.0, 0.26), f - 9, pan, 0.3 + 0.12 * u, 0.12)
    else: SURF.put(scrape(1.0, 0.2), f - 7, pan, 0.26, 0.12)
    SURF.put(toss(1.0, 0.18), f - 4, pan * 0.5, 0.35, 0.15)
    SURF.put(whoomp(1.0, 0.6 + 0.9 * u), f, 0.0, 0.55 + 0.35 * u, 0.18)

# the mockers' hummed chuckles 40-250 (three voices, panned to where they stand)
laughs = [(40, 128, -0.5, 5), (62, 104, 0.45, 4), (88, 150, 0.6, 5), (112, 128, -0.5, 6), (138, 104, 0.45, 4),
          (160, 150, 0.6, 5), (180, 128, -0.5, 6), (205, 104, 0.4, 5), (218, 150, 0.2, 7), (232, 128, -0.6, 6),
          (243, 104, -0.75, 5)]
for j, (f, fb, pan, syl) in enumerate(laughs):
    fade = 1.0 if f < 230 else 0.75 - 0.25 * (f - 230) / 20                        # fading as they walk off
    SURF.put(chuckle(fb, syl, 1.0, 100 + j), f, pan, 0.2 * fade, 0.2)

# stamps 195-230, the high-five clap, the R.I.P. sign thunk
for j, f in enumerate(range(STAMP[0] + 1, STAMP[1] - 2, 5)):
    if abs(f - CLAP) < 3 or abs(f - RIP) < 3: continue
    SURF.put(stamp(RG.uniform(0.8, 1.0)), f + RG.uniform(-0.4, 0.4), (-0.35, 0.3, 0.5)[j % 3], 0.45, 0.15)
SURF.put(clap(1.0), CLAP, 0.15, 0.55, 0.3)
SURF.put(wood_thunk(1.0), RIP, 0.05, 0.75, 0.25)

# footsteps leaving to the left 230-255 (three walkers, fading)
for w_, off in enumerate((0, 2.3, 4.1)):
    for f in np.arange(LEAVE[0] + off, LEAVE[1] + 4, 7.5):
        u = (f - LEAVE[0]) / (LEAVE[1] - LEAVE[0])
        SURF.put(step(RG.uniform(0.75, 1.0)), f, -0.2 - 0.7 * u, 0.32 * (1 - 0.75 * u), 0.15)

# the LAPSE: rain / frost / rain swells on the surface (heard from below: on the under bus, muffled later), heartbeat
L0, L1_ = LAPSE
seg = (L1_ - L0) / 3
for j, frost in enumerate((False, True, False)):
    a = L0 + j * seg - 3
    UNDER.put(rain((seg + 8) / FPS, 1.0, 200 + j, frost), a, 0.0, 0.16 if not frost else 0.14, 0.25)
    UNDER.put(whoosh((seg + 6) / FPS, 1.0, 500, 3500, 210 + j), a + 1, (-0.4, 0.4, -0.2)[j], 0.14, 0.3)
for f in np.arange(L0 + 3, CRACK + 6, 22):
    UNDER.put(heartbeat(1.0), f, 0.0, 0.5, 0.05)
UNDER.put(cloth(0.8, 0.35), 258, 0.0, 0.25, 0.1)                                 # he opens his fist
UNDER.put(seed_tick(0.6), 262, 0.0, 0.25, 0.25)                                  # presses the seed into the soil
# the gold shimmer as the roots grow 270-330: twinkles in F major pentatonic, denser + higher as they spread
PENTA = [698.46, 783.99, 880.0, 1046.5, 1174.66, 1396.91, 1567.98, 1760.0]
r = np.random.default_rng(300)
f = 270.0
while f < 330:
    u = (f - 270) / 60
    note = PENTA[int(r.integers(0, 4 + int(4 * u)))] * (2 if r.random() < 0.15 * u else 1)
    UNDER.put(bell(note, r.uniform(0.9, 1.6), 1.0, 0.03), f, r.uniform(-0.5, 0.5), 0.06 + 0.06 * u, 0.6)
    f += r.uniform(3.5, 6.5) * (1 - 0.45 * u)
UNDER.put(pad([349.23, 523.25, 698.46], 2.6, 1.0, 1.2, 0.9, 3500, 301), 272, 0.0, 0.07, 0.5)

# the crack at 336, crumbles as he climbs 360-400
SURF.put(crack(1.0), CRACK, 0.0, 0.85, 0.25)
for f in (342, 352):
    SURF.put(crumble(0.35, 1.0, 12), f, RG.uniform(-0.2, 0.2), 0.45, 0.2)
for f in np.arange(CLIMB[0], CLIMB[1], 6.5):
    SURF.put(crumble(RG.uniform(0.25, 0.45), 1.0, 12), f + RG.uniform(-1, 1), RG.uniform(-0.3, 0.3), 0.5, 0.2)
    SURF.put(cloth(0.6, 0.25), f + 2, 0.0, 0.18, 0.1)

# the DROP: a deep rising swell into TREE[0], then a boom + the tree's rustling burst, the swell blooming on to 440
D0 = TREE[0]
sw_d = (D0 - 350) / FPS
n = int(sw_d * SR); t_ = tt(n); u_ = t_ / sw_d
swell = sum(np.sin(2 * np.pi * np.cumsum(np.full(n, fq) * (1 + 0.06 * u_ ** 2)) / SR) * a for fq, a in ((43.65, 1.0), (87.31, 0.6), (130.81, 0.35), (174.61, 0.2)))
swell = swell + bp(noise(n), 200, 1500) * 0.15 * u_
swell = (lp(swell, 300) * (1 - u_ ** 2) + lp(swell, 2800) * u_ ** 2) * u_ ** 2.4                # the filter opens as it rises
DROPB.put(swell, 350, 0.0, 0.5, 0.3)
DROPB.put(boom(1.0), D0, 0.0, 1.0, 0.35)
DROPB.put(whoosh(0.9, 1.0, 250, 4000, 401), D0 - 2, 0.0, 0.45, 0.35)
DROPB.put(rustle((TREE[1] - D0 + 30) / FPS, 1.0, 402, 55) * np.sin(np.pi * np.minimum(1, tt(int((TREE[1] - D0 + 30) / FPS * SR)) / 0.3) / 2)
          * np.exp(-tt(int((TREE[1] - D0 + 30) / FPS * SR)) / 1.4), D0 + 1, 0.15, 0.5, 0.35)
DROPB.put(pad([87.31, 174.61, 261.63, 349.23, 440.0], (TREE[1] - D0 + 30) / FPS, 1.0, 0.05, 1.4, 1800, 403), D0, 0.0, 0.22, 0.4)
SURF.put(cloth(0.7, 0.3), 410, 0.3, 0.2, 0.3)                                     # the R.I.P. sign lifted (a wood creak)
n = int(0.6 * SR); t_ = tt(n)
SURF.put(res(noise(n) * 0.03, 240, 0.998) * 8 * np.sin(np.pi * t_ / 0.6) * (1 + 0.5 * np.sin(2 * np.pi * 9 * t_)), 412, 0.3, 0.25, 0.3)

# the mockers come back from the left 440-470, stop; a warm chord as they look UP
for w_, off in enumerate((0, 2.1, 4.4)):
    for f in np.arange(RETURN[0] + off, STOP_LOOK - 1, 7.5):
        u = (f - RETURN[0]) / (STOP_LOOK - RETURN[0])
        SURF.put(step(RG.uniform(0.75, 1.0)), f, -0.85 + 0.6 * u, 0.15 + 0.2 * u, 0.15)
SURF.put(cloth(0.6, 0.3), STOP_LOOK + 1, -0.3, 0.2, 0.15)
DROPB.put(pad([174.61, 220.0, 261.63, 349.23, 523.25], 3.4, 1.0, 0.5, 1.8, 2600, 470), STOP_LOOK, 0.0, 0.3, 0.45)
DROPB.put(bell(1396.91, 1.8, 1.0, 0.01), STOP_LOOK + 2, 0.2, 0.05, 0.6)

# the seed: a little air as it falls, a tiny tick in his palm, the fist closes; a soft whoosh into the seam
DROPB.put(whoosh((SEED_DROP[1] - SEED_DROP[0]) / FPS, 1.0, 2500, 900, 520), SEED_DROP[0], 0.1, 0.06, 0.3)
DROPB.put(bell(2093.0, 0.9, 1.0, 0.003), SEED_DROP[1], 0.05, 0.05, 0.5)
SURF.put(seed_tick(1.0), SEED_DROP[1], 0.05, 0.5, 0.2)
SURF.put(cloth(0.7, 0.3), FIST - 3, 0.0, 0.3, 0.1)
SURF.put(lp(noise(int(0.12 * SR)), 600) * np.exp(-tt(int(0.12 * SR)) / 0.03) * 0.6, FIST, 0.0, 0.35, 0.1)   # the grip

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


sigS = SURF.fold(SURF.dry) + reverb(SURF.fold(SURF.wet), make_ir(1.1, 3500, 0.02, 1)) * 0.9      # an open field at night
sigU = UNDER.fold(UNDER.dry) + reverb(UNDER.fold(UNDER.wet), make_ir(1.8, 2600, 0.03, 2)) * 1.1
sigD = DROPB.fold(DROPB.dry) + reverb(DROPB.fold(DROPB.wet), make_ir(2.6, 3000, 0.04, 3)) * 1.2
sigC = CRK.fold(CRK.dry) + reverb(CRK.fold(CRK.wet), make_ir(1.4, 6000, 0.03, 4)) * 0.8

# the lapse: the surface world ducks to near silence 255-330 (rain/heart/shimmer only), back with the crack
duck = curve([(0, 1), (LAPSE[0] - 2, 1), (LAPSE[0] + 2, 0.12), (CRACK - 4, 0.12), (CRACK, 1), (LEN, 1)], 0.4)
envWind = curve([(0, 1), (LAPSE[0] - 4, 1), (LAPSE[0] + 4, 0.2), (CRACK - 4, 0.2), (CRACK + 10, 0.9), (TREE[0], 0.9),
                 (TREE[0] + 20, 1.2), (LEN, 1)], 1.0)
envCrk = curve([(0, 1), (LAPSE[0] - 4, 1), (LAPSE[0] + 4, 0.05), (CRACK, 0.05), (CRACK + 30, 0.7), (TREE[0], 0.4),
                (TREE[1], 0.6), (LOOP[0], 0.9), (LEN, 1)], 1.0)
envLeaf = curve([(0, 0), (TREE[0], 0), (TREE[0] + 15, 1.3), (TREE[1], 1.0), (560, 1.0), (FIST, 0.15), (LEN, 0)], 1.0)

sfx = sigS * duck[:, None] + sigU + sigD + sigC * envCrk[:, None] * 0.05 + windb * envWind[:, None] + leafb * envLeaf[:, None]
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
print(f"sfx_only.wav {len(out) / SR:.3f}s ({len(out) / SR * FPS:.1f} frames) {SR} Hz, peak {20 * np.log10(pk_):.2f} dBFS, RMS {20 * np.log10(rms):.1f} dBFS")
print(f"loads {LOADS}  land {LAND}  clap {CLAP}  rip {RIP}  lapse {LAPSE}  crack {CRACK}  tree {TREE}  seed {SEED_DROP}")
for k, (a, b) in dict(fall=(0, 20), shovel=(20, 195), stamp=STAMP, leave=LEAVE, LAPSE=(LAPSE[0] + 3, LAPSE[1]), crack=(336, 350),
                      climb=CLIMB, drop=TREE, ret=(440, 470), chord=(470, 520), seed=(520, 560), end=(560, LEN),
                      seam=(LEN - 10, LEN)).items():
    print(f"  {k:8s} {a:4d}-{b:4d}  RMS {w_(a, b):6.1f}  peak {pkw(a, b):6.1f}")
print(f"seam: last {out[-1]}, first {out[0]}, step {np.max(np.abs(out[0] - out[-1])):.5f} vs median |diff| {np.median(np.abs(np.diff(out[:, 0]))):.5f}")
