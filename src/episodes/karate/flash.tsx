// "365 DAYS EARLIER": a split screen, TALENT on top (~40 %), YOU below (~60 %, so the training reads big on a phone).
// TALENT at 11:00 AM in his corner of the empty arena: sofa among 5 gold trophies "I'M ALREADY THE BEST." -> snacks +
// dozing -> slouched PLAYING VIDEO GAMES in the TV's blue glow, laughing, feet on the table, wrappers piling up ->
// asleep while the trophies gather dust and cobwebs.
// YOU at 5:00 AM in TRAINING CLOTHES (tank, shorts, running shoes, taped hands, no belt):
//   1 (208-270) alarm 5:00 in the dark, jumps up, tapes his hands, tears the tape with his teeth, out the door;
//   2 (270-330) a stadium track in the rain: sprints laps (LAP 1 -> 40), floodlights through the rain, puddles splash on
//     every footfall, wet reflections, a stumble at 298-314, breath puffs; the camera side-tracks with parallax;
//   3 (330-390) a hard montage, 4 cuts: heavy bag (KICKS -> 100,000, tape tearing) | knuckle push-ups, arms shaking,
//     sweat dripping into a puddle (PUSH-UPS) | jump rope at a blur (JUMPS) | hands on knees, collapses on his back,
//     rolls up again;
//   4 (390-452) flying-kick attempts 1 -> 999, a red FAIL on every fall; the 999th ends face-down exactly where the
//     present-day YOU lies; thought "AGAIN.".
// DAY 1 -> 365 in the header. Everything a pure function of the film frame t.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { POSES, STRIDE, walk } from "../../kit/hero";
import { GAIT, gaitLen, sprintP } from "../youcan/figs";
import { BEAT, FB, GOLD, RED, SANS, WHITE, bump, fmt, keyed, lin, mix, sm } from "./tl";
import { Fighter, KP, LOOK_TALENT_CASUAL, LOOK_YOU_TRAIN, Placed, addK, mixK, solveK, toWorld, velOf } from "./rig";
import { FLOOR, FLY_EXT, AIR_TUCK, JUMP_LOAD, LIE, MAW_CH, MAW_EXT, PRONE, PUSH_UP, SPIN_MID, STANCE, S_F, YOU_DOWN_X, footTo, seqK, seqN, sxOf, SNAP, OUT } from "./moves";
import { Barrier, Stands, Tatami } from "./arena";
import { Bubble, Counter, NameTag, Thought } from "./hud";

// ---------------------------------------------------------------- panel geometry (screen)
export const PA = { y0: 332, y1: 852 }; // TALENT (~40 %)
export const PB = { y0: 864, y1: 1704 }; // YOU (~60 %)
export const PZA = 0.68, PZB = 0.84; // panel zooms
const SOFA_X = YOU_DOWN_X - 470; // Talent's corner of the arena
const SIDE_X = SOFA_X - 330, TABLE_X = SOFA_X + 310, TV_X = SOFA_X + 680;
const TROPHY_X = [SOFA_X - 600, SOFA_X - 520, SIDE_X - 90, SIDE_X, SIDE_X + 90];
const DOOR_X = YOU_DOWN_X - 470, PUSH_X = YOU_DOWN_X, ROPE_X = YOU_DOWN_X - 60;
/** beat 3 montage cuts: bag | push-ups | jump rope | collapse */
export const CUTS = [FB[2], FB[2] + 16, FB[2] + 32, FB[2] + 47, FB[3]] as const;
const cutOf = (t: number) => (t < CUTS[1] ? 0 : t < CUTS[2] ? 1 : t < CUTS[3] ? 2 : 3);
export type PCam = { z: number; c: V; s0: V };
export const panelCam = (which: "A" | "B", t: number): PCam => {
  const P = which === "A" ? PA : PB, cy = (P.y0 + P.y1) / 2;
  let z = which === "A" ? PZA : PZB, cx: number, fl = P.y1 - (which === "A" ? 44 : 92);
  if (which === "A") cx = SOFA_X + 210;
  else if (t < FB[1]) cx = YOU_DOWN_X - 170;
  else if (t < FB[2]) cx = YOU_DOWN_X; // (the track beat draws its own world)
  else if (t < FB[3]) { const c = cutOf(t); z = [0.92, 1.06, 0.98, 0.9][c]; cx = [BAG_X + 190, PUSH_X + 110, ROPE_X, YOU_DOWN_X - 40][c]; fl = P.y1 - [84, 130, 96, 110][c]; }
  else cx = YOU_DOWN_X - 140;
  return { z, c: [cx, FLOOR - (fl - cy) / z], s0: [540, cy] };
};
const camT = (c: PCam) => `translate(${c.s0[0]} ${c.s0[1]}) scale(${c.z}) translate(${-c.c[0]} ${-c.c[1]})`;
export const toPanel = (c: PCam, w: V): V => [(w[0] - c.c[0]) * c.z + c.s0[0], (w[1] - c.c[1]) * c.z + c.s0[1]];

