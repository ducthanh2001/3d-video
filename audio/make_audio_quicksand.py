"""SFX for "PANIC vs EGO vs OVERTHINKING vs DISCIPLINE: who gets out of the quicksand?" (SCRIPT-quicksand.md v3,
src/episodes/quicksand, FILM read from tl.ts = 1110 frames = 37.0 s). SFX ONLY: no music (the user lays it; its drop = DROP 690),
no voices (wordless breaths / grunts / gasps only).
Sound story: a desert wind that grows into a ROARING SANDSTORM (it comes in from the LEFT and pans to centre as the wall closes in,
louder every second until STORM_HIT), a huge roar passing over left -> right (STORM_HIT..STORM_PASS), then calm warm wind with
settling grains. A soft tick each countdown second (the last 5 sharper). Four lanes are stacked, so the four bodies sit near centre
with a slight pan each (EGO -0.15, PANIC -0.05, DISCIPLINE +0.05, OVERTHINKING +0.15).
FILM-1 loops to 0: the beds are built in the frequency domain on exactly N samples (circular by construction), every cue is laid on
a circular buffer (anything past the end wraps to the start) and the reverb is a circular FFT convolution: the seam is sample-exact.
FILM, B beats, STORM_HIT/PASS, DROP, TAGS and LINES are READ from tl.ts at run time.
usage: .venv/Scripts/python.exe audio/make_audio_quicksand.py -> audio/quicksand/sfx_only.wav"""
import pathlib
import re

import numpy as np
import soundfile as sf
from scipy import signal as sps

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # base helpers: SR, FPS, tt, env, lp, hp, bp, noise, db ...
OUT = HERE / "quicksand"
OUT.mkdir(exist_ok=True)

# ------------------------------------------------------------------ read the contract (tl.ts)
TL = (HERE.parent / "src" / "episodes" / "quicksand" / "tl.ts").read_text(encoding="utf-8")
LEN = int(re.search(r"export const FILM = (\d+);", TL).group(1))
assert int(re.search(r"export const FPS = (\d+);", TL).group(1)) == FPS
HIT = int(re.search(r"export const STORM_HIT = (\d+);", TL).group(1))
PASS = int(re.search(r"export const STORM_PASS = (\d+);", TL).group(1))
DROP = int(re.search(r"export const DROP = (\d+);", TL).group(1))
_b = TL[TL.index("export const B = {"):TL.index("};", TL.index("export const B = {"))]
B = {k: (int(a), int(b)) for k, a, b in re.findall(r"(\w+): \[(\d+), (\d+)\]", _b)}
B.update({k: int(v) for k, v in re.findall(r"(\w+): (\d+),", _b)})
TAGS = {txt: (w, int(a)) for w, a, txt in re.findall(r'\{ who: "(\w+)", at: (\d+), text: "(.*?)"', TL)}
LINES = [(w, int(a), int(b), txt) for w, a, b, txt in re.findall(r'\{ who: "(\w+)", from: (\d+), to: (\d+), text: "(.*?)"', TL)]
SUNK_AT = TAGS["SUNK"][1]; OUT1_AT = TAGS["OUT · 1ST"][1]; BURIED_AT = TAGS["BURIED"][1]; LATE_AT = TAGS["OUT · LATE"][1]
N = int(round(SR * LEN / FPS))
TF = np.arange(N) * FPS / SR  # frame time of every sample
PAN = dict(ego=-0.15, panic=-0.05, discipline=0.05, overthinking=0.15)
RG = np.random.default_rng(1110)
rng = np.random.default_rng(37)  # noise() reads this global

# ------------------------------------------------------------------ cue frames (from tl.ts where it has them, else this script's picks)
CUE = dict(
    steps=B["run"], leap=B["leap"], splash=B["SPLASH"],
    ego_yanks=(64, 78, 92), ego_strain=B["egoRip"][0] - 4, ego_pop=172,
    ego_crouch=B["egoLeap"][0] + 10, ego_jump=B["egoLeap"][0] + 13, ego_crash=318,
    ego_heave=B["egoFacePlant"][0] - 2, ego_plant=440, ego_muffled=(700, 738, 772, 798),
    panic=B["panicThrash"], panic_gasps=(72, 104, 132, 152, 176, 203, 228, 252, 276, 298, 318, 334, 348, 360),
    panic_choke=(376, 388), panic_gurgle=(392, 395),
    disc_settle=B["discStop"][0] + 2, disc_exhale=120, buckle=(184, 192, 203, 218, 236, 250, 258), belt_slide=(200, 246),
    disc_lie=B["discLieBack"][0], throw1=B["throw1"], miss_thud=703, throw2=B["throw2"], clack=728, wrap=730,
    pulls=tuple(range(B["pull"][0] + 2, B["pull"][1], 10)), roll=808, brace_breaths=(814, 832, 850, 866, 882),
    stand=B["standUp"][0] + 2, rewind=(960, 1010),
    ot_look=160, ot_reach=(220, 250), ot_hesitate=232, ot_lunge=B["otLunge"][0], creak=(B["otLunge"][0], B["BRANCH_SNAP"]),
    snap=B["BRANCH_SNAP"], ot_fall=503, ot_lean=(705, 732), ot_claw=B["otClawOut"], ot_coughs=(946, 963, 1004),
    riser=(DROP - 24, DROP), ticks=tuple(range(0, HIT + 1, FPS)),
)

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
    """lay sig at frame f (may be negative / past the end: it wraps); wet = send to the open-air reverb"""
    s = stereo(sig, pan)[:N] * g
    i = int(round(f / FPS * SR)) % N
    big[i:i + len(s)] += s
    if wet: bus[i:i + len(s)] += wet * s
