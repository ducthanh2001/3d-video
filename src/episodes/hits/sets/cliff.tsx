// Scene 3 "the crack" (frames 360-510): a 120 m glassy desert escarpment split by ONE zigzag crack from the sand to the summit.
// WALKS AWAY tries the smooth wall twice and slides off, says "It's broken." and walks off screen-left; YOU hand-jams up the
// crack. Q.pull: a fast pull-back (burst ease) reveals that the crack is the only line from the base to the glowing summit.
//
// World: metres, y up. The wall face is the plane z ~ 0 facing +z (the camera side), from x = X_L (far left, lost in haze)
// to the corner at x = X_R (the desert and mesas show beyond it on screen-right in the wide shot). The crack starts at x = 0
// on the sand and zigzags up to (xc(TOP), TOP). Everything is a pure function of f; set dressing uses seeded().
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { clamp, ease, lerp } from "../../../kit/core";
import { stepped } from "../../../kit/motion";
import { Cam3, CamKey3, LOOK, V3, camTrack, project, seeded } from "../engine";
import { Q } from "../events";
import { Anchor, Env, SetApi } from "./types";

// ---------------------------------------------------------------- the crack line (shared by geometry, anchors, camera)
const TOP = 120, X_L = -260, X_R = 32, GROOVE_D = 1.2;
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const drift = (y: number) => 2.6 * Math.sin(y / 33 + 0.6) - 2.6 * Math.sin(0.6);
const NODES: [number, number][] = (() => {
  const r = seeded(31), pts: [number, number][] = [[0, 0]];
  let y = 0, s = 1;
  while (y < TOP) {
    y = Math.min(TOP, y + 4.5 + r() * 5);
    s = -s;
    pts.push([y >= TOP ? drift(TOP) : drift(y) + s * (1.0 + r() * 1.3), y]);
  }
  return pts;
})();
/** crack centre x at height y (straight segments between nodes = the zigzag) */
export const xc = (y: number) => {
  if (y <= 0) return NODES[0][0];
  for (let i = 1; i < NODES.length; i++) if (y <= NODES[i][1]) { const [x0, y0] = NODES[i - 1], [x1, y1] = NODES[i]; return lerp(x0, x1, (y - y0) / (y1 - y0)); }
  return NODES[NODES.length - 1][0];
};
/** crack width at height y */
const gapW = (y: number) => lerp(0.36, 0.58, smooth(4, 22, y)) + 0.07 * Math.sin(y * 0.37) + 0.04 * Math.sin(y * 1.13 + 1); // hand-width at the base, wider up high so it reads in the wide shot
const CRACK_TOP: V3 = [xc(TOP), TOP, 0];

// ---------------------------------------------------------------- the glassy face
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const BULGES = (() => {
  const r = seeded(77), out: { x: number; y: number; a: number; sx: number; sy: number }[] = [];
  while (out.length < 6) {
    const x = -95 + r() * 125;
    if (Math.abs(x) < 10) continue;
    out.push({ x, y: 22 + r() * 80, a: 0.5 + r() * 0.8, sx: 11 + r() * 10, sy: 16 + r() * 14 }); // broad, gentle swells: no edges to hold
  }
  return out;
})();
const bulge = (x: number, y: number) => BULGES.reduce((s, b) => s + b.a * Math.exp(-(((x - b.x) / b.sx) ** 2) - (((y - b.y) / b.sy) ** 2)), 0);
/** distances of the columns from the crack edge (dense at the lip, up to 6 m apart far out) */
const colDists = (total: number) => {
  const d = [0, 0.12, 0.6];
  let step = 0.6;
  while (d[d.length - 1] < total) { step = Math.min(d[d.length - 1] < 60 ? 2.6 : 8, step * 1.2); d.push(d[d.length - 1] + step); }
  return d.map((v) => v * (total / d[d.length - 1])); // nominal; rescaled per row below
};
const ROWS: number[] = (() => {
  const ys = [-2];
  for (let i = 1; i < NODES.length; i++) {
    const y0 = NODES[i - 1][1], y1 = NODES[i][1], k = Math.ceil((y1 - y0) / 2.6);
    for (let j = 0; j < k; j++) ys.push(lerp(y0, y1, j / k));
  }
  ys.push(TOP);
  return ys;
})();

