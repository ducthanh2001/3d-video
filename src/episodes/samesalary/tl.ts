// SAME SALARY. TWO COUPLES.  Shared CONTRACT for the parallel build (world / coins / cast-earn / cast-fix / hud / audio + integrator).
// Script: video-ai/SCRIPT-same-bucket.md -> the LAST section "v2" is the approved version, with the number changes listed below
// (the integrator's final numbers: bucket capacity $6,000; FIX saves $1,000 a month -> $6,000 by MONTH 7; card "$3,000 IN · $6,000 SAVED").
// Look = the "Same debt" film (src/episodes/samedebt): dark stage, TWO stacked lanes each lit by its own coloured spotlight, solid WHITE
// stick figures (no faces), the woman in a RED dress. Money = big GOLD COINS. Red = loss, gold/warm = the good outcome.
// 660 f @30 fps (22 s). Music (FUNK UNIVERSO from song 0:04, added by the user): near-silence 429-480, DROP at 480 (16 s). 659 loops to 0.
//
// THE STORY IN ONE LINE: both couples pour the same SALARY into a glass bucket "OUR MONEY"; coins leak out of holes into takeout,
// apps, coffee; both buckets are empty by DAY 12 ("WHERE DID IT GO?"). EARN MORE (top, red) blames each other and pours bigger sacks
// (overtime, a car, a second job) and is still at $0. FIX THE LEAKS (bottom, warm) each plugs their OWN hole and keeps the same salary;
// the bucket fills month by month and overflows on the drop into their dream house.

// ---------------------------------------------------------------- film
export const FILM = 660;
export const DROP = 480;
export const SILENCE: [number, number] = [429, 480];
/** from this frame everything replays its pre-roll (t - FILM) so 659 -> 0 is seamless (a new SALARY pour starts) */
export const LOOP_AT = 645;
export const loopT = (t: number) => (t >= LOOP_AT ? t - FILM : t);

// ---------------------------------------------------------------- screen layout (1080x1920). Title band y 40-250.
export const LANE_W = 1080, LANE_H = 800;
export const LANES = {
  earn: { y0: 265, color: "#ff3b30", label: "EARN MORE" },
  fix: { y0: 1085, color: "#ffb347", label: "FIX THE LEAKS" },
} as const;
export type LaneId = keyof typeof LANES;

// ---------------------------------------------------------------- the set, LANE-LOCAL coords (x 0..1080 right, y 0..800 DOWN)
// Same set in both lanes. Flat floor at y 700. Back wall above it.
export const FLOOR_Y = 700;
export const groundY = (_x: number) => FLOOR_Y;
/** door on the left of the back wall (EARN uses it for the night shifts) */
export const DOOR = { x0: 22, x1: 148, top: 372 };
/** window above-left (shows day / NIGHT with a moon: nightAt) */
export const WINDOW = { x0: 210, x1: 380, y0: 130, y1: 290 };
/** the dashed dream house on the back wall, top right ("OUR HOUSE"): FIX -> real + lit at the drop; EARN -> fades away at the drop */
export const DREAM = { x0: 700, x1: 1000, y0: 78, y1: 318 };

/** THE BUCKET: transparent glass, tapered, on a low stand. A crate "BILLS" sits under the stand; a tap in the base drains into it. */
export const BUCKET = {
  cx: 600, rimY: 380, baseY: 640, rimHalfW: 160, baseHalfW: 125,
  innerBottomY: 628, brimY: 388, // the coin pile surface moves between these
  standY: FLOOR_Y,               // legs from baseY to the floor
};
/** outer half width of the glass at height y */
export const halfW = (y: number) => BUCKET.baseHalfW + (BUCKET.rimHalfW - BUCKET.baseHalfW) * ((BUCKET.baseY - y) / (BUCKET.baseY - BUCKET.rimY));
export const CAP = 6000; // $ at the brim
/** y of the coin pile surface for an amount of money (a heap may rise a little above the brim: f up to 1.06) */
export const levelY = (m: number) => BUCKET.innerBottomY - (BUCKET.innerBottomY - BUCKET.brimY) * Math.min(1.06, Math.max(0, m / CAP));
/** the counter plate on the glass front (the ONE number people follow) */
export const PLATE = { cx: 600, cy: 505, w: 230, h: 84 };
/** the BILLS crate under the stand + the tap (spout bottom-centre of the base). Necessary spending: rent + food. Never plugged. */
export const BILLS = { x0: 540, x1: 660, y0: 648, tapX: 600, tapY: 652 };

