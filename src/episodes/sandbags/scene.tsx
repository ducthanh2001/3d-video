// SOME PEOPLE ARE SANDBAGS.  The assembled scene (integrator): world + balloon/props + YOU + the 3 holders under ONE camera
// (cam.ts), the flat HUD on top (hud.tsx). The WORLD runs on sceneT(t) (slow-mo snap); the camera + HUD on the film frame t.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { NIGHT, sm } from "./tl";
import { Stick } from "./rig";
import { camAt, sceneT, type Cam } from "./cam";
import { Hud, applyCam, type Heads } from "./hud";
import { CastFigs } from "./castfigs";
import { holderHead, ropeGrip } from "./cast";
import { youPose, youHead, heldBag, knife } from "./you";
import { Balloon, Bags, Ropes, Knife, flameWorldPos } from "./props";
import { WorldScene, Post } from "./world";

const knifeFn = (t: number) => { const k = knife(t); return k.visible ? { pos: k.pos, dir: k.dir } : null; };

// ---------------------------------------------------------------- camera rig
const CamRig: React.FC<{ c: Cam; aspect: number }> = ({ c, aspect }) => {
  const { camera } = useThree();
  const set = () => { const k = camera as THREE.PerspectiveCamera; applyCam(k, c); k.aspect = aspect; k.updateProjectionMatrix(); };
  useLayoutEffect(set);
  set();
  return null;
};

/** soft camera-side fill (integrator): the night set is lit only by the burner + moon, which leaves the white figures as black
 *  silhouettes on a phone. A shadowless directional from just above/left of the camera keeps them reading; off for the gold. */
const fillAt = (t: number) => (t < 548 ? 0.95 : 0.95 * (1 - sm(548, 566, t)) + 0.1);
const CamFill: React.FC<{ c: Cam; t: number }> = ({ c, t }) => {
  const l = useMemo(() => { const d = new THREE.DirectionalLight("#c9d4f0", 1); d.castShadow = false; return d; }, []);
  const tgt = useMemo(() => new THREE.Object3D(), []);
  const dx = c.target[0] - c.pos[0], dz = c.target[2] - c.pos[2], h = Math.hypot(dx, dz) || 1;
  l.position.set(c.pos[0] + (dz / h) * 2, c.pos[1] + 2.5, c.pos[2] - (dx / h) * 2); // a little left of + above the lens
  tgt.position.set(...c.target); l.target = tgt; l.intensity = fillAt(t);
  return <><primitive object={l} dispose={null} /><primitive object={tgt} dispose={null} /></>;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

export const SceneGL: React.FC<{ t: number; cam?: Cam; w?: number; h?: number }> = ({ t, cam, w = 1080, h = 1920 }) => {
  const s = sceneT(t);
  return (
    <ThreeCanvas width={w} height={h} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows
      gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 55, near: 0.08, far: 7000 }}>
      <CamRig c={cam ?? camAt(t)} aspect={w / h} />
      <CamFill c={cam ?? camAt(t)} t={t} />
      <WorldScene t={s} flamePos={flameWorldPos(s)} />
      <Post t={s} />
      <Balloon t={s} />
      <Bags t={s} held={heldBag} />
      <Ropes t={s} grips={ropeGrip} knife={knifeFn} />
      <Knife t={s} knife={knifeFn} />
      <Stick pose={youPose(s)} />
      <CastFigs t={s} />
    </ThreeCanvas>
  );
};

/** head positions for the HUD (world metres) */
export const headsAt = (s: number): Heads => ({
  you: youHead(s), gamer: holderHead("gamer", s), jealous: holderHead("jealous", s), self: holderHead("self", s),
});
const avgHeads = (t: number): Heads => { // ±2 f smoothing so bubbles never jitter
  const acc: Heads = {}; const ks = [-2, 0, 2];
  for (const k of ks) { const h = headsAt(sceneT(t + k)); for (const id of Object.keys(h) as (keyof Heads)[]) { const v = h[id]!; const a = acc[id] ?? [0, 0, 0]; acc[id] = [a[0] + v[0] / 3, a[1] + v[1] / 3, a[2] + v[2] / 3]; } }
  return acc;
};

export const Scene: React.FC<{ t: number; hud?: boolean }> = ({ t, hud = true }) => (
  <AbsoluteFill style={{ background: NIGHT }}>
    <SceneGL t={t} />
    {hud && <Hud t={t} cam={camAt(t)} heads={avgHeads(t)} />}
  </AbsoluteFill>
);
