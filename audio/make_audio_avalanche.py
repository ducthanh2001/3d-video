"""SFX for "WHO SURVIVES TO THE TOP?" v8 (src/episodes/avalanche, FILM frames read from tl.ts = 1215 = 40.5 s). FUNK UNIVERSO is laid by the
user from 0:00 (its drop lands at 20 s = frame 600 = the SMASH); near-silence 575-600. FILM-1 loops to 0: every cue is laid on a CIRCULAR
buffer (anything past the end wraps to the start, negative frames wrap to the end) and the beds are filtered circularly (FFT), so the seam is
sample-exact. Frame 0 is a SHOCK (the cornice cracks), so the loop pre-roll 1200-1214 is wind only, with a small breath-in dip before the crack.
The keyframe tables (FILM, LOOP_AT, SPOT, sBall, rBall, climbS, climbM, LINES, cam KEYS) are READ from tl.ts / cam.ts at run time, so pans,
the ball's rotation thumps, its shelf/lip bounces and the carabiner clicks follow the picture; the cue frames below are the v8 beats.
usage: .venv/Scripts/python.exe audio/make_audio_avalanche.py -> audio/avalanche/sfx_only.wav"""
import json
import pathlib
import re

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: note, thud, clang, crack, scrape, chime, swell, wave, hiss, whoosh, boom, clunk, pop, slap, put, fs, tt, lp, hp, bp, noise, env, db...
OUT = HERE / "avalanche"
OUT.mkdir(exist_ok=True)

# ------------------------------------------------------------------ read the contract (tl.ts / cam.ts v8)
EP = HERE.parent / "src" / "episodes" / "avalanche"
TL = (EP / "tl.ts").read_text(encoding="utf-8"); CAMTS = (EP / "cam.ts").read_text(encoding="utf-8")
num = lambda name: int(re.search(rf"export const {name} = (\d+);", TL).group(1))
def keys_of(name):
    return json.loads(re.search(rf"export const {name} = \(t: number\) => linL\((\[\[.*?\]\]), loopT", TL, re.S).group(1))
LEN = num("FILM")
LOOP_AT = num("LOOP_AT")
SPOT = {k: int(v) for k, v in re.findall(r"(\w+): (\d+)", re.search(r"export const SPOT[^=]*= \{(.*?)\}", TL).group(1))}
SBALL, RBALL, CLIMB_D, CLIMB_M = keys_of("sBall"), keys_of("rBall"), keys_of("climbS"), keys_of("climbM")
_kb = CAMTS[CAMTS.index("const KEYS"):CAMTS.index("];", CAMTS.index("const KEYS"))]
CAMK = [[float(x) for x in m] for m in re.findall(r"^\s*\[(-?[\d.]+), (-?[\d.]+), (-?[\d.]+), ([\d.]+)\],", _kb, re.M)]
TL_LINES = [(w, int(a), int(b), txt) for w, a, b, txt in re.findall(r'\{ who: "(\w+)", a: (\d+), b: (\d+), text: "(.*?)"', TL)]
N = int(round(SR * LEN / FPS))
RG = np.random.default_rng(LEN)

# ------------------------------------------------------------------ integrator-tunable cue frames (v8 beats)
DROP = 600
SILENCE = (575, 600)
CRACK = 0                        # the cornice on top of the serac cracks: "RAC!" + deep crunch 0-8
CRACK_2 = 4
CORNICE_OFF = 10
BALL_LAND = 15                   # it lands and starts rolling (rumble 15-600)
BALL_CUTS = ((280, 300), (460, 480))  # cut UP to the ball: rumble close + LOUD
THUMP_PX = 60                    # a rotation thump every THUMP_PX of roll (lumpy snowball: a steady ~2 thumps/s at ~4 px/f)
FEAR_TREE_CREAKS = (130, 158, 184)
HARNESS = (204, 214)             # strap pulled tight, buckle clacks
DISC_CLIP = 240                  # CLIPS 47
OT_PEBBLES = 322                 # he looks down: pebbles skitter away below him
OT_RECOIL = 330
MOTIV_FIST = 393
MOTIV_RUSH = (405, 450, 5)       # rushes up a stretch (climbM 3300 -> 3230)
TALENT_THUMB = 496
TALENT_FAST = (545, 600, 3)      # climbs FAST up a stretch
TENSION_HEARTS = (578, 589, 597)
SMASH = 600                      # the biggest hit: impact + ice shatter + TALENT's short yell
CHUNKS = (600, 1020)             # chunk thuds/rattles, big -> small
HITS = ((628, "overthinking", "body"), (665, "fear", "tree"), (740, "discipline", "arm"), (848, "motivation", "head"))
CLIMB = (690, 1050)              # continuous climb (both): crampons, effort, breathing
HAND_CLOSE = (760, 800)          # DISCIPLINE's bleeding hand gripping rock ("KEEP GOING." 766)
M_FALL = (848, 856)              # MOTIVATION hit -> FALLS: scream + scrape whoosh + gear rattle
M_HANGS = (856, 882)             # then hangs by one hand ("I CAN'T..." 852)
D_STILL = (846, 900)             # DISCIPLINE stationary (braces, reaches down, hauls)
GRAB = 882                       # DISCIPLINE grabs his hand
HAUL = (884, 900, 6)             # haul grunts ("ONE MORE." 885)
OVER_LIP_D = (1055, 1075)        # DISCIPLINE pulls over the lip onto the shelf
OVER_LIP_M = (1100, 1112)        # MOTIVATION pulls over
SHELF_STEPS = (1078, 1106, 6)    # DISCIPLINE walks to the trophy
TROPHY = (1108, 1136)            # they LIFT the trophy: grip, lift, metallic ring + cheer + swell
TROPHY_GRIP = 1118
TROPHY_UP = 1128                 # raised overhead: the ring
DAWN = (900, 1080)
CHIMES = (1130, 1138, 1146)
CAPTION_1, CAP1 = "TALENT STARTED FAST.", (1132, 1158)
CAPTION_2, CAP2 = "DISCIPLINE FINISHED.", (1160, 1186)
WHICH_ONE = 1190
PREROLL_DIP = (1204, 1214)       # wind dips (breath-in) before the crack at 0
MOOD = {("fear", 116): "panicked", ("discipline", 222): "calm", ("overthinking", 306): "anxious", ("motivation", 391): "hyped",
        ("talent", 488): "shout", ("fear", 650): "panicked", ("discipline", 766): "determined", ("motivation", 852): "weak",
        ("discipline", 885): "strained"}
