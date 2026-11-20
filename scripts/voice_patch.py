"""Rebuild voice/<ep>/voice_raw.wav after a script edit, reusing the old take of every unchanged line and synthesising only
the new or edited ones with Kokoro (same voice, speed and gap as the first take).
usage: KOKORO_SPEED=0.95 KOKORO_GAP=0.45 .venv\\Scripts\\python.exe scripts\\voice_patch.py <ep> <voice> <old_raw.wav> <old_sentences_raw.json>
Writes voice.wav + sentences.json (unpadded) and removes voice_raw.wav / sentences_raw.json / words.json, so the next steps are
pad_voice.py (it re-creates the raw copies) and make_voice.py (Whisper only)."""
import json
import os
import pathlib
import sys

import numpy as np
import soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parent.parent / "voice" / sys.argv[1]
VOICE, OLD_WAV, OLD_SENT = sys.argv[2], pathlib.Path(sys.argv[3]), pathlib.Path(sys.argv[4])
SPEED = float(os.environ.get("KOKORO_SPEED", 0.95))
GAP = float(os.environ.get("KOKORO_GAP", 0.45))
SR = 24000

lines = [l.strip() for l in (ROOT / "script.txt").read_text(encoding="utf-8").splitlines() if l.strip()]
old, sr = sf.read(OLD_WAV, dtype="float32")
assert sr == SR
take = {s["text"]: old[int(round(s["start"] * SR)):int(round(s["end"] * SR))] for s in json.loads(OLD_SENT.read_text(encoding="utf-8"))}

pipe = None
chunks, sent, t = [], [], 0.0
for i, line in enumerate(lines):
    if line in take:
        a, src = take[line], "reused"
    else:
        if pipe is None:
            from kokoro import KPipeline
            pipe = KPipeline(lang_code="a")
        a = np.concatenate([np.asarray(x, dtype=np.float32) for _, _, x in pipe(line, voice=VOICE, speed=SPEED)])
        src = "NEW"
    print(f"line {i + 1}: {src} {len(a) / SR:.2f} s")
    sent.append({"i": i + 1, "start": round(t, 3), "end": round(t + len(a) / SR, 3), "text": line})
    chunks += [a, np.zeros(int(GAP * SR), dtype=np.float32)]
    t += len(a) / SR + GAP
audio = np.concatenate(chunks)
sf.write(ROOT / "voice.wav", audio, SR)
(ROOT / "sentences.json").write_text(json.dumps(sent, indent=1), encoding="utf-8")
for n in ("voice_raw.wav", "sentences_raw.json", "words.json"):
    if (ROOT / n).exists():
        (ROOT / n).unlink()
print("voice.wav", round(len(audio) / SR, 2), "s")
