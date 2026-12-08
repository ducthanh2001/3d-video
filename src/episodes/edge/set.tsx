// The 3D world of "They couldn't see the risk. So they jumped.": an open-plan office floor high on a tower with one side
// (x = EDGE_X) completely open to the sky, a sea of fog below the slab, and under the fog a sunlit plaza with a pile of gold.
// Figures are 2D and drawn above the canvas by other code; this file only builds the 3D world.
//
// World: metres, y up, floor top y = 0. Office x in [-16, EDGE_X], z in [-7, 9]; the drop is x > EDGE_X. The queue walks
// along z = QUEUE_Z toward +x. Everything is a pure function of f; set dressing uses seeded().
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { clamp, lerp, prog } from "../../kit/core";
import { Cam3, V3, seeded } from "../hits/engine";
import { Env } from "../hits/sets/types";
import { EDGE_X, FOG_BOTTOM, FOG_TOP, GOLD_CENTER, GROUND_Y, Q, YOU_DESK } from "./events";
import { GOLD_SPOTS, goldTakeoffs } from "./motion";

// ---------------------------------------------------------------- exported layout
export const SLAB_T = 0.45;
export const CEIL_Y = 3.2;
export const DESK_TOP_Y = 0.75;
/** the EXIT sign post foot (sign face toward +z, panel centre ~0.9 m up, top 1.1 m) */
export const EXIT_SIGN: V3 = [EDGE_X - 0.4, 0, -1.4];
/** the crumbling stretch of the lip (z range); chips break off here during Q.teeter and as the camera dives */
export const LIP_CRUMBLE: [number, number] = [-0.6, 1.6];
/** YOU's desk: top centre and his monitor (he sits at YOU_DESK facing +x) */
export const YOU_DESK_TOP: V3 = [YOU_DESK[0] + 0.75, DESK_TOP_Y, YOU_DESK[2]];
export const YOU_MONITOR: V3 = [YOU_DESK[0] + 1.03, DESK_TOP_Y + 0.33, YOU_DESK[2]];
const OFFICE_X0 = -16, OFFICE_Z0 = -7, OFFICE_Z1 = 9;
const TOWER_TOP = CEIL_Y + SLAB_T + 3.5 * 4; // four more floors above the open one

// ---------------------------------------------------------------- the gold pile (shared by geometry and figures)
const GR = 3.5, GH = 1.42;
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const LUMPS = (() => {
  const r = seeded(4401), out: { x: number; z: number; a: number; s: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const a = r() * Math.PI * 2, d = r() * 2.3;
    out.push({ x: GOLD_CENTER[0] + Math.cos(a) * d, z: GOLD_CENTER[2] + Math.sin(a) * d, a: 0.1 + r() * 0.2, s: 0.45 + r() * 0.5 });
  }
  return out;
})();
/** pile height above GROUND_Y at (x, z) (the gold body; coins add ~3 cm on top) */
const goldH = (x: number, z: number) => {
  const dx = x - GOLD_CENTER[0], dz = z - GOLD_CENTER[2], r = Math.hypot(dx, dz), th = Math.atan2(dz, dx);
  const R = GR * (1 + 0.07 * Math.sin(3 * th + 0.7) + 0.05 * Math.sin(5 * th + 2.1));
  const u = r / R;
  if (u >= 1) return 0;
  const k = 1 - u * u;
  const lumps = LUMPS.reduce((s, l) => s + l.a * Math.exp(-(((x - l.x) ** 2 + (z - l.z) ** 2) / (l.s * l.s))), 0);
  return GH * Math.pow(k, 1.4) + lumps * k;
};
const COIN_T = 0.06; // bundles + loose notes on top of the body
/** world height of the gold pile surface at (x, z) (GROUND_Y + a coin away from the pile) */
export const goldTopY = (x: number, z: number) => GROUND_Y + goldH(x, z) + COIN_T;

// ---------------------------------------------------------------- sky, sun, haze
const SUN_DIR = new THREE.Vector3(1, 0.27, -0.38).normalize();
const SUN_POS: V3 = [SUN_DIR.x * 2600, SUN_DIR.y * 2600, SUN_DIR.z * 2600];
const C = (h: string) => new THREE.Color(h);
const SKY = { below: C("#eadcc0"), horizon: C("#f4d9a6"), mid: C("#b9c7d2"), zenith: C("#6e90b4"), glow: C("#ffc57a") };
const HAZE = "#efd9b0", HAZE_LOW = "#f0dfc0";
const skyColor = (dir: THREE.Vector3) => {
  const e = Math.asin(clamp(dir.y, -1, 1)), c = new THREE.Color();
  if (e < 0) c.copy(SKY.horizon).lerp(SKY.below, smooth(0, -0.1, e));
  else if (e < 0.25) c.copy(SKY.horizon).lerp(SKY.mid, smooth(0, 0.25, e));
  else c.copy(SKY.mid).lerp(SKY.zenith, smooth(0.25, 1.2, e));
  c.lerp(SKY.glow, Math.pow(Math.max(0, dir.dot(SUN_DIR)), 6) * 0.85);
  return c;
};
const skyGeo = (r: number) => {
  const g = new THREE.SphereGeometry(r, 64, 32), p = g.attributes.position, col: number[] = [], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); const c = skyColor(v); col.push(c.r, c.g, c.b); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return g;
};
/** what the gold reflects: dark warm ground, the sky, a hot sun and a bright low band (so metal reads as metal) */
const metalGeo = (r: number) => {
  const g = new THREE.SphereGeometry(r, 64, 32), p = g.attributes.position, col: number[] = [], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize();
    const e = Math.asin(clamp(v.y, -1, 1)), c = skyColor(v).lerp(new THREE.Color("#ffe2b0"), 0.55);
    if (e < 0.02) c.lerp(new THREE.Color("#7a5628"), smooth(0.02, -0.12, e));
    c.multiplyScalar(0.8).add(new THREE.Color(1.0, 0.8, 0.5).multiplyScalar(1.8 * Math.exp(-(((e - 0.08) / 0.07) ** 2)) + 6 * Math.pow(Math.max(0, v.dot(SUN_DIR)), 40)));
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return g;
};
const useEnvMap = (metal = false) => {
  const gl = useThree((s) => s.gl);
  return useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl), sc = new THREE.Scene();
    sc.add(new THREE.Mesh(metal ? metalGeo(50) : skyGeo(50), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false })));
    const tex = pm.fromScene(sc, 0.02, 0.1, 200).texture;
    pm.dispose();
    return tex;
  }, [gl, metal]);
};

