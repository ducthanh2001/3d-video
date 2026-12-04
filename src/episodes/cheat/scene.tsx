// "THEY CHEATED. HE KEPT CLIMBING." — the one continuous scene: the camera path, the layers (world, holds, props, the
// figures sorted by depth, falling things, the POV hands + boot, the grade) and the screen layer (labels with live
// altitude meters, one bubble at a time, the top question, the captions, the DAY counter, the 300 M meter, heartbeat).
//
// TIMELINE (frames, 30 fps, 840; payback 604-684 in slow motion, story time tau = tl.ts)
//   0-12    POV up the cliff: YOU's two hands on the lip (red nails), TALENT's muddy boot at its apex, slams down on the right
//           hand at 4 (red burst + 5-frame red tint, image jolt 4-13); "STAY DOWN." 6-27
//   12-22   the camera flips down past his legs, looking out over the 300 m abyss (valley, river, woods, mist); "300 M" 17-40
//   29-38   pull out to the medium; LIFE swings in on his bosun chair 27-36, whistle 31, thumbs up 34, "FAIR." 32-60
//   41-100  the stomped hand lets go (pain shake), he swings on one arm; low angle up the wall: winches haul MONEY +
//           CONNECTIONS (from 46), TALENT climbs away; LIFE whistles + points at YOU 68, "FAIR." 70-98; regrab 74, mantle 86-100
//   100-176 climbs with his own safety rope; sits back on it 122; CONNECTIONS' knife 126, CUT 133, "OOPS." 135-166; YOU falls
//           3 m 133-155 and catches a small ledge
//   176-240 vertical stack: MONEY heaves a $ bag onto the loose rubble 176-186; rocks hit YOU's shoulder 198 / 211 / 224
//           (he flattens to the wall); MONEY laughs HA 196-240
//   240-330 time-lapse: DAY 1 -> 300, day/night sweeps, YOU strobing up 4 -> 60 M, blood on his hands and the holds; rock
//           hits 262 / 290
//   330-420 under the summit: TALENT on his cornice, "NOT TODAY." 336-368, kick wind-up 350, KICK 360 (the last big hold
//           falls), ONE FINGER 366; push-in on the finger 366-398; HA 368-392
//   420-549 orbit round him over the abyss; the trophy lifted 436; MONEY + CONNECTIONS lowered on one winch line for a
//           mocking selfie 474-490 (phone); LIFE's whistle 492, "TIME'S UP." 494-546; the finger slides
//   549-600 silence: the finger in the crack (sliding), heartbeat 553/569/584/596, he looks down: 300 days of holds glow
//           gold 556-600, coils 586-599
//   600     DROP: he explodes up (the film's one mild shake 600-616)
//   600-690 slow motion: lands on the summit ~648; the overloaded winch line SNAPS ~612, MONEY + CONNECTIONS fall into the
//           mud ledge, splash ~668; the cornice cracks and breaks ~626, TALENT falls, splash ~684; the trophy flies out of
//           his hands and LIFE catches it ~690
//   690-760 golden sunset on the summit: LIFE stunned, walks over, hands YOU the trophy ~726-738, "...FAIR." 730-760
//   760-790 "THEY CHEATED." 762-792 (YOU with the trophy, sunset)
//   790-818 sets the trophy down ~792, looks up: the taller cliff rises into the clouds 798-809, spits 805, grips 812;
//           "HE KEPT CLIMBING." 794-830; whip up 812-820 (cut under the blur)
//   820-840 POV pre-roll = frame 0: hands land on the lip ~826, the muddy boot rises to its apex at 840 = frame 0
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { Bubble } from "../youcan/ui";
import { fingerSlide, BOLT, HAND_R0, LEAP, LIFE_X, SNAP, connections, friend, life, money, talent, trophyAt, you } from "./actors";
import { Basis, CamK, V3, basis, lookAt, mixK, onScreen, proj, toCam } from "./cam";
import { FingerGrip, Boot, Breath, Burst, Chair, Cornice, Holds, Knife, Laughs, LastHold, MoneyBag, MudPool, Pebbles, Phone, PovHands, SafetyRope, SeatP, Splashes, Sweat, Throws, Thumb, Trophy, WhistlePuff, jointW } from "./fx";
import { Figure, Look, Pose, headOf, projFig } from "./rig";
import { CRIMP, DROP, FLAG, GOLD, RED, ROPE, SANS, SERIF, SUMMIT, T, TROPHY0, WHITE, capsW, dayAt, keyed, mix, sm, tau } from "./tl";
import { Light, Pedestal, Winch, World, boomTip, lightAt } from "./world";