LINES = [(w, a, b, txt, MOOD.get((w, a), "calm")) for w, a, b, txt in TL_LINES]

# ------------------------------------------------------------------ ports of tl.ts geometry / cam.ts camAt (for pans)
FILM = LEN
loopT = lambda t: t - FILM if t >= LOOP_AT else t
SUMMIT = (1300.0, 400.0); A_ = np.radians(55); DX, DY = -np.cos(A_), np.sin(A_); OUTX = -np.sin(A_)
S1, SW = 1800, 400
P1 = (SUMMIT[0] + DX * S1, SUMMIT[1] + DY * S1); P2 = (P1[0] - SW, P1[1])
def surf_x(s):
    if s <= S1: return SUMMIT[0] + DX * s
    if s <= S1 + SW: return P1[0] - (s - S1)
    return P2[0] + DX * (s - S1 - SW)
ANCHORS_S = [4180 - i * 110 for i in range(18) if 4180 - i * 110 > S1 + SW + 20]
def linL(k, t): return float(np.interp(t, [a for a, _ in k], [b for _, b in k]))
sBall = lambda t: linL(SBALL, loopT(t)); rBall = lambda t: linL(RBALL, loopT(t))
climbS = lambda t: linL(CLIMB_D, loopT(t)); climbM = lambda t: linL(CLIMB_M, loopT(t))
def clipsAt(t):
    tt_ = loopT(t)
    if tt_ < 240: return 46
    if tt_ < 690: return 47
    s = climbS(tt_)
    return 47 + sum(1 for a in ANCHORS_S if s - 10 <= a < 4060)
CLIP_FRAMES = [f for f in range(1, LOOP_AT) if clipsAt(f) > clipsAt(f - 1)]  # carabiner CLICKS
def cam(t):
    tt_ = loopT(t); i = 0
    while i < len(CAMK) - 1 and tt_ > CAMK[i + 1][0]: i += 1
    a, b = CAMK[i], CAMK[min(i + 1, len(CAMK) - 1)]
    u = 0 if b[0] == a[0] else min(1, max(0, (tt_ - a[0]) / (b[0] - a[0]))); u = u * u * (3 - 2 * u)
    return a[1] + (b[1] - a[1]) * u, a[3] + (b[3] - a[3]) * u
def pan_x(wx, f, k=0.75):
    """on-screen x of world x at frame f -> stereo pan"""
    cx, z = cam(f)
    return float(np.clip((wx - cx) * z / 540 * k, -0.85, 0.85))
pw = lambda who, f: pan_x(surf_x(SPOT[who]), f, 0.6)
def pc(who, f):
    """pan of a climber of the pair at frame f (DISCIPLINE = climbS, MOTIVATION = climbM)"""
    return pan_x(surf_x(climbS(f) if who == "discipline" else climbM(f)), f, 0.6)
ball_x = lambda f: surf_x(sBall(f)) + OUTX * rBall(f) * (0 if S1 < sBall(f) <= S1 + SW else 1)
def cross(sv):
    """first frame the ball's path s passes sv"""
    return next(f for f in np.arange(0, 610, 0.25) if sBall(f) >= sv)
SHELF_HIT = float(cross(S1))     # serac meets shelf: the ball slams onto the flat shelf
LIP_OFF = float(cross(S1 + SW))  # it rolls off the shelf lip ...
LIP_LAND = LIP_OFF + 12          # ... and lands on the face

# ------------------------------------------------------------------ circular placement + helpers
big = np.zeros((2 * N, 2))
def P(sig, f, pan=0.0, g=1.0):
    """lay sig at frame f on the circular film buffer (wraps both ways); pan may be a per-sample array"""
    if sig.ndim == 1:
        pan = np.asarray(pan, dtype=float)
        if pan.ndim: pan = pan[:len(sig)]
        l = np.where(pan > 0, np.sqrt(np.clip(1 - pan, 0, 1)), 1.0); r = np.where(pan < 0, np.sqrt(np.clip(1 + pan, 0, 1)), 1.0)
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

# the body synths of WHO FALLS FIRST (grunt, effort, breath, heavy_breath, strained, gasp, yelp, cloth, pebble, gravel, rockscrape, creak,
# fibre, heart, fall, rock_crack, keytick, warm_impact, chuckle, heh ...): they only need RG / mix / delay / fade / fband defined above
wf = (HERE / "make_audio_whofalls.py").read_text(encoding="utf-8")
exec(wf[wf.index("\n# ------------------------------------------------------------------ synths"): wf.index("\n# ------------------------------------------------------------------ BED")])

