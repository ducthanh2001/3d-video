"""SFX for "Your doubters are your future audience." v4 (src/episodes/doubters, 837 frames = 27.9 s).
usage: .venv/Scripts/python.exe audio/make_audio_doubters.py -> audio/doubters/sfx_only.wav
FUNK UNIVERSO is laid by the user from song 0:10 (10.15 s): its 808 drop (20.28 s) lands on the plane's roar (plane start + 86)."""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
sil = (HERE / "make_audio_silence.py").read_text(encoding="utf-8")
exec(sil[: sil.index("\nsfx = np.zeros")])  # all synths incl. blare, splash, plop, note, applause, bell, scrape, chime, swell, wave, hiss
OUT = HERE / "doubters"
OUT.mkdir(exist_ok=True)
LENS = {"pool": 280, "plane": 228, "shadow": 228, "reserved": 210}  # keep in sync with src/episodes/doubters/common.tsx
S, _a = {}, 0
for _k, _l in LENS.items(): S[_k] = _a; _a += _l
LEN = _a
N = int(round(SR * LEN / FPS))
SLOW = 228 / 152  # fireworks + shadow scenes play 1.5x slower
fs = lambda f: f / FPS
R2 = np.random.default_rng(21)


def laugh(g=1.0, dur=0.6):
    """mocking "ha-ha-ha": pulsed formant-ish buzz, no words"""
    n = int(dur * SR); t = tt(n)
    f = 210 + 40 * np.sin(2 * np.pi * 3 * t)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 7 * t)))
    return g * bp(x, 500, 2400) * np.minimum(1, t / 0.02) * np.minimum(1, (dur - t) / 0.1) * 0.3
def thump(g=1.0):
    return thud(g)
def pop(g=1.0):
    n = int(0.12 * SR); t = tt(n)
    return g * np.sin(2 * np.pi * np.cumsum(900 - 500 * t / 0.12) / SR) * env(n, 0.001, 0.04, 5) * 0.5
def strum(g=1.0, up=False):
    """acoustic strum: G-major-ish chord, strings 12 ms apart (reversed for an up-strum)"""
    fsq = [98.0, 123.5, 146.8, 196.0, 246.9, 392.0]
    if up: fsq = fsq[::-1][:4]
    parts = [np.pad(note(f, 0.35 * g, 1.1), (int(k * 0.012 * SR), 0)) for k, f in enumerate(fsq)]
    n = max(len(x) for x in parts)
    return sum(np.pad(x, (0, n - len(x))) for x in parts)
def engine(dur, g=1.0, f0=55.0, f1=None, sput=0.0):
    """prop engine: buzzy saw lowpassed; f0 -> f1 pitch glide; sput = sputter (amplitude gaps)"""
    n = int(dur * SR); t = tt(n); f1 = f0 if f1 is None else f1
    f = f0 + (f1 - f0) * t / dur
    ph = np.cumsum(f) / SR
    x = 2 * (ph % 1) - 1
    if sput: x = x * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 6 * t + 3 * np.sin(2 * np.pi * 1.3 * t)))) ** (1 if sput > 0.5 else 0.5)
    return g * lp(x, 900) * np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.15) * 0.35
def firework(g=1.0):
    parts = [boom(g, 1.6), 0.5 * crack(g), 0.4 * hiss(1.2, g)]
    n = max(len(x) for x in parts)
    return sum(np.pad(x, (0, n - len(x))) for x in parts)


