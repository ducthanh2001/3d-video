// "YOU CAN DO IT" v5 — the compositor (1170 frames = 39 s, 30 fps, 1080x1920). Script: SCRIPT-you-can-v5.md (scenes 1-2) +
// the user's scene-3 change (THE WALL replaces the letter stairs; the gold "...I CAN." callback; "BECAME HIS POWER.").
// A WHITE stick figure (YOU), grey jogger / mockers, red = negative words, gold = CAN. One bubble at a time. Music FUNK
// UNIVERSO started at song 0:05 (film = song - 5 s): build 0-399, near-silence 399-450, DROP 1 = 450, full 450-1002,
// near-silence 1002-1050, DROP 2 = 1050. Beat grid 19.01 f with a beat on 450. ONE camera shake: 1050-1066 (mild).
// Files: tl.ts (timing, colours), figs.tsx (Fig + the run gait for the jogger), ui.tsx (label, captions, bubbles, thought
// clouds, FlyBubble), s1_word.tsx (scene 1), s3_echo.tsx (scene 2), wall_tl.ts + s3_wall.tsx (scene 3), Film.tsx
// (YouCanFilm + parts [0,585] [585,1170]), Thumb.tsx.
//
// TIMELINE (frames)
//   0-1170  TOP LABEL "YOU CAN'T." (white serif, the 'T a red chunk): hairline crack 182 (I'M POSSIBLE), bigger crack + tilt
//           330 (2nd echo), hangs loose and wobbles 450 ("I CAN!"); on EVERY wall punch (811.2 ... 982.3) it jolts (damped
//           wobble + rattle), a new crack runs in and a chip breaks off its edge and falls under the label (15 chips, bigger
//           toward the end; it tips ~0.7 deg + sags 0.55 px per punch) -> battered, tilted, barely hanging by 988 (still a T);
//           trembles on the heartbeats 1006-1046; knocked off 1050 -> "YOU CAN." (CAN gold).
//   0-225   1 IMPOSSIBLE -> I'M POSSIBLE (s1_word.tsx). A moonlit cliff carved into a giant raised word, "IM" (3x his
//           height) over "POSSIBLE", which stands on an overhang shelf HIGH above a valley (river, road, pine woods, mist).
//           OPENING 0-44 = SIDE PROFILE: the cliff edge-on on the right (the carved letters stick out as slabs, a deep notch
//           between the rows), the rest of the frame empty air over the valley far below (thin bright river + road, dark
//           woods, mist bands lighter with depth, birds gliding under him, grit falling and shrinking away). 0: YOU hangs by
//           one hand from a small stone lip just above the I, legs swinging in the wind; stones past the lens 0-30 (frame
//           edges); bubble "I'M GONNA FALL!" 0-40 (above the lip, up on frame 0). The lip cracks 13-22 (crumbs, trembling
//           fingers, he looks up); 22 it BREAKS: he drops ~half a body 22-31, the broken lip smashes on the I's corner 30 and
//           tumbles into the void; 31 his fingertips CATCH the I's top corner, body against the rock (arm snaps straight,
//           legs flung up, pendulum swing settling 31-80). ORBIT 44-60: the profile whips out left, the front view whips in
//           from the right (horizontal motion blur), YOU stays in frame; it lands face-on on him hanging on the I (letters
//           flat, undistorted; the drop shows only under the POSSIBLE shelf in the wide shots), pull back 60-82: the cliff is
//           the word IMPOSSIBLE; thought "IT'S IMPOSSIBLE..." 50-92 (he looks up); fingers slip 44 / 62 / 80 (one left). Old iron spike loose in a crack between I and M glints 86-98; push in 90-106. He wrenches a
//           loose chunk out of the I's edge 94-100 and drives the spike in: HITS 107.8 / 126.8 / 145.8 (wind-up -> 3.3 f
//           strike -> squash, flash, sparks, chips, dust; the spike sinks + levels out, the crater grows, a comma crack runs
//           down; hit 3 spalls a comma-shaped slab off). Knuckles redden. Drops the rock 150, grabs the spike 153-157,
//           pull-up 157-165, mantle + foot on the spike 165-171, rises 171-180, stands on it (wobble 179-196), glowing.
//           Pull way back 172-205: the spike + comma scar turn gold (182) = the apostrophe; I and M light up gold 183-196;
//           soft gold flash 182. "EVEN IMPOSSIBLE SAYS..." 185, "I'M POSSIBLE." 197 (to 226). Whip pan out 219-225, whip
//           in 225-231.
//   225-540 2 ECHO = THE SAME JUMP, TWICE (night canyon, side view of a CHASM seen a little from above: his ledge left,
//           the far ledge 1000 units = ~2.3 body heights across; a DEEP gorge: the faces step down in top-lit shelves into
//           mist, scree, a tiny river at the floor; canyon walls + far butte behind in parallax). WIDE 225-292 (both ledges
//           + the depth, YOU small with the YOU tag); he looks across, then
//           down 246-256; "i can't..." (lowercase, fs 88) at his mouth 232-269. Echo 1: the bubble flies across the gap
//           269-280, SPLATS on the right wall 280-283 (squash, flash, dust, crack, rings), back as "YOU CAN'T!" 283-292 and
//           hits his head 292: flinch. Camera eases in 262-314. He tries anyway: back steps 296-314, run 314-330 (steps
//           ~314 N, ~322 F, 330 N). Echo 2 bounces off him 300 -> left wall high behind him, splat 318-321 -> back bigger,
//           hits him 330 as he reaches the lip: SKID 330-336 (heel braced, toes over the lip, dust), teeter 336-345 (arms
//           windmilling, rear foot up, looking down), pebbles fall the long way down 331-~400 (shrinking into the haze); pulls
//           back 345-348. Skid framed medium with the drop below his toes 314-352. Echo 3 343 -> far butte, splat 356-359 -> back biggest 359-370; he backs away 348-368 (hands to ears
//           366), crouches 370-404 (trembling), fades 396-401; camera close 352-374. "WHAT YOU TELL YOURSELF..." 275,
//           "...COMES BACK LOUDER." 355 (to 399). Silence: head up 404-412, thought "WAIT... THAT'S MY VOICE." 400-445,
//           hand to chest 416-422, stands 430-438, steps back into a run-up stance 437-447, breath 440-449; camera pulls
//           WIDE 440-462 (the whole gap in frame). DROP 1 450: "I CAN!" (gold, fs 128) at his mouth 450-462 (shout pose), out across the gap
//           462-472, splat on the right wall 472-475 (gold flash), back as gold "YOU CAN!" 475-486, meeting him at takeoff.
//           Dip 462-470, SPRINT 470-486 (~8 m/s; steps ~477 F, ~484 N), TAKEOFF 486 off the lip (pebbles + dust); SLOW-MO
//           LEAP 486-510 (real speed for ~5 f at both ends, ~0.58x in the middle; legs cycling, arms reaching; the gold
//           "YOU CAN!" rides above him; camera WIDE, tracking sideways: the whole arc over the void); LANDS 510 right at the
//           far lip (rear heel on the edge, dust burst, pebbles off the lip 511-516): tips back, arms circling 510-515,
//           throws his weight forward into a crouch 515-519; the gold bubble bursts into sparks 507-514; rises tall
//           519-531 (step forward 520-527); camera eases in 510-540.
//           "SO CHANGE THE WORDS." 512-538. Gold cracks race out of the walls 515-530, rocks break off 519-540; boulders
//           past the lens 522-540, dust swallows the frame 531-540 and clears onto the wall by 547. No shake.
//   540-1170 3 THE WALL (storm). 540-600 wide: tall stone wall, YOU slumped at its foot (knees up, head down, breathing),
//           4 mockers jeering on top. Insults (bubble, then the words fly down a curved eased path as red glowing text
//           and strike his chest): "LOSER!" 602-627 / flies 624-637; "GIVE UP!" 645-670 / 667-680; "NOBODY BELIEVES IN
//           YOU!" 688-714 / 711-723 (flying words fs ~100, the long one on two lines). CAMERA per insult: up on the
//           shouting mocker (z 1.6; 596-606 cap, 651-661 stocky, 694-703 hood), FOLLOWS THE WORD DOWN during the flight
//           (fly..hit, the word slides from the bubble to his chest on screen), lands on a MEDIUM-CLOSE of YOU (z 3.4, he
//           is ~1/3-1/2 of the frame) at the hit, held through the burn + sparks (the next bubble pops at the top of frame,
//           tail up to the off-screen mocker); after 723 it stays close (creep to z 3.7 by 768) for the red bubble and
//           "...I CAN.", then pulls back wide 768-790 for the get-up + release. No shake. On each hit (637 680 723) YOU JOLTS (torso snaps back, head whips a frame later, arms
//           and front foot jerk, damped settle by ~+10 f; harder each time; brief red sting, sweat flung), the word cracks
//           (hit..+2.5), splits into strips that burn red -> orange -> white-gold and fade (+2..+10) and break into
//           white-gold sparks that swirl into his chest (+2.5..+12). The gold ember in his chest steps up 1 -> 2 -> 3 (one
//           orbiting mote per stored charge; his glow + a faint gold aura step up too); he stays seated, head down, no
//           more slumping. One red bubble "YOU CAN'T DO IT." rises out of his head 726-752 (the last
//           doubt). He lifts his head 744-753; gold thought "...I CAN." 752-780; the ember swells 760-778, the 3 motes pull
//           into the core 779-788; get-up 775-790 (hands down 780, one knee 784, up 790); RELEASE 788: white flash, three
//           gold shock rings (788, 790.5, 793) + rays out of his chest: he stands glowing white-gold. Guard 796. Wide
//           784-828 for "HA! USELESS!" 790-828.
//           PUNCHES on beats 811.2 830.2 849.2 868.2 887.2, half beats 896.7 906.3 915.8 925.3 934.8 944.3 953.8 963.3 972.8
//           982.3: load (fist + shoulder back, hips back, weight on the rear leg) -> 2.5-frame strike with a smear -> fist
//           squashed on the stone + flash + sparks + chips + dust -> recoil -> settle; feet never move. Cracks: hairlines
//           (punches 1-2), spiderwebs with rings (3-5), bigger webs + seams racing up to the mockers' feet (6-10, the top
//           is reached ~935), heavy webs + spalls (11-15); every web grows out over ~7 frames, older ones darken, chips
//           crumble off the edges, faint gold glow in the network. Knuckles redden from 811 (clear by ~870), red drops
//           from punch 4, red smudges on the stone from punch 5. DAY 1 -> 365 bottom left 796-988 with day/night washes.
//           Close framing 842-922; wide 934-968 for "UH... THE WALL?!" 930-968 (mockers recoil). Freeze 988-1002: the
//           rhythm halts, he pants. SILENCE 1002-1050: slow zoom in (mid -> close), slowed rain, heartbeat vignette 1006
//           1017 1028 1038 1046, cracks pulse; "YOU CAN'T!" 1004-1045 (stocky); rear foot steps back 1004-1012; fist pulled
//           all the way back 1012-1046; strike 1046.5. DROP 2 1050: THE PUNCH: flash, the label's 'T flies, the wall
//           SHATTERS (about 400 chunks, a breaking wave from the fist, ballistic arcs + spin, they fly away into depth and
//           land on the far ground; slow-mo 1053-1066), dust, mockers fall flailing 1050-1100. Dawn through the gap:
//           sun rises 1056-1160, rain stops 1056-1096, clouds part, golden light; zoom out 1052-1082, hold, push in through
//           the gap to YOU glowing 1104-1170; rear foot steps in 1066-1076. "EVERY INSULT... BECAME HIS POWER." 1080,
//           "YOU CAN DO IT." (big, CAN gold) 1130 to the end.
//
// Sound cues (frames)
//   Label: crack tick 182; bigger crack + chip tinkle 330; loose rattle 450; on every wall punch (811.2 ... 982.3) a tiny
//     high crack-tick + chip tinkle (small glassy/ceramic chip, slightly louder on the late ones), soft rattle as it wobbles;
//     faint creak with each heartbeat 1006-1046; the 'T snapping off + whoosh 1050.
//   Scene 1: mountain wind bed 0-219 (high, thin, gusting; a gust swell with the leg swings ~0-20, 33-45); distant bird
//     cries 0-40 (far below). Grit trickle 0-12 (falling away, tiny); stones whoosh past the lens 0-30; fingernail scrape
//     0-10. LIP CRACKING: stone creaks + crumbs 13, 15.5, 18, 20 (rising), crack 18; SNAP 22 (stone break) + gasp; drop
//     whoosh 22-31; the chunk SMASHES on the I's corner 30 (stone crack + chip spray), then its long fall (whoosh fading
//     away 31-90, no landing); hand SLAP + grunt on the catch 31 (fingertips skid 31-34), body swing creak 31-60; foot
//     scrabbles 36-60 (every 5 f); ORBIT whoosh 44-60 (a big swish, peak ~52) into the pull-back air swell 60-82 (wind
//     opens up, distant); thought pop 50; finger slips 44, 62, 80 (scrape + grit). Metal glint ting 88. Push-in whoosh 90-106.
//     Stone grind + crumbs 94-100 (wrenching the chunk out), rock grip 100. HAMMER: wind-up grunt from 101 / 115 / 134;
//     iron-on-stone CLANG 107.8, 126.8, 145.8 (each heavier + lower) + spark crackle and chips skittering 0-15 f after;
//     spike sinking grind 108-111, 127-130, 146-149; 146 also a slab cracking off + its fall (whoosh away 146-175). Rock
//     dropped 150 (fall whoosh, no landing). Hand slaps the spike 157; pull-up strain + grunt 157-165; scuff + boot on iron
//     171; exhale rise 171-180; balance wobble creak 179-190. Gold reveal: warm swell 178-182, chime + soft bloom 182 (with
//     the label crack tick), shimmer 183-196. Pull-back air 172-205. Caption pops 185, 197. Whip whoosh 219-231 (peak 225).
//   Scene 2: canyon wind bed 225-515 (deep, hollow; a low draft rising out of the chasm, more
//     open/airy on the wide shots 225-292, 462-510). Whisper "i can't..." 232 (soft,
//     close). Echo 1: whoosh out across the gap (pan right) 269-280, stone SMACK + dust hiss 280, reverb tail, "YOU CAN'T!"
//     return whoosh 283-292 (pan back), head thump + flinch gasp 292. Back steps (scuffs) 303, 307, 311, 314. Echo 2: whoosh
//     out (pan left, up) 300-318, smack 318, louder return 321-330. Run: footfalls 314 (push), 322, 330; SKID 330-336 (grit
//     scrape) + gasp 330; teeter 336-345 (arm whooshes ~every 5 f, cloth flaps), pebbles tick off the lip 331-342 and
//     fall away (tiny far clicks 360-395, the gorge is deep); pull-back scuff 346. Echo 3: whoosh into the distance (pitch falling) 343-356,
//     far boom 356, biggest return 359-370 (full reverb), backing-away steps 354, 358, 363, 368, crouch 370 (cloth thump);
//     tail decays 396-401. Caption pops 275, 355. Near-silence 399-450: thought pop 400, head lift 404, hand on chest 416
//     (soft thump), stand 430-438 (cloth), step back 443, 447, deep breath in 440-449. DROP 1 450: shout "I CAN!" (gold pop +
//     bright chime). Gold echo: whoosh out 462-472, bright gold knock + chime 472, rising "YOU CAN!" return 475-486. Dip
//     462-470 (inhale), sprint footfalls 470 (push), 477, 484, TAKEOFF 486 (hard push + grunt + pebbles off the lip);
//     slow-mo flight 486-510: a long low whoosh pitched down, wind rush, the music's drop carrying it, heartbeat-slow
//     breath; LANDING THUD 510 (+ dust burst, grit), heel scrape on the edge + gasp 511,
//     pebbles ticking off the far lip 511-516 (far clicks 530+), arm whooshes 511, 514, weight-forward scuff 516, gold sparkle pop 507-514, rise + step 520-527 (cloth, scuff). Caption
//     pop 512. Gold cracks splitting 515-530 (ticks), rocks breaking off 519-540 (thuds), boulder rumble + whooshes past
//     the lens 522-540, dust roar 531-546.
//   Scene 3: storm bed (heavy rain + wind) 536-1002; thunder 548 (close crack), 597, 662, 724 (close crack), 845, 902, 957
//     (rolling). Mockers jeer + laugh 545-600. Insults: bubble pops 602, 645, 688; words lift off (whoosh) 624, 667, 711; red
//     hum while flying; HIT 637, 680, 723: body-impact thump + sharp gasp/grunt (the jolt, harder each time), then the word
//     cracking (glass-crack tick +0..2) and burning (fizzle/sizzle +2..+9), then the sparks sinking in: rising absorb chime
//     +5..+12 (pitch up a step each insult: e.g. C5, E5, G5) + a warm hum that stays and grows a layer per charge until
//     788. Red swell 726-738 (the bubble rises), fades 747-752. Breath in 744-753. Gold thought pop 752 (soft chime). Charge
//     swell (rising shimmer, the hum climbing) 760-788. Get-up: hands slap the wet ground 780, knee plants 784, up 790;
//     RELEASE 788: big glow-burst whoomph + three stacked chimes 788, 790.5, 793 (the three charges). Guard snap 796.
//     "HA! USELESS!" 790 + laughter 790-815. PUNCHES (hit frames) 811.2 830.2 849.2 868.2 887.2 896.7 906.3 915.8 925.3
//     934.8 944.3 953.8 963.3 972.8 982.3: a short whoosh 2.5 f before each, stone thud + crack on the hit, crackle running
//     0-7 f after (from the 3rd punch, longer and louder each time), chips trickling 10-40 f after, a grunt on each; bigger
//     chunks falling 944-990; wet knuckle slap from 868. DAY tick-roll 796-988 (accelerating), hard tick on 365 at 988.
//     "UH... THE WALL?!" 930 + a crack hiss racing up to their feet 925-940 + scared murmurs 930-968. Freeze 988-1002: the
//     beat stops, panting. Silence 1002-1050: rain slowed + muffled, heartbeat double thumps 1006, 1017, 1028, 1038, 1046 (+4 f
//     each) with a crack-pulse hum, "YOU CAN'T!" pop 1004, foot scrape 1004-1012, fist pull-back creak + charge riser
//     1012-1046, strike whoosh 1046.5-1050. DROP 2 1050: THE PUNCH (huge stone crack + 808 boom), the wall shattering
//     1050-1090 (pitched down in the slow-mo 1053-1066), chunks landing far off 1066-1110, dust roar 1050-1110, mockers'
//     yelps falling 1050-1085. Rain fades 1056-1096. Dawn swell 1050-1140 (warm). Step 1076. Caption pops 1080, 1130 (CAN
//     sparkle).
import React from "react";
import { V, clamp, ease, hash } from "../../kit/core";
import { Cascade, Scene1, youHead1, youSay1 } from "./s1_word";
import { EchoBubbles, Scene3 as SceneEcho, youHead3 } from "./s3_echo";
import { RedRise, Scene3W, WordFlights, mockHead3, youHead3w } from "./s3_wall";
import { T3 } from "./wall_tl";
import { Bubble, Cap, Line, SubCaption, Thought, TopLabel, YouTag } from "./ui";
import { sm } from "./tl";

