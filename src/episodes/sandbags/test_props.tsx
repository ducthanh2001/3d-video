// Preview composition for the props agent (SBPropsTest in Root.tsx). inputProps { view: "wide" | "close" }.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { NIGHT, alt, DROP, CUT } from "./tl";
import { Balloon, Bags, Ropes, Knife, BurnerLight, basketCornerWorld } from "./props";
import { ropeGrip } from "./cast";

const Cam: React.FC<{ t: number; view: string }> = ({ t, view }) => {
  const { camera } = useThree(); const cam = camera as THREE.PerspectiveCamera; const a = alt(t);
  if (view === "close") {
    if (t >= 486 && t < 552) { // extreme close on the self corner fibres
      const tt = Math.min(t, CUT.self); const c = basketCornerWorld("self", tt), g = ropeGrip("self", tt); const d = new THREE.Vector3(g[0] - c[0], g[1] - c[1], g[2] - c[2]).normalize();
      const k = new THREE.Vector3(...c).addScaledVector(d, 0.07); cam.position.set(k.x + 0.22, k.y + 0.1, k.z - 0.12); cam.lookAt(k); cam.fov = 35;
    } else { cam.position.set(3.4, a + 1.6, 4.8); cam.lookAt(0, a + 0.3, 0.4); cam.fov = 45; }
  } else if (view === "coil") { // ground level at the fallen ropes (gamer + jealous side)
    cam.position.set(0.2, 1.3, 6.2); cam.lookAt(0, 0.6, 1.2); cam.fov = 60;
  } else {
    const y = t >= DROP ? a : 0; cam.position.set(11, y + 2.2, 14); cam.lookAt(0, y + 9.5, 0); cam.fov = 72;
  }
  cam.near = 0.02; cam.far = 600; cam.updateProjectionMatrix();
  return null;
};

export const SBPropsTest: React.FC = () => {
  const t = useCurrentFrame(); const view = ((getInputProps() as { view?: string }).view) ?? "wide";
  return (
    <AbsoluteFill style={{ background: NIGHT }}>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 60, near: 0.02, far: 600 }} gl={{ antialias: true }}>
        <Cam t={t} view={view} />
        <color attach="background" args={[NIGHT]} />
        <fog attach="fog" args={[NIGHT, 30, 140]} />
        <hemisphereLight args={["#2a3550", "#0b0d0a", 1.2]} />
        <directionalLight position={[-30, 40, 20]} color="#a9bde0" intensity={1.6} />
        <BurnerLight t={t} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[400, 400]} /><meshStandardMaterial color="#1b2119" roughness={1} /></mesh>
        <Balloon t={t} />
        <Bags t={t} />
        <Ropes t={t} />
        <Knife t={t} />
      </ThreeCanvas>
      <div style={{ position: "absolute", left: 20, top: 20, color: "#fff", font: "28px monospace" }}>{t} {view}</div>
    </AbsoluteFill>
  );
};