def mix(*parts):
    n = max(len(x) for x in parts)
    return sum(np.pad(x, ((0, n - len(x)),) + ((0, 0),) * (x.ndim - 1)) for x in parts)
def delay(x, sec): return np.pad(x, ((int(sec * SR), 0),) + ((0, 0),) * (x.ndim - 1))
def fade(x, a=0.01, b=0.05):
    n = len(x); t = tt(n); d = n / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.clip((d - t) / max(b, 1e-4), 0, 1)
    return x * (e[:, None] if x.ndim == 2 else e)
def srand(n, rate):
    """smooth random curve (~N(0,1)) changing `rate` times per second"""
    k = int(n / SR * rate) + 4; v = RG.standard_normal(k)
    x = np.interp(tt(n) * rate, np.arange(k), v)
    return lp(np.concatenate([x[::-1], x]), max(rate, 0.5), 2)[n:]
def res(x, f, r=0.995):
    """two-pole resonator (a ringing mode) excited by x"""
    w = 2 * np.pi * f / SR
    return sps.lfilter([1 - r], [1, -2 * r * np.cos(w), r * r], x)
def chirp(f, dur):
    """sine with a per-sample frequency array f (len = dur samples)"""
    return np.sin(2 * np.pi * np.cumsum(f) / SR)

# ------------------------------------------------------------------ circular beds (frequency domain, exactly N samples)
FR = np.fft.rfftfreq(N, 1 / SR)
def cband(lo, hi, order=2, seed=0):
    """circular band-limited noise, unit RMS"""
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
    """circular smooth random curve (~N(0,1)) with content below `rate` Hz"""
    X = np.fft.rfft(np.random.default_rng(seed).standard_normal(N)) * np.exp(-(FR / rate) ** 2)
    x = np.fft.irfft(X, N)
    return x / np.sqrt(np.mean(x ** 2))
curve = lambda keys: np.interp(TF, [k for k, _ in keys], [v for _, v in keys])  # keys must hold v(0) == v(LEN)

# ------------------------------------------------------------------ synths (mono unless stated)
def step_sand(g=1.0):
    """a running foot hitting soft dry sand: soft low thump + grainy crunch"""
    n = int(0.13 * SR); t = tt(n)
    thump = chirp(95 - 45 * t / 0.13, n) * np.exp(-t / 0.025)
    grains = bp(noise(n) * (RG.random(n) < 0.25), 700, 5000) * np.exp(-t / 0.035) * 1.4
    return g * (0.9 * thump + 0.5 * grains + 0.3 * bp(noise(n), 250, 1500) * np.exp(-t / 0.015))
def whoosh2(dur, g=1.0, lo=500, hi=4000, peak=0.5, wid=0.25):
    """air rushing past: band noise whose brightness follows the envelope"""
    n = int(dur * SR); u = tt(n) / dur
    e = np.exp(-((u - peak) / wid) ** 2) * np.minimum(1, u / 0.05) * np.minimum(1, (1 - u) / 0.1)
    x = (1 - e) * bp(noise(n), lo, hi * 0.6) + e * bp(noise(n), lo * 1.8, hi)
    return g * 0.7 * x * e
def splat(g=1.0, size=1.0, wet=1.0):
    """a body slamming into wet sand: deep thump + a squelchy wet slop + a spray of grains"""
    n = int((0.35 + 0.25 * size) * SR); t = tt(n)
    low = chirp(60 / size ** 0.3 + 90 * np.exp(-t / 0.02), n) * np.exp(-t / (0.07 + 0.05 * size))
    slop = bp(noise(n), 150, 1800) * np.exp(-t / (0.05 + 0.04 * size)) * (1 + 0.7 * np.sin(2 * np.pi * 31 * t))
    sq = chirp(250 + 650 * np.exp(-t / 0.04), n) * np.exp(-np.maximum(0, t - 0.015) / 0.05) * (t > 0.015) * 0.5
    spray = bp(noise(n) * (RG.random(n) < 0.3), 1800, 7000) * np.exp(-t / 0.05) * 0.6
    sq2 = gloop(0.6, RG.uniform(180, 260), 0.12)
    return g * mix(1.0 * low + wet * (0.8 * slop + sq) + spray, delay(wet * 0.5 * sq2, 0.09 * size))
def gloop(g=1.0, f0=220.0, dur=0.1):
    """a wet bubble / mud gloop: a pitch that rises as the bubble breaks"""
    n = int(dur * SR); t = tt(n)
    return g * chirp(f0 * (1 + 2.2 * (t / dur) ** 1.5), n) * np.sin(np.pi * t / dur) ** 0.7 * np.exp(-t / (dur * 0.6))
def suck(g=1.0, dur=0.35, f0=520, f1=170):
    """wet sand sucking at a sinking leg: a bubbly low slurp falling in pitch + muddy friction"""
    n = int(dur * SR); t = tt(n); u = t / dur
    f = f0 * (f1 / f0) ** u
    am = 0.5 + 0.5 * np.clip(srand(n, 45), -1.5, 1.5) / 1.5
    x = chirp(f, n) * am * 0.6 + bp(noise(n), 120, 900) * (0.4 + 0.6 * am) * 0.7
    return g * x * np.sin(np.pi * u) ** 0.8
