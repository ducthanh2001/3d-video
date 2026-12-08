"""SFX for "HIS AVATAR WAS LEVEL 99." (SCRIPT-avatar99.md, src/episodes/avatar, FILM read from tl.ts = 570 f = 19.0 s).
SFX ONLY: no voices, no score (the only music is the chiptune game coming out of P2's TV). Deterministic (fixed seeds).
Sound story: frame 0 = the block: a hard SLAP (ball into the face) + the last long note of an arcade GAME OVER jingle (the TV
jingle started at 548, so 569 -> 0 is one continuous phrase: TV-speaker notes, then the final note in full range on the cut).
Tape rewind 30-48. Two digital alarms 48-; P1's stops when he jumps (62), P2 slaps snooze (66). Every POPS entry = an 8-bit
pop (gold = coin blip up, grey = dull blip, red = buzz down). LEVEL_UPS = a square-wave arpeggio chime. Push-up grunts,
dribbles, rim clanks at MISSES, net swishes at COMBO_SWISH and P1_SWISH. P2's room: button mashing + a soft chiptune loop
from the TV (TV-speaker filter), tiny TV level-up blips at TV_LVL (the planted detail), chip crunches. A low hit at the HP
drop (200). Spawn shimmer 330-346, boss horn 336, the court (gym tone, squeaks), P2's leap + slap at F_HIT + jingle 380,
P1's crossover / spin / swish + crowd cheer 462, pixel-wipe blip 466-472, sad trombone ~500, the TV push-in: the avatar's
8-bit leap + block, then the TV GAME OVER jingle 548 that lands on frame 0.
Seam: cues are laid on a circular buffer (anything past the end wraps to the start), beds are exactly N samples, reverbs
are circular FFT convolutions, the envelopes are circular: the loop is sample-exact.
usage: .venv/Scripts/python.exe audio/make_audio_avatar.py -> audio/avatar/sfx_only.wav (48 kHz, 24-bit, stereo)"""
import pathlib
import re

import numpy as np
import soundfile as sf
from scipy import signal as sps

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "avatar"
OUT.mkdir(exist_ok=True)
SR = 48000

# ------------------------------------------------------------------ read the contract (tl.ts)
TL = (HERE.parent / "src" / "episodes" / "avatar" / "tl.ts").read_text(encoding="utf-8")
LEN = int(re.search(r"export const FILM = (\d+);", TL).group(1))
FPS = int(re.search(r"export const FPS = (\d+);", TL).group(1))
ints = lambda name: [int(x) for x in re.search(rf"export const {name} = \[([-\d, ]+)\]", TL).group(1).split(",")]
one = lambda name: int(re.search(rf"export const {name} = (\d+)", TL).group(1))
MISSES, COMBO_SWISH, LEVEL_UPS = ints("MISSES"), ints("COMBO_SWISH"), ints("LEVEL_UPS")
F_HIT, P1_SWISH = one("F_HIT"), one("P1_SWISH")
POPS = [(int(f), w, txt, c) for f, w, txt, c in re.findall(r'\[(\d+), "(\w+)", "([^"]+)", "(gold|grey|red)"\]', TL)]
s_ = TL.index("export const T = {"); e_ = TL.index("};", s_)
T = {k: (int(a), int(b)) for k, a, b in re.findall(r"(\w+): \[(\d+), (\d+)\]", TL[s_:e_])}
GO = [tuple(int(v) for v in p) for p in re.findall(r"\[(\d+), (\d+)\]", re.search(r"GAME_OVER: \[(.*?)\] as", TL).group(1))]
TV_LVL = [int(f) for f, _ in re.findall(r"\[(\d+), (\d+)\]", re.search(r"export const TV_LVL[^=]*= \[(.*?)\];", TL).group(1))]
assert len(POPS) >= 10 and len(COMBO_SWISH) == 10 and GO[0][0] == 0 and GO[-1][1] == LEN

N = int(round(SR * LEN / FPS))
TF = np.arange(N) * FPS / SR
RG = np.random.default_rng(99)


