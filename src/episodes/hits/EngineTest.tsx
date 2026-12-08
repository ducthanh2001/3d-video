// Smoke test of the 2.5D engine (composition HitsEngineTest, 60 frames): a lit low-poly rock on sand, a sun, and a 2D
// stick figure standing next to the rock at its projected point while the camera orbits. If the canvas renders a single
// flat colour, WebGL is not running (check --gl=angle and three@0.186.1).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Hero, POSES } from "../../kit/hero";
import { KitDefs } from "../../kit/materials";
import { Cam3, LOOK, Stage, V3, figS, orbit, project } from "./engine";

const FEET: V3 = [1.6, 0, 0];
export const HitsEngineTest: React.FC = () => {
  const f = useCurrentFrame();
  const cam: Cam3 = { pos: orbit([0, 0, 0], 9, 2.2, -0.6 + f * 0.02), target: [0, 1.2, 0], fov: 40 };
  const p = project(cam, FEET), s = figS(cam, FEET);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage cam={cam} bg={LOOK.dawnHigh}>
        <hemisphereLight args={["#ffe2b8", "#2a3140", 0.7]} />
        <directionalLight position={[-6, 8, 4]} intensity={2.2} color="#ffd9a0" castShadow />
        <mesh position={[0, 1.2, 0]} castShadow><icosahedronGeometry args={[1.3, 1]} /><meshStandardMaterial color={LOOK.rock} flatShading roughness={0.9} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[80, 80, 30, 30]} /><meshStandardMaterial color={LOOK.sand} flatShading roughness={1} /></mesh>
        <mesh position={[-30, 12, -60]}><sphereGeometry args={[4, 24, 16]} /><meshBasicMaterial color={[4, 3.4, 2.2]} toneMapped={false} /></mesh>
      </Stage>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0 }}>
        <KitDefs />
        <Hero x={p.x} y={p.y} pose={POSES.idle(f)} s={s} />
        <text x={540} y={140} textAnchor="middle" fontFamily="Impact" fontSize={60} fill="#fff">ENGINE TEST f{f}</text>
      </svg>
    </AbsoluteFill>
  );
};
