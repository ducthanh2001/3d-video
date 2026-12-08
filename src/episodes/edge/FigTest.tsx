// Test composition for the figure layer and the camera of "Edge" without the real set: a bare floor slab, the edge line,
// a ground plane and a gold disc, so poses, framing and timing can be checked while the set is built.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { KitDefs } from "../../kit/materials";
import { Stage } from "../hits/engine";
import { camAt } from "./cam";
import { EDGE_X, GOLD_CENTER, GROUND_Y, YOU_DESK } from "./events";
import { EdgeFigures } from "./figures";

const gTop = (x: number, z: number) => GROUND_Y + Math.max(0, 1.6 - 0.12 * ((x - GOLD_CENTER[0]) ** 2 + (z - GOLD_CENTER[2]) ** 2));
export const EdgeFigTest: React.FC = () => {
  const f = useCurrentFrame(), cam = camAt(f);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage cam={cam} bg="#9fb6c8">
        <ambientLight intensity={0.6} />
        <directionalLight position={[20, 30, 10]} intensity={2} />
        <mesh position={[(EDGE_X - 16) / 2, -0.2, 1]}><boxGeometry args={[EDGE_X + 16, 0.4, 16]} /><meshStandardMaterial color="#56606c" /></mesh>
        <mesh position={[EDGE_X - 0.05, 0.01, 1]}><boxGeometry args={[0.1, 0.02, 16]} /><meshStandardMaterial color="#e8e2d6" /></mesh>
        <mesh position={[YOU_DESK[0] + 0.75, 0.375, YOU_DESK[2]]}><boxGeometry args={[0.7, 0.75, 1.4]} /><meshStandardMaterial color="#e9ecef" /></mesh>
        <mesh position={[EDGE_X - 0.4, 0.55, -1.4]}><boxGeometry args={[0.4, 1.1, 0.1]} /><meshStandardMaterial color="#d33" emissive="#d33" /></mesh>
        <mesh position={[10, GROUND_Y - 0.1, 0]}><boxGeometry args={[30, 0.2, 30]} /><meshStandardMaterial color="#b9b2a4" /></mesh>
        <mesh position={[GOLD_CENTER[0], GROUND_Y, GOLD_CENTER[2]]} scale={[3.6, 1.6, 3.6]}><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#e0a92a" emissive="#5a3a00" /></mesh>
        <mesh position={[EDGE_X + 0.2, GROUND_Y / 2, 1]}><boxGeometry args={[0.4, -GROUND_Y, 16]} /><meshStandardMaterial color="#6f7d8c" /></mesh>
      </Stage>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0 }}>
        <KitDefs />
        <EdgeFigures f={f} cam={cam} goldTopY={gTop} />
        <text x={30} y={60} fontSize={44} fill="#ff0" fontFamily="Impact">edge f{f}</text>
      </svg>
    </AbsoluteFill>
  );
};
