// Props and effects, all in world metres through the camera: the route holds (chalk, YOU's blood trail, the gold glow of
// the 300 days), the POV hands + TALENT's muddy boot, winch lines + seats + money bags, LIFE's bosun chair, YOU's safety
// rope + bolt, the knife, the bag throw, falling rocks, pebbles, the cornice + the last hold, the mud pool + splashes, the
// trophy, the phone on a selfie stick, whistle puffs, breath, sweat, HA laughs.
import React from "react";
import { V, clamp, hash, lerp } from "../../kit/core";
import { Basis, SP, V3, f1, lineD, onScreen, polyD, proj } from "./cam";
import { BOLT, CATCH_L, FALL_END, HAND_L0, HAND_R0, HOLD_Y0, LIP_Z, MC_SPLASH, SNAP, STEP, TAL_FALL, footHold, handHold, phiAtHand, you } from "./actors";
import { Pose, joints3, solve } from "./rig";
import { CORNICE, CRIMP, G, GOLD, LASTHOLD, MUD, MUDL, RED, SUMMIT, T, mix, sm, tau } from "./tl";
import { Light, wz } from "./world";

const lv3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

// ================================================================= the route holds
/** the highest hand-hold index YOU has used by frame t (for chalk and blood) */
const usedTo = (t: number) => {
  const y = you(Math.min(t, 599)).pose;
  return Math.floor(phiAtHand(Math.max(y.hL[1], y.hR[1])) + 1.5);
};
/** blood left on hold i: YOU's hands bleed from the stomp, worse higher up (the time-lapse) */
const holdBlood = (i: number) => clamp(0.15 + (i / phiAtHand(60)) * 0.85);
export const Holds: React.FC<{ B: Basis; L: Light; t: number }> = ({ B, L, t }) => {
  const c = proj(B, [B.p[0], B.p[1], 0]);
  void c;
  const out: React.ReactNode[] = [];
  const used = usedTo(t), glow = sm(556, 572, t) * (1 - sm(600, 612, t));
  // only the holds near the camera's view (index range from the camera's altitude)
  const ci = Math.round((B.p[1] - HOLD_Y0) / STEP);
  const span = Math.min(160, 30 + Math.abs(B.p[2]) * 6 + (B.pitch > 30 ? 160 : 0));
  for (let i = Math.max(0, ci - span); i < Math.min(150, ci + span); i++) {
    for (const foot of [false, true]) {
      const h = foot ? footHold(i) : handHold(i);
      if (h[1] > SUMMIT - 0.6) continue;
      const p = proj(B, [h[0], h[1], wz(h[0])]);
      if (!p || !onScreen(p, 80)) continue;
      const sz = 0.7 + 0.6 * hash(i * 3.9 + (foot ? 7 : 0)), s = p[2], r = (foot ? 0.04 : 0.06) * s * sz;
      if (r < 0.8) continue;
      const pts: V3[] = Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * Math.PI * 2, rr = (foot ? 0.04 : 0.06) * sz * (0.6 + 0.6 * hash(i * 7 + k + (foot ? 50 : 0))); return [h[0] + Math.cos(a) * rr * 1.3, h[1] + Math.sin(a) * rr * 0.8, wz(h[0]) - 0.03 - 0.03 * Math.max(0, Math.sin(a))]; });
      const d = polyD(B, pts);
      if (!d) continue;
      const u = i <= used;
      out.push(
        <g key={`${foot ? "f" : "h"}${i}`}>
          <ellipse cx={p[0] + 0.01 * s} cy={p[1] + 0.05 * s} rx={r * 1.25} ry={r * 0.6} fill="#000" opacity={0.45} />
          <path d={d} fill={mix(L.rock, L.rockHi, 0.45)} stroke={mix(L.rockLo, "#000", 0.4)} strokeWidth={Math.max(0.6, 0.008 * s)} />
          <ellipse cx={p[0] - 0.01 * s} cy={p[1] - 0.02 * s} rx={r * 0.8} ry={r * 0.32} fill={L.rockHi} opacity={0.55} />
          {!foot && <ellipse cx={p[0] + 0.01 * s} cy={p[1] + 0.01 * s} rx={r * 1.3} ry={r * 0.8} fill="#ffffff" opacity={0.1} />}
          {!foot && u && t > T.climb1 && <ellipse cx={p[0] + 0.01 * s} cy={p[1] - 0.005 * s} rx={r * 0.9} ry={r * 0.45} fill={RED} opacity={0.75 * holdBlood(i)} />}
          {u && glow > 0.01 && <circle cx={p[0]} cy={p[1]} r={Math.max(4, r * 2.6)} fill={GOLD} opacity={0.55 * glow} filter="url(#yc-b6)" />}
          {u && glow > 0.01 && <path d={d} fill={GOLD} opacity={0.6 * glow} />}
        </g>,
      );
    }
  }
  return <g>{out}</g>;
};

