// YOU'RE NOT BEHIND (garage). CARS, owned by the CARS agent. Every vehicle in the film, the competitor's look: clean 2D side views
// with real proportions, flat paint + ONE darker shading band, dark outline, tyres with hubcaps. Local car space: x right, y up is
// negative, ground contact at y = 0, the car's FRONT faces +x (flip = true mirrors it to face left). A car is ~540 long, ~190 tall
// (1.6x a standing figure's height in length).
// Layers: CarsBack (after SetBack, before figures) and CarsFront (after held props). In night3am the classic moves to CarsFront from
// NIGHT_UNDER on so it covers the hero lying under it on the creeper.
import React from "react";
import { V, clamp, ease, hash, lerp, noise1 } from "../../kit/core";
import { A, B, FLOOR_Y, GOLD, INK, RED, SceneId, carStage, u } from "./tl";

export type CarState = { x: number; y: number; s: number; flip: boolean; hood: number; visible: boolean; stage?: number; tilt?: number };

// ================================================================ timing constants other agents use
/** night3am: from this frame the classic is drawn in CarsFront (over the hero lying under it) */
export const NIGHT_UNDER = 622;
/** redo: the old mechanic chalks REDO on the door between these frames (hand on redoChalk(t)) */
export const REDO_CHALK: [number, number] = [530, 546];
/** redo: the engine coughs black smoke (body sputters) */
export const REDO_SPUTTER: [number, number] = [500, 522];
/** booked: the black paint sweeps rear -> front across the classic (spray gun on sprayPoint(t)) */
export const PAINT: [number, number] = [852, 918];
/** garage tow: truck + car roll in, car lowered, chain off, truck drives off right */
export const TOW = { in: [930, 975] as const, lower: [975, 986] as const, unhook: 990, leave: [996, 1036] as const };
/** street: the hero is in the driver seat from this frame (CAST-B: hide him from here) */
export const IN_CAR = B.heroToCar[1] + 1;

// ================================================================ models (local geometry, front faces +x, ground y = 0)
type Model = {
  body: string; glass: string[]; wheels: [number, number]; r: number; arch: number; sill: number; belt: number;
  seams: number[]; handle: V; hinge: V; nose: V; hoodPanel: string; lamp: V; tail: V; pipe: V; roof: V; front: number; rear: number;
  shoulder: string; win: V;
};
const CLASSIC: Model = {
  // late-60s muscle coupe: long hood with a power bulge, low fastback roof, rear haunch kick
  body: "M -262 -34 L -272 -64 L -270 -104 Q -268 -116 -252 -118 L -200 -120 C -168 -140 -132 -168 -96 -176 L -10 -178 Q 6 -177 16 -170 L 78 -124 L 138 -121 L 150 -129 L 204 -128 L 212 -119 L 252 -116 Q 268 -115 272 -106 L 276 -64 L 268 -34 Z",
  glass: ["M 66 -125 L 12 -166 Q 6 -171 -4 -171 L -50 -171 L -50 -125 Z", "M -60 -125 L -60 -171 L -94 -171 C -122 -164 -146 -146 -172 -125 Z"],
  wheels: [-168, 172], r: 45, arch: 55, sill: -34, belt: -125, seams: [72, -54], handle: [-40, -108],
  hinge: [78, -124], nose: [272, -108], hoodPanel: "M 78 -124 L 252 -116 Q 268 -115 272 -106 L 258 -104 L 78 -114 Z",
  lamp: [270, -92], tail: [-270, -98], pipe: [-262, -28], roof: [-40, -178], front: 276, rear: -272,
  shoulder: "M 264 -98 L 80 -104 C -60 -106 -130 -110 -170 -116 L -262 -110", win: [6, -146],
};
const SPORTS: Model = {
  body: "M -256 -36 L -262 -70 Q -263 -96 -246 -104 L -200 -110 C -150 -128 -110 -150 -70 -156 L 0 -158 Q 20 -157 34 -148 L 100 -113 L 236 -93 Q 258 -89 262 -72 L 258 -46 L 246 -36 Z",
  glass: ["M 90 -115 L 30 -150 Q 20 -153 6 -153 L -40 -152 L -40 -115 Z", "M -50 -115 L -50 -151 L -66 -151 C -96 -146 -124 -132 -146 -115 Z"],
  wheels: [-168, 170], r: 42, arch: 51, sill: -36, belt: -115, seams: [96, -46], handle: [-32, -102],
  hinge: [100, -113], nose: [262, -78], hoodPanel: "M 100 -113 L 236 -93 Q 258 -89 262 -76 L 246 -80 L 100 -104 Z",
  lamp: [252, -84], tail: [-259, -90], pipe: [-250, -30], roof: [-30, -158], front: 262, rear: -263,
  shoulder: "M 250 -70 L 100 -84 C -20 -92 -120 -94 -250 -86", win: [10, -136],
};
const SEDAN: Model = {
  body: "M -246 -36 L -252 -70 Q -253 -100 -236 -108 L -160 -112 L -122 -166 Q -114 -176 -100 -176 L 10 -176 Q 22 -176 30 -168 L 92 -118 L 228 -106 Q 248 -102 251 -84 L 252 -50 L 244 -36 Z",
  glass: ["M 84 -120 L 26 -166 L -40 -166 L -40 -120 Z", "M -50 -120 L -50 -166 L -100 -166 Q -110 -166 -116 -158 L -144 -120 Z"],
  wheels: [-160, 160], r: 40, arch: 49, sill: -36, belt: -120, seams: [90, -45, -150], handle: [-30, -106],
  hinge: [92, -118], nose: [251, -92], hoodPanel: "M 92 -118 L 228 -106 Q 248 -102 251 -88 L 236 -94 L 92 -108 Z",
  lamp: [246, -90], tail: [-250, -94], pipe: [-240, -30], roof: [-45, -176], front: 252, rear: -253,
  shoulder: "M 246 -80 L 90 -94 L -248 -92", win: [20, -144],
};
const HATCH: Model = {
  body: "M -212 -36 L -220 -80 L -214 -150 Q -210 -170 -190 -172 L -60 -176 Q -40 -176 -28 -168 L 50 -118 L 196 -104 Q 214 -100 216 -84 L 218 -50 L 210 -36 Z",
  glass: ["M 42 -120 L -30 -164 L -80 -166 L -80 -120 Z", "M -90 -120 L -90 -166 L -188 -162 Q -200 -158 -202 -146 L -204 -120 Z"],
  wheels: [-140, 140], r: 38, arch: 46, sill: -36, belt: -120, seams: [48, -84], handle: [-66, -106],
  hinge: [50, -118], nose: [216, -90], hoodPanel: "M 50 -118 L 196 -104 Q 214 -100 216 -88 L 200 -94 L 50 -108 Z",
  lamp: [212, -90], tail: [-218, -112], pipe: [-206, -30], roof: [-110, -174], front: 218, rear: -220,
  shoulder: "M 212 -80 L 50 -94 L -216 -96", win: [-20, -144],
};
const PICKUP: Model = {
  body: "M -262 -36 L -266 -70 L -264 -128 L -76 -128 L -72 -136 L -60 -196 Q -56 -204 -44 -204 L 30 -204 Q 42 -204 50 -194 L 92 -134 L 240 -122 Q 262 -118 264 -100 L 266 -52 L 256 -36 Z",
  glass: ["M 84 -136 L 42 -194 L -10 -196 L -10 -136 Z", "M -20 -136 L -20 -196 L -48 -196 Q -54 -196 -56 -188 L -64 -136 Z"],
  wheels: [-180, 170], r: 44, arch: 54, sill: -36, belt: -136, seams: [90, -70, -250], handle: [-4, -118],
  hinge: [92, -134], nose: [264, -104], hoodPanel: "M 92 -134 L 240 -122 Q 262 -118 264 -104 L 248 -110 L 92 -124 Z",
  lamp: [260, -108], tail: [-264, -112], pipe: [-256, -30], roof: [-10, -204], front: 266, rear: -266,
  shoulder: "M 260 -94 L 92 -106 L -262 -100", win: [30, -164],
};

