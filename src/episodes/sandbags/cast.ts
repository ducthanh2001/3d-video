// The three seated holders (THEM): poses as pure functions of the frame t (world metres, Y up).
// Each holder is authored in a seated LOCAL frame (x right, y up, z = the way the body faces), keyframed as parameter
// presets with smooth blends, then procedural layers (rope tugs, controller clicks, trembling) are added on top.
import { alt, CUT, HOLDERS, HolderId } from "./tl";
import { add, cross, ik2, mul, norm, P, Pose, sub, V3 } from "./rig";

const clamp01 = (u: number) => Math.min(1, Math.max(0, u));
const ease = (u: number) => { const c = clamp01(u); return c * c * (3 - 2 * c); };
const sm = (a: number, b: number, t: number) => ease((t - a) / (b - a));
const rot = (v: V3, axis: V3, a: number): V3 => { // Rodrigues
  const k = norm(axis), c = Math.cos(a), s = Math.sin(a), d = v[0] * k[0] + v[1] * k[1] + v[2] * k[2];
  const kx = cross(k, v);
  return [v[0] * c + kx[0] * s + k[0] * d * (1 - c), v[1] * c + kx[1] * s + k[1] * d * (1 - c), v[2] * c + kx[2] * s + k[2] * d * (1 - c)];
};
const n = (a: number, s: number) => Math.sin(a * 1.7 + s) * 0.6 + Math.sin(a * 3.1 + s * 2.3) * 0.4; // cheap smooth noise

/** seated pose parameters (local, body frame; hands + elbow poles in the chest-twisted frame) */
type SP = {
  yaw: number; pz: number; py: number; // body facing (world yaw), pelvis forward shift, pelvis height
  lean: number; side: number; twist: number; // torso lean back (+) / forward (-), side tilt (+ = toward right), chest yaw twist
  hp: number; hy: number; // head pitch (+ = down / forward), head yaw relative to chest
  haL: V3; haR: V3; poL: V3; poR: V3; // hand targets (local) and elbow pole offsets from the shoulder
  ftL: V3; ftR: V3; knL: V3; knR: V3; // foot targets (local) and knee pole offsets from the hip
};
const mixSP = (a: SP, b: SP, u: number): SP => {
  const o = {} as Record<string, number | V3>;
  for (const k of Object.keys(a) as (keyof SP)[]) {
    const x = a[k], y = b[k];
    o[k] = typeof x === "number" ? x + ((y as number) - x) * u : [(x as V3)[0] + ((y as V3)[0] - (x as V3)[0]) * u, (x as V3)[1] + ((y as V3)[1] - (x as V3)[1]) * u, (x as V3)[2] + ((y as V3)[2] - (x as V3)[2]) * u];
  }
  return o as SP;
};
/** keyframes [frame, preset]: holds each preset, blends smoothly between neighbouring keys */
const track = (keys: [number, SP][], t: number): SP => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [fa, a] = keys[i], [fb, b] = keys[i + 1];
    if (t < fb) return mixSP(a, b, ease((t - fa) / Math.max(1e-6, fb - fa)));
  }
  return keys[keys.length - 1][1];
};
const over = (base: SP, o: Partial<SP>): SP => ({ ...base, ...o });

type Built = { pose: Pose; grip: V3; frame: { r: V3; f: V3; u: V3 } /* chest frame (world) for props */ };