/** xf = the column's x if the crack were straight (fluting follows it, so the far face has no zigzag in it) */
const faceZ = (x: number, xf: number, y: number, d: number, col: number, side: number, row: number) => {
  if (d < 0.01) return -0.06; // the lip bevel into the crack
  const far = smooth(0.5, 3.0, d);
  const b = bulge(xf, y) * smooth(1.5, 7, d) * smooth(8, 20, y) * smooth(TOP, TOP - 10, y);
  // broad vertical flutes, polished: these are the highlight streaks that slide across the wall when the camera moves
  const flute = (0.34 * Math.sin(xf * 0.21 + 1.3) + 0.2 * Math.sin(xf * 0.57 + 0.4) + 0.07 * Math.sin(xf * 1.7)) * (0.8 + 0.2 * Math.sin(y * 0.04 + xf * 0.1)) * far;
  const wob = (hash(col * 13.7 + row * 3.1 + side) - 0.5) * 0.02 * far;
  return b + flute + wob + 0 * x;
};

const buildFace = () => {
  const pos: number[] = [], idx: number[] = [];
  const section = (side: -1 | 1) => {
    const total = side < 0 ? -X_L - 0.3 : X_R - 0.3; // nominal: column j sits at x = side * (0.3 + D[j]) once away from the crack
    const D = colDists(total), base = pos.length / 3, nc = D.length;
    ROWS.forEach((y0, ri) => {
      const yc = Math.max(0, y0), g = gapW(yc), edge = xc(yc) + (side * g) / 2;
      const span = side < 0 ? edge - X_L : X_R - edge, sc = span / D[nc - 1];
      for (let j = 0; j < nc; j++) {
        const xf = side * (0.3 + D[j]), x = lerp(edge + side * D[j] * sc, xf, smooth(2, 16, D[j])), d = Math.abs(x - edge);
        const y = ri === ROWS.length - 1 && d > 1 ? TOP + (hash(j * 3.3 + side) - 0.5) * 0.5 : y0;
        pos.push(x, y, faceZ(x, xf, y, d, j, side, ri));
      }
    });
    for (let r = 0; r < ROWS.length - 1; r++)
      for (let j = 0; j < nc - 1; j++) {
        const a = base + r * nc + j, b = a + 1, c = a + nc, e = c + 1;
        if (side > 0) idx.push(a, b, e, a, e, c);
        else idx.push(a, e, b, a, c, e);
      }
  };
  section(-1); section(1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
const strip = (pts: (y: number, g: number, x: number) => V3[]) => {
  const pos: number[] = [], idx: number[] = [];
  let n = 0;
  ROWS.forEach((y0) => { const yc = Math.max(0, y0), p = pts(y0, gapW(yc), xc(yc)); n = p.length; p.forEach((v) => pos.push(...v)); });
  for (let r = 0; r < ROWS.length - 1; r++) for (let j = 0; j < n - 1; j++) { const a = r * n + j, b = a + 1, c = a + n, e = c + 1; idx.push(a, b, c, b, e, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
const buildGrooveWalls = () => strip((y, g, x) => [[x - g / 2, y, -0.06], [x - g * 0.3, y, -GROOVE_D], [x + g * 0.3, y, -GROOVE_D], [x + g / 2, y, -0.06]]);
const buildGrooveBack = () => strip((y, g, x) => [[x - g * 0.3, y, -GROOVE_D + 0.02], [x + g * 0.3, y, -GROOVE_D + 0.02]]);
const buildShadowL = () => strip((y, g, x) => [[x - g / 2 - 0.22, y, 0.03], [x - g / 2, y, 0.03]]);
const buildShadowR = () => strip((y, g, x) => [[x + g / 2, y, 0.03], [x + g / 2 + 0.16, y, 0.03]]);

// ---------------------------------------------------------------- sky + environment (reflections on the glassy face)
const C = (h: string) => new THREE.Color(h);
const SKY = { ground: C("#aea494"), horizon: C("#d8d0c2"), mid: C("#b4b7bb"), zenith: C("#6c7682"), glow: C("#ffcf8a") };
const WIDE_POS: V3 = [10, 52, 245], WIDE_TGT: V3 = [2, 62, 0];
const SUN_POS: V3 = (() => {
  const p: V3 = [CRACK_TOP[0] + 7, TOP + 13, 0], d = new THREE.Vector3(p[0] - WIDE_POS[0], p[1] - WIDE_POS[1], p[2] - WIDE_POS[2]).normalize();
  return [WIDE_POS[0] + d.x * 2600, WIDE_POS[1] + d.y * 2600, WIDE_POS[2] + d.z * 2600];
})();
const SUN_DIR = new THREE.Vector3(...SUN_POS).normalize();
const skyColor = (dir: THREE.Vector3, envExtra: boolean) => {
  const e = Math.asin(clamp(dir.y, -1, 1));
  const c = new THREE.Color();
  if (e < 0) c.copy(SKY.horizon).lerp(SKY.ground, smooth(0, -0.08, e));
  else if (e < 0.3) c.copy(SKY.horizon).lerp(SKY.mid, smooth(0, 0.3, e));
  else c.copy(SKY.mid).lerp(SKY.zenith, smooth(0.3, 1.3, e));
  const glow = Math.pow(Math.max(0, dir.dot(SUN_DIR)), 10) * 0.9;
  c.lerp(SKY.glow, glow);
  if (envExtra) {
    // what the face reflects (the sky behind the camera): a bright warm band low in the sky + soft vertical panels of light
    const band = Math.exp(-(((e - 0.12) / 0.12) ** 2)) * (dir.z > 0 ? 1 : 0.4);
    const az = Math.atan2(dir.x, dir.z);
    const panels = Math.max(0, Math.sin(az * 9 + 0.7)) ** 6 * smooth(-0.1, 0.1, e) * smooth(0.9, 0.3, e);
    c.multiplyScalar(0.55).add(new THREE.Color(1.0, 0.86, 0.66).multiplyScalar(band * 1.6 + panels * 2.4));
  }
  return c;
};
const skyGeo = (r: number, envExtra: boolean) => {
  const g = new THREE.SphereGeometry(r, 64, 32), p = g.attributes.position, col: number[] = [], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); const c = skyColor(v, envExtra); col.push(c.r, c.g, c.b); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return g;
};
const useEnvMap = () => {
  const gl = useThree((s) => s.gl);
  return useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl), sc = new THREE.Scene();
    sc.add(new THREE.Mesh(skyGeo(50, true), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false })));
    const tex = pm.fromScene(sc, 0.02, 0.1, 200).texture;
    pm.dispose();
    return tex;
  }, [gl]);
};

