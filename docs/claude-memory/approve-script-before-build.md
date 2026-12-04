---
name: approve-script-before-build
description: User wants to approve the script before any building/rendering starts; never launch build agents on a direction alone
metadata:
  type: feedback
---

On 2026-11-19, for PAIN + PURPOSE = POWER, I launched the build agent as soon as the user picked a direction. The user stopped it: "đừng gen video vội đợi tôi duyệt kịch bản đã" (don't generate yet, wait until I approve the script).

**Why:** the user changes details (wall → shell, music timing) while reading the script. Building early wastes time and tokens and has to be redone.

**How to apply:**
- After a direction is chosen, write the full timeline script with the music-sync map.
- Send it and wait for an explicit approval such as "okie dựng", "gen đi" or "duyệt".
- Only then create build agents or render anything.

Related: [[script-ideas-log]], [[lift-formula]].
