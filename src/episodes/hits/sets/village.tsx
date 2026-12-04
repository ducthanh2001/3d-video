// Scene 2 "the storm" (frames 180-360): a small village at night in a storm, real three.js (low-poly, flat shaded, lit).
// Two hero houses side by side in the foreground:
//   left  = BUILDS WALLS: gable cottage; planks go up over both windows one by one (gaps left so the dark inside shows),
//           then sandbags at the door; he slips inside and the door shuts.
//   right = YOU: flat-roofed cottage with a ladder, a 6 m mast on the roof, a windmill rotor hauled up the mast over a
//           pulley (Q.hoist), pinned until Q.release, spinning up from Q.spin; a cable runs from the mast down to the
//           window; the bulb flickers over Q.flicker and is on from Q.bulbOn (gold, bloom, warm spill on the ground).
// Camera: medium shot at roof height on both houses -> push-in while the bulb comes on -> Q.crane flies up and back to a
// high wide view: the whole village dark in the storm, one lit house with a spinning windmill next to a boarded one.
// Everything is a pure function of f (seeded() for set dressing). Units: metres, y up. Only warm colour = gold light.
import React, { useMemo } from "react";
import * as THREE from "three";
import { clamp, ease, lerp } from "../../../kit/core";
import { Cam3, CamKey3, V3, camTrack, lerp3, project, seeded } from "../engine";
import { Q } from "../events";
import { Anchor, Env, SetApi } from "./types";

// ---------------------------------------------------------------- layout
export const ROOF_Y = 3.15; // YOU's flat roof (walking surface)
const FRONT = 2.1; // z of both hero fronts
const WH = { x: -2.3, w: 3.4, d: 4.2, h: 2.8, apex: 1.5 }; // BUILDS WALLS house (gable faces the front)
const WWIN = [{ x: -1.25 }, { x: -3.35 }]; // his windows, boarded in this order (the one nearer YOU first)
const WIN = { w: 0.75, y0: 0.95, y1: 1.95 };
const WDOOR = { x: -2.3, w: 0.85, h: 2.0 };
const YH = { x: 1.8, w: 3.6, d: 4.2, h: 3.0 }; // YOU's house
const YWIN = { x: 1.45, w: 1.0, y0: 0.95, y1: 2.05 };
const YDOOR = { x: 2.95, w: 0.8, h: 2.0 };
const LADDER = { x: 0.45, base: 3.0, top: ROOF_Y + 0.7 }; // leans on the front wall
export const MAST: V3 = [2.4, ROOF_Y, -0.7];
const MAST_H = 6;
const YAW = 1.29; // rotor axis yaw: faces into the wind, about 45 degrees to the camera
const AX: V3 = [Math.sin(YAW), 0, Math.cos(YAW)]; // rotor axis (where it faces)
const LAT: V3 = [Math.cos(YAW), 0, -Math.sin(YAW)]; // in-plane horizontal
const HUB_OFF = 0.55;
const HUB_Y0 = ROOF_Y + 2.6; // start: the down blade's tip just clears the roof
const HUB_Y1 = ROOF_Y + MAST_H - 0.25;
const BLADE = 2.5;
const WIND: V3 = [-AX[0], 0, -AX[2]]; // the wind blows into the rotor: screen-left and away
const S_HAUL: V3 = [MAST[0] + AX[0] * HUB_OFF - LAT[0] * 1.7, ROOF_Y, MAST[2] + AX[2] * HUB_OFF - LAT[2] * 1.7]; // where YOU hauls
const TO_S = (() => { const dx = S_HAUL[0] - MAST[0], dz = S_HAUL[2] - MAST[2], n = Math.hypot(dx, dz); return [dx / n, 0, dz / n] as V3; })();
const S_PIN: V3 = [MAST[0] + TO_S[0] * 0.62, ROOF_Y, MAST[2] + TO_S[2] * 0.62];
const S_WATCH: V3 = [S_HAUL[0] - 0.25, ROOF_Y, S_HAUL[2] + 0.35];
const PIN_PT: V3 = [MAST[0] + TO_S[0] * 0.12, ROOF_Y + 1.1, MAST[2] + TO_S[2] * 0.12];
const PULLEY: V3 = [MAST[0] + TO_S[0] * 0.13, ROOF_Y + MAST_H - 0.02, MAST[2] + TO_S[2] * 0.13];
export const BULB: V3 = [YWIN.x, 1.72, FRONT + 0.07];

// ---------------------------------------------------------------- time
const tIn = (f: number, a: number, b: number) => clamp((f - a) / Math.max(1e-6, b - a));
/** plank i goes up at PLANK_F[i] (4 on the near window, 4 on the far one); sandbag j lands at BAG_F[j] */
export const PLANK_F = [198, 205, 212, 219, 228, 234, 240, 246];
export const BAG_F = [252, 254, 256, 258, 260, 262];
const DOOR_OPEN: [number, number] = [262, 265], DOOR_SHUT: [number, number] = [266, 268];

