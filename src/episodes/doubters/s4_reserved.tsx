// Scene 4 (reserved seats, the last scene) of "Your doubters are your future audience.": "Let them laugh. / Save them a seat." 210 f.
// An empty theatre before the show, seen from behind the front row: a closed velvet curtain, a narrow apron with three steps up,
// the house door (EXIT) in the right wall. The four reserved seats are A4-A7; each card shows RESERVED + the head of ONE doubter
// wearing their accessory, drawn exactly like the figure (left -> right: BEANIE, STOCKY's scarf, PONY's ponytail, CAP's cap).
// YOU is a singer-guitarist: a guitar case is slung on his back from frame 0.
// t 0-62    YOU (white, guitar case on his back) walks the cross aisle left -> right and bows to drape a gold card over each seat
//           back (taps 8, 26, 44, 62). The 4 DOUBTERS stand in the doorway laughing doubled over; one red HA HA! at a time, the
//           laugher points (CAP, PONY, STOCKY, BEANIE). DOUBTERS label under them.
// t 62-80   YOU eases to a stop and climbs the steps onto the apron.
// t 80      FLIP "Save them a seat.": camera pushes in on the four cards; soft gold beams fall on them (80, 82, 84, 86). YOU turns,
//           steps back (84-90) and sweeps an open hand over the row (85-98). The door swings wide (82-92), the laughing stops.
// t 98-136  YOU walks the apron left to the curtain's centre (100-124); the gap parts a little (122-140) and he slips behind the
//           left half with his case (124-136).
// t 85-159  The four walk in heads down, hands in pockets, in a file (nearest seat first, farther = slower). Each stops at the card
//           with their own accessory, bows and touches it (glint + small gold ring), then turns and sits facing the stage:
//           CAP 116/119/129, PONY 126/129/139, STOCKY 136/139/149, BEANIE 146/149/159 (arrive / touch / sit).
// t 150-204 Camera pulls back to the payoff. House lights dim (156-168), the curtain parts (162-176): YOU centre stage at a mic
//           stand with an acoustic guitar in a gold spotlight, the LIVE sign lights gold; one mild shake + gold rings + sparks at 168.
//           He strums on the beat (15 f, body bobbing, head nodding) with gold music notes floating up and out over the seats, and a
//           big arm-up finishing strum (192-201). The four look up (164-170), clap (172+), DOUBTERS -> AUDIENCE (170-182, gold),
//           and stand for an ovation (182-198).
// t 204-210 whip pan right (blur + streaks) into the loop cut to scene 1.
// Camera: drift right 0-80 (inertia) | push-in on the cards 80-92 (ease) | slow drift 92-150 | pull back + tilt up 150-172 |
//         slow push 172-204 | whip right 204-210 (ease-in). Only one camera shake: mild, at 168.
// Sound cues (local frames): YOU footsteps 0-62 (~every 12 f) + steps up 71, 74, 77 · card taps 8, 26, 44, 62 · HA HA laughs 9, 27,
//   45, 63 (laughter bed 0-80) · flip whoosh/push + soft gold light swell 80 (cards lighting 80-86) · door swing 82-92 · doubters'
//   shuffling footsteps 85-146 · YOU footsteps on the apron boards 100-124 · curtain rustle (gap) 124 · card touches (chime)
//   119, 129, 139, 149 · sits (seat creak/thump) 129, 139, 149, 159 · house lights down 156 · curtain swish 162-176 · LIVE sign
//   buzz-on + gold burst 168 · guitar down-strums 172, 187, 202 (up-strums 180, 195) + big finishing strum 201 · applause from
//   172, swelling at the ovation 182 · whip 204.
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { BONE, HIP_H, Hero, Joints, Pose, STRIDE, mixPose, solvePose, walk } from "../../kit/hero";
import { Glow, Particles, drawSpark } from "../../kit/fx";
import { inertia } from "../../kit/motion";
import { Bubble, DOUBTER_S, Doubter, DoubterKind, GOLD, GroupLabel, INK, Rings, YOU_LOOK, YouTag, cam, rnd, shake } from "./common";

const H = HIP_H, AR = BONE.uArm + BONE.fArm, D2R = Math.PI / 180;
const BLACK = '"Segoe UI Black", "Segoe UI", Arial, sans-serif';
// ---------------------------------------------------------------- world (px at camera zoom 1; screen y 1290 = camera centre)
const CY = 1290;
const AY = 1550; // the cross aisle between the stage and the front row (people standing there are seen from the hips up)
const TOPY = 1470; // top of the front-row seat backs (we look at the row from behind)
const BACK_B = 1680; // bottom of the seat backs
const SY = 1630; // root of someone sitting in a front-row seat
const SX = [400, 525, 650, 775]; // the four reserved seats, left -> right
const SEAT_KIND: DoubterKind[] = [3, 2, 1, 0]; // BEANIE, STOCKY, PONY, CAP (CAP's seat is nearest the door)
const OTHER = [150, 275, 900, 1025]; // unreserved seats of the same row
const CUR_L = 30, CUR_R = 830, CUR_MID = 430; // curtain span and its centre split
const CUR_Y = 1388; // curtain line = where YOU stands when it opens
const EDGE_Y = 1410, BASE_Y = 1500; // stage front edge, stage base on the house floor
const PIL = [830, 872]; // the right proscenium pillar
const DOOR = { x0: 885, x1: 1045, top: 1192 }; // house door in the right side wall (bottom = AY)
const DS = 0.9; // doubters' scale (x DOUBTER_S)
const YS = 0.92; // YOU's scale on the house floor
const YS_STAGE = 0.8; // YOU on the stage (upstage, further away)
const STAGE_YOU = 1300; // his feet when the curtain opens
// ---------------------------------------------------------------- timing (local frames)
const TAP = [8, 26, 44, 62]; // YOU drapes card 0..3 (left -> right)
const FLIP = 80; // quote line 2
const WALK0 = 85; // the four start walking in
const DOOR_OPEN = [82, 92];
const CURTAIN = [162, 176];
const DIM = [156, 168];
const OVATION = 182;
const WHIP = 204;

// ---------------------------------------------------------------- helpers
const hx = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const h2 = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, "0");
const mc = (a: string, b: string, u: number) => { const A = hx(a), B = hx(b), k = clamp(u); return `#${h2(lerp(A[0], B[0], k))}${h2(lerp(A[1], B[1], k))}${h2(lerp(A[2], B[2], k))}`; };
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / (b - a)));
const bumpIO = (t: number, at: number, up: number, hold: number, down: number) =>
  t < at ? ease.inOut(clamp((t - (at - up)) / up)) : t <= at + hold ? 1 : 1 - ease.inOut(clamp((t - at - hold) / down));
/** hand target (shoulder-relative, local) that puts the near hand on the world point w, for a hero at root (rx, ry), scale s */
const reachTo = (base: Pose, rx: number, ry: number, s: number, flip: boolean, w: V): V => {
  const sh = solvePose(base).sh, k = flip ? -1 : 1;
  return [(k * (w[0] - rx)) / s - sh[0], (w[1] - ry) / s - sh[1]];
};
const worldOf = (pose: Pose, rx: number, ry: number, s: number, flip: boolean) => {
  const j = solvePose(pose), k = flip ? -1 : 1, w = (p: V): V => [rx + k * p[0] * s, ry + p[1] * s];
  return { head: w(j.head), wN: w(j.wN), wF: w(j.wF), sh: w(j.sh) };
};

