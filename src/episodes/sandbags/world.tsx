// SOME PEOPLE ARE SANDBAGS. WORLD (world agent): night meadow, sky dome, cloud deck, lights, fog, post chain.
// Every component takes { t } (frame) and lives INSIDE an R3F scene; the integrator owns the camera and the canvas.
//   <WorldScene t flamePos/>  = <Sky/> <Clouds/> <Ground/> <Lights/> <Fog/>      (drop in once)
//   <Post t/>                 = EffectComposer: exposure bump -> bloom -> ACES -> grade night->gold + vignette + flash + grain
// Canvas needs: shadows (true), camera far >= 6000 (cloud sea / ground reach the horizon), near 0.1-0.2.
// Sky is drawn at the far plane through a shader (follows the camera), so `far` does not clip it.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, Effect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { alt, burner, CLOUD_Y, DROP, FLAME, GOLD, HOLDERS, BAGS, sm } from "./tl";

// ---------------------------------------------------------------- timeline helpers (exported for HUD / sound / integrator)
/** 0..1 sunrise (sky floods gold, sun disc rises), 556 -> 575 */
export const sunrise = (t: number) => sm(556, 575, t);
/** 0..1 strength of the faint gold goal-glow above the clouds (always a little; peaks 54-70 when YOU looks up) */
export const goalGlow = (t: number) => 0.45 + 0.55 * Math.min(sm(50, 60, t), 1 - sm(70, 90, t)) + 0.3 * sm(500, 548, t);
/** white flash 0..1 (post adds it on top): a short pop at the DROP (540) and a bigger one at the cloud punch (556) */
export const flashAt = (t: number) => {
  const pop = (at: number, peak: number, att: number, dec: number) => {
    const u = t - at; if (u < -att || u > dec * 6) return 0;
    return u < 0 ? peak * (1 + u / att) : peak * Math.exp(-u / dec);
  };
  return Math.min(1, pop(DROP, 0.45, 1, 3) + pop(556, 0.75, 2, 5));
};
/** exposure multiplier before tone mapping (bumps with the flashes, opens up with the sunrise) */
export const exposureAt = (t: number) => 1.3 - 0.25 * sunrise(t) + 0.6 * flashAt(t) + 0.15 * sunrise(t); // lead: +30% at night for phones
/** where the gold goal-glow sits in the sky (direction from the field, ~55 deg up, toward -z = away from a +z camera) */
export const GLOW_DIR = new THREE.Vector3(0, Math.sin(0.96), -Math.cos(0.96)).normalize();
/** moon direction (light comes FROM here): back-left, 25 deg up, ~17 deg left of a camera looking -z -> rim light on figures for a camera at +z */
export const MOON_DIR = new THREE.Vector3(-0.26, 0.42, -0.87).normalize();
/** sun direction at frame t: rises at the horizon behind-right (-z, +x) from -2 deg to +7 deg */
export const sunDir = (t: number) => {
  const el = THREE.MathUtils.degToRad(-2 + 9 * sm(552, 600, t)), az = 0.42;
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
};
export const flameDefault = (t: number): [number, number, number] => [0, alt(t) + 2.4, 0];

const C = (h: string) => new THREE.Color(h);
const mixC = (a: string, b: string, k: number) => C(a).lerp(C(b), k);
/** horizon colour shared by sky, clouds and fog so the ground melts into the sky */
export const horizonAt = (t: number) => mixC("#1b2433", "#ff9f4a", sunrise(t)).multiplyScalar(1 + 0.6 * sunrise(t));

// ---------------------------------------------------------------- GLSL noise
const NOISE = /* glsl */ `
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float hash13(vec3 p3){ p3 = fract(p3 * 0.1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash12(i), hash12(i+vec2(1,0)), f.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.7); a *= 0.5; } return s; }
`;

