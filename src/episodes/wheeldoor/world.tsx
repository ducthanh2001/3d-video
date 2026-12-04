// THE DOOR WAS NEVER LOCKED: the world (night sky, factory yard platform, the gap, the hill path, light, haze). Owner: world agent.
// Everything is a pure function of the frame t. Coordinates: world px of tl.ts (x right, y down), unless marked SCREEN.
//
// DRAW ORDER (inside <Cam>, back to front):
//   <Sky t/>    own parallax layers (needs <Cam> context): night gradient + stars + moon, the faint gold "outside" glow (from 225),
//               the DAWN sun + rays (545..), far hills (d .25) and the dark factory skyline on the left (d .45)
//   <Gap t/>    world: the black void under the platform + the 1 m drop EDGE_X..GAP_END_X with haze (deep, risky)
//   <Yard t/>   world: chain-link fence + pipes behind the platform, two floodlight poles (lamp heads over the 4 wheels),
//               warm tower spill on the backdrop/floor (x towerPower), the steel platform x -4400..EDGE_X (top PLATFORM_Y)
//   <Hill t/>   world: the ground beyond the gap following pathY, cliff face into the gap, dirt path + tufts + stones,
//               cold before 545, gold path from the dawn (the light rolls DOWN the path to meet him by ~592)
//   ...tower, wheels, cables, coin, workshop (props) ... figures (you / others) ...
//   <Haze t/>   world: low drifting mist over the platform + gap (put it before the figures or after, both work)
//   <Light t/>  world + screen-glued overlays (screen / multiply blends): cold lamp cones, warm tower spill, dawn wash 540-600,
//               the left half going cold blue after 600
// then OUTSIDE <Cam> (SCREEN space, 1080x1920):
//   <Vignette t/>  <Grain t/>
import React from "react";
import { Screen, useCam } from "../../kit/camera";
import { clamp, lerp, rng } from "../../kit/core";
import { Rays } from "../../kit/fx";
import { EDGE_X, GAP_END_X, PLATFORM_Y, TOWER, WHEELS, WORKSHOP, pathY, sm, towerPower } from "./tl";

// ------------------------------------------------------------------ timing helpers (exported for sound / integrator)
/** the faint gold glow over the hill (the outside calling): 0 before 215, full by 255 */
export const callAt = (t: number) => sm(215, 255, t);
/** DAWN 0..1: from 545, full gold by 600 (sun keeps rising to ~660) */
export const dawnAt = (t: number) => sm(545, 600, t);
/** the factory side going cold as the tower dies: 0 before 600, full by 620 */
export const coldAt = (t: number) => sm(600, 620, t);
/** how far down the path the dawn light has rolled (world x of its front): hilltop -> gap by 592 */
export const pathLightX = (t: number) => lerp(WORKSHOP.x + 500, GAP_END_X - 80, sm(548, 592, t));

/** the camera framing every parallax layer is aligned to (the locked stage shot) */
export const STAGE_CAM = { x: -300, y: 1000, z: 0.5 };

/** parallax group: moves at fraction d of the camera, lines up with the world at STAGE_CAM */
const Depth: React.FC<{ d: number; children: React.ReactNode }> = ({ d, children }) => {
  const { cam } = useCam();
  const sEff = 1 + (cam.z - 1) * d, sc = sEff / cam.z;
  const tx = (cam.x - STAGE_CAM.x) * (1 - d), ty = (cam.y - STAGE_CAM.y) * (1 - d);
  return <g transform={`translate(${cam.x} ${cam.y}) scale(${sc}) translate(${-cam.x} ${-cam.y}) translate(${tx} ${ty})`}>{children}</g>;
};

/** hill top line beyond the path: pathY up to the crest just past the workshop, then gently down */
const CREST = WORKSHOP.x + 160;
export const hillY = (x: number) => (x <= CREST ? pathY(Math.max(GAP_END_X, x)) : pathY(CREST) + Math.pow((x - CREST) / 600, 2) * 140);

