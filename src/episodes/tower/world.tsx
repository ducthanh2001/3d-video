// The set: a sky that sweeps dawn -> day -> dusk -> night (the on-scene time-lapse), distant hills + a far city, the four
// lots on textured ground, the soil face below the ground line (strata down to the bedrock), DISCIPLINE's pit -> rebar ->
// concrete footing, and the hidden foundation (deep piles to the bedrock, DAY marks, a depth ruler) that only the dive reveals.
import React from "react";
import { V, clamp, hash, lerp } from "../../kit/core";
import { Cam, DROP, GOLD, LOT, PIT_D, SANS, bump, concreteP, daylight, dq, golden, mix, pitDepth, rebarP, skyPhase, sm, trem, jit } from "./tl";

// ---------------------------------------------------------------- sky (screen space)
type SkyKey = [number, string, string, string]; // phase, top, middle, horizon
const SKY: SkyKey[] = [
  [0.0, "#3c4560", "#8f8193", "#e8b48e"], // sunrise
  [0.08, "#5d7894", "#9fb1c2", "#e2d9cc"], // morning
  [0.25, "#5f84a8", "#a7bfd2", "#e2e7ea"], // noon
  [0.42, "#5f7898", "#a3adb8", "#e9d6b4"], // afternoon
  [0.48, "#384664", "#b07a62", "#f3a85e"], // golden sunset
  [0.55, "#151a30", "#3c3450", "#7a5560"], // dusk
  [0.75, "#05070f", "#0b1020", "#1a2034"], // night
  [0.95, "#141a30", "#2c2c46", "#5a4c62"], // before dawn
  [1.0, "#3c4560", "#8f8193", "#e8b48e"],
];
export const skyCols = (t: number) => {
  const p = ((skyPhase(t) % 1) + 1) % 1;
  let i = 0;
  while (i < SKY.length - 2 && p > SKY[i + 1][0]) i++;
  const a = SKY[i], b = SKY[i + 1], u = clamp((p - a[0]) / (b[0] - a[0]));
  const e = u * u * (3 - 2 * u);
  // keep the colour subtle: a third of the way to neutral grey
  const g = (c1: string, c2: string, grey: string) => mix(mix(c1, c2, e), grey, 0.28);
  return { top: g(a[1], b[1], "#3a3a40"), mid: g(a[2], b[2], "#8a8a90"), hor: g(a[3], b[3], "#c8c8c8"), p };
};
const STARS = Array.from({ length: 70 }, (_, i) => ({ x: hash(i * 3.7) * 1080, y: hash(i * 5.3) * 1100, r: 0.8 + 1.8 * hash(i * 7.1) ** 3 }));
const CLOUDS = Array.from({ length: 9 }, (_, i) => ({ x: hash(i * 2.9) * 1600, y: 380 + 520 * hash(i * 4.1), rx: 150 + 130 * hash(i * 6.7), ry: 26 + 20 * hash(i * 8.3), sp: 0.25 + 0.5 * hash(i * 9.9) }));
/** horizon = the screen y of the far edge of the ground */
export const Sky: React.FC<{ t: number; horizon: number; cam: Cam }> = ({ t, horizon, cam }) => {
  const sc = skyCols(t), p = sc.p, dl = daylight(t), gl = golden(t);
  const hz = horizon;
  const isDay = p < 0.5, a = (isDay ? p / 0.5 : (p - 0.5) / 0.5) * Math.PI;
  const orb: V = [540 - 620 * Math.cos(a), hz - 1250 * Math.sin(a) * 0.82];
  const lapse = skyPhase(t);
  return (
    <g>
      <defs>
        <linearGradient id="tw-sky" x1="0" x2="0" gradientUnits="userSpaceOnUse" y1={hz - 1700} y2={hz}>
          <stop offset="0" stopColor={sc.top} />
          <stop offset="0.62" stopColor={sc.mid} />
          <stop offset="1" stopColor={sc.hor} />
        </linearGradient>
        <radialGradient id="tw-sunhalo"><stop offset="0" stopColor="#fff4d8" stopOpacity={0.85} /><stop offset="0.25" stopColor="#ffe2a8" stopOpacity={0.35} /><stop offset="1" stopColor="#ffd28a" stopOpacity={0} /></radialGradient>
        <radialGradient id="tw-moonhalo"><stop offset="0" stopColor="#dfe6ff" stopOpacity={0.5} /><stop offset="1" stopColor="#dfe6ff" stopOpacity={0} /></radialGradient>
      </defs>
      <rect x={0} y={-10} width={1080} height={Math.max(0, hz + 40)} fill="url(#tw-sky)" />
      {/* stars */}
      {dl < 0.6 && <g opacity={(1 - dl / 0.6) * 0.9}>{STARS.map((s, i) => s.y < hz - 80 ? <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={0.5 + 0.5 * Math.sin(t * 0.3 + i)} /> : null)}</g>}
      {/* the sun / the moon on their arc */}
      {isDay ? (
        <g>
          <circle cx={orb[0]} cy={orb[1]} r={320} fill="url(#tw-sunhalo)" opacity={0.6 + 0.4 * gl} />
          <circle cx={orb[0]} cy={orb[1]} r={44} fill={mix("#fff6dc", "#ffc070", gl)} />
        </g>
      ) : (
        <g>
          <circle cx={orb[0]} cy={orb[1]} r={150} fill="url(#tw-moonhalo)" />
          <circle cx={orb[0]} cy={orb[1]} r={30} fill="#e8ecf4" />
          <circle cx={orb[0] + 10} cy={orb[1] - 6} r={26} fill={sc.top} opacity={0.0} />
          <circle cx={orb[0] - 8} cy={orb[1] + 5} r={5} fill="#c4c9d4" /><circle cx={orb[0] + 9} cy={orb[1] - 9} r={3.5} fill="#c4c9d4" />
        </g>
      )}
      {/* clouds drift (faster in the time-lapse) */}
      <g filter="url(#yc-b16)">
        {CLOUDS.map((c, i) => {
          const x = ((((c.x + lapse * 260 * c.sp + t * 0.3 * c.sp) % 1700) + 1700) % 1700) - 300;
          const y = hz - 1450 + c.y - cam.c[1] * 0.02;
          if (y > hz - 60) return null;
          const col = mix(mix(sc.mid, "#ffffff", 0.35 * dl), "#f0a868", gl * 0.5);
          return <g key={i} opacity={0.55 + 0.25 * dl}><ellipse cx={x} cy={y} rx={c.rx} ry={c.ry} fill={col} /><ellipse cx={x + c.rx * 0.35} cy={y - c.ry * 0.6} rx={c.rx * 0.5} ry={c.ry * 0.9} fill={col} /></g>;
        })}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- the far land (world space with horizontal parallax)
const ridge = (seed: number, y0: number, amp: number, step: number) => {
  const pts: V[] = [];
  for (let i = 0; i <= 80; i++) { const x = -3200 + i * step; pts.push([x, y0 - amp * (0.45 + 0.55 * hash(seed + i * 0.37)) * (0.65 + 0.35 * Math.sin(i * 0.29 + seed))]); }
  return "M-3200 40 L" + pts.map((p) => `${p[0]} ${p[1].toFixed(0)}`).join(" L") + ` L${-3200 + 80 * step} 40Z`;
};
const HILL_FAR = ridge(3.1, -40, 260, 84), HILL_NEAR = ridge(8.4, -36, 150, 80);
const CITY = Array.from({ length: 46 }, (_, i) => ({ x: -1500 + i * 64 + hash(i * 1.3) * 30, w: 30 + 34 * hash(i * 2.1), h: 50 + 180 * hash(i * 3.7) ** 2, spire: hash(i * 4.9) > 0.85 }));
export const FarLand: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const sc = skyCols(t), dl = daylight(t), gl = golden(t);
  const far = mix(sc.hor, sc.mid, 0.45), near = mix(sc.mid, "#2a2a30", 0.55);
  const k1 = 0.55, k2 = 0.72;
  return (
    <g>
      <g transform={`translate(${cam.c[0] * (1 - k1)} 0)`}>
        <path d={HILL_FAR} fill={mix(far, "#f2b070", gl * 0.25)} opacity={0.9} />
        {/* a far city on the horizon: thin towers, lit windows at night */}
        {CITY.map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={-36 - b.h} width={b.w} height={b.h} fill={mix(far, "#55555e", 0.35)} />
            {b.spire && <rect x={b.x + b.w / 2 - 1.5} y={-36 - b.h - 40} width={3} height={40} fill={mix(far, "#55555e", 0.35)} />}
            {dl < 0.7 && Array.from({ length: Math.floor(b.h / 22) }, (_, r) => hash(i * 13 + r) > 0.55 ? <rect key={r} x={b.x + 6 + (r % 2) * (b.w - 16)} y={-36 - b.h + 10 + r * 22} width={4} height={5} fill="#ffe6b0" opacity={(1 - dl / 0.7) * 0.8} /> : null)}
          </g>
        ))}
      </g>
      <g transform={`translate(${cam.c[0] * (1 - k2)} 0)`}>
        <path d={HILL_NEAR} fill={near} />
        {null}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- the ground surface (y -38 .. 0) and the lot stakes
const TUFTS = Array.from({ length: 90 }, (_, i) => ({ x: -1700 + hash(i * 2.3) * 3400, y: -34 + 32 * hash(i * 3.9), h: 6 + 9 * hash(i * 5.7) }));
const GRAVEL = Array.from({ length: 160 }, (_, i) => ({ x: -1700 + hash(i * 7.3) * 3400, y: -36 + 35 * hash(i * 8.1), r: 1.5 + 3.5 * hash(i * 9.7) ** 2 }));
export const STAKES = [-520, -260, 0, 260, 520];
export const Surface: React.FC<{ t: number }> = () => {
  return (
    <g>
      <defs>
        <linearGradient id="tw-surf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#77736c" /><stop offset="1" stopColor="#9a958b" /></linearGradient>
      </defs>
      <rect x={-1800} y={-40} width={3600} height={42} fill="url(#tw-surf)" />
      {GRAVEL.map((g, i) => <ellipse key={i} cx={g.x} cy={g.y} rx={g.r * 1.5} ry={g.r * 0.7} fill={i % 3 ? "#5f5b55" : "#b4afa5"} opacity={0.8} />)}
      {TUFTS.map((u, i) => <path key={`u${i}`} d={`M${u.x - 5} ${u.y} L${u.x - 2} ${u.y - u.h} M${u.x} ${u.y} L${u.x + 1} ${u.y - u.h * 1.2} M${u.x + 4} ${u.y} L${u.x + 6} ${u.y - u.h * 0.9}`} stroke="#5c6156" strokeWidth={2} strokeLinecap="round" />)}
      {/* lot stakes + the string along the back edge */}
      <path d={`M-560 -54 L560 -54`} stroke="#d8d4c8" strokeWidth={1.6} opacity={0.75} />
      {STAKES.map((x, i) => (
        <g key={i}>
          <rect x={x - 3} y={-60} width={6} height={30} fill="#8a7a62" stroke="#3a3228" strokeWidth={1.5} />
          <rect x={x - 3} y={-60} width={6} height={6} fill="#e8e2d4" />
        </g>
      ))}
      <rect x={-1800} y={-2} width={3600} height={4} fill="#c9c3b6" opacity={0.6} />
    </g>
  );
};

// ---------------------------------------------------------------- the soil face (y >= 0): strata down to the bedrock
export const BEDROCK = 960;
const boundary = (base: number, amp: number, seed: number) => (x: number) => base + amp * Math.sin(x * 0.006 + seed) + amp * 0.45 * Math.sin(x * 0.017 + seed * 2.3);
const LAYERS: { y: (x: number) => number; col: string; dot: string; n: number }[] = [
  { y: () => 0, col: "#3f3934", dot: "#2a2622", n: 70 }, // topsoil
  { y: boundary(58, 6, 1.1), col: "#544b42", dot: "#3e3730", n: 60 }, // clay
  { y: boundary(250, 14, 2.7), col: "#665e52", dot: "#8a8274", n: 150 }, // sand + gravel
  { y: boundary(520, 18, 4.4), col: "#4b4541", dot: "#3a3532", n: 60 }, // dense clay
  { y: boundary(790, 16, 5.9), col: "#45454a", dot: "#5c5c62", n: 70 }, // weathered rock
  { y: boundary(BEDROCK, 10, 7.3), col: "#34353b", dot: "#24252a", n: 50 }, // bedrock
];
const X0 = -1800, X1 = 1800;
const layerPath = (i: number) => {
  const top = LAYERS[i].y, pts: V[] = [];
  for (let x = X0; x <= X1; x += 40) pts.push([x, top(x)]);
  return "M" + pts.map((p) => `${p[0]} ${p[1].toFixed(1)}`).join(" L") + ` L${X1} 2200 L${X0} 2200Z`;
};
const LAYER_D = LAYERS.map((_, i) => layerPath(i));
const DOTS = LAYERS.map((L, i) => Array.from({ length: L.n }, (_, k) => {
  const x = X0 + hash(i * 97 + k * 1.37) * (X1 - X0), y0 = L.y(x), y1 = i + 1 < LAYERS.length ? LAYERS[i + 1].y(x) : 2100;
  return { x, y: lerp(y0 + 6, y1 - 6, hash(i * 31 + k * 2.71)), r: (i === 2 ? 3 : 2) + (i === 2 ? 6 : 4) * hash(i * 13 + k * 3.3) ** 2, a: hash(k * 5.1 + i) * 180 };
}));
const ROOTS = Array.from({ length: 26 }, (_, i) => { const x = X0 + 200 + hash(i * 4.3) * 3200; let d = `M${x} 0`; let px = x, py = 0; for (let k = 0; k < 4; k++) { px += (hash(i * 7 + k) - 0.5) * 30; py += 10 + 14 * hash(i * 9 + k); d += ` L${px.toFixed(0)} ${py.toFixed(0)}`; } return d; });
const ROCK_CR = Array.from({ length: 22 }, (_, i) => { const x = X0 + hash(i * 6.1) * 3600; let d = `M${x} ${BEDROCK + 20 + hash(i) * 400}`; let px = x, py = BEDROCK + 20 + hash(i) * 400; for (let k = 0; k < 5; k++) { px += 20 + 30 * hash(i * 3 + k); py += (hash(i * 5 + k) - 0.5) * 50; d += ` L${px.toFixed(0)} ${py.toFixed(0)}`; } return d; });

/** DISCIPLINE's pit + footing geometry (world) */
export const PIT = { x0: LOT.dis - 100, x1: LOT.dis + 110 };
export const PILES = [LOT.dis - 78, LOT.dis - 24, LOT.dis + 30, LOT.dis + 84];
export const HEAP_X = -8;

/** ground cracks that open between the lots at the drop */
const CRACK_X = [-262, 4, 262];
const crackPts = (k: number) => { const pts: V[] = []; let x = CRACK_X[k], y = -38; for (let i = 0; i < 9; i++) { pts.push([x, y]); x += (hash(k * 11 + i) - 0.5) * 26; y += 14 + 30 * hash(k * 7 + i); } return pts; };
const CRACKS = [0, 1, 2].map(crackPts);

export const Soil: React.FC<{ t: number }> = ({ t }) => {
  const q = dq(t), open = t >= DROP ? sm(0.5, 9, q) * (1 - sm(862, 894, t)) : 0;
  return (
    <g>
      {LAYER_D.map((d, i) => <path key={i} d={d} fill={LAYERS[i].col} />)}
      {/* the light catching each stratum's top */}
      {LAYERS.slice(1).map((L, i) => { const pts: string[] = []; for (let x = X0; x <= X1; x += 40) pts.push(`${x} ${L.y(x).toFixed(1)}`); return <path key={`b${i}`} d={"M" + pts.join(" L")} stroke="#000" strokeOpacity={0.35} strokeWidth={4} fill="none" />; })}
      {DOTS.map((ds, i) => ds.map((d, k) => <ellipse key={`${i}-${k}`} cx={d.x} cy={d.y} rx={d.r * 1.4} ry={d.r} transform={`rotate(${d.a.toFixed(0)} ${d.x.toFixed(0)} ${d.y.toFixed(0)})`} fill={LAYERS[i].dot} opacity={0.8} />))}
      {ROOTS.map((d, i) => <path key={`r${i}`} d={d} stroke="#26211d" strokeWidth={2} fill="none" opacity={0.7} />)}
      {ROCK_CR.map((d, i) => <path key={`c${i}`} d={d} stroke="#16171b" strokeWidth={3} fill="none" opacity={0.8} />)}
      {/* a soft shade under the ground line */}
      <rect x={X0} y={0} width={X1 - X0} height={40} fill="url(#tw-soilshade)" />
      <defs><linearGradient id="tw-soilshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0.45} /><stop offset="1" stopColor="#000" stopOpacity={0} /></linearGradient></defs>
      {/* quake cracks (surface + down into the soil) */}
      {open > 0 && CRACKS.map((pts, k) => {
        const w = 10 * open * (k === 1 ? 1.2 : 1);
        const L = pts.map((p, i) => [p[0] - w * (1 - i / pts.length), p[1]] as V), R = pts.map((p, i) => [p[0] + w * (1 - i / pts.length), p[1]] as V).reverse();
        const n = Math.max(2, Math.round(pts.length * clamp(open * 1.4)));
        return <path key={`q${k}`} d={"M" + [...L.slice(0, n), ...R.slice(R.length - n)].map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L") + "Z"} fill="#0b0a09" />;
      })}
    </g>
  );
};

// ---------------------------------------------------------------- DISCIPLINE's pit, rebar, concrete footing (seen in the cut)
export const Pit: React.FC<{ t: number }> = ({ t }) => {
  if (t > 412) return null; // backfilled: the footing hides under the soil until the dive
  const fade = 1 - sm(398, 412, t);
  const d = pitDepth(t), cp = concreteP(t), rb = rebarP(t);
  const { x0, x1 } = PIT;
  const top = PIT_D * (1 - cp); // concrete surface
  const pour = cp > 0 && cp < 1;
  const wav = (x: number) => (pour ? 2.5 * Math.sin(x * 0.08 + t * 0.6) : 0);
  const conc: string[] = [];
  for (let x = x0; x <= x1; x += 10) conc.push(`${x} ${(top + wav(x)).toFixed(1)}`);
  return (
    <g opacity={fade}>
      {/* the hole: back wall + side walls (cut) */}
      <rect x={x0} y={0} width={x1 - x0} height={d} fill="#221d19" />
      <rect x={x0} y={0} width={x1 - x0} height={d} fill="url(#tw-pitshade)" />
      <defs><linearGradient id="tw-pitshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a4f44" stopOpacity={0.6} /><stop offset="1" stopColor="#000" stopOpacity={0.3} /></linearGradient></defs>
      {/* shovel marks on the back wall */}
      {Array.from({ length: Math.floor(d / 16) }, (_, i) => <path key={i} d={`M${x0 + 10 + hash(i) * 60} ${10 + i * 16} q 20 -6 40 0`} stroke="#3c342c" strokeWidth={3} fill="none" />)}
      <path d={`M${x0} 0 L${x0 + 4} ${d} M${x1} 0 L${x1 - 4} ${d}`} stroke="#1a1612" strokeWidth={5} />
      {/* the pile tops + rebar cages poking up from the pit floor, then the mesh */}
      {rb > 0 && (
        <g>
          {PILES.map((px, i) => {
            const a = clamp(rb * 3 - i * 0.4);
            return a > 0 ? (
              <g key={i}>
                <ellipse cx={px} cy={PIT_D} rx={17} ry={4} fill="#8c8a84" />
                {[-9, -3, 3, 9].map((o, k) => <line key={k} x1={px + o} y1={PIT_D} x2={px + o} y2={PIT_D - 70 * a} stroke="#2e2e32" strokeWidth={3} />)}
                {[0.3, 0.6, 0.9].map((h, k) => h < a ? <line key={`h${k}`} x1={px - 11} y1={PIT_D - 70 * h} x2={px + 11} y2={PIT_D - 70 * h} stroke="#3a3a3e" strokeWidth={2.4} /> : null)}
              </g>
            ) : null;
          })}
          {/* the mat: horizontal bars laid left to right, ties on the crossings */}
          {[PIT_D - 26, PIT_D - 50].map((y, k) => <line key={`m${k}`} x1={x0 + 6} y1={y} x2={lerp(x0 + 6, x1 - 6, clamp(rb * 1.6 - 0.5 - k * 0.2))} y2={y} stroke="#333337" strokeWidth={3} />)}
          {Array.from({ length: 10 }, (_, k) => { const x = x0 + 14 + k * 20; return clamp(rb * 1.6 - 0.6) * 10 > k ? <line key={`v${k}`} x1={x} y1={PIT_D - 4} x2={x} y2={PIT_D - 56} stroke="#3a3a3e" strokeWidth={2} /> : null; })}
        </g>
      )}
      {/* concrete rising in the footing */}
      {cp > 0 && (
        <g>
          <path d={`M${x0 + 2} ${PIT_D} L${conc.join(" L")} L${x1 - 2} ${PIT_D}Z`} fill="url(#tw-conc)" />
          <path d={`M${conc.join(" L")}`} stroke="#d9d7d0" strokeWidth={3} fill="none" opacity={0.8} />
          {/* formwork board lines on the cut face */}
          {cp >= 1 && [30, 60, 90, 120].map((y) => <line key={y} x1={x0 + 2} y1={y} x2={x1 - 2} y2={y} stroke="#6e6d68" strokeWidth={1.5} opacity={0.6} />)}
        </g>
      )}
      <defs><linearGradient id="tw-conc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9b8b2" /><stop offset="1" stopColor="#85847f" /></linearGradient></defs>
    </g>
  );
};

/** the spoil heap DISCIPLINE throws his dirt on (grows with the pit; TALENT lands in it at the quake) */
export const heapH = (t: number) => 26 + 96 * clamp(pitDepth(t) / PIT_D);
export const Heap: React.FC<{ t: number; dent?: number }> = ({ t, dent = 0 }) => {
  const h = heapH(t), w = 40 + h * 0.62, x = HEAP_X;
  const pts: V[] = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24, xx = x - w + 2 * w * u; let y = -h * Math.pow(Math.sin(Math.PI * u), 0.9) - 3 * Math.sin(u * 37); y += dent * 26 * Math.exp(-(((u - 0.5) / 0.15) ** 2)); pts.push([xx, Math.min(0, y)]); }
  const d = "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L") + "Z";
  return (
    <g>
      <path d={d} fill="url(#tw-heap)" />
      <defs><linearGradient id="tw-heap" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#b8ad98" /><stop offset="1" stopColor="#6a6052" /></linearGradient></defs>
      {Array.from({ length: 22 }, (_, i) => { const u = hash(i * 3.3), xx = x - w * 0.85 + 1.7 * w * u, yy = -h * Math.sin(Math.PI * clamp((xx - x + w) / (2 * w))) * (0.2 + 0.7 * hash(i * 5.1)); return <circle key={i} cx={xx} cy={yy} r={1.5 + 2.5 * hash(i * 7.7)} fill={i % 2 ? "#5a5246" : "#d2c8b2"} />; })}
    </g>
  );
};

