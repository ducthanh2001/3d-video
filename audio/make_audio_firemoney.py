"""SFX for "Burn it all at once. Or a little every day." (SCRIPT-lights-money.md v3.1, src/episodes/firemoney,
FILM read from tl.ts = 600 frames = 20.0 s). SFX ONLY: no music (the user lays it; DROP 395 = the storm feed), no voices.
Sound story: two stacked lanes by a campfire. TOP "ALL AT ONCE" (a touch left, slightly louder): the whole woodpile thrown on
at frame 0, a roaring bonfire, a dance, then embers, a hollow cold night wind, shivering cloth; each PAYDAY a flare whoosh up
and a collapse. BOTTOM "A LITTLE EVERY DAY" (a touch right): a cosy crackle all film, one soft log + a spark each SLOW_LOGS
frame, PAYDAY bundles thud onto the pile with a rope creak. STORM: a howling winter wind + snow hiss over both lanes; he
gathers an armful, dumps it on, the bottom fire grows through the storm (low swell at DROP). Spring: the wind drops, far
birds, the bottom fire's warm crackle, the top lane near silent.
Every fire bed follows fire(lane,t) (FIRE_KEYS parsed from tl.ts): roar ~ F^2.4, crackle density 1.2 + 48 F^1.35 per s.
FILM-1 loops to 0: beds are built in the frequency domain on exactly N samples, every curve is smoothed circularly, cues
are laid on a circular buffer and the reverb is a circular FFT convolution: the seam is sample-exact.
FILM, FPS, B, FIRE_KEYS, PILE_KEYS, PAYDAYS, SLOW_LOGS, LINES, DROP are READ from tl.ts at run time.
usage: .venv/Scripts/python.exe audio/make_audio_firemoney.py -> audio/firemoney/sfx_only.wav"""
import pathlib
import re

import numpy as np
import soundfile as sf
from scipy import signal as sps

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # base helpers: SR, FPS, tt, env, lp, hp, bp, noise, db ...
OUT = HERE / "firemoney"
OUT.mkdir(exist_ok=True)

# ------------------------------------------------------------------ read the contract (tl.ts)
TL = (HERE.parent / "src" / "episodes" / "firemoney" / "tl.ts").read_text(encoding="utf-8")
LEN = int(re.search(r"export const FILM = (\d+);", TL).group(1))
assert int(re.search(r"export const FPS = (\d+);", TL).group(1)) == FPS
DROP = int(re.search(r"export const DROP = (\d+);", TL).group(1))
_b = TL[TL.index("export const B = {"):TL.index("};", TL.index("export const B = {"))]
B = {k: (int(a), int(b)) for k, a, b in re.findall(r"(\w+): \[(\d+), (\d+)\]", _b)}


def keys_block(name):
    s = TL[TL.index(f"export const {name}"):]
    s = s[:s.index("};")]
    return {ln: [(float(a), float(v)) for a, v in re.findall(r"\[(\d+), ([\d.]+)\]", body)]
            for ln, body in re.findall(r"(fast|slow): \[(.*?\])\s*\]", s)}


FIRE_KEYS = keys_block("FIRE_KEYS")
PILE_KEYS = keys_block("PILE_KEYS")
_p = re.search(r"PAYDAYS[^=]*= \{ fast: \[([\d, ]+)\], slow: \[([\d, ]+)\] \}", TL)
PAYDAYS = dict(fast=[int(x) for x in _p.group(1).split(",")], slow=[int(x) for x in _p.group(2).split(",")])
SLOW_LOGS = [int(x) for x in re.search(r"SLOW_LOGS = \[([\d, ]+)\]", TL).group(1).split(",")]
LINES = [(ln, w, int(a), int(b), txt) for ln, w, a, b, txt in
         re.findall(r'\{ lane: "(\w+)", who: "(\w+)", from: (\d+), to: (\d+), text: "(.*?)"', TL)]
STORM = B["STORM"]
# flares = FAST fire keys that jump up from near-out: (start, peak, collapsed)
FK = FIRE_KEYS["fast"]
FLARES = [(int(FK[i - 1][0]), int(FK[i][0]), int(FK[i + 1][0])) for i in range(1, len(FK) - 1)
          if FK[i][1] - FK[i - 1][1] > 0.5 and FK[i][0] - FK[i - 1][0] <= 10]
