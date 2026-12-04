// "PAIN + PATIENCE = DIAMONDS" — the single continuous scene (810 frames = 27 s, 30 fps). Script: SCRIPT-pain-patience.md.
// Neon figures in a VERTICAL underground cross-section on a charcoal world; music FUNK UNIVERSO from 0:00 (added by the user):
// intro 0-240, bass builds 240-525, near-silence 549-600, DROP 601. Beat grid = 19.01 f (impacts on beats; half beats in the
// time-lapse). One bubble at a time, every bubble 34-36 f (>= 1.1 s); mockers = white box / red word, YOU = thought cloud / gold word.
// Files: tl.ts (depth curve, impacts, day/rain/pain curves, camera), figs.tsx (neon Fig, the 5-phase pickaxe swing solved from
// the hands, silence + cave acting, mockers, pickaxe / shovel / hand drawing), world.tsx (sky, strata, shaft, lamps, floor,
// water, blue glow, crack, THE CAVE, broken floor, light column, neighbouring shafts), scene.tsx (fx, bubbles, HUD, composition).
//
// TIMELINE (frames)
//   0-150    CLOSE on YOU (~40% of the frame) in a 1 m hole; frame 0 = pickaxe ON the rock: flash, sparks, chips, body recoil.
//            One hit per beat: 0, 19, 38, 57, 76, 95, 114, 133 (+152, 171). DEPTH 1 -> 5 M. Two grey mockers crouch at the rim,
//            leaning over, laughing/pointing. Hands glow red after each hit. "DIGGING FOR NOTHING?" 0-36 (mocker 1) /
//            "YOU'RE WASTING YOUR LIFE." 46-82 (mocker 2) / thought "ONE MORE HIT." 96-132.
//   150-240  Camera tilts up to the rim (150-168): mockers 1-3 scoop dirt from the spoil heaps and fling it in (fling 166-181);
//            "LET'S HELP HIM. HA!" 150-186 (mocker 3). Camera follows the dirt down (178-200). YOU looks up (181-186), holds the
//            handle flat over his head as a shield (188-212) while clods rain down; the pile rises to his knees (194-214);
//            he stands (212-219), shakes the dirt off (218-226) and digs on (first hit 238). The pile is dug away by ~300.
//   240-330  TIME-LAPSE (no black cards): half-beat hits from 238; DAY counter appears 236-248, DAY 1 -> 100, DEPTH 5 -> 40 M;
//            daylight / night washes sweep down the shaft every 23 f; lamps appear on the walls as he passes them.
//            DAY 30 (~270): white cloth wraps on both hands. From DAY 30 every 4th slot is skipped for the pain shake (the upper
//            hand lets go, shakes, fingers flex): 301, 339, 377. Thought "MY HANDS... BURN." 262-298 / "STILL DIGGING? LOL"
//            300-336 (mocker 4, off-frame above: tail points up).
//   330-470  DAY 100 -> 300, DEPTH 40 -> 97 M. Red seeps through the wraps and spreads; red drops flick off on each impact; the
//            handle gets red grip stains. Rain 330-458: water runs down the walls, drops fall through the shaft, puddles
//            ripple. The faint BLUE GLOW under him (viewer only) from 326, a step brighter on each hit. DAY 200 (~400): tired,
//            full beats 399, 418, 456, lower/slower swings, knees buckling, sweat flicks; leans on the pickaxe panting 434-447.
//            "95 METERS OF NOTHING." 390-426 (mocker 1, above).
//   470-549  THE REVEAL: camera pulls out (470-502) to the whole cross-section: rim + mockers, the lamp-lit shaft, YOU tiny, a
//            thin rock layer, and the GIGANTIC crystal cave filling the frame width (hundreds of glowing crystals, cut
//            diamonds, refracted rays, twinkles). Two weak hits 475, 494 (+ shakes 481, 500), then he leans on the pickaxe,
//            head down (504-549). Thought "MAYBE THEY'RE RIGHT..." 500-536.
//   549-600  SILENCE: slow push in to the last layer. He lets go (553): the pickaxe topples (553-562). He straightens, turns
//            (559-565), steps to the wall (562-570), grabs it (568-575), one foot on a ledge (571-578). 575: a thin crack opens
//            under his heel, blue light leaks onto it; he freezes and looks down (580-587). Heartbeats 560, 571, 580, 589, 596
//            (crack + vignette pulse). "TOLD YOU." 556-590 (mocker 2, small). 587-593: drops off the wall, turns, lunges, grabs
//            the pickaxe; 593-598 heaves it over his shoulder (big arched wind-up); 598-601 full-power strike.
//   601      DROP: impact on the crack. White-blue flash, the ONLY shake (601-619), the floor slabs break into the cave, the cave
//            blazes, "= DIAMONDS". The light column shoots up the shaft (front at the rim ~610) and the camera rides it up
//            (603-622). Mockers lit from 609, recoil, fall back 620-638. YOU falls into the cave (604), lands on the crystals 635.
//   640-722  Rim hold: mocker 3 sits up 643-656, "WAIT... WHAT?!" 650-686. Camera dives down (662-690) to YOU in the cave:
//            he stoops (672-684), picks up a big cut diamond, raises it high in his red-wrapped hand (686-700), holds it.
//   722-810  Huge pull-back (722-792, then a slow drift): the whole section, dozens of neighbouring abandoned shafts, each
//            stopping one thin layer above its own dim diamond pocket, a pickaxe left at the bottom; only YOU's shaft is lit
//            (the light column). "EVERYONE HAD A DIAMOND." 726 / "MOST QUIT ONE HIT AWAY." 766 (ONE HIT gold). Equation stays.
//
// Sound cues (frames)
//   Pickaxe impacts (stone "CHENG" + crack + small debris): 0, 19, 38, 57, 76, 95, 114, 133, 152, 171 / 238, 247, 257, 266, 276,
//     285, 295, 314, 323, 333, 352, 361, 371, 390 (half beats) / 399, 418, 456, 475, 494 (tired, heavier, slower) / 601 (final).
//   Swing whooshes: on the strike, 3 f before every impact; a cloth-and-grip creak on each wind-up (impact - 9).
//   Rock chunk breaks off + falls/rolls (pull phase): impact + 4 for every hit above (4, 23, 42, 61, ... 460, 479, 498).
//   Pain: hand-shake flick + hiss through teeth: 301, 339, 377, 405, 424, 462, 481, 500. Blood drip ticks with the impacts 333-494.
//   Breathing replaced by shaft wind: low wind bed 240-549, panting gusts 434-447 and 504-549; sweat flicks 399, 418, 456, 475, 494.
//   Mockers: snicker 0-36; laugh 46-82; shovel scrape/scoop 150-166 (x3, staggered 0/5/10 f); dirt fling 166-181; big laugh "HA!"
//     150-190; "LOL" laugh 300-336; scoff 390-426; flat "TOLD YOU." 556.
//   Dirt pour: dirt whoosh/rush 176-212 (first clods on the shield ~192, heavy 196-210), pile settling 200-216, shake-off
//     scatter 218-226.
//   Water: vein drips every 36 f from each wall vein exit (two exits per vein, offset), audible whenever on screen 20-549;
//     rain hiss + wall trickle 330-458 (peak 342-440), puddle plinks 340-450.
//   Day/night time-lapse: soft tick-roll under the DAY counter 240-470; lamp flame flickers (ambient).
//   Bubble pops (soft pop each; thought clouds = airy chime): 0 (already open), 46, 96 (chime), 150, 262 (chime), 300, 390,
//     500 (chime), 556 (small), 650.
//   Crystal shimmer: faint glassy shimmer under the floor 330-470 rising with each hit; reveal swell + twinkles 470-549.
//   Silence: pickaxe let go 553, topples and clatters on the rock 562 (+ small bounce 564); feet on rock 563, 567; hands slap the
//     wall 572-575; boot scrape on the ledge 576; THE CRACK "tink" + thin blue ting 575; heartbeats 560, 571, 580, 589, 596;
//     scramble + grab 589-593; heave / breath-in 593-598.
//   601: DROP. Rock shatter + 808 hit + crystal bell burst; slabs fall 601-640 (crystal crunches 625-640).
//   Light whoosh / riser up the shaft 603-622; burst out of the hole 610; mockers' gasp 610; mockers hit the ground 633, 634, 637,
//     638; YOU lands on the crystals 635 (crunch + tinkle).
//   Camera dive whoosh 662-690; diamond picked up 684 (glassy clink); raise + shimmer swell 686-700; held high: crystal ring 700-722.
//   Pull-back air whoosh 722-792; text pops 726, 766; long crystal ring-out + wind 766-810.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { solvePose } from "../../kit/hero";
import {
  ANCHOR, B, BEATS, DROP, lakeTop, IMPACTS, SHW, SWINGS, YOU_X, camera, dayN, depthShown, floorY, heartbeat, pain, patience, seep, shake, sm, toScreen, viewOf, wraps,
} from "./tl";
import { AX, DIAMOND_AT, Fig, HandFx, MOCK, Pickaxe, SHOVEL_D, Shovel, YouSt, axeTip, hitPoint, jw, mixHex, mockHead, mockState, youHead, youState } from "./figs";
import {
  BlueGlow, BrokenFloor, Cave, Crack, CutDiamond, Earth, Floor, Lamps, LightColumn, Neighbours, Shaft, Sky, Sparkle, Surface, Water, WorldDefs, caveI, floorAt,
} from "./world";

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", Arial, sans-serif';
const RED = "#ff3b30", GOLD = "#ffcf5a", INK = "#0b0b0d", WHITE = "#f6f1ea", ORANGE = "#ff8a2a";