def suction_pop(g=1.0):
    """the leg torn out: a stretching slurp rising in pitch, then a loud suction POP and sand drip"""
    n = int(0.22 * SR); t = tt(n); u = t / 0.22
    stretch = (chirp(140 * (3.2 ** u), n) * 0.5 + bp(noise(n), 200, 1200) * 0.5) * u ** 1.5
    m = int(0.25 * SR); tm = tt(m)
    pop = (chirp(380 + 500 * np.exp(-tm / 0.006), m) * np.exp(-tm / 0.035) * 1.4 + bp(noise(m), 500, 3500) * np.exp(-tm / 0.004) * 2.2
           + chirp(150 + 60 * np.exp(-tm / 0.01), m) * np.exp(-tm / 0.05))
    drip = mix(*[delay(gloop(0.25, RG.uniform(300, 600), 0.05), d) for d in (0.18, 0.27, 0.41)])
    return g * mix(stretch, delay(pop, 0.22), delay(drip, 0.22))
def grunt(g=1.0, dur=0.28, f0=115.0, muffle=False, rise=False):
    """a wordless effort grunt: buzzy voiced 'uh' (formants ~500/1100 Hz) + breath"""
    n = int(dur * SR); t = tt(n); u = t / dur
    f = f0 * (1 + (0.15 * u if rise else -0.12 * u)) * (1 + 0.02 * np.sin(2 * np.pi * 7 * t))
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    x = bp(saw, 380, 750) + 0.55 * bp(saw, 900, 1400) + 0.15 * bp(saw, 2200, 3000) + 0.25 * bp(noise(n), 500, 3500)
    x *= np.minimum(1, t / 0.03) * np.clip((dur - t) / 0.06, 0, 1) * (0.7 + 0.3 * np.sin(np.pi * u))
    return g * 0.6 * (lp(x, 600) * 1.4 if muffle else x)
def gasp(g=1.0, dur=0.28):
    """a sharp panicked inhale (breath only)"""
    n = int(dur * SR); t = tt(n); u = t / dur
    x = bp(noise(n), 900, 3500) + 0.5 * bp(noise(n), 2500, 6500) + 0.3 * bp(noise(n), 400, 900)
    return g * 0.6 * x * np.minimum(1, t / 0.02) * np.exp(-np.maximum(0, t - 0.05) / (0.25 * dur))
def breath(g=1.0, dur=1.2, out=True):
    """a slow breath (out = exhale through the mouth, darker; in = nose, brighter)"""
    n = int(dur * SR); t = tt(n); u = t / dur
    x = (bp(noise(n), 250, 1600) + 0.25 * bp(noise(n), 1600, 4000)) if out else (bp(noise(n), 700, 3200) + 0.3 * bp(noise(n), 3000, 6000))
    e = np.sin(np.pi * np.minimum(1, u / 0.25) / 2) ** 2 * (1 - u) ** (1.2 if out else 0.6)
    return g * 0.5 * x * e
def choke(g=1.0, dur=0.42):
    """a panicked voiced cry rising in pitch and cut off DEAD at the end (sand at the mouth), then a tiny glottal click"""
    n = int(dur * SR); t = tt(n); u = t / dur
    f = 190 * (1 + 0.45 * u) * (1 + 0.04 * np.sin(2 * np.pi * 9 * t))
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    x = bp(saw, 550, 1100) + 0.6 * bp(saw, 1300, 2400) + 0.4 * bp(noise(n), 800, 4000)
    x *= np.minimum(1, t / 0.04) * (0.6 + 0.4 * u)
    x[-int(0.004 * SR):] *= np.linspace(1, 0, int(0.004 * SR))  # hard cut
    m = int(0.03 * SR); click = bp(noise(m), 1000, 4000) * np.exp(-tt(m) / 0.003) * 0.4
    return g * 0.55 * np.concatenate([x, np.zeros(int(0.03 * SR)), click])
def gurgle(g=1.0, dur=0.3, burp=True):
    """sand closing over the mouth: a fast run of wet bubbles + one last big burp"""
    n = int(dur * SR); y = np.zeros(n)
    s = 0.0
    while s < dur - 0.06:
        b = gloop(RG.uniform(0.3, 0.8), RG.uniform(160, 520), RG.uniform(0.03, 0.06))
        i = int(s * SR); y[i:i + len(b)] += b[:n - i]
        s += RG.uniform(0.015, 0.035)
    y += lp(noise(n), 300) * np.sin(np.pi * tt(n) / dur) * 0.4
    if burp: y = mix(y, delay(gloop(1.3, 110, 0.16) + lp(noise(int(0.16 * SR)), 400) * np.exp(-tt(int(0.16 * SR)) / 0.05) * 0.5, dur * 0.75))
    return g * y
def slap_wet(g=1.0):
    """a hand slapping wet sand"""
    n = int(0.12 * SR); t = tt(n)
    x = bp(noise(n), 300, 3200) * np.exp(-t / 0.012) * 1.2 + chirp(140 + 80 * np.exp(-t / 0.01), n) * np.exp(-t / 0.03) * 0.6
    return g * mix(x, delay(gloop(0.3, RG.uniform(250, 450), 0.05), 0.02))
def fling(g=1.0):
    """an arm flinging a handful of sand: a short swipe + a shower of grains landing"""
    sw = whoosh2(0.16, 1.0, 700, 5000, 0.5, 0.3)
    m = int(0.35 * SR); tm = tt(m)
    shower = bp(noise(m) * (RG.random(m) < 0.12), 2000, 8000) * np.exp(-np.maximum(0, tm - 0.05) / 0.09) * np.minimum(1, tm / 0.04) * 0.9
    return g * mix(sw, delay(shower, 0.08))