// ---------------------------------------------------------------- desert dressing
type Rock = { p: V3; s: V3; r: V3; c: string };
const ROCKS: Rock[] = (() => {
  const r = seeded(509), out: Rock[] = [];
  const keepOut = (x: number, z: number) => (x > -15 && x < 3 && z < 2.6) || (x > -1.5 && x < 2 && z < 3.5) || (z > 3 && z < 16 && x > -6 && x < 4);
  for (let i = 0; i < 170; i++) {
    const nearWall = i < 110;
    const x = -70 + r() * 102, z = nearWall ? 0.4 + r() ** 2 * 6 : 2 + r() * 50;
    if (keepOut(x, z) || x > X_R + 6) continue;
    const s = (nearWall ? 0.12 + r() ** 3 * 1.1 : 0.1 + r() ** 3 * 0.7) * (z > 3 && x > -8 && x < 6 ? 0.5 : 1);
    out.push({ p: [x, s * 0.35, z], s: [s * (0.8 + r() * 0.6), s * (0.5 + r() * 0.5), s * (0.8 + r() * 0.6)], r: [r() * 3, r() * 3, r() * 3], c: r() < 0.5 ? LOOK.rock : "#7a7d82" });
  }
  // small pebbles where the figures stand and in front of the camera (texture for the close shot, never in the way)
  for (let i = 0; i < 70; i++) {
    const x = -9 + r() * 12, z = 0.5 + r() * 11, s = 0.04 + r() ** 2 * 0.12;
    out.push({ p: [x, s * 0.3, z], s: [s, s * 0.6, s * (0.8 + r() * 0.5)], r: [r() * 3, r() * 3, r() * 3], c: r() < 0.5 ? "#6a6d72" : "#8a8c90" });
  }
  // a few big faceted boulders, kept out of the base shot
  [[-10, 1.5, 3.2, 1.9], [-19, 1.2, 9, 1.6], [12, 1.3, 4.5, 1.6], [24, 1, 13, 1.2], [-36, 2.4, 4, 3], [-27, 0.9, 20, 1.1]].forEach(([x, y, z, s], i) =>
    out.push({ p: [x, y * 0.7, z], s: [s * 1.2, s, s], r: [i * 0.7, i * 1.3, i * 0.4], c: "#686c72" }));
  return out;
})();
const MESAS = [[8, 1500, 150, 260], [13, 950, 95, 140], [19, 1900, 210, 380], [26, 1250, 120, 200], [34, 2100, 180, 420], [-30, 1400, 140, 300]].map(([deg, dist, h, rad]) => {
  const t = (deg * Math.PI) / 180;
  return { p: [WIDE_POS[0] + Math.sin(t) * dist, h / 2, WIDE_POS[2] - Math.cos(t) * dist] as V3, h, rad };
});
const buildGround = () => {
  const g = new THREE.PlaneGeometry(700, 700, 140, 140), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) - 60, z = -p.getY(i); // plane is rotated -90deg about x: local y = -world z
    const away = Math.max(z - 6, x - X_R - 4, 0);
    const h = smooth(0, 60, away) * (1.6 * Math.sin(x * 0.031 + z * 0.017) + 1.1 * Math.sin(x * 0.07 - z * 0.05) + 0.6 * Math.sin(z * 0.13)) + (hash(i) - 0.5) * 0.07;
    p.setZ(i, z < -2 ? -3 : h); // behind the wall: under the rock
  }
  g.computeVertexNormals();
  return g;
};