# the storm armful = the bottom pile shrinking inside the storm
SK = PILE_KEYS["slow"]
GATHER = next((int(SK[i - 1][0]), int(SK[i][0])) for i in range(1, len(SK))
              if SK[i][1] < SK[i - 1][1] and STORM[0] <= SK[i - 1][0] <= STORM[1])

N = int(round(SR * LEN / FPS))
TF = np.arange(N) * FPS / SR  # frame time of every sample
PAN = dict(fast=-0.18, slow=0.18)
GL = dict(fast=1.0, slow=0.8)  # the top lane slightly louder
RG = np.random.default_rng(600)
rng = np.random.default_rng(20)  # noise() reads this global

# ------------------------------------------------------------------ circular placement, reverb bus
big = np.zeros((2 * N, 2))
bus = np.zeros((2 * N, 2))


def stereo(sig, pan=0.0):
    if sig.ndim == 2: return sig
    pan = np.asarray(pan, dtype=float)
    if pan.ndim: pan = np.pad(pan, (0, max(0, len(sig) - len(pan))), mode="edge")[:len(sig)]
    l = np.where(pan > 0, np.sqrt(np.clip(1 - pan, 0, 1)), 1.0); r = np.where(pan < 0, np.sqrt(np.clip(1 + pan, 0, 1)), 1.0)
    return np.stack([sig * l, sig * r], 1)
def P(sig, f, pan=0.0, g=1.0, wet=0.0):
    """lay sig at frame f (may be negative / past the end: it wraps); wet = send to the night-air reverb"""
    s = stereo(sig, pan)[:N] * g
    i = int(round(f / FPS * SR)) % N
    big[i:i + len(s)] += s
    if wet: bus[i:i + len(s)] += wet * s
def L(lane, sig, f, g=1.0, wet=0.1, dp=0.0):
    """lay a lane cue (lane pan + lane gain)"""
    P(sig, f, PAN[lane] + dp, g * GL[lane], wet)
def mix(*parts):
    n = max(len(x) for x in parts)
    return sum(np.pad(x, ((0, n - len(x)),) + ((0, 0),) * (x.ndim - 1)) for x in parts)
def delay(x, sec): return np.pad(x, ((int(sec * SR), 0),) + ((0, 0),) * (x.ndim - 1))
def srand(n, rate):
    k = int(n / SR * rate) + 4; v = RG.standard_normal(k)
    x = np.interp(tt(n) * rate, np.arange(k), v)
    return lp(np.concatenate([x[::-1], x]), max(rate, 0.5), 2)[n:]
def res(x, f, r=0.995):
    w = 2 * np.pi * f / SR
    return sps.lfilter([1 - r], [1, -2 * r * np.cos(w), r * r], x)
def chirp(f, n):
    return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(f, (n,))) / SR)

# ------------------------------------------------------------------ circular beds (frequency domain, exactly N samples)
FR = np.fft.rfftfreq(N, 1 / SR)
def cband(lo, hi, order=2, seed=0):
    X = np.fft.rfft(np.random.default_rng(seed).standard_normal(N))
    H = np.ones_like(FR)
    if lo: H /= np.sqrt(1 + (lo / np.maximum(FR, 1e-3)) ** (2 * order))
    if hi: H /= np.sqrt(1 + (FR / hi) ** (2 * order))
    x = np.fft.irfft(X * H, N)
    return x / np.sqrt(np.mean(x ** 2))
def cfilt(x, lo, hi, order=2):
    X = np.fft.rfft(x); H = np.ones_like(FR)
    if lo: H /= np.sqrt(1 + (lo / np.maximum(FR, 1e-3)) ** (2 * order))
    if hi: H /= np.sqrt(1 + (FR / hi) ** (2 * order))
    return np.fft.irfft(X * H, N)
def cslow(rate, seed):
    X = np.fft.rfft(np.random.default_rng(seed).standard_normal(N)) * np.exp(-(FR / rate) ** 2)
    x = np.fft.irfft(X, N)
    return x / np.sqrt(np.mean(x ** 2))
def csmooth(x, frames=2.0):
    """circular gaussian smoothing of a control curve (sigma in frames): steps across the loop seam become ramps"""
    sig = frames / FPS
    return np.fft.irfft(np.fft.rfft(x) * np.exp(-0.5 * (2 * np.pi * FR * sig) ** 2), N)
