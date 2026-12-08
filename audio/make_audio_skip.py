"""SFX for "THE SKIP BUTTON" (SCRIPT-skip-button.md v1, src/episodes/skip, FILM read from tl.ts = 630 f = 21.0 s).
SFX ONLY: no music, no voices. Deterministic (fixed seeds).
Sound story: 2 AM study: a soft wall-clock tick (every 15 f) + the low hum of the glowing red button. Every PRESS = a crisp
plastic click, a tape fast-forward whirr (FF_LEN) and a tiny chime as the room swaps (press + 5). The crib: a gentle synth
baby cry CRIB_IN..196. The little boy's running steps (BOY.IN, right -> left). Hospital: a soft monitor beep from 280, then
everything ducks to near SILENCE 288-300 and only a heartbeat plays (the thumb shakes); the press at 300 lands with one low
sustained note. A soft knee thud at KNEEL. The BURST: clicks faster and faster over a rising whirr, a HARD STOP at 410. The
marble hall 410-556: a big cold room tone + wind; at each REWIND_PRESS a dead click + small spark crackles. The hall fades
out over 556-590 and the study (room tone + clock ticks) returns 590-630, so 629 -> 0 ticks on without a seam.
Seam: cues are laid on a circular buffer (negative frames wrap to the end), beds are exactly N samples, reverbs are circular
FFT convolutions, the gain envelopes are circular: the loop is sample-exact.
usage: .venv/Scripts/python.exe audio/make_audio_skip.py -> audio/skip/sfx_only.wav (48 kHz, 24-bit, stereo)"""
import pathlib
import re

import numpy as np
import soundfile as sf
from scipy import signal as sps

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "skip"
OUT.mkdir(exist_ok=True)
SR = 48000

# ------------------------------------------------------------------ read the contract (tl.ts)
TL = (HERE.parent / "src" / "episodes" / "skip" / "tl.ts").read_text(encoding="utf-8")
LEN = int(re.search(r"export const FILM = (\d+);", TL).group(1))
FPS = int(re.search(r"export const FPS = (\d+);", TL).group(1))
ints = lambda name: [int(x) for x in re.search(rf"export const {name} = \[([-\d, ]+)\]", TL).group(1).split(",")]
pair = lambda name: tuple(int(x) for x in re.search(rf"{name} = \[(\d+), (\d+)\]", TL).group(1, 2))
one = lambda name: int(re.search(rf"\b{name} = (\d+)", TL).group(1))
PRESS, BURST, REWIND_PRESS = ints("PRESS"), ints("BURST"), ints("REWIND_PRESS")
FF_LEN, CRIB_IN = one("FF_LEN"), one("CRIB_IN")
HOSPITAL_FADE, HALL_GROW = pair("HOSPITAL_FADE"), pair("HALL_GROW")
BOY_IN = tuple(int(x) for x in re.search(r"BOY = \{ IN: \[(\d+), (\d+)\]", TL).group(1, 2))
def block(name):
    s = TL.index(f"export const {name} = {{"); e = TL.index("};", s)
    return {k: (int(a), int(b)) for k, a, b in re.findall(r"(\w+): \[(\d+), (\d+)\]", TL[s:e])}
B, G = block("B"), block("G")
NR = tuple(int(x) for x in re.search(r"NO_REWIND = \{[^}]*in: (\d+), out: (\d+)", TL).group(1, 2))
STOP = HALL_GROW[1]                       # the hard stop at the end of the burst (410)
SIL = (288, PRESS[3])                     # near silence: the thumb shakes over the button
TICK_A, TICK_B = (0, PRESS[0] + 5), (590, LEN)   # the study clock: 0..79 and back 590..630
HALL = (STOP, 556)
assert len(PRESS) == 4 and STOP > BURST[-1]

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


ROOMB, HALLB, HEART = Bus(), Bus(), Bus()   # rooms (ducked in SIL), the marble hall, the un-ducked heartbeat/note