const hoistP = (f: number) => {
  const t = tIn(f, Q.hoist[0], Q.hoist[1]);
  if (t >= 1) return 1;
  const N = 7, s = t * N, k = Math.min(N - 1, Math.floor(s));
  return 0.62 * ((k + ease.inOut(s - k)) / N) + 0.38 * t; // hand-over-hand pulls
};
export const hubPos = (f: number): V3 => [MAST[0] + AX[0] * HUB_OFF, lerp(HUB_Y0, HUB_Y1, hoistP(f)), MAST[2] + AX[2] * HUB_OFF];
const OMEGA = 0.5; // rad / frame at full spin
const omega = (f: number) => (f <= Q.spin[0] ? 0 : OMEGA * Math.pow(tIn(f, Q.spin[0], Q.spin[1]), 1.6));
export const spinAngle = (f: number) => {
  let a = 0;
  for (let k = Q.spin[0] + 1; k <= Math.floor(f); k++) a += omega(k);
  a += omega(Math.floor(f) + 1) * (f - Math.floor(f));
  // the rotor swings on its rope while hauled, and rocks once when the pin comes out
  const sway = Math.sin(f * 0.37) * 0.05 * (f < Q.hoist[1] + 6 ? 1 : Math.max(0, 1 - (f - Q.hoist[1] - 6) / 10));
  const rock = f >= Q.release ? Math.sin((f - Q.release) * 0.9) * 0.08 * Math.max(0, 1 - (f - Q.release) / 6) : 0;
  return a + sway + rock;
};
const FLK = [0.7, 0, 0, 0.25, 1, 0, 0, 0.55, 0, 1, 0.85, 0, 1, 0.9]; // Q.flicker[0] .. Q.bulbOn-1
export const bulbLevel = (f: number) => (f < Q.flicker[0] ? 0 : f >= Q.bulbOn ? 1 : FLK[Math.floor(f - Q.flicker[0])] ?? 1);
const LENV = [1, 0.35, 0.85, 0.3, 0.1];
export const flashAt = (f: number) => Math.max(0, ...Q.lightning.map((L) => { const k = Math.floor(f - L); return k >= 0 && k < LENV.length ? LENV[k] : 0; }));
const gust = (f: number) => Math.exp(-Math.pow((f - 296) / 14, 2));
const windAt = (f: number) => 1 + 0.9 * gust(f) + 0.18 * Math.sin(f * 0.13) + 0.1 * Math.sin(f * 0.41 + 1);
const windTravel = (f: number) => f + 22 * ease.inOut(tIn(f, 282, 310)); // integral of the wind (for flying debris)

// ---------------------------------------------------------------- ground
const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const PATH: [number, number][] = [[-60, 4.8], [-12, 5.0], [3, 4.8], [9, 3.2], [11, -6], [7, -18], [3, -30], [4.5, -42], [0, -58], [-2, -80]];
const distPath = (x: number, z: number) => {
  let d = 1e9;
  for (let i = 1; i < PATH.length; i++) {
    const [ax, az] = PATH[i - 1], [bx, bz] = PATH[i], vx = bx - ax, vz = bz - az;
    const t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz));
    d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t));
  }
  return d;
};
/** smooth ground height (houses and figures stand on this) */
export const groundY = (x: number, z: number) => {
  const back = clamp(-z - 6, 0, 70), side = clamp(Math.abs(x) - 22, 0, 24); // gentle slope up behind, low hills at the sides
  const flat = clamp((Math.hypot(x * 0.8, z - 1) - 9) / 7);
  const n = (Math.sin(x * 0.31 + z * 0.17) * 0.5 + Math.sin(x * 0.11 - z * 0.23 + 1.3) * 0.7) * flat;
  return back * 0.15 + side * side * 0.012 + n * 0.55;
};
const GROUND = (() => {
  const g = new THREE.PlaneGeometry(260, 260, 130, 130);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col: number[] = [];
  const grass = new THREE.Color("#373c43"), path = new THREE.Color("#63666a"), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), flat = clamp((Math.hypot(x * 0.8, z - 1) - 7) / 6);
    p.setY(i, groundY(x, z) + (hash(x, z) - 0.5) * 0.3 * flat);
    const road = 1 - clamp((distPath(x, z) - 1.2) / 1.3);
    c.copy(grass).lerp(path, road).multiplyScalar(0.88 + hash(z, x) * 0.24);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
})();
const SKY = (() => {
  const g = new THREE.SphereGeometry(900, 24, 16), p = g.attributes.position, col: number[] = [];
  const lo = new THREE.Color("#1d242e"), hi = new THREE.Color("#07090d"), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { c.copy(lo).lerp(hi, clamp(p.getY(i) / 900 * 2.4)); col.push(c.r, c.g, c.b); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return g;
})();
const PRISM = (() => { // gable: base width 1 at y = 0, apex at y = 1, depth 1 along z (centred)
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); return g;
})();

// ---------------------------------------------------------------- materials (B&W; gold only as light)
const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.92, metalness: 0, ...o });
const M = {
  walls: [std("#9ea2a9"), std("#8a8f97"), std("#aeb2b8"), std("#767b83")],
  roofs: [std("#3a3f47"), std("#2b2f36"), std("#4a4f57")],
  trim: std("#c4c7cb"), glass: std("#07090c", { roughness: 0.2, metalness: 0.5 }), door: std("#45484d"),
  plank: std("#77736b"), plank2: std("#615d57"), bag: std("#8b877e"), chimney: std("#62666d"),
  trunk: std("#2d2a27"), leaf: std("#3c4348"), pine: std("#31383d"), fence: std("#6d7076"),
  blade: std("#e7e9ec", { roughness: 0.55, emissive: "#2c3036" }), metal: std("#5b6067", { roughness: 0.45, metalness: 0.55 }),
  rope: std("#d6d1c6"), cable: std("#121417", { roughness: 0.5 }),
  debris: std("#5c6166", { side: THREE.DoubleSide }), debris2: std("#9a9ea3", { side: THREE.DoubleSide }),
  hole: new THREE.MeshBasicMaterial({ color: "#020304" }),
  ground: new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, flatShading: true, roughness: 0.95 }),
  sky: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }),
  blur: new THREE.MeshBasicMaterial({ color: "#dfe3e8", transparent: true, opacity: 0.045, depthWrite: false, side: THREE.DoubleSide }),
};
const GOLD = new THREE.Color("#ffcf6a");

