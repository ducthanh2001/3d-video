// THEY CUT HIS ROPES: the world (sky, far land, abyss, cliff, light, haze). Owner: world agent.
// Everything is a pure function of the frame t. Coordinates: world px of tl.ts (y down), unless marked SCREEN.
//
// DRAW ORDER (inside <Cam>, back to front):
//   <Sky t/>       (own parallax d=0.12, needs <Cam> context; fills any camera view between world y -3000..2400 at z >= 0.5)
//   <FarLand t/>   (own parallax: mountains d=0.18, far canyon wall d=0.45)
//   <Clouds t/>    (world, high thin clouds the balloon rises past: y -400 .. -2700)
//   <Abyss t/>     (world + one d=0.7 layer of rock pinnacles)
//   <Cliff t/>     (world: rock mass x <= EDGE_X, top at GROUND_Y)
//   <Haze t/>      (world: low mist rolling over the edge and through the chasm, behind the figures)
//   ...ropes, stakes, envelope, basket, YOU, THEM (other agents)...
//   <Light t/>     (world radial lights + screen-glued flash / washes via <Screen>; screen blend)
// then OUTSIDE <Cam> (SCREEN space, 1080x1920):
//   <Vignette t/>  <Grain t/>
import React from "react";
import { Screen, useCam } from "../../kit/camera";
import { clamp, hash, lerp, rng } from "../../kit/core";
import { Rays } from "../../kit/fx";
import { BASKET, EDGE_X, GROUND_Y, basketY, envelopeGlow, sm } from "./tl";

// ------------------------------------------------------------------ timing helpers (exported for sound / integrator)
/** the burner flash at the drop: 1 at 540, gone by 550 */
export const flashAt = (t: number) => (t < 540 || t > 550 ? 0 : Math.pow(1 - (t - 540) / 10, 2));
/** dawn 0..1: rises from 556, full at 610, stays to the end */
export const dawnAt = (t: number) => sm(556, 610, t);
/** orange balloon light on the world 0..1 (follows the envelope glow; a little calmer once high) */
export const floodAt = (t: number) => envelopeGlow(t) * (1 - 0.45 * sm(590, 650, t));

/** the camera framing every layer is aligned to (the locked stage shot) */
export const STAGE_CAM = { x: 780, y: 1000, z: 0.75 };

/** parallax group: moves at fraction d of the camera, lines up with the world at the stage framing */
const Depth: React.FC<{ d: number; children: React.ReactNode }> = ({ d, children }) => {
  const { cam } = useCam();
  const sEff = 1 + (cam.z - 1) * d, sc = sEff / cam.z;
  const tx = (cam.x - STAGE_CAM.x) * (1 - d), ty = (cam.y - STAGE_CAM.y) * (1 - d);
  return <g transform={`translate(${cam.x} ${cam.y}) scale(${sc}) translate(${-cam.x} ${-cam.y}) translate(${tx} ${ty})`}>{children}</g>;
};

// ------------------------------------------------------------------ SKY (parallax d = 0.12; local coords ~ screen-sized)
const HZ = 1200; // horizon line in sky-local px (hidden behind the ridges at the stage, glowing under the balloon high up)
type Star = { x: number; y: number; r: number; a: number; tw: number };
const STARS: Star[] = (() => {
  const r = rng(7), out: Star[] = [];
  const add = (x0: number, x1: number, y0: number, y1: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const x = lerp(x0, x1, r()), y = lerp(y0, y1, r()), big = Math.pow(r(), 5);
      out.push({ x, y, r: 0.9 + big * 2.6, a: 0.35 + r() * 0.65, tw: r() < 0.3 ? r() * 6 : -1 });
    }
  };
  add(-700, 2300, -2600, HZ - 60, 620);  // the whole sky
  add(780, 1420, 260, 1020, 190);         // extra dense behind the (unlit) envelope at the stage framing: the rewatch clue
  add(-200, 1800, 300, 900, 120);         // a faint milky band
  return out;
})();