// ---------------------------------------------------------------- the hidden foundation (revealed by the dive)
export const Foundation: React.FC<{ t: number; reveal: number }> = ({ t, reveal }) => {
  if (reveal <= 0.001) return null;
  const { x0, x1 } = PIT;
  const glow = 0.5 + 0.12 * Math.sin(t * 0.12);
  const marks = [{ d: "DAY 1", y: 175 }, { d: "DAY 60", y: 375 }, { d: "DAY 120", y: 575 }, { d: "DAY 180", y: 775 }, { d: "DAY 240", y: 955 }];
  const pileBot = BEDROCK + 40;
  return (
    <g opacity={reveal}>
      {/* darken the soil around so the concrete reads, a gold glow behind the foundation */}
      <rect x={x0 - 260} y={PIT_D} width={x1 - x0 + 520} height={pileBot + 60 - PIT_D} fill="#000" opacity={0.18} filter="url(#yc-b30)" />
      <g filter="url(#yc-b30)" opacity={0.55 * glow}>
        <rect x={x0 - 14} y={-6} width={x1 - x0 + 28} height={PIT_D + 20} fill={GOLD} />
        {PILES.map((px, i) => <rect key={i} x={px - 24} y={PIT_D} width={48} height={pileBot - PIT_D} fill={GOLD} />)}
      </g>
      {/* the piles: bored concrete columns with a bell at the bottom, keyed into the bedrock */}
      {PILES.map((px, i) => (
        <g key={i}>
          <path d={`M${px - 16} ${PIT_D} L${px - 16} ${pileBot - 34} Q${px - 30} ${pileBot - 6} ${px - 26} ${pileBot} L${px + 26} ${pileBot} Q${px + 30} ${pileBot - 6} ${px + 16} ${pileBot - 34} L${px + 16} ${PIT_D}Z`} fill="url(#tw-pile)" stroke="#1d1d20" strokeWidth={2} />
          <line x1={px - 7} y1={PIT_D} x2={px - 7} y2={pileBot - 10} stroke="#ffffff" strokeOpacity={0.18} strokeWidth={3} />
          {Array.from({ length: 16 }, (_, k) => <line key={k} x1={px - 16} y1={PIT_D + 50 + k * 52} x2={px + 16} y2={PIT_D + 50 + k * 52} stroke="#5d5c58" strokeWidth={1.2} opacity={0.5} />)}
        </g>
      ))}
      {/* the footing, reinforced: the cut shows the mat of bars */}
      <rect x={x0} y={0} width={x1 - x0} height={PIT_D} fill="url(#tw-conc)" stroke="#1d1d20" strokeWidth={2} />
      {[PIT_D - 26, PIT_D - 50, 30].map((y, k) => <line key={k} x1={x0 + 8} y1={y} x2={x1 - 8} y2={y} stroke="#4a4a4e" strokeWidth={2.5} opacity={0.7} />)}
      {Array.from({ length: 11 }, (_, k) => <circle key={`d${k}`} cx={x0 + 12 + k * 19} cy={PIT_D - 26} r={2.6} fill="#3a3a3e" />)}
      <rect x={x0} y={0} width={x1 - x0} height={5} fill="#e4e2da" opacity={0.7} />
      {/* DAY marks carved down the piles (gold) */}
      {marks.map((m, i) => {
        const a = clamp((reveal - 0.3) * 2) * sm(704 + i * 9, 716 + i * 9, t);
        return a > 0.01 ? (
          <g key={i} opacity={a}>
            <line x1={PILES[3] + 16} y1={m.y} x2={PILES[3] + 34} y2={m.y} stroke={GOLD} strokeWidth={3} />
            <text x={PILES[3] + 40} y={m.y + 9} fontFamily={SANS} fontWeight={900} fontSize={27} fill={GOLD} stroke="#000" strokeWidth={5} paintOrder="stroke">{m.d}</text>
            {PILES.map((px, k) => <line key={k} x1={px - 12} y1={m.y} x2={px + 12} y2={m.y} stroke={GOLD} strokeWidth={2} opacity={0.7} />)}
          </g>
        ) : null;
      })}
      {/* the depth ruler */}
      <g opacity={clamp((reveal - 0.2) * 2)}>
        <line x1={LOT.dis + 250} y1={0} x2={LOT.dis + 250} y2={pileBot} stroke="#e8e6e0" strokeWidth={3} />
        {Array.from({ length: 21 }, (_, k) => { const y = (k * pileBot) / 20; return <line key={k} x1={LOT.dis + 250} y1={y} x2={LOT.dis + 250 + (k % 5 ? 10 : 22)} y2={y} stroke="#e8e6e0" strokeWidth={k % 5 ? 2 : 3} />; })}
        {[0, 1, 2, 3, 4].map((k) => <text key={k} x={LOT.dis + 280} y={(k * pileBot) / 4 + 8} fontFamily={SANS} fontWeight={800} fontSize={24} fill="#e8e6e0" stroke="#000" strokeWidth={4} paintOrder="stroke">{`${k * 5} M`}</text>)}
      </g>
      <defs><linearGradient id="tw-pile" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#c9c7c0" /><stop offset="0.5" stopColor="#a5a49e" /><stop offset="1" stopColor="#6f6e6a" /></linearGradient></defs>
    </g>
  );
};