// ================================================================= the camera path
const lag = (f: (t: number) => V, t: number, k = 4): V => { const a = f(t), b = f(t - k), c = f(t - 2 * k); return [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3]; };
const youHip = (t: number): V => you(t).pose.hip;
/** the POV (YOU's eyes, chin at the lip): u = frames from the loop point (frame 0 = u 0; the end pre-roll is u < 0) */
const POV_P: V3 = [-2.98, 0.07, -0.88], POV_T: V3 = [-2.95, 0.53, 0.04];
export const povCam = (u: number): CamK => {
  const dr = 0.004 * Math.sin(u * 0.21), base = lookAt([POV_P[0] + dr, POV_P[1] + dr * 0.5, POV_P[2]], POV_T, 860);
  if (u >= -10) return base;
  // the pre-roll: still tilting up out of the whip (looking at the hand rising onto the lip)
  const k = ease.out(clamp((u + 22) / 12));
  return mixK({ ...base, pitch: base.pitch + 34 }, base, k);
};
type Shot = { f: number; k: (t: number) => CamK; e?: (u: number) => number };
const fx = (k: CamK) => () => k;
const followMed = (t: number) => { const h = lag(youHip, t, 3); return lookAt([h[0] + 0.85, h[1] + 0.25, -3.9], [h[0] - 0.32, h[1] + 0.5, 0], 1250); };
const lapseCam = (t: number) => { const h = lag(youHip, Math.min(t, 330), 1); return lookAt([h[0] + 0.9, h[1] + 0.9, -6.8], [h[0] - 0.45, h[1] + 0.9, 0], 1300); };
const ORB_C: V3 = [-0.62, 68.55, -0.3];
const orbit = (t: number) => { const a = (lerp(-36, 30, ease.inOut((t - 420) / 129)) * Math.PI) / 180, R = 4.3; return lookAt([ORB_C[0] + R * Math.sin(a), ORB_C[1] - 0.7, ORB_C[2] - R * Math.cos(a)], [ORB_C[0], ORB_C[1] + 0.55, ORB_C[2]], 1050); };
const LEAP_CAM = lookAt([0.7, 66.1, -3.9], [-1.15, 69.3, 0.2], 1000);
const SHOTS: Shot[] = [
  { f: 0, k: (t) => povCam(t) },
  { f: T.tiltA, k: (t) => povCam(t), e: (u) => u },
  // 12-26: the camera flips down past his dangling legs to the abyss
  { f: 22, k: fx({ p: [-2.74, 0.1, -0.78], yaw: -112, pitch: 58, F: 820 }), e: (u) => ease.inOut(u) },
  { f: 29, k: fx({ p: [-2.74, 0.1, -0.8], yaw: -110, pitch: 60, F: 840 }), e: (u) => u },
  // 29-38: pulls out to the medium (TALENT grinding, LIFE swinging in)
  { f: T.pullB, k: fx(lookAt([-2.15, -0.25, -3.75], [-2.82, 0.12, 0], 1250)), e: (u) => ease.inOut(u) },
  { f: 45, k: fx(lookAt([-2.12, -0.24, -3.8], [-2.82, 0.12, 0], 1250)), e: (u) => u },
  // 45-58: down and looking up the wall: the winch lines climb to the summit, MONEY + CONNECTIONS rise
  { f: 58, k: fx(lookAt([-1.3, -2.3, -3.7], [-3.2, 4.6, 0], 1000)), e: (u) => ease.inOut(u) },
  { f: 96, k: fx(lookAt([-1.35, -2.2, -3.75], [-3.2, 4.9, 0], 1000)), e: (u) => u },
  // 96-176: follow YOU (the rope, the cut, the fall, the catch)
  { f: 114, k: followMed, e: (u) => ease.inOut(u) },
  { f: 122, k: followMed, e: (u) => u },
  { f: 130, k: fx(lookAt([-2.2, 3.1, -4.5], [-2.85, 3.0, 0], 1150)), e: (u) => ease.inOut(u) },
  { f: 140, k: fx(lookAt([-2.2, 3.0, -4.55], [-2.85, 2.9, 0], 1150)), e: (u) => u },
  { f: 158, k: fx(lookAt([-2.1, 1.7, -4.4], [-2.75, 2.0, 0], 1150)), e: (u) => ease.inOut(u) },
  { f: 172, k: fx(lookAt([-2.1, 1.75, -4.45], [-2.75, 2.1, 0], 1150)), e: (u) => u },
  // 176-240: the vertical stack: MONEY above, YOU below
  { f: 182, k: fx(lookAt([-2.15, 4.4, -5.6], [-3.05, 4.55, 0], 1200)), e: (u) => ease.inOut(u) },
  { f: T.lapse - 4, k: fx(lookAt([-2.15, 4.45, -5.7], [-3.05, 4.6, 0], 1200)), e: (u) => u },
  // 240-330: the time-lapse, following him up 56 m
  { f: T.lapse + 8, k: lapseCam, e: (u) => ease.inOut(u) },
  { f: 326, k: lapseCam, e: (u) => u },
  // 330-420: under the summit: TALENT on his cornice, the kick, one finger
  { f: 338, k: fx(lookAt([-0.02, 67.55, -3.7], [-0.86, 69.05, 0], 1250)), e: (u) => ease.inOut(u) },
  { f: 366, k: fx(lookAt([-0.06, 67.6, -3.6], [-0.86, 69.0, 0], 1255)), e: (u) => u },
  { f: 376, k: fx(lookAt([CRIMP[0] + 0.32, CRIMP[1] + 0.05, -0.7], [CRIMP[0], CRIMP[1] - 0.32, 0], 1200)), e: (u) => ease.out(u) },
  { f: 398, k: fx(lookAt([CRIMP[0] + 0.3, CRIMP[1] + 0.04, -0.64], [CRIMP[0], CRIMP[1] - 0.32, 0], 1250)), e: (u) => u },
  // 420-549: orbit round him hanging over the abyss
  { f: 420, k: (t) => orbit(Math.max(420, t)), e: (u) => ease.inOut(u) },
  { f: 549, k: orbit, e: (u) => u },
  // the silence: the finger, then down at the 300 days, then up again (the coil)
  { f: 558, k: fx(lookAt([CRIMP[0] + 0.3, CRIMP[1] + 0.02, -0.62], [CRIMP[0], CRIMP[1] - 0.3, 0], 1250)), e: (u) => ease.inOut(u) },
  { f: 566, k: fx(lookAt([CRIMP[0] + 0.27, CRIMP[1] + 0.0, -0.56], [CRIMP[0], CRIMP[1] - 0.3, 0], 1300)), e: (u) => u },
  { f: 582, k: fx({ p: [-0.2, 68.9, -2.4], yaw: -4, pitch: 60, F: 1000 }), e: (u) => ease.inOut(u) },
  { f: DROP - 4, k: fx(LEAP_CAM), e: (u) => ease.inOut(u) },
  { f: DROP, k: fx(LEAP_CAM), e: (u) => u },
  // the payback (slow motion): the leap, then pan down-left onto the mud ledge for the falls
  { f: 622, k: fx(lookAt([0.7, 66.2, -4.9], [-1.25, 69.4, 0.2], 980)), e: (u) => u },
  { f: 646, k: fx(lookAt([-1.25, 67.6, -8.4], [-3.0, 66.7, 0], 1150)), e: (u) => ease.inOut(u) },
  { f: 690, k: fx(lookAt([-1.3, 67.7, -8.5], [-3.0, 66.8, 0], 1150)), e: (u) => u },
  // 690-760: up on the summit in the sunset; LIFE hands over the trophy
  { f: 704, k: fx(lookAt([0.95, 71.35, -2.9], [-0.35, 70.95, 1.0], 1150)), e: (u) => ease.inOut(u) },
  { f: 758, k: fx(lookAt([0.9, 71.3, -2.75], [-0.38, 70.95, 1.0], 1180)), e: (u) => u },
  // 760-790: high on the edge: YOU with the trophy, the three in the mud below
  { f: 770, k: fx(lookAt([0.55, 70.75, -3.6], [-0.55, 71.55, 0.8], 1120)), e: (u) => ease.inOut(u) },
  { f: 790, k: fx(lookAt([0.5, 70.8, -3.4], [-0.55, 71.5, 0.8], 1150)), e: (u) => u },
  // 790-812: back level; he sets it down, looks up: the taller cliff rises into the clouds; he spits, grips
  { f: 798, k: fx(lookAt([0.35, 71.0, -3.1], [-0.6, 71.2, 1], 1100)), e: (u) => ease.inOut(u) },
  { f: 805, k: fx(lookAt([1.1, 69.6, -5.5], [-0.6, 80, 1.65], 820)), e: (u) => ease.inOut(u) },
  { f: 809, k: fx(lookAt([1.08, 69.6, -5.4], [-0.6, 80.5, 1.65], 830)), e: (u) => u },
  { f: 813, k: fx(lookAt([0.1, 71.4, -2.0], [-0.75, 74, 1.65], 980)), e: (u) => ease.inOut(u) },
  // 812-820: whip up following the hand (motion blur), cut under the blur into the POV pre-roll
  { f: 819.99, k: fx(lookAt([0.1, 71.4, -2.0], [-0.75, 90, 1.65], 980)), e: (u) => ease.in(u) },
  { f: 820, k: (t) => povCam(t - 840), e: () => 1 },
  { f: 840, k: (t) => povCam(t - 840), e: (u) => u },
];
export const camAt = (t: number): CamK => {
  if (t <= SHOTS[0].f) return SHOTS[0].k(t);
  for (let i = 1; i < SHOTS.length; i++) {
    const b = SHOTS[i];
    if (t < b.f) { const a = SHOTS[i - 1], u = (t - a.f) / (b.f - a.f); return mixK(a.k(t), b.k(t), (b.e ?? ease.inOut)(clamp(u))); }
  }
  return SHOTS[SHOTS.length - 1].k(t);
};
/** the film's ONE camera shake: the drop (mild, short) */
const shakeAt = (t: number): V => { const u = (t - DROP) / 16; if (u < 0 || u > 1) return [0, 0]; const a = 14 * (1 - u) * (1 - u); return [Math.sin(t * 2.9) * a, Math.cos(t * 3.7) * a * 0.7]; };
/** the stomp's impact: a hard jolt of the image (not the camera shake) */
const joltAt = (t: number): V => { const u = t >= 818 ? -1 : t - T.stomp; if (u < 0 || u > 9) return [0, 0]; return [6 * Math.sin(u * 2.1) * Math.exp(-u / 2.5), 44 * Math.exp(-u / 2.2) * Math.cos(u * 1.3)]; };
/** angular speed (deg / frame) -> vertical whip blur */
const whipBlur = (t: number) => {
  if (t < 1) return 0;
  const a = camAt(t), b = camAt(t - 1);
  if (Math.abs(a.p[1] - b.p[1]) > 20) return 18; // the cut under the whip
  const d = Math.abs(a.pitch - b.pitch) + 0.5 * Math.abs(a.yaw - b.yaw);
  return clamp((d - 2.2) * 2.6, 0, 26);
};