// ================================================================ small helpers
type Place = { x: number; y: number; s: number; flip: boolean };
const toW = (st: Place, p: V): V => [st.x + (st.flip ? -p[0] : p[0]) * st.s, st.y + p[1] * st.s];
const cTr = (st: Place) => `translate(${st.x.toFixed(2)} ${st.y.toFixed(2)}) scale(${(st.flip ? -st.s : st.s).toFixed(3)} ${st.s.toFixed(3)})`;
const DEG = 180 / Math.PI;
const HIDDEN: CarState = { x: 0, y: FLOOR_Y, s: 1, flip: false, hood: 0, visible: false };

// ================================================================ defs
export const CarsDefs: React.FC = () => (
  <defs>
    <linearGradient id="gc-chrome" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#ffffff" /><stop offset="0.45" stopColor="#c9ced6" /><stop offset="0.55" stopColor="#7d838c" /><stop offset="1" stopColor="#e6e9ee" />
    </linearGradient>
    <radialGradient id="gc-hub" cx="0.4" cy="0.35" r="0.7">
      <stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor="#c3c8cf" /><stop offset="1" stopColor="#6d737b" />
    </radialGradient>
    <linearGradient id="gc-glint" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.5" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
    </linearGradient>
    <radialGradient id="gc-beam" cx="0" cy="0.5" r="1">
      <stop offset="0" stopColor="#fff6d8" stopOpacity="0.55" /><stop offset="1" stopColor="#fff6d8" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="gc-amber" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#ffd27a" stopOpacity="0.9" /><stop offset="1" stopColor="#ffb02e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="gc-puff" cx="0.45" cy="0.4" r="0.6">
      <stop offset="0" stopColor="#17181b" /><stop offset="0.65" stopColor="#222428" stopOpacity="0.92" /><stop offset="1" stopColor="#2a2c30" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="gc-puffL" cx="0.45" cy="0.4" r="0.6">
      <stop offset="0" stopColor="#d2d5da" /><stop offset="0.7" stopColor="#a0a4ab" /><stop offset="1" stopColor="#8a8e95" stopOpacity="0" />
    </radialGradient>
    <filter id="gc-night"><feColorMatrix type="matrix" values="0.6 0 0 0 0  0 0.63 0 0 0  0 0 0.72 0 0  0 0 0 1 0" /></filter>
    <filter id="gc-dark"><feColorMatrix type="matrix" values="0.36 0 0 0 0  0 0.37 0 0 0  0 0 0.42 0 0  0 0 0 1 0" /></filter>
    <filter id="gc-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="gc-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="14" /></filter>
  </defs>
);

// ================================================================ wheel
type WheelKind = "bare" | "steel" | "dark" | "chrome" | "sport";
const Wheel: React.FC<{ cx: number; cy: number; r: number; rot: number; kind: WheelKind }> = ({ cx, cy, r, rot, kind }) => {
  const rim = kind === "chrome" ? "url(#gc-hub)" : kind === "sport" ? "#2b2e34" : kind === "dark" ? "#24272c" : kind === "bare" ? "#5e564e" : "#6d7178";
  const spokes = kind === "chrome" ? 6 : 5;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#141518" stroke={INK} strokeWidth={3} />
      <circle cx={cx} cy={cy} r={r * 0.86} fill="none" stroke="#2c2e33" strokeWidth={2.5} />
      <circle cx={cx} cy={cy} r={r * 0.6} fill={rim} stroke={INK} strokeWidth={2.5} />
      <g transform={`rotate(${rot.toFixed(1)} ${cx} ${cy})`}>
        {Array.from({ length: spokes }, (_, i) => {
          const a = (i / spokes) * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          if (kind === "sport") return <line key={i} x1={cx + ca * r * 0.14} y1={cy + sa * r * 0.14} x2={cx + ca * r * 0.56} y2={cy + sa * r * 0.56} stroke="#b9bec6" strokeWidth={r * 0.13} strokeLinecap="round" />;
          if (kind === "chrome") return <line key={i} x1={cx + ca * r * 0.18} y1={cy + sa * r * 0.18} x2={cx + ca * r * 0.55} y2={cy + sa * r * 0.55} stroke="#6f757e" strokeWidth={2.4} />;
          return <circle key={i} cx={cx + ca * r * 0.32} cy={cy + sa * r * 0.32} r={r * 0.06} fill={kind === "bare" ? "#3b342e" : "#2d3035"} />;
        })}
      </g>
      <circle cx={cx} cy={cy} r={r * 0.17} fill={kind === "chrome" ? "#eef1f4" : "#3a3d43"} stroke={INK} strokeWidth={1.5} />
      {kind === "chrome" && <path d={`M ${cx - r * 0.38} ${cy - r * 0.3} A ${r * 0.48} ${r * 0.48} 0 0 1 ${cx + r * 0.1} ${cy - r * 0.47}`} fill="none" stroke="#fff" strokeWidth={2.5} strokeOpacity={0.8} />}
    </g>
  );
};

