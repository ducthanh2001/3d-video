// SOME PEOPLE ARE SANDBAGS.  Hero props (props agent): the balloon, the 3 sandbags, the 3 tether ropes, the knife.
// Every component is a pure function of `t` (pass the WORLD clock, i.e. sceneT(t) from cam.ts; fractional t is fine).
// World metres, Y up, from tl.ts. The balloon uses the SAME transform as basketToWorld (rotation x then z about the floor centre).
//   <Balloon t />                       basket + frame + double burner + envelope (inner glow from burner(t)) + flame
//   <BurnerLight t />                   orange point light at the flame (optional helper)
//   <Bags t held={heldBag} />           3 "20 KG" sacks: hang on the +z rim -> held -> ballistic throw -> squash/slump + dust puff
//   <Ropes t grips={ropeGrip} knife />  3 tethers: taut/slack/jerk, cut at CUT[id] (frayed short end swings, long end verlet-falls
//                                       into a coil), self rope fibres pop 489-540 (fibreCut)
//   <Knife t knife={knife} />           small folding knife at knife(t) (fallback: on the rope near the corner being cut)
// Pure helpers: flameWorldPos, basketCornerWorld, bagWorld, bagLandFx, fibreCut, ropeSag, PROP_SFX.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { BASKET, BURNER_H, ENVELOPE, BURNS, BAGS, CUT, HOLDERS, HolderId, alt, basketRot, basketToWorld, burner } from "./tl";
import { BAG_REST_LOCAL, bagRelease, heldBag, knife as youKnife } from "./you";
import { ropeGrip } from "./cast";

export type V3 = [number, number, number];
export type HeldFn = (t: number) => { i: number; pos: V3 } | null;
export type GripFn = (id: HolderId, t: number) => V3;
/** knife(t) from you.ts: either a world point or { pos, dir? (blade direction) }; null = hidden */
export type KnifeFn = (t: number) => V3 | { pos: V3; dir?: V3; visible?: boolean } | null;
export type ReleaseFn = (i: number) => { pos: V3; vel: V3 }; // world pos + velocity in metres PER FRAME
const IDS: HolderId[] = ["gamer", "jealous", "self"];

// ------------------------------------------------------------------------------------------------ small math
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (u: number) => { const c = clamp(u); return c * c * (3 - 2 * c); };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const l3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const UP = new THREE.Vector3(0, 1, 0);
const balloonEuler = (t: number) => { const r = basketRot(t); return new THREE.Euler(r.x, 0, r.z, "ZYX"); };

/** dispose per-frame geometry when it is replaced */
const useGeo = <G extends THREE.BufferGeometry>(make: () => G, deps: unknown[]): G => {
  const g = useMemo(make, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => g.dispose(), [g]);
  return g;
};

/** a straight cylinder between two points */
const Seg: React.FC<{ a: V3; b: V3; r: number; mat: THREE.Material; seg?: number }> = ({ a, b, r, mat, seg = 8 }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b); const d = vb.clone().sub(va); const l = Math.max(d.length(), 1e-4);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
  return <mesh position={va.add(vb).multiplyScalar(0.5)} quaternion={q} material={mat} scale={[1, l, 1]} castShadow><cylinderGeometry args={[r, r, 1, seg, 1]} /></mesh>;
};

