r"""Insert silence INSIDE one narration line of voice/<ep>/voice_raw.wav (at the longest pause between two of its sentences),
so the picture gets time for an action in the middle of a line. Shifts sentences_raw.json; run pad_voice.py and make_voice.py after.
usage: .venv\Scripts\python.exe scripts\gap_in_line.py cafe 22 3.0"""
import json
import pathlib
import sys

import numpy as np
import soundfile as sf

root = pathlib.Path(__file__).resolve().parent.parent / "voice" / sys.argv[1]
line, gap = int(sys.argv[2]), float(sys.argv[3])
x, sr = sf.read(root / "voice_raw.wav", dtype="float32")
sent = json.loads((root / "sentences_raw.json").read_text(encoding="utf-8"))
s = sent[line - 1]
a, b = int(s["start"] * sr), int(s["end"] * sr)
env = np.convolve(np.abs(x[a:b]), np.ones(240) / 240, "same")
quiet = env < 0.004
# longest quiet run in the middle 80 % of the line
best, run, start = (0, 0), 0, 0
lo, hi = int(0.1 * (b - a)), int(0.9 * (b - a))
for i in range(lo, hi):
    if quiet[i]:
        if run == 0: start = i
        run += 1
        if run > best[1]: best = (start, run)
    else:
        run = 0
cut = a + best[0] + best[1] // 2
print(f"line {line}: pause of {best[1] / sr:.2f} s at {cut / sr:.2f} s, inserting {gap} s")
y = np.concatenate([x[:cut], np.zeros(int(gap * sr), dtype=np.float32), x[cut:]])
for q in sent:
    if q["i"] > line: q["start"] = round(q["start"] + gap, 3)
    if q["i"] >= line: q["end"] = round(q["end"] + gap, 3)
sf.write(root / "voice_raw.wav", y, sr)
(root / "sentences_raw.json").write_text(json.dumps(sent, indent=1), encoding="utf-8")