// ---------------------------------------------------------------- canvas textures
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
};
/** carpet tiles (50 cm, 4x4 per texture repeat), each tile a slightly different shade with a fine grain */
const carpetTex = (base: [number, number, number], seed: number) => canvasTex(256, 256, (g) => {
  const r = seeded(seed);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const k = 0.93 + r() * 0.12;
    g.fillStyle = `rgb(${base[0] * k},${base[1] * k},${base[2] * k})`; g.fillRect(i * 64, j * 64, 64, 64);
    for (let n = 0; n < 220; n++) { const s = 0.85 + r() * 0.3; g.fillStyle = `rgba(${base[0] * s},${base[1] * s},${base[2] * s},0.5)`; g.fillRect(i * 64 + r() * 64, j * 64 + r() * 64, 1.5, 1.5); }
    g.fillStyle = "rgba(0,0,0,0.10)"; g.fillRect(i * 64, j * 64, 64, 1); g.fillRect(i * 64, j * 64, 1, 64);
  }
});
const ceilingTex = () => canvasTex(128, 128, (g) => {
  g.fillStyle = "#e9e8e4"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#b9b8b3"; g.fillRect(0, 0, 128, 3); g.fillRect(0, 0, 3, 128); g.fillRect(0, 63, 128, 2); g.fillRect(63, 0, 2, 128);
});
const pavingTex = () => canvasTex(256, 256, (g) => {
  const r = seeded(77);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const k = 0.94 + r() * 0.08; g.fillStyle = `rgb(${222 * k},${213 * k},${196 * k})`; g.fillRect(i * 64, j * 64, 64, 64); }
  g.fillStyle = "rgba(90,80,65,0.35)";
  for (let i = 0; i <= 4; i++) { g.fillRect(i * 64 - 1, 0, 2, 256); g.fillRect(0, i * 64 - 1, 256, 2); }
});
const exitTex = () => canvasTex(512, 220, (g) => {
  g.fillStyle = "#c4141b"; g.fillRect(0, 0, 512, 220);
  g.strokeStyle = "#ffffff"; g.lineWidth = 8; g.strokeRect(14, 14, 484, 192);
  g.fillStyle = "#ffffff"; g.font = "bold 150px Arial, Helvetica, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("EXIT", 220, 116);
  // chevron pointing toward the open edge (+x = screen-right from the +z side)
  g.beginPath(); g.moveTo(400, 62); g.lineTo(468, 110); g.lineTo(400, 158); g.lineTo(400, 130); g.lineTo(430, 110); g.lineTo(400, 90); g.closePath(); g.fill();
});
/** tileable value-noise clouds: white RGB, alpha = density */
const cloudTex = (seed: number, lo: number, hi: number) => canvasTex(256, 256, (g) => {
  const N = 256, r = seeded(seed);
  const octs = [4, 8, 16, 32, 64].map((G) => { const a = new Float32Array(G * G); for (let i = 0; i < G * G; i++) a[i] = r(); return { G, a }; });
  const amps = [0.5, 0.26, 0.13, 0.07, 0.04];
  const img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let n = 0;
    octs.forEach(({ G, a }, o) => {
      const fx = (x / N) * G, fy = (y / N) * G, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const v = (i: number, j: number) => a[((j % G) * G + (i % G))];
      n += amps[o] * lerp(lerp(v(x0, y0), v(x0 + 1, y0), sx), lerp(v(x0, y0 + 1), v(x0 + 1, y0 + 1), sx), sy);
    });
    const d = smooth(lo, hi, n), k = (y * N + x) * 4, sh = Math.round(190 + 65 * Math.pow(smooth(lo, hi + 0.12, n), 0.8));
    img.data[k] = sh; img.data[k + 1] = sh; img.data[k + 2] = sh; img.data[k + 3] = Math.round(255 * d);
  }
  g.putImageData(img, 0, 0);
});

// ---------------------------------------------------------------- shared geometry
const BOX = new THREE.BoxGeometry(1, 1, 1);
const Box: React.FC<{ p: V3; s: V3; c?: string; mat?: THREE.Material; r?: V3; shadow?: boolean }> = ({ p, s, c, mat, r, shadow = true }) => (
  <mesh geometry={BOX} position={p} scale={s} rotation={r} castShadow={shadow} receiveShadow material={mat}>
    {mat ? null : <meshStandardMaterial color={c} roughness={0.85} flatShading />}
  </mesh>
);