export const Sky: React.FC<{ t: number }> = ({ t }) => {
  const dawn = dawnAt(t);
  const sunY = lerp(HZ + 60, HZ - 230, sm(556, 690, t));
  const starA = 1 - 0.75 * dawn;
  return (
    <Depth d={0.12}>
      <defs>
        <linearGradient id="crw-night" gradientUnits="userSpaceOnUse" x1="0" y1="-1600" x2="0" y2={HZ + 200}>
          <stop offset="0%" stopColor="#010207" /><stop offset="45%" stopColor="#040811" /><stop offset="75%" stopColor="#0a1122" />
          <stop offset="93%" stopColor="#141d35" /><stop offset="100%" stopColor="#1b2542" />
        </linearGradient>
        <linearGradient id="crw-dawn" gradientUnits="userSpaceOnUse" x1="0" y1="-1600" x2="0" y2={HZ + 260}>
          <stop offset="0%" stopColor="#0b1228" /><stop offset="38%" stopColor="#1d2445" /><stop offset="62%" stopColor="#3e3656" />
          <stop offset="78%" stopColor="#b06238" /><stop offset="90%" stopColor="#ff9e4e" /><stop offset="96%" stopColor="#ffd07e" />
          <stop offset="100%" stopColor="#ffe2a0" />
        </linearGradient>
        <radialGradient id="crw-sunglow"><stop offset="0%" stopColor="#fff0c4" stopOpacity={0.95} /><stop offset="18%" stopColor="#ffcf5a" stopOpacity={0.55} />
          <stop offset="55%" stopColor="#ff9a3e" stopOpacity={0.18} /><stop offset="100%" stopColor="#ff8a30" stopOpacity={0} /></radialGradient>
        <radialGradient id="crw-moonhalo"><stop offset="0%" stopColor="#dfe8ff" stopOpacity={0.5} /><stop offset="25%" stopColor="#a9bce6" stopOpacity={0.16} />
          <stop offset="100%" stopColor="#7d93c8" stopOpacity={0} /></radialGradient>
      </defs>
      <rect x={-2000} y={-3200} width={5200} height={7200} fill="url(#crw-night)" />
      {/* below the horizon: hazy deep blue, warms at dawn */}
      <rect x={-2000} y={HZ + 200} width={5200} height={3000} fill="#1b2542" />
      {dawn > 0 && <g opacity={dawn}>
        <rect x={-2000} y={-3200} width={5200} height={4660 + HZ} fill="url(#crw-dawn)" />
        <rect x={-2000} y={HZ + 260} width={5200} height={3000} fill="#ffe2a0" />
      </g>}
      {/* stars */}
      <g opacity={starA}>
        {STARS.map((s, i) => {
          const tw = s.tw < 0 ? 1 : 0.55 + 0.45 * Math.sin(t * 0.12 + s.tw + i);
          const fade = clamp((HZ - 40 - s.y) / 380); // thinner near the horizon haze
          return <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#ffffff" opacity={s.a * tw * fade} />;
        })}
      </g>
      {/* moon, upper left */}
      <g opacity={1 - 0.8 * dawn}>
        <circle cx={330} cy={250} r={330} fill="url(#crw-moonhalo)" />
        <circle cx={330} cy={250} r={44} fill="#eef1f6" />
        <circle cx={318} cy={244} r={9} fill="#000" opacity={0.07} /><circle cx={344} cy={262} r={6} fill="#000" opacity={0.07} /><circle cx={326} cy={268} r={4} fill="#000" opacity={0.06} />
      </g>
      {/* dawn: sun glow + rays rising behind the far ridges */}
      {dawn > 0 && <g opacity={dawn}>
        <ellipse cx={900} cy={HZ} rx={1500} ry={620} fill="url(#crw-sunglow)" opacity={0.75} />
        <Rays f={t} at={[900, sunY]} n={14} len={1900} a={0.35} color="#ffd890" speed={0.05} width={5} />
        <circle cx={900} cy={sunY} r={230} fill="url(#crw-sunglow)" />
        <circle cx={900} cy={sunY} r={62} fill="#fff1c8" />
      </g>}
    </Depth>
  );
};

