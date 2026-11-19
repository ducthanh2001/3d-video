---
name: thumbnail-before-after
description: "Shorts thumbnails must show the title's before -> after contrast (top/bottom panels, one big word each), not only the payoff"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 4003487e-6bb2-4bd6-a79d-aff6156d16a5
  modified: 2026-11-14T16:41:09.866Z
---

User feedback on the "Be so good" thumbnail (2026-11-14). The first version showed only the payoff: a spotlight, a crowd filming, and "NOW THEY'RE FILMING.". The user said it did not carry the title's meaning and would not pull viewers in.

**Why:**
- A payoff alone has no contrast, so the viewer cannot see what changed.
- The hero was in an awkward bent pose and had no YOU label.

**How to apply:**
- Split the 1080x1920 frame into two panels: BEFORE on top, AFTER below, with a small down arrow on the seam.
- Give each panel one huge word: DAY 1 -> DAY 300; CAN'T BE DONE. (red) -> DONE. (gold); IN THE DARK -> IN THE LIGHT (gold).
- Draw both panels with the same scene, the same YOU label and a clear upright pose.
- Keep the label clear of scene text such as bubbles and scoreboards.
- Make one thumbnail per part when a film is cut into parts.
- Reference build: video-ai/src/episodes/sogood/thumbs.tsx (SoGoodThumb1..3).

Related: [[competitor-hooks]], [[escalation-arc]].

**Update 2026-11-15 ("Make the days count" v6):** the user found the cell before→after split unappealing.
- They picked the most beautiful scene instead: the tide scene from the drone.
- That single frame already holds both sides: "DAY 365" written in the sand (labelled COUNTED) next to a 365-rock jetty on the gold sun path (labelled BUILT).
- Headline "SAME / 365 DAYS." (365 in gold).

So when one frame already contains the contrast, prefer the film's most striking image with short labels over two panels.
Reference: src/episodes/days2/Thumb.tsx.

**Same day, later:** the user rejected the drone-view thumbnail because the stick figures were tiny dots. Rule: the main stick figures must be big and readable in the thumbnail.
- The final version uses the side view of the same tide scene at sunset: COUNTING beside "DAY 5" written in the sand, YOU standing on his rock line toward the sun's path.
- Headline: "COUNT THEM / OR USE THEM?" (second line in gold).
