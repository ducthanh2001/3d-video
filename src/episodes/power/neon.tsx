// Neon stick figures (a glowing tube: wide soft halo, coloured tube, white-hot core, hollow dark head ring) + YOU's punch acting.
import React from "react";
import { V, ease, lerp, poly } from "../../kit/core";
import { BONE, HIP_H, Joints, POSES, Pose, mixPose, solvePose } from "../../kit/hero";
import { EMOTE } from "../../kit/acting";
import { B, DROP, G_SURF, HITS, IMPACT_Y, S_YOU, sm, tau, youX } from "./tl";

const H = HIP_H, AR = BONE.uArm + BONE.fArm;

/** a foot: the toe touches the ground when the ankle is lifted a little (on the toes), else points forward */
const toe = (a: V): V => (a[1] < -2 && a[1] > -24 ? [a[0] + Math.sqrt(Math.max(0, 24 * 24 - a[1] * a[1])), 0] : [a[0] + 20, a[1] + 2]);

export type NeonProps = {
  x: number; y: number; pose: Pose; s?: number; flip?: boolean; rot?: number; op?: number;
  color: string; core?: string; glow?: number; tube?: number;
  /** fist glow (near hand): radius px in local units, colour, alpha */
  fist?: { r: number; color: string; a: number };
  bandage?: number;
  label?: { text: string; color: string; a?: number };
  /** extra wide flame halo 0..1 */
  flame?: number; t?: number;
  /** dark outline under the tube so he reads against a bright sky 0..1 */
  ink?: number;
};
export const neonJoints = (pose: Pose) => solvePose(pose);
/** world position of a joint for a figure drawn at (x, y, s, flip) */
export const worldOf = (x: number, y: number, s: number, flip: boolean | undefined, p: V): V => [x + (flip ? -1 : 1) * p[0] * s, y + p[1] * s];