// ---------------------------------------------------------------- camera
type C = { z: number; fx: number; fy: number };
const lerpC = (a: C, b: C, u: number): C => ({ z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), u)), fx: lerp(a.fx, b.fx, u), fy: lerp(a.fy, b.fy, u) });
const C0: C = { z: 1.05, fx: 640, fy: 1360 }, C1: C = { z: 1.1, fx: 660, fy: 1370 };
const CP: C = { z: 1.55, fx: 650, fy: 1440 }, CP2: C = { z: 1.6, fx: 610, fy: 1448 };
const CW: C = { z: 1.36, fx: 565, fy: 1385 }, CW2: C = { z: 1.42, fx: 570, fy: 1390 };
const camAt = (t: number): C => {
  if (t < FLIP) return lerpC(C0, C1, inertia(t / FLIP));
  if (t < 92) return lerpC(C1, CP, ease.inOut((t - FLIP) / 12));
  if (t < 150) return lerpC(CP, CP2, sm(92, 150, t));
  if (t < 172) return lerpC(CP2, CW, ease.inOut((t - 150) / 22));
  const c = lerpC(CW, CW2, sm(172, 204, t));
  if (t >= WHIP) return { ...c, fx: c.fx + 520 * ease.in((t - WHIP) / 6) };
  return c;
};
const toScreen = (c: C, p: V, sh: V): V => [540 + (p[0] - c.fx) * c.z + sh[0], CY + (p[1] - c.fy) * c.z + sh[1]];

// ---------------------------------------------------------------- the card: RESERVED + the doubter's own head-and-accessory
const HEAD_C = "#8c8c92", ACC = "#5a5a62", ACC_D = "#3c3c43", SCARF = "#6c6c74";
/** a doubter's head + accessory exactly as on the figure (facing left), head centre (x, y), head radius r */
const IconHead: React.FC<{ k: DoubterKind; x: number; y: number; r: number }> = ({ k, x, y, r }) => {
  const R = BONE.head * (k === 2 ? 1.32 : 1.18), s = r / R, n: V = [0, 28.5]; // neck below the head centre (figure units)
  return (
    <g transform={`translate(${x} ${y}) scale(${-s} ${s})`}>
      {/* shoulders, so the scarf has something to wrap */}
      <path d={`M-58 ${R + 46} Q-54 ${R + 4} 0 ${R + 2} Q54 ${R + 4} 58 ${R + 46} Z`} fill={HEAD_C} stroke={INK} strokeWidth={4} />
      <circle cx={0} cy={0} r={R} fill={HEAD_C} stroke={INK} strokeWidth={4} />
      {k === 0 && <g>
        <path d={`M${-R - 2} -4 Q${-R} ${-R - 14} 0 ${-R - 14} Q${R} ${-R - 14} ${R + 2} -4 Z`} fill={ACC} stroke={INK} strokeWidth={4} />
        <path d={`M${R - 4} -6 L${R + 30} -2 L${R + 26} 4 L${R - 4} 2 Z`} fill={ACC_D} stroke={INK} strokeWidth={4} />
      </g>}
      {k === 1 && <g>
        <path d={`M${-R + 4} -10 Q${-R - 30} 6 ${-R - 18} 46 Q${-R - 6} 20 ${-R + 10} 2 Z`} fill={ACC} stroke={INK} strokeWidth={4} />
        <circle cx={-R + 2} cy={-6} r={6} fill={ACC_D} stroke={INK} strokeWidth={3} />
      </g>}
      {k === 2 && <g>
        <path d={`M${n[0] - 30} ${n[1] - 6} Q${n[0]} ${n[1] + 16} ${n[0] + 30} ${n[1] - 6} L${n[0] + 28} ${n[1] + 14} Q${n[0]} ${n[1] + 34} ${n[0] - 28} ${n[1] + 14} Z`} fill={SCARF} stroke={INK} strokeWidth={4} />
        <path d={`M${n[0] + 14} ${n[1] + 12} l10 40 l14 -4 l-8 -38 Z`} fill={SCARF} stroke={INK} strokeWidth={4} />
      </g>}
      {k === 3 && <g>
        <path d={`M${-R - 1} -2 Q${-R + 2} ${-R - 12} 0 ${-R - 12} Q${R - 2} ${-R - 12} ${R + 1} -2 Z`} fill={ACC} stroke={INK} strokeWidth={4} />
        <rect x={-R - 2} y={-8} width={2 * R + 4} height={9} rx={4} fill={ACC_D} stroke={INK} strokeWidth={3} />
        <circle cx={0} cy={-R - 16} r={8} fill={ACC} stroke={INK} strokeWidth={3} />
      </g>}
    </g>
  );
};
const CWD = 112, CHT = 140;
/** a gold RESERVED card draped over a seat top: (x, y) = centre of the fold */
const Card: React.FC<{ k: DoubterKind; x: number; y: number; rot?: number; light?: number; glint?: number; pulse?: number; id: string }> = ({ k, x, y, rot = 0, light = 0, glint = -1, pulse = 1, id }) => {
  const x0 = x - CWD / 2, ink = "#24180a";
  return (
    <g transform={`rotate(${rot} ${x} ${y})`}>
      <rect x={x0 + 4} y={y + 6} width={CWD} height={CHT} rx={6} fill="#000" opacity={0.4} />
      <rect x={x0} y={y} width={CWD} height={CHT} rx={6} fill={mc("#d49a30", "#ffd877", light)} stroke={INK} strokeWidth={2.5} />
      <rect x={x0} y={y + CHT * 0.6} width={CWD} height={CHT * 0.4} rx={6} fill="#8a5a10" opacity={0.2 * (1 - light)} />
      <rect x={x0 + 6} y={y + 8} width={CWD - 12} height={CHT - 14} rx={4} fill="none" stroke="#6b4508" strokeWidth={1.6} opacity={0.75} />
      <text x={x} y={y + 27} textAnchor="middle" fontFamily={BLACK} fontWeight={900} fontSize={15.5} letterSpacing={1.4} fill={ink}>RESERVED</text>
      <line x1={x0 + 16} y1={y + 35} x2={x0 + CWD - 16} y2={y + 35} stroke={ink} strokeWidth={2} />
      <IconHead k={k} x={x - 2} y={y + 86} r={21 * pulse} />
      {glint >= 0 && glint <= 1 && (
        <g>
          <defs><clipPath id={id}><rect x={x0} y={y} width={CWD} height={CHT} rx={6} /></clipPath></defs>
          <g clipPath={`url(#${id})`} style={{ mixBlendMode: "screen" }}>
            <path d={`M${x0 - 60 + glint * (CWD + 140)} ${y - 10} l36 0 l-60 ${CHT + 20} l-36 0 Z`} fill="#fff6d0" opacity={0.8} />
          </g>
        </g>
      )}
      <rect x={x0 - 2} y={y - 7} width={CWD + 4} height={11} rx={5} fill={mc("#b98424", "#ffe08a", light)} stroke={INK} strokeWidth={2} />
    </g>
  );
};

