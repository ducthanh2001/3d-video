// THEY CUT HIS ROPES. Thumbnail (1080x1920): top BEFORE panel = the boss sawing the rope over the abyss + "THEY WANTED HIM
// TO FALL." (FALL red); bottom AFTER panel = the glowing balloon above the cliff, the cutters on the ground + "HE FLEW." (gold).
import React from "react";
import { AbsoluteFill } from "remotion";
import { CamState } from "../../kit/camera";
import { GOLD, NIGHT } from "./tl";
import { CRScene } from "./scene";
import { HudDefs, ThumbText } from "./hud";

/** each panel renders the full scene with its own camera; the panel shows the frame's middle band y 480..1440 */
const Panel: React.FC<{ y: number; t: number; cam: CamState; id: string }> = ({ y, t, cam, id }) => (
  <svg x={0} y={y} width={1080} height={960} viewBox="0 480 1080 960" preserveAspectRatio="xMidYMid slice">
    <defs><clipPath id={id}><rect x={0} y={480} width={1080} height={960} /></clipPath></defs>
    <g clipPath={`url(#${id})`}><CRScene t={t} camO={cam} hud={false} /></g>
  </svg>
);
export const THUMB = {
  before: { t: 120, cam: { x: 745, y: 1060, z: 0.8, r: 0 } as CamState },
  after: { t: 585, cam: { x: 860, y: 300, z: 0.37, r: 0 } as CamState },
};
export const CRThumbImpl: React.FC = () => (
  <AbsoluteFill style={{ background: NIGHT }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <defs><HudDefs /></defs>
      <rect x={0} y={0} width={1080} height={1920} fill={NIGHT} />
      <Panel y={0} t={THUMB.before.t} cam={THUMB.before.cam} id="crt-a" />
      <Panel y={960} t={THUMB.after.t} cam={THUMB.after.cam} id="crt-b" />
      <rect x={0} y={951} width={1080} height={18} fill="#000" />
      <rect x={0} y={958} width={1080} height={4} fill={GOLD} opacity={0.8} />
      <ThumbText />
    </svg>
  </AbsoluteFill>
);