def creak_wood(dur, g=1.0, r0=38.0, r1=22.0, modes=((310, 1.0), (720, 0.6), (1450, 0.35))):
    """stick-slip creak of a bending dead branch (rate r0 -> r1 pulses/s) through wood resonances"""
    n = int(dur * SR); t = tt(n); u = t / dur
    rate = (r0 + (r1 - r0) * u) * (1 + 0.25 * srand(n, 6))
    pulses = (np.diff(np.floor(np.cumsum(np.maximum(rate, 3)) / SR), prepend=0) > 0) * (0.5 + 0.5 * RG.random(n))
    x = sum(a * res(pulses, f * RG.uniform(0.97, 1.03), 0.996) for f, a in modes) * 9
    return g * x * np.minimum(1, t / 0.05) * np.clip((dur - t) / 0.03, 0, 1) * (0.5 + 0.5 * u)
def snap(g=1.0):
    """a dry branch SNAPPING: a hard crack + woody ring + splinter crackles + the limb's thump"""
    n = int(0.5 * SR); t = tt(n)
    crack_ = hp(noise(n), 1200) * np.exp(-t / 0.0025) * 2.0 + bp(noise(n), 400, 3000) * np.exp(-t / 0.012) * 1.0
    imp = np.zeros(n); imp[0] = 1; imp[int(0.004 * SR)] = 0.6
    ring = sum(a * res(imp, f, 0.997) for f, a in ((880, 1), (1730, 0.7), (2650, 0.5), (430, 0.6))) * 30
    spl = bp(noise(n) * (RG.random(n) < 0.015), 1500, 7000) * np.exp(-t / 0.07) * 3
    thump = chirp(110 + 60 * np.exp(-t / 0.01), n) * np.exp(-t / 0.04) * 0.6
    return g * 0.8 * (crack_ + ring + spl + thump)
def clink(g=1.0, f0=None):
    """a small metal belt buckle tapping: inharmonic tings"""
    n = int(0.25 * SR); t = tt(n); f0 = f0 or RG.uniform(2300, 3300)
    x = sum(a * np.sin(2 * np.pi * f0 * m * t) * np.exp(-t / d) for m, a, d in ((1, 1, 0.07), (1.58, 0.6, 0.05), (2.41, 0.4, 0.03), (3.7, 0.2, 0.02)))
    return g * 0.3 * (x + 0.8 * hp(noise(n), 4000) * np.exp(-t / 0.001))
def leather(dur, g=1.0):
    """a leather belt sliding through the loops: soft friction + faint squeaks"""
    n = int(dur * SR); t = tt(n)
    x = bp(noise(n), 500, 3000) * (0.5 + 0.5 * np.clip(srand(n, 14), -1, 1)) * 0.6
    x += creak_wood(dur, 0.15, 60, 45, ((900, 1), (1900, 0.5)))[:n]
    return g * x * np.minimum(1, t / 0.08) * np.clip((dur - t) / 0.12, 0, 1)
def belt_whoosh(g=1.0, dur=0.5):
    """the belt swung and thrown: a whippy swish that climbs in pitch + the buckle tinkling in the air"""
    n = int(dur * SR); t = tt(n); u = t / dur
    e = np.sin(np.pi * u) ** 2
    x = (1 - u) * bp(noise(n), 400, 2200) + u * bp(noise(n), 1200, 6500) * 1.2
    tone = chirp(220 + 380 * u, n) * 0.08 * e
    return g * mix(0.8 * x * e + tone, delay(clink(0.25), dur * 0.6))
def sand_thud(g=1.0):
    """the belt dropping short into soft sand"""
    n = int(0.2 * SR); t = tt(n)
    return g * mix(chirp(120 + 40 * np.exp(-t / 0.01), n) * np.exp(-t / 0.03) * 0.6 + bp(noise(n), 300, 2500) * np.exp(-t / 0.02) * 0.6, delay(clink(0.15), 0.02))
def clack(g=1.0):
    """the metal buckle hitting the dead root: a wood knock + a metal clink"""
    n = int(0.3 * SR); t = tt(n)
    imp = np.zeros(n); imp[0] = 1
    knock = sum(a * res(imp, f, 0.993) for f, a in ((620, 1), (1380, 0.6), (2300, 0.3))) * 40 + bp(noise(n), 1500, 6000) * np.exp(-t / 0.002) * 1.5
    return g * 0.6 * mix(knock, clink(1.2, 2900))
def wrap(g=1.0):
    """the belt whipping round the root: three fast leather slaps on wood + a short creak as it bites"""
    sl = lambda a: a * bp(noise(int(0.06 * SR)), 500, 3500) * np.exp(-tt(int(0.06 * SR)) / 0.008)
    return g * mix(sl(1.0), delay(sl(0.8), 0.045), delay(sl(0.6), 0.085), delay(creak_wood(0.25, 0.5, 40, 25, ((450, 1), (1000, 0.5))), 0.11))
def strain(g=1.0, dur=0.32):
    """a hand-over-hand pull: the belt taking the load (leather/rope creak) + a small sand release"""
    return g * mix(creak_wood(dur, 0.8, 28, 16, ((260, 1), (590, 0.7), (1150, 0.3))), delay(suck(0.35, 0.25, 380, 220), 0.05))
def sand_slide(dur, g=1.0, wet=0.5):
    """sand sliding off a body / a body sliding over sand: grainy hiss + a low friction + wet release"""
    n = int(dur * SR); t = tt(n); u = t / dur
    gr = bp(noise(n) * (RG.random(n) < 0.18), 1500, 7500) * 1.1
    fr = bp(noise(n), 150, 900) * (0.6 + 0.4 * np.clip(srand(n, 5), -1, 1))
    wt = suck(1.0, dur, 300, 140) if wet else 0
    return g * (0.5 * gr + 0.5 * fr + wet * 0.4 * wt) * np.sin(np.pi * u) ** 0.6