// ---------------------------------------------------------------- props
const Trophy: React.FC<{ x: number; y: number; s: number; dust: number; t: number; shine?: number }> = ({ x, y, s, dust, t, shine = 0 }) => {
  const g = mix(GOLD, "#7d7a70", dust), g2 = mix("#fff0b8", "#9a978c", dust), dark = mix("#8a5c00", "#4a4842", dust);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {dust < 0.6 && <ellipse cx={0} cy={-90} rx={70} ry={80} fill={GOLD} opacity={0.12 * (1 - dust)} filter="url(#kt-b16)" />}
      <rect x={-34} y={-22} width={68} height={22} rx={3} fill="#2a2620" stroke={mix("#6a5a30", "#555", dust)} strokeWidth={2} />
      <rect x={-22} y={-40} width={44} height={18} rx={3} fill={dark} />
      <path d="M-8 -40 L-6 -70 L6 -70 L8 -40 Z" fill={g} />
      <path d="M-40 -150 Q-38 -84 0 -72 Q38 -84 40 -150 Z" fill={g} stroke={dark} strokeWidth={2} />
      <path d="M-40 -140 Q-66 -136 -60 -112 Q-54 -96 -34 -100" fill="none" stroke={g} strokeWidth={7} />
      <path d="M40 -140 Q66 -136 60 -112 Q54 -96 34 -100" fill="none" stroke={g} strokeWidth={7} />
      <path d="M-28 -140 Q-26 -96 -6 -84" fill="none" stroke={g2} strokeWidth={6} opacity={0.8 * (1 - dust * 0.8)} />
      <ellipse cx={0} cy={-150} rx={40} ry={8} fill={dark} />
      {dust > 0.05 && <path d="M-40 -150 Q0 -160 40 -150 L40 -146 Q0 -154 -40 -146 Z M-34 -22 L34 -22 L34 -18 L-34 -18 Z" fill="#b8b4a8" opacity={0.7 * dust} />}
      {shine > 0 && (
        <g opacity={shine * (0.6 + 0.4 * Math.sin(t * 0.8))}>
          <path d="M14 -130 L18 -114 L34 -110 L18 -106 L14 -90 L10 -106 L-6 -110 L10 -114 Z" fill="#fffbe6" />
        </g>
      )}
    </g>
  );
};
const Cobweb: React.FC<{ x: number; y: number; s: number; p: number; flip?: boolean }> = ({ x, y, s, p, flip }) => {
  if (p <= 0.01) return null;
  const rays = 6, out: React.ReactNode[] = [];
  for (let k = 0; k < rays; k++) { const a = (k / (rays - 1)) * (Math.PI / 2); out.push(<path key={`r${k}`} d={`M0 0 L${Math.cos(a) * 90 * p} ${Math.sin(a) * 90 * p}`} stroke="#c9c9c4" strokeWidth={1.2} />); }
  for (let r = 1; r <= 4; r++) {
    const rr = r * 22 * p, pts = Array.from({ length: rays }, (_, k) => { const a = (k / (rays - 1)) * (Math.PI / 2); return `${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr).toFixed(1)}`; });
    out.push(<path key={`c${r}`} d={`M${pts.join(" Q0 0 ")}`} fill="none" stroke="#c9c9c4" strokeWidth={1} opacity={0.8} />);
    out.push(<polyline key={`p${r}`} points={pts.join(" ")} fill="none" stroke="#c9c9c4" strokeWidth={1} opacity={0.7} />);
  }
  return <g transform={`translate(${x} ${y}) scale(${(flip ? -1 : 1) * s} ${s})`} opacity={0.85}>{out}</g>;
};
const Sofa: React.FC<{ x: number }> = ({ x }) => {
  const y = FLOOR, w = 420;
  return (
    <g>
      <ellipse cx={x} cy={y + 6} rx={w * 0.62} ry={26} fill="#000" opacity={0.5} filter="url(#kt-b6)" />
      <rect x={x - w / 2 - 60} y={y - 290} width={w + 60} height={190} rx={40} fill="#2b2e38" stroke="#4a5060" strokeWidth={3} />
      <rect x={x - w / 2 - 40} y={y - 170} width={w + 40} height={110} rx={26} fill="#333744" stroke="#525869" strokeWidth={3} />
      <rect x={x - w / 2 - 92} y={y - 210} width={70} height={170} rx={30} fill="#2f333e" stroke="#525869" strokeWidth={3} />
      <rect x={x + w / 2 - 20} y={y - 210} width={70} height={170} rx={30} fill="#2f333e" stroke="#525869" strokeWidth={3} />
      <path d={`M${x - w / 2 - 70} ${y - 40} L${x - w / 2 - 70} ${y} M${x + w / 2 + 30} ${y - 40} L${x + w / 2 + 30} ${y}`} stroke="#1a1c22" strokeWidth={10} />
    </g>
  );
};
const SideTable: React.FC<{ x: number }> = ({ x }) => (
  <g>
    <rect x={x - 140} y={FLOOR - 200} width={300} height={16} rx={4} fill="#3a3326" stroke="#5a5040" strokeWidth={2} />
    <path d={`M${x - 120} ${FLOOR - 184} L${x - 120} ${FLOOR} M${x + 140} ${FLOOR - 184} L${x + 140} ${FLOOR}`} stroke="#3a3326" strokeWidth={10} />
  </g>
);
const ChipsBag: React.FC<{ at: V; rot: number }> = ({ at, rot }) => (
  <g transform={`translate(${at[0]} ${at[1]}) rotate(${rot})`}>
    <path d="M-34 -50 L34 -50 L40 40 L-40 40 Z" fill="#d9dde4" stroke="#6a707c" strokeWidth={3} />
    <path d="M-36 -14 L38 -14 L39 8 L-38 8 Z" fill={RED} />
    <path d="M-34 -50 L34 -50" stroke="#ffffff" strokeWidth={6} />
  </g>
);
const AlarmClock: React.FC<{ x: number; t: number; ring: number }> = ({ x, t, ring }) => {
  const sh = ring > 0 ? Math.sin(t * 2.8) * 6 * ring : 0;
  return (
    <g transform={`translate(${x + sh} ${FLOOR - 4}) rotate(${sh * 0.8}) scale(1.35)`}>
      {ring > 0 && [0, 1].map((k) => { const p = ((t * 0.12 + k * 0.5) % 1); return <circle key={k} cx={0} cy={-70} r={60 + p * 90} fill="none" stroke={WHITE} strokeWidth={5 * (1 - p)} opacity={ring * (1 - p)} />; })}
      <circle cx={-40} cy={-118} r={18} fill="#2a2d36" stroke="#8a90a0" strokeWidth={3} />
      <circle cx={40} cy={-118} r={18} fill="#2a2d36" stroke="#8a90a0" strokeWidth={3} />
      <circle cx={0} cy={-70} r={60} fill="#14161c" stroke="#c9ced8" strokeWidth={6} />
      <text x={0} y={-52} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontSize={48} fill={ring > 0 && Math.sin(t * 1.4) > -0.3 ? "#ffffff" : "#9aa0aa"}>5:00</text>
      <path d="M-30 -10 L-40 6 M30 -10 L40 6" stroke="#8a90a0" strokeWidth={6} />
    </g>
  );
};
const Mat: React.FC<{ x: number }> = ({ x }) => <rect x={x - 230} y={FLOOR - 14} width={460} height={18} rx={6} fill="#2a2e38" stroke="#4a5060" strokeWidth={2} />;
export const BAG_X = YOU_DOWN_X - 40;
const BAG_TOP = FLOOR - 900;
/** the heavy bag's swing angle (deg) from the kicks */
const KICK_T0 = FB[2] + 1, KICK_PER = 7;
const kickTimes = () => Array.from({ length: 2 }, (_, i) => KICK_T0 + i * KICK_PER);
const bagAng = (t: number) => {
  let a = 0;
  for (const k of [...kickTimes(), ...Array.from({ length: 4 }, (_, i) => KICK_T0 + 2 * KICK_PER + i * 2.4)]) {
    const u = t - k; if (u < 0) continue;
    a += 9 * Math.exp(-u / 22) * Math.sin(u * 0.22);
  }
  return a;
};
const HeavyBag: React.FC<{ t: number }> = ({ t }) => {
  const ang = bagAng(t);
  return (
    <g transform={`rotate(${ang.toFixed(2)} ${BAG_X} ${BAG_TOP})`}>
      <path d={`M${BAG_X} ${BAG_TOP - 400} L${BAG_X} ${BAG_TOP + 120}`} stroke="#6a707c" strokeWidth={6} strokeDasharray="14 6" />
      <rect x={BAG_X - 78} y={BAG_TOP + 120} width={156} height={520} rx={60} fill="#232631" stroke="#9aa3b4" strokeWidth={4} />
      <rect x={BAG_X - 78} y={BAG_TOP + 230} width={156} height={16} fill="#11131a" />
      <rect x={BAG_X - 78} y={BAG_TOP + 520} width={156} height={16} fill="#11131a" />
      <path d={`M${BAG_X - 40} ${BAG_TOP + 300} Q${BAG_X - 52} ${BAG_TOP + 400} ${BAG_X - 38} ${BAG_TOP + 480}`} stroke="#3a3f4c" strokeWidth={4} fill="none" />
    </g>
  );
};
const PAD_X = YOU_DOWN_X - 420;
const KickPad: React.FC = () => (
  <g>
    <path d={`M${PAD_X} ${FLOOR} L${PAD_X} ${FLOOR - 520}`} stroke="#4a5060" strokeWidth={10} />
    <path d={`M${PAD_X - 50} ${FLOOR} L${PAD_X + 50} ${FLOOR}`} stroke="#4a5060" strokeWidth={10} />
    <rect x={PAD_X - 34} y={FLOOR - 640} width={68} height={130} rx={16} fill="#e9ecf2" stroke="#8c95a6" strokeWidth={4} />
    <circle cx={PAD_X} cy={FLOOR - 575} r={18} fill="none" stroke="#c9ced8" strokeWidth={4} />
  </g>
);