// ================================================================= words
type Line = { a: number; b: number; s: string; big?: boolean };
const SAY = {
  stay: { a: 6, b: 27, s: "STAY {r:DOWN}.", big: true } as Line,
  fair1: { a: 32, b: 60, s: "FAIR.", big: true } as Line,
  fair2: { a: 70, b: 98, s: "FAIR.", big: true } as Line,
  oops: { a: 135, b: 166, s: "OOPS.", big: true } as Line,
  notToday: { a: 336, b: 368, s: "NOT {r:TODAY}.", big: true } as Line,
  timesUp: { a: 494, b: 546, s: "{r:TIME'S UP}.", big: true } as Line,
  fair3: { a: 730, b: 760, s: "...{g:FAIR}.", big: true } as Line,
};
const CAPS: Line[] = [{ a: 762, b: 792, s: "THEY {r:CHEATED}." }, { a: 794, b: 830, s: "HE KEPT {g:CLIMBING}." }];
const parts = (s: string) => s.split(/(\{[rg]:[^}]+\})/).filter(Boolean).map((q) => (q.startsWith("{") ? { w: q.slice(3, -1), c: q[1] === "r" ? RED : GOLD } : { w: q, c: WHITE }));
const plain = (s: string) => parts(s).map((p) => p.w).join("");
const Caption: React.FC<{ t: number; l: Line; y: number }> = ({ t, l, y }) => {
  if (t < l.a || t > l.b) return null;
  const fs = Math.min(96, 990 / capsW(plain(l.s), 1)), op = sm(l.a, l.a + 5, t) * (1 - sm(l.b - 6, l.b, t));
  const pop = lerp(0.7, 1, clamp(1 - Math.exp(-(t - l.a) / 3) * Math.cos((t - l.a) * 0.5)));
  return (
    <g opacity={op} transform={`translate(540 ${y}) scale(${pop.toFixed(3)}) translate(-540 ${-y})`}>
      <text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={1} stroke="#000" strokeWidth={12} paintOrder="stroke">
        {parts(l.s).map((p, i) => <tspan key={i} fill={p.c}>{p.w}</tspan>)}
      </text>
    </g>
  );
};
const TopText: React.FC = () => {
  const l1 = "WHO REACHES THE TOP?", fs1 = Math.min(80, 990 / capsW(l1, 1));
  return (
    <g>
      <rect x={0} y={0} width={1080} height={320} fill="url(#ch-topfade)" />
      <text x={540} y={170} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs1} letterSpacing={0.5} fill={WHITE} stroke="#000" strokeWidth={11} paintOrder="stroke">{l1}</text>
    </g>
  );
};
const Label: React.FC<{ at: V; text: string; meter?: string; mcol?: string; a?: number; hero?: boolean; fs: number }> = ({ at, text, meter, mcol = "#fff", a = 1, hero, fs }) => {
  if (a < 0.02 || at[1] < 260 || at[1] > 1880 || at[0] < -60 || at[0] > 1140) return null;
  const w = capsW(text, fs) * 0.92, x = clamp(at[0], w / 2 + 16, 1064 - w / 2);
  const mfs = fs * 0.8, mw = meter ? capsW(meter, mfs) + 22 : 0, mx = clamp(at[0], mw / 2 + 16, 1064 - mw / 2);
  return (
    <g opacity={a}>
      <text x={x} y={at[1] - (meter ? mfs * 1.3 : 0)} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={2.2} fill={hero ? "#ffffff" : "#e2e2e6"} stroke="#000" strokeWidth={7} paintOrder="stroke">{text}</text>
      {meter && (
        <g>
          <rect x={mx - mw / 2} y={at[1] - mfs * 1.02} width={mw} height={mfs * 1.2} rx={mfs * 0.3} fill="#000" opacity={0.6} />
          <text x={mx} y={at[1] - mfs * 0.08} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={mfs} fill={mcol} letterSpacing={0.5}>{meter}</text>
        </g>
      )}
    </g>
  );
};

