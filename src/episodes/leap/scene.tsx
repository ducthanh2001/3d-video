// "Take the leap. Keep walking." - the picture (900 frames, 30 fps). Timing lives in ./events.ts, the sets in ./sets.tsx.
//   0-210   the cliff edge: YOU runs and leaps into the fog, lands on a pillar nobody could see, walks one stone a day; WAITS stays.
//   210-420 the camp: three people waiting "when I'm ready / sure / when it clears"; the old man has waited 40 years (wall of tally marks).
//   420-608 the storm: three jumps, a slip, hanging by his fingers, no next stone, the same leap as day one.
//   608-736 the far side: he bursts out of the fog into the sunrise, shouts back.
//   736-900 the cliff again: WAITS lifts a foot, pulls it back, sits; one unbroken time-lapse to 40 YEARS.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { BONE, HIP_H, Hero, HeroLook, Joints, LOOK_GREY, LOOK_WHITE, POSES, Pose, STRIDE, mixPose as mixLin, run, walk } from "../../kit/hero";
import { EMOTE, act } from "../../kit/acting";
import { springF } from "../../kit/motion";
import { Cam, CamKey, Flash } from "../../kit/camera";
import { Dust } from "../../kit/fx";
import { Q, dayAt, yearsAt } from "./events";
import { Bolt, CampBack, CampFire, CliffSet, EDGE, Fog, GY, GoldSet, INK, LEDGE, Pillar, Rain, StormSky, TOP, Wisps } from "./sets";

const H = HIP_H, AR = BONE.uArm + BONE.fArm;
const GOLD = "#f2b640", RED = "#ff4b3e", WHITE = "#f4f4f2";
const COND = 'Impact, "Arial Narrow", "Segoe UI", sans-serif';
const SANS = '"Segoe UI", Arial, sans-serif';
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / Math.max(1e-6, b - a)));
const S = 0.95;
const RUN_TURN = (176 * 0.84) / 0.36; // root travel per turn of the run cycle
const FOG = "#c3cad0", NIGHT = "#18202a";
const WAIT_LOOK: HeroLook = { ...LOOK_GREY, body: "#7c8389", far: "#555b61" };
type Fig = { x: number; y: number; pose: Pose; flip?: boolean; air?: boolean };
/** hands travel on an arc around the shoulder (angle + reach), never in a straight line through it: no elbow whip when an arm goes from down to up */
const polar = (a: V, b: V, t: number): V => {
  const ra = Math.hypot(a[0], a[1]), rb = Math.hypot(b[0], b[1]);
  if (ra < 1 || rb < 1) return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const aa = Math.atan2(a[1], a[0]);
  let d = Math.atan2(b[1], b[0]) - aa;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  if (Math.abs(d) > 2.6) { const want = aa < 0 ? 1 : -1; if (Math.sign(d) !== want) d += want * 2 * Math.PI; } // a half-turn always passes in front of the body
  const r = lerp(ra, rb, t), an = aa + d * t;
  return [Math.cos(an) * r, Math.sin(an) * r];
};
const mixPose = (a: Pose, b: Pose, t: number): Pose => ({ ...mixLin(a, b, t), hN: polar(a.hN, b.hN, t), hF: polar(a.hF, b.hF, t) });

// ---------------------------------------------------------------- things carried
const pack = (j: Joints) => {
  const a = (Math.atan2(j.sh[0] - j.hip[0], -(j.sh[1] - j.hip[1])) * 180) / Math.PI;
  return <g transform={`translate(${j.sh[0]} ${j.sh[1]}) rotate(${a})`}><rect x={-50} y={4} width={36} height={80} rx={13} fill="#c9ccd0" stroke={INK} strokeWidth={3} /><rect x={-48} y={34} width={32} height={6} fill="#8b9096" /><rect x={-44} y={-8} width={24} height={16} rx={6} fill="#aeb2b7" stroke={INK} strokeWidth={2.5} /></g>;
};
const beard = (len: number) => (j: Joints) => len <= 1 ? null : (
  <path d={`M${j.head[0] - 4} ${j.head[1] + 20} Q${j.head[0] + 16} ${j.head[1] + 30} ${j.head[0] + 29} ${j.head[1] + 6} Q${j.head[0] + 30} ${j.head[1] + 24 + len * 0.6} ${j.head[0] + 14} ${j.head[1] + 26 + len} Q${j.head[0] + 2} ${j.head[1] + 22 + len * 0.6} ${j.head[0] - 4} ${j.head[1] + 20} Z`} fill="#f3f3ef" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
);
/** a hiking staff in the far hand: planted on the ground, or carried while running */
const staff = (planted: boolean) => (j: Joints) => planted
  ? <path d={`M${j.wF[0] - 2} ${j.wF[1] - 74} L${j.wF[0] + 8} 0`} stroke="#6b5843" strokeWidth={9} strokeLinecap="round" />
  : <path d={`M${j.wF[0] - 46} ${j.wF[1] - 62} L${j.wF[0] + 40} ${j.wF[1] + 54}`} stroke="#6b5843" strokeWidth={9} strokeLinecap="round" />;

