"""SFX for "MONEY COMES BACK. TIME DOESN'T." (SCRIPT-time-money.md v2, src/episodes/timemoney, FILM read from tl.ts = 600 f
= 20.0 s). SFX ONLY: no music, no voices. Deterministic (fixed seeds).
Sound story: a quiet wooden stage (soft room tone). Heavy money-bag THUDS onto the pile at every THROW_LAND (lighter + shorter
in the time-lapse MONTAGE, the last one heavy), a softer canvas thump each time a supply bag drops in (PICKS[i]+16), small
kid footsteps 0-12 (running in), the red ball's little rubber bounces + roll (~92-108), the teen's steps leaving (GIRL_EXIT),
Dad's old shuffle steps to the edge (toEdge). At SEE everything (bed + tails) fades out in 6 f: SILENCE. In it: a startled
scuff, the ball bouncing down 3 steps to Death's feet + a roll, Dad grabbing a bag and hurrying down, coins trembling in the
held-out bag, ONE low cello-like note at NO, the bag sliding (SLIP) and thudding, knees, a cold hollow wind, the dip to
silence, then the room tone + the frame-0 cues return under LOOPIN so the loop is seamless.
Seam: cues are laid on a circular buffer (negative frames wrap to the end), beds are exactly N samples, reverbs are circular
FFT convolutions, the gain envelopes are circular: the loop is sample-exact.
usage: .venv/Scripts/python.exe audio/make_audio_timemoney.py -> audio/timemoney/sfx_only.wav (48 kHz, 24-bit, stereo)"""
import pathlib
import re

import numpy as np
import soundfile as sf
from scipy import signal as sps

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "timemoney"
OUT.mkdir(exist_ok=True)
SR = 48000

# ------------------------------------------------------------------ read the contract (tl.ts)
TL = (HERE.parent / "src" / "episodes" / "timemoney" / "tl.ts").read_text(encoding="utf-8")
LEN = int(re.search(r"export const FILM = (\d+);", TL).group(1))
FPS = int(re.search(r"export const FPS = (\d+);", TL).group(1))
ints = lambda name: [int(x) for x in re.search(rf"export const {name} = \[([-\d, ]+)\]", TL).group(1).split(",")]
THROW_LAND = ints("THROW_LAND")
PICKS = ints("PICKS")
MONTAGE = tuple(int(x) for x in re.search(r"export const MONTAGE = \[(\d+), (\d+)\]", TL).group(1, 2))
GIRL_EXIT = tuple(int(x) for x in re.search(r"export const GIRL_EXIT = \[(\d+), (\d+)\]", TL).group(1, 2))
_b = TL[TL.index("export const B = {"):TL.index("};", TL.index("export const B = {"))]
B = {k: (int(a), int(b)) for k, a, b in re.findall(r"(\w+): \[(\d+), (\d+)\]", _b)}
B.update({k: int(v) for k, v in re.findall(r"(\w+): (\d+),", _b)})
SEE, NO, SLIP, DROP_BALL, LAST_GRAIN = B["SEE"], B["NO"], B["SLIP"], B["DROP_BALL"], B["LAST_GRAIN"]
DIP, LOOPIN = B["DIP"], B["LOOPIN"]
assert len(THROW_LAND) == len(PICKS)

N = int(round(SR * LEN / FPS))
TF = np.arange(N) * FPS / SR  # frame time of every sample
RG = np.random.default_rng(1205)


def tt(n): return np.arange(n) / SR
def db(x): return 10 ** (x / 20)
def lp(x, f, o=2): return sps.sosfilt(sps.butter(o, f, "low", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sps.sosfilt(sps.butter(o, f, "high", fs=SR, output="sos"), x)
def bp(x, lo, hi, o=2): return sps.sosfilt(sps.butter(o, [lo, hi], "band", fs=SR, output="sos"), x)
def noise(n): return RG.standard_normal(n)
def chirp(f, n): return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(f, (n,))) / SR)
def res(x, f, r=0.995):
    w = 2 * np.pi * f / SR
    return sps.lfilter([1 - r], [1, -2 * r * np.cos(w), r * r], x)
def mix(*parts):
    n = max(len(x) for x in parts)
    return sum(np.pad(x, (0, n - len(x))) for x in parts)
def delay(x, sec): return np.pad(x, (int(sec * SR), 0))


# ------------------------------------------------------------------ circular buses: A = before SEE (ducked at SEE), B = after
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