// ================================================================ the generic car
type Paint = {
  body: string; band: string; hi?: string; glass?: string; wheel?: WheelKind | "blocks"; bumpers?: "chrome" | "dull" | "rust" | "none";
  lights?: number; tail?: boolean; hood?: number; rot?: number; glint?: number | null; stripe?: string; doorMissing?: boolean;
  brokenGlass?: boolean; tape?: boolean; detail?: React.ReactNode; tilt?: number; driver?: boolean;
};
const Car: React.FC<{ m: Model; p: Paint; cid: string }> = ({ m, p, cid }) => {
  const [rx, fx] = m.wheels;
  const hood = clamp(p.hood ?? 0);
  const rot = p.rot ?? 0;
  const lights = p.lights ?? 0;
  const glass = p.glass ?? "#1c2129";
  const bump = p.bumpers ?? "dull";
  const bumpFill = bump === "chrome" ? "url(#gc-chrome)" : bump === "rust" ? "#6a4a36" : "#5d6168";
  const arch = (cx: number) => `M ${cx - m.arch} ${m.sill} A ${m.arch} ${m.arch} 0 0 1 ${cx + m.arch} ${m.sill} Z`;
  const tiltT = p.tilt ? `rotate(${(-p.tilt).toFixed(2)} ${rx} 0)` : undefined;
  const plain = !p.brokenGlass && !p.tape;
  return (
    <g transform={tiltT}>
      {lights > 0 && <ellipse cx={m.lamp[0] + 150} cy={m.lamp[1] + 14} rx={170} ry={46} fill="url(#gc-beam)" opacity={lights} />}
      <clipPath id={cid}><path d={m.body} /></clipPath>
      <path d={m.body} fill={p.body} />
      <g clipPath={`url(#${cid})`}>
        {/* the ONE shading band: the lower body below the shoulder crease */}
        <path d={`${m.shoulder} L -400 40 L 400 40 Z`} fill={p.band} opacity={0.85} />
        <rect x={-400} y={m.sill - 16} width={800} height={30} fill={p.band} />
        {p.hi && <path d={m.shoulder} fill="none" stroke={p.hi} strokeWidth={4} strokeOpacity={0.7} transform="translate(0 -6)" />}
        {p.detail}
        {p.doorMissing && (
          <g>
            <path d={`M ${m.seams[0]} ${m.belt + 2} L ${m.seams[0] - 2} ${m.sill + 2} L ${m.seams[1]} ${m.sill + 2} L ${m.seams[1]} ${m.belt + 2} Z`} fill="#0f1114" />
            <path d={`M ${m.seams[1] + 14} ${m.belt - 30} L ${m.seams[1] + 30} ${m.sill - 10} L ${m.seams[1] + 70} ${m.sill - 10} L ${m.seams[1] + 64} ${m.belt + 30} Z`} fill="#2a2622" />
          </g>
        )}
        {p.glint != null && <rect x={p.glint - 60} y={-260} width={120} height={300} fill="url(#gc-glint)" transform="skewX(-28)" />}
      </g>
      {/* glass */}
      {m.glass.map((g, i) => {
        const open = !!p.doorMissing && i === 0;
        return (
          <g key={i}>
            <path d={g} fill={open ? "#0f1114" : p.brokenGlass ? "#0b0c0f" : glass} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            {!open && plain && (
              <g>
                <clipPath id={`${cid}-g${i}`}><path d={g} /></clipPath>
                <g clipPath={`url(#${cid}-g${i})`}>
                  {p.driver && i === 0 && (
                    <g>
                      <path d={`M ${m.win[0] - 60} ${m.belt + 4} Q ${m.win[0] - 22} ${m.win[1] + 14} ${m.win[0] + 16} ${m.belt + 4} Z`} fill="#f4f4f2" stroke={INK} strokeWidth={2.5} />
                      <circle cx={m.win[0] - 22} cy={m.win[1] - 4} r={25} fill="#f4f4f2" stroke={INK} strokeWidth={2.5} />
                    </g>
                  )}
                  <path d="M -300 -120 L -250 -120 L -160 -230 L -210 -230 Z" transform={`translate(${i === 0 ? 190 : 60} 0)`} fill="#ffffff" opacity={0.12} />
                </g>
              </g>
            )}
            {p.brokenGlass && !open && (
              <g>
                <clipPath id={`${cid}-b${i}`}><path d={g} /></clipPath>
                <g clipPath={`url(#${cid}-b${i})`} fill="#9aa4ad" opacity={0.55}>
                  <path d="M -400 -100 L -100 -100 L -150 -160 L -170 -122 L -200 -150 L -230 -112 Z" transform={i === 0 ? "translate(250 -20)" : "translate(-10 -20)"} />
                  <path d="M -200 -260 L 200 -260 L 60 -170 L 40 -200 L 10 -172 L -20 -210 Z" />
                </g>
              </g>
            )}
            {p.tape && !open && (
              <g>
                <path d={g} fill="#c9bd98" stroke="#d8c27a" strokeWidth={7} strokeLinejoin="round" />
                <path d={g} fill="none" stroke={INK} strokeWidth={2} />
              </g>
            )}
          </g>
        );
      })}
      {/* door seams + handle */}
      <g stroke={INK} strokeWidth={2.5} strokeOpacity={0.75} fill="none">
        {m.seams.map((sx, i) => <line key={i} x1={sx} y1={m.belt} x2={sx - (i === 0 ? 4 : 0)} y2={m.sill - 2} />)}
      </g>
      {!p.doorMissing && <rect x={m.handle[0] - 12} y={m.handle[1] - 3} width={24} height={6} rx={3} fill={bump === "chrome" ? "url(#gc-chrome)" : "#2a2d33"} stroke={INK} strokeWidth={1.2} />}
      {p.stripe && <path d={m.shoulder} fill="none" stroke={p.stripe} strokeWidth={3.5} transform="translate(0 4)" />}
      {/* lamps */}
      <rect x={m.lamp[0] - 6} y={m.lamp[1] - 9} width={12} height={18} rx={4} fill={lights > 0 ? "#fff8e2" : p.tape ? "#d8c27a" : "#bfc4cb"} stroke={INK} strokeWidth={2} />
      <rect x={m.tail[0] - 5} y={m.tail[1] - 10} width={10} height={20} rx={3} fill={p.tail === false ? "#4a2a2a" : p.tape ? "#d8c27a" : "#b3262a"} stroke={INK} strokeWidth={2} />
      {/* bumpers */}
      {bump !== "none" && (
        <g>
          <rect x={m.front - 10} y={m.sill - 30} width={22} height={13} rx={5} fill={bumpFill} stroke={INK} strokeWidth={2.5} />
          <rect x={m.rear - 12} y={m.sill - 30 + (bump === "rust" ? 9 : 0)} width={22} height={13} rx={5} fill={bumpFill} stroke={INK} strokeWidth={2.5} transform={bump === "rust" ? `rotate(-9 ${m.rear} ${m.sill - 24})` : undefined} />
        </g>
      )}
      <rect x={m.pipe[0] - 16} y={m.pipe[1] - 4} width={18} height={8} rx={3} fill="#3c3f45" stroke={INK} strokeWidth={1.5} />
      {/* body outline on top */}
      <path d={m.body} fill="none" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      {/* engine bay (only with the hood up) */}
      {hood > 0.02 && (
        <g>
          <path d={`M ${m.hinge[0]} ${m.hinge[1] + 2} L ${m.nose[0] - 8} ${m.nose[1] + 4} L ${m.nose[0] - 14} ${m.nose[1] + 14} L ${m.hinge[0] + 6} ${m.hinge[1] + 14} Z`} fill="#0e0f12" />
          <g stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
            <rect x={m.hinge[0] + 26} y={m.hinge[1] - 14} width={(m.nose[0] - m.hinge[0]) * 0.55} height={26} rx={4} fill="#6f747c" />
            <rect x={m.hinge[0] + 34} y={m.hinge[1] - 24} width={(m.nose[0] - m.hinge[0]) * 0.38} height={12} rx={3} fill="#8c9199" />
            <ellipse cx={m.hinge[0] + 30 + (m.nose[0] - m.hinge[0]) * 0.62} cy={m.hinge[1] - 10} rx={24} ry={10} fill="#4c5058" />
            {[0, 1, 2, 3].map((k) => <line key={k} x1={m.hinge[0] + 44 + k * 18} y1={m.hinge[1] - 22} x2={m.hinge[0] + 44 + k * 18} y2={m.hinge[1] - 14} strokeWidth={2} />)}
          </g>
          <g transform={`rotate(${(-hood * 60).toFixed(2)} ${m.hinge[0]} ${m.hinge[1]})`}>
            <path d={m.hoodPanel} fill={p.body} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          </g>
        </g>
      )}
      {/* arches + wheels */}
      <path d={arch(rx)} fill="#0b0c0f" stroke={INK} strokeWidth={3} />
      <path d={arch(fx)} fill="#0b0c0f" stroke={INK} strokeWidth={3} />
      {p.wheel === "blocks"
        ? [rx, fx].map((cx, i) => (
          <g key={i} stroke={INK} strokeWidth={2.5}>
            <rect x={cx - 34} y={-40} width={68} height={22} fill="#7a6650" />
            <rect x={cx - 28} y={-20} width={56} height={20} fill="#6a5843" />
            <line x1={cx - 30} y1={-29} x2={cx + 26} y2={-31} strokeOpacity={0.4} strokeWidth={1.5} />
            <line x1={cx - 24} y1={-10} x2={cx + 20} y2={-9} strokeOpacity={0.4} strokeWidth={1.5} />
          </g>
        ))
        : [rx, fx].map((cx, i) => <Wheel key={i} cx={cx} cy={-m.r} r={m.r} rot={rot} kind={(p.wheel ?? "steel") as WheelKind} />)}
      <ellipse cx={(m.front + m.rear) / 2} cy={2} rx={(m.front - m.rear) / 2 + 10} ry={7} fill="#000" opacity={0.35} />
      {lights > 0 && <ellipse cx={m.lamp[0] + 4} cy={m.lamp[1]} rx={22} ry={16} fill="#fff4cf" opacity={0.6 * lights} filter="url(#gc-glow)" />}
    </g>
  );
};