def curve(keys, sm=2.0):
    k = list(keys)
    if k[-1][0] < LEN: k = k + [(LEN, k[-1][1])]
    return csmooth(np.interp(TF, [a for a, _ in k], [v for _, v in k]), sm)
def cconv(x, k):
    return np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(np.pad(k, (0, N - len(k)))), N)

# ------------------------------------------------------------------ synths (mono)
def knock(g=1.0, size=1.0):
    """a log hitting a log / the ground: woody modes + a low thud + a bark click"""
    n = int(0.35 * SR); t = tt(n)
    imp = np.zeros(n); imp[0] = 1; imp[int(RG.uniform(0.002, 0.006) * SR)] = RG.uniform(0.3, 0.7)
    modes = [(RG.uniform(240, 330) / size, 1.0), (RG.uniform(560, 760) / size, 0.6), (RG.uniform(1150, 1600) / size, 0.3)]
    wood = sum(a * res(imp, f, 0.988) for f, a in modes) * 30
    thud = chirp(85 / size ** 0.3 + 70 * np.exp(-t / 0.012), n) * np.exp(-t / 0.05) * 0.8
    click = bp(noise(n), 1500, 6000) * np.exp(-t / 0.003) * 0.6
    return g * 0.5 * (wood + thud + click)
def scrape(g=1.0, dur=0.15):
    """bark rubbing bark"""
    n = int(dur * SR); t = tt(n)
    return g * bp(noise(n), 400, 3000) * np.sin(np.pi * t / dur) ** 1.2 * (0.6 + 0.4 * np.clip(srand(n, 25), -1, 1)) * 0.4
def soft_log(g=1.0):
    """one log placed gently on a small fire: soft thud + a muted knock + a little bark scrape"""
    n = int(0.3 * SR); t = tt(n)
    thud = chirp(95 + 40 * np.exp(-t / 0.02), n) * np.exp(-t / 0.06) * np.minimum(1, t / 0.006) * 0.7
    return g * mix(scrape(0.6, 0.12), delay(thud + lp(knock(0.6, 1.1), 1800)[:n], 0.08))
def sparks(g=1.0, dur=0.7, k=9):
    """a little burst of fire pops after wood lands: tiny bright pops thinning out + a soft flame puff"""
    n = int(dur * SR); y = np.zeros(n)
    for j in range(k):
        s = (RG.random() ** 1.8) * dur * 0.8
        m = int(0.02 * SR); tm = tt(m)
        p = bp(noise(m), RG.uniform(1500, 3500), 9000) * np.exp(-tm / RG.uniform(0.0008, 0.003)) * RG.uniform(0.4, 1.0)
        i = int(s * SR); y[i:i + m] += p[:n - i]
    t = tt(n)
    puff = bp(noise(n), 200, 1500) * np.sin(np.pi * np.minimum(1, t / (dur * 0.6))) ** 2 * 0.25
    return g * (y + puff)
def creak(dur, g=1.0, r0=50.0, r1=28.0, modes=((520, 1.0), (1150, 0.5), (2100, 0.25))):
    """stick-slip creak (rope / wood) through resonances"""
    n = int(dur * SR); t = tt(n); u = t / dur
    rate = (r0 + (r1 - r0) * u) * (1 + 0.25 * srand(n, 6))
    pulses = (np.diff(np.floor(np.cumsum(np.maximum(rate, 3)) / SR), prepend=0) > 0) * (0.5 + 0.5 * RG.random(n))
    x = sum(a * res(pulses, f * RG.uniform(0.97, 1.03), 0.996) for f, a in modes) * 9
    return g * x * np.minimum(1, t / 0.03) * np.clip((dur - t) / 0.04, 0, 1) * (0.6 + 0.4 * np.sin(np.pi * u))
def bundle(g=1.0):
    """a PAYDAY bundle of logs lands on the pile: heavy thud + logs settling + the rope creaking taut"""
    n = int(0.5 * SR); t = tt(n)
    thud = chirp(62 + 70 * np.exp(-t / 0.015), n) * np.exp(-t / 0.09) * 1.1 + lp(noise(n), 500) * np.exp(-t / 0.03) * 0.6
    return g * mix(thud, knock(0.7, 1.15), delay(knock(0.35, 1.0), 0.05), delay(creak(0.32, 0.55), 0.06),
                   delay(knock(0.25, 0.9), 0.13))