# ------------------------------------------------------------------ snow / ice / metal / voice synths
def ice_crack(g=1.0, dur=0.7, crackle=30):
    """a cornice of hard snow / ice splitting: a razor transient, a fast crackle run, a woody low knock"""
    n = int(dur * SR); t = tt(n)
    snap = hp(noise(n), 1500) * np.exp(-t / 0.0035) * 2.2 + bp(noise(n), 350, 3200) * np.exp(-t / 0.028) * 1.1
    knock = np.sin(2 * np.pi * np.cumsum(70 + 160 * np.exp(-t / 0.02)) / SR) * np.exp(-t / 0.09) * 0.9
    cr = np.zeros(n)
    for _ in range(crackle):
        s = RG.exponential(0.07); i = int(s * SR)
        if i >= n - 200: continue
        m = int(0.012 * SR); c = bp(noise(m), 1200, 9000) * np.exp(-tt(m) / 0.002) * RG.uniform(0.3, 1.0) * np.exp(-s / 0.15)
        cr[i:i + m] += c[:n - i]
    return g * (snap + knock + 0.9 * cr)
def snowcrunch(g=1.0, dur=0.18, lo=900, hi=7000, rate=900):
    """packed snow compressing: dense granular squeaks/crackles + a soft low body"""
    n = int(dur * SR); t = tt(n); e = np.sin(np.pi * np.minimum(1, t / dur)) ** 0.8
    grains = (RG.random(n) < rate / SR) * RG.uniform(0.2, 1, n)
    return g * (1.4 * bp(grains, lo, hi) + 0.35 * bp(noise(n), 150, 900)) * e
def whumpf(g=1.0, dur=0.9):
    """a muffled low push of air, no sharp attack"""
    n = int(dur * SR); t = tt(n)
    e = (1 - np.exp(-t / 0.025)) * np.exp(-t / 0.22)
    body = lp(noise(n), 140) * 3.0 + 0.9 * np.sin(2 * np.pi * np.cumsum(46 - 12 * t / dur) / SR)
    air = bp(noise(n), 300, 1500) * 0.25 * np.exp(-t / 0.1) * (1 - np.exp(-t / 0.04))
    return g * (body * e + air)
def crampon(g=1.0):
    """steel crampon point biting ice: metallic tick + a short scrape"""
    n = int(0.14 * SR); t = tt(n); f0 = RG.uniform(2600, 3400)
    tick = (np.sin(2 * np.pi * f0 * t) + 0.6 * np.sin(2 * np.pi * f0 * 1.73 * t)) * np.exp(-t / 0.008) * 0.35
    return g * (tick + 0.5 * hp(noise(n), 2500) * np.exp(-t / 0.003) + 0.35 * snowcrunch(0.6, 0.14)[:n])
def click(g=1.0, lo=1.0):
    """carabiner: gate opens + snaps shut on the bolt (crisp, metallic, inharmonic); lo < 1 = a heavier buckle"""
    def k(a, m=0.06):
        n = int(m * SR); t = tt(n)
        p = sum(c * np.sin(2 * np.pi * f * lo * t) * np.exp(-t / d) for f, c, d in ((2350, 0.5, 0.03), (3870, 0.45, 0.022), (5610, 0.35, 0.015), (8120, 0.25, 0.01)))
        return a * (0.5 * p + 0.8 * hp(noise(n), 3500) * np.exp(-t / 0.0015))
    return g * mix(k(0.55), delay(k(1.0), 0.032), delay(0.3 * fibre(0.12, 0.5, 400), 0.04))
def strap(g=1.0, dur=0.3):
    """a harness strap yanked through a buckle: rising nylon zip"""
    n = int(dur * SR); t = tt(n)
    gate = (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(25 + 60 * t / dur) / SR)) ** 2
    return g * 0.6 * bp(noise(n), 1200, 6000) * gate * np.sin(np.pi * t / dur) ** 0.7
def powder(g=1.0, dur=0.7):
    """a spray of loose powder: airy hiss swelling and falling"""
    n = int(dur * SR); t = tt(n)
    return g * 0.5 * bp(noise(n), 2200, 10000) * np.sin(np.pi * t / dur) ** 1.5
def shiver(g=1.0, dur=0.6, rate=8.5):
    """trembling breath: shaky in-breath with a tremolo"""
    n = int(dur * SR); t = tt(n)
    return g * 0.45 * hp(lp(noise(n), 2600), 450) * np.sin(np.pi * t / dur) ** 1.5 * (0.5 + 0.5 * np.sin(2 * np.pi * rate * t)) ** 1.5
def whimper(g=1.0, dur=0.45):
    n = int(dur * SR); t = tt(n); u = t / dur
    f = 520 * (1 + 0.08 * np.sin(2 * np.pi * 9 * t) - 0.25 * u)
    v = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return g * 0.12 * bp(v, 400, 1800) * np.sin(np.pi * u) ** 1.2 * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t))
def scream(g=1.0, dur=0.7, f0=620):
    """a panicked scream: high voiced wail with a fast wobble + rasp"""
    n = int(dur * SR); t = tt(n); u = t / dur
    f = f0 * (1 + 0.25 * np.sin(np.pi * u) - 0.2 * u + 0.05 * np.sin(2 * np.pi * 7 * t))
    v = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return g * 0.22 * (bp(v, 700, 3600) + 0.25 * bp(noise(n), 1500, 5000)) * np.minimum(1, t / 0.03) * np.minimum(1, (dur - t) / 0.15)