sfx = np.zeros((N, 2))
ev = []
# ---- 1 pool: POOL_CUES filled from s1_pool.tsx header
a = S["pool"]
POOL_CUES = [(slap(0.25), f, -0.2) for f in (0, 17, 18, 30, 45, 46, 56)]
POOL_CUES += [(laugh(0.7, 2.4), 0, 0.4), (laugh(0.55, 1.2), 33, 0.4), (laugh(0.6, 1.0), 60, 0.4)]
POOL_CUES += [(x, f, -0.2) for f in (3, 31, 58) for x in (splash(0.9, 0.6), thud(0.5))] + [(plop(0.4), f + d, -0.2) for f in (6, 34, 61) for d in (0, 3, 6)]
POOL_CUES += [(splash(0.5, 0.4, 600, 6000), f, -0.2) for f in (15, 43)] + [(slap(0.4), 70, 0.0), (slap(0.6), 75, 0.1)]
POOL_CUES += [(whoosh(0.3, 0.6), 72, 0.0), (boom(0.7, 1.0), 76, 0.0), (applause(2.2, 0.25, 30), 78, 0.0)] + [(pop(0.15), f, 0.3) for f in range(78, 91, 3)]
POOL_CUES += [(whoosh(0.5, 0.5, 1500), 88, 0.0), (note(988, 0.45, 0.35), 106, -0.3), (thud(0.4), 108, -0.3), (whoosh(0.5, 0.5), 110, 0.0), (splash(1.0, 0.8), 122, -0.2)]
POOL_CUES += [(splash(0.45, 0.3, 500, 6000), f, 0.0) for f in (131, 137, 144, 151, 157, 164, 170, 177, 184)]
POOL_CUES += [(splash(0.15, 0.25, 500, 6000), f, 0.5) for f in (128, 132, 145, 150, 152, 158, 160, 166, 168, 174, 175, 182, 183)]
POOL_CUES += [(roar(1.2, 0.45), 166, 0.0), (slap(1.0), 190, 0.2), (splash(0.8, 0.6), 190, 0.2), (boom(0.9, 1.2), 190, 0.0), (chime(0.6, 1568), 190, 0.0), (roar(2.2, 0.8), 191, 0.0)]
POOL_CUES += [(applause(3.0, 0.9, 90), 200, 0.0), (whoosh(0.2, 0.3, 3000), 212, 0.0), (thud(0.5), 218, 0.0)]
ev += [(sig, a + f, pan) for sig, f, pan in POOL_CUES]
# ---- 2 fireworks: the dud, the time-lapse pops, the fuse, the launch on the drop, the frozen burst, the sky full of bursts
a = S["plane"]
# ---- 2 plane: backyard crashes + laughs (0-86), the ROAR on the drop (86), loop-the-loop, applause
ev += [(engine(0.4, 0.6, 50, 60, 1.0), a + 0, -0.5), (scrape(0.5, 0.2), a + 0, -0.5), (crack(0.9), a + 11, -0.3), (thud(0.9), a + 11, -0.3), (clunk(0.4), a + 28, -0.3)]
ev += [(laugh(0.7, 1.4), a + 12, 0.5), (laugh(0.6, 1.0), a + 63, 0.5), (laugh(0.4, 0.8), a + 72, 0.5)] + [(pop(0.3), a + f, 0.0) for f in (24, 36)]
ev += [(chunk(0.5), a + f, -0.2) for f in (27, 31, 35)] + [(scrape(0.4, 0.2), a + 36, -0.4), (engine(0.5, 0.7, 60, 75, 1.0), a + 40, -0.3)]
ev += [(crack(1.0), a + 49, -0.1), (engine(0.4, 0.5, 75, 40, 1.0), a + 50, -0.1), (crack(0.8), a + 62, 0.0), (thud(1.0), a + 62, 0.0)]
ev += [(crack(0.5), a + f, 0.0) for f in (68, 72, 76)] + [(pop(0.15), a + f, 0.0) for f in range(68, 81, 3)] + [(engine(0.25, 0.6, 70, 110), a + 80, -0.3)]
ev += [(boom(0.9, 1.2), a + 86, 0.0), (engine(1.2, 1.0, 140, 90), a + 86, 0.6), (whoosh(0.6, 0.9, 1200), a + 90, 0.0), (roar(1.2, 0.5), a + 92, 0.0)]
ev += [(engine(1.6, 0.6, 100, 150), a + 97, 0.0), (roar(1.5, 0.6), a + 130, 0.0), (engine(2.6, 0.35, 120, 90), a + 144, -0.4), (applause(2.6, 0.8, 80), a + 148, 0.0)]
ev += [(pop(0.15), a + f, 0.0) for f in range(152, 165, 3)] + [(chime(0.5, 1568), a + 164, 0.0)]
# ---- 3 shadow (scene frames x SLOW): torch stomps + laughs, the flip boom, the label clicks, gold swells
a = S["shadow"]; sl = lambda f: round(f * SLOW)
ev += [(clunk(0.6), a + sl(f), (-0.5 if k % 2 else 0.5)) for k, f in enumerate((19, 38, 57))]
ev += [(laugh(0.5, 0.5), a + sl(f) + 2, (0.5 if k % 2 else -0.5)) for k, f in enumerate((19, 38, 57))]
ev += [(boom(0.9, 1.4), a + sl(76), 0.0), (swell(2.0, 0.7), a + sl(76), 0.0)] + [(pop(0.4), a + sl(f), 0.0) for f in (76, 78, 80, 82)] + [(chime(0.4, 1319), a + sl(96), 0.0)]
# ---- 4 reserved seats: RES_CUES filled from s4_reserved.tsx header
a = S["reserved"]
RES_CUES = [(thud(0.15), f, -0.3 + f / 120) for f in range(0, 62, 12)] + [(thud(0.2), f, 0.2) for f in (71, 74, 77)]
RES_CUES += [(pop(0.4), f, -0.3 + f / 120) for f in (8, 26, 44, 62)] + [(laugh(0.55, 0.8), f, 0.6) for f in (9, 27, 45, 63)]
RES_CUES += [(whoosh(0.5, 0.5), 80, 0.0), (swell(1.2, 0.6), 80, 0.0)] + [(chime(0.3, 1319 + 120 * k), 80 + 2 * k, 0.0) for k in range(4)] + [(clunk(0.4), 82, 0.7)]
RES_CUES += [(thud(0.1), f, 0.5) for f in range(88, 147, 9)]
RES_CUES += [(chime(0.45, 1568), f, 0.0) for f in (119, 129, 139, 149)] + [(clunk(0.35), f, 0.0) for f in (129, 139, 149, 159)]
RES_CUES += [(thud(0.12), f, -0.3) for f in range(100, 125, 8)] + [(whoosh(0.4, 0.3, 700), 124, -0.4)]
RES_CUES += [(hiss(0.5, 0.3), 156, 0.0), (whoosh(0.9, 0.5, 900), 162, 0.0), (boom(0.7, 1.0), 168, 0.0), (chime(0.5, 1047), 168, 0.0)]
RES_CUES += [(strum(0.8 if k % 2 == 0 else 0.5, up=k % 2 == 1), round(162.3 + 4.75 * k), 0.0) for k in range(2, 10)] + [(strum(1.1), 201, 0.0)]
RES_CUES += [(applause(1.4, 0.6, 50), 172, 0.0), (roar(1.0, 0.5), 182, 0.0), (whoosh(0.3, 0.8), 204, 0.0)]
ev += [(sig, a + f, pan) for sig, f, pan in RES_CUES]

for sig, f, pan in ev: put(sfx, sig, fs(f), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