# ------------------------------------------------------------------ synths (mono)
def click(g=1.0, bright=1.0):
    """a crisp plastic button: the press (sharp tick + small hollow body) then the release 40 ms later"""
    n = int(0.12 * SR); t = tt(n)
    def one_(a, f0):
        x = bp(noise(n), 1800 * bright, 9000) * np.exp(-t / 0.0018) * 0.9
        body = res(imp(n), f0, 0.992) * 30 * np.exp(-t / 0.012)
        return a * (x + body * 0.5)
    return g * mix(one_(1.0, RG.uniform(2300, 2700) * bright), delay(one_(0.45, RG.uniform(3000, 3400) * bright), 0.04))


def dead_click(g=1.0):
    """the REWIND button: a dull, mushy plastic click (nothing engages)"""
    n = int(0.1 * SR); t = tt(n)
    x = bp(noise(n), 600, 3000) * np.exp(-t / 0.004) * 0.8
    body = res(imp(n), RG.uniform(700, 850), 0.985) * 25 * np.exp(-t / 0.01)
    return g * (x + body * 0.4)


def whirr(dur, g=1.0, f0=350, f1=1900, curve=1.0):
    """a tape fast-forward: a rising tonal whine with capstan flutter + hissy tape noise, swelling in and out"""
    n = int(dur * SR); t = tt(n); u = t / dur
    f = f0 + (f1 - f0) * u ** curve
    flut = 1 + 0.35 * np.sin(2 * np.pi * np.cumsum(28 + 30 * u) / SR)
    tone = (chirp(f, n) * 0.6 + chirp(f * 2.01, n) * 0.25 + chirp(f * 0.5, n) * 0.3) * flut
    hiss = bp(noise(n), 1500, 8000) * 0.5 * (0.6 + 0.4 * flut)
    return g * (tone * 0.5 + hiss) * np.sin(np.pi * u) ** 0.8


def chime(g=1.0, f0=2093.0):
    """a tiny bright bell (two inharmonic partials)"""
    n = int(0.7 * SR); t = tt(n)
    x = np.sin(2 * np.pi * f0 * t) * np.exp(-t / 0.18) + 0.5 * np.sin(2 * np.pi * f0 * 1.5 * t) * np.exp(-t / 0.12) \
        + 0.25 * np.sin(2 * np.pi * f0 * 2.76 * t) * np.exp(-t / 0.05)
    return g * x * np.minimum(1, t / 0.002) * 0.4


def tick(g=1.0, tock=False):
    """a soft wall-clock tick (wooden case resonance)"""
    n = int(0.08 * SR); t = tt(n)
    f = 1900 if not tock else 1500
    x = bp(noise(n), f * 0.8, f * 3, 2) * np.exp(-t / 0.0025)
    body = res(imp(n), f * 0.5, 0.99) * 20 * np.exp(-t / 0.015)
    return g * (x * 0.7 + body * 0.35)


def baby_cry(dur, g=1.0, seed=3):
    """a gentle newborn cry: 'waa' bursts (glottal pulse train ~430-560 Hz through vowel formants), breaths between"""
    r = np.random.default_rng(seed)
    n = int(dur * SR); y = np.zeros(n); pos = 0.05
    while pos < dur - 0.3:
        ln = r.uniform(0.55, 0.95); m = int(ln * SR); tl_ = tt(m); u = tl_ / ln
        f = 470 + 90 * np.sin(np.pi * np.minimum(1, u * 1.3)) - 60 * u ** 2 + 12 * np.sin(2 * np.pi * 7 * tl_) * u
        ph = np.cumsum(f) / SR
        src = (2 * (ph % 1) - 1) ** 3 + 0.05 * r.standard_normal(m)       # a buzzy pulse
        vow = bp(src, 900, 1300) * 1.0 + bp(src, 1800, 2300) * 0.6 + bp(src, 2900, 3500) * 0.3
        e = np.minimum(1, tl_ / 0.06) * np.clip((ln - tl_) / 0.15, 0, 1) ** 1.2 * (1 - 0.3 * u)
        i = int(pos * SR); y[i:i + m] += vow[:n - i] * e[:n - i]
        pos += ln + r.uniform(0.18, 0.35)                               # the breath in
        bi = int((pos - 0.15) * SR); bm = int(0.12 * SR)
        if bi + bm < n: y[bi:bi + bm] += bp(r.standard_normal(bm), 1500, 5000) * np.sin(np.pi * tt(bm) / 0.12) * 0.05
    return g * lp(y, 5000) * 1.2


