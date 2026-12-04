// Draws the three seated holders + their props (gamer's handheld controller, the self's hood). World metres, Y up.
import React, { useMemo } from "react";
import * as THREE from "three";
import { GREY_SELF, WHITE } from "./tl";
import { Stick, V3, add, mul, norm, sub, cross } from "./rig";
import { holderChest, holderPose, hoodFall, selfOpacity } from "./cast";

const basisQuat = (x: V3, y: V3) => { // orthonormal basis from an approximate x and y -> quaternion
  const Y = norm(y); let X = norm(sub(x, mul(Y, x[0] * Y[0] + x[1] * Y[1] + x[2] * Y[2]))); const Z = cross(X, Y); X = cross(Y, Z);
  const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...X), new THREE.Vector3(...Y), new THREE.Vector3(...Z));
  return new THREE.Quaternion().setFromRotationMatrix(m);
};

/** handheld controller between the gamer's hands: dark rounded body, two grips, a faint screen glow */
const Controller: React.FC<{ t: number }> = ({ t }) => {
  const p = holderPose("gamer", t); const ch = holderChest("gamer", t);
  const mid = mul(add(p.haL, p.haR), 0.5);
  const across = sub(p.haR, p.haL);
  // face of the controller tilts up toward his (lowered) head
  const toHead = norm(sub(p.head, mid)); const up = norm(add(mul(toHead, 0.7), mul(ch.u, 0.3)));
  const q = basisQuat(across, up);
  const mats = useMemo(() => ({
    body: new THREE.MeshStandardMaterial({ color: "#1c1e23", roughness: 0.45, metalness: 0.1 }),
    screen: new THREE.MeshStandardMaterial({ color: "#0b1a2a", emissive: "#4aa8ff", emissiveIntensity: 2.4, roughness: 0.3 }),
  }), []);
  return (
    <group position={add(mid, mul(up, 0.02))} quaternion={q}>
      <mesh material={mats.body} castShadow><boxGeometry args={[0.18, 0.035, 0.085]} /></mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={mats.body} position={[s * 0.095, -0.012, -0.025]} rotation={[0.5, 0, s * 0.3]} castShadow>
          <capsuleGeometry args={[0.026, 0.06, 4, 10]} />
        </mesh>
      ))}
      <mesh material={mats.screen} position={[0, 0.0185, 0.004]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.095, 0.055]} /></mesh>
    </group>
  );
};

/** the self's hood: a dark cloth shell on the head, open at the face; it drops back behind the neck over 436-446 */
const Hood: React.FC<{ t: number; opacity: number }> = ({ t, opacity }) => {
  const p = holderPose("self", t); const ch = holderChest("self", t);
  const hd = norm(sub(p.head, p.neck)); const q = basisQuat(ch.r, hd);
  const f = hoodFall(t); const hl = Math.hypot(...sub(p.head, p.neck));
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#34363c", roughness: 0.95, side: THREE.DoubleSide, transparent: true, opacity: 1 }), []);
  mat.opacity = Math.min(1, opacity / 0.8); mat.transparent = mat.opacity < 1;
  const open = 0.6; // half-angle of the face opening
  return (
    <group position={p.neck} quaternion={q}>
      <group rotation={[-f * 1.95, 0, 0]}>
        <mesh material={mat} position={[0, hl + 0.005, -0.012 - 0.03 * f]} scale={[1, 1.12 - 0.5 * f, 1.06]} castShadow>
          <sphereGeometry args={[0.158, 22, 14, Math.PI / 2 + open, Math.PI * 2 - open * 2, 0, Math.PI * 0.8]} />
        </mesh>
      </group>
      {/* the hood's drape over the back of the neck / shoulders */}
      <mesh material={mat} position={[0, -0.02, -0.06]} rotation={[0.25, 0, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.22, 0.14, 18, 1, true, 0.6, Math.PI * 2 - 1.2]} />
      </mesh>
    </group>
  );
};

export const CastFigs: React.FC<{ t: number }> = ({ t }) => {
  const so = selfOpacity(t);
  return (
    <group>
      <Stick pose={holderPose("gamer", t)} color={WHITE} />
      <Controller t={t} />
      <Stick pose={holderPose("jealous", t)} color={WHITE} />
      {so > 0.005 && (
        <>
          <Stick pose={holderPose("self", t)} color={GREY_SELF} opacity={so} />
          <Hood t={t} opacity={so} />
        </>
      )}
    </group>
  );
};
