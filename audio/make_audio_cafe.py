"""Sound for the long-form café film ("When You Want Something, All the Universe Conspires..."): a warm original score
(C major, 72 BPM: pad + soft piano arpeggios, light pulse from the cart chapter on, minor and empty for the fall, full and
bright for opening day) ducked under the narration, plus synthesized SFX on the picture's beats (street crowd, rain, dishes,
bike, bus, espresso steam, coins in the jar, keys + a chime for every gold thread, phone buzz, the curb hit, the market, the
café door bell, tape). Times come from src/episodes/cafe/sent.ts (the same table the picture reads).
usage: .venv/Scripts/python.exe audio/make_audio_cafe.py -> audio/cafe/mix.wav (voice + music + sfx), music.wav, sfx.wav"""
import pathlib
import re

import numpy as np
import soundfile as sf
from scipy import signal

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
src = (ROOT / "src" / "episodes" / "cafe" / "sent.ts").read_text(encoding="utf-8")
SENT = [(float(a), float(b)) for a, b in re.findall(r"\[([\d.]+), ([\d.]+)\]", src)]
FPS, SR = 30, 48000
def S(i): return round(SENT[i - 1][0] * FPS) / FPS
def E(i): return round(SENT[i - 1][1] * FPS) / FPS
END = E(len(SENT)) + 24 / FPS + 15.0
import json as _json
_cap = (ROOT / "src" / "episodes" / "cafe" / "captions.ts").read_text(encoding="utf-8")
CAP = _json.loads(_cap[_cap.index("= [") + 2:_cap.rindex("]") + 1])
def WW(i, w):
    """time of the first word of line i starting with w (same rule as timing.ts)"""
    n = lambda x: re.sub(r"[^a-z0-9$]", "", x.lower())
    return round(next(q for q in CAP if q["i"] == i and n(q["w"]).startswith(n(w)))["s"] * FPS) / FPS
N = int(round(SR * END))
OUT = HERE / "cafe"
OUT.mkdir(exist_ok=True)
rng = np.random.default_rng(7)


def tt(n): return np.arange(n) / SR
def db(x): return 10 ** (x / 20)
def lp(x, fc, o=2): return signal.sosfilt(signal.butter(o, fc, "low", fs=SR, output="sos"), x)
def hp(x, fc, o=2): return signal.sosfilt(signal.butter(o, fc, "high", fs=SR, output="sos"), x)
def bp(x, lo, hi, o=2): return signal.sosfilt(signal.butter(o, [lo, hi], "band", fs=SR, output="sos"), x)
def noise(n): return rng.standard_normal(n)
def midi(m): return 440 * 2 ** ((m - 69) / 12)
def env(n, a=0.005, d=0.3, k=4.0):
    t = tt(n); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * k / max(d, 1e-4))
def put(buf, sig, t, g=1.0, pan=0.0):
    if sig.ndim == 1:
        sig = np.stack([sig * np.sqrt(1 - max(0, pan)), sig * np.sqrt(1 + min(0, pan))], 1)
    i = int(round(t * SR))
    if i >= len(buf) or i + len(sig) <= 0: return
    a, b = max(0, -i), min(len(sig), len(buf) - i)
    buf[i + a:i + b] += g * sig[a:b]


# ---------------------------------------------------------------- instruments
def piano(m, dur=1.6, g=1.0):
    n = int(dur * SR); t = tt(n); f = midi(m)
    x = sum(a * np.sin(2 * np.pi * f * h * t) * np.exp(-t * (1.6 + h * 0.9)) for h, a in [(1, 1), (2, 0.42), (3, 0.18), (4, 0.08)])
    x *= np.minimum(1, t / 0.004)
    return g * lp(x, 5000) * 0.35