def clatter(dur, g=1.0, k=12, size=1.0):
    """many logs thrown: knocks dense at first, thinning out, with scrapes between"""
    n = int((dur + 0.4) * SR); y = np.zeros(n)
    for j in range(k):
        s = (RG.random() ** 1.6) * dur
        x = knock(RG.uniform(0.5, 1.0) * (1 - 0.4 * s / dur), size * RG.uniform(0.85, 1.2))
        if RG.random() < 0.4: x = mix(x, delay(scrape(0.5, RG.uniform(0.08, 0.2)), 0.01))
        i = int(s * SR); y[i:i + len(x)] += x[:n - i]
    return g * y
def flame_up(dur, g=1.0):
    """a flare: flames whooshing UP (band rising in brightness, swelling to the peak) + a low fwoom"""
    n = int(dur * SR); t = tt(n); u = t / dur
    x = (1 - u) * bp(noise(n), 120, 900) + u * bp(noise(n), 400, 4500) * 1.1 + 0.3 * u ** 2 * bp(noise(n), 2500, 8000)
    fw = chirp(45 + 50 * u, n) * 0.5
    e = u ** 1.7 * np.clip((dur + 0.02 - t) / 0.03, 0, 1) ** 0.5
    return g * (0.8 * x + fw) * e
def collapse(dur, g=1.0):
    """the flare dying: a falling, darkening rush, a soft whump, a sizzle of embers"""
    n = int(dur * SR); t = tt(n); u = t / dur
    x = (1 - u) * bp(noise(n), 500, 4000) + u * bp(noise(n), 100, 700)
    e = np.exp(-u * 3.2) * np.minimum(1, t / 0.01)
    wh = chirp(70 * (0.6 ** u), n) * np.exp(-t / 0.12) * 0.5
    siz = hp(noise(n) * (RG.random(n) < 0.08), 3500) * np.exp(-u * 2.0) * 0.5
    return g * (0.7 * x * e + wh + siz * np.minimum(1, t / 0.08))
def roar_swell(dur, g=1.0, peak=0.75):
    """a big bonfire catching: rumble + flame rush swelling to `peak` then settling into the bed"""
    n = int(dur * SR); u = tt(n) / dur
    e = np.where(u < peak, (u / peak) ** 1.5, np.exp(-(u - peak) / (1 - peak) * 2.5))
    x = lp(noise(n), 250) * 1.6 + bp(noise(n), 250, 2500) * 0.9 + bp(noise(n), 2500, 7000) * 0.25 * e
    return g * 0.6 * x * e * np.clip((dur - tt(n)) / 0.05, 0, 1)
def step(g=1.0, snow=False):
    """a foot on packed dirt (or snow: a squeaky crunch)"""
    n = int(0.16 * SR); t = tt(n)
    th = chirp(90 - 40 * t / 0.16, n) * np.exp(-t / 0.025) * 0.8
    if snow:
        cr = bp(noise(n) * (RG.random(n) < 0.4), 1200, 7000) * np.exp(-t / 0.05) * 1.2 * np.minimum(1, t / 0.01)
        return g * (0.5 * th + cr)
    cr = bp(noise(n) * (RG.random(n) < 0.2), 800, 5000) * np.exp(-t / 0.03) * 0.6
    return g * (th + cr)
def cloth(g=1.0, dur=0.3):
    """a cloth rustle / sleeve swish"""
    n = int(dur * SR); t = tt(n)
    x = bp(noise(n), 700, 4500) * 0.6 + bp(noise(n), 200, 800) * 0.3
    return g * x * np.sin(np.pi * t / dur) ** 1.5 * (0.6 + 0.4 * np.clip(srand(n, 18), -1, 1))
def bubble(g=1.0):
    """a tiny speech-bubble pop"""
    n = int(0.07 * SR); t = tt(n)
    return g * chirp(650 + 1100 * (t / 0.07) ** 0.7, n) * np.sin(np.pi * t / 0.07) ** 0.6 * np.exp(-t / 0.035) * 0.5