// ---------------------------------------------------------------- SKY
const skyVert = /* glsl */ `
varying vec3 vDir;
void main(){ vDir = position; vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 10.0, 1.0); gl_Position = p.xyww; }`;
const skyFrag = /* glsl */ `
${NOISE}
varying vec3 vDir;
uniform vec3 uHor, uMid, uZen, uMoonDir, uGlowDir, uSunDir, uGold;
uniform float uGlow, uRise, uTime, uStars;
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = h < 0.0 ? uHor * (1.0 + h * 0.6) : mix(mix(uHor, uMid, smoothstep(0.0, 0.18, h)), uZen, smoothstep(0.12, 0.75, h));
  // stars (3-D cell hash on the direction, fixed per cell; slow twinkle)
  if (h > 0.02 && uStars > 0.0) {
    vec3 q = d * 260.0; vec3 c = floor(q); float r = hash13(c);
    if (r > 0.985) {
      vec3 sp = c + 0.5 + (vec3(hash13(c + 7.1), hash13(c + 3.3), hash13(c + 5.9)) - 0.5) * 0.6;
      float dd = length(q - sp);
      float b = smoothstep(0.32, 0.0, dd) * (0.35 + 1.6 * pow(hash13(c + 1.7), 6.0)) * (0.8 + 0.2 * sin(uTime * 0.3 + r * 60.0));
      col += vec3(0.85, 0.9, 1.0) * b * uStars * smoothstep(0.02, 0.25, h);
    }
  }
  // moon: disc + soft halo
  float md = dot(d, uMoonDir);
  float disc = smoothstep(0.99975, 0.99982, md);
  float crater = 0.85 + 0.15 * vnoise((d.xy - uMoonDir.xy) * 900.0);
  col = mix(col, vec3(2.4, 2.5, 2.7) * crater, disc * uStars);
  col += vec3(0.25, 0.32, 0.45) * pow(max(md, 0.0), 900.0) * 0.6 * uStars + vec3(0.06, 0.08, 0.12) * pow(max(md, 0.0), 40.0) * uStars;
  // the GOAL: faint gold glow high up (behind the cloud deck)
  float g = max(dot(d, uGlowDir), 0.0);
  col += uGold * (pow(g, 160.0) * 0.9 + pow(g, 30.0) * 0.12 + pow(g, 8.0) * 0.025) * uGlow;
  // SUNRISE: sun disc at the horizon + rays + warm wash around it
  if (uRise > 0.0) {
    float sd = dot(d, uSunDir);
    float sun = smoothstep(0.99935, 0.99955, sd);
    vec3 sx = normalize(cross(uSunDir, vec3(0.0, 1.0, 0.0))), sy = cross(sx, uSunDir);
    float a = atan(dot(d, sy), dot(d, sx));
    float rays = pow(0.5 + 0.5 * sin(a * 23.0 + 2.0 * sin(a * 7.0) + uTime * 0.01), 5.0) * pow(max(sd, 0.0), 14.0);
    col += vec3(1.6, 0.9, 0.35) * (pow(max(sd, 0.0), 6.0) * 0.9 + pow(max(sd, 0.0), 60.0) * 1.6) * uRise;
    col += vec3(1.4, 0.85, 0.35) * rays * 0.9 * uRise;
    col = mix(col, vec3(14.0, 10.0, 5.5), sun * uRise);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export const Sky: React.FC<{ t: number }> = ({ t }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: skyVert, fragmentShader: skyFrag, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uHor: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uZen: { value: new THREE.Color() },
      uMoonDir: { value: MOON_DIR.clone() }, uGlowDir: { value: GLOW_DIR.clone() }, uSunDir: { value: new THREE.Vector3() },
      uGold: { value: C("#ffb04a") }, uGlow: { value: 0 }, uRise: { value: 0 }, uTime: { value: 0 }, uStars: { value: 1 },
    },
  }), []);
  const geo = useMemo(() => new THREE.SphereGeometry(1, 48, 24), []);
  const r = sunrise(t), u = mat.uniforms;
  u.uHor.value.copy(horizonAt(t));
  u.uMid.value.copy(mixC("#101827", "#e0703a", r)).multiplyScalar(1 + 0.3 * r);
  u.uZen.value.copy(mixC("#04060b", "#33456e", r));
  u.uSunDir.value.copy(sunDir(t));
  u.uGlow.value = goalGlow(t) * (1 - r);
  u.uRise.value = r; u.uTime.value = t; u.uStars.value = 1 - sm(556, 568, t);
  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={-1000} />;
};

// ---------------------------------------------------------------- CLOUDS (4 layered noise planes around CLOUD_Y)
const cloudVert = /* glsl */ `
varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const cloudFrag = /* glsl */ `
${NOISE}
varying vec3 vW;
uniform float uY, uSeed, uCov, uAlpha, uGlow, uRise, uHole, uTime;
uniform vec3 uHor, uGold, uMoonDir, uSunDir, uGlowXZ;
void main(){
  vec2 p = vW.xz;
  vec2 q = p * 0.0085 + vec2(uSeed * 3.7, uSeed * 1.9) + vec2(uTime * 0.0006, 0.0);
  float n = fbm(q) * 0.62 + fbm(q * 3.7 + 5.0) * 0.28 + vnoise(q * 13.0) * 0.1;
  vec3 toF = vW - cameraPosition; float dist = length(toF); vec3 vd = toF / dist;
  bool above = cameraPosition.y > uY; float rimDark = 1.0;
  float cov = above ? uCov - 0.14 : uCov;
  float dens = smoothstep(cov, cov + 0.2, n);
  // clear patch around the moon (only from below) so the moon always shows
  if (!above) dens *= 1.0 - smoothstep(0.985, 0.996, dot(vd, uMoonDir)) * 0.95;
  // the hole the balloon punched: around where the camera->field-centre ray crosses this layer (aerial looks down through it)
  if (above && uHole > 0.0) {
    vec2 hc = cameraPosition.xz * (uY / max(cameraPosition.y, 1.0));
    float hr = uHole * (0.55 + 0.45 * fbm(p * 0.05));
    float hd = length(p - hc); dens *= smoothstep(hr * 0.55, hr, hd);
    rimDark = 1.0 - 0.45 * (1.0 - smoothstep(hr, hr * 1.8, hd));
  }
  vec3 col;
  if (!above) {
    // night ceiling seen from below: near-black blue, thin parts glow gold toward the goal, silver edges near the moon
    float thin = 1.0 - smoothstep(0.0, 1.0, dens);
    float gl = exp(-length(p - uGlowXZ.xz) / 55.0);
    col = vec3(0.022, 0.028, 0.042) * (0.6 + 0.7 * n);
    col += uGold * uGlow * gl * (0.015 + 0.2 * thin * thin);
    col += vec3(0.35, 0.42, 0.55) * pow(max(dot(vd, uMoonDir), 0.0), 60.0) * thin * 0.8;
    col = mix(col, uHor * (0.9 + 0.8 * uRise), uRise * 0.85);
  } else {
    // sea of clouds from above: tops lit by the sun (gold) / moon (cool), valleys shaded
    float e = 0.02; float nx = fbm(q + vec2(e, 0.0)) - fbm(q - vec2(e, 0.0)); float nz = fbm(q + vec2(0.0, e)) - fbm(q - vec2(0.0, e));
    vec3 nrm = normalize(vec3(-nx * 30.0, 1.0, -nz * 30.0));
    vec3 sl = normalize(vec3(uSunDir.x, 0.35, uSunDir.z));
    float lit = clamp(dot(nrm, sl) * 0.9 + 0.15, 0.0, 1.0) * (0.3 + 0.85 * smoothstep(cov, cov + 0.45, n));
    vec3 top = mix(vec3(0.13, 0.15, 0.2), vec3(1.7, 1.02, 0.46), uRise);
    vec3 shade = mix(vec3(0.02, 0.025, 0.04), vec3(0.3, 0.15, 0.07), uRise);
    col = mix(shade, top, lit) * rimDark;
    col += vec3(1.5, 0.75, 0.28) * pow(max(dot(vd, uSunDir), 0.0), 6.0) * uRise * 0.9 * (0.4 + 0.6 * dens);
  }
  // aerial perspective + far fade into the horizon
  float far = smoothstep(above ? 900.0 : 400.0, above ? 3600.0 : 2400.0, length(toF.xz));
  col = mix(col, uHor, far * (above ? 0.9 : 0.6));
  float a = dens * (above ? 0.97 : uAlpha) * (1.0 - smoothstep(above ? 3000.0 : 1600.0, above ? 3900.0 : 3200.0, length(toF.xz)));
  gl_FragColor = vec4(col, a);
}`;