// ---------------------------------------------------------------- bubbles (screen space, one at a time)
type Line = { a: number; b: number; who: number | "you"; s: string; small?: boolean };
export const LINES: Line[] = [
  { a: 0, b: 36, who: 0, s: "DIGGING FOR [NOTHING]?" },
  { a: 46, b: 82, who: 1, s: "YOU'RE [WASTING] YOUR LIFE." },
  { a: 96, b: 132, who: "you", s: "ONE MORE [HIT]." },
  { a: 150, b: 186, who: 2, s: "LET'S [HELP] HIM. HA!" },
  { a: 262, b: 298, who: "you", s: "MY HANDS... [BURN]." },
  { a: 300, b: 336, who: 3, s: "STILL [DIGGING]? LOL" },
  { a: 390, b: 426, who: 0, s: "95 METERS OF [NOTHING]." },
  { a: 500, b: 536, who: "you", s: "MAYBE THEY'RE [RIGHT]..." },
  { a: 556, b: 590, who: 1, s: "[TOLD] YOU.", small: true },
  { a: 650, b: 686, who: 2, s: "WAIT... [WHAT]?!" },
];
const capsW = (str: string, fs: number) => [...str].reduce((w, c) => w + fs * (c === " " ? 0.3 : "I.'!,".includes(c) ? 0.34 : c === "?" ? 0.6 : "WM".includes(c) ? 0.98 : 0.74), 0);
const words = (l: Line, key: string) => l.s.split(/(\[[^\]]+\])/).filter(Boolean).map((q, i) => (q.startsWith("[") ? <tspan key={i} fill={key}>{q.slice(1, -1)}</tspan> : <tspan key={i} fill={INK}>{q}</tspan>));
const opPop = (l: Line, t: number) => ({ op: (l.a === 0 ? 1 : sm(l.a, l.a + 3, t)) * (1 - sm(l.b - 5, l.b, t)), pop: l.a === 0 ? 1 : ease.back(clamp((t - l.a) / 8)) });
/** mockers: white rounded box, black bold caps, one RED word, the tail at the speaker (pointing up when he is above the frame) */
const Bubble: React.FC<{ l: Line; t: number; head: V }> = ({ l, t, head }) => {
  const plain = l.s.replace(/[[\]]/g, ""), fs = l.small ? 34 : 44, w = capsW(plain, fs) + 54, h = l.small ? 62 : 74;
  const { op, pop } = opPop(l, t);
  // room above the head (under the HUD)? bubble above, tail down. Otherwise the bubble hangs below the head, tail up
  // (a speaker above the frame: the box sits at the top of the action area, tail pointing up at him)
  const hx = clamp(head[0], 60, 1020), above = head[1] < 720;
  const x0 = clamp(hx - w * 0.5, 24, 1056 - w);
  const yc = above ? clamp(head[1] + 140, 600, 1800) : clamp(head[1] - 150, 560, 1800);
  const tip: V = above ? [hx, Math.max(head[1] + 44, 486)] : [hx, head[1] - 46];
  const ty = above ? yc - h / 2 + 2 : yc + h / 2 - 2, tx = clamp(tip[0], x0 + 30, x0 + w - 30);
  return (
    <g opacity={op} transform={`translate(${tip[0]} ${tip[1]}) scale(${pop.toFixed(3)}) translate(${-tip[0]} ${-tip[1]})`}>
      <path d={`M${tx - 15} ${ty} L${tip[0]} ${tip[1]} L${tx + 15} ${ty} Z`} fill="#ffffff" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <rect x={x0} y={yc - h / 2} width={w} height={h} rx={22} fill="#ffffff" stroke={INK} strokeWidth={3} />
      <path d={`M${tx - 13} ${ty + (above ? 2 : -2)} L${tip[0]} ${tip[1]} L${tx + 13} ${ty + (above ? 2 : -2)} Z`} fill="#ffffff" />
      <text x={x0 + w / 2} y={yc + fs * 0.36} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={0.5}>{words(l, RED)}</text>
    </g>
  );
};
/** YOU: a cloud-shaped THOUGHT bubble (puffs + small trailing circles), one GOLD word */
const Thought: React.FC<{ l: Line; t: number; head: V; anchor: V; side: number }> = ({ l, t, head, anchor, side }) => {
  const plain = l.s.replace(/[[\]]/g, ""), fs = 44, w = capsW(plain, fs) + 40, h = 74;
  const { op, pop } = opPop(l, t);
  // the cloud stays put (anchored where his head was as it popped); only the trailing circles follow his head
  const cx = clamp(anchor[0] + side * (w * 0.3 + 40), w / 2 + 50, 1030 - w / 2), cy = clamp(anchor[1] - 250, 600, 1760);
  const puffs: [number, number, number][] = [];
  const nx = Math.max(3, Math.round(w / 70));
  for (let i = 0; i <= nx; i++) { const x = cx - w / 2 + (w * i) / nx; puffs.push([x, cy - h / 2, 30 + 8 * hash(i * 3.3)], [x, cy + h / 2, 28 + 8 * hash(i * 5.1)]); }
  puffs.push([cx - w / 2 - 6, cy, 40], [cx + w / 2 + 6, cy, 40]);
  const d0: V = [lerp(cx, head[0], 0.55), lerp(cy + h / 2 + 30, head[1] - 40, 0.45)], d1: V = [lerp(cx, head[0], 0.8), lerp(cy + h / 2 + 30, head[1] - 40, 0.78)];
  return (
    <g opacity={op} transform={`translate(${cx} ${cy}) scale(${pop.toFixed(3)}) translate(${-cx} ${-cy})`}>
      <circle cx={d1[0]} cy={d1[1]} r={9} fill="#fff" stroke={INK} strokeWidth={3} />
      <circle cx={d0[0]} cy={d0[1]} r={16} fill="#fff" stroke={INK} strokeWidth={3} />
      {puffs.map(([x, y, r], i) => <circle key={`o${i}`} cx={x} cy={y} r={r} fill="#fff" stroke={INK} strokeWidth={6} />)}
      <rect x={cx - w / 2 - 6} y={cy - h / 2} width={w + 12} height={h} fill="#fff" />
      {puffs.map(([x, y, r], i) => <circle key={`f${i}`} cx={x} cy={y} r={r - 3} fill="#fff" />)}
      <text x={cx} y={cy + fs * 0.36} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={0.5}>{words(l, "#e0a400")}</text>
    </g>
  );
};