// ------------------------------------------------------------------ SKY (parallax d = 0.12; local coords ~ screen sized)
const SUN_X = 270; // sky-local: appears behind the hill toward the workshop in the door / outside / aerial shots
type Star = { x: number; y: number; r: number; a: number; tw: number };
const STARS: Star[] = (() => {
  const r = rng(17), out: Star[] = [];
  for (let i = 0; i < 300; i++) {
    const big = Math.pow(r(), 5);
    out.push({ x: lerp(-1500, 1300, r()), y: lerp(-500, 1150, r()), r: 0.9 + big * 2.4, a: 0.25 + r() * 0.6, tw: r() < 0.3 ? r() * 6 : -1 });
  }
  return out;
})();
const ridge = (seed: number, x0: number, x1: number, y: number, amp: number, n: number, rise = 0) => {
  const r = rng(seed), pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = lerp(x0, x1, u);
    const h = 0.5 + 0.3 * Math.sin(i * 0.23 + seed) + 0.2 * Math.sin(i * 0.71 + seed * 2.1) + 0.1 * (r() - 0.5);
    pts.push(`${i ? "L" : "M"}${x.toFixed(0)} ${(y - amp * Math.max(0.05, h) - rise * u).toFixed(0)}`);
  }
  return pts.join(" ");
};
const FAR_HILLS = ridge(31, -2600, 2600, 1150, 110, 80, 90);
// dark factory skyline (d .45 local), left of local x ~ -160: blocks, chimneys, tanks, a pipe rack
const SKYLINE = (() => {
  const r = rng(53), shapes: { d: string; lit?: [number, number][] }[] = [];
  let x = -2900;
  while (x < -200) {
    const w = 120 + r() * 260, top = 1000 + r() * 160, kind = r();
    if (kind < 0.22) { // chimney
      const cw = 36 + r() * 30, ch = 1000 - 260 - r() * 260;
      shapes.push({ d: `M${x} ${top} L${x + w} ${top} L${x + w} 2700 L${x} 2700 Z M${x + w * 0.4} ${ch} L${x + w * 0.4 + cw} ${ch} L${x + w * 0.4 + cw + 10} ${top} L${x + w * 0.4 - 10} ${top} Z` });
    } else if (kind < 0.4) { // tank (dome)
      shapes.push({ d: `M${x} 2700 L${x} ${top - 20} Q${x + w / 2} ${top - 130} ${x + w} ${top - 20} L${x + w} 2700 Z` });
    } else { // block with a saw roof
      const n = 2 + Math.floor(r() * 3), sw = w / n, pts = [`M${x} 2700`, `L${x} ${top}`];
      for (let k = 0; k < n; k++) pts.push(`L${x + k * sw + sw * 0.75} ${top - 46}`, `L${x + (k + 1) * sw} ${top}`);
      pts.push(`L${x + w} 2700 Z`);
      const lit: [number, number][] = r() < 0.5 ? [[x + w * (0.2 + r() * 0.5), top + 40 + r() * 90]] : [];
      shapes.push({ d: pts.join(" "), lit });
    }
    x += w + r() * 40;
  }
  return shapes;
})();