const LAYERS = [ // [height offset, seed, coverage threshold, alpha]
  [-7, 0.0, 0.46, 0.9], [-2, 1.3, 0.5, 0.85], [3, 2.7, 0.48, 0.85], [8, 4.1, 0.55, 0.75],
] as const;
/** cloud deck; `y` lets the integrator move the deck (default CLOUD_Y) */
export const Clouds: React.FC<{ t: number; y?: number }> = ({ t, y = CLOUD_Y }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(8000, 8000, 1, 1).rotateX(-Math.PI / 2), []);
  const mats = useMemo(() => LAYERS.map(([dy, seed, cov, a]) => new THREE.ShaderMaterial({
    vertexShader: cloudVert, fragmentShader: cloudFrag, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    uniforms: {
      uY: { value: 0 }, uSeed: { value: seed }, uCov: { value: cov }, uAlpha: { value: a }, uGlow: { value: 0 }, uRise: { value: 0 },
      uHole: { value: 0 }, uTime: { value: 0 }, uHor: { value: new THREE.Color() }, uGold: { value: C("#ffb04a") },
      uMoonDir: { value: MOON_DIR.clone() }, uSunDir: { value: new THREE.Vector3() }, uGlowXZ: { value: new THREE.Vector3() },
    },
  })), []);
  const hor = horizonAt(t), sd = sunDir(t), r = sunrise(t);
  const glowXZ = new THREE.Vector3(0, 0, -y / Math.tan(Math.asin(GLOW_DIR.y)));
  return (
    <group>
      {mats.map((m, i) => {
        const u = m.uniforms, yy = y + LAYERS[i][0];
        u.uY.value = yy; u.uGlow.value = goalGlow(t) * (1 - r); u.uRise.value = r; u.uTime.value = t;
        u.uHole.value = 34 * sm(552, 570, t); u.uHor.value.copy(hor); u.uSunDir.value.copy(sd); u.uGlowXZ.value.copy(glowXZ);
        return <mesh key={i} geometry={geo} material={m} position={[0, yy, 0]} renderOrder={-10 + i} frustumCulled={false} />;
      })}
    </group>
  );
};

