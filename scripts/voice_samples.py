"""Render the same narration with several Kokoro voices so the user can pick a narrator by ear.
usage: .venv\\Scripts\\python.exe scripts\\voice_samples.py <out dir> <speed> <text file> voice1 voice2 ...
A voice can be a blend, e.g. am_onyx,am_santa (Kokoro averages the two). One line of the text file = one sentence,
an empty line = a longer pause. Writes <out dir>/<NN>_<voice>.wav (24 kHz mono) and prints each length."""
import pathlib
import sys

import numpy as np
import soundfile as sf
from kokoro import KPipeline

out, speed, text = pathlib.Path(sys.argv[1]), float(sys.argv[2]), pathlib.Path(sys.argv[3])
voices = sys.argv[4:]
out.mkdir(parents=True, exist_ok=True)
lines = text.read_text(encoding="utf-8").splitlines()
SR = 24000
pipes = {}
for n, v in enumerate(voices, 1):
    lang = "b" if v.split(",")[0].startswith("b") else "a"
    pipe = pipes.setdefault(lang, KPipeline(lang_code=lang))
    chunks = []
    for line in lines:
        if not line.strip():
            chunks.append(np.zeros(int(0.5 * SR), dtype=np.float32))
            continue
        a = np.concatenate([np.asarray(x, dtype=np.float32) for _, _, x in pipe(line.strip(), voice=v, speed=speed)])
        chunks += [a, np.zeros(int(0.35 * SR), dtype=np.float32)]
    audio = np.concatenate(chunks)
    audio = audio / max(1e-6, np.abs(audio).max()) * 0.89  # same peak level for a fair comparison
    name = f"{n:02d}_{v.replace(',', '+')}.wav"
    sf.write(out / name, audio, SR)
    print(name, round(len(audio) / SR, 1), "s")