// ================================================================= POV: YOU's fingers on the lip, TALENT's boot
/** one hand's four fingers curled over the lip (3-D tubes) + the back of the hand + the forearm toward the camera */
const fingerPts = (hx: number, k: number, squash: number): V3[] => {
  const fx = hx + (k - 1.5) * 0.03, lz = LIP_Z, s = 1 - 0.5 * squash;
  return [[fx, -0.03, lz - 0.025], [fx, 0.004, lz - 0.012], [fx + (k - 1.5) * 0.002, 0.012 * s, lz + 0.022], [fx + (k - 1.5) * 0.004, 0.012 * s, lz + 0.058 - 0.004 * Math.abs(k - 1.5)]];
};
export const PovHands: React.FC<{ B: Basis; t: number; squash: number; blood: number; land: number }> = ({ B, t, squash, blood, land }) => {
  const out: React.ReactNode[] = [];
  const hands: [number, number, number][] = [[HAND_L0[0], 0, 0], [HAND_R0[0], squash, 1]];
  hands.forEach(([hx, sq, idx]) => {
    const tr = 0.0015 * Math.sin(t * 2.3 + idx * 2) * (1 + 2 * sq);
    // landing (loop pre-roll): the hand comes up from below onto the lip
    const up = (1 - land) * 0.28;
    const fingers = [0, 1, 2, 3].map((k) => fingerPts(hx + tr, k, sq).map((p, i) => [p[0], p[1] - up * (1 + i * 0.1), p[2] - up * 0.3] as V3));
    const wrist: V3 = [hx + 0.01, -0.12 - up, LIP_Z - 0.06 - up * 0.3], elbow: V3 = [hx + 0.05, -0.42 - up, LIP_Z - 0.2];
    const pk = proj(B, fingers[1][1]);
    if (!pk) return;
    const s = pk[2];
    const tube = (pts: V3[], r: number, key: string, col = "#f4f3ee") => {
      const d = lineD(B, pts);
      if (!d) return;
      out.push(<path key={`${key}g`} d={d} stroke={col} strokeWidth={r * 2 * s * 2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.35} filter="url(#yc-b16)" />);
      out.push(<path key={`${key}o`} d={d} stroke="#060607" strokeWidth={r * 2 * s + 4} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.7} />);
      out.push(<path key={`${key}t`} d={d} stroke={col} strokeWidth={r * 2 * s} strokeLinecap="round" strokeLinejoin="round" fill="none" />);
      out.push(<path key={`${key}c`} d={d} stroke="#ffffff" strokeWidth={r * 0.7 * s} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.9} />);
    };
    tube([elbow, wrist], 0.03, `arm${idx}`);
    // the back of the hand: a fat short tube from the wrist to the knuckles
    tube([wrist, [hx, -0.035 - up, LIP_Z - 0.03]], 0.034, `palm${idx}`);
    fingers.forEach((f, k) => tube(f, 0.0135, `f${idx}${k}`));
    // nails: reddened (torn on the lip), redder on the stomped hand
    fingers.forEach((f, k) => {
      const tip = proj(B, f[3]);
      if (!tip) return;
      const r = 0.0105 * tip[2];
      out.push(<ellipse key={`n${idx}${k}`} cx={tip[0]} cy={tip[1] + r * 0.2} rx={r * 1.05} ry={r * 0.75} fill={RED} opacity={0.55 + 0.4 * (idx ? blood : 0.3)} />);
    });
    if (idx === 1 && sq > 0.05) {
      // the crushed hand: red on the fingers
      fingers.forEach((f, k) => { const d = lineD(B, f.slice(1)); if (d) out.push(<path key={`bl${k}`} d={d} stroke={RED} strokeWidth={0.014 * s} strokeLinecap="round" fill="none" opacity={0.7 * sq} />); });
    }
  });
  return <g>{out}</g>;
};
/** the one-finger grip under the summit: the crack, the index finger hooked in it (sliding out), the fist, the wrist */
export const FingerGrip: React.FC<{ B: Basis; hand: V3; slide: number; t: number }> = ({ B, hand, slide, t }) => {
  const pc = proj(B, hand);
  if (!pc || pc[2] < 500) return null;
  const s = pc[2], out: React.ReactNode[] = [];
  const cy = CRIMP[1] - 0.005;
  const slit = polyD(B, [[hand[0] - 0.09, cy + 0.012, -0.004], [hand[0] + 0.1, cy + 0.006, -0.004], [hand[0] + 0.1, cy - 0.006, -0.004], [hand[0] - 0.09, cy - 0.01, -0.004]]);
  if (slit) out.push(<path key="sl" d={slit} fill="#050506" />);
  const lipL = lineD(B, [[hand[0] - 0.09, cy - 0.011, -0.006], [hand[0] + 0.1, cy - 0.007, -0.006]]);
  if (lipL) out.push(<path key="lp" d={lipL} stroke="#c3c8cf" strokeWidth={0.004 * s} fill="none" opacity={0.7} />);
  const tube = (pts: V3[], r: number, key: string, red = 0) => {
    const d = lineD(B, pts);
    if (!d) return;
    out.push(<path key={`${key}g`} d={d} stroke="#f4f3ee" strokeWidth={r * 4.4 * s} strokeLinecap="round" fill="none" opacity={0.3} filter="url(#yc-b16)" />);
    out.push(<path key={`${key}o`} d={d} stroke="#060607" strokeWidth={r * 2 * s + 4} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.75} />);
    out.push(<path key={`${key}t`} d={d} stroke="#f4f3ee" strokeWidth={r * 2 * s} strokeLinecap="round" strokeLinejoin="round" fill="none" />);
    if (red) out.push(<path key={`${key}r`} d={d} stroke={RED} strokeWidth={r * 1.6 * s} strokeLinecap="round" fill="none" opacity={red} />);
    out.push(<path key={`${key}c`} d={d} stroke="#ffffff" strokeWidth={r * 0.6 * s} strokeLinecap="round" fill="none" />);
  };
  const k = clamp(slide / 0.022), tr = 0.002 * Math.sin(t * 3.1);
  const kn: V3 = [hand[0] + tr, hand[1] + 0.05, -0.07];
  // the index finger: up from the knuckle to the crack, the tip hooked into the slit (less of it every frame)
  tube([kn, [hand[0] + 0.004 + tr, cy - 0.04, -0.05], [hand[0] + 0.006 + tr, cy - 0.006, -0.025], [hand[0] + 0.006 + tr, cy + 0.002, lerp(0.02, -0.012, k)]], 0.0125, "ix", 0.35);
  // the other three curled into a fist, the back of the hand, the wrist down to his arm
  [0, 1, 2].forEach((i) => tube([[hand[0] - 0.026 - i * 0.02, hand[1] + 0.04, -0.075], [hand[0] - 0.03 - i * 0.02, hand[1] + 0.07, -0.1], [hand[0] - 0.026 - i * 0.02, hand[1] + 0.045, -0.115]], 0.012, `c${i}`));
  tube([[hand[0] - 0.02, hand[1] - 0.05, -0.09], kn], 0.03, "bk");
  const tip = proj(B, [hand[0] + 0.006 + tr, cy - 0.004, -0.03]);
  if (tip) out.push(<ellipse key="nail" cx={tip[0]} cy={tip[1]} rx={0.009 * s} ry={0.006 * s} fill={RED} opacity={0.85} />);
  return <g>{out}</g>;
};
/** TALENT's boot seen from below: a real lugged sole caked with mud, the upper, the ankle */
export const Boot: React.FC<{ B: Basis; ank: V3; toe: V3; twist: number; L: Light }> = ({ B, ank, toe, twist, L }) => {
  const ax = toe[0] - ank[0], az = toe[2] - ank[2], n = Math.hypot(ax, az) || 1;
  const a: V3 = [ax / n, 0, az / n], b: V3 = [-a[2], 0, a[0]];
  const c = Math.cos(twist), s2 = Math.sin(twist);
  const A: V3 = [a[0] * c + b[0] * s2, 0, a[2] * c + b[2] * s2], TI = -0.75, Bv: V3 = [-A[2] * Math.cos(TI), Math.sin(TI), A[0] * Math.cos(TI)];
  const y0 = ank[1] - 0.055;
  const at = (u: number, v: number, dy = 0): V3 => [ank[0] + A[0] * u + Bv[0] * v, y0 + dy + Bv[1] * v, ank[2] + A[2] * u + Bv[2] * v];
  // footprint outline (u along the foot from heel -0.1 to toe 0.2, v across)
  const W = (u: number) => (u < -0.02 ? 0.04 + 0.012 * Math.sin(((u + 0.1) / 0.08) * Math.PI * 0.5) : u < 0.12 ? 0.05 + 0.006 * Math.sin(u * 20) : 0.055 * Math.sqrt(Math.max(0, 1 - ((u - 0.12) / 0.09) ** 2)));
  const us = Array.from({ length: 17 }, (_, i) => lerp(-0.1, 0.21, i / 16));
  const outline = (dy: number, k = 1): V3[] => [...us.map((u) => at(u, W(u) * k, dy)), ...us.slice().reverse().map((u) => at(u, -W(u) * k, dy))];
  const sole = polyD(B, outline(0), 400), mid = polyD(B, outline(0.025, 1.03), 400), upper = polyD(B, outline(0.13, 0.9), 400);
  const pc = proj(B, at(0.05, 0));
  if (!pc || !sole) return null;
  const s = pc[2];
  const out: React.ReactNode[] = [];
  if (upper) out.push(<path key="up" d={upper} fill="#232327" stroke="#000" strokeWidth={2} />);
  if (mid) out.push(<path key="mid" d={mid} fill="#4a4a50" stroke="#000" strokeWidth={2} />);
  out.push(<path key="sole" d={sole} fill="#17171a" stroke="#000" strokeWidth={Math.max(1.5, 0.004 * s)} />);
  // lugs: chunky tread blocks in rows
  for (let r = 0; r < 9; r++) {
    const u0 = -0.085 + r * 0.032;
    for (const side of [-1, 1]) {
      const w = W(u0 + 0.01) * 0.86;
      const lug = polyD(B, [at(u0, side * 0.006), at(u0 + 0.02, side * 0.006), at(u0 + 0.024, side * w), at(u0 + 0.004, side * w)].map((p) => [p[0], p[1] - 0.004, p[2]] as V3));
      if (lug) out.push(<path key={`lg${r}${side}`} d={lug} fill="#2c2c31" stroke="#08080a" strokeWidth={1.2} />);
    }
  }
  // mud: caked clumps in the tread and a smear (the loop: TALENT climbed out of the mud)
  for (let k = 0; k < 14; k++) {
    const u = -0.08 + 0.27 * hash(k * 3.3), v = (hash(k * 5.1) - 0.5) * 0.08, r = (0.008 + 0.014 * hash(k * 2.7)) * s;
    const p = proj(B, at(u, v, -0.006));
    if (p) out.push(<ellipse key={`m${k}`} cx={p[0]} cy={p[1]} rx={r * 1.3} ry={r} fill={mix(MUD, "#6b5038", hash(k))} opacity={0.92} />);
  }
  const hl = lineD(B, us.slice(4, 13).map((u) => at(u, W(u) * 0.95, 0.012)));
  if (hl) out.push(<path key="hl" d={hl} stroke={L.rockHi} strokeWidth={Math.max(1, 0.004 * s)} fill="none" opacity={0.4} />);
  return <g>{out}</g>;
};

