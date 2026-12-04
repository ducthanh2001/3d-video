// Preview composition for the you agent (SBYouTest in Root.tsx): YOU in a grey basket, 3/4 camera following the altitude.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { BASKET, BURNER_H, alt, basketRot, burner } from "./tl";
import { Stick } from "./rig";
import { VALVE, BAG_REST_LOCAL, youPose, heldBag, knife, burnerHand } from "./you";

const Cam: React.FC<{ t: number }> = ({ t }) => {
  const { camera } = useThree();
  const a = alt(t);
  camera.position.set(4.4, a + 2.4, 5.2);
  camera.lookAt(0, a + 1.05, 0);
  (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  return null;
};

const wallMat = new THREE.MeshStandardMaterial({ color: "#7a746a", roughness: 0.9, transparent: true, opacity: 0.55 });
const Basket: React.FC<{ t: number }> = ({ t }) => {
  const r = basketRot(t); const { w, d, h } = BASKET; const th = 0.04;
  return (
    <group position={[0, alt(t), 0]} rotation={new THREE.Euler(r.x, 0, r.z, "ZYX")}>
      <mesh position={[0, -0.02, 0]} receiveShadow><boxGeometry args={[w, 0.04, d]} /><meshStandardMaterial color="#5a554c" /></mesh>
      <mesh position={[0, h / 2, d / 2]} material={wallMat}><boxGeometry args={[w, h, th]} /></mesh>
      <mesh position={[0, h / 2, -d / 2]} material={wallMat}><boxGeometry args={[w, h, th]} /></mesh>
      <mesh position={[w / 2, h / 2, 0]} material={wallMat}><boxGeometry args={[th, h, d]} /></mesh>
      <mesh position={[-w / 2, h / 2, 0]} material={wallMat}><boxGeometry args={[th, h, d]} /></mesh>
      {/* burner post + frame + valve */}
      <mesh position={[0.5, BURNER_H / 2 + 0.55, -0.5]}><cylinderGeometry args={[0.02, 0.02, BURNER_H - 1.1]} /><meshStandardMaterial color="#444" /></mesh>
      <mesh position={[0, BURNER_H, 0]}><boxGeometry args={[0.5, 0.12, 0.5]} /><meshStandardMaterial color="#333" /></mesh>
      <mesh position={VALVE}><sphereGeometry args={[0.04]} /><meshStandardMaterial color={burnerHand(t) ? "#ff9a2e" : "#888"} emissive={burnerHand(t) ? "#ff6a00" : "#000"} /></mesh>
      {/* bags still hanging on the rim */}
      {BAG_REST_LOCAL.map((p, i) => (t < [72, 150, 180][i] ? <mesh key={i} position={p}><boxGeometry args={[0.26, 0.34, 0.18]} /><meshStandardMaterial color="#b49a6a" /></mesh> : null))}
    </group>
  );
};

export const SBYouTest: React.FC = () => {
  const t = useCurrentFrame();
  const hb = heldBag(t), kn = knife(t);
  const kTip: [number, number, number] = [kn.pos[0] + kn.dir[0] * 0.2, kn.pos[1] + kn.dir[1] * 0.2, kn.pos[2] + kn.dir[2] * 0.2];
  return (
    <AbsoluteFill style={{ background: "#0d1016" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.1, far: 2000 }}>
        <Cam t={t} />
        <color attach="background" args={["#0d1016"]} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[-4, 10, 6]} intensity={1.1} color="#b8c6ff" castShadow />
        <pointLight position={[0, alt(t) + BURNER_H, 0]} intensity={4 + 30 * burner(t)} distance={12} color="#ff9a2e" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#1d2a1f" /></mesh>
        <Basket t={t} />
        <Stick pose={youPose(t)} />
        {hb ? <mesh position={hb.pos}><boxGeometry args={[0.26, 0.34, 0.18]} /><meshStandardMaterial color="#d8b878" /></mesh> : null}
        {kn.visible ? <>
          <mesh position={kn.pos}><sphereGeometry args={[0.035]} /><meshStandardMaterial color="#ff3b30" emissive="#ff3b30" /></mesh>
          <mesh position={kTip}><sphereGeometry args={[0.025]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" /></mesh>
        </> : null}
      </ThreeCanvas>
      <div style={{ position: "absolute", top: 40, left: 40, color: "#fff", fontSize: 64, fontFamily: "monospace" }}>{t}</div>
    </AbsoluteFill>
  );
};
