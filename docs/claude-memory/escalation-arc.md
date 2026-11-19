---
name: escalation-arc
description: "User wants vignette films ordered as a rising emotional climb with a conflict hook at second 0, varied pacing and a different transition every cut"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 4003487e-6bb2-4bd6-a79d-aff6156d16a5
  modified: 2026-11-14T13:45:24.039Z
---

User feedback on "Be so good" v1 (2026-11-14): visuals were fine but flat. Every vignette had the same length, the same flip time, a static
wide camera and the same dip transition, and the strongest scene sat in the middle, so viewers could predict it and drift off.

**Why:** retention needs a hook in second 1 (a visible conflict, e.g. a man in the way saying "Can't be done."), emotion that steps up
level by level, and images that keep changing in ways the viewer cannot guess.

**How to apply:**
- Order vignettes as a climb: conflict/comedy hook → surprise → rivalry → struggle → big release (on the music drop) → quiet beat → title-quote climax.
- Time-remap each scene: fast before the flip, slow motion on it, with varied lengths. Flips and cuts land on beats.
- On every flip, punch the camera in and shake it, harder in each scene. On the climax, punch in close, then pull back to reveal the crowd.
- Use a different transition at every cut (whip, white flash, vertical drop, iris lamp→bulb, hard cut, push through a window).
- Reference build: video-ai/src/episodes/sogood/Film3.tsx + rise3.ts (SoGoodV3, 25 s). It replaced Film2 / SoGoodRise.
- Same day the user still did not understand several scenes. The fix that was approved:
  - Use 5 vignettes, not 7, and drop off-theme ones (the mosquito, the river).
  - Keep the title quote on vignette 1, as the hook.
  - Run one rule through the whole film: a white figure labelled YOU works while grey people ignore or doubt him; on the flip they have to look.
  - Build each metaphor from literal images. "Dark → light" became an empty night court → the arena floodlights, the same shot, swish. The earlier garage door opening onto sunrise was read as just "morning".
  - Phones that film must be big, lit and flashing (user request).

Related: [[competitor-breakout-formula]], [[competitor-hooks]], [[viewer-comprehension]].