// one attempt: takeoff at t0 from x0 (moving left), crash at t0 + D; style "back" (falls on his back) or "front" (face-down)
const ATT = [{ t0: FB[3] + 2, x0: YOU_DOWN_X + 120, style: "back" as const }, { t0: FB[3] + 34, x0: YOU_DOWN_X + 170, style: "front" as const }];
const attempt = (t: number, A0: { t0: number; x0: number; style: "back" | "front" }) => {
  const u = t - A0.t0, D = 16;
  const spin = seqN(u, [[-2, 0], [6, 180], [10, 250]]);
  let pose: KP, lift = 0, rot = 0, x = A0.x0 - clamp(u / D) * 150 * S_F;
  if (u < 0) { pose = mixK(STANCE(0.5), JUMP_LOAD(), ease.inOut(clamp((u + 6) / 6))); x = A0.x0; }
  else if (u < D) {
    const k = u / D;
    lift = 120 * Math.sin(Math.PI * k);
    if (k < 0.3) pose = mixK(JUMP_LOAD(), AIR_TUCK(), ease.out(k / 0.3));
    else if (k < 0.4) pose = SPIN_MID();
    else pose = mixK(SPIN_MID(), FLY_EXT(), ease.inOut((k - 0.4) / 0.3));
    // it goes wrong: the body over-rotates and tips
    rot = A0.style === "back" ? -lerp(0, 70, ease.in(clamp((k - 0.45) / 0.55))) : lerp(0, 60, ease.in(clamp((k - 0.45) / 0.55)));
  } else {
    const k = clamp((u - D) / 6);
    pose = A0.style === "back" ? mixK(FLY_EXT(), LIE(), ease.out(k)) : mixK(FLY_EXT(), PRONE(), ease.out(k));
    rot = A0.style === "back" ? lerp(-70, 0, ease.out(k)) : lerp(60, 0, ease.out(k));
    x = A0.x0 - 150 * S_F - (A0.style === "front" ? 0 : 10 * k);
  }
  const sx = u < D ? sxOf(spin) : 1;
  const st: Placed = { x, y: FLOOR - lift * S_F, s: S_F, face: -1, sx, rot };
  return { st, pose, landed: u >= D, crashAt: A0.t0 + D };
};
const TL0 = ATT[0].t0 + 18, TL1 = ATT[1].t0 - 6; // the time-lapse window (attempts 2 .. 998 as flickering ghosts)
export const GHOST_FALLS = [TL0 + 1.5, TL0 + 4.5, TL0 + 7.5];
const attemptState = (t: number): { st: Placed; pose: KP; ghosts?: { st: Placed; pose: KP; a: number }[]; hide?: boolean } => {
  if (t < TL0) return attempt(t, ATT[0]);
  if (t < TL1) {
    // three ghost attempts, staggered, each a jump that ends in a fall
    const ghosts = GHOST_FALLS.map((fa, i) => {
      const g = attempt((t - fa) * 2.4 + 16, { ...ATT[0], t0: 0, x0: ATT[0].x0 + (i - 1) * 70 + (hash(i) - 0.5) * 40, style: i % 2 ? "front" : "back" });
      return { st: g.st, pose: g.pose, a: clamp(0.65 - Math.abs(t - fa) / 8, 0.12, 0.65) };
    });
    const r = attempt(t, ATT[0]);
    return { st: r.st, pose: mixK(r.pose, PUSH_UP(), ease.inOut(clamp((t - TL0) / 6))), ghosts, hide: true };
  }
  if (t < ATT[1].t0 - 2) return { st: { x: ATT[1].x0, y: FLOOR, s: S_F, face: -1 }, pose: mixK(PUSH_UP(), STANCE(0.5), ease.inOut(clamp((t - (ATT[1].t0 - 8)) / 6))) };
  const r = attempt(t, ATT[1]);
  // 999th: lies face-down where he lies today; fingers twitch
  if (r.landed) { const k = t - r.crashAt; return { st: { ...r.st, x: YOU_DOWN_X }, pose: addK(r.pose, { hN: [k > 8 ? Math.sin(k * 0.9) * 4 : 0, 0] }) }; }
  return { st: { ...r.st, x: r.st.x - (ATT[1].x0 - 150 * S_F - YOU_DOWN_X) * clamp((t - ATT[1].t0) / 16) }, pose: r.pose };
};
export const FAIL_AT = [ATT[0].t0 + 16, ...GHOST_FALLS, ATT[1].t0 + 16];
const attemptCount = (t: number) => Math.round(keyed(t, [[FB[3], 1], [TL0, 1], [TL0 + 1.5, 2], [TL0 + 4.5, 60], [TL1, 998], [ATT[1].t0 + 14, 998], [ATT[1].t0 + 15, 999]], (u) => clamp(u)));
const CoffeeTable: React.FC<{ x: number }> = ({ x }) => (
  <g>
    <rect x={x - 110} y={FLOOR - 146} width={220} height={18} rx={4} fill="#3a3326" stroke="#5a5040" strokeWidth={2} />
    <path d={`M${x - 94} ${FLOOR - 128} L${x - 94} ${FLOOR} M${x + 94} ${FLOOR - 128} L${x + 94} ${FLOOR}`} stroke="#2e2820" strokeWidth={10} />
  </g>
);
/** the TV in 3/4 view: blue screen (blue = screen) with a little game on it while it is on */
const TV: React.FC<{ x: number; t: number; on: number }> = ({ x, t, on }) => {
  const sx = x - 70, top = FLOOR - 470, fl = 0.75 + 0.25 * Math.sin(t * 1.7) * Math.sin(t * 0.63);
  const scr = `M${sx} ${top + 20} L${sx + 150} ${top - 8} L${sx + 150} ${top + 214} L${sx} ${top + 222} Z`;
  return (
    <g>
      <rect x={x - 120} y={FLOOR - 150} width={240} height={150} rx={6} fill="#1d2029" stroke="#3a3f4c" strokeWidth={3} />
      <path d={`M${x + 4} ${FLOOR - 150} L${x + 4} ${top + 218}`} stroke="#2a2d36" strokeWidth={14} />
      <path d={`M${sx - 10} ${top + 10} L${sx + 160} ${top - 22} L${sx + 160} ${top + 226} L${sx - 10} ${top + 234} Z`} fill="#0b0c10" stroke="#3a3f4c" strokeWidth={3} />
      <path d={scr} fill={on > 0 ? mix("#0a1020", "#2a6cff", 0.85 * on * fl) : "#10131a"} />
      {on > 0 && (
        <g opacity={on}>
          {/* the game: a running blob, blocks, a score */}
          <rect x={sx + 22 + ((t * 6) % 100)} y={top + 140} width={20} height={20} fill="#ffffff" opacity={0.85} />
          {[0, 1, 2].map((k) => <rect key={k} x={sx + 20 + ((k * 52 - t * 4) % 130 + 130) % 130} y={top + 168} width={26} height={12} fill="#9fd0ff" opacity={0.8} />)}
          <rect x={sx + 20} y={top + 34} width={40} height={8} fill="#ffffff" opacity={0.7} />
          <path d={scr} fill="#ffffff" opacity={0.06 * Math.abs(Math.sin(t * 2.3))} />
        </g>
      )}
    </g>
  );
};
/** snack wrappers piling up on the floor and the table */
const Wrappers: React.FC<{ n: number }> = ({ n }) => (
  <g>
    {Array.from({ length: Math.floor(n) }, (_, k) => {
      const onTable = k % 3 === 2, x = TABLE_X - 120 + hash(k * 3.1) * (onTable ? 180 : 330) - (onTable ? -30 : 60), y = onTable ? FLOOR - 146 : FLOOR - 2 - (k > 6 ? 10 : 0);
      const w = 30 + 16 * hash(k * 7.7), rot = (hash(k * 5.3) - 0.5) * 60;
      return (
        <g key={k} transform={`translate(${x.toFixed(1)} ${(y - 9).toFixed(1)}) rotate(${rot.toFixed(1)})`}>
          <path d={`M${-w / 2} -9 L${w / 2} -12 L${w / 2 + 4} 8 L${-w / 2 - 2} 10 Z`} fill={k % 2 ? "#d9dde4" : "#b9bec8"} stroke="#5a606c" strokeWidth={2} />
          <path d={`M${-w / 2} -2 L${w / 2 + 2} -4 L${w / 2 + 3} 2 L${-w / 2 - 1} 4 Z`} fill={RED} opacity={0.9} />
        </g>
      );
    })}
  </g>
);
const Door: React.FC<{ x: number; t: number; open: number }> = ({ x, t, open }) => {
  const w = 230, h = 480, top = FLOOR - h;
  return (
    <g>
      <rect x={x - w / 2 - 14} y={top - 14} width={w + 28} height={h + 14} fill="#1a1d24" stroke="#3a3f4c" strokeWidth={4} />
      {open > 0 && <rect x={x - w / 2} y={top} width={w} height={h} fill="#e6eeff" opacity={0.9 * open} />}
      {open > 0 && <path d={`M${x - w / 2} ${FLOOR} L${x + w / 2} ${FLOOR} L${x + w / 2 + 420} ${FLOOR + 80} L${x - w / 2 - 160} ${FLOOR + 80} Z`} fill="#dfe8ff" opacity={0.35 * open} filter="url(#kt-b6)" />}
      {open > 0 && <rect x={x - w / 2 - 60} y={top - 60} width={w + 120} height={h + 60} fill="#dfe8ff" opacity={0.25 * open} filter="url(#kt-b16)" />}
      {/* the door leaf swings in (narrows) */}
      <path d={`M${x - w / 2} ${top} L${lerp(x + w / 2, x - w / 2 + 30, open)} ${top + 26 * open} L${lerp(x + w / 2, x - w / 2 + 30, open)} ${FLOOR - 26 * open} L${x - w / 2} ${FLOOR} Z`} fill="#2a2e38" stroke="#4a5060" strokeWidth={3} />
      {/* light leaking under the closed door */}
      {open <= 0 && <rect x={x - w / 2} y={FLOOR - 6} width={w} height={6} fill="#dfe8ff" opacity={0.5 + 0.1 * Math.sin(t)} />}
    </g>
  );
};

