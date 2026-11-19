"""SFX for the three phone parts of "Be so good" v3 (SoGoodPart1..3 in src/episodes/sogood/Film3.tsx, each <= 15 s).
usage: .venv/Scripts/python.exe audio/make_audio_sogood_parts.py -> audio/sogood/sfx_only_part{1,2,3}.wav
Reuses the synths and segment timing of make_audio_sogood_v3.py.
Music (FUNK UNIVERSO, laid in the YouTube app): part 1 from 0:00, part 2 from 0:05.7, part 3 from 0:15.8 (the 808 drop lands on the arena lights)."""
import pathlib
import re

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
v3 = (HERE / "make_audio_sogood_v3.py").read_text(encoding="utf-8")
exec(v3[: v3.index("\nsfx = np.zeros")])  # synths, SEG, at(), court()

film = (HERE.parent / "src" / "episodes" / "sogood" / "Film3.tsx").read_text(encoding="utf-8")
PARTS = [dict(zip(("from", "to", "tail"), map(int, m))) for m in re.findall(r"\{ from: (\d+), to: (\d+), tail: (\d+) \}", film)]
IDS = ["juggle", "truck", "chop", "sofa", "court"]


def juggle(P):
    put(P, fades(street(fs(P.n) + 0.1, 0.35), 0.0, 0.3), 0)
    rr = np.random.default_rng(3)
    for k, f in enumerate(range(80, int(P.n) - 6, 4)): put(P, shutter(0.85 if f < 165 else 0.7), fs(f + rr.integers(0, 3)), pan=(-0.5 if k % 2 else 0.5))
def truck(P):
    put(P, thud(1.0), fs(at("truck", 76))); put(P, thud(0.6), fs(at("truck", 91)), pan=-0.3)
def chop(P):
    for k, l in enumerate((19, 38, 57)): put(P, chunk(0.7 + 0.1 * k), fs(at("chop", l)), pan=0.15)
    put(P, crack(1.1), fs(at("chop", 76)), pan=0.1)
    for l in (95, 105, 113, 119, 122, 125): put(P, crack(0.45), fs(at("chop", l)), pan=0.1)
    put(P, bounce(0.5), fs(at("chop", 137)), pan=-0.2)
def sofa(P):
    put(P, whoosh(0.5, 0.8), fs(at("sofa", 63)) + 0.05)
def court_(P):
    for c in (-60, -30, 0):
        hit = court(c + 32)
        if c < 0: put(P, clang(0.7), fs(hit), pan=0.4); put(P, bounce(0.5), fs(hit + 14), pan=0.1)
        else: put(P, swish(0.6), fs(hit), pan=0.4)
    put(P, boom(1.0, 1.2), fs(court(40)))
    for k in range(4): put(P, clunk(0.8), fs(court(40 + 2 * k)), pan=(-0.6, -0.2, 0.2, 0.6)[k])
    put(P, buzzer(0.6), fs(court(46)))
    SW = court(66); end = SEG["court"]["start"] + SEG["court"]["len"]
    put(P, swish(1.2), fs(SW), pan=0.35); put(P, boom(0.7, 0.9), fs(SW)); put(P, roar(fs(end - SW), 0.9), fs(SW))
    rr = np.random.default_rng(5)
    for k, d in enumerate(range(4, int(end - SW), 6)): put(P, shutter(0.6), fs(SW + d + rr.integers(0, 3)), pan=(-0.6 if k % 2 else 0.6))
FX = {"juggle": juggle, "truck": truck, "chop": chop, "sofa": sofa, "court": court_}


class Part(np.ndarray):
    pass


for k, p in enumerate(PARTS):
    a = SEG[IDS[p["from"]]]["start"]; b = SEG[IDS[p["to"]]]["start"] + SEG[IDS[p["to"]]]["len"] + p["tail"]
    pad = int(SR * 2)  # events are placed in film time, with room before the part for tails that start earlier
    full = np.zeros((int(round(SR * b / FPS)) + pad, 2)).view(Part); full.n = b
    for sid in IDS[p["from"]: p["to"] + 1]: FX[sid](full)
    y = np.asarray(full[int(round(SR * a / FPS)): int(round(SR * b / FPS))])
    y = fades(y, 0.03, 0.25) if y.ndim == 1 else np.stack([fades(y[:, 0], 0.03, 0.25), fades(y[:, 1], 0.03, 0.25)], 1)
    m = np.max(np.abs(y)); y = y * 0.8 / m
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    y = np.tanh(y / db(-3)) * db(-3)
    sf.write(OUT / f"sfx_only_part{k + 1}.wav", y.astype(np.float32), SR, subtype="PCM_24")
    print(f"part{k + 1}: film frames {a}-{b}  {len(y) / SR:.2f}s")