// ================================================================= winch lines, seats, money bags, the bosun chair
export const SeatP: React.FC<{ B: Basis; L: Light; ring: V3; plankY: number; x: number; z: number; top: V3 | null; bags?: number; snapped?: boolean; t: number }> = ({ B, ring, plankY, x, z, top, bags = 0, snapped, t }) => {
  const out: React.ReactNode[] = [];
  const c = proj(B, ring);
  if (!c) return null;
  const s = c[2];
  const ln = (pts: V3[], w: number, col: string, key: string) => { const d = lineD(B, pts); if (d) out.push(<path key={key} d={d} stroke={col} strokeWidth={Math.max(0.8, w * s)} fill="none" strokeLinecap="round" />); };
  if (top && !snapped) { ln([top, ring], 0.03, "#0c0c0e", "cb0"); ln([top, ring], 0.014, "#c9c9cf", "cb1"); }
  if (snapped && top) {
    // the snapped line: a frayed stub whipping back up from the boom, the lower end trailing above the ring
    ln([top, [top[0] + 0.12 * Math.sin(t * 0.5), top[1] - 0.9, top[2]]], 0.014, "#c9c9cf", "st");
    ln([ring, [ring[0] - 0.1, ring[1] + 1.4, ring[2]]], 0.014, "#c9c9cf", "st2");
  }
  const pl: V3 = [x - 0.24, plankY, z], pr: V3 = [x + 0.24, plankY, z];
  ln([ring, pl], 0.012, "#c9c9cf", "s0"); ln([ring, pr], 0.012, "#c9c9cf", "s1");
  const plank = polyD(B, [[x - 0.26, plankY, z - 0.1], [x + 0.26, plankY, z - 0.1], [x + 0.26, plankY - 0.04, z - 0.1], [x - 0.26, plankY - 0.04, z - 0.1]]);
  if (plank) out.push(<path key="pk" d={plank} fill="#6b5a48" stroke="#140f0a" strokeWidth={Math.max(0.8, 0.008 * s)} />);
  const rp = proj(B, ring);
  if (rp) out.push(<circle key="rg" cx={rp[0]} cy={rp[1]} r={Math.max(1.2, 0.025 * s)} fill="none" stroke="#d9d9de" strokeWidth={Math.max(0.8, 0.01 * s)} />);
  for (let k = 0; k < bags; k++) {
    const bx = x + (k ? 0.17 : -0.17), sw = 0.02 * Math.sin(t * 0.2 + k);
    out.push(<MoneyBag key={`b${k}`} B={B} p={[bx + sw, plankY - 0.25, z - 0.05]} r={0.13} />);
    ln([[bx, plankY - 0.03, z - 0.05], [bx + sw, plankY - 0.14, z - 0.05]], 0.008, "#2a2018", `bt${k}`);
  }
  return <g>{out}</g>;
};
/** a canvas money sack with a printed dollar sign */
export const MoneyBag: React.FC<{ B: Basis; p: V3; r: number; rot?: number }> = ({ B, p, r, rot = 0 }) => {
  const c = proj(B, p);
  if (!c) return null;
  const s = c[2] * r;
  if (s < 1.5) return null;
  return (
    <g transform={`translate(${f1(c[0])} ${f1(c[1])}) rotate(${f1(rot)}) scale(${(s / 100).toFixed(4)})`}>
      <path d="M-62 30 C-80 -20 -50 -58 -22 -64 L-28 -84 L28 -84 L22 -64 C50 -58 80 -20 62 30 C50 66 -50 66 -62 30Z" fill="#a8977a" stroke="#1b140c" strokeWidth={8} />
      <path d="M-30 -66 L30 -66" stroke="#4a3a26" strokeWidth={10} />
      <path d="M-40 10 C-30 40 30 40 40 10" stroke="#ffffff" strokeWidth={6} opacity={0.25} fill="none" />
      <text x={0} y={30} textAnchor="middle" fontFamily='"Segoe UI", Arial, sans-serif' fontWeight={900} fontSize={84} fill="#2a2016">$</text>
    </g>
  );
};
/** LIFE's bosun chair line comes from far above */
export const Chair: React.FC<{ B: Basis; ring: V3; plankY: number; x: number; z: number }> = ({ B, ring, plankY, x, z }) => {
  const out: React.ReactNode[] = [];
  const c = proj(B, ring);
  if (!c) return null;
  const s = c[2];
  const ln = (pts: V3[], w: number, col: string, key: string) => { const d = lineD(B, pts); if (d) out.push(<path key={key} d={d} stroke={col} strokeWidth={Math.max(0.8, w * s)} fill="none" strokeLinecap="round" />); };
  ln([[ring[0], ring[1] + 30, ring[2]], ring], 0.026, "#0c0c0e", "l0"); ln([[ring[0], ring[1] + 30, ring[2]], ring], 0.012, "#d8d2c2", "l1");
  ln([ring, [x - 0.22, plankY, z]], 0.01, "#d8d2c2", "a"); ln([ring, [x + 0.22, plankY, z]], 0.01, "#d8d2c2", "b");
  const plank = polyD(B, [[x - 0.24, plankY, z - 0.08], [x + 0.24, plankY, z - 0.08], [x + 0.24, plankY - 0.035, z - 0.08], [x - 0.24, plankY - 0.035, z - 0.08]]);
  if (plank) out.push(<path key="pk" d={plank} fill="#6b5a48" stroke="#140f0a" strokeWidth={1} />);
  return <g>{out}</g>;
};

