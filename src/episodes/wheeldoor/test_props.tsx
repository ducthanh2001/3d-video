// Preview composition for the props agent (WDPropsTest in Root.tsx): wheels + door + dream + tower + coin + workshop,
// grey placeholder runners. Views change by frame (stage / door close-up / tower / hill; a split at 600-620).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { KitDefs } from "../../kit/materials";
import { Cam } from "../../kit/camera";
import { Hero, LOOK_GREY, POSES, RUN_STRIDE, run } from "../../kit/hero";
import { AXLE_Y, EDGE_X, GAP_END_X, NIGHT, PLATFORM_Y, S, WHEELS, WheelId, pathY, wheelAngle, wheelSpeed } from "./tl";
import { COIN_AT_FEET } from "./you";
import { padlockOf, padlockWorld, Coin, MyDream, RIN, Tower, WheelBack, WheelFront, Workshop } from "./props";

type CS = { x: number; y: number; z: number; r: number };
const C = (x: number, y: number, z: number): CS => ({ x, y, z, r: 0 });
const STAGE = C(-300, 1000, 0.55), CLOSE = C(330, 1000, 1.2), TOWER_V = C(-2330, 380, 0.45), HILL = C(1400, 900, 0.4);
const view = (t: number): CS => {
  if (t >= 10 && t < 30) return C(310, 1000, 2.0); // hook close
  if (t >= 528 && t < 556) return C(540, 1080, 1.5); // the kick
  if (t >= 690) { const b = padlockOf("w1", t).body; return C(b[0], b[1], 2.5); } // final ECU on a worker's padlock
  if (t >= 280 && t < 318) { const b = padlockWorld(t).body; return C(b[0] - 30, b[1] + 20, 3.5); } // latch ECU
  if (t >= 318 && t < 330) return CLOSE;
  if (t >= 595 && t < 600) return C(2450, 520, 1.3); // workshop close
  if (t >= 555 && t < 565) return C(2450, 520, 1.3);
  if (t >= 150 && t < 225) return TOWER_V;
  if (t >= 225 && t < 288) return CLOSE;
  if (t >= 288 && t < 321) return TOWER_V;
  if (t >= 455 && t < 481) return CLOSE;
  if (t >= 575 && t < 600) return HILL;
  return STAGE;
};

const Runner: React.FC<{ id: WheelId; t: number }> = ({ id, t }) => {
  const x = WHEELS[id].x, feet = AXLE_Y + RIN;
  if (id === "you" && t >= 540) { const px = Math.min(2300, 700 + (t - 560) * 9); return <Hero x={px} y={pathY(px)} pose={run(t / 20)} s={S} look={LOOK_GREY} />; }
  const moving = Math.abs(wheelSpeed(id, t)) > 0.5;
  const pose = moving ? run((wheelAngle(id, t) * RIN) / ((RUN_STRIDE * 0.84) / 0.36)) : POSES.stand();
  return <Hero x={x} y={feet} pose={pose} s={S} look={LOOK_GREY} shadow={0} />;
};

const World: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={-6000} y={-4000} width={12000} height={8000} fill={NIGHT} />
    <Workshop t={t} />
    {/* path + hill */}
    <path d={`M${GAP_END_X} ${PLATFORM_Y} ${Array.from({ length: 50 }, (_, i) => { const x = GAP_END_X + i * 60; return `L${x} ${pathY(x)}`; }).join(" ")} L${GAP_END_X + 3000} 3000 L${GAP_END_X} 3000 Z`} fill="#15171c" stroke="#555a64" strokeWidth={4} />
    {/* platform */}
    <rect x={-4000} y={PLATFORM_Y} width={4000 + EDGE_X} height={1400} fill="#1a1d23" stroke="#555a64" strokeWidth={4} />
    <Tower t={t} />
    {(["w2", "w1", "old", "you"] as WheelId[]).map((id) => (
      <g key={id}>
        <WheelBack id={id} t={t} />
        {id === "you" && <MyDream t={t} part="wall" />}
        <Runner id={id} t={t} />
        <WheelFront id={id} t={t} />
      </g>
    ))}
    <MyDream t={t} part="held" />
    <Coin t={t} rest={COIN_AT_FEET} />
  </g>
);

const Panel: React.FC<{ t: number; c: CS }> = ({ t, c }) => (
  <Cam f={t} keys={[]} state={() => c} blur={0}><World t={t} /></Cam>
);

export const WDPropsTest: React.FC = () => {
  const t = useCurrentFrame();
  const split = t >= 600 && t < 621;
  return (
    <AbsoluteFill style={{ background: NIGHT }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs />
        {!split && <Panel t={t} c={view(t)} />}
        {split && (
          <g>
            <defs><clipPath id="pt-top"><rect x={0} y={0} width={1080} height={960} /></clipPath><clipPath id="pt-bot"><rect x={0} y={960} width={1080} height={960} /></clipPath></defs>
            <g clipPath="url(#pt-top)"><g transform="translate(0 -480)"><Panel t={t} c={TOWER_V} /></g></g>
            <g clipPath="url(#pt-bot)"><g transform="translate(0 480)"><Panel t={t} c={C(-600, 1000, 0.5)} /></g></g>
            <line x1={0} y1={960} x2={1080} y2={960} stroke="#fff" strokeWidth={3} />
          </g>
        )}
        <text x={30} y={60} fill="#fff" fontSize={36} fontFamily="Arial">{t}</text>
      </svg>
    </AbsoluteFill>
  );
};
