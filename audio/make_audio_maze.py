"""SFX for "THE MAZE" (SCRIPT-maze.md, src/episodes/maze, FILM read from tl.ts = 750 f = 25.0 s).
SFX ONLY: no music track, no words (one warm swell + shimmer under the REVEAL; the gold light 'choir' is a faint hum).
Sound story: a hedge maze at sunset. Garden bed = light wind in the leaves + distant birds settling (fade with tl.duskAt)
+ crickets rising with the dusk (duskAt returns to 0 in the loop, so the seam is continuous). The CLOCK TOWER ticks
(calm 1/s, more urgent from 375, fast under 1:00 from 450, racing to 0:00) and tolls a big bell at 0:00 (600).
ACTION TAKER: wet-stone sneaker steps generated from his speed along mazeData.AT_KEYS (panned by his x), breathing in the
dwells, chalk X strokes at every X_MARKS frame (-4..0 and +1..+4), a continuous soft chalk drag + leaf rustle (speed-driven) while he walks
150-500, a huff + head scratch in the confused beat, the misdirect (faint warm hum of the gold light + a palm slap on the
hedge), the gate creak at 500, strained metal + grunts while he holds it 520-583, the heavy CLANG at 600.
PERFECTIONIST: pencil scratches 0-322 (gaps for the tape + the bench climb), tape-measure zip ~165 + retract ~186, the
notebook snap at 324, leather-sole steps along P_KEYS (330-420 and 478-583), a sigh at 430.
REVEAL 630-705: warm swelling chord + soft shimmer. LOOP 705-750: garden bed back + run-up steps into the frame-0 step and
the frame-0 tick (circular buffer: the seam is sample-exact).
usage: .venv/Scripts/python.exe audio/make_audio_maze.py -> audio/maze/sfx_only.wav (48 kHz, 24-bit, stereo)"""
import json
import pathlib
import re

import numpy as np
import soundfile as sf
from scipy import signal as sps

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "maze"
OUT.mkdir(exist_ok=True)
SR = 48000
EP = HERE.parent / "src" / "episodes" / "maze"
TL = (EP / "tl.ts").read_text(encoding="utf-8")
MD = (EP / "mazeData.ts").read_text(encoding="utf-8")
LEN = int(re.search(r"export const FILM = (\d+);", TL).group(1))
FPS = int(re.search(r"export const FPS = (\d+);", TL).group(1))
assert LEN == 750 and FPS == 30


def js(src, name):
    m = re.search(rf"export const {name}\b[^=]*=\s*(\[.*?\]);", src, re.S)
    return json.loads(m.group(1))


AT_KEYS, X_MARKS, P_KEYS = js(MD, "AT_KEYS"), js(MD, "X_MARKS"), js(MD, "P_KEYS")
MISDIRECT = js(MD, "MISDIRECT")
MAZE_W = int(re.search(r"export const MAZE_W = (\d+)", MD).group(1))
CELL = int(re.search(r"export const CELL = (\d+);", TL).group(1))
MAZE_X0 = 540 - MAZE_W * CELL / 2
CLOCK_KEYS = json.loads(re.search(r"const CLOCK_KEYS[^=]*= (\[.*?\]);", TL).group(1))
GATE_CLANG = int(re.search(r"clang: (\d+)", TL).group(1))
REV = json.loads(re.search(r"export const REVEAL = (\[\d+, \d+\])", TL).group(1))
TB = {k: (int(a), int(b)) for k, a, b in re.findall(r"(\w+): \[(\d+), (\d+)\],", re.search(r"export const T = \{(.*?)\};", TL, re.S).group(1))}
assert len(X_MARKS) == 5 and AT_KEYS[0][0] == 0 and GATE_CLANG == 600, (X_MARKS, AT_KEYS[0], GATE_CLANG)

N = int(round(SR * LEN / FPS))
TF = np.arange(N) * FPS / SR
RG = np.random.default_rng(750)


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


NEAR, TOWER = Bus(), Bus()   # garden-level cues (short outdoor verb), the clock tower / bell / gate (big distant verb)


# ------------------------------------------------------------------ positions
def keys_xy(keys, f):
    fr = [k[0] for k in keys]
    return np.interp(f, fr, [k[1] for k in keys]), np.interp(f, fr, [k[2] for k in keys])
def pan_cell(cx): return float(np.clip(((MAZE_X0 + (cx + 0.5) * CELL) - 540) / 540 * 0.75, -0.85, 0.85))