// ================================================================= YOU's safety rope + bolt, CONNECTIONS' knife
export const SafetyRope: React.FC<{ B: Basis; t: number; harness: V3 | null }> = ({ B, t, harness }) => {
  if (t < T.climb1 + 2 || t > 230 || !harness) return null;
  const bolt: V3 = [BOLT[0], BOLT[1], wz(BOLT[0]) - 0.03];
  const out: React.ReactNode[] = [];
  const pb = proj(B, bolt);
  if (!pb) return null;
  const s = pb[2];
  const ln = (pts: V3[], key: string) => { const d = lineD(B, pts); if (d) { out.push(<path key={`${key}o`} d={d} stroke="#000" strokeWidth={Math.max(1, 0.03 * s)} fill="none" strokeLinecap="round" />); out.push(<path key={key} d={d} stroke="#e4ddcb" strokeWidth={Math.max(0.8, 0.018 * s)} fill="none" strokeLinecap="round" />); } };
  // bolt hanger + carabiner
  out.push(<circle key="bh" cx={pb[0]} cy={pb[1]} r={Math.max(1.5, 0.03 * s)} fill="#9a9ca3" stroke="#000" strokeWidth={1.5} />);
  const crab: V3 = [bolt[0], bolt[1] - 0.09, bolt[2] - 0.02], pc = proj(B, crab);
  if (pc) out.push(<ellipse key="cr" cx={pc[0]} cy={pc[1]} rx={0.022 * s} ry={0.045 * s} fill="none" stroke="#c9ccd3" strokeWidth={Math.max(1, 0.01 * s)} />);
  const cutK = t - T.cut;
  if (cutK < 0) {
    // taut when he leans back, slack while climbing
    const taut = sm(T.lean, T.lean + 5, t);
    const mid = lv3(crab, harness, 0.5);
    const sag: V3 = [mid[0] + 0.12 * (1 - taut), mid[1] - 0.35 * (1 - taut), mid[2]];
    const pts: V3[] = Array.from({ length: 9 }, (_, i) => { const u = i / 8, a = lv3(crab, harness, u), q = 4 * u * (1 - u); return [a[0] + (sag[0] - mid[0]) * q, a[1] + (sag[1] - mid[1]) * q, a[2]]; });
    ln(pts, "r");
    return <g>{out}</g>;
  }
  // after the cut: a short stub swings from the carabiner; the long end falls with him, whipping
  const sw = 0.25 * Math.exp(-cutK / 14) * Math.sin(cutK * 0.4);
  ln([crab, [crab[0] + sw, crab[1] - 0.22, crab[2]]], "stub");
  if (t < 200) {
    const end: V3 = [harness[0] + 0.25 * Math.sin(cutK * 0.3), harness[1] + Math.max(0.3, 1.1 - cutK * 0.03), harness[2] - 0.05];
    ln([harness, lv3(harness, end, 0.5).map((v, i) => (i === 0 ? v + 0.1 * Math.sin(cutK * 0.5) : v)) as V3, end], "tail");
  }
  return <g>{out}</g>;
};
export const Knife: React.FC<{ B: Basis; hand: V3; t: number }> = ({ B, hand, t }) => {
  if (t < T.knife - 2 || t > T.cut + 14) return null;
  const p = proj(B, hand), tip = proj(B, [hand[0] + 0.17, hand[1] + 0.08, hand[2]]), hb = proj(B, [hand[0] - 0.06, hand[1] - 0.03, hand[2]]);
  if (!p || !tip || !hb) return null;
  const s = p[2], dx = tip[0] - p[0], dy = tip[1] - p[1], n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n, w = 0.018 * s;
  const glint = t >= T.knife && t < T.knife + 6 ? 1 - (t - T.knife) / 6 : 0;
  return (
    <g>
      <path d={`M${f1(hb[0])} ${f1(hb[1])}L${f1(p[0])} ${f1(p[1])}`} stroke="#1b1b1e" strokeWidth={Math.max(2, 0.03 * s)} strokeLinecap="round" />
      <path d={`M${f1(p[0] + nx * w)} ${f1(p[1] + ny * w)}L${f1(tip[0])} ${f1(tip[1])}L${f1(p[0] - nx * w * 0.6)} ${f1(p[1] - ny * w * 0.6)}Z`} fill="#d7dbe2" stroke="#111" strokeWidth={1.2} />
      {glint > 0 && <g transform={`translate(${f1(tip[0])} ${f1(tip[1])})`} opacity={glint}><path d={`M${-0.08 * s} 0L${0.08 * s} 0M0 ${-0.08 * s}L0 ${0.08 * s}`} stroke="#fff" strokeWidth={Math.max(1.5, 0.008 * s)} /></g>}
    </g>
  );
};