export const Sky: React.FC<{ t: number }> = ({ t }) => {
  const call = callAt(t), dawn = dawnAt(t);
  const sunY = lerp(1010, 640, sm(545, 665, t));
  const starA = 1 - 0.8 * dawn;
  return (
    <g>
      <Depth d={0.12}>
        <defs>
          <linearGradient id="wdw-night" gradientUnits="userSpaceOnUse" x1="0" y1="-900" x2="0" y2="1250">
            <stop offset="0%" stopColor="#010207" /><stop offset="50%" stopColor="#050912" /><stop offset="82%" stopColor="#0c1324" /><stop offset="100%" stopColor="#151d33" />
          </linearGradient>
          <radialGradient id="wdw-call" gradientUnits="userSpaceOnUse" cx={SUN_X + 80} cy={1080} r={900}>
            <stop offset="0%" stopColor="#ffcf5a" stopOpacity={0.55} /><stop offset="30%" stopColor="#e09a3a" stopOpacity={0.2} /><stop offset="100%" stopColor="#c07a30" stopOpacity={0} />
          </radialGradient>
          <linearGradient id="wdw-dawn" gradientUnits="userSpaceOnUse" x1="0" y1="-900" x2="0" y2="1200">
            <stop offset="0%" stopColor="#0d1430" /><stop offset="40%" stopColor="#2a2a4c" /><stop offset="66%" stopColor="#8a5240" />
            <stop offset="84%" stopColor="#ff9e4e" /><stop offset="94%" stopColor="#ffd07e" /><stop offset="100%" stopColor="#ffe6aa" />
          </linearGradient>
          {/* the dawn sky is gold on the RIGHT, still night on the far left */}
          <linearGradient id="wdw-dawnmask-g" gradientUnits="userSpaceOnUse" x1="-1100" y1="0" x2="200" y2="0">
            <stop offset="0%" stopColor="#fff" stopOpacity={0.15} /><stop offset="100%" stopColor="#fff" stopOpacity={1} />
          </linearGradient>
          <mask id="wdw-dawnmask" maskUnits="userSpaceOnUse" x="-3000" y="-2000" width="6000" height="5000"><rect x={-3000} y={-2000} width={6000} height={5000} fill="url(#wdw-dawnmask-g)" /></mask>
          <radialGradient id="wdw-sunglow"><stop offset="0%" stopColor="#fff0c4" stopOpacity={0.95} /><stop offset="18%" stopColor="#ffcf5a" stopOpacity={0.55} />
            <stop offset="55%" stopColor="#ff9a3e" stopOpacity={0.18} /><stop offset="100%" stopColor="#ff8a30" stopOpacity={0} /></radialGradient>
          <radialGradient id="wdw-moonhalo"><stop offset="0%" stopColor="#dfe8ff" stopOpacity={0.45} /><stop offset="25%" stopColor="#a9bce6" stopOpacity={0.13} /><stop offset="100%" stopColor="#7d93c8" stopOpacity={0} /></radialGradient>
        </defs>
        <rect x={-3000} y={-2600} width={6000} height={6400} fill="url(#wdw-night)" />
        {dawn > 0 && <g opacity={dawn} mask="url(#wdw-dawnmask)"><rect x={-3000} y={-2600} width={6000} height={6400} fill="url(#wdw-dawn)" /></g>}
        <g opacity={starA}>
          {STARS.map((s, i) => {
            const tw = s.tw < 0 ? 1 : 0.55 + 0.45 * Math.sin(t * 0.12 + s.tw + i);
            return <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.a * tw * clamp((1120 - s.y) / 420)} />;
          })}
        </g>
        {/* moon, upper left (over the factory) */}
        <g opacity={1 - 0.7 * dawn}>
          <circle cx={-820} cy={160} r={300} fill="url(#wdw-moonhalo)" />
          <circle cx={-820} cy={160} r={34} fill="#e8ecf3" />
          <circle cx={-830} cy={154} r={7} fill="#000" opacity={0.07} /><circle cx={-808} cy={170} r={5} fill="#000" opacity={0.07} />
        </g>
        {/* the outside calling: faint gold behind the hill (from 225) */}
        {call > 0 && <rect x={-900} y={0} width={2400} height={1800} fill="url(#wdw-call)" opacity={call * (1 - 0.5 * dawn)} />}
        {/* DAWN: the sun rises over the hill with rays */}
        {dawn > 0 && <g opacity={dawn}>
          <ellipse cx={SUN_X} cy={1060} rx={1300} ry={560} fill="url(#wdw-sunglow)" opacity={0.8} />
          <Rays f={t} at={[SUN_X, sunY]} n={14} len={1700} a={0.4} color="#ffd890" speed={0.05} width={5} />
          <circle cx={SUN_X} cy={sunY} r={240} fill="url(#wdw-sunglow)" />
          <circle cx={SUN_X} cy={sunY} r={58} fill="#fff3cc" />
        </g>}
      </Depth>
      {/* far hills (right side climbs a little) */}
      <Depth d={0.25}>
        <path d={`${FAR_HILLS} L2600 3200 L-2600 3200 Z`} fill="#0a0f1c" />
        <path d={FAR_HILLS} fill="none" stroke="#3c4c72" strokeWidth={2} opacity={0.35 * (1 - dawn)} />
        {dawn > 0 && <path d={`${FAR_HILLS} L2600 3200 L-2600 3200 Z`} fill="#2a1c22" opacity={0.55 * dawn} />}
        {dawn > 0 && <path d={FAR_HILLS} fill="none" stroke="#ffc070" strokeWidth={3} opacity={0.75 * dawn} />}
      </Depth>
      {/* the factory skyline behind the yard (left), a few dim windows, warm haze near the tower */}
      <Depth d={0.45}>
        <defs>
          <linearGradient id="wdw-sky-ind" gradientUnits="userSpaceOnUse" x1="0" y1="700" x2="0" y2="1500">
            <stop offset="0%" stopColor="#0d1220" /><stop offset="100%" stopColor="#06080e" />
          </linearGradient>
        </defs>
        {SKYLINE.map((s, i) => <path key={i} d={s.d} fill="url(#wdw-sky-ind)" />)}
        {SKYLINE.map((s, i) => (s.lit ?? []).map(([x, y], k) => <rect key={`${i}${k}`} x={x} y={y} width={18} height={12} fill="#c8d4ea" opacity={0.18 + 0.1 * Math.sin(t * 0.05 + i)} />))}
        {/* horizon haze band */}
        <rect x={-3200} y={1080} width={6400} height={260} fill="#2a3450" opacity={0.18} />
      </Depth>
    </g>
  );
};

// ------------------------------------------------------------------ GAP (world): the void under the platform + the 1 m drop
export const Gap: React.FC<{ t: number }> = ({ t }) => {
  const dawn = dawnAt(t);
  const drift = (k: number) => Math.sin(t * 0.012 + k) * 30 + ((t * 0.5) % 60);
  return (
    <g>
      <defs>
        <linearGradient id="wdw-void" gradientUnits="userSpaceOnUse" x1="0" y1={PLATFORM_Y} x2="0" y2={PLATFORM_Y + 1100}>
          <stop offset="0%" stopColor="#030408" /><stop offset="35%" stopColor="#010204" /><stop offset="100%" stopColor="#000" />
        </linearGradient>
        <radialGradient id="wdw-gapfog"><stop offset="0%" stopColor="#7a8ab0" stopOpacity={1} /><stop offset="55%" stopColor="#5a6a90" stopOpacity={0.35} /><stop offset="100%" stopColor="#5a6a90" stopOpacity={0} /></radialGradient>
      </defs>
      <rect x={-4600} y={PLATFORM_Y - 40} width={9600} height={5200} fill="url(#wdw-void)" />
      {/* haze sitting inside the drop: a faint cool glow so it reads as DEEP, not a flat black slot */}
      {[{ y: PLATFORM_Y + 160, a: 0.26, rx: 240, ry: 55 }, { y: PLATFORM_Y + 420, a: 0.17, rx: 300, ry: 80 }, { y: PLATFORM_Y + 800, a: 0.1, rx: 360, ry: 110 }].map((b, i) => (
        <ellipse key={i} cx={(EDGE_X + GAP_END_X) / 2 + drift(i) - 30} cy={b.y} rx={b.rx} ry={b.ry} fill="url(#wdw-gapfog)" opacity={b.a * (1 - 0.4 * dawn)} />
      ))}
    </g>
  );
};