def muffle(x, fc=380): return lp(lp(x, fc), fc)
def shards(g=1.0, dur=1.2, rate=60):
    """ice shattering: bright glassy tinkles + chips skittering away"""
    n = int(dur * SR); y = np.zeros(n + int(0.3 * SR)); s = 0.0
    while s < dur:
        s += RG.exponential(1 / rate)
        if s >= dur: break
        m = int(0.25 * SR); tm = tt(m); f0 = RG.uniform(2200, 6500)
        tk = (np.sin(2 * np.pi * f0 * tm) + 0.5 * np.sin(2 * np.pi * f0 * 2.41 * tm)) * np.exp(-tm / RG.uniform(0.02, 0.07)) * 0.25
        tk += 0.4 * hp(noise(m), 3000) * np.exp(-tm / 0.002)
        i = int(s * SR); y[i:i + m] += tk * RG.uniform(0.3, 1.0) * np.exp(-s / (dur * 0.35))
    return g * y
def chunk(size=1.0):
    """a rock-hard snow chunk bouncing on the face: thud scaled with size + crunch + icy rattles"""
    return mix(thud(0.3 + 0.9 * size), snowcrunch(0.4 + 0.8 * size, 0.1 + 0.2 * size, 400, 5000, 500 + 900 * size),
               delay(gravel(0.15 + 0.35 * size, 60 + 80 * size, 0.3 + 0.5 * size, 0.01, 0.6), 0.02))
def knuckles(g=1.0):
    """finger joints / grip tightening: a quick run of tiny dry pops"""
    out = []
    for k in range(5):
        n = int(0.03 * SR); tm = tt(n)
        out.append(delay(bp(noise(n), 1500, 6000) * np.exp(-tm / 0.0025) * RG.uniform(0.6, 1.0) + 0.2 * np.sin(2 * np.pi * 420 * tm) * np.exp(-tm / 0.006), k * RG.uniform(0.06, 0.09)))
    return g * mix(*out)
def wood_crack(g=1.0):
    """the little tree's trunk cracking: a dry woody split + a fibrous tear"""
    n = int(0.6 * SR); t = tt(n)
    snap = bp(noise(n), 600, 5000) * np.exp(-t / 0.008) * 1.4 + bp(noise(n), 180, 900) * np.exp(-t / 0.05) * 0.8
    tear = bp(noise(n) * (RG.random(n) < 0.06), 800, 4000) * np.exp(-t / 0.18) * 1.2
    return g * (snap + tear + 0.4 * np.sin(2 * np.pi * 140 * t) * np.exp(-t / 0.04))
def trophy_ring(g=1.0, f0=784.0, dur=2.6):
    """a gold trophy cup ringing: inharmonic metal partials with a slow shimmer"""
    n = int(dur * SR); t = tt(n)
    x = sum(a * np.sin(2 * np.pi * f0 * m * t) * np.exp(-t / d) for m, a, d in ((1, 0.5, 1.4), (2.76, 0.3, 0.9), (5.40, 0.18, 0.5), (8.93, 0.1, 0.3)))
    return g * (x * (1 + 0.15 * np.sin(2 * np.pi * 5 * t)) + 0.4 * hp(noise(n), 4000) * np.exp(-t / 0.002)) * 0.5
def voice(mood, text, g=1.0):
    """wordless speech pops, one per word, the character's mood in the pitch/rhythm"""
    words = [w for w in text.replace("...", " ").split() if w]
    out, tp = [], 0.0
    if mood == "weak": out.append(heavy_breath(0.8)); tp = 0.35
    if mood == "panicked": out.append(gasp(0.9, 0.3)); tp = 0.2
    if mood == "anxious": out.append(shiver(0.6, 0.35)); tp = 0.25
    for k, w in enumerate(words):
        d = 0.08 + 0.028 * min(len(w.strip(".?!,")), 6)
        if mood == "panicked": d *= 0.85
        n = int(d * SR); t = tt(n); u = t / d
        q, ex = w.endswith("?"), w.endswith("!")
        if mood == "shout":      f = 165 * (1 + 0.3 * np.sin(np.pi * u)); gap = 0.08 + 0.12 * (w.endswith(".") or ex)
        elif mood == "anxious":  f = 230 * (1 + 0.06 * k + (0.45 * u ** 2 if q else 0.02 * u)); gap = 0.09 + 0.12 * q
        elif mood == "weak":     f = 150 * (1 - 0.32 * u); gap = 0.26
        elif mood == "calm":     f = 170 * (1 - 0.06 * u); gap = 0.13 + 0.1 * w.endswith(".")
        elif mood == "panicked": f = 340 * (1 + 0.08 * np.sin(2 * np.pi * 10 * t) + 0.25 * u * ex); gap = 0.06 + 0.1 * ex
        elif mood == "hyped":    f = 210 * (1 + 0.35 * u); gap = 0.08 + 0.1 * ex
        elif mood == "determined": f = 140 * (1 + 0.08 * np.sin(np.pi * u)); gap = 0.22
        else:                    f = 128 * (1 + 0.1 * np.sin(np.pi * u)); gap = 0.2           # strained
        ph = np.cumsum(f * np.ones(n)) / SR
        src = np.sign(np.sin(2 * np.pi * ph)) if mood in ("shout", "hyped", "panicked") else 2 * (ph % 1) - 1
        e = np.sin(np.pi * u) ** 0.6
        if mood in ("panicked", "anxious"): e = e * (0.65 + 0.35 * np.sin(2 * np.pi * 12 * t))
        v = 0.28 * bp(src, 280, 2600) * e * (1.3 if mood in ("hyped", "panicked", "shout") else 1.0)
        if mood == "weak": v = 0.6 * v + 0.3 * hp(lp(noise(n), 2500), 400) * e
        if mood in ("strained", "determined"): v = mix(v, effort(0.5 if mood == "strained" else 0.4, d, 120))
        out.append(delay(mix(v, pop(0.3 if mood != "weak" else 0.15)), tp)); tp += d + gap
    if mood == "shout": out.append(delay(heh(0.9), tp + 0.05))
    if mood == "panicked": out.append(delay(scream(0.8, 0.5, 700), tp))
    if mood == "anxious": out.append(delay(breath(0.6, 0.4, 400, 2200), tp))
    return g * mix(*out)

