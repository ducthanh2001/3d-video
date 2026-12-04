"""SFX for "You're not behind. You're on your own clock." (src/episodes/garage, FILM read from tl.ts = 1350 frames = 45.0 s).
SFX ONLY, no music: the user lays the music; its drop lands on the engine ROAR (B.ROAR = 1168). No voices (bubbles only: a soft paper
pop when each bubble appears). FILM-1 loops to 0: every cue is laid on a CIRCULAR buffer (anything past the end wraps to the start) and
the reverbs are circular (FFT) convolutions, so the seam is sample-exact; the street pull-away fades out and the reunion murmur fades
back in over the seam.
FILM, SCENES, B beats and LINES are READ from tl.ts at run time; the in-scene cue frames below (CUE) are this script's own picks for the
wordless middle rooms (the picture agents can match them, or the integrator can move them here).
usage: .venv/Scripts/python.exe audio/make_audio_garage.py -> audio/garage/sfx_only.wav"""
import pathlib
import re

import numpy as np
import soundfile as sf
from scipy import signal as sps

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # base helpers: SR, FPS, tt, env, lp, hp, bp, noise, db ...
OUT = HERE / "garage"
OUT.mkdir(exist_ok=True)

# ------------------------------------------------------------------ read the contract (tl.ts)
TL = (HERE.parent / "src" / "episodes" / "garage" / "tl.ts").read_text(encoding="utf-8")
LEN = int(re.search(r"export const FILM = (\d+);", TL).group(1))
SC = {k: (int(a), int(b)) for k, a, b in re.findall(r'\{ id: "(\w+)", start: (\d+), end: (\d+)', TL)}
_b = TL[TL.index("export const B = {"):TL.index("};", TL.index("export const B = {"))]
B = {k: (int(a), int(b)) for k, a, b in re.findall(r"(\w+): \[(\d+), (\d+)\]", _b)}
ROAR = int(re.search(r"ROAR: (\d+)", _b).group(1))
LINES = [(w, int(a), int(b), txt) for w, a, b, txt in re.findall(r'\{ who: "(\w+)", from: (\d+), to: (\d+), text: "(.*?)"', TL)]
CUTS = sorted(a for a, _ in SC.values() if a > 0)
N = int(round(SR * LEN / FPS))
RG = np.random.default_rng(1350)

# ------------------------------------------------------------------ in-scene cue frames (the wordless rooms: one or two hero sounds each)
CUE = dict(
    tom_steps=(0, 45, 8),            # Tom strides over (x -80 -> 560)
    keys_out=128,                    # key pulled from the pocket, dangled 130-215
    key_pocket=214,
    tom_leave_steps=(218, 268, 9),
    fist_squeeze=276, knuckles=287,
    bills=(310, 316, 322, 328, 334),  # five bills flicked into the junk man's hand
    dog=(322, 334),
    roof_pat=(356, 363),
    hw_steps=(393, 417, 8), tape_rip=420, creeper_hw=(440, 460),
    ratchet=((483, 7), (490, 7)), crank=500, catch=507, backfire=515, dies=519,
    chalk=(530, 545),
    clock_tick=15, startle=610, tool_drop=613, creeper_night=(624, 648),
    paper=684, pin=690, yes=705,
    open_steps=(756, 786, 9), sign_flip=790, dust_clap=(806, 810),
    shop_bell=848, spray=((864, 884), (892, 914)), horn=902,
    air_brake=975, tom_door=(977, 989), tom_pace=(991, 1040, 6),
    tools=(944, 1012, 1093, 1124, 1232, 1258), back_ratchets=(1002, 1072, 1244),
    office_door=1059, stairs=(1063, 1108, 5), floor_steps=(1114, 1138, 8),
    latch=1141, hood_up=1149, socket=1151, torque=(1152, 1160), bolt=1161, starter=1163,
    bed_out=1153,                    # 0.5 s before the ROAR every bed is gone: the room holds its breath
    hood_slam=B["hoodClose"][1] - 2, toss=B["keyToss"][0] + 1, catch_key=B["keyToss"][1],
    classic_door=1300, classic_start=1301, pull=B["driveOff"],
)

# ------------------------------------------------------------------ circular placement, reverb buses
big = np.zeros((2 * N, 2))
RT = {"room": (0.9, 3500, 0.012), "shop": (0.55, 4500, 0.006), "empty": (1.7, 6000, 0.03), "hall": (2.4, 3800, 0.035), "out": (0.35, 2500, 0.02)}
bus = {k: np.zeros((2 * N, 2)) for k in RT}


def stereo(sig, pan=0.0):
    if sig.ndim == 2: return sig
    pan = np.asarray(pan, dtype=float)
    if pan.ndim: pan = np.pad(pan, (0, max(0, len(sig) - len(pan))), mode="edge")[:len(sig)]
    l = np.where(pan > 0, np.sqrt(np.clip(1 - pan, 0, 1)), 1.0); r = np.where(pan < 0, np.sqrt(np.clip(1 + pan, 0, 1)), 1.0)
    return np.stack([sig * l, sig * r], 1)
def P(sig, f, pan=0.0, g=1.0, rev=None, wet=0.3):
    """lay sig at frame f (may be negative / past the end: it wraps); rev = reverb bus name, wet = send level"""
    s = stereo(sig, pan)[:N] * g
    i = int(round(f / FPS * SR)) % N
    big[i:i + len(s)] += s
    if rev: bus[rev][i:i + len(s)] += wet * s
def mix(*parts):
    n = max(len(x) for x in parts)
    return sum(np.pad(x, ((0, n - len(x)),) + ((0, 0),) * (x.ndim - 1)) for x in parts)
def delay(x, sec): return np.pad(x, ((int(sec * SR), 0),) + ((0, 0),) * (x.ndim - 1))
def fade(x, a=0.01, b=0.05):
    n = len(x); t = tt(n); d = n / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.clip((d - t) / max(b, 1e-4), 0, 1)
    return x * (e[:, None] if x.ndim == 2 else e)
def srand(n, rate, rs=RG):
    """smooth random curve (~N(0,1)) changing `rate` times per second"""
    k = int(n / SR * rate) + 4; v = rs.standard_normal(k)
    x = np.interp(tt(n) * rate, np.arange(k), v)
    return lp(np.concatenate([x[::-1], x]), max(rate, 0.5), 2)[n:]
def seg(fa, fb, fi=6, fo=6):
    """(start frame, n samples, envelope) of a bed running fa..fb with fi/fo frame fades outside it"""
    a = fa - fi; n = int((fb + fo - a) / FPS * SR); t = tt(n) * FPS + a
    e = np.clip((t - a) / max(fi, 1e-3), 0, 1) * np.clip((fb + fo - t) / max(fo, 1e-3), 0, 1)
    return a, n, e
xpan = lambda x, k=0.7: float(np.clip((x - 540) / 540 * k, -0.9, 0.9))  # world x of a room (camera ~centred) -> pan

# ------------------------------------------------------------------ synths
def whip(g=1.0, dur=0.3):
    """a whip-pan: bright air tearing past, sweeping right -> left, peak in the middle"""
    n = int(dur * SR); t = tt(n); u = t / dur
    e = np.sin(np.pi * u) ** 2.5
    x = (1 - u) * bp(noise(n), 700, 3000) + u * bp(noise(n), 2500, 11000) * 1.3 + 0.5 * bp(noise(n), 4000, 9000) * np.exp(-((u - 0.5) / 0.12) ** 2)
    return stereo(g * 0.9 * x * e, 0.75 - 1.5 * u)
def step_shoe(g=1.0):
    """leather heel on a hard floor: click, small body, toe"""
    n = int(0.14 * SR); t = tt(n)
    heel = bp(noise(n), 1500, 7000) * np.exp(-t / 0.003) * 1.4 + np.sin(2 * np.pi * np.cumsum(190 - 90 * t / 0.14) / SR) * np.exp(-t / 0.018) * 0.7
    m = int(0.05 * SR); toe = bp(noise(m), 700, 3500) * np.exp(-tt(m) / 0.007) * 0.45
    return g * mix(heel, delay(toe, 0.06))