A, Bb = Bus(), Bus()
def put(sig, f, pan=0.0, g=1.0, wet=0.15):
    (Bb if SEE <= f % LEN < LOOPIN[0] else A).put(sig, f, pan, g, wet)


# ------------------------------------------------------------------ synths (mono)
def jingle(g=1.0, k=7, dur=0.25):
    """coins shifting inside a canvas bag: tiny muffled metallic pings"""
    n = int((dur + 0.15) * SR); y = np.zeros(n)
    for _ in range(k):
        i = int(RG.random() ** 1.5 * dur * SR); m = int(0.06 * SR)
        imp = np.zeros(m); imp[0] = 1
        p = sum(a * res(imp, f, 0.9985) for f, a in ((RG.uniform(2600, 3600), 1.0), (RG.uniform(4800, 6500), 0.6))) * 40
        y[i:i + m] += p[:n - i] * RG.uniform(0.3, 1.0)
    return g * lp(y, 6500) * 0.5


def bag_thud(g=1.0, size=1.0, coins=1.0):
    """a heavy canvas sack of money landing on wood/bags: low body thump + muffled slap + canvas flap + coins settling"""
    n = int(0.8 * SR); t = tt(n)
    body = chirp(48 / size ** 0.3 + 95 * np.exp(-t / 0.014), n) * np.exp(-t / (0.09 * size)) * np.minimum(1, t / 0.002)
    slap = lp(noise(n), 900) * np.exp(-t / 0.025) * 0.9
    flap = bp(noise(n), 500, 3000) * np.exp(-t / 0.04) * 0.25
    wood = sum(a * res(np.r_[1.0, np.zeros(n - 1)], f, 0.985) for f, a in ((RG.uniform(150, 190), 1.0), (RG.uniform(380, 460), 0.5))) * 22
    return g * mix(body * 1.2 + slap + flap + wood * 0.35, delay(jingle(0.7 * coins, 8, 0.22), 0.015))


def supply_thump(g=1.0):
    """the supply bag dropping into the light: softer, more canvas, a short coin rattle"""
    n = int(0.5 * SR); t = tt(n)
    body = chirp(70 + 70 * np.exp(-t / 0.012), n) * np.exp(-t / 0.05) * np.minimum(1, t / 0.003)
    canvas = bp(noise(n), 300, 2500) * np.exp(-t / 0.035) * 0.5
    return g * mix(body * 0.8 + canvas, delay(jingle(0.4, 5, 0.15), 0.01))


def canvas_grab(g=1.0):
    """hands closing on a canvas bag: rough rustle + a coin shift"""
    n = int(0.22 * SR); t = tt(n)
    x = bp(noise(n), 600, 4000) * np.sin(np.pi * t / 0.22) ** 1.5 * 0.4
    return g * mix(x, delay(jingle(0.25, 3, 0.1), 0.05))


def cloth(g=1.0, dur=0.3):
    n = int(dur * SR); t = tt(n)
    x = bp(noise(n), 700, 4500) * 0.6 + bp(noise(n), 200, 800) * 0.3
    return g * x * np.sin(np.pi * t / dur) ** 1.5


def step(g=1.0, size=1.0):
    """a foot on a wooden stage (size < 1: a child, > 1: heavy)"""
    n = int(0.18 * SR); t = tt(n)
    th = chirp(80 / size ** 0.5 + 60 * np.exp(-t / 0.01), n) * np.exp(-t / (0.03 * size)) * 0.9
    tick = bp(noise(n), 1500 / size, 6000) * np.exp(-t / 0.006) * 0.35 / size
    wood = res(np.r_[1.0, np.zeros(n - 1)], RG.uniform(240, 300) / size ** 0.3, 0.98) * 12
    return g * (th + tick + wood * 0.3)


def shuffle(g=1.0):
    """an old man's step: a slipper dragging on wood then a soft heel"""
    n = int(0.34 * SR); t = tt(n)
    drag = bp(noise(n), 300, 2400) * np.sin(np.pi * np.minimum(1, t / 0.24)) ** 1.2 * (t < 0.24) * 0.35
    return g * mix(drag, delay(step(0.6, 1.1), 0.2))


