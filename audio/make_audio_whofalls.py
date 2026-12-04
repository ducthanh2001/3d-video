"""SFX for "WHO FALLS FIRST?" v5 (src/episodes/whofalls, 1080 frames = 36 s). FUNK UNIVERSO is started by the user at video 0:07
(no music for the first 7 s -> the SFX bed carries the tension: wind, rope strain, grunts, a low pulse); near-silence 720-810,
DROP at frame 810 (27.0 s), then a tense back-and-forth struggle 816-872. 1079 loops to 0: every cue is laid on a CIRCULAR buffer (anything past the end wraps to the start,
negative frames wrap to the end) and the beds are filtered circularly, so the seam is sample-exact.
Pans: LEFT team (MOTIVATION / DISCIPLINE / UNFOCUSED) negative, RIGHT team (OVERTHINKING / TALENT / EXCUSES) positive.
usage: .venv/Scripts/python.exe audio/make_audio_whofalls.py -> audio/whofalls/sfx_only.wav"""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: note, thud, clang, crack, scrape, chime, swell, wave, hiss, whoosh, boom, clunk, pop, put, fs, tt, lp, hp, bp, noise, env, db...
OUT = HERE / "whofalls"
OUT.mkdir(exist_ok=True)
LEN = 1080
N = int(round(SR * LEN / FPS))
RG = np.random.default_rng(1080)

# ------------------------------------------------------------------ integrator-tunable constants (frames; mirror src/episodes/whofalls/tl.ts v5)
DROP = 810
SILENCE = (720, 810)
LOOP_AT = 1050
NO_MUSIC_END = 210               # the song starts at video 0:07: the intro pulse fades out by here
INTRO = (-28, 90)                # six pullers straining (from the loop pre-roll), effort grunts staggered
PULSE = (-24, 230)               # low heartbeat-like pulse under the music-less intro (every PULSE_EVERY frames, fading 150-230)
PULSE_EVERY = 24
MOTIV_BURST = (100, 175)         # MOTIVATION's burst yanks
MOTIV_SIGH = 165
MOTIV_LETGO = 185
MOTIV_WALK = (188, 236)          # footsteps back to the rock, sits at 236
EXCUSES_SCOFF = (222, 264)       # complaining scoffs (+ his line pops)
EXCUSES_WIPE = 228               # wipes his hand on the shirt
PLAN_POP = 305                   # OVERTHINKING "WAIT. LET ME PLAN."
SKETCH = (320, 372)              # pencil scribbles
SCRIBBLE_BURSTS = (410, 462, 560, 612, 700, 760)  # writing in bursts for the rest of the film
FIREFLY = (380, 560)             # shimmer/buzz following the camera, soft over the void after the fall
OOH = 395                        # UNFOCUSED "OOH, WHAT'S THAT?"
UNFOCUSED_LETGO = 445
UNFOCUSED_STEP_OFF = 480         # short yelp + falling whoosh 480-525, NO impact
UNFOCUSED_FALL = (480, 525)
DISC_PULLS = (100, 525, 34)      # DISCIPLINE's steady silent pulls before he is alone
PLOUGH = (525, 680)              # heels plough (scrape + gravel) + heavy breathing
DISC_CLOSE = (528, 628)          # his close-up: louder
DISC_HEEL_CRACKS = (540, 680, 14)  # rock cracking under DISCIPLINE's bracing heels, growing
TALENT_INTRO = (-28, 92, 10)     # TALENT's big confident yanks (from the loop pre-roll)
TALENT_CHUCKLE = 40              # easy chuckle before "TOO EASY." (55)
TALENT_YANKS = (100, 200, 30)    # still two-handed
TALENT_COCKY = (200, 630, 44)    # cocky one-handed tugs
TALENT_HEH = 659                 # smug "heh" before the mighty one-handed yank
TALENT_YANK = 665                # SNAP
TALENT_GLOAT = (735, 770, 798)   # quiet laughs under the silence (720-805)
LIP_CRACKS = (668, 672, 676)     # cracks growing
LIP_BREAK = 680
DISCIPLINE_HANGS = 692           # rope jolt
TAIL_DRAG = (692, 810)
HEARTS = (726, 750, 772, 790, 804)
CLIMB_BREATHS = tuple(range(724, 810, 12))  # hand-over-hand 722-810
STOMP = 810
STRUGGLE = (816, 872)
HEAVES = ((828, 0.3, "talent"), (842, -0.35, "left"), (852, 0.3, "talent"), (864, -0.35, "left"))  # rope snap/creak + grunts; 864 = the final, winning heave
MOTIV_HEEL_CRACKS = (818, 872, 7)
TALENT_HEEL_CRACKS = (826, 908, 7)
DISC_SLIP = (826, 834)           # gasp + scrape down the wall
HAUL = (862, 905)
OVERTHINKING_FALL = 878          # paper flutter from ~870
EXCUSES_DRAG = (872, 898)
EXCUSES_FALL = 898               # falling yelp
TALENT_DRAG = (880, 905)
TALENT_KNEEL = 905               # drops to his knees at the edge (thud)
DAWN = (872, 912)
CAPTION_1, CAP1 = "MOTIVATION COMES BACK", (925, 955)
CAPTION_2, CAP2 = "TO THOSE WHO NEVER LET GO.", (960, 995)
WHICH_ONE = 1005                 # the title flips to WHICH ONE ARE YOU?: soft whoosh + pop
LOOP_ROPE = (1050, 1080)
L, R = -0.3, 0.3
LINES = [  # (who, a, b, text) = tl.ts LINES
    ("talent", 55, 92, "TOO EASY."), ("motivation", 100, 140, "LET'S GO!"), ("motivation", 160, 200, "...THIS IS BORING."),
    ("excuses", 222, 262, "THE ROPE IS WET!"), ("excuses", 264, 300, "MY SHOES ARE BAD!"), ("overthinking", 305, 350, "WAIT. LET ME PLAN."),
    ("unfocused", 395, 440, "OOH, WHAT'S THAT?"), ("discipline", 545, 595, "ONE MORE STEP."), ("talent", 632, 668, "WATCH THIS."),
    ("discipline", 735, 780, "ONE MORE."), ("talent", 816, 846, "WHAT?!"), ("excuses", 872, 904, "IT'S NOT MY FAULT!"),
]
PANS = {"unfocused": -0.15, "discipline": -0.3, "motivation": -0.45, "overthinking": 0.15, "talent": 0.3, "excuses": 0.45}