// ---------------------------------------------------------------- TALENT (casual) poses, facing right
const SOFA_SEAT = 104;
const LOUNGE = (a: number): KP => ({ hip: [0, -SOFA_SEAT], lean: -34 + Math.sin(a * 0.06) * 1.5, head: -8, hN: [-18, -96], hF: [-34, -86], eN: -1, eF: -1, fN: [178, -86], fF: [186, -80] });
const BRAG = (a: number): KP => ({ ...LOUNGE(a), hN: [118, -40 + Math.sin(a * 0.3) * 6], eN: 1, head: -4 });
const SNACK = (a: number): KP => {
  const c = 0.5 - 0.5 * Math.cos(((a - FB[1]) / 14) * Math.PI * 2);
  return { hip: [0, -SOFA_SEAT], lean: -16, head: 8 - c * 10, hN: [lerp(56, 30, c), lerp(74, -40, c)], hF: [50, 76], eN: 1, fN: [132, -4], fF: [150, 0] };
};
const DOZE = (a: number): KP => ({ hip: [0, -SOFA_SEAT], lean: -30, head: 40 + Math.sin(a * 0.1) * 3, hN: [40, 96], hF: [52, 90], fN: [134, -4], fF: [152, 0] });
/** gaming: slouched, controller in both hands at the chest, thumbs going, feet up on the table; laughing = shoulders bounce */
const laughK = (a: number) => Math.max(bump(a, FB[2] + 6, FB[2] + 24), bump(a, FB[2] + 32, FB[2] + 52));
const GAME = (a: number): KP => {
  const L = laughK(a), b = Math.abs(Math.sin(a * 0.95)) * L, th = Math.sin(a * 2.3);
  return { hip: [0, -SOFA_SEAT + 6], lean: -26 - b * 9, head: -2 - L * 16 + b * 5, hN: [62 + th * 2.5, 24 + b * 7], hF: [54 - th * 2.5, 30 + b * 7], eN: 1, eF: 1, fN: [178, -98], fF: [188, -92] };
};
const SPRAWL = (a: number): KP => ({ hip: [0, -SOFA_SEAT + 4], lean: -66 + Math.sin(a * 0.08) * 1.5, head: -16, hN: [-30, 50], hF: [40, 110], fN: [180, -70], fF: [170, -40] });
const talentFB = (t: number): { st: Placed; pose: KP } => {
  const st: Placed = { x: SOFA_X, y: FLOOR, s: S_F, face: 1 };
  if (t < FB[1]) return { st, pose: seqK(t, [{ a: FB[0], p: LOUNGE }, { a: FB[0] + 8, p: LOUNGE }, { a: FB[0] + 16, p: BRAG }, { a: FB[0] + 40, p: BRAG }, { a: FB[0] + 50, p: LOUNGE }]) };
  if (t < FB[2]) return { st, pose: t < FB[1] + 36 ? SNACK(t) : mixK(SNACK(FB[1] + 36), DOZE(t), ease.inOut(clamp((t - FB[1] - 36) / 8))) };
  if (t < FB[3]) return { st, pose: mixK(DOZE(FB[2]), GAME(t), ease.inOut(clamp((t - FB[2]) / 4))) };
  return { st, pose: mixK(GAME(FB[3]), SPRAWL(t), ease.inOut(clamp((t - FB[3]) / 5))) };
};

// ---------------------------------------------------------------- YOU (training) poses, facing right in local units
const SIT_UP = (): KP => ({ hip: [0, -22], lean: 14, head: 4, hN: [40, 96], hF: [20, 104], fN: [176, -10], fF: [166, -8] });
const KNEEL_RISE = (): KP => ({ hip: [-6, -110], lean: 18, head: 6, hN: [50, 70], hF: [20, 90], fN: [66, 0], fF: [-90, -4] });
/** taping: the near hand wraps tape round the far hand (k = 0), then tears it with his teeth (k = 1) */
const TAPE = (a: number, k: number): KP => {
  const w = (a - FB[0]) * 0.95, wrap: V = [78 + Math.cos(w) * 22, -2 + Math.sin(w) * 16];
  return { hip: [0, -186], lean: 8 + k * 4, head: lerp(26, -4, k), hN: [lerp(wrap[0], 26, k), lerp(wrap[1], -22, k)], hF: [lerp(84, 104, k), lerp(4, 20, k)], eN: 1, eF: 1, fN: [28, 0], fF: [-28, 0] };
};
/** exhausted: bent over, hands on the knees, chest heaving */
const HANDS_KNEES = (a: number): KP => { const h = Math.sin(a * 0.55); return { hip: [-14, -156 + h * 4], lean: 52 + h * 4, head: 22 - h * 6, hN: [26, 104 - h * 3], hF: [14, 108 - h * 3], eN: 1, eF: 1, fN: [36, 0], fF: [-30, 0] }; };
/** knuckle push-up: plank (up) / chest near the floor (down); arms shake more as he tires */
const PLANK = (a: number, d: number, shake: number): KP => {
  const j = Math.sin(a * 3.1) * shake, j2 = Math.cos(a * 2.7) * shake;
  return { hip: [-6, lerp(-74, -42, d)], lean: lerp(72, 82, d), head: -6 + j * 0.5, hN: [lerp(0, -4, d) + j, lerp(112, 56, d) + j2], hF: [lerp(-6, -10, d) - j, lerp(114, 58, d) - j2], eN: 1, eF: 1, fN: [-190, 0], fF: [-180, 0] };
};
/** jump rope: hops on the balls of the feet, wrists turning at the hips */
const ROPE_PER = 5.5;
const ROPE = (a: number): KP => {
  const h = Math.abs(Math.sin((Math.PI * a) / ROPE_PER)), w = (a / ROPE_PER) * Math.PI * 2;
  return { hip: [0, -182 - h * 14], lean: 4, head: 6, hN: [26 + Math.cos(w) * 6, 110 + Math.sin(w) * 6], hF: [16 - Math.cos(w) * 6, 112 - Math.sin(w) * 6], eN: 1, eF: 1, fN: [10, -h * 16], fF: [-10, -h * 16] };
};
const STUMBLE = (): KP => ({ hip: [20, -104], lean: 70, head: -12, hN: [40, 140], hF: [-62, 30], eN: 1, fN: [96, -8], fF: [-112, -34] });
const CROUCH = (): KP => ({ hip: [-8, -118], lean: 30, head: 0, hN: [50, 80], hF: [30, 90], fN: [44, 0], fF: [-44, 0] });

// ---- beat 1: the alarm, taping, out the door
const youBeat1 = (t: number): { st: Placed; pose: KP; tapeRoll?: boolean; op?: number } => {
  const base: Placed = { x: YOU_DOWN_X, y: FLOOR, s: S_F, face: -1 };
  const W0 = FB[0] + 49; // starts walking to the door
  if (t < W0) {
    const p = seqK(t, [
      { a: FB[0], p: LIE() }, { a: FB[0] + 4, p: LIE() },
      { a: FB[0] + 8, p: SIT_UP(), e: OUT }, // the alarm: he jumps up
      { a: FB[0] + 11, p: KNEEL_RISE() },
      { a: FB[0] + 14, p: POSES.stand() as KP, e: OUT },
      { a: FB[0] + 18, p: (q) => TAPE(q, 0) },
      { a: FB[0] + 38, p: (q) => TAPE(q, 0) },
      { a: FB[0] + 42, p: (q) => TAPE(q, 1) }, // tape to the teeth
      { a: FB[0] + 44, p: (q) => addK(TAPE(q, 1), { head: -14, hF: [16, 4] }), e: SNAP }, // tears it
      { a: FB[0] + 49, p: POSES.stand() as KP },
    ]);
    return { st: base, pose: p, tapeRoll: t >= FB[0] + 15 && t < FB[0] + 45 };
  }
  const x = lerp(YOU_DOWN_X, DOOR_X + 40, ease.in(clamp((t - W0) / (FB[1] - W0)))), dist = (YOU_DOWN_X - x) / S_F;
  return { st: { ...base, x }, pose: mixK(POSES.stand() as KP, walk(dist / (2 * STRIDE), 1.1) as KP, clamp((t - W0) / 3)), op: 1 - sm(FB[1] - 5, FB[1] - 1, t) };
};
const DOOR_OPEN = FB[0] + 46;