// ---------------------------------------------------------------- poses
const PEER = (f: number): Pose => { const b = Math.sin(f * 0.16); return { hip: [0, -H + 5 + b * 1.6], lean: 9 + b, head: -5, hN: [46 + b * 3, 52], hF: [-14, AR - 14], fN: [20, 0], fF: [-18, 0] }; };
const HUNCH = (f: number): Pose => { const b = Math.sin(f * 0.2); return { hip: [0, -H + 12 + b * 1.5], lean: 18 + b, head: 16, hN: [48, -36 + b * 2], hF: [-10, AR - 22], fN: [22, 0], fF: [-20, 0] }; };
const LEAP_OFF: Pose = { hip: [0, -H - 4], lean: 18, head: -8, hN: [70, -44], hF: [-62, 40], fN: [64, -64], fF: [-84, -8], elbow: 1 };
const REACH_LAND: Pose = { hip: [0, -H + 8], lean: 10, head: 2, hN: [58, -16], hF: [-44, 14], fN: [42, -8], fF: [-12, -26] };
const STRIDE_AIR: Pose = { hip: [0, -H - 6], lean: 10, head: -6, hN: [58, -8], hF: [-52, 30], fN: [72, -30], fF: [-72, -18] };
const LANDING: Pose = { hip: [-8, -H + 18], lean: 14, head: 2, hN: [52, 38], hF: [-42, 58], fN: [38, 0], fF: [-52, -26] };
const LAND_DEEP: Pose = { hip: [0, -H + 62], lean: 26, head: 6, hN: [70, 66], hF: [-34, 88], fN: [30, 0], fF: [-28, 0] };
const BALANCE = (f: number): Pose => { const w = Math.sin(f * 0.9) * 8; return { hip: [w * 0.3, -H + 16], lean: 4 + w * 0.5, head: -4, hN: [92, -10 + w], hF: [-96, -6 - w], fN: [28, 0], fF: [-28, 0] }; };
const PROBE = (f: number): Pose => { const t = Math.sin(f * 1.7) * 2.5; return { hip: [-22, -H + 20], lean: -8, head: 14, hN: [70, 20 + t], hF: [-84, 0 - t], fN: [84 + t, 34], fF: [-26, 0] }; };
const STOP_SKID: Pose = { hip: [-26, -H + 24], lean: -16, head: -6, hN: [84, -30], hF: [70, 6], fN: [56, 0], fF: [-12, 0] };
const BROW: Pose = { hip: [8, -H + 4], lean: 12, head: -4, hN: [50, -78], hF: [-8, AR - 30], fN: [22, 0], fF: [-20, 0] };
const LISTEN: Pose = { hip: [4, -H + 2], lean: 8, head: -12, hN: [34, -84], hF: [-8, AR - 30], fN: [22, 0], fF: [-20, 0] };
const SIT_WAIT: Pose = { ...POSES.sit(64), lean: 6, head: 2, hN: [62, 62], hF: [70, 10] };
const SIT_OLD: Pose = { ...POSES.sit(64), hip: [0, -66], lean: 30, head: 30, hN: [78, 8], hF: [74, 2] };
const WARM = (f: number, ph: number): Pose => { const b = Math.sin(f * 0.07 + ph); return { ...POSES.sit(49), lean: 12 + b * 2, head: 10 + b * 2, hN: [88, 26 + b * 3], hF: [76, 34 - b * 3] }; };
const HUG: Pose = { ...POSES.hugKnees(), head: 36 };
const OLD_SIT = (f: number): Pose => { const b = Math.sin(f * 0.06); return { ...POSES.sit(49), lean: 20 + b, head: 22, hN: [64, 30], hF: [72, 12] }; };
const OLD_POINT: Pose = { ...POSES.sit(49), lean: 16, head: 4, hN: [AR - 12, 16], hF: [72, 12] };
const SHOCK: Pose = { hip: [-10, -H + 6], lean: -12, head: -10, hN: [30, 44], hF: [-46, 50], fN: [30, 0], fF: [-28, 0] };
const POINT_WALL: Pose = { hip: [0, -H + 2], lean: -6, head: -26, hN: [AR - 22, -74], hF: [-10, AR - 16], fN: [24, 0], fF: [-18, 0] };
const SEAT_LOOK: Pose = { hip: [4, -H + 14], lean: 16, head: 36, hN: [64, 84], hF: [-6, AR - 10], fN: [34, 0], fF: [-24, 0] };
const GRAB: Pose = { hip: [0, -H + 30], lean: 34, head: -22, hN: [96, -96], hF: [84, -100], fN: [-30, -10], fF: [-90, -30] };
const PULL: Pose = { hip: [0, 0], lean: 10, head: -26, hN: [16, -34], hF: [2, -30], fN: [36, 150], fF: [-24, 172], elbow: 1 };
const FLY: Pose = { hip: [0, -H - 10], lean: 30, head: -24, hN: [-60, 40], hF: [-78, 20], fN: [-40, -30], fF: [-96, -44] };
const SHOUT = (k: number): Pose => ({ hip: [6 * k, -H + 8], lean: 12 + 10 * k, head: -12, hN: [46, -58], hF: [36, -50], fN: [34, 0], fF: [-34, 0] });
const HOH: Pose = { ...EMOTE.handsOnHead(), elbow: 1 };
const TURN: Pose = { hip: [0, -H], lean: 0, head: 0, hN: [4, AR - 6], hF: [-4, AR - 6], fN: [6, 0], fF: [-6, 0] };

/** the body after a landing on frame L: squash for 3 frames, then spring back up to the rest pose */
const settle = (f: number, L: number, rest: (f: number) => Pose): Pose =>
  f < L + 3 ? mixPose(LANDING, LAND_DEEP, ease.out((f - L) / 3)) : mixPose(LAND_DEEP, rest(f), clamp(springF(f, L + 3, 0.6, 3.2)));
/** one hop between two stones, landing on frame L: crouch (from whatever `rest` is doing), push off, stride in the air. null outside [L-dur-5, L) */
const hopAt = (f: number, L: number, a: V, b: V, lift: number, dur: number, rest: (f: number) => Pose): Fig | null => {
  const t0 = L - dur;
  if (f < t0 - 5 || f >= L) return null;
  if (f < t0) return { x: a[0], y: a[1], pose: mixPose(rest(f), POSES.jumpLoad(), sm(t0 - 5, t0, f) * 0.85) };
  const t = (f - t0) / dur, from = mixPose(rest(t0), POSES.jumpLoad(), 0.85);
  const pose = t < 0.5 ? mixPose(from, STRIDE_AIR, ease.inOut(t / 0.5)) : mixPose(STRIDE_AIR, LANDING, ease.inOut((t - 0.5) / 0.5));
  return { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t) - 4 * lift * t * (1 - t), pose, air: true };
};

