---
name: local-comfyui-pipeline
description: "Free local AI image+video pipeline installed 2026-11-23 at C:\\Users\\pc\\ComfyUI (RTX 4060 8GB): Z-Image Turbo stills + Wan 2.2 14B image-to-video is the working combo; settings, timings, weak spots"
metadata:
  node_type: memory
  type: project
  originSessionId: 2ef24908-4014-4a38-946c-4a71acc15f32
  modified: 2026-12-03T17:01:10.313Z
---

Installed 2026-11-23 to test the painterly 2D look of [[competitor-kind-umbrella]]. Machine: RTX 4060 8 GB, 16 GB RAM, torch 2.14 cu126. ~60 GB of models.

- ComfyUI at C:\Users\pc\ComfyUI (venv inside). Start: `venv/Scripts/python main.py --listen 127.0.0.1 --port 8188 --disable-auto-launch`. Custom node ComfyUI-GGUF.
- **Best stills: Z-Image Turbo** (z_image_turbo_int8_convrot + qwen_3_4b_fp8_mixed via CLIPLoader type `lumina2` + ae VAE; ModelSamplingAuraFlow shift 3; 9 steps res_multistep/simple cfg 1; ConditioningZeroOut negative; 1344x768) → ~60 s. Follows long English prompts: correct 2-person staging, NYC street, and a 90s Disney 2D look from the prompt alone.
- SDXL route (NovaCartoonILV6 + Disney_Renaissance LoRA) gives Disney linework but fails multi-person actions, bleeds colours, pulls European old towns; restyling Z-Image output with it at denoise 0.5 made things worse. Don't use.
- **Best video: Wan 2.2 I2V A14B** GGUF Q4_K_S high+low + lightx2v 4-step LoRAs (2+2 steps, cfg 1, euler simple, shift 5), wan_2.1_vae, 960x544, 97 frames @16 fps = 6 s → ~13 min. Characters, faces and style hold; interactions (hand on shoulder, smile, cup set down) work. Weak: does not follow multi-step action exactly (asked to catch falling boxes, he crouched instead), fallen boxes smeared into a blob, 16 fps needs interpolation.
- Wan 2.2 TI2V 5B (Q8): ~12 min per 6 s, but the user found its walk unconvincing; 14B is the one to use.
- **2026-12-03 Pixar/Disney 3D test:** Z-Image Turbo gives a convincing modern Pixar 3D look from the prompt alone (kid pushing boulder at sunset; old man with curly white hair, shearling coat, coffee + dollar, like the competitor 'Be kind' frame). Weak: cardboard-sign text comes out gibberish (prompt 'blank sign'), noses drift round/clownish. Durable scripts now in ai-gen-video-history/experiments/disney3d/ai/comfy_run.py (still + Wan I2V). Running the downloaded rife-ncnn-vulkan.exe was blocked by the permission classifier; use ffmpeg minterpolate or ask the user.
- Blender route (experiments/disney3d/blender/push_scene.py, Blender 4.5 portable at C:\Users\pc\Blender, EEVEE ~1-2 s/frame at half res) gave a toy/clay look, far below the AI stills; procedural code characters can't reach Pixar faces.
- Scripts were in the session scratchpad (not durable); rebuild from these settings.
- Sharpness (2026-12-06): Wan clips are 544x960, so a plain lanczos stretch to 1080x1920 looks soft (user noticed). Fix: Real-ESRGAN x2plus (ComfyUI/models/upscale_models/RealESRGAN_x2plus.pth, via spandrel, weights_only) on the 16 fps frames, blended 75/25 with lanczos to keep beard texture, ~500 frames in ~8 min; script experiments/tonight/v2/upscale.py -> clips_hd, assemble crops to 1080x1920. Send phone copies at crf 18 (~24 MB, under the 30 MiB limit).
