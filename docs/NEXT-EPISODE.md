# Next episode: start here

Handover note for the next short on @YourselfStories (state as of 2026-12-08).

## 1. Read first
- `docs/claude-memory/MEMORY.md`: the index of every rule, competitor study and past result. Copy the folder into the Claude memory folder on a new machine.
- `.claude/skills/viral-shorts/SKILL.md`: the three formats (N / F1 / F2), the 6-point million-view gate, the losing patterns, the first-second and rewatch toolkit. Use it for every new script.
- `.claude/skills/script-expert/` (story skeleton) and `.claude/skills/shorts-craft/` (camera, motion, writing).
- `docs/claude-memory/channel-results.md`: views and retention of every published short. Add the newest numbers before pitching.
- `docs/claude-memory/script-ideas-log.md`: every idea already pitched, built or rejected. Do not pitch one of them again.

## 2. Rules the user set (do not break)
- Never build or render until the user approves the full script. A revision the user orders counts as approval.
- Rotate the core message: the next episode must not repeat the last one's theme (THE MAZE = "start before the plan is perfect; mistakes become the map").
- Look v3: colour, dense lit sets, big crisp hero object, mirror or wet floor, fill the frame, counters on objects, minimal HUD. Make a look-test still first.
- White round-head figures, no faces (emotion = body + sweat). No orange hero.
- Text between y 270 and 1650 (phone safe area). Captions on screen for at least 2 s.
- One mild shake at the payoff only. No black "N DAYS LATER" cards.
- No PowerShell Set-Content for edits (it breaks UTF-8).

## 3. How an episode is built
1. The integrator writes `src/episodes/<ep>/tl.ts` (timeline, camera, words contract), stub files with final export names, `scene.tsx`, `Film.tsx`, and registers it in `src/Root.tsx`.
2. Parallel agents own `world.tsx`, the cast files, `hud.tsx` and `audio/make_audio_<ep>.py`. Each checks its own stills.
3. Integration stills: `node scripts/stills.mjs <Comp> out/<ep>/int1/s_ <frames> 0.4`. Check depth order, labels, safe area and the loop seam.
4. Render: `TEMP=C:/remotion-tmp npx remotion render src/index.ts <Comp> out/<ep>/<ep>_video.mp4 --gl=angle --concurrency=5`
5. Audio: `.venv/Scripts/python.exe audio/make_audio_<ep>.py`, then mux:
   `ffmpeg -i video.mp4 -i audio/<ep>/sfx_only.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest <ep>_sfx-only.mp4`
6. Phone copy: `ffmpeg -i <ep>_sfx-only.mp4 -c:v libx264 -crf 22 -c:a copy <ep>_phone.mp4`
7. Packaging (title, description, tags, FB caption) goes in `out/<ep>/post-text.txt`.

## 4. Lessons from THE MAZE build (2026-12-08)
- In a 3/4 view, wall height must stay below figure height: 150 px hedges hid 130 px figures (each row is only 94 px deep), so they were cut to 105.
- Draw floor labels on a top layer after all walls, or walls hide them.
- Two figures starting in one spot crowd frame 0: separate them by at least 170 px and keep their labels side by side.
- Every key beat that happens behind a wall (the gate hold) needs its own camera push.
- Insert cards (the notebook) must be big (about half the screen) and placed so they never cover the action happening at that moment.

## 5. Latest episodes (source in `src/episodes/`, scripts in `SCRIPT-*.md`)
| Episode | Composition | Script | Status |
|---|---|---|---|
| THE MAZE (action taker vs perfectionist) | MazeFilm | SCRIPT-maze.md | built 12-08, revised (both start outside), post text ready |
| 999 SHOTS | ShotsFilm | SCRIPT-999shots.md | built, user: "ok but not great" |
| Self-doubt sling | SlingFilm | SCRIPT-franchise3.md | built and packaged |
| Skip, Avatar, Car 3AM, Bury, Lights | see Root.tsx | SCRIPT-skip-button.md, SCRIPT-avatar99.md, SCRIPT-car3am.md, SCRIPT-franchise3.md | built |

Outputs (`out/`) and audio wavs are git-ignored: re-render from source when needed.

## 6. Next step
Ask the user for the numbers of the last published shorts, log them in `channel-results.md`, diagnose, then pitch new ideas with the viral-shorts gate (new theme, checked against `script-ideas-log.md` and the competitor lists).