export type HoleId = "takeout" | "apps" | "just5" | "car";
/** hole on the glass wall: side -1 = left wall, +1 = right wall; y = height; r = radius; target = where its coins land (lane-local) */
export const HOLES: Record<HoleId, { side: -1 | 1; y: number; r: number; label: string; target: [number, number] }> = {
  takeout: { side: -1, y: 596, r: 13, label: "TAKEOUT", target: [196, 668] }, // -> the delivery bag on the floor by the door
  apps: { side: 1, y: 545, r: 12, label: "APPS", target: [905, 590] },        // -> the phone lying on a stool (screen up)
  just5: { side: 1, y: 610, r: 11, label: '"JUST $5"', target: [800, 676] },   // -> the takeaway coffee cup on the floor
  car: { side: 1, y: 500, r: 19, label: "NEW CAR −$450/MO", target: [995, 600] }, // EARN only, cracks open at CAR_CRACK: -> the car
};
export const holeX = (h: HoleId) => BUCKET.cx + HOLES[h].side * halfW(HOLES[h].y);
/** target props (world draws them): delivery bag, phone on a stool, coffee cup, car (EARN only, rolls in 252-264, parks behind the stool) */
export const PROPS = {
  bag: { x: 196, w: 70, h: 64 },          // floor, by the door
  stool: { x: 905, top: 600, w: 86 },     // the phone lies on it
  cup: { x: 800, h: 46 },                 // floor
  car: { x0: 880, y1: FLOOR_Y, inAt: 252, parkAt: 264 }, // body extends past the right edge
};
export const CAR_KEY_DROP: [number, number] = [262, 270]; // EARN: a car key falls from above into the bucket ("they bought a car")
export const CAR_CRACK = 270;                              // EARN: the NEW CAR hole cracks open (crack lines 266-272)

// ---------------------------------------------------------------- holes open / plugged (FIX plugs them with a one-word tape patch)
/** frame a hole gets plugged (tape patch stuck by the cast), Infinity = never. EARN never plugs. */
export const PLUG: Record<LaneId, Record<HoleId, number>> = {
  earn: { takeout: Infinity, apps: Infinity, just5: Infinity, car: Infinity },
  fix: { takeout: 152, apps: 178, just5: 230, car: Infinity },
};
export const TAPE_WORD: Partial<Record<HoleId, string>> = { takeout: "COOK", apps: "CANCEL", just5: "SHARE" };
export const holeExists = (lane: LaneId, h: HoleId, t: number) => (h === "car" ? lane === "earn" && loopT(t) >= CAR_CRACK : true);
export const holeOpen = (lane: LaneId, h: HoleId, t: number) => holeExists(lane, h, t) && loopT(t) < PLUG[lane][h];
/** FIX 90-140: hands COVER the holes (man: takeout, woman: apps) before the tape; nothing leaks then anyway (the bucket is empty) */
export const COVER = { takeout: [104, 152] as [number, number], apps: [112, 178] as [number, number] };
/** the coffee cup: FIX picks it up (woman), both sip with two straws, she puts it down and tapes the hole */
export const CUP_PICK = 212, CUP_DOWN = 228;