# ------------------------------------------------------------------ port of tl.ts ropeShift (v4)
FILM = LEN
loopT = lambda t: t - FILM if t >= LOOP_AT else t
SHIFT = [[-40, 30], [0, 32], [30, 40], [60, 46], [90, 48], [180, -30], [240, 10], [300, -6], [375, -20], [470, -4], [525, 30],
         [630, 50], [668, 86], [692, 100], [810, 112], [818, 104], [832, 126], [846, 100], [856, 114], [872, 60], [890, 0], [908, -50],
         [925, -70], [1045, -70], [1075, 30], [1080, 32]]
def lin(k, t):
    if t <= k[0][0]: return k[0][1]
    for i in range(1, len(k)):
        if t <= k[i][0]:
            a, va = k[i - 1]; b, vb = k[i]; u = (t - a) / (b - a)
            return va + (vb - va) * (u * u * (3 - 2 * u))
    return k[-1][1]
ropeShift = lambda t: lin(SHIFT, loopT(t))

# ------------------------------------------------------------------ circular placement + helpers
big = np.zeros((2 * N, 2))
def P(sig, f, pan=0.0, g=1.0):
    """lay sig at frame f on the circular film buffer (wraps both ways)"""
    if sig.ndim == 1:
        l, r = (np.sqrt(1 - pan) if pan > 0 else 1.0), (np.sqrt(1 + pan) if pan < 0 else 1.0)
        sig = np.stack([sig * l, sig * r], 1)
    sig = sig[:N]
    i = int(round(f / FPS * SR)) % N
    big[i:i + len(sig)] += g * sig
def mix(*parts):
    n = max(len(x) for x in parts)
    return sum(np.pad(x, (0, n - len(x))) for x in parts)
def delay(x, sec): return np.pad(x, (int(sec * SR), 0))
def fade(x, a=0.01, b=0.05):
    n = len(x); t = tt(n); d = n / SR
    return x * np.minimum(1, t / max(a, 1e-4)) * np.clip((d - t) / max(b, 1e-4), 0, 1)
def fband(n, lo, hi, x=None):
    """circular (FFT) band-limited noise: no filter warm-up, loops seamlessly"""
    x = noise(n) if x is None else x
    X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR)
    m = (1 / np.sqrt(1 + (f / hi) ** 4)) * ((f / lo) ** 2 / (1 + (f / lo) ** 2) if lo > 0 else 1)
    return np.fft.irfft(X * m, n)
def verb(x, g=1.0, decay=0.9, taps=(0.043, 0.071, 0.113, 0.167, 0.241, 0.337, 0.461)):
    """cheap chasm reverb: lowpassed echo taps"""
    out = np.pad(x, (0, int((taps[-1] + 0.3) * SR)))
    for k, d in enumerate(taps):
        i = int(d * SR)
        out[i:i + len(x)] += lp(x, 3500 - 350 * k) * decay ** (k + 1) * 0.5
    return g * out
def distant(x, g=1.0): return g * verb(lp(x, 2200), 1.0, 0.8)

# ------------------------------------------------------------------ synths
def grunt(g=1.0, dur=0.22, f0=110):
    n = int(dur * SR); t = tt(n)
    return g * 0.35 * lp(noise(n) * (1 + np.sin(2 * np.pi * f0 * t)), 900) * np.sin(np.pi * t / dur)
def effort(g=1.0, dur=0.3, f0=120):
    """voiced strain: buzzy low saw through a vowel band + breath"""
    n = int(dur * SR); t = tt(n)
    ph = np.cumsum(f0 * (1 + 0.15 * np.sin(np.pi * t / dur)) * (1 + 0.02 * RG.standard_normal(n))) / SR
    v = bp(2 * (ph % 1) - 1, 300, 1400) * 0.25
    return g * mix(v * np.sin(np.pi * t / dur) ** 0.7, grunt(0.6, dur, f0))
def breath(g=1.0, dur=0.3, lo=400, hi=2500):
    n = int(dur * SR); t = tt(n)
    return g * 0.4 * hp(lp(noise(n), hi), lo) * np.sin(np.pi * t / dur) ** 2
def heavy_breath(g=1.0): return mix(breath(0.9 * g, 0.28, 300, 1800), delay(breath(0.7 * g, 0.36, 250, 1400), 0.32))
def strained(g=1.0): return mix(breath(0.5 * g, 0.22, 300, 1600), delay(effort(0.55 * g, 0.28, 135), 0.18), delay(breath(0.45 * g, 0.4, 250, 1200), 0.5))
def gasp(g=1.0, dur=0.45):
    n = int(dur * SR); t = tt(n)
    return g * 0.6 * hp(lp(noise(n), 3500), 600) * np.sin(np.pi * np.minimum(1, t / dur)) ** 1.5 * (1 + t / dur)