def ball_bounce(g=1.0, hard=False):
    """the small rubber ball: a hollow 'bonk' (pitch drops) + the surface (wood) + a click"""
    n = int(0.25 * SR); t = tt(n)
    bonk = chirp(260 + 140 * np.exp(-t / 0.008), n) * np.exp(-t / 0.035) * np.minimum(1, t / 0.001)
    hollow = res(np.r_[1.0, np.zeros(n - 1)], RG.uniform(560, 640), 0.993) * 18
    wood = res(np.r_[1.0, np.zeros(n - 1)], RG.uniform(170, 210), 0.985) * 25 * (1.4 if hard else 0.8)
    click = bp(noise(n), 2000, 7000) * np.exp(-t / 0.002) * 0.3
    return g * (bonk * 0.8 + hollow * 0.4 + wood * 0.35 + click)


def roll(dur, g=1.0, rate=7.0):
    """the ball rolling on planks: low rumble ticking over the plank seams, slowing down"""
    n = int(dur * SR); t = tt(n); u = t / dur
    rum = lp(noise(n), 300) * (0.6 + 0.4 * np.sin(2 * np.pi * np.cumsum(rate * (1 - 0.6 * u)) / SR))
    seams = np.zeros(n)
    ph = np.cumsum(rate * 0.8 * (1 - 0.7 * u)) / SR
    hits = np.nonzero(np.diff(np.floor(ph)) > 0)[0]
    for h in hits:
        m = min(int(0.05 * SR), n - h); seams[h:h + m] += step(0.12, 0.6)[:m]
    return g * (rum * 0.5 + seams) * np.minimum(1, t / 0.03) * (1 - u) ** 1.2


def scuff(g=1.0):
    """a sharp startled step back"""
    n = int(0.2 * SR); t = tt(n)
    return g * mix(bp(noise(n), 500, 4500) * np.exp(-t / 0.05) * 0.5, step(0.7, 1.0))


def slide(dur, g=1.0):
    """the bag sliding out of his arms: canvas against cloth, rising"""
    n = int(dur * SR); t = tt(n); u = t / dur
    return g * bp(noise(n), 400, 3500) * u ** 1.5 * np.clip((dur - t) / 0.02, 0, 1) * 0.5


def cello(f0, dur, g=1.0, att=0.45, rel=1.6):
    """one low bowed note: band-limited saw (1/k harmonics), late vibrato, body resonances, bow hiss"""
    n = int(dur * SR); t = tt(n)
    vib = 1 + 0.0035 * np.clip((t - 0.6) / 0.8, 0, 1) * np.sin(2 * np.pi * 5.1 * t)
    ph = 2 * np.pi * np.cumsum(f0 * vib) / SR
    x = sum(np.sin(k * ph) / k * (1 if k < 9 else 0.5) for k in range(1, 22) if k * f0 < 7000)
    x = sum(a * bp(x, f * 0.8, f * 1.25) for f, a in ((110, 1.0), (240, 0.8), (520, 0.45), (1100, 0.18))) + lp(x, 180) * 0.6
    bow = bp(noise(n), 1500, 6000) * 0.012
    e = np.minimum(1, (t / att)) ** 1.8 * np.clip((dur - t) / rel, 0, 1) ** 1.4 * (1 + 0.06 * np.sin(2 * np.pi * 0.35 * t))
    return g * (x + bow) * e


def wind(dur, g=1.0, seed=7):
    """a cold hollow wind: band noise with slow gusts + two whistling resonances"""
    n = int(dur * SR); t = tt(n); u = t / dur
    r = np.random.default_rng(seed)
    def slow(rate):
        k = int(dur * rate) + 4; v = r.standard_normal(k)
        return np.interp(t * rate, np.arange(k), v)
    gust = np.clip(1 + 0.45 * slow(0.8) + 0.2 * slow(3), 0.2, None)
    x = bp(r.standard_normal(n), 120, 900) * 0.6 + sum(bp(r.standard_normal(n), f * 0.97, f * 1.03, 3) * np.clip(0.5 + slow(0.5), 0, None)
                                                       for f in (380, 560)) * 0.6
    e = np.minimum(1, t / (dur * 0.35)) ** 1.5
    return g * x * gust * e


# ------------------------------------------------------------------ the room tone bed (circular, exactly N samples)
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


room = np.stack([cband(40, 500, 2, 11) * 0.8 + cband(500, 3000, 2, 12) * 0.12,
                 cband(40, 500, 2, 13) * 0.8 + cband(500, 3000, 2, 14) * 0.12], 1)
hum = (np.sin(2 * np.pi * 55 * TF / FPS) * 0.15 + np.sin(2 * np.pi * 110 * TF / FPS) * 0.05)[:, None]
ROOM = (room + hum) * 0.012

