---
name: episode-valet-pixar
description: "VALET (approved 2026-12-05): 22 s silent Pixar-3D AI short, both fake being rich on a first date; files in experiments/valet, pipeline Z-Image master -> Qwen-Edit keys -> Wan clips"
metadata:
  node_type: memory
  type: project
  originSessionId: 0593592a-82cd-4ddd-8bcb-13bb23273f03
  modified: 2026-12-05T10:25:53.594Z
---

User approved script "VALET" v2 on 2026-12-05 (modelled on easyai.production's 'pay with a dish sponge' reel, 115K likes, see experiments/ref_analysis).

- Story: show-off guy in tux + date in red gown at a restaurant valet; red sports car turns out to be an old lady's; his ride is a yellow delivery scooter; she pulls a matching yellow delivery cap from her gold clutch (she was faking too); they laugh and ride off. Clues planted: his phone shows a delivery-app icon at 3 s, she always clutches the purse. Silence beat after each twist.
- Continuity rules: locked descriptions in experiments/valet/bible.py; one set, door light left / blue street right, cars enter/exit right, camera never crosses the line; every close-up is a Qwen-Image-Edit-2509 redraw of the cleaned master (K/master.png); continuous shots chain last frame -> first frame.
- Pipeline script: experiments/valet/shots.py (clean / keys / anim). Master = Z-Image seed 44.
- Z-Image habits to fix in prompts or by Qwen-Edit: red clown noses, parked cars in the background.
- Qwen-Edit-2509 Q4_K_S (12 GB) + fp8 text encoder (9 GB) on 8 GB VRAM/16 GB RAM is slow; a game running on the GPU made the first edit take 10+ min/step. Ask the user to close GPU apps before long renders. HF downloads with curl can silently truncate: verify sizes.

- 2026-12-05 first cut delivered: out/valet.mp4 + out/valet_caption.mp4 (23.5 s, 1080x1920, 32 fps via ffmpeg minterpolate, no audio). Timings with GPU free: Qwen-Edit key ~2 min, Wan 49 frames ~5 min, 73 frames ~7.5 min; whole film ~1 h 15 min.
- Lesson: Wan swaps who acts when two similar people are near the target (the date got into the car instead of the old lady); naming the newcomer as 'a different person' and saying who stays still fixed it. Starting from a Qwen key with the newcomer already placed did worse (car left empty). Weak shots kept: S3 no tip, S5 not frozen, S7 not giggling.

- Sound (user asked for Disney-like voices, English): experiments/valet/audio/audio.py, run with video-ai/.venv (Kokoro 0.9.4 lives only there). Cast: narrator bm_george 0.95x; Leo am_michael -1.5 st; Mia af_bella +1 st; old lady bf_emma -2.5 st 0.85x; valet am_puck +2.5 st (ffmpeg rubberband). Kokoro pads ~0.3 s silence per line: trim it and auto-schedule lines so none overlap. Music Kevin MacLeod CC BY 4.0 (Lobby Time / Sneaky Snitch / Fluffing a Duck) needs credit in the description; SFX synthesised with ffmpeg aevalsrc; keep SFX ~-15 dB under voice.

- User found Kokoro "not Disney"; switched to ElevenLabs (user's Starter account; key in C:\Users\pc\.elevenlabs_key, never print it). audio/audio_el.py: eleven_v3 with audio tags ([gasps], [laughs]...), narrator George (premade), Mia = Libby - Animated (library), Leo/Lady/Valet = Voice Design previews #0 saved to the account (el/cast.json); alternatives in out/voice_options.mp3. v3 tags add breaths/laughs, so each line has a max length + fade. Lines are placed on mouth-open frames found from 6 fps face crops (review/lips/).

Related: [[local-comfyui-pipeline]], [[competitor-kind-umbrella]].