def sigh(g=1.0, dur=0.9):
    n = int(dur * SR); t = tt(n)
    v = bp(2 * ((np.cumsum(170 - 60 * t / dur) / SR) % 1) - 1, 300, 1100) * 0.06
    air = hp(lp(noise(n), 2000), 250) * (1 - t / dur) + hp(lp(noise(n), 1000), 250) * (t / dur)
    return g * (0.4 * air + v) * np.sin(np.pi * t / dur) ** 1.5

def yelp(g=1.0, f0=420, dur=0.3, fall=0.35):
    """short voiced cry: rising then falling pitch"""
    n = int(dur * SR); t = tt(n); u = t / dur
    f = f0 * (1 + 0.35 * np.sin(np.pi * u) - fall * u)
    v = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return g * 0.2 * (bp(v, 500, 2600) + 0.3 * hp(noise(n), 2000) * 0.2) * np.minimum(1, t / 0.015) * np.minimum(1, (dur - t) / 0.08)

def cloth(g=1.0, dur=0.16):
    n = int(dur * SR); t = tt(n)
    return g * 0.6 * bp(noise(n) * (0.4 + (RG.random(n) < 0.3)), 700, 5000) * np.minimum(1, t / 0.005) * np.exp(-t / (dur * 0.5))
def step(g=1.0): return mix(thud(0.18 * g), 0.5 * scrape(0.15 * g, 0.05))
def pebble(g=1.0, f0=None):
    n = int(0.05 * SR); t = tt(n); f0 = f0 or RG.uniform(1800, 5200)
    return g * (0.5 * np.sin(2 * np.pi * f0 * t) * np.exp(-t / 0.008) + 0.4 * bp(noise(n), 1500, 7000) * np.exp(-t / 0.004))
def gravel(dur, rate=120, g=1.0, attack=0.02, tail=0.4):
    """pouring gravel: Poisson pebble clicks + a gritty bed + a little low rumble"""
    n = int(dur * SR); y = np.zeros(n + int(0.06 * SR)); t = tt(n)
    e = lambda s: min(1, s / max(attack, 1e-3)) * min(1, max(0, (dur - s) / (tail * dur)))
    s = 0.0
    while s < dur:
        s += RG.exponential(1 / rate)
        if s >= dur: break
        p = pebble(RG.uniform(0.3, 1.0) * e(s)); i = int(s * SR); y[i:i + len(p)] += p
    bed = (bp(noise(n), 1200, 6000) * 0.12 + lp(noise(n), 260) * 0.35) * np.minimum(1, t / max(attack, 1e-3)) * np.clip((dur - t) / (tail * dur), 0, 1)
    y[:n] += bed
    return g * y
def rockscrape(g=1.0, dur=0.3):
    """shoe / heel grinding on rock: gritty band noise + crunches"""
    n = int(dur * SR); t = tt(n)
    x = bp(noise(n), 500, 4000) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 23 * t))) + 0.6 * hp(noise(n) * (RG.random(n) < 0.04), 1500)
    return g * 0.5 * x * np.minimum(1, t / 0.02) * np.minimum(1, (dur - t) / 0.08)
def plough(g=1.0, dur=0.35): return mix(rockscrape(g, dur), 0.6 * gravel(dur + 0.1, 70, 0.7 * g, 0.03, 0.5))
def drag(dur, g=1.0):
    """a body dragged across rock: low grind + scuffs"""
    n = int(dur * SR); t = tt(n)
    x = lp(noise(n), 700) * 0.6 + bp(noise(n), 900, 3500) * (0.4 + 0.6 * (np.sin(2 * np.pi * 3.1 * t) > 0.3)) * 0.35
    return g * fade(x, 0.08, 0.15)
def creak(dur, g=1.0, f0=70):
    n = int(dur * SR); t = tt(n)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f0 + 20 * np.sin(2 * np.pi * 1.3 * t)) / SR))
    return g * 0.14 * bp(x, 200, 1800) * (0.7 + 0.3 * RG.random(n)) * np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.15)
def fibre(dur, g=1.0, rate=180):
    """rope fibres straining: dense stick-slip ticks in a woody band"""
    n = int(dur * SR); t = tt(n)
    imp = (RG.random(n) < rate / SR) * RG.uniform(0.3, 1, n)
    return g * 1.6 * bp(imp, 400, 2600) * np.minimum(1, t / 0.05) * np.minimum(1, (dur - t) / 0.1)
def rope_snap(g=1.0):
    """rope whipping taut: broadband crack + whistle down + low string thrum"""
    n = int(0.9 * SR); t = tt(n)
    crk = bp(noise(n), 1200, 9000) * np.exp(-t / 0.006) * 1.3
    zip_ = 0.18 * np.sin(2 * np.pi * np.cumsum(3800 * np.exp(-t / 0.05) + 500) / SR) * np.exp(-t / 0.05)
    thr = 0.45 * np.sin(2 * np.pi * np.cumsum(92 + 30 * np.exp(-t / 0.05)) / SR) * np.exp(-t / 0.25) * (1 + 0.3 * np.sin(2 * np.pi * 7 * t))
    return g * mix(crk + zip_ + thr, 0.8 * fibre(0.35, 0.8, 900), 0.4 * thud(0.6))
