---
name: log-performance-reports
description: "Standing instruction: whenever the user reports how a video performed, save it to memory and use it to tune the next scripts"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 1fbd3ede-0fa3-48d2-8ff2-c136a85ae1a7
  modified: 2026-11-09T10:20:34.454Z
---

Whenever the user tells me how a published video did (views, subs, stayed-to-watch %, swiped-away %, avg view duration, comments, thumbnail
CTR), write it into [[channel-results]] in the same turn (date reported, title, length, numbers, the user's own read), then add a short
diagnosis: what the hook frame was (literal vs metaphor, bright vs dark), the theme and its competitor median, and what to change next.
If a number needed for the diagnosis is missing, ask for it (stayed-to-watch %, avg view duration).

**Why:** the user wants scripts to improve from real results instead of from guesses; the flops (LET THEM LAUGH, PROVE IT, TRUST) all shared
a hook problem that only showed up by comparing reports.
**How to apply:** before writing or pitching any script, read [[channel-results]] and [[script-ideas-log]] so ideas are not repeated and
the next one fixes the last diagnosed weakness. Also follow the writing/motion rules in CLAUDE.md (cinecode references).
