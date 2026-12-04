# Competitor study 2026-11-26: twists, camera angles, 3D

Private study only. Frames are in `out/_ref/n1126/` and are never uploaded:
- `keyframes/` holds 40 frames at the twist moments, named `<id>_<sec>s_<label>.jpg`;
- `boards/` holds one strip per video;
- `sheets/` holds 2 fps contact sheets.

## 1. Simply has moved to real 3D (Blender-style renders)

The recent Simply videos (rSerD33eDTQ, zHuSGiFIEMI, t7S9awaBbEw, apVrbw5ZV9c) are 3D scenes:

- **Figures:** the same minimal white stick figure, now built as round 3D tubes. The head is a sphere and the limbs have soft shading, with ambient-occlusion contact shadows on the floor. There is still no face.
- **Sets:**
  - real 3D terrain: a snow mountain with displacement, an island of sand, a stormy slope;
  - simple 3D props: a skyscraper with lit windows, a brick house, a theatre with red curtains, a block maze, a log wall over water, a desk room with a calendar and sticky notes.
- **Light:**
  - one strong motivated light per set: a moon top light, a stage spotlight, a ceiling lamp cone, an orange sunrise, the gold light of a door;
  - volumetric haze or smoke (avalanche, lightning) and soft shadows;
  - grey/blue base with one warm colour event at each payoff.
- **Text:** stays flat 2D: a small white sans-serif label above each figure, and a counter in a corner.
- **Mindframe (nxmHTL7_Z-0)** is still flat 2D: a black stage, orange-outlined pits, neon red/white figures, red keywords on grey boulders.

**Why 3D matters:** it is not about realism. 3D gives real camera angles: perspective, crane-ups and fly-back pull-backs that 2D can't fake.

## 2. Camera angle playbook (the twist is almost always a camera move)

| Video, time | Before the twist (angle) | Twist camera move | What it reveals |
|---|---|---|---|
| Closer (rSer), 0–5 s → 5.5–9 s | Low, close behind the struggling hero on a snow slope; the moon sky fills the frame | Flies back and up into an aerial shot of the whole mountain | His glowing trail almost reaches the summit: "THINK ABOUT HOW FAR YOU HAVE COME" |
| Closer (rSer), 21–27 s → 27.5–30 s | Front-on, stage-level: he climbs grey stairs dropping plates ("WHAT PEOPLE DON'T SEE") | Spotlight on, then a crane up and back to a high 3/4 angle | It is a theatre. The audience sees only the stage; the broken plates sit on the backstage stairs |
| Closer (rSer), 39–43 s → 44 s | Two flat rows: EXPECTATION is a short walk to a trophy | REALITY pulls back | The trophy sits on top of a giant 3D block maze |
| Quiet work (zHuS), 0–3.5 s | Flat side view: SHOWING OFF laughs on a skyscraper, CONFIDENCE sits on a small house | No camera move; the prop is fake | The skyscraper is a cardboard facade. It tips over and he lands at CONFIDENCE's door |
| Quiet work (zHuS), 8–14 s | Close on a figure tumbling down a glowing graph crash | Zoom out | The dip is a small valley in a rising line: "IT'S NOT A BAD LIFE" |
| Quiet work (zHuS), 26–34 s | Three static rows (93% / 6% / 1%) trying keys, "KEYS 1 → 37" | Light event | The 1% door opens in gold |
| Obstacle (t7S9), 0–5 s | Two rows, side view, log wall over dark water | Action, no camera | SHORTCUTS jumps into the water; STRATEGY lays the wall down as a bridge |
| Obstacle (t7S9), 11–22 s | Diagonal 3/4 slope, three climbers, storm | Weather eliminates them one by one (lightning, avalanche smoke) | The light turns to an orange sunrise on the summit |
| Obstacle (t7S9), 23–32 s | Two rows, frontal desk rooms under ceiling lamps | Time-lapse (calendar 9 → 10) | Sticky notes bury EXCUSES; ACTION's room fills with daylight |
| Delusional (apVr), 0–6 s | Frontal bedroom, wide | Cut to the mirror | The reflection is a muscled "YOUR POTENTIAL" |
| Delusional (apVr), 38–47 s | Low frontal shot of a strength-test tower with a sign reading "AGAIN" | Tilt up to the sign | The puck knocks the "A" off: "GAIN" in gold |
| Who gets out (nxmH), whole film | Three tall pits side by side, static frontal | Punch-ins at 6.5 s and 20.5 s, pans across the pits, flashes | ANGER is a decoy: it races up red, then stalls. FOCUS rises on the thrown boulders and is lifted out in gold |

**Rules that come out of the table:**
1. **Start tight and low on the body in trouble** (behind the back, or stage-level). The viewer sees only the struggle.
2. **The twist is a change of angle, not just a zoom:** low → aerial, stage-level → high 3/4 crane, close → wide. A new angle means new information.
3. **One motivated light event per twist:** a spotlight switches on, a door glows gold, sunrise.
4. **Rows or split frames** carry comparisons. They stay static so the difference reads; the twist then happens inside one row.
5. **The tail after the last twist is 1–2.5 s.**

## 3. What this means for us

- Keep our identity: the orange neon YOU, a dark hazy stage, the serif title. The user said on 2026-11-23 that a realistic semi-3D look did not fit.
- The camera language is what to steal. We can stage our neon figures in a real 3D scene, with three.js inside Remotion (the `cartoon-3d-short` skill already runs three.js inside Remotion). That gives true crane, fly-back and 3/4 angles. **Test it on ONE scene first.**
- Per film, plan two different angle twists (for example a low back-follow → aerial fly-back, and frontal → high 3/4 crane), each paired with a light event.