def step_events(keys, f0, f1, base, k, mx, phase0=0.999):
    """footfalls from the speed along the keys: cadence (Hz) = base + k * speed (cells/frame), none while dwelling"""
    dt = 0.25; fr = np.arange(f0, f1, dt)
    x, y = keys_xy(keys, fr); x2, y2 = keys_xy(keys, fr + dt)
    sp = np.hypot(x2 - x, y2 - y) / dt
    ph, ev = phase0, []
    for i in range(len(fr)):
        if sp[i] > 0.004:
            ph += min(base + k * sp[i], mx) * dt / FPS
            if ph >= 1:
                ph -= 1; ev.append((fr[i], sp[i], x[i]))
        else:
            ph = max(ph, 0.75)   # the first step after a stop comes quickly
    return ev


# ------------------------------------------------------------------ synths (mono)
def step_wet(g=1.0, leather=False, hard=1.0):
    """a footfall on wet stone: heel thump + slap + a small splash, toe 40-60 ms later"""
    n = int(0.3 * SR); t = tt(n)
    heel = (chirp(90 + 110 * np.exp(-t / 0.012), n) * np.exp(-t / 0.035) * 0.9 * hard
            + bp(noise(n), 250, 2500) * np.exp(-t / (0.006 if leather else 0.012)) * 1.0)
    if leather:
        heel += res(imp(n), RG.uniform(2300, 2900), 0.985) * 9 * np.exp(-t / 0.008) + hp(noise(n), 3000) * np.exp(-t / 0.002) * 0.7
    else:
        heel += bp(noise(n), 1200, 4000) * np.exp(-t / 0.004) * 0.4   # rubber squeak-ish scuff
    td = RG.uniform(0.04, 0.06); t2 = np.clip(t - td, 0, None); on = t >= td
    toe = bp(noise(n), 400, 3500) * np.exp(-t2 / 0.008) * 0.55 * on
    sp = hp(noise(n), 2200) * np.minimum(1, t / 0.004) * np.exp(-t / 0.035) * 0.55     # wet spray
    plips = np.zeros(n)
    for _ in range(4):
        m = int(0.008 * SR); tm = tt(m); f = RG.uniform(1800, 4200)
        i = int(RG.uniform(0.01, 0.09) * SR)
        plips[i:i + m] += np.sin(2 * np.pi * (f + 2500 * tm / 0.008) * tm) * np.exp(-tm / 0.002) * RG.uniform(0.15, 0.4)
    return g * (heel + toe + sp + plips) * RG.uniform(0.85, 1.1)


def clock_tick(g=1.0, hi=True, urgent=0.0):
    """the tower escapement: a hard wood/iron knock with a short metallic ring; 'tick' (hi) and 'tock'"""
    n = int(0.35 * SR); t = tt(n); f0 = 1180 if hi else 930
    knock = bp(noise(n), 500, 5000) * np.exp(-t / 0.003) * 1.0
    body = chirp(150 + 60 * np.exp(-t / 0.01), n) * np.exp(-t / 0.03) * 0.8
    ring = (res(imp(n), f0, 0.997) * 18 + res(imp(n), f0 * 2.31, 0.995) * 8) * np.exp(-t / (0.05 + 0.03 * urgent))
    click = hp(noise(n), 4000) * np.exp(-t / 0.0012) * (0.3 + 0.9 * urgent)
    return g * (knock + body + ring + click)


def tower_bell(g=1.0, f0=146.8, dur=3.6):
    """a big church bell toll: hum / prime / minor tierce / quint / nominal partials + the strike"""
    n = int(dur * SR); t = tt(n)
    parts = ((0.5, 1.0, 1.0), (1.0, 0.8, 0.75), (1.19, 0.55, 0.5), (1.5, 0.3, 0.4), (2.0, 0.5, 0.33), (2.5, 0.2, 0.2), (3.0, 0.15, 0.15), (4.2, 0.08, 0.1))
    x = sum(np.sin(2 * np.pi * f0 * m * (1 + 0.0015 * j) * t + j) * a * np.exp(-t / (dur * d)) for j, (m, a, d) in enumerate(parts))
    x *= 1 + 0.08 * np.sin(2 * np.pi * 1.7 * t)                          # the slow beat of a bell
    strike = bp(noise(n), 300, 4000) * np.exp(-t / 0.01) * 0.8
    return g * (x * np.minimum(1, t / 0.003) + strike) * np.clip((dur - t) / 1.2, 0, 1) ** 2   # gone before the loop