// ---------------------------------------------------------------- furniture
const Chair: React.FC<{ p: V3; rot: number }> = ({ p, rot }) => (
  <group position={p} rotation={[0, rot, 0]}>
    {[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return <Box key={i} p={[Math.cos(a) * 0.15, 0.05, Math.sin(a) * 0.15]} s={[0.3, 0.04, 0.05]} r={[0, -a, 0]} c="#3d4047" />; })}
    <Box p={[0, 0.27, 0]} s={[0.06, 0.4, 0.06]} c="#3a3d43" />
    <Box p={[0, 0.48, 0]} s={[0.48, 0.09, 0.48]} c="#5b606b" />
    <Box p={[-0.25, 0.82, 0]} s={[0.07, 0.56, 0.44]} c="#5b606b" />
    <Box p={[-0.2, 0.56, 0]} s={[0.04, 0.12, 0.08]} c="#2a2c31" />
  </group>
);
/** one desk: centre (x, z), the sitter on side `side` (-1 = sits on -x and faces +x) */
const Desk: React.FC<{ x: number; z: number; side: 1 | -1; glow?: boolean }> = ({ x, z, side, glow }) => (
  <group>
    <Box p={[x, DESK_TOP_Y - 0.018, z]} s={[0.72, 0.035, 1.4]} c="#f1f0ec" />
    <Box p={[x, (DESK_TOP_Y - 0.035) / 2, z - 0.67]} s={[0.62, DESK_TOP_Y - 0.035, 0.04]} c="#c9cbce" />
    <Box p={[x, (DESK_TOP_Y - 0.035) / 2, z + 0.67]} s={[0.62, DESK_TOP_Y - 0.035, 0.04]} c="#c9cbce" />
    {/* monitor at the far edge, screen toward the sitter */}
    <Box p={[x - side * 0.22, DESK_TOP_Y + 0.01, z]} s={[0.18, 0.02, 0.22]} c="#25272c" />
    <Box p={[x - side * 0.25, DESK_TOP_Y + 0.14, z]} s={[0.04, 0.26, 0.05]} c="#25272c" />
    <Box p={[x - side * 0.28, DESK_TOP_Y + 0.34, z]} s={[0.035, 0.36, 0.62]} c="#17191d" />
    <mesh position={[x - side * 0.26, DESK_TOP_Y + 0.34, z]} rotation={[0, side < 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
      <planeGeometry args={[0.56, 0.31]} />
      {glow ? <meshBasicMaterial color={[0.1, 0.16, 0.24]} toneMapped={false} /> : <meshStandardMaterial color="#1f262f" roughness={0.25} metalness={0.4} />}
    </mesh>
    <Box p={[x + side * 0.12, DESK_TOP_Y + 0.01, z]} s={[0.15, 0.02, 0.44]} c="#2b2d32" />
  </group>
);
const CHAIR_OFF = 1.12;
/** a pod of 2 x 2 desks around (cx, cz); rows at cz +- 0.72 */
const Pod: React.FC<{ cx: number; cz: number; seed: number; youRow?: number }> = ({ cx, cz, seed, youRow }) => {
  const r = seeded(seed);
  return (
    <group>
      {[cz - 0.72, cz + 0.72].map((z, ri) => ([-1, 1] as const).map((side) => {
        const isYou = youRow === ri && side === -1;
        const jx = isYou ? 0 : (r() - 0.5) * 0.25, jz = isYou ? 0 : (r() - 0.5) * 0.3, jr = isYou ? 0 : (r() - 0.5) * 0.6;
        return (
          <group key={`${ri}${side}`}>
            <Desk x={cx + side * 0.37} z={z} side={side} glow={isYou} />
            <Chair p={[cx + side * CHAIR_OFF + jx * side, 0, z + jz]} rot={(side < 0 ? 0 : Math.PI) + jr} />
          </group>
        );
      }))}
    </group>
  );
};
const PODS: { cx: number; cz: number; you?: number }[] = [
  { cx: -12, cz: -3.7 }, { cx: -5.2, cz: -3.7 }, { cx: 1.4, cz: -3.7 },
  { cx: -12, cz: 3.4 }, { cx: -6.6, cz: 3.4 },
  { cx: YOU_DESK[0] + CHAIR_OFF, cz: YOU_DESK[2] + 0.72, you: 0 }, // YOU's own desk (row 0, -x side) + three neighbours
];
const COLUMNS: [number, number][] = [[-8.5, -5.9], [-8.5, 6.6], [-1.6, -5.9], [-1.6, 6.6]];

const ExitSign: React.FC<{ tex: THREE.Texture }> = ({ tex }) => {
  const [x, , z] = EXIT_SIGN;
  const mats = useMemo(() => {
    const red = new THREE.MeshStandardMaterial({ color: "#a3121a", roughness: 0.5, emissive: "#5a0508" });
    const face = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.7, 1.7, 1.7), toneMapped: false });
    return [red, red, red, red, face, face];
  }, [tex]);
  return (
    <group>
      <Box p={[x, 0.015, z]} s={[0.34, 0.03, 0.34]} c="#3b3e44" />
      <Box p={[x, 0.36, z]} s={[0.05, 0.7, 0.05]} c="#4a4d53" />
      <mesh geometry={BOX} position={[x, 0.9, z]} scale={[0.86, 0.37, 0.07]} material={mats} castShadow />
      <pointLight position={[x, 0.9, z + 0.35]} color="#ff3a2a" intensity={0.35} distance={2} decay={2} />
    </group>
  );
};

// ---------------------------------------------------------------- the lip: rough stretch + falling chips
type Chip = { z: number; s: V3; brk: number; vx: number; vy: number; vz: number; w: V3; r0: V3 };
const CHIPS: Chip[] = (() => {
  const r = seeded(919), out: Chip[] = [];
  const add = (n: number, a: number, b: number) => {
    for (let i = 0; i < n; i++) {
      const s = 0.11 + r() * 0.1;
      out.push({
        z: lerp(LIP_CRUMBLE[0] + 0.1, LIP_CRUMBLE[1] - 0.1, (i + 0.2 + r() * 0.6) / n), s: [s * (0.9 + r() * 0.6), s * (0.6 + r() * 0.5), s * (0.9 + r() * 0.7)],
        brk: Math.round(a + r() * (b - a)), vx: 0.4 + r() * 0.9, vy: 0.2 + r() * 0.8, vz: (r() - 0.5) * 0.6,
        w: [(r() - 0.5) * 14, (r() - 0.5) * 10, (r() - 0.5) * 14], r0: [r() * 0.4, r() * 0.6, r() * 0.4],
      });
    }
  };
  add(6, Q.teeter[0] + 1, Q.teeter[1] - 8);
  return out;
})();
const chipAt = (c: Chip, f: number): { p: V3; r: V3 } | null => {
  const x0 = EDGE_X - c.s[0] / 2 + 0.03, y0 = -c.s[1] / 2 + 0.004;
  if (f < c.brk) return { p: [x0, y0, c.z], r: c.r0.map((v) => v * 0.15) as V3 };
  const t = (f - c.brk) / 30, y = y0 + c.vy * t - 4.9 * t * t;
  if (y < FOG_BOTTOM) return null;
  return { p: [x0 + c.vx * t, y, c.z + c.vz * t], r: [c.r0[0] + c.w[0] * t, c.r0[1] + c.w[1] * t, c.r0[2] + c.w[2] * t] };
};
/** the rough lip blocks in the crumbling stretch: recessed, uneven, with dark cracks */
const ROUGH = (() => {
  const r = seeded(311), out: { p: V3; s: V3; r: V3; c: string }[] = [];
  const n = 13, w = (LIP_CRUMBLE[1] - LIP_CRUMBLE[0]) / n;
  for (let i = 0; i < n; i++) {
    const z = LIP_CRUMBLE[0] + (i + 0.5) * w, rec = 0.04 + r() * 0.16, drop = 0.01 + r() * 0.07;
    out.push({ p: [EDGE_X - 0.3 + (0.3 - rec) / 2, -SLAB_T / 2 - drop / 2, z], s: [0.3 - rec, SLAB_T - drop, w * (0.95 + r() * 0.1)], r: [(r() - 0.5) * 0.06, 0, (r() - 0.5) * 0.08], c: r() < 0.5 ? "#bdb8ae" : "#aaa59b" });
  }
  return out;
})();