def step(g=1.0, size=1.0):
    """a foot on a wooden floor (size < 1: a child)"""
    n = int(0.16 * SR); t = tt(n)
    th = chirp(85 / size ** 0.5 + 60 * np.exp(-t / 0.01), n) * np.exp(-t / (0.028 * size)) * 0.9
    tk = bp(noise(n), 1400 / size, 6000) * np.exp(-t / 0.005) * 0.3 / size
    wood = res(imp(n), RG.uniform(240, 300) / size ** 0.3, 0.98) * 12
    return g * (th + tk + wood * 0.3)


def beep(g=1.0, f=988.0, dur=0.13):
    """a soft hospital monitor beep (sine + a little 2nd harmonic, gentle edges)"""
    n = int(dur * SR); t = tt(n)
    e = np.minimum(1, t / 0.008) * np.clip((dur - t) / 0.02, 0, 1)
    return g * (np.sin(2 * np.pi * f * t) + 0.12 * np.sin(4 * np.pi * f * t)) * e * 0.5


def heartbeat(g=1.0):
    """lub-dub: two low muffled thumps"""
    n = int(0.45 * SR); t = tt(n)
    def th(a, f0, d):
        return a * chirp(f0 + 25 * np.exp(-t / 0.01), n) * np.exp(-t / d) * np.minimum(1, t / 0.004)
    lub = th(1.0, 52, 0.06) + lp(noise(n), 180) * np.exp(-t / 0.03) * 0.3
    dub = th(0.65, 64, 0.045)
    return g * mix(lub, delay(dub, 0.16)[:n])


def cello(f0, dur, g=1.0, att=0.45, rel=1.6):
    """one low bowed note: band-limited saw, late vibrato, body resonances, bow hiss"""
    n = int(dur * SR); t = tt(n)
    vib = 1 + 0.0035 * np.clip((t - 0.6) / 0.8, 0, 1) * np.sin(2 * np.pi * 5.1 * t)
    ph = 2 * np.pi * np.cumsum(f0 * vib) / SR
    x = sum(np.sin(k * ph) / k * (1 if k < 9 else 0.5) for k in range(1, 22) if k * f0 < 7000)
    x = sum(a * bp(x, f * 0.8, f * 1.25) for f, a in ((110, 1.0), (240, 0.8), (520, 0.45), (1100, 0.18))) + lp(x, 180) * 0.6
    bow = bp(noise(n), 1500, 6000) * 0.012
    e = np.minimum(1, (t / att)) ** 1.8 * np.clip((dur - t) / rel, 0, 1) ** 1.4 * (1 + 0.06 * np.sin(2 * np.pi * 0.35 * t))
    return g * (x + bow) * e


def cloth(g=1.0, dur=0.3):
    n = int(dur * SR); t = tt(n)
    return g * (bp(noise(n), 700, 4500) * 0.6 + bp(noise(n), 200, 800) * 0.3) * np.sin(np.pi * t / dur) ** 1.5


def knee_thud(g=1.0):
    """knees dropping onto a floor: a soft low body thump + cloth"""
    n = int(0.5 * SR); t = tt(n)
    body = chirp(60 + 70 * np.exp(-t / 0.012), n) * np.exp(-t / 0.08) * np.minimum(1, t / 0.003)
    slap = lp(noise(n), 700) * np.exp(-t / 0.02) * 0.5
    return g * mix(body + slap, delay(step(0.5, 1.4), 0.07), cloth(0.35, 0.3))


def sparks(g=1.0, dur=0.3, k=9):
    """small electric crackles: tiny bright pops + a short fizz"""
    n = int((dur + 0.05) * SR); y = np.zeros(n)
    for _ in range(k):
        i = int(RG.random() ** 1.7 * dur * SR); m = int(RG.uniform(0.002, 0.008) * SR)
        y[i:i + m] += hp(noise(m), 3000) * RG.uniform(0.3, 1.0) * np.exp(-tt(m) / 0.002)
    t = tt(n)
    fizz = bp(noise(n), 4000, 12000) * np.exp(-t / 0.06) * 0.12
    return g * (y + fizz)