// ================================================================ the classic, by restoration stage
const rustDetail = (heavy: boolean) => (
  <g>
    {[[-220, -70, 40, 22], [-120, -150, 30, 14], [150, -80, 46, 20], [30, -60, 34, 16], [-60, -170, 26, 10], [220, -112, 30, 8], [-240, -110, 22, 10], [100, -116, 40, 7]].map(([x, y, rx, ry], i) => (
      <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill={i % 2 ? "#8a5434" : "#3e2a20"} opacity={0.85} transform={`rotate(${((hash(i) - 0.5) * 30).toFixed(1)} ${x} ${y})`} />
    ))}
    {heavy && [[-190, -50, 14], [80, -48, 11], [200, -52, 9]].map(([x, y, r], i) => (
      <path key={i} d={`M ${x - r} ${y} L ${x - r * 0.3} ${y - r} L ${x + r} ${y - r * 0.4} L ${x + r * 0.6} ${y + r * 0.6} Z`} fill="#0b0c0f" />
    ))}
  </g>
);
const classicPaint = (stage: number, t: number): Paint => {
  if (stage < 1) return { body: "#5e4536", band: "#433128", wheel: "blocks", bumpers: "rust", doorMissing: true, brokenGlass: true, tail: false, detail: rustDetail(true) };
  if (stage < 2) return { body: "#5e4536", band: "#433128", wheel: "bare", bumpers: "rust", doorMissing: true, brokenGlass: true, tail: false, detail: rustDetail(true) };
  if (stage < 3) return {
    body: "#5e4536", band: "#433128", wheel: "steel", bumpers: "dull", tail: false,
    detail: (
      <g>
        {rustDetail(false)}
        <rect x={-54} y={-200} width={124} height={200} fill="#8b8e93" />
        <rect x={-54} y={-62} width={124} height={40} fill="#6c6f74" />
        <path d="M 150 -140 L 280 -140 L 280 0 L 120 0 Z" fill="#55606d" />
        <path d="M 150 -76 L 280 -72 L 280 0 L 120 0 Z" fill="#434c57" />
        <rect x={-210} y={-96} width={60} height={34} fill="#8a3b2c" opacity={0.9} />
      </g>
    ),
  };
  if (stage < 3.5) return { body: "#8c8f94", band: "#6d7075", wheel: "steel", bumpers: "none", tail: false };
  if (stage < 4) return {
    body: "#a6a8ac", band: "#86898e", wheel: "steel", bumpers: "none", tape: true, tail: false,
    detail: (
      <g fill="none" stroke="#ffffff" strokeOpacity={0.22} strokeWidth={2}>
        {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={-220 + i * 55} cy={-80 - (i % 3) * 22} r={14 + (i % 3) * 5} />)}
      </g>
    ),
  };
  if (stage < 5) return { body: "#1a1c20", band: "#0e0f12", hi: "#5d636d", wheel: "dark", bumpers: "none", tail: false };
  const g = -380 + ((t * 13) % 1000);
  return { body: "#15171b", band: "#0b0c0e", hi: "#8a929e", wheel: "chrome", bumpers: "chrome", stripe: GOLD, lights: 1, tail: true, glint: g };
};

// ================================================================ states
const towX = (t: number) => lerp(A.garage.towFrom, A.garage.carStop, ease.out(u(t, TOW.in[0], TOW.in[1])));
const drive = (t: number) => { const k = u(t, B.driveOff[0], B.driveOff[1]); return k * k; };