// ------------------------------------------------------------------ FAR LAND
const ridge = (seed: number, x0: number, x1: number, y: number, amp: number, n: number) => {
  const r = rng(seed), pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const x = lerp(x0, x1, i / n);
    const h = 0.5 + 0.3 * Math.sin(i * 0.21 + seed) + 0.22 * Math.sin(i * 0.67 + seed * 2.1) + 0.12 * Math.abs(Math.sin(i * 1.9 + seed)) + 0.1 * (r() - 0.5);
    pts.push(`${i ? "L" : "M"}${x.toFixed(0)} ${(y - amp * Math.max(0.02, h)).toFixed(0)}`);
  }
  return pts.join(" ");
};
const RIDGE_FAR = ridge(11, -1600, 3200, 1040, 170, 120);
const RIDGE_NEAR = ridge(23, -1600, 3200, 1110, 120, 100);
// far canyon wall across the abyss: jagged top, a face that drops on its left (towards us)
const WALL = (() => {
  const r = rng(5), top: string[] = [];
  for (let i = 0; i <= 14; i++) top.push(`L${(1210 + i * 130).toFixed(0)} ${(1150 - 26 * r() - (i % 3 === 1 ? 30 : 0)).toFixed(0)}`);
  const face: string[] = [];
  for (let i = 0; i <= 18; i++) face.push(`L${(1180 - i * 9 + (r() - 0.5) * 30).toFixed(0)} ${(1170 + i * 110).toFixed(0)}`);
  return `M1180 1170 ${top.join(" ")} L3200 1150 L3200 3400 L1000 3400 ${face.reverse().join(" ")} Z`;
})();

export const FarLand: React.FC<{ t: number; d?: number }> = ({ t, d = 1 }) => {
  const dawn = dawnAt(t);
  return (
    <g>
      <Depth d={0.18 * d}>
        <defs>
          <linearGradient id="crw-mtfar" gradientUnits="userSpaceOnUse" x1="0" y1="850" x2="0" y2="1600">
            <stop offset="0%" stopColor="#172038" /><stop offset="100%" stopColor="#0c1224" />
          </linearGradient>
        </defs>
        <path d={`${RIDGE_FAR} L3200 3600 L-1600 3600 Z`} fill="url(#crw-mtfar)" />
        <path d={RIDGE_FAR} fill="none" stroke="#4a5c86" strokeWidth={2} opacity={0.3 * (1 - dawn)} />
        {dawn > 0 && <path d={`${RIDGE_FAR} L3200 3600 L-1600 3600 Z`} fill="#3c2a3a" opacity={0.6 * dawn} />}
        {dawn > 0 && <path d={RIDGE_FAR} fill="none" stroke="#ffc878" strokeWidth={2.5} opacity={0.7 * dawn} />}
        <path d={`${RIDGE_NEAR} L3200 3600 L-1600 3600 Z`} fill="#090d19" />
        <path d={RIDGE_NEAR} fill="none" stroke="#3a4a6e" strokeWidth={1.5} opacity={0.35 * (1 - dawn)} />
        {dawn > 0 && <path d={`${RIDGE_NEAR} L3200 3600 L-1600 3600 Z`} fill="#150f14" opacity={0.7 * dawn} />}
        {dawn > 0 && <path d={RIDGE_NEAR} fill="none" stroke="#ff9e50" strokeWidth={2} opacity={0.45 * dawn} />}
      </Depth>
      <Depth d={0.45 * d}>
        <defs>
          <linearGradient id="crw-wall" gradientUnits="userSpaceOnUse" x1="0" y1="1140" x2="0" y2="2100">
            <stop offset="0%" stopColor="#1b2438" /><stop offset="45%" stopColor="#111828" /><stop offset="100%" stopColor="#070a12" />
          </linearGradient>
        </defs>
        <path d={WALL} fill="url(#crw-wall)" />
        {/* strata on the far wall, very faint */}
        {Array.from({ length: 9 }, (_, i) => {
          const y = 1220 + i * 70 + hash(i) * 30;
          return <path key={i} d={`M${1180 - i * 4} ${y} L${1500 + hash(i + 3) * 900} ${y + 8 - hash(i + 9) * 20}`} stroke="#2a3550" strokeWidth={2} opacity={0.5 - i * 0.045} />;
        })}
        {/* moon rim on its top */}
        <path d={WALL.split(" L3200 1150")[0]} fill="none" stroke="#6a7ca6" strokeWidth={2} opacity={0.45} />
      </Depth>
    </g>
  );
};