// ---------------------------------------------------------------- HUD
const Equation: React.FC<{ t: number }> = ({ t }) => {
  const pn = pain(t), pa = patience(t);
  const painC = mixHex("#7a2a26", RED, clamp(0.25 + pn)), patC = mixHex("#7d6a3a", GOLD, clamp(0.2 + pa));
  const pw = t >= DROP ? ease.back(clamp((t - DROP) / 12)) : 0;
  const line1 = (
    <>
      <tspan fill={painC}>PAIN</tspan>
      <tspan fill={WHITE} fillOpacity={0.85}> + </tspan>
      <tspan fill={patC}>PATIENCE</tspan>
    </>
  );
  return (
    <g>
      <text x={540} y={214} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={84} letterSpacing={3} filter="url(#dg-b6)" opacity={0.25 + 0.35 * Math.max(pn, pa)}>{line1}</text>
      <text x={540} y={214} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={84} letterSpacing={3} stroke="#000" strokeWidth={6} paintOrder="stroke">{line1}</text>
      {t < DROP ? (
        <text x={540} y={312} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={80} fill={WHITE} opacity={0.9 + 0.1 * Math.sin(t * 0.2)} stroke="#000" strokeWidth={6} paintOrder="stroke">= ?</text>
      ) : (
        <g transform={`translate(540 318) scale(${pw.toFixed(3)})`}>
          <text x={0} y={10} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={104} letterSpacing={4} fill="#8fd0ff" filter="url(#dg-b16)" opacity={0.95}>= DIAMONDS</text>
          <text x={0} y={10} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={104} letterSpacing={4} fill="#f2fbff" stroke="#062044" strokeWidth={5} paintOrder="stroke">= DIAMONDS</text>
        </g>
      )}
    </g>
  );
};
const Counters: React.FC<{ t: number }> = ({ t }) => {
  const op = 1 - sm(712, 726, t);
  if (op <= 0) return null;
  const dA = sm(236, 248, t), dep = depthShown(t), lastHit = IMPACTS.filter((I) => I <= t).pop() ?? -99, hot = Math.exp(-(t - lastHit) / 6);
  return (
    <g opacity={op}>
      <text x={540} y={402} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={40} letterSpacing={3} stroke="#000" strokeWidth={6} paintOrder="stroke">
        {dA > 0.01 && <tspan fill="#c9c4bd" fillOpacity={dA}>DAY </tspan>}
        {dA > 0.01 && <tspan fill={mixHex("#f6f1ea", GOLD, patience(t))} fillOpacity={dA} fontWeight={900}>{dayN(t)}</tspan>}
        {dA > 0.01 && <tspan fill="#6d6862" fillOpacity={dA}>{"   ·   "}</tspan>}
        <tspan fill="#c9c4bd">DEPTH </tspan>
        <tspan fill={t >= DROP ? "#bfe6ff" : WHITE} fontWeight={900} fontSize={40 + 6 * hot * (t < 240 ? 1 : 0.4)}>{dep} M</tspan>
      </text>
    </g>
  );
};
/** the closing lines (under the cross-section) */
const Ending: React.FC<{ t: number }> = ({ t }) => {
  const a1 = sm(726, 732, t), a2 = sm(766, 772, t);
  if (a1 <= 0) return null;
  const p1 = ease.back(clamp((t - 726) / 9)), p2 = ease.back(clamp((t - 766) / 9));
  return (
    <g fontFamily={SANS} fontWeight={900} textAnchor="middle" letterSpacing={2} stroke="#000" strokeWidth={8} paintOrder="stroke">
      <rect x={40} y={1338} width={1000} height={a2 > 0 ? 210 : 100} rx={30} fill="#000" opacity={0.5 * a1} stroke="none" />
      <g transform={`translate(540 1400) scale(${p1.toFixed(3)})`} opacity={a1}>
        <text x={0} y={0} fontSize={58} fill={WHITE}>EVERYONE HAD A <tspan fill="#bfe6ff">DIAMOND.</tspan></text>
      </g>
      {a2 > 0 && (
        <g transform={`translate(540 1510) scale(${p2.toFixed(3)})`} opacity={a2}>
          <text x={0} y={0} fontSize={58} fill={WHITE}>MOST QUIT <tspan fill={GOLD}>ONE HIT</tspan> AWAY.</text>
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- impact fx (world space)
const isFinal = (I: number) => I === DROP;
const ImpactFx: React.FC<{ t: number }> = ({ t }) => {
  const out: React.ReactNode[] = [];
  IMPACTS.forEach((I, k) => {
    const age = t - I;
    if (age < 0 || age > 24 || I < -30) return;
    const hp = hitPoint(I), fin = isFinal(I), fy = floorY(Math.min(I, DROP - 1)), sc = fin ? 2.2 : 1;
    // flash star
    if (age < 2.5) {
      const s = (fin ? 220 : 64) * (1 - age / 3);
      out.push(<g key={`fl${k}`} opacity={1 - age / 2.5}><circle cx={hp[0]} cy={hp[1]} r={s * 0.6} fill={fin ? "#cfeaff" : "#ffe0a0"} opacity={0.6} filter="url(#dg-b6)" /><path d={`M${hp[0] - s} ${hp[1]} L${hp[0]} ${hp[1] - s * 0.12} L${hp[0] + s} ${hp[1]} L${hp[0]} ${hp[1] + s * 0.12} Z M${hp[0]} ${hp[1] - s * 0.8} L${hp[0] + s * 0.1} ${hp[1]} L${hp[0]} ${hp[1] + s * 0.4} L${hp[0] - s * 0.1} ${hp[1]} Z`} fill="#fff" /></g>);
    }
    // sparks
    const ns = fin ? 30 : 11;
    for (let q = 0; q < ns; q++) {
      const life = 6 + 5 * hash(k * 7 + q);
      if (age > life) continue;
      const a = -Math.PI / 2 + (hash(k * 3.1 + q * 1.7) - 0.45) * 2.6, sp = (10 + 12 * hash(k * 5.3 + q)) * sc;
      const pos = (g: number): V => [hp[0] + Math.cos(a) * sp * g, hp[1] + Math.sin(a) * sp * g + 0.5 * 1.2 * g * g];
      const p1 = pos(age), p0 = pos(Math.max(0, age - 0.8)), f = 1 - age / life;
      out.push(<path key={`sp${k}_${q}`} d={`M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} L${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`} stroke={fin ? "#e6f6ff" : "#ffe7a8"} strokeWidth={(fin ? 6 : 4) * f + 1} strokeLinecap="round" opacity={f} />);
    }
    // rock chips
    for (let q = 0; q < (fin ? 18 : 7); q++) {
      const life = 16, a = -Math.PI / 2 + (hash(k * 9.1 + q * 2.3) - 0.5) * 2.4, sp = (4 + 7 * hash(k * 2.7 + q)) * sc, r = (4 + 6 * hash(k + q * 3.3)) * (fin ? 1.6 : 1);
      if (age > life) continue;
      const x = hp[0] + Math.cos(a) * sp * age, y = Math.min(fy - r * 0.5, hp[1] - 4 + Math.sin(a) * sp * age + 0.5 * 1.4 * age * age);
      out.push(<path key={`ch${k}_${q}`} d={`M${x - r} ${y} L${x - r * 0.2} ${y - r * 0.8} L${x + r} ${y - r * 0.3} L${x + r * 0.5} ${y + r * 0.6} Z`} fill="#5d5750" stroke="#141210" strokeWidth={2} opacity={1 - sm(10, 16, age)} transform={`rotate(${(age * 40 * (hash(q) - 0.5)).toFixed(0)} ${x} ${y})`} />);
    }
    // dust puff
    if (!fin) for (let q = 0; q < 3; q++) {
      const r = 14 + 4 * age + 6 * q, x = hp[0] + (q - 1) * 16 + (q - 1) * age * 0.8, y = hp[1] - 6 - age * (0.6 + 0.3 * q);
      out.push(<circle key={`du${k}_${q}`} cx={x} cy={y} r={r} fill="#8a7f72" opacity={0.2 * (1 - age / 24)} />);
    }
    // the chunk that breaks off during the pull
    if (!fin && age >= 4 && age < 22) {
      const a2 = age - 4, r = 13 + 5 * hash(k);
      const x = hp[0] - 6 - 2.6 * a2, y = Math.min(floorAt(t, hp[0] - 6 - 2.6 * a2) - r * 0.6, hp[1] - 8 - 26 * Math.sin(Math.min(1, a2 / 7) * Math.PI) + (a2 > 7 ? 0 : 0));
      out.push(<path key={`ck${k}`} d={`M${x - r} ${y + r * 0.3} L${x - r * 0.5} ${y - r * 0.7} L${x + r * 0.6} ${y - r * 0.6} L${x + r} ${y + r * 0.2} L${x + r * 0.2} ${y + r * 0.7} Z`} fill="#4f4a44" stroke="#121110" strokeWidth={2.5} opacity={1 - sm(16, 18, a2)} transform={`rotate(${(-a2 * 22).toFixed(0)} ${x} ${y})`} />);
    }
  });
  return <g>{out}</g>;
};
/** small red drops flicked off his hands on impact (DAY 100+), fading */
const BloodDrops: React.FC<{ t: number }> = ({ t }) => {
  const s = seep(t);
  if (s < 0.02) return null;
  const out: React.ReactNode[] = [];
  IMPACTS.forEach((I, k) => {
    const age = t - I;
    if (age < 0 || age > 13 || I < 330) return;
    const st = youState(I), j = solvePose(st.pose);
    [j.wN, j.wF].forEach((w0, h) => {
      const w = jw(st, w0);
      for (let q = 0; q < 2; q++) {
        const vx = -(2 + 3 * hash(k * 3 + q + h * 7)), vy = -(4 + 4 * hash(k * 5 + q + h));
        const x = w[0] + vx * age, y = w[1] + vy * age + 0.5 * 1.1 * age * age, r = 3 + 2 * hash(k + q * 2 + h);
        out.push(<ellipse key={`${k}${h}${q}`} cx={x} cy={y} rx={r} ry={r * 1.3} fill="#c81a1a" opacity={Math.min(1, s * 1.5) * (1 - sm(7, 13, age))} />);
      }
    });
  });
  return <g>{out}</g>;
};
/** sweat flicks (DAY 200+): off his head on each impact, and dripping while he leans */
const Sweat: React.FC<{ t: number }> = ({ t }) => {
  if (t < 396 || t > 600) return null;
  const out: React.ReactNode[] = [];
  IMPACTS.forEach((I, k) => {
    const age = t - I;
    if (age < 0 || age > 14 || I < 396 || I >= DROP) return;
    const hd = youHead(I);
    for (let q = 0; q < 3; q++) {
      const vx = 3 + 4 * hash(k * 3 + q), vy = -(3 + 4 * hash(k * 7 + q)), x = hd[0] + vx * age, y = hd[1] + vy * age + 0.5 * 0.9 * age * age;
      out.push(<ellipse key={`${k}${q}`} cx={x} cy={y} rx={4} ry={6} fill="#e6f1ff" opacity={0.85 * (1 - age / 14)} />);
    }
  });
  // dripping off the bowed head while leaning / panting
  for (let q = 0; q < 8; q++) {
    const te = 432 + q * 9 + (q > 2 ? 60 : 0) + (q > 5 ? 20 : 0), age = t - te;
    if (age < 0 || age > 14) continue;
    const hd = youHead(te);
    out.push(<ellipse key={`d${q}`} cx={hd[0] + 8} cy={hd[1] + 24 + 0.5 * 1.0 * age * age} rx={4} ry={7} fill="#e6f1ff" opacity={0.8 * (1 - age / 14)} />);
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- the dirt the mockers shovel in (150-240)
const DIRT_SRC: V[] = [[-205, -150], [205, -150], [-330, -190]];
const dirtH = (t: number) => 118 * sm(194, 214, t) * (1 - sm(238, 300, t));
const DirtRain: React.FC<{ t: number }> = ({ t }) => {
  if (t < 166 || t > 236) return null;
  const fy = floorY(t), out: React.ReactNode[] = [];
  const shieldY = fy - 300, shielding = t > 190 && t < 214;
  for (let i = 0; i < 170; i++) {
    const src = i % 3, tr = 171 + SHOVEL_D[src] + hash(i * 1.3) * 6 + (i > 110 ? 6 : 0), a = t - tr;
    if (a < 0) continue;
    const s0 = DIRT_SRC[src], dir = s0[0] < 0 ? 1 : -1;
    const vx = dir * (2 + 6 * hash(i * 2.9)), vy = -3 + 5 * hash(i * 7.1), x = s0[0] + vx * a + (hash(i * 4.4) - 0.5) * 30, y = s0[1] + vy * a + 1.05 * a * a;
    const end = shielding && Math.abs(x - (YOU_X + 30)) < 150 ? shieldY : fy - dirtH(t) * 0.8;
    if (y > end) {
      const ag = a - Math.sqrt(Math.max(0, (end - s0[1]) / 1.05));
      if (ag < 5 && y < end + 200) out.push(<circle key={`p${i}`} cx={x} cy={end - 4} r={8 + ag * 3} fill="#7a6656" opacity={0.25 * (1 - ag / 5)} />);
      continue;
    }
    const r = 4 + 10 * hash(i * 6.6) ** 2;
    out.push(<ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.8} fill={i % 4 ? "#4c3b2d" : "#5f4b3a"} stroke="#1d150f" strokeWidth={1.5} />);
  }
  // the falling curtain (mass)
  [0, 1, 2].forEach((s) => {
    const tr = 172 + SHOVEL_D[s], a = t - tr;
    if (a < 0 || a > 28) return;
    const s0 = DIRT_SRC[s], dir = s0[0] < 0 ? 1 : -1;
    const head = Math.min(fy, s0[1] + 1.05 * a * a), tail = Math.min(fy, s0[1] + 1.05 * Math.max(0, a - 8) ** 2);
    out.push(<path key={`c${s}`} d={`M${s0[0] + dir * 30} ${tail} Q${s0[0] + dir * 110} ${(head + tail) / 2} ${s0[0] + dir * 150} ${head}`} stroke="#4a392b" strokeWidth={60} strokeLinecap="round" fill="none" opacity={0.5 * (1 - a / 28)} filter="url(#dg-b6)" />);
  });
  // dust hanging in the shaft
  if (t > 188 && t < 236) {
    const d = sm(188, 198, t) * (1 - sm(222, 236, t));
    for (let q = 0; q < 5; q++) out.push(<ellipse key={`h${q}`} cx={-180 + q * 90 + Math.sin(t * 0.05 + q) * 20} cy={fy - 120 - q * 50 - (t - 188) * 1.5} rx={150} ry={90} fill="#6b5c4e" opacity={0.18 * d} filter="url(#dg-b16)" />);
  }
  return <g>{out}</g>;
};
/** the dirt pile up to his knees (drawn over his legs), and the dirt he shakes off */
const DirtPile: React.FC<{ t: number; you: YouSt }> = ({ t, you }) => {
  const h = dirtH(t), out: React.ReactNode[] = [];
  const fy = floorY(t);
  if (h > 1) {
    const xs = Array.from({ length: 25 }, (_, i) => lerp(-SHW + 4, SHW - 4, i / 24));
    const top = xs.map((x, i) => [x, fy - h * (0.72 + 0.28 * Math.cos(((x - YOU_X) / (SHW * 1.6)) * Math.PI)) - 6 * hash(i * 3.1)] as V);
    out.push(<path key="pile" d={"M" + top.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") + `L${SHW} ${fy + 4} L${-SHW} ${fy + 4} Z`} fill="#46372a" stroke="#1d150f" strokeWidth={4} />);
    top.forEach((p, i) => { if (i % 2) out.push(<ellipse key={`cl${i}`} cx={p[0]} cy={p[1] + 10 + 8 * hash(i)} rx={9} ry={6} fill="#5e4a38" />); });
  }
  if (t > 217 && t < 236) {
    const j = solvePose(you.pose);
    [j.sh, j.head, j.hip, j.wN].forEach((p0, q) => {
      for (let i = 0; i < 4; i++) {
        const te = 218 + i * 3 + q, a = t - te;
        if (a < 0 || a > 14) continue;
        const p = jw(you, p0), vx = (hash(q * 7 + i) - 0.5) * 16, vy = -(3 + 4 * hash(q + i * 5));
        out.push(<ellipse key={`so${q}${i}`} cx={p[0] + vx * a} cy={p[1] + vy * a + 0.6 * a * a} rx={6} ry={5} fill="#4c3b2d" opacity={1 - a / 14} />);
      }
    });
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- YOU: smear + pickaxe + neon body + hands
const stainAt = (t: number) => clamp((pain(t) - 0.42) / 0.5);
const You: React.FC<{ t: number; st: YouSt; label: number }> = ({ t, st, label }) => {
  const j = solvePose(st.pose);
  const lastHit = IMPACTS.filter((I) => I <= t && I < 300).pop() ?? -99;
  const glow = t < 330 ? (pain(t) * 0.55 + 0.6 * Math.exp(-(t - lastHit) / 5)) * (1 - wraps(t) * 0.85) : 0;
  const out: React.ReactNode[] = [];
  // motion smear on the strike: ghost handles + a swoosh between the pick tip's last positions
  if (st.ph === "strike" && st.axe) {
    const prev = [0.33, 0.66, 1].map((d) => youState(t - d)).filter((q) => q.axe && (q.ph === "strike" || q.ph === "wind"));
    if (prev.length) {
      const tips = [st.axe, ...prev.map((q) => q.axe!)].map(axeTip);
      const mids = [st.axe, ...prev.map((q) => q.axe!)].map((a) => { const u = [Math.cos((a.ang * Math.PI) / 180), Math.sin((a.ang * Math.PI) / 180)]; return [a.butt[0] + u[0] * AX.len * 0.55, a.butt[1] + u[1] * AX.len * 0.55] as V; });
      const poly = [...tips, ...mids.slice().reverse()];
      out.push(<path key="sw" d={"M" + poly.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") + "Z"} fill="#f4f0e8" opacity={0.28} filter="url(#dg-b4)" />);
      prev.slice(0, 2).forEach((q, i) => out.push(<Pickaxe key={`gh${i}`} a={q.axe!} op={0.22 - i * 0.08} />));
    }
  }
  if (st.axe) out.push(<Pickaxe key="ax" a={st.axe} stain={stainAt(t)} />);
  out.push(<Fig key="you" x={st.x} y={st.y} pose={st.pose} s={st.s} flip={st.flip} sq={st.sq} color={ORANGE} core="#fff1e0" glow={1.1} />);
  const wr = wraps(t), sp = seep(t);
  [[j.wN, j.eN, st.freeN], [j.wF, j.eF, st.freeF]].forEach(([w, e, f], i) => {
    out.push(<HandFx key={`h${i}`} w={jw(st, w as V)} e={jw(st, e as V)} s={st.s} glow={glow as number} wrap={wr} seep={sp * (i ? 0.85 : 1)} flex={st.flex} free={i === 0 && st.ph === "shake" ? (f as number) : 0} seed={i * 3 + 1} />);
  });
  void label;
  return <g>{out}</g>;
};
/** the big diamond: lying on the lake (601-684), then raised high in his red-wrapped hand */
const BigDiamond: React.FC<{ t: number; st: YouSt }> = ({ t, st }) => {
  if (t < DROP) return null;
  let p: V = [DIAMOND_AT[0], 0], a = 12;
  const lyingY = lakeTop(DIAMOND_AT[0]) - 30;
  p = [DIAMOND_AT[0], lyingY];
  if (t >= 683) { const j = solvePose(st.pose), w = jw(st, j.wN); p = [w[0], w[1] - 40]; a = lerp(12, 0, sm(683, 700, t)); }
  const sh = 0.5 + 0.5 * Math.sin(t * 0.3);
  return (
    <g>
      <CutDiamond x={p[0]} y={p[1]} s={110} a={a} I={1.15} glow={0.8 + 0.4 * sh} />
      <Sparkle x={p[0] - 20} y={p[1] - 18} s={80 + 40 * sh} a={0.9} />
    </g>
  );
};

// ---------------------------------------------------------------- the scene
export const DigScene: React.FC<{ t: number; bare?: boolean; youAt?: number }> = ({ t, bare = false, youAt }) => {
  const cam = camera(t), v = viewOf(t), [sx, sy] = shake(t);
  const st = youState(youAt ?? t);
  const mocks = MOCK.map((_, i) => mockState(i, t));
  const open = t >= DROP;
  const flash = t >= DROP ? Math.exp(-(t - DROP) / 5) : 0;
  const hb = heartbeat(t) * (t >= 549 && t < DROP ? 1 : 0);
  const speaker = (l: Line): V => (l.who === "you" ? toScreen(t, youHead(t)) : toScreen(t, mockHead(l.who as number, t)));
  const youScr = toScreen(t, youHead(t));
  const label = clamp(1 - sm(84, 94, t)) + sm(478, 490, t) * (1 - sm(494, 500, t));
  return (
    <g>
      <defs>
        {[4, 6, 16, 30].map((s) => (
          <filter key={s} id={`dg-b${s}`} filterUnits="userSpaceOnUse" x={-20000} y={-20000} width={40000} height={40000}><feGaussianBlur stdDeviation={s} /></filter>
        ))}
        <WorldDefs />
        <linearGradient id="dg-scrim" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#000" stopOpacity={0.8} /><stop offset="55%" stopColor="#000" stopOpacity={0.5} /><stop offset="100%" stopColor="#000" stopOpacity={0} /></linearGradient>
        <radialGradient id="dg-hb" cx="0.5" cy="0.62" r="0.72"><stop offset="55%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.85} /></radialGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#141417" />
      <g transform={`translate(${sx.toFixed(2)} ${sy.toFixed(2)}) translate(${ANCHOR[0]} ${ANCHOR[1]}) scale(${cam.z.toFixed(4)}) translate(${(-cam.c[0]).toFixed(1)} ${(-cam.c[1]).toFixed(1)})`}>
        <Sky t={t} v={v} />
        <Earth t={t} v={v} />
        <Neighbours t={t} v={v} />
        <Cave t={t} v={v} />
        <Shaft t={t} v={v} open={open} />
        <Surface t={t} v={v} />
        <Lamps t={t} v={v} />
        <Floor t={t} v={v} />
        <Water t={t} v={v} />
        <BlueGlow t={t} v={v} />
        <Crack t={t} />
        {mocks.map((m, i) => {
          if (m.x + 300 < v.x0 || m.x - 300 > v.x1 || v.y0 > 100) return null;
          const lit = m.lit * 0.75, col = mixHex("#8b8b91", "#dcefff", lit);
          return (
            <g key={i}>
              {m.shovel && (
                <g transform={`translate(${m.x} ${m.y}) scale(${(m.flip ? -1 : 1) * m.s} ${m.s}) rotate(${m.rot})`}><Shovel n={m.shovel.n} f={m.shovel.f} load={m.shovel.load} /></g>
              )}
              <Fig x={m.x} y={m.y} pose={m.pose} s={m.s} flip={m.flip} rot={m.rot} color={col} core={mixHex("#a9a9ae", "#ffffff", lit)} grey={lit > 0.05 ? 0 : 1} glow={lit * 0.5} />
            </g>
          );
        })}
        <LightColumn t={t} v={v} />
        <BrokenFloor t={t} />
        <DirtRain t={t} />
        <You t={t} st={st} label={label} />
        <DirtPile t={t} you={st} />
        <BigDiamond t={t} st={st} />
        <ImpactFx t={t} />
        <BloodDrops t={t} />
        <Sweat t={t} />
      </g>
      {flash > 0.004 && <rect x={0} y={0} width={1080} height={1920} fill="#eaf6ff" opacity={Math.min(0.5, flash * 0.55)} />}
      {hb > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill="url(#dg-hb)" opacity={0.25 + 0.5 * hb} />}
      {!bare && <rect x={0} y={0} width={1080} height={470} fill="url(#dg-scrim)" />}
      {!bare && label > 0.02 && (
        <text x={youScr[0]} y={youScr[1] - (cam.z > 1 ? 64 * cam.z : 46)} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={cam.z > 1 ? 40 : 34} letterSpacing={3} fill="#ffb36a" stroke="#000" strokeWidth={5} paintOrder="stroke" opacity={label}>YOU</text>
      )}
      {!bare && LINES.map((l, i) => (t >= l.a && t <= l.b ? (l.who === "you" ? <Thought key={i} l={l} t={t} head={speaker(l)} anchor={toScreen(t, youHead(l.a + 4))} side={1} /> : <Bubble key={i} l={l} t={t} head={speaker(l)} />) : null))}
      {!bare && <Equation t={t} />}
      {!bare && <Counters t={t} />}
      {!bare && <Ending t={t} />}
    </g>
  );
};
export { B, BEATS, SWINGS, caveI };