export const classicAt = (id: SceneId, t: number): CarState => {
  const stage = carStage(t);
  switch (id) {
    case "junkyard": return { x: A.junkyard.car, y: FLOOR_Y - 6, s: 1, flip: false, hood: 0, visible: true, stage: 0 };
    case "night3am": return { x: A.night3am.car, y: FLOOR_Y, s: 1, flip: false, hood: 0, visible: true, stage: 2 };
    case "certified": return { x: A.certified.car, y: FLOOR_Y - 30, s: 0.92, flip: false, hood: 0, visible: true, stage: 3 };
    case "open": return { x: A.open.car, y: FLOOR_Y, s: 1, flip: true, hood: 0, visible: true, stage: 3.5 };
    case "booked": return { x: A.booked.car, y: 1255, s: 0.8, flip: false, hood: 0, visible: true, stage: 4 };
    case "street": {
      const x = lerp(A.street.classic, A.street.driveTo, drive(t));
      const launch = u(t, B.driveOff[0], B.driveOff[0] + 8) * (1 - u(t, B.driveOff[0] + 14, B.driveOff[0] + 30));
      return { x, y: FLOOR_Y, s: 1, flip: true, hood: 0, visible: true, stage: Math.max(5, stage), tilt: launch * 1.6 };
    }
    default: return HIDDEN;
  }
};

export const sportsAt = (id: SceneId, t: number): CarState => {
  if (id !== "garage") return HIDDEN;
  const lift = 1 - u(t, TOW.lower[0], TOW.lower[1]);
  const hood = t < B.hoodClose[0] ? ease.out(u(t, B.hoodOpen[0], B.hoodOpen[1])) : 1 - ease.in(u(t, B.hoodClose[0], B.hoodClose[1]));
  // the ROAR rocks the body on its springs (nose up, settles)
  const rock = t >= B.ROAR ? 1.8 * Math.exp(-(t - B.ROAR) / 7) * Math.cos((t - B.ROAR) * 0.8) : 0;
  return { x: towX(t), y: FLOOR_Y, s: 1, flip: false, hood, visible: true, tilt: lift * 3.4 + rock };
};

/** the customer car in the redo room: hood up, front faces LEFT (toward the hero at 420) */
const redoAt = (t: number): CarState => {
  const sp = t >= REDO_SPUTTER[0] && t < REDO_SPUTTER[1] ? 1 : 0;
  return { x: A.redo.car + sp * noise1(t * 2.3, 4) * 2.5, y: FLOOR_Y - sp * Math.abs(noise1(t * 3.1, 9)) * 2, s: 1, flip: true, hood: 1, visible: true };
};

// ================================================================ points other agents need (world coords)
/** where a hand works on the engine: redo = the customer car's bay; garage = Tom's car's bay; else the classic's front fender */
export const hoodPoint = (id: SceneId, t: number): V => {
  if (id === "redo") return toW(redoAt(t), [SEDAN.hinge[0] + 80, SEDAN.hinge[1] - 4]);
  if (id === "garage") return toW(sportsAt(id, t), [SPORTS.hinge[0] + 92, SPORTS.hinge[1] + 4]);
  return toW(classicAt(id, t), [200, -122]);
};
/** the hood's front edge as it swings (the hand lifting / pressing the hood holds this) */
export const hoodEdgePoint = (id: SceneId, t: number): V => {
  const st = id === "redo" ? redoAt(t) : id === "garage" ? sportsAt(id, t) : classicAt(id, t);
  const m = id === "redo" ? SEDAN : id === "garage" ? SPORTS : CLASSIC;
  const a = -st.hood * 60 * (Math.PI / 180);
  const dx = m.nose[0] - m.hinge[0], dy = m.nose[1] - m.hinge[1];
  return toW(st, [m.hinge[0] + dx * Math.cos(a) - dy * Math.sin(a), m.hinge[1] + dx * Math.sin(a) + dy * Math.cos(a)]);
};
/** the driver door handle (feet at [x, FLOOR_Y]); street = the classic, garage = Tom's sports car */
export const doorPoint = (id: SceneId, t: number): V => {
  if (id === "garage") return toW(sportsAt(id, t), SPORTS.handle);
  return toW(classicAt(id, t), CLASSIC.handle);
};
/** the classic's roof centre (junkyard: the hero pats it) */
export const roofPoint = (id: SceneId, t: number): V => toW(classicAt(id, t), CLASSIC.roof);
/** the classic's side-window centre (junkyard: where the SCRAP $500 card hangs) */
export const windshieldPoint = (id: SceneId, t: number): V => toW(classicAt(id, t), CLASSIC.win);
/** night3am: the hero lying under the classic on the creeper: head under the car, feet sticking out past the rear bumper (x 350) */
export const underCar = { head: [560, FLOOR_Y - 20] as V, feet: [262, FLOOR_Y - 14] as V, creeperY: FLOOR_Y - 8 };

// ---------------------------------------------------------------- REDO chalk strokes (world, letters 54 tall, on the doors)
const REDO_O: V = [568, 1222];
const strokesREDO = (): V[][] => {
  const L = (o: number, pts: V[]): V[] => pts.map(([x, y], i) => [REDO_O[0] + o + x + (hash(o * 7 + i) - 0.5) * 3, REDO_O[1] + y + (hash(o * 13 + i + 50) - 0.5) * 3] as V);
  const O: V[] = Array.from({ length: 17 }, (_, i) => { const a = -Math.PI / 2 - (i / 16) * Math.PI * 2; return [18 + Math.cos(a) * 17, 27 + Math.sin(a) * 27] as V; });
  return [
    L(0, [[0, 54], [0, 0]]), L(0, [[0, 0], [18, 0], [30, 6], [32, 14], [30, 22], [18, 28], [0, 28]]), L(0, [[12, 28], [34, 54]]),
    L(48, [[30, 0], [0, 0], [0, 54], [30, 54]]), L(48, [[0, 27], [24, 27]]),
    L(94, [[0, 0], [0, 54]]), L(94, [[0, 0], [16, 1], [30, 10], [35, 27], [30, 44], [16, 53], [0, 54]]),
    L(144, O),
  ];
};
const REDO_STROKES = strokesREDO();
const segLen = (a: V, b: V) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const REDO_TOTAL = REDO_STROKES.reduce((s, st) => s + st.slice(1).reduce((q, p, i) => q + segLen(st[i], p), 0), 0);
const redoPartial = (k: number): { paths: V[][]; tip: V } => {
  let left = clamp(k) * REDO_TOTAL;
  const paths: V[][] = [];
  let tip: V = REDO_STROKES[0][0];
  for (const st of REDO_STROKES) {
    if (left <= 0) break;
    const out: V[] = [st[0]];
    tip = st[0];
    for (let i = 1; i < st.length; i++) {
      const l = segLen(st[i - 1], st[i]);
      if (left >= l) { out.push(st[i]); left -= l; tip = st[i]; }
      else { const f = left / l; tip = [lerp(st[i - 1][0], st[i][0], f), lerp(st[i - 1][1], st[i][1], f)]; out.push(tip); left = 0; break; }
    }
    paths.push(out);
  }
  return { paths, tip };
};
const redoK = (t: number) => u(t, REDO_CHALK[0], REDO_CHALK[1]);
/** redo: the world point of the chalk tip (the old mechanic's hand); start point before, end point after */
export const redoChalk = (t: number): V => redoPartial(Math.max(0.0001, redoK(t))).tip;