# ================================================================== A: the work (0 .. SEE), wraps from LOOPIN
# Dad's grabs + supply drops + throws
for i, (pk, land) in enumerate(zip(PICKS, THROW_LAND)):
    mont = MONTAGE[0] <= land <= MONTAGE[1]
    last = i == len(THROW_LAND) - 1
    put(canvas_grab(0.8 if not mont else 0.5), pk, -0.05, 0.5, 0.1)
    put(supply_thump(0.9 if not mont else 0.6), pk + 16, 0.25, 0.55, 0.12)          # the supply spot is right of the pile
    if not last: put(cloth(0.8, 0.25), land - 10, -0.1, 0.25 if not mont else 0.12, 0.05)  # the heave
    g = 1.0 if not mont else 0.5
    if last: g = 1.15
    put(bag_thud(g, 1.15 if last else (0.85 if mont else 1.0), 0.6 if mont else 1.0), land, -0.2, 0.85, 0.22 if not last else 0.35)
# the girl: small running steps in (from the right) 0-12 (they start before 0: the loop-in)
for k, f in enumerate(range(-9, 13, 3)):
    put(step(RG.uniform(0.7, 0.9), 0.55), f + RG.uniform(-0.4, 0.4), 0.35 - k * 0.02, 0.3, 0.08)
# the roll: she rolls the ball to his foot (~92-108): two small bounces + a roll, a tap on his shoe
put(ball_bounce(0.5), 92, 0.2, 0.35, 0.1)
put(ball_bounce(0.3), 96, 0.15, 0.3, 0.1)
put(roll(0.45, 1.0, 8.0), 97, 0.05, 0.35, 0.05)
put(ball_bounce(0.18), 107, -0.05, 0.3, 0.05)
put(ball_bounce(0.25), 122, 0.1, 0.3, 0.05)                                          # she picks it up
put(ball_bounce(0.3), 170, 0.15, 0.3, 0.08)                                          # she sets it down by the pile
# the teen leaves: steps right, down step 1, out
g0, g1 = GIRL_EXIT
for k, f in enumerate(np.arange(g0 + 2, g1, 7.5)):
    u = (f - g0) / (g1 - g0)
    put(step(RG.uniform(0.75, 0.9), 0.8 if abs(f - (g0 + 0.6 * (g1 - g0))) > 4 else 1.1), f, 0.2 + 0.5 * u, 0.4 * (1 - 0.5 * u), 0.12)
# AGE 80: the win, picks up the ball, the old shuffle to the edge
put(cloth(0.8, 0.5), B["win"][0] + 8, -0.05, 0.25, 0.08)
put(cloth(0.6, 0.4), B["pickBall"][0] + 2, 0.0, 0.25, 0.08)
e0, e1 = B["toEdge"]
for k, f in enumerate(np.arange(e0 + 2, e1, 9)):
    put(shuffle(0.9), f, 0.0 + 0.04 * k, 0.45, 0.12)

# ================================================================== B: the silence (SEE .. dip)
put(scuff(1.0), SEE + 1, 0.0, 0.5, 0.25)                                               # startled, half a step back
# the ball slips and bounces down the 3 levels to Death's feet, then rolls
put(cloth(0.6, 0.15), DROP_BALL - 1, 0.0, 0.2, 0.1)
for k, (f, g, hard) in enumerate(((398, 0.9, True), (411, 0.8, True), (423, 0.75, True),
                                  (429, 0.4, False), (432, 0.22, False), (446, 0.2, False))):  # = ball.tsx BALL_IMPACTS (446 = knocks Death's foot)
    put(ball_bounce(g, hard), f, 0.05 + 0.08 * k, 0.42, 0.45)
put(roll(0.7, 1.0, 6.0), 433, 0.4, 0.4, 0.35)
# he turns back, grabs a bag, hurries down the steps
r0, r1 = B["grab"]
put(cloth(0.8, 0.3), r0, -0.1, 0.3, 0.2)
put(canvas_grab(1.0), r0 + 8, -0.15, 0.6, 0.25)
put(jingle(0.5, 6, 0.2), r0 + 10, -0.15, 0.4, 0.25)
d0, d1 = B["down"]
for k, f in enumerate(np.arange(d0 + 1, d1 - 1, 5)):
    big = k % 2 == 1
    put(step(RG.uniform(0.85, 1.0), 1.25 if big else 1.0), f, -0.1 + 0.03 * k, 0.55 if big else 0.4, 0.3)
    if k % 2 == 0: put(jingle(0.25, 3, 0.08), f + 1, 0.0, 0.3, 0.2)
