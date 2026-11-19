# Local setup on this machine (added by us; the rest of this folder is rea-video's skill, Apache-2.0, commit 2f50ab3)

- CLI installed in its own venv: `C:/Users/pc/Documents/thanh/tools/rea-video/.venv/Scripts/rea-video.exe`
  (repo clone at `C:/Users/pc/Documents/thanh/tools/rea-video`, installed with `pip install -e ".[ocr]"`, opencv de-duplicated).
- Always export `PYTHONUTF8=1 PYTHONIOENCODING=utf-8` first (the Windows console cannot print the Chinese help otherwise).
- No VLM configured: run `decompose` without `--vlm`; Claude does the visual review itself (`review` → fill answers → `apply-review`).
- Use `--lang en` for reports. Competitor videos are private study only: keep inputs and outputs under `video-ai/out/_ref/` (gitignored),
  never publish them.
- For this channel we mostly need: shot list and cut rhythm, camera framing/moves, what each shot shows (narrative role),
  overlays/text timing, audio/beat sync. The "is it AI / live" call matters little (the competitor is 2D code/animation).