t_all = tt(N); T = N / SR; FR = t_all * FPS   # frame of every sample
def per(*ks): return sum(a * np.sin(2 * np.pi * k * t_all / T + p) for k, a, p in ks)  # periodic over the film
def key(k): return np.interp(FR, [a for a, _ in k], [b for _, b in k])

# ------------------------------------------------------------------ BED: howling mountain wind (circular), gusts, low in the silence, warm at dawn
gust = 0.72 + per((5, 0.16, 0.3), (11, 0.09, 1.1), (19, 0.06, 2.0), (31, 0.04, 0.4))
WIND_K = [[0, 1.0], [570, 0.95], [577, 0.4], [598, 0.4], [600, 0.85], [690, 0.95], [900, 0.85], [1080, 0.6], [1180, 0.75], [1204, 1.0],
          [1213, 0.55], [LEN, 1.0]]
wk = key(WIND_K)
whistle = lambda: fband(N, 650, 1100) * (0.3 + per((7, 0.25, 0.7), (13, 0.15, 0.2), (23, 0.1, 1.4)))
for ch in (0, 1):
    low = fband(N, 25, 260) * 2.2 + fband(N, 140, 600) * 0.7
    big[:N, ch] += 0.22 * (low * gust + 0.3 * whistle() * gust ** 2 + 0.08 * fband(N, 1500, 6000) * gust ** 3) * wk

# ------------------------------------------------------------------ FRAME 0: the SHOCK: cornice cracks ("RAC!"), splits, tears off, lands, rolls
P(fade(ice_crack(2.4, 0.9, 45), 0.0006, 0.1), CRACK, 0.1)
P(mix(boom(0.9, 1.2), delay(snowcrunch(1.6, 0.32, 600, 6000, 1400), 0.01)), CRACK, 0.05)
P(ice_crack(1.3, 0.5, 20), CRACK_2, 0.2)
P(mix(snowcrunch(1.2, 0.3, 500, 5000, 1100), powder(0.8, 0.6)), CRACK_2 + 2, 0.15)
P(whumpf(1.4, 0.8), CORNICE_OFF, 0.0)
P(mix(thud(1.4), boom(0.8, 1.0), snowcrunch(1.3, 0.35, 400, 4000, 900), delay(powder(0.9, 0.8), 0.03)), BALL_LAND, 0.0)

# ------------------------------------------------------------------ the SNOWBALL 15-600: a rolling rumble with rhythmic ROTATION THUMPS (one per THUMP_PX rolled), louder + deeper
# as it grows, LOUD at the cutaways, distant under the close-ups, swelling in the silence; slams onto the shelf, drops off the lip
fr = np.arange(-2, LEN + 3)
rr = np.array([rBall(f) for f in fr]); ss = np.array([sBall(f) for f in fr])
vel = np.gradient(ss) * FPS
live = np.clip((fr - BALL_LAND) / 3.0, 0, 1) * (fr <= SMASH) * (fr < LOOP_AT)
air = 1 - np.clip(np.minimum((fr - LIP_OFF) / 1.5, (LIP_LAND - fr) / 1.5), 0, 1)  # off the lip: no ground contact
bpan = np.array([pan_x(ball_x(f), f) for f in fr])
PROX = [[15, 1.0], [30, 1.0], [60, 0.6], [104, 0.3], [118, 0.22], [192, 0.22], [206, 0.28], [278, 0.28], [283, 2.4], [300, 2.4],
        [306, 0.35], [382, 0.35], [394, 0.4], [458, 0.45], [463, 2.4], [480, 2.4], [486, 0.55], [545, 0.6], [575, 0.9], [600, 1.4]]