// ------------------------------------------------------------------ CLOUDS (world): thin high clouds the balloon passes
const CLOUDS: { x: number; y: number; s: number; seed: number }[] = [
  { x: 1500, y: -380, s: 1.0, seed: 1 }, { x: 420, y: -820, s: 0.8, seed: 2 }, { x: 1250, y: -1350, s: 1.2, seed: 3 },
  { x: 2000, y: -1750, s: 0.9, seed: 4 }, { x: 600, y: -2150, s: 1.1, seed: 5 }, { x: 1550, y: -2700, s: 1.3, seed: 6 },
];
export const Clouds: React.FC<{ t: number }> = ({ t }) => {
  const dawn = dawnAt(t);
  return (
    <g>
      <defs>
        <radialGradient id="crw-cl"><stop offset="0%" stopColor="#8494b8" stopOpacity={0.22} /><stop offset="60%" stopColor="#6a7aa0" stopOpacity={0.08} /><stop offset="100%" stopColor="#6a7aa0" stopOpacity={0} /></radialGradient>
        <radialGradient id="crw-clg"><stop offset="0%" stopColor="#ffc47a" stopOpacity={0.38} /><stop offset="60%" stopColor="#ff9a4e" stopOpacity={0.12} /><stop offset="100%" stopColor="#ff9a4e" stopOpacity={0} /></radialGradient>
      </defs>
      {CLOUDS.map((c, i) => {
        const x = c.x + t * (0.25 + 0.1 * i);
        const puffs = [0, 1, 2, 3].map((k) => ({ dx: (hash(c.seed * 9 + k) - 0.5) * 700 * c.s, dy: (hash(c.seed * 5 + k) - 0.5) * 60 * c.s, rx: (260 + hash(c.seed + k) * 220) * c.s, ry: (40 + hash(c.seed * 3 + k) * 30) * c.s }));
        return (
          <g key={i}>
            {puffs.map((p, k) => <ellipse key={k} cx={x + p.dx} cy={c.y + p.dy} rx={p.rx} ry={p.ry} fill="url(#crw-cl)" />)}
            {dawn > 0 && puffs.map((p, k) => <ellipse key={`g${k}`} cx={x + p.dx} cy={c.y + p.dy + p.ry * 0.35} rx={p.rx * 0.95} ry={p.ry * 0.75} fill="url(#crw-clg)" opacity={dawn} />)}
          </g>
        );
      })}
    </g>
  );
};

