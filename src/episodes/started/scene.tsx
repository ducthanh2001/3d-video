// "MOTIVATION GETS YOU STARTED. / DISCIPLINE KEEPS YOU GOING." The whole frame: which scene is on, the cuts between them
// (each a different transition, all cut on action), the one mild shake (S4, at the drop) and the top line.
//   150  S1 -> S2  LIGHTS OUT: the gym lamp flickers and dies on MOTIVATION panting; the dark room, the match flares at 158
//   266  S2 -> S3  WHIP-PAN right (horizontal smear) out of the dawn room onto the road at dawn
//   390  S3 -> S4  MATCH CUT: the white KM 1 post -> a shovel handle standing in the sand at the same spot of the screen
//   831  S4 -> S1  WHIP-PAN up (vertical smear) back to the push-ups; frame 839 = the frame before frame 0
import React from "react";
import { clamp, ease } from "../../kit/core";
import { BG, SC } from "./tl";
import { GymDefs, S1 } from "./s1";
import { RoomDefs, S2 } from "./s2";
import { RoadDefs, S3 } from "./s3";
import { S4, S4Defs } from "./s4";
import { TopLine } from "./hud";

export const Defs: React.FC = () => (
  <defs>
    {[3, 6, 16, 30].map((s) => <filter key={s} id={`st-b${s}`} filterUnits="userSpaceOnUse" x={-20000} y={-20000} width={40000} height={40000}><feGaussianBlur stdDeviation={s} /></filter>)}
    {[6, 16].map((s) => <filter key={`k${s}`} id={`kt-b${s}`} filterUnits="userSpaceOnUse" x={-20000} y={-20000} width={40000} height={40000}><feGaussianBlur stdDeviation={s} /></filter>)}
    {[10, 24, 44].map((s) => <filter key={`h${s}`} id={`st-wh${s}`} filterUnits="userSpaceOnUse" x={-20000} y={-20000} width={40000} height={40000}><feGaussianBlur stdDeviation={`${s} 0`} /></filter>)}
    {[10, 24, 44].map((s) => <filter key={`v${s}`} id={`st-wv${s}`} filterUnits="userSpaceOnUse" x={-20000} y={-20000} width={40000} height={40000}><feGaussianBlur stdDeviation={`0 ${s}`} /></filter>)}
    <GymDefs />
    <RoomDefs />
    <RoadDefs />
    <S4Defs />
  </defs>
);

const blurId = (k: number, dir: "h" | "v") => (k < 0.08 ? undefined : `url(#st-w${dir}${k < 0.35 ? 10 : k < 0.7 ? 24 : 44})`);
/** a whip: the outgoing scene slides out and the incoming slides in, smeared along the move */
const Whip: React.FC<{ t: number; at: number; dur: number; dir: "h" | "v"; a: React.ReactNode; b: React.ReactNode }> = ({ t, at, dur, dir, a, b }) => {
  const k = clamp((t - at) / dur), e = ease.inOut(k);
  const D = dir === "h" ? 1080 : 1920;
  const off = (o: number) => (dir === "h" ? `translate(${o.toFixed(1)} 0)` : `translate(0 ${o.toFixed(1)})`);
  const speed = Math.sin(Math.PI * k);
  return (
    <g>
      {k < 1 && <g transform={off(-e * D)} filter={blurId(speed, dir)}>{a}</g>}
      {k > 0 && <g transform={off((1 - e) * D)} filter={blurId(speed, dir)}>{b}</g>}
    </g>
  );
};

export const StartedScene: React.FC<{ t: number; hud?: boolean }> = ({ t, hud = true }) => {
  let body: React.ReactNode;
  const W2 = 264, W2D = 8, WL = SC.loop, WLD = 6;
  if (t < SC.s1[1]) body = <S1 u={t} />;
  else if (t < W2) body = <S2 t={t} />;
  else if (t < W2 + W2D) body = <Whip t={t} at={W2} dur={W2D} dir="h" a={<S2 t={t} />} b={<S3 t={Math.max(t, SC.s3[0])} />} />;
  else if (t < SC.s4[0]) body = <S3 t={t} />;
  else if (t < WL) body = <S4 t={t} />;
  else if (t < WL + WLD) body = <Whip t={t} at={WL} dur={WLD} dir="v" a={<S4 t={t} />} b={<S1 u={t - 840} />} />;
  else body = <S1 u={t - 840} />;
  return (
    <g>
      <Defs />
      <rect x={0} y={0} width={1080} height={1920} fill={BG} />
      {body}
      {hud && <TopLine t={t} />}
    </g>
  );
};