// ---------------------------------------------------------------- POURS (sacks of coins tipped over the rim)
// During [a, b] a sack is TIPPED with its mouth at POUR_MOUTH (coins stream from there into the bucket). The CAST draws the sacks
// (carried, lifted, tipped, dropped) and guarantees the mouth position while pouring; the COINS layer draws the stream from it.
export const POUR_MOUTH: [number, number] = [548, 330];
export type SackKind = "salary" | "overtime" | "second";
export const SACK_LABEL: Record<SackKind, string> = { salary: "SALARY $3,000", overtime: "+OVERTIME", second: "+SECOND JOB" };
export type Pour = { a: number; b: number; sacks: SackKind[]; month: number };
export const POURS: Record<LaneId, Pour[]> = {
  earn: [
    { a: -6, b: 14, sacks: ["salary"], month: 1 },
    { a: 192, b: 214, sacks: ["salary", "overtime"], month: 2 },
    { a: 248, b: 266, sacks: ["salary", "overtime"], month: 3 },
    { a: 300, b: 324, sacks: ["second"], month: 4 }, // the biggest sack, both drag + tip it: near the brim, they cheer, then it empties
    { a: 645, b: 674, sacks: ["salary"], month: 1 },  // loop pre-roll (= the first pour)
  ],
  fix: [
    { a: -6, b: 14, sacks: ["salary"], month: 1 },
    { a: 192, b: 212, sacks: ["salary"], month: 2 },
    { a: 250, b: 266, sacks: ["salary"], month: 3 },
    { a: 298, b: 314, sacks: ["salary"], month: 4 },
    { a: 343, b: 359, sacks: ["salary"], month: 5 },
    { a: 388, b: 404, sacks: ["salary"], month: 6 },
    { a: 443, b: 461, sacks: ["salary"], month: 7 }, // the last one: the heap reaches the brim, one coin teeters (silence), DROP spills
    { a: 645, b: 674, sacks: ["salary"], month: 1 },
  ],
};
export const pourAt = (lane: LaneId, t: number) => POURS[lane].find((p) => t >= p.a && t <= p.b);

// ---------------------------------------------------------------- MONEY in the bucket ($), keyframed (smoothstep between keys)
type K = [number, number][];
export const lin = (k: K, t: number) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [a, va] = k[i - 1], [b, vb] = k[i]; const u = (t - a) / (b - a); return va + (vb - va) * (u * u * (3 - 2 * u)); }
  return k[k.length - 1][1];
};
const MONEY: Record<LaneId, K> = {
  // hook (both identical): pour, leaks + bills drain it to $0 by DAY 12 (frame 60)
  earn: [[-8, 0], [0, 400], [12, 2900], [20, 2750], [60, 0],
    [192, 0], [214, 3700], [250, 0],                // MONTH 2: salary + overtime -> higher than FIX (the decoy), drains to 0
    [248, 0], [266, 3800], [280, 3350], [298, 0],   // MONTH 3: + the NEW CAR hole (key 262-270) -> 0
    [300, 0], [324, 5000], [336, 4950], [360, 0],   // MONTH 4: + SECOND JOB, near the brim, cheer, then every hole roars: $0 in ~1 s
    [640, 0], [660, 400]],
  fix: [[-8, 0], [0, 400], [12, 2900], [20, 2750], [60, 0],
    [192, 0], [212, 1700], [250, 1000],             // MONTH 2: only the bills tap + the "JUST $5" hole (plugged 230) -> $1,000 saved
    [266, 2300], [292, 2000],                       // MONTH 3 -> $2,000
    [314, 3300], [338, 3000],                       // MONTH 4 -> $3,000
    [359, 4300], [384, 4000],                       // MONTH 5 -> $4,000
    [404, 5300], [428, 5000],                       // MONTH 6 -> $5,000
    [461, 6150], [470, 6000], [480, 6000],          // MONTH 7 -> the brim ($6,000), heaped, one coin teetering on top
    [640, 6000], [645, 0], [660, 400]],             // (loop: replaced by the pre-roll from LOOP_AT)
};
export const moneyAt = (lane: LaneId, t: number) => {
  const tt = loopT(t);
  // the first key list entries are ordered except the overlapping MONTH-3 start of EARN; evaluate with a sorted copy
  return Math.max(0, lin(SORTED[lane], tt));
};
const SORTED: Record<LaneId, K> = { earn: dedupe(MONEY.earn), fix: dedupe(MONEY.fix) };
function dedupe(k: K): K { const s = [...k].sort((a, b) => a[0] - b[0]); const o: K = []; for (const p of s) { if (o.length && o[o.length - 1][0] === p[0]) o[o.length - 1] = p; else o.push(p); } return o; }
/** $ per frame (negative = draining) */
export const dMoney = (lane: LaneId, t: number) => moneyAt(lane, t + 0.5) - moneyAt(lane, t - 0.5);