def chalk_stroke(dur=0.12, g=1.0):
    """chalk on stone: gritty broadband scrape + a faint squeak resonance, crumbling grains"""
    n = int(dur * SR); t = tt(n); u = t / dur
    grain = np.abs(lp(noise(n), 120)) * 3; grain = 0.4 + grain / (grain.max() + 1e-9)
    x = bp(noise(n), 1500, 7000) * grain * 0.9 + res(bp(noise(n), 2000, 5000), RG.uniform(2700, 3300), 0.993) * 1.5
    crumbs = np.zeros(n); idx = RG.integers(0, n, int(dur * 300)); crumbs[idx] = RG.uniform(0.2, 1.0, len(idx))
    x += hp(crumbs, 3000) * 2.0
    return g * x * np.sin(np.pi * np.minimum(1, u * 1.15)) ** 0.6 * np.minimum(1, (1 - u) / 0.1 + 0.001)


def rustle(dur, g=1.0, density=1.0):
    """hedge leaves brushed: soft broadband crackle bursts"""
    n = int(dur * SR); u = tt(n) / dur
    a = np.abs(lp(noise(n), 18 * density)) * 4; a = a / (a.max() + 1e-9)
    x = bp(noise(n), 900, 7000) * a ** 1.5
    return g * x * np.sin(np.pi * u) ** 0.7


def breath(g=1.0, dur=0.5, inhale=True):
    n = int(dur * SR); u = tt(n) / dur
    x = bp(noise(n), 700, 3500) * 0.6 + bp(noise(n), 2500, 6000) * 0.25
    return g * x * (u if inhale else 1 - u) ** 0.8 * np.sin(np.pi * u) ** 0.5


def voice(f0, dur, g=1.0, vowel="u", glide=0.0, breath_=0.1, seed=None):
    """a wordless vocal noise: a buzzy glottal pulse through vowel formants (hums, huffs, grunts)"""
    r = np.random.default_rng(seed) if seed is not None else RG
    n = int(dur * SR); t = tt(n); u = t / dur
    f = f0 * (1 + glide * u) * (1 + 0.01 * np.sin(2 * np.pi * 5.5 * t))
    ph = np.cumsum(f) / SR
    src = (2 * (ph % 1) - 1) ** 3 + breath_ * r.standard_normal(n)
    F = {"u": ((300, 0.9), (870, 0.4), (2240, 0.15)), "a": ((700, 1.0), (1220, 0.6), (2600, 0.2)),
         "m": ((250, 1.0), (1000, 0.08), (2200, 0.03)), "o": ((450, 1.0), (800, 0.5), (2830, 0.1))}[vowel]
    x = sum(a * bp(src, fm * 0.85, fm * 1.18) for fm, a in F)
    return g * x * np.minimum(1, t / 0.02) * np.clip((dur - t) / 0.06, 0, 1)


def huff(g=1.0):
    """a frustrated nose/mouth huff: a short breathy burst with a tiny voiced 'hm'"""
    n = int(0.35 * SR); t = tt(n)
    b = bp(noise(n), 500, 4000) * np.minimum(1, t / 0.01) * np.exp(-t / 0.09)
    return g * mix(b, voice(125, 0.16, 0.35, "m", -0.15, 0.6, seed=31))[:n]


def head_scratch(dur=0.6, g=1.0, rate=11.0):
    """fingernails in hair: fast soft scratchy strokes"""
    n = int(dur * SR); t = tt(n)
    am = (0.5 + 0.5 * np.sin(2 * np.pi * rate * t)) ** 2 * np.sin(np.pi * t / dur) ** 0.5
    return g * bp(noise(n), 2500, 9000) * am * (0.6 + 0.4 * np.abs(lp(noise(n), 30)) * 5)


def palm_slap(g=1.0):
    """a flat palm slammed on a thick hedge: a dull thump + a burst of shaken leaves + twigs"""
    n = int(0.7 * SR); t = tt(n)
    thump = lp(noise(n), 700) * np.exp(-t / 0.03) * 1.6 + chirp(80 + 80 * np.exp(-t / 0.015), n) * np.exp(-t / 0.06) * 1.0
    slap = bp(noise(n), 400, 5000) * np.exp(-t / 0.008) * 1.2
    leaves = bp(noise(n), 1200, 8000) * np.minimum(1, t / 0.01) * np.exp(-t / 0.18) * (0.5 + 0.5 * np.abs(lp(noise(n), 40)) * 6)
    twig = np.zeros(n)
    for _ in range(6):
        i = int(RG.uniform(0.005, 0.12) * SR); twig[i] += RG.uniform(0.5, 1.0)
    return g * (thump + slap + leaves * 0.6 + hp(twig, 2500) * 3)


