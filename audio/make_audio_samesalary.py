"""SFX for "SAME SALARY. TWO COUPLES." (src/episodes/samesalary, 660 frames = 22 s). FUNK UNIVERSO from song 0:04 (added by the user):
near-silence 429-480, DROP at frame 480 (16.0 s). 659 loops to 0 (the first pour's cascade is laid at -12 AND at 648, so the seam is sample-exact).
Money = gold coins: pours = dense coin cascades, leaks = trickles landing on their target (bag / phone / cup / car), bills tap = soft crate trickle.
Lane pans: EARN MORE (top) -0.3, FIX THE LEAKS (bottom) +0.3; the hook (< frame 60) is identical in both lanes -> centred, generated once.
usage: .venv/Scripts/python.exe audio/make_audio_samesalary.py -> audio/samesalary/sfx_only.wav"""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # synths: note, thud, clang, crack, scrape, chime, swell, wave, hiss, whoosh, boom, clunk, pop, laugh, put, fs, tt, lp, hp, bp, noise, db...
OUT = HERE / "samesalary"
OUT.mkdir(exist_ok=True)
LEN = 660
N = int(round(SR * LEN / FPS))
RG = np.random.default_rng(660)

# ------------------------------------------------------------------ integrator-tunable constants (frames)
LAST_COIN_ROLL = 432          # EARN: the last coin rolls out of a hole (faint roll on the floor until the first keng)
LAST_COIN_KENG = (443, 457)   # EARN: lonely "keng... keng" bounces
LAST_COIN_SPIN = (458, 470)   # EARN: spinning-coin settle (wobble speeding up, then still)
TEETER = (461, 479)           # FIX: the coin teetering on top of the heap: tiny metallic tick-tick
HEARTS = (434, 452, 470)      # silence heartbeat
LIGHT_CLUNKS = (495, 500, 505)  # FIX: house windows switch on
HUG_JOY = 490                 # FIX: breath/laugh of joy at the hug
PAN = {"earn": -0.3, "fix": 0.3}

# ------------------------------------------------------------------ port of tl.ts (money / leaks / bills / night)
LOOP_AT, FILM = 645, 660
loopT = lambda t: t - FILM if t >= LOOP_AT else t
MONEY = {
    "earn": [[-8, 0], [0, 400], [12, 2900], [20, 2750], [60, 0], [192, 0], [214, 3700], [250, 0], [248, 0], [266, 3800], [280, 3350], [298, 0],
             [300, 0], [324, 5000], [336, 4950], [360, 0], [640, 0], [660, 400]],
    "fix": [[-8, 0], [0, 400], [12, 2900], [20, 2750], [60, 0], [192, 0], [212, 1700], [250, 1000], [266, 2300], [292, 2000],
            [314, 3300], [338, 3000], [359, 4300], [384, 4000], [404, 5300], [428, 5000], [461, 6150], [470, 6000], [480, 6000],
            [640, 6000], [645, 0], [660, 400]],
}
def _dedupe(k):
    o = []
    for p in sorted(k, key=lambda p: p[0]):
        if o and o[-1][0] == p[0]: o[-1] = p
        else: o.append(p)
    return o
SORTED = {k: _dedupe(v) for k, v in MONEY.items()}
def lin(k, t):
    if t <= k[0][0]: return k[0][1]
    for i in range(1, len(k)):
        if t <= k[i][0]:
            (a, va), (b, vb) = k[i - 1], k[i]; u = (t - a) / (b - a)
            return va + (vb - va) * u * u * (3 - 2 * u)
    return k[-1][1]
money = lambda lane, t: max(0.0, lin(SORTED[lane], loopT(t)))
dmoney = lambda lane, t: money(lane, t + 0.5) - money(lane, t - 0.5)
CAP = 6000
levelY = lambda m: 628 - (628 - 388) * min(1.06, max(0, m / CAP))
HOLES = {"takeout": 596, "apps": 545, "just5": 610, "car": 500}
PLUG = {"earn": {}, "fix": {"takeout": 152, "apps": 178, "just5": 230}}
CAR_CRACK = 270
def hole_open(lane, h, t):
    tt_ = loopT(t)
    if h == "car" and not (lane == "earn" and tt_ >= CAR_CRACK): return False
    return tt_ < PLUG[lane].get(h, 1e9)