def pad(ms, dur, g=1.0, bright=1.0):
    n = int(dur * SR); t = tt(n)
    x = np.zeros(n)
    for m in ms:
        f = midi(m)
        for det in (-0.12, 0.0, 0.11):
            ff = f * 2 ** (det / 12)
            x += (2 / np.pi) * np.arcsin(np.sin(2 * np.pi * ff * t + rng.uniform(0, 6)))  # triangle
    a = np.minimum(1, t / 1.2) * np.minimum(1, (dur - t) / 1.2)
    return g * lp(x, 900 + 1400 * bright) * a * 0.05
def kick(g=1.0):
    n = int(0.35 * SR); t = tt(n); f = 50 + 70 * np.exp(-t * 30)
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * 0.7
def shaker(g=1.0):
    n = int(0.09 * SR); return g * hp(noise(n), 6000) * env(n, 0.004, 0.05, 5) * 0.12
def bell(m, g=1.0, dur=2.5):
    n = int(dur * SR); t = tt(n); f = midi(m)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 1.6) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 3) + 0.3 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 6)
    return g * x * np.minimum(1, t / 0.002) * 0.25


# ---------------------------------------------------------------- the score
BPM = 72.0
BT = 60 / BPM
BAR = 4 * BT
PROG_MAJ = [[48, 55, 60, 64], [43, 50, 55, 59], [45, 52, 57, 60], [41, 48, 53, 57]]   # C G Am F
PROG_MIN = [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 62], [45, 52, 57, 64]]   # Am F G Am
# sections: (start s, end s, pad gain, piano gain, pulse gain, minor, brightness)
SEC = [
    (0.0, S(5), 1.0, 0.8, 0.0, False, 0.8),                # the cold open
    (S(5), S(11), 0.9, 0.5, 0.0, False, 0.6),
    (S(11), S(12), 0.7, 0.0, 0.0, False, 0.5),              # the turn: pad only
    (S(12), S(14), 1.0, 0.8, 0.0, False, 0.8),
    (S(14), S(21), 0.8, 0.7, 0.0, False, 0.6),
    (S(21), S(33), 0.8, 0.6, 0.0, True, 0.5),               # one hard day
    (S(33), S(38), 0.6, 0.3, 0.0, True, 0.3),               # the question
    (S(38), S(50), 0.9, 0.8, 0.0, False, 0.7),              # small things, the coffee shop
    (S(50), S(57), 1.0, 0.9, 0.6, False, 0.9),              # the cart
    (S(57), S(62), 0.8, 0.4, 0.0, True, 0.4),               # the fall
    (S(62), S(63), 0.0, 0.0, 0.0, True, 0.3),               # the old question, then silence on the kitchen floor
    (S(63), S(66), 0.7, 0.6, 0.0, False, 0.6),
    (S(66), S(73), 1.0, 0.9, 0.7, False, 0.9),
    (S(73), S(78), 1.2, 1.1, 0.9, False, 1.2),
    (S(78), END, 0.9, 0.7, 0.0, False, 0.8),
]
music = np.zeros((N, 2))
t = 0.0; bar = 0
while t < END:
    sec = next((s for s in SEC if s[0] <= t < s[1]), SEC[-1])
    _, _, gp, gpi, gpu, minor, br = sec
    prog = PROG_MIN if minor else PROG_MAJ
    ch = prog[bar % 4]
    if gp > 0: put(music, pad([c for c in ch], BAR + 1.2, gp, br), t, 1.0)
    if gpi > 0:
        arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[2] + 12, ch[1] + 12, ch[3] + 12, ch[2] + 24 if br > 1 else ch[2] + 12]
        for k, m in enumerate(arp):
            put(music, piano(m, 1.8, gpi * (1.0 if k % 2 == 0 else 0.7)), t + k * BT / 2, 1.0, pan=0.25 * np.sin(k))
    if gpu > 0:
        for k in range(4): put(music, kick(gpu * 0.6), t + k * BT)
        for k in range(8): put(music, shaker(gpu), t + k * BT / 2 + BT / 4, pan=0.3)
    t += BAR; bar += 1