def yank(g=1.0, pan=0.0, voice=True, f0=120):
    """one pull on the rope: fibre stretch + a grunt"""
    parts = [fibre(0.25, 0.7 * g, 300), creak(0.3, 0.6 * g, 60 + 30 * RG.random())]
    if voice: parts.append(effort(0.8 * g, 0.24, f0))
    return mix(*parts)
def heart(g=1.0): return mix(thud(0.6 * g), delay(thud(0.35 * g), 0.15))


def fall(dur, g=1.0, hi=3000, lo=500):
    """air rushing past a falling body, going away: cutoff and level both drop"""
    n = int(dur * SR); t = tt(n); u = t / dur
    x = lp(noise(n), hi) * (1 - u) + lp(noise(n), lo) * u
    return g * 0.5 * x * np.minimum(1, t / 0.06) * (1 - u) ** 1.6
def airrush(dur, g=1.0, up=True):
    n = int(dur * SR); t = tt(n); u = t / dur if up else 1 - t / dur
    return g * 0.5 * (lp(noise(n), 900) * (1 - u) + lp(noise(n), 4500) * u) * np.sin(np.pi * t / dur) ** 1.5
def flutter(dur, g=1.0):
    """clipboard paper flapping"""
    n = int(dur * SR); t = tt(n)
    gate = (0.5 + 0.5 * np.sin(2 * np.pi * (18 + 6 * np.sin(2 * np.pi * 1.7 * t)) * t)) ** 3
    return g * 0.5 * bp(noise(n), 900, 6000) * gate * np.minimum(1, t / 0.05) * (1 - t / dur) ** 1.2
def rock_crack(g=1.0):
    n = int(0.8 * SR); t = tt(n)
    snap = bp(noise(n), 900, 7000) * np.exp(-t / 0.012) * 1.2 + bp(noise(n), 150, 900) * np.exp(-t / 0.08) * 0.8
    return g * mix(snap, boom(0.5, 0.9), delay(gravel(0.5, 90, 0.6, 0.01, 0.6), 0.03))
def lip_break(g=1.0):
    return g * mix(rock_crack(1.2), delay(boom(0.6, 1.3), 0.03), delay(gravel(1.2, 160, 0.9, 0.02, 0.7), 0.05), delay(thud(0.7), 0.08))
def keytick(g=1.0):
    n = int(0.04 * SR); t = tt(n)
    return g * (0.45 * hp(noise(n), 2500) * np.exp(-t / 0.004) + 0.25 * np.sin(2 * np.pi * 1900 * t) * np.exp(-t / 0.008) + 0.25 * np.sin(2 * np.pi * 180 * t) * np.exp(-t / 0.012))
def warm_impact(g=1.0):
    n = int(2.2 * SR); t = tt(n)
    sub = 0.5 * np.sin(2 * np.pi * (52 + 30 * np.exp(-t / 0.08)) * t) * np.exp(-t / 0.7)
    return g * mix(boom(0.9, 2.0), thud(1.0), sub)
def speech(who, text, g=1.0):
    """wordless speech pops: one blip per word, character voice by speaker"""
    words = [w for w in text.replace("...", " ").split() if w]
    out = []
    for k, w in enumerate(words):
        d = 0.07 + 0.025 * min(len(w), 6)
        if who == "talent":  # big gruff confident voice
            n = int(d * SR); tm = tt(n); v = np.sign(np.sin(2 * np.pi * np.cumsum(150 + 40 * np.sin(np.pi * tm / d)) / SR))
            blip = mix(0.25 * bp(v, 300, 2200) * np.sin(np.pi * tm / d) ** 0.5, pop(0.4), note(311, 0.1, 0.25))
            gap = 0.13
        elif who == "excuses":  # whiny: nasal, pitch sagging on every word
            dd = d + 0.05; n = int(dd * SR); tm = tt(n)
            v = 2 * ((np.cumsum(260 - 90 * tm / dd) / SR) % 1) - 1
            blip = mix(0.2 * bp(v, 700, 2600) * np.sin(np.pi * tm / dd) ** 1.2, pop(0.3))
            gap = 0.16
        else:
            f0 = {"motivation": 1.1, "discipline": 0.8, "unfocused": 1.3, "overthinking": 1.0}[who]
            n = int(0.12 * SR); tm = tt(n)
            blip = mix(pop(0.45), 0.08 * np.sin(2 * np.pi * np.cumsum(f0 * (520 - 180 * tm / 0.12)) / SR) * env(n, 0.002, 0.05, 4))
            gap = 0.11 if who == "overthinking" else 0.14
        out.append(delay(blip, k * gap))
    return g * mix(*out)
def chuckle(g=1.0, dur=0.55):
    """easy low 'heh-heh-heh': a gated low voiced buzz + breath"""
    n = int(dur * SR); t = tt(n)
    f = 135 + 20 * np.sin(2 * np.pi * 2.5 * t)
    x = 2 * ((np.cumsum(f) / SR) % 1) - 1
    gate = np.maximum(0, np.sin(2 * np.pi * 5.5 * t)) ** 1.5
    return g * 0.3 * (bp(x, 250, 1500) + 0.4 * hp(lp(noise(n), 2500), 500)) * gate * np.minimum(1, (dur - t) / 0.12)
def heh(g=1.0): return mix(chuckle(g, 0.2), 0.5 * breath(0.6 * g, 0.15, 600, 3000))
def crunch_(g=1.0):
    n = int(0.12 * SR)
    return g * 0.6 * hp(noise(n) * (RG.random(n) < 0.15), 2000) * np.exp(-tt(n) / 0.05)