def body_thump(g=1.0):
    """a body rolling onto firm ground: low thump + a dry crunch"""
    n = int(0.3 * SR); t = tt(n)
    return g * (chirp(75 + 70 * np.exp(-t / 0.015), n) * np.exp(-t / 0.07) + bp(noise(n), 400, 4000) * np.exp(-t / 0.025) * 0.5)
def dull_thud(g=1.0, dur=1.1):
    """a lane dies: a low, dull, muffled thud (like a coffin lid in sand)"""
    n = int(dur * SR); t = tt(n)
    x = chirp(46 + 40 * np.exp(-t / 0.03), n) * np.exp(-t / 0.28) + 0.5 * np.sin(2 * np.pi * 69 * t) * np.exp(-t / 0.18) + lp(noise(n), 220) * np.exp(-t / 0.06) * 1.2
    return g * 0.9 * x * np.minimum(1, t / 0.004)
def chime_(g=1.0, f0=1568.0, dur=0.9, bright=1.0):
    n = int(dur * SR); t = tt(n)
    x = sum(a * np.sin(2 * np.pi * f0 * m * t) * np.exp(-t / d) for m, a, d in ((1, 1, 0.35), (2.0, 0.35 * bright, 0.18), (2.76, 0.25 * bright, 0.1), (5.4, 0.12 * bright, 0.04)))
    return g * 0.35 * x * np.minimum(1, t / 0.002)
def chime_out(g=1.0, late=False):
    """OUT · 1ST: two bright rising notes (G6 -> C7); OUT · LATE: one softer, darker E6"""
    if late: return chime_(g * 0.7, 1318.5, 0.8, 0.4)
    return mix(chime_(g, 1568.0, 0.7), delay(chime_(g, 2093.0, 1.0), 0.075))
def tick_(g=1.0, sharp=False):
    """a countdown tick: soft dry click (sharp = harder, brighter, with a low tock body)"""
    n = int(0.12 * SR); t = tt(n)
    x = hp(noise(n), 3000) * np.exp(-t / 0.0012) + (np.sin(2 * np.pi * 2100 * t) + 0.5 * np.sin(2 * np.pi * 3450 * t)) * np.exp(-t / 0.007) * 0.3
    if sharp:
        x = 1.6 * x + np.sin(2 * np.pi * 4200 * t) * np.exp(-t / 0.01) * 0.25 + chirp(420 + 200 * np.exp(-t / 0.004), n) * np.exp(-t / 0.025) * 0.5
    return g * x
def riser(dur, g=1.0):
    """the build into the drop: noise + a tone sweeping up, cut on the hit"""
    n = int(dur * SR); t = tt(n); u = t / dur
    x = (1 - u) * bp(noise(n), 300, 1500) + u * bp(noise(n), 1500, 8000) * 1.2 + 0.4 * chirp(180 * 6 ** (u ** 1.3), n)
    return g * 0.5 * x * u ** 2.2 * np.clip((dur - t) / 0.008, 0, 1)
def low_hit(g=1.0, dur=1.4):
    """the drop: a deep sub impact + a dusty blast"""
    n = int(dur * SR); t = tt(n)
    x = chirp(38 + 70 * np.exp(-t / 0.04), n) * np.exp(-t / 0.4) * 1.2 + lp(noise(n), 400) * np.exp(-t / 0.08) * 0.9 + bp(noise(n), 800, 6000) * np.exp(-t / 0.03) * 0.4
    return g * x * np.minimum(1, t / 0.002)
def cough(g=1.0):
    """a dry sandy cough (two bursts)"""
    def one(a, d):
        n = int(d * SR); t = tt(n)
        f = 160 * (1 - 0.2 * t / d); saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
        return a * (bp(noise(n), 400, 3500) + 0.4 * bp(saw, 400, 1200)) * np.minimum(1, t / 0.006) * np.exp(-t / 0.06)
    return g * 0.5 * mix(one(1.0, 0.2), delay(one(0.7, 0.16), 0.24))
def trickle(g=1.0, dur=0.6):
    """sand grains settling / pouring off: sparse tiny ticks"""
    n = int(dur * SR); t = tt(n)
    x = bp(noise(n) * (RG.random(n) < 0.06), 2500, 9000) * 1.6 + bp(noise(n), 1200, 4000) * 0.12
    return g * x * np.sin(np.pi * t / dur) ** 0.8
def scrabble(g=1.0):
    """a hand clawing a scoop of sand"""
    n = int(0.18 * SR); t = tt(n)
    return g * (bp(noise(n) * (RG.random(n) < 0.3), 900, 6000) * 1.2 + bp(noise(n), 200, 1200) * 0.5) * np.sin(np.pi * t / 0.18) ** 0.5
def roar_pass(fa, fb, g=1.0):
    """the storm front passing overhead fa..fb: rumble + roar + sand blast + howl, panned left -> right (stereo)"""
    n = int((fb - fa) / FPS * SR); t = tt(n); fr = fa + t * FPS
    e = np.interp(fr, [fa, HIT - 6, HIT + 2, HIT + 30, PASS - 25, PASS, fb], [0, 0.35, 1.0, 0.95, 0.6, 0.25, 0])
    pan = np.interp(fr, [fa, HIT, (HIT + PASS) / 2, PASS, fb], [-0.85, -0.55, 0.05, 0.85, 0.9])
    gust = 1 + 0.25 * srand(n, 3)
    rumble = lp(noise(n), 140) * 2.4
    body = bp(noise(n), 160, 1400) * 1.3
    blast = bp(noise(n) * (RG.random(n) < 0.4), 1800, 9500) * 1.2 + bp(noise(n), 2500, 8000) * 0.4
    howl = sum(bp(noise(n), f * 0.96, f * 1.04) * 3.0 * np.clip(0.6 + srand(n, 1.5), 0, None) for f in (390, 540))
    x = (rumble + body + blast + howl) * e * gust
    # decorrelated stereo: L and R get slightly different body/blast
    x2 = (rumble + bp(noise(n), 160, 1400) * 1.3 + bp(noise(n) * (RG.random(n) < 0.4), 1800, 9500) * 1.2 + howl) * e * gust
    l = np.where(pan > 0, np.sqrt(np.clip(1 - pan, 0, 1)), 1.0); r = np.where(pan < 0, np.sqrt(np.clip(1 + pan, 0, 1)), 1.0)
    return g * 0.35 * np.stack([x * l, x2 * r], 1)

