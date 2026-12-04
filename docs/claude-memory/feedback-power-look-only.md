---
name: feedback-power-look-only
description: "User 2026-11-23: visuals got uglier and less clear since karate; rebuild every episode on the exact Power/Weight renderer look, not new chunky rigs"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 4003487e-6bb2-4bd6-a79d-aff6156d16a5
  modified: 2026-11-23T08:16:33.544Z
---

On 2026-11-23, after the "started" episode (motivation vs discipline, well), the user said: "the images you use are getting less beautiful and less clear than the earlier videos". They also did not like that script.

**Side-by-side diagnosis** (scratchpad cmp_all.jpg):

| | Power (188K) / Weight (66K) | Karate / Started |
|---|---|---|
| Figures | Thin neon lines that glow in a vivid colour: orange or gold hero, red pain, blue/green spirits | Chunky white/grey tubes with thick black outlines, which look cartoonish |
| Title | Elegant serif equation `X + Y = ?` with coloured words, centred, plus a small counter line | Condensed meme-style sans with a heavy stroke |
| Set | ONE cinematic set with haze, light rays, particles and weather that changes | 4–5 flat sets: brown desert, flat blue water, plain rooms |
| Mood | A colour/glow change carries the emotion | Grey, dull figures |

**Why:** each new build let an agent invent a fresh rig and HUD (`karate/rig.tsx`, `started/fig.tsx`) instead of reusing the proven look. The style drifted every time.

**How to apply:**
- Every new episode reuses the Power/Weight rendering code as-is:
  - `src/episodes/power/neon.tsx` for the figures, labels and glow;
  - the `power/scene.tsx` serif title block;
  - `weight/world.tsx` and `weight/figs.tsx` for the atmosphere.
- Tell any build agent to copy those files and not to draw new figure styles.
- Hero = vivid neon orange/gold. Mockers/others = dim white/grey neon.
- One set, cinematic haze.
- Compare frame 0 side by side with a Power frame before rendering.

Related: [[feedback-channel-visual-style]], [[lift-formula]], [[feedback-simple-hook-first]].


**2026-11-26 update:** neon figures dropped by the user. Use 3D sets with the white default figure, see [[feedback-3d-white-figures]].