def tape_stop(g=1.0):
    """the hard stop: a heavy mechanical clunk"""
    n = int(0.4 * SR); t = tt(n)
    body = chirp(70 + 80 * np.exp(-t / 0.01), n) * np.exp(-t / 0.07) * np.minimum(1, t / 0.002)
    clank = res(imp(n), 430, 0.993) * 20 * np.exp(-t / 0.05) + bp(noise(n), 800, 5000) * np.exp(-t / 0.008) * 0.6
    return g * (body + clank * 0.4)


def wind(dur, g=1.0, seed=7):
    """a cold hollow wind in a big room: band noise with slow gusts + two whistling resonances"""
    n = int(dur * SR); t = tt(n)
    r = np.random.default_rng(seed)
    def slow(rate):
        k = int(dur * rate) + 4; v = r.standard_normal(k)
        return np.interp(t * rate, np.arange(k), v)
    gust = np.clip(1 + 0.45 * slow(0.8) + 0.2 * slow(3), 0.2, None)
    x = bp(r.standard_normal(n), 120, 900) * 0.6 + sum(bp(r.standard_normal(n), f * 0.97, f * 1.03, 3) * np.clip(0.5 + slow(0.5), 0, None)
                                                       for f in (380, 560)) * 0.6
    return g * x * gust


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
def sine_bed(f):  # a sine whose frequency is snapped to a whole number of cycles over the loop
    cyc = max(1, round(f * LEN / FPS)); return np.sin(2 * np.pi * cyc * np.arange(N) / N)


room = np.stack([cband(40, 500, 2, 11) * 0.8 + cband(500, 3000, 2, 12) * 0.12,
                 cband(40, 500, 2, 13) * 0.8 + cband(500, 3000, 2, 14) * 0.12], 1) * 0.010
# the button hum: 60 Hz + harmonics, a slow 1.2 Hz glow pulse (whole cycles over the loop)
pulse = 0.8 + 0.2 * sine_bed(1.2)
hum1 = (sine_bed(60) * 0.5 + sine_bed(120) * 0.35 + sine_bed(180) * 0.12 + sine_bed(240) * 0.05) * pulse
hum = np.stack([hum1, hum1], 1) * 0.022
# the hall: a big cold room tone (low rumble + airy top) under the wind
hallbed = np.stack([cband(25, 220, 2, 21) * 0.9 + cband(1500, 6000, 2, 22) * 0.05,
                    cband(25, 220, 2, 23) * 0.9 + cband(1500, 6000, 2, 24) * 0.05], 1) * 0.03