// ---------------------------------------------------------------- GROUND
const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const hashN = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x: number, z: number) => {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hashN(ix, iz), b = hashN(ix + 1, iz), c = hashN(ix, iz + 1), d = hashN(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
};
const fbmJS = (x: number, z: number) => { let s = 0, a = 0.5; for (let i = 0; i < 4; i++) { s += a * vn(x, z); x = x * 2.03 + 17; z = z * 2.03 + 9; a *= 0.5; } return s; };
/** ground height (m): flat (0) within 30 m of the balloon, gentle swells further out */
export const groundH = (x: number, z: number) => {
  const r = Math.hypot(x, z); const k = THREE.MathUtils.smoothstep(r, 30, 260);
  return k * ((fbmJS(x * 0.004, z * 0.004) - 0.45) * 40 + Math.min(r, 1500) * 0.012);
};

const makeGrassTex = () => {
  const N = 512, cv = document.createElement("canvas"); cv.width = cv.height = N;
  const g = cv.getContext("2d")!; const R = rng(7);
  g.fillStyle = "#8a938b"; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 260; i++) { // soft patches
    const x = R() * N, y = R() * N, rr = 20 + R() * 70, l = R() < 0.5 ? 0 : 255; // light/dark patches
    const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(${l},${l},${l},0.05)`); gr.addColorStop(1, "rgba(0,0,0,0)");
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.save(); g.translate(ox, oy); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); g.restore(); }
  }
  for (let i = 0; i < 9000; i++) { // blade strokes
    const x = R() * N, y = R() * N, len = 3 + R() * 9, a = -Math.PI / 2 + (R() - 0.5) * 0.9, v = 90 + R() * 110;
    g.strokeStyle = `rgba(${v},${v + 8},${v},${0.35 + R() * 0.4})`; g.lineWidth = 0.6 + R() * 0.9;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
};

const useGround = () => useMemo(() => {
  // field mesh: radial-ish detail by using a big plane with many segments
  const S = 3000, SEG = 220;
  const geo = new THREE.PlaneGeometry(S, S, SEG, SEG).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, groundH(x, z));
    const m = 0.72 + 0.4 * fbmJS(x * 0.02 + 3, z * 0.02 + 8) - 0.12 * fbmJS(x * 0.003, z * 0.003);
    col[i * 3] = m * 0.96; col[i * 3 + 1] = m; col[i * 3 + 2] = m * 1.02;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const tex = makeGrassTex(); tex.repeat.set(S / 4, S / 4);
  const mat = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 1, metalness: 0, color: C("#d6ddd8") });
  // grass blades near the balloon
  const bladeGeo = new THREE.BufferGeometry();
  bladeGeo.setAttribute("position", new THREE.Float32BufferAttribute([-0.012, 0, 0, 0.012, 0, 0, 0.002, 1, 0], 3));
  bladeGeo.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0.3, 1, 0, 0.3, 1, 0, 0.6, 0.8], 3));
  const bladeMat = new THREE.MeshStandardMaterial({ color: C("#7d8a80"), roughness: 1, side: THREE.DoubleSide });
  const BN = 26000, blades = new THREE.InstancedMesh(bladeGeo, bladeMat, BN), R = rng(11), o = new THREE.Object3D(), bc = new THREE.Color();
  for (let i = 0; i < BN; i++) {
    let x = 0, z = 0;
    do { const rr = 13 * Math.sqrt(R()), a = R() * Math.PI * 2; x = Math.cos(a) * rr; z = Math.sin(a) * rr; } while (Math.abs(x) < 0.9 && Math.abs(z) < 0.9);
    o.position.set(x, 0, z); o.rotation.set((R() - 0.5) * 0.5, R() * Math.PI * 2, (R() - 0.5) * 0.5);
    const h = 0.07 + R() * 0.16; o.scale.set(1 + R(), h, 1); o.updateMatrix(); blades.setMatrixAt(i, o.matrix);
    const v = 0.55 + R() * 0.5; blades.setColorAt(i, bc.setRGB(v * 0.95, v, v * 0.95));
  }
  blades.receiveShadow = true; blades.frustumCulled = false;
  // tree line (dark silhouettes) 230-420 m out, and low hills further back
  const treeMat = new THREE.MeshStandardMaterial({ color: C("#0b0e12"), roughness: 1 });
  const coneGeo = new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0), ballGeo = new THREE.IcosahedronGeometry(1, 1).translate(0, 1.1, 0);
  const TN = 520, cones = new THREE.InstancedMesh(coneGeo, treeMat, TN), balls = new THREE.InstancedMesh(ballGeo, treeMat, TN);
  const RT = rng(5);
  for (let i = 0; i < TN; i++) {
    for (const [im, kind] of [[cones, 0], [balls, 1]] as const) {
      const a = RT() * Math.PI * 2, rr = 230 + RT() * 190 + 60 * Math.sin(a * 3); const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      const s = 6 + RT() * 10; o.position.set(x, groundH(x, z) - 0.5, z); o.rotation.set(0, RT() * 6, 0);
      if (kind === 0) o.scale.set(s * 0.32, s * 2.0, s * 0.32); else o.scale.set(s * 0.6, s * 0.75, s * 0.6);
      o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    }
  }
  const hillGeo = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const hillMat = new THREE.MeshStandardMaterial({ color: C("#0c1016"), roughness: 1 });
  const HN = 14, hills = new THREE.InstancedMesh(hillGeo, hillMat, HN), RH = rng(3);
  for (let i = 0; i < HN; i++) {
    const a = (i / HN) * Math.PI * 2 + RH() * 0.3, rr = 520 + RH() * 220; const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    o.position.set(x, groundH(x, z) - 4, z); o.rotation.set(0, RH() * 6, 0); o.scale.set(160 + RH() * 160, 28 + RH() * 40, 120 + RH() * 80); o.updateMatrix(); hills.setMatrixAt(i, o.matrix);
  }
  // fence behind the field (scale cue) + a few stones
  const woodMat = new THREE.MeshStandardMaterial({ color: C("#4a4640"), roughness: 0.95 });
  const postGeo = new THREE.BoxGeometry(0.1, 1.15, 0.1).translate(0, 0.575, 0), railGeo = new THREE.BoxGeometry(1, 0.07, 0.04);
  const PN = 16, posts = new THREE.InstancedMesh(postGeo, woodMat, PN), rails = new THREE.InstancedMesh(railGeo, woodMat, (PN - 1) * 2);
  const fz = -13, step = 2.6, x0 = -((PN - 1) * step) / 2, RF = rng(9);
  const tops: THREE.Vector3[] = [];
  for (let i = 0; i < PN; i++) {
    const x = x0 + i * step, z = fz + Math.sin(i * 0.7) * 0.3, lean = (RF() - 0.5) * 0.08;
    o.position.set(x, 0, z); o.rotation.set(lean, 0, (RF() - 0.5) * 0.08); o.scale.set(1, 1, 1); o.updateMatrix(); posts.setMatrixAt(i, o.matrix);
    tops.push(new THREE.Vector3(x, 0, z));
  }
  let k = 0;
  for (let i = 0; i < PN - 1; i++) for (const hy of [0.55, 0.95]) {
    const a = tops[i], b = tops[i + 1], mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
    o.position.set(mid.x, hy, mid.z + 0.06); o.rotation.set(0, -Math.atan2(b.z - a.z, b.x - a.x), (RF() - 0.5) * 0.04); o.scale.set(len, 1, 1); o.updateMatrix(); rails.setMatrixAt(k++, o.matrix);
  }
  const stoneMat = new THREE.MeshStandardMaterial({ color: C("#6d6f72"), roughness: 0.9, flatShading: true });
  const stoneGeo = new THREE.DodecahedronGeometry(1, 0);
  const avoid = [...Object.values(HOLDERS).map((h) => [h.x, h.z]), ...BAGS.map((b) => b.at)] as [number, number][];
  const stones = new THREE.InstancedMesh(stoneGeo, stoneMat, 7), RS = rng(21); let si = 0;
  while (si < 7) {
    const a = RS() * Math.PI * 2, rr = 6 + RS() * 7, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < 2.2) || (z < 0 && Math.abs(x) < 3 && z > -8)) continue;
    const s = 0.12 + RS() * 0.28; o.position.set(x, s * 0.25, z); o.rotation.set(RS() * 3, RS() * 3, RS() * 3); o.scale.set(s * 1.3, s * 0.7, s); o.updateMatrix(); stones.setMatrixAt(si++, o.matrix);
  }
  for (const m of [posts, rails, stones]) { m.castShadow = true; m.receiveShadow = true; }
  return { geo, mat, blades, cones, balls, hills, posts, rails, stones };
}, []);

export const Ground: React.FC<{ t: number }> = () => {
  const g = useGround();
  return (
    <group>
      <mesh geometry={g.geo} material={g.mat} receiveShadow />
      {[g.blades, g.cones, g.balls, g.hills, g.posts, g.rails, g.stones].map((m, i) => <primitive key={i} object={m} dispose={null} />)}
    </group>
  );
};

// ---------------------------------------------------------------- LIGHTS
/** flame light strength at frame t (candela-ish, decay 1.5): ~1 on the holders at full burn */
export const flameIntensity = (t: number) => 13 * burner(t);
export const Lights: React.FC<{ t: number; flamePos?: [number, number, number]; flameShadows?: boolean }> = ({ t, flamePos, flameShadows = true }) => {
  const fp = flamePos ?? flameDefault(t);
  const r = sunrise(t), sd = sunDir(t);
  const moon = useMemo(() => {
    const l = new THREE.DirectionalLight(C("#9fb3d9"), 0.6);
    l.castShadow = true; l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera; c.left = -11; c.right = 11; c.top = 11; c.bottom = -11; c.near = 1; c.far = 160;
    l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; l.shadow.radius = 4;
    l.position.copy(MOON_DIR).multiplyScalar(70); return l;
  }, []);
  const flame = useMemo(() => {
    const l = new THREE.PointLight(C(FLAME), 1, 0, 1.5);
    l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.camera.near = 0.2; l.shadow.camera.far = 40; l.shadow.bias = -0.002; l.shadow.radius = 6;
    return l;
  }, []);
  flame.position.set(...fp); flame.intensity = flameIntensity(t); flame.castShadow = flameShadows && fp[1] < 30;
  moon.intensity = 0.85 * (1 - 0.7 * r);
  // pool of light on the field after the balloon leaves (gold shaft through the punched cloud hole) - reads from the aerial
  const poolI = 2600 * sm(556, 580, t);
  return (
    <group>
      <primitive object={moon} dispose={null} />
      <primitive object={flame} dispose={null} />
      <hemisphereLight args={[mixC("#2c3c5c", "#ffb463", r), mixC("#07090c", "#3a2a22", r), 0.14 + 0.5 * r]} />
      {r > 0 && <directionalLight color={GOLD} intensity={3.2 * r} position={[sd.x * 1000, Math.max(sd.y, 0.04) * 1000 + alt(t), sd.z * 1000]} />}
      {poolI > 0 && <spotLight color="#ffd8a0" intensity={poolI} position={[0, 70, 0]} angle={0.17} penumbra={1} decay={2} distance={0} />}
    </group>
  );
};

// ---------------------------------------------------------------- FOG
/** FogExp2 night haze: distance falls off into the horizon colour; thinner from the climb on (aerial reads the field) */
export const fogDensityAt = (t: number) => THREE.MathUtils.lerp(0.0032, 0.0011, sm(548, 572, t));
export const Fog: React.FC<{ t: number }> = ({ t }) => {
  const { scene } = useThree();
  const fog = useMemo(() => new THREE.FogExp2(0x1b2433, 0.003), []);
  fog.color.copy(mixC("#1b2433", "#2a2420", sunrise(t))); fog.density = fogDensityAt(t);
  scene.fog = fog; scene.background = null;
  return null;
};

/** everything except the post chain */
export const WorldScene: React.FC<{ t: number; flamePos?: [number, number, number]; cloudY?: number }> = ({ t, flamePos, cloudY }) => (
  <>
    <Sky t={t} />
    <Clouds t={t} y={cloudY} />
    <Ground t={t} />
    <Lights t={t} flamePos={flamePos} />
    <Fog t={t} />
  </>
);

// ---------------------------------------------------------------- POST
const expoFrag = /* glsl */ `uniform float uExpo; void mainImage(const in vec4 c, const in vec2 uv, out vec4 o){ o = vec4(c.rgb * uExpo, c.a); }`;
class ExposureEffect extends Effect {
  constructor() { super("SBExposure", expoFrag, { blendFunction: BlendFunction.NORMAL, uniforms: new Map([["uExpo", new THREE.Uniform(1)]]) }); }
  set expo(v: number) { this.uniforms.get("uExpo")!.value = v; }
}
const gradeFrag = /* glsl */ `
uniform float uGold, uFlash, uSeed, uVig, uGrain;
uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float h3(ivec2 c, uint k) { return float(pcg(uint(c.x) + pcg(uint(c.y) + pcg(k)))) * (1.0 / 4294967295.0) - 0.5; }
void mainImage(const in vec4 ic, const in vec2 uv, out vec4 oc){
  vec3 c = pow(max(ic.rgb, 0.0), vec3(1.0 / 2.2));
  float y = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec3 night = mix(vec3(y), c, 0.9) + vec3(-0.008, 0.002, 0.022) * (1.0 - y) * smoothstep(0.0, 0.25, y);
  vec3 gold = mix(vec3(y), c, 1.12) + vec3(0.035, 0.012, -0.03) * y;
  c = mix(night, gold, uGold);
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);
  vec2 p = uv * 2.0 - 1.0; p.x *= 0.8;
  c *= 1.0 - uVig * smoothstep(0.45, 1.35, length(p));
  c = mix(c, vec3(1.0, 0.96, 0.88), uFlash);
  vec2 g = uv * resolution / (1.5 * resolution.y / 1920.0);
  ivec2 i = ivec2(floor(g)); vec2 f = fract(g); f = f * f * (3.0 - 2.0 * f);
  uint k = uint(uSeed + 0.5) * 2654435761u + 1013904223u;
  float n = mix(mix(h3(i, k), h3(i + ivec2(1, 0), k), f.x), mix(h3(i + ivec2(0, 1), k), h3(i + ivec2(1, 1), k), f.x), f.y);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(c + n * (uGrain / 0.2145) * (0.3 + 0.7 * clamp(4.0 * l * (1.0 - l), 0.0, 1.0)), 0.0);
  oc = vec4(pow(c, vec3(2.2)), ic.a);
}`;
class SBGradeEffect extends Effect {
  constructor() {
    super("SBGrade", gradeFrag, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map([["uGold", new THREE.Uniform(0)], ["uFlash", new THREE.Uniform(0)], ["uSeed", new THREE.Uniform(0)], ["uVig", new THREE.Uniform(0.35)], ["uGrain", new THREE.Uniform(0.018)]]),
    });
  }
  set(t: number) {
    const u = this.uniforms; u.get("uGold")!.value = sunrise(t); u.get("uFlash")!.value = flashAt(t); u.get("uSeed")!.value = t;
  }
}
/** post chain; `bloom` scales bloom intensity, `grain` = grain std (0 = off) */
export const Post: React.FC<{ t: number; bloom?: number; grain?: number; vignette?: number }> = ({ t, bloom = 1, grain = 0.018, vignette = 0.35 }) => {
  const fx = useMemo(() => {
    const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.7, luminanceThreshold: 0.95, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 7, radius: 0.7 });
    const mip = b.mipmapBlurPass; const setSize = mip.setSize.bind(mip);
    mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
    return { expo: new ExposureEffect(), bloom: b, tone: new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }), grade: new SBGradeEffect() };
  }, []);
  fx.expo.expo = exposureAt(t);
  fx.bloom.intensity = 0.7 * bloom * (1 + 0.6 * sunrise(t) + 0.8 * flashAt(t));
  fx.grade.set(t); fx.grade.uniforms.get("uGrain")!.value = grain; fx.grade.uniforms.get("uVig")!.value = vignette;
  return useMemo(() => (
    <EffectComposer multisampling={4}>
      <primitive object={fx.expo} dispose={null} />
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.grade} dispose={null} />
    </EffectComposer>
  ), [fx]);
};