/** under TALENT's tower: nothing but soft soil (loose crumbs, a worm, roots) */
export const SoftSoil: React.FC<{ t: number; reveal: number }> = ({ t, reveal }) => {
  if (reveal <= 0.001) return null;
  const x = LOT.tal;
  return (
    <g opacity={reveal * 0.9}>
      {Array.from({ length: 60 }, (_, i) => <circle key={i} cx={x - 110 + hash(i * 3.1) * 220} cy={8 + hash(i * 5.3) * 200} r={1.5 + 3 * hash(i * 7.9)} fill="#2b2622" opacity={0.8} />)}
      <path d={`M${x - 30} ${120 + 3 * Math.sin(t * 0.2)} q 10 -8 20 0 t 20 0 t 20 0`} stroke="#8a6e64" strokeWidth={4} fill="none" strokeLinecap="round" />
    </g>
  );
};

/** the pebble that hops on the ground in the silence (and its siblings at the first tremor) */
export const Pebbles: React.FC<{ t: number }> = ({ t }) => {
  const hop = (a: number, h: number) => (t >= a && t < a + 10 ? h * 4 * ((t - a) / 10) * (1 - (t - a) / 10) : 0);
  const big = hop(560, 7) + hop(572, 10) + hop(584, 15);
  const first = (k: number) => hop(70 + k * 2, 8 + 4 * hash(k)) + trem(t) * 2 * Math.abs(jit(t, k, 3)) * (t > 450 && t < 549 ? 1 : 0);
  const P = [[-210, -6], [-60, -10], [60, -4], [300, -8], [-460, -12]] as V[];
  return (
    <g>
      {P.map((p, k) => <ellipse key={k} cx={p[0]} cy={p[1] - first(k)} rx={6} ry={4} fill="#c4beb2" stroke="#3a3632" strokeWidth={1.5} />)}
      <ellipse cx={-30} cy={-3} rx={20 - big * 0.4} ry={4} fill="#000" opacity={0.3} />
      <ellipse cx={-30} cy={-13 - big} rx={17} ry={12} fill="#d6d0c4" stroke="#2c2926" strokeWidth={2.5} />
      <ellipse cx={-35} cy={-18 - big} rx={6} ry={3.5} fill="#fff" opacity={0.6} />
      {[560, 572, 584].map((a, i) => t >= a + 10 && t < a + 20 ? <ellipse key={i} cx={-30} cy={-4} rx={10 + (t - a - 10) * 2.5} ry={3 + (t - a - 10) * 0.5} fill="#cfc8ba" opacity={0.4 * (1 - (t - a - 10) / 10)} /> : null)}
    </g>
  );
};
export { bump };