def step_soft(g=1.0):
    """work boot on concrete: duller thump + grit scuff"""
    n = int(0.16 * SR); t = tt(n)
    thump = np.sin(2 * np.pi * np.cumsum(110 - 40 * t / 0.16) / SR) * np.exp(-t / 0.03) * 0.9
    scuff = bp(noise(n), 400, 2500) * np.exp(-t / 0.02) * 0.6 + bp(noise(n), 2500, 7000) * np.exp(-t / 0.006) * 0.3
    return g * (thump + scuff)
def step_metal(g=1.0):
    """a boot on a steel stair tread: thud + the plate ringing + grating rattle"""
    n = int(0.35 * SR); t = tt(n)
    ring = sum(a * np.sin(2 * np.pi * f * RG.uniform(0.97, 1.03) * t) * np.exp(-t / d) for f, a, d in ((212, 0.6, 0.12), (497, 0.5, 0.08), (861, 0.35, 0.05), (1340, 0.25, 0.035), (2210, 0.15, 0.02)))
    thump = np.sin(2 * np.pi * np.cumsum(95 + 60 * np.exp(-t / 0.01)) / SR) * np.exp(-t / 0.04)
    rattle = bp(noise(n) * (RG.random(n) < 0.004), 1500, 6000) * np.exp(-t / 0.06) * 2
    return g * (0.8 * thump + ring + rattle + 0.4 * bp(noise(n), 800, 4000) * np.exp(-t / 0.004))
def clink(g=1.0):
    """two glasses touching"""
    n = int(0.6 * SR); t = tt(n); f0 = RG.uniform(1700, 2600)
    one = lambda f: sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / d) for m, a, d in ((1, 1, 0.35), (2.32, 0.5, 0.18), (4.25, 0.3, 0.08), (6.63, 0.15, 0.04)))
    tick = hp(noise(n), 4000) * np.exp(-t / 0.0008)
    return g * 0.25 * mix(one(f0) + tick, delay(0.6 * one(f0 * RG.uniform(1.08, 1.2)), 0.012))
def tings(dur, g=1.0, dens=90.0, rate_curve=None, lo=2600, hi=7800):
    """a ring of keys: many tiny metal tings (rate_curve scales density over time)"""
    n = int(dur * SR); y = np.zeros(n); t = tt(n)
    rc = np.ones(n) if rate_curve is None else rate_curve
    i = 0
    while True:
        i += int(SR * RG.exponential(1 / dens))
        if i >= n: break
        if RG.random() > rc[i]: continue
        m = int(RG.uniform(0.03, 0.12) * SR); f = RG.uniform(lo, hi); tm = tt(m)
        s = (np.sin(2 * np.pi * f * tm) + 0.5 * np.sin(2 * np.pi * f * 1.47 * tm)) * np.exp(-tm / RG.uniform(0.008, 0.03)) + 0.4 * hp(noise(m), 5000) * np.exp(-tm / 0.0012)
        y[i:i + m] += (s * RG.uniform(0.2, 1))[:n - i]
    return g * 0.3 * y
def jingle(dur, g=1.0, swing=2.4):
    """dangled keys: tings swinging at `swing` Hz"""
    n = int(dur * SR); t = tt(n)
    rc = 0.25 + 0.75 * np.abs(np.sin(np.pi * swing * t)) ** 3
    return fade(tings(dur, g, 140, rc), 0.02, 0.15)
def laugh_crowd(dur, g=1.0, nv=5):
    """a table laughing: voiced 'ha' pulses (no words) through an 'a' vowel, several people, decaying"""
    n = int(dur * SR); t = tt(n); y = np.zeros(n)
    for v in range(nv):
        f0 = RG.choice([RG.uniform(110, 150), RG.uniform(190, 260)]); rate = RG.uniform(4.6, 6.2)
        st = RG.uniform(0, 0.35); ln = RG.uniform(0.55, 0.9) * dur
        f = f0 * (1 + 0.12 * np.exp(-((t - st) % (1 / rate)) * 8)) * (1 - 0.15 * t / dur)
        saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
        ph = ((t - st) * rate) % 1
        puls = np.where(ph < 0.55, np.sin(np.pi * ph / 0.55), 0) ** 1.5
        on = ((t > st) & (t < st + ln)) * np.clip((st + ln - t) / 0.4, 0, 1) * (0.6 + 0.4 * np.exp(-(t - st) * 1.2))
        voiced = bp(saw, 550, 1250) + 0.6 * bp(saw, 1100, 2600) + 0.35 * bp(noise(n), 900, 4000)  # 'a' formants + breath
        y += voiced * puls * on * RG.uniform(0.6, 1.0)
    return g * 0.35 * lp(y, 4500)
def babble(dur, g=1.0, nv=14):
    """party murmur: many unintelligible voices (no words), low and muffled by the hall"""
    n = int(dur * SR); y = np.zeros(n)
    for v in range(nv):
        f0 = RG.uniform(95, 240); f = f0 * (1 + 0.07 * srand(n, 3))
        saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
        syl = np.clip(srand(n, 9) + 0.2, 0, None) ** 1.3
        phrase = np.clip(srand(n, 0.5) * 2 + 0.6, 0, 1)
        lo = RG.uniform(280, 520); hi = RG.uniform(1500, 2600)
        y += bp(0.7 * lp(saw, 1400) + 0.3 * noise(n) * 0.3, lo, hi) * syl * phrase * RG.uniform(0.4, 1.0)
    return g * 0.12 * lp(y, 2400)
def party_music(f_start, n, g=1.0):
    """a pop loop on a speaker down the hall: 128 BPM (exactly 96 beats per film, so it loops), heard through the room = low end only"""
    y = np.zeros(n); T0 = f_start / FPS; spb = 60 / 128
    bassn = [55.0, 43.65, 65.41, 49.0]  # A1 F1 C2 G1, one per bar
    k0 = int(np.floor(T0 / spb)) - 1
    for k in range(k0, k0 + int(n / SR / spb) + 3):
        i = int(round((k * spb - T0) * SR))
        m = int(0.25 * SR); tm = tt(m)
        kick = np.sin(2 * np.pi * np.cumsum(48 + 90 * np.exp(-tm / 0.03)) / SR) * np.exp(-tm / 0.12)
        m2 = int(0.22 * SR); tm2 = tt(m2); fb = bassn[(k // 4) % 4]
        bass = np.sign(np.sin(2 * np.pi * fb * 2 * tm2)) * np.exp(-tm2 / 0.15) * 0.35
        snare = bp(noise(m2), 800, 3000) * np.exp(-tm2 / 0.05) * 0.25 * (k % 2 == 1)
        for s, j in ((kick, i), (bass, i + int(spb / 2 * SR)), (snare, i)):
            a, b = max(0, -j), min(len(s), n - j)
            if b > a: y[j + a:j + b] += s[a:b]
    return g * lp(y, 380, 4)
def tension(dur, g=1.0):
    """a slow low drone swelling under the closing fists"""
    n = int(dur * SR); t = tt(n); u = t / dur
    x = np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 82.4 * t + 0.3 * np.sin(2 * np.pi * 0.7 * t)) + 0.6 * lp(noise(n), 90) * 4
    x += 0.15 * bp(noise(n), 1200, 3000) * u ** 2
    return g * 0.3 * x * np.sin(np.pi / 2 * np.minimum(1, u / 0.7)) ** 2 * np.clip((1 - u) / 0.08, 0, 1)
def squeeze(g=1.0, dur=0.35):
    """a fist closing hard: skin/knuckle creak (stick-slip) + a cloth rustle"""
    n = int(dur * SR); t = tt(n); u = t / dur
    rate = 70 - 30 * u; pulses = (np.diff(np.floor(np.cumsum(rate) / SR), prepend=0) > 0) * (0.5 + 0.5 * RG.random(n))
    creak = bp(sps.lfilter([1], [1, -0.97], pulses), 500, 2200) * 0.6
    cloth = bp(noise(n), 1500, 6000) * 0.15 * np.sin(np.pi * u)
    return g * (creak + cloth) * np.sin(np.pi * np.minimum(1, u * 1.2)) ** 0.5
def knuckle(g=1.0):
    n = int(0.05 * SR); t = tt(n)
    return g * (bp(noise(n), 1200, 5000) * np.exp(-t / 0.002) + 0.4 * np.sin(2 * np.pi * 300 * t) * np.exp(-t / 0.006))
def bubble_pop(g=1.0):
    """a soft paper pop when a speech bubble appears"""
    n = int(0.1 * SR); t = tt(n)
    body = np.sin(2 * np.pi * np.cumsum(170 + 480 * np.exp(-t / 0.02)) / SR) * np.exp(-t / 0.025)
    air = bp(noise(n), 700, 3500) * np.exp(-t / 0.005) * 0.5
    return g * 0.5 * (body + air) * np.minimum(1, t / 0.0015)
def crickets(dur, g=1.0):
    """night crickets: three near chirpers (pulse trains on a ~4.5 kHz carrier) + a far wash"""
    n = int(dur * SR); t = tt(n); y = np.zeros(n)
    for fc, per, pan in ((4400, 0.62, -0.5), (4850, 0.78, 0.45), (5150, 0.7, 0.1)):
        c = np.zeros(n); s = RG.uniform(0, per)
        while s < dur:
            for p in range(RG.integers(3, 5)):
                i = int((s + p * 0.034) * SR); m = int(0.016 * SR); tm = tt(m)
                if i + m < n: c[i:i + m] += np.sin(2 * np.pi * fc * tm) * np.sin(np.pi * tm / 0.016)
            s += per * RG.uniform(0.9, 1.1)
        y = y + 0.0 + c * (0.7 if pan else 1)
    wash = bp(noise(n), 3800, 6200) * np.clip(srand(n, 6) + 0.5, 0, None) * 0.12
    return g * 0.2 * (y + wash)
def bark(g=1.0):
    """one bark of a big dog: a voiced, rough burst (heard far, it is low-passed after)"""
    n = int(0.2 * SR); t = tt(n); f = 420 - 160 * t / 0.2
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    x = bp(saw, 500, 1600) + 0.6 * bp(saw, 1500, 3000) + 0.5 * bp(noise(n), 600, 2500)
    return g * x * np.minimum(1, t / 0.008) * np.exp(-t / 0.07)
def bill(g=1.0):
    """a banknote flicked off the stack: a crisp paper snap + a short rustle"""
    n = int(0.12 * SR); t = tt(n)
    return g * (hp(noise(n), 2500) * np.exp(-t / 0.004) * 1.1 + bp(noise(n), 1200, 7000) * np.exp(-t / 0.03) * 0.35 + np.sin(2 * np.pi * 240 * t) * np.exp(-t / 0.006) * 0.2)
def roof_pat(g=1.0):
    """a palm patting the roof of a rusted car: hollow sheet-metal bong + rust buzz"""
    n = int(0.6 * SR); t = tt(n)
    ring = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, a, d in ((118, 0.9, 0.18), (197, 0.6, 0.14), (311, 0.45, 0.1), (472, 0.3, 0.07), (733, 0.2, 0.05)))
    slap = bp(noise(n), 500, 4000) * np.exp(-t / 0.006) * 0.7
    buzz = bp(noise(n) * (RG.random(n) < 0.02), 1500, 5000) * np.exp(-t / 0.08) * 2
    return g * (ring + slap + buzz)