# ================================================================== BEDS: desert wind -> sandstorm -> calm
# storm level (linear amp), keys in frames, LOUDER EVERY SECOND until HIT; v(0) == v(LEN) for the loop
A = curve([(0, 0.46), (90, 0.47), (300, 0.52), (510, 0.58), (660, 0.66), (780, 0.8), (HIT, 1.0), (HIT + 40, 1.0), (PASS, 0.55),
           (PASS + 40, 0.12), (PASS + 90, 0.03), (LEN - 26, 0.03), (LEN, 0.46)])
DUST = curve([(0, 0), (500, 0), (530, 1), (650, 1), (690, 0), (LEN, 0)])  # gust depth bump (dust dip)
SPAN = curve([(0, -0.85), (HIT, 0.0), (HIT + 45, 0.4), (PASS, 0.65), (PASS + 60, 0.0), (LEN - 26, 0.0), (LEN, -0.85)])
CALM = curve([(0, 0.05), (20, 0.0), (HIT + 60, 0.0), (PASS + 30, 0.2), (LEN - 26, 0.2), (LEN, 0.05)])
bed = np.zeros((N, 2))
for c in range(2):
    gust = np.clip(1 + (0.28 + 0.35 * DUST) * cslow(0.5, 10) + 0.12 * cslow(2.0, 20), 0.45 - 0.3 * DUST, None)
    rumble = cband(25, 140, 2, 30 + c) * 0.9 * A ** 1.3
    body = cband(150, 900, 2, 40 + c) * 0.55 * A
    hiss_ = cband(2200, 9000, 2, 50 + c) * 0.22 * A ** 2.2
    grit = cfilt((np.random.default_rng(60 + c).random(N) < 0.02 + 0.2 * A ** 2) * np.random.default_rng(70 + c).standard_normal(N), 2500, 9500) * 1.3 * A ** 2
    howl = sum(cband(f * 0.965, f * 1.035, 4, 80 + c + int(f)) * np.clip(0.4 + cslow(0.25, 90 + int(f)), 0, None) for f in (420, 565, 730)) * 0.2 * A ** 1.6
    calm = (cband(70, 520, 2, 100 + c) * 0.6 + cband(900, 2500, 2, 110 + c) * 0.12) * CALM * (1 + 0.3 * cslow(0.3, 120))
    pg = np.where(SPAN > 0, np.sqrt(np.clip(1 - SPAN, 0, 1)), 1.0) if c == 0 else np.where(SPAN < 0, np.sqrt(np.clip(1 + SPAN, 0, 1)), 1.0)
    bed[:, c] = (rumble + body + hiss_ + grit + howl) * gust * pg + calm
BED_G = 0.25
bed *= BED_G

# ================================================================== the storm front passing (HIT..PASS) + its leading edge
P(roar_pass(HIT - 20, PASS + 25, 1.0), HIT - 20, 0.0, 1.3, 0.15)
P(low_hit(0.9, 1.8), HIT, -0.2, 0.7, 0.2)
P(whoosh2(1.0, 0.9, 300, 6000, 0.7, 0.3), HIT - 28, -0.6, 0.6)
# settling grains in the calm (PASS -> ~1060), thinning out
for f in np.sort(RG.uniform(PASS + 5, 1065, 18)):
    P(trickle(1.0, RG.uniform(0.3, 0.8)), f, RG.uniform(-0.5, 0.5), 0.14 * (1 - (f - PASS) / 220) ** 1.5 + 0.02)

# ================================================================== COUNTDOWN ticks (each second boundary 0..HIT; last 5 sharper)
for k, f in enumerate(CUE["ticks"]):
    sharp = k >= len(CUE["ticks"]) - 5
    P(tick_(1.0, sharp), f, 0.3, 0.22 if not sharp else 0.36)

# ================================================================== HOOK 0-21: four runners, the dune leap, the SPLASH
for k, ln in enumerate(["ego", "panic", "discipline", "overthinking"]):
    off = (0.0, 1.6, 3.1, 0.8)[k]
    for f in (off, off + 6.2):
        if f < CUE["leap"][0] + 0.5: P(step_sand(RG.uniform(0.8, 1.0)), f, PAN[ln] * 1.5, 0.45)
    P(step_sand(1.2), CUE["leap"][0] + k * 0.4, PAN[ln] * 1.5, 0.5)  # take-off push
    P(whoosh2(0.45, 1.0, 500, 5000, 0.55, 0.25), CUE["leap"][0] + 1 + k * 0.4, PAN[ln] * 2, 0.32)
    P(splat(1.0, 1.25), CUE["splash"] + (0, 0.6, 1.3, 1.9)[k], PAN[ln], 0.42, 0.25)
P(low_hit(0.6, 0.8), CUE["splash"], 0.0, 0.35)
for k, ln in enumerate(PAN):
    P(suck(0.7, 0.5, 420, 160), CUE["splash"] + 10 + 4 * k, PAN[ln], 0.35)