// ---------------------------------------------------------------- small builders
const _Y = new THREE.Vector3(0, 1, 0);
const Rod: React.FC<{ a: V3; b: V3; r?: number; mat: THREE.Material; shadow?: boolean }> = ({ a, b, r = 0.025, mat, shadow }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), dir = vb.clone().sub(va), len = Math.max(1e-4, dir.length());
  const q = new THREE.Quaternion().setFromUnitVectors(_Y, dir.normalize());
  return <mesh position={va.add(vb).multiplyScalar(0.5).toArray() as V3} quaternion={q} material={mat} castShadow={shadow}><cylinderGeometry args={[r, r, len, 5]} /></mesh>;
};
const Line: React.FC<{ pts: V3[]; r?: number; mat: THREE.Material }> = ({ pts, r, mat }) => <>{pts.slice(1).map((p, i) => <Rod key={i} a={pts[i]} b={p} r={r} mat={mat} />)}</>;
/** a sagging wire from a to b (sag in metres at the middle, sideways push s) */
const sagPts = (a: V3, b: V3, sag: number, n = 8, side: V3 = [0, 0, 0]): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => { const t = i / n, k = 4 * t * (1 - t); return [lerp(a[0], b[0], t) + side[0] * k, lerp(a[1], b[1], t) - sag * k + side[1] * k, lerp(a[2], b[2], t) + side[2] * k]; });

/** a window on a wall face: local frame, z = outward. glow > 0 = lit (gold, emissive above 1) */
const Win: React.FC<{ w: number; h: number; glow?: number }> = ({ w, h, glow = 0 }) => (
  <group>
    <mesh position={[0, 0, 0.02]} material={M.trim}><boxGeometry args={[w + 0.14, h + 0.14, 0.05]} /></mesh>
    <mesh position={[0, -h / 2 - 0.06, 0.08]} material={M.trim}><boxGeometry args={[w + 0.26, 0.07, 0.16]} /></mesh>
    {glow > 0
      ? <mesh position={[0, 0, 0.05]}><boxGeometry args={[w, h, 0.02]} /><meshBasicMaterial color={GOLD.clone().multiplyScalar(0.08 + 2.2 * glow)} toneMapped={false} /></mesh>
      : <mesh position={[0, 0, 0.05]} material={M.glass}><boxGeometry args={[w, h, 0.02]} /></mesh>}
    <mesh position={[0, 0, 0.075]} material={M.trim}><boxGeometry args={[0.05, h, 0.03]} /></mesh>
    <mesh position={[0, h * 0.1, 0.075]} material={M.trim}><boxGeometry args={[w, 0.05, 0.03]} /></mesh>
  </group>
);
const Roof: React.FC<{ w: number; d: number; h: number; apex: number; mat: THREE.Material }> = ({ w, d, h, apex, mat }) => {
  const a = Math.atan2(apex, w / 2), L = Math.hypot(w / 2, apex) + 0.45, t = 0.13;
  return (
    <>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w / 4 + 0.2 * Math.cos(a)), h + apex / 2 - 0.2 * Math.sin(a) + t * 0.5, 0]} rotation={[0, 0, -s * a]} material={mat} castShadow receiveShadow>
          <boxGeometry args={[L, t, d + 0.5]} />
        </mesh>
      ))}
    </>
  );
};

// ---------------------------------------------------------------- village houses
type Face = "f" | "b" | "l" | "r";
type HouseSpec = { x: number; z: number; w: number; d: number; h: number; apex: number; yaw: number; wall: number; roof: number; chimney: number | null; wins: { face: Face; u: number }[]; door: number; fence: number };
const faceXf = (face: Face, w: number, d: number, u: number, y: number): { p: V3; ry: number } =>
  face === "f" ? { p: [u, y, d / 2], ry: 0 } : face === "b" ? { p: [-u, y, -d / 2], ry: Math.PI } : face === "r" ? { p: [w / 2, y, -u], ry: Math.PI / 2 } : { p: [-w / 2, y, u], ry: -Math.PI / 2 };
const HOUSE_AT: [number, number, number][] = [ // x, z, yaw
  [-10.5, 1.0, 0.12], [-13.5, 11.5, -0.35], [4.6, -10.0, 0.42], [-5.5, -11.0, -0.12], [-14.5, -8.5, 0.22], [15.0, -14.0, -0.5],
  [-1.5, -21.0, 0.28], [-11.0, -22.5, 0.02], [11.0, -27.0, -0.3], [-4.5, -32.5, 0.15], [-15.5, -35.0, -0.2], [10.5, -39.5, 0.35],
  [-8.0, -45.0, -0.05], [-3.5, -55.0, 0.2],
  [-6.5, 10.5, 0.3], [-14.5, 15.0, -0.2], [-4.0, 19.0, 0.1], // in front: only seen from the crane
];
const HOUSES: HouseSpec[] = HOUSE_AT.map(([x, z, yaw], i) => {
  const r = seeded(100 + i * 7), w = 3.4 + r() * 1.6, d = 4 + r() * 2;
  const wins: { face: Face; u: number }[] = [{ face: "f", u: -w * 0.27 }, { face: "f", u: w * 0.27 }];
  if (r() < 0.8) wins.push({ face: "r", u: (r() - 0.5) * d * 0.4 });
  if (r() < 0.6) wins.push({ face: "l", u: (r() - 0.5) * d * 0.4 });
  return { x, z, w, d, h: 2.5 + r() * 0.9, apex: 1.2 + r() * 0.8, yaw: yaw + (r() < 0.35 ? Math.PI / 2 : 0), wall: Math.floor(r() * 4), roof: Math.floor(r() * 3), chimney: r() < 0.7 ? (r() - 0.5) * 0.8 : null, wins, door: (r() - 0.5) * 0.3, fence: r() };
});
const House: React.FC<{ s: HouseSpec }> = ({ s }) => (
  <group position={[s.x, groundY(s.x, s.z), s.z]} rotation={[0, s.yaw, 0]}>
    <mesh position={[0, (s.h - 1) / 2, 0]} material={M.walls[s.wall]} castShadow receiveShadow><boxGeometry args={[s.w, s.h + 1, s.d]} /></mesh>
    <mesh position={[0, s.h, 0]} scale={[s.w, s.apex, s.d]} geometry={PRISM} material={M.walls[s.wall]} castShadow receiveShadow />
    <Roof w={s.w} d={s.d} h={s.h} apex={s.apex} mat={M.roofs[s.roof]} />
    {s.chimney !== null && <mesh position={[s.w * 0.22, s.h + s.apex * 0.75, s.chimney * s.d]} material={M.chimney} castShadow><boxGeometry args={[0.5, 1.5, 0.5]} /></mesh>}
    {s.wins.map((wn, i) => { const { p, ry } = faceXf(wn.face, s.w, s.d, wn.u, 1.5); return <group key={i} position={p} rotation={[0, ry, 0]}><Win w={0.7} h={0.85} /></group>; })}
    <mesh position={[s.door * s.w, 0.95, s.d / 2 + 0.02]} material={M.door}><boxGeometry args={[0.8, 1.9, 0.05]} /></mesh>
    {s.fence < 0.55 && <Fence a={[-s.w / 2 - 0.4, s.d / 2 + 1.6]} b={[s.w / 2 + 0.4, s.d / 2 + 1.6]} gap={s.door * s.w} seed={s.x} />}
  </group>
);
/** a picket fence from a to b (local x, z) with a gate gap at x = gap */
const Fence: React.FC<{ a: [number, number]; b: [number, number]; gap?: number; seed: number; y?: (x: number, z: number) => number }> = ({ a, b, gap, seed, y = () => 0 }) => {
  const r = seeded(Math.floor(seed * 13) + 77), n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.32)), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const posts: React.ReactNode[] = [];
  for (let i = 0; i <= n; i++) {
    const x = lerp(a[0], b[0], i / n), z = lerp(a[1], b[1], i / n);
    if (gap !== undefined && Math.abs(x - gap) < 0.5) continue;
    const tilt = (r() - 0.5) * 0.12;
    posts.push(<mesh key={i} position={[x, y(x, z) + 0.45, z]} rotation={[tilt, -ang, tilt * 0.5]} material={M.fence} castShadow><boxGeometry args={[0.08, 0.9 + (i % 3 === 0 ? 0.12 : 0), 0.05]} /></mesh>);
  }
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
  return <>{posts}{[0.3, 0.68].map((h) => <mesh key={h} position={[mx, y(mx, mz) + h, mz]} rotation={[0, -ang, 0]} material={M.fence}><boxGeometry args={[L, 0.06, 0.03]} /></mesh>)}</>;
};