# ================================================================== cues
# the study clock: tick-tock every 15 f in 0..79 and 590..630 (600, 615, then 0: the seam ticks on)
for f in list(range(0, TICK_A[1], 15)) + list(range(600, LEN, 15)):
    ROOMB.put(tick(1.0, (f // 15) % 2 == 1), f, 0.45, 0.22, 0.12)

# the four presses: click, fast-forward whirr, a tiny chime as the room swaps (press + 5)
for i, p in enumerate(PRESS):
    last = i == 3
    (HEART if last else ROOMB).put(click(1.0), p, 0.05, 0.6 if not last else 0.75, 0.1)
    ROOMB.put(whirr(FF_LEN / FPS, 1.0, 380, 1900), p + 0.5, 0.0, 0.32, 0.1)
    ROOMB.put(chime(1.0, 2093.0 if not last else 1568.0), p + 5, 0.15, 0.16 if not last else 0.08, 0.3)
# the ghost of him crying over the books (G.STUDY) and on the gym floor: a small cloth rustle each, very low
ROOMB.put(cloth(0.6, 0.35), G["STUDY"][0] + 1, -0.1, 0.18, 0.2)
ROOMB.put(cloth(0.6, 0.35), G["GYM"][0] + 1, -0.1, 0.18, 0.2)

# the crib: a gentle baby cry CRIB_IN .. the press at 196 (cut quickly after it)
CRY_END = PRESS[2] + 3
cry = baby_cry((CRY_END - CRIB_IN) / FPS + 0.2, 1.0, 5)
m = int((CRY_END - CRIB_IN) / FPS * SR); fade = int(0.08 * SR)
cry = cry[:m]; cry[:int(0.25 * SR)] *= np.linspace(0, 1, int(0.25 * SR)); cry[-fade:] *= np.linspace(1, 0, fade)
ROOMB.put(cry, CRIB_IN, 0.4, 0.2, 0.25)

# the little boy runs in from the right past him (BOY.IN): quick light steps, right -> left
b0, b1 = BOY_IN
for kk, f in enumerate(np.arange(b0, b1, 3.4)):
    u = (f - b0) / (b1 - b0)
    ROOMB.put(step(RG.uniform(0.7, 0.95), 0.5), f + RG.uniform(-0.3, 0.3), 0.75 - 1.3 * u, 0.32, 0.1)

# the hospital: soft monitor beeps from the fade (the last one is swallowed by the silence)
for f in (HOSPITAL_FADE[0] - 2, HOSPITAL_FADE[0] + 6):
    ROOMB.put(beep(1.0), f, 0.3, 0.22, 0.25)
# SILENCE 288-300: only his heartbeat (un-ducked bus), quickening
for f, g in ((SIL[0] + 1, 0.8), (SIL[0] + 7, 0.9), (SIL[0] + 12, 1.0)):
    HEART.put(heartbeat(g), f, 0.0, 0.5, 0.05)
# the press at 300: one low sustained note (D2 + a soft octave), long, under the ghost birthday
HEART.put(cello(73.42, 2.6, 1.0, 0.35, 1.4), PRESS[3], 0.0, 0.16, 0.45)
HEART.put(cello(146.83, 2.2, 0.3, 0.6, 1.2), PRESS[3] + 4, 0.08, 0.09, 0.5)

# the empty room: he drops to his knees
ROOMB.put(knee_thud(1.0), B["KNEEL"][0], -0.05, 0.6, 0.25)

# the BURST: clicks faster and faster over a rising whirr, then a HARD STOP at STOP
clicks = list(BURST)
gaps = np.linspace(7, 2.4, 40); extra = []
f = BURST[3] + 3.5
for g_ in gaps:
    if f >= STOP - 1: break
    if all(abs(f - c) > 1.5 for c in clicks): extra.append(f)
    f += g_ * 0.55
for c in clicks:
    ROOMB.put(click(1.0, 1.0), c, 0.05, 0.55, 0.12)
for c in extra:
    ROOMB.put(click(0.6, 1.05), c, 0.08 * RG.uniform(-1, 1), 0.4, 0.1)
bw = whirr((STOP - BURST[0]) / FPS + 0.05, 1.0, 300, 3200, 1.6)
nb = len(bw); tb = tt(nb) / ((STOP - BURST[0]) / FPS)
bw = bw / np.maximum(np.sin(np.pi * np.clip(tb, 0, 1)) ** 0.8, 1e-3)   # undo the swell: we want a rise and a hard cut
bw *= np.clip(tb * 1.2, 0.15, 1) ** 1.3 * (tb < 1.0)
bw[-int(0.004 * SR):] *= np.linspace(1, 0, int(0.004 * SR))
ROOMB.put(np.clip(bw, -3, 3), BURST[0], 0.0, 0.3, 0.1)
for gg in (G["GRAD"], G["WED"], G["GRAND"]):                            # a faint whoosh for each blur-past ghost
    ROOMB.put(whirr((gg[1] - gg[0]) / FPS, 0.6, 900, 500), gg[0], 0.3, 0.12, 0.2)
HALLB.put(tape_stop(1.0), STOP, 0.0, 0.7, 0.5)

# the hall: REWIND = dead clicks + small spark crackles (the tiny screen flashes NO REWIND)
for p in REWIND_PRESS:
    HALLB.put(dead_click(1.0), p, 0.05, 0.55, 0.3)
    HALLB.put(sparks(1.0, 0.25, 8), p + 1, 0.1, 0.35, 0.35)
r0, r1 = B["REWIND"]
HALLB.put(cloth(0.8, 0.4), r0 + 2, 0.0, 0.25, 0.4)                       # turns the remote over
HALLB.put(cloth(0.7, 0.6), r1 - 4, 0.0, 0.25, 0.4)                       # slumps
HALLB.put(cloth(0.5, 0.8), B["RAISE"][0] + 4, 0.0, 0.18, 0.3)            # lifts the remote back up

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


sigR = ROOMB.fold(ROOMB.dry) + reverb(ROOMB.fold(ROOMB.wet), make_ir(0.7, 4500, 0.012, 1)) * 1.0
sigH = HALLB.fold(HALLB.dry) + reverb(HALLB.fold(HALLB.wet), make_ir(3.2, 3000, 0.05, 2)) * 1.4
sigX = HEART.fold(HEART.dry) + reverb(HEART.fold(HEART.wet), make_ir(1.6, 3200, 0.03, 3)) * 1.1

# the hall air: wind + big room tone, swelling in after the hard stop, out by 590
WD = (590 - STOP) / FPS
wl, wr = wind(WD, 1.0, 9), wind(WD, 1.0, 10)
hallwind = np.zeros((N, 2)); i0 = int(STOP / FPS * SR)
hallwind[i0:i0 + len(wl), 0] = wl[:N - i0]; hallwind[i0:i0 + len(wr), 1] = wr[:N - i0]
envHall = curve([(0, 0), (STOP, 0), (STOP + 2, 0.55), (STOP + 40, 1), (HALL[1], 1), (590, 0), (LEN, 0)], 0.6)
envWind = curve([(0, 0), (STOP, 0), (STOP + 30, 0.6), (NR[0], 1), (HALL[1], 1), (590, 0), (LEN, 0)], 1.0)

# rooms: full, ducked to near silence in SIL (fall over 3 f, back on the press), quiet in the hall, back for the study
duck = curve([(0, 1), (SIL[0] - 3, 1), (SIL[0], 0.03), (SIL[1] - 0.5, 0.03), (SIL[1], 1), (LEN, 1)], 0.3)
envRoomTone = curve([(0, 1), (SIL[0] - 3, 1), (SIL[0], 0.15), (SIL[1], 0.15), (SIL[1] + 2, 1), (STOP, 1), (STOP + 1, 0.2),
                     (HALL[1], 0.2), (590, 1), (LEN, 1)], 0.4)
# the button hum: present everywhere, gone in SIL, quiet once REWIND fails, back as he raises it (frame 0 level at the seam)
envHum = curve([(0, 1), (SIL[0] - 3, 1), (SIL[0], 0.05), (SIL[1], 0.05), (SIL[1] + 4, 1), (r1, 1), (r1 + 20, 0.35),
                (B["RAISE"][0], 0.35), (B["HOVER"][0], 1), (LEN, 1)], 0.6)
# the burst whirr and room cues get cut hard at STOP: everything on the room bus between STOP and the hall's end is silent
stopcut = curve([(0, 1), (STOP - 0.2, 1), (STOP, 0), (HALL[1], 0), (590, 1), (LEN, 1)], 0.05)

sfx = sigR * (duck * stopcut)[:, None] + sigH + sigX + room * envRoomTone[:, None] + hum * envHum[:, None] \
    + hallbed * envHall[:, None] + hallwind * envWind[:, None] * 0.045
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
print(f"presses {PRESS}  burst {BURST} (+{len(extra)} extra clicks)  stop {STOP}  rewind {REWIND_PRESS}  FF {FF_LEN}  crib {CRIB_IN}  boy {BOY_IN}  silence {SIL}")
for k, (a, b) in dict(study=(0, 74), press1=(74, 90), apartment=(90, 134), press2=(134, 150), crib_cry=(CRIB_IN, 196),
                      home2=(202, 232), boy_steps=BOY_IN, hospital=(278, 288), SILENCE=(SIL[0] + 1, SIL[1]), note300=(300, 336),
                      knee=(338, 350), burst=(356, STOP), hall=(STOP + 2, 420), rewind=(420, 470), land=(470, 556),
                      back=(556, 590), study_end=(590, LEN), seam=(LEN - 10, LEN)).items():
    print(f"  {k:10s} {a:4d}-{b:4d}  RMS {w_(a, b):6.1f}  peak {pkw(a, b):6.1f}")
print(f"seam: last {out[-1]}, first {out[0]}, step {np.max(np.abs(out[0] - out[-1])):.5f} vs median |diff| {np.median(np.abs(np.diff(out[:, 0]))):.5f}")