// ---------------------------------------------------------------- the house
/** a front-row seat seen from behind: the rear shell, the velvet top roll, a seat-number plate */
const SeatBack: React.FC<{ x: number; n: string; L: number; dim: number }> = ({ x, n, L, dim }) => {
  const w = 52, shellA = mc("#4a4a52", "#5a5048", L), shellB = mc("#1d1d22", "#241e1a", L);
  const id = `rs-sh${Math.round(x)}`;
  return (
    <g opacity={1 - 0.35 * dim}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={shellA} /><stop offset="1" stopColor={shellB} /></linearGradient></defs>
      <path d={`M${x - w} ${BACK_B} L${x - w} ${TOPY + 26} Q${x - w} ${TOPY} ${x - 26} ${TOPY} L${x + 26} ${TOPY} Q${x + w} ${TOPY} ${x + w} ${TOPY + 26} L${x + w} ${BACK_B} Z`} fill={`url(#${id})`} stroke={INK} strokeWidth={3} />
      <path d={`M${x - w + 6} ${TOPY + 10} Q${x} ${TOPY - 3} ${x + w - 6} ${TOPY + 10}`} fill="none" stroke="#4a2a2e" strokeWidth={13} strokeLinecap="round" />
      <path d={`M${x - w + 12} ${TOPY + 6} Q${x} ${TOPY - 4} ${x + w - 12} ${TOPY + 6}`} fill="none" stroke={mc("#7a5458", "#c49060", L)} strokeWidth={2.5} strokeLinecap="round" opacity={0.8} />
      <line x1={x - w + 8} y1={TOPY + 40} x2={x - w + 8} y2={BACK_B - 8} stroke="#000" strokeWidth={3} opacity={0.35} />
      <line x1={x + w - 8} y1={TOPY + 40} x2={x + w - 8} y2={BACK_B - 8} stroke="#fff" strokeWidth={2} opacity={0.07} />
      <rect x={x - 15} y={BACK_B - 46} width={30} height={15} rx={3} fill="#7c7c84" stroke={INK} strokeWidth={1.5} />
      <text x={x} y={BACK_B - 34} textAnchor="middle" fontFamily={BLACK} fontWeight={900} fontSize={11} fill="#1a1a1e">{n}</text>
    </g>
  );
};
const Armrest: React.FC<{ x: number }> = ({ x }) => (
  <g>
    <rect x={x - 8} y={TOPY + 76} width={16} height={BACK_B - TOPY - 66} fill="#1a1a1e" stroke={INK} strokeWidth={2} />
    <rect x={x - 12} y={TOPY + 66} width={24} height={16} rx={7} fill="#2c2c32" stroke={INK} strokeWidth={2} />
  </g>
);
/** walls + the house door (open = 0 ajar .. 1 wide open) */
const Walls: React.FC<{ open: number; dim: number }> = ({ open, dim }) => {
  const { x0, x1, top } = DOOR, mid = (x0 + x1) / 2, lw = (x1 - x0) / 2;
  const leaf = (hinge: number, dir: number, o: number) => {
    const w = lw * (1 - 0.82 * o), sk = 26 * o; // swings toward the camera: narrower, taller at the free edge
    return <path d={`M${hinge} ${top} L${hinge + dir * w} ${top - sk} L${hinge + dir * w} ${AY + sk * 0.6} L${hinge} ${AY} Z`} fill="#2e2e34" stroke={INK} strokeWidth={3} />;
  };
  return (
    <g>
      <rect x={-800} y={-300} width={2800} height={1800} fill="#0b0b0e" />
      {/* right side wall with panelling */}
      <rect x={PIL[1]} y={-300} width={1200} height={AY + 300} fill={mc("#202026", "#0e0e11", dim)} />
      {[920, 1100, 1280].map((x) => <rect key={x} x={x - 60} y={760} width={120} height={320} fill="none" stroke="#2c2c33" strokeWidth={3} />)}
      {/* the doorway: a lit lobby behind it */}
      <rect x={x0} y={top} width={x1 - x0} height={AY - top} fill={mc("#8e8e94", "#5a5a60", dim)} />
      <rect x={x0} y={AY - 90} width={x1 - x0} height={90} fill="#000" opacity={0.25} />
      <rect x={x0 - 12} y={top - 14} width={x1 - x0 + 24} height={AY - top + 14} fill="none" stroke="#3a3a42" strokeWidth={10} />
      {leaf(x0, 1, Math.max(0.35, open))}
      {leaf(x1, -1, open)}
      <rect x={mid - 46} y={top - 54} width={92} height={28} rx={4} fill="#151518" stroke="#3a3a42" strokeWidth={2} />
      <text x={mid} y={top - 34} textAnchor="middle" fontFamily={BLACK} fontWeight={900} fontSize={16} letterSpacing={3} fill="#9a9aa2">EXIT</text>
    </g>
  );
};
/** the stage behind the curtain: dark back wall; lit gold when the curtain opens */
const StageBack: React.FC<{ lit: number; t: number }> = ({ lit, t }) => (
  <g>
    <rect x={CUR_L} y={-300} width={CUR_R - CUR_L} height={CUR_Y + 300} fill={mc("#0c0b0b", "#1c1408", lit)} />
    <rect x={CUR_L} y={1240} width={CUR_R - CUR_L} height={CUR_Y - 1240} fill={mc("#151312", "#3a2a12", lit)} />
    {lit > 0 && <g>
      <Glow at={[CUR_MID, 1180]} r={520} color={GOLD} a={0.55 * lit} />
      <g style={{ mixBlendMode: "screen" }} opacity={lit}>
        <defs><linearGradient id="rs-spot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff2c8" stopOpacity={0.1} /><stop offset="1" stopColor="#ffd884" stopOpacity={0.45} /></linearGradient></defs>
        <path d={`M${CUR_MID - 24} 300 L${CUR_MID + 24} 300 L${CUR_MID + 180} ${STAGE_YOU} L${CUR_MID - 180} ${STAGE_YOU} Z`} fill="url(#rs-spot)" />
        <ellipse cx={CUR_MID} cy={STAGE_YOU} rx={200} ry={26} fill="#ffe2a0" opacity={0.5 + 0.1 * Math.sin(t * 0.3)} />
      </g>
    </g>}
  </g>
);
/** the velvet curtain: two halves meeting at CUR_MID, drawn apart by `open` */
const Curtain: React.FC<{ open: number; t: number; dim: number; peek?: number }> = ({ open, t, dim, peek = 0 }) => {
  const half = (a: number, b: number, side: number) => {
    const n = 9, w = (b - a) / n, out: React.ReactNode[] = [];
    const sway = open > 0 && open < 1 ? Math.sin(t * 0.8) * 10 * Math.sin(Math.PI * open) : 0;
    for (let i = 0; i < n; i++) {
      const x = a + i * w, k = (i + 0.5) / n, lean = (side < 0 ? k : 1 - k) * sway;
      out.push(
        <g key={i}>
          <path d={`M${x} -300 L${x + w} -300 L${x + w + lean} ${CUR_Y} Q${x + w / 2 + lean} ${CUR_Y + 10} ${x + lean} ${CUR_Y} Z`} fill={`url(#rs-fold)`} />
          <line x1={x + w * 0.5} y1={-300} x2={x + w * 0.5 + lean} y2={CUR_Y - 4} stroke={mc("#6a4044", "#3a2224", dim)} strokeWidth={Math.max(1.5, w * 0.08)} opacity={0.7} />
        </g>,
      );
    }
    return <g>{out}<line x1={side < 0 ? b : a} y1={-300} x2={side < 0 ? b : a} y2={CUR_Y} stroke={INK} strokeWidth={3} /></g>;
  };
  const gapL = lerp(CUR_MID, CUR_L + 150, ease.inOut(open)) - 62 * peek, gapR = lerp(CUR_MID, CUR_R - 120, ease.inOut(open)) + 62 * peek;
  return (
    <g>
      <defs>
        <linearGradient id="rs-fold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={mc("#1f1012", "#110809", dim)} />
          <stop offset="0.45" stopColor={mc("#4e2a2d", "#2a1618", dim)} />
          <stop offset="0.6" stopColor={mc("#5c3438", "#331c1e", dim)} />
          <stop offset="1" stopColor={mc("#1f1012", "#110809", dim)} />
        </linearGradient>
      </defs>
      {half(CUR_L, gapL, -1)}
      {half(gapR, CUR_R, 1)}
    </g>
  );
};
const Pillar: React.FC = () => (
  <g>
    <rect x={PIL[0]} y={-300} width={PIL[1] - PIL[0]} height={BASE_Y + 300} fill="#26262c" stroke={INK} strokeWidth={3} />
    <line x1={PIL[0] + 6} y1={-300} x2={PIL[0] + 6} y2={BASE_Y} stroke="#4a4a52" strokeWidth={3} />
    <rect x={-400} y={-300} width={400 + CUR_L} height={BASE_Y + 300} fill="#1c1c21" />
  </g>
);
/** the apron (strip of stage in front of the curtain), its face with footlights, and the steps up from the aisle */
const Apron: React.FC<{ lit: number; dim: number }> = ({ lit, dim }) => (
  <g>
    <rect x={-400} y={CUR_Y - 2} width={PIL[1] + 400} height={EDGE_Y - CUR_Y + 2} fill={mc("#3a332c", "#5a4428", lit)} />
    <rect x={-400} y={EDGE_Y} width={PIL[1] + 400} height={BASE_Y - EDGE_Y} fill={mc("#17151a", "#0d0c0e", dim)} />
    <line x1={-400} y1={EDGE_Y} x2={PIL[1]} y2={EDGE_Y} stroke={mc("#6a5a48", "#ffcf72", lit)} strokeWidth={3} />
    {[-80, 110, 300, 490, 680].map((x) => <g key={x}>
      <Glow at={[x, EDGE_Y + 8]} r={70 + 120 * lit} color={lit > 0 ? GOLD : "#d8c8a8"} a={0.18 + 0.6 * lit} />
      <path d={`M${x - 30} ${EDGE_Y + 30} L${x - 30} ${EDGE_Y + 12} Q${x} ${EDGE_Y - 2} ${x + 30} ${EDGE_Y + 12} L${x + 30} ${EDGE_Y + 30} Z`} fill="#0e0d0f" stroke={INK} strokeWidth={2} />
    </g>)}
    {/* steps: aisle -> apron, between seats C and D */}
    {[0, 1, 2].map((i) => {
      const y = BASE_Y + 45 - (i + 1) * 47, x = 680 + i * 18;
      return <rect key={i} x={x} y={y} width={110 - i * 22} height={AY - y} fill={mc("#2a2622", "#3a3026", lit)} stroke={INK} strokeWidth={2.5} />;
    })}
  </g>
);
const Floor: React.FC<{ dim: number }> = ({ dim }) => (
  <g>
    <rect x={-800} y={BASE_Y} width={2800} height={600} fill={mc("#1a1618", "#0c0a0b", dim)} />
    <rect x={-800} y={BASE_Y} width={2800} height={14} fill="#000" opacity={0.4} />
  </g>
);
/** the next row, nearest the lens: dark silhouettes */
const Row2: React.FC = () => (
  <g>
    {Array.from({ length: 9 }, (_, i) => {
      const x = -40 + i * 168, top = 1800;
      return <path key={i} d={`M${x - 70} 2200 L${x - 70} ${top + 34} Q${x - 70} ${top} ${x - 36} ${top} L${x + 36} ${top} Q${x + 70} ${top} ${x + 70} ${top + 34} L${x + 70} 2200 Z`} fill="#0f0f12" stroke="#2a2a30" strokeWidth={3} />;
    })}
  </g>
);

