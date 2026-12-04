// Preview composition for the cast agent (SBCastTest in Root.tsx): the 3 seated holders, a grey stand-in basket at alt(t),
// stand-in ropes and sandbags. inputProps { view: "top" | "front" | "gamer" | "jealous" | "self" } picks the camera.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { alt, BAGS, BASKET, burner, CUT, HOLDERS, HolderId, NIGHT } from "./tl";
import { V3 } from "./rig";
import { CastFigs } from "./castfigs";
import { holderHead, ropeGrip } from "./cast";

type View = "top" | "front" | "gamer" | "gside" | "jealous" | "self";
const CAMS: Record<View, { pos: V3; at: V3; fov: number }> = {
  top: { pos: [0, 10, 7.5], at: [0, 0, -0.8], fov: 58 },
  front: { pos: [0, 3.2, 10], at: [0, 0.9, -0.6], fov: 50 },
  gside: { pos: [-1.0, 1.3, -0.6], at: [-3.4, 0.4, 1.9], fov: 40 },
  gamer: { pos: [-1.2, 1.6, 4.6], at: [-3.3, 0.45, 1.9], fov: 40 },
  jealous: { pos: [1.2, 1.6, 4.4], at: [3.2, 0.5, 1.5], fov: 40 },
  self: { pos: [2.6, 1.9, -0.9], at: [0.5, 0.5, -3.4], fov: 42 },
};

const Rope: React.FC<{ a: V3; b: V3 }> = ({ a, b }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b); const d = vb.clone().sub(va); const l = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return <mesh position={va.add(vb).multiplyScalar(0.5)} quaternion={q}><cylinderGeometry args={[0.014, 0.014, l, 6]} /><meshStandardMaterial color="#c9b48a" roughness={0.9} /></mesh>;
};

const Scene: React.FC<{ t: number; view: View }> = ({ t, view }) => {
  const { camera } = useThree();
  const c = CAMS[view]; const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...c.pos); cam.fov = c.fov; cam.lookAt(...c.at); cam.updateProjectionMatrix();
  const a = alt(t);
  const ids: HolderId[] = ["gamer", "jealous", "self"];
  const groundMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#16241a", roughness: 1 }), []);
  return (
    <>
      <color attach="background" args={[NIGHT]} />
      <ambientLight intensity={0.25} color="#8090b0" />
      <directionalLight position={[-6, 12, -4]} intensity={1.1} color="#b8c8ff" castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
      <pointLight position={[0, a + 2.5, 0]} intensity={60 * burner(t) + 6} distance={30} decay={2} color="#ff9a2e" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={groundMat} receiveShadow><planeGeometry args={[60, 60]} /></mesh>
      <mesh position={[0, a + BASKET.h / 2, 0]} castShadow><boxGeometry args={[BASKET.w, BASKET.h, BASKET.d]} /><meshStandardMaterial color="#777" /></mesh>
      {ids.map((id) => t < CUT[id] && <Rope key={id} a={[HOLDERS[id].corner[0], a, HOLDERS[id].corner[1]]} b={ropeGrip(id, t)} />)}
      {BAGS.map((b, i) => t >= b.land && (
        <mesh key={i} position={[b.at[0], 0.15, b.at[1]]} rotation={[0, i, 0]} castShadow><boxGeometry args={[0.45, 0.3, 0.32]} /><meshStandardMaterial color="#a89470" roughness={1} /></mesh>
      ))}
      {/* tiny red marker on each head (bubble anchor check) */}
      {ids.filter((id) => id !== "self").map((id) => <mesh key={id} position={holderHead(id, t)}><sphereGeometry args={[0.03, 8, 6]} /><meshBasicMaterial color="red" /></mesh>)}
      <CastFigs t={t} />
    </>
  );
};

const Panel: React.FC<{ t: number; view: View; w: number; h: number; x: number; y: number }> = ({ t, view, w, h, x, y }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h }}>
    <ThreeCanvas width={w} height={h} shadows camera={{ fov: 45, near: 0.1, far: 200 }}>
      <Scene t={t} view={view} />
    </ThreeCanvas>
    <div style={{ position: "absolute", top: 12, left: 16, color: "#fff", fontSize: 34, fontFamily: "monospace" }}>{view} {t}</div>
  </div>
);

/** default "grid": top + front + gamer/jealous/self close-ups; or a single full-frame view via inputProps.view */
export const SBCastTest: React.FC = () => {
  const t = useCurrentFrame();
  const view = (getInputProps() as { view?: View | "grid" }).view ?? "grid";
  return (
    <AbsoluteFill style={{ background: NIGHT }}>
      {view === "grid" ? (
        <>
          <Panel t={t} view="top" w={540} h={960} x={0} y={0} />
          <Panel t={t} view="self" w={540} h={960} x={540} y={0} />
          <Panel t={t} view="front" w={540} h={960} x={0} y={960} />
          <Panel t={t} view={t >= 376 && t < 450 ? "jealous" : "gside"} w={540} h={960} x={540} y={960} />
        </>
      ) : <Panel t={t} view={view} w={1080} h={1920} x={0} y={0} />}
    </AbsoluteFill>
  );
};