// ================================================================= the scene
type Fig = { key: string; pose: Pose; hero?: boolean; look?: Look; blood?: number; label?: string; meter?: string; mcol?: string; ghosts?: Pose[]; legsOnly?: boolean; op?: number };
export const CheatScene: React.FC<{ t: number; hud?: boolean; cam?: CamK; labels?: boolean; thumbYou?: number }> = ({ t, hud = true, cam, labels = true, thumbYou }) => {
  const C = cam ?? camAt(t);
  const B: Basis = basis(C, cam ? [0, 0] : shakeAt(t));
  const L: Light = lightAt(t);
  const jo = cam ? [0, 0] : joltAt(t);
  const blur = cam ? 0 : whipBlur(t);
  const s = tau(t);

  const Y = thumbYou !== undefined ? you(thumbYou) : you(t), Tl = talent(t), Mo = money(t), Co = connections(t), Li = life(t);
  const F0 = friend(0, t), F1 = friend(1, t);
  const pov = t < 31 || t >= 820;

  // ---- figures
  const figs: Fig[] = [];
  const yLabel = Y.alt >= 69.5 ? "70 M" : `${Math.max(0, Math.round(Y.alt))} M`;
  if (Y.show) figs.push({ key: "you", pose: Y.pose, hero: true, blood: Y.blood, label: "YOU", meter: t >= 40 ? yLabel : undefined, mcol: Y.alt >= 69.5 ? GOLD : "#fff", ghosts: Y.ghosts, legsOnly: Y.legsOnly });
  if (Tl.show) figs.push({ key: "tal", pose: Tl.pose, look: Tl.look, label: "TALENT", meter: t >= 40 && t < 818 ? `${Tl.alt} M` : undefined, mcol: Tl.alt < 65 && t > 640 ? RED : "#fff" });
  const mudM = (alt: number) => (t > 660 && alt <= 64 ? RED : "#fff");
  if (Mo.show) figs.push({ key: "mon", pose: Mo.pose, look: Mo.look, label: "MONEY", meter: t >= 40 ? `${Mo.alt} M` : undefined, mcol: mudM(Mo.alt) });
  if (Co.show) figs.push({ key: "con", pose: Co.pose, look: Co.look, label: "CONNECTIONS", meter: t >= 40 ? `${Co.alt} M` : undefined, mcol: mudM(Co.alt) });
  if (Li.show) figs.push({ key: "life", pose: Li.pose, look: { ref: true }, label: "LIFE" });
  if (F0.show && t > 240) figs.push({ key: "f0", pose: F0.pose });
  if (F1.show && t > 240) figs.push({ key: "f1", pose: F1.pose });
  const depth = (p: Pose) => toCam(B, [p.hip[0], p.hip[1], p.z ?? -0.3])[2];
  const sorted = figs.map((f) => ({ f, d: depth(f.pose) })).sort((a, b) => b.d - a.d);

  // ---- props
  const props: React.ReactNode[] = [];
  props.push(<Winch key="w0" B={B} L={L} x={ROPE.con} crank={F0.crank} />);
  props.push(<Winch key="w1" B={B} L={L} x={ROPE.mon} crank={F1.crank} />);
  props.push(<Pedestal key="ped" B={B} L={L} />);
  if (Mo.seat) props.push(<SeatP key="sm" B={B} L={L} {...Mo.seat} top={boomTip(ROPE.mon)} bags={t < T.bag - 10 ? 2 : 1} t={t} />);
  else if (t < 818 && s < SNAP) props.push(<SeatP key="sm2" B={B} L={L} ring={[ROPE.mon, SUMMIT - 0.2, ROPE.z]} plankY={SUMMIT - 1.2} x={ROPE.mon} z={ROPE.z} top={boomTip(ROPE.mon)} bags={1} t={t} />);
  if (Co.seat) props.push(<SeatP key="sc" B={B} L={L} {...Co.seat} top={boomTip(ROPE.con)} t={t} />);
  else if (t < 818) props.push(<SeatP key="sc2" B={B} L={L} ring={[ROPE.con, SUMMIT - 0.2, ROPE.z]} plankY={SUMMIT - 1.2} x={ROPE.con} z={ROPE.z} top={boomTip(ROPE.con)} t={t} />);
  if (Li.chair) props.push(<Chair key="ch" B={B} {...Li.chair} />);
  const front: React.ReactNode[] = [];
  front.push(<SafetyRope key="sr" B={B} t={t} harness={t < 230 ? jointW(Y.pose, "hip") : null} />);
  if (t > T.knife - 3 && t < T.cut + 15) front.push(<Knife key="kn" B={B} hand={jointW(Co.pose, "wL")} t={t} />);
  const youSh = (f: number): V3 => jointW(you(f).pose, "sh");
  front.push(<Throws key="th" B={B} L={L} t={t} moneyHand={t < T.bag ? jointW(Mo.pose, "wL") : null} youShoulder={youSh} />);
  if (t >= T.selfie + 12 && s < SNAP + 30 && t < 818) {
    const h = jointW(Mo.pose, "wL");
    const fall = s > SNAP ? s - SNAP : 0;
    front.push(<Phone key="ph" B={B} hand={[h[0], h[1] - 0.5 * 0.0109 * fall * fall * 0.2, h[2]]} dir={[0.55, 0.84]} />);
  }
  const tr = thumbYou !== undefined ? { p: ((): V3 => { const w = jointW(Y.pose, "wL"), v = jointW(Y.pose, "wR"); return [(w[0] + v[0]) / 2, (w[1] + v[1]) / 2 + 0.07, (w[2] + v[2]) / 2 - 0.05]; })(), spin: 0 } : trophyAt(t);
  if (tr) front.push(<Trophy key="tro" B={B} p={tr.p} spin={tr.spin} glow={t > 640 ? 1 : 0.4} />);
  if (t >= T.thumb && t < 60) front.push(<Thumb key="thb" B={B} hand={jointW(Li.pose, "wR")} />);

  // ---- POV: fingers + boot (frames 0-27, and the loop pre-roll 820-840)
  const u = t >= 818 ? t - 840 : t;
  const squash = u < T.stomp ? 0 : clamp((u - T.stomp) / 2);
  const land = t >= 818 ? ease.out(clamp((u + 18) / 6)) : 1;
  let pov3: React.ReactNode = null;
  if (pov || t < 46) {
    const tp = Tl.pose, J = projFig(B, tp).j;
    void J;
    const ank = jointW(tp, "wR"); void ank;
    const aR: V3 = [tp.fR[0], tp.fR[1], tp.zfR ?? -0.15];
    const toeA = (tp.tR ?? 0) * Math.PI / 180;
    const toe: V3 = [aR[0] + Math.cos(toeA) * 0.13, aR[1], aR[2] + 0.02];
    pov3 = (
      <g>
        {pov && (t < 15 || t >= 818) && <PovHands B={B} t={u} squash={squash} blood={squash} land={land} />}
        <Boot B={B} ank={aR} toe={toe} twist={u > T.stomp && u < 30 ? 0.12 * Math.sin((u - T.stomp) * 0.6) : 0} L={L} />
      </g>
    );
  }

  // ---- grade overlays
  const g = L.gold;

  // ---- screen layer
  const ui: React.ReactNode[] = [];
  const headS = (p: Pose) => headOf(B, p);
  if (labels) {
    for (const { f } of sorted) {
      if (!f.label) continue;
      if (pov && (f.key === "you" || f.key === "tal")) continue;
      const h = headS(f.pose);
      if (!h || !onScreen(h, 40)) continue;
      const fh = 1.8 * h[2];
      if (fh < 90 && !(t >= T.lapse && t < 330)) continue;
      const fs = clamp(fh * 0.07, 26, 44), kk = clamp(fh / 520, 0.5, 1.6);
      let hide = false;
      if (t >= 600 && t < 646 && f.key !== "you") hide = false;
      if (t > 760 && t < 818 && f.key !== "you" && f.key !== "life" && fh < 120) hide = true;
      const stag = t > 660 && t < 818 && f.key === "con" ? 70 * kk + fs : 0;
      ui.push(<Label key={`l${f.key}`} at={[h[0], h[1] - BNH(h[2]) - 30 * kk - stag]} text={f.label} meter={f.meter} mcol={f.mcol} hero={f.hero} fs={fs} a={hide ? 0 : 1} />);
    }
  }
  // POV tags: YOU at the fingers, TALENT by his leg
  if (pov && labels) {
    const hp = proj(B, [HAND_R0[0] - 0.14, 0.09, -0.4]);
    const tagA = t >= 818 ? sm(828, 834, t) : 1 - sm(14, 18, t);
    if (hp && tagA > 0.02) ui.push(<text key="youtag" x={clamp(hp[0], 80, 1000)} y={clamp(hp[1], 380, 1800)} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={54} letterSpacing={3} fill="#fff" stroke="#000" strokeWidth={8} paintOrder="stroke" opacity={tagA}>YOU</text>);
    const th = headS(Tl.pose), knee = proj(B, jointW(Tl.pose, "hip"));
    const tal = th && onScreen(th, -30) ? th : knee;
    const tA = t >= 818 ? sm(826, 832, t) : 1 - sm(14, 18, t);
    if (tal && tA > 0.02) ui.push(<Label key="taltag" at={[tal[0], Math.max(380, tal[1] - (th && onScreen(th, -30) ? 0.25 * th[2] : 0))]} text="TALENT" fs={46} a={tA} />);
  }
  // feelings
  const yh = headS(Y.pose);
  if (yh && !pov && 1.8 * yh[2] < 900) {
    const k = clamp((1.8 * yh[2]) / 520, 0.45, 1.6);
    const breathA = (t > 40 && t < 100) || (t > FALLS && t < 240) || (t > 366 && t < 549) ? 1 : t > 700 && t < 740 ? 1 : 0;
    if (breathA) ui.push(<Breath key="br" c={yh} k={k} t={t} seed={1} a={breathA} />);
    if ((t > 150 && t < 240) || (t > 380 && t < 600)) ui.push(<Sweat key="sw" c={yh} k={k} t={t} seed={3} a={0.9} />);
  }
  const mh = headS(Mo.pose);
  if (mh) ui.push(<Laughs key="ham" c={mh} k={clamp((1.8 * mh[2]) / 520, 0.5, 1.4)} t={t} t0={T.rock1 - 2} t1={236} seed={0} />);
  const th2 = headS(Tl.pose);
  if (th2 && t > 360 && t < 420) ui.push(<Laughs key="hat" c={th2} k={clamp((1.8 * th2[2]) / 520, 0.5, 1.4)} t={t} t0={368} t1={392} seed={4} />);
  if (Li.whistle > 0) { const lh = headS(Li.pose); if (lh) ui.push(<WhistlePuff key="wp" c={[lh[0] + (t > 400 ? 0.2 : -0.2) * lh[2], lh[1] + 0.03 * lh[2]]} k={clamp((1.8 * lh[2]) / 520, 0.5, 1.5)} a={Li.whistle} dir={t > 400 ? 1 : -1} />); }
  // bubbles (one at a time)
  const bubbleHead = (p: Pose): V => { const h = headS(p); if (!h) return [540, 900]; const fh = 1.8 * h[2], kk = clamp(fh / 520, 0.5, 1.6), fs = clamp(fh * 0.07, 26, 44); return [h[0], h[1] - BNH(h[2]) - 30 * kk - fs * 2.2 + 30]; };
  const talBubbleHead = (): V => { if (pov) { const th = headS(Tl.pose); return th && onScreen(th, 0) ? [th[0], th[1] - 40] : [700, 520]; } return bubbleHead(Tl.pose); };
  const bub = (l: Line, head: V, key: string) => (hud && t >= l.a && t <= l.b ? <Bubble key={key} l={l} t={t} head={head} minY={330} /> : null);
  ui.push(hud && t >= SAY.stay.a && t <= SAY.stay.b ? <Bubble key="b1" l={SAY.stay} t={t} head={talBubbleHead()} minY={330} box={pov ? [700, 600] : undefined} /> : null);
  ui.push(bub(SAY.fair1, bubbleHead(Li.pose), "b2"));
  ui.push(bub(SAY.fair2, bubbleHead(Li.pose), "b3"));
  ui.push(bub(SAY.oops, bubbleHead(Co.pose), "b4"));
  ui.push(bub(SAY.notToday, bubbleHead(Tl.pose), "b5"));
  ui.push(bub(SAY.timesUp, bubbleHead(Li.pose), "b6"));
  ui.push(bub(SAY.fair3, bubbleHead(Li.pose), "b7"));

  // the 300 M meter on the look-down
  const m300 = sm(17, 21, t) * (1 - sm(34, 40, t));
  if (m300 > 0.01 && !cam) {
    const a = proj(B, [-2.4, -2.1, -0.02]), b = proj(B, [-2.4, -300, -0.02]);
    if (a && b) {
      const mx = (a[0] + b[0]) / 2 + 40, my = lerp(a[1], b[1], 0.35);
      ui.push(
        <g key="m300" opacity={m300}>
          <path d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke={RED} strokeWidth={6} strokeDasharray="22 14" />
          <path d={`M${b[0] - 18} ${b[1] - 26}L${b[0]} ${b[1]}L${b[0] + 18} ${b[1] - 26}`} stroke={RED} strokeWidth={7} fill="none" />
          <text x={clamp(mx + 30, 60, 700)} y={clamp(my, 500, 1500)} textAnchor="start" fontFamily={SANS} fontWeight={900} fontSize={110} fill={RED} stroke="#000" strokeWidth={12} paintOrder="stroke">300 M</text>
        </g>,
      );
    }
  }
  // DAY counter (time-lapse)
  const dayA = sm(T.lapse, T.lapse + 6, t) * (1 - sm(T.lapseEnd, T.lapseEnd + 10, t));
  const tick = t >= T.lapse ? Math.exp(-((t - T.lapse) % 4) / 2) : 0;
  const red = (f: number) => (t >= f && t < f + 8 ? 1 - (t - f) / 8 : 0);
  const flash = t < 818 && t < T.stomp + 5 ? red(T.stomp) * 0.24 : 0;

  return (
    <g>
      <defs>
        <linearGradient id="ch-topfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0.62} /><stop offset="0.7" stopColor="#000" stopOpacity={0.22} /><stop offset="1" stopColor="#000" stopOpacity={0} /></linearGradient>
        <radialGradient id="ch-sunglow"><stop offset="0" stopColor="#ffe3a0" stopOpacity={0.95} /><stop offset="0.25" stopColor="#ffb860" stopOpacity={0.5} /><stop offset="1" stopColor="#ff9a40" stopOpacity={0} /></radialGradient>
        <radialGradient id="ch-heart" cx="50%" cy="50%" r="70%"><stop offset="55%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#3a0000" stopOpacity={0.9} /></radialGradient>
        <filter id="ch-b40" filterUnits="userSpaceOnUse" x={-20000} y={-20000} width={40000} height={40000}><feGaussianBlur stdDeviation={40} /></filter>
        {blur > 0.5 && <filter id="ch-whip" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation={`${(blur * 0.15).toFixed(1)} ${blur.toFixed(1)}`} /></filter>}
      </defs>
      <g transform={`translate(${jo[0].toFixed(1)} ${jo[1].toFixed(1)})`} filter={blur > 0.5 ? "url(#ch-whip)" : undefined}>
        <World B={B} L={L} t={t} o={{ wall2: sm(782, 802, t) * (t < 818 ? 1 : 0), bank: 1 - 0.55 * sm(782, 802, t) * (t < 818 ? 1 : 0) }} mid={<g><Holds B={B} L={L} t={t} /><MudPool B={B} L={L} t={t} /><Cornice B={B} L={L} t={t} /><LastHold B={B} L={L} t={t} /></g>} />
        {props}
        <Pebbles B={B} L={L} t={t} />
        {sorted.map(({ f }) => (
          <g key={f.key}>
            {f.ghosts?.map((gp, i) => <Figure key={i} B={B} p={gp} st={{ hero: f.hero, look: f.look, op: 0.22 - i * 0.08, blood: f.blood }} />)}
            {f.legsOnly ? <LegsOnly B={B} p={f.pose} /> : <Figure B={B} p={f.pose} st={{ hero: f.hero, look: f.look, blood: f.blood }} />}
          </g>
        ))}
        {front}
        <Splashes B={B} t={t} />
        {((t > 540 && t < 600) || (t > 366 && t < 420)) && <FingerGrip B={B} hand={jointW(Y.pose, "wR")} slide={fingerSlide(t)} t={t} />}
        {pov3}
        {t >= T.stomp && t < T.stomp + 7 && (() => { const c = proj(B, [HAND_R0[0], 0.03, -0.4]); return c ? <Burst c={c} r={170 * (0.6 + 0.4 * ((t - T.stomp) / 7))} a={1 - (t - T.stomp) / 7} col={RED} /> : null; })()}
        {g > 0.01 && <rect x={-100} y={-100} width={1280} height={2120} fill="#ffb760" opacity={0.1 * g} style={{ mixBlendMode: "soft-light" }} />}
      </g>
      {flash > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill={RED} opacity={flash} style={{ mixBlendMode: "screen" }} />}
      {hud && <HeartBeat t={t} />}
      {ui}
      {hud && dayA > 0.01 && (
        <g opacity={dayA}>
          <rect x={60} y={1360} width={420} height={130} rx={22} fill="#000" opacity={0.62} />
          <text x={270} y={1455} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={92 + 6 * tick} fill="#fff" letterSpacing={2}>DAY {dayAt(t)}</text>
        </g>
      )}
      {hud && <Caption t={t} l={CAPS[0]} y={440} />}
      {hud && <Caption t={t} l={CAPS[1]} y={440} />}
      {hud && <TopText />}
    </g>
  );
};
const FALLS = 155;
const BNH = (s: number) => 0.125 * s;
/** POV: only his dangling legs (the camera is his head) */
const LegsOnly: React.FC<{ B: Basis; p: Pose }> = ({ B, p }) => <Figure B={B} p={p} st={{ hero: true, legs: true }} />;
/** the silence: a heartbeat pulse at the frame edges */
const HB = [553, 569, 584, 596];
const HeartBeat: React.FC<{ t: number }> = ({ t }) => {
  if (t < 549 || t > 602) return null;
  const a = HB.reduce((m, h) => { const k = t - h; return Math.max(m, k >= 0 && k < 10 ? Math.exp(-k / 3) : 0, k >= 5 && k < 14 ? 0.7 * Math.exp(-(k - 5) / 3) : 0); }, 0);
  return <rect x={0} y={0} width={1080} height={1920} fill="url(#ch-heart)" opacity={0.35 + 0.5 * a} />;
};
export { LEAP, LIFE_X, BOLT, FLAG, TROPHY0, keyed, mix, MoneyBag };