// ---------------------------------------------------------------- trees, debris, sky
type TreeSpec = { x: number; z: number; s: number; pine: boolean; ph: number };
const TREES: TreeSpec[] = ([[-6.4, 1.0, 1.25], [6.3, -3.8, 1.15], [-8.5, 8.0, 1.0], [-17.5, 3.0, 1.1], [-9.5, -15.5, 1.0], [12.5, -19.5, 1.1], [1.5, -14.5, 0.9],
  [-13.5, -27.5, 1.1], [14.5, -33.0, 1.0], [-0.5, -40.0, 1.0], [-12.5, -50.0, 1.15], [7.5, -48.0, 1.0], [17.0, -6.0, 1.05], [-19.5, -18.0, 1.1], [-6.0, -27.0, 0.85], [5.5, -60.0, 1.1], [1.0, 12.0, 1.1], [-10.5, 19.0, 1.0], [-20.0, 9.0, 1.05]] as [number, number, number][])
  .map(([x, z, s], i) => { const r = seeded(300 + i); return { x, z, s: s * (0.9 + r() * 0.25), pine: r() < 0.5, ph: r() * 6.28 }; });
const LEAN_AXIS = new THREE.Vector3(WIND[2], 0, -WIND[0]).normalize(); // tilting "up" about this axis leans it downwind
const leanRot = (a: number): V3 => { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromAxisAngle(LEAN_AXIS, a)); return [e.x, e.y, e.z]; };
const Tree: React.FC<{ t: TreeSpec; f: number }> = ({ t, f }) => {
  const w = windAt(f + t.ph * 3), sway = 0.11 * w + 0.07 * Math.sin(f * 0.23 + t.ph) * w + 0.035 * Math.sin(f * 0.61 + t.ph * 2);
  const h = 2.0 * t.s;
  return (
    <group position={[t.x, groundY(t.x, t.z) - 0.1, t.z]} rotation={leanRot(sway * 0.45)}>
      <mesh position={[0, h / 2, 0]} material={M.trunk} castShadow><cylinderGeometry args={[0.1 * t.s, 0.19 * t.s, h, 5]} /></mesh>
      <group position={[0, h, 0]} rotation={leanRot(sway * 0.8)}>
        {t.pine
          ? [0, 1, 2].map((k) => <mesh key={k} position={[0, (0.7 + k * 0.95) * t.s, 0]} material={M.pine} castShadow><coneGeometry args={[(1.45 - k * 0.38) * t.s, 1.7 * t.s, 6]} /></mesh>)
          : [[0, 1.0, 0, 1.25], [0.55, 1.7, 0.2, 0.85], [-0.5, 1.55, -0.3, 0.9]].map(([x, y, z, r], k) => (
            <mesh key={k} position={[x * t.s, y * t.s, z * t.s]} rotation={[k, k * 2, 0]} scale={[1, 0.85, 1]} material={M.leaf} castShadow><icosahedronGeometry args={[r * t.s, 0]} /></mesh>
          ))}
      </group>
    </group>
  );
};
const LEAVES = Array.from({ length: 80 }, (_, i) => { const r = seeded(500 + i); return { u0: r() * 44, y: 0.3 + r() * 10, w: (r() - 0.5) * 26, sp: 0.16 + r() * 0.2, ph: r() * 6.28, sz: 0.14 + r() * 0.18, light: r() < 0.3 }; });
const PERP: V3 = [-WIND[2], 0, WIND[0]];
const Debris: React.FC<{ f: number }> = ({ f }) => {
  const tr = windTravel(f);
  return (
    <>
      {LEAVES.map((l, i) => {
        const u = ((l.u0 + l.sp * tr) % 44) - 22, x = WIND[0] * u + PERP[0] * l.w, z = WIND[2] * u + PERP[2] * l.w + 1;
        const y = l.y + Math.sin(f * 0.21 + l.ph) * 0.7 + Math.sin(u * 0.4) * 0.6;
        return <mesh key={i} position={[x, Math.max(groundY(x, z) + 0.1, y), z]} rotation={[f * 0.31 + l.ph, f * 0.23 + l.ph * 2, f * 0.17]} material={l.light ? M.debris2 : M.debris}><planeGeometry args={[l.sz, l.sz * 0.7]} /></mesh>;
      })}
    </>
  );
};
const BOLTS = [[-34, -105], [22, -120], [-12, -130], [36, -95]].map(([x, z], i) => {
  const r = seeded(900 + i), pts: V3[] = []; let px = x, py = 62;
  while (py > 4) { pts.push([px, py, z]); py -= 4 + r() * 6; px += (r() - 0.5) * 9; }
  pts.push([px, 2, z]);
  return pts;
});
const BOLT_MAT = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5.4, 6), toneMapped: false, fog: false });