prox_f = lambda f: float(np.interp(f, [p[0] for p in PROX], [p[1] for p in PROX]))
Rk = np.interp(FR, fr, rr) / 300; Ak = np.interp(FR, fr, live * air) * key(PROX); Vk = np.interp(FR, fr, vel); Pk = np.interp(FR, fr, bpan)
dist = np.cumsum(np.abs(Vk)) / SR                                              # px rolled
rmod = 0.6 + 0.4 * np.abs(np.sin(np.pi * dist / THUMP_PX)) ** 3
deep = fband(N, 20, 120) * 3.0 + 0.5 * np.sin(2 * np.pi * np.cumsum(30 + 20 * (1 - Rk)) / SR)
mid = fband(N, 120, 700) * 1.2
grit = fband(N, 800, 5000, (RG.random(N) < 700 / SR) * RG.uniform(0.2, 1, N)) * 2.5
sil = key([[0, 1], [573, 1], [579, 0.35], [600, 0.35], [601, 1]])  # the silence muffles the grit (slow-motion feel), the deep weight stays
ball = Ak * rmod * (0.25 + 0.75 * Rk ** 0.8) * (Rk * deep * (1.3 - 0.3 * sil) + (1.1 - 0.7 * Rk) * mid * sil + (0.9 - 0.4 * Rk) * grit * sil)
P(1.0 * ball, 0, Pk)
# rotation thumps: one per lump coming round (every THUMP_PX rolled)
d_f = np.concatenate([[0], np.cumsum([abs(sBall(f + 1) - sBall(f)) for f in range(0, SMASH)])])
THUMPS = [f for f in range(BALL_LAND + 3, SMASH) if int(d_f[f] / THUMP_PX) > int(d_f[f - 1] / THUMP_PX) and not (LIP_OFF <= f < LIP_LAND)]
for f in THUMPS:
    k = rBall(f) / 300; g = prox_f(f) * (0.5 if SILENCE[0] <= f < SILENCE[1] else 1.0)
    sig = mix(thud(0.35 + 0.8 * k), snowcrunch(0.3 + 0.5 * k, 0.12 + 0.1 * k, 400, 4000, 700))
    P(muffle(sig, 900) if SILENCE[0] <= f < SILENCE[1] else sig, f, pan_x(ball_x(f), f), g)
P(mix(thud(1.4), boom(1.0, 1.2), snowcrunch(1.4, 0.4, 400, 4500, 1300), delay(powder(1.0, 0.9), 0.04)), SHELF_HIT, pan_x(ball_x(SHELF_HIT), SHELF_HIT), prox_f(SHELF_HIT) + 0.4)
P(mix(whoosh(0.5, 1.1, 1800), snowcrunch(0.6, 0.2)), LIP_OFF, pan_x(ball_x(LIP_OFF), LIP_OFF), prox_f(LIP_OFF) + 0.3)
P(mix(thud(1.6), boom(1.1, 1.4), snowcrunch(1.5, 0.45, 300, 4000, 1400), delay(powder(1.0, 1.0), 0.04)), LIP_LAND, pan_x(ball_x(LIP_LAND), LIP_LAND), prox_f(LIP_LAND) + 0.4)
for a, b in BALL_CUTS: P(whoosh(0.5, 0.7, 2600), a - 4, 0.0)  # the cut up to the ball

# ------------------------------------------------------------------ the close-ups (bottom -> up) + speech pops
for who, a, b, text, mood in LINES:
    if a < 690 or who == "fear": p = pw(who, a + 2)
    else: p = pc(who, a + 2)
    P(voice(mood, text, {"strained": 1.3, "weak": 1.4, "panicked": 1.8, "shout": 1.8}.get(mood, 1.6)), a + 2, p)
# FEAR clinging to his little tree: screaming, trembling, the sapling creaking under him
for f in range(112, 194, 12): P(shiver(0.9, 0.45, 10), f, pw("fear", f))
for f in FEAR_TREE_CREAKS: P(mix(creak(0.5, 0.5, 95), 0.4 * cloth(0.5, 0.15)), f, pw("fear", f))
P(scream(0.9, 0.6, 640), 170, pw("fear", 170))
# DISCIPLINE: harness strap + buckle, CLICK (240), calm "CLIP IN."
P(mix(strap(1.0, 0.3), cloth(0.5, 0.2)), HARNESS[0], pw("discipline", HARNESS[0]))
P(click(1.3, 0.62), HARNESS[1], pw("discipline", HARNESS[1]))
P(click(1.6), DISC_CLIP, pw("discipline", DISC_CLIP))
P(mix(fibre(0.3, 0.4, 300), creak(0.3, 0.3, 80)), DISC_CLIP + 6, pw("discipline", DISC_CLIP))
# OVERTHINKING: looks down, pebbles skitter away, recoils, anxious breathing
P(mix(gravel(0.8, 40, 0.5, 0.02, 0.7), delay(pebble(0.4), 0.3), delay(pebble(0.3), 0.6)), OT_PEBBLES, pw("overthinking", OT_PEBBLES) - 0.1)
P(mix(gasp(0.9, 0.35), cloth(0.6, 0.2), snowcrunch(0.4, 0.12)), OT_RECOIL, pw("overthinking", OT_RECOIL))
for f in (346, 366): P(shiver(0.6, 0.4), f, pw("overthinking", f))
# MOTIVATION: fist up, rushes up a stretch
P(mix(cloth(0.8, 0.15), effort(0.6, 0.18, 180)), MOTIV_FIST, pw("motivation", MOTIV_FIST))
a, b, st = MOTIV_RUSH
for k, f in enumerate(range(a, b, st)): P(mix(crampon(0.9), effort(0.6, 0.15, 170) if k % 2 else cloth(0.4)), f, pw("motivation", f))
# TALENT: thumb up, then climbs FAST into the silence (no idea what's coming)
P(mix(cloth(0.6, 0.15), snowcrunch(0.3, 0.1)), TALENT_THUMB, pw("talent", TALENT_THUMB))
a, b, st = TALENT_FAST
for k, f in enumerate(range(a, b, st)):
    g = 0.5 if f >= SILENCE[0] else 0.9
    P(crampon(g), f, pw("talent", f))
    if k % 4 == 1: P(breath(0.5 * g, 0.2, 400, 2200), f, pw("talent", f))
# ------------------------------------------------------------------ SILENCE 575-600: heartbeat; the giant ball (bed + thumps above)
for f in TENSION_HEARTS: P(heart(1.0), f, 0.0)

