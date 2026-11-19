---
name: craft-gap-vs-competitor
description: "Why my frames looked like diagrams next to Simply Animated (user 2026-11-12) and the rendering rules that fix it; reference test = composition SmallNowIceTest"
metadata:
  type: feedback
---

User 2026-11-12: my images look very different from the competitor's; theirs use clever images and camera angles, flow continuously
("liên mạch"), and look more detailed and real. Side-by-side (`out/_ref/rea/cmp/competitor.jpg` vs `ours.jpg`) showed my frames were
infographic panels: flat fills, hard black outlines, cut-away sections, full-lane blue water / white snow (breaks the B&W rule), rectangles
with hard edges, static orthographic side views, heavy monospace counters, and only stills (no camera language at all).

**Rules (apply to every new scene):**
- One soft top light: every object gets a light-top → dark-bottom gradient and a pale top edge; glow only on the active thing; no black outlines on big shapes.
- Scenes are pools of light fading into black (vignette + grain); never end a surface with a hard rectangle edge; no panel boxes.
- Monochrome: water, snow, sky as greys; colour only as meaning (red crack, gold payoff).
- Texture on hero objects (striations, cracks, speckle), not flat polygons.
- Think in camera moves, not panels: one continuous move per vignette (dive, pull-back, follow), motion blur from `Cam`, a shake kick on impact; hide the secret from the opening framing (e.g. water opaque from above) so the move reveals it.
- Approval = a storyboard of 8 frames from a real motion test plus a short half-res clip, not single stills.

**How to apply:** reference implementation `src/episodes/smallnow/IceTest.tsx` (composition `SmallNowIceTest`, clip `out/smallnow/ice-test.mp4`);
kit pieces: `Shell`, `Cam` keys/kicks/blur, `Motes`, `Particles`, `Glow`, gradients. Related [[competitor-visual-grammar]], [[realistic-objects]], [[style-bw-one-accent]].

**Update 2026-11-12 (later):** user: "animation not logical/real, images ordinary; you have the competitor to compare, be at least as good".
User chose PURE CODE (no asset packs) with richer objects. Fixes now in code:
- `src/episodes/smallnow/anim.ts`: pose-to-pose acting (`poseAt` keys + holds + back/out easing), `reach()` world-space contact (hands/feet on
  exact points: cup, bucket, rungs, tile surface, hammer), `strike()` hammer timing (wind-up → slam → recoil). On slopes keep the body
  vertical and put the feet on the surface via `reach`, never rotate the whole figure.
- Calibration scene `RoofHQ.tsx` (composition `SmallNowRoofHQ`): real roof section (overlapping tiles, deck, rafters, joists, insulation),
  furnished room (window + curtains + lightning, picture, armchair, lamp as practical light), drip that swells/falls/splashes, flood with
  torrent/splash crown/waves/floating items. Side-by-side vs the competitor: `out/smallnow/compare-roof-vs-competitor.mp4`.
- Process rule: build ONE scene to this bar, show it side by side with a competitor clip, get the OK, only then do the rest.

**Correction 2026-11-12 (evening):** the detailed RoofHQ was TOO busy ("too many things, confusing"); user wants objects SIMPLE like the
competitor and actions crisper. Rule now: one simple grey object per lane, no set dressing, the object + figure fill most of the width
(zoom each lane ~1.75x), action labels, ONE action repeated on every beat with a counter, 3-4 frame snaps between key poses + holds.
Reference: `src/episodes/smallnow/Minimal.tsx` (composition `SmallNowBoat`, clip `out/smallnow/scene1-boat.mp4`, side-by-side
`out/smallnow/compare-boat-vs-competitor.mp4`). Make leaks/problems visible above the object's outline (fountain up through the floor),
never hidden under a surface.
(2026-11-12: at the user's request all older renders were deleted: out/tired, the old out/smallnow stills/clips (ice test, roof, v2 frames,
the 5 first scene clips, roof side-by-side), out/cmp2, out/_ref/rea/cmp. Only the boat scene renders remain; the old compositions/code are
still in src and can be re-rendered.)
Boat v2 (2026-11-12): user said hole unclear, feet hung into the water, framing too tight. Fix = HIGH 3/4 camera looking down into the
object (hole/problem on the visible floor, water rising inside, feet on the floor behind the near hull wall drawn AFTER the figure), wider
framing with horizon (lane zoom ~1.1, not 1.75), sink far enough that the gag reads (boat under, A still bailing).

## 2026-11-12 · lesson from Simply's "Get out of your comfort zone" (QRLs6P0ara4, 5.3M), ref in out/_ref/QRLs6P0ara4/
- Alternate OBJECT-as-hero vignettes (carrot vs beet in a soil cut-away, ball in a circle, arrows) with CHARACTER vignettes (doors, butterflies). Change the layout every vignette.
- Characters only do plain actions (walk, fall, stand, kneel). The story is the object's physics (wind, growth, arrow). Complex acting (bailing, rowing) reads as fake.
- Draw objects simple but true to their real shape (twin-bell clock with ticks/hammer/legs, leaf with a midrib, can with a rose spout), with a soft gradient. Colour only where it means something.
- The camera follows the subject: CLOSE on the object that matters (only a hand or can enters the frame), a pull-back or hard cut to WIDE for the reveal, and the camera grows with a growing object so it always fills the frame.
- Real-world scale in world units (1.75 m person vs 2 m bed vs 12 cm clock). A wrong scale put a giant head inside the close-up.
- Built in src/episodes/smallnow/Close.tsx (CloseAlarm, ClosePlant), out/close/*.mp4.
- User 2026-11-12: NOT every scene should zoom from close to wide. Choose a different camera per scene (static medium + snap push-in / close then pull-back / tracking / same static wide in both lanes / grow-follow). Put the most dramatic beat ON the music drop: FUNK UNIVERSO drop at 20.28 s = scene 3 local f128 in a 5×240 f cut (Small today: B steps out above the storm clouds there, A turns back).