// ---------------------------------------------------------------- booked: the black paint sweep
const PAINT_REAR = -275, PAINT_FRONT = 280;
const paintLocal = (t: number) => lerp(PAINT_REAR, PAINT_FRONT, ease.inOut(u(t, PAINT[0], PAINT[1])));
/** booked: the spray gun target on the classic's side (world) */
export const sprayPoint = (t: number): V => toW(classicAt("booked", t), [paintLocal(t) + 6, -110 + Math.sin(t * 0.55) * 55]);

// ================================================================ smoke
type Puff = { x: number; y: number; r: number; o: number; light?: boolean };
const Puffs: React.FC<{ puffs: Puff[] }> = ({ puffs }) => (
  <g>{puffs.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={p.light ? "url(#gc-puffL)" : "url(#gc-puff)"} opacity={p.o} />)}</g>
);
/** puffs emitted every `every` frames from src(te) while dens(te) beats a hash */
const stream = (t: number, t0: number, t1: number, every: number, life: number, src: (te: number) => V, dens: (te: number) => number, drift: V, r0: number, r1: number, seed: number, light = false): Puff[] => {
  const out: Puff[] = [];
  const k0 = Math.max(Math.ceil(t0 / every), Math.ceil((t - life) / every)), k1 = Math.floor(Math.min(t, t1) / every);
  for (let k = k0; k <= k1; k++) {
    const te = k * every, age = (t - te) / life;
    if (age < 0 || age > 1) continue;
    const d = dens(te);
    if (d <= hash(k * 3.1 + seed)) continue;
    const [sx, sy] = src(te);
    const wob = (hash(k + seed * 7) - 0.5) * 30;
    out.push({ x: sx + drift[0] * age * life + wob * age, y: sy + drift[1] * age * life, r: lerp(r0, r1, ease.out(age)) * (0.8 + hash(k + seed) * 0.4), o: Math.min(1, (1 - age) * 1.4) * Math.min(1, age * 6) * 0.95 * Math.min(1, d * 1.5), light });
  }
  return out;
};

// ================================================================ tow truck (faces right; boom at the rear, chain to the car's nose)
const TowTruck: React.FC<{ t: number; rot: number }> = ({ t, rot }) => {
  const flash = Math.sin(t * 0.9) > 0 ? 1 : 0.25;
  const cab = "M 92 -60 L 92 -254 Q 94 -264 106 -264 L 196 -264 Q 210 -264 216 -250 L 246 -160 L 252 -150 L 256 -80 L 250 -50 L 92 -50 Z";
  return (
    <g>
      <ellipse cx={0} cy={2} rx={250} ry={8} fill="#000" opacity={0.35} />
      <path d="M -60 -120 L -248 -206 L -238 -220 L -40 -132 Z" fill="#8f949b" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <line x1={-130} y1={-120} x2={-200} y2={-190} stroke={INK} strokeWidth={6} />
      <line x1={-130} y1={-120} x2={-200} y2={-190} stroke="#6b7078" strokeWidth={3} />
      <circle cx={-244} cy={-210} r={8} fill="#55595f" stroke={INK} strokeWidth={2} />
      <rect x={-232} y={-96} width={330} height={30} fill="#2a2d32" stroke={INK} strokeWidth={3} />
      <rect x={-238} y={-128} width={330} height={32} fill="#dfe1e4" />
      <rect x={-238} y={-108} width={330} height={12} fill="#b5b9bf" />
      <rect x={-238} y={-128} width={330} height={32} fill="none" stroke={INK} strokeWidth={3} />
      <path d={cab} fill="#eceef0" />
      <path d="M 92 -110 L 254 -110 L 256 -80 L 250 -50 L 92 -50 Z" fill="#b5b9bf" />
      <path d={cab} fill="none" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d="M 150 -246 L 196 -246 Q 204 -246 207 -238 L 232 -164 L 150 -164 Z" fill="#1c2129" stroke={INK} strokeWidth={3} />
      <path d="M 106 -246 L 140 -246 L 140 -164 L 106 -164 Z" fill="#1c2129" stroke={INK} strokeWidth={3} />
      <path d="M 190 -246 L 204 -246 L 170 -170 L 156 -170 Z" fill="#fff" opacity={0.1} />
      <line x1={146} y1={-160} x2={146} y2={-56} stroke={INK} strokeWidth={2.5} />
      <rect x={124} y={-148} width={18} height={6} rx={3} fill="#2a2d33" />
      <rect x={246} y={-118} width={12} height={18} rx={3} fill="#fff4cf" stroke={INK} strokeWidth={2} />
      <rect x={242} y={-68} width={22} height={16} rx={4} fill="#5d6168" stroke={INK} strokeWidth={2.5} />
      <rect x={120} y={-278} width={70} height={14} rx={5} fill={flash > 0.5 ? "#ffc24a" : "#8a6420"} stroke={INK} strokeWidth={2.5} />
      <ellipse cx={155} cy={-272} rx={70} ry={40} fill="url(#gc-amber)" opacity={flash * 0.9} />
      {[-150, 170].map((cx, i) => (
        <g key={i}>
          <path d={`M ${cx - 56} -50 A 56 56 0 0 1 ${cx + 56} -50 Z`} fill="#0b0c0f" stroke={INK} strokeWidth={3} />
          <Wheel cx={cx} cy={-46} r={46} rot={rot} kind="steel" />
        </g>
      ))}
    </g>
  );
};

// ================================================================ a 4-post lift (local: base centre at 0,0; runway at -h)
const Lift4: React.FC<{ x: number; y: number; s: number; h: number; L: number; children?: React.ReactNode }> = ({ x, y, s, h, L, children }) => {
  const px = L / 2 + 26;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[-px, px].map((q, i) => (
        <g key={i}>
          <rect x={q - 12} y={-h - 150} width={24} height={h + 150} fill="#5c6169" stroke={INK} strokeWidth={3} />
          <rect x={q - 5} y={-h - 140} width={10} height={h + 130} fill="#454950" />
        </g>
      ))}
      <rect x={-px - 16} y={-h - 160} width={2 * px + 32} height={16} fill="#5c6169" stroke={INK} strokeWidth={3} />
      <g transform={`translate(0 ${-h})`}>{children}</g>
      <rect x={-px} y={-h} width={2 * px} height={16} fill="#3e4249" stroke={INK} strokeWidth={3} />
      {[-px, px].map((q, i) => <rect key={i} x={q - 22} y={-18} width={44} height={18} fill="#454950" stroke={INK} strokeWidth={3} />)}
    </g>
  );
};