// ------------------------------------------------------------------ YARD (world)
const PX0 = -4400; // platform left end (off any camera)
const FENCE_TOP = PLATFORM_Y - 250, FENCE_BASE = PLATFORM_Y - 48;
const POLES = [-1200, 0]; // floodlight poles; arms reach over the wheels (lamp heads at the WHEELS x)
export const LAMP_Y = 330;
const PLATE_W = 320;
const plates = (() => {
  const out: number[] = [];
  for (let x = PX0; x < EDGE_X; x += PLATE_W) out.push(x);
  return out;
})();
const towerCx = (TOWER.x0 + TOWER.x1) / 2;

export const Yard: React.FC<{ t: number }> = ({ t }) => {
  const tp = towerPower(t);
  const cold = coldAt(t);
  const P = PLATFORM_Y;
  return (
    <g>
      <defs>
        <pattern id="wdw-chain" patternUnits="userSpaceOnUse" width={26} height={26}>
          <path d="M0 13 L13 0 L26 13 L13 26 Z" fill="none" stroke="#5a6680" strokeWidth={1.6} />
        </pattern>
        <linearGradient id="wdw-face" gradientUnits="userSpaceOnUse" x1="0" y1={P} x2="0" y2={P + 140}>
          <stop offset="0%" stopColor="#2c3446" /><stop offset="100%" stopColor="#131823" />
        </linearGradient>
        <linearGradient id="wdw-floor" gradientUnits="userSpaceOnUse" x1="0" y1={P - 52} x2="0" y2={P}>
          <stop offset="0%" stopColor="#151a26" /><stop offset="100%" stopColor="#2a3244" />
        </linearGradient>
        <linearGradient id="wdw-fencefade" gradientUnits="userSpaceOnUse" x1="0" y1={FENCE_TOP} x2="0" y2={FENCE_BASE}>
          <stop offset="0%" stopColor="#fff" stopOpacity={0.35} /><stop offset="100%" stopColor="#fff" stopOpacity={0.8} />
        </linearGradient>
        <mask id="wdw-fencemask" maskUnits="userSpaceOnUse" x={PX0} y={FENCE_TOP} width={EDGE_X - PX0} height={FENCE_BASE - FENCE_TOP}>
          <rect x={PX0} y={FENCE_TOP} width={EDGE_X - PX0} height={FENCE_BASE - FENCE_TOP} fill="url(#wdw-fencefade)" />
        </mask>
        <radialGradient id="wdw-warm"><stop offset="0%" stopColor="#ffb760" stopOpacity={0.5} /><stop offset="40%" stopColor="#ff9a40" stopOpacity={0.16} /><stop offset="100%" stopColor="#ff8a30" stopOpacity={0} /></radialGradient>
        <radialGradient id="wdw-sheen"><stop offset="0%" stopColor="#c6d6f0" stopOpacity={0.5} /><stop offset="60%" stopColor="#8aa0c8" stopOpacity={0.12} /><stop offset="100%" stopColor="#8aa0c8" stopOpacity={0} /></radialGradient>
      </defs>

      {/* warm spill of the tower on the backdrop (the tower itself is drawn by props, in front of this) */}
      {tp > 0 && <ellipse cx={towerCx} cy={300} rx={1500} ry={1500} fill="url(#wdw-warm)" opacity={0.75 * tp} style={{ mixBlendMode: "screen" }} />}

      {/* pipes on the back wall: two long runs with flanges + drops (dim steel) */}
      <g stroke="#1d2433" fill="none" strokeLinecap="round">
        <path d={`M${PX0} ${P - 330} L${EDGE_X - 60} ${P - 330}`} strokeWidth={34} />
        <path d={`M${PX0} ${P - 395} L${-700} ${P - 395} Q${-640} ${P - 395} ${-640} ${P - 335}`} strokeWidth={22} />
        {[-3400, -2000, -1650, -700, -100].map((x, i) => <path key={i} d={`M${x} ${P - 330} L${x} ${FENCE_BASE}`} strokeWidth={18} />)}
      </g>
      <g stroke="#55627e" fill="none" strokeWidth={2} opacity={0.5}>
        <path d={`M${PX0} ${P - 346} L${EDGE_X - 60} ${P - 346}`} />
        <path d={`M${PX0} ${P - 405} L${-700} ${P - 405}`} />
      </g>
      {Array.from({ length: Math.ceil((EDGE_X - 60 - PX0) / 420) }, (_, i) => PX0 + 200 + i * 420).map((x) => (
        <rect key={x} x={x} y={P - 352} width={14} height={44} rx={3} fill="#2a3346" />
      ))}

      {/* chain-link fence at the back of the platform */}
      <rect x={PX0} y={FENCE_TOP} width={EDGE_X - 30 - PX0} height={FENCE_BASE - FENCE_TOP} fill="url(#wdw-chain)" mask="url(#wdw-fencemask)" opacity={0.55} />
      <g stroke="#38425a" strokeWidth={8}>
        <line x1={PX0} y1={FENCE_TOP} x2={EDGE_X - 30} y2={FENCE_TOP} />
        {Array.from({ length: Math.ceil((EDGE_X - 30 - PX0) / 360) + 1 }, (_, i) => Math.min(EDGE_X - 30, PX0 + i * 360)).map((x) => <line key={x} x1={x} y1={FENCE_TOP - 8} x2={x} y2={FENCE_BASE} />)}
      </g>
      <path d={`M${PX0} ${FENCE_TOP - 4} L${EDGE_X - 30} ${FENCE_TOP - 4}`} stroke="#7a88a8" strokeWidth={2} opacity={0.35} />

      {/* floodlight poles: arms over the wheels, lamp boxes (the cold cones are in <Light>) */}
      {POLES.map((x) => {
        const a = x - 300, b = x + 300;
        return (
          <g key={x}>
            <rect x={x - 11} y={LAMP_Y - 60} width={22} height={FENCE_BASE - LAMP_Y + 60} fill="#1a202d" />
            <rect x={x - 11} y={LAMP_Y - 60} width={5} height={FENCE_BASE - LAMP_Y + 60} fill="#4a5672" opacity={0.6} />
            <path d={`M${a} ${LAMP_Y - 40} L${b} ${LAMP_Y - 40} M${x} ${LAMP_Y - 40} L${a + 60} ${LAMP_Y + 40} M${x} ${LAMP_Y - 40} L${b - 60} ${LAMP_Y + 40}`} stroke="#1a202d" strokeWidth={10} fill="none" />
            {[a, b].map((lx) => (
              <g key={lx}>
                <path d={`M${lx - 46} ${LAMP_Y - 40} L${lx + 46} ${LAMP_Y - 40} L${lx + 34} ${LAMP_Y + 6} L${lx - 34} ${LAMP_Y + 6} Z`} fill="#20283a" />
                <rect x={lx - 32} y={LAMP_Y + 2} width={64} height={7} rx={3} fill="#dfe8f6" opacity={0.85} />
              </g>
            ))}
          </g>
        );
      })}

      {/* the platform: floor depth band (steel plates in perspective), then the riveted front face */}
      <rect x={PX0} y={P - 52} width={EDGE_X - PX0} height={52} fill="url(#wdw-floor)" />
      <g stroke="#0c1018" strokeWidth={2}>
        {plates.map((x) => <line key={x} x1={x + 14} y1={P - 52} x2={x} y2={P} />)}
        <line x1={PX0} y1={P - 26} x2={EDGE_X} y2={P - 26} opacity={0.6} />
      </g>
      {/* cold floor sheen under each lamp */}
      {Object.values(WHEELS).map((w) => <ellipse key={w.x} cx={w.x} cy={P - 20} rx={360} ry={26} fill="url(#wdw-sheen)" opacity={0.85 * (1 - 0.3 * cold)} />)}
      {/* warm floor near the tower */}
      {tp > 0 && <ellipse cx={towerCx + 300} cy={P - 20} rx={1100} ry={40} fill="url(#wdw-warm)" opacity={tp} style={{ mixBlendMode: "screen" }} />}
      <rect x={PX0} y={P} width={EDGE_X - PX0} height={140} fill="url(#wdw-face)" />
      <g stroke="#0a0d14" strokeWidth={3}>{plates.map((x) => <line key={x} x1={x} y1={P} x2={x} y2={P + 140} />)}</g>
      <g fill="#56627c">
        {plates.map((x) => [16, 124].map((dy) => [24, PLATE_W / 2, PLATE_W - 24].map((dx) => (x + dx < EDGE_X - 10 ? <circle key={`${x}-${dy}-${dx}`} cx={x + dx} cy={P + dy} r={4} /> : null))))}
      </g>
      {/* lip highlight + the steel angle at the edge */}
      <line x1={PX0} y1={P + 1} x2={EDGE_X} y2={P + 1} stroke="#9fb0d0" strokeWidth={3} opacity={0.55} />
      <rect x={EDGE_X - 14} y={P - 52} width={14} height={192} fill="#2a3244" />
      <line x1={EDGE_X - 1} y1={P - 52} x2={EDGE_X - 1} y2={P + 140} stroke="#8ea0c4" strokeWidth={2} opacity={0.5} />
      {/* girders + cross bracing under the deck, fading into the dark */}
      <rect x={PX0} y={P + 140} width={EDGE_X - PX0} height={34} fill="#0e121a" />
      <g stroke="#121722" strokeWidth={22}>
        {Array.from({ length: 10 }, (_, i) => EDGE_X - 70 - i * 520).map((x) => <line key={x} x1={x} y1={P + 170} x2={x} y2={P + 1300} />)}
      </g>
      <g stroke="#10141d" strokeWidth={9}>
        {Array.from({ length: 9 }, (_, i) => EDGE_X - 70 - i * 520).map((x) => <path key={x} d={`M${x} ${P + 180} L${x - 520} ${P + 620} M${x - 520} ${P + 180} L${x} ${P + 620}`} />)}
      </g>
      <rect x={PX0} y={P + 170} width={EDGE_X - PX0 + 20} height={900} fill="url(#wdw-void)" opacity={0.75} />
    </g>
  );
};