// ---------------------------------------------------------------- the BUILDS WALLS house
const PLANKS = PLANK_F.map((t, i) => { const r = seeded(40 + i), wnd = WWIN[i < 4 ? 0 : 1]; return { t, x: wnd.x + (r() - 0.5) * 0.08, y: [1.83, 1.58, 1.33, 1.08][i % 4], tilt: (r() - 0.5) * 0.14, len: 0.98 + r() * 0.16, mat: r() < 0.5 ? M.plank : M.plank2 }; });
const BAGS: V3[] = [[-2.66, 0.13, 2.55], [-2.3, 0.13, 2.6], [-1.94, 0.13, 2.55], [-2.48, 0.37, 2.57], [-2.12, 0.37, 2.58], [-2.3, 0.6, 2.57]];
const WallsHouse: React.FC<{ f: number }> = ({ f }) => {
  const done = PLANK_F.filter((t) => f >= t).length;
  const door = f < DOOR_OPEN[0] ? 0 : f < DOOR_SHUT[0] ? -0.34 * ease.out(tIn(f, DOOR_OPEN[0], DOOR_OPEN[1])) : -0.34 * (1 - ease.in(tIn(f, DOOR_SHUT[0], DOOR_SHUT[1])));
  const rattle = Math.sin(f * 1.7) * 0.05 * windAt(f) + Math.sin(f * 2.9) * 0.03;
  return (
    <group>
      <mesh position={[WH.x, (WH.h - 1) / 2, 0]} material={M.walls[1]} castShadow receiveShadow><boxGeometry args={[WH.w, WH.h + 1, WH.d]} /></mesh>
      <mesh position={[WH.x, WH.h, 0]} scale={[WH.w, WH.apex, WH.d]} geometry={PRISM} material={M.walls[1]} castShadow receiveShadow />
      <group position={[WH.x, 0, 0]}><Roof w={WH.w} d={WH.d} h={WH.h} apex={WH.apex} mat={M.roofs[1]} /></group>
      {/* a loose roof sheet rattling in the wind */}
      <group position={[WH.x - WH.w / 2 - 0.15, WH.h + 0.05, 1.2]} rotation={[0, 0, -Math.atan2(WH.apex, WH.w / 2) + rattle]}>
        <mesh position={[0.6, 0.12, 0]} material={M.roofs[2]} castShadow><boxGeometry args={[1.3, 0.04, 0.9]} /></mesh>
      </group>
      <mesh position={[WH.x + 0.8, WH.h + WH.apex * 0.55, -1.2]} material={M.chimney} castShadow><boxGeometry args={[0.5, 1.6, 0.5]} /></mesh>
      {WWIN.map((w, i) => <group key={i} position={[w.x, (WIN.y0 + WIN.y1) / 2, FRONT]}><Win w={WIN.w} h={WIN.y1 - WIN.y0} /></group>)}
      <group position={[WH.x + WH.w / 2, 1.5, -0.8]} rotation={[0, Math.PI / 2, 0]}><Win w={0.7} h={0.85} /></group>
      <mesh position={[WDOOR.x, WDOOR.h / 2, FRONT + 0.01]} material={M.hole}><boxGeometry args={[WDOOR.w, WDOOR.h, 0.02]} /></mesh>
      <group position={[WDOOR.x - WDOOR.w / 2, 0, FRONT + 0.04]} rotation={[0, door, 0]}>
        <mesh position={[WDOOR.w / 2, WDOOR.h / 2, 0]} material={M.door} castShadow><boxGeometry args={[WDOOR.w, WDOOR.h, 0.06]} /></mesh>
      </group>
      {PLANKS.map((p, i) => {
        if (f < p.t) return null;
        const k = ease.out(tIn(f, p.t, p.t + 3)), bump = f >= p.t + 3 && f < p.t + 6 ? Math.sin((f - p.t - 3) * 3) * 0.012 : 0;
        return <mesh key={i} position={[p.x + (1 - k) * 0.35, p.y + (1 - k) * 0.12, FRONT + 0.13 + (1 - k) * 0.3 + bump]} rotation={[0, (1 - k) * 0.5, p.tilt + (1 - k) * 0.3]} material={p.mat} castShadow><boxGeometry args={[p.len, 0.17, 0.05]} /></mesh>;
      })}
      {/* the pile of planks he takes them from */}
      {Array.from({ length: PLANKS.length - done }, (_, k) => <mesh key={k} position={[-0.45, 0.04 + k * 0.055, 3.15 + (k % 2) * 0.05]} rotation={[0, 0.35 + (k % 3) * 0.04, 0]} material={k % 2 ? M.plank : M.plank2} castShadow><boxGeometry args={[1.05, 0.05, 0.17]} /></mesh>)}
      {BAGS.map((b, j) => {
        if (f < BAG_F[j]) return null;
        const k = ease.bounce(tIn(f, BAG_F[j], BAG_F[j] + 3));
        return <mesh key={j} position={[b[0], b[1] + (1 - k) * 0.5, b[2]]} rotation={[0.2 * j, j * 0.7, 0.1]} scale={[0.27, 0.13, 0.17]} material={M.bag} castShadow><icosahedronGeometry args={[1, 1]} /></mesh>;
      })}
      <Fence a={[-4.4, 3.45]} b={[-0.75, 3.45]} gap={WDOOR.x} seed={3} />
    </group>
  );
};