// ================================================================ per-scene drawing
const ClassicCar: React.FC<{ id: SceneId; t: number; cid: string }> = ({ id, t, cid }) => {
  const st = classicAt(id, t);
  if (!st.visible) return null;
  const p = classicPaint(st.stage ?? carStage(t), t);
  if (id === "street") {
    const dist = st.x - A.street.classic;
    p.rot = ((st.flip ? -dist : dist) / CLASSIC.r) * DEG;
    p.tilt = st.tilt;
    p.driver = t >= IN_CAR;
  }
  const bob = id === "street" && t >= B.driveOff[0] ? Math.sin(t * 0.9) * 0.8 : 0;
  return <g transform={cTr({ ...st, y: st.y + bob })}><Car m={CLASSIC} p={p} cid={cid} /></g>;
};

const ClassicBooked: React.FC<{ t: number }> = ({ t }) => {
  const st = classicAt("booked", t);
  const e = paintLocal(t);
  return (
    <g transform={cTr(st)} filter="url(#gc-night)">
      <Car m={CLASSIC} p={classicPaint(3.5, t)} cid="gc-bk0" />
      <clipPath id="gc-bk-clip"><rect x={-400} y={-400} width={e + 400} height={500} /></clipPath>
      <g clipPath="url(#gc-bk-clip)"><Car m={CLASSIC} p={classicPaint(4, t)} cid="gc-bk1" /></g>
      {t > PAINT[0] && t < PAINT[1] + 6 && Array.from({ length: 6 }, (_, i) => (
        <circle key={i} cx={e + 14 + hash(i + Math.floor(t)) * 24} cy={-60 - hash(i * 3 + Math.floor(t)) * 120} r={6 + hash(i * 5) * 10} fill="#dfe2e6" opacity={0.25} filter="url(#gc-soft)" />
      ))}
    </g>
  );
};

const RedoCar: React.FC<{ t: number }> = ({ t }) => {
  const st = redoAt(t);
  const k = redoK(t);
  const { paths } = redoPartial(k);
  const exhaust = stream(t, REDO_SPUTTER[0] + 2, REDO_SPUTTER[1], 4, 26, () => toW(st, SEDAN.pipe), (te) => (hash(te * 0.37) > 0.3 ? 1 : 0), [2.2, -1.4], 14, 56, 8);
  const pts = (pp: V[], dx = 0, dy = 0) => pp.map((q) => `${(q[0] + dx).toFixed(1)},${(q[1] + dy).toFixed(1)}`).join(" ");
  return (
    <g>
      <g transform={cTr(st)}>
        <Car m={SEDAN} p={{ body: "#5b6572", band: "#454d58", hi: "#8b95a3", wheel: "steel", bumpers: "dull", hood: st.hood, tail: true }} cid="gc-redo" />
      </g>
      {k > 0 && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {paths.map((pp, i) => <polyline key={`a${i}`} points={pts(pp)} stroke={RED} strokeWidth={8} />)}
          {paths.map((pp, i) => <polyline key={`b${i}`} points={pts(pp, 1.5, -1.5)} stroke="#ff9a8a" strokeWidth={2} strokeOpacity={0.55} strokeDasharray="5 7" />)}
        </g>
      )}
      <Puffs puffs={exhaust} />
    </g>
  );
};

/** redo: the engine's black cough, drawn OVER the hero (CarsFront) so it hits him in the face */
const RedoSmoke: React.FC<{ t: number }> = ({ t }) => {
  const st = redoAt(t);
  const bay = toW(st, [SEDAN.hinge[0] + 90, SEDAN.hinge[1] - 10]);
  return <Puffs puffs={stream(t, REDO_SPUTTER[0], REDO_SPUTTER[1] + 4, 2, 36, () => bay, (te) => (te < REDO_SPUTTER[1] ? 1 : 0), [0.5, -3.8], 18, 90, 3)} />;
};

/** helpwanted: a car up on a lift seen through the half-open roller door, clipped to the opening */
export const HW_OPENING = { x0: 650, x1: 1050, y0: 960 };
const HelpWantedLift: React.FC = () => (
  <g>
    <clipPath id="gc-hw"><rect x={HW_OPENING.x0} y={HW_OPENING.y0} width={HW_OPENING.x1 - HW_OPENING.x0} height={FLOOR_Y - HW_OPENING.y0 + 4} /></clipPath>
    <g clipPath="url(#gc-hw)" filter="url(#gc-dark)">
      <Lift4 x={850} y={FLOOR_Y - 20} s={0.78} h={150} L={500}>
        <Car m={SEDAN} p={{ body: "#7d838c", band: "#5d636b", hi: "#b0b6be", wheel: "steel", bumpers: "dull", tail: true }} cid="gc-hwcar" />
      </Lift4>
    </g>
  </g>
);

const GarageBays: React.FC = () => (
  <g filter="url(#gc-night)">
    <Lift4 x={120} y={1262} s={0.6} h={250} L={500}>
      <Car m={SEDAN} p={{ body: "#c4c8ce", band: "#979ca4", hi: "#f0f2f5", wheel: "chrome", bumpers: "chrome", tail: true }} cid="gc-bay1" />
    </Lift4>
    <Lift4 x={440} y={1262} s={0.6} h={180} L={440}>
      <Car m={HATCH} p={{ body: "#30363f", band: "#22272e", hi: "#7c8592", wheel: "sport", bumpers: "chrome", tail: true, hood: 0.9 }} cid="gc-bay2" />
    </Lift4>
  </g>
);

