// THE DOOR WAS NEVER LOCKED. Thumbnail (1080x1920): top BEFORE panel = YOU running in the red COMFORT ZONE wheel, his old self
// in the next wheel, the boss tower glowing + "HE NEVER MOVED." (MOVED red); bottom AFTER panel = YOU outside the circle on the
// gold hill holding his drawing up to the dawn (v2.3: nobody follows) + "HE STEPPED OUT." (STEPPED OUT gold).
import React from "react";
import { AbsoluteFill } from "remotion";
import { Cam, CamState } from "../../kit/camera";
import { GOLD, NIGHT } from "./tl";
import { WDScene } from "./scene";
import { HudDefs, ThumbText } from "./hud";

/** each panel renders the full scene with its own camera; the panel shows the frame's middle band y 480..1440 */
const Panel: React.FC<{ y: number; t: number; cam: CamState; id: string; extra?: React.ReactNode }> = ({ y, t, cam, id, extra }) => (
  <svg x={0} y={y} width={1080} height={960} viewBox="0 480 1080 960" preserveAspectRatio="xMidYMid slice">
    <defs><clipPath id={id}><rect x={0} y={480} width={1080} height={960} /></clipPath></defs>
    <g clipPath={`url(#${id})`}>
      <WDScene t={t} camO={cam} hud={false} />
      {extra && <Cam f={t} keys={[]} state={() => cam} blur={0}>{extra}</Cam>}
    </g>
  </svg>
);
export const THUMB = {
  before: { t: 120, cam: { x: -60, y: 820, z: 0.55, r: 0 } as CamState },
  after: { t: 620, cam: { x: 790, y: 1130, z: 0.66, r: 0 } as CamState },
};
export const WDThumbImpl: React.FC = () => (
  <AbsoluteFill style={{ background: NIGHT }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <defs><HudDefs /></defs>
      <rect x={0} y={0} width={1080} height={1920} fill={NIGHT} />
      <Panel y={0} t={THUMB.before.t} cam={THUMB.before.cam} id="wdt-a" />
      <Panel y={960} t={THUMB.after.t} cam={THUMB.after.cam} id="wdt-b" />
      <rect x={0} y={951} width={1080} height={18} fill="#000" />
      <rect x={0} y={958} width={1080} height={4} fill={GOLD} opacity={0.8} />
      <ThumbText />
    </svg>
  </AbsoluteFill>
);