# ------------------------------------------------------------------ SMASH 600: the biggest hit: impact + ice shatter + TALENT's short yell, he falls away
P(mix(warm_impact(1.5), boom(1.1, 2.0), thud(1.5)), SMASH, 0.0)
P(mix(ice_crack(2.0, 0.8, 50), snowcrunch(1.8, 0.6, 300, 5000, 1600)), SMASH, 0.05)
P(shards(1.4, 1.4, 70), SMASH + 1, -0.25); P(shards(1.2, 1.4, 60), SMASH + 2, 0.3)
P(mix(whoosh(1.0, 1.4, 1800), delay(powder(1.0, 1.2), 0.05)), SMASH, 0.0)
P(yelp(1.4, 400, 0.4, 0.6), SMASH + 1, pw("talent", SMASH))
P(fall(1.4, 0.7, 2600, 400), SMASH + 6, pw("talent", SMASH) - 0.2)

# ------------------------------------------------------------------ CHUNKS 600-1020: rattling down the face, big -> small (+ a few whizzing past)
a, b = CHUNKS
f = a + 4.0
while f < b:
    u = (f - a) / (b - a); size = 1.0 - 0.8 * u
    P(chunk(size * RG.uniform(0.7, 1.0)), f, RG.uniform(-0.7, 0.7), 0.9 - 0.35 * u)
    if RG.random() < 0.3: P(whoosh(0.3, 0.5 * size + 0.15, 2500), f - 4, RG.uniform(-0.5, 0.5))
    f += RG.exponential(FPS / (7 + 3 * u))
P(mix(fibre(0.6, 0.8, 500), creak(0.6, 0.6, 60), cloth(0.5)), 645, pw("discipline", 645))  # DISCIPLINE clipped in, the rope holds him
# ------------------------------------------------------------------ HITS (+ a pained grunt)
for f, who, where in HITS:
    p = pw(who, f) if who in ("overthinking", "fear") else pc(who, f)
    if where == "tree":  # chunks hammer the tree: trunk cracks, a branch snaps, FEAR screams
        P(mix(chunk(1.0), wood_crack(1.3)), f, p); P(mix(wood_crack(0.8), flutter(0.6, 0.5)), f + 6, p)
        P(scream(1.2, 0.8, 680), f + 3, p)
        continue
    P(mix(thud(1.3), chunk(0.9), slap(0.5)), f, p)
    P(effort(1.3, 0.35, {"overthinking": 125, "discipline": 105, "motivation": 150}[who]), f + 2, p)
    if who == "overthinking":
        P(yelp(1.0, 380, 0.3, 0.6), f + 8, p); P(fall(1.2, 0.5, 2400, 400), f + 10, p - 0.1)
    else:
        if who == "motivation":  # FALLS down the face: scream, scraping slide, gear rattling, then catches one hold
            a_, b_ = M_FALL
            P(scream(1.2, fs(b_ - a_) + 0.1, 600), f + 1, p)
            P(mix(rockscrape(1.1, fs(b_ - a_) + 0.1), whoosh(fs(b_ - a_) + 0.2, 0.9, 2200), snowcrunch(0.8, fs(b_ - a_))), f + 1, p)
            for k in range(6): P(click(0.5 * RG.uniform(0.6, 1.0), RG.uniform(0.7, 1.1)), f + 1 + k * (b_ - a_) / 6 + RG.uniform(0, 1), p)  # gear rattle
            P(mix(thud(0.8), cloth(0.7, 0.2), gasp(0.9, 0.4)), b_, p)                      # catches a hold
        else:
            P(mix(rockscrape(0.9, 0.3), snowcrunch(0.7, 0.3), gasp(0.8, 0.35)), f + 4, p)  # slips, catches himself

# ------------------------------------------------------------------ CLIMB 690-1050 (both, continuous): crampons, effort + breathing, clicks at clipsAt
a, b = CLIMB
for k, f in enumerate(range(a, b, 7)):
    if not (D_STILL[0] <= f < D_STILL[1]): P(crampon(0.75), f, pc("discipline", f))
    if k % 3 == 0: P(rockscrape(0.35, 0.12), f + 2, pc("discipline", f))
for k, f in enumerate(range(a + 4, b + 40, 9)):
    if M_FALL[0] <= f < HAUL[1] or f >= OVER_LIP_M[1]: continue
    P(crampon(0.6), f, pc("motivation", f))
for k, f in enumerate(range(a + 4, b, 20)):
    if HAND_CLOSE[0] <= f < HAND_CLOSE[1] or M_FALL[0] <= f < HAUL[1]: continue
    P(strained(0.7) if k % 2 else heavy_breath(0.6), f, pc("discipline" if k % 2 else "motivation", f))
