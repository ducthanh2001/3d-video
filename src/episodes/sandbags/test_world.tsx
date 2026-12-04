// Preview composition for the world agent (SBWorldTest in Root.tsx). inputProps { view: 'ground' | 'up' | 'aerial' | 'above' }.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { alt, CLOUD_Y, HOLDERS, WHITE } from "./tl";
import { Post, WorldScene, flameDefault } from "./world";

type View = "ground" | "up" | "aerial" | "above";
const CamRig: React.FC<{ t: number; view: View }> = ({ t, view }) => {
  const { camera } = useThree(); const cam = camera as THREE.PerspectiveCamera;
  const a = alt(t);
  if (view === "ground") { cam.fov = 62; cam.position.set(0.4, 2.2, 12.5); cam.lookAt(0, 2.4, 0); }
  else if (view === "up") { cam.fov = 60; cam.position.set(0.3, a + 1.6, 0.4); cam.lookAt(0, a + 1.6 + 70, -60); }
  else if (view === "aerial") { cam.fov = 40; cam.position.set(10, a + 60, 26); cam.lookAt(0, 0, 0); }
  else { cam.fov = 45; cam.position.set(0, Math.max(a + 6, CLOUD_Y + 22), 28); cam.lookAt(0, Math.max(a + 4, CLOUD_Y + 16), -100); }
  cam.near = 0.1; cam.far = 8000; cam.updateProjectionMatrix();
  return null;
};

const holderMat = new THREE.MeshStandardMaterial({ color: "#9a9ca2", roughness: 0.8 });
const whiteMat = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.7 });
const Placeholders: React.FC<{ t: number; envelope: boolean }> = ({ t, envelope }) => {
  const a = alt(t);
  return (
    <group>
      {Object.values(HOLDERS).map((h, i) => (
        <mesh key={i} position={[h.x, 0.55, h.z]} material={holderMat} castShadow receiveShadow><capsuleGeometry args={[0.25, 0.6, 6, 12]} /></mesh>
      ))}
      <group position={[0, a, 0]}>
        <mesh position={[0, 0.55, 0]} material={holderMat} castShadow receiveShadow><boxGeometry args={[1.3, 1.1, 1.3]} /></mesh>
        <mesh position={[0, 1.6, 0.1]} material={whiteMat} castShadow><capsuleGeometry args={[0.18, 1.0, 6, 12]} /></mesh>
        {envelope && <mesh position={[0, 3.4 + 7.2, 0]} material={holderMat} castShadow><sphereGeometry args={[7.2, 32, 24]} /></mesh>}
      </group>
    </group>
  );
};

export const SBWorldTest: React.FC = () => {
  const t = useCurrentFrame();
  const view = ((getInputProps() as { view?: View }).view ?? "ground") as View;
  return (
    <AbsoluteFill style={{ background: "#0d1016" }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 50, near: 0.1, far: 8000 }}>
        <CamRig t={t} view={view} />
        <WorldScene t={t} flamePos={flameDefault(t)} />
        <Placeholders t={t} envelope={view !== "up"} />
        <Post t={t} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
