// Test composition for the edge set: the office tower, the fog sea, the gold pile, with test camera keys + the frame number.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CamKey3, Stage, camTrack } from "../hits/engine";
import { EDGE_X, GOLD_CENTER, GROUND_Y, YOU_DESK } from "./events";
import { OfficeSet, officeEnv } from "./set";

const KEYS: CamKey3[] = [
  { f: 0, pos: [1.5, 2.2, 9], target: [5, 0.8, 0], fov: 50 },
  { f: 120, pos: [-4.4, 1.55, 6.8], target: [YOU_DESK[0] + 0.4, 0.95, YOU_DESK[2]], fov: 45 }, // the film's f33-56 desk shot
  { f: 220, pos: [4.9, 0.5, 2.5], target: [EDGE_X + 0.1, -0.25, 0.5], fov: 40 },
  { f: 575, pos: [EDGE_X + 0.3, 2.2, 0.6], target: [EDGE_X + 3, -12, 0.6], fov: 60 },
  { f: 612, pos: [EDGE_X + 2.6, -5.5, 0.6], target: [GOLD_CENTER[0], GROUND_Y, GOLD_CENTER[2]], fov: 60 },
  { f: 650, pos: [8, GROUND_Y + 1.2, 5], target: GOLD_CENTER, fov: 45 },
  { f: 760, pos: [12.5, GROUND_Y + 1.6, 3.2], target: [EDGE_X, 0, 0], fov: 55 },
];

export const EdgeSetTest: React.FC = () => {
  const f = useCurrentFrame(), cam = camTrack(f, KEYS), env = officeEnv(f);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage cam={cam} bg={env.bg} fog={env.fog} bloom={env.bloom} exposure={env.exposure}><OfficeSet f={f} cam={cam} /></Stage>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0 }}>
        <text x={30} y={60} fontSize={44} fill="#ff0" fontFamily="Impact">edge f{f}</text>
      </svg>
    </AbsoluteFill>
  );
};