def heelcrack(g=1.0):
    """rock cracking under a bracing heel: dry snap + crunch + chips skittering"""
    n = int(0.25 * SR); t = tt(n)
    snap = bp(noise(n), 1500, 8000) * np.exp(-t / 0.006) * 1.1 + bp(noise(n), 200, 1200) * np.exp(-t / 0.03) * 0.6
    chips = mix(*[delay(pebble(RG.uniform(0.3, 0.7)), RG.uniform(0.02, 0.18)) for _ in range(3)])
    return g * mix(snap, 0.5 * crunch_(0.8), chips)
def scoff(g=1.0):
    """complaining 'pfff... ugh': a lip burst of air, then a low voiced grumble"""
    n = int(0.25 * SR); t = tt(n)
    puff = hp(lp(noise(n), 3000), 600) * np.exp(-t / 0.07) * 0.5
    return g * mix(puff, delay(effort(0.7, 0.3, 105), 0.18))
def ooh(g=1.0, dur=0.5):
    """curious rising 'ooh'"""
    n = int(dur * SR); t = tt(n)
    f = 260 + 140 * (t / dur) ** 0.7
    v = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return g * 0.22 * bp(v, 250, 900) * np.sin(np.pi * t / dur) ** 1.2
def scribble(dur, g=1.0):
    """pencil on paper: gated scratchy strokes"""
    n = int(dur * SR); t = tt(n)
    gate = (np.sin(2 * np.pi * (5.5 + 2 * np.sin(2 * np.pi * 0.9 * t)) * t) > -0.2).astype(float)
    return g * 0.3 * bp(noise(n), 2200, 8000) * lp(gate, 60) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 31 * t))) * np.minimum(1, t / 0.03) * np.minimum(1, (dur - t) / 0.05)
def firefly(dur, g=1.0):
    """tiny magical firefly: a soft wing buzz + high twinkles"""
    n = int(dur * SR); t = tt(n)
    buzz = 0.05 * np.sin(2 * np.pi * np.cumsum(210 + 25 * np.sin(2 * np.pi * 2.3 * t)) / SR) * (0.6 + 0.4 * np.sin(2 * np.pi * 37 * t))
    tw = np.zeros(n + int(0.4 * SR)); s = 0.0
    while s < dur:
        s += RG.exponential(1 / 7)
        if s >= dur: break
        m = int(0.35 * SR); tm = tt(m); f0 = RG.choice([2794, 3136, 3520, 4186, 4699, 5274])
        tw[int(s * SR):int(s * SR) + m] += 0.07 * RG.uniform(0.5, 1) * np.sin(2 * np.pi * f0 * tm) * np.exp(-tm / 0.09)
    shim = 0.03 * bp(noise(n), 5000, 11000) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t)) ** 2
    return g * fade(buzz + tw[:n] + shim, 0.4, 0.5)


# ------------------------------------------------------------------ BED: low cold wind over the chasm (circular), stronger in the music-less intro, quieter in the silence
t_all = tt(N); T = N / SR
def per(*ks): return sum(a * np.sin(2 * np.pi * k * t_all / T + p) for k, a, p in ks)  # periodic over the film
gust = 0.75 + per((4, 0.15, 0.3), (9, 0.08, 1.1), (17, 0.05, 2.0))
WIND_K = [[0, 1.25], [180, 1.2], [230, 1.0], [478, 1.0], [495, 1.4], [525, 1.25], [540, 1.0], [710, 1.0], [725, 0.42], [808, 0.42],
          [814, 0.95], [840, 1.0], [880, 1.15], [912, 0.9], [940, 0.8], [1045, 0.85], [1080, 1.25]]
wk = np.interp(t_all * FPS, [k[0] for k in WIND_K], [k[1] for k in WIND_K])
low = fband(N, 25, 260) * 2.2 + fband(N, 120, 520) * 0.6
howl = fband(N, 500, 900) * (0.35 + per((6, 0.25, 0.7), (13, 0.15, 0.2)))
BED = 0.15 * (low * gust + 0.22 * howl * gust) * wk
P(np.stack([BED + 0.04 * fband(N, 30, 300), BED * 0.95 + 0.04 * fband(N, 30, 300)], 1), 0)

# ------------------------------------------------------------------ ROPE: continuous strain texture following |d ropeShift / dt| (+ a floor: it is always taut)
fr = np.arange(LEN + 1)
v = np.array([abs(ropeShift(f + 0.5) - ropeShift(f - 0.5)) for f in fr])
v[v > 15] = 0  # ignore the pre-roll reset jump at LOOP_AT
v[-1] = v[0]
vs = np.interp(t_all * FPS, fr, np.minimum(v / 2.0, 1.0))
taut = np.interp(t_all * FPS, [0, 230, 260, 1050, 1080], [1.0, 1.0, 0.45, 0.45, 1.0])  # tense floor while there is no music
imp = (RG.random(N) < (60 + 500 * vs + 120 * taut) / SR) * RG.uniform(0.2, 1, N)
STRAIN = 0.8 * fband(N, 350, 2400, imp) * (0.15 + 0.25 * taut + vs)
P(STRAIN, 0, 0.0)
for f in (0, 30, 60, 90, 180, 240, 300, 375, 470, 525, 630, 668, 692, 818, 832, 846, 856, 872, 890, 908, 925):
    P(creak(0.6, 0.55, 55 + (f % 40)), f - 4, 0.0)