def gold_hum(dur, g=1.0):
    """the gold light through the hedge: a faint warm 'aah/ooh' choir, F major, slow swell"""
    y = np.zeros(int(dur * SR))
    for j, (f, v) in enumerate(((174.61, "o"), (220.0, "a"), (261.63, "o"), (349.23, "a"), (440.0, "u"))):
        s = voice(f * (1 + RG.uniform(-0.003, 0.003)), dur, 1.0, v, 0.0, 0.25, seed=60 + j); y[:len(s)] += s
    u = tt(len(y)) / dur
    return g * lp(y, 3000) * np.sin(np.pi * u) ** 1.4


def pencil(dur, g=1.0, seed=0):
    """pencil on paper: bursts of short graphite strokes with small gaps"""
    r = np.random.default_rng(seed); n = int(dur * SR); y = np.zeros(n); c = r.uniform(0, 0.1)
    while c < dur - 0.15:
        d = r.uniform(0.06, 0.22); m = int(d * SR); tm = tt(m)
        grit = 0.5 + np.abs(lp(r.standard_normal(m), 200)) * 4
        s = bp(r.standard_normal(m), 2500, 9000) * grit * np.sin(np.pi * tm / d) ** 0.5 * r.uniform(0.5, 1.0)
        i = int(c * SR); y[i:i + m] += s[:n - i]
        c += d + r.uniform(0.02, 0.25) + (r.uniform(0.3, 0.8) if r.random() < 0.15 else 0)
    return g * y


def tape_zip(dur, g=1.0, out_=True):
    """a steel tape measure: ratchet clicks + the blade whir (pull out rising, retract racing + the end snap)"""
    n = int(dur * SR); t = tt(n); u = t / dur
    rate = 90 + 160 * (u if out_ else 1 - u * 0.3)
    ph = np.cumsum(rate) / SR; clicks = np.diff(np.floor(ph), prepend=0)
    x = res(clicks, 3600, 0.98) * 6 + hp(clicks, 2500) * 1.2 + bp(noise(n), 3000, 9000) * 0.12
    x *= np.sin(np.pi * u) ** 0.4
    if not out_:   # the hook slams home
        m = int(0.25 * SR); tm = tt(m)
        snap = (bp(noise(m), 800, 6000) * np.exp(-tm / 0.006) * 1.6 + res(imp(m), 2100, 0.993) * 14 * np.exp(-tm / 0.04))
        x = mix(x, delay(snap, dur))
    return g * x


def book_snap(g=1.0):
    """a hardback notebook snapped shut: an air puff + a flat clap"""
    n = int(0.4 * SR); t = tt(n)
    puff = lp(noise(n), 900) * np.minimum(1, t / 0.03) * (t < 0.05) * 0.4
    td = 0.05; t2 = np.clip(t - td, 0, None); on = t >= td
    clap = (bp(noise(n), 300, 6000) * np.exp(-t2 / 0.007) * 1.6 + chirp(160 + 120 * np.exp(-t2 / 0.01), n) * np.exp(-t2 / 0.04) * 0.9) * on
    return g * (puff + clap)


def creak(dur, g=1.0, f_lo=28, f_hi=70, seed=0, groan=False):
    """iron hinge stick-slip: an irregular pulse train through the gate's resonances"""
    r = np.random.default_rng(seed); n = int(dur * SR); t = tt(n); u = t / dur
    wob = lp(r.standard_normal(n), 3) * 25
    rate = np.clip(f_lo + (f_hi - f_lo) * (np.sin(np.pi * u * (0.8 if groan else 1.0))) + wob, 8, 200)
    ph = np.cumsum(rate) / SR; p = np.diff(np.floor(ph), prepend=0) * r.uniform(0.6, 1.0, n)
    x = res(p, 620, 0.996) * 10 + res(p, 1430, 0.995) * 7 + res(p, 2380, 0.994) * 4 + res(p, 3550, 0.992) * 2
    if groan:   # strained: a lower body under load
        x += res(p, 240, 0.997) * 9 + lp(r.standard_normal(n), 300) * 0.15
    return g * x * np.minimum(1, u / 0.08) * np.minimum(1, (1 - u) / 0.15)