/** build a world pose from seated params at holder (x, z) */
const build = (s: SP, x: number, z: number, extra?: (p: Pose, toW: (v: V3) => V3, chest: { r: V3; f: V3; u: V3 }) => void): { pose: Pose; toW: (v: V3) => V3; chest: { r: V3; f: V3; u: V3 } } => {
  const fW: V3 = [Math.sin(s.yaw), 0, Math.cos(s.yaw)], rW: V3 = [Math.cos(s.yaw), 0, -Math.sin(s.yaw)];
  const toW = (v: V3): V3 => [x + rW[0] * v[0] + fW[0] * v[2], v[1], z + rW[2] * v[0] + fW[2] * v[2]];
  const dirW = (v: V3): V3 => [rW[0] * v[0] + fW[0] * v[2], v[1], rW[2] * v[0] + fW[2] * v[2]];
  const UP: V3 = [0, 1, 0];
  const pelvis = toW([0, s.py, s.pz]);
  // spine: lean about the body's right axis, side tilt about its forward axis
  let spine: V3 = rot(UP, rW, -s.lean); spine = rot(spine, fW, -s.side);
  const chest = add(pelvis, mul(spine, P.torso));
  // twisted chest frame
  const tf = rot(fW, UP, s.twist); const cr0 = rot(rW, UP, s.twist);
  const cu = spine; const cr = norm(sub(cr0, mul(cu, cr0[0] * cu[0] + cr0[1] * cu[1] + cr0[2] * cu[2]))); const cf = cross(cr, cu);
  void tf;
  const shL = add(sub(chest, mul(cu, 0.03)), mul(cr, -P.shoulderW)), shR = add(sub(chest, mul(cu, 0.03)), mul(cr, P.shoulderW));
  // head: pitch about chest right, yaw about world up
  let hd: V3 = rot(cu, cr, s.hp); hd = rot(hd, UP, s.hy);
  const neckDir = norm(add(cu, mul(sub(hd, cu), 0.45)));
  const neck = add(chest, mul(neckDir, P.neck));
  const head = add(neck, mul(hd, P.headR + 0.02));
  // arms: hands in the twisted frame (rotate local offsets by twist about the pelvis)
  const twl = (v: V3): V3 => { const c = Math.cos(s.twist), sn = Math.sin(s.twist); return [v[0] * c + v[2] * sn, v[1], -v[0] * sn + v[2] * c]; };
  const handW = (v: V3) => toW(twl(v));
  const aL = ik2(shL, handW(s.haL), P.upperArm, P.foreArm, add(shL, dirW(twl(s.poL))));
  const aR = ik2(shR, handW(s.haR), P.upperArm, P.foreArm, add(shR, dirW(twl(s.poR))));
  // legs
  const pr = rW; const hipL = add(pelvis, mul(pr, -P.hipW)), hipR = add(pelvis, mul(pr, P.hipW));
  const lL = ik2(hipL, toW(s.ftL), P.thigh, P.shin, add(hipL, dirW(s.knL)));
  const lR = ik2(hipR, toW(s.ftR), P.thigh, P.shin, add(hipR, dirW(s.knR)));
  const pose: Pose = {
    pelvis, chest, neck, head, shL, elL: aL.mid, haL: aL.end, shR, elR: aR.mid, haR: aR.end,
    hipL, knL: lL.mid, ftL: lL.end, hipR, knR: lR.mid, ftR: lR.end,
  };
  const ch = { r: cr, f: cf, u: cu };
  extra?.(pose, toW, ch);
  return { pose, toW, chest: ch };
};

// -------------------------------------------------------------------------------------------------- GAMER
// heavy sack: legs out, leaning back, chin on chest at the handheld; rope looped round the RIGHT forearm (basket is front-right)
const G0: SP = {
  yaw: HOLDERS.gamer.face, pz: 0, py: 0.1, lean: 0.34, side: -0.12, twist: 0, hp: 2.05, hy: 0.05,
  haL: [-0.09, 0.4, 0.3], haR: [0.09, 0.41, 0.31], poL: [-0.5, -0.4, -0.1], poR: [0.5, -0.4, -0.1],
  ftL: [-0.34, 0.05, 0.8], ftR: [0.3, 0.05, 0.68], knL: [-0.3, 1, 0.3], knR: [0.35, 1, 0.2],
};
const G_peek = over(G0, { hp: 1.2, hy: 0.45, lean: 0.3 });
const G_slack = over(G0, { lean: 0.46, side: -0.16, hp: 2.05, haR: [0.11, 0.33, 0.24] });
/** controller button presses (frames) - small thumb/forearm jabs; also the click SFX list */
export const CLICKS: number[] = [];
{ let f = 3, i = 0; while (f < 600) { CLICKS.push(Math.round(f)); f += 6 + ((i * 7) % 9) + (i % 4 === 3 ? 10 : 0); i++; } }
const clickPulse = (t: number) => { let v = 0; for (const c of CLICKS) { const u = t - c; if (u >= -1 && u < 5) v = Math.max(v, u < 0 ? 0.5 : Math.exp(-u / 1.6)); } return v; };
/** rope tension before a holder's cut: how far the basket is above its resting 1 m (0..1+) */
const tension = (id: HolderId, t: number) => (t >= CUT[id] ? 0 : clamp01((alt(t) - 1) / 1.2));