# ------------------------------------------------------------------ INTRO (no music): six pullers straining, staggered grunts, low pulse
for k, f in enumerate(range(INTRO[0], INTRO[1], 7)):
    who = ["discipline", "motivation", "excuses", "unfocused", "overthinking"][k % 5]
    P(yank(0.8, voice=True, f0={"motivation": 150, "discipline": 115, "unfocused": 165, "overthinking": 135, "excuses": 125}[who]), f, PANS[who])
for f in range(PULSE[0], PULSE[1], PULSE_EVERY):
    g = 1.0 if f < 150 else max(0.0, 1 - (f - 150) / (PULSE[1] - 150))
    n = int(0.5 * SR); tm = tt(n)
    P(g * 0.55 * np.sin(2 * np.pi * np.cumsum(48 + 25 * np.exp(-tm / 0.05)) / SR) * np.exp(-tm / 0.18), f, 0.0)
    P(g * 0.3 * np.sin(2 * np.pi * np.cumsum(46 + 20 * np.exp(-tm / 0.05)) / SR) * np.exp(-tm / 0.15), f + 5, 0.0)
P(airrush(1.2, 0.35, up=False), 0, 0.0)
P(mix(yank(1.2, voice=True, f0=90), rope_snap(0.4)), 0, 0.3)  # frame 0: the rope jerks taut under TALENT's heave

# ------------------------------------------------------------------ speech pops (HUD lines)
for who, a, b, text in LINES:
    g = 0.55 if (who == "discipline" and a >= SILENCE[0]) else 1.0
    P(speech(who, text, 1.6 * g), a + 2, PANS[who])

# ------------------------------------------------------------------ MOTIVATION: burst yanks, slows, sighs, lets go, walks back, sits
for k, f in enumerate(range(MOTIV_BURST[0], MOTIV_BURST[1], 9)):
    P(yank(1.5 - 0.5 * (f > 150), voice=True, f0=150 + 10 * (k % 3)), f, -0.45)
P(sigh(1.5), MOTIV_SIGH, -0.45)
P(mix(fibre(0.3, 0.5, 500), creak(0.4, 0.5), cloth(0.5)), MOTIV_LETGO, -0.4)
for k, f in enumerate(range(MOTIV_WALK[0] + 4, MOTIV_WALK[1] - 4, 8)):
    P(step(1.0), f, -0.45 - 0.05 * (k % 2))
P(mix(thud(0.45), rockscrape(0.35, 0.15)), MOTIV_WALK[1], -0.5)  # slumps onto the rock

# ------------------------------------------------------------------ DISCIPLINE: silent pulls, then alone: heels plough + heavy breathing (louder in his close-up)
a, b, s = DISC_PULLS
for f in range(a + 10, b, s): P(yank(0.9, voice=False), f, -0.3)
for f in range(PLOUGH[0], PLOUGH[1], 11):
    close = DISC_CLOSE[0] <= f < DISC_CLOSE[1]
    P(plough(1.05 if close else 0.75, 0.33), f, -0.3)
for f in range(PLOUGH[0] + 4, PLOUGH[1], 17):
    close = DISC_CLOSE[0] <= f < DISC_CLOSE[1]
    P(mix(heavy_breath(1.0 if close else 0.7), delay(effort(0.5 if close else 0.3, 0.25, 115), 0.1)), f, -0.3)
a, b, st = DISC_HEEL_CRACKS
for f in range(a, b, st): P(heelcrack(0.3 + 0.8 * (f - a) / (b - a)), f + 3, -0.3)

# ------------------------------------------------------------------ UNFOCUSED: firefly shimmer following the camera, "ooh", lets go, steps off at 480 (yelp + fall, NO impact)
for f in range(INTRO[1], UNFOCUSED_LETGO, 40): P(yank(0.5, voice=False), f, -0.15)
ff = firefly(fs(FIREFLY[1] - FIREFLY[0]), 1.0)
ffe = np.interp(np.arange(len(ff)) / SR * FPS + FIREFLY[0], [FIREFLY[0], FIREFLY[0] + 15, 478, 500, FIREFLY[1]], [0, 1.0, 1.0, 0.55, 0])
ff = ff * ffe
seg = int(fs(5) * SR)
for k in range(0, len(ff), seg):  # pan drifts: by his face, then out over the chasm (centre) as it drifts away
    f = FIREFLY[0] + k / SR * FPS
    pan = float(np.interp(f, [FIREFLY[0], 445, 480, FIREFLY[1]], [-0.05, -0.1, 0.05, 0.1]))
    x = ff[k:k + seg].copy(); x[:64] *= np.linspace(0, 1, min(64, len(x))); x[-64:] *= np.linspace(1, 0, min(64, len(x)))
    # crossfaded segments (64-sample ramps) so the pan steps do not click
    P(x, f, pan)
P(ooh(1.3), OOH, -0.15)
P(mix(fibre(0.25, 0.4, 400), cloth(0.5)), 400, -0.15)            # one hand off to point
P(mix(fibre(0.35, 0.6, 500), creak(0.4, 0.45), cloth(0.6)), UNFOCUSED_LETGO, -0.15)
for f in (452, 460, 468, 476): P(step(0.6), f, -0.1)
P(rockscrape(0.7, 0.2), UNFOCUSED_STEP_OFF, -0.05)
P(yelp(1.0, 520, 0.28), UNFOCUSED_STEP_OFF + 2, -0.05)
P(fall(fs(UNFOCUSED_FALL[1] - UNFOCUSED_FALL[0]) + 0.4, 0.9), UNFOCUSED_STEP_OFF + 1, 0.0)