# ambient sinking squelches per lane while each is in the sand (sparse; DISCIPLINE barely moves)
for ln, (a, b, every, g) in dict(ego=(40, BURIED_AT - 40, 55, 0.22), panic=(40, 300, 40, 0.18), discipline=(40, 680, 120, 0.12),
                                 overthinking=(40, 880, 75, 0.17)).items():
    f = a + RG.uniform(0, every)
    while f < b:
        P(suck(1.0, RG.uniform(0.25, 0.45), RG.uniform(380, 620), RG.uniform(140, 220)), f, PAN[ln], g)
        f += every * RG.uniform(0.6, 1.4)

# ================================================================== EGO (lane 1)
pe = PAN["ego"]
for f in CUE["ego_yanks"]:
    P(grunt(1.0, 0.26, 112), f, pe, 0.3); P(suck(1.0, 0.3, 500, 200), f + 2, pe, 0.3)
P(grunt(1.0, 0.5, 105, rise=True), CUE["ego_strain"], pe, 0.32)
P(suction_pop(1.0), CUE["ego_pop"] - round(0.22 * FPS), pe, 0.55, 0.15)
P(grunt(1.0, 0.24, 120), CUE["ego_crouch"], pe, 0.32)
P(grunt(1.0, 0.3, 128, rise=True), CUE["ego_jump"], pe, 0.36)
P(suck(1.0, 0.25, 600, 250), CUE["ego_jump"], pe, 0.3)
P(whoosh2((CUE["ego_crash"] - CUE["ego_jump"]) / FPS, 1.0, 400, 4500, 0.45, 0.28), CUE["ego_jump"], pe, 0.38)
P(splat(1.2, 1.4), CUE["ego_crash"], pe, 0.6, 0.3)
P(gloop(0.5, 160, 0.16), CUE["ego_crash"] + 9, pe, 0.4)
P(grunt(1.0, 0.45, 110, rise=True), CUE["ego_heave"], pe, 0.35)
P(whoosh2(0.35, 0.8, 300, 3500, 0.6, 0.3), CUE["ego_plant"] - 10, pe, 0.3)
P(splat(1.3, 1.5, 1.2), CUE["ego_plant"], pe, 0.5, 0.3)
P(grunt(1.0, 0.3, 100, muffle=True), CUE["ego_plant"] + 8, pe, 0.3)
for f in CUE["ego_muffled"]:
    P(grunt(1.0, 0.32, 108, muffle=True), f, pe, 0.26); P(suck(1.0, 0.35, 420, 160), f + 3, pe, 0.26)
P(dull_thud(1.0, 1.3), BURIED_AT, pe, 0.9)

# ================================================================== PANIC (lane 2): frantic flailing, gasps, choked off, gurgle, silence
pp = PAN["panic"]
a, b = CUE["panic"]
f = a
while f < CUE["panic_choke"][0]:
    u = (f - a) / (CUE["panic_choke"][0] - a)
    lvl = 0.5 + 0.5 * np.sin(np.pi * min(1, u * 1.3))  # rises, then smothered as he sinks
    kind = RG.random()
    s = slap_wet(1.0) if kind < 0.45 else fling(1.0) if kind < 0.8 else splat(0.5, 0.5)
    if u > 0.75: s = lp(s, 1500)
    P(s, f, pp + RG.uniform(-0.08, 0.08), 0.32 * lvl)
    f += RG.uniform(2.5, 7.5) * (1 + 0.5 * max(0, u - 0.8))
for f in CUE["panic_gasps"]:
    P(gasp(1.0, RG.uniform(0.18, 0.28)), f, pp, 0.3)
P(choke(1.0, (CUE["panic_choke"][1] - CUE["panic_choke"][0]) / FPS), CUE["panic_choke"][0], pp, 0.85)
P(gurgle(1.0, (CUE["panic_gurgle"][1] - CUE["panic_gurgle"][0] + 4) / FPS), CUE["panic_gurgle"][0], pp, 0.55)
P(dull_thud(1.0, 1.1), SUNK_AT, pp, 0.55)

# ================================================================== OVERTHINKING (lane 4)
po = PAN["overthinking"]
P(suck(1.0, 0.3, 450, 200), CUE["ot_look"], po, 0.2)
for f in CUE["ot_reach"]: P(suck(1.0, 0.25, 420, 220), f, po, 0.2)
P(breath(1.0, 0.45, out=False), CUE["ot_hesitate"], po, 0.25)
P(grunt(1.0, 0.25, 125), CUE["ot_lunge"], po, 0.3); P(suck(1.0, 0.3, 520, 200), CUE["ot_lunge"], po, 0.3)
c0, c1 = CUE["creak"]
P(creak_wood((c1 - c0 - 5) / FPS, 1.0, 34, 18), c0 + 5, po + 0.1, 0.45)
P(snap(1.0), CUE["snap"], po + 0.1, 0.45, 0.3)
P(gasp(1.0, 0.2), CUE["snap"] + 2, po, 0.25)
P(whoosh2(0.25, 0.8, 300, 3000, 0.5, 0.3), CUE["snap"] + 1, po, 0.25)
P(splat(1.0, 1.0), CUE["ot_fall"], po, 0.5, 0.25)
P(splat(0.4, 0.5), CUE["ot_fall"] + 7, po + 0.2, 0.35)  # the broken branch lands beside him
for f in CUE["ot_lean"]: P(suck(1.0, 0.45, 380, 160), f, po, 0.22)
a, b = CUE["ot_claw"]
for k, f in enumerate(range(a, b - 2, 5)):
    P(scrabble(RG.uniform(0.7, 1.0)), f + RG.uniform(-1, 1), po + RG.uniform(-0.05, 0.05), 0.3)