const gamerSP = (t: number): SP => {
  const keys: [number, SP][] = [[0, G0], [321, G0], [329, G_peek], [339, G_peek], [350, G0], [366, G0], [372, G_slack], [380, over(G_slack, { lean: 0.42 })], [600, over(G_slack, { lean: 0.42 })]];
  const s = track(keys, t);
  // rocking back at the cut: a quick rebound
  const u = t - CUT.gamer; if (u >= 0 && u < 30) s.lean += 0.12 * Math.exp(-u / 6) * Math.sin(u * 0.45);
  // rope tension tugs the right forearm up/out and pulls him forward a touch
  const k = tension("gamer", t); s.haR = add(s.haR, [0.06 * k, 0.12 * k, 0.05 * k]); s.lean -= 0.08 * k;
  // breathing + clicks
  const c = clickPulse(t); s.haL = add(s.haL, [0, -0.012 * c, 0.008 * c]); s.haR = add(s.haR, [0, -0.01 * c, 0.006 * c]); s.hp += 0.03 * c;
  s.lean += 0.012 * Math.sin(t * 0.13);
  return s;
};

// -------------------------------------------------------------------------------------------------- JEALOUS
// arms crossed, glaring up at the basket; the rope wrapped round his LEFT hand / pinned under the left arm (basket is front-left)
const BASKET_YAW_J = -1.05; // head yaw that faces the basket from his body frame
const J0: SP = {
  yaw: HOLDERS.jealous.face, pz: 0, py: 0.1, lean: -0.12, side: 0.04, twist: 0, hp: -0.42, hy: BASKET_YAW_J * 0.75,
  haL: [0.15, 0.44, 0.2], haR: [-0.14, 0.41, 0.23], poL: [-0.45, -0.4, 0.15], poR: [0.45, -0.4, 0.15],
  ftL: [-0.26, 0.05, 0.6], ftR: [0.2, 0.05, 0.64], knL: [-0.3, 1, 0.5], knR: [0.3, 1, 0.5],
};
const J_jut = over(J0, { hp: -0.62, lean: -0.2, pz: 0.02 });
// grab + yank: left hand reaches toward the rope (front-left, up), right arm points up at YOU
const J_reach = over(J0, { lean: -0.3, twist: -0.75, hp: -0.55, hy: -0.35, haL: [-0.26, 0.62, 0.48], poL: [-0.4, -0.5, 0], haR: [0.04, 0.92, 0.42], poR: [0.4, -0.3, 0] });
const J_yank = over(J0, { lean: 0.38, twist: -0.75, hp: -0.5, hy: -0.35, haL: [-0.24, 0.46, 0.02], poL: [-0.4, -0.4, -0.3], haR: [0.04, 0.95, 0.38], poR: [0.4, -0.3, 0] });
const J_point = over(J0, { lean: 0.1, twist: -0.75, hp: -0.6, hy: -0.4, haL: [-0.24, 0.47, 0.12], poL: [-0.4, -0.4, -0.3], haR: [0.03, 0.95, 0.45], poR: [0.4, -0.3, 0] });
const J_elbows = over(J0, {
  lean: 1.0, pz: 0.04, hp: -0.55, hy: -0.2, side: 0, haL: [-0.24, 0.05, 0.0], haR: [0.24, 0.05, 0.0], poL: [-0.3, -0.3, -0.6], poR: [0.3, -0.3, -0.6],
  ftL: [-0.3, 0.05, 0.75], ftR: [0.26, 0.05, 0.8],
});
const J_sulk = over(J0, { lean: -0.2, hp: 0.45, hy: 0.55, side: -0.05, haL: [0.15, 0.42, 0.21], haR: [-0.14, 0.4, 0.24] });
const jealousSP = (t: number): SP => {
  const keys: [number, SP][] = [
    [0, J0], [110, J0], [116, J_jut], [140, J_jut], [150, J0],
    [374, J0], [381, J_reach], [386, J_yank], [391, J_reach], [396, J_yank], [403, J_point], [414, J_point],
    [419, J_elbows], [430, J_elbows], [444, J_sulk], [600, J_sulk],
  ];
  const s = track(keys, t);
  // pointing jabs at YOU while he talks
  for (const j of [388, 398, 406]) { const u = t - j; if (u >= 0 && u < 8) { const k = Math.sin((u / 8) * Math.PI); s.haR = add(s.haR, [0, 0.05 * k, 0.07 * k]); } }
  // rebound bounce when he hits his elbows
  const u = t - CUT.jealous; if (u >= 5 && u < 22) s.lean += 0.07 * Math.exp(-(u - 5) / 4) * Math.sin((u - 5) * 0.8);
  const k = tension("jealous", t); s.lean -= 0.06 * k; s.haL = add(s.haL, [-0.04 * k, 0.04 * k, 0.04 * k]);
  s.lean += 0.01 * Math.sin(t * 0.11 + 1);
  return s;
};