// ------------------------------------------------------------------ ABYSS (world): the bottomless chasm right of the edge
const PINNACLES = [
  { x: 1020, top: 1560, w: 150 }, { x: 1390, top: 1700, w: 210 }, { x: 1720, top: 1500, w: 170 }, { x: 860, top: 1880, w: 120 },
];
const pinnaclePath = (p: { x: number; top: number; w: number }, i: number) => {
  const r = rng(40 + i), L: string[] = [], R: string[] = [];
  for (let k = 0; k <= 8; k++) {
    const y = p.top + k * 140, spread = p.w * (0.35 + k * 0.1);
    L.push(`L${(p.x - spread + (r() - 0.5) * 24).toFixed(0)} ${y}`); R.push(`L${(p.x + spread + (r() - 0.5) * 24).toFixed(0)} ${y}`);
  }
  return `M${p.x - p.w * 0.25} ${p.top - 20} L${p.x + p.w * 0.1} ${p.top - 46} L${p.x + p.w * 0.3} ${p.top - 12} ${R.join(" ")} ${L.reverse().join(" ")} Z`;
};
export const Abyss: React.FC<{ t: number }> = ({ t }) => {
  const drift = (k: number, sp: number) => Math.sin(t * sp + k) * 90 + t * 0.4;
  const bands = [
    { y: 1330, a: 0.2, rx: 900, ry: 70, k: 1 }, { y: 1480, a: 0.15, rx: 1100, ry: 90, k: 2 },
    { y: 1700, a: 0.11, rx: 1200, ry: 110, k: 3 }, { y: 1980, a: 0.07, rx: 1300, ry: 130, k: 4 },
  ];
  return (
    <g>
      <defs>
        <linearGradient id="crw-deep" gradientUnits="userSpaceOnUse" x1="0" y1="1150" x2="0" y2="2500">
          <stop offset="0%" stopColor="#05070d" stopOpacity={0} /><stop offset="22%" stopColor="#05070d" stopOpacity={0.35} />
          <stop offset="55%" stopColor="#020308" stopOpacity={0.82} /><stop offset="100%" stopColor="#000" stopOpacity={1} />
        </linearGradient>
        <linearGradient id="crw-pin" gradientUnits="userSpaceOnUse" x1="0" y1="1450" x2="0" y2="2300">
          <stop offset="0%" stopColor="#151c2c" /><stop offset="100%" stopColor="#05070b" />
        </linearGradient>
        <radialGradient id="crw-fog"><stop offset="0%" stopColor="#7b8cb0" stopOpacity={1} /><stop offset="55%" stopColor="#5d6d92" stopOpacity={0.4} /><stop offset="100%" stopColor="#5d6d92" stopOpacity={0} /></radialGradient>
      </defs>
      {/* cool glow in the upper chasm, right behind the edge: the face silhouette reads against it */}
      <ellipse cx={EDGE_X + 460} cy={1320} rx={820} ry={300} fill="url(#crw-fog)" opacity={0.4} />
      <ellipse cx={EDGE_X + 260} cy={1560} rx={520} ry={200} fill="url(#crw-fog)" opacity={0.16} />
      {/* deepest fog glow far down (very faint, so the dark has depth, not a flat black) */}
      <ellipse cx={1300 + drift(9, 0.006)} cy={2150} rx={1400} ry={160} fill="url(#crw-fog)" opacity={0.05} />
      {/* rock pinnacles rising out of the fog, half way down */}
      <Depth d={0.7}>
        {PINNACLES.map((p, i) => (
          <g key={i}>
            <path d={pinnaclePath(p, i)} fill="url(#crw-pin)" />
            <path d={`M${p.x - p.w * 0.25} ${p.top - 20} L${p.x + p.w * 0.1} ${p.top - 46} L${p.x + p.w * 0.3} ${p.top - 12}`} fill="none" stroke="#5a6b92" strokeWidth={2} opacity={0.4} />
          </g>
        ))}
      </Depth>
      {bands.map((b) => <ellipse key={b.k} cx={EDGE_X + 700 + drift(b.k, 0.01 + b.k * 0.002)} cy={b.y} rx={b.rx} ry={b.ry} fill="url(#crw-fog)" opacity={b.a} />)}
      <rect x={EDGE_X - 400} y={1150} width={5000} height={3000} fill="url(#crw-deep)" />
      <rect x={EDGE_X - 400} y={2500} width={5000} height={2000} fill="#000" />
    </g>
  );
};