# ------------------------------------------------------------------ EXCUSES: one-handed tugs, scoffs + wipe, dragged at the drop, "IT'S NOT MY FAULT!", falls at 898
for f in range(INTRO[1], 222, 36): P(yank(0.6, voice=False), f, 0.45)
for f in range(300, EXCUSES_DRAG[0], 52): P(yank(0.4, voice=False), f, 0.45)
for f in EXCUSES_SCOFF: P(scoff(1.3), f - 4, 0.45)
P(mix(cloth(0.8, 0.3), delay(cloth(0.6, 0.25), 0.2)), EXCUSES_WIPE, 0.45)
P(mix(step(0.4), rockscrape(0.4, 0.15)), 270, 0.45)              # taps his bad shoes
P(drag(fs(EXCUSES_DRAG[1] - EXCUSES_DRAG[0]), 0.7), EXCUSES_DRAG[0], 0.4)
P(mix(rockscrape(0.6, 0.2), gravel(0.5, 120, 0.6, 0.02, 0.6)), EXCUSES_FALL, 0.2)
P(yelp(1.0, 360, 0.4, 0.55), EXCUSES_FALL + 1, 0.2)
P(fall(1.3, 0.6, 2400, 400), EXCUSES_FALL + 2, 0.15)

# ------------------------------------------------------------------ OVERTHINKING: one-handed pulls, the plan, scribbles, falls at the drop with the clipboard
for f in range(INTRO[1], 305, 40): P(yank(0.7, voice=False), f, 0.15)
for f in range(380, OVERTHINKING_FALL - 20, 48): P(yank(0.4, voice=False), f, 0.15)
P(mix(fibre(0.25, 0.4, 400), cloth(0.6), delay(clunk(0.12), 0.1)), PLAN_POP - 2, 0.15)  # one hand off, clipboard up
P(scribble(fs(SKETCH[1] - SKETCH[0]), 1.0), SKETCH[0], 0.15)
for f in SCRIBBLE_BURSTS: P(scribble(0.7, 0.8 if not (SILENCE[0] <= f < SILENCE[1]) else 0.4), f, 0.15)
P(scribble(0.5, 0.6), OVERTHINKING_FALL - 16, 0.15)
P(mix(drag(0.5, 0.5), flutter(1.4, 0.8)), OVERTHINKING_FALL - 8, 0.15)
P(yelp(0.8, 460, 0.3, 0.5), OVERTHINKING_FALL, 0.1)
P(fall(1.3, 0.6, 2600, 450), OVERTHINKING_FALL + 2, 0.1)

# ------------------------------------------------------------------ TALENT: big confident yanks + chuckle, cocky one-handed tugs, smug "heh" + mighty yank 665, quiet laughs in the silence
a, b, st = TALENT_INTRO
for k, f in enumerate(range(a, b, st)): P(yank(1.3, voice=True, f0=88 + 4 * (k % 2)), f, R)
P(chuckle(1.1), TALENT_CHUCKLE, R)
a, b, st = TALENT_YANKS
for f in range(a, b, st): P(yank(0.9, voice=True, f0=92), f, R)
a, b, st = TALENT_COCKY
for f in range(a, b, st): P(yank(0.55, voice=False), f, R)
P(heh(1.2), TALENT_HEH, R)
P(mix(rope_snap(1.3), effort(1.4, 0.35, 85), fibre(0.4, 0.8, 600)), TALENT_YANK, 0.25)
for f in TALENT_GLOAT: P(chuckle(0.45), f, R)

# ------------------------------------------------------------------ the lip: cracks, breaks at 680, DISCIPLINE goes over and hangs (rope jolt 692)
for k, f in enumerate(LIP_CRACKS): P(mix(crack(0.25 + 0.15 * k), pebble(0.5)), f, -0.25)
P(lip_break(1.1), LIP_BREAK, -0.25)
P(gasp(1.0, 0.4), LIP_BREAK + 2, -0.3)
P(distant(gravel(1.5, 110, 0.7, 0.05, 0.6), 1.0), LIP_BREAK + 8, -0.1)  # rubble falling toward the spikes
P(mix(rope_snap(0.8), effort(0.9, 0.3, 120), cloth(0.6)), DISCIPLINE_HANGS, -0.25)

# ------------------------------------------------------------------ SILENCE 720-810: heartbeat, the rope tail dragging, pebbles, strained climbing breaths
for f in HEARTS: P(heart(0.85 if f < 800 else 1.0), f, 0.0)
P(0.5 * drag(fs(TAIL_DRAG[1] - TAIL_DRAG[0]), 0.6), TAIL_DRAG[0], -0.35)
P(fibre(fs(TAIL_DRAG[1] - TAIL_DRAG[0]), 0.25, 60), TAIL_DRAG[0], -0.35)
for f in (705, 731, 746, 761, 777, 796): P(pebble(0.35), f, -0.3 + 0.05 * (f % 3))
for f in (712, 765): P(distant(pebble(0.4, 2800), 0.8), f, -0.1)
for f in CLIMB_BREATHS: P(mix(strained(0.6), creak(0.35, 0.25, 75)), f, -0.25)

