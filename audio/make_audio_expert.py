"""SFX for "Every expert was once a beginner." (src/episodes/expert, 990 frames = 33 s).
usage: .venv/Scripts/python.exe audio/make_audio_expert.py -> audio/expert/sfx_only.wav
FUNK UNIVERSO is laid by the user from song 0:15.25: its 808 drop (20.28 s) lands on the drift flip (film frame 151)."""
import pathlib

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
db_src = (HERE / "make_audio_doubters.py").read_text(encoding="utf-8")
exec(db_src[: db_src.index("\nsfx = np.zeros")])  # all synths incl. laugh, pop, strum, engine, firework, splash, applause, roar...
OUT = HERE / "expert"
OUT.mkdir(exist_ok=True)
LENS = {"drift": 300, "bowling": 229, "belt": 290}  # keep in sync with src/episodes/expert/common.tsx
S, _a = {}, 0
for _k, _l in LENS.items(): S[_k] = _a; _a += _l
LEN = _a
N = int(round(SR * LEN / FPS))

sfx = np.zeros((N, 2))
ev = []
# ---- cues per scene: (signal, local frame, pan) — filled from each scene file's "Sound cues" header
CUES = {"drift": [(laugh(0.65, 4.9), 0, 0.4)] + [(pop(0.3), f, 0.3) for f in (0, 56, 94, 132)] + [(hiss(0.4, 0.5), 0, -0.2), (crack(0.5), 0, -0.2)] + [(clunk(0.2), f, -0.2) for f in (4, 7, 10, 14)] + [
              (pop(0.25), f, 0.0) for f in (37, 75, 113)] + [(engine(0.45, 0.5, 70, 110), 37, 0.0), (hiss(0.7, 0.5), 50, 0.0)] + [(clunk(0.25), f, 0.0) for f in (55, 58, 62)] + [
              (engine(0.6, 0.35, 50, 45), 75, 0.0), (clunk(0.6), 94, 0.0), (engine(0.2, 0.4, 45, 25, 1.0), 94, 0.0), (note(392, 0.3, 0.5), 99, 0.0)] + [(pop(0.1), round(113 + k), 0.3) for k in range(0, 12, 2)] + [
              (engine(0.6, 0.5, 80, 120), 113, 0.0), (thud(1.0), 132, 0.0), (crack(0.6), 132, 0.0), (engine(0.15, 0.4, 70, 40), 145, 0.0),
              (whoosh(0.15, 0.6, 1500), 147, 0.0), (boom(1.0, 1.4), 151, 0.0), (roar(5.0, 0.45), 151, 0.0), (engine(0.5, 0.3, 120, 140), 151, 0.0),
              (hiss(0.9, 0.6), 166, 0.0), (engine(1.0, 0.8, 160, 130), 166, 0.0), (whoosh(0.8, 0.5, 900), 168, 0.0), (whoosh(0.3, 0.9, 1800), 203, 0.0), (thud(0.3), 205, 0.0), (engine(3.0, 0.35, 110, 140), 151, 0.4),
              (engine(0.6, 0.9, 130, 190), 227, 0.0), (whoosh(0.5, 0.7), 230, 0.0), (boom(0.8, 1.0), 246, 0.0), (chime(0.6, 1568), 246, 0.0), (roar(2.0, 0.9), 246, 0.0),
              (hiss(0.5, 0.4), 247, 0.0), (whoosh(0.5, 0.5), 252, 0.4), (thud(0.4), 262, 0.0)] + [(pop(0.12), f, (k % 2) - 0.5) for k, f in enumerate(range(246, 262, 3))] + [ (applause(1.2, 0.6, 80), 265, 0.0), (roar(0.8, 0.4), 274, 0.0)], "bowling": [(thud(0.15), f, 0.0) for f in (0, 9, 16)] + [(hiss(0.3, 0.2), 13, 0.0), (thud(0.6), 25, 0.0), (engine(1.2, 0.25, 40, 55), 25, 0.0),
                (crack(1.0), 60, 0.0), (boom(0.6, 0.8), 60, 0.0)] + [(clunk(0.25), f, (k % 3 - 1) * 0.4) for k, f in enumerate(range(61, 76, 2))] + [
                (chime(0.6, 1568), 63, 0.0), (swell(1.0, 0.5), 63, 0.0), (applause(1.5, 0.5, 60), 64, 0.0), (whoosh(0.4, 0.4, 900), 80, 0.0), (whoosh(0.5, 0.5, 900), 94, 0.0),
                (swell(0.5, 0.3), 100, 0.0), (boom(0.6, 0.8), 117, 0.0)] + [(thud(0.25), f, -0.2) for f in (117, 136, 155)] + [
                (engine(0.3, 0.15, 40, 50), 118, 0.2), (engine(0.5, 0.15, 40, 50), 137, 0.2), (engine(0.55, 0.15, 40, 50), 156, 0.2)] + [
                (x, f, 0.3) for f in (126, 151, 172) for x in (clunk(0.6), note(196, 0.35, 0.4))] + [(thud(0.5), 141, -0.3)] + [(pop(0.08), f, 0.3) for f in range(117, 176, 4)] + [
                (whoosh(0.2, 0.3), 188, 0.0), (chime(0.4, 1047), 198, 0.0), (pop(0.2), 206, 0.0), (pop(0.2), 212, 0.0)],
        "belt": [(scrape(0.3, 0.2), 0, 0.0), (pop(0.4), 12, 0.0)] + [(x, f, 0.0) for f in (21, 59, 103, 122) for x in (thud(0.4), whoosh(0.2, 0.3))] + [(slap(0.3), f, 0.0) for f in (29, 67, 111, 130)] + [
             (whoosh(0.3, 0.5), f, 0.0) for f in (33, 71, 105, 125)] + [(x, f, 0.0) for f in (40, 78, 116, 135, 145, 154) for x in (thud(0.9), slap(0.6), pop(0.2))] + [
             (laugh(0.6, 0.55), 41, -0.4), (laugh(0.3, 0.45), 79, -0.4)] + [(whoosh(0.25, 0.3), f, 0.0) for f in (103, 122, 140, 149)] + [(hiss(0.55, 0.15), 122, 0.0),
             (pop(0.6), 173, 0.0), (boom(0.7, 1.0), 173, 0.0), (roar(1.0, 0.4), 173, 0.0), (whoosh(0.6, 0.6, 900), 178, 0.0), (applause(1.8, 0.2, 25), 178, 0.0), (slap(0.4), 196, 0.0),
             (thud(0.5), 199, 0.0), (whoosh(0.3, 0.5), 204, 0.0), (whoosh(0.6, 0.6, 800), 211, 0.0), (boom(1.0, 1.4), 230, 0.0), (thud(1.0), 230, 0.0), (chime(0.7, 1568), 232, 0.0),
             (roar(2.0, 0.9), 232, 0.0), (applause(1.8, 0.8, 90), 236, 0.0), (thud(0.4), 246, 0.0), (swell(1.4, 0.4), 238, 0.0)] + [(thud(0.25), f, 0.0) for f in (259, 269, 279)] + [(roar(0.8, 0.5), 262, 0.0), (whoosh(0.25, 0.9, 1500), 283, 0.0)]}
for k, cues in CUES.items():
    ev += [(sig, S[k] + f, pan) for sig, f, pan in cues]

for sig, f, pan in ev: put(sfx, sig, fs(f), pan=pan)


def master(y):
    m = np.max(np.abs(y)); y = y * 0.8 / m if m else y
    y = y * db(-22) / max(np.sqrt(np.mean(y ** 2)), 1e-9)
    return np.tanh(y / db(-3)) * db(-3)


sf.write(OUT / "sfx_only.wav", master(sfx).astype(np.float32), SR, subtype="PCM_24")
print(f"sfx_only.wav {N / SR:.2f}s")