// ================================================================= falling things
const ROCKS_HIT = [T.rock1, T.rock2, T.rock3];
const RUBBLE: V3 = [-3.0, 5.5, -0.15];
/** a rock chunk polygon in screen space */
const rockShape = (c: SP | V, r: number, seed: number, rot: number) => {
  const pts = Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2 + rot, rr = r * (0.7 + 0.45 * hash(seed * 9 + k)); return `${f1(c[0] + Math.cos(a) * rr)} ${f1(c[1] + Math.sin(a) * rr * 0.85)}`; });
  return "M" + pts.join("L") + "Z";
};
export const Rock: React.FC<{ B: Basis; L: Light; p: V3; r: number; seed: number; rot: number }> = ({ B, L, p, r, seed, rot }) => {
  const c = proj(B, p);
  if (!c || !onScreen(c, 100)) return null;
  const rr = r * c[2];
  if (rr < 0.8) return null;
  return <g><path d={rockShape(c, rr, seed, rot)} fill={mix(L.rock, L.rockHi, 0.25)} stroke="#08080a" strokeWidth={Math.max(0.8, rr * 0.12)} strokeLinejoin="round" /><path d={rockShape([c[0] - rr * 0.15, c[1] - rr * 0.2], rr * 0.55, seed + 3, rot)} fill={L.rockHi} opacity={0.35} /></g>;
};
/** the bag MONEY throws (176-186) and the rocks it knocks onto YOU (hits 198 / 211 / 224), the 2 time-lapse hits */
export const Throws: React.FC<{ B: Basis; L: Light; t: number; moneyHand: V3 | null; youShoulder: (f: number) => V3 }> = ({ B, L, t, moneyHand, youShoulder }) => {
  const out: React.ReactNode[] = [];
  if (t >= T.bag - 10 && t < T.bag + 40 && moneyHand) {
    const k = clamp((t - (T.bag - 10)) / 10);
    const start: V3 = moneyHand, end: V3 = [RUBBLE[0] - 0.1, RUBBLE[1] + 0.12, -0.2];
    const p: V3 = t < T.bag ? [lerp(start[0], end[0], k), lerp(start[1], end[1], k) + 0.7 * Math.sin(Math.PI * k), lerp(start[2], end[2], k)] : [end[0] + 0.01 * (t - T.bag), end[1] - 0.04 * Math.min(1, (t - T.bag) / 4), end[2]];
    out.push(<MoneyBag key="bag" B={B} p={p} r={0.15} rot={t < T.bag ? k * 160 : 160 + 8 * Math.exp(-(t - T.bag) / 3)} />);
  }
  // dust off the rubble ledge when the bag lands
  if (t >= T.bag && t < T.bag + 20) {
    const k = (t - T.bag) / 20;
    for (let i = 0; i < 8; i++) { const c = proj(B, [RUBBLE[0] + (hash(i) - 0.5) * 0.9 * (0.4 + k), RUBBLE[1] + 0.05 + 0.25 * k * hash(i * 3), -0.25]); if (c) out.push(<circle key={`d${i}`} cx={c[0]} cy={c[1]} r={(0.06 + 0.1 * k) * c[2]} fill={L.rockHi} opacity={0.4 * (1 - k)} filter="url(#yc-b6)" />); }
  }
  ROCKS_HIT.forEach((h, i) => {
    const t0 = h - 13 + (i === 0 ? 1 : 0), k = t - t0;
    if (k < 0 || k > 40) return;
    const target = youShoulder(h);
    const st: V3 = [RUBBLE[0] + 0.25 * i, RUBBLE[1] + 0.05, -0.2];
    let p: V3;
    if (t < h) { const u = k / (h - t0); p = [lerp(st[0], target[0], u), lerp(st[1], target[1] + 0.12, u * u), lerp(st[2], target[2] - 0.05, u)]; }
    else { const q = t - h; p = [target[0] + 0.03 * q, target[1] + 0.12 + 0.05 * q - 0.5 * G * q * q * 1.4, target[2] - 0.05 - 0.02 * q]; }
    out.push(<Rock key={`r${i}`} B={B} L={L} p={p} r={0.07 + 0.025 * i} seed={i + 4} rot={k * 0.4} />);
    if (t >= h && t < h + 6) {
      const c = proj(B, [target[0], target[1] + 0.1, target[2] - 0.08]);
      if (c) out.push(<Burst key={`b${i}`} c={c} r={0.22 * c[2] * (0.6 + 0.4 * ((t - h) / 6))} a={1 - (t - h) / 6} col={RED} />);
    }
  });
  [T.lapseHit1, T.lapseHit2].forEach((h, i) => {
    const k = t - (h - 8);
    if (k < 0 || k > 22) return;
    const target = youShoulder(h);
    const p: V3 = t < h ? [target[0] - 0.1 + 0.02 * k, target[1] + 0.12 + 0.5 * G * (h - t) * (h - t) * 4 + 0.04 * (h - t), target[2] - 0.08] : [target[0] + 0.04 * (t - h), target[1] + 0.12 - 0.5 * G * (t - h) ** 2 * 2, target[2] - 0.12];
    out.push(<Rock key={`lr${i}`} B={B} L={L} p={p} r={0.09} seed={i + 21} rot={k * 0.5} />);
    if (t >= h && t < h + 6) { const c = proj(B, [target[0], target[1] + 0.12, target[2] - 0.08]); if (c) out.push(<Burst key={`lb${i}`} c={c} r={0.22 * c[2]} a={1 - (t - h) / 6} col={RED} />); }
  });
  return <g>{out}</g>;
};
/** an impact star (red = injury) */
export const Burst: React.FC<{ c: SP | V; r: number; a: number; col: string }> = ({ c, r, a, col }) => {
  if (a <= 0.01) return null;
  const pts = Array.from({ length: 16 }, (_, k) => { const rr = k % 2 ? r * 0.45 : r; const an = (k / 16) * Math.PI * 2; return `${f1(c[0] + Math.cos(an) * rr)} ${f1(c[1] + Math.sin(an) * rr)}`; });
  return <g opacity={a}><path d={"M" + pts.join("L") + "Z"} fill={col} opacity={0.85} /><circle cx={c[0]} cy={c[1]} r={r * 0.35} fill="#fff" opacity={0.85} /></g>;
};
/** pebbles: knocked off by the stomp (they fall the whole 300 m, shrinking), trickling from the crack under his finger */
const PEB: { t0: number; p: V3; v: V3 }[] = [
  ...Array.from({ length: 9 }, (_, i) => ({ t0: T.stomp + i * 1.3, p: [HAND_R0[0] + (hash(i) - 0.5) * 0.12, 0.0, LIP_Z - 0.02] as V3, v: [(hash(i * 3) - 0.5) * 0.006, 0.006 * hash(i * 5), -0.004 - 0.004 * hash(i * 7)] as V3 })),
  ...Array.from({ length: 14 }, (_, i) => ({ t0: 430 + i * 12 + 6 * hash(i), p: [CRIMP[0] + (hash(i * 2) - 0.5) * 0.05, CRIMP[1] - 0.26, -0.04] as V3, v: [(hash(i * 4) - 0.5) * 0.004, 0, -0.003] as V3 })),
  ...Array.from({ length: 6 }, (_, i) => ({ t0: T.kick + i * 1.5, p: [LASTHOLD[0] + (hash(i * 9) - 0.5) * 0.3, LASTHOLD[1] + 0.05, -0.1] as V3, v: [(hash(i * 6) - 0.5) * 0.01, 0.004, -0.006] as V3 })),
];
export const Pebbles: React.FC<{ B: Basis; L: Light; t: number }> = ({ B, L, t }) => {
  const out: React.ReactNode[] = [];
  PEB.forEach((q, i) => {
    const k = t - q.t0;
    if (k < 0 || k > 200) return;
    const p: V3 = [q.p[0] + q.v[0] * k, q.p[1] + q.v[1] * k - 0.5 * G * k * k, q.p[2] + q.v[2] * k];
    const c = proj(B, p);
    if (!c || !onScreen(c, 20)) return;
    const r = Math.max(1.2, (0.012 + 0.012 * hash(i * 1.7)) * c[2]);
    out.push(<path key={i} d={rockShape(c, r, i, k * 0.3)} fill={mix(L.rock, L.rockHi, 0.3)} stroke="#000" strokeWidth={Math.max(0.6, r * 0.2)} />);
  });
  return <g>{out}</g>;
};

