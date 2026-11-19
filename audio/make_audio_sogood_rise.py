"""SFX for the RISE cut of "Be so good" (src/episodes/sogood/Film2.tsx, segment table in rise.ts). Reuses the synths of
make_audio_sogood.py. usage: .venv/Scripts/python.exe audio/make_audio_sogood_rise.py -> audio/sogood/sfx_only_rise.wav
Impacts grow scene by scene (truck thud -> log crack -> roll-up door + sub boom -> 1,000 + sub boom + shutters), one whoosh per
moving transition, near silence on the sofa before the climax."""
import json
import pathlib
import re

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
base = (HERE / "make_audio_sogood.py").read_text(encoding="utf-8")
exec(base[: base.index("\nsfx = np.zeros")])  # the synths and helpers only

rise = (HERE.parent / "src" / "episodes" / "sogood" / "rise.ts").read_text(encoding="utf-8")
SEG = {m[0]: {"start": int(m[1]), "len": int(m[2]), "map": json.loads(m[3])}
       for m in re.findall(r'\{ id: "(\w+)", start: (\d+), len: (\d+), map: (\[.*?\]\]) \}', rise)}
LEN = int(re.search(r"RISE_LEN = (\d+)", rise)[1])
N = int(round(SR * LEN / FPS))


def out_of(seg, local):
    """absolute out frame where the scene's own frame `local` is shown"""
    s = SEG[seg]; m = s["map"]
    for a, b in zip(m, m[1:]):
        if local <= b[1]: return s["start"] + a[0] + (local - a[1]) / (b[1] - a[1]) * (b[0] - a[0])
    return s["start"] + m[-1][0] + (local - m[-1][1])
def local_of(seg, o):
    m = SEG[seg]["map"]
    for a, b in zip(m, m[1:]):
        if o <= b[0]: return a[1] + (o - a[0]) / (b[0] - a[0]) * (b[1] - a[1])
    return m[-1][1] + (o - m[-1][0])


def boom(g=1.0, dur=0.9):
    """a sub hit under the big flips"""
    n = int(dur * SR); t = tt(n)
    x = np.sin(2 * np.pi * np.cumsum(38 + 70 * np.exp(-t * 9)) / SR) * env(n, 0.002, dur * 0.5, 4)
    return g * (x + 0.25 * lp(noise(n), 900) * env(n, 0.001, 0.08, 5))
def thud(g=1.0):
    n = int(0.35 * SR); t = tt(n)
    return g * (np.sin(2 * np.pi * np.cumsum(70 + 60 * np.exp(-t * 30)) / SR) * env(n, 0.001, 0.12, 5) + 0.3 * bp(noise(n), 200, 1500) * env(n, 0.0005, 0.03, 5))
def chunk(g=1.0):
    """the axe biting the log without splitting it"""
    n = int(0.2 * SR); t = tt(n)
    return g * (bp(noise(n), 400, 2500) * env(n, 0.0003, 0.02, 5) + 0.6 * np.sin(2 * np.pi * np.cumsum(180 + 100 * np.exp(-t * 60)) / SR) * env(n, 0.0005, 0.05, 5))


sfx = np.zeros((N, 2))
fs = lambda f: f / FPS
# 1 truck: the bumper shoves the doubter, he lands on the kerb; whip out
put(sfx, thud(1.0), fs(out_of("truck", 76)))
put(sfx, thud(0.6), fs(out_of("truck", 91)), pan=-0.3)
put(sfx, whoosh(0.32, 0.9, 3500), fs(SEG["mosquito"]["start"]) - 0.22)
# 2 mosquito: the whine (loud near the ear, gone at the slap), the slap; the white flash out
s = SEG["mosquito"]; n6 = int(fs(s["len"]) * SR); o6 = tt(n6) * FPS; t6 = np.array([local_of("mosquito", o) for o in o6])
near = 0.35 + 0.65 * np.clip((t6 - 56) / 16, 0, 1) * (t6 < 76) + 0.5 * (t6 >= 76)
near = near * (1 - 0.9 * ((t6 > 86) & (t6 < 92)))
put(sfx, whine(n6 / SR, 1.0, lp(near, 20)), fs(s["start"]), pan=0.2)
put(sfx, slap(1.1), fs(out_of("mosquito", 86)))
# 3 chop: three bites, the crack on the flip; the drop out
for k, l in enumerate((19, 38, 57)): put(sfx, chunk(0.7 + 0.1 * k), fs(out_of("chop", l)), pan=0.15)
put(sfx, crack(1.1), fs(out_of("chop", 76)), pan=0.1)
put(sfx, whoosh(0.3, 0.8, 2500), fs(SEG["river"]["start"]) - 0.2)
# 4 river: water, fading into the iris
s = SEG["river"]; put(sfx, fades(river(fs(s["len"]), 0.5), 0.05, 0.35), fs(s["start"]))
# 5 garage: the door on the drop + a sub boom
put(sfx, rollup(1.0), fs(out_of("garage", 76)) - 0.02, pan=0.25)
put(sfx, boom(0.8), fs(out_of("garage", 76)))
# 6 sofa: silence; the push through the window; 7 the street
put(sfx, whoosh(0.5, 0.8), fs(out_of("sofa", 63)) + 0.05)
put(sfx, fades(street(fs(LEN - out_of("sofa", 76)), 0.35), 0.15, 0.4), fs(out_of("sofa", 76)))
# 7 juggle: 1,000 = a sub boom + a shutter for every flash
f7 = out_of("juggle", 76)
put(sfx, boom(1.0, 1.2), fs(f7))
for i, d in enumerate((0, 6, 14, 21, 29, 34, 43, 52, 58, 66)):
    put(sfx, shutter(0.95 - 0.04 * i), fs(f7 + d), pan=(-0.5 if i % 2 else 0.5))

def norm(x, p=0.9): m = np.max(np.abs(x)); return x * p / m if m else x
y = norm(sfx, 0.8)
y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
y = np.tanh(y / db(-3)) * db(-3)
sf.write(OUT / "sfx_only_rise.wav", y.astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only_rise.wav {len(y) / SR:.3f}s  door {out_of('garage', 76):.1f}  1000 {f7:.1f}")