// ---- beat 2: the rain track (screen space inside panel B)
const TRK = { horizon: 1120, standTop: 1056, standBot: 1250, track: 1292, feet: 1610, x: 640, s: 1.3 };
const runSpeed = (t: number) => 54 * (1 - 0.72 * keyed(t, [[FB[1] + 26, 0], [FB[1] + 31, 1], [FB[1] + 37, 1], [FB[1] + 44, 0]]));
/** distance run (screen px) since the beat began */
export const runD = (t: number) => { const u = clamp(t, FB[1], FB[2]); let d = 0; for (let q = FB[1]; q < u; q += 0.5) d += runSpeed(q + 0.25) * Math.min(0.5, u - q); return d; };
const runPhase = (t: number) => runD(t) / (TRK.s * gaitLen(GAIT.sprint));
const sprintK = (t: number): KP => { const p = sprintP(runPhase(t), GAIT.sprint); return { hip: p.hip, lean: p.lean, head: p.head, hN: p.hN, hF: p.hF, fN: p.fN, fF: p.fF, eN: 1, eF: 1 }; };
const stumbleW = (t: number) => keyed(t, [[FB[1] + 26, 0], [FB[1] + 31, 1], [FB[1] + 36, 1], [FB[1] + 44, 0]]);
const trackYou = (t: number): { st: Placed; pose: KP } => ({ st: { x: TRK.x, y: TRK.feet, s: TRK.s, face: -1 }, pose: mixK(sprintK(t), STUMBLE(), stumbleW(t)) });
/** footfall times before t (a foot lands at every half cycle) */
const footfalls = (t: number) => { const out: number[] = []; let prev = Math.floor(runPhase(t) * 2); for (let q = t - 0.5; q > t - 16 && q > FB[1]; q -= 0.5) { const c = Math.floor(runPhase(q) * 2); if (c !== prev) out.push(q + 0.5); prev = c; } return out; };
const TrackWorld: React.FC<{ t: number }> = ({ t }) => {
  const D = runD(t), out: React.ReactNode[] = [];
  const wrap = (x: number, w: number) => ((x % w) + w) % w;
  out.push(<rect key="sky" x={0} y={PB.y0} width={1080} height={TRK.track - PB.y0} fill="url(#kf-sky)" />);
  // floodlight towers (far, slow)
  const towers = [0, 1, 2].map((i) => wrap(i * 720 + D * 0.12, 2160) - 360);
  towers.forEach((x, i) => out.push(
    <g key={`tw${i}`}>
      <path d={`M${x} ${PB.y0 + 150} L${x} ${TRK.standBot}`} stroke="#262b35" strokeWidth={10} />
      <circle cx={x} cy={PB.y0 + 144} r={190} fill="#e8f0ff" opacity={0.22} filter="url(#kt-b30)" />
      <circle cx={x} cy={PB.y0 + 144} r={70} fill="#f4f8ff" opacity={0.55} filter="url(#kt-b16)" />
      <rect x={x - 64} y={PB.y0 + 120} width={128} height={48} rx={6} fill="#1a1e26" />
      {[0, 1, 2, 3].map((k) => [0, 1].map((r) => <circle key={`${k}${r}`} cx={x - 45 + k * 30} cy={PB.y0 + 134 + r * 20} r={8} fill="#ffffff" />))}
      <path d={`M${x - 50} ${PB.y0 + 170} L${x + 50} ${PB.y0 + 170} L${x + 340} ${TRK.track + 200} L${x - 340} ${TRK.track + 200} Z`} fill="#dfe8ff" opacity={0.07} filter="url(#kt-b16)" />
    </g>,
  ));
  // empty stands (mid, parallax 0.4)
  out.push(<rect key="stb" x={0} y={TRK.standTop} width={1080} height={TRK.standBot - TRK.standTop} fill="#141820" />);
  for (let r = 0; r < 6; r++) {
    const y = TRK.standTop + 14 + r * 38, sz = 0.7 + r * 0.08, gap = 34 * sz, off = wrap(D * (0.32 + r * 0.025), gap);
    let d = "";
    for (let x = -gap + off; x < 1100; x += gap) d += `M${x.toFixed(1)} ${y} h${(gap * 0.66).toFixed(1)} v${(16 * sz).toFixed(1)} h${(-gap * 0.66).toFixed(1)} Z `;
    out.push(<path key={`row${r}`} d={d} fill="#252b36" stroke="#323a48" strokeWidth={1} />);
    out.push(<path key={`rl${r}`} d={`M0 ${y + 18 * sz} L1080 ${y + 18 * sz}`} stroke="#0e1117" strokeWidth={4} />);
  }
  // the wall + railing (parallax 0.75)
  out.push(<rect key="wall" x={0} y={TRK.standBot} width={1080} height={TRK.track - TRK.standBot} fill="#1b1f27" />);
  out.push(<path key="rail" d={`M0 ${TRK.standBot + 2} L1080 ${TRK.standBot + 2}`} stroke="#5a6272" strokeWidth={3} />);
  for (let k = 0; k < 10; k++) { const x = wrap(k * 130 + D * 0.75, 1300) - 110; out.push(<path key={`po${k}`} d={`M${x} ${TRK.standBot} L${x} ${TRK.track}`} stroke="#2c323e" strokeWidth={6} />); }
  // the wet track: lanes (perspective: nearer lines scroll faster), reflections, puddles
  out.push(<rect key="trk" x={0} y={TRK.track} width={1080} height={PB.y1 - TRK.track} fill="url(#kf-track)" />);
  const lanes = [1318, 1360, 1414, 1482, 1566, 1668];
  lanes.forEach((y, i) => {
    const f = 0.62 + (i / (lanes.length - 1)) * 0.55;
    out.push(<path key={`ln${i}`} d={`M0 ${y} L1080 ${y}`} stroke="#e8ecf2" strokeWidth={2 + i * 0.8} opacity={0.55} />);
    let d = ""; for (let x = wrap(D * f, 260) - 260; x < 1100; x += 260) d += `M${x.toFixed(1)} ${y + 3 + i} L${(x + 38 + i * 6).toFixed(1)} ${y + 3 + i} `;
    out.push(<path key={`lm${i}`} d={d} stroke="#e8ecf2" strokeWidth={3 + i} opacity={0.35} />);
  });
  towers.forEach((x, i) => out.push(<rect key={`rf${i}`} x={x - 40} y={TRK.track} width={80} height={PB.y1 - TRK.track} fill="url(#kf-refl)" opacity={0.5 + 0.15 * Math.sin(t * 0.9 + i)} filter="url(#kt-b6)" />));
  for (let k = 0; k < 6; k++) {
    const x = wrap(k * 300 + D, 1800) - 300, y = TRK.feet + (hash(k * 1.7) - 0.5) * 50, rx = 80 + 60 * hash(k * 3.3);
    out.push(<g key={`pd${k}`}><ellipse cx={x} cy={y} rx={rx} ry={rx * 0.14} fill="#2d3646" /><ellipse cx={x - rx * 0.2} cy={y - 2} rx={rx * 0.5} ry={rx * 0.05} fill="#dfe8ff" opacity={0.3} /></g>);
  }
  // his reflection on the wet track
  const y = trackYou(t);
  out.push(
    <g key="refl" opacity={0.2} filter="url(#kt-b6)" transform={`translate(0 ${2 * TRK.feet}) scale(1 -1)`}>
      <Fighter st={y.st} pose={y.pose} look={LOOK_YOU_TRAIN} t={t} />
    </g>,
  );
  return <g>{out}</g>;
};
/** splashes at each footfall + the hand touch in the stumble (screen space, drawn over him) */
const TrackFx: React.FC<{ t: number }> = ({ t }) => {
  const out: React.ReactNode[] = [], D = runD(t), y = trackYou(t);
  footfalls(t).slice(0, 3).forEach((tf, i) => {
    const u = t - tf, fx = TRK.x - 50 + (D - runD(tf));
    for (let k = 0; k < 9; k++) {
      const vx = (hash(tf * 3 + k) - 0.3) * 7, vy = 6 + 7 * hash(tf * 5 + k), g = 1.3;
      const px = fx + vx * u, py = TRK.feet - (vy * u - 0.5 * g * u * u);
      if (py > TRK.feet + 2) continue;
      out.push(<circle key={`d${i}_${k}`} cx={px} cy={py} r={3 + 2 * hash(k + tf)} fill="#e8f0ff" opacity={0.8 * (1 - u / 14)} />);
    }
    out.push(<ellipse key={`r${i}`} cx={fx} cy={TRK.feet + 4} rx={14 + u * 7} ry={3 + u * 1.2} fill="none" stroke="#dfe8ff" strokeWidth={2.5} opacity={0.7 * (1 - u / 14)} />);
  });
  // the stumble: the hand slaps the wet track
  const hs = FB[1] + 31, hu = t - hs;
  if (hu >= 0 && hu < 12) for (let k = 0; k < 12; k++) { const a = Math.PI * (0.1 + 0.8 * hash(k * 2.2)), v = 6 + 6 * hash(k); out.push(<circle key={`hs${k}`} cx={TRK.x - 220 + Math.cos(a) * v * hu} cy={TRK.feet - Math.sin(a) * v * hu + 0.6 * hu * hu} r={4} fill="#e8f0ff" opacity={1 - hu / 12} />); }
  // breath puffs from the mouth side (he runs left)
  const j = solveK(y.pose), hd = toWorld(y.st, j.hip, j.head);
  for (let k = 0; k < 3; k++) { const per = 10, u = ((t - FB[1] + (k * per) / 3) % per) / per; out.push(<circle key={`bp${k}`} cx={hd[0] - 46 + u * 120} cy={hd[1] + 18 - u * 16} r={10 + u * 34} fill="#e8eef8" opacity={0.5 * (1 - u)} filter="url(#kt-b6)" />); }
  // rain (blown back by the run), brighter in front of the floodlights
  for (let k = 0; k < 140; k++) {
    const sp = 60 + 30 * hash(k), yy = PB.y0 + ((t * sp + hash(k * 9.1) * 900) % 900), x0 = ((hash(k * 2.3) * 1300 + t * 9) % 1300) - 110;
    out.push(<path key={`rn${k}`} d={`M${x0} ${yy} L${x0 + 18} ${yy + 64}`} stroke="#dfe8ff" strokeWidth={k % 5 ? 2 : 3} opacity={k % 4 ? 0.3 : 0.55} />);
  }
  return <g>{out}</g>;
};