/** leak intensity of a hole 0..~1.8 (0 = nothing comes out): open, and the coin pile is above the hole (Torricelli: deeper = stronger).
 *  EARN 336-360 "every hole roars" -> boosted. Coins use this for stream density and arc speed. */
export const leakK = (lane: LaneId, h: HoleId, t: number) => {
  if (!holeOpen(lane, h, t)) return 0;
  const m = moneyAt(lane, t), ly = levelY(m), hy = HOLES[h].y;
  if (m < 30 || ly > hy - 6) return 0;
  const tt = loopT(t), roar = lane === "earn" && tt >= 334 && tt <= 362 ? 1.6 : 1;
  return Math.min(1.8, (0.35 + (hy - ly) / 110) * roar);
};
/** the BILLS tap flows (into the crate under the stand) whenever the money is going down: 0..1 */
export const billsK = (lane: LaneId, t: number) => (moneyAt(lane, t) < 30 ? 0 : Math.min(1, Math.max(0, -dMoney(lane, t) / 60)));
/** when the first coin of a hole hits its target, its label pops (world). Hook: takeout 18, apps 30, just5 39; car 278 */
export const LABEL_POP: Record<HoleId, number> = { takeout: 18, apps: 30, just5: 39, car: 278 };

// ---------------------------------------------------------------- time ticker (top-right of each lane, HUD) and night (world window)
/** "DAY n" during the hook (1 -> 12 over 10-60), then "MONTH n" (the month of the latest pour) */
export const tickerAt = (lane: LaneId, t: number): string => {
  const tt = loopT(t);
  if (tt < 10) return "DAY 1";
  if (tt < 70) return `DAY ${Math.min(12, 1 + Math.floor(((tt - 10) / 50) * 11.999))}`;
  let m = 1;
  for (const p of POURS[lane]) if (tt >= p.a && p.a > 100 && p.a < 600) m = p.month;
  return m === 1 ? "DAY 12" : `MONTH ${m}`; // still the first month until the MONTH 2 payday
};
/** EARN works nights: the window goes dark blue with a moon. 0..1 */
export const nightAt = (lane: LaneId, t: number) => {
  const tt = loopT(t);
  if (lane === "fix") return 0;
  const win = (a: number, b: number) => Math.min(1, Math.max(0, (tt - a) / 8)) * Math.min(1, Math.max(0, (b - tt) / 8));
  return Math.max(win(148, 196), win(212, 248), win(296, 336), win(400, 660));
};
/** door open 0..1 (world draws it swinging): EARN night shifts */
export const doorOpenAt = (lane: LaneId, t: number) => {
  const tt = loopT(t);
  if (lane === "fix") return 0;
  const win = (a: number, b: number) => Math.min(1, Math.max(0, (tt - a) / 5)) * Math.min(1, Math.max(0, (b - tt) / 5));
  return Math.max(win(156, 170), win(176, 190), win(218, 242));
};