def traffic(dur, g=1.0, passes=3, near=0.5):
    """street ambience: distant traffic rumble + a few cars passing (each a swelling band of tyre noise, panned across)"""
    n = int(dur * SR); t = tt(n)
    rum = lp(noise(n), 260) * 2.2 * (0.8 + 0.2 * srand(n, 0.4))
    y = stereo(rum, 0.0)
    for k in range(passes):
        c = RG.uniform(0.15, 0.85) * dur; w = RG.uniform(0.9, 1.6); d = RG.choice([-1, 1])
        e = np.exp(-((t - c) / w) ** 2)
        tyre = bp(noise(n), 250, 2200) * e * near
        y = y + stereo(tyre, np.clip(d * (t - c) / w * 0.6, -0.8, 0.8))
    return g * 0.25 * y
def tape_rip(g=1.0, dur=0.32):
    """a card pulled off the glass: tape tearing (accelerating crackle) + the card flapping free"""
    n = int(dur * SR); t = tt(n); u = t / dur
    grains = (RG.random(n) < (300 + 2500 * u) / SR) * RG.uniform(0.3, 1, n)
    tear = bp(grains, 1500, 9000) * 1.6 + bp(noise(n), 2000, 6000) * 0.15 * u
    tear *= np.clip((0.82 - u) / 0.05, 0, 1)
    m = int(0.12 * SR); flap = bp(noise(m), 300, 1800) * np.exp(-tt(m) / 0.03) * 0.6
    return g * mix(tear, delay(flap, dur * 0.8))
def roll(dur, g=1.0, rate=11.0):
    """a mechanic's creeper rolling on concrete: caster rumble + grit + a click per wheel turn"""
    n = int(dur * SR); t = tt(n); u = t / dur
    sp = np.sin(np.pi * u) ** 0.6
    rum = bp(noise(n), 90, 700) * (0.8 + 0.4 * np.sin(2 * np.pi * np.cumsum(rate * sp) / SR)) * 1.3
    grit = bp(noise(n) * (RG.random(n) < 0.01), 1500, 6000) * 1.5
    clicks = np.zeros(n); ph = np.floor(np.cumsum(rate * 0.5 * sp) / SR); idx = np.nonzero(np.diff(ph))[0]
    for i in idx:
        m = min(int(0.02 * SR), n - i); clicks[i:i + m] += hp(noise(m), 2000) * np.exp(-tt(m) / 0.002) * 0.5
    return g * (rum + grit + clicks) * sp
def ratchet(g=1.0, k=7, rate=16.0):
    """a ratchet wrench: k crisp pawl clicks"""
    out = []
    for j in range(k):
        m = int(0.05 * SR); tm = tt(m)
        c = hp(noise(m), 2500) * np.exp(-tm / 0.0015) + 0.45 * (np.sin(2 * np.pi * 3150 * tm) + 0.6 * np.sin(2 * np.pi * 4720 * tm)) * np.exp(-tm / 0.006)
        out.append(delay(c * RG.uniform(0.7, 1.0), j / rate * RG.uniform(0.95, 1.05)))
    return g * 0.6 * mix(*out)
def fire(rpm, per_rev, pattern, kern, miss=None, jit=0.0):
    """an engine: one kernel 'pop' per firing (firing rate = rpm/60*per_rev), amplitudes cycling through pattern; miss = per-sample misfire prob."""
    n = len(rpm); ph = np.floor(np.cumsum(rpm / 60 * per_rev) / SR)
    idx = np.nonzero(np.diff(ph, prepend=0))[0]; imp = np.zeros(n)
    for j, i in enumerate(idx):
        a = pattern[j % len(pattern)] * (1 + jit * RG.standard_normal())
        if miss is not None and RG.random() < miss[i]: a *= 0.05
        imp[i] += a
    return sps.fftconvolve(imp, kern)[:n]
def kern_v8():
    m = int(0.05 * SR); t = tt(m)
    return np.sin(2 * np.pi * 88 * t) * np.exp(-t / 0.011) + 0.6 * np.sin(2 * np.pi * 176 * t) * np.exp(-t / 0.006) + 0.6 * lp(noise(m), 2200) * np.exp(-t / 0.004)
V8PAT = [1.0, 0.62, 0.9, 0.55, 0.96, 0.7, 0.82, 0.6]  # cross-plane V8: uneven bank pulses -> the burble
def starter(dur, g=1.0):
    """starter motor cranking: whine + compression strokes (~9 Hz)"""
    n = int(dur * SR); t = tt(n)
    whine = (np.sin(2 * np.pi * np.cumsum(780 + 120 * np.minimum(1, t / 0.1)) / SR) + 0.4 * np.sin(2 * np.pi * np.cumsum(1560 + 240 * np.minimum(1, t / 0.1)) / SR)) * 0.18
    comp = 0.55 + 0.45 * np.sin(2 * np.pi * 9.5 * t) ** 2
    churn = bp(noise(n), 120, 900) * 0.7
    return g * (whine + churn) * comp * np.minimum(1, t / 0.01)
def v8(rpm, thr, g=1.0):
    """big V8: firing pulses -> dark/bright blend by throttle + intake roar + saturation"""
    n = len(rpm)
    y = fire(rpm, 4, V8PAT, kern_v8(), jit=0.06); y /= np.max(np.abs(y)) + 1e-9
    dark, bright = lp(y, 320, 2), lp(y, 2600, 2)
    intake = bp(noise(n), 250, 2500) * 0.22 * thr ** 1.5 * (0.7 + 0.3 * np.abs(y))
    x = dark * (1 - 0.6 * thr) * 1.3 + bright * thr * 0.9 + intake
    return g * np.tanh(2.2 * x) * 0.7