def bird(g=1.0):
    """a far small bird: 2-4 quick tweets, lowpassed by distance"""
    k = RG.integers(2, 5); y = np.zeros(int(0.7 * SR)); s = 0.0
    f0 = RG.uniform(2800, 4200)
    for j in range(k):
        d = RG.uniform(0.04, 0.08); n = int(d * SR); t = tt(n)
        f = f0 * (1 + RG.choice([-1, 1]) * 0.25 * t / d) * (1 + 0.03 * np.sin(2 * np.pi * 60 * t))
        x = (chirp(f, n) + 0.2 * chirp(2 * f, n)) * np.sin(np.pi * t / d) ** 1.2
        i = int(s * SR); y[i:i + n] += x[:len(y) - i]
        s += d + RG.uniform(0.03, 0.07)
    return g * lp(y, 5000)
def low_swell(rise, fall, g=1.0):
    """the DROP: a deep warm swell (sub + fifth + low rumble) rising, then settling"""
    n = int((rise + fall) * SR); t = tt(n)
    e = np.where(t < rise, (t / rise) ** 2.2, np.exp(-(t - rise) / (fall * 0.4)))
    x = np.sin(2 * np.pi * 49 * t) + 0.5 * np.sin(2 * np.pi * 73.5 * t) + 0.25 * np.sin(2 * np.pi * 98 * t) + 0.8 * lp(noise(n), 180)
    return g * 0.5 * x * e * np.clip((rise + fall - t) / 0.1, 0, 1)

# ================================================================== FIRE beds (one per lane, following fire(lane,t))
F = {ln: np.clip(curve(FIRE_KEYS[ln], 1.5), 0, 1) for ln in ("fast", "slow")}
bed = np.zeros((N, 2))
fire_parts = {}
for k_, ln in enumerate(("fast", "slow")):
    f_ = F[ln]; sd = 100 * (k_ + 1)
    gust = np.clip(1 + 0.35 * cslow(1.2, sd) + 0.15 * cslow(5, sd + 1), 0.3, None)
    flick = np.clip(1 + 0.5 * cslow(9, sd + 2), 0.1, None)
    roar = (cband(40, 260, 2, sd + 3) * 1.0 + cband(260, 1300, 2, sd + 4) * 0.5 * flick) * gust * f_ ** 2.4
    hiss_ = cband(1800, 7000, 2, sd + 5) * 0.12 * f_ ** 1.6 * gust
    # crackle: a circular Poisson train of pops, density + brightness following F
    rg_ = np.random.default_rng(sd + 6)
    rate = 1.2 + 48 * f_ ** 1.35
    ev = rg_.random(N) < rate / SR
    amp = ev * np.clip(rg_.lognormal(0, 0.45, N), 0, 2.5) * np.where(rg_.random(N) < 0.05, 1.8, 1.0)
    kn = int(0.012 * SR)
    kern = rg_.standard_normal(kn) * np.exp(-tt(kn) / 0.0016)
    imp = cconv(amp, kern)
    dark = cfilt(imp, 350, 2800); bright = cfilt(imp, 2200, 9500); body = cfilt(imp, 120, 500)
    crackle = (dark * (0.15 + 0.85 * np.sqrt(f_)) + bright * 0.65 + body * 0.8 * f_) * (0.3 + 0.7 * f_ ** 0.7)
    fire_parts[ln] = (roar, hiss_, crackle)
# calibrate: a cosy 0.4 fire reads as crackle (roar ~8 dB under it); at 1.0 the roar dominates (~4 dB over the crackle)
_r = lambda x, m: np.sqrt(np.mean(x[m] ** 2)) if m.any() else 0
CR_G = 0.36 / max(_r(fire_parts["slow"][2], (F["slow"] > 0.3) & (F["slow"] < 0.45)), 1e-9)
RO_G = 0.55 / max(_r(fire_parts["fast"][0], F["fast"] > 0.95), 1e-9)
CR_LIM = 0.36 * 4.0
# the bottom fire "grows through" the storm after the gather: a gain bump on its crackle
GROW = curve([(0, 1.0), (GATHER[0] + 5, 1.0), (GATHER[1] + 5, 1.35), (STORM[1], 1.35), (STORM[1] + 20, 1.1), (LEN, 1.0)], 3)
for ln in ("fast", "slow"):
    roar, hiss_, crackle = fire_parts[ln]
    g_ = GROW if ln == "slow" else 1.0
    cr = CR_G * crackle * g_
    cr = np.tanh(cr / CR_LIM) * CR_LIM  # soft-limit the pops (crest ~14 dB) so the master is not squashed by them
    bed += stereo((RO_G * (roar + hiss_) + cr) * GL[ln], PAN[ln])