// ---------------------------------------------------------------- YOU
const V_YOU = (SX[1] - SX[0]) / (TAP[1] - TAP[0]); // one seat per beat
const xWalk = (t: number) => SX[0] - 80 + V_YOU * (t - TAP[0]);
const X_STOP = xWalk(62) + V_YOU * 4; // after the last card he eases to a stop at the steps
const STAGE_FEET = CUR_Y + 12, X_TOP = 748, X_BACK = 770;
const NEUTRAL = (): Pose => ({ hip: [0, -H], lean: 0, head: 4, hN: [6, AR - 8], hF: [-6, AR - 8], fN: [18, 0], fF: [-18, 0] });
const GESTURE = (sw: number): Pose => ({ hip: [0, -H], lean: -4, head: 22, hN: [AR - 14 - 6 * sw, 34 + 26 * sw], hF: [-10, AR - 10], elbow: 1, fN: [30, 0], fF: [-30, 0] });
// ---------------------------------------------------------------- YOU's guitar (the case on his back all film, the guitar on stage)
const STRUM0 = 159.9, BEAT = 9.505; // strum cycle = half a FUNK UNIVERSO beat (19.01 f); down-strums land on the song grid (local 162.3 + 9.5k)
const FRET: V = [-65, 41]; // fretting hand on the neck (shoulder-relative)
const travelY = (v: number) => { const D = 328, T = 24, r = 4, s = D / (T - r); if (v <= 0) return 0; if (v >= T) return D; if (v < r) return (0.5 * s * v * v) / r; if (v > T - r) { const q = T - v; return D - (0.5 * s * q * q) / r; } return (s * r) / 2 + s * (v - r); };
/** a soft guitar case slung diagonally on the back (LOCAL coords, drawn behind the body) */
const GuitarCase = (j: Joints, lean: number) => {
  const up: V = [j.sh[0] - j.hip[0], j.sh[1] - j.hip[1]], n = Math.hypot(up[0], up[1]) || 1, u: V = [up[0] / n, up[1] / n], fw: V = [-u[1], u[0]];
  const c: V = [(j.hip[0] + j.sh[0]) / 2 - fw[0] * 30 + u[0] * 8, (j.hip[1] + j.sh[1]) / 2 - fw[1] * 30 + u[1] * 8];
  return (
    <g transform={`translate(${c[0]} ${c[1]}) rotate(${lean - 14})`}>
      <path d="M-14 -118 L14 -118 Q18 -118 18 -112 L18 -30 Q46 -26 44 20 Q46 56 30 74 Q0 96 -30 74 Q-46 56 -44 20 Q-46 -26 -18 -30 L-18 -112 Q-18 -118 -14 -118 Z" fill="#2c2c32" stroke={INK} strokeWidth={4} />
      <path d="M-10 -108 L-10 -36 M10 -108 L10 -36" stroke="#4a4a52" strokeWidth={2.5} />
      <path d="M-30 40 Q0 56 30 40" fill="none" stroke="#4a4a52" strokeWidth={3} />
    </g>
  );
};
/** the strap across the chest (LOCAL coords, in front) */
const Strap = (j: Joints) => {
  const up: V = [j.sh[0] - j.hip[0], j.sh[1] - j.hip[1]], n = Math.hypot(up[0], up[1]) || 1, u: V = [up[0] / n, up[1] / n], fw: V = [-u[1], u[0]];
  const a: V = [j.sh[0] - fw[0] * 12 - u[0] * 4, j.sh[1] - fw[1] * 12 - u[1] * 4], b: V = [j.hip[0] + fw[0] * 16 + u[0] * 30, j.hip[1] + fw[1] * 16 + u[1] * 30];
  return <path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke="#2c2c32" strokeWidth={7} strokeLinecap="round" />;
};
/** the acoustic guitar held across the body (front view) + the strumming arm redrawn over it (LOCAL coords) */
const Guitar = (j: Joints) => {
  const G: V = [j.sh[0] + 22, j.sh[1] + 124], w = BONE.width * 1.85 * 0.94, ol = BONE.outline;
  const arm = `M${j.sh[0]} ${j.sh[1]} L${j.eN[0]} ${j.eN[1]} L${j.wN[0]} ${j.wN[1]}`;
  return (
    <g>
      <g transform={`translate(${G[0]} ${G[1]}) rotate(-136)`}>
        <path d="M-60 0 Q-60 -40 -22 -40 Q-2 -40 6 -28 Q14 -32 28 -32 Q56 -32 56 0 Q56 32 28 32 Q14 32 6 28 Q-2 40 -22 40 Q-60 40 -60 0 Z" fill="#7a6248" stroke={INK} strokeWidth={4} />
        <circle cx={10} cy={0} r={12} fill="#1a1612" stroke={INK} strokeWidth={2} />
        <rect x={-40} y={-10} width={8} height={20} rx={2} fill="#3a2e22" />
        <rect x={52} y={-8} width={96} height={16} rx={3} fill="#4a3e30" stroke={INK} strokeWidth={3} />
        <path d="M146 -11 L178 -13 L178 13 L146 11 Z" fill="#2e261e" stroke={INK} strokeWidth={3} />
        {[-4, 0, 4].map((s) => <line key={s} x1={-36} y1={s} x2={150} y2={s} stroke="#f2ead8" strokeWidth={1.2} opacity={0.8} />)}
      </g>
      <circle cx={j.wF[0]} cy={j.wF[1]} r={w * 0.5 + ol} fill={INK} />
      <circle cx={j.wF[0]} cy={j.wF[1]} r={w * 0.5} fill="#f7f7f5" />
      <path d={arm} fill="none" stroke={INK} strokeWidth={w + ol * 2} strokeLinecap="round" strokeLinejoin="round" />
      <path d={arm} fill="none" stroke="#f7f7f5" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};
/** the mic stand in front of him (WORLD coords): base on the stage floor, boom to the mouth */
const MicStand: React.FC<{ head: V; floor: number }> = ({ head, floor }) => {
  const px = head[0] + 54, top = head[1] + 70, mic: V = [head[0] + 30, head[1] + 24];
  return (
    <g strokeLinecap="round">
      <path d={`M${px - 30} ${floor} L${px} ${floor - 22} L${px + 30} ${floor} M${px} ${floor - 22} L${px} ${top} L${mic[0] + 6} ${mic[1] + 6}`} fill="none" stroke={INK} strokeWidth={9} />
      <path d={`M${px - 30} ${floor} L${px} ${floor - 22} L${px + 30} ${floor} M${px} ${floor - 22} L${px} ${top} L${mic[0] + 6} ${mic[1] + 6}`} fill="none" stroke="#55555c" strokeWidth={4} />
      <ellipse cx={mic[0]} cy={mic[1]} rx={9} ry={13} transform={`rotate(-40 ${mic[0]} ${mic[1]})`} fill="#2a2a30" stroke={INK} strokeWidth={2.5} />
    </g>
  );
};
/** the LIVE sign on the back wall, bulbs lit gold when the curtain opens */
const LiveSign: React.FC<{ lit: number; t: number }> = ({ lit, t }) => {
  const x = 650, y = 1110, w = 170, h = 66;
  return (
    <g>
      {lit > 0 && <Glow at={[x, y]} r={170} color={GOLD} a={0.55 * lit} />}
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={10} fill="#141210" stroke={mc("#3a3a40", GOLD, lit)} strokeWidth={4} />
      {Array.from({ length: 14 }, (_, i) => {
        const p = i / 14, per = 2 * (w + h), d = p * per;
        const bx = d < w ? x - w / 2 + d : d < w + h ? x + w / 2 : d < 2 * w + h ? x + w / 2 - (d - w - h) : x - w / 2, by = d < w ? y - h / 2 : d < w + h ? y - h / 2 + (d - w) : d < 2 * w + h ? y + h / 2 : y + h / 2 - (d - 2 * w - h);
        const on = lit * (0.6 + 0.4 * Math.abs(Math.sin(t * 0.3 + i)));
        return <circle key={i} cx={bx} cy={by} r={5} fill={mc("#3a3630", "#fff2c0", on)} />;
      })}
      <text x={x} y={y + 15} textAnchor="middle" fontFamily={BLACK} fontWeight={900} fontSize={42} letterSpacing={6} fill={mc("#2e2c28", GOLD, lit)}>LIVE</text>
    </g>
  );
};
/** gold music notes drifting up and out over the seats (WORLD coords) */
const Notes: React.FC<{ t: number; at: V }> = ({ t, at }) => {
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 9; i++) {
    const t0 = 168 + i * 4.5, a = t - t0;
    if (a < 0 || a > 34) continue;
    const u = a / 34, side = i % 2 ? 1 : -1;
    const x = at[0] + side * (30 + rnd(i * 3.7) * 40) + side * u * (120 + rnd(i) * 220) + Math.sin(a * 0.3 + i) * 10;
    const y = at[1] - 20 - u * (220 + rnd(i * 5.1) * 120);
    const s = 1 + 0.4 * rnd(i * 2.3), op = Math.min(1, a / 4) * (1 - ease.in(u));
    const dbl = i % 3 === 0;
    out.push(
      <g key={i} transform={`translate(${x} ${y}) scale(${s}) rotate(${Math.sin(a * 0.2 + i) * 12})`} opacity={op}>
        <g fill={GOLD} stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
          <ellipse cx={0} cy={0} rx={10} ry={7.5} transform="rotate(-22)" />
          {dbl && <ellipse cx={24} cy={-6} rx={10} ry={7.5} transform="rotate(-22 24 -6)" />}
          <path d={dbl ? "M8 -3 L8 -40 L32 -46 L32 -9 L29 -9 L29 -40 L11 -36 L11 -3 Z" : "M8 -3 L8 -40 Q22 -32 20 -18 Q18 -28 11 -30 L11 -3 Z"} />
        </g>
      </g>,
    );
  }
  return <g>{out}</g>;
};
type YouS = { x: number; y: number; s: number; pose: Pose; flip: boolean; layer: "house" | "stage" | "none"; held: number; stack: number; palm: boolean; gtr: "case" | "play" | "none" };
const youAt = (t: number): YouS => {
  if (t < 70) {
    const x = t < 62 ? xWalk(t) : xWalk(62) + V_YOU * ((t - 62) - ((t - 62) * (t - 62)) / 16);
    const phase = (x - xWalk(0)) / (2 * STRIDE * 0.85 * YS);
    let r = 0, k0 = 0;
    for (let k = 0; k < 4; k++) { const rr = bumpIO(t, TAP[k], 6, 1, 6); if (rr > r) { r = rr; k0 = k; } }
    const w = walk(phase, 0.85), stopU = sm(62, 70, t);
    const base: Pose = { ...mixPose(w, { ...NEUTRAL(), fN: w.fN, fF: w.fF }, stopU * 0.6), lean: w.lean + 58 * r, hip: [w.hip[0] - 14 * r, w.hip[1] + 40 * r], head: 10 + 10 * r, elbow: 1 };
    const carry: V = [74, 50];
    const tgt = reachTo(base, x, AY, YS, false, [SX[k0] - 4, TOPY + 2]);
    const hN: V = [lerp(carry[0], tgt[0], r), lerp(carry[1], tgt[1], r)];
    let held = -1; for (let k = 0; k < 4; k++) if (t < TAP[k]) { held = k; break; }
    const stack = held < 0 ? 0 : 3 - held;
    const hF: V = stack > 0 ? [30, 76] : [lerp(30, -6, sm(62, 70, t)), lerp(76, AR - 10, sm(62, 70, t))];
    return { x, y: AY, s: YS, pose: { ...base, hN, hF }, flip: false, layer: "house", held, stack, palm: false, gtr: "case" };
  }
  if (t < 80) { // up the three steps onto the apron
    const u = (t - 70) / 10, st = Math.floor(u * 3) + ease.inOut(clamp(u * 3 - Math.floor(u * 3)));
    const x = lerp(X_STOP, X_TOP, ease.inOut(u)), y = lerp(AY, STAGE_FEET, clamp(st / 3));
    const w = walk(0.25 + u * 1.5, 0.9);
    const pose: Pose = { ...w, fN: [w.fN[0], w.fN[1] * 1.8], fF: [w.fF[0], w.fF[1] * 1.8], lean: 10, head: 4 };
    return { x, y, s: YS, pose: mixPose(pose, NEUTRAL(), sm(77, 80, t)), flip: false, layer: "house", held: -1, stack: 0, palm: false, gtr: "case" };
  }
  if (t < 98) { // FLIP: turns to the row, steps back, open hand over the four cards
    const flip = t >= 82, back = sm(84, 90, t), sw = sm(90, 98, t);
    const x = lerp(X_TOP, X_BACK, back);
    const lift = Math.sin(Math.PI * back) * 22;
    let pose = mixPose(NEUTRAL(), GESTURE(sw), sm(83, 90, t));
    pose = { ...pose, fF: [pose.fF[0], pose.fF[1] - lift] };
    return { x, y: STAGE_FEET, s: YS, pose, flip, layer: "house", held: -1, stack: 0, palm: t >= 85, gtr: "case" };
  }
  if (t < 124) { // along the apron to the curtain's centre gap, guitar case on his back
    const u = t - 98, d = u < 2 ? 0 : travelY(u - 2);
    const pose = u < 2 ? mixPose(GESTURE(1), NEUTRAL(), ease.inOut(u / 2)) : mixPose(NEUTRAL(), walk(d / (2 * STRIDE * YS)), sm(2, 5, u));
    return { x: X_BACK - d, y: STAGE_FEET, s: YS, pose, flip: true, layer: "house", held: -1, stack: 0, palm: false, gtr: "case" };
  }
  if (t < 136) { // through the gap, upstage, behind the curtain
    const u = (t - 124) / 12, d = travelY(24) + u * 60;
    const k = ease.inOut(u);
    return { x: lerp(CUR_MID + 12, CUR_MID - 80, k), y: lerp(STAGE_FEET, CUR_Y - 6, k), s: YS, pose: walk(d / (2 * STRIDE * YS)), flip: true, layer: "stage", held: -1, stack: 0, palm: false, gtr: "case" };
  }
  if (t < CURTAIN[0]) return { x: 0, y: 0, s: 1, pose: NEUTRAL(), flip: false, layer: "none", held: -1, stack: 0, palm: false, gtr: "none" };
  // the show: guitar on, at the mic, strumming on the beat, body bobbing
  const b = t - STRUM0, ph = (b / BEAT) * Math.PI * 2;
  const on = sm(CURTAIN[0], CURTAIN[0] + 6, t);
  const strum = on * 16 * Math.sin(ph), bob = on * 6 * Math.abs(Math.sin(ph / 2));
  const big = bumpIO(t, 197, 5, 2, 4);
  const pose: Pose = { hip: [0, -H + bob], lean: 0, head: 8 + 10 * on * Math.abs(Math.sin(ph / 2)), elbow: 1,
    hN: [lerp(30, 74, big), lerp(122 + strum, -40, big)], hF: FRET, fN: [32, 0], fF: [-32, 0] };
  return { x: CUR_MID, y: STAGE_YOU, s: YS_STAGE, pose, flip: false, layer: "stage", held: -1, stack: 0, palm: false, gtr: "play" };
};
/** the open palm at the near hand (LOCAL coords) */
const Palm = (j: Joints) => {
  const dx = j.wN[0] - j.eN[0], dy = j.wN[1] - j.eN[1], n = Math.hypot(dx, dy) || 1, a0 = Math.atan2(dy / n, dx / n);
  return (
    <g strokeLinecap="round">
      {[-0.7, -0.25, 0.2, 0.65].map((a, i) => {
        const e: V = [j.wN[0] + Math.cos(a0 + a) * 22, j.wN[1] + Math.sin(a0 + a) * 22];
        return <g key={i}><path d={`M${j.wN[0]} ${j.wN[1]} L${e[0]} ${e[1]}`} stroke={INK} strokeWidth={13} /><path d={`M${j.wN[0]} ${j.wN[1]} L${e[0]} ${e[1]}`} stroke="#f7f7f5" strokeWidth={7} /></g>;
      })}
    </g>
  );
};
/** the stack of folded cards in the far hand (LOCAL coords, drawn behind the body) */
const Stack = (j: Joints, n: number) => n <= 0 ? null : (
  <g>{Array.from({ length: n }, (_, i) => <rect key={i} x={j.wF[0] - 26 + i * 2} y={j.wF[1] - 12 - i * 4} width={64} height={30} rx={4} fill={i === n - 1 ? "#e8b040" : "#b8841e"} stroke={INK} strokeWidth={2.5} />)}</g>
);