# fade out at the very end
fo = int(6 * SR); music[-fo:] *= np.linspace(1, 0, fo)[:, None]

# ---------------------------------------------------------------- SFX
sfx = np.zeros((N, 2))
def crowd(dur, g=1.0):
    n = int(dur * SR); x = bp(noise(n), 200, 2500) * 0.05
    steps = np.zeros(n)
    for k in range(int(dur * 9)):
        i = int(rng.uniform(0, n - 3000)); steps[i:i + 2400] += hp(noise(2400), 800) * env(2400, 0.001, 0.03, 6) * rng.uniform(0.2, 0.6)
    a = np.minimum(1, tt(n) / 0.6) * np.minimum(1, (dur - tt(n)) / 0.6)
    return g * (x + steps * 0.25) * a
def rain(dur, g=1.0):
    n = int(dur * SR); a = np.minimum(1, tt(n) / 0.8) * np.minimum(1, (dur - tt(n)) / 0.8)
    return g * bp(noise(n), 1500, 9000) * 0.09 * a
def coin(g=1.0):
    n = int(0.6 * SR); t = tt(n)
    x = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in [(3200, 9), (4700, 12), (6100, 16)])
    return g * x * 0.12
def jingle(g=1.0):
    out = np.zeros(int(0.9 * SR))
    for k in range(6):
        c = coin(0.6); i = int(k * 0.05 * SR + rng.uniform(0, 0.03) * SR); out[i:i + len(c)] += c[:len(out) - i]
    return g * out
def chime(g=1.0):
    n = int(3.0 * SR); out = np.zeros(n)
    for k, m in enumerate([84, 88, 91, 96]):
        b = bell(m, 0.5, 2.6); i = int(k * 0.09 * SR); out[i:i + len(b)] += b[:n - i]
    return g * out
def buzz(dur=1.2, g=1.0):
    n = int(dur * SR); t = tt(n); on = (np.sin(2 * np.pi * 2.2 * t) > 0)
    return g * np.sin(2 * np.pi * 180 * t) * on * 0.25 * bp(noise(n), 100, 400).clip(-1, 1) * 0 + g * np.sign(np.sin(2 * np.pi * 150 * t)) * on * 0.04
def thud(g=1.0):
    n = int(0.5 * SR); t = tt(n); f = 40 + 90 * np.exp(-t * 25)
    return g * (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) + lp(noise(n), 1200) * env(n, 0.001, 0.08, 5) * 0.6)
def clatter(g=1.0):
    out = np.zeros(int(0.7 * SR))
    for k in range(5):
        n = int(0.25 * SR); f = rng.uniform(1800, 4200); x = np.sin(2 * np.pi * f * tt(n)) * np.exp(-tt(n) * 30) + bp(noise(n), 2000, 7000) * env(n, 0.001, 0.02, 6)
        i = int(k * 0.11 * SR); out[i:i + n] += x[:len(out) - i] * 0.12
    return g * out
def steam(dur=1.5, g=1.0):
    n = int(dur * SR); return g * hp(noise(n), 3000) * 0.05 * np.minimum(1, tt(n) / 0.2) * np.minimum(1, (dur - tt(n)) / 0.4)
def hum(dur, f=55, g=1.0):
    n = int(dur * SR); t = tt(n); return g * lp(np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2 * t) + 0.3 * noise(n), 300) * 0.08 * np.minimum(1, t / 0.5) * np.minimum(1, (dur - t) / 0.5)
def doorbell(g=1.0):
    n = int(1.8 * SR); out = np.zeros(n); a = bell(88, 1, 1.8); b = bell(84, 0.8, 1.6); i = int(0.18 * SR)
    out[:len(a)] += a[:n]; out[i:i + len(b)] += b[:n - i]
    return g * out
