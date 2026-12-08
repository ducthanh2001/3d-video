// "They couldn't see the risk. So they jumped." Office floor high on a tower, one side open to the sky (EXIT sign at the lip).
// Blindfolded co-workers walk off the edge one by one into a sea of fog. YOU pulls his blindfold off, SEES the drop, tries to
// stop them, nearly goes over himself, throws his 9 TO 5 badge on the carpet, runs at the edge to jump too, and stops dead at
// the lip. The camera dives through the fog: they all landed in a pile of gold, laughing. Tilt up: YOU, tiny, still up there.
// 900 frames = 30 s at 30 fps, 1080x1920. The ONLY time source for the set, the camera, the figures, the words and the audio.
// FUNK UNIVERSO from 0:00: its 808 drop (20.28 s) = frame 608 = the camera bursts through the fog and shows what is below.
export const EDGE_FRAMES = 760;

// ---------------------------------------------------------------- world layout (metres, y up), shared by everything
/** the floor is y = 0; the open edge runs along x = EDGE_X (office x < EDGE_X, the drop x > EDGE_X); the queue walks
 *  along z = QUEUE_Z toward +x. The default camera sits on the +z side, so +x = screen-right. */
export const EDGE_X = 6;
export const QUEUE_Z = 0;
/** YOU's chair (feet point of the seated figure); his desk is in front of him on +x */
export const YOU_DESK: [number, number, number] = [-2.2, 0, 2.8];
/** the ground under the fog where the gold pile is (top of the pile ~1.6 m above it) */
export const GROUND_Y = -14;
export const GOLD_CENTER: [number, number, number] = [10.5, GROUND_Y, 0.4];
/** the fog deck: from FOG_TOP down to FOG_BOTTOM, hides everything below until the dive */
export const FOG_TOP = -1.2, FOG_BOTTOM = -10.5;

export const Q = {
  // ---- 1 · the line (0-104): blindfolded co-workers walk off the edge, a new one every 22 frames
  walkers: 6,
  stepOff: [14, 36, 58, 80, 150, 262] as number[], // the frame each walker's front foot leaves the lip (4 is grabbed, 5 is blocked)
  header: [0, 104] as [number, number], // "THEY CAN'T SEE THE RISK."
  youCan: 44, // "YOU CAN." (his blindfold is off)
  blindOff: [30, 46] as [number, number], // YOU, at his desk, pulls his blindfold down: he SEES. "YOU" label appears
  standUp: [46, 56] as [number, number],
  // ---- 2 · YOU tries to stop them (56-330)
  run: [56, 104] as [number, number], // runs from his desk to walker 4
  grab: [104, 146] as [number, number], // grabs walker 4's arm and pulls; the walker keeps walking, shrugs him off
  stop: [106, 146] as [number, number], // bubble "STOP!"
  block: [152, 196] as [number, number], // arms wide in front of walker 5; walker 5 walks into him and pushes him to the lip
  drop: [160, 196] as [number, number], // bubble "IT'S A DROP."
  teeter: [196, 246] as [number, number], // heels on the crumbling lip, arms windmilling, chips fall into the fog
  sidestep: [236, 250] as [number, number], // he throws himself sideways off the line, lands on one knee
  alone: [266, 330] as [number, number], // on his knees at the lip, looking down into the fog
  // ---- 3 · the badge (330-452)
  lookBack: [330, 360] as [number, number], // stands, looks back at the empty office
  badgeOff: [360, 392] as [number, number], // pulls the 9 TO 5 badge off over his head
  throwBadge: 396, // throws it down at the carpet
  insert: [396, 452] as [number, number], // close-up: the badge lands on the carpet (focus on the badge), his feet walk past
  badgeLand: 408,
  // ---- 4 · straight down (452-482): from the badge on the carpet, past YOU standing at the lip, over the edge, through the fog
  dive: [452, 482] as [number, number],
  burst: 466, // through the fog: the drop of the song (start the music at 4.75 s into the track)
  // ---- 5 · below (482-760): the camera lies on the money looking up; the six jump for joy; the tower above, YOU tiny at the lip
  laugh: [482, 590] as [number, number], // the six sit up in the money, pull off their blindfolds, jump, throw notes
  line1: 494, // "THOSE WHO CAN'T SEE THE RISK"
  line2: 518, // "JUMP. AND WIN."
  tiltUp: [590, 650] as [number, number], // the camera tilts up the tower to YOU at the lip (OVERTHINKING over his head)
  line3: 656, // "THOSE WHO SEE EVERY RISK"
  line4: 680, // "STAY."
  end: 760,
};

/** sound cues (frame, name) for the audio builder */
export const sfxCues = (): [number, string][] => [
  [0, "office"], ...Q.stepOff.map((s) => [s + 2, "whoosh_down"] as [number, string]),
  [Q.blindOff[0] + 4, "cloth"], [Q.standUp[0], "chair"], [Q.run[0], "run"], [Q.stop[0], "shout"], [Q.grab[0] + 2, "grab"],
  [Q.block[0] + 8, "shove"], [Q.teeter[0], "crumble"], [Q.teeter[0] + 2, "gasp"], [Q.sidestep[1], "thud"], [Q.alone[0] + 20, "wind"],
  [Q.badgeOff[0], "cloth"], [Q.throwBadge, "throw"], [Q.badgeLand, "badge_land"],
  [Q.dive[0] + 2, "crumble"], [Q.dive[0], "wind"], [Q.burst, "whoosh_down"], [Q.burst + 12, "coins"],
  [Q.laugh[0], "laugh"], [Q.tiltUp[0], "swell"], [Q.line3, "chime"],
];