// ---------------------------------------------------------------- scene 1: the cliff edge
const P1X = [700, 880, 1030, 1236, 1410, 1585, 1760, 1935, 2110], P1T = [1196, 1234, 1168, 1210, 1190, 1226, 1180, 1214, 1196];
const P1 = P1X.map((x, i) => ({ x, top: P1T[i], w: i === 3 ? 96 : 110 }));
const p1At = (i: number): V => [P1[i].x + (i === 3 ? 26 : 0), P1[i].top + 2]; // the third landing is on the far lip
const TAKEOFF_X = EDGE - 8;
const HOP_LIFT = [40, 66, 52];
/** the near miss: toes on the lip, body tipping forward, both arms windmilling, then steady */
const TEETER = (f: number): Pose => {
  // the arms circle backwards once (front, up, back, down) and slow to a stop where the rest pose has them
  const t = Math.max(0, f - Q.teeter[0]), d = Math.exp(-t / 10), turn = 2 * Math.PI * (1 - Math.exp(-t / 6)), r = Math.min(1, t / 3);
  const aN = 0.63 - turn, aF = 2.2 - turn, rN = lerp(64, 110, r), rF = lerp(72, 100, r); // starts where the landing pose has the hands
  return { hip: [6 * d, -H + 18], lean: 6 + 26 * d * Math.cos(t * 0.42), head: 18 * d, hN: [Math.cos(aN) * rN, Math.sin(aN) * rN], hF: [Math.cos(aF) * rF, Math.sin(aF) * rF], fN: [22, 0], fF: [-40, -26 * d] };
};
const runUp = (x: number) => run(x / RUN_TURN + 0.847); // phase chosen so the takeoff frame already has the near knee up, the far leg pushing
const you1 = (f: number): Fig => {
  if (f < Q.takeoff) { const x = TAKEOFF_X - 13 * (Q.takeoff - f); return { x, y: TOP, pose: runUp(x) }; }
  if (f < Q.land) {
    const t = (f - Q.takeoff) / (Q.land - Q.takeoff), b = p1At(0);
    const air = t < 0.45 ? mixPose(LEAP_OFF, POSES.tuck(), ease.inOut(t / 0.45)) : mixPose(POSES.tuck(), REACH_LAND, ease.inOut((t - 0.45) / 0.55));
    return { x: lerp(TAKEOFF_X, b[0], t), y: lerp(TOP, b[1], t) - 4 * 118 * t * (1 - t), pose: mixPose(runUp(TAKEOFF_X), air, clamp((f - Q.takeoff + 1) / 3)), air: true };
  }
  for (let i = 0; i < Q.hops.length; i++) {
    const rest = i === 0 ? PEER : (g: number) => settle(g, Q.hops[i - 1], PEER);
    const r = hopAt(f, Q.hops[i], p1At(i), p1At(i + 1), HOP_LIFT[i], 10, rest); if (r) return r;
  }
  const n = Q.hops.filter((h) => f >= h).length, p = p1At(n);
  if (n === Q.hops.length && f < Q.teeter[1]) return { x: p[0], y: p[1], pose: (() => { const tp = TEETER(f), body = mixLin(settle(f, Q.teeter[0], PEER), tp, sm(Q.teeter[0], Q.teeter[0] + 4, f)); return mixPose({ ...body, hN: tp.hN, hF: tp.hF }, PEER(f), sm(Q.teeter[1] - 12, Q.teeter[1], f)); })() };
  if (n > 0) return { x: p[0], y: p[1], pose: n === Q.hops.length ? PEER(f) : settle(f, Q.hops[n - 1], PEER) };
  if (f < Q.land + 23) {
    const pose = f < Q.land + 6 ? mixPose(REACH_LAND, LAND_DEEP, ease.out((f - Q.land) / 4)) : f < Q.land + 16 ? mixPose(LAND_DEEP, BALANCE(f), clamp(springF(f, Q.land + 6, 0.6, 2.6))) : mixPose(BALANCE(f), PEER(f), sm(Q.land + 16, Q.land + 23, f));
    return { x: p[0], y: p[1], pose };
  }
  return { x: p[0], y: p[1], pose: PEER(f) };
};
const waits1 = (f: number): Fig & { planted: boolean } => {
  if (f < 26) { const x = 30 + 9.6 * f, r = run(x / RUN_TURN + 0.1); return { x, y: TOP, pose: { ...r, hN: [AR - 8, -26], head: -12 }, planted: false }; }
  if (f < 38) return { x: 280 + 22 * ease.out((f - 26) / 12), y: TOP, pose: mixPose({ ...run(280 / RUN_TURN + 0.1), hN: [AR - 8, -26] }, STOP_SKID, ease.out((f - 26) / 5)), planted: false };
  if (f < 74) return { x: 302, y: TOP, pose: mixPose(STOP_SKID, HOH, clamp(springF(f, 38, 0.7, 2.4))), planted: true };
  if (f < 90) { const x = lerp(302, 356, (f - 74) / 16); return { x, y: TOP, pose: mixPose(HOH, walk((x - 302) / (2 * STRIDE), 0.7), sm(74, 84, f)), planted: true }; }
  if (f < Q.waitsSit[0]) return { x: 356, y: TOP, pose: mixPose(walk(54 / (2 * STRIDE), 0.7), { ...BROW, lean: BROW.lean + Math.sin(f * 0.1) * 2 }, sm(90, 98, f)), planted: true };
  const back = Q.waitsSit[0] + 20;
  if (f < back) { const x = lerp(356, 200, sm(Q.waitsSit[0], back, f)); return { x, y: TOP, pose: mixPose(BROW, walk((x - 356) / (2 * STRIDE), 0.8), sm(Q.waitsSit[0], Q.waitsSit[0] + 9, f)), planted: true }; }
  return { x: lerp(200, 190, sm(back, Q.waitsSit[1], f)), y: TOP, pose: mixPose(walk((200 - 356) / (2 * STRIDE), 0.8), SIT_WAIT, sm(back, Q.waitsSit[1], f)), planted: true };
};
const cam1 = (): CamKey[] => [
  { f: 0, x: 300, y: 985, z: 1.42 }, { f: Q.takeoff, x: 450, y: 975, z: 1.42, e: "linear" }, { f: Q.land, x: 670, y: 1020, z: 1.36, e: "out" },
  { f: 62, x: 720, y: 1020, z: 1.4 }, { f: 92, x: 880, y: 1030, z: 1.36 }, { f: Q.hops[2], x: 1170, y: 1010, z: 1.5, e: "inOut" }, { f: Q.reveal[0], x: 1210, y: 1020, z: 1.48 },
  { f: Q.reveal[1], x: 1370, y: 1790, z: 0.47, e: "inOut" }, { f: Q.camp, x: 1450, y: 1810, z: 0.45, e: "linear" },
];
const Label: React.FC<{ x: number; y: number; s: string; white?: boolean; a?: number }> = ({ x, y, s, white, a = 1 }) => a <= 0.01 ? null : (
  <text x={x} y={y} opacity={a} textAnchor="middle" fontFamily={COND} fontSize={38} letterSpacing={3} fill={white ? WHITE : "#d5dade"} stroke="#000" strokeWidth={8} paintOrder="stroke">{s}</text>
);
const Bubble: React.FC<{ f: number; a: number; b: number; at: V; tip: V; s: string; fs?: number; think?: boolean }> = ({ f, a, b, at, tip, s, fs = 30, think }) => {
  if (f < a || f > b) return null;
  const w = s.length * fs * 0.56 + 44, h = fs * 1.7;
  const op = sm(a, a + 3, f) * (1 - sm(b - 6, b, f)), pop = ease.back(clamp((f - a) / 8));
  return (
    <g opacity={op} transform={`translate(${tip[0]} ${tip[1]}) scale(${pop.toFixed(3)}) translate(${-tip[0]} ${-tip[1]})`}>
      {think
        ? [0.3, 0.6, 0.85].map((q, i) => <circle key={i} cx={lerp(at[0], tip[0], q)} cy={lerp(at[1] + h / 2, tip[1], q)} r={9 - i * 2.5} fill="#fff" stroke={INK} strokeWidth={3} />)
        : <path d={`M${at[0] - 14} ${at[1] + h / 2 - 2} L${tip[0]} ${tip[1]} L${at[0] + 14} ${at[1] + h / 2 - 2} Z`} fill="#fff" stroke={INK} strokeWidth={3} strokeLinejoin="round" />}
      <rect x={at[0] - w / 2} y={at[1] - h / 2} width={w} height={h} rx={think ? h / 2 : 18} fill="#fff" stroke={INK} strokeWidth={3} />
      {!think && <path d={`M${at[0] - 12} ${at[1] + h / 2 - 3} L${at[0] + 12} ${at[1] + h / 2 - 3}`} stroke="#fff" strokeWidth={6} />}
      <text x={at[0]} y={at[1] + fs * 0.36} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} fill={INK}>{s}</text>
    </g>
  );
};
const Scene1: React.FC<{ f: number }> = ({ f }) => {
  const y = you1(f), w = waits1(f);
  const thin = sm(Q.reveal[0] + 8, Q.reveal[1] - 10, f);
  const landK = Q.hops.filter((h) => f >= h && f < h + 14);
  return (
    <Cam f={f} keys={cam1()} kicks={[{ f: Q.land, amp: 12, dur: 10 }]} drift={3} blur={0.35}>
      <CliffSet f={f} />
      {P1.map((p, i) => <Pillar key={i} x={p.x} top={p.top} w={p.w} seed={i + 1} />)}
      <Hero x={w.x} y={w.y} pose={w.pose} s={S} look={WAIT_LOOK} hold={staff(w.planted)} />
      <Fog color={FOG} a={lerp(0.95, 0.3, thin)} hole={[y.x + 30, y.y - 150]} r={lerp(345, 520, thin)} x0={EDGE - 30} ramp={230} />
      <Wisps f={f} x={EDGE} y={TOP - 500} w={3200} h={900} n={8} a={0.3} seed={2} />
      {f >= Q.land && f < Q.land + 30 && <Dust f={f} f0={Q.land} at={[y.x, y.y]} n={12} seed={4} />}
      {landK.map((h) => <Dust key={h} f={f} f0={h} at={[y.x, y.y]} n={6} seed={h} />)}
      {f >= Q.teeter[0] && f < Q.teeter[0] + 34 && [0, 1, 2, 3].map((i) => { const t = f - Q.teeter[0] - i * 2; return t < 0 ? null : <circle key={i} cx={P1[3].x + 52 + i * 7} cy={P1[3].top + 4 + 1.1 * t * t} r={4.4 - i * 0.6} fill="#6d757d" stroke={INK} strokeWidth={1.5} opacity={clamp(1 - t / 30)} />; })}
      <Hero x={y.x} y={y.y} pose={y.pose} s={S} behind={pack} shadow={y.air ? 0 : 0.35} />
      <Label x={y.x} y={y.y - 400} s="YOU" white a={sm(2, 8, f) * (1 - sm(Q.reveal[0], Q.reveal[0] + 10, f))} />
      <Label x={w.x} y={w.y - (f > Q.waitsSit[1] ? 330 : 400)} s="WAITS" a={sm(2, 8, f) * (1 - sm(28, 36, f)) + sm(Q.reveal[1] - 24, Q.reveal[1] - 12, f)} />
      <Bubble f={f} a={Q.stopSay[0]} b={Q.stopSay[1]} at={[w.x + 170, TOP - 500]} tip={[w.x + 50, TOP - 400]} s="STOP. There's no path." fs={40} />
    </Cam>
  );
};