// ================================================================= the cornice + the last big hold
export const Cornice: React.FC<{ B: Basis; L: Light; t: number }> = ({ B, L, t }) => {
  const s = tau(t), brk = TAL_FALL.brk;
  const { x0, x1, d } = CORNICE;
  const yT = SUMMIT, yB = SUMMIT - 0.42;
  const out: React.ReactNode[] = [];
  const box = (xa: number, xb: number, off: V3, rot: number, key: string) => {
    const cx = (xa + xb) / 2, cy = (yT + yB) / 2;
    const R = (p: V3): V3 => { const x = p[0] - cx, y = p[1] - cy, c = Math.cos(rot), si = Math.sin(rot); return [cx + x * c - y * si + off[0], cy + x * si + y * c + off[1], p[2] + off[2]]; };
    const top = polyD(B, [[xa, yT, 0.05], [xb, yT, 0.05], [xb - 0.05, yT, -d], [xa + 0.06, yT, -d]].map((p) => R(p as V3)));
    const front = polyD(B, [[xa + 0.06, yT, -d], [xb - 0.05, yT, -d], [xb - 0.12, yB, -d * 0.6], [xa + 0.14, yB, -d * 0.55]].map((p) => R(p as V3)));
    const under = polyD(B, [[xa + 0.14, yB, -d * 0.55], [xb - 0.12, yB, -d * 0.6], [xb - 0.1, yB + 0.05, 0], [xa + 0.1, yB + 0.05, 0]].map((p) => R(p as V3)));
    if (under) out.push(<path key={`${key}u`} d={under} fill={mix(L.rockLo, "#000", 0.3)} />);
    if (front) out.push(<path key={`${key}f`} d={front} fill={mix(L.rock, L.rockLo, 0.25)} stroke="#000" strokeWidth={1.2} />);
    if (top) out.push(<path key={`${key}t`} d={top} fill={L.ledgeTop} stroke="#000" strokeWidth={1} />);
  };
  if (s < brk) {
    box(x0, x1, [0, 0, 0], 0, "c");
    // cracks from the kicks (360) running into it, growing through the hang; a wide one just before it goes
    const cr = sm(T.kick, T.kick + 10, t) * 0.6 + 0.4 * sm(430, 598, t) + 0.3 * sm(608, brk, s);
    if (cr > 0.01) {
      const pts: V3[] = [[x0 + 0.55, yB, -d * 0.55], [x0 + 0.6, yB + 0.12, -d * 0.7], [x0 + 0.5, yB + 0.24, -d * 0.85], [x0 + 0.58, yT, -d]];
      const n = Math.max(2, Math.round(pts.length * cr));
      const dd = lineD(B, pts.slice(0, n));
      const pc = proj(B, pts[1]);
      if (dd && pc) out.push(<path key="crk" d={dd} stroke="#050506" strokeWidth={Math.max(1, 0.02 * pc[2])} fill="none" strokeLinejoin="round" />);
    }
    // chips knocked off its underside by the kicks
  } else {
    const k = s - brk;
    box(x0, x0 + 0.55, [-0.04 * k, -0.5 * G * k * k, -0.01 * k], 0.02 * k, "a");
    box(x0 + 0.55, x1, [0.01 * k, -0.5 * G * k * k * 0.9, -0.015 * k], -0.03 * k, "b");
  }
  return <g>{out}</g>;
};
/** the last big hold (a jutting block under the cornice) and its fall after the kick */
export const LastHold: React.FC<{ B: Basis; L: Light; t: number }> = ({ B, L, t }) => {
  const k = t - T.kick;
  if (k > 160) return null;
  const off: V3 = k < 0 ? [0, 0, 0] : [0.004 * k, -0.5 * G * k * k, -0.012 * k];
  const rot = k < 0 ? 0 : k * 0.08;
  const p: V3 = [LASTHOLD[0] + off[0], LASTHOLD[1] - 0.04 + off[1], -0.1 + off[2]];
  return <Rock B={B} L={L} p={p} r={0.17} seed={77} rot={rot} />;
};