// ---------------------------------------------------------------- the four
const DX = [842, 932, 1022, 1112]; // where each stands in the doorway (by seat index; front of the file = farthest seat)
const DYO = [10, -14, 6, -18];
const STOP = SX.map((x) => x + 92);
const ARRIVE = [146, 136, 126, 116]; // each reaches the card with their own accessory (nearest seat first)
const RAMP = 6;
const V_D = [0, 1, 2, 3].map((si) => (DX[si] - STOP[si]) / (ARRIVE[si] - WALK0 - RAMP)); // the farther, the slower and more sheepish
const travel = (u: number, D: number, v: number) => {
  const T = D / v + RAMP, a = v / RAMP;
  if (u <= 0) return 0;
  if (u >= T) return D;
  if (u < RAMP) return 0.5 * a * u * u;
  if (u > T - RAMP) { const r = T - u; return D - 0.5 * a * r * r; }
  return (v * RAMP) / 2 + v * (u - RAMP);
};
const jabAt = (t: number, i: number) => {
  let j = 0;
  for (const f of TAP) {
    const u = t - f - 1 - i * 0.7;
    if (u > -3 && u < 0) j = Math.min(j, -0.6 * Math.sin(((u + 3) / 3) * Math.PI * 0.5));
    else if (u >= 0 && u < 14) j = Math.max(j, u < 3 ? ease.out(u / 3) : 1 - ease.inOut((u - 3) / 11));
  }
  return j;
};
/** doubled-over laughing + pointing (faces right; drawn flipped) */
const laughPose = (t: number, i: number, kind: number): Pose => {
  const I = 0.9 + 0.12 * TAP.filter((f) => t >= f).length;
  const ph = t * (0.5 + 0.06 * I) + i * 1.9, d = 0.5 + 0.5 * Math.sin(ph), jab = jabAt(t, i);
  const lean = lerp(-10, 40, d) * (0.6 + 0.4 * Math.min(1, I)) + jab * 12, L = lean * D2R;
  const head = lerp(-28, 22, d) - jab * 6;
  const hip: V = [lerp(6, -14, d) - jab * 6, -H + lerp(2, 24, d) * I];
  const aim = (22 + 10 * d - 8 * jab) * D2R, rl = lerp(104, 141, clamp(0.45 + 0.55 * jab + 0.2 * d));
  const cue = TAP[3 - i], pt = Math.max(i === 3 ? 1 - sm(10, 18, t) : 0, bumpIO(t, cue + 3, 6, 10, 6));
  const belly: V = [-Math.sin(L) * 66 + Math.cos(L) * 40, Math.cos(L) * 66 + Math.sin(L) * 40];
  const hN: V = [lerp(belly[0], Math.cos(aim) * rl, pt), lerp(belly[1], Math.sin(aim) * rl, pt)];
  let hF: V = [-Math.sin(L) * 72 + Math.cos(L) * 30, Math.cos(L) * 72 + Math.sin(L) * 30];
  if (kind === 1) { const a = L + head * 0.7 * D2R; hF = [Math.sin(a) * 40 + Math.cos(a) * 34, -Math.cos(a) * 40 + Math.sin(a) * 34 + 8]; }
  if (kind === 3) { const sl = Math.abs(Math.sin(ph * 2)); hF = [-Math.sin(L) * 124 + 38, Math.cos(L) * 124 + 64 - 26 * sl]; }
  return { hip, lean, head, hN, hF, elbow: 1, fN: [30, 0], fF: [-28, 0] };
};
const shy = (p: Pose): Pose => ({ ...p, lean: p.lean + 8, head: 32, hN: [18, 104], hF: [6, 108], elbow: 1 });
const LOOKB: Pose = { hip: [0, -H + 46], lean: 64, head: 30, hN: [20, 100], hF: [6, 110], elbow: 1, fN: [22, 0], fF: [-18, 0] };
/** seated, seen from behind (symmetric) */
const SITB: Pose = { hip: [0, -112], lean: 0, head: -4, hN: [26, 116], hF: [-26, 116], elbow: 1, fN: [28, 0], fF: [-28, 0] };
const clapP = (open: number, up: number): Pose => ({ hip: [0, lerp(-112, -H, up)], lean: -3, head: -12, hN: [lerp(8, 50, open), -96], hF: [lerp(-8, -50, open), -96], elbow: 1, fN: [lerp(28, 22, up), 0], fF: [lerp(-28, -22, up), 0] });
type DState = { x: number; y: number; pose: Pose; seated: boolean };
const doubterAt = (t: number, si: number): DState => {
  const kind = SEAT_KIND[si], se = DS * DOUBTER_S[kind], ay = AY + DYO[si];
  const A = ARRIVE[si];
  if (t < A) {
    const D = DX[si] - STOP[si], d = travel(t - WALK0, D, V_D[si]), x = DX[si] - d;
    const w = shy(walk(d / (2 * STRIDE * 0.9 * se), 0.9));
    if (t < FLIP) return { x, y: ay, pose: laughPose(t, si, kind), seated: false };
    return { x, y: ay, pose: mixPose(laughPose(FLIP, si, kind), w, sm(FLIP, FLIP + 7, t)), seated: false };
  }
  const reach = reachTo(LOOKB, STOP[si], ay, se, true, [SX[si] - 2, TOPY + 4]);
  const rk = bumpIO(t, A + 3, 3, 2, 3);
  const look: Pose = { ...LOOKB, hN: [lerp(20, reach[0], rk), lerp(100, reach[1], rk)] };
  if (t < A + 7) return { x: STOP[si], y: ay, pose: mixPose(shy(walk(0, 0.9)), look, sm(A, A + 4, t)), seated: false };
  if (t < A + 13) {
    const u = ease.inOut((t - A - 7) / 6);
    return { x: lerp(STOP[si], SX[si], u), y: lerp(ay, SY, u), pose: mixPose(look, SITB, u), seated: u > 0.5 };
  }
  const land = t - (A + 13), bounce = land < 6 ? Math.sin((land / 6) * Math.PI) * 6 * (1 - land / 6) : 0;
  let pose: Pose = { ...SITB, hip: [0, -112 + bounce], lean: Math.sin(t * 0.1 + si) * 1.5 };
  const lookUp = sm(CURTAIN[0] + 2, CURTAIN[0] + 8, t);
  if (lookUp > 0) pose = mixPose(pose, { ...SITB, lean: -8, head: -20, hN: [30, 40], hF: [-30, 40] }, lookUp);
  const c0 = CURTAIN[0] + 10 + si * 1.5;
  if (t >= c0) {
    const open = Math.pow(Math.abs(Math.sin((t - c0) * 0.55 + si * 0.7)), 0.7), up = 0.7 * sm(OVATION + (3 - si) * 2, OVATION + (3 - si) * 2 + 8, t);
    pose = mixPose(pose, clapP(open, up), sm(c0, c0 + 4, t));
  }
  return { x: SX[si], y: SY, pose, seated: true };
};