# ------------------------------------------------------------------ DROP 810: impact, stomp, heave, SNAP taut
P(warm_impact(1.0), STOMP, 0.0)
P(mix(thud(1.2), rockscrape(1.0, 0.25), gravel(0.5, 160, 0.8, 0.01, 0.6)), STOMP, -0.45)
P(effort(1.4, 0.45, 100), STOMP + 2, -0.45)
P(rope_snap(1.2), STOMP + 4, -0.3)
# ------------------------------------------------------------------ STRUGGLE 816-872: heaves back and forth, rock cracking under heels, DISCIPLINE slips
P(mix(cloth(0.8), fibre(0.3, 0.7, 600)), 820, R)               # TALENT grabs with both hands
for f, pan, side in HEAVES:
    final = f == HEAVES[-1][0]
    P(mix(rope_snap(1.0 if final else 0.8), creak(0.6, 0.8, 55 + f % 30), fibre(0.5, 0.9, 700)), f, pan)
    if side == "talent":
        P(effort(1.3, 0.45, 85), f - 1, 0.3)
        P(effort(0.7, 0.35, 140), f + 3, -0.4)                     # the left strains against it
    else:
        P(mix(effort(1.3 if final else 1.15, 0.45, 145), delay(effort(1.0, 0.4, 115), 0.05)), f - 1, -0.4)  # MOTIVATION + DISCIPLINE
        P(effort(0.8, 0.35, 88), f + 3, 0.3)
        if final: P(mix(boom(0.6, 1.2), whoosh(0.5, 0.4, 1500)), f, -0.2)
a, b, st = MOTIV_HEEL_CRACKS
for f in range(a, b, st): P(heelcrack(0.8), f, -0.45)
a, b, st = TALENT_HEEL_CRACKS
for f in range(a, b, st): P(heelcrack(0.75 if f < 880 else 1.0), f + 3, 0.3 if f < 880 else 0.15)
P(gasp(1.0, 0.4), DISC_SLIP[0], -0.25)
P(mix(rockscrape(1.0, fs(DISC_SLIP[1] - DISC_SLIP[0]) + 0.1), gravel(0.6, 140, 0.6, 0.02, 0.6)), DISC_SLIP[0] + 1, -0.25)
P(mix(thud(0.4), rockscrape(0.5, 0.15)), DISC_SLIP[1] + 2, -0.25)  # braces his feet on the wall
# ------------------------------------------------------------------ the left wins: haul, TALENT dragged to the edge and drops to his knees, dawn
for k, f in enumerate(range(HAUL[0], HAUL[1], 8)):
    P(mix(effort(0.9, 0.28, 110 + 15 * (k % 2)), rockscrape(0.6, 0.25), fibre(0.25, 0.5, 400)), f, -0.35)
P(mix(thud(0.5), rockscrape(0.6, 0.3)), HAUL[1], -0.3)        # over the edge, feet on rock
P(heavy_breath(0.8), HAUL[1] + 6, -0.3)
P(drag(fs(TALENT_DRAG[1] - TALENT_DRAG[0]), 0.7), TALENT_DRAG[0], 0.15)
for f in range(TALENT_DRAG[0] + 2, TALENT_DRAG[1], 9): P(effort(1.0, 0.3, 84), f, 0.15)
P(mix(thud(1.0), rockscrape(0.6, 0.2), gravel(0.4, 100, 0.5, 0.01, 0.6)), TALENT_KNEEL, 0.15)
P(mix(heavy_breath(0.9), delay(heavy_breath(0.6), 0.8)), TALENT_KNEEL + 6, 0.15)
P(swell(fs(DAWN[1] - DAWN[0]) + 1.0, 0.45), DAWN[0], 0.0)
P(chime(0.6, 1568), DAWN[0] + 8, -0.2)
P(note(2093, 0.22, 1.8), DAWN[0] + 20, -0.2)
P(note(2637, 0.14, 1.6), DAWN[0] + 34, -0.1)

# ------------------------------------------------------------------ typed captions (one tick per non-space character, at its typing position)
for text, (a, b) in ((CAPTION_1, CAP1), (CAPTION_2, CAP2)):
    for k, ch in enumerate(text):
        if ch != " ": P(keytick(0.8), a + k * (b - a) / len(text), 0.0)

P(mix(whoosh(0.3, 0.35, 3000), delay(pop(0.6), 0.12), delay(note(1568, 0.1, 0.6), 0.12)), WHICH_ONE - 4, 0.0)

# ------------------------------------------------------------------ LOOP pre-roll 1050-1080: the INTRO grunts/pulse/creak already start at -30 (they wrap here);
# the rope re-tensions as everyone grabs it again
P(mix(creak(0.9, 0.6, 60), fibre(0.9, 0.5, 250)), LOOP_ROPE[0] + 2, 0.0)

# ------------------------------------------------------------------ fold the circular buffer + master
sfx = big[:N] + big[N:]


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


out = master(sfx)
sf.write(OUT / "sfx_only.wav", out.astype(np.float32), SR, subtype="PCM_24")
pk = np.max(np.abs(out)); rms = np.sqrt(np.mean(out ** 2))
w = lambda a, b: 20 * np.log10(np.sqrt(np.mean(out[int(a / FPS * SR):int(b / FPS * SR)] ** 2)) + 1e-12)
print(f"sfx_only.wav {N / SR:.3f}s ({N / SR * FPS:.1f} frames), peak {20 * np.log10(pk):.1f} dBFS, RMS {20 * np.log10(rms):.1f} dBFS")
print(f"RMS by section: intro 0-210 {w(0, 210):.1f} | 210-720 {w(210, 720):.1f} | silence 720-810 {w(720, 810):.1f} | drop+struggle 810-912 {w(810, 912):.1f} | 912-1080 {w(912, 1080):.1f}")
print(f"seam: last sample {out[-1]}, first sample {out[0]}")