// ---------------------------------------------------------------- words
const CAPS: Cap[] = [
  { l1: "EVEN {r:IMPOSSIBLE} SAYS...", a1: 185, l2: "{g:I'M POSSIBLE}.", a2: 197, end: 226 },
  { l1: "WHAT YOU TELL YOURSELF...", a1: 275, l2: "...COMES BACK {r:LOUDER}.", a2: 355, end: 399 },
  { l1: "", a1: 512, l2: "SO CHANGE THE WORDS.", a2: 512, end: 538 },
  { l1: "EVERY INSULT... BECAME HIS {g:POWER}.", a1: T3.cap1, l2: "YOU {g:CAN} DO IT.", a2: T3.cap2, end: 1185, fs2: 124 },
];
type Say = Line & { who: string; kind?: "thought"; fs?: number; gold?: boolean };
const SAYS: Say[] = [
  // scene 1
  { a: 0, b: 40, s: "I'M GONNA {r:FALL}!", who: "you1", big: true },
  { a: 50, b: 92, s: "IT'S {r:IMPOSSIBLE}...", who: "you1", kind: "thought" },
  // scene 2 (the echo bubbles are drawn by EchoBubbles)
  { a: 400, b: 445, s: "WAIT... THAT'S {g:MY} VOICE.", who: "you2", kind: "thought" },
  // scene 3
  ...T3.lines.map((l) => ({ a: l.a, b: l.fly + 3, s: l.s, who: `m${l.who}`, fs: 66 })),
  { a: T3.think[0], b: T3.think[1], s: "...I {g:CAN}.", who: "you3", kind: "thought" as const, gold: true },
  { a: T3.useless[0], b: T3.useless[1], s: "HA! {r:USELESS}!", who: "m1", fs: 66 },
  { a: T3.wallQ[0], b: T3.wallQ[1], s: "UH... THE {r:WALL}?!", who: "m0", fs: 66 },
  { a: T3.cant[0], b: T3.cant[1], s: "YOU {r:CAN'T}!", who: "m2", big: true },
];
const headOf = (who: string, t: number): V => {
  if (who === "you1") return t < 44 ? youSay1(t) : youHead1(t);
  if (who === "you2") return youHead3(t);
  if (who === "you3") return youHead3w(t);
  return mockHead3(Number(who.slice(1)), t);
};