def leakK(lane, h, t):
    if not hole_open(lane, h, t): return 0.0
    m = money(lane, t); ly, hy = levelY(m), HOLES[h]
    if m < 30 or ly > hy - 6: return 0.0
    tt_ = loopT(t); roar_ = 1.6 if lane == "earn" and 334 <= tt_ <= 362 else 1.0
    return min(1.8, (0.35 + (hy - ly) / 110) * roar_)
billsK = lambda lane, t: 0.0 if money(lane, t) < 30 else min(1.0, max(0.0, -dmoney(lane, t) / 60))
def nightAt(t):
    tt_ = loopT(t)
    win = lambda a, b: min(1, max(0, (tt_ - a) / 8)) * min(1, max(0, (b - tt_) / 8))
    return max(win(148, 196), win(212, 248), win(296, 336), win(400, 660))
LABEL_POP = {"takeout": 18, "apps": 30, "just5": 39, "car": 278}
POURS = {
    "earn": [(-6, 14, "salary", 1), (192, 214, "two", 2), (248, 266, "two", 3), (300, 324, "second", 4)],
    "fix": [(-6, 14, "salary", 1), (192, 212, "salary", 2), (250, 266, "salary", 3), (298, 314, "salary", 4), (343, 359, "salary", 5),
            (388, 404, "salary", 6), (443, 461, "salary", 7)],
}
CAPTION_1 = "MORE MONEY CAN'T FILL A BUCKET FULL OF HOLES."
CAPTION_2 = "FIX THEM TOGETHER."
CAP1, CAP2 = (510, 566), (566, 600)

# ------------------------------------------------------------------ helpers + coin synths
sfx = np.zeros((N, 2))
def mix(*parts):
    n = max(len(x) for x in parts)
    return sum(np.pad(x, (0, n - len(x))) for x in parts)
def delay(x, sec): return np.pad(x, (int(sec * SR), 0))
def P(sig, f, pan=0.0, g=1.0): put(sfx, sig, fs(f), g=g, pan=pan)
def at(track, sig, sec, g=1.0):
    """add a mono sig into a mono track at time sec"""
    i = int(sec * SR)
    if i >= len(track) or i + len(sig) <= 0: return
    a, b = max(0, -i), min(len(sig), len(track) - i)
    track[i + a:i + b] += g * sig[a:b]

RATIOS = np.array([1.0, 1.51, 2.27, 3.04]); AMPS = np.array([1.0, 0.6, 0.4, 0.22])
def cl(f0=None, g=1.0, dec=None, bright=1.0):
    """one coin clink: inharmonic metal partials + a tiny click"""
    f0 = f0 or RG.uniform(2100, 5200); dec = dec or RG.uniform(0.03, 0.14)
    n = int(min(0.6, dec * 5) * SR); t = tt(n)
    y = np.zeros(n)
    for r, a in zip(RATIOS, AMPS):
        f = f0 * r * RG.uniform(0.985, 1.015)
        if f > 17000: continue
        y += a * bright ** (r - 1) * np.sin(2 * np.pi * f * t + RG.uniform(0, 6.28)) * np.exp(-t / (dec / (1 + 0.5 * (r - 1))))
    k = min(n, int(0.003 * SR)); y[:k] += 0.5 * RG.standard_normal(k) * np.exp(-np.arange(k) / (0.0008 * SR))
    return g * 0.22 * y
def bag_land(g=1.0):
    """coin into a paper delivery bag: dull damped clink + paper crackle"""
    n = int(0.1 * SR); t = tt(n)
    paper = hp(noise(n) * (RG.random(n) < 0.25), 1800) * np.exp(-t / 0.025) * 0.25
    return g * mix(lp(cl(RG.uniform(1500, 2600), 1.0, 0.03), 1800) * 1.4, paper, 0.3 * thud(0.15))
def phone_land(g=1.0):
    """coin on a phone screen: short bright glassy tap"""
    n = int(0.07 * SR); t = tt(n)
    y = (np.sin(2 * np.pi * RG.uniform(3300, 4200) * t) + 0.5 * np.sin(2 * np.pi * RG.uniform(6500, 7600) * t)) * np.exp(-t / 0.012)
    return g * mix(0.25 * y, cl(None, 0.5, 0.04))