const SportsCar: React.FC<{ t: number }> = ({ t }) => {
  const st = sportsAt("garage", t);
  const roar = t >= B.ROAR && t < B.ROAR + 10;
  const shake: V = roar ? [noise1(t * 3.7, 2) * 4, noise1(t * 4.1, 5) * 3] : [0, 0];
  const lightsOn = t >= B.ROAR ? Math.min(1, 0.75 + Math.exp(-(t - B.ROAR) / 4) * 0.8) : 0;
  const rot = ((st.x - A.garage.towFrom) / SPORTS.r) * DEG;
  const sp = { ...st, x: st.x + shake[0], y: st.y + shake[1] };
  // smoke from the hood: thick while towed, thinning to ~1150, a billow when the hood opens, cut at the ROAR
  const dens = (te: number) => (te < 1100 ? 1 : te < 1150 ? 1 - (te - 1100) / 55 : 0.12) + (te >= B.hoodOpen[0] && te < B.hoodOpen[1] + 4 ? 0.8 : 0);
  const hoodSmoke = t < B.ROAR ? stream(t, 930, B.ROAR, 3, 46, (te) => toW(sportsAt("garage", te), [SPORTS.hinge[0] + 100, SPORTS.hinge[1] + 2]), dens, [-0.9, -3.4], 18, 92, 11) : [];
  const blast = stream(t, B.ROAR, B.ROAR + 12, 1, 24, () => toW(st, SPORTS.pipe), () => 1, [-9, -0.6], 12, 64, 21, true);
  const tilt = st.tilt ?? 0;
  const leave = u(t, TOW.leave[0], TOW.leave[1]);
  const truckX = st.x + 572 + leave * leave * 1100;
  const truckRot = ((truckX - (A.garage.towFrom + 572)) / 46) * DEG;
  const noseW = toW(st, [SPORTS.front - 2, -66]);
  const noseLift = Math.sin((tilt * Math.PI) / 180) * (SPORTS.front - SPORTS.wheels[0]);
  const tip: V = [truckX - 244, FLOOR_Y - 210];
  const pw = toW(st, SPORTS.pipe);
  return (
    <g>
      {t < TOW.leave[1] + 2 && (
        <g>
          <g transform={`translate(${truckX.toFixed(1)} ${FLOOR_Y})`}><TowTruck t={t} rot={truckRot} /></g>
          {t < TOW.unhook ? (
            <g>
              <path d={`M ${tip[0]} ${tip[1]} L ${noseW[0]} ${noseW[1] - noseLift}`} stroke={INK} strokeWidth={6} />
              <path d={`M ${tip[0]} ${tip[1]} L ${noseW[0]} ${noseW[1] - noseLift}`} stroke="#9aa0a8" strokeWidth={3} strokeDasharray="7 4" />
            </g>
          ) : (
            <g>
              <path d={`M ${tip[0]} ${tip[1]} L ${tip[0] - 4} ${tip[1] + 110}`} stroke={INK} strokeWidth={6} />
              <path d={`M ${tip[0]} ${tip[1]} L ${tip[0] - 4} ${tip[1] + 110}`} stroke="#9aa0a8" strokeWidth={3} strokeDasharray="7 4" />
              <path d={`M ${tip[0] - 4} ${tip[1] + 110} q 12 0 12 12 q 0 12 -12 12`} fill="none" stroke="#9aa0a8" strokeWidth={4} />
            </g>
          )}
        </g>
      )}
      <Puffs puffs={hoodSmoke} />
      <g transform={cTr(sp)}>
        <Car m={SPORTS} p={{ body: RED, band: "#8f1d19", hi: "#f0786c", glass: "#16191e", wheel: "sport", bumpers: "none", hood: st.hood, rot, tilt, lights: lightsOn, tail: true }} cid="gc-tom" />
      </g>
      {t >= B.ROAR && t < B.ROAR + 6 && <ellipse cx={pw[0] - 30} cy={pw[1]} rx={46} ry={14} fill="#ffcf7a" opacity={0.9 * (1 - (t - B.ROAR) / 6)} filter="url(#gc-soft)" />}
      <Puffs puffs={blast} />
    </g>
  );
};

const QUEUE: { m: Model; p: Paint; x: number; y: number; s: number }[] = [
  { m: PICKUP, p: { body: "#555b63", band: "#40454c", hi: "#80868f", wheel: "steel", bumpers: "dull", tail: true }, x: -20, y: 1262, s: 0.5 },
  { m: HATCH, p: { body: "#6b6358", band: "#514a41", hi: "#958c80", wheel: "steel", bumpers: "dull", tail: true }, x: A.booked.queue[0] + 30, y: 1292, s: 0.56 },
  { m: SEDAN, p: { body: "#4d5866", band: "#39424e", hi: "#7d8896", wheel: "steel", bumpers: "dull", tail: true }, x: A.booked.queue[1], y: 1325, s: 0.64 },
];
const BookedQueue: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {QUEUE.map((q, i) => {
      const creep = ease.inOut(u(t, 860 + i * 6, 890 + i * 6)) * 18; // the line moves up a little
      const st = { x: q.x + creep, y: q.y, s: q.s, flip: false };
      const pipe = toW(st, q.m.pipe);
      return (
        <g key={i}>
          <g transform={cTr(st)}><Car m={q.m} p={{ ...q.p, rot: (creep / q.m.r) * DEG }} cid={`gc-q${i}`} /></g>
          <Puffs puffs={stream(t, 840, 930, 9, 30, () => pipe, () => 0.7, [-1.4, -0.8], 4, 16, 30 + i, true)} />
        </g>
      );
    })}
  </g>
);

const StreetFX: React.FC<{ t: number }> = ({ t }) => {
  // the engine-start puff, then the launch puffs left behind on the road
  const puffs = stream(t, IN_CAR + 2, B.driveOff[0] + 16, 3, 30, (te) => toW(classicAt("street", te), CLASSIC.pipe), (te) => (te < IN_CAR + 6 || te >= B.driveOff[0] - 2 ? 1 : 0), [0.6, -0.9], 8, 34, 40, true);
  return <Puffs puffs={puffs} />;
};

// ================================================================ layers
export const CarsBack: React.FC<{ id: SceneId; t: number }> = ({ id, t }) => {
  switch (id) {
    case "junkyard": return <g filter="url(#gc-night)"><ClassicCar id={id} t={t} cid="gc-cl-j" /></g>;
    case "helpwanted": return <HelpWantedLift />;
    case "redo": return <RedoCar t={t} />;
    case "night3am": return t < NIGHT_UNDER ? <g filter="url(#gc-night)"><ClassicCar id={id} t={t} cid="gc-cl-n" /></g> : null;
    case "certified": return <ClassicCar id={id} t={t} cid="gc-cl-c" />;
    case "open": return <ClassicCar id={id} t={t} cid="gc-cl-o" />;
    case "booked": return <g><ClassicBooked t={t} /><BookedQueue t={t} /></g>;
    case "garage": return <g><GarageBays /><SportsCar t={t} /></g>;
    case "street": return <g><StreetFX t={t} /><ClassicCar id={id} t={t} cid="gc-cl-s" /></g>;
    default: return null;
  }
};
export const CarsFront: React.FC<{ id: SceneId; t: number }> = ({ id, t }) => {
  if (id === "redo") return <RedoSmoke t={t} />;
  if (id === "night3am" && t >= NIGHT_UNDER) return <g filter="url(#gc-night)"><ClassicCar id={id} t={t} cid="gc-cl-nf" /></g>;
  return null;
};
