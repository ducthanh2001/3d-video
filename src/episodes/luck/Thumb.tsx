// LUCK thumbnail: ONE frame from the scene (after the gold ladder reveal: all 30 arrows gold bottom to top, YOU on the summit
// holding the SUCCESS trophy up, the archers across the gorge on the LEFT), mirrored like the film (scene.tsx does it),
// framed so the ladder runs down the middle, + the HUD's ThumbText:
//   top "THEY SHOT / 30 ARROWS" (30 red) · bottom "HE CLIMBED / THEM." (CLIMBED gold)
import React from "react";
import { AbsoluteFill } from "remotion";
import { SUMMIT_Y } from "./tl";
import { HudDefs, ThumbText } from "./hud";
import { LuckScene } from "./scene";
import { aimT } from "./cam";

/** summit lip at TRUE screen (600, 860); the ladder runs down from it past the bottom text */
const THUMB_CAM = aimT([0, SUMMIT_Y], [600, 860], 0.4);
/** after the reveal shimmer (every arrow gold), YOU holding the trophy up */
export const THUMB_T = 584;
export const LuckThumbImpl: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <defs><HudDefs /></defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <LuckScene t={THUMB_T} hud={false} camO={THUMB_CAM} fog={false} />
      <ThumbText topY={190} bottomY={1560} />
    </svg>
  </AbsoluteFill>
);