def cup_land(g=1.0):
    """coin into a paper coffee cup: hollow plink (resonant cavity) + small clink"""
    n = int(0.16 * SR); t = tt(n); f = RG.uniform(620, 900)
    y = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.05) + 0.4 * np.sin(2 * np.pi * 2.3 * f * t) * np.exp(-t / 0.03)
    return g * 0.5 * mix(0.3 * y, 0.6 * cl(RG.uniform(2000, 3000), 1.0, 0.03))
def car_land(g=1.0):
    """coin onto the car body: metallic panel clank"""
    n = int(0.18 * SR); t = tt(n); f = RG.uniform(380, 520)
    y = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.06) + 0.5 * np.sin(2 * np.pi * 2.71 * f * t) * np.exp(-t / 0.04)
    return g * mix(0.22 * y, cl(None, 0.7, 0.06))
def crate_land(g=1.0):
    """coin into the wooden BILLS crate: clink + soft wood knock"""
    n = int(0.06 * SR); t = tt(n)
    knock = np.sin(2 * np.pi * RG.uniform(230, 320) * t) * np.exp(-t / 0.015) * 0.3
    return g * mix(lp(cl(None, 0.8, 0.05), 5000), knock)
LANDERS = {"takeout": bag_land, "apps": phone_land, "just5": cup_land, "car": car_land}

def cascade(dur, rate, g=1.0, heavy=0.0, bright=1.0, attack=0.06, tail=0.3, f_lo=2100, f_hi=5200):
    """a pour of coins: Poisson clinks under an envelope + a shimmering bed; heavy adds the sack body (low rumble)"""
    n = int((dur + 0.6) * SR); y = np.zeros(n)
    tcur = 0.0
    def e(t): return min(1, t / attack) * min(1, max(0, (dur - t) / (tail * dur)))
    while tcur < dur:
        tcur += RG.exponential(1 / rate)
        a = e(tcur)
        if a <= 0 or tcur >= dur: continue
        at(y, cl(RG.uniform(f_lo, f_hi), RG.uniform(0.35, 1.0) * a, None, bright), tcur)
    m = int(dur * SR); t = tt(m)
    envv = np.minimum(1, t / attack) * np.clip((dur - t) / (tail * dur), 0, 1)
    bed = bp(noise(m), 2500, 9000) * envv * (0.8 + 0.2 * np.sin(2 * np.pi * 9 * t)) * 0.05
    y[:m] += bed
    if heavy:
        y[:m] += heavy * lp(noise(m), 260) * envv * 0.9
    return g * y

# ------------------------------------------------------------------ POURS
def pour_sig(kind, lane, month, dur):
    if kind == "salary":
        if lane == "fix" and month >= 3:  # routine: calmer, softer each month, the last one (in the silence) very gentle
            g = {3: 0.62, 4: 0.55, 5: 0.5, 6: 0.48, 7: 0.36}[month]
            return cascade(dur, 70, g, heavy=0.0, bright=0.8, attack=0.12, tail=0.45)
        return cascade(dur, 140, 1.0, heavy=0.25)
    if kind == "two":
        return mix(cascade(dur, 150, 1.0, heavy=0.35), delay(cascade(dur * 0.85, 90, 0.8, heavy=0.2, f_lo=1700, f_hi=4300), dur * 0.1))
    # second job: huge and heavy
    return mix(cascade(dur, 260, 1.25, heavy=0.9, attack=0.12, tail=0.2), cascade(dur, 120, 0.9, heavy=0.5, f_lo=1300, f_hi=3200),
               delay(boom(0.35, 1.2), 0.0))

FIRST = 1.4 * pour_sig("salary", "earn", 1, fs(20))  # frame -6..14, louder: frame 0 must hit
FIRST = mix(delay(whoosh(0.25, 0.25, 1500), 0.0), delay(FIRST, fs(6)))  # sack tip rustle from -12, coins from -6
put(sfx, FIRST, fs(-12)); put(sfx, FIRST, fs(648))  # loop seam: identical signal both ends
for lane in ("earn", "fix"):
    for a, b, kind, month in POURS[lane]:
        if a < 0: continue
        P(pour_sig(kind, lane, month, fs(b - a)), a, PAN[lane])