// ---------------------------------------------------------------- beats (frames) for cast + hud + audio
export const B = {
  whereDidItGo: [60, 88] as const,      // BOTH lanes, BOTH people turn to each other: bubble "WHERE DID IT GO?" (one bubble per lane, shared)
  labels: 84,                            // lane labels EARN MORE / FIX THE LEAKS slide in
  // EARN (top)
  yourTakeout: [90, 126] as const,       // woman points at the TAKEOUT hole (left wall, by the man): "YOUR TAKEOUT!"
  yourApps: [104, 140] as const,         // man points at the APPS hole (right wall): "YOUR APPS!"
  needMore: [142, 176] as const,         // man slams the table/bucket rim: "WE NEED MORE MONEY."
  overtimeOut: [156, 170] as const,      // man goes out the door (night); 176-190 comes back carrying the +OVERTIME sack, bent, tired
  passDoor: [216, 242] as const,         // the two pass each other at the door (one leaves for a shift, one comes back), no touch; both back at the bucket by 248 for MONTH 3
  carIn: [252, 264] as const,            // the car rolls in from the right (world); they glance at it, proud
  cheer: [324, 338] as const,            // arms up, the bucket is nearly full
  roar: [336, 360] as const,             // every hole roars, the bucket empties; they freeze, arms drop
  weWork: [364, 398] as const,           // woman: "WE WORK TWO JOBS!"
  whereIsIt: [380, 414] as const,        // man: "THEN WHERE IS IT?!"
  backs: [404, 470] as const,            // they sit down back to back on either side of the empty bucket
  lastCoin: [432, 478] as const,         // silence: one last coin rolls out of a hole, "keng... keng"
  asleep: [470, 660] as const,           // slumped asleep on either side (drop: the red light dims)
  // FIX (bottom)
  myTakeout: [104, 150] as const,        // man puts his hand over the TAKEOUT hole (left wall): "MY TAKEOUT."
  myApps: [112, 160] as const,           // woman walks around the front to the APPS hole (right wall), hand on it: "MY APPS."
  tapeCook: [140, 152] as const,         // man slaps the COOK patch on TAKEOUT (152)
  menuSigh: [154, 188] as const,         // man looks at a takeout menu, sighs, crumples it, tosses it
  tapeCancel: [166, 178] as const,       // woman taps "cancel" on the phone (from the stool), slaps the CANCEL patch on APPS (178)
  coffee: [212, 228] as const,           // she picks up the coffee cup, both sip it with two straws, smile; puts it down
  tapeShare: [222, 230] as const,        // she slaps SHARE on the "JUST $5" hole (230)
  handsHold: [406, 440] as const,        // they stand holding hands, watching the level
  teeter: [461, 480] as const,           // the heap at the brim, one coin teetering on the top (silence)
  hug: [488, 560] as const,              // the overflow, the house lights up, they hug in front of it
  // both / hud
  houseReal: [482, 512] as const,        // FIX dream house: dashed -> solid + warm lit windows. EARN: its dashed outline fades away
  cards: [486, 640] as const,            // end cards: EARN "$5,000 IN · $0 LEFT" / FIX "$3,000 IN · $6,000 SAVED"
  caption1: [510, 566] as const,         // typed: MORE MONEY CAN'T FILL A BUCKET FULL OF HOLES.
  caption2: [566, 600] as const,         // typed: FIX THEM TOGETHER.   (both lines hold to LOOP_AT)
};
export const TITLE = "SAME SALARY. TWO COUPLES.";
export const CAPTION_1 = "MORE MONEY CAN'T FILL A BUCKET FULL OF HOLES.";
export const CAPTION_2 = "FIX THEM TOGETHER.";
export const CARDS: Record<LaneId, [string, string]> = { earn: ["$5,000 IN", "$0 LEFT"], fix: ["$3,000 IN", "$6,000 SAVED"] };

// ---------------------------------------------------------------- figure home spots (lane-local x of the root), both lanes at frame 0
// Both stand LEFT of the bucket pouring the sack: man x 352 (behind/left), woman x 428 (nearer the bucket), facing right (+x).
export const HOME_X = { man: 352, woman: 428 };

// ---------------------------------------------------------------- colours / fonts / helpers
export const RED = "#ff3b30", GOLD = "#ffcf5a", COIN = "#f2b632", COIN_DK = "#a8741a", WARM = "#ffb347", WHITE = "#f4f1ea";
export const DRESS = "#e0262b", INK = "#0d0d10", GLASS = "#cfe6ff", NIGHT = "#1b2a52";
export const SERIF = 'Georgia, "Times New Roman", serif';
export const SANS = '"Segoe UI", Arial, sans-serif';
export const MONO = '"Courier New", Consolas, monospace'; // the typed caption
export const fmt$ = (m: number) => `$${(Math.round(m / 10) * 10).toLocaleString("en-US")}`;
export const sm = (a: number, b: number, t: number) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