# ================================================================== WIND beds: hollow cold night (top, fire out) + STORM (both)
COLD = np.clip((0.14 - F["fast"]) / 0.1, 0, 1)
STORM_E = curve([(0, 0), (STORM[0] - 10, 0), (STORM[0] + 4, 0.75), (STORM[0] + 14, 1.0), (STORM[1] - 8, 1.0), (STORM[1] + 4, 0.35),
                 (STORM[1] + 14, 0.06), (STORM[1] + 26, 0.0), (LEN, 0)], 2)
SPRING = curve([(0, 0.4), (2, 0.0), (STORM[1], 0.0), (STORM[1] + 18, 1.0), (LEN - 6, 1.0), (LEN, 0.4)], 2)
COLD = COLD * (1 - 0.65 * SPRING) * (1 - STORM_E)  # spring: the top lane near silent; the storm covers it
for c in range(2):
    gust = np.clip(1 + 0.4 * cslow(0.4, 300 + c) + 0.15 * cslow(1.5, 310 + c), 0.2, None)
    hollow = (sum(cband(f * 0.97, f * 1.03, 4, 320 + c + f) * np.clip(0.5 + cslow(0.3, 330 + f + c), 0, None) for f in (310, 440))
              * 0.35 + cband(100, 500, 2, 340 + c) * 0.35 + cband(1100, 1300, 4, 345 + c) * 0.06) * gust
    cpan = (np.sqrt(1.0) if c == 0 else np.sqrt(1 - 0.35))  # sits with the top lane: a touch left
    bed[:, c] += hollow * COLD * 0.11 * cpan
    sg = np.clip(1 + 0.35 * cslow(0.6, 350 + c) + 0.2 * cslow(2.5, 360 + c), 0.25, None)
    rumble = cband(25, 150, 2, 370 + c) * 0.8
    body = cband(150, 900, 2, 380 + c) * 0.5
    howl = sum(cband(f * 0.965, f * 1.035, 4, 390 + c + f) * np.clip(0.4 + cslow(0.25, 400 + f + c), 0, None) for f in (380, 520, 690)) * 0.45
    snow = cband(3000, 10000, 2, 410 + c) * 0.22 + cfilt((np.random.default_rng(420 + c).random(N) < 0.08)
                                                          * np.random.default_rng(430 + c).standard_normal(N), 3000, 10000) * 0.5
    bed[:, c] += (rumble + body + howl) * sg * STORM_E * 0.24 + snow * STORM_E * 0.22 * (0.8 + 0.2 * sg)
# shiver: soft cloth trembling in the TOP lane when cold (apart, the storm, spring)
SHIV = curve([(0, 0), (B["apart"][0] - 6, 0), (B["apart"][0] + 8, 1), (B["apart"][1] - 3, 1), (B["apart"][1] + 8, 0),
              (STORM[0] - 4, 0), (STORM[0] + 10, 0.9), (STORM[1], 0.9), (FLARES[-1][0] - 4, 0.55), (FLARES[-1][0] + 1, 0),
              (FLARES[-1][2] + 10, 0), (FLARES[-1][2] + 25, 0.3), (LEN - 12, 0.3), (LEN - 2, 0), (LEN, 0)], 2)
trem = np.clip(np.sin(2 * np.pi * np.cumsum(9.5 + 1.5 * cslow(0.8, 440)) / SR), 0, None) ** 2
burst = np.clip(cslow(0.5, 450) + 0.4, 0, 1)
shiver = (cband(700, 4500, 2, 460) * 0.7 + cband(200, 700, 2, 461) * 0.3) * trem * burst * SHIV * 0.07
bed += stereo(shiver * GL["fast"], PAN["fast"])
# the lowest floor of the night (never digital silence)
bed += np.stack([cband(60, 1200, 2, 470), cband(60, 1200, 2, 471)], 1) * 0.006