// ---------------------------------------------------------------- YOU's house, the mast and the windmill
const BLADE_GEO = (() => { const g = new THREE.CylinderGeometry(0.05, 0.2, BLADE - 0.25, 4); g.translate(0, (BLADE - 0.25) / 2 + 0.25, 0); g.scale(1, 1, 0.28); return g; })();
const GHOST = [1, 2, 3].map((g) => new THREE.MeshBasicMaterial({ color: "#d8dde3", transparent: true, opacity: 0.26 / g, depthWrite: false }));
const Rotor: React.FC<{ f: number }> = ({ f }) => {
  const hub = hubPos(f), th = spinAngle(f), w = omega(f) / OMEGA;
  const swayYaw = f < Q.hoist[1] + 10 ? Math.sin(f * 0.27) * 0.06 : 0;
  const blades = (a: number, mat: THREE.Material, key: string) => (
    <group key={key} rotation={[0, 0, a]}>
      {[0, 1, 2].map((i) => <group key={i} rotation={[0, 0, Math.PI + (i * 2 * Math.PI) / 3]}><mesh rotation={[0, 0.28, 0]} material={mat} castShadow geometry={BLADE_GEO} /></group>)}
    </group>
  );
  return (
    <group position={hub} rotation={[0, YAW + swayYaw, 0]}>
      {/* nacelle on its collar, tail vane behind the mast */}
      <mesh position={[0, 0, -0.4]} material={M.metal} castShadow><boxGeometry args={[0.32, 0.34, 0.9]} /></mesh>
      <mesh position={[0, 0, -HUB_OFF]} material={M.metal}><cylinderGeometry args={[0.14, 0.14, 0.42, 8]} /></mesh>
      <mesh position={[0, 0.05, -1.45]} material={M.metal}><boxGeometry args={[0.06, 0.06, 1.3]} /></mesh>
      <mesh position={[0, 0.2, -2.05]} material={M.blade} castShadow><boxGeometry args={[0.04, 0.75, 0.75]} /></mesh>
      <mesh position={[0, 0, 0.12]} rotation={[Math.PI / 2, 0, 0]} material={M.metal} castShadow><coneGeometry args={[0.2, 0.42, 7]} /></mesh>
      {blades(th, M.blade, "b")}
      {w > 0.25 && <>
        {[1, 2, 3].map((g) => <group key={g}>{blades(th - omega(f) * 0.28 * g, GHOST[g - 1], "g" + g)}</group>)}
        <mesh position={[0, 0, 0.02]} material={M.blur}><circleGeometry args={[BLADE, 28]} /></mesh>
      </>}
    </group>
  );
};
const YouHouse: React.FC<{ f: number }> = ({ f }) => {
  const b = bulbLevel(f), hub = hubPos(f), collar: V3 = [MAST[0], hub[1], MAST[2]];
  const tie: V3 = [MAST[0] + TO_S[0] * 0.14, hub[1] + 0.25, MAST[2] + TO_S[2] * 0.14];
  const winY = (YWIN.y0 + YWIN.y1) / 2, wob = Math.sin(f * 0.5) * 0.08 * windAt(f);
  const cableTop: V3 = [MAST[0] - TO_S[0] * 0.12, hub[1] - 0.2, MAST[2] - TO_S[2] * 0.12];
  const cableBase: V3 = [MAST[0] - TO_S[0] * 0.12, ROOF_Y + 0.05, MAST[2] - TO_S[2] * 0.12];
  const edge: V3 = [YWIN.x + 0.35, ROOF_Y - 0.02, FRONT + 0.08];
  return (
    <group>
      <mesh position={[YH.x, (YH.h - 1) / 2, 0]} material={M.walls[0]} castShadow receiveShadow><boxGeometry args={[YH.w, YH.h + 1, YH.d]} /></mesh>
      <mesh position={[YH.x, (YH.h + ROOF_Y) / 2, 0]} material={M.roofs[2]} castShadow receiveShadow><boxGeometry args={[YH.w + 0.3, ROOF_Y - YH.h, YH.d + 0.3]} /></mesh>
      <mesh position={[YH.x, ROOF_Y + 0.12, -YH.d / 2 - 0.08]} material={M.roofs[0]} castShadow><boxGeometry args={[YH.w + 0.3, 0.24, 0.14]} /></mesh>
      <mesh position={[YH.x + YH.w / 2 + 0.08, ROOF_Y + 0.12, 0]} material={M.roofs[0]} castShadow><boxGeometry args={[0.14, 0.24, YH.d + 0.3]} /></mesh>
      <mesh position={[0.55, ROOF_Y + 0.6, -1.5]} material={M.chimney} castShadow><boxGeometry args={[0.5, 1.2, 0.5]} /></mesh>
      {/* the window with the bulb, a side window, the door */}
      <group position={[YWIN.x, winY, FRONT]}><Win w={YWIN.w} h={YWIN.y1 - YWIN.y0} glow={b} /></group>
      <group position={[YH.x + YH.w / 2, 1.5, -0.6]} rotation={[0, Math.PI / 2, 0]}><Win w={0.7} h={0.85} glow={b * 0.75} /></group>
      <mesh position={[YDOOR.x, YDOOR.h / 2, FRONT + 0.03]} material={M.door}><boxGeometry args={[YDOOR.w, YDOOR.h, 0.05]} /></mesh>
      <mesh position={BULB}><sphereGeometry args={[0.085, 10, 8]} />{b > 0 ? <meshBasicMaterial color={new THREE.Color(5, 3.9, 1.9).multiplyScalar(b)} toneMapped={false} /> : <meshStandardMaterial color="#2a2c30" />}</mesh>
      <Rod a={[BULB[0], YWIN.y1 - 0.02, BULB[2]]} b={[BULB[0], BULB[1] + 0.08, BULB[2]]} r={0.008} mat={M.cable} />
      {/* light falling out of the window into the rain */}
      {b > 0 && (
        <mesh position={[YWIN.x, 0.95, FRONT + 1.15]} rotation={[-1.0, 0, 0]}>
          <cylinderGeometry args={[0.6, 1.9, 2.9, 4, 1, true]} />
          <meshBasicMaterial color={GOLD.clone().multiplyScalar(0.16 * b)} transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      )}
      <pointLight position={[YWIN.x, 1.6, FRONT + 0.9]} color="#ffc066" intensity={18 * b} distance={0} decay={2} />
      <pointLight position={[YH.x + YH.w / 2 + 0.8, 1.6, -0.6]} color="#ffc066" intensity={7 * b} distance={0} decay={2} />
      <Fence a={[0.9, 3.55]} b={[4.0, 3.55]} gap={YDOOR.x} seed={5} />
      {/* ladder */}
      <group position={[LADDER.x, LADDER.top / 2, (FRONT + LADDER.base) / 2 + 0.05]} rotation={[-Math.atan2(LADDER.base - FRONT, LADDER.top), 0, 0]}>
        {[-0.21, 0.21].map((x) => <mesh key={x} position={[x, 0, 0]} material={M.plank} castShadow><boxGeometry args={[0.06, LADDER.top + 0.1, 0.06]} /></mesh>)}
        {Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[0, -LADDER.top / 2 + 0.3 + i * 0.32, 0]} material={M.plank}><boxGeometry args={[0.42, 0.04, 0.04]} /></mesh>)}
      </group>
      {/* mast, guys, pulley, pin, rope, power cable */}
      <mesh position={[MAST[0], ROOF_Y + MAST_H / 2, MAST[2]]} material={M.metal} castShadow><cylinderGeometry args={[0.065, 0.09, MAST_H, 6]} /></mesh>
      <mesh position={[MAST[0], ROOF_Y + 0.06, MAST[2]]} material={M.metal}><boxGeometry args={[0.5, 0.12, 0.5]} /></mesh>
      <Rod a={[MAST[0], ROOF_Y + 2.2, MAST[2]]} b={[0.25, ROOF_Y, -2.0]} r={0.012} mat={M.cable} />
      <Rod a={[MAST[0], ROOF_Y + 2.2, MAST[2]]} b={[3.4, ROOF_Y, -2.0]} r={0.012} mat={M.cable} />
      <mesh position={PULLEY} rotation={[0, Math.atan2(TO_S[0], TO_S[2]) + Math.PI / 2, Math.PI / 2]} material={M.metal}><cylinderGeometry args={[0.12, 0.12, 0.06, 10]} /></mesh>
      <mesh position={[MAST[0], ROOF_Y + MAST_H + 0.04, MAST[2]]} material={M.metal}><boxGeometry args={[0.16, 0.12, 0.16]} /></mesh>
      <mesh position={PIN_PT} material={M.metal}><boxGeometry args={[0.16, 0.12, 0.16]} /></mesh>
      {f < Q.release && <Rod a={[PIN_PT[0] - LAT[0] * 0.22, PIN_PT[1], PIN_PT[2] - LAT[2] * 0.22]} b={[PIN_PT[0] + LAT[0] * 0.22, PIN_PT[1], PIN_PT[2] + LAT[2] * 0.22]} r={0.025} mat={M.trim} />}
      {f < Q.release && <Rod a={PIN_PT} b={[collar[0], collar[1] - 0.3, collar[2]]} r={0.008} mat={M.cable} />}
      <Rod a={tie} b={PULLEY} r={0.022} mat={M.rope} />
      <mesh position={collar} material={M.metal}><cylinderGeometry args={[0.13, 0.13, 0.3, 8]} /></mesh>
      <Line pts={sagPts(cableTop, cableBase, 0, 6, [-TO_S[0] * 0.35 + wob, 0, -TO_S[2] * 0.35])} r={0.02} mat={M.cable} />
      <Line pts={[cableBase, [cableBase[0], ROOF_Y + 0.03, edge[2] - 0.3], [edge[0], ROOF_Y + 0.03, edge[2] - 0.3], edge, [edge[0], YWIN.y1 + 0.12, edge[2]]]} r={0.02} mat={M.cable} />
      <Rotor f={f} />
    </group>
  );
};

