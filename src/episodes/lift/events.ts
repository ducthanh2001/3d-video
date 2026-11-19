// "Pressure can crush you. Or lift you." (SCRIPT-pressure-lift.md v4). ONE continuous scene, 780 frames = 26 s at 30 fps.
// v5: YOU dumps YOU'LL FAIL for good; then he holds every rock they throw as one growing tower on his hands (each rock bigger than the last), buckles, drops to a knee,
// gets up again; the PRESSURE rock pins him to his knees; he rises and flings the whole tower onto YOU'LL FAIL, where the rocks stack
// DIAGONALLY up to the wall (each resting on the shoulder of the one below); he climbs them and leaps onto the rim on the music drop (808 drop of FUNK UNIVERSO at 20.28 s = frame 608).
// This file is the ONLY time source: picture (scene.tsx) and the audio builder read the same numbers.
export const LIFT_FRAMES = 780;
export const BEAT = 19.01; // 94.685 BPM

export const Q = {
  // beat 1: crushed, then the long effortful lift (visible strain)
  firstRel: 10, // frame 0: the big one holds YOU'LL FAIL overhead; he throws it at frame 10
  hit: 30,
  kneel0: 72, stand0: 92, buckle: 108, lock: 124,
  heave: 126, heaveRel: 132, rockLand: 144, // he dumps YOU'LL FAIL beside him for good
  pant: 138, turn: 162,
  taunt0: [-8, 26] as [number, number], // already on screen at frame 0 // the thrower: "CATCH THIS, LOSER."
  haha: [28, 54] as [number, number],
  stayDown: [56, 94] as [number, number],
  // beat 2: empty-handed, he asks for more
  shout: [196, 244] as [number, number], // "THROW IT ALL DOWN."
  gladly: [240, 272] as [number, number], // "GLADLY."
  ready: 262, // arms up, ready to catch
  // beat 3: the tower
  giantWalk: 446, giantPick: 458, giantRel: 484,
  slow0: 494, slow1: 512, // slow motion: the PRESSURE rock comes down onto the tower
  pinned: 512, rise0: 526, burst: 540, // pinned to his knees, rises, flings it all at the wall
  stacked: 562, hops: [554, 561, 568, 575, 582, 589, 596], top: 603, // base rock, then the six diagonal steps
  drop: 608, // leaps from the top rock onto the rim, the sun comes up
  land: 636,
  // beat 4: words on the rim
  how: [642, 670] as [number, number],
  ours: [666, 706] as [number, number],
  thanks: [702, 746] as [number, number],
  title2: 736,
  step1: 744, step2: 758,
  end: 780,
};

/** rocks thrown onto the tower he holds: each bigger; `knee` = this one drops him to one knee before he gets up */
export type Catch = { land: number; who: 0 | 1 | 2; r: number; label: string; knee?: boolean; seed: number };
export const CATCHES: Catch[] = [
  { land: 300, who: 0, r: 70, label: "TOO LATE", seed: 31 },
  { land: 326, who: 1, r: 78, label: "NOT ENOUGH", seed: 32 },
  { land: 352, who: 2, r: 86, label: "GIVE UP", knee: true, seed: 33 },
  { land: 398, who: 0, r: 94, label: "NO TALENT", seed: 34 },
  { land: 424, who: 1, r: 102, label: "NO CHANCE", knee: true, seed: 35 },
];
export const FLIGHT = 18;
export const R0 = 80, GR = 110; // YOU'LL FAIL, PRESSURE

/** sound cues for the audio builder (frame, name) */
export const sfxCues = (): [number, string][] => [
  [0, "laugh"], [Q.firstRel, "throw_whoosh"], [Q.hit, "thud_big"], [46, "strain"], [Q.buckle, "crunch"], [Q.lock, "ground_crack"], [Q.rockLand, "thud"],
  [Q.shout[0], "shout_bubble"], [Q.gladly[0], "bubble"],
  ...CATCHES.map((c) => [c.land, c.knee ? "rock_on_tower_knee" : "rock_on_tower"] as [number, string]),
  [Q.giantPick, "strain_big"], [Q.giantRel, "whoosh_heavy"], [Q.slow0, "slowmo_in"], [Q.slow1, "thud_huge"],
  [Q.rise0, "rise_roar_free"], [Q.burst, "burst"], ...[1, 2, 3, 4, 5, 6].map((i) => [548 + i * 2, "rock_stack"] as [number, string]),
  ...Q.hops.map((h) => [h + 7, "step_on_rock"] as [number, string]),
  [Q.drop, "whoosh_up"], [Q.land, "land"], [Q.how[0], "bubble"], [Q.ours[0], "bubble"], [Q.thanks[0], "bubble"],
  [Q.step1, "step_back"], [Q.step2, "step_back"],
];
