---
name: feedback-3d-white-figures
description: "User 2026-11-26 asked for 3D sets + white figures; after seeing SANDBAGS (first 3D build) on 2026-11-27 they asked to go back to 2D. Keep the white default figure, build in 2D"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 4003487e-6bb2-4bd6-a79d-aff6156d16a5
  modified: 2026-11-26T17:17:03.323Z
---

- **2026-11-26:** the user asked for 3D sets and camera like Simply's new videos, with the white default stick figure and no neon. SOME PEOPLE ARE SANDBAGS (src/episodes/sandbags) was built in three.js by 5 agents.
- **2026-11-27:** after seeing it, the user found it too fast to read, the metaphor hard to follow and the story flat. They said "build it in 2D, not 3D any more".

**Why:**
- The 3D build was slow.
- Its 14 cuts in 20 s and dark night shots made it hard to read.

**How to apply:**
- Build new episodes in 2D (SVG/Remotion) with the WHITE default stick figure on a dark lit stage. Colour carries meaning only; gold is the payoff.
- Pacing rules:
  - every caption or bubble stays on screen for at least 2 s;
  - one new piece of information at a time;
  - few cuts, with one main locked "stage" angle per scene;
  - the cause and its effect visible in the same frame.
- The 3D pipeline in src/episodes/sandbags stays as a reference only.

Related: [[feedback-power-look-only]], [[feedback-stick-to-formula]], [[competitor-new-1126]].

**2026-11-27 addition:** the user also wants MANY varied camera framings that surprise the viewer and fit the setting.
- Use about 10 shots in about 23 s, each held at least 2 s and each with its own eased move.
- Use this framing vocabulary: ECU on the action, then a track-along reveal; stage wide for cause and effect; a dutch close-up for reactions; low foreground framing; a phone-screen POV; a push-in from below; a very wide scale reveal at the drop; a tilt-up into the dawn.
- Keep the stage wide for every cut/effect beat.

**2026-12-05 addition:** for TIME/MONEY (src/episodes/timemoney) the user asked for "bối cảnh 3D, nhân vật 2D". Built as 2.5D in SVG,
not three.js: lit top faces of the slab/steps in perspective to a vanishing point at the camera centre, wood front faces, risers,
a top spotlight cone with dust, a parallax backdrop (0.4x camera), one continuous stage with one pan + one pull-back. Fast to build
(4 agents, ~25 min) and keeps the 2D white figures. Prefer this 2.5D route whenever "3D set" is asked again.