def diesel(dur, g=1.0, rpm0=720.0):
    """tow-truck diesel: six-cylinder idle with injector clatter"""
    n = int(dur * SR); t = tt(n); rpm = rpm0 * (1 + 0.04 * srand(n, 1)) * (1 + 0.25 * np.exp(-((t - 0.4) / 0.4) ** 2))
    m = int(0.04 * SR); tm = tt(m)
    k = np.sin(2 * np.pi * 62 * tm) * np.exp(-tm / 0.014) + 0.8 * bp(noise(m), 2000, 6000) * np.exp(-tm / 0.0025) + 0.4 * lp(noise(m), 800) * np.exp(-tm / 0.006)
    y = fire(rpm, 3, [1, 0.85, 0.95, 0.8, 0.9, 0.88], k, jit=0.08)
    return g * np.tanh(1.2 * y / (np.max(np.abs(y)) + 1e-9) * 1.5) * 0.6
def cough(g=1.0, dur=0.62):
    """a tired 4-cylinder catching badly: uneven firings with misfires, rpm stumbling, dying"""
    n = int(dur * SR); t = tt(n); u = t / dur
    rpm = 300 + 900 * np.sin(np.pi * np.minimum(1, u * 1.6)) ** 0.7 * (1 - u ** 3) * (1 + 0.25 * srand(n, 8))
    m = int(0.05 * SR); tm = tt(m)
    k = np.sin(2 * np.pi * 70 * tm) * np.exp(-tm / 0.02) + 0.9 * bp(noise(m), 300, 2500) * np.exp(-tm / 0.008)
    y = fire(rpm, 2, [1, 0.7, 0.9, 0.6], k, miss=0.45 + 0.3 * u, jit=0.25)
    return g * np.tanh(1.4 * y / (np.max(np.abs(y)) + 1e-9)) * 0.8
def backfire(g=1.0):
    """a backfire: a sharp report + a low boom"""
    n = int(0.6 * SR); t = tt(n)
    return g * np.tanh(2 * (hp(noise(n), 1200) * np.exp(-t / 0.003) * 1.5 + np.sin(2 * np.pi * np.cumsum(45 + 80 * np.exp(-t / 0.01)) / SR) * np.exp(-t / 0.09) * 1.2 + bp(noise(n), 200, 1500) * np.exp(-t / 0.04) * 0.6))
def puff(g=1.0, dur=0.5):
    """a cloud of smoke blowing out: soft low air"""
    n = int(dur * SR); t = tt(n)
    return g * lp(noise(n), 700) * 0.8 * (1 - np.exp(-t / 0.02)) * np.exp(-t / 0.15)
def chalk(dur, g=1.0):
    """a chalk stroke on a car hood: gritty grains + a little squeak"""
    n = int(dur * SR); t = tt(n)
    grains = bp((RG.random(n) < 0.08) * RG.uniform(0.3, 1, n), 1500, 7000) * 1.5
    sq = np.sin(2 * np.pi * np.cumsum(2200 + 300 * srand(n, 20)) / SR) * 0.06 * (srand(n, 15) > 0.8)
    tap = hp(noise(n), 2000) * np.exp(-t / 0.003) * 0.8
    return g * (grains + sq + tap) * np.sin(np.pi * t / dur) ** 0.3
def tick(g=1.0, tock=False):
    """a wall clock: a hard escapement click on a wooden case"""
    n = int(0.1 * SR); t = tt(n); s = 0.82 if tock else 1.0
    return g * (hp(noise(n), 3000) * np.exp(-t / 0.0012) * 1.2 + (np.sin(2 * np.pi * 2350 * s * t) + 0.6 * np.sin(2 * np.pi * 3870 * s * t)) * np.exp(-t / 0.008) * 0.35
                + np.sin(2 * np.pi * 680 * s * t) * np.exp(-t / 0.015) * 0.3)
def fluoro(dur, g=1.0):
    """a fluorescent tube: 100 Hz buzz + ballast harmonics + a faint flicker"""
    n = int(dur * SR); t = tt(n)
    x = sum(a * np.sin(2 * np.pi * 100 * m * t) for m, a in ((1, 0.5), (2, 0.35), (3, 0.25), (4, 0.15), (6, 0.08)))
    x += 0.25 * hp(np.sign(np.sin(2 * np.pi * 100 * t)), 1500) * 0.3 + 0.05 * bp(noise(n), 3000, 8000)
    fl = 1 - 0.35 * (srand(n, 12) > 1.6)
    return g * 0.12 * x * fl
def gasp(g=1.0, dur=0.32):
    """a startled sharp inhale (breath only, no voice)"""
    n = int(dur * SR); t = tt(n); u = t / dur
    x = bp(noise(n), 900, 3500) + 0.5 * bp(noise(n), 2500, 6000)
    return g * 0.6 * x * np.minimum(1, t / 0.02) * np.exp(-np.maximum(0, t - 0.06) / 0.09)
def clatter(g=1.0):
    """a wrench dropped on concrete: two bounces"""
    def hit(a):
        m = int(0.25 * SR); tm = tt(m)
        return a * (sum(c * np.sin(2 * np.pi * f * tm) * np.exp(-tm / d) for f, c, d in ((1780, 0.5, 0.06), (2930, 0.4, 0.04), (4410, 0.3, 0.03))) + hp(noise(m), 2000) * np.exp(-tm / 0.003))
    return g * 0.6 * mix(hit(1.0), delay(hit(0.55), 0.11), delay(hit(0.3), 0.19))
def rustle(g=1.0, dur=0.3):
    n = int(dur * SR); t = tt(n)
    return g * bp(noise(n), 1500, 7000) * np.abs(srand(n, 30)) * np.sin(np.pi * t / dur) * 0.4
def thumbtack(g=1.0):
    """a pin pushed into cork through paper: a click + a dull press"""
    n = int(0.15 * SR); t = tt(n)
    return g * (hp(noise(n), 3000) * np.exp(-t / 0.0015) * 0.9 + np.sin(2 * np.pi * np.cumsum(260 - 100 * t / 0.15) / SR) * np.exp(-t / 0.03) * 0.7 + bp(noise(n), 400, 1500) * np.exp(-t / 0.02) * 0.3)
def yes_breath(g=1.0, dur=0.42):
    """a short triumphant breath-out 'hah!' (voiceless, no word) + chest"""
    n = int(dur * SR); t = tt(n)
    x = bp(noise(n), 600, 1500) + 0.7 * bp(noise(n), 1500, 3200) + 0.15 * np.sin(2 * np.pi * np.cumsum(150 - 30 * t / dur) / SR)
    return g * 0.7 * x * np.minimum(1, t / 0.012) * np.exp(-t / 0.12)
def swish(g=1.0, dur=0.2, lo=1800):
    n = int(dur * SR); t = tt(n)
    return g * lp(noise(n), lo) * np.sin(np.pi * t / dur) ** 2 * 0.8
def sign_flip(g=1.0):
    """a cardboard sign flipped on its string: a flap + it slaps the glass + swings back once"""
    def tap(a, f=1900):
        m = int(0.15 * SR); tm = tt(m)
        return a * (bp(noise(m), 300, 2500) * np.exp(-tm / 0.01) + 0.4 * np.sin(2 * np.pi * f * tm) * np.exp(-tm / 0.02) + 0.3 * hp(noise(m), 4000) * np.exp(-tm / 0.001))
    return g * mix(swish(0.5, 0.16, 2500), delay(tap(1.0), 0.13), delay(tap(0.35, 2100), 0.42))
def hand_clap(g=1.0):
    n = int(0.15 * SR); t = tt(n)
    return g * (bp(noise(n), 700, 4000) * np.exp(-t / 0.008) * 1.2 + np.sin(2 * np.pi * 220 * t) * np.exp(-t / 0.01) * 0.3)