// ---- beat 3: the montage (world coords, a camera per cut)
const montage = (t: number): { st: Placed; pose: KP; ghosts?: { st: Placed; pose: KP; a: number }[] } => {
  const c = cutOf(t);
  if (c === 0) {
    // the heavy bag: real roundhouse kicks, then a blur of them
    const st: Placed = { x: BAG_X + 330, y: FLOOR, s: S_F, face: -1 };
    const kts = kickTimes(), lastReal = kts[kts.length - 1] + KICK_PER;
    const tgt: V = [(BAG_X + 50 - st.x) / -S_F, -230];
    const kick = (q: number): KP => {
      let k0 = kts[0];
      for (const k of kts) if (q >= k - 3) k0 = k;
      const u = q - k0;
      if (u < -3) return STANCE(0.5);
      if (u < 0) return mixK(STANCE(0.5), MAW_CH(), ease.inOut((u + 3) / 3));
      if (u < 3) return mixK(MAW_CH(), footTo(MAW_EXT(), "F", tgt), SNAP(u / 3));
      if (u < 6) return mixK(footTo(MAW_EXT(), "F", tgt), MAW_CH(), OUT((u - 3) / 3));
      return mixK(MAW_CH(), STANCE(0.5), ease.inOut((u - 6) / 3));
    };
    if (t < lastReal) return { st, pose: kick(t) };
    const ghosts = [0, 1, 2].map((i) => ({ st, pose: footTo(MAW_EXT(), "F", [tgt[0], tgt[1] + (i - 1) * 40]), a: 0.25 + 0.25 * Math.abs(Math.sin(t * 1.7 + i * 2)) }));
    const ph = ((t - lastReal) / 2.4) % 1;
    return { st, pose: ph < 0.5 ? mixK(MAW_CH(), footTo(MAW_EXT(), "F", tgt), ph * 2) : mixK(footTo(MAW_EXT(), "F", tgt), MAW_CH(), (ph - 0.5) * 2), ghosts };
  }
  if (c === 1) {
    const u = (t - CUTS[1]) / 7, d = Math.sin(Math.PI * (u % 1)) ** 1.4, shake = 1 + 5 * ((t - CUTS[1]) / 16);
    return { st: { x: PUSH_X, y: FLOOR, s: S_F, face: -1 }, pose: PLANK(t, d, shake) };
  }
  if (c === 2) return { st: { x: ROPE_X, y: FLOOR, s: S_F, face: -1 }, pose: ROPE(t) };
  // exhausted: hands on knees, collapses on his back, rolls up again
  const p = seqK(t, [
    { a: CUTS[3], p: HANDS_KNEES }, { a: CUTS[3] + 5, p: HANDS_KNEES },
    { a: CUTS[3] + 8, p: LIE(), e: ease.in }, // collapses
    { a: CUTS[3] + 10, p: LIE() },
    { a: CUTS[3] + 12, p: SIT_UP(), e: OUT }, // rolls up
    { a: CUTS[4], p: CROUCH() },
  ]);
  return { st: { x: YOU_DOWN_X, y: FLOOR, s: S_F, face: -1 }, pose: p };
};
const ropeCount = (t: number) => Math.round(keyed(t, [[CUTS[2], 1], [CUTS[3] - 1, 50000]], (u) => clamp(u * u * u)));
const pushCount = (t: number) => Math.round(keyed(t, [[CUTS[1], 1], [CUTS[1] + 4, 1], [CUTS[2] - 1, 10000]], (u) => clamp(u * u * u)));
const kickCount = (t: number) => Math.round(keyed(t, [[CUTS[0], 1], [kickTimes()[0] + 3, 1], [kickTimes()[1] + 3, 2], [CUTS[1] - 1, 100000]], (u) => clamp(u * u * u)));
export const dayCount = (t: number) => Math.max(1, Math.round(lin(t, [[FB[0] + 10, 1], [FB[1], 40], [FB[2], 120], [FB[3], 250], [FB[4] - 8, 365]])));

const youFB = (t: number): { st: Placed; pose: KP; ghosts?: { st: Placed; pose: KP; a: number }[]; hide?: boolean; op?: number; tapeRoll?: boolean } => {
  if (t < FB[1]) return youBeat1(t);
  if (t < FB[2]) return trackYou(t);
  if (t < FB[3]) return montage(t);
  return attemptState(t);
};

/** sweat: drops fall from his head every `per` frames and splash on the floor (world coords) */
const SweatDrips: React.FC<{ t: number; t0: number; t1: number; per: number; floor: number }> = ({ t, t0, t1, per, floor }) => {
  const out: React.ReactNode[] = [];
  for (let b = Math.max(t0, Math.floor((t - 20 - t0) / per) * per + t0); b <= Math.min(t, t1); b += per) {
    const f = youFB(b), j = solveK(f.pose), h = toWorld(f.st, j.hip, j.head), u = t - b;
    const x = h[0] + (hash(b) - 0.5) * 30, y0 = h[1] + 30, y = y0 + 0.5 * 2.4 * u * u;
    if (y < floor) out.push(<path key={`s${b}`} d={`M${x} ${y - 10} Q${x + 6} ${y + 4} ${x} ${y + 8} Q${x - 6} ${y + 4} ${x} ${y - 10} Z`} fill="#eaf4ff" opacity={0.9} />);
    else { const tu = u - Math.sqrt((2 * (floor - y0)) / 2.4); if (tu < 10) out.push(<ellipse key={`p${b}`} cx={x} cy={floor} rx={6 + tu * 4} ry={2 + tu} fill="none" stroke="#eaf4ff" strokeWidth={2} opacity={0.8 * (1 - tu / 10)} />); }
  }
  return <g>{out}</g>;
};