for f in CLIP_FRAMES: P(click(1.5), f, pc("discipline", f))
a, b = HAND_CLOSE  # the bleeding hand gripping rock: glove grinding on rock, grip tightening, a strained breath under "KEEP GOING."
P(mix(rockscrape(1.0, 0.5), delay(creak(0.4, 0.3, 140), 0.05)), a + 2, 0.0)
for f in range(a + 10, b, 9): P(mix(rockscrape(0.7, 0.3), 0.5 * knuckles(0.5)), f, 0.0)
P(mix(lp(strained(1.0), 2200), delay(breath(0.6, 0.6, 250, 1300), 0.6)), a + 4, 0.0)
for f in range(M_HANGS[0] + 2, M_HANGS[1], 10): P(mix(strained(0.9), rockscrape(0.4, 0.2)), f, pc("motivation", f))  # hanging by one hand
P(mix(slap(1.0), cloth(0.7, 0.2)), GRAB, pc("discipline", GRAB))
a, b, st = HAUL
for k, f in enumerate(range(a, b, st)): P(mix(effort(1.0, 0.3, 110 + 25 * (k % 2)), rockscrape(0.6, 0.25), cloth(0.4)), f, pc("discipline", f))
for (a, b), who, f0 in ((OVER_LIP_D, "discipline", 112), (OVER_LIP_M, "motivation", 150)):  # over the lip onto the shelf
    P(mix(effort(1.2, 0.4, f0), rockscrape(0.8, 0.4), snowcrunch(0.8, 0.3)), a + 2, pc(who, a + 2))
    P(mix(effort(1.0, 0.35, f0 + 10), rockscrape(0.7, 0.35)), a + (b - a) // 2, pc(who, a + 2))
    P(mix(thud(0.6), snowcrunch(0.9, 0.3)), b - 3, pc(who, b - 3))
    P(heavy_breath(0.9), b + 2, pc(who, b))
a, b, st = SHELF_STEPS
for f in range(a, b, st): P(snowcrunch(0.7, 0.16, 600, 5000, 900), f, pc("discipline", f))

# ------------------------------------------------------------------ TROPHY 1108-1136: lifted together: metallic ring + relieved cheer + swell; dawn 900-1080
a, b = TROPHY
P(mix(snowcrunch(0.8, 0.3), click(0.6, 0.4)), TROPHY_GRIP, 0.0)                                     # gripped off the snow
P(mix(effort(0.9, 0.4, 112), delay(effort(0.8, 0.4, 150), 0.05)), TROPHY_GRIP + 2, 0.0)
P(mix(trophy_ring(1.3, 784.0), delay(trophy_ring(0.8, 1175.0), 0.02)), TROPHY_UP, 0.0)
P(mix(voice("hyped", "YEAH!", 1.4), delay(voice("calm", "YES.", 1.0), 0.15)), TROPHY_UP + 3, 0.0)
P(mix(heavy_breath(0.7), delay(sigh(0.8, 0.8), 0.4)), TROPHY_UP + 18, 0.0)                        # relief
P(swell(fs(b - a) + 1.0, 0.8), a - 6, 0.0)
P(swell(fs(DAWN[1] - DAWN[0]), 0.4), DAWN[0], 0.0)
n = int(3.2 * SR); tm = tt(n)
pad = sum(np.sin(2 * np.pi * f0 * tm) * a_ for f0, a_ in ((174.6, 0.35), (220.0, 0.25), (261.6, 0.25), (349.2, 0.15)))
P(0.28 * pad * np.minimum(1, tm / 1.6) * np.clip((3.2 - tm) / 1.4, 0, 1), TROPHY[0] - 10, 0.0)
for f, f0, pn in zip(CHIMES, (1396.9, 1760.0, 2093.0), (-0.2, 0.1, 0.25)): P(chime(0.7, f0), f, pn)
P(note(1046.5, 0.2, 1.8), CHIMES[-1] + 6, 0.0)

# ------------------------------------------------------------------ typed captions (one tick per non-space character) + title flip
for text, (a, b) in ((CAPTION_1, CAP1), (CAPTION_2, CAP2)):
    for k, ch in enumerate(text):
        if ch != " ": P(keytick(0.8), a + k * (b - a) / len(text), 0.0)
P(mix(whoosh(0.35, 0.5, 3000), delay(pop(0.6), 0.12), delay(note(1396.9, 0.12, 0.6), 0.12)), WHICH_ONE - 4, 0.0)

# ------------------------------------------------------------------ LOOP pre-roll 1200-1214: wind only (+ a faint ice creak), the crack lands on frame 0
P(0.5 * creak(0.5, 0.35, 40), LOOP_AT + 2, 0.1)
P(pebble(0.3, 4200), LOOP_AT + 8, 0.2)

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
pkw = lambda a, b: 20 * np.log10(np.max(np.abs(out[int(a / FPS * SR):int(b / FPS * SR)])) + 1e-12)
print(f"sfx_only.wav {N / SR:.3f}s ({N / SR * FPS:.1f} frames), peak {20 * np.log10(pk):.1f} dBFS, RMS {20 * np.log10(rms):.1f} dBFS")
print(f"RMS: preroll {w(LOOP_AT, LEN):.1f} | crack 0-8 {w(0, 8):.1f} (peak {pkw(0, 8):.1f}) | FEAR 110-195 {w(110, 195):.1f} | ball cut 280-300 {w(280, 300):.1f} | "
      f"OT 300-385 {w(300, 385):.1f} | ball cut 460-480 {w(460, 480):.1f} | TALENT 480-575 {w(480, 575):.1f} | silence 575-600 {w(575, 600):.1f} | "
      f"smash 600-620 {w(600, 620):.1f} (peak {pkw(600, 610):.1f}) | chunks 620-690 {w(620, 690):.1f} | climb 690-1050 {w(690, 1050):.1f} | "
      f"trophy 1108-1136 {w(1108, 1136):.1f} | 1130-1200 {w(1130, 1200):.1f}")
print(f"ball: shelf hit {SHELF_HIT:.1f}, off the lip {LIP_OFF:.1f}, lands {LIP_LAND:.1f}; {len(THUMPS)} rotation thumps: {THUMPS}")
print(f"clicks at {CLIP_FRAMES}")
print(f"lines: {[(w_, a_, m_) for w_, a_, _, _, m_ in LINES]}")
print(f"seam: last sample {out[-1]}, first sample {out[0]}")