def shop_bell(g=1.0):
    """a brass bell on a spring above a shop door, knocked three times"""
    def ding(a, f0):
        m = int(1.2 * SR); tm = tt(m)
        return a * (sum(c * np.sin(2 * np.pi * f0 * r * tm) * np.exp(-tm / d) for r, c, d in ((1, 1, 0.6), (2.76, 0.5, 0.25), (5.4, 0.3, 0.1), (8.9, 0.15, 0.05))) + 0.3 * hp(noise(m), 5000) * np.exp(-tm / 0.001))
    return g * 0.35 * mix(ding(1, 2140), delay(ding(0.6, 2150), 0.11), delay(ding(0.35, 2135), 0.24), delay(ding(0.15, 2145), 0.36))
def spray(dur, g=1.0):
    """an air spray gun: trigger click + steady paint hiss"""
    n = int(dur * SR); t = tt(n)
    hiss = bp(noise(n), 1800, 10000) * (0.9 + 0.1 * srand(n, 8)) * np.minimum(1, t / 0.04) * np.clip((dur - t) / 0.06, 0, 1)
    m = int(0.03 * SR); clk = hp(noise(m), 2500) * np.exp(-tt(m) / 0.002)
    return g * mix(0.5 * hiss, clk, delay(0.6 * clk, dur - 0.02))
def horn(g=1.0, dur=0.25):
    n = int(dur * SR); t = tt(n)
    x = sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (415, 523))
    return g * 0.2 * bp(x, 350, 2500) * np.minimum(1, t / 0.01) * np.clip((dur - t) / 0.03, 0, 1)
def impact_wrench(g=1.0, dur=0.55):
    """an air impact wrench at the back: 'brrrt' = hammer at ~24 Hz + motor whine + exhaust air"""
    n = int(dur * SR); t = tt(n)
    ham = np.zeros(n); ph = np.floor(np.cumsum(np.full(n, 24.0)) / SR); idx = np.nonzero(np.diff(ph))[0]
    for i in idx:
        m = min(int(0.03 * SR), n - i); tm = tt(m)
        ham[i:i + m] += (bp(noise(m), 1000, 5000) * np.exp(-tm / 0.004) + 0.5 * np.sin(2 * np.pi * 1650 * tm) * np.exp(-tm / 0.006))
    whine = np.sin(2 * np.pi * np.cumsum(520 + 200 * np.minimum(1, t / 0.08)) / SR) * 0.25
    air = bp(noise(n), 2000, 8000) * 0.3
    return g * (ham + whine + air) * np.minimum(1, t / 0.02) * np.clip((dur - t) / 0.05, 0, 1) * 0.6
def beeper(dur, g=1.0, per=0.9):
    """a reverse beeper: ~1.1 kHz square, half on / half off"""
    n = int(dur * SR); t = tt(n)
    gate = (((t % per) / per) < 0.5) * 1.0
    gate = lp(gate, 200)
    return g * 0.18 * lp(np.sign(np.sin(2 * np.pi * 1120 * t)), 3500) * gate
def chain(dur, g=1.0, dens=14.0):
    """a tow chain rattling: link clanks"""
    n = int(dur * SR); y = np.zeros(n); i = 0
    while True:
        i += int(SR * RG.exponential(1 / dens))
        if i >= n: break
        m = int(0.12 * SR); tm = tt(m); f = RG.uniform(900, 2600)
        s = (np.sin(2 * np.pi * f * tm) + 0.6 * np.sin(2 * np.pi * f * 2.3 * tm)) * np.exp(-tm / 0.025) + 0.6 * bp(noise(m), 1500, 6000) * np.exp(-tm / 0.003)
        y[i:i + m] += (s * RG.uniform(0.3, 1.0))[:n - i]
    return g * 0.3 * y
def air_brake(g=1.0, dur=0.6):
    n = int(dur * SR); t = tt(n)
    return g * bp(noise(n), 1200, 9000) * np.minimum(1, t / 0.008) * np.exp(-t / 0.18) * 0.7
def steam(dur, g=1.0):
    """a hot engine hissing smoke under the hood"""
    n = int(dur * SR)
    return g * bp(noise(n), 2500, 9000) * (0.75 + 0.25 * srand(n, 3)) * 0.25
def car_door(g=1.0, heavy=False):
    """a car door shut: low body thump + panel + latch click (heavy = the old classic's steel door)"""
    n = int(0.5 * SR); t = tt(n); f0 = 62 if heavy else 78
    body = np.sin(2 * np.pi * np.cumsum(f0 + 60 * np.exp(-t / 0.01)) / SR) * np.exp(-t / (0.09 if heavy else 0.06))
    panel = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, a, d in ((182, 0.4, 0.05), (291, 0.3, 0.04), (455, 0.2, 0.03))) * (1.6 if heavy else 1)
    m = int(0.05 * SR); latch = hp(noise(m), 2500) * np.exp(-tt(m) / 0.002) * 0.8
    return g * np.tanh(1.5 * mix(body + panel + bp(noise(n), 300, 2000) * np.exp(-t / 0.01) * 0.5, delay(latch, 0.008)))
def office_door(g=1.0):
    n = int(0.4 * SR); t = tt(n)
    return g * (np.sin(2 * np.pi * np.cumsum(90 + 40 * np.exp(-t / 0.01)) / SR) * np.exp(-t / 0.05) + 0.5 * bp(noise(n), 400, 3000) * np.exp(-t / 0.01)
                + 0.4 * (np.sin(2 * np.pi * 1300 * t) + 0.5 * np.sin(2 * np.pi * 2900 * t)) * np.exp(-t / 0.01))  # glass door: a little glass ring
def latch(g=1.0):
    """the hood release: a steel catch clacks + the safety spring twangs"""
    n = int(0.4 * SR); t = tt(n)
    clack = hp(noise(n), 1500) * np.exp(-t / 0.003) * 1.2 + (np.sin(2 * np.pi * 1450 * t) + 0.6 * np.sin(2 * np.pi * 3100 * t)) * np.exp(-t / 0.015) * 0.5
    spring = np.sin(2 * np.pi * 330 * t * (1 + 0.01 * np.sin(2 * np.pi * 7 * t))) * np.exp(-t / 0.12) * 0.25
    return g * (clack + spring)
def creak(dur, g=1.0, r0=45.0, r1=30.0, lo=500, hi=2500, pole=0.985):
    """stick-slip friction (a hinge, a bolt under torque): pulse train through a resonant band"""
    n = int(dur * SR); t = tt(n); rate = r0 + (r1 - r0) * t / dur
    p = (np.diff(np.floor(np.cumsum(rate * (1 + 0.1 * srand(n, 10))) / SR), prepend=0) > 0) * (0.6 + 0.4 * RG.random(n))
    return g * bp(sps.lfilter([1], [1, -pole], p), lo, hi) * np.sin(np.pi * np.minimum(1, t / dur)) ** 0.4
def clunk(g=1.0):
    """the bolt / the hood at its stop: a heavy metal knock"""
    n = int(0.35 * SR); t = tt(n)
    return g * (np.sin(2 * np.pi * np.cumsum(70 + 90 * np.exp(-t / 0.008)) / SR) * np.exp(-t / 0.05) + sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, a, d in ((640, 0.4, 0.04), (1370, 0.3, 0.025), (2650, 0.2, 0.015)))
                + 0.6 * hp(noise(n), 2000) * np.exp(-t / 0.002))
def hood_slam(g=1.0):
    """a sports-car hood slammed shut: a big low hit + the panel ringing + the latch"""
    n = int(1.0 * SR); t = tt(n)
    sub = np.sin(2 * np.pi * np.cumsum(48 + 110 * np.exp(-t / 0.012)) / SR) * np.exp(-t / 0.14) * 1.3
    panel = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, a, d in ((143, 0.6, 0.18), (251, 0.45, 0.12), (408, 0.35, 0.09), (677, 0.2, 0.06), (1210, 0.12, 0.04)))
    crack = bp(noise(n), 400, 5000) * np.exp(-t / 0.008) * 1.0
    m = int(0.05 * SR); lt = hp(noise(m), 2500) * np.exp(-tt(m) / 0.002) * 0.7
    return g * np.tanh(1.3 * mix(sub + panel + crack, delay(lt, 0.012)))
def slap(g=1.0):
    n = int(0.12 * SR); t = tt(n)
    return g * (bp(noise(n), 500, 4000) * np.exp(-t / 0.007) + 0.5 * np.sin(2 * np.pi * 160 * t) * np.exp(-t / 0.015))