// ---------------------------------------------------------------- scene 2: the camp
const you2 = (f: number): Fig => {
  const L = Q.campHop;
  const hop = hopAt(f, L, [-80, LEDGE + 14], [112, LEDGE], 50, 10, PEER);
  if (hop) return hop;
  if (f < L) return { x: -80, y: LEDGE + 14, pose: PEER(f) };
  const landed = (g: number) => settle(g, L, PEER);
  if (f < Q.enter[0]) return { x: 112, y: LEDGE, pose: landed(f) };
  if (f < Q.enter[1]) { const x = lerp(112, 236, sm(Q.enter[0], Q.enter[1], f)); return { x, y: LEDGE, pose: mixPose(mixPose(landed(f), walk((x - 112) / (2 * STRIDE), 0.9), sm(Q.enter[0], Q.enter[0] + 6, f)), POSES.idle(f), sm(Q.enter[1] - 6, Q.enter[1], f)) }; }
  if (f < Q.point[0]) return { x: 236, y: LEDGE, pose: POSES.idle(f) };
  if (f < Q.forty[0] + 6) return { x: 236, y: LEDGE, pose: mixPose(POSES.idle(f), POINT_WALL, sm(Q.point[0], Q.point[1], f)) };
  if (f < Q.seatLook[0]) return { x: 236 - 16 * clamp(springF(f, Q.forty[0] + 6, 0.7, 2.6)), y: LEDGE, pose: mixPose(POINT_WALL, SHOCK, clamp(springF(f, Q.forty[0] + 6, 0.6, 2.6))) };
  if (f < Q.leave) { const k = sm(Q.seatLook[0], Q.seatLook[0] + 7, f); return { x: lerp(220, 262, k), y: LEDGE, pose: mixPose(SHOCK, SEAT_LOOK, k) }; }
  const x = 262 + 6.2 * Math.max(0, f - Q.leave - 4);
  return { x, y: LEDGE, pose: mixPose(SEAT_LOOK, walk((x - 262) / (2 * STRIDE), 1.05), sm(Q.leave, Q.leave + 6, f)) };
};
const cam2 = (): CamKey[] => [
  { f: Q.camp, x: 280, y: 1010, z: 1.3 }, { f: Q.enter[1], x: 570, y: 1005, z: 1.2 }, { f: Q.point[0] + 2, x: 585, y: 1000, z: 1.2 },
  { f: Q.tilt[1], x: 610, y: 730, z: 1.42, e: "inOut" }, { f: Q.tiltBack[0], x: 600, y: 700, z: 1.5 }, { f: Q.tiltBack[1], x: 790, y: 990, z: 1.6, e: "inOut" },
  { f: Q.forty[1] - 22, x: 800, y: 985, z: 1.64 }, { f: Q.leave + 4, x: 350, y: 1030, z: 1.5, e: "inOut" }, { f: Q.fog2[1], x: 520, y: 1010, z: 1.3 },
];
const Scene2: React.FC<{ f: number }> = ({ f }) => {
  const y = you2(f);
  const old = mixPose(OLD_SIT(f), OLD_POINT, sm(Q.say3[0], Q.say3[0] + 8, f) * (1 - sm(Q.say3[1] - 4, Q.say3[1] + 6, f)));
  const oldP = { ...old, head: old.head + 14 * sm(Q.forty[0] + 14, Q.forty[0] + 40, f) };
  const up = (a: [number, number]) => sm(a[0], a[0] + 6, f) * (1 - sm(a[1], a[1] + 8, f));
  const p1 = WARM(f, 0), p1s = { ...p1, head: p1.head - 14 * up(Q.say1), hN: [p1.hN[0], p1.hN[1] - 20 * up(Q.say1)] as V };
  return (
    <Cam f={f} keys={cam2()} drift={2.5} blur={0.3}>
      <CampBack f={f} />
      <Hero x={972} y={LEDGE - 4} pose={{ ...HUG, head: HUG.head - 16 * up(Q.say2) }} s={0.8} flip look={{ ...LOOK_GREY, body: "#8d8a82", far: "#5f5c56" }} />
      <Hero x={690} y={LEDGE} pose={p1s} s={0.9} flip look={{ ...LOOK_GREY, body: "#a59b8a", far: "#6c655a" }} />
      <Hero x={880} y={LEDGE} pose={oldP} s={0.9} flip look={{ ...LOOK_GREY, body: "#b3a895", far: "#74695b" }} hold={(j) => <g>{staff(true)(j)}{beard(70)(j)}</g>} />
      <CampFire f={f} />
      <Hero x={y.x} y={y.y} pose={y.pose} s={S} behind={pack} look={{ ...LOOK_WHITE, glowColor: "#ffd9a0" }} shadow={y.air ? 0 : 0.4} />
      <Fog color="#aeb6bd" a={0.5} hole={[560, LEDGE - 240]} r={900} />
      <Wisps f={f} x={-600} y={300} w={2400} h={1300} n={9} a={0.16} seed={5} />
      <Bubble f={f} a={Q.say1[0]} b={Q.say1[1]} at={[600, 862]} tip={[672, 1000]} s="When I'm ready." fs={46} />
      <Bubble f={f} a={Q.say2[0]} b={Q.say2[1]} at={[780, 862]} tip={[950, 1090]} s="When I'm sure." fs={46} />
      <Bubble f={f} a={Q.say3[0]} b={Q.say3[1]} at={[700, 862]} tip={[862, 1004]} s="When it clears." fs={46} />
      <Bubble f={f} a={Q.forty[0]} b={Q.forty[1]} at={[700, 872]} tip={[866, 1004]} s="40 years." fs={66} />
    </Cam>
  );
};