// ------------------------------------------------------------------ HILL (world): the ground beyond the gap
const HX1 = 4200;
const HILL_TOP: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let x = GAP_END_X; x <= HX1; x += 40) out.push([x, hillY(x)]);
  return out;
})();
const TOP_D = HILL_TOP.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y.toFixed(1)}`).join(" ");
const CLIFF_FACE = (() => {
  const r = rng(61), pts: string[] = [];
  for (let i = 1; i <= 22; i++) pts.push(`L${(GAP_END_X + 4 + i * 2 + (r() - 0.5) * 30).toFixed(0)} ${PLATFORM_Y + i * 70}`);
  return pts;
})();
const HILL_D = `${TOP_D} L${HX1} 4400 L${GAP_END_X + 60} 4400 ${CLIFF_FACE.slice().reverse().join(" ")} L${GAP_END_X} ${PLATFORM_Y} Z`;
const H_TUFTS = (() => {
  const r = rng(83), out: { x: number; h: number; lean: number }[] = [];
  for (let x = GAP_END_X + 30; x < 3400; x += 30 + r() * 60) out.push({ x, h: 10 + r() * 20, lean: (r() - 0.5) * 10 });
  return out;
})();
const H_STONES = (() => {
  const r = rng(97), out: { x: number; rx: number; ry: number }[] = [];
  for (let i = 0; i < 18; i++) out.push({ x: GAP_END_X + 60 + r() * 2600, rx: 6 + r() * 14, ry: 4 + r() * 6 });
  return out;
})();

const STRATA = [70, 150, 250, 380, 540, 720].map((dy, k) => {
  const r = rng(200 + k), pts: string[] = [];
  for (let x = GAP_END_X + 10 + k * 6; x <= 3600; x += 120) pts.push(`${pts.length ? "L" : "M"}${x} ${(hillY(x) + dy + (r() - 0.5) * 18).toFixed(0)}`);
  return pts.join(" ");
});
export const Hill: React.FC<{ t: number }> = ({ t }) => {
  const dawn = dawnAt(t), call = callAt(t);
  const front = pathLightX(t);
  const sway = (k: number) => Math.sin(t * 0.06 + k * 0.7) * 1.8;
  return (
    <g>
      <defs>
        <linearGradient id="wdw-earth" gradientUnits="userSpaceOnUse" x1="0" y1="600" x2="0" y2="2200">
          <stop offset="0%" stopColor="#151a26" /><stop offset="40%" stopColor="#0a0d14" /><stop offset="100%" stopColor="#010102" />
        </linearGradient>
        <linearGradient id="wdw-earthgold" gradientUnits="userSpaceOnUse" x1="0" y1="600" x2="0" y2="1700">
          <stop offset="0%" stopColor="#7a4e2a" /><stop offset="28%" stopColor="#2e1d14" /><stop offset="70%" stopColor="#0a0605" /><stop offset="100%" stopColor="#030202" />
        </linearGradient>
        {/* the gold light rolling down the path: opaque right of `front`, soft 260 px edge */}
        <linearGradient id="wdw-pathfront" gradientUnits="userSpaceOnUse" x1={front - 260} y1="0" x2={front + 40} y2="0">
          <stop offset="0%" stopColor="#fff" stopOpacity={0} /><stop offset="100%" stopColor="#fff" stopOpacity={1} />
        </linearGradient>
        <mask id="wdw-pathmask" maskUnits="userSpaceOnUse" x={GAP_END_X - 400} y="-500" width={HX1} height="5000"><rect x={GAP_END_X - 400} y={-500} width={HX1} height={5000} fill="url(#wdw-pathfront)" /></mask>
      </defs>
      <path d={HILL_D} fill="url(#wdw-earth)" />
      {dawn > 0 && <path d={HILL_D} fill="url(#wdw-earthgold)" opacity={0.85 * dawn} mask="url(#wdw-pathmask)" />}
      {/* faint strata following the slope */}
      <g fill="none" stroke="#252c3c" strokeWidth={3}>{STRATA.map((d, i) => <path key={i} d={d} opacity={0.5 - i * 0.07} />)}</g>
      {/* the dirt path: a lighter band along the top */}
      <path d={TOP_D} fill="none" stroke="#1f2533" strokeWidth={30} transform="translate(0 14)" />
      <path d={TOP_D} fill="none" stroke="#2e3546" strokeWidth={6} transform="translate(0 6)" opacity={0.8} />
      {/* cold rim (night) with a hint of the gold call on the far top */}
      <path d={TOP_D} fill="none" stroke="#8ea0c8" strokeWidth={3} opacity={0.55 * (1 - dawn)} />
      {call > 0 && dawn < 1 && <path d={TOP_D} fill="none" stroke="#ffcf5a" strokeWidth={3} opacity={0.35 * call * (1 - dawn)} />}
      {/* cliff face rim into the gap */}
      <path d={`M${GAP_END_X} ${PLATFORM_Y} ${CLIFF_FACE.slice(0, 10).join(" ")}`} fill="none" stroke="#7a8ab0" strokeWidth={3} opacity={0.6} />
      {/* GOLD path from the dawn */}
      {dawn > 0 && <g mask="url(#wdw-pathmask)" opacity={dawn}>
        <path d={TOP_D} fill="none" stroke="#c8863e" strokeWidth={30} transform="translate(0 14)" />
        <path d={TOP_D} fill="none" stroke="#ffd07a" strokeWidth={8} transform="translate(0 5)" />
        <path d={TOP_D} fill="none" stroke="#fff0c0" strokeWidth={3.5} />
      </g>}
      {/* stones */}
      {H_STONES.map((s, i) => {
        const y = hillY(s.x) + 4, lit = dawn * clamp((s.x - front + 200) / 200);
        return <g key={i}>
          <ellipse cx={s.x} cy={y - s.ry * 0.6} rx={s.rx} ry={s.ry} fill={lit > 0.5 ? "#5a3e28" : "#232a38"} />
          <path d={`M${s.x - s.rx * 0.7} ${y - s.ry * 1.2} Q${s.x} ${y - s.ry * 1.75} ${s.x + s.rx * 0.5} ${y - s.ry * 1.3}`} stroke={lit > 0.5 ? "#ffe0a0" : "#8a9cc4"} strokeWidth={1.6} fill="none" opacity={0.7} />
        </g>;
      })}
      {/* grass tufts */}
      {H_TUFTS.map((g, i) => {
        const b = g.x, base = hillY(b) + 2, top = base - g.h, l = g.lean + sway(i);
        const lit = dawn * clamp((b - front + 200) / 200);
        return <path key={i} d={`M${b - 5} ${base} Q${b - 6} ${top + 6} ${b - 9 + l} ${top + 3} M${b} ${base} Q${b} ${top} ${b + l} ${top - 3} M${b + 5} ${base} Q${b + 6} ${top + 7} ${b + 9 + l} ${top + 5}`}
          stroke={lit > 0.5 ? "#d8a858" : "#4c586e"} strokeWidth={2.4} strokeLinecap="round" fill="none" />;
      })}
    </g>
  );
};

// ------------------------------------------------------------------ HAZE (world): low mist over the platform and the gap
export const Haze: React.FC<{ t: number }> = ({ t }) => {
  const dawn = dawnAt(t);
  const m = [
    { x: -2400, y: PLATFORM_Y - 80, rx: 1300, ry: 70, a: 0.13, sp: 0.4 }, { x: -800, y: PLATFORM_Y - 60, rx: 1100, ry: 60, a: 0.14, sp: 0.55 },
    { x: 400, y: PLATFORM_Y + 20, rx: 700, ry: 70, a: 0.15, sp: 0.35 }, { x: -1500, y: PLATFORM_Y - 300, rx: 1600, ry: 120, a: 0.05, sp: 0.25 },
    { x: 1400, y: PLATFORM_Y - 200, rx: 1100, ry: 90, a: 0.07, sp: 0.3 },
  ];
  return (
    <g>
      <defs><radialGradient id="wdw-mist"><stop offset="0%" stopColor="#8fa0c4" stopOpacity={1} /><stop offset="60%" stopColor="#7586ac" stopOpacity={0.35} /><stop offset="100%" stopColor="#7586ac" stopOpacity={0} /></radialGradient>
        <radialGradient id="wdw-mistg"><stop offset="0%" stopColor="#ffc880" stopOpacity={1} /><stop offset="60%" stopColor="#ffb060" stopOpacity={0.3} /><stop offset="100%" stopColor="#ffb060" stopOpacity={0} /></radialGradient></defs>
      {m.map((b, i) => {
        const x = b.x + ((t * b.sp + i * 300) % 900) - 300, gold = b.x > 600 ? dawn : 0;
        return <ellipse key={i} cx={x} cy={b.y + Math.sin(t * 0.02 + i) * 8} rx={b.rx} ry={b.ry} fill={gold > 0.5 ? "url(#wdw-mistg)" : "url(#wdw-mist)"} opacity={b.a} />;
      })}
    </g>
  );
};

// ------------------------------------------------------------------ LIGHT (world + screen-glued overlays)
export const Light: React.FC<{ t: number }> = ({ t }) => {
  const tp = towerPower(t), dawn = dawnAt(t), cold = coldAt(t), call = callAt(t);
  const P = PLATFORM_Y;
  return (
    <g>
      <defs>
        <linearGradient id="wdw-cone" gradientUnits="userSpaceOnUse" x1="0" y1={LAMP_Y} x2="0" y2={P}>
          <stop offset="0%" stopColor="#c8d8f2" stopOpacity={0.22} /><stop offset="100%" stopColor="#9ab0d8" stopOpacity={0.06} />
        </linearGradient>
        <radialGradient id="wdw-pool"><stop offset="0%" stopColor="#b8cae8" stopOpacity={0.3} /><stop offset="100%" stopColor="#b8cae8" stopOpacity={0} /></radialGradient>
        <radialGradient id="wdw-spill"><stop offset="0%" stopColor="#ffb760" stopOpacity={0.4} /><stop offset="45%" stopColor="#ff9a40" stopOpacity={0.12} /><stop offset="100%" stopColor="#ff9a40" stopOpacity={0} /></radialGradient>
        {/* dawn: gold from the right (world space, x) */}
        <linearGradient id="wdw-dawnx" gradientUnits="userSpaceOnUse" x1={-300} y1="0" x2={2600} y2="0">
          <stop offset="0%" stopColor="#ffb050" stopOpacity={0} /><stop offset="35%" stopColor="#ffb050" stopOpacity={0.1} /><stop offset="100%" stopColor="#ffc868" stopOpacity={0.42} />
        </linearGradient>
        <radialGradient id="wdw-dawnscr" cx="0.95" cy="0.38" r="0.95">
          <stop offset="0%" stopColor="#ffd080" stopOpacity={0.3} /><stop offset="50%" stopColor="#ff9a40" stopOpacity={0.12} /><stop offset="100%" stopColor="#ff9a40" stopOpacity={0} />
        </radialGradient>
        {/* the factory side going cold blue (multiply), fading out at the edge */}
        <linearGradient id="wdw-coldx" gradientUnits="userSpaceOnUse" x1={EDGE_X + 250} y1="0" x2={EDGE_X - 1100} y2="0">
          <stop offset="0%" stopColor="#ffffff" /><stop offset="100%" stopColor="#5a6e9c" />
        </linearGradient>
      </defs>
      {/* cold top-light cones over the wheels */}
      <g style={{ mixBlendMode: "screen" }} opacity={1 - 0.25 * cold}>
        {Object.values(WHEELS).map((w) => (
          <g key={w.x}>
            <path d={`M${w.x - 34} ${LAMP_Y + 8} L${w.x + 34} ${LAMP_Y + 8} L${w.x + 400} ${P} L${w.x - 400} ${P} Z`} fill="url(#wdw-cone)" />
            <ellipse cx={w.x} cy={P - 10} rx={430} ry={60} fill="url(#wdw-pool)" />
          </g>
        ))}
      </g>
      {/* warm tower spill over whatever stands near it */}
      {tp > 0 && <g style={{ mixBlendMode: "screen" }} opacity={tp}>
        <ellipse cx={towerCx + 200} cy={P - 600} rx={1200} ry={1100} fill="url(#wdw-spill)" />
      </g>}
      {/* the faint call: gold kiss on the far side of the gap before dawn */}
      {call > 0 && dawn < 1 && <g style={{ mixBlendMode: "screen" }} opacity={call * (1 - dawn) * 0.5}>
        <ellipse cx={1300} cy={hillY(1300) - 200} rx={1000} ry={500} fill="url(#wdw-spill)" />
      </g>}
      {/* DAWN wash from the right (world) + a screen-glued glow from the upper right */}
      {dawn > 0 && <g style={{ mixBlendMode: "screen" }} opacity={dawn}>
        <rect x={-600} y={-3000} width={5600} height={9000} fill="url(#wdw-dawnx)" />
        <Screen><rect x={0} y={0} width={1080} height={1920} fill="url(#wdw-dawnscr)" /></Screen>
      </g>}
      {/* after 600: the tower dies, the factory side goes cold blue */}
      {cold > 0 && <g style={{ mixBlendMode: "multiply" }} opacity={0.8 * cold}>
        <rect x={-4800} y={-3000} width={EDGE_X + 250 + 4800} height={9000} fill="url(#wdw-coldx)" />
      </g>}
    </g>
  );
};

// ------------------------------------------------------------------ SCREEN-space finishing (outside <Cam>)
/** SCREEN space. Dark edges; a little lighter after the dawn. */
export const Vignette: React.FC<{ t?: number }> = ({ t = 0 }) => (
  <g>
    <defs><radialGradient id="wdw-vig" cx="50%" cy="46%" r="72%"><stop offset="52%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.8} /></radialGradient></defs>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#wdw-vig)" opacity={1 - 0.3 * dawnAt(t)} />
  </g>
);
/** SCREEN space. Film grain, new noise every frame (9-frame cycle). */
export const Grain: React.FC<{ t: number; a?: number }> = ({ t, a = 0.06 }) => (
  <g opacity={a}>
    <filter id={`wdw-grain-${t % 9}`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={t % 9} /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.6 -0.55" /></filter>
    <rect x={0} y={0} width={1080} height={1920} filter={`url(#wdw-grain-${t % 9})`} style={{ mixBlendMode: "overlay" }} />
  </g>
);

/** inside <Cam>: back layers, then `children` (props + figures), then haze + light */
export const WorldStack: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => (
  <>
    <Sky t={t} /><Gap t={t} /><Yard t={t} /><Hill t={t} />
    {children}
    <Haze t={t} /><Light t={t} />
  </>
);
