// Preview composition for the world agent (CRWorldTest in Root.tsx): the world layers with white placeholders
// (basket box, a near-black envelope that lights at 540, stick cutters, three ropes).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Cam, CamState } from "../../kit/camera";
import { lerp } from "../../kit/core";
import { ATTACH, BASKET, ENVELOPE, GROUND_Y, STAKES, STAKE_TOP, basketY, envelopeGlow, sm, CUT } from "./tl";
import { Grain, STAGE_CAM, Vignette, WorldStack } from "./world";

const camState = (t: number): CamState => {
  const u = sm(556, 600, t);
  return { x: lerp(STAGE_CAM.x, 1000, u), y: lerp(STAGE_CAM.y, basketY(t) - 300, u), z: STAGE_CAM.z, r: 0 };
};

const Stick: React.FC<{ x: number; kneel?: boolean }> = ({ x, kneel }) => {
  const g = GROUND_Y, hip = kneel ? g - 70 : g - 150, sh = hip - 130;
  return (
    <g stroke="#f7f7f5" strokeWidth={14} strokeLinecap="round" fill="none">
      <line x1={x} y1={hip} x2={x} y2={sh} />
      <line x1={x} y1={hip} x2={x - 30} y2={g} /><line x1={x} y1={hip} x2={x + 30} y2={g} />
      <line x1={x} y1={sh + 10} x2={x + 60} y2={sh + 70} />
      <circle cx={x} cy={sh - 40} r={34} fill="#f7f7f5" />
    </g>
  );
};

export const CRWorldTest: React.FC = () => {
  const t = useCurrentFrame();
  const rim = basketY(t), bl = BASKET.x - BASKET.w / 2, g = envelopeGlow(t);
  const mouth = rim - ENVELOPE.mouthAbove, top = mouth - ENVELOPE.h, hw = ENVELOPE.w / 2;
  const env = `M${BASKET.x - 60} ${mouth} C${BASKET.x - hw} ${mouth - 260} ${BASKET.x - hw} ${top} ${BASKET.x} ${top} C${BASKET.x + hw} ${top} ${BASKET.x + hw} ${mouth - 260} ${BASKET.x + 60} ${mouth} Z`;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <Cam f={t} keys={[]} state={camState} blur={0}>
          <WorldStack t={t}>
            {/* envelope placeholder: near-black until 540, then lit */}
            <path d={env} fill={g > 0 ? "#ff9a2e" : "#06070a"} opacity={g > 0 ? 0.25 + 0.75 * g : 1} />
            {(Object.keys(STAKES) as (keyof typeof STAKES)[]).map((k) => t < CUT[k] && (
              <line key={k} x1={STAKES[k].x} y1={STAKE_TOP} x2={bl + ATTACH[k][0]} y2={rim + ATTACH[k][1]} stroke="#d8d2c4" strokeWidth={5} />
            ))}
            <rect x={bl} y={rim} width={BASKET.w} height={BASKET.h} fill="none" stroke="#f7f7f5" strokeWidth={5} />
            <Stick x={300} kneel /><Stick x={430} /><Stick x={520} kneel /><Stick x={590} />
          </WorldStack>
        </Cam>
        <Vignette t={t} />
        <Grain t={t} />
      </svg>
    </AbsoluteFill>
  );
};