def tt(n): return np.arange(n) / SR
def db(x): return 10 ** (x / 20)
def lp(x, f, o=2): return sps.sosfilt(sps.butter(o, f, "low", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sps.sosfilt(sps.butter(o, f, "high", fs=SR, output="sos"), x)
def bp(x, lo, hi, o=2): return sps.sosfilt(sps.butter(o, [lo, hi], "band", fs=SR, output="sos"), x)
def noise(n): return RG.standard_normal(n)
def phase(f, n): return 2 * np.pi * np.cumsum(np.broadcast_to(np.asarray(f, float), (n,))) / SR
def chirp(f, n): return np.sin(phase(f, n))
def sq(f, n, duty=0.5): p = (phase(f, n) / (2 * np.pi)) % 1; return np.where(p < duty, 1.0, -1.0)
def tri(f, n): p = (phase(f, n) / (2 * np.pi)) % 1; return 4 * np.abs(p - 0.5) - 1
def saw(f, n): p = (phase(f, n) / (2 * np.pi)) % 1; return 2 * p - 1
def imp(n): x = np.zeros(n); x[0] = 1; return x
def res(x, f, r=0.995):
    w = 2 * np.pi * f / SR
    return sps.lfilter([1 - r], [1, -2 * r * np.cos(w), r * r], x)
def mix(*parts):
    n = max(len(x) for x in parts)
    return sum(np.pad(x, (0, n - len(x))) for x in parts)
def delay(x, sec): return np.pad(x, (int(sec * SR), 0))
def env_ad(n, a, d): t = tt(n); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def gate(n, a, r): t = tt(n); dur = n / SR; return np.minimum(1, t / max(a, 1e-4)) * np.clip((dur - t) / max(r, 1e-4), 0, 1)
def tvspk(x): return np.tanh(bp(x, 380, 3800, 2) * 1.6) * 0.8   # a small TV speaker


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


ROOM, GYM, GAME = Bus(), Bus(), Bus()   # bedrooms (small), the gym (big), 8-bit HUD / arcade (dry-ish)


# ------------------------------------------------------------------ synths
def slap(g=1.0):
    """the ball smashed into a face: a sharp crack + a rubbery ball smack + a low body thump"""
    n = int(0.6 * SR); t = tt(n)
    crack = hp(noise(n), 1800) * np.exp(-t / 0.006) * 1.1
    smack = res(imp(n), 310, 0.993) * 40 * np.exp(-t / 0.05) + bp(noise(n), 300, 2400) * np.exp(-t / 0.02) * 0.8
    thump = chirp(48 + 110 * np.exp(-t / 0.015), n) * np.exp(-t / 0.12) * 1.0
    return g * (crack + smack * 0.6 + thump) * np.minimum(1, t / 0.0008)


def note8(f, dur, g=1.0, duty=0.5, rel=0.03, vib=0.0, slide=0.0, bass=0.0):
    n = int(dur * SR); t = tt(n)
    fr = f * (1 + slide * (t / dur)) * (1 + vib * np.sin(2 * np.pi * 6 * t) * np.clip((t - 0.15) / 0.2, 0, 1))
    x = sq(fr, n, duty) * 0.5 + (tri(fr / 2, n) * bass if bass else 0)
    return g * lp(x, 9000) * gate(n, 0.004, rel)


def jingle_head(g=1.0):
    """the first three falling notes of the arcade GAME OVER (G4 F#4 F4), 7 f apart"""
    st = 7 / FPS
    return g * mix(note8(392, st * 0.92, 1, 0.5, 0.02, bass=0.6), delay(note8(370, st * 0.92, 1, 0.5, 0.02, bass=0.6), st),
                   delay(note8(349, st * 0.92, 1, 0.5, 0.02, bass=0.6), 2 * st))
def jingle_tail(g=1.0):
    """the last long note (E4 with vibrato, sagging)"""
    return g * note8(330, 1.0, 1, 0.5, 0.45, vib=0.012, slide=-0.06, bass=0.6)


def rewind(dur, g=1.0):
    """a tape rewinding: a fast squealing whine rising + tape hiss, gone in a snap"""
    n = int(dur * SR); t = tt(n); u = t / dur
    f = 600 + 2600 * u ** 1.4
    flut = 1 + 0.4 * np.sin(phase(18 + 40 * u, n))
    tone = (chirp(f, n) * 0.55 + chirp(f * 1.5, n) * 0.2 + saw(f * 0.25, n) * 0.15) * flut
    hiss = bp(noise(n), 2000, 9000) * 0.6
    e = np.minimum(1, u / 0.15) * np.clip((1 - u) / 0.05, 0, 1)
    return g * (tone * 0.5 + hiss) * e


def alarm(dur, f0, g=1.0):
    """a digital alarm clock: beep-beep (pairs) every 0.33 s"""
    n = int(dur * SR); t = tt(n); y = np.zeros(n)
    for start in np.arange(0, dur, 0.33):
        for off in (0, 0.1):
            i = int((start + off) * SR); m = int(0.065 * SR)
            if i + m > n: continue
            y[i:i + m] += sq(f0, m, 0.5) * gate(m, 0.002, 0.005)
    return g * lp(y, 7000) * 0.5


def pop_gold(g=1.0):
    return g * mix(note8(988, 0.055, 1, 0.25, 0.005), delay(note8(1319, 0.16, 1, 0.25, 0.12), 0.055))
def pop_grey(g=1.0):
    return g * note8(260, 0.12, 1, 0.5, 0.06, slide=-0.3) * 0.8
def pop_red(g=1.0):
    n = int(0.22 * SR)
    return g * (note8(240, 0.22, 1, 0.5, 0.1, slide=-0.55) + lp(noise(n), 1500) * gate(n, 0.002, 0.15) * 0.15)


def levelup(g=1.0):
    """a square-wave arpeggio up two octaves + a sparkling held chord"""
    notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568.0, 2093.0]
    st = 0.04; y = mix(*[delay(note8(f, st * 1.05, 1, 0.25, 0.01), i * st) for i, f in enumerate(notes)])
    n = int(0.7 * SR); t = tt(n)
    trem = 0.6 + 0.4 * np.sin(2 * np.pi * 14 * t)
    chord = (sq(1046.5, n, 0.25) + sq(1318.5, n, 0.25) * 0.8 + sq(1568, n, 0.25) * 0.7) * 0.22 * trem * env_ad(n, 0.005, 0.25)
    return g * mix(y, delay(lp(chord, 8000), len(notes) * st))


def grunt(g=1.0, f0=118.0, dur=0.26):
    """an effort grunt (no words): a buzzy voiced 'hnh' through two formants + breath"""
    n = int(dur * SR); t = tt(n); u = t / dur
    f = f0 * (1 + 0.08 * np.sin(np.pi * u))
    src = saw(f, n) + 0.15 * noise(n)
    v = bp(src, 380, 700) * 1.0 + bp(src, 1100, 1600) * 0.35
    br = bp(noise(n), 900, 4000) * 0.25
    e = np.minimum(1, t / 0.03) * np.clip((dur - t) / 0.1, 0, 1) ** 1.2
    return g * (v + br) * e * 0.7


def breath(g=1.0, dur=0.42, inhale=False):
    n = int(dur * SR); t = tt(n); u = t / dur
    x = bp(noise(n), 700 if inhale else 500, 3800 if inhale else 2600)
    return g * x * np.sin(np.pi * u) ** (1.2 if inhale else 0.8) * 0.3


def bounce(g=1.0, big=1.0):
    """a basketball on a wooden floor: a hollow 'bom' + the floor thump"""
    n = int(0.25 * SR); t = tt(n)
    thump = chirp(70 + 120 * np.exp(-t / 0.008), n) * np.exp(-t / (0.05 * big)) * 0.9
    ping = res(imp(n), RG.uniform(560, 640), 0.994) * 30 * np.exp(-t / 0.04)
    slapn = bp(noise(n), 500, 4000) * np.exp(-t / 0.004) * 0.5
    return g * (thump + ping * 0.35 + slapn)


def clank(g=1.0):
    """the ball hits the rim: a bright metallic ring + the hit"""
    n = int(0.9 * SR); t = tt(n)
    ring = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, a, d in ((523, 1.0, 0.35), (1247, 0.7, 0.22), (2113, 0.45, 0.14), (3307, 0.25, 0.08)))
    hit = bp(noise(n), 1500, 7000) * np.exp(-t / 0.006) * 0.8 + chirp(150 * np.exp(-t / 0.02) + 60, n) * np.exp(-t / 0.03) * 0.5
    return g * (ring * 0.35 + hit) * np.minimum(1, t / 0.0005)


