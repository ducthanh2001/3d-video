---
name: feedback-build-speed
description: "User finds the parallel build too slow (motion agent ~50 min); split motion into YOU + archers agents, fewer verification passes"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 4003487e-6bb2-4bd6-a79d-aff6156d16a5
  modified: 2026-11-25T17:50:15.789Z
---

User repeatedly asks "chưa xong à / có cách nào nhanh hơn" during builds (luck v4, 2026-11-26). The motion agent is the bottleneck (~50 min per pass, it owns both the hero and the antagonists, and runs many contact-sheet passes).

**Why:** the user is waiting to publish. Polish passes inside agents cost more time than they buy.

**How to apply:**
- Split motion into 2 agents: YOU (you.ts) and THEM (cast.ts + figs for them), with the shared interface fixed in tl.ts.
- Cap each agent at one or two contact sheets of key frames. Tell them the time budget (~20 min) in the prompt.
- Start the integrator immediately (stub figures).
- Tell the user up front how long a build/revision takes.

Related: [[approve-script-before-build]].
