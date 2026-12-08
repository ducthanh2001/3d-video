# Visual spec

## Stage
- Black or near-black room, ONE or TWO top light cones (pendant lamps, street lamp, spotlights) with soft falloff.
- 2.5D: a floor plane with a soft reflection (mirror at 15-25 % opacity, blurred) and lit top faces; real props at real scale.
  Use the timemoney kit route (pure SVG 2.5D, src/episodes/timemoney/world.tsx) rather than three.js (memory:
  feedback-3d-white-figures).
- Real objects drawn simply but true in shape (desk, calendar, ladder, hoop, couch, treadmill). No icons.

## Figures
- Heroes: white, soft outer glow, round head, no face (channel rule). Others: mid-grey. Dimmed/finished figures: dark grey.
- Size: in a two-lane shot each figure is about 18-25 % of the frame height; in a row of 6-10, 12-15 %.
- Acting: one clear repeated action per figure; effort shown by the body (bend, shake, sweat drops).

## Labels, lines, counter (typography)
- Monospace caps, letter-spaced (the reference uses a pixel-like mono). Labels small (about 26-32 px at 1080 w), white at 90 %.
- Line 1 / line 2 on top, centred, 34-40 px, line 2 appears under line 1 (line 1 dims to 60 %).
- Counter centred between lanes: small word ("DAY", "AGE", "TEST", "HOLE") + big number (44-56 px). It ticks with a tiny
  scale pop. Red only when it means trouble (1 DAY LEFT, DUE, FAIL); gold for PASS.
- Safe area (memory: feedback-phone-safe-area): every word between y = 270 and 1650. Keep the action in the upper-middle
  (y 350-1300); the bottom 300 px stays empty for the app UI.

## Colour
- B&W dominant. ONE red accent with one meaning per film (the problem, the bond, the hurt, the failure stamp).
- Gold glow only for the win, at the reversal. Natural colour allowed for one familiar object (orange basketballs).

## Camera
- Locked wide for 80 % of the film. Allowed moves: one slow push-in on the winner at the reversal; one tilt that follows
  the climb or the dig; one cut to a close-up for the strain (T6) and back. No shakes.

## Sound
- A trending track decides the cut points (added by the user at upload). Build with SFX only: counter ticks (soft), one
  sound per event, silence just before the reversal, one warm hit on the reversal.

## Remotion notes
- 1080x1920, 30 fps, 360-450 frames. A tl.ts contract with COUNTER keys, LANE events, LINE1/LINE2 times, FADE.
- Deterministic motion only (hash/noise from src/kit/core). Stills check at 0, 15, 30, 60, the reversal frame and the last
  frame before building the full render.

## Look v3 (2026-12-07, after the user compared us with Simply's 6M rocket film; out/cmpstyle/cmp.jpg)
- **Colour:** a night gradient sky (navy -> purple haze), a city skyline with many lit windows, natural prop colours
  (red, hazard yellow-black, warm lamps, orange fire). The hero stays white. Meaning-only colour is retired for sets.
- **Set:** dense and layered: foreground props, mid-ground structures (scaffolds, cranes, docks, cables, signal lights),
  background skyline + moon. No empty stage.
- **Hero object:** at least 40 % of the frame height; crisp vector with highlights and shading; iconic silhouette.
- **Mirror floor:** wet floor or water reflects EVERYTHING (scene group flipped about the floor line, 35-55 % opacity,
  0.5-1 px blur, gradient fade). This is the "3D" feel.
- **Finish:** crisp and high-contrast, sharp edges; haze only as thin bands.
- **Frame:** subject + reflection fill the vertical frame; no empty black third.
- **HUD:** minimal (small labels). Counters are painted on the objects (raft #4, rocket 7), not big screen text.
- **Process:** render ONE look-test still for the user's OK before building a full film.