// ---------------------------------------------------------------- scene 3: the storm
const A3: V = [150, 1238], B3: V = [400, 1220], C3: V = [646, 1242];
const D3 = { x: 948, w: 300, top: 1178 }, LIP: V = [802, 1182], D_ROOT: V = [846, 1180], D_EDGE = 1046;
const hangPose = (f: number): Pose => {
  const t = f - Q.slip, a = 16 * Math.exp(-t / 16) * Math.cos(t * 0.36), sw = -a * 3.2;
  const lost = sm(Q.loseGrip[0], Q.loseGrip[0] + 4, f) * (1 - sm(Q.loseGrip[1] - 5, Q.loseGrip[1], f));
  return { hip: [0, 0], lean: a + 6 * lost, head: -24 + 18 * lost, hN: [6, -138], hF: [lerp(-8, -44, lost), lerp(-136, 70, lost)], fN: [12 + sw, 186 - 6 * lost], fF: [-10 + sw * 1.25, 182], elbow: 1 };
};
/** root position that keeps the near hand of `p` on the point `at` */
const hangRoot = (p: Pose, at: V): V => {
  const lean = (p.lean * Math.PI) / 180, sh: V = [p.hip[0] + Math.sin(lean) * BONE.torso, p.hip[1] - Math.cos(lean) * BONE.torso];
  const hx = sh[0] + p.hN[0], hy = sh[1] + p.hN[1], d = Math.hypot(p.hN[0], p.hN[1]), k = Math.min(1, (AR - 0.01) / d);
  return [at[0] - (sh[0] + (hx - sh[0]) * k) * S, at[1] - (sh[1] + (hy - sh[1]) * k) * S];
};
const you3 = (f: number): Fig => {
  if (f < Q.j2[0] - 5) return { x: B3[0], y: B3[1], pose: HUNCH(f) };
  const restC = (g: number) => settle(g, Q.j2[1], HUNCH);
  const h2 = hopAt(f, Q.j2[1], B3, C3, 84, Q.j2[1] - Q.j2[0], HUNCH);
  if (h2) return h2;
  if (f < Q.j2[1]) return { x: B3[0], y: B3[1], pose: HUNCH(f) };
  if (f < Q.j3 - 5) return { x: C3[0], y: C3[1], pose: restC(f) };
  const load = (g: number) => mixPose(restC(g), POSES.jumpLoad(), sm(Q.j3 - 5, Q.j3, g) * 0.9);
  if (f < Q.j3) return { x: C3[0], y: C3[1], pose: load(f) };
  if (f < Q.slip) {
    const t = (f - Q.j3) / (Q.slip - Q.j3), end = hangRoot(hangPose(Q.slip), LIP);
    const reach = t < 0.4 ? mixPose(load(Q.j3), STRIDE_AIR, ease.inOut(t / 0.4)) : mixPose(STRIDE_AIR, GRAB, ease.inOut(clamp((t - 0.4) / 0.35)));
    return { x: lerp(C3[0], end[0], t), y: lerp(C3[1], end[1], t) - 4 * 62 * t * (1 - t), pose: mixLin(reach, hangPose(Q.slip), ease.inOut(clamp((t - 0.45) / 0.55))), air: true };
  }
  if (f < Q.climb[0]) { const p = hangPose(f), r = hangRoot(p, LIP); return { x: r[0], y: r[1], pose: p, air: true }; }
  const c0 = Q.climb[0];
  if (f < c0 + 12) { const p = mixPose(hangPose(f), PULL, ease.inOut((f - c0) / 12)), r = hangRoot(p, LIP); return { x: r[0], y: r[1], pose: p, air: true }; }
  if (f < c0 + 22) { const k = ease.inOut((f - c0 - 12) / 10), r = hangRoot(PULL, LIP); return { x: lerp(r[0], D_ROOT[0], k), y: lerp(r[1], D_ROOT[1], k), pose: mixPose(PULL, EMOTE.pushUp(), k), air: k < 0.8 }; }
  const up = (g: number) => act(g - c0 - 22, [{ at: 0, pose: EMOTE.pushUp() }, { at: 0, pose: EMOTE.oneKnee(), move: 5 }, { at: 5, pose: HUNCH(g), move: 5 }]);
  if (f < Q.toEdge[0]) return { x: D_ROOT[0], y: D_ROOT[1], pose: up(f) };
  if (f < Q.probe[0]) { const x = lerp(D_ROOT[0], D_EDGE, sm(Q.toEdge[0], Q.toEdge[1], f)); const h = HUNCH(f), hw: Pose = { ...walk((x - D_ROOT[0]) / (2 * STRIDE), 1.1), lean: h.lean, head: h.head, hN: h.hN }; return { x, y: D_ROOT[1], pose: mixPose(mixPose(h, hw, sm(Q.toEdge[0], Q.toEdge[0] + 4, f)), h, sm(Q.toEdge[1] - 5, Q.toEdge[1], f)) }; }
  if (f < Q.back[0]) { const k = sm(Q.probe[0], Q.probe[0] + 5, f) * (1 - sm(Q.probe[1] - 5, Q.probe[1], f)); return { x: D_EDGE, y: D_ROOT[1], pose: mixPose(HUNCH(f), PROBE(f), k) }; }
  const backEnd = D_EDGE - 96, crouch = mixPose(walk(-96 / (2 * STRIDE), 0.85), POSES.jumpLoad(), 0.6);
  if (f < Q.dash[0]) { const x = lerp(D_EDGE, backEnd, sm(Q.back[0], Q.back[1] - 2, f)); return { x, y: D_ROOT[1], pose: mixPose(mixPose(HUNCH(f), walk((x - D_EDGE) / (2 * STRIDE), 0.85), sm(Q.back[0], Q.back[0] + 4, f)), POSES.jumpLoad(), sm(Q.back[1] - 4, Q.dash[0], f) * 0.6) }; }
  const dashX = (g: number) => backEnd + 132 * Math.pow((g - Q.dash[0]) / (Q.leap2 - Q.dash[0]), 1.5), dashPose = (g: number) => mixPose(crouch, run(dashX(g) / RUN_TURN + 0.3), sm(Q.dash[0], Q.dash[0] + 4, g));
  if (f < Q.leap2) return { x: dashX(f), y: D_ROOT[1], pose: dashPose(f) };
  const t = (f - Q.leap2) / 12;
  return { x: D_EDGE + 36 + 17 * (f - Q.leap2), y: D_ROOT[1] - 4 * 150 * t * (1 - t), pose: mixPose(dashPose(Q.leap2), mixPose(LEAP_OFF, POSES.tuck(), ease.inOut(clamp(t * 1.6))), clamp((f - Q.leap2 + 1) / 3)), air: true };
};
const cam3 = (): CamKey[] => [
  { f: Q.storm, x: 430, y: 1040, z: 1.2 }, { f: Q.j2[1], x: 670, y: 1050, z: 1.26, e: "inOut" }, { f: Q.j3, x: 700, y: 1050, z: 1.28 },
  { f: Q.slip + 4, x: 800, y: 1200, z: 1.72, e: "out" }, { f: Q.climb[0], x: 806, y: 1230, z: 1.9, e: "linear" }, { f: Q.climb[1], x: 880, y: 1040, z: 1.42, e: "inOut" },
  { f: Q.toEdge[1], x: 1010, y: 1020, z: 1.45 }, { f: Q.probe[0] + 8, x: 1070, y: 1060, z: 1.66, e: "out" }, { f: Q.back[0], x: 1070, y: 1055, z: 1.68 },
  { f: Q.dash[0], x: 990, y: 1010, z: 1.3, e: "inOut" }, { f: Q.leap2, x: 1080, y: 1000, z: 1.34, e: "linear" }, { f: Q.burst, x: 1200, y: 950, z: 1.25, e: "linear" },
];
const flashAt = (f: number) => Q.flashes.reduce((m, h) => Math.max(m, f >= h && f < h + 9 ? (f - h < 2 ? 1 : (f - h === 3 ? 0.25 : Math.max(0, 1 - (f - h) / 9))) : 0), 0);
const Scene3: React.FC<{ f: number }> = ({ f }) => {
  const y = you3(f), fl = flashAt(f);
  const out = sm(Q.leap2 - 2, Q.burst, f);
  return (
    <>
      <Cam f={f} keys={cam3()} kicks={[{ f: Q.slip, amp: 20, dur: 14 }, { f: Q.j2[1], amp: 5, dur: 6 }, ...Q.flashes.map((h) => ({ f: h + 3, amp: 6, dur: 12 }))]} drift={4} blur={0.3}>
        <StormSky flash={fl} />
        {Q.flashes.map((h, i) => <Bolt key={h} x={[1500, 250, 1750][i]} a={f >= h && f < h + 5 ? 1 - (f - h) / 6 : 0} seed={h} />)}
        <Pillar x={A3[0]} top={A3[1] - 2} w={120} seed={31} night />
        <Pillar x={B3[0]} top={B3[1] - 2} w={104} seed={32} night />
        <Pillar x={C3[0]} top={C3[1] - 2} w={84} seed={33} night />
        <Pillar x={D3.x} top={D3.top} w={D3.w} seed={34} night />
        <Fog color={NIGHT} a={lerp(0.94, 0.3, fl)} hole={[y.x + 20, y.y - 150]} r={440} />
        <Wisps f={f} x={-600} y={400} w={2600} h={1100} n={8} a={0.35} dark speed={3} seed={8} />
        {f >= Q.slip && f < Q.slip + 30 && <Dust f={f} f0={Q.slip} at={[LIP[0] + 10, LIP[1]]} n={10} seed={3} />}
        {f >= Q.loseGrip[0] && f < Q.loseGrip[0] + 30 && [0, 1, 2, 3].map((i) => { const t = f - Q.loseGrip[0] - i; return t < 0 ? null : <circle key={i} cx={LIP[0] - 6 + i * 7} cy={LIP[1] + 8 + 1.1 * t * t} r={4 - i * 0.6} fill="#5a646f" stroke={INK} strokeWidth={1.5} opacity={clamp(1 - t / 26)} />; })}
        {f >= Q.probe[0] + 4 && f < Q.probe[0] + 34 && [0, 1, 2].map((i) => { const t = f - Q.probe[0] - 4 - i * 2; return t < 0 ? null : <circle key={i} cx={D_EDGE + 96 + i * 8} cy={D3.top + 6 + 1.1 * t * t} r={3.6} fill="#5a646f" stroke={INK} strokeWidth={1.5} opacity={clamp(1 - t / 24)} />; })}
        <Hero x={y.x} y={y.y} pose={y.pose} s={S} behind={pack} shadow={y.air ? 0 : 0.4} look={{ ...LOOK_WHITE, glow: 0.3 + 0.4 * fl }} />
        <Bubble f={f} a={Q.think[0]} b={Q.think[1]} at={[y.x - 40, y.y - 520]} tip={[y.x + 6, y.y - 404]} s="Same as day one." fs={46} think />
        <rect x={-6000} y={-4000} width={14000} height={12000} fill="#eef2f6" opacity={out * 0.9} />
      </Cam>
      <Rain f={f} a={0.55 * (1 - out)} />
    </>
  );
};