def tape(g=1.0):
    n = int(0.5 * SR); return g * bp(noise(n), 1500, 6000) * 0.12 * np.minimum(1, tt(n) / 0.05) * np.exp(-tt(n) * 4)
def whoosh(dur=0.6, g=1.0):
    n = int(dur * SR); t = tt(n); x = bp(noise(n), 400, 3000) * np.sin(np.pi * t / dur) ** 2
    return g * x * 0.12

def span(i, j=None): return S(i), (S(j) if j else S(i + 1)) - S(i)
# streets and crowds
for i in (1, 4, 5, 7, 8, 9, 10, 11, 12, 30, 31, 56, 77, 79):
    a, d = span(i); put(sfx, crowd(d, 1.6 if i == 31 else (0.6 if i == 11 else 1.0)), a)
a, d = span(6); put(sfx, crowd(d * 0.3, 1.0), a)
for k in (10, 34): put(sfx, thud(0.25), S(10) + k / FPS)       # shoulders bumped
put(sfx, whoosh(0.5, 0.8), S(11) + 0.4)                        # the turn
put(sfx, chime(0.6), S(4) + 2.2)                              # the thread from above
a, d = span(2); put(sfx, rain(d * 0.5), a); put(sfx, jingle(0.8), a + 40 / FPS); put(sfx, chime(0.5), a + 50 / FPS)
put(sfx, doorbell(0.6), WW(2, "caf") + 0.2)
put(sfx, coin(0.8), S(13) + 0.2)
put(sfx, whoosh(0.5, 1.2), S(16) + 8 / FPS); put(sfx, thud(0.7), S(16) + 22 / FPS)
for k in range(5): put(sfx, coin(0.5), S(17) + 1.0 + k * 0.08)
put(sfx, buzz(0.6), S(19) + 4 / FPS); put(sfx, buzz(0.6), S(19) + 20 / FPS)
# one hard day
a, d = span(21); put(sfx, rain(d, 1.0), a); put(sfx, hum(d * 0.5, 90, 0.3), a + d * 0.45)
a, d = span(22); put(sfx, rain(d, 1.0), a); put(sfx, hum(d * 0.6, 90, 0.3), a)
put(sfx, thud(1.4), WW(22, "go")); put(sfx, clatter(0.7), WW(22, "go") + 0.08); put(sfx, steam(2.5, 0.6), WW(22, "go") + 0.6)
put(sfx, clatter(0.4), WW(23, "$400")); put(sfx, coin(0.4), WW(23, "$400") + 0.3)
a, d = span(24); put(sfx, rain(d * 0.7, 1.3), a); put(sfx, hum(d * 0.6, 90, 0.3), a)
put(sfx, thud(0.6), WW(24, "late") + 56 / FPS)                 # the door shut
put(sfx, clatter(1.0), WW(25, "slip") + 0.35); put(sfx, thud(0.5), WW(25, "slip") + 0.33)
put(sfx, coin(0.4), S(26) + 0.4); put(sfx, coin(0.4), S(26) + 0.9)
a, d = span(27)
for k in range(int(d / 1.3)): put(sfx, clatter(0.8), a + k * 1.3 + rng.uniform(0, 0.3), pan=rng.uniform(-0.3, 0.3))
put(sfx, whoosh(0.4, 0.8), WW(28, "wake"))
put(sfx, steam(2.0, 0.7), WW(32, "And") + 0.4)
# small things
put(sfx, chime(0.5), WW(39, "$20") + 0.5); put(sfx, chime(0.5), WW(40, "grabs")); put(sfx, coin(0.6), WW(40, "$60") + 0.4)
put(sfx, chime(0.6), WW(41, "friend") + 0.5)
put(sfx, steam(2.0, 0.8), S(42) + 0.5); put(sfx, steam(1.2, 0.5), S(43) + 0.2); put(sfx, steam(1.2, 0.5), S(44) + 0.5)
put(sfx, coin(0.6), S(45) + 25 / FPS)
put(sfx, jingle(0.8), S(47) + 20 / FPS); put(sfx, chime(0.6), S(47) + 40 / FPS); put(sfx, chime(0.4), S(48) + 0.3)
put(sfx, chime(0.5), S(49) + 1.2)
# the cart
a, d = span(50); put(sfx, crowd(d, 0.4), a)
for k in range(int(d / 0.42)): put(sfx, thud(0.06), a + k * 0.42)    # the bad wheel
for i in (51, 52, 53, 54, 55, 66):
    a, d = span(i); put(sfx, crowd(d, 0.9 if i in (53, 66) else 0.5), a)