// -------------------------------------------------------------------------------------------------- SELF (hooded "?" = YOU)
// back to the camera (+z), curled, clutching the rope that runs over his RIGHT shoulder to the basket behind him.
const YAW_S = HOLDERS.self.face; // pi: facing -z
const S_FACE = YAW_S + 2.99; // turned round (through his right) to face the basket (world yaw ~ -0.15)
const S0: SP = {
  yaw: YAW_S, pz: 0, py: 0.1, lean: -0.5, side: 0.06, twist: 0, hp: 0.65, hy: 0,
  haL: [0.14, 0.5, 0.22], haR: [0.24, 0.58, 0.1], poL: [-0.3, -0.45, 0.2], poR: [0.4, -0.45, 0.15],
  ftL: [-0.17, 0.05, 0.58], ftR: [0.15, 0.05, 0.6], knL: [-0.2, 1, 0.5], knR: [0.2, 1, 0.5],
};
const S_look = over(S0, { lean: -0.2, twist: 1.25, hp: -0.55, hy: 0.85, side: -0.06, haL: [0.2, 0.52, 0.16], haR: [0.26, 0.62, 0.02] });
const S_plead = over(S0, { yaw: S_FACE, lean: -0.12, twist: 0, hp: -0.62, hy: 0, side: 0, haL: [-0.02, 0.5, 0.27], haR: [0.05, 0.54, 0.29], poL: [-0.4, -0.4, 0], poR: [0.4, -0.4, 0], ftL: [-0.2, 0.05, 0.62], ftR: [0.2, 0.05, 0.64] });
const S_drag = over(S_plead, {
  lean: 0.62, hp: -0.5, pz: -0.03, haL: [-0.03, 0.52, 0.34], haR: [0.04, 0.56, 0.4], poL: [-0.45, -0.3, -0.1], poR: [0.45, -0.3, -0.1],
  ftL: [-0.2, 0.05, 0.85], ftR: [0.22, 0.05, 0.84], knL: [-0.2, 1, 0.4], knR: [0.2, 1, 0.4],
});
const S_lie = over(S_drag, {
  lean: 1.36, pz: -0.02, py: 0.08, hp: -0.25, side: 0, haL: [-0.72, 0.06, -0.3], haR: [0.74, 0.06, -0.24], poL: [-0.3, 0.3, 0.2], poR: [0.3, 0.3, 0.2],
  ftL: [-0.28, 0.05, 0.84], ftR: [0.3, 0.05, 0.82], knL: [-0.3, 1, 0.1], knR: [0.3, 1, 0.1],
});
const selfSP = (t: number): SP => {
  const keys: [number, SP][] = [
    [0, S0], [434, S0], [446, S_look], [450, S_look], [464, S_plead], [467, S_plead], [489, S_drag],
    [540, S_drag], [556, S_lie], [600, S_lie],
  ];
  const s = track(keys, t);
  // clutches tighter during "WHAT IF WE FALL?": shoulders hunch, hands squeeze in, little pleading nods up
  const pl = sm(450, 456, t) * (1 - sm(462, 468, t)); s.lean -= 0.06 * pl; s.hp -= 0.08 * pl * (0.5 + 0.5 * Math.sin(t * 0.5));
  // trembling hold in the silence (and building through the drag)
  const tr = sm(472, 489, t) * (1 - sm(538, 541, t));
  if (tr > 0) {
    s.haL = add(s.haL, [0.006 * tr * n(t * 2.1, 1), 0.006 * tr * n(t * 2.3, 2), 0]);
    s.haR = add(s.haR, [0.006 * tr * n(t * 2.2, 3), 0.006 * tr * n(t * 1.9, 4), 0]);
    s.lean += 0.012 * tr * n(t * 1.7, 5); s.hp += 0.015 * tr * n(t * 1.3, 6);
  }
  // soft settle after landing on his back (one gentle bounce), then slow relieved breathing
  const u = t - CUT.self; if (u >= 14 && u < 40) s.lean -= 0.04 * Math.exp(-(u - 14) / 5) * Math.sin((u - 14) * 0.5);
  if (t >= 556) { s.lean -= 0.012 * Math.sin(t * 0.12); }
  const k = tension("self", t); s.lean -= 0.04 * k;
  return s;
};