// ---------------------------------------------------------------- the set
export const CliffSet: React.FC<{ f: number; cam: Cam3 }> = () => {
  const env = useEnvMap();
  const geo = useMemo(() => ({ face: buildFace(), walls: buildGrooveWalls(), back: buildGrooveBack(), shadowL: buildShadowL(), shadowR: buildShadowR(), ground: buildGround(), sky: skyGeo(4000, false) }), []);
  const rockGeo = useMemo(() => new THREE.DodecahedronGeometry(1, 0), []);
  const chocks = useMemo(() => [8.5, 26, 44.5, 61, 79, 97, 112].map((y, i) => ({ p: [xc(y), y, -0.45] as V3, s: gapW(y) * (0.42 + hash(i) * 0.12), r: i })), []);
  const rim = useMemo(() => {
    const out: { x: number; w: number; c: [number, number, number] }[] = [];
    for (let x = -130; x < X_R; x += 3) {
      const xm = x + 1.5;
      if (Math.abs(xm - CRACK_TOP[0]) < gapW(TOP) / 2 + 1.5) continue; // the notch where the crack breaks the edge
      const I = 0.6 + 5 * Math.exp(-(((xm - CRACK_TOP[0]) / 16) ** 2));
      out.push({ x: xm, w: 3.05, c: [1.0 * I, 0.62 * I, 0.22 * I] });
    }
    return out;
  }, []);
  return (
    <>
      <mesh geometry={geo.sky}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>
      <hemisphereLight args={["#d9dde3", "#8a7a62", 0.75]} />
      <directionalLight position={[-135, 95, 60]} intensity={2.1} color="#fff0dc" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004}
        shadow-camera-left={-45} shadow-camera-right={45} shadow-camera-top={45} shadow-camera-bottom={-45} shadow-camera-near={1} shadow-camera-far={500} />
      {/* the rising sun just over the summit: warms the top of the face around the crack exit */}
      <pointLight position={[CRACK_TOP[0] + 5, TOP + 14, 24]} intensity={6000} color="#ffb860" decay={2} distance={0} />
      {/* the escarpment */}
      <mesh geometry={geo.face}>
        <meshStandardMaterial color="#6f747b" roughness={0.12} metalness={0.6} envMap={env} envMapIntensity={1.25} flatShading />
      </mesh>
      <mesh position={[(X_L + X_R) / 2, TOP / 2 - 2, -151.6]}><boxGeometry args={[X_R - X_L, TOP + 4, 300]} /><meshStandardMaterial color="#45484d" roughness={0.95} flatShading /></mesh>
      {/* the crack: groove walls, black depth, chockstones, a thin shadow line on both lips */}
      <mesh geometry={geo.walls}><meshStandardMaterial color="#111113" roughness={1} flatShading side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.back}><meshBasicMaterial color="#050506" side={THREE.DoubleSide} /></mesh>
      {[geo.shadowL, geo.shadowR].map((g, i) => <mesh key={i} geometry={g}><meshBasicMaterial color="#000" transparent opacity={0.42} depthWrite={false} side={THREE.DoubleSide} /></mesh>)}
      {chocks.map((c) => <mesh key={c.r} geometry={rockGeo} position={c.p} scale={c.s} rotation={[c.r, c.r * 2, 0]}><meshStandardMaterial color="#8d9196" roughness={0.8} flatShading /></mesh>)}
      {/* gold rim on the summit edge, brightest where the crack tops out */}
      {rim.map((s) => <mesh key={s.x} position={[s.x, TOP + 0.05, 0.12]}><boxGeometry args={[s.w, 1.0, 0.6]} /><meshBasicMaterial color={s.c} toneMapped={false} fog={false} /></mesh>)}
      <mesh position={SUN_POS}><sphereGeometry args={[42, 32, 16]} /><meshBasicMaterial color={[2.6, 1.45, 0.45]} toneMapped={false} fog={false} /></mesh>
      {/* sand, rubble, boulders */}
      <mesh geometry={geo.ground} rotation={[-Math.PI / 2, 0, 0]} position={[-60, 0, 0]} receiveShadow><meshStandardMaterial color="#b0a189" roughness={1} flatShading /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 0]}><circleGeometry args={[4200, 48]} /><meshStandardMaterial color="#ab9d86" roughness={1} /></mesh>
      {ROCKS.map((k, i) => <mesh key={i} geometry={rockGeo} position={k.p} scale={k.s} rotation={k.r} castShadow receiveShadow><meshStandardMaterial color={k.c} roughness={0.9} flatShading /></mesh>)}
      {MESAS.map((m, i) => <mesh key={i} position={m.p}><cylinderGeometry args={[m.rad * 0.8, m.rad, m.h, 7, 1]} /><meshStandardMaterial color="#8e8578" roughness={1} flatShading /></mesh>)}
    </>
  );
};