put(sfx, chime(0.6), WW(53, "half")); put(sfx, chime(0.4), S(54) + 1.0)
# the fall
put(sfx, thud(1.2), WW(57, "foot") + 0.4); put(sfx, clatter(0.6), WW(57, "foot") + 0.5)
put(sfx, buzz(1.6, 1.0), S(63) + 0.1); put(sfx, buzz(1.2, 0.8), S(63) + 2.0)
put(sfx, chime(0.8), S(64) + 0.6)
for k in range(6): put(sfx, coin(0.5), S(65) + 0.2 + k * 0.07)
# the keys, opening day, five o'clock
a, d = span(68); put(sfx, rain(d, 0.9), a)
a, d = span(69); put(sfx, rain(d, 0.7), a)
a, d = span(70); put(sfx, rain(d, 0.7), a); put(sfx, jingle(1.0), WW(70, "keys") + 0.2); put(sfx, chime(1.0), WW(70, "keys") + 0.5)
a, d = span(71); put(sfx, rain(d, 0.6), a)
put(sfx, doorbell(0.9), S(73) + 0.3)
for i in (74, 75): a, d = span(i); put(sfx, crowd(d, 0.8), a)
put(sfx, chime(0.9), S(75) + 0.5); put(sfx, chime(0.7), S(76) + 0.3)
put(sfx, thud(0.3), S(36) + 1.2)
for k in range(4): put(sfx, coin(0.15), S(37) + 1.6 + k * 0.12)   # the alarm knob
put(sfx, tape(1.0), S(80) + 14 / FPS); put(sfx, tape(0.8), S(80) + 22 / FPS)
put(sfx, chime(0.5), S(81) + 0.8)

# ---------------------------------------------------------------- mix
vo, vsr = sf.read(ROOT / "voice" / "cafe" / "voice.wav", dtype="float32")
if vo.ndim > 1: vo = vo.mean(1)
vo = signal.resample_poly(vo, SR, vsr) if vsr != SR else vo
vo = vo[:N] if len(vo) > N else np.pad(vo, (0, N - len(vo)))
vo = vo / (np.abs(vo).max() + 1e-9) * 0.9
# duck the music under the voice (smoothed voice envelope)
def movavg(x, win):
    c = np.cumsum(np.concatenate([[0.0], x])); y = (c[win:] - c[:-win]) / win
    pad = len(x) - len(y); return np.concatenate([np.full(pad // 2, y[0]), y, np.full(pad - pad // 2, y[-1])])
e = movavg(np.abs(vo).astype(np.float64), int(0.25 * SR))
duck = movavg(1 - 0.55 * np.clip(e / 0.05, 0, 1), int(0.3 * SR))
music *= db(-8) * duck[:, None]
sfx *= db(-4)
mix = music + sfx + np.stack([vo, vo], 1) * db(-1)
mix /= max(1.0, np.abs(mix).max() / 0.95)
sf.write(OUT / "music.wav", music.astype(np.float32), SR)
sf.write(OUT / "sfx.wav", sfx.astype(np.float32), SR)
sf.write(OUT / "mix.wav", mix.astype(np.float32), SR)
print("mix.wav", round(N / SR, 1), "s")