def birds(dur, g=1.0):
    """a few sparrow chirps in the evening street"""
    n = int(dur * SR); y = np.zeros(n); s = 0.2
    while s < dur - 0.2:
        for p in range(RG.integers(2, 4)):
            m = int(0.06 * SR); tm = tt(m); f = RG.uniform(3800, 5200)
            ch = np.sin(2 * np.pi * np.cumsum(f + 1800 * tm / 0.06 * RG.choice([-1, 1])) / SR) * np.sin(np.pi * tm / 0.06)
            i = int((s + p * 0.09) * SR)
            if i + m < n: y[i:i + m] += ch
        s += RG.uniform(0.5, 1.1)
    return g * 0.08 * y
def reseed(k):
    """fresh, fixed random streams per section (synths read the globals RG and rng)"""
    global RG, rng
    RG = np.random.default_rng(1000 + k); rng = np.random.default_rng(2000 + k)
def roomtone(dur, g=1.0, lo=40, hi=400, air=0.08):
    n = int(dur * SR)
    return g * (bp(noise(n), lo, hi) + air * bp(noise(n), 2000, 7000)) * 0.3

# ================================================================== REUNION 0-300 (+ the loop pre-roll: the murmur fades back in from 1332)
reseed(0)
a0, a1 = SC["reunion"]
ducks = [(-18, 0.0), (0, 1.0), (240, 1.0), (262, 0.12), (285, 0.035), (300, 0.0)]  # the murmur ducks to near silence while his fists close
f_in = LEN - 18
n_re = int((a1 + 8 - (-18)) / FPS * SR); tf = tt(n_re) * FPS - 18
duck = np.interp(tf, [k for k, _ in ducks], [v for _, v in ducks])
mur = babble(n_re / SR, 1.0) * duck
P(mur, f_in, 0.0, 1.0, "room", 0.5)
P(stereo(babble(n_re / SR, 0.7, 10) * duck, -0.5) + stereo(babble(n_re / SR, 0.7, 10) * duck, 0.5), f_in, 0.0, 0.6, "room", 0.6)
P(party_music(f_in, n_re, 1.0) * duck * 0.9, f_in, -0.3, 0.55, "room", 0.4)
P(roomtone(n_re / SR, 1.0) * np.maximum(duck, 0.4), f_in, 0.0, 0.5)
for f in (14, 52, 96, 118, 176, 222, 236):
    P(clink(RG.uniform(0.5, 0.9)), f, RG.uniform(-0.7, 0.7), 1.0, "room", 0.35)
a, b, st = CUE["tom_steps"]
for k, f in enumerate(range(a, b, st)):
    x = -80 + (560 + 80) * min(1, (f - a + 4) / (b - a))
    P(step_shoe(0.75 + 0.05 * k), f, xpan(x, 0.8), 1.0, "room", 0.3)
P(mix(rustle(0.6, 0.2), delay(tings(0.25, 1.2, 160), 0.05)), CUE["keys_out"], 0.15, 1.0, "room", 0.2)
ka, kb = B["keyDangle"]
P(jingle((kb - ka) / FPS, 1.0, 2.2), ka, 0.25, 1.0, "room", 0.2)
P(mix(tings(0.18, 1.0, 120), delay(rustle(0.8, 0.25), 0.04)), CUE["key_pocket"], 0.2, 0.8, "room", 0.2)
la, lb = B["laugh"]
P(laugh_crowd((lb - la) / FPS + 0.3, 1.0, 5), la, 0.45, 1.0, "room", 0.35)
P(laugh_crowd((lb - la) / FPS - 0.4, 0.6, 3), la + 6, -0.1, 1.0, "room", 0.45)
a, b, st = CUE["tom_leave_steps"]
for k, f in enumerate(range(a, b, st)):
    P(step_shoe(0.6 - 0.07 * k), f, xpan(560 - 90 * k, 0.8), 1.0, "room", 0.5)
fa, fb = B["fist"]
P(tension((fb - fa + 14) / FPS, 1.0), fa - 6, 0.0, 0.6)
P(squeeze(0.9, 0.38), CUE["fist_squeeze"], 0.35, 1.0, "room", 0.15)
P(mix(knuckle(0.7), delay(knuckle(0.5), 0.05)), CUE["knuckles"], 0.4, 1.0, "room", 0.15)

# ------------------------------------------------------------------ bubble pops (both bubble scenes; no voices)
PANS = {"tom": -0.15, "mech": -0.35, "hero": 0.3}
for w, fa_, fb_, txt in LINES:
    P(bubble_pop(0.9), fa_, PANS.get(w, 0.0), 1.0, "room" if fa_ < 300 else "hall", 0.15)

# ================================================================== WHIP-PANS at every scene cut (peak on the cut)
reseed(1)
for c in CUTS:
    P(whip(1.0, 0.3), c - 4.5, 0.0, 1.0, "out", 0.15)

# ================================================================== JUNKYARD 300-390: night, crickets, a far dog, five bills, a pat on the roof
reseed(2)
a, b = SC["junkyard"]
s, n, e = seg(a, b, 5, 6)
P(crickets(n / SR, 1.0) * e, s, 0.0, 1.8)
P(stereo(lp(noise(n), 180) * 0.25 * e, 0.0), s, 0.0, 1.0)  # a far highway hum
for k, f in enumerate(CUE["dog"]):
    P(lp(bark(0.5 - 0.1 * k), 1300), f, -0.65, 0.7, "out", 0.9)
for k, f in enumerate(CUE["bills"]):
    P(bill(0.75 + 0.05 * (k == 4)), f, xpan(260), 1.0, "out", 0.15)
for k, f in enumerate(CUE["roof_pat"]):
    P(roof_pat(0.55 - 0.15 * k), f, xpan(560), 1.0, "out", 0.3)

# ================================================================== HELP WANTED 390-480: street, card ripped off the tape, a creeper rolls out
reseed(3)
a, b = SC["helpwanted"]
s, n, e = seg(a, b, 6, 6)
P(traffic(n / SR, 1.0, 2, 0.5) * e[:, None], s, 0.0, 1.8)
a_, b_, st = CUE["hw_steps"]
for k, f in enumerate(range(a_, b_, st)):
    P(step_soft(0.55), f, xpan(-70 + (430 + 70) * (f - a_) / (b_ - a_)), 1.0, "out", 0.2)
P(tape_rip(1.0), CUE["tape_rip"], xpan(470), 1.0, "out", 0.2)
ca, cb = CUE["creeper_hw"]
P(roll((cb - ca) / FPS, 0.85), ca, np.linspace(xpan(900), xpan(760), int((cb - ca) / FPS * SR)), 1.0, "shop", 0.35)

# ================================================================== REDO 480-570: ratchet, the engine cranks, coughs, backfires, dies; chalk
reseed(4)
a, b = SC["redo"]
s, n, e = seg(a, b, 6, 6)
P(roomtone(n / SR, 0.8) * e, s, 0.0, 1.8, "shop", 0.3)
for f, k in CUE["ratchet"]:
    P(ratchet(0.75, k, 17), f, xpan(560), 1.0, "shop", 0.25)
P(starter((CUE["catch"] - CUE["crank"]) / FPS + 0.05, 1.3), CUE["crank"], xpan(600), 1.0, "shop", 0.3)
P(cough(1.0, (CUE["dies"] + 4 - CUE["catch"]) / FPS), CUE["catch"], xpan(600), 0.6, "shop", 0.35)
P(backfire(0.6), CUE["backfire"], xpan(640), 1.0, "shop", 0.5)
P(puff(0.6, 0.6), CUE["backfire"] + 1, xpan(620), 1.0, "shop", 0.3)
ca, cb = CUE["chalk"]
for k, (f, d) in enumerate(((ca, 0.08), (ca + 3, 0.07), (ca + 6, 0.1), (ca + 9.5, 0.06), (ca + 12, 0.12))):
    P(chalk(d, 0.8), f, xpan(620), 1.0, "shop", 0.15)

# ================================================================== 3 AM 570-660: the clock ticks, tube buzz, he jerks awake, rolls back under
reseed(5)
a, b = SC["night3am"]
s, n, e = seg(a, b, 6, 6)
P(fluoro(n / SR, 1.0) * e, s, 0.25, 1.8, "shop", 0.2)
P(roomtone(n / SR, 0.45) * e, s, 0.0, 1.0)
for k, f in enumerate(range(a + 3, b, CUE["clock_tick"])):
    P(tick(0.9, k % 2 == 1), f, xpan(250), 1.0, "shop", 0.35)