// ---------------------------------------------------------------- camera
const KEYS: CamKey3[] = [
  { f: 360, pos: [-0.6, 1.25, 14.0], target: [-1.4, 2.9, 0], fov: 50 },
  { f: 400, pos: [-0.3, 1.3, 13.6], target: [-1.1, 3.1, 0], fov: 50, e: "linear" },
  { f: 452, pos: [0.25, 1.7, 13.0], target: [-0.5, 5.6, 0], fov: 49, e: "inOut" }, // slow tilt up with YOU's first metres
  { f: Q.pull[1], pos: WIDE_POS, target: WIDE_TGT, fov: 40, e: "burst" }, // THE TWIST: fastest on the first frame, settles
  { f: 510, pos: [9.2, 52.6, 241], target: [2, 62.2, 0], fov: 40, e: "linear" }, // hold with a breath of drift
];
const cam = (f: number): Cam3 => camTrack(f, KEYS);

const env = (): Env => ({ bg: "#d8d0c2", fog: { color: "#d8d0c2", near: 160, far: 2400 }, bloom: 0.85, exposure: 1.0 });

// ---------------------------------------------------------------- anchors
/** YOU's feet height on the crack: three effortful 1.5 m moves in the close shot, the time-jump hidden in the pull, then 2 m moves */
export const youHeight = (f: number) => {
  if (f < Q.climb[0]) return 0;
  const close = 1.5 * stepped(clamp((f - Q.climb[0]) / ((Q.pull[0] - Q.climb[0]) / 3), 0, 3));
  const jump = f > Q.pull[0] ? 39.5 * ease.burst((f - Q.pull[0]) / (Q.pull[1] - Q.pull[0])) : 0;
  const late = f > 470 ? 2 * stepped(clamp((f - 470) / 13.3, 0, 3)) : 0;
  return close + jump + late;
};
const WALK_V = 1.4 / 30;
const walksFeet = (f: number): { feet: V3; mode: Anchor["mode"]; facing: 1 | -1 } => {
  const X0 = -3.6;
  // scramble up the smooth wall and slide back, twice
  const climbs: { up: [number, number]; top: number; slide: [number, number] }[] = [
    { up: [364, Q.slide1[0]], top: 1.3, slide: Q.slide1 },
    { up: [Q.slide1[1] + 2, Q.slide2[0] + 2], top: 1.5, slide: [Q.slide2[0] + 2, Q.slide2[1]] },
  ];
  for (const c of climbs) {
    if (f >= c.up[0] && f < c.up[1]) return { feet: [X0, c.top * ease.out((f - c.up[0]) / (c.up[1] - c.up[0])), 0.28], mode: "climb", facing: 1 };
    if (f >= c.slide[0] && f < c.slide[1]) {
      const t = (f - c.slide[0]) / (c.slide[1] - c.slide[0]);
      const h = c.top * (1 - ease.in(t)) - 0.12 * Math.sin(Math.PI * clamp(t / 0.4)) * (1 - t); // a scrabbling catch, then the drop
      return { feet: [X0, Math.max(0, h), 0.28], mode: "climb", facing: 1 };
    }
  }
  if (f < Q.leave) {
    const t = ease.inOut((f - Q.slide2[1]) / 8); // steps back from the wall to look at the crack
    return { feet: [lerp(X0, X0 + 0.3, t), 0, lerp(0.35, 1.1, t)], mode: "stand", facing: 1 };
  }
  const dt = f - Q.leave, d = WALK_V * dt * clamp(dt / 10);
  return { feet: [X0 + 0.3 - d, 0, 1.1 + d * 0.15], mode: "stand", facing: -1 };
};
const walksOffFrame = (f: number) => {
  for (let g = Q.leave; g <= f; g++) if (project(cam(g), walksFeet(g).feet).x < -110) return true;
  return false;
};
const anchors = (f: number): Record<string, Anchor> => {
  // YOU
  let you: Anchor;
  if (f < Q.climb[0]) {
    const t = ease.inOut((f - 372) / 22);
    you = { feet: [lerp(1.35, xc(0) + 0.15, t), 0, lerp(1.0, 0.35, t)], facing: -1, mode: "stand", extra: { crackTop: CRACK_TOP } };
  } else {
    const h = youHeight(f), hy = h + 1.9;
    // facing +1 while climbing: the camera sits to the right of the crack in both shots, so it sees his right side
    you = { feet: [xc(h), h, 0.25], facing: 1, mode: "climb", extra: { hand: [xc(hy), hy, 0.2], crackTop: CRACK_TOP } };
  }
  // WALKS AWAY
  const w = walksFeet(f);
  const walks: Anchor = walksOffFrame(f) ? { ...w, mode: "hidden" } : { ...w, extra: w.mode === "climb" ? { hand: [w.feet[0] + 0.1, w.feet[1] + 1.9, 0.15] } : undefined };
  return { you, walks };
};

export const cliffApi: SetApi = { range: [360, 510], cam, env, anchors };
