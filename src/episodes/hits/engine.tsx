// 2.5D engine for "What hits you now will carry you later": the sets are real three.js scenes (low-poly, flat shaded,
// lit), the stick figures stay 2D (src/kit Hero) and are drawn in an SVG layer ABOVE the canvas at the screen point where
// their feet stand in the 3D world. Both layers read the same pure camera function of the frame, so they never drift.
//
//   Cam3     camera state: position, look target, vertical fov (degrees), roll (degrees)
//   camTrack keyframed camera (each key's easing is the easing used to arrive at it)
//   project  world point -> screen px (1080x1920) + the px size of one world unit (metre) at that depth
//   figS     the Hero scale that makes a 1.8 m person stand at the projected size
//   Stage    the ThreeCanvas: camera sync, tone mapping, bloom for emissive things (sun, windows, lit lip)
//
// Units: metres, y up. A person is 1.8 m tall. Frame 0 of every set is a pure function of f (no state, no randomness
// without a seed), so stills and the render match.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { EaseName, clamp, ease, lerp } from "../../kit/core";

export type V3 = [number, number, number];
export type Cam3 = { pos: V3; target: V3; fov: number; roll?: number };
export type CamKey3 = Cam3 & { f: number; e?: EaseName };

export const W = 1080, H = 1920, ASPECT = W / H;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** keyframed camera; before the first key / after the last it holds */
export const camTrack = (f: number, keys: CamKey3[]): Cam3 => {
  if (f <= keys[0].f) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f <= k.f) {
      const p = keys[i - 1], t = ease[k.e ?? "inOut"](clamp((f - p.f) / Math.max(1e-6, k.f - p.f)));
      return { pos: lerp3(p.pos, k.pos, t), target: lerp3(p.target, k.target, t), fov: lerp(p.fov, k.fov, t), roll: lerp(p.roll ?? 0, k.roll ?? 0, t) };
    }
  }
  return keys[keys.length - 1];
};

/** a camera that orbits `center` at radius r, height h, angle a (radians, 0 = on +z) */
export const orbit = (center: V3, r: number, h: number, a: number): V3 => [center[0] + Math.sin(a) * r, center[1] + h, center[2] + Math.cos(a) * r];

const _cam = new THREE.PerspectiveCamera(40, ASPECT, 0.1, 5000), _v = new THREE.Vector3(), _up = new THREE.Vector3();
const applyCam = (cam: THREE.PerspectiveCamera, c: Cam3) => {
  cam.fov = c.fov; cam.aspect = ASPECT; cam.near = 0.1; cam.far = 5000;
  cam.position.set(...c.pos);
  cam.up.set(0, 1, 0);
  cam.lookAt(c.target[0], c.target[1], c.target[2]);
  if (c.roll) cam.rotateZ((c.roll * Math.PI) / 180);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
};

/** world point -> screen: x, y in px, z = depth along the view (m), k = px per metre at that depth; behind = true when behind the camera */
export const project = (c: Cam3, p: V3) => {
  applyCam(_cam, c);
  _v.set(...p).applyMatrix4(_cam.matrixWorldInverse);
  const depth = -_v.z;
  _v.set(...p).project(_cam);
  const k = H / (2 * depth * Math.tan(((c.fov * Math.PI) / 180) / 2));
  return { x: (_v.x * 0.5 + 0.5) * W, y: (-_v.y * 0.5 + 0.5) * H, z: depth, k, behind: depth <= 0 };
};
/** the Hero scale for a person standing at p: the kit's standing figure is ~380 px tall at s = 1 */
export const figS = (c: Cam3, p: V3, heightM = 1.8) => {
  const a = project(c, p), b = project(c, [p[0], p[1] + heightM, p[2]]);
  return Math.abs(a.y - b.y) / 380 || (a.k * heightM) / 380;
};
/** screen-space "up" direction at a point (for figures standing on tilted ground under a rolled camera) */
export const screenUp = (c: Cam3, p: V3) => {
  const a = project(c, p), b = project(c, [p[0], p[1] + 1, p[2]]);
  _up.set(b.x - a.x, b.y - a.y, 0).normalize();
  return (Math.atan2(_up.x, -_up.y) * 180) / Math.PI; // degrees to rotate a figure so it stands up in the world
};

// ---------------------------------------------------------------- the canvas
const makeBloom = (intensity: number) => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity, luminanceThreshold: 0.92, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 6, radius: 0.65 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920); // same glow size at every output scale
  return b;
};
const CamSync: React.FC<{ cam: Cam3; bg: string; fog?: { color: string; near: number; far: number } }> = ({ cam, bg, fog }) => {
  const { camera, scene } = useThree();
  applyCam(camera as THREE.PerspectiveCamera, cam);
  scene.background = new THREE.Color(bg);
  scene.fog = fog ? new THREE.Fog(fog.color, fog.near, fog.far) : null;
  return null;
};
const Post: React.FC<{ bloom: number; exposure: number }> = ({ bloom, exposure }) => {
  const fx = useMemo(() => ({ bloom: makeBloom(bloom), tone: new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }) }), [bloom]);
  const { gl } = useThree();
  gl.toneMappingExposure = exposure;
  return (
    <EffectComposer multisampling={4}>
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
    </EffectComposer>
  );
};
/** one 3D set. children = R3F JSX (meshes, lights) built from the frame by the set */
export const Stage: React.FC<{ cam: Cam3; bg: string; fog?: { color: string; near: number; far: number }; bloom?: number; exposure?: number; children: React.ReactNode }> = ({ cam, bg, fog, bloom = 0.7, exposure = 1, children }) => (
  <AbsoluteFill>
    <ThreeCanvas width={W} height={H} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: cam.fov, near: 0.1, far: 5000 }}>
      <CamSync cam={cam} bg={bg} fog={fog} />
      {children}
      <Post bloom={bloom} exposure={exposure} />
    </ThreeCanvas>
  </AbsoluteFill>
);

// ---------------------------------------------------------------- shared look
/** the channel's palette for the 3D sets: B&W dominant, warm gold = success, cold blue-grey = hardship */
export const LOOK = {
  ink: "#0b0b0d", rock: "#5b6068", rockLit: "#9aa0a8", sand: "#c8a46e", gold: "#ffcf6a", sun: "#fff1c8",
  nightSky: "#0d1219", dawnLow: "#f3b46a", dawnHigh: "#2d4a73", sea: "#1d5a6e", seaDeep: "#0c2f3f", foam: "#f4f8fa",
};
/** seeded random for set dressing */
export const seeded = (seed: number) => { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