# ------------------------------------------------------------------ LEAKS + BILLS (event density follows leakK / billsK, frame by frame)
def first_leak(lane, h, start):
    for f in range(start, start + 120):
        if leakK(lane, h, f) > 0: return f
    return start
FLIGHT = {h: 8 for h in HOLES}  # coin flight hole -> target; the first landing of each hole is held back to its LABEL_POP (the label tings with it)
for lane in ("earn", "fix"):
    for f in range(-8, LOOP_AT):
        if f < 60 and lane == "fix": continue  # hook identical: generated once (from earn), centred
        pan = 0.0 if f < 60 else PAN[lane]
        for h in HOLES:
            k = leakK(lane, h, f)
            if k <= 0: continue
            roar_ = lane == "earn" and 334 <= f <= 362
            for _ in range(RG.poisson(k * (0.75 if roar_ else 0.5))):
                land = f + FLIGHT[h] + RG.uniform(0, 1)
                if land < LABEL_POP[h] and (f < 60 or h == "car"): continue
                P(LANDERS[h](RG.uniform(0.5, 0.9) * (0.75 if roar_ else 0.55)), land, pan)
        kb = billsK(lane, f)
        for _ in range(RG.poisson(kb * 0.35)):
            P(crate_land(RG.uniform(0.25, 0.4)), f + 5 + RG.uniform(0, 1), pan * 0.5)

def ting(g=1.0): return mix(note(3136, 0.12 * g, 0.45), note(4699, 0.06 * g, 0.3))
CUES = [(mix(ting(1.0), LANDERS[h](0.8)), LABEL_POP[h], 0.0) for h in ("takeout", "apps", "just5")] + [(mix(ting(1.0), car_land(0.8)), LABEL_POP["car"], PAN["earn"])]

# ------------------------------------------------------------------ HOOK: DAY ticker, empty womp, bubbles
def tick(g=1.0):
    x, y = 0.6 * crack(0.25 * g), note(3520, 0.12 * g, 0.12)
    return mix(x, y)
CUES += [(tick(0.5), int(round(10 + k * 50 / 11.999)), 0.0) for k in range(1, 12)]
def womp(g=1.0, dur=0.55):
    n = int(dur * SR); t = tt(n); f = 260 * np.exp(-t / 0.25) + 70
    return g * 0.4 * np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 + 0.3 * np.sin(2 * np.pi * 14 * t)) * np.minimum(1, t / 0.01) * np.exp(-t / 0.25)