// ================================================================= mud pool + splashes
export const MudPool: React.FC<{ B: Basis; L: Light; t: number }> = ({ B, L, t }) => {
  const y = MUDL.y + 0.01, [x0, x1] = MUDL.pool, zc = -MUDL.d * 0.55, rz = MUDL.d * 0.38;
  const pts: V3[] = Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * Math.PI * 2; return [lerp(x0, x1, 0.5) + Math.cos(a) * (x1 - x0) * 0.5 * (0.93 + 0.07 * Math.sin(k * 2.1)), y, zc + Math.sin(a) * rz]; });
  const d = polyD(B, pts);
  if (!d) return null;
  const s = tau(t);
  const rip = [MC_SPLASH, TAL_FALL.splash].map((a, i) => ({ k: s - a, x: i ? TAL_FALL.x1 : -4.8 })).filter((r) => r.k > 0 && r.k < 60);
  return (
    <g>
      <path d={d} fill={mix(MUD, "#000", 0.15)} stroke={mix(MUD, "#000", 0.5)} strokeWidth={1.5} />
      <path d={d} fill={L.skyLow} opacity={0.12} />
      {rip.map((r, i) => { const ring: V3[] = Array.from({ length: 20 }, (_, k) => { const a = (k / 20) * Math.PI * 2, rr = 0.2 + 0.03 * r.k; return [r.x + Math.cos(a) * rr, y + 0.01, zc + Math.sin(a) * rr * 0.6]; }); const dd = polyD(B, ring); return dd ? <path key={i} d={dd} fill="none" stroke={mix(MUD, "#c8a27a", 0.5)} strokeWidth={2} opacity={1 - r.k / 60} /> : null; })}
    </g>
  );
};
export const Splashes: React.FC<{ B: Basis; t: number }> = ({ B, t }) => {
  const s = tau(t), out: React.ReactNode[] = [];
  [{ a: MC_SPLASH, x: -4.8, n: 52 }, { a: TAL_FALL.splash, x: TAL_FALL.x1, n: 36 }].forEach((sp, si) => {
    const k = s - sp.a;
    if (k < 0 || k > 45) return;
    for (let i = 0; i < sp.n; i++) {
      const h = (q: number) => hash(si * 100 + i * 3.7 + q * 1.3);
      const ang = h(1) * Math.PI * 2, v = 0.015 + 0.035 * h(2), vy = 0.03 + 0.06 * h(3);
      const y = MUDL.y + vy * k - 0.5 * G * k * k;
      if (y < MUDL.y - 0.02) continue;
      const c = proj(B, [sp.x + Math.cos(ang) * v * k, y, -0.75 + Math.sin(ang) * v * k * 0.5]);
      if (!c) continue;
      const r = Math.max(1.4, (0.02 + 0.03 * h(4)) * c[2]);
      out.push(<ellipse key={`${si}_${i}`} cx={c[0]} cy={c[1]} rx={r} ry={r * 1.3} fill={mix(MUD, "#7a5a3c", h(5))} stroke="#1a120a" strokeWidth={0.8} />);
    }
  });
  return <g>{out}</g>;
};