// ------------------------------------------------------------------------------------------------ canvas textures (cached)
const texCache: Record<string, THREE.Texture> = {};
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) => {
  if (texCache[key]) return texCache[key];
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8;
  if (srgb) tx.colorSpace = THREE.SRGBColorSpace;
  return (texCache[key] = tx);
};
let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** wicker weave: horizontal weavers over/under vertical stakes, warm tan */
const wickerTex = () => canvasTex("wicker", 256, 256, (g) => {
  seed = 7; g.fillStyle = "#5a4226"; g.fillRect(0, 0, 256, 256);
  const rowH = 16, colW = 32;
  for (let r = 0; r < 256 / rowH; r++) for (let c = 0; c < 256 / colW + 1; c++) {
    const over = (r + c) % 2 === 0; const x = c * colW - (over ? 0 : colW / 2) + (r % 2) * 0, y = r * rowH;
    const L = over ? 205 + rnd() * 40 : 150 + rnd() * 30;
    const gr = g.createLinearGradient(0, y, 0, y + rowH);
    gr.addColorStop(0, `rgb(${L * 0.7},${L * 0.52},${L * 0.3})`); gr.addColorStop(0.45, `rgb(${L},${L * 0.78},${L * 0.48})`); gr.addColorStop(1, `rgb(${L * 0.55},${L * 0.4},${L * 0.22})`);
    g.fillStyle = gr; g.beginPath(); g.ellipse(x + colW / 2, y + rowH / 2, colW / 2 + 1, rowH / 2 - 1, 0, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = "rgba(20,12,5,0.55)"; g.lineWidth = 3; // stakes
  for (let c = 0; c <= 256 / colW; c++) { g.beginPath(); g.moveTo(c * colW + colW / 4, 0); g.lineTo(c * colW + colW / 4, 256); g.stroke(); }
});

/** envelope gores: alternating muted cream / charcoal, dark load tapes on the seams, faint horizontal seams, dark crown */
const GORES = 24;
const goreTex = () => canvasTex("gores", 1024, 512, (g) => {
  const w = 1024 / GORES;
  for (let i = 0; i < GORES; i++) {
    const cream = i % 2 === 0; const gr = g.createLinearGradient(i * w, 0, (i + 1) * w, 0);
    if (cream) { gr.addColorStop(0, "#bdb5a5"); gr.addColorStop(0.5, "#ddd6c6"); gr.addColorStop(1, "#bdb5a5"); }
    else { gr.addColorStop(0, "#232428"); gr.addColorStop(0.5, "#34353a"); gr.addColorStop(1, "#232428"); }
    g.fillStyle = gr; g.fillRect(i * w, 0, w + 1, 512);
  }
  g.fillStyle = "rgba(15,15,17,0.35)"; for (let k = 1; k < 14; k++) g.fillRect(0, (k * 512) / 14, 1024, 2); // horizontal panel seams
  g.fillStyle = "#151517"; for (let i = 0; i < GORES; i++) g.fillRect(i * w - 2, 0, 4, 512);                 // vertical load tapes
  g.fillStyle = "#1a1a1d"; g.fillRect(0, 0, 1024, 18);                                                          // crown ring (canvas top = crown)
});
/** inner glow map: bright low on the envelope, gone by ~70% height; charcoal gores let less light through */
const glowTex = () => canvasTex("glow", 256, 256, (g) => {
  const w = 256 / GORES;
  for (let y = 0; y < 256; y++) {
    const v = 1 - y / 256; const k = v < 0.1 ? 0.6 + v * 4 : Math.pow(clamp(1 - (v - 0.1) / 0.45), 1.8);
    for (let i = 0; i < GORES; i++) { const f = (i % 2 === 0 ? 1 : 0.32) * k; g.fillStyle = `rgb(${255 * f},${150 * f},${60 * f})`; g.fillRect(i * w, y, w + 1, 1); }
  }
  g.fillStyle = "#000"; for (let i = 0; i < GORES; i++) g.fillRect(i * w - 0.5, 0, 1, 256);
});

/** burlap + "20 KG" stamp on front (u=0.25) and back (u=0.75) */
const sackTex = () => canvasTex("sack", 1024, 512, (g) => {
  seed = 3; g.fillStyle = "#b39a6e"; g.fillRect(0, 0, 1024, 512);
  for (let y = 0; y < 512; y += 4) { g.fillStyle = `rgba(70,50,25,${0.12 + rnd() * 0.12})`; g.fillRect(0, y, 1024, 1.5); }
  for (let x = 0; x < 1024; x += 4) { g.fillStyle = `rgba(255,240,210,${0.05 + rnd() * 0.08})`; g.fillRect(x, 0, 1.5, 512); }
  for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(60,40,20,${rnd() * 0.18})`; g.fillRect(rnd() * 1024, rnd() * 512, 2 + rnd() * 6, 1 + rnd() * 2); }
  const sh = g.createLinearGradient(0, 0, 0, 512); sh.addColorStop(0, "rgba(40,28,14,0.45)"); sh.addColorStop(0.25, "rgba(0,0,0,0)"); sh.addColorStop(0.9, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(40,28,14,0.35)");
  g.fillStyle = sh; g.fillRect(0, 0, 1024, 512);
  for (const cx of [256, 768]) {
    g.save(); g.translate(cx, 290); g.rotate(-0.03); g.fillStyle = "rgba(28,22,16,0.92)"; g.strokeStyle = "rgba(28,22,16,0.92)";
    g.lineWidth = 6; g.strokeRect(-96, -70, 192, 136);
    g.font = "bold 66px Arial Black, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("20 KG", 0, 2);
    g.font = "bold 26px Arial, sans-serif"; g.fillText("SAND", 0, -46); g.fillRect(-74, 44, 148, 5);
    g.restore();
  }
});
const ropeTex = () => canvasTex("rope", 128, 32, (g) => {
  g.fillStyle = "#a8936c"; g.fillRect(0, 0, 128, 32);
  for (let k = -4; k < 12; k++) { // three-strand twist: diagonal strands with shading
    const x = k * 16; const gr = g.createLinearGradient(x, 0, x + 16, 0);
    gr.addColorStop(0, "#6b5a3e"); gr.addColorStop(0.5, "#d8c7a0"); gr.addColorStop(1, "#6b5a3e");
    g.fillStyle = gr; g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 32); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.fill();
  }
});

// ------------------------------------------------------------------------------------------------ shared materials
let MATS: ReturnType<typeof makeMats> | null = null;
const makeMats = () => {
  const wick = wickerTex().clone(); wick.repeat.set(4, 3.4); wick.needsUpdate = true;
  const rope = ropeTex();
  return {
    wicker: new THREE.MeshStandardMaterial({ map: wick, roughness: 0.92, color: "#ffffff" }),
    floor: new THREE.MeshStandardMaterial({ map: wick, roughness: 0.95, color: "#7a6a58" }),
    leather: new THREE.MeshStandardMaterial({ color: "#3b281b", roughness: 0.55 }),
    suede: new THREE.MeshStandardMaterial({ color: "#2a2420", roughness: 0.9 }),
    steel: new THREE.MeshStandardMaterial({ color: "#a7adb3", roughness: 0.3, metalness: 0.85 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: "#54585e", roughness: 0.4, metalness: 0.8 }),
    tank: new THREE.MeshStandardMaterial({ color: "#c9c8c2", roughness: 0.35, metalness: 0.55 }),
    hose: new THREE.MeshStandardMaterial({ color: "#151515", roughness: 0.7 }),
    cable: new THREE.MeshStandardMaterial({ color: "#6f6d68", roughness: 0.5, metalness: 0.6 }),
    skirt: new THREE.MeshStandardMaterial({ color: "#1d1e21", roughness: 0.9, side: THREE.DoubleSide }),
    envelope: new THREE.MeshStandardMaterial({ map: goreTex(), emissiveMap: glowTex(), emissive: new THREE.Color("#ffffff"), roughness: 0.82, side: THREE.DoubleSide }),
    rope: new THREE.MeshStandardMaterial({ map: rope, roughness: 0.85, color: "#ffffff" }),
    fibre: new THREE.MeshStandardMaterial({ color: "#cdb98f", roughness: 0.9 }),
    sack: new THREE.MeshStandardMaterial({ map: sackTex(), roughness: 0.95 }),
    twine: new THREE.MeshStandardMaterial({ color: "#5a4628", roughness: 0.9 }),
    blade: new THREE.MeshStandardMaterial({ color: "#d9dde2", roughness: 0.18, metalness: 1 }),
    handle: new THREE.MeshStandardMaterial({ color: "#3a2416", roughness: 0.5 }),
    dust: new THREE.MeshBasicMaterial({ color: "#8b8676", transparent: true, depthWrite: false }),
  };
};
const mats = () => (MATS ??= makeMats());

// ------------------------------------------------------------------------------------------------ flame + burner math
const flameLen = (t: number) => { const b = burner(t); return (0.15 + 2.5 * b) * (1 + 0.07 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 5.1 + 1) + 0.04 * Math.sin(t * 11.7)); };
const NOZZLE_Y = BURNER_H + 0.27;
/** world position of the flame's bright centre (put the orange point light here) */
export const flameWorldPos = (t: number): V3 => basketToWorld([0, NOZZLE_Y + flameLen(t) * 0.35, 0], t);
/** basket-local tie point of tether `id`: OUTSIDE its corner post at y 0.62 (tethers run up the corner, within knife reach) */
const TIE_Y = 0.62;
const cornerLocal = (id: HolderId): V3 => { const [cx, cz] = HOLDERS[id].corner; return [cx === 0 ? 0 : cx + Math.sign(cx) * 0.04, TIE_Y, cz === 0 ? 0 : cz + Math.sign(cz) * 0.04]; };
/** world position where tether `id` is tied */
export const basketCornerWorld = (id: HolderId, t: number): V3 => basketToWorld(cornerLocal(id), t);

const flameGeo = (() => { let g: THREE.LatheGeometry | null = null; return () => {
  if (g) return g; const pts: THREE.Vector2[] = [];
  for (let k = 0; k <= 24; k++) { const v = k / 24; pts.push(new THREE.Vector2(Math.max(0.0001, Math.pow(Math.sin(Math.PI * Math.pow(v, 0.5)), 0.85) * (1 - 0.15 * v)), v)); }
  return (g = new THREE.LatheGeometry(pts, 20));
}; })();
const flameMat = (() => { const c: Record<string, THREE.MeshBasicMaterial> = {}; return (col: string, k: number) =>
  (c[col + k] ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); })();

/** one burner flame (basket-local, nozzle at origin) */
const Flame: React.FC<{ t: number; phase: number }> = ({ t, phase }) => {
  const b = burner(t); const main = ease((b - 0.1) / 0.12);
  const L = flameLen(t + phase * 7) * (0.95 + 0.05 * phase);
  const lean = 0.05 * Math.sin(t * 3.7 + phase * 2), leanX = 0.04 * Math.sin(t * 2.9 + phase);
  const w = 0.13 + 0.12 * b;
  const geo = flameGeo();
  return (
    <group rotation={[leanX, 0, lean]}>
      {main > 0 && <>
        <mesh geometry={geo} material={flameMat("#ff5a14", 1.4)} scale={[w * 1.25 * main, L, w * 1.25 * main]} />
        <mesh geometry={geo} material={flameMat("#ff9a2e", 1.8)} scale={[w * 0.85 * main, L * 0.8, w * 0.85 * main]} />
        <mesh geometry={geo} material={flameMat("#ffd27a", 2.4)} scale={[w * 0.5 * main, L * 0.58, w * 0.5 * main]} />
        <mesh geometry={geo} material={flameMat("#fff6e0", 3.2)} scale={[w * 0.24 * main, L * 0.36, w * 0.24 * main]} />
      </>}
      {/* pilot: small blue flame with a yellow tip */}
      <mesh geometry={geo} material={flameMat("#2e6dff", 2.2)} scale={[0.022, 0.07, 0.022]} />
      <mesh geometry={geo} material={flameMat("#ffb347", 1.6)} position={[0, 0.04, 0]} scale={[0.012, 0.06, 0.012]} />
    </group>
  );
};

/** orange point light at the flame, scaled by burner(t) */
export const BurnerLight: React.FC<{ t: number; scale?: number }> = ({ t, scale = 1 }) => {
  const b = burner(t); const flick = 1 + 0.08 * Math.sin(t * 4.3) + 0.05 * Math.sin(t * 9.1);
  return <pointLight position={flameWorldPos(t)} color="#ff9a45" intensity={(6 + 70 * b) * flick * scale} distance={0} decay={2} />;
};

// ------------------------------------------------------------------------------------------------ BALLOON
const MOUTH_R = 1.15;
const envelopeGeo = (() => { let g: THREE.LatheGeometry | null = null; return () => {
  if (g) return g; const pts: THREE.Vector2[] = []; const { height: H, radius: R } = ENVELOPE; const EQ = 0.6;
  for (let k = 0; k <= 48; k++) {
    const s = k / 48; let r: number;
    if (s <= EQ) { const u = s / EQ; r = MOUTH_R + (R - MOUTH_R) * (0.3 * u + 0.7 * Math.sin((u * Math.PI) / 2)); }
    else { const v = (s - EQ) / (1 - EQ); r = R * Math.sqrt(Math.max(0, 1 - v * v)); }
    pts.push(new THREE.Vector2(Math.max(r, 0.001), s * H));
  }
  return (g = new THREE.LatheGeometry(pts, GORES * 4));
}; })();
const coilGeo = (() => { let g: THREE.TubeGeometry | null = null; return () => {
  if (g) return g; const pts: THREE.Vector3[] = [];
  for (let k = 0; k <= 160; k++) { const a = (k / 160) * Math.PI * 2 * 6; pts.push(new THREE.Vector3(Math.cos(a) * 0.1, 0.02 + (k / 160) * 0.2, Math.sin(a) * 0.1)); }
  return (g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 0.011, 6));
}; })();
const hoseGeo = (() => { let g: THREE.TubeGeometry | null = null; return () => {
  if (g) return g; const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0.35, 1.86, 0), new THREE.Vector3(0.45, 1.4, -0.15), new THREE.Vector3(0.42, 0.95, -0.38), new THREE.Vector3(0.42, 0.8, -0.42)]);
  return (g = new THREE.TubeGeometry(c, 24, 0.014, 6));
}; })();

const BasketBody: React.FC<{ t: number }> = ({ t }) => {
  const m = mats(); const { w, d, h } = BASKET; const th = 0.05; const hw = w / 2, hd = d / 2;
  const fr = 0.36, FH = BURNER_H; const b = burner(t);
  const valve = -0.2 - 0.6 * ease((b - 0.15) / 0.2); // blast valve lever pulled while burning
  const rim = h + 0.03;
  const corners: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  return (
    <group>
      {/* floor + walls (wicker) */}
      <mesh position={[0, 0.025, 0]} material={m.floor} castShadow receiveShadow><boxGeometry args={[w, 0.05, d]} /></mesh>
      <mesh position={[0, h / 2, hd - th / 2]} material={m.wicker} castShadow receiveShadow><boxGeometry args={[w, h, th]} /></mesh>
      <mesh position={[0, h / 2, -hd + th / 2]} material={m.wicker} castShadow receiveShadow><boxGeometry args={[w, h, th]} /></mesh>
      <mesh position={[hw - th / 2, h / 2, 0]} material={m.wicker} castShadow receiveShadow><boxGeometry args={[th, h, d - 2 * th]} /></mesh>
      <mesh position={[-hw + th / 2, h / 2, 0]} material={m.wicker} castShadow receiveShadow><boxGeometry args={[th, h, d - 2 * th]} /></mesh>
      {/* leather-wrapped base skids + padded rim */}
      <Seg a={[-hw, 0.03, hd]} b={[hw, 0.03, hd]} r={0.035} mat={m.leather} /><Seg a={[-hw, 0.03, -hd]} b={[hw, 0.03, -hd]} r={0.035} mat={m.leather} />
      <Seg a={[-hw, rim, hd]} b={[hw, rim, hd]} r={0.06} mat={m.leather} seg={12} /><Seg a={[-hw, rim, -hd]} b={[hw, rim, -hd]} r={0.06} mat={m.leather} seg={12} />
      <Seg a={[hw, rim, -hd]} b={[hw, rim, hd]} r={0.06} mat={m.leather} seg={12} /><Seg a={[-hw, rim, -hd]} b={[-hw, rim, hd]} r={0.06} mat={m.leather} seg={12} />
      {corners.map(([sx, sz], k) => <mesh key={k} position={[sx * hw, rim, sz * hd]} material={m.leather}><sphereGeometry args={[0.06, 12, 8]} /></mesh>)}
      {/* gas tanks in the back corners */}
      {[-1, 1].map((sx) => <group key={sx} position={[sx * 0.38, 0, -0.38]}>
        <mesh position={[0, 0.42, 0]} material={m.tank}><cylinderGeometry args={[0.15, 0.15, 0.78, 20]} /></mesh>
        <mesh position={[0, 0.82, 0]} material={m.tank}><sphereGeometry args={[0.15, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
        <mesh position={[0, 0.97, 0]} material={m.darkSteel}><cylinderGeometry args={[0.03, 0.03, 0.06, 10]} /></mesh>
      </group>)}
      {/* uprights (steel in suede sleeves) from inside the corners up to the burner frame */}
      {corners.map(([sx, sz], k) => <React.Fragment key={k}>
        <Seg a={[sx * (hw - 0.07), h - 0.25, sz * (hd - 0.07)]} b={[sx * (hw - 0.07), h + 0.35, sz * (hd - 0.07)]} r={0.028} mat={m.suede} />
        <Seg a={[sx * (hw - 0.07), h - 0.25, sz * (hd - 0.07)]} b={[sx * fr, FH, sz * fr]} r={0.017} mat={m.steel} />
      </React.Fragment>)}
      {/* burner frame */}
      {corners.map(([sx, sz], k) => { const [nx, nz] = corners[(k + 1) % 4]; return <Seg key={k} a={[sx * fr, FH, sz * fr]} b={[nx * fr, FH, nz * fr]} r={0.02} mat={m.steel} />; })}
      <Seg a={[-fr, FH, 0]} b={[fr, FH, 0]} r={0.016} mat={m.steel} />
      {/* double burner: two cans with coils */}
      {[-0.13, 0.13].map((x, k) => <group key={k} position={[x, FH, 0]}>
        <mesh position={[0, 0.12, 0]} material={m.darkSteel}><cylinderGeometry args={[0.07, 0.075, 0.24, 16]} /></mesh>
        <mesh geometry={coilGeo()} material={m.steel} />
        <mesh position={[0, 0.255, 0]} material={m.darkSteel}><cylinderGeometry args={[0.085, 0.07, 0.03, 16]} /></mesh>
      </group>)}
      {/* valve block + blast lever + hose */}
      <mesh position={[0.35, 1.9, 0]} material={m.darkSteel}><boxGeometry args={[0.07, 0.07, 0.07]} /></mesh>
      <group position={[0.35, 1.9, 0.04]} rotation={[0, 0, valve]}><mesh position={[0, -0.09, 0]} material={m.steel}><cylinderGeometry args={[0.01, 0.01, 0.18, 8]} /></mesh>
        <mesh position={[0, -0.18, 0]} material={m.hose}><cylinderGeometry args={[0.016, 0.016, 0.06, 8]} /></mesh></group>
      <Seg a={[0.35, 1.93, 0]} b={[0.16, FH, 0]} r={0.012} mat={m.steel} />
      <mesh geometry={hoseGeo()} material={m.hose} />
      {/* flames on top of the two coils */}
      <group position={[-0.13, NOZZLE_Y, 0]}><Flame t={t} phase={0} /></group>
      <group position={[0.13, NOZZLE_Y, 0]}><Flame t={t} phase={1} /></group>
    </group>
  );
};

const Envelope: React.FC<{ t: number }> = ({ t }) => {
  const m = mats(); const b = burner(t); const { mouthH } = ENVELOPE; const fr = 0.36, FH = BURNER_H;
  m.envelope.emissiveIntensity = 0.05 + 1.5 * b * (1 + 0.06 * Math.sin(t * 4.3));
  const corners: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  return (
    <group>
      <mesh geometry={envelopeGeo()} material={m.envelope} position={[0, mouthH, 0]} castShadow />
      <mesh position={[0, mouthH, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.steel}><torusGeometry args={[MOUTH_R, 0.025, 6, 48]} /></mesh>
      <mesh position={[0, mouthH - 0.22, 0]} material={m.skirt}><cylinderGeometry args={[MOUTH_R, MOUTH_R * 0.92, 0.44, 32, 1, true]} /></mesh>
      {/* flying cables: 2 per corner from the mouth ring down to the burner frame corner (uprights carry on to the basket) */}
      {corners.map(([sx, sz], k) => { const a0 = Math.atan2(sz, sx); return [-0.2, 0.2].map((da) => {
        const a = a0 + da; return <Seg key={`${k}${da}`} a={[Math.cos(a) * MOUTH_R, mouthH, Math.sin(a) * MOUTH_R]} b={[sx * fr, FH, sz * fr]} r={0.008} mat={m.cable} seg={5} />;
      }); })}
    </group>
  );
};

/** the whole balloon (basket, frame, burner, flame, envelope) at alt(t), tilted by basketRot(t) */
export const Balloon: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => (
  <group position={[0, alt(t), 0]} rotation={balloonEuler(t)}>
    <BasketBody t={t} />
    <Envelope t={t} />
    {children /* anything authored in basket-local coordinates */}
  </group>
);

// ------------------------------------------------------------------------------------------------ SANDBAGS
const SACK = { hx: 0.16, hy: 0.23, hz: 0.095 };
const sackGeo = (() => { let g: THREE.SphereGeometry | null = null; return () => {
  if (g) return g; g = new THREE.SphereGeometry(1, 36, 24); const p = g.attributes.position as THREE.BufferAttribute; const P = 3.2;
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
    const s = Math.pow(Math.pow(Math.abs(x), P) + Math.pow(Math.abs(y), P) + Math.pow(Math.abs(z), P), -1 / P);
    let X = x * s * SACK.hx, Y = y * s * SACK.hy, Z = z * s * SACK.hz;
    if (y > 0.62) { const q = Math.pow((y - 0.62) / 0.38, 1.8); X *= 1 - 0.75 * q; Z *= 1 - 0.6 * q; Y += 0.02 * q; } // gathered neck
    if (y < -0.4) { const q = (-y - 0.4) / 0.6; X *= 1 + 0.06 * q; Z *= 1 + 0.15 * q; }                         // sand settles low
    X += 0.006 * Math.sin(y * 23 + z * 9); Z += 0.004 * Math.sin(x * 31 + y * 17);                            // cloth wrinkles
    p.setXYZ(k, X, Y, Z);
  }
  g.computeVertexNormals(); return g;
}; })();
const Sack: React.FC = () => { const m = mats(); return (
  <group>
    <mesh geometry={sackGeo()} material={m.sack} castShadow receiveShadow />
    <mesh position={[0, SACK.hy + 0.035, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.twine}><torusGeometry args={[0.03, 0.011, 6, 14]} /></mesh>
    <mesh position={[0, SACK.hy + 0.08, 0]} material={m.sack}><coneGeometry args={[0.05, 0.08, 10, 1, true]} /></mesh>
  </group>
); };

const HANG_RIM_Y = BASKET.h + 0.07;
/** basket-local hanging position of bag i (bag centre, from you.ts BAG_REST_LOCAL) */
const hangLocal = (i: number): V3 => BAG_REST_LOCAL[i];
const hangOnX = (i: number) => Math.abs(BAG_REST_LOCAL[i][0]) > Math.abs(BAG_REST_LOCAL[i][2]); // bag 2 hangs on the +x side
const hangYaw = (i: number) => (hangOnX(i) ? Math.sign(BAG_REST_LOCAL[i][0]) * Math.PI / 2 : 0);
/** rim hook point above bag i (basket-local) */
const hookLocal = (i: number): V3 => { const p = BAG_REST_LOCAL[i]; const e = BASKET.w / 2 + 0.02; return hangOnX(i) ? [Math.sign(p[0]) * e, HANG_RIM_Y, p[2]] : [p[0], HANG_RIM_Y, Math.sign(p[2]) * e]; };
const hangEuler = (i: number, t: number) => { const q = new THREE.Quaternion().setFromEuler(balloonEuler(t)).multiply(new THREE.Quaternion().setFromAxisAngle(UP, hangYaw(i))); return new THREE.Euler().setFromQuaternion(q); };
const LIE_ROT = (i: number) => new THREE.Euler(-1.25, [0.4, -0.5, 0.15][i], [0.25, -0.2, 0.35][i], "YXZ");
const G = 9.81;

/** bag i world centre (+ whether it rides the basket) at t; fallback hold lifts it over the rim and out */
const heldPos = (i: number, t: number, held: HeldFn = heldBag): V3 => {
  const h = held(t); if (h && h.i === i) return h.pos;
  const bg = BAGS[i]; const u = ease((t - bg.grab) / (bg.release - 4 - bg.grab)); const v = ease((t - (bg.release - 4)) / 4); const r = hangLocal(i);
  const lifted: V3 = [r[0] * 0.8, BASKET.h + 0.45, r[2] * 0.8], out: V3 = [r[0] * 1.3, BASKET.h + 0.42, r[2] * 1.3];
  return basketToWorld(l3(l3(r, lifted, u), out, v), t);
};
export type BagState = { pos: V3; rot: THREE.Euler; scale: V3; phase: "hang" | "held" | "fly" | "ground" };
export const bagWorld = (i: number, t: number, held?: HeldFn, release: ReleaseFn = bagRelease): BagState => {
  const bg = BAGS[i];
  if (t < bg.grab) return { pos: basketToWorld(hangLocal(i), t), rot: hangEuler(i, t), scale: [1, 1, 1], phase: "hang" };
  if (t < bg.release) return { pos: heldPos(i, t, held), rot: hangEuler(i, t), scale: [1, 1, 1], phase: "held" };
  const end: V3 = [bg.at[0], 0.14, bg.at[1]];
  if (t < bg.land) {
    // flight from his hands (pos + vel per frame) to BAGS[i].at at `land`: constant acceleration solved to land on the mark
    // (gravity + the throw; the fixed contract timing makes it a hard downward hurl)
    const rl = release(i); const P0 = rl.pos, v0 = rl.vel; const T = bg.land - bg.release; const s = t - bg.release; const u = s / T;
    const acc = [0, 1, 2].map((k) => (2 * (end[k] - P0[k] - v0[k] * T)) / (T * T));
    const pos = [0, 1, 2].map((k) => P0[k] + v0[k] * s + 0.5 * acc[k] * s * s) as V3;
    const lr = LIE_ROT(i); const rot = new THREE.Euler(lerp(0, lr.x, u) + 0.35 * Math.sin(Math.PI * u), lr.y * u, lr.z * u + 0.5 * Math.sin(Math.PI * u) * (i % 2 ? 1 : -1), "YXZ");
    return { pos, rot, scale: [1 - 0.05 * Math.sin(Math.PI * u), 1 + 0.08 * Math.sin(Math.PI * u), 1], phase: "fly" };
  }
  const s = t - bg.land; const q = 0.38 * Math.exp(-s / 3.2) * Math.cos(s * 0.85); const sl = ease(s / 9);
  const sy = (1 - 0.22 * sl) * (1 - q), sxz = (1 + 0.12 * sl) * (1 + 0.45 * q);
  return { pos: [end[0], end[1] * sy, end[2]], rot: LIE_ROT(i), scale: [sxz, sy, sxz], phase: "ground" };
};
/** landing FX for bag i: u = 0..1 over 22 frames after `land` (dust puff + grass flecks), null otherwise */
export const bagLandFx = (i: number, t: number): { u: number; pos: V3 } | null => {
  const s = t - BAGS[i].land; if (s < 0 || s > 22) return null; return { u: s / 22, pos: [BAGS[i].at[0], 0, BAGS[i].at[1]] };
};
const PUFF = Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * Math.PI * 2 + Math.sin(k * 7.3) * 0.3; return { a, sp: 0.5 + 0.5 * Math.abs(Math.sin(k * 3.1)), up: 0.15 + 0.35 * Math.abs(Math.sin(k * 5.7)), r: 0.07 + 0.06 * Math.abs(Math.sin(k * 2.3)) }; });
const Puff: React.FC<{ u: number; pos: V3 }> = ({ u, pos }) => {
  const e = 1 - Math.pow(1 - u, 2.5);
  const mat = useMemo(() => mats().dust.clone(), []); useEffect(() => () => mat.dispose(), [mat]); mat.opacity = 0.55 * (1 - u) * (1 - u);
  return <group position={pos}>{PUFF.map((p, k) => {
    return <mesh key={k} material={mat} position={[Math.cos(p.a) * p.sp * e * 0.9, 0.05 + p.up * e * 0.6, Math.sin(p.a) * p.sp * e * 0.9]} scale={p.r * (1 + 2.2 * e)}><sphereGeometry args={[1, 10, 8]} /></mesh>;
  })}</group>;
};

/** the three "20 KG" sandbags. `held` = heldBag from you.ts (bag centre in world metres) */
export const Bags: React.FC<{ t: number; held?: HeldFn; release?: ReleaseFn }> = ({ t, held, release }) => {
  const m = mats();
  return (
    <group>
      {BAGS.map((bg, i) => {
        const st = bagWorld(i, t, held, release);
        let hangRope: React.ReactNode = null;
        if (st.phase === "hang") { // short rope from the rim hook down to the bag's tie
          const hl = hangLocal(i), hk = hookLocal(i); const a = basketToWorld(hk, t), b = basketToWorld([hl[0], hl[1] + SACK.hy + 0.04, hl[2]], t);
          hangRope = <Seg a={a} b={b} r={0.009} mat={m.rope} seg={6} />;
        }
        const fx = bagLandFx(i, t);
        return (
          <React.Fragment key={i}>
            <group position={st.pos} scale={st.scale}><group rotation={st.rot}><Sack /></group></group>
            {hangRope}
            {fx && <Puff u={fx.u} pos={fx.pos} />}
          </React.Fragment>
        );
      })}
    </group>
  );
};

// ------------------------------------------------------------------------------------------------ ROPES
const ROPE_R = 0.0125;
const defaultGrip: GripFn = (id) => { const h = HOLDERS[id]; const d = norm([-h.x, 0, -h.z]); return [h.x + d[0] * 0.35, 0.8, h.z + d[2] * 0.35]; };
/** jerk events (rope snaps tight): basket bob peaks, the jealous yanks, the remaining ropes catching each cut's jump */
const JERKS: Record<HolderId, number[]> = {
  gamer: [8, 68, 96, 138, 170, 198, 208],
  jealous: [8, 68, 96, 138, 170, 198, 208, 371, 386, 394, 402],
  self: [8, 68, 96, 138, 170, 198, 208, 371, 419, 470],
};
/** rope state: sag (m, at mid-span) + lateral vibration (m) */
export const ropeSag = (id: HolderId, t: number, span: number): { sag: number; vib: number } => {
  let sag = 0.012 * span, vib = 0;
  for (const e of JERKS[id]) {
    const d = t - e;
    if (d > -9 && d < 0) sag += 0.22 * (d < -3 ? ease((d + 9) / 5) : ease(-d / 3));  // slack, then snapped tight at e
    if (d >= 0 && d < 24) vib += 0.03 * Math.exp(-d / 5) * Math.sin(d * 2.7);
  }
  if (id === "self" && t >= 466) vib += 0.004 * Math.sin(t * 3.1) + (t >= 489 ? 0.003 * Math.sin(t * 5.3) : 0); // humming tension
  return { sag, vib };
};
/** self-rope fibres popping in the silence: 0..1 (1 = parted at 540) */
const POPS = [494, 500, 505, 509, 514, 518, 523, 527, 530, 533, 536, 538];
export const fibreCut = (t: number) => (t >= CUT.self ? 1 : POPS.filter((p) => t >= p).length / (POPS.length + 1));
const FIBRES = POPS.length + 1;
const CUT_AT = 0.07; // metres from the tie point where the knife parts the rope (his knife tip)
const KNIFE_TIP = 0.125; // grip -> blade tip (m)

/** intact rope points from corner a to grip g (sag down + lateral vibration) */
const ropePts = (a: V3, g: V3, sag: number, vib: number, n = 18): V3[] => {
  const d = sub(g, a); const side = norm(cross(d, [0, 1, 0])); const out: V3[] = [];
  for (let k = 0; k <= n; k++) { const s = k / n; const bell = 4 * s * (1 - s); out.push(add(add(l3(a, g, s), [0, -sag * bell, 0]), mul(side, vib * Math.sin(Math.PI * s)))); }
  return out;
};
const RopeTube: React.FC<{ pts: V3[]; r?: number }> = ({ pts, r = ROPE_R }) => {
  const key = pts.map((p) => p.map((v) => v.toFixed(4)).join(",")).join(";");
  const geo = useGeo(() => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const g = new THREE.TubeGeometry(c, Math.max(8, pts.length * 3), r, 6, false);
    const L = c.getLength(); const uv = g.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * L / 0.045);
    return g;
  }, [key, r]);
  return <mesh geometry={geo} material={mats().rope} castShadow />;
};
/** frayed fibre tuft at a rope end: a few thin strands splaying out along `dir` */
const Fray: React.FC<{ at: V3; dir: V3; spread?: number }> = ({ at, dir, spread = 1 }) => {
  const m = mats(); const side = norm(cross(dir, [0, 1, 0.001])); const up2 = norm(cross(side, dir));
  return <>{Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * Math.PI * 2; const o = add(mul(side, Math.cos(a) * 0.008), mul(up2, Math.sin(a) * 0.008));
    const tip = add(add(at, mul(dir, 0.02 + 0.012 * Math.abs(Math.sin(k * 3.3)))), mul(o, 1.6 * spread));
    return <Seg key={k} a={add(at, o)} b={tip} r={0.0022} mat={m.fibre} seg={4} />; })}</>;
};

// ---- the long piece after a cut: deterministic verlet chain, precomputed from CUT[id] to the end of the film
const NCH = 34;
type Sim = { t0: number; frames: Float32Array[] };
const simulate = (id: HolderId, grip: GripFn): Sim => {
  const t0 = CUT[id]; const A = basketCornerWorld(id, t0), Gp = grip(id, t0);
  const dir = norm(sub(Gp, A)); const C = add(A, mul(dir, CUT_AT)); const span = len(sub(Gp, C)); const seg = span * 1.02 / (NCH - 1);
  const pos: V3[] = [], prev: V3[] = []; const { sag } = ropeSag(id, t0, span);
  const init = ropePts(C, Gp, sag, 0, NCH - 1);
  for (let k = 0; k < NCH; k++) { const s = k / (NCH - 1); pos.push(init[k]); const v = mul(dir, 5.5 * (1 - s) * (1 - s)); prev.push(sub(init[k], [v[0] / 120, v[1] / 120 - 0.01 * (1 - s), v[2] / 120])); }
  const frames: Float32Array[] = [];
  const snap = () => { const f = new Float32Array(NCH * 3); pos.forEach((p, k) => f.set(p, k * 3)); frames.push(f); };
  snap();
  const sub_ = 4, dt = 1 / 30 / sub_;
  for (let f = t0; f < 600; f++) {
    for (let s = 0; s < sub_; s++) {
      const tt = f + (s + 1) / sub_;
      for (let k = 0; k < NCH; k++) {
        const p = pos[k], q = prev[k]; const ground = p[1] <= ROPE_R + 0.002; const damp = ground ? 0.55 : 0.992;
        const v: V3 = [(p[0] - q[0]) * damp, (p[1] - q[1]) * (ground ? 0.3 : 0.992), (p[2] - q[2]) * damp];
        prev[k] = p; pos[k] = [p[0] + v[0], p[1] + v[1] - G * dt * dt, p[2] + v[2]];
      }
      for (let it = 0; it < 14; it++) {
        pos[NCH - 1] = grip(id, tt);
        for (let k = 0; k < NCH - 1; k++) {
          const a = pos[k], b = pos[k + 1]; const d = sub(b, a); const l = len(d) || 1e-6; const c = (l - seg) / l;
          const wa = k + 1 === NCH - 1 ? 1 : 0.5, wb = 1 - wa;
          pos[k] = add(a, mul(d, c * wa)); pos[k + 1] = sub(b, mul(d, c * wb));
        }
        for (let k = 0; k < NCH; k++) if (pos[k][1] < ROPE_R) pos[k] = [pos[k][0], ROPE_R, pos[k][2]];
      }
    }
    snap();
  }
  return { t0, frames };
};
const simAt = (sim: Sim, t: number): V3[] => {
  const x = clamp(t - sim.t0, 0, sim.frames.length - 1); const i = Math.floor(x), u = x - i; const a = sim.frames[i], b = sim.frames[Math.min(i + 1, sim.frames.length - 1)];
  return Array.from({ length: NCH }, (_, k) => [lerp(a[k * 3], b[k * 3], u), lerp(a[k * 3 + 1], b[k * 3 + 1], u), lerp(a[k * 3 + 2], b[k * 3 + 2], u)] as V3);
};
/** short piece left on the basket: pendulum swing (basket-local) from the rope direction at the cut toward hanging straight down */
const stubLocal = (id: HolderId, t: number, grip: GripFn): { a: V3; b: V3 } => {
  const t0 = CUT[id]; const A = basketCornerWorld(id, t0), Gp = grip(id, t0); const d0 = norm(sub(Gp, A)); const down: V3 = [0, -1, 0];
  const th0 = Math.acos(clamp(d0[1] * -1, -1, 1)); const axis = norm(cross(down, d0)); const tau = t - t0;
  const th = th0 * Math.exp(-tau / 22) * Math.cos(tau * 0.3);
  const v = new THREE.Vector3(0, -1, 0).applyAxisAngle(new THREE.Vector3(...axis), th);
  const a = cornerLocal(id); return { a, b: add(a, [v.x * CUT_AT, v.y * CUT_AT, v.z * CUT_AT]) };
};

/** the three tether ropes. `grips` = ropeGrip from cast.ts; `knife` = knife from you.ts (self-rope cut point follows it) */
export const Ropes: React.FC<{ t: number; grips?: GripFn; knife?: KnifeFn }> = ({ t, grips, knife = youKnife }) => {
  const grip = grips ?? ropeGrip;
  const sims = useMemo(() => ({ gamer: simulate("gamer", grip), jealous: simulate("jealous", grip), self: simulate("self", grip) }), [grip]);
  return (
    <group>
      {IDS.map((id) => {
        const A = basketCornerWorld(id, t);
        if (t >= CUT[id]) {
          const st = stubLocal(id, t, grip); const a = basketToWorld(st.a, t), b = basketToWorld(st.b, t);
          const long = simAt(sims[id], t); const fresh = clamp(1 - (t - CUT[id]) / 40);
          return <React.Fragment key={id}>
            <RopeTube pts={[a, l3(a, b, 0.5), b]} />
            <Fray at={b} dir={norm(sub(b, a))} spread={0.6 + fresh} />
            <RopeTube pts={long} />
            <Fray at={long[0]} dir={norm(sub(long[0], long[1]))} spread={0.6 + fresh} />
          </React.Fragment>;
        }
        const Gp = grip(id, t); const span = len(sub(Gp, A)); const { sag, vib } = ropeSag(id, t, span);
        if (id === "self" && t >= POPS[0] - 6) { // fibre zone near the knife
          const fc = fibreCut(t); const dir = norm(sub(Gp, A));
          let at = CUT_AT; const kv = knife?.(t);
          if (kv && !Array.isArray(kv) && kv.visible !== false) { const kp = kv.dir ? add(kv.pos, mul(norm(kv.dir), KNIFE_TIP)) : kv.pos;
            at = clamp((kp[0] - A[0]) * dir[0] + (kp[1] - A[1]) * dir[1] + (kp[2] - A[2]) * dir[2], 0.04, 0.3); }
          const gap = 0.004 + 0.014 * fc; const c1 = add(A, mul(dir, at - gap)), c2 = add(A, mul(dir, at + gap));
          const side = norm(cross(dir, [0, 1, 0])), up2 = norm(cross(side, dir)); const m = mats(); const popped = Math.round(fc * FIBRES);
          return <React.Fragment key={id}>
            <RopeTube pts={[A, l3(A, c1, 0.5), c1]} />
            <RopeTube pts={ropePts(c2, Gp, sag * (1 - at / span), vib, 14)} />
            {Array.from({ length: FIBRES }, (_, k) => {
              const a = (k / FIBRES) * Math.PI * 2 + 0.3; const o = add(mul(side, Math.cos(a) * 0.0085), mul(up2, Math.sin(a) * 0.0085));
              const p1 = add(c1, o), p2 = add(c2, o);
              if (k >= popped) return <Seg key={k} a={p1} b={p2} r={0.0026} mat={m.fibre} seg={4} />;
              const curl = mul(o, 1.4); // popped: two frayed stubs curling outward
              return <React.Fragment key={k}><Seg a={p1} b={add(add(p1, mul(dir, 0.01)), curl)} r={0.0022} mat={m.fibre} seg={4} /><Seg a={p2} b={add(sub(p2, mul(dir, 0.01)), curl)} r={0.0022} mat={m.fibre} seg={4} /></React.Fragment>;
            })}
          </React.Fragment>;
        }
        return <RopeTube key={id} pts={ropePts(A, Gp, sag, vib)} />;
      })}
    </group>
  );
};

// ------------------------------------------------------------------------------------------------ KNIFE
const bladeGeo = (() => { let g: THREE.ExtrudeGeometry | null = null; return () => {
  if (g) return g; const s = new THREE.Shape(); s.moveTo(0, -0.008); s.lineTo(0.055, -0.008); s.quadraticCurveTo(0.075, -0.006, 0.082, 0.007); s.lineTo(0.06, 0.009); s.lineTo(0, 0.009); s.lineTo(0, -0.008);
  return (g = new THREE.ExtrudeGeometry(s, { depth: 0.0018, bevelEnabled: false }));
}; })();
/** fallback knife position: on the rope being cut, slightly above it, sawing during the silence */
const knifeFallback = (t: number): { pos: V3; dir: V3 } | null => {
  const win: [HolderId, number, number][] = [["gamer", 352, CUT.gamer + 4], ["jealous", 402, CUT.jealous + 4], ["self", 486, CUT.self + 6]];
  for (const [id, a, b] of win) if (t >= a && t < b) {
    const A = basketCornerWorld(id, t), Gp = defaultGrip(id, t); const dir = norm(sub(Gp, A)); const side = norm(cross(dir, [0, 1, 0]));
    const saw = id === "self" ? 0.012 * Math.sin(t * 1.9) : 0;
    return { pos: add(add(A, mul(dir, CUT_AT)), add([0, 0.02, 0], mul(side, saw))), dir: side };
  }
  return null;
};
/** small folding knife: wooden handle + steel blade. `knife` = knife(t) from you.ts (world point, blade along dir) */
export const Knife: React.FC<{ t: number; knife?: KnifeFn }> = ({ t, knife = youKnife }) => {
  const m = mats(); const kv: ReturnType<KnifeFn> = knife ? knife(t) : knifeFallback(t); if (!kv || (!Array.isArray(kv) && kv.visible === false)) return null;
  const pos = Array.isArray(kv) ? kv : kv.pos; const dir = (Array.isArray(kv) ? undefined : kv.dir) ?? [1, 0, 0];
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...norm(dir)));
  return (
    <group position={pos} quaternion={q}>
      <mesh geometry={bladeGeo()} material={m.blade} position={[0.043, 0, -0.0009]} castShadow />
      <mesh position={[0, 0.001, 0]} material={m.handle} castShadow><boxGeometry args={[0.095, 0.02, 0.013]} /></mesh>
      <mesh position={[0.045, 0.001, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.steel}><cylinderGeometry args={[0.005, 0.005, 0.016, 10]} /></mesh>
    </group>
  );
};

// ------------------------------------------------------------------------------------------------ sound events (world frames)
const coilLand = (id: HolderId) => CUT[id] + (id === "self" ? 14 : 12); // the long piece slaps the grass
export const PROP_SFX: { f: number; kind: "burner" | "thud" | "jerk" | "snap" | "coil" | "fibre"; id?: string }[] = [
  ...BURNS.filter(([a]) => a >= 0).map(([a]) => ({ f: a, kind: "burner" as const })),
  ...BAGS.map((b, i) => ({ f: b.land, kind: "thud" as const, id: `bag${i}` })),
  ...[96, 170, 198, 371, 386, 394, 402, 419, 470].map((f) => ({ f, kind: "jerk" as const })),
  ...IDS.map((id) => ({ f: CUT[id], kind: "snap" as const, id })),
  ...IDS.map((id) => ({ f: coilLand(id), kind: "coil" as const, id })),
  ...POPS.map((f) => ({ f, kind: "fibre" as const })),
].sort((a, b) => a.f - b.f);