// ---------------------------------------------------------------- the scene
export const SceneReserved: React.FC<{ t: number }> = ({ t }) => {
  const c = camAt(t);
  const sh = shake(t, CURTAIN[0] + 6, 4, 12);
  const dim = sm(DIM[0], DIM[1], t), open = sm(CURTAIN[0], CURTAIN[1], t), lit = sm(CURTAIN[0], CURTAIN[0] + 8, t);
  const doorOpen = sm(DOOR_OPEN[0], DOOR_OPEN[1], t);
  const y = youAt(t), yj = worldOf(y.pose, y.x, y.y, y.s, y.flip);
  const ds = [0, 1, 2, 3].map((si) => doubterAt(t, si));
  const cardL = (si: number) => ease.out(clamp((t - FLIP - 2 * si) / 10));
  const settle = (k: number) => { const d = t - TAP[k]; return d < 0 ? 0 : 5 * Math.sin(d * 0.8) * Math.exp(-d / 6); };
  const tapAt = (si: number) => ARRIVE[si] + 3;
  const whipU = clamp((t - WHIP) / 6), blur = whipU > 0 ? 6 + 46 * ease.in(whipU) : 0;
  const youLook = y.layer === "stage" ? { ...YOU_LOOK, glow: 0.8, glowColor: GOLD } : YOU_LOOK;
  const youFig = y.layer !== "none" && (
    <Hero x={y.x} y={y.y} s={y.s} pose={y.pose} flip={y.flip} look={youLook} shadow={y.layer === "stage" ? 0.5 : 0}
      behind={(j) => <g>{y.gtr === "case" && GuitarCase(j, y.pose.lean)}{Stack(j, y.stack)}</g>}
      hold={(j) => <g>{y.gtr === "case" && Strap(j)}{y.palm && Palm(j)}{y.gtr === "play" && Guitar(j)}</g>} />
  );
  const fig = (si: number) => {
    const d = ds[si];
    return <Doubter key={si} kind={SEAT_KIND[si]} x={d.x} y={d.y} s={DS} pose={d.pose} flip shadow={0} />;
  };
  const S = (p: V) => toScreen(c, p, sh);
  // bubbles: one HA HA at a time, from whoever laughs at that card (CAP first)
  const bubbles = TAP.map((f, j) => {
    const si = 3 - j, u = t - (f + 1);
    if (u < 0 || u > 16 || t >= FLIP) return null;
    const d = ds[si], hj = worldOf(d.pose, d.x, d.y, DS * DOUBTER_S[SEAT_KIND[si]], true);
    const hs = S(hj.head), k = ease.back(clamp(u / 5)) * (1 - ease.in(clamp((u - 12) / 4)));
    return <Bubble key={j} x={Math.min(hs[0] + 30, 950)} y={hs[1] - 110} s="HA HA!" tail={[hs[0] - 6, hs[1] - 40]} size={44} k={k} red />;
  });
  const gx = ds.reduce((a, d) => a + d.x, 0) / 4;
  const gl = S([t < CURTAIN[0] ? gx - 20 : 590, 1752]);
  return (
    <g>
      <defs><filter id="rs-whip" x="-30%" y="-5%" width="160%" height="110%"><feGaussianBlur stdDeviation={`${blur} 0`} /></filter></defs>
      <g filter={whipU > 0 ? "url(#rs-whip)" : undefined}>
        <g transform={`translate(${sh[0]} ${sh[1]}) ${cam(c.z, c.fx, c.fy, 540, CY)}`}>
          <Walls open={doorOpen} dim={dim} />
          <StageBack lit={lit} t={t} />
          <LiveSign lit={lit} t={t} />
          {y.layer === "stage" && <g>
            <ellipse cx={CUR_MID} cy={STAGE_YOU + 2} rx={90} ry={12} fill="#000" opacity={0.4} />
            {youFig}
            <Rings t={t} t0={CURTAIN[0] + 6} at={[CUR_MID, STAGE_YOU]} gold n={4} r1={460} dur={30} w={9} squash={0.28} />
            <Rings t={t} t0={CURTAIN[0] + 10} at={[CUR_MID, STAGE_YOU - 150]} gold n={3} r1={340} dur={26} w={7} />
            {y.gtr === "play" && <MicStand head={yj.head} floor={STAGE_YOU} />}
            <Particles f={t} f0={CURTAIN[0] + 6} n={26} at={[CUR_MID, STAGE_YOU - 30]} seed={44} speed={[8, 17]} cone={120} gravity={0.35} drag={0.93} life={[16, 30]} spin={0} draw={drawSpark} />
          </g>}
          <Curtain open={open} t={t} dim={dim * (1 - lit)} peek={bumpIO(t, 128, 6, 4, 8)} />
                    <Pillar />
          <Floor dim={dim} />
          <Apron lit={lit} dim={dim} />
          {/* soft gold light falling on the four cards from the flip */}
          {t >= FLIP && <g style={{ mixBlendMode: "screen" }}>
            <defs><linearGradient id="rs-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe6a0" stopOpacity={0} /><stop offset="1" stopColor={GOLD} stopOpacity={0.4} /></linearGradient></defs>
            {SX.map((x, si) => <path key={si} opacity={cardL(si) * (1 - 0.6 * lit)} d={`M${x - 16} 900 L${x + 16} 900 L${x + 74} ${TOPY + 140} L${x - 74} ${TOPY + 140} Z`} fill="url(#rs-beam)" />)}
          </g>}
          {y.layer === "house" && youFig}
          {[0, 1, 2, 3].filter((si) => ds[si].seated).map(fig)}
          {[0, 1, 2, 3].filter((si) => !ds[si].seated).map(fig)}
          {/* the front row, from behind */}
          {[...OTHER, ...SX].map((x, i) => <SeatBack key={x} x={x} n={`A${Math.round((x - 25) / 125) + 1}`} L={i >= 4 ? cardL(i - 4) * (1 - lit * 0.4) : 0} dim={i < 4 ? 0.3 : 0} />)}
          {[-0.5, 0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5].map((k) => <Armrest key={k} x={150 + k * 125} />)}
          {SX.map((x, si) => {
            if (t < TAP[si]) return null;
            const L = cardL(si), ta = tapAt(si);
            const pulse = 1 + 0.3 * bumpIO(t, ta + 2, 3, 3, 6);
            return (
              <g key={si}>
                {L > 0 && <Glow at={[x, TOPY + 70]} r={150} color={GOLD} a={0.5 * L} />}
                <Card k={SEAT_KIND[si]} x={x} y={TOPY} rot={settle(si)} light={L} glint={(t - ta) / 8} pulse={pulse} id={`rs-c${si}`} />
                <Rings t={t} t0={ta} at={[x, TOPY + 70]} gold n={2} r1={110} dur={16} w={5} />
              </g>
            );
          })}
          {y.held >= 0 && <g transform={`translate(${yj.wN[0] + 4} ${yj.wN[1] - 2}) scale(${lerp(0.75, 1, bumpIO(t, TAP[y.held], 6, 1, 1))}) translate(${-yj.wN[0] - 4} ${-yj.wN[1] + 2})`}><Card k={SEAT_KIND[y.held]} x={yj.wN[0] + 4} y={yj.wN[1] - 2} rot={-4 + 3 * Math.sin(t * 0.4)} id="rs-held" /></g>}
          {/* clap bursts where the hands meet */}
          {t >= CURTAIN[0] + 10 && ds.map((d, si) => {
            const w = worldOf(d.pose, d.x, d.y, DS * DOUBTER_S[SEAT_KIND[si]], true), gap = Math.hypot(w.wN[0] - w.wF[0], w.wN[1] - w.wF[1]);
            if (gap > 34) return null;
            const m: V = [(w.wN[0] + w.wF[0]) / 2, (w.wN[1] + w.wF[1]) / 2 - 10], a = 1 - gap / 34;
            return <g key={si} opacity={a} stroke="#fff4d0" strokeWidth={4} strokeLinecap="round">{[-60, -20, 20, 60].map((g) => { const r = (g - 90) * D2R; return <line key={g} x1={m[0] + Math.cos(r) * 14} y1={m[1] + Math.sin(r) * 14} x2={m[0] + Math.cos(r) * 30} y2={m[1] + Math.sin(r) * 30} />; })}</g>;
          })}
          {t >= 168 && <Notes t={t} at={[CUR_MID + 20, STAGE_YOU - 150]} />}
          <Row2 />
        </g>
        {/* house lights down: a dark wash everywhere but the stage */}
        {dim > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#000" opacity={0.25 * dim} />}
        {lit > 0 && <Glow at={S([CUR_MID, STAGE_YOU - 160])} r={760} color={GOLD} a={0.45 * lit * (1 - 0.5 * sm(CURTAIN[1], 200, t))} />}
      </g>
      {whipU > 0 && Array.from({ length: 18 }, (_, k) => (
        <rect key={k} x={-200 + rnd(k * 1.3) * 900 - whipU * 600} y={660 + rnd(k * 2.9) * 1260} width={300 + rnd(k * 4.1) * 700} height={3 + rnd(k) * 4} fill={k % 3 ? "#fff" : GOLD} opacity={0.5 * whipU} />
      ))}
      {bubbles}
      {/* labels */}
      {t < 100 && <YouTag x={S(yj.head)[0]} y={S(yj.head)[1] - 74} size={46} op={(1 - sm(58, 62, t) + sm(78, 82, t)) * (1 - sm(90, 98, t))} />}
      {y.layer === "stage" && <YouTag x={S(yj.head)[0]} y={Math.min(S(yj.head)[1], S(yj.wN)[1], S(yj.wF)[1]) - 40} size={50} gold op={sm(CURTAIN[0] + 6, CURTAIN[0] + 12, t) * (1 - whipU)} />}
      <GroupLabel x={clamp(gl[0], 170, 910)} y={gl[1]} k={clamp((t - 170) / 12)} size={50} op={1 - whipU} />
    </g>
  );
};
