// Shared 3D WHITE stick-figure rig (lead-owned, used by you.ts / cast.ts; motion agents may ADD helpers in their own files).
// A pose = world-space joint positions in METRES (Y up). <Stick> draws tube limbs (capsules), a torso tube and a sphere head.
// No face, ever. Material: soft matte white, receives/casts shadows; opacity + colour for the grey "self".
import React, { useMemo } from "react";
import * as THREE from "three";

export type V3 = [number, number, number];
export const JOINTS = ["pelvis", "chest", "neck", "head", "shL", "elL", "haL", "shR", "elR", "haR", "hipL", "knL", "ftL", "hipR", "knR", "ftR"] as const;
export type Joint = (typeof JOINTS)[number];
export type Pose = Record<Joint, V3>;

// proportions for FIG_H = 1.75 m (metres)
export const P = { headR: 0.13, neck: 0.08, torso: 0.52, upperArm: 0.3, foreArm: 0.29, thigh: 0.44, shin: 0.44, shoulderW: 0.19, hipW: 0.1, limbR: 0.042, torsoR: 0.06 };

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** two-bone IK: root -> mid -> end of lengths l1, l2 reaching `target`, bending toward `pole` (world point). Returns mid + clamped end. */
export const ik2 = (root: V3, target: V3, l1: number, l2: number, pole: V3): { mid: V3; end: V3 } => {
  const d = sub(target, root); const dist = Math.min(len(d), l1 + l2 - 1e-4); const dir = norm(d);
  const end = add(root, mul(dir, dist));
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist); const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const toPole = sub(pole, root); const perp = norm(sub(toPole, mul(dir, toPole[0] * dir[0] + toPole[1] * dir[1] + toPole[2] * dir[2])));
  return { mid: add(add(root, mul(dir, a)), mul(perp, h)), end };
};

/** blend two poses joint by joint */
export const mixPose = (a: Pose, b: Pose, u: number): Pose => { const o = {} as Pose; for (const j of JOINTS) o[j] = lerp3(a[j], b[j], u); return o; };

const up = new THREE.Vector3(0, 1, 0);
const Tube: React.FC<{ a: V3; b: V3; r: number; mat: THREE.Material }> = ({ a, b, r, mat }) => {
  const { pos, quat, l } = useMemo(() => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b); const d = vb.clone().sub(va); const l = Math.max(d.length(), 1e-4);
    return { pos: va.clone().add(vb).multiplyScalar(0.5), quat: new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), l };
  }, [a[0], a[1], a[2], b[0], b[1], b[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <mesh position={pos} quaternion={quat} material={mat} castShadow receiveShadow>
      <capsuleGeometry args={[r, l, 6, 12]} />
    </mesh>
  );
};

/** the white stick figure. `color`/`opacity` for the grey self; `emissive` lets the burner/sunrise rim it if wanted */
export const Stick: React.FC<{ pose: Pose; color?: string; opacity?: number; emissive?: string; emissiveIntensity?: number }> = ({ pose: p, color = "#f2f0ea", opacity = 1, emissive = "#000000", emissiveIntensity = 0 }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, transparent: opacity < 1, opacity, emissive, emissiveIntensity }), [color, opacity, emissive, emissiveIntensity]);
  const R = P.limbR, T = P.torsoR;
  return (
    <group>
      <Tube a={p.pelvis} b={p.chest} r={T} mat={mat} />
      <Tube a={p.chest} b={p.neck} r={T * 0.8} mat={mat} />
      <mesh position={p.head} material={mat} castShadow><sphereGeometry args={[P.headR, 24, 18]} /></mesh>
      <Tube a={p.shL} b={p.shR} r={T * 0.75} mat={mat} />
      <Tube a={p.hipL} b={p.hipR} r={T * 0.75} mat={mat} />
      <Tube a={p.shL} b={p.elL} r={R} mat={mat} /><Tube a={p.elL} b={p.haL} r={R} mat={mat} />
      <Tube a={p.shR} b={p.elR} r={R} mat={mat} /><Tube a={p.elR} b={p.haR} r={R} mat={mat} />
      <Tube a={p.hipL} b={p.knL} r={R * 1.1} mat={mat} /><Tube a={p.knL} b={p.ftL} r={R * 1.05} mat={mat} />
      <Tube a={p.hipR} b={p.knR} r={R * 1.1} mat={mat} /><Tube a={p.knR} b={p.ftR} r={R * 1.05} mat={mat} />
    </group>
  );
};

/** a neutral standing pose at (x, 0, z) facing yaw (radians, 0 = facing +z / the default camera) - a starting point for agents */
export const standPose = (x: number, z: number, yaw = 0, groundY = 0): Pose => {
  const f: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], r: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const at = (rx: number, y: number, fz = 0): V3 => [x + r[0] * rx + f[0] * fz, groundY + y, z + r[2] * rx + f[2] * fz];
  const hipY = P.thigh + P.shin + 0.03, chestY = hipY + P.torso, neckY = chestY + P.neck;
  return {
    pelvis: at(0, hipY), chest: at(0, chestY), neck: at(0, neckY), head: at(0, neckY + P.headR + 0.02),
    shL: at(-P.shoulderW, chestY - 0.03), elL: at(-P.shoulderW - 0.03, chestY - 0.03 - P.upperArm), haL: at(-P.shoulderW - 0.04, chestY - 0.03 - P.upperArm - P.foreArm),
    shR: at(P.shoulderW, chestY - 0.03), elR: at(P.shoulderW + 0.03, chestY - 0.03 - P.upperArm), haR: at(P.shoulderW + 0.04, chestY - 0.03 - P.upperArm - P.foreArm),
    hipL: at(-P.hipW, hipY), knL: at(-P.hipW, hipY - P.thigh, 0.02), ftL: at(-P.hipW, 0.03, 0.04),
    hipR: at(P.hipW, hipY), knR: at(P.hipW, hipY - P.thigh, 0.02), ftR: at(P.hipW, 0.03, 0.04),
  };
};