def clang(g=1.0):
    """a heavy wrought-iron gate slamming into its frame: impact + low inharmonic iron partials + the latch rattle"""
    n = int(2.6 * SR); t = tt(n)
    hit = bp(noise(n), 200, 6000) * np.exp(-t / 0.012) * 2.0 + chirp(45 + 80 * np.exp(-t / 0.03), n) * np.exp(-t / 0.25) * 1.8
    iron = sum(np.sin(2 * np.pi * f * t + j) * a * np.exp(-t / d) for j, (f, a, d) in
               enumerate(((172, 1.0, 0.9), (411, 0.8, 0.6), (689, 0.6, 0.45), (1127, 0.45, 0.3), (1702, 0.3, 0.2), (2390, 0.2, 0.12))))
    x = hit + iron * np.minimum(1, t / 0.001)
    for dt_, a in ((0.11, 0.5), (0.19, 0.3), (0.26, 0.18)):   # the latch bouncing
        m = int(0.2 * SR); tm = tt(m)
        rat = (bp(noise(m), 1500, 7000) * np.exp(-tm / 0.004) + res(imp(m), 1900, 0.99) * 10 * np.exp(-tm / 0.03)) * a
        i = int(dt_ * SR); x[i:i + m] += rat
    return g * x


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


def bird_call(seed):
    """a distant small bird: 2-6 short glides (tweets) or a soft blackbird-like warble"""
    r = np.random.default_rng(seed); kind = r.integers(0, 3); y = np.zeros(int(1.2 * SR)); c = 0.0
    for _ in range(r.integers(2, 7)):
        d = r.uniform(0.04, 0.09) if kind < 2 else r.uniform(0.1, 0.22); m = int(d * SR); tm = tt(m); u = tm / d
        if kind == 0: f = r.uniform(3500, 5200) - r.uniform(800, 1800) * u
        elif kind == 1: f = r.uniform(2800, 3800) + r.uniform(600, 1400) * np.sin(np.pi * u)
        else: f = r.uniform(1500, 2600) * (1 + 0.15 * np.sin(2 * np.pi * r.uniform(5, 12) * tm))
        s = (chirp(f, m) + 0.1 * chirp(2 * f, m)) * np.sin(np.pi * u) ** 1.2 * r.uniform(0.6, 1.0)
        i = int(c * SR)
        if i + m < len(y): y[i:i + m] += s
        c += d + r.uniform(0.03, 0.12)
    return lp(y, 6500)


def cricket_track(f, seed, per=None):
    """a field cricket across the whole film: chirps of 3-4 pulses at ~30 Hz, one every ~0.55 s"""
    r = np.random.default_rng(seed); y = np.zeros(N); per = per or r.uniform(0.5, 0.62); c = r.uniform(0, per)
    m = int(0.018 * SR); tm = tt(m); s = np.sin(2 * np.pi * f * tm) * np.sin(np.pi * tm / 0.018) ** 2
    while c < LEN / FPS - 0.2:
        for p in range(r.integers(3, 5)):
            i = int((c + p * 0.034) * SR); y[i:i + m] += s
        c += per * r.uniform(0.95, 1.05)
    return y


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


def dusk_at(t):  # == tl.duskAt
    return np.where(t < 600, 0.85 * (t / 600), np.where(t < 705, 0.85 + 0.15 * ((t - 600) / 105), 1 - (t - 705) / 45))


assert abs(dusk_at(np.array([LEN - 1e-6]))[0] - dusk_at(np.array([0.0]))[0]) < 0.01   # the seam is continuous
dusk = np.clip(dusk_at(TF), 0, 1)