def rattle(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    return g * 0.5 * hp(noise(n) * (RG.random(n) < 0.06), 900) * np.minimum(1, (dur - t) / 0.2)
CUES += [(womp(1.0), 58, 0.0), (rattle(0.4, 0.35), 59, 0.0), (cl(1800, 0.5, 0.25), 60, 0.0), (pop(0.4), 60, -0.3), (pop(0.4), 61, 0.3)]

# ------------------------------------------------------------------ EARN (top, pan -0.3)
E = PAN["earn"]
def step(g=1.0): return mix(thud(0.18 * g), 0.5 * scrape(0.15 * g, 0.05))
def grunt(g=1.0, dur=0.22):
    n = int(dur * SR); t = tt(n)
    return g * 0.35 * lp(noise(n) * (1 + np.sin(2 * np.pi * 110 * t)), 900) * np.sin(np.pi * t / dur)
def breath(g=1.0, dur=0.3):
    n = int(dur * SR); t = tt(n)
    return g * 0.4 * hp(lp(noise(n), 2500), 400) * np.sin(np.pi * t / dur) ** 2
def creak(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    return g * 0.16 * np.sign(np.sin(2 * np.pi * (70 + 20 * np.sin(2 * np.pi * 1.3 * t)) * t)) * lp(noise(n) * 0.3 + 1, 900) * np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.15)
def angry(g=1.0): return mix(pop(0.4 * g), note(311, 0.14 * g, 0.3))
def sack_thud(g=1.0): return mix(thud(1.0 * g), boom(0.3 * g, 0.5), delay(cascade(0.25, 60, 0.35 * g, heavy=0.2), 0.01))
CUES += [(angry(1.0), 90, E), (angry(1.0), 104, E)]
CUES += [(pop(0.35), 142, E), (mix(thud(1.0), clunk(0.35), lp(cl(1500, 0.6, 0.2), 3000)), 148, E)]  # fist slam on the rim
# night shift 1: out the door 156-170, back with +OVERTIME 176-190
CUES += [(step(0.5), f, E - 0.1) for f in (146, 151, 155, 159)] + [(creak(0.4, 0.5), 155, E - 0.2), (clunk(0.35), 168, E - 0.2)]
CUES += [(creak(0.4, 0.5), 175, E - 0.2), (clunk(0.35), 189, E - 0.2)] + [(step(0.7), f, E - 0.1) for f in (178, 183, 188)]
CUES += [(scrape(0.4, 0.3), 179, E), (grunt(0.8, 0.3), 184, E), (sack_thud(0.9), 190, E), (breath(0.5, 0.35), 191, E)]
# pass at the door 216-242 (one leaves, one comes back)
CUES += [(creak(0.45, 0.5), 217, E - 0.2), (clunk(0.35), 241, E - 0.2)] + [(step(0.45), f, E - 0.1) for f in range(214, 246, 5)]
CUES += [(sack_thud(0.8), 246, E), (grunt(0.7, 0.25), 245, E)]
# car rolls in 252-264 + proud horn; key falls 262-270 into the coins; glass cracks 266-272
def tyres(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    return g * (lp(noise(n), 300) * 1.4 + 0.25 * lp(np.sin(2 * np.pi * 48 * t) * (1 + 0.3 * np.sin(2 * np.pi * 3 * t)), 400)) * np.minimum(1, t / 0.1) * np.clip((dur - t) / 0.12, 0, 1)
def horn(g=1.0, dur=0.16):
    n = int(dur * SR); t = tt(n)
    x = np.sign(np.sin(2 * np.pi * 415 * t)) + np.sign(np.sin(2 * np.pi * 523 * t))
    return g * 0.12 * lp(x, 2500) * np.minimum(1, t / 0.01) * np.minimum(1, (dur - t) / 0.02)
def jingle(g=1.0):
    return mix(*[delay(cl(RG.uniform(3800, 6500), 0.7 * g, 0.12), k * 0.018 + RG.uniform(0, 0.01)) for k in range(7)])
CUES += [(tyres(fs(13), 0.6), 252, E + 0.4), (thud(0.25), 264, E + 0.5), (horn(1.0), 265, E + 0.5), (horn(1.0), 270, E + 0.5)]
CUES += [(whoosh(0.2, 0.18, 4000), 262, E), (jingle(0.8), 262, E), (jingle(1.0), 268, E), (cascade(0.2, 80, 0.35), 268, E)]
def glasscrack(g=1.0):
    n = int(0.5 * SR); t = tt(n)
    pew = 0.25 * np.sin(2 * np.pi * (2200 * t - 1100 * t * t)) * np.exp(-t / 0.1)
    return g * mix(crack(0.9), delay(crack(0.6), 0.04), delay(crack(0.45), 0.09), pew, 0.4 * hp(noise(int(0.2 * SR)), 3000) * np.exp(-tt(int(0.2 * SR)) / 0.04))
CUES += [(glasscrack(1.0), 266, E), (crack(0.5), 271, E)]
# MONTH 4: drag the +SECOND JOB sack, tip it, cheer, then the avalanche drains everything 336-360
CUES += [(scrape(0.7, 0.5), 286, E), (grunt(1.0, 0.35), 290, E), (grunt(0.9, 0.3), 296, E + 0.1), (sack_thud(1.2), 298, E)]
def cheer(g=1.0):
    return mix(laugh(0.55 * g, 0.7), delay(laugh(0.45 * g, 0.6), 0.06), 0.6 * breath(0.8 * g, 0.5))
CUES += [(cheer(1.0), 324, E)]
def avalanche(dur, g=1.0):
    y = mix(cascade(dur, 320, 1.0, heavy=1.0, attack=0.15, tail=0.12, f_lo=1500, f_hi=4800), cascade(dur, 160, 0.8, heavy=0.4, attack=0.3, tail=0.1))
    n = int(dur * SR); t = tt(n)
    rumble = lp(noise(n), 1500) * np.minimum(1, t / 0.3) * np.clip((dur - t) / 0.12, 0, 1) * (1 + 0.25 * np.sin(2 * np.pi * 4 * t)) * 0.35
    return g * mix(y, rumble)
CUES += [(avalanche(fs(24), 1.0), 336, E), (cl(2400, 0.4, 0.2), 361, E)]
CUES += [(angry(1.1), 364, E), (angry(1.1), 380, E)]
# they sit down back to back 404-430
CUES += [(step(0.4), f, E) for f in (402, 407, 412)] + [(mix(thud(0.55), scrape(0.2, 0.2)), 414, E - 0.1), (mix(thud(0.5), scrape(0.2, 0.2)), 424, E + 0.1), (breath(0.5, 0.5), 428, E)]
# night crickets (faint), following nightAt
def crickets():
    n = N; t = tt(n)
    nightv = np.interp(t * FPS, np.arange(LEN), [nightAt(f) for f in range(LEN)])
    chirp = (np.sin(2 * np.pi * 30 * t) > 0.2) * ((t % 0.55) < 0.12) + 0.7 * (np.sin(2 * np.pi * 27 * t + 1) > 0.3) * (((t + 0.27) % 0.71) < 0.1)
    return 0.04 * np.sin(2 * np.pi * 4400 * t) * lp(chirp.astype(float), 600) * nightv
CUES += [(crickets(), 0, E - 0.2)]

# ------------------------------------------------------------------ FIX (bottom, pan +0.3)
F = PAN["fix"]
def calm(g=1.0): return mix(pop(0.3 * g), note(523, 0.08 * g, 0.4))
def rip(g=1.0, dur=0.18):
    n = int(dur * SR); t = tt(n)
    return g * 0.6 * hp(noise(n) * (RG.random(n) < 0.35), 2500) * np.minimum(1, t / 0.01) * np.exp(-t / (dur * 0.6))
def clap(g=1.0):
    n = int(0.06 * SR); t = tt(n)
    return g * 0.7 * hp(noise(n), 1200) * np.exp(-t / 0.012)
def slap(g=1.0): return mix(clap(0.9 * g), thud(0.45 * g))
def crunch(g=1.0):
    n = int(0.12 * SR)
    return g * 0.6 * hp(noise(n) * (RG.random(n) < 0.15), 2000) * np.exp(-tt(n) / 0.05)
def sip(g=1.0, dur=0.35):
    n = int(dur * SR); t = tt(n)
    return g * 0.3 * bp(noise(n), 700, 3500) * (0.6 + 0.4 * (np.sin(2 * np.pi * 23 * t) > 0)) * np.sin(np.pi * t / dur) ** 2
def phonetap(g=1.0): return g * 0.6 * mix(note(2900, 0.1, 0.05), 0.3 * crack(0.2))
CUES += [(calm(1.0), 104, F), (calm(1.0), 112, F)] + [(step(0.3), f, F + 0.1) for f in (114, 120, 126, 132)]
for plug in (152, 178, 230):
    CUES += [(rip(0.5, 0.2), plug - 7, F), (rip(0.3, 0.12), plug - 4, F), (slap(0.7), plug, F)]
CUES += [(breath(0.5, 0.5), 160, F - 0.1)]  # sigh at the menu
CUES += [(phonetap(1.0), f, F + 0.1) for f in (168, 171, 174)] + [(note(1760, 0.08, 0.15), 175, F + 0.1)]
CUES += [(crunch(0.7), f, F - 0.1) for f in (180, 182, 184, 186)] + [(whoosh(0.2, 0.15, 3000), 188, F - 0.1), (mix(crunch(0.3), thud(0.08)), 194, F - 0.2)]
CUES += [(scrape(0.15, 0.1), 212, F), (laugh(0.25, 0.5), 214, F), (laugh(0.2, 0.45), 216, F + 0.05), (sip(0.8), 218, F - 0.05), (sip(0.8), 222, F + 0.05), (thud(0.12), 228, F)]
CUES += [(step(0.25), f, F) for f in (398, 403)]

# ------------------------------------------------------------------ SILENCE 429-480
def heart(g=1.0): return mix(thud(0.55 * g), delay(thud(0.3 * g), 0.14))
CUES += [(heart(1.0), f, 0.0) for f in HEARTS]
def roll_coin(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    return g * 0.12 * bp(noise(n), 1500, 6000) * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t)) * np.minimum(1, t / 0.05) * np.minimum(1, (dur - t) / 0.08)
def lonely_keng(g=1.0):
    """a single coin bouncing on the hard floor: ring with a faint room echo"""
    x = mix(cl(3300, 1.0 * g, 0.35, 0.9), 0.4 * thud(0.12 * g))
    return mix(x, delay(0.25 * x, 0.11), delay(0.1 * x, 0.23))
def spin_settle(dur, g=1.0):
    """Euler-disk wobble: taps speeding up and fading, then a last shimmer"""
    n = int(dur * SR); y = np.zeros(n + int(0.3 * SR)); tcur, gap = 0.0, 0.09
    while tcur < dur:
        a = 1 - 0.6 * tcur / dur
        at(y, cl(3600 + 400 * tcur / dur, 0.35 * a * g, 0.04), tcur); tcur += gap; gap = max(0.018, gap * 0.86)
    at(y, cl(3900, 0.25 * g, 0.18), dur)
    return y
CUES += [(roll_coin(fs(LAST_COIN_KENG[0] - LAST_COIN_ROLL), 0.8), LAST_COIN_ROLL, E - 0.1)]
CUES += [(lonely_keng(1.0), LAST_COIN_KENG[0], E - 0.1), (lonely_keng(0.7), LAST_COIN_KENG[1], E - 0.1)]
CUES += [(spin_settle(fs(LAST_COIN_SPIN[1] - LAST_COIN_SPIN[0]), 0.8), LAST_COIN_SPIN[0], E - 0.1)]
CUES += [(cl(4200 if k % 2 else 3900, 0.25, 0.03), f, F + 0.1) for k, f in enumerate(range(TEETER[0], TEETER[1] + 1, 3))]

# ------------------------------------------------------------------ DROP 480
def warm_impact(g=1.0):
    n = int(2.2 * SR); t = tt(n)
    sub = 0.5 * np.sin(2 * np.pi * (52 + 30 * np.exp(-t / 0.08)) * t) * np.exp(-t / 0.7)
    return g * mix(boom(0.9, 2.0), thud(1.0), sub)
CUES += [(warm_impact(1.0), 480, 0.1), (cl(4000, 0.3, 0.1), 478, F)]
GOLD = mix(cascade(2.0, 240, 1.1, heavy=0.45, attack=0.1, tail=0.5, f_lo=2400, f_hi=6200, bright=1.1),
           delay(cascade(1.6, 120, 0.7, attack=0.2, tail=0.6, f_lo=5000, f_hi=8500, bright=1.2), 0.15))  # glitter on top
CUES += [(GOLD, 480, 0.15), (swell(2.2, 0.35), 482, 0.1), (chime(0.6, 1568), 486, F), (note(2093, 0.22, 1.8), 492, F)]
CUES += [(clunk(0.18), f, F + 0.1) for f in LIGHT_CLUNKS] + [(mix(breath(0.7, 0.45), delay(laugh(0.3, 0.5), 0.2)), HUG_JOY, F)]
def dark_tone(dur, g=1.0):
    n = int(dur * SR); t = tt(n)
    return g * 0.18 * lp(np.sin(2 * np.pi * 73.4 * t) + 0.4 * np.sin(2 * np.pi * 110 * t + 0.3 * np.sin(2 * np.pi * 0.5 * t)), 300) * np.minimum(1, t / 0.2) * np.exp(-t / 1.1)
CUES += [(dark_tone(3.0, 1.0), 482, E)]

# ------------------------------------------------------------------ typed captions (one tick per non-space character, at its typing position)
for text, (a, b) in ((CAPTION_1, CAP1), (CAPTION_2, CAP2)):
    CUES += [(tick(0.8), a + k * (b - a) / len(text), 0.0) for k, ch in enumerate(text) if ch != " "]

for sig, f, pan in CUES: P(sig, f, pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


out = master(sfx)
sf.write(OUT / "sfx_only.wav", out.astype(np.float32), SR, subtype="PCM_24")
pk = np.max(np.abs(out)); rms = np.sqrt(np.mean(out ** 2))
print(f"sfx_only.wav {N / SR:.3f}s ({N / SR * FPS:.1f} frames), peak {20 * np.log10(pk):.1f} dBFS, RMS {20 * np.log10(rms):.1f} dBFS, flight {FLIGHT}")