export const NeonFig: React.FC<NeonProps> = ({ x, y, pose, s = S_YOU, flip, rot = 0, op = 1, color, core = "#fff4e6", glow = 1, tube = 1, fist, bandage = 0, label, flame = 0, t = 0, ink = 0 }) => {
  const j: Joints = solvePose(pose);
  const segs = [poly(j.hip, j.kF, j.aF, toe(j.aF)), poly(j.sh, j.eF, j.wF), poly(j.hip, j.sh, j.neck), poly(j.hip, j.kN, j.aN, toe(j.aN)), poly(j.sh, j.eN, j.wN)].join(" ");
  const R = BONE.head * 1.02, hx = j.head[0], hy = j.head[1];
  const layer = (w: number, c: string, extra: React.SVGProps<SVGGElement> = {}) => (
    <g {...extra}>
      <path d={segs} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={hx} cy={hy} r={R} fill="none" stroke={c} strokeWidth={w} />
    </g>
  );
  const band = (w: V, e: V) => {
    const dx = e[0] - w[0], dy = e[1] - w[1], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
    const a: V = [w[0] + ux * 4, w[1] + uy * 4], b: V = [w[0] + ux * 30, w[1] + uy * 30];
    return (
      <g opacity={bandage}>
        <path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke="#fbf6ee" strokeWidth={15} strokeLinecap="round" />
        {[12, 21].map((k) => <path key={k} d={`M${w[0] + ux * k - uy * 7} ${w[1] + uy * k + ux * 7} L${w[0] + ux * (k + 3) + uy * 7} ${w[1] + uy * (k + 3) - ux * 7}`} stroke="#b9aea2" strokeWidth={1.5} />)}
      </g>
    );
  };
  return (
    <g opacity={op} transform={`translate(${x} ${y}) scale(${(flip ? -1 : 1) * s} ${s}) rotate(${rot})`}>
      {flame > 0 && (
        <g opacity={flame * (0.75 + 0.25 * Math.sin(t * 0.9))}>{layer(70, color, { filter: "url(#pw-b30)" })}</g>
      )}
      {layer(36, color, { filter: "url(#pw-b16)", opacity: 0.55 * glow })}
      {layer(17, color, { filter: "url(#pw-b6)", opacity: 0.9 * Math.min(1, glow) })}
      <circle cx={hx} cy={hy} r={R - 4} fill="#140406" opacity={0.92} />
      {ink > 0 && layer(9 * tube + 9, "#1a0500", { opacity: ink })}
      {layer(9 * tube, color)}
      {layer(3.6 * tube, core)}
      {fist && fist.a > 0 && (
        <g opacity={fist.a}>
          <circle cx={j.wN[0]} cy={j.wN[1]} r={fist.r * 2.2} fill={fist.color} filter="url(#pw-b16)" opacity={0.8} />
          <circle cx={j.wN[0]} cy={j.wN[1]} r={fist.r} fill={fist.color} filter="url(#pw-b6)" />
          <circle cx={j.wN[0]} cy={j.wN[1]} r={fist.r * 0.45} fill="#fff6ea" />
        </g>
      )}
      <circle cx={j.wN[0]} cy={j.wN[1]} r={9} fill={core} />
      <circle cx={j.wF[0]} cy={j.wF[1]} r={8} fill={core} opacity={0.9} />
      {bandage > 0 && <>{band(j.wN, j.eN)}{band(j.wF, j.eF)}</>}
      {label && (
        <g transform={`translate(${hx} ${hy - R - 26}) scale(${flip ? -1 : 1} 1)`} opacity={label.a ?? 1}>
          <text x={0} y={0} textAnchor="middle" fontFamily='Georgia, "Times New Roman", serif' fontWeight={700} fontSize={30} letterSpacing={3} fill={label.color} stroke="#000" strokeWidth={4} paintOrder="stroke">{label.text}</text>
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- YOU's poses (facing right; he punches straight UP)
export const GUARD = (): Pose => ({ hip: [-4, -H + 18], lean: 8, head: -22, hN: [34, -22], hF: [22, -8], elbow: 1, fN: [42, 0], fF: [-46, 0] });
/** crouched wind-up: knees bent deep, punching fist dropped low and back, eyes on the target above */
export const LOAD = (): Pose => ({ hip: [-14, -H + 80], lean: 24, head: -36, hN: [-34, 66], hF: [44, -18], elbow: 1, fN: [48, 0], fF: [-54, 0] });
/** the uppercut at contact: whole body extended, up on the toes, punching arm straight up, the other arm driven down */
export const EXT = (dx = 0): Pose => ({ hip: [4, -H - 16], lean: -6, head: -40, hN: [46 + dx, -AR + 12], hF: [-44, 46], elbow: 1, fN: [34, -12], fF: [-40, -20] });
/** bounced off: fist knocked down a little, knees giving */
export const RECOIL = (): Pose => ({ hip: [-2, -H + 8], lean: 6, head: -26, hN: [52, -AR + 54], hF: [-18, 40], elbow: 1, fN: [40, 0], fF: [-44, 0] });
/** shaking the hurt hand */
const PAINSHAKE = (t: number, k = 1): Pose => ({ hip: [-6, -H + 14], lean: 16, head: 26, hN: [42 + Math.sin(t * 1.3) * 16 * k, 26 + Math.cos(t * 1.3) * 9 * k], hF: [34, 36], elbow: 1, fN: [36, 0], fF: [-40, 0] });
const KNEEL_HOLD = (t: number): Pose => ({ hip: [-6, -102 + Math.sin(t * 0.5) * 1.2], lean: 26, head: 40, hN: [34, 34], hF: [42, 38], elbow: 1, fN: [70, 0], fF: [-92, -4] });
const KNEEL_LOOK = (t: number): Pose => ({ hip: [-6, -106], lean: 0, head: -40 + Math.sin(t * 0.08) * 2, hN: [26, 54], hF: [36, 58], elbow: 1, fN: [70, 0], fF: [-92, -4] });
/** on one knee, head bowed, fists closed: gathering himself */
const KNEEL_FOCUS = (t: number): Pose => ({ hip: [-6, -108 + Math.sin(t * 0.3) * 1], lean: 14, head: 16, hN: [30, 62], hF: [40, 64], elbow: 1, fN: [70, 0], fF: [-92, -4] });
/** sitting on the rock, chin on the hand, gazing up at the light */
const DREAM = (t: number): Pose => ({ hip: [0, -10 + Math.sin(t * 0.11) * 1.5], lean: 8, head: -36 + Math.sin(t * 0.07) * 4, hN: [30, -26], hF: [74, 46], elbow: 1, fN: [96, 0], fF: [112, 0] });
/** the last wind-up: coiled all the way back */
const WIND = (t: number): Pose => ({ hip: [-26, -H + 94], lean: 34, head: -40, hN: [-96, 52 + Math.sin(t * 2.1) * 1.5], hF: [62, -34], elbow: 1, fN: [52, 0], fF: [-66, 0] });
const FLY = (): Pose => ({ hip: [0, -H - 10], lean: -4, head: -30, hN: [40, -AR + 10], hF: [-18, 70], elbow: 1, fN: [14, -18], fF: [-16, 6] });
const PROUD = (t: number): Pose => ({ ...EMOTE.resolve(), head: 14 + Math.sin(t * 0.05) * 2, hip: [0, -H + Math.sin(t * 0.09) * 1.5] });

const cycle = (t: number, c0: number, c1: number, dx0: number, dx1: number, depth: number): Pose => {
  const gap = c1 - c0, u = t - c0;
  const rec = Math.min(6, gap * 0.3), snap = Math.max(2, Math.min(4, gap * 0.22));
  const L = mixPose(RECOIL(), LOAD(), depth);
  if (u < rec) return mixPose(EXT(dx0), RECOIL(), ease.out(u / rec));
  if (t < c1 - snap) return mixPose(RECOIL(), L, ease.inOut((u - rec) / (gap - rec - snap)));
  return mixPose(L, EXT(dx1), ease.in((t - (c1 - snap)) / snap));
};

export type YouState = { x: number; y: number; pose: Pose; flip?: boolean; rot?: number };
/** the ground under YOU: the flat top of the rock (his fist at full extension just touches the glass) */
export const PLAT = (() => { const j = solvePose(EXT()); return IMPACT_Y - j.wN[1] * S_YOU - 4; })();
export const JUMP_A = 605, JUMP_D = 21; // the jump through the hole, in slow-mo frames
const LAND_X = 1000;

export const youState = (t: number): YouState => {
  const x = youX(t), y = PLAT;
  // PAIN alone: 4 punches, each weaker, shaking the hand between them
  if (t < 75) {
    const pain = HITS.filter((h) => h.stage === 0);
    const k = Math.min(3, Math.floor(t / B)), c0 = pain[k].at, u = t - c0;
    if (k < 3) {
      const c1 = pain[k + 1].at, depth = 0.85 - k * 0.2;
      if (u < 4) return { x, y, pose: mixPose(EXT(), RECOIL(), ease.out(u / 4)) };
      if (u < 9) return { x, y, pose: mixPose(RECOIL(), PAINSHAKE(t, 0.6 + k * 0.3), ease.inOut((u - 4) / 5)) };
      if (t < c1 - 4) return { x, y, pose: mixPose(PAINSHAKE(t, 0.6 + k * 0.3), mixPose(RECOIL(), LOAD(), depth), ease.inOut((u - 9) / (c1 - 4 - c0 - 9))) };
      return { x, y, pose: mixPose(mixPose(RECOIL(), LOAD(), depth), EXT(), ease.in((t - (c1 - 4)) / 4)) };
    }
    if (u < 5) return { x, y, pose: mixPose(EXT(), RECOIL(), ease.out(u / 5)) };
    return { x, y, pose: mixPose(RECOIL(), PAINSHAKE(t, 1.4), ease.inOut((u - 5) / 6)) };
  }
  if (t < 150) {
    const p = t < 82 ? PAINSHAKE(t, 1.4) : mixPose(PAINSHAKE(t, 1.4), KNEEL_HOLD(t), ease.inOut((t - 82) / 16));
    return { x, y, pose: p };
  }
  // PURPOSE: "LOOK UP." — he looks up into the light, sits and dreams
  if (t < 178) return { x, y, pose: mixPose(KNEEL_HOLD(t), KNEEL_LOOK(t), ease.inOut((t - 162) / 14)) };
  if (t < 212) return { x, y, pose: mixPose(KNEEL_LOOK(t), DREAM(t), ease.inOut((t - 178) / 18)) };
  // the merge: back on one knee between the two spirits, listening, gathering himself
  if (t < 262) return { x, y, pose: mixPose(DREAM(t), KNEEL_LOOK(t), ease.inOut((t - 212) / 14)) };
  if (t < 292) return { x, y, pose: mixPose(KNEEL_LOOK(t), KNEEL_FOCUS(t), ease.inOut((t - 262) / 16)) };
  // "AGAIN." — explodes up out of the kneel straight into the first uppercut
  const first = HITS.find((h) => h.stage === 1)!;
  if (t < first.at) {
    if (t < first.at - 4) return { x, y, pose: mixPose(KNEEL_FOCUS(t), LOAD(), ease.inOut((t - 292) / (first.at - 4 - 292))) };
    return { x, y, pose: mixPose(LOAD(), EXT(), ease.in((t - (first.at - 4)) / 4)) };
  }
  // the grind
  const grind = HITS.filter((h) => h.stage >= 1 && h.stage <= 4);
  const lastG = grind[grind.length - 1];
  if (t < lastG.at) {
    let i = 0; while (grind[i + 1].at <= t) i++;
    const a = grind[i], b = grind[i + 1];
    return { x, y, pose: cycle(t, a.at, b.at, a.dx, b.dx, b.stage >= 3 ? 0.72 : 1) };
  }
  // breath-hold: recoil, then coil all the way back and wait; snap into punch #10,000
  if (t < DROP) {
    const u = t - lastG.at;
    if (u < 5) return { x, y, pose: mixPose(EXT(lastG.dx), RECOIL(), ease.out(u / 5)) };
    if (t < 588) return { x, y, pose: mixPose(RECOIL(), WIND(t), ease.inOut((t - lastG.at - 5) / (588 - lastG.at - 5))) };
    if (t < DROP - 4) return { x, y, pose: WIND(t) };
    return { x, y, pose: mixPose(WIND(t), EXT(), ease.in((t - (DROP - 4)) / 4)) };
  }
  // the drop: holds the punch, then springs up through the hole (slow-mo) and lands on the stub where they stood
  const ta = tau(t) - tau(JUMP_A);
  if (ta < 0) return { x, y, pose: EXT() };
  const u = ta / JUMP_D;
  if (u < 1) {
    const e = ease.inOut(u);
    const jx = lerp(x, LAND_X, e), jy = lerp(y, G_SURF, u) - 330 * Math.sin(Math.PI * u);
    const pose = u < 0.55 ? FLY() : mixPose(FLY(), POSES.jumpAir(), ease.inOut((u - 0.55) / 0.3));
    return { x: jx, y: jy, pose: u > 0.9 ? mixPose(pose, POSES.jumpLoad(), (u - 0.9) / 0.1) : pose };
  }
  const tl = ta - JUMP_D; // landed (slow-mo frames, ~real frames by now)
  const flipAt = 20;
  if (tl < 10) return { x: LAND_X, y: G_SURF, pose: mixPose(POSES.jumpLoad(), EMOTE.resolve(), ease.out(tl / 10)) };
  if (tl < flipAt) return { x: LAND_X, y: G_SURF, pose: EMOTE.resolve() };
  return { x: LAND_X, y: G_SURF, pose: mixPose(EMOTE.resolve(), PROUD(t), sm(flipAt, flipAt + 12, tl)), flip: true };
};
export const youJoints = (t: number) => { const s = youState(t); return { s, j: solvePose(s.pose) }; };
export const fistAt = (t: number): V => { const { s, j } = youJoints(t); return worldOf(s.x, s.y, S_YOU, s.flip, j.wN); };