/** the world contents of a panel (empty arena + props + the figure) */
const PanelWorld: React.FC<{ t: number; which: "A" | "B" }> = ({ t, which }) => {
  const dust = which === "A" ? sm(FB[3], FB[3] + 50, t) : 0;
  const out: React.ReactNode[] = [];
  out.push(<rect key="bg" x={-2000} y={-2000} width={6000} height={6000} fill="#13151b" />);
  out.push(<Stands key="st" t={300} a={t} mir={false} focusX={0} />);
  out.push(<Barrier key="ba" t={300} a={t * 0.3} mir={false} />);
  out.push(<Tatami key="ta" t={t} focusX={which === "A" ? SOFA_X : YOU_DOWN_X} pool={0} gold={0} />);
  const cx = panelCam(which, t).c[0];
  const dark = which === "B" && t < FB[1]; // 5:00 AM: still dark
  out.push(<path key="wl" d={`M${cx - 30} ${FLOOR - 1500} L${cx + 30} ${FLOOR - 1500} L${cx + 520} ${FLOOR + 30} L${cx - 520} ${FLOOR + 30} Z`} fill="url(#ka-beam)" opacity={dark ? 0.2 : 0.85} filter="url(#kt-b16)" />);
  out.push(<ellipse key="wp" cx={cx} cy={FLOOR + 10} rx={700} ry={160} fill="url(#ka-pool)" opacity={dark ? 0.35 : 1} />);
  if (dark) out.push(<rect key="dk" x={-2000} y={-2000} width={6000} height={6000} fill="#04050a" opacity={0.55} />);
  if (which === "A") {
    const f = talentFB(t), prev = talentFB(t - 1.5);
    const tvOn = t >= FB[2] - 2 && t < FB[3] + 4 ? sm(FB[2] - 2, FB[2] + 2, t) * (1 - sm(FB[3], FB[3] + 4, t)) : 0;
    out.push(<TV key="tv" x={TV_X} t={t} on={tvOn} />);
    out.push(<SideTable key="tb" x={SIDE_X} />);
    out.push(<Sofa key="so" x={SOFA_X + 70} />);
    out.push(<CoffeeTable key="ct" x={TABLE_X} />);
    TROPHY_X.forEach((x, i) => out.push(<Trophy key={`tr${i}`} x={x} y={i >= 2 ? FLOOR - 200 : FLOOR} s={i >= 2 ? 0.9 : 1.1} dust={dust} t={t} shine={t < FB[1] ? 0.8 : 0} />));
    // the gold belt hanging over the sofa back
    out.push(<path key="belt" d={`M${SOFA_X - 60} ${FLOOR - 292} Q${SOFA_X} ${FLOOR - 250} ${SOFA_X + 60} ${FLOOR - 292} L${SOFA_X + 64} ${FLOOR - 230} M${SOFA_X - 60} ${FLOOR - 292} L${SOFA_X - 70} ${FLOOR - 220}`} stroke={mix(GOLD, "#7d7a70", dust)} strokeWidth={16} fill="none" strokeLinecap="round" />);
    out.push(<Wrappers key="wr" n={t < FB[1] ? 1 : 2 + 12 * sm(FB[1], FB[3] + 10, t)} />);
    out.push(<Fighter key="tf" st={f.st} pose={f.pose} look={LOOK_TALENT_CASUAL} t={t} vel={velOf(f.pose, prev.pose)} />);
    const j = solveK(f.pose);
    if (t >= FB[1] && t < FB[2]) { const lap = toWorld(f.st, j.hip, j.wF); out.push(<ChipsBag key="cb" at={[lap[0] + 10, lap[1] + 20]} rot={-10} />); }
    if (tvOn > 0) {
      // the controller in both hands + the TV's blue glow on him
      const a = toWorld(f.st, j.hip, j.wN), b = toWorld(f.st, j.hip, j.wF), m: V = [(a[0] + b[0]) / 2 + 10, (a[1] + b[1]) / 2];
      out.push(<g key="pad"><rect x={m[0] - 30} y={m[1] - 14} width={60} height={28} rx={13} fill="#14161c" stroke="#5a6272" strokeWidth={2.5} /><circle cx={m[0] + 14} cy={m[1] - 2} r={4} fill="#5aa8ff" /></g>);
      out.push(<ellipse key="glow" cx={TV_X - 260} cy={FLOOR - 300} rx={560} ry={320} fill="#2a6cff" opacity={0.28 * tvOn * (0.8 + 0.2 * Math.sin(t * 1.7))} filter="url(#kt-b30)" style={{ mixBlendMode: "screen" }} />);
    }
    if (t >= FB[1] && t < FB[1] + 36) {
      for (let k = 0; k < 6; k++) { const u = ((t - FB[1]) * 0.9 + k * 5) % 14; const m = toWorld(f.st, j.hip, j.head); out.push(<rect key={`cr${k}`} x={m[0] + 20 + k * 6} y={m[1] + 30 + u * u * 0.8} width={6} height={5} fill="#d8b860" opacity={1 - u / 14} />); }
    }
    if (dust > 0) {
      out.push(<Cobweb key="cw1" x={TROPHY_X[0] - 70} y={FLOOR - 180} s={1.4} p={dust} />);
      out.push(<Cobweb key="cw2" x={TROPHY_X[4] + 70} y={FLOOR - 380} s={1.4} p={dust} flip />);
      out.push(<Cobweb key="cw3" x={SOFA_X - 160} y={FLOOR - 300} s={1.8} p={sm(FB[3] + 10, FB[3] + 55, t)} />);
      out.push(<Cobweb key="cw4" x={TV_X + 90} y={FLOOR - 500} s={1.5} p={sm(FB[3] + 20, FB[3] + 60, t)} flip />);
      for (let k = 0; k < 24; k++) { const y = FLOOR - 600 + ((t * (0.8 + hash(k) * 1.2) + hash(k * 3) * 600) % 600); out.push(<circle key={`dm${k}`} cx={SOFA_X - 500 + hash(k * 7) * 1200} cy={y} r={2.5} fill="#cfcabd" opacity={0.4 * dust} />); }
    }
  } else {
    if (t < FB[1]) {
      out.push(<Door key="door" x={DOOR_X} t={t} open={sm(DOOR_OPEN, DOOR_OPEN + 5, t)} />);
      out.push(<Mat key="mat" x={YOU_DOWN_X - 60} />);
      out.push(<AlarmClock key="al" x={YOU_DOWN_X + 330} t={t} ring={t >= FB[0] + 2 && t < FB[0] + 20 ? 1 : 0} />);
    }
    if (t >= FB[2] && t < CUTS[1]) out.push(<HeavyBag key="hb" t={t} />);
    if (t >= CUTS[1] && t < CUTS[2]) {
      // the sweat puddle under his face grows
      const k = sm(CUTS[1], CUTS[2], t);
      out.push(<ellipse key="pud" cx={PUSH_X - 190} cy={FLOOR + 2} rx={20 + 70 * k} ry={5 + 12 * k} fill="#9fb4d8" opacity={0.35} />);
    }
    if (t >= FB[3]) out.push(<KickPad key="kp" />);
    const f = youFB(t), prev = youFB(t - 1.5);
    const tape = sm(FB[0] + 18, FB[3], t);
    if (f.ghosts) f.ghosts.forEach((g, i) => out.push(<Fighter key={`g${i}`} st={g.st} pose={g.pose} look={LOOK_YOU_TRAIN} t={t} ghost={{ color: "#cfdcff", a: g.a, w: 26 }} />));
    out.push(<Fighter key="yf" st={f.st} pose={f.pose} look={LOOK_YOU_TRAIN} t={t} vel={velOf(f.pose, prev.pose)} tape={t >= FB[2] ? tape : 0} op={(f.hide ? 0.35 : 1) * (f.op ?? 1)} />);
    const j = solveK(f.pose);
    if (f.tapeRoll) {
      const a = toWorld(f.st, j.hip, j.wN), b = toWorld(f.st, j.hip, j.wF);
      const wraps = Array.from({ length: 4 }, (_, q) => `M${b[0] - 18} ${b[1] - 14 + q * 9} L${b[0] + 18} ${b[1] - 8 + q * 9}`).join(" ");
      out.push(<g key="tape"><path d={wraps} stroke="#ffffff" strokeWidth={6} /><path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke="#ffffff" strokeWidth={10} /><circle cx={a[0]} cy={a[1]} r={24} fill="#f4f4f0" stroke="#3a3f4a" strokeWidth={5} /><circle cx={a[0]} cy={a[1]} r={10} fill="#3a3f4a" /></g>);
    }
    if (t >= FB[0] + 44 && t < FB[0] + 50) { const m = toWorld(f.st, j.hip, j.head); out.push(<path key="rip" d={`M${m[0] - 40} ${m[1] + 10} l-18 -10 m18 10 l-20 6 m20 -6 l-12 18`} stroke={WHITE} strokeWidth={4} opacity={1 - (t - FB[0] - 44) / 6} />); }
    // sweat: flying off each bag kick, dripping in the push-ups, dripping when spent
    if (t >= FB[2] && t < CUTS[1]) kickTimes().forEach((k, i) => { const u = t - (k + 3); if (u < 0 || u > 12) return; const m = toWorld(f.st, j.hip, j.head); for (let q = 0; q < 8; q++) out.push(<circle key={`sw${i}${q}`} cx={m[0] + (2 + 6 * hash(q + i)) * u} cy={m[1] - (4 * hash(q * 3)) * u + 0.6 * u * u} r={4} fill="#eaf4ff" opacity={1 - u / 12} />); });
    if (t >= CUTS[1] && t < CUTS[2]) out.push(<SweatDrips key="sd1" t={t} t0={CUTS[1]} t1={CUTS[2] - 1} per={2.5} floor={FLOOR} />);
    if (t >= CUTS[3] && t < CUTS[4]) out.push(<SweatDrips key="sd2" t={t} t0={CUTS[3]} t1={CUTS[3] + 6} per={2} floor={FLOOR} />);
    if (t >= FB[3]) out.push(<SweatDrips key="sd3" t={t} t0={FB[3]} t1={FB[4]} per={7} floor={FLOOR} />);
    if (t >= CUTS[2] && t < CUTS[3]) {
      // the rope: a blurred loop round him + the sharp arc where it is now
      const sh = toWorld(f.st, j.hip, j.sh), hp = toWorld(f.st, j.hip, j.hip), cxr = (sh[0] + hp[0]) / 2, w = (t / ROPE_PER) * Math.PI * 2;
      const top = sh[1] - 170, bot = FLOOR + 4, rx = 130;
      out.push(<ellipse key="ropeb" cx={cxr} cy={(top + bot) / 2} rx={rx} ry={(bot - top) / 2} fill="none" stroke="#e8edf6" strokeWidth={10} opacity={0.22} filter="url(#kt-b6)" />);
      const ang = w % (Math.PI * 2), py = (top + bot) / 2 - Math.cos(ang) * (bot - top) / 2;
      out.push(<path key="ropes" d={`M${cxr - rx * 0.7} ${hp[1] + 20} Q${cxr} ${py + (py > hp[1] ? 20 : -20)} ${cxr + rx * 0.7} ${hp[1] + 20}`} stroke="#f4f6fa" strokeWidth={4} fill="none" opacity={0.9} />);
    }
    // a red FAIL stamp at every fall
    FAIL_AT.forEach((fa, i) => {
      const u = t - fa; if (u < 0 || u > 8) return;
      const k = ease.back(clamp(u / 4)), op = 1 - sm(5, 8, u);
      const last = i === FAIL_AT.length - 1, px = last ? YOU_DOWN_X + 260 : YOU_DOWN_X - 200 + (i % 3) * 90, py = last ? FLOOR - 330 : FLOOR - 430 - (i % 2) * 70;
      out.push(<g key={`fail${i}`} opacity={op} transform={`translate(${px} ${py}) rotate(-8) scale(${k})`}><rect x={-150} y={-62} width={300} height={110} rx={10} fill="none" stroke={RED} strokeWidth={10} /><text x={0} y={30} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontSize={96} letterSpacing={6} fill={RED}>FAIL</text></g>);
    });
  }
  return <g>{out}</g>;
};