// ---------------------------------------------------------------- the set
const Static: React.FC = () => (
  <>
    <mesh geometry={SKY} material={M.sky} renderOrder={-1} />
    <mesh geometry={GROUND} material={M.ground} receiveShadow />
    {HOUSES.map((s, i) => <House key={i} s={s} />)}
    {/* dead power line along the road */}
    {[[-8.0, 4.0], [-22, 3.6], [8.6, 0.2], [10.2, -12], [6.0, -24], [3.8, -36]].map(([x, z], i) => (
      <mesh key={i} position={[x, groundY(x, z) + 3.2, z]} rotation={[0.03 * i, 0, 0.04 * (i % 2 ? 1 : -1)]} material={M.trunk} castShadow><cylinderGeometry args={[0.09, 0.12, 6.4, 5]} /></mesh>
    ))}
    {([[[-8.0, 4.0], [-22, 3.6]], [[8.6, 0.2], [10.2, -12]], [[10.2, -12], [6.0, -24]], [[6.0, -24], [3.8, -36]]] as [number, number][][]).map(([a, b], i) => (
      <Line key={i} pts={sagPts([a[0], groundY(a[0], a[1]) + 6.2, a[1]], [b[0], groundY(b[0], b[1]) + 6.2, b[1]], 0.9, 8)} r={0.02} mat={M.cable} />
    ))}
  </>
);