// -------------------------------------------------------------------------------------------------- API
const SP_OF: Record<HolderId, (t: number) => SP> = { gamer: gamerSP, jealous: jealousSP, self: selfSP };
const memo = new Map<string, Built>();
const get = (id: HolderId, t: number): Built => {
  const key = id + ":" + t; const m = memo.get(key); if (m) return m;
  const h = HOLDERS[id]; const s = SP_OF[id](t);
  const { pose, chest } = build(s, h.x, h.z);
  const p = pose; let grip: V3;
  if (id === "gamer") grip = add(add(mul(p.elR, 0.45), mul(p.haR, 0.55)), [0, 0.035, 0]); // loop round the right forearm
  else if (id === "jealous") {
    const crossed = 1 - sm(374, 380, t) + sm(430, 444, t); // crossed: rope pinned under the left arm (mid forearm); else in the left fist
    const fore = add(mul(p.elL, 0.5), mul(p.haL, 0.5));
    const c = clamp01(crossed); grip = add(mul(fore, c), mul(p.haL, 1 - c));
  } else {
    const cl = sm(446, 462, t); grip = add(mul(p.haR, 1 - cl * 0.5), mul(p.haL, cl * 0.5)); // right fist on the shoulder -> both fists
  }
  const b = { pose, grip, frame: chest };
  if (memo.size > 400) memo.clear();
  memo.set(key, b); return b;
};
export const holderPose = (id: HolderId, t: number): Pose => get(id, t).pose;
export const holderHead = (id: HolderId, t: number): V3 => get(id, t).pose.head;
export const ropeGrip = (id: HolderId, t: number): V3 => get(id, t).grip;
export const holderChest = (id: HolderId, t: number) => get(id, t).frame;
/** self opacity (the integrator fades him out after the last cut) */
export const selfOpacity = (t: number) => 0.8 * (1 - sm(545, 575, t));
/** hood fall 0 (on the head) -> 1 (fallen back behind the neck) */
export const hoodFall = (t: number) => sm(436, 446, t);

/** SFX cue frames (for the sound agent) */
export const CAST_SFX = {
  clicks: CLICKS,
  gamerSlackArmDrop: CUT.gamer + 1,
  jealousJut: 112, jealousYanks: [385, 395], jealousPointJabs: [388, 398, 406], jealousFallOnElbows: 418, jealousSitUpSulk: 438,
  hoodFalls: 438, selfTurn: 452, selfDragStart: 467, selfFallBack: 552,
};