// ------------------------------------------------------------------ CLIFF (world)
const FACE = (() => {
  const r = rng(3), pts: string[] = [`L${EDGE_X + 6} ${GROUND_Y + 6}`, `L${EDGE_X - 2} ${GROUND_Y + 34}`, `L${EDGE_X + 10} ${GROUND_Y + 70}`];
  for (let i = 1; i <= 34; i++) {
    const y = GROUND_Y + 70 + i * 70, x = EDGE_X + 6 - i * 3.5 + (r() - 0.5) * 46 + (i % 5 === 2 ? 22 : 0);
    pts.push(`L${x.toFixed(0)} ${y}`);
  }
  return pts;
})();
const TOP = (() => {
  const pts: string[] = [];
  for (let x = -2600; x < EDGE_X - 20; x += 60) pts.push(`L${x} ${(GROUND_Y + Math.sin(x * 0.013) * 1.5 + hash(x) * 2).toFixed(1)}`);
  pts.push(`L${EDGE_X - 10} ${GROUND_Y}`);
  return pts;
})();
const CLIFF_D = `M-2600 ${GROUND_Y} ${TOP.join(" ")} ${FACE.join(" ")} L-2600 ${GROUND_Y + 2600} Z`;
const FACE_EDGE = `M${EDGE_X - 10} ${GROUND_Y} ${FACE.join(" ")}`;
const TUFTS = (() => {
  const r = rng(77), out: { x: number; h: number; lean: number }[] = [];
  for (let x = -900; x < EDGE_X - 8; x += 16 + r() * 26) out.push({ x, h: 8 + r() * 16, lean: (r() - 0.5) * 8 });
  return out;
})();
const STONES = (() => {
  const r = rng(91), out: { x: number; rx: number; ry: number }[] = [];
  for (let i = 0; i < 22; i++) out.push({ x: -900 + r() * (EDGE_X + 880), rx: 4 + r() * 11, ry: 3 + r() * 5 });
  out.push({ x: EDGE_X - 18, rx: 9, ry: 6 }, { x: EDGE_X - 44, rx: 5, ry: 4 });
  return out;
})();
const CRACKS = (() => {
  const r = rng(13), out: string[] = [];
  for (let i = 0; i < 16; i++) {
    const y = GROUND_Y + 40 + i * 62 + r() * 30, x = EDGE_X - 10 - i * 2 - r() * 20, len = 60 + r() * 180;
    out.push(`M${x.toFixed(0)} ${y.toFixed(0)} L${(x - len * 0.5).toFixed(0)} ${(y + 10 + r() * 20).toFixed(0)} L${(x - len).toFixed(0)} ${(y + 4 + r() * 30).toFixed(0)}`);
  }
  return out;
})();