/** grit lying on the rough stretch */
const RUBBLE = (() => {
  const r = seeded(4242), out: { p: V3; s: V3; r: V3 }[] = [];
  for (let i = 0; i < 14; i++) { const s = 0.025 + r() * 0.04; out.push({ p: [EDGE_X - 0.28 + r() * 0.2, s * 0.3 - 0.01, lerp(LIP_CRUMBLE[0], LIP_CRUMBLE[1], r())], s: [s, s * 0.7, s * 1.2], r: [r(), r() * 3, r()] }); }
  return out;
})();

// ---------------------------------------------------------------- facade
const Facade: React.FC<{ y0: number; y1: number; glass: THREE.Material; band: THREE.Material; frame: THREE.Material }> = ({ y0, y1, glass, band, frame }) => {
  const h = y1 - y0, zs: number[] = [], bands: number[] = [];
  for (let z = OFFICE_Z0; z <= OFFICE_Z1 + 0.01; z += 1.6) zs.push(z);
  for (let y = y0 + 3.5; y < y1 - 0.5; y += 3.5) bands.push(y);
  const xs: number[] = [];
  for (let x = OFFICE_X0; x <= EDGE_X + 0.01; x += 1.6) xs.push(x);
  return (
    <group>
      {/* the glass box of the tower (front face recessed 15 cm behind the mullions) */}
      <mesh geometry={BOX} position={[(OFFICE_X0 + EDGE_X - 0.15) / 2, (y0 + y1) / 2, (OFFICE_Z0 + OFFICE_Z1) / 2]} scale={[EDGE_X - 0.15 - OFFICE_X0, h, OFFICE_Z1 - OFFICE_Z0 - 0.3]} material={glass} receiveShadow />
      {zs.map((z) => <mesh key={z} geometry={BOX} position={[EDGE_X - 0.08, (y0 + y1) / 2, z]} scale={[0.16, h, 0.1]} material={frame} castShadow />)}
      {xs.map((x) => [OFFICE_Z0 + 0.08, OFFICE_Z1 - 0.08].map((z) => <mesh key={`${x}${z}`} geometry={BOX} position={[x, (y0 + y1) / 2, z]} scale={[0.1, h, 0.16]} material={frame} />))}
      {bands.map((y) => (
        <group key={y}>
          <mesh geometry={BOX} position={[EDGE_X - 0.1, y, (OFFICE_Z0 + OFFICE_Z1) / 2]} scale={[0.2, 0.7, OFFICE_Z1 - OFFICE_Z0]} material={band} castShadow receiveShadow />
          <mesh geometry={BOX} position={[(OFFICE_X0 + EDGE_X) / 2, y, OFFICE_Z0 + 0.05]} scale={[EDGE_X - OFFICE_X0, 0.7, 0.2]} material={band} />
          <mesh geometry={BOX} position={[(OFFICE_X0 + EDGE_X) / 2, y, OFFICE_Z1 - 0.05]} scale={[EDGE_X - OFFICE_X0, 0.7, 0.2]} material={band} />
        </group>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- fog sea
const FOG_LAYERS = (() => {
  const r = seeded(5150), n = 15, out: { y: number; tex: number; rep: number; off: [number, number]; rot: number; op: number; col: string; drift: number; clear: number }[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    out.push({
      y: lerp(FOG_TOP, FOG_BOTTOM, t), tex: i % 3, rep: (i === 0 ? 9 : 16) + r() * 12, off: [r(), r()], rot: r() * Math.PI * 2,
      op: i === 0 ? 0.92 : i === n - 1 ? 1 : 0.72, col: `#${new THREE.Color("#fff6ea").lerp(new THREE.Color("#c9c3c6"), Math.pow(t, 0.7)).getHexString()}`, drift: (r() - 0.5) * 0.0006,
      clear: i < 6 ? 0 : i < 11 ? 1 : 2,
    });
  }
  return out;
})();
const FOG_W = 760, FOG_D = 620, FOG_CX = 40;
/** fog opacity multiplier: full until the tilt-up, then thins to 20 % so the tower shows through */
const fogK = (f: number) => lerp(1, 0.06, prog(f, Q.burst + 8, Q.laugh[0] + 20)); // the fog lifts once we are under it: sky + tower // per layer: the whole stack ends ~20-25 % opaque

/** alpha maps (green channel, one per plane, no repeat): the fog thins out right along the tower so looking down from the
 *  lip the facade is seen dropping several floors into the mist; deeper layers keep more of it; the last layer is solid */
const clearTex = (minA: number) => canvasTex(256, 256, (g) => {
  const img = g.createImageData(256, 256);
  for (let py = 0; py < 256; py++) for (let px = 0; px < 256; px++) {
    const x = FOG_CX - FOG_W / 2 + ((px + 0.5) / 256) * FOG_W, z = ((py + 0.5) / 256 - 0.5) * FOG_D;
    const d = Math.hypot(Math.max(0, x - EDGE_X, OFFICE_X0 - x), Math.max(0, z - OFFICE_Z1, OFFICE_Z0 - z));
    const a = Math.round(255 * lerp(minA, 1, smooth(1.5, 22, d))), k = (py * 256 + px) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = a; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}, false);

// ---------------------------------------------------------------- distant towers poking out of the fog
const TOWERS = (() => {
  const r = seeded(808), out: { p: V3; s: V3; c: string }[] = [];
  const spots: [number, number, number][] = [[-12, 190, 10], [6, 260, 34], [20, 150, 5], [34, 330, 52], [47, 210, 18], [63, 380, 40], [78, 240, 12], [96, 300, 28], [118, 220, 7], [140, 360, 45], [-28, 320, 24], [160, 260, 15], [27, 450, 30], [70, 520, 60]];
  spots.forEach(([deg, d, top]) => {
    const a = (deg * Math.PI) / 180, w = 8 + r() * 9, dd = 8 + r() * 9;
    // angle measured from -z toward +x, seen from the open edge
    out.push({ p: [EDGE_X + Math.sin(a) * d, (top + GROUND_Y) / 2, -Math.cos(a) * d], s: [w, top - GROUND_Y, dd], c: r() < 0.5 ? "#8696a6" : "#9aa6b2" });
  });
  return out;
})();

// ---------------------------------------------------------------- the money pile
// banknote ~1.3x real size so it reads on a phone: 20 x 8.5 cm; a strapped bundle is 4.5 cm thick
const NW = 0.2, ND = 0.085, BT = 0.045;
const BUNDLE_GEO = new THREE.BoxGeometry(NW, BT, ND);
const NOTE_GEO = new THREE.BoxGeometry(NW, 0.003, ND);
/** one note face: pale green paper, dark green frame, an oval medallion, corner numbers (generic, no real design) */
const drawNote = (g: CanvasRenderingContext2D, W: number, Hh: number) => {
  g.fillStyle = "#cfdcb9"; g.fillRect(0, 0, W, Hh);
  g.fillStyle = "#a9c39a"; g.fillRect(0, 0, W, 8); g.fillRect(0, Hh - 8, W, 8);
  g.strokeStyle = "#3f6e45"; g.lineWidth = 6; g.strokeRect(9, 9, W - 18, Hh - 18);
  g.lineWidth = 2; g.strokeRect(17, 17, W - 34, Hh - 34);
  g.fillStyle = "#9dbb8c"; g.beginPath(); g.ellipse(W / 2, Hh / 2, Hh * 0.27, Hh * 0.33, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#3f6e45"; g.lineWidth = 4; g.stroke();
  g.fillStyle = "#3f6e45"; g.font = "bold 22px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("100", 42, 32); g.fillText("100", W - 42, Hh - 30);
  g.globalAlpha = 0.35; for (let x = 24; x < W - 24; x += 7) { g.fillRect(x, Hh - 26, 2, 6); g.fillRect(x, 22, 2, 5); } g.globalAlpha = 1;
};
const noteTex = () => canvasTex(256, 110, (g) => drawNote(g, 256, 110));
/** the top of a bundle: the note with the paper strap round its middle */
const bundleTex = () => canvasTex(256, 110, (g) => {
  drawNote(g, 256, 110);
  g.fillStyle = "#f2ead2"; g.fillRect(111, 0, 34, 110);
  g.fillStyle = "#b39a63"; g.fillRect(111, 0, 2, 110); g.fillRect(143, 0, 2, 110); g.fillRect(118, 50, 20, 10);
});
/** the long side of a bundle: stacked paper edges (+ the strap) */
const sideTex = (strap: boolean) => canvasTex(256, 64, (g) => {
  const r = seeded(strap ? 31 : 32);
  for (let y = 0; y < 64; y += 2) { const k = 0.9 + r() * 0.12; g.fillStyle = `rgb(${200 * k},${214 * k},${182 * k})`; g.fillRect(0, y, 256, 2); }
  if (strap) { g.fillStyle = "#f2ead2"; g.fillRect(111, 0, 34, 64); g.fillStyle = "#b39a63"; g.fillRect(111, 0, 2, 64); g.fillRect(143, 0, 2, 64); }
});
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _n = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0);
const goldNormal = (x: number, z: number) => {
  const d = 0.08, hx = goldH(x + d, z) - goldH(x - d, z), hz = goldH(x, z + d) - goldH(x, z - d);
  return _n.set(-hx, 2 * d, -hz).normalize();
};
const placeOnPile = (x: number, z: number, y: number, tilt: number, spin: number, ax: number) => {
  _q.setFromUnitVectors(_Y, goldNormal(x, z));
  _q2.setFromEuler(_e.set(Math.cos(ax) * tilt, spin, Math.sin(ax) * tilt));
  _q.multiply(_q2);
  return _m.compose(_p.set(x, y, z), _q, _s).clone();
};
const buildPileGeo = () => {
  const rings = 34, segs = 72, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j < segs; j++) {
    const th = (j / segs) * Math.PI * 2, R = GR * (1 + 0.07 * Math.sin(3 * th + 0.7) + 0.05 * Math.sin(5 * th + 2.1)), rr = (i / rings) * R * 1.02;
    const x = GOLD_CENTER[0] + Math.cos(th) * rr, z = GOLD_CENTER[2] + Math.sin(th) * rr;
    pos.push(x, GROUND_Y + goldH(x, z) - 0.03, z);
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const a = i * segs + j, b = i * segs + ((j + 1) % segs), c = a + segs, d = b + segs;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
const pileSample = (r: () => number, uMax: number) => {
  const th = r() * Math.PI * 2, R = GR * (1 + 0.07 * Math.sin(3 * th + 0.7) + 0.05 * Math.sin(5 * th + 2.1)), u = Math.sqrt(r()) * uMax;
  return [GOLD_CENTER[0] + Math.cos(th) * u * R, GOLD_CENTER[2] + Math.sin(th) * u * R] as [number, number];
};
const shade = (r: () => number) => new THREE.Color().setScalar(0.86 + r() * 0.16);
/** bundles all over the pile (two loose layers), spilled ones on the paving, and two neat stacks at the foot */
const buildBundles = (mats: THREE.Material[]) => {
  const r = seeded(2024), ms: THREE.Matrix4[] = [], cols: THREE.Color[] = [];
  for (let i = 0; i < 5200; i++) {
    const [x, z] = pileSample(r, 1.0), layer = r() < 0.55 ? 0 : 1;
    ms.push(placeOnPile(x, z, GROUND_Y + goldH(x, z) - 0.012 + layer * BT * 0.8, r() * 0.45, r() * 6.28, r() * 6.28)); cols.push(shade(r));
  }
  for (let i = 0; i < 420; i++) { // spill on the paving, thinning out
    const th = r() * Math.PI * 2, d = GR * (0.97 + Math.pow(r(), 1.8) * 1.2), x = GOLD_CENTER[0] + Math.cos(th) * d, z = GOLD_CENTER[2] + Math.sin(th) * d;
    _q.setFromEuler(_e.set((r() - 0.5) * 0.12, r() * 6.28, (r() - 0.5) * 0.12)); ms.push(_m.compose(_p.set(x, GROUND_Y + BT / 2, z), _q, _s).clone()); cols.push(shade(r));
  }
  [[GOLD_CENTER[0] - 2.9, GOLD_CENTER[2] + 3.2, 0.4], [GOLD_CENTER[0] + 3.7, GOLD_CENTER[2] - 2.3, 1.2]].forEach(([x, z, a]) => {
    for (let k = 0; k < 9; k++) for (let row = 0; row < 3; row++) for (let col = 0; col < 2; col++) {
      if (k > 6 && row === 2) continue;
      _q.setFromEuler(_e.set(0, a + (r() - 0.5) * 0.04, 0));
      const ox = (col - 0.5) * (NW + 0.004), oz = (row - 1) * (ND + 0.004);
      ms.push(_m.compose(_p.set(x + Math.cos(a) * ox + Math.sin(a) * oz, GROUND_Y + BT / 2 + k * BT, z - Math.sin(a) * ox + Math.cos(a) * oz), _q, _s).clone()); cols.push(shade(r));
    }
  });
  const m = new THREE.InstancedMesh(BUNDLE_GEO, mats, ms.length);
  ms.forEach((x, i) => { m.setMatrixAt(i, x); m.setColorAt(i, cols[i]); });
  m.castShadow = true; m.receiveShadow = true;
  return m;
};
/** loose notes lying on top of the bundles */
const buildNotes = (mat: THREE.Material) => {
  const r = seeded(77), ms: THREE.Matrix4[] = [], cols: THREE.Color[] = [];
  for (let i = 0; i < 1400; i++) { const [x, z] = pileSample(r, 1.04); ms.push(placeOnPile(x, z, GROUND_Y + goldH(x, z) + BT * 1.4 + r() * 0.01, 0.1 + r() * 0.4, r() * 6.28, r() * 6.28)); cols.push(shade(r)); }
  const m = new THREE.InstancedMesh(NOTE_GEO, mat, ms.length);
  ms.forEach((x, i) => { m.setMatrixAt(i, x); m.setColorAt(i, cols[i]); });
  m.receiveShadow = true;
  return m;
};
/** notes thrown up out of the jumpers' hands at each takeoff: up with the throw, then they flutter down (drag) */
type Flyer = { L: number; x0: number; y0: number; z0: number; vx: number; vy: number; vz: number; ph: number; w: V3; land: number };
const FALL_V = 0.9; // m/s, a flat note sinking
const flyerXYZ = (c: Flyer, t: number): V3 => {
  const tu = c.vy / 9.8;
  if (t < tu) return [c.x0 + c.vx * t, c.y0 + c.vy * t - 4.9 * t * t, c.z0 + c.vz * t];
  const td = t - tu, drift = 1 - Math.exp(-td * 1.2);
  return [
    c.x0 + c.vx * tu + c.vx * drift * 0.8 + 0.22 * Math.sin(2.4 * td + c.ph),
    c.y0 + c.vy * tu - 4.9 * tu * tu - FALL_V * td,
    c.z0 + c.vz * tu + c.vz * drift * 0.8 + 0.18 * Math.cos(2.1 * td + c.ph),
  ];
};
const FLYERS: Flyer[] = (() => {
  const r = seeded(6060), out: Flyer[] = [];
  GOLD_SPOTS.forEach((g, i) => goldTakeoffs(i, Q.end).forEach((L) => {
    const x = GOLD_CENTER[0] + g.dx, z = GOLD_CENTER[2] + g.dz, top = goldTopY(x, z) + 2.05;
    for (let k = 0; k < 4; k++) {
      const a = r() * Math.PI * 2, hs = 0.3 + r() * 0.7;
      const fl: Flyer = { L: L + 4 + Math.floor(r() * 4), x0: x + (r() - 0.5) * 0.5, y0: top + 0.25, z0: z + (r() - 0.5) * 0.3, vx: Math.cos(a) * hs, vy: 2.2 + r() * 2.2, vz: Math.sin(a) * hs, ph: r() * 6.28, w: [(r() - 0.5) * 14, (r() - 0.5) * 6, (r() - 0.5) * 14], land: 9 };
      for (let t = 0.1; t < 9; t += 1 / 60) { const [px, py, pz] = flyerXYZ(fl, t); if (py <= goldTopY(px, pz)) { fl.land = t; break; } }
      out.push(fl);
    }
  }));
  return out;
})();
const flyerAt = (c: Flyer, f: number) => {
  if (f < c.L) return null;
  const t = Math.min((f - c.L) / 30, c.land), [x, y, z] = flyerXYZ(c, t);
  if (t >= c.land) return placeOnPile(x, z, goldTopY(x, z), 0.3, c.w[1], c.w[0]);
  _q.setFromEuler(_e.set(Math.sin(t * c.w[0] * 0.3) * 1.2, c.w[1] * t, Math.sin(t * c.w[2] * 0.3 + 1) * 1.2));
  return _m.compose(_p.set(x, y, z), _q, _s).clone();
};

// ---------------------------------------------------------------- the set
export const OfficeSet: React.FC<{ f: number; cam: Cam3 }> = ({ f }) => {
  const env = useEnvMap(), metalEnv = useEnvMap(true);
  const tex = useMemo(() => {
    const carpet = carpetTex([122, 136, 156], 11); carpet.repeat.set((EDGE_X - 0.3 - OFFICE_X0) / 2, (OFFICE_Z1 - OFFICE_Z0) / 2);
    const lane = carpetTex([84, 96, 118], 12); lane.repeat.set((EDGE_X - 0.3 - OFFICE_X0) / 2, 1);
    const ceil = ceilingTex(); ceil.repeat.set((EDGE_X - OFFICE_X0) / 1.2, (OFFICE_Z1 - OFFICE_Z0) / 1.2);
    const paving = pavingTex(); paving.repeat.set(60, 60);
    const clouds = [cloudTex(1, 0.42, 0.68), cloudTex(2, 0.4, 0.66), cloudTex(3, 0.45, 0.7)];
    const clear = [clearTex(0.1), clearTex(0.45), clearTex(1)];
    clear.forEach((t) => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; });
    return { carpet, lane, ceil, paving, clouds, clear, exit: exitTex(), note: noteTex(), bundle: bundleTex(), side: sideTex(true), end: sideTex(false) };
  }, []);
  const mats = useMemo(() => {
    const paper = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, roughness: 0.82, metalness: 0, envMap: env, envMapIntensity: 0.25 });
    const top = paper(tex.bundle), side = paper(tex.side), end = paper(tex.end);
    return {
      bundle: [end, end, top, top, side, side], // BoxGeometry groups: +x, -x, +y, -y, +z, -z
      note: new THREE.MeshStandardMaterial({ map: tex.note, roughness: 0.8, side: THREE.DoubleSide, envMap: env, envMapIntensity: 0.25 }),
      cashBody: new THREE.MeshStandardMaterial({ color: "#6f8f62", roughness: 0.95 }),
      glass: new THREE.MeshStandardMaterial({ color: "#2c4459", metalness: 0.55, roughness: 0.14, envMap: env, envMapIntensity: 0.75 }),
      band: new THREE.MeshStandardMaterial({ color: "#cfcac0", roughness: 0.8, flatShading: true }),
      frame: new THREE.MeshStandardMaterial({ color: "#8f969e", roughness: 0.4, metalness: 0.6, envMap: env }),
      concrete: new THREE.MeshStandardMaterial({ color: "#c9c4b9", roughness: 0.95, flatShading: true }),
      light: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 2.25, 2.1), toneMapped: false }),
      fog: FOG_LAYERS.map((l) => {
        const t = tex.clouds[l.tex].clone(); t.needsUpdate = true; t.repeat.set(l.rep, l.rep * (FOG_D / FOG_W)); t.center.set(0.5, 0.5); t.rotation = l.rot;
        return new THREE.MeshBasicMaterial({ map: t, alphaMap: tex.clear[l.clear], color: l.col, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: l.op });
      }),
    };
  }, [env, metalEnv, tex]);
  const geo = useMemo(() => ({ sky: skyGeo(3000), pile: buildPileGeo() }), []);
  const inst = useMemo(() => ({ bundles: buildBundles(mats.bundle), notes: buildNotes(mats.note), fly: (() => { const m = new THREE.InstancedMesh(NOTE_GEO, mats.note, FLYERS.length); m.frustumCulled = false; m.castShadow = true; return m; })() }), [mats]);
  const sunTarget = useMemo(() => new THREE.Object3D(), []);

  const below = f >= Q.dive[0];
  // per-frame: fog drift + thinning, flying notes
  const k = fogK(f);
  FOG_LAYERS.forEach((l, i) => { const m = mats.fog[i]; m.opacity = l.op * k; m.alphaMap = f < Q.dive[0] ? tex.clear[l.clear] : tex.clear[2]; /* thick again for the dive */ m.map!.offset.set(l.off[0] + l.drift * f, l.off[1] + l.drift * 0.6 * f); });
  FLYERS.forEach((c, i) => { const m = flyerAt(c, f); inst.fly.setMatrixAt(i, m ?? _m.makeScale(0, 0, 0)); });
  inst.fly.instanceMatrix.needsUpdate = true;
  // the sun's shadow box follows what is on screen: the office, then the pile
  const tgt: V3 = below ? [GOLD_CENTER[0] - 2, GROUND_Y, GOLD_CENTER[2]] : [-4, 0, 1];
  sunTarget.position.set(...tgt); sunTarget.updateMatrixWorld();
  const sunL: V3 = [tgt[0] + SUN_DIR.x * 60, tgt[1] + SUN_DIR.y * 60, tgt[2] + SUN_DIR.z * 60];
  const ext = below ? 14 : 18;

  const officeW = EDGE_X - OFFICE_X0, officeD = OFFICE_Z1 - OFFICE_Z0, ocx = (OFFICE_X0 + EDGE_X) / 2, ocz = (OFFICE_Z0 + OFFICE_Z1) / 2;
  return (
    <>
      <mesh geometry={geo.sky}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>
      <mesh position={SUN_POS}><sphereGeometry args={[46, 32, 16]} /><meshBasicMaterial color={[3.2, 2.1, 1.1]} toneMapped={false} fog={false} /></mesh>
      <hemisphereLight args={["#d6dfeb", "#c9bba4", below ? 1.15 : 0.95]} />
      <ambientLight intensity={0.25} color="#fff4e6" />
      <primitive object={sunTarget} />
      <directionalLight position={sunL} target={sunTarget} intensity={below ? 3.0 : 2.6} color="#ffd6a0" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}
        shadow-camera-left={-ext} shadow-camera-right={ext} shadow-camera-top={ext} shadow-camera-bottom={-ext} shadow-camera-near={1} shadow-camera-far={140} />

      {/* ---- the office floor */}
      <mesh geometry={BOX} position={[ocx, -SLAB_T / 2, ocz]} scale={[officeW, SLAB_T, officeD]} material={mats.concrete} receiveShadow castShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(OFFICE_X0 + EDGE_X - 0.3) / 2, 0.002, ocz]} receiveShadow>
        <planeGeometry args={[EDGE_X - 0.3 - OFFICE_X0, officeD]} /><meshStandardMaterial map={tex.carpet} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(OFFICE_X0 + EDGE_X - 0.3) / 2, 0.004, 0]} receiveShadow>
        <planeGeometry args={[EDGE_X - 0.3 - OFFICE_X0, 2]} /><meshStandardMaterial map={tex.lane} roughness={1} />
      </mesh>
      {/* the pale concrete lip: top strip + slab face, straight except the crumbling stretch */}
      {[[OFFICE_Z0, LIP_CRUMBLE[0]], [LIP_CRUMBLE[1], OFFICE_Z1]].map(([a, b]) => (
        <mesh key={a} geometry={BOX} position={[EDGE_X - 0.15, -SLAB_T / 2 + 0.006, (a + b) / 2]} scale={[0.3, SLAB_T + 0.012, b - a]} castShadow receiveShadow>
          <meshStandardMaterial color="#d6d1c6" roughness={0.95} flatShading />
        </mesh>
      ))}
      {ROUGH.map((b, i) => <Box key={i} p={b.p} s={b.s} r={b.r} c={b.c} />)}
      {RUBBLE.map((b, i) => <Box key={i} p={b.p} s={b.s} r={b.r} c="#b3ada2" shadow={false} />)}
      {CHIPS.map((c, i) => { const s = chipAt(c, f); return s ? <Box key={i} p={s.p} s={c.s} r={s.r} c="#c3beb3" /> : null; })}

      {/* ceiling, strip lights, columns, walls */}
      <mesh geometry={BOX} position={[ocx, CEIL_Y + SLAB_T / 2, ocz]} scale={[officeW, SLAB_T, officeD]} material={mats.concrete} castShadow />
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[ocx, CEIL_Y - 0.002, ocz]}><planeGeometry args={[officeW, officeD]} /><meshStandardMaterial map={tex.ceil} roughness={1} /></mesh>
      {[-4.9, -2.1, 0, 2.3, 5.1, 7.6].map((z) => Array.from({ length: 9 }, (_, i) => -14.6 + i * 2.4).map((x) => (
        <mesh key={`${x}${z}`} geometry={BOX} position={[x, CEIL_Y - 0.02, z]} scale={[1.5, 0.03, z === 0 ? 0.16 : 0.13]} material={mats.light} />
      )))}
      {COLUMNS.map(([x, z]) => <Box key={`${x}${z}`} p={[x, CEIL_Y / 2, z]} s={[0.6, CEIL_Y, 0.6]} c="#e7e5df" />)}
      <Box p={[ocx, CEIL_Y / 2, OFFICE_Z0 - 0.12]} s={[officeW, CEIL_Y, 0.24]} c="#e4e0d6" />
      <Box p={[ocx, 0.06, OFFICE_Z0 + 0.01]} s={[officeW, 0.12, 0.02]} c="#55585e" shadow={false} />
      <Box p={[OFFICE_X0 - 0.12, CEIL_Y / 2, ocz]} s={[0.24, CEIL_Y, officeD]} c="#dcd8ce" />
      {/* wall clock at five to five, and a whiteboard */}
      <group position={[-4.9, 2.35, OFFICE_Z0 + 0.03]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.3, 0.3, 0.05, 32]} /><meshStandardMaterial color="#202227" /></mesh>
        <mesh position={[0, 0, 0.03]}><circleGeometry args={[0.26, 32]} /><meshStandardMaterial color="#f5f3ee" /></mesh>
        <mesh position={[0, 0, 0.04]} rotation={[0, 0, -(4.92 / 12) * Math.PI * 2]}><planeGeometry args={[0.025, 0.15]} /><meshBasicMaterial color="#111" /></mesh>
        <mesh position={[0, 0, 0.045]} rotation={[0, 0, -(55 / 60) * Math.PI * 2]}><planeGeometry args={[0.016, 0.22]} /><meshBasicMaterial color="#111" /></mesh>
      </group>
      <Box p={[-12, 1.5, OFFICE_Z0 + 0.03]} s={[2.4, 1.1, 0.04]} c="#f7f7f5" shadow={false} />
      {/* pods of desks; YOU's is the one at YOU_DESK */}
      {PODS.map((p, i) => <Pod key={i} cx={p.cx} cz={p.cz} seed={100 + i} youRow={p.you} />)}
      {/* two potted plants by the back wall */}
      {[[-10.6, -6.4], [-15.2, 1.4]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.22, 0]} castShadow><cylinderGeometry args={[0.22, 0.18, 0.44, 8]} /><meshStandardMaterial color="#e9e6df" flatShading /></mesh>
          <mesh position={[0, 0.85, 0]} scale={[0.45, 0.6, 0.45]} castShadow><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#4f7a4a" roughness={0.9} flatShading /></mesh>
        </group>
      ))}
      <ExitSign tex={tex.exit} />

      {/* ---- the tower: glass curtain wall below and above the open floor, slab bands */}
      <Facade y0={GROUND_Y} y1={-SLAB_T} glass={mats.glass} band={mats.band} frame={mats.frame} />
      <Facade y0={CEIL_Y + SLAB_T} y1={TOWER_TOP} glass={mats.glass} band={mats.band} frame={mats.frame} />
      <mesh geometry={BOX} position={[ocx, TOWER_TOP + 0.5, ocz]} scale={[officeW, 1, officeD]} material={mats.band} castShadow />

      {/* ---- the fog sea */}
      {FOG_LAYERS.map((l, i) => (
        <mesh key={i} position={[FOG_CX, l.y, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.fog[i]} renderOrder={10 + i}>
          <planeGeometry args={[FOG_W, FOG_D]} />
        </mesh>
      ))}
      {TOWERS.map((t, i) => (
        <group key={i}>
          <mesh geometry={BOX} position={t.p} scale={t.s}><meshStandardMaterial color={t.c} roughness={0.5} metalness={0.3} envMap={env} flatShading /></mesh>
          <mesh geometry={BOX} position={[t.p[0], t.p[1] + t.s[1] / 2 + 0.6, t.p[2]]} scale={[t.s[0] * 0.8, 1.2, t.s[2] * 0.8]}><meshStandardMaterial color="#b4bcc4" roughness={0.8} flatShading /></mesh>
        </group>
      ))}

      {/* ---- below the fog: plaza + gold (not even drawn before the dive) */}
      <group visible={below}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[GOLD_CENTER[0], GROUND_Y, GOLD_CENTER[2]]} receiveShadow>
          <planeGeometry args={[120, 120]} /><meshStandardMaterial map={tex.paving} roughness={0.9} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y - 0.05, 0]}><circleGeometry args={[2500, 48]} /><meshStandardMaterial color="#d6cdbb" roughness={1} /></mesh>
        <mesh geometry={geo.pile} material={mats.cashBody} receiveShadow castShadow />
        <primitive object={inst.bundles} />
        <primitive object={inst.notes} />
        <primitive object={inst.fly} />
      </group>
    </>
  );
};

// ---------------------------------------------------------------- environment
/** inside the office before the dive; below the fog after it (a short flash of sunlight as the camera bursts through) */
export const officeEnv = (f: number): Env => {
  if (f < Q.dive[0]) return { bg: HAZE, fog: { color: HAZE, near: 40, far: 700 }, bloom: 0.8, exposure: 1.0 };
  const flash = f >= Q.burst ? Math.exp(-(f - Q.burst) / 7) : 0;
  return { bg: HAZE_LOW, fog: { color: HAZE_LOW, near: 70, far: 1000 }, bloom: 0.8, exposure: 1.05 + 0.5 * flash };
};