// ================================================================= the trophy, the phone
export const Trophy: React.FC<{ B: Basis; p: V3; spin: number; glow: number }> = ({ B, p, spin, glow }) => {
  const c = proj(B, p);
  if (!c || !onScreen(c, 200)) return null;
  const s = c[2] * 0.42 / 200; // ~0.42 m tall, drawn in a 200-unit box (base at 0, top at -200)
  if (s < 0.01) return null;
  return (
    <g transform={`translate(${f1(c[0])} ${f1(c[1])}) rotate(${f1(Math.sin(spin) * 40 + spin * 20)}) scale(${s.toFixed(4)})`}>
      {glow > 0.01 && <circle cx={0} cy={-120} r={160} fill={GOLD} opacity={0.4 * glow} filter="url(#yc-b16)" />}
      <rect x={-46} y={-26} width={92} height={26} rx={4} fill="#2a2a2e" stroke="#000" strokeWidth={5} />
      <path d="M-14 -26 L14 -26 L10 -70 L-10 -70Z" fill="#c9952b" stroke="#3a2606" strokeWidth={5} />
      <path d="M-58 -186 C-58 -110 -30 -78 0 -74 C30 -78 58 -110 58 -186Z" fill={GOLD} stroke="#3a2606" strokeWidth={6} />
      <path d="M-58 -170 C-96 -168 -96 -120 -46 -112" fill="none" stroke="#c9952b" strokeWidth={10} />
      <path d="M58 -170 C96 -168 96 -120 46 -112" fill="none" stroke="#c9952b" strokeWidth={10} />
      <path d="M-40 -176 C-40 -130 -24 -100 -8 -94" fill="none" stroke="#fff6d6" strokeWidth={9} opacity={0.75} />
    </g>
  );
};
export const Phone: React.FC<{ B: Basis; hand: V3; dir: V }> = ({ B, hand, dir }) => {
  const end: V3 = [hand[0] + dir[0] * 0.55, hand[1] + dir[1] * 0.55, hand[2]];
  const p0 = proj(B, hand), p1 = proj(B, end);
  if (!p0 || !p1) return null;
  const s = p1[2];
  return (
    <g>
      <path d={`M${f1(p0[0])} ${f1(p0[1])}L${f1(p1[0])} ${f1(p1[1])}`} stroke="#111" strokeWidth={Math.max(1, 0.018 * s)} />
      <rect x={p1[0] - 0.04 * s} y={p1[1] - 0.075 * s} width={0.08 * s} height={0.15 * s} rx={0.012 * s} fill="#111" stroke="#000" strokeWidth={1} />
      <rect x={p1[0] - 0.032 * s} y={p1[1] - 0.064 * s} width={0.064 * s} height={0.128 * s} rx={0.008 * s} fill="#7fd0ff" opacity={0.9} />
      <circle cx={p1[0]} cy={p1[1]} r={0.2 * s} fill="#7fd0ff" opacity={0.18} filter="url(#yc-b6)" />
    </g>
  );
};

// ================================================================= small feelings (screen space at a head)
/** a whistle blast: three short lines off the whistle + a puff */
export const WhistlePuff: React.FC<{ c: SP | V; k: number; a: number; dir?: number }> = ({ c, k, a, dir = -1 }) => {
  if (a < 0.02) return null;
  const r0 = 30 * k, r1 = (30 + 50 * (1 - a)) * k;
  return (
    <g opacity={a}>
      {[-30, 0, 30].map((an, i) => { const q = ((an + (dir < 0 ? 180 : 0)) * Math.PI) / 180; return <path key={i} d={`M${f1(c[0] + Math.cos(q) * r0)} ${f1(c[1] + Math.sin(q) * r0)}L${f1(c[0] + Math.cos(q) * (r1 + 30 * k))} ${f1(c[1] + Math.sin(q) * (r1 + 30 * k))}`} stroke="#fff" strokeWidth={Math.max(2, 7 * k)} strokeLinecap="round" />; })}
    </g>
  );
};
export const Breath: React.FC<{ c: SP | V; k: number; t: number; seed: number; a?: number; dir?: number }> = ({ c, k, t, seed, a = 1, dir = 1 }) => {
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 2; i++) {
    const per = 30, ph = ((t + i * 15 + seed * 7) % per) / per;
    if (ph > 0.55) continue;
    const q = ph / 0.55;
    out.push(<circle key={i} cx={c[0] + dir * (24 + 46 * q) * k} cy={c[1] + (6 - 18 * q) * k} r={(6 + 16 * q) * k} fill="#eef3f8" opacity={0.5 * a * (1 - q)} filter="url(#yc-b4)" />);
  }
  return <g>{out}</g>;
};
export const Sweat: React.FC<{ c: SP | V; k: number; t: number; seed: number; a?: number }> = ({ c, k, t, seed, a = 1 }) => {
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 3; i++) {
    const per = 22, ph = ((t + i * 7 + seed) % per) / per, side = i % 2 ? 1 : -1;
    const x = c[0] + side * (26 + 40 * ph) * k, y = c[1] - 18 * k + (-30 * ph + 120 * ph * ph) * k;
    out.push(<path key={i} d={`M${f1(x)} ${f1(y - 9 * k)}Q${f1(x + 6 * k)} ${f1(y)} ${f1(x)} ${f1(y + 5 * k)}Q${f1(x - 6 * k)} ${f1(y)} ${f1(x)} ${f1(y - 9 * k)}Z`} fill="#d9eefc" stroke="#0b0b0d" strokeWidth={1.5} opacity={a * (1 - ph)} />);
  }
  return <g>{out}</g>;
};
/** HA HA: red laughs rising off a mocking head */
export const Laughs: React.FC<{ c: SP | V; k: number; t: number; t0: number; t1: number; seed: number }> = ({ c, k, t, t0, t1, seed }) => {
  if (t < t0 || t > t1 + 20) return null;
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 8; i++) {
    const a0 = t0 + i * 6.5;
    if (a0 > t1) break;
    const q = (t - a0) / 22;
    if (q < 0 || q > 1) continue;
    const x = c[0] + (i % 2 ? 1 : -1) * (50 + 30 * q) * k + 10 * Math.sin(t * 0.5 + i) * k, y = c[1] - (40 + 130 * q) * k;
    const pop = q < 0.15 ? q / 0.15 : 1;
    out.push(<text key={i} x={x} y={y} textAnchor="middle" fontFamily='"Segoe UI", Arial, sans-serif' fontWeight={900} fontSize={(48 + 10 * (i % 3)) * k * pop} fill={RED} stroke="#000" strokeWidth={7 * k} paintOrder="stroke" opacity={1 - sm(0.7, 1, q)} transform={`rotate(${f1((i % 2 ? 1 : -1) * 12 + seed)} ${f1(x)} ${f1(y)})`}>HA</text>);
  }
  return <g>{out}</g>;
};
/** the thumb sticking up from LIFE's fist */
export const Thumb: React.FC<{ B: Basis; hand: V3 }> = ({ B, hand }) => {
  const a = proj(B, hand), b = proj(B, [hand[0] + 0.01, hand[1] + 0.09, hand[2]]);
  if (!a || !b) return null;
  return <path d={`M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}`} stroke="#9a9aa1" strokeWidth={Math.max(2, 0.03 * a[2])} strokeLinecap="round" />;
};

/** joints in 3-D for props that hang off a figure (hands, harness, shoulder) */
export const jointW = (p: Pose, k: "wL" | "wR" | "hip" | "sh" | "head"): V3 => joints3(p)[k];
export { solve, CATCH_L, FALL_END, SNAP };