const LEDGES = (() => {
  const r = rng(29), out: string[] = [];
  for (let i = 0; i < 9; i++) {
    const y = GROUND_Y + 60 + i * 85 + r() * 30, x = EDGE_X - 4 - i * 3 + (r() - 0.5) * 20;
    out.push(`M${x.toFixed(0)} ${y.toFixed(0)} L${(x - 40 - r() * 60).toFixed(0)} ${(y + 6 + r() * 10).toFixed(0)}`);
  }
  return out;
})();
export const Cliff: React.FC<{ t: number }> = ({ t }) => {
  const sway = (k: number) => Math.sin(t * 0.06 + k * 0.7) * 1.6;
  return (
    <g>
      <defs>
        <linearGradient id="crw-rock" gradientUnits="userSpaceOnUse" x1="0" y1={GROUND_Y} x2="0" y2={GROUND_Y + 1300}>
          <stop offset="0%" stopColor="#0e121b" /><stop offset="25%" stopColor="#07090e" /><stop offset="100%" stopColor="#010102" />
        </linearGradient>
        {/* the face (towards the abyss, away from the moon) is darker: a horizontal shade near the edge */}
        <linearGradient id="crw-faceshade" gradientUnits="userSpaceOnUse" x1={EDGE_X - 260} y1="0" x2={EDGE_X + 20} y2="0">
          <stop offset="0%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.55} />
        </linearGradient>
        <linearGradient id="crw-rimfade" gradientUnits="userSpaceOnUse" x1="0" y1={GROUND_Y} x2="0" y2={GROUND_Y + 900}>
          <stop offset="0%" stopColor="#b4c4e6" stopOpacity={0.95} /><stop offset="40%" stopColor="#7d90ba" stopOpacity={0.45} /><stop offset="100%" stopColor="#6d80aa" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="crw-topsoil" gradientUnits="userSpaceOnUse" x1="0" y1={GROUND_Y} x2="0" y2={GROUND_Y + 40}>
          <stop offset="0%" stopColor="#3a4560" /><stop offset="100%" stopColor="#1a202c" stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={CLIFF_D} fill="url(#crw-rock)" />
      <path d={CLIFF_D} fill="url(#crw-faceshade)" />
      {/* strata + cracks near the face */}
      <g stroke="#2b3447" strokeWidth={2.5} fill="none" opacity={0.7}>{CRACKS.map((d, i) => <path key={i} d={d} opacity={1 - i / 17} />)}</g>
      {/* soil band under the surface */}
      <rect x={-2600} y={GROUND_Y} width={EDGE_X + 2590} height={40} fill="url(#crw-topsoil)" />
      {/* lit ledges on the face just under the edge */}
      <g stroke="#55668e" strokeWidth={2} fill="none" opacity={0.55}>{LEDGES.map((d, i) => <path key={i} d={d} opacity={1 - i / LEDGES.length} />)}</g>
      {/* moon rim: top surface line + the edge face fading into the dark */}
      <path d={`M-2600 ${GROUND_Y} ${TOP.join(" ")}`} fill="none" stroke="#a9bbe0" strokeWidth={3} opacity={0.75} />
      <path d={FACE_EDGE} fill="none" stroke="url(#crw-rimfade)" strokeWidth={3} />
      {/* stones */}
      {STONES.map((s, i) => <g key={i}>
        <ellipse cx={s.x} cy={GROUND_Y - s.ry * 0.6} rx={s.rx} ry={s.ry} fill="#262d3c" />
        <path d={`M${s.x - s.rx * 0.7} ${GROUND_Y - s.ry * 1.2} Q${s.x} ${GROUND_Y - s.ry * 1.75} ${s.x + s.rx * 0.5} ${GROUND_Y - s.ry * 1.3}`} stroke="#8a9cc4" strokeWidth={1.4} fill="none" opacity={0.6} />
      </g>)}
      {/* grass tufts (cool grey, moonlit tips) */}
      <g stroke="#53607a" strokeWidth={2} strokeLinecap="round" fill="none">
        {TUFTS.map((g, i) => {
          const b = g.x, top = GROUND_Y - g.h, l = g.lean + sway(i);
          return <path key={i} d={`M${b - 5} ${GROUND_Y} Q${b - 6} ${top + 6} ${b - 9 + l} ${top + 3} M${b} ${GROUND_Y} Q${b} ${top} ${b + l} ${top - 3} M${b + 5} ${GROUND_Y} Q${b + 6} ${top + 7} ${b + 9 + l} ${top + 5}`} />;
        })}
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ HAZE (world): low mist at the edge level, behind the figures
export const Haze: React.FC<{ t: number }> = ({ t }) => {
  const m = [
    { x: 900, y: 1215, rx: 700, ry: 46, a: 0.16, sp: 0.5 }, { x: 1600, y: 1260, rx: 900, ry: 60, a: 0.13, sp: 0.35 },
    { x: 200, y: 1150, rx: 800, ry: 70, a: 0.07, sp: 0.25 }, { x: 1300, y: 1120, rx: 1000, ry: 80, a: 0.06, sp: 0.2 },
  ];
  return (
    <g>
      <defs><radialGradient id="crw-mist"><stop offset="0%" stopColor="#8fa0c4" stopOpacity={1} /><stop offset="60%" stopColor="#7586ac" stopOpacity={0.35} /><stop offset="100%" stopColor="#7586ac" stopOpacity={0} /></radialGradient></defs>
      {m.map((b, i) => <ellipse key={i} cx={b.x + ((t * b.sp + i * 400) % 1400) - 300} cy={b.y + Math.sin(t * 0.02 + i) * 8} rx={b.rx} ry={b.ry} fill="url(#crw-mist)" opacity={b.a * (1 - 0.5 * envelopeGlow(t))} />)}
    </g>
  );
};

// ------------------------------------------------------------------ LIGHT (world + screen-glued overlays, screen blend)
export const Light: React.FC<{ t: number }> = ({ t }) => {
  const fl = floodAt(t), flash = flashAt(t), dawn = dawnAt(t);
  const moon = 1 - 0.7 * envelopeGlow(t);
  const bx = BASKET.x, by = basketY(t) - 400;
  return (
    <g>
      <defs>
        <radialGradient id="crw-flood" cx={bx} cy={by} r={1700} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffd690" stopOpacity={0.95} /><stop offset="12%" stopColor="#ffa640" stopOpacity={0.7} />
          <stop offset="32%" stopColor="#ff7a10" stopOpacity={0.24} /><stop offset="62%" stopColor="#ff6a00" stopOpacity={0.05} /><stop offset="100%" stopColor="#ff6a10" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="crw-graze"><stop offset="0%" stopColor="#ff9a2e" stopOpacity={0.35} /><stop offset="60%" stopColor="#ff8a20" stopOpacity={0.12} /><stop offset="100%" stopColor="#ff8a20" stopOpacity={0} /></radialGradient>
        <linearGradient id="crw-moonwash" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7f98d0" stopOpacity={0.2} /><stop offset="55%" stopColor="#3e5080" stopOpacity={0.05} /><stop offset="100%" stopColor="#000" stopOpacity={0} />
        </linearGradient>
        <radialGradient id="crw-dawnwash" cx="0.75" cy="0.72" r="0.9">
          <stop offset="0%" stopColor="#ffc060" stopOpacity={0.26} /><stop offset="45%" stopColor="#ff9a40" stopOpacity={0.16} /><stop offset="100%" stopColor="#ff9a40" stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* cool moon wash from the upper left (screen-glued) */}
      <g style={{ mixBlendMode: "screen" }} opacity={moon}><Screen><rect x={0} y={0} width={1080} height={1920} fill="url(#crw-moonwash)" /></Screen></g>
      {/* the burner's orange flood, centred on the envelope, follows the rise */}
      {fl > 0 && <g style={{ mixBlendMode: "screen" }} opacity={fl}>
        <circle cx={bx} cy={by} r={1700} fill="url(#crw-flood)" />
        {/* warm graze along the cliff top + the cutters' side */}
        <ellipse cx={EDGE_X - 180} cy={GROUND_Y - 140} rx={640} ry={300} fill="url(#crw-graze)" opacity={clamp((GROUND_Y + 300 - by) / 900)} />
      </g>}
      {/* gold dawn from the lower right (screen-glued) */}
      {dawn > 0 && <g style={{ mixBlendMode: "screen" }} opacity={dawn}><Screen><rect x={0} y={0} width={1080} height={1920} fill="url(#crw-dawnwash)" /></Screen></g>}
      {/* the flash at the drop */}
      {flash > 0 && <g style={{ mixBlendMode: "screen" }} opacity={0.5 * flash}><Screen><rect x={0} y={0} width={1080} height={1920} fill="#ffe3b8" /></Screen></g>}
    </g>
  );
};

// ------------------------------------------------------------------ SCREEN-space finishing (outside <Cam>)
/** SCREEN space. Dark edges; a little lighter after the dawn. */
export const Vignette: React.FC<{ t?: number }> = ({ t = 0 }) => (
  <g>
    <defs><radialGradient id="crw-vig" cx="50%" cy="46%" r="72%"><stop offset="52%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.8} /></radialGradient></defs>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#crw-vig)" opacity={1 - 0.35 * dawnAt(t)} />
  </g>
);
/** SCREEN space. Film grain, new noise every frame (9-frame cycle). */
export const Grain: React.FC<{ t: number; a?: number }> = ({ t, a = 0.06 }) => (
  <g opacity={a}>
    <filter id={`crw-grain-${t % 9}`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={t % 9} /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.6 -0.55" /></filter>
    <rect x={0} y={0} width={1080} height={1920} filter={`url(#crw-grain-${t % 9})`} style={{ mixBlendMode: "overlay" }} />
  </g>
);

/** everything in one go (convenience for previews): back layers, then `children` (props + figures), then the light */
export const WorldStack: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => (
  <>
    <Sky t={t} /><FarLand t={t} /><Clouds t={t} /><Abyss t={t} /><Cliff t={t} /><Haze t={t} />
    {children}
    <Light t={t} />
  </>
);