export const VillageSet: React.FC<{ f: number; cam: Cam3 }> = ({ f }) => {
  const fl = flashAt(f), still = useMemo(() => <Static />, []);
  const bolt = Q.lightning.findIndex((L) => f >= L && f < L + 3 && LENV[Math.floor(f - L)] > 0.5);
  return (
    <>
      <hemisphereLight args={["#8696b0", "#151920", 1.35 + 2.3 * fl]} />
      <directionalLight position={[-18, 30, -14]} intensity={1.5} color="#a8b7cc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-camera-near={1} shadow-camera-far={90} shadow-bias={-0.0004} />
      <directionalLight position={[-30, 60, -90]} intensity={4.5 * fl} color="#dfe8ff" />
      {still}
      <WallsHouse f={f} />
      <YouHouse f={f} />
      {TREES.map((t, i) => <Tree key={i} t={t} f={f} />)}
      <Debris f={f} />
      {bolt >= 0 && <Line pts={BOLTS[bolt]} r={0.35} mat={BOLT_MAT} />}
    </>
  );
};

// ---------------------------------------------------------------- camera, environment, anchors
const T_MED: V3 = [0.25, 4.5, 0.2];
const KEYS: CamKey3[] = [
  { f: 180, pos: [11.8, 5.6, 28.4], target: T_MED, fov: 44 },
  { f: 298, pos: [14.4, 5.4, 27.0], target: [0.35, 4.5, 0.3], fov: 44, e: "linear" },
  { f: 316, pos: [12.0, 5.0, 22.6], target: [1.1, 4.2, 0.5], fov: 44, e: "inOut" }, // push-in while the bulb comes on
  { f: 352, pos: [8.5, 46, 40], target: [-1.5, 0, -11], fov: 50, e: "inOut" }, // the crane: up and back over the village
];
const cam = (f: number): Cam3 => {
  const c = camTrack(f, KEYS), fl = flashAt(f) * 0.05, j = 0.035 * windAt(f);
  const dx = Math.sin(f * 0.53) * j + Math.sin(f * 1.31) * j * 0.4 + fl, dy = Math.sin(f * 0.71 + 1) * j * 0.6;
  return { ...c, target: [c.target[0] + dx, c.target[1] + dy, c.target[2]] };
};
const env = (f: number): Env => {
  const fl = flashAt(f), bg = new THREE.Color("#171d26").lerp(new THREE.Color("#7d8aa0"), fl * 0.65);
  const up = ease.inOut(tIn(f, Q.crane[0], Q.crane[1]));
  return { bg: "#" + bg.getHexString(), fog: { color: "#" + bg.getHexString(), near: lerp(24, 40, up), far: lerp(115, 210, up) }, bloom: 0.95, exposure: 1.2 + fl * 0.35 };
};

const track3 = (f: number, keys: [number, V3][]): V3 => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (f <= keys[i][0]) return lerp3(keys[i - 1][1], keys[i][1], ease.inOut(tIn(f, keys[i - 1][0], keys[i][0])));
  return keys[keys.length - 1][1];
};
const LADDER_FOOT: V3 = [LADDER.x, 0.05, LADDER.base - 0.08], LADDER_TOP: V3 = [LADDER.x, ROOF_Y - 0.2, FRONT + 0.15];
const ROOF_EDGE: V3 = [LADDER.x + 0.1, ROOF_Y, FRONT - 0.35];
const W_AT = (i: number): V3 => [WWIN[i].x + 0.5, 0, FRONT + 0.55];
const W_DOOR: V3 = [WDOOR.x + 0.6, 0, FRONT + 0.85], W_IN: V3 = [WDOOR.x, 0, FRONT + 0.1];
const faceTo = (c: Cam3, from: V3, to: V3): 1 | -1 => (project(c, to).x >= project(c, from).x ? 1 : -1);

const anchors = (f: number): Record<string, Anchor> => {
  const c = cam(f), hub = hubPos(f), b = bulbLevel(f);
  // YOU: up the ladder, across the roof to the mast, hauls, pulls the pin, steps back to watch
  let you: Anchor;
  if (f < 202) {
    const t = ease.inOut(tIn(f, 182, 202));
    you = { feet: lerp3(LADDER_FOOT, LADDER_TOP, t), facing: 1, mode: f < 182 ? "stand" : "climb" };
  } else {
    const feet = track3(f, [[202, ROOF_EDGE], [205, ROOF_EDGE], [213, S_HAUL], [279, S_HAUL], [283, S_PIN], [288, S_PIN], [296, S_WATCH]]);
    you = { feet, facing: faceTo(c, feet, MAST), mode: "stand" };
  }
  const tie: V3 = [MAST[0] + TO_S[0] * 0.14, hub[1] + 0.25, MAST[2] + TO_S[2] * 0.14];
  you.extra = {
    rope: [PULLEY[0], PULLEY[1] - 0.1, PULLEY[2]], // the free end leaves the pulley at the mast top and comes down to his hands
    ropeRotor: tie, hub, pin: PIN_PT, bulb: BULB, bulbLevel: b, spin: omega(f) / OMEGA, flash: flashAt(f),
  };
  // BUILDS WALLS: near window, far window, sandbags at the door, inside
  const wf = track3(f, [[180, W_AT(0)], [221, W_AT(0)], [226, W_AT(1)], [247, W_AT(1)], [251, W_DOOR], [262, W_DOOR], [267, W_IN]]);
  const next = PLANKS.find((p) => f <= p.t + 2) ?? PLANKS[PLANKS.length - 1];
  const bagI = Math.min(BAGS.length - 1, BAG_F.filter((t) => f >= t - 1).length);
  const hammerAt: V3 = f < 249 ? [next.x, next.y, FRONT + 0.16] : [BAGS[bagI][0], BAGS[bagI][1] + 0.1, BAGS[bagI][2]];
  const walls: Anchor = {
    feet: wf, facing: faceTo(c, wf, f < 262 ? hammerAt : W_IN), mode: f >= Q.shut[1] ? "hidden" : "stand",
    extra: { hammerAt, planks: PLANK_F.filter((t) => f >= t).length, bags: BAG_F.filter((t) => f >= t).length },
  };
  return { you, walls };
};

export const villageApi: SetApi = { range: [180, 360], cam, env, anchors };