/** YOU's head on screen (panel B), whichever world the beat uses */
const youHeadScreen = (t: number): V => {
  const f = youFB(t), j = solveK(f.pose), h = toWorld(f.st, j.hip, j.head);
  return t >= FB[1] && t < FB[2] ? h : toPanel(panelCam("B", t), h);
};

/** both panels + their labels, clocks, counters and bubbles. open = 0..1 (the split opening), close = 0..1 (the bottom
 *  panel grows into the full present at the end) */
export const FlashPanels: React.FC<{ t: number; open: number; close: number }> = ({ t, open, close }) => {
  const camA = panelCam("A", t), camB = panelCam("B", t);
  const mid = (PA.y1 + PB.y0) / 2;
  const aY0 = lerp(mid, PA.y0, open), aY1 = lerp(mid, PA.y1, open);
  const bY0 = lerp(mid, PB.y0, open), bY1 = lerp(mid, PB.y1, open);
  const shift = close * 700;
  const ta = talentFB(t), jt = solveK(ta.pose);
  const tHead = toPanel(camA, toWorld(ta.st, jt.hip, jt.head));
  const yHead = youHeadScreen(t);
  const onTrack = t >= FB[1] && t < FB[2];
  // beat changes + montage cuts: a soft flash (time-lapse), never a black card
  const blink = Math.max(...FB.slice(1, 4).map((f) => (t >= f - 2 && t < f + 6 ? 1 - Math.abs(t - f - 1) / 5 : 0)), ...CUTS.slice(1, 4).map((f) => (t >= f - 1 && t < f + 3 ? 0.8 * (1 - Math.abs(t - f) / 3) : 0)));
  const counter = (() => {
    if (onTrack) return { label: "LAP", v: Math.max(1, Math.round(lin(t, [[FB[1] + 2, 1], [FB[2] - 2, 40]]))) };
    if (t >= FB[2] && t < FB[3]) { const c = cutOf(t); if (c === 0) return { label: "KICKS", v: kickCount(t) }; if (c === 1) return { label: "PUSH-UPS", v: pushCount(t) }; if (c === 2) return { label: "JUMPS", v: ropeCount(t) }; return null; }
    if (t >= FB[3]) return { label: "ATTEMPT", v: attemptCount(t) };
    return null;
  })();
  return (
    <g>
      <defs>
        <clipPath id="kf-a"><rect x={0} y={aY0 - shift} width={1080} height={Math.max(0, aY1 - aY0)} /></clipPath>
        <clipPath id="kf-b"><rect x={0} y={bY0} width={1080} height={Math.max(0, bY1 - bY0)} /></clipPath>
        <linearGradient id="kf-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#080a10" /><stop offset="100%" stopColor="#1b212c" /></linearGradient>
        <linearGradient id="kf-track" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#262b35" /><stop offset="100%" stopColor="#14171d" /></linearGradient>
        <linearGradient id="kf-refl" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#eef4ff" stopOpacity={0.55} /><stop offset="100%" stopColor="#eef4ff" stopOpacity={0} /></linearGradient>
      </defs>
      {close < 1 && (
        <g clipPath="url(#kf-a)">
          <g transform={`translate(0 ${-shift})`}>
            <g transform={camT(camA)}><PanelWorld t={t} which="A" /></g>
            <rect x={0} y={PA.y0} width={1080} height={PA.y1 - PA.y0} fill="#fff" opacity={0.25 * blink} />
            <g opacity={sm(FB[0] + 14, FB[0] + 18, t)}><WallClock x={78} y={PA.y0 + 58} h={11} label="11:00 AM" s={0.85} /></g>
            <NameTag at={[tHead[0], tHead[1] - 40]} text="TALENT" col="#c3c9d4" a={1} tag="5x CHAMPION" tagA={1} />
            <Bubble l={{ a: FB[0] + 12, b: FB[1] - 4, s: "I'M ALREADY THE {r:BEST.}" }} t={t} head={[tHead[0] + 40, tHead[1] - 10]} minY={PA.y0 + 8} fs={52} />
            {t >= FB[1] + 40 && t < FB[2] && <Zzz t={t - FB[1] - 40} at={[tHead[0] + 40, tHead[1] - 40]} />}
            {t >= FB[3] + 6 && <Zzz t={t - FB[3] - 6} at={[tHead[0] + 20, tHead[1] - 40]} />}
          </g>
        </g>
      )}
      <g clipPath="url(#kf-b)">
        {onTrack ? <g><TrackWorld t={t} /><Fighter st={trackYou(t).st} pose={trackYou(t).pose} look={LOOK_YOU_TRAIN} t={t} vel={velOf(trackYou(t).pose, trackYou(t - 1.5).pose)} /><TrackFx t={t} /></g> : <g transform={camT(camB)}><PanelWorld t={t} which="B" /></g>}
        <rect x={0} y={PB.y0} width={1080} height={PB.y1 - PB.y0} fill="#fff" opacity={0.25 * blink} />
        <g opacity={1 - close}>
          <g opacity={sm(FB[0] + 14, FB[0] + 18, t)}><WallClock x={92} y={PB.y0 + 70} h={5} label="5:00 AM" /></g>
          {counter && <Counter x={300} y={PB.y0 + 168} label={counter.label} value={fmt(counter.v)} op={1} fs={46} />}
          <NameTag at={[yHead[0], yHead[1] - 52]} text="YOU" col={WHITE} a={t < FB[3] + 30 && !(t >= FB[0] + 46 && t < FB[1]) ? 1 : 0} />
        </g>
      </g>
      {/* the divider */}
      {open > 0 && close < 1 && <rect x={0} y={lerp(mid, PA.y1, open) - shift * 0.02} width={1080} height={(PB.y0 - PA.y1) * open} fill="#000" />}
      {open > 0 && close < 1 && <rect x={0} y={mid - 1.5} width={1080 * open} height={3} fill={WHITE} opacity={0.5} />}
      <Thought l={{ a: ATT[1].t0 + 20, b: BEAT.back + 24, s: "{g:AGAIN.}" }} t={t} head={yHead} at={[yHead[0] + 120, yHead[1] - 170]} gold />
    </g>
  );
};
const WallClock: React.FC<{ x: number; y: number; h: number; label: string; s?: number }> = ({ x, y, h, label, s = 1 }) => {
  const ha = (h / 12) * Math.PI * 2;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`}>
      <circle cx={x} cy={y} r={44} fill="#0d0f14" stroke={WHITE} strokeWidth={5} />
      {Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * Math.PI * 2; return <circle key={k} cx={x + Math.sin(a) * 34} cy={y - Math.cos(a) * 34} r={2.5} fill={WHITE} />; })}
      <path d={`M${x} ${y} L${x + Math.sin(ha) * 20} ${y - Math.cos(ha) * 20}`} stroke={WHITE} strokeWidth={6} strokeLinecap="round" />
      <path d={`M${x} ${y} L${x} ${y - 32}`} stroke={WHITE} strokeWidth={4} strokeLinecap="round" />
      <text x={x + 64} y={y + 18} fontFamily={`Impact, ${SANS}`} fontSize={54} letterSpacing={2} fill={WHITE} stroke="#000" strokeWidth={8} paintOrder="stroke">{label}</text>
    </g>
  );
};
const Zzz: React.FC<{ t: number; at: V }> = ({ t, at }) => (
  <g>
    {[0, 1, 2].map((k) => {
      const u = ((t + k * 9) % 27) / 27;
      return <text key={k} x={at[0] + 20 + u * 60 + k * 10} y={at[1] - u * 120} fontFamily={`Impact, ${SANS}`} fontSize={34 + k * 10} fill={WHITE} stroke="#000" strokeWidth={5} paintOrder="stroke" opacity={Math.sin(Math.PI * u)}>z</text>;
    })}
  </g>
);