// ---------------------------------------------------------------- transitions
/** out of the canyon: the gold echo brings the walls down; boulders tumble past the lens, dust swallows the frame and clears
 *  onto the storm at the wall (on the beat at 545) */
const ROCK0 = 522;
const Boulders: React.FC<{ t: number }> = ({ t }) => {
  if (t < ROCK0 || t > 548) return null;
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 11; i++) {
    const t0 = ROCK0 + i * 1.6, age = t - t0;
    if (age < 0 || t >= 540) continue;
    const r = 150 + 170 * hash(i * 3.3), x = 80 + ((i * 397) % 960) + (hash(i) - 0.5) * 100, y = -r - 40 + 60 * age + 0.5 * 3.4 * age * age;
    if (y - r > 1920) continue;
    const pts = Array.from({ length: 9 }, (_, k) => { const a = (k / 9) * Math.PI * 2, rr = r * (0.75 + 0.35 * hash(i * 9 + k)); return `${(Math.cos(a) * rr).toFixed(0)} ${(Math.sin(a) * rr * 0.85).toFixed(0)}`; });
    out.push(
      <g key={i} transform={`translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${(age * 4 * (hash(i * 2) - 0.5)).toFixed(1)})`}>
        <path d={"M" + pts.join("L") + "Z"} fill="#1c2027" stroke="#06070a" strokeWidth={6} />
        <path d={"M" + pts.slice(5, 9).join("L")} stroke="#aab6c8" strokeWidth={6} fill="none" opacity={0.45} />
      </g>,
    );
  }
  const d = sm(531, 537, t) * (1 - sm(540, 547, t));
  out.push(<rect key="dust" x={0} y={0} width={1080} height={1920} fill="#5c5f66" opacity={0.9 * d} />);
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- the frame
export const YouCanScene: React.FC<{ t: number }> = ({ t }) => {
  const cap = CAPS.find((c) => t >= Math.min(c.a1, c.a2) && t <= c.end);
  // whip in to the canyon (225-231): it slides in from the left, blurred
  const wi = 1 - ease.out(clamp((t - 225) / 6)), whipX = -1000 * wi;
  const tag = (): React.ReactNode => {
    if (t < 46) { const h = youHead1(t); return <YouTag at={[h[0] - 120, h[1] + 14]} a={1 - sm(38, 46, t)} />; }
    if (t >= 232 && t < 268) { const h = youHead3(t); return <YouTag at={[h[0] - 120, h[1] + 14]} a={sm(232, 238, t) * (1 - sm(260, 268, t))} />; }
    if (t >= 548 && t < 600) { const h = youHead3w(t); return <YouTag at={[h[0] - 10, h[1] + 120]} a={sm(548, 554, t) * (1 - sm(592, 600, t))} fs={36} />; }
    return null;
  };
  return (
    <g>
      <defs>
        {[4, 6, 16, 30].map((s) => (
          <filter key={s} id={`yc-b${s}`} filterUnits="userSpaceOnUse" x={-20000} y={-20000} width={40000} height={40000}><feGaussianBlur stdDeviation={s} /></filter>
        ))}
        <filter id="yc-whip2" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation={`${(30 * wi).toFixed(1)} 0`} /></filter>
        <linearGradient id="yc-scrim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0.55} /><stop offset="0.6" stopColor="#000" stopOpacity={0.3} /><stop offset="1" stopColor="#000" stopOpacity={0} /></linearGradient>
      </defs>
      {t < 225 && <Scene1 t={t} />}
      {t >= 536 && <Scene3W t={t} />}
      {t >= 225 && t < 541 && (
        <g opacity={1 - sm(536, 541, t)} transform={`translate(${whipX.toFixed(1)} 0)`} filter={wi > 0.05 ? "url(#yc-whip2)" : undefined}>
          <SceneEcho t={t} />
        </g>
      )}
      <Boulders t={t} />
      <Cascade t={t} />
      <rect x={0} y={0} width={1080} height={460} fill="url(#yc-scrim)" />
      <TopLabel t={t} />
      {cap && <SubCaption c={cap} t={t} />}
      {tag()}
      <EchoBubbles t={t} />
      <WordFlights t={t} />
      <RedRise t={t} />
      {SAYS.map((l, i) => {
        if (t < l.a || t > l.b) return null;
        const h = headOf(l.who, t);
        if (l.kind === "thought") return <Thought key={i} l={l} t={t} head={h} at={[h[0] - 60, Math.max(400, h[1] - 320)]} gold={l.gold} />;
        return <Bubble key={i} l={l} t={t} head={h} minY={480} fs={l.fs} />;
      })}
    </g>
  );
};