// ---------------------------------------------------------------- scene 4: the far side
const X_LAND = 250, X_STOP = 336;
const you4 = (f: number): Fig => {
  if (f < Q.touch) { const t = (f - Q.burst) / (Q.touch - Q.burst); return { x: lerp(-150, X_LAND, t), y: lerp(GY - 230, GY, t * t) - 60 * Math.sin(Math.PI * t), pose: mixPose(mixPose(POSES.tuck(), FLY, ease.out(clamp(t * 2.2))), REACH_LAND, ease.in(clamp((t - 0.55) / 0.45))), air: true }; }
  if (f < Q.rise[0]) { const k = ease.out((f - Q.touch) / (Q.rise[0] - Q.touch)); return { x: lerp(X_LAND, X_STOP, k), y: GY, pose: mixPose(mixPose(REACH_LAND, LAND_DEEP, clamp((f - Q.touch) / 3)), EMOTE.kneeSlide(), sm(Q.touch + 3, Q.touch + 10, f)) }; }
  if (f < Q.turn) { const b = Math.sin((f - Q.rise[1]) * 0.17); const wide = EMOTE.armsWide(); const tt = f - Q.rise[0], up: Pose = { ...wide, hip: [0, -H + b * 2], lean: wide.lean + b * 1.6 }; return { x: X_STOP, y: GY, pose: tt < 8 ? mixPose(EMOTE.kneeSlide(), EMOTE.oneKnee(), ease.inOut(tt / 7)) : mixPose(EMOTE.oneKnee(), up, ease.inOut((tt - 8) / 9)) }; }
  const k = sm(Q.turn, Q.turn + 8, f), sh = Math.max(0, Math.sin(((f - Q.shout[0]) / 12) * Math.PI)) * (f >= Q.shout[0] && f < Q.shout[0] + 12 ? 1 : 0);
  if (f < Q.turn + 8) return { x: X_STOP, y: GY, pose: mixPose(EMOTE.armsWide(), TURN, k) };
  return { x: X_STOP, y: GY, flip: true, pose: mixPose(TURN, SHOUT(sh), sm(Q.turn + 8, Q.turn + 15, f)) };
};
const cam4 = (): CamKey[] => [
  { f: Q.burst, x: 70, y: 1075, z: 1.5 }, { f: Q.touch, x: 290, y: 1095, z: 1.38, e: "out" }, { f: Q.pull[0], x: 420, y: 1010, z: 1.2 },
  { f: Q.pull[1], x: -420, y: 900, z: 0.5, e: "inOut" }, { f: Q.turn + 4, x: -430, y: 905, z: 0.5 }, { f: Q.shout[0] + 6, x: 170, y: 1030, z: 1.08, e: "inOut" }, { f: Q.fog3[0], x: 150, y: 1030, z: 1.1 }, { f: Q.cliff2, x: -700, y: 1040, z: 1.2, e: "in" },
];
const Scene4: React.FC<{ f: number }> = ({ f }) => {
  const y = you4(f), thin = sm(Q.pull[0], Q.pull[1], f) * (1 - sm(Q.shout[0] - 4, Q.shout[0] + 8, f));
  const t = f - Q.burst;
  return (
    <Cam f={f} keys={cam4()} kicks={[{ f: Q.burst, amp: 24, dur: 16 }, { f: Q.touch, amp: 9, dur: 8 }]} drift={3} blur={0.3}>
      <GoldSet f={f} thin={thin} chain={sm(Q.pull[0] + 4, Q.pull[1] + 6, f)} />
      {/* fog torn open where he came through */}
      {t < 44 && Array.from({ length: 16 }, (_, i) => { const a = (hash(i * 3) - 0.5) * 2.2, d = ease.out(t / 36) * (160 + hash(i) * 380); return <ellipse key={i} cx={-30 + Math.cos(a) * d} cy={GY - 240 + Math.sin(a) * d * 0.8} rx={(70 + hash(i + 4) * 70) * (1 - t / 60)} ry={(46 + hash(i + 6) * 40) * (1 - t / 60)} fill="#fff6dc" opacity={clamp(1 - t / 44) * 0.9} />; })}
      {f >= Q.touch && f < Q.touch + 30 && <Dust f={f} f0={Q.touch} at={[y.x, GY]} n={14} seed={6} />}
      {f >= Q.touch && f < Q.rise[0] + 6 && Array.from({ length: 10 }, (_, i) => { const tt = f - Q.touch - i * 0.6; return tt < 0 ? null : <path key={i} d={`M${y.x - 20 + i * 5} ${GY - 4 - tt * (5 + hash(i) * 5) + 0.28 * tt * tt} l${4 + hash(i) * 5} -9`} stroke="#b9c45a" strokeWidth={3} strokeLinecap="round" opacity={clamp(1 - tt / 20)} />; })}
      <Hero x={y.x} y={y.y} pose={y.pose} s={S} flip={y.flip} behind={pack} shadow={y.air ? 0 : 0.4} look={{ ...LOOK_WHITE, glow: 0.7, glowColor: "#ffd98a" }} />
      <Bubble f={f} a={Q.shout[0]} b={Q.shout[1]} at={[110, 770]} tip={[286, 912]} s="It's here. Take the leap!" fs={48} />
      {f >= Q.shout[0] && f < Q.shout[0] + 26 && [0, 1, 2].map((i) => { const tt = (f - Q.shout[0] - i * 5) / 20; return tt < 0 || tt > 1 ? null : <path key={i} d={`M${250 - tt * 150} ${GY - 370} q${-30 - tt * 40} 50 0 100`} stroke="#fff" strokeWidth={5} fill="none" opacity={1 - tt} strokeLinecap="round" />; })}
    </Cam>
  );
};