# ================================================================== FAST (top): frame 0 throw, jump, dance, cold, flares
t0, t1 = B["throwAll"]
L("fast", clatter((t1 - t0) / FPS, 1.0, 15, 1.0), t0, 0.75, 0.15)
L("fast", flame_up(0.35, 1.0), t0 - 1, 0.25)  # the throw's air at frame 0
L("fast", roar_swell((45 - t0 - 4) / FPS + 0.6, 1.0, 0.68), t0 + 4, 0.8, 0.1)  # the bonfire catching (0.35 -> 1.0 by 45)
L("fast", sparks(1.0, 0.9, 16), t0 + 8, 0.45)
j0, j1 = B["egoJump"]
L("fast", cloth(1.0, 0.25), j0, 0.5); L("fast", cloth(0.8, 0.25), j0 + 2, 0.4, dp=0.1)
for f in (j0 + 13, j0 + 14.5): L("fast", step(1.0), f, 0.55)
d0, d1 = B["dance"]
for k, f in enumerate(np.arange(d0, d1, 7.5)):
    L("fast", step(RG.uniform(0.8, 1.0)), f + RG.uniform(-0.6, 0.6), 0.5, dp=-0.06)
    L("fast", step(RG.uniform(0.7, 0.9)), f + 3.6 + RG.uniform(-0.6, 0.6), 0.45, dp=0.06)
    if k % 2 == 0: L("fast", cloth(1.0, 0.3), f + 1, 0.4, dp=RG.uniform(-0.08, 0.08))
a0, _ = B["apart"]
L("fast", cloth(1.0, 0.45), a0 - 4, 0.35); L("fast", step(0.6), a0, 0.3, dp=-0.1); L("fast", step(0.6), a0 + 4, 0.3, dp=0.1)
# PAYDAY bundles, thrown straight on: bundle thud, clatter onto the fire, flare whoosh up, collapse
for (fs_, pk, dn) in FLARES:
    L("fast", bundle(1.0), fs_, 0.6, 0.12)
    L("fast", clatter(0.12, 1.0, 5, 1.05), fs_ + 3, 0.5)
    L("fast", flame_up((pk - fs_) / FPS + 0.08, 1.0), fs_ - 2, 0.9, 0.2)
    L("fast", sparks(1.0, 0.5, 10), pk, 0.4)
    L("fast", cloth(1.0, 0.25), pk + 1, 0.3)  # the jump
    L("fast", step(0.9), pk + 9, 0.35)
    L("fast", collapse((dn - pk) / FPS + 0.4, 1.0), pk + 2, 0.75, 0.15)
assert set(f for f, _, _ in FLARES) <= set(PAYDAYS["fast"]), (FLARES, PAYDAYS)

# ================================================================== SLOW (bottom): one log a day, paydays, closer, the storm armful
for f in SLOW_LOGS:
    L("slow", soft_log(RG.uniform(0.85, 1.0)), f, 0.55, 0.08)
    L("slow", sparks(1.0, 0.6, RG.integers(5, 9)), f + 4, 0.35)
for f in PAYDAYS["slow"]:
    L("slow", bundle(1.0), f, 0.6, 0.12)
c0, _ = B["closer"]
L("slow", cloth(1.0, 0.6), c0 + 4, 0.3); L("slow", scrape(0.5, 0.3), c0 + 6, 0.3)
L("slow", cloth(0.8, 0.5), B["lean"][0] + 4, 0.25)
L("slow", cloth(0.7, 0.6), B["headOn"][0] + 2, 0.22)
# the storm armful: stands, gathers logs (knocks + armful rattle), crunches through snow, dumps them on, the fire rises
g0, g1 = GATHER
L("slow", cloth(1.0, 0.4), g0 - 3, 0.35)
for k, f in enumerate(np.linspace(g0 + 1, g0 + 0.45 * (g1 - g0), 4)):
    L("slow", knock(RG.uniform(0.7, 1.0), 1.0), f, 0.55); L("slow", scrape(0.6, 0.12), f + 1, 0.4)
