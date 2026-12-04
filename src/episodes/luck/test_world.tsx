// Preview composition owned by the World agent (LKWorldTest in Root.tsx), contract v4: the whole world through the film with a
// simple camera (z 0.85) that follows a dummy climber up the 30-arrow ladder, pulls back to the wide reveal 528-588 (z 0.32) and
// holds, then returns to the summit. Dummies: an orange box for YOU, grey boxes for the archers; the trophy rests, then rises
// overhead 512-524 (world.defaultTrophyAt).
// MIRRORED like the film by default (translate(1080 0) scale(-1 1): archers on the LEFT) so the counter-flipped text is checked.
// inputProps: { wide: true } (z 0.32 all film) · { mirror: false } (raw world) · { follow: i } (camera on arrow i's head, z 0.85)
import React from "react";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ease, lerp } from "../../kit/core";
import { ARCHERS, ARCHER_LEDGE, GREY, MIRROR, ORANGE, SUMMIT_Y, arrowY, sm } from "./tl";
import {
  Arrows, Cam, Effects, FarCliff, Held, LKWorldDefs, MidCliff, NeverArrow, Sky, Summit, Trophy, Wall, arrowState, camTransform,
  defaultTrophyAt, neverState, topArrow,
} from "./world";

/** dummy hip height: the top arrow he can reach + 260, smoothed; then up onto the summit 500-508 */
const hipRaw = (t: number) => Math.min(-330, arrowY(Math.max(1, Math.min(29, topArrow(t)))) + 260);
const hipY = (t: number) => {
  let s = 0; for (let k = 0; k < 8; k++) s += hipRaw(Math.max(0, t - k * 2)); const h = s / 8;
  return t < 482 ? h : t < 500 ? lerp(h, SUMMIT_Y + 500, ease.inOut(Math.min(1, (t - 482) / 6))) : lerp(SUMMIT_Y + 500, SUMMIT_Y - 260, ease.inOut(Math.min(1, (t - 500) / 8)));
};
const held = (t: number): Held[] => {
  if (t >= 482 && t < 500) {
    const a = t < 484 ? Math.PI / 2 : Math.PI / 2 + ((t - 484) / 16) * Math.PI * 2; // the 360 swing: pull from the grip to his hip
    return [{ i: 30, load: 1, at: 0.25, pull: [Math.cos(a), Math.sin(a)] }];
  }
  const n = Math.min(29, topArrow(t));
  return n > 6 && t < 482 ? [{ i: n - 1, load: 0.6, at: 0.45 }, { i: n - 4, load: 1, at: 0.4 }] : [];
};

export const LKWorldTest: React.FC = () => {
  const t = useCurrentFrame();
  const ip = getInputProps() as { wide?: boolean; mirror?: boolean; follow?: number };
  const wide = Boolean(ip.wide), mirror = ip.mirror ?? MIRROR, follow = ip.follow;
  const hy = hipY(t);
  const close: Cam = { cx: 230, cy: hy - 120, ax: 540, ay: 1000, z: 0.85 };
  const far: Cam = { cx: 520, cy: -1700, ax: 540, ay: 960, z: 0.32 };
  const k = sm(526, 560, t) * (1 - sm(620, 660, t));
  let cam: Cam = wide ? far : {
    cx: lerp(close.cx, far.cx, k), cy: lerp(close.cy, far.cy, k), ax: 540, ay: lerp(close.ay, far.ay, k),
    z: 1 / lerp(1 / close.z, 1 / far.z, k),
  };
  if (follow) {
    const h = follow >= 30 ? neverState(t).head : arrowState(follow, t).head;
    cam = { cx: h[0] + 120, cy: h[1] - 40, ax: 540, ay: 960, z: 0.85 };
  }
  const youX = t < 500 ? 60 : lerp(60, -120, sm(500, 508, t));
  const trophy = defaultTrophyAt(t);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <defs><LKWorldDefs /></defs>
        <g transform={mirror ? "translate(1080 0) scale(-1 1)" : undefined}>
          <Sky t={t} cam={cam} />
          <MidCliff t={t} cam={cam} />
          <FarCliff t={t} cam={cam} />
          <g transform={camTransform(cam)}>
            {ARCHERS.map((a, i) => <rect key={a.id} x={a.x - 40} y={ARCHER_LEDGE.y - (i ? 480 : 560)} width={80} height={i ? 480 : 560} fill="none" stroke={GREY} strokeWidth={8} opacity={0.6} />)}
          </g>
          <Wall t={t} cam={cam} />
          <Summit t={t} cam={cam} />
          <Trophy t={t} cam={cam} at={trophy} />
          <Arrows t={t} cam={cam} heldArrows={held} />
          <NeverArrow t={t} cam={cam} heldArrows={held} />
          <g transform={camTransform(cam)}>
            <rect x={youX - 40} y={hy - 300} width={80} height={560} fill="#1a0c04" stroke={ORANGE} strokeWidth={9} opacity={0.6} />
          </g>
          <Effects t={t} cam={cam} />
        </g>
        <text x={20} y={1900} fill="#666" fontSize={28}>{wide ? "WIDE " : ""}{mirror ? "MIRROR " : ""}{follow ? `ARROW ${follow} ` : ""}f{t}</text>
      </svg>
    </AbsoluteFill>
  );
};
