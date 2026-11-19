---
name: script-expert-skill
description: "video-ai/.claude/skills/script-expert: write + review Shorts scripts (SUCCESs, STEPPS, anti-AI tells) from stop-slop, humanizer, wondelai (MIT); use for every script, title, caption, description"
metadata:
  node_type: memory
  type: reference
  originSessionId: 4003487e-6bb2-4bd6-a79d-aff6156d16a5
  modified: 2026-11-11T16:15:23.144Z
---

Added 2026-11-12 at the user's request ("làm một chuyên gia viết kịch bản và review kịch bản k bị nói giống AI").
Files: SKILL.md (9-step workflow, word limits), references/anti-ai.md (stop-slop + humanizer tells rewritten for on-screen
words, title, description), references/sticky-shareable.md (made-to-stick SUCCESs ≥45/60, contagious STEPPS: ≥2 drivers
strong, Emotion required; twist types), references/review-template.md (score table), licenses/ (3 MIT + NOTICE.md).
Upstream repos were NOT installed as-is; clones only in the session scratchpad.

**How to apply:** run it on every new script and on titles/descriptions before showing the user, together with
[[shorts-craft-skill]] (camera/motion/acting) and the user-level review-kich-ban scorecard.

Also in the project (2026-11-12): video-ai/.claude/skills/review-kich-ban (user-level skill copied in) and
video-ai/.claude/skills/rea-video (video breakdown, Apache-2.0; see its LOCAL-SETUP.md; used for [[competitor-film-craft]]).