# wind in the leaves: a soft broadband rustle that breathes with slow gusts + a low air body
gust = np.clip(0.7 + 0.35 * sine_bed(0.2) + 0.2 * sine_bed(0.53) + 0.1 * sine_bed(1.3), 0.2, None)
flutter = np.clip(1 + 0.6 * csmooth(cband(0, 20, 2, 9), 0.3), 0.2, None)
leaves = np.stack([cband(1200, 8000, 2, 1) * flutter, cband(1200, 8000, 2, 2) * np.roll(flutter, N // 3)], 1) * (gust ** 1.5)[:, None]
air = np.stack([cband(40, 400, 2, 3), cband(40, 400, 2, 4)], 1) * gust[:, None]
bed = leaves * 0.022 + air * 0.018

# distant birds settling: calls placed on the circle with a density that follows the daylight (1 - dusk)
birds = np.zeros((N, 2)); br = np.random.default_rng(21)
for j in range(60):
    i = br.integers(0, N); day = 1 - dusk[i]
    if br.random() > day ** 1.3: continue
    s = bird_call(400 + j); pan = br.uniform(-0.8, 0.8)
    idx = (i + np.arange(len(s))) % N
    birds[idx, 0] += s * np.sqrt(1 - pan) * br.uniform(0.4, 1.0); birds[idx, 1] += s * np.sqrt(1 + pan) * br.uniform(0.4, 1.0)
birds = birds * 0.035

# crickets rising with the dusk (gain ~ dusk^1.5; 0 on the seam)
crick = np.zeros((N, 2))
for j, (f, pan) in enumerate(((4600, -0.6), (4300, 0.55), (4950, -0.15), (4450, 0.3), (5100, 0.75))):
    c = cricket_track(f, 300 + j) * np.clip((dusk - 0.12 * j) / 0.5, 0, 1) ** 1.2
    crick[:, 0] += c * np.sqrt(1 - pan); crick[:, 1] += c * np.sqrt(1 + pan)
crick *= 0.022

# ================================================================== cues
pAT = lambda f: pan_cell(keys_xy(AT_KEYS, f)[0])
pP = lambda f: pan_cell(keys_xy(P_KEYS, f)[0]) if f >= P_KEYS[0][0] else pan_cell(P_KEYS[0][1])

# --- the CLOCK TOWER: tick rate (Hz) by the clock: calm 1/s, more urgent from 375, fast under 1:00 (450), racing to 0:00
def tick_rate(f):
    if f < 300: return 1.0
    if f < 375: return 1.0 + 0.25 * (f - 300) / 75
    if f < 450: return 2.0 + 0.6 * (f - 375) / 75
    return 3.0 + 3.0 * ((f - 450) / 150) ** 1.3
ticks, ph, f = [], 0.999, 0.0
while f < GATE_CLANG - 1:
    ph += tick_rate(f) * 0.25 / FPS
    if ph >= 1: ph -= 1; ticks.append(f)
    f += 0.25
ticks += [720.0]   # the loop: 30:00 again, 1/s, landing on the frame-0 tick at the seam
for j, f in enumerate(ticks):
    urg = 0.0 if f < 375 or f >= 705 else (0.5 if f < 450 else 1.0)
    TOWER.put(clock_tick(1.0, j % 2 == 0, urg), f, 0.0, (0.19 if urg == 0 else 0.15 + 0.06 * urg), 0.3)
# the big bell toll at 0:00 (just after the clang so both read)
TOWER.put(tower_bell(1.0, 146.8, 3.6), GATE_CLANG + 3, 0.0, 0.13, 0.5)

# --- ACTION TAKER footsteps (sneakers) from his speed along AT_KEYS, panned by his x; frame 0 sits on the seam
for f, sp, cx in step_events(AT_KEYS, 0, AT_KEYS[-1][0], 1.9, 16.0, 5.2):
    NEAR.put(step_wet(1.0, False, 0.6 + 2.5 * min(sp, 0.25)), f, pan_cell(cx), 0.10 + 0.55 * min(sp, 0.22), 0.12)
for j, f in enumerate((503, 508, 514)):   # bursting out through the gate into the light, slowing down
    NEAR.put(step_wet(1.0, False, 0.9), f, pan_cell(3), 0.2 - 0.04 * j, 0.15)
NEAR.put(step_wet(1.0, False, 0.9), 520, pan_cell(3) + 0.05, 0.15, 0.15)   # he plants his feet to hold the gate
for f in (738.5, 743, 747.0):             # the loop: run-up into the frame-0 step
    NEAR.put(step_wet(1.0, False, 0.9), f, pan_cell(3), 0.12, 0.12)

# breathing in the dwells (he catches his breath at the X's, the method, the misdirect)
for f, ins, g in ((52, True, 0.9), (59, False, 0.9), (64, True, 0.8), (132, True, 0.6), (140, False, 0.6),
                  (252, True, 0.6), (260, False, 0.6), (314, True, 0.6), (322, False, 0.6),
                  (377, True, 1.0), (385, False, 0.9), (396, True, 0.8), (428, True, 0.7), (436, False, 0.7)):
    NEAR.put(breath(1.0, 0.45 if ins else 0.55, ins), f, pAT(f), 0.06 * g, 0.12)

# chalk X: two strokes at every X_MARKS frame (-4..0 and +1..+4); the first (close insert) louder
for j, (f, cx, cy) in enumerate(X_MARKS):
    g = 0.27 if j == 0 else 0.18
    NEAR.put(chalk_stroke(3.6 / FPS), f - 4, pan_cell(cx), g, 0.1)
    NEAR.put(chalk_stroke(3.4 / FPS), f + 0.6, pan_cell(cx), g * 0.95, 0.1)
# the method (128-150): the chalk pressed to the hedge, a first test drag (close-up)
NEAR.put(rustle(0.4, 0.8), 134, pAT(134), 0.12, 0.1)
NEAR.put(chalk_stroke(0.25, 1.0), 140, pAT(140), 0.25, 0.1)

# the continuous chalk drag + light leaf rustle while his hand rides the RIGHT hedge (WALK 150-500): level from his speed
# along AT_KEYS (silent in the dwells, a touch louder when he runs), panned by his x per sample
w0, w1 = TB["WALK"]
ax, ay = keys_xy(AT_KEYS, TF); ax2, ay2 = keys_xy(AT_KEYS, TF + 0.5)
spd = np.hypot(ax2 - ax, ay2 - ay) / 0.5                                   # cells/frame
mov = np.where((TF >= w0) & (TF < w1) & (spd > 0.004), 0.55 + 0.45 * np.clip(spd / 0.2, 0, 1), 0.0)
mov = np.clip(csmooth(mov, 1.2), 0, 1)
grit = np.clip(0.5 + 0.9 * csmooth(np.abs(cband(0, 0, 2, 41)), 0.08), 0.2, None)       # the grain of the chalk on the leaves
drag = cband(1800, 6500, 2, 42) * grit * 0.55 + cband(900, 7500, 2, 43) * np.clip(csmooth(np.abs(cband(0, 0, 2, 44)), 0.15) * 2.2, 0, 2) ** 1.6 * 0.45
dpan = np.clip(((MAZE_X0 + (ax + 0.5) * CELL) - 540) / 540 * 0.75, -0.85, 0.85)
DRAG = np.stack([drag * np.sqrt(1 - dpan), drag * np.sqrt(1 + dpan)], 1) * (mov * 0.017)[:, None]

# the confused beat: a huff, a head scratch
c0, c1 = TB["CONFUSED"]
NEAR.put(huff(1.0), c0 + 30, pAT(c0 + 30), 0.18, 0.12)
NEAR.put(head_scratch(0.55, 1.0), c0 + 38, pAT(c0 + 38), 0.07, 0.1)

# the misdirect: the faint warm hum of the gold light through the hedge, then his palm slapped on it
m0 = MISDIRECT[0]
NEAR.put(gold_hum(1.0, 1.0), m0 + 1, pan_cell(MISDIRECT[1]) * 0.5, 0.11, 0.6)
NEAR.put(mix(bell(1.0, 1396.9, 1.6), bell(1.0, 2093.0, 1.2) * 0.6), m0 + 5, 0.1, 0.012, 0.6)
NEAR.put(palm_slap(1.0), m0 + 15, pan_cell(MISDIRECT[1]), 0.2, 0.15)
NEAR.put(huff(0.8), m0 + 19, pan_cell(MISDIRECT[1]), 0.12, 0.12)

# the gate: creak as he bursts through, strained metal + grunts while he holds it, the CLANG at 600
TOWER.put(creak(0.7, 1.0, 30, 85, seed=1), TB["AT_OUT"][0] - 2, pan_cell(3), 0.1, 0.3)
h0, h1 = TB["AT_HOLD"][0], P_KEYS[-1][0]
TOWER.put(creak((h1 - h0) / FPS + 0.2, 1.0, 14, 34, seed=2, groan=True), h0, pan_cell(3) + 0.05, 0.06, 0.25)
for j, f in enumerate((h0 + 4, h0 + 26, h0 + 48)):
    NEAR.put(voice(112 - 4 * j, 0.32, 1.0, "u", -0.08, 0.5, seed=80 + j), f, pan_cell(3) + 0.05, 0.08 + 0.02 * j, 0.15)
    NEAR.put(breath(1.0, 0.3, True), f + 12, pan_cell(3) + 0.05, 0.05, 0.12)
TOWER.put(creak(0.6, 0.8, 25, 60, seed=3), h1, pan_cell(3), 0.06, 0.3)   # he lets go
NEAR.put(breath(1.0, 0.7, False), h1 + 6, pan_cell(3), 0.06, 0.15)
TOWER.put(clang(1.0), GATE_CLANG, pan_cell(3), 0.3, 0.4)

# --- PERFECTIONIST: pencil scratches 0-322 (gaps for the tape ~150-200 and the bench climb ~250-290)
PB = pan_cell(P_KEYS[0][1])  # his bench outside, left of the entrance
for j, (a, b) in enumerate(((4, 46), (56, 98), (106, 148), (202, 248), (292, 321))):
    NEAR.put(pencil((b - a) / FPS, 1.0, seed=500 + j), a, PB, 0.05, 0.08)
# (tape-measure beat removed 12-08) NEAR.put(tape_zip(0.3, 1.0, True), 163, PB - 0.05, 0.13, 0.12)
# NEAR.put(tape_zip(0.22, 1.0, False), 186, PB - 0.05, 0.13, 0.12)
NEAR.put(creak(0.25, 0.6, 40, 90, seed=9), 252, PB, 0.04, 0.1)          # the bench takes his weight (wood)
NEAR.put(step_wet(1.0, True, 0.8), 288, PB, 0.1, 0.1)                   # he hops down
NEAR.put(book_snap(1.0), TB["P_PERFECT"][0] + 2, PB, 0.27, 0.15)          # 324 'PERFECT.'
# his leather-sole steps along P_KEYS (paper-route run 330-420, then following the chalk 478-583)
for a, b in (TB["P_RUN"], TB["P_FOLLOW"]):
    for f, sp, cx in step_events(P_KEYS, a, b, 2.1, 14.0, 5.0):
        NEAR.put(step_wet(1.0, True, 0.5 + 2.0 * min(sp, 0.25)), f, pan_cell(cx), 0.08 + 0.4 * min(sp, 0.22), 0.12)
NEAR.put(mix(voice(132, 0.75, 1.0, "a", -0.25, 0.9, seed=90), breath(1.0, 0.75, False) * 0.4), 430, pP(430), 0.12, 0.15)   # the sigh
NEAR.put(breath(1.0, 0.4, True), 424, pP(424), 0.05, 0.12)
NEAR.put(rustle(0.35, 0.8), 470, pP(470), 0.06, 0.1)    # he touches the chalk line on the leaves

# --- REVEAL 630-705: a warm swelling chord (F add9) + a soft shimmer; it lets go into the garden bed by ~718
r0, r1 = REV
X = Bus()
X.put(pad([87.31, 130.81, 174.61, 220.0, 261.63, 392.0, 523.25], (r1 + 12 - (r0 - 6)) / FPS, 1.0, 1.4, 0.9, 2000), r0 - 6, 0.0, 0.063, 0.5)   # -4 dB vs v1
for j, (f, fr) in enumerate(((r0 + 14, 1046.5), (r0 + 24, 1318.5), (r0 + 32, 1568.0), (r0 + 44, 2093.0), (r0 + 52, 1760.0), (r0 + 62, 2637.0))):
    X.put(bell(1.0, fr, 2.2), f, (-0.5 + 0.2 * j), 0.022, 0.6)
shim = cband(5000, 11000, 2, 77)
shimmer = np.stack([shim, np.roll(shim, 1234)], 1) * curve([(0, 0), (r0, 0), (r0 + 30, 0.010), (r1, 0.012), (r1 + 14, 0), (LEN, 0)], 1.0)[:, None] \
    * (0.6 + 0.4 * sine_bed(6.0))[:, None]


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


sigN = NEAR.fold(NEAR.dry) + reverb(NEAR.fold(NEAR.wet), make_ir(0.8, 5000, 0.015, 1))      # hedges: short, close
sigT = TOWER.fold(TOWER.dry) + reverb(TOWER.fold(TOWER.wet), make_ir(3.0, 3200, 0.04, 2))   # tower / gate: big + far
sigX = X.fold(X.dry) + reverb(X.fold(X.wet), make_ir(2.6, 4500, 0.03, 3))

# the garden bed dips a touch under the clang/bell and the reveal, back up for the loop
duck = curve([(0, 1), (595, 1), (601, 0.6), (630, 0.6), (660, 0.75), (705, 0.75), (720, 1), (LEN, 1)], 0.5)
amb = (bed + birds + crick) * duck[:, None]
sfx = amb + sigN + sigT + sigX + shimmer + DRAG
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
print(f"ticks: {len(ticks)} (last before 0:00 at {ticks[-2]:.1f})")
for k, (a, b) in dict(run1=(0, 50), X1=(50, 68), confused=(68, 128), method=(128, 150), walk=(150, 375), misdirect=(375, 402),
                      urgent=(402, 450), under1min=(450, 500), gate_out=(500, 520), hold=(520, 598), CLANG=(599, 630),
                      reveal=(630, 705), loop=(705, LEN)).items():
    print(f"  {k:10s} {a:4d}-{b:4d}  RMS {w_(a, b):6.1f}  peak {pkw(a, b):6.1f}")
print(f"seam: step {np.max(np.abs(out[0] - out[-1])):.5f} vs median |diff| {np.median(np.abs(np.diff(out[:, 0]))):.5f}")