for f in (g0 + 0.55 * (g1 - g0), g0 + 0.72 * (g1 - g0)): L("slow", step(1.0, snow=True), f, 0.5)
dump = g0 + 0.85 * (g1 - g0)
L("slow", clatter(0.25, 1.0, 6, 1.0), dump, 0.7, 0.15)
L("slow", sparks(1.0, 1.0, 18), dump + 3, 0.6)
L("slow", roar_swell((B["feed"][1] - dump) / FPS + 0.7, 1.0, 0.55), dump + 1, 0.55, 0.12)
P(low_swell((DROP + 12 - (DROP - 10)) / FPS, 1.8, 1.0), DROP - 10, PAN["slow"] * 0.5, 0.75, 0.1)

# ================================================================== voices: none. bubbles + spring birds
for ln, who, f, _, _ in LINES:
    L(ln, bubble(1.0), f, 0.22, 0.05, dp=-0.08 if who == "man" else 0.08)
for f in (STORM[1] + 22, STORM[1] + 40, STORM[1] + 61, STORM[1] + 92, STORM[1] + 108, STORM[1] + 125):
    P(bird(RG.uniform(0.7, 1.0)), f, RG.uniform(-0.6, 0.6), 0.05, 0.6)

# ================================================================== reverb (circular, night air) + fold + master
def make_ir(rt, bright, pre):
    n = int((rt * 1.3 + pre) * SR); t = tt(n)
    out = []
    for c in range(2):
        x = lp(noise(n), bright) * np.exp(-6.91 * t / rt)
        x[:int(pre * SR)] = 0
        out.append(x / np.sqrt(np.sum(x ** 2)))
    return np.stack(out, 1)
sfx = big[:N] + big[N:] + bed
w_ = bus[:N] + bus[N:]
h = make_ir(0.9, 3500, 0.03)
for c in range(2):
    H = np.fft.rfft(np.pad(h[:, c], (0, N - len(h))))
    sfx[:, c] += np.fft.irfft(np.fft.rfft(w_[:, c]) * H, N) * 1.3
sfx -= np.mean(sfx, 0)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-21.1) / max(np.sqrt(np.mean(y ** 2)), 1e-9)  # lands ~-22 dB RMS after the soft clip
    return np.tanh(y / db(-3)) * db(-3)


out = master(sfx)
assert len(out) == N == int(LEN / FPS * SR)
sf.write(OUT / "sfx_only.wav", out.astype(np.float32), SR, subtype="PCM_24")
pk_ = np.max(np.abs(out)); rms = np.sqrt(np.mean(out ** 2))
w = lambda a, b: 20 * np.log10(np.sqrt(np.mean(out[int(a / FPS * SR):int(b / FPS * SR)] ** 2)) + 1e-12)
pkw = lambda a, b: 20 * np.log10(np.max(np.abs(out[int(a / FPS * SR):int(b / FPS * SR)])) + 1e-12)
print(f"sfx_only.wav {len(out) / SR:.3f}s ({len(out) / SR * FPS:.1f} frames), peak {20 * np.log10(pk_):.1f} dBFS, RMS {20 * np.log10(rms):.1f} dBFS")
print(f"flares {FLARES}  gather {GATHER}  paydays {PAYDAYS}  lines {[x[2] for x in LINES]}")
for k, (a, b) in dict(throw=(0, 45), roar_jump=(45, 100), dance=(100, 150), embers=(150, 220), apart_cold=(220, 300),
                      flare1=(300, 335), flare2=(335, 372), storm_pre=(372, DROP), storm_feed=(DROP, 450), storm_end=(450, 465),
                      spring_flare=(470, 505), spring=(505, 590), seam=(LEN - 10, LEN)).items():
    print(f"  {k:12s} {a:4d}-{b:4d}  RMS {w(a, b):6.1f}  peak {pkw(a, b):6.1f}")
Lc, Rc = out[:, 0], out[:, 1]
for a, b in ((100, 150), (220, 285), (505, 590)):
    s_ = slice(int(a / FPS * SR), int(b / FPS * SR))
    print(f"  L-R {a}-{b}: {20 * np.log10(np.sqrt(np.mean(Lc[s_] ** 2)) / np.sqrt(np.mean(Rc[s_] ** 2))):+.1f} dB")
print(f"seam: last {out[-1]}, first {out[0]}, step {np.max(np.abs(out[0] - out[-1])):.4f} vs median |diff| {np.median(np.abs(np.diff(out[:, 0]))):.4f}")