def swish(g=1.0):
    """the ball through the net: a soft airy 'shhk'"""
    n = int(0.32 * SR); t = tt(n); u = t / 0.32
    x = bp(noise(n), 2200, 8000) * 0.8 + bp(noise(n), 800, 2200) * 0.3
    return g * x * (np.minimum(1, u / 0.12) * np.clip((1 - u) / 0.7, 0, 1) ** 1.5)


def click8(g=1.0):
    n = int(0.03 * SR); t = tt(n)
    return g * (bp(noise(n), 2000, 7000) * np.exp(-t / 0.0015) + res(imp(n), RG.uniform(1800, 2600), 0.98) * 12 * np.exp(-t / 0.005) * 0.3)


def mash(dur, g=1.0, seed=5):
    """button mashing: fast irregular plastic clicks + a thumbstick rattle"""
    r = np.random.default_rng(seed)
    n = int(dur * SR); y = np.zeros(n); pos = 0.0
    while pos < dur - 0.05:
        i = int(pos * SR); c = click8(r.uniform(0.5, 1.0)); y[i:i + len(c)] += c[:n - i]
        pos += r.uniform(0.045, 0.12)
    return g * y


def chiptune(dur, g=1.0):
    """the game on P2's TV: a 150 BPM A-minor chiptune (square lead arpeggios + triangle bass), loops seamlessly"""
    bpm = 150; st = 60 / bpm / 2           # 8th notes
    lead_seq = [69, 72, 76, 72, 69, 72, 76, 79, 67, 71, 74, 71, 67, 71, 74, 77, 65, 69, 72, 69, 65, 69, 72, 76, 64, 68, 71, 68, 64, 68, 71, 76]
    bass_seq = [45, 45, 43, 43, 41, 41, 40, 40]
    n = int(dur * SR); y = np.zeros(n); k = 0; pos = 0.0
    mf = lambda m: 440 * 2 ** ((m - 69) / 12)
    while pos < dur:
        i = int(pos * SR); m = int(st * SR)
        if i >= n: break
        ld = sq(mf(lead_seq[k % 32] + 12), m, 0.25) * gate(m, 0.003, 0.04) * 0.35
        bs = tri(mf(bass_seq[(k // 4) % 8]), m) * gate(m, 0.003, 0.02) * 0.5
        hat = (hp(RG.standard_normal(m), 7000) * env_ad(m, 0.0005, 0.01) * 0.25) if k % 2 == 1 else 0
        seg = ld + bs + hat
        y[i:i + m] += seg[:n - i]
        pos += st; k += 1
    return g * y


def crunch(g=1.0, dur=0.28):
    """a mouthful of chips: a dense burst of tiny cracks"""
    n = int(dur * SR); y = np.zeros(n)
    for _ in range(70):
        i = int(RG.random() ** 1.4 * (dur - 0.01) * SR); m = int(RG.uniform(0.001, 0.005) * SR)
        y[i:i + m] += bp(noise(m), 1500, 9000) * RG.uniform(0.2, 1.0) * np.exp(-tt(m) / 0.0015)
    return g * y * (1 - tt(n) / dur) ** 0.5


def low_hit(g=1.0):
    """the HP drop: a deep dull hit + a short sub swell"""
    n = int(1.1 * SR); t = tt(n)
    x = chirp(38 + 60 * np.exp(-t / 0.03), n) * np.exp(-t / 0.35) * np.minimum(1, t / 0.003)
    k = lp(noise(n), 400) * np.exp(-t / 0.04) * 0.6
    return g * (x + k)


def horn(g=1.0, dur=1.9):
    """the BOSS horn: a low brass chord (D2 A2 D3) with the filter opening"""
    n = int(dur * SR); t = tt(n); u = t / dur
    x = sum(a * saw(f * (1 + 0.003 * np.sin(2 * np.pi * 5 * t + i)), n) for i, (f, a) in enumerate(((73.42, 1.0), (110.0, 0.7), (146.83, 0.5), (74.0, 0.6))))
    cut = 250 + 1600 * np.clip(u / 0.25, 0, 1) * (1 - 0.4 * u)
    # time-varying low-pass: process in blocks
    y = np.zeros(n); B = 1024; zi = None
    for i in range(0, n, B):
        sos = sps.butter(2, float(cut[i]), "low", fs=SR, output="sos")
        if zi is None: zi = np.zeros((sos.shape[0], 2))
        y[i:i + B], zi = sps.sosfilt(sos, x[i:i + B], zi=zi)
    e = np.minimum(1, t / 0.12) * np.clip((dur - t) / 0.7, 0, 1)
    return g * y * e * 0.4


def shimmer(g=1.0, dur=0.55):
    """the SPAWN: a rising sparkle (sine grains climbing) + a rising airy sweep"""
    n = int(dur * SR); y = np.zeros(n)
    for j in range(40):
        u = j / 40; i = int(u * (dur - 0.08) * SR); m = int(0.07 * SR)
        f = 900 * 2 ** (u * 2.6) * RG.uniform(0.97, 1.03)
        y[i:i + m] += np.sin(2 * np.pi * f * tt(m)) * env_ad(m, 0.002, 0.02) * 0.4
    sweep = bp(noise(n), 2000, 9000) * np.sin(np.pi * tt(n) / dur) * 0.2
    return g * (y + sweep + chirp(400 * 2 ** (tt(n) / dur * 3), n) * 0.08 * np.sin(np.pi * tt(n) / dur))


def squeak(g=1.0):
    """a sneaker on the gym floor"""
    n = int(0.09 * SR); t = tt(n); u = t / 0.09
    f = RG.uniform(1700, 2300) * (1 + 0.25 * np.sin(np.pi * u))
    return g * (chirp(f, n) + 0.4 * chirp(2 * f, n)) * np.sin(np.pi * u) ** 0.7 * 0.35


def whoosh(g=1.0, dur=0.3, lo=400, hi=2500):
    n = int(dur * SR)
    return g * bp(noise(n), lo, hi) * np.sin(np.pi * tt(n) / dur) ** 1.5 * 0.6


def thud(g=1.0):
    """a body hitting the floor"""
    n = int(0.5 * SR); t = tt(n)
    return g * (chirp(55 + 70 * np.exp(-t / 0.012), n) * np.exp(-t / 0.09) + lp(noise(n), 700) * np.exp(-t / 0.025) * 0.5)


def crowd(dur, g=1.0, seed=11):
    """a gym crowd cheering: many voices (noise through moving vowel bands) + a few whistles, swelling then fading"""
    r = np.random.default_rng(seed)
    n = int(dur * SR); t = tt(n); y = np.zeros(n)
    for _ in range(14):
        f1 = r.uniform(450, 900); f2 = r.uniform(1100, 2400)
        am = 0.6 + 0.4 * np.sin(2 * np.pi * r.uniform(2, 6) * t + r.uniform(0, 6))
        y += (bp(r.standard_normal(n), f1 * 0.8, f1 * 1.2) + 0.5 * bp(r.standard_normal(n), f2 * 0.85, f2 * 1.15)) * am
    for _ in range(3):
        i = int(r.uniform(0.15, 0.8) * SR); m = int(r.uniform(0.3, 0.6) * SR); tw = tt(m)
        y[i:i + m] += np.sin(2 * np.pi * np.cumsum(r.uniform(2200, 2900) * (1 + 0.1 * np.sin(np.pi * tw / tw[-1]))) / SR) * np.sin(np.pi * tw / tw[-1]) * 1.2
    e = np.minimum(1, t / 0.18) ** 1.5 * np.clip((dur - t) / (dur * 0.6), 0, 1)
    return g * y * e * 0.12


def trombone(g=1.0, dur=1.4):
    """a sad trombone: one 'wah' (Bb3 sagging to A3), a wah-mute filter opening/closing, wobble at the end"""
    n = int(dur * SR); t = tt(n); u = t / dur
    f = 233.08 * (1 - 0.055 * np.clip((u - 0.25) / 0.5, 0, 1)) * (1 + 0.025 * np.sin(2 * np.pi * 5.5 * t) * np.clip((u - 0.55) / 0.2, 0, 1))
    x = saw(f, n)
    wah = 0.5 - 0.5 * np.cos(2 * np.pi * np.clip(u * 1.1, 0, 1))
    y = np.zeros(n); B = 512; zi = None
    for i in range(0, n, B):
        fc = 450 + 1500 * float(wah[i])
        sos = sps.butter(2, [fc * 0.6, fc * 1.4], "band", fs=SR, output="sos")
        if zi is None: zi = np.zeros((sos.shape[0], 2))
        y[i:i + B], zi = sps.sosfilt(sos, x[i:i + B], zi=zi)
    e = np.minimum(1, t / 0.05) * np.clip((dur - t) / 0.35, 0, 1)
    return g * (y * 1.4 + lp(x, 300) * 0.4) * e * 0.6


def pixel_wipe(g=1.0, dur=0.2):
    """an 8-bit zip down in quantized steps"""
    n = int(dur * SR); u = tt(n) / dur
    f = 2000 * 2 ** (-np.floor(u * 12) / 3.5)
    return g * lp(sq(f, n, 0.25), 8000) * gate(n, 0.002, 0.03) * 0.4


def jump8(g=1.0):
    n = int(0.16 * SR); u = tt(n) / 0.16
    return g * sq(300 * 2 ** (u * 1.5), n, 0.5) * gate(n, 0.002, 0.03) * 0.4
def hit8(g=1.0):
    n = int(0.2 * SR); t = tt(n)
    return g * (lp(noise(n), 3000) * np.exp(-t / 0.04) + sq(110 * np.exp(-t / 0.08) + 50, n) * np.exp(-t / 0.06) * 0.6)


def creak(g=1.0, dur=0.35):
    """a bed spring / frame creak"""
    n = int(dur * SR); t = tt(n)
    f = 180 + 120 * np.sin(np.pi * t / dur)
    pulses = (np.sin(phase(f, n)) > 0.97).astype(float)
    return g * res(pulses, 900, 0.99) * 3 * np.sin(np.pi * t / dur) * 0.5


def plastic_slap(g=1.0):
    n = int(0.15 * SR); t = tt(n)
    return g * (bp(noise(n), 800, 5000) * np.exp(-t / 0.008) + res(imp(n), 700, 0.985) * 20 * np.exp(-t / 0.02) * 0.5
                + chirp(90, n) * np.exp(-t / 0.03) * 0.4)


# ------------------------------------------------------------------ circular beds
FR = np.fft.rfftfreq(N, 1 / SR)
def cband(lo, hi, order=2, seed=0):
    X = np.fft.rfft(np.random.default_rng(seed).standard_normal(N)); H = np.ones_like(FR)
    if lo: H /= np.sqrt(1 + (lo / np.maximum(FR, 1e-3)) ** (2 * order))
    if hi: H /= np.sqrt(1 + (FR / hi) ** (2 * order))
    x = np.fft.irfft(X * H, N)
    return x / np.sqrt(np.mean(x ** 2))
def csmooth(x, frames=1.0):
    return np.fft.irfft(np.fft.rfft(x) * np.exp(-0.5 * (2 * np.pi * FR * frames / FPS) ** 2), N)
def curve(keys, sm=0.6):
    k = list(keys)
    if k[0][0] > 0: k = [(0, k[0][1])] + k
    if k[-1][0] < LEN: k = k + [(LEN, k[-1][1])]
    return csmooth(np.interp(TF, [a for a, _ in k], [v for _, v in k]), sm)


roomtone = np.stack([cband(60, 900, 2, 1), cband(60, 900, 2, 2)], 1) * 0.006
gymtone = np.stack([cband(40, 500, 2, 3) * 0.8 + cband(800, 4000, 2, 4) * 0.15, cband(40, 500, 2, 5) * 0.8 + cband(800, 4000, 2, 6) * 0.15], 1) * 0.02

# ================================================================== cues
C0, C1 = T["SPAWN"][0], T["P1_WIN"][1]          # court 331..468 (+ the frozen 0..30)
# --- frame 0 / the loop: the slap + the jingle's last note in full range (the TV head started at 548)
GAME.put(slap(1.0), 0, 0.0, 0.95, 0.25)
GAME.put(jingle_tail(1.0), LEN, 0.0, 0.42, 0.25)              # LEN wraps to frame 0
TVJ = 548
GAME.put(tvspk(jingle_head(1.0)), TVJ, 0.15, 0.55, 0.1)

# --- the rewind 30-48
r0, r1 = T["REWIND"]
GAME.put(rewind((r1 - r0) / FPS, 1.0), r0, 0.0, 0.5, 0.15)

# --- alarms: P1's (left) stops at his jump (62), P2's (right) at the snooze slap (66)
a0 = T["ALARM"][0]
GAME_ALARM_P1 = alarm((62 - a0) / FPS, 2250, 1.0); GAME_ALARM_P2 = alarm((66 - a0) / FPS, 1850, 1.0)
ROOM.put(GAME_ALARM_P1, a0, -0.35, 0.42, 0.15)
ROOM.put(GAME_ALARM_P2, a0 + 0.5, 0.35, 0.38, 0.15)
ROOM.put(creak(1.0), 59, -0.3, 0.4, 0.2); ROOM.put(thud(0.6), 62, -0.3, 0.45, 0.2)     # P1 out of bed
ROOM.put(plastic_slap(1.0), 66, 0.35, 0.55, 0.15)                                         # P2 slaps snooze

# --- pops (8-bit), panned by who
PAN = {"p1": -0.25, "p2": 0.25, "court1": -0.1, "court2": 0.1}
for f, who, txt, c in POPS:
    syn = pop_gold if c == "gold" else pop_grey if c == "grey" else pop_red
    GAME.put(syn(1.0), f, PAN.get(who, 0), 0.34 if c != "grey" else 0.3, 0.08)
# --- level ups
for f in LEVEL_UPS:
    GAME.put(levelup(1.0), f, -0.1, 0.32, 0.18)

# --- push-ups: a grunt on each rep with XP, breaths between
pu0, pu1 = T["PUSHUPS"]
for f in range(pu0 + 4, pu1, 6):
    rep = any(abs(f - p) <= 1 for p, w, _, _ in POPS if w == "p1")
    if rep: ROOM.put(grunt(1.0, RG.uniform(112, 126)), f - 3, -0.3, 0.55, 0.15)
    else: ROOM.put(breath(1.0, 0.3, (f // 6) % 2 == 0), f - 1, -0.3, 0.4, 0.1)

# --- shots at the door hoop: misses clank + the ball drops and bounces; P2 crunches chips
sh0, sh1 = T["SHOTS"]
ROOM.put(bounce(0.7), sh0 + 2, -0.2, 0.4, 0.15)
for m in MISSES:
    ROOM.put(whoosh(0.5, 0.18, 600, 2500), m - 5, -0.2, 0.3, 0.1)
    ROOM.put(clank(1.0), m, -0.15, 0.5, 0.25)
    ROOM.put(bounce(0.8), m + 9, -0.25, 0.45, 0.15); ROOM.put(bounce(0.5), m + 15, -0.25, 0.35, 0.15)
for f in (150, 163, 177):
    ROOM.put(crunch(1.0), f, 0.3, 0.5, 0.1)

# --- the coach: the HP drop (low hit 200), P1 sits (212) and stands (226)
ROOM.put(low_hit(1.0), 200, 0.0, 0.75, 0.2)
ROOM.put(thud(0.7), 214, -0.25, 0.4, 0.2)
ROOM.put(breath(1.0, 0.5, True), 224, -0.25, 0.45, 0.15)

# --- tired: heavy dribbles in place, heavy breathing
ti0, ti1 = T["TIRED"]
for i, f in enumerate(range(ti0 + 3, ti1 - 2, 11)):
    ROOM.put(bounce(RG.uniform(0.6, 0.8), 1.2), f, -0.25, 0.45, 0.15)
for f in range(ti0 + 6, ti1, 16):
    ROOM.put(breath(1.0, 0.45, (f // 16) % 2 == 0), f, -0.25, 0.4, 0.1)

# --- the combo: a shot whoosh before each swish, the swish, the ball's floor bounce
for i, f in enumerate(COMBO_SWISH):
    ROOM.put(swish(1.0), f, -0.15, 0.45 + 0.02 * i, 0.15)
    ROOM.put(bounce(0.45), f + 4, -0.2, 0.25, 0.1)

# --- P2's room: button mashing + the chiptune loop from the TV + tiny TV level-up blips (the planted detail)
for (m0, m1), sd in (((90, 138), 1), ((186, 240), 2), ((288, 330), 3), ((470, 540), 4)):
    ROOM.put(mash((m1 - m0) / FPS, 1.0, sd), m0, 0.35, 0.22, 0.05)
for f in TV_LVL:
    if (48 <= f < C0) or (T["ROOM_END"][0] <= f < TVJ):
        ROOM.put(tvspk(pop_gold(1.0)), f, 0.45, 0.12, 0.05)
musicA = tvspk(chiptune((C0 - 48) / FPS + 0.1, 1.0))
musicB = tvspk(chiptune((TVJ - T["ROOM_END"][0]) / FPS + 0.1, 1.0))
TVMUS = np.zeros((N, 2))
for mus, f0_ in ((musicA, 48), (musicB, T["ROOM_END"][0])):
    i0 = int(round(f0_ / FPS * SR)); m = min(len(mus), N - i0)
    TVMUS[i0:i0 + m, 0] += mus[:m] * 0.8; TVMUS[i0:i0 + m, 1] += mus[:m]
# the TV push-in: the avatar's 8-bit leap + block on the TV
GAME.put(tvspk(jump8(1.0)), 534, 0.1, 0.4, 0.05)
GAME.put(tvspk(hit8(1.0)), 540, 0.1, 0.55, 0.05)

# --- day 0: spawn shimmer, boss horn, boss footsteps
GAME.put(shimmer(1.0, (346 - C0) / FPS), C0, 0.0, 0.5, 0.3)
GYM.put(horn(1.0), 336, 0.0, 0.85, 0.35)
for f in (344, 352):
    GYM.put(thud(0.7), f, 0.25, 0.45, 0.3)

# --- P2 fails: dribbles in, squeak, leap, SLAP at F_HIT, jingle 380, falls
pf0 = T["P2_FAIL"][0]
for f in range(pf0, 368, 5):
    GYM.put(bounce(0.7), f, 0.05, 0.45, 0.3)
GYM.put(squeak(1.0), 368, 0.05, 0.5, 0.3)
GYM.put(whoosh(0.7, 0.25), 371, 0.1, 0.4, 0.3)
GYM.put(slap(1.0), F_HIT, 0.1, 0.95, 0.35)
GO_MID = [a for a, b in GO if 0 < a and b < LEN][0]
GAME.put(jingle_head(1.0), GO_MID, 0.0, 0.5, 0.2)
GAME.put(jingle_tail(1.0), GO_MID + 21, 0.0, 0.42, 0.2)
GYM.put(thud(1.0), 392, 0.1, 0.6, 0.3); GYM.put(bounce(0.6), 396, 0.25, 0.4, 0.3); GYM.put(bounce(0.4), 405, 0.3, 0.3, 0.3)

# --- P1 wins: dribbles, boss lunge, crossover squeaks, spin, shot, swish, crowd
for f in range(402, 425, 6):
    GYM.put(bounce(0.75), f, -0.05, 0.45, 0.3)
GYM.put(whoosh(1.0, 0.35, 250, 1600), 418, 0.2, 0.5, 0.3); GYM.put(squeak(1.0), 420, 0.2, 0.45, 0.3)
for f in (425, 431, 437):
    GYM.put(bounce(0.8), f, -0.05 + 0.1 * ((f // 6) % 2), 0.5, 0.3)
    GYM.put(squeak(0.8), f + 2, -0.1, 0.4, 0.3)
GYM.put(whoosh(0.9, 0.33, 500, 3000), 440, 0.0, 0.5, 0.3); GYM.put(squeak(1.0), 446, 0.0, 0.5, 0.3)
GYM.put(whoosh(0.6, 0.3, 700, 3000), 452, 0.1, 0.35, 0.3)
GYM.put(swish(1.3), P1_SWISH, 0.15, 0.7, 0.4)
GYM.put(crowd(2.2, 1.0), P1_SWISH, 0.0, 1.0, 0.4)
GYM.put(bounce(0.5), P1_SWISH + 6, 0.15, 0.3, 0.3)

# --- the pixel wipe to P2's room, the sad trombone
GAME.put(pixel_wipe(1.0, (490 - 484) / FPS), 484, 0.0, 0.45, 0.1)
ROOM.put(trombone(1.0), 500, 0.15, 0.4, 0.25)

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


sigR = ROOM.fold(ROOM.dry) + reverb(ROOM.fold(ROOM.wet), make_ir(0.5, 5000, 0.008, 1)) * 1.0
sigG = GYM.fold(GYM.dry) + reverb(GYM.fold(GYM.wet), make_ir(1.8, 4000, 0.03, 2)) * 1.3
sigA = GAME.fold(GAME.dry) + reverb(GAME.fold(GAME.wet), make_ir(0.9, 6000, 0.02, 3)) * 0.9

# stage envelopes: rooms 31..330 + P2's room 468..; the gym 0..30 + 331..468
envRoom = curve([(0, 0), (30, 0), (31, 1), (C0, 1), (C0 + 1, 0), (C1 - 1, 0), (C1, 1), (LEN - 1, 1), (LEN, 0)], 0.3)
envGym = curve([(0, 1), (30, 1), (31, 0), (C0, 0), (C0 + 2, 1), (C1 - 1, 1), (C1 + 1, 0), (LEN - 1, 0), (LEN, 1)], 0.3)
# the TV music: low under the rooms, quieter while he sleeps, swelling as the camera pushes into the TV, cut at the TV GAME OVER
envMus = curve([(48, 0), (52, 0.45), (T["TIRED"][0], 0.45), (T["TIRED"][0] + 6, 0.3), (T["TIRED"][1], 0.3), (T["TIRED"][1] + 6, 0.45),
                (C0, 0.45), (C0 + 1, 0), (C1, 0), (C1 + 2, 0.5), (T["TV_END"][0] - 30, 0.55), (TVJ - 1, 1.0), (TVJ, 0), (LEN, 0)], 0.25)

sfx = sigR * envRoom[:, None] + sigG + sigA + TVMUS * envMus[:, None] * 0.11 \
    + roomtone * envRoom[:, None] + gymtone * envGym[:, None]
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
print(f"pops {len(POPS)}  level-ups {LEVEL_UPS}  misses {MISSES}  combo {len(COMBO_SWISH)}  swish {P1_SWISH}  hit {F_HIT}  game-over {GO}  tv-lvl {TV_LVL}")
for k, (a, b) in dict(freeze=(0, 30), rewind=(30, 48), alarm=(48, 90), pushups=(90, 138), shots=(138, 186), coach=(186, 240),
                      tired=(240, 288), combo=(288, 330), spawn=(330, 360), p2fail=(360, 402), p1win=(402, 486),
                      room_end=(486, 528), tv_end=(528, LEN), seam=(LEN - 10, LEN)).items():
    print(f"  {k:9s} {a:4d}-{b:4d}  RMS {w_(a, b):6.1f}  peak {pkw(a, b):6.1f}")
print(f"seam: last {out[-1]}, first {out[0]}, step {np.max(np.abs(out[0] - out[-1])):.5f} vs median |diff| {np.median(np.abs(np.diff(out[:, 0]))):.5f}")