for f in (a + 5, a + 25, a + 44): P(grunt(1.0, 0.28, 118, rise=True), f, po, 0.26)
P(suck(1.0, 0.5, 450, 140), b - 10, po, 0.3)
P(chime_out(0.9, late=True), LATE_AT, po, 0.5)
for f in CUE["ot_coughs"]: P(cough(1.0), f, po, 0.25)

# ================================================================== DISCIPLINE (lane 3): near-silent, deliberate
pd = PAN["discipline"]
P(suck(1.0, 0.4, 350, 180), CUE["disc_settle"], pd, 0.15)
P(breath(1.0, 1.7, out=True), CUE["disc_exhale"], pd, 0.4)
for f in CUE["buckle"]: P(clink(RG.uniform(0.6, 1.0)), f, pd, 0.32)
P(leather((CUE["belt_slide"][1] - CUE["belt_slide"][0]) / FPS, 1.0), CUE["belt_slide"][0], pd, 0.3)
P(sand_slide(2.2, 1.0, 0.6), CUE["disc_lie"], pd, 0.16)
P(breath(1.0, 1.4, out=True), CUE["disc_lie"] + 40, pd, 0.25)
t0, t1 = CUE["throw1"]
P(belt_whoosh(1.0, (CUE["miss_thud"] - t0 - 4) / FPS), t0 + 2, pd, 0.42)
P(sand_thud(1.0), CUE["miss_thud"], pd + 0.15, 0.45)
t0, t1 = CUE["throw2"]
P(belt_whoosh(1.0, (CUE["clack"] - t0 - 1) / FPS), t0 + 1, pd, 0.48)
P(clack(1.0), CUE["clack"], pd + 0.2, 0.55, 0.2)
P(wrap(1.0), CUE["wrap"], pd + 0.2, 0.45)
for f in CUE["pulls"]: P(strain(RG.uniform(0.85, 1.0)), f, pd, 0.42)
p0, p1 = B["pull"]
P(sand_slide((p1 - p0 + 6) / FPS, 1.0, 0.8), p0, pd, 0.3)
P(trickle(1.0, 1.2), p0 + 25, pd, 0.2)
P(body_thump(1.0), CUE["roll"], pd + 0.1, 0.55)
for k, f in enumerate(CUE["brace_breaths"]):
    P(breath(1.0, 0.55, out=k % 2 == 1), f, pd, 0.45)
P(chime_out(1.0), OUT1_AT, pd, 0.95)
P(trickle(1.0, 1.0), CUE["stand"], pd, 0.3); P(sand_slide(0.8, 0.7, 0.0), CUE["stand"], pd, 0.18)
r0, r1 = CUE["rewind"]
P(leather((r1 - r0) / FPS, 1.0), r0, pd, 0.24)
for f in (r1 - 2, r1 + 6): P(clink(0.9), f, pd, 0.3)
P(breath(1.0, 1.4, out=True), r1 + 22, pd, 0.2)

# ================================================================== the DROP: riser -> low impact (DISCIPLINE's meter turns down)
P(riser((CUE["riser"][1] - CUE["riser"][0]) / FPS, 1.0), CUE["riser"][0], 0.0, 0.5)
P(low_hit(1.0, 1.4), DROP, 0.0, 0.6, 0.15)

# ================================================================== reverb (circular, open air: short and sparse) + fold + master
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
h = make_ir(0.6, 2800, 0.04)
for c in range(2):
    H = np.fft.rfft(np.pad(h[:, c], (0, N - len(h))))
    sfx[:, c] += np.fft.irfft(np.fft.rfft(w_[:, c]) * H, N) * 1.4
sfx -= np.mean(sfx, 0)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-21.1) / max(np.sqrt(np.mean(y ** 2)), 1e-9)  # lands ~-22 dB RMS after the soft clip
    return np.tanh(y / db(-3)) * db(-3)


out = master(sfx)
assert len(out) == N
sf.write(OUT / "sfx_only.wav", out.astype(np.float32), SR, subtype="PCM_24")
pk = np.max(np.abs(out)); rms = np.sqrt(np.mean(out ** 2))
w = lambda a, b: 20 * np.log10(np.sqrt(np.mean(out[int(a / FPS * SR):int(b / FPS * SR)] ** 2)) + 1e-12)
pkw = lambda a, b: 20 * np.log10(np.max(np.abs(out[int(a / FPS * SR):int(b / FPS * SR)])) + 1e-12)
print(f"sfx_only.wav {len(out) / SR:.3f}s ({len(out) / SR * FPS:.1f} frames), peak {20 * np.log10(pk):.1f} dBFS, RMS {20 * np.log10(rms):.1f} dBFS")
for k, (a, b) in dict(hook=(0, 40), first_moves=(40, 165), decoy=(165, 285), action=(285, 392), panic_gone=(400, 510), dust=(510, 660),
                      turn=(660, HIT), storm=(HIT, PASS), calm=(PASS + 30, LEN - 30), seam=(LEN - 10, LEN)).items():
    print(f"  {k:12s} {a:4d}-{b:4d}  RMS {w(a, b):6.1f}  peak {pkw(a, b):6.1f}")
L, R = out[:, 0], out[:, 1]
for a, b in ((0, 300), (600, HIT), (HIT, HIT + 30), (PASS - 30, PASS)):
    s_ = slice(int(a / FPS * SR), int(b / FPS * SR))
    print(f"  storm pan {a}-{b}: L-R {20 * np.log10(np.sqrt(np.mean(L[s_] ** 2)) / np.sqrt(np.mean(R[s_] ** 2))):+.1f} dB")
print(f"seam: last {out[-1]}, first {out[0]}")