// ---------------------------------------------------------------- epilogue: the cliff, forty years
const waits5 = (f: number): Fig => {
  const e0 = Q.echo[0], stepEnd = walk(26 / (2 * STRIDE), 0.6), backEnd = walk((232 - 398) / (2 * STRIDE), 0.8);
  if (f < e0 + 2) return { x: 372, y: TOP, pose: mixPose(POSES.idle(f), LISTEN, sm(e0 - 4, e0 + 2, f)) };
  if (f < Q.foot[0] + 2) { const x = lerp(372, 398, sm(e0 + 2, Q.foot[0] + 2, f)); return { x, y: TOP, pose: mixPose(LISTEN, walk((x - 372) / (2 * STRIDE), 0.6), sm(e0 + 2, e0 + 9, f)) }; }
  if (f < Q.footBack[0]) return { x: 398, y: TOP, pose: mixPose(stepEnd, PROBE(f), sm(Q.foot[0] + 2, Q.foot[0] + 9, f)) };
  if (f < Q.sit[0]) { const x = lerp(398, 232, sm(Q.footBack[0], Q.sit[0], f)); return { x, y: TOP, pose: mixPose(mixPose(PROBE(f), SHOCK, sm(Q.footBack[0], Q.footBack[0] + 4, f)), walk((x - 398) / (2 * STRIDE), 0.8), sm(Q.footBack[0] + 4, Q.footBack[0] + 9, f)) }; }
  const a = sm(Q.lapse[0], Q.lapse[1], f);
  if (f < Q.sit[1]) { const k = sm(Q.sit[0], Q.sit[1], f); return { x: lerp(232, 190, k), y: TOP, pose: mixPose(backEnd, SIT_WAIT, k) }; }
  const b = Math.sin(f * 0.07);
  const p = mixPose(SIT_WAIT, SIT_OLD, a);
  return { x: 190, y: TOP, pose: { ...p, lean: p.lean + b, head: p.head + b } };
};
const cam5 = (): CamKey[] => [{ f: Q.cliff2, x: 400, y: 1000, z: 1.28 }, { f: Q.sit[1], x: 300, y: 1000, z: 1.34 }, { f: Q.end, x: 262, y: 992, z: 1.46, e: "linear" }];
const Scene5: React.FC<{ f: number }> = ({ f }) => {
  const w = waits5(f), a = sm(Q.lapse[0], Q.lapse[1], f), lapse = f >= Q.lapse[0] && f < Q.lapse[1];
  const ff = f + (f > Q.lapse[0] ? Math.min(f - Q.lapse[0], Q.lapse[1] - Q.lapse[0]) * 9 : 0);
  const k = Math.round(lerp(124, 196, a)), body = `rgb(${k},${k + 7},${k + 13})`;
  const echoT = clamp((f - Q.echo[0]) / (Q.echo[1] - Q.echo[0]));
  return (
    <Cam f={f} keys={cam5()} drift={2.5} blur={0.2}>
      <CliffSet f={ff} age={a} tally={Math.round(a * 110)} />
      {lapse && <rect x={-6000} y={-4000} width={14000} height={12000} fill="#0a0d12" opacity={0.2 * (0.5 + 0.5 * Math.sin((f - Q.lapse[0]) * 2.3)) * Math.sin(Math.PI * a)} />}
      <Hero x={w.x} y={w.y} pose={w.pose} s={lerp(S, 0.9, a)} look={{ ...WAIT_LOOK, body }} hold={(j) => <g>{staff(true)(j)}{beard(86 * a)(j)}</g>} />
      <Fog color={FOG} a={0.95} hole={[3000, -3000]} r={10} x0={EDGE - 30} ramp={230} />
      <Wisps f={ff} x={EDGE} y={TOP - 500} w={3200} h={900} n={8} a={0.3} seed={2} />
      {echoT > 0 && echoT < 1 && <text x={lerp(760, 560, echoT)} y={lerp(900, 880, echoT)} fontFamily={SANS} fontStyle="italic" fontWeight={700} fontSize={lerp(34, 22, echoT)} fill="#f4f6f8" stroke="#3a4048" strokeWidth={3} paintOrder="stroke" opacity={Math.sin(Math.PI * echoT) * 0.9} textAnchor="middle">...take the leap...</text>}
      <Label x={w.x} y={w.y - (f > Q.sit[1] ? 320 : 400)} s="WAITS" a={sm(Q.cliff2 + 4, Q.cliff2 + 12, f)} />
      <Bubble f={f} a={Q.waitsSay[0]} b={Q.end + 30} at={[w.x + 214, 786]} tip={[w.x + 54, 872]} s="When it clears." fs={42} />
    </Cam>
  );
};