# offer: coins trembling in the held-out bag (his arms shake)
o0, o1 = B["offer"]
for f in np.arange(o0 + 3, SLIP - 2, 3.3):
    put(jingle(RG.uniform(0.12, 0.22), 2, 0.05), f, -0.05, 0.4, 0.2)
# NO: one low cello note (D2), a soft octave above, long, into the wind
put(cello(73.42, 4.2, 1.0, 0.55, 2.2), NO - 2, 0.0, 0.32, 0.5)
put(cello(146.83, 3.6, 0.3, 0.8, 2.0), NO + 4, 0.08, 0.2, 0.6)
# SLIP: the bag slides out of his arms, thuds; he sinks to his knees, sits
put(slide(0.2, 1.0), SLIP, -0.05, 0.5, 0.2)
put(bag_thud(1.2, 1.2, 1.2), SLIP + 6, -0.08, 0.85, 0.32)
s0, s1 = B["sit"]
put(cloth(0.8, 0.4), s0 + 2, -0.05, 0.3, 0.3)
put(step(0.7, 1.4), s0 + 12, -0.05, 0.5, 0.35)                                        # a knee on the floor
put(step(0.5, 1.3), s0 + 16, -0.05, 0.4, 0.35)
put(cloth(0.7, 0.6), s0 + 20, -0.05, 0.28, 0.3)
put(step(0.4, 1.5), s1 - 8, -0.05, 0.35, 0.35)                                         # sits
# the wind (into the dip)
WD = (DIP[1] - SLIP - 6) / FPS + 0.5
wl, wr = wind(WD, 1.0, 9), wind(WD, 1.0, 10)
for sig, pan in ((wl, -0.6), (wr, 0.6)):
    put(sig, SLIP + 6, pan, 0.05, 0.2)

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


sigA = A.fold(A.dry) + reverb(A.fold(A.wet), make_ir(1.1, 4000, 0.02, 1)) * 1.1 + ROOM
sigB = Bb.fold(Bb.dry) + reverb(Bb.fold(Bb.wet), make_ir(2.4, 3200, 0.04, 2)) * 1.3
# A: full until SEE, gone in 6 f (the sudden silence), back in under LOOPIN (matching frame 0)
envA = curve([(0, 1), (SEE, 1), (SEE + 6, 0), (LOOPIN[0], 0), (LOOPIN[1], 1), (LEN, 1)], 0.5)
# B: only between SEE and the dip; fades with the dip to silence
envB = curve([(0, 0), (SEE - 1, 0), (SEE, 1), (DIP[0], 1), (DIP[0] + 12, 0), (LEN, 0)], 0.5)
# a last breath of room under the silence (never digital zero): very low
floor = ROOM * 0.18 * curve([(0, 0), (SEE, 0), (SEE + 6, 1), (DIP[0], 1), (DIP[0] + 12, 0), (LEN, 0)], 1.0)[:, None]
sfx = sigA * envA[:, None] + sigB * envB[:, None] + floor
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
print(f"throws {THROW_LAND}  supply drops {[p + 16 for p in PICKS]}  montage {MONTAGE}  exit {GIRL_EXIT}")
print(f"SEE {SEE}  ball {DROP_BALL}  NO {NO}  SLIP {SLIP}  dip {DIP}  loop-in {LOOPIN}")
for k, (a, b) in dict(ask=(0, 75), roll=(80, 140), leave=(140, 212), montage=(212, 270), last_win=(270, 340), toEdge=(340, SEE),
                      silence=(SEE + 6, DROP_BALL + 5), ball=(DROP_BALL + 5, 440), offer=(440, NO), NO_note=(NO, SLIP),
                      slip=(SLIP, SLIP + 20), wind=(SLIP + 20, DIP[0]), dip=(DIP[0], LOOPIN[0]), loopin=LOOPIN, seam=(LEN - 10, LEN)).items():
    print(f"  {k:10s} {a:4d}-{b:4d}  RMS {w_(a, b):6.1f}  peak {pkw(a, b):6.1f}")
print(f"seam: last {out[-1]}, first {out[0]}, step {np.max(np.abs(out[0] - out[-1])):.5f} vs median |diff| {np.median(np.abs(np.diff(out[:, 0]))):.5f}")
