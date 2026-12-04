// SAME DEBT thumbnail: the two lanes as BEFORE/AFTER panels (no title / labels / bubbles; the rock numbers are hidden because
// the big ThumbText carries them).
//   top    RUN (frame 520): the home crushed under the rock, the couple apart at the two edges   + "RUN  −$52,000" in the title band
//   bottom HOLD (frame 530): the lit dream house, the couple hugging under it                     + "HOLD  $0" left of the hug
import React from "react";
import { AbsoluteFill } from "remotion";
import { LANES } from "./tl";
import { ThumbText } from "./hud";
import { BG, LaneSD, SDAllDefs } from "./scene";

export const THUMB_T = { run: 520, hold: 530 };
const SPLIT = LANES.hold.y0 - 10;
export const SameDebtThumbImpl: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <SDAllDefs />
      <defs>
        <clipPath id="sdth-top"><rect x={0} y={0} width={1080} height={SPLIT} /></clipPath>
        <clipPath id="sdth-bot"><rect x={0} y={SPLIT} width={1080} height={1920 - SPLIT} /></clipPath>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill={BG} />
      <LaneSD lane="run" t={THUMB_T.run} numbers={false} cam={false} />
      <LaneSD lane="hold" t={THUMB_T.hold} numbers={false} cam={false} />
      {/* one ThumbText per panel, each clipped to its half: RUN centred in the (empty) title band, HOLD shifted left, clear of the hug */}
      <g clipPath="url(#sdth-top)"><ThumbText topY={118} x={540} band={false} /></g>
      <g clipPath="url(#sdth-bot)"><ThumbText bottomY={1240} x={430} band={false} /></g>
    </svg>
  </AbsoluteFill>
);