P(gasp(1.0), CUE["startle"], xpan(410), 1.0, "shop", 0.2)
P(rustle(0.8, 0.25), CUE["startle"] + 1, xpan(410), 1.0)
P(clatter(0.8), CUE["tool_drop"], xpan(450), 1.0, "shop", 0.4)
ca, cb = CUE["creeper_night"]
P(roll((cb - ca) / FPS, 0.8, 13), ca, np.linspace(xpan(410), xpan(620), int((cb - ca) / FPS * SR)), 1.0, "shop", 0.3)

# ================================================================== CERTIFIED 660-750: paper, a pin into cork, "hah!" + both fists up
reseed(6)
a, b = SC["certified"]
s, n, e = seg(a, b, 6, 6)
P(roomtone(n / SR, 0.8) * e, s, 0.0, 1.8, "shop", 0.3)
P(rustle(0.7, 0.3), CUE["paper"], xpan(300), 1.0, "shop", 0.2)
P(thumbtack(1.0), CUE["pin"], xpan(300), 1.0, "shop", 0.3)
P(yes_breath(1.0), CUE["yes"], xpan(520), 1.0, "shop", 0.3)
P(mix(swish(0.9, 0.2, 1500), rustle(0.5, 0.2)), CUE["yes"] - 2, xpan(520), 1.0, "shop", 0.2)

# ================================================================== OPEN 750-840: an empty shop: echoing steps, the sign flips, hands dusted off
reseed(7)
a, b = SC["open"]
s, n, e = seg(a, b, 6, 6)
P(roomtone(n / SR, 0.5, 60, 300, 0.15) * e, s, 0.0, 1.8)
P(traffic(n / SR, 0.25, 1, 0.3) * e[:, None], s, 0.0, 1.0)  # the street faint through the glass
a_, b_, st = CUE["open_steps"]
for f in range(a_, b_, st):
    P(step_soft(0.55), f, xpan(380), 1.0, "empty", 0.9)
P(sign_flip(1.0), CUE["sign_flip"], xpan(300), 1.0, "empty", 0.6)
for k, f in enumerate(CUE["dust_clap"]):
    P(hand_clap(0.6 - 0.15 * k), f, xpan(420), 1.0, "empty", 1.0)

# ================================================================== BOOKED 840-930: street traffic, the shop bell, spray gun
reseed(8)
a, b = SC["booked"]
s, n, e = seg(a, b, 6, 6)
P(traffic(n / SR, 1.0, 3, 0.8) * e[:, None], s, 0.0, 1.0)
P(shop_bell(1.0), CUE["shop_bell"], xpan(560), 1.0, "shop", 0.3)
for fa_, fb_ in CUE["spray"]:
    P(spray((fb_ - fa_) / FPS, 0.75), fa_, xpan(600), 1.0, "shop", 0.3)
P(horn(0.4), CUE["horn"], xpan(150), 1.0, "out", 0.5)

# ================================================================== GARAGE 930-1275
reseed(9)
a, b = SC["garage"]
bo = CUE["bed_out"]
# hall bed: room tone + compressor hum; gone at 1153 (held silence before the ROAR), back softly after it
s, n, e = seg(a, b, 6, 6)
tf = tt(n) * FPS + s
ge = e * np.interp(tf, [s, bo - 10, bo, ROAR + 12, ROAR + 40, b + 6], [1, 1, 0, 0, 0.7, 0.7])
P(roomtone(n / SR, 1.0, 40, 350, 0.1) * ge, s, 0.0, 0.7, "hall", 0.4)
n2 = n; tm = tt(n2)
comp = (0.5 * np.sin(2 * np.pi * 50 * tm) + 0.25 * np.sin(2 * np.pi * 100 * tm) + 0.15 * bp(noise(n2), 200, 900)) * 0.15
P(comp * ge, s, 0.6, 0.6, "hall", 0.8)
for f in CUE["tools"]:
    P(impact_wrench(0.55, RG.uniform(0.4, 0.7)), f, RG.choice([-0.7, -0.5, 0.6]), 0.5, "hall", 0.9)
for f in CUE["back_ratchets"]:
    P(ratchet(0.45, 6, 15), f, RG.choice([-0.6, 0.5]), 1.0, "hall", 0.9)
# the tow truck: diesel crawling in from the left, reverse beeper, chain rattle, air brake on the stop
ta, tb = B["tow"]
nd = int((tb - ta + 30) / FPS * SR); td = tt(nd) * FPS + ta
tpan = np.interp(td, [ta - 6, tb, tb + 30], [-0.85, -0.1, -0.1])
dg = np.interp(td, [ta - 6, ta + 4, tb, tb + 12, tb + 30], [0, 1, 1, 0.45, 0])
P(diesel(nd / SR, 1.0) * dg, ta - 6, tpan, 0.6, "hall", 0.45)
P(beeper((tb - ta - 4) / FPS, 1.0) * np.interp(np.arange(int((tb - ta - 4) / FPS * SR)), [0, 2000], [0, 1]), ta + 2, -0.3, 1.0, "hall", 0.6)
P(chain((tb - ta) / FPS, 1.0), ta, np.interp(np.arange(int((tb - ta) / FPS * SR)), [0, int((tb - ta) / FPS * SR)], [-0.8, 0.0]), 1.0, "hall", 0.4)
P(mix(air_brake(0.8), delay(chain(0.3, 0.9, 40), 0.03)), CUE["air_brake"], -0.15, 1.0, "hall", 0.5)
# the dead red car hisses smoke from 930 until the hood opens (a puff when it opens), then nothing
s2, n2_, e2 = seg(a, CUE["hood_up"] - 2, 6, 3)
P(steam(n2_ / SR, 1.0) * e2, s2, xpan(720), 1.0, "hall", 0.3)
P(steam(0.33, 1.6) * np.exp(-tt(int(0.33 * SR)) / 0.12), CUE["latch"] + 2, xpan(780), 1.0, "hall", 0.3)
# Tom: his car door, frantic pacing while he talks
da, dc = CUE["tom_door"]
P(creak(0.25, 0.4, 35, 25, 600, 2200), da, xpan(300), 1.0, "hall", 0.3)
P(car_door(0.8), dc, xpan(300), 1.0, "hall", 0.5)
a_, b_, st = CUE["tom_pace"]
for k, f in enumerate(range(a_, b_, st)):
    P(step_shoe(0.55), f + RG.integers(-1, 2), xpan(260 + 60 * np.sin(k * 1.3)), 1.0, "hall", 0.45)
# the owner: the office door up on the mezzanine, then down the steel stairs, then across the floor to the hood
P(office_door(0.6), CUE["office_door"], xpan(880), 1.0, "hall", 0.8)
a_, b_, st = CUE["stairs"]
for k, f in enumerate(range(a_, b_ + 1, st)):
    x = 960 + (760 - 960) * (f - a_) / (b_ - a_)
    P(step_metal(0.32 + 0.02 * k), f, xpan(x), 1.0, "hall", 0.55)
a_, b_, st = CUE["floor_steps"]
for f in range(a_, b_ + 1, st):
    P(step_soft(0.6), f, xpan(800), 1.0, "hall", 0.45)
# hood latch, hood up to its stop, socket on, ONE heavy turn, the bolt gives; held silence; starter -> ROAR
P(latch(0.9), CUE["latch"], xpan(800), 1.0, "hall", 0.35)
P(creak(0.22, 0.45, 30, 22, 400, 1800), CUE["latch"] + 2, xpan(800), 1.0, "hall", 0.35)
P(clunk(0.5), CUE["hood_up"], xpan(800), 1.0, "hall", 0.4)
P(ratchet(0.6, 1), CUE["socket"], xpan(780), 1.0, "hall", 0.2)
ta_, tb_ = CUE["torque"]
P(creak((tb_ - ta_) / FPS, 0.9, 38, 20, 700, 3200, 0.99), ta_, xpan(780), 1.0, "hall", 0.3)
P(clunk(1.0), CUE["bolt"], xpan(780), 1.0, "hall", 0.4)
# the ROAR: big V8: starter, catch on ROAR, two revs, settle to a loping idle until the cut
nr = int((b + 6 - CUE["starter"]) / FPS * SR); tr = tt(nr) * FPS + CUE["starter"]   # frames
sec = (tr - ROAR) / FPS
rpm = np.interp(sec, [-1, -0.001, 0.0, 0.12, 0.45, 0.75, 0.95, 1.15, 1.6, 2.4, 3.4, 20],
                [180, 180, 700, 2800, 4500, 2600, 3100, 1700, 1050, 820, 780, 760])