// ---------------------------------------------------------------- the film
export const LeapScene: React.FC<{ f: number }> = ({ f }) =>
  f < Q.camp ? <Scene1 f={f} /> : f < Q.storm ? <Scene2 f={f} /> : f < Q.burst ? <Scene3 f={f} /> : f < Q.cliff2 ? <Scene4 f={f} /> : <Scene5 f={f} />;

const tri = (a: number, m: number, b: number, f: number) => (f <= a || f >= b ? 0 : f < m ? sm(a, m, f) : 1 - sm(m, b, f));
/** screen-space layer: fog passing over the cuts, flashes, the title, the counters, the end card */
export const LeapWords: React.FC<{ f: number }> = ({ f }) => {
  const st = { stroke: "#000", strokeWidth: 12, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };
  const titleA = 1 - sm(164, 178, f);
  const pop = (f0: number) => 0.82 + 0.18 * clamp(springF(f, f0, 0.55, 3));
  const day = dayAt(f), years = yearsAt(f), a = sm(Q.lapse[0], Q.lapse[1], f);
  const chip = (s: string, y: number, fill = WHITE, size = 50) => { const w = s.length * size * 0.52 + 50; return <g><rect x={540 - w / 2} y={y - size * 0.86} width={w} height={size * 1.22} rx={14} fill="#000" opacity={0.6} /><text x={540} y={y} fontSize={size} fill={fill}>{s}</text></g>; };
  return (
    <g fontFamily={COND} textAnchor="middle" letterSpacing={2}>
      <rect x={0} y={0} width={1080} height={1920} fill={FOG} opacity={tri(Q.fog1[0], Q.camp, Q.fog1[1], f)} />
      <rect x={0} y={0} width={1080} height={1920} fill={f < Q.storm ? FOG : NIGHT} opacity={tri(Q.fog2[0], Q.storm, Q.fog2[1], f)} />
      <rect x={0} y={0} width={1080} height={1920} fill={f < Q.cliff2 ? "#f3ead8" : FOG} opacity={tri(Q.fog3[0], Q.cliff2, Q.fog3[1], f)} />
      {Q.flashes.map((h) => <Flash key={h} f={f} at={h} dur={5} color="#dbe8ff" />)}
      <Flash f={f} at={Q.burst} dur={12} color="#fff3d0" />
      {f < Q.camp && <g opacity={titleA}>
        <text x={540} y={200} fontSize={112} fill={WHITE} {...st}>TAKE THE LEAP.</text>
        {f >= Q.keepWalking && <text x={540} y={316} fontSize={112} fill={WHITE} {...st} transform={`translate(540 280) scale(${pop(Q.keepWalking).toFixed(3)}) translate(-540 -280)`}>KEEP WALKING.</text>}
        {day > 0 && <g transform={`translate(540 400) scale(${pop(Math.max(Q.land, ...Q.hops.filter((h) => f >= h))).toFixed(3)}) translate(-540 -400)`}>{chip(`DAY ${day}`, 416, WHITE, 64)}</g>}
      </g>}
      {f >= Q.camp && f < Q.storm && <g opacity={sm(Q.camp + 4, Q.camp + 14, f) * (1 - sm(Q.fog2[0], Q.storm, f))}>{chip("1 YEAR IN", 190, WHITE, 60)}</g>}
      {f >= Q.storm && f < Q.burst && <g opacity={sm(Q.storm + 6, Q.storm + 16, f) * (1 - sm(Q.leap2 - 6, Q.burst, f))}>{chip("2 YEARS IN", 190, WHITE, 60)}</g>}
      {f >= Q.burst + 4 && f < Q.cliff2 && <text x={540} y={300} fontSize={170} fill={GOLD} {...st} opacity={1 - sm(Q.fog3[0] - 4, Q.fog3[0] + 8, f)} transform={`translate(540 250) scale(${pop(Q.burst + 4).toFixed(3)}) translate(-540 -250)`}>2 YEARS.</text>}
      {f >= Q.lapse[0] && <text x={540} y={420} fontSize={104} fill={a < 0.06 ? WHITE : RED} {...st}>{years} YEARS</text>}
      {f >= Q.card && <g opacity={sm(Q.card, Q.card + 9, f)}>
        <text x={540} y={104} fontSize={62} fill={WHITE} {...st} strokeWidth={10}>DON'T WAIT FOR IT TO CLEAR.</text>
        <text x={540} y={200} fontSize={112} fill={GOLD} {...st} transform={`translate(540 170) scale(${pop(Q.card + 3).toFixed(3)}) translate(-540 -170)`}>TAKE THE LEAP.</text>
      </g>}
    </g>
  );
};
export const __check = { you1, waits1, you2, you3, you4, waits5, cam1, cam2, cam3, cam4, cam5 };