rpm *= 1 + 0.03 * np.sin(2 * np.pi * 1.3 * sec) * (sec > 1.6)                     # cam lope at idle
thr = np.interp(sec, [-1, 0, 0.08, 0.42, 0.6, 0.78, 0.92, 1.05, 1.6, 20], [0, 0, 1, 1, 0.15, 0.9, 0.8, 0.1, 0.05, 0.05])
eng = v8(rpm, thr, 1.0) * (sec >= 0) * np.minimum(1, np.maximum(sec, 0) / 0.004)
lvl = np.interp(sec, [0, 0.4, 0.8, 1.0, 1.6, 2.4, (b - ROAR) / FPS, (b + 6 - ROAR) / FPS], [1.35, 1.0, 0.55, 0.45, 0.26, 0.17, 0.15, 0.0])
P(eng * lvl, CUE["starter"], xpan(720), 2.6, "hall", 0.5)
P(starter((ROAR - CUE["starter"]) / FPS + 0.04, 0.7) * np.clip((ROAR + 1.2 - (tt(int(((ROAR - CUE["starter"]) / FPS + 0.04) * SR)) * FPS + CUE["starter"])) / 1.2, 0, 1),
  CUE["starter"], xpan(720), 1.0, "hall", 0.3)
nb = int(0.5 * SR); P(np.sin(2 * np.pi * np.cumsum(38 + 30 * np.exp(-tt(nb) / 0.04)) / SR) * np.exp(-tt(nb) / 0.18) * 1.2, ROAR, 0.0, 1.0, "hall", 0.3)  # the catch: a sub kick
P(chain(0.6, 0.6, 30), ROAR + 1, xpan(500), 1.0, "hall", 0.6)  # the bay's loose tools rattle on the bench
# hood slam, the key toss (spinning jingle), the catch
P(hood_slam(0.6), CUE["hood_slam"], xpan(760), 1.0, "hall", 0.55)
P(swish(0.25, 0.14), CUE["hood_slam"] - 4, xpan(760), 1.0)
ka, kb = CUE["toss"], CUE["catch_key"]
nk = int((kb - ka) / FPS * SR)
P(mix(swish(0.5, (kb - ka) / FPS, 2600), jingle((kb - ka) / FPS, 0.9, 3.5)), ka, np.linspace(xpan(800), xpan(300), nk), 1.0, "hall", 0.3)
P(mix(slap(0.8), tings(0.2, 1.4, 200)), kb, xpan(300), 1.0, "hall", 0.3)

# ================================================================== STREET 1275-1350: golden hour, the classic's door, a deep V8 pull-away (right -> left)
reseed(10)
a, b = SC["street"]
s, n, e = seg(a, b, 6, 0)
tf = tt(n) * FPS + s
se = e * np.interp(tf, [s, b - 16, b], [1, 1, 0])
P(traffic(n / SR, 0.7, 1, 0.3) * se[:, None], s, 0.0, 1.0)
P(birds(n / SR, 1.0) * se, s, 0.3, 1.0, "out", 0.4)
P(stereo(bp(noise(n), 200, 1500) * 0.04 * se, 0.0), s, 0.0, 1.0)  # a light breeze
ha, hb = B["heroToCar"]
for f in range(ha + 2, hb - 6, 7):
    P(step_soft(0.4), f, xpan(380), 1.0, "out", 0.2)
P(car_door(1.0, heavy=True), CUE["classic_door"], xpan(380), 1.0, "out", 0.35)
pa, pb = CUE["pull"]
st0 = CUE["classic_start"]
ns = int((b - st0) / FPS * SR); ts = tt(ns) * FPS + st0
rpm2 = np.interp(ts, [st0, st0 + 1.5, st0 + 3, pa, pa + 2, pa + 16, pa + 18, pa + 22, pb, b], [150, 150, 1400, 820, 900, 3300, 2100, 2300, 3200, 3300])
thr2 = np.interp(ts, [st0, st0 + 3, st0 + 6, pa, pa + 2, pa + 16, pa + 17, pa + 20, b], [0, 0.8, 0.1, 0.05, 0.85, 0.9, 0.1, 0.8, 0.8])
eng2 = v8(rpm2, thr2, 1.0) * np.clip((ts - st0 - 1.5) / 0.3, 0, 1)
dist = np.interp(ts, [st0, pa, pa + 6, pb - 6, b - 2, b], [0.5, 0.5, 0.8, 0.25, 0.02, 0.0])
eng2 = lp(eng2 * dist, 6000) * 0.6 + lp(eng2 * dist, 900) * 0.4 * np.interp(ts, [pa, b], [0, 1])  # duller as it leaves
pan2 = np.interp(ts, [st0, pa + 2, b], [xpan(380), xpan(420), -0.9])
P(eng2, st0, pan2, 2.2, "out", 0.4)
P(starter(0.06, 0.4), st0, xpan(380), 1.0, "out", 0.2)

# ================================================================== reverbs (circular) + fold + master
reseed(11)
def make_ir(rt, bright, pre):
    n = int((rt * 1.3 + pre) * SR); t = tt(n)
    dec = np.exp(-6.91 * t / rt)
    out = []
    for c in range(2):
        x = lp(noise(n), bright) * dec
        x[:int(pre * SR)] = 0
        for d_, a_ in ((pre * 0.6, 0.5), (pre * 1.3, 0.35), (pre * 1.9, 0.25)):
            x[int(d_ * SR) + c * 37] += a_ * 0.0 + a_ * 6 / np.sqrt(SR * rt)  # a few early reflections
        out.append(x / np.sqrt(np.sum(x ** 2)))
    return np.stack(out, 1)
sfx = big[:N] + big[N:]
for k, (rt, bright, pre) in RT.items():
    w = bus[k][:N] + bus[k][N:]
    if not np.any(w): continue
    h = make_ir(rt, bright, pre)
    for c in range(2):
        H = np.fft.rfft(np.pad(h[:, c], (0, N - len(h))))
        sfx[:, c] += np.fft.irfft(np.fft.rfft(w[:, c]) * H, N) * 1.6
sfx -= np.mean(sfx, 0)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-21.1) / max(np.sqrt(np.mean(y ** 2)), 1e-9)  # lands ~-22 dB RMS after the soft clip
    return np.tanh(y / db(-3)) * db(-3)


out = master(sfx)
sf.write(OUT / "sfx_only.wav", out.astype(np.float32), SR, subtype="PCM_24")
pk = np.max(np.abs(out)); rms = np.sqrt(np.mean(out ** 2))
w = lambda a, b: 20 * np.log10(np.sqrt(np.mean(out[int(a / FPS * SR):int(b / FPS * SR)] ** 2)) + 1e-12)
pkw = lambda a, b: 20 * np.log10(np.max(np.abs(out[int(a / FPS * SR):int(b / FPS * SR)])) + 1e-12)
print(f"sfx_only.wav {len(out) / SR:.3f}s ({len(out) / SR * FPS:.1f} frames), peak {20 * np.log10(pk):.1f} dBFS, RMS {20 * np.log10(rms):.1f} dBFS")
for k, (a, b) in SC.items():
    print(f"  {k:10s} {a:4d}-{b:4d}  RMS {w(a + 5, b - 5):6.1f}  peak {pkw(a + 5, b - 5):6.1f}")
print(f"  murmur 0-240 {w(0, 240):.1f} | ducked 262-295 {w(262, 295):.1f} | silence {CUE['bed_out']}-{CUE['starter']} {w(CUE['bed_out'] + 2, CUE['starter']):.1f}"
      f" | ROAR {ROAR}-{ROAR + 60} {w(ROAR, ROAR + 60):.1f} (peak {pkw(ROAR, ROAR + 60):.1f}) | idle 1210-1270 {w(1210, 1270):.1f} | pull-away {w(*CUE['pull']):.1f} | seam 1340-1350 {w(1340, 1350):.1f}")
print(f"cuts {CUTS}; lines {[(w_, a_) for w_, a_, _, _ in LINES]}")
print(f"seam: last sample {out[-1]}, first sample {out[0]}")
